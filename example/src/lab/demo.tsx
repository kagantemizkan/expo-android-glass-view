import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewProps } from 'react-native';

export const PHOTOS = [
  require('../../assets/gallery/10.jpg'),
  require('../../assets/gallery/11.jpg'),
  require('../../assets/gallery/12.jpg'),
  require('../../assets/gallery/13.jpg'),
  require('../../assets/gallery/14.jpg'),
  require('../../assets/gallery/15.jpg'),
];

/** The scrolling photos the demos put behind their glass. */
export function Photos(props: ScrollViewProps) {
  return (
    <ScrollView {...props} contentContainerStyle={[styles.photos, props.contentContainerStyle]}>
      {PHOTOS.map((source, i) => (
        <Image key={i} source={source} style={styles.photo} />
      ))}
    </ScrollView>
  );
}

/** A screen title over photos. */
export function DemoTitle({ children, top }: { children: string; top: number }) {
  return (
    <View style={[styles.titleWrap, { paddingTop: top + 12 }]} pointerEvents="none">
      <Text style={styles.title}>{children}</Text>
    </View>
  );
}

export const demoStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  fill: { flex: 1 },
  label: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowRadius: 4,
  },
});

const styles = StyleSheet.create({
  photos: { paddingBottom: 160 },
  photo: { width: '100%', height: 340 },
  titleWrap: { position: 'absolute', left: 20, right: 20, top: 0 },
  title: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 6,
  },
});
