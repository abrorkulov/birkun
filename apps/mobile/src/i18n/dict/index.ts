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
import v3a from './v3a';
import v3b from './v3b';
import v3c from './v3c';
import v3d from './v3d';
import v3e from './v3e';
import v3f from './v3f';

type D = Record<string, string>;
export type Pack = { ru: D; en: D };

const packs: Pack[] = [common, home, auth, catalog, premium, profile, social, v3a, v3b, v3c, v3d, v3e, v3f];

export const dict: Pack = {
  ru: Object.assign({}, ...packs.map((p) => p.ru)),
  en: Object.assign({}, ...packs.map((p) => p.en)),
};
