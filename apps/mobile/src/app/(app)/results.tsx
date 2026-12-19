import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Empty, IconBtn, Press, SkeletonList } from '@/components/kit';
import { PhotoSlot, Radio, Status, tap } from '@/components/ui';
import { SaveBtn, openDoor } from '@/components/catalog/DoorCard';
import { CITIES, SORT_NAMES, SUGGEST, useFilterCount, useRecent, useResults } from '@/components/catalog/search';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { fmt, mln } from '@/lib/format';
import type { Door } from '@/lib/types';
import { useUI } from '@/store/ui';

/** Screen · Qidiruv natijalari — design-ref/screens.html L100 */
export default function Results() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { query, fsort, ftype, fcity, fdate, setFilters, clearFilters } = useUI();
  const { doors, list, days, pending } = useResults();
  const nFilters = useFilterCount();
  const recent = useRecent();
  const [sortOpen, setSortOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const q = query.trim();
  const searching = !!q || nFilters > 0;
  const remember = () => recent.push(query);
  const pick = (s: string) => { tap(); setFilters({ query: s }); recent.push(s); };
  const open = (d: Door) => { remember(); openDoor(d); };
  const refresh = async () => { setRefreshing(true); await doors.refetch().catch(() => {}); setRefreshing(false); };

  /** active filters as removable chips under the count line */
  const active: { k: string; label: string; clear: () => void }[] = [];
  if (ftype) active.push({ k: 'type', label: t(ftype === 1 ? 'Premium' : 'Ish kuni'), clear: () => setFilters({ ftype: 0 }) });
  if (fcity) active.push({ k: 'city', label: t(CITIES[fcity] ?? ''), clear: () => setFilters({ fcity: 0 }) });
  if (fdate >= 0 && days[fdate]) active.push({ k: 'date', label: `${t(days[fdate].w)} ${days[fdate].d}`, clear: () => setFilters({ fdate: -1 }) });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      {/* search bar */}
      <View style={{ marginTop: 8, paddingHorizontal: 20, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <IconBtn icon="arrow-left" onPress={() => (router.canGoBack() ? router.back() : router.replace('/catalog'))} label={t('Orqaga')} />
        <View style={{
          flex: 1, height: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 6,
          borderRadius: R.md, borderWidth: 1, borderColor: C.amber, backgroundColor: 'rgba(23,17,14,.7)',
        }}>
          <Icon name="search" size={16} color={C.amber} />
          <TextInput
            value={query}
            onChangeText={(v) => setFilters({ query: v })}
            onSubmitEditing={remember}
            autoFocus
            placeholder={t('Kasb, usta yoki shahar')}
            placeholderTextColor={C.dim}
            selectionColor={C.amber}
            cursorColor={C.amber}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            style={{ flex: 1, height: 44, padding: 0, fontFamily: F.sans, fontSize: 15, color: C.ink, outlineStyle: 'none' } as object}
          />
          {!!query && (
            <Press onPress={() => setFilters({ query: '' })} hitSlop={8} scale={0.85} accessibilityLabel={t('Tozalash')}
              style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(241,231,216,.08)' }}>
              <Icon name="x" size={14} color={C.muted} />
            </Press>
          )}
        </View>
        <View>
          <IconBtn icon="sliders-horizontal" color={C.amber} active={nFilters > 0} onPress={() => router.push('/filters?from=results')} label={t('Filtr')} />
          {nFilters > 0 && (
            <View pointerEvents="none" style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: C.amber, borderWidth: 2, borderColor: C.bg }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 9, color: C.onAmber }}>{nFilters}</Text>
            </View>
          )}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 30 + ins.bottom, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.amber} colors={[C.amber]} progressBackgroundColor={C.surface} />}
      >
        {/* empty query: recent + suggestions */}
        {!searching && (
          <Animated.View entering={FadeIn.duration(200)} style={{ paddingTop: 22, paddingHorizontal: 22, gap: 22 }}>
            {recent.items.length > 0 && (
              <View style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.dim }}>{t('SOʻNGGI QIDIRUVLAR')}</Text>
                  <Pressable hitSlop={8} onPress={() => { tap(); recent.clear(); }}>
                    <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.amber }}>{t('Tozalash')}</Text>
                  </Pressable>
                </View>
                {recent.items.map((s) => (
                  <Press key={s} onPress={() => pick(s)} scale={0.98}
                    style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
                    <Icon name="search" size={14} color={C.dim} />
                    <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.sans, fontSize: 15, color: C.ink }}>{s}</Text>
                    <Pressable hitSlop={10} onPress={() => { tap(); recent.remove(s); }} accessibilityLabel={t('Oʻchirish')}>
                      <Icon name="x" size={14} color={C.dim} />
                    </Pressable>
                  </Press>
                ))}
              </View>
            )}
            <View style={{ gap: 12 }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.dim }}>{t('TEZ QIDIRUV')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {SUGGEST.map((s) => (
                  <Press key={s} onPress={() => pick(s)} scale={0.95}
                    style={{ height: 36, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 18, borderWidth: 1, borderColor: C.amberRing, backgroundColor: 'rgba(228,182,115,.06)' }}>
                    <Icon name="search" size={12} color={C.amber} />
                    <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.amberSoft }}>{t(s)}</Text>
                  </Press>
                ))}
              </View>
            </View>
            <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.dim }}>{t('BARCHA ESHIKLAR')}</Text>
          </Animated.View>
        )}

        {/* count + sort */}
        <View style={{ paddingTop: searching ? 18 : 10, paddingHorizontal: 22, paddingBottom: 4, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink }}>
              {doors.data ? t('{n} eshik topildi', { n: list.length }) : ' '}
            </Text>
            {pending && doors.data && <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>…</Text>}
          </View>
          <Pressable hitSlop={8} onPress={() => { tap(); setSortOpen((v) => !v); }} accessibilityLabel={t('SARALASH')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5, height: 32, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1, borderColor: sortOpen ? C.amber : C.amberRing }}>
            <Text numberOfLines={1} style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.amber }}>{t(SORT_NAMES[fsort] ?? SORT_NAMES[0])}</Text>
            <View style={{ transform: [{ rotate: sortOpen ? '180deg' : '0deg' }] }}><Icon name="chevron-down" size={12} color={C.amber} /></View>
          </Pressable>
        </View>

        {sortOpen && (
          <Animated.View entering={FadeIn.duration(160)} style={{
            marginHorizontal: 22, marginTop: 8, paddingVertical: 4, borderRadius: R.md,
            backgroundColor: '#1a1410', borderWidth: 1, borderColor: C.amberRing,
          }}>
            {SORT_NAMES.map((n, i) => (
              <Pressable key={n} onPress={() => { tap(); setFilters({ fsort: i }); setSortOpen(false); }}
                style={({ pressed }) => ({
                  height: 46, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                  borderTopWidth: i ? 1 : 0, borderTopColor: C.line, backgroundColor: pressed ? 'rgba(228,182,115,.08)' : 'transparent',
                })}>
                <Text style={{ fontFamily: i === fsort ? F.sansBold : F.sans, fontSize: 14, color: i === fsort ? C.amber : C.ink }}>{t(n)}</Text>
                <Radio on={i === fsort} />
              </Pressable>
            ))}
          </Animated.View>
        )}

        {active.length > 0 && (
          <View style={{ paddingHorizontal: 22, paddingTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {active.map((a) => (
              <Press key={a.k} onPress={a.clear} scale={0.95} accessibilityLabel={t('Oʻchirish')}
                style={{ height: 30, paddingLeft: 12, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 15, backgroundColor: 'rgba(228,182,115,.14)', borderWidth: 1, borderColor: C.amberRing45 }}>
                <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.amberSoft }}>{a.label}</Text>
                <Icon name="x" size={12} color={C.amber} />
              </Press>
            ))}
          </View>
        )}

        <View style={{ paddingHorizontal: 22, paddingTop: 6, flex: 1 }}>
          {doors.isLoading && !doors.data ? (
            <SkeletonList rows={4} style={{ paddingHorizontal: 0, paddingTop: 14 }} />
          ) : doors.error && !doors.data ? (
            <Status error={doors.error} onRetry={() => doors.refetch()} />
          ) : list.length === 0 ? (
            <Empty
              icon="search"
              title={t('Hech narsa topilmadi')}
              text={q ? t('“{q}” boʻyicha eshik yoʻq. Boshqa soʻz yoki filtrni sinab koʻring.', { q }) : t('Bu filtr boʻyicha eshik yoʻq. Filtrni yumshating.')}
              action={t('FILTRLARNI TOZALASH')}
              onAction={() => { clearFilters(); setFilters({ query: '' }); }}
            />
          ) : list.map((d, i) => (
            <Animated.View key={d.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)}>
              <ResultRow d={d} onPress={() => open(d)} />
            </Animated.View>
          ))}
        </View>
      </ScrollView>

    </View>
  );
}

