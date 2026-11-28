package app.bhakti.status

import android.content.Context
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import okhttp3.OkHttpClient
import okhttp3.Request
import org.schabi.newpipe.extractor.ServiceList
import org.schabi.newpipe.extractor.stream.StreamInfo
import org.schabi.newpipe.extractor.stream.StreamInfoItem
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer

// SPIKE ONLY: S2/S3 prep. Resolve a short video with NewPipeExtractor, download H.264 video-only + AAC audio,
// join them into one MP4 with MediaMuxer, report timings. Output: cacheDir/shares/clip.mp4
object SpikeClip {
  private fun download(client: OkHttpClient, url: String, out: File): Long {
    var pos = 0L
    var total = Long.MAX_VALUE
    FileOutputStream(out).use { fos ->
      while (pos < total) {
        val end = pos + 2_000_000 - 1
        val r = client.newCall(Request.Builder().url(url).header("Range", "bytes=$pos-$end").build()).execute()
        if (r.code != 206 && r.code != 200) { val c = r.code; r.close(); throw RuntimeException("HTTP $c at $pos") }
        val cr = r.header("Content-Range")
        if (cr != null) total = cr.substringAfter('/').toLong() else total = r.header("Content-Length")?.toLong() ?: 0
        val bytes = r.body!!.bytes()
        fos.write(bytes); pos += bytes.size
        if (r.code == 200) break
      }
    }
    return out.length()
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

  fun mux(video: File, audio: File, out: File) {
    val vEx = MediaExtractor().apply { setDataSource(video.path) }
    val aEx = MediaExtractor().apply { setDataSource(audio.path) }
    fun idx(ex: MediaExtractor, p: String) = (0 until ex.trackCount).first { ex.getTrackFormat(it).getString(MediaFormat.KEY_MIME)!!.startsWith(p) }
    val vi = idx(vEx, "video/"); val ai = idx(aEx, "audio/")
    vEx.selectTrack(vi); aEx.selectTrack(ai)
    val m = MediaMuxer(out.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
    val vt = m.addTrack(vEx.getTrackFormat(vi)); val at = m.addTrack(aEx.getTrackFormat(ai))
    m.start(); copyTrack(vEx, m, vt); copyTrack(aEx, m, at); m.stop(); m.release()
    vEx.release(); aEx.release()
  }

  /** Share-target path: link -> resolve -> download pair -> mux -> cacheDir/shares/<id>.mp4 */
  fun fromUrl(ctx: Context, client: OkHttpClient, url: String, say: (String) -> Unit): File {
    org.schabi.newpipe.extractor.NewPipe.init(SpikeDownloader())
    say("Finding video...")
    val info = StreamInfo.getInfo(ServiceList.YouTube, url)
    if (info.duration > 180) throw RuntimeException("Too long for a Status (${info.duration}s)")
    val vo = info.videoOnlyStreams.filter { it.isUrl && it.codec?.startsWith("avc1") == true && it.height <= 480 }.maxByOrNull { it.height }
      ?: throw RuntimeException("No H.264 stream")
    val au = info.audioStreams.filter { it.isUrl && it.codec?.startsWith("mp4a.40.2") == true }.maxByOrNull { it.averageBitrate }
      ?: info.audioStreams.first { it.isUrl && it.codec?.startsWith("mp4a") == true }
    val dir = File(ctx.cacheDir, "shares").apply { mkdirs() }
    val id = info.id
    val v = File(dir, "$id.v"); val a = File(dir, "$id.a"); val out = File(dir, "$id.mp4")
    if (!out.exists()) {
      say("Downloading ${info.duration}s video...")
      download(client, vo.content, v); download(client, au.content, a)
      say("Preparing for WhatsApp...")
      mux(v, a, out)
      v.delete(); a.delete()
    }
    return out
  }

  fun prepare(ctx: Context, client: OkHttpClient): String {
    val sb = StringBuilder()
    org.schabi.newpipe.extractor.NewPipe.init(SpikeDownloader())
    val yt = ServiceList.YouTube
    val ex = yt.getSearchExtractor("hanuman ji status")
    ex.fetchPage()
    val cands = ex.initialPage.items.filterIsInstance<StreamInfoItem>()
    sb.append("candidates: " + cands.take(8).joinToString { "${it.duration}s" } + "\n")
    val pick = cands.firstOrNull { it.duration in 8..60 } ?: cands.first { it.duration in 8..180 }
    sb.append("picked: ${pick.name} (${pick.duration}s) ${pick.url}\n")
    val info = StreamInfo.getInfo(yt, pick.url)
    val vo = info.videoOnlyStreams.filter { it.isUrl && it.codec?.startsWith("avc1") == true && it.height <= 480 }.maxByOrNull { it.height }!!
    val au = info.audioStreams.filter { it.isUrl && it.codec?.startsWith("mp4a.40.2") == true }.maxByOrNull { it.averageBitrate }
      ?: info.audioStreams.first { it.isUrl && it.codec?.startsWith("mp4a") == true }
    sb.append("video ${vo.height}p ${vo.codec}; audio ${au.codec} ${au.averageBitrate}kbps\n")
    val dir = File(ctx.cacheDir, "shares").apply { mkdirs() }
    val v = File(dir, "v.mp4"); val a = File(dir, "a.m4a"); val out = File(dir, "clip.mp4")
    out.delete()
    var t = System.currentTimeMillis()
    val vb = download(client, vo.content, v); val ab = download(client, au.content, a)
    sb.append("downloaded video ${vb / 1024} KB + audio ${ab / 1024} KB in ${System.currentTimeMillis() - t} ms\n")
    t = System.currentTimeMillis()
    mux(v, a, out)
    sb.append("MediaMuxer OK in ${System.currentTimeMillis() - t} ms -> clip.mp4 ${out.length() / 1024} KB\n")
    v.delete(); a.delete()
    return sb.toString()
  }
}
