import { createHash } from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { agents, alerts, buyer, drafts, first, full, gap, openDeals, person, picks, short, type Desk } from '../shared/desk';
import { meterIn } from '../shared/meters';
import { AiError, aiState, talk } from './ai';
import { about, INSIDE, LINK, list, obj, outside, PROMISE, reader, RULES, S, str, strangers, TOOLS, desk as deskFor } from './ask';
import type { User } from './auth';
import { building, buildings } from './buildings';
import { db, tx } from './db';
import { buyerFacts, listFacts, marketFacts, overview } from './facts';
import { canOpenDesk } from './policy';

// Today.ai, the right hand: nobody asks it anything. It reads the whole company, puts together what no single page shows,
// and says at most five things to do first, each with the records behind it and one action that is ready. It only reads:
// the person approves, changes or skips. The lists by rule stay under it, so a date is never missed because it said nothing.

export const review = express.Router();
const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction): void => { fn(req, res).catch(next); };
const no = (res: Response, status: number, message: string) => void res.status(status).json({ error: 'refused', message });

export const MOST = 5;
const GAP_MIN = 10; // by itself it reads again at most every ten minutes
const DAY_MOST = 12; // and at most twelve times a day. “Read again” is the person’s own wish: only the spending limit stops it
const SECONDS = 200;

// --- what it answers with ---------------------------------------------------------------------------------

const KINDS = ['message', 'price', 'job', 'task', 'meeting', 'step', 'open'] as const;
export type Do =
  | { kind: 'message'; buyer: string; channel: 'WhatsApp' | 'Email'; text: string }
  | { kind: 'price'; listing: string; aed: number }
  | { kind: 'job'; home: string; listing: string | null; buyers: string[]; agent: string | null }
  | { kind: 'task'; title: string; agent: string; day: string; deal: string | null }
  | { kind: 'meeting'; buyer: string; home: string | null; what: string; day: string }
  | { kind: 'step'; deal: string; title: string; day: string }
  | { kind: 'open'; to: string };
// One line for a page of the Desk. Its key holds the page and the record it speaks of: line:finance|buyer:fatima.
export const PAGES = ['hq', 'buyers', 'deals', 'listings', 'team', 'finance', 'licences'] as const;
export type Line = { key: string; page: string; text: string; open: string | null; do: Do | null; stamp: string };
export type Thing = { key: string; about: string; title: string; why: { text: string; open: string | null }[]; so: string; by: string | null; do: Do; stamp: string };

const ACTION = obj({ kind: { type: 'string', enum: [...KINDS] }, buyer: str, deal: str, listing: str, home: str, buyers: list, agent: str, aed: { type: 'number' }, day: str, title: str, channel: { type: 'string', enum: ['WhatsApp', 'Email'] }, text: str });
const SHAPE = obj({
  things: { type: 'array', items: obj({ about: str, title: str, why: { type: 'array', items: obj({ fact: str, open: str }) }, so: str, by: str, action: ACTION }) },
  pages: { type: 'array', items: obj({ page: { type: 'string', enum: [...PAGES] }, line: str, open: str, action: ACTION }) },
});

