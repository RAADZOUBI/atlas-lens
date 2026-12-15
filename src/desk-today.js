// ---------- Atlas Desk · Today (branch `desk`, 9 Dec 2026) ----------
// Raed, 9 Dec 2026: "Build the Today view from that file [data/engine/engine-today.json] and change nothing in it."
// The file is the engine's: Yesterday (DLD flat sales, month by month), Today (what the scores did since an earlier date)
// and Tomorrow (Forward leaders and laggards, filed handovers, launches). This view reads it as written, after desk.js has
// checked it against the manifest (size, checksum, data date, engine version). It counts and orders rows and scales bars;
// it adds no number of its own: no difference, no average, no total the file does not give.
// Loaded before desk.js (build.py); everything here runs only when desk.js calls it.

const DKDAYS=[['yesterday','Yesterday','What happened'],['today','Today','What changed'],['tomorrow','Tomorrow','What is coming']];
// the kinds of change, in the order a CEO needs them
const DKKINDS=[['newly_severe','Severe risk','sev',n=>n===1?'1 project moved to Severe risk':`${dkInt(n)} projects moved to Severe risk`],
  ['new_buy','New Buy','buy',n=>n===1?'1 project became Buy':`${dkInt(n)} projects became Buy`],
  ['buy_dropped','Buy dropped','drop',n=>n===1?'1 project lost its Buy call':`${dkInt(n)} projects lost their Buy call`],
  ['rating_down','Rating down','down',n=>n===1?'1 rating went down':`${dkInt(n)} ratings went down`],
  ['rating_up','Rating up','up',n=>n===1?'1 rating went up':`${dkInt(n)} ratings went up`],
  ['newly_scored','First rated','new',n=>n===1?'1 project was rated for the first time':`${dkInt(n)} projects were rated for the first time`]];
const DKICO={chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',sev:'<path d="M12 4l9 16H3zM12 10v4M12 17v.5"/>',up:'<path d="M12 19V5M6 11l6-6 6 6"/>',
  down:'<path d="M12 5v14M6 13l6 6 6-6"/>',buy:'<path d="M5 12l5 5 9-10"/>',drop:'<path d="M6 6l12 12M18 6L6 18"/>',new:'<path d="M12 5v14M5 12h14"/>',
  cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',spark:'<path d="M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',
  fwd:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',pin:'<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  grid:'<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>'};
