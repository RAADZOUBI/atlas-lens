// ---- Engine v4 preview (desk branch only): reads engine-v4.json, checked against the manifest like every engine file ----
// The engine writes every figure and every sentence. The Desk sorts, filters and counts rows, turns AED/m² into AED/ft² and
// m² into ft², and writes fractions as percentages. It works nothing out.
const DK4SORTS=[['ret','Return score'],['rat','Rating'],['val','Value: below fair first'],['liq','Liquidity'],['yld','Net yield'],['nm','Name']];
const dk4P=(v,d=1)=>dkHas(v)?`${(Number(v)*100).toFixed(d)}%`:'—';   // a fraction written as a percentage
const dk4S=(v,d=0)=>dkHas(v)?`${v>0?'+':v<0?'−':''}${Math.abs(Number(v)*100).toFixed(d)}%`:'—';
const dk4Ft=v=>dkHas(v)?dkInt(dkFt(v)):'—';
const dk4Sq=v=>dkHas(v)?dkInt(Number(v)*10.764):'—';   // m² → ft² (a unit)
const dk4Kind=m=>m==='off-plan'?'Off-plan':'Ready';

function dk4Load(){const F=DK.files['engine-v4.json']||(DK.files['engine-v4.json']={st:0});if(F.st===1||F.st===2)return;F.st=1;F.err='';
  dkFile('engine-v4.json').then(({text,sum})=>{const d=JSON.parse(text);
    if(d.data_as_of!==DK.man.data_as_of)throw new Error(`its data date (${d.data_as_of}) is not the manifest's (${DK.man.data_as_of})`);
    const ix={};d.columns.forEach((c,i)=>ix[c]=i);const rows=d.projects.map(r=>{const p={};d.columns.forEach((c,i)=>p[c]=r[i]);return p});
    const U={};for(const r of d.units){const u={};d.unit_columns.forEach((c,i)=>u[c]=r[i]);(U[u.project_number]||(U[u.project_number]=[])).push(u)}
    Object.assign(F,{st:2,d,rows,U,sum,by:Object.fromEntries(rows.map(p=>[String(p.project_number),p]))});dkPaint();dkSide()})
  .catch(e=>{F.st=-1;F.err=e.message||String(e);dkPaint()})}

function dk4Rows(F){let r=F.rows;const q=(DK.q4||'').trim().toLowerCase();
  if(DK.k4==='ready')r=r.filter(p=>p.model==='ready');else if(DK.k4==='off')r=r.filter(p=>p.model==='off-plan');
  if(DK.l4)r=r.filter(p=>p.late_flag);
  if(q)r=r.filter(p=>[p.name,p.area_name,p.developer,String(p.project_number)].some(x=>x&&String(x).toLowerCase().includes(q)));
  const by={ret:(a,b)=>(b.return_score??-1)-(a.return_score??-1),rat:(a,b)=>dkRk(a.rating)-dkRk(b.rating)||(b.return_score??-1)-(a.return_score??-1),
    val:(a,b)=>(a.value_gap??9)-(b.value_gap??9),liq:(a,b)=>(b.liquidity_score??-1)-(a.liquidity_score??-1),yld:(a,b)=>(b.net_yield??-9)-(a.net_yield??-9),
    nm:(a,b)=>String(a.name).localeCompare(String(b.name))}[DK.s4]||(()=>0);
  return r.slice().sort(by)}

function dk4Badge(p){if(!p.rating)return '<span class="dkr nr">Not rated</span>';
  return `<span class="dkr${p.rating_capped?' cap':''}" title="${dkE(p.rating_capped||'Atlas Rating '+p.rating)}">${dkE(p.rating)}</span>`}
