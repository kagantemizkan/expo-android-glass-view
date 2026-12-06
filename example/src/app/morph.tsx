import { Ionicons } from '@expo/vector-icons';
import { AndroidGlassContainer, AndroidGlassView } from 'expo-android-glass-view';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import ComponentPage, { PAGE_SOURCE } from '../components/ComponentPage';

const SIZE = 64;

/** iOS's glassEffectID: the eraser grows out of the pencil and melts back into it. */
export default function Morph() {
  const [shown, setShown] = useState(false);
  return (
    <ComponentPage title="Morph" hint="Tap Toggle">
      <AndroidGlassContainer backdropSource={PAGE_SOURCE} spacing={40} style={styles.area}>
        <View style={styles.row}>
          <AndroidGlassView glassEffectId="pencil" cornerRadius={SIZE / 2} style={styles.circle}>
            <Ionicons name="pencil" size={28} color="#fff" />
          </AndroidGlassView>
          {shown ? (
            <AndroidGlassView glassEffectId="eraser" cornerRadius={SIZE / 2} style={styles.circle}>
              <Ionicons name="bandage" size={28} color="#fff" />
            </AndroidGlassView>
          ) : null}
        </View>
      </AndroidGlassContainer>
      <AndroidGlassView
        interactive
        backdropSource={PAGE_SOURCE}
        cornerRadius={999}
        accessibilityRole="button"
        onPress={() => setShown((value) => !value)}
        style={styles.toggle}>
        <Text style={styles.label}>Toggle</Text>
      </AndroidGlassView>
    </ComponentPage>
  );
}

const styles = StyleSheet.create({
  area: { width: 320, height: 180, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 40 },
  circle: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  toggle: { width: 120, height: 44, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '600', color: '#111' },
});
