import { AndroidGlassSlider } from 'expo-android-glass-view';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import ComponentPage, { PAGE_SOURCE } from '../components/ComponentPage';

export default function Slider() {
  const [value, setValue] = useState(0.5);
  return (
    <ComponentPage title="Slider" hint="Drag the thumb">
      <AndroidGlassSlider
        backdropSource={PAGE_SOURCE}
        value={value}
        onValueChange={setValue}
        style={styles.slider}
      />
    </ComponentPage>
  );
}

const styles = StyleSheet.create({ slider: { alignSelf: 'stretch' } });
