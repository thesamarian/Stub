package io.github.thesamarian.stub.domain

import java.time.DateTimeException
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.roundToInt

data class Mood(val tag: String, val line: String)

/** The daily workflow, ported from v1.3.1. Every change returns a new [Draft]. */
object StubRules {
    const val MAX_CLAIMS = 3
    const val CLAIM_LENGTH = 80
    const val REASON_LENGTH = 48
    const val STAMP_LENGTH = 16
    const val NOTE_LENGTH = 110

    val MISS_REASONS = listOf("Low energy", "Ran out of time", "Not for me", "Tired !")
    val STAMPS = listOf(
        "DID IT !", "COMPLETED", "HALF DONE AT LEAST", "MISSED", "STRAIGHT UP BS TODAY",
    )

    private val DISPLAY_DATE = DateTimeFormatter.ofPattern("EEE, MMM d, yyyy", Locale.US)

    fun emptyDraft(today: String): Draft = Draft(
        dateIso = today,
        locked = false,
        claims = emptyList(),
        sideQuests = emptyList(),
        printed = false,
        torn = false,
        tornReceipt = null,
        chosenStamp = null,
        customNote = null,
    )

    /** An older day is only dropped once there is nothing left to lose. */
    fun forToday(draft: Draft?, today: String): Draft = when {
        draft == null -> emptyDraft(today)
        draft.dateIso != today && !draft.isUnfinished -> emptyDraft(today)
        else -> draft
    }

    fun addClaim(draft: Draft, id: String, text: String): Draft {
        val clean = text.trim().take(CLAIM_LENGTH)
        if (draft.locked || clean.isEmpty() || draft.claims.size >= MAX_CLAIMS) return draft
        return draft.copy(claims = draft.claims + Claim(id, clean, ClaimStatus.PENDING, null))
    }

    fun removeClaim(draft: Draft, id: String): Draft =
        if (draft.locked) draft else draft.copy(claims = draft.claims.filterNot { it.id == id })

    fun lock(draft: Draft): Draft =
        if (draft.claims.isEmpty()) draft else draft.copy(locked = true)

    fun unlock(draft: Draft): Draft =
        if (draft.printed || draft.torn) draft else draft.copy(locked = false)

    fun toggleDone(draft: Draft, id: String): Draft = changeClaim(draft, id) {
        val next = if (it.status == ClaimStatus.DONE) ClaimStatus.PENDING else ClaimStatus.DONE
        it.copy(status = next, missReason = null)
    }

    fun markMissed(draft: Draft, id: String, reason: String): Draft = changeClaim(draft, id) {
        it.copy(status = ClaimStatus.MISSED, missReason = reason.trim().take(REASON_LENGTH))
    }

    fun addSideQuest(draft: Draft, id: String, text: String, now: Long): Draft {
        val clean = text.trim().take(CLAIM_LENGTH)
        if (draft.torn || clean.isEmpty()) return draft
        return draft.copy(sideQuests = draft.sideQuests + SideQuest(id, clean, now))
    }

    fun removeSideQuest(draft: Draft, id: String): Draft =
        if (draft.torn) draft
        else draft.copy(sideQuests = draft.sideQuests.filterNot { it.id == id })

    fun print(draft: Draft): Draft = draft.copy(printed = true)

    fun backToLedger(draft: Draft): Draft = if (draft.torn) draft else draft.copy(printed = false)

    fun chooseStamp(draft: Draft, stamp: String): Draft {
        val clean = stamp.trim()
        val stored = if (clean in STAMPS) clean else clean.uppercase(Locale.US).take(STAMP_LENGTH)
        return if (draft.torn || stored.isEmpty()) draft else draft.copy(chosenStamp = stored)
    }

    fun changeNote(draft: Draft, note: String): Draft =
        if (draft.torn) draft else draft.copy(customNote = note.take(NOTE_LENGTH))

    /** A fresh day, optionally carrying the missed claims forward as open ones. */
    fun newStub(draft: Draft, today: String, carryMissed: Boolean, newId: () -> String): Draft {
        val fresh = emptyDraft(today)
        if (!carryMissed) return fresh
        val carried = draft.claims
            .filter { it.status == ClaimStatus.MISSED }
            .take(MAX_CLAIMS)
            .map { Claim(newId(), it.text, ClaimStatus.PENDING, null) }
        return fresh.copy(claims = carried)
    }

    /** The receipt as it looks now, or the saved one once torn. */
    fun receipt(
        draft: Draft,
        settings: AppSettings,
        saved: List<Receipt>,
        now: Long,
    ): Receipt {
        draft.tornReceipt?.takeIf { draft.torn }?.let { return it }
        val rate = honestyRate(draft.claims)
        val quests = draft.sideQuests.size
        val note = draft.customNote ?: defaultNote(rate, quests, draft.claims.size)
        return Receipt(
            id = "today-${draft.dateIso}",
            dateIso = draft.dateIso,
            displayDate = displayDate(draft.dateIso),
            serial = nextSerial(saved),
            moniker = settings.moniker.ifBlank { AppSettings.DEFAULT_MONIKER },
            claims = draft.claims,
            sideQuests = draft.sideQuests,
            honestyRate = rate,
            stamp = draft.chosenStamp ?: suggestStamp(rate, quests, draft.claims.size),
            note = if (draft.printed) note else note.ifBlank {
                defaultNote(rate, quests, draft.claims.size)
            },
            theme = settings.theme,
            tornAt = now,
        )
    }

