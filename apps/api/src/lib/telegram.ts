/**
 * Sign-in codes through a Telegram bot. Off until TELEGRAM_BOT_TOKEN (from @BotFather) is set.
 *
 * The member taps "share my number" in the bot; Telegram sends us their own verified contact and the bot
 * answers with a one-time code for that number, which goes through the same /auth/verify as an SMS code.
 * Nothing about the chat is stored: every code needs a fresh tap, so a number that changed hands cannot
 * keep receiving codes in the previous owner's chat.
 */
import { HTTPException } from 'hono/http-exception';
import { sha256 } from './util.js';

const token = () => (process.env.TELEGRAM_BOT_TOKEN || '').trim();
export const telegramEnabled = () => !!token();

export async function tg<T>(method: string, payload: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch(`https://api.telegram.org/bot${token()}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(6000),
  });
  const j = (await r.json().catch(() => ({}))) as { ok?: boolean; result?: T; description?: string };
  if (!j.ok) throw new Error(`Telegram ${method} failed: ${r.status} ${j.description ?? ''}`);
  return j.result as T;
}

/** Sent back by Telegram in X-Telegram-Bot-Api-Secret-Token. Derived, so there is no second secret to configure. */
export const webhookSecret = () => sha256(`tg-webhook:${token()}:${process.env.JWT_SECRET}`);

/** Public address for updates. Only production registers itself, so previews never steal the bot. */
async function webhookUrl() {
  const host = process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : undefined;
  const base = process.env.PUBLIC_API_URL?.replace(/\/+$/, '') || (host ? `https://${host}` : '');
  // `v` changes with the token or JWT_SECRET, which makes ensureBot() register the new secret.
  return base ? `${base}/v1/telegram/webhook?v=${(await sha256(await webhookSecret())).slice(0, 12)}` : null;
}

let cached: { username: string | null; until: number; token: string } | null = null;

/** Bot username, or null when the bot is off or unreachable. Registers the webhook the first time. */
export async function ensureBot(): Promise<string | null> {
  if (!telegramEnabled()) return null;
  if (cached && cached.token === token() && cached.until > Date.now()) return cached.username;
  let username: string | null = null;
  try {
    const me = await tg<{ username: string }>('getMe');
    const url = await webhookUrl();
    // a bot that cannot hear anyone is worse than no button
    if (!url && process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview') throw new Error('no public address, set PUBLIC_API_URL');
    if (url) {
      const info = await tg<{ url: string }>('getWebhookInfo');
      if (info.url !== url) {
        await tg('setWebhook', { url, secret_token: await webhookSecret(), allowed_updates: ['message'] });
      }
    }
    username = me.username;
  } catch (e) {
    console.error('Telegram bot is not available:', (e as Error).message);
  }
  // a failure is retried after a minute, so a slow Telegram does not slow down every sign-in screen
  cached = { username, until: Date.now() + (username ? 3600_000 : 60_000), token: token() };
  return username;
}

type Lang = 'uz' | 'ru' | 'en';
export type TgUpdate = {
  message?: {
    chat: { id: number; type: string };
    from?: { id: number; is_bot?: boolean; language_code?: string };
    text?: string;
    contact?: { phone_number: string; user_id?: number };
  };
};

const TEXT = {
  uz: {
    button: '📱 Raqamni ulashish',
    hello: 'Salom! Bu — <b>BirKun</b> kirish boti.\n\nPastdagi «📱 Raqamni ulashish» tugmasini bosing, men sizga ilovaga kirish kodini yuboraman.',
    code: (c: string, p: string) => `Kirish kodingiz: <code>${c}</code>\n\nKod 3 daqiqa ishlaydi. Uni BirKun ilovasida ${p} raqami bilan kiriting.\n\nKodni hech kimga aytmang.`,
    copy: 'Kodni nusxalash',
    foreign: 'Bu boshqa odamning raqami. Oʻz raqamingizni pastdagi tugma orqali ulashing.',
    country: 'Hozircha faqat Oʻzbekiston raqamlari (+998) bilan kirish mumkin.',
    limit: 'Juda koʻp kod soʻraldi. Bir soatdan keyin qayta urining.',
    fail: 'Kod yuborib boʻlmadi. Birozdan keyin tugmani yana bosing.',
  },
  ru: {
    button: '📱 Поделиться номером',
    hello: 'Привет! Это бот входа в <b>BirKun</b>.\n\nНажмите кнопку «📱 Поделиться номером» внизу, и я пришлю код для входа в приложение.',
    code: (c: string, p: string) => `Код для входа: <code>${c}</code>\n\nКод действует 3 минуты. Введите его в приложении BirKun с номером ${p}.\n\nНикому не говорите этот код.`,
    copy: 'Скопировать код',
    foreign: 'Это номер другого человека. Поделитесь своим номером через кнопку внизу.',
    country: 'Пока войти можно только с номером Узбекистана (+998).',
    limit: 'Слишком много запросов кода. Попробуйте через час.',
    fail: 'Не удалось отправить код. Нажмите кнопку ещё раз чуть позже.',
  },
  en: {
    button: '📱 Share my number',
    hello: 'Hi! This is the <b>BirKun</b> sign-in bot.\n\nTap “📱 Share my number” below and I will send you a code for the app.',
    code: (c: string, p: string) => `Your sign-in code: <code>${c}</code>\n\nIt works for 3 minutes. Enter it in the BirKun app with the number ${p}.\n\nDo not share this code with anyone.`,
    copy: 'Copy the code',
    foreign: 'This is someone else’s number. Share your own with the button below.',
    country: 'For now you can sign in only with an Uzbekistan number (+998).',
    limit: 'Too many codes requested. Try again in an hour.',
    fail: 'The code could not be sent. Tap the button again in a moment.',
  },
};

const langOf = (code?: string): Lang => (code?.startsWith('ru') ? 'ru' : code?.startsWith('en') ? 'en' : 'uz');

/**
 * Answer one update. `issue` creates the code and `send` calls the Bot API (both injected for tests).
 * Only a contact whose user_id is the sender proves that the number is theirs.
 */
export async function handleUpdate(
  u: TgUpdate,
  issue: (phone: string) => Promise<string>,
  send: (payload: Record<string, unknown>) => Promise<unknown>,
) {
  const m = u.message;
  if (!m?.from || m.from.is_bot || m.chat.type !== 'private') return;
  const t = TEXT[langOf(m.from.language_code)];
  const say = (text: string) => send({
    chat_id: m.chat.id, text, parse_mode: 'HTML',
    reply_markup: { keyboard: [[{ text: t.button, request_contact: true }]], resize_keyboard: true, is_persistent: true },
  });

  if (!m.contact) return say(t.hello);
  if (m.contact.user_id !== m.from.id) return say(t.foreign);
  // Strict on purpose: normalizePhone() would turn a 9-digit foreign number into a +998 one.
  const digits = m.contact.phone_number.replace(/\D/g, '');
  if (!/^998\d{9}$/.test(digits)) return say(t.country);

  let code: string;
  try {
    code = await issue('+' + digits);
  } catch (e) {
    const limited = e instanceof HTTPException && e.status === 429;
    if (!limited) console.error(e);
    return say(limited ? t.limit : t.fail);
  }
  const pretty = `+998 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10)}`;
  return send({
    chat_id: m.chat.id, text: t.code(code, pretty), parse_mode: 'HTML',
    reply_markup: { inline_keyboard: [[{ text: t.copy, copy_text: { text: code } }]] },
  });
}
