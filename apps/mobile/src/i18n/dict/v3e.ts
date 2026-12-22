import type { Pack } from './index';

/** Redesign v3 — discovery: home, catalog, search, filters, map, calendar, saved, stories. [uz, ru, en] */
const rows: [string, string, string][] = [
  // home
  ['Bugun *kim* boʻlasiz?', 'Кем вы *станете* сегодня?', 'Who will you *be* today?'],
  ['Salom, {n}', 'Привет, {n}', 'Hi, {n}'],
  ['Salom!', 'Привет!', 'Hi!'],
  ['Premium · siz toʻlaysiz', 'Премиум · платите вы', 'Premium · you pay'],
  ['Ish kuni · sizga toʻlanadi', 'Рабочий день · платят вам', 'Work day · you get paid'],
  ['Hozircha eshik yoʻq', 'Пока дверей нет', 'No doors yet'],
  ['Yangi eshiklar har hafta ochiladi', 'Новые двери открываются каждую неделю', 'New doors open every week'],
  ['Oldingi', 'Предыдущая', 'Previous'],
  ['{a} / {b}', '{a} / {b}', '{a} / {b}'],
  ['{m} javob yubordi', '{m} прислал ответ', '{m} sent a reply'],
  ['Ochish uchun bosing — kartani aylantiring', 'Нажмите, чтобы открыть — переверните карточку', 'Tap to open — flip the card'],
  ['Chiptangiz tayyor', 'Ваш билет готов', 'Your ticket is ready'],
  ['Xaritada', 'На карте', 'On the map'],
  ['Toshkentdagi eshiklar', 'Двери в Ташкенте', 'Doors in Tashkent'],
  ['Taqvim', 'Календарь', 'Calendar'],
  ['Kunlar boʻyicha', 'По дням', 'Day by day'],
  ['Hikoya', 'История', 'Story'],

  // catalog
  ['eting', 'дверей', 'doors'],
  ['Kasb, usta yoki shahar', 'Профессия или мастер', 'Job, master, city'],
  ['Ish kunlari', 'Работа', 'Work days'],
  ['Kim boʻlib koʻrmoqchisiz?', 'Кем хотите побыть?', 'Who would you like to be?'],
  ['Roʻyxat', 'Список', 'List'],
  ['Bu yerda hozircha boʻsh', 'Здесь пока пусто', 'Nothing here yet'],
  ['Boshqa yoʻnalishni tanlang yoki qidiruvdan foydalaning', 'Выберите другое направление или воспользуйтесь поиском', 'Pick another kind or use search'],
  ['HAFTA ESHIGI · {n} XAT', 'ДВЕРЬ НЕДЕЛИ · {n} ПИСЕМ', 'DOOR OF THE WEEK · {n} LETTERS'],

  // results
  ['Natijalar', 'Результаты', 'Results'],
  ['Barcha eshiklar', 'Все двери', 'All doors'],
  ['{f} filtrini olib tashlash', 'Убрать фильтр «{f}»', 'Remove the {f} filter'],
  ['Hech narsa topilmadi', 'Ничего не найдено', 'Nothing found'],
  ['Filtrlar juda tor boʻlishi mumkin', 'Возможно, фильтры слишком узкие', 'The filters may be too narrow'],
  ['Boshqa soʻz bilan urinib koʻring', 'Попробуйте другое слово', 'Try another word'],
  ['Filtrlarni tozalash', 'Сбросить фильтры', 'Clear filters'],
  ['TEZ TANLOV', 'БЫСТРЫЙ ВЫБОР', 'QUICK PICKS'],
  ['usta yonida bir kun', 'день рядом с мастером', 'a day beside a master'],
  ['Toshkentda', 'В Ташкенте', 'In Tashkent'],
  ['yaqin atrofda', 'рядом с вами', 'close by'],
  ['smena uchun maosh', 'оплата за смену', 'paid per shift'],
  ['Tasodifiy eshik', 'Случайная дверь', 'Random door'],
  ['taqdirga ishonaman', 'доверюсь судьбе', 'leave it to fate'],

  // filters
  ['Saralash', 'Сортировка', 'Sort & filter'],
  ['TUR', 'ТИП', 'KIND'],
  ['Siz toʻlaysiz — usta yonida bir kun', 'Платите вы — день рядом с мастером', 'You pay — a day beside a master'],
  ['Sizga toʻlanadi — bir smena ish', 'Платят вам — одна рабочая смена', 'You get paid — one work shift'],
  ['Premium va ish kunlari birga', 'Премиум и рабочие дни вместе', 'Premium and work days together'],
  ['NARX · PREMIUM', 'ЦЕНА · ПРЕМИУМ', 'PRICE · PREMIUM'],
  ['istalgan', 'любая', 'any'],
  ['ish kunlariga taalluqli emas', 'не относится к рабочим дням', 'does not apply to work days'],
  ['{a} mln dan', 'от {a} млн', 'from {a} mln'],
  ['{a} – {b} mln', '{a} – {b} млн', '{a} – {b} mln'],
  ['{n} mln', '{n} млн', '{n} mln'],
  ['+{n} ming', '+{n} тыс.', '+{n}k'],
  ['+{n} mln', '+{n} млн', '+{n} mln'],
  ['5 mln gacha', 'до 5 млн', 'up to 5 mln'],
  ['5–8 mln', '5–8 млн', '5–8 mln'],
  ['8 mln dan', 'от 8 млн', '8 mln and up'],
  ['Eng past narx', 'Минимальная цена', 'Lowest price'],
  ['Eng yuqori narx', 'Максимальная цена', 'Highest price'],
  ['TARTIB', 'ПОРЯДОК', 'ORDER'],
  ['Eng yaqin sana', 'Ближайшая дата', 'Soonest date'],
  ['{n} ta eshikni koʻrsatish', 'Показать двери: {n}', 'Show {n} doors'],

  // saved
  ['Saqlangan', 'Сохранённые', 'Saved'],
  ['eshiklar', 'двери', 'doors'],
  ['{n} ta kuzatuv', 'Отслеживаю: {n}', '{n} watched'],
  ['Keyinroq qaytmoqchi boʻlgan {n} ta eshik', 'Дверей, к которым хотите вернуться: {n}', '{n} doors to come back to'],
  ['Yoqqan eshikdagi yurakchani bosing — u shu yerda kutadi', 'Нажмите сердечко на понравившейся двери — она будет ждать здесь', 'Tap the heart on a door you like — it will wait here'],
  ['Eshik sahifasidagi yurakchani bosing — u shu yerda kutib turadi.', 'Нажмите сердечко на странице двери — она будет ждать здесь.', 'Tap the heart on a door page — it will wait for you here.'],
  ['Kashf etish', 'Открыть каталог', 'Explore'],
  ['Narxi tushsa koʻrsatamiz', 'Покажем, если цена снизится', 'We will show you if the price drops'],
  ['Oʻrin boʻshasa koʻrsatamiz', 'Покажем, если освободится место', 'We will show you if a place frees up'],
  ['Narxi tushdi: {a} → {b}', 'Цена снизилась: {a} → {b}', 'Price dropped: {a} → {b}'],
  ['Oʻrin boʻshadi: {n} ta', 'Освободились места: {n}', 'Places freed up: {n}'],
  ['Kuzatuv shu telefonda ishlaydi: ilovani ochganingizda narx va oʻrinlarni yoqilgan paytdagisi bilan solishtiramiz.', 'Отслеживание работает на этом телефоне: когда вы открываете приложение, мы сравниваем цену и места с тем, что было при включении.', 'Watching works on this phone: when you open the app, we compare the price and places with what they were when you switched it on.'],

  // map
  ['{n} eshik · {m} tasi shu hafta', '{n} дверей · {m} на этой неделе', '{n} doors · {m} this week'],
  ['Boshqa shaharlar', 'Другие города', 'Other cities'],
  ['Bu filtrda eshik yoʻq', 'По этому фильтру дверей нет', 'No doors for this filter'],
  ['Filtrlarni kengaytirib koʻring', 'Попробуйте расширить фильтры', 'Try widening the filters'],

  // calendar
  ['TAQVIM', 'КАЛЕНДАРЬ', 'CALENDAR'],
  ['Oldingi oy', 'Предыдущий месяц', 'Previous month'],
  ['Keyingi oy', 'Следующий месяц', 'Next month'],
  ['Sizning kuningiz', 'Ваш день', 'Your day'],
  ['Bu sizning kuningiz', 'Это ваш день', 'This is your day'],
  ['Bu kunda ochiq eshik yoʻq', 'В этот день открытых дверей нет', 'No open doors on this day'],
  ['Eng yaqini: {d}', 'Ближайший: {d}', 'Nearest: {d}'],

  // story
  ['KIRISH {t}', 'ВХОД {t}', 'IN AT {t}'],
  ['Davom ettirish', 'Продолжить', 'Resume'],
  ['Toʻxtatish', 'Пауза', 'Pause'],
  ['Nusxa olindi', 'Скопировано', 'Copied'],
  ['Shu eshik yana ochiq', 'Эта дверь снова открыта', 'This door is open again'],
  ['SHU ESHIK YANA OCHIQ', 'ЭТА ДВЕРЬ СНОВА ОТКРЫТА', 'THIS DOOR IS OPEN AGAIN'],
];

const pack: Pack = {
  ru: Object.fromEntries(rows.map(([uz, ru]) => [uz, ru])),
  en: Object.fromEntries(rows.map(([uz, , en]) => [uz, en])),
};
export default pack;
