package com.reactnative.evesense

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** The alarm of one reminder. Not exported. */
class ReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val id = intent.data?.schemeSpecificPart ?: return
    Reminders.fire(context, id)
  }
}

/** Sets the alarms again after a reboot or an app update. Not exported. */
class ReminderBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) {
      Reminders.rearm(context)
    }
  }
}