    /** The copy of [current] that goes into the drawer. */
    fun finalise(current: Receipt, id: String, now: Long): Receipt = current.copy(
        id = id,
        tornAt = now,
        note = current.note.trim().ifEmpty {
            defaultNote(current.honestyRate, current.sideQuests.size, current.claims.size)
        },
    )

    fun mood(draft: Draft, hour: Int): Mood = when {
        draft.torn -> Mood("DONE !", "Saved in your drawer. Come back again!")
        draft.printed -> Mood("Woah", "Put a stamp and rip your Stub")
        draft.locked -> Mood("Locked It", "Locked. Let\u2019s see what happens")
        isEvening(hour) -> Mood("Closing Time", "See before light goes out !!")
        else -> Mood("Write them", "3 claims. Lock them for today")
    }

    fun isEvening(hour: Int): Boolean = hour >= 19 || hour < 5

    fun displayDate(dateIso: String): String = try {
        LocalDate.parse(dateIso).format(DISPLAY_DATE)
    } catch (_: DateTimeException) {
        dateIso
    }

    fun nextSerial(saved: List<Receipt>): String {
        val highest = saved.maxOfOrNull { receipt ->
            receipt.serial.filter { it in '0'..'9' }.toIntOrNull() ?: 0
        } ?: 0
        return "#" + (highest + 1).toString().padStart(4, '0')
    }

    fun honestyRate(claims: List<Claim>): Int {
        if (claims.isEmpty()) return 0
        return (claims.count { it.status == ClaimStatus.DONE } * 100.0 / claims.size).roundToInt()
    }

    fun suggestStamp(rate: Int, quests: Int, claims: Int): String = when {
        claims == 0 -> if (quests > 0) "OFF-PLAN" else "PARTIAL"
        rate == 100 -> "COMPLETE"
        quests >= 2 && rate < 60 -> "OFF-PLAN"
        rate == 0 -> "UNFINISHED"
        rate >= 50 -> "PARTIAL"
        quests > 0 -> "OFF-PLAN"
        else -> "UNFINISHED"
    }

    fun defaultNote(rate: Int, quests: Int, claims: Int): String = when {
        claims == 0 && quests == 0 -> "Nothing claimed yet."
        claims == 0 -> "Off-plan work completed."
        rate == 100 && quests == 0 -> "All commitments met."
        rate == 100 -> "All commitments met, plus unplanned work."
        rate >= 50 -> "Partial completion."
        quests > 0 -> "Day shifted toward unplanned work."
        else -> "Unfinished day."
    }

    fun verdict(claims: List<Claim>, quests: Int): String {
        val done = claims.count { it.status == ClaimStatus.DONE }
        return when {
            claims.isEmpty() && quests == 0 -> "Blank tape. Zero alibis."
            claims.isNotEmpty() && done == claims.size -> "Called the shot. Collected in full."
            quests > done -> "Off-script side quest run."
            done == 0 -> "Rough pass. Roll the leftovers."
            else -> "Partial hit. Reality still counts."
        }
    }

    fun text(receipt: Receipt): String = buildList {
        val rule = "-".repeat(32)
        add("STUB ${receipt.serial} \u00B7 ${receipt.moniker} \u00B7 ${receipt.displayDate}")
        add(rule)
        add("CLAIMED:")
        if (receipt.claims.isEmpty()) add("  (No claims locked)")
        receipt.claims.forEach { claim ->
            val status = when (claim.status) {
                ClaimStatus.DONE -> "[DONE]"
                ClaimStatus.MISSED -> "[MISSED]"
                ClaimStatus.PENDING -> "[OPEN]"
            }
            val reason = claim.missReason
                ?.takeIf { claim.status == ClaimStatus.MISSED && it.isNotEmpty() }
                ?.let { " \u2014 $it" }
                .orEmpty()
            add("  $status ${claim.text}$reason")
        }
        if (receipt.sideQuests.isNotEmpty()) {
            add("")
            add("UNPLANNED / SIDE QUESTS:")
            receipt.sideQuests.forEach { add("  + ${it.text}") }
        }
        add(rule)
        add("COMPLETION: ${receipt.honestyRate}%")
        add("STAMP: [${receipt.stamp}]")
        add("NOTE: ${receipt.note}")
    }.joinToString("\n")

    private fun changeClaim(draft: Draft, id: String, change: (Claim) -> Claim): Draft {
        if (!draft.locked || draft.torn) return draft
        return draft.copy(claims = draft.claims.map { if (it.id == id) change(it) else it })
    }
}
