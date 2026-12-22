import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, { Easing, FadeIn, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { IconBtn, Skeleton, Status, Tap } from '@/components/v3';
import { Grad, NoFace, Orb, YesFace } from '@/components/v3/premium/parts';
import { profName } from '@/components/v3/premium/helpers';
import { dRom, hhmm, letterNo } from '@/components/premium/kit';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, isDecided, useLetter, useMe } from '@/lib/queries';
import { useUI } from '@/store/ui';
import { useFrame } from '@/lib/frame';

/** Javob — the reply arrives as a face-down card; tapping flips it and marks it opened. */
export default function Reply() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const still = useReducedMotion();
  const q = useLetter(id);
  const me = useMe();
  const L = q.data;
  const busy = useRef(false);
  const [flipped, setFlipped] = useState(false);
  const rot = useSharedValue(0);
  const nudge = useSharedValue(0);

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

  const flip = () => {
    if (busy.current || !L) return;
    busy.current = true;
    setFlipped(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    rot.set(withTiming(1, { duration: still ? 0 : 750, easing: Easing.inOut(Easing.cubic) }));
    const started = Date.now();
    api.letters.open(id).then(
      (nl) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        qc.setQueryData(K.letter(id), nl);
        qc.invalidateQueries({ queryKey: K.letters });
        // let the face be read for a moment, then the full verdict
        setTimeout(() => router.replace(`/verdict/${id}`), Math.max(0, 1600 - (Date.now() - started)));
      },
      (e) => {
        busy.current = false;
        setFlipped(false);
        rot.set(withTiming(0, { duration: 300 }));
        say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
      },
    );
  };

  const close = () => (router.canGoBack() ? router.back() : router.navigate('/mail'));

  if (!L) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone, paddingTop: ins.top + 8 }}>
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

  return (
    <View style={{ flex: 1, backgroundColor: P.bone, paddingTop: ins.top + 8 }}>
      <StatusBar style="dark" />
      <View style={{ paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconBtn icon="x" label={t('Yopish')} onPress={close} />
        <Text style={{ fontFamily: TF.mono, fontSize: 12, color: P.meta }}>{dRom(at)} · {hhmm(at)}</Text>
      </View>
      <Animated.View entering={FadeIn.duration(300)} style={{ paddingHorizontal: 22, marginTop: 18 }}>
        <Text style={{ fontFamily: TF.display, fontSize: 36, letterSpacing: -1.4, color: P.ink }}>
          {t('Javob')} <Text style={{ fontFamily: TF.accent, letterSpacing: 0, color: P.coffee }}>{t('keldi')}</Text>
        </Text>
        <Text numberOfLines={1} style={{ marginTop: 4, fontFamily: TF.body, fontSize: 15, color: P.ink2 }}>{t('{m}dan', { m: D.master })}</Text>
      </Animated.View>

      <View style={{ alignItems: 'center', marginTop: 22 }}>
        <Tap onPress={flip} disabled={flipped} scale={0.98} label={t('Kartani aylantiring')} style={{ width: cw, height: ch }}>
          <Animated.View style={[{ position: 'absolute', width: cw, height: ch, borderRadius: 34, overflow: 'hidden', backgroundColor: P.mocha3, backfaceVisibility: 'hidden', boxShadow: '0 30px 50px -26px rgba(46,33,26,.7)' }, front]}>
            <Grad />
            <View style={{ position: 'absolute', right: -40, top: -26, width: 190, height: 190, borderRadius: 44, borderWidth: 22, borderColor: 'rgba(231,203,169,.07)' }} />
            <Orb size={260} cx={0.3} cy={0.4} r={0.6} stops={[['rgba(181,118,74,.7)', 0], ['rgba(111,78,55,.35)', 0.6], ['rgba(111,78,55,0)', 1]]} style={{ position: 'absolute', left: -60, bottom: -60 }} />
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: TF.accent, fontSize: 140, lineHeight: 150, color: P.latte }}>?</Text>
              <Text style={{ marginTop: 4, fontFamily: TF.bodySemi, fontSize: 16, color: P.onDark }}>{t('Kartani aylantiring')}</Text>
            </View>
            <Text style={{ position: 'absolute', left: 0, right: 0, bottom: 22, textAlign: 'center', fontFamily: TF.mono, fontSize: 11, letterSpacing: 1.6, color: '#B9A48F' }}>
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