function dk4Late(p){return p.late_flag?`<span class="dkrk ${p.late_flag==='Severe'?'sev':'high'}">Late · ${dkE(p.late_flag)}</span>`:'<span class="dkna">—</span>'}
function dk4Row(p){const id=String(p.project_number),sel=DK.sel===id;
  const sub=[`<span class="dk4m ${p.model==='off-plan'?'off':''}">${dk4Kind(p.model)}</span>`,dkE(p.area_name),p.developer?dkLogo(dkDevOf(p.project_number),p.developer)+dkE(p.developer):'','DLD '+dkE(id)].filter(Boolean).join(' · ');
  const liq=p.liquidity_level?`<b>${dkE(p.liquidity_level)}</b><em>${dkNum(p.resale_rate_36m,1)} / 100 homes a yr</em>`:dkHas(p.area_resale_rate_12m)?`<b class="lo">Area</b><em>${dkNum(p.area_resale_rate_12m,1)} / 100 homes a yr</em>`:'<span class="dkna">—</span>';
  const val=p.value_reading?`<b class="${p.value_reading==='below fair'?'gd':p.value_reading==='above fair'?'bd':''}">${dkE(p.value_reading)}</b><em>paid ${dk4S(p.value_gap,1)} vs fair</em>`:'<span class="dkna">—</span>';
  const v3=[p.v3_rating?`<span class="dkr sm">${dkE(p.v3_rating)}</span>`:'',dkHas(p.v3_forward)?`<em>Fwd ${dkNum(p.v3_forward,1)}</em>`:''].filter(Boolean).join('')||'<span class="dkna">—</span>';
  return `<button type="button" class="dkrow v4${sel?' sel':''}" data-dk4row="${id}" aria-pressed="${sel}">
    <span class="c nm">${dkThumb(p.project_number,p.name)}<b dir="auto">${dkE(p.name)}</b><span class="sb">${sub}</span></span>
    <span class="c rt" data-l="Rating">${dk4Badge(p)}${p.rating_note?'<em class="lo">low conf.</em>':''}</span>
    <span class="c rs" data-l="Return">${dkHas(p.return_score)?`<b>${dkInt(p.return_score)}</b><em>${dk4S(p.edge_3y)} vs middle · ${dkE(p.confidence||'')}</em>`:'<span class="dkna">—</span>'}</span>
    <span class="c vl" data-l="Value">${val}</span>
    <span class="c lq" data-l="Liquidity">${liq}</span>
    <span class="c yl" data-l="Net yield">${dkHas(p.net_yield)?`<b>${dk4P(p.net_yield)}</b><em>after charges</em>`:'<span class="dkna">—</span>'}</span>
    <span class="c rk" data-l="Risk">${dk4Late(p)}</span>
    <span class="c v3" data-l="v3 today">${v3}</span></button>`}

