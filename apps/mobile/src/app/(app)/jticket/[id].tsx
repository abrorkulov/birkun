import { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Icon, type IconName } from '@/components/Icon';
import { BottomBar, Btn, DayRing, Header, hours, IconBtn, Pill, Skeleton, Status, Tap, Title, FitText } from '@/components/v3';
import { bigWord, hoursText, isLiveDay, phaseOf, shiftWindow, smallWord, split, toCatalog, useNow } from '@/components/v3/work/helpers';
import { Caption, Dash, Fill } from '@/components/v3/work/parts';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { addToCalendar, openMaps, shareText } from '@/lib/actions';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, useBooking, useTicket } from '@/lib/queries';
import { useUI } from '@/store/ui';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/ticket'));

/** Bron — the booked job day: caramel ticket, what to bring, and an inline cancel with its real rule. */
export default function JobTicket() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const say = useUI((s) => s.say);
  const now = useNow(60_000);
  const [asking, setAsking] = useState(false);
  const ticket = useTicket(id);
  const tk = ticket.data;
  const d = tk?.door;
  const booking = useBooking(tk?.bookingId ?? '');

  const cancel = useMutation({
    mutationFn: () => api.bookings.cancel(tk!.bookingId!),
    onSuccess: () => {
      [K.ticket(id), K.tickets, K.orders, K.booking(tk?.bookingId ?? ''), ['doors'], K.door(tk?.doorId ?? ''), K.notifications, K.me]
        .forEach((k) => qc.invalidateQueries({ queryKey: k }));
      setAsking(false);
      say(t('Bron bekor qilindi'));
    },
    onError: (e) => say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi')),
  });

  if (!tk || !d) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <StatusBar style="dark" />
        <Header onBack={goBack} />
        {ticket.isLoading ? (
          <View style={{ paddingHorizontal: 22, paddingTop: 20, gap: 12 }}>
            <Skeleton w="55%" h={34} />
            <Skeleton w="70%" h={14} />
            <Skeleton h={360} r={30} style={{ marginTop: 8 }} />
            <Skeleton h={140} r={24} />
          </View>
        ) : <Status error={ticket.error ?? new Error('Chipta topilmadi')} onRetry={() => ticket.refetch()} style={{ marginTop: 60 }} />}
      </View>
    );
  }

  const cancelled = tk.status === 'cancelled';
  const used = tk.status === 'used';
  const active = tk.status === 'active';
  const start = tk.time || d.startTime;
  const date = tk.dateLabel || d.dateLabel;
  const w = shiftWindow(d, tk, new Date(now));
  const phase = w ? phaseOf(w, now) : 'before';
  const live = active && isLiveDay(d, tk, now);
  const total = booking.data?.receipt.total;
  const toWage = () => { if (tk.bookingId) router.push(`/wage/${tk.bookingId}`); };

  const share = () => shareText(
    t('BirKun · Ish kuni: {title}\n{date} · {time}\n{place}\nChipta № {serial}', { title: d.title, date: d.dateFull, time: start, place: d.place, serial: tk.serial }),
    t('Chipta matni nusxalandi'), d.title,
  );
  const toCalendar = () => {
    const ok = addToCalendar({
      title: `BirKun · ${d.title}`, dateLabel: date, start: d.startTime, end: d.endTime, place: d.place,
      details: t('Chipta № {serial} · {master}', { serial: tk.serial, master: d.master }),
    });
    if (!ok) say(t('Sanani aniqlab boʻlmadi'));
  };

  const head = cancelled ? [t('Keyingi'), t('safar')] : used ? [t('Kun'), t('yakunlandi')] : [t('Joy'), t('sizniki')];
  const sub = cancelled
    ? t('Oʻrin boshqalarga ochildi. Joy qolgan boʻlsa, qaytadan yozilishingiz mumkin.')
    : used ? t('Usta ishingizni tasdiqladi — ish haqi varaqasini koʻring.')
      : t('{m} sizni kutadi', { m: d.master });
  const bring: [IconName, string][] = [['file-text', t('Pasport')], ['shirt', t('Qulay kiyim')], ['qr-code', t('Chipta raqami')]];

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <Header onBack={goBack} right={<IconBtn icon="share" onPress={share} label={t('Ulashish')} />}>
        <Caption top={t('Bron № {n}', { n: tk.serial })} main={cancelled ? t('Bekor qilingan') : used ? t('Yakunlangan') : t('Tasdiqlangan')} />
      </Header>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16, paddingBottom: 130 + ins.bottom, gap: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={ticket.isRefetching} onRefresh={() => { ticket.refetch(); if (tk.bookingId) booking.refetch(); }} tintColor={P.coffee} colors={[P.coffee]} />}
      >
        <View style={{ gap: 6, marginBottom: 4 }}>
          <Title a={head[0]} i={head[1]} size={32} />
          <Text style={{ fontFamily: TF.body, fontSize: 14, lineHeight: 20, color: P.ink2 }}>{sub}</Text>
        </View>

        {/* the ticket */}
        <Animated.View entering={FadeInDown.duration(300)}>
          <Tap onPress={toWage} label={t('Ish haqi varaqasi')} scale={0.985} style={{ borderRadius: 30, boxShadow: cancelled ? undefined : '0 24px 40px -26px rgba(46,33,26,.6)' }}>
            <View style={{ borderRadius: 30, overflow: 'hidden', opacity: cancelled ? 0.5 : 1 }}>
              <Fill color={G.job} />
              <View style={{ padding: 20, paddingBottom: 18, gap: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <Pill label={used ? `${t('ISHLATILGAN')} · ${d.prof}` : `${t('ISH KUNI')} · ${d.prof}`} style={{ flexShrink: 1, backgroundColor: 'rgba(46,33,26,.12)' }} />
                  <Text style={{ fontFamily: TF.display, fontSize: 16, letterSpacing: -0.4, color: P.ink }}>birkun.</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <FitText style={{ fontFamily: TF.display, fontSize: 48, lineHeight: 52, letterSpacing: -2.2, color: P.ink }}>{bigWord(d)}</FitText>
                    <Text numberOfLines={2} style={{ fontFamily: TF.displayMed, fontSize: 17, lineHeight: 23, color: P.walnut }}>{smallWord(d)}</Text>
                  </View>
                  <DayRing size={78} stroke={6} from={hours(d.startTime)} to={hours(d.startTime) + d.hours} color={P.ink} track="rgba(46,33,26,.13)">
                    <Text style={{ fontFamily: TF.display, fontSize: 15, letterSpacing: -0.4, color: P.ink }}>{t('{n} soat', { n: hoursText(d.hours) })}</Text>
                    <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 9, color: P.ink }}>{d.startTime.slice(0, 2)}–{d.endTime.slice(0, 2)}</Text>
                  </DayRing>
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {[[t('Sana'), date], [t('Boshlanish'), start], [t('Tugash'), d.endTime]].map(([k, v], i) => (
                    <View key={k} style={{ flex: i === 0 ? 1.25 : 1, gap: 3 }}>
                      <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 11, color: P.walnut }}>{k}</Text>
                      <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: TF.displaySemi, fontSize: 18, letterSpacing: -0.4, color: P.ink }}>{v}</Text>
                    </View>
                  ))}
                </View>
              </View>
              <View style={{ height: 24, justifyContent: 'center' }}>
                <Dash color="rgba(46,33,26,.3)" style={{ marginHorizontal: 20 }} />
                {[{ left: -12 }, { right: -12 }].map((s, i) => (
                  <View key={i} style={{ position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: P.bone, ...s }} />
                ))}
              </View>
              <View style={{ paddingHorizontal: 12, paddingBottom: 12, paddingTop: 8, gap: 14 }}>
                <View style={{ paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="map-pin" size={18} color={P.latte} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, lineHeight: 18, color: P.ink }}>{d.place}</Text>
                    <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.walnut }}>{t('Smena {time} da boshlanadi', { time: start })}</Text>
                  </View>
                </View>
                <View style={{ borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: 'rgba(255,255,255,.35)', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.walnut }}>
                    {used ? t('Toʻlandi · bonus va xizmat haqi bilan') : t('Maosh · smenadan soʻng')}
                  </Text>
                  <Text style={{ fontFamily: TF.display, fontSize: 18, letterSpacing: -0.5, color: P.ink, textDecorationLine: cancelled ? 'line-through' : 'none' }}>
                    +{fmt(used && total !== undefined ? total : d.amount)} <Text style={{ fontSize: 13 }}>{t('soʻm')}</Text>
                  </Text>
                </View>
              </View>
            </View>
            {cancelled && (
              <Animated.View entering={ZoomIn.duration(280)} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 150, alignItems: 'center' }}>
                <View style={{ transform: [{ rotate: '-10deg' }], borderWidth: 2.5, borderColor: P.danger, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 7, backgroundColor: 'rgba(247,242,234,.88)' }}>
                  <Text style={{ fontFamily: TF.display, fontSize: 20, letterSpacing: 0.2, color: P.danger }}>{t('BEKOR QILINDI')}</Text>
                </View>
              </Animated.View>
            )}
          </Tap>
        </Animated.View>

        {asking && active ? (
          <CancelCard w={w} now={now} date={date} start={start} />
        ) : active ? (<>
          {live && (
            <Tap onPress={() => router.push(`/shift/${tk.id}`)} label={t('Jonli smena')} style={{ borderRadius: 24, overflow: 'hidden', padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Fill color={G.premium} />
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: P.latte, alignItems: 'center', justifyContent: 'center' }}><Icon name="timer" size={18} color={P.ink} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.onDark }}>{phase === 'live' ? t('Smena boshlandi — jonli rejim') : t('Bugun smena — jonli rejim')}</Text>
                <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.onDark2 }}>{t('Taymer, vazifalar va maosh hisoblagichi')}</Text>
              </View>
              <Icon name="chevron-right" size={16} color={P.onDark2} />
            </Tap>
          )}
          <View style={{ borderRadius: 24, backgroundColor: P.white, padding: 16, gap: 12, boxShadow: `0 1px 0 ${P.hairline}` }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <Text style={{ fontFamily: TF.displaySemi, fontSize: 15, color: P.ink }}>{t('Oʻzingiz bilan oling')}</Text>
              <Text numberOfLines={2} style={{ flexShrink: 1, textAlign: 'right', fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.meta }}>{d.dress.charAt(0).toLowerCase() + d.dress.slice(1)}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {bring.map(([ic, l]) => (
                <View key={l} style={{ flex: 1, minHeight: 78, borderRadius: 18, backgroundColor: P.bone, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6, gap: 8 }}>
                  <Icon name={ic} size={20} color={P.coffee} />
                  <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, lineHeight: 15, color: P.ink, textAlign: 'center' }}>{l}</Text>
                </View>
              ))}
            </View>
            <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.ink2 }}>
              {t('Darvozada chiptadagi kodni koʻrsating. Kechikmang — smena {time} da boshlanadi.', { time: start })}
            </Text>
          </View>
        </>) : cancelled ? (
          <View style={{ borderRadius: 24, backgroundColor: P.linen, padding: 16, flexDirection: 'row', gap: 12 }}>
            <Icon name="check" size={18} color={P.coffee} />
            <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 13, lineHeight: 19, color: P.ink2 }}>{t('Jarima yoʻq. Bu smena uchun ish haqi hisoblanmaydi.')}</Text>
          </View>
        ) : null}

        {!asking && (
          <View style={{ borderRadius: 24, backgroundColor: P.white, paddingHorizontal: 16, boxShadow: `0 1px 0 ${P.hairline}` }}>
            {active && <LinkRow icon="calendar-plus" title={t('Kalendarga qoʻshish')} onPress={toCalendar} />}
            {!!tk.bookingId && (
              <LinkRow
                icon="banknote" title={t('Ish haqi varaqasi')} line={active} onPress={toWage}
                value={!cancelled && total !== undefined ? `+${fmt(total)}` : undefined}
              />
            )}
            {used && <LinkRow icon="image" title={t('Kun xotirasi')} line onPress={() => router.push(`/recap/${tk.id}`)} />}
            {cancelled && <LinkRow icon="rotate-ccw" title={t('Smenani qayta koʻrish')} line onPress={() => router.push(`/job/${d.id}`)} />}
          </View>
        )}
      </ScrollView>

      <BottomBar>
        {asking && active ? (
          <Animated.View key="ask" entering={FadeIn.duration(160)} style={{ flexDirection: 'row', gap: 10 }}>
            <Btn kind="outline" label={t('Qoldirish')} onPress={() => setAsking(false)} style={{ flex: 1, paddingHorizontal: 10 }} />
            <Btn label={t('Ha, bekor qilish')} loading={cancel.isPending} onPress={() => cancel.mutate()} style={{ flex: 1.35, paddingHorizontal: 10 }} />
          </Animated.View>
        ) : active ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {!!tk.bookingId && <Btn kind="outline" label={t('Bekor qilish')} onPress={() => setAsking(true)} style={{ flex: 1, paddingHorizontal: 10 }} />}
            <Btn label={t('Yoʻnalish')} icon="navigation" onPress={() => openMaps(d.place, d.city)} style={{ flex: 1.27, paddingHorizontal: 10 }} />
          </View>
        ) : (
          <Btn label={cancelled ? t('Boshqa smenalar') : t('Yana bir ish kuni')} onPress={() => toCatalog(2)} />
        )}
      </BottomBar>
    </View>
  );
}

