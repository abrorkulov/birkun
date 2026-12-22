/** Top of the home screen: the sky over Tashkent at this very hour. Pull the sun along to see who works at another hour. */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Tap } from '@/components/v3';
import { Thumb } from '@/components/v3/disc/Disc';
import { Disc } from '@/components/v3/disc/Drawing';
import { doorWords, PAD } from '@/components/v3/discover/parts';
import { span } from '@/components/v3/discover/dates';
import { useNow } from '@/components/v3/work/helpers';
import { useT } from '@/i18n';
import { tap } from '@/lib/haptics';
import { useStill } from '@/lib/motion';
import { clock, sunTimes } from '@/lib/sun';
import type { Door } from '@/lib/types';
import { router } from 'expo-router';
import { P, TF } from '@/theme/v3';

const NIGHT = '#2B1A12';
const DAWN = '#F0C896';
const DAY = '#EBDABF';
const DUSK = '#A4522C';
const DARK = '#2B1A12';
const MILK = '#FBF3E6';

const H = 168; // height of the scene
const GROUND_Y = 86; // the sun's top edge when it touches the horizon: half of it still shows over the roofs
const BODY = 74;

/** Drawn on a 390 × 168 sheet: mountains, the city, and the hill the page grows out of. */
const FAR = 'M0 108L28 88L52 98L98 58L128 82L170 46L206 80L236 64L276 98L318 66L352 90L390 72V168H0Z';
const SNOW = 'M98 58L84 70L93 69L99 76L105 68L112 69ZM170 46L154 60L164 59L171 68L178 59L185 59ZM318 66L306 76L314 76L319 81L325 74L330 75Z';
const CITY = 'M0 168V118H16V104H34V118H46V96H60V112H70V84H86V112H96V124H106V108Q106 90 122 86V80H124V86Q140 90 140 108V124H150V96H156V92H190V96H196V124H206V108Q206 90 222 86V80H224V86Q240 90 240 108V124H252V102H270V116H286L291 62L292 24H294L295 62L300 116H314V92H330V110H344V100H362V116H376V106H390V168Z';
const TOWER = 'M284 74Q293 66 302 74L299 82H287Z';
const WINDOWS = 'M50 102h3v4h-3zM54 109h3v4h-3zM74 90h3v4h-3zM79 98h3v4h-3zM74 106h3v4h-3zM20 109h3v4h-3zM27 109h3v4h-3zM256 108h3v4h-3zM263 108h3v4h-3zM318 98h3v4h-3zM323 106h3v4h-3zM318 114h3v4h-3zM348 106h3v4h-3zM355 112h3v4h-3zM380 112h3v4h-3zM170 110a4 5 0 0 1 8 0v14h-8z';
const HILL = 'M0 140Q70 120 150 134T300 134T390 126V169H0Z';
const STARS: [number, number, number][] = [[30, 26, 1.6], [76, 12, 1.1], [120, 34, 1.3], [186, 14, 1.5], [232, 36, 1], [262, 10, 1.4], [330, 30, 1.7], [366, 12, 1.1], [148, 4, 1], [306, 6, 1], [60, 44, 1]];

const hourOf = (ms: number) => { const d = new Date(ms + 5 * 36e5); return d.getUTCHours() + d.getUTCMinutes() / 60; };

