import { StyleSheet, Text, View } from 'react-native';

/** A badge's text; null for no badge. */
export function badgeText(value: string | number | null | undefined): string | null {
  return value == null || value === '' ? null : String(value);
}

/**
 * iOS and web: the tab's badge, a red pill at the top right of its content. Android draws it
 * natively (`AndroidGlassTabs`), so the selection never tints it.
 */
export function TabBadge({ text }: { text: string }) {
  return (
    <View style={styles.badge} pointerEvents="none">
      <Text style={styles.text} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    left: '50%',
    marginLeft: 2.4,
    top: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { color: '#fff', fontSize: 10, fontWeight: '700' },
});
