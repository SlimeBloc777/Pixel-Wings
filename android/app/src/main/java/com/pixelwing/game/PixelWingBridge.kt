package com.pixelwing.game

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.ActivityInfo
import android.net.Uri
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.webkit.JavascriptInterface
import androidx.browser.customtabs.CustomTabsIntent

/**
 * Puente seguro JavaScript ↔ Kotlin para Pixel Wing.
 * Permite vibración háptica nativa, apertura de enlaces externos en Chrome Custom Tabs,
 * control opcional de orientación y salida limpia desde la pantalla principal.
 */
class PixelWingBridge(
    private val activity: Activity,
    private val lanManager: PixelWingLanManager,
    private val authManager: PixelWingAuthManager,
    private val updateManager: PixelWingUpdateManager,
) {
    @Volatile
    private var hapticsEnabled: Boolean = true

    private val vibrator: Vibrator? by lazy {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val manager = activity.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            manager?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            activity.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
    }

    @JavascriptInterface
    fun isAndroidApp(): Boolean = true

    @JavascriptInterface
    fun getAppVersion(): String = BuildConfig.VERSION_NAME

    @JavascriptInterface
    fun setHapticsEnabled(enabled: Boolean) {
        hapticsEnabled = enabled
    }

    @JavascriptInterface
    fun setTargetRefreshRate(targetFps: Int) {
        (activity as? MainActivity)?.applyRefreshRate(targetFps)
    }

    @JavascriptInterface
    fun haptic(kind: String?) {
        if (!hapticsEnabled) return
        val vib = vibrator ?: return
        if (!vib.hasVibrator()) return

        val (durationMs, amplitude) = when (kind) {
            "flap" -> 14L to 70
            "coin" -> 18L to 95
            "score" -> 20L to 90
            "powerup" -> 32L to 140
            "shieldBreak" -> 48L to 190
            "hit" -> 75L to 235
            "click" -> 10L to 60
            else -> 16L to 80
        }

        activity.runOnUiThread {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vib.vibrate(VibrationEffect.createOneShot(durationMs, amplitude))
                } else {
                    @Suppress("DEPRECATION")
                    vib.vibrate(durationMs)
                }
            } catch (_: SecurityException) {
                // Ignorar si el dispositivo restringe vibración
            }
        }
    }

    @JavascriptInterface
    fun setOrientationMode(mode: String?) {
        activity.runOnUiThread {
            activity.requestedOrientation = when (mode) {
                "landscape" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                "portrait" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
                else -> ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR
            }
        }
    }

    @JavascriptInterface
    fun openExternalUrl(rawUrl: String?) {
        val url = rawUrl?.trim().orEmpty()
        if (url.isEmpty()) return
        val uri = try {
            Uri.parse(url)
        } catch (_: Exception) {
            return
        }
        val scheme = uri.scheme?.lowercase()
        if (scheme != "https" && scheme != "http") return

        activity.runOnUiThread {
            try {
                val customTabsIntent = CustomTabsIntent.Builder()
                    .setShowTitle(true)
                    .build()
                customTabsIntent.launchUrl(activity, uri)
            } catch (_: Exception) {
                // Sin navegador disponible: ignorar sin cerrar la app
            }
        }
    }

    @JavascriptInterface
    fun lanCreateRoom(alias: String?, skinId: String?) {
        lanManager.createRoom(alias, skinId)
    }

    @JavascriptInterface
    fun lanCreateRoomWithOptions(
        alias: String?,
        skinId: String?,
        gameMode: String?,
        raceLevelIndex: Int,
        raceRandom: Boolean,
    ) {
        lanManager.createRoom(alias, skinId, gameMode, raceLevelIndex, raceRandom)
    }

    @JavascriptInterface
    fun lanJoinRoom(ip: String?, code: String?, alias: String?, skinId: String?) {
        lanManager.joinRoom(ip, code, alias, skinId)
    }

    @JavascriptInterface
    fun lanLeaveRoom() {
        lanManager.leaveRoom()
    }

    @JavascriptInterface
    fun lanStartMatch() {
        lanManager.startMatch()
    }

    @JavascriptInterface
    fun lanSendState(json: String?) {
        lanManager.sendState(json)
    }

    @JavascriptInterface
    fun lanRequestSteal(targetId: String?, powerType: String?) {
        lanManager.requestSteal(targetId, powerType)
    }

    @JavascriptInterface
    fun lanSendLaserAttack(targetId: String?) {
        lanManager.sendLaserAttack(targetId)
    }

    @JavascriptInterface
    fun checkForUpdates() {
        updateManager.checkForUpdates()
    }

    @JavascriptInterface
    fun downloadAndInstallUpdate(apkUrl: String?, tag: String?): Boolean {
        return updateManager.downloadAndInstallUpdate(apkUrl, tag)
    }

    @JavascriptInterface
    fun signInWithGoogle(serverClientId: String?) {
        authManager.signInWithGoogle(serverClientId)
    }

    @JavascriptInterface
    fun signOutGoogle() {
        authManager.signOutGoogle()
    }

    @JavascriptInterface
    fun shareModJson(filename: String?, json: String?): Boolean {
        val payload = json?.trim().orEmpty()
        if (payload.isEmpty()) return false
        val byteLen = payload.toByteArray(Charsets.UTF_8).size
        if (byteLen > 256 * 1024) return false

        val cleanBase = (filename ?: "pixel-wing-mod")
            .removeSuffix(".json")
            .replace(Regex("[^a-zA-Z0-9_-]"), "_")
            .trim('_')
            .take(40)
            .ifEmpty { "pixel-wing-mod" }
        val safeName = "$cleanBase.json"

        return try {
            activity.runOnUiThread {
                try {
                    val sendIntent = Intent(Intent.ACTION_SEND).apply {
                        type = "application/json"
                        putExtra(Intent.EXTRA_SUBJECT, safeName)
                        putExtra(Intent.EXTRA_TEXT, payload)
                    }
                    val chooser = Intent.createChooser(sendIntent, safeName).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    activity.startActivity(chooser)
                } catch (_: Exception) {
                    // Sin apps compatibles para compartir JSON
                }
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun exitApp() {
        activity.runOnUiThread {
            activity.finish()
        }
    }
}
