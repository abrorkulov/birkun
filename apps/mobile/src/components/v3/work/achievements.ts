import type { IconName } from '@/components/Icon';
import type { Door, Letter, Ticket } from '@/lib/types';
import { hours } from '@/components/v3';
import { memoriesOf, shiftWindow } from './helpers';

export type Badge = { id: string; icon: IconName; name: string; desc: string; xp: number; have: number; need: number; got: boolean; at?: Date };

/** Levels by XP. Names are Uzbek source strings (translated at render). */
export const LEVELS = [
  { name: 'Qiziquvchi', from: 0 },
  { name: 'Kashfiyotchi', from: 200 },
  { name: 'Sayyoh', from: 600 },
  { name: 'Hunarmand', from: 1000 },
  { name: 'Afsona', from: 1600 },
] as const;

export const SET_SIZE = 3; // "3 hayot"
const LETTER_XP = 20;
const DAY_XP = 40;
const SKY = /avia|aero|bort|uchuv|kapitan|osmon/i;
const CRAFT = /kulol|loy|non|osh|atir/i;

/**
 * Everything on the Yutuqlar screen, computed from what the user really did:
 * letters sent, days lived (used tickets) and doors saved. Nothing is stored or invented.
 */
export function achievements(tickets: Ticket[] = [], letters: Letter[] = [], saved = 0) {
  const lived = memoriesOf(tickets);
  const day = (x: Ticket) => shiftWindow(x.door, x, new Date(x.createdAt))?.start ?? new Date(x.createdAt);
  const what = (x: Ticket) => `${x.door.prof} ${x.door.codeSub} ${x.door.title}`;
  const sent = [...letters].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
  const accepted = sent.filter((l) => l.status === 'accepted');
  const lives = [...new Map(lived.map((x) => [x.door.prof, x])).values()].sort((a, b) => +day(a) - +day(b));
  const early = lived.filter((x) => hours(x.door.startTime) <= 6);
  const late = lived.filter((x) => hours(x.door.endTime) >= 22 || hours(x.door.endTime) < hours(x.door.startTime));
  const sky = lived.filter((x) => SKY.test(what(x)));
  const craft = lived.filter((x) => CRAFT.test(what(x)));
  const jobs = lived.filter((x) => x.kind === 'job');

  const mk = (id: string, icon: IconName, name: string, desc: string, xp: number, have: number, need: number, at?: Date): Badge =>
    ({ id, icon, name, desc, xp, have: Math.min(have, need), need, got: have >= need, at: have >= need ? at : undefined });

  const badges: Badge[] = [
    mk('letter', 'mail', 'Birinchi xat', 'Premium eshikka birinchi xatingizni yubordingiz.', 60, sent.length, 1, sent[0] && new Date(sent[0].createdAt)),
    mk('early', 'sunrise', 'Erta turuvchi', 'Soat 06:00 dan kechikmay boshlangan kunni oʻtkazing.', 70, early.length, 1, early[0] && day(early[0])),
    mk('sky', 'plane', 'Osmon', 'Aviatsiya bilan bogʻliq bitta kunni oʻtkazing.', 100, sky.length, 1, sky[0] && day(sky[0])),
    mk('lives', 'users', '3 hayot', 'Uch xil kasbda bir kundan yashab koʻring.', 120, lives.length, SET_SIZE, lives[SET_SIZE - 1] && day(lives[SET_SIZE - 1])),
    mk('sincere', 'heart', 'Samimiy', 'Usta xatingizni oʻqib, sizni qabul qilsin.', 90, accepted.length, 1, accepted[0] && new Date(accepted[0].decidedAt ?? accepted[0].createdAt)),
    mk('craft', 'chef-hat', 'Hunar qoʻlda', 'Non, osh, kulolchilik yoki atir ustasi yonida bir kun ishlang.', 80, craft.length, 1, craft[0] && day(craft[0])),
    mk('collector', 'bookmark', 'Kolleksioner', 'Beshta eshikni saqlab qoʻying.', 60, saved, 5),
    mk('wage', 'banknote', 'Birinchi maosh', 'Ish kunini yakunlab, birinchi maoshni oling.', 80, jobs.length, 1, jobs[0] && day(jobs[0])),
    mk('night', 'moon', 'Tun qushi', 'Soat 22:00 dan keyin tugaydigan kunni oʻtkazing.', 150, late.length, 1, late[0] && day(late[0])),
  ];

  const xp = badges.reduce((a, b) => a + (b.got ? b.xp : 0), 0) + sent.length * LETTER_XP + lived.length * DAY_XP;
  let level = 0;
  LEVELS.forEach((l, i) => { if (xp >= l.from) level = i; });
  const next = LEVELS[level + 1];
  return {
    badges, xp, lived: lived.length, lives: lives.length, letters: sent.length,
    earned: badges.filter((b) => b.got).length,
    level: level + 1, name: LEVELS[level].name, from: LEVELS[level].from,
    next: next ? { level: level + 2, name: next.name, at: next.from } : null,
  };
}

/** An open door that would earn this badge; undefined when the badge is not about one door. */
export function doorFor(id: string, doors: Door[] = [], tickets: Ticket[] = []) {
  const what = (d: Door) => `${d.prof} ${d.codeSub} ${d.title}`;
  const seen = new Set(memoriesOf(tickets).map((x) => x.door.prof));
  const free = doors.filter((d) => d.type === 'premium' || d.free > 0);
  const rule: Record<string, (d: Door) => boolean> = {
    letter: (d) => d.type === 'premium',
    sincere: (d) => d.type === 'premium',
    early: (d) => hours(d.startTime) <= 6,
    night: (d) => hours(d.endTime) >= 22 || hours(d.endTime) < hours(d.startTime),
    sky: (d) => SKY.test(what(d)),
    craft: (d) => CRAFT.test(what(d)),
    lives: (d) => !seen.has(d.prof),
    wage: (d) => d.type === 'job',
  };
  return rule[id] ? free.find(rule[id]) : undefined;
}
