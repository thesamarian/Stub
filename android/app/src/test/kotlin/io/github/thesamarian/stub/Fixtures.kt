package io.github.thesamarian.stub

import io.github.thesamarian.stub.data.BackupParser
import io.github.thesamarian.stub.data.BackupResult
import io.github.thesamarian.stub.domain.ParsedBackup

/** v1-backup.json was exported by the real v1.3.1 web app, using made-up data. */
object Fixtures {
    const val TODAY = "2026-12-20"

    fun bytes(): ByteArray =
        checkNotNull(javaClass.classLoader?.getResourceAsStream("v1-backup.json")) {
            "v1-backup.json is missing"
        }.use { it.readBytes() }

    fun backup(): ParsedBackup = parse(bytes())

    fun parse(bytes: ByteArray): ParsedBackup =
        when (val result = BackupParser.parse(bytes, TODAY)) {
            is BackupResult.Success -> result.backup
            is BackupResult.Failure -> throw AssertionError(result.message)
        }
}
