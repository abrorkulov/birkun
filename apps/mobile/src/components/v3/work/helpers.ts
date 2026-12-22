import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { hours } from '@/components/v3';
import { parseUzDate } from '@/lib/actions';
import { cap } from '@/lib/format';
import { useUI } from '@/store/ui';
import type { Door, Ticket } from '@/lib/types';

/**
 * The one-word "life" a door stands for, same everywhere: premium = the master's craft ("Shef N. Yusupova" → "Shef"),
 * job = the title before the colon ("Nonvoyxona: …" → "Nonvoy", "Barista: …" → "Barista").
 */
export function bigWord(d: Pick<Door, 'codeSub' | 'prof'> & Partial<Pick<Door, 'type' | 'title' | 'masterShort'>>) {
  const colon = d.title?.indexOf(':') ?? -1;
  const src = d.type === 'premium' && d.masterShort ? d.masterShort : colon > 0 ? d.title!.slice(0, colon) : d.codeSub || d.prof || '';
  const w = src.trim().split(/\s+/)[0] ?? '';
  const base = /xona$/i.test(w) && w.length >= 8 ? w.slice(0, -4) : w;
  const c = cap(base);
  return c.charAt(0).toUpperCase() + c.slice(1);
}

/** Italic line under the big word: the title without a repeated "Barista: " style prefix, lower-cased. */
export function smallWord(d: Pick<Door, 'title'>) {
  const s = d.title.replace(/^[^:]{2,14}:\s*/, '');
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/** Shift window as real dates. An end at or before the start ("15:00–00:00") rolls to the next day. */
export function shiftWindow(d: Door, tk?: Pick<Ticket, 'dateLabel'> | null, now = new Date()) {
  const label = tk?.dateLabel || d.dateLabel;
  const start = parseUzDate(label, d.startTime, now);
  if (!start) return null;
  const e = parseUzDate(label, d.endTime, now) ?? start;
  const end = e.getTime() > start.getTime() ? e : new Date(e.getTime() + 864e5);
  return { start, end };
}

export type Phase = 'before' | 'live' | 'after';
export const phaseOf = (w: { start: Date; end: Date }, now: number): Phase =>
  now < w.start.getTime() ? 'before' : now < w.end.getTime() ? 'live' : 'after';

/** Calendar day number in Tashkent (UTC+5). */
export const uzDay = (d: Date | number) => Math.floor((+d + 5 * 36e5) / 864e5);
/** Tashkent wall-clock parts of a date. */
export const uzParts = (d: Date | number) => {
  const x = new Date(+d + 5 * 36e5);
  return { y: x.getUTCFullYear(), m: x.getUTCMonth(), d: x.getUTCDate(), wd: x.getUTCDay(), h: x.getUTCHours(), min: x.getUTCMinutes() };
};

/** The shift starts today or is already running. */
export function isLiveDay(d: Door, tk?: Ticket | null, now = Date.now()) {
  const w = shiftWindow(d, tk, new Date(now));
  return !!w && now < w.end.getTime() && uzDay(w.start) <= uzDay(now);
}

/** Wage earned so far: per finished minute, rounded down to 100 soʻm. */
export const earned = (sec: number, wage: number, lenSec: number) =>
  sec >= lenSec ? wage : Math.floor((Math.floor(Math.max(0, sec) / 60) * wage) / (lenSec / 60) / 100) * 100;

export const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
export const WD = ['Ya', 'Du', 'Se', 'Cho', 'Pa', 'Ju', 'Sha'];

/** Length of a door's day in hours. Premium doors come with `hours: 0`, so it is taken from the clock then. */
export const dayHours = (d: Pick<Door, 'hours' | 'startTime' | 'endTime'>) => d.hours || (hours(d.endTime) - hours(d.startTime) + 24) % 24;
/** "8" or "8,5" */
export const hoursText = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

/** Splits milliseconds into days / hours / minutes. */
export const split = (ms: number) => {
  const m = Math.max(0, Math.floor(ms / 6e4));
  return { d: Math.floor(m / 1440), h: Math.floor((m % 1440) / 60), m: m % 60 };
};

/** Current time, re-rendered every `ms`. */
export function useNow(ms = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Catalog tab with a chip preselected: 0 all, 1 premium, 2 job days. */
export const toCatalog = (cat = 0) => { useUI.getState().setCat(cat); router.navigate('/catalog'); };

/** Tickets that became a memory (the day was lived), oldest first. */
export const memoriesOf = (tickets: Ticket[] = []) => {
  const at = (x: Ticket) => +(shiftWindow(x.door, x, new Date(x.createdAt))?.start ?? new Date(x.createdAt));
  return tickets.filter((x) => x.status === 'used').sort((a, b) => at(a) - at(b));
};

/** Door cities come upper-cased from the API ("CHORSU", "2-TERMINAL"); show them as words. */
export const cityName = (s?: string | null) =>
  (s ?? '').split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
