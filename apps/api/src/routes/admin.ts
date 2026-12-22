import { Hono } from 'hono';
import { z } from 'zod';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { requireAdmin } from '../lib/auth.js';
import { bad, stamp } from '../lib/util.js';
import { body } from '../lib/validate.js';
import { JOB_BONUS, SERVICE_FEE } from './commerce.js';

/**
 * Secretariat / admin API. Protected by the `x-admin-key` header (ADMIN_KEY env).
 * Covers what the prototype's admin panel synced: verdicts, chat replies,
 * dispute statuses, door overrides and promo codes.
 */
export const admin = new Hono();
admin.use('*', requireAdmin);

admin.get('/letters', async (c) => {
  const status = c.req.query('status');
  const rows = await db().select({ l: schema.letters, u: schema.users, door: schema.doors }).from(schema.letters)
    .innerJoin(schema.users, eq(schema.users.id, schema.letters.userId))
    .innerJoin(schema.doors, eq(schema.doors.id, schema.letters.doorId))
    .orderBy(desc(schema.letters.createdAt));
  return c.json(rows
    .filter((r) => !status || r.l.status === status)
    .map(({ l, u, door }) => ({ ...l, user: { id: u.id, name: u.name, surname: u.surname, city: u.city, profession: u.profession, dream: u.dream, phone: u.phone }, door: { id: door.id, title: door.title, master: door.master } })));
});

admin.post('/letters/:id/status', async (c) => {
  const b = await body(c, z.object({ status: z.enum(['reading', 'accepted', 'rejected']), body: z.string().trim().max(1200).optional() }));
  const [l] = await db().select().from(schema.letters).where(eq(schema.letters.id, c.req.param('id')));
  if (!l) bad('Xat topilmadi', 404);
  const [door] = await db().select().from(schema.doors).where(eq(schema.doors.id, l.doorId));
  const dt = door.dates[l.dateIdx];
  const dateShort = dt ? `${dt.ws}, ${+dt.d}-${dt.m.toLowerCase()}` : door.dateLabel;
  const defaults = {
    accepted: `xatingizni uch marta oʻqidim. Sizda bu ish uchun eng kerakli narsa bor — qiziqish va sabr. ${dateShort}, soat ${door.startTime} da sizni kutaman. Qulay kiyim va ochiq yurak bilan keling.`,
    rejected: 'xatingiz samimiy edi, lekin bu safar oʻrinni bu ishni koʻproq vaqt orzu qilgan odamga berdim. Bu “yoʻq” emas — “hali emas”. Keyingi xatingizni birinchilardan oʻqiyman.',
  } as const;
  const decided = b.status !== 'reading';
  const [nl] = await db().update(schema.letters).set({
    status: b.status,
    verdictBody: decided ? (b.body || defaults[b.status as 'accepted' | 'rejected']) : null,
    decidedAt: decided ? new Date() : null,
  }).where(eq(schema.letters.id, l.id)).returning();
  return c.json(nl);
});

admin.get('/chats', async (c) => {
  const rows = await db().select().from(schema.chatMessages).orderBy(desc(schema.chatMessages.createdAt)).limit(500);
  const ids = [...new Set(rows.map((r) => r.userId))];
  const us = ids.length ? await db().select().from(schema.users).where(inArray(schema.users.id, ids)) : [];
  return c.json(ids.map((id) => {
    const u = us.find((x) => x.id === id)!;
    return { user: { id, name: u?.name, phone: u?.phone }, messages: rows.filter((r) => r.userId === id).reverse() };
  }));
});

admin.post('/chats/:userId', async (c) => {
  const { text } = await body(c, z.object({ text: z.string().trim().min(1).max(1000) }));
  const [m] = await db().insert(schema.chatMessages).values({ userId: c.req.param('userId'), from: 'admin', text }).returning();
  return c.json(m, 201);
});

admin.get('/disputes', async (c) => c.json(await db().select().from(schema.disputes).orderBy(desc(schema.disputes.createdAt))));

