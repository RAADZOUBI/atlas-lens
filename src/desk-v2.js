// ---- Desk v2 (15 Dec 2026; Raed: "yes" to Today v2 on the design canvas "Atlas Desk · the feed") ----
// A left menu instead of the top tabs (a tab bar on phones), the Lens design system's tokens, and Today on one screen:
// Today.ai's cases as one-line rows that open one at a time (one score: the engine's Atlas score with its call and risk;
// the rest is behind "Why this score"), the day's cases on a map at their real places, four numbers and the agenda.
// The engine's market report for the day follows below that screen, as before. Desk branch only.
// The Desk still computes no score: positions come from the map files' points, counts are counts, Fear & Greed is the
// engine's own (engine-fng.json, read once by the Lens's v3Fg), never without the month before and its plain line.
const DK2KIND={risk:'DEAL',stall:'DEAL',task:'FOLLOW-UP',match:'MATCH',meet:'MEETING',ho:'HANDOVER'};
const DK2ICO={today:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',hq:'<path d="M4 20V9l8-5 8 5v11M9 20v-6h6v6"/>',
  stockyard:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  engine:'<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="12" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.5 6.8l7 4M8.5 17.2l7-4"/>',
  v4:'<path d="M4 18l5-6 4 4 7-9"/><path d="M15 7h5v5"/>',market:'<path d="M9 7V3M15 7V3M7 7h10v5a5 5 0 0 1-10 0zM12 17v4"/>',
  find:'<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',home:'<rect x="6" y="6" width="12" height="12" rx="1" transform="rotate(45 12 12)"/>'};
