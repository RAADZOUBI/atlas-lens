import { useState } from 'react';
import { Link } from 'react-router-dom';
import { day } from '../lib/api';
import { usePortal } from '../lib/portal';
import { api } from '../lib/api';
import { refresh, say, useStudio, type PieceRow } from '../lib/store';
import { Frame, Wait } from '../shell/Frame';
import { Head } from './kit';
import { stateOf } from './Workbench';

const F: [string, string, (p: PieceRow) => boolean][] = [
  ['all', 'All', (p) => p.status !== 'put_away'],
  ['draft', 'Drafts', (p) => p.status === 'draft'],
  ['wait', 'Waiting', (p) => p.status === 'waiting_ok' || p.waiting > 0],
  ['sent', 'Sent', (p) => p.status === 'sent'],
  ['away', 'Put away', (p) => p.status === 'put_away'],
];
export function Library() {
  const { data, problem } = useStudio();
  const { portal } = usePortal();
  const [f, setF] = useState('all');
  const [q, setQ] = useState('');
  if (!data) return <Frame mood="studio" title="Library"><Wait>{problem ?? 'Opening the library…'}</Wait></Frame>;
  const fn = F.find(([k]) => k === f)?.[2] ?? (() => true);
  const rows = data.pieces.filter(fn).filter((p) => (p.title + (p.buyer ?? '')).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Frame mood="studio" title="Library">
      <div className="st3 sl">
        <Head trail={<><Link to="/studio">Workbench</Link> / <b>Library</b></>}>
          <Link className="btn sm" to="/studio/library/pictures">Pictures</Link>
          <Link className="btn sm" to="/studio/library/styles">PIX styles</Link>
          {portal.me.role === 'ceo' && <Link className="btn sm" to="/studio/library/wall">The sample wall</Link>}
          <Link className="cta sm" to="/studio/create">Make a new one</Link>
        </Head>
        <section className="wb-p sl-pad">
          <div className="chips">
            {F.map(([k, l, g]) => <button key={k} type="button" className="wchip" aria-pressed={f === k} onClick={() => setF(k)}>{l} <small>{data.pieces.filter(g).length}</small></button>)}
            <span style={{ flex: 1 }} />
            <input className="sl-in" type="search" placeholder="Search your pieces" aria-label="Search your pieces" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="sl-lib">
            {rows.map((p) => {
              const b = p.building_keys.map((k) => data.buildings.find((x) => x.key === k)).filter((x) => !!x);
              return (
                <article key={p.id}>
                  <Link to={(p.status === 'draft' ? '/studio/edit/' : '/studio/piece/') + p.id} aria-label={p.title}>
                    <span className="p" style={{ gridTemplateColumns: `repeat(${Math.max(1, b.length)},1fr)` }}>{b.map((x) => (x?.picture ? <img key={x.key} src={x.picture.src} alt="" loading="lazy" /> : <i key={x?.key}>{x?.short}</i>))}</span>
                    <b>{p.title}</b>
                    <small>{b.map((x) => x?.short).join(', ')}</small>
                  </Link>
                  <div><span className={p.waiting ? 'w' : p.opens ? 'good' : ''}>{stateOf(p)}</span><span>{day(p.updated_at)}</span></div>
                  {p.status !== 'put_away' && p.status !== 'waiting_ok' && <button type="button" className="lnk" onClick={() => void api(`/pieces/${p.id}/away`, { body: {} }).then(() => { refresh(); say('Put away. You find it under Put away.'); }, () => say('It was not saved.'))}>Put away</button>}
                </article>
              );
            })}
          </div>
          {!rows.length && <Wait title={data.pieces.length ? 'Nothing here' : 'Nothing made yet'}>{data.pieces.length ? 'Try another list.' : <>What you make in the Studio is kept here, with every version that was sent. <Link to="/studio/create" className="lnk">Make the first one</Link></>}</Wait>}
        </section>
      </div>
    </Frame>
  );
}
