import {
  GLASS_TAB_BAR_BOTTOM_GAP,
  GLASS_TAB_BAR_HEIGHT,
  useGlassTabBarScrollHandler,
} from 'expo-android-glass-view';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DemoTitle, Photos, demoStyles } from './demo';

/** A tab's photos: scroll down to minimize the bar, up (or to the top) to expand it. */
export default function TabScreen({ title }: { title: string }) {
  const insets = useSafeAreaInsets();
  const onScroll = useGlassTabBarScrollHandler();
  return (
    <View style={demoStyles.root}>
      <Photos
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingBottom: GLASS_TAB_BAR_HEIGHT + GLASS_TAB_BAR_BOTTOM_GAP + insets.bottom + 16,
        }}
      />
      <DemoTitle top={insets.top}>{title}</DemoTitle>
    </View>
  );
}
