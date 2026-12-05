import * as React from 'react';
import { processColor } from 'react-native';

import type { AndroidGlassViewProps } from './AndroidGlassView.types';
import NativeView from './NativeAndroidGlassView';
import { resolveCorners } from './corners';

type NativeProps = Omit<AndroidGlassViewProps, 'tintColor' | 'fallbackColor' | 'cornerRadius'> & {
  tintColor?: number | null;
  fallbackColor?: number | null;
  cornerRadius?: number;
  cornerRadii?: number[] | null;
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
  ...rest
}: AndroidGlassViewProps) {
  const corners = resolveCorners(cornerRadius);
  // A new list on every render would re-send the prop; keep one while the values are the same.
  const radiiKey = corners.cornerRadii?.join(',') ?? null;
  const cornerRadii = React.useMemo(
    () => (radiiKey == null ? null : radiiKey.split(',').map(Number)),
    [radiiKey]
  );
  return (
    <NativeAndroidGlassView
      {...rest}
      cornerRadius={corners.cornerRadius}
      cornerRadii={cornerRadii}
      tintColor={toNative(tintColor)}
      fallbackColor={toNative(fallbackColor)}
    />
  );
}
