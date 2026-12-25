import { mon, type Media } from '../shared/media';
import { full } from '../shared/calc';
import { esc } from '../shared/piece';

// A market brief as one buyer opens it: their area first, then the month. Every number is a count of what was registered.

export type BriefFrozen = { kind: 'brief'; media: Media; first: string; area: string | null; agent: { name: string; first: string; phone: string | null; photo: string | null }; agency: { name: string; mark: string; colour: string; colour_dark: string } };
const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(Math.round(n))}%`;
export function briefHtml(f: BriefFrozen): string {
  const b = f.media.brief!, lead = b.numbers.find((n) => n.id === b.lead) ?? b.numbers[0], mine = b.areas.find((a) => a.name === f.area), c = f.agency.colour_dark, max = Math.max(...b.months.map((m) => m.sales)), parts = f.media.head.split(/(?<=\.)\s+/), last = parts.length > 1 ? parts.pop() : '';
  const card = 'background:#0b1424;border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:20px;margin:0 0 14px';
  const blocks = b.blocks.map((id) => b.numbers.find((n) => n.id === id)).filter((n) => n && n.id !== lead.id);
  return `<div class="egx dark" style="max-width:560px;margin:0 auto;padding:22px 18px 120px;color:#eef2fb;font:400 16px/25px Inter,system-ui,sans-serif">
<header style="display:flex;align-items:center;gap:12px;margin-bottom:22px"><i style="width:38px;height:38px;border-radius:11px;background:${esc(c)};display:grid;place-items:center;font:700 15px Inter,sans-serif;color:#fff;font-style:normal">${esc(f.agency.mark)}</i><b style="flex:1">${esc(f.agency.name)}</b><span style="color:#8fa0c0;font-size:14px">${mon(b.month + '-01')}</span></header>
${mine ? `<section data-block="brief" style="${card};background:color-mix(in srgb, ${esc(c)} 22%, #0b1424);border-color:${esc(c)}66"><small style="color:${esc(c)};font-weight:700">${esc(f.first)}, your area first</small><p style="margin:6px 0 0;font-size:17px;line-height:26px">${esc(mine.name)}: ${full(mine.sales)} homes sold in three months, ${pct(mine.pct)} on the same months last year.</p></section>` : ''}
<section data-block="market"><h1 style="font:700 38px/42px Inter,sans-serif;letter-spacing:-.03em;margin:22px 0 16px">${esc(parts.join(' '))}${last ? ` <span style="color:${esc(c)}">${esc(last)}</span>` : ''}</h1>
<div style="display:flex;align-items:flex-end;gap:5px;height:170px;margin:0 0 10px" role="img" aria-label="Flat sales in Dubai by month">${b.months.map((m, i) => `<i style="flex:1;height:${Math.round((m.sales / max) * 100)}%;border-radius:5px 5px 0 0;background:${i === b.months.length - 1 ? esc(c) : '#26324a'}"></i>`).join('')}</div>
<div style="display:flex;justify-content:space-between;color:#8fa0c0;font-size:13px;margin-bottom:16px"><span>${mon(b.months[0].month + '-01')}: ${full(b.months[0].sales)}</span><span>${mon(b.month + '-01')}: ${full(b.months[b.months.length - 1].sales)}</span></div>
<p style="margin:0 0 22px;color:#c6d0e6">${esc(lead.line)}</p></section>
${blocks.map((n) => `<section style="${card}"><small style="color:#8fa0c0">${esc(n!.name)}</small><div style="font:700 28px/36px Inter,sans-serif;letter-spacing:-.02em">${esc(n!.value)}</div><p style="margin:4px 0 0;color:#c6d0e6;font-size:15px;line-height:23px">${esc(n!.line)}</p><small style="color:#66779a">${esc(n!.source)}</small></section>`).join('')}
<section style="${card};display:flex;gap:14px;align-items:flex-start">${f.agent.photo ? `<img src="${esc(f.agent.photo)}" alt="" style="width:52px;height:52px;border-radius:50%;object-fit:cover">` : ''}<div><p style="margin:0">“${esc(b.note)}”</p><small style="color:#8fa0c0">${esc(f.agent.name)}, your agent</small></div></section>
<p style="color:#66779a;font-size:13px;line-height:19px">Counts of registered sales, not a forecast. The newest month may still rise a little. You get this because you said yes to news from us; tell ${esc(f.agent.first)} to stop, any time.</p></div>`;
}
