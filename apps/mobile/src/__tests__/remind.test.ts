import { dayHours } from '@/components/v3/work/helpers';
import { doorFor } from '@/components/v3/work/achievements';
import { translate } from '@/i18n';
import { remindersFor } from '@/lib/remind';
import { sunTimes } from '@/lib/sun';
import type { Door, Ticket } from '@/lib/types';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }));

const t = (s: string, v?: Record<string, string | number>) => translate(1, s, v);
const door = (o: Partial<Door> = {}) => ({ id: 'kofe', type: 'job', title: 'Barista: ertalabki smena', prof: 'KOFEXONA', codeSub: 'kofexona', startTime: '07:00', endTime: '14:00', hours: 7, free: 2, place: 'Chilonzor', dress: '', plan: [], ...o }) as unknown as Door;
const ticket = (o: Partial<Ticket> = {}) => ({ id: 'x', kind: 'job', status: 'active', dateLabel: 'Ju, 25-dek', time: '07:00', door: door(), createdAt: '2026-12-20T00:00:00Z', ...o }) as unknown as Ticket;
const at = (s: string) => +new Date(`${s}+05:00`); // Tashkent

describe('reminders for booked days', () => {
  it('rings a day and two hours before, in Tashkent time', () => {
    const r = remindersFor([ticket()], t, at('2026-12-22T12:00:00'));
    expect(r.map((x) => +x.at)).toEqual([at('2026-12-24T07:00:00'), at('2026-12-25T05:00:00')]);
    expect(r[0].url).toBe('/jticket/x');
  });
  it('leaves out moments that have passed and tickets that are not active', () => {
    expect(remindersFor([ticket()], t, at('2026-12-24T20:00:00'))).toHaveLength(1);
    expect(remindersFor([ticket()], t, at('2026-12-25T06:00:00'))).toHaveLength(0);
    expect(remindersFor([ticket({ status: 'cancelled' })], t, at('2026-12-22T12:00:00'))).toHaveLength(0);
  });
});

it('takes the length of a day from the clock when the server sends 0', () => {
  expect(dayHours(door())).toBe(7);
  expect(dayHours(door({ hours: 0, startTime: '06:30', endTime: '15:00' }))).toBe(8.5);
  expect(dayHours(door({ hours: 0, startTime: '18:00', endTime: '01:00' }))).toBe(7);
});

it('finds an open door that would earn a badge', () => {
  const early = door({ id: 'non', startTime: '05:00' });
  expect(doorFor('early', [door(), early])?.id).toBe('non');
  expect(doorFor('wage', [door({ free: 0 })])).toBeUndefined();
  expect(doorFor('collector', [door()])).toBeUndefined();
});

it('knows the sun of Tashkent', () => {
  const s = sunTimes(new Date('2026-12-22T07:00:00Z'));
  expect(s.rise).toBeGreaterThan(7.5); expect(s.rise).toBeLessThan(8);
  expect(s.set).toBeGreaterThan(16.6); expect(s.set).toBeLessThan(17.2);
});
