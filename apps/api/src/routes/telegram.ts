import { Hono } from 'hono';
import { issueCode } from '../lib/otp.js';
import { handleUpdate, telegramEnabled, tg, webhookSecret, type TgUpdate } from '../lib/telegram.js';
import { bad } from '../lib/util.js';

/** Twice the SMS limit: anyone can request SMS codes for a number, and that must not lock its owner out here. */
const PER_HOUR = 12;

export const telegram = new Hono();

telegram.post('/webhook', async (c) => {
  if (!telegramEnabled()) bad('Topilmadi', 404);
  if (c.req.header('x-telegram-bot-api-secret-token') !== await webhookSecret()) bad('Ruxsat yoʻq', 401);
  const update = (await c.req.json().catch(() => null)) as TgUpdate | null;
  // Always 200: Telegram repeats failed updates, which would send the same answer again and again.
  try {
    if (update) await handleUpdate(update, (phone) => issueCode(phone, PER_HOUR), (p) => tg('sendMessage', p));
  } catch (e) {
    console.error('Telegram update failed:', (e as Error).message);
  }
  return c.json({ ok: true });
});
