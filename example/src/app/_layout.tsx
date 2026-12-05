import { GlassAlertHost } from 'expo-android-glass-view';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    // Glass alerts are drawn by the host, in the app's window, over everything below it.
    <GlassAlertHost>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} />
    </GlassAlertHost>
  );
}
