import { AndroidGlassView, showGlassAlert } from 'expo-android-glass-view';
import { StyleSheet, Text } from 'react-native';

import ComponentPage, { PAGE_SOURCE } from '../components/ComponentPage';

const ALERTS = [
  {
    label: 'Show alert',
    show: () =>
      showGlassAlert('Explore new tools that will let your apps flourish.', undefined, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Accept' },
      ]),
  },
  {
    label: 'Delete alert',
    show: () =>
      showGlassAlert('Delete photo?', 'This photo will be deleted from all your devices.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive' },
      ]),
  },
];

export default function Alert() {
  return (
    <ComponentPage title="Alert" hint="Hold a button on the alert and drag">
      {ALERTS.map((alert) => (
        <AndroidGlassView
          key={alert.label}
          interactive
          backdropSource={PAGE_SOURCE}
          cornerRadius={999}
          accessibilityRole="button"
          onPress={alert.show}
          style={styles.button}>
          <Text style={styles.label}>{alert.label}</Text>
        </AndroidGlassView>
      ))}
    </ComponentPage>
  );
}

const styles = StyleSheet.create({
  button: { width: 220, height: 52, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '600', color: '#111' },
});
