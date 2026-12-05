import { AndroidGlassView } from 'expo-android-glass-view';
import { StyleSheet, Text } from 'react-native';

import ComponentPage, { PAGE_SOURCE } from '../components/ComponentPage';

export default function Button() {
  return (
    <ComponentPage title="Button" hint="Press and drag your finger">
      <AndroidGlassView
        interactive
        backdropSource={PAGE_SOURCE}
        cornerRadius={999}
        accessibilityRole="button"
        style={styles.button}>
        <Text style={styles.label}>Continue</Text>
      </AndroidGlassView>
      <AndroidGlassView
        interactive
        backdropSource={PAGE_SOURCE}
        glassEffectStyle="prominent"
        cornerRadius={999}
        accessibilityRole="button"
        style={styles.button}>
        <Text style={[styles.label, styles.onAccent]}>Done</Text>
      </AndroidGlassView>
    </ComponentPage>
  );
}

const styles = StyleSheet.create({
  button: { width: 220, height: 52, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '600', color: '#111' },
  onAccent: { color: '#fff' },
});
