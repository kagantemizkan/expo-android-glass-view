import { Ionicons } from '@expo/vector-icons';
import { AndroidGlassView, GlassBackdropSource } from 'expo-android-glass-view';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Dots from './Dots';

/** The backdrop source every component page puts its glass on. */
export const PAGE_SOURCE = 'page';

/** A small label in the header, next to a switch. */
export function HeaderLabel({ children }: { children: string }) {
  return <Text style={styles.rightLabel}>{children}</Text>;
}

/** The back button and the page's name, on top of the screen. */
export function BackHeader({
  title,
  source,
  right,
}: {
  title: string;
  source: string;
  /** Shown at the right end, e.g. a switch. */
  right?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { top: insets.top + 8 }]} pointerEvents="box-none">
      <AndroidGlassView
        interactive
        backdropSource={source}
        cornerRadius={22}
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => router.back()}
        style={styles.back}>
        <Ionicons name="chevron-back" size={24} color="#111" />
      </AndroidGlassView>
      <Text style={styles.title}>{title}</Text>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

/**
 * One component on its own: bright dots to scroll behind it, a back button, the name, the component
 * in the middle and one line on what to try.
 */
export default function ComponentPage({
  title,
  hint,
  background,
  children,
}: {
  title: string;
  hint: string;
  /** What scrolls behind the glass. Default: bright dots. */
  background?: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <GlassBackdropSource name={PAGE_SOURCE} style={styles.fill}>
        {background ?? <Dots />}
      </GlassBackdropSource>

      <BackHeader title={title} source={PAGE_SOURCE} />

      <View style={styles.stage} pointerEvents="box-none">
        {children}
      </View>

      <Text style={[styles.hint, { bottom: insets.bottom + 24 }]} pointerEvents="none">
        {hint}
      </Text>
    </View>
  );
}

// Text over the dots: dark, with a soft white halo so it reads over a colour.
const shadow = { textShadowColor: 'rgba(255,255,255,0.9)', textShadowRadius: 8 } as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  fill: { flex: 1 },
  header: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#111', fontSize: 22, fontWeight: '700', ...shadow },
  right: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 8 },
  rightLabel: { color: '#111', fontSize: 15, fontWeight: '600', ...shadow },
  stage: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 20,
  },
  hint: {
    position: 'absolute',
    left: 24,
    right: 24,
    textAlign: 'center',
    color: '#111',
    fontSize: 15,
    fontWeight: '600',
    ...shadow,
  },
});
