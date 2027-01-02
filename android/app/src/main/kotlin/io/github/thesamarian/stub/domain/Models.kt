package io.github.thesamarian.stub.domain

enum class ClaimStatus { PENDING, DONE, MISSED }

enum class ThemeMode { PRESET, CUSTOM }

enum class BackdropType { SOLID, GRADIENT }

enum class EdgeStyle { SERRATED, PERFORATED, CLEAN }

enum class ReceiptFont { MONO, SANS, SERIF }

enum class StampInk { ACCENT, AUTO, RED, BLACK }

enum class PaperWear { FRESH, FADED, AGED }

/** [id] is the value v1 wrote into its data. It must never change. */
enum class Vibe(val id: String, val label: String) {
    CLASSIC("classic", "Classic Thermal"),
    MIDNIGHT("midnight", "Midnight Void"),
    DREAMY("dreamy", "Lavender"),
    SUNSET("sunset", "Sunset Peach"),
    MINT("mint", "Retro Mint"),
    LILY("lily", "Lily Pond"),
    DARK_PURPLE("darkPurple", "Dark Purple"),
    MONOCHROME("monochrome", "Monochrome"),
    BEIGE("beige", "Warm Beige"),
    ROSE("rose", "Rose"),
    DARK_ROSE("darkRose", "Dark Rose"),
    SKY("sky", "Sky"),
    DARK_SKY("darkSky", "Dark Sky"),
}

data class Theme(
    val mode: ThemeMode,
    val vibe: Vibe,
    val backdropType: BackdropType,
    val backdropSolid: String,
    val backdropGradA: String,
    val backdropGradB: String,
    val backdropAngle: Double,
    val paper: String,
    val ink: String,
    val accent: String,
    val glassEnabled: Boolean,
    val glassBlur: Double,
    val glassOpacity: Double,
    val edge: EdgeStyle,
    val font: ReceiptFont,
    val grain: Boolean,
    val stampInk: StampInk?,
    val paperWear: PaperWear?,
    val tiltEnabled: Boolean?,
)

data class Claim(
    val id: String,
    val text: String,
    val status: ClaimStatus,
    val missReason: String?,
)

data class SideQuest(
    val id: String,
    val text: String,
    val createdAt: Long,
)

data class Receipt(
    val id: String,
    val dateIso: String,
    val displayDate: String,
    val serial: String,
    val moniker: String,
    val claims: List<Claim>,
    val sideQuests: List<SideQuest>,
    val honestyRate: Int,
    val stamp: String,
    val note: String,
    val theme: Theme,
    val tornAt: Long,
)

data class Draft(
    val dateIso: String,
    val locked: Boolean,
    val claims: List<Claim>,
    val sideQuests: List<SideQuest>,
    val printed: Boolean,
    val torn: Boolean,
    val tornReceipt: Receipt?,
    val chosenStamp: String?,
    val customNote: String?,
) {
    val isBlank: Boolean get() = !torn && claims.isEmpty() && sideQuests.isEmpty()
    val isUnfinished: Boolean get() = !torn && (claims.isNotEmpty() || sideQuests.isNotEmpty())
}

data class ReminderSettings(
    val morningEnabled: Boolean,
    val morningTime: String,
    val eveningEnabled: Boolean,
    val eveningTime: String,
)

data class AppSettings(
    val theme: Theme,
    val moniker: String,
    val onboarded: Boolean,
    val reminders: ReminderSettings,
    val soundMuted: Boolean,
) {
    companion object {
        const val DEFAULT_MONIKER = "LOCAL USER"

        val DEFAULT = AppSettings(
            theme = ThemePresets.of(Vibe.CLASSIC),
            moniker = DEFAULT_MONIKER,
            onboarded = false,
            reminders = ReminderSettings(
                morningEnabled = false,
                morningTime = "08:30",
                eveningEnabled = true,
                eveningTime = "21:00",
            ),
            soundMuted = false,
        )
    }
}
