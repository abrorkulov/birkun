/** Life-card words for a door: big profession word, italic line, when-line, price. */
import { cap, mln, som } from '@/lib/format';
import type { Door } from '@/lib/types';

const low = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

export function doorWords(d: Door, t: (s: string, v?: Record<string, string | number>) => string) {
  const colon = d.title.indexOf(':');
  let big: string;
  let small: string;
  if (d.type === 'premium') {
    // masterShort = "Kapitan R. Aliyev" → "Kapitan"
    big = (d.masterShort || '').split(' ')[0] || cap(d.prof);
    small = colon >= 0 ? d.title.slice(colon + 1).trim()
      : d.title.toLowerCase().startsWith(big.toLowerCase()) ? d.title.slice(big.length).trim() : d.title;
  } else if (colon >= 0) {
    big = d.title.slice(0, colon).trim();
    small = d.title.slice(colon + 1).trim();
  } else {
    big = cap(d.prof);
    small = d.title;
  }
  const when = d.type === 'premium'
    ? [d.dateLabel, d.masterShort.split(' ').slice(1).join(' ')].filter(Boolean).join(' · ')
    : [d.dateLabel, d.free > 0 ? t('{n} oʻrin', { n: d.free }) : t('Joy qolmadi')].filter(Boolean).join(' · ');
  const price = d.type === 'premium' ? mln(d.amount) : '+' + som(d.amount);
  return { big, small: low(small), when, price, href: (d.type === 'premium' ? `/exp/${d.id}` : `/job/${d.id}`) as `/exp/${string}` | `/job/${string}` };
}

/** "Two ways, *one* day" → Title props: plain, italic, plain (word order differs per language). */
export function marked(s: string) {
  const [a = '', i = '', b = ''] = s.split('*').map((x) => x.trim());
  return { a, i, b };
}

/** Font size that keeps one word on one line inside `width` (Bricolage bold ≈ .5em per glyph with tight tracking). */
export const fitSize = (word: string, width: number, max: number) => Math.min(max, Math.floor(width / Math.max(1, word.length * 0.52)));
