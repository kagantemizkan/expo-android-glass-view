package expo.modules.androidglassview

import android.graphics.Canvas
import android.graphics.ColorFilter
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.drawable.Drawable

/**
 * A solid fill in the glass's shape: the surface that stands in for the glass where there is no
 * backdrop (and the lab's plain tint). [path] is the owner's shape path, in view coordinates, read
 * on every draw so it follows resizes and corner changes.
 */
internal class GlassShapeDrawable(color: Int, private val path: () -> Path) : Drawable() {

  private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }

  var color: Int
    get() = paint.color
    set(value) {
      if (paint.color == value) return
      paint.color = value
      invalidateSelf()
    }

  override fun draw(canvas: Canvas) {
    canvas.drawPath(path(), paint)
  }

  override fun setAlpha(alpha: Int) {
    paint.alpha = alpha
    invalidateSelf()
  }

  override fun setColorFilter(colorFilter: ColorFilter?) {
    paint.colorFilter = colorFilter
    invalidateSelf()
  }

  @Deprecated("Deprecated in Java")
  override fun getOpacity(): Int = PixelFormat.TRANSLUCENT
}