function dk4View(main,full){const F=DK.files['engine-v4.json'];if(!F||F.st===0)dk4Load();
  main.dataset.v='v4';
  if(!F||F.st<2){main.innerHTML=F&&F.st<0?`<div class="dkmsg"><h1>The v4 file could not be used</h1><p><code>engine-v4.json</code>: ${dkE(F.err)}. The Desk shows a file only when it matches the manifest.</p><button type="button" class="dkbtn" data-dkretry>Try again</button></div>`:'<div class="dkmsg"><p class="k">Reading engine v4</p></div>';return}
  const d=F.d,m=DK.man;
  if(full||!document.getElementById('dk4List')){
    const card=a=>`<article class="dk4a"><header><h3>${dkE(a.name)}</h3><span class="dk4st ${/^Passed|Tested/.test(a.status)?'ok':/facts/i.test(a.status)?'fx':'nt'}">${dkE(a.status)}</span></header>
      <p class="q">${dkE(a.question)}</p><p>${dkE(a.proof)}</p><p class="dim sm">${dkE(a.limit)}</p></article>`;
    const cell=(x,y)=>!dkHas(x)?'<td class="na">—</td>':`<td class="${dkHas(y)&&x>y?'win':''}">${Number(x).toFixed(2)}</td>`;
    const cmp=`<table class="dk4cmp"><thead><tr><th>Bought end of</th><th></th><th colspan="2">Ready buildings</th><th colspan="2">Off-plan</th></tr><tr><th></th><th></th><th>v4</th><th>v3</th><th>v4</th><th>v3</th></tr></thead><tbody>
      ${d.compare.rows.map(r=>`<tr class="${r.kind}"><td>${r.year}</td><td><span class="dk4tag">${r.kind==='test'?'test year':'extra year'}</span></td>${cell(r.ready&&r.ready[0],r.ready&&r.ready[1])}${cell(r.ready&&r.ready[1],r.ready&&r.ready[0])}${cell(r.offplan&&r.offplan[0],r.offplan&&r.offplan[1])}${cell(r.offplan&&r.offplan[1],r.offplan&&r.offplan[0])}</tr>`).join('')}</tbody></table>`;
    main.innerHTML=`<section class="dkhd"><div><p class="k">Atlas Desk · engine v4</p><h1>Engine v4 <span class="dk4pv">Preview · not live</span></h1>
        <p class="lead">${dkE(d.what)} ${dkE(d.status)}</p></div>
      <p class="dkpub"><span>Written ${dkDate(d.published)}</span><span>Sales to ${dkDate(d.data_as_of)}</span>${d.register_date?`<span>Project register ${dkDate(d.register_date)}</span>`:''}<span>${dkE(d.engine)}</span></p></section>
      <h2 class="dk4h">The answers, and how each was tested</h2><div class="dk4ans">${d.answers.map(card).join('')}</div>
      <h2 class="dk4h">v4 against v3</h2><div class="dk4cw"><div>${cmp}</div><div class="dk4cn"><p>${dkE(d.compare.measure)}</p><p class="dim">v3: ${dkE(d.compare.v3)}.</p><p class="dim">${dkE(d.compare.three_areas)}</p></div></div>
      <h2 class="dk4h">Every building v4 scored</h2>
      <div class="dksc" role="group" aria-label="Kind">${[['all','All',d.counts.projects],['ready','Ready',d.counts.ready],['off','Off-plan',d.counts.offplan]].map(([k,n,c])=>`<button type="button" data-dk4k="${k}" aria-pressed="${DK.k4===k}">${n}<small>${dkInt(c)}</small></button>`).join('')}</div>
      <div class="dktools"><label class="dksrch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/></svg><input id="dk4Q" type="search" autocomplete="off" placeholder="Search a building, an area, a developer or a DLD number" aria-label="Search" value="${dkE(DK.q4||'')}"></label>
        <label class="dksel"><span>Sort</span><select id="dk4Sort" aria-label="Sort">${DK4SORTS.map(([k,n])=>`<option value="${k}"${k===DK.s4?' selected':''}>${n}</option>`).join('')}</select></label>
        <button type="button" class="dktg" data-dk4late aria-pressed="${!!DK.l4}" title="Only projects with a late-handover flag">Late handover</button></div>
      <div id="dk4List"></div>`}
  for(const b of main.querySelectorAll('[data-dk4k]'))b.setAttribute('aria-pressed',String(DK.k4===b.dataset.dk4k));
  for(const b of main.querySelectorAll('[data-dk4late]'))b.setAttribute('aria-pressed',String(!!DK.l4));
  const rows=dk4Rows(F),shown=rows.slice(0,DK.n4),list=document.getElementById('dk4List');
  const hdr=['Building','Rating','Return','Value','Liquidity','Net yield','Risk','v3 today'];
  list.innerHTML=rows.length?`<p class="dkcnt"><b>${dkInt(rows.length)}</b> of ${dkInt(F.rows.length)} projects</p><div class="dkth v4" aria-hidden="true">${hdr.map((h,i)=>`<span class="c${i?'':' nm'}">${h}</span>`).join('')}</div>${shown.map(dk4Row).join('')}
    ${rows.length>shown.length?`<button type="button" class="dkmore" data-dk4more>Show ${Math.min(60,rows.length-shown.length)} more · ${dkInt(rows.length-shown.length)} left</button>`:''}
    <p class="dkfoot">Return, rating and unit types are ranks and estimates from data, not investment advice. Read from <code>engine-v4.json</code>, checked against the manifest by ${F.sum==='checksum'?'checksum':'size'}.</p>`
    :`<div class="dkmsg in"><h2>Nothing matches</h2><p>No project fits these filters.</p><button type="button" class="dkbtn" data-dk4clear>Clear the filters</button></div>`}

