import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { aed, full } from '../../../shared/calc';
import { api, day } from '../lib/api';
import { usePortal } from '../lib/portal';
import { getDeals, refresh, say, useStudio, type Buyer, type Deal, type PieceRow, type Shelf } from '../lib/store';
import { Board, type Act } from '../shell/Board';
import { Dialogs, type Ask } from '../shell/Dialogs';
import { DeskSide, Frame, Seal, Wait } from '../shell/Frame';
import { file } from '../shell/wire';

// The Desk: the approved pages, with their data, inside the shared frame. A buyer, a deal or a building
// the boards were not drawn for gets the same page from the database and the engine's files.

type P = { board: string; phone?: string; title: string; above?: ReactNode; below?: ReactNode };
let openDialog: (d: string, arg?: unknown) => void = () => {};

function Page({ board, phone, title, above, below }: P) {
  return (
    <DeskFrame title={title}>
      {above}
      <Board area="desk" name={board} phone={phone} onDialog={(d, arg) => openDialog(d, arg)} />
      {below}
    </DeskFrame>
  );
}
function DeskFrame({ title, flush, rail, children }: { title: string; flush?: boolean; rail?: boolean; children: ReactNode }) {
  const [ask, setAsk] = useState<Ask>(null);
  useEffect(() => {
    openDialog = (id, arg) => setAsk({ id, arg });
  });
  return (
    <Frame mood="desk" side={<DeskSide />} tabs title={title} flush={flush} panel={flush} rail={rail}>
      {flush ? children : <div className="pgwrap">{children}</div>}
      <Dialogs ask={ask} close={() => setAsk(null)} />
    </Frame>
  );
}

const STAGE: Record<string, string> = { enquiry: 'Enquiry', viewing: 'Viewing', offer: 'Offer', reservation: 'Reservation', spa: 'SPA signed', closed: 'Closed' };
const who = (d: Deal) => d.buyer_name ?? d.client_name ?? '—';
const M = (n: unknown) => aed(n == null ? null : Number(n));

