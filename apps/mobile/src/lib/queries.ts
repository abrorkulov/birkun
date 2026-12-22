import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useT } from '@/i18n';
import { useSession } from '@/store/session';
import { useUI } from '@/store/ui';
import { api, ApiError, type DoorQuery } from './api';
import type { Door, Letter } from './types';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: (n, e) => !(e instanceof ApiError && e.status < 500 && e.status > 0) && n < 2 },
  },
});

/** Query keys in one place so mutations can invalidate precisely. */
export const K = {
  me: ['me'] as const,
  authMethods: ['auth-methods'] as const,
  doors: (q: DoorQuery = {}) => ['doors', q] as const,
  door: (id: string) => ['door', id] as const,
  letters: ['letters'] as const,
  letter: (id: string) => ['letter', id] as const,
  cards: ['cards'] as const,
  tickets: ['tickets'] as const,
  ticket: (id: string) => ['ticket', id] as const,
  booking: (id: string) => ['booking', id] as const,
  orders: ['orders'] as const,
  chat: ['chat'] as const,
  disputes: ['disputes'] as const,
  dispute: (id: string) => ['dispute', id] as const,
  quote: (letterId: string) => ['quote', letterId] as const,
  saved: ['saved'] as const,
  savedIds: ['saved', 'ids'] as const,
  notifications: ['notifications'] as const,
};

const authed = () => !!useSession.getState().token;

/** Ways to receive the sign-in code. Prefetched on the splash so the button does not change under the finger. */
export const authMethodsQuery = { queryKey: K.authMethods, queryFn: api.auth.methods, staleTime: 5 * 60_000 };
export const useAuthMethods = () => useQuery(authMethodsQuery);

export const useMe = () => useQuery({ queryKey: K.me, queryFn: api.me.get, enabled: authed() });
export const useDoors = (q: DoorQuery = {}) => useQuery({ queryKey: K.doors(q), queryFn: () => api.doors.list(q) });
/** One door. A list that already holds it fills the page at once while the fresh copy loads. */
export const useDoor = (id: string) => {
  const qc = useQueryClient();
  return useQuery({
    queryKey: K.door(id), queryFn: () => api.doors.get(id), enabled: !!id,
    placeholderData: () => qc.getQueriesData<Door[]>({ queryKey: ['doors'] }).flatMap(([, list]) => list ?? []).find((d) => d.id === id),
  });
};
export const useLetters = () => useQuery({ queryKey: K.letters, queryFn: api.letters.list, enabled: authed() });
export const useLetter = (id: string) => useQuery({ queryKey: K.letter(id), queryFn: () => api.letters.get(id), enabled: !!id });
export const useCards = () => useQuery({ queryKey: K.cards, queryFn: api.cards.list, enabled: authed() });
export const useTickets = () => useQuery({ queryKey: K.tickets, queryFn: api.tickets.list, enabled: authed() });
export const useTicket = (id: string) => useQuery({ queryKey: K.ticket(id), queryFn: () => api.tickets.get(id), enabled: !!id });
export const useBooking = (id: string) => useQuery({ queryKey: K.booking(id), queryFn: () => api.bookings.get(id), enabled: !!id });
export const useOrders = () => useQuery({ queryKey: K.orders, queryFn: api.orders.list, enabled: authed() });
export const useChat = () => useQuery({
  queryKey: K.chat,
  queryFn: api.chat.list,
  enabled: authed(),
  refetchInterval: 15_000,
  refetchIntervalInBackground: false,
});
export const useDisputes = () => useQuery({ queryKey: K.disputes, queryFn: api.disputes.list, enabled: authed() });
export const useDispute = (id: string) => useQuery({ queryKey: K.dispute(id), queryFn: () => api.disputes.get(id), enabled: !!id });
export const useQuote = (letterId: string) => useQuery({ queryKey: K.quote(letterId), queryFn: () => api.payments.quote(letterId), enabled: !!letterId });

export const useSaved = () => useQuery({ queryKey: K.saved, queryFn: api.saved.list, enabled: authed() });
export const useSavedIds = () => useQuery({ queryKey: K.savedIds, queryFn: api.saved.ids, enabled: authed() });
export const useNotifications = () => useQuery({ queryKey: K.notifications, queryFn: api.notifications.list, enabled: authed(), refetchInterval: 60_000 });

/**
 * Bookmark toggle with an optimistic update of the id list (the icon flips at once),
 * rolled back if the request fails. Returns [isSaved, toggle].
 */
export function useSaveToggle(doorId: string) {
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const t = useT();
  const ids = useSavedIds();
  const isSaved = !!ids.data?.includes(doorId);
  const m = useMutation({
    mutationFn: async (next: boolean): Promise<unknown> => (next ? api.saved.add(doorId) : api.saved.remove(doorId)),
    onMutate: async (next: boolean) => {
      await qc.cancelQueries({ queryKey: K.savedIds });
      const prev = qc.getQueryData<string[]>(K.savedIds) ?? [];
      qc.setQueryData<string[]>(K.savedIds, next ? [...prev.filter((x) => x !== doorId), doorId] : prev.filter((x) => x !== doorId));
      return { prev };
    },
    onError: (e, _n, ctx) => {
      if (ctx) qc.setQueryData(K.savedIds, ctx.prev);
      say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
    },
    onSuccess: (_r, next) => say(t(next ? 'Saqlanganlarga qoʻshildi' : 'Saqlanganlardan olib tashlandi')),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: K.saved });
      qc.invalidateQueries({ queryKey: K.me });
    },
  });
  return [isSaved, () => { if (!m.isPending) m.mutate(!isSaved); }] as const;
}

/** Mutation helper: shows API error text as a toast; invalidates given keys on success. */
export function useAct<A, R>(fn: (a: A) => Promise<R>, invalidate: readonly (readonly unknown[])[] = []) {
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const t = useT();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => invalidate.forEach((k) => qc.invalidateQueries({ queryKey: k })),
    onError: (e) => say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi')),
  });
}

/** Letter helpers shared by Home, Mail, Verdict. */
export const isDecided = (l: Letter) => l.status === 'accepted' || l.status === 'rejected';
/** The newest verdict envelope not opened yet (drives "YANGI · OCHILMAGAN" on Home & tab badge). */
export const unopened = (ls: Letter[] = []) => ls.find((l) => isDecided(l) && !l.openedAt) ?? null;