const dk2I=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${DK2ICO[k]||''}</svg>`;
const DK2SHORT={'Jumeirah Village Circle':'JVC'};
const DK2TAB={today:'Today',hq:'HQ',stockyard:'Stock',engine:'Engine',v4:'v4',market:'Market'};   // the phone's tab bar
const dk2Cid=id=>'dkc-'+String(id).replace(/[^\w-]/g,'-');

// ---- the frame: header and left menu ----
function dk2Clock(){const d=new Date(),p=n=>String(n).padStart(2,'0');
  return `${['SUN','MON','TUE','WED','THU','FRI','SAT'][d.getDay()]} ${d.getDate()} ${DKMON[d.getMonth()].toUpperCase()} · ${p(d.getHours())}:${p(d.getMinutes())}`}
function dk2Shell(){const ag=(DK.demo&&DK.demo.agency&&DK.demo.agency.name)||'Demo Agency';
  const nav=DKVIEWS.map(([k,n])=>{const b=DKBUILT.has(k);
    return `<button type="button" data-dkview="${k}" aria-pressed="${DK.view===k}"${b?'':' class="nx"'}>${dk2I(k)}<span class="l">${dkE(n)}</span><span class="s">${dkE(DK2TAB[k]||n)}</span>${k==='today'?'<span class="ct" hidden></span>':''}${k==='hq'||k==='market'?dkDemoTag():''}</button>`}).join('');
  return `<header id="dkTop"><div class="dkBrand"><i></i>ATLAS<span>DESK</span></div>
    <label class="dk2q">${dk2I('find')}<input id="dk2Q" type="search" autocomplete="off" placeholder="Find a case, buyer or project" aria-label="Find in Today's cases" value="${dkE(DK.q2||'')}"></label>
    <span class="dk2sp"></span>
    <div class="dk2mood" role="group" aria-label="Mood"><button type="button" data-dkmood="real" aria-pressed="false">Real</button><button type="button" data-dkmood="xray" aria-pressed="false">X-ray</button><button type="button" data-dkmood="bones" aria-pressed="false">Bones</button><button type="button" data-dkmood="gravity" aria-pressed="false">Gravity</button><button type="button" aria-pressed="true" tabindex="-1">Desk</button></div>
    <span class="dk2ag"><b>${dkE(ag)}</b>${dkDemoTag()}</span><span class="dk2clk" id="dk2Clk">${dk2Clock()}</span>
    <button type="button" id="dkBack" data-desk="close" title="Back to the Lens">Lens ▸</button></header>
    <div id="dkBody"><nav id="dkNav" aria-label="Desk"><p class="dk2nl">Desk</p>${nav}
      <p class="dk2nl">Home</p><button type="button" class="dk2pin" data-dk2home title="The Lens's home: Creek Waters 2 Tower, flat 4503">${dk2I('home')}<span class="l">Flat 4503</span><b id="dk2HomeA"></b></button>
      <button type="button" id="dkEng" data-dkpane="engine" title="The engine files the Desk is reading, from engine-manifest.json">${dkPlate()}</button></nav>
    <main id="dkMain" tabindex="-1"></main></div><aside id="dkSide" hidden aria-label="Details"></aside>`}

// ---- Fear & Greed: the engine's, as the Lens reads it (v3.js) ----
function dk2Fg(){try{return typeof v3Fg==='function'?v3Fg():null}catch(e){return null}}
function dk2FgKick(){try{if(typeof V3FG==='object'&&!V3FG.st&&typeof v3FgLoad==='function'){v3FgLoad();let n=0;const t=setInterval(()=>{if(V3FG.st===2||V3FG.st===-1||++n>40){clearInterval(t);if(DK.on&&DK.view==='today')dkPaint()}},300)}}catch(e){}}

// ---- the rows of the day ----
function dk2Recap(){const A=DK.demo,Z=DK.cz;if(!A||!Z)return [];const y=dkIso(dkOn(-1)),R=[],tn=id=>(Z.team[id]||{}).name||'';
  for(const d of A.deals)if(d.reserved_on===-1)R.push({k:'deals',t:`${tn(d.agent)} signed a reservation: ${Z.who(d)} at ${Z.pn(d.project)}, ${dkAED(d.price_aed)}`,key:d.project});
  for(const m of A.meetings||[])if(m.day===-1&&m.kind!=='Team')R.push({k:'meet',t:`${tn(m.agent)} held a ${m.kind.toLowerCase()} at ${Z.pn(m.project)}${m.buyer&&Z.buy[m.buyer]?' with '+Z.buy[m.buyer].name:''}`,key:m.project});
  for(const t of A.tasks||[])if(t.done_on===-1)R.push({k:'task',t:`${tn(t.owner)}: ${t.title}`});
  for(const g of A.log||[])if(g.day===-1)R.push({k:'log',t:`${tn(g.who)}: ${g.text}`});
  for(const c of Z.L){const s=dkSt(c.id);if(s.done&&s.on===y)R.push({k:'log',t:`Closed in Today.ai: ${c.tt}`})}
  return R}
// where a case sits on the map: its project, or for a match the first project that fits
function dk2Loc(c){const x=c.x||(c.type==='match'?((c.nb&&c.nb[0])||(c.m&&c.m[0])):null);return x&&x.ll?x:null}
function dk2Rows(day){if(!DK.cz)return null;const ok=c=>!DK.ta||!c.area||c.area===DK.ta,q=String(DK.q2||'').trim().toLowerCase();
  const all=dkOpenC(day).filter(ok);
  const rows=all.filter(c=>(!DK.tk2||DK.tk2===c.ring)&&(!q||[c.tt,c.x&&c.x.name,c.buyer&&c.buyer.name,c.deal&&DK.cz.who(c.deal)].some(s=>s&&String(s).toLowerCase().includes(q))));
  return {all,rows}}
const dk2Bad=c=>c.type==='risk'||c.type==='stall'||(c.type==='task'&&c.task&&c.task.due<0);
function dk2Sub(c){const Z=DK.cz,d=c.deal,s=dkSt(c.id),to=s.to&&Z.team[s.to];let t='';
  if(c.type==='risk'||c.type==='stall'||c.type==='ho'){const a=d&&Z.team[d.agent];t=[d&&Z.who(d),d&&dkAED(d.price_aed),a&&a.name].filter(Boolean).join(' · ')}
  else if(c.type==='task'){const a=Z.team[c.task.owner];t=[c.task.due<0?`${dkPl(-c.task.due,'day','days')} late`:dkAgo(c.task.due),a&&a.name].filter(Boolean).join(' · ')}
  else if(c.type==='match'){const sh=[...(c.nb||[]),...(c.m||[]).filter(x=>!(c.nb||[]).includes(x))].slice(0,2);t=sh.map(x=>x.name).join(', ')}
  else if(c.type==='meet'){const a=Z.team[c.meet.agent];t=[c.buyer&&c.buyer.name,a&&a.name].filter(Boolean).join(' · ')}
  return t+(to?` · Assigned to ${to.name}`:'')}
// the case's one score: the engine's Atlas score with its call and risk; every other score is behind "Why this score"
function dk2Score(x){if(!x)return '';const p=x.p;
  return `<div class="dk2sc"><span class="k">Atlas</span><b>${dkHas(p.market_atlas)?Number(p.market_atlas).toFixed(1):'—'}</b>${dkChip(p)}${p.risk&&p.risk!=='Low'?`<span class="dkrk ${dkRiskCl(p.risk)}">${dkE(p.risk)} risk</span>`:''}
    <span class="nm">${dkE(x.name)}</span><button type="button" class="dk2why" data-dkcard="${dkE(x.f+'|'+x.key)}" aria-pressed="false">Why this score ›</button></div>${dkVerdict(p)}`}
function dk2Deal(d){if(!d)return '';const Z=DK.cz,a=Z.team[d.agent];
  return `<p class="dk2dl">${dkDemoTag()}${dkAv((Z.buy&&Z.buy[d.buyer])||null)}<b>${dkE(Z.who(d))}</b><span>${dkE(d.unit||'')}</span><span>${dkAED(d.price_aed)}</span><span>${dkE(DKSTG[d.stage]||d.stage)}</span>${a?`<span>${dkAv(a)}${dkE(a.name)}</span>`:''}</p>`}
function dk2Prim(c){const Z=DK.cz,d=c.deal;
  if(c.type==='risk')return dkDoneB(c,`Called ${Z.who(d).split(' ')[0]}`)+(c.alts&&c.alts.length?`<button type="button" class="dkbtn sm gh" data-dkcmp="${dkE(c.id)}">Compare</button>`:'');
  if(c.type==='task')return c.task.draft?dkApprB(c):dkDoneB(c);
  if(c.type==='match'){const n=Math.min(3,[...(c.nb||[]),...(c.m||[])].filter((x,i,a)=>a.indexOf(x)===i).length);return `<button type="button" class="dkbtn sm" data-dkcmp="${dkE(c.id)}">Compare ${n}</button>`+dkDoneB(c,'Sent to the buyer')}
  if(c.type==='meet')return dkDoneB(c,c.meet.day===0?'Mark held':'Pack ready');
  if(c.type==='stall')return dkApprB(c);
  if(c.type==='ho')return dkDoneB(c,'Client updated');
  return ''}
function dk2Det(c){const Z=DK.cz,d=c.deal;let b='';
  if(c.type==='risk'){const i=c.ch,fn=i.kind==='buy_dropped'?dkTb:i.kind==='newly_severe'?dkKb:dkRb;
    b=`<p class="dk2ch">The engine moved it ${fn(i.was)}<i>→</i>${fn(i.now)} · ${dkDate((DK.td.today||{}).compared_with)} → ${dkDate(DK.man.data_as_of)}</p>${dk2Score(c.x)}${dk2Deal(d)}
      ${c.buyer&&c.alts&&c.alts.length?`<p class="dk2fit">Buy calls that fit ${dkE(c.buyer.name)}'s brief: ${c.alts.slice(0,2).map(x=>`<button type="button" data-dkcard="${dkE(x.f+'|'+x.key)}" aria-pressed="false">${dkE(x.name)}</button>`).join(' ')}</p>`:''}`}
  else if(c.type==='match'){const show=[...(c.nb||[]),...(c.m||[]).filter(x=>!(c.nb||[]).includes(x))].slice(0,3),nbs=new Set((c.nb||[]).map(x=>x.key)),r=c.buyer.brief||{};
    b=`<p class="dk2dl">${dkDemoTag()}${dkAv(c.buyer)}<b>${dkE(c.buyer.name)}</b><span>${dkE(c.buyer.kind||'')}</span><span>${dkE(r.beds||'')}</span><span>${dkE((r.areas||[]).join(', '))}</span><span>up to ${dkInt(r.max_aed_ft2)} AED/ft²</span></p>
      <div class="dk2ms">${show.map(x=>`<button type="button" class="dk2m" data-dkcard="${dkE(x.f+'|'+x.key)}" aria-pressed="false"><b>${dkE(x.name)}</b><span class="k">Atlas</span><em>${dkHas(x.p.market_atlas)?Number(x.p.market_atlas).toFixed(1):'—'}</em>${dkChip(x.p)}${nbs.has(x.key)?'<span class="dknew">New Buy</span>':''}</button>`).join('')}</div>`}
  else if(c.type==='meet'){const m=c.meet,a=Z.team[m.agent];b=`<p class="dk2ch">${dkE(m.kind)} · ${dkDay(m.day)} ${dkE(m.time)}${a?' · '+dkE(a.name):''}${c.buyer?' · '+dkE(c.buyer.name):''}</p>${dk2Score(c.x)}${dk2Deal(d)}`}
  else if(c.type==='task'){const t=c.task,a=Z.team[t.owner];b=`<p class="dk2ch">${t.due<0?`Due ${dkDay(t.due)} · ${dkPl(-t.due,'day','days')} late`:`Due ${dkAgo(t.due)}, ${dkDay(t.due)}`}${a?' · '+dkE(a.name):''}</p>${dk2Deal(d)}${dkDraft(t.draft)}`}
  else if(c.type==='stall'){const first=Z.who(d).split(' ')[0];b=`<p class="dk2ch">No contact for ${dkPl(-d.last_activity,'day','days')} · next step: ${dkE(d.next_step||'—')}</p>${dk2Score(c.x)}${dk2Deal(d)}
      ${dkDraft(`Hi ${first}, I wanted to check in on the ${String(d.unit||'home').split(',')[0].toLowerCase()} at ${Z.pn(d.project)}. Happy to answer any questions, or set up a call this week.`)}`}
  else if(c.type==='ho'){const h=c.ho;b=`<p class="dk2ch">Handover filed for ${dkDate(h.filed_handover)}${dkHas(h.progress_pct)?` · ${dkW(h.progress_pct)}% built`:''}${dkHas(h.late_handover_chance_pct)?` · ${dkW(h.late_handover_chance_pct)}% chance of a late handover`:''}</p>${dk2Score(c.x)}${dk2Deal(d)}`}
  return `<div class="dk2d">${b}${dkActs(c,dk2Prim(c))}<button type="button" class="dk2full" data-dk2full aria-expanded="${!!DK.c2full}">${DK.c2full?'Hide the full case':'The full case'}</button>${DK.c2full?dkCase(c):''}</div>`}
function dk2Row(c,i,open){const kd=DK2KIND[c.type]||'';
  return `<li class="dk2c" id="${dk2Cid(c.id)}" data-k="${dkE(c.type)}" data-ring="${dkE(c.ring)}"><button type="button" class="dk2row${dk2Bad(c)?' bad':''}" data-dk2open="${dkE(c.id)}" aria-expanded="${open}">
    <span class="n">${i+1}</span><span class="t"><span class="kd">${kd}</span><b>${dkE(c.tt)}</b><span class="sb">${dkE(dk2Sub(c))}</span></span>
    <svg viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="${open?'M2 4l4 4 4-4':'M4 2l4 4-4 4'}"/></svg></button>${open?dk2Det(c):''}</li>`}

// ---- the map: the day's cases at their real places (the map files' points), on Mapbox when the Lens has its token ----
const dk2Mx=lo=>(lo+180)/360,dk2My=la=>{const s=Math.sin(la*Math.PI/180);return .5-Math.log((1+s)/(1-s))/(4*Math.PI)};
// pad: room kept free for the overlays (title and button on top, the strip at the bottom)
function dk2View(pts,W,H,pad){let x0=1,x1=0,y0=1,y1=0;for(const [lo,la] of pts){const x=dk2Mx(lo),y=dk2My(la);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  const iw=Math.max(40,W-pad.l-pad.r),ih=Math.max(40,H-pad.t-pad.b),sx=Math.max(x1-x0,1e-5),sy=Math.max(y1-y0,1e-5);
  const z=Math.max(9,Math.min(15,Math.log2(Math.min(iw/(sx*512),ih/(sy*512))))),ws=512*Math.pow(2,z),cx=(x0+x1)/2,cy=(y0+y1)/2,ox=pad.l+iw/2,oy=pad.t+ih/2;
  const mx=cx+(W/2-ox)/ws,my=cy+(H/2-oy)/ws;   // the image's own centre, for Mapbox
  return {z,W,H,lon:mx*360-180,lat:Math.atan(Math.sinh(Math.PI*(1-2*my)))*180/Math.PI,px:(lo,la)=>[(dk2Mx(lo)-cx)*ws+ox,(dk2My(la)-cy)*ws+oy]}}
function dk2Map(rows){const d=DK.td||{},T=d.today||{},C=T.counts||{},Y=d.yesterday||{},L3=Y.last_3_months||{},M=d.tomorrow||{},FW=M.forward||{};
  const pins=[];rows.forEach((c,i)=>{const x=dk2Loc(c);if(x)pins.push({id:c.id,n:i+1,ll:x.ll,cl:c.type==='risk'||c.type==='stall'?'bad':c.type==='meet'?'meet':''})});
  const strip=DK.day==='yesterday'?`<span class="u">LAST 3 MONTHS</span><span>${dkW(L3.sales)} flat sales</span>${dkHas(L3.sales_vs_last_year_pct)?`<span class="${L3.sales_vs_last_year_pct<0?'dn':'up'}">${L3.sales_vs_last_year_pct<0?'▼':'▲'} ${dkW(Math.abs(L3.sales_vs_last_year_pct))}% on a year</span>`:''}`:
    DK.day==='tomorrow'?`<span class="u">NEXT</span><span>${dkW(FW.buy)} Buy · ${dkW(FW.wait)} Wait on the Forward list</span><span>${dkW((M.handovers_engine_areas||[]).length)} handovers filed</span>`:
    `<span class="u">SINCE ${dkE(dkDate(T.compared_with)).toUpperCase()}</span><span class="up">▲ ${dkW(C.rating_up)} up</span><span class="dn">▼ ${dkW(C.rating_down)} down</span><span>${dkW(C.new_buy)} new Buy</span><span>${dkW(C.buy_dropped)} Buy dropped</span>`;
  DK.p2=pins;
  return `<section class="dk2map" id="dk2Map" aria-label="The day's cases on the city"><img id="dk2MapImg" alt="" hidden><svg id="dk2MapSvg" aria-hidden="true"></svg><div id="dk2Pins"></div>
    <span class="dk2mt">The day on the city</span><button type="button" class="dk2ml" data-desk="close" title="Back to the Lens's map">Open in Lens</button>
    <div class="dk2ms2">${strip}<span class="sp"></span><span class="dkeng2">ENGINE</span></div><span class="dk2at" id="dk2MapAt" hidden>© Mapbox © OpenStreetMap</span></section>`}
function dk2MapFit(){const box=document.getElementById('dk2Map');if(!box)return;const W=Math.round(box.clientWidth),H=Math.round(box.clientHeight);if(W<40||H<40)return;
  const ix=dkIx(),pins=DK.p2||[],pts=ix.filter(x=>x.ll).map(x=>x.ll);if(!pts.length)return;
  const V=dk2View(pts,W,H,innerWidth<=899?{t:52,b:30,l:24,r:24}:{t:64,b:80,l:36,r:36}),svg=document.getElementById('dk2MapSvg'),pl=document.getElementById('dk2Pins'),img=document.getElementById('dk2MapImg'),at=document.getElementById('dk2MapAt');
  // the engine's projects as faint dots, and each area's name with its Buy calls
  const dots=ix.filter(x=>x.ll).map(x=>{const [a,b]=V.px(x.ll[0],x.ll[1]);return `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${x.p.timing==='Buy'?2.4:1.6}" class="${x.p.timing==='Buy'?'b':''}"/>`}).join('');
  const areas=dkMaps().map(m=>{const r=ix.filter(x=>x.f===m.file&&x.ll);if(!r.length)return '';let sx=0,sy=0;for(const x of r){const [a,b]=V.px(x.ll[0],x.ll[1]);sx+=a;sy+=b}
    const nb=r.filter(x=>x.p.timing==='Buy').length;return `<span class="dk2al" style="left:${(sx/r.length).toFixed(0)}px;top:${(sy/r.length+18).toFixed(0)}px">${dkE((DK2SHORT[m.area]||m.area).toUpperCase())} · ${nb} BUY</span>`}).join('');
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=dots;
  const seen={};const ph=pins.map(p=>{const k=p.ll.join(','),o=(seen[k]=(seen[k]||0)+1)-1;const [a,b]=V.px(p.ll[0],p.ll[1]);
    return `<button type="button" class="dk2p ${p.cl}" data-dk2open="${dkE(p.id)}" style="left:${(a+o*16).toFixed(0)}px;top:${b.toFixed(0)}px" aria-label="Case ${p.n}"${DK.c2o===p.id?' aria-current="true"':''}>${p.n}</button>`}).join('');
  const h=ix.find(x=>x.key===ENG2HOME&&x.ll);let hm='';
  if(h){const [a,b]=V.px(h.ll[0],h.ll[1]);hm=`<span class="dk2hm" style="left:${a.toFixed(0)}px;top:${b.toFixed(0)}px"></span><button type="button" class="dk2ht${a>W-160?' lf':''}" data-dk2home style="left:${a.toFixed(0)}px;top:${b.toFixed(0)}px" title="${dkE(h.name)}: the Lens's home, flat 4503"><b>4503 · Atlas ${dkHas(h.p.market_atlas)?Number(h.p.market_atlas).toFixed(1):'—'}</b></button>`}
  pl.innerHTML=areas+hm+ph;
  const t=dkTok();if(t&&W<=1280&&H<=1280){const u=`https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/${V.lon.toFixed(5)},${V.lat.toFixed(5)},${V.z.toFixed(2)},0/${W}x${H}@2x?access_token=${encodeURIComponent(t)}&attribution=false&logo=false`;
    if(img.dataset.u!==u){img.dataset.u=u;img.onload=()=>{img.hidden=false;at.hidden=false;box.classList.add('img')};img.onerror=()=>{img.hidden=true;at.hidden=true;box.classList.remove('img')};img.src=u}}}

