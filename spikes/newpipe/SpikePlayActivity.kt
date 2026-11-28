package app.bhakti.status

import android.content.Intent
import android.os.Bundle
import android.util.Log
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.Button
import android.widget.LinearLayout
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewAssetLoader.InternalStoragePathHandler
import androidx.webkit.WebViewClientCompat
import java.io.File

// SPIKE ONLY: S2 (play the muxed clip in a WebView <video>) and S3 (share to WhatsApp via FileProvider).
class SpikePlayActivity : AppCompatActivity() {
  inner class Bridge {
    @JavascriptInterface fun log(s: String) {
      Log.i("SPIKE", s)
      File(filesDir, "s2.txt").appendText(s + "\n")
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    File(filesDir, "s2.txt").delete()
    val shares = File(cacheDir, "shares")
    val loader = WebViewAssetLoader.Builder().addPathHandler("/shares/", InternalStoragePathHandler(this, shares)).build()
    val web = WebView(this)
    web.settings.javaScriptEnabled = true
    web.settings.mediaPlaybackRequiresUserGesture = false
    web.addJavascriptInterface(Bridge(), "Spike")
    web.webViewClient = object : WebViewClientCompat() {
      override fun shouldInterceptRequest(view: WebView, request: android.webkit.WebResourceRequest) = loader.shouldInterceptRequest(request.url)
    }
    val html = """<html><body style="margin:0;background:#000;color:#fff;font:16px sans-serif">
      <video id=v src="https://appassets.androidplatform.net/shares/clip.mp4" playsinline controls autoplay style="width:100%"></video>
      <pre id=o></pre><script>
      var v=document.getElementById('v');function L(s){Spike.log(s);document.getElementById('o').textContent+=s+'\n'}
      ['loadedmetadata','canplay','playing','ended','error','stalled'].forEach(function(e){v.addEventListener(e,function(){L(e+' t='+v.currentTime.toFixed(2)+' dur='+(v.duration||0).toFixed(1)+' '+v.videoWidth+'x'+v.videoHeight+(v.error?' err='+v.error.code:''))})});
      setTimeout(function(){L('after5s t='+v.currentTime.toFixed(2)+' paused='+v.paused+' audioBytes='+(v.webkitAudioDecodedByteCount||0)+' videoBytes='+(v.webkitVideoDecodedByteCount||0)+' frames='+(v.getVideoPlaybackQuality?v.getVideoPlaybackQuality().totalVideoFrames:'n/a'))},5000);
      </script></body></html>"""
    web.loadDataWithBaseURL("https://appassets.androidplatform.net/", html, "text/html", "utf-8", null)
    val share = Button(this).apply {
      text = "Share to WhatsApp (Status / chat)"
      textSize = 18f
      minHeight = 160
      setOnClickListener {
        val uri = FileProvider.getUriForFile(this@SpikePlayActivity, "${packageName}.fileprovider", File(shares, "clip.mp4"))
        val i = Intent(Intent.ACTION_SEND).apply {
          type = "video/mp4"; putExtra(Intent.EXTRA_STREAM, uri); setPackage("com.whatsapp")
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        try { startActivity(i); File(filesDir, "s3.txt").writeText("intent sent to com.whatsapp\n") }
        catch (e: Exception) { File(filesDir, "s3.txt").writeText("FAILED ${e.message}\n") }
      }
    }
    setContentView(LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      addView(web, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
      addView(share, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
    })
  }
}
