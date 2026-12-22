import { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Icon, type IconName } from '@/components/Icon';
import { untilLabel } from '@/components/social/bits';
import { BottomBar, Btn, DayRing, Header, hours, IconBtn, Pill, Skeleton, Status, Tap, FitText } from '@/components/v3';
import { bigWord, hoursText, shiftWindow, smallWord, toCatalog, useNow } from '@/components/v3/work/helpers';
import { Fill, PlanTrack } from '@/components/v3/work/parts';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { openMaps, shareText } from '@/lib/actions';
import { api } from '@/lib/api';
import { fmt, initials } from '@/lib/format';
import { K, useDoor, useSaveToggle, useTickets } from '@/lib/queries';
import { useUI } from '@/store/ui';

// same numbers the API puts on the receipt (commerce.ts: JOB_BONUS, SERVICE_FEE)
const BONUS = 40_000;
const payout = (wage: number) => wage + BONUS - Math.round((wage + BONUS) * 0.05);
const goBack = () => (router.canGoBack() ? router.back() : router.replace('/catalog'));

/** Ish kuni — one paid working day: what it is, what it pays, seats left, the day on a 24h line, and booking. */
export default function JobDay() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const say = useUI((s) => s.say);
  const confirm = useUI((s) => s.confirm);
  const now = useNow();
  const door = useDoor(id);
  const tickets = useTickets();
  const [saved, toggleSave] = useSaveToggle(id);
  const [err, setErr] = useState('');
  const d = door.data;
  const mine = tickets.data?.find((x) => x.doorId === id && x.kind === 'job' && x.status !== 'cancelled');

  const book = useMutation({
    mutationFn: () => api.bookings.book(id),
    onSuccess: (r) => {
      [K.tickets, K.orders, K.door(id), ['doors'], K.notifications, K.me].forEach((k) => qc.invalidateQueries({ queryKey: k }));
      say(t('Oʻrin band qilindi — chipta tayyor'));
      router.replace(`/jticket/${r.ticket.id}`);
    },
    onError: (e) => {
      const m = t(e instanceof Error ? e.message : 'Xatolik yuz berdi');
      setErr(m); say(m);
      qc.invalidateQueries({ queryKey: K.door(id) });
      qc.invalidateQueries({ queryKey: K.tickets });
    },
  });

  if (!d) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <StatusBar style="dark" />
        <Header onBack={goBack} />
        {door.isLoading ? (
          <View style={{ paddingHorizontal: 22, paddingTop: 16, gap: 12 }}>
            <Skeleton h={300} r={34} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Skeleton h={134} r={24} style={{ flex: 1 }} />
              <Skeleton h={134} r={24} style={{ flex: 1 }} />
            </View>
            <Skeleton h={150} r={24} />
          </View>
        ) : <Status error={door.error ?? new Error('Eshik topilmadi')} onRetry={() => door.refetch()} style={{ marginTop: 60 }} />}
      </View>
    );
  }
  if (d.type === 'premium') return <Redirect href={`/exp/${id}`} />;

  const until = untilLabel(t, d.dateLabel, d.startTime);
  const full = d.free <= 0;
  const win = shiftWindow(d);
  // the API refuses a booking once the shift has begun, so say so instead of offering a dead button
  const started = !!win && now >= win.start.getTime();
  const closed = !d.active || started;
  const taken = Math.max(0, d.total - d.free);
  const ask = () => confirm({
    title: t('Smenaga yozilasizmi?'),
    body: t('{date}, {time} · {place}. Kela olmasangiz, chiptadan bronni bekor qiling — oʻrin boshqaga oʻtadi.', { date: d.dateFull, time: d.startTime, place: d.place }),
    ok: t('Yozilish'), cancel: t('Yopish'),
    onOk: () => { setErr(''); book.mutate(); },
  });
  const share = () => shareText(
    t('BirKun · Ish kuni: {title}\n{date} · {time}\n{place}\n+{pay} soʻm', { title: d.title, date: d.dateFull, time: d.startTime, place: d.place, pay: fmt(d.amount) }),
    t('Havola nusxalandi'), d.title,
  );
  const facts: { icon: IconName; k: string; v: string; onPress?: () => void }[] = [
    { icon: 'calendar', k: t('Sana'), v: `${d.dateFull} · ${d.startTime}–${d.endTime}` },
    { icon: 'map-pin', k: t('Joy · xaritada ochish'), v: d.place, onPress: () => openMaps(d.place, d.city) },
    { icon: 'shirt', k: t('Kiyim'), v: d.dress },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <Header onBack={goBack} right={<>
        {!!until && <Pill label={until} tone="ink" style={{ paddingHorizontal: 12, paddingVertical: 8, alignSelf: 'center' }} />}
        <IconBtn icon="share" onPress={share} label={t('Ulashish')} />
        <IconBtn icon="bookmark" tone={saved ? 'dark' : 'light'} onPress={toggleSave} label={saved ? t('Saqlangandan olish') : t('Saqlash')} />
      </>} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16, paddingBottom: 130 + ins.bottom, gap: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={door.isRefetching} onRefresh={() => { door.refetch(); tickets.refetch(); }} tintColor={P.coffee} colors={[P.coffee]} />}
      >
        {/* hero */}
        <Animated.View entering={FadeInDown.duration(280)} style={{ height: 300, borderRadius: 34, overflow: 'hidden' }}>
          <Fill colors={G.job} />
          <View style={{ position: 'absolute', left: -50, bottom: -70, width: 270, height: 270, borderRadius: 135, overflow: 'hidden', opacity: 0.7 }}>
            <Fill colors={['#F7E7D2', P.caramelB]} />
          </View>
          <View style={{ position: 'absolute', left: 22, top: 22, right: 124 }}>
            <Pill label={`${t('ISH KUNI')} · ${d.prof}`} style={{ backgroundColor: 'rgba(46,33,26,.12)', alignSelf: 'flex-start', flexShrink: 1 }} />
          </View>
          <View style={{ position: 'absolute', right: 22, top: 20 }}>
            <DayRing size={96} stroke={8} from={hours(d.startTime)} to={hours(d.startTime) + d.hours} color={P.ink} track="rgba(46,33,26,.13)">
              <Text style={{ fontFamily: TF.display, fontSize: 19, letterSpacing: -0.5, color: P.ink }}>{t('{n} soat', { n: hoursText(d.hours) })}</Text>
              <Text style={{ fontFamily: TF.mono, fontSize: 10, color: P.ink }}>{d.startTime}–{d.endTime}</Text>
            </DayRing>
          </View>
          <View style={{ position: 'absolute', left: 22, right: 22, bottom: 20 }}>
            <FitText accessibilityRole="header" style={{ fontFamily: TF.display, fontSize: 60, lineHeight: 64, letterSpacing: -2.8, color: P.ink }}>{bigWord(d)}</FitText>
            <Text numberOfLines={2} style={{ fontFamily: TF.accent, fontSize: 24, lineHeight: 27, color: P.walnut }}>{smallWord(d)}</Text>
            <Text numberOfLines={1} style={{ marginTop: 8, fontFamily: TF.body, fontSize: 13, color: P.walnut }}>{d.dateLabel} · {d.place}</Text>
          </View>
        </Animated.View>

        {/* pay + seats */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1, borderRadius: 24, backgroundColor: P.ink, padding: 16, gap: 6 }}>
            <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.onDark2 }}>{t('Kechqurun kartangizda')}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: TF.display, fontSize: 28, lineHeight: 32, letterSpacing: -1, color: P.onDark }}>{fmt(payout(d.amount))}</Text>
            <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 18, color: P.onDark2 }}>{t('{w} + {b} bonus − 5%', { w: fmt(d.amount), b: fmt(BONUS) })}</Text>
          </View>
          <View style={{ flex: 1, borderRadius: 24, backgroundColor: P.white, padding: 16, gap: 6, boxShadow: `0 1px 0 ${P.hairline}` }}>
            <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.ink2 }}>{t('Boʻsh oʻrin')}</Text>
            <Text style={{ fontFamily: TF.display, fontSize: 28, lineHeight: 32, letterSpacing: -1, color: full ? P.danger : P.ink }}>
              {d.free}<Text style={{ fontFamily: TF.displaySemi, fontSize: 16, letterSpacing: 0, color: P.meta }}> / {d.total}</Text>
            </Text>
            <View accessibilityLabel={t('{n} ta oʻrin band', { n: taken })} style={{ flexDirection: 'row', gap: 4, marginTop: 6 }}>
              {Array.from({ length: d.total }, (_, i) => <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i < taken ? P.ink : P.line }} />)}
            </View>
          </View>
        </View>

        <PlanTrack d={d} />

        {/* where, when, what to wear */}
        <View style={{ borderRadius: 24, backgroundColor: P.white, paddingHorizontal: 16, boxShadow: `0 1px 0 ${P.hairline}` }}>
          {facts.map((f, i) => {
            const row = (
              <View style={{ paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: P.lineSoft }}>
                <Icon name={f.icon} size={18} color={P.coffee} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{f.k}</Text>
                  <Text style={{ fontFamily: TF.bodyMed, fontSize: 14, lineHeight: 19, color: P.ink }}>{f.v}</Text>
                </View>
                {f.onPress && <Icon name="arrow-up-right" size={16} color={P.coffee} />}
              </View>
            );
            return f.onPress ? <Tap key={f.k} onPress={f.onPress} label={f.k} scale={0.99}>{row}</Tap> : <View key={f.k}>{row}</View>;
          })}
        </View>

        {/* master */}
        <Tap onPress={() => router.push(`/master/${d.id}`)} label={d.master} style={{ borderRadius: 24, backgroundColor: P.white, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, boxShadow: `0 1px 0 ${P.hairline}` }}>
          <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: P.latte, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: TF.displaySemi, fontSize: 16, color: P.ink }}>{initials(d.master)}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{d.master}</Text>
            <Text numberOfLines={2} style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.ink2 }}>{d.masterSub}</Text>
          </View>
          <Icon name="chevron-right" size={16} color={P.faint} />
        </Tap>

        {/* how it works */}
        <Tap onPress={() => router.push('/how')} label={t('Qanday ishlaydi')} style={{ borderRadius: 24, backgroundColor: P.linen, padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontFamily: TF.displaySemi, fontSize: 15, color: P.ink }}>{t('Qanday ishlaydi')}</Text>
            <Icon name="arrow-right" size={16} color={P.coffee} />
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[t('Yoziling'), t('Chipta'), t('Ishlang'), t('Kartaga')].map((s, i) => (
              <View key={s} style={{ flex: 1, gap: 5 }}>
                <Text style={{ fontFamily: TF.monoMed, fontSize: 11, color: P.coffee }}>0{i + 1}</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.ink }}>{s}</Text>
              </View>
            ))}
          </View>
          <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.ink2 }}>{t('Usta tasdiqlagach, ish haqi + bonus kechqurun kartangizga tushadi (5% xizmat haqi).')}</Text>
        </Tap>
      </ScrollView>

      <BottomBar>
        {!!err && <Text accessibilityLiveRegion="polite" style={{ marginBottom: 8, fontFamily: TF.bodyMed, fontSize: 13, color: P.danger }}>{err}</Text>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: TF.display, fontSize: closed ? 19 : 22, letterSpacing: -0.7, color: P.ink }}>+{fmt(d.amount)} {t('soʻm')}</Text>
            <Text numberOfLines={2} style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.ink2 }}>
              {mine ? t('siz yozilgansiz') : started ? t('smena boshlangan') : closed ? t('eshik yopilgan') : full ? t('oʻrin qolmadi') : `${t('xat shart emas')} · ${d.dress.charAt(0).toLowerCase()}${d.dress.slice(1)}`}
            </Text>
          </View>
          {mine
            ? <Btn label={t('Chiptani koʻrish')} onPress={() => router.push(`/jticket/${mine.id}`)} />
            : closed || full
              ? <Btn kind="outline" label={t('Boshqa smenalar')} onPress={() => toCatalog(2)} />
              : <Btn label={t('Yozilish')} loading={book.isPending} onPress={ask} style={{ paddingHorizontal: 28 }} />}
        </View>
      </BottomBar>
    </View>
  );
}
