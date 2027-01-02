package io.github.thesamarian.stub.data

import com.google.gson.JsonArray
import com.google.gson.JsonElement
import com.google.gson.JsonObject
import com.google.gson.JsonParseException
import com.google.gson.JsonParser
import io.github.thesamarian.stub.domain.AppSettings
import io.github.thesamarian.stub.domain.BackdropType
import io.github.thesamarian.stub.domain.Claim
import io.github.thesamarian.stub.domain.ClaimStatus
import io.github.thesamarian.stub.domain.Draft
import io.github.thesamarian.stub.domain.EdgeStyle
import io.github.thesamarian.stub.domain.PaperWear
import io.github.thesamarian.stub.domain.Receipt
import io.github.thesamarian.stub.domain.ReceiptFont
import io.github.thesamarian.stub.domain.ReminderSettings
import io.github.thesamarian.stub.domain.SideQuest
import io.github.thesamarian.stub.domain.StampInk
import io.github.thesamarian.stub.domain.Theme
import io.github.thesamarian.stub.domain.ThemeMode
import io.github.thesamarian.stub.domain.ThemePresets
import io.github.thesamarian.stub.domain.Vibe
import java.time.DateTimeException
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.roundToInt

/**
 * Reads and writes the JSON shapes v1.3.1 used, with the same validation rules.
 * Uses Gson's tree API only, so nothing depends on reflection.
 */
object JsonCodec {
    private const val SCHEMA = 1
    private val DATE = Regex("""\d{4}-\d{2}-\d{2}""")
    private val TIME = Regex("""([01]\d|2[0-3]):[0-5]\d""")
    private val DISPLAY_DATE = DateTimeFormatter.ofPattern("EEE, MMM d, yyyy", Locale.US)

    /** Returns null if [text] is not readable JSON. */
    fun parse(text: String): JsonElement? = try {
        JsonParser.parseString(text)
    } catch (_: JsonParseException) {
        null
    } catch (_: StackOverflowError) {
        null
    }

    fun readTheme(value: JsonElement?): Theme {
        val json = value.asObjectOrNull() ?: return ThemePresets.of(Vibe.CLASSIC)
        val vibeId = json.string("vibe")
        val vibe = Vibe.entries.firstOrNull { it.id == vibeId } ?: Vibe.CLASSIC
        val base = ThemePresets.of(vibe)
        return Theme(
            mode = json.enum<ThemeMode>("mode") ?: base.mode,
            vibe = vibe,
            backdropType = json.enum<BackdropType>("backdropType") ?: base.backdropType,
            backdropSolid = json.string("backdropSolid") ?: base.backdropSolid,
            backdropGradA = json.string("backdropGradA") ?: base.backdropGradA,
            backdropGradB = json.string("backdropGradB") ?: base.backdropGradB,
            backdropAngle = json.number("backdropAngle") ?: base.backdropAngle,
            paper = json.string("paper") ?: base.paper,
            ink = json.string("ink") ?: base.ink,
            accent = json.string("accent") ?: base.accent,
            glassEnabled = json.boolean("glassEnabled") ?: base.glassEnabled,
            glassBlur = (json.number("glassBlur") ?: base.glassBlur).coerceIn(0.0, 16.0),
            glassOpacity = (json.number("glassOpacity") ?: base.glassOpacity).coerceIn(0.35, 1.0),
            edge = json.enum<EdgeStyle>("edge") ?: base.edge,
            font = json.enum<ReceiptFont>("font") ?: base.font,
            grain = json.boolean("grain") ?: base.grain,
            stampInk = json.enum<StampInk>("stampInk"),
            paperWear = json.enum<PaperWear>("paperWear"),
            tiltEnabled = json.boolean("tiltEnabled"),
        )
    }

    fun readReceipt(value: JsonElement?): Receipt? {
        val json = value.asObjectOrNull() ?: return null
        val id = json.string("id")?.takeIf { it.isNotEmpty() } ?: return null
        val dateIso = json.string("dateISO")?.takeIf { DATE.matches(it) } ?: return null
        val serial = json.string("serial") ?: return null
        val claims = readList(json.get("claims"), ::readClaim) ?: return null
        val sideQuests = readList(json.present("sideQuests") ?: JsonArray(), ::readSideQuest)
            ?: return null
        return Receipt(
            id = id,
            dateIso = dateIso,
            displayDate = json.string("displayDate") ?: formatDate(dateIso),
            serial = serial,
            moniker = json.string("moniker") ?: AppSettings.DEFAULT_MONIKER,
            claims = claims,
            sideQuests = sideQuests,
            honestyRate = json.number("honestyRate")?.roundToInt() ?: honestyRate(claims),
            stamp = json.string("stamp").orEmpty(),
            note = json.string("note").orEmpty(),
            theme = readTheme(json.get("themeSnapshot")),
            tornAt = json.number("tornAt")?.toLong() ?: 0L,
        )
    }

