import { StyleSheet, Text } from 'react-native';

import { useGlassAppearance } from './appearance';

/** A `values` label: black on light glass, white on dark, like iOS. */
export default function SegmentLabel({ label, selected }: { label: string; selected: boolean }) {
  const appearance = useGlassAppearance();
  return (
    <Text
      numberOfLines={1}
      style={[
        styles.label,
        selected && styles.selected,
        { color: appearance === 'dark' ? '#fff' : '#000' },
      ]}>
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '500', paddingHorizontal: 8 },
  selected: { fontWeight: '600' },
});