// what was closed today (Undo) or snoozed to tomorrow (Bring back), this browser only
function dk2Done(){const Z=DK.cz;if(!Z)return '';const t=dkIso(dkT0());
  const L=DK.day==='today'?Z.L.filter(c=>{const s=dkSt(c.id);return s.done&&s.on===t}):DK.day==='tomorrow'?Z.L.filter(c=>dkSt(c.id).snz):[];if(!L.length)return '';
  return `<section class="dk2dn" aria-label="${DK.day==='today'?'Closed today':'Snoozed to tomorrow'}"><p class="dk2h"><span>${DK.day==='today'?`Closed today · ${L.length}`:`Snoozed to tomorrow · ${L.length}`}</span></p>
    ${L.map(c=>`<div class="dk2dn1"><span>${dkE(c.tt)}${dkSt(c.id).ap?' <em>Approved. DEMO: nothing was sent.</em>':''}</span><button type="button" class="dkbtn sm gh" data-dkundo="${dkE(c.id)}">${DK.day==='today'?'Undo':'Bring back today'}</button></div>`).join('')}</section>`}

// ---- the numbers and the agenda ----
function dk2Nums(d){const fg=dk2Fg(),N=(d.phase||{}).now||null,P=dkPace(),A=DK.demo;
  const open=A?A.deals.filter(x=>['enquiry','viewing','offer','reservation'].includes(x.stage)):[],sum=open.reduce((s,x)=>s+(+x.price_aed||0),0);
  const fgc=fg?(fg.v<45?'dn':fg.v>55?'up':''):'';
  return `<section class="dk2nums" aria-label="Key numbers">
    <div class="dk2n dk2fg"><div><span class="k">Fear &amp; Greed · Dubai</span><b>${fg?fg.v:'—'} <em class="${fgc}">${fg?dkE(fg.lab):''}</em></b><span class="u">${fg?`${v3M(fg.month).toUpperCase()}${fg.before?` · ${v3M(fg.before.month).toUpperCase()}: ${fg.before.index}`:''}`:'DUBAI'}</span></div>
      <p>${fg?dkE(fg.plain):'The engine\'s Fear &amp; Greed did not load.'}${fg?`<small>${V3FGS}. No part in any score, not a forecast.</small>`:''}</p></div>
    <div class="dk2n"><span class="k">Market phase</span><b>${N?dkE(N.phase):'—'}</b><span class="u">${N?`${dkE(N.side||'').toUpperCase()} SIDE${N.if_turns?' · NEXT '+dkE(N.if_turns).toUpperCase():''}`:''}</span></div>
    <div class="dk2n dkpace"><span class="kk"><span class="k">Reserved</span>${dkDemoTag()}</span><b>${P?P.n:'—'}<em> / ${P?dkE(P.of):''}</em></b><span class="u">${P?`${dkE(P.month).toUpperCase()} · ${P.left} DAYS LEFT`:''}</span></div>
    <div class="dk2n"><span class="kk"><span class="k">Pipeline</span>${dkDemoTag()}</span><b>${A?(sum/1e6).toFixed(1):'—'}<em>M</em></b><span class="u">AED · ${open.length} OPEN DEALS</span></div></section>`}
