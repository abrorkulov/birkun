import { Hono } from 'hono';
import { z } from 'zod';
import { and, desc, eq, gt, inArray, ne, sql } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { requireUser, type Env, type User } from '../lib/auth.js';
import { bad, brandOf, serialNo, tashkentStart } from '../lib/util.js';
import { body } from '../lib/validate.js';
import { publicUser } from './me.js';

export const JOB_BONUS = 40_000;
export const SERVICE_FEE = 0.05;
export const INSURANCE = 300_000;

const ticketDate = (door: typeof schema.doors.$inferSelect, dateIdx: number) => {
  const dt = door.dates[Math.min(dateIdx, door.dates.length - 1)];
  return dt ? `${dt.ws}, ${+dt.d}-${dt.m.toLowerCase()}` : door.dateLabel;
};

// ───────────── Cards ─────────────
export const cards = new Hono<Env>();
cards.use('*', requireUser);

cards.get('/', async (c) => {
  const rows = await db().select().from(schema.cards)
    .where(eq(schema.cards.userId, c.get('user').id)).orderBy(schema.cards.createdAt);
  return c.json(rows);
});

cards.post('/', async (c) => {
  const b = await body(c, z.object({
    number: z.string().transform((s) => s.replace(/\D/g, '')).refine((s) => s.length === 16, 'Karta raqami 16 ta raqam boʻlsin'),
    exp: z.string().regex(/^\d{2}\/\d{2}$/, 'Muddat OO/YY koʻrinishida boʻlsin'),
  }));
  const u = c.get('user');
  // Only brand and last 4 digits are stored. Real tokenization happens at the payment provider.
  const [card] = await db().insert(schema.cards)
    .values({ userId: u.id, brand: brandOf(b.number), last4: b.number.slice(-4) }).returning();
  if (!u.mainCardId) await db().update(schema.users).set({ mainCardId: card.id }).where(eq(schema.users.id, u.id));
  if (!u.payoutCardId) await db().update(schema.users).set({ payoutCardId: card.id }).where(eq(schema.users.id, u.id));
  return c.json(card, 201);
});

cards.delete('/:id', async (c) => {
  const u = c.get('user');
  const id = c.req.param('id');
  await db().delete(schema.cards).where(and(eq(schema.cards.id, id), eq(schema.cards.userId, u.id)));
  const patch: Partial<User> = {};
  if (u.mainCardId === id) patch.mainCardId = null;
  if (u.payoutCardId === id) patch.payoutCardId = null;
  if (Object.keys(patch).length) await db().update(schema.users).set(patch).where(eq(schema.users.id, u.id));
  return c.json({ ok: true });
});

// ───────────── Promo codes ─────────────
export const promos = new Hono<Env>();
promos.use('*', requireUser);

promos.post('/apply', async (c) => {
  const { code: raw } = await body(c, z.object({ code: z.string().trim().min(1) }));
  const code = raw.toUpperCase();
  const u = c.get('user');
  const [p] = await db().select().from(schema.promos).where(and(eq(schema.promos.code, code), eq(schema.promos.active, true)));
  if (!p) bad('Kod topilmadi yoki muddati tugagan', 404);
  if (p.ownerId === u.id) bad('Oʻz taklif kodingizni kirita olmaysiz — uni doʻstingizga yuboring');
  if (p.type === 'chegirma') {
    await db().insert(schema.userPromos).values({ userId: u.id, code })
      .onConflictDoUpdate({ target: schema.userPromos.userId, set: { code, attachedAt: new Date() } });
  } else {
    await db().update(schema.users).set({ inviteCode: code }).where(eq(schema.users.id, u.id));
  }
  const [nu] = await db().select().from(schema.users).where(eq(schema.users.id, u.id));
  return c.json({ type: p.type, value: p.value, user: await publicUser(nu) });
});

promos.delete('/', async (c) => {
  const u = c.get('user');
  await db().delete(schema.userPromos).where(eq(schema.userPromos.userId, u.id));
  await db().update(schema.users).set({ inviteCode: null }).where(eq(schema.users.id, u.id));
  const [nu] = await db().select().from(schema.users).where(eq(schema.users.id, u.id));
  return c.json(await publicUser(nu));
});

// ───────────── Payments (Premium) ─────────────
export const payments = new Hono<Env>();
payments.use('*', requireUser);

async function acceptedLetter(userId: string, letterId: string) {
  const [l] = await db().select().from(schema.letters)
    .where(and(eq(schema.letters.id, letterId), eq(schema.letters.userId, userId)));
  if (!l) bad('Xat topilmadi', 404);
  if (l.status !== 'accepted') bad('Toʻlov faqat usta qabul qilgandan keyin');
  const [door] = await db().select().from(schema.doors).where(eq(schema.doors.id, l.doorId));
  return { letter: l, door };
}

