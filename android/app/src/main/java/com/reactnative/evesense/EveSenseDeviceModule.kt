package com.reactnative.evesense

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.os.Build
import android.util.Base64
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import java.io.ByteArrayOutputStream
import kotlin.math.max
import kotlin.math.roundToInt
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.speech.tts.TextToSpeech
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.Locale
import kotlin.math.sqrt

/**
 * Device features EveSense needs that no installed library covers:
 * - Shake detection from the accelerometer while the app is in the foreground
 *   (paused with the app, no background listening, no permission needed).
 * - Text-to-speech through the system engine (android.speech.tts).
 */
class EveSenseDeviceModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context), SensorEventListener, LifecycleEventListener {

  override fun getName() = NAME

  private val sensorManager: SensorManager? by lazy {
    context.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
  }
  private val accelerometer: Sensor? by lazy {
    sensorManager?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
  }
  private var shakeWanted = false
  private var registered = false
  private var thresholdG = 2.7f
  private var lastShakeAt = 0L

  private var tts: TextToSpeech? = null
  private var ttsReady = false
  private var pendingSpeech: (() -> Unit)? = null

  init {
    context.addLifecycleEventListener(this)
  }

  // ---- Home screen widget ------------------------------------------------

  @ReactMethod
  fun consumeWidgetAction(promise: Promise) {
    val action = WidgetActionActivity.pending
    WidgetActionActivity.pending = null
    promise.resolve(action)
  }

