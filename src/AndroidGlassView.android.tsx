import * as React from 'react';
import { processColor } from 'react-native';

import type { AndroidGlassViewProps, GlassTheme } from './AndroidGlassView.types';
import NativeView from './NativeAndroidGlassView';
import { GlassAppearanceProvider, useGlassTheme } from './appearance';
import { resolveCorners } from './corners';

type NativeProps = Omit<
  AndroidGlassViewProps,
  'tintColor' | 'fallbackColor' | 'cornerRadius' | 'theme' | 'onAppearanceChange'
> & {
  tintColor?: number | null;
  fallbackColor?: number | null;
  cornerRadius?: number;
  cornerRadii?: number[] | null;
  theme?: GlassTheme;
  adaptive?: boolean;
  onAppearanceChange?: ReturnType<typeof useGlassTheme>['onNativeAppearanceChange'];
};

const NativeAndroidGlassView = NativeView as React.ComponentType<NativeProps>;

function toNative(color: AndroidGlassViewProps['tintColor']) {
  const value = color == null ? null : processColor(color);
  return typeof value === 'number' ? value : null;
}

/** Liquid glass over whatever is behind it. */
export default function AndroidGlassView({
  tintColor,
  fallbackColor,
  cornerRadius,
  theme,
  onAppearanceChange,
  children,
  ...rest
}: AndroidGlassViewProps) {
  const corners = resolveCorners(cornerRadius);
  // A new list on every render would re-send the prop; keep one while the values are the same.
  const radiiKey = corners.cornerRadii?.join(',') ?? null;
  const cornerRadii = React.useMemo(
    () => (radiiKey == null ? null : radiiKey.split(',').map(Number)),
    [radiiKey]
  );
  const glassTheme = useGlassTheme(theme, onAppearanceChange);
  return (
    <NativeAndroidGlassView
      {...rest}
      cornerRadius={corners.cornerRadius}
      cornerRadii={cornerRadii}
      theme={glassTheme.nativeTheme}
      adaptive={glassTheme.adaptive}
      onAppearanceChange={glassTheme.onNativeAppearanceChange}
      tintColor={toNative(tintColor)}
      fallbackColor={toNative(fallbackColor)}>
      <GlassAppearanceProvider value={glassTheme.appearance}>{children}</GlassAppearanceProvider>
    </NativeAndroidGlassView>
  );
}
