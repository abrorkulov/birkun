import 'dotenv/config';
import { serve } from '@hono/node-server';
import app from './index.js';

process.env.NODE_ENV ??= 'development';

const port = Number(process.env.PORT || 8787);
serve({ fetch: app.fetch, port });
console.log(`BirKun API → http://localhost:${port}`);
