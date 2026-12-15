import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, ClipPath, Defs, LinearGradient as SvgLinear, Polygon, RadialGradient, Stop } from 'react-native-svg';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Btn, Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { useLetter, useMe, useTickets } from '@/lib/queries';
import { useUI } from '@/store/ui';
import { useFrame } from '@/lib/frame';

const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const letterNo = (id: string) => {
  const n = parseInt(id.replace(/[^0-9a-f]/gi, '').slice(0, 6), 16);
  return String(Number.isNaN(n) ? 0 : n % 10000).padStart(4, '0');
};

/** Broken wax seal on the envelope pocket (radial + jagged clip-path). */
function BrokenSeal() {
  return (
    <Svg width={30} height={30} style={{ position: 'absolute', right: 16, bottom: 12, opacity: 0.9 }}>
      <Defs>
        <RadialGradient id="bseal" cx="35%" cy="30%" r="80%" fx="35%" fy="30%">
          <Stop offset="0" stopColor="#a8342a" />
          <Stop offset="1" stopColor="#5a0f0f" />
        </RadialGradient>
        <ClipPath id="bclip">
          <Circle cx={15} cy={15} r={15} />
        </ClipPath>
      </Defs>
      <Polygon points="0,0 13.5,0 18,12 12,16.5 16.5,30 0,30" fill="url(#bseal)" clipPath="url(#bclip)" />
    </Svg>
  );
}

