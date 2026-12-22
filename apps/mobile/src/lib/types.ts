/** Shapes returned by the BirKun API (apps/api). Dates arrive as ISO strings. */
export type PlanStep = { t: string; n: string };
export type DoorDate = { d: string; m: string; w: string; ws: string; iso: string };

export type Door = {
  id: string;
  type: 'premium' | 'job';
  roman: string;
  prof: string;
  city: string;
  title: string;
  master: string;
  masterShort: string;
  masterSub: string;
  sign: string;
  signSub: string;
  quote: string;
  /** premium: price user pays; job: wage paid to user (so'm) */
  amount: number;
  apps: number;
  /** apps + real letters count */
  letters: number;
  free: number;
  total: number;
  hours: number;
  dateLabel: string;
  dateFull: string;
  startTime: string;
  endTime: string;
  place: string;
  dress: string;
  code: string;
  codeSub: string;
  icon: string;
  photoLabel: string;
  imageUrl: string | null;
  tags: string[];
  plan: PlanStep[];
  dates: DoorDate[];
  endStamp: string;
  endRoman: string;
  deadline: string | null;
  sort: number;
  active: boolean;
  createdAt: string;
};

export type Notif = { reply: boolean; shift: boolean; fresh: boolean; sms: boolean };
export type Priv = { hide: boolean; show: boolean; face: boolean };

export type User = {
  id: string;
  phone: string;
  name: string;
  surname: string;
  city: string;
  profession: string;
  dream: string;
  about: string;
  lang: number;
  notif: Notif;
  priv: Priv;
  mainCardId: string | null;
  payoutCardId: string | null;
  inviteCode: string | null;
  /** the member's own shareable invite code, registered on the server (e.g. DOST-BEKZOD) */
  ownCode?: string | null;
  onboarded: boolean;
  createdAt: string;
  promo: { code: string; type: 'chegirma' | 'taklif'; value: number } | null;
  unreadChat: number;
  /** data: URL of the profile photo, or null */
  avatar: string | null;
  /** onboarding interests (Osmon, Oshxona, Musiqa…) */
  interests?: string[];
  unreadNotif: number;
  savedCount: number;
};

export type LetterStatus = 'sent' | 'reading' | 'accepted' | 'rejected';
export type Letter = {
  id: string;
  userId: string;
  doorId: string;
  dateIdx: number;
  body: string;
  status: LetterStatus;
  verdictBody: string | null;
  priority: boolean;
  decidedAt: string | null;
  openedAt: string | null;
  createdAt: string;
  paid: boolean;
  door: Door;
};

export type Card = { id: string; userId: string; brand: 'Uzcard' | 'Humo' | 'Visa' | 'Click' | string; last4: string; createdAt: string };

export type Ticket = {
  id: string;
  kind: 'premium' | 'job';
  doorId: string;
  letterId: string | null;
  bookingId: string | null;
  dateLabel: string;
  time: string;
  serial: string;
  status: 'active' | 'used' | 'cancelled';
  createdAt: string;
  door: Door;
};

export type Booking = {
  id: string;
  doorId: string;
  status: 'booked' | 'done' | 'cancelled';
  wage: number;
  bonus: number;
  fee: number;
  paidOut: boolean;
  payoutCardId: string | null;
  createdAt: string;
  door: Door;
  receipt: { wage: number; bonus: number; fee: number; total: number };
};

export type Quote = { lines: { k: string; v: number }[]; discount: number; promoCode: string | null; total: number };

export type Order = {
  kind: 'payment' | 'booking';
  id: string;
  doorId: string;
  title: string;
  sub: string;
  amount: number;
  cardId: string | null;
  status: string;
  createdAt: string;
};

export type ChatMessage = { id: string; userId: string; from: 'user' | 'admin' | 'system'; text: string; image?: string | null; hasImage?: boolean; createdAt: string };

export type DisputeStatus = 'yangi' | 'korib' | 'qaytarildi' | 'qisman' | 'kochirildi' | 'tolandi' | 'rad' | 'bekor';
export type Dispute = {
  id: string;
  orderKind: 'payment' | 'booking';
  orderId: string;
  title: string;
  kind: string;
  amount: number;
  text: string;
  status: DisputeStatus;
  log: { at: string; t: string; iso?: string }[];
  attachment?: string | null;
  createdAt: string;
};

export type SavedDoor = Door & { savedAt: string };

/** Derived feed item (apps/api/src/routes/social.ts). `key` + `params` are translated in the app. */
export type Notification = {
  id: string;
  kind: 'letter' | 'verdict' | 'ticket' | 'chat' | 'dispute' | 'door' | 'shift';
  key: string;
  params: Record<string, string | number>;
  body?: string;
  at: string;
  link: string | null;
  tone: 'amber' | 'green' | 'red' | 'neutral';
  unread: boolean;
};
