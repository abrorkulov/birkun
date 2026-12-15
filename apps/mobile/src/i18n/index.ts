import { usePrefs } from '@/store/session';
import { dict } from './dict';

/**
 * Uzbek is the source language: the key IS the Uzbek string.
 * Russian / English come from `dict` (src/i18n/dict/*.ts); a missing
 * entry falls back to Uzbek, so the UI never shows a raw key.
 *
 *   const t = useT();
 *   <Text>{t('Katalog')}</Text>
 *   t('{n} eshik topildi', { n: 3 })
 */
export type Vars = Record<string, string | number>;

const fill = (s: string, v?: Vars) => (v ? s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? `{${k}}`)) : s);

export function translate(lang: number, uz: string, v?: Vars) {
  if (lang === 1) return fill(dict.ru[uz] ?? uz, v);
  if (lang === 2) return fill(dict.en[uz] ?? uz, v);
  return fill(uz, v);
}

export function useT() {
  const lang = usePrefs((s) => s.lang);
  return (uz: string, v?: Vars) => translate(lang, uz, v);
}

export const LANGS = ['Oʻzbekcha', 'Русский', 'English'] as const;
