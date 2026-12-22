import { useEffect, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeInUp, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '@/components/Icon';
import { IconBtn, Status, Tap } from '@/components/v3';
import { Grad, Heart, PAD, Ring, doorWords, fitSize, priceShort } from '@/components/v3/discover/parts';
import { useT } from '@/i18n';
import { shareText } from '@/lib/actions';
import { initials } from '@/lib/format';
import { useFrame } from '@/lib/frame';
import { useDoor } from '@/lib/queries';
import type { Door } from '@/lib/types';
import { P, TF } from '@/theme/v3';

const MS = 5500;
type Slide = { kick: string; big: string; sub: string; quote?: boolean };

/** Hikoya — the door's day told in a few full-screen slides: its plan step by step, then the master's words. */
export default function Story() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useDoor(id);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  if (!q.data) {
    return (
      <View style={{ flex: 1, backgroundColor: P.ink, justifyContent: 'center' }}>
        <Status loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} />
        {!q.isLoading && (
          <Tap onPress={close} label={t('Yopish')} style={{ alignSelf: 'center', padding: 14 }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.onDark }}>{t('Yopish')}</Text>
          </Tap>
        )}
      </View>
    );
  }
  return <Player d={q.data} onClose={close} />;
}

function slidesOf(d: Door, t: (s: string, v?: Record<string, string | number>) => string): Slide[] {
  const who = d.masterShort || d.master;
  const out: Slide[] = d.plan.map((s, i) => ({
    kick: i === 0 ? t('KIRISH {t}', { t: s.t }) : s.t,
    big: s.n,
    sub: i === 0 ? `${d.prof} · ${d.place}` : who,
  }));
  if (d.quote) out.push({ kick: who.toUpperCase(), big: `«${d.quote.replace(/^[\s"«“„']+|[\s"»”']+$/g, '')}»`, sub: d.masterSub || d.prof, quote: true });
  if (!out.length) out.push({ kick: d.prof.toUpperCase(), big: d.title, sub: who });
  return out;
}

