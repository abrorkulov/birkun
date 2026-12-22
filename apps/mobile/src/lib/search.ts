/**
 * Search & filter logic shared by Katalog, Results and the Filter sheet.
 * Lives outside src/app so it is not mistaken for a route.
 */
import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, type DoorQuery } from '@/lib/api';
import { K } from '@/lib/queries';
import type { Door } from '@/lib/types';
import { useUI } from '@/store/ui';

export const SORT_NAMES = ['Kam raqobat', 'Eng yangi eshiklar', 'Ish haqi: yuqorisidan'] as const;
export const SORTS = ['comp', 'new', 'pay'] as const;
/** `fcity` index: 0 = any city. */
export const CITIES = ['Hammasi', 'Toshkent', 'Samarqand', 'Rishton', 'Chorvoq'] as const;
/** Catalog chips (`useUI.cat`): 0 all, 1 premium, 2 job, then door tags. */
export const CATS = ['Barchasi', 'Premium', 'Ish kuni', 'Osmon', 'Oshxona', 'Sahna'] as const;
/** Quick searches shown while the query is empty. */
export const SUGGEST = ['Aviatsiya', 'Oshxona', 'Musiqa', 'Non', 'Kofe', 'Kulolchilik'] as const;

const WS = ['YA', 'DU', 'SE', 'CH', 'PA', 'JU', 'SHA'];

/** Next n days from today (filter date strip): weekday short, day number, local ISO date. */
export function nextDays(n = 6, from = new Date()) {
  const p = (x: number) => String(x).padStart(2, '0');
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(from);
    d.setDate(d.getDate() + i);
    return { w: WS[d.getDay()], d: p(d.getDate()), iso: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` };
  });
}

/** Catalog chip test. */
export function inCat(d: Door, cat: number) {
  if (cat === 1) return d.type === 'premium';
  if (cat === 2) return d.type === 'job';
  if (cat > 2) return d.tags.includes(CATS[cat] ?? '');
  return true;
}

/**
 * The city a door is in. Job days are all in Tashkent — their `city` field holds the district
 * (SAMARQAND DARVOZA, CHILONZOR…), which must not be read as a city ("Samarqand" ≠ Samarqand Darvoza).
 */
export function doorCity(d: Pick<Door, 'type' | 'city'>) {
  return d.type === 'job' ? 'toshkent' : (d.city || '').toLowerCase();
}

/** ftype 0 both / 1 premium / 2 job; fcity 0 = any, else a name found in door.city / door.place; iso = door date. */
export function matches(d: Door, ftype: number, fcity: number, iso?: string) {
  if (ftype === 1 && d.type !== 'premium') return false;
  if (ftype === 2 && d.type !== 'job') return false;
  if (fcity > 0 && doorCity(d) !== (CITIES[fcity] ?? '').toLowerCase()) return false;
  if (iso && !d.dates.some((x) => x.iso === iso)) return false;
  return true;
}

/** Premium and job doors interleaved P0, J0, P1, J1… so both kinds show up front. */
export function interleave(list: Door[]) {
  const P = list.filter((d) => d.type === 'premium');
  const J = list.filter((d) => d.type === 'job');
  const out: Door[] = [];
  for (let i = 0; i < Math.max(P.length, J.length); i++) {
    if (P[i]) out.push(P[i]);
    if (J[i]) out.push(J[i]);
  }
  return out;
}

/** How many filter-sheet settings differ from the defaults (badge on the filter button). */
export function useFilterCount() {
  const { ftype, fdate, fcity, fsort } = useUI();
  return (ftype ? 1 : 0) + (fdate >= 0 ? 1 : 0) + (fcity ? 1 : 0) + (fsort ? 1 : 0);
}

export function useDebounced<V>(v: V, ms = 250) {
  const [x, setX] = useState(v);
  useEffect(() => {
    const id = setTimeout(() => setX(v), ms);
    return () => clearTimeout(id);
  }, [v, ms]);
  return x;
}

/**
 * Server search (q + sort; same cache key shape as useDoors) followed by the client-side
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
  return { doors, list, days, q, pending: q !== query.trim() || doors.isFetching };
}

/** Recent searches (device-local, newest first, up to 6). */
type Recent = { items: string[]; push: (q: string) => void; remove: (q: string) => void; clear: () => void };
export const useRecent = create<Recent>()(
  persist(
    (set) => ({
      items: [],
      push: (q) => {
        const s = q.trim().replace(/\s+/g, ' ');
        if (s.length < 2) return;
        set((st) => ({ items: [s, ...st.items.filter((x) => x.toLowerCase() !== s.toLowerCase())].slice(0, 6) }));
      },
      remove: (q) => set((st) => ({ items: st.items.filter((x) => x !== q) })),
      clear: () => set({ items: [] }),
    }),
    { name: 'birkun-recent-search', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
