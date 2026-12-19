import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { Card, Empty, Header, Press, Segmented, SkeletonList } from '@/components/kit';
import { Status } from '@/components/ui';
import { cardNum, useRefresh } from '@/components/profile/shared';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useCards, useOrders, useTickets } from '@/lib/queries';

type H = {
  key: string; icon: IconName; tc: string; ib: string; kick: string; title: string; meta: string;
  amt?: string; dim?: boolean; go: () => void; report?: () => void;
};

const AMB = { tc: C.amber, ib: 'rgba(228,182,115,.12)' };
const GRN = { tc: C.greenSoft, ib: 'rgba(108,192,147,.12)' };
const OFF = { tc: C.dim, ib: 'rgba(241,231,216,.05)' };

/** Screen 46 · Chiptalar va tarix — design-ref/screens.html L356 */
export default function History() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const p = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState(p.tab === '1' ? 1 : 0);
  const tickets = useTickets();
  const orders = useOrders();
  const cards = useCards();
  const refresh = useRefresh(tickets.refetch, orders.refetch, cards.refetch);
  const q = tab === 0 ? tickets : orders;

  const rank = { active: 0, used: 1, cancelled: 2 } as const;
  const TK = tickets.data ?? [];
  const O = orders.data ?? [];

  const rows: H[] = tab === 0
    ? [...TK]
      .sort((a, b) => rank[a.status] - rank[b.status] || +new Date(b.createdAt) - +new Date(a.createdAt))
      .map((x) => {
        const prem = x.kind === 'premium';
        const on = x.status === 'active';
        const state = on ? t('FAOL CHIPTA') : x.status === 'used' ? t('ISHLATILGAN') : t('BEKOR QILINGAN');
        return {
          key: x.id, icon: on ? 'ticket' : 'ticket-check', ...(on ? (prem ? AMB : GRN) : OFF),
          kick: `${prem ? t('PREMIUM') : t('ISH KUNI')} · ${state}`,
          title: x.door.title, meta: `${x.dateLabel} · ${x.time} · № ${x.serial}`, dim: !on,
          go: () => router.push(prem ? `/pticket/${x.id}` : `/jticket/${x.id}`),
        };
      })
    : O.map((o) => {
      const pay = o.kind === 'payment';
      const card = (cards.data ?? []).find((c) => c.id === o.cardId);
      const date = o.sub.split(' · ')[1] ?? '';
      const kick = pay
        ? (o.status === 'refunded' ? t('PREMIUM · QAYTARILDI') : t('PREMIUM · TOʻLANDI'))
        : (o.status === 'paid_out' ? t('ISH HAQI · KARTAGA TUSHDI') : t('ISH HAQI · SMENADAN KEYIN'));
      const ticket = pay ? TK.find((x) => x.kind === 'premium' && x.doorId === o.doorId) : undefined;
      return {
        key: o.id, icon: pay ? 'credit-card' : 'banknote', ...(pay ? AMB : GRN),
        kick, title: o.title, meta: card ? `${date} · ${card.brand} ${cardNum(card)}` : date,
        amt: (pay ? '−' : '+') + fmt(o.amount),
        go: () => (pay
          ? (ticket ? router.push(`/pticket/${ticket.id}`) : router.push(`/dnew?orderId=${o.id}&kind=${o.kind}`))
          : router.push(`/wage/${o.id}`)),
        report: () => router.push(`/dnew?orderId=${o.id}&kind=${o.kind}`),
      };
    });

  const spent = O.filter((o) => o.kind === 'payment' && o.status !== 'refunded').reduce((s, o) => s + o.amount, 0);
  const earned = O.filter((o) => o.kind === 'booking' && o.status === 'paid_out').reduce((s, o) => s + o.amount, 0);
  const active = TK.filter((x) => x.status === 'active').length;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title={t('Chiptalar va tarix')} />
      <Segmented
        items={[`${t('CHIPTALAR')}${TK.length ? ` · ${TK.length}` : ''}`, `${t('TOʻLOVLAR')}${O.length ? ` · ${O.length}` : ''}`]}
        value={tab} onChange={setTab} style={{ marginTop: 16, marginHorizontal: 22 }}
      />

      <ScrollView refreshControl={refresh} contentContainerStyle={{ paddingTop: 16, paddingBottom: 40 + ins.bottom }} showsVerticalScrollIndicator={false}>
        {q.isLoading ? <SkeletonList rows={4} /> : q.error && !q.data ? (
          <Status error={q.error} onRetry={() => q.refetch()} />
        ) : rows.length === 0 ? (
          tab === 0
            ? <Empty title={t('Chiptalar yoʻq')} text={t('Hali chiptangiz yoʻq. Eshiklar katalogda kutmoqda.')} action={t('KATALOGGA')} onAction={() => router.navigate('/catalog')} />
            : <Empty icon="wallet" title={t('Toʻlovlar yoʻq')} text={t('Premium toʻlovlari va ish haqi shu yerda koʻrinadi.')} action={t('KATALOGGA')} onAction={() => router.navigate('/catalog')} />
        ) : (
          <View style={{ paddingHorizontal: 22, gap: 12 }}>
            {/* summary */}
            {tab === 0 ? (
              active > 0 && (
                <Text style={{ fontFamily: F.serifItalic, fontSize: 16, lineHeight: 22, color: C.muted }}>
                  {t('{n} ta faol chipta — darvozada koʻrsatasiz.', { n: active })}
                </Text>
              )
            ) : (
              <Card pad={0} style={{ flexDirection: 'row' }}>
                {[
                  { k: t('TOʻLANDI'), v: spent ? `−${fmt(spent)}` : '0', c: C.amber },
                  { k: t('ISHLAB TOPILDI'), v: earned ? `+${fmt(earned)}` : '0', c: C.greenSoft },
                ].map((s, i) => (
                  <View key={s.k} style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 16, gap: 4, borderLeftWidth: i ? 1 : 0, borderLeftColor: C.line }}>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.serif, fontSize: 24, lineHeight: 26, color: s.c }}>{s.v}</Text>
                    <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.4, color: C.dim }}>{s.k} · {t('SOʻM')}</Text>
                  </View>
                ))}
              </Card>
            )}

            <Card pad={0} style={{ paddingHorizontal: 14 }}>
              {rows.map((h, i) => (
                <Animated.View key={h.key} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)}>
                  {i > 0 && <View style={{ height: 1, marginLeft: 56, backgroundColor: C.line }} />}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: h.dim ? 0.6 : 1 }}>
                    <Press onPress={h.go} scale={0.98} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }}>
                      <View style={{ width: 42, height: 42, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', backgroundColor: h.ib }}>
                        <Icon name={h.icon} size={18} color={h.tc} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                        <Text numberOfLines={1} style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.2, color: h.tc }}>{h.kick}</Text>
                        <Text numberOfLines={1} style={{ fontFamily: F.sansMedium, fontSize: 14.5, color: C.ink }}>{h.title}</Text>
                        <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>{h.meta}</Text>
                      </View>
                      {!h.amt && <Icon name="chevron-right" size={18} color={C.dim} />}
                    </Press>
                    {!!h.amt && (
                      <View style={{ alignItems: 'flex-end', gap: 6 }}>
                        <Text style={{ fontFamily: F.monoBold, fontSize: 13, color: h.tc }}>{h.amt}</Text>
                        {h.report && (
                          <Press onPress={h.report} hitSlop={8} scale={0.9} accessibilityLabel={t('Muammo haqida yozish')}
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Icon name="scale" size={11} color={C.dim} />
                            <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.dim }}>{t('Nizo')}</Text>
                          </Press>
                        )}
                      </View>
                    )}
                  </View>
                </Animated.View>
              ))}
            </Card>

            <Text style={{ paddingTop: 4, fontFamily: F.serifItalic, fontSize: 15, lineHeight: 22, color: C.dim }}>
              {tab === 1 ? t('Muammo boʻlsa — «Nizo» ni bosing, ariza tayyor holda ochiladi.') : t('Faol chiptani bosing — darvozada koʻrsatasiz.')}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
