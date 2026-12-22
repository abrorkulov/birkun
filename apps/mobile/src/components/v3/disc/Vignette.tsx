/** Pictures for pages that are still empty. The sun plays a part in every one: a seal, a coin, a lens, a guest on a shelf. */
import { useCallback, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import Animated, { cancelAnimation, Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { useFocusEffect } from 'expo-router';
import { useStill } from '@/lib/motion';
import { Disc } from './Drawing';

export type Scene = 'ticket' | 'mail' | 'saved' | 'card' | 'letter' | 'search' | 'scales' | 'photo';

const W = 260;
const H = 150;
const INK = '#2B1A12';
const WOOD = '#6A3D24';
const CLAY = '#B5643C';
const SAND = '#D9A066';
const MILK = '#FFFBF3';
const LINE = '#D9C6AB';

/** Swings between -1 and 1 while the screen is in front. */
function useSwing(ms: number) {
  const still = useStill();
  const v = useSharedValue(0);
  useFocusEffect(useCallback(() => {
    if (still) { v.set(0); return; }
    v.set(-1);
    v.set(withRepeat(withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(v);
  }, [still, v, ms]));
  return v;
}

const Sheet = ({ children }: { children: ReactNode }) => <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute' }}>{children}</Svg>;
const Floor = () => <Rect x={20} y={H - 3} width={220} height={3} rx={1.5} fill={LINE} />;

/** An unprinted ticket hangs on a peg and sways; the sun looks out from behind it. */
function TicketScene({ v }: { v: SharedValue<number> }) {
  const sway = useAnimatedStyle(() => ({ transform: [{ rotate: `${v.get() * 5}deg` }] }));
  const sun = useAnimatedStyle(() => ({ transform: [{ translateY: 6 + v.get() * 7 }] }));
  return (<>
    <Animated.View style={[{ position: 'absolute', left: 146, top: 12 }, sun]}><Disc kind="sun" size={96} live="loop" /></Animated.View>
    <Animated.View style={[{ position: 'absolute', left: 60, top: 4, width: 130, height: 140, transformOrigin: '50% 0%' }, sway]}>
      <Svg width={130} height={140} viewBox="0 0 130 140">
        <Path d="M65 6V30" stroke={INK} strokeWidth={3} />
        <Path d="M22 26H108A10 10 0 0 1 118 36V84A9 9 0 0 0 118 102V126A10 10 0 0 1 108 136H22A10 10 0 0 1 12 126V102A9 9 0 0 0 12 84V36A10 10 0 0 1 22 26Z" fill={CLAY} />
        <Circle cx={65} cy={36} r={4} fill={INK} />
        <Path d="M26 93H104" stroke={MILK} strokeWidth={2.5} strokeDasharray="5 6" opacity={0.7} />
        <Rect x={28} y={50} width={58} height={9} rx={4.5} fill={MILK} /><Rect x={28} y={66} width={36} height={6} rx={3} fill={MILK} opacity={0.6} />
        <Rect x={28} y={108} width={74} height={12} rx={3} fill={MILK} opacity={0.35} />
      </Svg>
    </Animated.View>
    <Sheet><Rect x={104} y={0} width={42} height={8} rx={4} fill={INK} /></Sheet>
  </>);
}

/** An open letter box; a letter sealed with the sun hops above it. */
function MailScene({ v }: { v: SharedValue<number> }) {
  const hop = useAnimatedStyle(() => ({ transform: [{ translateY: -v.get() * 9 }, { rotate: `${v.get() * 4}deg` }] }));
  return (<>
    <Sheet><Rect x={122} y={104} width={16} height={46} fill={WOOD} /><Path d="M66 108V72A26 26 0 0 1 92 46H168A26 26 0 0 1 194 72V108Z" fill={WOOD} /><Rect x={84} y={58} width={92} height={22} rx={6} fill={INK} /></Sheet>
    <Animated.View style={[{ position: 'absolute', left: 90, top: 14, width: 80, height: 56 }, hop]}>
      <Svg width={80} height={56} viewBox="0 0 80 56" style={{ position: 'absolute' }}><Rect width={80} height={56} rx={7} fill={MILK} /><Path d="M4 6L40 32L76 6" stroke={SAND} strokeWidth={3} fill="none" strokeLinejoin="round" strokeLinecap="round" /></Svg>
      <View style={{ position: 'absolute', left: 24, top: 15 }}><Disc kind="sun" size={32} /></View>
    </Animated.View>
    <Sheet>
      <Path d="M66 78H194V104A8 8 0 0 1 186 112H74A8 8 0 0 1 66 104Z" fill={CLAY} />
      <Path d="M194 70H206V44H224V58H210V70" fill={SAND} /><Rect x={204} y={42} width={5} height={42} rx={2} fill={INK} />
      <Floor />
    </Sheet>
  </>);
}

/** A shelf with free places; the sun has taken the middle one and rolls a little. */
function SavedScene({ v }: { v: SharedValue<number> }) {
  const roll = useAnimatedStyle(() => ({ transform: [{ translateX: v.get() * 7 }, { rotate: `${v.get() * 11}deg` }] }));
  return (<>
    <Sheet>
      {[40, 220].map((x) => <Circle key={x} cx={x} cy={84} r={33} fill="none" stroke={SAND} strokeWidth={2.5} strokeDasharray="5 8" strokeLinecap="round" />)}
      <Rect x={0} y={118} width={W} height={7} rx={3.5} fill={INK} />
      <Path d="M44 125V142M216 125V142" stroke={INK} strokeWidth={5} strokeLinecap="round" />
    </Sheet>
    <Animated.View style={[{ position: 'absolute', left: 90, top: 38, width: 80, height: 80 }, roll]}><Disc kind="sun" size={80} live="loop" /></Animated.View>
  </>);
}

/** A purse; a card slides up out of it, with the sun for a sign. */
function CardScene({ v }: { v: SharedValue<number> }) {
  const up = useAnimatedStyle(() => ({ transform: [{ translateY: 6 - v.get() * 12 }, { rotate: `${-6 + v.get() * 2}deg` }] }));
  return (<>
    <Sheet><Path d="M50 60A12 12 0 0 1 62 48H198A12 12 0 0 1 210 60V90H50Z" fill={INK} /></Sheet>
    <Animated.View style={[{ position: 'absolute', left: 70, top: 18, width: 122, height: 78, borderRadius: 11, backgroundColor: SAND, overflow: 'hidden' }, up]}>
      <View style={{ position: 'absolute', right: -14, top: -16 }}><Disc kind="sun" size={66} /></View>
      <View style={{ position: 'absolute', left: 12, top: 14, width: 24, height: 17, borderRadius: 4, backgroundColor: MILK }} />
    </Animated.View>
    <Sheet>
      <Path d="M50 74H210V134A14 14 0 0 1 196 148H64A14 14 0 0 1 50 134Z" fill={WOOD} />
      <Path d="M60 84H200" stroke={SAND} strokeWidth={2} strokeDasharray="5 5" opacity={0.7} />
      <Path d="M210 98H178A13 13 0 0 0 178 124H210Z" fill={CLAY} /><Circle cx={180} cy={111} r={5} fill={MILK} />
    </Sheet>
  </>);
}

/** A sheet of paper and a pen that goes along the line; the sun is the seal. */
function LetterScene({ v }: { v: SharedValue<number> }) {
  const pen = useAnimatedStyle(() => ({ transform: [{ translateX: v.get() * 34 }, { translateY: Math.sin(v.get() * 14) * 1.6 }] }));
  const line = useAnimatedStyle(() => ({ width: 50 + v.get() * 34 }));
  return (<>
    <Sheet>
      <G transform="rotate(-4 130 80)"><Rect x={62} y={8} width={130} height={138} rx={9} fill={MILK} /><Path d="M80 34H146M80 52H172" stroke={LINE} strokeWidth={5} strokeLinecap="round" /></G>
    </Sheet>
    <Animated.View style={[{ position: 'absolute', left: 80, top: 72, height: 5, borderRadius: 3, backgroundColor: CLAY }, line]} />
    <View style={{ position: 'absolute', left: 146, top: 92 }}><Disc kind="sun" size={46} /></View>
    <Animated.View style={[{ position: 'absolute', left: 128, top: 0, width: 76, height: 80 }, pen]}>
      <Svg width={76} height={80} viewBox="0 0 76 80"><Path d="M2 76L10 54L58 6A8 8 0 0 1 70 18L24 68Z" fill={INK} /><Path d="M2 76L10 54L24 68Z" fill={SAND} /><Path d="M46 18L58 30" stroke={SAND} strokeWidth={4} /></Svg>
    </Animated.View>
  </>);
}

/** A magnifying glass going over a row of doors; the sun shines in the lens. */
function SearchScene({ v }: { v: SharedValue<number> }) {
  const go = useAnimatedStyle(() => ({ transform: [{ translateX: v.get() * 56 }, { translateY: Math.cos(v.get() * 3) * 5 }] }));
  return (<>
    <Sheet>
      {[34, 92, 150, 208].map((x, i) => <G key={x}><Path d={`M${x - 20} 147V84A20 20 0 0 1 ${x + 20} 84V147Z`} fill={[SAND, WOOD, CLAY, '#C9B08E'][i]} /><Circle cx={x + 11} cy={114} r={3} fill={MILK} /></G>)}
      <Floor />
    </Sheet>
    <Animated.View style={[{ position: 'absolute', left: 84, top: 14, width: 100, height: 118 }, go]}>
      <Svg width={100} height={118} viewBox="0 0 100 118" style={{ position: 'absolute' }}><Path d="M66 74L88 106" stroke={INK} strokeWidth={11} strokeLinecap="round" /><Circle cx={44} cy={44} r={37} fill={MILK} stroke={INK} strokeWidth={7} /></Svg>
      <View style={{ position: 'absolute', left: 16, top: 16 }}><Disc kind="sun" size={56} live="loop" /></View>
    </Animated.View>
  </>);
}

/** Scales with a sun on one side and a letter on the other; they come to a balance. */
function ScalesScene({ v }: { v: SharedValue<number> }) {
  const beam = useAnimatedStyle(() => ({ transform: [{ rotate: `${v.get() * 5}deg` }] }));
  const l = useAnimatedStyle(() => ({ transform: [{ translateY: -v.get() * 7.4 }] }));
  const r = useAnimatedStyle(() => ({ transform: [{ translateY: v.get() * 7.4 }] }));
  const pan = <Svg width={80} height={74} viewBox="0 0 80 74" style={{ position: 'absolute' }}><Path d="M40 0L8 52M40 0L72 52" stroke={INK} strokeWidth={2} /><Path d="M2 52H78Q70 72 40 72T2 52Z" fill={WOOD} /></Svg>;
  return (<>
    <Sheet><Rect x={126} y={18} width={8} height={122} rx={4} fill={INK} /><Path d="M92 147Q96 134 130 134T168 147Z" fill={INK} /><Floor /></Sheet>
    <Animated.View style={[{ position: 'absolute', left: 5, top: 30, width: 80, height: 74 }, l]}>{pan}<View style={{ position: 'absolute', left: 18, top: 10 }}><Disc kind="sun" size={44} /></View></Animated.View>
    <Animated.View style={[{ position: 'absolute', left: 175, top: 30, width: 80, height: 74 }, r]}>{pan}<Svg width={44} height={30} viewBox="0 0 44 30" style={{ position: 'absolute', left: 18, top: 22 }}><Rect width={44} height={30} rx={4} fill={MILK} /><Path d="M4 5L22 18L40 5" stroke={CLAY} strokeWidth={2.4} fill="none" strokeLinecap="round" /></Svg></Animated.View>
    <Animated.View style={[{ position: 'absolute', left: 41, top: 26, width: 178, height: 8, borderRadius: 4, backgroundColor: INK }, beam]} />
    <Sheet><Circle cx={130} cy={30} r={9} fill={SAND} /></Sheet>
  </>);
}

/** A photograph where the day is only coming up. */
function PhotoScene({ v }: { v: SharedValue<number> }) {
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: 18 - v.get() * 14 }] }));
  return (
    <View style={{ position: 'absolute', left: 68, top: 4, width: 124, height: 140, borderRadius: 8, backgroundColor: MILK, padding: 10, transform: [{ rotate: '-4deg' }] }}>
      <View style={{ height: 96, borderRadius: 4, overflow: 'hidden', backgroundColor: '#EFC98F', alignItems: 'center' }}>
        <Animated.View style={rise}><Disc kind="sun" size={76} live="loop" /></Animated.View>
        <Svg width={104} height={40} viewBox="0 0 104 40" style={{ position: 'absolute', bottom: 0 }}><Path d="M0 20L22 6L42 20L66 2L104 24V40H0Z" fill={WOOD} /></Svg>
      </View>
      <View style={{ marginTop: 12, width: 60, height: 5, borderRadius: 3, backgroundColor: LINE }} />
    </View>
  );
}

const SCENES: Record<Scene, (p: { v: SharedValue<number> }) => ReactNode> = {
  ticket: TicketScene, mail: MailScene, saved: SavedScene, card: CardScene, letter: LetterScene, search: SearchScene, scales: ScalesScene, photo: PhotoScene,
};

export function Vignette({ scene }: { scene: Scene }) {
  const still = useStill();
  const v = useSwing(2300);
  const S = SCENES[scene];
  return (
    <Animated.View entering={still ? undefined : FadeInDown.duration(520)} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: W, height: H }}>
      <S v={v} />
    </Animated.View>
  );
}
