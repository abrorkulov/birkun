import { useState } from 'react';
import { Platform, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { BottomBar, Btn, Empty, Header, Skeleton, Status, Tap } from '@/components/v3';
import { AddCardV3 } from '@/components/v3/premium/AddCard';
import { useDates } from '@/components/v3/premium/helpers';
import { isConflict } from '@/components/premium/kit';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, useCards, useLetter, useMe, useQuote, useTickets } from '@/lib/queries';
import type { Card } from '@/lib/types';
import { useUI } from '@/store/ui';

const FACE: Record<string, [string, string]> = {
  Uzcard: ['#6F4E37', '#3A2A20'],
  Humo: ['#B98A62', '#6F4E37'],
  Visa: ['#2E211A', '#000000'],
  Click: ['#5A3E2C', '#241912'],
};

/** Translate a quote line; the promo line ("Promo CODE · −5%") keeps its code. */
function useLineLabel() {
  const t = useT();
  return (k: string) => {
    const m = k.match(/^Promo (\S+) · −(\d+)%$/);
    return m ? t('Promo-kod {code} · −{p}%', { code: m[1], p: m[2] }) : t(k);
  };
}

/** The picked card on top, the next one peeking behind. Tap to switch. */
function CardStack({ list, cur, mainId, onNext }: { list: Card[]; cur: Card; mainId?: string | null; onNext: () => void }) {
  const t = useT();
  const next = list[(list.indexOf(cur) + 1) % list.length];
  const face = FACE[cur.brand] ?? FACE.Uzcard;
  return (
    <View style={{ height: 206, marginTop: 22 }}>
      {list.length > 1 && (
        <LinearGradient colors={FACE[next.brand] ?? FACE.Uzcard} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }}
          style={{ position: 'absolute', left: 18, right: 18, top: 0, height: 180, borderRadius: 24, opacity: 0.55 }} />
      )}
      <Tap onPress={list.length > 1 ? onNext : undefined} disabled={list.length < 2} scale={0.98}
        label={`${cur.brand} ${cur.last4}${list.length > 1 ? `. ${t('Bosing — almashtirish')}` : ''}`}
        style={{ position: 'absolute', left: 0, right: 0, top: 18, height: 188, borderRadius: 26, overflow: 'hidden', boxShadow: '0 24px 34px -20px rgba(46,33,26,.8)' }}>
        <Animated.View key={cur.id} entering={FadeIn.duration(250)} style={{ flex: 1, padding: 20 }}>
          <LinearGradient colors={face} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View style={{ position: 'absolute', right: -40, top: -60, width: 200, height: 200, borderRadius: 100, borderWidth: 30, borderColor: 'rgba(255,255,255,.07)' }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: TF.display, fontSize: 22, color: P.onDark }}>{cur.brand}</Text>
            {list.length > 1 ? (
              <View style={{ height: 26, paddingHorizontal: 10, borderRadius: 13, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.14)' }}>
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, color: P.onDark }}>{t('Bosing — almashtirish')}</Text>
              </View>
            ) : cur.id === mainId ? (
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, color: P.onDark2 }}>{t('Asosiy karta')}</Text>
            ) : null}
          </View>
          <LinearGradient colors={['#F3DDBF', '#C8A27C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ marginTop: 24, width: 40, height: 30, borderRadius: 6 }} />
          <Text style={{ position: 'absolute', left: 20, bottom: 18, fontFamily: TF.mono, fontSize: 17, letterSpacing: 2, color: P.onDark }}>
            {cur.brand === 'Click' ? t('telefon') : `•••• •••• •••• ${cur.last4}`}
          </Text>
        </Animated.View>
      </Tap>
    </View>
  );
}

