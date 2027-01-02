package io.github.thesamarian.stub

import io.github.thesamarian.stub.domain.AppSettings
import io.github.thesamarian.stub.domain.ImportPlanner
import io.github.thesamarian.stub.domain.ReminderSettings
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ImportPlannerTest {
    private val backup = Fixtures.backup()
    private val draft = checkNotNull(backup.draft)

    @Test
    fun importingTwiceAddsNothing() {
        val first = ImportPlanner.planReceipts(emptyList(), backup.receipts)
        val second = ImportPlanner.planReceipts(first.additions, backup.receipts)
        assertEquals(14, first.additions.size)
        assertEquals(0, second.additions.size)
        assertEquals(14, second.duplicates)
    }

    @Test
    fun aDifferentReceiptWithTheSameIdIsKept() {
        val mine = backup.receipts.first().copy(note = "Mine")
        val plan = ImportPlanner.planReceipts(listOf(mine), listOf(backup.receipts.first()))
        assertEquals("${mine.id}-restored", plan.additions.single().id)
    }

    @Test
    fun restoresAnUnfinishedDayOnlyOverABlankOne() {
        val blank = draft.copy(claims = emptyList(), sideQuests = emptyList())
        assertEquals(draft, ImportPlanner.draftToRestore(null, draft, Fixtures.TODAY))
        assertEquals(draft, ImportPlanner.draftToRestore(blank, draft, Fixtures.TODAY))
        assertNull(ImportPlanner.draftToRestore(draft, draft, Fixtures.TODAY))
    }

    @Test
    fun aDayTornTodayStaysTorn() {
        val torn = draft.copy(torn = true)
        assertEquals(torn, ImportPlanner.draftToRestore(null, torn, Fixtures.TODAY))
        assertNull(ImportPlanner.draftToRestore(null, torn, "2026-12-21"))
        assertNull(ImportPlanner.draftToRestore(torn, draft, Fixtures.TODAY))
    }

    @Test
    fun takesSettingsFromTheBackup() {
        val merged = ImportPlanner.mergeSettings(AppSettings.DEFAULT, backup)
        assertEquals(backup.theme, merged.theme)
        assertEquals("TESTER", merged.moniker)
        assertEquals(true, merged.soundMuted)
        assertEquals(ReminderSettings(true, "07:15", true, "22:45"), merged.reminders)
    }
}
