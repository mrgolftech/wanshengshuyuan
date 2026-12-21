import { existsSync } from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { cleanExpiredSessions, DB_PATH, ensureInitialAdmin } from './db.js';
import { type AppEnv, attachUser, csrfProtect } from './middleware.js';
import { adminResourceRoutes } from './routes/adminResources.js';
import { adminUserRoutes } from './routes/adminUsers.js';
import { authRoutes } from './routes/auth.js';
import { downloadRoutes } from './routes/downloads.js';

ensureInitialAdmin();
cleanExpiredSessions();

const app = new Hono<AppEnv>();

app.use('/api/*', async (c, next) => {
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'SAMEORIGIN');
  await next();
});

app.use('/api/*', csrfProtect);
app.use('/api/*', attachUser);

app.get('/api/health', (c) => c.json({ ok: true, time: new Date().toISOString() }));
app.route('/api/auth', authRoutes);
app.route('/api', downloadRoutes);
app.route('/api/admin', adminUserRoutes);
app.route('/api/admin', adminResourceRoutes);

const distDir = path.resolve(process.env.STATIC_DIR || path.join(process.cwd(), 'dist'));
if (existsSync(distDir)) {
  const relDist = path.relative(process.cwd(), distDir) || './dist';
  app.use('/*', serveStatic({ root: relDist }));
  app.get('*', (c, next) => {
    if (c.req.path.startsWith('/api/')) return next();
    return serveStatic({ path: path.join(relDist, 'index.html') })(c, next);
  });
}

app.notFound((c) => {
  if (c.req.path.startsWith('/api/')) {
    return c.json({ error: 'API 接口不存在' }, 404);
  }
  return c.text('Not Found', 404);
});

const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || '0.0.0.0';

serve({ fetch: app.fetch, port, hostname: host }, (info) => {
  console.log(`[server] All Sages Monthly Archive API listening on http://${info.address}:${info.port}`);
  console.log(`[server] SQLite database: ${DB_PATH}`);
  if (existsSync(distDir)) {
    console.log(`[server] Serving static frontend from: ${distDir}`);
  }
});
