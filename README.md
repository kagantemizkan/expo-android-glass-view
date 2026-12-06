<p align="center">
  <img src="https://raw.githubusercontent.com/kagantemizkan/expo-android-glass-view/bf282bebb2e1de3305a7d86e926ea4781c687061/.github/assets/hero.png" alt="Liquid Glass for Android: expo-android-glass-view" width="1040" />
</p>

# expo-android-glass-view

iOS 26 Liquid Glass for React Native on **Android**: a glass view, glass that melts together, a
tab bar with a droplet (and a ready one for React Navigation and expo-router), a segmented
control, a toggle, a slider and alerts. The glass bends what is behind it at the rim, frosts it, tints it and
catches the light. It is tuned against iOS 26's own glass (`UIGlassEffect`) in light and dark.

On Android 17 QPR (SDK 37.2) and newer, the platform hands every view the pixels behind it.
On older devices, the glass draws the content you mark with `GlassBackdropSource` instead.

```tsx
import {
  AndroidGlassView,
  AndroidGlassContainer,
  AndroidGlassTabs,
  AndroidGlassSegmentedControl,
  AndroidGlassToggle,
  AndroidGlassSlider,
  GlassBackdropSource,
  GlassTabBar,
  GlassAlertHost,
  showGlassAlert,
  getBackdropInfo,
} from 'expo-android-glass-view';
```

