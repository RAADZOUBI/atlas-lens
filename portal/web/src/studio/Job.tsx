import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { aed } from '../../../shared/calc';
import { meterIn, meterStop } from '../../../shared/meters';
import type { Piece } from '../../../shared/piece';
import { cnt, first, home, JOB_WORD, person, reload, useDesk, when } from '../desk/data';
import { api } from '../lib/api';
import { refresh, say, useStudio, type PieceRow } from '../lib/store';
import { Frame, Wait } from '../shell/Frame';
import { Bar, letter, pageUrl, type Full } from './Editor';
import { Head, Ic, P, PageView, Phone } from './kit';
import './look.css';

// A job from the CEO: one home, and the buyers to show it to. Studio fills one proposal for each buyer, from that buyer's own
// brief. The agent reads them side by side, and sends them one after the other from his own WhatsApp.

type Made = { id: string; status: string; piece: Piece; token: string | null };
export function JobPage() {
  const { id = '' } = useParams(), { d, problem } = useDesk(), { data } = useStudio();
  const [pv, setPv] = useState<Record<string, Piece | string>>({}), [made, setMade] = useState<Record<string, Made>>({}), [at, setAt] = useState(''), [text, setText] = useState<Record<string, string>>({}), [busy, setBusy] = useState('');
  const t = d?.tasks.find((x) => x.id === id), job = t?.job ?? null, ids = job?.buyers ?? [];
  const rows = data && job ? ids.map((b) => data.pieces.find((p) => p.buyer_id === b && p.building_keys.includes(job.building_key) && ['proposal', 'comparison'].includes(p.kind) && p.status !== 'put_away')) : [];
  const key = rows.map((p) => (p ? p.id + p.status + p.updated_at : '-')).join();
  useEffect(() => {
    if (!job || !data) return;
    let on = true;
    ids.forEach((b, i) => {
      const r = rows[i] as PieceRow | undefined;
      if (r) void api<Full>('/pieces/' + r.id).then((f) => on && setMade((o) => ({ ...o, [b]: { id: r.id, status: f.piece.status, piece: f.piece.data, token: f.versions[0]?.share_token ?? null } })), () => {});
      else void api<{ piece: Piece }>('/pieces/preview', { body: { kind: 'proposal', buyer: b, homes: [job.building_key] } }).then((x) => on && setPv((o) => ({ ...o, [b]: x.piece })), (e) => on && setPv((o) => ({ ...o, [b]: e instanceof Error ? e.message : 'No preview.' })));
    });
    return () => { on = false; };
  }, [id, key, !!data, !!job]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d || !data) return <Frame mood="studio" title="A job"><Wait title={problem ? 'It did not open' : undefined}>{problem ?? 'Opening the job…'}</Wait></Frame>;
  if (!t || !job) return <Frame mood="studio" title="A job"><Wait title="Not here">This job belongs to someone else, or it was taken back. <Link to="/studio">Back to the workbench</Link></Wait></Frame>;

  const h = home(d, job.building_key), l = d.listings.find((x) => x.id === job.listing_id), giver = d.people.find((p) => p.role === 'ceo');
  const who = ids.map((b) => { const x = data.buyers.find((q) => q.id === b), m = made[b], p = m?.piece ?? (typeof pv[b] === 'object' ? (pv[b] as Piece) : null); return { id: b, x, m, p, bad: typeof pv[b] === 'string' && !m ? (pv[b] as string) : null, sent: !!m?.token, state: job.state?.[b] ?? 'none' }; });
  const all = who.every((w) => w.m), out = who.filter((w) => w.sent).length, now = who.find((w) => w.id === at) ?? who.find((w) => !w.sent) ?? who[0];
  const make = async () => {
    setBusy('make');
    try { for (const w of who.filter((y) => !y.m)) await api('/pieces', { body: { kind: 'proposal', buyer: w.id, homes: [job.building_key] } }); refresh(); await reload(); say(`${who.length === 1 ? 'The proposal is' : `All ${who.length} proposals are`} ready. Nothing is sent yet.`); } catch (e) { say(e instanceof Error ? e.message : 'It was not made.'); }
    setBusy('');
  };
  const msg = (w: (typeof who)[number]) => text[w.id] ?? (w.p ? letter(w.p, 'Warm') : '');
  const send = async (w: (typeof who)[number]) => {
    if (!w.m) return;
    const meter = meterIn(msg(w));
    if (meter) return say(meterStop(meter));
    const win = window.open('', '_blank'); // it has to open with the click, or the browser stops it
    setBusy(w.id);
    try {
      const token = w.m.token ?? (await api<{ token: string }>(`/pieces/${w.m.id}/send`, { body: { channel: 'whatsapp' } })).token;
      if (win) { win.opener = null; win.location.href = `https://wa.me/${(w.x?.phone ?? '').replace(/\D/g, '')}?text=${encodeURIComponent(msg(w) + '\n\n' + pageUrl(token))}`; }
      refresh(); await reload(); setAt('');
      say(`${first(w.x?.name)}’s page is live. Press send in your WhatsApp.`);
    } catch (e) { win?.close(); say(e instanceof Error ? e.message : 'It was not sent.'); }
    setBusy('');
  };
  return (
    <Frame mood="studio" title="A job">
      <div className="st3 sl l2 tl jb">
        <Head trail={<><Link to="/studio">Workbench</Link> / <b>A job from {giver?.name ?? 'the CEO'}</b></>}><span className="sl-pill"><b>{out} of {ids.length}</b> sent{t.due && out < ids.length ? ` · ${when(t.due, d.today)}` : ''}</span></Head>
        <div className="l2-main jbm">
          <section className="wb-p l2-c jb-home" aria-label="The home">
            <div className="im">{h?.picture ? <img src={h.picture.src} alt="" /> : <span className="l2-np"><Ic d={P.house} s={30} /></span>}<span className={'seal-s r-' + (h?.rating ?? 'none')}>{h?.rating ?? '—'}</span><div><h2>{h?.name}</h2><p>{[l?.unit_type, l?.size_ft2 ? Math.round(l.size_ft2).toLocaleString('en-US') + ' ft²' : null, h?.area].filter(Boolean).join(' · ')}</p></div></div>
            <div className="jb-f"><div><small>The owner asks</small><b>{aed(l?.asking_aed ?? null)}</b></div><div><small>Fair price</small><b>{now?.p?.homes[0]?.fair ? aed(now.p.homes[0].fair) : '—'}</b></div></div>
            <p className="note">Studio filled {ids.length === 1 ? 'a proposal' : `${ids.length} proposals`} from the engine and each buyer’s own brief. The numbers are the same; the words and the order are not.</p>
            <span style={{ flex: 1 }} />
            <p className="note">With {person(d, t.owner_id)?.name}, since {when(job.given_on, d.today)}.</p>
          </section>
          <section className="wb-p l2-c jb-mid" aria-label="One page for each buyer">
            <div className="l2-h"><h2>{ids.length === 1 ? 'The page' : 'One page for each'}</h2><span>what {ids.length === 1 ? 'the buyer opens' : 'they open'} on the phone</span></div>
            <div className="jb-3" style={{ gridTemplateColumns: `repeat(${Math.min(4, ids.length)}, minmax(0, 1fr))` }}>
              {who.map((w) => (
                <div key={w.id} className={'jb-b' + (now?.id === w.id && all ? ' on' : '') + (w.sent ? ' ok' : '')}>
                  <button type="button" className="jb-n" onClick={() => setAt(w.id)}>{w.x?.photo ? <img src={'/' + w.x.photo.replace(/^\//, '')} alt="" /> : <i>{w.x?.name.split(' ').map((y) => y[0]).join('').slice(0, 2)}</i>}<span><b>{w.x?.name ?? 'A buyer'}</b><small>{w.x?.kind} · {w.x?.angle.toLowerCase()} first</small></span>{w.sent && <em><Ic d={P.tick} s={13} /></em>}</button>
                  {w.p ? <Phone bar={<Bar p={w.p} />}><PageView piece={w.p} /></Phone> : <div className="phone"><div className="phone-in"><Wait title={w.bad ? 'No preview' : undefined}>{w.bad ?? 'Drawing it…'}</Wait></div></div>}
                  {w.m && <Link className="lnk" to={w.sent ? '/studio/piece/' + w.m.id : '/studio/edit/' + w.m.id}>{w.sent ? `${JOB_WORD[w.state === 'none' ? 'sent' : w.state][0].toUpperCase()}${JOB_WORD[w.state === 'none' ? 'sent' : w.state].slice(1)}` : 'Change it'}</Link>}
                </div>
              ))}
            </div>
          </section>
          <section className="wb-p l2-c jb-out" aria-label="Send">
            <div className="l2-h"><h2>{!all ? 'Ready to make' : out === ids.length ? 'All sent' : `Send to ${first(now?.x?.name)}`}</h2><span>{all ? `${out} of ${ids.length} sent` : ''}</span></div>
            <ol className="jb-l">{who.map((w, i) => <li key={w.id} className={(w.sent ? 'ok' : '') + (all && now?.id === w.id && !w.sent ? ' now' : '')}><i>{w.sent ? <Ic d={P.tick} s={12} /> : i + 1}</i><button type="button" onClick={() => setAt(w.id)}><b>{w.x?.name}</b><small>{w.sent ? JOB_WORD[w.state === 'none' ? 'sent' : w.state] : w.m ? 'ready' : 'filled, not made yet'}</small></button></li>)}</ol>
            {all && now?.p && out < ids.length && <div className="l2-msg"><div className="lk">{now.p.homes[0].picture && <img src={now.p.homes[0].picture.src} alt="" />}<p><b>{now.p.homes[0].name}</b>{now.p.buyer.first}’s page, opens on the phone</p></div><textarea aria-label={'The message to ' + now.x?.name} value={msg(now)} onChange={(e) => setText({ ...text, [now.id]: e.target.value })} /></div>}
            {out === ids.length && <p className="note">You are told when one of them opens the page, asks something or wants a viewing. {giver?.name ?? 'The CEO'} sees it too, in the Desk.</p>}
            <div className="l2-foot">{!all ? <><button type="button" className="cta full" disabled={!!busy || who.some((w) => w.bad)} onClick={() => void make()}>{busy ? 'Filling them…' : ids.length === 1 ? 'Make the proposal' : `Make the ${ids.length} proposals`} {!busy && <Ic d={P.arrow} s={18} />}</button><p className="sl-n c" style={{ textAlign: 'center' }}>Nothing goes out yet. You read them first.</p></> : out < ids.length && now && !now.sent ? <><button type="button" className="cta full" disabled={!!busy} onClick={() => void send(now)}>{busy ? 'One moment…' : `Send to ${first(now.x?.name)}`} {!busy && <Ic d={P.arrow} s={18} />}</button><p className="sl-n c" style={{ textAlign: 'center' }}>It opens your own WhatsApp with the words in. You press send there{ids.length - out > 1 ? `, then ${cnt(ids.length - out - 1, 'more buyer')}` : ''}.</p></> : <Link className="cta full" to="/studio/library">Follow them in the Library <Ic d={P.arrow} s={18} /></Link>}</div>
          </section>
        </div>
      </div>
    </Frame>
  );
}
