/**
 * Every profession has something round in it: a loaf, a cup, a cockpit dial, a potter's wheel.
 * Each is drawn from above as flat shapes on a 200×200 field (centre 100,100), so one drawing works
 * from a 40px thumbnail to a full-screen poster. Pure data, no React: see Disc.tsx for the renderer.
 */
export type Shape = {
  d: string; fill?: string; stroke?: string; w?: number; o?: number;
  /** how the shape moves in a live drawing; neighbours with the same move and `g` travel together */
  m?: Move; g?: number;
  /** pivot of the move, centre by default */
  at?: [number, number];
};
/** Loops: spin (wheel), turn (slow), bank (tilt), swing (baton), ripple (pulse by row), drip. Once: land (drop into place), pour. */
export type Move = 'spin' | 'turn' | 'bank' | 'swing' | 'ripple' | 'drip' | 'land' | 'pour';
/** Tags a run of shapes with one move. */
const move = (m: Move, shapes: Shape[], g = 0, pivot?: [number, number]): Shape[] => shapes.map((s) => ({ ...s, m, g, at: pivot }));
export type DiscKind = 'horizon' | 'plate' | 'orchestra' | 'notes' | 'wheel' | 'bread' | 'cup' | 'turbine' | 'tray' | 'sun';

const C = 100;
const rad = (a: number) => (a * Math.PI) / 180;
const n = (x: number) => Math.round(x * 100) / 100;
/** Polar point; 0° is up, clockwise. */
const at = (r: number, a: number, cx = C, cy = C): [number, number] => [n(cx + r * Math.sin(rad(a))), n(cy - r * Math.cos(rad(a)))];
const P2 = ([x, y]: [number, number]) => `${x} ${y}`;
const circle = (r: number, cx = C, cy = C) => `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;
const ellipse = (rx: number, ry: number, a: number, cx: number, cy: number) => {
  const p = (s: number): [number, number] => [n(cx + s * rx * Math.cos(rad(a))), n(cy + s * rx * Math.sin(rad(a)))];
  return `M${P2(p(-1))}A${rx} ${ry} ${a} 1 0 ${P2(p(1))}A${rx} ${ry} ${a} 1 0 ${P2(p(-1))}Z`;
};
const line = (r1: number, r2: number, a: number) => `M${P2(at(r1, a))}L${P2(at(r2, a))}`;
const range = (k: number) => Array.from({ length: k }, (_, i) => i);
/** Repeatable "random" so the art never changes between renders. */
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const MILK = '#FFF6E6';
const OAT = '#F3E4CB';
const SAND = '#E3C79B';
const HONEY = '#EFA94A';
const CRUST = '#C27A35';
const TOAST = '#8A4E27';
const COCOA = '#5B341F';
const BLACK = '#21140D';

/** Attitude indicator, banked a little: the captain's view with no window. */
function horizon(): Shape[] {
  const bank = -14;
  const R = 88;
  const l = at(R, bank - 90);
  const r = at(R, bank + 90);
  const bar = (y: number, half: number) => {
    const u: [number, number] = [Math.cos(rad(bank)), Math.sin(rad(bank))];
    const v: [number, number] = [-u[1], u[0]];
    const m: [number, number] = [C + v[0] * y, C + v[1] * y];
    return `M${n(m[0] - u[0] * half)} ${n(m[1] - u[1] * half)}L${n(m[0] + u[0] * half)} ${n(m[1] + u[1] * half)}`;
  };
  return [
    { d: circle(100), fill: BLACK },
    ...move('bank', [
    { d: `M${P2(l)}A${R} ${R} 0 0 1 ${P2(r)}Z`, fill: '#F2D9AE' },
    { d: `M${P2(l)}A${R} ${R} 0 0 0 ${P2(r)}Z`, fill: '#A65F30' },
    { d: `M${P2(l)}L${P2(r)}`, stroke: MILK, w: 3 },
    { d: [-18, -36, -54].map((y, i) => bar(y, i === 1 ? 26 : 13)).join(''), stroke: COCOA, w: 2.4 },
    { d: [18, 36, 54].map((y, i) => bar(y, i === 1 ? 26 : 13)).join(''), stroke: MILK, w: 2.4 },
    { d: [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60].map((a) => line(R - (Math.abs(a) % 30 ? 6 : 11), R, a + bank)).join(''), stroke: COCOA, w: 2.4 },
    { d: `M${P2(at(74, bank))}L${P2(at(87, bank - 5))}L${P2(at(87, bank + 5))}Z`, fill: COCOA },
    ]),
    { d: 'M100 24L94 36H106Z', fill: HONEY },
    { d: 'M42 100H76L84 110M158 100H124L116 110', stroke: BLACK, w: 9 },
    { d: 'M42 100H76L84 110M158 100H124L116 110', stroke: HONEY, w: 5 },
    { d: circle(6.5), fill: BLACK },
    { d: circle(4), fill: HONEY },
    { d: [45, 135, 225, 315].map((a) => circle(2.4, ...at(94, a))).join(''), fill: '#6D5442' },
  ];
}

/** Eleven courses on one plate. */
function plate(): Shape[] {
  const tone = [TOAST, HONEY, '#A5452C', COCOA, '#8B8A4C', CRUST, '#F0D2A0', TOAST, '#A5452C', '#8B8A4C', HONEY];
  const size = [13, 9, 10.5, 7, 8.5, 11, 6, 8, 5.5, 6.5, 4];
  const bites = range(11).map((i) => {
    const a = 205 + i * 23;
    const [x, y] = at(44 - (i % 2) * 5, a);
    return { x, y, a, r: size[i], c: tone[i] };
  });
  return [
    { d: circle(100), fill: '#EBDCC4' },
    { d: circle(97), fill: MILK },
    { d: circle(70), fill: '#EFE1CB' },
    { d: circle(68), fill: '#FFFBF3' },
    // sauce
    { d: 'M54 128C44 92 66 52 108 50C132 49 150 62 156 80C142 66 120 61 101 66C74 73 60 98 62 126C62 134 56 136 54 128Z', fill: '#7B3420' },
    { d: `${circle(3.4, 71, 146)}${circle(2.3, 82, 154)}${circle(1.6, 91, 158)}`, fill: '#7B3420' },
    ...bites.flatMap((b, i) => move('land', [
      { d: circle(b.r, b.x, b.y), fill: b.c },
      ...(i % 3 ? [] : [{ d: circle(b.r * 0.42, b.x + b.r * 0.2, b.y - b.r * 0.2), fill: MILK, o: 0.75 }]),
    ], i, [b.x, b.y])),
    ...move('land', [
    { d: `${ellipse(9, 3.2, -35, 96, 74)}${ellipse(8, 3, 20, 118, 78)}`, fill: '#8B8A4C' },
    { d: 'M124 118l10 -6M128 126l9 1M118 128l3 9', stroke: '#8B8A4C', w: 2.2 },
    ], 12),
  ];
}

/** The seating plan seen from the ceiling; the long white line is the baton. */
function orchestra(): Shape[] {
  const o: [number, number] = [100, 172];
  const seats: { d: string; c: number; row: number }[] = [];
  [40, 62, 84, 106, 128, 149].forEach((r, row) => {
    const k = Math.round((r * Math.PI * 0.86) / 16.5);
    range(k).forEach((i) => {
      const a = -77 + (154 * i) / (k - 1);
      const [x, y] = at(r, a, o[0], o[1]);
      if (Math.hypot(x - C, y - C) < 89) seats.push({ d: circle(5.4, x, y), row, c: row > 3 ? 2 : row > 1 && Math.abs(a) < 34 ? 1 : 0 });
    });
  });
  const tone = [TOAST, HONEY, BLACK];
  const rows = range(6).flatMap((row) => move('ripple', range(3)
    .map((c) => ({ d: seats.filter((s) => s.row === row && s.c === c).map((s) => s.d).join(''), fill: tone[c] }))
    .filter((s) => s.d), row));
  return [
    { d: circle(100), fill: OAT },
    { d: [51, 73].map((r) => `M${P2(at(r, -80, o[0], o[1]))}A${r} ${r} 0 0 1 ${P2(at(r, 80, o[0], o[1]))}`).join(''), stroke: '#DEC9A6', w: 1.4 },
    ...rows,
    { d: 'M88 166H112V184H88Z', fill: COCOA },
    ...move('swing', [
      { d: 'M100 172L142 92', stroke: BLACK, w: 6 },
      { d: 'M100 172L142 92', stroke: '#FFFFFF', w: 3 },
    ], 0, o),
    { d: circle(4.6, 100, 172), fill: HONEY },
  ];
}

/** 120 notes as 120 strokes; one of them becomes the formula. */
function notes(): Shape[] {
  const len = (i: number) => 60 + 17 * Math.sin(i * 0.31) + 12 * Math.sin(i * 0.83 + 1) + 8 * rnd(i);
  const pick = 14;
  const set = (k: number) => range(120).filter((i) => i % 3 === k && i !== pick).map((i) => line(34, Math.min(96, len(i)), i * 3)).join('');
  return [
    ...move('turn', [
    { d: set(0), stroke: OAT, w: 2.6 },
    { d: set(1), stroke: SAND, w: 2.6 },
    { d: set(2), stroke: '#B98654', w: 2.6 },
    { d: line(34, 92, pick * 3), stroke: HONEY, w: 4 },
    { d: circle(7, ...at(92, pick * 3)), fill: HONEY },
    ]),
    ...move('drip', [
    { d: 'M100 74C108 87 117 97 117 108A17 17 0 0 1 83 108C83 97 92 87 100 74Z', fill: HONEY },
    { d: 'M91 109A9 9 0 0 0 99 117', stroke: MILK, w: 3 },
    ], 0, [100, 74]),
  ];
}

/** A bowl being thrown: seven rings for seven generations. */
function wheel(): Shape[] {
  const spiral = range(180).map((i) => { const r = 7 + i * 0.27; return `${i ? 'L' : 'M'}${P2(at(r, i * 9))}`; }).join('');
  return [
    { d: circle(100), fill: OAT },
    { d: [96, 90].map((r) => circle(r)).join(''), stroke: '#DAC3A0', w: 1.4 },
    ...move('spin', [
    { d: range(26).map((i) => circle(0.9 + rnd(i) * 1.7, ...at(84 + rnd(i + 50) * 13, rnd(i + 9) * 360))).join(''), fill: '#B5673F' },
    { d: circle(80), fill: '#8D452B' },
    { d: circle(78), fill: '#C97C52' },
    { d: circle(70), fill: '#E0A078' },
    { d: circle(65), fill: '#A9593A' },
    { d: circle(57), fill: '#B7653F' },
    { d: circle(20), fill: '#A9593A' },
    { d: spiral, stroke: '#DB9669', w: 2.3 },
    ]),
    { d: `M${P2(at(74, 295))}A74 74 0 0 1 ${P2(at(74, 345))}`, stroke: '#F3C6A3', w: 3.4 },
  ];
}

/** Tashkent non: glossy rim, and the pattern the chekich stamp leaves in the middle. */
function bread(): Shape[] {
  const edge = range(72).map((i) => `${i ? 'L' : 'M'}${P2(at(97 + 2.2 * Math.sin(i * 0.55) + 1.4 * rnd(i), i * 5))}`).join('') + 'Z';
  const rosette = (r: number, k: number, a0: number) => range(k).map((i) => {
    const [x, y] = at(r, a0 + (360 / k) * i);
    return circle(1.9, x, y) + range(6).map((j) => circle(1.5, ...at(6, j * 60 + a0, x, y))).join('');
  }).join('');
  return [
    { d: edge, fill: '#A65E24' },
    { d: circle(94), fill: '#D08A3C' },
    { d: circle(84), fill: '#DE9F50' },
    { d: circle(62), fill: '#B9702D' },
    { d: circle(59), fill: '#EFC583' },
    { d: `M${P2(at(80, 285))}A80 80 0 0 1 ${P2(at(80, 350))}`, stroke: '#F6D49A', w: 7 },
    { d: `M${P2(at(80, 0))}A80 80 0 0 1 ${P2(at(80, 12))}`, stroke: '#F6D49A', w: 7 },
    ...move('land', [
    { d: rosette(38, 8, 0), fill: '#97541F' },
    { d: range(8).map((i) => circle(1.7, ...at(52, 22.5 + i * 45))).join('') + range(12).map((i) => circle(1.7, ...at(20, i * 30))).join('') + range(6).map((i) => circle(1.7, ...at(10, i * 60))).join('') + circle(2.2), fill: '#97541F' },
    ], 1),
    ...move('land', [
    { d: range(34).map((i) => { const a = i * 10.6 + rnd(i) * 6; const [x, y] = at(68 + rnd(i + 7) * 21, a); return ellipse(2.7, 1.3, rnd(i + 3) * 180, x, y); }).join(''), fill: '#FFF0CF' },
    ], 4),
  ];
}

/** Flat white with a rosetta. */
function cup(): Shape[] {
  const leaf = range(7).map((i) => {
    const y = 72 + i * 8.6;
    const w = [15, 23, 29, 32, 31, 26, 17][i];
    return `M${C - w} ${n(y - 9)}C${n(C - w * 0.75)} ${n(y + 7)} ${C - 5} ${n(y + 11)} ${C} ${n(y + 5)}C${C + 5} ${n(y + 11)} ${n(C + w * 0.75)} ${n(y + 7)} ${C + w} ${n(y - 9)}`;
  }).join('');
  return [
    { d: circle(100), fill: '#E9D6B8' },
    { d: circle(98), fill: MILK },
    { d: circle(78), fill: '#F0DFC5' },
    { d: 'M146 146L166 166', stroke: '#DCC7A6', w: 21 },
    { d: 'M144 144L164 164', stroke: '#FFFFFF', w: 17 },
    { d: circle(69), fill: '#DCC7A6' },
    { d: circle(66.5), fill: '#FFFFFF' },
    { d: circle(58), fill: '#6B3817' },
    { d: circle(55), fill: '#A05F2C' },
    ...move('pour', [
    { d: leaf, stroke: '#FBE9CB', w: 4.8 },
    { d: 'M100 66C94 55 84 58 88 67C91 73 97 76 100 80C103 76 109 73 112 67C116 58 106 55 100 66Z', fill: '#FBE9CB' },
    { d: 'M100 78V143', stroke: '#A05F2C', w: 2.2 },
    ], 0, [100, 112]),
  ];
}

/** The front of a jet engine, as the ground crew sees it. */
function turbine(): Shape[] {
  const k = 22;
  const blade = (i: number, twist: number) => {
    const a = (360 / k) * i;
    return `M${P2(at(22, a))}Q${P2(at(58, a + 2))} ${P2(at(87, a + 20))}A87 87 0 0 1 ${P2(at(87, a + 20 + twist))}Q${P2(at(56, a + twist))} ${P2(at(22, a + twist * 0.7))}Z`;
  };
  return [
    { d: circle(100), fill: MILK },
    { d: circle(91), fill: '#CDB595' },
    { d: circle(88), fill: BLACK },
    ...move('spin', [
    { d: range(k).map((i) => blade(i, 11)).join(''), fill: '#8B6A50' },
    { d: range(k).map((i) => blade(i, 4)).join(''), fill: '#D9BF9D' },
    { d: circle(27), fill: BLACK },
    { d: circle(24), fill: COCOA },
    { d: 'M100 100C98 88 108 80 117 86C124 91 123 103 115 109C121 99 117 91 110 92C104 93 104 98 100 100Z', fill: MILK },
    ]),
  ];
}

/** One of 400 portions: rice, stew and salad in a round tray. */
function tray(): Shape[] {
  const sector = (a: number, b: number, r = 84, gap = 5) => {
    const m = (a + b) / 2;
    const [cx, cy] = at(gap / Math.sin(rad((b - a) / 2)), m);
    const t = (Math.asin(gap / r) * 180) / Math.PI;
    return `M${n(cx)} ${n(cy)}L${P2(at(r, a + t))}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${P2(at(r, b - t))}Z`;
  };
  const inside = (k: number, a: number, b: number, seed: number, r0 = 24, r1 = 74) =>
    range(k).map((i) => ({ p: at(r0 + Math.sqrt(rnd(i + seed)) * (r1 - r0), a + 9 + rnd(i + seed + 40) * (b - a - 18)), i }));
  return [
    { d: circle(100), fill: '#E8D5B6' },
    { d: circle(97), fill: MILK },
    { d: `${sector(-90, 90)}${sector(90, 180)}${sector(180, 270)}`, fill: '#E6D2B1', stroke: '#E6D2B1', w: 7 },
    ...move('land', [
    { d: sector(-90, 90, 80, 8), fill: '#FFFBF1' },
    { d: inside(120, -90, 90, 3).map(({ p, i }) => ellipse(4, 1.4, rnd(i) * 180, p[0], p[1])).join(''), fill: '#EBD6B0' },
    { d: `${ellipse(5, 2, 30, 84, 62)}${ellipse(5, 2, -40, 112, 48)}${ellipse(4, 1.8, 10, 128, 74)}`, fill: '#8B8A4C' },
    ], 0, [100, 55]),
    ...move('land', [
    { d: sector(90, 180, 80, 8), fill: '#7B3A1E' },
    { d: inside(13, 98, 172, 11, 38, 66).map(({ p }) => circle(8, p[0], p[1])).join(''), fill: '#A9592C' },
    { d: inside(9, 98, 172, 77, 36, 66).map(({ p }) => circle(3.2, p[0], p[1])).join(''), fill: HONEY },
    ], 3, [140, 140]),
    ...move('land', [
    { d: sector(180, 270, 80, 8), fill: '#7F8046' },
    { d: inside(16, 188, 262, 5, 34, 66).map(({ p, i }) => ellipse(9, 4, i * 37, p[0], p[1])).join(''), fill: '#A5A35E' },
    { d: `${circle(9, 62, 128)}${circle(8, 74, 150)}${circle(7, 44, 116)}`, fill: '#B34A2B' },
    { d: `${circle(4, 62, 128)}${circle(3.6, 74, 150)}${circle(3, 44, 116)}`, fill: '#E08A5A' },
    ], 6, [60, 140]),
  ];
}

/** Any other door: a plain sun with the 24 hours around it. */
function sun(): Shape[] {
  return [
    { d: circle(70), fill: HONEY },
    ...move('turn', [{ d: range(24).map((i) => line(i % 6 ? 84 : 78, 96, i * 15)).join(''), stroke: HONEY, w: 4 }]),
  ];
}

const MAKE: Record<DiscKind, () => Shape[]> = { horizon, plate, orchestra, notes, wheel, bread, cup, turbine, tray, sun };
const made: Partial<Record<DiscKind, Shape[]>> = {};
export const artOf = (k: DiscKind): Shape[] => (made[k] ??= MAKE[k]());

export type Layer = { m?: Move; g: number; at: [number, number]; shapes: Shape[] };
const cut: Partial<Record<DiscKind, Layer[]>> = {};
/** The same drawing cut into layers, bottom first: each one moves (or stands still) as a whole. */
export const layersOf = (k: DiscKind): Layer[] => (cut[k] ??= artOf(k).reduce<Layer[]>((out, s) => {
  const last = out[out.length - 1];
  if (last && last.m === s.m && last.g === (s.g ?? 0)) last.shapes.push(s);
  else out.push({ m: s.m, g: s.g ?? 0, at: s.at ?? [C, C], shapes: [s] });
  return out;
}, []));

/** Flat ground behind each drawing and the text colour that reads on it. Premium days sit on dark grounds, job days on light ones. */
export const GROUND: Record<DiscKind, { bg: string; ink: string; soft: string }> = {
  horizon: { bg: '#6A3D24', ink: MILK, soft: '#E9CFB0' },
  plate: { bg: '#2B1A12', ink: MILK, soft: '#D3BBA0' },
  orchestra: { bg: '#8C5430', ink: MILK, soft: '#F1D9BC' },
  notes: { bg: '#3D271B', ink: MILK, soft: '#D9C0A3' },
  wheel: { bg: '#7A3D28', ink: MILK, soft: '#EFCDB6' },
  bread: { bg: '#F0D7A9', ink: '#2B1A12', soft: '#6B4A2C' },
  cup: { bg: '#D6B084', ink: '#2B1A12', soft: '#5B3B22' },
  turbine: { bg: '#C9B08E', ink: '#2B1A12', soft: '#574028' },
  tray: { bg: '#DDA468', ink: '#2B1A12', soft: '#5E3A1C' },
  sun: { bg: '#EBDCC2', ink: '#2B1A12', soft: '#6B5238' },
};

/** Doors carry an icon name from the API; it decides the drawing, so a new door gets one without an app update. */
const BY_ICON: Record<string, DiscKind> = {
  plane: 'horizon', 'chef-hat': 'plate', music: 'orchestra', 'flask-conical': 'notes', hand: 'wheel',
  wheat: 'bread', coffee: 'cup', 'plane-takeoff': 'turbine', utensils: 'tray',
};
export const discOf = (icon: string): DiscKind => BY_ICON[icon] ?? 'sun';
