import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeInDown, interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useStill } from '@/lib/motion';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '@/components/Icon';
import { FitText, Tap } from '@/components/v3';
import { flushInterests } from '@/components/v3/auth/interests';
import { GROUND, type DiscKind } from '@/components/v3/disc/art';
import { Disc } from '@/components/v3/disc/Disc';
import { TF } from '@/theme/v3';
import { LANGS, useT } from '@/i18n';
import { useFrame } from '@/lib/frame';
import { authMethodsQuery, queryClient } from '@/lib/queries';
import { usePrefs, useSession } from '@/store/session';

const LIVES: { kind: DiscKind; word: string }[] = [
  { kind: 'horizon', word: 'Kapitan' }, { kind: 'bread', word: 'Nonvoy' }, { kind: 'orchestra', word: 'Dirijyor' },
  { kind: 'cup', word: 'Barista' }, { kind: 'plate', word: 'Shef' }, { kind: 'wheel', word: 'Kulol' },
];
const N = LIVES.length;
const at = (k: number) => LIVES[((k % N) + N) % N];
const STOPS = Array.from({ length: N + 1 }, (_, i) => i);
const GROUNDS = STOPS.map((i) => GROUND[at(i).kind].bg);

/** One disc on the line; it turns exactly as far as it travels, like a wheel. */
function Roller({ j, p, w, d, live }: { j: number; p: SharedValue<number>; w: number; d: number; live: boolean }) {
  const step = (w + d) / 2 + 24;
  const deg = (step / (Math.PI * d)) * 360;
  const st = useAnimatedStyle(() => {
    const off = j - p.get();
    return { transform: [{ translateX: off * step }, { rotate: `${off * deg}deg` }] };
  });
  return <Animated.View style={[{ position: 'absolute', left: (w - d) / 2, top: 0, width: d, height: d }, st]}><Disc kind={at(j).kind} size={d} live={live ? 'loop' : undefined} /></Animated.View>;
}

/** Start: signed in → home; language never chosen → /lang. Otherwise professions roll by one after another; "Boshlash" starts, "Kirish" is for members. */
export default function Splash() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W, height: H } = useFrame();
  const token = useSession((s) => s.token);
  const seenIntro = usePrefs((s) => s.seenIntro);
  const langPicked = usePrefs((s) => s.langPicked);
  const lang = usePrefs((s) => s.lang);
  const still = useStill();
  const [k, setK] = useState(0);
  const p = useSharedValue(0);

  // interests picked before login that never reached the server (e.g. no network) go out now
  useEffect(() => { if (token) flushInterests(); else queryClient.prefetchQuery(authMethodsQuery); }, [token]);

  useEffect(() => {
    p.set(still ? k : withTiming(k, { duration: 1000, easing: Easing.bezier(0.6, 0, 0.2, 1) }));
  }, [k, p, still]);

  // restarts after every change, so a swipe gets its full pause too
  useFocusEffect(useCallback(() => {
    if (token || still || (!langPicked && !seenIntro)) return;
    const id = setTimeout(() => setK(k + 1), 3000);
    return () => clearTimeout(id);
  }, [k, token, still, langPicked, seenIntro]));

  const ground = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(((p.get() % N) + N) % N, STOPS, GROUNDS) }));

  if (token) return <Redirect href={`/${usePrefs.getState().startTab}`} />;

  if (!langPicked && !seenIntro) return <Redirect href="/lang" />;

  const cur = at(k);
  const g = GROUND[cur.kind];
  const light = g.ink !== '#2B1A12'; // light text on a dark ground
  const d = Math.min(W * 0.88, H * 0.44, 420);
  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .onUpdate((e) => { p.set(k - e.translationX / W); })
    .onEnd((e) => {
      const dir = e.translationX < -50 || e.velocityX < -600 ? 1 : e.translationX > 50 || e.velocityX > 600 ? -1 : 0;
      if (dir) scheduleOnRN(setK, k + dir);
      else p.set(withSpring(k, { damping: 20 }));
    });

  return (
    <Animated.View style={[{ flex: 1, overflow: 'hidden', paddingTop: ins.top + 14, paddingBottom: Math.max(ins.bottom, 12) + 14 }, ground]}>
      <StatusBar style={light ? 'light' : 'dark'} />
      <View style={{ height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 }}>
        <Text style={{ fontFamily: TF.display, fontSize: 22, letterSpacing: -0.7, color: g.ink }}>birkun.</Text>
        <View style={{ flex: 1 }} />
        <Tap onPress={() => router.push('/lang')} label={LANGS[lang]} style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10 }}>
          <Icon name="globe" size={17} color={g.ink} />
          <Text style={{ fontFamily: TF.bodyMed, fontSize: 15, color: g.ink }}>{['Oʻz', 'Рус', 'Eng'][lang]}</Text>
        </Tap>
        <Tap role="link" onPress={() => router.push('/reg')} label={t('Kirish')} style={{ height: 44, justifyContent: 'center', paddingLeft: 16 }}>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 16, color: g.ink }}>{t('Kirish')}</Text>
        </Tap>
      </View>

      <GestureDetector gesture={pan}>
        <View style={{ flex: 1, justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={{ height: d }}>
            {[k - 1, k, k + 1].map((j) => <Roller key={j} j={j} p={p} w={W} d={d} live={j === k} />)}
          </View>
        </View>
      </GestureDetector>

      <View style={{ paddingHorizontal: 24 }}>
        <View accessible accessibilityRole="header" accessibilityLabel={`${t(cur.word)} ${t('bir kunga')}`}>
          <Animated.View key={k} entering={still ? undefined : FadeInDown.delay(260).duration(420)}>
            <FitText style={{ fontFamily: TF.display, fontSize: 64, lineHeight: 80, marginBottom: -14, letterSpacing: -2.8, color: g.ink }}>{t(cur.word)}</FitText>
          </Animated.View>
          <FitText style={{ fontFamily: TF.display, fontSize: 64, lineHeight: 80, letterSpacing: -2.8, color: g.soft }}>{t('bir kunga')}</FitText>
        </View>
        <Text style={{ fontFamily: TF.body, fontSize: 16, lineHeight: 23, color: g.ink, marginTop: 4, maxWidth: 340 }}>
          {t('Kasbingizni bir kunga almashtiring — usta yonida yoki haqiqiy smenada.')}
        </Text>
        <Tap onPress={() => router.push(seenIntro ? '/reg' : '/onb')} label={t('Boshlash')} style={{
          height: 60, marginTop: 22, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: light ? '#FFF6E6' : '#2B1A12',
        }}>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 18, color: light ? '#2B1A12' : '#FFF6E6' }}>{t('Boshlash')}</Text>
        </Tap>
      </View>
    </Animated.View>
  );
}
