import { View } from 'react-native';

import type { AndroidGlassContainerProps } from './AndroidGlassView.types';
import { ContainerAppearanceProvider, GlassAppearanceProvider, useGlassTheme } from './appearance';

// iOS and web: a plain view; the glass views inside draw their own fallback.
export default function AndroidGlassContainer({
  theme,
  onAppearanceChange,
  spacing: _spacing,
  glassEffectStyle: _glassEffectStyle,
  blurRadius: _blurRadius,
  tintColor: _tintColor,
  backdropSource: _backdropSource,
  children,
  ...rest
}: AndroidGlassContainerProps) {
  const { appearance } = useGlassTheme(theme === 'auto' ? 'system' : theme, onAppearanceChange);
  return (
    <View {...rest}>
      <ContainerAppearanceProvider value={appearance}>
        <GlassAppearanceProvider value={appearance}>{children}</GlassAppearanceProvider>
      </ContainerAppearanceProvider>
    </View>
  );
}
