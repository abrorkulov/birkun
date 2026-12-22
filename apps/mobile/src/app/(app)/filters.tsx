import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '@/components/Icon';
import { Btn, Chip, Segmented, Tap } from '@/components/v3';
import { tap } from '@/lib/haptics';
import { CITIES, matches } from '@/lib/search';
import { Kicker, PAD } from '@/components/v3/discover/parts';
import { MAX, SORT_ALL, clearAll, inPrice, useDiscover, useFilterTotal, usePrice } from '@/components/v3/discover/store';
import { dayTitle, weekday } from '@/components/v3/discover/dates';
import { useT } from '@/i18n';
import { useFrame } from '@/lib/frame';
import { usePrefs } from '@/store/session';
import { useUI } from '@/store/ui';
import { P, TF } from '@/theme/v3';

const PRESETS: [string, number, number][] = [['Hammasi', 0, MAX], ['5 mln gacha', 0, 5], ['5–8 mln', 5, 8], ['8 mln dan', 8, MAX]];

/** Saralash — the filter sheet over Kashf / results. Every change applies at once; the button just closes. */
export default function Filters() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const lang = usePrefs((s) => s.lang);
  const { width: W } = useFrame();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { ftype, fdate, fcity, fsort, setFilters } = useUI();
  const { lo, hi, set: setPrice } = usePrice();
  const { doors, list, days } = useDiscover();
  const n = useFilterTotal();
  const all = useMemo(() => doors.data ?? [], [doors.data]);

  const close = () => { tap(); if (router.canGoBack()) router.back(); else router.replace('/catalog'); };
  const apply = () => {
    if (from === 'results' && router.canGoBack()) router.back();
    else router.replace('/results');
  };

  // how many doors each choice would leave, given the other choices
  const dayHas = useMemo(() => days.map((d) => all.some((x) => matches(x, ftype, fcity, d.iso) && inPrice(x, lo, hi))), [all, days, ftype, fcity, lo, hi]);
  const cityN = useMemo(() => CITIES.map((_, i) => all.filter((x) => matches(x, ftype, i) && inPrice(x, lo, hi)).length), [all, ftype, lo, hi]);
  const hist = useMemo(() => {
    const h = Array.from({ length: MAX }, () => 0);
    all.forEach((x) => { if (x.type === 'premium' && matches(x, 0, fcity)) h[Math.min(MAX - 1, Math.floor(x.amount / 1e6))] += 1; });
    return h;
  }, [all, fcity]);

  const priceOff = ftype === 2;
  const priceLabel = lo === 0 && hi === MAX ? t('istalgan') : hi === MAX ? t('{a} mln dan', { a: lo }) : t('{a} – {b} mln', { a: lo, b: hi });
  const sel = fdate >= 0 ? days[fdate] : undefined;
  const btnBottom = Math.max(ins.bottom, 16) + 12;

  return (
    <View style={{ flex: 1 }}>
      <Animated.View entering={FadeIn.duration(200)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(46,33,26,.45)' }}>
        <Pressable onPress={close} style={{ flex: 1 }} accessibilityLabel={t('Yopish')} />
      </Animated.View>

      <View style={{ position: 'absolute', left: 0, right: 0, top: ins.top + 40, bottom: 0, backgroundColor: P.bone, borderTopLeftRadius: 34, borderTopRightRadius: 34, overflow: 'hidden', boxShadow: '0 -16px 40px rgba(46,33,26,.22)' }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 10, paddingHorizontal: PAD, paddingBottom: btnBottom + 56 + 30, gap: 24 }}>
          <Pressable onPress={close} hitSlop={14} accessibilityLabel={t('Yopish')} style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: P.line }} />

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text accessibilityRole="header" style={{ flex: 1, fontFamily: TF.display, fontSize: 30, letterSpacing: -1, color: P.ink }}>{t('Saralash')}</Text>
            <Pressable hitSlop={10} disabled={!n} onPress={() => { tap(); clearAll(); }} accessibilityRole="button">
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: n ? P.terra : P.faint }}>{t('Tozalash')}</Text>
            </Pressable>
            <Tap onPress={close} label={t('Yopish')} scale={0.88}
              style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: P.linen }}>
              <Icon name="x" size={16} color={P.ink} />
            </Tap>
          </View>

          {/* TUR */}
          <View style={{ gap: 10 }}>
            <Kicker>{t('TUR')}</Kicker>
            <Segmented items={[t('Hammasi'), t('Premium'), t('Ish kunlari')]} value={ftype} onChange={(i) => setFilters({ ftype: i })} />
            <Text style={{ fontFamily: TF.body, fontSize: 12.5, color: P.meta }}>
              {ftype === 1 ? t('Siz toʻlaysiz — usta yonida bir kun') : ftype === 2 ? t('Sizga toʻlanadi — bir smena ish') : t('Premium va ish kunlari birga')}
            </Text>
          </View>

          {/* SANA */}
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Kicker>{t('SANA')}</Kicker>
              <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11.5, color: sel ? P.ink : P.meta }}>{sel ? dayTitle(lang, sel.date) : t('istalgan kun')}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {days.map((d, i) => {
                const on = i === fdate;
                return (
                  <Tap key={d.iso} onPress={() => setFilters({ fdate: on ? -1 : i })} label={dayTitle(lang, d.date)} selected={on} scale={0.94}
                    style={{ flex: 1, height: 70, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 3, backgroundColor: on ? P.ink : P.white, boxShadow: on ? undefined : `0 1px 0 ${P.hairline}` }}>
                    <Text style={{ fontFamily: TF.bodyBold, fontSize: 9.5, letterSpacing: 0.4, color: on ? P.onDark3 : P.meta }}>{i === 0 ? t('Bugun').toUpperCase() : weekday(lang, d.date).toUpperCase()}</Text>
                    <Text style={{ fontFamily: TF.displaySemi, fontSize: 20, color: on ? P.onDark : P.ink }}>{d.date.getDate()}</Text>
                    <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: dayHas[i] ? (on ? P.latte : P.coffee) : 'transparent' }} />
                  </Tap>
                );
              })}
            </View>
          </View>

          {/* SHAHAR */}
          <View style={{ gap: 10 }}>
            <Kicker>{t('SHAHAR')}</Kicker>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {CITIES.map((c, i) => <Chip key={c} label={`${t(c)} · ${cityN[i]}`} on={fcity === i} onPress={() => setFilters({ fcity: i })} />)}
            </View>
          </View>

          {/* NARX */}
          <View style={{ gap: 12, opacity: priceOff ? 0.45 : 1 }} pointerEvents={priceOff ? 'none' : 'auto'}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Kicker>{t('NARX · PREMIUM')}</Kicker>
              <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11.5, color: P.ink }}>{priceOff ? t('ish kunlariga taalluqli emas') : priceLabel}</Text>
            </View>
            <Range width={W - PAD * 2} lo={lo} hi={hi} hist={hist} onChange={setPrice} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {PRESETS.map(([name, a, b]) => <Chip key={name} label={t(name)} on={lo === a && hi === b} onPress={() => setPrice(a, b)} />)}
            </View>
          </View>

          {/* TARTIB */}
          <View>
            <Kicker style={{ marginBottom: 4 }}>{t('TARTIB')}</Kicker>
            {SORT_ALL.map((name, i) => (
              <Tap key={name} onPress={() => setFilters({ fsort: i })} label={t(name)} role="radio" selected={i === fsort} scale={0.99}
                style={{ height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: i < SORT_ALL.length - 1 ? 1 : 0, borderBottomColor: P.lineSoft }}>
                <Text style={{ fontFamily: i === fsort ? TF.bodySemi : TF.body, fontSize: 15, color: P.ink }}>{t(name)}</Text>
                <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: i === fsort ? P.ink : P.line, alignItems: 'center', justifyContent: 'center' }}>
                  {i === fsort && <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: P.ink }} />}
                </View>
              </Tap>
            ))}
          </View>
        </ScrollView>

        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 14, paddingHorizontal: PAD, paddingBottom: btnBottom, backgroundColor: P.bone, borderTopWidth: 1, borderTopColor: P.lineSoft }}>
          <Btn kind="ink" onPress={apply} disabled={!doors.data || list.length === 0}
            label={!doors.data ? t('Yuklanmoqda…') : list.length === 0 ? t('Eshik topilmadi') : t('{n} ta eshikni koʻrsatish', { n: list.length })} />
        </View>
      </View>
    </View>
  );
}

