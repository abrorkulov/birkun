/**
 * BirKun design v3 — "Kun almashinuvi" (day swap).
 * Source of truth: the design canvas (BirKun — redesign v2), style board "Uslub 2.0".
 * Bone & linen grounds, mocha ink, coffee brand, latte/caramel for job days, terracotta only for "new".
 * Screens migrated to v3 import from here; the old dark theme (./index) stays until every screen has moved.
 */
export const P = {
  bone: '#F7F2EA', // app background
  linen: '#EFE6D8', // secondary surfaces, chips, segmented track
  white: '#FFFFFF', // cards
  hairline: '#EBE1D3', // card bottom edge (box-shadow 0 1px 0)
  line: '#E2D6C6', // dividers, outlines, inactive bars
  lineSoft: '#F0E8DC', // row separators inside cards

  ink: '#2E211A', // mocha — text, primary buttons, premium cards
  ink2: '#6B5748', // secondary text
  meta: '#7A6555', // small meta text (passes 4.5:1 on bone)
  faint: '#B8A897', // disabled

  coffee: '#6F4E37', // brand accent, italic words, active marks
  latte: '#E7CBA9', // highlight on dark, job accent
  caramelA: '#EBD3B4', // job card gradient start
  caramelB: '#D7B48C', // job card gradient end
  mocha2: '#3A2A20', // premium card gradient start
  mocha3: '#241912', // premium card gradient end
  walnut: '#5A3E2C',
  bronze: '#8A6143',
  terra: '#B5764A', // new / unread only
  danger: '#8B3A2B', // destructive, spend

  onDark: '#F7F2EA',
  onDark2: '#D9C7B4',
  onDark3: '#C9B6A2',
} as const;

/** Font families registered in useAppFonts() (src/theme/fonts.ts). */
export const TF = {
  display: 'Bricolage_700', // headings, big words on life cards
  displayX: 'Bricolage_800',
  displaySemi: 'Bricolage_600',
  displayMed: 'Bricolage_500',
  accent: 'Instrument_400i', // one warm italic word per heading
  accentRoman: 'Instrument_400',
  body: 'Inter_400',
  bodyMed: 'Inter_500',
  bodySemi: 'Inter_600',
  bodyBold: 'Inter_700',
  mono: 'JetBrains_400', // times, prices in rows, serials
  monoMed: 'JetBrains_500',
} as const;

/** Radii used across the design. */
export const RR = { chip: 999, card: 24, cardLg: 30, hero: 34, field: 16, btn: 999, icon: 22 } as const;

/** Gradients as [colors] for expo-linear-gradient (angle 160deg ≈ start {x:.2,y:0} end {x:.8,y:1}). */
export const G = {
  premium: [P.mocha2, P.mocha3] as const,
  job: [P.caramelA, P.caramelB] as const,
  coffee: [P.mocha2, P.coffee] as const,
  card: (dark: boolean) => (dark ? [P.mocha2, P.mocha3] as const : [P.caramelA, P.caramelB] as const),
};

/** Text presets (the canvas' type scale). */
export const TT = {
  h1: { fontFamily: TF.display, fontSize: 36, lineHeight: 36, letterSpacing: -1.2, color: P.ink },
  h2: { fontFamily: TF.display, fontSize: 30, lineHeight: 31, letterSpacing: -1, color: P.ink },
  h3: { fontFamily: TF.displaySemi, fontSize: 20, lineHeight: 24, letterSpacing: -0.4, color: P.ink },
  big: { fontFamily: TF.display, fontSize: 58, lineHeight: 54, letterSpacing: -2.6 },
  accent: { fontFamily: TF.accent, color: P.coffee, letterSpacing: 0 },
  body: { fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.ink2 },
  bodyStrong: { fontFamily: TF.bodySemi, fontSize: 15, color: P.ink },
  small: { fontFamily: TF.body, fontSize: 13, lineHeight: 18, color: P.ink2 },
  meta: { fontFamily: TF.body, fontSize: 12, color: P.meta },
  kicker: { fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.9, color: P.ink2 },
  mono: { fontFamily: TF.mono, fontSize: 12, color: P.meta },
  btn: { fontFamily: TF.bodySemi, fontSize: 16, color: P.onDark },
} as const;
