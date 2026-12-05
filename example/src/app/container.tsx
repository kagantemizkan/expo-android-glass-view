import { Ionicons } from '@expo/vector-icons';
import { AndroidGlassContainer, AndroidGlassView } from 'expo-android-glass-view';
import { useState } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';

import ComponentPage, { PAGE_SOURCE } from '../components/ComponentPage';

const SIZE = 64;
const ICONS = ['heart', 'chatbubble', 'share-social'] as const;

export default function Container() {
  const [drag] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => drag.extractOffset(),
      onPanResponderMove: Animated.event([null, { dx: drag.x, dy: drag.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: () => drag.flattenOffset(),
    })
  );

  return (
    <ComponentPage title="Container" hint="Drag the loose circle into the others">
      <AndroidGlassContainer backdropSource={PAGE_SOURCE} spacing={24} style={styles.area}>
        <View style={styles.row} pointerEvents="none">
          {ICONS.map((icon) => (
            <AndroidGlassView key={icon} cornerRadius={SIZE / 2} style={styles.circle}>
              <Ionicons name={icon} size={24} color="#111" />
            </AndroidGlassView>
          ))}
        </View>
        <Animated.View
          {...pan.panHandlers}
          style={[styles.loose, { transform: drag.getTranslateTransform() }]}>
          <AndroidGlassView cornerRadius={SIZE / 2} style={styles.circle}>
            <Ionicons name="move" size={24} color="#111" />
          </AndroidGlassView>
        </Animated.View>
      </AndroidGlassContainer>
    </ComponentPage>
  );
}

const styles = StyleSheet.create({
  area: { width: 320, height: 320, alignItems: 'center', justifyContent: 'space-evenly' },
  row: { flexDirection: 'row', gap: 36 },
  circle: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  loose: { alignSelf: 'center' },
});
