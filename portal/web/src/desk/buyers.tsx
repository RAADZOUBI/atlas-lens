import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { QUESTIONS, points, sureness } from '../../../shared/afile';
import { api } from '../lib/api';
import { copyText, say } from '../lib/store';
import { aboutBuyer, nextQuestion } from './ask';
import { cnt, change, drafts, fairOf, FEE, first, gap, handoverLine, home, isReady, live, long, missing, money, n0, openDeals, person, picks, full, quietDays, save, script, short, sizeOf, stageName, touch, when, type Buyer, type Deal, type Desk, lc, area } from './data';
import { giveJob } from './jobs';
import { answerForm, blockerForm, buyerForm, dealForm, meetForm, messageTo, momentForm, noteForm, openForm } from './forms';
import { Ai, DraftCard, Reply, Thinking, useTalk } from './today';
import { Advice, PageLine } from './review';
import { Bar, Card, Crumb, Demo, DeskPage, Dial, Face, Fig, Head, I, Nothing, Pic, Pills, Rt, SayLine, Tabs, Tag } from './ui';

// Buyers: who they are, what they need, and what stops them.

const tone = (p: number) => (p >= 70 ? '#4ade80' : p >= 45 ? '#fbbf24' : '#fb7185');
export function Ring({ b, s = 54 }: { b: Pick<Buyer, 'name' | 'photo' | 'afile_pct'>; s?: number }) {
  return <span title={`A.file ${b.afile_pct}%`} style={{ width: s, height: s, borderRadius: '50%', padding: 3, flex: 'none', background: `conic-gradient(${tone(b.afile_pct)} ${b.afile_pct}%, rgba(255,255,255,.12) 0)` }}><Face name={b.name} photo={b.photo} s={s - 6} /></span>;
}
export function chips(d: Desk, b: Buyer): string[] {
  const q = b.brief;
  return [q.max_aed ? 'Up to ' + money(q.max_aed) : '', q.max_aed_ft2 ? `Up to AED ${n0(q.max_aed_ft2)}/ft²` : '', q.beds ?? '', q.stage === 'ready' ? 'Ready' : q.stage === 'off-plan' ? 'Off-plan' : '', ...(q.areas ?? []).map(area), q.min_rating ? `${q.min_rating} or better` : '', q.note && q.note.length < 60 ? q.note : ''].filter(Boolean).concat(d && !Object.values(q).some(Boolean) ? ['No brief yet'] : []);
}
const dealOf = (d: Desk, b: Buyer): Deal | undefined => openDeals(d).find((x) => x.buyer_id === b.id) ?? live(d).find((x) => x.buyer_id === b.id);
const state = (d: Desk, b: Buyer): [string, string] => {
  const x = dealOf(d, b);
  if (!x) return [b.is_client ? 'Client' : 'Looking, no deal yet', b.last_talk ? `last talk ${short(b.last_talk)}` : 'not called yet'];
  const quietN = quietDays(d, x);
  return [`${stageName(x.stage)}${x.stage !== 'closed' ? (quietN >= 7 ? ` · quiet ${cnt(quietN, 'day')}` : x.next_step ? ` · ${lc(x.next_step)}${x.next_due ? ' ' + when(x.next_due, d.today) : ''}` : '') : ''}`, home(d, x.building_key)?.name ?? ''];
};

type Show = 'all' | 'looking' | 'clients' | 'half' | 'blocked';
export function Buyers() {
  const [show, setShow] = useState<Show>('all');
  const [t, setT] = useState('');
  return (
    <DeskPage title="Buyers">
      {(d) => {
        const is: Record<Show, (b: Buyer) => boolean> = { all: () => true, looking: (b) => !b.is_client, clients: (b) => b.is_client, half: (b) => b.afile_pct < 50, blocked: (b) => b.blockers.some((k) => k.status !== 'solved') };
        const soon = (b: Buyer) => (dealOf(d, b)?.stage === 'closed' ? '9' : dealOf(d, b)?.next_due ?? '8');
        const l = [...d.buyers].sort((a, b) => Number(a.is_client) - Number(b.is_client) || soon(a).localeCompare(soon(b))).filter((b) => is[show](b) && (!t || b.name.toLowerCase().includes(t.toLowerCase()) || chips(d, b).join(' ').toLowerCase().includes(t.toLowerCase())));
        const guess = d.buyers.filter((b) => b.afile_pct < 50 && openDeals(d).some((x) => x.buyer_id === b.id && ['offer', 'viewing', 'reservation'].includes(x.stage)));
        return (
          <>
            <Head t="HQ" s="Buyers: who they are, what they need, and what stops them."><button className="btn pri" onClick={() => openForm(buyerForm(d))}><I d="plus" s={14} /> New buyer</button></Head>
            <Tabs of="hq" d={d} />
            <PageLine d={d} page="buyers">{guess.length > 0 && <SayLine act="Make a task for each" onAct={() => void save(async () => { for (const b of guess) { const q = nextQuestion(b); await api('/records/task', { body: { title: `Ask ${b.name}: “${q?.ask ?? 'how the search is going'}”`, owner_id: b.agent_id, due: d.today } }); } }, `${guess.length} tasks made, one for each agent.`)}>{guess.map((b) => b.name).join(', ')} {guess.length === 1 ? 'has' : 'have'} a deal open and an A.file under half. The agent is guessing. Five minutes of questions before the next call fixes that.</SayLine>}</PageLine>
            <Pills v={show} on={setShow} of={[['all', 'All', d.buyers.length], ['looking', 'Looking', d.buyers.filter(is.looking).length], ['clients', 'Clients', d.buyers.filter(is.clients).length], ['half', 'A.file under half', d.buyers.filter(is.half).length], ['blocked', 'Blocked', d.buyers.filter(is.blocked).length]]}><input className="f" type="search" placeholder="Name, area, beds" value={t} onChange={(e) => setT(e.target.value)} aria-label="Search the buyers" /><Demo on={d.demo} /></Pills>
            <div className="shelf" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(236px, 1fr))' }}>
              {l.map((b) => {
                const [a, s] = state(d, b), ag = person(d, b.agent_id), f = d.fits[b.id]?.[0], m = [...b.matches].filter((x) => x.key).sort((x, y) => y.score - x.score)[0];
                const h = m?.key ? home(d, m.key) : f ? { name: f.name, picture: f.picture, area: f.area } : null;
                const open = b.blockers.filter((k) => k.status !== 'solved').length, q = nextQuestion(b);
                return (
                  <Link key={b.id} to={'/desk/buyers/' + b.id} className="c" style={{ color: 'var(--ink)', gap: 10 }}>
                    <div className="row"><Ring b={b} /><span className="sp" style={{ minWidth: 0 }}><b style={{ fontSize: 15 }}>{b.name}</b><br /><span className="mut sm">{b.kind}</span><br /><span className="sm">A.file <b style={{ color: tone(b.afile_pct) }}>{b.afile_pct}%</b> <span className="dim">{sureness(b.afile_pct)}</span></span></span><span title={ag?.name}><Face name={ag?.name} photo={ag?.photo} s={24} /></span></div>
                    <div><b className="sm cut" style={{ display: 'block' }}>{a}</b><span className="mut sm">{s}</span></div>
                    {!b.is_client && h ? <div className="in row" style={{ padding: '7px 9px' }}><Pic at={h.picture?.src} area={h.area} s={30} /><span className="sp cut sm"><span className="dim">Best Life Match</span><br /><b>{h.name}</b></span>{m && <b style={{ color: 'var(--lens-home-ink)' }}>{m.score}</b>}</div> : <div className="in sm mut" style={{ padding: '9px 11px' }}>{b.is_client ? 'Bought with us. We follow the home for them.' : 'No home fits yet.'}</div>}
                    <div className="row"><span className="sm mut sp">{q ? `Ask: ${q.name.toLowerCase()}` : 'A.file complete'}</span>{open > 0 && <span className="chip b">{open} blocker{open > 1 ? 's' : ''}</span>}</div>
                  </Link>
                );
              })}
            </div>
            {!l.length && <Card><Nothing t={d.buyers.length ? 'No buyer fits that' : 'No buyers yet'}>{d.buyers.length ? 'Try another word, or take the filter off.' : 'Add the first one, or bring in your list under Integrations.'}</Nothing></Card>}
          </>
        );
      }}
    </DeskPage>
  );
}

