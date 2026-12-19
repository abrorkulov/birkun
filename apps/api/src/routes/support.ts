import { Hono } from 'hono';
import { z } from 'zod';
import { and, asc, desc, eq, gt, isNotNull, sql } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { requireUser, type Env } from '../lib/auth.js';
import { bad, stamp } from '../lib/util.js';
import { body, imageDataUrl } from '../lib/validate.js';

export const AUTO_REPLY = 'Murojaatingiz qabul qilindi. Kotibiyat xodimi tez orada shu yerda javob beradi.';

// ───────────── Secretariat chat ─────────────
export const chat = new Hono<Env>();
chat.use('*', requireUser);

chat.get('/', async (c) => {
  const rows = await db().select().from(schema.chatMessages)
    .where(eq(schema.chatMessages.userId, c.get('user').id)).orderBy(asc(schema.chatMessages.createdAt));
  return c.json(rows.map(({ image, ...message }) => ({ ...message, image: null, hasImage: !!image })));
});

chat.get('/:id/image', async (c) => {
  const [row] = await db().select({ image: schema.chatMessages.image }).from(schema.chatMessages)
    .where(and(eq(schema.chatMessages.id, c.req.param('id')), eq(schema.chatMessages.userId, c.get('user').id)));
  if (!row?.image) bad('Rasm topilmadi', 404);
  return c.json({ image: row.image });
});

chat.post('/', async (c) => {
  const { text, image } = await body(c, z.object({
    text: z.string().trim().max(1000).default(''),
    image: imageDataUrl.optional(),
  }).refine((b) => b.text.length > 0 || !!b.image, 'Xabar boʻsh'));
  const u = c.get('user');
  const d = db();
  if (image) {
    const [{ n }] = await d.select({ n: sql<number>`count(*)::int` }).from(schema.chatMessages)
      .where(and(eq(schema.chatMessages.userId, u.id), eq(schema.chatMessages.from, 'user'), isNotNull(schema.chatMessages.image), gt(schema.chatMessages.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000))));
    if (n >= 20) bad('Kunlik rasm yuborish limiti tugadi', 429);
  }
  const [prev] = await d.select({ id: schema.chatMessages.id }).from(schema.chatMessages)
    .where(and(eq(schema.chatMessages.userId, u.id), eq(schema.chatMessages.from, 'user'))).limit(1);
  const [msg] = await d.insert(schema.chatMessages).values({ userId: u.id, from: 'user', text, image: image ?? null }).returning();
  if (!prev) {
    await d.insert(schema.chatMessages)
      .values({ userId: u.id, from: 'system', text: AUTO_REPLY, createdAt: new Date(Date.now() + 1000) });
  }
  return c.json(msg, 201);
});

chat.post('/seen', async (c) => {
  await db().update(schema.users).set({ chatSeenAt: new Date() }).where(eq(schema.users.id, c.get('user').id));
  return c.json({ ok: true });
});

// ───────────── Disputes & refunds ─────────────
export const disputes = new Hono<Env>();
disputes.use('*', requireUser);

disputes.get('/', async (c) => {
  const rows = await db().select().from(schema.disputes)
    .where(eq(schema.disputes.userId, c.get('user').id)).orderBy(desc(schema.disputes.createdAt));
  return c.json(rows);
});

disputes.get('/:id', async (c) => {
  const [r] = await db().select().from(schema.disputes)
    .where(and(eq(schema.disputes.id, c.req.param('id')), eq(schema.disputes.userId, c.get('user').id)));
  if (!r) bad('Soʻrov topilmadi', 404);
  return c.json(r);
});

disputes.post('/', async (c) => {
  const b = await body(c, z.object({
    orderKind: z.enum(['payment', 'booking']),
    orderId: z.string().uuid(),
    kind: z.enum(['Pulni qaytarish', 'Sanani koʻchirish', 'Ish haqi xato', 'Usta / sifat', 'Boshqa']),
    text: z.string().trim().min(4, 'Nima boʻlganini qisqacha yozing').max(1000),
    attachment: imageDataUrl.optional(),
  }));
  const u = c.get('user');
  const d = db();
  let title: string, amount: number;
  if (b.orderKind === 'payment') {
    const [r] = await d.select({ p: schema.payments, door: schema.doors }).from(schema.payments)
      .innerJoin(schema.letters, eq(schema.letters.id, schema.payments.letterId))
      .innerJoin(schema.doors, eq(schema.doors.id, schema.letters.doorId))
      .where(and(eq(schema.payments.id, b.orderId), eq(schema.payments.userId, u.id)));
    if (!r) bad('Toʻlov topilmadi', 404);
    title = r.door.title; amount = r.p.amount;
  } else {
    const [r] = await d.select({ b: schema.bookings, door: schema.doors }).from(schema.bookings)
      .innerJoin(schema.doors, eq(schema.doors.id, schema.bookings.doorId))
      .where(and(eq(schema.bookings.id, b.orderId), eq(schema.bookings.userId, u.id)));
    if (!r) bad('Smena topilmadi', 404);
    title = r.door.title; amount = r.b.wage;
  }
  // Short human-friendly ids (N-0412); on a collision retry, widening to 6 digits after a few tries.
  for (let attempt = 0; attempt < 8; attempt++) {
    const digits = attempt < 4 ? 4 : 6;
    const id = 'N-' + String(Math.floor(10 ** (digits - 1) + Math.random() * 9 * 10 ** (digits - 1)));
    const rows = await d.insert(schema.disputes).values({
      id, userId: u.id, orderKind: b.orderKind, orderId: b.orderId, title, kind: b.kind, amount, text: b.text,
      log: [{ at: stamp(), t: 'Soʻrov yuborildi', iso: new Date().toISOString() }], attachment: b.attachment ?? null,
    }).onConflictDoNothing({ target: schema.disputes.id }).returning();
    if (rows.length) return c.json(rows[0], 201);
  }
  bad('Soʻrovni saqlab boʻlmadi, qayta urinib koʻring', 409);
});

disputes.post('/:id/cancel', async (c) => {
  const [r] = await db().select().from(schema.disputes)
    .where(and(eq(schema.disputes.id, c.req.param('id')), eq(schema.disputes.userId, c.get('user').id)));
  if (!r) bad('Soʻrov topilmadi', 404);
  if (r.status !== 'yangi' && r.status !== 'korib') bad('Bu soʻrovni bekor qilib boʻlmaydi');
  const [nr] = await db().update(schema.disputes)
    .set({ status: 'bekor', log: [...r.log, { at: stamp(), t: 'Siz soʻrovni bekor qildingiz' }] })
    .where(eq(schema.disputes.id, r.id)).returning();
  return c.json(nr);
});
