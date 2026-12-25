// A buyer's piece, block by block, in the look of the approved boards (eng.css). The same drawing is used
// in the Studio's editor and on the page the buyer opens. Every number comes in with the piece; when it
// is sent, that whole object is frozen.
import { aed, costs, full, monthly, RULES, SAMPLE_RATE, short } from './calc';

export type Home = {
  key: string;
  name: string;
  short: string;
  tower: string | null;
  area: string;
  unit: string;
  size_ft2: number | null;
  price: number | null;
  ours: boolean;
  fair: number | null;
  usual_error: number | null;
  sales_12m: number | null;
  off_plan: boolean | null;
  handover: string | null;
  rating: string | null;
  outlook: number | null;
  odds_3y: number | null;
  place: { rank: number; of: number; fifth: string } | null;
  risk: string | null;
  risk_note: string | null;
  life: { places: number | null; brands: number | null; beach_km: number | null; schools: number | null; rank: number | null };
  net_yield: number | null;
  picture: { src: string; label: string } | null;
  pictures: { src: string; label: string; name: string }[];
  match: { score: number | null; reasons: string[][] } | null;
  plan: { stages: [string, number][]; handover: string; parts: number } | null;
  permit: string | null;
};
export type BlockId = 'brief' | 'compare' | 'offer' | 'match' | 'score' | 'fair' | 'fees' | 'plan' | 'risk' | 'map' | 'photos' | 'market';
export type Piece = {
  kind: 'proposal' | 'comparison' | 'offer';
  buyer: { id: string | null; name: string; first: string; limit: number | null; max_ft2: number | null; chips: string[]; brief: Record<string, unknown>; missing: string[] };
  agent: { id: string; name: string; first: string; photo: string | null; title: string | null; phone: string | null };
  agency: { name: string; mark: string; colour: string; colour_dark: string };
  made_on: string;
  data_as_of: string;
  engine: string;
  angle: string;
  tone: string;
  note: { title: string; text: string };
  homes: Home[];
  blocks: { id: BlockId; on: boolean; link: boolean; pdf: boolean }[];
  hidden: string[];
  until: string | null;
  viewing: string | null;
  fee_pct: number;
  down_pct: number;
  years: number;
  market: { month: string; sales: number }[];
};

export const BLOCKS: Record<BlockId, string> = {
  brief: 'The brief',
  compare: 'Comparison table',
  offer: 'Price offer',
  match: 'Life Match',
  score: 'Score card',
  fair: 'Fair price',
  fees: 'Fees',
  plan: 'Payment plan',
  risk: 'Risk facts',
  map: 'Map snapshot',
  photos: 'Photos and PIX',
  market: 'Market moment',
};

export const RATING: Record<string, string> = { AAA: '#3FD8F0', AA: '#2FD39A', A: '#2FD39A', BBB: '#FFB020', BB: '#FFB020', B: '#FF4D5E', C: '#FF4D5E' };
const BAND: Record<string, string> = { AAA: '95–100', AA: '85–94', A: '70–84', BBB: '50–69', BB: '30–49', B: '15–29', C: '0–14' };
const col = (r: string | null) => (r && RATING[r]) || '#76849A';

export const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
const nice = (iso: string | null, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }): string => {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00+04:00' : iso);
  return Number.isNaN(d.getTime()) ? '—' : new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', ...o }).format(d).replace(/,/g, '');
};
const y = '<span class="eg-ck y" role="img" aria-label="met">✓</span>';
const n = '<span class="eg-ck n" role="img" aria-label="not met">✕</span>';
const w = '<span class="eg-ck w" role="img" aria-label="to note">!</span>';
const pct = (v: number | null, d = 0) => (v == null ? '—' : v.toFixed(d) + '%');

export function readyLine(h: Home): string {
  if (h.off_plan) return h.handover ? `off-plan, hands over ${nice(h.handover, { month: 'short', year: 'numeric' })}` : 'off-plan';
  if (h.off_plan === false) return /Cove II/.test(h.name) ? 'ready since May 2026' : 'ready';
  return 'status not published';
}

function dial(v: number, band?: string): string {
  const P = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180;
    return [(56 + r * Math.cos(a)).toFixed(1), (56 + r * Math.sin(a)).toFixed(1)];
  };
  const at = (x: number) => 135 + (270 * x) / 100;
  let t = '';
  for (let i = 0; i <= 54; i++) {
    const d = 135 + i * 5;
    const [a, b] = P(d, 54);
    const [c, e] = P(d, 50);
    t += `<line x1="${a}" y1="${b}" x2="${c}" y2="${e}"${(i / 54) * 100 <= v ? ' class="on"' : ''}/>`;
  }
  const arc = (from: number, to: number) => {
    const [a, b] = P(at(from), 41);
    const [c, d] = P(at(to), 41);
    return `M${a} ${b}A41 41 0 ${(to - from) * 2.7 > 180 ? 1 : 0} 1 ${c} ${d}`;
  };
  const bd = band ? band.split('–').map(Number) : null;
  const [dx, dy] = P(at(v), 41);
  return `<span class="eg-g" style="width:112px;height:112px"><svg viewBox="0 0 112 112" aria-hidden="true">${t}<path class="tr" d="${arc(0, 100)}"/>${bd ? `<path class="bd" d="${arc(bd[0], bd[1])}"/>` : ''}<path class="fl" d="${arc(0, Math.max(1, v))}"/><circle class="dot" cx="${dx}" cy="${dy}" r="4"/></svg><span class="in"><b>${Math.round(v)}</b><em>OF 100</em></span></span>`;
}
const card = (id: string, label: string, body: string, style = '') =>
  `<section class="eg-card" data-block="${id}" aria-label="${esc(label)}"${style ? ` style="${style}"` : ''}>${body}</section>`;
