package io.github.thesamarian.stub.ui.kit

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun Label(
    text: String,
    modifier: Modifier = Modifier,
    color: Color = LocalStubColors.current.text,
    size: TextUnit = 14.sp,
    weight: FontWeight = FontWeight.Normal,
    font: FontFamily = Sans,
    spacing: TextUnit = 0.sp,
    decoration: TextDecoration? = null,
    maxLines: Int = Int.MAX_VALUE,
) {
    BasicText(
        text = text,
        modifier = modifier,
        style = TextStyle(
            color = color,
            fontSize = size,
            fontWeight = weight,
            fontFamily = font,
            letterSpacing = spacing,
            textDecoration = decoration,
        ),
        maxLines = maxLines,
        overflow = TextOverflow.Ellipsis,
    )
}

@Composable
fun Icon(icon: ImageVector, tint: Color, size: Dp = 16.dp, description: String? = null) {
    Image(
        imageVector = icon,
        contentDescription = description,
        modifier = Modifier.size(size),
        colorFilter = ColorFilter.tint(tint),
    )
}

/** A tappable box that shrinks slightly while pressed, like the web app's buttons. */
@Composable
fun PressBox(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    fill: Color = Color.Transparent,
    outline: Color? = null,
    radius: Dp = 12.dp,
    minHeight: Dp = 40.dp,
    minWidth: Dp = 40.dp,
    padding: Dp = 12.dp,
    content: @Composable () -> Unit,
) {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.95f else 1f, label = "press")
    val shape = RoundedCornerShape(radius)
    val bordered = if (outline != null) Modifier.border(1.dp, outline, shape) else Modifier
    Box(
        modifier = modifier
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .defaultMinSize(minWidth = minWidth, minHeight = minHeight)
            .clip(shape)
            .background(fill)
            .then(bordered)
            .clickable(
                interactionSource = interaction,
                indication = null,
                enabled = enabled,
                onClick = onClick,
            )
            .padding(horizontal = padding),
        contentAlignment = Alignment.Center,
    ) {
        content()
    }
}

/** An icon and a word, centred. */
@Composable
fun ButtonContent(
    text: String,
    color: Color,
    icon: ImageVector? = null,
    size: TextUnit = 14.sp,
    weight: FontWeight = FontWeight.Bold,
    font: FontFamily = Sans,
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        if (icon != null) Icon(icon, color)
        Label(text, color = color, size = size, weight = weight, font = font)
    }
}

@Composable
fun Field(
    value: String,
    onChange: (String) -> Unit,
    placeholder: String,
    maxLength: Int,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    textColor: Color = LocalStubColors.current.text,
    mutedColor: Color = LocalStubColors.current.muted,
    fill: Color = LocalStubColors.current.surfaceAlt,
    outline: Color = LocalStubColors.current.border,
    minHeight: Dp = 46.dp,
    font: FontFamily = Sans,
    onDone: () -> Unit = {},
) {
    val shape = RoundedCornerShape(12.dp)
    val style = TextStyle(color = textColor, fontSize = 14.sp, fontFamily = font)
    BasicTextField(
        value = value,
        onValueChange = { onChange(it.take(maxLength)) },
        enabled = enabled,
        singleLine = true,
        textStyle = style,
        cursorBrush = SolidColor(textColor),
        keyboardOptions = KeyboardOptions(
            capitalization = KeyboardCapitalization.Sentences,
            imeAction = ImeAction.Done,
        ),
        keyboardActions = KeyboardActions(onDone = { onDone() }),
        modifier = modifier.alpha(if (enabled) 1f else 0.5f),
        decorationBox = { inner ->
            Box(
                modifier = Modifier
                    .defaultMinSize(minHeight = minHeight)
                    .clip(shape)
                    .background(fill)
                    .border(1.dp, outline, shape)
                    .padding(horizontal = 14.dp),
                contentAlignment = Alignment.CenterStart,
            ) {
                if (value.isEmpty()) {
                    Label(placeholder, color = mutedColor, size = 13.sp, font = font, maxLines = 1)
                }
                inner()
            }
        },
    )
}
