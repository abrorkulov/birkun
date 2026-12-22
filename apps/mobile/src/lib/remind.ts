/** Reminders the phone shows by itself, without a server: a day and two hours before every booked day. */
import { useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { router } from 'expo-router';
import { dayText } from '@/components/v3/auth/words';
import { bigWord, shiftWindow } from '@/components/v3/work/helpers';
import { translate, type Vars } from '@/i18n';
import { useMe, useTickets } from '@/lib/queries';
import type { Ticket } from '@/lib/types';
import { usePrefs, useSession } from '@/store/session';

type T = (s: string, v?: Vars) => string;
export type Reminder = { id: string; at: Date; title: string; body: string; url: string };
const PREFIX = 'day-';
const HOUR = 36e5;

/** What should ring, soonest first. Moments that have passed are left out. */
export function remindersFor(tickets: Ticket[], t: T, now = Date.now()): Reminder[] {
  return tickets.filter((x) => x.status === 'active').flatMap((x) => {
    const w = shiftWindow(x.door, x, new Date(now));
    if (!w) return [];
    const url = x.kind === 'premium' ? `/pticket/${x.id}` : `/jticket/${x.id}`;
    const word = t(bigWord(x.door));
    return [
      { id: `${PREFIX}${x.id}-24`, at: new Date(+w.start - 24 * HOUR), title: t('Ertaga siz — {w}', { w: word }), body: `${dayText(x.dateLabel, t)}, ${x.time} · ${x.door.place}`, url },
      { id: `${PREFIX}${x.id}-2`, at: new Date(+w.start - 2 * HOUR), title: t('Ikki soatdan keyin: {w}', { w: word }), body: x.door.dress ? `${x.time} · ${x.door.place}. ${x.door.dress}` : `${x.time} · ${x.door.place}`, url },
    ].filter((r) => +r.at > now);
  }).sort((a, b) => +a.at - +b.at);
}

/** Loaded on first use: the web build has no notifications. */
const lib = () => {
  if (Platform.OS === 'web') return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  try { return require('expo-notifications') as typeof import('expo-notifications'); } catch { return null; }
};

let line: Promise<unknown> = Promise.resolve();
/** Makes the phone's list equal to `want`. Calls run one after another, so an older list never lands last. */
function sync(want: Reminder[]) {
  line = line.then(async () => {
    const N = lib();
    if (!N || !(await N.getPermissionsAsync()).granted) return;
    const keep = new Set(want.map((r) => r.id));
    for (const old of await N.getAllScheduledNotificationsAsync()) {
      if (old.identifier.startsWith(PREFIX) && !keep.has(old.identifier)) await N.cancelScheduledNotificationAsync(old.identifier);
    }
    if (want.length && Platform.OS === 'android') await N.setNotificationChannelAsync('days', { name: 'BirKun', importance: N.AndroidImportance.HIGH });
    for (const r of want) {
      await N.scheduleNotificationAsync({
        identifier: r.id,
        content: { title: r.title, body: r.body, data: { url: r.url } },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: 'days' },
      });
    }
  }).catch(() => {});
  return line;
}

/** Mounted once inside the signed-in part of the app. */
export function useReminders() {
  const token = useSession((s) => s.token);
  const lang = usePrefs((s) => s.lang);
  const tickets = useTickets().data;
  const on = useMe().data?.notif?.shift;
  useEffect(() => {
    if (!token) { sync([]); return; }
    if (!tickets || on === undefined) return; // not loaded yet: leave the phone's list alone
    sync(on ? remindersFor(tickets, (s, v) => translate(lang, s, v)) : []);
  }, [token, tickets, on, lang]);

  useEffect(() => {
    const N = lib();
    if (!N) return;
    N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
    const go = (url: unknown) => { if (typeof url === 'string' && url.startsWith('/')) router.push(url); };
    const first = N.getLastNotificationResponse();
    if (first) { N.clearLastNotificationResponse(); go(first.notification.request.content.data?.url); }
    const sub = N.addNotificationResponseReceivedListener((r) => { N.clearLastNotificationResponse(); go(r.notification.request.content.data?.url); });
    return () => sub.remove();
  }, []);
}

export type Allowed = 'none' | 'ask' | 'on' | 'denied';

const allowedOf = (p: { granted: boolean; canAskAgain: boolean }): Allowed => (p.granted ? 'on' : p.canAskAgain ? 'ask' : 'denied');

/** Whether the phone lets us ring, and a way to ask. 'none' = this device cannot (web). */
export function useAllowed() {
  const [state, setState] = useState<Allowed>('none');
  const lang = usePrefs((s) => s.lang);
  const tickets = useTickets().data;
  useEffect(() => {
    const read = () => { lib()?.getPermissionsAsync().then((p) => setState(allowedOf(p))).catch(() => {}); };
    read();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') read(); }); // back from the phone's settings
    return () => sub.remove();
  }, []);
  const ask = async () => {
    if (state === 'denied') { Linking.openSettings().catch(() => {}); return; }
    const p = await lib()?.requestPermissionsAsync().catch(() => null);
    if (!p) return;
    setState(allowedOf(p));
    if (p.granted) await sync(remindersFor(tickets ?? [], (s, v) => translate(lang, s, v)));
  };
  return { state, ask };
}
