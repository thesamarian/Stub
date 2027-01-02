package io.github.thesamarian.stub.ui.home

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.thesamarian.stub.domain.Claim
import io.github.thesamarian.stub.domain.ClaimStatus
import io.github.thesamarian.stub.domain.StubRules
import io.github.thesamarian.stub.ui.kit.ButtonContent
import io.github.thesamarian.stub.ui.kit.Field
import io.github.thesamarian.stub.ui.kit.Icon
import io.github.thesamarian.stub.ui.kit.Icons
import io.github.thesamarian.stub.ui.kit.Label
import io.github.thesamarian.stub.ui.kit.LocalStubColors
import io.github.thesamarian.stub.ui.kit.Mono
import io.github.thesamarian.stub.ui.kit.PressBox

/** Writing the claims, then the reality check. */
@Composable
fun Ledger(state: HomeState, model: StubViewModel, feedback: Feedback) {
    val colors = LocalStubColors.current
    val draft = state.draft
    val shape = RoundedCornerShape(16.dp)
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(colors.surface)
            .border(1.dp, colors.border, shape)
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(verticalAlignment = Alignment.Top) {
            Column(modifier = Modifier.weight(1f)) {
                val date = StubRules.displayDate(draft.dateIso)
                Label(
                    "$date \u00B7 ${draft.claims.size}/3 Claims",
                    color = colors.muted,
                    size = 12.sp,
                )
                Label(
                    if (!draft.locked) "What do you claim today?" else "Reality Check",
                    size = 20.sp,
                    weight = FontWeight.Bold,
                )
            }
            if (draft.locked) {
                PressBox(
                    onClick = {
                        feedback.tap()
                        model.edit(StubRules::unlock)
                    },
                    outline = colors.border,
                ) {
                    ButtonContent("Edit", colors.muted, Icons.LockOpen, 12.sp)
                }
            }
        }
        if (draft.locked) {
            RealityCheck(state, model, feedback)
        } else {
            ClaimWriter(state, model, feedback)
        }
    }
}

@Composable
private fun ClaimWriter(state: HomeState, model: StubViewModel, feedback: Feedback) {
    val colors = LocalStubColors.current
    val claims = state.draft.claims
    val full = claims.size >= StubRules.MAX_CLAIMS
    var input by rememberSaveable { mutableStateOf("") }
    val canAdd = input.isNotBlank() && !full

    fun add() {
        if (!canAdd) return
        feedback.tap()
        feedback.buzz(12)
        val text = input
        model.edit { StubRules.addClaim(it, model.newId(), text) }
        input = ""
    }

    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Field(
            value = input,
            onChange = { input = it },
            placeholder = if (full) "3 claims locked max"
            else "Claim ${claims.size + 1} of 3 (e.g. Finish draft)",
            maxLength = StubRules.CLAIM_LENGTH,
            modifier = Modifier.weight(1f),
            enabled = !full,
            onDone = ::add,
        )
        PressBox(
            onClick = ::add,
            enabled = canAdd,
            fill = if (canAdd) colors.accent else colors.surfaceAlt,
            outline = if (canAdd) colors.accent else colors.border,
            minHeight = 46.dp,
            minWidth = 46.dp,
        ) {
            Icon(Icons.Plus, if (canAdd) Color.White else colors.muted, description = "Add claim")
        }
    }

    claims.forEachIndexed { index, claim ->
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Label("0${index + 1}", color = colors.muted, size = 12.sp, font = Mono)
            Label(claim.text, modifier = Modifier.weight(1f), maxLines = 2)
            PressBox(
                onClick = {
                    feedback.tap()
                    model.edit { StubRules.removeClaim(it, claim.id) }
                },
                padding = 0.dp,
            ) {
                Icon(Icons.Close, colors.muted, description = "Remove claim ${claim.text}")
            }
        }
        Box(Modifier.fillMaxWidth().height(1.dp).background(colors.border))
    }

    if (claims.isNotEmpty()) {
        PressBox(
            onClick = {
                feedback.thud()
                feedback.buzz(15, 25)
                model.edit(StubRules::lock)
            },
            modifier = Modifier.fillMaxWidth(),
            fill = colors.accent,
            minHeight = 48.dp,
        ) {
            val word = if (claims.size == 1) "Claim" else "Claims"
            ButtonContent("Lock In ${claims.size} $word", Color.White, Icons.Lock)
        }
    }
}

