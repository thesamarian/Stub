package io.github.thesamarian.stub.data.db

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Upsert

@Dao
interface StubDao {
    @Transaction
    @Query("SELECT * FROM receipts ORDER BY tornAt DESC, id")
    suspend fun receipts(): List<ReceiptWithLines>

    @Insert
    suspend fun insertReceipts(receipts: List<ReceiptEntity>)

    @Insert
    suspend fun insertClaims(claims: List<ClaimEntity>)

    @Insert
    suspend fun insertSideQuests(sideQuests: List<SideQuestEntity>)

    @Query("SELECT json FROM draft WHERE slot = 0")
    suspend fun draftJson(): String?

    @Upsert
    suspend fun saveDraft(draft: DraftEntity)

    @Query("SELECT json FROM pending_settings WHERE slot = 0")
    suspend fun pendingSettingsJson(): String?

    @Upsert
    suspend fun savePendingSettings(pending: PendingSettingsEntity)

    @Query("DELETE FROM pending_settings")
    suspend fun clearPendingSettings()
}
