import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Backdrop } from '@/components/v3/Backdrop';
import { Btn, IconBtn, Pill, Skeleton, Status, Tap, Title } from '@/components/v3';
import { matches } from '@/lib/search';
import { Grad, Kicker, PAD, doorWords, priceShort } from '@/components/v3/discover/parts';
import { inPrice, usePrice } from '@/components/v3/discover/store';
import { dayOf, dayTitle, isoOf, monthGrid, monthName, packLanes, span, ticketIso, weekday, weekHead } from '@/components/v3/discover/dates';
import { useT } from '@/i18n';
import { useFrame } from '@/lib/frame';
import { useDoors, useTickets } from '@/lib/queries';
import type { Door, Ticket } from '@/lib/types';
import { usePrefs } from '@/store/session';
import { useUI } from '@/store/ui';
import { discOf, GROUND } from '@/components/v3/disc/art';
import { Disc } from '@/components/v3/disc/Drawing';
import { Thumb } from '@/components/v3/disc/Disc';
import { P, TF } from '@/theme/v3';

/** Taqvim — a month of doors: dots per day, the chosen day on a 24-hour ribbon, your ticket days ringed. */
export default function Calendar() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const lang = usePrefs((s) => s.lang);
  const { width: W } = useFrame();
  const { ftype, fcity } = useUI();
  const { lo, hi } = usePrice();
  const doors = useDoors();
  const tickets = useTickets();

  const today = isoOf(new Date());
  const [sel, setSel] = useState(today);
  const [ym, setYm] = useState(() => { const d = new Date(); return [d.getFullYear(), d.getMonth()] as const; });
  const [refreshing, setRefreshing] = useState(false);

  // the filter sheet's kind / city / price apply here too; its day does not
  const pool = useMemo(() => (doors.data ?? []).filter((d) => matches(d, ftype, fcity) && inPrice(d, lo, hi)), [doors.data, ftype, fcity, lo, hi]);
  const byDay = useMemo(() => {
    const m = new Map<string, Door[]>();
    pool.forEach((d) => d.dates.forEach((x) => { m.set(x.iso, [...(m.get(x.iso) ?? []), d]); }));
    return m;
  }, [pool]);
  const mine = useMemo(() => {
    const m = new Map<string, Ticket>();
    (tickets.data ?? []).filter((x) => x.status === 'active').forEach((x) => { const iso = ticketIso(x); if (iso) m.set(iso, x); });
    return m;
  }, [tickets.data]);

  const weeks = monthGrid(ym[0], ym[1]);
  const dayDoors = byDay.get(sel) ?? [];
  const next = [...byDay.keys()].filter((k) => k > sel).sort()[0];
  const soon = [...byDay.keys()].filter((k) => k > sel && k >= today).sort().slice(0, 8);
  const cell = (W - PAD * 2) / 7;

  const shift = (k: number) => setYm(([y, m]) => { const d = new Date(y, m + k, 1); return [d.getFullYear(), d.getMonth()] as const; });
  const go = (iso: string) => {
    const d = dayOf(iso);
    setYm([d.getFullYear(), d.getMonth()]);
    setSel(iso);
  };
  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([doors.refetch(), tickets.refetch()]).catch(() => {});
    setRefreshing(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="city" />
      <View style={{ paddingTop: ins.top + 8, paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconBtn icon="arrow-left" label={t('Orqaga')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/catalog'))} />
        <View style={{ flex: 1 }}>
          <Kicker>{t('TAQVIM')}</Kicker>
          <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 13, color: P.ink2, marginTop: 2 }}>{t('Bugun')} · {dayTitle(lang, new Date())}</Text>
        </View>
        <Tap onPress={() => go(today)} label={t('Bugun')} disabled={sel === today && ym[1] === new Date().getMonth()}
          style={{ height: 38, paddingHorizontal: 14, borderRadius: 19, backgroundColor: P.linen, justifyContent: 'center' }}>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{t('Bugun')}</Text>
        </Tap>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 18, paddingBottom: 40 + ins.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={P.coffee} colors={[P.coffee]} />}
      >
        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Title a={monthName(lang, ym[1])} i={String(ym[0])} size={34} style={{ flex: 1 }} />
          <IconBtn icon="arrow-left" label={t('Oldingi oy')} onPress={() => shift(-1)} size={40} />
          <IconBtn icon="arrow-right" label={t('Keyingi oy')} onPress={() => shift(1)} size={40} />
        </View>

        {/* month */}
        <View style={{ marginTop: 14, marginHorizontal: PAD - 6, padding: 6, borderRadius: 26, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
          <View style={{ flexDirection: 'row' }}>
            {weekHead(lang).map((h, i) => (
              <Text key={h + i} style={{ width: (cell * 7 - 0) / 7, textAlign: 'center', paddingVertical: 8, fontFamily: TF.bodyBold, fontSize: 10, letterSpacing: 0.2, color: i > 4 ? P.terra : P.meta }}>{h}</Text>
            ))}
          </View>
          {doors.isLoading ? (
            <Skeleton h={cell * 5} r={18} />
          ) : weeks.map((wk, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {wk.map((iso, c) => {
                if (!iso) return <View key={c} style={{ width: cell, height: cell }} />;
                const on = iso === sel;
                const isToday = iso === today;
                const past = iso < today;
                const list = byDay.get(iso) ?? [];
                const prem = list.some((d) => d.type === 'premium');
                const job = list.some((d) => d.type === 'job');
                const tk = mine.get(iso);
                const n = Number(iso.slice(8));
                return (
                  <Tap key={iso} onPress={() => setSel(iso)} label={`${dayTitle(lang, dayOf(iso))}, ${t('{n} ta eshik', { n: list.length })}`} selected={on} scale={0.92}
                    style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: cell - 8, height: cell - 8, borderRadius: (cell - 8) / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? P.ink : 'transparent', borderWidth: tk ? 2 : 0, borderColor: on ? P.latte : P.terra }}>
                      <Text style={{ fontFamily: on || isToday ? TF.bodyBold : TF.bodyMed, fontSize: 15, color: on ? P.onDark : past ? P.faint : P.ink, textDecorationLine: isToday && !on ? 'underline' : 'none' }}>{n}</Text>
                      <View style={{ flexDirection: 'row', gap: 3, height: 5, marginTop: 2 }}>
                        {prem && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: on ? P.latte : P.ink, opacity: past ? 0.35 : 1 }} />}
                        {job && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: on ? P.caramelA : P.caramelB, opacity: past ? 0.35 : 1 }} />}
                      </View>
                    </View>
                  </Tap>
                );
              })}
            </View>
          ))}
        </View>

        <View style={{ paddingHorizontal: PAD, marginTop: 12, flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
          <Legend label={t('Premium')}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: P.ink }} /></Legend>
          <Legend label={t('Ish kuni')}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: P.caramelB }} /></Legend>
          <Legend label={t('Sizning kuningiz')}><View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: P.terra }} /></Legend>
        </View>

        {doors.error && !doors.data ? (
          <Status error={doors.error} onRetry={() => doors.refetch()} />
        ) : (
          <Animated.View key={sel} entering={FadeIn.duration(200)} style={{ paddingHorizontal: PAD, marginTop: 26, gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
              <Text accessibilityRole="header" style={{ flex: 1, fontFamily: TF.display, fontSize: 22, letterSpacing: -0.6, color: P.ink }}>{dayTitle(lang, dayOf(sel))}</Text>
              <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.meta }}>{t('{n} ta eshik', { n: dayDoors.length })}</Text>
            </View>

            {mine.get(sel) && <MyDay tk={mine.get(sel)!} />}

            {dayDoors.length ? (
              <>
                <Ribbon doors={dayDoors} width={W - PAD * 2} />
                <View style={{ borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, overflow: 'hidden' }}>
                  {dayDoors.map((d, i) => <DayRow key={d.id} d={d} first={i === 0} i={i} />)}
                </View>
              </>
            ) : (
              <View style={{ borderRadius: 24, backgroundColor: P.linen, padding: 18, gap: 12 }}>
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{t('Bu kunda ochiq eshik yoʻq')}</Text>
                {next && <Btn kind="outline" height={48} label={t('Eng yaqini: {d}', { d: dayTitle(lang, dayOf(next)) })} onPress={() => go(next)} />}
              </View>
            )}

            {soon.length > 0 && (<>
              <Text accessibilityRole="header" style={{ marginTop: 12, fontFamily: TF.display, fontSize: 22, letterSpacing: -0.6, color: P.ink }}>{t('Keyingi kunlar')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -PAD }} contentContainerStyle={{ paddingHorizontal: PAD, gap: 10 }}>
                {soon.map((iso) => {
                  const xs = byDay.get(iso) ?? [];
                  const g = GROUND[discOf(xs[0].icon)];
                  return (
                    <Tap key={iso} onPress={() => go(iso)} label={`${dayTitle(lang, dayOf(iso))}, ${t('{n} ta eshik', { n: xs.length })}`}
                      style={{ width: 132, height: 158, borderRadius: 24, overflow: 'hidden', padding: 14, justifyContent: 'flex-end', backgroundColor: g.bg }}>
                      <View style={{ position: 'absolute', right: -18, top: -18 }}><Disc kind={discOf(xs[0].icon)} size={104} /></View>
                      <Text style={{ fontFamily: TF.display, fontSize: 30, lineHeight: 34, letterSpacing: -1, color: g.ink }}>{Number(iso.slice(8))}</Text>
                      <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 13, color: g.soft }}>{weekday(lang, dayOf(iso))} · {mine.has(iso) ? t('Sizning kuningiz') : t('{n} ta eshik', { n: xs.length })}</Text>
                    </Tap>
                  );
                })}
              </ScrollView>
            </>)}
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