/** Tolov — total, card stack, promo code, safe-deposit note; paid state after success. */
export default function Pay() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const Dt = useDates();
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
  const [done, setDone] = useState<{ ticketId: string; total: number } | null>(null);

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
      setDone({ ticketId: ticket.id, total: quote.data?.total ?? 0 });
      [K.letters, K.letter(id), K.tickets, K.orders, K.me].forEach((k) => qc.invalidateQueries({ queryKey: k }));
      say(t('Toʻlov qabul qilindi — pul BirKun hisobida turadi'));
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
  const cur = list.find((c) => c.id === cardId);
  const Q = quote.data;
  const head = (
    <Header>
      <Text style={{ textAlign: 'center', fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{t('Toʻlov')}</Text>
    </Header>
  );

  // ── paid just now ──
  if (done) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <StatusBar style="dark" />
        <Header back={false} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30, paddingBottom: 120 }}>
          <Animated.View entering={ZoomIn.springify().damping(12)} style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={48} color={P.latte} />
          </Animated.View>
          <Animated.Text entering={FadeIn.delay(200)} style={{ marginTop: 26, textAlign: 'center', fontFamily: TF.display, fontSize: 38, letterSpacing: -1.4, color: P.ink }}>
            {t('Hammasi')} <Text style={{ fontFamily: TF.accent, letterSpacing: 0, color: P.coffee }}>{t('tayyor')}</Text>
          </Animated.Text>
          <Animated.Text entering={FadeIn.delay(300)} style={{ marginTop: 10, textAlign: 'center', fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.ink2 }}>
            {t('{sum} soʻm seyfda. Chiptangiz va kalendar eslatmasi tayyor.', { sum: fmt(done.total) })}
          </Animated.Text>
        </View>
        <BottomBar>
          <Btn label={t('Chiptani koʻrish')} icon="ticket" showArrow onPress={() => router.replace(`/pticket/${done.ticketId}`)} />
        </BottomBar>
      </View>
    );
  }

  // ── loading / error ──
  if (!L || (accepted && !L.paid && !Q)) {
    const err = letter.error ?? quote.error;
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <StatusBar style="dark" />
        {head}
        {err ? (
          <Status error={err} onRetry={() => { letter.refetch(); quote.refetch(); }} style={{ flex: 1, justifyContent: 'center' }} />
        ) : (
          <View style={{ padding: 22, gap: 12, alignItems: 'center' }}>
            <Skeleton w={180} h={14} /><Skeleton w={220} h={46} /><Skeleton w={240} h={12} />
            <Skeleton h={200} r={26} style={{ marginTop: 14 }} /><Skeleton h={52} r={26} />
          </View>
        )}
      </View>
    );
  }

  // ── nothing to pay ──
  if (!accepted || L.paid) {
    const tk = (tickets.data ?? []).find((x) => x.letterId === L.id);
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <StatusBar style="dark" />
        {head}
        {L.paid ? (
          <Empty icon="ticket" title={t('Bu kun allaqachon toʻlangan')} text={t('Chiptangiz tayyor — uni darvozada koʻrsatasiz.')}
            action={t('Chiptani koʻrish')} onAction={() => (tk ? router.replace(`/pticket/${tk.id}`) : tickets.refetch())} style={{ flex: 1, justifyContent: 'center' }} />
        ) : L.status === 'rejected' ? (
          <Empty icon="mail" title={t('Bu xat uchun toʻlov yoʻq')} text={t('Usta bu safar boshqa nomzodni tanladi. Siz hech narsa toʻlamaysiz.')}
            action={t('Boshqa eshiklarni koʻrish')} onAction={() => router.navigate('/catalog')} style={{ flex: 1, justifyContent: 'center' }} />
        ) : (
          <Empty icon="hourglass" title={t('Usta hali javob bermagan')} text={t('Toʻlov faqat usta sizni tanlagandan keyin ochiladi.')}
            action={t('Xatni koʻrish')} onAction={() => router.replace(`/sealed/${L.id}`)} style={{ flex: 1, justifyContent: 'center' }} />
        )}
      </View>
    );
  }

  const D = L.door;
  const dt = D.dates[Math.min(L.dateIdx, D.dates.length - 1)];
  const q = Q!;
  const appliedCode = q.promoCode ?? (me.data?.promo?.type === 'chegirma' ? me.data.promo.code : null);
  const breakdown = q.lines.map((r) => (r.v < 0 ? `− ${fmt(-r.v)} ${lineLabel(r.k)}` : `${fmt(r.v)} ${lineLabel(r.k).toLowerCase()}`)).join(' + ').replace(/\+ −/g, '−');
  const nextCard = () => {
    if (!cur || list.length < 2) return;
    Haptics.selectionAsync().catch(() => {});
    setPicked(list[(list.indexOf(cur) + 1) % list.length].id);
  };
  const doPay = () => {
    if (pay.isPending) return;
    if (!cardId) { setAdding(true); say(t('Avval karta qoʻshing')); return; }
    pay.mutate({ letterId: L.id, cardId });
  };

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      {head}
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: 170 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={quote.isRefetching || cards.isRefetching} onRefresh={() => { quote.refetch(); cards.refetch(); }} tintColor={P.coffee} />}>
        <Text numberOfLines={1} style={{ textAlign: 'center', fontFamily: TF.body, fontSize: 13, color: P.meta }}>{D.title}{dt ? ` · ${Dt.short(dt)}` : ''}</Text>
        <View style={{ marginTop: 6, flexDirection: 'row', justifyContent: 'center', alignItems: 'baseline' }}>
          <Text adjustsFontSizeToFit numberOfLines={1} style={{ fontFamily: TF.display, fontSize: 48, letterSpacing: -1.8, color: P.ink }}>{fmt(q.total)}</Text>
          <Text style={{ fontFamily: TF.displaySemi, fontSize: 20, color: P.ink2 }}> {t('soʻm')}</Text>
        </View>
        {q.discount > 0 && <Text style={{ textAlign: 'center', fontFamily: TF.mono, fontSize: 12, color: P.meta, textDecorationLine: 'line-through' }}>{fmt(q.total + q.discount)}</Text>}
        <Text style={{ marginTop: 4, textAlign: 'center', fontFamily: TF.body, fontSize: 13, lineHeight: 18, color: P.ink2 }}>{breakdown}</Text>

        {cards.isLoading ? <Skeleton h={188} r={26} style={{ marginTop: 40 }} /> : cur ? (
          <CardStack list={list} cur={cur} mainId={me.data?.mainCardId} onNext={nextCard} />
        ) : null}
        {!cards.isLoading && !adding && (
          <Tap onPress={() => setAdding(true)} label={t('Yangi karta qoʻshish')}
            style={{ marginTop: 12, height: 48, borderRadius: 24, borderWidth: 1, borderStyle: 'dashed', borderColor: P.onDark3, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Icon name="plus" size={16} color={P.ink} />
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{t('Yangi karta qoʻshish')}</Text>
          </Tap>
        )}
        {adding && <AddCardV3 onAdded={(c) => { setPicked(c.id); setAdding(false); }} onCancel={list.length ? () => setAdding(false) : undefined} />}

        {appliedCode ? (
          <View style={{ marginTop: 12, height: 52, borderRadius: 26, borderWidth: 1, borderColor: P.coffee, backgroundColor: P.white, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 18, paddingRight: 6 }}>
            <View style={{ width: 18, height: 18, flexShrink: 0 }}><Icon name="ticket-percent" size={18} color={P.coffee} /></View>
            <Text style={{ flex: 1, fontFamily: TF.monoMed, fontSize: 14, letterSpacing: 1, color: P.ink }}>{appliedCode}</Text>
            <Tap onPress={() => unpromo.mutate()} disabled={unpromo.isPending} label={t('Olib tashlash')} style={{ height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: P.linen, justifyContent: 'center' }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{t('Olib tashlash')}</Text>
            </Tap>
          </View>
        ) : (
          <View style={{ marginTop: 12, height: 52, borderRadius: 26, borderWidth: 1, borderStyle: 'dashed', borderColor: P.onDark3, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 18, paddingRight: 6 }}>
            <View style={{ width: 18, height: 18, flexShrink: 0 }}><Icon name="ticket-percent" size={18} color={P.coffee} /></View>
            <TextInput value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder={t('Promo-kod')} placeholderTextColor={P.meta}
              autoCapitalize="characters" autoCorrect={false} maxLength={24} returnKeyType="done" accessibilityLabel={t('Promo-kod')}
              onSubmitEditing={() => code.trim() && promo.mutate(code.trim())}
              style={[{ flex: 1, minWidth: 0, width: 0, height: 50, fontFamily: code ? TF.monoMed : TF.body, fontSize: 14, letterSpacing: code ? 1 : 0, color: P.ink }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]} />
            <Tap onPress={() => code.trim() && promo.mutate(code.trim())} disabled={!code.trim() || promo.isPending} label={t('Qoʻllash')}
              style={{ flexShrink: 0, height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: code.trim() ? P.ink : P.faint, justifyContent: 'center' }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.onDark }}>{promo.isPending ? '…' : t('Qoʻllash')}</Text>
            </Tap>
          </View>
        )}

        <View style={{ marginTop: 12, borderRadius: 22, padding: 14, backgroundColor: P.linen, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="lock" size={17} color={P.latte} />
          </View>
          <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 13, lineHeight: 18, color: P.ink2 }}>
            <Text style={{ fontFamily: TF.bodySemi, color: P.ink }}>{t('Pul seyfda turadi.')}</Text> {t('Kun oʻtgach ustaga oʻtadi, bekor boʻlsa — toʻliq qaytadi.')}
          </Text>
        </View>
      </ScrollView>

      <BottomBar style={{ gap: 8 }}>
        <Btn
          label={cardId ? t('{sum} soʻm toʻlash', { sum: fmt(q.total) }) : t('Karta qoʻshing')}
          icon={cardId ? 'lock' : 'credit-card'}
          height={60}
          loading={pay.isPending}
          disabled={!cardId && adding}
          onPress={doPay}
        />
        <Text style={{ textAlign: 'center', fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('Test rejimi: kartadan pul yechilmaydi')}</Text>
      </BottomBar>
    </View>
  );
}
