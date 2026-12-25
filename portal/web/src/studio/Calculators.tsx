import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { aed, costs, full, RULES, SAMPLE_RATE, short } from '../../../shared/calc';
import { day } from '../lib/api';
import { copyText, say, useStudio, type Shelf } from '../lib/store';
import { Dlg } from '../shell/Dlg';
import { BuildingPick } from '../shell/Pick';
import { Frame, Wait } from '../shell/Frame';
import { Head, Ic, P } from './kit';

const Slide = ({ l, v, min, max, step, val, on, a, b }: { l: string; v: string; min: number; max: number; step: number; val: number; on: (n: number) => void; a: string; b: string }) => (
  <label className="sl-range">
    <span><b>{l}</b><strong className="disp">{v}</strong></span>
    <input type="range" min={min} max={max} step={step} value={val} onChange={(e) => on(Number(e.target.value))} style={{ ['--x' as string]: (val - min) / (max - min) }} />
    <span className="e"><small>{a}</small><small>{b}</small></span>
  </label>
);
// The sums at the asking price, moved by hand. The rate is a sample until a bank's own is typed in.
export function Calculators() {
  const { data } = useStudio();
  const [q, setQ] = useSearchParams();
  const [pick, setPick] = useState(false);
  const key = q.get('home') ?? 'ATL-B-thrr77fbg';
  const b = data?.buildings.find((x) => x.key === key) ?? null;
  const l = data?.listings.find((x) => x.building_key === key) ?? null;
  const [price, setPrice] = useState(0);
  const [down, setDown] = useState(20);
  const [years, setYears] = useState(25);
  const [rate, setRate] = useState(SAMPLE_RATE);
  const [off, setOff] = useState(false);
  useEffect(() => {
    if (!data) return;
    setPrice(Math.round(l?.asking_aed ?? b?.unit?.price_aed ?? 2_000_000));
    setOff(!!b?.off_plan && !/Cove II/.test(b.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!data, key]);
  const c = useMemo(() => costs(price || 0, down, years, { rate, offPlan: off }), [price, down, years, rate, off]);
  if (!data) return <Frame mood="studio" title="Calculators"><Wait>Opening…</Wait></Frame>;
  const ways = [20, 40, 100].map((d) => ({ d, c: costs(price || 0, d, years, { rate, offPlan: off }) }));
  const parts: [string, number, string][] = [
    [`Down payment, ${down}%`, c.down, '#7c5cff'],
    [`DLD transfer fee, ${RULES.dld_pct}%`, c.dld, '#3fd8f0'],
    [`Our fee, ${RULES.fee_pct}% + VAT`, c.fee, '#2fd39a'],
    [off ? (c.loan ? 'Mortgage registration, bank' : 'Nothing else at the start') : c.loan ? 'Trustee, deed, mortgage registration, bank' : 'Trustee office and title deed', c.rest, '#ffb020'],
  ];
  const lines = `${b?.name ?? 'The home'} at AED ${full(price)}\nCash at the start: AED ${full(c.start)}\n${parts.map((p) => `${p[0]}: AED ${full(p[1])}`).join('\n')}\n${c.loan ? `Then AED ${full(c.monthly)} a month for ${years} years at ${rate}%${rate === SAMPLE_RATE ? ', a sample rate' : ''}` : 'No mortgage'}\nRules checked ${day(RULES.checked_on)}. Not financial advice.`;
  return (
    <Frame mood="studio" title="Calculators">
      <div className="st3 sl">
        <Head trail={<><Link to="/studio">Workbench</Link> / <b>Calculators</b></>} tabs={<span className="sl-seg"><button type="button" aria-pressed="true">What it costs</button><Link to="/studio/calculators/plan">Payment plan</Link><Link to="/studio/calculators/homes">Two homes</Link><Link to="/studio/calculators/earn">What it earns</Link></span>}>
          <button type="button" className="btn sm" onClick={async () => say((await copyText(lines)) ? 'The sums are copied.' : 'The browser did not let me copy.')}>Copy the sums</button>
          {b && <Link className="cta sm" to={'/studio/create?home=' + b.key}>Put it in a proposal <Ic d={P.arrow} /></Link>}
        </Head>
        <div className="sl-calc">
          <section className="wb-p sl-pad">
            <div className="sl-eh"><h2 className="sl-e">The home</h2></div>
            <button type="button" className="sl-row" onClick={() => setPick(true)}>
              {b?.picture && <img src={b.picture.src} alt="" />}
              <span><b>{b?.name ?? 'Pick a building'}</b><small>{l ? `Our ${l.unit_type}, asked by the owner` : b?.unit ? `A typical ${b.unit.type}, by the engine` : 'Type a price below'}</small></span>
              <em className="lnk">Change</em>
            </button>
            <label className="fld">Asking price, AED<input inputMode="numeric" value={price ? full(price) : ''} onChange={(e) => setPrice(Math.min(500_000_000, Number(e.target.value.replace(/\D/g, ''))))} /></label>
            <div className="chips">
              <button type="button" className="wchip" aria-pressed={!off} onClick={() => setOff(false)}>Ready</button>
              <button type="button" className="wchip" aria-pressed={off} onClick={() => setOff(true)}>Off-plan</button>
            </div>
            <Slide l="Down payment" v={down + '%'} min={20} max={100} step={5} val={down} on={setDown} a="20%, the least" b="cash" />
            <Slide l="Years to pay" v={String(years)} min={5} max={25} step={1} val={years} on={setYears} a="5" b="25, the most" />
            <Slide l={'The bank’s rate' + (rate === SAMPLE_RATE ? ', sample' : '')} v={rate.toFixed(2) + '%'} min={3} max={8} step={0.05} val={rate} on={setRate} a="3%" b="8%" />
            {off && down < 50 && <p className="msg bad">A bank lends up to {RULES.offplan_loan_max_pct}% on an off-plan home. Most buyers pay the developer’s plan instead.</p>}
          </section>
          <section className="wb-p sl-pad">
            <div className="sl-eh"><h2 className="sl-e">What is needed</h2><span>at the asking price</span></div>
            <div className="sl-two">
              <div><small>Cash at the start</small><b className="disp">{aed(c.start)}</b><span>AED {full(c.start)}</span></div>
              <div><small>Then, a month</small><b className="disp">{c.loan ? aed(c.monthly) : 'Nothing'}</b><span>{c.loan ? `for ${years} years` : 'no loan'}</span></div>
            </div>
            <div className="sl-stack">{parts.map((p) => <i key={p[0]} style={{ flexGrow: Math.max(1, p[1]), background: p[2] }} />)}</div>
            <ul className="sl-list">{parts.map((p) => <li key={p[0]}><span><i style={{ background: p[2] }} />{p[0]}</span><b>{full(p[1])}</b></li>)}<li><span>Interest over the whole loan</span><b>{full(c.interest)}</b></li></ul>
            <p className="sl-n">DLD: {RULES.dld_pct}% of the price. Central Bank: at least {RULES.min_down_pct}% down on an expatriate’s first home under AED 5M, {RULES.years_max} years at most. Checked {day(RULES.checked_on)}. The bank’s own charges are samples.</p>
          </section>
          <section className="wb-p sl-pad">
            <div className="sl-eh"><h2 className="sl-e">Three ways to pay</h2></div>
            {ways.map((w) => (
              <button type="button" key={w.d} className={'sl-way' + (w.d === down ? ' on' : '')} onClick={() => setDown(w.d)}>
                <b className="disp">{w.d === 100 ? 'Cash' : w.d + '% down'}</b>
                <span><small>At the start</small>{aed(w.c.start)}</span>
                <span><small>A month</small>{w.c.loan ? short(w.c.monthly) : '—'}</span>
                <span><small>In all</small>{aed(w.c.price + w.c.extras + w.c.interest)}</span>
              </button>
            ))}
            <p className="sl-n">“In all” is the price, the fees and the interest. These are sums, not financial advice: the bank decides the real rate.</p>
          </section>
        </div>
      </div>
      {pick && (
        <Dlg title="Which building?" onClose={() => setPick(false)}>
          <BuildingPick value={null} onPick={(x: Shelf | null) => { if (x) { setQ({ home: x.key }, { replace: true }); setPick(false); } }} />
          <div style={{ minHeight: 150 }} />
        </Dlg>
      )}
    </Frame>
  );
}
