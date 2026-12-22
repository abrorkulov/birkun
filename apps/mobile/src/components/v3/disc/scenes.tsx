/** Small staged moments built on the drawings: the ticket printer, the letter being sealed, bank-note engraving, counting numbers. */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { P } from '@/theme/v3';
import { GROUND, type DiscKind } from './art';
import { Disc } from './Drawing';

/** The ticket comes out of a slot line by line, like from a printer. */
export function PrintOut({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const [h, setH] = useState(0);
  const [done, setDone] = useState(still);
  const v = useSharedValue(0);
  const slot = useSharedValue(1);
  useEffect(() => {
    if (!h || still) return;
    v.set(withTiming(1, { duration: 1400, easing: Easing.linear }, () => { scheduleOnRN(setDone, true); }));
    slot.set(withDelay(1500, withTiming(0, { duration: 260 })));
  }, [h, still, v, slot]);
  // six pulls of the roller with a short stop after each
  const paper = useAnimatedStyle(() => {
    const k = v.get() * 6;
    const pull = Math.min(1, (k - Math.floor(k)) / 0.72);
    return { opacity: h ? 1 : 0, transform: [{ translateY: -h * (1 - Math.min(1, (Math.floor(k) + pull * (2 - pull)) / 6)) }] };
  });
  const line = useAnimatedStyle(() => ({ opacity: slot.get() }));
  return (
    <View style={style}>
      <View style={done ? undefined : { overflow: 'hidden', borderTopLeftRadius: 4, borderTopRightRadius: 4 }}>
        <Animated.View onLayout={(e) => { if (!h) setH(e.nativeEvent.layout.height); }} style={done ? undefined : paper}>{children}</Animated.View>
      </View>
      {!still && <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -6, right: -6, top: -4, height: 8, borderRadius: 4, backgroundColor: P.ink }, line]} />}
    </View>
  );
}

/** Milliseconds until the seal is on; the flight away may start after that. */
export const SEALED_AT = 1500;
export const FLY_MS = 520;

