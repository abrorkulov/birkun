/** Discovery state that lives only on this phone: the price range and the doors being watched. */
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CITIES, SORT_NAMES, matches, useFilterCount, useResults } from '@/components/catalog/search';
import type { Door } from '@/lib/types';
import { useUI } from '@/store/ui';
import { nextIsoDays } from './dates';

/** Price scale of the filter sheet, in mln; the right end means "no upper limit". */
export const MAX = 10;

type Price = { lo: number; hi: number; set: (lo: number, hi: number) => void };
export const usePrice = create<Price>()((set) => ({ lo: 0, hi: MAX, set: (lo, hi) => set({ lo, hi }) }));

/** The server knows three sorts; the fourth one is done here. */
export const SORT_ALL = [...SORT_NAMES, 'Eng yaqin sana'] as const;
export const DAYS = 7;

/** A price range narrows premium doors only (job days pay you). */
export const inPrice = (d: Pick<Door, 'type' | 'amount'>, lo: number, hi: number) =>
  d.type !== 'premium' || (d.amount >= lo * 1e6 && (hi >= MAX || d.amount <= hi * 1e6));

/** Is the price range narrowed and does it apply to the chosen kind? */
const priced = (lo: number, hi: number, ftype: number) => ftype !== 2 && (lo > 0 || hi < MAX);

/** `useResults()` plus the parts it does not know: 7th day, price range, nearest-date sort. */
export function useDiscover() {
  const r = useResults();
  const { ftype, fcity, fdate, fsort, query } = useUI();
  const { lo, hi } = usePrice();
  const days = useMemo(() => nextIsoDays(DAYS), []);
  const iso = fdate >= 0 ? days[fdate]?.iso : undefined;
  const list = useMemo(() => {
    const l = (r.doors.data ?? []).filter((d) => matches(d, ftype, fcity, iso) && inPrice(d, lo, hi));
    const next = (d: Door) => d.dates.map((x) => x.iso).filter((x) => x >= days[0].iso).sort()[0] ?? '9';
    return fsort === 3 ? [...l].sort((a, b) => (next(a) < next(b) ? -1 : next(a) > next(b) ? 1 : 0)) : l;
  }, [r.doors.data, ftype, fcity, iso, lo, hi, fsort, days]);
  return { doors: r.doors, list, days, q: r.q, query, pending: r.pending };
}

export function useFilterTotal() {
  const n = useFilterCount();
  const ftype = useUI((s) => s.ftype);
  const { lo, hi } = usePrice();
  return n + (priced(lo, hi, ftype) ? 1 : 0);
}

export function clearAll() {
  useUI.getState().clearFilters();
  usePrice.getState().set(0, MAX);
}

export const cityOf = (d: Door) => CITIES.findIndex((c, i) => i > 0 && matches(d, 0, i));

/** What a door cost / how many places it had when the watch was switched on. */
type Watch = { amount: number; free: number; at: number };
type Watches = { items: Record<string, Watch>; toggle: (d: Door) => void; drop: (id: string) => void };
export const useWatches = create<Watches>()(
  persist(
    (set) => ({
      items: {},
      toggle: (d) => set((s) => {
        const items = { ...s.items };
        if (items[d.id]) delete items[d.id];
        else items[d.id] = { amount: d.amount, free: d.free, at: Date.now() };
        return { items };
      }),
      drop: (id) => set((s) => { const items = { ...s.items }; delete items[id]; return { items }; }),
    }),
    { name: 'birkun-watches', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
