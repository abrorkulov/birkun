/**
 * The drawn ground behind a page. Each part of the app has its own, in two tones a step darker than the page:
 * the city for days and tickets, the post road for letters, suzani flowers for you and the masters, Samarkand
 * tiles for settings and forms, ikat silk for money and choosing, small things of the trades behind the chat.
 * It sits still behind the scrolling page and moves very slowly by itself; the bottom stays plain for bars and buttons.
 */
import { memo, useCallback, useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import Animated, { cancelAnimation, Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useFocusEffect } from 'expo-router';
import { Icon, type IconName } from '@/components/Icon';
import { CITY, FAR, HILL, SNOW, TOWER } from '@/components/v3/disc/land';
import { useFrame } from '@/lib/frame';
import { useStill } from '@/lib/motion';
import { P } from '@/theme/v3';

export type Ground = 'city' | 'road' | 'suzani' | 'tiles' | 'ikat' | 'things';

const T1 = '#F1E8DA'; // far
const T2 = '#EADDC8'; // near
const TILE = '#EDE2D0'; // tiles stand behind text, so they are paler

export const Backdrop = memo(function Backdrop({ kind }: { kind: Ground }) {
  const { width: W, height: H } = useFrame();
  const Art = ART[kind];
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, overflow: 'hidden' }}>
      <Art W={W} H={H} />
    </View>
  );
});

type Size = { W: number; H: number };

/** 0 → 1 over and over while the screen is in front; stands at `rest` when animations are off. */
function useLoop(ms: number, rest = 0, there = false) {
  const still = useStill();
  const v = useSharedValue(rest);
  useFocusEffect(useCallback(() => {
    if (still) { v.set(rest); return; }
    v.set(there ? rest : 0);
    v.set(withRepeat(withTiming(1, { duration: ms, easing: there ? Easing.inOut(Easing.sin) : Easing.linear }), -1, there));
    return () => cancelAnimation(v);
  }, [still, v, ms, rest, there]));
  return v;
}

/** A layer that comes up from below when the page opens. */
function Rise({ i, style, children }: { i: number; style?: object; children: ReactNode }) {
  const still = useStill();
  return <Animated.View entering={still ? undefined : FadeInDown.delay(i * 110).duration(700)} style={[{ position: 'absolute', left: 0 }, style]}>{children}</Animated.View>;
}

const BASE = 92; // plain strip under the land: bars and buttons live there

/* ---------- city: mountains, domes, the tower; two clouds cross the sky ---------- */
function City({ W, H }: Size) {
  const k = W / 390;
  const h = 168 * k;
  return (<>
    <Cloud W={W} y={H * 0.3} w={150} ms={95000} rest={0.72} />
    <Cloud W={W} y={H * 0.46} w={104} ms={70000} rest={0.12} />
    <Rise i={0} style={{ bottom: BASE }}><Svg width={W} height={h} viewBox="0 0 390 168"><Path d={FAR} fill={T1} /><Path d={SNOW} fill={P.bone} /></Svg></Rise>
    <Rise i={1} style={{ bottom: BASE }}><Svg width={W} height={h} viewBox="0 0 390 168"><Path d={CITY} fill={T2} /><Path d={TOWER} fill={T2} /><Path d={HILL} fill={P.bone} /></Svg></Rise>
  </>);
}

function Cloud({ W, y, w, ms, rest }: { W: number; y: number; w: number; ms: number; rest: number }) {
  const v = useLoop(ms, rest);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: ((v.get() + rest) % 1) * (W + w) - w }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: y }, st]}>
      <Svg width={w} height={w * 0.4} viewBox="0 0 150 60"><Path d="M22 56A20 20 0 0 1 24 16A30 30 0 0 1 78 12A24 24 0 0 1 116 24A17 17 0 0 1 128 56Z" fill={T1} /></Svg>
    </Animated.View>
  );
}

