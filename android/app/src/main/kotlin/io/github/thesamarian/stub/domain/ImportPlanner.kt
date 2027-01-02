package io.github.thesamarian.stub.domain

data class ReceiptPlan(
    val additions: List<Receipt>,
    val duplicates: Int,
)

data class V1Reminders(
    val enabled: Boolean,
    val morningTime: String,
    val eveningTime: String,
)

data class V1Profile(
    val moniker: String,
    val onboarded: Boolean,
)

data class ParsedBackup(
    val exportedAt: String,
    val receipts: List<Receipt>,
    val unreadableReceipts: Int,
    val draft: Draft?,
    val draftUnreadable: Boolean,
    val soundMuted: Boolean?,
    val theme: Theme?,
    val profile: V1Profile?,
    val reminders: V1Reminders?,
)

/** The import rules, free of Android code so they can be tested directly. */
object ImportPlanner {
    private const val RESTORED_SUFFIX = "-restored"

    /** Only ever adds. An existing receipt is never replaced or removed. */
    fun planReceipts(existing: List<Receipt>, incoming: List<Receipt>): ReceiptPlan {
        val seen = existing.mapTo(HashSet()) { it.copy(id = "") }
        val ids = existing.mapTo(HashSet()) { it.id }
        val additions = mutableListOf<Receipt>()
        var duplicates = 0

        for (receipt in incoming) {
            if (!seen.add(receipt.copy(id = ""))) {
                duplicates += 1
                continue
            }
            var id = receipt.id
            while (!ids.add(id)) id += RESTORED_SUFFIX
            additions += receipt.copy(id = id)
        }
        return ReceiptPlan(additions, duplicates)
    }

    /**
     * The backup's day is restored only over a blank day. A day torn today is restored too,
     * so that moving to v2 does not allow a second tear on the same date.
     */
    fun draftToRestore(current: Draft?, incoming: Draft?, today: String): Draft? {
        if (incoming == null || current?.isBlank == false) return null
        val tornToday = incoming.torn && incoming.dateIso == today
        return incoming.takeIf { it.isUnfinished || tornToday }
    }

    fun mergeSettings(current: AppSettings, backup: ParsedBackup): AppSettings = AppSettings(
        theme = backup.theme ?: current.theme,
        moniker = backup.profile?.moniker ?: current.moniker,
        onboarded = backup.profile?.onboarded ?: current.onboarded,
        reminders = backup.reminders?.let {
            ReminderSettings(
                morningEnabled = it.enabled,
                morningTime = it.morningTime,
                eveningEnabled = it.enabled,
                eveningTime = it.eveningTime,
            )
        } ?: current.reminders,
        soundMuted = backup.soundMuted ?: current.soundMuted,
    )
}
