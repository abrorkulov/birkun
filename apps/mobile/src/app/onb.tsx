import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';
import { Door } from '@/components/Door';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Envelope } from '@/components/Paper';
import { tap } from '@/components/ui';
import { AMBER, C, F, GREEN, T } from '@/theme';
import { useT } from '@/i18n';
import { usePrefs } from '@/store/session';
import { useFrame } from '@/lib/frame';

/** Slides — copy from dc_script.js `onbs`. */
const SLIDES = [
  {
    kicker: 'I · ESHIK',
    title: 'Ikki xil eshik: ishlab koʻring yoki ustadan oʻrganing.',
    text: 'Ish kuni — oddiy kasbda bir kun ishlaysiz, kechqurun pulingiz kartangizda. Premium — noyob kasb, usta yonida bir kun, buning uchun siz toʻlaysiz.',
    cta: 'KEYINGI',
  },
  {
    kicker: 'II · XAT',
    title: 'Premium eshikda — xat. Usta oʻzi tanlaydi.',
    text: 'Ustaga nega aynan siz ekaningizni yozasiz. Xat muhrlanadi, ismingiz usta tanlamaguncha yashirin qoladi.',
    cta: 'KEYINGI',
  },
  {
    kicker: 'III · CHIPTA',
    title: 'Javob konvertda keladi. Yashil muhr — chiptangiz.',
    text: 'Premiumda qabul qilinsangiz yoki ish kuniga yozilsangiz — chipta olasiz: vaqt, joy va usta.',
    cta: 'BOSHLASH',
  },
] as const;

/** dc_script `obDoors`: amber arches + green squares, I and 1 open. */
const OB_DOORS = ['I', 'II', '1', 'III', '2'].map((r, i) => {
  const green = i === 2 || i === 4;
  return { r, theme: green ? GREEN : AMBER, radius: green ? 0 : 27, open: i === 0 || i === 2 };
});

function Background({ i }: { i: number }) {
  if (i === 0) return <Linear stops={[['#0c0a09', 0], ['#15100c', 0.49], ['#090706', 0.492], ['#0f0b09', 1]]} />;
  if (i === 1) return <Radial cx={0.5} cy={0.28} rx={1.2} ry={0.6} stops={[['#3d171a', 0], ['#120a09', 0.7], ['#120a09', 1]]} />;
  return <Radial cx={0.5} cy={0.28} rx={1} ry={0.6} stops={[['#1c2a20', 0], ['#0f0b09', 0.7], ['#0f0b09', 1]]} />;
}

/** All three slide backgrounds stacked; the active one cross-fades in. */
function BgLayer({ i, on }: { i: number; on: boolean }) {
  const o = useSharedValue(on ? 1 : 0);
  useEffect(() => { o.value = withTiming(on ? 1 : 0, { duration: 350 }); }, [on, o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, st]}>
      <Background i={i} />
    </Animated.View>
  );
}

function Doors() {
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
      {OB_DOORS.map((d) => (
        <Door key={d.r} open={d.open} theme={d.theme} width={54} height={200} radius={d.radius} inset={3}
          roman={d.r} romanSize={12} showKnob={false} />
      ))}
    </View>
  );
}

function Letter() {
  const t = useT();
  return (
    <Envelope width={270} height={176} flapH={104} sealSize={64} sealTop={76} style={{ transform: [{ rotate: '-4deg' }] }}>
      <Text style={{ position: 'absolute', left: 18, bottom: 14, fontFamily: F.fellItalic, fontSize: 15, color: '#3a2a1c' }}>
        {t('Kapitan R. Aliyev ga')}
      </Text>
    </Envelope>
  );
}

