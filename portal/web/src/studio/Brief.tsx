import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { briefNumbers, mon, type Brief as B, type Media } from '../../../shared/media';
import { cnt, useDesk, person, type Desk } from '../desk/data';
import { api } from '../lib/api';
import { copyText, refresh, say } from '../lib/store';
import { give, pdf, zip } from '../shell/shot';
import { drawBrief, gather, shot } from './art';
import { Ic, P } from './kit';
import { Art, blank, CheckBox, Eh, Seg, Tones, ToolPage, useDraft } from './tool';

// The market brief: one page a month, written from what was registered. It goes only to people who said yes to news.

const make = (d: Desk): B => { const nums = briefNumbers(d.dubai), ms = d.dubai.months.slice(-13); return { month: ms[ms.length - 1].month, scope: 'Dubai', lead: 'sales', blocks: ['areas', 'value', 'price'], note: 'Fewer sales do not say where prices go next. Ask me what sold in the buildings you like.', numbers: nums, months: ms.map((m) => ({ month: m.month, sales: m.sales })), areas: d.dubai.areas.map((a) => ({ name: a.name, pct: a.sales_vs_last_year_pct, sales: a.sales })) }; };
export function MarketBrief() {
  const { d: desk } = useDesk(); const d = useDraft(() => blank('brief', null), false); const m = d.m, b = m?.brief;
  const [who, setWho] = useState<string[] | null>(null), [busy, setBusy] = useState(false), [sent, setSent] = useState<{ buyer: string; name: string; phone: string | null; token: string; agent: string }[] | null>(null);
  useEffect(() => { if (m && !m.brief && desk) void api<{ kit: Media['brand'] }>('/studio/kit').then((r) => { const x = make(desk); d.reset({ ...m, subject: { type: 'number', number: 'sales' }, look: 'brief', brand: r.kit, brief: x, head: x.numbers[0].heads[0], caption: '', pics: [] }); }, () => {}); }, [!!m, !!m?.brief, !!desk]); // eslint-disable-line react-hooks/exhaustive-deps
  const me = desk ? person(desk, desk.me.id) : null, agent = me ? { name: me.name, first: me.name.split(' ')[0], photo: me.photo ? '/' + me.photo.replace(/^\//, '') : null } : null;
  const lead = b?.numbers.find((n) => n.id === b.lead), yes = (desk?.buyers ?? []).filter((x) => x.news_ok === true), no = (desk?.buyers ?? []).filter((x) => x.news_ok !== true), to = who ?? yes.map((x) => x.id);
  const put = (p: Partial<B>, more: Partial<Media> = {}) => d.set((o) => ({ brief: { ...(o.brief as B), ...p }, ...more }));
  const page = async (type: 'image/png' | 'image/jpeg') => { if (!m) throw new Error('Nothing to draw.'); const p = await gather(m, agent?.photo ? [agent.photo] : []); return shot(1240, 1754, (g) => drawBrief(g, 1240, 1754, m, p, agent, null), type, 0.92); };
  const files = async () => { setBusy(true); try { const jp = await page('image/jpeg'), pn = await page('image/png'), n = `Market brief ${mon(b!.month + '-01', true)}`; give(await zip([{ name: n + '.pdf', body: await pdf([jp]) }, { name: n + '.png', body: pn.blob }]), n + '.zip'); } catch (e) { say(e instanceof Error ? e.message : 'The files were not made.'); } finally { setBusy(false); } };
  const send = async () => { const id = await d.keep(); if (!id) return; setBusy(true); try { const r = await api<{ sent: NonNullable<typeof sent> }>('/media/' + id + '/send', { body: { buyers: to } }); setSent(r.sent); refresh(); say(`${r.sent.length} pages are made, one for each. Send each from your own WhatsApp.`); } catch (e) { say(e instanceof Error ? e.message : 'It was not sent.'); } finally { setBusy(false); } };
  const msg = (x: NonNullable<typeof sent>[number]) => `Hi ${x.name.split(' ')[0]}, ${mon(b!.month + '-01', true).split(' ')[0]} in one page: ${m!.head} Your area comes first.\n${location.origin}/p/${x.token}\n${x.agent}`;
  return (
    <ToolPage title="Market brief" d={d} trail={<><Link to="/studio">Workbench</Link> / <b>Market brief</b></>} right={b && <span className="sl-pill">All of Dubai · <b>{mon(b.month + '-01', true)}</b></span>}
      left={b && m && <><Eh t="What moved" n="the biggest first" />
        {[...b.numbers].sort((x, y) => y.size - x.size).map((n) => { const L = n.id === b.lead, on = b.blocks.includes(n.id); return <div key={n.id} className={'tl-num' + (L ? ' on' : '')}><div><b>{n.name}</b><strong>{n.change}</strong></div><span className="bar"><i style={{ width: Math.min(100, n.size * 1.4) + '%' }} /></span><div><small>{n.value}</small>{L ? <em>Leads</em> : <span className="row2"><button type="button" className="lnk" onClick={() => put({ lead: n.id }, { head: n.heads[0] })}>Lead with it</button><button type="button" className="lnk" onClick={() => put({ blocks: on ? b.blocks.filter((z) => z !== n.id) : [...b.blocks, n.id].slice(-4) })}>{on ? 'Take out' : 'Use it'}</button></span>}</div></div>; })}
        <p className="sl-n" style={{ marginTop: 'auto' }}><b>Kept out:</b> Fear and Greed, the market phase, and the median price, because it moves with the mix of homes sold.</p></>}
      aside={b && m && (sent ? <><Eh t="Each from their own agent" n={`${cnt(sent.length, 'page')}`} />{sent.map((x) => <div key={x.buyer} className="sl-row"><span><b>{x.name}</b><small><a className="lnk" href={'/p/' + x.token} target="_blank" rel="noopener noreferrer">See the page</a></small></span><a className="btn sm" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${(x.phone ?? '').replace(/\D/g, '')}?text=${encodeURIComponent(msg(x))}`}>WhatsApp</a><button type="button" className="lnk" onClick={async () => say((await copyText(msg(x))) ? 'Copied.' : 'Not copied.')}>Copy</button></div>)}<p className="sl-n">Opens and questions come back to the Desk.</p><button type="button" className="btn" onClick={() => setSent(null)}>Back</button></> : <>
        <Eh t="Who gets it" n={`${to.length} of ${yes.length} said yes`} />
        <div className="tl-ticks">{yes.map((x) => <label key={x.id}><input type="checkbox" checked={to.includes(x.id)} onChange={() => setWho(to.includes(x.id) ? to.filter((z) => z !== x.id) : [...to, x.id])} />{x.name}<small>{x.brief.areas?.[0] ?? x.kind}</small></label>)}{no.map((x) => <label key={x.id} style={{ opacity: 0.55 }}><input type="checkbox" disabled checked={false} />{x.name}<small>{x.news_ok === false ? 'said no' : (desk?.me.ceo ? <Link className="lnk" to={'/desk/buyers/' + x.id}>ask first</Link> : 'ask first')}</small></label>)}</div>
        {!yes.length && <p className="sl-n x">No one has said yes to news yet. Ask them, then tick it on their page in the Desk.</p>}
        <CheckBox c={d.check} />
        <div className="tl-out"><button type="button" className="cta full" disabled={busy || !to.length || (d.check?.hold.length ?? 0) > 0} onClick={() => void send()}>{busy ? 'One moment…' : `Make ${to.length} page${to.length === 1 ? '' : 's'}`} <Ic d={P.arrow} /></button><button type="button" className="btn" disabled={busy} onClick={() => void files()}>PDF and picture</button><Link className="lnk" style={{ textAlign: 'center' }} to="/studio/posts?about=number">Make it a public post</Link><p className="sl-n c">Only people who said yes to news. A public post needs the CEO’s OK.</p></div>
      </>)}>
      {!b || !m ? <p className="sl-n">Reading the month…</p> : <><div className="tl-top"><h1>The front page</h1><p>Filled already. Change the words at the side; the numbers are read.</p></div>
        <div className="tl-brief"><Art w={1240} h={1754} m={m} extra={agent?.photo ? [agent.photo] : []} draw={(g, w, h, p) => drawBrief(g, w, h, m, p, agent, null)} label="The brief" scale={1.2} />
          <div className="tl-side"><h3 className="disp">The headline</h3><p className="sl-n">Written from the number that leads.</p><div className="tl-opts">{lead?.heads.map((h) => <button key={h} type="button" aria-pressed={m.head === h} onClick={() => d.set({ head: h })}>{h}</button>)}</div><textarea className="tl-in" rows={2} value={m.head} onChange={(e) => d.set({ head: e.target.value })} aria-label="Headline" />
            <h3 className="disp">Tone</h3><Tones v={m.tone} on={(t) => put({ note: { Warm: 'Fewer sales do not say where prices go next. Ask me what sold in the buildings you like.', Plain: 'This is what was registered. For one building, ask me.', Formal: 'The figures are registered sales. I am at your service for details on any building.' }[t] }, { tone: t })} />
            <h3 className="disp">Your note</h3><textarea className="tl-text" rows={4} value={b.note} onChange={(e) => put({ note: e.target.value })} aria-label="Your note" /><p className="sl-n">On each page it is signed by that buyer’s own agent.</p>
            <h3 className="disp">On the page</h3><Seg v="" on={(id) => put({ blocks: b.blocks.filter((z) => z !== id) })} of={b.blocks.filter((z) => z !== b.lead).map((z): [string, string] => [z, `${b.numbers.find((n) => n.id === z)?.name} ×`])} /></div></div></>}
    </ToolPage>
  );
}
