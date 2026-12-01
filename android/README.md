# TvFin for Android (TV, tablet, phone)

A thin Kotlin app around the same web app as the Samsung version (`../app`, used directly as the APK's assets).
Video is played by **ExoPlayer (Media3)** behind a transparent WebView, so the app's own controls and subtitles
are drawn on top. The device profile sent to Jellyfin is built from the device's own decoders, so e.g. 4K
HEVC/H.264/VP9 is played directly (up to 200 Mbit/s) instead of being transcoded.

## Build

Needs JDK 17+ and the Android SDK (platform 35). Set `sdk.dir` in `android/local.properties`, e.g.
`sdk.dir=C:/Users/<you>/AppData/Local/Android/Sdk`.

```powershell
cd android
.\gradlew assembleDebug        # -> app\build\outputs\apk\debug\app-debug.apk
.\gradlew assembleRelease      # -> app\build\outputs\apk\release\app-release.apk (signed with this PC's debug key)
```

The version (name and code) is read from `app/config.xml`, so Tizen and Android always share the version.

## Install (sideload)

Tablet/phone over USB: turn on *Developer options → USB debugging*, then

```powershell
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

Android TV / Google TV: *Settings → System → About → Android TV OS build* (press 7×), then *Developer options →
USB/Network debugging*, and

```powershell
adb connect <tv-ip>
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

(`adb` is in `<sdk>\platform-tools`.) Alternatively copy the APK to the device and open it with a file manager
(allow "install unknown apps").

## How it fits together

- `MainActivity.kt`: WebView (`http://appassets.androidplatform.net/app/index.html`) + `PlayerView`, and the JS
  bridge `window.TvFinAndroid` (open/play/pause/seek/time/duration/setRate/setVolume/selectAudio/stop, `codecs()`,
  `getIp()`, `deviceName()`, `exit()`). Player events go back via `TvFinNative.event(name, value)`.
- Remote: D-pad and Enter reach the WebView as usual; Back and media/colour keys are translated to the Samsung
  key codes (10009, 10252, 415, 19, 413, 412, 417, 427/428, 403–406) and sent to `TvFinKey(code)` in `app.js`.
- The shared JS checks `Api.isAndroid` / `Api.nativePlayer`; everything still runs unchanged on Tizen.