const dkIco=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${DKICO[k]||''}</svg>`;

// ---- numbers as the file writes them (no rounding beyond dropping a trailing .0) ----
const dkW=v=>dkHas(v)?Number(v).toLocaleString('en-US',{maximumFractionDigits:2}):'—';
const dkPW=v=>dkHas(v)?`${v>0?'+':v<0?'−':''}${Math.abs(Number(v)).toLocaleString('en-US',{maximumFractionDigits:2})}%`:'—';
const dkUD=v=>dkHas(v)?(v>0?'up':v<0?'dn':''):'';
const dkMonL=s=>{const m=/^(\d{4})-(\d{2})/.exec(s||'');return m?`${DKMON[+m[2]-1]} ${m[1]}`:String(s||'')};
const dkMonLong=s=>{const m=/^(\d{4})-(\d{2})/.exec(s||'');return m?`${['January','February','March','April','May','June','July','August','September','October','November','December'][+m[2]-1]} ${m[1]}`:String(s||'')};
// "2026-09 to 2026-11" → "Sep–Nov 2026"
const dkSpan=s=>{const m=/^(\d{4})-(\d{2})\s+to\s+(\d{4})-(\d{2})$/.exec(s||'');if(!m)return String(s||'');
  return m[1]===m[3]?`${DKMON[+m[2]-1]}–${DKMON[+m[4]-1]} ${m[1]}`:`${DKMON[+m[2]-1]} ${m[1]} – ${DKMON[+m[4]-1]} ${m[3]}`};
// "2026-09-02 to 2026-11-30" → "2 Sep – 30 Nov 2026"
const dkDSpan=s=>{const m=/^(\d{4}-\d{2}-\d{2})\s+to\s+(\d{4}-\d{2}-\d{2})$/.exec(s||'');if(!m)return String(s||'');
  return m[1].slice(0,4)===m[2].slice(0,4)?`${dkDate(m[1]).replace(/ \d{4}$/,'')} – ${dkDate(m[2])}`:`${dkDate(m[1])} – ${dkDate(m[2])}`};
// a word for the direction the file's own percentage points
const dkWay=(v,up,dn,same)=>!dkHas(v)?'':v>0?up:v<0?dn:same;

// ---- the file's areas, matched to the manifest's map files by name ----
const dkAreaFile=a=>{const f=DK.man&&DK.man.files.find(x=>/-map\.geojson$/.test(x.file)&&x.area===a);return f?f.file:''};
const dkAreas=()=>DK.man?DK.man.files.filter(x=>/-map\.geojson$/.test(x.file)&&x.area).map(x=>x.area):[];
const DKFWD='forward-scores-dubai.csv';

// ---- small parts ----
function dkPost(o){return `<article class="dkpost${o.cls?' '+o.cls:''}"${o.id?` id="${o.id}"`:''}><header class="ph"><span class="av ${o.av||''}">${o.ico}</span><div><b>${o.who||'Atlas Engine'}</b><span class="k">${o.when||''}</span></div>${o.tag||''}</header>${o.title?`<h2>${o.title}</h2>`:''}${o.body||''}${o.foot?`<footer>${o.foot}</footer>`:''}</article>`}
function dkBrief(label,html,d,ag){if(DK.v2)ag='';return `<section class="dkbrief" aria-label="The brief"><p class="lb">${dkIco('spark')}The brief · ${dkE(label)}</p>${ag?`<p class="tx ag">${dkDemoTag()}${ag}</p>`:''}<p class="tx mk">${html}</p>
  <p class="mt">Atlas Engine · <code>engine-today.json</code> · made ${dkDate(d.made)} · data to ${dkDate(DK.man.data_as_of)}</p></section>`}
const dkStat=(l,v,u,ch,chl)=>`<div class="dkst1"><span>${l}</span><b>${v}</b>${u?`<small>${u}</small>`:''}${dkHas(ch)?`<em class="${dkUD(ch)}">${dkPW(ch)}${chl?` <i>${chl}</i>`:''}</em>`:''}</div>`;
const dkNoteP=t=>t?`<p class="dknt">${dkE(t)}</p>`:'';
const dkRb=r=>r==='pending'||!r?'<span class="dkr nr">Pending</span>':`<span class="dkr">${dkE(r)}</span>`;
const dkTb=t=>/^(Buy|Hold|Wait)$/.test(t||'')?`<span class="dkt ${t.toLowerCase()}">${t}</span>`:`<span class="dkt no">${dkE(t||'—')}</span>`;
const dkKb=r=>r?`<span class="dkrk ${dkRiskCl(r)}">${dkE(r)}</span>`:'<span class="dkna">—</span>';
// columns: bars from zero (counts, values, shares) or a line between the lowest and highest month (prices)
function dkCols(cols,o){o=o||{};const vs=cols.map(c=>c.v).filter(dkHas).map(Number);if(!vs.length)return '';
  let lo=0,hi=o.max!=null?o.max:Math.max(...vs);
  if(o.line){const mn=Math.min(...vs),mx=Math.max(...vs),pad=(mx-mn)*.2||1;lo=mn-pad;hi=mx+pad}
  const h=v=>dkHas(v)&&hi>lo?Math.max(0,Math.min(100,(Number(v)-lo)/(hi-lo)*100)):0;
  const pts=o.line?cols.map((c,i)=>dkHas(c.v)?`${i+.5},${(100-h(c.v)).toFixed(2)}`:'').filter(Boolean).join(' '):'';
  const tag=o.pick?'button':'div';
  return `<div class="dkmc${o.line?' line':''}" ${o.pick?'role="group"':'role="img"'} aria-label="${dkE(o.label||'')}">${o.line?`<svg viewBox="0 0 ${cols.length} 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`:''}${cols.map((c,i)=>
    `<${tag}${o.pick?` type="button" data-dkymo="${i}" aria-pressed="${!!c.on}" aria-label="${dkE(c.t)}"`:` title="${dkE(c.t)}"`} class="col${c.on?' on':''}"><span class="v">${dkE(c.vt)}</span><span class="b">${o.line?`<i class="dot" style="bottom:${h(c.v).toFixed(1)}%"></i>`:`<i style="height:${h(c.v).toFixed(1)}%"></i>`}</span><span class="m">${dkE(c.l)}${c.y?`<small>${dkE(c.y)}</small>`:''}</span></${tag}>`).join('')}</div>`}
function dkAreaChips(){const A=dkAreas();return `<div class="dkchips" role="group" aria-label="Area"><button type="button" data-dkta="" aria-pressed="${!DK.ta}">All three areas</button>${A.map(a=>`<button type="button" data-dkta="${dkE(a)}" aria-pressed="${DK.ta===a}">${dkE(a)}</button>`).join('')}</div>`}

// ---- one project that changed, a Forward row, a handover ----
const dkNm=n=>n==null||n===''||String(n).toLowerCase()==='nan'?'No name in the file':n;
function dkItem(i){const k=i.kind,f=dkAreaFile(i.area);
  const ch=k==='new_buy'||k==='buy_dropped'?`${dkTb(i.was)}<i class="ar">→</i>${dkTb(i.now)}`:k==='newly_severe'?`${dkKb(i.was)}<i class="ar">→</i>${dkKb(i.now)}`:`${dkRb(i.was)}<i class="ar">→</i>${dkRb(i.now)}`;
  const inner=`<span class="nm"><b>${dkE(dkNm(i.name))}</b><span class="sb">${dkE(i.area)}${i.dld_project_no?' · DLD '+dkE(i.dld_project_no):''}</span>${dkVerdict(i)}</span>
    <span class="ch">${ch}</span><span class="ma"><span>Market Atlas</span><b>${dkHas(i.market_atlas_was)?dkNum(i.market_atlas_was,1):'—'} → ${dkNum(i.market_atlas_now,1)}</b></span>`;
  return f&&i.engine_building_key?`<button type="button" class="dkit" data-dkcard="${dkE(f+'|'+i.engine_building_key)}" aria-pressed="false">${inner}</button>`:`<div class="dkit">${inner}</div>`}
function dkFrow(x){const p={...x,timing:x.timing_learned};const s=dkSc(x.forward_score,x.forward_conf_pct);
  return `<button type="button" class="dkit fw" data-dkcard="${dkE(DKFWD+'|pn:'+x.pn)}" aria-pressed="false"><span class="nm"><b>${dkE(x.name)}</b><span class="sb"><span class="cap">${dkE(x.area_l||'')}</span>${x.pn!=null?' · DLD '+dkE(x.pn):''}</span>${dkVerdict(x)}</span>
    <span class="ch">${dkChip(p)}</span><span class="ma"><span>Forward</span>${dkVal(x.forward_score,x.forward_conf_pct,v=>v.toFixed(1))}${s.v!=null?`<em>${dkPts(x.forward_vs_area_pct)} vs area · ${dkPts(x.forward_low_pct).replace(' pts','')} to ${dkPts(x.forward_high_pct)}</em>${dkCf(x.forward_conf_pct)}`:''}</span></button>`}
function dkHrow(h){const f=dkAreaFile(h.area),pc=dkHas(h.progress_pct)?Math.max(0,Math.min(100,+h.progress_pct)):null;
  const inner=`<span class="nm"><b>${dkE(h.name)}</b><span class="sb">${dkE(h.area)}${h.dld_project_no!=null?' · DLD '+dkE(h.dld_project_no):''} · filed ${dkDate(h.filed_handover)}</span>${h.engine_building_key?'':'<span class="dkwhy">The file gives no engine key for this project, so it has no card.</span>'}</span>
    <span class="dkpg">${pc==null?'<span class="dkna">no progress reading</span>':`<span class="bar"><i style="width:${pc}%"></i></span><em>${dkW(h.progress_pct)}% built${h.progress_date?' · '+dkDate(h.progress_date):''}</em>`}</span>
    <span class="ch rk">${dkKb(h.risk)}${dkHas(h.late_handover_chance_pct)?`<em>${dkW(h.late_handover_chance_pct)}% chance of a late handover</em>`:''}</span>`;
  return f&&h.engine_building_key?`<button type="button" class="dkit ho" data-dkcard="${dkE(f+'|'+h.engine_building_key)}" aria-pressed="false">${inner}</button>`:`<div class="dkit ho">${inner}</div>`}

// ---- Yesterday: what happened ----
const DKYM=[['sales','Sales','sales',v=>dkW(v),{}],['median','Median price','median_aed_sqm',v=>dkW(v),{line:true}],['offplan','Off-plan share','offplan_share_pct',v=>dkW(v)+'%',{max:100}],['value','Value','value_aed_bn',v=>dkW(v),{}]];
function dkY(d){const y=d.yesterday||{},L=y.last_3_months||{},ms=y.months||[],M=DKYM.find(x=>x[0]===DK.ym)||DKYM[0];
  const on=DK.ymo!=null&&ms[DK.ymo]?DK.ymo:ms.length-1,mo=ms[on]||{};
  const brief=dkBrief('Yesterday',`In ${dkSpan(L.months)}, DLD registered <b>${dkW(L.sales)}</b> flat sales in Dubai, ${dkHas(L.sales_vs_last_year_pct)&&+L.sales_vs_last_year_pct!==0?`${dkW(Math.abs(L.sales_vs_last_year_pct))}% ${dkWay(L.sales_vs_last_year_pct,'more','fewer')} than`:'as many as'} in ${dkSpan(L.compared_with)}. The median price was <b>${dkW(L.median_aed_sqm)} AED/m²</b>, ${dkHas(L.price_vs_last_year_pct)&&+L.price_vs_last_year_pct!==0?`${dkW(Math.abs(L.price_vs_last_year_pct))}% ${dkWay(L.price_vs_last_year_pct,'higher','lower')} than`:'the same as'} a year earlier. Off-plan was ${dkW(L.offplan_share_pct)}% of sales.`,d,dkAgBrief('yesterday'));
  const cols=ms.map((m,i)=>{const [yy,mm]=String(m.month||'').split('-');return {v:m[M[2]],vt:M[3](m[M[2]]),l:DKMON[+mm-1]||m.month,y:i===0||mm==='01'?yy:'',on:i===on,t:`${dkMonL(m.month)}: ${M[3](m[M[2]])}`}});
  const p1=dkPost({ico:dkIco('chart'),av:'cy',when:`DLD flat sales · ${dkMonL(ms[0]&&ms[0].month)} to ${dkMonL(ms[ms.length-1]&&ms[ms.length-1].month)}`,title:'Dubai flat sales, month by month',
    body:`<div class="dkpills" role="group" aria-label="Measure">${DKYM.map(([k,n])=>`<button type="button" data-dkym="${k}" aria-pressed="${M[0]===k}">${n}</button>`).join('')}</div>
      ${dkCols(cols,{...M[4],pick:true,label:`${M[1]} by month`})}
      <p class="dkmd"><b>${dkMonLong(mo.month)}</b><span>${dkW(mo.sales)} sales</span><span>median ${dkW(mo.median_aed_sqm)} AED/m²</span><span>off-plan ${dkW(mo.offplan_share_pct)}%</span><span>AED ${dkW(mo.value_aed_bn)} bn</span></p>
      ${dkNoteP(y.scope)}${dkNoteP(y.completeness)}`});
  const p2=dkPost({ico:dkIco('cal'),av:'cy',when:`${dkSpan(L.months)} against ${dkSpan(L.compared_with)}`,title:'The last three months against a year earlier',
    body:`<div class="dkst">${dkStat('Flat sales',dkW(L.sales),'',L.sales_vs_last_year_pct,'on a year')}${dkStat('Median price',dkW(L.median_aed_sqm),'AED/m²',L.price_vs_last_year_pct,'on a year')}${dkStat('Off-plan share',dkW(L.offplan_share_pct)+'%','of sales')}</div>`});
  const EA=y.engine_areas||[];
  const p3=EA.length?dkPost({ico:dkIco('pin'),av:'cy',when:`DLD sales · ${dkSpan(L.months)}`,title:'The engine\'s three areas',
    body:`<div class="dkea">${EA.map(a=>{const f=dkAreaFile(a.engine_area);return `<div class="dkea1"><p class="k">${dkE(a.dld_area)} in DLD</p><h3>${dkE(a.engine_area)}</h3>
      ${dkStat('Sales',dkW(a.sales),'',a.sales_vs_last_year_pct,'on a year')}${dkStat('Median price',dkW(a.median_aed_sqm),'AED/m²',a.price_vs_last_year_pct,'on a year')}<p class="op">Off-plan ${dkW(a.offplan_share_pct)}% of sales</p>
      ${f?`<button type="button" class="dkbtn sm" data-dkgo="${dkE(f)}">Open in Stockyard</button>`:''}</div>`}).join('')}</div>`}):'';
  const BA=y.busiest_areas_3_months||[],mx=Math.max(1,...BA.map(a=>+a.sales||0)),eng=Object.fromEntries(EA.map(a=>[a.dld_area,a.engine_area]));
  const p4=BA.length?dkPost({ico:dkIco('grid'),av:'cy',when:`DLD flat sales · ${dkSpan(L.months)}`,title:'The busiest areas',
    body:`<div class="dkba">${BA.map((a,i)=>`<div class="dkba1"><span class="rk">${i+1}</span><span class="nm"><b>${dkE(a.dld_area)}</b><span class="sb">off-plan ${dkW(a.offplan_share_pct)}%${eng[a.dld_area]?` · <span class="eg">${dkE(eng[a.dld_area])} in the engine</span>`:''}</span></span>
      <span class="br"><span class="bar"><i style="width:${(Math.max(0,+a.sales||0)/mx*100).toFixed(1)}%"></i></span><b>${dkW(a.sales)}</b><em class="${dkUD(a.sales_vs_last_year_pct)}">${dkPW(a.sales_vs_last_year_pct)}</em></span>
      <span class="pr"><b>${dkW(a.median_aed_sqm)}</b><em>AED/m² · <i class="${dkUD(a.price_vs_last_year_pct)}">${dkPW(a.price_vs_last_year_pct)}</i></em></span></div>`).join('')}</div>
      <p class="dknt">Sales and prices against the same months a year earlier.</p>`}):'';
  return brief+(DK.v2?'':dkRecap())+p1+p2+p3+p4}

// ---- Today: what changed since the earlier date ----
function dkT(d){const t=d.today||{},C=t.counts||{},then=dkDate(t.compared_with),now=dkDate(DK.man.data_as_of),items=t.items||[];
  const brief=dkBrief('Today',`In the engine's three areas, between ${then} and ${now}, <b>${dkInt(C.rating_up)}</b> ratings went up and <b>${dkInt(C.rating_down)}</b> went down. <b>${dkInt(C.new_buy)}</b> projects became Buy and <b>${dkInt(C.buy_dropped)}</b> lost their Buy call. ${dkInt(C.newly_severe)} moved to Severe risk${dkHas(C.newly_scored)?` and ${dkInt(C.newly_scored)} ${C.newly_scored===1?'was':'were'} rated for the first time`:''}.`,d,dkAgBrief('today'));
  const AO=dkOpenC('today'),ar=DK.cz&&!DK.v2?DKRA.map(([k,n,cl])=>`<button type="button" data-dktk="${k}" aria-pressed="${DK.tk===k}" class="${cl}"><span class="rg">${dkInt(AO.filter(c=>c.ring===k).length)}<i class="dm" aria-hidden="true"></i></span><span>${n}</span></button>`).join('')+'<span class="sep" aria-hidden="true"></span>':'';
  const rings=`<div class="dkrings" role="group" aria-label="Show one kind of case or change"><button type="button" data-dktk="" aria-pressed="${!DK.tk}" class="all"><span class="rg">${dkIco('spark')}</span><span>All</span></button>${ar}${DKKINDS.map(([k,n,cl])=>`<button type="button" data-dktk="${k}" aria-pressed="${DK.tk===k}" class="${cl}"><span class="rg">${dkInt(C[k])}</span><span>${n}</span></button>`).join('')}</div>`;
  const BA=t.by_area||[],tt=(a,b)=>`<span class="tn">${dkW(a)} <i>→</i> <b>${dkW(b)}</b></span>`;
  const tab=!DK.tk&&BA.length?dkPost({ico:dkIco('pin'),av:'cy',when:`${then} → ${now}`,title:'The three areas, then and now',
    body:`<div class="dktw"><table class="dktb"><thead><tr><th scope="col">Area</th><th scope="col">Scored</th><th scope="col">Ratings up / down</th><th scope="col">Buy</th><th scope="col">Wait</th><th scope="col">Severe risk</th><th scope="col">Median Market Atlas</th></tr></thead>
      <tbody>${BA.map(a=>`<tr${DK.ta===a.area?' class="on"':''}><th scope="row">${dkE(a.area)}</th><td>${tt(a.scored_then,a.scored_now)}</td><td><span class="tn"><b class="up">${dkW(a.rating_up)}</b> / <b class="dn">${dkW(a.rating_down)}</b></span></td><td>${tt(a.buy_then,a.buy_now)}</td><td>${tt(a.wait_then,a.wait_now)}</td><td>${tt(a.severe_then,a.severe_now)}</td><td>${tt(a.median_market_atlas_then,a.median_market_atlas_now)}</td></tr>`).join('')}</tbody></table></div>
      ${dkNoteP(t.basis)}`}):'';
  const posts=DKKINDS.filter(([k])=>!DK.tk||DK.tk===k).map(([k,n,cl,head])=>{const all=items.filter(i=>i.kind===k),rows=all.filter(i=>!DK.ta||i.area===DK.ta);
    if(!all.length&&!dkHas(C[k]))return '';
    const go=dkAreaFile(DK.ta)||(DK.man.files.find(f=>/-map\.geojson$/.test(f.file))||{}).file||'';
    return dkPost({ico:dkIco(cl),av:cl,when:`${n} · ${then} → ${now}`,title:head(+C[k]||0),
      body:rows.length?`<div class="dkits">${rows.map(dkItem).join('')}</div>`:`<p class="dknt">${all.length?`None of the projects the engine lists here is in ${dkE(DK.ta)}.`:'The engine lists no projects for this.'}</p>`,
      foot:`<span>Showing ${dkInt(rows.length)} of ${dkInt(C[k])}${t.items_note?` · ${dkE(t.items_note)}`:''}</span>${go?`<button type="button" class="dkbtn sm" data-dkgo="${dkE(go)}">Open Stockyard</button>`:''}`})}).join('');
  const ag=!DK.v2&&(!DK.tk||DK.tk.indexOf('a:')===0)?dkAgFeed('today'):'';
  return brief+rings+dkAreaChips()+ag+tab+posts}

