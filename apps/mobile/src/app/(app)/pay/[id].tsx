import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Dashed } from '@/components/Ticket';
import { Btn, Radio, Status, TopBar, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, useAct, useCards, useLetter, useMe, useQuote, useTickets } from '@/lib/queries';
import { useUI } from '@/store/ui';

const letterNo = (id: string) => {
  const n = parseInt(id.replace(/[^0-9a-f]/gi, '').slice(0, 6), 16);
  return String(Number.isNaN(n) ? 0 : n % 10000).padStart(4, '0');
};

/** Green "paid" wax seal (radial #2f9a62 → #1f7a4a → #0f3d25). */
function GreenSeal() {
  return (
    <View style={{
      position: 'absolute', top: -16, right: 18, width: 46, height: 46, borderRadius: 23, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
      boxShadow: '0 4px 8px rgba(0,0,0,.4), inset 0 0 0 4px rgba(0,0,0,.15)',
    }}>
      <Radial cx={0.35} cy={0.3} rx={0.95} ry={0.95} stops={[['#2f9a62', 0], [C.green, 0.6], ['#0f3d25', 1]]} />
      <Text style={{ fontFamily: F.romanSemi, fontSize: 13, color: '#e3f3e8' }}>BK</Text>
    </View>
  );
}

/** Screen 47 · Payment — design-ref/screens.html L253 */
export default function Pay() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const say = useUI((s) => s.say);
  const letter = useLetter(id);
  const quote = useQuote(id);
  const cards = useCards();
  const me = useMe();
  const tickets = useTickets();
  const pay = useAct(api.payments.pay, [K.letters, K.letter(id), K.tickets, K.orders, K.me]);
  const [picked, setPicked] = useState<string | null>(null);

  const L = letter.data;
  const Q = quote.data;
  const list = cards.data ?? [];
  const cardId = picked ?? (list.find((c) => c.id === me.data?.mainCardId) ?? list[0])?.id ?? null;

  if (!L || !Q) {
    const err = letter.error ?? quote.error;
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
        <TopBar style={{ paddingHorizontal: 22 }} />
        <Status loading={letter.isLoading || quote.isLoading} error={err}
          onRetry={() => { letter.refetch(); quote.refetch(); }} style={{ flex: 1, justifyContent: 'center' }} />
      </View>
    );
  }

  const D = L.door;
  const dt = D.dates[Math.min(L.dateIdx, D.dates.length - 1)];
  const dateShort = dt ? `${dt.ws}, ${+dt.d}-${dt.m.toLowerCase()}` : D.dateLabel;
  const no = letterNo(L.id);
  const paidTicket = L.paid ? (tickets.data ?? []).find((x) => x.letterId === L.id) : undefined;

  const doPay = () => {
    if (paidTicket) { router.replace(`/pticket/${paidTicket.id}`); return; }
    if (!cardId) { say(t('Avval karta qoʻshing')); router.push('/cards'); return; }
    pay.mutate({ letterId: L.id, cardId }, {
      onSuccess: ({ ticket }) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        say(t('Toʻlov qabul qilindi — pul BirKun hisobida turadi'));
        router.replace(`/pticket/${ticket.id}`);
      },
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <TopBar style={{ paddingHorizontal: 22 }}
        right={<Text style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 1.54, color: C.dim }}>{t('XAT №')} {no}</Text>} />
      <ScrollView contentContainerStyle={{ paddingBottom: 54 + Math.max(ins.bottom, 16) + 24 + 20 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: 20, paddingHorizontal: 22, gap: 8 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.amber }}>{t('PREMIUM · QABUL QILINDINGIZ')}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 34, lineHeight: 35.7, color: C.ink }}>{t('Toʻlov')}</Text>
          <Text style={{ fontFamily: F.sans, fontSize: 14, color: C.muted }}>{D.title} · {dateShort}</Text>
        </View>

        {/* invoice */}
        <View style={{ marginTop: 20, marginHorizontal: 18, paddingTop: 20, paddingHorizontal: 20, paddingBottom: 22, gap: 12, boxShadow: '0 16px 30px -12px rgba(0,0,0,.7)' }}>
          <Linear stops={[['#f6eddb', 0], ['#eadbc0', 1]]} />
          <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.8, color: C.paperMuted }}>{t('BIRKUN · HISOB')} № P-{no}</Text>
          {Q.lines.map((r, i) => (
            <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
              <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 15, color: C.paperInk }}>{t(r.k)}</Text>
              <Text style={{ fontFamily: F.monoBold, fontSize: 15, color: r.v < 0 ? C.red : C.paperInk }}>
                {r.v < 0 ? '−' + fmt(-r.v) : fmt(r.v)}
              </Text>
            </View>
          ))}
          <Dashed color={C.paperLine} thickness={1.5} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.44, color: C.paperMuted }}>{t('JAMI')}</Text>
            <Text style={{ fontFamily: F.block, fontSize: 32, lineHeight: 34, color: C.paperInk }}>{fmt(Q.total)} {t('soʻm')}</Text>
          </View>
          <GreenSeal />
        </View>

        {/* payment method */}
        <View style={{ paddingTop: 22, paddingHorizontal: 22 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.muted, paddingBottom: 4 }}>{t('TOʻLOV USULI')}</Text>
          {cards.isLoading && <Status loading />}
          {list.map((c) => {
            const click = c.brand === 'Click';
            return (
              <Pressable key={c.id} onPress={() => { tap(); setPicked(c.id); }}
                style={{ height: 50, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderBottomColor: C.line }}>
                <Icon name={click ? 'smartphone' : 'credit-card'} size={18} color={C.amber} />
                <Text style={{ flex: 1, fontFamily: F.sansMedium, fontSize: 15, color: C.ink }}>{c.brand}</Text>
                <Text style={{ fontFamily: F.mono, fontSize: 12, color: C.dim }}>{click ? t('telefon') : `•••• ${c.last4}`}</Text>
                <Radio on={c.id === cardId} />
              </Pressable>
            );
          })}
          {!cards.isLoading && (
            <Pressable onPress={() => { tap(); router.push('/cards'); }}
              style={{ height: 50, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Icon name="plus" size={18} color={C.amber} />
              <Text style={{ flex: 1, fontFamily: F.sansMedium, fontSize: 15, color: list.length ? C.muted : C.ink }}>{t('Karta qoʻshish')}</Text>
              <Icon name="chevron-right" size={16} color={C.dim} />
            </Pressable>
          )}
        </View>

        <View style={{ marginTop: 16, marginHorizontal: 22, flexDirection: 'row', gap: 10 }}>
          <View style={{ marginTop: 2 }}><Icon name="shield-check" size={15} color={C.amber} /></View>
          <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, lineHeight: 18.6, color: C.muted }}>
            {t('Pul BirKun hisobida turadi va kun oʻtgach ustaga oʻtadi. Usta bekor qilsa — toʻliq qaytariladi.')}
          </Text>
        </View>
        <View style={{ marginTop: 10, marginHorizontal: 22, flexDirection: 'row', gap: 10 }}>
          <View style={{ marginTop: 1 }}><Icon name="flask-conical" size={14} color={C.dim} /></View>
          <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 11, lineHeight: 16, color: C.dim }}>
            {t('Test rejimi: hozircha kartadan haqiqiy pul yechilmaydi.')}
          </Text>
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 22, right: 22, bottom: Math.max(ins.bottom, 16) + 24 }}>
        <Btn
          label={paidTicket ? t('CHIPTANI KOʻRISH') : t('{sum} SOʻM TOʻLASH', { sum: fmt(Q.total) })}
          loading={pay.isPending}
          onPress={doPay}
          textStyle={{ letterSpacing: 2.16 }}
        />
      </View>
    </View>
  );
}