function dk4Card(id){const F=DK.files['engine-v4.json'];if(!F||F.st!==2)return '';const p=F.by[id];if(!p)return '';
  const sec=(t,b)=>b?`<section><h3>${t}</h3>${b}</section>`:'',L=dkLine,U=F.U[p.project_number]||[];
  const ret=`<div class="big"><b>${dkHas(p.return_score)?dkInt(p.return_score):'—'}</b><span>Return score, 0–100, against ${p.model==='off-plan'?'off-plan':'ready'} projects · ${dkE(p.confidence||'')} confidence</span></div>
    ${L('Expected 3-year edge against the middle project',`${dk4S(p.edge_3y)} <small>(${dk4S(p.edge_low)} to ${dk4S(p.edge_high)})</small>`)}
    ${L('Gross yield',dk4P(p.yield))}${L('Service charge',dkHas(p.charge_aed_m2)?`${dkNum(p.charge_aed_m2/10.764,1)} AED/ft² a year · ${dkE(p.charge_source||'')}`:'—')}
    ${L('Net yield',dk4P(p.net_yield))}${dkHas(p.rent_part_net)?L('Rent part of the 3-year Return, after charges',dk4P(p.rent_part_net)):''}
    ${dkHas(p.sale_aed_m2)?L('Paid in 12 months',`${dk4Ft(p.sale_aed_m2)} AED/ft² · ${dkInt(p.sales_12m)} sales`):''}`;
  const rat=`${L('Atlas Rating',dk4Badge(p))}${p.rating_capped?L('Before the cap',dkE(p.rating_before_cap))+`<p class="dim">${dkE(p.rating_capped)}.</p>`:''}${p.rating_note?`<p class="dim">Rated with ${dkE(p.rating_note)}.</p>`:''}`;
  const val=!dkHas(p.fair_aed_m2)?'<p class="dim">No flats valued in the last 12 months.</p>':`<div class="big"><b class="${p.value_reading==='below fair'?'gd':p.value_reading==='above fair'?'bd':''}">${dkE(p.value_reading||'—')}</b><span>paid ${dk4S(p.value_gap,1)} against fair · ${dkE(p.value_confidence||'')} confidence</span></div>
    ${L('Fair price today',dk4Ft(p.fair_aed_m2)+' AED/ft²')}${L('Paid',dk4Ft(p.paid_aed_m2)+' AED/ft²')}${L('Usual error of the fair price',dk4P(p.usual_error))}${L('Based on',dkE(p.value_basis||'—'))}${L('Flats valued',dkInt(p.flats_valued))}`;
  const liq=`${p.liquidity_level?`<div class="big"><b>${dkE(p.liquidity_level)}</b><span>${dkNum(p.resale_rate_36m,1)} ready resales per 100 homes a year, last 3 years · ${dkE(p.liquidity_confidence)} confidence</span></div>${L('Last 12 months',dkNum(p.resale_rate_12m,1)+' per 100 homes')}${dkHas(p.slow_years_rate_2016_19)?L('In the slow years 2016–2019',dkNum(p.slow_years_rate_2016_19,1)+' per 100 homes a year'):''}${L('Homes in the DLD register',dkInt(p.homes_in_register))}`:`<p class="dim">${dkE(p.liquidity_note||'Not measured.')}</p>`}
    ${dkHas(p.area_resale_rate_12m)?L('Its area, last 12 months',dkNum(p.area_resale_rate_12m,1)+' resales per 100 homes'):''}
    ${dkHas(p.renewal_share_12m)?L('Tenants renewing, last 12 months',`${dk4P(p.renewal_share_12m,0)} of ${dkInt(p.leases_12m_named)} leases that name the building`):''}`;
  const rsk=`${p.late_flag?`<p><span class="dkrk ${p.late_flag==='Severe'?'sev':'high'}">Late handover · ${dkE(p.late_flag)}</span></p>${L('Past its filed handover',dkNum(p.months_past_filed_handover,0)+' months')}${L('Built, per the register',dkHas(p.pct_built)?dkNum(p.pct_built,0)+'%':'—')}`:p.model==='off-plan'?L('Late handover','No flag'):''}
    ${L('Its area fell, 2014–2021',dkHas(p.area_fall_2014_21)?dk4P(p.area_fall_2014_21,0):'—')}${dkHas(p.building_fall_2014_21)?L('This building fell, 2014–2021',dk4P(p.building_fall_2014_21,0)):''}
    ${L('Homes under construction per completed home, its area',dkHas(p.area_supply_ratio)?`${dkNum(p.area_supply_ratio,2)} <small>(${dkInt(p.area_homes_building)} building · ${dkInt(p.area_homes_done)} done)</small>`:'—')}
    ${dkHas(p.dev_handed_over)?`<h4>Developer record</h4>${L('Projects handed over',dkInt(p.dev_handed_over))}${L('Being built now',dkInt(p.dev_building_now))}${L('Late now',dkInt(p.dev_late_now))}${dkHas(p.dev_launch_to_handover_median)?L('Price, launch year to first ready year (median)',`${dk4S(p.dev_launch_to_handover_median)} <small>(${dkInt(p.dev_launch_to_handover_n)} projects)</small>`):''}`:''}`;
  const ut=U.length?`<div class="dk4ut"><table><thead><tr><th>Type</th><th>AED/ft²</th><th>Size ft²</th><th>Price AED</th><th>Net yield</th><th>Rent, 3 yrs</th><th>Value</th></tr></thead><tbody>${U.map(u=>`<tr><td>${dkE(u.type)}</td><td>${dk4Ft(u.aed_m2)}${/^estimated/.test(u.price_basis||'')?'<sup title="'+dkE(u.price_basis)+'">est</sup>':''}</td><td>${dk4Sq(u.size_m2)}</td><td>${dkHas(u.price_aed)?dkInt(u.price_aed):'—'}</td><td>${dk4P(u.net_yield)}</td><td>${dk4P(u.rent_part_3y_net)}</td><td>${u.value_reading?dkE(u.value_reading):'—'}</td></tr>`).join('')}</tbody></table></div>
    <p class="dim sm">Every type carries the building's Return and rating: inside a building the types moved together in price in the test. Est: fewer than 3 sales in 12 months, borrowed from the building's last 3 years, then the area, then Dubai.</p>`:'';
  const v3=p.v3_rating||dkHas(p.v3_forward)?`${p.v3_rating?L('v3 Atlas Rating',`<span class="dkr sm">${dkE(p.v3_rating)}</span>`):''}${dkHas(p.v3_forward)?L('v3 Forward Score',dkNum(p.v3_forward,1)+' / 10'):''}`:'';
  return `<header><div><p class="k">${dkE(p.area_name)} · engine v4 preview</p><h2 dir="auto">${dkE(p.name)}</h2>
      <p class="sb">${[p.developer?dkLogo(dkDevOf(p.project_number),p.developer)+dkE(p.developer):'','DLD project '+dkE(p.project_number),dk4Kind(p.model),p.status?dkE(String(p.status).toLowerCase()):'',p.handover?'handover '+dkDate(p.handover):''].filter(Boolean).join(' · ')}</p></div>
      <div class="hx"><button type="button" class="x" data-dkx aria-label="Close">×</button></div></header>
    ${dkGallery(p.project_number)}<div class="chips">${dk4Badge(p)}<span class="dk4m ${p.model==='off-plan'?'off':''}">${dk4Kind(p.model)}</span>${p.late_flag?dk4Late(p):''}</div>
    ${sec('Rating',rat)}${sec('Return',ret)}${sec('Value',val)}${sec('Liquidity',liq)}${sec('Risk: the facts',rsk)}${sec('By unit type',ut)}${sec('v3 today, for comparison',v3)}
    <footer><p>Sales to ${dkDate(F.d.data_as_of)} · project register ${dkDate(F.d.register_date)} · ${dkE(F.d.engine)}</p><p>${dkE(F.d.status)}</p></footer>`}

