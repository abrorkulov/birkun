import { Hono } from 'hono';
import { and, asc, eq, sql } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { bad } from '../lib/util.js';

type Door = typeof schema.doors.$inferSelect;

export async function letterCounts() {
  const rows = await db().select({ doorId: schema.letters.doorId, n: sql<number>`count(*)::int` })
    .from(schema.letters).groupBy(schema.letters.doorId);
  return Object.fromEntries(rows.map((r) => [r.doorId, r.n])) as Record<string, number>;
}

export function doorView(d: Door, counts: Record<string, number> = {}) {
  return { ...d, letters: d.apps + (counts[d.id] || 0) };
}

export const doors = new Hono();

/**
 * GET /doors?type=premium|job&tag=Osmon&q=avia&sort=comp|new|pay
 */
doors.get('/', async (c) => {
  const { type, tag, q, sort } = c.req.query();
  const conds = [eq(schema.doors.active, true)];
  if (type === 'premium' || type === 'job') conds.push(eq(schema.doors.type, type));
  const rows = await db().select().from(schema.doors).where(and(...conds)).orderBy(asc(schema.doors.sort));
  const counts = await letterCounts();
  let list = rows.map((d) => doorView(d, counts));
  if (tag) list = list.filter((d) => d.tags.includes(tag));
  if (q) {
    const s = q.toLowerCase();
    list = list.filter((d) => [d.title, d.prof, d.master, d.city, d.place, ...d.tags]
      .some((x) => x.toLowerCase().includes(s)));
  }
  // competition: premium = letters per seat, job = taken seats
  const comp = (d: (typeof list)[number]) => (d.type === 'premium' ? d.letters : d.total - d.free);
  if (sort === 'comp') list.sort((a, b) => comp(a) - comp(b));
  if (sort === 'new') list.sort((a, b) => +b.createdAt - +a.createdAt);
  if (sort === 'pay') list.sort((a, b) => Number(b.type === 'job') - Number(a.type === 'job') || b.amount - a.amount);
  return c.json(list);
});

doors.get('/:id', async (c) => {
  const [d] = await db().select().from(schema.doors).where(eq(schema.doors.id, c.req.param('id')));
  if (!d) bad('Eshik topilmadi', 404);
  return c.json(doorView(d, await letterCounts()));
});
