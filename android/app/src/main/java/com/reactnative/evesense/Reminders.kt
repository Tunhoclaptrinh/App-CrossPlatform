package com.reactnative.evesense

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import com.reactnative.MainActivity
import com.reactnative.R
import org.json.JSONObject

data class Reminder(val id: String, val title: String, val body: String, val at: Long)

/**
 * Local reminders: stored on the phone, woken by an inexact allow-while-idle alarm
 * (no exact-alarm permission, so Android may deliver a few minutes late).
 */
object Reminders {
  private const val PREFS = "evesense_reminders"
  private const val CHANNEL = "evesense_reminders"

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun all(context: Context): List<Reminder> =
    prefs(context).all.keys.mapNotNull { find(context, it) }.sortedBy { it.at }

  fun find(context: Context, id: String): Reminder? {
    val stored = prefs(context).getString(id, null) ?: return null
    return runCatching {
      val json = JSONObject(stored)
      Reminder(id, json.getString("title"), json.getString("body"), json.getLong("at"))
    }.getOrNull()
  }

  private fun manager(context: Context) =
    context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  private fun createChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    manager(context).createNotificationChannel(
      NotificationChannel(
        CHANNEL,
        context.getString(R.string.reminder_channel),
        NotificationManager.IMPORTANCE_HIGH,
      ),
    )
  }

  /** False when the user switched notifications off for the app or this channel. */
  fun canNotify(context: Context): Boolean {
    if (!manager(context).areNotificationsEnabled()) return false
    createChannel(context)
    return Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
      manager(context).getNotificationChannel(CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE
  }

  /** One pending intent per reminder: the id is part of the intent's identity. */
  private fun alarm(context: Context, id: String) = PendingIntent.getBroadcast(
    context,
    0,
    Intent(context, ReminderReceiver::class.java).setData(Uri.fromParts("evesense-reminder", id, null)),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
  )

  private fun arm(context: Context, reminder: Reminder) {
    val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, reminder.at, alarm(context, reminder.id))
  }

  fun schedule(context: Context, reminder: Reminder) {
    arm(context, reminder)
    val json = JSONObject().put("title", reminder.title).put("body", reminder.body).put("at", reminder.at)
    prefs(context).edit().putString(reminder.id, json.toString()).apply()
  }

  fun cancel(context: Context, id: String) {
    val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    alarms.cancel(alarm(context, id))
    prefs(context).edit().remove(id).apply()
    manager(context).cancel(id, 0)
  }

  /** Alarms are lost on reboot, update and force stop; overdue ones then fire at once. */
  fun rearm(context: Context) = all(context).forEach { runCatching { arm(context, it) } }

  fun fire(context: Context, id: String) {
    val reminder = find(context, id) ?: return
    prefs(context).edit().remove(id).apply()
    if (!canNotify(context)) return
    // The linking config maps this address to the Activity tab.
    val open = PendingIntent.getActivity(
      context,
      0,
      Intent(Intent.ACTION_VIEW, Uri.parse("reactnative://activity"), context, MainActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    @Suppress("DEPRECATION")
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(context, CHANNEL)
    } else {
      Notification.Builder(context).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL)
    }
    manager(context).notify(
      id,
      0,
      builder
        .setSmallIcon(R.drawable.ic_stat_reminder)
        .setContentTitle(reminder.title)
        .setContentText(reminder.body)
        .setStyle(Notification.BigTextStyle().bigText(reminder.body))
        .setCategory(Notification.CATEGORY_REMINDER)
        .setVisibility(Notification.VISIBILITY_PRIVATE)
        .setContentIntent(open)
        .setAutoCancel(true)
        .build(),
    )
  }
}