const k = (l: string, r = '') => `<div class="eg-k"><span class="n">${esc(l)}</span>${r}</div>`;
const ENG = '<span class="eng">◆ Atlas Engine</span>';
const DEMO = '<span class="eg-demo">DEMO</span>';

function asks(p: Piece, h: Home): { l: string; v: string; ok: boolean | null }[] {
  const b = p.buyer.brief as { areas?: string[]; stage?: string; min_rating?: string; beds?: string; max_aed_ft2?: number };
  const order = ['C', 'B', 'BB', 'BBB', 'A', 'AA', 'AAA'];
  const out: { l: string; v: string; ok: boolean | null }[] = [];
  if (p.buyer.limit) out.push({ l: 'Budget, up to', v: aed(p.buyer.limit), ok: h.price == null ? null : h.price <= p.buyer.limit });
  else if (b.max_aed_ft2)
    out.push({ l: 'Budget, up to', v: `AED ${full(b.max_aed_ft2)} / ft²`, ok: h.price == null || !h.size_ft2 ? null : h.price / h.size_ft2 <= b.max_aed_ft2 });
  if (b.beds) out.push({ l: 'Bedrooms', v: b.beds.replace(' bed', ''), ok: h.unit.toLowerCase().startsWith(b.beds.toLowerCase()) });
  if (b.stage && b.stage !== 'any') out.push({ l: 'Status', v: b.stage === 'ready' ? 'Ready' : 'Off-plan', ok: h.off_plan == null ? null : (b.stage === 'ready') === !h.off_plan });
  if (b.min_rating) out.push({ l: 'Rating', v: b.min_rating + ' or better', ok: h.rating ? order.indexOf(h.rating) >= order.indexOf(b.min_rating) : null });
  if (b.areas?.length) {
    const short = b.areas.map((a) => (/Jumeirah Village/.test(a) ? 'JVC' : a));
    out.push({ l: 'Area', v: short.join(', '), ok: short.includes(h.area) });
  }
  return out;
}

