/**
 * Seeds the doors (from the BirKun design prototype) and default promo codes.
 * Dates are generated relative to today so the catalogue is always upcoming.
 * Safe to re-run: doors and promos are upserted.
 */
import 'dotenv/config';
import { db, schema } from './client.js';
import type { DoorDate } from './schema.js';

const WD = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
const WS = ['Ya', 'Du', 'Se', 'Cho', 'Pa', 'Ju', 'Sha'];
const MS = ['YAN', 'FEV', 'MAR', 'APR', 'MAY', 'IYN', 'IYL', 'AVG', 'SEN', 'OKT', 'NOY', 'DEK'];
const MF = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

const day = (offset: number) => { const d = new Date(); d.setUTCHours(12, 0, 0, 0); d.setUTCDate(d.getUTCDate() + offset); return d; };
const dd = (d: Date): DoorDate => ({
  d: String(d.getUTCDate()).padStart(2, '0'), m: MS[d.getUTCMonth()], w: WD[d.getUTCDay()], ws: WS[d.getUTCDay()],
  iso: d.toISOString().slice(0, 10),
});
const label = (d: Date) => `${WS[d.getUTCDay()]}, ${d.getUTCDate()}-${MS[d.getUTCMonth()].toLowerCase()}`;
const full = (d: Date) => `${WS[d.getUTCDay()]}, ${d.getUTCDate()}-${MF[d.getUTCMonth()]}`;
const plan = (p: [string, string][]) => p.map(([t, n]) => ({ t, n }));

const P = [
  { k: 'avi', r: 'I', prof: 'AVIATSIYA', city: 'TOSHKENT', title: 'Kapitan kreslosi yonida', master: 'Kapitan Rustam Aliyev', short: 'Kapitan R. Aliyev', mSub: '18 400 soat parvoz · 31 yil', apps: 412, price: 9800000, code: 'AVI', codeSub: 'aviatsiya', icon: 'plane', ph: 'Kabina, tong yorugʻi', place: 'Uchuv akademiyasi, Sergeli', time: '06:30', end: '15:00', dress: 'Qulay, yopiq poyabzal', tags: ['Osmon'], q: '“Qachon oxirgi marta qoʻrquvni yengib, qaror qabul qildingiz?”', sign: 'R. Aliyev', signSub: 'KAPITAN · A320 · 18 400 SOAT', off: [9, 16, 23], plan: plan([['06:30', 'Meteobrifing va parvoz rejasi'], ['07:30', 'Kabinaga kirish, tekshiruv roʻyxati'], ['09:00', 'Toshkent — Samarqand: toʻliq parvoz'], ['14:00', 'Debrifing, kapitan imzosi']]) },
  { k: 'osh', r: 'II', prof: 'HAUTE CUISINE', city: 'TOSHKENT', title: 'Yopiq oshxona: oʻn bir taomli kecha', master: 'Shef Nodira Yusupova', short: 'Shef N. Yusupova', mSub: '«Ipak» bosh oshpazi · 19 yil', apps: 338, price: 7400000, code: 'OSH', codeSub: 'oshxona', icon: 'chef-hat', ph: 'Shef qoʻllari', place: 'Restoran «Ipak», Yunusobod', time: '15:00', end: '00:00', dress: 'Kitel beriladi', tags: ['Oshxona'], q: '“Qaysi taom sizga uyni eslatadi va nega?”', sign: 'N. Yusupova', signSub: 'SHEF · RESTORAN IPAK', off: [8, 15, 22], plan: plan([['15:00', 'Bozor: masalliq tanlash'], ['16:30', 'Mise en place, pichoq ishi'], ['19:00', 'Servis: oʻn bir taom'], ['23:30', 'Shef bilan oxirgi taom']]) },
  { k: 'ork', r: 'III', prof: 'DIRIJYORLIK', city: 'TOSHKENT', title: 'Orkestr oldida: bitta asar', master: 'Maestro Kamola Ergasheva', short: 'Maestro K. Ergasheva', mSub: 'Davlat orkestri · 24 yil', apps: 291, price: 8200000, code: 'ORK', codeSub: 'orkestr', icon: 'music', ph: 'Dirijyor, sahna nuri', place: 'Konservatoriya, katta zal', time: '10:00', end: '21:00', dress: 'Qora, rasmiy', tags: ['Sahna'], q: '“Qaysi musiqa sizni toʻxtatib qoʻygan?”', sign: 'K. Ergasheva', signSub: 'MAESTRO · DAVLAT ORKESTRI', off: [10, 17, 24], plan: plan([['10:00', 'Partitura bilan ishlash'], ['12:00', 'Orkestr bilan repetitsiya'], ['16:00', 'Sahna, nur, tayoq'], ['19:00', 'Konsert: bitta asar']]) },
  { k: 'atr', r: 'IV', prof: 'PARFYUMERIYA', city: 'TOSHKENT', title: '120 notadan bitta formula', master: 'Parfyumer Leyla Hamidova', short: 'Parfyumer L. Hamidova', mSub: 'Maison Ipak asoschisi · 16 yil', apps: 256, price: 6900000, code: 'ATR', codeSub: 'atir', icon: 'flask-conical', ph: 'Atir shishalari', place: 'Maison Ipak, Mirobod', time: '09:00', end: '18:00', dress: 'Hidsiz kiyim, atirsiz', tags: [], q: '“Bolaligingiz qanday hid edi?”', sign: 'L. Hamidova', signSub: 'PARFYUMER · MAISON IPAK', off: [9, 16, 19], plan: plan([['09:00', 'Hid xotirasi: 40 nota'], ['11:30', 'Formula: yurak va baza'], ['14:00', 'Aralashma va kutish'], ['17:00', 'Oʻz atiringiz — 30 ml']]) },
  { k: 'loy', r: 'V', prof: 'KULOLCHILIK', city: 'RISHTON', title: 'Yettinchi avlod ustasining charxida', master: 'Usta Alisher Nazirov', short: 'Usta A. Nazirov', mSub: '7-avlod kulol · 40 yil', apps: 204, price: 5600000, code: 'LOY', codeSub: 'kulolchilik', icon: 'hand', ph: 'Loy va charx', place: 'Nazirovlar ustaxonasi, Rishton', time: '07:00', end: '18:00', dress: 'Ish kiyimi beriladi', tags: [], q: '“Qoʻlingiz bilan yasagan eng birinchi narsa nima edi?”', sign: 'A. Nazirov', signSub: 'USTA · RISHTON, 7-AVLOD', off: [11, 18, 25], plan: plan([['07:00', 'Loy tayyorlash, pishitish'], ['09:00', 'Charxda birinchi kosa'], ['13:00', 'Ishqor sir va naqsh'], ['17:00', 'Xumdonga joylash']]) },
];

