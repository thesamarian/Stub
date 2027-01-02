package io.github.thesamarian.stub

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import io.github.thesamarian.stub.ui.ImportScreen
import io.github.thesamarian.stub.ui.ImportViewModel

class MainActivity : ComponentActivity() {
    private val viewModel: ImportViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
        )
        val version = packageManager.getPackageInfo(packageName, 0).versionName.orEmpty()
        setContent {
            val state by viewModel.state.collectAsState()
            ImportScreen(
                version = version,
                state = state,
                onPickFile = viewModel::readBackup,
                onReplaceSettings = viewModel::setReplaceSettings,
                onConfirm = viewModel::confirmImport,
                onCancel = viewModel::cancelImport,
            )
        }
    }
}
