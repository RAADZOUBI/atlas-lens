import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { config } from './config';
import { db } from './db';

// One login for the whole portal. Passwords are stored only as scrypt hashes; nobody, this code
// included, can read one back. A session is a signed cookie the browser cannot read or change.

export type Role = 'ceo' | 'agent';
export type User = { id: string; name: string; role: Role; title: string | null; photo: string | null };
type Session = { u: string; r: Role; sv: number; exp: number };

declare module 'express-serve-static-core' {
  interface Request {
    session?: Session;
    user?: User;
  }
}

const COOKIE = 'atlas_s';
const N = 1 << 15;
const R = 8;
const P = 1;
const KEYLEN = 64;

function scrypt(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password.normalize('NFKC'), salt, KEYLEN, { N, r: R, p: P, maxmem: 96 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt);
  return ['scrypt', N, R, P, salt.toString('base64'), key.toString('base64')].join('$');
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  // With no stored hash the same work is still done, so the answer takes as long either way.
  const parts = (stored || '').split('$');
  const valid = parts.length === 6 && parts[0] === 'scrypt' && Number(parts[1]) === N;
  const salt = valid ? Buffer.from(parts[4], 'base64') : Buffer.alloc(16);
  const want = valid ? Buffer.from(parts[5], 'base64') : Buffer.alloc(KEYLEN);
  const got = await scrypt(password, salt);
  return crypto.timingSafeEqual(got, want) && valid;
}

export const MIN_PASSWORD = 8;
export function passwordProblem(p: unknown): string | null {
  if (typeof p !== 'string') return 'A password is needed.';
  if (p.length < MIN_PASSWORD) return `A password needs at least ${MIN_PASSWORD} characters.`;
  if (p.length > 200) return 'That password is too long.';
  return null;
}

// --- the session secret -------------------------------------------------------------------------
// From the SESSION_SECRET secret when it is set; otherwise made once and kept in the database, so
// the portal works without one more secret to type. It is read once, at start.
let secret: Buffer | null = null;

export async function loadSessionSecret(): Promise<void> {
  if (config.sessionSecretEnv.length >= 32) {
    secret = Buffer.from(config.sessionSecretEnv, 'utf8');
    return;
  }
  const fresh = crypto.randomBytes(48).toString('base64');
  await db().query(`insert into portal_secret (name, value) values ('session', $1) on conflict (name) do nothing`, [fresh]);
  const r = await db().query(`select value from portal_secret where name = 'session'`);
  secret = Buffer.from(r.rows[0].value as string, 'utf8');
}

function sign(body: string): string {
  if (!secret) throw new Error('the session secret is not loaded');
  return crypto.createHmac('sha256', secret).update(body).digest('base64url');
}

function isHttps(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

export function setSessionCookie(req: Request, res: Response, u: { id: string; role: Role; session_version: number }): void {
  const s: Session = { u: u.id, r: u.role, sv: u.session_version, exp: Math.floor(Date.now() / 1000) + config.sessionHours * 3600 };
  const body = Buffer.from(JSON.stringify(s)).toString('base64url');
  const value = `v1.${body}.${sign('v1.' + body)}`;
  const attrs = [`${COOKIE}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${config.sessionHours * 3600}`];
  if (isHttps(req)) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const attrs = [`${COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isHttps(req)) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function readSession(req: Request): Session | null {
  if (!secret) return null;
  const raw = req.headers.cookie || '';
  const m = raw.split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  if (!m) return null;
  const parts = m.slice(COOKIE.length + 1).split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return null;
  const want = Buffer.from(sign('v1.' + parts[1]));
  const got = Buffer.from(parts[2]);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  try {
    const s = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as Session;
    if (typeof s.u !== 'string' || typeof s.exp !== 'number' || s.exp < Date.now() / 1000) return null;
    if (s.r !== 'ceo' && s.r !== 'agent') return null;
    return s;
  } catch {
    return null;
  }
}

// For pages and files (the Lens, the engine's files, photos): the signed cookie is enough, so
// opening them never wakes the database. A browser asking for a page is sent to the sign-in.
export function requireSession(req: Request, res: Response, next: NextFunction): void {
  const s = readSession(req);
  if (s) {
    req.session = s;
    next();
    return;
  }
  const wantsPage = req.method === 'GET' && (req.headers.accept || '').includes('text/html');
  if (wantsPage) res.redirect(302, '/login');
  else res.status(401).type('text/plain').send('Sign in first.');
}

// For everything that reads or changes a record: the person is looked up, so a login that was
// switched off, or signed out everywhere, stops working at once.
export async function requireUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const s = readSession(req);
  if (!s) {
    res.status(401).json({ error: 'signed_out', message: 'Sign in first.' });
    return;
  }
  try {
    const r = await db().query(
      'select id, name, role, title, photo, session_version, active from person where id = $1',
      [s.u],
    );
    const p = r.rows[0];
    if (!p || !p.active || p.session_version !== s.sv) {
      clearSessionCookie(req, res);
      res.status(401).json({ error: 'signed_out', message: 'Sign in again.' });
      return;
    }
    req.session = s;
    req.user = { id: p.id, name: p.name, role: p.role, title: p.title, photo: p.photo };
    next();
  } catch (e) {
    next(e);
  }
}

export function requireCeo(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'ceo') {
    res.status(403).json({ error: 'not_allowed', message: 'Only the CEO can do this.' });
    return;
  }
  next();
}

// A change must come from the portal's own pages: same site, with the portal's own header.
export function requireOwnRequest(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD') {
    next();
    return;
  }
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  let sameOrigin = true;
  if (origin) {
    try {
      sameOrigin = new URL(origin).host === host;
    } catch {
      sameOrigin = false;
    }
  }
  if (!sameOrigin || req.headers['x-atlas'] !== '1') {
    res.status(403).json({ error: 'not_allowed', message: 'This request did not come from the portal.' });
    return;
  }
  next();
}

// --- slowing down guesses -----------------------------------------------------------------------
type Hit = { n: number; first: number; until: number };
const hits = new Map<string, Hit>();
const WINDOW = 15 * 60_000;
const LOCK = 5 * 60_000;

// Seconds a key is still locked for; 0 when it is free.
export function lockedFor(key: string): number {
  const h = hits.get(key);
  const now = Date.now();
  if (!h) return 0;
  if (h.until > now) return Math.ceil((h.until - now) / 1000);
  if (now - h.first > WINDOW) hits.delete(key);
  return 0;
}

export function countFailure(key: string, limit: number): void {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.first > WINDOW) {
    hits.set(key, { n: 1, first: now, until: 0 });
    return;
  }
  h.n += 1;
  if (h.n >= limit) {
    h.until = now + LOCK;
    h.n = 0;
    h.first = now;
  }
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v.first > WINDOW && v.until < now) hits.delete(k);
}

export function clearFailures(key: string): void {
  hits.delete(key);
}

export function safeEqual(a: string, b: string): boolean {
  const x = crypto.createHash('sha256').update(a).digest();
  const y = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(x, y);
}
