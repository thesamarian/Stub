package io.github.thesamarian.stub.ui.home

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.thesamarian.stub.domain.ClaimStatus
import io.github.thesamarian.stub.domain.EdgeStyle
import io.github.thesamarian.stub.domain.Receipt
import io.github.thesamarian.stub.domain.StubRules
import io.github.thesamarian.stub.ui.kit.ButtonContent
import io.github.thesamarian.stub.ui.kit.Field
import io.github.thesamarian.stub.ui.kit.Icons
import io.github.thesamarian.stub.ui.kit.Label
import io.github.thesamarian.stub.ui.kit.LocalStubColors
import io.github.thesamarian.stub.ui.kit.PressBox

private const val TEAR_AT = 0.82f

@Composable
fun ReceiptView(
    receipt: Receipt,
    printed: Boolean,
    torn: Boolean,
    busy: Boolean,
    feedback: Feedback,
    copied: Boolean,
    onStamp: (String) -> Unit,
    onNote: (String) -> Unit,
    onTear: () -> Unit,
    onCopy: () -> Unit,
    onNewStub: () -> Unit,
) {
    val colors = LocalStubColors.current
    val editable = printed && !torn
    var progress by remember { mutableFloatStateOf(0f) }
    var direction by remember { mutableFloatStateOf(1f) }
    val slide = remember { Animatable(if (torn) 1f else 0f) }

    LaunchedEffect(Unit) { slide.animateTo(1f, spring(dampingRatio = 0.65f, stiffness = 300f)) }
    // A tear that could not be saved puts the line back.
    LaunchedEffect(busy, torn) { if (!busy && !torn) progress = 0f }

    fun tearNow() {
        feedback.rip()
        feedback.buzz(30, 20, 45)
        onTear()
    }

    Column(
        modifier = Modifier.graphicsLayer {
            alpha = slide.value.coerceIn(0f, 1f)
            translationY = (slide.value - 1f) * 36.dp.toPx()
        },
    ) {
        PaperEdge(receipt.theme.edge, top = true)
        ReceiptTop(receipt, editable, feedback, onStamp)
        TearLine(
            enabled = editable && !busy,
            editable = editable,
            progress = progress,
            onStart = { direction = it },
            onProgress = { value ->
                val step = (value * 8).toInt()
                if (step > (progress * 8).toInt() && value < TEAR_AT) {
                    feedback.drag(value)
                    feedback.buzz(8)
                }
                progress = value
            },
            onTear = {
                progress = 1f
                tearNow()
            },
        )
        Column(
            modifier = Modifier.graphicsLayer {
                translationY = (if (torn) 10f else progress * 14f) * density
                rotationZ = if (torn) 0f else progress * -1.8f * direction
            },
        ) {
            ReceiptBottom(receipt, editable, feedback, onNote)
            PaperEdge(receipt.theme.edge, top = false)
        }
    }

    if (editable) {
        PressBox(onClick = { if (!busy) tearNow() }, modifier = Modifier.fillMaxWidth()) {
            ButtonContent("Or tap here to tear stub", colors.text, Icons.Scissors, 12.sp)
        }
    }
    if (torn) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            PressBox(
                onClick = onCopy,
                modifier = Modifier.weight(1f),
                fill = colors.surface,
                outline = colors.border,
                minHeight = 46.dp,
            ) {
                ButtonContent(
                    if (copied) "Copied" else "Copy Text",
                    colors.text,
                    if (copied) Icons.Check else Icons.Copy,
                )
            }
            PressBox(
                onClick = onNewStub,
                modifier = Modifier.weight(1f),
                fill = colors.surface,
                outline = colors.border,
                minHeight = 46.dp,
            ) {
                ButtonContent("New Stub", colors.text, Icons.Restart)
            }
        }
    }
}

@Composable
private fun PaperText(
    text: String,
    modifier: Modifier = Modifier,
    color: Color = LocalStubColors.current.ink,
    size: Int = 14,
    bold: Boolean = false,
    decoration: TextDecoration? = null,
) {
    Label(
        text = text,
        modifier = modifier,
        color = color,
        size = size.sp,
        weight = if (bold) FontWeight.Bold else FontWeight.Normal,
        font = LocalStubColors.current.receiptFont,
        decoration = decoration,
    )
}

@Composable
private fun Rule() {
    Box(Modifier.fillMaxWidth().height(1.dp).background(LocalStubColors.current.paperBorder))
}