@Composable
private fun RealityCheck(state: HomeState, model: StubViewModel, feedback: Feedback) {
    val colors = LocalStubColors.current
    val draft = state.draft
    var pickingFor by rememberSaveable { mutableStateOf<String?>(null) }
    var quest by rememberSaveable { mutableStateOf("") }
    val done = draft.claims.count { it.status == ClaimStatus.DONE }
    val missed = draft.claims.count { it.status == ClaimStatus.MISSED }

    fun log() {
        if (quest.isBlank()) return
        feedback.tap()
        feedback.buzz(12)
        val text = quest
        model.edit {
            StubRules.addSideQuest(it, model.newId(), text, System.currentTimeMillis())
        }
        quest = ""
    }

    Column {
        Label("Tap item for DONE \u00B7 or mark MISSED", color = colors.muted, size = 12.sp)
        Label("$done done \u00B7 $missed missed", color = colors.muted, size = 12.sp, font = Mono)
    }

    draft.claims.forEach { claim ->
        ClaimCard(
            claim = claim,
            picking = pickingFor == claim.id,
            onToggle = {
                pickingFor = null
                feedback.tap()
                feedback.buzz(15)
                model.edit { StubRules.toggleDone(it, claim.id) }
            },
            onMissedButton = {
                if (claim.status != ClaimStatus.MISSED) {
                    feedback.tap()
                    feedback.buzz(15)
                    val reason = claim.missReason.orEmpty()
                    model.edit { StubRules.markMissed(it, claim.id, reason) }
                    pickingFor = claim.id
                } else {
                    pickingFor = if (pickingFor == claim.id) null else claim.id
                }
            },
            onReason = { reason ->
                feedback.tap()
                feedback.buzz(15)
                model.edit { StubRules.markMissed(it, claim.id, reason) }
                pickingFor = null
            },
        )
    }

    Box(Modifier.fillMaxWidth().height(1.dp).background(colors.border))
    Row(verticalAlignment = Alignment.CenterVertically) {
        Label("Unplanned / Side Quests", Modifier.weight(1f), weight = FontWeight.Bold)
        Label("${draft.sideQuests.size} logged", color = colors.muted, size = 12.sp, font = Mono)
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Field(
            value = quest,
            onChange = { quest = it },
            placeholder = "What did you actually do instead?",
            maxLength = StubRules.CLAIM_LENGTH,
            modifier = Modifier.weight(1f),
            onDone = ::log,
        )
        PressBox(
            onClick = ::log,
            enabled = quest.isNotBlank(),
            fill = colors.surfaceAlt,
            outline = colors.border,
            minHeight = 46.dp,
            minWidth = 46.dp,
        ) {
            Icon(Icons.Plus, colors.text, description = "Add unplanned item")
        }
    }
    draft.sideQuests.forEach { item ->
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(8.dp))
                .background(colors.surfaceAlt)
                .padding(start = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Label("+", color = colors.accent, weight = FontWeight.Bold, font = Mono)
            Label(item.text, modifier = Modifier.weight(1f), maxLines = 2)
            PressBox(
                onClick = {
                    feedback.tap()
                    model.edit { StubRules.removeSideQuest(it, item.id) }
                },
                padding = 0.dp,
            ) {
                Icon(Icons.Close, colors.muted, 14.dp, "Delete item ${item.text}")
            }
        }
    }

    PressBox(
        onClick = {
            feedback.printer()
            feedback.buzz(15, 25, 15)
            model.edit(StubRules::print)
        },
        modifier = Modifier.fillMaxWidth(),
        fill = colors.accent,
        minHeight = 50.dp,
    ) {
        ButtonContent("Print Today\u2019s Stub", Color.White, Icons.Printer)
    }
}

