import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const COMPONENTS: { href: Href; name: string; about: string }[] = [
  { href: '/glass', name: 'Glass view', about: 'Regular, clear and prominent' },
  { href: '/button', name: 'Button', about: 'Pressable glass' },
  { href: '/toggle', name: 'Toggle', about: 'AndroidGlassToggle' },
  { href: '/slider', name: 'Slider', about: 'AndroidGlassSlider' },
  { href: '/segmented', name: 'Segmented control', about: 'AndroidGlassSegmentedControl' },
  { href: '/tab-bar', name: 'Tab bar', about: 'GlassTabBar for expo-router' },
  { href: '/container', name: 'Container', about: 'Glass that melts together' },
  { href: '/morph', name: 'Morph', about: 'glassEffectId: grow out, melt back' },
  { href: '/alert', name: 'Alert', about: 'showGlassAlert' },
  { href: '/adaptive', name: 'Auto theme', about: 'Light or dark by what is behind' },
];

export default function Home() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 }}>
      <StatusBar style="dark" />
      <Text style={styles.title}>Android Glass</Text>
      <Text style={styles.subtitle}>iOS 26 Liquid Glass on Android</Text>

      <View style={styles.group}>
        {COMPONENTS.map((item, i) => (
          <Pressable
            key={item.name}
            accessibilityRole="button"
            onPress={() => router.navigate(item.href)}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
            <View style={[styles.rowBody, i > 0 && styles.divider]}>
              <View style={styles.rowText}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.about}>{item.about}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#C4C4C7" />
            </View>
          </Pressable>
        ))}
      </View>

      <Pressable
        accessibilityRole="link"
        onPress={() => router.navigate('/lab')}
        style={styles.lab}>
        <Text style={styles.labText}>Lab</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F2F2F7' },
  title: { fontSize: 34, fontWeight: '700', color: '#000', paddingHorizontal: 20 },
  subtitle: { fontSize: 15, color: '#8E8E93', paddingHorizontal: 20, marginTop: 4 },
  group: {
    marginTop: 24,
    marginHorizontal: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
  },
  row: { paddingLeft: 16 },
  rowPressed: { backgroundColor: '#E5E5EA' },
  rowBody: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingRight: 14,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#C6C6C8' },
  rowText: { flex: 1, gap: 2 },
  name: { fontSize: 17, color: '#000' },
  about: { fontSize: 13, color: '#8E8E93' },
  lab: { alignSelf: 'center', marginTop: 28, padding: 8 },
  labText: { fontSize: 15, color: '#8E8E93' },
});
