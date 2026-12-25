import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { checkMedia, KIND, PUBLIC, type Brand, type Facts, type Kind, type Media } from '../shared/media';
import type { User } from './auth';
import { building, buildings } from './buildings';
import { liveListings } from './buyers';
import { config } from './config';
import { db, tx } from './db';
import { clock } from './desk';
import { engineStatus } from './engine';
import { FACE } from './faces';
import { canSeePiece, isCeo } from './policy';

// Posts, reels, brochures, listing text and market briefs: what they are made from, kept, checked, agreed and planned.
// The words and the drawing are made in the browser; every fact in them is read here.

export const media = express.Router();
const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction): void => { fn(req, res).catch(next); };
const no = (res: Response, status: number, message: string, error = 'refused') => void res.status(status).json({ error, message });
const UUID = /^[0-9a-f-]{36}$/;

const lighter = (h: string) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.65 + 255 * 0.35).toString(16).padStart(2, '0')).join('');
export async function brand(): Promise<Brand & { version: number; needs_ok: string[]; tone: string; demo: boolean }> {
  const a = (await db().query('select name, mark, office_no, trade_licence_no, demo from agency limit 1')).rows[0] ?? {};
  const r = (await db().query('select version, data from brand_kit order by version desc limit 1')).rows[0];
  const k = (r?.data ?? {}) as Record<string, unknown>;
  const s = (x: unknown) => (typeof x === 'string' && x ? x : null);
  const colour = s(k.colour) ?? '#0F766E';
  return {
    version: r?.version ?? 0, name: s(k.name) ?? a.name ?? 'Agency', mark: s(k.mark) ?? a.mark ?? 'A', logo: s(k.logo) ? '/own/' + k.logo : null, colour, on_dark: s(k.colour_on_dark) ?? lighter(colour),
    office: s(k.office_no) ?? a.office_no ?? null, trade: s(k.trade_no) ?? a.trade_licence_no ?? null, phone: s(k.phone), web: s(k.web), fee_pct: Number(k.fee_pct ?? 2), rights: (k.rights as Record<string, string>) ?? {},
    needs_ok: (k.needs_ok as string[]) ?? ['post', 'reel', 'offer'], tone: s(k.tone) ?? 'Plain', demo: !!a.demo,
  };
}

media.get('/studio/kit', wrap(async (_req, res) => { res.json({ kit: await brand() }); }));

// Where every scored building stands, for the maps. Points from the engine's own files.
let pts: Record<string, { key: string; name: string; at: [number, number] }[]> | null = null;
function points(area: string) {
  if (!pts) {
    pts = {};
    for (const [f, a] of [['creek-island-map', 'Creek Island'], ['business-bay-map', 'Business Bay'], ['jvc-map', 'JVC']] as const) {
      const file = path.join(config.dataDir, 'engine', f + '.geojson');
      if (!fs.existsSync(file)) continue;
      const g = JSON.parse(fs.readFileSync(file, 'utf8')) as { features: { geometry: { type: string; coordinates: [number, number] }; properties: Record<string, unknown> }[] };
      pts[a] = g.features.filter((x) => x.geometry?.type === 'Point').map((x) => ({ key: String(x.properties.engine_building_key ?? ''), name: String(x.properties.name ?? ''), at: x.geometry.coordinates }));
    }
  }
  return pts[area] ?? [];
}
let shore: [number, number][][] | null = null;
function outline(area: string): [number, number][][] {
  if (area !== 'Creek Island') return [];
  if (!shore) {
    const f = path.join(config.dataDir, '3d', 'creek-island', 'outline.geojson');
    const g = fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, 'utf8')) as { features: { geometry: { type: string; coordinates: unknown } }[] }) : { features: [] };
    shore = g.features.flatMap((x) => (x.geometry.type === 'Polygon' ? (x.geometry.coordinates as [number, number][][]).slice(0, 1) : x.geometry.type === 'MultiPolygon' ? (x.geometry.coordinates as [number, number][][][]).map((p) => p[0]) : []));
  }
  return shore;
}

