import { Hono } from 'hono';
import { z } from 'zod';
import { and, eq, gt, isNull, desc, lt, sql } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { issueToken } from '../lib/auth.js';
import { OTP_ATTEMPTS, OTP_TTL, hashCode, issueCode } from '../lib/otp.js';
import { sendSms, smsEnabled } from '../lib/sms.js';
import { ensureBot } from '../lib/telegram.js';
import { bad, normalizePhone } from '../lib/util.js';
import { body } from '../lib/validate.js';
import { publicUser } from './me.js';

// Without an SMS provider the code is returned by a local server, so the app can be tested.
// Never expose OTPs from a deployed environment, even when SMS credentials are missing.
const localDev = () => process.env.NODE_ENV === 'development' && process.env.VERCEL !== '1' && !smsEnabled();

export const auth = new Hono();

/** Which ways to receive a code work right now; the app shows only these. */
auth.get('/methods', async (c) => c.json({ sms: smsEnabled() || localDev(), telegram: await ensureBot() }));

auth.post('/otp', async (c) => {
  const { phone: raw } = await body(c, z.object({ phone: z.string() }));
  const phone = normalizePhone(raw);
  if (process.env.NODE_ENV === 'production' && !smsEnabled()) bad('SMS xizmati hozircha sozlanmagan', 503);
  const code = await issueCode(phone, 6);
  await sendSms(phone, `BirKun: tasdiqlash kodi ${code}. Hech kimga aytmang.`);
  return c.json({ ok: true, ttl: OTP_TTL, ...(localDev() ? { devCode: code } : {}) });
});

auth.post('/verify', async (c) => {
  const b = await body(c, z.object({
    phone: z.string(),
    code: z.string().regex(/^\d{4}$/, 'Kod 4 ta raqam boʻlsin'),
    name: z.string().trim().max(60).optional(),
    inviteCode: z.string().trim().max(40).optional(),
  }));
  const phone = normalizePhone(b.phone);
  const d = db();
  const [otp] = await d.select().from(schema.otpCodes)
    .where(and(eq(schema.otpCodes.phone, phone), isNull(schema.otpCodes.usedAt), gt(schema.otpCodes.expiresAt, new Date())))
    .orderBy(desc(schema.otpCodes.createdAt)).limit(1);
  if (!otp) bad('Kod eskirgan. Yangisini soʻrang');
  // Count the attempt before comparing, in one statement: parallel guesses must not get past the limit.
  const [open] = await d.update(schema.otpCodes).set({ attempts: sql`${schema.otpCodes.attempts} + 1` })
    .where(and(eq(schema.otpCodes.id, otp.id), lt(schema.otpCodes.attempts, OTP_ATTEMPTS))).returning({ id: schema.otpCodes.id });
  if (!open) bad('Urinishlar tugadi. Yangi kod soʻrang', 429);
  if (otp.codeHash !== await hashCode(phone, b.code)) bad('Kod notoʻgʻri');
  const [fresh] = await d.update(schema.otpCodes).set({ usedAt: new Date() })
    .where(and(eq(schema.otpCodes.id, otp.id), isNull(schema.otpCodes.usedAt))).returning({ id: schema.otpCodes.id });
  if (!fresh) bad('Kod eskirgan. Yangisini soʻrang');

  let [user] = await d.select().from(schema.users).where(eq(schema.users.phone, phone));
  const isNew = !user;
  if (!user) {
    let inviteCode: string | null = null;
    if (b.inviteCode) {
      const [p] = await d.select().from(schema.promos)
        .where(and(eq(schema.promos.code, b.inviteCode.toUpperCase()), eq(schema.promos.active, true)));
      if (p?.type === 'taklif') inviteCode = p.code;
    }
    [user] = await d.insert(schema.users).values({ phone, name: b.name || '', inviteCode }).returning();
  }
  return c.json({ token: await issueToken(user.id), user: await publicUser(user), isNew });
});
