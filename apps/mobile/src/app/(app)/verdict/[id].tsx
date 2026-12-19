import { useEffect, useRef, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Polygon, RadialGradient, Stop } from 'react-native-svg';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Btn, Status } from '@/components/ui';
import { Header, IconBtn, Skeleton } from '@/components/kit';
import { BottomBar, ROM } from '@/components/premium/kit';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, isDecided, useLetter, useMe, useTickets } from '@/lib/queries';
import { useUI } from '@/store/ui';

/** Broken wax seal on the envelope flap. */
function BrokenSeal() {
  return (
    <Svg width={30} height={30}>
      <Defs>
        <RadialGradient id="bseal" cx="35%" cy="30%" r="80%" fx="35%" fy="30%">
          <Stop offset="0" stopColor="#a8342a" />
          <Stop offset="1" stopColor="#5a0f0f" />
        </RadialGradient>
        <ClipPath id="bclip"><Circle cx={15} cy={15} r={15} /></ClipPath>
      </Defs>
      <Polygon points="0,0 13.5,0 18,12 12,16.5 16.5,30 0,30" fill="url(#bseal)" clipPath="url(#bclip)" />
    </Svg>
  );
}

/** Double-ruled verdict stamp. */
function VerdictStamp({ top, bottom, foot, color }: { top: string; bottom: string; foot: string; color: string }) {
  return (
    <View style={{ transform: [{ rotate: '-12deg' }], borderWidth: 3, borderColor: color, padding: 3, opacity: 0.9 }}>
      <View style={{ borderWidth: 1.5, borderColor: color, paddingTop: 3, paddingHorizontal: 8, paddingBottom: 2, alignItems: 'center', gap: 1 }}>
        <Text numberOfLines={1} style={{ fontFamily: F.block, fontSize: 36, lineHeight: 38, letterSpacing: 2.4, color }}>{top}</Text>
        <Text numberOfLines={1} style={{ fontFamily: F.block, fontSize: 13, lineHeight: 15, letterSpacing: 3.6, color }}>{bottom}</Text>
        <Text style={{ fontFamily: F.monoBold, fontSize: 8, letterSpacing: 1.2, marginTop: 2, color }}>{foot}</Text>
      </View>
    </View>
  );
}