@Composable
private fun ReceiptTop(
    receipt: Receipt,
    editable: Boolean,
    feedback: Feedback,
    onStamp: (String) -> Unit,
) {
    val colors = LocalStubColors.current
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(colors.paper)
            .padding(horizontal = 20.dp, vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(verticalAlignment = Alignment.Bottom) {
            PaperText("STUB", Modifier.weight(1f), size = 20, bold = true)
            PaperText(
                "${receipt.serial} \u00B7 ${receipt.displayDate}",
                color = colors.inkMuted,
                size = 11,
            )
        }
        PaperText("ISSUED TO: ${receipt.moniker.uppercase()}", color = colors.inkMuted, size = 11)
        Rule()
        PaperText("CLAIMED FOR TODAY", color = colors.inkMuted, size = 11, bold = true)
        if (receipt.claims.isEmpty()) {
            PaperText("No claims locked.", color = colors.inkMuted, size = 12)
        }
        receipt.claims.forEach { claim ->
            val done = claim.status == ClaimStatus.DONE
            val missed = claim.status == ClaimStatus.MISSED
            val mark = when (claim.status) {
                ClaimStatus.DONE -> "[DONE]"
                ClaimStatus.MISSED -> "[MISSED]"
                ClaimStatus.PENDING -> "[OPEN]"
            }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                PaperText(
                    mark,
                    color = if (done) colors.paperAccent else colors.inkMuted,
                    size = 11,
                    bold = true,
                )
                Column {
                    PaperText(
                        claim.text,
                        color = if (missed) colors.ink.copy(alpha = 0.6f) else colors.ink,
                        decoration = if (missed) TextDecoration.LineThrough else null,
                    )
                    val reason = claim.missReason
                    if (missed && !reason.isNullOrEmpty()) {
                        PaperText("Reason: $reason", color = colors.paperAccent, size = 11)
                    }
                }
            }
        }
        if (receipt.sideQuests.isNotEmpty()) {
            PaperText("*SIDE QUESTS*", color = colors.inkMuted, size = 11, bold = true)
            receipt.sideQuests.forEach { quest ->
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    PaperText("+", color = colors.paperAccent, size = 12, bold = true)
                    PaperText(quest.text, size = 12)
                }
            }
        }
        if (editable) StampPicker(receipt.stamp, feedback, onStamp)
    }
}

@Composable
private fun StampPicker(selected: String, feedback: Feedback, onStamp: (String) -> Unit) {
    val colors = LocalStubColors.current
    var custom by rememberSaveable { mutableStateOf("") }

    fun apply() {
        if (custom.isBlank()) return
        feedback.thud()
        feedback.buzz(18)
        onStamp(custom)
        custom = ""
    }

    Rule()
    PaperText("STAMP", color = colors.inkMuted, size = 11, bold = true)
    StubRules.STAMPS.chunked(2).forEach { pair ->
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            pair.forEach { option ->
                val active = selected == option
                PressBox(
                    onClick = {
                        feedback.tap()
                        onStamp(option)
                    },
                    fill = if (active) colors.paperAccent else Color.Transparent,
                    outline = if (active) colors.paperAccent else colors.paperBorder,
                    radius = 4.dp,
                    minHeight = 36.dp,
                    padding = 10.dp,
                ) {
                    PaperText(
                        option,
                        color = if (active) Color.White else colors.ink,
                        size = 11,
                        bold = true,
                    )
                }
            }
        }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        Field(
            value = custom,
            onChange = { custom = it.uppercase() },
            placeholder = "+ Custom Stamp... (max 16)",
            maxLength = StubRules.STAMP_LENGTH,
            modifier = Modifier.weight(1f),
            textColor = colors.ink,
            mutedColor = colors.inkMuted,
            fill = Color.Transparent,
            outline = colors.paperBorder,
            minHeight = 38.dp,
            font = colors.receiptFont,
            onDone = ::apply,
        )
        PressBox(
            onClick = ::apply,
            enabled = custom.isNotBlank(),
            fill = colors.paperAccent,
            radius = 4.dp,
            minHeight = 38.dp,
        ) {
            PaperText("APPLY", color = Color.White, size = 11, bold = true)
        }
    }
}

@Composable
private fun ReceiptBottom(
    receipt: Receipt,
    editable: Boolean,
    feedback: Feedback,
    onNote: (String) -> Unit,
) {
    val colors = LocalStubColors.current
    val scale = remember { Animatable(1f) }
    var first by remember { mutableStateOf(true) }
    var note by remember(receipt.id, editable) { mutableStateOf(receipt.note) }

    LaunchedEffect(receipt.stamp) {
        if (!first) {
            scale.snapTo(1.65f)
            scale.animateTo(1f, tween(240))
        }
        first = false
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(colors.paper)
            .padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 20.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(modifier = Modifier.weight(1f)) {
                PaperText("COMPLETION", color = colors.inkMuted, size = 11, bold = true)
                PaperText("${receipt.honestyRate}%", size = 36, bold = true)
            }
            PaperText(
                receipt.stamp,
                modifier = Modifier
                    .graphicsLayer {
                        scaleX = scale.value
                        scaleY = scale.value
                        rotationZ = -6f
                    }
                    .border(3.dp, colors.stampInk)
                    .padding(horizontal = 12.dp, vertical = 6.dp),
                color = colors.stampInk,
                size = 12,
                bold = true,
            )
        }
        PaperText(
            StubRules.verdict(receipt.claims, receipt.sideQuests.size).uppercase(),
            color = colors.paperAccent,
            size = 11,
            bold = true,
        )
        if (editable) {
            PaperText("PERSONAL NOTE / REFLECTION", color = colors.inkMuted, size = 11, bold = true)
            Field(
                value = note,
                onChange = {
                    note = it
                    onNote(it)
                },
                placeholder = "Add a brief note for today...",
                maxLength = StubRules.NOTE_LENGTH,
                modifier = Modifier.fillMaxWidth(),
                textColor = colors.ink,
                mutedColor = colors.inkMuted,
                fill = Color.Transparent,
                outline = colors.paperBorder,
                minHeight = 38.dp,
                font = colors.receiptFont,
            )
        } else {
            PaperText(receipt.note, size = 12)
        }
    }
}