    fun readDraft(value: JsonElement?, today: String): Draft? {
        val json = value.asObjectOrNull() ?: return null
        val claims = readList(json.present("claims") ?: JsonArray(), ::readClaim) ?: return null
        val sideQuests = readList(json.present("sideQuests") ?: JsonArray(), ::readSideQuest)
            ?: return null
        return Draft(
            dateIso = json.string("dateISO") ?: today,
            locked = json.truthy("locked"),
            claims = claims,
            sideQuests = sideQuests,
            printed = json.truthy("printed"),
            torn = json.truthy("torn"),
            tornReceipt = readReceipt(json.get("tornStub")),
            chosenStamp = json.string("chosenStamp"),
            customNote = json.string("customNote"),
        )
    }

    fun readTime(json: JsonObject, name: String, fallback: String): String =
        json.string(name)?.takeIf { TIME.matches(it) } ?: fallback

    fun encodeTheme(theme: Theme): String = writeTheme(theme).toString()

    fun decodeTheme(text: String): Theme = readTheme(parse(text))

    fun encodeDraft(draft: Draft): String = JsonObject().apply {
        addProperty("schema", SCHEMA)
        addProperty("dateISO", draft.dateIso)
        addProperty("locked", draft.locked)
        add("claims", writeClaims(draft.claims))
        add("sideQuests", writeSideQuests(draft.sideQuests))
        addProperty("printed", draft.printed)
        addProperty("torn", draft.torn)
        draft.tornReceipt?.let { add("tornStub", writeReceipt(it)) }
        draft.chosenStamp?.let { addProperty("chosenStamp", it) }
        draft.customNote?.let { addProperty("customNote", it) }
    }.toString()

    fun decodeDraft(text: String, today: String): Draft? = readDraft(parse(text), today)

    fun encodeSettings(settings: AppSettings): String = JsonObject().apply {
        addProperty("schema", SCHEMA)
        add("theme", writeTheme(settings.theme))
        addProperty("moniker", settings.moniker)
        addProperty("onboarded", settings.onboarded)
        addProperty("morningEnabled", settings.reminders.morningEnabled)
        addProperty("morningTime", settings.reminders.morningTime)
        addProperty("eveningEnabled", settings.reminders.eveningEnabled)
        addProperty("eveningTime", settings.reminders.eveningTime)
        addProperty("soundMuted", settings.soundMuted)
    }.toString()

    fun decodeSettings(text: String): AppSettings? {
        val json = parse(text).asObjectOrNull() ?: return null
        val defaults = AppSettings.DEFAULT
        return AppSettings(
            theme = readTheme(json.get("theme")),
            moniker = json.string("moniker") ?: defaults.moniker,
            onboarded = json.boolean("onboarded") ?: defaults.onboarded,
            reminders = ReminderSettings(
                morningEnabled = json.boolean("morningEnabled")
                    ?: defaults.reminders.morningEnabled,
                morningTime = readTime(json, "morningTime", defaults.reminders.morningTime),
                eveningEnabled = json.boolean("eveningEnabled")
                    ?: defaults.reminders.eveningEnabled,
                eveningTime = readTime(json, "eveningTime", defaults.reminders.eveningTime),
            ),
            soundMuted = json.boolean("soundMuted") ?: defaults.soundMuted,
        )
    }

    private fun writeTheme(theme: Theme): JsonObject = JsonObject().apply {
        addProperty("mode", theme.mode.wire)
        addProperty("vibe", theme.vibe.id)
        addProperty("backdropType", theme.backdropType.wire)
        addProperty("backdropSolid", theme.backdropSolid)
        addProperty("backdropGradA", theme.backdropGradA)
        addProperty("backdropGradB", theme.backdropGradB)
        addProperty("backdropAngle", theme.backdropAngle)
        addProperty("paper", theme.paper)
        addProperty("ink", theme.ink)
        addProperty("accent", theme.accent)
        addProperty("glassEnabled", theme.glassEnabled)
        addProperty("glassBlur", theme.glassBlur)
        addProperty("glassOpacity", theme.glassOpacity)
        addProperty("edge", theme.edge.wire)
        addProperty("font", theme.font.wire)
        addProperty("grain", theme.grain)
        theme.stampInk?.let { addProperty("stampInk", it.wire) }
        theme.paperWear?.let { addProperty("paperWear", it.wire) }
        theme.tiltEnabled?.let { addProperty("tiltEnabled", it) }
    }

