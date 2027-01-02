package io.github.thesamarian.stub

import io.github.thesamarian.stub.data.BackupParser
import io.github.thesamarian.stub.data.BackupResult
import io.github.thesamarian.stub.data.JsonCodec
import io.github.thesamarian.stub.domain.AppSettings
import io.github.thesamarian.stub.domain.ClaimStatus
import io.github.thesamarian.stub.domain.EdgeStyle
import io.github.thesamarian.stub.domain.PaperWear
import io.github.thesamarian.stub.domain.ReceiptFont
import io.github.thesamarian.stub.domain.StampInk
import io.github.thesamarian.stub.domain.Theme
import io.github.thesamarian.stub.domain.ThemeMode
import io.github.thesamarian.stub.domain.ThemePresets
import io.github.thesamarian.stub.domain.V1Reminders
import io.github.thesamarian.stub.domain.Vibe
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class BackupParserTest {
    private fun text(): String = Fixtures.bytes().toString(Charsets.UTF_8)

    private fun failure(content: String): String {
        val result = BackupParser.parse(content.toByteArray(), Fixtures.TODAY)
        return (result as BackupResult.Failure).message
    }

    private fun assertCustomTheme(theme: Theme) {
        assertEquals(ThemeMode.CUSTOM, theme.mode)
        assertEquals(Vibe.SKY, theme.vibe)
        assertEquals("#123456", theme.backdropGradA)
        assertEquals("#654321", theme.backdropGradB)
        assertEquals(37.0, theme.backdropAngle, 0.0)
        assertEquals("#ABCDEF", theme.paper)
        assertEquals("#010203", theme.ink)
        assertEquals("#FF00AA", theme.accent)
        assertTrue(theme.glassEnabled)
        assertEquals(11.0, theme.glassBlur, 0.0)
        assertEquals(0.57, theme.glassOpacity, 0.0)
        assertEquals(EdgeStyle.PERFORATED, theme.edge)
        assertEquals(ReceiptFont.SERIF, theme.font)
        assertEquals(false, theme.grain)
        assertEquals(StampInk.BLACK, theme.stampInk)
        assertEquals(PaperWear.AGED, theme.paperWear)
        assertEquals(false, theme.tiltEnabled)
    }

    @Test
    fun readsEveryReceiptFromARealBackup() {
        val backup = Fixtures.backup()
        assertEquals(14, backup.receipts.size)
        assertEquals(0, backup.unreadableReceipts)

        val first = backup.receipts.first { it.id == "fx-1" }
        assertEquals("#0001", first.serial)
        assertEquals("Read \"one\" chapter", first.claims[1].text)
        assertEquals(ClaimStatus.MISSED, first.claims[1].status)
        assertEquals("Tired !", first.claims[1].missReason)
        assertEquals("Fixed the tap \u2728 \u0928\u092e\u0938\u094d\u0924\u0947", first.sideQuests[0].text)
        assertEquals(1798000001000L, first.tornAt)
    }

    @Test
    fun builtInThemesMatchTheWebApp() {
        val receipts = Fixtures.backup().receipts
        Vibe.entries.forEach { vibe ->
            val theme = receipts.first {
                it.theme.vibe == vibe && it.theme.mode == ThemeMode.PRESET
            }.theme
            assertEquals(vibe.id, ThemePresets.of(vibe), theme)
        }
    }

    @Test
    fun keepsCustomThemesColourForColour() {
        val backup = Fixtures.backup()
        assertCustomTheme(checkNotNull(backup.theme))
        assertCustomTheme(backup.receipts.first { it.id == "fx-14" }.theme)
    }

    @Test
    fun keepsTheUnfinishedDayAndSettings() {
        val backup = Fixtures.backup()
        val draft = checkNotNull(backup.draft)
        assertTrue(draft.isUnfinished)
        assertTrue(draft.locked)
        assertEquals(listOf("Ship milestone", "Sleep early"), draft.claims.map { it.text })
        assertEquals("Helped a friend", draft.sideQuests.single().text)
        assertEquals("half  written ", draft.customNote)
        assertEquals(true, backup.soundMuted)
        assertEquals("TESTER", backup.profile?.moniker)
        assertEquals(V1Reminders(true, "07:15", "22:45"), backup.reminders)
    }

    @Test
    fun whatIsStoredReadsBackUnchanged() {
        val backup = Fixtures.backup()
        backup.receipts.forEach {
            assertEquals(it.theme, JsonCodec.decodeTheme(JsonCodec.encodeTheme(it.theme)))
        }
        val draft = checkNotNull(backup.draft).copy(tornReceipt = backup.receipts.first())
        assertEquals(draft, JsonCodec.decodeDraft(JsonCodec.encodeDraft(draft), Fixtures.TODAY))

        val settings = AppSettings.DEFAULT.copy(theme = checkNotNull(backup.theme))
        assertEquals(settings, JsonCodec.decodeSettings(JsonCodec.encodeSettings(settings)))
    }

    @Test
    fun rejectsDamagedAndForeignFiles() {
        val notJson = "This file is not valid JSON. It may be incomplete."
        val notStub = "This is not a Stub backup file."
        assertEquals(notJson, failure(text().take(text().length / 2)))
        assertEquals(notJson, failure("{\"format\":"))
        assertEquals(notJson, failure("[".repeat(200_000)))
        assertEquals(notStub, failure(""))
        assertEquals(notStub, failure("[1,2,3]"))
        assertEquals(notStub, failure("{\"hello\":1}"))
        assertEquals(
            "This backup needs a different version of Stub.",
            failure("{\"format\":\"stub-backup\",\"version\":2,\"data\":{}}"),
        )
        assertEquals(
            "This backup has no receipt list.",
            failure("{\"format\":\"stub-backup\",\"version\":1,\"data\":{}}"),
        )
    }

    @Test
    fun rejectsOversizedFiles() {
        val result = BackupParser.parse(ByteArray(BackupParser.MAX_BYTES + 1), Fixtures.TODAY)
        assertTrue(result is BackupResult.Failure)
    }

    @Test
    fun skipsOnlyTheDamagedReceipt() {
        val damaged = text().replace("\"serial\":\"#0003\"", "\"serial\":3")
        val backup = Fixtures.parse(damaged.toByteArray())
        assertEquals(13, backup.receipts.size)
        assertEquals(1, backup.unreadableReceipts)
    }

    @Test
    fun reportsADamagedDayWithoutLosingReceipts() {
        val damaged = text().replace("\"status\":\"pending\"", "\"status\":\"maybe\"")
        val backup = Fixtures.parse(damaged.toByteArray())
        assertTrue(backup.draftUnreadable)
        assertEquals(14, backup.receipts.size)
    }

    @Test
    fun acceptsAByteOrderMark() {
        val withMark = "\uFEFF${text()}".toByteArray()
        assertEquals(14, Fixtures.parse(withMark).receipts.size)
    }
}