const THUMB = 28;

/** Two-thumb price slider over a dot histogram of premium prices; steps of 1 mln, right end = no limit. */
function Range({ width, lo, hi, hist, onChange }: { width: number; lo: number; hi: number; hist: number[]; onChange: (lo: number, hi: number) => void }) {
  const t = useT();
  const track = width - THUMB;
  const stepW = track / MAX;
  const a = useSharedValue(lo * stepW);
  const b = useSharedValue(hi * stepW);
  const start = useSharedValue(0);
  const [live, setLive] = useState<[number, number] | null>(null);
  const cur = live ?? [lo, hi];
  // follow outside changes (presets, Tozalash)
  useEffect(() => {
    a.set(lo * stepW);
    b.set(hi * stepW);
  }, [lo, hi, stepW, a, b]);
  const top = Math.max(1, ...hist);

  const report = (x: number, y: number, end: boolean) => {
    if (end) { setLive(null); onChange(x, y); } else setLive([x, y]);
  };
  const mk = (which: 0 | 1) => Gesture.Pan()
    .hitSlop({ horizontal: 12, vertical: 14 })
    .onBegin(() => { start.set(which ? b.get() : a.get()); })
    .onUpdate((e) => {
      const v = start.get() + e.translationX;
      if (which) b.set(Math.max(a.get() + stepW, Math.min(track, v)));
      else a.set(Math.max(0, Math.min(b.get() - stepW, v)));
      scheduleOnRN(report, Math.round(a.get() / stepW), Math.round(b.get() / stepW), false);
    })
    .onFinalize(() => {
      const x = Math.round(a.get() / stepW);
      const y = Math.round(b.get() / stepW);
      a.set(x * stepW);
      b.set(y * stepW);
      scheduleOnRN(report, x, y, true);
    });
  const sa = useAnimatedStyle(() => ({ transform: [{ translateX: a.get() }] }));
  const sb = useAnimatedStyle(() => ({ transform: [{ translateX: b.get() }] }));
  const fill = useAnimatedStyle(() => ({ left: a.get() + THUMB / 2, width: b.get() - a.get() }));

  return (
    <View style={{ gap: 6 }}>
      <View style={{ height: 46, flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: THUMB / 2 }}>
        {hist.map((c, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 3 }}>
            {Array.from({ length: Math.min(5, Math.ceil((c / top) * 5)) }, (_, k) => (
              <View key={k} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i >= cur[0] && i < cur[1] ? P.coffee : P.line }} />
            ))}
          </View>
        ))}
      </View>
      <View style={{ height: THUMB, justifyContent: 'center' }}>
        <View style={{ position: 'absolute', left: THUMB / 2, right: THUMB / 2, height: 4, borderRadius: 2, backgroundColor: P.line }} />
        <Animated.View style={[{ position: 'absolute', height: 4, borderRadius: 2, backgroundColor: P.ink }, fill]} />
        {([0, 1] as const).map((w) => (
          <GestureDetector key={w} gesture={mk(w)}>
            <Animated.View
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={w ? t('Eng yuqori narx') : t('Eng past narx')}
              accessibilityValue={{ text: w ? (cur[1] === MAX ? t('istalgan') : t('{n} mln', { n: cur[1] })) : t('{n} mln', { n: cur[0] }) }}
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
              onAccessibilityAction={(e) => {
                const d = e.nativeEvent.actionName === 'increment' ? 1 : -1;
                if (w) onChange(lo, Math.max(lo + 1, Math.min(MAX, hi + d)));
                else onChange(Math.max(0, Math.min(hi - 1, lo + d)), hi);
              }}
              style={[{ position: 'absolute', left: 0, width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: P.white, borderWidth: 2, borderColor: P.ink, boxShadow: '0 2px 6px rgba(46,33,26,.18)' }, w ? sb : sa]}
            />
          </GestureDetector>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 10.5, color: P.meta }}>0</Text>
        <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 10.5, color: P.meta }}>5</Text>
        <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 10.5, color: P.meta }}>{MAX}+</Text>
      </View>
    </View>
  );
}