/** Inline "are you sure". The API takes no fee and no penalty; the only cost is this shift's pay. */
function CancelCard({ w, now, date, start }: { w: { start: Date; end: Date } | null; now: number; date: string; start: string }) {
  const t = useT();
  const before = !!w && phaseOf(w, now) === 'before';
  const left = w ? split(+w.start - now) : null;
  const k = before && w ? Math.max(0.45, Math.min(0.78, (+w.start - now) / (+w.end - now))) : 0;
  const time = left ? [left.d ? t('{n} kun', { n: left.d }) : '', left.h ? t('{n} soat', { n: left.h }) : '', !left.d && left.m ? t('{n} daqiqa', { n: left.m }) : ''].filter(Boolean).join(' ') : '';
  return (
    <Animated.View entering={FadeInDown.duration(220)} style={{ borderRadius: 24, backgroundColor: P.white, padding: 18, gap: 12, boxShadow: '0 20px 34px -26px rgba(46,33,26,.6)' }}>
      <Text style={{ fontFamily: TF.display, fontSize: 20, letterSpacing: -0.6, color: P.ink }}>{t('Bronni bekor qilasizmi?')}</Text>
      {before && (
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', gap: 3 }}>
            <View style={{ flex: k, height: 8, borderRadius: 4, backgroundColor: P.ink }} />
            <View style={{ flex: 1 - k, height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: P.linen, flexDirection: 'row', gap: 5 }}>
              {Array.from({ length: 24 }, (_, i) => <View key={i} style={{ width: 4, height: 16, marginTop: -4, backgroundColor: P.caramelB, transform: [{ rotate: '35deg' }] }} />)}
            </View>
          </View>
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: k, flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{t('hozir')}</Text>
              <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.ink }}>{date.replace(/^[^,]*,\s*/, '')} {start}</Text>
            </View>
            <Text numberOfLines={1} style={{ flex: 1 - k, textAlign: 'right', fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{t('smena')}</Text>
          </View>
        </View>
      )}
      <View style={{ gap: 3 }}>
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, lineHeight: 19, color: P.ink }}>
          {before ? t('Bepul bekor qilish — smenagacha {time}.', { time }) : t('Smena vaqti allaqachon boshlangan.')}
        </Text>
        <Text style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 19, color: P.ink2 }}>{t('Oʻrningiz boshqa odamga oʻtadi, bu smena uchun ish haqi hisoblanmaydi.')}</Text>
      </View>
    </Animated.View>
  );
}

function LinkRow({ icon, title, value, line, onPress }: { icon: IconName; title: string; value?: string; line?: boolean; onPress: () => void }) {
  return (
    <Tap onPress={onPress} label={title} scale={0.99} style={{ minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: line ? 1 : 0, borderTopColor: P.lineSoft }}>
      <Icon name={icon} size={18} color={P.coffee} />
      <Text style={{ flex: 1, fontFamily: TF.bodyMed, fontSize: 14, color: P.ink }}>{title}</Text>
      {!!value && <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 13, color: P.ink }}>{value}</Text>}
      <Icon name="chevron-right" size={16} color={P.faint} />
    </Tap>
  );
}
