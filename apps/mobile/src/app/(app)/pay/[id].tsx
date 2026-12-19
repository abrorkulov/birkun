import { useState } from 'react';
import { Platform, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Dashed } from '@/components/Ticket';
import { Btn, Radio, Status } from '@/components/ui';
import { Empty, Header, Press, Skeleton } from '@/components/kit';
import { BottomBar, Kick, isConflict, letterNo } from '@/components/premium/kit';
import { AddCardForm } from '@/components/premium/AddCard';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, useCards, useLetter, useMe, useQuote, useTickets } from '@/lib/queries';
import { useUI } from '@/store/ui';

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

/** Translate a quote line; the promo line ("Promo CODE · −5%") keeps its code. */
function useLineLabel() {
  const t = useT();
  return (k: string) => {
    const m = k.match(/^Promo (\S+) · −(\d+)%$/);
    return m ? t('Promo-kod {code} · −{p}%', { code: m[1], p: m[2] }) : t(k);
  };
}

/** Screen 47 · Payment — design-ref/screens.html L253 */
export default function Pay() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const lineLabel = useLineLabel();
  const letter = useLetter(id);
  const L = letter.data;
  const accepted = L?.status === 'accepted';
  const quote = useQuote(accepted && !L?.paid ? id : '');
  const cards = useCards();
  const me = useMe();
  const tickets = useTickets();
  const [picked, setPicked] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [code, setCode] = useState('');
  const [barH, setBarH] = useState(110);

  const refreshQuote = () => {
    qc.invalidateQueries({ queryKey: K.quote(id) });
    qc.invalidateQueries({ queryKey: K.me });
  };
  const promo = useMutation({
    mutationFn: (c: string) => api.promos.apply(c),
    onSuccess: (r) => {
      setCode('');
      refreshQuote();
      say(r.type === 'chegirma' ? t('Promo-kod qoʻllandi: −{p}%', { p: r.value }) : t('Bu taklif kodi — u chegirma bermaydi, lekin saqlandi'));
    },
    onError: (e) => say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi')),
  });
  const unpromo = useMutation({
    mutationFn: api.promos.remove,
    onSuccess: () => { refreshQuote(); say(t('Promo-kod olib tashlandi')); },
    onError: (e) => say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi')),
  });
  const pay = useMutation({
    mutationFn: api.payments.pay,
    onSuccess: ({ ticket }) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      [K.letters, K.letter(id), K.tickets, K.orders, K.me].forEach((k) => qc.invalidateQueries({ queryKey: k }));
      say(t('Toʻlov qabul qilindi — pul BirKun hisobida turadi'));
      router.replace(`/pticket/${ticket.id}`);
    },
    onError: async (e) => {
      if (isConflict(e)) {
        const ts = await qc.fetchQuery({ queryKey: K.tickets, queryFn: api.tickets.list }).catch(() => []);
        const tk = ts.find((x) => x.letterId === id);
        qc.invalidateQueries({ queryKey: K.letter(id) });
        if (tk) { router.replace(`/pticket/${tk.id}`); return; }
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
    },
  });

  const list = cards.data ?? [];
  const cardId = picked && list.some((c) => c.id === picked) ? picked : (list.find((c) => c.id === me.data?.mainCardId) ?? list[0])?.id ?? null;
  const Q = quote.data;
  const head = (no?: string) => (
    <Header right={no ? <View style={{ height: 40, justifyContent: 'center' }}><Text style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 1.54, color: C.dim }}>{t('XAT №')} {no}</Text></View> : undefined} />
  );

  // ── states that can't be paid ──
  if (!L || (accepted && !L.paid && !Q)) {
    const err = letter.error ?? quote.error;
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {head()}
        {err ? (
          <Status error={err} onRetry={() => { letter.refetch(); quote.refetch(); }} style={{ flex: 1, justifyContent: 'center' }} />
        ) : (
          <View style={{ padding: 22, gap: 14 }}>
            <Skeleton w="45%" h={10} /><Skeleton w="35%" h={30} /><Skeleton h={190} r={2} style={{ marginTop: 10 }} />
            <Skeleton h={50} /><Skeleton h={50} />
          </View>
        )}
      </View>
    );
  }
  if (!accepted || L.paid) {
    const tk = (tickets.data ?? []).find((x) => x.letterId === L.id);
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {head(letterNo(L.id))}
        {L.paid ? (
          <Empty icon="ticket-check" tone="green" title={t('Bu kun allaqachon toʻlangan')} text={t('Chiptangiz tayyor — uni darvozada koʻrsatasiz.')}
            action={t('CHIPTANI KOʻRISH')} onAction={() => (tk ? router.replace(`/pticket/${tk.id}`) : tickets.refetch())} style={{ flex: 1, justifyContent: 'center' }} />
        ) : L.status === 'rejected' ? (
          <Empty title={t('Bu xat uchun toʻlov yoʻq')} text={t('Usta bu safar boshqa nomzodni tanladi. Siz hech narsa toʻlamaysiz.')}
            action={t('BOSHQA ESHIKLAR')} onAction={() => router.navigate('/catalog')} style={{ flex: 1, justifyContent: 'center' }} />
        ) : (
          <Empty icon="hourglass" title={t('Usta hali javob bermagan')} text={t('Toʻlov faqat usta sizni tanlagandan keyin ochiladi.')}
            action={t('XATINGIZNI KOʻRISH')} onAction={() => router.replace(`/sealed/${L.id}`)} style={{ flex: 1, justifyContent: 'center' }} />
        )}
      </View>
    );
  }

  const D = L.door;
  const dt = D.dates[Math.min(L.dateIdx, D.dates.length - 1)];
  const dateShort = dt ? `${dt.ws}, ${+dt.d}-${dt.m.toLowerCase()}` : D.dateLabel;
  const no = letterNo(L.id);
  const q = Q!;
  const appliedCode = q.promoCode ?? (me.data?.promo?.type === 'chegirma' ? me.data.promo.code : null);

  const doPay = () => {
    if (pay.isPending) return;
    if (!cardId) { setAdding(true); say(t('Avval karta qoʻshing')); return; }
    pay.mutate({ letterId: L.id, cardId });
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: barH + 12 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={quote.isRefetching || cards.isRefetching} onRefresh={() => { quote.refetch(); cards.refetch(); }} tintColor={C.amber} />}>
        {head(no)}
        <View style={{ paddingTop: 14, paddingHorizontal: 22, gap: 8 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.amber }}>{t('PREMIUM · QABUL QILINDINGIZ')}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 34, lineHeight: 36, color: C.ink }}>{t('Toʻlov')}</Text>
          <Text style={{ fontFamily: F.sans, fontSize: 14, color: C.muted }}>{D.title} · {dateShort}</Text>
        </View>

        {/* invoice */}
        <Animated.View entering={FadeIn.duration(280)} style={{ marginTop: 26, marginHorizontal: 18, paddingTop: 20, paddingHorizontal: 20, paddingBottom: 22, gap: 12, boxShadow: '0 16px 30px -12px rgba(0,0,0,.7)' }}>
          <Linear stops={[['#f6eddb', 0], ['#eadbc0', 1]]} />
          <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.8, color: C.paperMuted }}>{t('BIRKUN · HISOB')} № P-{no}</Text>
          {q.lines.map((r, i) => (
            <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
              <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 15, color: r.v < 0 ? C.green : C.paperInk }}>{lineLabel(r.k)}</Text>
              <Text style={{ fontFamily: F.monoBold, fontSize: 15, color: r.v < 0 ? C.green : C.paperInk }}>
                {r.v < 0 ? '−' + fmt(-r.v) : fmt(r.v)}
              </Text>
            </View>
          ))}
          <Dashed color={C.paperLine} thickness={1.5} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.44, color: C.paperMuted }}>{t('JAMI')}</Text>
            <View style={{ alignItems: 'flex-end' }}>
              {q.discount > 0 && (
                <Text style={{ fontFamily: F.mono, fontSize: 12, color: C.paperMuted, textDecorationLine: 'line-through' }}>{fmt(q.total + q.discount)}</Text>
              )}
              <Text style={{ fontFamily: F.block, fontSize: 32, lineHeight: 34, color: C.paperInk }}>{fmt(q.total)} {t('soʻm')}</Text>
            </View>
          </View>
          <GreenSeal />
        </Animated.View>

        {/* promo code */}
        <Kick style={{ marginTop: 26, marginHorizontal: 22 }}>{t('PROMO-KOD')}</Kick>
        <View style={{ marginTop: 10, marginHorizontal: 22 }}>
          {appliedCode ? (
            <View style={{ height: 50, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, borderRadius: 4, borderWidth: 1, borderColor: C.greenRing, backgroundColor: 'rgba(31,122,74,.08)' }}>
              <Icon name="badge-percent" size={18} color={C.greenSoft} />
              <Text style={{ flex: 1, fontFamily: F.monoBold, fontSize: 14, letterSpacing: 1, color: C.ink }}>{appliedCode}</Text>
              <Press onPress={() => unpromo.mutate()} disabled={unpromo.isPending} hitSlop={8}>
                <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.redPale }}>{t('Olib tashlash')}</Text>
              </Press>
            </View>
          ) : (
            <View style={{ height: 50, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 6, borderRadius: 4, borderWidth: 1, borderColor: C.line16 }}>
              <Icon name="ticket-percent" size={18} color={C.amber} />
              <TextInput value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder={t('Kodni kiriting')} placeholderTextColor={C.dim}
                autoCapitalize="characters" autoCorrect={false} maxLength={24} returnKeyType="done"
                onSubmitEditing={() => code.trim() && promo.mutate(code.trim())}
                style={{ flex: 1, height: 48, fontFamily: code ? F.monoBold : F.sans, fontSize: 14, letterSpacing: code ? 1 : 0, color: C.ink, ...(Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null) }} />
              <Btn kind="ghost" label={t('QOʻLLASH')} height={38} loading={promo.isPending} disabled={!code.trim()} onPress={() => promo.mutate(code.trim())}
                style={{ flexShrink: 0 }} textStyle={{ letterSpacing: 1.4, fontSize: 11 }} />
            </View>
          )}
        </View>

        {/* payment method */}
        <Kick style={{ marginTop: 26, marginHorizontal: 22 }}>{t('TOʻLOV USULI')}</Kick>
        <View style={{ paddingTop: 4, paddingHorizontal: 22 }}>
          {cards.isLoading && <Skeleton h={50} style={{ marginTop: 8 }} />}
          {list.map((c, i) => {
            const on = c.id === cardId;
            return (
              <Animated.View key={c.id} entering={FadeInDown.delay(Math.min(i, 6) * 40).duration(220)}>
                <Press onPress={() => setPicked(c.id)} scale={0.98} accessibilityLabel={`${c.brand} ${c.last4}`}
                  style={{ height: 56, marginTop: 8, paddingHorizontal: 14, borderRadius: 4, flexDirection: 'row', alignItems: 'center', gap: 14,
                    borderWidth: 1, borderColor: on ? C.amberRing45 : C.line, backgroundColor: on ? 'rgba(228,182,115,.07)' : 'transparent' }}>
                  <Icon name={c.brand === 'Click' ? 'smartphone' : 'credit-card'} size={18} color={C.amber} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text style={{ fontFamily: F.sansMedium, fontSize: 15, color: C.ink }}>{c.brand}</Text>
                    {c.id === me.data?.mainCardId && <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.dim }}>{t('Asosiy karta')}</Text>}
                  </View>
                  <Text style={{ fontFamily: F.mono, fontSize: 13, color: C.muted }}>{c.brand === 'Click' ? t('telefon') : `•••• ${c.last4}`}</Text>
                  <Radio on={on} />
                </Press>
              </Animated.View>
            );
          })}
          {!cards.isLoading && !adding && (
            <Press onPress={() => setAdding(true)} scale={0.98}
              style={{ height: 52, marginTop: 8, paddingHorizontal: 14, borderRadius: 4, flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: C.amberRing }}>
              <Icon name="plus" size={18} color={C.amber} />
              <Text style={{ flex: 1, fontFamily: F.sansMedium, fontSize: 14, color: list.length ? C.muted : C.ink }}>{t('Yangi karta qoʻshish')}</Text>
            </Press>
          )}
          {adding && <AddCardForm onAdded={(c) => { setPicked(c.id); setAdding(false); }} onCancel={list.length ? () => setAdding(false) : undefined} />}
        </View>

        <View style={{ marginTop: 20, marginHorizontal: 22, flexDirection: 'row', gap: 10 }}>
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

      <BottomBar onHeight={setBarH}>
        <Btn
          label={cardId ? t('{sum} SOʻM TOʻLASH', { sum: fmt(q.total) }) : t('KARTA QOʻSHING')}
          icon={cardId ? 'shield-check' : 'credit-card'}
          loading={pay.isPending}
          disabled={!cardId && adding}
          onPress={doPay}
          textStyle={{ letterSpacing: 2 }}
        />
      </BottomBar>
    </View>
  );
}
