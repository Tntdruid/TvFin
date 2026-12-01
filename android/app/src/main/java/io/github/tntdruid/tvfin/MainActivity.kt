package io.github.tntdruid.tvfin

import android.annotation.SuppressLint
import android.app.UiModeManager
import android.content.pm.ApplicationInfo
import android.content.res.Configuration
import android.graphics.Color
import android.media.MediaCodecList
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.Player
import androidx.media3.common.TrackSelectionOverride
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.audio.AudioCapabilities
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.net.Inet4Address
import java.net.NetworkInterface
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * TvFin for Android: the web app from ../app in a WebView, with ExoPlayer drawn natively behind it.
 * The WebView is transparent while a video plays (body.playing), so the app's own controls and subtitles
 * are drawn on top of the video. JS talks to the player through window.TvFinAndroid (see app/js/player.js).
 */
@UnstableApi
class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private lateinit var playerView: PlayerView
    private var player: ExoPlayer? = null
    private val main = Handler(Looper.getMainLooper())

    // Read from the JS thread, so kept in volatile fields updated on the main thread
    @Volatile private var posMs = 0L
    @Volatile private var durMs = 0L
    @Volatile private var isPaused = true
    private var startedSent = false

    private val ticker = object : Runnable {
        override fun run() {
            val p = player ?: return
            posMs = p.currentPosition
            if (p.duration != C.TIME_UNSET) durMs = p.duration
            if (p.isPlaying) send("time", posMs)
            main.postDelayed(this, 250)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        fullscreen()

        if (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0) WebView.setWebContentsDebuggingEnabled(true)

        playerView = PlayerView(this).apply {
            useController = false
            resizeMode = AspectRatioFrameLayout.RESIZE_MODE_FIT
            setShutterBackgroundColor(Color.BLACK)
            setBackgroundColor(Color.BLACK)
        }

        // The app is served from http://appassets.androidplatform.net/app/ so it may call Jellyfin and
        // Funscript over plain http on the local network.
        val assets = WebViewAssetLoader.Builder()
            .setDomain("appassets.androidplatform.net")
            .setHttpAllowed(true)
            .addPathHandler("/app/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        web = WebView(this).apply {
            setBackgroundColor(Color.TRANSPARENT)
            isFocusable = true
            isFocusableInTouchMode = true
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            settings.textZoom = 100
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                    assets.shouldInterceptRequest(request.url)
            }
            addJavascriptInterface(Bridge(), "TvFinAndroid")
        }

        val root = FrameLayout(this)
        root.addView(playerView, FrameLayout.LayoutParams(-1, -1))
        root.addView(web, FrameLayout.LayoutParams(-1, -1))
        setContentView(root)

        // Back gesture on tablets/phones (when it doesn't arrive as a key event)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = jsKey(10009)
        })

        if (savedInstanceState != null) web.restoreState(savedInstanceState)
        else web.loadUrl("http://appassets.androidplatform.net/app/index.html")
        web.requestFocus()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    private fun fullscreen() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val c = WindowInsetsControllerCompat(window, window.decorView)
        c.hide(WindowInsetsCompat.Type.systemBars())
        c.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) fullscreen()
    }

    // ---------- Remote keys ----------
    // D-pad arrows and Enter reach the WebView as 37–40/13 by themselves. Back and the media/colour keys are
    // translated to the Samsung key codes the web app already handles (see app.js, player.js, funscript.js).
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val code = when (event.keyCode) {
            KeyEvent.KEYCODE_BACK -> 10009
            KeyEvent.KEYCODE_DPAD_CENTER -> 13
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, KeyEvent.KEYCODE_HEADSETHOOK -> 10252
            KeyEvent.KEYCODE_MEDIA_PLAY -> 415
            KeyEvent.KEYCODE_MEDIA_PAUSE -> 19
            KeyEvent.KEYCODE_MEDIA_STOP -> 413
            KeyEvent.KEYCODE_MEDIA_REWIND -> 412
            KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> 417
            KeyEvent.KEYCODE_CHANNEL_UP -> 427
            KeyEvent.KEYCODE_CHANNEL_DOWN -> 428
            KeyEvent.KEYCODE_PROG_RED -> 403
            KeyEvent.KEYCODE_PROG_GREEN -> 404
            KeyEvent.KEYCODE_PROG_YELLOW -> 405
            KeyEvent.KEYCODE_PROG_BLUE -> 406
            else -> return super.dispatchKeyEvent(event)
        }
        if (event.action == KeyEvent.ACTION_DOWN && (event.repeatCount == 0 || code != 10009)) jsKey(code)
        return true
    }

    private fun jsKey(code: Int) = web.evaluateJavascript("window.TvFinKey && TvFinKey($code)", null)

    private fun send(name: String, value: Any?) {
        val v = when (value) {
            null -> "null"
            is Number, is Boolean -> value.toString()
            else -> JSONObject.quote(value.toString())
        }
        web.evaluateJavascript("window.TvFinNative && TvFinNative.event('$name', $v)", null)
    }

    // ---------- Player ----------
    private fun open(url: String, startMs: Long) {
        release()
        startedSent = false
        posMs = startMs
        durMs = 0
        val renderers = DefaultRenderersFactory(this).setEnableDecoderFallback(true)
        val http = DefaultHttpDataSource.Factory().setAllowCrossProtocolRedirects(true).setUserAgent("TvFin")
        val p = ExoPlayer.Builder(this, renderers)
            .setMediaSourceFactory(DefaultMediaSourceFactory(this).setDataSourceFactory(http))
            .setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MOVIE).build(), true)
            .build()
        player = p
        playerView.player = p
        p.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(state: Int) {
                when (state) {
                    Player.STATE_BUFFERING -> send("buffering", true)
                    Player.STATE_READY -> {
                        send("buffering", false)
                        if (p.duration != C.TIME_UNSET) durMs = p.duration
                        if (!startedSent) { startedSent = true; send("started", null) }
                    }
                    Player.STATE_ENDED -> send("ended", null)
                }
            }
            override fun onPlayWhenReadyChanged(playWhenReady: Boolean, reason: Int) {
                isPaused = !playWhenReady
            }
            override fun onIsPlayingChanged(playing: Boolean) {
                if (playing) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }
            override fun onPlayerError(error: PlaybackException) {
                send("error", error.errorCodeName + (if (error.cause != null) ": " + error.cause!!.message else ""))
            }
        })
        val item = MediaItem.Builder().setUri(url)
        if (url.contains(".m3u8")) item.setMimeType(MimeTypes.APPLICATION_M3U8)
        p.setMediaItem(item.build(), startMs)
        p.playWhenReady = true
        isPaused = false
        p.prepare()
        main.removeCallbacks(ticker)
        main.post(ticker)
    }

    private fun release() {
        main.removeCallbacks(ticker)
        player?.release()
        player = null
        playerView.player = null
        isPaused = true
        window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }

    // n-th audio track in the file (like AVPlay's setSelectTrack)
    private fun selectAudio(n: Int): Boolean {
        val p = player ?: return false
        val groups = p.currentTracks.groups.filter { it.type == C.TRACK_TYPE_AUDIO }
        if (n < 0 || n >= groups.size) return false
        p.trackSelectionParameters = p.trackSelectionParameters.buildUpon()
            .setOverrideForType(TrackSelectionOverride(groups[n].mediaTrackGroup, 0))
            .build()
        return true
    }

    private fun <T> onMain(fallback: T, block: () -> T): T {
        if (Looper.myLooper() == Looper.getMainLooper()) return block()
        var result = fallback
        val latch = CountDownLatch(1)
        main.post { try { result = block() } finally { latch.countDown() } }
        latch.await(2, TimeUnit.SECONDS)
        return result
    }

    // ---------- What this device can play (for Jellyfin's device profile) ----------
    private fun codecs(): String {
        val names = mapOf(
            MimeTypes.VIDEO_H264 to "h264", MimeTypes.VIDEO_H265 to "hevc", MimeTypes.VIDEO_VP9 to "vp9",
            MimeTypes.VIDEO_AV1 to "av1", MimeTypes.VIDEO_VP8 to "vp8", MimeTypes.VIDEO_MPEG2 to "mpeg2video",
            MimeTypes.VIDEO_MP4V to "mpeg4",
            MimeTypes.AUDIO_AAC to "aac", MimeTypes.AUDIO_MPEG to "mp3", MimeTypes.AUDIO_AC3 to "ac3",
            MimeTypes.AUDIO_E_AC3 to "eac3", MimeTypes.AUDIO_OPUS to "opus", MimeTypes.AUDIO_FLAC to "flac",
            MimeTypes.AUDIO_VORBIS to "vorbis", MimeTypes.AUDIO_TRUEHD to "truehd", MimeTypes.AUDIO_DTS to "dts",
            MimeTypes.AUDIO_MPEG_L2 to "mp2"
        )
        val video = LinkedHashSet<String>()
        val audio = LinkedHashSet<String>()
        val hwSize = HashMap<String, IntArray>()
        val swSize = HashMap<String, IntArray>()
        for (info in MediaCodecList(MediaCodecList.REGULAR_CODECS).codecInfos) {
            if (info.isEncoder) continue
            for (type in info.supportedTypes) {
                val name = names[type.lowercase()] ?: continue
                if (type.startsWith("video/")) {
                    video.add(name)
                    val caps = try { info.getCapabilitiesForType(type).videoCapabilities } catch (e: Exception) { null } ?: continue
                    val hw = if (Build.VERSION.SDK_INT >= 29) info.isHardwareAccelerated
                             else !info.name.startsWith("OMX.google.") && !info.name.startsWith("c2.android.")
                    val map = if (hw) hwSize else swSize
                    val old = map[name]
                    val w = caps.supportedWidths.upper
                    val h = caps.supportedHeights.upper
                    if (old == null || w * h > old[0] * old[1]) map[name] = intArrayOf(w, h)
                } else {
                    audio.add(name)
                }
            }
        }
        // AC3/E-AC3/DTS/TrueHD can also go straight to an AV receiver/soundbar (passthrough)
        @Suppress("DEPRECATION")
        val pass = AudioCapabilities.getCapabilities(this)
        if (pass.supportsEncoding(C.ENCODING_AC3)) audio.add("ac3")
        if (pass.supportsEncoding(C.ENCODING_E_AC3)) audio.add("eac3")
        if (pass.supportsEncoding(C.ENCODING_DTS)) audio.add("dts")
        if (pass.supportsEncoding(C.ENCODING_DOLBY_TRUEHD)) audio.add("truehd")
        audio.add("pcm_s16le"); audio.add("pcm_s24le")

        val sizes = JSONObject()
        for (v in video) {
            val s = hwSize[v] ?: swSize[v] ?: continue
            sizes.put(v, JSONArray(listOf(s[0], s[1])))
        }
        return JSONObject()
            .put("video", JSONArray(video.toList()))
            .put("audio", JSONArray(audio.toList()))
            .put("sizes", sizes)
            .toString()
    }

    private fun localIp(): String {
        try {
            for (ni in NetworkInterface.getNetworkInterfaces()) {
                if (!ni.isUp || ni.isLoopback) continue
                for (a in ni.inetAddresses) {
                    if (a is Inet4Address && a.isSiteLocalAddress) return a.hostAddress ?: continue
                }
            }
        } catch (e: Exception) { /* no network */ }
        return ""
    }

    private fun isTv(): Boolean {
        val ui = getSystemService(UI_MODE_SERVICE) as UiModeManager
        return ui.currentModeType == Configuration.UI_MODE_TYPE_TELEVISION
    }

    /** Called from JS on a background thread. */
    inner class Bridge {
        @JavascriptInterface fun open(url: String, startMs: Double) { main.post { open(url, startMs.toLong()) } }
        @JavascriptInterface fun play() { isPaused = false; main.post { player?.play() } }
        @JavascriptInterface fun pause() { isPaused = true; main.post { player?.pause() } }
        @JavascriptInterface fun paused(): Boolean = isPaused
        @JavascriptInterface fun seek(ms: Double) { posMs = ms.toLong(); main.post { player?.seekTo(ms.toLong()) } }
        @JavascriptInterface fun time(): Double = posMs.toDouble()
        @JavascriptInterface fun duration(): Double = durMs.toDouble()
        @JavascriptInterface fun setRate(r: Double): Boolean {
            main.post { player?.playbackParameters = PlaybackParameters(r.toFloat()) }
            return true
        }
        @JavascriptInterface fun setVolume(v: Double) { main.post { player?.volume = v.toFloat() } }
        @JavascriptInterface fun selectAudio(n: Int): Boolean = onMain(false) { selectAudio(n) }
        @JavascriptInterface fun stop() { main.post { release() } }
        @JavascriptInterface fun codecs(): String = this@MainActivity.codecs()
        @JavascriptInterface fun getIp(): String = localIp()
        @JavascriptInterface fun deviceName(): String = if (isTv()) "Android TV" else (Build.MODEL ?: "Android")
        @JavascriptInterface fun exit() { main.post { release(); finish() } }
    }

    override fun onPause() {
        super.onPause()
        // The web app also pauses on visibilitychange; this makes sure the sound stops right away
        player?.pause()
    }

    override fun onDestroy() {
        release()
        web.destroy()
        super.onDestroy()
    }
}