function dk2Agenda(){const A=DK.demo,Z=DK.cz;if(!A||!Z)return '';const off=DK.day==='yesterday'?-1:DK.day==='tomorrow'?1:0;
  const ms=(A.meetings||[]).filter(m=>m.day===off).sort((a,b)=>a.time.localeCompare(b.time));
  return `<section class="dk2card dk2agd" aria-label="Agenda"><p class="dk2h"><span>Agenda · ${dkE(dkDay(off))}</span><span class="dk2rt"><button type="button" class="dk2rs" data-dkreset title="Made-up agency: its people, buyers, deals and tasks are not real; the projects and every engine value are. What you do to a case is kept in this browser only.">Reset the demo</button>${dkDemoTag()}</span></p>
    ${ms.length?ms.map(m=>{const a=Z.team[m.agent],b=m.buyer&&Z.buy[m.buyer];return `<div class="dk2ar"><span class="tm">${dkE(m.time)}</span><span class="tx">${dkE(m.title)}${m.project?' · '+dkE(Z.pn(m.project)):''}${b?' · '+dkE(b.name):''}</span>${a?dkAv(a):''}</div>`}).join(''):'<p class="dknt">No meetings.</p>'}</section>`}

// ---- Today v2 ----
function dk2Today(main,full){const F=DK.files['engine-today.json']||{st:0},d=DK.td;
  if(F.st===2){dkLoadDemo();for(const m of dkMaps())dkLoadScope(m.file)}
  dk2FgKick();const fg=dk2Fg();
  const sig=['v2',DK.day,DK.tk,DK.tk2,DK.c2,DK.c2all?1:0,DK.c2full?1:0,DK.q2||'',DK.ta,DK.ym,DK.ymo,DK.fl,DK.ps,DK.pa?1:0,DK.ov,DK.ol,DK.oa?1:0,DK.lang,F.st,DK.acc?1:0,DK.dst,dkMapsSt().join(''),DK.cv||0,DK.asg,dkIso(dkT0()),fg?fg.v:'',innerWidth>899?1:0].join('|');
  if(!full&&main.dataset.v==='today'&&main.dataset.sig===sig)return;
  main.dataset.v='today';main.dataset.sig=sig;DK.cz=dkCases();
  const day=DKDAYS.find(x=>x[0]===DK.day)||DKDAYS[1],ag=DK.demo?DK.demo.agency.name:'the agency';
  const bar=`<div class="dk2bar"><p class="k">Today.ai · ${dkE(dkDay(DK.day==='yesterday'?-1:DK.day==='tomorrow'?1:0))}</p>
    <span class="dklang" role="group" aria-label="Language of the engine's verdicts"><button type="button" data-dklang="en" aria-pressed="${DK.lang==='en'}">EN</button><button type="button" data-dklang="ar" aria-pressed="${DK.lang==='ar'}" lang="ar">ع</button></span>
    <div class="dk2day" role="group" aria-label="Day">${DKDAYS.map(([k,n])=>`<button type="button" data-dkday="${k}" aria-pressed="${DK.day===k}">${dkE(n)}</button>`).join('')}</div></div>`;
  let card,rows=[],mapRows=[];
  if(F.st<0)card=`<div class="dkmsg in"><h2>The Today file could not be used</h2><p><code>engine-today.json</code>: ${dkE(F.err)}. The Desk shows it only when it matches the manifest.</p><button type="button" class="dkbtn" data-dkretry>Try again</button></div>`;
  else if(F.st<2||!d||!DK.cz)card=DK.dst<0||dkMapsSt().some(s=>s<0)?dkAgWait():'<div class="dkmsg in"><p class="k">Today.ai is reading the engine and the agency\'s records</p></div>';
  else if(DK.day==='yesterday'){const R=dk2Recap();
    card=`<p class="dk2ey"><span class="dot"></span>Today.ai · yesterday</p><h1 class="dk2ans"><em>${dkPl(R.length,'thing','things')}</em> happened at ${dkE(ag)} yesterday.</h1>
      <p class="dk2sub">From the demo agency's records and the cases closed in this browser.</p>
      <div class="dk2list"><ul class="dk2rows dkrc">${R.map((r,i)=>`<li class="dk2c"><div class="dk2row ro"><span class="n">${i+1}</span><span class="t"><span class="kd">${dkE(r.k==='deals'?'DEAL':r.k==='meet'?'MEETING':r.k==='task'?'TASK':'LOG')}</span>${dkE(r.t)}</span></div></li>`).join('')||'<li class="dknt">Nothing was recorded yesterday.</li>'}</ul></div>`}
  else{const D=dk2Rows(DK.day),all=D.all;rows=D.rows;const n=all.length,first=Math.min(3,n);
    let oid=DK.c2;if(oid===undefined||(oid&&!rows.some(c=>c.id===oid)))oid=rows.length?rows[0].id:'';DK.c2o=oid;
    const lim=DK.c2all||DK.q2?rows.length:innerWidth<=899?4:7,shown=rows.slice(0,lim);mapRows=shown;
    const done=DK.day==='today'?DK.cz.L.filter(c=>{const s=dkSt(c.id);return s.done&&s.on===dkIso(dkT0())}).length:0;
    const snz=DK.day==='tomorrow'?DK.cz.L.filter(c=>dkSt(c.id).snz).length:0;
    const N=(d.phase||{}).now;
    const ans=DK.day==='tomorrow'?(n?`<em>${dkPl(n,'case','cases')}</em> ${n===1?'is':'are'} lined up for tomorrow.`:'<em>Nothing</em> is lined up for tomorrow.'):
      (n?`<em>${dkPl(first,'case','cases')}</em> need${first===1?'s':''} you first today.`:'<em>Nothing</em> needs you today.');
    const sub=DK.day==='tomorrow'?`From the demo agency's meetings, tasks and filed handovers${snz?` · ${dkPl(snz,'case','cases')} snoozed to tomorrow`:''}.`:
      `${dkPl(n,'case','cases')} open${done?` · ${done} closed today`:''}.${N?` Dubai is at ${dkE(N.phase)}`:''}${fg?`; Fear &amp; Greed reads ${dkE(fg.lab)}`:''}.`;
    const tabs=`<div class="dk2tabs" role="group" aria-label="Show one kind of case"><button type="button" data-dk2tk="" aria-pressed="${!DK.tk2}">All ${n}</button>${DKRA.map(([k,nm])=>{const m=all.filter(c=>c.ring===k).length;return m?`<button type="button" data-dk2tk="${k}" aria-pressed="${DK.tk2===k}">${dkE(nm)} ${m}</button>`:''}).join('')}</div>`;
    card=`<p class="dk2ey"><span class="dot"></span>Today.ai · ${DK.day==='tomorrow'?'tomorrow':'your day'}<span class="sp"></span>${dkDemoTag('DEMO CASES')}</p><h1 class="dk2ans">${ans}</h1><p class="dk2sub">${sub}</p>${tabs}
      <div class="dk2list"><ol class="dk2rows">${shown.map((c,i)=>dk2Row(c,i,c.id===oid)).join('')||`<li class="dknt">${DK.q2?'No case matches the search.':'No case of this kind.'}</li>`}</ol>
      ${dk2Done()}${rows.length>shown.length?`<button type="button" class="dkbtn sm gh dk2more" data-dk2all>${dkPl(rows.length-shown.length,'more case','more cases')}</button>`:DK.c2all&&rows.length>(innerWidth<=899?4:7)?'<button type="button" class="dkbtn sm gh dk2more" data-dk2all>Show fewer</button>':''}</div>`}
  const top=`<div class="dk2top"><section class="dk2l">${bar}<section class="dk2card dk2ai" aria-label="Today.ai">${card}</section></section>
    <section class="dk2r">${d&&F.st===2?dk2Map(mapRows):'<section class="dk2map" id="dk2Map"></section>'}${d&&F.st===2?dk2Nums(d):''}${dk2Agenda()}</section></div>`;
  const below=F.st===2&&d?`<section class="dk2below" aria-label="The market, from the engine"><p class="dk2h2">The market, from the engine · ${dkE(day[1])}</p>
    <div class="dktdw"><div class="dkfeed">${DK.day==='yesterday'?dkY(d):DK.day==='tomorrow'?dkM(d):dkT(d)}
      <p class="dkfoot">Read from <code>engine-today.json</code>, checked against the manifest by ${F.sum==='checksum'?'checksum':'size'}. Shown as the engine wrote it; the Desk adds no number of its own.</p></div>
      <aside class="dkrail" aria-label="At a glance">${dkRail(d)}</aside></div></section>`:'';
  main.innerHTML=`<div class="dk2">${top}${below}</div>`;
  const ct=document.querySelector('#dkNav [data-dkview="today"] .ct');if(ct){const k=DK.cz?dkOpenC('today').length:0;ct.textContent=k;ct.hidden=!k}
  const ha=document.getElementById('dk2HomeA');if(ha){const h=dkIx().find(x=>x.key===ENG2HOME);ha.textContent=h&&dkHas(h.p.market_atlas)?Number(h.p.market_atlas).toFixed(1):''}
  dk2MapFit();
  if(DK.fx){const el=main.querySelector(DK.fx);DK.fx='';if(el)try{el.focus({preventScroll:true})}catch(e){}}}

