import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Backdrop } from '@/components/v3/Backdrop';
import { BottomBar, Btn, Header, IconBtn, Skeleton, Status, Steps, Tap } from '@/components/v3';
import { achievements, SET_SIZE } from '@/components/v3/work/achievements';
import { bigWord, dayHours, hoursText, toCatalog } from '@/components/v3/work/helpers';
import { Fill } from '@/components/v3/work/parts';
import { dayText } from '@/components/v3/auth/words';
import { discOf, GROUND } from '@/components/v3/disc/art';
import { Disc, RollIn } from '@/components/v3/disc/Drawing';
import { useCountUp } from '@/components/v3/disc/scenes';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useBooking, useCards, useMe, useTickets } from '@/lib/queries';
import { useUI } from '@/store/ui';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/ticket'));

/** Maosh — the pay sheet of one shift: total, how it is made up, where it lands, and the memory it earned. */
export default function Wage() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const q = useBooking(id);
  const sum = useCountUp(q.data?.receipt.total ?? 0);
  const cards = useCards();
  const me = useMe();
  const tickets = useTickets();
  const b = q.data;

  if (!b) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <Backdrop kind="ikat" />
        <StatusBar style="dark" />
        <Header back={false}><IconBtn icon="x" onPress={goBack} label={t('Yopish')} /></Header>
        {q.isLoading ? (
          <View style={{ paddingHorizontal: 22, paddingTop: 28, gap: 14 }}>
            <Skeleton w="60%" h={16} />
            <Skeleton w="80%" h={62} />
            <Skeleton h={170} r={24} style={{ marginTop: 10 }} />
            <Skeleton h={110} r={24} />
          </View>
        ) : <Status error={q.error ?? new Error('Bron topilmadi')} onRetry={() => q.refetch()} style={{ marginTop: 60 }} />}
      </View>
    );
  }

  const d = b.door;
  const kind = discOf(d.icon);
  const g = GROUND[kind];
  const r = b.receipt;
  const done = b.status === 'done';
  const off = b.status === 'cancelled';
  const cardId = b.payoutCardId ?? me.data?.payoutCardId;
  const card = cards.data?.find((c) => c.id === cardId);
  const cardName = card ? `${card.brand} •••• ${card.last4}` : '';
  const tk = tickets.data?.find((x) => x.bookingId === b.id);
  const lives = achievements(tickets.data).lives;
  const kicker = done ? t('Kun yakunlandi · {m} tasdiqladi', { m: d.master }) : off ? t('Bron bekor qilindi') : t('Kutilayotgan ish haqi');
  const under = off
    ? t('Bu smena uchun ish haqi hisoblanmaydi.')
    : done
      ? card ? (b.paidOut ? t('{card} ga tushdi', { card: cardName }) : t('{card} ga yoʻlda', { card: cardName })) : t('kotibiyatda saqlanmoqda')
      : card ? t('{card} ga tushadi', { card: cardName }) : t('kartani qoʻshing');
  const stage = done ? (b.paidOut && card ? 4 : 3) : 1;
  const lines = [
    { c: P.ink, k: t('Ish haqi · {n} soat', { n: hoursText(dayHours(d)) }), v: `+${fmt(r.wage)}`, n: r.wage },
    { c: '#C8A27C', k: t('Usta bonusi'), note: done ? '' : t('usta tasdiqlasa'), v: `+${fmt(r.bonus)}`, n: r.bonus },
    { c: P.line, k: t('BirKun xizmati · 5%'), v: `−${fmt(r.fee)}`, n: r.fee },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="ikat" />
      <StatusBar style="dark" />
      <Header back={false} right={<Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.meta }}>{dayText(d.dateLabel, t).replace(/^[^,]*,\s*/, '')} · {d.endTime}</Text>}>
        <IconBtn icon="x" onPress={goBack} label={t('Yopish')} />
      </Header>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 18, paddingBottom: 130 + ins.bottom, gap: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); cards.refetch(); tickets.refetch(); }} tintColor={P.coffee} colors={[P.coffee]} />}
      >
        <Animated.View entering={FadeInDown.duration(280)} style={{ borderRadius: 30, overflow: 'hidden', backgroundColor: off ? P.linen : g.bg, padding: 20, paddingTop: 128 }}>
          <View style={{ position: 'absolute', right: -44, top: -56, opacity: off ? 0.4 : 1 }}><Disc kind={kind} size={214} live={off ? undefined : 'loop'} /></View>
          <Text style={{ fontFamily: TF.body, fontSize: 14, lineHeight: 19, color: off ? P.ink2 : g.soft }}>{kicker}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header" style={{ fontFamily: TF.display, fontSize: 60, lineHeight: 66, letterSpacing: -3, color: off ? P.faint : g.ink, textDecorationLine: off ? 'line-through' : 'none' }}>
            {off ? '' : '+'}{fmt(sum)}
          </Text>
          <Text style={{ fontFamily: TF.displayMed, fontSize: 18, lineHeight: 26, color: off ? P.coffee : g.ink }}>{off ? under : `${t('soʻm')} ${under}`}</Text>
        </Animated.View>

        {!off && (
          <View style={{ borderRadius: 24, backgroundColor: P.white, padding: 16, gap: 12, boxShadow: `0 1px 0 ${P.hairline}` }}>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: 3 }}>
              {lines.map((l) => <View key={l.k} style={{ flex: Math.max(l.n, r.total * 0.04), height: 14, borderRadius: 5, backgroundColor: l.c }} />)}
            </View>
            {lines.map((l) => (
              <View key={l.k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: l.c }} />
                <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 14, lineHeight: 19, color: P.ink2 }}>{l.k}{l.note ? <Text style={{ fontSize: 12, color: P.meta }}>  {l.note}</Text> : null}</Text>
                <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 14, color: P.ink }}>{l.v}</Text>
              </View>
            ))}
          </View>
        )}

        {done && !!d.quote && (
          <View style={{ borderRadius: 24, backgroundColor: P.linen, padding: 18, gap: 10 }}>
            <Text style={{ fontFamily: TF.displayMed, fontSize: 17, lineHeight: 26, color: P.ink }}>“{d.quote.replace(/^[“"«]|[”"»]$/g, '')}”</Text>
            <Text style={{ fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>{d.master}</Text>
          </View>
        )}

        {done && !!tk && (
          <Tap onPress={() => router.push(`/recap/${tk.id}`)} label={t('Kun xotirasi')} style={{ borderRadius: 24, overflow: 'hidden', padding: 16, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Fill color={P.coffee} />
            <RollIn size={78} delay={500}><Disc kind={discOf(d.icon)} size={78} /></RollIn>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.latte }}>{t('Kolleksiyaga qoʻshildi')}</Text>
              <Text numberOfLines={2} style={{ fontFamily: TF.display, fontSize: 19, lineHeight: 23, letterSpacing: -0.5, color: P.onDark }}>{t('{n}-hayot: {w}', { n: lives, w: t(bigWord(d)) })}</Text>
              <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.onDark2 }}>
                {lives < SET_SIZE ? t('Yana {n} ta — “3 hayot” nishoni', { n: SET_SIZE - lives }) : t('“3 hayot” nishoni sizda')}
              </Text>
            </View>
            <Icon name="arrow-right" size={18} color={P.latte} />
          </Tap>
        )}

        {!off && (<>
          <View style={{ borderRadius: 24, backgroundColor: P.white, padding: 16, boxShadow: `0 1px 0 ${P.hairline}` }}>
            <Steps n={4} done={stage} />
            <View style={{ flexDirection: 'row', gap: 4, marginTop: 8 }}>
              {[t('Yozildingiz'), t('Smena'), t('Tasdiq'), t('Kartaga')].map((l, i) => (
                <Text key={l} numberOfLines={2} style={{ flex: 1, lineHeight: 14, fontFamily: i < stage ? TF.bodySemi : TF.body, fontSize: 11, color: i < stage ? P.ink : P.meta }}>{l}</Text>
              ))}
            </View>
          </View>
          <Tap onPress={() => router.push('/cards')} label={t('Toʻlov kartasi')} style={{ borderRadius: 24, backgroundColor: P.white, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, boxShadow: `0 1px 0 ${P.hairline}` }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: P.linen, alignItems: 'center', justifyContent: 'center' }}><Icon name="credit-card" size={18} color={P.coffee} /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{card ? cardName : t('Toʻlov kartasi tanlanmagan')}</Text>
              <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.ink2 }}>
                {done ? (card ? t('Pul kartaga oʻtkazildi') : t('Pul kotibiyatda saqlanmoqda — kartani qoʻshing')) : card ? t('Kun oxirida shu kartaga tushadi') : t('Ish haqi tushishi uchun kartani qoʻshing')}
              </Text>
            </View>
            <Icon name="chevron-right" size={16} color={P.faint} />
          </Tap>
        </>)}

        <Tap onPress={() => { useUI.getState().setHome({ homeMode: 'premium', homeIdx: 0 }); router.navigate('/home'); }} label={t('Premium eshiklarni koʻrish')} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.walnut }}>{t('Premium eshiklarni koʻrish')}</Text>
          <Icon name="arrow-right" size={15} color={P.walnut} />
        </Tap>
        <Text style={{ textAlign: 'center', fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>№ {b.id.slice(0, 6).toUpperCase()}</Text>
      </ScrollView>
      <BottomBar>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn label={done ? t('Yana bir kun') : t('Boshqa smenalar')} onPress={() => toCatalog(2)} style={{ flex: 1.3, paddingHorizontal: 10 }} />
          {!off && <Btn kind="outline" label={t('Muammo bor')} onPress={() => router.push(`/dnew?orderId=${b.id}&kind=booking`)} style={{ flex: 1, paddingHorizontal: 10 }} />}
        </View>
      </BottomBar>
    </View>
  );
}
