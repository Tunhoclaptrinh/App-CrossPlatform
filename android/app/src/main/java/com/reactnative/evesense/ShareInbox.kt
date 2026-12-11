package com.reactnative.evesense

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID
import kotlin.math.max

/**
 * Content shared from other apps. Streams are copied into the app's private cache
 * (`<uuid>/evesense-<name>`, the layout `removeOwnedMedia` may delete) and each
 * share waits as one JSON manifest until JS takes it, exactly once.
 */
object ShareInbox {
  /** Same value as MAX_WEBHOOK_BYTES in src/services/evesense/payloadLimits.ts (checked by Jest). */
  const val MAX_SHARE_BYTES = 5 * 1024 * 1024
  private const val MAX_IMAGE_SOURCE_BYTES = 25 * 1024 * 1024
  private const val MAX_IMAGE_EDGE = 1600
  private const val MAX_FILES = 10
  private const val MAX_TEXT_CHARS = 100_000
  private const val KEEP_MS = 7L * 24 * 60 * 60 * 1000
  private const val MARKER = ".evesense-share"
  private const val INBOX = "share_inbox"

  /** Set by the native module while JS is alive. */
  @Volatile var onArrived: (() -> Unit)? = null

  /** Copies one SEND / SEND_MULTIPLE intent; returns how many items could not be taken. */
  fun receive(context: Context, intent: Intent): Int {
    prune(context)
    val files = JSONArray()
    var total = 0
    var rejected = 0
    for (uri in streams(intent)) {
      val saved = if (files.length() < MAX_FILES) {
        runCatching { save(context, uri, intent.type, MAX_SHARE_BYTES - total) }.getOrNull()
      } else null
      if (saved == null) {
        rejected += 1
        continue
      }
      total += saved.getInt("size")
      files.put(saved)
    }
    var text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()?.trim().orEmpty()
    val subject = intent.getStringExtra(Intent.EXTRA_SUBJECT)?.trim().orEmpty()
    // Browsers put the page title in the subject and only the address in the text.
    if (text.isNotEmpty() && subject.isNotEmpty() && !text.contains(subject)) text = "$subject\n$text"
    if (text.length > MAX_TEXT_CHARS) {
      text = ""
      rejected += 1
    }
    if (text.isNotEmpty() || files.length() > 0) {
      write(context, JSONObject().put("text", text).put("files", files))
      onArrived?.invoke()
    }
    return rejected
  }

  /** All waiting shares, oldest first; they are removed here so none is delivered twice. */
  @Synchronized
  fun take(context: Context): List<JSONObject> =
    inbox(context).listFiles { file -> file.name.endsWith(".json") }
      .orEmpty()
      .sortedBy { it.name }
      .mapNotNull { manifest ->
        val share = runCatching { JSONObject(manifest.readText()) }.getOrNull()
        if (manifest.delete()) share else null
      }

  private fun inbox(context: Context) = File(context.filesDir, INBOX).apply { mkdirs() }

  @Synchronized
  private fun write(context: Context, share: JSONObject) {
    val name = "${System.currentTimeMillis()}-${UUID.randomUUID()}"
    val draft = File(inbox(context), "$name.tmp")
    draft.writeText(share.toString())
    draft.renameTo(File(inbox(context), "$name.json"))
  }

