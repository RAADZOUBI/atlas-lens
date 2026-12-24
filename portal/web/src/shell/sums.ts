import { aed, costs, full, monthly, RULES } from '../../../shared/calc';
import type { Ctx } from './Board';

// The sliders on the approved calculator pages, alive. Same rules, same sums as the boards were drawn with.

type El = HTMLElement;
const txt = (e: Element | null | undefined) => (e?.textContent || '').replace(/\s+/g, ' ').trim();

// A drawn track becomes a real slider: finger, mouse and arrow keys.
function slide(track: El, name: string, min: number, max: number, step: number, at: number, on: (v: number) => void): (v: number) => void {
  const fill = track.querySelector<El>('i,s');
  const knob = track.querySelector<El>('b,u');
  let v = at;
  track.setAttribute('role', 'slider');
  track.setAttribute('tabindex', '0');
  track.setAttribute('aria-label', name);
  track.setAttribute('aria-valuemin', String(min));
  track.setAttribute('aria-valuemax', String(max));
  track.style.touchAction = 'none';
  track.style.cursor = 'pointer';
  track.classList.add('live-sl');
  const draw = (n: number) => {
    v = Math.min(max, Math.max(min, Math.round(n / step) * step));
    const p = ((v - min) / (max - min)) * 100 + '%';
    if (fill) fill.style.width = p;
    if (knob) knob.style.left = p;
    track.setAttribute('aria-valuenow', String(v));
  };
  const from = (e: PointerEvent) => {
    const r = track.getBoundingClientRect();
    draw(min + ((e.clientX - r.left) / r.width) * (max - min));
    on(v);
  };
  track.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    track.setPointerCapture(e.pointerId);
    track.focus();
    from(e);
  });
  track.addEventListener('pointermove', (e) => track.hasPointerCapture(e.pointerId) && from(e));
  track.addEventListener('click', (e) => e.stopPropagation());
  track.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    draw(v + d * step);
    on(v);
  });
  draw(at);
  return draw;
}
const k1 = (n: number) => (Math.abs(n) >= 1e6 ? aed(n) : Math.abs(n) >= 1e5 ? aed(n) : 'AED ' + (n / 1000).toFixed(1) + 'k');

