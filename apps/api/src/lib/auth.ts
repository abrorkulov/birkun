import { createMiddleware } from 'hono/factory';
import { sign, verify } from 'hono/jwt';
import { eq, and, isNull } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { bad } from './util.js';

export type User = typeof schema.users.$inferSelect;
export type Env = { Variables: { user: User } };

const secret = () => {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error('JWT_SECRET is not set');
  return s;
};

export async function issueToken(userId: string) {
  const now = Math.floor(Date.now() / 1000);
  return sign({ sub: userId, iat: now, exp: now + 60 * 60 * 24 * 90 }, secret(), 'HS256');
}

export const requireUser = createMiddleware<Env>(async (c, next) => {
  const h = c.req.header('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) bad('Avval tizimga kiring', 401);
  let sub: string;
  try {
    const p = await verify(token, secret(), 'HS256');
    sub = String(p.sub);
  } catch {
    bad('Sessiya tugagan, qayta kiring', 401);
  }
  const [u] = await db().select().from(schema.users)
    .where(and(eq(schema.users.id, sub), isNull(schema.users.deletedAt)));
  if (!u) bad('Foydalanuvchi topilmadi', 401);
  c.set('user', u);
  await next();
});

export const requireAdmin = createMiddleware(async (c, next) => {
  const key = process.env.ADMIN_KEY;
  if (!key || c.req.header('x-admin-key') !== key) bad('Ruxsat yoʻq', 403);
  await next();
});