function blockHtml(p: Piece, id: BlockId, h: Home): string {
  const hide = (x: string) => p.hidden.includes(x);
  switch (id) {
    case 'brief': {
      if (!p.buyer.id) return '';
      if (p.homes.length > 1) {
        const rows = asks(p, p.homes[0]).map((a, i) => ({ a, cells: p.homes.map((x) => asks(p, x)[i]?.ok ?? null) }));
        return card(
          id,
          BLOCKS[id],
          k('What you asked for', `<span>${p.homes.length} homes</span>`) +
            `<h2 class="eg-h">Your asks, home by home</h2><table class="ptab"><thead><tr><th></th>${p.homes.map((x) => `<th>${esc(x.short)}</th>`).join('')}</tr></thead><tbody>${rows
              .map((r) => `<tr><td>${esc(r.a.l)}<small>${esc(r.a.v)}</small></td>${r.cells.map((c) => `<td>${c == null ? '—' : c ? y : n}</td>`).join('')}</tr>`)
              .join('')}</tbody></table><span class="eg-src">From your brief with ${esc(p.agent.name)}</span>`,
        );
      }
      const a = asks(p, h);
      const met = a.filter((x) => x.ok).length;
      const over = p.buyer.limit && h.price ? h.price - p.buyer.limit : null;
      return card(
        id,
        BLOCKS[id],
        k('What you asked for', '<span>From your brief</span>') +
          '<h2 class="eg-h">Your brief, as we have it</h2><div class="eg-cells">' +
          a
            .map(
              (x) =>
                `<span class="eg-cell${x.ok === false ? ' miss' : ''}"><span class="eg-cv"><small>${esc(x.l)}</small><b${/AED|^\d/.test(x.v) ? ' class="m"' : ''}>${esc(x.v)}</b></span>${x.ok == null ? '' : x.ok ? y : n}</span>`,
            )
            .join('') +
          `</div><div class="eg-segw"><div class="eg-segh"><span>This home meets</span><b>${met} of ${a.length}</b></div><div class="eg-seg" role="img" aria-label="${met} of ${a.length}">${a
            .map((x) => `<span class="${x.ok ? 'y' : 'n'}"><i></i></span>`)
            .join('')}</div>${over && over > 0 ? `<span class="eg-s sm">The miss: the asking price, ${esc(aed(over))} over your limit.</span>` : ''}</div>` +
          (p.buyer.missing.length
            ? `<div class="eg-ask"><span>Not asked yet:</span>${p.buyer.missing.map((x) => `<span class="eg-dash">${esc(x)}</span>`).join('')}</div><div class="eg-btns"><button type="button" class="eg-btn" data-do="answer">Answer ${p.buyer.missing.length === 2 ? 'the two' : 'it'}</button><button type="button" class="eg-btn alt" data-do="changed">Something changed</button></div>`
            : '<div class="eg-btns"><button type="button" class="eg-btn alt" data-do="changed">Something changed</button></div>') +
          `<span class="eg-src">From your brief with ${esc(p.agent.name)} · your answers go to ${esc(p.agent.first)}</span>`,
      );
    }
    case 'compare': {
      if (p.homes.length < 2) return '';
      type R = { l: string; demo?: boolean; v: (x: Home) => number | null; s: (x: Home) => string; low?: boolean; small?: (x: Home) => string; max?: number };
      const rows: R[] = [
        { l: 'Price, AED', v: (x) => x.price, s: (x) => short(x.price), low: true, small: (x) => (hide('fair') || !x.fair ? '' : `fair ${short(x.fair)}`) },
        { l: 'Size, ft²', v: (x) => x.size_ft2, s: (x) => (x.size_ft2 ? full(x.size_ft2) : '—') },
        { l: 'Beats its area', v: (x) => x.odds_3y, s: (x) => pct(x.odds_3y), max: 100 },
        { l: 'Net yield', v: (x) => x.net_yield, s: (x) => (x.net_yield == null ? '—' : (x.net_yield * 100).toFixed(2) + '%'), max: 0.06 },
        { l: 'Life around it', v: (x) => x.life.rank, s: (x) => (x.life.rank == null ? '—' : String(x.life.rank)), max: 100 },
      ];
      if (p.buyer.id && p.homes.some((x) => x.match?.score != null)) rows.push({ l: 'Fits you', demo: true, v: (x) => x.match?.score ?? null, s: (x) => String(x.match?.score ?? '—'), max: 100 });
      const order = ['C', 'B', 'BB', 'BBB', 'A', 'AA', 'AAA'];
      const best = (vals: (number | null)[], low = false) => {
        const g = vals.filter((v): v is number => v != null);
        if (g.length < 2) return null;
        return low ? Math.min(...g) : Math.max(...g);
      };
      const rat = p.homes.map((x) => (x.rating ? order.indexOf(x.rating) : null));
      const bestR = best(rat);
      const cols = `grid-template-columns:86px repeat(${p.homes.length},minmax(0,1fr))`;
      let out = `<div class="eg-cmp" style="${cols}"><span class="hd"></span>${p.homes.map((x) => `<span class="hd hm">${esc(x.short)}<small>${x.ours ? 'for sale' : 'typical ' + esc(x.unit)}</small></span>`).join('')}`;
      out += `<span class="rl">Rating</span>${p.homes.map((x, i) => `<span class="eg-cv2${bestR != null && rat[i] === bestR ? ' best' : ''}"><span class="eg-seal sm" style="--c:${col(x.rating)}">${esc(x.rating ?? '—')}</span></span>`).join('')}`;
      for (const r of rows) {
        const vals = p.homes.map(r.v);
        const b = best(vals, r.low);
        const mx = r.max ?? Math.max(...vals.map((v) => v ?? 0), 1);
        out += `<span class="rl">${esc(r.l)}${r.demo ? ' ' + DEMO : ''}</span>${p.homes
          .map(
            (x, i) =>
              `<span class="eg-cv2${b != null && vals[i] === b ? ' best' : ''}"><b>${esc(r.s(x))}</b>${r.small?.(x) ? `<small>${esc(r.small(x))}</small>` : ''}<span class="t"><i style="width:${vals[i] == null ? 0 : Math.min(100, ((vals[i] as number) / mx) * 100).toFixed(1)}%"></i></span></span>`,
          )
          .join('')}`;
      }
      return card(id, BLOCKS[id], k('Side by side', ENG) + out + `</div><span class="eg-src">Atlas Engine, to ${nice(p.data_as_of)} · price: asked by the owner, or a typical sale · green: the best of the ${p.homes.length === 2 ? 'two' : p.homes.length === 3 ? 'three' : 'four'}</span>`);
    }
    case 'offer': {
      const days = p.until ? Math.max(0, Math.round((new Date(p.until + 'T12:00:00+04:00').getTime() - new Date(p.made_on + 'T12:00:00+04:00').getTime()) / 864e5)) : null;
      const dep = h.price ? h.price * 0.1 : null;
      return card(
        id,
        BLOCKS[id],
        k('The price offer', '<span>From the owner</span>') +
          `<div class="eg-stats"><div class="eg-stat big"><small>The owner’s price to you</small><b>${esc(aed(h.price))}</b></div><div class="eg-stat"><small>${h.off_plan ? 'Hands over' : 'Ready'}</small><b>${esc(h.off_plan ? nice(h.handover, { month: 'short', year: 'numeric' }) : /Cove II/.test(h.name) ? 'Since May 2026' : 'Now')}</b></div></div>` +
          `<span class="eg-s sm">${h.price && h.size_ft2 ? `AED ${full(h.price / h.size_ft2)} / ft² · ` : ''}${esc(h.unit)}${h.size_ft2 ? ` · ${full(h.size_ft2)} ft²` : ''}</span>` +
          `<div class="of-days"><div class="eg-segh"><span>It stands until <b>${p.until ? nice(p.until, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : 'no date yet'}</b></span></div>${days ? `<div class="tp-seven" role="img" aria-label="${days} days">${'<i class="on"></i>'.repeat(Math.min(14, days))}</div>` : ''}</div>` +
          `<div class="eg-segw"><div class="eg-segh"><span>What happens next</span></div><ol class="of-st"><li><i>1</i><span><b>You reply to ${esc(p.agent.first)}</b><small>on this page, or on WhatsApp</small></span></li><li><i>2</i><span><b>Form F, and a 10% deposit</b><small>a cheque, held by the agency</small></span><em>${esc(aed(dep))}</em></li><li><i>3</i><span><b>The developer’s NOC</b><small>asked for once Form F is signed</small></span></li><li><i>4</i><span><b>Transfer at a DLD trustee office</b><small>with the 4% DLD fee</small></span><em>${esc(aed(h.price ? h.price * 0.04 : null))}</em></li></ol></div>` +
          `<div class="eg-btns"><button type="button" class="eg-btn f" data-do="reply">Reply to ${esc(p.agent.first)}</button></div><span class="eg-src">The price: the listing, ${nice(p.made_on)} · the steps: ${esc(p.agent.first)}’s checklist · this page is not a contract</span>`,
        'background:linear-gradient(160deg,rgba(63,216,240,.14),rgba(255,255,255,.02) 65%);--c:var(--e-out)',
      );
    }
    case 'match': {
      if (!p.buyer.id || h.match?.score == null) return '';
      const rs = h.match.reasons;
      const yes = rs.filter((r) => r[0] === 'y').length;
      return card(
        id,
        BLOCKS[id],
        k('How it fits you', DEMO) +
          `<div class="eg-row">${dial(h.match.score)}<div class="eg-col"><h2 class="eg-h">${h.match.score >= 80 ? 'A very strong fit' : h.match.score >= 70 ? 'A strong fit' : 'A fair fit'} for what you told us</h2><span class="eg-s">Life Match, out of 100</span></div></div>` +
          (rs.length
            ? `<div class="eg-segw"><div class="eg-segh"><span>Of ${rs.length} reasons</span><span><b>${yes}</b> for · <b>${rs.length - yes}</b> against</span></div><div class="eg-seg">${rs.map((r) => `<span class="${r[0]}"><i></i></span>`).join('')}</div></div><div class="eg-lis">${rs
                .map((r) => `<div class="eg-li">${r[0] === 'y' ? y : n}<span class="eg-lt">${esc(r[1])}</span>${r[2] ? `<span class="eg-ls"><b>${esc(r[2])}</b><em>${esc(r[3])}</em></span>` : ''}</div>`)
                .join('')}</div>`
            : '') +
          '<span class="eg-src">Life Match · sample data until the engine publishes it</span>',
        '--c:var(--e-life)',
      );
    }
    case 'score': {
      if (h.outlook == null)
        return card(id, BLOCKS[id], k('Atlas Outlook', ENG) + '<h2 class="eg-h">Not rated yet</h2><span class="eg-s">The engine needs at least 10 flat sales in six months to rate a building.</span><span class="eg-src">Atlas Engine · data to ' + nice(p.data_as_of) + '</span>');
      const o = h.odds_3y;
      return card(
        id,
        BLOCKS[id],
        k('Atlas Outlook', ENG) +
          `<div class="eg-row">${dial(h.outlook, h.rating ? BAND[h.rating] : undefined)}<div class="eg-col"><span class="eg-seal">${esc(h.rating ?? '—')}</span><h2 class="eg-h sc">${o == null ? 'Its track record is not published' : `Homes rated like it beat their area ${Math.round(o)} times in 100`}</h2>${h.place ? `<span class="eg-s">${h.place.fifth} of ${h.place.of} in ${esc(h.area)}</span>` : ''}</div></div>` +
          (o == null ? '' : `<div class="eb4 big" style="--c:var(--e-pass)"><span class="l">Beat their area, over 3 years</span><b>${Math.round(o)}%</b><span class="t"><i style="width:${Math.round(o)}%"></i><u></u></span></div><span class="eg-even">THE LINE IS 50%: EVEN ODDS</span>`) +
          `<div class="eg-chips"><span class="eg-chip"><small>Risk</small><b>${esc(h.risk ?? '—')}</b></span><span class="eg-chip"><small>Rating band</small><b>${h.rating ? BAND[h.rating] : '—'}</b></span></div><span class="eg-src">Atlas Engine · data to ${nice(p.data_as_of)} · a track record, not a promise</span>`,
        `--c:${col(h.rating)}`,
      );
    }
    case 'fair': {
      if (h.fair == null || h.price == null)
        return card(id, BLOCKS[id], k('What it is worth', ENG) + '<h2 class="eg-h">No fair price yet</h2><span class="eg-s">The engine has not published one for this home, so none is shown.</span>');
      const over = (h.price / h.fair - 1) * 100;
      const err = h.usual_error ?? 0.066;
      const lo = Math.min(h.fair * (1 - err), h.price, p.buyer.limit ?? 9e9);
      const hi = Math.max(h.fair * (1 + err), h.price, p.buyer.limit ?? 0);
      const pad = (hi - lo) * 0.18;
      const [a, z] = [lo - pad, hi + pad];
      const at = (v: number) => (((v - a) / (z - a)) * 100).toFixed(1) + '%';
      const lim = hide('limit') ? null : p.buyer.limit;
      const who = h.ours ? 'The owner asks' : 'A typical sale';
      return card(
        id,
        BLOCKS[id],
        k('What it is worth', ENG) +
          `<div class="eg-stats"><div class="eg-stat big"><small>Fair price</small><b>${esc(aed(h.fair))}</b></div><div class="eg-stat"><small>${who}</small><b>${esc(aed(h.price))}</b><em>${Math.abs(over) < 0.5 ? 'at fair' : `${Math.abs(over).toFixed(0)}% ${over > 0 ? 'over' : 'under'} fair`}</em></div></div>` +
          `<div class="eg-track pr"><span class="rg" style="left:${at(h.fair * (1 - err))};width:${(((h.fair * 2 * err) / (z - a)) * 100).toFixed(1)}%"></span>${lim ? `<u style="left:${at(lim)}"></u>` : ''}<s style="left:${at(h.fair)};--k:var(--e-ink)"></s><s style="left:${at(h.price)};--k:var(--e-fail)"></s></div><div class="eg-ends"><span>${esc(aed(a))}</span><span>${esc(short(z))}</span></div>` +
          `<div class="eg-leg"><span><i style="--k:var(--e-ink)"></i>Fair price, by the engine<b>${short(h.fair)}</b></span><span><i class="bx"></i>Where sale prices usually land<b>${short(h.fair * (1 - err))}–${short(h.fair * (1 + err))}</b></span>${lim ? `<span><i class="ln" style="--k:var(--e-pass)"></i>Your limit<b>${short(lim)}</b></span>` : ''}<span><i style="--k:var(--e-fail)"></i>${h.ours ? 'Asked by the owner' : 'A typical sale'}<b>${short(h.price)}</b></span></div>` +
          `<span class="eg-src">Atlas Engine · usually within ${(err * 100).toFixed(1)}%${h.sales_12m ? ` · ${h.sales_12m} ${esc(h.unit)} sales here in 12 months` : ''} (DLD)</span>`,
        '--c:var(--e-out)',
      );
    }
    case 'fees': {
      if (h.price == null) return '';
      const c = costs(h.price, p.down_pct, p.years, { feePct: p.fee_pct, offPlan: !!h.off_plan });
      return card(
        id,
        BLOCKS[id],
        k('The money, at the asking price', DEMO) +
          `<div class="fees" data-price="${h.price}" data-fee="${p.fee_pct}" data-off="${h.off_plan ? 1 : 0}" data-down="${p.down_pct}" data-years="${p.years}">` +
          feesInner(c, p.down_pct, p.years, p.fee_pct) +
          '</div>',
        '--c:var(--e-out)',
      );
    }
    case 'plan': {
      if (!h.plan || h.price == null) return '';
      const price = h.price;
      const cs = ['var(--e-out)', '#9B7BFF', 'var(--e-pass)'];
      return card(
        id,
        BLOCKS[id],
        k('How you pay', DEMO) +
          `<div class="eg-plan">${h.plan.stages.map((s, i) => `<span style="flex:${s[1]};--k:${cs[i % 3]}"><b>${s[1]}%</b><i>${'<u></u>'.repeat(i === 1 ? h.plan!.parts : 1)}</i></span>`).join('')}</div><div class="eg-leg">${h.plan.stages.map((s, i) => `<span><i style="--k:${cs[i % 3]}"></i>${esc(s[0])}<b>${short((price * s[1]) / 100)}</b></span>`).join('')}</div><span class="eg-src">The developer’s plan, sample dates · handover ${esc(h.plan.handover)}</span>`,
      );
    }
    case 'risk': {
      const L = ['Low', 'Medium', 'High', 'Severe'];
      if (!h.risk) return card(id, BLOCKS[id], k('Risk, as facts', ENG) + '<h2 class="eg-h">Not published yet</h2>');
      const c = h.risk === 'Low' ? 'var(--e-pass)' : h.risk === 'Severe' ? 'var(--e-fail)' : 'var(--e-warn)';
      return card(
        id,
        BLOCKS[id],
        k('Risk, as facts', ENG) +
          `<div class="eg-row" style="--c:${c}"><span class="eg-seal">${esc(h.risk)}</span><div class="eg-col"><h2 class="eg-h">Risk: ${esc(h.risk)}, by the engine</h2><span class="eg-s">${['The lowest', 'The second', 'The third', 'The highest'][Math.max(0, L.indexOf(h.risk))]} of the engine’s four levels</span></div></div>` +
          `<div class="eg-lv">${L.map((l, i) => `<span class="${l === h.risk ? 'on' : ''}" style="--k:${['var(--e-pass)', 'color-mix(in srgb,var(--e-warn) 55%,transparent)', 'var(--e-warn)', 'var(--e-fail)'][i]}"><i></i><em>${l}</em></span>`).join('')}</div><div class="eg-lis">` +
          (h.risk_note ? `<div class="eg-li">${h.risk === 'Low' ? y : w}<span class="eg-lt">${esc(h.risk_note.charAt(0).toUpperCase() + h.risk_note.slice(1))}<small>DLD register</small></span></div>` : '') +
          `<div class="eg-li">${y}<span class="eg-lt">The fair price is usually close to the sale price<small>Atlas Engine</small></span><span class="eg-ls"><b>${h.usual_error ? (h.usual_error * 100).toFixed(1) + '%' : '—'}</b><em>usual margin</em></span></div></div><span class="eg-src">Atlas Engine · DLD sales · to ${nice(p.data_as_of)}</span>`,
      );
    }
    case 'map': {
      const l = h.life;
      const q = (v: number | null, a: string, b: string, u = '') => `<span class="eg-nm"><b>${v == null ? '—' : v}${v != null && u ? `<small>${u}</small>` : ''}</b><span>${a}<em>${b}</em></span></span>`;
      return card(
        id,
        BLOCKS[id],
        k('Around it', '<span>By the engine’s counts</span>') +
          `<div class="eg-map ringmap" style="height:170px"><svg viewBox="0 0 372 176" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="186" cy="88" r="74" fill="rgba(63,216,240,.05)" stroke="rgba(63,216,240,.5)" stroke-dasharray="3 5"/><circle cx="186" cy="88" r="40" fill="none" stroke="rgba(255,255,255,.14)"/><circle cx="186" cy="88" r="5" fill="#3FD8F0"/></svg><span class="eg-mt me" style="left:50%;top:36%">${esc(h.short)}</span><span class="eg-mt" style="left:50%;top:84%">10 minutes on foot</span></div>` +
          `<div class="eg-nums">${q(l.places, 'shops, cafés and services', '10-minute walk')}${q(l.schools, 'schools and clinics', 'within 2 km')}${q(l.brands, l.brands === 1 ? 'chain brand' : 'chain brands', 'within 1.5 km')}${q(l.beach_km, 'the beach', 'nearest', 'km')}</div><span class="eg-src">Atlas Engine, data to ${nice(p.data_as_of)} · places are counted, not drawn</span>`,
      );
    }
    case 'photos': {
      const ps = h.pictures.slice(0, 4);
      if (!ps.length) return card(id, BLOCKS[id], k('The home, in pictures') + '<span class="eg-s">No pictures yet. ' + esc(p.agent.first) + ' can send some.</span>');
      return card(
        id,
        BLOCKS[id],
        k('The home, in pictures', `<span>${ps.length} of ${h.pictures.length}</span>`) +
          `<div class="eg-gal">${ps.map((x, i) => `<span class="eg-pic${i === 0 ? ' eg-wide' : ''}"><img loading="lazy" src="${esc(x.src)}" alt="${esc(h.short)}: ${esc(x.name)}"><span class="eg-pt">${esc(x.label)}</span></span>`).join('')}</div><span class="eg-src">Developer’s images, from the project’s book</span>`,
      );
    }
    case 'market': {
      const m = p.market;
      if (!m.length) return '';
      const mx = Math.max(...m.map((x) => x.sales));
      return card(
        id,
        BLOCKS[id],
        k('The market', ENG) +
          `<h2 class="eg-h">Dubai sold ${full(m[m.length - 1].sales)} flats in ${nice(m[m.length - 1].month + '-15', { month: 'long' })}, against ${full(m[0].sales)} a year before</h2><div class="pbars" role="img" aria-label="Dubai flat sales by month">${m.map((x, i) => `<i style="height:${((x.sales / mx) * 100).toFixed(1)}%"${i === m.length - 1 ? ' class="on"' : ''} title="${esc(x.month)}: ${full(x.sales)}"></i>`).join('')}</div><div class="eg-ends"><span>${nice(m[0].month + '-15', { month: 'short', year: 'numeric' })}</span><span>${nice(m[m.length - 1].month + '-15', { month: 'short', year: 'numeric' })}</span></div><span class="eg-src">DLD sales, through the Atlas Engine · what happened, not a forecast</span>`,
      );
    }
  }
}

