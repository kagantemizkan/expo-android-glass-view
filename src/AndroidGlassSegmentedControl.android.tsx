import { requireNativeView } from 'expo';
import * as React from 'react';
import { processColor, StyleSheet, View } from 'react-native';

import type { AndroidGlassSegmentedControlProps, GlassTheme } from './AndroidGlassView.types';
import SegmentLabel from './SegmentLabel';
import { GlassAppearanceProvider, useGlassTheme } from './appearance';
import { resolveCorners } from './corners';

type NativeProps = Omit<
  AndroidGlassSegmentedControlProps,
  | 'values'
  | 'onSegmentSelected'
  | 'accentColor'
  | 'tintColor'
  | 'fallbackColor'
  | 'cornerRadius'
  | 'theme'
  | 'onAppearanceChange'
> & {
  tabsCount: number;
  cornerRadius?: number;
  cornerRadii?: number[] | null;
  clip?: boolean;
  theme?: GlassTheme;
  adaptive?: boolean;
  onAppearanceChange?: ReturnType<typeof useGlassTheme>['onNativeAppearanceChange'];
  onTabSelected: (event: { nativeEvent: { index: number } }) => void;
  accentColor?: number | null;
  tintColor?: number | null;
  fallbackColor?: number | null;
};

const NativeAndroidGlassSegmentedControl: React.ComponentType<NativeProps> = requireNativeView(
  'ExpoAndroidGlassView',
  'AndroidGlassSegmentedControl'
);

function toNative(color: AndroidGlassSegmentedControlProps['accentColor']) {
  const value = color == null ? null : processColor(color);
  return typeof value === 'number' ? value : null;
}

/**
 * A glass segmented control (iOS 26): a glass track with an opaque thumb under the selected
 * segment that turns into a glass lens while pressed. Tap a segment, drag the thumb or scrub
 * across; the native side handles every touch.
 */
export default function AndroidGlassSegmentedControl({
  values,
  selectedIndex,
  onSegmentSelected,
  accentColor,
  tintColor,
  fallbackColor,
  cornerRadius = 999,
  theme,
  onAppearanceChange,
  children,
  style,
  ...rest
}: AndroidGlassSegmentedControlProps) {
  const corners = resolveCorners(cornerRadius);
  const glassTheme = useGlassTheme(theme, onAppearanceChange);
  const [ownIndex, setOwnIndex] = React.useState(0);
  const selected = selectedIndex ?? ownIndex;
  const segments = children
    ? React.Children.toArray(children).filter(React.isValidElement)
    : (values ?? []).map((label, index) => (
        <SegmentLabel key={label + index} label={label} selected={index === selected} />
      ));
  return (
    <NativeAndroidGlassSegmentedControl
      accessibilityRole="radiogroup"
      // The pressed thumb swells past the track.
      clip={false}
      {...rest}
      cornerRadius={corners.cornerRadius}
      cornerRadii={corners.cornerRadii}
      theme={glassTheme.nativeTheme}
      adaptive={glassTheme.adaptive}
      onAppearanceChange={glassTheme.onNativeAppearanceChange}
      style={[styles.track, style]}
      tabsCount={segments.length}
      selectedIndex={selected}
      accentColor={toNative(accentColor)}
      tintColor={toNative(tintColor)}
      fallbackColor={toNative(fallbackColor)}
      onTabSelected={(event) => {
        setOwnIndex(event.nativeEvent.index);
        onSegmentSelected?.(event.nativeEvent.index);
      }}>
      {segments.map((segment, index) => (
        <View
          key={segment.key ?? index}
          style={styles.segment}
          pointerEvents="none"
          accessibilityRole="radio"
          accessibilityState={{ checked: index === selected }}>
          <GlassAppearanceProvider value={glassTheme.appearance}>{segment}</GlassAppearanceProvider>
        </View>
      ))}
    </NativeAndroidGlassSegmentedControl>
  );
}

const styles = StyleSheet.create({
  // paddingDp (2) on the native side.
  track: { flexDirection: 'row', height: 36, padding: 2 },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
