import express, { type NextFunction, type Request, type Response } from 'express';
import {
  clearFailures,
  clearSessionCookie,
  countFailure,
  hashPin,
  lockedFor,
  pinProblem,
  requireCeo,
  requireOwnRequest,
  requireUser,
  setSessionCookie,
  verifyPin,
  type User,
} from './auth';
import { config } from './config';
import { db, tx } from './db';
import { engineStatus } from './engine';
import { canOpenDesk, canSeeBuyer, isCeo } from './policy';
import { desk } from './desk';
import { media } from './media';
import { makeSamples } from './samples';
import { seedDemo } from './seed';
import { work } from './work';

export const api = express.Router();

api.use(express.json({ limit: '6mb' }));
api.use(requireOwnRequest);
api.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

const wrap =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res).catch(next);
  };

function ip(req: Request): string {
  return req.ip || 'unknown';
}

async function logEvent(kind: string, actor: string | null, data: Record<string, unknown> = {}): Promise<void> {
  await db().query('insert into event (kind, actor_id, data) values ($1, $2, $3)', [kind, actor, JSON.stringify(data)]);
}

function me(u: User) {
  return { id: u.id, name: u.name, role: u.role, title: u.title, photo: u.photo, desk: canOpenDesk(u) };
}

// --- signing in and out ---------------------------------------------------------------------------

// Who can sign in: the names on the sign-in page. Nothing else about them is given out here.
api.get(
  '/signin',
  wrap(async (_req, res) => {
    const agency = (await db().query('select name, demo from agency limit 1')).rows[0] ?? null;
    const people = (await db().query('select id, name, role, title from person where active order by sort')).rows;
    res.json({ agency, people });
  }),
);

api.post(
  '/auth/login',
  wrap(async (req, res) => {
    const id = typeof req.body?.id === 'string' ? req.body.id.trim().toLowerCase().slice(0, 60) : '';
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.slice(0, 20) : '';
    const keys = ['login|' + ip(req), 'login|' + id];
    const wait = Math.max(lockedFor(keys[0]), lockedFor(keys[1]));
    if (wait) {
      res.status(429).json({ error: 'slow_down', message: `Too many tries. Try again in ${Math.ceil(wait / 60)} minutes.` });
      return;
    }
    const r = await db().query(
      'select id, name, role, title, photo, password_hash, session_version, active from person where id = $1',
      [id],
    );
    const p = r.rows[0];
    const ok = (await verifyPin(pin, p?.active ? p.password_hash : null)) && !!p;
    if (!ok) {
      countFailure(keys[0], 20);
      countFailure(keys[1], 6);
      res.status(401).json({ error: 'no_match', message: 'That PIN is not right.' });
      return;
    }
    clearFailures(keys[1]);
    setSessionCookie(req, res, p);
    await logEvent('signed_in', p.id);
    res.json({ me: me(p) });
  }),
);

api.post(
  '/auth/logout',
  wrap(async (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  }),
);

// --- everything below needs a signed-in person ---------------------------------------------------

api.use(requireUser);

// What the frame needs on every screen, in one request.
api.get(
  '/portal',
  wrap(async (req, res) => {
    const u = req.user as User;
    const demo = (await db().query('select demo_day, seeded_at, resets from demo_state')).rows[0] ?? null;
    const eng = engineStatus();
    let agency: Record<string, unknown> | null = null;
    if (isCeo(u)) {
      const a = (await db().query('select name, mark, city, demo, office_no is not null as has_office_no from agency limit 1')).rows[0];
      const n = (
        await db().query(
          `select (select count(*) from person where role = 'agent' and active)::int as people,
                  (select count(*) from deal where stage <> 'closed')::int as open_deals,
                  (select count(*) from deal)::int as deals,
                  (select count(*) from listing where status = 'live')::int as listings,
                  (select count(*) from buyer)::int as buyers`,
        )
      ).rows[0];
      agency = { ...a, ...n };
    } else {
      const a = (await db().query('select name, mark, demo from agency limit 1')).rows[0];
      const n = (
        await db().query(
          `select (select count(*) from buyer where agent_id = $1)::int as buyers,
                  (select count(*) from deal where agent_id = $1 and stage <> 'closed')::int as open_deals,
                  (select count(*) from listing where status = 'live')::int as listings`,
          [u.id],
        )
      ).rows[0];
      agency = { ...a, ...n };
    }
    res.json({
      me: me(u),
      agency,
      demo,
      engine: { ok: eng.ok, engine: eng.engine, data_as_of: eng.data_as_of, files: eng.files.length },
      version: config.commit || 'dev',
    });
  }),
);

