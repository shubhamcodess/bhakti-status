package app.bhakti.status

import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import androidx.activity.enableEdgeToEdge
import androidx.core.content.FileProvider
import java.io.File

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    handleShare(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    handleShare(intent)
  }

  // SPIKE ONLY: YouTube -> Share -> this app -> download -> WhatsApp share screen.
  private fun handleShare(i: Intent?) {
    if (i?.action != Intent.ACTION_SEND || i.type != "text/plain") return
    val text = i.getStringExtra(Intent.EXTRA_TEXT) ?: return
    val url = Regex("https?://\\S+").find(text)?.value ?: return
    i.action = null // do not handle twice
    fun say(s: String) = runOnUiThread { Toast.makeText(this, s, Toast.LENGTH_SHORT).show() }
    Thread {
      try {
        val t = System.currentTimeMillis()
        val file = SpikeClip.fromUrl(this, SpikeDownloader().client, url, ::say)
        File(filesDir, "share-demo.txt").writeText("OK ${file.length() / 1024} KB in ${System.currentTimeMillis() - t} ms from $url\n")
        val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", file)
        val send = Intent(Intent.ACTION_SEND).apply {
          type = "video/mp4"; putExtra(Intent.EXTRA_STREAM, uri); addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        // prefer WhatsApp directly; fall back to the system chooser
        runOnUiThread {
          val wa = (send.clone() as Intent).setPackage("com.whatsapp")
          try { startActivity(wa) } catch (e: Exception) { startActivity(Intent.createChooser(send, "Share video")) }
        }
      } catch (e: Throwable) {
        File(filesDir, "share-demo.txt").writeText("FAILED ${e.javaClass.simpleName}: ${e.message}\n")
        say("Could not prepare: ${e.message}")
      }
    }.start()
  }
}