function Radar({ b, on }: { b: Buyer; on: (id: string) => void }) {
  const R = 92, c = 150, n = QUESTIONS.length;
  const pt = (i: number, r: number): [number, number] => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return [c + Math.cos(a) * r, c + Math.sin(a) * r]; };
  const v = QUESTIONS.map((q) => b.afile[q.id]?.d ?? 0);
  return (
    <svg viewBox="-28 0 356 300" width="100%" style={{ maxWidth: 350, display: 'block', margin: '0 auto' }} role="img" aria-label={`A.file, ${points(b.afile)} of 20 points`}>
      {[0.5, 1].map((k) => <polygon key={k} points={QUESTIONS.map((_, i) => pt(i, R * k).join(',')).join(' ')} fill="none" stroke="rgba(255,255,255,.13)" />)}
      {QUESTIONS.map((q, i) => <line key={q.id} x1={c} y1={c} x2={pt(i, R)[0]} y2={pt(i, R)[1]} stroke="rgba(255,255,255,.08)" />)}
      <polygon points={v.map((x, i) => pt(i, Math.max(5, (R * x) / 2)).join(',')).join(' ')} fill="rgba(155,123,255,.26)" stroke="var(--lens-home)" strokeWidth="2" strokeLinejoin="round" />
      {QUESTIONS.map((q, i) => { const [x, y] = pt(i, R + 16); return <g key={q.id} onClick={() => on(q.id)} style={{ cursor: 'pointer' }}><circle cx={pt(i, Math.max(5, (R * v[i]) / 2))[0]} cy={pt(i, Math.max(5, (R * v[i]) / 2))[1]} r="4" fill={v[i] === 2 ? '#4ade80' : v[i] ? '#fbbf24' : '#3a4152'} /><text x={x} y={y + 4} textAnchor={Math.abs(x - c) < 14 ? 'middle' : x > c ? 'start' : 'end'} fontSize="11.5" fill={v[i] ? 'var(--ink-2)' : '#fda4af'}>{q.short}</text></g>; })}
    </svg>
  );
}

function HolmesTalk({ d, b }: { d: Desk; b: Buyer }) {
  const [t, setT] = useState('');
  const { l, busy, go, clear } = useTalk(d, b);
  const n = first(b.name), v = d.meetings.some((m) => m.buyer_id === b.id && !m.done_on);
  const tips = [`What holds ${n} back, and where do you see it?`, v ? 'What should I ask at the next meeting?' : 'What should I ask next?', `Write ${n} a short message about the next step`];
  return (
    <>
      {l.slice(-3).map((x, i, a) => <Reply key={l.length - a.length + i} d={d} a={x.a} q={x.q} onClose={i === a.length - 1 ? clear : undefined} />)}
      {busy && <Thinking t={`“${busy}”. Reading ${n}’s file…`} />}
      {!l.length && !busy && <div className="col" style={{ gap: 7 }}>{tips.map((x) => <button key={x} type="button" className="in" onClick={() => void go(x)}>{x}</button>)}</div>}
      <form className="row" onSubmit={(e) => { e.preventDefault(); const q = t.trim(); if (!q || busy) return; setT(''); void go(q); }}><input className="f sp" value={t} onChange={(e) => setT(e.target.value)} placeholder={l.length ? 'Ask on' : `Ask anything about ${n}`} aria-label={`Ask Holmes about ${b.name}`} /><button className="btn pri" disabled={!t.trim() || !!busy}>Ask</button></form>
    </>
  );
}