function calcDesk(c: Ctx): void {
  const sec = (l: string) => c.page.querySelector<El>(`section[aria-label="${l}"]`);
  const A = sec('Can she afford it?');
  const Mo = sec('Mortgage');
  const R = sec('Rent or buy');
  const F = sec('Fees');
  if (!A || !Mo || !R || !F) return;
  const s = { cash: 780_000, income: 45_000, loans: 2_500, price: 2_780_000, pct: 80, rate: 4.5, years: 25 };
  const cin = (box: El, i: number) => box.querySelectorAll<El>('.cin')[i];
  const val = (box: El, i: number, t: string) => {
    const b = cin(box, i).querySelector('.lab2 > b');
    if (b) b.textContent = t;
  };
  const ASK = 2_950_000;
  const need = (p: number) => costs(p, 20, 25).start;
  const say = A.querySelector<El>('[style*="padding: 12px 14px"]');
  const big = A.querySelector<El>('.big');
  const line = big?.nextElementSibling as El | null;
  const bar = A.querySelector<El>('[style*="margin: 48px 6px 44px"]');
  const spots = [...(bar?.children ?? [])] as El[];
  const X = (p: number) => Math.max(0, Math.min(100, ((p / 1e6 - 2.4) / 2.304) * 100)) + '%';
  const afford = () => {
    val(A, 0, aed(s.cash));
    val(A, 1, 'AED ' + full(s.income));
    val(A, 2, 'AED ' + full(s.loans));
    const byCash = Math.max(0, (s.cash - 8220) / 0.267);
    const pay = Math.max(0, s.income / 2 - s.loans);
    const byInc = pay / monthly(1, 25) / 0.8;
    const max = Math.min(byCash, byInc);
    if (big) big.textContent = aed(max);
    if (line) line.innerHTML = byCash <= byInc ? `fees included. <b style="color: var(--ink)">Her cash sets the limit, not her income</b>: the bank would lend for a home up to ${aed(byInc)}.` : `fees included. <b style="color: var(--ink)">Her income sets the limit, not her cash</b>: her cash would do for a home up to ${aed(byCash)}.`;
    for (const [i, v] of [[2, byCash], [3, byCash], [4, byInc], [5, byInc]] as [number, number][]) {
      if (!spots[i]) continue;
      spots[i].style.left = X(v);
      const b = spots[i].querySelector('b');
      if (b) b.textContent = aed(v);
    }
    const w = (p: number) => {
      const d = s.cash - need(p);
      return d >= 0 ? `<b class="up">${k1(d)} to spare</b>` : `<b class="dn">${k1(-d)} short</b>`;
    };
    if (say) say.innerHTML = `At AED 2.78M she needs <b>${aed(need(2_780_000))}</b> in cash and has ${aed(s.cash)}: ${w(2_780_000)}. At the asking price she would be ${w(ASK)}.`;
  };
  const mbig = Mo.querySelector<El>('.big');
  const share = [...Mo.querySelectorAll<El>('span.mut')].find((x) => /All her loan payments/.test(txt(x)));
  const rows = [...Mo.querySelectorAll<El>('[style*="70px 1fr 90px"]')];
  const mort = () => {
    const loan = (s.price * s.pct) / 100;
    const m = monthly(loan, s.years, s.rate);
    val(Mo, 0, aed(s.price));
    val(Mo, 1, `${aed(loan)} · ${s.pct}%`);
    val(Mo, 2, s.rate.toFixed(2) + '% a year');
    val(Mo, 3, String(s.years));
    if (mbig) mbig.textContent = k1(m);
    const p = Math.round(((m + s.loans) / s.income) * 100);
    if (share?.firstChild) share.firstChild.textContent = `All her loan payments come to ${p}% of income; the cap is 50% `;
    if (share) share.style.color = p > 50 ? 'var(--down-ink)' : '';
    const ys = [15, 20, 25].map((y) => monthly(loan, y, s.rate));
    rows.forEach((r, i) => {
      const b = r.querySelector('b');
      const bar_ = r.querySelector<El>('.bar i');
      if (b) b.textContent = k1(ys[i]);
      if (bar_) {
        bar_.style.width = Math.min(100, (ys[i] / 17_900) * 100) + '%';
        bar_.style.background = [15, 20, 25][i] === s.years ? 'var(--lens-home)' : 'var(--ink-3)';
      }
    });
    // Fees at this price and loan.
    const down = s.price - loan;
    const reg = loan ? Math.round(loan * 0.0025) + 290 : 0;
    const val_ = loan ? RULES.valuation : 0;
    const arr = Math.round(loan * 0.005);
    const parts = [down, s.price * 0.04, RULES.trustee, RULES.title_deed, reg, Math.round(s.price * 0.021), val_, arr];
    const start = parts.reduce((a, b) => a + b, 0);
    const fr = [...F.querySelectorAll<El>('.fr')];
    [...parts, start].forEach((v, i) => {
      const b = fr[i]?.lastElementChild;
      if (b) b.textContent = 'AED ' + full(v);
    });
    const dl = fr[0]?.querySelector('b');
    if (dl) dl.textContent = `Down payment, ${100 - s.pct}%`;
    const sub = F.querySelector<El>('.w-h .dim');
    if (sub) sub.textContent = 'every cost of buying at ' + aed(s.price);
    const top = [...F.querySelectorAll<El>('span.mut')].find((x) => /^Fees on top/.test(txt(x)));
    if (top) top.innerHTML = `Fees on top of the down payment: <b style="color:var(--ink)">AED ${full(start - down)}</b>, about ${(((start - down) / s.price) * 100).toFixed(1)}% of the price.`;
    // Rent or buy.
    const rent = (s.price * 0.0515) / 12;
    const sc = 2_070;
    const int = (loan * s.rate) / 1200;
    const v = [...R.querySelectorAll<El>('.kp .v')];
    if (v[0]) v[0].textContent = k1(rent);
    if (v[1]) v[1].textContent = k1(m + sc);
    const d = R.querySelectorAll<El>('.kp')[1]?.querySelector('.dim');
    if (d) d.textContent = `mortgage ${(m / 1000).toFixed(1)}k + service charge 2.1k`;
    const rr = [...R.querySelectorAll<El>('[style*="1fr 110px"]')];
    [int + sc, m - int, (start * 0.04) / 12].forEach((n, i) => {
      const b = rr[i]?.lastElementChild;
      if (b) b.textContent = k1(n);
    });
    const l3 = rr[2]?.firstElementChild?.firstChild;
    if (l3) l3.textContent = `What her ${aed(start)} could earn elsewhere at 4% `;
    const own = int + sc + (start * 0.04) / 12;
    const end = [...R.querySelectorAll<El>('div')].find((x) => /^Month by month/.test(txt(x)));
    if (end) end.innerHTML = `Month by month: about ${k1(own)} to own against ${k1(rent)} to rent. What buying has to earn back is the <b>${aed(start - down)}</b> of one-off fees, so it suits her if she means to stay.`;
  };
  const tr = (box: El, i: number) => cin(box, i).querySelector<El>('.sl') as El;
  slide(tr(A, 0), 'Cash she has', 240_000, 1_440_000, 10_000, s.cash, (v) => { s.cash = v; afford(); });
  slide(tr(A, 1), 'Income a month', 15_000, 75_000, 1_000, s.income, (v) => { s.income = v; afford(); mort(); });
  slide(tr(A, 2), 'Other loans a month', 0, 20_000, 500, s.loans, (v) => { s.loans = v; afford(); mort(); });
  slide(tr(Mo, 0), 'Price', 1_500_000, 4_700_000, 10_000, s.price, (v) => { s.price = v; mort(); });
  slide(tr(Mo, 1), 'Loan', 0, 80, 5, s.pct, (v) => { s.pct = v; mort(); });
  slide(tr(Mo, 2), 'Rate', 1, 9, 0.05, s.rate, (v) => { s.rate = v; mort(); });
  slide(tr(Mo, 3), 'Years', 5, 25, 1, s.years, (v) => { s.years = v; mort(); });
  // The row on top jumps to its part.
  c.page.querySelectorAll<El>('.chip').forEach((x) => {
    const t = txt(x);
    const to = sec(t);
    if (!to && !/^(All|Payment plan)/.test(t)) return;
    x.setAttribute('role', 'button');
    x.setAttribute('tabindex', '0');
    x.dataset.own = '1';
    x.addEventListener('click', () => {
      if (/^Payment plan/.test(t)) return c.go('/desk/plan');
      for (const l of ['Can she afford it?', 'Mortgage', 'Fees', 'Rent or buy']) {
        const q = sec(l);
        if (q) q.hidden = t !== 'All' && l !== t;
      }
      c.page.querySelectorAll('.chip').forEach((y) => y.classList.toggle('on', y === x));
    });
  });
}

