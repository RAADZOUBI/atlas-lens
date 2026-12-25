import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { aed, costs, full } from '../../../shared/calc';
import { BLOCKS, type BlockId } from '../../../shared/piece';
import { api } from '../lib/api';
import { usePortal } from '../lib/portal';
import { refresh, say, useStudio, type Buyer, type FitHome } from '../lib/store';
import { Frame, Wait } from '../shell/Frame';
import { Head, Ic, P, Steps } from './kit';
import './look.css';
import { face, FairMark, feeSegs, init, M, MapMark, PriceLine, Ring, riskSegs, Segs, Wish, wishSegs } from './look';
import { NewBuyer } from './NewBuyer';
import { PickHome } from './tool';

// Setting a piece up: who it is for, which homes, what goes in. The approved second look, on the Desk's buyers and the
// engine's homes. Studio ticks what fits; the agent changes what he likes.

type Kind = 'proposal' | 'comparison' | 'offer';
const KINDS: [Kind, string][] = [['proposal', 'Proposal'], ['comparison', 'Comparison'], ['offer', 'Price offer']];
const ANGLES = ['Lifestyle', 'Investment', 'Prestige', 'Safety', 'Exit'];
const USER = 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20a7 7 0 0 1 14 0', MIND = 'M11 17a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM16 16l4 4M9 11h4M11 9v4';
const Srch = ({ v, on, cls = '' }: { v: string; on: (v: string) => void; cls?: string }) => <input className={'sl-in ' + cls} type="search" placeholder="Search buyers" aria-label="Search buyers" value={v} onChange={(e) => on(e.target.value)} />;

function Who({ buyers, pick }: { buyers: Buyer[]; pick: (id: string) => void }) {
  const [f, setF] = useState('all'), [find, setFind] = useState('');
  const c: [string, string, (b: Buyer) => boolean][] = [['all', 'All', () => true], ['looking', 'Looking', (b) => !b.is_client], ['clients', 'Clients', (b) => b.is_client], ['half', 'A.file under half', (b) => (b.afile_pct ?? 0) < 50], ['blocked', 'Blocked', (b) => b.blockers > 0]];
  const rows = buyers.filter(c.find(([k]) => k === f)?.[2] ?? (() => true)).filter((b) => b.name.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <div className="l2-main full"><section className="wb-p l2-c l2-one" aria-label="The buyer">
      <div className="l2-h"><h2>Who is it for?</h2><span>the ring is the A.file</span><div className="chips tight">{c.map(([k, l, fn]) => <button key={k} type="button" className="wchip" aria-pressed={f === k} onClick={() => setF(k)}>{l} <small>{buyers.filter(fn).length}</small></button>)}</div><Srch v={find} on={setFind} /></div>
      <div className="l2-pg">
        <div className="g">{rows.map((b) => { const pct = b.afile_pct ?? 0, m = b.matches[0]; return (
          <button key={b.id} type="button" className="l2-pc" onClick={() => pick(b.id)}>{face(b) ? <img src={face(b)!} alt="" style={{ objectPosition: '50% 0' }} /> : <i className="nop">{init(b.name)}</i>}<span className="l2-sh" /><span className="af"><Ring v={pct} s={44} w={4} c={pct < 50 ? '#fda4af' : '#b6a8ff'} /><b>{pct}%</b></span>{b.blockers > 0 && <span className="bk">{b.blockers} blocker{b.blockers > 1 ? 's' : ''}</span>}
            <span className="tx"><b className="nm">{b.name}</b><span className="k">{b.kind}</span><span className="st"><b>{b.stage}</b>{b.where}</span><span className="mt">{m?.score != null ? <><b>{m.score}</b><span>{m.name}<small>Best Life Match, DEMO</small></span></> : <span>{b.is_client ? 'Bought with us' : 'No match yet'}<small>{b.is_client ? 'Client 360 tracks the home' : 'The engine’s homes show next'}</small></span>}</span></span></button>); })}{!rows.length && <p className="l2-wish">No buyer by that name.</p>}</div>
        <div className="t"><button type="button" className="l2-pt" onClick={() => pick('new')}><span className="eic"><Ic d={P.plus} s={22} /></span><b>New buyer</b><span>Five short questions. Saved to the Desk.</span></button><button type="button" className="l2-pt" onClick={() => pick('none')}><span className="eic"><Ic d={P.house} s={22} /></span><b>No buyer</b><span>A general piece, for anyone.</span></button></div>
      </div></section></div>
  );
}

