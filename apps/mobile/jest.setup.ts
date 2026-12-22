/* Global mocks for the Jest (jest-expo) environment. */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// In-memory SecureStore so the persisted session store works without native code.
jest.mock('expo-secure-store', () => {
  const mem = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (k: string) => mem.get(k) ?? null),
    setItemAsync: jest.fn(async (k: string, v: string) => { mem.set(k, v); }),
    deleteItemAsync: jest.fn(async (k: string) => { mem.delete(k); }),
  };
});

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

// Reanimated 4 + worklets have no native runtime under Jest: use their official mocks.
// The packaged mocks still boot the CSS runtime and crash, so this is a small hand-written stand-in:
// animated components render as plain RN views, values apply instantly, layout animations are inert.
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => {
  const RN = require('react-native');
  const same = <T,>(x: T) => x;
  // Chainable stand-in for FadeIn.duration(200).delay(50)… layout animation builders
  const builder: any = new Proxy(function () {}, { get: () => builder, apply: () => builder });
  const Animated = {
    View: RN.View, Text: RN.Text, Image: RN.Image, ScrollView: RN.ScrollView, FlatList: RN.FlatList,
    createAnimatedComponent: same,
  };
  // like the real shared value: .value plus .get() / .set(next | (prev) => next)
  const shared = (init: unknown) => {
    const sv: any = { value: init, get: () => sv.value };
    sv.set = (v: unknown) => { sv.value = typeof v === 'function' ? v(sv.value) : v; };
    return sv;
  };
  return {
    __esModule: true,
    default: Animated,
    ...Animated,
    useSharedValue: (v: unknown) => shared(v),
    useAnimatedStyle: (fn: () => object) => fn(),
    useDerivedValue: (fn: () => unknown) => shared(fn()),
    useAnimatedReaction: () => {},
    interpolateColor: (_v: number, _i: number[], o: string[]) => o[0],
    useAnimatedScrollHandler: () => () => {},
    useReducedMotion: () => true,
    withTiming: same, withSpring: same, withRepeat: same, withDelay: (_d: number, v: unknown) => v,
    withSequence: (...a: unknown[]) => a[a.length - 1],
    cancelAnimation: () => {},
    runOnJS: same, runOnUI: same,
    interpolate: (v: number) => v,
    Extrapolation: { CLAMP: 'clamp' },
    Easing: { out: same, in: same, inOut: same, cubic: 0, quad: 0, linear: 0, ease: 0, bezier: () => 0 },
    FadeIn: builder, FadeOut: builder, FadeInDown: builder, FadeInUp: builder, SlideInDown: builder, SlideOutDown: builder,
    SlideInRight: builder, ZoomIn: builder, LinearTransition: builder, Layout: builder,
  };
});
