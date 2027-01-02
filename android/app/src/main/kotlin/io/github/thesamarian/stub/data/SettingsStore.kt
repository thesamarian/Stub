package io.github.thesamarian.stub.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import io.github.thesamarian.stub.domain.AppSettings
import kotlinx.coroutines.flow.first

interface SettingsStore {
    suspend fun read(): AppSettings
    suspend fun write(settings: AppSettings)
}

val Context.settingsDataStore: DataStore<Preferences> by preferencesDataStore(name = "settings")

class DataStoreSettingsStore(private val dataStore: DataStore<Preferences>) : SettingsStore {
    override suspend fun read(): AppSettings {
        val stored = dataStore.data.first()[SETTINGS] ?: return AppSettings.DEFAULT
        return JsonCodec.decodeSettings(stored) ?: AppSettings.DEFAULT
    }

    override suspend fun write(settings: AppSettings) {
        dataStore.edit { it[SETTINGS] = JsonCodec.encodeSettings(settings) }
    }

    private companion object {
        val SETTINGS = stringPreferencesKey("settings")
    }
}
