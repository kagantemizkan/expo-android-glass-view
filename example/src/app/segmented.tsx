import { AndroidGlassSegmentedControl } from 'expo-android-glass-view';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import ComponentPage, { PAGE_SOURCE } from '../components/ComponentPage';

export default function Segmented() {
  const [index, setIndex] = useState(1);
  return (
    <ComponentPage title="Segmented control" hint="Tap a segment, or drag the thumb across">
      <AndroidGlassSegmentedControl
        backdropSource={PAGE_SOURCE}
        values={['Day', 'Week', 'Month', 'Year']}
        selectedIndex={index}
        onSegmentSelected={setIndex}
        style={styles.control}
      />
    </ComponentPage>
  );
}

const styles = StyleSheet.create({ control: { alignSelf: 'stretch' } });
