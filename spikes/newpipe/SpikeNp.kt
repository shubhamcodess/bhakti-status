package app.bhakti.status

import okhttp3.OkHttpClient
import okhttp3.RequestBody.Companion.toRequestBody
import org.schabi.newpipe.extractor.NewPipe
import org.schabi.newpipe.extractor.ServiceList
import org.schabi.newpipe.extractor.downloader.Downloader
import org.schabi.newpipe.extractor.downloader.Request
import org.schabi.newpipe.extractor.downloader.Response
import org.schabi.newpipe.extractor.exceptions.ReCaptchaException
import org.schabi.newpipe.extractor.stream.StreamInfo
import org.schabi.newpipe.extractor.stream.StreamInfoItem
import java.util.concurrent.TimeUnit

// SPIKE ONLY (GPL-3 dependency): NewPipeExtractor on the device.
class SpikeDownloader : Downloader() {
  val client: OkHttpClient = OkHttpClient.Builder().readTimeout(30, TimeUnit.SECONDS).build()
  override fun execute(request: Request): Response {
    val method = request.httpMethod()
    val data = request.dataToSend()
    val body = if (data != null) data.toRequestBody(null) else if (method == "POST") ByteArray(0).toRequestBody(null) else null
    val b = okhttp3.Request.Builder().url(request.url()).method(method, body)
    request.headers().forEach { (k, vs) -> b.removeHeader(k); vs.forEach { b.addHeader(k, it) } }
    val resp = client.newCall(b.build()).execute()
    if (resp.code == 429) { resp.close(); throw ReCaptchaException("reCaptcha Challenge requested", request.url()) }
    val text = resp.body?.string()
    return Response(resp.code, resp.message, resp.headers.toMultimap(), text, resp.request.url.toString())
  }
}

object SpikeNp {
  fun run(): String {
    val sb = StringBuilder()
    try {
      val dl = SpikeDownloader()
      NewPipe.init(dl)
      val yt = ServiceList.YouTube
      val ex = yt.getSearchExtractor("hanuman chalisa")
      ex.fetchPage()
      val items = ex.initialPage.items.filterIsInstance<StreamInfoItem>()
      sb.append("(a) search OK: ${items.size} items; first: ${items.firstOrNull()?.name}\n")
      for (item in items.take(3)) {
        try {
          val info = StreamInfo.getInfo(yt, item.url)
          sb.append("(c) ${item.url} muxed=${info.videoStreams.size} video_only=${info.videoOnlyStreams.size} audio=${info.audioStreams.size}\n")
          sb.append("    video-only sample: " + info.videoOnlyStreams.take(4).joinToString { "${it.format?.name}/${it.codec}/${it.height}p/${it.deliveryMethod}/url=${it.isUrl}" } + "\n")
          sb.append("    audio sample: " + info.audioStreams.take(3).joinToString { "${it.format?.name}/${it.codec}/${it.averageBitrate}/${it.deliveryMethod}/url=${it.isUrl}" } + "\n")
          val muxed = info.videoStreams.firstOrNull()
          val vo = info.videoOnlyStreams.filter { it.isUrl && it.height <= 480 }.maxByOrNull { it.height }
          val au = info.audioStreams.filter { it.isUrl }.firstOrNull()
          val tests = listOf("muxed" to muxed?.content, "video-only(" + vo?.height + "p " + vo?.codec + ")" to vo?.content, "audio(" + au?.codec + ")" to au?.content)
          for ((label, url) in tests) {
            if (url == null) { sb.append("    $label: none\n"); continue }
            val r = dl.client.newCall(okhttp3.Request.Builder().url(url).header("Range", "bytes=0-1048575").build()).execute()
            val n = r.body?.bytes()?.size ?: 0
            sb.append("    $label fetch 1MB: HTTP ${r.code}, $n bytes\n")
          }
        } catch (e: Exception) { sb.append("(c) ${item.url} FAILED ${e.javaClass.simpleName}: ${e.message?.take(120)}\n") }
      }
    } catch (e: Throwable) { sb.append("FATAL ${e.javaClass.simpleName}: ${e.message}\n") }
    sb.append("DONE\n")
    return sb.toString()
  }
}
