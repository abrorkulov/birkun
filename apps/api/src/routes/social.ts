import { Hono } from 'hono';
import { and, desc, eq, gt } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { requireUser, type Env, type User } from '../lib/auth.js';
import { bad } from '../lib/util.js';
import { doorView, letterCounts } from './doors.js';

// ───────────── Saved doors ("Saqlanganlar") ─────────────
export const saved = new Hono<Env>();
saved.use('*', requireUser);

/** Saved doors, newest first, in the same shape as GET /doors. */
saved.get('/', async (c) => {
  const u = c.get('user');
  const rows = await db().select({ door: schema.doors, at: schema.savedDoors.createdAt })
    .from(schema.savedDoors).innerJoin(schema.doors, eq(schema.doors.id, schema.savedDoors.doorId))
    .where(eq(schema.savedDoors.userId, u.id)).orderBy(desc(schema.savedDoors.createdAt));
  const counts = await letterCounts();
  return c.json(rows.map((r) => ({ ...doorView(r.door, counts), savedAt: r.at })));
});

/** Just the ids — cheap, used to draw the bookmark state everywhere. */
saved.get('/ids', async (c) => {
  const rows = await db().select({ id: schema.savedDoors.doorId }).from(schema.savedDoors)
    .where(eq(schema.savedDoors.userId, c.get('user').id));
  return c.json(rows.map((r) => r.id));
});

saved.put('/:doorId', async (c) => {
  const doorId = c.req.param('doorId');
  const [d] = await db().select({ id: schema.doors.id }).from(schema.doors).where(eq(schema.doors.id, doorId));
  if (!d) bad('Eshik topilmadi', 404);
  await db().insert(schema.savedDoors).values({ userId: c.get('user').id, doorId }).onConflictDoNothing();
  return c.json({ ok: true, saved: true });
});

saved.delete('/:doorId', async (c) => {
  await db().delete(schema.savedDoors)
    .where(and(eq(schema.savedDoors.userId, c.get('user').id), eq(schema.savedDoors.doorId, c.req.param('doorId'))));
  return c.json({ ok: true, saved: false });
});

// ───────────── Notifications ─────────────
/**
 * The feed is derived from what already happened to the user (letters, verdicts, tickets, chat, disputes,
 * new doors) — no separate table to keep in sync. Texts are i18n keys + params: the app translates them.
 */
export type Notification = {
  id: string;
  kind: 'letter' | 'verdict' | 'ticket' | 'chat' | 'dispute' | 'door' | 'shift';
  key: string;
  params: Record<string, string | number>;
  /** Optional free text shown under the title (chat message, dispute note) — not translated */
  body?: string;
  at: string;
  link: string | null;
  tone: 'amber' | 'green' | 'red' | 'neutral';
  unread: boolean;
};

const FRESH_DAYS = 14;

export async function notificationsFor(u: User): Promise<Notification[]> {
  const d = db();
  const seen = u.notifSeenAt ?? new Date(0);
  const out: Omit<Notification, 'unread'>[] = [];

  const letters = await d.select({ l: schema.letters, door: schema.doors }).from(schema.letters)
    .innerJoin(schema.doors, eq(schema.doors.id, schema.letters.doorId))
    .where(eq(schema.letters.userId, u.id));
  for (const { l, door } of letters) {
    out.push({
      id: `ls-${l.id}`, kind: 'letter', key: 'Xatingiz {m}ga yetkazildi', params: { m: door.masterShort, t: door.title },
      at: l.createdAt.toISOString(), link: `/sealed/${l.id}`, tone: 'neutral',
    });
    if (l.decidedAt && (l.status === 'accepted' || l.status === 'rejected')) {
      out.push({
        id: `lv-${l.id}`, kind: 'verdict', key: '{m}dan javob keldi', params: { m: door.masterShort, t: door.title },
        at: l.decidedAt.toISOString(), link: l.openedAt ? `/verdict/${l.id}` : `/reply/${l.id}`,
        tone: l.openedAt ? (l.status === 'accepted' ? 'green' : 'red') : 'amber',
      });
    }
  }

  const tickets = await d.select({ t: schema.tickets, door: schema.doors }).from(schema.tickets)
    .innerJoin(schema.doors, eq(schema.doors.id, schema.tickets.doorId))
    .where(eq(schema.tickets.userId, u.id));
  for (const { t, door } of tickets) {
    out.push({
      id: `tk-${t.id}`, kind: t.kind === 'job' ? 'shift' : 'ticket',
      key: t.status === 'cancelled' ? 'Chipta bekor qilindi: {t}' : t.kind === 'job' ? 'Smenaga yozildingiz: {t}' : 'Chipta tayyor: {t}',
      params: { t: door.title, d: t.dateLabel, h: t.time },
      at: t.createdAt.toISOString(), link: t.kind === 'job' ? `/jticket/${t.id}` : `/pticket/${t.id}`,
      tone: t.status === 'cancelled' ? 'neutral' : t.kind === 'job' ? 'green' : 'amber',
    });
  }

  const msgs = await d.select().from(schema.chatMessages)
    .where(and(eq(schema.chatMessages.userId, u.id), eq(schema.chatMessages.from, 'admin')))
    .orderBy(desc(schema.chatMessages.createdAt)).limit(20);
  for (const m of msgs) {
    out.push({
      id: `ch-${m.id}`, kind: 'chat', key: 'Kotibiyatdan yangi xabar', params: {},
      body: m.text || undefined, at: m.createdAt.toISOString(), link: '/chat', tone: 'neutral',
    });
  }

  const disputes = await d.select().from(schema.disputes).where(eq(schema.disputes.userId, u.id));
  for (const ds of disputes) {
    ds.log.slice(1).forEach((e, i) => {
      out.push({
        id: `ds-${ds.id}-${i}`, kind: 'dispute', key: 'Soʻrov {n}: holat yangilandi', params: { n: ds.id },
        body: e.t, at: e.iso ?? ds.createdAt.toISOString(), link: `/dview/${ds.id}`, tone: 'neutral',
      });
    });
  }

  if (u.notif?.fresh !== false) {
    const since = new Date(Math.max(Date.now() - FRESH_DAYS * 864e5, u.createdAt.getTime() - 3 * 864e5));
    const fresh = await d.select().from(schema.doors)
      .where(and(eq(schema.doors.active, true), gt(schema.doors.createdAt, since)))
      .orderBy(desc(schema.doors.createdAt)).limit(3);
    for (const door of fresh) {
      out.push({
        id: `dr-${door.id}`, kind: 'door', key: 'Yangi eshik ochildi: {t}', params: { t: door.title, p: door.prof },
        at: door.createdAt.toISOString(), link: door.type === 'premium' ? `/exp/${door.id}` : `/job/${door.id}`,
        tone: door.type === 'premium' ? 'amber' : 'green',
      });
    }
  }

  return out
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 60)
    .map((n) => ({ ...n, unread: new Date(n.at) > seen }));
}

export const notifications = new Hono<Env>();
notifications.use('*', requireUser);

notifications.get('/', async (c) => c.json(await notificationsFor(c.get('user'))));

notifications.post('/seen', async (c) => {
  await db().update(schema.users).set({ notifSeenAt: new Date() }).where(eq(schema.users.id, c.get('user').id));
  return c.json({ ok: true });
});
