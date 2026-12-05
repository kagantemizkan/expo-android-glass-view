import { requireNativeView } from 'expo';
import type * as React from 'react';
import { processColor } from 'react-native';

import type { AndroidGlassContainerProps, GlassTheme } from './AndroidGlassView.types';
import { ContainerAppearanceProvider, GlassAppearanceProvider, useGlassTheme } from './appearance';

type NativeProps = Omit<
  AndroidGlassContainerProps,
  'tintColor' | 'theme' | 'onAppearanceChange'
> & {
  tintColor?: number | null;
  theme?: GlassTheme;
  adaptive?: boolean;
  onAppearanceChange?: ReturnType<typeof useGlassTheme>['onNativeAppearanceChange'];
};

const NativeAndroidGlassContainer: React.ComponentType<NativeProps> = requireNativeView(
  'ExpoAndroidGlassView',
  'AndroidGlassContainer'
);

/**
 * Draws the glass views inside it as one glass: where two come closer than `spacing` they melt
 * together, like iOS's `GlassEffectContainer`. The look (style, tint, theme, blur, backdrop source)
 * is the container's; the glass views inside only give their shapes and keep their content.
 */
export default function AndroidGlassContainer({
  tintColor,
  theme,
  onAppearanceChange,
  children,
  ...rest
}: AndroidGlassContainerProps) {
  const glassTheme = useGlassTheme(theme, onAppearanceChange);
  const tint = tintColor == null ? null : processColor(tintColor);
  return (
    <NativeAndroidGlassContainer
      {...rest}
      theme={glassTheme.nativeTheme}
      adaptive={glassTheme.adaptive}
      onAppearanceChange={glassTheme.onNativeAppearanceChange}
      tintColor={typeof tint === 'number' ? tint : null}>
      <ContainerAppearanceProvider value={glassTheme.appearance}>
        <GlassAppearanceProvider value={glassTheme.appearance}>{children}</GlassAppearanceProvider>
      </ContainerAppearanceProvider>
    </NativeAndroidGlassContainer>
  );
}