type Sorted = { line: string; answers: { id: string; answer: string; clear: boolean; adds: boolean; words: string }[]; limit: { aed: number; words: string } | null; blockers: { id: string; title: string; words: string }[]; next: { step: string; on: string | null } | null };
// What came out of a call, in the agent's own words. Holmes sorts it; the agent ticks what is right; only then is it saved.
function Debrief({ d, b }: { d: Desk; b: Buyer }) {
  const [t, setT] = useState(''), [kind, setKind] = useState('meeting'), [x, setX] = useState<Sorted | null>(null), [off, setOff] = useState<string[]>([]), [busy, setBusy] = useState(false), [bad, setBad] = useState('');
  const deal = dealOf(d, b), n = first(b.name);
  const sort = async () => { setBusy(true); setBad(''); try { setX(await api<Sorted>('/ai/debrief', { body: { buyer: b.id, text: t } })); setOff([]); } catch (e) { setBad(e instanceof Error ? e.message : 'That did not load.'); } finally { setBusy(false); } };
  const on = (k: string) => !off.includes(k);
  // A new answer is added to the one in the file while that one still holds. The agent can turn it round.
  const whole = (a: Sorted['answers'][number]) => (a.adds && b.afile[a.id] ? `${b.afile[a.id]?.a}; ${lc(a.answer)}`.slice(0, 240) : a.answer);
  const turn = (id: string) => setX((y) => y && { ...y, answers: y.answers.map((a) => (a.id === id ? { ...a, adds: !a.adds } : a)) });
  const row = (k: string, a: ReactNode, s: ReactNode) => <div key={k}><button type="button" className={'tick' + (on(k) ? ' on' : '')} aria-pressed={on(k)} aria-label={on(k) ? 'Leave it out' : 'Keep it'} onClick={() => setOff(on(k) ? [...off, k] : off.filter((y) => y !== k))}><I d="tick" s={12} /></button><span className="t"><b style={{ whiteSpace: 'normal' }}>{a}</b><small style={{ whiteSpace: 'normal' }}>{s}</small></span></div>;
  const keep = () => void save(async () => {
    await touch({ buyer_id: b.id, deal_id: deal?.id, kind, title: x?.line || t.trim().split(/[.\n]/)[0].slice(0, 120), note: t.trim() });
    if (!x) return;
    const ans = x.answers.filter((a) => on('a:' + a.id)), bl = x.blockers.filter((k) => on('b:' + k.id));
    const body = { ...(x.limit && on('limit') ? { limit_aed: x.limit.aed } : {}), ...(ans.length ? { afile: { ...b.afile, ...Object.fromEntries(ans.map((a) => [a.id, { d: Math.max(a.clear ? 2 : 1, a.adds ? b.afile[a.id]?.d ?? 0 : 0), a: whole(a), on: d.today, by: d.me.id }])) } } : {}), ...(bl.length ? { blockers: [...b.blockers.filter((k) => !bl.some((y) => y.id === k.id)), ...bl.map((k) => ({ id: k.id, title: k.title, found_on: d.today, seen: [...(b.blockers.find((y) => y.id === k.id)?.seen ?? []), `“${k.words}”`], status: 'open' }))] } : {}) };
    if (Object.keys(body).length) await change('buyer', b.id, body);
    if (x.next && deal && on('next')) await change('deal', deal.id, { next_step: x.next.step, ...(x.next.on ? { next_due: x.next.on } : {}) });
  }, 'Saved on the timeline and in the A.file.').then((ok) => { if (ok) { setT(''); setX(null); } });
  if (!x) return (
    <>
      <p className="mut">After a call or a viewing, write what came out while it is fresh, as you would tell a colleague. Holmes sorts it into {n}’s file, and you tick what is right.</p>
      <div className="segs" style={{ alignSelf: 'flex-start' }}>{[['call', 'A call'], ['meeting', 'A meeting'], ['viewing', 'A viewing']].map(([id, l]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}>{l}</button>)}</div>
      <textarea className="f" rows={6} value={t} onChange={(e) => setT(e.target.value)} placeholder={`${n} liked the view. The school has to be near. Wants to talk to the bank on Sunday.`} aria-label="What came out" />
      {bad && <p className="wn sm">{bad} You can still save the note as it is.</p>}
      {busy ? <Thinking t="Holmes is reading your note…" /> : <div className="row wrap"><button className="btn pri" type="button" disabled={t.trim().length < 12} onClick={() => void sort()}>Let Holmes sort it</button><button className="btn" type="button" disabled={t.trim().length < 3} onClick={keep}>Save the note as it is</button></div>}
    </>
  );
  const q = (id: string) => QUESTIONS.find((y) => y.id === id);
  return (
    <>
      <b>{x.line}</b>
      {x.answers.length + x.blockers.length + (x.next ? 1 : 0) + (x.limit ? 1 : 0) === 0 && <p className="mut">Nothing in it answers one of the ten questions. The note still goes on the timeline.</p>}
      <div className="ls">
        {x.answers.map((a) => row('a:' + a.id, `${q(a.id)?.name}: ${a.answer}`, <>{a.clear ? 'Clear answer' : 'First impression'}, from “{a.words}”{b.afile[a.id] && <>. {a.adds ? 'It is added to' : 'It takes the place of'} “{b.afile[a.id]?.a}”. <button type="button" className="lk" onClick={() => turn(a.id)}>{a.adds ? 'Replace it instead' : 'Add to it instead'}</button></>}</>))}
        {x.limit && row('limit', `The hard limit: ${money(x.limit.aed)}`, <>from “{x.limit.words}”. {b.limit_aed ? `Now: ${money(b.limit_aed)}. ` : ''}It stays with {first(person(d, b.agent_id)?.name)} and the CEO</>)}
        {x.blockers.map((k) => row('b:' + k.id, `Holds ${n} back: ${lc(k.title)}`, <>from “{k.words}”</>))}
        {x.next && deal && row('next', `Next step: ${x.next.step}`, x.next.on ? `by ${short(x.next.on, true)}` : 'no day in the note')}
      </div>
      <div className="row wrap"><button className="btn pri" type="button" onClick={keep}>Save what is ticked</button><button className="btn" type="button" onClick={() => setX(null)}>Back to the note</button></div>
    </>
  );
}