/** The perforation. Swiping across it tears the stub. */
@Composable
private fun TearLine(
    enabled: Boolean,
    editable: Boolean,
    progress: Float,
    onStart: (Float) -> Unit,
    onProgress: (Float) -> Unit,
    onTear: () -> Unit,
) {
    val colors = LocalStubColors.current
    val start by rememberUpdatedState(onStart)
    val move by rememberUpdatedState(onProgress)
    val tear by rememberUpdatedState(onTear)
    val gesture = if (!enabled) Modifier else Modifier.pointerInput(Unit) {
        var travelled = 0f
        var direction = 1f
        var done = false
        detectHorizontalDragGestures(
            onDragStart = { offset ->
                travelled = 0f
                done = false
                direction = if (offset.x > size.width * 0.55f) -1f else 1f
                start(direction)
            },
            onDragEnd = { if (!done) move(0f) },
            onDragCancel = { if (!done) move(0f) },
        ) { change, amount ->
            change.consume()
            if (done) return@detectHorizontalDragGestures
            travelled += amount * direction
            val usable = maxOf(size.width * 0.72f, 120.dp.toPx())
            val value = (travelled / usable).coerceIn(0f, 1f)
            if (value >= TEAR_AT) {
                done = true
                tear()
            } else {
                move(value)
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(48.dp)
            .background(colors.paper)
            .then(gesture),
        contentAlignment = Alignment.Center,
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val middle = size.height / 2
            if (progress > 0f) {
                drawRect(
                    colors.paperAccent.copy(alpha = 0.25f),
                    size = Size(size.width * progress, size.height),
                )
            }
            drawLine(
                color = if (progress > 0.15f) colors.paperAccent else colors.paperBorder,
                start = Offset(16.dp.toPx(), middle),
                end = Offset(size.width - 16.dp.toPx(), middle),
                strokeWidth = 2.dp.toPx(),
                pathEffect = PathEffect.dashPathEffect(floatArrayOf(6.dp.toPx(), 5.dp.toPx())),
            )
            drawCircle(colors.backdropStart, 10.dp.toPx(), Offset(0f, middle))
            drawCircle(colors.backdropStart, 10.dp.toPx(), Offset(size.width, middle))
        }
        if (editable) {
            val percent = (progress * 100).toInt()
            Box(Modifier.background(colors.paperSolid, RoundedCornerShape(4.dp))) {
                ButtonContent(
                    if (progress > 0.08f) "TEARING $percent%" else "SWIPE ACROSS TO TEAR",
                    colors.paperAccent,
                    Icons.Scissors,
                    11.sp,
                    font = colors.receiptFont,
                )
            }
        }
    }
}

@Composable
private fun PaperEdge(edge: EdgeStyle, top: Boolean) {
    val paper = LocalStubColors.current.paper
    val height = if (edge == EdgeStyle.SERRATED) 10.dp else 8.dp
    Canvas(Modifier.fillMaxWidth().height(height)) {
        val tooth = 14.dp.toPx()
        val path = Path()
        // Drawn as a bottom edge, then mirrored for the top.
        fun y(value: Float) = if (top) size.height - value else value
        path.moveTo(0f, y(0f))
        var x = 0f
        while (x < size.width) {
            val end = minOf(x + tooth, size.width)
            when (edge) {
                EdgeStyle.SERRATED -> {
                    path.lineTo(minOf(x + tooth / 2, size.width), y(size.height))
                    path.lineTo(end, y(0f))
                }
                EdgeStyle.PERFORATED -> {
                    val radius = 4.dp.toPx()
                    val centre = x + tooth / 2
                    path.lineTo(x, y(size.height))
                    path.lineTo(centre - radius, y(size.height))
                    path.quadraticTo(centre, y(size.height - radius * 2), centre + radius, y(size.height))
                    path.lineTo(end, y(size.height))
                }
                EdgeStyle.CLEAN -> {
                    path.lineTo(x, y(size.height))
                    path.lineTo(end, y(size.height))
                }
            }
            x += tooth
        }
        path.lineTo(size.width, y(0f))
        path.close()
        drawPath(path, paper)
    }
}