const ROLE = `YOU ARE TODAY.AI, the right hand of the CEO. Nobody asked you a question. You have read the whole company, and you tell the CEO what to do first today, and why. You speak to the CEO as "you".

WHAT YOU LOOK FOR
- What no single page shows: two or three facts from different records that together change what should be done. A paper that ends and the listing it belongs to. What a buyer said and what that buyer is about to do. What someone can pay and what the home costs. An agent's own numbers and the people waiting for that agent. Money that is owed and the deal behind it.
- What gets worse when it waits, and what cannot be undone: a signature, a payment, a date.
- What is open only now.
- The Desk already lists single late things by rule: they stand under WHAT THE DESK ALREADY SAYS. Do not repeat one as it is. Take one only when you can say more: why it matters, what else hangs on it, or that the usual next step is the wrong one.

HOW YOU CHOOSE
- At most ${MOST} things, the most important first. Fewer when fewer matter. Never fill the list.
- First what cannot be undone, then money, then people who wait.
- Each is about a different person, home or deal, and each is something the CEO can do or hand to someone today.
- What stands under ALREADY HANDLED was done or skipped by the CEO. Leave it out unless something new happened to it.
- Read with the tools what you still need before you write: a home's facts, the homes that match a wish, a sum. A home you suggest to a buyer has to meet what that buyer asked for.
- Be sure of the direction of every number: more or less, over or under, before or after. Check it against the line you read.

EACH THING
- about: the id of the one record it is about: buyer:…, deal:…, listing:…, agent:<first name>, or page:finance, page:licences, page:team. For a buyer with a deal, use the buyer.
- title: the advice itself, one sentence that starts with a verb, at most 14 words, without a full stop. It names the person or the home. It is what you would say if you had one sentence.
- why: 2 or 3 facts. Each is one sentence of at most 18 words that stands on its own, taken from one record, with its number as you read it. open is the id of the record it comes from (buyer:…, deal:…, listing:…, home:…, page:finance, page:licences, page:team, page:calendar, page:replies). Facts only, no advice here.
- so: one sentence of at most 22 words: what the facts mean together, and why this is better than the obvious step. No new number here.
- by: the last day it still helps, as YYYY-MM-DD, or empty.
- A count of days, leads, viewings or minutes is written as you read it. If you did not read the count, give the date instead. Never count yourself.

THE ACTION: the one next step, ready to use. Fill only the fields its kind needs and leave the others empty ("" or 0 or []).
- message: words to a buyer, ready to send. Needs buyer, channel (what the buyer prefers) and text. The text greets by first name, is short, leads with what helps the buyer, holds one question at the end, and is signed with nothing. It never tells the buyer our own reading of the buyer, another client's business or what we would offer.
- price: a new asking price for one of our listings. Needs listing and aed, a price you read (the fair price, as a rule).
- job: give one home and the buyers it fits to an agent, who shows it to them. Needs home, buyers and agent (first name). Only for buyers who are with the CEO, so with nobody yet, or with that same agent. When a home fits buyers whom nobody has called, this is the action, not a task: the home and the buyers go to the agent in one step.
- task: something a person of the team has to do. Needs title (what exactly, at most 14 words), agent (first name) and day.
- meeting: a time to book with a buyer. Needs buyer, title (one word: Call, Viewing, Meeting or Signing), day, and home if it is about one.
- step: a new next step for a deal whose own next step is late or missing. It replaces what stands there, so never on a deal that still has a signing, a payment or a viewing ahead. Needs deal, title and day.
- open: when it needs the CEO's own eyes first. Put the id in title.
Days are YYYY-MM-DD, today or later.

ONE LINE FOR EACH PAGE: under "pages", one for each of these seven. It is the one thing the CEO should know when that page opens and that the page does not say by itself.
- hq: the whole company: is the month safe, and which one deal, person or home decides it now. Name it: a line that only says how the month stands is of no use. buyers: who needs a person now, or whom we know too little about. deals: which deal is in danger, or which one can close. listings: what to do with our homes, their price, their adverts, their agents. team: who needs help, who has room, what sits with one person. finance: money that is late, not billed, or at risk, and what hangs on it. licences: a card, a permit or a paper that ends, or is missing, and what stops when it does.
- line: one sentence of at most 26 words. First the fact with its number, then what to do about it. It names the person or the home.
- Every page stands for itself: seven different matters where you can. Do not say one of the five things again in other words, unless nothing else on that page comes close.
- open: the id of the record it is mainly about. For a sum of many records: page:finance, page:team or another page.
- action: as above, the one next step for this line. When there is none, kind is open and title is the id of the record.`;

// --- what it reads ------------------------------------------------------------------------------------------

// In one piece, so it can see across the pages. The buyers' files last: they are the longest.
export function company(d: Desk, handled: string[]): string[] {
  const seen = [...d.buyers].sort((a, b) => Number(openDeals(d).some((x) => x.buyer_id === b.id)) - Number(openDeals(d).some((x) => x.buyer_id === a.id)) || (b.enquired_on ?? '').localeCompare(a.enquired_on ?? '')).slice(0, 40);
  const rule = alerts(d).filter((a) => a.kind !== 'market').map((a) => `${a.title}. ${a.sub}.`);
  return [
    overview(d),
    `THE TEAM, this month:\n${listFacts(d, 'team')}`,
    `THE CALENDAR AND THE TASKS:\n${listFacts(d, 'calendar')}`,
    `THE MONEY:\n${listFacts(d, 'money')}`,
    `PAPERS, permits and broker cards:\n${listFacts(d, 'papers')}`,
    `THE MARKET:\n${marketFacts(d)}`,
    `WHAT THE DESK ALREADY SAYS, by rule:\n${[...rule, ...drafts(d).map((x) => `A message to ${x.to} is written: ${x.title}. ${x.why}.`)].join('\n').replace(/\.\.(?!\.)/g, '.')}`,
    `ALREADY HANDLED:\n${handled.join('\n') || 'Nothing yet.'}`,
    ...seen.map((b) => buyerFacts(d, b.id) ?? ''),
  ].filter(Boolean);
}

// --- the fingerprints -----------------------------------------------------------------------------------------

