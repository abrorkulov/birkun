import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { PhotoSlot, Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api, type DoorQuery } from '@/lib/api';
import { fmt, mln } from '@/lib/format';
import { K } from '@/lib/queries';
import type { Door } from '@/lib/types';
import { useUI } from '@/store/ui';

/* ───────── shared search / filter logic (also used by filters.tsx) ───────── */

export const SORT_NAMES = ['Kam raqobat', 'Eng yangi eshiklar', 'Ish haqi: yuqorisidan'] as const;
const SORTS = ['comp', 'new', 'pay'] as const;
export const CITIES = ['Toshkent', 'Samarqand', 'Rishton', 'Chorvoq'] as const;
const WS = ['YA', 'DU', 'SE', 'CH', 'PA', 'JU', 'SHA'];

/** Next 6 days from today (filter date strip): weekday short, day number, local ISO date. */
export function nextDays(n = 6) {
  const p = (x: number) => String(x).padStart(2, '0');
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return { w: WS[d.getDay()], d: p(d.getDate()), iso: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` };
  });
}

/** ftype 0 both / 1 premium / 2 job; fcity 0 = any (default), else city name in door.city / door.place; iso = door date. */
function matches(d: Door, ftype: number, fcity: number, iso?: string) {
  if (ftype === 1 && d.type !== 'premium') return false;
  if (ftype === 2 && d.type !== 'job') return false;
  if (fcity > 0) {
    const c = (CITIES[fcity] ?? '').toLowerCase();
    if (![d.city, d.place].some((x) => (x || '').toLowerCase().includes(c))) return false;
  }
  if (iso && !d.dates.some((x) => x.iso === iso)) return false;
  return true;
}

function useDebounced<V>(v: V, ms = 250) {
  const [x, setX] = useState(v);
  useEffect(() => {
    const id = setTimeout(() => setX(v), ms);
    return () => clearTimeout(id);
  }, [v, ms]);
  return x;
}

/**
 * Server search (q + sort, same cache key as useDoors) followed by the client-side
 * type / city / date filters. Keeps the previous list while a new query loads.
 */
export function useResults() {
  const { query, ftype, fcity, fdate, fsort } = useUI();
  const q = useDebounced(query.trim());
  const params: DoorQuery = { sort: SORTS[fsort] ?? 'comp' };
  if (q) params.q = q;
  const doors = useQuery({ queryKey: K.doors(params), queryFn: () => api.doors.list(params), placeholderData: keepPreviousData });
  const days = useMemo(() => nextDays(), []);
  const iso = fdate >= 0 ? days[fdate]?.iso : undefined;
  const list = useMemo(() => (doors.data ?? []).filter((d) => matches(d, ftype, fcity, iso)), [doors.data, ftype, fcity, iso]);
  return { doors, list, days };
}

/* ───────── screen ───────── */

/** Screen · Qidiruv natijalari — design-ref/screens.html L100 */
export default function Results() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { query, fsort, setFilters } = useUI();
  const { doors, list } = useResults();

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      {/* search bar */}
      <View style={{ marginTop: 8, marginHorizontal: 22, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Pressable hitSlop={10} onPress={() => { tap(); router.back(); }}>
          <Icon name="arrow-left" size={22} />
        </Pressable>
        <View style={{ flex: 1, height: 46, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, boxShadow: `inset 0 0 0 1px ${C.amber}` }}>
          <TextInput
            value={query}
            onChangeText={(v) => setFilters({ query: v })}
            autoFocus
            placeholder={t('Kasb, usta yoki shahar')}
            placeholderTextColor={C.dim}
            selectionColor={C.amber}
            cursorColor={C.amber}
            returnKeyType="search"
            autoCorrect={false}
            style={{ flex: 1, height: 46, padding: 0, fontFamily: F.sans, fontSize: 15, color: C.ink }}
          />
          {!!query && (
            <Pressable hitSlop={10} onPress={() => { tap(); setFilters({ query: '' }); }}>
              <Icon name="x" size={16} color={C.dim} />
            </Pressable>
          )}
        </View>
        <Pressable onPress={() => { tap(); router.push('/filters?from=results'); }}
          style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 0 0 1px rgba(228,182,115,.3)' }}>
          <Icon name="sliders-horizontal" size={18} color={C.amber} />
        </Pressable>
      </View>

      {/* title + sort */}
      <View style={{ paddingTop: 20, paddingHorizontal: 22, paddingBottom: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink }}>{t('{n} eshik topildi', { n: list.length })}</Text>
        <Pressable hitSlop={8} onPress={() => { tap(); setFilters({ fsort: (fsort + 1) % 3 }); }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Text style={{ fontFamily: F.sans, fontSize: 12, color: C.amber }}>{t(SORT_NAMES[fsort] ?? SORT_NAMES[0])}</Text>
          <Icon name="chevron-down" size={12} color={C.amber} />
        </Pressable>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 30 + ins.bottom }}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
        {!doors.data && (doors.isLoading || doors.error) ? (
          <Status loading={doors.isLoading} error={doors.error} onRetry={() => doors.refetch()} />
        ) : list.length === 0 ? (
          <Text style={{ paddingVertical: 40, fontFamily: F.serifItalic, fontSize: 18, color: C.muted }}>
            {t('Bu filtr boʻyicha eshik yoʻq. Filtrni yumshating.')}
          </Text>
        ) : list.map((d) => <ResultRow key={d.id} d={d} />)}
      </ScrollView>
    </View>
  );
}

function ResultRow({ d }: { d: Door }) {
  const t = useT();
  const prem = d.type === 'premium';
  const pc = prem ? C.amber : C.greenSoft;
  const r1 = prem ? 36 : 3;
  return (
    <Pressable onPress={() => { tap(); router.push(prem ? `/exp/${d.id}` : `/job/${d.id}`); }}
      style={({ pressed }) => ({ flexDirection: 'row', gap: 14, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: C.line, opacity: pressed ? 0.8 : 1 })}>
      <View style={{
        width: 72, height: 98, borderTopLeftRadius: r1, borderTopRightRadius: r1, borderBottomLeftRadius: prem ? 0 : 3, borderBottomRightRadius: prem ? 0 : 3,
        overflow: 'hidden', backgroundColor: C.wood, boxShadow: `inset 0 0 0 1px ${prem ? 'rgba(228,182,115,.45)' : 'rgba(108,192,147,.5)'}`,
      }}>
        <PhotoSlot uri={d.imageUrl} label={d.photoLabel} radius={prem ? 32 : 1} inset={4} small bg={prem ? '#2a221b' : '#1f241f'} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
        <Text numberOfLines={1} style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.62, color: pc }}>
          {t(prem ? 'PREMIUM' : 'ISH KUNI')} · {d.prof}
        </Text>
        <Text style={{ fontFamily: F.serif, fontSize: 18, lineHeight: 19.8, color: C.ink }}>{d.title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 12, color: C.muted }}>{d.master}</Text>
        <View style={{ marginTop: 'auto', flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.mono, fontSize: 11, color: C.dim }}>
            {prem ? t('{n} xat · {d}', { n: d.letters, d: d.dateLabel }) : t('{n} oʻrin boʻsh · {d}', { n: d.free, d: d.dateLabel })}
          </Text>
          <Text style={{ fontFamily: F.monoBold, fontSize: 11, color: pc }}>
            {prem ? mln(d.amount).replace(' soʻm', '') : '+' + fmt(d.amount)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
