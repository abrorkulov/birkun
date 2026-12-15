import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema.js';

let _db: ReturnType<typeof make> | null = null;

function make() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  return drizzle(neon(url), { schema });
}

/** Lazily created so the module can be imported without env (e.g. typecheck). */
export function db() {
  if (!_db) _db = make();
  return _db;
}

export { schema };
