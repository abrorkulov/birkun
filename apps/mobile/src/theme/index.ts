/**
 * BirKun design tokens — taken 1:1 from the design prototype
 * (design-ref/screens.html). Dark warm "closed club" palette:
 * amber = Premium (you pay), green = Job day (you get paid),
 * paper / wax red for letters and envelopes.
 */
export const C = {
  bg: '#0f0b09',
  bgDeep: '#070505',
  bgPage: '#110d0b',
  ink: '#f1e7d8', // main text on dark
  muted: '#a99a88',
  dim: '#7d6c58',
  line: 'rgba(241,231,216,.08)',
  line16: 'rgba(241,231,216,.16)',
  hair: 'rgba(241,231,216,.1)',

  amber: '#e4b673',
  amberSoft: '#f6d9a8',
  amberNum: '#ffd896',
  amberRing: 'rgba(228,182,115,.3)',
  amberRing45: 'rgba(228,182,115,.45)',
  onAmber: '#1a120c',

  green: '#1f7a4a',
  greenSoft: '#6cc093',
  greenPale: '#cfeedd',
  greenRing: 'rgba(108,192,147,.45)',
  onGreen: '#eef7f1',

  paper: '#f3e9d6',
  paper2: '#e3d2b2',
  paperFlap: '#e9dbc0',
  paperFlap2: '#d3bf99',
  paperInk: '#2b2016',
  paperMuted: '#7a6650',
  paperLine: '#b8a78a',
  paperDash: '#cfc5b2',
  ticket: '#fbf7ee',
  ticketInk: '#1c1a17',
  cream: '#efe3cb',

  wax: '#c0392b',
  waxDark: '#7a1414',
  waxDeep: '#4a0a0a',
  red: '#8e1b17',
  redSoft: '#b3261e',
  redPale: '#e07a6e',
  blueSoft: '#9fb4d8',
  card: '#2a221c',
  surface: '#17110e',
  surface2: '#1d1714',
  wood: '#221a14',
} as const;

/**
 * Corner radii. The club look is letterpress-sharp; v2 softens surfaces slightly
 * (cards 8, sheets 16) while paper, tickets and doors keep their own shapes.
 */
export const R = { xs: 2, sm: 4, md: 8, lg: 16, pill: 999 } as const;

/** Font family names registered in useAppFonts(). */
export const F = {
  serif: 'Cormorant_400',
  serifItalic: 'Cormorant_400i',
  serifMedium: 'Cormorant_500',
  serifSemi: 'Cormorant_600',
  sans: 'DMSans_400',
  sansMedium: 'DMSans_500',
  sansBold: 'DMSans_700',
  mono: 'Courier_400',
  monoBold: 'Courier_700',
  roman: 'Cinzel_400',
  romanSemi: 'Cinzel_600',
  block: 'BigShoulders_900',
  blockBold: 'BigShoulders_700',
  fell: 'Fell_400',
  fellItalic: 'Fell_400i',
} as const;

/** Door look per mode (amber arch = premium, green square = job). */
export type DoorTheme = {
  light: [string, string, string];
  leaf: [string, string, string];
  ring: string;
  glow: string;
  knob: string;
  numOn: string;
};
export const AMBER: DoorTheme = {
  light: ['#fff1cf', '#f0b866', '#b36b2a'],
  leaf: ['#2c1f15', '#3a2a1d', '#2a1d13'],
  ring: 'rgba(228,182,115,.5)',
  glow: 'rgba(255,200,120,.45)',
  knob: '#e4b673',
  numOn: '#ffd896',
};
export const GREEN: DoorTheme = {
  light: ['#effff4', '#8fdcb0', '#1f7a4a'],
  leaf: ['#16231b', '#1f3025', '#152019'],
  ring: 'rgba(108,192,147,.55)',
  glow: 'rgba(120,220,160,.4)',
  knob: '#6cc093',
  numOn: '#a8ebc4',
};

/** Common text presets mirroring the prototype's `font:` shorthands. */
export const T = {
  kicker: { fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2.2, color: C.amber },
  h1: { fontFamily: F.serif, fontSize: 36, lineHeight: 38, color: C.ink },
  h2: { fontFamily: F.serif, fontSize: 28, lineHeight: 30, color: C.ink },
  h3: { fontFamily: F.serif, fontSize: 24, lineHeight: 26, color: C.ink },
  body: { fontFamily: F.sans, fontSize: 14, lineHeight: 23, color: C.muted },
  small: { fontFamily: F.sans, fontSize: 13, color: C.muted },
  mono: { fontFamily: F.mono, fontSize: 12, color: C.dim },
  monoLabel: { fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.6, color: C.paperMuted },
  btn: { fontFamily: F.sansBold, fontSize: 12, letterSpacing: 2.6 },
} as const;
