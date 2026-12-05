import { GlassAlert, showGlassAlert } from 'expo-android-glass-view';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DemoTitle, Photos, demoStyles } from '../lab/demo';

/** Glass alerts, drawn by the `GlassAlertHost` in the root layout. */
export default function AlertDemo() {
  const insets = useSafeAreaInsets();
  const [result, setResult] = useState('—');
  const [visible, setVisible] = useState(false);

  const items: { label: string; show: () => void }[] = [
    {
      label: 'Message, two buttons',
      show: () =>
        showGlassAlert('Explore new tools that will let your apps flourish.', undefined, [
          { text: 'Cancel', style: 'cancel', onPress: () => setResult('Cancel') },
          { text: 'Accept', onPress: () => setResult('Accept') },
        ]),
    },
    {
      label: 'Title and message, destructive',
      show: () =>
        showGlassAlert('Delete photo?', 'This photo will be deleted from all your devices.', [
          { text: 'Cancel', style: 'cancel', onPress: () => setResult('Cancel') },
          {
            text: 'Delete',
            style: 'destructive',
            isPreferred: true,
            onPress: () => setResult('Delete'),
          },
        ]),
    },
    {
      label: 'Three buttons (stacked)',
      show: () =>
        showGlassAlert('Save changes?', 'Your changes will be lost if you leave.', [
          { text: 'Save', onPress: () => setResult('Save') },
          { text: "Don't save", style: 'destructive', onPress: () => setResult("Don't save") },
          { text: 'Cancel', style: 'cancel', onPress: () => setResult('Cancel') },
        ]),
    },
    {
      label: 'One button, cancelable with back',
      show: () =>
        showGlassAlert('Saved', 'Your photo was added to the album.', undefined, {
          cancelable: true,
          onDismiss: () => setResult('dismissed with back'),
        }),
    },
    {
      label: 'Two alerts in a row (queued)',
      show: () => {
        showGlassAlert('First alert', 'The second one opens when this one closes.');
        showGlassAlert('Second alert');
      },
    },
    { label: 'Declarative <GlassAlert>', show: () => setVisible(true) },
  ];

  return (
    <View style={demoStyles.root}>
      <Photos />
      <DemoTitle top={insets.top}>Glass alerts</DemoTitle>
      <View style={[styles.list, { top: insets.top + 80 }]}>
        {items.map((item) => (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            onPress={item.show}
            style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}>
            <Text style={styles.itemText}>{item.label}</Text>
          </Pressable>
        ))}
        <Text style={demoStyles.label}>Last button: {result}</Text>
      </View>
      <GlassAlert
        visible={visible}
        title="Declarative"
        message="Controlled like Modal: the buttons set visible to false."
        buttons={[
          {
            text: 'Close',
            style: 'cancel',
            onPress: () => {
              setVisible(false);
              setResult('Close (declarative)');
            },
          },
          {
            text: 'OK',
            onPress: () => {
              setVisible(false);
              setResult('OK (declarative)');
            },
          },
        ]}
        onRequestClose={() => setVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { position: 'absolute', left: 20, right: 20, gap: 10 },
  item: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  itemPressed: { backgroundColor: 'rgba(0,0,0,0.75)' },
  itemText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
