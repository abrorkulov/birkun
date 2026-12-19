import { HTTPException } from 'hono/http-exception';

/** 1234567 -> "1 234 567" */
export const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];

/** "12-noy 14:05" in Tashkent time */
export function stamp(d = new Date()) {
  const t = new Date(d.getTime() + 5 * 3600 * 1000); // UTC+5, no DST
  const hh = String(t.getUTCHours()).padStart(2, '0');
  const mm = String(t.getUTCMinutes()).padStart(2, '0');
  return `${t.getUTCDate()}-${MONTHS[t.getUTCMonth()]} ${hh}:${mm}`;
}

export function normalizePhone(raw: string) {
  const d = String(raw || '').replace(/\D/g, '');
  // 9 digits = local number (it may itself start with 998, e.g. 99 812 34 56)
  const full = d.length === 9 ? '998' + d : d;
  if (full.length !== 12 || !full.startsWith('998')) throw new HTTPException(400, { message: 'Telefon raqami notoʻgʻri' });
  return '+' + full;
}

export function bad(message: string, status: 400 | 401 | 403 | 404 | 409 | 429 | 503 = 400): never {
  throw new HTTPException(status, { message });
}

export async function sha256(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function serialNo() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 8; i++) s += a[Math.floor(Math.random() * a.length)];
  return s.slice(0, 4) + '-' + s.slice(4);
}

export function brandOf(digits: string) {
  if (digits.startsWith('9860')) return 'Humo';
  if (digits.startsWith('8600') || digits.startsWith('5614')) return 'Uzcard';
  return 'Visa';
}

/**
 * Start of a shift/experience as an absolute time: `iso` is the calendar day (YYYY-MM-DD)
 * and `time` the local start ("06:30") in Tashkent (UTC+5, no DST). Null if the date is unknown.
 */
export function tashkentStart(iso: string | undefined | null, time = '00:00'): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [hh, mm] = (time.match(/^(\d{1,2}):(\d{2})/)?.slice(1) ?? ['0', '0']).map(Number);
  const [y, mo, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, d, hh - 5, mm));
}
