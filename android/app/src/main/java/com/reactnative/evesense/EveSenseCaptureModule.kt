package com.reactnative.evesense

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.location.Location
import android.location.LocationManager
import android.net.ConnectivityManager
import android.os.Build
import android.os.CancellationSignal
import android.provider.CalendarContract
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import java.io.ByteArrayOutputStream
import kotlin.math.roundToInt

/** Helpers for the capture chat. Each one runs only when the user asks for it. */
class EveSenseCaptureModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {

  override fun getName() = NAME

  private fun decode(base64: String): Bitmap? {
    val bytes = Base64.decode(base64, Base64.DEFAULT)
    return BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
  }

  /** On-device OCR; the image never leaves the phone. */
  @ReactMethod
  fun recognizeText(base64: String, promise: Promise) {
    val bitmap = decode(base64) ?: return promise.reject("invalidImage", "Unreadable image")
    TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
      .process(InputImage.fromBitmap(bitmap, 0))
      .addOnSuccessListener { promise.resolve(it.text) }
      .addOnFailureListener { promise.reject("ocrUnavailable", it.message) }
  }

  /**
   * Rotate, then crop, then cover. All numbers are fractions of the rotated image.
   * Re-encoding also drops EXIF data (location, camera model).
   */
  @ReactMethod
  fun editImage(base64: String, edits: ReadableMap, promise: Promise) {
    try {
      var bitmap = decode(base64) ?: return promise.reject("invalidImage", "Unreadable image")
      val turns = if (edits.hasKey("rotate")) edits.getInt("rotate") else 0
      if (turns % 360 != 0) {
        val matrix = Matrix().apply { postRotate(turns.toFloat()) }
        bitmap = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
      }
      val output = bitmap.copy(Bitmap.Config.ARGB_8888, true)
      val canvas = Canvas(output)
      val width = output.width.toFloat()
      val height = output.height.toFloat()
      val cover = Paint().apply { color = Color.BLACK; style = Paint.Style.FILL }
      edits.optArray("covers")?.let { covers ->
        for (index in 0 until covers.size()) {
          val box = covers.getMap(index) ?: continue
          val x = box.getDouble("x").toFloat() * width
          val y = box.getDouble("y").toFloat() * height
          canvas.drawRect(
            x, y,
            x + box.getDouble("width").toFloat() * width,
            y + box.getDouble("height").toFloat() * height,
            cover,
          )
        }
      }
      val pen = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.rgb(217, 45, 75)
        style = Paint.Style.STROKE
        strokeWidth = width / 120f
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
      }
      edits.optArray("strokes")?.let { strokes ->
        for (index in 0 until strokes.size()) {
          val points = strokes.getArray(index) ?: continue
          val path = Path()
          for (step in 0 until points.size()) {
            val point = points.getMap(step) ?: continue
            val x = point.getDouble("x").toFloat() * width
            val y = point.getDouble("y").toFloat() * height
            if (step == 0) path.moveTo(x, y) else path.lineTo(x, y)
          }
          canvas.drawPath(path, pen)
        }
      }
      var result = output
      if (edits.hasKey("crop")) {
        val crop = edits.getMap("crop")!!
        val x = (crop.getDouble("x") * output.width).roundToInt().coerceIn(0, output.width - 1)
        val y = (crop.getDouble("y") * output.height).roundToInt().coerceIn(0, output.height - 1)
        val w = (crop.getDouble("width") * output.width).roundToInt().coerceIn(1, output.width - x)
        val h = (crop.getDouble("height") * output.height).roundToInt().coerceIn(1, output.height - y)
        result = Bitmap.createBitmap(output, x, y, w, h)
      }
      val stream = ByteArrayOutputStream()
      result.compress(Bitmap.CompressFormat.JPEG, 80, stream)
      val map = Arguments.createMap()
      map.putString("base64", Base64.encodeToString(stream.toByteArray(), Base64.NO_WRAP))
      map.putInt("width", result.width)
      map.putInt("height", result.height)
      promise.resolve(map)
    } catch (error: Exception) {
      promise.reject("editFailed", error.message)
    }
  }

  private fun ReadableMap.optArray(key: String): ReadableArray? =
    if (hasKey(key)) getArray(key) else null

  @ReactMethod
  fun copyText(text: String, promise: Promise) {
    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    clipboard.setPrimaryClip(ClipData.newPlainText("EveSense", text))
    promise.resolve(true)
  }

  /** Current or last known position; JS asks for the permission first. */
  @ReactMethod
  fun getLocation(promise: Promise) {
    val fine = context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
    val coarse = context.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
    if (fine != PackageManager.PERMISSION_GRANTED && coarse != PackageManager.PERMISSION_GRANTED) {
      return promise.reject("locationDenied", "No location permission")
    }
    val manager = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
    fun reply(location: Location?) {
      if (location == null) return promise.resolve(null)
      val map = Arguments.createMap()
      map.putDouble("latitude", location.latitude)
      map.putDouble("longitude", location.longitude)
      promise.resolve(map)
    }
    val last = manager.getProviders(true)
      .mapNotNull { runCatching { manager.getLastKnownLocation(it) }.getOrNull() }
      .maxByOrNull { it.time }
    val providers = listOf(LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER)
      .filter { manager.isProviderEnabled(it) }
    if (last != null || providers.isEmpty() || Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
      return reply(last)
    }
    // Ask every source at once: indoors GPS is silent, and some devices have no network fix.
    var pending = providers.size
    var answered = false
    val signal = CancellationSignal()
    providers.forEach { provider ->
      manager.getCurrentLocation(provider, signal, context.mainExecutor) { location ->
        pending -= 1
        if (!answered && (location != null || pending == 0)) {
          answered = true
          signal.cancel()
          reply(location)
        }
      }
    }
  }

  /** Opens the calendar's own "new event" screen; nothing is saved without the user. */
  @ReactMethod
  fun openCalendarEvent(title: String, notes: String, promise: Promise) {
    val intent = Intent(Intent.ACTION_INSERT)
      .setData(CalendarContract.Events.CONTENT_URI)
      .putExtra(CalendarContract.Events.TITLE, title)
      .putExtra(CalendarContract.Events.DESCRIPTION, notes)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      context.startActivity(intent)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun isUnmeteredNetwork(promise: Promise) {
    val manager = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    promise.resolve(manager.activeNetwork != null && !manager.isActiveNetworkMetered)
  }

  companion object {
    const val NAME = "EveSenseCapture"
  }
}