export function feesInner(c: ReturnType<typeof costs>, down: number, years: number, feePct: number): string {
  const sl = (id: string, l: string, v: string, min: number, max: number, val: number, a: string, b: string) =>
    `<label class="eg-sl"><span class="eg-slh"><span>${l}</span><b>${v}</b></span><input class="prange" type="range" data-fee-in="${id}" min="${min}" max="${max}" step="${id === 'down' ? 5 : 1}" value="${val}" style="--x:${((val - min) / (max - min)).toFixed(3)}" aria-label="${l}"><span class="eg-ends"><span>${a}</span><span>${b}</span></span></label>`;
  return (
    `<div class="eg-stats"><div class="eg-stat big"><small>Cash you need at the start</small><b>${esc(aed(c.start))}</b></div><div class="eg-stat"><small>Then, a month</small><b>${c.loan ? esc(aed(c.monthly)) : 'Nothing'}</b><em>${c.loan ? 'sample rate' : 'no loan'}</em></div></div>` +
    `<div class="eg-stack">${[c.down, c.dld, c.fee, c.rest].map((v, i) => `<i style="flex:${Math.max(1, Math.round(v))};--k:var(--f${i + 1})"></i>`).join('')}</div>` +
    `<div class="eg-calc">${sl('down', 'Down payment', down + '%', 20, 100, down, '20%', '100%')}${sl('years', 'Years to pay', String(years), 5, RULES.years_max, years, '5', String(RULES.years_max))}</div>` +
    `<div class="eg-leg"><span><i style="--k:var(--f1)"></i>Down payment, ${down}%<b>${short(c.down)}</b></span><span><i style="--k:var(--f2)"></i>DLD transfer fee, 4%<b>${short(c.dld)}</b></span><span><i style="--k:var(--f3)"></i>Agency fee, ${feePct}% + VAT<b>${short(c.fee)}</b></span><span><i style="--k:var(--f4)"></i>${c.loan ? 'Trustee, deed, mortgage registration, bank' : 'Trustee office and title deed'}<b>${short(c.rest)}</b></span></div>` +
    `<span class="eg-src">${c.loan ? `Mortgage ${esc(aed(c.loan))} · ${SAMPLE_RATE}% over ${years} years, a sample rate` : 'No mortgage'}</span>`
  );
}

