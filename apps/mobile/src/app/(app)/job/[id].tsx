import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, Shirt } from 'lucide-react-native';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Card, IconBtn, Pill, Press, Section, Skeleton } from '@/components/kit';
import { BAR_SPACE, BottomBar, MasterDisc, untilLabel } from '@/components/social/bits';
import { Dashed } from '@/components/Ticket';
import { Btn, PhotoSlot, Status } from '@/components/ui';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { openMaps, shareText } from '@/lib/actions';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, useDoor, useSaveToggle, useTickets } from '@/lib/queries';
import { useUI } from '@/store/ui';

const HERO = 300;

/** Screen · Ish kuni eshigi — design-ref/screens.html L122 */
export default function Job() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const say = useUI((s) => s.say);
  const confirm = useUI((s) => s.confirm);
  const qc = useQueryClient();
  const door = useDoor(id);
  const tickets = useTickets();
  const [saved, toggleSave] = useSaveToggle(id);
  const [err, setErr] = useState('');
  const d = door.data;

  // a premium id opened on the job route: send it to the right screen
  useEffect(() => { if (d && d.type === 'premium') router.replace(`/exp/${d.id}`); }, [d]);

  const mine = useMemo(
    () => (tickets.data ?? []).find((x) => x.doorId === id && x.kind === 'job' && x.status !== 'cancelled'),
    [tickets.data, id],
  );

  const book = useMutation({
    mutationFn: () => api.bookings.book(id),
    onSuccess: (r) => {
      [K.tickets, K.orders, K.door(id), ['doors'], K.notifications, K.me].forEach((k) => qc.invalidateQueries({ queryKey: k }));
      say(t('Oʻrin band qilindi — chipta tayyor'));
      router.replace(`/jticket/${r.ticket.id}`);
    },
    onError: (e) => {
      const m = t(e instanceof Error ? e.message : 'Xatolik yuz berdi');
      setErr(m);
      say(m);
      qc.invalidateQueries({ queryKey: K.door(id) });
      qc.invalidateQueries({ queryKey: K.tickets });
    },
  });

  if (!d) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {door.isLoading ? <JobSkeleton /> : (<>
          <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 20 }}>
            <IconBtn icon="arrow-left" onPress={() => (router.canGoBack() ? router.back() : router.replace('/catalog'))} label={t('Orqaga')} />
          </View>
          <Status error={door.error ?? new Error('Eshik topilmadi')} onRetry={() => door.refetch()} style={{ marginTop: 60 }} />
        </>)}
      </View>
    );
  }

  const full = d.free <= 0;
  const closed = !d.active;
  const taken = Math.max(0, d.total - d.free);
  const until = untilLabel(t, d.dateLabel, d.startTime);

  const share = () => shareText(
    t('BirKun · Ish kuni: {title}\n{date} · {time}\n{place}\n+{pay} soʻm', {
      title: d.title, date: d.dateFull, time: `${d.startTime}–${d.endTime}`, place: d.place, pay: fmt(d.amount),
    }),
    t('Havola nusxalandi'), d.title,
  );

  const onBook = () => {
    setErr('');
    if (mine) { router.push(`/jticket/${mine.id}`); return; }
    if (full || closed || book.isPending) return;
    confirm({
      title: t('Smenaga yozilasizmi?'),
      body: t('{date}, {time} · {place}. Kela olmasangiz, chiptadan bronni bekor qiling — oʻrin boshqaga oʻtadi.', {
        date: d.dateFull, time: d.startTime, place: d.place,
      }),
      ok: t('YOZILISH'),
      onOk: () => book.mutate(),
    });
  };

  const ctaLabel = mine ? t('CHIPTANI KOʻRISH') : closed ? t('Eshik yopilgan') : full ? t('Oʻrin qolmadi') : t('YOZILISH');
  const stats: [string, string, string][] = [
    ['+' + Math.round(d.amount / 1000) + 'K', t('SIZGA'), C.green],
    [`${d.free} / ${d.total}`, t('BOʻSH OʻRIN'), full ? C.red : C.ticketInk],
    [t('{n} soat', { n: d.hours }), t('SMENA'), C.ticketInk],
  ];
  const back = () => (router.canGoBack() ? router.back() : router.replace('/catalog'));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: BAR_SPACE + ins.bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={door.isRefetching} onRefresh={() => { door.refetch(); tickets.refetch(); }} tintColor={C.amber} colors={[C.amber]} />}
      >
        {/* hero artwork */}
        <View style={{ height: HERO + ins.top, paddingTop: ins.top }}>
          <View style={{ flex: 1, marginHorizontal: 14, marginTop: 6, borderRadius: R.md, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(108,192,147,.35)' }}>
            <PhotoSlot uri={d.imageUrl} label={d.photoLabel} door={d} showLabel inset={0} />
            <Linear stops={[['rgba(15,11,9,.55)', 0], ['rgba(15,11,9,0)', 0.28], ['rgba(15,11,9,0)', 0.6], ['rgba(15,11,9,.92)', 1]]} />
            <View style={{ position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
              <IconBtn icon="arrow-left" onPress={back} label={t('Orqaga')} />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <IconBtn icon="share" onPress={share} label={t('Ulashish')} />
                <IconBtn icon="bookmark" onPress={toggleSave} active={saved} label={t('Saqlash')} />
              </View>
            </View>
          </View>
        </View>

        {/* title */}
        <Animated.View entering={FadeInDown.duration(260)} style={{ paddingTop: 16, paddingHorizontal: 22, gap: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, paddingBottom: 4 }}>
            <Pill label={t('ISH KUNI')} color={C.onGreen} bg={C.green} />
            {!!until && <Pill label={until.toUpperCase()} color={C.greenSoft} />}
            {!!mine && <Pill label={t('SIZ YOZILGANSIZ')} color={C.onAmber} bg={C.amber} />}
          </View>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.greenSoft }}>{d.prof} · {d.city}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 31, lineHeight: 34, color: C.ink }}>{d.title}</Text>
        </Animated.View>

        {/* master → /master/:id */}
        <Press onPress={() => router.push(`/master/${d.id}`)} style={{ marginTop: 14, marginHorizontal: 22 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: R.md, borderWidth: 1, borderColor: C.hair, backgroundColor: 'rgba(23,17,14,.6)' }}>
            <MasterDisc name={d.master} size={44} tone="green" />
            <View style={{ flex: 1, gap: 3 }}>
              <Text numberOfLines={1} style={{ fontFamily: F.sansMedium, fontSize: 14, color: C.ink }}>{d.master}</Text>
              <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 12, color: C.muted }}>{d.masterSub}</Text>
            </View>
            <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 1.4, color: C.greenSoft }}>{t('USTA')}</Text>
            <Icon name="chevron-right" size={16} color={C.greenSoft} />
          </View>
        </Press>

        {/* stats on cream */}
        <View style={{ marginTop: 14, marginHorizontal: 22, borderRadius: R.sm, backgroundColor: C.cream, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row' }}>
            {stats.map(([v, k, c], i) => (
              <Fragment key={k}>
                {i > 0 && <Dashed vertical thickness={1.5} color={C.paperDash} />}
                <View style={{ flex: 1, paddingVertical: 12, alignItems: 'center', gap: 5 }}>
                  <Text style={{ fontFamily: F.block, fontSize: 24, lineHeight: 26, color: c }}>{v}</Text>
                  <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.08, color: C.paperMuted }}>{k}</Text>
                </View>
              </Fragment>
            ))}
          </View>
          {/* seats meter */}
          <View style={{ flexDirection: 'row', gap: 3, paddingHorizontal: 12, paddingBottom: 10 }}>
            {Array.from({ length: Math.min(d.total, 24) }, (_, i) => (
              <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < Math.round((taken / Math.max(1, d.total)) * Math.min(d.total, 24)) ? C.paperLine : C.green }} />
            ))}
          </View>
        </View>
        <View style={{ marginTop: 12, marginHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="zap" size={13} color={C.greenSoft} />
          <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, lineHeight: 17, color: C.muted }}>
            {full ? t('Bu smenada oʻrin qolmadi — boshqa ish kunlarini koʻring.') : t('Xat shart emas — birinchi yozilgan oladi')}
          </Text>
        </View>

        {/* shift plan: timeline */}
        {d.plan.length > 0 && (<>
          <Section title={t('SMENA REJASI')} style={{ marginTop: 26 }} />
          <View style={{ paddingHorizontal: 22, paddingTop: 12 }}>
            {d.plan.map((p, i) => (
              <Animated.View key={i} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)} style={{ flexDirection: 'row', gap: 12, minHeight: 44 }}>
                <Text style={{ width: 44, paddingTop: 1, fontFamily: F.monoBold, fontSize: 12, color: C.greenSoft }}>{p.t}</Text>
                <View style={{ width: 12, alignItems: 'center' }}>
                  <View style={{ width: 9, height: 9, borderRadius: 5, marginTop: 4, borderWidth: 1.5, borderColor: C.greenSoft, backgroundColor: i === 0 ? C.greenSoft : C.bg }} />
                  {i < d.plan.length - 1 && <View style={{ flex: 1, width: 1, marginTop: 3, backgroundColor: 'rgba(108,192,147,.3)' }} />}
                </View>
                <Text style={{ flex: 1, paddingBottom: 14, fontFamily: F.serif, fontSize: 17, lineHeight: 20, color: C.ink }}>{p.n}</Text>
              </Animated.View>
            ))}
          </View>
        </>)}

        {/* details */}
        <Section title={t('TAFSILOTLAR')} style={{ marginTop: 18 }} />
        <Card style={{ marginTop: 12, marginHorizontal: 22 }} pad={0}>
          <Detail icon={<Calendar size={16} color={C.greenSoft} strokeWidth={1.75} />} k={t('SANA')} v={d.dateFull} />
          <Detail icon={<Clock size={16} color={C.greenSoft} strokeWidth={1.75} />} k={t('VAQT')} v={`${d.startTime} — ${d.endTime} · ${t('{n} soat', { n: d.hours })}`} />
          <Detail icon={<Icon name="map-pin" size={16} color={C.greenSoft} />} k={t('JOY')} v={d.place}
            action={t('XARITA')} onPress={() => openMaps(d.place)} />
          <Detail icon={<Shirt size={16} color={C.greenSoft} strokeWidth={1.75} />} k={t('KIYIM')} v={d.dress} last />
        </Card>

        {/* how a job day works */}
        <Press onPress={() => router.push('/how')} style={{ marginTop: 22, marginHorizontal: 22 }}>
          <View style={{ borderRadius: R.md, borderWidth: 1, borderColor: 'rgba(108,192,147,.25)', paddingVertical: 14, paddingHorizontal: 14, gap: 12, backgroundColor: 'rgba(108,192,147,.05)' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {[t('Yoziling'), t('Chipta'), t('Ishlang'), t('Kartaga')].map((s, i) => (
                <Fragment key={s}>
                  {i > 0 && <View style={{ flex: 1, height: 1, marginHorizontal: 4, backgroundColor: 'rgba(108,192,147,.35)' }} />}
                  <View style={{ alignItems: 'center', gap: 5 }}>
                    <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.greenSoft }}>
                      <Text style={{ fontFamily: F.monoBold, fontSize: 11, color: C.greenSoft }}>{i + 1}</Text>
                    </View>
                    <Text style={{ fontFamily: F.sansMedium, fontSize: 11, color: C.muted }}>{s}</Text>
                  </View>
                </Fragment>
              ))}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, lineHeight: 17, color: C.muted }}>
                {t('Usta tasdiqlagach, ish haqi + bonus kechqurun kartangizga tushadi (5% xizmat haqi).')}
              </Text>
              <Icon name="chevron-right" size={16} color={C.greenSoft} />
            </View>
          </View>
        </Press>
      </ScrollView>

      {/* bottom bar */}
      <BottomBar>
        {!!err && (
          <Animated.View entering={FadeIn.duration(200)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 10 }}>
            <Icon name="info" size={14} color={C.redPale} />
            <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, color: C.redPale }}>{err}</Text>
          </Animated.View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text numberOfLines={1} style={{ fontFamily: F.block, fontSize: 22, lineHeight: 25, color: C.greenSoft }}>+{fmt(d.amount)} soʻm</Text>
            <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.muted }}>{t('sizga · kun oxirida kartaga')}</Text>
          </View>
          <Btn
            kind={mine ? 'cream' : 'green'}
            label={ctaLabel}
            onPress={onBook}
            loading={book.isPending}
            disabled={!mine && (full || closed)}
            style={{ minWidth: 148 }}
            textStyle={{ letterSpacing: 1.4 }}
          />
        </View>
      </BottomBar>
    </View>
  );
}