export function Sky({ width: W, top, doors, line, title, children }: {
  width: number; top: number; doors: Door[]; /** greeting row, painted over the sky */ children: (ink: string) => ReactNode; title: string; /** quiet text when nobody is pulling the sun */ line?: string;
}) {
  const t = useT();
  const still = useStill();
  const now = useNow(60_000);
  const { rise, set } = useMemo(() => sunTimes(new Date(now)), [now]);
  const real = hourOf(now);
  const [pick, setPick] = useState<number | null>(null); // the hour under the finger, in halves
  const h = useSharedValue(still ? real : Math.max(0, real - 5));
  const from = useSharedValue(0);
  const last = useSharedValue(-1);
  const [held, setHeld] = useState(false);

  useEffect(() => { if (pick === null) h.set(still ? real : withTiming(real, { duration: 1500, easing: Easing.out(Easing.cubic) })); }, [real, pick, still, h]);
  // let go: the sun walks back to the real hour after a while
  useEffect(() => {
    if (pick === null || held) return;
    const id = setTimeout(() => setPick(null), 6000);
    return () => clearTimeout(id);
  }, [pick, held]);

  const hold = (v: number) => { setHeld(true); setPick(v); tap(); };
  const release = () => setHeld(false);

  const pan = Gesture.Pan().activeOffsetX([-8, 8]).failOffsetY([-14, 14])
    .onStart(() => { from.set(h.get()); })
    .onUpdate((e) => {
      const v = Math.max(0, Math.min(23.9, from.get() + (e.translationX / W) * 24));
      h.set(v);
      const half = Math.round(v * 2) / 2;
      if (half !== last.get()) { last.set(half); scheduleOnRN(hold, half); }
    })
    .onFinalize(() => { last.set(-1); scheduleOnRN(release); });

  const stops = [0, rise - 1.2, rise + 0.2, rise + 2.2, set - 2.2, set - 0.1, set + 1.1, 24];
  const bg = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(h.get(), stops, [NIGHT, NIGHT, DAWN, DAY, DAY, DUSK, NIGHT, NIGHT]) }));
  const ink = useAnimatedStyle(() => ({ color: interpolateColor(h.get(), [0, rise - 0.7, rise - 0.3, set - 0.9, set - 0.5, 24], [MILK, MILK, DARK, DARK, MILK, MILK]) }));
  const night = useAnimatedStyle(() => { const v = h.get(); return { opacity: v < rise ? Math.min(1, Math.max(0, (rise - v) / 1.2)) : v > set ? Math.min(1, (v - set) / 1.2) : 0 }; });
  const place = (v: number) => {
    'worklet';
    const day = v >= rise && v <= set;
    const k = day ? (v - rise) / (set - rise) : ((v < rise ? v + 24 : v) - set) / (24 - set + rise);
    // sun and moon change places over a quarter of an hour
    const up = Math.min(1, Math.max(0, 0.5 + 2 * Math.min(v - rise, set - v)));
    return { up, x: (v / 24) * (W - BODY), y: GROUND_Y - Math.sin(k * Math.PI) * (GROUND_Y - 2) };
  };
  const sun = useAnimatedStyle(() => { const p = place(h.get()); return { opacity: p.up, transform: [{ translateX: p.x }, { translateY: p.y }, { rotate: `${(p.x * 360) / (Math.PI * BODY)}deg` }] }; });
  const moon = useAnimatedStyle(() => { const p = place(h.get()); return { opacity: 1 - p.up, transform: [{ translateX: p.x }, { translateY: p.y }] }; });

  const at = pick ?? real;
  const working = useMemo(() => (pick === null ? [] : doors.filter((d) => { const s = span(d); return s.from <= pick && pick < s.to; })), [doors, pick]);
  const dark = at < rise - 0.5 || at > set - 0.7;
  const left = at < rise ? t('Quyosh {h} da chiqadi', { h: clock(rise) }) : at < set ? t('Quyosh {h} da botadi', { h: clock(set) }) : t('Ertaga quyosh {h} da chiqadi', { h: clock(rise) });
  const k = W / 390;

  return (
    <Animated.View style={[{ paddingTop: top, overflow: 'hidden' }, bg]}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: top + 54 }, night]}>
        <Svg width={W} height={60} viewBox="0 0 390 60">{STARS.map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill="#F1D9BC" />)}</Svg>
      </Animated.View>
      {children(dark ? MILK : DARK)}
      <Animated.Text accessibilityRole="header" style={[{ marginTop: 20, paddingHorizontal: PAD, fontFamily: TF.display, fontSize: 40, lineHeight: 43, letterSpacing: -1.4 }, ink]}>{title}</Animated.Text>

      {/* the hour and who is at work */}
      <View style={{ marginTop: 14, minHeight: 44, paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Animated.Text style={[{ fontFamily: TF.displaySemi, fontVariant: ['tabular-nums'], fontSize: 24, letterSpacing: -0.6 }, ink]}>{clock(at)}</Animated.Text>
        {pick === null ? (
          <Animated.Text numberOfLines={2} style={[{ flex: 1, fontFamily: TF.bodyMed, fontSize: 13, lineHeight: 18 }, ink]}>{line ?? left}</Animated.Text>
        ) : working.length ? (
          <Animated.View entering={FadeIn.duration(160)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flexDirection: 'row' }}>
              {working.slice(0, 4).map((d, i) => (
                <Tap key={d.id} onPress={() => router.push(doorWords(d, t).href)} label={doorWords(d, t).big} scale={0.9}
                  style={{ marginLeft: i ? -8 : 0, borderRadius: 22, borderWidth: 2, borderColor: dark ? MILK : P.white }}>
                  <Thumb door={d} size={38} />
                </Tap>
              ))}
            </View>
            <Animated.Text numberOfLines={2} style={[{ flex: 1, fontFamily: TF.bodySemi, fontSize: 13, lineHeight: 17 }, ink]}>
              {t('Ish payti: {w}', { w: working.length > 2 ? working.length : working.map((d) => doorWords(d, t).big).join(', ') })}
            </Animated.Text>
          </Animated.View>
        ) : (
          <Animated.Text style={[{ flex: 1, fontFamily: TF.bodyMed, fontSize: 13, lineHeight: 18 }, ink]}>{t('Bu soatda hamma dam oladi')}</Animated.Text>
        )}
      </View>

      <GestureDetector gesture={pan}>
        <View accessible accessibilityRole="adjustable" accessibilityLabel={t('Quyoshni suring: boshqa soatda kim ishlaydi')} accessibilityValue={{ text: clock(at) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => { const v = Math.max(0, Math.min(23.5, Math.round(at) + (e.nativeEvent.actionName === 'increment' ? 1 : -1))); h.set(v); hold(v); release(); }}
          style={{ height: H * k, marginTop: -6 }}>
          <View pointerEvents="none" style={{ width: W, height: H, transformOrigin: '0% 100%', position: 'absolute', bottom: 0 }}>
            <Animated.View style={[{ position: 'absolute', width: BODY, height: BODY }, sun]}><Disc kind="sun" size={BODY} /></Animated.View>
            <Animated.View style={[{ position: 'absolute', width: BODY, height: BODY, padding: 12 }, moon]}>
              <Svg width={50} height={50} viewBox="0 0 50 50"><Path d="M33 4A22 22 0 1 0 46 33A18 18 0 0 1 33 4Z" fill="#F1D9BC" /></Svg>
            </Animated.View>
          </View>
          <Svg pointerEvents="none" width={W} height={H * k} viewBox="0 0 390 168" style={{ position: 'absolute', bottom: -1 }}>
            <Path d={FAR} fill="#8F603C" opacity={0.42} />
            <Path d={SNOW} fill={MILK} opacity={0.75} />
            <Path d={CITY} fill="#4D2A18" opacity={0.86} />
            <Path d={TOWER} fill="#4D2A18" />
          </Svg>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, bottom: -1 }, night]}>
            <Svg width={W} height={H * k} viewBox="0 0 390 168"><Path d={WINDOWS} fill="#EFA94A" /></Svg>
          </Animated.View>
          <Svg pointerEvents="none" width={W} height={H * k} viewBox="0 0 390 168" style={{ position: 'absolute', bottom: -1 }}><Path d={HILL} fill={P.bone} /></Svg>
        </View>
      </GestureDetector>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 8, backgroundColor: P.bone }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: PAD, right: PAD, bottom: 6, alignItems: 'center' }}>
        <Text style={{ fontFamily: TF.bodyMed, fontSize: 12, color: P.meta }}>{t('Quyoshni suring: boshqa soatda kim ishlaydi')}</Text>
      </View>
    </Animated.View>
  );
}
