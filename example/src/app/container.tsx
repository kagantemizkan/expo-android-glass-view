import { Ionicons } from '@expo/vector-icons';
import {
  AndroidGlassContainer,
  AndroidGlassSlider,
  AndroidGlassView,
  GlassBackdropSource,
} from 'expo-android-glass-view';
import { useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DemoTitle, Photos, demoStyles } from '../lab/demo';

/**
 * `AndroidGlassContainer`: glass views inside it are one glass and melt together when they come
 * closer than `spacing`. Drag the loose circle into the others, or close the gaps.
 */

const SIZE = 64;
const ICONS = ['heart', 'chatbubble', 'share-social'] as const;

export default function Container() {
  const insets = useSafeAreaInsets();
  const [spacing, setSpacing] = useState(24);
  const [together, setTogether] = useState(false);
  const [gap] = useState(() => new Animated.Value(36));
  const [drag] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));

  const toggle = () => {
    Animated.spring(gap, {
      toValue: together ? 36 : 4,
      stiffness: 260,
      damping: 22,
      useNativeDriver: true,
    }).start();
    setTogether((value) => !value);
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => drag.extractOffset(),
      onPanResponderMove: Animated.event([null, { dx: drag.x, dy: drag.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: () => drag.flattenOffset(),
    })
  ).current;

  return (
    <View style={demoStyles.root}>
      <GlassBackdropSource name="container" style={demoStyles.fill}>
        <Photos />
      </GlassBackdropSource>
      <DemoTitle top={insets.top}>Glass container</DemoTitle>

      <AndroidGlassContainer
        backdropSource="container"
        spacing={spacing}
        style={StyleSheet.absoluteFill}
        pointerEvents="box-none">
        <View style={[styles.row, { top: insets.top + 110 }]} pointerEvents="none">
          {ICONS.map((icon, i) => (
            <Animated.View
              key={icon}
              style={{ transform: [{ translateX: Animated.multiply(gap, i - 1) }] }}>
              <AndroidGlassView cornerRadius={SIZE / 2} style={styles.circle}>
                <Ionicons name={icon} size={24} color="#111" />
              </AndroidGlassView>
            </Animated.View>
          ))}
        </View>

        <Animated.View
          {...pan.panHandlers}
          style={[
            styles.loose,
            { top: insets.top + 260 },
            { transform: drag.getTranslateTransform() },
          ]}>
          <AndroidGlassView cornerRadius={SIZE / 2} style={styles.circle}>
            <Ionicons name="move" size={24} color="#111" />
          </AndroidGlassView>
        </Animated.View>
      </AndroidGlassContainer>

      <View style={[styles.controls, { bottom: insets.bottom + 32 }]}>
        <Pressable accessibilityRole="button" onPress={toggle} style={styles.button}>
          <Text style={styles.buttonText}>{together ? 'Spread out' : 'Close the gaps'}</Text>
        </Pressable>
        <Text style={demoStyles.label}>spacing · {Math.round(spacing)} dp</Text>
        <AndroidGlassSlider
          backdropSource="container"
          value={spacing}
          minimumValue={0}
          maximumValue={60}
          onValueChange={setSpacing}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  circle: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  loose: { position: 'absolute', alignSelf: 'center' },
  controls: { position: 'absolute', left: 20, right: 20, gap: 12 },
  button: {
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