function ResultRow({ d, onPress }: { d: Door; onPress: () => void }) {
  const t = useT();
  const prem = d.type === 'premium';
  const pc = prem ? C.amber : C.greenSoft;
  const r1 = prem ? 36 : 4;
  return (
    <View>
    <Press onPress={onPress} scale={0.98} accessibilityLabel={d.title}
      style={{ flexDirection: 'row', gap: 14, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: C.line }}>
      <View style={{
        width: 74, height: 100, borderTopLeftRadius: r1, borderTopRightRadius: r1, borderBottomLeftRadius: prem ? 2 : 4, borderBottomRightRadius: prem ? 2 : 4,
        overflow: 'hidden', backgroundColor: C.wood, boxShadow: `inset 0 0 0 1px ${prem ? 'rgba(228,182,115,.45)' : 'rgba(108,192,147,.5)'}`,
      }}>
        <PhotoSlot uri={d.imageUrl} label={d.photoLabel} radius={prem ? 32 : 2} inset={4} small door={d} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <View style={{ gap: 4, paddingRight: 38 }}>
          <Text numberOfLines={1} style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.62, color: pc }}>
            {t(prem ? 'PREMIUM' : 'ISH KUNI')} · {d.prof}
          </Text>
          <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 18, lineHeight: 20, color: C.ink }}>{d.title}</Text>
        </View>
        <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 12, color: C.muted }}>{d.master}</Text>
        <View style={{ marginTop: 'auto', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
          <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.mono, fontSize: 11, color: C.dim }}>
            {prem ? t('{n} xat · {d}', { n: d.letters, d: d.dateLabel }) : t('{n} oʻrin boʻsh · {d}', { n: d.free, d: d.dateLabel })}
          </Text>
          <Text numberOfLines={1} style={{ flexShrink: 0, fontFamily: F.monoBold, fontSize: 12, color: pc }}>{prem ? mln(d.amount).replace(' soʻm', '') : '+' + fmt(d.amount)}</Text>
        </View>
      </View>
    </Press>
    <SaveBtn doorId={d.id} size={30} style={{ position: 'absolute', top: 14, right: 0 }} />
    </View>
  );
}
