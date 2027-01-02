package io.github.thesamarian.stub.data

import com.google.gson.JsonObject
import io.github.thesamarian.stub.domain.AppSettings
import io.github.thesamarian.stub.domain.ParsedBackup
import io.github.thesamarian.stub.domain.V1Profile
import io.github.thesamarian.stub.domain.V1Reminders

sealed interface BackupResult {
    data class Success(val backup: ParsedBackup) : BackupResult
    data class Failure(val message: String) : BackupResult
}

/** Reads a backup file made by Stub v1.3.1. */
object BackupParser {
    const val MAX_BYTES = 10 * 1024 * 1024
    private const val FORMAT = "stub-backup"
    private const val VERSION = 1.0

    fun parse(bytes: ByteArray, today: String): BackupResult {
        if (bytes.size > MAX_BYTES) {
            return BackupResult.Failure("This file is too large to be a Stub backup.")
        }
        val text = bytes.toString(Charsets.UTF_8).removePrefix("\uFEFF")
        val parsed = JsonCodec.parse(text)
            ?: return BackupResult.Failure("This file is not valid JSON. It may be incomplete.")
        val file = parsed.asObjectOrNull()
        val data = file?.get("data").asObjectOrNull()
        if (file == null || data == null || file.string("format") != FORMAT) {
            return BackupResult.Failure("This is not a Stub backup file.")
        }
        if (file.number("version") != VERSION) {
            return BackupResult.Failure("This backup needs a different version of Stub.")
        }
        val stubs = data.get("stubs")
        if (stubs == null || !stubs.isJsonArray) {
            return BackupResult.Failure("This backup has no receipt list.")
        }

        val entries = stubs.asJsonArray
        val receipts = entries.mapNotNull { JsonCodec.readReceipt(it) }
        val draft = JsonCodec.readDraft(data.get("draft"), today)
        return BackupResult.Success(
            ParsedBackup(
                exportedAt = file.string("exportedAt").orEmpty(),
                receipts = receipts,
                unreadableReceipts = entries.size() - receipts.size,
                draft = draft,
                draftUnreadable = draft == null && data.present("draft") != null,
                soundMuted = data.get("draft").asObjectOrNull()?.truthy("soundMuted"),
                theme = data.get("theme").asObjectOrNull()?.let { JsonCodec.readTheme(it) },
                profile = data.get("profile").asObjectOrNull()?.let(::readProfile),
                reminders = data.get("reminders").asObjectOrNull()?.let(::readReminders),
            ),
        )
    }

    private fun readProfile(json: JsonObject): V1Profile = V1Profile(
        moniker = json.string("moniker")?.trim()?.takeIf { it.isNotEmpty() }
            ?: AppSettings.DEFAULT_MONIKER,
        onboarded = json.truthy("onboarded"),
    )

    private fun readReminders(json: JsonObject): V1Reminders {
        val defaults = AppSettings.DEFAULT.reminders
        return V1Reminders(
            enabled = json.truthy("enabled"),
            morningTime = JsonCodec.readTime(json, "morningTime", defaults.morningTime),
            eveningTime = JsonCodec.readTime(json, "eveningTime", defaults.eveningTime),
        )
    }
}
