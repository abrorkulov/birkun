import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Ephemeral UI state shared across screens (not persisted):
 * toast, home mode, catalog/filter selections, letter draft.
 */
export type Ask = {
  title: string;
  body?: string;
  ok: string;
  cancel?: string;
  /** red confirm button for destructive actions */
  danger?: boolean;
  onOk: () => void;
};

type UI = {
  toast: string;
  say: (t: string) => void;

  /** Global confirmation sheet (works the same on iOS, Android and web — Alert.alert is a no-op on web). */
  ask: Ask | null;
  confirm: (a: Ask) => void;
  closeAsk: () => void;

  homeMode: 'premium' | 'job';
  homeIdx: number;
  setHome: (p: Partial<Pick<UI, 'homeMode' | 'homeIdx'>>) => void;

  cat: number; // catalog chip: 0 all, 1 premium, 2 job, 3 Osmon, 4 Oshxona, 5 Sahna
  setCat: (c: number) => void;

  // search + filters
  query: string;
  ftype: number; // 0 both, 1 premium, 2 job
  fdate: number;
  fcity: number; // 0 = any city (Hammasi)
  fsort: number; // 0 comp, 1 new, 2 pay
  setFilters: (p: Partial<Pick<UI, 'query' | 'ftype' | 'fdate' | 'fcity' | 'fsort'>>) => void;
  clearFilters: () => void;

  // premium flow draft: door → date → letter
  draftDate: Record<string, number>;
  draftLetter: Record<string, string>;
  setDraftDate: (doorId: string, i: number) => void;
  setDraftLetter: (doorId: string, text: string) => void;
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useUI = create<UI>()(persist((set) => ({
  toast: '',
  say: (toast) => {
    clearTimeout(toastTimer);
    set({ toast });
    toastTimer = setTimeout(() => set({ toast: '' }), 2000);
  },
  ask: null,
  confirm: (ask) => set({ ask }),
  closeAsk: () => set({ ask: null }),
  homeMode: 'premium',
  homeIdx: 0,
  setHome: (p) => set(p),
  cat: 0,
  setCat: (cat) => set({ cat }),
  query: '',
  ftype: 0,
  fdate: -1,
  fcity: 0,
  fsort: 0,
  setFilters: (p) => set(p),
  clearFilters: () => set({ ftype: 0, fdate: -1, fcity: 0, fsort: 0 }),
  draftDate: {},
  draftLetter: {},
  setDraftDate: (id, i) => set((s) => ({ draftDate: { ...s.draftDate, [id]: i } })),
  setDraftLetter: (id, text) => set((s) => ({ draftLetter: { ...s.draftLetter, [id]: text } })),
}), {
  // Only the letter drafts survive an app restart; everything else here is per-session UI state.
  name: 'birkun-drafts',
  storage: createJSONStorage(() => AsyncStorage),
  partialize: (s) => ({ draftDate: s.draftDate, draftLetter: s.draftLetter }),
}));
