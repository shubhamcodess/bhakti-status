package app.bhakti.status

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest
import java.util.concurrent.TimeUnit

/**
 * Self-update from this repo's latest GitHub release (tag vX.Y.Z with a *.apk asset, built by CI).
 * The APK is downloaded to cacheDir/updates, its SHA-256 is checked against GitHub's digest when given,
 * its signing key is compared with the installed app's, and then Android's own installer is opened.
 */
object Updater {
  private const val LATEST = "https://api.github.com/repos/shubhamcodess/bhakti-status/releases/latest"

  data class Release(val version: String, val url: String, val name: String, val size: Long, val sha256: String?)

  private val client by lazy {
    OkHttpClient.Builder().connectTimeout(20, TimeUnit.SECONDS).readTimeout(60, TimeUnit.SECONDS).build()
  }

  fun currentVersion(ctx: Context): String =
    ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName ?: "0.0.0"

  /** The latest published release with an APK, or null when there is none yet. */
  fun latest(): Release? {
    val req = Request.Builder().url(LATEST)
      .header("Accept", "application/vnd.github+json")
      .header("User-Agent", "bhakti-status-app")
      .build()
    client.newCall(req).execute().use { r ->
      if (r.code == 404) return null
      if (!r.isSuccessful) throw ClipException("network", "HTTP ${r.code}")
      val j = JSONObject(r.body!!.string())
      val assets = j.optJSONArray("assets") ?: return null
      for (i in 0 until assets.length()) {
        val a = assets.getJSONObject(i)
        val name = a.optString("name")
        if (!name.endsWith(".apk")) continue
        val digest = a.optString("digest").takeIf { it.startsWith("sha256:") }?.removePrefix("sha256:")
        return Release(j.optString("tag_name").removePrefix("v"), a.getString("browser_download_url"), name, a.optLong("size"), digest)
      }
      return null
    }
  }

  /** true when version a (e.g. "0.1.10") is newer than b ("0.1.9"). */
  fun isNewer(a: String, b: String): Boolean {
    val x = a.split('.', '-').map { it.toIntOrNull() ?: 0 }
    val y = b.split('.', '-').map { it.toIntOrNull() ?: 0 }
    for (i in 0 until maxOf(x.size, y.size)) {
      val d = x.getOrElse(i) { 0 } - y.getOrElse(i) { 0 }
      if (d != 0) return d > 0
    }
    return false
  }

  fun download(ctx: Context, rel: Release, onPct: (Int) -> Unit): File {
    val dir = File(ctx.cacheDir, "updates").apply { mkdirs() }
    dir.listFiles()?.forEach { it.delete() } // only ever keep the one being installed
    val out = File(dir, "bhakti-status-${rel.version}.apk")
    val tmp = File(dir, "${out.name}.tmp")
    val sha = MessageDigest.getInstance("SHA-256")
    try {
      client.newCall(Request.Builder().url(rel.url).header("User-Agent", "bhakti-status-app").build()).execute().use { r ->
        if (!r.isSuccessful) throw ClipException("network", "HTTP ${r.code}")
        val body = r.body!!
        val total = body.contentLength().takeIf { it > 0 } ?: rel.size
        var done = 0L; var last = -1
        body.byteStream().use { input ->
          FileOutputStream(tmp).use { fos ->
            val buf = ByteArray(64 * 1024)
            while (true) {
              val n = input.read(buf); if (n < 0) break
              fos.write(buf, 0, n); sha.update(buf, 0, n); done += n
              val pct = if (total > 0) (done * 100 / total).toInt() else 0
              if (pct != last) { last = pct; onPct(pct) }
            }
          }
        }
      }
      val hex = sha.digest().joinToString("") { "%02x".format(it) }
      if (rel.sha256 != null && !rel.sha256.equals(hex, ignoreCase = true)) throw ClipException("corrupt", "SHA-256 mismatch")
      if (!tmp.renameTo(out)) throw ClipException("unknown", "rename failed")
    } finally { tmp.delete() }
    if (!sameSigner(ctx, out)) { out.delete(); throw ClipException("signature", "signed with a different key") }
    return out
  }

  /** false only when both signers are known and differ (Android would refuse the update anyway). */
  @Suppress("DEPRECATION")
  private fun sameSigner(ctx: Context, apk: File): Boolean = try {
    val pm = ctx.packageManager
    fun certs(info: android.content.pm.PackageInfo?): Set<String>? {
      info ?: return null
      val sigs = if (Build.VERSION.SDK_INT >= 28) info.signingInfo?.apkContentsSigners else info.signatures
      return sigs?.map { it.toCharsString() }?.toSet()?.takeIf { it.isNotEmpty() }
    }
    val flag = if (Build.VERSION.SDK_INT >= 28) PackageManager.GET_SIGNING_CERTIFICATES else PackageManager.GET_SIGNATURES
    val mine = certs(pm.getPackageInfo(ctx.packageName, flag))
    val theirs = certs(pm.getPackageArchiveInfo(apk.path, flag))
    mine == null || theirs == null || mine == theirs
  } catch (_: Exception) { true }

  /** Opens Android's installer. Returns "installing", or "permission" when the user first has to allow installs. */
  fun install(activity: Activity, apk: File): String {
    if (Build.VERSION.SDK_INT >= 26 && !activity.packageManager.canRequestPackageInstalls()) {
      activity.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${activity.packageName}")))
      return "permission"
    }
    val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.fileprovider", apk)
    activity.startActivity(Intent(Intent.ACTION_VIEW).apply {
      setDataAndType(uri, "application/vnd.android.package-archive")
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    })
    return "installing"
  }
}
