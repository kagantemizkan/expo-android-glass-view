import * as React from 'react';
import { useColorScheme } from 'react-native';

import type { GlassAppearance, GlassViewTheme } from './AndroidGlassView.types';

const GlassAppearanceContext = React.createContext<GlassAppearance | null>(null);

/** The look of the container a glass view is in: its members follow it unless given a theme. */
const ContainerAppearanceContext = React.createContext<GlassAppearance | null>(null);

export function ContainerAppearanceProvider({
  value,
  children,
}: {
  value: GlassAppearance;
  children?: React.ReactNode;
}) {
  return (
    <ContainerAppearanceContext.Provider value={value}>
      {children}
    </ContainerAppearanceContext.Provider>
  );
}

/**
 * The look of the nearest glass view above: `light` or `dark`. Use it to colour content on an
 * `auto` or `system` glass (dark text on light glass, white text on dark glass). Null outside a
 * glass view.
 */
export function useGlassAppearance(): GlassAppearance | null {
  return React.useContext(GlassAppearanceContext);
}

export function GlassAppearanceProvider({
  value,
  children,
}: {
  value: GlassAppearance;
  children?: React.ReactNode;
}) {
  return (
    <GlassAppearanceContext.Provider value={value}>{children}</GlassAppearanceContext.Provider>
  );
}

type NativeAppearanceEvent = { nativeEvent: { appearance: GlassAppearance; luminance: number } };

/**
 * Resolves a glass view's `theme`: what the native view gets (`light` / `dark`, plus `adaptive`
 * for `auto`), and the look its children see.
 */
export function useGlassTheme(
  theme: GlassViewTheme | undefined,
  onAppearanceChange: ((appearance: GlassAppearance) => void) | undefined
) {
  const scheme = useColorScheme();
  const container = React.useContext(ContainerAppearanceContext);
  // In a container, a glass without a theme of its own takes the container's look.
  const requested = theme ?? container ?? 'light';
  const base: GlassAppearance =
    requested === 'light' || requested === 'dark'
      ? requested
      : scheme === 'dark'
        ? 'dark'
        : 'light';
  const adaptive = requested === 'auto';
  const [measured, setMeasured] = React.useState<GlassAppearance | null>(null);
  const onNativeAppearanceChange = React.useCallback(
    (event: NativeAppearanceEvent) => {
      setMeasured(event.nativeEvent.appearance);
      onAppearanceChange?.(event.nativeEvent.appearance);
    },
    [onAppearanceChange]
  );
  return {
    nativeTheme: base,
    adaptive,
    appearance: adaptive ? (measured ?? base) : base,
    onNativeAppearanceChange,
  };
}