/** Screen 46 · Verdict letter (accepted / rejected) — design-ref/screens.html L237 */
export default function Verdict() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const say = useUI((s) => s.say);
  const q = useLetter(id);
  const me = useMe();
  const tickets = useTickets();
  const L = q.data;
  const [boxH, setBoxH] = useState(540);

  const toMail = () => { tap(); router.navigate('/mail'); };

  if (!L) {
    return (
      <View style={{ flex: 1, backgroundColor: '#120809', paddingTop: ins.top }}>
        <View style={{ paddingTop: 10, paddingHorizontal: 22 }}>
          <Pressable hitSlop={12} onPress={toMail}><Icon name="x" size={22} /></Pressable>
        </View>
        <Status loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
      </View>
    );
  }

  const D = L.door;
  const ok = L.status === 'accepted';
  const at = new Date(L.decidedAt ?? L.createdAt);
  const rDate = `${at.getDate()}.${ROM[at.getMonth()]}.${at.getFullYear()}`;
  const rShort = `${at.getDate()}.${ROM[at.getMonth()]}.${String(at.getFullYear()).slice(2)}`;
  const name = me.data?.name ?? '';
  const addressee = me.data ? `${me.data.name}${me.data.surname ? ` ${me.data.surname[0]}.` : ''}` : '';
  const ticket = (tickets.data ?? []).find((x) => x.letterId === L.id);

  const V = ok
    ? {
      bg: ['#163222', '#0c100d'] as const, sc: C.green, stamp: t('QABUL'), stamp2: t('QILINDI'),
      note: L.paid ? t('Toʻlangan. Chiptangiz tayyor.') : t('Chipta toʻlovdan soʻng beriladi. Pul kun oʻtgach ustaga oʻtadi.'),
      cta: L.paid ? t('CHIPTANI KOʻRISH') : t('TOʻLOVGA OʻTISH'),
      go: () => {
        if (!L.paid) return router.push(`/pay/${L.id}`);
        if (ticket) return router.push(`/pticket/${ticket.id}`);
        tickets.refetch();
        say(t('Chipta yuklanmoqda, qayta urinib koʻring'));
      },
    }
    : {
      bg: ['#3d171a', '#120809'] as const, sc: C.redSoft, stamp: t('RAD'), stamp2: t('ETILDI'),
      note: t('Keyingi xatingizga ustuvorlik muhri qoʻyildi. Hech narsa toʻlamaysiz.'),
      cta: t('BOSHQA ESHIKLAR'),
      go: () => router.navigate('/catalog'),
    };

  // Letter paper is 470 of the 540 design box; the pocket (130) overlaps its foot.
  const paperH = boxH - 70;

  return (
    <View style={{ flex: 1, backgroundColor: V.bg[1], paddingTop: ins.top }}>
      <Radial cx={0.5} cy={0.3} rx={1} ry={0.5} stops={[[V.bg[0], 0], [V.bg[1], 0.75], [V.bg[1], 1]]} />

      <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Pressable hitSlop={12} onPress={toMail}><Icon name="x" size={22} /></Pressable>
        <Text style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 1.54, color: '#9c8572' }}>{t('XAT №')} {letterNo(L.id)}</Text>
      </View>

      <View style={{ flex: 1, marginTop: 22, marginHorizontal: 18, maxHeight: 540 }}
        onLayout={(e) => setBoxH(Math.min(540, e.nativeEvent.layout.height))}>
        {/* the letter */}
        <View style={{
          position: 'absolute', left: 6, right: 6, top: 0, height: paperH, transform: [{ rotate: '-1.2deg' }],
          boxShadow: '0 16px 30px -12px rgba(0,0,0,.7)', overflow: 'hidden',
        }}>
          <Linear stops={[['#f6eddb', 0], ['#eadbc0', 1]]} />
          <ScrollView contentContainerStyle={{ paddingVertical: 26, paddingHorizontal: 24, gap: 12, paddingBottom: 26 + 60, minHeight: paperH }} showsVerticalScrollIndicator={false}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.8, color: C.paperMuted }}>
              {t('BIRKUN · USTA JAVOBI')} · {rDate}
            </Text>
            <Text style={{ fontFamily: F.fellItalic, fontSize: 22, color: C.paperInk }}>{t('Hurmatli {n},', { n: name })}</Text>
            <Text style={{ fontFamily: F.fell, fontSize: 16, lineHeight: 25.6, color: C.paperInk }}>{L.verdictBody ?? ''}</Text>
            <View style={{ flex: 1, minHeight: 8 }} />
            <Text style={{ fontFamily: F.fellItalic, fontSize: 26, color: C.paperInk }}>{D.sign}</Text>
            <Text style={{ fontFamily: F.mono, fontSize: 10, color: C.paperMuted }}>{D.signSub}</Text>
          </ScrollView>
        </View>

        {/* verdict stamp */}
        <View pointerEvents="none" style={{
          position: 'absolute', top: Math.min(150, paperH * 0.32), right: 4, transform: [{ rotate: '-14deg' }],
          borderWidth: 3, borderColor: V.sc, padding: 3, mixBlendMode: 'multiply',
        }}>
          <View style={{ borderWidth: 1.5, borderColor: V.sc, paddingTop: 2.5, paddingHorizontal: 6.5, paddingBottom: 1, alignItems: 'center', gap: 2 }}>
            <Text style={{ fontFamily: F.block, fontSize: 52, lineHeight: 50, letterSpacing: 3.12, color: V.sc }}>{V.stamp}</Text>
            <Text style={{ fontFamily: F.block, fontSize: 16, lineHeight: 16, letterSpacing: 4.8, color: V.sc }}>{V.stamp2}</Text>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.44, marginTop: 3, color: V.sc }}>BIRKUN · {rShort}</Text>
          </View>
        </View>

        {/* envelope pocket */}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 130, boxShadow: '0 -10px 20px -10px rgba(0,0,0,.5)' }}>
          <Linear angle={170} stops={[[C.paperFlap, 0], [C.paperFlap2, 1]]} />
          <Svg width={W - 36} height={130} style={{ position: 'absolute', left: 0, top: 0 }}>
            <Defs>
              <SvgLinear id="pocket" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#f0e4cb" />
                <Stop offset="1" stopColor="#ddcaa6" />
              </SvgLinear>
            </Defs>
            <Polygon points={`0,0 ${(W - 36) / 2},${130 * 0.62} ${W - 36},0 ${W - 36},130 0,130`} fill="url(#pocket)" />
          </Svg>
          <Text style={{ position: 'absolute', left: 18, bottom: 14, fontFamily: F.fellItalic, fontSize: 14, color: '#3a2a1c' }}>{t('{m}ga', { m: addressee })}</Text>
          <BrokenSeal />
        </View>
      </View>

      <View style={{ marginHorizontal: 22, marginTop: 14, marginBottom: Math.max(ins.bottom, 16) + 24, gap: 10 }}>
        <Text style={{ fontFamily: F.sans, fontSize: 12, lineHeight: 18, color: '#c9b29a', textAlign: 'center' }}>{V.note}</Text>
        {ok
          ? <Btn kind="green" label={V.cta} onPress={V.go} textStyle={{ letterSpacing: 2.4, color: '#f1f7f2' }} />
          : <Btn kind="outline" label={V.cta} onPress={V.go} textStyle={{ letterSpacing: 2.4 }} />}
      </View>
    </View>
  );
}
