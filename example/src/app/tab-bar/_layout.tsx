import { Ionicons } from '@expo/vector-icons';
import {
  AndroidGlassToggle,
  GLASS_TAB_BAR_SOURCE,
  GlassTabBar,
  GlassTabBarScreen,
  showGlassAlert,
} from 'expo-android-glass-view';
import { Tabs } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { BackHeader, HeaderLabel } from '../../components/ComponentPage';

/** expo-router's Tabs with the glass tab bar: minimizes while a list scrolls down. */
export default function TabBarLayout() {
  const [minimize, setMinimize] = useState(true);
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{ headerShown: false }}
        screenLayout={({ children }) => <GlassTabBarScreen>{children}</GlassTabBarScreen>}
        tabBar={(props) => (
          <GlassTabBar
            {...props}
            minimizeOnScroll={minimize}
            accessory={<Ionicons name="search" size={24} color="#111" />}
            accessoryAccessibilityLabel="Search"
            onAccessoryPress={() => showGlassAlert('Search', 'The accessory circle was tapped.')}
          />
        )}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="library"
          options={{
            title: 'Library',
            tabBarBadge: 3,
            tabBarIcon: ({ color, size }) => <Ionicons name="albums" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ color, size }) => <Ionicons name="settings" size={size} color={color} />,
          }}
        />
      </Tabs>
      <BackHeader
        title="Tab bar"
        source={GLASS_TAB_BAR_SOURCE}
        right={
          <>
            <HeaderLabel>Minimize</HeaderLabel>
            <AndroidGlassToggle
              backdropSource={GLASS_TAB_BAR_SOURCE}
              value={minimize}
              onValueChange={setMinimize}
              accessibilityLabel="Minimize on scroll"
            />
          </>
        }
      />
    </View>
  );
}
