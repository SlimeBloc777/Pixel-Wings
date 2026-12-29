package com.pixelwing.game

import android.annotation.SuppressLint
import android.app.UiModeManager
import android.content.Context
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader
    private lateinit var lanManager: PixelWingLanManager
    private lateinit var authManager: PixelWingAuthManager
    private lateinit var updateManager: PixelWingUpdateManager
    private var gameReady = false
    private var preferredRefreshFps = 0 // 0 = auto (máximo Hz de la pantalla)
    private var lastCutoutCss: IntArray = intArrayOf(0, 0, 0, 0)
    private var isTvDevice = false

    companion object {
        private const val ASSET_DOMAIN = "appassets.androidplatform.net"
        private const val START_URL = "https://$ASSET_DOMAIN/assets/www/index.html"
        private const val WEB_APP_FALLBACK_URL =
            "https://ais-pre-uwwk7dym77jlm5hl7lr4ik-820707404213.us-west2.run.app"
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        val splashScreen = installSplashScreen()
        super.onCreate(savedInstanceState)

        // Mantener splash breve hasta que el lienzo del juego esté listo
        splashScreen.setKeepOnScreenCondition { false }

        isTvDevice = detectTvDevice()
        configureImmersiveWindow()
        applyRefreshRate(preferredRefreshFps)
        setContentView(R.layout.activity_main)

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        webView = findViewById(R.id.game_webview)
        webView.setBackgroundColor(Color.parseColor("#0b1220"))
        webView.overScrollMode = View.OVER_SCROLL_NEVER
        webView.isVerticalScrollBarEnabled = false
        webView.isHorizontalScrollBarEnabled = false
        webView.isLongClickable = false
        webView.setOnLongClickListener { true }

        // Lienzo 100% pantalla completa real; los recortes de cámara se pasan al HUD vía CSS
        ViewCompat.setOnApplyWindowInsetsListener(webView) { view, insets ->
            val cutout = insets.getInsets(WindowInsetsCompat.Type.displayCutout())
            view.setPadding(0, 0, 0, 0)
            val density = resources.displayMetrics.density.coerceAtLeast(1f)
            lastCutoutCss = intArrayOf(
                kotlin.math.ceil(cutout.top / density).toInt(),
                kotlin.math.ceil(cutout.right / density).toInt(),
                kotlin.math.ceil(cutout.bottom / density).toInt(),
                kotlin.math.ceil(cutout.left / density).toInt(),
            )
            pushCutoutInsets()
            WindowInsetsCompat.CONSUMED
        }

        assetLoader = WebViewAssetLoader.Builder()
            .setDomain(ASSET_DOMAIN)
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        configureWebViewSettings(webView.settings)
        lanManager = PixelWingLanManager(webView)
        authManager = PixelWingAuthManager(this, webView)
        updateManager = PixelWingUpdateManager(this, webView)
        webView.addJavascriptInterface(
            PixelWingBridge(this, lanManager, authManager, updateManager),
            "PixelWingAndroid",
        )

        webView.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                if (BuildConfig.DEBUG && consoleMessage != null) {
                    val tag = "PixelWingWeb"
                    val msg = "${consoleMessage.message()} (${consoleMessage.lineNumber()})"
                    when (consoleMessage.messageLevel()) {
                        ConsoleMessage.MessageLevel.ERROR -> android.util.Log.e(tag, msg)
                        ConsoleMessage.MessageLevel.WARNING -> android.util.Log.w(tag, msg)
                        else -> android.util.Log.d(tag, msg)
                    }
                }
                return true
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest,
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest,
            ): Boolean {
                val url = request.url ?: return false
                val host = url.host?.lowercase().orEmpty()
                if (host == ASSET_DOMAIN) return false

                // Abrir enlaces externos en Chrome Custom Tabs (nunca romper el WebView)
                if (url.scheme == "https" || url.scheme == "http") {
                    openInCustomTab(url)
                    return true
                }
                return true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                gameReady = true
                pushCutoutInsets()
                // Exponer URL web pública y modo TV para escala compacta y navegación D-Pad
                val tvFlag = if (isTvDevice) "true" else "false"
                view?.evaluateJavascript(
                    "(function(){" +
                        "window.__PIXEL_WING_WEB_URL__='${WEB_APP_FALLBACK_URL}';" +
                        "window.__PIXEL_WING_IS_TV__=$tvFlag;" +
                        "if($tvFlag){document.documentElement.classList.add('tv-mode');}" +
                        "else{document.documentElement.classList.remove('tv-mode');}" +
                        "window.dispatchEvent(new Event('resize'));" +
                        "})();",
                    null,
                )
            }

            override fun onRenderProcessGone(
                view: WebView?,
                detail: RenderProcessGoneDetail?,
            ): Boolean {
                // Recuperar sin cerrar abruptamente si Android libera memoria del renderer
                recreate()
                return true
            }
        }

        setupBackNavigation()

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(START_URL)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebViewSettings(settings: WebSettings) {
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = false
        settings.mediaPlaybackRequiresUserGesture = false
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.setSupportZoom(false)
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.textZoom = 100
        settings.defaultFontSize = 16
        settings.minimumFontSize = 8
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.cacheMode = WebSettings.LOAD_DEFAULT
    }

    private fun detectTvDevice(): Boolean {
        return try {
            val uiModeManager = getSystemService(Context.UI_MODE_SERVICE) as? UiModeManager
            val isTvMode = uiModeManager?.currentModeType == Configuration.UI_MODE_TYPE_TELEVISION
            val hasLeanback = packageManager.hasSystemFeature(PackageManager.FEATURE_LEANBACK)
            isTvMode || hasLeanback
        } catch (_: Exception) {
            false
        }
    }

    private fun configureImmersiveWindow() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
        hideSystemBars()
    }

    private fun hideSystemBars() {
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.systemBars())
    }

    private fun pushCutoutInsets() {
        if (!gameReady || !::webView.isInitialized) return
        var (top, right, bottom, left) = lastCutoutCss
        if (isTvDevice) {
            top = maxOf(top, 12)
            right = maxOf(right, 18)
            bottom = maxOf(bottom, 12)
            left = maxOf(left, 18)
        }
        val js =
            "(function(){var r=document.documentElement.style;" +
                "r.setProperty('--safe-top','${top}px');" +
                "r.setProperty('--safe-right','${right}px');" +
                "r.setProperty('--safe-bottom','${bottom}px');" +
                "r.setProperty('--safe-left','${left}px');})();"
        webView.evaluateJavascript(js, null)
    }

    /**
     * Selecciona el modo de pantalla (Hz) respetando la resolución física nativa.
     * targetFps == 0 usa automáticamente la mayor tasa soportada (60/90/120/144 Hz).
     */
    fun applyRefreshRate(targetFps: Int) {
        preferredRefreshFps = targetFps.coerceAtLeast(0)
        runOnUiThread {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return@runOnUiThread
            try {
                val activeDisplay = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    display
                } else {
                    @Suppress("DEPRECATION")
                    windowManager.defaultDisplay
                } ?: return@runOnUiThread

                val currentMode = activeDisplay.mode ?: return@runOnUiThread
                val sameResModes = activeDisplay.supportedModes.filter {
                    it.physicalWidth == currentMode.physicalWidth &&
                        it.physicalHeight == currentMode.physicalHeight
                }
                val candidates = if (sameResModes.isNotEmpty()) sameResModes else activeDisplay.supportedModes.toList()
                val chosen = if (preferredRefreshFps == 0) {
                    candidates.maxByOrNull { it.refreshRate }
                } else {
                    candidates.minByOrNull { kotlin.math.abs(it.refreshRate - preferredRefreshFps.toFloat()) }
                } ?: return@runOnUiThread

                val attrs = window.attributes
                if (attrs.preferredDisplayModeId != chosen.modeId) {
                    attrs.preferredDisplayModeId = chosen.modeId
                    window.attributes = attrs
                }
            } catch (_: Exception) {
                // Algunos fabricantes restringen el cambio de modo; mantener Hz del sistema
            }
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (!gameReady) {
                        finish()
                        return
                    }
                    webView.evaluateJavascript(
                        "(function(){return window.__PIXEL_WING_HANDLE_BACK__ ? window.__PIXEL_WING_HANDLE_BACK__() : 'EXIT';})()",
                    ) { result ->
                        val cleaned = result?.trim('"') ?: "EXIT"
                        if (cleaned == "EXIT") {
                            finish()
                        }
                    }
                }
            },
        )
    }

    private fun openInCustomTab(uri: Uri) {
        try {
            CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(this, uri)
        } catch (_: Exception) {
            // Sin navegador externo disponible
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideSystemBars()
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.action == KeyEvent.ACTION_DOWN && event.repeatCount == 0 && ::webView.isInitialized && gameReady) {
            val tvAction = when (event.keyCode) {
                KeyEvent.KEYCODE_DPAD_UP -> "up"
                KeyEvent.KEYCODE_DPAD_DOWN -> "down"
                KeyEvent.KEYCODE_DPAD_LEFT -> "left"
                KeyEvent.KEYCODE_DPAD_RIGHT -> "right"
                KeyEvent.KEYCODE_DPAD_CENTER,
                KeyEvent.KEYCODE_BUTTON_A,
                KeyEvent.KEYCODE_BUTTON_X,
                KeyEvent.KEYCODE_ENTER,
                KeyEvent.KEYCODE_NUMPAD_ENTER,
                KeyEvent.KEYCODE_SPACE -> "confirm"
                KeyEvent.KEYCODE_BUTTON_B,
                KeyEvent.KEYCODE_BUTTON_Y -> "back"
                KeyEvent.KEYCODE_BUTTON_START,
                KeyEvent.KEYCODE_BUTTON_SELECT,
                KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> "pause"
                KeyEvent.KEYCODE_BUTTON_L1 -> "prevTab"
                KeyEvent.KEYCODE_BUTTON_R1 -> "nextTab"
                else -> null
            }
            if (tvAction != null) {
                // Allow text input fields to handle Enter/Space natively if focused
                val isNavigation = tvAction == "up" || tvAction == "down" || tvAction == "left" || tvAction == "right" || tvAction == "prevTab" || tvAction == "nextTab"
                val js = if (isNavigation) {
                    "window.__PIXEL_WING_TV_KEY__ && window.__PIXEL_WING_TV_KEY__('$tvAction');"
                } else {
                    "(function(){var a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'))return false;return window.__PIXEL_WING_TV_KEY__ ? window.__PIXEL_WING_TV_KEY__('$tvAction') : false;})()"
                }
                webView.evaluateJavascript(js, null)
                return true
            }
        }
        return super.dispatchKeyEvent(event)
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        hideSystemBars()
        if (::webView.isInitialized && gameReady) {
            webView.post {
                webView.evaluateJavascript("window.dispatchEvent(new Event('resize'));", null)
            }
            webView.postDelayed({
                webView.evaluateJavascript("window.dispatchEvent(new Event('resize'));", null)
            }, 120)
        }
    }

    override fun onPause() {
        super.onPause()
        if (::webView.isInitialized) {
            webView.evaluateJavascript(
                "window.__PIXEL_WING_ON_PAUSE__ && window.__PIXEL_WING_ON_PAUSE__();",
                null,
            )
            webView.onPause()
        }
    }

    override fun onResume() {
        super.onResume()
        hideSystemBars()
        applyRefreshRate(preferredRefreshFps)
        if (::webView.isInitialized) {
            webView.onResume()
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (::webView.isInitialized) {
            webView.saveState(outState)
        }
    }

    override fun onDestroy() {
        if (::updateManager.isInitialized) {
            updateManager.shutdown()
        }
        if (::authManager.isInitialized) {
            authManager.shutdown()
        }
        if (::lanManager.isInitialized) {
            lanManager.shutdown()
        }
        if (::webView.isInitialized) {
            webView.destroy()
        }
        super.onDestroy()
    }
}
