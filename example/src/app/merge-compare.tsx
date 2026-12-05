import {
  AndroidGlassContainer,
  AndroidGlassView,
  GlassBackdropSource,
} from 'expo-android-glass-view';
import { GlassContainer, GlassView } from 'expo-glass-effect';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';

import { PHOTOS } from '../lab/demo';

/**
 * Lab: the same merged glass on both platforms, for side-by-side screenshots: iOS's
 * GlassContainer (UIGlassContainerEffect) and this library's AndroidGlassContainer.
 * `merge-compare?gap=4&spacing=24&photo=0&dark=0`.
 */

type Shape = { x: number; y: number; w: number; h: number };
type Group = Shape[];

function groups(gap: number, z = 1): Group[] {
  const c = 64 * z;
  const rowWidth = c * 3 + gap * 2;
  const left = (W - rowWidth) / 2;
  const capsule = 132 * z;
  const capsuleLeft = (W - capsule * 2 - gap) / 2;
  const wide = 220 * z;
  return [
    // Three circles in a row.
    [0, 1, 2].map((i) => ({ x: left + i * (c + gap), y: 170, w: c, h: c })),
    // Two capsules side by side.
    [
      { x: capsuleLeft, y: 300, w: capsule, h: 56 * z },
      { x: capsuleLeft + capsule + gap, y: 300, w: capsule, h: 56 * z },
    ],
    // A circle above a wide capsule.
    [
      { x: (W - c) / 2, y: 420, w: c, h: c },
      { x: (W - wide) / 2, y: 420 + c + gap, w: wide, h: 56 * z },
    ],
    // A big and a small circle, diagonal.
    [
      { x: W / 2 - 80, y: 640, w: 96 * z, h: 96 * z },
      {
        x: W / 2 - 80 + 96 * z + gap * 0.7,
        y: 640 + 96 * z + gap * 0.7 - 48 * z,
        w: 48 * z,
        h: 48 * z,
      },
    ],
  ];
}

const W = 400;

export default function MergeCompare() {
  const params = useLocalSearchParams<{
    gap?: string;
    spacing?: string;
    photo?: string;
    dark?: string;
    scale?: string;
  }>();
  const gap = Number(params.gap ?? 4);
  const spacing = Number(params.spacing ?? 24);
  // photo=-1: a plain background, for measuring the shadow.
  const plain = params.photo === '-1';
  const photo = PHOTOS[Math.max(0, Number(params.photo ?? 0)) % PHOTOS.length];
  const dark = params.dark === '1';
  const renderGlass = (s: Shape, i: number) => {
    const style = {
      position: 'absolute' as const,
      left: s.x,
      top: s.y,
      width: s.w,
      height: s.h,
      borderRadius: Math.min(s.w, s.h) / 2,
    };
    return Platform.OS === 'ios' ? (
      <GlassView key={i} colorScheme={dark ? 'dark' : 'light'} style={style} />
    ) : (
      <AndroidGlassView key={i} cornerRadius={Math.min(s.w, s.h) / 2} style={style} />
    );
  };

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ animation: 'none' }} />
      <GlassBackdropSource name="merge" style={StyleSheet.absoluteFill}>
        {plain ? (
          <View style={[StyleSheet.absoluteFill, styles.plain]} />
        ) : (
          <Image source={photo} style={StyleSheet.absoluteFill} resizeMode="cover" />
        )}
      </GlassBackdropSource>
      <View style={styles.stage}>
        {groups(gap, Number(params.scale ?? 1)).map((group, g) =>
          Platform.OS === 'ios' ? (
            <GlassContainer key={g} spacing={spacing} style={StyleSheet.absoluteFill}>
              {group.map(renderGlass)}
            </GlassContainer>
          ) : (
            <AndroidGlassContainer
              key={g}
              backdropSource="merge"
              spacing={spacing}
              theme={dark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}>
              {group.map(renderGlass)}
            </AndroidGlassContainer>
          )
        )}
      </View>
      <Text style={styles.caption}>
        gap {gap} · spacing {spacing} · {Platform.OS}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  plain: { backgroundColor: '#E8ECEF' },
  stage: { position: 'absolute', top: 0, width: W, height: 900, alignSelf: 'center' },
  caption: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowRadius: 4,
  },
});