/** Screen 46 · Verdict letter (accepted / rejected) — design-ref/screens.html L237 */
export default function Verdict() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const q = useLetter(id);
  const me = useMe();
  const tickets = useTickets();
  const [barH, setBarH] = useState(130);
  const marked = useRef(false);
  const L = q.data;

  // landing here directly (push / deep link): mark the envelope as opened; undecided → tracking
  useEffect(() => {
    if (!L) return;
    if (!isDecided(L)) { router.replace(`/sealed/${L.id}`); return; }
    if (!L.openedAt && !marked.current) {
      marked.current = true;
      api.letters.open(L.id).then((nl) => { qc.setQueryData(K.letter(L.id), nl); qc.invalidateQueries({ queryKey: K.letters }); }).catch(() => {});
    }
  }, [L, qc]);

  const toMail = () => router.navigate('/mail');

  if (!L) {
    return (
      <View style={{ flex: 1, backgroundColor: '#120809' }}>
        <Header back={false} right={<IconBtn icon="x" label={t('Yopish')} onPress={toMail} />} />
        {q.isLoading ? (
          <View style={{ padding: 24, gap: 14 }}>
            <Skeleton h={420} r={2} />
          </View>
        ) : (
          <Status error={q.error ?? new Error('Xat topilmadi')} onRetry={() => q.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
        )}
      </View>
    );
  }

  const D = L.door;
  const ok = L.status === 'accepted';
  const at = new Date(L.decidedAt ?? L.createdAt);
  const rDate = `${at.getDate()}.${ROM[at.getMonth()]}.${at.getFullYear()}`;
  const rShort = `${at.getDate()}.${ROM[at.getMonth()]}.${String(at.getFullYear()).slice(2)}`;
  const addressee = me.data ? `${me.data.name}${me.data.surname ? ` ${me.data.surname}` : ''}` : '';
  const ticket = (tickets.data ?? []).find((x) => x.letterId === L.id);
  const dt = D.dates[Math.min(L.dateIdx, D.dates.length - 1)];
  const dateLine = dt ? `${t(dt.w)}, ${+dt.d}-${dt.m.toLowerCase()} · ${D.startTime}` : `${D.dateLabel} · ${D.startTime}`;
  const sc = ok ? C.green : C.redSoft;
  const bgTop = ok ? '#163222' : '#3d171a';
  const bgBot = ok ? '#0c100d' : '#120809';

  const go = () => {
    if (!ok) return router.navigate('/catalog');
    if (!L.paid) return router.push(`/pay/${L.id}`);
    if (ticket) return router.push(`/pticket/${ticket.id}`);
    tickets.refetch();
    say(t('Chipta yuklanmoqda, qayta urinib koʻring'));
  };

  return (
    <View style={{ flex: 1, backgroundColor: bgBot }}>
      <Radial cx={0.5} cy={0.25} rx={1} ry={0.5} stops={[[bgTop, 0], [bgBot, 0.75], [bgBot, 1]]} />
      <ScrollView contentContainerStyle={{ paddingBottom: barH + 12 }} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); tickets.refetch(); }} tintColor={C.amber} />}>
        <Header back={false} right={<IconBtn icon="x" label={t('Yopish')} onPress={toMail} />}
          style={{ marginBottom: 6 }} />

        {/* the letter, sliding out of its envelope */}
        <View style={{ marginHorizontal: 18 }}>
          <Animated.View entering={FadeIn.duration(380)} style={{
            marginHorizontal: 6, transform: [{ rotate: '-1deg' }], boxShadow: '0 16px 30px -12px rgba(0,0,0,.7)', overflow: 'hidden',
            paddingTop: 24, paddingHorizontal: 24, paddingBottom: 92, gap: 12,
          }}>
            <Linear stops={[['#f6eddb', 0], ['#eadbc0', 1]]} />
            <Text numberOfLines={1} style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.4, color: C.paperMuted }}>
              {t('BIRKUN · USTA JAVOBI')} · {rDate}
            </Text>
            <Text style={{ fontFamily: F.fellItalic, fontSize: 22, color: C.paperInk }}>{t('Hurmatli {n},', { n: me.data?.name ?? '' })}</Text>
            <Text selectable style={{ fontFamily: F.fell, fontSize: 16, lineHeight: 25.6, color: C.paperInk }}>
              {L.verdictBody || (ok ? t('Xatingiz menga yoqdi. Sizni shu kuni kutaman.') : t('Xatingiz uchun rahmat. Bu safar boshqa nomzodni tanladim.'))}
            </Text>
            {/* signature + stamp side by side: the stamp never covers the text */}
            <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
              <View style={{ flexShrink: 1, gap: 2 }}>
                <Text style={{ fontFamily: F.fellItalic, fontSize: 26, color: C.paperInk }}>{D.sign}</Text>
                <Text style={{ fontFamily: F.mono, fontSize: 9, color: C.paperMuted }}>{D.signSub}</Text>
              </View>
              <Animated.View entering={ZoomIn.delay(350).duration(260)}>
                <VerdictStamp color={sc} top={ok ? t('QABUL') : t('RAD')} bottom={ok ? t('QILINDI') : t('ETILDI')} foot={`BIRKUN · ${rShort}`} />
              </Animated.View>
            </View>
          </Animated.View>

          {/* envelope pocket */}
          <View style={{ marginTop: -74, height: 96, overflow: 'hidden', boxShadow: '0 -10px 20px -10px rgba(0,0,0,.5)' }}>
            <Linear angle={170} stops={[['#f0e4cb', 0], ['#ddcaa6', 1]]} />
            <Svg width="100%" height={40} viewBox="0 0 100 40" preserveAspectRatio="none" style={{ position: 'absolute', top: 0, left: 0 }}>
              <Polygon points="0,0 50,30 100,0" fill="rgba(211,191,153,.55)" />
            </Svg>
            <View style={{ position: 'absolute', left: 18, right: 16, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.fellItalic, fontSize: 14, color: '#3a2a1c' }}>{t('{m}ga', { m: addressee })}</Text>
              <BrokenSeal />
            </View>
          </View>
        </View>

        {/* what happens next */}
        <Animated.View entering={FadeIn.delay(300).duration(300)} style={{
          marginTop: 20, marginHorizontal: 22, padding: 16, gap: 12, borderRadius: 8,
          borderWidth: 1, borderColor: ok ? C.greenRing : 'rgba(224,122,110,.35)', backgroundColor: 'rgba(15,11,9,.55)',
        }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: ok ? C.greenSoft : C.redPale }}>
            {ok ? (L.paid ? t('CHIPTANGIZ TAYYOR') : t('KEYINGI QADAM')) : t('BU SAFAR EMAS')}
          </Text>
          {ok ? (<>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Icon name="calendar-plus" size={16} color={C.greenSoft} />
              <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 14, color: C.ink }}>{dateLine}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Icon name="map-pin" size={16} color={C.greenSoft} />
              <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 14, color: C.ink }}>{D.place}</Text>
            </View>
            {!L.paid && (
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <Icon name="credit-card" size={16} color={C.greenSoft} />
                <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 14, color: C.ink }}>{fmt(D.amount)} {t('soʻm')}</Text>
              </View>
            )}
            <Text style={{ fontFamily: F.sans, fontSize: 12, lineHeight: 18, color: C.muted }}>
              {L.paid ? t('Toʻlangan. Chiptangiz tayyor.') : t('Chipta toʻlovdan soʻng beriladi. Pul kun oʻtgach ustaga oʻtadi.')}
            </Text>
          </>) : (
            <Text style={{ fontFamily: F.sans, fontSize: 13, lineHeight: 20, color: C.muted }}>
              {t('Rad javobi — bu yopilgan eshik emas. Hech narsa toʻlamaysiz, keyingi xatingizga esa ustuvorlik muhri qoʻyiladi.')}
            </Text>
          )}
        </Animated.View>
      </ScrollView>

      <BottomBar bg={bgBot} onHeight={setBarH}>
        {ok ? (
          <Btn kind="green" label={L.paid ? t('CHIPTANI KOʻRISH') : t('TOʻLOVGA OʻTISH')} iconRight="arrow-right" onPress={go} textStyle={{ letterSpacing: 2.4, color: '#f1f7f2' }} />
        ) : (
          <Btn kind="outline" label={t('BOSHQA ESHIKLAR')} iconRight="arrow-right" onPress={go} textStyle={{ letterSpacing: 2.4 }} />
        )}
      </BottomBar>
    </View>
  );
}
