import * as React from 'react';

/** What a tab of `AndroidGlassTabs` knows about itself. */
export type GlassTabState = {
  /** This tab is the selected one. */
  selected: boolean;
  /** The bar is minimized (only the selected tab shows, in a circle). */
  minimized: boolean;
};

const GlassTabStateContext = React.createContext<GlassTabState | null>(null);

/**
 * The state of the tab this component is in: hide a label while the bar is minimized, bolden the
 * selected one. Null outside a tab of `AndroidGlassTabs`.
 */
export function useGlassTabState(): GlassTabState | null {
  return React.useContext(GlassTabStateContext);
}

export function GlassTabStateProvider({
  value,
  children,
}: {
  value: GlassTabState;
  children?: React.ReactNode;
}) {
  return <GlassTabStateContext.Provider value={value}>{children}</GlassTabStateContext.Provider>;
}
