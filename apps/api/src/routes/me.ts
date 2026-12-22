import { Hono } from 'hono';
import { z } from 'zod';
import { and, eq, gt, sql } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { requireUser, type Env, type User } from '../lib/auth.js';
import { body, imageDataUrl } from '../lib/validate.js';
import { notificationsFor } from './social.js';

/** DOST-<first name in latin caps, ≤ 8> — the design's invite code format. */
const inviteBase = (name: string) =>
  'DOST-' + ((name.trim().split(/\s+/)[0] || '').toUpperCase().replace(/[ʻʼ‘’']/g, '').replace(/[^A-Z]/g, '').slice(0, 8) || 'AZO');

/**
 * Give the member a personal invite code once (registered as a 'taklif' promo, so a friend can enter it).
 * Collisions get a numeric suffix: DOST-BEKZOD, DOST-BEKZOD-27, …
 */
async function ensureOwnCode(u: User): Promise<string> {
  if (u.ownCode) return u.ownCode;
  const d = db();
  const base = inviteBase(u.name);
  for (let i = 0; i < 12; i++) {
    const code = i === 0 ? base : `${base}-${i < 8 ? 10 + Math.floor(Math.random() * 90) : 1000 + Math.floor(Math.random() * 9000)}`;
    const ins = await d.insert(schema.promos).values({ code, type: 'taklif', value: 0, active: true, ownerId: u.id })
      .onConflictDoNothing().returning({ code: schema.promos.code });
    if (!ins.length) continue;
    await d.update(schema.users).set({ ownCode: code }).where(eq(schema.users.id, u.id));
    u.ownCode = code;
    return code;
  }
  return base;
}

/** User as the app sees it, with promo and unread chat counter. */
export async function publicUser(u: User) {
  const d = db();
  const ownCode = await ensureOwnCode(u);
  const [promo] = await d.select({ code: schema.promos.code, type: schema.promos.type, value: schema.promos.value })
    .from(schema.userPromos).innerJoin(schema.promos, eq(schema.promos.code, schema.userPromos.code))
    .where(eq(schema.userPromos.userId, u.id));
  const [{ unread }] = await d.select({ unread: sql<number>`count(*)::int` }).from(schema.chatMessages)
    .where(and(
      eq(schema.chatMessages.userId, u.id), eq(schema.chatMessages.from, 'admin'),
      gt(schema.chatMessages.createdAt, u.chatSeenAt ?? new Date(0)),
    ));
  const [{ saved }] = await d.select({ saved: sql<number>`count(*)::int` }).from(schema.savedDoors)
    .where(eq(schema.savedDoors.userId, u.id));
  const unreadNotif = (await notificationsFor(u)).filter((n) => n.unread).length;
  return {
    id: u.id, phone: u.phone, name: u.name, surname: u.surname, city: u.city, avatar: u.avatar ?? null, interests: u.interests ?? [],
    profession: u.profession, dream: u.dream, about: u.about, lang: u.lang,
    notif: u.notif, priv: u.priv, mainCardId: u.mainCardId, payoutCardId: u.payoutCardId,
    inviteCode: u.inviteCode, ownCode, onboarded: u.onboarded, createdAt: u.createdAt,
    promo: promo ?? null, unreadChat: unread, unreadNotif, savedCount: saved,
  };
}

export const me = new Hono<Env>();
me.use('*', requireUser);

me.get('/', async (c) => c.json(await publicUser(c.get('user'))));

me.patch('/', async (c) => {
  const b = await body(c, z.object({
    name: z.string().trim().min(1).max(60),
    surname: z.string().trim().max(60),
    city: z.string().trim().max(40),
    profession: z.string().trim().max(120),
    dream: z.string().trim().max(200),
    about: z.string().trim().max(300),
    lang: z.number().int().min(0).max(2),
    notif: z.object({ reply: z.boolean(), shift: z.boolean(), fresh: z.boolean(), sms: z.boolean() }),
    priv: z.object({ hide: z.boolean(), show: z.boolean(), face: z.boolean() }),
    mainCardId: z.string().uuid().nullable(),
    payoutCardId: z.string().uuid().nullable(),
    onboarded: z.boolean(),
    avatar: imageDataUrl.nullable(),
    interests: z.array(z.string().trim().min(1).max(30)).max(12),
  }).partial());
  const u = c.get('user');
  for (const k of ['mainCardId', 'payoutCardId'] as const) {
    const id = b[k];
    if (id) {
      const [card] = await db().select().from(schema.cards)
        .where(and(eq(schema.cards.id, id), eq(schema.cards.userId, u.id)));
      if (!card) delete b[k];
    }
  }
  // Nothing to change (e.g. `{}`): drizzle's .set({}) throws "No values to set" → 500.
  if (!Object.keys(b).length) return c.json(await publicUser(u));
  const [nu] = await db().update(schema.users).set(b).where(eq(schema.users.id, u.id)).returning();
  return c.json(await publicUser(nu));
});

me.delete('/', async (c) => {
  const u = c.get('user');
  // Personal invite promos must stop working as soon as their owner deletes the account.
  await db().update(schema.promos).set({ active: false }).where(eq(schema.promos.ownerId, u.id));
  await db().update(schema.users)
    .set({ deletedAt: new Date(), phone: `${u.phone}#deleted-${Date.now()}`, name: '', surname: '', profession: '', about: '', dream: '', avatar: null, ownCode: null })
    .where(eq(schema.users.id, u.id));
  return c.json({ ok: true });
});
