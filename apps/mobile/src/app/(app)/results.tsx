import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Icon, type IconName } from '@/components/Icon';
import { Backdrop } from '@/components/v3/Backdrop';
import { Chip, Empty, IconBtn, Skeleton, Status, Tap } from '@/components/v3';
import { tap } from '@/lib/haptics';
import { CITIES, SUGGEST, useRecent } from '@/lib/search';
import { Count, Hit, Kicker, PAD, doorWords, priceShort } from '@/components/v3/discover/parts';
import { MAX, clearAll, useDiscover, useFilterTotal, usePrice } from '@/components/v3/discover/store';
import { weekday } from '@/components/v3/discover/dates';
import { useT } from '@/i18n';
import { useDoors } from '@/lib/queries';
import type { Door } from '@/lib/types';
import { usePrefs } from '@/store/session';
import { useUI } from '@/store/ui';
import { Thumb } from '@/components/v3/disc/Disc';
import { dayText } from '@/components/v3/auth/words';
import { P, TF } from '@/theme/v3';

/** Qidiruv — live search with recent queries, highlighted matches and quick picks. */
export default function Results() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const lang = usePrefs((s) => s.lang);
  const { query, ftype, fcity, fdate, setFilters } = useUI();
  const { doors, list, days, pending } = useDiscover();
  const total = useDoors();
  const nFilters = useFilterTotal();
  const { lo, hi, set: setPrice } = usePrice();
  const recent = useRecent();
  const [refreshing, setRefreshing] = useState(false);
  const q = query.trim();

  const remember = () => recent.push(query);
  const pick = (s: string) => { tap(); setFilters({ query: s }); recent.push(s); };
  const open = (d: Door) => { remember(); router.push(doorWords(d, t).href); };
  const refresh = async () => { setRefreshing(true); await doors.refetch().catch(() => {}); setRefreshing(false); };

  const active: { k: string; label: string; clear: () => void }[] = [];
  if (ftype) active.push({ k: 'type', label: t(ftype === 1 ? 'Premium' : 'Ish kuni'), clear: () => setFilters({ ftype: 0 }) });
  if (fcity) active.push({ k: 'city', label: t(CITIES[fcity] ?? ''), clear: () => setFilters({ fcity: 0 }) });
  if (fdate >= 0 && days[fdate]) active.push({ k: 'date', label: `${weekday(lang, days[fdate].date)}, ${days[fdate].date.getDate()}`, clear: () => setFilters({ fdate: -1 }) });
  if (ftype !== 2 && (lo > 0 || hi < MAX)) active.push({ k: 'price', label: hi < MAX ? t('{a} – {b} mln', { a: lo, b: hi }) : t('{a} mln dan', { a: lo }), clear: () => setPrice(0, MAX) });

  const random = () => {
    const all = total.data ?? [];
    if (all.length) open(all[Math.floor(Math.random() * all.length)]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: P.bone, paddingTop: ins.top + 8 }}>
      <Backdrop kind="city" />
      <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <IconBtn icon="arrow-left" label={t('Orqaga')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/catalog'))} />
        <View style={{ flex: 1, height: 50, borderRadius: 25, borderWidth: 2, borderColor: P.ink, backgroundColor: P.white, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6, gap: 8 }}>
          <Icon name="search" size={17} color={P.ink} />
          <TextInput
            value={query}
            onChangeText={(v) => setFilters({ query: v })}
            onSubmitEditing={remember}
            autoFocus
            placeholder={t('Kasb, usta yoki shahar')}
            placeholderTextColor={P.faint}
            selectionColor={P.coffee}
            cursorColor={P.coffee}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            accessibilityLabel={t('Qidiruv')}
            style={{ flex: 1, minWidth: 0, height: 46, padding: 0, fontFamily: TF.bodyMed, fontSize: 16, color: P.ink, outlineStyle: 'none' } as object}
          />
          {!!query && (
            <Tap onPress={() => setFilters({ query: '' })} label={t('Tozalash')} scale={0.85}
              style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: P.linen }}>
              <Icon name="x" size={14} color={P.ink} />
            </Tap>
          )}
        </View>
        <View>
          <IconBtn icon="sliders-horizontal" tone={nFilters ? 'dark' : 'light'} label={t('Filtr')} onPress={() => router.push('/filters?from=results')} />
          <Count n={nFilters} />
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 20, paddingBottom: 40 + ins.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={P.coffee} colors={[P.coffee]} />}
      >
        {recent.items.length > 0 && (
          <Animated.View entering={FadeIn.duration(200)} style={{ gap: 10, marginBottom: 22 }}>
            <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Kicker>{t('SOʻNGGI QIDIRUVLAR')}</Kicker>
              <Pressable hitSlop={8} onPress={() => { tap(); recent.clear(); }} accessibilityRole="button">
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink2 }}>{t('Tozalash')}</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: PAD, gap: 8 }}>
              {recent.items.map((s) => (
                <View key={s} style={{ height: 40, borderRadius: 20, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, flexDirection: 'row', alignItems: 'center' }}>
                  <Tap onPress={() => pick(s)} label={s} style={{ height: 40, paddingLeft: 14, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Icon name="rotate-ccw" size={13} color={P.meta} />
                    <Text style={{ fontFamily: TF.bodyMed, fontSize: 13, color: P.ink }}>{s}</Text>
                  </Tap>
                  <Pressable hitSlop={8} onPress={() => { tap(); recent.remove(s); }} accessibilityRole="button" accessibilityLabel={t('Oʻchirish')} style={{ paddingLeft: 4, paddingRight: 12, height: 40, justifyContent: 'center' }}>
                    <Icon name="x" size={13} color={P.meta} />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          </Animated.View>
        )}

        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text accessibilityRole="header" style={{ fontFamily: TF.display, fontSize: 24, letterSpacing: -0.6, color: P.ink }}>
            {q || nFilters ? t('Natijalar') : t('Barcha eshiklar')}
          </Text>
          <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.meta }}>
            {doors.data ? `${pending ? '… ' : ''}${list.length} / ${total.data?.length ?? doors.data.length}` : ' '}
          </Text>
        </View>

        {active.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: PAD, gap: 8, paddingTop: 12 }}>
            {active.map((a) => (
              <Tap key={a.k} onPress={a.clear} label={t('{f} filtrini olib tashlash', { f: a.label })}
                style={{ height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: P.ink, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.onDark }}>{a.label}</Text>
                <Icon name="x" size={12} color={P.latte} />
              </Tap>
            ))}
          </ScrollView>
        )}

        <View style={{ paddingHorizontal: PAD, paddingTop: 14 }}>
          {doors.isLoading ? (
            <View style={{ gap: 10 }}>{[0, 1, 2].map((i) => <Skeleton key={i} h={70} r={20} />)}</View>
          ) : doors.error && !doors.data ? (
            <Status error={doors.error} onRetry={() => doors.refetch()} />
          ) : list.length ? (
            <View style={{ borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, overflow: 'hidden' }}>
              {list.map((d, i) => <ResultRow key={d.id} d={d} q={q} first={i === 0} onPress={() => open(d)} i={i} />)}
            </View>
          ) : (
            <Empty scene="search" title={t('Hech narsa topilmadi')}
              text={nFilters ? t('Filtrlar juda tor boʻlishi mumkin') : t('Boshqa soʻz bilan urinib koʻring')}
              action={nFilters ? t('Filtrlarni tozalash') : undefined} onAction={clearAll} />
          )}
        </View>

        {!q && !list.length && !doors.isLoading && (
          <View style={{ paddingHorizontal: PAD, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SUGGEST.map((s) => <Chip key={s} label={t(s)} onPress={() => pick(t(s))} />)}
          </View>
        )}

        <Kicker style={{ paddingHorizontal: PAD, marginTop: 26, marginBottom: 10 }}>{t('TEZ TANLOV')}</Kicker>
        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Quick icon="calendar" title={t('Premium')} text={t('usta yonida bir kun')} onPress={() => setFilters({ ftype: 1 })} on={ftype === 1} />
          <Quick icon="map-pin" title={t('Toshkentda')} text={t('yaqin atrofda')} onPress={() => setFilters({ fcity: 1 })} on={fcity === 1} />
          <Quick icon="banknote" title={t('Ish kuni')} text={t('smena uchun maosh')} onPress={() => setFilters({ ftype: 2 })} on={ftype === 2} />
          <Quick icon="sparkles" title={t('Tasodifiy eshik')} text={t('taqdirga ishonaman')} onPress={random} dark />
        </View>
      </ScrollView>
    </View>
  );
}

