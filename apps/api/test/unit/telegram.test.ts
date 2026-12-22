/** Telegram sign-in bot: who gets a code, and who may call the webhook. No network, no database. */
import { afterEach, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { HTTPException } from 'hono/http-exception';

delete process.env.DATABASE_URL;
delete process.env.TELEGRAM_BOT_TOKEN;
delete process.env.PUBLIC_API_URL;
process.env.JWT_SECRET = 'unit-test-jwt-secret';

const { default: app } = await import('../../src/index.js');
const { ensureBot, handleUpdate, webhookSecret } = await import('../../src/lib/telegram.js');

type Sent = { chat_id: number; text: string; reply_markup: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const run = async (message: object, issue: (p: string) => Promise<string> = async () => '4821') => {
  const sent: Sent[] = [];
  const asked: string[] = [];
  await handleUpdate(
    { message: { chat: { id: 7, type: 'private' }, from: { id: 7, language_code: 'uz' }, ...message } } as never,
    (p) => { asked.push(p); return issue(p); },
    async (p) => { sent.push(p as Sent); },
  );
  return { sent, asked };
};

describe('handleUpdate', () => {
  test('/start asks for the number with a contact button', async () => {
    const { sent, asked } = await run({ text: '/start app' });
    assert.equal(asked.length, 0);
    assert.equal(sent[0].reply_markup.keyboard[0][0].request_contact, true);
  });

  test('own contact gets a code for that number', async () => {
    for (const phone_number of ['998901234567', '+998901234567']) {
      const { sent, asked } = await run({ contact: { phone_number, user_id: 7 } });
      assert.deepEqual(asked, ['+998901234567']);
      assert.match(sent[0].text, /4821/);
      assert.match(sent[0].text, /\+998 90 123 45 67/);
      assert.equal(sent[0].reply_markup.inline_keyboard[0][0].copy_text.text, '4821');
    }
  });

  test('someone else’s contact never gets a code', async () => {
    for (const contact of [{ phone_number: '998901234567', user_id: 8 }, { phone_number: '998901234567' }]) {
      const { sent, asked } = await run({ contact });
      assert.equal(asked.length, 0);
      assert.doesNotMatch(sent[0].text, /4821/);
    }
  });

  test('foreign numbers are refused, also 9-digit ones', async () => {
    for (const phone_number of ['298123456', '79161234567', '+88812345678', '99890123456']) {
      const { asked } = await run({ contact: { phone_number, user_id: 7 } });
      assert.equal(asked.length, 0, phone_number);
    }
  });

  test('groups and bots are ignored', async () => {
    const contact = { phone_number: '998901234567', user_id: 7 };
    assert.equal((await run({ chat: { id: 7, type: 'group' }, contact })).sent.length, 0);
    assert.equal((await run({ from: { id: 7, is_bot: true }, contact })).sent.length, 0);
  });

  test('answers in the language of the Telegram app', async () => {
    assert.match((await run({ from: { id: 7, language_code: 'ru' }, text: 'x' })).sent[0].text, /Привет/);
    assert.match((await run({ from: { id: 7, language_code: 'en-US' }, text: 'x' })).sent[0].text, /Hi!/);
    assert.match((await run({ from: { id: 7, language_code: 'de' }, text: 'x' })).sent[0].text, /Salom/);
  });

  test('the hourly limit is explained', async () => {
    const { sent } = await run({ contact: { phone_number: '998901234567', user_id: 7 } }, async () => { throw new HTTPException(429); });
    assert.match(sent[0].text, /Bir soatdan/);
  });
});

describe('webhook and /auth/methods', () => {
  const realFetch = globalThis.fetch;
  const log = console.log;
  const error = console.error;
  let calls: { method: string; body: any }[] = []; // eslint-disable-line @typescript-eslint/no-explicit-any
  let hook = '';
  let down = false;
  const env = { ...process.env };

  beforeEach(() => {
    console.log = () => {};
    console.error = () => {};
    calls = []; hook = ''; down = false;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      const method = String(url).split('/').pop()!;
      calls.push({ method, body: JSON.parse(String(init.body)) });
      if (down) throw new TypeError('fetch failed');
      const result = method === 'getMe' ? { username: 'BirKunTestBot' } : method === 'getWebhookInfo' ? { url: hook } : true;
      return new Response(JSON.stringify({ ok: true, result }));
    }) as typeof fetch;
  });
  afterEach(() => { globalThis.fetch = realFetch; console.log = log; console.error = error; process.env = { ...env }; });

  const post = (body: unknown, secret?: string) => app.request('/v1/telegram/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(secret ? { 'x-telegram-bot-api-secret-token': secret } : {}) },
    body: JSON.stringify(body),
  });

  test('everything is off without a token', async () => {
    assert.equal((await post({})).status, 404);
    assert.equal(((await (await app.request('/v1/auth/methods')).json()) as { telegram: null }).telegram, null);
    assert.equal(calls.length, 0);
  });

  test('a wrong or missing secret is refused', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '1:a';
    assert.equal((await post({})).status, 401);
    assert.equal((await post({}, 'nope')).status, 401);
    assert.equal(calls.length, 0);
  });

  test('the right secret is answered; broken bodies and send errors still give 200', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '1:a';
    const secret = await webhookSecret();
    const start = { message: { chat: { id: 7, type: 'private' }, from: { id: 7 }, text: '/start' } };
    assert.equal((await post(start, secret)).status, 200);
    assert.equal(calls[0].method, 'sendMessage');
    assert.equal((await post(null, secret)).status, 200);
    down = true;
    assert.equal((await post(start, secret)).status, 200);
  });

  test('production registers its webhook once and reports the bot name', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '2:b';
    process.env.VERCEL_ENV = 'production';
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'api.example.test';
    const res = (await (await app.request('/v1/auth/methods')).json()) as { telegram: string };
    assert.equal(res.telegram, 'BirKunTestBot');
    const set = calls.find((c) => c.method === 'setWebhook')!;
    assert.match(set.body.url, /^https:\/\/api\.example\.test\/v1\/telegram\/webhook\?v=[0-9a-f]{12}$/);
    assert.match(set.body.secret_token, /^[A-Za-z0-9_-]{1,256}$/);
    assert.equal(set.body.secret_token, await webhookSecret());
    const n = calls.length;
    await ensureBot();
    assert.equal(calls.length, n, 'cached');
  });

  test('previews do not touch the webhook', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '3:c';
    process.env.VERCEL_ENV = 'preview';
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'api.example.test';
    assert.equal(await ensureBot(), 'BirKunTestBot');
    assert.deepEqual(calls.map((c) => c.method), ['getMe']);
  });

  test('production without a public address hides the button', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '5:e';
    process.env.NODE_ENV = 'production';
    assert.equal(await ensureBot(), null);
    process.env.TELEGRAM_BOT_TOKEN = '6:f';
    process.env.PUBLIC_API_URL = 'https://api.example.test/';
    assert.equal(await ensureBot(), 'BirKunTestBot');
    assert.match(calls.find((c) => c.method === 'setWebhook')!.body.url, /^https:\/\/api\.example\.test\/v1\//);
  });

  test('an unreachable Telegram hides the button instead of failing', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '4:d';
    down = true;
    assert.equal(await ensureBot(), null);
  });
});
