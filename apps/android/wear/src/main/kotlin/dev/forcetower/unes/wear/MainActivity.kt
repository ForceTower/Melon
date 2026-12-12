package dev.forcetower.unes.wear

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.getValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dagger.hilt.android.AndroidEntryPoint
import dev.forcetower.unes.wear.theme.WearTheme
import dev.forcetower.unes.wear.ui.navigation.WearLaunch
import dev.forcetower.unes.wear.ui.navigation.WearNavHost
import kotlinx.coroutines.flow.MutableStateFlow

@AndroidEntryPoint
internal class MainActivity : ComponentActivity() {
    private val launch = MutableStateFlow<WearLaunch?>(null)

    private val notificationPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) {}

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        // A recreated activity restores its own back stack.
        if (savedInstanceState == null) launch.value = WearLaunch.from(intent)
        setContent {
            val pendingLaunch by launch.collectAsStateWithLifecycle()
            WearTheme {
                WearNavHost(
                    launch = pendingLaunch,
                    onLaunchConsumed = { launch.value = null },
                    onSignedIn = ::requestNotificationPermission,
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        launch.value = WearLaunch.from(intent)
    }

    // The class in progress shows as an ongoing activity, which is a notification.
    private fun requestNotificationPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return
        val permission = Manifest.permission.POST_NOTIFICATIONS
        if (checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED) return
        // Asked once: a rationale is only due after the student has already said no.
        if (shouldShowRequestPermissionRationale(permission)) return
        notificationPermission.launch(permission)
    }
}