admin.post('/disputes/:id', async (c) => {
  const b = await body(c, z.object({
    status: z.enum(['korib', 'qaytarildi', 'qisman', 'kochirildi', 'tolandi', 'rad']),
    note: z.string().trim().min(1).max(300),
  }));
  const [r] = await db().select().from(schema.disputes).where(eq(schema.disputes.id, c.req.param('id')));
  if (!r) bad('Topilmadi', 404);
  const [nr] = await db().update(schema.disputes)
    .set({ status: b.status, log: [...r.log, { at: stamp(), t: b.note, iso: new Date().toISOString() }] })
    .where(eq(schema.disputes.id, r.id)).returning();
  return c.json(nr);
});

/** Close a shift: master confirmed, wage + bonus − fee goes to the payout card. */
admin.post('/bookings/:id/complete', async (c) => {
  const b = await body(c, z.object({ bonus: z.number().int().min(0).default(JOB_BONUS) }));
  const [bk] = await db().select().from(schema.bookings).where(eq(schema.bookings.id, c.req.param('id')));
  if (!bk) bad('Topilmadi', 404);
  const fee = Math.round((bk.wage + b.bonus) * SERVICE_FEE);
  const [nb] = await db().update(schema.bookings).set({ status: 'done', bonus: b.bonus, fee, paidOut: true })
    .where(and(eq(schema.bookings.id, bk.id), eq(schema.bookings.status, 'booked'))).returning();
  if (!nb) bad('Bu bronni yakunlab boʻlmaydi', 409);
  await db().update(schema.tickets).set({ status: 'used' }).where(eq(schema.tickets.bookingId, bk.id));
  return c.json(nb);
});

const doorSchema = z.object({
  type: z.enum(['premium', 'job']), roman: z.string(), prof: z.string(), city: z.string(), title: z.string(),
  master: z.string(), masterShort: z.string(), masterSub: z.string(), sign: z.string(), signSub: z.string(),
  quote: z.string(), amount: z.number().int(), apps: z.number().int(), free: z.number().int(), total: z.number().int(),
  hours: z.number().int(), dateLabel: z.string(), dateFull: z.string(), startTime: z.string(), endTime: z.string(),
  place: z.string(), dress: z.string(), code: z.string(), codeSub: z.string(), icon: z.string(), photoLabel: z.string(),
  imageUrl: z.string().nullable(), tags: z.array(z.string()),
  plan: z.array(z.object({ t: z.string(), n: z.string() })),
  dates: z.array(z.object({ d: z.string(), m: z.string(), w: z.string(), ws: z.string(), iso: z.string() })),
  endStamp: z.string(), endRoman: z.string(), deadline: z.coerce.date().nullable(), sort: z.number().int(), active: z.boolean(),
}).partial();

admin.put('/doors/:id', async (c) => {
  const b = await body(c, doorSchema);
  const id = c.req.param('id');
  const [ex] = await db().select({ id: schema.doors.id }).from(schema.doors).where(eq(schema.doors.id, id));
  if (ex) return c.json((await db().update(schema.doors).set(b).where(eq(schema.doors.id, id)).returning())[0]);
  const full = doorSchema.required().omit({ imageUrl: true, deadline: true }).safeParse(b);
  if (!full.success) bad('Yangi eshik uchun barcha maydonlar kerak');
  return c.json((await db().insert(schema.doors).values({ ...b, ...full.data, id }).returning())[0], 201);
});

admin.get('/promos', async (c) => c.json(await db().select().from(schema.promos)));

admin.put('/promos/:code', async (c) => {
  const b = await body(c, z.object({ type: z.enum(['chegirma', 'taklif']), value: z.number().int().min(0).max(100), active: z.boolean() }));
  const code = c.req.param('code').toUpperCase();
  const [p] = await db().insert(schema.promos).values({ code, ...b })
    .onConflictDoUpdate({ target: schema.promos.code, set: b }).returning();
  return c.json(p);
});
