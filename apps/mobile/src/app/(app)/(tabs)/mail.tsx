import { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Polygon } from 'react-native-svg';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Flap, WaxSeal } from '@/components/Paper';
import { Status } from '@/components/ui';
import { Empty, Pill, Press, Segmented, Skeleton } from '@/components/kit';
import { MON3, hhmm } from '@/components/premium/kit';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { cap } from '@/lib/format';
import { isDecided, useLetters } from '@/lib/queries';
import type { Letter, LetterStatus } from '@/lib/types';
import { useFrame } from '@/lib/frame';

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const time = (iso: string | null) => (iso ? new Date(iso).getTime() : 0);

/** Double-ruled rubber stamp rotated −10°. */
function MailStamp({ text, color }: { text: string; color: string }) {
  return (
    <View style={{ borderWidth: 2, borderColor: color, padding: 2, transform: [{ rotate: '-10deg' }] }}>
      <View style={{ borderWidth: 1, borderColor: color, paddingHorizontal: 4, paddingVertical: 1 }}>
        <Text style={{ fontFamily: F.block, fontSize: 17, lineHeight: 19, letterSpacing: 1.6, color }}>{text}</Text>
      </View>
    </View>
  );
}

const STATUS: Record<LetterStatus, { k: string; color: string }> = {
  sent: { k: 'YUBORILDI', color: C.amber },
  reading: { k: 'OʻQILMOQDA', color: C.amberSoft },
  accepted: { k: 'QABUL', color: C.greenSoft },
  rejected: { k: 'RAD', color: C.redPale },
};

