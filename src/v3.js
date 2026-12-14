// ---------- the layout, version 2 (Raed, 11 Dec 2026: "the ui/ux need much enhancment … rearrange everything, and design a better layout";
// then "yes" to rebuilding the Lens from the design system: https://claude.ai/artifact/PsuNJ4eyc57ojVZNuUarTn).
// Desktop and iPad landscape; the phone keeps its sheet; ?v2 keeps the old layout. The answer first (a sentence with its number,
// then the story's three points), the inspector (the 4503 column) only once something is picked, the numbers and the years in one dock.
const V3={on:false,j:-1};
const V3G={city:'City',district:'District',project:'Project',tower:'Tower',floor:'Floor',home:'Home 4503',room:'Room'};
const v3Desk=()=>!isPhone()&&innerWidth>=1000&&innerWidth>=innerHeight;
function v3Init(){
  if(V3.on||LQ.has('v2')||!v2On())return;V3.on=true;window.__v3on=true;const B=document.body;
  // the answer card: on the phone it leads the sheet, under the place
  const a=document.createElement('section');a.id='v3ans';a.setAttribute('aria-label','The answer');a.setAttribute('aria-live','polite');
  const _r=v2Render;v2Render=function(){const r=_r.apply(this,arguments);try{v3Fill()}catch(e){(window.__lensErr=window.__lensErr||[]).push('v3 '+String(e).slice(0,160))}return r};
  if(!v3Desk()){$('#v2t').after(a);v3Fill();return}
  V3.desk=true;B.classList.add('v3');$('#v2L').before(a);
  // the header row: brand · place · search · … · mood · film or live · who it is for, layers, all data · the hour
  const cr=$('#crumbs'),pl=$('#v2pl'),sr=$('#v2srch'),md=$('#v2moodp'),wd=$('#world'),tl=$('#v2tools'),lv=$('#live');
  if(cr&&pl)cr.after(pl);if(sr)(pl||cr).after(sr);
  const sp=document.createElement('span');sp.className='v3sp';(sr||pl||cr).after(sp);
  if(lv){if(md)lv.before(md);if(wd)lv.before(wd);if(tl)lv.before(tl)}
  // the dock behind the four numbers and the years
  const d=document.createElement('div');d.id='v3dock';d.setAttribute('aria-hidden','true');$('#v2kp').before(d);
  // the area column: under the answer when there is room, else on a key at the answer's foot
  const mo=document.createElement('button');mo.id='v3more';mo.type='button';mo.setAttribute('aria-controls','v2L');mo.setAttribute('aria-expanded','false');
  mo.innerHTML='On the map and more <i aria-hidden="true">›</i>';mo.addEventListener('click',()=>{const o=!B.classList.contains('v3Lo');B.classList.toggle('v3Lo',o);mo.setAttribute('aria-expanded',o?'true':'false');v3Lay()});
  a.after(mo);
  // the inspector closes back to the map: a close key on it; picking a tower or 4503 opens it
  const x=document.createElement('button');x.id='v3x';x.type='button';x.title='Close';x.setAttribute('aria-label','Close the inspector');x.textContent='✕';
  x.addEventListener('click',()=>v3Insp(false));$('#v2R').before(x);
  v2Col('L',false);v2Col('R',true);   // the answer leads: a fold kept from the old layout (Focus) does not hide it at start
  const _is=islSelect;islSelect=function(id){const r=_is.apply(this,arguments);if(V3.desk&&id)v3Insp(true);return r};
  const _ts=mapTwSel;mapTwSel=function(id){const r=_ts.apply(this,arguments);if(V3.desk&&id)v3Insp(true);return r};
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!B.classList.contains('v2fR'))v3Insp(false)});
  if(window.ResizeObserver)new ResizeObserver(()=>v3Lay()).observe(a);
  addEventListener('resize',()=>{v3Lay();try{v3Chart()}catch(e){}});
  const _vc=v2Col;v2Col=function(){const r=_vc.apply(this,arguments);try{v3Lay()}catch(e){}return r};
  const _ft=flToggle;flToggle=function(){const r=_ft.apply(this,arguments);try{v3Chips()}catch(e){}return r};
  v3Fill();
}
function v3Insp(on){if(!V3.on)return;v2Col('R',!on)}
// the answer: one sentence a buyer would say out loud, with its number; a line of what it stands on
function v3Answer(k,j){
  const g=v2G(j),em=t=>`<em>${t}</em>`,pc=v=>`${Math.abs(v).toFixed(1)}%`,ch=MKT.m_dch[1];
  const deep=['project','tower','floor','home','room'].includes(g);
  if(k==='value'){
    if(g==='city')return {a:`Dubai prices are ${em('4.5% lower')} than a year ago.`,s:'ValuStrat index, year on year. 270,328 sales in 2025, AED 917B in all.'};
    if(deep){const d=Math.round((H45PSF/MKT.m_dch[0]-1)*100);return {a:`4503 is ${em(`${Math.abs(d)}% ${d<0?'under':'over'}`)} Creek Harbour.`,s:`AED ${fmI(H45PSF)}/ft² from sales, against AED ${fmI(MKT.m_dch[0])} for the area.`}}
    return {a:`Creek Harbour costs ${em(`${pc(ch)} ${ch<0?'less':'more'}`)} than in spring.`,s:`Median AED ${fmI(MKT.m_dch[0])}/ft², Jul to Oct 2026, DLD. Downtown moved ${MKT.m_dt[1]<0?'▼':'▲'} ${pc(MKT.m_dt[1])}.`}}
  if(k==='access'){const f=v2MetroRows().find(r=>r[0]==='Dubai Festival City')||V2MT0[0],w=f[3]?`a ${Math.max(1,Math.round(f[3]/80))} min walk`:`${fmD(f[4])} away`;
    return {a:S.t>=BLUE?`The Blue Line is ${em('open')}.`:`The Blue Line opens in ${em(`${cu(daysTo(2029,9,9))} days`)}.`,s:`Dubai Festival City station is ${w}. Downtown is 15–20 min by car, DXB 10–18 min.`}}
  if(k==='living'){const c=FLREADY?flCount():null,cl=v2Near(1,1)[0],pk=c?c[2]:V2AR0.n[2],sc=c?c[0]:V2AR0.sch3;
    return {a:`${em(`${pk} parks`)} within 1.5 km, ${sc} schools within 3 km.`,s:cl?`The nearest clinic is ${xmDrive(cl.d)} min by car${cl.n?` (${esc(cl.n)})`:''}. From OpenStreetMap.`:'From OpenStreetMap.'}}
  if(k==='light'){const me=v2Units().find(u=>u.no==='03'),D=day();
    return {a:`4503 gets ${em(`${me.h21.toFixed(1)} h`)} of sun on 21 March.`,s:`Sunset today at ${fmT(D.set)}, ${fmB(D.setAz)}, in view from the west corner.`}}
  if(k==='growth'){const p=ENG2.st!==0&&eng2On()&&ENG2.by[ENG2HOME]?ENG2.by[ENG2HOME].p:null;
    if(p&&p.forward_vs_area_pct!=null){const vs=p.forward_vs_area_pct,c=Math.round(p.forward_conf_pct||0);
      return {a:`4503's tower is ${em(`${Math.abs(vs).toFixed(1)} pts ${vs>=0?'ahead of':'behind'}`)} its area.`,s:`Forward ${p.forward_score!=null?(+p.forward_score).toFixed(1):'—'} of 10, ${c}% confidence${c<40?' (low)':''}. Atlas Engine.`}}
    return {a:`Creek Harbour moved ${em(`${ch<0?'▼':'▲'} ${pc(ch)}`)} since spring.`,s:ENG2.st===1?'The engine\'s Forward score is loading.':'Resale, Jul to Oct 2026, DLD.'}}
  return {a:`4503 is worth ${em(`AED ${(H45V/1e6).toFixed(2)}M`)}.`,s:`AED ${fmI(H45PSF)}/ft² × 1,552 ft², from 5 sales. Keys in Dec 2027.`};
}
function v3Fill(){
  if(!V3.on)return;const a=$('#v3ans');if(!a)return;const j=V2.j>=0?V2.j:cur,k=V2.lens;
  const nm=(V2LENS.find(l=>l[0]===k)||[k,k])[1],g=v2G(j),P=v2CoList(j)||[];let A;
  try{A=v3Answer(k,j)}catch(e){A={a:esc(V2LQ[k][1]),s:''}}
  const html=`<div class="v3eb"><i aria-hidden="true"></i>${esc(nm)} · ${V3G[g]||esc(g)} · ${esc(V2LQ[k][1])}</div><h1 class="v3a">${A.a}</h1>${A.s?`<p class="v3s">${A.s}</p>`:''}`+
    (P.length?`<div class="v3rl"></div><div class="v3sh"><span>The story · ${P.length} point${P.length>1?'s':''}</span></div><ol class="v3st">${P.slice(0,3).map((p,i)=>
      `<li><button type="button" class="ck"${i===0?' aria-current="true"':''} ${p.fc!=null?`data-flcard="${p.fc}"`:p.m?v2a(p.m):''}><span class="v3n" aria-hidden="true">${i+1}</span><span><b>${p.t||''}</b><small>${p.s||''}</small></span><i aria-hidden="true">›</i></button></li>`).join('')}</ol>`:'');
  a.style.setProperty('--lc',V2LQ[k][0]);document.body.style.setProperty('--v3lc',V2LQ[k][0]);
  if(a._h!==html){a._h=html;a.innerHTML=html}
  try{v3Chart();v3Chips()}catch(e){(window.__lensErr=window.__lensErr||[]).push('v3c '+String(e).slice(0,160))}
  v3Lay();
}
// the area column sits under the answer and ends above the dock; with too little room it waits on a key (v3more) and opens beside the answer
function v3Lay(){
  if(!V3.desk)return;const B=document.body,a=$('#v3ans'),cL=$('#v2L'),dk=$('#v3dock'),mo=$('#v3more');if(!a||!cL)return;
  const b=dk?dk.offsetTop-12:innerHeight-196;
  // the card never runs into the key and the dock: on a short screen it scrolls inside
  {const nat=a.scrollHeight+2,mh=b-44-10-a.offsetTop,sc=a.offsetTop+nat+10+44>b,v=sc?mh+'px':'';if(a.style.maxHeight!==v)a.style.maxHeight=v;a.classList.toggle('v3sc',sc)}   // only when it changes: the card's size observer calls back here
  const t=a.offsetTop+a.offsetHeight+10,room=b-t>=150;
  B.classList.toggle('v3nol',!room);if(room&&B.classList.contains('v3Lo')){B.classList.remove('v3Lo');if(mo)mo.setAttribute('aria-expanded','false')}
  if(room){cL.style.top=t+'px';cL.style.height=(b-t)+'px'}else{cL.style.top=a.offsetTop+'px';cL.style.height=(b-a.offsetTop)+'px'}
  if(mo)mo.style.top=t+'px';
  // the radar steps aside when the map tools reach down to it (short screens, the live map's longer tool bar)
  const nv=$('#v2nav'),rd=$('#radar');if(nv&&rd){rd.classList.remove('v3hid');const p=nv.getBoundingClientRect(),q=rd.getBoundingClientRect();if(q.height&&p.height&&p.bottom+8>q.top)rd.classList.add('v3hid')}
  const ch=$('#v3chips');if(ch){const l=B.classList.contains('v3nol')?(mo?mo.offsetLeft+mo.offsetWidth:24):cL.offsetLeft+cL.offsetWidth;ch.style.left=(l+20)+'px';ch.style.bottom=(innerHeight-(dk?dk.offsetTop:innerHeight-156)+12)+'px';
    const R=$('#v2R'),rd=$('#radar'),rr=rd&&rd.offsetWidth?innerWidth-rd.getBoundingClientRect().left+16:0,ro=Math.max(R&&!B.classList.contains('v2fR')?innerWidth-R.offsetLeft+20:96,rr);ch.style.right=ro+'px'}
  cL.style.bottom='auto';try{measure()}catch(e){}
  v3Fit();
}
// the chips keep to one row: the label goes first, then the last chips; with room for fewer than two, the row hides (the card keeps them all).
// The chart's legend spans the dock's whole time area, not only the rail.
function v3Fit(){
  const ch=$('#v3chips');if(ch){ch.classList.remove('nl','none');const bs=[...ch.querySelectorAll('button')];bs.forEach(b=>b.classList.remove('v3cx'));
    const one=()=>ch.offsetHeight<=40;if(!one())ch.classList.add('nl');let n=bs.length;while(!one()&&n>0){bs[--n].classList.add('v3cx')}
    if(bs.length&&n<2)ch.classList.add('none')}
  const tk=$('#ttrack'),tc=$('#v3tc'),dp=$('#depth');if(tk&&tc&&dp){tc.style.setProperty('--tkl',-(tk.offsetLeft-8)+'px');tc.style.setProperty('--tkr',-(dp.clientWidth-tk.offsetLeft-tk.offsetWidth-8)+'px')}
}
// the years as a chart in the dock (the design system's TimeChart): Creek Harbour's price line (Metropolitan's published quarters solid;
// the years before them dashed, DEMO), homes handing over a year within 4 km (DEMO) as columns, 4503's keys and the Blue Line marked.
// Drawn over the time rail, on its own scale (tPct), so dragging the rail still moves the city.
function v3Chart(){
  if(!V3.desk)return;const tk=$('#ttrack');if(!tk)return;let c=$('#v3tc');
  if(!c){c=document.createElement('div');c.id='v3tc';c.setAttribute('aria-hidden','true');tk.prepend(c)}
  const X=t=>(tPct(t)*10).toFixed(1),lo=1200,hi=2500,Y=v=>(42-(v-lo)/(hi-lo)*38).toFixed(1),r0=CHQR[0][0];
  const dm=CHQ.filter(p=>p[0]<=r0).map(([t,v])=>`${X(t)},${Y(v)}`).join(' '),rl=CHQ.filter(p=>p[0]>=r0).map(([t,v])=>`${X(t)},${Y(v)}`).join(' ');
  let U=null;try{U=FLREADY?flSu():null}catch(e){}const by={};if(U)for(const s of U)if(s.yr>=2026&&s.yr<=2031)by[s.yr]=(by[s.yr]||0)+(s.u||0);
  const mx=Math.max(1,...Object.values(by)),cols=Object.keys(by).map(y=>{const h=by[y]/mx*20;return `<rect x="${X(+y+.3)}" y="${(46-h).toFixed(1)}" width="${(+X(+y+.7)-+X(+y+.3)).toFixed(1)}" height="${h.toFixed(1)}"/>`}).join('');
  const L=CHQ[CHQ.length-1],key=[dm,rl,cols].join('|');if(c._k===key)return;c._k=key;
  c.innerHTML=`<div class="v3tch"><span><i class="lp"></i>${fmI(L[1])} AED/ft²</span>${cols?'<span><i class="ls"></i>Handovers</span>':''}<span><i class="l4"></i>4503 keys</span><span><i class="lb"></i>Blue Line</span>`+
    `<b title="The dashed price before Q3 2024 and the handover columns are DEMO">DEMO</b></div>`+
    `<svg viewBox="0 0 1000 46" preserveAspectRatio="none"><g class="sup">${cols}</g><polyline class="pd" points="${dm}"/><polyline class="pr" points="${rl}"/>`+
    `<line class="k4" x1="${X(2027.92)}" x2="${X(2027.92)}" y1="2" y2="46"/><line class="kb" x1="${X(2029.69)}" x2="${X(2029.69)}" y1="2" y2="46"/></svg>`;
}
// the lens's first switches as chips above the dock (the design system's OnTheMap chip row); the full list stays in the On the map card
function v3Chips(){
  if(!V3.desk)return;let c=$('#v3chips');
  if(!c){c=document.createElement('div');c.id='v3chips';c.setAttribute('role','group');c.setAttribute('aria-label','On the map');$('#v3dock').after(c)}
  let R=[];try{if(FLREADY&&flOn()){const P0=flPlan0(),P=flPlan();if(P0)R=flRows(P0,P,V2.af||{},null).filter(r=>r.id!=='rest').slice(0,5)}}catch(e){R=[]}
  const lab={walk:'Walk rings',price:'Price vs area',chg:'Since spring',yld:'Yield rings',blue:'Blue Line',sup:'Handover',view:'The view',grav:'Gravity',fwd:'Forward',cs:'Deals in profit',drive:'Drive ring'};
  const html=R.length?`<span class="v3chl">On the map</span>`+R.map(r=>`<button type="button" data-flsw="${r.id}" aria-pressed="${r.on}" title="${esc(r.lab)}">${(FLCI[r.id]||`<i class="cdt" style="--c:${FLK[+r.id.slice(1)]?FLK[+r.id.slice(1)][1]:'#34d399'}"></i>`)}${esc(lab[r.id]||(r.id==='drive'?r.lab:FLN[+r.id.slice(1)]||r.id))}</button>`).join(''):'';
  if(c._h!==html){c._h=html;c.innerHTML=html;try{v3Fit()}catch(e){}}
}
// ?why: what went wrong on this browser, on the page (for a screenshot)
if(LQ.has('why'))setTimeout(()=>{const d=document.createElement('pre');d.id='v3why';
  d.textContent=['Atlas Lens · what went wrong here',navigator.userAgent,`${innerWidth}×${innerHeight} @${devicePixelRatio} · ${document.body.className}`,...(window.__lensErr||['no errors'])].join('\n');
  d.style.cssText='position:fixed;z-index:99;left:16px;bottom:16px;max-width:min(720px,calc(100vw - 32px));max-height:50vh;overflow:auto;margin:0;padding:14px 16px;border-radius:12px;background:rgba(10,14,22,.94);color:#e8edf3;font:12px/1.5 ui-monospace,monospace;white-space:pre-wrap;border:1px solid rgba(255,255,255,.2)';
  document.body.append(d)},9000);