const J = [
  { k: 'non', r: '1', prof: 'NONVOYXONA', area: 'SAMARQAND DARVOZA', title: 'Tandirda tonggi non', master: 'Usta Bahodir Karimov', mName: 'Bahodir Karimov', mSub: '«Non uyi» · 22 yil tandir boshida', pay: 280000, free: 4, total: 6, hours: 8, off: 3, start: '05:00', endT: '13:00', place: '«Non uyi», Samarqand darvoza', dress: 'Fartuk beriladi', code: 'NON', codeSub: 'nonvoyxona', icon: 'wheat', ph: 'Tandir, tonggi non', tags: ['Oshxona'], quote: '“Qoʻlingiz yengil ekan. Yana keling.”', sign: 'B. KARIMOV', endAt: '13:12', plan: plan([['05:00', 'Xamir qorish, zuvala yasash'], ['06:30', 'Tandirga yopish — birinchi non'], ['09:00', 'Peshtaxtada savdo'], ['12:30', 'Hisob va ish haqi']]) },
  { k: 'kofe', r: '2', prof: 'KOFEXONA', area: 'CHILONZOR', title: 'Barista: ertalabki smena', master: 'Barista Madina Rahimova', mName: 'Madina Rahimova', mSub: '«Qahva uyi» · 9 yil', pay: 220000, free: 3, total: 5, hours: 7, off: 4, start: '07:00', endT: '14:00', place: '«Qahva uyi», Chilonzor', dress: 'Fartuk beriladi', code: 'KOFE', codeSub: 'kofexona', icon: 'coffee', ph: 'Barista', tags: ['Oshxona'], quote: '“Birinchi kuni shunday sut koʻpirtirish — kam uchraydi.”', sign: 'M. RAHIMOVA', endAt: '14:05', plan: plan([['07:00', 'Mashinani sozlash, don tortish'], ['08:00', 'Tonggi navbat: espresso'], ['11:00', 'Latte-art mashqi'], ['13:30', 'Hisob va ish haqi']]) },
  { k: 'aero', r: '3', prof: 'AEROPORT', area: '2-TERMINAL', title: 'Aeroport: yer xizmati smenasi', master: 'Smena boshligʻi Olga Kim', mName: 'Olga Kim', mSub: 'Yer xizmati · 14 yil', pay: 350000, free: 4, total: 10, hours: 9, off: 6, start: '06:00', endT: '15:00', place: 'Toshkent aeroporti, 2-terminal', dress: 'Forma beriladi', code: 'AERO', codeSub: 'aeroport', icon: 'plane-takeoff', ph: 'Aeroport perroni', tags: ['Osmon'], quote: '“Perronda tinch ishladingiz. Jamoaga mos ekansiz.”', sign: 'O. KIM', endAt: '15:10', plan: plan([['06:00', 'Xavfsizlik brifingi'], ['07:00', 'Perronda yuk va bagaj'], ['11:00', 'Samolyotni kutib olish'], ['14:30', 'Hisob va ish haqi']]) },
  { k: 'bort', r: '4', prof: 'BORT OSHXONASI', area: 'AEROPORT', title: 'Bort oshxonasi: tonggi tayyorlov', master: 'Oshpaz Dilshod Usmonov', mName: 'Dilshod Usmonov', mSub: 'Bort taomlari · 12 yil', pay: 260000, free: 8, total: 12, hours: 8, off: 14, start: '04:00', endT: '12:00', place: 'Bort oshxonasi, aeroport', dress: 'Forma beriladi', code: 'BORT', codeSub: 'bort oshxonasi', icon: 'utensils', ph: 'Bort oshxonasi', tags: ['Osmon', 'Oshxona'], quote: '“Tez va toza. Yana chaqiramiz.”', sign: 'D. USMONOV', endAt: '12:20', plan: plan([['04:00', 'Gigiyena va forma'], ['04:30', '400 porsiya tayyorlov'], ['08:00', 'Qadoqlash, tamgʻa'], ['11:30', 'Hisob va ish haqi']]) },
];

