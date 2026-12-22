import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useT } from '@/i18n';
import { hours } from '@/components/v3';
import { MON, MON3 } from '@/components/premium/kit';
import type { Door, DoorDate, Letter } from '@/lib/types';

/** Pure helpers and small device-only state shared by the premium journey (door → letter → ticket). */

/** Hours of the day the door covers; an end at or before the start rolls past midnight. */
export function daySpan(d: Pick<Door, 'startTime' | 'endTime'>) {
  const from = hours(d.startTime);
  const e = hours(d.endTime);
  const to = e > from ? e : e + 24;
  return { from, to, len: to - from };
}
/** 8.5 → "8,5" */
export const num1 = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

/** Two letters from the person's name, without the title ("Kapitan Rustam Aliyev" → "RA"). */
export const iniOf = (name: string) =>
  name.trim().split(/\s+/).slice(-2).map((w) => w.charAt(0).toUpperCase()).join('');

export type LetterChecks = { len: number; answered: boolean; why: boolean; score: number };
/** Sincerity meter: length, an answer that picks up the master's question, and a reason for writing to them. */
export function checkLetter(body: string, quote: string): LetterChecks {
  const low = body.toLowerCase();
  const len = body.trim().length;
  const stems = quote.toLowerCase().replace(/[^\p{L}ʻʼ’'\s]/gu, ' ').split(/\s+/).filter((w) => w.length >= 5).map((w) => w.slice(0, 5));
  const answered = len >= 40 && (stems.some((w) => low.includes(w)) || /javobim|мой ответ|my answer/.test(low));
  const why = /chunki|sababi|nega|потому что|because/.test(low);
  const score = Math.min(100, Math.round(Math.min(len / 350, 1) * 50 + (answered ? 25 : 0) + (why ? 25 : 0)));
  return { len, answered, why, score };
}

/** Date strings in the current language. uz keeps "28-dek"; ru/en read "28 дек". */
export function useDates() {
  const t = useT();
  const sep = t('dek') === 'dek' ? '-' : ' ';
  const dm = (x: Date | string) => { const d = new Date(x); return `${d.getDate()}${sep}${t(MON3[d.getMonth()])}`; };
  return {
    /** "28-dek" */
    dm,
    /** "28-dekabr" */
    dmLong: (x: Date | string) => { const d = new Date(x); return `${d.getDate()}${sep}${t(MON[d.getMonth()])}`; },
    /** door date → "Du, 28-dek" */
    short: (d: DoorDate) => `${t(d.ws)}, ${+d.d}${sep}${t(d.m.toLowerCase())}`,
    /** door date → "28-dek" */
    day: (d: DoorDate) => `${+d.d}${sep}${t(d.m.toLowerCase())}`,
    /** door date → "Dushanba, 28-dekabr" */
    full: (d: DoorDate) => { const i = MON3.indexOf(d.m.toLowerCase()); return `${t(d.w)}, ${+d.d}${sep}${t(i < 0 ? d.m.toLowerCase() : MON[i])}`; },
    /** API label "Du, 28-dek" → current language */
    label: (s: string) => s.replace(/^([^,\s]+),\s*(\d+)-(\S+)$/, (_m, w: string, d: string, m: string) => `${t(w)}, ${d}${sep}${t(m)}`),
  };
}

/** The date a letter asks for. */
export const dateOf = (l: Letter): DoorDate | undefined => l.door.dates[l.dateIdx] ?? l.door.dates[0];

/** When the master must have answered: selection closes at the deadline, replies go out within a day. */
export const replyBy = (d: Pick<Door, 'deadline'>) => (d.deadline ? new Date(+new Date(d.deadline) + 864e5) : null);

export const splitMs = (ms: number) => {
  const m = Math.max(0, Math.floor(ms / 6e4));
  return { d: Math.floor(m / 1440), h: Math.floor((m % 1440) / 60), m: m % 60 };
};

/** Current time, re-rendered every `ms`. */
export function useClock(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Device-only choices of the premium journey: flexible dates per door, packing list per ticket. */
type S = {
  flex: Record<string, boolean>;
  packed: Record<string, number[]>;
  toggleFlex: (doorId: string) => void;
  togglePacked: (ticketId: string, i: number) => void;
};
export const usePremium = create<S>()(persist((set) => ({
  flex: {},
  packed: {},
  toggleFlex: (id) => set((s) => ({ flex: { ...s.flex, [id]: !s.flex[id] } })),
  togglePacked: (id, i) => set((s) => {
    const cur = s.packed[id] ?? [];
    return { packed: { ...s.packed, [id]: cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i] } };
  }),
}), { name: 'birkun-premium', storage: createJSONStorage(() => AsyncStorage) }));

/** The line added under the letter when the writer is flexible (always in Uzbek: the master reads it). */
export function flexLine(d: Pick<Door, 'dates'>, sel: number) {
  const rest = d.dates.filter((_, i) => i !== sel).map((x) => `${+x.d}-${MON[MON3.indexOf(x.m.toLowerCase())] ?? x.m.toLowerCase()}`);
  return rest.length ? `P.S. ${rest.join(' va ')} ham menga toʻgʻri keladi.` : '';
}

/** Money in the current language: "9,8 mln soʻm", "9 800 000 soʻm". */
export function useMoney() {
  const t = useT();
  const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return {
    fmt,
    mln: (n: number) => `${(n / 1e6).toFixed(1).replace('.', ',')} ${t('mln soʻm')}`,
    mlnShort: (n: number) => n < 1e6 ? fmt(n) : `${(n / 1e6).toFixed(1).replace('.', ',')} ${t('mln')}`,
    som: (n: number) => `${fmt(n)} ${t('soʻm')}`,
  };
}

/** "AVIATSIYA" → translated "Aviatsiya"/"Авиация". */
export const profName = (t: (s: string) => string, prof: string) => t(prof.charAt(0) + prof.slice(1).toLowerCase());
