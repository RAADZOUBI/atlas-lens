import fs from 'node:fs';
import type pg from 'pg';
import { hashPin } from './auth';
import { config } from './config';
import { engineKeys } from './engine';

// The demo agency (DEMO): one made-up agency, saved in the database and editable there.
// It starts on the demo day with its story in place. What people do after that is saved with its
// real time. "Reset the demo" runs this again and brings the start back; logins are kept.

type DemoFile = {
  demo: boolean;
  agency: { name: string; city?: string; currency?: string };
  target?: { month_reservations?: number };
  team: { id: string; name: string; role: string; photo?: string }[];
  buyers: { id: string; name: string; kind: string; agent: string; brief?: Record<string, unknown>; photo?: string }[];
  deals: {
    id: string;
    buyer: string | null;
    client?: string;
    agent: string;
    project: string;
    unit?: string;
    price_aed?: number;
    stage: string;
    reserved_on?: number | null;
    last_activity?: number | null;
    next_step?: string | null;
    next_due?: number | null;
  }[];
  tasks: {
    id: string;
    title: string;
    owner: string;
    due?: number | null;
    done_on?: number | null;
    deal?: string | null;
    kind?: string;
    draft?: string;
  }[];
  meetings: {
    id: string;
    day: number;
    time?: string;
    kind?: string;
    title?: string;
    agent?: string | null;
    buyer?: string | null;
    project?: string | null;
  }[];
  log: { day: number; who: string; text: string }[];
};

type Story = {
  seed_version: number;
  demo_day: string;
  start_pin: string;
  agency: { id: string; name: string; mark: string; city: string; currency: string };
  ceo: { id: string; name: string; title: string };
  buyers: Record<string, { afile_pct: number; is_client: boolean }>;
  deals: Record<string, { price_aed: number }>;
  listings: {
    id: string;
    building_key: string;
    name: string;
    area: string;
    unit_type: string;
    size_ft2: number | null;
    asking_aed: number;
    days_on_market: number | null;
    leads: number | null;
    viewings: number | null;
    agent?: string;
    deal?: string;
  }[];
  brand_kit: Record<string, unknown>;
};

export function readStory(): Story {
  return JSON.parse(fs.readFileSync(config.storyFile, 'utf8')) as Story;
}

function readDemoFile(): DemoFile {
  const d = JSON.parse(fs.readFileSync(config.demoAgencyFile, 'utf8')) as DemoFile;
  if (d.demo !== true) throw new Error('data/desk/demo-agency.json does not say "demo": true, so it is not used');
  return d;
}