function useDeals(): Deal[] | null {
  const [d, set] = useState<Deal[] | null>(null);
  useEffect(() => {
    getDeals().then(set, () => set([]));
  }, []);
  return d;
}
function useGet<T>(url: string | null): { data: T | null; problem: string | null; again: () => void } {
  const [data, setData] = useState<T | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let on = true;
    if (!url) return;
    setProblem(null);
    api<T>(url).then(
      (d) => on && setData(d),
      (e) => on && setProblem(e instanceof Error ? e.message : 'It did not load.'),
    );
    return () => {
      on = false;
    };
  }, [url, n]);
  return { data, problem, again: () => setN((x) => x + 1) };
}
export const Pic = ({ b, size = 46 }: { b: Shelf | null | undefined; size?: number }) => (
  <span className="dk-pic" style={{ width: size, height: size }}>
    {b?.picture ? <img src={b.picture.src} alt="" loading="lazy" /> : (b?.short ?? '·').slice(0, 2)}
  </span>
);
const Card = ({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) => (
  <section className="dk-card">
    <div className="dk-h">
      <h2>{title}</h2>
      {right}
    </div>
    {children}
  </section>
);
const Cell = ({ l, v, s }: { l: string; v: ReactNode; s?: ReactNode }) => (
  <div className="dk-cell">
    <small>{l}</small>
    <b>{v}</b>
    {s && <span>{s}</span>}
  </div>
);

// What was added by hand stands above the approved page, so it is never lost among the sample.
function Added() {
  const deals = useDeals();
  const { data } = useStudio();
  const mine = (deals ?? []).filter((d) => !d.demo);
  if (!mine.length) return null;
  return (
    <Card title="Added by you" right={<Link to="/desk/deals?view=list">All deals as a list</Link>}>
      <div className="dk-row-cards">
        {mine.map((d) => (
          <Link key={d.id} className="dk-mini" to={'/desk/deals/' + d.id}>
            <Pic b={data?.buildings.find((b) => b.key === d.building_key)} />
            <span>
              <b>{who(d)}</b>
              <small>
                {STAGE[d.stage]} · {M(d.price_aed)}
              </small>
            </span>
          </Link>
        ))}
      </div>
    </Card>
  );
}
function Tasks() {
  const { data, again } = useGet<{ tasks: { id: string; title: string; due: string; owner: string; demo: boolean }[] }>('/desk/tasks');
  const loc = useLocation();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => again(), [loc.search]);
  const mine = (data?.tasks ?? []).filter((t) => !t.demo);
  if (!mine.length) return null;
  return (
    <Card title="Tasks you added">
      <ul className="dk-list">
        {mine.map((t) => (
          <li key={t.id}>
            <span>{day(t.due)}</span>
            <b>{t.title}</b>
            <em>{t.owner}</em>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// --- deals ------------------------------------------------------------------------------------------

function Deals() {
  const [q] = useSearchParams();
  const deals = useDeals();
  const { data } = useStudio();
  const [stage, setStage] = useState('');
  if (q.get('view') !== 'list') return <Page board="DealsBoard" phone="DealsPhone" title="Deals" above={<Added />} />;
  const rows = (deals ?? []).filter((d) => !stage || d.stage === stage);
  return (
    <DeskFrame title="Deals">
      <div className="dk-top">
        <h1>Deals</h1>
        <div className="dk-chips">
          <Link className="chip" to="/desk/deals">
            Board
          </Link>
          <button className="chip" aria-pressed={!stage} onClick={() => setStage('')}>
            All {deals?.length ?? ''}
          </button>
          {Object.entries(STAGE).map(([k, l]) => {
            const n = deals?.filter((d) => d.stage === k).length ?? 0;
            return n ? (
              <button key={k} className="chip" aria-pressed={stage === k} onClick={() => setStage(k)}>
                {l} <small>{n}</small>
              </button>
            ) : null;
          })}
          <button className="btn pri sm" onClick={() => openDialog('deal')}>
            New deal
          </button>
        </div>
      </div>
      <div className="dk-table">
        <table>
          <thead>
            <tr>
              <th>Buyer</th>
              <th>Home</th>
              <th className="n">Price</th>
              <th>Stage</th>
              <th>Next step</th>
              <th>Last heard</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => {
              const b = data?.buildings.find((x) => x.key === d.building_key);
              return (
                <tr key={d.id}>
                  <td>
                    <Link to={'/desk/deals/' + d.id}>{who(d)}</Link>
                  </td>
                  <td>
                    {b?.name ?? '—'}
                    {d.unit && <small>{d.unit}</small>}
                  </td>
                  <td className="n">{M(d.price_aed)}</td>
                  <td>{STAGE[d.stage] ?? d.stage}</td>
                  <td>{d.next_step ?? '—'}</td>
                  <td>{day(d.last_activity)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </DeskFrame>
  );
}
type Ev = { id: number; at: string; kind: string; data: Record<string, string> | null; by: string | null; title?: string; piece_id?: string };
export const EVENT: Record<string, (d: Record<string, string>, by: string | null) => string> = {
  sent: (d) => `Sent${d.version ? ', version ' + d.version : ''}`,
  opened: () => 'The page was opened',
  read: (d) => 'Read: ' + (({ brief: 'the brief', compare: 'the comparison', match: 'how it fits', score: 'the score card', fair: 'the fair price', fees: 'the fees', plan: 'the payment plan', risk: 'the risk facts', map: 'around it', photos: 'the pictures', market: 'the market', offer: 'the price offer', note: 'the cover note' }) as Record<string, string>)[d.part] ,
  asked: (d) => `Asked the page: “${d.q}”`,
  question: (d) => `Asked: “${d.text}”`,
  reply: (d) => `Replied: “${d.text}”`,
  viewing: (d) => `Viewing: ${d.text}`,
  changed: (d) => `Something changed: “${d.text}”`,
  answered: (d) => `Answered: ${d.text}`,
  agent_answer: (d, by) => `${by ?? 'The agent'} answered: “${d.text}”`,
  piece_made: () => 'The draft was made',
  ok_asked: (_d, by) => `${by ?? 'The agent'} asked for the CEO’s OK`,
  ok_given: () => 'The CEO said OK',
  sent_back: (d) => 'Sent back' + (d.note ? `: “${d.note}”` : ''),
  sharing_stopped: () => 'Sharing was stopped',
  sharing_on: () => 'Sharing is on again',
  deal_added: () => 'The deal was added',
  deal_changed: (d) => `Now: ${STAGE[d.stage] ?? d.stage}${d.next_step ? ' · next: ' + d.next_step : ''}${d.note ? ' · ' + d.note : ''}`,
};
export const evText = (e: Ev) => EVENT[e.kind]?.(e.data ?? {}, e.by) ?? null;
export const when = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

// What a buyer did on the pages the Studio sent, live.
function Pages({ buyer, name }: { buyer: string; name: string }) {
  const { data } = useGet<{ pieces: PieceRow[]; events: Ev[] }>('/buyers/' + buyer + '/pieces');
  if (!data) return null;
  const evs = data.events.filter((e) => evText(e) && e.kind !== 'piece_made').slice(0, 8);
  const live = data.pieces.filter((p) => p.status !== 'put_away');
  return (
    <Card title={`Pages for ${name}`} right={<Link to={'/studio/create?buyer=' + buyer}>Make one</Link>}>
      {!live.length && <p>No page made yet. The Studio fills one from the brief and the engine in a minute.</p>}
      {!!live.length && (
        <div className="dk-row-cards">
          {live.slice(0, 6).map((p) => (
            <Link className="dk-mini" key={p.id} to={'/studio/piece/' + p.id}>
              <span>
                <b>{p.title}</b>
                <small>{pieceState(p)}</small>
              </span>
            </Link>
          ))}
        </div>
      )}
      {!!evs.length && (
        <ul className="dk-list">
          {evs.map((e) => (
            <li key={e.id}>
              <span>{when(e.at)}</span>
              <b>{evText(e)}</b>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
export const pieceState = (p: PieceRow) =>
  p.status === 'draft' ? 'Draft' : p.status === 'waiting_ok' ? 'Waits for the CEO’s OK' : p.status === 'put_away' ? 'Put away' : p.waiting ? `Sent · ${p.waiting} waiting for an answer` : p.opens ? `Sent · opened ${p.opens}×` : 'Sent · not opened yet';

function DealPage() {
  const { id = '' } = useParams();
  const deals = useDeals();
  const d = deals?.find((x) => x.id === id);
  if (d?.buyer_id === 'layla' && d.demo) return <Page board="DealRoom" phone="DealRoomPhone" title="Layla H." below={<Pages buyer="layla" name="Layla H." />} />;
  return <DealGeneric id={id} key={id} />;
}
type DealFull = { deal: Deal & { price: number; agent: string; agent_photo: string | null; afile_pct: number | null; buyer_photo: string | null }; building: Shelf & { rating: string | null; handover: string | null }; events: Ev[]; tasks: { id: string; title: string; due: string; done_on: string | null; owner: string }[] };
function DealGeneric({ id }: { id: string }) {
  const { data, problem, again } = useGet<DealFull>('/desk/deals/' + id);
  const [note, setNote] = useState('');
  if (!data) return <DeskFrame title="Deal"><Wait title={problem ? 'Not here' : undefined}>{problem ?? 'Opening…'}</Wait></DeskFrame>;
  const d = data.deal;
  const steps = ['enquiry', 'viewing', 'offer', 'reservation', 'spa'];
  const at = steps.indexOf(d.stage);
  const save = async (body: Record<string, unknown>, msg: string) => {
    try {
      await api('/desk/deals/' + id, { method: 'PATCH', body });
      refresh();
      again();
      say(msg);
    } catch (e) {
      say(e instanceof Error ? e.message : 'It was not saved.');
    }
  };
  return (
    <DeskFrame title={who(d)}>
      <Link className="dk-back" to="/desk/deals">‹ Deals</Link>
      <div className="dk-top">
        <div className="dk-id">
          {d.buyer_photo ? <img src={'/' + d.buyer_photo} alt="" /> : <i>{who(d).slice(0, 1)}</i>}
          <div>
            <h1>{who(d)}</h1>
            <span>
              {data.building?.name} {d.unit ? '· ' + d.unit : ''} · with {d.agent} {d.demo && <span className="tagd">DEMO</span>}
            </span>
          </div>
        </div>
        <div className="dk-chips">
          {d.buyer_id && <Link className="btn sm" to={'/desk/buyers/' + d.buyer_id}>Open the buyer</Link>}
          <Link className="btn pri sm" to={`/studio/create?${d.buyer_id ? 'buyer=' + d.buyer_id + '&' : ''}home=${d.building_key}`}>Make a proposal</Link>
        </div>
      </div>
      <div className="dk-steps" role="group" aria-label="Stage">
        {steps.map((s, i) => (
          <button key={s} type="button" className={i < at ? 'done' : i === at ? 'now' : ''} aria-pressed={i === at} onClick={() => i !== at && void save({ stage: s }, `Moved to ${STAGE[s]}.`)}>
            <i />
            {STAGE[s]}
          </button>
        ))}
      </div>
      <div className="dk-grid">
        <Card title="The deal">
          <div className="dk-cells">
            <Cell l="Price" v={M(d.price)} />
            <Cell l="Our fee, 2%" v={M(d.price * 0.02)} s="before VAT" />
            <Cell l="Stage" v={STAGE[d.stage] ?? d.stage} s={d.last_activity ? 'last heard ' + day(d.last_activity) : undefined} />
            <Cell l="DLD fee, 4%" v={M(d.price * 0.04)} />
          </div>
        </Card>
        <Card title="Next step">
          <form
            className="dk-form"
            onSubmit={(e) => {
              e.preventDefault();
              void save({ next_step: String(new FormData(e.currentTarget).get('n')) }, 'The next step is saved.');
            }}
          >
            <input name="n" defaultValue={d.next_step ?? ''} placeholder="What happens next?" aria-label="Next step" key={d.next_step} />
            <button className="btn sm">Save</button>
          </form>
          {data.tasks.length > 0 && (
            <ul className="dk-list">
              {data.tasks.map((t) => (
                <li key={t.id}>
                  <span>{day(t.due)}</span>
                  <b>{t.title}</b>
                  <em>{t.owner}</em>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="The building" right={<Link to={'/desk/building/' + d.building_key}>Open it</Link>}>
          <Link className="dk-mini" to={'/desk/building/' + d.building_key}>
            <Pic b={data.building} size={64} />
            <span>
              <b>{data.building?.name}</b>
              <small>{data.building?.area}</small>
            </span>
            <Seal r={data.building?.rating ?? null} />
          </Link>
        </Card>
        <Card title="The log">
          <form
            className="dk-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (note.trim()) void save({ note }, 'Saved in the log.').then(() => setNote(''));
            }}
          >
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="A call, an answer, a counter-offer" aria-label="Note" />
            <button className="btn sm">Log it</button>
          </form>
          <ul className="dk-list">
            {data.events.map((e) => (
              <li key={e.id}>
                <span>{when(e.at)}</span>
                <b>{evText(e) ?? e.kind}</b>
              </li>
            ))}
            {!data.events.length && <li><span>{day(d.last_activity)}</span><b>{d.next_step ?? 'Nothing logged yet'}</b></li>}
          </ul>
        </Card>
      </div>
      {d.buyer_id && <Pages buyer={d.buyer_id} name={who(d)} />}
    </DeskFrame>
  );
}

// --- buyers -----------------------------------------------------------------------------------------

function BuyersNew() {
  const { data } = useStudio();
  const demo = ['layla', 'mei', 'chen', 'ahmed', 'khalid', 'priya', 'hassan', 'fatima'];
  const mine = (data?.buyers ?? []).filter((b) => !demo.includes(b.id));
  if (!mine.length) return null;
  return (
    <Card title="Added by you">
      <div className="dk-row-cards">
        {mine.map((b) => (
          <Link key={b.id} className="dk-mini" to={'/desk/buyers/' + b.id}>
            <span className="dk-pic">{b.name.slice(0, 1)}</span>
            <span>
              <b>{b.name}</b>
              <small>{b.chips.slice(0, 3).join(' · ')}</small>
            </span>
          </Link>
        ))}
      </div>
    </Card>
  );
}
function BuyerPage() {
  const { id = '' } = useParams();
  const { data } = useStudio();
  if (id === 'layla') return <Page board="BuyerProfile" phone="BuyerProfilePhone" title="Layla H." below={<Pages buyer="layla" name="Layla H." />} />;
  if (id === 'fatima') return <Page board="Client360" phone="ClientPhone" title="Fatima Z." below={<Pages buyer="fatima" name="Fatima Z." />} />;
  const b = data?.buyers.find((x) => x.id === id);
  if (!b) return <DeskFrame title="Buyer"><Wait title={data ? 'Not here' : undefined}>{data ? 'No buyer at this address.' : 'Opening…'}</Wait></DeskFrame>;
  return <BuyerGeneric b={b} />;
}
function BuyerGeneric({ b }: { b: Buyer }) {
  const deals = useDeals();
  const { data } = useStudio();
  const mine = (deals ?? []).filter((d) => d.buyer_id === b.id);
  const { data: fits } = useGet<{ homes: { key: string; name: string; area: string; price: number | null; unit: string; rating: string | null; match: { score: number | null } | null; yes?: string | null; no?: string | null }[] }>('/studio/fits/' + b.id);
  return (
    <DeskFrame title={b.name}>
      <Link className="dk-back" to="/desk/buyers">‹ Buyers</Link>
      <div className="dk-top">
        <div className="dk-id">
          {b.photo ? <img src={'/' + b.photo} alt="" /> : <i>{b.name.slice(0, 1)}</i>}
          <div>
            <h1>{b.name}</h1>
            <span>
              {b.kind} · with {b.agent} · {b.stage}
            </span>
          </div>
        </div>
        <div className="dk-chips">
          {mine[0] && <Link className="btn sm" to={'/desk/deals/' + mine[0].id}>Deal Room</Link>}
          <Link className="btn pri sm" to={'/studio/create?buyer=' + b.id}>Make a proposal</Link>
        </div>
      </div>
      <div className="dk-grid">
        <Card title="The brief">
          <div className="dk-tags">
            {b.chips.map((c) => (
              <span key={c}>{c}</span>
            ))}
            {!b.chips.length && <span>Nothing asked yet</span>}
          </div>
          {b.brief.note && <p>{b.brief.note}</p>}
        </Card>
        <Card title="A.file">
          <div className="dk-meter">
            <b>{b.afile_pct == null ? '—' : b.afile_pct + '%'}</b>
            <span>
              <i style={{ width: (b.afile_pct ?? 0) + '%' }} />
            </span>
          </div>
          <p>{b.afile_pct == null ? 'Not started. It fills as the questions are asked.' : b.afile_pct < 50 ? 'Under half. Life Match stays hidden on what is sent until it passes 50%.' : 'Enough to match homes well.'}</p>
          {b.missing.length > 0 && (
            <div className="dk-tags">
              {b.missing.map((m) => (
                <span key={m} className="dash">
                  {m}
                </span>
              ))}
            </div>
          )}
        </Card>
        <Card title="What holds them back">
          {b.blocker ? (
            <>
              <div className="dk-say">“{b.blocker}”</div>
              <p>{b.blocker_src}</p>
            </>
          ) : (
            <p>Nothing found yet.</p>
          )}
        </Card>
        <Card title={mine.length > 1 ? 'Deals' : 'The deal'}>
          {mine.map((d) => (
            <Link key={d.id} className="dk-mini" to={'/desk/deals/' + d.id}>
              <Pic b={data?.buildings.find((x) => x.key === d.building_key)} />
              <span>
                <b>{data?.buildings.find((x) => x.key === d.building_key)?.name}</b>
                <small>
                  {STAGE[d.stage]} · {M(d.price_aed)} {d.next_step ? '· ' + d.next_step : ''}
                </small>
              </span>
            </Link>
          ))}
          {!mine.length && <p>No deal yet.</p>}
        </Card>
      </div>
      {!b.is_client && (
        <Card title="What fits" right={<span className="dk-note">Life Match is sample data; the rest is the engine’s</span>}>
          <div className="dk-homes">
            {(fits?.homes ?? []).slice(0, 8).map((h) => (
              <Link key={h.key} to={'/desk/building/' + h.key} className="dk-home">
                <Pic b={data?.buildings.find((x) => x.key === h.key)} size={58} />
                <span>
                  <b>{h.name}</b>
                  <small>
                    {h.unit} · {M(h.price)} · {h.area}
                  </small>
                  {h.yes && <small className="y">✓ {h.yes}</small>}
                  {h.no && <small className="x">✕ {h.no}</small>}
                </span>
                {h.match?.score != null ? <strong>{h.match.score}</strong> : <Seal r={h.rating} />}
              </Link>
            ))}
            {fits && !fits.homes.length && <p>No building in the engine’s files meets the whole brief.</p>}
          </div>
        </Card>
      )}
      <Pages buyer={b.id} name={b.name} />
    </DeskFrame>
  );
}

// --- buildings ---------------------------------------------------------------------------------------

function Buildings() {
  const [q, setQ] = useSearchParams();
  const { data } = useStudio();
  const area = q.get('area') ?? '';
  const status = q.get('status') ?? '';
  const ours = q.get('ours') === '1';
  const text = q.get('q') ?? '';
  const [sort, setSort] = useState<'outlook' | 'name' | 'price'>('outlook');
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(q);
    if (v) n.set(k, v);
    else n.delete(k);
    setQ(n, { replace: true });
  };
  const all = data?.buildings ?? [];
  const areas = useMemo(() => [...new Set(all.map((b) => b.area))].sort(), [all]);
  const mine = new Set(data?.listings.map((l) => l.building_key));
  const rows = all
    .filter((b) => (!area || b.area === area) && (!ours || mine.has(b.key)) && (!text || b.name.toLowerCase().includes(text.toLowerCase())))
    .filter((b) => !status || (status === 'ready' ? b.off_plan === false : b.off_plan === true))
    .sort((x, y) => (sort === 'name' ? x.name.localeCompare(y.name) : sort === 'price' ? (x.unit?.price_aed ?? 9e12) - (y.unit?.price_aed ?? 9e12) : (y.outlook ?? -1) - (x.outlook ?? -1)));
  return (
    <DeskFrame title="Buildings">
      <div className="dk-top">
        <h1>{ours ? 'Our listings' : 'Buildings'}</h1>
        <button className="btn sm" onClick={() => file('atlas-buildings.csv', 'building,area,rating,outlook,status,typical_unit,typical_price_aed\n' + rows.map((b) => [b.name, b.area, b.rating ?? '', b.outlook ?? '', b.off_plan == null ? '' : b.off_plan ? 'off-plan' : 'ready', b.unit?.type ?? '', b.unit?.price_aed ? Math.round(b.unit.price_aed) : ''].map((x) => `"${x}"`).join(',')).join('\n'))}>
          Download the table
        </button>
      </div>
      <div className="dk-filter">
        <input type="search" value={text} onChange={(e) => set('q', e.target.value)} placeholder="Name of a building" aria-label="Name of a building" />
        <button className="chip" aria-pressed={!area} onClick={() => set('area', '')}>All areas</button>
        {areas.map((a) => (
          <button key={a} className="chip" aria-pressed={area === a} onClick={() => set('area', a)}>
            {a} <small>{all.filter((b) => b.area === a).length}</small>
          </button>
        ))}
        <span className="dk-bar" />
        {[['', 'Any'], ['ready', 'Ready'], ['off-plan', 'Off-plan']].map(([v, l]) => (
          <button key={l} className="chip" aria-pressed={(status === 'handover' ? 'off-plan' : status) === v} onClick={() => set('status', v)}>{l}</button>
        ))}
        <button className="chip" aria-pressed={ours} onClick={() => set('ours', ours ? '' : '1')}>Our listings <small>{mine.size}</small></button>
      </div>
      <p className="dk-note">{rows.length} of {all.length} buildings · Atlas Engine, data to {day(data?.data_as_of ?? null)} · a dash means the engine has not published it</p>
      <div className="dk-table">
        <table>
          <thead>
            <tr>
              <th aria-sort={sort === 'name' ? 'ascending' : undefined}><button onClick={() => setSort('name')}>Building</button></th>
              <th>Area</th>
              <th>Status</th>
              <th className="n" aria-sort={sort === 'outlook' ? 'descending' : undefined}><button onClick={() => setSort('outlook')}>Outlook</button></th>
              <th>Rating</th>
              <th className="n" aria-sort={sort === 'price' ? 'ascending' : undefined}><button onClick={() => setSort('price')}>A typical home</button></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.key}>
                <td><Link to={'/desk/building/' + b.key} className="dk-mini in"><Pic b={b} size={38} /><b>{b.name}</b></Link></td>
                <td>{b.area}</td>
                <td>{b.off_plan == null ? '—' : b.off_plan ? 'Off-plan' : 'Ready'}</td>
                <td className="n">{b.outlook == null ? '—' : Math.round(b.outlook)}</td>
                <td><Seal r={b.rating} /></td>
                <td className="n">{b.unit?.price_aed ? <>{M(b.unit.price_aed)}<small>{b.unit.type}</small></> : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && !rows.length && <Wait title="Nothing here">Try another area or take a filter off.</Wait>}
      </div>
    </DeskFrame>
  );
}
export type BuildingFull = {
  building: Shelf & { handover: string | null; odds_3y: number | null; odds_1y?: number | null; place: { rank: number; of: number; fifth: string } | null; risk: string | null; risk_note: string | null; net_yield: number | null; usual_error: number | null; life: { places: number | null; brands: number | null; beach_km: number | null; schools: number | null; rank: number | null }; units: { type: string; price_aed: number | null; size_ft2: number | null; fair_ft2: number | null; net_yield: number | null; sales_12m: number | null }[]; pictures: { src: string; label: string; name: string }[]; developer?: string | null; project?: string | null };
  listings: { id: string; unit_type: string; size_ft2: number | null; asking_aed: number; agent_name: string | null; leads: number | null; viewings: number | null; listed_on: string | null }[];
  deals: { id: string; who: string; unit: string | null; price_aed: number; stage: string; next_step: string | null; agent: string }[];
  fits: { id: string; name: string; kind: string; afile_pct: number | null; score: number | null; yes: string | null; no: string | null; blocker: string | null }[];
  made: PieceRow[];
  towers: Shelf[];
  plan: { stages: [string, number][]; handover: string; parts: number } | null;
  data_as_of: string | null;
};
const month = (iso: string | null) => (iso ? new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'Asia/Dubai' }).format(new Date(iso.length === 10 ? iso + 'T12:00:00+04:00' : iso)) : '—');
function BuildingPage() {
  const { key = '' } = useParams();
  if (key === 'ATL-B-thrr77fbg') return <Page board="BuildingProfile" title="The Cove II" />;
  if (key === 'ATL-B-thrr7kzmu') return <Page board="ProjectProfile" title="Creek Waters 2" />;
  return <BuildingGeneric key={key} k={key} />;
}
function BuildingGeneric({ k }: { k: string }) {
  const { data, problem } = useGet<BuildingFull>('/buildings/' + k);
  const nav = useNavigate();
  if (!data) return <DeskFrame title="Building"><Wait title={problem ? 'Not here' : undefined}>{problem ?? 'Opening…'}</Wait></DeskFrame>;
  const b = data.building;
  return (
    <DeskFrame title={b.name}>
      <button className="dk-back" onClick={() => nav(-1)}>‹ Back</button>
      <section className={'dk-hero' + (b.picture ? '' : ' none')}>
        {b.picture && <img src={b.picture.src} alt={b.name} />}
        <div>
          <span>{b.area}{b.off_plan == null ? '' : b.off_plan ? ' · off-plan' : ' · ready'}</span>
          <h1>{b.name}</h1>
          <div className="dk-chips">
            <Link className="btn pri sm" to={'/studio/building/' + k}>Open in the Studio</Link>
            <Link className="btn sm" to={'/desk/compare?h=' + k}>Compare</Link>
            <button className="btn sm" onClick={() => void api('/acts', { body: { screen: 'desk/acts', key: 'watch:' + k, value: true, label: 'Watching ' + b.name } }).then(() => say(b.name + ' is on your watchlist.', { label: 'Open the watchlist', href: '/desk/watchlist' }), () => say('It was not saved.'))}>Watch</button>
          </div>
        </div>
        <Seal r={b.rating} />
        {b.picture && <em>{b.picture.label}</em>}
      </section>
      <div className="dk-cells five">
        <Cell l="Atlas Outlook" v={b.outlook == null ? '—' : Math.round(b.outlook) + ' of 100'} s={b.outlook == null ? 'under 10 sales in six months' : b.rating ?? ''} />
        <Cell l="Beat their area, 3 years" v={b.odds_3y == null ? '—' : Math.round(b.odds_3y) + '%'} s="homes rated like it; 50% is even" />
        <Cell l="Risk" v={b.risk ?? '—'} s={b.risk_note ?? undefined} />
        <Cell l="Net yield" v={b.net_yield == null ? '—' : (b.net_yield * 100).toFixed(2) + '%'} s="by the engine" />
        <Cell l={b.off_plan ? 'Hands over' : 'Status'} v={b.off_plan == null ? '—' : b.off_plan ? month(b.handover) : 'Ready'} s={b.place ? `${b.place.fifth} of ${b.place.of} in ${b.area}` : undefined} />
      </div>
      <div className="dk-grid">
        <Card title="Homes in it">
          <div className="dk-table in">
            <table>
              <thead><tr><th>Type</th><th className="n">Typical price</th><th className="n">Size</th><th className="n">Fair, AED / ft²</th><th className="n">Sales, 12 mo.</th></tr></thead>
              <tbody>
                {b.units.map((u) => (
                  <tr key={u.type}><td>{u.type}</td><td className="n">{M(u.price_aed)}</td><td className="n">{u.size_ft2 ? full(u.size_ft2) + ' ft²' : '—'}</td><td className="n">{u.fair_ft2 ? full(u.fair_ft2) : '—'}</td><td className="n">{u.sales_12m ?? '—'}</td></tr>
                ))}
              </tbody>
            </table>
            {!b.units.length && <p>The engine has not published prices by type here.</p>}
          </div>
        </Card>
        <Card title="Life around it">
          <div className="dk-cells">
            <Cell l="Shops, cafés, services" v={b.life.places ?? '—'} s="10-minute walk" />
            <Cell l="Schools and clinics" v={b.life.schools ?? '—'} s="within 2 km" />
            <Cell l="Chain brands" v={b.life.brands ?? '—'} s="within 1.5 km" />
            <Cell l="The beach" v={b.life.beach_km == null ? '—' : b.life.beach_km + ' km'} s="nearest" />
          </div>
        </Card>
        <Card title="Ours here">
          {data.listings.map((l) => (
            <Link key={l.id} className="dk-mini" to={'/studio/building/' + k}>
              <span><b>{l.unit_type}{l.size_ft2 ? ` · ${full(l.size_ft2)} ft²` : ''} · {M(l.asking_aed)}</b><small>{l.agent_name ? 'with ' + l.agent_name + ' · ' : ''}{l.leads ?? 0} enquiries · {l.viewings ?? 0} viewings</small></span>
            </Link>
          ))}
          {data.deals.map((d) => (
            <Link key={d.id} className="dk-mini" to={'/desk/deals/' + d.id}><span><b>{d.who}</b><small>{STAGE[d.stage]} · {M(d.price_aed)} · {d.agent}</small></span></Link>
          ))}
          {!data.listings.length && !data.deals.length && <p>No listing and no deal of ours in this building.</p>}
        </Card>
        <Card title="Who it fits">
          {data.fits.map((f) => (
            <Link key={f.id} className="dk-mini" to={'/desk/buyers/' + f.id}><span><b>{f.name}</b><small>{f.yes}</small></span><strong>{f.score}</strong></Link>
          ))}
          {!data.fits.length && <p>None of our buyers has it among their matches.</p>}
        </Card>
      </div>
      {data.towers.length > 0 && (
        <Card title="Beside it">
          <div className="dk-row-cards">
            {data.towers.slice(0, 8).map((t) => (
              <Link key={t.key} className="dk-mini" to={'/desk/building/' + t.key}><Pic b={t} /><span><b>{t.name}</b><small>{t.area}</small></span><Seal r={t.rating} /></Link>
            ))}
          </div>
        </Card>
      )}
      <p className="dk-note">Atlas Engine, data to {day(data.data_as_of)} · DLD sales · a track record, not a promise</p>
    </DeskFrame>
  );
}

// Compare: the approved page for Layla's three, or any buildings picked by hand.
function Compare() {
  const [q, setQ] = useSearchParams();
  const { data } = useStudio();
  const keys = q.getAll('h').flatMap((x) => x.split(',')).filter(Boolean).slice(0, 4);
  if (!keys.length) return <Page board="Compare4Desk" title="Compare" above={<p className="dk-note">Layla’s three. <button className="lnk" onClick={() => setQ({ h: 'ATL-B-thrr7kzmu' })}>Compare other buildings</button></p>} />;
  return <CompareLive keys={keys} all={data?.buildings ?? []} set={(k) => setQ(k.length ? { h: k.join(',') } : {})} />;
}
function CompareLive({ keys, all, set }: { keys: string[]; all: Shelf[]; set: (k: string[]) => void }) {
  const [full_, setFull] = useState<Record<string, BuildingFull>>({});
  const [text, setText] = useState('');
  const list = keys.join(',');
  useEffect(() => {
    for (const k of list.split(',')) if (!full_[k]) api<BuildingFull>('/buildings/' + k).then((d) => setFull((f) => ({ ...f, [k]: d })), () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list]);
  const cols = keys.map((k) => full_[k]).filter(Boolean);
  const hits = text.trim() ? all.filter((b) => !keys.includes(b.key) && b.name.toLowerCase().includes(text.trim().toLowerCase())).slice(0, 6) : [];
  const rows: [string, (b: BuildingFull) => ReactNode, ((b: BuildingFull) => number | null)?, boolean?][] = [
    ['Rating', (x) => <Seal r={x.building.rating} />],
    ['Atlas Outlook', (x) => (x.building.outlook == null ? '—' : Math.round(x.building.outlook)), (x) => x.building.outlook],
    ['Beat their area, 3 years', (x) => (x.building.odds_3y == null ? '—' : Math.round(x.building.odds_3y) + '%'), (x) => x.building.odds_3y],
    ['Risk', (x) => x.building.risk ?? '—'],
    ['A typical home', (x) => (x.building.unit ? <>{M(x.building.unit.price_aed)}<small>{x.building.unit.type}</small></> : '—'), (x) => x.building.unit?.price_aed ?? null, true],
    ['Net yield', (x) => (x.building.net_yield == null ? '—' : (x.building.net_yield * 100).toFixed(2) + '%'), (x) => x.building.net_yield],
    ['Shops and services, on foot', (x) => x.building.life.places ?? '—', (x) => x.building.life.places],
    ['The beach', (x) => (x.building.life.beach_km == null ? '—' : x.building.life.beach_km + ' km'), (x) => x.building.life.beach_km, true],
    ['Status', (x) => (x.building.off_plan == null ? '—' : x.building.off_plan ? 'Off-plan, ' + month(x.building.handover) : 'Ready')],
    ['Ours', (x) => (x.listings.length ? `${x.listings[0].unit_type}, ${M(x.listings[0].asking_aed)}` : '—')],
  ];
  return (
    <DeskFrame title="Compare">
      <div className="dk-top">
        <h1>Compare</h1>
        <div className="dk-chips">
          <Link className="btn sm" to="/desk/compare">Layla’s three</Link>
          {keys.length > 1 && <Link className="btn pri sm" to={'/studio/create?kind=comparison&' + keys.map((k) => 'home=' + k).join('&')}>Send as a comparison</Link>}
        </div>
      </div>
      <div className="dk-table">
        <table className="cmp">
          <thead>
            <tr>
              <th />
              {cols.map((x) => (
                <th key={x.building.key}>
                  <Pic b={x.building} size={54} />
                  <Link to={'/desk/building/' + x.building.key}>{x.building.name}</Link>
                  <button className="lnk" onClick={() => set(keys.filter((k) => k !== x.building.key))}>Take out</button>
                </th>
              ))}
              {keys.length < 4 && (
                <th>
                  <label className="fld">Add a building<input value={text} onChange={(e) => setText(e.target.value)} placeholder="Its name" /></label>
                  <span className="hits">{hits.map((b) => <button key={b.key} onClick={() => { set([...keys, b.key]); setText(''); }}><span>{b.name}<small>{b.area}</small></span><Seal r={b.rating} /></button>)}</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map(([l, f, v, low]) => {
              const vals = v ? cols.map(v).filter((n): n is number => n != null) : [];
              const best = vals.length > 1 ? (low ? Math.min(...vals) : Math.max(...vals)) : null;
              return (
                <tr key={l}>
                  <td>{l}</td>
                  {cols.map((x) => <td key={x.building.key} className={v && best != null && v(x) === best ? 'best' : ''}>{f(x)}</td>)}
                  {keys.length < 4 && <td />}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="dk-note">Atlas Engine, data to {day(cols[0]?.data_as_of ?? null)} · green is the best of the row</p>
    </DeskFrame>
  );
}

// --- alerts, watchlist, engine ------------------------------------------------------------------------

function Alerts() {
  const { data } = useStudio();
  const { data: acts } = useGet<{ acts: (Act & { screen: string; at: string; by: string | null })[] }>('/acts');
  const waiting = (data?.pieces ?? []).filter((p) => p.status === 'waiting_ok' || p.waiting > 0);
  const log = (acts?.acts ?? []).filter((a) => a.label);
  return (
    <DeskFrame title="Alerts">
      <div className="dk-top"><h1>Alerts</h1></div>
      <div className="dk-grid">
        <div className="dk-narrow"><Board area="desk" name="AlertsPanel" onDialog={(d, a) => openDialog(d, a)} /></div>
        <div className="dk-col">
          <Card title="Waiting for you">
            {waiting.map((p) => <Link key={p.id} className="dk-mini" to={'/studio/piece/' + p.id}><span><b>{p.title}</b><small>{pieceState(p)} · {p.owner}</small></span></Link>)}
            {!waiting.length && <p>No page waits for your OK, and no buyer waits for an answer.</p>}
          </Card>
          <Card title="Done in the Desk and the Studio">
            <ul className="dk-list">
              {log.slice(0, 14).map((a) => <li key={a.screen + a.key}><span>{when(a.at)}</span><b>{a.label}</b><em>{a.by}</em></li>)}
              {acts && !log.length && <li><b>Nothing yet. What you approve, assign or write shows here.</b></li>}
            </ul>
          </Card>
        </div>
      </div>
    </DeskFrame>
  );
}
function Watch() {
  const { data } = useStudio();
  const { data: acts } = useGet<{ acts: Act[] }>('/acts?screen=desk%2Facts');
  const mine = (acts?.acts ?? []).filter((a) => a.key.startsWith('watch:') && a.value).map((a) => data?.buildings.find((b) => b.key === a.key.slice(6))).filter((b): b is Shelf => !!b);
  return (
    <Page
      board="Watch2Desk"
      title="Watchlist"
      above={
        mine.length > 0 && (
          <Card title="Added by you">
            <div className="dk-row-cards">{mine.map((b) => <Link key={b.key} className="dk-mini" to={'/desk/building/' + b.key}><Pic b={b} /><span><b>{b.name}</b><small>{b.area}</small></span><Seal r={b.rating} /></Link>)}</div>
          </Card>
        )
      }
    />
  );
}
// The Engine page was designed for a wide screen, so the menu steps back to its icons, and where there is
// still less room the page is drawn smaller as a whole. Nothing in it is changed.
function Engine() {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const f = () => {
      const w = box.current?.clientWidth ?? 1440;
      setK(w < 1400 && w > 860 ? w / 1400 : 1);
    };
    f();
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  return (
    <DeskFrame title="Engine" flush rail>
      <div ref={box} style={{ height: '100%', overflow: 'hidden' }}>
        <iframe className="fr-frame" title="The Atlas Engine" src="/engine-app/" style={{ width: 100 / k + '%', height: 100 / k + '%', transform: k === 1 ? undefined : `scale(${k})`, transformOrigin: '0 0' }} />
      </div>
    </DeskFrame>
  );
}

export function Desk() {
  const { portal } = usePortal();
  if (!portal.me.desk)
    return (
      <Frame mood="studio" title="The Desk">
        <Wait title="The Desk is the CEO’s">Your buyers, your listings and your pieces are in the Studio. <Link to="/studio">Open the Studio</Link></Wait>
      </Frame>
    );
  return (
    <Routes>
      <Route index element={<Page board="TodayFeed" phone="TodayFeedPhone" title="Today" />} />
      <Route path="alerts" element={<Alerts />} />
      <Route path="hq" element={<Page board="HQFeed" phone="HQFeedPhone" title="HQ" />} />
      <Route path="buyers" element={<Page board="BuyerList" title="Buyers" above={<BuyersNew />} />} />
      <Route path="buyers/:id" element={<BuyerPage />} />
      <Route path="replies" element={<Page board="RepliesInbox" title="Replies" />} />
      <Route path="deals" element={<Deals />} />
      <Route path="deals/:id" element={<DealPage />} />
      <Route path="calendar" element={<Page board="CalDesk" phone="CalPhone" title="Calendar" above={<Tasks />} />} />
      <Route path="team" element={<Page board="TeamDesk" phone="TeamPhone" title="Team" />} />
      <Route path="licences" element={<Page board="LicDesk" phone="LicPhone" title="Licences" />} />
      <Route path="finance" element={<Page board="FinanceDesk" phone="FinancePhone" title="Finance" />} />
      <Route path="listings" element={<Page board="ShelfListings" phone="ShelfListingsPhone" title="Our listings" />} />
      <Route path="market" element={<Page board="ShelfMarket" phone="ShelfMarketPhone" title="The market" />} />
      <Route path="buildings" element={<Buildings />} />
      <Route path="compare" element={<Compare />} />
      <Route path="watchlist" element={<Watch />} />
      <Route path="news" element={<Page board="News2Desk" title="Newsroom" />} />
      <Route path="building/:key" element={<BuildingPage />} />
      <Route path="developer" element={<Page board="DeveloperProfile" title="Emaar" />} />
      <Route path="calc" element={<Page board="CalcDesk" title="Calculator" />} />
      <Route path="plan" element={<Page board="PlanDesk" title="Payment plan" />} />
      <Route path="integrations" element={<Page board="IntegDesk" title="Integrations" />} />
      <Route path="dashrooms" element={<Page board="DashDesk" title="Dashrooms" />} />
      <Route path="import" element={<Page board="ImportDesk" title="Import" />} />
      <Route path="engine" element={<Engine />} />
      <Route path="*" element={<DeskFrame title="Not here"><Wait title="Not here">There is no page at this address. <Link to="/desk">Back to Today</Link></Wait></DeskFrame>} />
    </Routes>
  );
}
