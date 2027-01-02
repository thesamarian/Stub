package io.github.thesamarian.stub.domain

/** The 13 built-in themes, with the same values as v1.3.1. */
object ThemePresets {
    fun of(vibe: Vibe): Theme = when (vibe) {
        Vibe.CLASSIC -> solid(vibe, "#0D0D0F", "#1C1C22", "#F7F5EE", "#111113", "#D94E28")
        Vibe.MIDNIGHT -> solid(vibe, "#07080A", "#10161B", "#17191E", "#E7F9F0", "#34D399")
        Vibe.DREAMY -> gradient(vibe, "#E8DDF7", "#F7DCEB", 160.0, "#FDFBFE", "#3B1E4A", "#9333EA")
        Vibe.SUNSET -> gradient(vibe, "#FBD5BA", "#F3A996", 160.0, "#FFF8F0", "#3A1D12", "#C84B1D")
        Vibe.MINT -> solid(vibe, "#CBE0D3", "#B2D0BF", "#F6F4EA", "#1C3A2F", "#0F766E")
        Vibe.LILY -> gradient(vibe, "#E7EEF5", "#F3E8F7", 155.0, "#FCFBF9", "#23273A", "#7C5DFA")
        Vibe.DARK_PURPLE -> gradient(vibe, "#0D0816", "#1B102E", 160.0, "#160E24", "#F3EBFF", "#A855F7")
        Vibe.MONOCHROME -> solid(vibe, "#111111", "#1E1E1E", "#FFFFFF", "#000000", "#18181B")
        Vibe.BEIGE -> solid(vibe, "#E6DEC8", "#D8CCB0", "#FBF7EE", "#2E261B", "#9A5B13")
        Vibe.ROSE -> gradient(vibe, "#FDE2E7", "#F9C5D1", 160.0, "#FFF9FA", "#3B111C", "#E11D48")
        Vibe.DARK_ROSE -> gradient(vibe, "#14070B", "#260C14", 160.0, "#1D0A10", "#FFE4EC", "#FB7185")
        Vibe.SKY -> gradient(vibe, "#DCEEFB", "#C2E2FA", 160.0, "#F9FCFF", "#12293D", "#0284C7")
        Vibe.DARK_SKY -> gradient(vibe, "#07111C", "#0D2136", 160.0, "#0C1928", "#E6F4FF", "#38BDF8")
    }

    private fun solid(
        vibe: Vibe,
        backdrop: String,
        gradientEnd: String,
        paper: String,
        ink: String,
        accent: String,
    ): Theme = gradient(vibe, backdrop, gradientEnd, 160.0, paper, ink, accent)
        .copy(backdropType = BackdropType.SOLID)

    private fun gradient(
        vibe: Vibe,
        start: String,
        end: String,
        angle: Double,
        paper: String,
        ink: String,
        accent: String,
    ): Theme = Theme(
        mode = ThemeMode.PRESET,
        vibe = vibe,
        backdropType = BackdropType.GRADIENT,
        backdropSolid = start,
        backdropGradA = start,
        backdropGradB = end,
        backdropAngle = angle,
        paper = paper,
        ink = ink,
        accent = accent,
        glassEnabled = false,
        glassBlur = 8.0,
        glassOpacity = 0.82,
        edge = EdgeStyle.SERRATED,
        font = ReceiptFont.MONO,
        grain = true,
        stampInk = null,
        paperWear = null,
        tiltEnabled = null,
    )
}
