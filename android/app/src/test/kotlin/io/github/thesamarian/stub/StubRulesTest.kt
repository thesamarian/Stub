package io.github.thesamarian.stub

import io.github.thesamarian.stub.domain.AppSettings
import io.github.thesamarian.stub.domain.ClaimStatus
import io.github.thesamarian.stub.domain.Draft
import io.github.thesamarian.stub.domain.Palette
import io.github.thesamarian.stub.domain.StubRules
import io.github.thesamarian.stub.domain.ThemePresets
import io.github.thesamarian.stub.domain.Vibe
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class StubRulesTest {
    private val today = "2027-01-02"

    private fun claims(vararg texts: String): Draft = texts.foldIndexed(
        StubRules.emptyDraft(today),
    ) { index, draft, text -> StubRules.addClaim(draft, "c$index", text) }

    @Test
    fun neverTakesAFourthClaim() {
        assertEquals(listOf("a", "b", "c"), claims("a", "b", "c", "d").claims.map { it.text })
    }

    @Test
    fun lockedClaimsCannotBeAddedOrRemoved() {
        val locked = StubRules.lock(claims("a"))
        assertEquals(locked, StubRules.addClaim(locked, "x", "b"))
        assertEquals(locked, StubRules.removeClaim(locked, "c0"))
    }

    @Test
    fun marksDoneAndMissed() {
        val locked = StubRules.lock(claims("a", "b"))
        val done = StubRules.toggleDone(locked, "c0")
        val missed = StubRules.markMissed(done, "c1", "Tired !")
        assertEquals(50, StubRules.honestyRate(missed.claims))
        assertEquals(ClaimStatus.PENDING, StubRules.toggleDone(done, "c0").claims[0].status)
        assertEquals("Tired !", missed.claims[1].missReason)
    }

    @Test
    fun rollsOnlyMissedClaimsOver() {
        val locked = StubRules.lock(claims("a", "b"))
        val missed = StubRules.markMissed(locked, "c1", "")
        val next = StubRules.newStub(missed, today, carryMissed = true) { "new" }
        assertEquals(listOf("b"), next.claims.map { it.text })
        assertEquals(ClaimStatus.PENDING, next.claims.single().status)
    }

    @Test
    fun keepsAnOldDayOnlyWhileUnfinished() {
        val old = claims("a").copy(dateIso = "2027-01-01")
        assertEquals(old, StubRules.forToday(old, today))
        assertEquals(StubRules.emptyDraft(today), StubRules.forToday(old.copy(torn = true), today))
    }

    @Test
    fun serialFollowsTheHighestSaved() {
        val receipts = Fixtures.backup().receipts
        assertEquals("#0015", StubRules.nextSerial(receipts))
        assertEquals("#0001", StubRules.nextSerial(emptyList()))
    }

    @Test
    fun aTornDayShowsTheSavedReceipt() {
        val saved = Fixtures.backup().receipts.first()
        val torn = claims("a").copy(torn = true, tornReceipt = saved)
        assertEquals(saved, StubRules.receipt(torn, AppSettings.DEFAULT, emptyList(), 1L))
    }

    @Test
    fun presetStampsStayWholeAndTypedOnesAreShortened() {
        val draft = claims("a")
        assertEquals(
            "STRAIGHT UP BS TODAY",
            StubRules.chooseStamp(draft, "STRAIGHT UP BS TODAY").chosenStamp,
        )
        assertEquals(
            16,
            StubRules.chooseStamp(draft, "a very long custom stamp").chosenStamp?.length,
        )
    }

    @Test
    fun copiedTextMatchesTheWebApp() {
        val receipt = Fixtures.backup().receipts.first { it.id == "fx-1" }
        val text = StubRules.text(receipt)
        assertTrue(text.startsWith("STUB #0001 \u00B7 TESTER \u00B7 Dec 1, 2026\n"))
        assertTrue(text.contains("  [MISSED] Read \"one\" chapter \u2014 Tired !"))
        assertTrue(text.endsWith("NOTE: Note 1"))
    }

    @Test
    fun paletteFollowsTheWebRules() {
        val classic = Palette.of(ThemePresets.of(Vibe.CLASSIC))
        assertEquals(0xFF17_17_19L, classic.surface)
        assertEquals(0xFFD94E28L, classic.accent)
        val lavender = Palette.of(ThemePresets.of(Vibe.DREAMY))
        assertEquals(0xFF18181BL, lavender.text)
    }
}
