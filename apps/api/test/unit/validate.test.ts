import { test } from 'node:test';
import assert from 'node:assert/strict';
import { imageDataUrl } from '../../src/lib/validate.ts';

const PNG_1PX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('imageDataUrl accepts jpeg / png / webp data URLs', () => {
  assert.ok(imageDataUrl.safeParse(PNG_1PX).success);
  assert.ok(imageDataUrl.safeParse('data:image/jpeg;base64,/9j/4AAQSkZJRg==').success);
  assert.ok(imageDataUrl.safeParse('data:image/webp;base64,UklGRg==').success);
});

test('imageDataUrl rejects other schemes, types and junk', () => {
  for (const bad of [
    'https://example.com/a.png',
    'data:text/html;base64,PGgxPmhpPC9oMT4=',
    'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    'data:image/png;base64,not base64!',
    'data:image/png,rawdata',
    '',
  ]) assert.equal(imageDataUrl.safeParse(bad).success, false, bad);
});

test('imageDataUrl rejects oversized payloads', () => {
  const big = 'data:image/jpeg;base64,' + 'A'.repeat(700_001);
  const r = imageDataUrl.safeParse(big);
  assert.equal(r.success, false);
  assert.match(r.error!.issues[0].message, /katta/);
});
