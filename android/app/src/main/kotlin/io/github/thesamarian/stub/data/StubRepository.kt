package io.github.thesamarian.stub.data

import androidx.room.withTransaction
import io.github.thesamarian.stub.data.db.DraftEntity
import io.github.thesamarian.stub.data.db.PendingSettingsEntity
import io.github.thesamarian.stub.data.db.StubDatabase
import io.github.thesamarian.stub.data.db.claimEntities
import io.github.thesamarian.stub.data.db.sideQuestEntities
import io.github.thesamarian.stub.data.db.toEntity
import io.github.thesamarian.stub.data.db.toReceipt
import io.github.thesamarian.stub.domain.AppSettings
import io.github.thesamarian.stub.domain.Draft
import io.github.thesamarian.stub.domain.ImportPlanner
import io.github.thesamarian.stub.domain.ParsedBackup
import io.github.thesamarian.stub.domain.Receipt
import io.github.thesamarian.stub.domain.ReceiptPlan
import java.io.IOException
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

data class StubSnapshot(
    val receipts: List<Receipt>,
    val draft: Draft?,
    val settings: AppSettings,
) {
    val isEmpty: Boolean get() = receipts.isEmpty() && draft?.isBlank != false
}

data class ImportOutcome(
    val added: Int,
    val duplicates: Int,
    val draftRestored: Boolean,
    /** True if the settings are saved safely but will only apply on the next start. */
    val settingsPending: Boolean,
)

class StubRepository(
    private val database: StubDatabase,
    private val settingsStore: SettingsStore,
    /** Lets tests interrupt an import just before it is committed. */
    private val beforeCommit: () -> Unit = {},
) {
    private val dao = database.stubDao()
    private val lock = Mutex()

    suspend fun snapshot(today: String): StubSnapshot = lock.withLock {
        applyPendingSettings()
        StubSnapshot(
            receipts = receipts(),
            draft = dao.draftJson()?.let { JsonCodec.decodeDraft(it, today) },
            settings = settingsStore.read(),
        )
    }

    suspend fun preview(backup: ParsedBackup): ReceiptPlan = lock.withLock {
        ImportPlanner.planReceipts(receipts(), backup.receipts)
    }

    /**
     * Receipts, the day and the new settings are committed in one database transaction,
     * so an interrupted import changes nothing.
     */
    suspend fun import(
        backup: ParsedBackup,
        replaceSettings: Boolean,
        today: String,
    ): ImportOutcome = lock.withLock {
        applyPendingSettings()
        val newSettings = if (replaceSettings) {
            ImportPlanner.mergeSettings(settingsStore.read(), backup)
        } else {
            null
        }

        val outcome = database.withTransaction {
            val plan = ImportPlanner.planReceipts(receipts(), backup.receipts)
            dao.insertReceipts(plan.additions.map { it.toEntity() })
            dao.insertClaims(plan.additions.flatMap { it.claimEntities() })
            dao.insertSideQuests(plan.additions.flatMap { it.sideQuestEntities() })

            val draft = restoreDraft(backup.draft, today)
            if (newSettings != null) {
                val json = JsonCodec.encodeSettings(newSettings)
                dao.savePendingSettings(PendingSettingsEntity(json = json))
            }
            beforeCommit()
            ImportOutcome(plan.additions.size, plan.duplicates, draft, settingsPending = false)
        }

        outcome.copy(settingsPending = !applyPendingSettings())
    }

    suspend fun saveDraft(draft: Draft) = lock.withLock {
        dao.saveDraft(DraftEntity(json = JsonCodec.encodeDraft(draft)))
    }

    /** The receipt and the torn day are written together or not at all. */
    suspend fun tear(receipt: Receipt, tornDraft: Draft) = lock.withLock {
        database.withTransaction {
            val added = listOf(receipt)
            dao.insertReceipts(added.map { it.toEntity() })
            dao.insertClaims(added.flatMap { it.claimEntities() })
            dao.insertSideQuests(added.flatMap { it.sideQuestEntities() })
            dao.saveDraft(DraftEntity(json = JsonCodec.encodeDraft(tornDraft)))
            beforeCommit()
        }
    }

    suspend fun setSoundMuted(muted: Boolean) = lock.withLock {
        applyPendingSettings()
        settingsStore.write(settingsStore.read().copy(soundMuted = muted))
    }

    private suspend fun receipts(): List<Receipt> = dao.receipts().map { it.toReceipt() }

    private suspend fun restoreDraft(incoming: Draft?, today: String): Boolean {
        val stored = dao.draftJson()
        val current = stored?.let { JsonCodec.decodeDraft(it, today) }
        // A stored day that cannot be read is left alone rather than overwritten.
        if (stored != null && current == null) return false
        val restored = ImportPlanner.draftToRestore(current, incoming, today) ?: return false
        dao.saveDraft(DraftEntity(json = JsonCodec.encodeDraft(restored)))
        return true
    }

    private suspend fun applyPendingSettings(): Boolean {
        val json = dao.pendingSettingsJson() ?: return true
        return try {
            JsonCodec.decodeSettings(json)?.let { settingsStore.write(it) }
            dao.clearPendingSettings()
            true
        } catch (_: IOException) {
            false
        }
    }
}
