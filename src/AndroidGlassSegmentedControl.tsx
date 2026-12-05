import * as React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { AndroidGlassSegmentedControlProps } from './AndroidGlassView.types';
import SegmentLabel from './SegmentLabel';
import { GlassAppearanceProvider, useGlassTheme } from './appearance';

// iOS and web: a plain segmented control with the same API: a grey track and a white thumb.
export default function AndroidGlassSegmentedControl({
  values,
  selectedIndex,
  onSegmentSelected,
  tintColor,
  theme,
  onAppearanceChange,
  children,
  style,
}: AndroidGlassSegmentedControlProps) {
  // No backdrop to measure here: `auto` follows the colour scheme, like `system`.
  const { appearance } = useGlassTheme(theme === 'auto' ? 'system' : theme, onAppearanceChange);
  const dark = appearance === 'dark';
  const [ownIndex, setOwnIndex] = React.useState(0);
  const selected = selectedIndex ?? ownIndex;
  const segments = children
    ? React.Children.toArray(children).filter(React.isValidElement)
    : (values ?? []).map((label, index) => (
        <SegmentLabel key={label + index} label={label} selected={index === selected} />
      ));
  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        styles.track,
        {
          backgroundColor:
            tintColor ?? (dark ? 'rgba(118,118,128,0.24)' : 'rgba(118,118,128,0.12)'),
        },
        style,
      ]}>
      {segments.map((segment, index) => (
        <Pressable
          key={segment.key ?? index}
          accessibilityRole="radio"
          accessibilityState={{ checked: index === selected }}
          style={[
            styles.segment,
            index === selected && { backgroundColor: dark ? '#636366' : '#fff' },
          ]}
          onPress={() => {
            setOwnIndex(index);
            onSegmentSelected?.(index);
          }}>
          <GlassAppearanceProvider value={appearance}>{segment}</GlassAppearanceProvider>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', height: 36, padding: 2, borderRadius: 18 },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
});
