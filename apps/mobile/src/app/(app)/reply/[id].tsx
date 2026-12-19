import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing, FadeIn, cancelAnimation, interpolate, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useQueryClient } from '@tanstack/react-query';
import Svg, { Circle, Defs, LinearGradient as SvgLinear, Polygon, Polyline, Stop } from 'react-native-svg';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { WaxSeal } from '@/components/Paper';
import { Status } from '@/components/ui';
import { IconBtn, Skeleton } from '@/components/kit';
import { ROM, hhmm, letterNo } from '@/components/premium/kit';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, isDecided, useLetter, useMe } from '@/lib/queries';
import { useUI } from '@/store/ui';
import { useFrame } from '@/lib/frame';

const BG = '#140809';
const SEAL = 92;
const RING_R = 62;
const RING = 2 * Math.PI * RING_R;
const HOLD_MS = 1100;
const ACircle = Animated.createAnimatedComponent(Circle);
const APolyline = Animated.createAnimatedComponent(Polyline);

/** Half of the wax seal (left or right), so it can split along the crack. */
function SealHalf({ side }: { side: 'l' | 'r' }) {
  return (
    <View style={{ position: 'absolute', top: 0, left: side === 'l' ? 0 : SEAL / 2, width: SEAL / 2, height: SEAL, overflow: 'hidden' }}>
      <WaxSeal size={SEAL} style={{ position: 'absolute', left: side === 'l' ? 0 : -SEAL / 2, top: 0, boxShadow: 'inset 0 0 0 7px rgba(0,0,0,.15)' }} />
    </View>
  );
}