    private fun writeReceipt(receipt: Receipt): JsonObject = JsonObject().apply {
        addProperty("id", receipt.id)
        addProperty("dateISO", receipt.dateIso)
        addProperty("displayDate", receipt.displayDate)
        addProperty("serial", receipt.serial)
        addProperty("moniker", receipt.moniker)
        add("claims", writeClaims(receipt.claims))
        add("sideQuests", writeSideQuests(receipt.sideQuests))
        addProperty("honestyRate", receipt.honestyRate)
        addProperty("stamp", receipt.stamp)
        addProperty("note", receipt.note)
        add("themeSnapshot", writeTheme(receipt.theme))
        addProperty("tornAt", receipt.tornAt)
    }

    private fun writeClaims(claims: List<Claim>): JsonArray = JsonArray().apply {
        claims.forEach { claim ->
            add(
                JsonObject().apply {
                    addProperty("id", claim.id)
                    addProperty("text", claim.text)
                    addProperty("status", claim.status.wire)
                    claim.missReason?.let { addProperty("missReason", it) }
                },
            )
        }
    }

    private fun writeSideQuests(sideQuests: List<SideQuest>): JsonArray = JsonArray().apply {
        sideQuests.forEach { quest ->
            add(
                JsonObject().apply {
                    addProperty("id", quest.id)
                    addProperty("text", quest.text)
                    addProperty("createdAt", quest.createdAt)
                },
            )
        }
    }

    private fun readClaim(value: JsonElement): Claim? {
        val json = value.asObjectOrNull() ?: return null
        return Claim(
            id = json.string("id") ?: return null,
            text = json.string("text") ?: return null,
            status = json.enum<ClaimStatus>("status") ?: return null,
            missReason = json.string("missReason"),
        )
    }

    private fun readSideQuest(value: JsonElement): SideQuest? {
        val json = value.asObjectOrNull() ?: return null
        return SideQuest(
            id = json.string("id") ?: return null,
            text = json.string("text") ?: return null,
            createdAt = json.number("createdAt")?.toLong() ?: 0L,
        )
    }

    /** Null if the value is not a list or if any entry in it is invalid. */
    private fun <T : Any> readList(value: JsonElement?, read: (JsonElement) -> T?): List<T>? {
        if (value == null || !value.isJsonArray) return null
        val items = value.asJsonArray.map { read(it) }
        return items.filterNotNull().takeIf { it.size == items.size }
    }

    private fun honestyRate(claims: List<Claim>): Int {
        if (claims.isEmpty()) return 0
        val done = claims.count { it.status == ClaimStatus.DONE }
        return (done * 100.0 / claims.size).roundToInt()
    }

    private fun formatDate(dateIso: String): String = try {
        LocalDate.parse(dateIso).format(DISPLAY_DATE)
    } catch (_: DateTimeException) {
        dateIso
    }

    private val Enum<*>.wire: String get() = name.lowercase(Locale.US)

    private inline fun <reified E : Enum<E>> JsonObject.enum(name: String): E? {
        val text = string(name) ?: return null
        return enumValues<E>().firstOrNull { it.wire == text }
    }
}

internal fun JsonElement?.asObjectOrNull(): JsonObject? =
    if (this != null && isJsonObject) asJsonObject else null

internal fun JsonObject.present(name: String): JsonElement? = get(name)?.takeIf { !it.isJsonNull }

internal fun JsonObject.string(name: String): String? =
    get(name)?.takeIf { it.isJsonPrimitive && it.asJsonPrimitive.isString }?.asString

internal fun JsonObject.number(name: String): Double? =
    get(name)?.takeIf { it.isJsonPrimitive && it.asJsonPrimitive.isNumber }
        ?.asDouble
        ?.takeIf { it.isFinite() }

internal fun JsonObject.boolean(name: String): Boolean? =
    get(name)?.takeIf { it.isJsonPrimitive && it.asJsonPrimitive.isBoolean }?.asBoolean

/** JavaScript's idea of true, which v1 used for its flags. */
internal fun JsonObject.truthy(name: String): Boolean {
    val value = present(name) ?: return false
    if (!value.isJsonPrimitive) return true
    val primitive = value.asJsonPrimitive
    return when {
        primitive.isBoolean -> primitive.asBoolean
        primitive.isNumber -> primitive.asDouble != 0.0
        else -> primitive.asString.isNotEmpty()
    }
}
