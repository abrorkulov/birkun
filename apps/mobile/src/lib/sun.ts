/** Sunrise and sunset in Tashkent (41.31° N, 69.28° E, UTC+5), good to a couple of minutes. */
const LAT = (41.31 * Math.PI) / 180;
const LON = 69.28;

const dayOfYear = (d: Date) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);

/** Hours of the local clock, e.g. { rise: 7.78, set: 17.0 }. */
export function sunTimes(date = new Date()) {
  const n = dayOfYear(date);
  const tilt = (-23.44 * Math.PI / 180) * Math.cos((2 * Math.PI * (n + 10)) / 365);
  const b = (2 * Math.PI * (n - 81)) / 364;
  const drift = (9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)) / 60;
  const noon = 12 + (75 - LON) / 15 - drift;
  const half = (Math.acos((Math.sin((-0.833 * Math.PI) / 180) - Math.sin(LAT) * Math.sin(tilt)) / (Math.cos(LAT) * Math.cos(tilt))) * 180) / Math.PI / 15;
  return { rise: noon - half, set: noon + half };
}

/** 7.78 → "07:47" */
export const clock = (h: number) => {
  const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** Colour of the sky at an hour, and whether text on it must be light. */
export function skyAt(h: number, s = sunTimes()) {
  const x = ((h % 24) + 24) % 24;
  if (x < s.rise - 0.8 || x > s.set + 0.6) return { bg: '#2B1A12', light: true };
  if (x < s.rise + 1.2) return { bg: '#F0C896', light: false };
  if (x < s.set - 1.2) return { bg: '#EBDABF', light: false };
  return { bg: '#A4522C', light: true };
}
