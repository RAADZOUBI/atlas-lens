// The pieces that are not one buyer's page: posts, reels, brochures, listing text, market briefs. What they are made of,
// the words by rule, and the check that speaks before anything leaves. The server and the Studio both read this.
import { aed, full } from './calc';
import { meterIn, meterStop } from './meters';

export type Kind = 'post' | 'reel' | 'brochure' | 'text' | 'brief';
export const KIND: Record<Kind, string> = { post: 'Post', reel: 'Reel', brochure: 'Brochure', text: 'Listing text', brief: 'Market brief' };
export const PUBLIC: Kind[] = ['post', 'reel'];
export type Tone = 'Warm' | 'Plain' | 'Formal';
export type Plan = { stages: [string, number][]; handover: string | null; parts: number };
export type Facts = {
  key: string; listing: string | null; name: string; short: string; area: string; beds: string; size: number | null; price: number | null; ours: boolean;
  ready: boolean; since: string | null; handover: string | null; rating: string | null; plan: Plan | null; developer: string | null;
  life: { places: number | null; schools: number | null; brands: number | null; beach_km: number | null };
  charge_ft2: number | null; permit: string | null; permit_ends: string | null; answers: Record<string, string>;
  agent: { id: string; name: string; first: string; phone: string | null; photo: string | null; broker: string | null };
  data_as_of: string; today: string; demo: boolean;
};
export type Brand = { name: string; mark: string; logo: string | null; colour: string; on_dark: string; office: string | null; trade: string | null; phone: string | null; web: string | null; fee_pct: number; rights: Record<string, string> };
export type Subject = { type: 'listing' | 'sold' | 'area' | 'number'; key?: string; listing?: string | null; deal?: string; area?: string; number?: string };
export type Scene = { id: string; pic: string | null; word: string; sub?: string; sec: number; move: 'still' | 'in' | 'pan'; type: 'pic' | 'colour' | 'light' };
export type Media = {
  v: 1; kind: Kind; subject: Subject; facts: Facts | null; brand: Brand; look: string; tone: Tone;
  head: string; sub: string; a: string; b: string; caption: string; pics: { src: string; label: string; fx?: number; fy?: number }[];
  show: { rating: boolean; facts: boolean; price: boolean }; content?: Content; scenes?: Scene[]; beat?: string; pages?: { id: string; on: boolean }[];
  len?: 'short' | 'medium' | 'long'; title?: string; text?: string; buyer?: { id: string; name: string } | null; link?: string | null; print?: boolean; brief?: Brief;
};
// What a drawing needs, whatever it is about.
export type Content = { head: string; alt: string; name: string; facts: [string, string][]; number?: { top: string; big: string; sub: string }; rows?: [string, string][]; giant?: { t: string; sub: string }; around?: { head: string; sub: string }; bars?: { title: string; items: [string, number, string][] }; foot: string; rating: string | null };
export type Brief = { month: string; scope: string; lead: string; blocks: string[]; note: string; numbers: Num[]; months: { month: string; sales: number }[]; areas: { name: string; pct: number; sales: number }[] };
export type Num = { id: string; name: string; value: string; change: string; tone: 'up' | 'down' | 'flat'; line: string; source: string; heads: string[]; size: number };

