package app.bhakti.status

import android.content.Intent
import android.os.Bundle
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
  private var bridge: Bridge? = null
  private var early: String? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    early = linkFrom(intent)
    super.onCreate(savedInstanceState)
  }

  override fun onWebViewCreate(webView: WebView) {
    val b = Bridge(this, webView)
    bridge = b
    webView.addJavascriptInterface(b, "Bhakti")
    early?.let { b.incoming(it) }
    early = null
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    linkFrom(intent)?.let { bridge?.incoming(it) }
  }

  /** The first link in text shared from another app (YouTube: Share, then Bhakti Status). */
  private fun linkFrom(i: Intent?): String? {
    if (i?.action != Intent.ACTION_SEND || i.type != "text/plain") return null
    val text = i.getStringExtra(Intent.EXTRA_TEXT) ?: return null
    i.action = null
    return Regex("https?://\\S+").find(text)?.value
  }
}