  /** Asks the launcher to add the widget; false when it does not support that. */
  @ReactMethod
  fun pinWidget(promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      promise.resolve(false)
      return
    }
    val manager = AppWidgetManager.getInstance(context)
    promise.resolve(
      manager.isRequestPinAppWidgetSupported &&
        manager.requestPinAppWidget(ComponentName(context, CaptureWidgetProvider::class.java), null, null),
    )
  }

  // ---- Shake -------------------------------------------------------------

  @ReactMethod
  fun isShakeAvailable(promise: Promise) {
    promise.resolve(accelerometer != null)
  }

  /** Starts listening; `threshold` is the g-force a shake must exceed. */
  @ReactMethod
  fun startShake(threshold: Double, promise: Promise) {
    if (accelerometer == null) {
      promise.resolve(false)
      return
    }
    thresholdG = threshold.toFloat()
    shakeWanted = true
    register()
    promise.resolve(true)
  }

  @ReactMethod
  fun stopShake() {
    shakeWanted = false
    unregister()
  }

  private fun register() {
    if (registered || !shakeWanted) return
    val sensor = accelerometer ?: return
    registered = sensorManager?.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI) == true
  }

  private fun unregister() {
    if (!registered) return
    sensorManager?.unregisterListener(this)
    registered = false
  }

  override fun onSensorChanged(event: SensorEvent) {
    val gX = event.values[0] / SensorManager.GRAVITY_EARTH
    val gY = event.values[1] / SensorManager.GRAVITY_EARTH
    val gZ = event.values[2] / SensorManager.GRAVITY_EARTH
    val gForce = sqrt(gX * gX + gY * gY + gZ * gZ)
    val now = System.currentTimeMillis()
    if (gForce > thresholdG && now - lastShakeAt > SHAKE_COOLDOWN_MS) {
      lastShakeAt = now
      val payload = Arguments.createMap().apply { putDouble("force", gForce.toDouble()) }
      context.emitDeviceEvent(SHAKE_EVENT, payload)
    }
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

  // ---- Text to speech ----------------------------------------------------

  private fun withTts(action: () -> Unit) {
    if (ttsReady) {
      action()
      return
    }
    pendingSpeech = action
    if (tts == null) {
      tts = TextToSpeech(context) { status ->
        ttsReady = status == TextToSpeech.SUCCESS
        val next = pendingSpeech
        pendingSpeech = null
        if (ttsReady) next?.invoke()
      }
    }
  }

  /**
   * Speaks `text`. Resolves "ok", "languageFallback" (engine lacks the language,
   * default voice used) or "unavailable" (no engine / init failed).
   */
  @ReactMethod
  fun speak(text: String, language: String, pitch: Double, rate: Double, promise: Promise) {
    withTts {
      val engine = tts
      if (engine == null || !ttsReady) {
        promise.resolve("unavailable")
        return@withTts
      }
      val locale = Locale.forLanguageTag(language)
      val supported = engine.isLanguageAvailable(locale) >= TextToSpeech.LANG_AVAILABLE
      if (supported) engine.language = locale
      engine.setPitch(pitch.toFloat())
      engine.setSpeechRate(rate.toFloat())
      val result = engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, "evesense-${System.nanoTime()}")
      promise.resolve(
        when {
          result != TextToSpeech.SUCCESS -> "unavailable"
          supported -> "ok"
          else -> "languageFallback"
        },
      )
    }
    // If init fails the callback never runs the action; settle after a timeout.
    android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({
      if (!ttsReady && pendingSpeech != null) {
        pendingSpeech = null
        promise.resolve("unavailable")
      }
    }, TTS_INIT_TIMEOUT_MS)
  }

  @ReactMethod
  fun stopSpeaking() {
    tts?.stop()
  }

  // ---- QR pairing ------------------------------------------------------------

  /** Google code scanner UI; resolves the raw text, or null when cancelled. */
  @ReactMethod
  fun scanQr(promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("no_activity", "no_activity")
      return
    }
    val options = GmsBarcodeScannerOptions.Builder()
      .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
      .build()
    GmsBarcodeScanning.getClient(activity, options)
      .startScan()
      .addOnSuccessListener { barcode -> promise.resolve(barcode.rawValue) }
      .addOnCanceledListener { promise.resolve(null) }
      .addOnFailureListener { error -> promise.reject("scan_failed", error.message ?: "scan_failed", error) }
  }

  // ---- Image compression (SRS FR-CAP-05 / FR-TXN-01) ---------------------------

  /**
   * Re-encodes a Base64 JPEG/PNG as WebP under `maxBytes`: lowers quality first
   * (down to `minQuality`), then shrinks the long edge (not below `minEdge`).
   * Resolves { base64, bytes, oversize, sha256 } where oversize = still above the
   * limit and sha256 is the hex digest of the WebP bytes (metadata `media.sha256`).
   */
  @ReactMethod
  fun compressToWebp(input: String, maxBytes: Double, minEdge: Double, minQuality: Double, promise: Promise) {
    try {
      val raw = Base64.decode(input, Base64.DEFAULT)
      var bitmap = BitmapFactory.decodeByteArray(raw, 0, raw.size)
        ?: throw IllegalArgumentException("invalid_image")
      @Suppress("DEPRECATION")
      val format = if (Build.VERSION.SDK_INT >= 30) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.WEBP
      val limit = maxBytes.toInt()
      val floorQuality = minQuality.toInt()
      val floorEdge = minEdge.toInt()
      var output: ByteArray
      var quality = 85
      while (true) {
        val stream = ByteArrayOutputStream()
        bitmap.compress(format, quality, stream)
        output = stream.toByteArray()
        if (output.size <= limit) break
        if (quality > floorQuality) {
          quality = max(floorQuality, quality - 10)
          continue
        }
        val longEdge = max(bitmap.width, bitmap.height)
        if (longEdge <= floorEdge) break
        val scale = max(floorEdge.toDouble() / longEdge, 0.85)
        bitmap = Bitmap.createScaledBitmap(
          bitmap,
          (bitmap.width * scale).roundToInt(),
          (bitmap.height * scale).roundToInt(),
          true,
        )
      }
      promise.resolve(Arguments.createMap().apply {
        putString("base64", Base64.encodeToString(output, Base64.NO_WRAP))
        putInt("bytes", output.size)
        putBoolean("oversize", output.size > limit)
        putString(
          "sha256",
          java.security.MessageDigest.getInstance("SHA-256").digest(output).joinToString("") { "%02x".format(it) },
        )
      })
    } catch (error: Exception) {
      promise.reject("compress_failed", error.message ?: "compress_failed", error)
    }
  }

  // ---- Event emitter contract (NativeEventEmitter) -----------------------

  @ReactMethod
  fun addListener(eventName: String) = Unit

  @ReactMethod
  fun removeListeners(count: Double) = Unit

  // ---- Lifecycle: never listen while the app is in the background --------

  override fun onHostResume() = register()

  override fun onHostPause() = unregister()

  override fun onHostDestroy() {
    unregister()
  }

  override fun invalidate() {
    unregister()
    tts?.shutdown()
    tts = null
    ttsReady = false
    context.removeLifecycleEventListener(this)
    super.invalidate()
  }

  companion object {
    const val NAME = "EveSenseDevice"
    const val SHAKE_EVENT = "EveSenseShake"
    private const val SHAKE_COOLDOWN_MS = 1200L
    private const val TTS_INIT_TIMEOUT_MS = 4000L
  }
}