// Holmes picks: the three homes he would show first, why, and what he does not know yet.
function Picks({ d, b, ask }: { d: Desk; b: Buyer; ask: () => void }) {
  const l = picks(d, b), top = l.slice(0, 3), n = first(b.name), ok = l.filter(full).length, q = nextQuestion(b);
  const [on, setOn] = useState<string[]>(top.filter(full).map((f) => f.key));
  if (!top.length) return <p className="mut">Nothing meets {n}’s brief. Loosen one ask, or add an area.</p>;
  const pick = top.filter((f) => on.includes(f.key)), mine = person(d, b.agent_id)?.role === 'ceo';
  return (
    <>
      <p><b>{ok ? `${ok === 1 ? 'One home meets' : `${ok} homes meet`} everything ${n} asked for.` : `Nothing meets everything ${n} asked for.`}</b> <span className="mut">{ok > 3 ? 'I would show these three first.' : ok ? '' : 'These come closest.'}</span></p>
      <div className="hp">{top.map((f, i) => { const is = on.includes(f.key); return (
        <div key={f.key} className={'in' + (is ? ' on' : '')}>
          <div className="row" style={{ gap: 10 }}><button type="button" className={'tick' + (is ? ' on' : '')} aria-pressed={is} aria-label={(is ? 'Leave out ' : 'Take in ') + f.name} onClick={() => setOn(is ? on.filter((x) => x !== f.key) : [...on, f.key])}><I d="tick" s={12} /></button><Pic at={f.picture?.src} area={f.area} s={52} h={44} /><Link className="t sp" to={'/desk/building/' + f.key}><b>{i + 1}. {f.name}</b><small className="mut">{f.unit}{f.price ? ` · ${money(f.price)}` : ''}{f.ours ? ' · ours' : ''}</small></Link><Rt r={f.rating} /></div>
          <p className="sm"><b style={{ color: full(f) ? 'var(--up-ink)' : 'var(--ink-2)' }}>{f.met} of {f.of} asks met</b>{f.lm !== null && <span className="mut"> · Life Match {f.lm}, sample</span>}</p>
          {f.yes && <p className="sm mut">✓ {f.yes}</p>}{f.no && <p className="sm mut">✕ {f.no}</p>}
        </div>); })}</div>
      <Link className={'btn pri' + (pick.length ? '' : ' off')} aria-disabled={!pick.length} to={pick.length ? `/studio/create?buyer=${b.id}&${pick.map((f) => 'home=' + f.key).join('&')}` : '#'}><I d="file" s={14} /> {pick.length > 1 ? `Make one proposal with these ${pick.length}` : 'Make a proposal'}</Link>
      {d.me.ceo && mine && top[0] && <button type="button" className="btn" onClick={() => giveJob(d, (pick[0] ?? top[0]).key, { tick: [b.id] })}>Give {n} to an agent</button>}
      <p className="sm mut">How I choose: the area, the beds, the budget, ready or off-plan and the rating {n} asked for. Then your own listings, then the best Atlas Outlook.</p>
      {q && b.afile_pct < 50 && <p className="sm">I know little about {n} yet. <button type="button" className="lk" onClick={ask}>Ask first: “{q.ask}”</button></p>}
    </>
  );
}
function Holmes({ d, b }: { d: Desk; b: Buyer }) {
  const open = b.blockers.filter((k) => k.status !== 'solved');
  const [tab, setTab] = useState<'fit' | 'ask' | 'block' | 'debrief' | 'talk'>(open.length ? 'block' : (d.fits[b.id] ?? []).length ? 'fit' : 'ask');
  const [at, setAt] = useState(0);
  const [mine, setMine] = useState('');
  const todo = [...missing(b), ...QUESTIONS.filter((q) => b.afile[q.id]?.d === 1)];
  const q = todo[at % Math.max(1, todo.length)];
  const put = (a: string) => void save(() => change('buyer', b.id, { afile: { ...b.afile, [q.id]: { d: 2, a, on: d.today, by: d.me.id } } }), `${q.name}: saved in the A.file.`, { label: 'Undo', run: () => void save(() => change('buyer', b.id, { afile: b.afile })) }).then(() => setMine(''));
  return (
    <Card cls="hot">
      <div className="row"><Ai s={34} /><span className="sp"><h2>Holmes</h2><span className="mut sm">reads {first(b.name)} for {b.agent_id === d.me.id ? 'you' : first(person(d, b.agent_id)?.name)}</span></span></div>
      <div className="segs tight hs-tabs">{([['fit', 'Matches'], ['block', `Blockers ${(!d.ai && open.length) || ''}`], ['ask', `Questions ${(!d.ai && todo.length) || ''}`], ...(d.ai ? ([['talk', 'Ask']] as const) : []), ['debrief', 'Debrief']] as const).map(([id, t]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{t}</button>)}</div>
      {tab === 'fit' && <Picks key={b.id} d={d} b={b} ask={() => setTab('ask')} />}
      {tab === 'block' && <>
        {open.map((k) => <div key={k.id} className="in col" style={{ gap: 8 }}><div className="row"><span className="chip b">Blocker</span><span className="sp" /><span className="dim sm">{k.found_on ? 'found ' + short(k.found_on) : ''}</span></div><b style={{ fontSize: 15 }}>{k.title}</b>{k.seen?.map((s) => <span key={s} className="mut sm">{s}</span>)}<p style={{ borderLeft: '2px solid var(--lens-home)', paddingLeft: 12 }}>{script(d, b, k)}</p><div className="row wrap"><button className="btn s" onClick={async () => say((await copyText(script(d, b, k).replace(/[“”]/g, ''))) ? 'Copied.' : 'The browser did not let me copy.')}>Copy</button><button className="btn s" onClick={() => void save(() => change('buyer', b.id, { blockers: b.blockers.map((x) => (x.id === k.id ? { ...x, status: 'solved' } : x)) }), 'Marked as solved.', { label: 'Undo', run: () => void save(() => change('buyer', b.id, { blockers: b.blockers })) })}>It’s solved</button></div></div>)}
        {!open.length && <p className="mut">Nothing found that stops {first(b.name)}.</p>}
        <button className="btn" onClick={() => openForm(blockerForm(d, b))}><I d="plus" s={14} /> Add one</button>
      </>}
      {tab === 'ask' && (q ? <div className="in col"><div className="row"><span className="dim sm sp">{b.afile[q.id] ? 'Confirm' : 'Not asked yet'} · {q.name}</span><span className="dim sm">{(at % todo.length) + 1} of {todo.length}</span></div><b style={{ fontSize: 16, lineHeight: '23px' }}>“{q.ask}”</b>{b.afile[q.id] && <span className="mut sm">First impression: {b.afile[q.id]?.a}</span>}<div className="row wrap" style={{ gap: 7 }}>{q.picks.map((p) => <button key={p} className="btn s" onClick={() => put(p)}>{p}</button>)}</div><form className="row" onSubmit={(e) => { e.preventDefault(); if (mine.trim()) put(mine.trim()); }}><input className="f sp" value={mine} onChange={(e) => setMine(e.target.value)} placeholder="Or in their own words" aria-label="The answer" /><button className="btn pri" disabled={!mine.trim()}>Save</button></form><button className="lk" onClick={() => setAt(at + 1)}>Skip to the next question</button></div> : <p className="mut">All ten are answered clearly. Nothing left to ask.</p>)}
      {tab === 'talk' && <HolmesTalk d={d} b={b} />}
      {tab === 'debrief' && (d.ai ? <Debrief d={d} b={b} /> : <><p className="mut">After a call or a viewing, write what came out while it is fresh. It goes on {first(b.name)}’s timeline.</p><button className="btn pri" onClick={() => openForm(noteForm({ buyer: b.id, deal: dealOf(d, b)?.id, name: b.name, kind: 'meeting' }))}>Write the debrief</button><button className="btn" onClick={() => setTab('ask')}>Answer what you learned</button></>)}
      <p className="foot">{d.ai ? `Holmes reads only ${first(b.name)}’s records and the engine. Nothing is saved or sent without you.` : 'Holmes asks from a fixed list and answers from your records and the engine. Free conversation comes with the AI key.'}</p>
    </Card>
  );
}
const PATH = ['Enquiry', 'Viewing', 'Offer', 'Reservation', 'SPA', 'Keys'];
export function Journey({ d, b, x }: { d: Desk; b?: Buyer; x?: Deal }) {
  const at = x ? ['enquiry', 'viewing', 'offer', 'reservation', 'spa', 'closed'].indexOf(x.stage) : 0;
  const day = (i: number): string => (i === 0 ? short(x?.opened_on ?? b?.enquired_on) : i === at && x?.next_due ? `next ${when(x.next_due, d.today)}` : i === 3 && x?.reserved_on ? short(x.reserved_on) : '');
  return <div className="path">{PATH.map((p, i) => <div key={p} className={i < at ? 'ok' : i === at ? (x?.stage === 'closed' ? 'ok' : 'now') : ''}><i />{p}<small>{day(i)}</small></div>)}</div>;
}
export function Timeline({ d, buyer, deal }: { d: Desk; buyer?: string | null; deal?: string }) {
  const [all, setAll] = useState(false);
  const l = [
    ...d.touches.filter((t) => t.kind !== 'post' && ((buyer && t.buyer_id === buyer) || (deal && t.deal_id === deal))).map((t) => ({ k: 't' + t.id, day: t.day, at: t.created_at, title: t.title, sub: [t.note, person(d, t.by_id)?.name].filter(Boolean).join(' · '), to: '' })),
    ...d.opens.filter((o) => buyer && o.buyer_id === buyer && ['opened', 'question', 'viewing', 'reply', 'answered', 'changed'].includes(o.kind)).map((o) => ({ k: 'o' + o.id, day: d.today, at: o.at, title: { opened: 'Opened', question: 'Asked on', viewing: 'Wants a viewing, on', reply: 'Replied to', answered: 'Answered on', changed: 'Changed the brief on' }[o.kind] + ' ' + (o.title ?? 'the page'), sub: String(o.data.text ?? o.data.q ?? new Date(o.at).toLocaleTimeString('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit' })), to: '/studio/open/' + o.piece_id })),
  ].sort((a, b) => b.day.localeCompare(a.day) || b.at.localeCompare(a.at));
  return (
    <>
      <div className="ls">{(all ? l : l.slice(0, 7)).map((t) => <div key={t.k} style={{ alignItems: 'baseline' }}><span className="dim sm" style={{ width: 62, flex: 'none' }}>{when(t.day, d.today)}</span><span className="t">{t.to ? <Link to={t.to}><b>{t.title}</b></Link> : <b>{t.title}</b>}{t.sub && <small style={{ whiteSpace: 'pre-line' }}>{t.sub.length > 220 ? t.sub.slice(0, 220) + '…' : t.sub}</small>}</span></div>)}{!l.length && <p className="mut">Nothing yet. Log the first call.</p>}</div>
      {l.length > 7 && <button className="lk" style={{ alignSelf: 'flex-start' }} onClick={() => setAll(!all)}>{all ? 'Show less' : `All ${l.length}`}</button>}
    </>
  );
}

