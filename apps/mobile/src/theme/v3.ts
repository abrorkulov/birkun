/**
 * BirKun design v3 — "Kun almashinuvi" (day swap).
 * See STYLE.md.
 * Bone & linen grounds, mocha ink, coffee brand, latte/caramel for job days, terracotta only for "new".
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

  coffee: '#6F4E37', // brand accent, active marks
  latte: '#E7CBA9', // highlight on dark, job accent
  caramelA: '#EBD3B4', // light caramel
  caramelB: '#D7B48C', // caramel
  mocha2: '#3A2A20',
  mocha3: '#241912',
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
  display: 'SourceSerif4_700Bold', // headings, big words on life cards
  displayX: 'SourceSerif4_800ExtraBold',
  displaySemi: 'SourceSerif4_600SemiBold',
  displayMed: 'SourceSerif4_500Medium',
  serif: 'SourceSerif4_400Regular',
  serifItalic: 'SourceSerif4_400Regular_Italic',
  body: 'SourceSerif4_400Regular',
  bodyMed: 'SourceSerif4_500Medium',
  bodySemi: 'SourceSerif4_600SemiBold',
  bodyBold: 'SourceSerif4_700Bold',
} as const;

/** Radii used across the design. */
export const RR = { chip: 999, card: 24, cardLg: 30, hero: 34, field: 16, btn: 999, icon: 22 } as const;

/** Flat grounds: premium = mocha, job = caramel. */
export const G = {
  premium: P.ink,
  job: '#DDBE96',
  coffee: P.coffee,
  card: (dark: boolean): string => (dark ? P.ink : '#DDBE96'),
};

