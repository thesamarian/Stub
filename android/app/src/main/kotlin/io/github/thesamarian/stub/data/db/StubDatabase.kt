package io.github.thesamarian.stub.data.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

/**
 * Version 1. Any later change to the tables needs a higher version and a written migration.
 * Destructive migration is deliberately not enabled.
 */
@Database(
    entities = [
        ReceiptEntity::class,
        ClaimEntity::class,
        SideQuestEntity::class,
        DraftEntity::class,
        PendingSettingsEntity::class,
    ],
    version = 1,
    exportSchema = true,
)
abstract class StubDatabase : RoomDatabase() {
    abstract fun stubDao(): StubDao

    companion object {
        const val NAME = "stub.db"

        fun open(context: Context, name: String = NAME): StubDatabase =
            Room.databaseBuilder(context.applicationContext, StubDatabase::class.java, name).build()
    }
}
