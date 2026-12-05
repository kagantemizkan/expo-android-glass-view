import { AndroidGlassView, useGlassAppearance } from 'expo-android-glass-view';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import ComponentPage, { PAGE_SOURCE } from '../components/ComponentPage';
import { PHOTOS } from '../lab/demo';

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

export default function Adaptive() {
  return (
    <ComponentPage
      title="Auto theme"
      hint="Scroll light and dark content under the glass"
      background={
        <ScrollView contentContainerStyle={styles.bands}>
          {BANDS.map((band, i) =>
            'photo' in band ? (
              <Image key={i} source={band.photo} style={styles.band} />
            ) : (
              <View key={i} style={[styles.band, { backgroundColor: band.color }]} />
            )
          )}
        </ScrollView>
      }>
      <AndroidGlassView
        backdropSource={PAGE_SOURCE}
        theme="auto"
        cornerRadius={32}
        pointerEvents="none"
        style={styles.card}>
        <Label />
      </AndroidGlassView>
    </ComponentPage>
  );
}

/** Content on an auto glass reads its look. */
function Label() {
  const dark = useGlassAppearance() === 'dark';
  return (
    <Text style={[styles.label, { color: dark ? '#fff' : '#111' }]}>{dark ? 'dark' : 'light'}</Text>
  );
}

const styles = StyleSheet.create({
  bands: { paddingTop: 300, paddingBottom: 400 },
  band: { width: '100%', height: 300 },
  card: { width: 260, height: 160, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '600' },
});
