/** 1234567 -> "1 234 567" */
export const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
/** 9800000 -> "9,8 mln soʻm" */
export const mln = (n: number) => (n / 1e6).toFixed(1).replace('.', ',') + ' mln soʻm';
export const som = (n: number) => fmt(n) + ' soʻm';
/** seconds -> "06:42:18" */
export const clock = (t: number) => {
  const p = (n: number) => String(n).padStart(2, '0');
  t = Math.max(0, Math.floor(t));
  return `${p(Math.floor(t / 3600))}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`;
};
export const hm = (d: Date | string = new Date()) => {
  const x = typeof d === 'string' ? new Date(d) : d;
  return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0');
};
export const initials = (name: string) =>
  name.trim().split(/\s+/).map((w) => w[0] || '').join('').slice(0, 2).toUpperCase() || 'B';
/** "Rustam Aliyev" -> "R. Aliyev" style is already in door.masterShort; this capitalises "AVIATSIYA" -> "Aviatsiya" */
export const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

const WD = ['YAKSHANBA', 'DUSHANBA', 'SESHANBA', 'CHORSHANBA', 'PAYSHANBA', 'JUMA', 'SHANBA'];
const MF = ['YANVAR', 'FEVRAL', 'MART', 'APREL', 'MAY', 'IYUN', 'IYUL', 'AVGUST', 'SENTABR', 'OKTABR', 'NOYABR', 'DEKABR'];
/** "PAYSHANBA · 12-NOYABR" */
export const todayKicker = (d = new Date()) => `${WD[d.getDay()]} · ${d.getDate()}-${MF[d.getMonth()]}`;
export const greeting = (d = new Date()) => {
  const h = d.getHours();
  return h < 5 ? 'Xayrli tun' : h < 12 ? 'Xayrli tong' : h < 18 ? 'Xayrli kun' : 'Xayrli kech';
};
