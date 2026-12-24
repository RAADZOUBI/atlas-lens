import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { aed, costs, full } from '../../../shared/calc';
import { BLOCKS, type BlockId } from '../../../shared/piece';
import { api } from '../lib/api';
import { refresh, say, useStudio, type Buyer, type FitHome } from '../lib/store';
import { BuildingPick, Dialogs, Dlg, type Ask } from '../shell/Dialogs';
import { Frame, Seal, Wait } from '../shell/Frame';
import { Head, Ic, P, Steps } from './kit';

type Kind = 'proposal' | 'comparison' | 'offer';
const KINDS: [Kind, string][] = [['proposal', 'Proposal'], ['comparison', 'Comparison'], ['offer', 'Price offer']];
const ANGLES = ['Lifestyle', 'Investment', 'Prestige', 'Safety', 'Exit'];
const init = (n: string) => n.split(' ').map((x) => x[0]).join('').slice(0, 2).toUpperCase();

export function Create() {
  const [q, setQ] = useSearchParams();
  const { data, problem } = useStudio();
  const nav = useNavigate();
  const kind = (KINDS.find(([k]) => k === q.get('kind'))?.[0] ?? 'proposal') as Kind;
  const who = q.get('buyer') ?? '';
  const [fits, setFits] = useState<FitHome[] | null>(null);
  const [extra, setExtra] = useState<FitHome[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [filter, setFilter] = useState('all');
  const [find, setFind] = useState('');
  const [from, setFrom] = useState('all');
  const [off, setOff] = useState<Set<BlockId>>(new Set(['market']));
  const [angle, setAngle] = useState('');
  const [blocker, setBlocker] = useState(true);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<Ask>(null);
  const [add, setAdd] = useState(false);
  const buyer = data?.buyers.find((b) => b.id === who) ?? null;
  const put = (o: Record<string, string>) => {
    const n = new URLSearchParams(q);
    Object.entries(o).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    setQ(n, { replace: true });
  };
  const max = kind === 'offer' ? 1 : 4;
  // Homes named in the address, by key or by name.
  const asked = useMemo(() => {
    if (!data) return [];
    return q.getAll('home').map((h) => data.buildings.find((b) => b.key === h || b.name === h)?.key).filter((k): k is string => !!k);
  }, [data, q]);

  useEffect(() => {
    setFits(null);
    setExtra([]);
    if (!who || !data) return;
    let on = true;
    api<{ homes: FitHome[] }>('/studio/fits/' + who).then(
      async (r) => {
        const more: FitHome[] = [];
        for (const k of asked) if (!r.homes.some((h) => h.key === k)) more.push(await one(k));
        if (!on) return;
        setFits(r.homes);
        setExtra(more);
        const all = Number(q.get('all')) || 0;
        const first = asked.length ? asked : all ? r.homes.slice(0, all === 1 ? 3 : all).map((h) => h.key) : [];
        setPicked(first.slice(0, max));
      },
      (e) => on && say(e instanceof Error ? e.message : 'It did not load.'),
    );
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [who, !!data, asked.join()]);
  useEffect(() => {
    if (kind === 'offer') setPicked((p) => p.filter((k) => [...(fits ?? []), ...extra].find((h) => h.key === k)?.ours).slice(0, 1));
  }, [kind, fits, extra]);
  useEffect(() => setAngle(buyer?.angle ?? 'Lifestyle'), [buyer?.id, buyer?.angle]);

  async function one(k: string): Promise<FitHome> {
    const d = await api<{ building: FitHome & { units: { type: string; price_aed: number | null; size_ft2: number | null }[]; unit: { type: string; price_aed: number } | null }; listings: { unit_type: string; size_ft2: number | null; asking_aed: number }[] }>('/buildings/' + k);
    const l = d.listings[0];
    const u = d.building.units[0];
    return { ...d.building, unit: l?.unit_type ?? d.building.unit?.type ?? u?.type ?? '—', size_ft2: l?.size_ft2 ?? u?.size_ft2 ?? null, price: l?.asking_aed ?? u?.price_aed ?? null, ours: !!l, fair: null, match: null, yes: null, no: null, plan: null } as unknown as FitHome;
  }
  if (!data) return <Frame mood="studio" title="Create"><Wait title={problem ? 'It did not open' : undefined}>{problem ?? 'Opening your buyers…'}</Wait></Frame>;

  const tabs = (
    <span className="sl-seg" role="group" aria-label="What to make">
      {KINDS.map(([k, l]) => (
        <button key={k} type="button" aria-pressed={kind === k} onClick={() => put({ kind: k })}>{l}</button>
      ))}
    </span>
  );
  const head = (
    <Head trail={<><Link to="/studio">Workbench</Link> / <b>Create</b></>} tabs={tabs}>
      <Steps at={1} />
    </Head>
  );
  const dialogs = <Dialogs ask={ask} close={() => setAsk(null)} />;

  if (!who || (!buyer && who !== 'none')) {
    const c: [string, string, (b: Buyer) => boolean][] = [
      ['all', 'All', () => true],
      ['looking', 'Looking', (b) => !b.is_client],
      ['clients', 'Clients', (b) => b.is_client],
      ['half', 'A.file under half', (b) => (b.afile_pct ?? 0) < 50],
      ['blocked', 'Blocked', (b) => b.blockers > 0],
    ];
    const f = c.find(([k]) => k === filter)?.[2] ?? (() => true);
    const rows = data.buyers.filter(f).filter((b) => b.name.toLowerCase().includes(find.trim().toLowerCase()));
    return (
      <Frame mood="studio" title="Create">
        <div className="st3 sl">
          {head}
          <section className="wb-p sl-pad">
            <div className="sl-eh"><h2 className="sl-e">1 · The buyer</h2><span>{data.buyers.length} in the Desk · Life Match is <span className="demo">DEMO</span></span></div>
            <div className="chips">
              {c.map(([k, l, fn]) => <button key={k} type="button" className="wchip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l} <small>{data.buyers.filter(fn).length}</small></button>)}
              <span style={{ flex: 1 }} />
              <input className="sl-in" type="search" placeholder="Search buyers" aria-label="Search buyers" value={find} onChange={(e) => setFind(e.target.value)} />
            </div>
            <div className="sl-buyers">
              {rows.map((b) => (
                <button type="button" key={b.id} className="sl-buyer" onClick={() => put({ buyer: b.id })}>
                  <span className="h"><i>{b.photo ? <img src={'/' + b.photo} alt="" /> : init(b.name)}</i><span><b className="disp">{b.name}</b><small>{b.kind}</small></span>{b.blockers > 0 && <em>{b.blockers} blocker{b.blockers > 1 ? 's' : ''}</em>}</span>
                  <span><b>{b.stage}</b><small>{b.where}</small></span>
                  <span className="m"><b className="disp">{b.afile_pct ?? 0}%</b><span><u><i style={{ width: (b.afile_pct ?? 0) + '%' }} /></u><small>A.file</small></span></span>
                  <span className="best">{b.matches[0] ? <><span><small>Best Life Match</small><b>{b.matches[0].name}</b></span><strong>{b.matches[0].score}</strong></> : <span><small>{b.is_client ? 'Bought with us' : 'No match yet'}</small><b>{b.is_client ? 'Client 360 tracks the home' : 'The engine’s homes show next'}</b></span>}</span>
                </button>
              ))}
              <button type="button" className="sl-buyer new" onClick={() => setAsk({ id: 'buyer' })}><i><Ic d={P.plus} s={18} /></i><b className="disp">New buyer</b><small>Five short questions, saved to the Desk.</small></button>
              <button type="button" className="sl-buyer new" onClick={() => put({ buyer: 'none' })}><i><Ic d={P.house} s={18} /></i><b className="disp">No buyer</b><small>A general piece, for anyone.</small></button>
            </div>
          </section>
        </div>
        {dialogs}
      </Frame>
    );
  }

  const homes = [...extra, ...(fits ?? [])];
  const shown = homes.filter((h) => (from === 'ours' ? h.ours : from === 'market' ? !h.ours : true)).filter((h) => kind !== 'offer' || h.ours);
  const sel = picked.map((k) => homes.find((h) => h.key === k)).filter((h): h is FitHome => !!h);
  const h0 = sel[0];
  const blocks: [BlockId, string, boolean][] =
    kind === 'comparison'
      ? [['compare', sel.length > 1 ? `${sel.length} homes` : 'needs two homes or more', sel.length > 1], ['brief', 'what was asked for', !!buyer], ['fees', 'at the asking price', true], ['market', 'Dubai flat sales, November', true]]
      : [
          ...(kind === 'offer' ? ([['offer', 'the owner’s price and the steps', true]] as [BlockId, string, boolean][]) : []),
          ['brief', 'what was asked for, from the Desk', !!buyer],
          ...(kind === 'proposal' ? ([['match', h0?.match?.score != null ? `${h0.match.score} · DEMO` : 'no Life Match yet', !!buyer && sel.some((h) => h.match?.score != null) && (buyer.afile_pct ?? 0) >= 50]] as [BlockId, string, boolean][]) : []),
          ['score', h0?.rating ? h0.rating + ', Atlas Outlook' : 'not rated yet', true],
          ['fair', h0?.fair ? `${aed(h0.fair)} against ${aed(h0.price)}` : 'by the engine', true],
          ['fees', h0?.price ? `cash needed: ${aed(costs(h0.price, 20, 25, { offPlan: !!h0.off_plan }).start)}` : 'at the asking price', true],
          ['risk', 'from the engine', true],
          ['map', 'what is around it', true],
          ['photos', 'the building’s pictures', true],
          ['plan', sel.some((h) => h.plan) ? 'the developer’s plan' : 'only for our off-plan homes', sel.some((h) => h.plan && h.off_plan)],
          ...(kind === 'proposal' ? ([['compare', sel.length > 1 ? `${sel.length} homes` : 'needs two homes or more', sel.length > 1], ['market', 'Dubai flat sales, November', true]] as [BlockId, string, boolean][]) : []),
        ];
  const on = blocks.filter(([id, , ok]) => ok && !off.has(id));
  const need = !sel.length ? (kind === 'offer' ? 'Pick one of our listings' : 'Pick a home') : kind === 'comparison' && sel.length < 2 ? 'Pick one more home' : '';
  const go = async () => {
    setBusy(true);
    try {
      const r = await api<{ id: string }>('/pieces', { body: { kind, buyer: who === 'none' ? null : who, homes: picked, angle, blocker, blocks: on.map(([id]) => id) } });
      refresh();
      nav('/studio/edit/' + r.id);
    } catch (e) {
      say(e instanceof Error ? e.message : 'It was not made.');
      setBusy(false);
    }
  };
  const toggle = (k: string) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : kind === 'offer' ? [k] : p.length >= max ? (say('Four homes at most.'), p) : [...p, k]));
  const first = buyer?.name.split(' ')[0];
  return (
    <Frame mood="studio" title="Create">
      <div className="st3 sl">
        {head}
        <div className="sl-fits">
          <section className="wb-p sl-pad sl-b1">
            <div className="sl-eh"><h2 className="sl-e">1 · The buyer</h2></div>
            <div className="sl-bcard">
              {buyer ? (
                <>
                  <span className="h"><i>{buyer.photo ? <img src={'/' + buyer.photo} alt="" /> : init(buyer.name)}</i><span><b className="disp">{buyer.name}</b><small>{buyer.kind} · with {buyer.agent}</small></span></span>
                  <span className="tags">{buyer.chips.map((x) => <span key={x}>{x}</span>)}</span>
                  <span className="m"><b className="disp">{buyer.afile_pct ?? 0}%</b><span><u><i style={{ width: (buyer.afile_pct ?? 0) + '%' }} /></u><small>A.file{(buyer.afile_pct ?? 0) < 50 ? ' · under half, so no Life Match is sent' : ''}</small></span></span>
                  {buyer.blocker && <span className="blk"><b>{buyer.blocker}</b><small>{buyer.blocker_src}</small></span>}
                </>
              ) : (
                <span className="h"><i><Ic d={P.house} s={18} /></i><span><b className="disp">Anyone</b><small>A general piece, without a name</small></span></span>
              )}
            </div>
            <h3 className="sl-e2">Or another buyer</h3>
            <div className="sl-others">
              {data.buyers.filter((b) => b.id !== who).map((b) => <button type="button" key={b.id} onClick={() => put({ buyer: b.id })}><i>{init(b.name)}</i><span><b>{b.name}</b><small>{b.stage}</small></span></button>)}
            </div>
            <button type="button" className="btn sm" onClick={() => setAsk({ id: 'buyer' })}><Ic d={P.plus} /> New buyer</button>
          </section>
          <section className="wb-p sl-pad">
            <div className="sl-eh"><h2 className="sl-e">2 · What fits {first ?? ''}</h2><span>{picked.length} picked · {kind === 'offer' ? 'one of our listings' : 'four at most'}</span></div>
            <div className="chips">
              {[['all', 'All', homes.length], ['ours', 'Our listings', homes.filter((h) => h.ours).length], ['market', 'The market', homes.filter((h) => !h.ours).length]].map(([k, l, n]) => (
                <button key={k} type="button" className="wchip" aria-pressed={(kind === 'offer' ? 'ours' : from) === k} disabled={kind === 'offer' && k !== 'ours'} onClick={() => setFrom(k as string)}>{l} <small>{n}</small></button>
              ))}
            </div>
            {!fits && <Wait>Reading the engine…</Wait>}
            <div className="sl-homes">
              {shown.map((h) => {
                const is = picked.includes(h.key);
                return (
                  <button type="button" key={h.key} className={'sl-home' + (is ? ' on' : '')} aria-pressed={is} onClick={() => toggle(h.key)}>
                    <span className="p">
                      {h.picture && <img src={h.picture.src} alt="" loading="lazy" />}
                      <i className="c">{is && <Ic d={P.tick} s={13} />}</i>
                      <Seal r={h.rating} />
                      <em>{h.ours ? 'Our listing' : 'On the market'}</em>
                    </span>
                    <span className="t"><b>{h.name}</b>{h.match?.score != null && <strong>{h.match.score}<small>Life Match</small></strong>}</span>
                    <small>{h.ours ? 'Our' : 'Typical'} {h.unit}{h.size_ft2 ? ` · ${full(h.size_ft2)} ft²` : ''}{h.off_plan == null ? '' : h.off_plan ? ' · off-plan' : ' · ready'}</small>
                    <span className="pr"><b>{aed(h.price)}</b> {h.ours ? 'owner asks' : 'typical sale'}{h.fair ? ` · fair ${aed(h.fair).replace('AED ', '')}` : ''}</span>
                    {h.yes && <small className="y">✓ {h.yes}</small>}
                    {h.no && <small className="x">✕ {h.no}</small>}
                  </button>
                );
              })}
            </div>
            {fits && !shown.length && <Wait title={kind === 'offer' ? 'No listing of ours here' : 'Nothing meets the whole brief'}>{kind === 'offer' ? 'A price offer needs one of our own listings. Add one below.' : 'Add a building by hand.'}</Wait>}
            <p className="sl-n">Not here? <button type="button" className="lnk" onClick={() => setAdd(true)}>Add any building</button> from the {data.buildings.length} in Atlas.</p>
          </section>
          <section className="wb-p sl-pad sl-b3">
            <div className="sl-eh"><h2 className="sl-e">3 · What goes in</h2><span>{on.length} of {blocks.length}</span></div>
            <div className="sl-ticks">
              {blocks.map(([id, s, ok]) => (
                <label key={id} className={ok ? '' : 'no'}>
                  <input type="checkbox" checked={ok && !off.has(id)} disabled={!ok || id === 'offer' || (kind === 'comparison' && id === 'compare')} onChange={(e) => setOff((o) => { const n = new Set(o); if (e.target.checked) n.delete(id); else n.add(id); return n; })} />
                  <b>{id === 'brief' ? 'The brief' : BLOCKS[id]}</b>
                  <span>{s}</span>
                </label>
              ))}
            </div>
            {kind === 'proposal' && (
              <>
                <h3 className="sl-e2">The angle</h3>
                <div className="chips">{ANGLES.map((a) => <button key={a} type="button" className="wchip" aria-pressed={angle === a} onClick={() => setAngle(a)}>{a}</button>)}</div>
              </>
            )}
            {buyer?.blocker && kind !== 'offer' && <label className="sl-one"><input type="checkbox" checked={blocker} onChange={(e) => setBlocker(e.target.checked)} /><b>Answer the blocker</b><span>{buyer.blocker}</span></label>}
            <p className="sl-n">Always in: the cover note and the agent card. Kept out: numbers the engine has not tested.</p>
            <button type="button" className="cta full" disabled={!!need || busy} onClick={() => void go()}>{busy ? 'Filling it…' : need || (kind === 'offer' ? 'Create the price offer' : `Create the ${kind}`)} {!need && !busy && <Ic d={P.arrow} s={18} />}</button>
          </section>
        </div>
      </div>
      {add && (
        <Dlg title={kind === 'offer' ? 'One of our listings' : 'Add a building'} onClose={() => setAdd(false)}>
          <BuildingPick value={null} ours={kind === 'offer'} onPick={(b) => {
            if (!b) return;
            setAdd(false);
            if (homes.some((h) => h.key === b.key)) return toggle(b.key);
            void one(b.key).then((h) => { setExtra((x) => [h, ...x]); toggle(b.key); }, () => say('It did not load.'));
          }} />
          <div style={{ minHeight: 140 }} />
        </Dlg>
      )}
      {dialogs}
    </Frame>
  );
}
