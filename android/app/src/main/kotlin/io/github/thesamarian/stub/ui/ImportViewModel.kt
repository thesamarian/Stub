package io.github.thesamarian.stub.ui

import android.app.Application
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import io.github.thesamarian.stub.StubApp
import io.github.thesamarian.stub.data.BackupParser
import io.github.thesamarian.stub.data.BackupResult
import io.github.thesamarian.stub.data.StubSnapshot
import io.github.thesamarian.stub.domain.ParsedBackup
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.InputStream
import java.time.LocalDate
import kotlin.coroutines.cancellation.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

data class PendingImport(
    val backup: ParsedBackup,
    val newReceipts: Int,
    val duplicates: Int,
    val replaceSettings: Boolean,
)

data class ImportUiState(
    val busy: Boolean = true,
    val snapshot: StubSnapshot? = null,
    val pending: PendingImport? = null,
    val message: String? = null,
)

class ImportViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = (application as StubApp).repository
    private val mutableState = MutableStateFlow(ImportUiState())
    val state: StateFlow<ImportUiState> = mutableState.asStateFlow()

    init {
        runTask("Could not read the data on this phone.") { refresh() }
    }

    fun reload() {
        runTask("Could not read the data on this phone.") { refresh() }
    }

    fun readBackup(uri: Uri) {
        runTask("Could not read that file. Nothing was changed.") {
            val bytes = readFile(uri)
            val result = withContext(Dispatchers.Default) { BackupParser.parse(bytes, today()) }
            when (result) {
                is BackupResult.Failure -> mutableState.update {
                    it.copy(pending = null, message = result.message)
                }
                is BackupResult.Success -> {
                    val plan = repository.preview(result.backup)
                    val pending = PendingImport(
                        backup = result.backup,
                        newReceipts = plan.additions.size,
                        duplicates = plan.duplicates,
                        replaceSettings = state.value.snapshot?.isEmpty != false,
                    )
                    mutableState.update { it.copy(pending = pending, message = null) }
                }
            }
        }
    }

    fun setReplaceSettings(replace: Boolean) {
        mutableState.update { it.copy(pending = it.pending?.copy(replaceSettings = replace)) }
    }

    fun cancelImport() {
        mutableState.update { it.copy(pending = null, message = null) }
    }

    fun confirmImport() {
        val pending = state.value.pending ?: return
        runTask("The import failed. Check what is listed below before trying again.") {
            val outcome = repository.import(pending.backup, pending.replaceSettings, today())
            val message = buildString {
                append("Imported: ${outcome.added} added, ${outcome.duplicates} already here.")
                if (outcome.draftRestored) append(" Your day was restored.")
                if (outcome.settingsPending) append(" Close and reopen to apply settings.")
            }
            mutableState.update { it.copy(pending = null, message = message) }
            refresh()
        }
    }

    private suspend fun refresh() {
        val snapshot = repository.snapshot(today())
        mutableState.update { it.copy(snapshot = snapshot) }
    }

    private suspend fun readFile(uri: Uri): ByteArray = withContext(Dispatchers.IO) {
        val resolver = getApplication<Application>().contentResolver
        resolver.openInputStream(uri)?.use { readLimited(it) }
            ?: throw IOException("The file could not be opened")
    }

    /** Stops one byte past the limit, which is enough for the parser to reject the file. */
    private fun readLimited(input: InputStream): ByteArray {
        val output = ByteArrayOutputStream()
        val buffer = ByteArray(16 * 1024)
        while (output.size() <= BackupParser.MAX_BYTES) {
            val read = input.read(buffer)
            if (read < 0) break
            output.write(buffer, 0, read)
        }
        return output.toByteArray()
    }

    private fun runTask(failureMessage: String, task: suspend () -> Unit) {
        mutableState.update { it.copy(busy = true) }
        viewModelScope.launch {
            try {
                task()
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (error: Exception) {
                val message = "$failureMessage (${error.javaClass.simpleName})"
                mutableState.update { it.copy(message = message) }
            } finally {
                mutableState.update { it.copy(busy = false) }
            }
        }
    }

    private fun today(): String = LocalDate.now().toString()
}
