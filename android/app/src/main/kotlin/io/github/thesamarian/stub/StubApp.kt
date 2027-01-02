package io.github.thesamarian.stub

import android.app.Application
import io.github.thesamarian.stub.data.DataStoreSettingsStore
import io.github.thesamarian.stub.data.StubRepository
import io.github.thesamarian.stub.data.db.StubDatabase
import io.github.thesamarian.stub.data.settingsDataStore

class StubApp : Application() {
    val repository: StubRepository by lazy {
        StubRepository(StubDatabase.open(this), DataStoreSettingsStore(settingsDataStore))
    }
}
