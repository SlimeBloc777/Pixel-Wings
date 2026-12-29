# Pixel Wing — Proyecto Android Studio

Proyecto nativo de **Android Studio (Kotlin + WebView inmersivo)** que empaqueta el juego completo **Pixel Wing** (incluyendo ciclo día/atardecer/noche, evento de Navidad con nieve y aspectos estacionales, bola de nieve acumulable, audio retro, modo Widescreen/Clásico adaptable, vibración háptica y ranking Firebase con respaldo local offline).

## Qué incluye

- **Orientación adaptable** (`fullSensor`) entre Widescreen y Clásico sin perder la partida ni recortar botones.
- **Pantalla completa inmersiva** (*edge-to-edge*) con soporte para recortes de cámara (*notch*) y pantalla siempre encendida durante el juego.
- **Paquete offline integrado** servido mediante `WebViewAssetLoader` (`https://appassets.androidplatform.net`) para arranque instantáneo incluso sin internet.
- **Puente nativo Kotlin ↔ JS (`PixelWingAndroid`)**:
  - Vibración háptica breve al aletear, recoger moneda, puntuar, activar power-up, romper escudo o chocar (se desactiva al silenciar el juego).
  - Gestión natural del botón **Atrás** de Android (cierra modales → pausa la partida → sale desde Inicio).
  - Pausa automática cuando cambias de app o bloqueas el teléfono.
  - Enlaces externos abiertos en *Chrome Custom Tabs*.
- **Iconos adaptativos pixel-art** (vector + monocromo Android 13+ + PNG `mdpi` a `xxxhdpi` + `playstore-icon-512.png`).

## Cómo compilar el APK o AAB en Android Studio

1. Descarga o exporta el proyecto y abre la carpeta `android/` directamente en **Android Studio** (Ladybug / Meerkat o más reciente).
2. Espera a que termine **Gradle Sync** (descargará Gradle 8.9 y las dependencias AndroidX automáticamente).
3. Para probar en un teléfono o emulador: pulsa **Run ▶**.
4. Para generar un APK instalable:
   - Menú **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
   - El archivo aparecerá en `android/app/build/outputs/apk/debug/app-debug.apk` o `android/app/build/outputs/apk/release/app-release.apk`.
5. **Solución al error "El paquete no es válido"**:
   - Anteriormente `buildTypes.release` no tenía `signingConfig`, por lo que Gradle generaba `app-release-unsigned.apk` (Android rechaza instalar APKs sin firma).
   - Ahora `build.gradle.kts` firma `release` automáticamente con `android/keystore.properties` (o variables `KEYSTORE_PATH`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`), y si no existe, aplica firma `debug` como respaldo para que el APK siempre sea instalable en pruebas.
   - Si ya tenías instalado un APK anterior firmado con otra llave, **desinstálalo primero** antes de instalar el nuevo. También se incrementó `versionCode` a `2` (`versionName = "1.1.0"`).
6. Para publicar en Google Play:
   - Copia `android/keystore.properties.example` a `android/keystore.properties` con tu *keystore* o usa **Build → Generate Signed Bundle / APK…** → **Android App Bundle (AAB)**.

## Ranking global Firebase y Google Sign-In

- El **ranking global Top 25** se carga vía HTTPS usando el proyecto Firebase ya configurado (`gen-lang-client-0228450427`). Si no hay internet, todo funciona localmente sin bloqueos.
- Google bloquea `signInWithPopup` dentro de WebViews embebidos (`403 disallowed_useragent`). Por defecto, al pulsar *Entrar con Google* dentro del APK se abre la versión web en *Chrome Custom Tabs* para evitar ese error.
- Si deseas **Google Sign-In 100 % nativo dentro del APK**:
  1. Registra el paquete `com.pixelwing.game` en Firebase Console junto con la huella **SHA-1** de tu certificado.
  2. Descarga `google-services.json` y colócalo en `android/app/`.
  3. Añade el plugin `com.google.gms.google-services` y Credential Manager (`androidx.credentials`) en `android/app/build.gradle.kts`.

## Evento temporal de Navidad

- Se activa automáticamente del **1 de diciembre al 15 de enero** (hora del teléfono) y es invisible en la interfaz.
- Los aspectos desbloqueados durante el evento (**Papá Noel**, **Reno** y **Muñeco**) se guardan permanentemente en el dispositivo y la nube.
- Para probarlo fuera de fecha en el APK, cambia `CHRISTMAS_EVENT_FORCE` (`null` / `true` / `false`) en `Index.html` y vuelve a ejecutar el script de sincronización.

## Volver a sincronizar cambios desde la app web

Cada vez que actualices `Index.html`, ejecuta en la raíz del proyecto:

```bash
node scripts/sync-android.mjs
```

Esto copia el juego completo a `android/app/src/main/assets/www/index.html` preservando automáticamente la integración nativa de Android.