/** Full-screen: the letter slides into an envelope, the flap closes, the profession's disc is pressed on as a seal. `away` sends it off. */
export function SealScene({ kind, width, height, away }: { kind: DiscKind; width: number; height: number; away: boolean }) {
  const w = Math.min(width - 72, 320);
  const h = Math.round(w * 0.64);
  const letter = useSharedValue(0);
  const flap = useSharedValue(0);
  const seal = useSharedValue(0);
  const fly = useSharedValue(0);
  useEffect(() => {
    letter.set(withDelay(180, withTiming(1, { duration: 480, easing: Easing.inOut(Easing.cubic) })));
    flap.set(withDelay(640, withTiming(1, { duration: 380, easing: Easing.inOut(Easing.quad) })));
    seal.set(withDelay(1060, withTiming(1, { duration: 240, easing: Easing.in(Easing.quad) })));
    const thud = setTimeout(() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}); }, 1290);
    return () => clearTimeout(thud);
  }, [letter, flap, seal]);
  useEffect(() => { if (away) fly.set(withTiming(1, { duration: FLY_MS, easing: Easing.in(Easing.cubic) })); }, [away, fly]);

  const all = useAnimatedStyle(() => ({ transform: [{ translateY: -fly.get() * height * 0.8 }, { rotate: `${fly.get() * -9}deg` }, { scale: 1 - fly.get() * 0.35 }] }));
  const paper = useAnimatedStyle(() => ({ transform: [{ translateY: -h * 0.78 * (1 - letter.get()) + 10 }] }));
  const up = useAnimatedStyle(() => ({ opacity: flap.get() < 0.5 ? 1 : 0, transform: [{ scaleY: Math.max(0, 1 - flap.get() * 2) }] }));
  const down = useAnimatedStyle(() => ({ opacity: flap.get() < 0.5 ? 0 : 1, transform: [{ scaleY: Math.max(0, flap.get() * 2 - 1) }] }));
  const wax = useAnimatedStyle(() => ({ opacity: Math.min(1, seal.get() * 3), transform: [{ scale: 2.6 - 1.6 * seal.get() }, { rotate: `${(1 - seal.get()) * 40}deg` }] }));
  const tip = h * 0.67;
  const D = 92;
  return (
    <Animated.View entering={FadeIn.duration(180)} accessibilityViewIsModal style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 20, backgroundColor: GROUND[kind].bg, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ width: w, height: h }, all]}>
        <View style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, borderRadius: 14, backgroundColor: '#CDB08A' }} />
        <Animated.View style={[{ position: 'absolute', left: 0, bottom: h - 1, width: w, height: tip, transformOrigin: 'bottom' }, up]}>
          <Svg width={w} height={tip}><Path d={`M8 ${tip}H${w - 8}L${w / 2 + 12} 9Q${w / 2} 0 ${w / 2 - 12} 9Z`} fill="#CDB08A" /></Svg>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: 18, right: 18, top: 0, height: h - 22, borderRadius: 8, backgroundColor: '#FFFDF8', padding: 18, gap: 11 }, paper]}>
          {[0.55, 1, 0.92, 0.97, 0.6].map((k, i) => <View key={i} style={{ width: `${k * 100}%`, height: 5, borderRadius: 3, backgroundColor: i ? '#E9DECF' : '#BDA68C' }} />)}
        </Animated.View>
        <Svg width={w} height={h} style={{ position: 'absolute' }}>
          <Path d={`M0 6L${w / 2} ${h * 0.6}L${w} 6V${h - 14}Q${w} ${h} ${w - 14} ${h}H14Q0 ${h} 0 ${h - 14}Z`} fill="#F1DDBE" />
          <Path d={`M5 ${h - 5}L${w * 0.4} ${h * 0.49}M${w - 5} ${h - 5}L${w * 0.6} ${h * 0.49}`} stroke="#D9BE98" strokeWidth={2} />
        </Svg>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: w, height: tip, transformOrigin: 'top' }, down]}>
          <Svg width={w} height={tip}><Path d={`M0 10Q2 0 14 0H${w - 14}Q${w - 2} 0 ${w} 10L${w / 2 + 12} ${tip - 9}Q${w / 2} ${tip} ${w / 2 - 12} ${tip - 9}Z`} fill="#E6CDA8" stroke="#CDB08A" strokeWidth={1.5} /></Svg>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: (w - D) / 2, top: tip - D / 2 - 10, width: D, height: D, borderRadius: D / 2, backgroundColor: GROUND[kind].bg }, wax]}><Disc kind={kind} size={D} /></Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

/** Guilloche: the fine rosette engraved on bank notes and cards. */
export function Rosette({ size, color, style }: { size: number; color: string; style?: StyleProp<ViewStyle> }) {
  const d = useMemo(() => Array.from({ length: 5 }, (_, ring) => {
    const r = 96 - ring * 15;
    return Array.from({ length: 181 }, (_, i) => {
      const a = (i / 180) * 2 * Math.PI;
      const k = r - 11 + 11 * Math.sin(a * 12 + ring * 1.3);
      return `${i ? 'L' : 'M'}${(100 + k * Math.cos(a)).toFixed(1)} ${(100 + k * Math.sin(a)).toFixed(1)}`;
    }).join('') + 'Z';
  }).join(''), []);
  return <Svg pointerEvents="none" width={size} height={size} viewBox="0 0 200 200" style={[{ position: 'absolute' }, style]}><Path d={d} stroke={color} strokeWidth={1} fill="none" /></Svg>;
}

/** Runs from 0 to `n` once, slowing down at the end. */
export function useCountUp(n: number, ms = 900) {
  const still = useReducedMotion();
  const [k, setK] = useState(still ? 1 : 0);
  useEffect(() => {
    if (still || !n) return;
    const start = Date.now();
    let id = requestAnimationFrame(function tick() {
      const x = Math.min(1, (Date.now() - start) / ms);
      setK(1 - (1 - x) ** 3);
      if (x < 1) id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [n, ms, still]);
  return Math.round(n * k);
}
