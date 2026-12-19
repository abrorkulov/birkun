import { Fragment } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Card, IconBtn, Press, Skeleton } from '@/components/kit';
import { Dashed } from '@/components/Ticket';
import { Btn, Status } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useBooking, useCards, useMe } from '@/lib/queries';
import { useUI } from '@/store/ui';

const BG = '#0f1511';
const close = () => (router.canGoBack() ? router.back() : router.replace('/ticket'));

/** Screen · Ish haqi varaqasi — design-ref/screens.html L146 */
export default function Wage() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { setCat, setHome } = useUI();
  const booking = useBooking(id);
  const cards = useCards();
  const me = useMe();
  const b = booking.data;
  const d = b?.door;

  if (!b || !d) {
    return (
      <View style={{ flex: 1, backgroundColor: BG, paddingTop: ins.top }}>
        <View style={{ paddingTop: 8, paddingHorizontal: 20 }}><IconBtn icon="x" onPress={close} label={t('Yopish')} /></View>
        {booking.isLoading ? (
          <View style={{ paddingHorizontal: 22, paddingTop: 22, gap: 12 }}>
            <Skeleton w="40%" h={10} />
            <Skeleton w="70%" h={30} />
            <Skeleton h={250} r={2} style={{ marginTop: 14 }} />
          </View>
        ) : (
          <Status error={booking.error ?? new Error('Topilmadi')} onRetry={() => booking.refetch()} style={{ marginTop: 60 }} />
        )}
      </View>
    );
  }

  const done = b.status === 'done';
  const cancelled = b.status === 'cancelled';
  const pending = !done && !cancelled;
  const r = b.receipt;
    const cardId = b.payoutCardId ?? me.data?.payoutCardId ?? null;
  const card = (cards.data ?? []).find((c) => c.id === cardId);

  const lines: { k: string; v: string; c: string; note?: string }[] = [
    { k: t('Ish haqi · {n} soat', { n: d.hours }), v: fmt(r.wage), c: C.paperInk },
    { k: t('Usta bonusi'), v: '+' + fmt(r.bonus), c: C.green, note: pending ? t('usta tasdiqlasa') : undefined },
    { k: t('BirKun xizmati · 5%'), v: '−' + fmt(r.fee), c: C.red },
  ];

  const kicker = done ? (d.endStamp || d.dateLabel.toUpperCase()) : cancelled ? t('BEKOR QILINGAN') : `${d.dateLabel.toUpperCase()} · ${d.startTime}`;
  const title = done ? t('Kun yakunlandi') : cancelled ? t('Bron bekor qilindi') : t('Kutilayotgan ish haqi');
  const sub = done ? t('{m} ishingizni tasdiqladi.', { m: d.masterShort }) : cancelled ? t('Bu smena uchun ish haqi hisoblanmaydi.') : t('Smena tugagach, usta ishingizni tasdiqlaydi.');

  // progress of the day: booked → shift → master confirms → paid out
  const steps: [string, boolean][] = [
    [t('Yozildingiz'), !cancelled],
    [t('Smena'), done],
    [t('Tasdiq'), done],
    [t('Kartaga'), done && b.paidOut],
  ];

  const moreJobs = () => { setCat(2); router.navigate('/catalog'); };
  const toPremium = () => { setHome({ homeMode: 'premium', homeIdx: 0 }); router.navigate('/home'); };

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: ins.top, paddingBottom: Math.max(ins.bottom, 16) + 28 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={booking.isRefetching} onRefresh={() => { booking.refetch(); cards.refetch(); }} tintColor={C.amber} colors={[C.amber]} />}
      >
        <View style={{ paddingTop: 8, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <IconBtn icon="x" onPress={close} label={t('Yopish')} />
          <Text style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 1.4, color: '#8fa596' }}>{d.code} · {d.dateLabel}</Text>
        </View>

        <Animated.View entering={FadeInDown.duration(260)} style={{ paddingTop: 18, paddingHorizontal: 26, gap: 8 }}>
          <Text style={{ fontFamily: F.monoBold, fontSize: 10, letterSpacing: 2, color: cancelled ? C.redPale : C.greenSoft }}>{kicker}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 34, lineHeight: 36, color: C.ink }}>{title}</Text>
          <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 21, color: '#a9b8ad' }}>{sub}</Text>
        </Animated.View>

        {/* day progress */}
        {!cancelled && (
          <View style={{ marginTop: 20, marginHorizontal: 22, flexDirection: 'row', alignItems: 'flex-start' }}>
            {steps.map(([s, on], i) => (
              <Fragment key={s}>
                {i > 0 && <View style={{ flex: 1, height: 2, marginTop: 10, marginHorizontal: 4, backgroundColor: on ? C.greenSoft : 'rgba(241,231,216,.12)' }} />}
                <View style={{ alignItems: 'center', gap: 6, width: 66 }}>
                  <View style={{
                    width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: on ? C.green : 'transparent', borderWidth: 1.5, borderColor: on ? C.green : 'rgba(241,231,216,.2)',
                  }}>
                    {on ? <Icon name="check" size={12} color={C.onGreen} /> : <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: 'rgba(241,231,216,.3)' }} />}
                  </View>
                  <Text numberOfLines={1} style={{ fontFamily: F.sansMedium, fontSize: 10, color: on ? C.greenPale : C.dim }}>{s}</Text>
                </View>
              </Fragment>
            ))}
          </View>
        )}

        {/* receipt */}
        <Animated.View entering={FadeInDown.delay(80).duration(320)} style={{
          marginTop: 22, marginHorizontal: 22, paddingTop: 22, paddingHorizontal: 20, paddingBottom: 24, gap: 14,
          boxShadow: '0 16px 30px -12px rgba(0,0,0,.7)', opacity: cancelled ? 0.6 : 1,
        }}>
          <Linear stops={[['#f6eddb', 0], ['#eadbc0', 1]]} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.8, color: C.paperMuted }}>{t('BIRKUN · ISH HAQI VARAQASI')}</Text>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1, color: C.paperMuted }}>№ {b.id.slice(0, 6).toUpperCase()}</Text>
          </View>
          <Text numberOfLines={2} style={{ fontFamily: F.fellItalic, fontSize: 17, lineHeight: 21, color: C.paperInk }}>{d.title}</Text>
          <Dashed thickness={1} color={C.paperLine} />
          {lines.map((l) => (
            <View key={l.k} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
              <View style={{ flexShrink: 1 }}>
                <Text style={{ fontFamily: F.sans, fontSize: 15, color: C.paperInk }}>{l.k}</Text>
                {!!l.note && <Text style={{ fontFamily: F.mono, fontSize: 10, color: C.paperMuted }}>{l.note}</Text>}
              </View>
              <Text style={{ fontFamily: F.monoBold, fontSize: 15, color: l.c }}>{l.v}</Text>
            </View>
          ))}
          <Dashed thickness={1.5} color={C.paperLine} />
          <View style={{ gap: 4, paddingRight: 96 }}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.44, color: C.paperMuted }}>
              {done ? t('JAMI · KARTAGA') : t('JAMI · KUTILMOQDA')}{card ? ` •••• ${card.last4}` : ''}
            </Text>
            <Text style={{ fontFamily: F.block, fontSize: 34, lineHeight: 36, color: cancelled ? C.paperMuted : C.green, textDecorationLine: cancelled ? 'line-through' : 'none' }}>
              {fmt(r.total)} soʻm
            </Text>
          </View>

          {/* stamp */}
          {done && (
            <Animated.View entering={ZoomIn.delay(200).duration(320)} pointerEvents="none" style={{
              position: 'absolute', right: 12, bottom: 14, width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: C.green,
              alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-14deg' }], opacity: 0.85,
            }}>
              <View style={{ position: 'absolute', left: 4, top: 4, right: 4, bottom: 4, borderRadius: 40, borderWidth: 1.5, borderColor: C.green }} />
              <Text style={{ fontFamily: F.block, fontSize: 17, lineHeight: 18, letterSpacing: 1.36, color: C.green, textAlign: 'center' }}>{t('TOʻLANDI')}</Text>
              {!!d.endRoman && <Text style={{ fontFamily: F.monoBold, fontSize: 8, letterSpacing: 0.96, color: C.green }}>{d.endRoman}</Text>}
            </Animated.View>
          )}
          {pending && (
            <View pointerEvents="none" style={{
              position: 'absolute', right: 14, bottom: 18, width: 82, height: 82, borderRadius: 41, borderWidth: 2, borderStyle: 'dashed', borderColor: C.paperLine,
              alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-10deg' }],
            }}>
              <Icon name="hourglass" size={16} color={C.paperMuted} />
              <Text style={{ marginTop: 4, fontFamily: F.monoBold, fontSize: 8, letterSpacing: 0.8, color: C.paperMuted, textAlign: 'center' }}>{t('KUTILMOQDA')}</Text>
            </View>
          )}
          {cancelled && (
            <View pointerEvents="none" style={{
              position: 'absolute', right: 14, bottom: 26, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 2, borderColor: C.redSoft, transform: [{ rotate: '-10deg' }],
            }}>
              <Text style={{ fontFamily: F.block, fontSize: 15, letterSpacing: 1.6, color: C.redSoft }}>{t('BEKOR')}</Text>
            </View>
          )}
        </Animated.View>

        {/* payout card */}
        {!cancelled && (
          <Card style={{ marginTop: 18, marginHorizontal: 22 }} pad={14} accent={done ? 'green' : undefined} onPress={() => router.push('/cards')}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: card ? 'rgba(108,192,147,.12)' : 'rgba(224,122,110,.12)' }}>
                <Icon name={done && card ? 'check' : 'credit-card'} size={18} color={card ? C.greenSoft : C.redPale} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontFamily: F.sansMedium, fontSize: 14, color: C.ink }}>
                  {card ? `${card.brand} •••• ${card.last4}` : t('Toʻlov kartasi tanlanmagan')}
                </Text>
                <Text style={{ fontFamily: F.sans, fontSize: 12, lineHeight: 17, color: C.muted }}>
                  {done ? (card ? t('Pul kartaga oʻtkazildi') : t('Pul kotibiyatda saqlanmoqda — kartani qoʻshing')) : card ? t('Kun oxirida shu kartaga tushadi') : t('Ish haqi tushishi uchun kartani qoʻshing')}
                </Text>
              </View>
              <Icon name="chevron-right" size={16} color={C.dim} />
            </View>
          </Card>
        )}

        {/* master quote */}
        {done && !!d.quote && (
          <View style={{ marginTop: 28, marginHorizontal: 28, gap: 6 }}>
            <Text style={{ fontFamily: F.fellItalic, fontSize: 20, lineHeight: 27, color: C.ink }}>{d.quote}</Text>
            <Text style={{ fontFamily: F.mono, fontSize: 11, color: '#8fa596' }}>{t('— {s}, USTA', { s: d.sign || d.masterShort })}</Text>
          </View>
        )}

        {/* actions */}
        <View style={{ marginTop: 30, marginHorizontal: 22, gap: 14 }}>
          <Btn kind="green" label={t('YANA ISH KUNI')} iconRight="arrow-right" onPress={moreJobs} />
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 22 }}>
            <Press onPress={toPremium} hitSlop={8}>
              <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.amber }}>{t('Premium eshiklarni koʻrish')}</Text>
            </Press>
            {!cancelled && (
              <Press onPress={() => router.push(`/dnew?orderId=${b.id}&kind=booking`)} hitSlop={8}>
                <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.muted }}>{t('Muammo bormi?')}</Text>
              </Press>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
