import { Hono } from 'hono';
import { z } from 'zod';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { requireUser, type Env } from '../lib/auth.js';
import { bad, tashkentStart } from '../lib/util.js';
import { body } from '../lib/validate.js';

export const letters = new Hono<Env>();
letters.use('*', requireUser);

async function withDoors(rows: (typeof schema.letters.$inferSelect)[]) {
  const ids = [...new Set(rows.map((r) => r.doorId))];
  const ds = ids.length ? await db().select().from(schema.doors).where(inArray(schema.doors.id, ids)) : [];
  const pay = rows.length ? await db().select({ letterId: schema.payments.letterId }).from(schema.payments)
    .where(and(inArray(schema.payments.letterId, rows.map((r) => r.id)), eq(schema.payments.status, 'paid'))) : [];
  const paid = new Set(pay.map((p) => p.letterId));
  return rows.map((r) => ({ ...r, paid: paid.has(r.id), door: ds.find((d) => d.id === r.doorId)! }));
}

/** All my letters. decided = accepted|rejected ("Kelgan"), others are "Yuborilgan". */
letters.get('/', async (c) => {
  const rows = await db().select().from(schema.letters)
    .where(eq(schema.letters.userId, c.get('user').id)).orderBy(desc(schema.letters.createdAt));
  return c.json(await withDoors(rows));
});

letters.get('/:id', async (c) => {
  const [r] = await db().select().from(schema.letters)
    .where(and(eq(schema.letters.id, c.req.param('id')), eq(schema.letters.userId, c.get('user').id)));
  if (!r) bad('Xat topilmadi', 404);
  return c.json((await withDoors([r]))[0]);
});

letters.post('/', async (c) => {
  const b = await body(c, z.object({
    doorId: z.string(),
    dateIdx: z.number().int().min(0).max(5),
    body: z.string().trim().min(40, 'Xat kamida 40 belgidan iborat boʻlsin').max(1200),
  }));
  const u = c.get('user');
  const d = db();
  const [door] = await d.select().from(schema.doors).where(eq(schema.doors.id, b.doorId));
  if (!door || door.type !== 'premium' || !door.active) bad('Bu eshikka xat yozib boʻlmaydi', 404);
  if (door.deadline && door.deadline < new Date()) bad('Xat qabul qilish muddati tugagan');
  if (b.dateIdx >= door.dates.length) bad('Sana notoʻgʻri');
  const start = tashkentStart(door.dates[b.dateIdx]?.iso, door.startTime);
  if (start && start < new Date()) bad('Bu sana oʻtib ketgan — boshqa sanani tanlang');
  const [dup] = await d.select({ id: schema.letters.id }).from(schema.letters)
    .where(and(eq(schema.letters.userId, u.id), eq(schema.letters.doorId, b.doorId)));
  if (dup) bad('Bu ustaga xatingiz allaqachon yuborilgan', 409);
  let row: typeof schema.letters.$inferSelect;
  try {
    [row] = await d.insert(schema.letters).values({ userId: u.id, doorId: b.doorId, dateIdx: b.dateIdx, body: b.body }).returning();
  } catch (e) {
    const pg = e as { code?: string; cause?: { code?: string } };
    if (pg.code === '23505' || pg.cause?.code === '23505') bad('Bu ustaga xatingiz allaqachon yuborilgan', 409);
    throw e;
  }
  return c.json((await withDoors([row]))[0], 201);
});

/** Break the seal: mark the verdict envelope as opened. */
letters.post('/:id/open', async (c) => {
  const [r] = await db().select().from(schema.letters)
    .where(and(eq(schema.letters.id, c.req.param('id')), eq(schema.letters.userId, c.get('user').id)));
  if (!r) bad('Xat topilmadi', 404);
  if (r.status !== 'accepted' && r.status !== 'rejected') bad('Usta hali javob bermagan');
  const [nr] = r.openedAt ? [r] : await db().update(schema.letters).set({ openedAt: new Date() })
    .where(eq(schema.letters.id, r.id)).returning();
  return c.json((await withDoors([nr]))[0]);
});
