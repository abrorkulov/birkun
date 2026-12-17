import type { Context } from 'hono';
import { z } from 'zod';
import { bad } from './util.js';

export async function body<T extends z.ZodType>(c: Context, schema: T): Promise<z.infer<T>> {
  let raw: unknown;
  try { raw = await c.req.json(); } catch { raw = {}; }
  const r = schema.safeParse(raw);
  if (!r.success) bad(r.error.issues[0]?.message || 'Maʼlumot notoʻgʻri');
  return r.data;
}

/** A small photo sent inline as a data: URL (the app resizes/compresses before upload). */
export const imageDataUrl = z.string()
  .max(700_000, 'Rasm juda katta')
  .regex(/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/, 'Rasm formati notoʻgʻri');
