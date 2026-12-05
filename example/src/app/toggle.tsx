import { AndroidGlassToggle } from 'expo-android-glass-view';
import { useState } from 'react';

import ComponentPage, { PAGE_SOURCE } from '../components/ComponentPage';

export default function Toggle() {
  const [on, setOn] = useState(true);
  return (
    <ComponentPage title="Toggle" hint="Tap it, or drag the thumb">
      <AndroidGlassToggle backdropSource={PAGE_SOURCE} value={on} onValueChange={setOn} />
    </ComponentPage>
  );
}
