package app.bhakti.status

import android.content.Context
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONArray
import org.json.JSONObject
import org.schabi.newpipe.extractor.NewPipe
import org.schabi.newpipe.extractor.ServiceList
import org.schabi.newpipe.extractor.localization.ContentCountry
import org.schabi.newpipe.extractor.localization.Localization
import org.schabi.newpipe.extractor.stream.StreamInfo
import org.schabi.newpipe.extractor.stream.StreamInfoItem
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer

class ClipException(val code: String, message: String) : RuntimeException(message)

/**
 * Search, download and prepare short clips.
 * A clip = H.264 video-only (<= 480p) + AAC audio, downloaded in 2 MB ranges and joined with MediaMuxer into
 * cacheDir/shares/<videoId>.mp4, the file that is handed to WhatsApp through FileProvider.
 */
object Clips {
  const val MAX_SECONDS = 180
  private const val CACHE_CAP_BYTES = 150L * 1024 * 1024
  private const val MAX_AGE_MS = 7L * 24 * 3600 * 1000
  private val downloader = YtDownloader()
  @Volatile private var inited = false

  private fun init() {
    if (inited) return
    synchronized(this) {
      if (!inited) { NewPipe.init(downloader, Localization("en", "IN"), ContentCountry("IN")); inited = true }
    }
  }

  fun sharesDir(ctx: Context) = File(ctx.cacheDir, "shares").apply { mkdirs() }

  /** Short videos first, only clips that can become a Status. Up to ~24 items over at most 3 result pages. */
  fun search(query: String): JSONArray {
    init()
    val ex = ServiceList.YouTube.getSearchExtractor(query)
    ex.fetchPage()
    var page = ex.initialPage
    val found = ArrayList<StreamInfoItem>()
    var pages = 0
    while (true) {
      page.items.filterIsInstance<StreamInfoItem>().filter { it.duration in 5..MAX_SECONDS }.forEach { found.add(it) }
      pages++
      if (found.size >= 24 || pages >= 3 || !page.hasNextPage()) break
      page = ex.getPage(page.nextPage)
    }
    val sorted = found.sortedByDescending { it.isShortFormContent }
    val out = JSONArray()
    for (it in sorted) {
      out.put(JSONObject()
        .put("url", it.url).put("title", it.name).put("channel", it.uploaderName ?: "")
        .put("duration", it.duration).put("short", it.isShortFormContent)
        .put("thumb", it.thumbnails.lastOrNull()?.url ?: ""))
    }
    return out
  }

  /** step: finding | downloading | preparing */
  fun prepare(ctx: Context, url: String, onStep: (String, StreamInfo?) -> Unit): Pair<File, StreamInfo> {
    init()
    onStep("finding", null)
    val info = try { StreamInfo.getInfo(ServiceList.YouTube, url) }
      catch (e: java.io.IOException) { throw ClipException("network", e.message ?: "network") }
      catch (e: Exception) { throw ClipException("unsupported", e.message ?: "unsupported link") }
    if (info.duration > MAX_SECONDS) throw ClipException("too_long", "${info.duration}s")
    val vo = info.videoOnlyStreams.filter { it.isUrl && it.codec?.startsWith("avc1") == true && it.height <= 480 }.maxByOrNull { it.height }
      ?: throw ClipException("no_stream", "No H.264 stream")
    val au = info.audioStreams.filter { it.isUrl && it.codec?.startsWith("mp4a.40.2") == true }.maxByOrNull { it.averageBitrate }
      ?: info.audioStreams.firstOrNull { it.isUrl && it.codec?.startsWith("mp4a") == true }
      ?: throw ClipException("no_stream", "No AAC stream")
    val dir = sharesDir(ctx)
    val out = File(dir, "${info.id}.mp4")
    if (!out.exists() || out.length() == 0L) {
      onStep("downloading", info)
      val v = File(dir, "${info.id}.v.tmp"); val a = File(dir, "${info.id}.a.tmp"); val tmp = File(dir, "${info.id}.mp4.tmp")
      try {
        download(vo.content, v); download(au.content, a)
        onStep("preparing", info)
        mux(v, a, tmp)
        tmp.renameTo(out)
      } catch (e: ClipException) { throw e
      } catch (e: java.io.IOException) { throw ClipException("network", e.message ?: "network")
      } finally { v.delete(); a.delete(); tmp.delete() }
    }
    out.setLastModified(System.currentTimeMillis())
    cleanup(ctx)
    return out to info
  }

  private fun download(url: String, out: File) {
    var pos = 0L
    var total = Long.MAX_VALUE
    FileOutputStream(out).use { fos ->
      while (pos < total) {
        val r = downloader.client.newCall(Request.Builder().url(url).header("Range", "bytes=$pos-${pos + 2_000_000 - 1}").build()).execute()
        r.use {
          if (it.code != 206 && it.code != 200) throw ClipException("network", "HTTP ${it.code}")
          val cr = it.header("Content-Range")
          total = if (cr != null) cr.substringAfter('/').toLong() else (it.header("Content-Length")?.toLong() ?: 0L)
          val bytes = it.body!!.bytes()
          fos.write(bytes); pos += bytes.size
          if (it.code == 200) total = pos
        }
      }
    }
  }

  private fun copyTrack(ex: MediaExtractor, mux: MediaMuxer, track: Int) {
    val buf = ByteBuffer.allocate(1 shl 20)
    val info = MediaCodec.BufferInfo()
    while (true) {
      val n = ex.readSampleData(buf, 0)
      if (n < 0) break
      val flags = if (ex.sampleFlags and MediaExtractor.SAMPLE_FLAG_SYNC != 0) MediaCodec.BUFFER_FLAG_KEY_FRAME else 0
      info.set(0, n, ex.sampleTime, flags)
      mux.writeSampleData(track, buf, info)
      ex.advance()
    }
  }

  private fun mux(video: File, audio: File, out: File) {
    val vEx = MediaExtractor().apply { setDataSource(video.path) }
    val aEx = MediaExtractor().apply { setDataSource(audio.path) }
    try {
      fun idx(ex: MediaExtractor, p: String) = (0 until ex.trackCount).first { ex.getTrackFormat(it).getString(MediaFormat.KEY_MIME)!!.startsWith(p) }
      val vi = idx(vEx, "video/"); val ai = idx(aEx, "audio/")
      vEx.selectTrack(vi); aEx.selectTrack(ai)
      val m = MediaMuxer(out.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
      val vt = m.addTrack(vEx.getTrackFormat(vi)); val at = m.addTrack(aEx.getTrackFormat(ai))
      m.start(); copyTrack(vEx, m, vt); copyTrack(aEx, m, at); m.stop(); m.release()
    } finally { vEx.release(); aEx.release() }
  }

  /** Delete clips older than 7 days, then oldest-first until the cache is under 150 MB. */
  fun cleanup(ctx: Context) {
    val files = sharesDir(ctx).listFiles()?.filter { it.isFile } ?: return
    val now = System.currentTimeMillis()
    files.filter { now - it.lastModified() > MAX_AGE_MS }.forEach { it.delete() }
    val left = sharesDir(ctx).listFiles()?.sortedBy { it.lastModified() } ?: return
    var size = left.sumOf { it.length() }
    for (f in left) { if (size <= CACHE_CAP_BYTES) break; size -= f.length(); f.delete() }
  }
}
