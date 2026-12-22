import { useEffect, type ReactNode } from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Tap } from '@/components/v3';
import { Brand, Cta, Mono, Orb } from '@/components/v3/auth/kit';
import { flushInterests } from '@/components/v3/auth/interests';
import { marked } from '@/components/v3/auth/words';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { authMethodsQuery, queryClient } from '@/lib/queries';
import { usePrefs, useSession } from '@/store/session';

const S = { x: 0.2, y: 0 };
const E = { x: 0.8, y: 1 };

/** One fanned card: rotates/translates around its base and gently sways. */
function FanCard({ w, h, r, rot, dx, dy, colors, delay, z, children }: {
  w: number; h: number; r: number; rot: number; dx: number; dy: number; colors: readonly [string, string]; delay: number; z: number; children: ReactNode;
}) {
  const v = useSharedValue(0);
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(withDelay(delay, withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) })));
    v.set(withDelay(delay + 650, withRepeat(withSequence(
      withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
    ), -1)));
  }, [delay, shown, v]);
  const st = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [
      { translateX: dx * shown.value },
      { translateY: dy + (1 - shown.value) * 30 - v.value * (z === 3 ? 6 : 3) },
      { rotate: `${rot * shown.value + (v.value - 0.5) * (z === 3 ? 1 : 1.6)}deg` },
    ],
  }));
  const shadow: ViewStyle = z === 3
    ? { boxShadow: '0 30px 50px -16px rgba(46,33,26,.45)' }
    : { boxShadow: '0 18px 36px -18px rgba(46,33,26,.35)' };
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: w, height: h, zIndex: z, borderRadius: r, overflow: 'hidden' }, shadow, st]}>
      <LinearGradient colors={colors} start={S} end={E} style={{ flex: 1, padding: 18 }}>{children}</LinearGradient>
    </Animated.View>
  );
}

/** Splash — artboard Splash.dc.html. Signed in → home; otherwise a landing with "Boshlash" / "Kirish". */
export default function Splash() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const token = useSession((s) => s.token);
  const seenIntro = usePrefs((s) => s.seenIntro);

  // interests picked before login that never reached the server (e.g. no network) go out now
  useEffect(() => { if (token) flushInterests(); else queryClient.prefetchQuery(authMethodsQuery); }, [token]);

  if (token) return <Redirect href="/home" />;

  const life = marked(t('*Boshqa* hayot.'));
  const start = () => router.push(seenIntro ? '/reg' : '/lang');

  return (
    <View style={{ flex: 1, backgroundColor: P.bone, paddingTop: ins.top + 18, paddingBottom: Math.max(ins.bottom, 12) + 28 }}>
      <StatusBar style="dark" />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 26 }}>
        <Brand />
        <Mono size={11} spacing={1.5}>{t('TOSHKENT · 2026')}</Mono>
      </View>

      {/* fanned deck */}
      <View style={{ height: 360, alignItems: 'center', justifyContent: 'center', marginTop: 4 }}>
        <FanCard w={180} h={250} r={26} rot={-10} dx={-64} dy={4} colors={[P.caramelA, P.caramelB]} delay={120} z={1}>
          <Text style={{ fontFamily: TF.bodyBold, fontSize: 10, letterSpacing: 1.2, color: P.ink, marginTop: 6 }}>{t('NONVOYXONA')}</Text>
          <Text style={{ position: 'absolute', left: 18, bottom: 22, fontFamily: TF.display, fontSize: 34, letterSpacing: -1.2, color: P.ink }}>{t('Nonvoy')}</Text>
        </FanCard>
        <FanCard w={180} h={250} r={26} rot={8} dx={64} dy={8} colors={[P.bronze, P.walnut]} delay={220} z={2}>
          <Text style={{ alignSelf: 'flex-end', fontFamily: TF.bodyBold, fontSize: 10, letterSpacing: 1.2, color: P.onDark2, marginTop: 6 }}>{t('HAUTE CUISINE')}</Text>
          <Text style={{ position: 'absolute', right: 18, bottom: 22, fontFamily: TF.display, fontSize: 34, letterSpacing: -1.2, color: P.onDark }}>{t('Shef')}</Text>
        </FanCard>
        <FanCard w={210} h={290} r={30} rot={0} dx={0} dy={-6} colors={[P.mocha2, P.mocha3]} delay={0} z={3}>
          <Orb size={170} from="#8A6143" to="#3A2A20" style={{ right: -24, bottom: -30 }} />
          <Text style={{ fontFamily: TF.bodyBold, fontSize: 10, letterSpacing: 1.4, color: P.onDark, marginTop: 6 }}>{t('AVIATSIYA')}</Text>
          <View style={{ position: 'absolute', left: 20, bottom: 26 }}>
            <Text style={{ fontFamily: TF.display, fontSize: 40, lineHeight: 42, letterSpacing: -1.6, color: P.onDark }}>{t('Kapitan')}</Text>
            <Text style={{ fontFamily: TF.accent, fontSize: 19, color: P.latte, marginTop: -2 }}>{t('bir kunga')}</Text>
          </View>
        </FanCard>
      </View>

      <View style={{ flex: 1, paddingHorizontal: 26, paddingTop: 8 }}>
        <Text accessibilityRole="header" style={{ fontFamily: TF.display, fontSize: 54, lineHeight: 56, letterSpacing: -2.4, color: P.ink }}>
          {t('Bir kun.')}{'\n'}
          <Text style={{ fontFamily: TF.accent, color: P.coffee, letterSpacing: -1 }}>{life.i}</Text>{' '}{life.b}
        </Text>
        <Text style={{ fontFamily: TF.body, fontSize: 15, lineHeight: 23, color: P.ink2, marginTop: 14, maxWidth: 320 }}>
          {t('Kasbingizni bir kunga almashtiring — usta yonida yoki haqiqiy smenada.')}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 26 }}>
        <Cta label={t('Boshlash')} onPress={start} style={{ flex: 1 }} />
        <Tap onPress={() => router.push('/reg')} label={t('Kirish')} style={{
          height: 58, paddingHorizontal: 22, borderRadius: 29, borderWidth: 1, borderColor: '#D8CBB9', alignItems: 'center', justifyContent: 'center',
        }}>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{t('Kirish')}</Text>
        </Tap>
      </View>
    </View>
  );
}
