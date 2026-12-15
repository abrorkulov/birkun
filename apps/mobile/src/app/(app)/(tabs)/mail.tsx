import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polygon } from 'react-native-svg';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Flap, WaxSeal } from '@/components/Paper';
import { Btn, Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { cap, hm } from '@/lib/format';
import { isDecided, useLetters } from '@/lib/queries';
import type { Letter } from '@/lib/types';
import { useFrame } from '@/lib/frame';

const MON = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** Double-ruled rubber stamp (inset 0 0 0 2px, gap 2px, 1px line) rotated −10°. */
function MailStamp({ text, color }: { text: string; color: string }) {
  return (
    <View style={{ borderWidth: 2, borderColor: color, padding: 2, transform: [{ rotate: '-10deg' }] }}>
      <View style={{ borderWidth: 1, borderColor: color, paddingHorizontal: 3, paddingVertical: 1 }}>
        <Text style={{ fontFamily: F.block, fontSize: 18, lineHeight: 19, letterSpacing: 1.8, color }}>{text}</Text>
      </View>
    </View>
  );
}

/** Screen 44 · "Pochta" — design-ref/screens.html L210 */
export default function Mail() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const letters = useLetters();
  const [tab, setTab] = useState(0);
  const cardW = W - 36;

  const all = letters.data ?? [];
  const received = all.filter(isDecided).sort((a, b) => Number(!!a.openedAt) - Number(!!b.openedAt));
  const sent = all.filter((l) => !isDecided(l));
  const list = tab === 0 ? received : sent;

  const when = (iso: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    return sameDay(d, new Date()) ? t('bugun {time}', { time: hm(d) }) : `${d.getDate()}-${t(MON[d.getMonth()])}`;
  };

  const card = (l: Letter) => {
    const D = l.door;
    const prof = `${cap(D.prof)} · ${D.roman}`;
    if (!isDecided(l)) {
      const due = D.deadline ? new Date(new Date(D.deadline).getTime() + 86_400_000) : null;
      return (
        <Pressable key={l.id} onPress={() => { tap(); router.push(`/sealed/${l.id}`); }}
          style={{ height: 104, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, overflow: 'hidden', backgroundColor: C.surface, boxShadow: 'inset 0 0 0 1px rgba(228,182,115,.3)' }}>
          <Svg width={cardW} height={52} viewBox={`0 0 ${cardW} 52`} style={{ position: 'absolute', left: 0, top: 0 }}>
            <Polygon points={`0,0 ${cardW},0 ${cardW / 2},52`} fill="rgba(228,182,115,.08)" />
          </Svg>
          <View style={{ flex: 1, gap: 5, marginTop: 22 }}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: C.amber }}>{t('YUBORILGAN · USTA OʻQIMOQDA')}</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.fellItalic, fontSize: 18, lineHeight: 20, color: C.ink }}>{D.master}</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 11, color: C.ink, opacity: 0.7 }}>
              {prof} · {due ? t('javob {d}', { d: `${due.getDate()}-${t(MON[due.getMonth()])}` }) : t('javob tez orada')}
            </Text>
          </View>
          <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 0 0 1px rgba(228,182,115,.4)' }}>
            <Icon name="hourglass" size={18} color={C.amber} />
          </View>
        </Pressable>
      );
    }
    const fresh = !l.openedAt;
    const ok = l.status === 'accepted';
    const sc = ok ? C.green : C.redSoft;
    return (
      <Pressable key={l.id} onPress={() => { tap(); router.push(fresh ? `/reply/${l.id}` : `/verdict/${l.id}`); }}
        style={{
          height: 104, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16,
          boxShadow: fresh ? '0 10px 20px -10px rgba(0,0,0,.7)' : undefined,
        }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>
          <Linear angle={170} stops={[[C.paper, 0], [C.paper2, 1]]} />
          <Flap width={cardW} height={52} opacity={fresh ? 1 : 0.35} />
        </View>
        <View style={{ flex: 1, gap: 5, marginTop: 22 }}>
          <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: fresh ? C.red : sc }}>
            {fresh ? t('YANGI · OCHILMAGAN') : t('OCHILGAN')}
          </Text>
          <Text numberOfLines={1} style={{ fontFamily: F.fellItalic, fontSize: 18, lineHeight: 20, color: C.paperInk }}>{D.master}</Text>
          <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 11, color: C.paperInk, opacity: 0.7 }}>{prof} · {when(l.decidedAt)}</Text>
        </View>
        {fresh
          ? <WaxSeal size={52} style={{ boxShadow: '0 3px 6px rgba(0,0,0,.4), inset 0 0 0 4px rgba(0,0,0,.15)' }} />
          : <MailStamp text={ok ? t('QABUL') : t('RAD')} color={sc} />}
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <View style={{ paddingTop: 8, paddingHorizontal: 22 }}>
        <Text style={{ fontFamily: F.serif, fontSize: 32, color: C.ink }}>{t('Pochta')}</Text>
      </View>

      <View style={{ marginTop: 14, marginHorizontal: 22, flexDirection: 'row', boxShadow: 'inset 0 0 0 1px rgba(228,182,115,.3)' }}>
        {[t('Kelgan · {n}', { n: received.length }), t('Yuborilgan · {n}', { n: sent.length })].map((n, i) => {
          const on = i === tab;
          return (
            <Pressable key={i} onPress={() => { tap(); setTab(i); }}
              style={{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.amber : 'transparent' }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 12, color: on ? C.onAmber : C.muted }}>{n}</Text>
            </Pressable>
          );
        })}
      </View>

      {letters.isLoading || (letters.error && !letters.data) ? (
        <Status loading={letters.isLoading} error={letters.error} onRetry={() => letters.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
      ) : (
        <ScrollView
          style={{ flex: 1, marginTop: 18 }}
          contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 40, gap: 12, flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={letters.isRefetching} onRefresh={() => { letters.refetch(); }} tintColor={C.amber} />}
        >
          {list.map(card)}
          {!list.length && (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22, paddingBottom: 60, gap: 12 }}>
              <Icon name="mail" size={28} color={C.dim} />
              <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink, textAlign: 'center' }}>
                {tab === 0 ? t('Hali javob kelmagan') : t('Hali xat yozmagansiz')}
              </Text>
              <Text style={{ fontFamily: F.sans, fontSize: 13, lineHeight: 20, color: C.muted, textAlign: 'center' }}>
                {tab === 0
                  ? t('Usta javob berganda bu yerda muhrlangan konvert paydo boʻladi.')
                  : t('Premium eshikni tanlang va ustaga xat yozing.')}
              </Text>
              {tab === 1 && (
                <Btn kind="ghost" height={44} label={t('ESHIKLARNI KOʻRISH')} style={{ marginTop: 8, alignSelf: 'stretch' }} onPress={() => router.navigate('/catalog')} />
              )}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}
