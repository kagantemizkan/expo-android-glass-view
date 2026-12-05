import * as React from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

/**
 * Whether the glass tab bar is minimized: one value for the app (there is one tab bar), shared by
 * the screens that scroll and the bar that shows it.
 */
let minimized = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Minimizes or expands the glass tab bar (`GlassTabBar`, or yours via `useGlassTabBarMinimized`). */
export function setGlassTabBarMinimized(value: boolean) {
  if (value === minimized) return;
  minimized = value;
  listeners.forEach((listener) => listener());
}

/** Whether the glass tab bar is minimized; pass it to `AndroidGlassTabs`'s `minimized`. */
export function useGlassTabBarMinimized(): boolean {
  return React.useSyncExternalStore(
    subscribe,
    () => minimized,
    () => minimized
  );
}

/** Scrolled this far in one direction before the bar changes. */
const DISTANCE = 24;
/** Near the top, the bar is always expanded. */
const TOP = 24;

type ScrollHandler = (event: NativeSyntheticEvent<NativeScrollEvent>) => void;

/**
 * An `onScroll` for a list under the tab bar: scrolling down minimizes the bar, scrolling up or
 * reaching the top expands it, like iOS's `tabBarMinimizeBehavior(.onScrollDown)`. Calls
 * [onScroll] first. Use it with `scrollEventThrottle={16}`.
 */
export function useGlassTabBarScrollHandler(onScroll?: ScrollHandler): ScrollHandler {
  const last = React.useRef(0);
  const anchor = React.useRef(0);
  const direction = React.useRef(0);
  return React.useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      onScroll?.(event);
      const y = event.nativeEvent.contentOffset.y;
      const step = Math.sign(y - last.current);
      // A change of direction starts measuring the distance again from there.
      if (step !== 0 && step !== direction.current) {
        direction.current = step;
        anchor.current = last.current;
      }
      last.current = y;
      if (y <= TOP) {
        setGlassTabBarMinimized(false);
      } else if (direction.current > 0 && y - anchor.current > DISTANCE) {
        setGlassTabBarMinimized(true);
      } else if (direction.current < 0 && anchor.current - y > DISTANCE) {
        setGlassTabBarMinimized(false);
      }
    },
    [onScroll]
  );
}
