import { useEffect, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, { Easing, cancelAnimation, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Defs, LinearGradient as SvgLinear, Polygon, Stop } from 'react-native-svg';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { WaxSeal } from '@/components/Paper';
import { Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { hm } from '@/lib/format';
import { K, useAct, useLetter, useMe } from '@/lib/queries';
import { useFrame } from '@/lib/frame';

const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const letterNo = (id: string) => {
  const n = parseInt(id.replace(/[^0-9a-f]/gi, '').slice(0, 6), 16);
  return String(Number.isNaN(n) ? 0 : n % 10000).padStart(4, '0');
};

const RING = 377; // 2πr, r = 60
const HOLD_MS = 750; // prototype: +0.04 every 30ms
const ACircle = Animated.createAnimatedComponent(Circle);

/** Screen 45 · Reply envelope, press & hold the seal — design-ref/screens.html L224 */
export default function Reply() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const q = useLetter(id);
  const me = useMe();
  const open = useAct(api.letters.open, [K.letters, K.letter(id)]);
  const L = q.data;

  const hold = useSharedValue(0);
  const ticker = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const busy = useRef(false);

  const stopTicks = () => { clearInterval(ticker.current); ticker.current = undefined; };
  useEffect(() => stopTicks, []);

  const ring = useAnimatedProps(() => ({ strokeDashoffset: RING * (1 - hold.get()) }));
  const sealStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 - hold.get() * 0.08 }] }));

  const reset = () => {
    cancelAnimation(hold);
    hold.set(withTiming(0, { duration: 180, easing: Easing.out(Easing.quad) }));
  };

  const broken = () => {
    stopTicks();
    if (busy.current) return;
    busy.current = true;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    open.mutate(id, {
      onSuccess: () => router.replace(`/verdict/${id}`),
      onError: () => { busy.current = false; reset(); },
    });
  };

  const pressIn = () => {
    if (busy.current) return;
    const left = HOLD_MS * (1 - hold.get());
    hold.set(withTiming(1, { duration: left, easing: Easing.linear }, (fin) => {
      'worklet';
      if (fin) scheduleOnRN(broken);
    }));
    stopTicks();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    ticker.current = setInterval(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}), 150);
  };

  const pressOut = () => {
    stopTicks();
    if (busy.current || hold.get() >= 1) return;
    reset();
  };

  const bg = <Radial cx={0.5} cy={0.4} rx={1.2} ry={0.6} stops={[['#3d171a', 0], ['#140809', 0.75], ['#140809', 1]]} />;
  const close = (
    <Pressable hitSlop={12} onPress={() => { tap(); router.canGoBack() ? router.back() : router.navigate('/mail'); }}
      style={{ position: 'absolute', left: 22, top: ins.top + 10, zIndex: 2 }}>
      <Icon name="x" size={22} />
    </Pressable>
  );

  if (!L) {
    return (
      <View style={{ flex: 1, backgroundColor: '#140809', paddingTop: ins.top }}>
        {bg}{close}
        <Status loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
      </View>
    );
  }

  const D = L.door;
  const at = new Date(L.decidedAt ?? L.createdAt);
  const name = me.data ? `${me.data.name}${me.data.surname ? ` ${me.data.surname[0]}.` : ''}` : '';
  const envW = Math.min(310, W - 50);
  const envH = 360;
  const flapH = 200;

  return (
    <View style={{ flex: 1, backgroundColor: '#140809', paddingTop: ins.top, alignItems: 'center' }}>
      {bg}{close}

      <View style={{ marginTop: 34, alignItems: 'center', gap: 8, paddingHorizontal: 40 }}>
        <Text style={{ fontFamily: F.monoBold, fontSize: 10, letterSpacing: 2, color: '#c9a17a' }}>
          {at.getDate()}.{ROM[at.getMonth()]}.{at.getFullYear()} · {hm(at)}
        </Text>
        <Text style={{ fontFamily: F.fell, fontSize: 36, lineHeight: 38, color: C.ink, textAlign: 'center' }}>{t('Sizga javob keldi')}</Text>
        <Text style={{ fontFamily: F.fellItalic, fontSize: 16, color: '#c9b29a', textAlign: 'center' }}>{t('{m}dan', { m: D.master })}</Text>
      </View>

      {/* envelope */}
      <View style={{
        marginTop: 44, width: envW, height: envH, transform: [{ rotate: '-2deg' }],
        boxShadow: '0 34px 44px -18px rgba(0,0,0,.9), inset 0 0 50px rgba(120,80,40,.12)',
      }}>
        <Linear angle={175} stops={[[C.paper, 0], [C.paper2, 1]]} />
        <Svg width={envW} height={flapH} style={{ position: 'absolute', left: 0, top: 0 }}>
          <Defs>
            <SvgLinear id="rflap" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={C.paperFlap} />
              <Stop offset="1" stopColor={C.paperFlap2} />
            </SvgLinear>
          </Defs>
          <Polygon points={`0,0 ${envW},0 ${envW / 2},${flapH}`} fill="url(#rflap)" />
        </Svg>

        {/* postmark */}
        <View style={{
          position: 'absolute', top: 12, right: 14, width: 74, height: 74, borderRadius: 37, alignItems: 'center', justifyContent: 'center',
          borderWidth: 1.5, borderColor: 'rgba(58,42,28,.55)', transform: [{ rotate: '12deg' }],
        }}>
          <View style={{ position: 'absolute', left: 3.5, top: 3.5, right: 3.5, bottom: 3.5, borderRadius: 32, borderWidth: 1, borderColor: 'rgba(58,42,28,.35)' }} />
          <Text style={{ fontFamily: F.monoBold, fontSize: 8, lineHeight: 11.2, letterSpacing: 0.64, color: 'rgba(58,42,28,.7)', textAlign: 'center' }}>
            {(D.city || 'TOSHKENT').toUpperCase()}{'\n'}{at.getDate()} {ROM[at.getMonth()]} {at.getFullYear()}{'\n'}BIRKUN
          </Text>
        </View>

        {/* hold progress ring */}
        <Svg width={130} height={130} viewBox="0 0 130 130" style={{ position: 'absolute', left: envW / 2 - 65, top: 136 }} pointerEvents="none">
          <Circle cx={65} cy={65} r={60} fill="none" stroke="rgba(142,27,23,.2)" strokeWidth={3} />
          <ACircle cx={65} cy={65} r={60} fill="none" stroke={C.amber} strokeWidth={3} strokeLinecap="round"
            strokeDasharray={RING} animatedProps={ring} transform="rotate(-90 65 65)" />
        </Svg>

        {/* the seal */}
        <Pressable onPressIn={pressIn} onPressOut={pressOut} hitSlop={10}
          style={{ position: 'absolute', top: 156, left: envW / 2 - 45, width: 90, height: 90 }}>
          <Animated.View style={sealStyle}>
            <WaxSeal size={90} style={{ boxShadow: '0 6px 12px rgba(0,0,0,.45), inset 0 0 0 7px rgba(0,0,0,.15)' }} />
          </Animated.View>
        </Pressable>

        <View style={{ position: 'absolute', left: 20, bottom: 18, gap: 3 }}>
          <Text style={{ fontFamily: F.fellItalic, fontSize: 16, color: '#3a2a1c' }}>{t('{m}ga', { m: name })}</Text>
          <Text style={{ fontFamily: F.mono, fontSize: 10, color: C.paperMuted }}>{t('XAT №')} {letterNo(L.id)} · {D.prof} · {D.roman}</Text>
        </View>
      </View>

      <View style={{ marginTop: 40, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name="fingerprint" size={18} color={C.amber} />
        <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.amber }}>
          {open.isPending ? t('Ochilmoqda…') : t('Muhrni bosib turing — ochiladi')}
        </Text>
      </View>
    </View>
  );
}
