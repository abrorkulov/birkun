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

/** Lower-case, unify the Uzbek apostrophes (ʻ ʼ ‘ ’ ` ') so "ko'r" finds "koʻr". */
export const norm = (s: string) => s.toLowerCase().replace(/[ʻʼ‘’`']/g, "'").trim();

/**
 * Words that lead to a catalogue tag even when they don't appear in the door's own text,
 * e.g. "aviatsiya" also finds the airport and in-flight kitchen job days (tag Osmon).
 */
const TAG_WORDS: Record<string, string[]> = {
  Osmon: ['osmon', 'aviatsiya', 'avia', 'aeroport', 'samolyot', 'uchuvchi', 'parvoz', 'kapitan', 'bort', 'sky', 'небо', 'авиа', 'самолёт', 'самолет', 'аэропорт'],
  Oshxona: ['oshxona', 'oshpaz', 'shef', 'taom', 'ovqat', 'non', 'kofe', 'barista', 'kitchen', 'chef', 'кухня', 'повар', 'еда'],
  Sahna: ['sahna', 'musiqa', 'orkestr', 'dirijyor', 'teatr', 'stage', 'music', 'сцена', 'музыка', 'оркестр'],
};

/** Every word of the query must match the door's text or one of its tags' synonyms. */
export function matches(q: string, fields: (string | null | undefined)[], tags: string[]) {
  const hay = fields.filter(Boolean).map((f) => norm(String(f)));
  const syn = tags.flatMap((t) => TAG_WORDS[t] ?? []);
  return norm(q).split(/\s+/).filter(Boolean).every((w) =>
    hay.some((h) => h.includes(w)) || (w.length >= 3 && syn.some((x) => x.startsWith(w) || (x.length >= 4 && w.startsWith(x)))));
}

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
  if (q) list = list.filter((d) => matches(q, [d.title, d.prof, d.master, d.city, d.place, ...d.tags], d.tags));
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
