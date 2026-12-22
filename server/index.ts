import { existsSync } from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { compress } from 'hono/compress';
import { cleanExpiredSessions, DB_PATH, ensureInitialAdmin } from './db.js';
import { type AppEnv, attachUser, csrfProtect } from './middleware.js';
import { adminRoutes } from './routes/admin.js';
import { authRoutes } from './routes/auth.js';
import { downloadRoutes } from './routes/downloads.js';

await ensureInitialAdmin();
cleanExpiredSessions();

const app = new Hono<AppEnv>();

app.use('*', async (c, next) => {
  await next();
  const p = c.req.path;
  if (p.startsWith('/api/')) {
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'SAMEORIGIN');
  } else if (p === '/sw.js') {
    c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  } else if (p.startsWith('/assets/') || p.startsWith('/covers/') || p.startsWith('/icons/')) {
    c.header('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (p === '/' || p === '/index.html') {
    c.header('Cache-Control', 'no-cache');
  }
});

app.use('/api/*', compress());
app.use('/assets/*', compress());
app.use('/api/*', csrfProtect);
app.use('/api/*', attachUser);

app.get('/api/health', (c) => c.json({ ok: true, time: new Date().toISOString() }));
app.route('/api/auth', authRoutes);
app.route('/api', downloadRoutes);
app.route('/api/admin', adminRoutes);

const distDir = path.resolve(process.env.STATIC_DIR || path.join(process.cwd(), 'dist'));
if (existsSync(distDir)) {
  const relDist = path.relative(process.cwd(), distDir) || './dist';
  app.use('/*', serveStatic({ root: relDist }));
  app.get('*', (c, next) => (c.req.path.startsWith('/api/') ? next() : serveStatic({ path: path.join(relDist, 'index.html') })(c, next)));
}

app.notFound((c) => (c.req.path.startsWith('/api/') ? c.json({ error: 'API 接口不存在' }, 404) : c.text('Not Found', 404)));

const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || '0.0.0.0';
serve({ fetch: app.fetch, port, hostname: host }, (info) => {
  console.log(`[server] Listening on http://${info.address}:${info.port} | DB: ${DB_PATH}`);
});
