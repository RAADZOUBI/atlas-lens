import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BLOCKS, type BlockId, type Piece } from '../../../shared/piece';
import { api, day } from '../lib/api';
import { usePortal } from '../lib/portal';
import { copyText, refresh, say, type PieceRow } from '../lib/store';
import { evText, when } from '../pages/Desk';
import { Frame, Wait } from '../shell/Frame';
import { Head, Ic, P, PageView, Phone, Steps } from './kit';

type Check = { hold: string[]; note: string[]; ok: string[] };
export type Full = {
  piece: PieceRow & { data: Piece };
  versions: { id: string; version: number; frozen_at: string; channel: string; share_token: string; share_open: boolean }[];
  events: { id: number; at: string; kind: string; data: Record<string, string> | null; by: string | null }[];
  approval: { status: string; note: string | null; asked_by: string } | null;
  check: Check;
};
export function usePiece(id: string) {
  const [d, setD] = useState<Full | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const load = useCallback(() => api<Full>('/pieces/' + id).then(setD, (e) => setProblem(e instanceof Error ? e.message : 'It did not load.')), [id]);
  useEffect(() => void load(), [load]);
  return { d, setD, problem, load };
}
const Trail = ({ d, more }: { d: Full; more?: string }) => (
  <>
    <Link to="/studio">Workbench</Link> / {more ? <Link to={'/studio/edit/' + d.piece.id}>{d.piece.title}</Link> : <b>{d.piece.title}</b>}
    {more && <> / <b>{more}</b></>}
  </>
);
const Gone = ({ t }: { t: string | null }) => <Frame mood="studio" title="Piece"><Wait title={t ? 'Not here' : undefined}>{t ?? 'Opening the draft…'}</Wait></Frame>;
export function CheckBox({ c }: { c: Check }) {
  return (
    <div className="sl-check">
      <div className={c.hold.length ? 'bad' : c.note.length ? 'warn' : 'good'}>
        <b>{c.hold.length ? 'Held until this is fixed' : c.note.length ? 'One rule to confirm' : 'All clear'}</b>
        <span>{c.ok.length} checks passed</span>
      </div>
      <ul>
        {c.hold.map((x) => <li key={x} className="h">{x}</li>)}
        {c.note.map((x) => <li key={x} className="n">{x}</li>)}
        {c.ok.map((x) => <li key={x}>{x}</li>)}
      </ul>
    </div>
  );
}
const Bar = ({ p }: { p: Piece }) => (
  <>
    <span className="f">WhatsApp {p.agent.first}</span>
    <span>{p.kind === 'offer' ? 'Reply to the price' : p.viewing ? 'Viewing ' + p.viewing : 'Book a viewing'}</span>
    <span>Ask</span>
  </>
);

type Snap = Pick<Piece, 'note' | 'blocks' | 'hidden' | 'until'>;
const snap = (p: Piece): Snap => JSON.parse(JSON.stringify({ note: p.note, blocks: p.blocks, hidden: p.hidden, until: p.until }));