@Composable
private fun ClaimCard(
    claim: Claim,
    picking: Boolean,
    onToggle: () -> Unit,
    onMissedButton: () -> Unit,
    onReason: (String) -> Unit,
) {
    val colors = LocalStubColors.current
    val done = claim.status == ClaimStatus.DONE
    val missed = claim.status == ClaimStatus.MISSED
    val shape = RoundedCornerShape(12.dp)
    var custom by rememberSaveable(claim.id) { mutableStateOf(claim.missReason.orEmpty()) }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(colors.surfaceAlt)
            .border(1.dp, if (done) colors.accent else colors.border, shape)
            .padding(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            PressBox(
                onClick = onToggle,
                modifier = Modifier.weight(1f),
                minHeight = 44.dp,
                padding = 4.dp,
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    val box = RoundedCornerShape(6.dp)
                    Box(
                        modifier = Modifier
                            .size(24.dp)
                            .clip(box)
                            .background(if (done) colors.accent else Color.Transparent)
                            .border(1.dp, if (done) colors.accent else colors.border, box),
                        contentAlignment = Alignment.Center,
                    ) {
                        if (done) Icon(Icons.Check, Color.White, 14.dp)
                        if (missed) Icon(Icons.Close, colors.muted, 14.dp)
                    }
                    Column {
                        Label(
                            claim.text,
                            color = if (missed) colors.text.copy(alpha = 0.6f) else colors.text,
                            weight = FontWeight.Bold,
                            decoration = if (missed) TextDecoration.LineThrough else null,
                        )
                        val reason = claim.missReason
                            ?.takeIf { it.isNotEmpty() }
                            ?.let { " \u00B7 $it" }
                            .orEmpty()
                        if (done) {
                            Label("DONE", color = colors.accent, size = 11.sp, weight = FontWeight.Bold)
                        }
                        if (missed) Label("MISSED$reason", color = colors.accent, size = 12.sp)
                    }
                }
            }
            val highlight = missed || picking
            PressBox(
                onClick = onMissedButton,
                outline = if (highlight) colors.accent else colors.border,
                radius = 8.dp,
                minHeight = 44.dp,
            ) {
                Label(
                    if (missed) "Reason" else "Missed",
                    color = if (highlight) colors.accent else colors.muted,
                    size = 12.sp,
                    weight = FontWeight.Bold,
                )
            }
        }
        if (picking) {
            StubRules.MISS_REASONS.chunked(2).forEach { pair ->
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    pair.forEach { preset ->
                        val active = missed && claim.missReason == preset
                        PressBox(
                            onClick = {
                                custom = preset
                                onReason(preset)
                            },
                            modifier = Modifier.weight(1f),
                            fill = if (active) colors.accent else colors.surface,
                            outline = if (active) colors.accent else colors.border,
                            radius = 8.dp,
                        ) {
                            Label(preset, color = if (active) Color.White else colors.text, size = 12.sp)
                        }
                    }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Field(
                    value = custom,
                    onChange = { custom = it },
                    placeholder = "Or type a custom reason...",
                    maxLength = StubRules.REASON_LENGTH,
                    modifier = Modifier.weight(1f),
                    fill = colors.surface,
                    minHeight = 42.dp,
                    onDone = { if (custom.isNotBlank()) onReason(custom) },
                )
                PressBox(
                    onClick = { onReason(custom) },
                    enabled = custom.isNotBlank(),
                    fill = colors.accent,
                    radius = 8.dp,
                    minHeight = 42.dp,
                ) {
                    Label("Save", color = Color.White, size = 12.sp, weight = FontWeight.Bold)
                }
            }
        }
    }
}
