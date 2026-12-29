package com.pixelwing.game

import android.app.Activity
import android.app.DownloadManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.Settings
import android.webkit.WebView
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.BufferedReader
import java.io.File
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/**
 * Comprueba nuevas releases en GitHub (SlimeBloc777/pixel-wing-game) y descarga/instala
 * la APK mediante DownloadManager + FileProvider acotado a la carpeta de descargas de la app.
 */
class PixelWingUpdateManager(
    private val activity: Activity,
    private val webView: WebView,
) {
    companion object {
        private const val REPO_OWNER = "SlimeBloc777"
        private const val REPO_NAME = "pixel-wing-game"
        private const val LATEST_API = "https://api.github.com/repos/$REPO_OWNER/$REPO_NAME/releases/latest"
        private const val ARCADE_TAG_API = "https://api.github.com/repos/$REPO_OWNER/$REPO_NAME/releases/tags/Arcade"
        private const val FALLBACK_RELEASE_URL = "https://github.com/$REPO_OWNER/$REPO_NAME/releases/tag/Arcade"
        private val ALLOWED_HOSTS = setOf(
            "github.com",
            "objects.githubusercontent.com",
            "github-releases.githubusercontent.com",
        )
    }

    private val executor = Executors.newSingleThreadExecutor()
    private var activeDownloadId: Long = -1L
    private var activeDownloadFile: File? = null
    private var receiverRegistered = false

    private val downloadReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val id = intent?.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L) ?: -1L
            if (id <= 0L || id != activeDownloadId) return
            val file = activeDownloadFile ?: return
            activeDownloadId = -1L
            postStatus("Descarga completada. Abriendo instalador...")
            promptInstallApk(file)
        }
    }

    private fun isSafeGithubUrl(rawUrl: String?): Boolean {
        val trimmed = rawUrl?.trim().orEmpty()
        if (trimmed.isEmpty()) return false
        return try {
            val uri = Uri.parse(trimmed)
            if (uri.scheme?.lowercase() != "https") return false
            val host = uri.host?.lowercase().orEmpty()
            host in ALLOWED_HOSTS
        } catch (_: Exception) {
            false
        }
    }

    private fun fetchJson(urlStr: String): JSONObject? {
        var conn: HttpURLConnection? = null
        return try {
            conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 7000
                readTimeout = 7000
                setRequestProperty("Accept", "application/vnd.github+json")
                setRequestProperty("User-Agent", "PixelWing-Android/${BuildConfig.VERSION_NAME}")
            }
            if (conn.responseCode != 200) return null
            val body = BufferedReader(InputStreamReader(conn.inputStream)).use { it.readText() }
            JSONObject(body)
        } catch (_: Exception) {
            null
        } finally {
            conn?.disconnect()
        }
    }

    private fun extractVersionTuple(raw: String): List<Int>? {
        val match = Regex("(\\d+)\\.(\\d+)(?:\\.(\\d+))?").find(raw) ?: return null
        val major = match.groupValues[1].toIntOrNull() ?: return null
        val minor = match.groupValues[2].toIntOrNull() ?: return null
        val patch = match.groupValues.getOrNull(3)?.toIntOrNull() ?: 0
        return listOf(major, minor, patch)
    }

    private fun isNewerVersion(remoteCandidate: String, localVersion: String): Boolean {
        val rem = extractVersionTuple(remoteCandidate) ?: return false
        val loc = extractVersionTuple(localVersion) ?: return false
        for (i in 0 until 3) {
            if (rem[i] != loc[i]) return rem[i] > loc[i]
        }
        return false
    }

    fun checkForUpdates() {
        executor.execute {
            val json = fetchJson(LATEST_API) ?: fetchJson(ARCADE_TAG_API) ?: return@execute
            val tag = json.optString("tag_name").trim()
            val name = json.optString("name").trim()
            if (tag.isEmpty()) return@execute

            val versionCandidate = extractVersionTuple(name)?.joinToString(".")
                ?: extractVersionTuple(tag)?.joinToString(".")
                ?: tag
            val localVersion = BuildConfig.VERSION_NAME.substringBefore("-")
            val isNewer = isNewerVersion(versionCandidate, localVersion) ||
                isNewerVersion(tag, localVersion) ||
                isNewerVersion(name, localVersion)
            if (!isNewer) return@execute

            val rawHtml = json.optString("html_url").trim()
            val htmlUrl = if (isSafeGithubUrl(rawHtml)) rawHtml else FALLBACK_RELEASE_URL

            var apkUrl = ""
            val assets = json.optJSONArray("assets")
            if (assets != null) {
                for (i in 0 until assets.length()) {
                    val asset = assets.optJSONObject(i) ?: continue
                    val assetName = asset.optString("name").lowercase()
                    val downloadUrl = asset.optString("browser_download_url").trim()
                    if (assetName.endsWith(".apk") && isSafeGithubUrl(downloadUrl)) {
                        apkUrl = downloadUrl
                        break
                    }
                }
            }

            val payload = JSONObject().apply {
                put("tag", tag)
                put("version", versionCandidate)
                put("htmlUrl", htmlUrl)
                if (apkUrl.isNotEmpty()) put("apkUrl", apkUrl)
            }
            val quoted = JSONObject.quote(payload.toString())
            activity.runOnUiThread {
                webView.evaluateJavascript(
                    "window.__PIXEL_WING_ON_UPDATE__ && window.__PIXEL_WING_ON_UPDATE__($quoted);",
                    null,
                )
            }
        }
    }

    fun downloadAndInstallUpdate(rawApkUrl: String?, rawTag: String?): Boolean {
        val url = rawApkUrl?.trim().orEmpty()
        if (!isSafeGithubUrl(url) || !url.lowercase().contains(".apk")) {
            return false
        }
        return try {
            ensureReceiverRegistered()
            val safeTag = (rawTag ?: "latest").replace(Regex("[^a-zA-Z0-9._-]"), "_").take(32)
            val fileName = "pixel-wing-$safeTag.apk"
            val downloadsDir = activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: return false
            if (!downloadsDir.exists()) downloadsDir.mkdirs()
            val destFile = File(downloadsDir, fileName)
            if (destFile.exists()) destFile.delete()

            val req = DownloadManager.Request(Uri.parse(url)).apply {
                setTitle("Pixel Wing $safeTag")
                setDescription("Descargando actualización...")
                setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                setMimeType("application/vnd.android.package-archive")
                setDestinationInExternalFilesDir(activity, Environment.DIRECTORY_DOWNLOADS, fileName)
            }
            val dm = activity.getSystemService(Context.DOWNLOAD_SERVICE) as? DownloadManager ?: return false
            activeDownloadFile = destFile
            activeDownloadId = dm.enqueue(req)
            postStatus("Descargando actualización en segundo plano...")
            true
        } catch (_: Exception) {
            postStatus("No se pudo iniciar la descarga. Abre GitHub.")
            false
        }
    }

    private fun promptInstallApk(file: File) {
        activity.runOnUiThread {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
                    !activity.packageManager.canRequestPackageInstalls()
                ) {
                    postStatus("Autoriza instalar apps desconocidas para continuar.")
                    val settingsIntent = Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:${activity.packageName}"),
                    ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    activity.startActivity(settingsIntent)
                    return@runOnUiThread
                }
                val apkUri = FileProvider.getUriForFile(
                    activity,
                    "${activity.packageName}.fileprovider",
                    file,
                )
                val installIntent = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(apkUri, "application/vnd.android.package-archive")
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                activity.startActivity(installIntent)
            } catch (_: Exception) {
                postStatus("Abre la APK desde tus descargas o desde GitHub.")
            }
        }
    }

    private fun ensureReceiverRegistered() {
        if (receiverRegistered) return
        val filter = IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE)
        ContextCompat.registerReceiver(
            activity,
            downloadReceiver,
            filter,
            ContextCompat.RECEIVER_EXPORTED,
        )
        receiverRegistered = true
    }

    private fun postStatus(message: String) {
        val quoted = JSONObject.quote(message)
        activity.runOnUiThread {
            webView.evaluateJavascript(
                "window.__PIXEL_WING_ON_UPDATE_STATUS__ && window.__PIXEL_WING_ON_UPDATE_STATUS__($quoted);",
                null,
            )
        }
    }

    fun shutdown() {
        if (receiverRegistered) {
            try {
                activity.unregisterReceiver(downloadReceiver)
            } catch (_: Exception) {
            }
            receiverRegistered = false
        }
        executor.shutdownNow()
    }
}