function dk4Click(c){let el;
  if(el=c('[data-dk4row]')){DK.pane='';DK.selF='';DK.sel=DK.sel===el.dataset.dk4row?'':el.dataset.dk4row;dkSide();return true}
  if(el=c('[data-dk4k]')){DK.k4=el.dataset.dk4k;DK.n4=60;dkPaint();return true}
  if(c('[data-dk4late]')){DK.l4=!DK.l4;DK.n4=60;dkPaint();return true}
  if(c('[data-dk4more]')){DK.n4+=60;dkPaint();return true}
  if(c('[data-dk4clear]')){DK.q4='';DK.k4='all';DK.l4=false;DK.n4=60;dkPaint(true);return true}
  return false}

const DK4CSS=`
#desk .dk4pv{display:inline-block;vertical-align:middle;margin-left:10px;padding:3px 8px;border:1px solid var(--dkv);border-radius:3px;font:600 10px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--dkv)}
#desk .dk4h{margin:26px 0 12px;font:600 11px "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:var(--dkl)}
#desk .dk4ans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#desk .dk4a{padding:14px 16px;border:1px solid var(--dke);border-radius:6px;background:var(--dkp)}
#desk .dk4a header{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}
#desk .dk4a h3{margin:0;font:600 16px "IBM Plex Sans",sans-serif;color:#f2fbff}
#desk .dk4a p{margin:6px 0 0;font-size:12.5px;color:var(--dkl)}#desk .dk4a p.q{color:#dceaf4;font-weight:500}
#desk .dk4st{padding:2px 7px;border-radius:3px;font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;border:1px solid}
#desk .dk4st.ok{color:var(--dkbuy);border-color:rgba(159,240,255,.45)}#desk .dk4st.fx{color:#e6cf8a;border-color:rgba(230,207,138,.45)}#desk .dk4st.nt{color:var(--dkl);border-color:var(--dke2)}
#desk .dk4cw{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:14px;align-items:start}
#desk .dk4cn p{margin:0 0 8px;font-size:12.5px;color:var(--dkl)}
#desk .dk4cmp{width:100%;border-collapse:collapse;border:1px solid var(--dke);background:var(--dkp);font:500 13px "IBM Plex Mono",monospace}
#desk .dk4cmp th{padding:7px 10px;font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--dkn);text-align:right;border-bottom:1px solid var(--dke)}
#desk .dk4cmp th:first-child{text-align:left}#desk .dk4cmp td{padding:7px 10px;text-align:right;color:var(--dkl);border-top:1px solid rgba(150,205,255,.08)}
#desk .dk4cmp td:first-child{text-align:left;color:#f2fbff}#desk .dk4cmp td.win{color:var(--dkbuy);font-weight:600}#desk .dk4cmp td.na{color:var(--dkn)}
#desk .dk4cmp tr.extra td{opacity:.78}
#desk .dk4tag{font:600 9px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--dkn)}
#desk .dk4m{display:inline-block;padding:1px 6px;border:1px solid rgba(159,240,255,.35);border-radius:3px;font:600 9px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--dkbuy)}
#desk .dk4m.off{border-color:rgba(167,139,250,.45);color:var(--dkv)}
#desk .dkth.v4,#desk .dkrow.v4{grid-template-columns:minmax(220px,2.2fr) 84px minmax(118px,1fr) minmax(118px,1fr) minmax(112px,1fr) 88px 104px 92px}
#desk .dkrow.v4 .c>b{display:block;font:600 14px "IBM Plex Mono",monospace;color:#f2fbff}
#desk .dkrow.v4 .c>b.lo{color:var(--dkl)}#desk .dkrow.v4 .c>b.gd,#desk .big b.gd{color:var(--dkbuy)}#desk .dkrow.v4 .c>b.bd,#desk .big b.bd{color:var(--dkwait)}
#desk .dkrow.v4 .c>em{display:block;font:500 10.5px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkn)}
#desk .dkrow.v4 .rt em.lo{display:block;margin-top:3px;font:500 9.5px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkn)}
#desk .dkrow.v4 .v3{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#desk .dkr.sm{height:20px;min-width:30px;padding:0 6px;font-size:10.5px}
#desk.side .dkth.v4,#desk.side .dkrow.v4{grid-template-columns:minmax(200px,2fr) 80px minmax(112px,1fr) minmax(112px,1fr) 100px}
#desk.side .dkth.v4 .c:nth-child(5),#desk.side .dkth.v4 .c:nth-child(6),#desk.side .dkth.v4 .c:nth-child(8),#desk.side .dkrow.v4 .lq,#desk.side .dkrow.v4 .yl,#desk.side .dkrow.v4 .v3{display:none}
#desk .dk4ut{overflow-x:auto}#desk .dk4ut table{width:100%;border-collapse:collapse;font:500 12px "IBM Plex Mono",monospace}
#desk .dk4ut th{padding:5px 6px;font:600 9px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--dkn);text-align:right;border-bottom:1px solid var(--dke)}
#desk .dk4ut td{padding:6px;text-align:right;color:var(--dkl);border-top:1px solid rgba(150,205,255,.08);white-space:nowrap}
#desk .dk4ut th:first-child,#desk .dk4ut td:first-child{text-align:left;color:#f2fbff}#desk .dk4ut sup{margin-left:3px;color:var(--dkv);font-size:8px;letter-spacing:.08em}
@media (max-width:1179px){#desk .dk4ans{grid-template-columns:repeat(2,minmax(0,1fr))}#desk .dk4cw{grid-template-columns:1fr}}
@media (max-width:899px){#desk .dk4ans{grid-template-columns:1fr}#desk .dk4pv{display:block;width:max-content;margin:6px 0 0}
  #desk .dkrow.v4{grid-template-columns:1fr 1fr;gap:8px 12px;padding:12px;border-top:1px solid var(--dke);border-radius:6px;margin-bottom:8px}
  #desk .dkrow.v4 .lq,#desk .dkrow.v4 .yl,#desk .dkrow.v4 .v3{display:block}#desk .dk4cmp{font-size:12px}#desk .dk4cmp th,#desk .dk4cmp td{padding:6px 6px}}
`;
