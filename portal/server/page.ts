import express, { type NextFunction, type Request, type Response } from 'express';
import { answer, esc, pageHtml, type Piece } from '../shared/piece';
import { briefHtml, type BriefFrozen } from './briefpage';
import { db } from './db';

// The buyer's page: a sent piece, frozen as it went, at its own long random address. No sign-in.
// It tells the agent that it was opened and which parts were read, and the page says so. Nothing else
// is tracked: what a buyer tries in the fees stays on the buyer's phone.

const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";
const SHEETS = ['page-tokens.css', 'bundle.css', 'st-blk.css', 'st-eng.css', 'st-edit2.css', 'st-tpl.css', 'st-tpl2.css', 'st-buy.css', 'st-ed3.css'];

function shell(title: string, body: string, data = ''): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#04060C"><title>${esc(title)}</title><link rel="stylesheet" href="/fonts/fonts.css">${SHEETS.map((s) => `<link rel="stylesheet" href="/sheets/${s}">`).join('')}<link rel="stylesheet" href="/skins/page.css"></head><body data-theme="real">${body}${data}</body></html>`;
}
const closed = (msg: string) => shell('Not available', `<div class="egx dark ppage pgone"><div class="eg-pad"><section class="eg-card"><h2 class="eg-h">${esc(msg)}</h2></section></div></div>`);

type V = { id: string; piece_id: string; buyer_id: string | null; frozen: Piece; frozen_at: string; share_open: boolean; version: number; latest: number; latest_token: string | null; latest_open: boolean };
async function open(token: string): Promise<V | null> {
  if (!/^[\w-]{20,40}$/.test(token)) return null;
  const r = await db().query(
    `select v.id, v.piece_id, x.buyer_id, v.frozen, v.frozen_at, v.share_open, v.version, l.version as latest, l.share_token as latest_token, l.share_open as latest_open
     from piece_version v join piece x on x.id = v.piece_id
     join lateral (select version, share_token, share_open from piece_version where piece_id = v.piece_id order by version desc limit 1) l on true
     where v.share_token = $1`,
    [token],
  );
  return (r.rows[0] as V) ?? null;
}

// A small brake on an address that is hammered.
const hits = new Map<string, { n: number; until: number }>();
function tooMany(key: string, max: number): boolean {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, h] of hits) if (h.until < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.until < now) {
    hits.set(key, { n: 1, until: now + 3600_000 });
    return false;
  }
  return ++h.n > max;
}

export function mountPage(app: express.Express): void {
  const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
  app.get(
    '/p/:token',
    wrap(async (req, res) => {
      res.setHeader('Content-Security-Policy', CSP);
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Robots-Tag', 'noindex');
      const v = await open(req.params.token);
      if (!v) return res.status(404).type('html').send(closed('This page is not available.'));
      const p = v.frozen;
      if (!v.share_open) return res.status(410).type('html').send(closed(`${p.agent.first} has closed this page. A message to ${p.agent.first} opens it again.`));
      const view = Math.min(3, Math.max(0, Number(req.query.home) || 0));
      const newer = v.latest > v.version && v.latest_open && v.latest_token ? `<a class="pnew" href="/p/${esc(v.latest_token)}">There is a newer version of this page</a>` : '';
      const say = p.buyer.id
        ? `<div class="psay" id="say"><span>${esc(p.agent.first)} can see when you open this page and which parts you read.</span><button type="button" class="eg-btn" data-do="ok">OK</button></div>`
        : '';
      const mid = p.kind === 'offer' ? 'Reply to the price' : p.viewing ? `Viewing ${esc(p.viewing)}` : 'Book a viewing';
      const news = (p.kind as string) === 'brief' ? (p as unknown as BriefFrozen) : null;
      const bar = `<div class="egx dark pbar"><button type="button" class="eg-btn f" data-do="wa">WhatsApp ${esc(p.agent.first)}</button><button type="button" class="eg-btn alt f" data-do="${p.kind === 'offer' ? 'reply' : 'viewing'}"${news ? ' hidden' : ''}>${mid}</button><button type="button" class="eg-btn alt" data-do="ask">Ask</button></div>`;
      const facts = { token: req.params.token, agent: p.agent.first, buyer: p.buyer.first, viewing: p.viewing, missing: p.buyer.missing, homes: p.homes.length, view, title: p.homes[0].name, phone: p.agent.phone ?? null };
      res
        .type('html')
        .send(
          shell(
            `${news ? 'Market brief' : p.homes.length > 1 ? p.homes.length + ' homes' : p.homes[0].name} · ${p.agency.name}`,
            `${newer}${say}<main id="page">${news ? briefHtml(news) : pageHtml(p, view)}</main>${bar}<dialog id="sheet" class="egx dark psheet"></dialog>`,
            `<script type="application/json" id="facts">${JSON.stringify(facts).replace(/</g, '\\u003c')}</script><script src="/skins/page.js" defer></script>`,
          ),
        );
    }),
  );
  app.post(
    '/p/:token/event',
    express.json({ limit: '8kb' }),
    wrap(async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      if (req.get('x-atlas') !== '1') return res.status(403).json({ error: 'refused' });
      if (tooMany(req.params.token, 200)) return res.status(429).json({ error: 'slow_down' });
      const v = await open(req.params.token);
      if (!v || !v.share_open) return res.status(404).json({ error: 'closed' });
      const kind = String(req.body?.kind ?? '');
      const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 600) : '';
      const KINDS = ['opened', 'read', 'asked', 'question', 'reply', 'viewing', 'changed', 'answered'];
      if (!KINDS.includes(kind)) return res.status(400).json({ error: 'bad_request' });
      const data: Record<string, unknown> = { version: v.version };
      let out: Record<string, unknown> = { ok: true };
      if (kind === 'read') {
        const part = String(req.body?.part ?? '');
        if (!/^[a-z]{2,12}$/.test(part)) return res.status(400).json({ error: 'bad_request' });
        const seen = await db().query("select 1 from event where version_id = $1 and kind = 'read' and data->>'part' = $2 limit 1", [v.id, part]);
        if (seen.rowCount) return res.json(out);
        data.part = part;
      } else if (kind === 'asked') {
        const a = answer(v.frozen, String(req.body?.q ?? ''), Number(req.body?.view) || 0);
        data.q = ({ cost: 'What will it cost me in all?', fair: 'Is the price fair?', keys: 'When do I get the keys?' } as Record<string, string>)[String(req.body?.q)] ?? '';
        data.answer = a.text;
        out = { ok: true, answer: a };
      } else if (kind !== 'opened') {
        if (!text) return res.status(400).json({ error: 'empty' });
        data.text = text;
      }
      await db().query('insert into event (kind, buyer_id, piece_id, version_id, data) values ($1,$2,$3,$4,$5)', [kind, v.buyer_id, v.piece_id, v.id, JSON.stringify(data)]);
      res.json(out);
    }),
  );
  app.use('/p', (_req, res) => {
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('X-Robots-Tag', 'noindex');
    res.status(404).type('html').send(closed('This page is not available.'));
  });
}