async function main() {
  const d = db();
  const deadline = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  const premium = P.map((p, i) => {
    const ds = p.off.map(day);
    return {
      id: p.k, type: 'premium' as const, roman: p.r, prof: p.prof, city: p.city, title: p.title, master: p.master,
      masterShort: p.short, masterSub: p.mSub, sign: p.sign, signSub: p.signSub, quote: p.q, amount: p.price, apps: p.apps,
      dateLabel: label(ds[0]), dateFull: full(ds[0]), startTime: p.time, endTime: p.end, place: p.place, dress: p.dress,
      code: p.code, codeSub: p.codeSub, icon: p.icon, photoLabel: p.ph, tags: p.tags, plan: p.plan, dates: ds.map(dd),
      deadline, sort: i, active: true,
    };
  });
  const jobs = J.map((j, i) => {
    const dt = day(j.off);
    const ws = WS[dt.getUTCDay()].toUpperCase();
    return {
      id: j.k, type: 'job' as const, roman: j.r, prof: j.prof, city: j.area, title: j.title, master: j.master,
      masterShort: j.mName, masterSub: j.mSub, sign: j.sign, signSub: '', quote: j.quote, amount: j.pay,
      free: j.free, total: j.total, hours: j.hours, dateLabel: label(dt), dateFull: full(dt), startTime: j.start, endTime: j.endT,
      place: j.place, dress: j.dress, code: j.code, codeSub: j.codeSub, icon: j.icon, photoLabel: j.ph, tags: j.tags, plan: j.plan,
      dates: [dd(dt)],
      endStamp: `${ws}, ${dt.getUTCDate()}-${MS[dt.getUTCMonth()]} · ${j.endAt}`,
      endRoman: `${String(dt.getUTCDate()).padStart(2, '0')}.${ROM[dt.getUTCMonth()]}.${String(dt.getUTCFullYear()).slice(2)}`,
      sort: 100 + i, active: true,
    };
  });
  for (const row of [...premium, ...jobs]) {
    const { id, ...rest } = row;
    await d.insert(schema.doors).values(row).onConflictDoUpdate({ target: schema.doors.id, set: rest });
  }
  for (const p of [
    { code: 'YANGI-AZO', type: 'chegirma' as const, value: 5, active: true },
    { code: 'BIRKUN-OSMON', type: 'taklif' as const, value: 0, active: true },
  ]) {
    await d.insert(schema.promos).values(p).onConflictDoNothing();
  }
  console.log(`Seeded ${premium.length} premium + ${jobs.length} job doors, 2 promos.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
