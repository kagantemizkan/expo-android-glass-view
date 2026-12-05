import {
  AndroidGlassView,
  GlassBackdropSource,
  useGlassAppearance,
  type GlassAppearance,
  type GlassViewTheme,
} from 'expo-android-glass-view';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DemoTitle, PHOTOS, demoStyles } from '../lab/demo';

/**
 * `theme="auto"`: scroll dark and light content under the cards; the auto glass switches looks
 * like iOS, the others stay as they are.
 */

const BANDS: ({ color: string } | { photo: number })[] = [
  { color: '#ffffff' },
  { photo: PHOTOS[0] },
  { color: '#0b0b0f' },
  { color: '#f4e7c5' },
  { photo: PHOTOS[3] },
  { color: '#101a33' },
  { color: '#ffffff' },
  { photo: PHOTOS[5] },
  { color: '#000000' },
];

const CARDS: { theme: GlassViewTheme; label: string }[] = [
  { theme: 'auto', label: 'auto' },
  { theme: 'system', label: 'system' },
  { theme: 'light', label: 'light' },
];

export default function Adaptive() {
  const insets = useSafeAreaInsets();
  const [last, setLast] = useState<GlassAppearance | null>(null);
  return (
    <View style={demoStyles.root}>
      <GlassBackdropSource name="adaptive" style={demoStyles.fill}>
        <ScrollView contentContainerStyle={{ paddingTop: 280, paddingBottom: 400 }}>
          {BANDS.map((band, i) =>
            'photo' in band ? (
              <Image key={i} source={band.photo} style={styles.band} />
            ) : (
              <View key={i} style={[styles.band, { backgroundColor: band.color }]} />
            )
          )}
        </ScrollView>
      </GlassBackdropSource>
      <DemoTitle top={insets.top}>Auto theme</DemoTitle>
      <View style={[styles.cards, { top: insets.top + 70 }]} pointerEvents="none">
        {CARDS.map((card) => (
          <AndroidGlassView
            key={card.label}
            backdropSource="adaptive"
            theme={card.theme}
            cornerRadius={24}
            onAppearanceChange={card.theme === 'auto' ? setLast : undefined}
            style={styles.card}>
            <CardText label={card.label} />
          </AndroidGlassView>
        ))}
      </View>
      <Text style={[demoStyles.label, styles.footer, { bottom: insets.bottom + 24 }]}>
        onAppearanceChange: {last ?? '—'}
      </Text>
    </View>
  );
}

/** Reads the look of the glass it is on, like content on an auto glass should. */
function CardText({ label }: { label: string }) {
  const appearance = useGlassAppearance();
  const color = appearance === 'dark' ? '#fff' : '#000';
  return (
    <>
      <Text style={[styles.cardTitle, { color }]}>{label}</Text>
      <Text style={[styles.cardSub, { color }]}>{appearance}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  band: { width: '100%', height: 300 },
  cards: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', gap: 12 },
  card: { flex: 1, height: 110, alignItems: 'center', justifyContent: 'center', gap: 4 },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  cardSub: { fontSize: 13, fontWeight: '600', opacity: 0.7 },
  footer: { position: 'absolute', left: 20 },
});
