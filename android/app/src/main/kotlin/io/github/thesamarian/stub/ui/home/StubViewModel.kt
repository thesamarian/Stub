package io.github.thesamarian.stub.ui.home

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import io.github.thesamarian.stub.StubApp
import io.github.thesamarian.stub.domain.AppSettings
import io.github.thesamarian.stub.domain.Draft
import io.github.thesamarian.stub.domain.Receipt
import io.github.thesamarian.stub.domain.StubRules
import java.time.LocalDate
import java.time.LocalTime
import java.util.UUID
import kotlin.coroutines.cancellation.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class HomeState(
    val loaded: Boolean = false,
    val today: String,
    val hour: Int,
    val draft: Draft,
    val settings: AppSettings = AppSettings.DEFAULT,
    val saved: List<Receipt> = emptyList(),
    val saveFailed: Boolean = false,
    val tearing: Boolean = false,
) {
    val isOverdue: Boolean get() = draft.dateIso != today && draft.isUnfinished
}

class StubViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = (application as StubApp).repository
    private val mutableState = MutableStateFlow(
        HomeState(today = today(), hour = hour(), draft = StubRules.emptyDraft(today())),
    )
    val state: StateFlow<HomeState> = mutableState.asStateFlow()

    fun reload() = guard {
        val now = today()
        val snapshot = repository.snapshot(now)
        mutableState.update {
            it.copy(
                loaded = true,
                today = now,
                hour = hour(),
                draft = StubRules.forToday(snapshot.draft, now),
                settings = snapshot.settings,
                saved = snapshot.receipts,
            )
        }
    }

    /** Notices the date changing while the app stays open. */
    fun tick() {
        val now = today()
        mutableState.update {
            val draft = if (now == it.today) it.draft else StubRules.forToday(it.draft, now)
            it.copy(today = now, hour = hour(), draft = draft)
        }
    }

    fun edit(change: (Draft) -> Draft) {
        val current = state.value
        if (!current.loaded || current.tearing) return
        val next = change(current.draft)
        if (next == current.draft) return
        mutableState.update { it.copy(draft = next) }
        save()
    }

    fun retrySave() = save()

    fun newStub(carryMissed: Boolean) = edit {
        StubRules.newStub(it, today(), carryMissed, ::newId)
    }

    fun tear() {
        val current = state.value
        if (!current.loaded || current.tearing || current.draft.torn) return
        mutableState.update { it.copy(tearing = true) }
        val now = System.currentTimeMillis()
        val shown = StubRules.receipt(current.draft, current.settings, current.saved, now)
        val finalised = StubRules.finalise(shown, newId(), now)
        val torn = current.draft.copy(torn = true, printed = true, tornReceipt = finalised)
        guard(onDone = { mutableState.update { it.copy(tearing = false) } }) {
            repository.tear(finalised, torn)
            mutableState.update {
                it.copy(draft = torn, saved = listOf(finalised) + it.saved, saveFailed = false)
            }
        }
    }

    fun toggleSound() {
        val muted = !state.value.settings.soundMuted
        mutableState.update { it.copy(settings = it.settings.copy(soundMuted = muted)) }
        guard { repository.setSoundMuted(muted) }
    }

    fun newId(): String = UUID.randomUUID().toString()

    /** The repository saves in order, and always gets the newest version of the day. */
    private fun save() = guard {
        repository.saveDraft(state.value.draft)
        mutableState.update { it.copy(saveFailed = false) }
    }

    private fun guard(onDone: () -> Unit = {}, task: suspend () -> Unit) {
        viewModelScope.launch {
            try {
                task()
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (_: Exception) {
                mutableState.update { it.copy(saveFailed = true) }
            } finally {
                onDone()
            }
        }
    }

    private fun today(): String = LocalDate.now().toString()

    private fun hour(): Int = LocalTime.now().hour
}