/** Screen 44 · "Pochta" — design-ref/screens.html L210 */
export default function Mail() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const letters = useLetters();
  const [picked, setPicked] = useState<number | null>(null);
  const cardW = W - 36;

  const all = letters.data ?? [];
  const received = all.filter(isDecided).sort((a, b) =>
    Number(!!a.openedAt) - Number(!!b.openedAt) || time(b.decidedAt) - time(a.decidedAt));
  const sent = [...all].sort((a, b) => time(b.createdAt) - time(a.createdAt));
  const fresh = received.filter((l) => !l.openedAt).length;
  // open on "Sent" when nothing has come back yet but letters are out
  const tab = picked ?? (received.length === 0 && sent.length > 0 ? 1 : 0);
  const list = tab === 0 ? received : sent;

  const when = (iso: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    return sameDay(d, new Date()) ? t('bugun {time}', { time: hhmm(d) }) : `${d.getDate()}-${t(MON3[d.getMonth()])}`;
  };

  const sentCard = (l: Letter) => {
    const D = l.door;
    const st = STATUS[l.status];
    const due = D.deadline ? new Date(new Date(D.deadline).getTime() + 86_400_000) : null;
    const decided = isDecided(l);
    return (
      <Press onPress={() => router.push(`/sealed/${l.id}`)} scale={0.98}
        style={{ minHeight: 104, borderRadius: 4, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, overflow: 'hidden', backgroundColor: C.surface, borderWidth: 1, borderColor: 'rgba(228,182,115,.25)' }}>
        <Svg width={cardW} height={48} viewBox={`0 0 ${cardW} 48`} style={{ position: 'absolute', left: 0, top: 0 }}>
          <Polygon points={`0,0 ${cardW},0 ${cardW / 2},48`} fill="rgba(228,182,115,.06)" />
        </Svg>
        <View style={{ flex: 1, gap: 6 }}>
          <Pill label={t(st.k)} color={st.color} />
          <Text numberOfLines={1} style={{ fontFamily: F.fellItalic, fontSize: 18, lineHeight: 21, color: C.ink }}>{D.master}</Text>
          <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 11, color: C.muted }}>
            {cap(D.prof)} · {D.roman}
          </Text>
          <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>
            {t('yuborilgan {d}', { d: when(l.createdAt) })}
            {!decided ? ` · ${due ? t('javob {d}', { d: `${due.getDate()}-${t(MON3[due.getMonth()])}` }) : t('javob tez orada')}` : ''}
          </Text>
        </View>
        <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: decided ? st.color : 'rgba(228,182,115,.4)' }}>
          <Icon name={decided ? (l.status === 'accepted' ? 'check' : 'x') : 'hourglass'} size={18} color={decided ? st.color : C.amber} />
        </View>
      </Press>
    );
  };

  const receivedCard = (l: Letter) => {
    const D = l.door;
    const isNew = !l.openedAt;
    const ok = l.status === 'accepted';
    const sc = ok ? C.green : C.redSoft;
    return (
      <Press onPress={() => router.push(isNew ? `/reply/${l.id}` : `/verdict/${l.id}`)} scale={0.98}
        style={{ height: 108, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, boxShadow: isNew ? '0 12px 22px -10px rgba(0,0,0,.8)' : undefined }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden', borderRadius: 2 }}>
          <Linear angle={170} stops={[[C.paper, 0], [C.paper2, 1]]} />
          <Flap width={cardW} height={52} opacity={isNew ? 1 : 0.35} />
        </View>
        <View style={{ flex: 1, gap: 5, marginTop: 20 }}>
          <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: isNew ? C.red : sc }}>
            {isNew ? t('YANGI · OCHILMAGAN') : `${t('OCHILGAN')} · ${ok ? t('QABUL QILINDI') : t('RAD ETILDI')}`}
          </Text>
          <Text numberOfLines={1} style={{ fontFamily: F.fellItalic, fontSize: 18, lineHeight: 21, color: C.paperInk }}>{D.master}</Text>
          <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 11, color: C.paperInk, opacity: 0.7 }}>
            {cap(D.prof)} · {D.roman} · {when(l.decidedAt)}{ok && l.paid ? ` · ${t('toʻlangan')}` : ''}
          </Text>
        </View>
        {isNew
          ? <WaxSeal size={52} style={{ boxShadow: '0 3px 6px rgba(0,0,0,.4), inset 0 0 0 4px rgba(0,0,0,.15)' }} />
          : <MailStamp text={ok ? t('QABUL') : t('RAD')} color={sc} />}
      </Press>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2.2, color: C.amber }}>{t('XATLAR VA JAVOBLAR')}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 34, lineHeight: 37, color: C.ink }}>{t('Pochta')}</Text>
        </View>
        {fresh > 0 && (
          <View style={{ marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 26, borderRadius: 13, backgroundColor: 'rgba(192,57,43,.16)', borderWidth: 1, borderColor: 'rgba(224,122,110,.4)' }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.wax }} />
            <Text style={{ fontFamily: F.sansBold, fontSize: 11, color: C.redPale }}>{t('{n} yangi', { n: fresh })}</Text>
          </View>
        )}
      </View>

      <Segmented style={{ marginTop: 16, marginHorizontal: 22 }} value={tab} onChange={setPicked}
        items={[t('Kelgan · {n}', { n: received.length }), t('Yuborilgan · {n}', { n: sent.length })]} />

      {letters.isLoading ? (
        <View style={{ marginTop: 18, paddingHorizontal: 18, gap: 12 }}>
          {[0, 1, 2].map((i) => <Skeleton key={i} h={104} r={4} />)}
        </View>
      ) : letters.error && !letters.data ? (
        <Status error={letters.error} onRetry={() => letters.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
      ) : (
        <ScrollView
          style={{ flex: 1, marginTop: 18 }}
          contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 40, gap: 12, flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={letters.isRefetching} onRefresh={() => { letters.refetch(); }} tintColor={C.amber} />}
        >
          {list.map((l, i) => (
            <Animated.View key={`${tab}-${l.id}`} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)}>
              {tab === 0 ? receivedCard(l) : sentCard(l)}
            </Animated.View>
          ))}
          {!list.length && (
            tab === 0 ? (
              <Empty icon="mail" title={t('Hali javob kelmagan')} style={{ flex: 1, justifyContent: 'center', paddingBottom: 60 }}
                text={sent.length ? t('Usta javob berganda bu yerda muhrlangan konvert paydo boʻladi.') : t('Avval ustaga xat yozing — javob shu yerga muhrlangan konvertda keladi.')}
                action={sent.length ? t('YUBORILGANLAR') : t('ESHIKLARNI KOʻRISH')}
                onAction={() => (sent.length ? setPicked(1) : router.navigate('/catalog'))} />
            ) : (
              <Empty title={t('Hali xat yozmagansiz')} style={{ flex: 1, justifyContent: 'center', paddingBottom: 60 }}
                text={t('Premium eshikni tanlang va ustaga xat yozing.')}
                action={t('ESHIKLARNI KOʻRISH')} onAction={() => router.navigate('/catalog')} />
            )
          )}
        </ScrollView>
      )}
    </View>
  );
}
