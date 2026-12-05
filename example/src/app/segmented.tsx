import { Ionicons } from '@expo/vector-icons';
import { AndroidGlassSegmentedControl, GlassBackdropSource } from 'expo-android-glass-view';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DemoTitle, Photos, demoStyles } from '../lab/demo';

/** iOS 26's segmented control: tap a segment, drag the thumb or scrub across. */
export default function Segmented() {
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState(1);
  const [view, setView] = useState(0);
  const [mode, setMode] = useState(0);
  return (
    <View style={demoStyles.root}>
      <GlassBackdropSource name="segmented" style={demoStyles.fill}>
        <Photos />
      </GlassBackdropSource>
      <DemoTitle top={insets.top}>Segmented control</DemoTitle>
      <View style={[styles.column, { top: insets.top + 80 }]}>
        <Text style={demoStyles.label}>values · {['Day', 'Week', 'Month', 'Year'][period]}</Text>
        <AndroidGlassSegmentedControl
          backdropSource="segmented"
          values={['Day', 'Week', 'Month', 'Year']}
          selectedIndex={period}
          onSegmentSelected={setPeriod}
        />

        <Text style={demoStyles.label}>dark theme</Text>
        <AndroidGlassSegmentedControl
          backdropSource="segmented"
          theme="dark"
          values={['Light', 'Dark', 'Auto']}
          selectedIndex={mode}
          onSegmentSelected={setMode}
        />

        <Text style={demoStyles.label}>icons as children, accent colour</Text>
        <AndroidGlassSegmentedControl
          backdropSource="segmented"
          selectedIndex={view}
          onSegmentSelected={setView}
          accentColor="#0088FF"
          style={styles.icons}>
          {(['list', 'grid', 'map'] as const).map((icon) => (
            <View key={icon} style={styles.icon}>
              <Ionicons name={icon} size={20} color="#111" />
            </View>
          ))}
        </AndroidGlassSegmentedControl>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { position: 'absolute', left: 20, right: 20, gap: 14 },
  icons: { alignSelf: 'center', width: 180 },
  icon: { alignItems: 'center', justifyContent: 'center' },
});
