import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { aed, full } from '../../../shared/calc';
import { api, day } from '../lib/api';
import type { BuildingFull } from '../pages/Desk';
import { Frame, Seal, Wait } from '../shell/Frame';
import { Head, Ic, P } from './kit';
import { stateOf, TOOLS } from './Workbench';

const month = (iso: string | null) => (iso ? new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'Asia/Dubai' }).format(new Date(iso.length === 10 ? iso + 'T12:00:00+04:00' : iso)) : '—');
const CW2 = 'ATL-B-thrr7kzmu';

export function Building() {
  const { key = '' } = useParams();
  const [q, setQ] = useSearchParams();
  const tab = q.get('tab') ?? 'make';
  const [d, setD] = useState<BuildingFull | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [pic, setPic] = useState(0);
  useEffect(() => {
    setD(null);
    setPic(0);
    setProblem(null);
    api<BuildingFull>('/buildings/' + key).then(setD, (e) => setProblem(e instanceof Error ? e.message : 'It did not load.'));
  }, [key]);
  if (!d) return <Frame mood="studio" title="Building"><Wait title={problem ? 'Not here' : undefined}>{problem ?? 'Opening the building…'}</Wait></Frame>;
  const b = d.building;
  const l = d.listings[0];
  const pics = b.pictures;
  const cw2 = b.key === CW2;
  const T = ({ id, n, c }: { id: string; n: string; c?: number }) => (
    <button type="button" className="wchip" aria-pressed={tab === id} onClick={() => setQ({ tab: id }, { replace: true })}>
      {n}
      {c != null && <small>{c}</small>}
    </button>
  );
  const link = (to: string) => (to.startsWith('/studio/create') ? to + (to.includes('?') ? '&' : '?') + 'home=' + b.key : to);
  return (
    <Frame mood="studio" title={b.name}>
      <div className="st3 sl">
        <Head trail={<><Link to="/studio">Workbench</Link> / <Link to={'/studio?area=' + encodeURIComponent(b.area)}>{b.area}</Link> / <b>{b.name}</b></>}>
          <Link className="cta sm" to={cw2 ? '/studio/pack' : '/studio/create?home=' + b.key}>
            {cw2 ? 'Make the whole pack' : 'Make a proposal'} <Ic d={P.arrow} />
          </Link>
        </Head>
        <div className="sl-bld">
          <div className="sl-left">
            <section className={'sl-photo' + (pics.length ? '' : ' none')}>
              {pics[pic] && <img src={pics[pic].src} alt={b.name + ': ' + pics[pic].name} />}
              <Seal r={b.rating} />
              <div className="tx">
                <span>{b.off_plan == null ? '' : b.off_plan ? 'Off-plan · ' : 'Ready · '}{b.area}</span>
                <h1 className="disp">{b.short}</h1>
                <p>{[b.tower, b.off_plan ? 'Hands over ' + month(b.handover) : '', l ? `${d.listings.length} of our listings is here` : ''].filter(Boolean).join(' · ')}</p>
              </div>
              {pics.length > 1 && (
                <div className="strip">
                  <em>{pics[pic]?.label}</em>
                  {pics.slice(0, 6).map((p, i) => (
                    <button type="button" key={p.src} aria-label={p.name} aria-pressed={i === pic} onClick={() => setPic(i)}>
                      <img src={p.src} alt="" />
                    </button>
                  ))}
                </div>
              )}
              {!pics.length && <p className="nopics">No pictures of this building yet.</p>}
            </section>
            <section className="wb-p sl-facts">
              {[
                ['Atlas Outlook', b.rating ? `${b.rating} · ${Math.round(b.outlook ?? 0)}` : '—', b.place ? `${b.place.fifth} of ${b.place.of} in its area` : 'Not rated: too few sales'],
                ['Homes like it', b.odds_3y == null ? '—' : Math.round(b.odds_3y) + '%', 'beat their area over three years'],
                ['Risk', b.risk ?? '—', b.risk_note ?? 'By the engine'],
                [b.off_plan ? 'Handover' : 'Status', b.off_plan == null ? '—' : b.off_plan ? month(b.handover) : 'Ready', 'DLD'],
                l ? ['Our listing', aed(l.asking_aed), `${l.unit_type}${l.size_ft2 ? ' · ' + full(l.size_ft2) + ' ft²' : ''}`] : ['A typical home', b.unit ? aed(b.unit.price_aed) : '—', b.unit?.type ?? ''],
              ].map(([k, v, s]) => (
                <div key={k}>
                  <small>{k}</small>
                  <b>{v}</b>
                  <span>{s}</span>
                </div>
              ))}
            </section>
          </div>
          <section className="wb-p sl-right">
            <div className="chips">
              <T id="make" n="Make" />
              <T id="facts" n="Facts" />
              <T id="buyers" n="Buyers" c={d.fits.length} />
              <T id="history" n="History" c={d.made.length} />
            </div>
            {tab === 'make' && (
              <>
                {l && (
                  <>
                    <h2 className="sl-e">Its unit</h2>
                    {d.listings.map((x) => (
                      <Link className="sl-row" key={x.id} to={'/studio/create?kind=proposal&home=' + b.key}>
                        <span><b>{x.unit_type}{x.size_ft2 ? ` · ${full(x.size_ft2)} ft²` : ''} · {aed(x.asking_aed)}</b><small>Our listing{x.agent_name ? ', with ' + x.agent_name : ''}</small></span>
                        <Ic d={P.next} />
                      </Link>
                    ))}
                  </>
                )}
                <h2 className="sl-e">Every tool</h2>
                <div className="sl-tools">
                  {TOOLS.flatMap((g) => g.t)
                    .filter(([n]) => (cw2 ? true : ['Proposal', 'Comparison', 'Calculators', ...(l ? ['Price offer'] : [])].includes(n)))
                    .map(([n, to, ic, demo]) => (
                      <Link key={n} className="wb-t" to={n === 'Calculators' ? '/studio/calculators?home=' + b.key : link(to)}>
                        <span className="i"><Ic d={ic} /></span>
                        {n}
                        {demo && <span className="demo">{demo}</span>}
                      </Link>
                    ))}
                </div>
                {!cw2 && <p className="sl-n">Posts, reel, brochure and the rest of the pack are drawn for Creek Waters 2 so far{l ? '' : '. A price offer is for one of our own listings'}.</p>}
                {d.towers.length > 0 && (
                  <>
                    <h2 className="sl-e">Beside it</h2>
                    {d.towers.slice(0, 4).map((t) => (
                      <Link className="sl-row" key={t.key} to={'/studio/building/' + t.key}><span><b>{t.name}</b><small>{t.area}</small></span><Seal r={t.rating} /></Link>
                    ))}
                  </>
                )}
              </>
            )}
            {tab === 'facts' && (
              <>
                <h2 className="sl-e">Homes in it</h2>
                <table className="sl-tab">
                  <thead><tr><th>Type</th><th>Typical</th><th>Size</th><th>Fair / ft²</th><th>Sales</th></tr></thead>
                  <tbody>{b.units.map((u) => <tr key={u.type}><td>{u.type}</td><td>{aed(u.price_aed)}</td><td>{u.size_ft2 ? full(u.size_ft2) : '—'}</td><td>{u.fair_ft2 ? full(u.fair_ft2) : '—'}</td><td>{u.sales_12m ?? '—'}</td></tr>)}</tbody>
                </table>
                <h2 className="sl-e">Around it</h2>
                <ul className="sl-list">
                  {[['Shops, cafés and services, 10 minutes on foot', b.life.places], ['Schools and clinics within 2 km', b.life.schools], ['Chain brands within 1.5 km', b.life.brands], ['The beach', b.life.beach_km == null ? null : b.life.beach_km + ' km'], ['Net yield', b.net_yield == null ? null : (b.net_yield * 100).toFixed(2) + '%'], ['The fair price is usually within', b.usual_error == null ? null : (b.usual_error * 100).toFixed(1) + '%']].map(([k, v]) => <li key={k as string}><span>{k}</span><b>{v ?? '—'}</b></li>)}
                </ul>
                <p className="sl-n">Atlas Engine, data to {day(d.data_as_of)}. A dash means it is not published.</p>
              </>
            )}
            {tab === 'buyers' && (
              <>
                <h2 className="sl-e">Who it fits</h2>
                {d.fits.map((f) => (
                  <Link className="sl-row" key={f.id} to={`/studio/create?buyer=${f.id}&home=${b.key}`}>
                    <span><b>{f.name}</b><small className="y">✓ {f.yes}</small>{f.no && <small className="x">✕ {f.no}</small>}</span>
                    <strong>{f.score}</strong>
                  </Link>
                ))}
                {!d.fits.length && <p className="sl-n">None of your buyers has it among their matches.</p>}
                {d.fits.length > 0 && <p className="sl-n">Life Match is sample data until the engine publishes it.</p>}
              </>
            )}
            {tab === 'history' && (
              <>
                <h2 className="sl-e">What was made</h2>
                {d.made.map((p) => <Link className="sl-row" key={p.id} to={'/studio/piece/' + p.id}><span><b>{p.title}</b><small>{stateOf(p)} · {day(p.updated_at)}</small></span><Ic d={P.next} /></Link>)}
                {!d.made.length && <p className="sl-n">Nothing yet. What you make for this building is kept here.</p>}
                {d.deals.length > 0 && <h2 className="sl-e">Deals here</h2>}
                {d.deals.map((x) => <div className="sl-row" key={x.id}><span><b>{x.who}</b><small>{x.next_step ?? x.stage} · {aed(x.price_aed)}</small></span></div>)}
              </>
            )}
          </section>
        </div>
      </div>
    </Frame>
  );
}