function TicketCard() {
  const t = useT();
  const notch = { position: 'absolute', right: 68, width: 18, height: 18, borderRadius: 9, backgroundColor: C.bg } as const;
  return (
    <View style={{
      width: 300, height: 140, flexDirection: 'row', transform: [{ rotate: '3deg' }], backgroundColor: C.ticket, borderRadius: 6,
      boxShadow: '0 30px 40px -18px rgba(0,0,0,.85)',
    }}>
      <View style={{ flex: 1, padding: 14, justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: '#8a8070' }}>{t('BIRKUN · BIR KUNLIK CHIPTA')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ fontFamily: F.block, fontSize: 38, lineHeight: 40, color: C.ticketInk }}>{t('SIZ')}</Text>
          <View style={{ flex: 1, height: 1 }}>
            <Svg width="100%" height={1}>
              <Line x1="0" y1="0.5" x2="100%" y2="0.5" stroke={C.ticketInk} strokeWidth={1} strokeDasharray="4,4" />
            </Svg>
          </View>
          <Text style={{ fontFamily: F.block, fontSize: 38, lineHeight: 40, color: C.green }}>AVI</Text>
        </View>
        <Text style={{ fontFamily: F.monoBold, fontSize: 10, color: C.ticketInk }}>{t('SHA, 21-NOY · 06:30')}</Text>
      </View>
      <View style={{ width: 76, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={2} height={140} style={{ position: 'absolute', left: 0, top: 0 }}>
          <Line x1="1" y1="0" x2="1" y2="140" stroke={C.paperDash} strokeWidth={2} strokeDasharray="6,4" />
        </Svg>
        <Text style={{ fontFamily: F.block, fontSize: 30, color: C.ticketInk }}>I</Text>
      </View>
      <View style={[notch, { top: -9 }]} />
      <View style={[notch, { bottom: -9 }]} />
    </View>
  );
}

function Dot({ on }: { on: boolean }) {
  const w = useSharedValue(on ? 28 : 12);
  useEffect(() => { w.value = withTiming(on ? 28 : 12, { duration: 300 }); }, [on, w]);
  const st = useAnimatedStyle(() => ({ width: w.value }));
  return <Animated.View style={[{ height: 3, backgroundColor: on ? C.amber : 'rgba(241,231,216,.2)' }, st]} />;
}

/** Screen 03 · Onboarding — design-ref/screens.html L35 */
export default function Onboarding() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { height: H } = useFrame();
  const setSeenIntro = usePrefs((s) => s.setSeenIntro);
  const [i, setI] = useState(0);
  const s = SLIDES[i];
  // 400px stage on the 812px design; shrink on short screens so the copy still fits
  const stageH = Math.max(260, Math.min(400, H - ins.top - ins.bottom - 370));

  const finish = () => {
    setSeenIntro(true);
    router.replace('/reg');
  };
  const next = () => {
    tap();
    if (i < SLIDES.length - 1) setI(i + 1);
    else finish();
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {SLIDES.map((_, k) => <BgLayer key={k} i={k} on={k === i} />)}

      <Pressable hitSlop={12} onPress={() => { tap(); finish(); }} style={{ position: 'absolute', top: ins.top + 12, right: 28, zIndex: 6 }}>
        <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.muted }}>{t('Oʻtkazib yuborish')}</Text>
      </Pressable>

      <View style={{ marginTop: ins.top, height: stageH, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View key={`v${i}`} entering={FadeIn.duration(400)}>
          {i === 0 ? <Doors /> : i === 1 ? <Letter /> : <TicketCard />}
        </Animated.View>
      </View>

      <Animated.View key={`t${i}`} entering={FadeIn.duration(400)} style={{ paddingTop: 10, paddingHorizontal: 28, gap: 12 }}>
        <Text style={[T.kicker, { letterSpacing: 2.2 }]}>{t(s.kicker)}</Text>
        <Text style={{ fontFamily: F.serif, fontSize: 34, lineHeight: 36, color: C.ink }}>{t(s.title)}</Text>
        <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 23, color: C.muted }}>{t(s.text)}</Text>
      </Animated.View>

      <View style={{
        position: 'absolute', left: 28, right: 28, bottom: Math.max(ins.bottom, 16) + 24,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {SLIDES.map((_, k) => <Dot key={k} on={k === i} />)}
        </View>
        <Pressable onPress={next}
          style={({ pressed }) => ({ height: 52, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.amber, opacity: pressed ? 0.85 : 1 })}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 2.4, color: C.onAmber }}>{t(s.cta)}</Text>
          <Icon name="arrow-right" size={14} color={C.onAmber} />
        </Pressable>
      </View>
    </View>
  );
}
