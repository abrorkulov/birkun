/**
 * Route behaviour that is decided before the database is touched.
 * DATABASE_URL is removed so any accidental DB access would surface as a 500.
 */
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { sign, verify } from 'hono/jwt';

delete process.env.DATABASE_URL;
const JWT_SECRET = 'unit-test-jwt-secret';
const ADMIN_KEY = 'unit-test-admin-key';
process.env.JWT_SECRET = JWT_SECRET;
process.env.ADMIN_KEY = ADMIN_KEY;
delete process.env.ESKIZ_EMAIL;
delete process.env.ESKIZ_PASSWORD;

const { default: app } = await import('../../src/index.js');
const { issueToken } = await import('../../src/lib/auth.js');

// Silence hono/logger output during the run.
const origLog = console.log;
before(() => { console.log = () => {}; });
after(() => { console.log = origLog; });

const json = (body: unknown, headers: Record<string, string> = {}) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

async function expectError(res: Response, status: number, msg?: RegExp) {
  assert.equal(res.status, status);
  const b = (await res.json()) as { error?: unknown };
  assert.equal(typeof b.error, 'string');
  assert.ok((b.error as string).length > 0);
  if (msg) assert.match(b.error as string, msg);
  return b.error as string;
}

describe('basic routes', () => {
  test('GET /health', async () => {
    const res = await app.request('/health');
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
  });

  test('GET / returns API info', async () => {
    const res = await app.request('/');
    assert.equal(res.status, 200);
    const b = (await res.json()) as { name: string; ok: boolean };
    assert.equal(b.name, 'BirKun API');
    assert.equal(b.ok, true);
  });

  test('unknown route → 404 JSON {error}', async () => {
    await expectError(await app.request('/nope'), 404);
    await expectError(await app.request('/v1/nope'), 404);
  });

  test('CORS preflight allows Authorization and x-admin-key', async () => {
    const res = await app.request('/v1/me', {
      method: 'OPTIONS',
      headers: { Origin: 'http://example.test', 'Access-Control-Request-Method': 'GET' },
    });
    assert.equal(res.status, 204);
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
    const allow = (res.headers.get('access-control-allow-headers') || '').toLowerCase();
    assert.match(allow, /authorization/);
    assert.match(allow, /x-admin-key/);
  });
});

describe('user auth (requireUser)', () => {
  test('GET /v1/me with no token → 401', async () => {
    await expectError(await app.request('/v1/me'), 401);
  });

  test('non-Bearer Authorization header → 401', async () => {
    await expectError(await app.request('/v1/me', { headers: { Authorization: 'Basic abc' } }), 401);
  });

  test('garbage Bearer token → 401', async () => {
    await expectError(await app.request('/v1/me', { headers: { Authorization: 'Bearer not.a.jwt' } }), 401);
  });

  test('token signed with another secret → 401', async () => {
    const t = await sign({ sub: '00000000-0000-0000-0000-000000000000', exp: Math.floor(Date.now() / 1000) + 60 }, 'other-secret', 'HS256');
    await expectError(await app.request('/v1/me', { headers: { Authorization: `Bearer ${t}` } }), 401);
  });

  test('expired token → 401', async () => {
    const now = Math.floor(Date.now() / 1000);
    const t = await sign({ sub: '00000000-0000-0000-0000-000000000000', iat: now - 120, exp: now - 60 }, JWT_SECRET, 'HS256');
    await expectError(await app.request('/v1/me', { headers: { Authorization: `Bearer ${t}` } }), 401);
  });

  const protectedRoutes: [string, string][] = [
    ['GET', '/v1/me'], ['PATCH', '/v1/me'], ['DELETE', '/v1/me'],
    ['GET', '/v1/letters'], ['POST', '/v1/letters'],
    ['GET', '/v1/cards'], ['POST', '/v1/cards'],
    ['POST', '/v1/promos/apply'],
    ['POST', '/v1/payments'], ['GET', '/v1/payments/quote/x'],
    ['POST', '/v1/bookings'], ['GET', '/v1/tickets'], ['GET', '/v1/orders'],
    ['GET', '/v1/chat'], ['POST', '/v1/chat'],
    ['GET', '/v1/disputes'], ['POST', '/v1/disputes'],
    ['GET', '/v1/saved'], ['GET', '/v1/saved/ids'], ['PUT', '/v1/saved/avi'], ['DELETE', '/v1/saved/avi'],
    ['GET', '/v1/notifications'], ['POST', '/v1/notifications/seen'],
  ];
  for (const [method, path] of protectedRoutes) {
    test(`${method} ${path} without token → 401`, async () => {
      await expectError(await app.request(path, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : '{}' }), 401);
    });
  }
});