async function quote(userId: string, price: number) {
  const [promo] = await db().select({ code: schema.promos.code, value: schema.promos.value })
    .from(schema.userPromos).innerJoin(schema.promos, eq(schema.promos.code, schema.userPromos.code))
    .where(and(eq(schema.userPromos.userId, userId), eq(schema.promos.type, 'chegirma'), eq(schema.promos.active, true)));
  const discount = promo ? Math.round((price * promo.value) / 100) : 0;
  return {
    lines: [
      { k: 'Bir kunlik tajriba', v: price - INSURANCE },
      { k: 'Sugʻurta va forma', v: INSURANCE },
      ...(discount ? [{ k: `Promo ${promo!.code} · −${promo!.value}%`, v: -discount }] : []),
    ],
    discount, promoCode: promo?.code ?? null, total: price - discount,
  };
}

payments.get('/quote/:letterId', async (c) => {
  const { door } = await acceptedLetter(c.get('user').id, c.req.param('letterId'));
  return c.json(await quote(c.get('user').id, door.amount));
});

payments.post('/', async (c) => {
  // This endpoint is a development stub. Never issue a real paid status or ticket in production.
  if (process.env.NODE_ENV === 'production') bad('Toʻlov xizmati hozircha sozlanmagan', 503);
  const b = await body(c, z.object({ letterId: z.string().uuid(), cardId: z.string().uuid() }));
  const u = c.get('user');
  const { letter, door } = await acceptedLetter(u.id, b.letterId);
  const [card] = await db().select().from(schema.cards).where(and(eq(schema.cards.id, b.cardId), eq(schema.cards.userId, u.id)));
  if (!card) bad('Karta topilmadi');
  const [dup] = await db().select({ id: schema.payments.id }).from(schema.payments)
    .where(and(eq(schema.payments.letterId, letter.id), eq(schema.payments.status, 'paid')));
  if (dup) bad('Bu kun allaqachon toʻlangan', 409);
  const q = await quote(u.id, door.amount);
  // TODO: integrate Payme / Click / Uzum checkout. Mock provider marks the payment as paid.
  let pay: typeof schema.payments.$inferSelect;
  try {
    [pay] = await db().insert(schema.payments).values({
      userId: u.id, letterId: letter.id, cardId: card.id, amount: q.total, discount: q.discount, promoCode: q.promoCode, provider: 'mock',
    }).returning();
  } catch (e) {
    const pg = e as { code?: string; cause?: { code?: string } };
    if (pg.code === '23505' || pg.cause?.code === '23505') bad('Bu kun allaqachon toʻlangan', 409);
    throw e;
  }
  if (q.promoCode) await db().delete(schema.userPromos).where(eq(schema.userPromos.userId, u.id));
  const [ticket] = await db().insert(schema.tickets).values({
    userId: u.id, kind: 'premium', doorId: door.id, letterId: letter.id,
    dateLabel: ticketDate(door, letter.dateIdx), time: door.startTime, serial: serialNo(),
  }).returning();
  return c.json({ payment: pay, ticket }, 201);
});

// ───────────── Bookings (Job day) ─────────────
export const bookings = new Hono<Env>();
bookings.use('*', requireUser);

const wageOf = (wage: number, bonus: number) => {
  const fee = Math.round((wage + bonus) * SERVICE_FEE);
  return { wage, bonus, fee, total: wage + bonus - fee };
};

bookings.post('/', async (c) => {
  const { doorId } = await body(c, z.object({ doorId: z.string() }));
  const u = c.get('user');
  const d = db();
  const [door] = await d.select().from(schema.doors).where(eq(schema.doors.id, doorId));
  if (!door || door.type !== 'job' || !door.active) bad('Eshik topilmadi', 404);
  const start = tashkentStart(door.dates[0]?.iso, door.startTime);
  if (start && start < new Date()) bad('Bu smena allaqachon boshlangan yoki oʻtib ketgan', 409);
  const [dup] = await d.select({ id: schema.bookings.id }).from(schema.bookings)
    .where(and(eq(schema.bookings.userId, u.id), eq(schema.bookings.doorId, doorId), ne(schema.bookings.status, 'cancelled')));
  if (dup) bad('Siz bu smenaga allaqachon yozilgansiz', 409);
  // Atomic seat decrement: only succeeds while seats remain.
  const taken = await d.update(schema.doors).set({ free: sql`${schema.doors.free} - 1` })
    .where(and(eq(schema.doors.id, doorId), gt(schema.doors.free, 0))).returning({ free: schema.doors.free });
  if (!taken.length) bad('Boʻsh oʻrin qolmadi', 409);
  const w = wageOf(door.amount, 0);
  // neon-http has no interactive transactions: if anything below fails, give the seat back.
  let bookingId: string | undefined;
  try {
    const [booking] = await d.insert(schema.bookings).values({
      userId: u.id, doorId, wage: w.wage, bonus: 0, fee: w.fee, payoutCardId: u.payoutCardId,
    }).returning();
    bookingId = booking.id;
    const [ticket] = await d.insert(schema.tickets).values({
      userId: u.id, kind: 'job', doorId, bookingId: booking.id, dateLabel: door.dateLabel, time: door.startTime, serial: serialNo(),
    }).returning();
    return c.json({ booking, ticket }, 201);
  } catch (e) {
    if (bookingId) await d.update(schema.bookings).set({ status: 'cancelled' }).where(eq(schema.bookings.id, bookingId)).catch(() => {});
    await d.update(schema.doors).set({ free: sql`${schema.doors.free} + 1` }).where(eq(schema.doors.id, doorId)).catch(() => {});
    const pg = e as { code?: string; cause?: { code?: string } };
    if (pg.code === '23505' || pg.cause?.code === '23505') bad('Siz bu smenaga allaqachon yozilgansiz', 409);
    throw e;
  }
});

