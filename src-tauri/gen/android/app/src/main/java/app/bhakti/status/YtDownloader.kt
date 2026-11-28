package app.bhakti.status

import okhttp3.OkHttpClient
import okhttp3.RequestBody.Companion.toRequestBody
import org.schabi.newpipe.extractor.downloader.Downloader
import org.schabi.newpipe.extractor.downloader.Request
import org.schabi.newpipe.extractor.downloader.Response
import org.schabi.newpipe.extractor.exceptions.ReCaptchaException
import java.util.concurrent.TimeUnit

/** HTTP layer for NewPipeExtractor (OkHttp). Also used to download the media itself. */
class YtDownloader : Downloader() {
  val client: OkHttpClient = OkHttpClient.Builder()
    .connectTimeout(20, TimeUnit.SECONDS)
    .readTimeout(30, TimeUnit.SECONDS)
    .build()

  override fun execute(request: Request): Response {
    val method = request.httpMethod()
    val data = request.dataToSend()
    val body = when {
      data != null -> data.toRequestBody(null)
      method == "POST" -> ByteArray(0).toRequestBody(null)
      else -> null
    }
    val b = okhttp3.Request.Builder().url(request.url()).method(method, body)
    request.headers().forEach { (k, vs) -> b.removeHeader(k); vs.forEach { b.addHeader(k, it) } }
    val resp = client.newCall(b.build()).execute()
    if (resp.code == 429) { resp.close(); throw ReCaptchaException("reCaptcha Challenge requested", request.url()) }
    val text = resp.body?.string()
    return Response(resp.code, resp.message, resp.headers.toMultimap(), text, resp.request.url.toString())
  }
}
