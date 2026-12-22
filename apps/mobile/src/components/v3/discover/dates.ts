/** Dates for the discovery screens: localised names, month grid, door days, lanes for the 24h ribbon. */
import { hours } from '@/components/v3';
import { parseUzDate } from '@/lib/actions';
import type { Door, Ticket } from '@/lib/types';

type L = 0 | 1 | 2;
const lg = (lang: number): L => (lang === 1 || lang === 2 ? lang : 0);
const p2 = (n: number) => String(n).padStart(2, '0');

/** Month as a heading ("Dekabr" / "Декабрь" / "December"). */
const HEAD = [
  ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'],
  ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
  ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
];
/** Month after a day number. */
const OF = [
  HEAD[0].map((m) => m.toLowerCase()),
  ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  HEAD[2],
];
/** Sunday first, like Date.getDay(). */
const DAY = [
  ['Ya', 'Du', 'Se', 'Cho', 'Pa', 'Ju', 'Sha'],
  ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
  ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
];
const DAY_LONG = [
  ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'],
  ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'],
  ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
];

export const isoOf = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
/** Local noon of an ISO day, so no time zone can move it to a neighbour day. */
export const dayOf = (iso: string) => new Date(`${iso}T12:00:00`);

/** "23-dekabr" / "23 декабря" / "23 December" */
export const dayMonth = (lang: number, d: Date) => `${d.getDate()}${lg(lang) ? ' ' : '-'}${OF[lg(lang)][d.getMonth()]}`;
/** "Cho, 23-dekabr" */
export const dayTitle = (lang: number, d: Date) => `${DAY[lg(lang)][d.getDay()]}, ${dayMonth(lang, d)}`;
/** "Shanba, 19-dekabr" */
export const dayLong = (lang: number, d = new Date()) => `${DAY_LONG[lg(lang)][d.getDay()]}, ${dayMonth(lang, d)}`;
export const monthName = (lang: number, m: number) => HEAD[lg(lang)][m];
export const weekday = (lang: number, d: Date) => DAY[lg(lang)][d.getDay()];
/** Column titles, Monday first. */
export const weekHead = (lang: number) => [1, 2, 3, 4, 5, 6, 0].map((i) => DAY[lg(lang)][i].slice(0, lg(lang) === 2 ? 3 : 2).toUpperCase());

/** "21 – 27 dekabr" / "28 dekabr – 3 yanvar" */
export function rangeLabel(lang: number, a: Date, b: Date) {
  const l = lg(lang);
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} – ${b.getDate()} ${OF[l][b.getMonth()]}`
    : `${a.getDate()} ${OF[l][a.getMonth()]} – ${b.getDate()} ${OF[l][b.getMonth()]}`;
}

export function nextIsoDays(n: number, from = new Date()) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12);
    return { date: d, iso: isoOf(d) };
  });
}

/** Weeks (Monday first) of a month; null = a cell outside it. */
export function monthGrid(y: number, m: number) {
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const n = new Date(y, m + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: n }, (_, i) => `${y}-${p2(m + 1)}-${p2(i + 1)}`),
  ];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

/** End of a day as an hour after its start: "00:00" (and anything past midnight) runs to 24. */
export const span = (d: Pick<Door, 'startTime' | 'endTime'>) => {
  const from = hours(d.startTime);
  const to = hours(d.endTime);
  return { from, to: to <= from ? 24 : to };
};

/** The door day a ticket is for. */
export function ticketIso(tk: Ticket) {
  const n = Number(/(\d{1,2})/.exec(tk.dateLabel)?.[1]);
  const hit = tk.door?.dates?.find((x) => Number(x.d) === n);
  if (hit) return hit.iso;
  const d = parseUzDate(tk.dateLabel, '12:00', new Date(tk.createdAt));
  return d ? isoOf(d) : null;
}

/** Put overlapping spans into separate lanes (greedy, by start). */
export function packLanes<T extends { from: number; to: number }>(items: T[]) {
  const ends: number[] = [];
  const out = [...items].sort((a, b) => a.from - b.from || a.to - b.to).map((it) => {
    let lane = ends.findIndex((e) => e <= it.from);
    if (lane < 0) lane = ends.push(0) - 1;
    ends[lane] = it.to;
    return { ...it, lane };
  });
  return { items: out, lanes: Math.max(1, ends.length) };
}