// Everything a listing's piece is made from: the facts, the pictures, the map.
export async function sourceOf(u: User, home: string, listing: string | null, beds = '') {
  const b = building(home);
  if (!b) return null;
  const { today, demo } = await clock();
  const ls = (await liveListings()).filter((l) => l.building_key === b.key);
  const l = ls.find((x) => x.id === listing) ?? ls[0] ?? null;
  const x = l ? (await db().query(`select to_char(permit_ends, 'YYYY-MM-DD') as permit_ends, demo from listing where id = $1`, [l.id])).rows[0] : null;
  const agentId = l?.agent_id ?? (isCeo(u) ? (await db().query("select id from person where role = 'agent' and active order by sort limit 1")).rows[0]?.id : u.id);
  const a = (await db().query('select id, name, phone, photo, broker_no from person where id = $1', [agentId])).rows[0] ?? { id: u.id, name: u.name };
  const card = (await db().query("select number from licence where person_id = $1 and kind = 'broker' limit 1", [a.id])).rows[0];
  const ready = b.off_plan === false || /handed over|first ready/i.test(b.risk_note ?? '');
  const since = (b.risk_note ?? '').match(/(\d{4}-\d\d-\d\d)/)?.[1] ?? null;
  const want = beds || l?.unit_type || '2 bed';
  const row = b.units.find((q) => q.type.toLowerCase().startsWith(want.split(',')[0].trim().toLowerCase())) ?? b.units[0] ?? null;
  const facts: Facts = {
    key: b.key, listing: l?.id ?? null, name: b.name, short: b.short, area: b.area, beds: (l?.unit_type ?? row?.type ?? want).split(',')[0].trim(), size: l?.size_ft2 ?? row?.size_ft2 ?? null, price: l?.asking_aed ?? null, ours: !!l,
    ready, since: ready ? since : null, handover: l?.plan?.handover ?? b.handover, rating: b.rating, plan: l?.plan && !ready ? { stages: l.plan.stages, handover: l.plan.handover ?? b.handover, parts: l.plan.parts } : null, developer: b.developer,
    life: { places: b.life.places, schools: b.life.schools, brands: b.life.brands, beach_km: b.life.beach_km }, charge_ft2: b.charge_ft2, permit: l?.advert_permit ?? null, permit_ends: x?.permit_ends ?? null,
    answers: Object.fromEntries(Object.entries((l?.facts ?? {}) as Record<string, unknown>).filter(([k, v]) => /^[a-z]{2,20}$/.test(k) && typeof v === 'string' && v)) as Record<string, string>,
    agent: { id: a.id, name: a.name, first: String(a.name).split(' ')[0], phone: a.phone ?? null, photo: a.photo ?? null, broker: a.broker_no ?? card?.number ?? null },
    data_as_of: (engineStatus().data_as_of ?? '').slice(0, 10), today, demo: x ? !!x.demo : demo,
  };
  const own = (await db().query('select id, name, kind, by_id from picture where building_key = $1 and kind in (\'photo\',\'plan\') order by at desc', [b.key])).rows;
  const near = points(b.area);
  const lead = typeof (l?.facts as Record<string, unknown> | undefined)?.cover === 'string' ? (l?.facts as Record<string, string>).cover : null;
  return {
    facts, brand: await brand(), listings: ls.map((q) => ({ id: q.id, unit_type: q.unit_type, asking_aed: q.asking_aed, size_ft2: q.size_ft2 })),
    pics: [...own.filter((p) => p.kind === 'photo').map((p) => ({ src: '/own/' + p.id, label: 'Our photo', name: p.name, id: p.id, own: true })), ...b.pictures.map((p) => ({ src: p.src, label: p.label, name: p.name }))].sort((x, y) => Number(y.src === lead) - Number(x.src === lead)),
    plans: own.filter((p) => p.kind === 'plan').map((p) => ({ src: '/own/' + p.id, label: 'Floor plan', name: p.name, id: p.id, own: true })),
    map: { spot: near.find((p) => p.key === b.key)?.at ?? null, near, outline: outline(b.area) },
  };
}
media.get('/studio/source', wrap(async (req, res) => {
  const s = await sourceOf(req.user as User, String(req.query.home ?? ''), typeof req.query.listing === 'string' ? req.query.listing : null, String(req.query.beds ?? ''));
  if (!s) return no(res, 404, 'The engine does not know this building.', 'not_found');
  res.json(s);
}));