function Player({ d, onClose }: { d: Door; onClose: () => void }) {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const slides = slidesOf(d, t);
  const n = slides.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(false);
  const p = useSharedValue(0);
  const dark = d.type === 'premium';
  const w = doorWords(d, t);
  const s = slides[Math.min(i, n - 1)];

  const [held, setHeld] = useState(false);
  const stop = paused || held;
  const go = (k: number) => {
    if (k >= n) { setDone(true); return; }
    cancelAnimation(p);
    p.set(0);
    setDone(false);
    setI(Math.max(0, k));
  };

  // run the bar of the current slide; pausing keeps the fill where it is
  useEffect(() => {
    if (stop || done) { cancelAnimation(p); return; }
    const left = (1 - p.get()) * MS;
    p.set(withTiming(1, { duration: left, easing: Easing.linear }, (ok) => { if (ok) scheduleOnRN(go, i + 1); }));
    return () => cancelAnimation(p);
    // go is recreated each render; the slide index is what restarts the bar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, stop, done, p]);

  const jump = (k: number) => go(k);
  const bar = useAnimatedStyle(() => ({ width: `${p.get() * 100}%` }));
  const size = fitSize(s.big.split(' ').sort((a, b) => b.length - a.length)[0] ?? '', W - PAD * 2, s.quote ? 34 : 40);

  return (
    <View style={{ flex: 1, backgroundColor: P.ink }}>
      <Grad dark={dark} colors={dark ? [P.walnut, P.ink] : undefined} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        {d.imageUrl && <Image source={{ uri: d.imageUrl }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.35 }} />}
        <LinearGradient colors={['rgba(46,33,26,.55)', 'rgba(46,33,26,0)', 'rgba(46,33,26,.75)']} locations={[0, 0.4, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      </Grad>

      {/* tap zones: left = back, right = next, hold = pause */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: ins.top + 80, bottom: 200, flexDirection: 'row' }}>
        <Pressable style={{ flex: 1 }} onPress={() => jump(i - 1)} onLongPress={() => setHeld(true)} onPressOut={() => setHeld(false)} accessibilityRole="button" accessibilityLabel={t('Oldingi')} />
        <Pressable style={{ flex: 2 }} onPress={() => jump(i + 1)} onLongPress={() => setHeld(true)} onPressOut={() => setHeld(false)} accessibilityRole="button" accessibilityLabel={t('Keyingi')} />
      </View>

      <View pointerEvents="box-none" style={{ paddingTop: ins.top + 10, paddingHorizontal: PAD, gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {slides.map((_, k) => (
            <View key={k} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(247,242,234,.25)', overflow: 'hidden' }}>
              {k < i || (done && k === i) ? <View style={{ flex: 1, backgroundColor: P.onDark }} />
                : k === i ? <Animated.View style={[{ height: 3, backgroundColor: P.onDark }, bar]} /> : null}
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: P.latte, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: TF.bodyBold, fontSize: 13, color: P.ink }}>{initials(d.master || d.prof)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.onDark }}>{d.masterShort || d.master}</Text>
            <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.onDark3 }}>{d.prof} · {d.dateLabel}</Text>
          </View>
          <IconBtn icon={paused ? 'play' : 'pause'} tone="glass" label={paused ? t('Davom ettirish') : t('Toʻxtatish')} onPress={() => setPaused((x) => !x)} />
          <IconBtn icon="x" tone="glass" label={t('Yopish')} onPress={onClose} />
        </View>
      </View>

      <View pointerEvents="none" style={{ flex: 1, justifyContent: 'center', paddingHorizontal: PAD, gap: 18 }}>
        <Animated.View key={`k${i}`} entering={FadeIn.duration(260)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Ring d={d} size={44} stroke={4}>
            <Text style={{ fontFamily: TF.mono, fontSize: 10, color: P.onDark }}>{Math.min(i, n - 1) + 1}/{n}</Text>
          </Ring>
          <Text style={{ fontFamily: TF.monoMed, fontSize: 12.5, letterSpacing: 1.2, color: P.latte }}>{s.kick}</Text>
        </Animated.View>
        <Animated.Text key={`b${i}`} entering={FadeInUp.duration(320)} style={{ fontFamily: s.quote ? TF.accent : TF.display, fontSize: size, lineHeight: size * 1.08, letterSpacing: s.quote ? 0 : -1.2, color: P.onDark }}>
          {s.big}
        </Animated.Text>
        <Animated.Text key={`s${i}`} entering={FadeIn.delay(120).duration(300)} style={{ fontFamily: TF.accent, fontSize: 19, color: P.onDark2 }}>
          {s.sub}
        </Animated.Text>
      </View>

      {/* the door is still open */}
      <View style={{ paddingHorizontal: PAD, paddingBottom: ins.bottom + 18, gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
          <Heart doorId={d.id} size={44} dark />
          <IconBtn icon="share" tone="glass" label={t('Ulashish')} onPress={() => shareText(`${w.big} ${w.small} — BirKun`, t('Nusxa olindi'), d.title)} size={44} />
        </View>
        <Tap onPress={() => router.replace(w.href)} label={t('Shu eshik yana ochiq')} scale={0.985}
          style={{ borderRadius: 26, backgroundColor: P.bone, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: TF.bodyBold, fontSize: 10, letterSpacing: 0.8, color: P.meta }}>{t('SHU ESHIK YANA OCHIQ')}</Text>
            <Text numberOfLines={1}>
              <Text style={{ fontFamily: TF.displaySemi, fontSize: 17, color: P.ink }}>{w.big}</Text>
              <Text style={{ fontFamily: TF.accent, fontSize: 15, color: P.coffee }}>{' '}{w.small}</Text>
            </Text>
            <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.ink2 }}>{d.dateLabel} · {priceShort(d, t)}</Text>
          </View>
          <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="arrow-up-right" size={19} color={P.onDark} />
          </View>
        </Tap>
      </View>
    </View>
  );
}
