import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { requireSession } from './auth';
import { config } from './config';

// The Lens stays as it is coded. The server gives out its own index.html, untouched, puts the
// Mapbox token in from the host's secret, and serves the data files the page asks for. Both need
// a signed-in person, and neither wakes the database.

const TOKEN_MARK = '%%MAPBOX_TOKEN%%';
let lens: { html: string; mtimeMs: number } | null = null;

function lensPage(): string | null {
  try {
    const st = fs.statSync(config.lensPage);
    if (!lens || lens.mtimeMs !== st.mtimeMs) {
      const raw = fs.readFileSync(config.lensPage, 'utf8');
      lens = { html: config.mapboxToken ? raw.split(TOKEN_MARK).join(config.mapboxToken) : raw, mtimeMs: st.mtimeMs };
    }
    return lens.html;
  } catch {
    return null;
  }
}

function notFound(_req: Request, res: Response): void {
  // Plain text on purpose: the Lens takes a text/html answer for "not on this site".
  res.status(404).type('text/plain').send('Not found.');
}

// The demo agency's file holds every buyer's brief and every deal, so it follows the same rule as the
// records in the database: the CEO only. People's photos are for everyone who is signed in. An agent
// gets the same answer as for a file that does not exist. The address is decoded and cleaned first,
// so another way of writing it does not get round this.
function guardAgencyFiles(req: Request, res: Response, next: NextFunction): void {
  let p: string;
  try {
    p = path.posix.normalize(decodeURIComponent(req.path).replace(/\\/g, '/')).toLowerCase();
  } catch {
    notFound(req, res);
    return;
  }
  const inDesk = p === '/desk' || p.startsWith('/desk/');
  if (inDesk && !p.startsWith('/desk/people/') && req.session?.r !== 'ceo') {
    notFound(req, res);
    return;
  }
  next();
}

export function mountStatic(app: express.Express): void {
  const files = express.static(config.dataDir, {
    index: false,
    fallthrough: true,
    dotfiles: 'deny',
    setHeaders: (res) => res.setHeader('Cache-Control', 'private, max-age=300'),
  });

  // The Lens, inside the frame.
  app.get('/lens-app', requireSession, (req, res) => {
    // The page asks for its files by relative address, so it lives at /lens-app/ with the slash.
    const [pathOnly, query] = req.originalUrl.split('?');
    if (pathOnly === '/lens-app') {
      res.redirect(302, '/lens-app/' + (query ? '?' + query : ''));
      return;
    }
    // The old Desk still sits inside the Lens's page, behind ?desk. The Desk is the CEO's.
    if ('desk' in req.query && req.session?.r !== 'ceo') {
      const q = new URLSearchParams(query);
      q.delete('desk');
      res.redirect(302, '/lens-app/' + (q.toString() ? '?' + q.toString() : ''));
      return;
    }
    const html = lensPage();
    if (!html) {
      res.status(503).type('text/plain').send('The Lens page is not on this server.');
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.type('html').send(html);
  });
  app.use('/lens-app/data', requireSession, guardAgencyFiles, files, notFound);
  app.use('/lens-app', notFound);

  // The same files for the portal's own screens (the engine's files, people's photos).
  app.use('/data', requireSession, guardAgencyFiles, files, notFound);

  // A buyer's page has its own long random address and needs no sign-in. It is built in step 2;
  // until then every such address answers "not found", like one that was stopped.
  app.use('/p', (_req, res) => {
    res.status(404).setHeader('X-Robots-Tag', 'noindex');
    res.type('html').send(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not available</title>' +
        '<body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#070a11;color:#eef3fa;font:16px/1.5 system-ui,sans-serif">' +
        '<p style="margin:24px;text-align:center">This page is not available.</p>',
    );
  });

  // The portal's own screens.
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-src 'self'",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
  app.use(
    '/assets',
    express.static(path.join(config.webDir, 'assets'), { immutable: true, maxAge: '365d', fallthrough: true, index: false }),
    notFound,
  );
  app.use(express.static(config.webDir, { index: false, fallthrough: true, maxAge: '1h' }));
  app.get('*', (req, res) => {
    if (path.extname(req.path)) {
      notFound(req, res);
      return;
    }
    const page = path.join(config.webDir, 'index.html');
    if (!fs.existsSync(page)) {
      res.status(503).type('text/plain').send('The portal is not built yet: run "npm run build" in portal/.');
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', csp);
    res.sendFile(page);
  });
}
