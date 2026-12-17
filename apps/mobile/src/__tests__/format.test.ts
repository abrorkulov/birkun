import * as format from '@/lib/format';
import { cap, clock, fmt, greeting, hm, initials, mln, som, todayKicker } from '@/lib/format';

describe('lib/format', () => {
  afterEach(() => jest.useRealTimers());

  it('exports exactly the helpers covered here (add tests when adding exports)', () => {
    expect(Object.keys(format).sort()).toEqual(
      ['cap', 'clock', 'fmt', 'greeting', 'hm', 'initials', 'mln', 'som', 'todayKicker'],
    );
  });

  describe('fmt', () => {
    it.each([
      [0, '0'],
      [999, '999'],
      [1000, '1 000'],
      [1234567, '1 234 567'],
      [1234.6, '1 235'],
      [-1234567, '-1 234 567'],
    ])('fmt(%p) -> %p', (n, out) => expect(fmt(n)).toBe(out));
  });

  describe('mln', () => {
    it.each([
      [9_800_000, '9,8 mln soʻm'],
      [12_345_678, '12,3 mln soʻm'],
      [1_000_000, '1,0 mln soʻm'],
      [0, '0,0 mln soʻm'],
    ])('mln(%p) -> %p', (n, out) => expect(mln(n)).toBe(out));
  });

  it('som groups thousands and appends the currency', () => {
    expect(som(150000)).toBe('150 000 soʻm');
    expect(som(0)).toBe('0 soʻm');
  });

  describe('clock', () => {
    it.each([
      [0, '00:00:00'],
      [59.9, '00:00:59'],
      [24138, '06:42:18'],
      [86399, '23:59:59'],
      [360000, '100:00:00'],
      [-5, '00:00:00'],
    ])('clock(%p) -> %p', (t, out) => expect(clock(t)).toBe(out));
  });

  describe('hm', () => {
    it('formats a Date as zero-padded HH:MM', () => {
      expect(hm(new Date(2026, 10, 12, 9, 5))).toBe('09:05');
      expect(hm(new Date(2026, 10, 12, 23, 59))).toBe('23:59');
    });
    it('accepts an ISO string', () => {
      expect(hm('2026-11-12T07:30:00')).toBe('07:30'); // no zone -> local time
    });
    it('defaults to now', () => {
      jest.useFakeTimers({ now: new Date(2026, 11, 15, 14, 7) });
      expect(hm()).toBe('14:07');
    });
  });

  describe('initials', () => {
    it.each([
      ['Rustam Aliyev', 'RA'],
      ['  kamola  ', 'K'],
      ['ali vali gani', 'AV'],
      ['', 'B'],
      ['   ', 'B'],
    ])('initials(%p) -> %p', (name, out) => expect(initials(name)).toBe(out));
  });

  it('cap keeps the first char and lowercases the rest', () => {
    expect(cap('AVIATSIYA')).toBe('Aviatsiya');
    expect(cap('oSHXONA')).toBe('oshxona');
    expect(cap('')).toBe('');
  });

  describe('todayKicker', () => {
    it('formats weekday and day-month in Uzbek caps', () => {
      expect(todayKicker(new Date(2026, 10, 12))).toBe('PAYSHANBA · 12-NOYABR');
      expect(todayKicker(new Date(2026, 0, 4))).toBe('YAKSHANBA · 4-YANVAR');
    });
    it('defaults to today', () => {
      jest.useFakeTimers({ now: new Date(2026, 11, 15, 10, 0) });
      expect(todayKicker()).toBe('SESHANBA · 15-DEKABR');
    });
  });

  describe('greeting', () => {
    it.each([
      [0, 'Xayrli tun'],
      [4, 'Xayrli tun'],
      [5, 'Xayrli tong'],
      [11, 'Xayrli tong'],
      [12, 'Xayrli kun'],
      [17, 'Xayrli kun'],
      [18, 'Xayrli kech'],
      [23, 'Xayrli kech'],
    ])('at %p:00 -> %p', (h, out) => expect(greeting(new Date(2026, 10, 12, h, 30))).toBe(out));

    it('defaults to the current time', () => {
      jest.useFakeTimers({ now: new Date(2026, 11, 15, 19, 0) });
      expect(greeting()).toBe('Xayrli kech');
    });
  });
});
