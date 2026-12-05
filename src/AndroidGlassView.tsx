import { Platform, Pressable, View } from 'react-native';

import type { AndroidGlassViewProps } from './AndroidGlassView.types';
import { cornerStyle } from './corners';

// iOS and web: a plain view with the same API, coloured with the tint (or the fallback colour).
export default function AndroidGlassView({
  cornerRadius,
  cornerCurve = 'continuous',
  tintColor,
  fallbackColor,
  theme,
  glassEffectStyle,
  interactive,
  onPress,
  style,
  ...rest
}: AndroidGlassViewProps) {
  const surface = {
    ...cornerStyle(cornerRadius),
    // iOS draws continuous corners itself; web has no equivalent.
    ...(Platform.OS === 'ios' ? { borderCurve: cornerCurve } : null),
    backgroundColor:
      glassEffectStyle === 'prominent'
        ? (tintColor ?? (theme === 'dark' ? '#0091FF' : '#0088FF'))
        : (tintColor ??
          fallbackColor ??
          (theme === 'dark' ? 'rgba(28,28,30,0.8)' : 'rgba(242,242,247,0.8)')),
  };
  if (interactive) {
    return <Pressable {...rest} onPress={onPress} style={[surface, style]} />;
  }
  return <View {...rest} style={[surface, style]} />;
}