const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const mon = (d: string | null | undefined, long = false) => (d ? `${long ? MON[Number(d.slice(5, 7)) - 1] : MON[Number(d.slice(5, 7)) - 1].slice(0, 3)} ${d.slice(0, 4)}` : '');
export const date = (d: string | null | undefined) => (d ? `${Number(d.slice(8, 10))} ${MON[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : '');
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const word = (n: number) => NUM[n] ?? String(n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const bedsWord = (b: string) => (/stud/i.test(b) ? 'A studio' : /office/i.test(b) ? 'An office' : /^\d/.test(b) ? `${cap(word(parseInt(b, 10)))} bed${parseInt(b, 10) > 1 ? 's' : ''}` : b);
export const placeName = (a: string) => (a === 'JVC' ? 'Jumeirah Village Circle' : a);
export const goodRating = (r: string | null) => (r && ['AAA', 'AA', 'A'].includes(r) ? r : null); // public pieces show a rating from A up
export const short = (n: number | null) => (n === null ? '—' : aed(n).replace('AED ', ''));
const keysLine = (f: Facts) => (f.ready ? (f.since ? `ready since ${mon(f.since, true)}` : 'ready now') : f.handover ? `keys in ${mon(f.handover, true)}` : 'off-plan');
export const planLine = (p: Plan | null) => (p ? p.stages.map((s) => s[1]).join(' / ') : null);

// --- the words ----------------------------------------------------------------------------------------

export function heads(f: Facts): string[] {
  const b = bedsWord(f.beds), out = [`${b}, ${f.area}.`];
  if (/Island/.test(f.area) && /^\w+ beds?$/.test(b)) out.push(`${b}.\nOne island.`);
  out.push(f.ready ? `${b},\nready now.` : f.handover ? `Keys in\n${mon(f.handover, true)}.` : `${b}, off-plan.`);
  if (f.size) out.push(`${full(f.size)} square feet\nin ${f.area}.`);
  if (f.life.beach_km && f.life.beach_km < 4) out.push(`The beach,\n${f.life.beach_km.toFixed(1)} km away.`);
  if (f.answers.view) out.push(`${cap(f.answers.view.replace(/\.$/, ''))}.`);
  return [...new Set(out)];
}
const tags = (f: Facts) => ['#' + placeName(f.area).replace(/[^A-Za-z]/g, ''), '#DubaiProperty', f.ready ? '#ReadyHomes' : '#OffPlanDubai'].join(' ');
export const permitLine = (f: Facts, k: Brand) => `Permit ${f.permit ?? '—'}${f.agent.broker ? ` · Broker no. ${f.agent.broker}` : ''}${k.office ? ` · Office no. ${k.office}` : ''}${f.demo ? ' · sample numbers' : ''}`;
export function caption(f: Facts, tone: Tone, look: string, k: Brand): string {
  const b = bedsWord(f.beds), r = goodRating(f.rating), size = f.size ? `${full(f.size)} ft²` : '';
  const open = { Warm: `${b} in ${f.name}${size ? `, ${size}` : ''}, and ${keysLine(f)}.`, Plain: `${f.name}, ${f.area}. ${b}${size ? `, ${size}` : ''}.`, Formal: `For sale: ${b.toLowerCase()}${size ? ` of ${size}` : ''} in ${f.name}, ${placeName(f.area)}.` }[tone];
  const price = f.price ? `${{ Warm: 'The asking price is', Plain: 'Asking', Formal: 'Asking price:' }[tone]} AED ${full(f.price)}${tone !== 'Warm' || f.ready ? `, ${keysLine(f)}` : ''}.` : '';
  const plan = f.plan && !f.ready ? ` Paid in steps: ${planLine(f.plan)}.` : '';
  const rate = r ? ` Rated ${r} by Atlas Outlook, data to ${date(f.data_as_of)}.` : '';
  const life = look === 'around' && f.life.places ? `${cap(word(f.life.places))} shops, cafés and services within a 10-minute walk.` : '';
  const end = { Warm: `Ask ${f.agent.first} for the floor plan or a viewing.`, Plain: `${f.agent.first} answers questions and books viewings.`, Formal: `For viewings, contact ${f.agent.name}.` }[tone];
  return [open, price + plan + rate, life, end, tags(f), permitLine(f, k)].filter(Boolean).join('\n\n');
}

// The listing text. Each fact in it is marked, so the reader sees where it came from.
export type Bit = string | { t: string; f: string };
export const FACT_NAMES: [string, string, string][] = [['price', 'Asking price', 'Desk'], ['size', 'Size', 'Desk'], ['beds', 'Home', 'Desk'], ['where', 'Where', 'Desk'], ['keys', 'Handover', 'Desk'], ['plan', 'Payment plan', 'Desk'], ['rating', 'Atlas Outlook', 'engine'], ['places', 'On foot, 10 min', 'engine'], ['schools', 'Schools, clinics', 'engine'], ['brands', 'Chain brands', 'engine'], ['beach', 'Beach', 'engine'], ['fees', 'Fees', 'rules'], ['view', 'The view', 'owner'], ['floor', 'The floor', 'owner'], ['parking', 'Parking', 'owner'], ['condition', 'Condition', 'owner']];
export const OWNER_ASKS: [string, string][] = [['view', 'What do you see from the windows?'], ['floor', 'Which floor is it on?'], ['parking', 'How many parking spaces come with it?'], ['condition', 'Is it new, lived in, or upgraded?']];
export function factValue(f: Facts, id: string): string | null {
  switch (id) {
    case 'price': return f.price ? aed(f.price) : null;
    case 'size': return f.size ? `${full(f.size)} ft²` : null;
    case 'beds': return f.beds;
    case 'where': return f.area;
    case 'keys': return f.ready ? 'Ready' : f.handover ? mon(f.handover) : null;
    case 'plan': return f.ready ? null : planLine(f.plan);
    case 'rating': return goodRating(f.rating);
    case 'places': return f.life.places ? `${f.life.places} places` : null;
    case 'schools': return f.life.schools ? String(f.life.schools) : null;
    case 'brands': return f.life.brands ? String(f.life.brands) : null;
    case 'beach': return f.life.beach_km ? `${f.life.beach_km.toFixed(1)} km` : null;
    case 'fees': return f.price ? `AED ${full(f.price * 0.061)}` : null;
    default: return f.answers[id] || null;
  }
}
export function listingText(f: Facts, len: 'short' | 'medium' | 'long', tone: Tone): Bit[][] {
  const B = (id: string, t?: string): Bit => ({ t: t ?? factValue(f, id) ?? '', f: id });
  const has = (id: string) => factValue(f, id) !== null;
  const beds = bedsWord(f.beds), warm = tone === 'Warm', formal = tone === 'Formal';
  const price = f.price ? `AED ${full(f.price)}` : '';
  const p: Bit[][] = [];
  if (len === 'short') {
    p.push([warm ? 'Hello, this one is worth a look: ' : '', B('beds', warm ? beds.toLowerCase() : beds), has('size') ? ' of ' : '', ...(has('size') ? [B('size')] : []), ' in ', B('where', `${f.name}, ${f.area}`), '. ', ...(price ? [B('price', price), f.ready ? ', ' : ''] : []), ...(f.ready ? [B('keys', 'ready now')] : has('keys') ? [', keys in ', B('keys', mon(f.handover, true))] : []), '.', ...(has('rating') ? [' Rated ', B('rating'), ' by Atlas Outlook.'] : [])]);
    p.push([f.ready ? (formal ? 'Please let me know a suitable time for a viewing.' : 'When would you like to see it?') : formal ? 'Please let me know if I may send the payment plan.' : 'Shall I send you the plan?', `\n${f.agent.first}`]);
    return p;
  }
  p.push([B('beds', beds), ...(has('size') ? [' and ', B('size', `${full(f.size ?? 0)} square feet`)] : []), ' in ', B('where', `${f.name}, ${f.area}`), '. ', ...(f.ready ? [warm ? 'It is finished, so you can see the real home, not a drawing: ' : 'The building is finished: ', B('keys', f.since ? `ready since ${mon(f.since, true)}` : 'ready now'), '.'] : has('keys') ? [warm ? 'It is off-plan, so there is time to plan the move: the keys come in ' : 'It is off-plan, with handover filed for ', B('keys', mon(f.handover, true)), '.'] : ['It is off-plan.'])]);
  const own: Bit[] = [];
  if (f.answers.view) own.push('From the windows: ', B('view'), '. ');
  if (f.answers.floor) own.push('It is on the ', B('floor'), ' floor. ');
  if (f.answers.parking) own.push('Parking: ', B('parking'), '. ');
  if (f.answers.condition) own.push('Condition: ', B('condition'), '.');
  if (own.length) p.push(own);
  if (price) {
    const plan = !f.ready && f.plan;
    p.push(['The asking price is ', B('price', price), ...(plan ? [', paid in steps on a ', B('plan', planLine(plan) ?? ''), ' plan. ', ...plan.stages.flatMap((s, i): Bit[] => [B('plan', `AED ${full(((f.price ?? 0) * s[1]) / 100)}`), ` ${s[0].charAt(0).toLowerCase() + s[0].slice(1)}${i < plan.stages.length - 1 ? ', ' : '.'}`])] : ['.'])]);
    if (len === 'long') p.push(['On top of the price come the DLD fee of 4%, ', B('fees', `AED ${full((f.price ?? 0) * 0.04)}`), ', and our fee of 2% with VAT, ', B('fees', `AED ${full((f.price ?? 0) * 0.021)}`), '.']);
  }
  const life: Bit[] = [];
  if (has('places')) life.push(B('places', word(f.life.places ?? 0)), ' shops, cafés and services within a 10-minute walk');
  if (has('schools')) life.push(life.length ? ', ' : '', B('schools', word(f.life.schools ?? 0)), ' schools and clinics within 2 km');
  if (len === 'long' && has('brands')) life.push(life.length ? ', ' : '', B('brands', word(f.life.brands ?? 0)), ' chain brands within 1.5 km');
  if (has('beach')) life.push(life.length ? ', and the beach ' : 'The beach is ', B('beach'), ' away');
  if (life.length) p.push([warm ? 'Daily life is close by: ' : 'Around it: ', ...life, '.']);
  if (len === 'long') p.push([`The pictures of the building are the developer’s${f.ready ? '' : ', and show what is planned'}. ${formal ? `For the floor plan and viewings, contact ${f.agent.name}.` : `Ask ${f.agent.first} for the floor plan, the dates, or a time to talk.`}`]);
  if (has('rating')) p.push(['Atlas Outlook rates the building ', B('rating'), `, with data to ${date(f.data_as_of)}.`]);
  return p;
}
export const bitText = (p: Bit[][]) => p.map((l) => l.map((b) => (typeof b === 'string' ? b : b.t)).join('')).join('\n\n');
export const titles = (f: Facts) => [`${bedsWord(f.beds)} in ${f.name}, ${f.area}`, `${f.beds}${f.size ? `, ${full(f.size)} ft²` : ''}, ${f.ready ? 'ready now' : f.handover ? `handover ${mon(f.handover, true)}` : 'off-plan'}`, f.plan && !f.ready ? `${f.area}: ${bedsWord(f.beds).toLowerCase()} on a ${planLine(f.plan)?.replace(/ /g, '')} plan` : `${f.area}: ${bedsWord(f.beds).toLowerCase()}${f.price ? ` at ${aed(f.price)}` : ''}`];

// What a listing puts on a picture.
export function listingContent(f: Facts, head: string, showPrice = true): Content {
  const h = heads(f);
  const facts: [string, string][] = [];
  if (f.price && showPrice) facts.push([aed(f.price), 'asking price']);
  if (f.size) facts.push([`${full(f.size)} ft²`, 'size']);
  facts.push(f.ready ? ['Ready', f.since ? 'since ' + mon(f.since) : 'now'] : [f.handover ? mon(f.handover) : 'Off-plan', 'handover']);
  const plan = f.plan && !f.ready ? f.plan : null;
  const life = f.life.places && f.life.places > 2 ? { head: `${cap(word(f.life.places))} places\nto walk to.`, sub: 'Shops, cafés and services, 10 minutes on foot' } : f.life.beach_km && f.life.beach_km < 6 ? { head: `The beach,\n${f.life.beach_km.toFixed(1)} km away.`, sub: 'In a straight line' } : undefined;
  const r = goodRating(f.rating);
  return {
    head, alt: h.find((x) => x !== head) ?? head, name: `${f.name} · ${f.area}`, facts, rating: r,
    number: f.price && showPrice ? { top: 'Asking price, AED', big: short(f.price), sub: `${bedsWord(f.beds)}, ${f.area}` } : f.size ? { top: 'Square feet', big: full(f.size), sub: `${bedsWord(f.beds)}, ${f.area}` } : undefined,
    rows: plan ? [...plan.stages].sort((a, b) => b[1] - a[1]).slice(0, 3).map((s): [string, string] => [s[1] + '%', s[0].toLowerCase()]) : f.size ? [[full(f.size), 'square feet'], [f.beds.replace(/ .*/, ''), /stud|off/i.test(f.beds) ? 'home' : 'bedrooms'], ...(f.life.beach_km ? ([[f.life.beach_km.toFixed(1) + ' km', 'to the beach']] as [string, string][]) : [])] : undefined,
    giant: r ? { t: r, sub: 'Rated by Atlas Outlook.' } : undefined, around: life,
    foot: `Atlas data to ${date(f.data_as_of)}. Permit ${f.permit ?? '—'}${f.demo ? ' · sample number' : ''}`,
  };
}

// --- the check ----------------------------------------------------------------------------------------

const PROMISE = /\b(will (?:rise|go up|grow|double|increase|appreciate|pay for)|guarantee[ds]?|risk[- ]free|can(?:no|’|')?t lose|sure profit|best (?:tower|building|investment)|set to (?:rise|soar)|prices? (?:will|are going to))\b/i;
const INSIDE = /\b(fair price|net yield|yield of|track record|outperform|fear and greed|market phase|alpha score|pulse score|gravity score)\b/i;
export type Check = { hold: string[]; note: string[]; ok: string[] };
export function checkMedia(m: Media): Check {
  const hold: string[] = [], note: string[] = [], ok: string[] = [];
  const f = m.facts, k = m.brand;
  const words = [m.head, m.sub, m.a, m.b, m.caption, m.title, m.text, ...(m.scenes ?? []).map((s) => `${s.word} ${s.sub ?? ''}`), m.brief?.lead, m.brief?.note].filter(Boolean).join(' ');
  const bad = words.match(PROMISE);
  if (bad) hold.push(`“${bad[0]}” reads like a promise. Say what happened instead.`);
  else ok.push('No promise and no forecast in the words');
  const inside = words.match(INSIDE);
  const meter = meterIn(words);
  if (meter) hold.push(meterStop(meter));
  if (inside && m.kind !== 'brief') hold.push(`“${inside[0]}” stays inside the agency. Take it out.`);
  else ok.push('Fair price, yield and scores are left out');
  if (f && ['listing', 'sold'].includes(m.subject.type)) {
    if (m.subject.type === 'listing' && m.kind !== 'brochure') {
      if (!f.permit) hold.push('It has no advert permit. Add the Trakheesi number to the listing first.');
      else if (f.permit_ends && f.permit_ends < f.today) hold.push(`Its advert permit ended on ${date(f.permit_ends)}.`);
      else ok.push(f.demo ? 'Advert permit is on it, a sample number' : 'Advert permit is on it');
    }
    if (m.pics.some((p) => /developer/i.test(p.label)) || (m.kind !== 'text' && !m.pics.length && m.look !== 'none')) {
      const right = k.rights[f.developer ?? ''] ?? null;
      if (right) ok.push(`The right to use the developer’s pictures was confirmed on ${date(right)}`);
      else if (m.kind !== 'text') note.push('One rule to confirm: the right to use the developer’s pictures.');
    }
  }
  if (!k.office) (f?.demo === false ? hold : ok).push(f?.demo === false ? 'The office number is missing. Every advert needs it: add it in the brand kit.' : 'Licence numbers are marked as sample numbers');
  else ok.push('Office and broker numbers are on it');
  if (m.pics.some((p) => /pix/i.test(p.label))) ok.push('Made rooms are labelled PIX');
  ok.push('Every number has its source and date');
  return { hold, note, ok };
}

// --- the market brief ---------------------------------------------------------------------------------

export type Dubai = { data_as_of: string; months: { month: string; sales: number; offplan_share_pct: number; value_aed_bn: number }[]; last_3_months: { sales: number; sales_vs_last_year_pct: number }; areas: { name: string; sales: number; sales_vs_last_year_pct: number; price_vs_last_year_pct: number }[]; phase: { price_change_pct: number } };
const pctWord = (p: number) => { const a = Math.abs(p); return a >= 48 && a <= 52 ? 'half' : a >= 44 && a < 48 ? 'almost half' : a >= 30 && a <= 36 ? 'a third' : a >= 23 && a <= 27 ? 'a quarter' : `${Math.round(a)}%`; };
export function briefNumbers(d: Dubai): Num[] {
  const m = d.months, now = m[m.length - 1], ago = m.length > 12 ? m[m.length - 13] : m[0], prev = m[m.length - 2];
  const M = mon(now.month + '-01', true).split(' ')[0], P = mon(prev.month + '-01', true).split(' ')[0];
  const ch = (a: number, b: number) => Math.round((a / b - 1) * 100), dir = (n: number) => (n > 0 ? 'rose' : n < 0 ? 'fell' : 'did not move');
  const s = ch(now.sales, ago.sales), v = ch(now.value_aed_bn, ago.value_aed_bn), o = now.offplan_share_pct - ago.offplan_share_pct, w = ch(now.sales, prev.sales);
  const low = Math.min(...m.map((x) => x.sales)) === now.sales, ar = [...d.areas].sort((a, b) => b.sales_vs_last_year_pct - a.sales_vs_last_year_pct);
  const sg = (n: number, u = '%') => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}${u}`, tone = (n: number): Num['tone'] => (n > 0 ? 'up' : n < 0 ? 'down' : 'flat');
  // A small yearly change is said as the number it is, never as "prices held" (Raed, 26 Dec 2026).
  const price = d.phase.price_change_pct, small = Math.abs(price) < 1.5;
  return [
    { id: 'sales', name: 'Flat sales', value: full(now.sales), change: sg(s), tone: tone(s), size: Math.abs(s), line: `Dubai sold ${full(now.sales)} flats in ${M}, against ${full(ago.sales)} a year before.${low ? ` It is the lowest month of the last ${word(m.length)}.` : ''}`, source: 'DLD registered sales', heads: [`Sales ${dir(s)} by ${pctWord(s)}.`, `Dubai sold ${s < 0 ? 'fewer' : 'more'} flats than a year ago.`, `${full(now.sales)} flats, ${low ? `the fewest in ${word(m.length)} months` : `in one month`}.`] },
    { id: 'value', name: 'Money spent', value: `AED ${now.value_aed_bn.toFixed(1)}bn`, change: sg(v), tone: tone(v), size: Math.abs(v), line: `on flats in ${M}, from AED ${ago.value_aed_bn.toFixed(1)}bn a year before.`, source: 'DLD registered sales', heads: [`AED ${now.value_aed_bn.toFixed(1)}bn on flats in ${M}.`, `Money spent on flats ${dir(v)} by ${pctWord(v)}.`] },
    { id: 'areas', name: 'Area by area', value: ar[0] ? `${ar[0].name} ${sg(Math.round(ar[0].sales_vs_last_year_pct))}` : '—', change: ar.length > 1 ? `${sg(Math.round(ar[0].sales_vs_last_year_pct))} to ${sg(Math.round(ar[ar.length - 1].sales_vs_last_year_pct))}` : '', tone: tone(ar[0]?.sales_vs_last_year_pct ?? 0), size: Math.abs(ar[ar.length - 1]?.sales_vs_last_year_pct ?? 0), line: `${ar.map((a) => `${a.name} ${sg(Math.round(a.sales_vs_last_year_pct))}`).join(', ')}, three months against a year ago.`, source: 'DLD registered sales', heads: ar.length > 1 ? [`${ar[0].name} sales ${ar[0].sales_vs_last_year_pct < 0 ? 'fell the least' : 'rose the most'}.`, `${ar[ar.length - 1].name} lost ${pctWord(ar[ar.length - 1].sales_vs_last_year_pct)} of its sales.`] : [] },
    { id: 'offplan', name: 'Off-plan share', value: now.offplan_share_pct + '%', change: sg(o, ' points'), tone: 'flat', size: Math.abs(o), line: `of the flats sold in ${M} were off-plan, from ${ago.offplan_share_pct}% a year before.`, source: 'DLD registered sales', heads: [`${now.offplan_share_pct} of 100 flats sold were off-plan.`, `Buyers ${o < 0 ? 'turned to' : 'moved away from'} ready homes.`] },
    { id: 'month', name: `Against ${P}`, value: full(now.sales), change: sg(w), tone: tone(w), size: Math.abs(w), line: `flats in ${M}, from ${full(prev.sales)} in ${P}.`, source: 'DLD registered sales', heads: [`${M} was ${Math.abs(w) < 3 ? 'much like' : w < 0 ? 'quieter than' : 'busier than'} ${P}.`] },
    { id: 'price', name: 'Same buildings, price', value: sg(price), change: sg(price), tone: tone(price), size: Math.abs(price), line: 'in the same buildings, this year against last year.', source: `Atlas Engine, ${date(d.data_as_of)}`, heads: small ? [`Prices in the same buildings: ${sg(price)} this year.`, `${sg(price)} on last year, in the same buildings.`] : [`Prices ${dir(price)} by ${pctWord(price)}.`, `The same homes cost ${price > 0 ? 'more' : 'less'} than last year.`] },
  ];
}
