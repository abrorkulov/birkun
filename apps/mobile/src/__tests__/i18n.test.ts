import fs from 'fs';
import path from 'path';
import { translate } from '@/i18n';
import { dict } from '@/i18n/dict';
import { greeting } from '@/lib/format';

const SRC = path.resolve(__dirname, '..');

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === '__tests__' || e.name === 'node_modules') continue;
      walk(p, out);
    } else if (/\.tsx?$/.test(e.name) && !/\.(test|spec)\.tsx?$/.test(e.name)) {
      out.push(p);
    }
  }
  return out;
}

/** Undo JS string-literal escapes in a captured key. */
const unescape = (s: string) =>
  s.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\s\S])/g, (_, e: string) => {
    if (e[0] === 'u') return String.fromCodePoint(parseInt(e.replace(/[u{}]/g, ''), 16));
    if (e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
    return ({ n: '\n', t: '\t', r: '\r' } as Record<string, string>)[e] ?? e;
  });

// `t('…')`, `t("…")`, t(`…`) (no interpolation) and `translate(lang, '…')`.
const LIT = String.raw`(?:'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"|` + '`((?:\\\\.|[^`\\\\$])*)`)';
const T_CALL = new RegExp(String.raw`(?<![\w$.])t\(\s*` + LIT, 'g');
const TR_CALL = new RegExp(String.raw`(?<![\w$.])translate\(\s*[^,()]+,\s*` + LIT, 'g');

type Use = { key: string; where: string };

function collectKeys(): Use[] {
  const uses: Use[] = [];
  for (const file of walk(SRC)) {
    const src = fs.readFileSync(file, 'utf8');
    for (const re of [T_CALL, TR_CALL]) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(src))) {
        const raw = m[1] ?? m[2] ?? m[3];
        const line = src.slice(0, m.index).split('\n').length;
        uses.push({ key: unescape(raw), where: `${path.relative(SRC, file).replace(/\\/g, '/')}:${line}` });
      }
    }
  }
  return uses;
}

/** Keys passed to t() dynamically from helpers (not visible to the literal scan). */
const DYNAMIC_KEYS = [0, 6, 13, 20].map((h) => greeting(new Date(2026, 0, 1, h)));

const APOS = /[ʻʼ‘’'`]/g;

function report(lang: 'ru' | 'en', uses: Use[]) {
  const d = dict[lang];
  const missing = new Map<string, string[]>();
  for (const u of uses) {
    if (d[u.key] === undefined) missing.set(u.key, [...(missing.get(u.key) ?? []), u.where]);
  }
  const norm = new Map(Object.keys(d).map((k) => [k.replace(APOS, "'"), k]));
  return [...missing].map(([key, where]) => {
    const near = norm.get(key.replace(APOS, "'"));
    const hint = near && near !== key ? `  (apostrophe mismatch? dict has ${JSON.stringify(near)})` : '';
    return `  ${JSON.stringify(key)}  <- ${where.join(', ')}${hint}`;
  });
}

describe('i18n dictionaries', () => {
  const uses = [...collectKeys(), ...DYNAMIC_KEYS.map((key) => ({ key, where: 'lib/format.ts greeting()' }))];

  it('finds translatable keys in the source tree', () => {
    expect(uses.length).toBeGreaterThan(50);
  });

  it.each(['ru', 'en'] as const)('every literal t() key has a %s translation', (lang) => {
    const missing = report(lang, uses);
    if (missing.length) {
      throw new Error(`${missing.length} key(s) missing from dict.${lang}:\n${missing.join('\n')}`);
    }
  });

  it.each(['ru', 'en'] as const)('%s translations keep the {placeholders} of their key', (lang) => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
    const bad = Object.entries(dict[lang])
      .filter(([k, v]) => ph(k) !== ph(v))
      .map(([k, v]) => `  ${JSON.stringify(k)} -> ${JSON.stringify(v)}`);
    if (bad.length) throw new Error(`Placeholder mismatch in dict.${lang}:\n${bad.join('\n')}`);
  });

  it('has no empty translations', () => {
    const empty = (['ru', 'en'] as const).flatMap((l) =>
      Object.entries(dict[l]).filter(([, v]) => !v.trim()).map(([k]) => `${l}: ${k}`));
    expect(empty).toEqual([]);
  });
});

describe('translate()', () => {
  it('returns the Uzbek source for lang 0', () => {
    expect(translate(0, 'Katalog')).toBe('Katalog');
  });

  it('looks up ru (1) and en (2)', () => {
    expect(translate(1, 'Katalog')).toBe(dict.ru['Katalog']);
    expect(translate(2, 'Katalog')).toBe(dict.en['Katalog']);
    expect(translate(2, 'Internet aloqasi yoʻq')).toBe('No internet connection');
  });

  it('falls back to the key when a translation is missing', () => {
    expect(translate(1, '__no such key__')).toBe('__no such key__');
    expect(translate(2, '__no such key__')).toBe('__no such key__');
    expect(translate(7, 'Katalog')).toBe('Katalog');
  });

  it('interpolates {placeholders}', () => {
    expect(translate(0, '{n} eshik topildi', { n: 3 })).toBe('3 eshik topildi');
    expect(translate(2, '__x__ {a} and {b} {a}', { a: 'A', b: 0 })).toBe('__x__ A and 0 A');
  });

  it('leaves unknown placeholders untouched and ignores vars when none are given', () => {
    expect(translate(0, 'salom {name}', {})).toBe('salom {name}');
    expect(translate(0, 'salom {name}')).toBe('salom {name}');
  });

  it('interpolates into the translated string, not the key', () => {
    const key = Object.keys(dict.en).find((k) => /\{\w+\}/.test(k));
    if (!key) return;
    const vars = Object.fromEntries((key.match(/\{(\w+)\}/g) ?? []).map((p) => [p.slice(1, -1), 'X']));
    const out = translate(2, key, vars);
    expect(out).toBe(dict.en[key].replace(/\{\w+\}/g, 'X'));
  });
});
