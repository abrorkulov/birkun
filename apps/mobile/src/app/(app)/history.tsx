import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { cardNum } from '@/lib/account';
import { Backdrop } from '@/components/v3/Backdrop';
import { Empty, Header, Segmented, Skeleton, Status, Tap, Title } from '@/components/v3';
import { Crumb, Fill, GroupLabel, PAD, Ring, monthTitle, short, useRefresh } from '@/components/v3/profile/kit';
import { bigWord, shiftWindow, useNow } from '@/components/v3/work/helpers';
import { Lived } from '@/components/v3/work/Lived';
import { dayText } from '@/components/v3/auth/words';
import { Thumb } from '@/components/v3/disc/Disc';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useCards, useOrders, useTickets } from '@/lib/queries';
import type { Order, Ticket } from '@/lib/types';

const DAY = 86_400_000;
const CARD = { marginHorizontal: PAD, borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` } as const;
const mkey = (d: Date) => d.getFullYear() * 12 + d.getMonth();
const spentOf = (o: Order) => (o.kind === 'payment' && o.status !== 'refunded' ? o.amount : 0);
const earnedOf = (o: Order) => (o.kind === 'booking' && o.status === 'paid_out' ? o.amount : 0);

/** Days and money: tickets by month with the next day up front, payments by month with a 5-month chart. */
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
  const TK = useMemo(() => tickets.data ?? [], [tickets.data]);
  const O = useMemo(() => orders.data ?? [], [orders.data]);
  const now = new Date();
  const thisMonth = mkey(now);
  const [sel, setSel] = useState(thisMonth);

  /* ---------- tickets ---------- */
  const dayOf = (x: Ticket) => shiftWindow(x.door, x)?.start ?? new Date(x.createdAt);
  const rank = { active: 0, used: 1, cancelled: 2 } as const;
  const next = TK.filter((x) => x.status === 'active').map((x) => ({ x, at: dayOf(x) })).sort((a, b) => +a.at - +b.at)[0];
  const tGroups = groupBy(TK, (x) => mkey(dayOf(x)))
    .map(([k, xs]) => [k, [...xs].sort((a, b) => rank[a.status] - rank[b.status] || +dayOf(a) - +dayOf(b))] as const);

  /* ---------- payments ---------- */
  const months = [4, 3, 2, 1, 0].map((i) => thisMonth - i);
  const bars = months.map((k) => {
    const xs = O.filter((o) => mkey(new Date(o.createdAt)) === k);
    return { k, spent: xs.reduce((s, o) => s + spentOf(o), 0), earned: xs.reduce((s, o) => s + earnedOf(o), 0) };
  });
  const maxS = Math.max(1, ...bars.map((b) => b.spent));
  const maxE = Math.max(1, ...bars.map((b) => b.earned));
  const cur = bars.find((b) => b.k === sel) ?? bars[4];
  const oGroups = groupBy(O, (o) => mkey(new Date(o.createdAt)))
    .map(([k, xs]) => [k, [...xs].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))] as const);
  const monthLabel = (k: number) => `${monthTitle(k % 12, t)} ${Math.floor(k / 12)}`;

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="city" />
      <StatusBar style="dark" />
      <Header><Crumb top={t('Pasport · Tarix')} /></Header>
      <ScrollView refreshControl={refresh} contentContainerStyle={{ paddingBottom: 40 + ins.bottom }} showsVerticalScrollIndicator={false}>
        <Title a={t('Kunlar va')} i={t('hisob')} size={34} style={{ marginTop: 18, marginHorizontal: PAD }} />
        <Segmented
          items={[`${t('Chiptalar')}${TK.length ? ` · ${TK.length}` : ''}`, `${t('Toʻlovlar')}${O.length ? ` · ${O.length}` : ''}`]}
          value={tab} onChange={setTab} style={{ marginTop: 18, marginHorizontal: PAD }}
        />

        {q.isLoading ? (
          <View style={{ padding: PAD, gap: 12 }}>
            <Skeleton h={tab ? 190 : 120} r={26} />
            <Skeleton h={76} r={20} />
            <Skeleton h={76} r={20} />
          </View>
        ) : q.error && !q.data ? (
          <Status error={q.error} onRetry={() => q.refetch()} />
        ) : tab === 0 ? (
          TK.length === 0 ? (
            <Empty scene="ticket" title={t('Chiptalar yoʻq')} text={t('Hali chiptangiz yoʻq. Eshiklar katalogda kutmoqda.')}
              action={t('Katalogga')} onAction={() => router.push('/catalog')} style={{ marginTop: 20 }} />
          ) : (<>
            {next && <NextDay x={next.x} at={next.at} />}
            <Lived style={{ marginTop: 12, marginHorizontal: PAD }} />
            {tGroups.map(([k, xs], gi) => (
              <Animated.View key={k} entering={FadeInDown.delay(gi * 40).duration(240)}>
                <GroupLabel style={{ marginTop: 24 }}>{monthLabel(k)}</GroupLabel>
                <View style={CARD}>
                  {xs.map((x, i) => {
                    const prem = x.kind === 'premium';
                    const on = x.status === 'active';
                    return (
                      <Tap key={x.id} onPress={() => router.push(prem ? `/pticket/${x.id}` : `/jticket/${x.id}`)} label={x.door.title} scale={0.99}
                        style={{ minHeight: 76, paddingVertical: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: i ? 1 : 0, borderTopColor: P.lineSoft, opacity: x.status === 'cancelled' ? 0.6 : 1 }}>
                        <Thumb door={x.door} size={48} />
                        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                          <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{t(bigWord(x.door))}</Text>
                          <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{`${dayText(x.dateLabel, t)} · ${x.time} · № ${x.serial}`}</Text>
                        </View>
                        <View style={{ height: 26, borderRadius: 13, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: on ? P.ink : P.linen }}>
                          <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, color: on ? P.onDark : P.ink2 }}>
                            {on ? t('Kutilmoqda') : x.status === 'used' ? t('Yashaldi') : t('Bekor qilingan')}
                          </Text>
                        </View>
                      </Tap>
                    );
                  })}
                </View>
              </Animated.View>
            ))}
          </>)
        ) : O.length === 0 ? (
          <Empty scene="card" title={t('Toʻlovlar yoʻq')} text={t('Premium toʻlovlari va ish haqi shu yerda koʻrinadi.')}
            action={t('Katalogga')} onAction={() => router.push('/catalog')} style={{ marginTop: 20 }} />
        ) : (<>
          {/* chart */}
          <Animated.View entering={FadeInDown.duration(240)} style={[CARD, { marginTop: 18, borderRadius: 26, paddingTop: 16, paddingHorizontal: 16, paddingBottom: 12 }]}>
            <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{monthLabel(cur.k)}</Text>
            <View style={{ marginTop: 8, flexDirection: 'row', gap: 22, alignItems: 'flex-end' }}>
              <Sum color={P.danger} label={t('Sarflandi')} value={cur.spent ? `−${short(cur.spent, t)}` : '0'} />
              <Sum color={P.ink} label={t('Topildi')} value={cur.earned ? `+${short(cur.earned, t)}` : '0'} />
              <Text style={{ flex: 1, textAlign: 'right', fontFamily: TF.body, fontSize: 11, lineHeight: 14, color: P.faint }}>{t('Ustunlar oʻz shkalasida')}</Text>
            </View>
            <View style={{ marginTop: 14, flexDirection: 'row', gap: 6 }}>
              {bars.map((b) => {
                const on = b.k === cur.k;
                const hS = b.spent ? Math.max(3, (b.spent / maxS) * 52) : 3;
                const hE = b.earned ? Math.max(3, (b.earned / maxE) * 52) : 3;
                return (
                  <Tap key={b.k} onPress={() => setSel(b.k)} role="radio" selected={on} label={monthLabel(b.k)} scale={0.95}
                    style={{ flex: 1, height: 84, borderRadius: 14, paddingBottom: 6, alignItems: 'center', justifyContent: 'flex-end', gap: 6, backgroundColor: on ? P.bone : 'transparent' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 52 }}>
                      <View style={{ width: 9, height: hS, borderRadius: 3, backgroundColor: P.danger, opacity: b.spent ? 1 : 0.25 }} />
                      <View style={{ width: 9, height: hE, borderRadius: 3, backgroundColor: P.ink, opacity: b.earned ? 1 : 0.25 }} />
                    </View>
                    <Text numberOfLines={1} style={{ fontFamily: on ? TF.bodyBold : TF.bodyMed, fontSize: 11, color: on ? P.ink : P.meta }}>{monthTitle(b.k % 12, t).slice(0, 3)}</Text>
                  </Tap>
                );
              })}
            </View>
          </Animated.View>

          {oGroups.map(([k, xs], gi) => {
            const net = xs.reduce((s, o) => s + earnedOf(o) - spentOf(o), 0);
            return (
              <Animated.View key={k} entering={FadeInDown.delay(40 + gi * 40).duration(240)}>
                <GroupLabel style={{ marginTop: 24 }} right={<Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: net < 0 ? P.danger : P.ink }}>{`${net < 0 ? '−' : net > 0 ? '+' : ''}${fmt(Math.abs(net))}`}</Text>}>
                  {monthLabel(k)}
                </GroupLabel>
                <View style={CARD}>
                  {xs.map((o, i) => {
                    const pay = o.kind === 'payment';
                    const card = (cards.data ?? []).find((c) => c.id === o.cardId);
                    const date = o.sub.split(' · ')[1] ?? '';
                    const refunded = o.status === 'refunded';
                    const ticket = pay ? TK.find((x) => x.kind === 'premium' && x.doorId === o.doorId) : undefined;
                    const state = pay ? (refunded ? t('Qaytarildi') : t('Toʻlandi')) : (o.status === 'paid_out' ? t('Kartaga tushdi') : t('Smenadan keyin'));
                    const done = refunded || o.status === 'paid_out' || pay;
                    return (
                      <Tap key={o.id} label={o.title} scale={0.99}
                        onPress={() => (pay
                          ? (ticket ? router.push(`/pticket/${ticket.id}`) : router.push(`/dnew?orderId=${o.id}&kind=${o.kind}`))
                          : router.push(`/wage/${o.id}`))}
                        style={{ minHeight: 68, paddingVertical: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: P.lineSoft }}>
                        <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pay ? '#F4E4DC' : P.linen }}>
                          <View style={{ transform: [{ rotate: pay ? '0deg' : '180deg' }] }}><Icon name="arrow-up" size={18} color={pay ? P.danger : P.ink} /></View>
                        </View>
                        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                          <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 15, color: P.ink }}>{o.title}</Text>
                          <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{card ? `${date} · ${card.brand} ${cardNum(card)}` : date}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end', gap: 4 }}>
                          <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 14, color: pay ? (refunded ? P.meta : P.danger) : P.ink, textDecorationLine: refunded ? 'line-through' : 'none' }}>
                            {(pay ? '−' : '+') + fmt(o.amount)}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: done ? P.coffee : P.faint }} />
                            <Text style={{ fontFamily: TF.body, fontSize: 11, color: P.meta }}>{state}</Text>
                          </View>
                        </View>
                        <Tap onPress={() => router.push(`/dnew?orderId=${o.id}&kind=${o.kind}`)} label={t('Muammo haqida yozish')}
                          style={{ width: 32, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -6 }}>
                          <Icon name="scale" size={15} color={P.faint} />
                        </Tap>
                      </Tap>
                    );
                  })}
                </View>
              </Animated.View>
            );
          })}
          <Text style={{ marginTop: 14, marginHorizontal: PAD + 4, fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.meta }}>
            {t('Muammo boʻlsa — tarozi belgisini bosing, ariza tayyor holda ochiladi.')}
          </Text>
        </>)}

        <Tap onPress={() => router.push('/disputes')} label={t('Nizo va qaytarish')} style={{ marginTop: 22, alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}>
          <Text style={{ fontFamily: TF.body, fontSize: 13, color: P.meta }}>
            {t('Savol bormi?')} <Text style={{ fontFamily: TF.bodySemi, color: P.coffee }}>{t('Nizo va qaytarish')}</Text>
          </Text>
        </Tap>
      </ScrollView>
    </View>
  );
}

function groupBy<X>(xs: X[], key: (x: X) => number): [number, X[]][] {
  const m = new Map<number, X[]>();
  for (const x of xs) {
    const k = key(x);
    m.set(k, [...(m.get(k) ?? []), x]);
  }
  return [...m.entries()].sort((a, b) => b[0] - a[0]);
}

function Sum({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: color }} />
        <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{label}</Text>
      </View>
      <Text style={{ fontFamily: TF.displaySemi, fontSize: 22, letterSpacing: -0.5, color }}>{value}</Text>
    </View>
  );
}

/** Dark card of the nearest active day with a ring of days left. */
function NextDay({ x, at }: { x: Ticket; at: Date }) {
  const t = useT();
  const now = useNow();
  const days = Math.max(0, Math.ceil((+at - now) / DAY));
  return (
    <Animated.View entering={FadeInDown.duration(240)} style={{ marginTop: 18, marginHorizontal: PAD }}>
      <Tap onPress={() => router.push(x.kind === 'premium' ? `/pticket/${x.id}` : `/jticket/${x.id}`)} label={x.door.title}
        style={{ borderRadius: 28, overflow: 'hidden', padding: 18, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Fill color={G.premium} />
        <Ring size={76} stroke={4} value={1 - Math.min(days, 30) / 30} color={P.latte} track="rgba(231,203,169,.18)">
          <Text style={{ fontFamily: TF.display, fontSize: 26, lineHeight: 28, color: P.onDark }}>{days}</Text>
          <Text style={{ fontFamily: TF.body, fontSize: 10, color: P.onDark2 }}>{days ? t('kun qoldi') : t('bugun')}</Text>
        </Ring>
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, letterSpacing: 0.2, color: P.latte }}>{t('KEYINGI KUNINGIZ')}</Text>
          <Text numberOfLines={2} style={{ fontFamily: TF.displaySemi, fontSize: 24, lineHeight: 27, letterSpacing: -0.6, color: P.onDark }}>{t(bigWord(x.door)) || x.door.title}</Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.onDark2 }}>{`${dayText(x.dateLabel, t)} · ${x.time}`}</Text>
        </View>
      </Tap>
    </Animated.View>
  );
}
