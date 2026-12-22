/**
 * Where a door sits on the stylised Tashkent map (viewBox 390 × 844). Doors carry only a text place,
 * so known districts are looked up here; anything else gets a stable spot derived from its id.
 */
import { doorCity } from '@/components/catalog/search';
import type { Door } from '@/lib/types';

export const VB = { w: 390, h: 844 };

const PLACES: [RegExp, number, number, string][] = [
  [/sergeli/i, 178, 640, 'Sergeli'],
  [/yunusobod/i, 268, 268, 'Yunusobod'],
  [/chilonzor/i, 78, 560, 'Chilonzor'],
  [/samarqand darvoza|chorsu|eski shahar/i, 72, 426, 'Chorsu'],
  [/konservatoriya|teatr|xadra/i, 156, 336, 'Markaz'],
  [/mirobod/i, 250, 450, 'Mirobod'],
  [/aeroport|terminal/i, 296, 566, 'Aeroport'],
  [/mirzo|ulugʻbek/i, 324, 340, 'Mirzo Ulugʻbek'],
  [/markaz|amir temur|ipak/i, 214, 380, 'Markaz'],
];

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export const isLocal = (d: Door) => doorCity(d) === 'toshkent';

function spot(d: Door) {
  const hay = `${d.place} ${d.city}`;
  const hit = PLACES.find(([re]) => re.test(hay));
  if (hit) return { x: hit[1], y: hit[2], zone: hit[3] };
  const h = hash(d.id);
  return { x: 70 + (h % 250), y: 270 + ((h >> 8) % 330), zone: d.place.split(',').pop()?.trim() || d.place };
}

export type Pin = { d: Door; x: number; y: number; zone: string };

/** Pins for the doors in the city, nudged apart so that no label covers another. */
export function pins(doors: Door[]): Pin[] {
  const out: Pin[] = [];
  for (const d of doors.filter(isLocal)) {
    const p = { d, ...spot(d) };
    for (let i = 0; i < 12; i++) {
      const hit = out.find((o) => Math.abs(o.x - p.x) < 98 && Math.abs(o.y - p.y) < 42);
      if (!hit) break;
      p.y = hit.y + 44;
      if (p.y > 690) { p.y = 270; p.x = p.x > 195 ? p.x - 100 : p.x + 100; }
    }
    p.x = Math.min(336, Math.max(54, p.x));
    out.push(p);
  }
  return out;
}

export const zoneOf = (d: Door) => (isLocal(d) ? spot(d).zone : d.place.split(',').pop()?.trim() || d.place);
