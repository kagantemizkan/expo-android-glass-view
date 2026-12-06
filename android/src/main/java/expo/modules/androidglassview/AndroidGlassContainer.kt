package expo.modules.androidglassview

import android.content.Context
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Matrix
import android.graphics.RectF
import android.graphics.RenderEffect
import android.graphics.Shader
import android.os.Build
import android.util.Log
import android.view.View
import android.view.ViewTreeObserver
import expo.modules.kotlin.AppContext
import kotlin.math.hypot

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
 *
 * Members with a `glassEffectId` morph like iOS's `glassEffectID`: one added later grows out of
 * its nearest neighbour, one removed melts into its nearest neighbour, and one whose layout
 * position changes flows to the new place. While they morph they swell a little and their content
 * blurs, as on iOS ([Morph]).
 */
class AndroidGlassContainer(context: Context, appContext: AppContext) : AndroidGlassView(context, appContext) {

  /** dp: members closer than this melt together. */
  var spacing: Float = 0f
    set(value) {
      field = value
      redrawGlass()
    }

  init {
    // Members draw past their layout boxes while they morph (and pressed glass swells past them).
    clipChildren = false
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

  // --- Morphing (glassEffectId) ---

  /**
   * One morph: the shape (and the member's content) is moved by an offset and scaled, both going
   * from [from] to [to] as [progress] springs from 0 to 1, swelling in the middle. A ghost is a
   * removed member, kept on screen by its old parent's view transition, melting into its
   * neighbour.
   */
  private class Morph(
    val member: AndroidGlassView,
    val kind: Kind,
    var fromDx: Float,
    var fromDy: Float,
    var fromScale: Float,
    var toDx: Float = 0f,
    var toDy: Float = 0f,
    var toScale: Float = 1f,
  ) {
    enum class Kind { APPEAR, MOVE, GHOST }
    val progress = Spring(dampingRatio = MORPH_DAMPING, stiffness = MORPH_STIFFNESS, threshold = 0.001f)
      .apply { snapTo(0f); target = 1f }
    // A ghost's last box, in this view.
    var cx = 0f
    var cy = 0f
    var hw = 0f
    var hh = 0f
    var extent = 0f
    var power = 2f
    /** A ghost melts into this member, wherever it is drawn now. */
    var into: AndroidGlassView? = null
    /** Parents whose clipping the morph turned off, and what it was. */
    val unclipped = ArrayList<Pair<android.view.ViewGroup, Boolean>>()

    val p: Float get() = progress.value
    /** 0 at both ends, 1 in the middle: the swell and the content blur. */
    val bump: Float get() = (4f * p * (1f - p)).coerceIn(0f, 1f)
    val dx: Float get() = fromDx + (toDx - fromDx) * p
    val dy: Float get() = fromDy + (toDy - fromDy) * p
    val scale: Float get() = (fromScale + (toScale - fromScale) * p) * (1f + MORPH_SWELL * bump)
  }

  private val morphs = ArrayList<Morph>()
  /** Members added after the container first drew, waiting for a size to grow from a neighbour. */
  private val pendingAppear = ArrayList<AndroidGlassView>()
  /** The last layout box (transforms left out) of each member with an id, to see it move. */
  private val layoutBoxes = HashMap<AndroidGlassView, RectF>()
  /** The last drawn box of each member, for its ghost when it leaves. */
  private val lastBoxes = HashMap<AndroidGlassView, RectF>()
  private var settled = false
  private val morphMatrix = Matrix()

  private val morphLoop = FrameLoop { seconds ->
    for (morph in morphs) {
      morph.progress.step(seconds)
      val into = morph.into ?: continue
      drawnCenter(into)?.let { (x, y, _) ->
        morph.toDx = x - morph.cx
        morph.toDy = y - morph.cy
      }
    }
    val done = morphs.filter { it.progress.isAtRest }
    for (morph in done) endMorph(morph)
    morphs.removeAll(done)
    updateGeometry(force = true)
    invalidate()
    morphs.isNotEmpty()
  }

  private fun morphOf(member: AndroidGlassView) = morphs.firstOrNull { it.member === member }

  private fun startMorph(morph: Morph) {
    // The member's content is drawn away from its layout box while it morphs: the parents between
    // it and this view must not clip it (a row that shrank when a neighbour left would).
    var parent: Any? = morph.member.parent ?: morph.member.morphParent
    while (parent is android.view.ViewGroup && parent !== this) {
      morph.unclipped.add(parent to parent.clipChildren)
      parent.clipChildren = false
      parent = parent.parent
    }
    morphs.add(morph)
    morphLoop.start()
  }

  /** Where [member] is drawn now (its box moved and scaled by its morph), or null. */
  private fun drawnCenter(member: AndroidGlassView): Triple<Float, Float, Float>? {
    val box = lastBoxes[member] ?: return null
    val morph = morphOf(member)
    return Triple(box.centerX() + (morph?.dx ?: 0f), box.centerY() + (morph?.dy ?: 0f), box.height() * (morph?.scale ?: 1f))
  }

  private fun endMorph(morph: Morph) {
    for ((parent, clip) in morph.unclipped) parent.clipChildren = clip
    morph.unclipped.clear()
    val member = morph.member
    member.animationMatrix = null
    if (morph.kind == Morph.Kind.GHOST) {
      // Melted: now let the old parent detach it.
      member.finishLeaving()
    } else {
      member.commit()
    }
  }

  /** The member's centre and half size in this view (transforms left out), or null. */
  private fun layoutBox(member: View, out: RectF): Boolean {
    var x = 0f
    var y = 0f
    var view = member
    while (view !== this) {
      x += view.left
      y += view.top
      val parent = view.parent as? View ?: return false
      x -= parent.scrollX
      y -= parent.scrollY
      view = parent
    }
    out.set(x, y, x + member.width, y + member.height)
    return true
  }

  /** The visible member (other than [except]) whose box centre is nearest to ([x], [y]). */
  private fun nearest(x: Float, y: Float, except: AndroidGlassView?): RectF? {
    var best: RectF? = null
    var bestDistance = Float.MAX_VALUE
    for (member in members) {
      if (member === except || member.visibility != VISIBLE || member.width == 0) continue
      val box = lastBoxes[member] ?: continue
      val d = hypot(box.centerX() - x, box.centerY() - y)
      if (d < bestDistance) {
        bestDistance = d
        best = box
      }
    }
    return best
  }

  /** New members with an id start inside their nearest neighbour; members that moved flow there. */
  private fun startMorphs() {
    val box = RectF()
    if (pendingAppear.isNotEmpty()) {
      val ready = pendingAppear.filter { it.width > 0 && it.height > 0 }
      for (member in ready) {
        pendingAppear.remove(member)
        if (!layoutBox(member, box)) continue
        layoutBoxes[member] = RectF(box)
        val from = nearest(box.centerX(), box.centerY(), member) ?: continue
        startMorph(
          Morph(
            member,
            Morph.Kind.APPEAR,
            fromDx = from.centerX() - box.centerX(),
            fromDy = from.centerY() - box.centerY(),
            // It grows out of a point inside the neighbour, as on iOS.
            fromScale = VANISH,
          )
        )
      }
    }
    for (member in members) {
      if (member.glassEffectId == null || member.width == 0 || member in pendingAppear) continue
      if (member.isLeaving) continue
      if (!layoutBox(member, box)) continue
      val old = layoutBoxes[member]
      layoutBoxes[member] = RectF(box)
      if (old == null || !settled) continue
      val dx = old.centerX() - box.centerX()
      val dy = old.centerY() - box.centerY()
      if (hypot(dx, dy) < 0.5f) continue
      val running = morphOf(member)
      if (running != null) {
        // Keep the shape where it is now and flow on from there.
        running.fromDx = running.dx + dx
        running.fromDy = running.dy + dy
        running.fromScale = running.scale
        running.toDx = 0f
        running.toDy = 0f
        running.progress.snapTo(0f)
        running.progress.target = 1f
      } else {
        startMorph(Morph(member, Morph.Kind.MOVE, fromDx = dx, fromDy = dy, fromScale = 1f))
      }
    }
  }

  /** The member's content follows its morph: moved, scaled, blurred and (appearing) faded in. */
  private fun applyMorphToContent(member: AndroidGlassView, morph: Morph?) {
    if (morph == null) return
    morphMatrix.reset()
    morphMatrix.postScale(morph.scale, morph.scale, member.width / 2f, member.height / 2f)
    morphMatrix.postTranslate(morph.dx, morph.dy)
    member.animationMatrix = morphMatrix
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val alpha = if (morph.kind == Morph.Kind.APPEAR) smoothstep(0.15f, 0.6f, morph.p) else 1f
      member.setRenderEffect(contentEffect(morph.bump, alpha))
    }
  }

