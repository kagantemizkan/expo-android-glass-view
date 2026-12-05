package expo.modules.androidglassview

import android.graphics.Path
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin

/** How a corner bends: iOS's continuous (squircle) curve, or a circular arc. */
enum class CornerCurve {
  CONTINUOUS,
  CIRCULAR;

  companion object {
    fun of(name: String?) = if (name == "circular") CIRCULAR else CONTINUOUS
  }
}

/**
 * The glass's outline: four corners, clockwise from the top-left, each a superellipse quarter
 * |u|ⁿ + |v|ⁿ = eⁿ around a centre [extent] px in from both edges. A circular corner is n = 2 with
 * the extent equal to the radius.
 *
 * A continuous corner of radius r follows iOS's (`.continuous`, CALayer `cornerCurve`): the curve
 * starts 1.5287 r from the corner and meets the circle of radius r at 45°. Apple's curve is a
 * chain of cubic Béziers; n = 3.34 at that extent stays within 0.7% of r of it (half a pixel on a
 * 24dp corner at 3x). Where there is not room for the longer curve (the corner is close to half
 * the short side, e.g. a capsule), it eases back to a circle, as iOS does: a capsule stays a
 * capsule.
 *
 * The glass shader draws the same superellipses ([LiquidGlassShader]), and [path] traces them for
 * the outline, clip and fallback surface, so the edge of the glass and its clip agree.
 */
internal class GlassShape private constructor(
  /** px from each edge to the corner's centre (tl, tr, br, bl). */
  val extent: FloatArray,
  /** The superellipse exponent of each corner (2 = circular). */
  val power: FloatArray,
) {

  val isRect: Boolean get() = extent.all { it <= 0f }

  /** Traces the shape of a [width] × [height] box at ([left], [top]) into [out] (replacing it). */
  fun path(out: Path, left: Float, top: Float, width: Float, height: Float) {
    out.reset()
    val right = left + width
    val bottom = top + height
    val (tl, tr, br, bl) = extent.toList()
    out.moveTo(left + tl, top)
    out.lineTo(right - tr, top)
    corner(out, right - tr, top + tr, tr, power[1], 1f, -1f, fromVertical = true)
    out.lineTo(right, bottom - br)
    corner(out, right - br, bottom - br, br, power[2], 1f, 1f, fromVertical = false)
    out.lineTo(left + bl, bottom)
    corner(out, left + bl, bottom - bl, bl, power[3], -1f, 1f, fromVertical = true)
    out.lineTo(left, top + tl)
    corner(out, left + tl, top + tl, tl, power[0], -1f, -1f, fromVertical = false)
    out.close()
  }

  /**
   * One quarter around ([cx], [cy]), towards the corner at ([sx], [sy]) from the centre. It starts
   * on the vertical tangent (θ = 90°: straight above or below the centre) when [fromVertical],
   * else on the horizontal one, so the path runs clockwise.
   */
  private fun corner(
    out: Path, cx: Float, cy: Float, e: Float, n: Float, sx: Float, sy: Float, fromVertical: Boolean,
  ) {
    if (e <= 0f) return
    val k = 2f / n
    for (i in 1..CORNER_STEPS) {
      val t = i.toFloat() / CORNER_STEPS
      val theta = (if (fromVertical) 1f - t else t) * HALF_PI
      val u = e * cos(theta).coerceAtLeast(0f).pow(k)
      val v = e * sin(theta).coerceAtLeast(0f).pow(k)
      out.lineTo(cx + sx * u, cy + sy * v)
    }
  }

  companion object {
    /** Where Apple's continuous curve starts, in corner radii from the corner. */
    const val CONTINUOUS_EXTENT = 1.52866483f
    /** The exponent that best fits Apple's curve at that extent. */
    const val CONTINUOUS_POWER = 3.34f
    private const val CORNER_STEPS = 20
    private const val HALF_PI = (Math.PI / 2).toFloat()

    /**
     * The shape of a [width] × [height] box (px) with corner [radii] in px (tl, tr, br, bl). Each
     * corner is at most half the short side, so the corners never overlap (and the shader can
     * pick a corner by quadrant).
     */
    fun of(width: Float, height: Float, radii: FloatArray, curve: CornerCurve): GlassShape {
      val half = (min(width, height) / 2f).coerceAtLeast(0f)
      val extent = FloatArray(4)
      val power = FloatArray(4)
      for (i in 0 until 4) {
        val r = radii[i].coerceIn(0f, half)
        // How much of Apple's longer curve fits: all of it up to half / 1.5287, none at half.
        val smoothing = if (curve == CornerCurve.CONTINUOUS && r > 0f) {
          ((half - r) / ((CONTINUOUS_EXTENT - 1f) * r)).coerceIn(0f, 1f)
        } else {
          0f
        }
        extent[i] = r * (1f + (CONTINUOUS_EXTENT - 1f) * smoothing)
        power[i] = 2f + (CONTINUOUS_POWER - 2f) * smoothing
      }
      return GlassShape(extent, power)
    }

    /** A capsule-or-rounded-rect of one circular radius (the thumbs and droplet). */
    fun circular(width: Float, height: Float, radius: Float) =
      of(width, height, floatArrayOf(radius, radius, radius, radius), CornerCurve.CIRCULAR)
  }
}