bookings.get('/:id', async (c) => {
  const [b] = await db().select().from(schema.bookings)
    .where(and(eq(schema.bookings.id, c.req.param('id')), eq(schema.bookings.userId, c.get('user').id)));
  if (!b) bad('Topilmadi', 404);
  const [door] = await db().select().from(schema.doors).where(eq(schema.doors.id, b.doorId));
  return c.json({ ...b, door, receipt: wageOf(b.wage, b.status === 'done' ? b.bonus : JOB_BONUS) });
});

bookings.post('/:id/cancel', async (c) => {
  const u = c.get('user');
  const [b] = await db().select().from(schema.bookings)
    .where(and(eq(schema.bookings.id, c.req.param('id')), eq(schema.bookings.userId, u.id)));
  if (!b || b.status !== 'booked') bad('Bekor qilib boʻlmaydi');
  const [cancelled] = await db().update(schema.bookings).set({ status: 'cancelled' })
    .where(and(eq(schema.bookings.id, b.id), eq(schema.bookings.status, 'booked'))).returning({ id: schema.bookings.id });
  if (!cancelled) bad('Bekor qilib boÊ»lmaydi', 409);
  await db().update(schema.doors).set({ free: sql`${schema.doors.free} + 1` }).where(eq(schema.doors.id, b.doorId));
  await db().update(schema.tickets).set({ status: 'cancelled' }).where(eq(schema.tickets.bookingId, b.id));
  return c.json({ ok: true });
});

// ───────────── Tickets & order history ─────────────
export const tickets = new Hono<Env>();
tickets.use('*', requireUser);

tickets.get('/', async (c) => {
  const rows = await db().select().from(schema.tickets)
    .where(eq(schema.tickets.userId, c.get('user').id)).orderBy(desc(schema.tickets.createdAt));
  const ids = [...new Set(rows.map((r) => r.doorId))];
  const ds = ids.length ? await db().select().from(schema.doors).where(inArray(schema.doors.id, ids)) : [];
  return c.json(rows.map((r) => ({ ...r, door: ds.find((d) => d.id === r.doorId)! })));
});

tickets.get('/:id', async (c) => {
  const [t] = await db().select().from(schema.tickets)
    .where(and(eq(schema.tickets.id, c.req.param('id')), eq(schema.tickets.userId, c.get('user').id)));
  if (!t) bad('Chipta topilmadi', 404);
  const [door] = await db().select().from(schema.doors).where(eq(schema.doors.id, t.doorId));
  return c.json({ ...t, door });
});

export const orders = new Hono<Env>();
orders.use('*', requireUser);

/** Unified money history: premium payments (−) and job wages (+). */
orders.get('/', async (c) => {
  const uid = c.get('user').id;
  const pays = await db().select({ p: schema.payments, door: schema.doors })
    .from(schema.payments)
    .innerJoin(schema.letters, eq(schema.letters.id, schema.payments.letterId))
    .innerJoin(schema.doors, eq(schema.doors.id, schema.letters.doorId))
    .where(eq(schema.payments.userId, uid));
  const books = await db().select({ b: schema.bookings, door: schema.doors })
    .from(schema.bookings).innerJoin(schema.doors, eq(schema.doors.id, schema.bookings.doorId))
    .where(and(eq(schema.bookings.userId, uid), ne(schema.bookings.status, 'cancelled')));
  const list = [
    ...pays.map(({ p, door }) => ({
      kind: 'payment' as const, id: p.id, doorId: door.id, title: door.title, sub: `Premium · ${door.dateLabel}`,
      amount: p.amount, cardId: p.cardId, status: p.status, createdAt: p.createdAt,
    })),
    ...books.map(({ b, door }) => ({
      kind: 'booking' as const, id: b.id, doorId: door.id, title: door.title, sub: `Ish kuni · ${door.dateLabel}`,
      amount: b.status === 'done' ? b.wage + b.bonus - b.fee : b.wage, cardId: b.payoutCardId,
      status: b.paidOut ? 'paid_out' : b.status, createdAt: b.createdAt,
    })),
  ].sort((a, b) => +b.createdAt - +a.createdAt);
  return c.json(list);
});
