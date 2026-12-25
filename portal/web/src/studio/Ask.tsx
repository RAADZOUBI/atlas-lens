import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { Piece } from '../../../shared/piece';
import { useDesk, type Desk } from '../desk/data';
import { api } from '../lib/api';
import { copyText, refresh, say, useStudio, type FitHome } from '../lib/store';
import { Frame, Wait } from '../shell/Frame';
import { Head, Ic, P, PageView } from './kit';

// Ask Studio: one line in plain words becomes three drafts, and the next line changes them. With the AI switched on the
// server reads it (server/ask.ts); without it, or when it does not answer, it is read by rule. The pages themselves are
// always made by the Studio's own code, from Atlas data only.

type Angle = 'Lifestyle' | 'Investment' | 'Prestige' | 'Safety';
const ANGLES: [Angle, string][] = [['Lifestyle', 'life around it'], ['Investment', 'the price and the rent'], ['Safety', 'the risk'], ['Prestige', 'the pictures and the place']];
type Read = { buyer: string; n: number; stage: '' | 'ready' | 'off-plan'; angle: Angle; area: string; home: string | null; tool: string | null; homes?: string[]; letter?: string | null };
type Live = { do: 'pages' | 'tool' | 'answer'; buyer: string; homes: string[]; n: number; stage: Read['stage']; angle: Angle; area: string; tool: string | null; letter: string | null; say: string; note: string; ask: string; from: string };
const NUMS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, a: 1, '1': 1, '2': 2, '3': 3, '4': 4 };
export function read(t: string, d: Desk, homes: { key: string; name: string; short: string }[]): Read {
  const s = ' ' + t.toLowerCase().replace(/[.,!?]/g, ' ') + ' ', has = (...w: string[]) => w.some((x) => s.includes(x));
  const b = d.buyers.find((x) => s.includes(' ' + x.name.split(' ')[0].toLowerCase() + ' ') || s.includes(x.name.toLowerCase())), n = Object.entries(NUMS).find(([k]) => new RegExp(`\\b${k}\\b (?:\\w+ ){0,2}(?:homes?|flats?|apartments?|buildings?|beds?)`).test(s))?.[1];
  const h = [...homes].sort((x, y) => y.name.length - x.name.length).find((x) => s.includes(x.name.toLowerCase()) || (x.short.length > 4 && s.includes(x.short.toLowerCase()))) ?? null;
  const tool = has('reel', 'video') ? 'reel' : has('brochure', 'pdf') ? 'brochure' : has(' post', 'instagram') ? 'posts' : has('listing text', 'description', 'portal text') ? 'text' : has('market brief', 'market update', 'newsletter') ? 'brief' : has('payment plan') ? 'calculators/plan' : has('what it costs', 'mortgage', 'monthly') ? 'calculators' : has('rooms', 'furnish', 'interior') ? 'pix' : has(' map', 'photo') ? 'photos' : has('pack') ? 'pack' : null;
  return { buyer: b?.id ?? '', n: h ? 1 : n ?? 3, stage: has('ready') ? 'ready' : has('off-plan', 'off plan') ? 'off-plan' : '', angle: has('invest', 'yield', 'return', 'rent', 'price') ? 'Investment' : has('safe', 'risk', 'late', 'sure') ? 'Safety' : has('view', 'luxur', 'picture', 'best') ? 'Prestige' : 'Lifestyle', area: ['Creek Island', 'Business Bay', 'JVC'].find((a) => s.includes(a.toLowerCase()) || (a === 'Creek Island' && s.includes('creek ')) || (a === 'JVC' && s.includes('jumeirah village'))) ?? '', home: h?.key ?? null, tool };
}
const M = (n: number | null) => (n ? 'AED ' + (n / 1e6).toFixed(2) + 'M' : '');
export function Ask() {
  const [q, setQ] = useSearchParams(), nav = useNavigate(), { d } = useDesk(), { data } = useStudio(); const [t, setT] = useState(q.get('q') ?? ''), [r, setR] = useState<Read | null>(null), [fits, setFits] = useState<FitHome[]>([]), [pv, setPv] = useState<(Piece | null)[]>([null, null]), [note, setNote] = useState(''), [busy, setBusy] = useState('');
  const [said, setSaid] = useState<{ q: string; a: string }[]>([]), [live, setLive] = useState<Live | null>(null), [thinks, setThinks] = useState(''), first = useRef(true);
  const open = (tool: string, home: string | null) => { say(`That is the ${tool.split('/').pop()} tool. It is open, filled already.`); nav(`/studio/${tool}${home ? '?home=' + home : ''}`); };
  const byRule = (text: string) => { if (!d || !data) return; const x = read(text, d, data.buildings); if (x.tool && (x.home || ['brief', 'calculators', 'calculators/plan', 'pix'].includes(x.tool) || !x.buyer)) return open(x.tool, x.home); if (!x.buyer) x.buyer = data.buyers.find((b) => b.viewing && !b.is_client)?.id ?? d.buyers.find((b) => !b.is_client)?.id ?? ''; setR(x); };
  const go = async (text: string) => {
    if (!d || !data || thinks) return;
    setQ(text ? { q: text } : {}, { replace: true });
    if (!d.ai || !text.trim()) return byRule(text);
    setThinks(text);
    try {
      const x = await api<Live>('/ai/studio', { body: { text, before: said, now: r && { buyer: r.buyer, homes, stage: r.stage, area: r.area, angle: r.angle, letter } } });
      setSaid((l) => [...l, { q: text, a: [x.say, x.note].filter(Boolean).join(' ') || 'Done.' }].slice(-4)); setLive(x); setT('');
      if (x.do === 'tool' && x.tool) return open(x.tool, x.homes[0] ?? null);
      if (x.do === 'pages') setR({ buyer: x.buyer, n: x.homes.length, stage: x.stage, angle: x.angle, area: x.area, home: null, tool: null, homes: x.homes, letter: x.letter });
      else if (!r) byRule('');
    } catch (e) { setLive(null); say(`${e instanceof Error ? e.message : 'The AI did not answer.'} It is read by rule instead.`); byRule(text); } finally { setThinks(''); }
  };
  // A word changed by hand: the homes are picked again by rule, and so is the letter.
  const turn = (x: Partial<Read>) => { if (!r) return; setLive(null); setR({ ...r, letter: null, ...('angle' in x ? {} : { homes: undefined }), ...x }); };
  useEffect(() => { if (d && data && first.current) { first.current = false; void go(q.get('q') ?? ''); } }, [!!d, !!data]); // eslint-disable-line react-hooks/exhaustive-deps
  const b = d?.buyers.find((x) => x.id === r?.buyer);
  useEffect(() => { if (r?.buyer) void api<{ homes: FitHome[] }>('/studio/fits/' + r.buyer).then((x) => setFits(x.homes), () => setFits([])); }, [r?.buyer]);
  const homes = useMemo(() => { if (!r) return []; if (r.homes?.length) return r.homes; if (r.home) return [r.home, ...fits.filter((h) => h.key !== r.home).map((h) => h.key)].slice(0, r.n); const l = fits.filter((h) => (!r.stage || (r.stage === 'ready') === !h.off_plan) && (!r.area || h.area === r.area)); return (l.length ? l : fits).slice(0, r.n).map((h) => h.key); }, [r, fits]);
  const few = r && !r.home && !r.homes?.length && fits.length > 0 && fits.filter((h) => (!r.stage || (r.stage === 'ready') === !h.off_plan) && (!r.area || h.area === r.area)).length < r.n;
  useEffect(() => { if (!r || !homes.length) return; let on = true; setPv([null, null]); const ask = (kind: string, hs: string[]) => api<{ piece: Piece }>('/pieces/preview', { body: { kind, buyer: r.buyer || null, homes: hs, angle: r.angle } }).then((x) => x.piece, (e) => { setNote(e.message); return null; }); void Promise.all([ask(homes.length > 1 ? 'comparison' : 'proposal', homes), ask('proposal', homes)]).then((x) => on && setPv(x)); return () => { on = false; }; }, [homes.join(), r?.angle, r?.buyer]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = homes.map((k) => fits.find((h) => h.key === k)).filter((h): h is FitHome => !!h), ag = d?.people.find((p) => p.id === b?.agent_id), letter = r?.letter ? `${r.letter}\n\n${ag?.name.split(' ')[0] ?? ''}` : b ? `Dear ${b.name.split(' ')[0]},\n\n${b.brief.note ? `You told us: ${b.brief.note.replace(/\.$/, '')}. ` : ''}${list.length > 1 ? `These ${list.length} are near what you asked for.` : 'This one is near what you asked for.'}\n\n${list.map((h) => `${h.name}, ${h.area}: ${h.unit}${h.price ? ', ' + M(h.price) : ''}${h.off_plan ? ', off-plan' : ', ready'}${r?.angle === 'Lifestyle' && h.life.schools ? `, with ${h.life.schools} schools and clinics within 2 km` : ''}${r?.angle === 'Safety' && h.risk ? `, risk of a late handover: ${h.risk.toLowerCase()}` : ''}${h.rating && ['AAA', 'AA', 'A'].includes(h.rating) ? `, rated ${h.rating}` : ''}.`).join('\n')}\n\nShall we see them this week?\n\n${ag?.name.split(' ')[0] ?? ''}` : '';
  const take = async (kind: string) => { if (!r) return; setBusy(kind); try { const x = await api<{ id: string }>('/pieces', { body: { kind, buyer: r.buyer || null, homes, angle: r.angle } }); refresh(); nav('/studio/edit/' + x.id); } catch (e) { say(e instanceof Error ? e.message : 'It was not made.'); } finally { setBusy(''); } };
  const Pick = ({ v, of, on, l }: { v: string; of: [string, string][]; on: (v: string) => void; l: string }) => <select value={v} onChange={(e) => on(e.target.value)} aria-label={l}>{of.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>;
  return (
    <Frame mood="studio" title="Ask Studio"><div className="st3 sl tl"><Head trail={<><Link to="/studio">Workbench</Link> / <b>Ask Studio</b></>}><span className="sl-pill">Only from Atlas data · nothing is sent</span></Head>
      <section className="wb-p sl-canvas tl-c" style={{ flex: 1 }}>
        {!d || !r ? <Wait>{thinks ? `“${thinks}”. Reading your buyers and the homes…` : 'Reading your buyers…'}</Wait> : <><p className="tl-say" style={{ margin: '8px 0 0' }}>One page with <Pick l="How many homes" v={String(r.n)} on={(v) => turn({ n: Number(v) })} of={[['1', 'one'], ['2', 'two'], ['3', 'three'], ['4', 'four']]} /> <Pick l="Ready or off-plan" v={r.stage} on={(v) => turn({ stage: v as Read['stage'], home: null })} of={[['', ''], ['ready', 'ready'], ['off-plan', 'off-plan']].map(([a, z]) => [a, z || 'fitting']) as [string, string][]} /> home{r.n > 1 ? 's' : ''} {r.area && 'in '}<Pick l="Area" v={r.area} on={(v) => turn({ area: v, home: null })} of={[['', 'anywhere they asked'], ['Creek Island', 'Creek Island'], ['Business Bay', 'Business Bay'], ['JVC', 'JVC']]} /> for <Pick l="For whom" v={r.buyer} on={(v) => turn({ buyer: v })} of={d.buyers.map((x) => [x.id, x.name])} />, more about <Pick l="More about" v={r.angle} on={(v) => turn({ angle: v as Angle })} of={ANGLES} />.</p><p className="sl-n c" style={{ textAlign: 'center' }}>{thinks ? <span className="row2" style={{ justifyContent: 'center' }}><span className="dots" aria-hidden="true"><i /><i /><i /></span> “{thinks}”</span> : live?.say || 'This is what I understood. Change a violet word, and the three follow.'}</p>{!thinks && (live?.ask || live?.note) && <p className="sl-n c" style={{ textAlign: 'center', color: '#fde68a' }}>{[live.note, live.ask].filter(Boolean).join(' ')}</p>}
          {!homes.length ? <Wait title={fits.length ? 'None left' : 'Nothing fits yet'}>{b?.name.split(' ')[0]}’s brief has nothing to match. {d.me.ceo && <Link className="lnk" to={'/desk/buyers/' + r.buyer}>Fill it in</Link>}</Wait> : <div className="tl-three">
            {([['Side by side', homes.length > 1 ? `to compare the ${homes.length}` : 'one home, in full', homes.length > 1 ? 'comparison' : 'proposal', pv[0]], ['One after the other', 'the whole file, home by home', 'proposal', pv[1]]] as [string, string, string, Piece | null][]).map(([n, s, k, p]) => <div key={n}><div className="v">{p ? <PageView piece={p} /> : <Wait>{note || 'Drawing it…'}</Wait>}</div><span><b className="disp">{n}</b><br /><small style={{ color: 'var(--dim)' }}>{s}</small></span><button type="button" className="cta sm" disabled={!!busy || !p} onClick={() => void take(k)}>{busy === k ? 'Opening…' : 'Take this one'} <Ic d={P.arrow} /></button></div>)}
            <div><div className="v tl-paper" tabIndex={0} role="region" aria-label="The letter" style={{ textAlign: 'left', font: '400 13px/21px Inter, sans-serif', padding: '26px 28px', whiteSpace: 'pre-line', background: '#fff', overflow: 'auto' }}>{letter}</div><span><b className="disp">A letter</b><br /><small style={{ color: 'var(--dim)' }}>your words first, the homes below</small></span><button type="button" className="btn" onClick={async () => { await copyText(letter); say('The letter is copied.', { label: 'Open WhatsApp', href: `https://wa.me/${(b?.phone ?? '').replace(/\D/g, '')}?text=${encodeURIComponent(letter)}` }); }}>Take this one</button></div></div>}
          {few && <p className="sl-n c" style={{ textAlign: 'center', color: '#fde68a' }}>Fewer than {r.n} homes meet all of that, so the nearest are here.</p>}</>}
        <form className="tl-askbar" style={{ marginTop: 'auto' }} onSubmit={(e) => { e.preventDefault(); void go(t); }}><input value={t} onChange={(e) => setT(e.target.value)} placeholder={d?.ai && live ? 'Change it: warmer, swap the second home, only Business Bay' : 'Three ready homes for Layla, more about the schools'} aria-label="Say it in your own words" /><button className="cta" type="submit" disabled={!!thinks}>Ask <Ic d={P.up} /></button></form><p className="sl-n c" style={{ textAlign: 'center' }}>Or name a tool and a building: “a reel for Creek Waters 2”. {d?.ai ? 'Then say what to change, or ask a question.' : 'Free conversation comes with the AI key.'}</p>
      </section></div></Frame>
  );
}
