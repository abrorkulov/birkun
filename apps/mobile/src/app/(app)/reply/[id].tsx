import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { Easing, FadeIn, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { useStill } from '@/lib/motion';
import { useQueryClient } from '@tanstack/react-query';
import { Backdrop } from '@/components/v3/Backdrop';
import { IconBtn, Skeleton, Status, Tap } from '@/components/v3';
import { NoFace, YesFace } from '@/components/v3/premium/parts';
import { profName } from '@/components/v3/premium/helpers';
import { dRom, hhmm, letterNo } from '@/lib/premium';
import { discOf, GROUND } from '@/components/v3/disc/art';
import { Disc } from '@/components/v3/disc/Disc';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, isDecided, useLetter, useMe } from '@/lib/queries';
import { useUI } from '@/store/ui';
import { useFrame } from '@/lib/frame';
import { buzz, knock } from '@/lib/haptics';

/** Javob — the reply arrives as a face-down card with the master's disc on it; tapping flips it and marks it opened. */
export default function Reply() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const still = useStill();
  const q = useLetter(id);
  const me = useMe();
  const L = q.data;
  const busy = useRef(false);
  const [flipped, setFlipped] = useState(false);
  const rot = useSharedValue(0);
  const nudge = useSharedValue(0);
  const rise = useSharedValue(0);

  // already opened (or not answered yet) → go to the right screen
  useEffect(() => {
    if (!L || busy.current) return;
    if (!isDecided(L)) router.replace(`/sealed/${L.id}`);
    else if (L.openedAt) router.replace(`/verdict/${L.id}`);
  }, [L]);

  // a small wobble invites the tap
  useEffect(() => {
    if (still) return;
    const tm = setInterval(() => {
      if (!busy.current) nudge.set(withSequence(withTiming(-3, { duration: 140 }), withTiming(3, { duration: 200 }), withTiming(0, { duration: 140 })));
    }, 3200);
    return () => clearInterval(tm);
  }, [still, nudge]);

  const front = useAnimatedStyle(() => ({
    opacity: rot.value < 0.5 ? 1 : 0,
    transform: [{ perspective: 1200 }, { rotateY: `${rot.value * 180}deg` }, { rotateZ: `${nudge.value}deg` }],
  }));
  const back = useAnimatedStyle(() => ({
    opacity: rot.value >= 0.5 ? 1 : 0,
    transform: [{ perspective: 1200 }, { rotateY: `${rot.value * 180 - 180}deg` }, { scale: interpolate(rot.value, [0.5, 1], [0.96, 1], 'clamp') }],
  }));

  // a yes brings the sun up from behind the card
  const sun = useAnimatedStyle(() => ({ opacity: rise.get() ? 1 : 0, transform: [{ translateY: (1 - rise.get()) * 260 }, { scale: 0.5 + 0.5 * rise.get() }] }));

  const flip = () => {
    if (busy.current || !L) return;
    busy.current = true;
    setFlipped(true);
    knock('Medium');
    rot.set(withTiming(1, { duration: still ? 0 : 750, easing: Easing.inOut(Easing.cubic) }));
    if (L.status === 'accepted') rise.set(withDelay(still ? 0 : 420, withTiming(1, { duration: still ? 0 : 900, easing: Easing.out(Easing.cubic) })));
    const started = Date.now();
    api.letters.open(id).then(
      (nl) => {
        buzz('Success');
        qc.setQueryData(K.letter(id), nl);
        qc.invalidateQueries({ queryKey: K.letters });
        // let the face be read for a moment, then the full verdict
        setTimeout(() => router.replace(`/verdict/${id}`), Math.max(0, 2300 - (Date.now() - started)));
      },
      (e) => {
        busy.current = false;
        setFlipped(false);
        rot.set(withTiming(0, { duration: 300 }));
        rise.set(withTiming(0, { duration: 200 }));
        say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
      },
    );
  };

  const close = () => (router.canGoBack() ? router.back() : router.navigate('/mail'));

  if (!L) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone, paddingTop: ins.top + 8 }}>
        <Backdrop kind="road" />
        <StatusBar style="dark" />
        <View style={{ paddingHorizontal: 22 }}><IconBtn icon="x" label={t('Yopish')} onPress={close} /></View>
        {q.isLoading ? (
          <View style={{ padding: 22, gap: 14 }}>
            <Skeleton w={200} h={40} />
            <Skeleton h={410} r={34} />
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
  const cw = Math.min(310, W - 80);
  const ch = Math.round(cw * 410 / 310);
  const yes = L.status === 'accepted';
  const kind = discOf(D.icon);
  const g = GROUND[kind];
  const DISC = Math.min(cw * 0.84, ch * 0.62);
  const sunSize = Math.min(W * 1.3, 540);

  return (
    <View style={{ flex: 1, backgroundColor: P.bone, paddingTop: ins.top + 8, overflow: 'hidden' }}>
      <Backdrop kind="road" />
      <StatusBar style="dark" />
      <View style={{ zIndex: 1, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconBtn icon="x" label={t('Yopish')} onPress={close} />
        <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.meta }}>{dRom(at)} · {hhmm(at)}</Text>
      </View>
      <Animated.View entering={FadeIn.duration(300)} style={{ zIndex: 1, paddingHorizontal: 22, marginTop: 18 }}>
        <Text style={{ fontFamily: TF.display, fontSize: 36, letterSpacing: -1.4, color: P.ink }}>
          {t('Javob')} {t('keldi')}
        </Text>
        <Text numberOfLines={1} style={{ marginTop: 4, fontFamily: TF.body, fontSize: 15, color: P.ink2 }}>{t('{m}dan', { m: D.master })}</Text>
      </Animated.View>

      <View style={{ alignItems: 'center', marginTop: 22 }}>
        {yes && (
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (W - sunSize) / 2, top: (ch - sunSize) / 2 + 40 }, sun]}>
            <Disc kind="sun" size={sunSize} live="loop" />
          </Animated.View>
        )}
        <Tap onPress={flip} disabled={flipped} scale={0.98} label={t('Kartani aylantiring')} style={{ width: cw, height: ch }}>
          <Animated.View style={[{ position: 'absolute', width: cw, height: ch, borderRadius: 34, overflow: 'hidden', backgroundColor: g.bg, backfaceVisibility: 'hidden', boxShadow: '0 30px 50px -26px rgba(46,33,26,.7)' }, front]}>
            <View style={{ position: 'absolute', left: (cw - DISC) / 2, top: ch * 0.07 }}><Disc kind={kind} size={DISC} live="loop" /></View>
            <View style={{ position: 'absolute', left: 24, right: 24, bottom: 52, alignItems: 'center' }}>
              <Text style={{ textAlign: 'center', fontFamily: TF.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.7, color: g.ink }}>{t('Kartani aylantiring')}</Text>
            </View>
            <Text style={{ position: 'absolute', left: 0, right: 0, bottom: 22, textAlign: 'center', fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, letterSpacing: 0.2, color: g.soft }}>
              {`${t('XAT')} № ${letterNo(L.id)} · ${profName(t, D.prof).toUpperCase()}`}
            </Text>
          </Animated.View>
          <Animated.View style={[{ position: 'absolute', width: cw, height: ch, backfaceVisibility: 'hidden' }, back]} pointerEvents="none">
            {yes ? <YesFace l={L} name={name} style={{ flex: 1 }} /> : <NoFace l={L} name={name} style={{ flex: 1 }} lines={9} />}
          </Animated.View>
        </Tap>
      </View>

      <Text style={{ position: 'absolute', left: 0, right: 0, bottom: ins.bottom + 30, textAlign: 'center', fontFamily: TF.body, fontSize: 14, color: P.ink2 }}>
        {flipped ? t('Javob ochilmoqda…') : t('Bosing — javob ochiladi')}
      </Text>
    </View>
  );
}
