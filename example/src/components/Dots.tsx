import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { ScrollViewProps } from 'react-native';

const COLORS = ['#34C759', '#007AFF', '#FF2D55', '#FF9500', '#AF52DE', '#FFCC00', '#5AC8FA'];

/** A fixed pseudo-random value in [0, 1) for a dot, so the pattern is the same on every render. */
function random(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * The backdrop of the component pages: bright dots of every size on a light page, three screens
 * tall, so the glass has colour and edges to bend while it scrolls.
 */
export default function Dots(props: ScrollViewProps) {
  const { width, height } = useWindowDimensions();
  const total = height * 3;
  const count = Math.round(total / 80);
  const dots = Array.from({ length: count }, (_, i) => {
    const size = 30 + random(i + 1) * 100;
    return {
      key: i,
      size,
      left: random(i + 101) * width - size / 2,
      top: (i / count) * total + random(i + 201) * 60 - size / 2,
      color: COLORS[i % COLORS.length],
    };
  });
  return (
    <ScrollView
      {...props}
      style={styles.root}
      contentContainerStyle={[{ height: total }, props.contentContainerStyle]}>
      {dots.map((dot) => (
        <View
          key={dot.key}
          style={[
            styles.dot,
            {
              left: dot.left,
              top: dot.top,
              width: dot.size,
              height: dot.size,
              borderRadius: dot.size / 2,
              backgroundColor: dot.color,
            },
          ]}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: '#F2F2F7' },
  dot: { position: 'absolute' },
});
