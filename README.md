<p align="center">
  <img src="https://raw.githubusercontent.com/kagantemizkan/expo-android-glass-view/7614d4672724dc503eb67801822ce4eabadb9470/.github/assets/hero.png" alt="Liquid Glass for Android: expo-android-glass-view" width="1040" />
</p>

<p align="center">
  <img src="./.github/assets/logo.svg" alt="" width="96" />
</p>

# expo-android-glass-view

iOS 26 Liquid Glass for React Native on **Android**: a glass view, glass that melts together and
morphs, a tab bar with a droplet (and a ready one for React Navigation and expo-router), a
segmented control, a toggle, a slider and alerts. The glass bends what is behind it at the rim,
frosts it, tints it and catches the light. It is tuned against iOS 26's own glass
(`UIGlassEffect`) in light and dark.

**[Documentation](https://kagantemizkan.github.io/expo-android-glass-view/)** · **[Try the APK](https://github.com/kagantemizkan/expo-android-glass-view/releases/latest)** (open the link on an Android phone) · [Changelog](./CHANGELOG.md)

<p align="center">
  <img src="https://raw.githubusercontent.com/kagantemizkan/expo-android-glass-view/7614d4672724dc503eb67801822ce4eabadb9470/.github/assets/glasses.gif" alt="Glass views over moving colour dots: regular, clear, frosted, no refraction, tint and dark" width="360" />
  <img src="https://raw.githubusercontent.com/kagantemizkan/expo-android-glass-view/7614d4672724dc503eb67801822ce4eabadb9470/.github/assets/tabbar.gif" alt="The glass tab bar: tapping the tabs and scrubbing the droplet across them" width="360" />
</p>

## Platforms

| Device                                | What you get                                           |
| ------------------------------------- | ------------------------------------------------------ |
| Android 17 QPR (SDK 37.2) and newer   | Full glass over anything behind it, no setup           |
| Android 13 and newer, below 37.2      | Full glass over the content of a `GlassBackdropSource` |
| Android 12 and older                  | A flat surface in `fallbackColor`                      |
| Below 37.2 without a `backdropSource` | A flat surface in `fallbackColor`                      |
| iOS, web                              | Plain views with the same props, so shared code runs   |

It is a native module, so it needs a development build (it does not run in Expo Go) and the React Native New
Architecture. Built against Expo SDK 57 / React Native 0.86.

## Installation

```sh
npx expo install expo-android-glass-view
npx expo run:android
```

For bare React Native apps, [install Expo Modules](https://docs.expo.dev/bare/installing-expo-modules/) first.

## Quick start

Wrap what sits behind the glass in a `GlassBackdropSource`, give it a name, and point the glass
at that name. Put the glass next to the source, on top of it, never inside it.

```tsx
<View style={{ flex: 1 }}>
  <GlassBackdropSource name="screen" style={StyleSheet.absoluteFill}>
    <ScrollView>{/* photos, lists, anything */}</ScrollView>
  </GlassBackdropSource>

  <AndroidGlassView backdropSource="screen" cornerRadius={24} style={{ padding: 20 }}>
    <Text>On glass</Text>
  </AndroidGlassView>
</View>
```

On SDK 37.2 and newer, `backdropSource` is ignored and the glass sees the whole screen. Below
that, a glass without a source shows `fallbackColor`.

## Components

| Component                                                                                                               | What it is                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| [`AndroidGlassView`](https://kagantemizkan.github.io/expo-android-glass-view/components/glass-view/)                    | The glass: regular, clear and prominent; pressable; adaptive light and dark; continuous corners |
| [`AndroidGlassContainer`](https://kagantemizkan.github.io/expo-android-glass-view/components/container/)                | Glass views that melt together like liquid                                                      |
| [Morphing](https://kagantemizkan.github.io/expo-android-glass-view/components/morphing/)                                | `glassEffectId`: glass that grows out of and melts into its neighbours                          |
| [`AndroidGlassTabs`](https://kagantemizkan.github.io/expo-android-glass-view/components/tab-bar/)                       | A glass tab bar with a droplet, badges and minimizing on scroll                                 |
| [`GlassTabBar`](https://kagantemizkan.github.io/expo-android-glass-view/components/glass-tab-bar/)                      | A ready tab bar for React Navigation and expo-router                                            |
| [`AndroidGlassSegmentedControl`](https://kagantemizkan.github.io/expo-android-glass-view/components/segmented-control/) | iOS 26's segmented control                                                                      |
| [`AndroidGlassToggle`](https://kagantemizkan.github.io/expo-android-glass-view/components/toggle/)                      | iOS 26's switch with a glass thumb                                                              |
| [`AndroidGlassSlider`](https://kagantemizkan.github.io/expo-android-glass-view/components/slider/)                      | iOS 26's slider with a glass thumb                                                              |
| [Glass alerts](https://kagantemizkan.github.io/expo-android-glass-view/components/alerts/)                              | `showGlassAlert` / `GlassAlert`: iOS 26's alert on glass                                        |

Every prop, with recordings from a phone, is in the [documentation](https://kagantemizkan.github.io/expo-android-glass-view/).

## Credits and licenses

- The glass shader is ported from
  [arya3d/liquid-glass-webgpu](https://github.com/arya3d/liquid-glass-webgpu) (MIT).
- The press, drag and droplet behaviour follows the Backdrop Catalog sample components of
  [Kyant0/AndroidLiquidGlass](https://github.com/Kyant0/AndroidLiquidGlass) (Apache 2.0).

See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md). This package is licensed under Apache 2.0.

Android is a trademark of Google LLC. This project is not affiliated with or endorsed by Google.
