import { requireNativeView } from 'expo';
import * as React from 'react';
import { processColor, StyleSheet, View } from 'react-native';

import AndroidGlassView from './AndroidGlassView';
import type { AndroidGlassTabsProps, GlassTheme } from './AndroidGlassView.types';
import { badgeText } from './TabBadge';
import { GlassAppearanceProvider, useGlassTheme } from './appearance';
import { resolveCorners } from './corners';
import { GlassTabStateProvider } from './tabState';

type NativeProps = Omit<
  AndroidGlassTabsProps,
  | 'onTabSelected'
  | 'accentColor'
  | 'tintColor'
  | 'fallbackColor'
  | 'cornerRadius'
  | 'theme'
  | 'onAppearanceChange'
  | 'onMinimizedPress'
  | 'accessory'
  | 'onAccessoryPress'
  | 'accessoryAccessibilityLabel'
  | 'badges'
> & {
  badges?: (string | null)[];
  theme?: GlassTheme;
  adaptive?: boolean;
  onAppearanceChange?: ReturnType<typeof useGlassTheme>['onNativeAppearanceChange'];
  tabsCount: number;
  cornerRadius?: number;
  cornerRadii?: number[] | null;
  clip?: boolean;
  selectionRevision?: number;
  onTabSelected: (event: { nativeEvent: { index: number } }) => void;
  onMinimizedPress?: () => void;
  accentColor?: number | null;
  tintColor?: number | null;
  fallbackColor?: number | null;
};

const NativeAndroidGlassTabs: React.ComponentType<NativeProps> = requireNativeView(
  'ExpoAndroidGlassView',
  'AndroidGlassTabs'
);

function toNative(color: AndroidGlassTabsProps['accentColor']) {
  const value = color == null ? null : processColor(color);
  return typeof value === 'number' ? value : null;
}

/**
 * A liquid glass tab bar: the bar is liquid glass, a droplet marks the selected tab and can be
 * tapped, dragged or scrubbed between tabs. The native side handles every touch on the bar.
 */
export default function AndroidGlassTabs({
  selectedIndex,
  onTabSelected,
  accentColor,
  tintColor,
  fallbackColor,
  cornerRadius = 999,
  theme,
  onAppearanceChange,
  minimized = false,
  onMinimizedPress,
  accessory,
  onAccessoryPress,
  accessoryAccessibilityLabel,
  badges,
  children,
  style,
  ...rest
}: AndroidGlassTabsProps) {
  const corners = resolveCorners(cornerRadius);
  const glassTheme = useGlassTheme(theme, onAppearanceChange);
  const tabs = React.Children.toArray(children).filter(React.isValidElement);
  const [ownIndex, setOwnIndex] = React.useState(0);
  const selected = selectedIndex ?? ownIndex;
  // Bumped when the selection the user made did not stick (selectedIndex stayed the same), so the
  // native bar moves back to it.
  const [selectionRevision, setSelectionRevision] = React.useState(0);
  const selectedRef = React.useRef(selected);
  React.useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  const bar = (
    <NativeAndroidGlassTabs
      accessibilityRole="tablist"
      // The pressed droplet swells past the bar.
      clip={false}
      {...rest}
      cornerRadius={corners.cornerRadius}
      cornerRadii={corners.cornerRadii}
      theme={glassTheme.nativeTheme}
      adaptive={glassTheme.adaptive}
      onAppearanceChange={glassTheme.onNativeAppearanceChange}
      style={[styles.bar, accessory ? styles.barInRow : style]}
      tabsCount={tabs.length}
      badges={badges?.map(badgeText)}
      selectedIndex={selected}
      selectionRevision={selectionRevision}
      minimized={minimized}
      onMinimizedPress={onMinimizedPress}
      accentColor={toNative(accentColor)}
      tintColor={toNative(tintColor)}
      fallbackColor={toNative(fallbackColor)}
      onTabSelected={(event) => {
        const index = event.nativeEvent.index;
        setOwnIndex(index);
        onTabSelected?.(index);
        // A controlled bar whose parent kept the old index: move the droplet back.
        setTimeout(() => {
          if (selectedRef.current !== index) setSelectionRevision((n) => n + 1);
        }, 0);
      }}>
      {tabs.map((tab, index) => {
        const isSelected = index === selected;
        return (
          <View
            key={tab.key ?? index}
            style={styles.tab}
            pointerEvents="none"
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            importantForAccessibility={minimized && !isSelected ? 'no-hide-descendants' : 'auto'}>
            <GlassAppearanceProvider value={glassTheme.appearance}>
              <GlassTabStateProvider value={{ selected: isSelected, minimized }}>
                {tab}
              </GlassTabStateProvider>
            </GlassAppearanceProvider>
          </View>
        );
      })}
    </NativeAndroidGlassTabs>
  );

  if (!accessory) return bar;
  return (
    <View style={[styles.row, style]} pointerEvents="box-none">
      {bar}
      <AndroidGlassView
        backdropSource={rest.backdropSource}
        glassEffectStyle={rest.glassEffectStyle}
        blurRadius={rest.blurRadius}
        refraction={rest.refraction}
        theme={theme}
        tintColor={tintColor}
        fallbackColor={fallbackColor}
        cornerRadius={999}
        interactive
        onPress={onAccessoryPress}
        accessibilityRole="button"
        accessibilityLabel={accessoryAccessibilityLabel}
        style={styles.accessory}>
        {accessory}
      </AndroidGlassView>
    </View>
  );
}

const styles = StyleSheet.create({
  // PADDING_DP on the native side.
  bar: { flexDirection: 'row', height: 64, padding: 4 },
  barInRow: { flex: 1 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  accessory: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
});
