import * as React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

import AndroidGlassTabs from './AndroidGlassTabs';
import type { AndroidGlassTabsProps } from './AndroidGlassView.types';
import GlassBackdropSource from './GlassBackdropSource';
import { useGlassAppearance } from './appearance';
import { setGlassTabBarMinimized, useGlassTabBarMinimized } from './minimizeOnScroll';
import { useGlassTabState } from './tabState';

/** The backdrop source `GlassTabBarScreen` names and `GlassTabBar` reads. */
export const GLASS_TAB_BAR_SOURCE = 'glass-tab-bar';

/** The bar's height in dp; it floats GLASS_TAB_BAR_BOTTOM_GAP above the bottom inset. */
export const GLASS_TAB_BAR_HEIGHT = 64;
export const GLASS_TAB_BAR_BOTTOM_GAP = 8;

/**
 * Wraps a tab screen so the glass tab bar has a backdrop below Android 17 QPR (SDK 37.2):
 * `screenLayout={({ children }) => <GlassTabBarScreen>{children}</GlassTabBarScreen>}`.
 */
export function GlassTabBarScreen({ children }: { children?: React.ReactNode }) {
  return (
    <GlassBackdropSource name={GLASS_TAB_BAR_SOURCE} style={styles.fill}>
      {children}
    </GlassBackdropSource>
  );
}

// The props React Navigation (and expo-router's tabs) give a custom tab bar, by shape: no
// dependency on either. React Navigation 7 passes `navigation` and `insets`; expo-router 58 passes
// `emitter` and `navigateToTab`.
type TabRoute = { key: string; name: string; params?: object };
type TabEvent = { type: string; target?: string; canPreventDefault?: boolean };
type TabOptions = {
  title?: string;
  tabBarLabel?: unknown;
  tabBarIcon?: (props: { focused: boolean; color: string; size: number }) => React.ReactNode;
  tabBarActiveTintColor?: ColorValue;
  tabBarInactiveTintColor?: ColorValue;
  tabBarBadge?: number | string;
  tabBarAccessibilityLabel?: string;
  tabBarButtonTestID?: string;
  tabBarItemStyle?: unknown;
};
type Emitter = { emit(event: TabEvent): unknown };

export type GlassTabBarOptions = Pick<
  AndroidGlassTabsProps,
  | 'theme'
  | 'glassEffectStyle'
  | 'tintColor'
  | 'accessory'
  | 'onAccessoryPress'
  | 'accessoryAccessibilityLabel'
> & {
  /** Default `GLASS_TAB_BAR_SOURCE` (wrap the screens in `GlassTabBarScreen`). */
  backdropSource?: string;
  /** Minimize while a list scrolls down (lists use `useGlassTabBarScrollHandler`). Default true. */
  minimizeOnScroll?: boolean;
  /** Where the bar sits; default: floating, 16dp from the sides, above the bottom inset. */
  style?: StyleProp<ViewStyle>;
};

export type GlassTabBarProps = GlassTabBarOptions & {
  state: { index: number; routes: TabRoute[] };
  descriptors: Record<string, { options: TabOptions }>;
  navigation?: Emitter & { navigate(...args: any[]): void };
  emitter?: Emitter;
  navigateToTab?: (key: string) => void;
  insets?: { top: number; right: number; bottom: number; left: number };
};

const ICON_SIZE = 24;

/**
 * A glass tab bar for React Navigation's bottom tabs and expo-router's `Tabs`:
 * `tabBar={(props) => <GlassTabBar {...props} />}`. Reads the standard route options
 * (`tabBarIcon`, `tabBarLabel` / `title`, `tabBarActiveTintColor` / `tabBarInactiveTintColor`,
 * `tabBarBadge`, `tabBarAccessibilityLabel`, `tabBarButtonTestID`; routes hidden with
 * `tabBarItemStyle: { display: 'none' }` or expo-router's `href: null` are left out). It floats
 * over the screens: give lists `GLASS_TAB_BAR_HEIGHT + GLASS_TAB_BAR_BOTTOM_GAP` + the bottom inset
 * of bottom padding.
 */
