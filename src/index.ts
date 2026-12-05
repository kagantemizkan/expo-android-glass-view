// Resolves to the native Android implementation (*.android.tsx) on Android, and to a plain
// fallback with the same API on iOS and web.
export { default as AndroidGlassView } from './AndroidGlassView';
export { default as AndroidGlassContainer } from './AndroidGlassContainer';
export { default as AndroidGlassTabs } from './AndroidGlassTabs';
export { default as AndroidGlassSegmentedControl } from './AndroidGlassSegmentedControl';
export { default as AndroidGlassToggle } from './AndroidGlassToggle';
export { default as AndroidGlassSlider } from './AndroidGlassSlider';
export { default as GlassBackdropSource } from './GlassBackdropSource';
export { default as getBackdropInfo } from './getBackdropInfo';
export { useGlassAppearance } from './appearance';
export * from './AndroidGlassView.types';
export {
  default as GlassTabBar,
  GlassTabBarScreen,
  GLASS_TAB_BAR_SOURCE,
  GLASS_TAB_BAR_HEIGHT,
  GLASS_TAB_BAR_BOTTOM_GAP,
} from './GlassTabBar';
export type { GlassTabBarProps, GlassTabBarOptions } from './GlassTabBar';
export {
  useGlassTabBarScrollHandler,
  useGlassTabBarMinimized,
  setGlassTabBarMinimized,
} from './minimizeOnScroll';
export { useGlassTabState } from './tabState';
export type { GlassTabState } from './tabState';
export { GlassAlertHost, GlassAlert, showGlassAlert, GLASS_ALERT_SOURCE } from './GlassAlert';
export type {
  GlassAlertButton,
  GlassAlertOptions,
  GlassAlertHostProps,
  GlassAlertProps,
} from './GlassAlert';
