package io.github.thesamarian.stub

import android.content.Context
import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import androidx.test.core.app.ApplicationProvider
import io.github.thesamarian.stub.data.DataStoreSettingsStore
import io.github.thesamarian.stub.data.SettingsStore
import io.github.thesamarian.stub.data.StubRepository
import io.github.thesamarian.stub.data.db.StubDatabase
import io.github.thesamarian.stub.domain.AppSettings
import io.github.thesamarian.stub.domain.ImportPlanner
import io.github.thesamarian.stub.domain.StubRules
import java.io.File
import java.io.IOException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.cancel
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

private class FakeSettingsStore : SettingsStore {
    var current = AppSettings.DEFAULT
    var failWrites = false

    override suspend fun read(): AppSettings = current

    override suspend fun write(settings: AppSettings) {
        if (failWrites) throw IOException("Disk full")
        current = settings
    }
}

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class StubRepositoryTest {
    @get:Rule
    val folder = TemporaryFolder()

    private val context: Context get() = ApplicationProvider.getApplicationContext()
    private val settings = FakeSettingsStore()
    private val backup = Fixtures.backup()
    private val today = Fixtures.TODAY
    private lateinit var database: StubDatabase

    @Before
    fun open() {
        database = StubDatabase.open(context, "test.db")
    }

    @After
    fun close() {
        database.close()
        context.deleteDatabase("test.db")
    }

    private fun repository(beforeCommit: () -> Unit = {}) =
        StubRepository(database, settings, beforeCommit)

    private fun reopen() {
        database.close()
        database = StubDatabase.open(context, "test.db")
    }

    @Test
    fun importSurvivesARestartUnchanged() = runBlocking<Unit> {
        val outcome = repository().import(backup, replaceSettings = true, today = today)
        assertEquals(14, outcome.added)
        assertTrue(outcome.draftRestored)
        reopen()

        val snapshot = repository().snapshot(today)
        assertEquals(backup.receipts.sortedByDescending { it.tornAt }, snapshot.receipts)
        assertEquals(backup.draft, snapshot.draft)
        assertEquals(ImportPlanner.mergeSettings(AppSettings.DEFAULT, backup), snapshot.settings)
    }

    @Test
    fun secondImportAddsNothing() = runBlocking<Unit> {
        repository().import(backup, replaceSettings = true, today = today)
        val second = repository().import(backup, replaceSettings = true, today = today)
        assertEquals(0, second.added)
        assertEquals(14, second.duplicates)
        assertEquals(14, repository().snapshot(today).receipts.size)
    }

    @Test
    fun interruptedImportChangesNothing() = runBlocking<Unit> {
        val failing = repository { throw IllegalStateException("Interrupted") }
        val result = runCatching { failing.import(backup, replaceSettings = true, today = today) }
        assertTrue(result.isFailure)
        reopen()

        val snapshot = repository().snapshot(today)
        assertTrue(snapshot.isEmpty)
        assertEquals(AppSettings.DEFAULT, snapshot.settings)
    }

    @Test
    fun settingsThatFailToSaveAreAppliedOnTheNextStart() = runBlocking<Unit> {
        settings.failWrites = true
        val outcome = repository().import(backup, replaceSettings = true, today = today)
        assertTrue(outcome.settingsPending)
        assertEquals(AppSettings.DEFAULT, settings.current)

        settings.failWrites = false
        reopen()
        assertEquals("TESTER", repository().snapshot(today).settings.moniker)
    }

    @Test
    fun aTearIsSavedWhole() = runBlocking<Unit> {
        val receipt = backup.receipts.first()
        val torn = StubRules.emptyDraft(today).copy(torn = true, tornReceipt = receipt)
        repository().tear(receipt, torn)
        reopen()
        val snapshot = repository().snapshot(today)
        assertEquals(listOf(receipt), snapshot.receipts)
        assertEquals(torn, snapshot.draft)
    }

    @Test
    fun anInterruptedTearSavesNothing() = runBlocking<Unit> {
        val receipt = backup.receipts.first()
        val torn = StubRules.emptyDraft(today).copy(torn = true, tornReceipt = receipt)
        val failing = repository { throw IllegalStateException("Interrupted") }
        assertTrue(runCatching { failing.tear(receipt, torn) }.isFailure)
        assertTrue(repository().snapshot(today).isEmpty)
    }

    @Test
    fun settingsAreLeftAloneWhenNotAsked() = runBlocking<Unit> {
        repository().import(backup, replaceSettings = false, today = today)
        assertEquals(AppSettings.DEFAULT, settings.current)
    }

    @Test
    fun dataStoreKeepsACustomTheme() = runBlocking<Unit> {
        val job = Job()
        val scope = CoroutineScope(Dispatchers.IO + job)
        val file = File(folder.root, "settings.preferences_pb")
        val store = DataStoreSettingsStore(
            PreferenceDataStoreFactory.create(scope = scope, produceFile = { file }),
        )
        val saved = AppSettings.DEFAULT.copy(theme = checkNotNull(backup.theme))
        store.write(saved)
        assertEquals(saved, store.read())
        scope.cancel()
    }
}
