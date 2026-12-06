import type * as React from 'react';
import type { ColorValue, ViewProps } from 'react-native';

/** Default colours of the glass components. Default `light`, independent of the system theme. */
export type GlassTheme = 'light' | 'dark';

/** The look a glass shows right now; see `useGlassAppearance`. */
export type GlassAppearance = 'light' | 'dark';

/**
 * The theme of a glass view:
 * - `light` / `dark`: fixed.
 * - `system`: follows the app's colour scheme (`useColorScheme`).
 * - `auto`: like iOS, follows what is behind the glass: dark over dark content, light over light
 *   content. Android measures the `backdropSource` (on every Android version, including 37.2+
 *   where the glass itself does not need it); without one, and on iOS and web, it is `system`.
 */
export type GlassViewTheme = GlassTheme | 'system' | 'auto';

/**
 * Glass presets matching iOS 26 Liquid Glass (and expo-glass-effect's `glassEffectStyle`):
 * - `regular`: frosted, a surface tint that adapts to what is behind, a soft shadow.
 * - `clear`: lightly blurred, almost no tint; the backdrop stays visible.
 * - `prominent`: iOS's `.glassProminent`, for the main action: the glass filled with
 *   `tintColor` (the theme's accent blue by default), the backdrop faint behind it. Put white
 *   content on it.
 */
export type GlassEffectStyle = 'regular' | 'clear' | 'prominent';

/**
 * How corners bend:
 * - `continuous`: iOS's smooth corner (`.continuous`, CALayer `cornerCurve`): the curve starts
 *   further from the corner and eases into the edge, without the visible join of a circular arc.
 * - `circular`: a circular arc, like `borderRadius`.
 */
export type CornerCurve = 'continuous' | 'circular';

/** Radii of single corners in dp; a corner left out is square. Physical corners: not flipped in RTL. */
export type CornerRadii = {
  topLeft?: number;
  topRight?: number;
  bottomRight?: number;
  bottomLeft?: number;
};

export type AndroidGlassViewProps = ViewProps & {
  /**
   * Corner radius in dp, or one per corner. Use a large value (e.g. 999) for a capsule. Each
   * corner is at most half the shorter side.
   */
  cornerRadius?: number | CornerRadii;
  /**
   * Default `continuous`, like iOS. Where a corner is close to half the shorter side (a capsule),
   * it eases back to a circular arc, so a capsule stays a capsule.
   */
  cornerCurve?: CornerCurve;
  /** Default `regular`. */
  glassEffectStyle?: GlassEffectStyle;
  /** Blur under the glass, in dp. Default from `glassEffectStyle` (regular and prominent 5.2, clear 2.5). */
  blurRadius?: number;
  /**
   * Liquid glass lens: the backdrop bends at the rim, with a colour split, Fresnel and a highlight.
   * Default true; false gives plain blur and tint.
   */
  refraction?: boolean;
  /**
   * Surface colour of the glass; its alpha is how strongly it covers the backdrop. Default from
   * `glassEffectStyle` and `theme` (regular: translucent white, or dark grey in the dark theme).
   * On `prominent` glass it is the fill colour: it covers 85% of the backdrop at full alpha.
   */
  tintColor?: ColorValue;
  /**
   * Shown instead of the glass where there is no backdrop to show: below Android 13, or below
   * Android 17 QPR (SDK 37.2) without a `backdropSource`. Default from `theme`.
   */
  fallbackColor?: ColorValue;
  /** Default `light`. */
  theme?: GlassViewTheme;
  /**
   * Fired when an `auto` glass changes look (Android, once it has measured the backdrop). Its
   * children can read the look with `useGlassAppearance()` instead.
   */
  onAppearanceChange?: (appearance: GlassAppearance) => void;
  /**
   * Name of the `GlassBackdropSource` behind this glass. Needed below SDK 37.2, where the platform
   * does not supply the backdrop; ignored there except by `theme="auto"`, which measures it.
   */
  backdropSource?: string;
  /**
   * Pressable glass: swells, leans and stretches towards the finger, lights up under it, and
   * springs back on release.
   */
  interactive?: boolean;
  /** Fired when a press on an `interactive` glass ends inside it. */
  onPress?: () => void;
  /** How strongly a press lights up an `interactive` glass, 0..1. Default 1. Android only. */
  pressHighlight?: number;
  /**
   * Inside an `AndroidGlassContainer`, like iOS's `glassEffectID`: added later, the glass grows out
   * of its nearest neighbour; removed, it melts into its nearest neighbour; moved by layout, it
   * flows to its new place. Meanwhile it swells a little and its content blurs. Android only.
   */
  glassEffectId?: string;
};