// What the owner told us about the home: the view, the floor, the parking, the condition.
media.post('/listing-facts/:id', wrap(async (req, res) => {
  const add = Object.fromEntries(Object.entries((req.body ?? {}) as Record<string, unknown>).filter(([k, v]) => ['view', 'floor', 'parking', 'condition', 'cover'].includes(k) && typeof v === 'string').map(([k, v]) => [k, String(v).trim().slice(0, 160)]));
  if (!Object.keys(add).length) return no(res, 400, 'Nothing to save.');
  const l = (await db().query("select agent_id from listing where id = $1 and status = 'live'", [req.params.id])).rows[0];
  if (!l) return no(res, 404, 'No such listing.', 'not_found');
  if (!isCeo(req.user as User) && l.agent_id !== (req.user as User).id) return no(res, 403, 'That listing belongs to another agent.');
  await db().query('update listing set facts = facts || $2::jsonb, updated_at = now() where id = $1', [req.params.id, JSON.stringify(add)]);
  res.json({ ok: true });
}));

// --- the agency's own pictures -------------------------------------------------------------------------

media.post('/pictures', wrap(async (req, res) => {
  const u = req.user as User;
  const { building_key, listing_id, kind, name, data, w, h } = (req.body ?? {}) as Record<string, string | undefined> & { w?: number; h?: number };
  const m = String(data ?? '').match(/^data:(image\/(?:jpeg|png|webp|svg\+xml));base64,([A-Za-z0-9+/=]+)$/);
  if (!m || m[1] === 'image/svg+xml') return no(res, 400, 'That is not a picture we can keep. Use a JPG, PNG or WebP.');
  const k = ['photo', 'plan', 'logo'].includes(String(kind)) ? String(kind) : 'photo';
  if (k === 'logo' && !isCeo(u)) return no(res, 403, 'Only the CEO changes the logo.');
  const bytes = Buffer.from(m[2], 'base64');
  const real = (bytes[0] === 0xff && bytes[1] === 0xd8) || bytes.subarray(1, 4).toString() === 'PNG' || bytes.subarray(8, 12).toString() === 'WEBP';
  if (!real) return no(res, 400, 'That file is not a picture.');
  if (bytes.length > 4_500_000) return no(res, 400, 'That picture is over 4.5 MB.');
  if (building_key && !building(building_key)) return no(res, 400, 'No such building.');
  const r = await db().query('insert into picture (building_key, listing_id, kind, name, mime, bytes, w, h, by_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id', [building_key ?? null, listing_id ?? null, k, String(name ?? 'Our photo').slice(0, 80), m[1], bytes, Number(w) || null, Number(h) || null, u.id]);
  res.json({ ok: true, id: r.rows[0].id, src: '/own/' + r.rows[0].id });
}));
media.get('/pictures', wrap(async (_req, res) => {
  res.json({ pictures: (await db().query("select id, building_key, kind, name, at from picture where kind <> 'logo' order by at desc limit 200")).rows.map((p) => ({ ...p, src: '/own/' + p.id, building: p.building_key ? building(p.building_key)?.name ?? null : null })), books: buildings().filter((b) => b.pictures.length).map((b) => ({ key: b.key, name: b.name, area: b.area, developer: b.developer, pictures: b.pictures })) });
}));
media.delete('/pictures/:id', wrap(async (req, res) => {
  const u = req.user as User;
  if (!UUID.test(req.params.id)) return no(res, 404, 'No such picture.', 'not_found');
  const r = await db().query(`delete from picture where id = $1 ${isCeo(u) ? '' : 'and by_id = $2'}`, isCeo(u) ? [req.params.id] : [req.params.id, u.id]);
  if (!r.rowCount) return no(res, 403, 'Only the person who added it, or the CEO, can delete it.');
  res.json({ ok: true });
}));
// Shown on pieces a buyer opens too, so it needs no sign-in: the address is long and random.
export async function ownPicture(id: string): Promise<{ mime: string; bytes: Buffer } | null> {
  if (!UUID.test(id)) return null;
  return (await db().query('select mime, bytes from picture where id = $1', [id])).rows[0] ?? null;
}