// The demo file counts days from the demo day: 0 is that day, -1 the day before, 1 the day after.
function dayToDate(demoDay: string, n: number | null | undefined): string | null {
  if (n === null || n === undefined) return null;
  const [y, m, d] = demoDay.slice(0, 10).split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

export async function seedDemo(c: pg.PoolClient, opts: { reset: boolean; by?: string | null }): Promise<void> {
  const demo = readDemoFile();
  const story = readStory();
  const keys = engineKeys();
  const day = story.demo_day;

  const need = (key: string, what: string) => {
    if (!keys.has(key)) throw new Error(`${what} points at ${key}, which is not in the engine's map files`);
  };

  if (opts.reset) {
    // Children first. Logins (person) are kept, with their PINs.
    await c.query(
      'truncate table act, event, approval, piece_version, piece, agency_log, meeting, task, deal, listing, buyer, brand_kit, rule restart identity',
    );
  }

  await c.query(
    `insert into agency (id, name, mark, city, currency, month_target, demo)
     values ($1, $2, $3, $4, $5, $6, true)
     on conflict (id) do update set name = excluded.name, mark = excluded.mark, city = excluded.city,
       currency = excluded.currency, month_target = excluded.month_target, office_no = null,
       trade_licence_no = null, demo = true, updated_at = now()`,
    [
      story.agency.id,
      story.agency.name,
      story.agency.mark,
      story.agency.city,
      story.agency.currency,
      demo.target?.month_reservations ?? null,
    ],
  );

  const people = [
    { id: story.ceo.id, name: story.ceo.name, role: 'ceo', title: story.ceo.title, photo: null as string | null },
    ...demo.team.map((p) => ({ id: p.id, name: p.name, role: 'agent', title: p.role, photo: p.photo ?? null })),
  ];
  let sort = 0;
  for (const p of people) {
    await c.query(
      `insert into person (id, name, role, title, photo, sort, demo) values ($1, $2, $3, $4, $5, $6, true)
       on conflict (id) do update set name = excluded.name, role = excluded.role, title = excluded.title,
         photo = excluded.photo, sort = excluded.sort, demo = true, active = true`,
      [p.id, p.name, p.role, p.title, p.photo, sort++],
    );
  }

  for (const b of demo.buyers) {
    const extra = story.buyers[b.id];
    if (!extra) throw new Error(`the story file has no entry for buyer ${b.id}`);
    await c.query(
      `insert into buyer (id, name, kind, agent_id, is_client, brief, afile_pct, photo, demo)
       values ($1, $2, $3, $4, $5, $6, $7, $8, true)`,
      [b.id, b.name, b.kind, b.agent, extra.is_client, JSON.stringify(b.brief ?? {}), extra.afile_pct, b.photo ?? null],
    );
  }

  for (const l of story.listings) {
    need(l.building_key, `listing ${l.id}`);
    await c.query(
      `insert into listing (id, building_key, name, area, unit_type, size_ft2, asking_aed, listed_on, agent_id, leads, viewings, demo)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, true)`,
      [
        l.id,
        l.building_key,
        l.name,
        l.area,
        l.unit_type,
        l.size_ft2,
        l.asking_aed,
        l.days_on_market === null ? null : dayToDate(day, -l.days_on_market),
        l.agent ?? null,
        l.leads,
        l.viewings,
      ],
    );
  }
  const listingOfDeal = new Map(story.listings.filter((l) => l.deal).map((l) => [l.deal as string, l.id]));

  for (const d of demo.deals) {
    need(d.project, `deal ${d.id}`);
    await c.query(
      `insert into deal (id, buyer_id, client_name, agent_id, building_key, listing_id, unit, price_aed, stage,
         reserved_on, last_activity, next_step, next_due, demo)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, true)`,
      [
        d.id,
        d.buyer,
        d.client ?? null,
        d.agent,
        d.project,
        listingOfDeal.get(d.id) ?? null,
        d.unit ?? null,
        story.deals[d.id]?.price_aed ?? d.price_aed ?? null,
        d.stage,
        dayToDate(day, d.reserved_on),
        dayToDate(day, d.last_activity),
        d.next_step ?? null,
        dayToDate(day, d.next_due),
      ],
    );
  }

  for (const t of demo.tasks) {
    await c.query(
      `insert into task (id, title, owner_id, due, done_on, deal_id, kind, draft, demo)
       values ($1, $2, $3, $4, $5, $6, $7, $8, true)`,
      [t.id, t.title, t.owner, dayToDate(day, t.due), dayToDate(day, t.done_on), t.deal ?? null, t.kind ?? null, t.draft ?? null],
    );
  }

  for (const m of demo.meetings) {
    if (m.project) need(m.project, `meeting ${m.id}`);
    await c.query(
      `insert into meeting (id, day, time, kind, title, agent_id, buyer_id, building_key, demo)
       values ($1, $2, $3, $4, $5, $6, $7, $8, true)`,
      [m.id, dayToDate(day, m.day), m.time ?? null, m.kind ?? null, m.title ?? null, m.agent ?? null, m.buyer ?? null, m.project ?? null],
    );
  }

  for (const g of demo.log) {
    await c.query('insert into agency_log (day, person_id, text, demo) values ($1, $2, $3, true)', [
      dayToDate(day, g.day),
      g.who,
      g.text,
    ]);
  }

  await c.query('insert into brand_kit (version, data, saved_by) values (1, $1, null)', [JSON.stringify(story.brand_kit)]);

  await c.query(
    `insert into demo_state (id, demo_day, seed_version, seeded_at, resets) values (true, $1, $2, now(), 0)
     on conflict (id) do update set demo_day = excluded.demo_day, seed_version = excluded.seed_version,
       seeded_at = now(), resets = demo_state.resets + $3`,
    [day, story.seed_version, opts.reset ? 1 : 0],
  );

  if (opts.reset) {
    await c.query(`insert into event (kind, actor_id, data, demo) values ('demo_reset', $1, '{}', true)`, [opts.by ?? null]);
  }
}

// On start: fill an empty database with the demo agency. An existing one is left as it is.
export async function seedIfEmpty(c: pg.PoolClient): Promise<boolean> {
  const has = await c.query('select 1 from demo_state limit 1');
  if (has.rowCount) return false;
  await seedDemo(c, { reset: false });
  return true;
}

// Every demo login without a PIN gets the starting one. A PIN that was changed is never touched, and a
// real person (not demo) never gets it.
export async function giveStartPin(c: pg.PoolClient): Promise<void> {
  const r = await c.query('select id from person where demo and password_hash is null');
  if (!r.rowCount) return;
  const pin = readStory().start_pin;
  for (const p of r.rows) await c.query('update person set password_hash = $2 where id = $1', [p.id, await hashPin(pin)]);
}