/** Screen 45 · Reply envelope, press & hold the seal — design-ref/screens.html L224 */
export default function Reply() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const q = useLetter(id);
  const me = useMe();
  const L = q.data;
  const [phase, setPhase] = useState<'idle' | 'hold' | 'open'>('idle');

  const hold = useSharedValue(0);
  const crack = useSharedValue(0);
  const ticker = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const busy = useRef(false);

  const stopTicks = () => { clearInterval(ticker.current); ticker.current = undefined; };
  useEffect(() => stopTicks, []);

  // already opened (or not answered yet) → go to the right screen
  useEffect(() => {
    if (!L || busy.current) return;
    if (!isDecided(L)) router.replace(`/sealed/${L.id}`);
    else if (L.openedAt) router.replace(`/verdict/${L.id}`);
  }, [L]);

  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: RING * (1 - hold.value) }));
  const crackProps = useAnimatedProps(() => ({ strokeOpacity: interpolate(hold.value, [0.25, 1], [0, 1], 'clamp') * (1 - crack.value) }));
  const sealStyle = useAnimatedStyle(() => {
    const h = hold.value;
    const shake = h > 0.45 && crack.value === 0 ? Math.sin(h * 90) * 2.2 * h : 0;
    return { transform: [{ scale: 1 - h * 0.07 + crack.value * 0.05 }, { rotate: `${shake}deg` }] };
  });
  const leftStyle = useAnimatedStyle(() => ({
    opacity: 1 - crack.value,
    transform: [{ translateX: -34 * crack.value }, { translateY: 26 * crack.value }, { rotate: `${-28 * crack.value}deg` }],
  }));
  const rightStyle = useAnimatedStyle(() => ({
    opacity: 1 - crack.value,
    transform: [{ translateX: 34 * crack.value }, { translateY: 26 * crack.value }, { rotate: `${28 * crack.value}deg` }],
  }));
  const flapStyle = useAnimatedStyle(() => ({
    transformOrigin: 'top',
    transform: [{ perspective: 700 }, { rotateX: `${crack.value * 165}deg` }],
    opacity: 1 - crack.value * 0.35,
  }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: Math.max(hold.value * 0.5, crack.value) }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: 1 - crack.value }));

  const reset = () => {
    cancelAnimation(hold);
    hold.value = withTiming(0, { duration: 220, easing: Easing.out(Easing.quad) });
    setPhase('idle');
  };

  const broken = () => {
    stopTicks();
    if (busy.current) return;
    busy.current = true;
    setPhase('open');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    crack.value = withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) });
    const started = Date.now();
    api.letters.open(id).then(
      (nl) => {
        qc.setQueryData(K.letter(id), nl);
        qc.invalidateQueries({ queryKey: K.letters });
        setTimeout(() => router.replace(`/verdict/${id}`), Math.max(0, 700 - (Date.now() - started)));
      },
      (e) => {
        busy.current = false;
        crack.value = withTiming(0, { duration: 250 });
        reset();
        say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
      },
    );
  };

  const pressIn = () => {
    if (busy.current) return;
    setPhase('hold');
    const left = HOLD_MS * (1 - hold.value);
    hold.value = withTiming(1, { duration: left, easing: Easing.inOut(Easing.quad) }, (fin) => {
      'worklet';
      if (fin) scheduleOnRN(broken);
    });
    stopTicks();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    let n = 0;
    ticker.current = setInterval(() => {
      n++;
      Haptics.impactAsync(n > 5 ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }, 140);
  };

  const pressOut = () => {
    stopTicks();
    if (busy.current || hold.value >= 1) return;
    reset();
  };

  const bg = <Radial cx={0.5} cy={0.42} rx={1.2} ry={0.6} stops={[['#3d171a', 0], [BG, 0.75], [BG, 1]]} />;
  const close = (
    <View style={{ position: 'absolute', left: 20, top: ins.top + 8, zIndex: 2 }}>
      <IconBtn icon="x" label={t('Yopish')} onPress={() => (router.canGoBack() ? router.back() : router.navigate('/mail'))} />
    </View>
  );

  if (!L) {
    return (
      <View style={{ flex: 1, backgroundColor: BG, paddingTop: ins.top }}>
        {bg}{close}
        {q.isLoading ? (
          <View style={{ alignItems: 'center', gap: 16, paddingTop: 90 }}>
            <Skeleton w={220} h={30} />
            <Skeleton w={290} h={340} r={2} />
          </View>
        ) : (
          <Status error={q.error ?? new Error('Xat topilmadi')} onRetry={() => q.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
        )}
      </View>
    );
  }

  const D = L.door;
  const at = new Date(L.decidedAt ?? L.createdAt);
  const name = me.data ? `${me.data.name}${me.data.surname ? ` ${me.data.surname}` : ''}` : '';
  const envW = Math.min(310, W - 50);
  const envH = 350;
  const flapH = 196;
  const sealTop = 150;
  const cx = envW / 2;
  const cy = sealTop + SEAL / 2;
  const box = (RING_R + 6) * 2;

  return (
    <View style={{ flex: 1, backgroundColor: BG, paddingTop: ins.top, alignItems: 'center' }}>
      {bg}{close}

      <Animated.View entering={FadeIn.duration(320)} style={{ marginTop: 64, alignItems: 'center', gap: 8, paddingHorizontal: 40 }}>
        <Text style={{ fontFamily: F.monoBold, fontSize: 10, letterSpacing: 2, color: '#c9a17a' }}>
          {at.getDate()}.{ROM[at.getMonth()]}.{at.getFullYear()} · {hhmm(at)}
        </Text>
        <Text style={{ fontFamily: F.fell, fontSize: 34, lineHeight: 38, color: C.ink, textAlign: 'center' }}>{t('Sizga javob keldi')}</Text>
        <Text style={{ fontFamily: F.fellItalic, fontSize: 16, color: '#c9b29a', textAlign: 'center' }}>{t('{m}dan', { m: D.master })}</Text>
      </Animated.View>

      {/* envelope */}
      <View style={{ marginTop: 34, width: envW, height: envH, transform: [{ rotate: '-2deg' }], boxShadow: '0 34px 44px -18px rgba(0,0,0,.9)' }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>
          <Linear angle={175} stops={[[C.paper, 0], [C.paper2, 1]]} />
          {/* warm light escaping as the seal gives way */}
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: flapH + 40 }, glowStyle]} pointerEvents="none">
            <Radial cx={0.5} cy={0.15} rx={0.7} ry={0.6} stops={[['rgba(255,220,160,.85)', 0], ['rgba(255,220,160,0)', 1]]} />
          </Animated.View>
        </View>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: envW, height: flapH }, flapStyle]} pointerEvents="none">
          <Svg width={envW} height={flapH}>
            <Defs>
              <SvgLinear id="rflap" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={C.paperFlap} />
                <Stop offset="1" stopColor={C.paperFlap2} />
              </SvgLinear>
            </Defs>
            <Polygon points={`0,0 ${envW},0 ${envW / 2},${flapH}`} fill="url(#rflap)" />
          </Svg>
        </Animated.View>

        {/* postmark */}
        <View pointerEvents="none" style={{
          position: 'absolute', top: 12, right: 14, width: 74, height: 74, borderRadius: 37, alignItems: 'center', justifyContent: 'center',
          borderWidth: 1.5, borderColor: 'rgba(58,42,28,.55)', transform: [{ rotate: '12deg' }],
        }}>
          <View style={{ position: 'absolute', left: 3.5, top: 3.5, right: 3.5, bottom: 3.5, borderRadius: 32, borderWidth: 1, borderColor: 'rgba(58,42,28,.35)' }} />
          <Text style={{ fontFamily: F.monoBold, fontSize: 8, lineHeight: 11.2, letterSpacing: 0.64, color: 'rgba(58,42,28,.7)', textAlign: 'center' }}>
            {(D.city || 'TOSHKENT').toUpperCase()}{'\n'}{at.getDate()} {ROM[at.getMonth()]} {at.getFullYear()}{'\n'}BIRKUN
          </Text>
        </View>

        {/* hold progress ring, centred on the seal */}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: cx - box / 2, top: cy - box / 2, width: box, height: box }, ringStyle]}>
          <Svg width={box} height={box} viewBox={`0 0 ${box} ${box}`}>
            <Circle cx={box / 2} cy={box / 2} r={RING_R} fill="none" stroke="rgba(142,27,23,.18)" strokeWidth={4} />
            <ACircle cx={box / 2} cy={box / 2} r={RING_R} fill="none" stroke={C.amber} strokeWidth={4} strokeLinecap="round"
              strokeDasharray={`${RING} ${RING}`} animatedProps={ringProps} transform={`rotate(-90 ${box / 2} ${box / 2})`} />
          </Svg>
        </Animated.View>

        {/* the seal: press and hold */}
        <Pressable onPressIn={pressIn} onPressOut={pressOut} hitSlop={16} accessibilityRole="button" accessibilityLabel={t('Muhrni bosib turing — ochiladi')}
          style={{ position: 'absolute', top: sealTop, left: cx - SEAL / 2, width: SEAL, height: SEAL, cursor: 'pointer' } as never}>
          <Animated.View style={[{ width: SEAL, height: SEAL }, sealStyle]}>
            <Animated.View style={[{ position: 'absolute', width: SEAL, height: SEAL }, leftStyle]}><SealHalf side="l" /></Animated.View>
            <Animated.View style={[{ position: 'absolute', width: SEAL, height: SEAL }, rightStyle]}><SealHalf side="r" /></Animated.View>
            <View pointerEvents="none" style={{ position: 'absolute', width: SEAL, height: SEAL, borderRadius: SEAL / 2, boxShadow: '0 6px 12px rgba(0,0,0,.45)' }} />
            <Svg width={SEAL} height={SEAL} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
              <APolyline points={`${SEAL / 2},2 ${SEAL / 2 - 6},22 ${SEAL / 2 + 5},38 ${SEAL / 2 - 4},56 ${SEAL / 2 + 6},72 ${SEAL / 2},${SEAL - 2}`}
                fill="none" stroke="#2a0606" strokeWidth={2} strokeLinejoin="round" animatedProps={crackProps} />
            </Svg>
          </Animated.View>
        </Pressable>

        <View pointerEvents="none" style={{ position: 'absolute', left: 20, right: 20, bottom: 18, gap: 3 }}>
          <Text numberOfLines={1} style={{ fontFamily: F.fellItalic, fontSize: 16, color: '#3a2a1c' }}>{t('{m}ga', { m: name })}</Text>
          <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 10, color: C.paperMuted }}>{t('XAT №')} {letterNo(L.id)} · {D.prof} · {D.roman}</Text>
        </View>
      </View>

      <View style={{ marginTop: 34, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name={phase === 'open' ? 'mail' : 'fingerprint'} size={18} color={C.amber} />
        <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.amber }}>
          {phase === 'open' ? t('Ochilmoqda…') : phase === 'hold' ? t('Ushlab turing…') : t('Muhrni bosib turing — ochiladi')}
        </Text>
      </View>
    </View>
  );
}
