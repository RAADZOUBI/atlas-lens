import { useState } from 'react';
import { bitText, date, FACT_NAMES, factValue, listingText, OWNER_ASKS, permitLine, titles, type Bit, type Tone } from '../../../shared/media';
import { api } from '../lib/api';
import { copyText, say } from '../lib/store';
import { Dlg } from '../shell/Dlg';
import { Ic } from './kit';
import { blank, CheckBox, Eh, forget, HomeCard, T_ICON, Tones, ToolPage, useDraft } from './tool';

// Listing text: three lengths, three tones, and every fact in it marked with where it came from.

type Len = 'short' | 'medium' | 'long';
const WHERE: Record<Len, string> = { short: 'for a message', medium: 'for a portal', long: 'for our site' };
export function ListingText() {
  const d = useDraft((s) => ({ ...blank('text', s), look: 'none', len: 'medium' as Len, tone: 'Warm' as Tone, title: s ? titles(s.facts)[0] : '', pics: [], caption: '' }));
  const m = d.m, f = m?.facts, [hot, setHot] = useState(''), [ask, setAsk] = useState<string | null>(null), [ans, setAns] = useState(''), [edit, setEdit] = useState(false);
  const len = (m?.len ?? 'medium') as Len, tone = m?.tone ?? 'Warm', bits = f ? listingText(f, len, tone) : [], text = m?.text ?? bitText(bits);
  const used = new Set(bits.flat().filter((b): b is Exclude<Bit, string> => typeof b !== 'string').map((b) => b.f)), known = f ? FACT_NAMES.filter(([id]) => factValue(f, id) !== null) : [], miss = f?.listing ? OWNER_ASKS.filter(([id]) => !f.answers[id]) : [];
  const full = (l: Len) => (f && m ? `${l === 'short' ? '' : (m.title || titles(f)[0]) + '\n\n'}${l === len && m.text ? m.text : bitText(listingText(f, l, tone))}${l === 'short' ? '' : '\n\n' + permitLine(f, m.brand)}` : '');
  const copy = async (l: Len) => { const ok = await copyText(full(l)); say(ok ? `The ${l} text is copied, ${WHERE[l]}.` : 'The browser did not let me copy.'); const id = await d.keep(); if (id) await api('/media/' + id + '/posted', { body: { where: WHERE[l] } }).catch(() => {}); };
  const save = async () => { if (!f?.listing || !ask || !ans.trim()) return; const r = await api('/listing-facts/' + f.listing, { body: { [ask]: ans.trim() } }).then(() => true, (e) => { say(e.message); return false; }); if (r) { forget(); d.reread(); setAsk(null); setAns(''); say('Saved. It is in every length now, and in the brochure.'); } };
  return (
    <ToolPage title="Listing text" d={d} right={f && <span className="sl-pill">{text.length} characters</span>}
      left={m && f && <>
        <HomeCard d={d} /><Eh t="The facts" n={`${known.filter(([id]) => used.has(id)).length} in the text`} />
        <ul className="tl-facts">{known.map(([id, n, src]) => <li key={id} className={hot === id ? 'on' : ''} style={{ opacity: used.has(id) ? 1 : 0.5 }} onMouseEnter={() => setHot(id)} onMouseLeave={() => setHot('')}><span>{n}</span><b>{factValue(f, id)}</b><small>{src}</small></li>)}</ul>
        {miss.length > 0 && <><Eh t="Missing" /><ul className="tl-facts">{miss.map(([id]) => <li key={id}><span>{FACT_NAMES.find((x) => x[0] === id)?.[1]}</span><button type="button" className="lnk" onClick={() => { setAsk(id); setAns(''); }}>Ask the owner</button></li>)}</ul></>}
        <p className="sl-n" style={{ marginTop: 'auto' }}>A fact we do not have is asked for, never made up. {f.listing ? 'The answer joins the text.' : 'This home is not our listing, so only the engine’s facts are here.'}</p>
      </>}
      aside={m && f && <>
        {len !== 'short' && <><Eh t="The title" n="pick one, or type" /><div className="tl-opts">{titles(f).map((t) => <button key={t} type="button" aria-pressed={m.title === t} onClick={() => d.set({ title: t })}>{t}</button>)}</div><input className="tl-in" value={m.title ?? ''} onChange={(e) => d.set({ title: e.target.value })} aria-label="Title" /></>}
        <Eh t="Where it goes" /><div className="tl-ticks">{(['medium', 'long', 'short'] as Len[]).map((l) => <label key={l}><span>{{ medium: 'Property portals', long: 'Our website', short: 'A message' }[l]}<br /><small style={{ marginLeft: 0 }}>{l[0].toUpperCase() + l.slice(1)}, {full(l).length} characters</small></span><button type="button" className="btn sm" style={{ marginLeft: 'auto' }} onClick={() => void copy(l)}>Copy</button></label>)}</div>
        <CheckBox c={d.check} />
        <div className="tl-out"><button type="button" className="cta full" disabled={(d.check?.hold.length ?? 0) > 0} onClick={() => void copy(len)}>Copy the text <Ic d={T_ICON.copy} /></button><p className="sl-n c">The Library remembers when, and for where.</p></div>
      </>}>
      {m && f && <>
        <div className="tl-top"><h1>The text</h1><p>{m.text ? 'You changed it by hand. It stays as you wrote it.' : 'Every marked word is a fact from the left.'}</p></div>
        <div className="chips tight">{(['short', 'medium', 'long'] as Len[]).map((l) => <button key={l} type="button" className="wchip" aria-pressed={len === l} onClick={() => { d.set({ len: l, text: undefined }); setEdit(false); }}>{l[0].toUpperCase() + l.slice(1)} <small>{WHERE[l]}</small></button>)}</div>
        <div className="tl-paper">{len !== 'short' && <h2>{m.title || titles(f)[0]}</h2>}{edit || m.text !== undefined ? <textarea value={text} onChange={(e) => d.set({ text: e.target.value })} rows={14} style={{ width: '100%', border: 0, outline: 0, font: 'inherit', color: 'inherit', background: 'none', resize: 'vertical' }} aria-label="The text" autoFocus={edit} /> : bits.map((p, i) => <p key={i}>{p.map((b, j) => (typeof b === 'string' ? b : <mark key={j} className={hot === b.f ? 'on' : ''} title={FACT_NAMES.find((x) => x[0] === b.f)?.[1]} onMouseEnter={() => setHot(b.f)} onMouseLeave={() => setHot('')}>{b.t}</mark>))}</p>)}{len !== 'short' && <p className="f">{permitLine(f, m.brand)} · data to {date(f.data_as_of)}</p>}</div>
        <div className="chips"><Tones v={tone} on={(t) => { d.set({ tone: t, text: undefined }); setEdit(false); }} /><span style={{ flex: 1 }} />{m.text !== undefined || edit ? <button type="button" className="btn sm" onClick={() => { d.set({ text: undefined }); setEdit(false); }}>Write it again from the facts</button> : <button type="button" className="btn sm" onClick={() => setEdit(true)}>Change it by hand</button>}</div>
      </>}
      {ask && f && <Dlg title={FACT_NAMES.find((x) => x[0] === ask)?.[1] ?? 'Ask'} onClose={() => setAsk(null)}><p>{OWNER_ASKS.find((x) => x[0] === ask)?.[1]}</p><label className="fld">The owner’s answer<input value={ans} onChange={(e) => setAns(e.target.value)} autoFocus placeholder={{ view: 'the marina and the park', floor: '14th', parking: 'two spaces', condition: 'new, never lived in' }[ask]} /></label><div className="acts"><button type="button" className="btn pri" disabled={!ans.trim()} onClick={() => void save()}>Save the answer</button><a className="btn" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`Hello, a quick question about your ${f.beds} in ${f.name}, for the listing: ${OWNER_ASKS.find((x) => x[0] === ask)?.[1]} Thank you, ${f.agent.first}`)}`}>Ask on WhatsApp</a></div></Dlg>}
    </ToolPage>
  );
}