// ---- the market phase (engine-today.json `phase`, engine 10 Dec 2026): the engine's phase rule and each area's phase reading ----
// The file gives the phase, its numbers, the history and, per area, the readings and ranks; the Desk sorts the rows and shows them.
const DKPHC={Rising:'ri',Peak:'pk',Falling:'fa',Bottom:'bo'};
const DKPS=[['now','reading_now','Reading now'],['turn','reading_if_turns','If it turns'],['people','people','People'],['life','life','Life'],['arrivals','arrivals','Arrivals'],['supply','supply_rank','Supply ahead'],['yield','yield_rank','Yield']];
const DKPLB={heavy_supply_ahead:['Heavy supply ahead','fall'],high_life:['High Life','life'],held_up_in_last_fall:['Held in the 2015–20 fall','hold'],led_last_rise:['Led the 2021–23 rise','lead'],fell_most_in_last_fall:['Fell most 2015–20','fall']};
const dkPhB=p=>p?`<span class="dkph ${DKPHC[p]||''}">${dkE(p)}</span>`:'';
function dkPhLine(d){const P=d.phase;if(!P||!P.now)return '';const N=P.now;
  return `By the engine's phase rule, Dubai is at <b>${dkE(N.phase)}</b> (${dkE(N.year)} to ${dkDate(N.to_date)}): prices ${dkPW(N.price_change_pct)} on last year, home sales ${dkPW(N.sales_change_pct)} on the same months. `}
