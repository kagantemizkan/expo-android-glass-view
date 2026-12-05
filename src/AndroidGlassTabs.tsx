import * as React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { AndroidGlassTabsProps } from './AndroidGlassView.types';
import { TabBadge, badgeText } from './TabBadge';
import { GlassAppearanceProvider, useGlassTheme } from './appearance';
import { GlassTabStateProvider } from './tabState';

// iOS and web: a plain row of tabs with the same API; the selected one gets a faint pill. Minimized,
// only the selected tab shows, in a circle.
export default function AndroidGlassTabs({
  selectedIndex,
  onTabSelected,
  tintColor,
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
}: AndroidGlassTabsProps) {
  // No backdrop to measure here: `auto` follows the colour scheme, like `system`.
  const { appearance } = useGlassTheme(theme === 'auto' ? 'system' : theme, onAppearanceChange);
  const tabs = React.Children.toArray(children).filter(React.isValidElement);
  const [ownIndex, setOwnIndex] = React.useState(0);
  const selected = selectedIndex ?? ownIndex;
  const surface = { backgroundColor: tintColor };

  const bar = minimized ? (
    <Pressable
      accessibilityRole="button"
      onPress={onMinimizedPress}
      style={[styles.circle, surface]}>
      <GlassAppearanceProvider value={appearance}>
        <GlassTabStateProvider value={{ selected: true, minimized: true }}>
          <WithBadge text={badgeText(badges?.[selected])}>{tabs[selected]}</WithBadge>
        </GlassTabStateProvider>
      </GlassAppearanceProvider>
    </Pressable>
  ) : (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, surface, accessory ? styles.barInRow : style]}>
      {tabs.map((tab, index) => (
        <Pressable
          key={tab.key ?? index}
          accessibilityRole="tab"
          accessibilityState={{ selected: index === selected }}
          style={[styles.tab, index === selected && styles.selected]}
          onPress={() => {
            setOwnIndex(index);
            onTabSelected?.(index);
          }}>
          <GlassAppearanceProvider value={appearance}>
            <GlassTabStateProvider value={{ selected: index === selected, minimized: false }}>
              <WithBadge text={badgeText(badges?.[index])}>{tab}</WithBadge>
            </GlassTabStateProvider>
          </GlassAppearanceProvider>
        </Pressable>
      ))}
    </View>
  );

  if (!accessory && !minimized) return bar;
  return (
    <View style={[styles.row, style]} pointerEvents="box-none">
      {bar}
      {minimized ? <View style={styles.grow} pointerEvents="none" /> : null}
      {accessory ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessoryAccessibilityLabel}
          onPress={onAccessoryPress}
          style={[styles.circle, surface]}>
          {accessory}
        </Pressable>
      ) : null}
    </View>
  );
}

/** The tab's content with its badge at the top right. */
function WithBadge({ text, children }: { text: string | null; children: React.ReactNode }) {
  if (!text) return <>{children}</>;
  return (
    <View>
      {children}
      <TabBadge text={text} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', height: 64, padding: 4, borderRadius: 32 },
  barInRow: { flex: 1 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 28 },
  selected: { backgroundColor: 'rgba(0,0,0,0.1)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