// --- the pieces -----------------------------------------------------------------------------------------

type Row = { id: string; kind: string; audience: string; title: string; owner_id: string; buyer_id: string | null; buyer_agent_id: string | null; status: string; data: Media; planned_on: string | null; out_on: string | null; building_keys: string[]; updated_at: string };
async function one(u: User, id: string): Promise<Row | null> {
  if (!UUID.test(id)) return null;
  const p = (await db().query(`select x.id, x.kind, x.audience, x.title, x.owner_id, x.buyer_id, b.agent_id as buyer_agent_id, x.status, x.data, to_char(x.planned_on, 'YYYY-MM-DD') as planned_on, x.out_on, x.building_keys, x.updated_at from piece x left join buyer b on b.id = x.buyer_id where x.id = $1`, [id])).rows[0] as Row | undefined;
  return p && p.kind in KIND && canSeePiece(u, p) ? p : null;
}
// The facts in a piece are read again here, so a price can't be typed in from outside.
async function clean(m: Media, k: Brand): Promise<Media | string> {
  const s = JSON.stringify(m);
  if (s.length > 120_000) return 'That piece is too big.';
  if (!(m.kind in KIND)) return 'No such kind of piece.';
  m.brand = k;
  if (m.facts?.key) {
    const b = building(m.facts.key);
    if (!b) return 'The engine does not know this building.';
    m.facts.rating = b.rating; m.facts.name = b.name; m.facts.area = b.area; m.facts.life = { places: b.life.places, schools: b.life.schools, brands: b.life.brands, beach_km: b.life.beach_km };
    if (m.facts.listing) {
      const l = (await db().query(`select asking_aed::float, size_ft2::float, advert_permit, to_char(permit_ends, 'YYYY-MM-DD') as permit_ends from listing where id = $1`, [m.facts.listing])).rows[0];
      if (l) { m.facts.price = l.asking_aed; m.facts.size = l.size_ft2 ?? m.facts.size; m.facts.permit = l.advert_permit; m.facts.permit_ends = l.permit_ends; }
    }
  }
  m.pics = (m.pics ?? []).filter((p) => /^\/(pic|ph|own|pimg)\/[\w./-]+$/.test(p.src)).slice(0, 16);
  return m;
}
// What an OK was given for: the words, the pictures, the scenes and the facts on it. The database keeps keys in its own
// order, so they are sorted before two versions are held against each other.
const sorted = (x: unknown): unknown => (Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x as object).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, sorted(v)])) : x);
const meant = (m: Media): string => { const { brand: _b, facts: f, ...rest } = m; void _b; return JSON.stringify(sorted({ ...rest, facts: f ? [f.key, f.listing, f.beds, f.price, f.size, f.rating, f.permit, f.handover] : null })); };
media.post('/media', wrap(async (req, res) => {
  const u = req.user as User;
  const k = await brand();
  const m = await clean((req.body?.data ?? {}) as Media, k);
  if (typeof m === 'string') return no(res, 400, m);
  const title = String(req.body?.title ?? KIND[m.kind as Kind]).slice(0, 160);
  const buyer = m.buyer?.id ? (await db().query('select id, agent_id from buyer where id = $1', [m.buyer.id])).rows[0] : null;
  if (buyer && !isCeo(u) && buyer.agent_id !== u.id) return no(res, 403, 'That buyer belongs to another agent.');
  const r = await db().query('insert into piece (kind, audience, title, buyer_id, listing_id, building_keys, owner_id, data) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id', [m.kind, m.kind === 'brief' || m.subject.type === 'area' || m.subject.type === 'number' ? 'market' : buyer ? 'buyer' : 'listing', title, buyer?.id ?? null, m.facts?.listing ?? null, m.facts?.key ? [m.facts.key] : [], buyer?.agent_id ?? u.id, JSON.stringify(m)]);
  await db().query('insert into event (kind, actor_id, buyer_id, piece_id) values ($1,$2,$3,$4)', ['piece_made', u.id, buyer?.id ?? null, r.rows[0].id]);
  res.json({ ok: true, id: r.rows[0].id, check: checkMedia(m) });
}));
media.get('/media/:id', wrap(async (req, res) => {
  const p = await one(req.user as User, req.params.id);
  if (!p) return no(res, 404, 'No such piece.', 'not_found');
  p.data.brand = await brand();
  const a = (await db().query('select a.status, a.note, a.decided_at, p.name as asked_by from approval a join person p on p.id = a.asked_by where a.piece_id = $1 order by a.asked_at desc limit 1', [p.id])).rows[0] ?? null;
  res.json({ piece: p, check: checkMedia(p.data), approval: a });
}));
media.patch('/media/:id', wrap(async (req, res) => {
  const p = await one(req.user as User, req.params.id);
  if (!p) return no(res, 404, 'No such piece.', 'not_found');
  if (p.status === 'waiting_ok') return no(res, 409, 'It waits for the CEO’s OK. Take it back to change it.');
  const m = await clean(req.body?.data as Media, await brand());
  if (typeof m === 'string') return no(res, 400, m);
  // A change after the OK needs a new one.
  const back = ['ok', 'planned'].includes(p.status) && PUBLIC.includes(p.kind as Kind) && meant(m) !== meant(p.data);
  await db().query("update piece set data = $2, title = $3, updated_at = now(), status = case when $4 or status = 'put_away' then 'draft' else status end where id = $1", [p.id, JSON.stringify(m), String(req.body?.title ?? p.title).slice(0, 160), back]);
  res.json({ ok: true, check: checkMedia(m), status: back ? 'draft' : p.status });
}));
media.post('/media/:id/ask', wrap(async (req, res) => {
  const u = req.user as User;
  const p = await one(u, req.params.id);
  if (!p) return no(res, 404, 'No such piece.', 'not_found');
  const c = checkMedia({ ...p.data, brand: await brand() });
  if (c.hold.length) return no(res, 409, c.hold[0], 'held');
  if (p.status === 'waiting_ok') return no(res, 409, 'It already waits for the CEO’s OK.');
  if (isCeo(u)) {
    await db().query("update piece set status = case when planned_on is null then 'ok' else 'planned' end, updated_at = now() where id = $1", [p.id]);
    await db().query('insert into event (kind, actor_id, piece_id) values ($1,$2,$3)', ['ok_given', u.id, p.id]);
    return res.json({ ok: true, status: 'ok' });
  }
  await tx(async (t) => {
    await t.query("update piece set status = 'waiting_ok', updated_at = now() where id = $1", [p.id]);
    await t.query('insert into approval (piece_id, asked_by) values ($1,$2)', [p.id, u.id]);
    await t.query('insert into event (kind, actor_id, piece_id) values ($1,$2,$3)', ['ok_asked', u.id, p.id]);
  });
  res.json({ ok: true, status: 'waiting_ok' });
}));
media.post('/media/:id/plan', wrap(async (req, res) => {
  const p = await one(req.user as User, req.params.id);
  if (!p) return no(res, 404, 'No such piece.', 'not_found');
  const d = req.body?.on;
  if (d !== null && !/^\d{4}-\d\d-\d\d$/.test(String(d))) return no(res, 400, 'Pick a day.');
  await db().query("update piece set planned_on = $2, updated_at = now(), status = case when status = 'ok' and $2::date is not null then 'planned' when status = 'planned' and $2::date is null then 'ok' else status end where id = $1", [p.id, d]);
  res.json({ ok: true });
}));
media.post('/media/:id/posted', wrap(async (req, res) => {
  const u = req.user as User;
  const p = await one(u, req.params.id);
  if (!p) return no(res, 404, 'No such piece.', 'not_found');
  if (PUBLIC.includes(p.kind as Kind) && !['ok', 'planned', 'posted'].includes(p.status)) return no(res, 409, 'It needs the CEO’s OK before it goes out.');
  await db().query("update piece set status = 'posted', out_on = now(), updated_at = now() where id = $1", [p.id]);
  await db().query('insert into event (kind, actor_id, piece_id, data) values ($1,$2,$3,$4)', ['posted', u.id, p.id, JSON.stringify({ where: String(req.body?.where ?? '').slice(0, 60) })]);
  res.json({ ok: true });
}));

