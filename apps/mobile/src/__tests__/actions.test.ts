import { parseUzDate } from '@/lib/actions';

describe('parseUzDate', () => {
  const now = new Date('2026-12-19T09:00:00Z');

  it('reads the API date labels in Tashkent time (UTC+5)', () => {
    expect(parseUzDate('Pa, 24-dek', '06:30', now)?.toISOString()).toBe('2026-12-24T01:30:00.000Z');
    expect(parseUzDate('Ju, 18-dekabr', '05:00', now)?.toISOString()).toBe('2026-12-18T00:00:00.000Z');
  });

  it('knows every month code the API writes, including iyn / iyl', () => {
    const codes = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
    codes.forEach((m, i) => {
      const d = parseUzDate(`Du, 10-${m}`, '12:00', new Date('2026-01-01T00:00:00Z'));
      expect(d?.getUTCMonth()).toBe(i);
    });
  });

  it('rolls a date that is long past into next year', () => {
    expect(parseUzDate('Se, 5-yan', '09:00', now)?.getUTCFullYear()).toBe(2027);
  });

  it('returns null for labels without a date', () => {
    expect(parseUzDate('ertaga', '09:00', now)).toBeNull();
    expect(parseUzDate('12-xyz', '09:00', now)).toBeNull();
  });
});