export type AndroidGlassTabsProps = Omit<
  AndroidGlassViewProps,
  'interactive' | 'onPress' | 'children' | 'pressHighlight' | 'glassEffectId'
> & {
  /** The selected tab. Without it, the bar keeps the user's selection. */
  selectedIndex?: number;
  /** Fired when the user taps a tab or drops the droplet on one. */
  onTabSelected?: (index: number) => void;
  /** Colour the selected tab takes under the droplet. Default from `theme`. */
  accentColor?: ColorValue;
  /** One child per tab; tabs get equal widths. */
  children?: React.ReactNode;
  /**
   * A badge per tab, like iOS's `tabBarItem.badgeValue`: a red pill at the top right of the tab's
   * content (the first child's top edge), never tinted by the selection. null or '' for none.
   */
  badges?: (string | number | null | undefined)[];
  /**
   * iOS 26's minimized tab bar: the glass shrinks to a circle at the leading edge holding the
   * selected tab, the others fade out. Drive it with `useGlassTabBarScrollHandler`, or yourself.
   * Tabs can hide their labels while minimized with `useGlassTabState()`.
   */
  minimized?: boolean;
  /** Fired when the minimized circle is tapped: expand the bar here. */
  onMinimizedPress?: () => void;
  /**
   * A separate glass circle at the trailing end, like iOS's search tab. With it, `style` places
   * the row of bar and circle.
   */
  accessory?: React.ReactNode;
  onAccessoryPress?: () => void;
  accessoryAccessibilityLabel?: string;
};

export type AndroidGlassContainerProps = ViewProps &
  Pick<
    AndroidGlassViewProps,
    | 'glassEffectStyle'
    | 'blurRadius'
    | 'tintColor'
    | 'theme'
    | 'onAppearanceChange'
    | 'backdropSource'
  > & {
    /**
     * dp, like iOS's `GlassEffectContainer`: glass views inside start reaching for each other
     * within this and join when the gap between them is under half of it. Default 0 (they only
     * touch).
     */
    spacing?: number;
  };

export type AndroidGlassSegmentedControlProps = Omit<
  AndroidGlassViewProps,
  'interactive' | 'onPress' | 'children' | 'pressHighlight' | 'glassEffectId'
> & {
  /** Segment labels. Ignored when `children` are given. */
  values?: string[];
  /** The selected segment. Without it, the control keeps the user's selection. */
  selectedIndex?: number;
  /** Fired when the user taps a segment or drops the thumb on one. */
  onSegmentSelected?: (index: number) => void;
  /** Colour the selected segment's content takes. Default: its own colour. */
  accentColor?: ColorValue;
  /** One child per segment, instead of `values`; segments get equal widths. */
  children?: React.ReactNode;
};

export type AndroidGlassToggleProps = ViewProps & {
  value?: boolean;
  onValueChange?: (value: boolean) => void;
  theme?: GlassTheme;
  /** Track colour when on. Default from `theme` (iOS green). */
  accentColor?: ColorValue;
  /** Track colour when off. Default from `theme`. */
  trackColor?: ColorValue;
  /** `GlassBackdropSource` the pressed thumb bends below SDK 37.2. */
  backdropSource?: string;
};

export type AndroidGlassSliderProps = ViewProps & {
  value?: number;
  /** Default 0. */
  minimumValue?: number;
  /** Default 1. */
  maximumValue?: number;
  /** Called continuously while the user slides. */
  onValueChange?: (value: number) => void;
  /** Called once when the finger lifts. */
  onSlidingComplete?: (value: number) => void;
  theme?: GlassTheme;
  /** Colour of the filled part of the track. Default from `theme`. */
  accentColor?: ColorValue;
  /** Default from `theme`. */
  trackColor?: ColorValue;
  /** `GlassBackdropSource` the pressed thumb bends below SDK 37.2. */
  backdropSource?: string;
};

export type GlassBackdropSourceProps = ViewProps & {
  /** The name glass views use in `backdropSource`. */
  name: string;
};

export type BackdropInfo = {
  /** This device has the platform backdrop API (SDK 37.2+). */
  supported: boolean;
  renderNodeSupported: boolean;
  /** e.g. "37.2". */
  sdkFull: string;
  sdkIntFull: number;
};
