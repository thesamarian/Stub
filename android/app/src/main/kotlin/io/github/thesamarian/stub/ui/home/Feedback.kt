package io.github.thesamarian.stub.ui.home

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import kotlin.math.PI
import kotlin.math.asin
import kotlin.math.pow
import kotlin.math.sin
import kotlin.random.Random

/** The web app's synthesised sounds and vibration patterns. */
class Feedback(context: Context) {
    @Suppress("DEPRECATION")
    private val vibrator = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    private val handler = Handler(Looper.getMainLooper())
    var muted = false

    fun tap() = play(tone(0.026, 840.0, 220.0, 0.022, 0.075) { asin(sin(it)) * 2 / PI })

    fun thud() = play(tone(0.11, 145.0, 48.0, 0.085, 0.22) { sin(it) })

    fun printer() {
        val spacing = samples(0.035)
        val sound = DoubleArray(spacing * 12)
        repeat(12) { index ->
            val tick = tone(0.02, 1320.0 + index % 3 * 220, 580.0, 0.016, 0.036) {
                if (sin(it) >= 0) 1.0 else -1.0
            }
            tick.copyInto(sound, index * spacing)
        }
        play(sound)
    }

    fun drag(progress: Float) {
        val length = samples(0.035)
        val noise = DoubleArray(length) {
            (Random.nextDouble() * 2 - 1) * (1 - it.toDouble() / length) * 0.11
        }
        play(bandPass(noise, 2.2) { 1300.0 + progress * 1100 })
    }

    fun rip() {
        val length = samples(0.28)
        val noise = DoubleArray(length) {
            val t = it.toDouble() / length
            val teeth = 0.55 + 0.45 * sin(t * PI * 34)
            (Random.nextDouble() * 2 - 1) * teeth * sin(t.pow(0.7) * PI) * 0.26
        }
        play(bandPass(noise, 1.5) { 1150.0 + 1650.0 * sin(it * PI) })
    }

    /** [pattern] alternates vibrate and pause times, as navigator.vibrate does. */
    fun buzz(vararg pattern: Long) {
        val motor = vibrator?.takeIf { it.hasVibrator() } ?: return
        val timings = longArrayOf(0, *pattern)
        motor.vibrate(VibrationEffect.createWaveform(timings, -1))
    }

    private fun samples(seconds: Double): Int = (seconds * RATE).toInt()

    private fun tone(
        seconds: Double,
        from: Double,
        to: Double,
        sweep: Double,
        volume: Double,
        wave: (Double) -> Double,
    ): DoubleArray {
        var phase = 0.0
        return DoubleArray(samples(seconds)) {
            val time = it.toDouble() / RATE
            val frequency = from * (to / from).pow((time / sweep).coerceAtMost(1.0))
            phase += 2 * PI * frequency / RATE
            wave(phase) * volume * (0.001 / volume).pow(time / seconds)
        }
    }

    private fun bandPass(
        input: DoubleArray,
        q: Double,
        frequency: (Double) -> Double,
    ): DoubleArray {
        var low = 0.0
        var band = 0.0
        return DoubleArray(input.size) {
            val f = 2 * sin(PI * frequency(it.toDouble() / input.size) / RATE)
            low += f * band
            val high = input[it] - low - band / q
            band += f * high
            band
        }
    }

    private fun play(sound: DoubleArray) {
        if (muted) return
        val pcm = ShortArray(sound.size) {
            (sound[it].coerceIn(-1.0, 1.0) * Short.MAX_VALUE).toInt().toShort()
        }
        val track = try {
            AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build(),
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(RATE)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build(),
                )
                .setTransferMode(AudioTrack.MODE_STATIC)
                .setBufferSizeInBytes(pcm.size * 2)
                .build()
        } catch (_: UnsupportedOperationException) {
            return
        }
        track.write(pcm, 0, pcm.size)
        if (track.state == AudioTrack.STATE_INITIALIZED) track.play()
        handler.postDelayed({ track.release() }, sound.size * 1000L / RATE + 200)
    }

    private companion object {
        const val RATE = 44_100
    }
}