// --- people and their logins ----------------------------------------------------------------------

api.get(
  '/people',
  wrap(async (req, res) => {
    const u = req.user as User;
    const cols = isCeo(u)
      ? 'id, name, role, title, photo, active, password_set_at as pin_changed_at'
      : 'id, name, role, title, photo';
    res.json({ people: (await db().query(`select ${cols} from person where active order by sort`)).rows });
  }),
);

// The CEO sets anyone's PIN. The person is signed out everywhere and signs in with the new one.
api.post(
  '/people/:id/pin',
  requireCeo,
  wrap(async (req, res) => {
    const u = req.user as User;
    const problem = pinProblem(req.body?.pin);
    if (problem) {
      res.status(400).json({ error: 'bad_pin', message: problem });
      return;
    }
    const hash = await hashPin(req.body.pin as string);
    const r = await db().query(
      `update person set password_hash = $2, password_set_at = now(), session_version = session_version + 1
       where id = $1 and active returning id, role, session_version`,
      [req.params.id, hash],
    );
    if (!r.rowCount) {
      res.status(404).json({ error: 'not_found', message: 'No such person.' });
      return;
    }
    if (r.rows[0].id === u.id) setSessionCookie(req, res, r.rows[0]);
    await logEvent('pin_set', u.id, { person: r.rows[0].id });
    res.json({ ok: true });
  }),
);

api.post(
  '/people/:id/signout',
  requireCeo,
  wrap(async (req, res) => {
    const u = req.user as User;
    const r = await db().query('update person set session_version = session_version + 1 where id = $1 returning id, role, session_version', [
      req.params.id,
    ]);
    if (!r.rowCount) {
      res.status(404).json({ error: 'not_found', message: 'No such person.' });
      return;
    }
    if (r.rows[0].id === u.id) setSessionCookie(req, res, r.rows[0]);
    await logEvent('signed_out_everywhere', u.id, { person: r.rows[0].id });
    res.json({ ok: true });
  }),
);

// Anyone changes their own PIN, with the current one.
api.post(
  '/me/pin',
  wrap(async (req, res) => {
    const u = req.user as User;
    const who = 'pw|' + u.id;
    const wait = lockedFor(who);
    if (wait) {
      res.status(429).json({ error: 'slow_down', message: `Too many tries. Try again in ${Math.ceil(wait / 60)} minutes.` });
      return;
    }
    const cur = (await db().query('select password_hash from person where id = $1', [u.id])).rows[0];
    if (!(await verifyPin(typeof req.body?.current === 'string' ? req.body.current : '', cur?.password_hash ?? null))) {
      countFailure(who, 6);
      res.status(403).json({ error: 'no_match', message: 'That is not your current PIN.' });
      return;
    }
    const problem = pinProblem(req.body?.pin);
    if (problem) {
      res.status(400).json({ error: 'bad_pin', message: problem });
      return;
    }
    const hash = await hashPin(req.body.pin as string);
    const r = await db().query(
      `update person set password_hash = $2, password_set_at = now(), session_version = session_version + 1
       where id = $1 returning id, role, session_version`,
      [u.id, hash],
    );
    setSessionCookie(req, res, r.rows[0]);
    await logEvent('pin_set', u.id, { person: u.id });
    res.json({ ok: true });
  }),
);

// --- the agency's records -------------------------------------------------------------------------

const BUYER_COLS =
  'b.id, b.name, b.kind, b.agent_id, b.is_client, b.brief, b.afile, b.afile_pct, b.photo, b.news_ok, b.news_ok_on, b.taste, b.first_home, b.residency, b.demo, b.updated_at';

