import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { requireSession } from './auth';
import { pictureUrl } from './book';
import { config } from './config';
import { engineStatus } from './engine';
import { partsForPage } from './engineParts';
import { ownPicture } from './media';
import { samePrice } from './meters';
import { mountPage } from './page';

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
      const html = config.mapboxToken ? raw.split(TOKEN_MARK).join(config.mapboxToken) : raw;
      // One look over all three (Raed, 24 Dec): the portal's own sheet is added after the Lens's styles.
      // The Lens's file itself is not touched.
      const skin = '<link rel="stylesheet" href="/skins/lens.css">';
      const at = html.lastIndexOf('</head>');
      lens = { html: at > 0 ? html.slice(0, at) + skin + html.slice(at) : html + skin, mtimeMs: st.mtimeMs };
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
  // The market meters are for the Desk only: its pages ask for theirs one by one (meters.ts), the file is given to nobody.
  if (p.includes('engine-meters')) {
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

  // A project's marketing pictures. They also stand on a buyer's page, which needs no sign-in.
  app.use('/ph', express.static(path.join(config.dataDir, 'photos'), { index: false, dotfiles: 'deny', maxAge: '7d', fallthrough: true }), notFound);

  // The agency's own photos and logo.
  app.get('/own/:id', (req, res, next) => {
    ownPicture(req.params.id).then((x) => {
      if (!x) return notFound(req, res);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.type(x.mime).send(x.bytes);
    }, next);
  });

  // A project's pictures from its developer's own page, fetched once and handed on from here, so a page asks no other
  // site. Only the addresses in the engine's file can be asked for.
  const kept = new Map<string, { type: string; body: Buffer }>();
  app.get('/pimg/:pn/:i', requireSession, (req, res, next) => {
    void (async () => {
      const id = req.params.pn + '/' + req.params.i;
      const url = /^\d+$/.test(req.params.pn) && /^\d$/.test(req.params.i) ? pictureUrl(req.params.pn, Number(req.params.i)) : null;
      if (!url) return notFound(req, res);
      let hit = kept.get(id);
      if (!hit) {
        const r = await fetch(url, { signal: AbortSignal.timeout(9000), headers: { Accept: 'image/*' } }).catch(() => null);
        const type = r?.headers.get('content-type') ?? '';
        if (!r?.ok || !/^image\/(jpeg|png|webp|avif)/.test(type)) return notFound(req, res);
        const body = Buffer.from(await r.arrayBuffer());
        if (body.length > 6_000_000) return notFound(req, res);
        hit = { type, body };
        kept.set(id, hit);
        if (kept.size > 120) kept.delete(kept.keys().next().value as string);
      }
      res.setHeader('Cache-Control', 'private, max-age=604800');
      res.type(hit.type).send(hit.body);
    })().catch(next);
  });

  // The Engine page, as it was designed and approved, with the Same-building price beside the market phase
  // (26 Dec 2026). Its fonts come from this server
  // instead of an outside one. It is part of the Desk, so it is the CEO's.
  const engDir = path.join(config.root, 'boards', 'engine');
  let eng: { html: string; csp: string } | null = null;
  app.get('/engine-app', requireSession, (req, res) => {
    if (req.session?.r !== 'ceo') return notFound(req, res);
    if (req.originalUrl.split('?')[0] === '/engine-app') return res.redirect(302, '/engine-app/');
    if (!eng) {
      const raw = fs.readFileSync(path.join(engDir, 'index.html'), 'utf8');
      const html = raw.replace(/<link rel="preconnect"[^>]*>\s*/g, '').replace(/<link href="https:\/\/fonts\.googleapis[^>]*>/, '<link rel="stylesheet" href="/fonts/fonts.css">');
      const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
      eng = {
        html,
        csp: `default-src 'self'; script-src 'self' ${hashes.join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'self'; base-uri 'none'`,
      };
    }
    res.setHeader('Content-Security-Policy', eng.csp);
    res.setHeader('Cache-Control', 'private, no-cache');
    res.type('html').send(eng.html);
  });
  app.get('/engine-app/data.json', requireSession, (req, res) => {
    if (req.session?.r !== 'ceo') return notFound(req, res);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.sendFile(path.join(engDir, 'data.json'));
  });
  app.get('/engine-app/meters.json', requireSession, (req, res) => {
    const m = req.session?.r === 'ceo' ? samePrice() : null;
    if (!m) return notFound(req, res);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.json(m);
  });
  // Dubai Fear & Greed, the engine's own file as it is. The Lens reads the same one under /lens-app/data.
  app.get('/engine-app/fng.json', requireSession, (req, res) => {
    if (req.session?.r !== 'ceo' || !engineStatus().files.some((f) => f.file === 'engine-fng.json' && f.ok)) return notFound(req, res);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.sendFile(path.join(config.engineDir, 'engine-fng.json'));
  });
  // The parts behind Asset, Pulse and Alpha, for the page's "How it works".
  app.get('/engine-app/parts.json', requireSession, (req, res) => {
    const p = req.session?.r === 'ceo' ? partsForPage() : null;
    if (!p) return notFound(req, res);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.type('application/json').send(p);
  });
  app.use('/engine-app', notFound);

  // What a buyer opens. No sign-in: its own long random address.
  mountPage(app);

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
