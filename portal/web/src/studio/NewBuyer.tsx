import { useState, type FormEvent } from 'react';
import { aed } from '../../../shared/calc';
import { api } from '../lib/api';
import { refresh, say } from '../lib/store';
import { Ic, P } from './kit';

// Someone new: a name and five short questions, and the first proposal can start.
const money = (s: string) => { const t = s.toLowerCase().replace(/[^\d.mk]/g, ''), n = parseFloat(t); return !Number.isFinite(n) ? 0 : /m/.test(t) || n < 100 ? n * 1e6 : /k/.test(t) ? n * 1e3 : n; };
export function NewBuyer({ close, then }: { close: () => void; then: (id: string) => void }) {
  const [n, setN] = useState(''), [max, setMax] = useState(''), [beds, setBeds] = useState(''), [areas, setAreas] = useState<string[]>([]), [purpose, setPurpose] = useState(''), [at, setAt] = useState(''), [busy, setBusy] = useState(false), [bad, setBad] = useState('');
  const v = money(max), save = async (e: FormEvent) => {
    e.preventDefault(); if (n.trim().length < 2) return setBad('Give the buyer a name.'); setBusy(true); setBad('');
    try { const r = await api<{ id: string }>('/studio/buyers', { body: { name: n, max_aed: v, beds: beds || null, areas, purpose: purpose || null, when: at || null } }); refresh(); say('The buyer is saved in the Desk.'); then(r.id); } catch (x) { setBad(x instanceof Error ? x.message : 'It was not saved.'); setBusy(false); }
  };
  const One = ({ of, now, on }: { of: string[]; now: string | string[]; on: (x: string) => void }) => <span className="chips">{of.map((x) => <button key={x} type="button" className="wchip" aria-pressed={Array.isArray(now) ? now.includes(x) : now === x} onClick={() => on(x)}>{x.replace(' bed', '')}</button>)}</span>;
  const W = ({ t, d }: { t: string; d: string }) => (t ? <b style={{ color: 'var(--ink)' }}>{t}</b> : <u>{d}</u>);
  return (
    <div className="l2-main full"><section className="wb-p l2-c l2-one" aria-label="A new buyer"><div className="l2-h"><h2>A new buyer</h2><span>five short questions · the name is for the Desk</span></div>
      <div className="l2-nw"><form className="l2-nf" onSubmit={(e) => void save(e)}><label className="nm2"><b>Name</b><input type="text" placeholder="Full name" autoFocus value={n} onChange={(e) => setN(e.target.value)} /></label>
        <div className="l2-ng">
          <div className="nq2"><i>1</i><div><b>Budget</b><input type="text" placeholder="Up to, in AED: 2.5M" aria-label="Budget" value={max} onChange={(e) => setMax(e.target.value)} /></div></div>
          <div className="nq2"><i>2</i><div><b>Beds</b><One of={['Studio', '1 bed', '2 bed', '3 bed', '4 bed']} now={beds} on={(x) => setBeds(x === beds ? '' : x)} /></div></div>
          <div className="nq2 w"><i>3</i><div><b>Area</b><One of={['Creek Island', 'Business Bay', 'JVC']} now={areas} on={(x) => setAreas(areas.includes(x) ? areas.filter((a) => a !== x) : [...areas, x])} /></div></div>
          <div className="nq2"><i>4</i><div><b>To live in, or to invest</b><One of={['Live in', 'Invest', 'Both']} now={purpose} on={(x) => setPurpose(x === purpose ? '' : x)} /></div></div>
          <div className="nq2"><i>5</i><div><b>When</b><One of={['Now', 'In 3 months', 'This year', 'Not sure']} now={at} on={(x) => setAt(x === at ? '' : x)} /></div></div>
        </div><span style={{ flex: 1, minHeight: 24 }} />{bad && <div className="msg bad" role="alert">{bad}</div>}
        <div className="acts"><button className="cta" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save and see what fits'} <Ic d={P.arrow} /></button><button className="btn" type="button" style={{ height: 56, padding: '0 26px' }} onClick={close}>Cancel</button></div></form>
        <aside className="l2-nc"><div className="l2-pc emp"><span className="eic"><Ic d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20a7 7 0 0 1 14 0" s={40} /></span><span className="tx"><b className="nm">{n || 'New buyer'}</b><span className="k">Not in the Desk yet</span><p><W t={beds} d="beds" /> in <W t={areas.join(' or ')} d="an area" />, <W t={purpose.toLowerCase()} d="to live in or invest" />, <W t={at.toLowerCase()} d="when" />, up to <W t={v ? aed(v) : ''} d="a budget" />.</p></span></div><ol><li><i>1</i>Saved to the Desk as a new buyer.</li><li><i>2</i>Studio lists the homes that fit the budget, the beds and the area.</li><li><i>3</i>The A.file’s other questions come later, and the fit gets sharper.</li></ol></aside></div></section></div>
  );
}