function Detail({ icon, k, v, action, onPress, last }: {
  icon: ReactNode; k: string; v: string; action?: string; onPress?: () => void; last?: boolean;
}) {
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 14, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line }}>
      <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(108,192,147,.1)' }}>{icon}</View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: C.dim }}>{k}</Text>
        <Text style={{ fontFamily: F.sansMedium, fontSize: 14, lineHeight: 19, color: C.ink }}>{v}</Text>
      </View>
      {!!action && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 28, borderRadius: 14, borderWidth: 1, borderColor: C.greenRing }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.2, color: C.greenSoft }}>{action}</Text>
          <Icon name="arrow-right" size={12} color={C.greenSoft} />
        </View>
      )}
    </View>
  );
  return onPress ? <Press onPress={onPress} scale={0.98}>{body}</Press> : body;
}

function JobSkeleton() {
  const ins = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: ins.top + 6 }}>
      <View style={{ paddingHorizontal: 14 }}><Skeleton h={HERO - 6} r={R.md} /></View>
      <View style={{ paddingHorizontal: 22, paddingTop: 20, gap: 12 }}>
        <Skeleton w="45%" h={10} />
        <Skeleton w="85%" h={28} />
        <Skeleton h={64} r={R.md} style={{ marginTop: 6 }} />
        <Skeleton h={70} r={R.sm} />
        <Skeleton w="60%" h={12} />
      </View>
    </View>
  );
}
