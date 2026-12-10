package com.reactnative.evesense

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.reactnative.R

/** Home screen widget: four shortcuts into Capture. It shows no user data. */
class CaptureWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val views = RemoteViews(context.packageName, R.layout.widget_capture)
    TARGETS.entries.forEachIndexed { requestCode, (viewId, action) ->
      val intent = Intent(context, WidgetActionActivity::class.java)
        .putExtra(WidgetActionActivity.EXTRA_ACTION, action)
      views.setOnClickPendingIntent(
        viewId,
        PendingIntent.getActivity(
          context,
          requestCode,
          intent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        ),
      )
    }
    manager.updateAppWidget(ids, views)
  }

  private companion object {
    val TARGETS = mapOf(
      R.id.widget_open to "open",
      R.id.widget_voice to "voice",
      R.id.widget_camera to "camera",
      R.id.widget_write to "write",
      R.id.widget_expense to "expense",
    )
  }
}
