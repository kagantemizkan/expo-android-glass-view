import * as React from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';

import AndroidGlassView from './AndroidGlassView';
import type { GlassAppearance, GlassViewTheme } from './AndroidGlassView.types';
import GlassBackdropSource from './GlassBackdropSource';
import { useGlassAppearance } from './appearance';

/** The backdrop source `GlassAlertHost` names and its alerts read. */
export const GLASS_ALERT_SOURCE = 'glass-alert';

export type GlassAlertButton = {
  text?: string;
  onPress?: () => void;
  /** Like `Alert.alert`: `cancel` is also what Android's back button presses. Default `default`. */
  style?: 'default' | 'cancel' | 'destructive';
  /**
   * The main action, filled with the accent colour (red for `destructive`). Without one, the
   * last `default` button is the main action when there is a `cancel` button next to it.
   */
  isPreferred?: boolean;
};

export type GlassAlertOptions = {
  /** Android back closes an alert without a `cancel` button. Default false, like `Alert.alert`. */
  cancelable?: boolean;
  /** Fired when back closes an alert without pressing a button. */
  onDismiss?: () => void;
  /** Default: the host's theme. */
  theme?: GlassViewTheme;
};

type Entry = {
  id: number;
  title?: string;
  message?: string;
  buttons: GlassAlertButton[];
  options: GlassAlertOptions;
  /** `GlassAlert`: the parent closes it with `visible`; buttons don't close it. */
  controlled: boolean;
  onRequestClose?: () => void;
  closing: boolean;
  /** Runs once the closing animation is over. */
  afterClose?: () => void;
};

// One queue for the app: the host shows the first alert, the next one after it closes.
let entries: Entry[] = [];
let nextId = 1;
let hosts = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function upsert(entry: Entry) {
  const index = entries.findIndex((item) => item.id === entry.id);
  entries =
    index === -1 ? [...entries, entry] : entries.map((item, i) => (i === index ? entry : item));
  emit();
}

function requestClose(id: number, afterClose?: () => void) {
  const entry = entries.find((item) => item.id === id);
  if (!entry || entry.closing) return;
  upsert({ ...entry, closing: true, afterClose });
}

function remove(id: number) {
  const entry = entries.find((item) => item.id === id);
  if (!entry) return;
  entries = entries.filter((item) => item.id !== id);
  emit();
  entry.afterClose?.();
}

/**
 * Shows a glass alert, with `Alert.alert`'s arguments. Needs a `GlassAlertHost` around the app;
 * without one, and on iOS (where the system alert is Liquid Glass already), it calls
 * `Alert.alert`. Alerts queue: the next one shows when the current one closes.
 */
export function showGlassAlert(
  title: string,
  message?: string,
  buttons?: GlassAlertButton[],
  options?: GlassAlertOptions
) {
  if (Platform.OS === 'ios' || hosts === 0) {
    Alert.alert(title, message, buttons, {
      cancelable: options?.cancelable,
      onDismiss: options?.onDismiss,
    });
    return;
  }
  upsert({
    id: nextId++,
    title,
    message,
    buttons: buttons?.length ? buttons : [{ text: 'OK' }],
    options: options ?? {},
    controlled: false,
    closing: false,
  });
}

const HostContext = React.createContext<GlassViewTheme | null>(null);

export type GlassAlertHostProps = {
  /**
   * The alerts' glass theme. Default `auto`: like iOS 26's alert, the glass turns light or dark
   * by what is behind it, not by the system setting.
   */
  theme?: GlassViewTheme;
  children?: React.ReactNode;
};

/**
 * Put it around the app (inside the providers, outside the navigator). It is the backdrop the
 * alerts' glass shows below Android 17 QPR (SDK 37.2), and it draws them in the same window as
 * the app: React Native's `Modal` is a window of its own, which the glass can't see through.
 */
export function GlassAlertHost({ theme = 'auto', children }: GlassAlertHostProps) {
  React.useEffect(() => {
    hosts += 1;
    return () => {
      hosts -= 1;
    };
  }, []);
  const queue = React.useSyncExternalStore(
    subscribe,
    () => entries,
    () => entries
  );
  const current = queue[0];
  return (
    <HostContext.Provider value={theme}>
      <View style={styles.fill}>
        <GlassBackdropSource
          name={GLASS_ALERT_SOURCE}
          style={styles.fill}
          // Screen readers stay in the alert while it is open.
          importantForAccessibility={current ? 'no-hide-descendants' : 'auto'}
          accessibilityElementsHidden={!!current}>
          {children}
        </GlassBackdropSource>
        {current ? (
          <AlertOverlay
            key={current.id}
            entry={current}
            theme={current.options.theme ?? theme}
            backdropSource={GLASS_ALERT_SOURCE}
            onClosed={() => remove(current.id)}
          />
        ) : null}
      </View>
    </HostContext.Provider>
  );
}

