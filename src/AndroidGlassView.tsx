import { Platform, Pressable, View } from 'react-native';

import type { AndroidGlassViewProps } from './AndroidGlassView.types';
import { GlassAppearanceProvider, useGlassTheme } from './appearance';
import { cornerStyle } from './corners';

// iOS and web: a plain view with the same API, coloured with the tint (or the fallback colour).
export default function AndroidGlassView({
  cornerRadius,
  cornerCurve = 'continuous',
  tintColor,
  fallbackColor,
  theme,
  onAppearanceChange,
  glassEffectStyle,
  interactive,
  onPress,
  pressHighlight: _pressHighlight,
  glassEffectId: _glassEffectId,
  style,
  children,
  ...rest
}: AndroidGlassViewProps) {
  // No backdrop to measure here: `auto` follows the colour scheme, like `system`.
  const { appearance } = useGlassTheme(theme === 'auto' ? 'system' : theme, onAppearanceChange);
  const dark = appearance === 'dark';
  const surface = {
    ...cornerStyle(cornerRadius),
    // iOS draws continuous corners itself; web has no equivalent.
    ...(Platform.OS === 'ios' ? { borderCurve: cornerCurve } : null),
    backgroundColor:
      glassEffectStyle === 'prominent'
        ? (tintColor ?? (dark ? '#0091FF' : '#0088FF'))
        : (tintColor ?? fallbackColor ?? (dark ? 'rgba(28,28,30,0.8)' : 'rgba(242,242,247,0.8)')),
  };
  const content = <GlassAppearanceProvider value={appearance}>{children}</GlassAppearanceProvider>;
  if (interactive) {
    return (
      <Pressable {...rest} onPress={onPress} style={[surface, style]}>
        {content}
      </Pressable>
    );
  }
  return (
    <View {...rest} style={[surface, style]}>
      {content}
    </View>
  );
}