function ResultRow({ d, q, first, onPress, i }: { d: Door; q: string; first: boolean; onPress: () => void; i: number }) {
  const t = useT();
  const w = doorWords(d, t);
  const dark = d.type === 'premium';
  const who = d.type === 'premium' ? d.master : d.master || d.place;
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(i, 6) * 30).duration(220)}>
      <Tap onPress={onPress} label={`${w.big} ${w.small}`} scale={0.99}
        style={{ minHeight: 72, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: first ? 0 : 1, borderTopColor: P.lineSoft }}>
        <Thumb door={d} size={48} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text numberOfLines={1}>
            <Hit text={w.big} q={q} style={{ fontFamily: TF.displaySemi, fontSize: 16, color: P.ink }} />
            <Text style={{ fontFamily: TF.displayMed, fontSize: 13, color: P.coffee }}>{' · '}{w.small}</Text>
          </Text>
          <Text numberOfLines={1}>
            <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.ink2 }}>{dayText(d.dateLabel, t)}{' · '}</Text>
            <Hit text={who} q={q} style={{ fontFamily: TF.body, fontSize: 12, color: P.ink2 }} />
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 3 }}>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{priceShort(d, t)}</Text>
          <Text style={{ fontFamily: TF.bodyBold, fontSize: 9.5, letterSpacing: 0.2, color: P.meta }}>{t(dark ? 'PREMIUM' : 'ISH KUNI')}</Text>
        </View>
      </Tap>
    </Animated.View>
  );
}

function Quick({ icon, title, text, onPress, dark, on }: { icon: IconName; title: string; text: string; onPress: () => void; dark?: boolean; on?: boolean }) {
  const fg = dark ? P.onDark : P.ink;
  return (
    <Tap onPress={onPress} label={title} selected={on} scale={0.97}
      style={{ width: '48.4%', minHeight: 84, borderRadius: 20, padding: 14, gap: 8, backgroundColor: dark ? P.ink : P.white, borderWidth: on ? 2 : 0, borderColor: P.ink, boxShadow: dark ? undefined : `0 1px 0 ${P.hairline}` }}>
      <Icon name={icon} size={17} color={dark ? P.latte : P.coffee} />
      <View>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 14, color: fg }}>{title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 11.5, color: dark ? P.onDark3 : P.meta }}>{text}</Text>
      </View>
    </Tap>
  );
}