export type GlassAlertProps = {
  /** Controlled like `Modal`: buttons don't close it, set `visible` to false in their `onPress`. */
  visible: boolean;
  title?: string;
  message?: string;
  buttons?: GlassAlertButton[];
  /** Android back, when the alert has no `cancel` button. */
  onRequestClose?: () => void;
  /** Default: the host's theme, `system` without a host. */
  theme?: GlassViewTheme;
};

/**
 * The declarative glass alert. Inside a `GlassAlertHost` it shows in the host (queued with
 * `showGlassAlert`); without one it shows in a `Modal`, where the glass has nothing behind it to
 * show and falls back to its plain colour below SDK 37.2.
 */
export function GlassAlert({
  visible,
  title,
  message,
  buttons,
  onRequestClose,
  theme,
}: GlassAlertProps) {
  const hostTheme = React.useContext(HostContext);
  const [id] = React.useState(() => nextId++);
  const inHost = hostTheme != null;
  const resolvedButtons = buttons?.length ? buttons : [{ text: 'OK' }];

  React.useEffect(() => {
    if (!inHost) return;
    if (visible) {
      const existing = entries.find((item) => item.id === id);
      upsert({
        id,
        title,
        message,
        buttons: resolvedButtons,
        options: { theme },
        controlled: true,
        onRequestClose,
        // Shown again before the closing animation ended: stay.
        closing: false,
        afterClose: existing?.afterClose,
      });
    } else {
      requestClose(id);
    }
  });
  React.useEffect(() => () => remove(id), [id]);

  if (inHost) return null;
  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onRequestClose}>
      <AlertOverlay
        entry={{
          id,
          title,
          message,
          buttons: resolvedButtons,
          options: { theme },
          controlled: true,
          onRequestClose,
          closing: false,
        }}
        theme={theme ?? 'system'}
        onClosed={() => {}}
      />
    </Modal>
  );
}

/** The look the glass will have: `auto` can't be known before it measures, so it starts at `system`. */
function useResolvedAppearance(theme: GlassViewTheme): GlassAppearance {
  const scheme = useColorScheme();
  if (theme === 'light' || theme === 'dark') return theme;
  return scheme === 'dark' ? 'dark' : 'light';
}

const CARD_RADIUS = 34;
const CARD_MAX_WIDTH = 300;
const SCREEN_MARGIN = 24;

function AlertOverlay({
  entry,
  theme,
  backdropSource,
  onClosed,
}: {
  entry: Entry;
  theme: GlassViewTheme;
  backdropSource?: string;
  onClosed: () => void;
}) {
  const appearance = useResolvedAppearance(theme);
  const { width } = useWindowDimensions();
  const [shown] = React.useState(() => new Animated.Value(0));
  const [scale] = React.useState(() => new Animated.Value(1.12));
  const pressedRef = React.useRef(false);

  // Opening: the dim fades in, the card zooms in from slightly larger, like iOS. Closing:
  // everything fades out, then the host removes the alert. Opened again while closing (a
  // `GlassAlert` set visible again), it comes back instead.
  const onClosedRef = React.useRef(onClosed);
  React.useEffect(() => {
    onClosedRef.current = onClosed;
  });
  React.useEffect(() => {
    if (entry.closing) {
      Animated.parallel([
        Animated.timing(shown, {
          toValue: 0,
          duration: 160,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(scale, { toValue: 0.98, duration: 160, useNativeDriver: true }),
      ]).start(({ finished }) => {
        if (finished) onClosedRef.current();
      });
      return;
    }
    Animated.parallel([
      Animated.timing(shown, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        stiffness: 380,
        damping: 30,
        mass: 1,
        useNativeDriver: true,
      }),
    ]).start();
  }, [entry.closing, shown, scale]);

  const press = React.useCallback(
    (button: GlassAlertButton) => {
      if (entry.controlled) {
        button.onPress?.();
        return;
      }
      // One press per alert: a second tap while it fades out does nothing.
      if (pressedRef.current) return;
      pressedRef.current = true;
      requestClose(entry.id, button.onPress);
    },
    [entry]
  );

  // Android back: the cancel button if there is one; otherwise close if it may be dismissed.
  React.useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      const cancel = entry.buttons.find((button) => button.style === 'cancel');
      if (cancel) {
        press(cancel);
      } else if (entry.controlled) {
        entry.onRequestClose?.();
      } else if (entry.options.cancelable && !pressedRef.current) {
        pressedRef.current = true;
        requestClose(entry.id, entry.options.onDismiss);
      }
      return true;
    });
    return () => subscription.remove();
  }, [entry, press]);

  return (
    <View style={styles.overlay} pointerEvents={entry.closing ? 'none' : 'auto'}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: appearance === 'dark' ? DIM_DARK : DIM_LIGHT, opacity: shown },
        ]}
      />
      {/* The opening/closing animation sits on a wrapper: the card itself is interactive glass
          (like iOS 26's alert, the whole card swells, leans and stretches towards the finger
          on a button), and its press sets the card's own transform. */}
      <Animated.View style={{ opacity: shown, transform: [{ scale }] }}>
        <AndroidGlassView
          interactive
          // iOS 26 barely lights the card up; the held button does.
          pressHighlight={0.2}
          theme={theme}
          cornerRadius={CARD_RADIUS}
          backdropSource={backdropSource}
          accessibilityRole="alert"
          accessibilityViewIsModal
          style={[styles.card, { width: Math.min(CARD_MAX_WIDTH, width - SCREEN_MARGIN * 2) }]}>
          <AlertContent entry={entry} onPress={press} />
        </AndroidGlassView>
      </Animated.View>
    </View>
  );
}

