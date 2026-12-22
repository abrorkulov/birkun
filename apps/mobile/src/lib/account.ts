/** Helpers shared by the profile, account and support screens. */
import { Platform } from 'react-native';
import type { Card, DisputeStatus } from '@/lib/types';

/** Keyboard behaviour that works on iOS (padding), Android edge-to-edge (height) and web (none). */
export const KB_BEHAVIOR = Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined;

/** "+998901234567" -> "+998 90 123 45 67" */
export const phoneFmt = (p: string) => {
  const d = p.replace(/\D/g, '');
  if (d.length !== 12) return p;
  return `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
};

/** Member number shown on the profile and on applications: last 4 phone digits. */
export const memberNo = (phone = '') => phone.replace(/\D/g, '').slice(-4).padStart(4, '0');

/** "•••• 4127" (Click wallets are phone numbers). */
export const cardNum = (c: Pick<Card, 'brand' | 'last4'>) =>
  c.brand === 'Click' ? `+998 ••• •• ${c.last4.slice(-2)}` : `•••• ${c.last4}`;

const MON = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
/** ISO -> "17-dek" (month through t(), keys live in the premium dict). */
export const dshort = (iso: string, t: (s: string) => string) => {
  const d = new Date(iso);
  return `${d.getDate()}-${t(MON[d.getMonth()])}`;
};

export type Tone = 'amber' | 'blue' | 'green' | 'red' | 'dim';
/** Dispute status → translated label + tone. Literal t() calls keep the i18n test able to see the keys. */
export function disputeStatus(s: DisputeStatus, t: (k: string) => string): { label: string; tone: Tone; open: boolean } {
  switch (s) {
    case 'korib': return { label: t('KOʻRILMOQDA'), tone: 'blue', open: true };
    case 'qaytarildi': return { label: t('QAYTARILDI'), tone: 'green', open: false };
    case 'qisman': return { label: t('QISMAN QAYTARILDI'), tone: 'green', open: false };
    case 'kochirildi': return { label: t('KOʻCHIRILDI'), tone: 'green', open: false };
    case 'tolandi': return { label: t('TOʻLANDI'), tone: 'green', open: false };
    case 'rad': return { label: t('RAD ETILDI'), tone: 'red', open: false };
    case 'bekor': return { label: t('BEKOR QILINDI'), tone: 'dim', open: false };
    default: return { label: t('YUBORILDI'), tone: 'amber', open: true };
  }
}

/** Dispute reasons as the API accepts them (Uzbek source = enum value). */
export const REASONS = ['Pulni qaytarish', 'Sanani koʻchirish', 'Ish haqi xato', 'Usta / sifat', 'Boshqa'] as const;
