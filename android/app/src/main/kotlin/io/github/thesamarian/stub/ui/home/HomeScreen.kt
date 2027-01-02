package io.github.thesamarian.stub.ui.home

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.border
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.thesamarian.stub.domain.ClaimStatus
import io.github.thesamarian.stub.domain.StubRules
import io.github.thesamarian.stub.ui.kit.ButtonContent
import io.github.thesamarian.stub.ui.kit.Icon
import io.github.thesamarian.stub.ui.kit.Icons
import io.github.thesamarian.stub.ui.kit.Label
import io.github.thesamarian.stub.ui.kit.LocalStubColors
import io.github.thesamarian.stub.ui.kit.Mono
import io.github.thesamarian.stub.ui.kit.PressBox
import io.github.thesamarian.stub.ui.kit.StubColors
import kotlinx.coroutines.delay

@Composable
fun HomeScreen(state: HomeState, model: StubViewModel, onOpenDrawer: () -> Unit) {
    val context = LocalContext.current
    val feedback = remember { Feedback(context.applicationContext) }
    feedback.muted = state.settings.soundMuted
    val colors = remember(state.settings.theme) { StubColors.of(state.settings.theme) }

    LaunchedEffect(Unit) {
        while (true) {
            delay(30_000)
            model.tick()
        }
    }

    CompositionLocalProvider(LocalStubColors provides colors) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(Brush.verticalGradient(listOf(colors.backdropStart, colors.backdropEnd)))
                .systemBarsPadding()
                .imePadding(),
        ) {
            if (state.loaded) {
                Header(state, model, feedback, onOpenDrawer)
                Body(state, model, feedback)
            }
        }
    }
}

@Composable
private fun Header(
    state: HomeState,
    model: StubViewModel,
    feedback: Feedback,
    onOpenDrawer: () -> Unit,
) {
    val colors = LocalStubColors.current
    val muted = state.settings.soundMuted
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(colors.surface)
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Label("Stub", size = 17.sp, weight = FontWeight.Bold, font = colors.receiptFont)
        Label(
            text = StubRules.mood(state.draft, state.hour).tag.uppercase(),
            modifier = Modifier
                .border(1.dp, colors.accent, RoundedCornerShape(50))
                .padding(horizontal = 8.dp, vertical = 2.dp),
            color = colors.accent,
            size = 11.sp,
            weight = FontWeight.Bold,
            font = colors.receiptFont,
            maxLines = 1,
        )
        Row(
            modifier = Modifier.weight(1f),
            horizontalArrangement = Arrangement.End,
        ) {
            PressBox(
                onClick = {
                    model.toggleSound()
                    feedback.muted = !muted
                    feedback.tap()
                },
                outline = if (muted) colors.accent else colors.border,
                padding = 0.dp,
            ) {
                Icon(
                    icon = if (muted) Icons.SoundOff else Icons.SoundOn,
                    tint = if (muted) colors.accent else colors.text,
                    description = if (muted) "Unmute sounds" else "Mute sounds",
                )
            }
        }
        PressBox(
            onClick = {
                feedback.tap()
                onOpenDrawer()
            },
            outline = colors.border,
        ) {
            ButtonContent("${state.saved.size}", colors.text, Icons.Archive, 12.sp, font = Mono)
        }
    }
}

