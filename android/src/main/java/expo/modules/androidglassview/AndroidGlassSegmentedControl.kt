package expo.modules.androidglassview

import android.content.Context
import expo.modules.kotlin.AppContext
import kotlin.math.roundToInt

/**
 * A glass segmented control: the tab bar's mechanics (tap a segment, drag the thumb, scrub across)
 * at control size, with iOS 26's thumb instead of the droplet: an opaque capsule (white, dark grey
 * in the dark look) with a soft shadow under the selected segment, which turns into a glass lens
 * while pressed. The segments are drawn over the thumb, in their own colours (`accentColor` tints
 * the selected one).
 */
class AndroidGlassSegmentedControl(context: Context, appContext: AppContext) :
  AndroidGlassTabs(context, appContext) {

  override val paddingDp: Float get() = 2f
  override val pressedScale: Float get() = 1.25f
  override val barSwellDp: Float get() = 6f
  override val dropletShadow: Boolean get() = true
  override val selectionTint: Int? get() = accentColor
  override val contentOverDroplet: Boolean get() = true

  override fun dropletFill(progress: Float): Int {
    val base = effectiveTheme.segmentThumb
    val alpha = ((base ushr 24) * (1f - progress)).roundToInt().coerceIn(0, 255)
    return (alpha shl 24) or (base and 0xFFFFFF)
  }
}