describe('issueToken', () => {
  test('produces an HS256 JWT that hono/jwt verify accepts, with sub', async () => {
    const id = '11111111-2222-3333-4444-555555555555';
    const t = await issueToken(id);
    assert.equal(t.split('.').length, 3);
    const p = await verify(t, JWT_SECRET, 'HS256');
    assert.equal(p.sub, id);
    assert.equal(typeof p.iat, 'number');
    assert.equal((p.exp as number) - (p.iat as number), 60 * 60 * 24 * 90);
  });

  test('is rejected with a different secret', async () => {
    const t = await issueToken('abc');
    await assert.rejects(verify(t, 'wrong-secret', 'HS256'));
  });

  test('throws when JWT_SECRET is missing', async () => {
    delete process.env.JWT_SECRET;
    try {
      await assert.rejects(issueToken('abc'), /JWT_SECRET/);
    } finally {
      process.env.JWT_SECRET = JWT_SECRET;
    }
  });
});

describe('admin auth (requireAdmin)', () => {
  test('GET /v1/admin/letters without x-admin-key → 403', async () => {
    await expectError(await app.request('/v1/admin/letters'), 403);
  });

  test('GET /v1/admin/letters with wrong x-admin-key → 403', async () => {
    await expectError(await app.request('/v1/admin/letters', { headers: { 'x-admin-key': 'wrong' } }), 403);
  });

  test('a user Bearer token does not grant admin access', async () => {
    const t = await issueToken('11111111-2222-3333-4444-555555555555');
    await expectError(await app.request('/v1/admin/letters', { headers: { Authorization: `Bearer ${t}` } }), 403);
  });

  test('when ADMIN_KEY is unset, every request is refused (even an empty key)', async () => {
    delete process.env.ADMIN_KEY;
    try {
      await expectError(await app.request('/v1/admin/letters', { headers: { 'x-admin-key': '' } }), 403);
      await expectError(await app.request('/v1/admin/letters', { headers: { 'x-admin-key': 'undefined' } }), 403);
    } finally {
      process.env.ADMIN_KEY = ADMIN_KEY;
    }
  });

  // With the right key, body validation still runs before any DB access.
  test('correct key passes auth; invalid letter status → 400', async () => {
    await expectError(await app.request('/v1/admin/letters/x/status', json({ status: 'maybe' }, { 'x-admin-key': ADMIN_KEY })), 400);
  });

  test('correct key passes auth; invalid dispute status / empty note → 400', async () => {
    await expectError(await app.request('/v1/admin/disputes/N-1', json({ status: 'bekor', note: 'x' }, { 'x-admin-key': ADMIN_KEY })), 400);
    await expectError(await app.request('/v1/admin/disputes/N-1', json({ status: 'tolandi', note: '' }, { 'x-admin-key': ADMIN_KEY })), 400);
  });

  test('correct key passes auth; promo value > 100 → 400', async () => {
    const res = await app.request('/v1/admin/promos/X', {
      ...json({ type: 'chegirma', value: 101, active: true }, { 'x-admin-key': ADMIN_KEY }), method: 'PUT',
    });
    await expectError(res, 400);
  });

  test('correct key passes auth; empty chat reply → 400', async () => {
    await expectError(await app.request('/v1/admin/chats/u1', json({ text: '   ' }, { 'x-admin-key': ADMIN_KEY })), 400);
  });
});

describe('POST /v1/auth/otp validation', () => {
  test('bad phone → 400 with a message', async () => {
    await expectError(await app.request('/v1/auth/otp', json({ phone: '12345' })), 400, /Telefon/);
  });
  test('missing phone → 400', async () => {
    await expectError(await app.request('/v1/auth/otp', json({})), 400);
  });
  test('non-JSON body → 400', async () => {
    await expectError(await app.request('/v1/auth/otp', { method: 'POST', body: 'phone=901234567' }), 400);
  });
  test('oversized request body → 413 before route handling', async () => {
    const res = await app.request('/v1/auth/otp', json({ phone: '9'.repeat(1_000_100) }));
    await expectError(res, 413, /katta/);
  });
  test('production without SMS credentials → 503 without touching the database', async () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      await expectError(await app.request('/v1/auth/otp', json({ phone: '901234567' })), 503, /SMS/);
    } finally {
      if (previous === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previous;
    }
  });
});

describe('POST /v1/auth/verify validation', () => {
  test('3-digit code → 400', async () => {
    await expectError(await app.request('/v1/auth/verify', json({ phone: '901234567', code: '123' })), 400, /4/);
  });
  test('non-numeric code → 400', async () => {
    await expectError(await app.request('/v1/auth/verify', json({ phone: '901234567', code: 'abcd' })), 400);
  });
  test('valid code but bad phone → 400', async () => {
    await expectError(await app.request('/v1/auth/verify', json({ phone: '1', code: '1234' })), 400, /Telefon/);
  });
  test('name longer than 60 chars → 400', async () => {
    await expectError(await app.request('/v1/auth/verify', json({ phone: '901234567', code: '1234', name: 'x'.repeat(61) })), 400);
  });
});