const EDITION = 2; // a new shape of the list: what was read before counts as old
const hash = (x: unknown) => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 16);
const LOUD = ['question', 'viewing', 'reply', 'changed'];
// The important things only: a new buyer, what a buyer says, a deal that moves, a price, a paper, money. Not every click.
export function markOf(d: Desk): string {
  return hash([
    EDITION, d.today, d.engine.data_as_of,
    d.buyers.map((b) => [b.id, b.limit_aed, b.brief, b.blockers.map((x) => [x.id, x.status])]),
    d.deals.map((x) => [x.id, x.stage, x.price_aed, x.offers.length, x.lost_on]),
    d.listings.map((l) => [l.id, l.asking_aed, l.permit_ends]),
    d.opens.filter((o) => LOUD.includes(o.kind)).map((o) => o.id),
    d.invoices.map((i) => [i.id, i.status, i.due_on]),
    d.licences.map((l) => [l.id, l.ends_on]),
  ]);
}
// One record as it stands. A message that went out does not count: it is what the CEO did about it.
export function stampOf(d: Desk, key: string): string {
  if (key.startsWith('line:')) return stampOf(d, key.slice(key.indexOf('|') + 1));
  const [k, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
  const deals = (f: (x: Desk['deals'][number]) => boolean) => d.deals.filter(f).map((x) => [x.id, x.stage, x.price_aed, x.agent_id, x.next_step, x.next_due, x.offers.length, x.lost_on]);
  if (k === 'buyer') { const b = buyer(d, id); return hash([b?.agent_id, b?.limit_aed, b?.brief, b?.blockers.map((x) => [x.id, x.status]), deals((x) => x.buyer_id === id), d.opens.filter((o) => o.buyer_id === id && LOUD.includes(o.kind)).map((o) => o.id), d.touches.filter((t) => t.buyer_id === id && ['call', 'meeting', 'viewing', 'note', 'holmes'].includes(t.kind)).map((t) => t.id)]); }
  if (k === 'deal') return hash(deals((x) => x.id === id));
  if (k === 'listing') { const l = d.listings.find((x) => x.id === id); return hash([l?.asking_aed, l?.agent_id, l?.permit_ends, l?.leads, l?.viewings, l?.offers]); }
  if (k === 'person') return hash([deals((x) => x.agent_id === id), d.licences.filter((l) => l.person_id === id).map((l) => l.ends_on)]);
  if (id === 'team') return hash([deals(() => true), d.people.map((p) => [p.id, p.month_target])]);
  if (id === 'licences') return hash([d.licences.map((l) => [l.id, l.ends_on]), d.listings.map((l) => [l.id, l.permit_ends])]);
  if (id === 'finance') return hash([d.invoices.map((i) => [i.id, i.status, i.due_on, i.amount]), d.deals.map((x) => [x.id, x.stage, x.price_aed])]);
  return markOf(d);
}
const there = (d: Desk, key: string): boolean => {
  if (key.startsWith('line:')) return there(d, key.slice(key.indexOf('|') + 1));
  const id = key.slice(key.indexOf(':') + 1);
  return key.startsWith('buyer:') ? !!buyer(d, id) : key.startsWith('deal:') ? openDeals(d).some((x) => x.id === id) : key.startsWith('listing:') ? d.listings.some((l) => l.id === id) : key.startsWith('person:') ? !!person(d, id) : key.startsWith('page:');
};

// --- the check ------------------------------------------------------------------------------------------------

const bare = (v: unknown) => S(v, 90).replace(/^\[|\]$/g, '').trim();
const words = (s: string) => s.replace(/\s*\[(?:buyer|deal|home|project|listing|page|agent):[^\]]*\]/g, '').replace(/\*\*|^#+\s|`/g, '').trim();
const mate = (d: Desk, v: unknown) => { const q = bare(v).replace(/^agent:/, '').toLowerCase(); return q ? agents(d).find((p) => p.id === q || p.name.toLowerCase() === q || first(p.name).toLowerCase() === q) ?? null : null; };
const PAGE = ['finance', 'licences', 'team', 'calendar', 'replies', 'deals', 'listings', 'market'];
// An id as it writes it, turned into one the Desk can open. Nothing it made up comes through.
export function idOf(d: Desk, v: unknown): string | null {
  const s = bare(v), i = s.indexOf(':'), k = i > 0 ? s.slice(0, i) : '', id = s.slice(i + 1);
  if (k === 'buyer') return buyer(d, id) ? s : null;
  if (k === 'deal') return d.deals.some((x) => x.id === id) ? s : null;
  if (k === 'listing') return d.listings.some((l) => l.id === id) ? s : null;
  if (k === 'home') return building(id) ? s : null;
  if (k === 'agent' || k === 'person') { const p = mate(d, id); return p ? 'person:' + p.id : null; }
  if (k === 'page') return PAGE.includes(id) ? s : null;
  return null;
}
// One record has one key, however it is pointed at: a deal of a buyer is that buyer's, a home of ours is our listing.
function keyOf(d: Desk, id: string | null): string | null {
  if (!id) return null;
  const x = id.startsWith('deal:') ? d.deals.find((q) => 'deal:' + q.id === id) : null;
  if (x) return x.buyer_id ? 'buyer:' + x.buyer_id : id;
  if (id.startsWith('home:')) { const l = d.listings.find((q) => 'home:' + q.building_key === id); return l ? 'listing:' + l.id : null; }
  return id;
}

const UNIT = /(?<!\bof )\b(\d{1,3}) (day|lead|viewing|offer|minute|month|deal|reservation|sale)s?\b/gi;
const OF = /\b(\d{1,3}) of (?:the |all |its |our )?(\d{1,3})\b/gi;
// Small counts slip through the check of the big numbers. Here they have to stand in a line that was read, with the same word.
export function counts(text: string, read: string[]): string[] {
  const lines = read.flatMap((r) => r.split('\n')), out: string[] = [];
  for (const m of text.matchAll(UNIT)) if (!lines.some((l) => new RegExp(`\\b${m[1]}\\b[^.;,]{0,24}\\b${m[2]}`, 'i').test(l))) out.push(m[0]);
  for (const m of text.matchAll(OF)) if (!lines.some((l) => new RegExp(`\\b${m[1]}\\b`).test(l) && new RegExp(`\\b${m[2]}\\b`).test(l))) out.push(m[0]);
  return out;
}
// Who a sentence speaks of: whom it names, or else the record it was taken from.
type Who = { names: string[]; ids: string[] };
function whoIn(d: Desk, text: string): Who {
  const w: Who = { names: [], ids: [] };
  for (const k of about(d, text)) { const n = k.startsWith('buyer:') ? buyer(d, k.slice(6))?.name : building(k)?.name; if (n) { w.names.push(n); w.ids.push(k); } }
  for (const p of agents(d)) if (new RegExp(`\\b${first(p.name)}\\b`).test(text)) { w.names.push(p.name); w.ids.push('person:' + p.id); }
  for (const p of new Set(d.invoices.map((i) => i.payer))) if (text.includes(p)) { w.names.push(p); w.ids.push('payer:' + p); }
  return w;
}
function whoOf(d: Desk, id: string | null): Who {
  const w: Who = { names: [], ids: [] }, add = (n: string | null | undefined, i: string) => { if (n) { w.names.push(n); w.ids.push(i); } };
  if (!id) return w;
  const v = id.slice(id.indexOf(':') + 1);
  if (id.startsWith('buyer:')) { add(buyer(d, v)?.name, id); for (const x of openDeals(d).filter((q) => q.buyer_id === v)) add(building(x.building_key)?.name, x.building_key); }
  else if (id.startsWith('deal:')) { const x = d.deals.find((q) => q.id === v); add(x?.name, x?.buyer_id ? 'buyer:' + x.buyer_id : id); add(building(x?.building_key ?? '')?.name, x?.building_key ?? ''); }
  else if (id.startsWith('listing:')) { const l = d.listings.find((q) => q.id === v); add(building(l?.building_key ?? '')?.name ?? l?.name, l?.building_key ?? id); }
  else if (id.startsWith('home:')) add(building(v)?.name, v);
  else if (id.startsWith('person:')) add(person(d, v)?.name, id);
  return w;
}
// The lines that were read about them: those that name them, and all that stand under their own head.
function linesOf(w: Who, read: string[]): string[] {
  return read.flatMap((r) => { const l = r.split('\n'), own = w.ids.some((i) => l[0].startsWith(`[${i}]`) || l[0].startsWith(`[home:${i}]`)); return own ? l : l.filter((x) => w.names.some((n) => x.includes(n))); });
}
// What is wrong with a sentence, or nothing. Its numbers have to stand in a line about the same home or person.
// `wide`, for the line of a page: it may set one deal beside the month's own totals.
const TOTALS = /^(?:[A-Z][a-z]+: \d+ reservations of|This year: |Owed to us: )/;
export function wrongIn(d: Desk, text: string, read: string[], from: string | null = null, wide = false): string | null {
  const named = whoIn(d, text), its = whoOf(d, from);
  // Naming the agent who does it says nothing of whose number it is: the record it comes from counts too.
  const w = !named.names.length ? its : named.ids.every((i) => i.startsWith('person:')) && from && !from.startsWith('person:') ? { names: [...its.names, ...named.names], ids: [...its.ids, ...named.ids] } : named;
  const totals = wide ? read.flatMap((r) => r.split('\n')).filter((l) => TOTALS.test(l)) : [];
  const about = w.names.length ? [[...linesOf(w, read), ...totals].join('\n')] : read;
  // A sentence that names a home is read with that home's lines. One that names only people is read with all that stands in their files.
  const homes = named.ids.some((i) => !/^(person|payer|buyer):/.test(i));
  const plain = named.names.reduce((t, n) => t.split(first(n)).join(''), text);
  const n = [...(homes ? strangers(d, text, read) : strangers(d, plain, about)), ...counts(text, about)];
  if (n.length) return `${[...new Set(n)].map((x) => `“${x}”`).join(', ')} ${n.length > 1 ? 'are' : 'is'} in no line you read about ${w.names[0] ?? 'this'}`;
  // What a buyer asked (“whether prices will fall”) is no promise of ours.
  const own = /\bask(?:s|ed)?\b/i.test(text) ? text.replace(/\b(?:whether|if)\b[^.;,]*/gi, '') : text, p = own.match(PROMISE) ?? text.match(INSIDE);
  if (p) return PROMISE.test(p[0]) ? `“${p[0]}” reads like a forecast or a promise` : `“${p[0]}” is not for this list`;
  if (meterIn(text)) return 'it holds a market meter';
  return LINK.test(text) ? 'it holds an address or a phone number' : null;
}

type Raw = { about: string | null; title: string; why: { text: string; open: string | null }[]; so: string; by: string | null; act: Record<string, unknown> };
const dayOf = (d: Desk, v: unknown) => { const s = S(v, 10); return /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && gap(s, d.today) >= 0 && gap(s, d.today) <= 180 ? s : null; };
function rawOf(d: Desk, x: Record<string, unknown>): Raw[] {
  return (Array.isArray(x.things) ? (x.things as Record<string, unknown>[]) : []).slice(0, MOST + 2).map((t) => ({
    about: idOf(d, t.about), title: words(S(t.title, 200)).replace(/(?<! [A-Z])\.$/, ''),
    why: (Array.isArray(t.why) ? (t.why as Record<string, unknown>[]) : []).map((w) => ({ text: words(S(w.fact, 260)), open: idOf(d, w.open) })).filter((w) => w.text).slice(0, 3),
    so: words(S(t.so, 300)), by: dayOf(d, t.by), act: (t.action ?? {}) as Record<string, unknown>,
  }));
}
type RawLine = { page: string; text: string; open: string | null; act: Record<string, unknown> };
function linesIn(d: Desk, x: Record<string, unknown>): RawLine[] {
  return (Array.isArray(x.pages) ? (x.pages as Record<string, unknown>[]) : []).slice(0, 12).map((t) => ({ page: S(t.page, 20), text: words(S(t.line, 320)), open: idOf(d, t.open), act: (t.action ?? {}) as Record<string, unknown> }));
}
// The action, made of records that exist. A string back says what is wrong with it.
export function actionOf(d: Desk, r: { about: string | null; act: Record<string, unknown> }, read: string[]): Do | string {
  const a = r.act, kind = S(a.kind, 20), day = dayOf(d, a.day), title = words(S(a.title, 200));
  const by = buyer(d, bare(a.buyer).replace(/^buyer:/, '')), deal = d.deals.find((x) => x.id === bare(a.deal).replace(/^deal:/, '')) ?? null, l = d.listings.find((x) => x.id === bare(a.listing).replace(/^listing:/, '')) ?? null;
  const key = bare(a.home).replace(/^home:/, ''), h = key ? building(key) : null, who = mate(d, a.agent);
  if (kind === 'message') {
    const text = words(S(a.text, 3000));
    if (!by) return 'the message needs the id of the buyer who reads it';
    if (!text) return 'the message has no text';
    const w = outside(d, text, by, read);
    return w ? `the message can’t go out like this: ${w}` : { kind, buyer: by.id, channel: a.channel === 'Email' ? 'Email' : 'WhatsApp', text };
  }
  if (kind === 'price') {
    const aed = Number(a.aed);
    if (!l) return 'the price needs the id of one of our listings';
    if (!(aed > 1e5 && aed < 1e10)) return 'the price needs aed, the new price';
    if (Math.abs(aed - l.asking_aed) < 1) return 'that is the price it asks already';
    return strangers(d, `${l.name} AED ${Math.round(aed).toLocaleString('en-US')}`, read).length && strangers(d, `${l.name} AED ${(aed / 1e6).toFixed(2)}M`, read).length ? 'the new price is in no line you read about that listing' : { kind, listing: l.id, aed: Math.round(aed) };
  }
  if (kind === 'job') {
    const ids = [...new Set((Array.isArray(a.buyers) ? a.buyers : []).map((x) => bare(x).replace(/^buyer:/, '')))].filter((x) => buyer(d, x));
    if (!h) return 'the job needs the id of the home';
    if (!ids.length) return 'the job needs the buyers';
    const off = ids.filter((id) => { const b = buyer(d, id)!; return !picks(d, b).some((f) => f.key === h.key && full(f)); });
    if (off.length) return `${h.name} does not meet all that ${off.map((id) => buyer(d, id)?.name).join(', ')} asked for`;
    const held = ids.find((id) => { const o = person(d, buyer(d, id)?.agent_id); return o?.role !== 'ceo' && o?.id !== who?.id; });
    if (held) return `${buyer(d, held)?.name} is with ${person(d, buyer(d, held)?.agent_id)?.name}, so the job can only go there`;
    return { kind, home: h.key, listing: d.listings.find((x) => x.building_key === h.key)?.id ?? null, buyers: ids, agent: who?.id ?? null };
  }
  if (kind === 'task') return !title ? 'the task needs a title' : !who ? 'the task needs the first name of the agent who does it' : wrongIn(d, title, read, r.about) ?? { kind, title: title.replace(/(?<! [A-Z])\.$/, ''), agent: who.id, day: day ?? d.today, deal: deal?.id ?? null };
  if (kind === 'meeting') return !by ? 'the meeting needs the id of the buyer' : { kind, buyer: by.id, home: h?.key ?? null, what: (title.match(/call|viewing|meeting|signing/i)?.[0] ?? 'call').toLowerCase(), day: day ?? d.today };
  if (kind === 'step' && deal?.next_step && deal.next_due && gap(deal.next_due, d.today) >= 0) return `“${deal.next_step}” on ${short(deal.next_due)} still stands on that deal and the step would wipe it out: use a message, a meeting or a task`;
  if (kind === 'step') return !deal || deal.stage === 'closed' || deal.lost_on ? 'the step needs the id of an open deal' : !title ? 'the step needs a title' : wrongIn(d, title, read, 'deal:' + deal.id) ?? { kind, deal: deal.id, title: title.replace(/(?<! [A-Z])\.$/, ''), day: day ?? d.today };
  const to = idOf(d, a.title) ?? r.about;
  return to ? { kind: 'open', to } : 'open needs an id in title';
}
// A fact from a page (Licences, Finance) is about whom the thing is about.
const source = (open: string | null, about: string | null) => (open && !open.startsWith('page:') ? open : about?.startsWith('page:') ? null : about);
export function faults(d: Desk, l: Raw[], read: string[]): string[] {
  const out: string[] = [], keys = new Set<string>();
  l.forEach((r, i) => {
    const say = (s: string) => out.push(`Thing ${i + 1}${r.title ? ` (“${r.title.slice(0, 60)}”)` : ''}: ${s}.`);
    const key = keyOf(d, r.about);
    if (!key) say('about is not an id of a record you read');
    else if (keys.has(key)) say('it is about the same record as one before it: put them together');
    else keys.add(key);
    if (!r.title) say('it has no title');
    for (const [t, from] of [[r.title, r.about], ...r.why.map((w) => [w.text, source(w.open, r.about)]), [r.so, r.about]] as [string, string | null][]) { const w = t && wrongIn(d, t, read, from); if (w) say(`${w} (in: “${t.slice(0, 90)}”)`); }
    if (!r.why.length) say('it gives no fact');
    const a = actionOf(d, r, read);
    if (typeof a === 'string') say(a);
  });
  if (l.length > MOST) out.push(`At most ${MOST} things.`);
  return out;
}
export function faultsOfPages(d: Desk, l: RawLine[], read: string[]): string[] {
  const out: string[] = [];
  for (const p of PAGES) {
    const r = l.find((x) => x.page === p), say = (s: string) => out.push(`Page ${p}: ${s}.`);
    if (!r?.text) { say('its line is missing'); continue; }
    const w = wrongIn(d, r.text, read, source(r.open, null), true);
    if (w) say(`${w} (in: “${r.text.slice(0, 110)}”)`);
    const a = actionOf(d, { about: r.open ?? 'page:' + p, act: r.act }, read);
    if (typeof a === 'string') say(a);
  }
  return out;
}
export function keepPages(d: Desk, l: RawLine[], read: string[]): Line[] {
  const out: Line[] = [];
  for (const page of PAGES) {
    const r = l.find((x) => x.page === page && x.text);
    if (!r || wrongIn(d, r.text, read, source(r.open, null), true)) continue;
    const a = actionOf(d, { about: r.open ?? 'page:' + page, act: r.act }, read), go: Do | null = typeof a === 'string' ? (r.open ? { kind: 'open', to: r.open } : null) : a;
    const key = `line:${page}|${keyOf(d, r.open) ?? 'page:' + page}`;
    out.push({ key, page, text: r.text, open: r.open, do: go?.kind === 'open' && go.to === 'page:' + page ? null : go, stamp: stampOf(d, key) });
  }
  return out;
}
// After the second try: what is still wrong goes. A thing without a true title or a true fact goes whole; an action that does
// not hold becomes a way to the record.
export function keep(d: Desk, l: Raw[], read: string[]): Thing[] {
  const out: Thing[] = [];
  for (const r of l) {
    const key = keyOf(d, r.about);
    if (!key || !there(d, key) || out.some((x) => x.key === key) || !r.title || wrongIn(d, r.title, read, r.about)) continue;
    const why = r.why.filter((w) => !wrongIn(d, w.text, read, source(w.open, r.about)));
    if (!why.length) continue;
    const a = actionOf(d, r, read);
    out.push({ key, about: r.about as string, title: r.title, why, so: r.so && !wrongIn(d, r.so, read, r.about) ? r.so : '', by: r.by, do: typeof a === 'string' ? { kind: 'open', to: r.about as string } : a, stamp: stampOf(d, key) });
    if (out.length === MOST) break;
  }
  return out;
}

// --- reading ----------------------------------------------------------------------------------------------------

type Act = { key: string; title: string; how: string; stamp: string; review_id: string; at: Date };
const acts = async (who: string): Promise<Act[]> => (await db().query('select key, title, how, stamp, review_id, at from review_act where person_id = $1 order by at desc limit 60', [who])).rows;
const standing = (d: Desk, a: Act) => there(d, a.key) && stampOf(d, a.key) === a.stamp;

// One reading: what it is given, what it says, what was sent back, what is left of it.
export async function think(u: User, d: Desk, past: string[], tell?: (what: string, x: unknown) => void): Promise<{ things: Thing[]; pages: Line[] }> {
  const facts = company(d, past), seen = [...facts];
  const { run } = reader(d, seen);
  const got = await talk({
    person: u.id, lane: 'review', place: 'review', seconds: SECONDS, effort: 'medium', max: 14_000,
    system: [RULES + '\n\n' + ROLE, facts.join('\n\n')], tools: TOOLS, schema: SHAPE,
    run: (name, input) => { tell?.('looked up', { name, input }); return run(name, input); },
    turns: [{ role: 'user', content: `It is ${d.now} on ${short(d.today, true)}. What should I do first today?` }],
    judge: (x) => { const w = [...faults(d, rawOf(d, x), seen), ...faultsOfPages(d, linesIn(d, x), seen)]; tell?.('said', x); if (w.length) tell?.('sent back', w); return w.length ? `${w.join('\n')}\nPut these right and give the whole list again. What you cannot put right, leave out.` : null; },
  });
  tell?.('at the end', got);
  return { things: keep(d, rawOf(d, got), seen), pages: keepPages(d, linesIn(d, got), seen) };
}
async function read(u: User, d: Desk, id: string): Promise<void> {
  let ended = 'ok', got: { things: Thing[]; pages: Line[] } = { things: [], pages: [] };
  try {
    got = await think(u, d, (await acts(u.id)).filter((a) => standing(d, a)).slice(0, 15).map((a) => `${a.how === 'done' ? 'Done' : 'Skipped'}: [${a.key}] ${a.title}.`));
  } catch (e) {
    ended = e instanceof AiError ? e.why : 'error';
    if (!(e instanceof AiError)) console.error('[review]', (e as Error).message);
  }
  await db().query('update review set items = $2, pages = $3, ended = $4 where id = $1', [id, JSON.stringify(got.things), JSON.stringify(got.pages), ended]);
}

let now: Promise<void> | null = null;
type Row = { id: string; at: Date; day: string; mark: string; why: string; read: Record<string, number>; items: Thing[]; pages: Line[]; ended: string | null };
const rows = async (): Promise<Row[]> => (await db().query(`select id, at, to_char(day, 'YYYY-MM-DD') as day, mark, why, read, items, pages, ended from review order by id desc limit 8`)).rows;
const reading = (l: Row[]) => l.find((r) => r.ended === null && Date.now() - r.at.getTime() < (SECONDS + 20) * 1000) ?? null;

async function state(u: User, d: Desk) {
  const [l, done, ai] = await Promise.all([rows(), acts(u.id), aiState(d.demo)]);
  const at = l.find((r) => r.ended === 'ok' && r.day === d.today) ?? null, busy = reading(l), lastTry = l.find((r) => r.ended !== null);
  const stale = !at || at.mark !== markOf(d);
  const today = Number((await db().query(`select count(*)::int as n from review where why <> 'asked' and at > now() - interval '24 hours'`)).rows[0].n);
  const items = (at?.items ?? []).map((t) => {
    const a = done.find((x) => x.key === t.key && (String(x.review_id) === String(at?.id) || standing(d, x)));
    return { ...t, handled: a?.how ?? null, changed: !a && there(d, t.key) && stampOf(d, t.key) !== t.stamp, gone: !there(d, t.key) };
  }).filter((t) => !t.gone || t.handled);
  // A line holds only while its record stands as it was read; then the line by rule comes back.
  const pages = (at?.pages ?? []).filter((t) => there(d, t.key) && stampOf(d, t.key) === t.stamp && !done.some((x) => x.key === t.key && (String(x.review_id) === String(at?.id) || standing(d, x))));
  const failed = lastTry && lastTry.ended !== 'ok' && (!at || Number(lastTry.id) > Number(at.id)) ? new AiError(lastTry.ended as never).message || 'Today.ai could not read just now.' : null;
  return {
    on: ai.on, say: ai.say, reading: !!busy, stale,
    due: ai.on && !busy && stale && today < DAY_MOST && (!lastTry || Date.now() - lastTry.at.getTime() > GAP_MIN * 60_000 || (!at && !failed)),
    trouble: failed, review: at && { id: at.id, at: at.at, read: at.read, items, pages },
  };
}

const may = (u: User, res: Response) => canOpenDesk(u) || (no(res, 403, 'Today.ai is on the CEO’s Desk.'), false);
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
async function settle(u: User, res: Response) {
  for (let i = 0; i < 20; i++) { if (now) await Promise.race([now, wait(40_000)]); if (now || !reading(await rows())) break; await wait(2000); }
  res.json(await state(u, await deskFor(u)));
}

review.get('/review', wrap(async (req, res) => {
  const u = req.user as User;
  if (!may(u, res)) return;
  if (req.query.wait) return settle(u, res); // the page waits here while it reads, so the host stays awake
  try { res.json(await state(u, await deskFor(u))); } catch (e) { if (e instanceof AiError) return res.json({ on: false, say: e.message, reading: false, stale: false, due: false, trouble: null, review: null }); throw e; }
}));

review.post('/review', wrap(async (req, res) => {
  const u = req.user as User;
  if (!may(u, res)) return;
  const d = await deskFor(u), s = await state(u, d), asked = req.body?.again === true;
  if (!s.on) return res.json(s);
  if (!s.reading && (asked || s.due)) {
    const id = await start(d, asked ? 'asked' : s.review ? 'change' : 'first');
    if (id) now = read(u, d, id).finally(() => { now = null; });
  }
  await settle(u, res);
}));
// Two pages, or two copies of the server, never read at the same time.
async function start(d: Desk, why: string): Promise<string | null> {
  const count = { buyers: d.buyers.length, deals: openDeals(d).length, homes: d.listings.length, people: agents(d).length, buildings: buildings().length };
  return tx(async (q) => {
    // The lock first, the look second: a look made before the lock would not see the other one's row.
    await q.query('select pg_advisory_xact_lock(90428)');
    const r = await q.query(
      `insert into review (day, mark, why, read) select $1, $2, $3, $4 where not exists (select 1 from review where at > now() - ($5 || ' seconds')::interval and (ended is null or ($3 <> 'asked' and ended = 'ok' and mark = $2 and day = $1::date))) returning id`,
      [d.today, markOf(d), why, JSON.stringify(count), String(SECONDS + 20)],
    );
    return r.rows[0]?.id ?? null;
  });
}

// What the CEO did with it: done or skipped. It stays away until the record it is about changes. “back” takes it back.
review.post('/review/act', wrap(async (req, res) => {
  const u = req.user as User;
  if (!may(u, res)) return;
  const b = (req.body ?? {}) as Record<string, unknown>, key = S(b.key, 140), how = S(b.how, 10);
  const r = (await db().query('select id, items, pages from review where id = $1', [Number(b.review) || 0])).rows[0] as { id: string; items: Thing[]; pages: Line[] } | undefined;
  const t = r?.items.find((x) => x.key === key) ?? r?.pages.map((x) => ({ key: x.key, title: x.text })).find((x) => x.key === key);
  if (!r || !t || !['done', 'skipped', 'back'].includes(how)) return no(res, 400, 'That is not on the list any more.');
  await db().query('delete from review_act where person_id = $1 and key = $2 and review_id = $3', [u.id, key, r.id]);
  const d = await deskFor(u);
  if (how !== 'back') await db().query('insert into review_act (review_id, person_id, key, title, how, stamp) values ($1,$2,$3,$4,$5,$6)', [r.id, u.id, key, t.title, how, stampOf(d, key)]);
  res.json(await state(u, d));
}));
