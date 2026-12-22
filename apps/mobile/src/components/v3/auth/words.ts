/** Life-card words for a door: big profession word, italic line, when-line, price. */
import { cap, mln, som } from '@/lib/format';
import type { Door } from '@/lib/types';

const low = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** Date as the API writes it, "Du, 28-dek" or "Du, 28-dekabr", in the current language. */
export function dayText(s: string, t: (s: string) => string) {
  const sep = t('dek') === 'dek' ? '-' : ' ';
  return s.replace(/^([^,\s]+),\s*(\d+)-(\S+)$/, (_m, w: string, d: string, m: string) => `${t(w)}, ${d}${sep}${t(m)}`);
}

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
    ? [dayText(d.dateLabel, t), d.masterShort.split(' ').slice(1).join(' ')].filter(Boolean).join(' · ')
    : [dayText(d.dateLabel, t), d.free > 0 ? t('{n} oʻrin', { n: d.free }) : t('Joy qolmadi')].filter(Boolean).join(' · ');
  const price = d.type === 'premium' ? mln(d.amount).replace('mln soʻm', t('mln soʻm')) : `+${som(d.amount).replace('soʻm', t('soʻm'))}`;
  return { big: t(big), small: t(low(small)), when, price, href: (d.type === 'premium' ? `/exp/${d.id}` : `/job/${d.id}`) as `/exp/${string}` | `/job/${string}` };
}

/** "Two ways, *one* day" → Title props: plain, italic, plain (word order differs per language). */
export function marked(s: string) {
  const [a = '', i = '', b = ''] = s.split('*').map((x) => x.trim());
  return { a, i, b };
}

/** Width of a word in the bold serif, in ems. Rounded up a little; Cyrillic runs wider than Latin, so counting letters is not enough. */
const ems = (word: string) => [...word].reduce((sum, c) => sum + (
  c === ' ' ? 0.24 : "ilrtfjsIJʻ'’.,-:".includes(c) ? 0.42 : 'mwMWжшщюыфмЖШЩЮЫФМ'.includes(c) ? 0.95
    : c !== c.toLowerCase() ? 0.8 : c >= 'Ѐ' ? 0.64 : 0.59), 0);

/** Font size that keeps one word on one line inside `width`; `track` is the letter spacing it is set with. */
export const fitSize = (word: string, width: number, max: number, track = 0) => Math.min(max, Math.floor((width - track * word.length) / Math.max(0.5, ems(word))));
