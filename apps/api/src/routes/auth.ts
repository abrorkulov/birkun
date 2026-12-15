import { Hono } from 'hono';
import { z } from 'zod';
import { and, eq, gt, isNull, desc, sql } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { issueToken } from '../lib/auth.js';
import { sendSms, smsEnabled } from '../lib/sms.js';
import { bad, normalizePhone, sha256 } from '../lib/util.js';
import { body } from '../lib/validate.js';
import { publicUser } from './me.js';

const OTP_TTL = 180; // seconds
const hashCode = (phone: string, code: string) => sha256(`${phone}:${code}:${process.env.JWT_SECRET}`);

export const auth = new Hono();

auth.post('/otp', async (c) => {
  const { phone: raw } = await body(c, z.object({ phone: z.string() }));
  const phone = normalizePhone(raw);
  const d = db();
  const [{ n }] = await d.select({ n: sql<number>`count(*)::int` }).from(schema.otpCodes)
    .where(and(eq(schema.otpCodes.phone, phone), gt(schema.otpCodes.createdAt, new Date(Date.now() - 3600_000))));
  if (n >= 6) bad('Juda koʻp urinish. Bir soatdan keyin qayta urining', 429);

  const code = String(Math.floor(1000 + Math.random() * 9000));
  await d.insert(schema.otpCodes).values({
    phone, codeHash: await hashCode(phone, code), expiresAt: new Date(Date.now() + OTP_TTL * 1000),
  });
  await sendSms(phone, `BirKun: tasdiqlash kodi ${code}. Hech kimga aytmang.`);
  // Without an SMS provider configured, the code is returned so the app can be tested.
  return c.json({ ok: true, ttl: OTP_TTL, ...(smsEnabled() ? {} : { devCode: code }) });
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
  if (otp.attempts >= 5) bad('Urinishlar tugadi. Yangi kod soʻrang', 429);
  if (otp.codeHash !== await hashCode(phone, b.code)) {
    await d.update(schema.otpCodes).set({ attempts: otp.attempts + 1 }).where(eq(schema.otpCodes.id, otp.id));
    bad('Kod notoʻgʻri');
  }
  await d.update(schema.otpCodes).set({ usedAt: new Date() }).where(eq(schema.otpCodes.id, otp.id));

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