function calcPlan(c: Ctx): void {
  const row = c.page.querySelector<El>('.ca-sl');
  const track = row?.querySelector<El>('i');
  const b = row?.querySelector('b');
  const out = [...c.page.querySelectorAll<El>('.ca-r')].find((x) => /A month, from the handover/.test(txt(x)))?.querySelector('b');
  if (track && b && out)
    slide(track, 'Years', 5, 25, 1, 25, (v) => {
      b.textContent = String(v);
      out.textContent = 'AED ' + full(Math.round(monthly(825_000, v) / 100) * 100);
    });
}

function calcEarn(c: Ctx): void {
  const P = c.page;
  const row = P.querySelector<El>('.ca-sl');
  const track = row?.querySelector<El>('i');
  const b = row?.querySelector('b');
  if (!track || !b) return;
  const kinds: Record<string, { c: string; n: string; l: string }> = {};
  const cells = [...P.querySelectorAll<El>('.cb-t')];
  cells.forEach((x) => {
    const t = txt(x);
    const l = /his$/.test(t) ? 'his' : /charge$/.test(t) ? 'service charge' : 'nobody in it';
    kinds[l] ??= { c: x.className, n: l === 'nobody in it' ? '0' : '12.4k', l };
  });
  const find = (re: RegExp) => [...P.querySelectorAll<El>('*')].filter((x) => x.children.length === 0 && re.test(txt(x)))[0];
  const year = find(/^AED 111k$/);
  const net = [...P.querySelectorAll<El>('*')].filter((x) => x.children.length === 0 && /^4\.0%$/.test(txt(x)))[0];
  const sub = find(/^with one empty month$/);
  const bars = [...P.querySelectorAll<El>('.cb-yr')];
  slide(track, 'Empty months a year', 0, 3, 1, 1, (v) => {
    b.textContent = String(v);
    const his = (149_000 * (12 - v)) / 12 - 25_500;
    if (year) year.textContent = 'AED ' + Math.round(his / 1000) + 'k';
    if (net) net.textContent = ((his / 2_750_000) * 100).toFixed(1) + '%';
    if (sub) sub.textContent = v === 0 ? 'if it is never empty' : `with ${['', 'one', 'two', 'three'][v]} empty month${v > 1 ? 's' : ''}`;
    cells.forEach((x, i) => {
      const k = kinds[i >= 12 - v ? 'nobody in it' : i >= 10 - v ? 'service charge' : 'his'];
      if (!k) return;
      x.className = k.c;
      const leaf = [...x.querySelectorAll<El>('*')].filter((y) => y.children.length === 0 && txt(y));
      if (leaf.length >= 3) {
        leaf[1].textContent = k.n;
        leaf[2].textContent = k.l;
      }
    });
    bars.forEach((x, i) => x.classList.toggle('on', i === v));
  });
  const keep = P.querySelectorAll<El>('.ca-sl')[1];
  if (keep) {
    keep.style.cursor = 'pointer';
    keep.addEventListener('click', () => c.say('The manager’s fee is his to give: it is not guessed.'));
  }
}

export function sums(c: Ctx): void {
  if (c.name === 'CalcDesk') calcDesk(c);
  if (c.name === 'CalcPlan') calcPlan(c);
  if (c.name === 'CalcEarn') calcEarn(c);
}