export function BuyerPage() {
  const { id = '' } = useParams();
  const [q, setQ] = useSearchParams();
  return (
    <DeskPage title="Buyer">
      {(d) => {
        const b = d.buyers.find((x) => x.id === id);
        if (!b) return <Card><Nothing t="No buyer at this address">They may belong to another agent. <Link to="/desk/buyers">All buyers</Link></Nothing></Card>;
        const i = d.buyers.indexOf(b), x = dealOf(d, b), h = home(d, x?.building_key), ag = person(d, b.agent_id);
        const tab = q.get('t') ?? (b.is_client ? 'home' : 'fit');
        const fits = d.fits[b.id] ?? [];
        const dr = drafts(d).filter((r) => r.buyer_id === b.id);
        const spend = live(d).filter((z) => z.buyer_id === b.id);
        const score = (k: string) => b.matches.find((m) => m.key === k)?.score ?? null;
        return (
          <>
            <div className="row"><Crumb of={[['/desk/hq', 'HQ'], ['/desk/buyers', 'Buyers']]} last={b.name} /><span className="sp" /><Link className="ib" aria-label="The buyer before" to={'/desk/buyers/' + d.buyers[(i + d.buyers.length - 1) % d.buyers.length].id}><I d="left" /></Link><span className="dim sm">{i + 1} of {d.buyers.length}</span><Link className="ib" aria-label="The next buyer" to={'/desk/buyers/' + d.buyers[(i + 1) % d.buyers.length].id}><I d="right" /></Link></div>
            <Card>
              <div className="row wrap" style={{ gap: 18, alignItems: 'flex-start' }}>
                <Ring b={b} s={104} />
                <div className="sp" style={{ minWidth: 240 }}>
                  <div className="row wrap"><h1>{b.name}</h1><Demo on={b.demo} />{b.is_client && <span className="chip g">Client</span>}</div>
                  <p className="mut row wrap" style={{ gap: 6, margin: '3px 0 9px' }}>{b.kind} · <Face name={ag?.name} photo={ag?.photo} s={20} /> {ag?.name}{b.enquired_on ? ` · enquired ${short(b.enquired_on)}${b.source ? ' from ' + b.source : ''}` : ''}{b.last_talk ? ` · last talk ${short(b.last_talk)}` : ' · not called yet'}</p>
                  <div className="row wrap" style={{ gap: 7 }}>{chips(d, b).map((c) => <span key={c} className="chip" style={{ whiteSpace: 'normal', height: 'auto', padding: '3px 10px' }}>{c}</span>)}<button className="lk" onClick={() => openForm(buyerForm(d, b))}>Edit the brief</button></div>
                </div>
                <div className="r"><span className="dim sm">A.file</span><br /><b style={{ fontSize: 22, color: tone(b.afile_pct) }}>{b.afile_pct}%</b> <span className="mut sm">{sureness(b.afile_pct)}</span><br />{b.blockers.some((k) => k.status !== 'solved') && <span className="chip b" style={{ marginTop: 6 }}>{b.blockers.filter((k) => k.status !== 'solved').length} blocker{b.blockers.length > 1 ? 's' : ''}</span>}</div>
              </div>
              <div style={{ borderTop: '1px solid var(--glass-line)', paddingTop: 12 }}><Journey d={d} b={b} x={x} /></div>
              <div className="row wrap" style={{ gap: 8 }}>
                <Link className="btn pri" to={`/studio/create?buyer=${b.id}${h && !b.is_client ? '&home=' + h.key : ''}`}><I d="file" s={14} /> Make a proposal</Link>
                {x ? <Link className="btn" to={'/desk/deals/' + x.id}><I d="deal" s={14} /> Deal Room</Link> : <button className="btn" onClick={() => openForm(dealForm(d, { buyer: b.id }))}><I d="deal" s={14} /> Open a deal</button>}
                <button className="btn" onClick={() => openForm(noteForm({ buyer: b.id, deal: x?.id, name: b.name }))}><I d="phone" s={14} /> Log a call</button>
                <button className="btn" onClick={() => openForm(meetForm(d, { buyer: b.id, home: x?.building_key }))}><I d="cal" s={14} /> Book a time</button>
                <button className="btn" onClick={() => openForm(messageTo({ to: b.name, buyer: b.id, deal: x?.id, phone: b.phone, email: b.email, text: `Hi ${first(b.name)}, ` }))}><I d="send" s={14} /> Message</button>
                <button className="btn" onClick={async () => { const a = aboutBuyer(d, b); say((await copyText(`${a.title}\n${a.lines.join('\n')}`)) ? 'A short summary is copied, for a colleague.' : 'The browser did not let me copy.'); }}><I d="share" s={14} /> Copy a summary</button>
              </div>
            </Card>
            <Advice d={d} buyer={b.id} />
            {dr.slice(0, 1).map((r) => <Card key={r.id} cls="post"><DraftCard d={d} x={r} /></Card>)}
            <div className="gm">
              <div className="stk">
                <Card t="A.file" note={`${points(b.afile)} of 20 points · ${sureness(b.afile_pct)}`} right={<span className="row sm mut" style={{ gap: 6 }}><i style={{ width: 8, height: 8, borderRadius: 9, background: '#4ade80' }} />said clearly <i style={{ width: 8, height: 8, borderRadius: 9, background: '#fbbf24' }} />first impression</span>}>
                  <div className="g2" style={{ alignItems: 'center' }}>
                    <Radar b={b} on={(k) => openForm(answerForm(d, b, k))} />
                    <div className="g2" style={{ gap: 8 }}>{QUESTIONS.map((k) => { const a = b.afile[k.id]; return <button key={k.id} type="button" className="in" style={{ padding: '8px 10px', borderStyle: a ? 'solid' : 'dashed' }} onClick={() => openForm(answerForm(d, b, k.id))}><span className="row" style={{ gap: 6 }}><span className="dim sm sp cut">{k.name}</span><i style={{ width: 7, height: 7, borderRadius: 9, background: a?.d === 2 ? '#4ade80' : a ? '#fbbf24' : 'transparent', border: a ? 0 : '1px solid var(--ink-3)' }} /></span><span className="sm" style={{ color: a ? 'var(--ink)' : 'var(--lens-home-ink)', fontWeight: 500 }}>{a?.a ?? 'Ask'}</span></button>; })}</div>
                  </div>
                </Card>
                <div className="pills">{([['fit', 'What fits'], ['home', b.is_client ? 'Their home' : 'The deal'], ['log', 'Timeline'], ['moments', 'Moments']] as const).map(([t, l]) => <button key={t} aria-pressed={tab === t} onClick={() => setQ({ t }, { replace: true })}>{l}</button>)}</div>
                {tab === 'fit' && <Card t="What fits" note={`from ${d.counts.buildings} buildings and your listings, against the brief`} right={<Link to={`/desk/compare?${fits.slice(0, 4).map((f) => 'h=' + f.key).join('&')}&buyer=${b.id}`}>Compare these</Link>}>
                  <div className="shelf">{fits.map((f) => <div key={f.key} className="home"><Link to={'/desk/building/' + f.key} style={{ color: 'inherit', display: 'contents' }}><span className="im"><Pic at={f.picture?.src} area={f.area} h={128} style={{ borderRadius: 0 }} /><span className="tl"><Rt r={f.rating} /></span>{score(f.key) !== null && <span className="tl" style={{ left: 'auto', right: 9 }}><span className="chip on-im" title="Life Match, sample">{score(f.key)}</span></span>}<span className="bl"><span className="chip on-im">{f.price ? money(f.price) : '—'}</span>{f.ours && <span className="chip on-im">ours</span>}</span></span><span className="bd"><b>{f.name}</b><small>{f.unit}{f.size_ft2 ? ` · about ${n0(f.size_ft2)} ft²` : ''} · {f.area}</small><small><b style={{ color: f.met === f.of ? 'var(--up-ink)' : 'var(--ink-2)', fontSize: 12.5 }}>{f.met} of {f.of} asks met</b></small>{f.yes && <small className="up">✓ {f.yes}</small>}{f.no && <small className="dn">✕ {f.no}</small>}</span></Link><span className="row" style={{ padding: '0 12px 12px' }}><Link className="btn s" to={`/studio/create?buyer=${b.id}&home=${f.key}`}>Propose it</Link></span></div>)}</div>
                  {!fits.length && <Nothing t={b.is_client ? 'Not looking now' : 'Nothing meets the brief'}>{b.is_client ? 'Fill the brief if they want a second home.' : 'Loosen one ask, or add an area.'}</Nothing>}
                  {b.matches.length > 0 && <p className="foot">The number on the picture is the Life Match, from the demo’s story. The asks met and the reasons are counted from the brief and the engine.</p>}
                </Card>}
                {tab === 'home' && (x && h ? <Money d={d} b={b} x={x} /> : <Card><Nothing t="No deal yet"><button className="btn pri" style={{ marginTop: 10 }} onClick={() => openForm(dealForm(d, { buyer: b.id }))}>Open a deal</button></Nothing></Card>)}
                {tab === 'log' && <Card t="Timeline" right={<button className="lk" onClick={() => openForm(noteForm({ buyer: b.id, deal: x?.id, name: b.name }))}>Log something</button>}><Timeline d={d} buyer={b.id} deal={x?.id} /></Card>}
                {tab === 'moments' && <Card t="Moments" note="small dates worth a message" right={<button className="lk" onClick={() => openForm(momentForm(d, b))}>Add one</button>}><div className="ls">{[...b.moments].sort((a, z) => a.on.localeCompare(z.on)).map((m) => <div key={m.id}><button className={'tick' + (m.done ? ' on' : '')} aria-label={m.done ? 'Not done' : 'Done'} onClick={() => void save(() => change('buyer', b.id, { moments: b.moments.map((z) => (z.id === m.id ? { ...z, done: !m.done } : z)) }))}><I d="tick" s={12} /></button><span className="t"><b>{m.title}</b>{m.note && <small>{m.note}</small>}</span><span className="mut sm">{when(m.on, d.today)}</span><button className="btn s" onClick={() => openForm(messageTo({ to: b.name, buyer: b.id, phone: b.phone, email: b.email, text: `Hi ${first(b.name)}, ${m.title.toLowerCase().includes('birthday') ? 'happy birthday from all of us!' : `about ${m.title[0].toLowerCase() + m.title.slice(1)} on ${short(m.on)}: `}` }))}>Write</button></div>)}{!b.moments.length && <p className="mut">None yet. A move-in day, a birthday, the start of school.</p>}</div></Card>}
              </div>
              <div className="stk">
                {b.is_client ? <Care b={b} /> : <Holmes key={b.id} d={d} b={b} />}
                <Card t="At a glance"><div className="kv"><span>Phone</span><span>{b.phone ?? '—'}</span><span>Email</span><span className="cut">{b.email ?? '—'}</span><span>Prefers</span><span>{b.prefers ?? '—'}</span><span>Hard limit</span><span>{money(b.limit_aed)}</span><span>Lives in</span><span>{b.residency ?? '—'}</span><span>News from us</span><span>{b.news_ok === true ? 'Yes' : b.news_ok === false ? 'No' : 'Not asked'}</span><span>Deals with us</span><span>{spend.length}</span></div><p className="foot">The limit stays with {first(ag?.name)} and you. It is never in a message to an owner’s side.</p><div className="row wrap">{b.news_ok !== true && <button className="btn s" onClick={() => void save(() => change('buyer', b.id, { news_ok: true }), 'Saved: they agreed to get news.', { label: 'Undo', run: () => void save(() => change('buyer', b.id, { news_ok: b.news_ok })) })}>They agreed to news</button>}{b.news_ok === true && <button className="btn s" onClick={() => void save(() => change('buyer', b.id, { news_ok: false }), 'No more news to them.')}>Stop the news</button>}{!b.is_client && x?.stage === 'spa' && <button className="btn s" onClick={() => void save(() => change('buyer', b.id, { is_client: true }), 'Now a client.')}>Make a client</button>}</div></Card>
                <Pieces key={b.id} b={b} />
                {tab !== 'log' && <Card t="Timeline" right={<button className="lk" onClick={() => setQ({ t: 'log' }, { replace: true })}>All</button>}><Timeline d={d} buyer={b.id} deal={x?.id} /></Card>}
              </div>
            </div>
          </>
        );
      }}
    </DeskPage>
  );
}
function Care({ b }: { b: Buyer }) {
  const h = Object.entries(b.care.health ?? {});
  const avg = h.length ? Math.round(h.reduce((n, [, v]) => n + v, 0) / h.length) : null;
  return <Card t="Relationship" demo={b.demo} cls="hot">{avg !== null && <div className="row"><Dial v={avg} c={tone(avg)} sub="of 100" /><div className="sp col" style={{ gap: 7 }}>{h.map(([k, v]) => <div key={k} className="row"><span className="sm mut" style={{ width: 92 }}>{k[0].toUpperCase() + k.slice(1)}</span><span className="sp"><Bar v={v} of={100} c={v >= 70 ? 'g' : v >= 45 ? 'y' : 'r'} /></span></div>)}</div></div>}{b.care.why?.map((w) => <p key={w} className="mut">• {w}</p>)}{avg === null && <p className="mut">A client since {long(b.care.bought_on ?? b.enquired_on)}.</p>}<p className="foot">A gut score from the demo’s story. With your own data it is counted from calls, answers and dates.</p><button className="btn" onClick={() => openForm(noteForm({ buyer: b.id, name: b.name }))}>Log a call</button></Card>;
}
function Money({ d, b, x }: { d: Desk; b: Buyer; x: Deal }) {
  const h = home(d, x.building_key)!, fair = fairOf(h, x.unit, sizeOf(x.unit)), p = x.price_aed ?? 0;
  const paid = b.care.paid ?? [], sumPaid = paid.filter((q) => q[1] === 'paid').reduce((n, q) => n + q[0], 0), next = paid.find((q) => q[1] === 'due');
  return (
    <Card t={b.is_client ? 'Their home' : 'The home'} right={<Link to={'/desk/deals/' + x.id}>Deal Room</Link>} tag="ENGINE">
      <Link className="in row" to={'/desk/building/' + h.key}><Pic at={h.picture?.src} area={h.area} s={92} h={66} /><span className="sp"><b style={{ fontSize: 15 }}>{h.name}</b><br /><span className="mut">{x.unit} · {h.area}</span><br /><span className={!isReady(h) && h.handover && gap(d.today, h.handover) >= 0 ? 'wn' : 'mut'}>{!isReady(h) && h.handover && gap(d.today, h.handover) >= 0 ? `Filed handover ${short(h.handover)} passed` : handoverLine(h)}{h.pct_built !== null && !isReady(h) ? ` · ${h.pct_built}% built` : ''}</span></span><Rt r={h.rating} /></Link>
      <div className="g4"><Fig inn t={b.is_client ? 'Bought for' : 'Asking'} v={money(p)} s={x.reserved_on ? short(x.reserved_on) : stageName(x.stage)} /><Fig inn t="Fair price now" v={money(fair)} s={h.usual_error ? `usually within ${(h.usual_error * 100).toFixed(1)}%` : 'not published'} /><Fig inn t="Rent, net" v={h.net_yield ? (h.net_yield * 100).toFixed(1) + '%' : '—'} s="a year" /><Fig inn t="Our fee" v={money(p * FEE)} s="2%, before VAT" /></div>
      {paid.length > 0 && <><div className="row"><b className="sp">Payments</b><span className="mut sm">{sumPaid}% paid{next ? `, next ${next[0]}% (${money((p * next[0]) / 100)}) on ${short(next[2])}` : ''}</span></div><div style={{ display: 'flex', height: 14, gap: 3 }}>{paid.map((q, i) => <span key={i} title={`${q[0]}%, ${q[1]}${q[2] ? ' ' + short(q[2]) : ''}`} style={{ flex: q[0], borderRadius: 5, background: q[1] === 'paid' ? '#4ade80' : q[1] === 'due' ? '#fbbf24' : 'rgba(255,255,255,.12)' }} />)}</div></>}
    </Card>
  );
}
type P = { id: string; title: string; status: string; opens: number; waiting: number };
function Pieces({ b }: { b: Buyer }) {
  const [l, set] = useState<P[] | null>(null);
  useEffect(() => void api<{ pieces: P[] }>('/buyers/' + b.id + '/pieces').then((r) => set(r.pieces), () => set([])), [b.id]);
  const s: Record<string, string> = { draft: 'Draft', waiting_ok: 'Waits for the CEO’s OK', ok: 'OK given', planned: 'Planned', posted: 'Posted', put_away: 'Put away' };
  const shown = (l ?? []).filter((p) => p.status !== 'put_away');
  return <Card t="From the Studio" right={<Link to={'/studio/create?buyer=' + b.id}>Make one</Link>}><div className="ls">{shown.slice(0, 5).map((p) => <Link key={p.id} to={'/studio/open/' + p.id}><span className="t"><b>{p.title}</b><small>{s[p.status] ?? (p.opens ? `Sent · opened ${p.opens}×` : 'Sent · not opened yet')}</small></span>{p.waiting > 0 && <Tag>{p.waiting} WAITING</Tag>}</Link>)}{!l && <p className="mut">Opening…</p>}{l && !shown.length && <p className="mut">Nothing made for {first(b.name)} yet. The Studio fills a proposal from this brief in a minute.</p>}</div></Card>;
}