@Composable
private fun Body(state: HomeState, model: StubViewModel, feedback: Feedback) {
    val context = LocalContext.current
    val draft = state.draft
    val receipt = StubRules.receipt(draft, state.settings, state.saved, System.currentTimeMillis())
    var copied by remember(receipt.id) { mutableStateOf(false) }

    LaunchedEffect(copied) {
        if (copied) {
            delay(1800)
            copied = false
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        if (state.saveFailed) SaveWarning(model::retrySave)
        if (state.isOverdue) {
            Overdue(receipt.displayDate) { model.newStub(carryMissed = false) }
        }
        MoodBar(state, model, feedback)

        if (!draft.printed) {
            Ledger(state, model, feedback)
        } else {
            if (!draft.torn) BackRow { model.edit(StubRules::backToLedger) }
            ReceiptView(
                receipt = receipt,
                printed = draft.printed,
                torn = draft.torn,
                busy = state.tearing,
                feedback = feedback,
                copied = copied,
                onStamp = { stamp -> model.edit { StubRules.chooseStamp(it, stamp) } },
                onNote = { note -> model.edit { StubRules.changeNote(it, note) } },
                onTear = model::tear,
                onCopy = {
                    val clipboard =
                        context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                    clipboard.setPrimaryClip(
                        ClipData.newPlainText("Stub", StubRules.text(receipt)),
                    )
                    feedback.tap()
                    copied = true
                },
                onNewStub = {
                    feedback.printer()
                    model.newStub(carryMissed = false)
                },
            )
        }
    }
}

@Composable
private fun MoodBar(state: HomeState, model: StubViewModel, feedback: Feedback) {
    val colors = LocalStubColors.current
    val draft = state.draft
    val missed = draft.claims.count { it.status == ClaimStatus.MISSED }
    val shape = RoundedCornerShape(12.dp)
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(colors.surface)
            .border(1.dp, colors.border, shape)
            .padding(horizontal = 14.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            val evening = StubRules.isEvening(state.hour)
            Icon(if (evening) Icons.Moon else Icons.Sun, colors.accent, 14.dp)
            Label(
                StubRules.mood(draft, state.hour).line,
                size = 12.sp,
                weight = FontWeight.Bold,
            )
        }
        if (draft.torn && missed > 0) {
            PressBox(
                onClick = {
                    feedback.printer()
                    model.newStub(carryMissed = true)
                },
                fill = colors.accent,
                radius = 6.dp,
                minHeight = 44.dp,
            ) {
                ButtonContent("Roll $missed missed over", Color.White, Icons.Restart, 11.sp)
            }
        }
        if (!draft.printed && draft.claims.isNotEmpty()) {
            PressBox(
                onClick = {
                    feedback.printer()
                    feedback.buzz(15, 25, 15)
                    model.edit(StubRules::print)
                },
                fill = colors.surfaceAlt,
                radius = 6.dp,
                minHeight = 44.dp,
            ) {
                ButtonContent("Print Stub", colors.text, Icons.Sparkles, 11.sp)
            }
        }
    }
}

@Composable
private fun BackRow(onBack: () -> Unit) {
    val colors = LocalStubColors.current
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        PressBox(onClick = onBack, padding = 0.dp) {
            ButtonContent("Back to Ledger", colors.text, Icons.Back, 12.sp)
        }
        Label("Stamp & rip to archive", color = colors.muted, size = 12.sp)
    }
}

@Composable
private fun Overdue(date: String, onDiscard: () -> Unit) {
    val colors = LocalStubColors.current
    var asking by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(12.dp)
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(colors.surface)
            .border(1.dp, colors.accent, shape)
            .padding(horizontal = 14.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Label(
            "$date is still open. Tear it to start today.",
            modifier = Modifier.weight(1f),
            size = 12.sp,
            weight = FontWeight.Bold,
        )
        PressBox(onClick = { asking = true }) {
            Label("Discard", color = colors.muted, size = 11.sp, weight = FontWeight.Bold)
        }
    }
    if (asking) {
        AlertDialog(
            onDismissRequest = { asking = false },
            text = { Text("Discard the unfinished stub from $date?") },
            confirmButton = {
                TextButton(
                    onClick = {
                        asking = false
                        onDiscard()
                    },
                ) {
                    Text("Discard")
                }
            },
            dismissButton = { TextButton(onClick = { asking = false }) { Text("Cancel") } },
        )
    }
}

@Composable
private fun SaveWarning(onRetry: () -> Unit) {
    val colors = LocalStubColors.current
    PressBox(
        onClick = onRetry,
        modifier = Modifier.fillMaxWidth(),
        fill = colors.surface,
        outline = colors.accent,
    ) {
        Label("Something could not be saved. Tap to retry.", size = 12.sp, weight = FontWeight.Bold)
    }
}
