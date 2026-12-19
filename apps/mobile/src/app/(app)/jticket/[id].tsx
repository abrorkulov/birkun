import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Card, IconBtn, Press, Skeleton } from '@/components/kit';
import { Stamp } from '@/components/Paper';
import { untilLabel } from '@/components/social/bits';
import { Dashed, PseudoQR, TicketStock } from '@/components/Ticket';
import { Btn, Status } from '@/components/ui';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { addToCalendar, openMaps, shareText } from '@/lib/actions';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, useBooking, useTicket } from '@/lib/queries';
import { useUI } from '@/store/ui';

const BG = '#0c100d';
const NOTCH_BG = '#101f16';
const GREY = '#8a8070';
const SOFT = '#a9b8ad';

const close = () => (router.canGoBack() ? router.back() : router.replace('/ticket'));
const seedOf = (s: string) => [...s].reduce((a, ch) => a + ch.charCodeAt(0), 0);

function Background() {
  return (<>
    <View style={[StyleSheet.absoluteFill, { backgroundColor: BG }]} />
    <Radial cx={0.5} cy={0.22} rx={1} ry={0.5} stops={[['#163222', 0], [BG, 0.75], [BG, 1]]} />
  </>);
}

/** Screen · Ish kuni chiptasi — design-ref/screens.html L132 */
export default function JobTicket() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const say = useUI((s) => s.say);
  const confirm = useUI((s) => s.confirm);
  const qc = useQueryClient();
  const ticket = useTicket(id);
  const tk = ticket.data;
  const d = tk?.door;
  const booking = useBooking(tk?.bookingId ?? '');

  const cancel = useMutation({
    mutationFn: () => api.bookings.cancel(tk!.bookingId!),
    onSuccess: () => {
      [K.ticket(id), K.tickets, K.orders, K.booking(tk?.bookingId ?? ''), ['doors'], K.door(tk?.doorId ?? ''), K.notifications, K.me]
        .forEach((k) => qc.invalidateQueries({ queryKey: k }));
      say(t('Bron bekor qilindi'));
    },
    onError: (e) => say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi')),
  });

  if (!tk || !d) {
    return (
      <View style={{ flex: 1, paddingTop: ins.top }}>
        <Background />
        <View style={{ paddingTop: 8, paddingHorizontal: 20 }}>
          <IconBtn icon="x" onPress={close} label={t('Yopish')} />
        </View>
        {ticket.isLoading ? (
          <View style={{ paddingHorizontal: 22, paddingTop: 26, gap: 12 }}>
            <Skeleton w="35%" h={10} />
            <Skeleton w="75%" h={30} />
            <Skeleton h={360} r={10} style={{ marginTop: 14 }} />
          </View>
        ) : (
          <Status error={ticket.error ?? new Error('Chipta topilmadi')} onRetry={() => ticket.refetch()} style={{ marginTop: 60 }} />
        )}
      </View>
    );
  }

  const status = tk.status;
  const cancelled = status === 'cancelled';
  const used = status === 'used';
  const active = status === 'active';
  const until = active ? untilLabel(t, tk.dateLabel || d.dateLabel, tk.time || d.startTime) : null;
  const total = booking.data?.receipt.total;

  const fields: [string, string][] = [
    [t('SANA'), d.dateFull], [t('YIGʻILISH'), tk.time || d.startTime], [t('JOY'), d.place],
    [t('USTA'), d.masterShort], [t('KIYIM'), d.dress], [t('SMENA'), `${d.startTime} — ${d.endTime}`],
  ];

  const toWage = () => { if (tk.bookingId) router.push(`/wage/${tk.bookingId}`); };
  const share = () => shareText(
    t('BirKun · Ish kuni: {title}\n{date} · {time}\n{place}\nChipta № {serial}', {
      title: d.title, date: d.dateFull, time: tk.time || d.startTime, place: d.place, serial: tk.serial,
    }),
    t('Chipta matni nusxalandi'), d.title,
  );
  const toCalendar = () => {
    const ok = addToCalendar({
      title: `BirKun · ${d.title}`, dateLabel: tk.dateLabel || d.dateLabel, start: d.startTime, end: d.endTime, place: d.place,
      details: t('Chipta № {serial} · {master}', { serial: tk.serial, master: d.master }),
    });
    if (!ok) say(t('Sanani aniqlab boʻlmadi'));
  };
  const askCancel = () => confirm({
    title: t('Bronni bekor qilasizmi?'),
    body: t('{title}, {date}. Oʻrningiz boshqa odamga oʻtadi, bu smena uchun ish haqi hisoblanmaydi.', { title: d.title, date: d.dateFull }),
    ok: t('BEKOR QILISH'),
    cancel: t('QOLDIRISH'),
    danger: true,
    onOk: () => cancel.mutate(),
  });

  const kicker = cancelled ? t('BEKOR QILINGAN') : used ? t('SMENA YAKUNLANDI') : t('OʻRIN SIZNIKI');
  const title = cancelled ? t('Bron bekor qilindi') : used ? t('Ish kuni yakunlandi') : t('Ishga yozildingiz');
  const sub = cancelled
    ? t('Oʻrin boshqalarga ochildi. Joy qolgan boʻlsa, qaytadan yozilishingiz mumkin.')
    : used ? t('Usta ishingizni tasdiqladi — ish haqi varaqasini koʻring.')
      : t('Oddiy eshikda javob kutilmaydi — chipta darhol beriladi.');

  return (
    <View style={{ flex: 1 }}>
      <Background />
      <ScrollView
        contentContainerStyle={{ paddingTop: ins.top, paddingBottom: Math.max(ins.bottom, 16) + 28 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={ticket.isRefetching} onRefresh={() => { ticket.refetch(); booking.refetch(); }} tintColor={C.amber} colors={[C.amber]} />}
      >
        {/* top bar */}
        <View style={{ paddingTop: 8, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <IconBtn icon="x" onPress={close} label={t('Yopish')} />
          <Text style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 1.54, color: '#8fa596' }}>{t('ISH KUNI')} № {tk.serial}</Text>
          <IconBtn icon="share" onPress={share} label={t('Ulashish')} />
        </View>

        {/* heading */}
        <Animated.View entering={FadeInDown.duration(260)} style={{ paddingTop: 22, paddingHorizontal: 26, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: cancelled ? C.redPale : C.greenSoft }}>{kicker}</Text>
            {!!until && (
              <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 4, backgroundColor: 'rgba(108,192,147,.14)' }}>
                <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 0.9, color: C.greenPale }}>{until.toUpperCase()}</Text>
              </View>
            )}
          </View>
          <Text style={{ fontFamily: F.serif, fontSize: 34, lineHeight: 36, color: C.ink }}>{title}</Text>
          <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 21, color: SOFT }}>{sub}</Text>
        </Animated.View>

        {/* ticket */}
        <Animated.View entering={FadeInDown.delay(80).duration(320)} style={{ marginTop: 22, marginHorizontal: 22 }}>
          <Press onPress={toWage} scale={0.985} accessibilityLabel={t('Ish haqi varaqasi')}>
            <TicketStock radius={10} style={{ boxShadow: '0 30px 40px -20px rgba(0,0,0,.8)', opacity: cancelled ? 0.55 : 1 }}>
              <View style={{ paddingTop: 16, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>{t('BIRKUN · ISH KUNI')}</Text>
                <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>№ {tk.serial}</Text>
              </View>

              <View style={{ paddingTop: 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View>
                  <Text style={{ fontFamily: F.block, fontSize: 48, lineHeight: 48, color: C.ticketInk }}>{t('SIZ')}</Text>
                  <Text style={{ fontFamily: F.mono, fontSize: 10, color: GREY }}>{t('bugungi kasb')}</Text>
                </View>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingBottom: 12 }}>
                  <Dashed thickness={1} color={GREY} style={{ flex: 1 }} />
                  <Icon name={d.icon} size={16} color={C.ticketInk} />
                </View>
                <View style={{ alignItems: 'flex-end', flexShrink: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: F.block, fontSize: d.code.length > 4 ? 38 : 48, lineHeight: 48, color: cancelled ? GREY : C.green }}>{d.code}</Text>
                  <Text style={{ fontFamily: F.mono, fontSize: 10, color: GREY }}>{d.codeSub}</Text>
                </View>
              </View>

              <View style={{ marginTop: 18, marginHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, columnGap: 16 }}>
                {fields.map(([k, v]) => (
                  <View key={k} style={{ width: '45%', flexGrow: 1, gap: 4 }}>
                    <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>{k}</Text>
                    <Text style={{ fontFamily: F.sansBold, fontSize: 14, lineHeight: 17.5, color: C.ticketInk }}>{v}</Text>
                  </View>
                ))}
              </View>

              {/* tear line with punched notches */}
              <View style={{ marginTop: 20 }}>
                <Dashed color="#d6ccb8" />
                <View style={{ position: 'absolute', left: -11, top: -12, width: 22, height: 22, borderRadius: 11, backgroundColor: NOTCH_BG }} />
                <View style={{ position: 'absolute', right: -11, top: -12, width: 22, height: 22, borderRadius: 11, backgroundColor: NOTCH_BG }} />
              </View>

              <View style={{ paddingTop: 16, paddingHorizontal: 20, paddingBottom: 18, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
                <View style={{ flexShrink: 1, gap: 4 }}>
                  <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>
                    {used ? t('KARTAGA TUSHDI') : t('SIZGA TOʻLANADI')}
                  </Text>
                  <Text style={{ fontFamily: F.block, fontSize: 32, lineHeight: 34, color: cancelled ? GREY : C.green, textDecorationLine: cancelled ? 'line-through' : 'none' }}>
                    +{fmt(used && total ? total : d.amount)} soʻm
                  </Text>
                  <Text style={{ fontFamily: F.sans, fontSize: 11, lineHeight: 15.4, color: '#5f584d' }}>
                    {used ? t('bonus bilan, xizmat haqi ayirilgan') : t('kun oxirida, kartangizga')}
                  </Text>
                </View>
                <View style={{ padding: 4, borderWidth: 1, borderColor: '#d6ccb8', opacity: active ? 1 : 0.35 }}>
                  <PseudoQR size={64} seed={seedOf(tk.serial)} />
                </View>
              </View>

              {!active && (
                <Animated.View entering={ZoomIn.duration(280)} pointerEvents="none" style={{ position: 'absolute', right: 14, bottom: 40 }}>
                  <Stamp text={cancelled ? t('BEKOR QILINDI') : t('ISHLATILGAN')} color={cancelled ? C.redSoft : C.green} rotate={-10} size={22} style={{ backgroundColor: 'rgba(251,247,238,.85)' }} />
                </Animated.View>
              )}
            </TicketStock>
          </Press>
        </Animated.View>

        {/* actions */}
        {active && (
          <Animated.View entering={FadeIn.delay(120).duration(260)} style={{ marginTop: 18, marginHorizontal: 22, flexDirection: 'row', gap: 10 }}>
            <Press onPress={toCalendar} style={{ flex: 1 }}>
              <View style={{ height: 52, borderRadius: R.xs, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: C.greenRing }}>
                <Icon name="calendar-plus" size={16} color={C.greenPale} />
                <Text style={{ fontFamily: F.sansBold, fontSize: 12, color: C.ink }}>{t('Kalendarga')}</Text>
              </View>
            </Press>
            <Press onPress={() => openMaps(d.place)} style={{ flex: 1 }}>
              <View style={{ height: 52, borderRadius: R.xs, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.cream }}>
                <Icon name="map-pin" size={16} color={C.ticketInk} />
                <Text style={{ fontFamily: F.sansBold, fontSize: 12, color: C.ticketInk }}>{t('Yoʻnalish')}</Text>
              </View>
            </Press>
          </Animated.View>
        )}

        {/* wage receipt link */}
        {!!tk.bookingId && (
          <Card onPress={toWage} accent={used ? 'green' : undefined} style={{ marginTop: 14, marginHorizontal: 22 }} pad={14}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(108,192,147,.12)' }}>
                <Icon name="banknote" size={18} color={C.greenSoft} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontFamily: F.sansMedium, fontSize: 14, color: C.ink }}>{t('Ish haqi varaqasi')}</Text>
                <Text style={{ fontFamily: F.sans, fontSize: 12, color: C.muted }}>
                  {cancelled ? t('Bu smena uchun ish haqi hisoblanmaydi.') : used ? t('Toʻlandi · bonus va xizmat haqi bilan') : t('Ish haqi, usta bonusi va 5% xizmat haqi')}
                </Text>
              </View>
              {!cancelled && total !== undefined && (
                <Text style={{ fontFamily: F.monoBold, fontSize: 13, color: C.greenSoft }}>+{fmt(total)}</Text>
              )}
              <Icon name="chevron-right" size={16} color={C.dim} />
            </View>
          </Card>
        )}

        {active && (
          <View style={{ marginTop: 14, marginHorizontal: 24, flexDirection: 'row', gap: 8 }}>
            <View style={{ marginTop: 2 }}><Icon name="info" size={13} color={C.greenSoft} /></View>
            <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, lineHeight: 18, color: SOFT }}>
              {t('Darvozada chiptadagi kodni koʻrsating. Kechikmang — smena {time} da boshlanadi.', { time: tk.time || d.startTime })}
            </Text>
          </View>
        )}

        {/* cancel / rebook */}
        {active && !!tk.bookingId && (
          <Press onPress={askCancel} disabled={cancel.isPending} style={{ marginTop: 26, alignSelf: 'center' }} hitSlop={8}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, height: 40, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(224,122,110,.35)' }}>
              <Icon name="x" size={14} color={C.redPale} />
              <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.3, color: C.redPale }}>
                {cancel.isPending ? t('BEKOR QILINMOQDA…') : t('BRONNI BEKOR QILISH')}
              </Text>
            </View>
          </Press>
        )}
        {cancelled && (
          <View style={{ marginTop: 22, marginHorizontal: 22, gap: 12 }}>
            <Btn kind="green" label={t('SMENANI QAYTA KOʻRISH')} iconRight="arrow-right" onPress={() => router.push(`/job/${d.id}`)} />
            <Btn kind="ghost" label={t('BOSHQA ISH KUNLARI')} onPress={() => { useUI.getState().setCat(2); router.navigate('/catalog'); }} height={46} />
          </View>
        )}
        {used && (
          <View style={{ marginTop: 22, marginHorizontal: 22 }}>
            <Btn kind="green" label={t('YANA ISH KUNI')} iconRight="arrow-right" onPress={() => { useUI.getState().setCat(2); router.navigate('/catalog'); }} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}