function dkPhase(d){const P=d.phase;if(!P||!P.now)return '';const N=P.now,L=N.last_3_months||{},A=P.areas||[],M=P.model||{};
  const S=DKPS.find(x=>x[0]===DK.ps)||DKPS[0],k=S[1],rows=A.filter(a=>dkHas(a[k])).sort((a,b)=>b[k]-a[k]),shown=DK.pa?rows:rows.slice(0,12);
  const side=N.side==='rising'?'a rising market':'a falling market',other=N.if_turns;
  const hist=(P.history||[]).map(h=>`<span class="dkphy ${DKPHC[h.phase]||''}" title="${dkE(`${h.year}${h.to_date?' to '+dkDate(h.to_date):''}: ${h.phase} · price ${dkPW(h.price_change_pct)} · home sales ${dkPW(h.sales_change_pct)} · off-plan ${dkW(h.offplan_share_pct)}%`)}"><b>${dkE(h.year)}</b><i>${dkE(h.phase)}</i></span>`).join('');
  const lb=a=>(a.labels||[]).map(l=>DKPLB[l]?`<span class="dkpl ${DKPLB[l][1]}">${DKPLB[l][0]}</span>`:'').join('');
  const tab=`<div class="dktw"><table class="dktb dkpht"><thead><tr><th scope="col">Area · DLD</th><th scope="col">Reading now</th><th scope="col">If it turns</th><th scope="col">People</th><th scope="col">Life</th><th scope="col">Arrivals</th><th scope="col">Supply ahead</th><th scope="col">Yield</th><th scope="col">AED/m²</th><th scope="col">Last year</th><th scope="col">From the tests</th></tr></thead>
    <tbody>${shown.map(a=>`<tr><th scope="row">${dkE(a.area)}<small>${dkInt(a.home_sales_ytd)} home sales</small>${(S[0]==='life'||S[0]==='arrivals')&&a.life_why?`<small class="dkwhy">${dkE(a.life_why)}</small>`:''}${S[0]==='supply'&&dkHas(a.units_due_5y)?`<small class="dkwhy">${dkInt(a.units_due_5y)} homes due within 5 years</small>`:''}</th><td><span class="dkrk2">${dkInt(a.reading_now)}</span></td><td><span class="dkrk2 o">${dkInt(a.reading_if_turns)}</span></td><td class="tn">${dkInt(a.people)}</td><td class="tn"${a.life_why?` title="${dkE(a.life_why)}"`:''}>${dkHas(a.life)?dkInt(a.life):'—'}</td><td class="tn">${dkHas(a.arrivals)?dkInt(a.arrivals):'—'}</td><td class="tn"${dkHas(a.units_due_5y)?` title="${dkE(dkInt(a.units_due_5y)+' homes due within 5 years')}"`:''}>${dkHas(a.supply_pct)?dkInt(a.supply_pct)+'%':'—'}</td><td class="tn">${dkHas(a.yield_pct)?dkW(a.yield_pct)+'%':'—'}</td>
      <td class="tn">${dkInt(a.price_aed_sqm)}</td><td class="tn ${dkUD(a.momentum_pct)}">${dkPW(a.momentum_pct)}</td><td>${lb(a)}</td></tr>`).join('')}</tbody></table></div>`;
  return dkPost({ico:dkIco('fwd'),av:'ph',when:`Market phase · Dubai, ${dkE(N.year)} to ${dkDate(N.to_date)}`,title:`Dubai is at ${dkE(N.phase)}`,tag:dkPhB(N.phase),
    body:`<div class="dkst">${dkStat('Phase',dkE(N.phase),`read as ${side}`)}${dkStat('Prices',dkPW(N.price_change_pct),'same buildings, against last year')}${dkStat('Home sales',dkInt(L.home_sales),'last 3 months',L.vs_last_year_pct,'on a year')}${dkStat('This year',dkPW(N.sales_change_pct),'home sales against the same months')}${dkStat('Off-plan share',dkW(N.offplan_share_pct)+'%','of home sales this year')}</div>
      <div class="dkphs" role="img" aria-label="The phase each year">${hist}</div>${dkNoteP(P.rule)}
      <h3 class="dkgh">Each area's phase reading<span>${dkInt(A.length)}</span></h3>
      <p class="dknt">${dkE(P.reading)} “If it turns” is the same model for ${dkE(other)}.</p>
      <div class="dkpills" role="group" aria-label="Order by">${DKPS.map(([id,,n])=>`<button type="button" data-dkps="${id}" aria-pressed="${S[0]===id}">${n}</button>`).join('')}</div>${tab}
      ${dkNoteP(P.layers)}${dkNoteP(P.life)}${dkNoteP(P.supply)}${Object.entries(P.labels||{}).map(([l,t])=>DKPLB[l]?`<p class="dknt"><span class="dkpl ${DKPLB[l][1]}">${DKPLB[l][0]}</span> ${dkE(t)}</p>`:'').join('')}
      ${dkNoteP(`The model: ${M.name||''}. Tested on ${M.tested||''}. ${M.study||''}`)}${(P.notes||[]).map(dkNoteP).join('')}`,
    foot:`<span>Showing ${dkInt(shown.length)} of ${dkInt(rows.length)}${rows.length<A.length?` · ${dkInt(A.length-rows.length)} without this measure`:''}</span>${rows.length>12?`<button type="button" class="dkbtn sm" data-dkpa="1">${DK.pa?'Show 12':'Show all'}</button>`:''}`})}

// ---- Atlas Outlook, side by side (engine-today.json `outlook`, decided by Raed 10 Dec 2026) ----
// The file gives each building's Outlook, odds and new rating next to today's, and the Dubai list; the Desk sorts and shows.
const dkRkV3=r=>['AAA','AA','A','BBB','BB','B','C'].indexOf(r);
const dkRt=r=>r?`<span class="dkrt ${dkRkV3(r)<=2?'hi':dkRkV3(r)>=5?'lo':''}">${dkE(r)}</span>`:'<span class="dkmut">pending</span>';
const dkTm=t=>t?`<span class="dktm ${t==='Buy'?'b':t==='Wait'?'w':''}">${dkE(t)}</span>`:'—';
const dkSg=v=>dkHas(v)?`${v>0?'+':v<0?'−':''}${Math.abs(Number(v)).toFixed(2)}`:'—';
const dkOdd=v=>dkHas(v)?`${dkInt(v)}%`:'—';
function dkOutlook(d){const O=d.outlook;if(!O||!O.areas)return '';const TS=O.tested||{},DU=TS.dubai||{},IA=TS.inside_area||{};
  const disp={};((d.phase||{}).areas||[]).forEach(a=>disp[String(a.area).toLowerCase()]=a.area);
  const views=[['dubai','Dubai']].concat(O.areas.map(a=>[a.id,a.name]));const v=views.find(x=>x[0]===DK.ov)?DK.ov:'dubai';
  let tab='',foot='';
  if(v==='dubai'){const lag=DK.ol==='lag',L=(lag?O.dubai.laggards:O.dubai.leaders)||[],shown=DK.oa?L:L.slice(0,15);
    tab=`<div class="dkpills" role="group" aria-label="List">${[['lead','Leaders'],['lag','Laggards']].map(([id,n])=>`<button type="button" data-dkol="${id}" aria-pressed="${(lag?'lag':'lead')===id}">${n}</button>`).join('')}</div>
    <div class="dktw"><table class="dktb dkpht"><thead><tr><th scope="col">Project</th><th scope="col">Atlas Outlook</th><th scope="col">Beat Dubai, 3 yrs</th><th scope="col">1 yr</th><th scope="col">Area score</th><th scope="col">Forward today</th></tr></thead>
    <tbody>${shown.map(r=>`<tr><th scope="row">${dkE(r.name||('Project '+r.pn))}<small>${dkE(disp[r.area_l]||r.area_l)}</small></th><td><span class="dkrk2">${dkInt(r.outlook_dubai)}</span></td><td class="tn">${dkOdd(r.odds_beat_dubai_3y_pct)}</td><td class="tn">${dkOdd(r.odds_beat_dubai_1y_pct)}</td><td class="tn">${dkInt(r.area_score)}</td><td class="tn">${dkHas(r.forward_score)?dkW(r.forward_score):'—'}</td></tr>`).join('')}</tbody></table></div>`;
    foot=`<span>Showing ${dkInt(shown.length)} of the ${lag?'bottom':'top'} ${dkInt(L.length)} · ${dkInt(O.dubai.projects)} projects read</span>${L.length>15?`<button type="button" class="dkbtn sm" data-dkoa="1">${DK.oa?'Show 15':'Show all'}</button>`:''}`}
  else{const A=O.areas.find(a=>a.id===v),Bs=(A.buildings||[]).slice().sort((a,b)=>(dkHas(b.outlook)?b.outlook:-1)-(dkHas(a.outlook)?a.outlook:-1)),shown=DK.oa?Bs:Bs.slice(0,20),Ly=A.area_layer||{};
    tab=`<div class="dkst">${dkStat('Phase',dkE(Ly.area_phase||'—'),'Dubai')}${dkStat('Area reading',dkInt(Ly.area_reading_now),'now, 0–100')}${dkStat('People',dkInt(Ly.area_people),'rank')}${dkStat('Life',dkInt(Ly.area_life),'rank')}${dkStat('Supply ahead',dkHas(Ly.area_supply_pct)?dkInt(Ly.area_supply_pct)+'%':'—',`${dkInt(Ly.area_units_due_5y)} homes due in 5 yrs`)}</div>
    <div class="dktw"><table class="dktb dkpht"><thead><tr><th scope="col">Building</th><th scope="col">Today</th><th scope="col">Atlas rating</th><th scope="col">Outlook</th><th scope="col">Beat area, 1 yr</th><th scope="col">3 yrs</th><th scope="col">Quality</th><th scope="col">Liquidity</th><th scope="col">Life here</th></tr></thead>
    <tbody>${shown.map(b=>`<tr><th scope="row">${dkE(b.name||b.engine_building_key)}<small class="dkcmp">Today ${b.rating?dkE(b.rating):'—'} · ${dkE(b.timing_today||'—')} → Atlas ${b.rating_v3?dkE(b.rating_v3):'pending'} · ${dkE(b.timing_v3||'—')}${dkHas(b.odds_beat_area_1y_pct)?` · beats its area ${dkInt(b.odds_beat_area_1y_pct)}%`:''}</small>${b.outlook_source==='forward (5-9 sales)'?'<small>5–9 sales: weaker odds</small>':!dkHas(b.outlook)?`<small>under 5 sales${dkHas(b.value_signal)?` · value signal ${dkInt(b.value_signal)}`:''}</small>`:''}</th>
      <td>${dkRt(b.rating)} ${dkTm(b.timing_today)}</td><td>${dkRt(b.rating_v3)} ${dkTm(b.timing_v3)}${b.rating_v3_uncapped&&b.rating_v3_uncapped!==b.rating_v3?`<small class="dkcap">${dkE(b.rating_v3_uncapped)} before the ${dkE(String(b.risk||'').toLowerCase())} risk cap</small>`:''}</td><td>${dkHas(b.outlook)?`<span class="dkrk2">${dkInt(b.outlook)}</span>`:'—'}</td>
      <td class="tn">${dkOdd(b.odds_beat_area_1y_pct)}</td><td class="tn">${dkOdd(b.odds_beat_area_3y_pct)}</td><td class="tn">${dkHas(b.quality)?dkW(b.quality):'—'}</td><td class="tn">${dkHas(b.liquidity)?dkW(b.liquidity):'—'}</td><td class="tn">${dkHas(b.life_in_area)?dkInt(b.life_in_area):'—'}</td></tr>`).join('')}</tbody></table></div>`;
    foot=`<span>Showing ${dkInt(shown.length)} of ${dkInt(Bs.length)} · ${dkInt(A.counts.with_outlook)} with an Outlook · ${dkInt(A.counts.rating_differs)} rated differently from today</span>${Bs.length>20?`<button type="button" class="dkbtn sm" data-dkoa="1">${DK.oa?'Show 20':'Show all'}</button>`:''}`}
  return dkPost({ico:dkIco('fwd'),av:'ph',when:'Atlas Outlook · side by side with today’s scores',title:'Atlas Outlook',tag:'<span class="dkph pk">Trial month</span>',
    body:`<div class="dkst">${dkStat('Across Dubai, 3 yrs',dkSg(DU.rank_3y),`right ${dkE(DU.right_3y)} years · Forward alone ${dkSg(DU.forward_alone_3y)}`)}${dkStat('Across Dubai, 1 yr',dkSg(DU.rank_1y),`right ${dkE(DU.right_1y)} years · Forward alone ${dkSg(DU.forward_alone_1y)}`)}${dkStat('Inside an area',`${dkSg(IA.rank_1y)} / ${dkSg(IA.rank_3y)}`,'1 yr / 3 yrs')}</div>
      ${dkNoteP(O.what)}<div class="dkpills" role="group" aria-label="View">${views.map(([id,n])=>`<button type="button" data-dkov="${id}" aria-pressed="${v===id}">${dkE(n)}</button>`).join('')}</div>${tab}
      ${dkNoteP('Numbers above are rank correlations on the clean back-test (0 = no edge). '+O.rating_bands)}${dkNoteP(O.decided)}${(O.notes||[]).map(dkNoteP).join('')}`,foot})}

