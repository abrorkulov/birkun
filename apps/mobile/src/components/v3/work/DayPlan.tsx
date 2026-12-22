/** The plan of a day as a road for the sun. "Live it" sends the sun down the road and the card takes the colour of every hour. */
import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolateColor, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '@/components/Icon';
import { hours, Tap } from '@/components/v3';
import { Disc } from '@/components/v3/disc/Drawing';
import { useT } from '@/i18n';
import { tap } from '@/lib/haptics';
import { useStill } from '@/lib/motion';
import { skyAt } from '@/lib/sun';
import type { Door } from '@/lib/types';
import { TF } from '@/theme/v3';

const DARK = '#2B1A12';
const MILK = '#FBF3E6';
const SUN = 34;
const STEP_MS = 1250;

export function DayPlan({ d }: { d: Pick<Door, 'plan' | 'startTime' | 'endTime'> }) {
  const t = useT();
  const still = useStill();
  const steps = useMemo(() => [...d.plan, { t: d.endTime, n: '' }], [d.plan, d.endTime]);
  const skies = useMemo(() => steps.map((s) => skyAt(hours(s.t))), [steps]);
  const [tops, setTops] = useState<number[]>([]);
  const [cur, setCur] = useState(0);
  const [on, setOn] = useState(false);
  const v = useSharedValue(0);
  const at = useMemo(() => steps.map((_, i) => i), [steps]);
  const last = steps.length - 1;
  const ys = at.map((i) => tops[i] ?? i * 58);

  useEffect(() => () => cancelAnimation(v), [v]);
  useAnimatedReaction(() => Math.round(v.get()), (a, b) => { if (b !== null && a !== b) { scheduleOnRN(setCur, a); scheduleOnRN(tap); } });

  const play = () => {
    if (on) { cancelAnimation(v); setOn(false); v.set(withTiming(0, { duration: 400 })); return; }
    if (still) { setCur(cur === last ? 0 : last); v.set(cur === last ? 0 : last); return; }
    setOn(true);
    v.set(0);
    v.set(withDelay(250, withTiming(last, { duration: STEP_MS * last, easing: Easing.inOut(Easing.quad) }, (ok) => { if (ok) scheduleOnRN(setOn, false); })));
  };

  const ground = skies.map((s) => s.bg);
  const inks = skies.map((s) => (s.light ? MILK : DARK));
  const bg = useAnimatedStyle(() => ({ backgroundColor: at.length > 1 ? interpolateColor(v.get(), at, ground) : ground[0] }));
  const ink = useAnimatedStyle(() => ({ color: at.length > 1 ? interpolateColor(v.get(), at, inks) : inks[0] }));
  const rail = useAnimatedStyle(() => ({ backgroundColor: at.length > 1 ? interpolateColor(v.get(), at, inks) : inks[0] }));
  const sun = useAnimatedStyle(() => {
    const i = Math.min(last, Math.floor(v.get()));
    const a = ys[i];
    const y = a + ((ys[i + 1] ?? a) - a) * (v.get() - i);
    return { transform: [{ translateY: y - 5 }, { rotate: `${(y * 360) / (Math.PI * SUN)}deg` }] };
  });

  return (
    <Animated.View style={[{ borderRadius: 26, padding: 18, overflow: 'hidden' }, bg]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Animated.Text accessibilityRole="header" style={[{ fontFamily: TF.display, fontSize: 22, letterSpacing: -0.6 }, ink]}>{t('Kun rejasi')}</Animated.Text>
          <Animated.Text style={[{ marginTop: 1, fontFamily: TF.bodyMed, fontSize: 13, opacity: 0.8 }, ink]}>{d.startTime}–{d.endTime}</Animated.Text>
        </View>
        <Tap onPress={play} label={on ? t('Toʻxtatish') : t('Kunni yashab koʻrish')} style={{ height: 42, borderRadius: 21, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#EFA94A' }}>
          <Icon name={on ? 'x' : 'play'} size={15} color={DARK} fill={on ? undefined : DARK} />
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: DARK }}>{on ? steps[cur]?.t : t('Yashab koʻrish')}</Text>
        </Tap>
      </View>
      <View style={{ marginTop: 16 }}>
        <Animated.View style={[{ position: 'absolute', left: 16, top: 12, bottom: 16, width: 2, borderRadius: 1, opacity: 0.28 }, rail]} />
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: SUN, height: SUN, zIndex: 1 }, sun]}><Disc kind="sun" size={SUN} /></Animated.View>
        {steps.map((s, i) => (
          <Step key={i} i={i} v={v} ink={ink} rail={rail} time={s.t} text={s.n || t('Kun tugadi')} last={i === last}
            onTop={(y) => setTops((a) => { if (a[i] === y) return a; const b = [...a]; b[i] = y; return b; })} />
        ))}
      </View>
    </Animated.View>
  );
}

function Step({ i, v, ink, rail, time, text, last, onTop }: { i: number; v: SharedValue<number>; ink: object; rail: object; time: string; text: string; last: boolean; onTop: (y: number) => void }) {
  // the step under the sun leans towards you, the rest wait
  const st = useAnimatedStyle(() => { const near = Math.max(0, 1 - Math.abs(v.get() - i) * 1.4); return { opacity: 0.68 + 0.32 * near, transform: [{ translateX: near * 6 }] }; });
  return (
    <View onLayout={(e) => onTop(e.nativeEvent.layout.y)} style={{ minHeight: last ? 26 : 56, flexDirection: 'row' }}>
      <View style={{ width: SUN, alignItems: 'center', paddingTop: 8 }}><Animated.View style={[{ width: 9, height: 9, borderRadius: 5 }, rail]} /></View>
      <Animated.View style={[{ flex: 1, flexDirection: 'row', gap: 10, paddingLeft: 10, paddingTop: 1, paddingBottom: last ? 0 : 14 }, st]}>
        <Animated.Text style={[{ width: 50, fontFamily: TF.displaySemi, fontVariant: ['tabular-nums'], fontSize: 17, lineHeight: 23 }, ink]}>{time}</Animated.Text>
        <Animated.Text style={[{ flex: 1, fontFamily: TF.bodyMed, fontSize: 15, lineHeight: 22 }, ink]}>{text}</Animated.Text>
      </Animated.View>
    </View>
  );
}
