import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { bodyLimit } from 'hono/body-limit';
import { logger } from 'hono/logger';
import { HTTPException } from 'hono/http-exception';
import { auth } from './routes/auth.js';
import { me } from './routes/me.js';
import { doors } from './routes/doors.js';
import { letters } from './routes/letters.js';
import { cards, promos, payments, bookings, tickets, orders } from './routes/commerce.js';
import { chat, disputes } from './routes/support.js';
import { admin } from './routes/admin.js';
import { notifications, saved } from './routes/social.js';
import { telegram } from './routes/telegram.js';

const app = new Hono();

app.use('*', logger());
app.use('*', cors({ origin: '*', allowHeaders: ['Content-Type', 'Authorization', 'x-admin-key'], allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] }));
app.use('*', bodyLimit({ maxSize: 1_000_000, onError: (c) => c.json({ error: 'Soʻrov hajmi juda katta' }, 413) }));

app.get('/', (c) => c.json({ name: 'BirKun API', version: '0.1.0', ok: true }));
app.get('/health', (c) => c.json({ ok: true }));

const v1 = new Hono();
v1.route('/auth', auth);
v1.route('/me', me);
v1.route('/doors', doors);
v1.route('/letters', letters);
v1.route('/cards', cards);
v1.route('/promos', promos);
v1.route('/payments', payments);
v1.route('/bookings', bookings);
v1.route('/tickets', tickets);
v1.route('/orders', orders);
v1.route('/chat', chat);
v1.route('/disputes', disputes);
v1.route('/saved', saved);
v1.route('/notifications', notifications);
v1.route('/admin', admin);
v1.route('/telegram', telegram);
app.route('/v1', v1);

app.notFound((c) => c.json({ error: 'Topilmadi' }, 404));
app.onError((err, c) => {
  if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
  // A malformed id in the path (e.g. /letters/abc) makes Postgres reject the uuid cast: that is a 404, not a 500.
  const pg = (err as { code?: string; cause?: { code?: string } });
  if (pg.code === '22P02' || pg.cause?.code === '22P02') return c.json({ error: 'Topilmadi' }, 404);
  console.error(err);
  return c.json({ error: 'Server xatosi. Birozdan keyin urinib koʻring' }, 500);
});

export default app;
