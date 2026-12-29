# Mantener el puente JavaScript ↔ Kotlin en compilaciones Release (R8)
-keepattributes JavascriptInterface
-keepclassmembers class com.pixelwing.game.PixelWingBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.pixelwing.game.PixelWingBridge { *; }
-keep class com.pixelwing.game.PixelWingAuthManager { *; }
-keep class com.pixelwing.game.PixelWingLanManager { *; }
-keep class com.pixelwing.game.** { *; }
-keep class androidx.webkit.** { *; }
-keep class androidx.credentials.** { *; }
-keep class com.google.android.libraries.identity.googleid.** { *; }
-dontwarn androidx.credentials.**
-dontwarn androidx.webkit.**


