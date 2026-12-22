/** The drawn object of a profession: still, or alive (the turbine spins, the latte is poured). Knows nothing about cards or screens. */
import { memo, useEffect, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { artOf, layersOf, type DiscKind, type Layer, type Shape } from './art';

function Shapes({ list, size }: { list: Shape[]; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" pointerEvents="none">
      {list.map((s, i) => (
        <Path key={i} d={s.d} fill={s.fill ?? 'none'} stroke={s.stroke} strokeWidth={s.w} strokeLinecap="round" strokeLinejoin="round" opacity={s.o ?? 1} />
      ))}
    </Svg>
  );
}

/**
 * `live="loop"` keeps wheels turning; `live="full"` also plays the once-only part (courses land on the plate, milk is poured).
 * Leave `live` out in lists: a still drawing is a single picture.
 */
export const Disc = memo(function Disc({ kind, size, live }: { kind: DiscKind; size: number; live?: 'loop' | 'full' }) {
  const still = useReducedMotion();
  if (!live || still) return <Shapes list={artOf(kind)} size={size} />;
  return (
    <View pointerEvents="none" style={{ width: size, height: size }}>
      {layersOf(kind).map((l, i) => l.m
        ? <Moving key={i} layer={l} size={size} intro={live === 'full'} />
        : <View key={i} style={{ position: 'absolute' }}><Shapes list={l.shapes} size={size} /></View>)}
    </View>
  );
});

/** Milliseconds of one loop. */
const LOOP = { spin: 5200, turn: 60000, bank: 3400, swing: 900, ripple: 900, drip: 1300 } as const;

function Moving({ layer: { m, g, at, shapes }, size, intro }: { layer: Layer; size: number; intro: boolean }) {
  const once = m === 'land' || m === 'pour';
  const v = useSharedValue(once && intro ? 0 : once ? 1 : 0);
  useEffect(() => {
    if (m === 'land') { if (intro) v.set(withDelay(260 + g * 75, withSpring(1, { damping: 13, stiffness: 190 }))); }
    else if (m === 'pour') { if (intro) v.set(withDelay(300, withTiming(1, { duration: 1300, easing: Easing.out(Easing.cubic) }))); }
    else if (m === 'spin' || m === 'turn') v.set(withRepeat(withTiming(1, { duration: LOOP[m], easing: Easing.linear }), -1));
    else if (m) v.set(withDelay(m === 'ripple' ? g * 130 : 0, withRepeat(withTiming(1, { duration: LOOP[m], easing: Easing.inOut(Easing.sin) }), -1, true)));
    return () => cancelAnimation(v);
  }, [m, g, intro, v]);
  const st = useAnimatedStyle(() => {
    const x = v.get();
    if (m === 'land') return { opacity: Math.min(1, x * 2), transform: [{ scale: 1.7 - 0.7 * x }] };
    if (m === 'pour') return { opacity: Math.min(1, x * 1.6), transform: [{ rotate: `${(1 - x) * -70}deg` }, { scale: 0.25 + 0.75 * x }] };
    if (m === 'spin' || m === 'turn') return { transform: [{ rotate: `${x * 360}deg` }] };
    if (m === 'bank') return { transform: [{ rotate: `${x * 26}deg` }] };
    if (m === 'swing') return { transform: [{ rotate: `${x * -34}deg` }] };
    if (m === 'ripple') return { opacity: 1 - 0.45 * x };
    return { transform: [{ scaleY: 1 + 0.1 * x }, { scaleX: 1 - 0.05 * x }] }; // drip
  });
  return (
    <Animated.View style={[{ position: 'absolute', width: size, height: size, transformOrigin: `${at[0] / 2}% ${at[1] / 2}%` }, st]}>
      <Shapes list={shapes} size={size} />
    </Animated.View>
  );
}

/** Rolls its child in from the right like a wheel: it turns exactly as far as it travels. */
export function RollIn({ size, from = 320, delay = 0, style, children }: { size: number; from?: number; delay?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const still = useReducedMotion();
  const v = useSharedValue(still ? 0 : 1);
  useEffect(() => { if (!still) v.set(withDelay(delay, withTiming(0, { duration: 900, easing: Easing.out(Easing.cubic) }))); }, [still, delay, v]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: v.get() * from }, { rotate: `${(v.get() * from * 360) / (Math.PI * size)}deg` }] }));
  return <Animated.View style={[{ width: size, height: size }, style, st]}>{children}</Animated.View>;
}

/** The brand sun (kun = day = sun) over a horizon line. `low` leaves only its top visible: nothing here yet, or something went wrong. */
export function SunScene({ size = 150, low, color = '#E2D6C6' }: { size?: number; low?: boolean; color?: string }) {
  const still = useReducedMotion();
  const h = Math.round(size * 0.62);
  const rest = low ? h * 0.52 : h * 0.12;
  const y = useSharedValue(still ? rest : h);
  useEffect(() => { y.set(still ? rest : withDelay(120, withTiming(rest, { duration: 1100, easing: Easing.out(Easing.cubic) }))); }, [still, rest, y]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ width: size * 1.5, height: h, overflow: 'hidden', alignItems: 'center' }}>
        <Animated.View style={st}><Disc kind="sun" size={size} live="loop" /></Animated.View>
      </View>
      <View style={{ height: 2, borderRadius: 1, backgroundColor: color }} />
    </View>
  );
}
