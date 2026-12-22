import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Btn, Empty, IconBtn, Segmented, Skeleton, Status, Tap, FitText } from '@/components/v3';
import { bigWord, hoursText, memoriesOf, MONTHS, phaseOf, shiftWindow, toCatalog, uzParts, useNow, cityName } from '@/components/v3/work/helpers';
import { Dash, PassCard, WeekStrip } from '@/components/v3/work/parts';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useTickets } from '@/lib/queries';
import type { Ticket } from '@/lib/types';

const openTicket = (tk: Ticket) => router.push(tk.kind === 'premium' ? `/pticket/${tk.id}` : `/jticket/${tk.id}`);

/** Tab · Chiptalar — passes with a countdown stub, the next ten days, and past days with their memories. */
export default function Tickets() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const q = useTickets();
  const now = useNow(60_000);
  const [tab, setTab] = useState(0);

  const { active, past } = useMemo(() => {
    const all = q.data ?? [];
    // soonest day first for what is coming, newest first for what is over
    const at = (x: Ticket) => +(shiftWindow(x.door, x)?.start ?? new Date(x.createdAt));
    return {
      active: all.filter((x) => x.status === 'active').sort((a, b) => at(a) - at(b)),
      past: all.filter((x) => x.status !== 'active').sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)),
    };
  }, [q.data]);
  const memories = useMemo(() => new Set(memoriesOf(past).map((x) => x.id)), [past]);

  const m = uzParts(now);
  const [head, tail] = t('Chipta|lar').split('|'); // the second half of the word is set in the italic
  // the live-mode row opens the running shift, otherwise the next one
  const nextJob = active.find((x) => {
    const w = x.kind === 'job' ? shiftWindow(x.door, x, new Date(now)) : null;
    return !!w && phaseOf(w, now) !== 'after';
  });

  return (
    <View style={{ flex: 1, backgroundColor: P.bone, paddingTop: ins.top }}>
      <StatusBar style="dark" />
      <View style={{ paddingTop: 8, paddingHorizontal: 22, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, fontFamily: TF.display, fontSize: 34, lineHeight: 40, letterSpacing: -1.2, color: P.ink }}>
          {head}<Text style={{ fontFamily: TF.displayMed, fontSize: 30, letterSpacing: 0, color: P.coffee }}>{tail}</Text>
        </Text>
        <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.meta }}>{t(MONTHS[m.m])} {m.y}</Text>
        <IconBtn icon="circle-help" size={38} onPress={() => router.push('/how')} label={t('Qanday ishlaydi')} />
      </View>
      <Segmented
        items={[`${t('Faol')}${active.length ? ` ${active.length}` : ''}`, `${t('Oʻtgan')}${past.length ? ` ${past.length}` : ''}`]}
        value={tab} onChange={setTab} style={{ marginTop: 12, marginHorizontal: 22 }}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 18, paddingBottom: 110 + ins.bottom, gap: 12, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={P.coffee} colors={[P.coffee]} />}
      >
        {q.isLoading ? (<>
          <Skeleton h={114} r={24} />
          <Skeleton h={140} r={26} />
          <Skeleton h={140} r={26} />
        </>) : q.error && !q.data ? (
          <Status error={q.error} onRetry={() => q.refetch()} />
        ) : tab === 0 ? (<>
          <WeekStrip tickets={active} now={now} onOpen={openTicket} />
          {active.length === 0 ? (
            <View>
              <Empty
                icon="ticket" title={t('Hali faol chipta yoʻq')}
                text={t('Premium eshikda usta xatingizni qabul qilsa yoki ish kuniga yozilsangiz — chipta shu yerda paydo boʻladi.')}
                style={{ paddingVertical: 24 }}
              />
              <View style={{ gap: 10 }}>
                <Btn label={t('Ish kunlari')} icon="wheat" onPress={() => toCatalog(2)} />
                <Btn kind="outline" label={t('Premium eshiklar')} icon="door-open" onPress={() => toCatalog(1)} />
              </View>
            </View>
          ) : active.map((tk, i) => (
            <Animated.View key={tk.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)}>
              <PassCard tk={tk} now={now} onPress={() => openTicket(tk)} />
            </Animated.View>
          ))}
          {nextJob && (
            <Tap onPress={() => router.push(`/shift/${nextJob.id}`)} label={t('Kuni kelganda — jonli rejim')} style={{ borderRadius: 24, backgroundColor: P.linen, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="timer" size={18} color={P.latte} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{t('Kuni kelganda — jonli rejim')}</Text>
                <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.ink2 }}>{t('Taymer, vazifalar va maosh hisoblagichi')}</Text>
              </View>
              <Icon name="chevron-right" size={16} color={P.ink2} />
            </Tap>
          )}
        </>) : past.length === 0 ? (
          <Empty icon="ticket-check" title={t('Oʻtgan chiptalar yoʻq')} text={t('Ishlatilgan va bekor qilingan chiptalar shu yerda saqlanadi.')} style={{ flex: 1, justifyContent: 'center' }} />
        ) : past.map((tk, i) => (
          <Animated.View key={tk.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)}>
            <PastCard tk={tk} memory={memories.has(tk.id)} />
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

function PastCard({ tk, memory }: { tk: Ticket; memory: boolean }) {
  const t = useT();
  const d = tk.door;
  const off = tk.status === 'cancelled';
  const pill = off ? t('Bekor qilingan') : tk.kind === 'premium' ? 'Premium' : `+${fmt(d.amount)}`;
  return (
    <View style={{ backgroundColor: P.linen, borderRadius: 24, overflow: 'hidden' }}>
      <Tap onPress={() => openTicket(tk)} label={d.title} scale={0.985} style={{ padding: 16, paddingBottom: 12, flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.2, color: P.ink2 }}>{d.prof}</Text>
          <FitText style={{ fontFamily: TF.display, fontSize: 26, lineHeight: 30, letterSpacing: -0.9, color: off ? P.meta : P.ink }}>{bigWord(d)}</FitText>
          <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>{[d.master, cityName(d.city)].filter(Boolean).join(' · ')}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 8 }}>
          <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{(tk.dateLabel || d.dateLabel).replace(/^[^,]*,\s*/, '')}</Text>
          <View style={{ height: 28, paddingHorizontal: 11, borderRadius: 14, borderWidth: 1, borderColor: P.caramelB, justifyContent: 'center' }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.ink }}>{pill}</Text>
          </View>
        </View>
      </Tap>
      <Dash color={P.caramelB} style={{ marginHorizontal: 16 }} />
      <Tap
        onPress={() => (memory ? router.push(`/recap/${tk.id}`) : openTicket(tk))}
        label={memory ? t('Kun xotirasi') : t('Tafsilotlar')}
        style={{ minHeight: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
      >
        <Text style={{ flexShrink: 1, fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>{t('{n} soat', { n: hoursText(d.hours) })} · {t('{n} bosqich', { n: d.plan.length })}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.walnut }}>{memory ? t('Kun xotirasi') : t('Tafsilotlar')}</Text>
          <Icon name="arrow-right" size={15} color={P.walnut} />
        </View>
      </Tap>
    </View>
  );
}
