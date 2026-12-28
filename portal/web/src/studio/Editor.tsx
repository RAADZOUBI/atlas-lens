import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { aed, costs } from '../../../shared/calc';
import { meterIn, meterStop } from '../../../shared/meters';
import { BLOCKS, type BlockId, type Piece } from '../../../shared/piece';
import { api, day } from '../lib/api';
import { usePortal } from '../lib/portal';
import { copyText, onRefresh, refresh, say, useStudio, type PieceRow } from '../lib/store';
import { evText, when } from './events';
import { Frame, Wait } from '../shell/Frame';
import { Head, Ic, P, PageView, Phone, Steps } from './kit';
import './look.css';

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
export const Bar = ({ p }: { p: Piece }) => (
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
              <Link className="cta full" to={'/studio/send/' + id}>It waits for the CEO’s OK</Link>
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

export const pageUrl = (t: string) => `${window.location.origin}/p/${t}`;
type Tone = 'Warm' | 'Plain' | 'Formal';
export const letter = (p: Piece, tone: Tone, short = false) => {
  const h = p.homes[0], first = p.buyer.id ? p.buyer.first : '', meet = p.viewing && /^\d/.test(p.viewing) ? p.viewing : null;
  const hi = tone === 'Formal' ? `Dear ${p.buyer.id ? p.buyer.name : 'Sir or Madam'},\n\n` : first ? `Hi ${first}, ` : 'Hi, ';
  const what = p.kind === 'offer' ? `here is the owner’s price for ${h.short}, with what it costs you.` : p.homes.length > 1 ? `here are the ${['two', 'three', 'four'][p.homes.length - 2]} homes, side by side.` : `here is ${h.short}${meet ? ' before we meet at ' + meet : ''}.`;
  const Cap = (t: string) => (tone === 'Formal' ? t[0].toUpperCase() + t.slice(1) : t);
  const rest = p.kind === 'offer' ? `${p.until ? `It stands until ${day(p.until)}. ` : ''}If the price is the problem, reply on the page and I take it to the owner.` : tone === 'Formal' ? 'The page gives the price, the fees and the surroundings, each figure with its source.' : 'The page opens on your phone: the price, the fees, and what is around it.';
  const end = tone === 'Warm' ? (meet ? 'See you at the viewing. ' : 'Tell me what you think. ') : tone === 'Formal' ? 'With kind regards,\n' : '';
  return short ? `${hi}${Cap(what)}\n\n${p.agent.first}` : `${hi}${Cap(what)}\n\n${rest}\n\n${end}${tone === 'Formal' ? p.agent.name : p.agent.first}`;
};
const mil = (n: number | null | undefined) => aed(n ?? null).replace('AED ', '');
// The numbers that freeze: what the buyer was told, and as of when.
function Frozen({ p }: { p: Piece }) {
  const h = p.homes[0], to = 'to ' + day(p.data_as_of), on = day(p.made_on), start = h.price ? costs(h.price, 20, 25, { offPlan: !!h.off_plan }).start : null;
  const t: [string, string, string][] = p.homes.length > 1 ? p.homes.flatMap((x): [string, string, string][] => [[mil(x.price), `${x.short}${x.ours ? ', asked' : ', typical sale'}`, on], [x.rating ? `${x.rating} ${x.outlook ?? ''}`.trim() : '—', `${x.short}, Outlook`, to]])
    : p.kind === 'offer' ? [[mil(h.price), 'the owner’s price', on], [day(p.until), 'it stands until', 'set by you'], [mil(h.price ? h.price * 0.1 : null), 'deposit, 10%', on], [mil(start), 'to start, in cash', 'at a sample rate'], [mil(h.fair), 'fair price', to], [h.risk ?? '—', 'risk', to]]
    : [[h.rating ? `${h.rating} ${h.outlook ?? ''}`.trim() : '—', 'Atlas Outlook', to], [mil(h.fair), 'fair price', to], [h.odds_3y != null ? `${h.odds_3y} of 100` : '—', 'like it beat their area', to], [mil(h.price), h.ours ? 'the owner asks' : 'a typical sale', on], [mil(start), 'to start, in cash', 'at a sample rate'], [h.match?.score != null ? String(h.match.score) : '—', 'Life Match', 'DEMO']];
  return <div className="l2-fz">{t.map(([v, n, d], i) => <div key={i}><b style={{ fontSize: v.length > 9 ? 17 : undefined }}>{v}</b><span title={n} style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{n}</span><small>{d}</small></div>)}</div>;
}
const WARN = 'M12 4l9 16H3zM12 10v4M12 17v.5';
export function Send() {
  const { id = '' } = useParams(), nav = useNavigate(), { portal } = usePortal(), { data } = useStudio(), { d, problem, load } = usePiece(id);
  const [way, setWay] = useState<'whatsapp' | 'email' | 'link'>('whatsapp'), [text, setText] = useState<string | null>(null), [tone, setTone] = useState<Tone | null>(null), [short, setShort] = useState(false), [busy, setBusy] = useState(false), [sent, setSent] = useState<string | null>(null), [view, setView] = useState(0), [note, setNote] = useState('');
  if (!d) return <Gone t={problem} />;
  const p = d.piece.data, ceo = portal.me.role === 'ceo', t = tone ?? (p.tone as Tone), msg = text ?? letter(p, t, short), needOk = p.kind === 'offer' && !ceo, who = p.buyer.id ? p.buyer.first : 'a buyer', b = data?.buyers.find((x) => x.id === p.buyer.id) ?? null, tel = (b?.phone ?? '').replace(/\D/g, '');
  const waiting = d.piece.status === 'waiting_ok', back = d.approval?.status === 'sent_back' && d.piece.status === 'draft', v = d.versions[0], okd = p.kind === 'offer' && !ceo && d.piece.status === 'sent' && !!v, done = !!sent, hold = d.check.hold, h = p.homes[0], url = sent ?? (okd ? pageUrl(v.share_token) : null);
  const out = async (u: string, w: Window | null) => { const all = msg + '\n\n' + u; if (way === 'link') return say((await copyText(u)) ? 'The link is copied.' : 'The link is below.'); if (w) { w.opener = null; w.location.href = way === 'whatsapp' ? `https://wa.me/${tel}?text=${encodeURIComponent(all)}` : `mailto:${b?.email ?? ''}?subject=${encodeURIComponent(d.piece.title)}&body=${encodeURIComponent(all)}`; } };
  const go = async () => {
    const meter = meterIn(msg);
    if (meter) return say(meterStop(meter));
    // The window has to open with the click, or the browser stops it.
    const w = !needOk || okd ? (way !== 'link' ? window.open('', '_blank') : null) : null;
    if (okd && url) { setSent(url); return void out(url, w); }
    setBusy(true);
    try { const r = await api<{ token?: string; waiting?: boolean }>(`/pieces/${id}/send`, { body: { channel: way } }); refresh(); await load(); if (r.waiting) { w?.close(); say('It stands in the CEO’s queue.'); } else if (r.token) { setSent(pageUrl(r.token)); await out(pageUrl(r.token), w); } } catch (e) { w?.close(); say(e instanceof Error ? e.message : 'It was not sent.'); }
    setBusy(false);
  };
  const act = async (path: string, body: Record<string, unknown>, ok: string) => { setBusy(true); try { await api(`/pieces/${id}/${path}`, { body }); refresh(); await load(); say(ok); return true; } catch (e) { say(e instanceof Error ? e.message : 'It did not go through.'); return false; } finally { setBusy(false); } };
  const face = b?.photo ? '/' + b.photo.replace(/^\//, '') : null, Face = ({ cls = '' }: { cls?: string }) => <>{face ? <img src={face} alt="" style={{ objectPosition: '50% 14%' }} className={cls} /> : <i>{p.buyer.id ? p.buyer.name.split(' ').map((x) => x[0]).join('').slice(0, 2) : <Ic d={P.house} s={22} />}</i>}</>;
  const pic = h.picture ? <img src={h.picture.src} alt="" /> : null, link = <div className="lk">{h.picture && <em>{h.picture.label}</em>}{pic}<p><b>{p.homes.length > 1 ? p.homes.map((x) => x.short).join(', ') : h.name}</b>{p.kind === 'offer' ? 'The owner’s price, opens on the phone' : `${p.buyer.id ? who + '’s page' : 'The page'}, opens on the phone`}</p></div>;
  const at = d.events.find((e) => e.kind === (waiting ? 'ok_asked' : 'sent_back'))?.at;
  return (
    <Frame mood="studio" title="Send">
      <div className="st3 sl l2 tl">
        <Head back={waiting && !ceo ? '/studio/library' : '/studio/edit/' + id} trail={<Trail d={d} more="Send" />}><span className={'sl-saved'}>{done ? 'Sent' : waiting ? 'Waiting for the CEO’s OK' : back ? 'Sent back' : v ? `Version ${v.version} is out` : 'Saved as a draft'}</span><Steps at={3} sent={done} /></Head>
        <div className="l2-main se">
          <section className="wb-p l2-c l2-ck" aria-label="The check">
            <div className="l2-h"><h2>The check</h2><span>ran by itself</span></div>
            <div className={'l2-rule' + (hold.length ? ' bad' : d.check.note.length ? '' : ' ok')} role="status"><Ic d={hold.length || d.check.note.length ? WARN : P.tick} s={20} /><p><b>{hold.length ? 'Held until this is fixed' : done ? 'Sent as checked' : d.check.note.length ? 'One rule to confirm' : 'All clear'}</b>{(hold.length ? hold : d.check.note).join(' ') || 'Nothing holds it back.'}</p></div>
            <div className="l2-oks">{d.check.ok.map((x) => <div key={x} style={{ height: 'auto', minHeight: 32, padding: '3px 0', boxSizing: 'border-box' }}><i><Ic d={P.tick} s={11} /></i><b style={{ fontWeight: 500, lineHeight: '19px' }}>{x}</b></div>)}</div>
            <div className="l2-sub" style={{ marginTop: 18 }}><span>{done ? 'Frozen' : 'Frozen when it goes'}</span><em>{day(p.made_on)}</em></div>
            <Frozen p={p} />
            <p className="note" style={{ margin: 'auto 0 0', paddingTop: 14, fontSize: 13, color: 'var(--dim)' }}>After sending, the piece stays as it went. A change is a new send.</p>
          </section>
          <section className="wb-p l2-c l2-out" aria-label="What goes">
            <div className="l2-h"><h2>What {who === 'a buyer' ? 'goes' : who + (done ? ' got' : ' gets')}</h2><span>exactly as it opens</span></div>
            <div className="l2-two"><Phone bar={<Bar p={p} />}><PageView piece={p} view={view} onView={setView} /></Phone><div className="l2-pap" tabIndex={0} role="region" aria-label="The same as a PDF"><PageView piece={p} view={view} form="pdf" wide /></div></div>
            <div className="l2-sws"><div className="l2-sw"><b>The page</b><small>opens on the phone, no login</small></div><div className="l2-sw"><b>The full file</b><Link className="lnk" to={`/studio/print/${id}`} target="_blank">Save it as a PDF</Link></div></div>
          </section>
          <section className="wb-p l2-c l2-how" aria-label="How it goes">
            {done ? <>
              <div className="l2-to done"><Face /><div><h2>{p.buyer.id ? `Ready for ${p.buyer.name}` : 'The link is ready'}</h2><p>{way === 'link' ? 'Paste it where you want.' : `Press send in your ${way === 'whatsapp' ? 'WhatsApp' : 'mail'}. The page is live.`}</p></div></div>
              <div className="l2-msg">{link}<div className="tx" style={{ whiteSpace: 'pre-line' }}>{msg}</div></div>
              <div className="l3-fs"><div><Ic d={P.tick} s={14} /><b>Logged</b><span>in the Deal Room and on the buyer’s page</span></div><div><Ic d={P.tick} s={14} /><b>You are told</b><span>when it is opened, read or answered</span></div><div><Ic d={P.tick} s={14} /><b>Frozen</b><span>{v ? 'version ' + v.version : 'as it went'}</span></div></div>
              <div className="sl-url" style={{ marginTop: 14 }}><input readOnly value={url ?? ''} aria-label="The link" onFocus={(e) => e.target.select()} /><button type="button" className="btn sm" onClick={async () => say((await copyText(url ?? '')) ? 'The link is copied.' : 'The browser did not let me copy.')}>Copy</button></div>
              <div className="l2-foot"><button type="button" className="cta full" onClick={() => nav('/studio/piece/' + id)}>Follow it <Ic d={P.arrow} s={18} /></button><div className="l3-two" style={{ margin: '9px 0 0' }}><a className="btn" style={{ justifyContent: 'center' }} href={(url ?? '') + '?look=1'} target="_blank" rel="noopener noreferrer">See the page</a><Link className="btn" style={{ justifyContent: 'center' }} to={p.buyer.id ? '/studio/create?buyer=' + p.buyer.id : '/studio'}>{p.buyer.id ? `Another for ${p.buyer.first}` : 'The workbench'}</Link></div></div>
            </> : waiting ? (ceo ? <>
              <div className="l2-to raed"><i>{portal.me.name[0]}</i><div><h2>{d.approval?.asked_by} asks for your OK</h2><p>{at ? 'Since ' + when(at) + '. ' : ''}{p.buyer.id ? p.buyer.first + ' has not got it yet.' : 'It has not gone out.'}</p></div></div>
              <div className="l3-dk">{pic}<div><b>{d.piece.title}</b><p>{h.name}, {aed(h.price)}{p.until ? `, until ${day(p.until)}` : ''}</p></div></div>
              <label className="fld" style={{ marginTop: 18 }}>If you send it back, say why<textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ask the owner for more days" /></label>
              <div className="l2-foot"><button type="button" className="cta full" disabled={busy} onClick={() => void act('ok', {}, 'OK given. The agent can send it now.').then((r) => r && nav('/studio/piece/' + id))}>Give the OK <Ic d={P.tick} s={18} /></button><button type="button" className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: 9 }} disabled={busy || !note.trim()} onClick={() => void act('ok', { back: true, note }, 'Sent back with your note.').then((r) => r && nav('/studio/library'))}>Send it back</button></div>
            </> : <>
              <div className="l2-to raed"><i>CEO</i><div><h2>With the CEO, for the OK</h2><p>{at ? 'Since ' + when(at) + '. ' : ''}{p.buyer.id ? p.buyer.first : 'The buyer'} has not got it yet.</p></div></div>
              <div className="l3-dk">{pic}<div><b>{d.piece.title}</b><p>{d.piece.owner} · {aed(h.price)}{p.until ? ` · until ${day(p.until)}` : ''}</p></div></div>
              <div className="l2-sub" style={{ marginTop: 20 }}><span>What happens next</span></div>
              <div className="l3-nx"><div><Ic d={P.tick} s={16} /><p><b>The CEO says OK</b>The page goes live, you get an alert, and you send it from here.</p></div><div><Ic d={P.undo} s={16} /><p><b>The CEO sends it back</b>You get the note, and it is a draft again.</p></div></div>
              <div className="l2-foot"><button type="button" className="btn" style={{ width: '100%', justifyContent: 'center' }} disabled={busy} onClick={() => void act('back', {}, 'Taken back. It is a draft again.')}>Take it back</button><p className="sl-n c" style={{ textAlign: 'center' }}>You can leave this page. You are told when it is answered.</p></div>
            </>) : <>
              {back && <><div className="l2-to raed l3back"><i>CEO<u><Ic d={P.undo} s={13} /></u></i><div><h2>The CEO sent it back</h2><p>{at ? when(at) + '. ' : ''}{p.buyer.id ? p.buyer.first : 'The buyer'} did not get anything.</p></div></div>{d.approval?.note && <blockquote className="l3-q">{d.approval.note}</blockquote>}<p className="l3-info">Change it in the draft, then ask again. Everything else stays as it was.</p><Link className="btn" style={{ justifyContent: 'center' }} to={'/studio/edit/' + id}>Open the draft</Link></>}
              {!back && <><div className="l2-to"><Face /><div><h2>To {p.buyer.id ? p.buyer.name : 'anyone'}</h2><p>{way === 'whatsapp' ? (tel ? b?.phone : 'no number in the Desk: pick the chat yourself') : way === 'email' ? b?.email ?? 'no address in the Desk: type it yourself' : 'you paste the link yourself'}</p></div></div>
                <div className="chips tight">{([['whatsapp', 'WhatsApp'], ['email', 'Email'], ['link', 'Copy the link']] as const).map(([k, l]) => <button key={k} type="button" className="wchip" aria-pressed={way === k} onClick={() => setWay(k)}>{l}</button>)}</div>
                <div className={'l2-msg' + (way === 'email' ? ' em' : way === 'link' ? ' only' : '')}>{way === 'email' && <div className="sj"><small>Subject</small><b>{d.piece.title}</b></div>}{link}{way !== 'link' && <textarea aria-label="The message" value={msg} onChange={(e) => setText(e.target.value)} />}</div>
                {way !== 'link' && <div className="l2-tl"><button className="wchip sm" type="button" onClick={() => { setText(null); setShort(false); }}>Rewrite</button><button className="wchip sm" type="button" aria-pressed={short} onClick={() => { setText(null); setShort(!short); }}>Shorter</button><select className="l2-sel" aria-label="Tone" value={t} onChange={(e) => { setText(null); setTone(e.target.value as Tone); }}>{['Warm', 'Plain', 'Formal'].map((x) => <option key={x} value={x}>Tone: {x}</option>)}</select></div>}</>}
              {needOk && !okd && <div className="l3-ok" style={{ marginTop: 14 }}><i>CEO</i><p><b>The CEO’s OK</b>needed for a price offer</p></div>}
              <div className="l2-foot">{hold[0] && <p className="msg bad">{hold[0]}</p>}<button type="button" className="cta full" disabled={busy || !!hold.length} onClick={() => void go()}>{busy ? 'One moment…' : needOk && !okd ? 'Send for the CEO’s OK' : way === 'link' ? 'Make the link' : p.buyer.id ? `Send to ${p.buyer.first}` : `Open ${way === 'whatsapp' ? 'WhatsApp' : 'your mail'}`} <Ic d={P.arrow} s={18} /></button><p className="sl-n c" style={{ textAlign: 'center' }}>{needOk && !okd ? 'It waits in the Desk. Nothing goes to the buyer before the OK.' : 'It opens your own app with the words in. You press send there.'}</p></div>
            </>}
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
  useEffect(() => onRefresh(() => void load()), [load]);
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
                    <button type="button" className="cta full" disabled={!text.trim()} onClick={() => { const t = text, meter = meterIn(t); if (meter) return say(meterStop(meter)); window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); void act('answer', { to: q.id, text: t }, 'Written down as answered.').then(() => setText('')); }}>Answer on WhatsApp <Ic d={P.arrow} s={18} /></button>
                    {open.length > 1 && <p className="sl-n">{open.length - 1} more after this one.</p>}
                  </>
                ) : (
                  <p className="sl-n">{v ? (opened.length ? 'Nothing waits. The next question or reply shows here.' : 'Not opened yet. You see it here when it is.') : 'Send it first. Then you see here who opened it and what was asked.'}</p>
                )}
                <span style={{ flex: 1 }} />
                {url && v.share_open && <div className="sl-url"><input readOnly value={url} aria-label="The link" onFocus={(e) => e.target.select()} /><button type="button" className="btn sm" onClick={async () => say((await copyText(url)) ? 'The link is copied.' : 'The browser did not let me copy.')}>Copy</button></div>}
                {url && v.share_open && <a className="btn" href={url + '?look=1'} target="_blank" rel="noopener noreferrer">See the page</a>}
                {v && p.kind === 'offer' && !opened.length && <Link className="cta full" to={'/studio/send/' + id}>Send it to {p.buyer.first || 'the buyer'} <Ic d={P.arrow} s={18} /></Link>}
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
