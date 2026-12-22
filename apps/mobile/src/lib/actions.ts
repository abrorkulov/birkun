import { Linking, Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useUI } from '@/store/ui';

/**
 * Real "outside the app" actions used by tickets, doors and support — no permissions needed,
 * same behaviour on iOS, Android and web.
 */

/** Native share sheet; on web without navigator.share, copies the text and toasts `copiedMsg`. */
export async function shareText(message: string, copiedMsg: string, title?: string) {
  try {
    if (Platform.OS === 'web') {
      const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { share?: (d: object) => Promise<void> }) : undefined;
      if (nav?.share) { await nav.share({ title, text: message }); return; }
      await Clipboard.setStringAsync(message);
      useUI.getState().say(copiedMsg);
      return;
    }
    await Share.share({ message, title });
  } catch {
    // user dismissed the sheet — nothing to do
  }
}

const UZ_MONTHS: Record<string, number> = {
  yan: 0, fev: 1, mar: 2, apr: 3, may: 4, iyun: 5, iyul: 6, iyn: 5, iyl: 6, avg: 7, sen: 8, okt: 9, noy: 10, dek: 11,
  yanvar: 0, fevral: 1, mart: 2, aprel: 3, sentabr: 8, oktabr: 9, noyabr: 10, dekabr: 11, avgust: 7,
};

/**
 * Parse the API's Uzbek date labels ("Pa, 24-dek", "Ju, 18-dekabr", "24-dekabr") plus "06:30"
 * into a Date in Tashkent time. Picks the next occurrence (this year or next).
 */
export function parseUzDate(label: string, time = '09:00', now = new Date()): Date | null {
  const m = label.toLowerCase().match(/(\d{1,2})\s*-\s*([a-zʻʼ']+)/);
  if (!m) return null;
  const day = Number(m[1]);
  const key = m[2].replace(/[ʻʼ']/g, '');
  const mon = UZ_MONTHS[key] ?? UZ_MONTHS[key.slice(0, 3)];
  if (mon === undefined) return null;
  const [hh, mm] = (time.match(/(\d{1,2}):(\d{2})/)?.slice(1) ?? ['9', '0']).map(Number);
  // Tashkent is UTC+5 all year
  let d = new Date(Date.UTC(now.getUTCFullYear(), mon, day, hh - 5, mm));
  if (d.getTime() < now.getTime() - 864e5 * 60) d = new Date(Date.UTC(now.getUTCFullYear() + 1, mon, day, hh - 5, mm));
  return d;
}

const gcal = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Opens a pre-filled "add event" page (Google Calendar — works in any browser and on both phones). */
export function addToCalendar(ev: { title: string; dateLabel: string; start: string; end?: string; place?: string; details?: string }) {
  const s = parseUzDate(ev.dateLabel, ev.start);
  if (!s) return false;
  const e = parseUzDate(ev.dateLabel, ev.end ?? ev.start) ?? s;
  const end = e.getTime() > s.getTime() ? e : new Date(s.getTime() + 2 * 3600e3);
  const url = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + `&text=${encodeURIComponent(ev.title)}&dates=${gcal(s)}/${gcal(end)}`
    + (ev.place ? `&location=${encodeURIComponent(ev.place)}` : '')
    + (ev.details ? `&details=${encodeURIComponent(ev.details)}` : '');
  Linking.openURL(url).catch(() => {});
  return true;
}

/** Directions to a place in Tashkent (Google Maps search; opens the Maps app when installed). */
export function openMaps(place: string, city = 'Toshkent') {
  const q = encodeURIComponent(`${place}, ${city}`);
  const url = Platform.OS === 'ios' ? `http://maps.apple.com/?q=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
  Linking.openURL(url).catch(() => {});
}

/** Our sign-in bot; t.me opens the Telegram app when it is installed, the web page otherwise. */
export function openTelegramBot(bot: string) {
  Linking.openURL(`https://t.me/${bot}?start=app`).catch(() => {});
}

export function callPhone(phone: string) {
  Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`).catch(() => {});
}

/** Time until a door's shift/visit starts, from its Uzbek date label. null when unknown or already past. */
export function untilStart(dateLabel: string, time: string, now = new Date()) {
  const s = parseUzDate(dateLabel, time, now);
  if (!s) return null;
  const ms = s.getTime() - now.getTime();
  if (ms <= 0) return null;
  // calendar days in Tashkent (UTC+5), so "Ertaga" means tomorrow, not "within 48 hours"
  const day = (d: Date) => Math.floor((d.getTime() + 5 * 36e5) / 864e5);
  return { days: day(s) - day(now), hours: Math.floor(ms / 36e5), at: s };
}

/** "3 kun qoldi" / "Ertaga" / "5 soat qoldi" — pass the translator. */
export function untilLabel(t: (s: string, v?: Record<string, string | number>) => string, dateLabel: string, time: string) {
  const u = untilStart(dateLabel, time);
  if (!u) return null;
  if (u.days <= 0) return u.hours <= 0 ? t('Hozir boshlanadi') : t('Bugun · {n} soat qoldi', { n: u.hours });
  if (u.days === 1) return t('Ertaga');
  return t('{n} kun qoldi', { n: u.days });
}