  private fun contentEffect(bump: Float, alpha: Float): RenderEffect? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return null
    val radius = MORPH_BLUR * density * bump
    val blur = if (radius > 0.3f) RenderEffect.createBlurEffect(radius, radius, Shader.TileMode.DECAL) else null
    if (alpha >= 0.999f) return blur
    val fade = RenderEffect.createColorFilterEffect(
      ColorMatrixColorFilter(ColorMatrix().apply { setScale(1f, 1f, 1f, alpha.coerceIn(0f, 1f)) })
    )
    return if (blur == null) fade else RenderEffect.createChainEffect(fade, blur)
  }

  /** Members removed by React but kept on screen by their parent's transition: melt them. */
  private fun startGhosts() {
    // A copy: finishLeaving() detaches the member, which removes it from [members].
    for (member in members.toList()) {
      if (!member.isLeaving) continue
      if (morphOf(member)?.kind == Morph.Kind.GHOST) continue
      morphOf(member)?.let { morphs.remove(it) }
      val box = lastBoxes[member]
      val intoBox = box?.let { nearest(it.centerX(), it.centerY(), member) }
      if (!settled || !drawsGlass || box == null || intoBox == null) {
        // Nothing to melt into: leave at once.
        member.finishLeaving()
        continue
      }
      val morph = Morph(
        member,
        Morph.Kind.GHOST,
        fromDx = 0f,
        fromDy = 0f,
        fromScale = 1f,
        toDx = intoBox.centerX() - box.centerX(),
        toDy = intoBox.centerY() - box.centerY(),
        // It melts to a point inside the neighbour, so it is gone without a jump.
        toScale = VANISH,
      )
      morph.into = members.firstOrNull { lastBoxes[it] === intoBox }
      val (extent, power) = member.memberCorner()
      morph.cx = box.centerX()
      morph.cy = box.centerY()
      morph.hw = box.width() / 2f
      morph.hh = box.height() / 2f
      morph.extent = extent * box.height() / member.height.coerceAtLeast(1)
      morph.power = power
      startMorph(morph)
    }
  }

  /** A ghost's content: moved from where its old parent draws it now to where its shape is. */
  private fun applyGhostToContent(member: AndroidGlassView, morph: Morph) {
    val parent = member.morphParent ?: return
    if (!layoutBox(parent, rect)) return
    val baseX = rect.left + member.left + member.width / 2f
    val baseY = rect.top + member.top + member.height / 2f
    morphMatrix.reset()
    morphMatrix.postScale(morph.scale, morph.scale, member.width / 2f, member.height / 2f)
    morphMatrix.postTranslate(morph.cx + morph.dx - baseX, morph.cy + morph.dy - baseY)
    member.animationMatrix = morphMatrix
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      member.setRenderEffect(contentEffect(morph.bump, 1f - smoothstep(0.05f, 0.45f, morph.p)))
    }
  }

  private fun smoothstep(a: Float, b: Float, x: Float): Float {
    val t = ((x - a) / (b - a)).coerceIn(0f, 1f)
    return t * t * (3f - 2f * t)
  }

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
    if (settled && member.glassEffectId != null) pendingAppear.add(member)
    updateGeometry(force = true)
  }

  internal fun removeMember(member: AndroidGlassView) {
    members.remove(member)
    pendingAppear.remove(member)
    layoutBoxes.remove(member)
    lastBoxes.remove(member)
    morphs.filter { it.member === member }.forEach { morph ->
      for ((parent, clip) in morph.unclipped) parent.clipChildren = clip
      morphs.remove(morph)
    }
    member.animationMatrix = null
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
    startGhosts()
    startMorphs()
    nextRects.fill(0f)
    nextCorners.fill(0f)
    var n = 0
    for (member in members) {
      if (member.visibility != VISIBLE || member.width == 0 || member.height == 0) continue
      if (morphOf(member)?.kind == Morph.Kind.GHOST) continue
      if (n == LiquidGlassShader.MAX_SHAPES) {
        if (!warnedTooMany) Log.w(TAG, "more than ${LiquidGlassShader.MAX_SHAPES} glass views in a container: the rest are not drawn")
        warnedTooMany = true
        break
      }
      if (!memberRect(member, rect)) continue
      lastBoxes.getOrPut(member) { RectF() }.set(rect)
      // A member still waiting to grow out of a neighbour is not drawn yet.
      if (member in pendingAppear) continue
      val morph = morphOf(member)
      applyMorphToContent(member, morph)
      val morphScale = morph?.scale ?: 1f
      val (extent, power) = member.memberCorner()
      // The member's corner was built at its layout size; a scaled member keeps it in proportion.
      val scale = (if (member.height > 0) rect.height() / member.height else 1f) * morphScale
      nextRects[n * 4] = rect.centerX() + (morph?.dx ?: 0f)
      nextRects[n * 4 + 1] = rect.centerY() + (morph?.dy ?: 0f)
      nextRects[n * 4 + 2] = rect.width() / 2f * morphScale
      nextRects[n * 4 + 3] = rect.height() / 2f * morphScale
      nextCorners[n * 4] = extent * scale
      nextCorners[n * 4 + 1] = power
      n++
    }
    for (morph in morphs) {
      if (morph.kind != Morph.Kind.GHOST || n == LiquidGlassShader.MAX_SHAPES) continue
      applyGhostToContent(morph.member, morph)
      nextRects[n * 4] = morph.cx + morph.dx
      nextRects[n * 4 + 1] = morph.cy + morph.dy
      nextRects[n * 4 + 2] = morph.hw * morph.scale
      nextRects[n * 4 + 3] = morph.hh * morph.scale
      nextCorners[n * 4] = morph.extent * morph.scale
      nextCorners[n * 4 + 1] = morph.power
      n++
    }
    if (n > 0) settled = true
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
    morphLoop.stop()
    morphs.toList().forEach { endMorph(it) }
    morphs.clear()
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
    // Measured on iOS 26 (a glassEffectID split and merge, 60 fps): ~0.45 s, the shapes swell
    // ~12% halfway, the content blurs ~6pt.
    const val MORPH_STIFFNESS = 150f
    const val MORPH_DAMPING = 0.8f
    const val MORPH_SWELL = 0.12f
    /** The scale a shape grows from or melts to: a point (not 0, the shader divides by it). */
    const val VANISH = 0.02f
    const val MORPH_BLUR = 6f
  }
}
