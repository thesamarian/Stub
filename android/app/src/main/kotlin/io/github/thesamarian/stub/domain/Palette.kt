package io.github.thesamarian.stub.domain

import kotlin.math.pow
import kotlin.math.roundToInt

/** Screen colours worked out from a theme the same way v1.3.1 did. Values are 0xAARRGGBB. */
data class Palette(
    val backdropStart: Long,
    val backdropEnd: Long,
    val surface: Long,
    val surfaceAlt: Long,
    val text: Long,
    val muted: Long,
    val border: Long,
    val accent: Long,
    val paper: Long,
    val paperSolid: Long,
    val ink: Long,
    val inkMuted: Long,
    val paperBorder: Long,
    val paperAccent: Long,
    val stampInk: Long,
    val lightBackdrop: Boolean,
) {
    companion object {
        fun of(theme: Theme): Palette {
            val gradient = theme.backdropType == BackdropType.GRADIENT
            val start = rgb(if (gradient) theme.backdropGradA else theme.backdropSolid)
            val end = if (gradient) rgb(theme.backdropGradB) else start
            val light = isLight(start)
            val paper = rgb(theme.paper)
            val ink = rgb(theme.ink)
            val accent = rgb(theme.accent)
            val paperAlpha = if (theme.glassEnabled) theme.glassOpacity else 1.0
            return Palette(
                backdropStart = argb(start),
                backdropEnd = argb(end),
                surface = argb(if (light) 0xFCFCFC else shift(start, 10)),
                surfaceAlt = argb(if (light) 0xF0EEF4 else shift(start, 20)),
                text = argb(if (light) 0x18181B else 0xF5F4EF),
                muted = argb(if (light) 0x52525B else 0xA1A1AA),
                border = if (light) argb(0x18181B, 0.14) else argb(0xFFFFFF, 0.13),
                accent = argb(if (contrast(accent, start) < 3) 0x71717A else accent),
                paper = argb(paper, paperAlpha),
                paperSolid = argb(paper),
                ink = argb(ink),
                inkMuted = argb(ink, 0.62),
                paperBorder = argb(ink, if (isLight(paper)) 0.18 else 0.22),
                paperAccent = argb(accent),
                stampInk = argb(stamp(theme, paper, accent)),
                lightBackdrop = light,
            )
        }

        private fun stamp(theme: Theme, paper: Int, accent: Int): Int = when (theme.stampInk) {
            StampInk.AUTO -> when {
                isLight(paper) && isLight(accent) -> shift(accent, -70)
                !isLight(paper) && !isLight(accent) -> shift(accent, 85)
                else -> accent
            }
            StampInk.RED -> 0xDC2626
            StampInk.BLACK -> 0x111113
            StampInk.ACCENT, null -> accent
        }

        private fun rgb(hex: String): Int {
            val clean = hex.removePrefix("#").trim()
            val full = if (clean.length == 3) clean.map { "$it$it" }.joinToString("") else clean
            return full.toIntOrNull(16)?.and(0xFFFFFF) ?: 0x111113
        }

        private fun channels(rgb: Int) = listOf(rgb shr 16 and 255, rgb shr 8 and 255, rgb and 255)

        private fun argb(rgb: Int, alpha: Double = 1.0): Long =
            ((alpha * 255).roundToInt().toLong() shl 24) or rgb.toLong()

        private fun isLight(rgb: Int): Boolean {
            val (r, g, b) = channels(rgb)
            return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.56
        }

        private fun shift(rgb: Int, amount: Int): Int {
            val (r, g, b) = channels(rgb).map { (it + amount).coerceIn(0, 255) }
            return (r shl 16) or (g shl 8) or b
        }

        private fun luminance(rgb: Int): Double {
            val (r, g, b) = channels(rgb).map {
                val c = it / 255.0
                if (c <= 0.03928) c / 12.92 else ((c + 0.055) / 1.055).pow(2.4)
            }
            return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }

        private fun contrast(a: Int, b: Int): Double {
            val (low, high) = listOf(luminance(a), luminance(b)).sorted()
            return (high + 0.05) / (low + 0.05)
        }
    }
}