// The whole page, for one home in view.
export function pageHtml(p: Piece, view = 0, form: 'link' | 'pdf' = 'link'): string {
  const h = p.homes[Math.min(view, p.homes.length - 1)];
  const many = p.homes.length > 1;
  const top = `<div class="eg-top"><span class="eg-da" aria-hidden="true">${esc(p.agency.mark)}</span><b>${esc(p.agency.name)}</b><span class="for">${p.buyer.id ? `FOR ${esc(p.buyer.name.toUpperCase())} · ` : ''}${nice(p.made_on).toUpperCase()}</span></div>`;
  const pic = (x: Home) => (x.picture ? `<img src="${esc(x.picture.src)}" alt="${esc(x.name)}">` : '<span class="nopic" aria-hidden="true"></span>');
  const hero = many
    ? `<div class="tp-h3" style="height:236px;grid-template-columns:repeat(${p.homes.length},minmax(0,1fr))">${p.homes.map((x) => `<span class="tp-hs">${pic(x)}<span class="eg-seal sm" style="--c:${col(x.rating)}">${esc(x.rating ?? '—')}</span><span class="tp-hx"><b>${esc(x.short)}</b><small>${esc(x.tower ?? x.area)}</small><em>${esc(x.picture?.label ?? '')}</em></span></span>`).join('')}</div>`
    : `<div class="eg-hero" style="height:230px">${pic(h)}<span class="eg-lead" style="--c:${col(h.rating)}"><span class="eg-seal sm">${esc(h.rating ?? '—')}</span>Atlas Outlook</span>${h.picture ? `<span class="eg-tag">${esc(h.picture.label)}</span>` : ''}<div class="eg-tx"><span class="k">${esc(h.area)}</span><h1>${esc(h.name)}</h1><p>${esc(h.unit)}${h.size_ft2 ? ` · ${full(h.size_ft2)} ft²` : ''} · ${esc(readyLine(h))}</p></div></div>`;
  const face = p.agent.photo ? `<img src="${esc(p.agent.photo)}" alt="">` : `<span class="pface">${esc(p.agent.first[0])}</span>`;
  const note = `<section class="eg-card" data-block="note" aria-label="Cover note"><div class="eg-k"><span class="n">A note from ${esc(p.agent.first)}</span></div><h2 class="eg-h nt" data-edit="title">${esc(p.note.title)}</h2><p class="eg-p" data-edit="text">${esc(p.note.text)}</p><div class="eg-who">${face}<span><b>${esc(p.agent.name)}</b>Your agent</span></div></section>`;
  const on = p.blocks.filter((b) => b.on && b[form]);
  const once = on.filter((b) => ['brief', 'compare', 'offer', 'market'].includes(b.id));
  const each = on.filter((b) => !['brief', 'compare', 'offer', 'market'].includes(b.id));
  const sw = many && each.length ? `<div class="tp-sw" role="tablist" aria-label="One home at a time">${p.homes.map((x, i) => `<button type="button" role="tab" data-view="${i}" aria-selected="${i === view}">${esc(x.short)}</button>`).join('')}</div>` : '';
  const one = many && each.length ? `<div class="tp-one">${h.picture ? `<img src="${esc(h.picture.src)}" alt="">` : ''}<span><b>${esc(h.name)}</b><small>${h.ours ? esc(h.unit) : 'typical ' + esc(h.unit)}${h.size_ft2 ? ` · ${full(h.size_ft2)} ft²` : ''} · ${esc(readyLine(h))}</small><em>${esc(h.picture?.label ?? '')}</em></span><span class="eg-seal sm" style="--c:${col(h.rating)}">${esc(h.rating ?? '—')}</span></div>` : '';
  const agent = `<section class="eg-card" data-block="agent" aria-label="Agent card"><div class="eg-k"><span class="n">Your agent</span><span>${esc(p.agency.name)}</span></div><div class="eg-who lg">${face}<span><b>${esc(p.agent.name)}</b>Your agent at ${esc(p.agency.name)}</span></div><span class="eg-src">Broker no. 00000 · Office no. 00000 · Permit 0000000000 · sample numbers</span>${p.buyer.id ? `<span class="eg-s sm">${esc(p.agent.first)} can see when you open this page and which parts you read.</span>` : ''}</section>`;
  const ask = `<section class="eg-card" data-block="ask" id="ask" aria-label="Ask about this home"><div class="eg-k"><span class="n">Ask about this home</span>${DEMO}</div><div class="eg-qs"><button class="eg-q" type="button" data-q="cost">What will it cost me in all?</button><button class="eg-q" type="button" data-q="fair">Is the price fair?</button><button class="eg-q" type="button" data-q="keys">When do I get the keys?</button></div><div class="answers"></div><label class="eg-in"><span class="eg-vh">Ask ${esc(p.agent.first)} anything else</span><input type="text" data-own maxlength="300" placeholder="Anything else goes to ${esc(p.agent.first)}"></label><span class="eg-src">Answers use only the facts on this page</span></section>`;
  const inner = `<div class="eg-pad">${note}${once.map((b) => blockHtml(p, b.id, h)).join('')}${sw}${one}${each.map((b) => blockHtml(p, b.id, h)).join('')}${agent}${form === 'pdf' ? '' : ask}<p class="eg-s sm" style="margin:0 4px">Numbers come from the Atlas Engine, data to ${nice(p.data_as_of)}, and were frozen when this was sent. DEMO marks sample data. A track record is not a promise.</p></div>`;
  // On paper the same page is light, with nothing to press.
  if (form === 'pdf') return `<div class="egx day ppage paper" style="--e-brand:${esc(p.agency.colour ?? '#0F766E')}">${top}${hero}${inner.replace(/#3FD8F0/gi, '#0E7490').replace(/#2FD39A/gi, '#047857').replace(/#FFB020/gi, '#B45309').replace(/#FF4D5E/gi, '#DC2626').replace(/rgba\(255,\s*255,\s*255,/g, 'rgba(11,18,32,')}</div>`;
  return `<div class="egx dark ppage"${p.agency.colour_dark ? ` style="--e-brand:${esc(p.agency.colour_dark)}"` : ''}>${top}${hero}${inner}</div>`;
}

