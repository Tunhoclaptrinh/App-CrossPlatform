package com.reactnative.evesense

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/** Hands the waiting shares to JS (see [ShareInbox]). */
class EveSenseShareModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {

  private val arrived: () -> Unit = {
    if (context.hasActiveReactInstance()) context.emitDeviceEvent(SHARE_EVENT, null)
  }

  init {
    ShareInbox.onArrived = arrived
  }

  override fun getName() = NAME

  @ReactMethod
  fun consumeShares(promise: Promise) {
    val result = Arguments.createArray()
    ShareInbox.take(context).forEach { share ->
      val files = Arguments.createArray()
      val stored = share.getJSONArray("files")
      for (index in 0 until stored.length()) {
        val file = stored.getJSONObject(index)
        files.pushMap(Arguments.createMap().apply {
          putString("uri", file.getString("uri"))
          putString("mimeType", file.getString("mimeType"))
          putString("name", file.getString("name"))
        })
      }
      result.pushMap(Arguments.createMap().apply {
        putString("text", share.optString("text"))
        putArray("files", files)
      })
    }
    promise.resolve(result)
  }

  @ReactMethod
  fun addListener(eventName: String) = Unit

  @ReactMethod
  fun removeListeners(count: Double) = Unit

  override fun invalidate() {
    if (ShareInbox.onArrived === arrived) ShareInbox.onArrived = null
    super.invalidate()
  }

  companion object {
    const val NAME = "EveSenseShare"
    const val SHARE_EVENT = "EveSenseShare"
  }
}
