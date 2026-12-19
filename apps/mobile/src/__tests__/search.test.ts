import { inCat, interleave, matches, nextDays, useRecent } from '@/components/catalog/search';
import type { Door } from '@/lib/types';

const door = (p: Partial<Door>): Door => ({
  id: 'x', type: 'premium', city: 'TOSHKENT', place: 'Sergeli', tags: [], dates: [], ...p,
} as Door);

describe('catalog search helpers', () => {
  const P1 = door({ id: 'p1', tags: ['Osmon'], dates: [{ iso: '2026-12-24' } as Door['dates'][0]] });
  const P2 = door({ id: 'p2', city: 'RISHTON', place: 'Rishton' });
  const J1 = door({ id: 'j1', type: 'job', city: 'CHILONZOR', place: 'Toshkent aeroporti', tags: ['Oshxona'] });

  it('inCat: all / premium / job / tag chips', () => {
    expect([P1, P2, J1].filter((d) => inCat(d, 0))).toHaveLength(3);
    expect([P1, P2, J1].filter((d) => inCat(d, 1)).map((d) => d.id)).toEqual(['p1', 'p2']);
    expect([P1, P2, J1].filter((d) => inCat(d, 2)).map((d) => d.id)).toEqual(['j1']);
    expect([P1, P2, J1].filter((d) => inCat(d, 3)).map((d) => d.id)).toEqual(['p1']); // Osmon
    expect([P1, P2, J1].filter((d) => inCat(d, 4)).map((d) => d.id)).toEqual(['j1']); // Oshxona
  });

  it('city filter: job days count as Tashkent, a district is not a city', () => {
    const bakery = door({ id: 'non', type: 'job', city: 'SAMARQAND DARVOZA', place: '«Non uyi», Samarqand darvoza' });
    expect(matches(bakery, 0, 1)).toBe(true); // Toshkent
    expect(matches(bakery, 0, 2)).toBe(false); // Samarqand — not the Samarqand Darvoza district
    expect(matches(P2, 0, 3)).toBe(true); // Rishton
  });

  it('matches: type, city (0 = any) and date', () => {
    expect(matches(J1, 1, 0)).toBe(false);
    expect(matches(J1, 2, 0)).toBe(true);
    expect(matches(P2, 0, 0)).toBe(true);
    expect(matches(P2, 0, 1)).toBe(false); // Toshkent
    expect(matches(J1, 0, 1)).toBe(true); // job days are in Tashkent
    expect(matches(P2, 0, 3)).toBe(true); // Rishton
    expect(matches(P1, 0, 0, '2026-12-24')).toBe(true);
    expect(matches(P1, 0, 0, '2026-12-25')).toBe(false);
  });

  it('interleave puts premium and job doors alternately', () => {
    expect(interleave([P1, P2, J1]).map((d) => d.id)).toEqual(['p1', 'j1', 'p2']);
  });

  it('nextDays returns consecutive local dates starting today', () => {
    const d = nextDays(3, new Date(2026, 11, 31));
    expect(d.map((x) => x.iso)).toEqual(['2026-12-31', '2027-01-01', '2027-01-02']);
    expect(d[0]).toMatchObject({ w: 'PA', d: '31' });
  });

  it('recent searches: newest first, deduped case-insensitively, max 6, ignores 1-char', () => {
    const r = useRecent.getState();
    r.clear();
    ['non', 'kofe', 'a', 'NON', 'avia', 'osmon', 'sahna', 'musiqa', 'loy'].forEach((q) => useRecent.getState().push(q));
    expect(useRecent.getState().items).toEqual(['loy', 'musiqa', 'sahna', 'osmon', 'avia', 'NON']);
    useRecent.getState().remove('avia');
    expect(useRecent.getState().items).not.toContain('avia');
  });
});