export function Create() {
  const [q, setQ] = useSearchParams(), { data, problem } = useStudio(), nav = useNavigate(), { portal } = usePortal();
  const kind = (KINDS.find(([k]) => k === q.get('kind'))?.[0] ?? 'proposal') as Kind, who = q.get('buyer') ?? '';
  const [fits, setFits] = useState<FitHome[] | null>(null), [also, setAlso] = useState<string[]>([]), [picked, setPicked] = useState<string[]>([]), [from, setFrom] = useState('all'), [find, setFind] = useState('');
  const [off, setOff] = useState<Set<BlockId>>(new Set(['market'])), [angle, setAngle] = useState(''), [blocker, setBlocker] = useState(true), [busy, setBusy] = useState(false), [add, setAdd] = useState(false);
  const buyer = data?.buyers.find((b) => b.id === who) ?? null, max = kind === 'offer' ? 1 : 4;
  const put = (o: Record<string, string>) => { const n = new URLSearchParams(q); Object.entries(o).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); setQ(n, { replace: true }); };
  // Homes named in the address, by key or by name.
  const asked = useMemo(() => (data ? q.getAll('home').flatMap((h) => h.split(',')).map((h) => data.buildings.find((b) => b.key === h || b.name === h)?.key).filter((k): k is string => !!k) : []), [data, q]);
  const more = [...new Set([...also, ...asked])], ready = !!data && !!who && who !== 'new' && (who === 'none' || !!buyer);
  useEffect(() => { setFits(null); setAlso([]); setPicked([]); }, [who]);
  useEffect(() => {
    if (!ready) return;
    let on = true;
    void api<{ homes: FitHome[] }>(`/studio/fits/${who}${more.length ? '?also=' + more.join(',') : ''}`).then((r) => {
      if (!on) return;
      setFits(r.homes);
      // Studio ticks first: what was asked for, the home of the next viewing, or the best fits.
      setPicked((p) => { if (p.length) return p; const ok = r.homes.filter((h) => kind !== 'offer' || h.ours), first = asked.filter((k) => ok.some((h) => h.key === k)); if (first.length) return kind === 'comparison' && first.length < 2 ? [...first, ...ok.filter((h) => !first.includes(h.key)).slice(0, 2).map((h) => h.key)] : first.slice(0, max); const all = Number(q.get('all')) || (kind === 'comparison' ? 3 : 0); if (all > 1) return ok.slice(0, Math.min(max, all)).map((h) => h.key); const v = ok.find((h) => h.key === buyer?.viewing_key) ?? ok[0]; return v ? [v.key] : []; });
    }, (e) => on && say(e instanceof Error ? e.message : 'It did not load.'));
    return () => { on = false; };
  }, [who, ready, more.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!fits) return; setPicked((p) => { const mine = fits.filter((h) => h.ours); if (kind === 'offer') { const k = p.find((x) => mine.some((h) => h.key === x)) ?? mine[0]?.key; return k ? [k] : []; } if (kind === 'comparison' && p.length < 2) return [...p, ...fits.filter((h) => !p.includes(h.key)).slice(0, 3 - p.length).map((h) => h.key)]; return p; }); }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setAngle(buyer?.angle ?? 'Lifestyle'), [buyer?.id, buyer?.angle]);
  if (!data) return <Frame mood="studio" title="Create"><Wait title={problem ? 'It did not open' : undefined}>{problem ?? 'Opening your buyers…'}</Wait></Frame>;

  const shell = (x: React.ReactNode) => (
    <Frame mood="studio" title="Create"><div className="st3 sl l2 tl"><Head back={ready || who === 'new' ? '/studio/create?kind=' + kind : '/studio'} trail={<><Link to="/studio">Workbench</Link> / <b>Create</b></>} tabs={<span className="sl-seg" role="group" aria-label="What to make">{KINDS.map(([k, l]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => put({ kind: k })}>{l}</button>)}</span>}><Steps at={1} /></Head>{x}</div></Frame>
  );
  if (who === 'new') return shell(<NewBuyer close={() => put({ buyer: '' })} then={(id) => put({ buyer: id })} />);
  if (!ready) return shell(<Who buyers={data.buyers} pick={(id) => put({ buyer: id })} />);

  const homes = fits ?? [], first = buyer?.name.split(' ')[0] ?? null, sel = picked.map((k) => homes.find((h) => h.key === k)).filter((h): h is FitHome => !!h), h0 = sel[0], many = sel.length > 1;
  const shown = homes.filter((h) => (from === 'ours' ? h.ours : from === 'market' ? !h.ours : true)), size = sel.length === 1 ? 'big' : sel.length === 2 ? 'wide' : 'mid';
  const toggle = (h: FitHome) => { if (kind === 'offer' && !h.ours) return; setPicked((p) => (p.includes(h.key) ? p.filter((x) => x !== h.key) : kind === 'offer' ? [h.key] : p.length >= max ? (say('Four homes at most.'), p) : [...p, h.key])); };
  const half = (buyer?.afile_pct ?? 0) < 50, start = (h: FitHome) => (h.price ? costs(h.price, 20, 25, { offPlan: !!h.off_plan }).start : null), list = (f: (h: FitHome) => string) => sel.map(f).join(', ');
  type Row = [BlockId, string, boolean, React.ReactNode?];
  const R: Partial<Record<BlockId, Row>> = {
    offer: ['offer', 'the owner’s price and the steps', true],
    brief: ['brief', !buyer ? 'no buyer, no brief' : many ? 'each wish, home by home' : h0?.of ? `${h0.met} of ${h0.of} met` : 'from the Desk', !!buyer, h0?.asks?.length ? <Segs of={wishSegs(h0)} /> : null],
    match: ['match', !buyer ? 'needs a buyer' : half ? 'the A.file is under half' : sel.some((h) => h.match?.score != null) ? list((h) => String(h.match?.score ?? '—')) + ' · DEMO' : 'no Life Match yet', !!buyer && !half && sel.some((h) => h.match?.score != null), h0?.match?.score != null ? <Ring v={h0.match.score} s={22} w={3.5} /> : null],
    score: ['score', !h0 ? '' : many ? list((h) => h.rating ?? '—') : h0.outlook != null ? `Outlook ${h0.outlook}` : 'not rated yet', true, h0?.rating && !many ? <span className={'seal-s r-' + h0.rating}>{h0.rating}</span> : null],
    fair: ['fair', many ? 'each against its price' : h0?.fair && h0.price ? `${M(h0.fair)}, ${h0.ours ? 'asks' : 'sells at'} ${M(h0.price)}` : 'the engine has none', many || !!h0?.fair, h0?.fair && h0.price && !many ? <FairMark price={h0.price} fair={h0.fair} /> : null],
    fees: ['fees', many ? 'the cash to start, for each' : h0 && start(h0) ? `${aed(start(h0))} to start` : 'at the asking price', true, h0?.price ? <Segs of={feeSegs(h0.price, !!h0.off_plan)} /> : null],
    risk: ['risk', many ? list((h) => (h.risk ?? '—').toLowerCase()) : (h0?.risk ?? 'from the engine').toLowerCase(), true, h0?.risk && !many ? <Segs of={riskSegs(h0.risk)} /> : null],
    map: ['map', h0?.life.places != null && !many ? `${h0.life.places} places on foot` : 'what is around it', true, <MapMark key="m" />],
    photos: ['photos', many ? 'one picture each' : h0 ? `${h0.pictures.length || 'no'} picture${h0.pictures.length === 1 ? '' : 's'}` : '', sel.some((h) => h.pictures.length > 0), h0?.pictures.length ? <span className="mph">{(many ? sel.map((h) => h.pictures[0]).filter(Boolean) : h0.pictures).slice(0, 3).map((p) => <img key={p.src} src={p.src} alt="" />)}</span> : null],
    plan: ['plan', sel.some((h) => h.plan && h.off_plan) ? 'the developer’s plan' : sel.every((h) => !h.off_plan) ? 'not needed: it is ready' : 'only for our off-plan homes', sel.some((h) => h.plan && h.off_plan)],
    compare: ['compare', many ? `${sel.length} homes, side by side` : 'needs two homes or more', many],
    market: ['market', 'Dubai flat sales, the last month', true],
  };
  const rows = (kind === 'comparison' ? ['compare', 'brief', 'fees', 'market'] : kind === 'offer' ? ['offer', 'fair', 'fees', 'risk', 'brief', 'score', 'map', 'photos', 'plan'] : ['brief', ...(many ? ['compare'] : []), 'match', 'score', 'fair', 'fees', 'risk', 'map', 'photos', 'market', 'plan', ...(many ? [] : ['compare'])]).map((k) => R[k as BlockId] as Row);
  const forced = (id: BlockId) => id === 'offer' || (kind === 'comparison' && id === 'compare'), on = rows.filter(([id, , ok]) => ok && (forced(id) || !off.has(id)));
  const need = !sel.length ? (kind === 'offer' ? 'Pick one of our listings' : 'Pick a home') : kind === 'comparison' && sel.length < 2 ? 'Pick one more home' : '';
  const go = async () => { setBusy(true); try { const r = await api<{ id: string }>('/pieces', { body: { kind, buyer: who === 'none' ? null : who, homes: picked, angle, blocker, blocks: on.map(([id]) => id) } }); refresh(); nav('/studio/edit/' + r.id); } catch (e) { say(e instanceof Error ? e.message : 'It was not made.'); setBusy(false); } };
  const asks = h0?.asks ?? [], overs = many ? null : h0?.no ?? null, others = data.buyers.filter((b) => b.id !== who).filter((b) => b.name.toLowerCase().includes(find.trim().toLowerCase()));
  return shell(
    <div className="l2-main su">
      <section className="wb-p l2-c l2-who" aria-label="The buyer">
        <div className={'l2-por' + (face(buyer) ? '' : ' nob')}>{face(buyer) ? <img src={face(buyer)!} alt={buyer!.name} style={{ objectPosition: '50% 18%' }} /> : buyer ? init(buyer.name) : <span className="eic"><Ic d={USER} s={30} /></span>}<div className="l2-nm" style={{ textAlign: 'left' }}><h2>{buyer?.name ?? 'Anyone'}</h2><p style={{ fontFamily: '"IBM Plex Sans", sans-serif', fontWeight: 400 }}>{buyer ? `${buyer.kind} · with ${buyer.agent}` : 'A general piece, without a name'}</p></div></div>
        <div className="l2-in">
          {buyer && <><Wish b={buyer} /><div className="l2-af"><Ring v={buyer.afile_pct ?? 0} s={50} w={5} c={half ? '#fda4af' : '#b6a8ff'} /><b className="n">{buyer.afile_pct ?? 0}%</b><p><b>A.file</b>{half ? 'under half, so no Life Match is sent' : 'enough for a Life Match'}</p>{portal.me.desk && <Link to={'/desk/buyers/' + buyer.id}>Profile in the Desk</Link>}</div>
            {buyer.blocker ? <div className="l2-blk"><Ic d={MIND} s={18} /><p><b>{buyer.blocker}</b>The blocker · {buyer.blocker_src}</p></div> : <div className="l2-blk none"><Ic d={MIND} s={18} /><p>No blocker found yet.</p></div>}</>}
          <div className="l2-sub"><span>Or another buyer</span></div>
          <div className="l2-fs">{others.slice(0, 7).map((b) => <button key={b.id} type="button" className="l2-f" onClick={() => put({ buyer: b.id, home: '' })}>{face(b) ? <img src={face(b)!} alt="" /> : <i>{init(b.name)}</i>}<b>{b.name.length > 10 ? b.name.split(' ')[0] : b.name}</b></button>)}<button type="button" className="l2-f add" onClick={() => put({ buyer: 'new', home: '' })}><i><Ic d={P.plus} s={18} /></i><b>New buyer</b></button></div>
          <span style={{ flex: 1 }} /><Srch v={find} on={setFind} cls="l2-s" />
        </div>
      </section>
      <section className="wb-p l2-c l2-mid" aria-label="What fits">
        <div className="l2-h"><h2>What fits{first ? ' ' + first : ''}</h2><span>{buyer ? 'best fit first' : 'our listings first'}</span><div className="chips tight">{([['all', 'All', homes.length], ['ours', 'Our listings', homes.filter((h) => h.ours).length], ['market', 'The market', homes.filter((h) => !h.ours).length]] as [string, string, number][]).map(([k, l, n]) => <button key={k} type="button" className="wchip" aria-pressed={from === k} onClick={() => setFrom(k)}>{l} <small>{n}</small></button>)}</div></div>
        {!fits ? <><div className="l2-hs lod"><i /><i /><i /><i /></div><p className="l2-rd"><span className="spn" /> Reading the engine…</p></> : !homes.length ? <div className="l2-em"><span className="eic"><Ic d={P.house} s={24} /></span><h2>Nothing meets the whole brief</h2><p>No home in the engine’s files is inside the budget, the beds and the area. Add one by hand, or change the brief in the Desk.</p><div className="acts"><button type="button" className="cta sm" onClick={() => setAdd(true)}>Add a building</button>{buyer && portal.me.desk && <Link className="btn" to={'/desk/buyers/' + buyer.id}>Change the brief</Link>}</div></div> : <>
          <div className="l2-hs">{shown.map((h) => { const is = picked.includes(h.key), dis = kind === 'offer' && !h.ours, big = is && size === 'big'; return (
            <label key={h.key} className={`l2-hm${is ? ' on ' + size : ''}${dis ? ' dis' : ''}${h.picture ? '' : ' nop'}`} title={h.name}><input type="checkbox" aria-label={'Pick ' + h.name} checked={is} disabled={dis} onChange={() => toggle(h)} />{h.picture ? <img src={h.picture.src} alt="" loading="lazy" /> : <span className="l2-np"><Ic d={P.house} s={26} />{is && <small>No picture yet</small>}</span>}<span className="l2-sh" /><span className="ck" aria-hidden="true">{is && <Ic d={P.tick} s={13} />}</span><span className={'seal-s r-' + (h.rating ?? 'none')}>{h.rating ?? '—'}</span>
              {h.match?.score != null && <span className="lm">{big && <Ring v={h.match.score} />}<b>{h.match.score}</b><small>Life Match</small></span>}
              <span className="tx">{h.ours && is && <em>Our listing</em>}<b className="nm">{h.short}</b><span className="s">{is ? [h.tower, h.unit, h.size_ft2 ? full(h.size_ft2) + ' ft²' : ''].filter(Boolean).slice(0, big ? 3 : 2).join(' · ') : h.tower ?? h.unit}</span><span className="pr"><b>{is ? aed(h.price) : M(h.price)}</b>{is && (h.ours ? ' asked' : ' typical sale')}</span>{is && h.fair ? <span className="s">fair price {M(h.fair)}</span> : null}</span>{dis && <span className="ofl">Needs a listing</span>}</label>); })}{!shown.length && <p className="l2-wish">None of these here.</p>}</div>
          {sel.length > 0 && <div className="l2-six">{!many && h0 ? <p>{buyer && h0.of ? <><b>{h0.short} meets {h0.met} of {h0.of} wishes.</b> {overs ? overs + '.' : ''}</> : <><b>{h0.short}</b>, {h0.area}. {h0.ours ? 'The owner asks' : 'Homes like it sell at'} {aed(h0.price)}{h0.fair ? `, the engine’s fair price is ${aed(h0.fair)}` : ''}.</>}</p> : <p><b>{sel.length} homes{buyer && sel.every((h) => h.of) ? ': ' + sel.map((h) => `${h.short} meets ${h.met} of ${h.of}`).join(', ') : ''}.</b>{buyer ? ' The marks follow their order; grey is not known.' : ''}</p>}
            {asks.length > 0 && <div role="list" style={{ gridTemplateColumns: `repeat(${asks.length}, 1fr)` }}>{asks.map(([w, ok], i) => <span key={w} role="listitem" className={many ? '' : ok === null ? 'u' : ok ? 'y' : 'n'}><i className="g">{sel.map((h) => { const v = h.asks?.[i]?.[1]; return <i key={h.key} className={v == null ? 'u' : v ? 'y' : 'n'} />; })}</i>{!many && ok !== null && <Ic d={ok ? P.tick : 'M6 6l12 12M18 6L6 18'} s={12} />}{w}</span>)}</div>}</div>}
          <PriceLine homes={homes} limit={buyer?.limit_aed ?? null} on={picked} />
          <div className="l2-ft"><p>Not here? <button type="button" className="lnk" onClick={() => setAdd(true)}>Add any building</button> from the {data.buildings.length} in Atlas.</p><span>{kind === 'offer' ? 'a price offer takes one listed home' : `${picked.length} picked · four at most`}</span></div></>}
      </section>
      <section className="wb-p l2-c l2-bar" aria-label="What goes in">
        <div className="l2-h"><h2>What goes in</h2><span>{on.length} of {rows.length}, ticked by Studio</span></div>
        {kind === 'offer' && h0 && <div className="rows pre"><div className="l2-tk"><span className="lk" style={{ flex: 'none' }}><Ic d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" s={14} /></span><b>Price</b><span>{aed(h0.price)}, the owner’s asking</span></div><div className="l2-tk"><span className="lk" style={{ flex: 'none' }}><Ic d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" s={14} /></span><b>It stands until</b><span>you set the date in the draft</span></div></div>}
        <div className="rows">{rows.filter(([id]) => id !== 'offer').map(([id, s, ok, m]) => { const is = ok && (forced(id) || !off.has(id)); return <label key={id} className={'l2-tk' + (ok ? (is ? '' : ' no') : ' off')}><input type="checkbox" checked={is} disabled={!ok || forced(id)} onChange={(e) => setOff((o) => { const n = new Set(o); if (e.target.checked) n.delete(id); else n.add(id); return n; })} /><b>{id === 'brief' ? 'The brief' : BLOCKS[id]}</b><span>{s}</span>{is && m && <i className="m" aria-hidden="true">{m}</i>}</label>; })}</div>
        {kind !== 'comparison' && <div className="l2-ang"><div className="l2-sub"><span>What matters most{first ? ' to ' + first : ''}</span></div><div className="chips tight">{ANGLES.map((a) => <button key={a} type="button" className="wchip" aria-pressed={angle === a} onClick={() => setAngle(a)}>{a}</button>)}</div></div>}
        {buyer?.blocker && kind !== 'offer' && <div className="l2-ang" style={{ marginTop: 0 }}><label className="l2-tk"><input type="checkbox" checked={blocker} onChange={(e) => setBlocker(e.target.checked)} /><b>Answer the blocker</b><span>{buyer.blocker}</span></label></div>}
        <div className="l2-foot"><div className="l2-both"><span className="a" aria-hidden="true"><i className="pc">{h0?.picture && <img src={h0.picture.src} alt="" />}</i>{[88, 64, 92, 76, 84].map((w) => <i key={w} className="ln" style={{ width: w + '%' }} />)}<i className="bt" /></span><span className="b" aria-hidden="true"><i className="pc">{h0?.picture && <img src={h0.picture.src} alt="" />}</i>{[88, 64, 92, 76, 84, 58, 90].map((w) => <i key={w} className="ln" style={{ width: w + '%' }} />)}</span><p><b>One piece, two ways.</b> A page for the phone, and the same as a PDF. {kind === 'offer' ? 'An agent’s price offer needs the CEO’s OK.' : 'The cover note and the agent card are always in.'}</p></div>
          <button type="button" className="cta full big" disabled={!!need || busy || !fits} onClick={() => void go()}>{busy ? 'Filling it…' : need || (kind === 'offer' ? 'Create the price offer' : `Create the ${kind}`)} {!need && !busy && <Ic d={P.arrow} s={18} />}</button></div>
      </section>
      {add && <PickHome title={kind === 'offer' ? 'Which of our listings?' : 'Which building?'} any={kind !== 'offer'} onClose={() => setAdd(false)} onPick={(k) => { setAdd(false); setFrom('all'); if (!homes.some((h) => h.key === k)) setAlso((x) => [k, ...x]); setPicked((p) => (p.includes(k) ? p : kind === 'offer' ? [k] : [...p, k].slice(-max))); }} />}
    </div>,
  );
}
