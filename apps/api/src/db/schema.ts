import {
  pgTable, text, uuid, integer, boolean, timestamp, jsonb, pgEnum, index, uniqueIndex, serial,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const doorType = pgEnum('door_type', ['premium', 'job']);
export const letterStatus = pgEnum('letter_status', ['sent', 'reading', 'accepted', 'rejected']);
export const ticketKind = pgEnum('ticket_kind', ['premium', 'job']);
export const ticketStatus = pgEnum('ticket_status', ['active', 'used', 'cancelled']);
export const chatFrom = pgEnum('chat_from', ['user', 'admin', 'system']);
export const disputeStatus = pgEnum('dispute_status', [
  'yangi', 'korib', 'qaytarildi', 'qisman', 'kochirildi', 'tolandi', 'rad', 'bekor',
]);
export const promoType = pgEnum('promo_type', ['chegirma', 'taklif']);

export type Notif = { reply: boolean; shift: boolean; fresh: boolean; sms: boolean };
export type Priv = { hide: boolean; show: boolean; face: boolean };
export type PlanStep = { t: string; n: string };
/** Premium date option: day, month (short, uppercase), weekday full, weekday short, ISO date */
export type DoorDate = { d: string; m: string; w: string; ws: string; iso: string };
/** `at` is the display stamp ("12-noy 14:05"), `iso` the machine time (added later, optional on old rows). */
export type LogEntry = { at: string; t: string; iso?: string };

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  phone: text('phone').notNull(),
  name: text('name').notNull().default(''),
  surname: text('surname').notNull().default(''),
  city: text('city').notNull().default('Toshkent'),
  /** Secret: visible only to the secretariat, never to masters */
  profession: text('profession').notNull().default(''),
  dream: text('dream').notNull().default(''),
  about: text('about').notNull().default(''),
  lang: integer('lang').notNull().default(0),
  notif: jsonb('notif').$type<Notif>().notNull().default({ reply: true, shift: true, fresh: true, sms: false }),
  priv: jsonb('priv').$type<Priv>().notNull().default({ hide: true, show: true, face: true }),
  payoutCardId: uuid('payout_card_id'),
  mainCardId: uuid('main_card_id'),
  inviteCode: text('invite_code'),
  /** The member's own invite code (a 'taklif' promo they can share), e.g. DOST-BEKZOD */
  ownCode: text('own_code'),
  role: text('role').notNull().default('user'),
  chatSeenAt: timestamp('chat_seen_at', { withTimezone: true }),
  notifSeenAt: timestamp('notif_seen_at', { withTimezone: true }),
  /** Small profile photo as a data: URL (JPEG, ≤ ~150 KB after client-side resize) */
  avatar: text('avatar'),
  /** Interests picked in onboarding (Osmon, Oshxona, Musiqa…): personalise the home deck and new-door alerts */
  interests: jsonb('interests').$type<string[]>().notNull().default([]),
  onboarded: boolean('onboarded').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => [uniqueIndex('users_phone_idx').on(t.phone), uniqueIndex('users_own_code_idx').on(t.ownCode)]);

export const otpCodes = pgTable('otp_codes', {
  id: serial('id').primaryKey(),
  phone: text('phone').notNull(),
  codeHash: text('code_hash').notNull(),
  attempts: integer('attempts').notNull().default(0),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('otp_phone_idx').on(t.phone)]);

/** Atomic fixed-window limits shared across serverless instances. */
export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull().default(0),
  resetAt: timestamp('reset_at', { withTimezone: true }).notNull(),
});

