package com.reactnative.evesense

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/** JS access to [Reminders]. JS asks for the notification permission first. */
class EveSenseReminderModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {

  init {
    Reminders.rearm(context)
  }

  override fun getName() = NAME

  @ReactMethod
  fun schedule(id: String, title: String, body: String, at: Double, promise: Promise) {
    try {
      val time = at.toLong()
      promise.resolve(
        when {
          time <= System.currentTimeMillis() -> "past"
          !Reminders.canNotify(context) -> "denied"
          else -> {
            Reminders.schedule(context, Reminder(id, title, body, time))
            "scheduled"
          }
        },
      )
    } catch (error: Exception) {
      promise.reject("reminder_failed", error.message ?: "reminder_failed", error)
    }
  }

  @ReactMethod
  fun cancel(id: String, promise: Promise) {
    Reminders.cancel(context, id)
    promise.resolve(null)
  }

  @ReactMethod
  fun getAll(promise: Promise) {
    val result = Arguments.createArray()
    Reminders.all(context).forEach { reminder ->
      result.pushMap(Arguments.createMap().apply {
        putString("id", reminder.id)
        putString("title", reminder.title)
        putString("body", reminder.body)
        putDouble("at", reminder.at.toDouble())
      })
    }
    promise.resolve(result)
  }

  companion object {
    const val NAME = "EveSenseReminders"
  }
}
