package io.github.thesamarian.stub.data.db

import androidx.room.Embedded
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.PrimaryKey
import androidx.room.Relation

@Entity(tableName = "receipts")
data class ReceiptEntity(
    @PrimaryKey val id: String,
    val dateIso: String,
    val displayDate: String,
    val serial: String,
    val moniker: String,
    val honestyRate: Int,
    val stamp: String,
    val note: String,
    val themeJson: String,
    val tornAt: Long,
)

@Entity(
    tableName = "claims",
    primaryKeys = ["receiptId", "position"],
    foreignKeys = [
        ForeignKey(
            entity = ReceiptEntity::class,
            parentColumns = ["id"],
            childColumns = ["receiptId"],
            onDelete = ForeignKey.CASCADE,
        ),
    ],
)
data class ClaimEntity(
    val receiptId: String,
    val position: Int,
    val claimId: String,
    val text: String,
    val status: String,
    val missReason: String?,
)

@Entity(
    tableName = "side_quests",
    primaryKeys = ["receiptId", "position"],
    foreignKeys = [
        ForeignKey(
            entity = ReceiptEntity::class,
            parentColumns = ["id"],
            childColumns = ["receiptId"],
            onDelete = ForeignKey.CASCADE,
        ),
    ],
)
data class SideQuestEntity(
    val receiptId: String,
    val position: Int,
    val questId: String,
    val text: String,
    val createdAt: Long,
)

/** The current day. There is only ever one row. */
@Entity(tableName = "draft")
data class DraftEntity(
    @PrimaryKey val slot: Int = 0,
    val json: String,
)

/** Settings committed with an import but not yet copied into DataStore. */
@Entity(tableName = "pending_settings")
data class PendingSettingsEntity(
    @PrimaryKey val slot: Int = 0,
    val json: String,
)

data class ReceiptWithLines(
    @Embedded val receipt: ReceiptEntity,
    @Relation(parentColumn = "id", entityColumn = "receiptId")
    val claims: List<ClaimEntity>,
    @Relation(parentColumn = "id", entityColumn = "receiptId")
    val sideQuests: List<SideQuestEntity>,
)
