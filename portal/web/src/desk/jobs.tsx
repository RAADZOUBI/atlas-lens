import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { say } from '../lib/store';
import { agents, cnt, first, full, gap, home, JOB_WORD, jobsOf, meets, money, names, newBuyers, newHomes, openDeals, person, picks, reload, save, when, type Buyer, type Desk, type Shelfed } from './data';
import { openForm } from './forms';
import { Card, Face, I, Pic, Rt } from './ui';

// New since yesterday: the buyers who came in, the homes we listed, and which fits which. And the job that comes out of it:
// the CEO gives one home and its buyers to an agent, who opens it in the Studio.

const free = (d: Desk, b: Buyer) => person(d, b.agent_id)?.role === 'ceo';

export function GiveJob({ d, at, listing, tick, agent, after }: { d: Desk; at: string; listing?: string | null; tick?: string[]; agent?: string | null; after?: () => void }) {
  const h = home(d, at), l = d.listings.find((x) => x.id === listing) ?? d.listings.find((x) => x.building_key === at);
  const load = (id: string) => openDeals(d).filter((x) => x.agent_id === id).length;
  const [to, setTo] = useState(agent ?? l?.agent_id ?? [...agents(d)].sort((a, b) => load(a.id) - load(b.id))[0]?.id ?? '');
  const can = (b: Buyer) => free(d, b) || b.agent_id === to;
  const list = d.buyers.filter((b) => !b.is_client && (tick?.includes(b.id) || meets(d, b.id, at) || picks(d, b).some((f) => f.key === at && full(f)))).sort((a, b) => Number(free(d, b)) - Number(free(d, a)));
  const [on, setOn] = useState<string[]>(tick ?? list.filter((b) => free(d, b)).map((b) => b.id));
  const go = list.filter((b) => on.includes(b.id) && can(b)), who = person(d, to), move = go.filter((b) => free(d, b));
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="in row"><Pic at={h?.picture?.src} area={h?.area} s={78} h={58} /><span className="sp"><b style={{ fontSize: 15 }}>{h?.name}</b><br /><span className="mut sm">{l ? `${l.unit_type} · asks ${money(l.asking_aed)}` : h?.area}</span></span><Rt r={h?.rating} /></div>
      <div><b>Who takes it?</b><div className="jb-who">{agents(d).map((a) => <button key={a.id} type="button" aria-pressed={to === a.id} onClick={() => setTo(a.id)}><Face name={a.name} photo={a.photo} s={34} /><span><b>{a.name}</b><small>{cnt(load(a.id), 'open deal')}</small></span></button>)}</div></div>
      <div><b>For which buyers?</b><div className="ls">{list.map((b) => { const ok = can(b), is = ok && on.includes(b.id); return <div key={b.id} style={{ opacity: ok ? 1 : 0.55 }}><button type="button" className={'tick' + (is ? ' on' : '')} disabled={!ok} aria-pressed={is} aria-label={(is ? 'Leave out ' : 'Take in ') + b.name} onClick={() => setOn(is ? on.filter((x) => x !== b.id) : [...on, b.id])}><I d="tick" s={12} /></button><Face name={b.name} photo={b.photo} s={30} /><span className="t"><b>{b.name}</b><small>{ok ? (free(d, b) ? 'new, with nobody yet' : `with ${first(who?.name)}`) : `with ${person(d, b.agent_id)?.name}: that agent shows it`}</small></span></div>; })}{!list.length && <p className="mut">No buyer’s brief fits this home.</p>}</div></div>
      {move.length > 0 && who && <p className="mut sm">{names(move.map((b) => first(b.name)))} {move.length === 1 ? 'goes' : 'go'} to {first(who.name)} with the job. From then on {move.length === 1 ? 'the file is' : 'their files are'} seen by {first(who.name)} and you only.</p>}
      <button type="button" className="btn pri" disabled={!go.length || !to} onClick={() => void save(() => api('/jobs', { body: { building_key: at, listing_id: l?.id, agent: to, buyers: go.map((b) => b.id), due: d.today } }), `${first(who?.name)} has it: ${h?.name} for ${names(go.map((b) => first(b.name)))}.`).then((ok) => { if (ok) { openForm(null); after?.(); } })}><I d="send" s={14} /> Give it to {first(who?.name) || 'the agent'}</button>
    </div>
  );
}
export const giveJob = (d: Desk, at: string, o: { listing?: string | null; tick?: string[]; agent?: string | null; after?: () => void } = {}) => openForm({ title: 'Give it to an agent', wide: 520, show: <GiveJob d={d} at={at} {...o} /> });

