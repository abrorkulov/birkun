import type { Context } from 'hono';
import type { z } from 'zod';
import { bad } from './util.js';

export async function body<T extends z.ZodType>(c: Context, schema: T): Promise<z.infer<T>> {
  let raw: unknown;
  try { raw = await c.req.json(); } catch { raw = {}; }
  const r = schema.safeParse(raw);
  if (!r.success) bad(r.error.issues[0]?.message || 'Maʼlumot notoʻgʻri');
  return r.data;
}
