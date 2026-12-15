import type { Pack } from './index';

/** Splash, language, onboarding, registration, SMS code, anketa. */
const pack: Pack = {
  ru: {
    // splash
    'Bir kun — boshqa hayot.': 'Один день — другая жизнь.',
    'YOPIQ KLUB · TOSHKENT · MMXXVI': 'ЗАКРЫТЫЙ КЛУБ · ТАШКЕНТ · MMXXVI',
    // language
    'TIL · ЯЗЫК · LANGUAGE': 'TIL · ЯЗЫК · LANGUAGE',
    'Qaysi eshikdan\nkirasiz?': 'В какую дверь\nвойдёте?',
    // onboarding
    'Oʻtkazib yuborish': 'Пропустить',
    'I · ESHIK': 'I · ДВЕРЬ',
    'Ikki xil eshik: ishlab koʻring yoki ustadan oʻrganing.': 'Два вида дверей: поработайте сами или поучитесь у мастера.',
    'Ish kuni — oddiy kasbda bir kun ishlaysiz, kechqurun pulingiz kartangizda. Premium — noyob kasb, usta yonida bir kun, buning uchun siz toʻlaysiz.':
      'Рабочий день — вы один день работаете по обычной профессии, а вечером деньги уже на вашей карте. Премиум — редкая профессия, один день рядом с мастером, и за это платите вы.',
    'II · XAT': 'II · ПИСЬМО',
    'Premium eshikda — xat. Usta oʻzi tanlaydi.': 'За премиум-дверью — письмо. Мастер выбирает сам.',
    'Ustaga nega aynan siz ekaningizni yozasiz. Xat muhrlanadi, ismingiz usta tanlamaguncha yashirin qoladi.':
      'Вы пишете мастеру, почему именно вы. Письмо запечатывается, а ваше имя остаётся скрытым, пока мастер не сделает выбор.',
    'III · CHIPTA': 'III · БИЛЕТ',
    'Javob konvertda keladi. Yashil muhr — chiptangiz.': 'Ответ приходит в конверте. Зелёная печать — ваш билет.',
    'Premiumda qabul qilinsangiz yoki ish kuniga yozilsangiz — chipta olasiz: vaqt, joy va usta.':
      'Если вас приняли в премиум или вы записались на рабочий день — вы получаете билет: время, место и мастер.',
    'KEYINGI': 'ДАЛЕЕ',
    'BOSHLASH': 'НАЧАТЬ',
    'Kapitan R. Aliyev ga': 'Капитану Р. Алиеву',
    'BIRKUN · BIR KUNLIK CHIPTA': 'BIRKUN · БИЛЕТ НА ОДИН ДЕНЬ',
    'SIZ': 'ВЫ',
    'SHA, 21-NOY · 06:30': 'СБ, 21 НОЯ · 06:30',
    // registration
    'Eshik hamma uchun ochiq': 'Дверь открыта для всех',
    'Xatingizni oling': 'Получите своё письмо',
    'ISMINGIZ': 'ВАШЕ ИМЯ',
    'TELEFON RAQAM': 'НОМЕР ТЕЛЕФОНА',
    'TAKLIF KODI': 'КОД ПРИГЛАШЕНИЯ',
    'Taklif shart emas — har kim roʻyxatdan oʻta oladi.': 'Приглашение не обязательно — зарегистрироваться может каждый.',
    'ROʻYXATDAN OʻTISH': 'ЗАРЕГИСТРИРОВАТЬСЯ',
    'Taklif kodingiz bormi?': 'Есть код приглашения?',
    'Kiritish': 'Ввести',
    'Bekor qilish': 'Отмена',
    'Ismingizni yozing': 'Введите ваше имя',
    'Telefon raqam 9 ta raqamdan iborat boʻlsin': 'Номер телефона должен состоять из 9 цифр',
    'Test kodi: {c}': 'Тестовый код: {c}',
    // sms
    'Toʻrt raqam': 'Четыре цифры',
    '{p} raqamiga yubordik': 'Мы отправили код на номер {p}',
    'Kodni kiriting': 'Введите код',
    'Kodni qayta yuborish': 'Отправить код ещё раз',
    'Kod qayta yuborildi': 'Код отправлен повторно',
    // anketa
    'Oʻzingiz haqingizda': 'О себе',
    'MAXFIY': 'СЕКРЕТНО',
    'AʼZOLIK ANKETASI № {n}': 'АНКЕТА ЧЛЕНА КЛУБА № {n}',
    'ISM, FAMILIYA': 'ИМЯ, ФАМИЛИЯ',
    'Bekzod Aliqulov': 'Бекзод Аликулов',
    'KASBINGIZ (MAXFIY)': 'ВАША ПРОФЕССИЯ (СЕКРЕТНО)',
    'Prokuratura, katta maslahatchi': 'Прокуратура, старший советник',
    'SHAHAR': 'ГОРОД',
    'Toshkent': 'Ташкент',
    'QAYSI HAYOTNI ORZU QILASIZ?': 'О КАКОЙ ЖИЗНИ ВЫ МЕЧТАЕТЕ?',
    'Osmon. Bolaligimdan beri.': 'Небо. С самого детства.',
    'Lavozimingiz faqat klub kotibiyatiga koʻrinadi. Ustalar uni koʻrmaydi.':
      'Вашу должность видит только секретариат клуба. Мастера её не видят.',
  },
  en: {
    // splash
    'Bir kun — boshqa hayot.': 'One day — another life.',
    'YOPIQ KLUB · TOSHKENT · MMXXVI': 'PRIVATE CLUB · TASHKENT · MMXXVI',
    // language
    'TIL · ЯЗЫК · LANGUAGE': 'TIL · ЯЗЫК · LANGUAGE',
    'Qaysi eshikdan\nkirasiz?': 'Which door\nwill you enter?',
    // onboarding
    'Oʻtkazib yuborish': 'Skip',
    'I · ESHIK': 'I · THE DOOR',
    'Ikki xil eshik: ishlab koʻring yoki ustadan oʻrganing.': 'Two kinds of doors: try the work yourself or learn from a master.',
    'Ish kuni — oddiy kasbda bir kun ishlaysiz, kechqurun pulingiz kartangizda. Premium — noyob kasb, usta yonida bir kun, buning uchun siz toʻlaysiz.':
      'Job day — you work one day in an ordinary trade and by evening the money is on your card. Premium — a rare profession, one day beside a master, and you pay for it.',
    'II · XAT': 'II · THE LETTER',
    'Premium eshikda — xat. Usta oʻzi tanlaydi.': 'Behind a Premium door — a letter. The master chooses.',
    'Ustaga nega aynan siz ekaningizni yozasiz. Xat muhrlanadi, ismingiz usta tanlamaguncha yashirin qoladi.':
      'You write to the master about why it should be you. The letter is sealed, and your name stays hidden until the master decides.',
    'III · CHIPTA': 'III · THE TICKET',
    'Javob konvertda keladi. Yashil muhr — chiptangiz.': 'The answer comes in an envelope. A green seal is your ticket.',
    'Premiumda qabul qilinsangiz yoki ish kuniga yozilsangiz — chipta olasiz: vaqt, joy va usta.':
      'Accepted for Premium or signed up for a job day — you get a ticket: time, place and master.',
    'KEYINGI': 'NEXT',
    'BOSHLASH': 'BEGIN',
    'Kapitan R. Aliyev ga': 'To Captain R. Aliyev',
    'BIRKUN · BIR KUNLIK CHIPTA': 'BIRKUN · ONE-DAY TICKET',
    'SIZ': 'YOU',
    'SHA, 21-NOY · 06:30': 'SAT, 21 NOV · 06:30',
    // registration
    'Eshik hamma uchun ochiq': 'The door is open to everyone',
    'Xatingizni oling': 'Receive your letter',
    'ISMINGIZ': 'YOUR NAME',
    'TELEFON RAQAM': 'PHONE NUMBER',
    'TAKLIF KODI': 'INVITE CODE',
    'Taklif shart emas — har kim roʻyxatdan oʻta oladi.': 'No invitation needed — anyone can sign up.',
    'ROʻYXATDAN OʻTISH': 'SIGN UP',
    'Taklif kodingiz bormi?': 'Have an invite code?',
    'Kiritish': 'Enter it',
    'Bekor qilish': 'Cancel',
    'Ismingizni yozing': 'Please enter your name',
    'Telefon raqam 9 ta raqamdan iborat boʻlsin': 'The phone number must have 9 digits',
    'Test kodi: {c}': 'Test code: {c}',
    // sms
    'Toʻrt raqam': 'Four digits',
    '{p} raqamiga yubordik': 'We sent it to {p}',
    'Kodni kiriting': 'Enter the code',
    'Kodni qayta yuborish': 'Resend the code',
    'Kod qayta yuborildi': 'Code sent again',
    // anketa
    'Oʻzingiz haqingizda': 'About yourself',
    'MAXFIY': 'CONFIDENTIAL',
    'AʼZOLIK ANKETASI № {n}': 'MEMBERSHIP FORM № {n}',
    'ISM, FAMILIYA': 'NAME, SURNAME',
    'Bekzod Aliqulov': 'Bekzod Aliqulov',
    'KASBINGIZ (MAXFIY)': 'YOUR PROFESSION (CONFIDENTIAL)',
    'Prokuratura, katta maslahatchi': 'Prosecutor’s office, senior counsel',
    'SHAHAR': 'CITY',
    'Toshkent': 'Tashkent',
    'QAYSI HAYOTNI ORZU QILASIZ?': 'WHAT LIFE DO YOU DREAM OF?',
    'Osmon. Bolaligimdan beri.': 'The sky. Ever since I was a child.',
    'Lavozimingiz faqat klub kotibiyatiga koʻrinadi. Ustalar uni koʻrmaydi.':
      'Only the club secretariat sees your position. Masters do not.',
  },
};
export default pack;
