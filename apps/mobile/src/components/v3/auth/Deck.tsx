/** Welcome screen pieces: fanned life cards and falling confetti (artboard Tayyor.dc.html). */
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { DayRing, hours } from '@/components/v3';
import { tap } from '@/components/ui';
import type { Door } from '@/lib/types';
import { P, TF } from '@/theme/v3';
import { Orb } from './kit';
import { fitSize, type doorWords } from './words';

const EASE = Easing.bezier(0.2, 0.8, 0.2, 1);

/** `slot` -1 / 0 / 1 = left / middle / right of the fan. */
export function DeckCard({ door, words, slot, on, alt, onPress }: {
  door: Door; words: ReturnType<typeof doorWords>; slot: number; on: boolean; alt?: boolean; onPress: () => void;
}) {
  const dark = door.type === 'premium';
  const ink = dark ? P.onDark : P.ink;
  const lift = on ? -14 : slot === 0 ? 0 : 14;
  const dealt = useSharedValue(0);
  const y = useSharedValue(lift);
  useEffect(() => { dealt.set(withDelay((slot + 1) * 80, withTiming(1, { duration: 700, easing: EASE }))); }, [dealt, slot]);
  useEffect(() => { y.set(withTiming(lift, { duration: 350, easing: EASE })); }, [lift, y]);
  const st = useAnimatedStyle(() => ({
    opacity: dealt.value,
    transform: [{ translateX: slot * 58 * dealt.value }, { translateY: y.value + (1 - dealt.value) * 60 }, { rotate: `${slot * 8 * dealt.value}deg` }],
  }));
  return (
    <Animated.View style={[{
      position: 'absolute', left: '50%', marginLeft: -92, top: 24, width: 184, height: 290, borderRadius: 28, transformOrigin: '50% 100%', zIndex: on ? 3 : slot === 0 ? 2 : 1,
      boxShadow: on ? '0 34px 50px -22px rgba(46,33,26,.6)' : '0 18px 30px -20px rgba(46,33,26,.45)',
    }, st]}>
      <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="radio" accessibilityState={{ selected: on, checked: on }}
        accessibilityLabel={`${words.big}, ${words.small}, ${words.when}, ${words.price}`} style={{ flex: 1 }}>
        <LinearGradient colors={!dark ? [P.caramelA, P.caramelB] : alt ? ['#6F4E37', '#4A3326'] : [P.mocha2, P.mocha3]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ flex: 1, borderRadius: 28, overflow: 'hidden' }}>
          <Orb size={180} from={dark ? 'rgba(231,203,169,.22)' : '#F7E7D2'} to={dark ? '#E7CBA9' : '#D7B48C'} fade style={{ right: -50, bottom: -60 }} />
          <View style={{ position: 'absolute', right: 16, top: 16 }}>
            <DayRing from={hours(door.startTime)} to={hours(door.endTime)} size={52} stroke={5} color={dark ? P.latte : P.coffee} track={dark ? 'rgba(247,242,234,.14)' : 'rgba(46,33,26,.14)'} />
          </View>
          <Text numberOfLines={2} style={{ position: 'absolute', left: 18, top: 20, right: 74, fontFamily: TF.bodyBold, fontSize: 10, lineHeight: 13, letterSpacing: 0.9, color: ink, opacity: 0.8 }}>{door.prof}</Text>
          <View style={{ position: 'absolute', left: 18, right: 18, top: 112 }}>
            <Text numberOfLines={1} style={{ fontFamily: TF.display, fontSize: fitSize(words.big, 148, 38), lineHeight: 42, letterSpacing: -1.5, color: ink }}>{words.big}</Text>
            <Text numberOfLines={3} style={{ fontFamily: TF.accent, fontSize: 19, lineHeight: 21, color: ink, opacity: 0.85 }}>{words.small}</Text>
          </View>
          <View style={{ position: 'absolute', left: 18, right: 18, bottom: 18, gap: 2 }}>
            <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 11, color: ink, opacity: 0.75 }}>{words.when}</Text>
            <Text numberOfLines={1} style={{ fontFamily: TF.displaySemi, fontSize: 17, color: ink }}>{words.price}</Text>
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const COL = ['#E7CBA9', '#D7B48C', '#6F4E37', '#B98A62', '#2E211A', '#EBD3B4'];
/** x, y (artboard px, 390 wide), colour index. Kept clear of the heading: a bit touching a letter reads as an accent. */
const BITS = [
  [150, 26, 0], [118, 48, 1], [332, 104, 2], [356, 150, 3], [318, 76, 4], [370, 82, 5], [12, 262, 2], [374, 318, 0], [10, 418, 3],
  [376, 452, 1], [224, 44, 1], [348, 128, 3], [186, 36, 0], [372, 236, 5], [96, 24, 2], [330, 158, 0], [24, 600, 1], [364, 590, 2],
];

function Bit({ i }: { i: number }) {
  const [x, y, c] = BITS[i];
  const kind = i % 3;
  const v = useSharedValue(0);
  useEffect(() => { v.set(withDelay(i * 40, withTiming(1, { duration: 900, easing: EASE }))); }, [i, v]);
  const st = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (v.value - 1) * 60 }, { rotate: `${((i * 37) % 180) * v.value}deg` }] }));
  return (
    <Animated.View style={[{
      position: 'absolute', left: `${(x / 390) * 100}%`, top: y, width: [6, 10, 4][kind], height: [6, 4, 12][kind], borderRadius: kind === 0 ? 3 : 2, backgroundColor: COL[c],
    }, st]} />
  );
}

/** Falls once, on arrival. */
export function Confetti() {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      {BITS.map((_, i) => <Bit key={i} i={i} />)}
    </View>
  );
}
