package com.reactnative.evesense

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import com.reactnative.MainActivity

/**
 * Receives widget taps. It is not exported, so other apps and web links cannot
 * ask EveSense to open the microphone or the camera through this path.
 */
class WidgetActionActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    pending = intent.getStringExtra(EXTRA_ACTION)
    startActivity(
      Intent(this, MainActivity::class.java)
        .setAction(Intent.ACTION_MAIN)
        .addCategory(Intent.CATEGORY_LAUNCHER)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
    )
    finish()
  }

  companion object {
    const val EXTRA_ACTION = "widgetAction"

    /** Read once by JS, then cleared. */
    @Volatile var pending: String? = null
  }
}