/* ---------- road: hills with poplars, and a letter on its long way ---------- */
const POPLARS: [number, number, number][] = [[34, 96, 1], [56, 92, 1.25], [80, 93, 0.9], [262, 84, 1.1], [284, 80, 1.4], [308, 80, 1], [330, 82, 1.2]];
function Road({ W, H }: Size) {
  const k = W / 390;
  const mid = H * 0.44;
  const amp = H * 0.13;
  const d = useMemo(() => {
    let s = '';
    for (let i = 0; i <= 60; i++) { const x = (i / 60) * (W + 60) - 30; s += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(mid + Math.sin((i / 60) * Math.PI * 2.3 + 0.5) * amp).toFixed(1)}`; }
    return s;
  }, [W, mid, amp]);
  const v = useLoop(38000, 0.8);
  const fly = useAnimatedStyle(() => {
    const p = v.get();
    const a = p * Math.PI * 2.3 + 0.5;
    const tilt = Math.atan2(Math.cos(a) * amp * Math.PI * 2.3, W + 60);
    return { transform: [{ translateX: p * (W + 60) - 30 - 21 }, { translateY: mid + Math.sin(a) * amp - 15 }, { rotate: `${tilt}rad` }] };
  });
  return (<>
    <Svg width={W} height={H} style={{ position: 'absolute' }}>
      {/* postmark waves */}
      <G x={W - 150} y={H * 0.17}>{[0, 1, 2, 3].map((i) => <Path key={i} d={`M0 ${i * 13}q14 -9 28 0t28 0t28 0t28 0t28 0t28 0`} stroke={T1} strokeWidth={4} fill="none" />)}</G>
      <Path d={d} stroke={T2} strokeWidth={3} strokeDasharray="3 11" strokeLinecap="round" fill="none" />
    </Svg>
    <Rise i={0} style={{ bottom: BASE }}><Svg width={W} height={150 * k} viewBox="0 0 390 150"><Path d="M0 70Q60 20 130 58T270 40T390 62V150H0Z" fill={T1} /></Svg></Rise>
    <Rise i={1} style={{ bottom: BASE }}>
      <Svg width={W} height={150 * k} viewBox="0 0 390 150">
        {POPLARS.map(([x, y, s]) => <Path key={x} d={`M${x} ${y - 58 * s}q${9 * s} ${26 * s} ${5 * s} ${50 * s}h${-10 * s}q${-4 * s} ${-24 * s} ${5 * s} ${-50 * s}ZM${x - 1.5} ${y - 10}h3v22h-3Z`} fill={T2} />)}
        <Path d="M0 98Q90 76 190 100T390 84V150H0Z" fill={T2} />
        <Path d="M0 122Q90 104 200 122T390 112V151H0Z" fill={P.bone} />
      </Svg>
    </Rise>
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, fly]}>
      <Svg width={42} height={30} viewBox="0 0 42 30"><Rect width={42} height={30} rx={5} fill="#E2D1B6" /><Path d="M4 5L21 18L38 5" stroke={P.bone} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </Animated.View>
  </>);
}

/* ---------- suzani: two embroidered flowers that turn like wheels ---------- */
function Suzani({ W, H }: Size) {
  const v = useLoop(150000);
  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${v.get() * 360}deg` }] }));
  const b = useAnimatedStyle(() => ({ transform: [{ rotate: `${-v.get() * 360}deg` }] }));
  return (<>
    <Svg width={W} height={H} style={{ position: 'absolute' }}>
      {/* the stem between the flowers, with leaves */}
      <Path d={`M${W * 0.86} ${H * 0.3}C${W * 0.6} ${H * 0.42} ${W * 0.95} ${H * 0.52} ${W * 0.55} ${H * 0.58}S${W * 0.3} ${H * 0.7} ${W * 0.1} ${H * 0.72}`} stroke={T1} strokeWidth={7} fill="none" strokeLinecap="round" />
      {([[0.76, 0.405, 30], [0.77, 0.49, 150], [0.6, 0.565, -20], [0.42, 0.6, 130], [0.3, 0.665, 10]] as const).map(([x, y, r]) => (
        <Path key={r} transform={`translate(${W * x} ${H * y}) rotate(${r})`} d="M0 0Q18 -26 52 -14Q36 14 0 0Z" fill={T1} />
      ))}
    </Svg>
    <Animated.View renderToHardwareTextureAndroid shouldRasterizeIOS style={[{ position: 'absolute', right: -150, top: H * 0.17, width: 330, height: 330 }, a]}><Flower size={330} n={16} /></Animated.View>
    <Animated.View renderToHardwareTextureAndroid shouldRasterizeIOS style={[{ position: 'absolute', left: -110, top: H * 0.61, width: 250, height: 250 }, b]}><Flower size={250} n={12} /></Animated.View>
  </>);
}

function Flower({ size, n }: { size: number; n: number }) {
  const turn = (i: number, m: number) => `rotate(${(i * 360) / m})`;
  const all = Array.from({ length: n }, (_, i) => i);
  return (
    <Svg width={size} height={size} viewBox="-100 -100 200 200">
      {all.map((i) => <Path key={i} transform={turn(i, n)} d={`M0 -58C${150 / n} -70 ${190 / n} -88 0 -99C${-190 / n} -88 ${-150 / n} -70 0 -58Z`} fill={i % 2 ? T1 : T2} />)}
      <Circle r={54} fill={T1} />
      {all.map((i) => <Circle key={i} transform={turn(i + 0.5, n)} cy={-48} r={2.6} fill={P.bone} />)}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Path key={i} transform={turn(i, 8)} d="M0 -12C13 -20 12 -34 0 -42C-12 -34 -13 -20 0 -12Z" fill={T2} />)}
      <Circle r={12} fill={T2} /><Circle r={6} fill={P.bone} />
    </Svg>
  );
}

