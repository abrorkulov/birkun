import { useSession } from '@/store/session';
import type {
  Booking, Card, ChatMessage, Dispute, Door, Letter, Notification, Order, Quote, SavedDoor, Ticket, User,
} from './types';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8787').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = useSession.getState().token;
  let r: Response;
  try {
    r = await fetch(`${API_URL}/v1${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Internet aloqasi yoʻq');
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && token) useSession.getState().signOut();
    throw new ApiError(r.status, (data as { error?: string }).error || 'Xatolik yuz berdi');
  }
  return data as T;
}

const get = <T>(p: string) => req<T>('GET', p);
const post = <T>(p: string, b: unknown = {}) => req<T>('POST', p, b);
const patch = <T>(p: string, b: unknown) => req<T>('PATCH', p, b);
const put = <T>(p: string, b: unknown = {}) => req<T>('PUT', p, b);
const del = <T>(p: string) => req<T>('DELETE', p);

export type DoorQuery = { type?: 'premium' | 'job'; tag?: string; q?: string; sort?: 'comp' | 'new' | 'pay' };
const qs = (o: Record<string, string | undefined>) => {
  const s = Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join('&');
  return s ? `?${s}` : '';
};

export const api = {
  auth: {
    methods: () => get<{ sms: boolean; telegram: string | null }>('/auth/methods'),
    otp: (phone: string) => post<{ ok: true; ttl: number; devCode?: string }>('/auth/otp', { phone }),
    verify: (b: { phone: string; code: string; name?: string; inviteCode?: string }) =>
      post<{ token: string; user: User; isNew: boolean }>('/auth/verify', b),
  },
  me: {
    get: () => get<User>('/me'),
    update: (b: Partial<Omit<User, 'id' | 'phone' | 'promo' | 'unreadChat' | 'unreadNotif' | 'savedCount' | 'createdAt' | 'inviteCode'>>) => patch<User>('/me', b),
    remove: () => del<{ ok: true }>('/me'),
  },
  doors: {
    list: (q: DoorQuery = {}) => get<Door[]>('/doors' + qs(q)),
    get: (id: string) => get<Door>(`/doors/${id}`),
  },
  letters: {
    list: () => get<Letter[]>('/letters'),
    get: (id: string) => get<Letter>(`/letters/${id}`),
    send: (b: { doorId: string; dateIdx: number; body: string }) => post<Letter>('/letters', b),
    open: (id: string) => post<Letter>(`/letters/${id}/open`),
  },
  cards: {
    list: () => get<Card[]>('/cards'),
    add: (b: { number: string; exp: string }) => post<Card>('/cards', b),
    remove: (id: string) => del<{ ok: true }>(`/cards/${id}`),
  },
  promos: {
    apply: (code: string) => post<{ type: 'chegirma' | 'taklif'; value: number; user: User }>('/promos/apply', { code }),
    remove: () => del<User>('/promos'),
  },
  payments: {
    quote: (letterId: string) => get<Quote>(`/payments/quote/${letterId}`),
    pay: (b: { letterId: string; cardId: string }) => post<{ payment: unknown; ticket: Ticket }>('/payments', b),
  },
  bookings: {
    book: (doorId: string) => post<{ booking: Booking; ticket: Ticket }>('/bookings', { doorId }),
    get: (id: string) => get<Booking>(`/bookings/${id}`),
    cancel: (id: string) => post<{ ok: true }>(`/bookings/${id}/cancel`),
  },
  tickets: {
    list: () => get<Ticket[]>('/tickets'),
    get: (id: string) => get<Ticket>(`/tickets/${id}`),
  },
  orders: { list: () => get<Order[]>('/orders') },
  chat: {
    list: () => get<ChatMessage[]>('/chat'),
    image: (id: string) => get<{ image: string }>(`/chat/${id}/image`),
    send: (text: string, image?: string) => post<ChatMessage>('/chat', image ? { text, image } : { text }),
    seen: () => post<{ ok: true }>('/chat/seen'),
  },
  disputes: {
    list: () => get<Dispute[]>('/disputes'),
    get: (id: string) => get<Dispute>(`/disputes/${id}`),
    create: (b: { orderKind: 'payment' | 'booking'; orderId: string; kind: string; text: string; attachment?: string }) => post<Dispute>('/disputes', b),
    cancel: (id: string) => post<Dispute>(`/disputes/${id}/cancel`),
  },
  saved: {
    list: () => get<SavedDoor[]>('/saved'),
    ids: () => get<string[]>('/saved/ids'),
    add: (doorId: string) => put<{ ok: true; saved: true }>(`/saved/${doorId}`),
    remove: (doorId: string) => del<{ ok: true; saved: false }>(`/saved/${doorId}`),
  },
  notifications: {
    list: () => get<Notification[]>('/notifications'),
    seen: () => post<{ ok: true }>('/notifications/seen'),
  },
};
