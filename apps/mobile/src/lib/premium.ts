/** Dates, numbers and card input shared by the Premium journey. */
import { ApiError } from '@/lib/api';

export const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
/** Full month names (genitive in ru via dict). */
export const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
/** Short month names. */
export const MON3 = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];

/** "№ 0412" style number from the letter uuid. */
export const letterNo = (id: string) => {
  const n = parseInt(id.replace(/[^0-9a-f]/gi, '').slice(0, 6), 16);
  return String(Number.isNaN(n) ? 0 : n % 10000).padStart(4, '0');
};
/** "12.XI" */
export const dRom = (x: Date) => `${x.getDate()}.${ROM[x.getMonth()]}`;
export const hhmm = (x: Date) => `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;

/** The API answers 409 when the letter or payment already exists. */
export const isConflict = (e: unknown) => e instanceof ApiError && e.status === 409;

/** "8600123412341234" → "8600 1234 1234 1234" */
export const fmtCard = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
/** "1228" → "12/28" */
export const fmtExp = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};
/** Same brand rule as the API (apps/api/src/lib/util.ts brandOf). */
export const brandOf = (digits: string) =>
  digits.startsWith('9860') ? 'Humo' : digits.startsWith('8600') || digits.startsWith('5614') ? 'Uzcard' : digits.startsWith('4') ? 'Visa' : digits.length >= 4 ? 'Visa' : '';

/** Returns an error key (Uzbek source) or null when the expiry is a valid, future MM/YY. */
export function expError(exp: string, now = new Date()) {
  const m = exp.match(/^(\d{2})\/(\d{2})$/);
  if (!m) return 'Muddat OO/YY koʻrinishida boʻlsin';
  const mm = Number(m[1]);
  const yy = 2000 + Number(m[2]);
  if (mm < 1 || mm > 12) return 'Oy 01 dan 12 gacha boʻlsin';
  if (yy < now.getFullYear() || (yy === now.getFullYear() && mm < now.getMonth() + 1)) return 'Karta muddati tugagan';
  return null;
}