api.get(
  '/buyers',
  wrap(async (req, res) => {
    const u = req.user as User;
    const r = isCeo(u)
      ? await db().query(`select ${BUYER_COLS} from buyer b order by b.created_at, b.id`)
      : await db().query(`select ${BUYER_COLS} from buyer b where b.agent_id = $1 order by b.created_at, b.id`, [u.id]);
    res.json({ buyers: r.rows });
  }),
);

api.get(
  '/buyers/:id',
  wrap(async (req, res) => {
    const u = req.user as User;
    const b = (await db().query(`select ${BUYER_COLS} from buyer b where b.id = $1`, [req.params.id])).rows[0];
    // A buyer who is someone else's answers exactly like a buyer who does not exist.
    if (!b || !canSeeBuyer(u, b)) {
      res.status(404).json({ error: 'not_found', message: 'No such buyer.' });
      return;
    }
    const deals = (await db().query('select * from deal where buyer_id = $1 order by id', [b.id])).rows;
    res.json({ buyer: b, deals });
  }),
);

api.get(
  '/deals',
  wrap(async (req, res) => {
    const u = req.user as User;
    const sql = `select d.*, b.name as buyer_name from deal d left join buyer b on b.id = d.buyer_id`;
    const r = isCeo(u)
      ? await db().query(`${sql} order by d.id`)
      : await db().query(`${sql} where d.agent_id = $1 order by d.id`, [u.id]);
    res.json({ deals: r.rows });
  }),
);

api.get(
  '/listings',
  wrap(async (_req, res) => {
    res.json({ listings: (await db().query('select * from listing order by id')).rows });
  }),
);

// --- the demo -------------------------------------------------------------------------------------

api.post(
  '/demo/reset',
  requireCeo,
  wrap(async (req, res) => {
    const u = req.user as User;
    if (req.body?.confirm !== 'reset') {
      res.status(400).json({ error: 'confirm', message: 'Say that you mean it.' });
      return;
    }
    await tx((c) => seedDemo(c, { reset: true, by: u.id }));
    await makeSamples();
    const demo = (await db().query('select demo_day, seeded_at, resets from demo_state')).rows[0];
    res.json({ ok: true, demo });
  }),
);

// --- is everything in place? (CEO) ----------------------------------------------------------------

api.get(
  '/status',
  requireCeo,
  wrap(async (_req, res) => {
    const t0 = Date.now();
    const d = (await db().query('select now() as now, current_setting($1) as version', ['server_version'])).rows[0];
    const ms = Date.now() - t0;
    const mig = (await db().query('select name, applied_at from schema_migration order by name')).rows;
    const counts = (
      await db().query(
        `select (select count(*) from person where active)::int as people,
                (select count(*) from person where active and password_set_at is not null)::int as pins_changed,
                (select count(*) from buyer)::int as buyers,
                (select count(*) from listing)::int as listings,
                (select count(*) from deal)::int as deals,
                (select count(*) from piece)::int as pieces,
                (select count(*) from event)::int as events`,
      )
    ).rows[0];
    const demo = (await db().query('select demo_day, seeded_at, resets, seed_version from demo_state')).rows[0] ?? null;
    res.json({
      database: { ok: true, version: d.version, answered_in_ms: ms, migrations: mig },
      counts,
      demo,
      engine: engineStatus(),
      // Only whether each secret is there. A value is never sent.
      secrets: {
        mapbox_token: config.mapboxToken.length > 0,
        session_secret_from_host: config.sessionSecretEnv.length >= 32,
      },
      version: config.commit || 'dev',
      node: process.version,
    });
  }),
);

api.use(desk);
api.use(media);
api.use(work);

api.use((_req, res) => {
  res.status(404).json({ error: 'not_found', message: 'No such address.' });
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
api.use((err: Error & { type?: string; status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  if (res.headersSent) return;
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large' || err.status === 400) {
    res.status(400).json({ error: 'bad_request', message: 'That request could not be read.' });
    return;
  }
  console.error('[api]', err.message);
  res.status(500).json({ error: 'server', message: 'Something went wrong on the server.' });
});
