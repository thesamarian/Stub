package io.github.thesamarian.stub.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.thesamarian.stub.data.StubSnapshot
import io.github.thesamarian.stub.domain.BackdropType
import io.github.thesamarian.stub.domain.Claim
import io.github.thesamarian.stub.domain.ClaimStatus
import io.github.thesamarian.stub.domain.Receipt
import io.github.thesamarian.stub.domain.SideQuest
import io.github.thesamarian.stub.domain.Theme
import io.github.thesamarian.stub.domain.ThemeMode

private val Backdrop = Color(0xFF0D0D0F)
private val Paper = Color(0xFFF7F5EE)
private val Accent = Color(0xFFD94E28)

/** Temporary screen for checking the data layer. The real Stub screens replace it. */
@Composable
fun ImportScreen(
    version: String,
    state: ImportUiState,
    onPickFile: (Uri) -> Unit,
    onReplaceSettings: (Boolean) -> Unit,
    onConfirm: () -> Unit,
    onCancel: () -> Unit,
) {
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) onPickFile(uri)
    }
    val colors = darkColorScheme(
        primary = Accent,
        onPrimary = Paper,
        background = Backdrop,
        onBackground = Paper,
        surface = Backdrop,
        onSurface = Paper,
    )

    MaterialTheme(colorScheme = colors) {
        Surface(modifier = Modifier.fillMaxSize(), color = Backdrop, contentColor = Paper) {
            LazyColumn(
                modifier = Modifier.systemBarsPadding(),
                contentPadding = PaddingValues(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                item {
                    Text("Drawer (data view)", fontSize = 26.sp, fontWeight = FontWeight.Bold)
                    Text("TEST BUILD $version", color = Accent, fontFamily = FontFamily.Monospace)
                }
                item {
                    Button(onClick = { picker.launch(arrayOf("*/*")) }, enabled = !state.busy) {
                        Text(if (state.busy) "Working..." else "Import v1 backup")
                    }
                }
                state.message?.let { message -> item { Text(message, color = Accent) } }
                state.pending?.let { pending ->
                    item {
                        PreviewCard(pending, state.busy, onReplaceSettings, onConfirm, onCancel)
                    }
                }
                state.snapshot?.let { snapshot ->
                    item { Summary(snapshot) }
                    items(snapshot.receipts, key = { it.id }) { ReceiptCard(it) }
                }
            }
        }
    }
}

@Composable
private fun PreviewCard(
    pending: PendingImport,
    busy: Boolean,
    onReplaceSettings: (Boolean) -> Unit,
    onConfirm: () -> Unit,
    onCancel: () -> Unit,
) {
    val backup = pending.backup
    Card {
        Text("In this file", fontWeight = FontWeight.Bold)
        Text("${pending.newReceipts} new receipts, ${pending.duplicates} already here")
        if (backup.unreadableReceipts > 0) {
            Text("${backup.unreadableReceipts} receipts are damaged and will be skipped")
        }
        if (backup.draftUnreadable) Text("The unfinished day is damaged and will be skipped")
        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(checked = pending.replaceSettings, onCheckedChange = onReplaceSettings)
            Text("Also replace theme, name and reminders")
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = onConfirm, enabled = !busy) { Text("Import") }
            OutlinedButton(onClick = onCancel, enabled = !busy) { Text("Cancel") }
        }
    }
}

@Composable
private fun Summary(snapshot: StubSnapshot) {
    val settings = snapshot.settings
    val reminders = settings.reminders
    Card {
        Text("On this phone", fontWeight = FontWeight.Bold)
        Text("Receipts: ${snapshot.receipts.size}")
        Text("Name: ${settings.moniker}")
        ThemeLine(settings.theme)
        Text("Morning ${reminders.morningTime}: ${onOff(reminders.morningEnabled)}")
        Text("Evening ${reminders.eveningTime}: ${onOff(reminders.eveningEnabled)}")
        Text("Sound: ${onOff(!settings.soundMuted)}")
        HorizontalDivider()
        val draft = snapshot.draft
        if (draft == null) {
            Text("Saved day: none")
        } else {
            val status = when {
                draft.torn -> "torn"
                draft.locked -> "locked"
                else -> "not locked"
            }
            Text("Saved day: ${draft.dateIso}, $status")
            ClaimLines(draft.claims)
            QuestLines(draft.sideQuests)
            draft.customNote?.let { Text("Note: $it") }
        }
    }
}

@Composable
private fun ReceiptCard(receipt: Receipt) {
    Card {
        Text("${receipt.displayDate}  ${receipt.serial}", fontWeight = FontWeight.Bold)
        Text("${receipt.stamp}  (${receipt.honestyRate}%)", color = Accent)
        ClaimLines(receipt.claims)
        QuestLines(receipt.sideQuests)
        if (receipt.note.isNotEmpty()) Text("Note: ${receipt.note}")
        ThemeLine(receipt.theme)
    }
}

@Composable
private fun Card(content: @Composable () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, Paper.copy(alpha = 0.25f))
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        content()
    }
}

@Composable
private fun ClaimLines(claims: List<Claim>) {
    claims.forEach { claim ->
        val mark = when (claim.status) {
            ClaimStatus.PENDING -> "[ ]"
            ClaimStatus.DONE -> "[x]"
            ClaimStatus.MISSED -> "[-]"
        }
        val reason = claim.missReason?.let { " ($it)" }.orEmpty()
        Text("$mark ${claim.text}$reason", fontFamily = FontFamily.Monospace)
    }
}

@Composable
private fun QuestLines(sideQuests: List<SideQuest>) {
    sideQuests.forEach { Text("+ ${it.text}", fontFamily = FontFamily.Monospace) }
}

/** Swatches in order: backdrop start, backdrop end, paper, ink, accent. */
@Composable
private fun ThemeLine(theme: Theme) {
    val custom = if (theme.mode == ThemeMode.CUSTOM) " (custom)" else ""
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Text("${theme.vibe.label}$custom", fontSize = 12.sp)
        val solid = theme.backdropType == BackdropType.SOLID
        listOf(
            if (solid) theme.backdropSolid else theme.backdropGradA,
            if (solid) theme.backdropSolid else theme.backdropGradB,
            theme.paper,
            theme.ink,
            theme.accent,
        ).forEach { Swatch(it) }
    }
}

@Composable
private fun Swatch(hex: String) {
    val color = try {
        Color(android.graphics.Color.parseColor(hex))
    } catch (_: IllegalArgumentException) {
        Color.Transparent
    }
    Box(
        modifier = Modifier
            .size(16.dp)
            .background(color)
            .border(1.dp, Paper.copy(alpha = 0.4f)),
    )
}

private fun onOff(value: Boolean): String = if (value) "on" else "off"
