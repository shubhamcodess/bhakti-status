package app.bhakti.status

import android.content.ActivityNotFoundException
import android.content.Intent
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.util.concurrent.Executors

/**
 * window.Bhakti, called from the Svelte UI. Every call returns at once; results arrive as events through
 * window.__bhakti({id, type, ...}) (types: results | progress | ready | error | incoming).
 */
class Bridge(private val activity: MainActivity, private val web: WebView) {
  private val searchPool = Executors.newFixedThreadPool(2)
  private val preparePool = Executors.newSingleThreadExecutor()
  @Volatile private var pendingUrl: String? = null

  init { searchPool.execute { Clips.cleanup(activity) } }

  private fun emit(o: JSONObject) {
    val js = "window.__bhakti && window.__bhakti(${o})"
    web.post { web.evaluateJavascript(js, null) }
  }

  private fun errorCode(e: Throwable) = if (e is ClipException) e.code else if (e is java.io.IOException) "network" else "unknown"

  @JavascriptInterface fun search(id: String, query: String) {
    searchPool.execute {
      try { emit(JSONObject().put("id", id).put("type", "results").put("items", Clips.search(query))) }
      catch (e: Throwable) { emit(JSONObject().put("id", id).put("type", "error").put("code", errorCode(e)).put("message", e.message ?: "")) }
    }
  }

  @JavascriptInterface fun prepare(id: String, url: String) {
    preparePool.execute {
      try {
        val (file, info) = Clips.prepare(activity, url) { step, i ->
          val o = JSONObject().put("id", id).put("type", "progress").put("step", step)
          if (i != null) o.put("title", i.name).put("thumb", i.thumbnails.lastOrNull()?.url ?: "")
          emit(o)
        }
        emit(JSONObject().put("id", id).put("type", "ready").put("videoId", file.nameWithoutExtension)
          .put("sizeKb", file.length() / 1024).put("title", info.name).put("thumb", info.thumbnails.lastOrNull()?.url ?: ""))
      } catch (e: Throwable) {
        emit(JSONObject().put("id", id).put("type", "error").put("code", errorCode(e)).put("message", e.message ?: ""))
      }
    }
  }

  /** Opens WhatsApp's share screen for a prepared clip. Returns "whatsapp", "business", "chooser" or "error". */
  @JavascriptInterface fun share(videoId: String): String {
    // videoId comes from JS: allow only a YouTube-style id, so it can never point outside shares/.
    if (!VIDEO_ID.matches(videoId)) return "error"
    val file = File(Clips.sharesDir(activity), "$videoId.mp4")
    if (!file.exists()) return "error"
    val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.fileprovider", file)
    fun intent() = Intent(Intent.ACTION_SEND).apply {
      type = "video/mp4"; putExtra(Intent.EXTRA_STREAM, uri); addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    for ((pkg, label) in listOf("com.whatsapp" to "whatsapp", "com.whatsapp.w4b" to "business")) {
      try { activity.startActivity(intent().setPackage(pkg)); return label } catch (_: ActivityNotFoundException) { }
    }
    return try { activity.startActivity(Intent.createChooser(intent(), null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); "chooser" } catch (e: Exception) { "error" }
  }

  /** Emits {type: "update", available, current, latest, sizeKb}. */
  @JavascriptInterface fun checkUpdate(id: String) {
    searchPool.execute {
      try {
        val cur = Updater.currentVersion(activity)
        val rel = Updater.latest()
        emit(JSONObject().put("id", id).put("type", "update").put("current", cur).put("latest", rel?.version ?: "")
          .put("available", rel != null && Updater.isNewer(rel.version, cur)).put("sizeKb", (rel?.size ?: 0L) / 1024))
      } catch (e: Throwable) { emit(JSONObject().put("id", id).put("type", "error").put("code", errorCode(e)).put("message", e.message ?: "")) }
    }
  }

  /** Downloads the latest APK (progress events with pct) and opens the installer. Ready event carries result. */
  @JavascriptInterface fun installUpdate(id: String) {
    preparePool.execute {
      try {
        val rel = Updater.latest() ?: throw ClipException("unsupported", "no release")
        val apk = Updater.download(activity, rel) { pct -> emit(JSONObject().put("id", id).put("type", "progress").put("step", "downloading").put("pct", pct)) }
        activity.runOnUiThread {
          val result = try { Updater.install(activity, apk) } catch (e: Exception) { "error" }
          if (result == "error") emit(JSONObject().put("id", id).put("type", "error").put("code", "unknown").put("message", "installer"))
          else emit(JSONObject().put("id", id).put("type", "ready").put("result", result))
        }
      } catch (e: Throwable) { emit(JSONObject().put("id", id).put("type", "error").put("code", errorCode(e)).put("message", e.message ?: "")) }
    }
  }

  /** A link shared into the app before the UI was ready (cold start from YouTube's Share menu). */
  @JavascriptInterface fun takePending(): String { val u = pendingUrl ?: ""; pendingUrl = null; return u }

  private companion object { val VIDEO_ID = Regex("^[A-Za-z0-9_-]{1,64}$") }

  fun incoming(url: String) {
    pendingUrl = url
    emit(JSONObject().put("type", "incoming").put("url", url))
  }
}