// A market brief goes only to people who said yes to news. Each gets a page of their own, with their area first.
media.post('/media/:id/send', wrap(async (req, res) => {
  const u = req.user as User;
  const p = await one(u, req.params.id);
  if (!p || p.kind !== 'brief') return no(res, 404, 'No such brief.', 'not_found');
  const c = checkMedia(p.data);
  if (c.hold.length) return no(res, 409, c.hold[0], 'held');
  const ids = ((req.body?.buyers ?? []) as unknown[]).map(String).slice(0, 200);
  const k = await brand();
  const rows = (await db().query('select b.id, b.name, b.agent_id, b.news_ok, b.phone, b.brief, a.name as agent, a.phone as agent_phone, a.photo from buyer b join person a on a.id = b.agent_id where b.id = any($1)', [ids])).rows.filter((b) => b.news_ok === true && (isCeo(u) || b.agent_id === u.id));
  if (!rows.length) return no(res, 400, 'None of these people said yes to news.');
  const out: { buyer: string; name: string; phone: string | null; token: string; agent: string }[] = [];
  await tx(async (t) => {
    for (const b of rows) {
      const area = ((b.brief?.areas ?? []) as string[]).map((x) => (/Jumeirah Village/.test(x) ? 'JVC' : x))[0] ?? null;
      const frozen = { kind: 'brief', media: { ...p.data, brand: k }, first: String(b.name).split(' ')[0], area, buyer: { id: b.id, first: String(b.name).split(' ')[0], name: b.name, missing: [] }, agent: { id: b.agent_id, name: b.agent, first: String(b.agent).split(' ')[0], phone: b.agent_phone, photo: FACE[b.agent_id] ? `/pic/${FACE[b.agent_id]}.jpg` : null }, agency: { name: k.name, mark: k.mark, colour: k.colour, colour_dark: k.on_dark }, homes: [{ name: 'Market brief' }], viewing: null };
      const x = await t.query("insert into piece (kind, audience, title, buyer_id, owner_id, status, data) values ('brief','buyer',$1,$2,$3,'sent',$4) returning id", [`Market brief for ${b.name}`, b.id, b.agent_id, JSON.stringify({ ...p.data, buyer: { id: b.id, name: b.name } })]);
      const token = crypto.randomBytes(18).toString('base64url');
      const v = await t.query("insert into piece_version (piece_id, version, frozen, sent_by, channel, share_token) values ($1,1,$2,$3,'whatsapp',$4) returning id", [x.rows[0].id, JSON.stringify(frozen), u.id, token]);
      await t.query("insert into event (kind, actor_id, buyer_id, piece_id, version_id, data) values ('sent',$1,$2,$3,$4,'{\"channel\":\"whatsapp\",\"version\":1}')", [u.id, b.id, x.rows[0].id, v.rows[0].id]);
      out.push({ buyer: b.id, name: b.name, phone: b.phone, token, agent: String(b.agent).split(' ')[0] });
    }
    await t.query("update piece set status = 'sent', updated_at = now() where id = $1", [p.id]);
  });
  res.json({ ok: true, sent: out });
}));
