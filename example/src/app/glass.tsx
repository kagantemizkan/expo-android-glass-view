import {
  AndroidGlassSegmentedControl,
  AndroidGlassView,
  type GlassEffectStyle,
} from 'expo-android-glass-view';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import ComponentPage, { PAGE_SOURCE } from '../components/ComponentPage';

const STYLES: GlassEffectStyle[] = ['regular', 'clear', 'prominent'];

export default function Glass() {
  const [index, setIndex] = useState(0);
  const style = STYLES[index];
  return (
    <ComponentPage title="Glass view" hint="Scroll the photos behind the glass">
      <AndroidGlassView
        backdropSource={PAGE_SOURCE}
        glassEffectStyle={style}
        cornerRadius={32}
        style={styles.card}>
        <Text style={[styles.label, style === 'prominent' && styles.onAccent]}>{style}</Text>
      </AndroidGlassView>
      <AndroidGlassSegmentedControl
        backdropSource={PAGE_SOURCE}
        values={['Regular', 'Clear', 'Prominent']}
        selectedIndex={index}
        onSegmentSelected={setIndex}
        style={styles.picker}
      />
    </ComponentPage>
  );
}

const styles = StyleSheet.create({
  card: { width: 260, height: 160, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '600', color: '#111' },
  onAccent: { color: '#fff' },
  picker: { width: 300 },
});
