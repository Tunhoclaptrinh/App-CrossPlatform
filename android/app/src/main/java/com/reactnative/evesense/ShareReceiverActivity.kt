package com.reactnative.evesense

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import com.reactnative.MainActivity
import com.reactnative.R
import kotlin.concurrent.thread

/**
 * Share sheet target. It copies the content while the sender's read permission is
 * still valid, then opens the app; nothing is sent anywhere from here.
 */
class ShareReceiverActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val shared = intent
    val replay = savedInstanceState != null ||
      shared.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0
    if (replay || (shared.action != Intent.ACTION_SEND && shared.action != Intent.ACTION_SEND_MULTIPLE)) {
      finish()
      return
    }
    val app = applicationContext
    thread {
      // Extras come from another app: a malformed one must not crash EveSense.
      val rejected = runCatching { ShareInbox.receive(app, shared) }.getOrDefault(1)
      runOnUiThread {
        if (rejected > 0) {
          Toast.makeText(app, app.getString(R.string.share_rejected, rejected), Toast.LENGTH_LONG).show()
        }
        startActivity(
          Intent(this, MainActivity::class.java)
            .setAction(Intent.ACTION_MAIN)
            .addCategory(Intent.CATEGORY_LAUNCHER)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
        finish()
      }
    }
  }
}
