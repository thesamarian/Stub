package io.github.thesamarian.stub

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import io.github.thesamarian.stub.domain.Palette
import io.github.thesamarian.stub.domain.Theme
import io.github.thesamarian.stub.ui.ImportScreen
import io.github.thesamarian.stub.ui.ImportViewModel
import io.github.thesamarian.stub.ui.home.HomeScreen
import io.github.thesamarian.stub.ui.home.StubViewModel

class MainActivity : ComponentActivity() {
    private val home: StubViewModel by viewModels()
    private val drawer: ImportViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val version = packageManager.getPackageInfo(packageName, 0).versionName.orEmpty()
        setContent {
            var drawerOpen by rememberSaveable { mutableStateOf(false) }
            val state by home.state.collectAsState()
            LaunchedEffect(state.settings.theme, drawerOpen) {
                styleSystemBars(state.settings.theme, drawerOpen)
            }

            if (drawerOpen) {
                val close = {
                    drawerOpen = false
                    home.reload()
                }
                BackHandler(onBack = close)
                val data by drawer.state.collectAsState()
                LaunchedEffect(Unit) { drawer.reload() }
                ImportScreen(
                    version = version,
                    state = data,
                    onPickFile = drawer::readBackup,
                    onReplaceSettings = drawer::setReplaceSettings,
                    onConfirm = drawer::confirmImport,
                    onCancel = drawer::cancelImport,
                )
            } else {
                HomeScreen(state, home, onOpenDrawer = { drawerOpen = true })
            }
        }
    }

    override fun onResume() {
        super.onResume()
        home.reload()
    }

    /** Dark status bar icons on light backdrops, light ones otherwise. */
    private fun styleSystemBars(theme: Theme, drawerOpen: Boolean) {
        val light = !drawerOpen && Palette.of(theme).lightBackdrop
        val style = if (light) {
            SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
        } else {
            SystemBarStyle.dark(Color.TRANSPARENT)
        }
        enableEdgeToEdge(statusBarStyle = style, navigationBarStyle = style)
    }
}
