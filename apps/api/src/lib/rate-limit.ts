import { sql } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { bad } from './util.js';

/** Consume one slot atomically, including when requests land on different serverless instances. */
export async function consumeRateLimit(key: string, limit: number, windowMs: number, message: string) {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  const [row] = await db().insert(schema.rateLimits).values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: schema.rateLimits.key,
      set: {
        count: sql<number>`case when ${schema.rateLimits.resetAt} <= ${now} then 1 else ${schema.rateLimits.count} + 1 end`,
        resetAt: sql<Date>`case when ${schema.rateLimits.resetAt} <= ${now} then ${resetAt} else ${schema.rateLimits.resetAt} end`,
      },
      setWhere: sql`${schema.rateLimits.resetAt} <= ${now} or ${schema.rateLimits.count} < ${limit}`,
    })
    .returning({ key: schema.rateLimits.key });
  if (!row) bad(message, 429);
}
