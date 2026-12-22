/**
 * End-to-end flow against a running API (default: the deployed one).
 *
 *   API_URL   base URL incl. /v1   (default https://birkun-api.vercel.app/v1)
 *   ADMIN_KEY x-admin-key for /admin (required, else the suite is skipped)
 *
 * Env is read from apps/api/.env when present. The test user is created with a
 * random phone and soft-deleted afterwards; the job booking is cancelled so the
 * door's seat count is restored.
 * When DATABASE_URL is available (apps/api/.env) the test user and every row it created
 * (letters, payments, tickets, chat, disputes, saved doors…) are hard-deleted at the end,
 * so repeated runs leave no trace (e.g. door letter counters don't creep up).
 */
import { describe, test, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { neon } from '@neondatabase/serverless';

config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

const API = (process.env.API_URL || 'https://birkun-api.vercel.app/v1').replace(/\/+$/, '');
const ADMIN_KEY = process.env.ADMIN_KEY || '';
const JOB_BONUS = 40_000;
const SERVICE_FEE = 0.05;
const AUTO_REPLY_RE = /Murojaatingiz qabul qilindi/;

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const s: {
  skip?: string;
  phone: string;
  token?: string;
  userId?: string;
  isNew?: boolean;
  letterId?: string;
  cardId?: string;
  bookingId?: string;
  bookingCancelled?: boolean;
  kofeFreeBefore?: number;
  disputeId?: string;
} = { phone: '90' + String(Math.floor(Math.random() * 1e7)).padStart(7, '0') };

async function call(method: string, path: string, opts: { body?: unknown; auth?: boolean; admin?: boolean } = {}) {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.auth !== false && s.token) headers.Authorization = `Bearer ${s.token}`;
  if (opts.admin) headers['x-admin-key'] = ADMIN_KEY;
  const res = await fetch(API + path, {
    method, headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const text = await res.text();
  let data: Json;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

/** Assert status; the failure message contains only method, path, status and response body. */
function expectStatus(r: { status: number; data: Json }, status: number, what: string) {
  assert.equal(r.status, status, `${what}: expected ${status}, got ${r.status} ${JSON.stringify(r.data)}`);
}

async function kofeFree() {
  const r = await call('GET', '/doors/kofe', { auth: false });
  expectStatus(r, 200, 'GET /doors/kofe');
  return r.data.free as number;
}

describe('BirKun e2e flow', { skip: ADMIN_KEY ? false : 'ADMIN_KEY is not set (env or apps/api/.env) — skipping e2e suite' }, () => {
  /** Sequential step; skipped once a previous step decided the flow can't continue. */
  const step = (name: string, fn: () => Promise<void>) =>
    test(name, async (t) => {
      if (s.skip) return t.skip(s.skip);
      try {
        await fn();
      } catch (e) {
        s.skip ??= `previous step failed: ${name}`;
        throw e;
      }
    });

  after(async () => {
    const problems: string[] = [];
    if (s.token && s.bookingId && !s.bookingCancelled) {
      const r = await call('POST', `/bookings/${s.bookingId}/cancel`);
      if (r.status === 200) s.bookingCancelled = true;
      else problems.push(`cancel booking: ${r.status} ${JSON.stringify(r.data)}`);
    }
    if (s.token && s.isNew) {
      const r = await call('DELETE', '/me');
      if (r.status !== 200) problems.push(`DELETE /me: ${r.status} ${JSON.stringify(r.data)}`);
    }
    if (s.userId && s.isNew && process.env.DATABASE_URL) {
      try {
        const sql = neon(process.env.DATABASE_URL);
        for (const t of ['saved_doors', 'tickets', 'disputes', 'chat_messages', 'user_promos', 'payments', 'bookings', 'cards', 'letters']) {
          await sql.query(`delete from ${t} where user_id = $1`, [s.userId]);
        }
        await sql.query('delete from promos where owner_id = $1', [s.userId]);
        await sql.query('delete from users where id = $1', [s.userId]);
        await sql.query('delete from otp_codes where phone = $1', ['+998' + s.phone]);
        console.log('# cleanup ok: test user purged');
      } catch (e) {
        problems.push(`purge: ${(e as Error).message}`);
      }
    }
    if (s.kofeFreeBefore !== undefined) {
      const free = await kofeFree();
      if (free !== s.kofeFreeBefore) problems.push(`kofe free seats: before=${s.kofeFreeBefore} after=${free}`);
      else console.log(`# cleanup ok: kofe free seats restored (${free})`);
    }
    assert.deepEqual(problems, [], 'cleanup problems');
  });

  step('API is reachable', async () => {
    const r = await call('GET', '/doors/kofe', { auth: false });
    expectStatus(r, 200, 'GET /doors/kofe');
    s.kofeFreeBefore = r.data.free;
    assert.equal(typeof s.kofeFreeBefore, 'number');
  });

  step('POST /auth/otp returns devCode', async () => {
    const r = await call('POST', '/auth/otp', { body: { phone: s.phone }, auth: false });
    expectStatus(r, 200, 'POST /auth/otp');
    assert.equal(r.data.ok, true);
    if (!r.data.devCode) {
      s.skip = 'SMS provider is configured (no devCode returned) — cannot log in automatically';
      return;
    }
    assert.match(r.data.devCode, /^\d{4}$/);
    (s as Json).code = r.data.devCode;
  });

  step('POST /auth/verify → token for a new user', async () => {
    const r = await call('POST', '/auth/verify', { body: { phone: s.phone, code: (s as Json).code, name: 'E2E' }, auth: false });
    expectStatus(r, 200, 'POST /auth/verify');
    assert.equal(typeof r.data.token, 'string');
    assert.equal(r.data.user.phone, '+998' + s.phone);
    s.isNew = r.data.isNew;
    s.token = r.data.token;
    s.userId = r.data.user.id;
    if (!s.isNew) {
      // Random phone collided with a real account: never touch it.
      s.token = undefined;
      s.skip = 'random phone belongs to an existing user — aborting without changes';
      assert.fail(s.skip);
    }
  });

  step('PATCH /me saves the anketa', async () => {
    const anketa = { name: 'E2E', surname: 'Test', city: 'Toshkent', profession: 'QA muhandis', dream: 'Uchuvchi boʻlish', about: 'Avtomatik test foydalanuvchisi', onboarded: true };
    const r = await call('PATCH', '/me', { body: anketa });
    expectStatus(r, 200, 'PATCH /me');
    for (const [k, v] of Object.entries(anketa)) assert.equal(r.data[k], v, k);
    const g = await call('GET', '/me');
    expectStatus(g, 200, 'GET /me');
    assert.equal(g.data.profession, 'QA muhandis');
    assert.equal(g.data.onboarded, true);
  });

  step('GET /doors lists premium and job doors', async () => {
    const r = await call('GET', '/doors');
    expectStatus(r, 200, 'GET /doors');
    assert.ok(Array.isArray(r.data));
    assert.ok(r.data.some((d: Json) => d.type === 'premium'), 'premium door present');
    assert.ok(r.data.some((d: Json) => d.type === 'job'), 'job door present');
    assert.ok(r.data.some((d: Json) => d.id === 'avi'), 'avi present');
    assert.ok(r.data.some((d: Json) => d.id === 'kofe'), 'kofe present');
  });

  const letterBody = 'Assalomu alaykum! Bolaligimdan beri samoga qarab, bir kun kabinada oʻtirishni orzu qilaman. (e2e)';

  step('POST /letters to avi', async () => {
    assert.ok(letterBody.length >= 40);
    const r = await call('POST', '/letters', { body: { doorId: 'avi', dateIdx: 1, body: letterBody } });
    expectStatus(r, 201, 'POST /letters');
    assert.equal(r.data.status, 'sent');
    assert.equal(r.data.doorId, 'avi');
    assert.equal(r.data.dateIdx, 1);
    assert.equal(r.data.paid, false);
    assert.equal(r.data.door.id, 'avi');
    s.letterId = r.data.id;
  });

  step('duplicate letter → 409', async () => {
    const r = await call('POST', '/letters', { body: { doorId: 'avi', dateIdx: 0, body: letterBody } });
    expectStatus(r, 409, 'POST /letters (duplicate)');
    assert.equal(typeof r.data.error, 'string');
  });

  step('admin accepts the letter', async () => {
    const r = await call('POST', `/admin/letters/${s.letterId}/status`, { body: { status: 'accepted' }, admin: true, auth: false });
    expectStatus(r, 200, 'POST /admin/letters/:id/status');
    assert.equal(r.data.status, 'accepted');
    assert.ok(r.data.verdictBody);
  });

  step('POST /letters/:id/open returns the verdict', async () => {
    const r = await call('POST', `/letters/${s.letterId}/open`);
    expectStatus(r, 200, 'POST /letters/:id/open');
    assert.equal(r.data.status, 'accepted');
    assert.equal(typeof r.data.verdictBody, 'string');
    assert.ok(r.data.verdictBody.length > 0);
    assert.ok(r.data.openedAt);
  });

  step('POST /cards detects Uzcard and stores last4 only', async () => {
    const r = await call('POST', '/cards', { body: { number: '8600 1234 5678 4127', exp: '12/28' } });
    expectStatus(r, 201, 'POST /cards');
    assert.equal(r.data.brand, 'Uzcard');
    assert.equal(r.data.last4, '4127');
    assert.equal(JSON.stringify(r.data).includes('86001234'), false, 'full number not stored');
    s.cardId = r.data.id;
    const me = await call('GET', '/me');
    assert.equal(me.data.mainCardId, s.cardId);
    assert.equal(me.data.payoutCardId, s.cardId);
  });

  step('POST /promos/apply yangi-azo', async () => {
    const r = await call('POST', '/promos/apply', { body: { code: 'yangi-azo' } });
    expectStatus(r, 200, 'POST /promos/apply');
    assert.equal(r.data.type, 'chegirma');
    assert.ok(r.data.value > 0);
    assert.equal(r.data.user.promo?.code, 'YANGI-AZO');
  });

  step('GET /payments/quote/:letterId has a discount', async () => {
    const r = await call('GET', `/payments/quote/${s.letterId}`);
    expectStatus(r, 200, 'GET /payments/quote');
    assert.ok(r.data.discount > 0, 'discount > 0');
    assert.equal(r.data.promoCode, 'YANGI-AZO');
    const sum = r.data.lines.reduce((a: number, l: Json) => a + l.v, 0);
    assert.equal(sum, r.data.total, 'lines add up to total');
  });

  step('POST /payments → premium ticket', async () => {
    const r = await call('POST', '/payments', { body: { letterId: s.letterId, cardId: s.cardId } });
    expectStatus(r, 201, 'POST /payments');
    assert.equal(r.data.payment.status, 'paid');
    assert.ok(r.data.payment.discount > 0);
    assert.equal(r.data.ticket.kind, 'premium');
    assert.equal(r.data.ticket.letterId, s.letterId);
    assert.match(r.data.ticket.serial, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    const dup = await call('POST', '/payments', { body: { letterId: s.letterId, cardId: s.cardId } });
    expectStatus(dup, 409, 'POST /payments (duplicate)');
  });

  step('POST /bookings kofe → booking + ticket, one seat taken', async () => {
    const before = await kofeFree();
    assert.ok(before > 0, 'kofe has a free seat');
    const r = await call('POST', '/bookings', { body: { doorId: 'kofe' } });
    expectStatus(r, 201, 'POST /bookings');
    s.bookingId = r.data.booking.id;
    assert.equal(r.data.booking.status, 'booked');
    assert.equal(r.data.ticket.kind, 'job');
    assert.equal(r.data.ticket.bookingId, s.bookingId);
    assert.equal(await kofeFree(), before - 1);
  });

  step('GET /bookings/:id receipt = wage + bonus − 5% fee', async () => {
    const r = await call('GET', `/bookings/${s.bookingId}`);
    expectStatus(r, 200, 'GET /bookings/:id');
    const { wage, bonus, fee, total } = r.data.receipt;
    assert.equal(bonus, JOB_BONUS);
    assert.equal(fee, Math.round((wage + JOB_BONUS) * SERVICE_FEE));
    assert.equal(total, wage + JOB_BONUS - fee);
    assert.equal(wage, r.data.door.amount);
  });

  step('POST /chat then GET /chat has the system auto-reply', async () => {
    const p = await call('POST', '/chat', { body: { text: 'Salom, bu avtomatik test xabari' } });
    expectStatus(p, 201, 'POST /chat');
    assert.equal(p.data.from, 'user');
    const g = await call('GET', '/chat');
    expectStatus(g, 200, 'GET /chat');
    assert.ok(g.data.some((m: Json) => m.from === 'user' && m.id === p.data.id));
    assert.ok(g.data.some((m: Json) => m.from === 'system' && AUTO_REPLY_RE.test(m.text)), 'system auto-reply present');
  });

  step('admin chat reply → GET /me unreadChat ≥ 1', async () => {
    const r = await call('POST', `/admin/chats/${s.userId}`, { body: { text: 'Kotibiyat: e2e javob' }, admin: true, auth: false });
    expectStatus(r, 201, 'POST /admin/chats/:userId');
    const me = await call('GET', '/me');
    expectStatus(me, 200, 'GET /me');
    assert.ok(me.data.unreadChat >= 1, `unreadChat=${me.data.unreadChat}`);
  });

  step('POST /disputes for the booking', async () => {
    const r = await call('POST', '/disputes', {
      body: { orderKind: 'booking', orderId: s.bookingId, kind: 'Boshqa', text: 'Avtomatik test: ariza' },
    });
    expectStatus(r, 201, 'POST /disputes');
    assert.match(r.data.id, /^N-\d{4}$/);
    assert.equal(r.data.status, 'yangi');
    assert.equal(r.data.log.length, 1);
    s.disputeId = r.data.id;
  });

  step('admin sets dispute to tolandi → visible with a log entry', async () => {
    const note = 'E2E: pul qaytarildi';
    const a = await call('POST', `/admin/disputes/${s.disputeId}`, { body: { status: 'tolandi', note }, admin: true, auth: false });
    expectStatus(a, 200, 'POST /admin/disputes/:id');
    const r = await call('GET', `/disputes/${s.disputeId}`);
    expectStatus(r, 200, 'GET /disputes/:id');
    assert.equal(r.data.status, 'tolandi');
    assert.equal(r.data.log.length, 2);
    assert.equal(r.data.log.at(-1).t, note);
    assert.equal(typeof r.data.log.at(-1).at, 'string');
  });

  step('saved doors: PUT → ids/list → DELETE', async () => {
    expectStatus(await call('PUT', '/saved/avi'), 200, 'PUT /saved/avi');
    expectStatus(await call('PUT', '/saved/avi'), 200, 'PUT /saved/avi (idempotent)');
    const ids = await call('GET', '/saved/ids');
    expectStatus(ids, 200, 'GET /saved/ids');
    assert.deepEqual(ids.data, ['avi']);
    const list = await call('GET', '/saved');
    expectStatus(list, 200, 'GET /saved');
    assert.equal(list.data[0].id, 'avi');
    assert.equal(typeof list.data[0].letters, 'number');
    const me = await call('GET', '/me');
    assert.equal(me.data.savedCount, 1);
    expectStatus(await call('PUT', '/saved/nope-door'), 404, 'PUT /saved/unknown');
    expectStatus(await call('DELETE', '/saved/avi'), 200, 'DELETE /saved/avi');
    assert.deepEqual((await call('GET', '/saved/ids')).data, []);
  });

  step('notifications feed: verdict, ticket, shift, chat, dispute → seen clears unread', async () => {
    const r = await call('GET', '/notifications');
    expectStatus(r, 200, 'GET /notifications');
    const kinds = new Set(r.data.map((n: Json) => n.kind));
    for (const k of ['letter', 'verdict', 'ticket', 'shift', 'chat', 'dispute']) assert.ok(kinds.has(k), `has ${k}: ${[...kinds]}`);
    for (const n of r.data) {
      assert.equal(typeof n.key, 'string');
      assert.equal(typeof n.unread, 'boolean');
      assert.ok(!Number.isNaN(Date.parse(n.at)), `valid date ${n.at}`);
    }
    const sorted = [...r.data].sort((a: Json, b: Json) => b.at.localeCompare(a.at));
    assert.deepEqual(r.data.map((n: Json) => n.id), sorted.map((n: Json) => n.id), 'newest first');
    assert.ok((await call('GET', '/me')).data.unreadNotif > 0);
    expectStatus(await call('POST', '/notifications/seen'), 200, 'POST /notifications/seen');
    assert.equal((await call('GET', '/me')).data.unreadNotif, 0);
  });

  step('avatar: PATCH /me with a data URL, junk rejected, null removes', async () => {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const a = await call('PATCH', '/me', { body: { avatar: png } });
    expectStatus(a, 200, 'PATCH /me avatar');
    assert.equal(a.data.avatar, png);
    expectStatus(await call('PATCH', '/me', { body: { avatar: 'javascript:alert(1)' } }), 400, 'PATCH /me bad avatar');
    const n = await call('PATCH', '/me', { body: { avatar: null } });
    assert.equal(n.data.avatar, null);
  });

  step('chat photo message', async () => {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const r = await call('POST', '/chat', { body: { image: png } });
    expectStatus(r, 201, 'POST /chat image only');
    assert.equal(r.data.image, png);
    expectStatus(await call('POST', '/chat', { body: { text: '   ' } }), 400, 'POST /chat empty');
  });
});
