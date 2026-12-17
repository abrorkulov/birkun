/**
 * Each screen group owns one file exporting `{ ru: {...}, en: {...} }`
 * keyed by the Uzbek source string. Register new files here.
 */
import common from './common';
import home from './home';
import auth from './auth';
import catalog from './catalog';
import premium from './premium';
import profile from './profile';
import social from './social';

type D = Record<string, string>;
export type Pack = { ru: D; en: D };

const packs: Pack[] = [common, home, auth, catalog, premium, profile, social];

export const dict: Pack = {
  ru: Object.assign({}, ...packs.map((p) => p.ru)),
  en: Object.assign({}, ...packs.map((p) => p.en)),
};
