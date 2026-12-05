package expo.modules.androidglassview

import android.graphics.Canvas
import android.graphics.HardwareRenderer
import android.graphics.PixelFormat
import android.graphics.PorterDuff
import android.graphics.RenderNode
import android.hardware.HardwareBuffer
import android.media.ImageReader
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.annotation.RequiresApi

/**
 * Measures how bright the content behind a glass is, for `theme="auto"`.
 *
 * The caller draws what lies behind its glass (the named [GlassBackdropSource], by reference) into
 * a [SIZE] × [SIZE] node; an offscreen [HardwareRenderer] renders it into an [ImageReader], and
 * the average luma of the pixels comes back on the main thread. Nothing is drawn on screen, and
 * the glass itself is not in the picture (so its own tint can't feed back into the decision).
 *
 * One renderer serves every glass: requests wait in a queue and one renders at a time.
 */
@RequiresApi(Build.VERSION_CODES.Q)
internal object BackdropLuminance {

  private const val TAG = "GlassLuminance"
  /** px per side: enough for an average, small enough to read back in no time. */
  const val SIZE = 16

  private class Request(val draw: (Canvas) -> Boolean, val onResult: (Float?) -> Unit)

  private val queue = ArrayDeque<Request>()
  private var inFlight: Request? = null
  private val main = Handler(Looper.getMainLooper())

  private val reader: ImageReader by lazy {
    ImageReader.newInstance(
      SIZE, SIZE, PixelFormat.RGBA_8888, 2,
      HardwareBuffer.USAGE_GPU_COLOR_OUTPUT or HardwareBuffer.USAGE_CPU_READ_OFTEN,
    ).apply { setOnImageAvailableListener({ onImage() }, main) }
  }
  private val root = RenderNode("GlassLuminance")
  private val renderer: HardwareRenderer by lazy {
    HardwareRenderer().apply {
      setSurface(reader.surface)
      setContentRoot(root)
      isOpaque = false
      // No shadows: only the content's colours matter.
      setLightSourceAlpha(0f, 0f)
    }
  }

  /**
   * Queues a measurement. [draw] records the backdrop into a canvas already scaled to the glass's
   * size (it returns false when there is nothing to draw); [onResult] gets the luma (0..1), or
   * null when there was nothing or almost everything was transparent. Main thread only.
   */
  fun measure(draw: (Canvas) -> Boolean, onResult: (Float?) -> Unit) {
    queue.addLast(Request(draw, onResult))
    next()
  }

  /** Drops the requests of a glass that goes away (by its result callback). */
  fun cancel(onResult: (Float?) -> Unit) {
    queue.removeAll { it.onResult === onResult }
  }

  private fun next() {
    if (inFlight != null) return
    val request = queue.removeFirstOrNull() ?: return
    root.setPosition(0, 0, SIZE, SIZE)
    val canvas = root.beginRecording()
    val drawn = try {
      canvas.drawColor(0, PorterDuff.Mode.CLEAR)
      request.draw(canvas)
    } catch (t: Throwable) {
      Log.w(TAG, "draw failed", t)
      false
    } finally {
      root.endRecording()
    }
    if (!drawn) {
      request.onResult(null)
      next()
      return
    }
    inFlight = request
    // A frame that never arrives (nothing new to draw) must not stall the queue.
    main.postDelayed(timeout, TIMEOUT_MS)
    try {
      renderer.createRenderRequest().syncAndDraw()
    } catch (t: Throwable) {
      Log.w(TAG, "render failed", t)
      main.removeCallbacks(timeout)
      inFlight = null
      request.onResult(null)
      next()
    }
  }

  private const val TIMEOUT_MS = 500L

  private val timeout = Runnable {
    val request = inFlight ?: return@Runnable
    inFlight = null
    request.onResult(null)
    next()
  }

  private fun onImage() {
    main.removeCallbacks(timeout)
    val image = try {
      reader.acquireLatestImage()
    } catch (t: Throwable) {
      Log.w(TAG, "read failed", t)
      null
    }
    val luma = image?.use { img ->
      val plane = img.planes[0]
      val buffer = plane.buffer
      var r = 0.0
      var g = 0.0
      var b = 0.0
      var a = 0.0
      for (y in 0 until SIZE) {
        for (x in 0 until SIZE) {
          val i = y * plane.rowStride + x * plane.pixelStride
          // Premultiplied RGBA: summing the channels and the alpha gives the alpha-weighted mean.
          r += (buffer.get(i).toInt() and 0xFF)
          g += (buffer.get(i + 1).toInt() and 0xFF)
          b += (buffer.get(i + 2).toInt() and 0xFF)
          a += (buffer.get(i + 3).toInt() and 0xFF)
        }
      }
      // Mostly transparent: there is no content to judge.
      if (a < SIZE * SIZE * 255 * 0.25) null else ((0.2126 * r + 0.7152 * g + 0.0722 * b) / a).toFloat()
    }
    val request = inFlight
    inFlight = null
    request?.onResult?.invoke(luma)
    next()
  }
}
