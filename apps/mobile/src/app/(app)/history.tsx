import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useCards, useOrders, useTickets } from '@/lib/queries';
import type { Card } from '@/lib/types';

type H = { key: string; icon: IconName; tc: string; ib: string; kick: string; title: string; meta: string; amt: string; op: number; go: () => void };

const AMB = { tc: '#e4b673', ib: 'rgba(228,182,115,.12)' };
const GRN = { tc: '#6cc093', ib: 'rgba(108,192,147,.12)' };
const OFF = { tc: '#7d6c58', ib: 'rgba(241,231,216,.05)' };
const cardNum = (c: Card) => (c.brand === 'Click' ? `+998 ••• •• ${c.last4.slice(-2)}` : `•••• ${c.last4}`);

/** Screen 46 · Chiptalar va tarix — design-ref/screens.html L356 */
export default function History() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const p = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState(p.tab === '1' ? 1 : 0);
  const tickets = useTickets();
  const orders = useOrders();
  const cards = useCards();
  const q = tab === 0 ? tickets : orders;

  const rank = { active: 0, used: 1, cancelled: 2 } as const;
  const rows: H[] = tab === 0
    ? [...(tickets.data ?? [])]
      .sort((a, b) => rank[a.status] - rank[b.status] || +new Date(b.createdAt) - +new Date(a.createdAt))
      .map((x) => {
        const prem = x.kind === 'premium';
        const on = x.status === 'active';
        const look = on ? (prem ? AMB : GRN) : OFF;
        const state = on ? 'FAOL CHIPTA' : x.status === 'used' ? 'ISHLATILGAN' : 'BEKOR QILINGAN';
        return {
          key: x.id, icon: on ? 'ticket' : 'ticket-check', ...look,
          kick: `${t(prem ? 'PREMIUM' : 'ISH KUNI')} · ${t(state)}`,
          title: x.door.title, meta: `${x.dateLabel} · ${x.time}`, amt: '', op: on ? 1 : 0.6,
          go: () => router.push(prem ? `/pticket/${x.id}` : `/jticket/${x.id}`),
        };
      })
    : (orders.data ?? []).map((o) => {
      const pay = o.kind === 'payment';
      const card = (cards.data ?? []).find((c) => c.id === o.cardId);
      const date = o.sub.split(' · ')[1] ?? '';
      const kick = pay
        ? (o.status === 'refunded' ? 'PREMIUM · QAYTARILDI' : 'PREMIUM · TOʻLANDI')
        : (o.status === 'paid_out' ? 'ISH HAQI · KARTAGA TUSHDI' : 'ISH HAQI · SMENADAN KEYIN');
      return {
        key: o.id, icon: pay ? 'credit-card' : 'banknote', ...(pay ? AMB : GRN),
        kick: t(kick), title: o.title, meta: card ? `${date} · ${cardNum(card)}` : date,
        amt: (pay ? '−' : '+') + fmt(o.amount), op: 1,
        go: () => router.push(`/dnew?orderId=${o.id}&kind=${o.kind}`),
      };
    });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}>
          <Icon name="arrow-left" size={22} />
        </Pressable>
        <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink }}>{t('Chiptalar va tarix')}</Text>
      </View>

      {/* tabs */}
      <View style={{ marginTop: 16, marginHorizontal: 22, flexDirection: 'row', borderWidth: 1, borderColor: C.amberRing }}>
        {['CHIPTALAR', 'TOʻLOVLAR'].map((n, i) => {
          const on = i === tab;
          return (
            <Pressable key={n} onPress={() => { tap(); setTab(i); }}
              style={{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.amber : 'transparent' }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.32, color: on ? C.onAmber : C.muted }}>{t(n)}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingHorizontal: 22, paddingBottom: 40 + ins.bottom }} showsVerticalScrollIndicator={false}>
        {q.isLoading || q.error ? (
          <Status loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} />
        ) : rows.length === 0 ? (
          <View style={{ paddingTop: 28, gap: 16 }}>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 18, lineHeight: 25, color: C.muted }}>
              {t(tab === 0 ? 'Hali chiptangiz yoʻq. Eshiklar katalogda kutmoqda.' : 'Hali toʻlovlar yoʻq.')}
            </Text>
            {tab === 0 && (
              <Pressable onPress={() => { tap(); router.navigate('/catalog'); }}
                style={{ height: 46, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.amberRing45 }}>
                <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.76, color: C.amber }}>{t('KATALOGGA')}</Text>
              </Pressable>
            )}
          </View>
        ) : (<>
          {rows.map((h) => (
            <Pressable key={h.key} onPress={() => { tap(); h.go(); }}
              style={({ pressed }) => ({
                flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, opacity: pressed ? h.op * 0.7 : h.op,
                borderBottomWidth: 1, borderBottomColor: 'rgba(241,231,216,.07)',
              })}>
              <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: h.ib }}>
                <Icon name={h.icon} size={18} color={h.tc} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.26, color: h.tc }}>{h.kick}</Text>
                <Text numberOfLines={1} style={{ fontFamily: F.sansMedium, fontSize: 14, color: C.ink }}>{h.title}</Text>
                <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>{h.meta}</Text>
              </View>
              {!!h.amt && <Text style={{ fontFamily: F.monoBold, fontSize: 13, color: h.tc }}>{h.amt}</Text>}
            </Pressable>
          ))}
          <Text style={{ paddingTop: 16, fontFamily: F.serifItalic, fontSize: 15, lineHeight: 22.5, color: C.muted }}>
            {t(tab === 1 ? 'Muammo boʻlsa — toʻlovni bosing, ariza tayyor holda ochiladi.' : 'Faol chiptani bosing — darvozada koʻrsatasiz.')}
          </Text>
        </>)}
      </ScrollView>
    </View>
  );
}
