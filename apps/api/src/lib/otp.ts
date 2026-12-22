import { and, eq, gt, sql } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { bad, sha256 } from './util.js';

export const OTP_TTL = 180; // seconds
export const OTP_ATTEMPTS = 5;

export const hashCode = (phone: string, code: string) => sha256(`${phone}:${code}:${process.env.JWT_SECRET}`);

/** Create a one-time code for a normalized phone; only its hash is stored. 429 after `perHour` codes. */
export async function issueCode(phone: string, perHour: number) {
  const d = db();
  const [{ n }] = await d.select({ n: sql<number>`count(*)::int` }).from(schema.otpCodes)
    .where(and(eq(schema.otpCodes.phone, phone), gt(schema.otpCodes.createdAt, new Date(Date.now() - 3600_000))));
  if (n >= perHour) bad('Juda koʻp urinish. Bir soatdan keyin qayta urining', 429);

  const random = new Uint32Array(1);
  crypto.getRandomValues(random);
  const code = String(1000 + (random[0] % 9000));
  await d.insert(schema.otpCodes).values({
    phone, codeHash: await hashCode(phone, code), expiresAt: new Date(Date.now() + OTP_TTL * 1000),
  });
  return code;
}