export function Editor() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const { d, setD, problem } = usePiece(id);
  const [view, setView] = useState(0);
  const [form, setForm] = useState<'link' | 'pdf'>('link');
  const [picked, setPicked] = useState<string | null>(null);
  const [saved, setSaved] = useState('');
  const [drag, setDrag] = useState<BlockId | null>(null);
  const past = useRef<Snap[]>([]);
  const future = useRef<Snap[]>([]);
  if (!d) return <Gone t={problem} />;
  const p = d.piece.data;
  const patch = async (body: Record<string, unknown>, keep = true) => {
    const before = snap(p);
    try {
      const r = await api<{ data: Piece; check: Check }>('/pieces/' + id, { method: 'PATCH', body });
      if (keep) {
        past.current.push(before);
        future.current = [];
      }
      setD({ ...d, piece: { ...d.piece, data: r.data }, check: r.check });
      setSaved('Saved ' + new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' }).format(new Date()));
      refresh();
    } catch (e) {
      say(e instanceof Error ? e.message : 'It was not saved.');
    }
  };
  const step = (from: Snap[], to: Snap[]) => {
    const s = from.pop();
    if (!s) return;
    to.push(snap(p));
    void patch(s as unknown as Record<string, unknown>, false);
  };
  const locked = d.piece.status === 'waiting_ok';
  const move = (i: number, by: number) => {
    const b = [...p.blocks];
    const [x] = b.splice(i, 1);
    b.splice(i + by, 0, x);
    void patch({ blocks: b });
  };
  const drop = (to: BlockId) => {
    if (!drag || drag === to) return;
    const b = p.blocks.filter((x) => x.id !== drag);
    b.splice(p.blocks.findIndex((x) => x.id === to), 0, p.blocks.find((x) => x.id === drag)!);
    setDrag(null);
    void patch({ blocks: b });
  };
  const can: Partial<Record<BlockId, boolean>> = { brief: !!p.buyer.id, match: p.homes.some((h) => h.match?.score != null), compare: p.homes.length > 1, plan: p.homes.some((h) => h.plan) };
  const have = p.blocks.filter((b) => can[b.id] !== false);
  const min = new Date(new Date(p.made_on + 'T12:00:00+04:00').getTime() + 864e5).toISOString().slice(0, 10);
  return (
    <Frame mood="studio" title={d.piece.title}>
      <div className="st3 sl">
        <Head trail={<Trail d={d} />}>
          <span className="sl-saved">{saved || 'Saved as a draft'}</span>
          <button className="rb sm" type="button" aria-label="Undo" disabled={!past.current.length} onClick={() => step(past.current, future.current)}><Ic d={P.undo} /></button>
          <button className="rb sm" type="button" aria-label="Redo" disabled={!future.current.length} onClick={() => step(future.current, past.current)}><Ic d={P.redo} /></button>
          <span className="sl-seg" role="group" aria-label="Which form">
            <button type="button" aria-pressed={form === 'link'} onClick={() => setForm('link')}>Link</button>
            <button type="button" aria-pressed={form === 'pdf'} onClick={() => setForm('pdf')}>PDF</button>
          </span>
          <Steps at={2} />
        </Head>
        <div className="sl-edit">
          <section className="wb-p sl-canvas">
            <div className="sl-eh"><h2 className="sl-e">The draft, as {p.buyer.id ? p.buyer.first : 'a buyer'} will see it</h2><span>Click the note to change its words</span></div>
            <Phone bar={form === 'link' ? <Bar p={p} /> : undefined}>
              <PageView piece={p} view={view} onView={setView} form={form} picked={picked} pick={setPicked} onFees={locked ? undefined : (w, n) => void patch({ [w]: n })} edit={locked ? undefined : (w, t) => void patch({ note: { ...p.note, [w]: t } })} />
            </Phone>
          </section>
          <section className="wb-p sl-pad sl-b3">
            <div className="sl-eh"><h2 className="sl-e">What goes in</h2><span>{have.filter((b) => b.on && b[form]).length + 2} in · drag to reorder</span></div>
            <ul className="sl-blocks">
              <li className="lock"><b>Cover note</b><span>always in</span></li>
              {p.blocks.map((b, i) =>
                can[b.id] === false ? null : (
                  <li key={b.id} className={(picked === b.id ? 'sel' : '') + (b.on ? '' : ' off')} draggable={!locked} onDragStart={() => setDrag(b.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(b.id)}>
                    <label><input type="checkbox" checked={b.on} disabled={locked || (p.kind === 'offer' && b.id === 'offer') || (p.kind === 'comparison' && b.id === 'compare')} onChange={(e) => void patch({ blocks: p.blocks.map((x) => (x.id === b.id ? { ...x, on: e.target.checked } : x)) })} /><b>{BLOCKS[b.id]}</b></label>
                    <button type="button" className="mv" aria-label={`Move ${BLOCKS[b.id]} up`} disabled={i === 0 || locked} onClick={() => move(i, -1)}><Ic d={P.up} s={14} /></button>
                    <button type="button" className="mv" aria-label={`Move ${BLOCKS[b.id]} down`} disabled={i === p.blocks.length - 1 || locked} onClick={() => move(i, 1)}><Ic d={P.down} s={14} /></button>
                  </li>
                ),
              )}
              <li className="lock"><b>Agent card</b><span>always in</span></li>
            </ul>
            {p.kind === 'proposal' && (
              <>
                <h3 className="sl-e2">The angle</h3>
                <div className="chips">{['Lifestyle', 'Investment', 'Prestige', 'Safety', 'Exit'].map((a) => <button key={a} type="button" className="wchip" disabled={locked} aria-pressed={p.angle === a} onClick={() => void patch({ angle: a })}>{a}</button>)}</div>
              </>
            )}
            <h3 className="sl-e2">The tone</h3>
            <div className="chips">{['Warm', 'Plain', 'Formal'].map((a) => <button key={a} type="button" className="wchip" disabled={locked} aria-pressed={p.tone === a} onClick={() => void patch({ tone: a })}>{a}</button>)}</div>
            {p.kind === 'offer' && (
              <label className="fld" style={{ marginTop: 16 }}>It stands until<input type="date" min={min} value={p.until ?? ''} disabled={locked} onChange={(e) => e.target.value && void patch({ until: e.target.value })} /></label>
            )}
            {p.buyer.limit != null && (
              <label className="sl-one"><input type="checkbox" disabled={locked} checked={!p.hidden.includes('limit')} onChange={(e) => void patch({ hidden: e.target.checked ? p.hidden.filter((x) => x !== 'limit') : [...p.hidden, 'limit'] })} /><b>Show the limit on the price line</b></label>
            )}
            <span style={{ flex: 1 }} />
            <CheckBox c={d.check} />
            {locked ? (
              <Link className="cta full" to={'/studio/piece/' + id}>It waits for the CEO’s OK</Link>
            ) : (
              <button type="button" className="cta full" onClick={() => nav('/studio/send/' + id)}>Check and send <Ic d={P.arrow} s={18} /></button>
            )}
            <p className="sl-n" style={{ textAlign: 'center' }}>Nothing is sent yet. The engine’s numbers are locked.</p>
          </section>
        </div>
      </div>
    </Frame>
  );
}

const pageUrl = (t: string) => `${window.location.origin}/p/${t}`;
const letter = (p: Piece) => {
  const h = p.homes[0];
  const hi = p.buyer.id ? `Hi ${p.buyer.first}, ` : 'Hi, ';
  const what = p.kind === 'offer' ? `here is the owner’s price for ${h.short}.` : p.homes.length > 1 ? `here are the ${['two', 'three', 'four'][p.homes.length - 2]} homes, side by side.` : `here is ${h.short}${p.viewing && /^\d/.test(p.viewing) ? ' before we meet at ' + p.viewing : ''}.`;
  const rest = p.kind === 'offer' ? 'The page has the fees, the dates and the steps. You can reply on it.' : 'The page opens on your phone: the price, the fees, and what is around it.';
  return `${hi}${what}\n\n${rest}\n\n${p.agent.first}`;
};
export function Send() {
  const { id = '' } = useParams();
  const { portal } = usePortal();
  const { d, problem, load } = usePiece(id);
  const [way, setWay] = useState<'whatsapp' | 'email' | 'link'>('whatsapp');
  const [text, setText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [view, setView] = useState(0);
  if (!d) return <Gone t={problem} />;
  const p = d.piece.data;
  const msg = text ?? letter(p);
  const needOk = p.kind === 'offer' && portal.me.role !== 'ceo';
  const who = p.buyer.id ? p.buyer.first : 'a buyer';
  const go = async () => {
    // The window has to open with the click, or the browser stops it.
    const w = !needOk && way !== 'link' ? window.open('', '_blank') : null;
    setBusy(true);
    try {
      const r = await api<{ token?: string; waiting?: boolean }>(`/pieces/${id}/send`, { body: { channel: way } });
      refresh();
      await load();
      if (r.waiting) {
        w?.close();
        say('It stands in the CEO’s queue.');
      } else if (r.token) {
        const url = pageUrl(r.token);
        const all = msg + '\n\n' + url;
        setSent(url);
        if (way === 'link') say((await copyText(url)) ? 'The link is copied.' : 'The link is below.');
        else if (w) {
          w.opener = null;
          w.location.href = way === 'whatsapp' ? 'https://wa.me/?text=' + encodeURIComponent(all) : `mailto:?subject=${encodeURIComponent(d.piece.title)}&body=${encodeURIComponent(all)}`;
        }
      }
    } catch (e) {
      w?.close();
      say(e instanceof Error ? e.message : 'It was not sent.');
    }
    setBusy(false);
  };
  const waiting = d.piece.status === 'waiting_ok';
  return (
    <Frame mood="studio" title="Send">
      <div className="st3 sl">
        <Head back={'/studio/edit/' + id} trail={<Trail d={d} more="Send" />}><Steps at={3} sent={!!sent} /></Head>
        <div className="sl-send">
          <section className="wb-p sl-pad">
            <div className="sl-eh"><h2 className="sl-e">The check</h2><span>ran by itself</span></div>
            <CheckBox c={d.check} />
            <h3 className="sl-e2">Frozen when you send</h3>
            <ul className="sl-list">
              <li><span>Atlas Engine</span><b>data to {day(p.data_as_of)}</b></li>
              <li><span>The price{p.homes.length > 1 ? 's' : ''}</span><b>{p.homes.map((h) => (h.price ? (h.price / 1e6).toFixed(2) + 'M' : '—')).join(' · ')}</b></li>
              <li><span>The sums</span><b>sample rate, 4.5%</b></li>
            </ul>
            <p className="sl-n">After sending, the piece stays as it went. A change is a new send.</p>
          </section>
          <section className="wb-p sl-canvas">
            <div className="sl-eh"><h2 className="sl-e">What goes</h2><Link className="lnk" to={`/studio/print/${id}`} target="_blank">Open as a PDF</Link></div>
            <Phone bar={<Bar p={p} />}><PageView piece={p} view={view} onView={setView} /></Phone>
          </section>
          <section className="wb-p sl-pad sl-b3">
            {sent || waiting ? (
              <>
                <div className="sl-done"><Ic d={P.tick} s={26} /><b className="disp">{waiting ? 'Waiting for the CEO’s OK' : way === 'link' ? 'The link is ready' : `Ready in your ${way === 'whatsapp' ? 'WhatsApp' : 'mail'}`}</b><p>{waiting ? 'Once it is given, the page is made and you can send it.' : way === 'link' ? 'Paste it where you want. It opens on any phone, without a login.' : `Press send there. The page is live for ${who}.`}</p></div>
                {sent && <div className="sl-url"><input readOnly value={sent} aria-label="The link" onFocus={(e) => e.target.select()} /><button type="button" className="btn sm" onClick={async () => say((await copyText(sent)) ? 'The link is copied.' : 'The browser did not let me copy.')}>Copy</button></div>}
                {sent && <a className="btn" href={sent + '?look=1'} target="_blank" rel="noopener noreferrer">See the page</a>}
                <Link className="cta full" to={'/studio/piece/' + id}>Follow it <Ic d={P.arrow} s={18} /></Link>
                {p.buyer.id && <Link className="btn" to={'/studio/create?buyer=' + p.buyer.id}>Make another for {p.buyer.first}</Link>}
                <Link className="btn" to="/studio">Back to the workbench</Link>
              </>
            ) : (
              <>
                <div className="sl-eh"><h2 className="sl-e">How it goes</h2></div>
                <div className="chips">{([['whatsapp', 'WhatsApp'], ['email', 'Email'], ['link', 'Copy the link']] as const).map(([k, l]) => <button key={k} type="button" className="wchip" aria-pressed={way === k} onClick={() => setWay(k)}>{l}</button>)}</div>
                {way !== 'link' && <label className="fld" style={{ marginTop: 14 }}>The message<textarea rows={9} value={msg} onChange={(e) => setText(e.target.value)} /></label>}
                {way !== 'link' && <p className="sl-n">The link to the page is added at the end.</p>}
                <ul className="sl-list">
                  <li><span>Tells you when it is opened</span><b>the page says so</b></li>
                  <li><span>The CEO’s OK</span><b>{p.kind === 'offer' ? (needOk ? 'needed for a price offer' : 'yours, by sending it') : 'not needed'}</b></li>
                </ul>
                <span style={{ flex: 1 }} />
                {d.check.hold[0] && <p className="msg bad">{d.check.hold[0]}</p>}
                <button type="button" className="cta full" disabled={busy || !!d.check.hold.length} onClick={() => void go()}>{busy ? 'One moment…' : needOk ? 'Ask for the CEO’s OK' : way === 'link' ? 'Make the link' : `Open in ${way === 'whatsapp' ? 'WhatsApp' : 'your mail'}`} <Ic d={P.arrow} s={18} /></button>
                <p className="sl-n" style={{ textAlign: 'center' }}>You press send yourself. Atlas sends nothing alone.</p>
              </>
            )}
          </section>
        </div>
      </div>
    </Frame>
  );
}

// The agent's side of a piece: what was read, what was asked, what waits.
export function PiecePage() {
  const { id = '' } = useParams();
  const { portal } = usePortal();
  const nav = useNavigate();
  const { d, problem, load } = usePiece(id);
  const [text, setText] = useState('');
  const [view, setView] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => document.visibilityState === 'visible' && void load(), 20000);
    return () => window.clearInterval(t);
  }, [load]);
  if (!d) return <Gone t={problem} />;
  const p = d.piece.data;
  const v = d.versions[0];
  const url = v ? pageUrl(v.share_token) : null;
  const act = async (path: string, body: Record<string, unknown>, msg: string) => {
    try {
      const r = await api<{ token?: string }>(`/pieces/${id}/${path}`, { body });
      refresh();
      await load();
      say(msg);
      return r;
    } catch (e) {
      say(e instanceof Error ? e.message : 'It did not go through.');
      return null;
    }
  };
  const done = new Set(d.events.filter((e) => e.kind === 'agent_answer').map((e) => Number(e.data?.to)));
  const open = d.events.filter((e) => ['question', 'reply', 'viewing', 'changed', 'answered'].includes(e.kind) && !done.has(e.id)).reverse();
  const q = open[0];
  const read = new Set(d.events.filter((e) => e.kind === 'read').map((e) => e.data?.part));
  const parts = ['note', ...p.blocks.filter((b) => b.on && b.link).map((b) => b.id), 'agent', 'ask'];
  const waiting = d.piece.status === 'waiting_ok';
  const opened = d.events.filter((e) => e.kind === 'opened');
  return (
    <Frame mood="studio" title={d.piece.title}>
      <div className="st3 sl">
        <Head trail={<Trail d={d} />}>
          {v && <span className="sl-pill">Sent {when(v.frozen_at)}</span>}
          {opened.length > 0 && <span className="sl-pill good">Opened {opened.length}×</span>}
          {waiting && <span className="sl-pill">Waits for the CEO’s OK</span>}
          {!v && !waiting && <span className="sl-pill">Draft</span>}
        </Head>
        <div className="sl-piece">
          <section className="wb-p sl-canvas">
            <div className="sl-eh"><h2 className="sl-e">{v ? 'The page, as it went' : 'The draft'}</h2><span>{v ? 'version ' + v.version : ''}</span></div>
            <Phone bar={<Bar p={p} />}><PageView piece={p} view={view} onView={setView} /></Phone>
          </section>
          <section className="wb-p sl-pad">
            <div className="sl-eh"><h2 className="sl-e">What was read</h2><span>{v ? `${parts.filter((x) => read.has(x)).length} of ${parts.length} parts` : 'not sent yet'}</span></div>
            <ul className="sl-read">{parts.map((x) => <li key={x} className={read.has(x) ? 'y' : ''}><i />{x === 'note' ? 'Cover note' : x === 'agent' ? 'Agent card' : x === 'ask' ? 'Ask box' : BLOCKS[x as BlockId]}</li>)}</ul>
            <h3 className="sl-e2">Everything that happened</h3>
            <ul className="sl-log">{d.events.filter((e) => evText(e)).map((e) => <li key={e.id}><span>{when(e.at)}</span><b>{evText(e)}</b></li>)}</ul>
          </section>
          <section className="wb-p sl-pad sl-b3">
            {waiting ? (
              portal.me.role === 'ceo' ? (
                <>
                  <h2 className="sl-e">Your OK</h2>
                  <div className="sl-done warn"><b className="disp">{d.approval?.asked_by} asks to send this price offer</b><p>{p.homes[0].name}, {p.homes[0].price ? 'AED ' + (p.homes[0].price / 1e6).toFixed(2) + 'M' : ''}, until {day(p.until)}. It goes to {p.buyer.name}.</p></div>
                  <label className="fld">A word back, if you send it back<textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} /></label>
                  <button type="button" className="cta full" onClick={() => void act('ok', {}, 'OK given. The page is live and the agent can send it.')}>Give the OK <Ic d={P.tick} s={18} /></button>
                  <button type="button" className="btn" onClick={() => void act('ok', { back: true, note: text }, 'Sent back to the agent.')}>Send it back</button>
                </>
              ) : (
                <>
                  <h2 className="sl-e">The CEO’s OK</h2>
                  <div className="sl-done warn"><b className="disp">It stands in the queue</b><p>A price offer goes out once the CEO says OK. You can take it back to change it.</p></div>
                  <button type="button" className="btn" onClick={() => void act('back', {}, 'Taken back. It is a draft again.').then((r) => r && nav('/studio/edit/' + id))}>Take it back</button>
                </>
              )
            ) : (
              <>
                <h2 className="sl-e">Waiting for you</h2>
                {q ? (
                  <>
                    <div className="sl-q"><small>{when(q.at)}</small><b className="disp">“{q.data?.text}”</b></div>
                    <label className="fld">Your answer<textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Hi ${p.buyer.first || 'there'}, `} /></label>
                    <button type="button" className="cta full" disabled={!text.trim()} onClick={() => { const t = text; window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); void act('answer', { to: q.id, text: t }, 'Written down as answered.').then(() => setText('')); }}>Answer on WhatsApp <Ic d={P.arrow} s={18} /></button>
                    {open.length > 1 && <p className="sl-n">{open.length - 1} more after this one.</p>}
                  </>
                ) : (
                  <p className="sl-n">{v ? (opened.length ? 'Nothing waits. The next question or reply shows here.' : 'Not opened yet. You see it here when it is.') : 'Send it first. Then you see here who opened it and what was asked.'}</p>
                )}
                <span style={{ flex: 1 }} />
                {url && v.share_open && <div className="sl-url"><input readOnly value={url} aria-label="The link" onFocus={(e) => e.target.select()} /><button type="button" className="btn sm" onClick={async () => say((await copyText(url)) ? 'The link is copied.' : 'The browser did not let me copy.')}>Copy</button></div>}
                {url && v.share_open && <a className="btn" href={url + '?look=1'} target="_blank" rel="noopener noreferrer">See the page</a>}
                <Link className="btn" to={'/studio/edit/' + id}>{v ? 'Change it and send a new version' : 'Go on with the draft'}</Link>
                {v && <button type="button" className="btn" onClick={() => void act('stop', { open: !v.share_open }, v.share_open ? 'The page is closed. The link no longer opens.' : 'The page is open again.')}>{v.share_open ? 'Stop sharing' : 'Open the page again'}</button>}
              </>
            )}
          </section>
        </div>
      </div>
    </Frame>
  );
}

// The same page as paper: every home after the other, then the browser's own "Save as PDF".
export function Print() {
  const { id = '' } = useParams();
  const [q] = useSearchParams();
  const { d, problem } = usePiece(id);
  useEffect(() => {
    if (!d) return;
    document.title = d.piece.title;
    document.body.classList.add('printing');
    const t = q.get('ask') === '0' ? 0 : window.setTimeout(() => window.print(), 1600);
    return () => {
      window.clearTimeout(t);
      document.body.classList.remove('printing');
    };
  }, [d, q]);
  if (!d) return <Gone t={problem} />;
  const p = d.piece.data;
  return (
    <div className="print">
      <button className="btn pri noprint" type="button" onClick={() => window.print()}>Print, or save as a PDF</button>
      {p.homes.map((h, i) => <PageView key={h.key} piece={i ? { ...p, blocks: p.blocks.filter((b) => !['brief', 'compare', 'offer', 'market'].includes(b.id)) } : p} view={i} form="pdf" wide />)}
    </div>
  );
}
