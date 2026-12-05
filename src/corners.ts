import type { AndroidGlassViewProps } from './AndroidGlassView.types';

/**
 * `cornerRadius` for the native view: a number stays a number; per-corner radii become a list
 * (top-left, top-right, bottom-right, bottom-left), missing corners square.
 */
export function resolveCorners(cornerRadius: AndroidGlassViewProps['cornerRadius']): {
  cornerRadius?: number;
  cornerRadii: number[] | null;
} {
  if (cornerRadius == null || typeof cornerRadius === 'number') {
    return { cornerRadius, cornerRadii: null };
  }
  const { topLeft = 0, topRight = 0, bottomRight = 0, bottomLeft = 0 } = cornerRadius;
  return { cornerRadius: 0, cornerRadii: [topLeft, topRight, bottomRight, bottomLeft] };
}

/** The same corners as View styles (the iOS and web fallbacks). */
export function cornerStyle(cornerRadius: AndroidGlassViewProps['cornerRadius']) {
  if (cornerRadius == null || typeof cornerRadius === 'number') {
    return { borderRadius: cornerRadius };
  }
  return {
    borderTopLeftRadius: cornerRadius.topLeft ?? 0,
    borderTopRightRadius: cornerRadius.topRight ?? 0,
    borderBottomRightRadius: cornerRadius.bottomRight ?? 0,
    borderBottomLeftRadius: cornerRadius.bottomLeft ?? 0,
  };
}
