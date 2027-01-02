package io.github.thesamarian.stub.data.db

import io.github.thesamarian.stub.data.JsonCodec
import io.github.thesamarian.stub.domain.Claim
import io.github.thesamarian.stub.domain.ClaimStatus
import io.github.thesamarian.stub.domain.Receipt
import io.github.thesamarian.stub.domain.SideQuest

fun Receipt.toEntity(): ReceiptEntity = ReceiptEntity(
    id = id,
    dateIso = dateIso,
    displayDate = displayDate,
    serial = serial,
    moniker = moniker,
    honestyRate = honestyRate,
    stamp = stamp,
    note = note,
    themeJson = JsonCodec.encodeTheme(theme),
    tornAt = tornAt,
)

fun Receipt.claimEntities(): List<ClaimEntity> = claims.mapIndexed { position, claim ->
    ClaimEntity(id, position, claim.id, claim.text, claim.status.name, claim.missReason)
}

fun Receipt.sideQuestEntities(): List<SideQuestEntity> = sideQuests.mapIndexed { position, quest ->
    SideQuestEntity(id, position, quest.id, quest.text, quest.createdAt)
}

fun ReceiptWithLines.toReceipt(): Receipt = Receipt(
    id = receipt.id,
    dateIso = receipt.dateIso,
    displayDate = receipt.displayDate,
    serial = receipt.serial,
    moniker = receipt.moniker,
    claims = claims.sortedBy { it.position }.map {
        Claim(it.claimId, it.text, ClaimStatus.valueOf(it.status), it.missReason)
    },
    sideQuests = sideQuests.sortedBy { it.position }.map {
        SideQuest(it.questId, it.text, it.createdAt)
    },
    honestyRate = receipt.honestyRate,
    stamp = receipt.stamp,
    note = receipt.note,
    theme = JsonCodec.decodeTheme(receipt.themeJson),
    tornAt = receipt.tornAt,
)