function Legend({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {children}
      <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.ink2 }}>{label}</Text>
    </View>
  );
}

function MyDay({ tk }: { tk: Ticket }) {
  const t = useT();
  return (
    <Tap onPress={() => router.push(tk.kind === 'premium' ? `/pticket/${tk.id}` : `/jticket/${tk.id}`)} label={t('Chiptangiz')} scale={0.985}
      style={{ borderRadius: 22, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: P.ink }}>
      <Icon name="ticket" size={18} color={P.latte} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.onDark }}>{t('Bu sizning kuningiz')}</Text>
        <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.onDark3 }}>{tk.door.title} · {tk.time}</Text>
      </View>
      <Pill label={t('Chipta')} tone="latte" />
    </Tap>
  );
}

/** The day on a 24-hour line; overlapping doors stack in lanes. */
function Ribbon({ doors, width }: { doors: Door[]; width: number }) {
  const t = useT();
  const { items, lanes } = packLanes(doors.map((d) => ({ d, ...span(d) })));
  const LANE = 34;
  const x = (h: number) => (h / 24) * width;
  return (
    <View>
      <View style={{ height: lanes * (LANE + 6) + 6, borderRadius: 18, backgroundColor: P.linen, overflow: 'hidden' }}>
        {[6, 12, 18].map((h) => <View key={h} style={{ position: 'absolute', left: x(h), top: 0, bottom: 0, width: 1, backgroundColor: P.line }} />)}
        {items.map(({ d, from, to, lane }) => {
          const dark = d.type === 'premium';
          const w = doorWords(d, t);
          return (
            <Tap key={d.id} onPress={() => router.push(w.href)} label={`${w.big}, ${d.startTime}–${d.endTime}`} scale={0.97}
              style={{ position: 'absolute', left: x(from) + 1, top: 6 + lane * (LANE + 6), width: Math.max(x(to) - x(from) - 2, 30), height: LANE, borderRadius: 12, overflow: 'hidden' }}>
              <Grad dark={dark} style={{ flex: 1, paddingHorizontal: 9, justifyContent: 'center' }}>
                <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 11.5, color: dark ? P.onDark : P.ink }}>{w.big}</Text>
              </Grad>
            </Tap>
          );
        })}
      </View>
      <View style={{ height: 16, marginTop: 4 }}>
        {[0, 6, 12, 18, 24].map((h) => (
          <Text key={h} style={{ position: 'absolute', left: Math.min(Math.max(x(h) - 12, 0), width - 26), width: 26, textAlign: h === 0 ? 'left' : h === 24 ? 'right' : 'center', fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 10, color: P.meta }}>
            {String(h).padStart(2, '0')}
          </Text>
        ))}
      </View>
    </View>
  );
}

function DayRow({ d, first, i }: { d: Door; first: boolean; i: number }) {
  const t = useT();
  const w = doorWords(d, t);
  return (
    <Animated.View entering={FadeInDown.delay(i * 30).duration(220)}>
      <Tap onPress={() => router.push(w.href)} label={`${w.big} ${w.small}`} scale={0.99}
        style={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: first ? 0 : 1, borderTopColor: P.lineSoft }}>
        <Thumb door={d} size={46} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1}>
            <Text style={{ fontFamily: TF.displaySemi, fontSize: 16, color: P.ink }}>{w.big}</Text>
            <Text style={{ fontFamily: TF.displayMed, fontSize: 14, color: P.coffee }}>{' '}{w.small}</Text>
          </Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.ink2 }}>{d.startTime}–{d.endTime} · {d.place}</Text>
        </View>
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{priceShort(d, t)}</Text>
      </Tap>
    </Animated.View>
  );
}