// ---- Tomorrow: what is coming ----
function dkM(d){const m=d.tomorrow||{},F=m.forward||{},H=m.handovers_engine_areas||[],HD=m.handovers_dubai||{},LA=m.launches||{};
  const hm=H.map(h=>h.filed_handover).filter(Boolean),hf=hm.length?dkMonL(hm[0]):'',hl=hm.length?dkMonL(hm[hm.length-1]):'';
  const brief=dkBrief('Tomorrow',`${dkPhLine(d)}The engine's Forward list covers <b>${dkInt(F.projects)}</b> projects across Dubai and shows <b>${dkInt(F.shown)}</b> of them. For the next 12 months it calls <b>${dkInt(F.buy)}</b> Buy and <b>${dkInt(F.wait)}</b> Wait. In its three areas, <b>${dkInt(H.length)}</b> projects have a filed handover${hf?` between ${hf} and ${hl}`:''}. ${dkInt(LA.projects)} projects launched in ${dkDSpan(LA.window)}, with ${dkInt(LA.sales)} off-plan flat sales.`,d,dkAgBrief('tomorrow'));
  const list=DK.fl==='lag'?(F.laggards||[]):(F.leaders||[]);
  const p1=dkPost({ico:dkIco('fwd'),av:'vi',when:'Forward · the next 12 months against each project\'s area',title:'Who is likely to beat their area',
    body:`<div class="dkst">${dkStat('Projects',dkInt(F.projects))}${dkStat('Shown',dkInt(F.shown),'20%+ confidence')}${dkStat('Buy',dkInt(F.buy))}${dkStat('Wait',dkInt(F.wait))}</div>
      <div class="dkpills" role="group" aria-label="List"><button type="button" data-dkfl="lead" aria-pressed="${DK.fl!=='lag'}">Leaders · ${dkInt((F.leaders||[]).length)}</button><button type="button" data-dkfl="lag" aria-pressed="${DK.fl==='lag'}">Laggards · ${dkInt((F.laggards||[]).length)}</button></div>
      <div class="dkits">${list.map(dkFrow).join('')}</div>${dkNoteP(F.note)}${dkTrack('fwd','')}`,
    foot:`<button type="button" class="dkbtn sm" data-dkgo="${DKFWD}">Open the Forward list</button>`});
  const rows=H.filter(h=>!DK.ta||h.area===DK.ta),grp=[];for(const h of rows){const k=String(h.filed_handover||'').slice(0,7);const g=grp.find(x=>x.k===k);if(g)g.r.push(h);else grp.push({k,r:[h]})}
  const p2=dkPost({ico:dkIco('cal'),av:'cy',when:'Filed handovers · DLD dates, the engine\'s risk',title:`${dkInt(H.length)} filed handovers in the engine's three areas`,
    body:`${dkAreaChips()}${grp.length?grp.map(g=>`<h3 class="dkgh">${dkE(dkMonLong(g.k))}<span>${dkInt(g.r.length)}</span></h3><div class="dkits">${g.r.map(dkHrow).join('')}</div>`).join(''):`<p class="dknt">None of them is in ${dkE(DK.ta)}.</p>`}`});
  const bm=HD.by_month||{},bk=Object.keys(bm);
  const p3=dkPost({ico:dkIco('grid'),av:'cy',when:'DLD project register',title:'Filed handovers across Dubai',
    body:`<div class="dkst">${dkStat('Projects',dkInt(HD.projects))}${dkStat('Units',dkInt(HD.units))}</div>
      ${dkCols(bk.map((k,i)=>{const [yy,mm]=k.split('-');return {v:bm[k],vt:dkInt(bm[k]),l:DKMON[+mm-1]||k,y:i===0||mm==='01'?yy:'',t:`${dkMonL(k)}: ${dkInt(bm[k])} projects`}}),{label:'Projects with a filed handover, by month'})}
      ${HD.source?`<p class="dknt warn">Source: ${dkE(HD.source)}</p>`:''}`});
  const LT=LA.top||[],IE=LA.in_engine_areas||[];
  const p4=dkPost({ico:dkIco('spark'),av:'cy',when:`Launches · ${dkDSpan(LA.window)}`,title:`${dkInt(LA.projects)} projects launched`,
    body:`<div class="dkst">${dkStat('Projects',dkInt(LA.projects))}${dkStat('Off-plan flat sales',dkInt(LA.sales))}</div>
      ${LT.length?`<div class="dkits">${LT.map(x=>`<div class="dkit la"><span class="nm"><b>${dkE(x.name)}</b><span class="sb">${dkE(x.dld_area||'')}${x.dld_project_no!=null?' · DLD '+dkE(x.dld_project_no):''}${x.engine_area?` · <span class="eg">${dkE(x.engine_area)}</span>`:''}</span></span>
        <span class="ch"><span class="dkna">First sale ${dkDate(x.first_sale)}</span></span><span class="ma"><span>${dkInt(x.sales)} sales</span><b>AED ${dkW(x.median_price_aed)}</b><em>median price</em></span></div>`).join('')}</div>`:''}
      <p class="dknt">${IE.length?`In the engine's three areas: ${IE.map(x=>dkE(x.name||x)).join(', ')}.`:'None of them is in the engine\'s three areas.'}</p>${dkNoteP(LA.basis)}`});
  return brief+(DK.v2?'':dkAgFeed('tomorrow'))+dkPhase(d)+dkOutlook(d)+p1+p2+p3+p4}

// ---- the rail beside the feed ----
function dkRail(d){const y=d.yesterday||{},L=y.last_3_months||{},C=(d.today||{}).counts||{},m=d.tomorrow||{},F=m.forward||{},H=m.handovers_engine_areas||[],E=DK.files['engine-today.json']||{};
  const ln=(day,l,v,em)=>`<button type="button" class="dkrl1" data-dkday="${day}"><span>${l}</span><b>${v}</b>${em||''}</button>`;
  return `${DK.v2?'':dkAgRail()}<section class="dkrl"><h3>The numbers</h3>
      ${ln('yesterday',`Flat sales, ${dkSpan(L.months)}`,dkW(L.sales),`<em class="${dkUD(L.sales_vs_last_year_pct)}">${dkPW(L.sales_vs_last_year_pct)} on a year</em>`)}
      ${ln('yesterday','Median price',`${dkW(L.median_aed_sqm)} <small>AED/m²</small>`,`<em class="${dkUD(L.price_vs_last_year_pct)}">${dkPW(L.price_vs_last_year_pct)} on a year</em>`)}
      ${ln('today','Ratings up / down',`${dkInt(C.rating_up)} / ${dkInt(C.rating_down)}`,`<em>since ${dkDate((d.today||{}).compared_with)}</em>`)}
      ${ln('today','New Buy / Buy dropped',`${dkInt(C.new_buy)} / ${dkInt(C.buy_dropped)}`)}
      ${ln('tomorrow','Forward Buy / Wait',`${dkInt(F.buy)} / ${dkInt(F.wait)}`,`<em>of ${dkInt(F.projects)} projects</em>`)}
      ${ln('tomorrow','Filed handovers, three areas',dkInt(H.length))}</section>
    ${H.length?`<section class="dkrl"><h3>Next filed handovers</h3>${H.slice(0,5).map(h=>{const f=dkAreaFile(h.area),inner=`<span>${dkE(h.name)}</span><b>${dkDate(h.filed_handover)}</b><em>${dkE(h.area)}${h.risk?` · <i class="dkrk ${dkRiskCl(h.risk)}">${dkE(h.risk)}</i>`:''}</em>`;
      return f&&h.engine_building_key?`<button type="button" class="dkrl1" data-dkcard="${dkE(f+'|'+h.engine_building_key)}" aria-pressed="false">${inner}</button>`:`<div class="dkrl1">${inner}</div>`}).join('')}</section>`:''}
    <section class="dkrl"><h3>Where this comes from</h3>
      <div class="dkrl2"><span>Engine</span><b>${dkE(DK.man.engine)}</b></div><div class="dkrl2"><span>Data to</span><b>${dkDate(DK.man.data_as_of)}</b></div><div class="dkrl2"><span>File made</span><b>${dkDate(d.made)}</b></div>
      <p class="ok"><code>engine-today.json</code> matches the manifest (${dkE(E.sum||'size')})</p>${dkNoteP(d.note)}
      <button type="button" class="dkbtn sm" data-dkpane="engine">What the Desk is reading</button></section>
    <section class="dkrl keys"><h3>Keys</h3><p><kbd>1</kbd> Yesterday <kbd>2</kbd> Today <kbd>3</kbd> Tomorrow</p><p><kbd>Esc</kbd> closes a card</p></section>`}

// ---- the view ----
function dkToday(main,full){const F=DK.files['engine-today.json']||{st:0},d=DK.td;
  // Today.ai's cases need the demo agency and the three map files: read them once the Today file is in
  if(F.st===2){dkLoadDemo();for(const m of dkMaps())dkLoadScope(m.file)}
  const sig=[DK.day,DK.tk,DK.ta,DK.ym,DK.ymo,DK.fl,DK.ps,DK.pa?1:0,DK.ov,DK.ol,DK.oa?1:0,DK.lang,F.st,DK.acc?1:0,DK.dst,dkMapsSt().join(''),DK.cv||0,DK.asg,dkIso(dkT0())].join('|');
  if(!full&&main.dataset.v==='today'&&main.dataset.sig===sig)return;
  main.dataset.v='today';main.dataset.sig=sig;DK.cz=dkCases();
  const day=DKDAYS.find(x=>x[0]===DK.day)||DKDAYS[1];
  const lead=!d?'':DK.day==='yesterday'?`Dubai flat sales registered with DLD, month by month, to ${dkMonLong(((d.yesterday||{}).months||[]).slice(-1).map(m=>m.month)[0]||'')}.`:
    DK.day==='tomorrow'?'What the engine expects next, and what is filed to happen.':`What the engine's scores did in its three areas between ${dkDate((d.today||{}).compared_with)} and ${dkDate(DK.man.data_as_of)}.`;
  const head=`<section class="dkhd dktdh"><div><p class="k">Atlas Desk · ${dkE(day[2])}</p><h1>${dkE(day[1])}</h1>${lead?`<p class="lead">${dkE(lead)}</p>`:''}</div>
    <div class="dktdc"><div class="dkday" role="group" aria-label="Day">${DKDAYS.map(([k,n,s])=>`<button type="button" data-dkday="${k}" aria-pressed="${DK.day===k}">${n}<small>${s}</small></button>`).join('')}</div>
    <span class="dklang" role="group" aria-label="Language of the engine's verdicts"><button type="button" data-dklang="en" aria-pressed="${DK.lang==='en'}">EN</button><button type="button" data-dklang="ar" aria-pressed="${DK.lang==='ar'}" lang="ar">ع</button></span></div></section>`;
  let body;
  if(F.st<0)body=`<div class="dkmsg in"><h2>The Today file could not be used</h2><p><code>engine-today.json</code>: ${dkE(F.err)}. The Desk shows it only when it matches the manifest.</p><button type="button" class="dkbtn" data-dkretry>Try again</button></div>`;
  else if(F.st<2||!d)body='<div class="dkmsg in"><p class="k">Reading the engine</p></div>';
  else body=`<div class="dktdw"><div class="dkfeed">${DK.day==='yesterday'?dkY(d):DK.day==='tomorrow'?dkM(d):dkT(d)}
      <p class="dkfoot">Read from <code>engine-today.json</code>, checked against the manifest by ${F.sum==='checksum'?'checksum':'size'}. Shown as the engine wrote it; the Desk adds no number of its own.</p></div>
      <aside class="dkrail" aria-label="At a glance">${dkRail(d)}</aside></div>`;
  main.innerHTML=`<div class="dktdx">${head}${body}</div>`;
  if(DK.fx){const el=main.querySelector(DK.fx);DK.fx='';if(el)try{el.focus({preventScroll:true})}catch(e){}}}

// the engine's Today file: taken only if it is the manifest's file and the manifest's run
function dkLoadToday(){const F=DK.files['engine-today.json']||(DK.files['engine-today.json']={st:0});if(F.st===1||F.st===2)return;F.st=1;F.err='';
  dkFile('engine-today.json').then(f=>{const d=JSON.parse(f.text);
    if(d.data_as_of!==DK.man.data_as_of||d.engine!==DK.man.engine)throw new Error(`it is dated ${d.data_as_of||'?'} on engine ${d.engine||'?'}; the manifest says ${DK.man.data_as_of} on ${DK.man.engine}`);
    if(!d.yesterday||!d.today||!d.tomorrow)throw new Error('it has no yesterday, today and tomorrow');
    DK.td=d;F.sum=f.sum;F.st=2;dkPaint()
  }).catch(e=>{F.st=-1;F.err=String(e.message||e).slice(0,200);dkPaint()})}

const DKTCSS=`
.dktdx{max-width:1180px;margin:0 auto}
.dktdh{align-items:flex-end;flex-wrap:wrap}
.dktdc{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dktdc .dklang{margin-left:0}
.dkday{display:flex}
.dkday button{display:flex;flex-direction:column;justify-content:center;min-height:46px;padding:0 16px;border:1px solid rgba(110,210,255,.25);background:rgba(6,16,28,.9);font:600 12px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--dkl)}
.dkday button+button{border-left:0}
.dkday button:first-child{border-radius:6px 0 0 6px}.dkday button:last-child{border-radius:0 6px 6px 0}
.dkday button small{margin-top:3px;font:500 10px "IBM Plex Sans",sans-serif;letter-spacing:0;text-transform:none;color:var(--dkn)}
.dkday button:hover{color:#fff}
.dkday button[aria-pressed="true"]{background:linear-gradient(180deg,rgba(56,225,255,.32),rgba(56,225,255,.12)),rgba(6,16,28,.95);border-color:var(--dkc);color:#f2fbff;box-shadow:0 0 12px rgba(56,225,255,.3)}
.dkday button[aria-pressed="true"] small{color:#c7eefb}
.dktdw{display:flex;flex-wrap:wrap;align-items:flex-start;gap:22px}
.dkfeed{flex:999 1 480px;min-width:0;display:flex;flex-direction:column;gap:14px}
.dkrail{flex:1 1 290px;max-width:330px;display:flex;flex-direction:column;gap:12px;position:sticky;top:0}
.dkbrief{padding:16px 18px;border:1px solid rgba(56,225,255,.5);border-radius:8px;background:linear-gradient(180deg,rgba(56,225,255,.09),rgba(56,225,255,.02)),var(--dkp)}
.dkbrief .lb{display:flex;align-items:center;gap:7px;margin:0 0 8px;font:600 11px "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:var(--dkc)}
.dkbrief .lb svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2}
.dkbrief .tx{margin:0;font:400 16.5px/1.55 "IBM Plex Sans",sans-serif;color:#eef6fb}
.dkbrief .tx b{font-weight:600;color:#fff}
.dkbrief .mt{margin:10px 0 0;font:500 10px "IBM Plex Mono",monospace;letter-spacing:.06em;color:var(--dkn)}
.dkpost{padding:16px 18px;border:1px solid var(--dke);border-radius:8px;background:var(--dkp)}
.dkpost .ph{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.dkpost .ph>div{min-width:0}
.dkpost .ph b{display:block;font:600 13.5px "IBM Plex Sans",sans-serif;color:#f2fbff}
.dkpost .av{flex:none;width:34px;height:34px;border-radius:8px;border:1px solid var(--ac,var(--dkc));display:flex;align-items:center;justify-content:center;color:var(--ac,var(--dkc));background:rgba(6,16,28,.7)}
.dkpost .av svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8}
.av.sev{--ac:var(--dkwait)}.av.buy{--ac:var(--dkbuy)}.av.drop{--ac:#ffb38a}.av.down{--ac:#d79a8f}.av.up{--ac:#5fe0ff}.av.new{--ac:var(--dkv)}.av.vi{--ac:var(--dkv)}
.dkpost h2{margin:0 0 10px;font:600 18px/1.3 "IBM Plex Sans",sans-serif;color:#f2fbff}
.dkpost footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;font-size:12px;color:var(--dkn)}
.dkpost footer .dkbtn{margin-top:0}
.dknt{margin:10px 0 0;font-size:12px;line-height:1.5;color:var(--dkn)}
.dknt.warn{padding:6px 9px;border-left:2px solid #e6cf8a;background:rgba(230,207,138,.06);color:#d8cba0}
.dkst{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:10px}
.dkst1{min-width:0;padding:10px 12px;border:1px solid var(--dke);border-radius:6px;background:rgba(6,16,28,.6)}
.dkst1>span{display:block;font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--dkn)}
.dkst1 b{display:block;margin-top:3px;font:700 26px/1.05 Rajdhani,"IBM Plex Mono",monospace;color:#f2fbff}
.dkst1 small{display:block;font-size:11px;color:var(--dkl)}
.dkst1 em{display:block;margin-top:3px;font:600 11.5px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkl)}
.dkst1 em i{font-weight:500;font-style:normal;color:var(--dkn)}
#desk .up{color:var(--dkbuy)}#desk .dn{color:var(--dkwait)}
.dkpills{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
.dkpills button,.dkchips button{min-height:32px;padding:0 11px;border:1px solid var(--dke);border-radius:16px;background:rgba(6,16,28,.7);font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--dkl);white-space:nowrap}
.dkpills button:hover,.dkchips button:hover{color:#fff;border-color:var(--dke2)}
.dkpills button[aria-pressed="true"],.dkchips button[aria-pressed="true"]{border-color:var(--dkc);color:#f2fbff;background:rgba(56,225,255,.14)}
.dkchips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 4px}
.dkchips button{letter-spacing:.04em;text-transform:none;font:500 12px "IBM Plex Sans",sans-serif}
.dkmc{position:relative;display:flex;margin:4px 0 2px}
.dkmc .col{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:stretch;padding:0;border:0;background:none;border-radius:4px}
.dkmc button.col:hover{background:rgba(56,225,255,.05)}
.dkmc .v{height:18px;font:500 10px/18px "IBM Plex Mono",monospace;text-align:center;color:var(--dkl);white-space:nowrap}
.dkmc .col.on .v{color:#f2fbff;font-weight:600}
.dkmc .b{position:relative;height:120px;display:flex;align-items:flex-end;justify-content:center;border-bottom:1px solid var(--dke)}
.dkmc .b i{display:block;width:64%;max-width:34px;border-radius:2px 2px 0 0;background:rgba(56,225,255,.42)}
.dkmc .col.on .b i{background:var(--dkc);box-shadow:0 0 10px rgba(56,225,255,.4)}
.dkmc.line .b .dot{position:absolute;left:50%;width:9px;height:9px;margin:0 0 -4.5px -4.5px;border-radius:50%;background:#071523;border:2px solid rgba(56,225,255,.75)}
.dkmc.line .col.on .b .dot{background:var(--dkc);border-color:#e8fbff}
.dkmc svg{position:absolute;left:0;top:18px;width:100%;height:120px;pointer-events:none;overflow:visible}
.dkmc polyline{fill:none;stroke:rgba(56,225,255,.55);stroke-width:1.6;vector-effect:non-scaling-stroke}
.dkmc .m{min-height:30px;padding-top:5px;text-align:center;font:500 10px "IBM Plex Mono",monospace;color:var(--dkn)}
.dkmc .m small{display:block;font-size:9px;color:var(--dkl)}
.dkmc .col.on .m{color:#f2fbff}
.dkmd{display:flex;flex-wrap:wrap;gap:4px 14px;margin:6px 0 0;padding:8px 10px;border:1px solid var(--dke);border-radius:6px;background:rgba(6,16,28,.6);font:500 12px "IBM Plex Mono",monospace;color:var(--dkl)}
.dkmd b{color:#f2fbff;font-weight:600}
.dkea{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.dkea1{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--dke);border-radius:6px;background:rgba(6,16,28,.45)}
.dkea1 h3{margin:0;font:600 15px "IBM Plex Sans",sans-serif;color:#f2fbff}
.dkea1 .op{margin:0;font-size:12px;color:var(--dkl)}
.dkea1 .dkbtn{align-self:flex-start;margin-top:2px}
.dkba{display:flex;flex-direction:column}
.dkba1{display:grid;grid-template-columns:22px minmax(0,1.3fr) minmax(0,1fr) 128px;gap:4px 14px;align-items:center;padding:9px 0;border-top:1px solid rgba(150,205,255,.08)}
.dkba1:first-child{border-top:0}
.dkba1 .rk{font:600 12px "IBM Plex Mono",monospace;color:var(--dkn)}
.dkba1 .nm b{display:block;font:600 13.5px "IBM Plex Sans",sans-serif;color:#f2fbff}
.dkba1 .sb,.dkit .sb{display:block;font:500 10px/1.5 "IBM Plex Mono",monospace;letter-spacing:.05em;text-transform:uppercase;color:var(--dkn)}
#desk .eg{color:var(--dkc)}
.dkba1 .br{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;align-items:center}
.dkba1 .br .bar{grid-column:1/-1}
.dkba1 .br b,.dkba1 .pr b{font:600 13.5px "IBM Plex Mono",monospace;color:#f2fbff}
.dkba1 .br em,.dkba1 .pr em{font:500 11px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkl)}
.dkba1 .pr em i{font-style:normal}
.dkba1 .pr{display:flex;flex-direction:column;text-align:right}
#desk .bar{display:block;height:8px;border-radius:2px;background:rgba(150,205,255,.1);overflow:hidden}
#desk .bar i{display:block;height:100%;border-radius:2px;background:rgba(56,225,255,.6)}
.dkrings{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;padding:2px 0}
.dkrings::-webkit-scrollbar{display:none}
.dkrings button{flex:none;width:76px;display:flex;flex-direction:column;align-items:center;gap:6px;padding:4px 0;font:500 11.5px "IBM Plex Sans",sans-serif;color:var(--dkl);text-align:center!important}
.dkrings .rg{width:52px;height:52px;border-radius:50%;border:2px solid var(--rc,var(--dkc));display:flex;align-items:center;justify-content:center;background:rgba(6,16,28,.85);font:700 19px Rajdhani,"IBM Plex Mono",monospace;color:var(--rc,var(--dkc))}
.dkrings .rg svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8}
.dkrings button:hover{color:#fff}
.dkrings button[aria-pressed="true"]{color:#f2fbff}
.dkrings button[aria-pressed="true"] .rg{background:var(--rc,var(--dkc));color:#04121c;box-shadow:0 0 14px rgba(56,225,255,.3)}
.dkrings .sev{--rc:var(--dkwait)}.dkrings .buy{--rc:var(--dkbuy)}.dkrings .drop{--rc:#ffb38a}.dkrings .down{--rc:#d79a8f}.dkrings .up{--rc:#5fe0ff}.dkrings .new{--rc:#c4b5fd}
.dktw{overflow-x:auto;border:1px solid var(--dke);border-radius:6px}
.dktb{width:100%;border-collapse:collapse;font-size:12.5px}
.dktb th,.dktb td{padding:9px 12px;text-align:left;white-space:nowrap;border-top:1px solid rgba(150,205,255,.08)}
.dktb thead th{border-top:0;background:rgba(7,16,28,.9);font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--dkn)}
.dktb tbody th{font:600 13px "IBM Plex Sans",sans-serif;color:#f2fbff}
.dktb tr.on{background:rgba(56,225,255,.07)}
.dktb .tn{font:500 12.5px "IBM Plex Mono",monospace;color:var(--dkl)}
.dktb .tn i{font-style:normal;color:var(--dkn)}.dktb .tn b{font-weight:600;color:#f2fbff}.dktb .tn b.up{color:var(--dkbuy)}.dktb .tn b.dn{color:var(--dkwait)}
.dkits{display:flex;flex-direction:column;border:1px solid var(--dke);border-radius:6px;overflow:hidden}
.dkit{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(130px,170px);gap:6px 14px;align-items:center;width:100%;padding:10px 12px;border-top:1px solid var(--dke);background:rgba(6,16,28,.45)}
.dkit:first-child{border-top:0}
button.dkit:hover{background:rgba(14,30,48,.85)}
.dkit.sel{background:rgba(20,44,66,.9);box-shadow:inset 3px 0 0 var(--dkc)}
.dkit:focus-visible{outline:2px solid var(--lock);outline-offset:-2px}
.dkit .nm{min-width:0}
.dkit .nm>b{display:block;font:600 14px/1.25 "IBM Plex Sans",sans-serif;color:#f2fbff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dkit .ch{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dkit .ch .ar{font-style:normal;color:var(--dkn)}
.dkit .ch.rk{flex-direction:column;align-items:flex-start;gap:2px}
.dkit .ch em,.dkit .dkpg em,.dkit .ma em{display:block;font:500 10.5px/1.4 "IBM Plex Mono",monospace;font-style:normal;color:var(--dkn)}
.dkit .ma{min-width:0;text-align:right}
.dkit .ma>span{display:block;font:600 9px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--dkn)}
.dkit .ma>b{display:block;font:600 14px "IBM Plex Mono",monospace;font-variant-numeric:tabular-nums;color:#f2fbff}
.dkit .ma>b.lo{color:#c7d6e2}
.dkit.fw{grid-template-columns:minmax(0,1fr) auto minmax(170px,230px)}
.dkit.ho{grid-template-columns:minmax(0,1.3fr) minmax(120px,1fr) minmax(130px,.9fr)}
.dkit .dkpg{min-width:0}
.dkgh{display:flex;align-items:center;gap:8px;margin:14px 0 6px;font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--dkc)}
.dkgh span{font-weight:500;color:var(--dkn)}
.dkrl{padding:14px;border:1px solid var(--dke);border-radius:8px;background:var(--dkp)}
.dkrl h3{margin:0 0 8px;font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:var(--dkc)}
.dkrl1{display:block;width:100%;padding:8px 6px;margin:0 -6px;width:calc(100% + 12px);border-top:1px solid rgba(150,205,255,.08);border-radius:4px}
.dkrl1:first-of-type{border-top:0}
button.dkrl1:hover{background:rgba(56,225,255,.06)}
.dkrl1.sel{background:rgba(20,44,66,.9)}
.dkrl1>span{display:block;font-size:12.5px;color:var(--dkl)}
.dkrl1>b{display:block;font:700 20px/1.2 Rajdhani,"IBM Plex Mono",monospace;color:#f2fbff}
.dkrl1>b small{font:500 11px "IBM Plex Sans",sans-serif;color:var(--dkl)}
.dkrl1>em{display:block;font:500 10.5px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkn)}
.dkrl1>em i{font-style:normal}
.dkrl1 .dkrk{font-size:9.5px}
.dkrl2{display:flex;justify-content:space-between;gap:10px;padding:4px 0;font-size:12.5px;color:var(--dkl)}
.dkrl2 b{font:500 12px "IBM Plex Mono",monospace;color:#f2fbff}
.dkrl .ok{margin:8px 0 0;font-size:12px;color:#8fe3c0}.dkrl .ok code{color:#8fe3c0}
.dkrl.keys p{margin:0 0 6px;font-size:12.5px;color:var(--dkl)}
.dkrl kbd{display:inline-block;min-width:22px;margin:0 4px 0 0;padding:2px 6px;border:1px solid var(--dke2);border-radius:3px;font:500 11px "IBM Plex Mono",monospace;color:#f2fbff;text-align:center}
.dkrl kbd~kbd{margin-left:8px}
.av.ph{--ac:#ffc861}
.dkph{margin-left:auto;padding:3px 9px;border:1px solid currentColor;border-radius:12px;font:600 10px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase}
.dkph.ri,.dkphy.ri i{color:var(--dkbuy)}.dkph.pk,.dkphy.pk i{color:#ffc861}.dkph.fa,.dkphy.fa i{color:var(--dkwait)}.dkph.bo,.dkphy.bo i{color:var(--dkv)}
.dkphs{display:flex;gap:3px;overflow-x:auto;padding-bottom:4px;margin:2px 0 0}
.dkphy{flex:1 0 38px;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px;border:1px solid var(--dke);border-radius:5px;background:rgba(6,16,28,.6)}
.dkphy b{font:600 10.5px "IBM Plex Mono",monospace;color:#f2fbff}.dkphy i{font:600 8.5px "IBM Plex Mono",monospace;font-style:normal;letter-spacing:.06em;text-transform:uppercase}
.dkphy.ri{border-color:rgba(159,240,255,.3)}.dkphy.pk{border-color:rgba(255,200,97,.55)}.dkphy.fa{border-color:rgba(255,138,127,.35)}.dkphy.bo{border-color:rgba(167,139,250,.35)}
.dkpht tbody th small{display:block;margin-top:2px;font:500 10.5px "IBM Plex Sans",sans-serif;color:var(--dkn)}
.dkpht th,.dkpht td{padding:9px 10px}.dkpht td:last-child{white-space:normal;min-width:150px}
.dkpht th small.dkwhy{max-width:300px;white-space:normal;color:var(--dkl)}
.dkpht td.tn{font:500 12.5px "IBM Plex Mono",monospace;color:var(--dkl)}
.dkrk2{display:inline-block;min-width:34px;padding:2px 7px;border-radius:4px;background:rgba(255,200,97,.14);font:600 12.5px "IBM Plex Mono",monospace;color:#ffc861;text-align:center}
.dkrk2.o{background:rgba(255,138,127,.1);color:var(--dkwait)}
.dkpl{display:inline-block;margin:1px 4px 1px 0;padding:2px 7px;border-radius:10px;border:1px solid currentColor;font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.04em;white-space:nowrap}
.dkpl.hold{color:var(--dkbuy)}.dkpl.life{color:var(--dkv)}.dkpl.lead{color:#ffc861}.dkpl.fall{color:var(--dkwait)}
.dkrt{display:inline-block;min-width:34px;padding:2px 6px;border-radius:4px;border:1px solid var(--dke);font:600 11.5px "IBM Plex Mono",monospace;color:var(--dkl);text-align:center}
.dkrt.hi{color:var(--dkbuy);border-color:rgba(159,240,255,.35)}.dkrt.lo{color:var(--dkwait);border-color:rgba(255,138,127,.35)}
.dktm{font:600 10.5px "IBM Plex Mono",monospace;color:var(--dkn);margin-left:4px}.dktm.b{color:var(--dkbuy)}.dktm.w{color:var(--dkwait)}
small.dkcap{display:block;margin-top:2px;font:500 10px "IBM Plex Sans",sans-serif;color:var(--dkwait)}
small.dkcmp{display:none}
.dkmut{font:500 11px "IBM Plex Sans",sans-serif;color:var(--dkn)}
@media (max-width:899px){small.dkcmp{display:block;color:var(--dkl)}.dkphy:nth-last-child(n+9){display:none}.dkphy{flex-basis:34px}.dkphy i{font-size:7.5px;letter-spacing:0}}
@media (max-width:1023px){.dkrail{flex-basis:100%;max-width:none;position:static}}
@media (max-width:899px){
  .dktdh h1{font-size:24px}
  .dktdc{width:100%}
  .dkday{flex:1}
  .dkday button{flex:1;min-height:44px;padding:0 6px;align-items:center;font-size:11px;letter-spacing:.08em}
  .dkday button small{font-size:10.5px;word-spacing:.06em}
  .dkpost,.dkbrief{padding:13px 13px}
  .dkbrief .tx{font-size:15px}
  .dkmc .v{visibility:hidden}.dkmc .col.on .v{visibility:visible;overflow:visible}
  .dkmc .b{height:100px}.dkmc svg{height:100px}
  .dkit,.dkit.fw{grid-template-columns:minmax(0,1fr) auto minmax(170px,230px)}
.dkit.ho{grid-template-columns:minmax(0,1fr) auto}
  .dkit .nm{grid-column:1/-1}.dkit .nm>b{white-space:normal}
  .dkit.ho .dkpg{grid-column:1/-1}
  .dkba1{grid-template-columns:22px minmax(0,1fr) auto}
  .dkba1 .br{grid-column:2/3}.dkba1 .pr{grid-column:3/4;grid-row:2}
  .dkrings button{width:74px;font-size:10.5px;line-height:1.25}.dkrings .rg{width:50px;height:50px;font-size:17px}
}
@media (prefers-reduced-motion:no-preference){.dkit,.dkday button,.dkrings .rg,.dkpills button,.dkchips button{transition:background-color .14s,border-color .14s,color .14s}}
`;
