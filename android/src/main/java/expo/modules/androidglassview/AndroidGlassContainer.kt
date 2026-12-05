package expo.modules.androidglassview

import android.content.Context
import android.graphics.RectF
import android.util.Log
import android.view.View
import android.view.ViewTreeObserver
import expo.modules.kotlin.AppContext

/**
 * iOS's GlassEffectContainer: the glass views inside it are drawn as one glass, and where two come
 * closer than [spacing] they melt together like liquid.
 *
 * The container is the glass: it puts one effect over its whole bounds, the merged shader
 * ([LiquidGlassShader.MERGED_SOURCE]) with its members' shapes, transparent outside them. Its
 * members (plain `AndroidGlassView`s inside it, at any depth) stop drawing a glass of their own and
 * only report where they are; their content stays theirs. A member's position is read on every
 * frame, its transform included, so moving, swelling (pressed `interactive` glass) or animated
 * members reshape the glass as they go. The look (style, tint, theme, blur, backdrop source) is the
 * container's.
 *
 * Up to [LiquidGlassShader.MAX_SHAPES] members; each uses its largest corner on all four.
 */
class AndroidGlassContainer(context: Context, appContext: AppContext) : AndroidGlassView(context, appContext) {

  /** dp: members closer than this melt together. */
  var spacing: Float = 0f
    set(value) {
      field = value
      redrawGlass()
    }

  private val members = ArrayList<AndroidGlassView>()
  private val rects = FloatArray(4 * LiquidGlassShader.MAX_SHAPES)
  private val corners = FloatArray(4 * LiquidGlassShader.MAX_SHAPES)
  private var count = 0
  private val nextRects = FloatArray(rects.size)
  private val nextCorners = FloatArray(corners.size)
  private val rect = RectF()
  private var warnedTooMany = false

  private val density = resources.displayMetrics.density

  /** Whether this container draws its members' glass: it has a backdrop (not flat). */
  internal val drawsGlass: Boolean
    get() = mode == BackdropMode.PLATFORM || mode == BackdropMode.CAPTURE

  private var lastDrawsGlass: Boolean? = null

  private val preDraw = ViewTreeObserver.OnPreDrawListener {
    // The backdrop appeared or went away: the members switch between drawing themselves (with
    // their fallback) and being shapes of this glass.
    val draws = drawsGlass
    if (draws != lastDrawsGlass) {
      lastDrawsGlass = draws
      members.toList().forEach { it.commit() }
    }
    updateGeometry(force = false)
    true
  }

  internal fun addMember(member: AndroidGlassView) {
    if (member !in members) members.add(member)
    updateGeometry(force = true)
  }

  internal fun removeMember(member: AndroidGlassView) {
    members.remove(member)
    updateGeometry(force = true)
  }

  /** A member's shape changed (corner radius, size): re-read the geometry now. */
  internal fun memberChanged() = updateGeometry(force = true)

  /** The member's box in this view, through every transform on the way (a pressed glass swells). */
  private fun memberRect(member: View, out: RectF): Boolean {
    out.set(0f, 0f, member.width.toFloat(), member.height.toFloat())
    var view = member
    while (view !== this) {
      if (!view.matrix.isIdentity) view.matrix.mapRect(out)
      out.offset(view.left.toFloat(), view.top.toFloat())
      val parent = view.parent as? View ?: return false
      out.offset(-parent.scrollX.toFloat(), -parent.scrollY.toFloat())
      view = parent
    }
    return true
  }

  private fun updateGeometry(force: Boolean) {
    nextRects.fill(0f)
    nextCorners.fill(0f)
    var n = 0
    for (member in members) {
      if (member.visibility != VISIBLE || member.width == 0 || member.height == 0) continue
      if (n == LiquidGlassShader.MAX_SHAPES) {
        if (!warnedTooMany) Log.w(TAG, "more than ${LiquidGlassShader.MAX_SHAPES} glass views in a container: the rest are not drawn")
        warnedTooMany = true
        break
      }
      if (!memberRect(member, rect)) continue
      val (extent, power) = member.memberCorner()
      // The member's corner was built at its layout size; a scaled member keeps it in proportion.
      val scale = if (member.height > 0) rect.height() / member.height else 1f
      nextRects[n * 4] = rect.centerX()
      nextRects[n * 4 + 1] = rect.centerY()
      nextRects[n * 4 + 2] = rect.width() / 2f
      nextRects[n * 4 + 3] = rect.height() / 2f
      nextCorners[n * 4] = extent * scale
      nextCorners[n * 4 + 1] = power
      n++
    }
    if (!force && n == count && nextRects.contentEquals(rects) && nextCorners.contentEquals(corners)) return
    nextRects.copyInto(rects)
    nextCorners.copyInto(corners)
    count = n
    redrawGlass()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    viewTreeObserver.addOnPreDrawListener(preDraw)
  }

  override fun onDetachedFromWindow() {
    viewTreeObserver.removeOnPreDrawListener(preDraw)
    super.onDetachedFromWindow()
  }

  // The container is always liquid glass (its shapes come from the shader).
  override val effect: String
    get() = labEffect ?: if (super.effect.endsWith("blur")) "liquid-blur" else "liquid"

  // The shapes, not the container's box, are the glass: no elevation shadow, fill or clip of the
  // box (a clip would cut the necks). The shader draws the shadow under the merged shapes.
  override fun castsShadow(): Boolean = false

  override fun clipsToShape(): Boolean = false

  override val drawsFallback: Boolean get() = false

  // The style follows the members' size (iOS frosts taller glass more), not the container's.
  override val heightDp: Float
    get() = (members.maxOfOrNull { it.height } ?: 0) / density

  override val highlightProgress: Float
    get() = members.maxOfOrNull { it.memberHighlight } ?: 0f

  /** The most pressed member's finger, in this view. */
  private fun pressedMember() = members.maxByOrNull { it.memberHighlight }

  override val highlightX: Float
    get() = pressedMember()?.let { m -> if (memberRect(m, rect)) rect.left + m.memberHighlightX * rect.width() / m.width.coerceAtLeast(1) else 0f } ?: 0f

  override val highlightY: Float
    get() = pressedMember()?.let { m -> if (memberRect(m, rect)) rect.top + m.memberHighlightY * rect.height() / m.height.coerceAtLeast(1) else 0f } ?: 0f

  override fun decorate(params: EffectParams): EffectParams = params.copy(
    merged = MergedShapes(rects.copyOf(), corners.copyOf()),
    blendOverBackdrop = mode == BackdropMode.PLATFORM,
    uniforms = params.uniforms + mapOf(
      "masked" to 1f,
      "shapeCount" to count.toFloat(),
      "spacing" to spacing * density,
      // iOS 26 regular glass, measured on a plain background: 13%, sigma 16.5pt, 8pt down. Clear
      // glass casts none. The shadow stays inside this view: leave room around the members.
      "shadowOpacity" to if (glassEffectStyle == GlassEffectStyle.CLEAR) 0f else SHADOW_OPACITY,
      "shadowRadius" to SHADOW_SIGMA * density,
      "shadowOffset" to SHADOW_OFFSET * density,
    ),
  )

  private companion object {
    const val TAG = "GlassContainer"
    const val SHADOW_OPACITY = 0.13f
    const val SHADOW_SIGMA = 16.5f
    const val SHADOW_OFFSET = 8f
  }
}
