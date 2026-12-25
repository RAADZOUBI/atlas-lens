import compression from 'compression';
import express from 'express';
import { loadSessionSecret } from './auth';
import { config } from './config';
import { closeDb, db, migrate } from './db';
import { engineStatus } from './engine';
import { api } from './routes';
import { makeSamples } from './samples';
import { giveStartPin, seedIfEmpty } from './seed';
import { mountStatic } from './static';

// The Atlas portal's server: one login, one database, one menu over the Lens, the Desk and the Studio.

async function main(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow'); // not for search engines
    if (config.prod) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    next();
  });
  app.use(compression());

  // Answers without the database, so a health check never wakes it.
  app.get('/healthz', (_req, res) => res.type('text/plain').send('ok'));

  let ready = false;
  let startProblem: string | null = null;
  app.use('/api', (_req, res, next) => {
    if (ready) {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.status(503).json({
      error: 'starting',
      message: startProblem ?? 'The portal is starting. Try again in a moment.',
    });
  });
  app.use('/api', api);
  mountStatic(app);

  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(`[portal] listening on ${config.port}`);
  });

  try {
    if (!config.databaseUrl) throw new Error('DATABASE_URL is not set: the portal has no database yet.');
    const ran = await migrate();
    if (ran.length) console.log('[portal] database changes applied:', ran.join(', '));
    const c = await db().connect();
    try {
      await c.query('begin');
      // Two copies of the server may start at the same moment: only one of them fills an empty database.
      await c.query('select pg_advisory_xact_lock(815002)');
      const seeded = await seedIfEmpty(c);
      await giveStartPin(c);
      await c.query('commit');
      if (seeded) console.log('[portal] the demo agency was put in place');
    } catch (e) {
      await c.query('rollback').catch(() => {});
      throw e;
    } finally {
      c.release();
    }
    await makeSamples().then((n) => n && console.log(`[portal] ${n} demo pieces were made`), (e: Error) => console.error('[portal] the demo pieces were not made:', e.message));
    await loadSessionSecret();
    const eng = engineStatus();
    console.log(
      `[portal] engine ${eng.engine ?? '—'}, data to ${eng.data_as_of ?? '—'}: ${eng.files.filter((f) => f.ok).length} of ${eng.files.length} files match the manifest`,
    );
    if (!config.mapboxToken) console.log('[portal] MAPBOX_TOKEN is not set: the Lens runs without its live map');
    ready = true;
    console.log('[portal] ready');
  } catch (e) {
    // The reason goes to the host's log only; a visitor is told no more than that it did not start.
    startProblem = 'The portal could not start. The reason is in the host’s log.';
    console.error('[portal] could not start:', (e as Error).message);
  }

  const stop = () => {
    server.close(() => {
      closeDb().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

main().catch((e) => {
  console.error('[portal] fatal:', e);
  process.exit(1);
});