**Try it:** the [latest release](https://github.com/kagantemizkan/expo-android-glass-view/releases/latest)
has an APK of the example app with every component. Open the link on an Android phone and
install it.

> [!NOTE]
> **2.0 is a rewrite.** The Jetpack Compose glass from 1.x is gone, and so are
> `AndroidGlassButton`, `AndroidGlassBottomTabs` / `AndroidGlassTab`, `AndroidGlassMenu` and the
> 1.x minimize-on-scroll helpers (the tab bar has new ones). See [Migrating from 1.x](#migrating-from-1x).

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

## `AndroidGlassView`

<img src="https://raw.githubusercontent.com/kagantemizkan/expo-android-glass-view/bf282bebb2e1de3305a7d86e926ea4781c687061/.github/assets/glasses.gif" alt="AndroidGlassView over moving colour dots: regular, clear, frosted, no refraction, tint and dark" width="480" />

A container: its children draw on top of the glass and stay fully interactive.

```tsx
<AndroidGlassView backdropSource="screen" cornerRadius={999} style={{ padding: 16 }}>
  <Text>Capsule</Text>
</AndroidGlassView>

<AndroidGlassView backdropSource="screen" glassEffectStyle="clear" theme="dark" />

<AndroidGlassView backdropSource="screen" interactive onPress={save} cornerRadius={999}>
  <Text>Save</Text>
</AndroidGlassView>
```

Accepts every `View` prop plus:

| Prop                 | Type                                      | Default            | Description                                                                                                                                              |
| -------------------- | ----------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `backdropSource`     | `string`                                  | —                  | Name of the `GlassBackdropSource` behind the glass. Needed below SDK 37.2, ignored on newer devices.                                                     |
| `cornerRadius`       | `number \| CornerRadii`                   | `0`                | Corner radius in dp, or one per corner (`{ topLeft, topRight, bottomRight, bottomLeft }`). Use a large value (e.g. `999`) for a capsule.                 |
| `cornerCurve`        | `"continuous" \| "circular"`              | `"continuous"`     | iOS's smooth corners, or circular arcs (see _Corners_).                                                                                                  |
| `glassEffectStyle`   | `"regular" \| "clear" \| "prominent"`     | `"regular"`        | `regular` is frosted with a surface tint; `clear` is lightly blurred and keeps the backdrop visible; `prominent` is filled with `tintColor` (see below). |
| `theme`              | `"light" \| "dark" \| "system" \| "auto"` | `"light"`          | Tint and fallback colours. `system` follows the app's colour scheme; `auto` follows what is behind the glass (see _Adaptive glass_).                     |
| `onAppearanceChange` | `(appearance: "light" \| "dark") => void` | —                  | Fired when an `auto` glass changes look.                                                                                                                 |
| `blurRadius`         | `number`                                  | from the style     | Blur in dp. Regular uses 5.2 on small glass and more on tall glass, like iOS; clear uses 2.5.                                                            |
| `refraction`         | `boolean`                                 | `true`             | The lens at the rim. `false` leaves blur and tint.                                                                                                       |
| `tintColor`          | `ColorValue`                              | from style + theme | Surface colour; its alpha is how strongly it covers the backdrop.                                                                                        |
| `fallbackColor`      | `ColorValue`                              | from `theme`       | Shown where there is no backdrop (see _Platforms_).                                                                                                      |
| `interactive`        | `boolean`                                 | `false`            | Pressable glass: it swells, leans towards the finger, lights up under it and springs back on release.                                                    |
| `onPress`            | `() => void`                              | —                  | Fired when a press on an `interactive` glass ends inside it.                                                                                             |
| `pressHighlight`     | `number`                                  | `1`                | How strongly a press lights up an `interactive` glass, 0–1. The glass also follows touches its children take (a button on a card). Android only.         |

Don't set `backgroundColor` on a glass view: it paints over the glass. Use `tintColor`.

### Adaptive glass

With `theme="auto"` the glass does what iOS's does: over dark content it takes the dark look, over
light content the light one, and it blends between them when the content behind it changes (a
list scrolling under a tab bar). Content on the glass reads the current look with
`useGlassAppearance()`:

```tsx
import { AndroidGlassView, useGlassAppearance } from 'expo-android-glass-view';

function Label({ children }: { children: string }) {
  const appearance = useGlassAppearance(); // 'light' | 'dark' (null outside a glass)
  return <Text style={{ color: appearance === 'dark' ? '#fff' : '#000' }}>{children}</Text>;
}

<AndroidGlassView backdropSource="screen" theme="auto" cornerRadius={24}>
  <Label>Follows the backdrop</Label>
</AndroidGlassView>;
```

- The glass measures its `backdropSource` (a small copy rendered off screen, at most four times a
  second while something draws, and once more when it stops). So `auto` needs a source on every
  Android version, also on 37.2+ where the glass itself does not.
- It keeps its look until the content clearly changes (two thresholds), so it does not flicker over
  mid-grey content.
- Until the first measurement, without a source, below Android 10, and on iOS and web, `auto` is
  `system`.

`AndroidGlassTabs` takes `theme="auto"` too; its droplet and accent follow the look.

### Prominent glass

iOS's `.glassProminent`, for the main action on a screen: the glass filled with `tintColor` (the
theme's accent blue by default), the backdrop faint behind it, with the same lens, rim and press as
the other styles. Put white content on it.

```tsx
<AndroidGlassView
  backdropSource="screen"
  glassEffectStyle="prominent"
  tintColor="#FF3B30"
  interactive
  onPress={save}
  cornerRadius={999}
  style={{ paddingHorizontal: 24, paddingVertical: 14 }}>
  <Text style={{ color: '#fff' }}>Save</Text>
</AndroidGlassView>
```

The tint covers 85% of the backdrop at full alpha. Where there is no backdrop (see _Platforms_),
it is a solid fill of the colour.

### Corners

Corners are continuous by default, like iOS (`.continuous`, CALayer `cornerCurve`): the curve
starts about 1.5 radii from the corner and eases into the edge, so there is no visible join where
a circular arc meets a straight side. The glass, its clip, its shadow and its fallback surface all
follow the same curve.

```tsx
<AndroidGlassView backdropSource="screen" cornerRadius={28} />                         // continuous
<AndroidGlassView backdropSource="screen" cornerRadius={28} cornerCurve="circular" />  // circular arc
<AndroidGlassView backdropSource="screen" cornerRadius={{ topLeft: 28, topRight: 28 }} />
```

Each corner is at most half the shorter side. A corner close to that (a capsule) has no room for
the longer curve and eases back to a circle, as on iOS, so `cornerRadius={999}` is still a capsule.
Below Android 11 the clip and shadow are a plain rounded rectangle; the glass itself needs
Android 13. On iOS and web the fallback view uses `borderRadius` (and `borderCurve` on iOS).

## `AndroidGlassContainer`

iOS's `GlassEffectContainer`: the glass views inside it are drawn as one glass, and where two come
close they melt together like liquid. As on iOS, two glass views start reaching for each other
within `spacing` and join when the gap between them is under half of it: first as an X at that
gap, then through a neck that widens as they come closer. Move them apart (with an animation, a
drag, a press that swells an `interactive` glass) and they pull apart again. The shapes were
measured against iOS 26 at several spacings, gaps and sizes, and the merged glass casts iOS's soft
shadow (13%, blurred 16.5dp, 8dp down).

```tsx
<AndroidGlassContainer
  backdropSource="screen"
  spacing={16}
  style={{ flexDirection: 'row', gap: 8 }}>
  <AndroidGlassView cornerRadius={999} interactive onPress={undo} style={{ width: 48, height: 48 }}>
    <Ionicons name="arrow-undo" size={22} />
  </AndroidGlassView>
  <AndroidGlassView cornerRadius={999} interactive onPress={redo} style={{ width: 48, height: 48 }}>
    <Ionicons name="arrow-redo" size={22} />
  </AndroidGlassView>
</AndroidGlassContainer>
```

The look is the container's: it takes `glassEffectStyle`, `blurRadius`, `tintColor`, `theme`
(glass views inside without a `theme` of their own follow it) and `backdropSource`. The glass views
inside give their shapes and keep their content and presses; their own look props are not used.

| Prop      | Type     | Default | Description                                                                          |
| --------- | -------- | ------- | ------------------------------------------------------------------------------------ |
| `spacing` | `number` | `0`     | dp, iOS's `spacing`: glass views join when the gap between them is under half of it. |

### Morphing

Give a glass view inside a container a `glassEffectId`, like iOS's `glassEffectID`, and it morphs:
added later, it grows out of its nearest neighbour; removed, it melts into its nearest neighbour;
moved by layout, it flows to its new place. Meanwhile the glass swells a little and its content
blurs, as on iOS 26 (timing and shapes measured against a `glassEffectID` split and merge).

```tsx
<AndroidGlassContainer
  backdropSource="screen"
  spacing={40}
  style={{ flexDirection: 'row', gap: 40 }}>
  <AndroidGlassView glassEffectId="pencil" cornerRadius={999} style={{ width: 64, height: 64 }}>
    <Ionicons name="pencil" size={28} color="#fff" />
  </AndroidGlassView>
  {erasing ? (
    <AndroidGlassView glassEffectId="eraser" cornerRadius={999} style={{ width: 64, height: 64 }}>
      <Ionicons name="bandage" size={28} color="#fff" />
    </AndroidGlassView>
  ) : null}
</AndroidGlassContainer>
```

- A removed glass stays on screen until it has melted; only its direct children keep drawing
  (deeper views are gone as React removes them).
- Glass views that are there when the container first draws don't morph in.
- Android only; on iOS use `glassEffectID` (expo-glass-effect, SwiftUI).

- Up to 8 glass views per container (a glass melting away counts); each uses its largest corner on
  all four.
- Only `AndroidGlassView`s join (at any depth inside); tab bars, segmented controls, toggles and
  sliders draw their own glass. Containers don't nest.
- The shadow is drawn inside the container: leave about 40dp around the glass views (or make the
  container fill the screen) so it isn't cut off. Clear glass casts none.
- Above a spacing of about the glass views' size, the reach is a little wider than iOS's (a smooth
  join is kept over an exact one).
- Where there is no backdrop (see _Platforms_), each glass view shows its own fallback.
- On iOS and web it is a plain view.

## `AndroidGlassTabs`

<img src="https://raw.githubusercontent.com/kagantemizkan/expo-android-glass-view/bf282bebb2e1de3305a7d86e926ea4781c687061/.github/assets/tabbar.gif" alt="AndroidGlassTabs: tapping the tabs and scrubbing the droplet across them" width="480" />

A glass tab bar. A droplet marks the selected tab: tap a tab, drag the droplet, or scrub across
the bar. Each child is one tab, and the tabs share the width equally.

```tsx
const [tab, setTab] = useState(0);

<AndroidGlassTabs
  backdropSource="screen"
  selectedIndex={tab}
  onTabSelected={setTab}
  style={{ position: 'absolute', left: 16, right: 16, bottom: 24 }}>
  {tabs.map((t) => (
    <View key={t.label} style={{ alignItems: 'center' }}>
      <Ionicons name={t.icon} size={24} />
      <Text>{t.label}</Text>
    </View>
  ))}
</AndroidGlassTabs>;
```

Takes the glass props of `AndroidGlassView`, except `interactive` and `onPress`, plus:

| Prop            | Type                      | Default      | Description                                                    |
| --------------- | ------------------------- | ------------ | -------------------------------------------------------------- |
| `selectedIndex` | `number`                  | —            | The selected tab. Without it, the bar keeps its own selection. |
| `onTabSelected` | `(index: number) => void` | —            | Fired when the user taps a tab or drops the droplet on one.    |
| `accentColor`   | `ColorValue`              | from `theme` | Colour of the selected tab's content under the droplet.        |

The bar is a 64dp capsule with a 4dp inset by default. The pressed droplet swells past the bar,
so leave a little room around it.

| Prop                          | Type                           | Default | Description                                                                                                                                                                   |
| ----------------------------- | ------------------------------ | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `minimized`                   | `boolean`                      | `false` | iOS 26's minimized bar (see below).                                                                                                                                           |
| `badges`                      | `(string \| number \| null)[]` | —       | A red badge per tab at the top right of its content, never tinted by the selection, like iOS's `badgeValue`. `null` or `''`: none. `GlassTabBar` fills it from `tabBarBadge`. |
| `onMinimizedPress`            | `() => void`                   | —       | Fired when the minimized circle is tapped: expand the bar here.                                                                                                               |
| `accessory`                   | `ReactNode`                    | —       | A separate glass circle at the trailing end, like iOS's search tab.                                                                                                           |
| `onAccessoryPress`            | `() => void`                   | —       | Fired when the accessory is tapped.                                                                                                                                           |
| `accessoryAccessibilityLabel` | `string`                       | —       | The accessory's label for screen readers.                                                                                                                                     |

### Minimizing on scroll

Like iOS's `tabBarMinimizeBehavior(.onScrollDown)`: scrolling a list down shrinks the glass to a
circle at the leading edge holding the selected tab, and the other tabs fade out; scrolling up,
reaching the top or tapping the circle brings the bar back. Only the glass and the tabs move, the
bar does not lay out again. Tabs hide their labels while minimized with `useGlassTabState()`.

```tsx
import {
  AndroidGlassTabs,
  setGlassTabBarMinimized,
  useGlassTabBarMinimized,
  useGlassTabBarScrollHandler,
  useGlassTabState,
} from 'expo-android-glass-view';

function Screen() {
  const onScroll = useGlassTabBarScrollHandler();
  return <FlatList onScroll={onScroll} scrollEventThrottle={16} /* … */ />;
}

function Tab({ icon, label }: { icon: string; label: string }) {
  const state = useGlassTabState();
  return (
    <View style={{ alignItems: 'center' }}>
      <Ionicons name={icon} size={24} />
      {state?.minimized ? null : <Text>{label}</Text>}
    </View>
  );
}

const minimized = useGlassTabBarMinimized();
<AndroidGlassTabs
  backdropSource="screen"
  minimized={minimized}
  onMinimizedPress={() => setGlassTabBarMinimized(false)}
  accessory={<Ionicons name="search" size={24} />}
  onAccessoryPress={openSearch}
  /* … */
/>;
```

With an `accessory`, `style` places the row of the bar and the circle; the minimized circle stays
at the leading edge and the accessory at the trailing one.

## `GlassTabBar` (React Navigation and expo-router)

A ready tab bar for React Navigation's bottom tabs and expo-router's `Tabs`, with minimizing on
scroll built in. It reads each route's standard options: `tabBarIcon`, `tabBarLabel` (or `title`),
`tabBarActiveTintColor` / `tabBarInactiveTintColor`, `tabBarBadge`, `tabBarAccessibilityLabel`,
`tabBarButtonTestID`. Routes hidden with `tabBarItemStyle: { display: 'none' }` (expo-router's
`href: null`) are left out, and `tabPress` listeners can still prevent a switch.

```tsx
import { GlassTabBar, GlassTabBarScreen } from 'expo-android-glass-view';
import { Tabs } from 'expo-router';

export default function Layout() {
  return (
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} theme="auto" />}
      // What the glass shows below SDK 37.2 (and what theme="auto" measures).
      screenLayout={({ children }) => <GlassTabBarScreen>{children}</GlassTabBarScreen>}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color, size }) => /* … */ }} />
    </Tabs>
  );
}
```

The bar floats over the screens, 16dp from the sides and `GLASS_TAB_BAR_BOTTOM_GAP` above the
bottom inset. Give scrolling content `GLASS_TAB_BAR_HEIGHT + GLASS_TAB_BAR_BOTTOM_GAP` plus the
bottom inset of bottom padding, and `onScroll={useGlassTabBarScrollHandler()}` to minimize it.
Options: `theme`, `glassEffectStyle`, `tintColor`, `accessory` / `onAccessoryPress` /
`accessoryAccessibilityLabel`, `backdropSource` (default `GLASS_TAB_BAR_SOURCE`),
`minimizeOnScroll` (default true) and `style`. Long presses are not reported.

## `AndroidGlassSegmentedControl`

A glass segmented control, like iOS 26's: a glass track with an opaque thumb (white, dark grey in
the dark look) under the selected segment. Tap a segment, drag the thumb or scrub across; while
pressed, the thumb turns into a glass lens that magnifies the segment under it.

```tsx
const [unit, setUnit] = useState(0);

<AndroidGlassSegmentedControl
  backdropSource="screen"
  values={['Day', 'Week', 'Month']}
  selectedIndex={unit}
  onSegmentSelected={setUnit}
/>;
```

For icons or custom content, pass one child per segment instead of `values` (read the look with
`useGlassAppearance()` to colour it).

Takes the glass props of `AndroidGlassView`, except `interactive` and `onPress`, plus:

| Prop                | Type                      | Default | Description                                                    |
| ------------------- | ------------------------- | ------- | -------------------------------------------------------------- |
| `values`            | `string[]`                | —       | Segment labels (13pt, black on light glass, white on dark).    |
| `selectedIndex`     | `number`                  | —       | The selected segment. Without it, the control keeps its own.   |
| `onSegmentSelected` | `(index: number) => void` | —       | Fired when the user taps a segment or drops the thumb on one.  |
| `accentColor`       | `ColorValue`              | —       | Colour the selected segment's content takes. Default: its own. |

It is 36dp tall with a 2dp inset by default; segments share the width equally. The pressed thumb
swells a little past the track, so leave a few dp around it.

## `AndroidGlassToggle`

<img src="https://raw.githubusercontent.com/kagantemizkan/expo-android-glass-view/bf282bebb2e1de3305a7d86e926ea4781c687061/.github/assets/toggles.gif" alt="AndroidGlassToggle switching on and off" width="480" />

```tsx
<AndroidGlassToggle backdropSource="screen" value={on} onValueChange={setOn} />
```

| Prop             | Type                       | Default      | Description                                            |
| ---------------- | -------------------------- | ------------ | ------------------------------------------------------ |
| `value`          | `boolean`                  | `false`      | Controlled value.                                      |
| `onValueChange`  | `(value: boolean) => void` | —            | Fired on a tap, or when a drag ends on the other side. |
| `theme`          | `"light" \| "dark"`        | `"light"`    | Default colours.                                       |
| `accentColor`    | `ColorValue`               | iOS green    | Track colour when on.                                  |
| `trackColor`     | `ColorValue`               | from `theme` | Track colour when off.                                 |
| `backdropSource` | `string`                   | —            | What the pressed thumb's lens bends, below SDK 37.2.   |

## `AndroidGlassSlider`

<img src="https://raw.githubusercontent.com/kagantemizkan/expo-android-glass-view/bf282bebb2e1de3305a7d86e926ea4781c687061/.github/assets/sliders.gif" alt="AndroidGlassSlider: the glass thumb while dragging" width="480" />

```tsx
<AndroidGlassSlider
  backdropSource="screen"
  value={volume}
  onValueChange={setVolume}
  onSlidingComplete={save}
/>
```

| Prop                | Type                      | Default      | Description                                          |
| ------------------- | ------------------------- | ------------ | ---------------------------------------------------- |
| `value`             | `number`                  | `0`          | Controlled value.                                    |
| `minimumValue`      | `number`                  | `0`          |                                                      |
| `maximumValue`      | `number`                  | `1`          |                                                      |
| `onValueChange`     | `(value: number) => void` | —            | Called continuously while sliding.                   |
| `onSlidingComplete` | `(value: number) => void` | —            | Called once, when the finger lifts.                  |
| `theme`             | `"light" \| "dark"`       | `"light"`    | Default colours.                                     |
| `accentColor`       | `ColorValue`              | from `theme` | Filled part of the track.                            |
| `trackColor`        | `ColorValue`              | from `theme` | Empty part of the track.                             |
| `backdropSource`    | `string`                  | —            | What the pressed thumb's lens bends, below SDK 37.2. |

The slider ignores values the app echoes back after the finger lifts, so a controlled slider
does not jump back to an older value.

## Glass alerts

iOS 26's alert: a glass card over a dimmed screen, two capsule buttons side by side (more stack).
Like iOS, the whole card swells and stretches towards the finger while a button is held, the held
button lights up, and the card turns light or dark by what is behind it.

React Native's `Modal` is a window of its own, which glass can't see through, so the alerts are
drawn in the app's window by a host. Put it around the app, inside your providers and outside the
navigator:

```tsx
import { GlassAlertHost, showGlassAlert } from 'expo-android-glass-view';

export default function App() {
  return (
    <GlassAlertHost>
      <Navigation />
    </GlassAlertHost>
  );
}

showGlassAlert('Explore new tools that will let your apps flourish.', undefined, [
  { text: 'Cancel', style: 'cancel' },
  { text: 'Accept', onPress: accept },
]);
```

`showGlassAlert(title, message?, buttons?, options?)` takes `Alert.alert`'s arguments. On iOS,
whose system alert is Liquid Glass already, and when no host is mounted, it calls `Alert.alert`.
Alerts queue: the next one opens when the current one closes. A button closes the alert, then
runs its `onPress`.

| Button field  | Type                                     | Description                                                                                              |
| ------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `text`        | `string`                                 | Default `"OK"`.                                                                                          |
| `onPress`     | `() => void`                             | Runs after the alert closed.                                                                             |
| `style`       | `"default" \| "cancel" \| "destructive"` | `cancel` is also Android's back button; `destructive` is red.                                            |
| `isPreferred` | `boolean`                                | The main action, filled with the accent colour (red when `destructive`). The others are grey, as on iOS. |

| Option       | Type             | Description                                                      |
| ------------ | ---------------- | ---------------------------------------------------------------- |
| `cancelable` | `boolean`        | Back closes an alert that has no `cancel` button. Default false. |
| `onDismiss`  | `() => void`     | Fired when back closed it that way.                              |
| `theme`      | `GlassViewTheme` | Default: the host's `theme` (`"auto"` unless set).               |

`<GlassAlert visible title message buttons onRequestClose theme />` is the declarative form,
controlled like `Modal`: its buttons don't close it, set `visible` to false in their `onPress`;
`onRequestClose` is Android's back when there is no `cancel` button. Inside a host it shows there
(on iOS too, with the plain fallback card); without one it opens a `Modal`, where the glass has
nothing behind it and shows its plain colour below SDK 37.2.

The host is a `GlassBackdropSource` named `GLASS_ALERT_SOURCE`, so the card shows the app below
SDK 37.2. While an alert is open, screen readers stay in it.

## `GlassBackdropSource`

Marks the content that glass views show below SDK 37.2.

| Prop   | Type     | Description                                   |
| ------ | -------- | --------------------------------------------- |
| `name` | `string` | The name glass views use in `backdropSource`. |

Plus every `View` prop. One source can serve any number of glass views. A glass inside its own
source would draw itself, so it shows nothing: keep glass views outside it.

## `useGlassAppearance()`

```ts
const appearance = useGlassAppearance(); // 'light' | 'dark' | null
```

The look of the nearest glass view above the component (`AndroidGlassView` or a tab of
`AndroidGlassTabs`): its fixed theme, the colour scheme for `system`, or the measured look for
`auto`. Null outside a glass.

## `getBackdropInfo()`

```ts
const { supported, sdkFull } = getBackdropInfo();
```

`supported` is true where the platform supplies the backdrop (SDK 37.2+); `sdkFull` is the
Android version, e.g. `"36.0"`. On iOS and web, `supported` is false.

## How it works

- **SDK 37.2 and newer:** each glass view gets a `RenderEffect` through
  `View.setBackdropRenderEffect`, and the system runs it on the pixels behind the view.
- **API 33 up to SDK 37.2:** `GlassBackdropSource` records its children into a `RenderNode` each
  time it draws. That node references the children's display lists rather than copying pixels,
  so a scrolling list or an animation behind the glass shows up without being recorded again.
  Each glass view draws the part of that node under itself into a node of its own and puts the
  effect on it.
- **The glass:** a blur, then an AGSL port of
  [arya3d/liquid-glass-webgpu](https://github.com/arya3d/liquid-glass-webgpu): the lens at the
  rim (a reflection across the glass's height, like a cylinder), a small colour split,
  saturation, the surface tint, a rim ring and Fresnel light. The presets were fitted to iOS 26
  pixels over the same backdrops.
- **Press:** `interactive` glass, the toggle and slider thumbs and the tab droplet follow the
  press behaviour of Kyant's LiquidButton and DampedDragAnimation: they swell, stretch in the
  direction of travel and settle with a spring.

## Performance

- Nothing redraws while nothing moves.
- Frosted glass blurs a quarter-size copy of its backdrop and scales it back up: a blurred image
  loses nothing at the lower resolution. Clear glass keeps the full size, because its lens
  magnifies detail at the rim.
- In the flat interior of the glass, the shader takes one sample instead of four.
- Shaders are compiled once and reused.

Glass costs GPU time on every frame where what is behind it changes, for example during a fast
scroll. On low-end devices, keep the number of glass views on screen moderate.

## Migrating from 1.x

| 1.x                                                                                                                                             | 2.0                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Glass sees the window without setup                                                                                                             | Below SDK 37.2, wrap the content in `GlassBackdropSource` and set `backdropSource`               |
| `AndroidGlassButton`                                                                                                                            | `AndroidGlassView` with `interactive` and `onPress`, its content as children                     |
| `AndroidGlassBottomTabs` + `AndroidGlassTab`                                                                                                    | `AndroidGlassTabs` with plain views as tabs                                                      |
| `AndroidGlassMenu`, `AndroidGlassMenuProvider`                                                                                                  | Removed: use a JS menu or the platform menu                                                      |
| `MinimizeOnScrollProvider` and its hooks                                                                                                        | Removed                                                                                          |
| `blurGradient`, `refractionHeight`, `refractionAmount`, `chromaticAberration`, `depthEffect`, `vibrancy`, `highlight`, `shadow`, `surfaceColor` | Replaced by `glassEffectStyle` (`regular` / `clear`), `refraction`, `blurRadius` and `tintColor` |

2.0 has no Jetpack Compose dependency. Rebuild the Android app or development client after
upgrading.

## Credits and licenses

- The glass shader is ported from
  [arya3d/liquid-glass-webgpu](https://github.com/arya3d/liquid-glass-webgpu) (MIT).
- The press, drag and droplet behaviour follows the Backdrop Catalog sample components of
  [Kyant0/AndroidLiquidGlass](https://github.com/Kyant0/AndroidLiquidGlass) (Apache 2.0).

See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md). This package is licensed under Apache 2.0.