// How far a given job is, buyer by buyer.
export function JobLine({ d, at }: { d: Desk; at: string }) {
  const l = jobsOf(d, at);
  if (!l.length) return null;
  return <>{l.map((t) => { const a = person(d, t.owner_id), st = t.job?.state ?? {}, n = t.job?.buyers.length ?? 0, out = Object.values(st).filter((s) => s !== 'none' && s !== 'draft').length; return (
    <div key={t.id} className="in col" style={{ gap: 8 }}>
      <div className="row"><Face name={a?.name} photo={a?.photo} s={28} /><span className="sp"><b>With {a?.name}</b><br /><span className="mut sm">{out === n ? `sent to ${n === 1 ? 'the buyer' : `all ${n}`}` : `${out} of ${n} sent`}</span></span><span className={'chip ' + (out === n ? 'g' : 'v')}>{out === n ? 'Done' : 'Given'}</span></div>
      <div className="jb-st">{t.job?.buyers.map((id) => { const b = d.buyers.find((x) => x.id === id), s = st[id] ?? 'none'; return <span key={id} className={'s-' + s}><i />{first(b?.name)}<small>{JOB_WORD[s]}</small></span>; })}</div>
    </div>); })}</>;
}

function NewHome({ d, l, fits }: { d: Desk; l: Shelfed; fits: Buyer[] }) {
  const given = jobsOf(d, l.building_key).length > 0;
  return (
    <div className="nw-h">
      <Link className="im" to={'/desk/listings?open=' + l.id}><Pic at={l.b?.picture?.src} area={l.area} h={132} /><span className="tl"><Rt r={l.rating} /></span><span className="bl"><span className="chip on-im">{money(l.asking_aed)}</span></span></Link>
      <span><small className="dim">Listed {when(l.listed_on ?? d.today, d.today)}</small><br /><b style={{ fontSize: 15.5 }}>{l.name}</b><br /><span className="mut sm">{l.unit_type}{l.fair ? ` · fair price ${money(l.fair)}` : ''}</span></span>
      {given ? <JobLine d={d} at={l.building_key} /> : <><p className={fits.length ? '' : 'mut'}>{fits.length ? <><b>Fits {cnt(fits.length, 'new buyer')}:</b> {names(fits.map((b) => first(b.name)))}.</> : 'None of the new buyers asks for this.'}</p>{fits.length > 0 && <button type="button" className="btn pri" onClick={() => giveJob(d, l.building_key, { listing: l.id })}>Give it to an agent</button>}</>}
    </div>
  );
}

export function NewSince({ d }: { d: Desk }) {
  const [busy, setBusy] = useState(false), [open, setOpen] = useState(false);
  const came = d.buyers.filter((b) => !b.is_client && b.enquired_on && gap(d.today, b.enquired_on) >= 0 && gap(d.today, b.enquired_on) <= 1), nb = newBuyers(d), hs = newHomes(d);
  if (!came.length && !hs.length) return null;
  const again = async () => { setBusy(true); const t = Date.now(); const x = await reload(); await new Promise((r) => setTimeout(r, Math.max(0, 500 - (Date.now() - t)))); setBusy(false); if (x) say(`Checked again: ${cnt(newBuyers(x).length, 'new buyer')} against ${x.counts.buildings} buildings and your ${cnt(x.listings.length, 'listing')}.`); };
  const l = [...nb, ...came.filter((b) => !nb.includes(b))], shown = open ? l : l.slice(0, 5);
  const best = hs.map((x) => ({ l: x, fits: nb.filter((b) => meets(d, b.id, x.building_key)) })).sort((a, b) => b.fits.length - a.fits.length)[0];
  return (
    <Card cls="hot nw" t="New since yesterday" note={[cnt(came.length, 'buyer'), cnt(hs.length, 'home')].join(', ')} right={<button type="button" className="btn s" disabled={busy} onClick={() => void again()}>{busy ? 'Checking…' : 'Refresh the matches'}</button>} demo={d.demo}>
      <div className={'nw-g' + (busy ? ' busy' : '')}>
        {best && <NewHome d={d} l={best.l} fits={best.fits} />}
        <div className="ls nw-l">
          {shown.map((b) => { const f = picks(d, b)[0], ag = person(d, b.agent_id); return (
            <Link key={b.id} to={'/desk/buyers/' + b.id}>
              <Face name={b.name} photo={b.photo} s={40} />
              <span className="t"><b>{b.name}</b><small>{[b.source, b.brief.beds, b.brief.max_aed ? 'up to ' + money(b.brief.max_aed) : null, b.brief.areas?.join(' or ')].filter(Boolean).join(' · ')}</small></span>
              {f ? <span className="nw-m"><Pic at={f.picture?.src} area={f.area} s={38} /><span><small>Best match{f.ours ? ', ours' : ''}</small><b className="cut">{f.name}</b><small className={full(f) ? 'up' : ''}>{f.met} of {f.of} asks met{best && f.key !== best.l.building_key && best.fits.includes(b) ? ', and the new home fits' : ''}</small></span></span> : <span className="nw-m mut">No home fits yet</span>}
              <span className="sm mut nw-a">{free(d, b) ? 'with nobody yet' : `with ${first(ag?.name)}`}</span>
              <I d="right" />
            </Link>); })}
          {l.length > 5 && <button type="button" className="lk" onClick={() => setOpen(!open)}>{open ? 'Show less' : `All ${l.length}`}</button>}
          {!l.length && <p className="mut">No new buyer since yesterday.</p>}
        </div>
      </div>
    </Card>
  );
}