const DIM_LIGHT = 'rgba(0,0,0,0.2)';
const DIM_DARK = 'rgba(0,0,0,0.48)';

const COLORS = {
  light: {
    text: '#000000',
    secondary: 'rgba(60,60,67,0.7)',
    button: 'rgba(120,120,128,0.16)',
    // Held, a capsule lights up (iOS 26 brightens it; it doesn't darken).
    pressed: 'rgba(255,255,255,0.6)',
    accent: '#0088FF',
    mainPressed: '#4DABFF',
    destructive: '#FF383C',
  },
  dark: {
    text: '#FFFFFF',
    secondary: 'rgba(235,235,245,0.7)',
    button: 'rgba(118,118,128,0.32)',
    pressed: 'rgba(255,255,255,0.24)',
    accent: '#0091FF',
    mainPressed: '#4DB0FF',
    destructive: '#FF4245',
  },
};

/** The main action: only an explicit `isPreferred`, like iOS 26 (every other button is grey glass). */
function preferredIndex(buttons: GlassAlertButton[]): number {
  return buttons.findIndex((button) => button.isPreferred);
}

function AlertContent({
  entry,
  onPress,
}: {
  entry: Entry;
  onPress: (button: GlassAlertButton) => void;
}) {
  // The glass's look (it may differ from the dim's guess on `auto`).
  const colors = COLORS[useGlassAppearance() ?? 'light'];
  const preferred = preferredIndex(entry.buttons);
  // Two buttons sit side by side, like iOS; more stack, the cancel button last.
  const row = entry.buttons.length === 2;
  const buttons = row
    ? entry.buttons
    : [
        ...entry.buttons.filter((button) => button.style !== 'cancel'),
        ...entry.buttons.filter((button) => button.style === 'cancel'),
      ];
  return (
    <>
      <View style={styles.texts}>
        {entry.title ? (
          // iOS 26 bolds the title only above a message; alone, it reads like body text.
          <Text
            style={[styles.title, entry.message ? styles.titleBold : null, { color: colors.text }]}
            accessibilityRole="header">
            {entry.title}
          </Text>
        ) : null}
        {entry.message ? (
          <Text
            style={[
              styles.message,
              { color: entry.title ? colors.secondary : colors.text },
              entry.title ? styles.messageUnderTitle : null,
            ]}>
            {entry.message}
          </Text>
        ) : null}
      </View>
      <View style={row ? styles.buttonRow : styles.buttonColumn}>
        {buttons.map((button, index) => {
          const main = entry.buttons.indexOf(button) === preferred;
          const destructive = button.style === 'destructive';
          const fill = main ? (destructive ? colors.destructive : colors.accent) : colors.button;
          const label = main ? '#FFFFFF' : destructive ? colors.destructive : colors.text;
          return (
            // A capsule on the card's glass that lights up while held, like iOS 26; the card
            // itself stretches towards the finger.
            <Pressable
              key={`${index}-${button.text}`}
              accessibilityRole="button"
              onPress={() => onPress(button)}
              style={({ pressed }) => [
                styles.button,
                row ? styles.buttonInRow : null,
                {
                  backgroundColor: pressed ? (main ? colors.mainPressed : colors.pressed) : fill,
                },
              ]}>
              <Text
                numberOfLines={1}
                style={[styles.buttonText, { color: label }, main ? styles.buttonTextMain : null]}>
                {button.text ?? 'OK'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    paddingTop: 22,
    paddingBottom: 14,
    paddingHorizontal: 14,
  },
  texts: {
    paddingHorizontal: 8,
    marginBottom: 20,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
  },
  titleBold: {
    fontWeight: '600',
  },
  message: {
    fontSize: 17,
    lineHeight: 22,
  },
  messageUnderTitle: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  buttonColumn: {
    gap: 10,
  },
  button: {
    height: 48,
    borderRadius: 24,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonInRow: {
    flex: 1,
  },
  buttonText: {
    fontSize: 17,
    fontWeight: '500',
  },
  buttonTextMain: {
    fontWeight: '600',
  },
});