// ---- clicks (called first by dkClick) ----
function dk2Click(c){let el;
  if(el=c('[data-dkmood]')){const m=el.dataset.dkmood;dkClose();try{if(typeof v2SetMood==='function')v2SetMood(m)}catch(e){}return true}
  if(el=c('[data-dk2open]')){const id=el.dataset.dk2open;DK.c2=DK.c2o===id?'':id;DK.c2full=false;dkPaint();
    requestAnimationFrame(()=>{const r=document.getElementById(dk2Cid(id));if(r&&r.scrollIntoView)r.scrollIntoView({block:'nearest'})});return true}
  if(el=c('[data-dk2tk]')){DK.tk2=el.dataset.dk2tk;DK.c2=undefined;DK.c2all=false;DK.fx=`[data-dk2tk="${DK.tk2}"]`;dkPaint();return true}
  if(el=c('[data-dk2all]')){DK.c2all=!DK.c2all;dkPaint();return true}
  if(el=c('[data-dk2full]')){DK.c2full=!DK.c2full;dkPaint();return true}
  if(el=c('[data-dk2home]')){const x=dkIx().find(r=>r.key===ENG2HOME);if(x){DK.pane='';DK.sel=x.key;DK.selF=x.f;dkSide()}return true}
  return false}

const DK2CSS=`
#desk.v2{--l:var(--lens-home);--li:var(--lens-home-ink);--ls:var(--lens-home-soft);--ol:var(--on-lens-home);font-family:var(--font-sans)}
#desk.v2 #dkTop{height:60px;gap:12px;padding:0 16px;border-bottom:1px solid var(--glass-line);background:var(--glass);box-shadow:none}
#desk.v2 .dkBrand{border:0;background:none;box-shadow:none;padding:0 4px}
#desk.v2 .dk2q{flex:0 1 420px;min-width:160px;display:flex;align-items:center;gap:8px;height:38px;padding:0 14px;border-radius:999px;background:var(--raised);border:1px solid var(--glass-line);color:var(--ink-3)}
#desk.v2 .dk2q svg{width:16px;height:16px;flex:none}
#desk.v2 .dk2q input{flex:1;min-width:0;height:100%;border:0;outline:0;background:none;color:var(--ink);font:400 14px/1 var(--font-sans)}
#desk.v2 .dk2q:focus-within{border-color:var(--l)}
#desk.v2 .dk2sp{flex:1}
#desk.v2 .dk2mood{display:flex;gap:2px;padding:3px;border-radius:999px;background:var(--raised);border:1px solid var(--glass-line)}
#desk.v2 .dk2mood button{height:30px;padding:0 12px;border-radius:999px;color:var(--ink-2);font-size:13px}
#desk.v2 .dk2mood button:hover{background:var(--raised-hover);color:var(--ink)}
#desk.v2 .dk2mood button[aria-pressed="true"]{background:var(--ls);color:var(--ink);font-weight:600;box-shadow:inset 0 -2px 0 var(--l);cursor:default}
#desk.v2 .dk2ag{display:flex;align-items:center;gap:8px;white-space:nowrap;font-weight:600}
#desk.v2 .dk2clk{font:500 11px/14px var(--font-mono);letter-spacing:.06em;color:var(--ink-3);white-space:nowrap}
#desk.v2 #dkBack{height:34px;border-radius:999px;border:1px solid var(--glass-line);background:var(--raised);color:var(--ink);font:600 12px var(--font-sans);letter-spacing:.02em;text-transform:none}
#desk.v2 #dkBack:hover{background:var(--raised-hover)}
#desk.v2 .dkdemo{background:var(--demo-fill);color:var(--demo-ink);border:0;border-radius:6px;font:600 11px/14px var(--font-mono);letter-spacing:.06em;padding:2px 6px}
#desk.v2 #dkBody{flex:1;min-height:0;display:flex}
#desk.v2 #dkNav{flex:0 0 232px;display:flex;flex-direction:column;align-items:stretch;gap:2px;overflow-y:auto;padding:12px;border:0;border-right:1px solid var(--glass-line);border-radius:0;background:var(--glass);box-shadow:none}
#desk.v2 #dkNav .dk2nl{margin:10px 10px 4px;font:500 11px/14px var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3)}
#desk.v2 #dkNav .dk2nl:first-child{margin-top:2px}
#desk.v2 #dkNav button{display:flex;align-items:center;gap:10px;width:100%;height:40px;padding:0 10px;border:0;border-radius:12px;background:none;color:var(--ink-2);font:500 14px/1 var(--font-sans);letter-spacing:0;text-transform:none;box-shadow:none;text-align:left}
#desk.v2 #dkNav button+button{border-left:0}
#desk.v2 #dkNav button svg{width:18px;height:18px;flex:none}
#desk.v2 #dkNav button .l{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#desk.v2 #dkNav button .s{display:none}
#desk.v2 #dkNav button:hover{background:var(--raised-hover);color:var(--ink)}
#desk.v2 #dkNav button[aria-pressed="true"]{background:var(--ls);color:var(--ink);font-weight:600;box-shadow:inset 2px 0 0 var(--l)}
#desk.v2 #dkNav button .ct{min-width:22px;height:20px;padding:0 6px;border-radius:10px;background:var(--l);color:var(--ol);font:700 11px/20px var(--font-sans);text-align:center}
#desk.v2 #dkNav button small{margin:0;font:500 10px var(--font-mono);letter-spacing:.06em;color:var(--ink-3);text-transform:uppercase}
#desk.v2 #dkNav button.nx{color:var(--ink-3)}
#desk.v2 #dkNav .dk2pin svg{color:var(--l)}
#desk.v2 #dkNav .dk2pin b{font:600 14px var(--font-sans);color:var(--li)}
#desk.v2 #dkNav #dkEng{margin-top:auto;height:auto;flex-direction:column;align-items:flex-start;gap:4px;padding:10px 12px;border:1px solid var(--glass-line);border-radius:12px;background:var(--raised);font:500 11px/14px var(--font-mono);letter-spacing:.06em;color:var(--ink-3)}
#desk.v2 #dkNav #dkEng span{display:block;padding:0}
#desk.v2 #dkNav #dkEng .v{color:var(--ink);font-weight:600}
#desk.v2 #dkMain{flex:1;min-width:0;margin-right:0;padding:16px 20px 40px}
#desk.v2.side #dkMain{margin-right:460px}
#desk.v2 #dkSide{top:60px}
#desk.v2 .dk2top{display:flex;gap:16px;align-items:stretch;height:calc(100vh - 92px);min-height:640px}
#desk.v2 .dk2l{flex:0 1 560px;min-width:0;display:flex;flex-direction:column;gap:12px}
#desk.v2 .dk2r{flex:1 1 380px;min-width:0;display:flex;flex-direction:column;gap:12px}
#desk.v2 .dk2card{border-radius:18px;padding:20px;background:var(--glass);border:1px solid var(--glass-line);box-shadow:var(--shadow-glass)}
#desk.v2 .dk2bar{display:flex;align-items:center;gap:10px;min-height:36px}
#desk.v2 .dk2bar .k{flex:1;font:500 11px/14px var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3)}
#desk.v2 .dk2bar .dklang{margin:0}
#desk.v2 .dk2day{display:flex;gap:2px;padding:3px;border-radius:999px;background:var(--glass);border:1px solid var(--glass-line)}
#desk.v2 .dk2day button{height:30px;padding:0 14px;border-radius:999px;color:var(--ink-2);font-size:13px}
#desk.v2 .dk2day button:hover{color:var(--ink);background:var(--raised-hover)}
#desk.v2 .dk2day button[aria-pressed="true"]{background:var(--selected);color:var(--ink);font-weight:600}
#desk.v2 .dk2ai{flex:1;min-height:0;display:flex;flex-direction:column}
#desk.v2 .dk2ey{display:flex;align-items:center;gap:8px;margin:0;font:500 11px/14px var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--li)}
#desk.v2 .dk2ey .dot{width:8px;height:8px;border-radius:50%;background:var(--l)}
#desk.v2 .dk2ey .sp{flex:1}
#desk.v2 .dk2ans{margin:10px 0 0;font:600 34px/40px var(--font-sans);letter-spacing:-.015em;color:var(--ink)}
#desk.v2 .dk2ans em{font-style:normal;color:var(--li)}
#desk.v2 .dk2sub{margin:6px 0 0;color:var(--ink-2)}
#desk.v2 .dk2tabs{display:flex;flex-wrap:wrap;gap:4px;margin-top:14px}
#desk.v2 .dk2tabs button{height:32px;padding:0 12px;border-radius:999px;color:var(--ink-2);font-size:13px}
#desk.v2 .dk2tabs button:hover{background:var(--raised-hover);color:var(--ink)}
#desk.v2 .dk2tabs button[aria-pressed="true"]{background:var(--ls);color:var(--ink);font-weight:600;box-shadow:inset 0 -2px 0 var(--l)}
#desk.v2 .dk2list{flex:1;min-height:0;overflow-y:auto;margin:10px -10px 0;padding:0 10px 4px;scrollbar-width:thin;scrollbar-color:var(--glass-line) transparent}
#desk.v2 .dk2rows{list-style:none;margin:0;padding:0;display:grid;gap:4px}
#desk.v2 .dk2row{width:100%;display:grid;grid-template-columns:28px minmax(0,1fr) 12px;gap:10px;align-items:center;padding:8px 10px;border-radius:12px;text-align:left;color:var(--ink-2)}
#desk.v2 .dk2row svg{width:12px;height:12px}
#desk.v2 .dk2row.ro{grid-template-columns:28px minmax(0,1fr)}
#desk.v2 button.dk2row:hover{background:var(--raised-hover)}
#desk.v2 .dk2row[aria-expanded="true"]{background:var(--ls);box-shadow:inset 2px 0 0 var(--l)}
#desk.v2 .dk2row .n{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font:700 13px/1 var(--font-sans);border:1.5px solid var(--l);color:var(--li)}
#desk.v2 .dk2row.bad .n{border-color:var(--down);color:var(--down-ink)}
#desk.v2 .dk2row[aria-expanded="true"] .n{background:var(--l);color:var(--ol);border:0}
#desk.v2 .dk2row.bad[aria-expanded="true"] .n{background:var(--down);color:#2a0a10}
#desk.v2 .dk2row .t{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#desk.v2 .dk2row .t b{color:var(--ink);font-weight:600;margin-right:8px}
#desk.v2 .dk2row .kd{font:500 10px/12px var(--font-mono);letter-spacing:.06em;color:var(--ink-3);margin-right:8px}
#desk.v2 .dk2d{margin:4px 0 8px 38px;padding:12px 14px;border-radius:12px;background:var(--raised);border:1px solid var(--glass-line);display:flex;flex-direction:column;gap:10px}
#desk.v2 .dk2d .dkacts{margin:0}
#desk.v2 .dk2ch{margin:0;color:var(--ink-2);font-size:13px}
#desk.v2 .dk2ch i{font-style:normal;margin:0 6px;color:var(--ink-3)}
#desk.v2 .dk2sc{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
#desk.v2 .dk2sc .k,#desk.v2 .dk2m .k{font:500 11px/14px var(--font-mono);letter-spacing:.06em;color:var(--ink-3);text-transform:uppercase}
#desk.v2 .dk2sc>b{font:600 20px/24px var(--font-sans);color:var(--ink)}
#desk.v2 .dk2sc .nm{color:var(--ink-2);font-size:13px}
#desk.v2 .dk2why{margin-left:auto;color:var(--li);font-size:13px;font-weight:600}
#desk.v2 .dk2why:hover{color:var(--ink)}
#desk.v2 .dk2d .dkvd{display:block;color:var(--ink-2);font-size:13px;line-height:19px}
#desk.v2 .dk2dl{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin:0;color:var(--ink-2);font-size:13px}
#desk.v2 .dk2dl b{color:var(--ink)}
#desk.v2 .dk2dl span{display:inline-flex;align-items:center;gap:6px}
#desk.v2 .dk2fit{margin:0;color:var(--ink-2);font-size:13px}
#desk.v2 .dk2fit button,#desk.v2 .dk2m{color:var(--li);font-weight:600}
#desk.v2 .dk2ms{display:grid;gap:4px}
#desk.v2 .dk2m{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:var(--raised);border:1px solid var(--glass-line)}
#desk.v2 .dk2m b{flex:1;min-width:140px;color:var(--ink)}
#desk.v2 .dk2m em{font-style:normal;font-weight:600;color:var(--ink)}
#desk.v2 .dk2full{align-self:flex-start;color:var(--ink-3);font-size:12px}
#desk.v2 .dk2full:hover{color:var(--ink)}
#desk.v2 .dk2more{margin-top:8px}
#desk.v2 .dk2map{position:relative;flex:1 1 300px;min-height:260px;border-radius:18px;overflow:hidden;background:var(--map-ground);border:1px solid var(--glass-line)}
#desk.v2 .dk2map>img,#desk.v2 .dk2map>svg{position:absolute;inset:0;width:100%;height:100%;display:block}
#desk.v2 .dk2map>svg circle{fill:var(--bld-high)}
#desk.v2 .dk2map>svg circle.b{fill:var(--timing-buy);opacity:.55}
#desk.v2 .dk2map.img>svg circle{opacity:.35}
#desk.v2 .dk2map.img>svg circle.b{opacity:.45}
#desk.v2 #dk2Pins{position:absolute;inset:0}
#desk.v2 .dk2p{position:absolute;transform:translate(-50%,-50%);width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:700 12px/1 var(--font-sans);background:var(--l);color:var(--ol);border:2px solid var(--map-ground);box-shadow:var(--shadow-tag);z-index:2}
#desk.v2 .dk2p.bad{background:var(--down);color:#2a0a10}
#desk.v2 .dk2p.meet{background:var(--ink);color:var(--map-ground)}
#desk.v2 .dk2p[aria-current="true"]{outline:2px solid var(--ink);outline-offset:2px;z-index:3}
#desk.v2 .dk2al{position:absolute;transform:translateX(-50%);font:500 10px/12px var(--font-mono);letter-spacing:.08em;color:var(--ink-2);white-space:nowrap;text-shadow:0 1px 3px rgba(0,0,0,.8);pointer-events:none}
#desk.v2 .dk2hm{position:absolute;width:12px;height:12px;transform:translate(-50%,-50%) rotate(45deg);background:var(--l);border:2px solid var(--map-ground);z-index:2}
#desk.v2 .dk2ht{position:absolute;transform:translate(12px,-50%);padding:4px 10px;border-radius:10px;background:var(--glass);border:1px solid var(--glass-line);box-shadow:var(--shadow-tag);text-align:left;white-space:nowrap;z-index:1}
#desk.v2 .dk2ht.lf{transform:translate(calc(-100% - 12px),-50%)}
#desk.v2 .dk2ht b{display:block;font:600 13px/16px var(--font-sans);color:var(--ink)}
#desk.v2 .dk2ht span{font:500 10px/12px var(--font-mono);letter-spacing:.06em;color:var(--ink-3);text-transform:uppercase}
#desk.v2 .dk2mt{position:absolute;left:12px;top:12px;padding:5px 10px;border-radius:999px;background:var(--glass);border:1px solid var(--glass-line);font:500 11px/14px var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--ink-2);z-index:4}
#desk.v2 .dk2ml{position:absolute;right:12px;top:10px;height:32px;padding:0 12px;border-radius:999px;background:var(--glass);border:1px solid var(--glass-line);color:var(--ink);font-size:13px;font-weight:600;z-index:4}
#desk.v2 .dk2ml:hover{background:var(--raised-hover)}
#desk.v2 .dk2ms2{position:absolute;left:12px;right:12px;bottom:12px;display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;padding:8px 12px;border-radius:12px;background:var(--glass);border:1px solid var(--glass-line);font-size:13px;color:var(--ink-2);z-index:4}
#desk.v2 .dk2ms2 .u{font:500 11px/14px var(--font-mono);letter-spacing:.06em;color:var(--ink-3)}
#desk.v2 .dk2ms2 .sp{flex:1}
#desk.v2 .dk2ms2 .up,#desk.v2 .dk2n em.up{color:var(--up-ink)}
#desk.v2 .dk2ms2 .dn,#desk.v2 .dk2n em.dn{color:var(--down-ink)}
#desk.v2 .dkeng2{font:500 11px/14px var(--font-mono);letter-spacing:.06em;padding:2px 6px;border-radius:6px;background:var(--raised-hover);color:var(--ink-2)}
#desk.v2 .dk2at{position:absolute;right:12px;bottom:58px;font-size:10px;color:var(--ink-3);z-index:4}
#desk.v2 .dk2nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#desk.v2 .dk2n.dk2fg{grid-column:1/-1;flex-direction:row;align-items:center;gap:18px}#desk.v2 .dk2fg>div{flex:0 0 auto;display:flex;flex-direction:column;gap:6px}
#desk.v2 .dk2fg>p{margin:0;min-width:0;padding-left:18px;border-left:1px solid var(--glass-line);font:400 13px/19px var(--font-sans);color:var(--ink-2)}#desk.v2 .dk2fg small{display:block;margin-top:4px;font:400 11.5px/16px var(--font-sans);color:var(--ink-3)}
#desk.v2 .dk2n{min-width:0;padding:12px 14px;border-radius:12px;background:var(--glass);border:1px solid var(--glass-line);display:flex;flex-direction:column;gap:6px}
#desk.v2 .dk2n .k{font:500 11px/14px var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#desk.v2 .dk2n b{font:600 24px/28px var(--font-sans);color:var(--ink);white-space:nowrap}
#desk.v2 .dk2n b em{font-style:normal;font-size:13px;font-weight:600;color:var(--ink-2)}
#desk.v2 .dk2n .u{font:500 11px/14px var(--font-mono);letter-spacing:.04em;color:var(--ink-3);display:flex;flex-wrap:wrap;align-items:center;gap:4px}
#desk.v2 .dk2n .kk{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
#desk.v2 .dk2agd{padding:14px 16px}
/* the Lens design system's buttons and chips, everywhere in the v2 Desk (the kit's cyan buttons and mono capitals gave way) */
#desk.v2 .dkbtn{height:34px;margin-top:0;padding:0 14px;border:1px solid var(--glass-line)!important;border-radius:999px;background:var(--raised)!important;box-shadow:none;color:var(--ink);font:600 13px/1 var(--font-sans);letter-spacing:0;text-transform:none}
#desk.v2 .dkbtn:hover{background:var(--raised-hover)!important}
#desk.v2 .dkbtn:not(.gh){border-color:var(--l)!important;background:var(--ls)!important}
#desk.v2 .dkbtn.sm{height:32px;padding:0 12px}
#desk.v2 .dkacts{display:flex;flex-wrap:wrap;gap:8px}
#desk.v2 .dkt{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 10px;border-radius:999px;border:0;font:600 12px/1 var(--font-sans);letter-spacing:0;text-transform:none;box-shadow:none}
#desk.v2 .dkt.buy{background:var(--timing-buy-fill);color:var(--timing-buy)}
#desk.v2 .dkt.hold{background:var(--timing-hold-fill);color:var(--timing-hold)}
#desk.v2 .dkt.wait{background:var(--timing-wait-fill);color:var(--timing-wait)}
#desk.v2 .dkt.pd,#desk.v2 .dkt.no{background:none;border:1px dashed var(--glass-line);color:var(--ink-3)}
#desk.v2 .dkt small{font-size:11px;text-transform:none;letter-spacing:0;opacity:.8}
#desk.v2 .dkrk{font:600 12px/1 var(--font-sans);letter-spacing:0;text-transform:none}
#desk.v2 .dkrk.sev{color:var(--down-ink)}#desk.v2 .dkrk.high{color:var(--lens-value-ink)}#desk.v2 .dkrk.med{color:var(--demo-ink)}#desk.v2 .dkrk.low{color:var(--ink-2)}
#desk.v2 .dkbrief{border-color:var(--glass-line);background:var(--glass)}
#desk.v2 .dk2h{display:flex;align-items:center;justify-content:space-between;margin:0 0 4px;font:500 11px/14px var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3)}
#desk.v2 .dk2ar{display:grid;grid-template-columns:48px minmax(0,1fr) 24px;gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--glass-line)}
#desk.v2 .dk2ar .tm{font:600 13px var(--font-mono);color:var(--li)}
#desk.v2 .dk2ar .tx{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#desk.v2 .dk2below{margin-top:28px}
#desk.v2 .dk2rt{display:flex;align-items:center;gap:10px}
#desk.v2 .dk2rs{font:500 12px var(--font-sans);letter-spacing:0;text-transform:none;color:var(--ink-3)}
#desk.v2 .dk2rs:hover{color:var(--ink)}
#desk.v2 .dk2dn{margin-top:12px;padding-top:10px;border-top:1px solid var(--glass-line)}
#desk.v2 .dk2dn1{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;color:var(--ink-2);font-size:13px}
#desk.v2 .dk2dn1 em{font-style:normal;color:var(--demo-ink)}
#desk.v2 .dk2h2{margin:0 0 14px;font:500 11px/14px var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3)}
@media (max-width:1279px){
  /* iPad landscape: the menu becomes a rail of icons, the engine plate moves into the header row */
  #desk.v2 #dkNav{flex-basis:64px;padding:12px 8px;-webkit-backdrop-filter:none;backdrop-filter:none}
  #desk.v2 #dkNav .dk2nl,#desk.v2 #dkNav .l,#desk.v2 #dkNav .dkdemo,#desk.v2 #dkNav .dk2pin b,#desk.v2 .dk2mood,#desk.v2 .dk2clk,#desk.v2 .dk2ag{display:none}
  #desk.v2 #dkNav button{justify-content:center;padding:0;position:relative}
  #desk.v2 #dkNav button .ct{position:absolute;top:2px;right:2px;min-width:16px;height:16px;padding:0 4px;font-size:10px;line-height:16px}
  #desk.v2 #dkNav #dkEng{position:fixed;left:auto;width:auto;top:14px;right:86px;margin:0;height:32px;padding:0 10px;flex-direction:row;align-items:center;border-radius:999px;z-index:8}
  #desk.v2 #dkNav #dkEng span{display:none}#desk.v2 #dkNav #dkEng .v{display:block}
  #desk.v2.side #dkNav #dkEng{display:none}
}
@media (max-width:899px){
  #desk.v2 .dk2nums{grid-template-columns:repeat(2,minmax(0,1fr))}#desk.v2 .dk2n:last-child{grid-column:1/-1}
  #desk.v2 .dk2n.dk2fg{flex-direction:column;align-items:flex-start;gap:10px}#desk.v2 .dk2fg>p{padding:0;border:0}
  #desk.v2 #dkTop{height:56px;padding:0 10px;gap:8px;flex-wrap:nowrap}
  #desk.v2 .dk2q,#desk.v2 .dk2clk,#desk.v2 .dk2mood{display:none}
  #desk.v2 #dkBody{flex-direction:column}
  #desk.v2 #dkMain{padding:12px 12px 96px}
  #desk.v2 #dkSide{top:0}
  #desk.v2 #dkNav{position:fixed;left:0;right:0;bottom:0;z-index:7;flex:none;flex-direction:row;height:70px;padding:6px 6px 14px;border-right:0;border-top:1px solid var(--glass-line);background:var(--glass-strong);overflow-x:auto;gap:0;scrollbar-width:none}
  #desk.v2 #dkNav .dk2nl,#desk.v2 #dkNav .dk2pin,#desk.v2 #dkNav .dkdemo,#desk.v2 #dkNav small,#desk.v2 #dkNav .ct,#desk.v2 .dk2ag{display:none}
  /* the engine plate moves up into the header row (the tab bar has no room for it); no backdrop filter on the bar so it can */
  #desk.v2 #dkNav{-webkit-backdrop-filter:none;backdrop-filter:none}
  #desk.v2 #dkNav #dkEng{position:fixed;left:auto;width:auto;top:12px;right:86px;margin:0;height:32px;padding:0 10px;flex-direction:row;align-items:center;border-radius:999px;z-index:8}
  #desk.v2 #dkNav #dkEng span{display:none}#desk.v2 #dkNav #dkEng .v{display:block}
  #desk.v2 .dkBrand{font-size:11px;letter-spacing:.2em}
  #desk.v2.side #dkNav{display:none}   /* the card covers the phone: no tab bar or plate over it */
  #desk.v2 #dkNav button{flex:1 0 52px;width:auto;flex-direction:column;justify-content:center;gap:3px;height:50px;padding:0 4px;font:500 10px/12px var(--font-mono);letter-spacing:.04em;text-transform:uppercase;border-radius:12px}
  #desk.v2 #dkNav button .l{display:none}
  #desk.v2 #dkNav button .s{display:block}
  #desk.v2 #dkNav button[aria-pressed="true"]{box-shadow:none;background:none;color:var(--li)}
  #desk.v2 .dk2top{display:block;height:auto;min-height:0}
  #desk.v2 .dk2r{margin-top:12px}
  #desk.v2 .dk2ai{display:block;margin-top:10px}
  #desk.v2 .dk2list{overflow:visible;margin:10px 0 0;padding:0}
  #desk.v2 .dk2map{height:260px;flex:none}
  #desk.v2 .dk2ms2{display:none}
  #desk.v2 .dk2at{bottom:8px}
  #desk.v2 .dk2ans{font-size:24px;line-height:30px}
  #desk.v2 .dk2row{align-items:start}
  #desk.v2 .dk2row .t{white-space:normal}
  #desk.v2 .dk2row .t b{display:block;margin:2px 0}
  #desk.v2 .dk2row .sb{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #desk.v2 .dk2d{margin-left:0}
  #desk.v2 .dk2bar{flex-wrap:wrap}
  #desk.v2 .dk2bar .k{flex-basis:100%}
  #desk.v2 .dk2day{flex:1}
  #desk.v2 .dk2day button{flex:1;padding:0 6px;text-align:center}
}
@media (max-width:599px){
  #desk.v2 .dk2ag b{display:none}
  #desk.v2 .dk2card{padding:16px}
}
@media (min-width:900px){#desk.v2 .dk2row .sb{color:var(--ink-2)}}
`;