/** A "door": either a Premium experience (user pays) or a Job day (user gets paid). */
export const doors = pgTable('doors', {
  id: text('id').primaryKey(), // short key e.g. 'avi', 'non'
  type: doorType('type').notNull(),
  roman: text('roman').notNull(),
  prof: text('prof').notNull(),
  city: text('city').notNull().default('TOSHKENT'),
  title: text('title').notNull(),
  master: text('master').notNull(),
  masterShort: text('master_short').notNull(),
  masterSub: text('master_sub').notNull(),
  sign: text('sign').notNull().default(''),
  signSub: text('sign_sub').notNull().default(''),
  quote: text('quote').notNull().default(''),
  /** Premium: price user pays, so'm. Job: wage paid to user, so'm. */
  amount: integer('amount').notNull(),
  /** Premium: base number of letters received */
  apps: integer('apps').notNull().default(0),
  /** Job: free / total seats, shift hours */
  free: integer('free').notNull().default(0),
  total: integer('total').notNull().default(0),
  hours: integer('hours').notNull().default(0),
  dateLabel: text('date_label').notNull(),
  dateFull: text('date_full').notNull().default(''),
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  place: text('place').notNull(),
  dress: text('dress').notNull(),
  code: text('code').notNull(),
  codeSub: text('code_sub').notNull(),
  icon: text('icon').notNull(),
  photoLabel: text('photo_label').notNull(),
  imageUrl: text('image_url'),
  tags: jsonb('tags').$type<string[]>().notNull().default([]),
  plan: jsonb('plan').$type<PlanStep[]>().notNull().default([]),
  dates: jsonb('dates').$type<DoorDate[]>().notNull().default([]),
  /** Job: ticket end stamp texts */
  endStamp: text('end_stamp').notNull().default(''),
  endRoman: text('end_roman').notNull().default(''),
  /** Premium: when letter collection closes (countdown on Home) */
  deadline: timestamp('deadline', { withTimezone: true }),
  sort: integer('sort').notNull().default(0),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const letters = pgTable('letters', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  doorId: text('door_id').notNull().references(() => doors.id),
  dateIdx: integer('date_idx').notNull().default(0),
  body: text('body').notNull(),
  status: letterStatus('status').notNull().default('sent'),
  verdictBody: text('verdict_body'),
  priority: boolean('priority').notNull().default(false),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
  openedAt: timestamp('opened_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('letters_user_idx').on(t.userId), uniqueIndex('letters_user_door_idx').on(t.userId, t.doorId)]);

export const cards = pgTable('cards', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  brand: text('brand').notNull(), // Uzcard | Humo | Visa | Click
  last4: text('last4').notNull(), // for Click: phone tail
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('cards_user_idx').on(t.userId)]);

export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  letterId: uuid('letter_id').notNull().references(() => letters.id),
  cardId: uuid('card_id').references(() => cards.id, { onDelete: 'set null' }),
  amount: integer('amount').notNull(),
  discount: integer('discount').notNull().default(0),
  promoCode: text('promo_code'),
  provider: text('provider').notNull().default('mock'),
  providerRef: text('provider_ref'),
  status: text('status').notNull().default('paid'), // paid | refunded | pending
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('payments_one_paid_per_letter_idx').on(t.letterId).where(sql`${t.status} = 'paid'`)]);

export const bookings = pgTable('bookings', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  doorId: text('door_id').notNull().references(() => doors.id),
  status: text('status').notNull().default('booked'), // booked | done | cancelled
  wage: integer('wage').notNull(),
  bonus: integer('bonus').notNull().default(0),
  fee: integer('fee').notNull().default(0),
  paidOut: boolean('paid_out').notNull().default(false),
  payoutCardId: uuid('payout_card_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('bookings_user_idx').on(t.userId),
  uniqueIndex('bookings_user_door_active_idx').on(t.userId, t.doorId).where(sql`${t.status} <> 'cancelled'`),
]);

export const tickets = pgTable('tickets', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  kind: ticketKind('kind').notNull(),
  doorId: text('door_id').notNull().references(() => doors.id),
  letterId: uuid('letter_id'),
  bookingId: uuid('booking_id'),
  dateLabel: text('date_label').notNull(),
  time: text('time').notNull(),
  serial: text('serial').notNull(),
  status: ticketStatus('status').notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('tickets_user_idx').on(t.userId)]);

export const chatMessages = pgTable('chat_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  from: chatFrom('from').notNull(),
  text: text('text').notNull(),
  /** Optional photo (receipt, screenshot) as a data: URL */
  image: text('image'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('chat_user_idx').on(t.userId)]);

export const disputes = pgTable('disputes', {
  id: text('id').primaryKey(), // N-0412
  userId: uuid('user_id').notNull().references(() => users.id),
  orderKind: text('order_kind').notNull(), // payment | booking
  orderId: uuid('order_id').notNull(),
  title: text('title').notNull(),
  kind: text('kind').notNull(),
  amount: integer('amount').notNull(),
  text: text('text').notNull(),
  status: disputeStatus('status').notNull().default('yangi'),
  /** Optional photo of a receipt / proof as a data: URL */
  attachment: text('attachment'),
  log: jsonb('log').$type<LogEntry[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('disputes_user_idx').on(t.userId)]);

export const promos = pgTable('promos', {
  code: text('code').primaryKey(),
  type: promoType('type').notNull(),
  value: integer('value').notNull().default(0),
  active: boolean('active').notNull().default(true),
  /** For personal invite codes: the member who shares it */
  ownerId: uuid('owner_id'),
});

/** Promo attached to a user, awaiting their next premium payment */
export const userPromos = pgTable('user_promos', {
  userId: uuid('user_id').primaryKey().references(() => users.id),
  code: text('code').notNull().references(() => promos.code),
  attachedAt: timestamp('attached_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Doors a user bookmarked ("Saqlanganlar") */
export const savedDoors = pgTable('saved_doors', {
  userId: uuid('user_id').notNull().references(() => users.id),
  doorId: text('door_id').notNull().references(() => doors.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('saved_doors_pk').on(t.userId, t.doorId)]);
