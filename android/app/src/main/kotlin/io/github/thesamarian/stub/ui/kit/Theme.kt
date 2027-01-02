package io.github.thesamarian.stub.ui.kit

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import io.github.thesamarian.stub.R
import io.github.thesamarian.stub.domain.Palette
import io.github.thesamarian.stub.domain.ReceiptFont
import io.github.thesamarian.stub.domain.Theme

val Mono = FontFamily(
    Font(R.font.jetbrains_mono_regular, FontWeight.Normal),
    Font(R.font.jetbrains_mono_bold, FontWeight.Bold),
)

val Sans = FontFamily(
    Font(R.font.jakarta_regular, FontWeight.Normal),
    Font(R.font.jakarta_bold, FontWeight.Bold),
)

val Serif = FontFamily(
    Font(R.font.fraunces_regular, FontWeight.Normal),
    Font(R.font.fraunces_bold, FontWeight.Bold),
)

@Immutable
data class StubColors(
    val backdropStart: Color,
    val backdropEnd: Color,
    val surface: Color,
    val surfaceAlt: Color,
    val text: Color,
    val muted: Color,
    val border: Color,
    val accent: Color,
    val paper: Color,
    val paperSolid: Color,
    val ink: Color,
    val inkMuted: Color,
    val paperBorder: Color,
    val paperAccent: Color,
    val stampInk: Color,
    val receiptFont: FontFamily,
) {
    companion object {
        fun of(theme: Theme): StubColors {
            val palette = Palette.of(theme)
            return StubColors(
                backdropStart = Color(palette.backdropStart),
                backdropEnd = Color(palette.backdropEnd),
                surface = Color(palette.surface),
                surfaceAlt = Color(palette.surfaceAlt),
                text = Color(palette.text),
                muted = Color(palette.muted),
                border = Color(palette.border),
                accent = Color(palette.accent),
                paper = Color(palette.paper),
                paperSolid = Color(palette.paperSolid),
                ink = Color(palette.ink),
                inkMuted = Color(palette.inkMuted),
                paperBorder = Color(palette.paperBorder),
                paperAccent = Color(palette.paperAccent),
                stampInk = Color(palette.stampInk),
                receiptFont = when (theme.font) {
                    ReceiptFont.MONO -> Mono
                    ReceiptFont.SANS -> Sans
                    ReceiptFont.SERIF -> Serif
                },
            )
        }
    }
}

val LocalStubColors = staticCompositionLocalOf<StubColors> { error("No Stub theme") }
