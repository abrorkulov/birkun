import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { HTTPException } from 'hono/http-exception';
import { fmt, stamp, MONTHS, normalizePhone, serialNo, brandOf, sha256, bad } from '../../src/lib/util.js';

const is400 = (e: unknown) => e instanceof HTTPException && e.status === 400;

describe('fmt', () => {
  test('groups thousands with spaces', () => {
    assert.equal(fmt(0), '0');
    assert.equal(fmt(999), '999');
    assert.equal(fmt(1000), '1 000');
    assert.equal(fmt(1234567), '1 234 567');
    assert.equal(fmt(9800000), '9 800 000');
  });
  test('rounds before formatting', () => {
    assert.equal(fmt(1234.4), '1 234');
    assert.equal(fmt(1234.5), '1 235');
  });
  test('keeps the sign of negative numbers', () => {
    assert.equal(fmt(-490000), '-490 000');
  });
});

describe('stamp', () => {
  test('formats in Tashkent time (UTC+5)', () => {
    assert.equal(stamp(new Date(Date.UTC(2026, 10, 12, 9, 5))), '12-noy 14:05');
  });
  test('rolls over the day / month / year at UTC 19:00', () => {
    assert.equal(stamp(new Date(Date.UTC(2026, 11, 31, 19, 0))), '1-yan 00:00');
    assert.equal(stamp(new Date(Date.UTC(2026, 11, 31, 18, 59))), '31-dek 23:59');
  });
  test('uses the Uzbek short month names', () => {
    assert.deepEqual(MONTHS, ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek']);
    for (let m = 0; m < 12; m++) {
      assert.equal(stamp(new Date(Date.UTC(2026, m, 15, 0, 0))), `15-${MONTHS[m]} 05:00`);
    }
  });
  test('defaults to now', () => {
    assert.match(stamp(), /^\d{1,2}-(yan|fev|mar|apr|may|iyun|iyul|avg|sen|okt|noy|dek) \d{2}:\d{2}$/);
  });
});

describe('normalizePhone', () => {
  test('accepts local, +998 and 998 forms', () => {
    assert.equal(normalizePhone('90 123 45 67'), '+998901234567');
    assert.equal(normalizePhone('+998901234567'), '+998901234567');
    assert.equal(normalizePhone('998901234567'), '+998901234567');
    assert.equal(normalizePhone('+998 (90) 123-45-67'), '+998901234567');
  });
  test('accepts local numbers that themselves start with 998 (operator 99, 8xx)', () => {
    assert.equal(normalizePhone('99 812 34 56'), '+998998123456');
    assert.equal(normalizePhone('+998 99 812 34 56'), '+998998123456');
  });
  test('rejects too short / too long numbers with HTTP 400', () => {
    assert.throws(() => normalizePhone(''), is400);
    assert.throws(() => normalizePhone('90 123 45'), is400);
    assert.throws(() => normalizePhone('+99890123456'), is400);
    assert.throws(() => normalizePhone('90 123 45 678'), is400);
    assert.throws(() => normalizePhone('+9989012345678'), is400);
    assert.throws(() => normalizePhone('+7 901 234 56 78'), is400);
  });
  test('error carries a user-facing message', () => {
    assert.throws(() => normalizePhone('123'), (e) => is400(e) && /Telefon/.test((e as Error).message));
  });
});

describe('serialNo', () => {
  test('is XXXX-XXXX from the unambiguous alphabet', () => {
    for (let i = 0; i < 500; i++) {
      assert.match(serialNo(), /^[ABCDEFGHJKLMNPQRSTUVWXYZ2-9]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ2-9]{4}$/);
    }
  });
  test('never contains look-alike characters', () => {
    const all = Array.from({ length: 500 }, serialNo).join('');
    assert.doesNotMatch(all, /[IO01]/);
  });
  test('is random', () => {
    assert.ok(new Set(Array.from({ length: 200 }, serialNo)).size > 190);
  });
});

describe('brandOf', () => {
  test('9860 → Humo', () => assert.equal(brandOf('9860123412341234'), 'Humo'));
  test('8600 / 5614 → Uzcard', () => {
    assert.equal(brandOf('8600123456784127'), 'Uzcard');
    assert.equal(brandOf('5614123456784127'), 'Uzcard');
  });
  test('anything else → Visa', () => {
    assert.equal(brandOf('4111111111111111'), 'Visa');
    assert.equal(brandOf('5500000000000004'), 'Visa');
    assert.equal(brandOf(''), 'Visa');
  });
});

describe('sha256', () => {
  test('matches known vectors', async () => {
    assert.equal(await sha256(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    assert.equal(await sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  test('hashes UTF-8 bytes', async () => {
    // "oʻ" contains U+02BB; must be hashed as UTF-8, 64 hex chars
    assert.match(await sha256('koʻp'), /^[0-9a-f]{64}$/);
    assert.notEqual(await sha256('koʻp'), await sha256("ko'p"));
  });
});

describe('bad', () => {
  test('throws an HTTPException with the given status', () => {
    assert.throws(() => bad('x'), (e) => e instanceof HTTPException && e.status === 400 && e.message === 'x');
    assert.throws(() => bad('y', 409), (e) => e instanceof HTTPException && e.status === 409);
  });
});

describe('tashkentStart', () => {
  test('local Tashkent time → UTC (UTC+5)', async () => {
    const { tashkentStart } = await import('../../src/lib/util.ts');
    assert.equal(tashkentStart('2026-12-24', '06:30')?.toISOString(), '2026-12-24T01:30:00.000Z');
    assert.equal(tashkentStart('2026-12-24', '03:00')?.toISOString(), '2026-12-23T22:00:00.000Z');
  });
  test('missing or malformed date → null', async () => {
    const { tashkentStart } = await import('../../src/lib/util.ts');
    assert.equal(tashkentStart(undefined), null);
    assert.equal(tashkentStart('24-dek'), null);
  });
});
