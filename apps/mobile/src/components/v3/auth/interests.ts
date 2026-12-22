/**
 * Onboarding interests. Picked before login they wait here (persisted) and are sent with
 * PATCH /me {interests} once a token exists (after SMS verify or on the anketa).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '@/lib/api';
import { K, queryClient } from '@/lib/queries';
import { useSession } from '@/store/session';
import type { Door, User } from '@/lib/types';

/** Uzbek keys (stored on the server as is; shown through t()). Door tags use the same words. */
export const INTERESTS = ['Osmon', 'Oshxona', 'Musiqa', 'Hunarmandchilik', 'Atirlar', 'Sahna', 'Texnika', 'Sport', 'Tabiat'] as const;

type S = { picks: string[]; pending: boolean; set: (picks: string[], pending: boolean) => void };

export const useInterests = create<S>()(
  persist(
    (set) => ({ picks: [], pending: false, set: (picks, pending) => set({ picks, pending }) }),
    { name: 'birkun-interests', storage: createJSONStorage(() => AsyncStorage), partialize: (s) => ({ picks: s.picks, pending: s.pending }) },
  ),
);

/** Save picks: straight to the API when signed in, otherwise keep them for later. */
export async function saveInterests(picks: string[]) {
  const token = !!useSession.getState().token;
  // An empty choice before login must not wipe what an existing member chose earlier.
  useInterests.getState().set(picks, token || picks.length > 0);
  if (token) await flushInterests();
}

/** Send pending picks (no-op when nothing is pending or there is no token). Never throws. */
export async function flushInterests() {
  if (!useInterests.persist.hasHydrated()) await useInterests.persist.rehydrate();
  const { picks, pending } = useInterests.getState();
  if (!pending || !useSession.getState().token) return;
  try {
    const u = await api.me.update({ interests: picks });
    settleInterests(u);
    queryClient.setQueryData(K.me, u);
  } catch {
    // stays pending: retried by the anketa's own PATCH or on the next app start
  }
}

/**
 * After a PATCH that carried the picks. If the server echoes interests it owns them now: forget the
 * local copy so the next account on this phone starts clean. An API build that does not store
 * interests yet drops the field silently; then keep the picks locally (for ranking), not pending.
 */
export function settleInterests(u: User) {
  const s = useInterests.getState();
  s.set(Array.isArray(u.interests) ? [] : s.picks, false);
}

/** Extra words per interest that hint a door matches even without the tag. */
const HINTS: Record<string, string[]> = {
  Osmon: ['aviat', 'aeroport', 'bort', 'uchuv', 'kapitan'],
  Oshxona: ['oshxona', 'cuisine', 'non', 'kofe', 'barista', 'shef', 'taom'],
  Musiqa: ['orkestr', 'dirij', 'musiq', 'maestro'],
  Hunarmandchilik: ['kulol', 'hunarmand', 'charx', 'usta'],
  Atirlar: ['parfyum', 'atir', 'nota'],
  Sahna: ['sahna', 'orkestr', 'teatr', 'dirij'],
  Texnika: ['texnik', 'muhandis', 'aeroport'],
  Sport: ['sport', 'trener'],
  Tabiat: ['tabiat', 'bogʻ', 'dala', 'ferma'],
};

/** How well a door fits the interests (tags count double). */
export function doorScore(d: Door, interests: string[]) {
  const hay = `${d.prof} ${d.title} ${d.masterShort}`.toLowerCase();
  let s = 0;
  for (const i of interests) {
    if (d.tags?.includes(i)) s += 2;
    if ((HINTS[i] ?? []).some((w) => hay.includes(w))) s += 1;
  }
  return s;
}

/** Top `n` active doors for these interests (stable: ties keep API order). */
export function rankDoors(doors: Door[], interests: string[], n = 3) {
  return doors
    .filter((d) => d.active !== false && (d.type === 'premium' || d.free > 0))
    .map((d, i) => ({ d, i, s: doorScore(d, interests) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, n)
    .map((x) => x.d);
}

/** Interests of the signed-in user, falling back to the local picks. */
export const interestsOf = (u: User | undefined, local: string[]) => (u?.interests?.length ? u.interests : local);