export function answer(p: Piece, q: string, view = 0): { text: string; from: string } {
  const h = p.homes[Math.min(view, p.homes.length - 1)];
  if (q === 'cost') {
    if (h.price == null) return { text: 'The price of this home is not on this page. ' + p.agent.first + ' will tell you.', from: '' };
    const c = costs(h.price, 100, 0, { feePct: p.fee_pct, offPlan: !!h.off_plan });
    return { text: `${aed(h.price)}, plus ${aed(c.extras)} in fees for a cash buyer: ${aed(h.price + c.extras)} in all. With ${p.down_pct}% down you need ${aed(costs(h.price, p.down_pct, p.years, { feePct: p.fee_pct, offPlan: !!h.off_plan }).start)} at the start.`, from: 'Fees' };
  }
  if (q === 'fair') {
    const shown = p.blocks.some((b) => b.id === 'fair' && b.on);
    if (!shown || h.fair == null || h.price == null) return { text: `That is not on this page, so I leave it to ${p.agent.first}.`, from: '' };
    const over = (h.price / h.fair - 1) * 100;
    return { text: `The engine puts the fair price at ${aed(h.fair)}. The asking price is ${Math.abs(over).toFixed(0)}% ${over >= 0 ? 'over' : 'under'} it. Sale prices usually land within ${((h.usual_error ?? 0.066) * 100).toFixed(1)}% of it.`, from: 'Fair price' };
  }
  if (q === 'keys') return { text: h.off_plan ? `The handover filed for this project is ${nice(h.handover)}. It is the developer’s date, not a promise.` : 'It is ready. You get the keys at the transfer, once the price and the fees are paid.', from: 'Risk facts' };
  return { text: `That is not on this page. It goes to ${p.agent.first}.`, from: '' };
}
export { monthly };
