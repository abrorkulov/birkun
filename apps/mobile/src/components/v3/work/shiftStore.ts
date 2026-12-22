import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Live-shift checklist ticks, kept on the device per ticket: ticketId → indexes into door.plan. */
type S = { done: Record<string, number[]>; toggle: (ticketId: string, i: number) => void };

export const useShift = create<S>()(persist((set) => ({
  done: {},
  toggle: (id, i) => set((s) => {
    const cur = s.done[id] ?? [];
    return { done: { ...s.done, [id]: cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i] } };
  }),
}), { name: 'birkun-shift', storage: createJSONStorage(() => AsyncStorage) }));