export default function GlassTabBar({
  state,
  descriptors,
  navigation,
  emitter,
  navigateToTab,
  insets,
  backdropSource = GLASS_TAB_BAR_SOURCE,
  minimizeOnScroll = true,
  style,
  ...glass
}: GlassTabBarProps) {
  const scrolledAway = useGlassTabBarMinimized();
  const minimized = minimizeOnScroll && scrolledAway;
  const emit = emitter ?? navigation;

  const tabs = state.routes.flatMap((route, index) => {
    const { options } = descriptors[route.key] ?? { options: {} };
    const itemStyle = StyleSheet.flatten(options.tabBarItemStyle as StyleProp<ViewStyle>);
    if (itemStyle?.display === 'none') return [];
    const label =
      typeof options.tabBarLabel === 'string' ? options.tabBarLabel : (options.title ?? route.name);
    return [{ route, index, options, label }];
  });
  const activeIndex = tabs.findIndex((tab) => tab.index === state.index);
  const focusedOptions = tabs[activeIndex]?.options;

  // A new tab starts at its top: show the whole bar.
  React.useEffect(() => {
    setGlassTabBarMinimized(false);
  }, [state.index]);

  const select = (visibleIndex: number) => {
    const tab = tabs[visibleIndex];
    if (!tab) return;
    const event = emit?.emit({
      type: 'tabPress',
      target: tab.route.key,
      canPreventDefault: true,
    }) as { defaultPrevented?: boolean } | undefined;
    if (event?.defaultPrevented) return;
    if (tab.index === state.index) return;
    if (navigateToTab) {
      navigateToTab(tab.route.key);
    } else {
      navigation?.navigate({ name: tab.route.name, params: tab.route.params, merge: true });
    }
  };

  return (
    <AndroidGlassTabs
      {...glass}
      backdropSource={backdropSource}
      selectedIndex={Math.max(activeIndex, 0)}
      onTabSelected={select}
      accentColor={focusedOptions?.tabBarActiveTintColor}
      minimized={minimized}
      onMinimizedPress={() => setGlassTabBarMinimized(false)}
      style={[
        styles.bar,
        {
          left: 16 + (insets?.left ?? 0),
          right: 16 + (insets?.right ?? 0),
          bottom: GLASS_TAB_BAR_BOTTOM_GAP + (insets?.bottom ?? 0),
        },
        style,
      ]}>
      {tabs.map((tab) => (
        <GlassTabItem
          key={tab.route.key}
          label={tab.label}
          options={tab.options}
          focused={tab.index === state.index}
        />
      ))}
    </AndroidGlassTabs>
  );
}

function GlassTabItem({
  label,
  options,
  focused,
}: {
  label: string;
  options: TabOptions;
  focused: boolean;
}) {
  const appearance = useGlassAppearance();
  const tab = useGlassTabState();
  const ink = appearance === 'dark' ? '#fff' : '#000';
  const inactive = options.tabBarInactiveTintColor ?? ink;
  const active = options.tabBarActiveTintColor ?? (appearance === 'dark' ? '#0091FF' : '#0088FF');
  // Android tints the selected tab natively (under the droplet); elsewhere it is coloured here.
  const color = String(focused && Platform.OS !== 'android' ? active : inactive);
  const badge = options.tabBarBadge;
  return (
    <View
      style={styles.item}
      accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
      testID={options.tabBarButtonTestID}>
      <View>
        {options.tabBarIcon?.({ focused, color, size: ICON_SIZE })}
        {badge !== undefined && badge !== '' && badge !== 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText} numberOfLines={1}>
              {String(badge)}
            </Text>
          </View>
        ) : null}
      </View>
      {tab?.minimized ? null : (
        <Text style={[styles.label, { color }]} numberOfLines={1}>
          {label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { position: 'absolute' },
  item: { alignItems: 'center', gap: 2 },
  label: { fontSize: 10, fontWeight: '600' },
  badge: {
    position: 'absolute',
    left: ICON_SIZE * 0.6,
    top: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
});