/* ---------- tiles: a Samarkand wall still being laid; one star keeps turning ---------- */
const WALL = [[1, 1, 1, 1, 1], [1, 0, 0, 1, 1], [0, 0, 0, 1, 1], [1, 0, 0, 0, 1], [0, 0, 0, 0, 1], [0, 0, 0, 1, 1], [0, 0, 0, 0, 1]]; // from the floor up
const STAR = 'M0 -36L10.5 -25.5H25.5V-10.5L36 0L25.5 10.5V25.5H10.5L0 36L-10.5 25.5H-25.5V10.5L-36 0L-25.5 -10.5V-25.5H-10.5Z';
function Tiles({ W, H }: Size) {
  const c = W / 5;
  const v = useLoop(26000);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${v.get() * 360}deg` }] }));
  const k = c / 78;
  return (<>
    {WALL.map((row, r) => (
      <Rise key={r} i={r * 0.8} style={{ top: H - BASE - (r + 1) * c }}>
        <Svg width={W} height={c}>
          {row.map((on, i) => !!on && !(r === 3 && i === 0) && (
            <G key={i} transform={`translate(${(i + 0.5) * c} ${c / 2}) scale(${k})`}>
              <Path d={STAR} fill={(r + i) % 2 ? T1 : TILE} />
              <Path d={STAR} transform="scale(.44) rotate(22.5)" fill={P.bone} />
              <Circle r={5} fill={TILE} />
              {/* the cross between four stars */}
              <Path d="M39 -13L52 0L39 13L26 0Z" transform="translate(0 39)" fill={T1} />
            </G>
          ))}
        </Svg>
      </Rise>
    ))}
    <Animated.View style={[{ position: 'absolute', left: 0, top: H - BASE - 4 * c, width: c, height: c }, st]}>
      <Svg width={c} height={c} viewBox="-39 -39 78 78"><Path d={STAR} fill={T2} /><Path d={STAR} transform="scale(.44) rotate(22.5)" fill={P.bone} /><Circle r={5} fill={T1} /></Svg>
    </Animated.View>
  </>);
}

/* ---------- ikat: two bands of silk running past each other ---------- */
const IK = 176; // one repeat of the pattern
/** A lozenge with the feathered edge that dyed threads leave. */
function lozenge(w: number, h: number) {
  const n = Math.round(h / 8);
  const side = (dir: 1 | -1) => Array.from({ length: n + 1 }, (_, j) => {
    const i = dir > 0 ? j : n - j;
    const y = -h / 2 + (i / n) * h;
    const x = (1 - Math.abs(y) / (h / 2)) * w * 0.5 + (i % 2 ? 7 : 0);
    return `L${(dir * x).toFixed(1)} ${y.toFixed(1)}V${(y + (dir * h) / n / 2).toFixed(1)}`;
  }).join('');
  return `M0 ${-h / 2}${side(1)}${side(-1)}Z`;
}
const L1 = lozenge(124, 168);
const L2 = lozenge(82, 116);
const L3 = lozenge(40, 62);
function Ikat({ W, H }: Size) {
  const v = useLoop(46000);
  const up = useAnimatedStyle(() => ({ transform: [{ translateY: -v.get() * IK }] }));
  const down = useAnimatedStyle(() => ({ transform: [{ translateY: (v.get() - 1) * IK }] }));
  const n = Math.ceil(H / IK) + 1;
  const band = (
    <Svg width={150} height={n * IK}>
      {Array.from({ length: n }, (_, i) => (
        <G key={i} transform={`translate(75 ${(i + 0.5) * IK})`}><Path d={L1} fill={T1} /><Path d={L2} fill={T2} /><Path d={L3} fill={P.bone} /></G>
      ))}
    </Svg>
  );
  return (<>
    <Animated.View style={[{ position: 'absolute', right: -74, top: 0 }, up]}>{band}</Animated.View>
    <Animated.View style={[{ position: 'absolute', left: -92, top: 0 }, down]}>{band}</Animated.View>
  </>);
}

/* ---------- things: what people hold in their hands on those days ---------- */
const TOOLS: IconName[] = ['coffee', 'plane', 'mail', 'chef-hat', 'sunrise', 'ticket', 'flask-conical', 'heart', 'wheat', 'music', 'star', 'camera'];
function Things({ W, H }: Size) {
  const cols = 5;
  const c = W / cols;
  const rows = Math.ceil(H / c);
  return (<>
    {Array.from({ length: rows * cols }, (_, i) => {
      const r = Math.floor(i / cols);
      if (r * c < 70 || r * c > H - 190) return null; // the name above and the field below stay clean
      const shift = r % 2 ? c / 2 : 0;
      return (
        <View key={i} style={{ position: 'absolute', left: (i % cols) * c + shift + (c - 34) / 2 - c / 4, top: r * c + (c - 34) / 2, transform: [{ rotate: `${((i * 47) % 50) - 25}deg` }] }}>
          <Icon name={TOOLS[(i * 5 + r) % TOOLS.length]} size={34} color={T2} strokeWidth={2} />
        </View>
      );
    })}
  </>);
}

const ART: Record<Ground, (s: Size) => ReactNode> = { city: City, road: Road, suzani: Suzani, tiles: Tiles, ikat: Ikat, things: Things };
