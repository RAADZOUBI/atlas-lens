import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { config } from './config';

// The database costs money for every hour it is awake and sleeps after five idle minutes.
// So: a small pool, connections closed quickly when idle, and nothing that pings it on a timer.
// Pages, the Lens and the engine's files are served without touching it.
let pool: pg.Pool | null = null;

export function db(): pg.Pool {
  if (!pool) {
    if (!config.databaseUrl) throw new Error('DATABASE_URL is not set');
    pool = new pg.Pool({
      connectionString: config.databaseUrl,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 15_000,
      allowExitOnIdle: true,
    });
    pool.on('error', (e) => console.error('[db] idle client error:', e.message));
  }
  return pool;
}

export type Q = { query: pg.Pool['query'] } | pg.PoolClient;

export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await db().connect();
  try {
    await c.query('begin');
    const out = await fn(c);
    await c.query('commit');
    return out;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

// Runs the .sql files in server/migrations once each, in name order.
export async function migrate(): Promise<string[]> {
  const files = fs
    .readdirSync(config.migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  const ran: string[] = [];
  const c = await db().connect();
  try {
    await c.query('select pg_advisory_lock(815001)');
    await c.query(
      'create table if not exists schema_migration (name text primary key, applied_at timestamptz not null default now())',
    );
    const done = new Set((await c.query('select name from schema_migration')).rows.map((r) => r.name as string));
    for (const f of files) {
      if (done.has(f)) continue;
      const sql = fs.readFileSync(path.join(config.migrationsDir, f), 'utf8');
      await c.query('begin');
      try {
        await c.query(sql);
        await c.query('insert into schema_migration (name) values ($1)', [f]);
        await c.query('commit');
        ran.push(f);
      } catch (e) {
        await c.query('rollback').catch(() => {});
        throw new Error(`migration ${f} failed: ${(e as Error).message}`);
      }
    }
  } finally {
    await c.query('select pg_advisory_unlock(815001)').catch(() => {});
    c.release();
  }
  return ran;
}

export async function closeDb(): Promise<void> {
  if (pool) {
    const p = pool;
    pool = null;
    await p.end();
  }
}