  @Suppress("DEPRECATION")
  private fun streams(intent: Intent): List<Uri> {
    val found = mutableListOf<Uri>()
    if (intent.action == Intent.ACTION_SEND_MULTIPLE) {
      intent.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM)?.let { found.addAll(it.filterNotNull()) }
    } else {
      intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)?.let { found.add(it) }
    }
    if (found.isEmpty()) {
      val clip = intent.clipData
      if (clip != null) for (index in 0 until clip.itemCount) clip.getItemAt(index).uri?.let { found.add(it) }
    }
    return found.distinct()
  }

  /**
   * Only other apps' content providers. file:// paths and our own (private)
   * providers are refused, so a sender cannot make us read our own data back.
   */
  private fun isForeign(context: Context, uri: Uri): Boolean {
    if (uri.scheme != "content") return false
    val authority = uri.authority?.substringAfterLast('@') ?: return false
    if (authority == context.packageName || authority.startsWith("${context.packageName}.")) return false
    return context.packageManager.resolveContentProvider(authority, 0)?.packageName != context.packageName
  }

  private fun save(context: Context, uri: Uri, intentType: String?, room: Int): JSONObject? {
    if (!isForeign(context, uri)) return null
    val shownName = displayName(context, uri)
    val mimeType = mimeType(context, uri, intentType, shownName) ?: return null
    val image = mimeType.startsWith("image/")
    val folder = File(context.cacheDir, UUID.randomUUID().toString()).apply { mkdirs() }
    File(folder, MARKER).createNewFile()
    try {
      val name = if (image) "${shownName.substringBeforeLast('.').ifEmpty { "image" }}.jpg" else shownName
      val target = File(folder, "evesense-${diskName(name)}")
      if (image) {
        val source = File(folder, "evesense-source")
        if (!copy(context, uri, source, MAX_IMAGE_SOURCE_BYTES)) return discard(folder)
        val converted = toJpeg(source, target)
        source.delete()
        if (!converted || target.length() > room) return discard(folder)
      } else if (!copy(context, uri, target, room)) {
        return discard(folder)
      }
      if (target.length() == 0L) return discard(folder)
      return JSONObject()
        .put("uri", Uri.fromFile(target).toString())
        .put("mimeType", if (image) "image/jpeg" else mimeType)
        .put("name", name)
        .put("size", target.length().toInt())
    } catch (error: Throwable) {
      // Includes OutOfMemoryError from a hostile or enormous picture.
      return discard(folder)
    }
  }

  private fun discard(folder: File): JSONObject? {
    folder.deleteRecursively()
    return null
  }

  private fun copy(context: Context, uri: Uri, target: File, limit: Int): Boolean {
    val input = context.contentResolver.openInputStream(uri) ?: return false
    input.use { source ->
      target.outputStream().use { output ->
        val buffer = ByteArray(16 * 1024)
        var total = 0L
        while (true) {
          val count = source.read(buffer)
          if (count < 0) return true
          total += count
          if (total > limit) return false
          output.write(buffer, 0, count)
        }
      }
    }
  }

  /** Same shape as pictures picked in the app (long edge 1600, JPEG); EXIF is dropped. */
  private fun toJpeg(source: File, target: File): Boolean {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(source.path, bounds)
    val edge = max(bounds.outWidth, bounds.outHeight)
    if (edge <= 0) return false
    var sample = 1
    while (edge / (sample * 2) >= MAX_IMAGE_EDGE) sample *= 2
    val options = BitmapFactory.Options().apply { inSampleSize = sample }
    val decoded = BitmapFactory.decodeFile(source.path, options) ?: return false
    val orientation = runCatching {
      ExifInterface(source.path).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1)
    }.getOrDefault(1)
    val scale = minOf(1f, MAX_IMAGE_EDGE.toFloat() / max(decoded.width, decoded.height))
    val matrix = Matrix().apply {
      postScale(scale, scale)
      when (orientation) {
        ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> postScale(-1f, 1f)
        ExifInterface.ORIENTATION_ROTATE_180 -> postRotate(180f)
        ExifInterface.ORIENTATION_FLIP_VERTICAL -> postScale(1f, -1f)
        ExifInterface.ORIENTATION_TRANSPOSE -> { postRotate(90f); postScale(-1f, 1f) }
        ExifInterface.ORIENTATION_ROTATE_90 -> postRotate(90f)
        ExifInterface.ORIENTATION_TRANSVERSE -> { postRotate(-90f); postScale(-1f, 1f) }
        ExifInterface.ORIENTATION_ROTATE_270 -> postRotate(-90f)
      }
    }
    val upright = Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true)
    // JPEG has no transparency: paint on white instead of getting black.
    val flat = Bitmap.createBitmap(
      upright.width,
      upright.height,
      Bitmap.Config.ARGB_8888,
    )
    Canvas(flat).apply {
      drawColor(Color.WHITE)
      drawBitmap(upright, 0f, 0f, null)
    }
    return target.outputStream().use { flat.compress(Bitmap.CompressFormat.JPEG, 80, it) }
  }

  private fun displayName(context: Context, uri: Uri): String {
    val queried = runCatching {
      context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
        if (it.moveToFirst()) it.getString(0) else null
      }
    }.getOrNull()
    return cleanName(queried ?: uri.lastPathSegment ?: "")
  }

  /** No paths, control or text-direction characters; short enough to show. */
  private fun cleanName(raw: String): String {
    val safe = raw.map { char ->
      if (char.isISOControl() || char == '/' || char == '\\' || char in '‪'..'‮' ||
        char in '⁦'..'⁩'
      ) '_' else char
    }.joinToString("").trim().trimStart('.')
    val limited = if (safe.length <= 120) safe else safe.take(110) + safe.takeLast(10)
    return limited.ifEmpty { "shared" }
  }

  private fun diskName(name: String): String {
    val ascii = name.replace(Regex("[^A-Za-z0-9._-]"), "_")
    return if (ascii.length <= 80) ascii else ascii.take(70) + ascii.takeLast(10)
  }

  /** The accepted types of the manifest filter, with the aliases the document picker also maps. */
  private fun mimeType(context: Context, uri: Uri, intentType: String?, name: String): String? {
    val extension = name.substringAfterLast('.', "").lowercase()
    val type = listOf(
      context.contentResolver.getType(uri),
      MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension),
      intentType,
    ).firstOrNull { it != null && !it.contains('*') && it != "application/octet-stream" }
      ?.lowercase() ?: return null
    return when {
      type == "audio/x-wav" || type == "audio/wave" -> "audio/wav"
      type == "audio/x-m4a" -> "audio/mp4"
      type == "text/comma-separated-values" -> "text/csv"
      type == "text/plain" && extension == "csv" -> "text/csv"
      type.startsWith("image/") || type.startsWith("audio/") -> type
      type == "application/pdf" || type == "text/csv" || type == "text/plain" -> type
      else -> null
    }
  }

  private fun prune(context: Context) {
    val oldest = System.currentTimeMillis() - KEEP_MS
    context.cacheDir.listFiles()?.forEach { folder ->
      val marker = File(folder, MARKER)
      if (marker.exists() && marker.lastModified() < oldest) folder.deleteRecursively()
    }
  }
}
