// ---------- Atlas Engine in the lens (Raed, 5 Dec 2026: "the scoring models are very basic and not as we built them in Atlas Engine") ----------
// Follows the engine reference (engine.md). Every score is a weighted sum of its signals, each normalised 0–1: per project, ranked
// among the island's 22 projects (the peers, from real sales); district figures on a stated range. Only signals with real data count
// (Raed, 5 Dec: the engine rule, no DEMO fill). Confidence = coverage × .6 + freshness × .4, and the display rule: 80 and over shown,
// 60–80 with "~", 40–60 "low confidence", under 40 "insufficient data". Freshness: the engine's 7 days for live feeds; a monthly or
// quarterly release counts as fresh until its next one is due (with a strict 7-day rule nothing published would count).
// Atlas = Asset 35 · Life 30 · Pulse 20 · Alpha 15 over the scores that clear 40%; its confidence is the weighted confidence of all
// four. The meta-layers (Fear & Greed, macro, geopolitical, seasonal) have no data yet, so they multiply by 1.
// Gravity (Atlas 3.1: the engine reads the present, Gravity predicts): where committed money is going before the price moves.
const ENGW={asset:.35,life:.30,pulse:.20,alpha:.15};
const ENGN={asset:'Asset',life:'Life',pulse:'Pulse',alpha:'Alpha',gravity:'Gravity'};
const ENGFR={live:7,month:45,quarter:123,static:1e9};   // days a signal stays fresh, by how often its source is released
const ENGAS={cifs:Date.UTC(2026,9,31),wg:Date.UTC(2026,9,31),ktblue:0,osm:0,afile:0};   // as of (0: does not age)
// the signal library: [key, weight, name, what would fill it, source key when we have it, how often it is released]
const ENGS={
  asset:[['vol',.12,'Sales a month','DLD transactions','cifs','month'],['ptr',.10,'Price trend','DLD transactions','wg','quarter'],
    ['val',.08,'Sales value','DLD transactions','cifs','month'],['nat',.06,'Buyer nationalities shift','DLD buyers by nationality',null,'live'],
    ['dewa',.09,'New DEWA connections','DEWA',null,'live'],['esc',.08,'Developer escrow activity','RERA escrow accounts',null,'live'],
    ['hov',.07,'Handover pipeline','RERA project register',null,'month'],['dfm',.06,'Property stocks, DFM','DFM',null,'live'],
    ['mtg',.07,'Mortgage approvals','Central Bank',null,'month'],['gv',.05,'Golden visas issued','ICP',null,'month'],
    ['lst',.08,'Listing prices trend','Bayut listings',null,'live'],['dem',.07,'Demand ratio','Property Finder',null,'live'],
    ['ylt',.07,'Rental yield trend','Ejari rents',null,'quarter']],
  pulse:[['gtr',.14,'Searches, Google Trends','Google Trends',null,'live'],['pfs',.12,'Search volume','Property Finder',null,'live'],
    ['inq',.11,'Listing enquiries','Bayut',null,'live'],['dom',.13,'Days on market trend','DLD and listings',null,'live'],
    ['frq',.12,'Sales frequency','DLD transactions','cifs','month'],['soc',.10,'Social sentiment','social media',null,'live'],
    ['news',.09,'News sentiment','news feeds',null,'live'],['frm',.08,'Forum activity','forums',null,'live'],
    ['ven',.07,'New venues, 90 days','Google Places',null,'month'],['ftf',.04,'Footfall trend','satellite and phones',null,'live']],
  alpha:[['gap',.20,'Price against the island','DLD transactions','cifs','month'],['yga',.18,'Yield against the area','Ejari rents',null,'quarter'],
    ['domr',.15,'Days on market against the area','listings',null,'live'],['met',.14,'Metro ahead','RTA Blue Line','ktblue','static'],
    ['dis',.12,'Developer distress','RERA and developers',null,'month'],['lau',.11,'Discount from launch','launch price lists',null,'month'],
    ['nin',.10,'New nationality inflow','DLD buyers by nationality',null,'month']],
  gravity:[['spd',.25,'Sales speed','DLD transactions','cifs','month'],['cap',.20,'Money committed','DLD transactions','cifs','month'],
    ['inf',.20,'Infrastructure arriving','RTA Blue Line','ktblue','static'],['hnd',.10,'Residents arriving','the project register','cifs','month'],
    ['lch',.15,'Price since launch','launch price lists',null,'month'],['buy',.10,'Buyer inflow','DLD buyers by nationality',null,'month']]};
// Life: the buyer's profile (Afile, from the five questions) against the building's (Cfile); the engine's dimensions and weights
const ENGL=[['community',.22,'Community fit','residents and owners (Cfile)'],['lifestyle',.18,'Lifestyle match','"What matters most?"'],['work',.15,'Work pattern fit','the buyer\'s work pattern'],
  ['stage',.14,'Life stage fit','"Who will live there?"'],['language',.12,'Language community','residents by language (Cfile)'],['mobility',.10,'Mobility fit','"Getting around"'],['horizon',.09,'Time horizon fit','"How long will you keep it?"']];
const engShow=c=>c>=80?'ok':c>=60?'approx':c>=40?'low':'none';
const engLab=c=>({ok:'',approx:'approximate',low:'low confidence',none:'insufficient data'})[engShow(c)];
const engFresh=(src,cad)=>!ENGAS[src]||(Date.now()-ENGAS[src])/864e5<=ENGFR[cad];
// a score from its signals: {v 0–10 or null, v0 the number before the display rule, conf 0–100, n of N, sig:[{k,w,n,need,src,v,raw,fresh}]}
function engScore(lib,vals){
  const sig=lib.map(([k,w,n,need,src,cad])=>{const o=vals[k];return {k,w,n,need,src:o?src:null,cad,v:o?o.v:null,raw:o?o.raw:'',fresh:o?engFresh(src,cad):false}});
  const av=sig.filter(s=>s.v!=null),cov=av.length/sig.length,fr=av.length?av.filter(s=>s.fresh).length/av.length:0,conf=Math.round((cov*.6+fr*.4)*100);
  const tw=av.reduce((a,s)=>a+s.w,0),v=tw?av.reduce((a,s)=>a+s.w*s.v,0)/tw*10:null;
  return {v:conf>=40&&v!=null?v:null,v0:v,conf,n:av.length,N:sig.length,sig};
}
// Dubai Festival City station, the island's nearest new Blue Line station (OpenStreetMap, world metres); a walk is the straight line
// × 1.72, as measured for 4503 (1,050 m along the streets for 612 m as the crow flies)
const ENGFC=[556,-57],ENGDT=1050/612;
const ENGHD={'Creek Waters 2':HANDOVER,'Creek Waters':HANDOVER1,'The Cove II':2026.45};   // handover, as a year
// the peers: the island's projects with their raw signals and their rank among the 22 (0 lowest, 1 highest; ties share)
const ENGP={p:null};
function engPeers(){
  if(ENGP.p)return ENGP.p;
  const isl={};for(const x of CI.p)for(const r of x[6]){const o=isl[r[0]]||(isl[r[0]]={n:0,s:0});o.n+=r[1];o.s+=r[1]*r[3]}
  const P=CI.p.map(x=>{const tw=TWT.find(t=>t.name===x[0]),e=tw?tw.e:(x[2]-LON0)*MLON,n=tw?tw.n:(x[1]-LAT0)*MLAT,[X,Y]=xrS(e,n);
    const c=x[6].reduce((a,r)=>a+r[1],0),gap=x[6].reduce((a,r)=>a+r[1]*(r[3]/(isl[r[0]].s/isl[r[0]].n)),0)/c-1;
    const home=x[0]==='Creek Waters 2',wm=home?V2MT0[0][3]:Math.hypot(e-ENGFC[0],n-ENGFC[1])*ENGDT;
    return {n:x[0],e,nn:n,p:[X,Y],fl:x[3],mo:x[4]/10,val:x[6].reduce((a,r)=>a+r[1]*r[2],0),gap,wm,min:Math.max(1,Math.round(wm/80)),stat:x[8],psf:x[5],home}});
  const rank=(f,up)=>{const a=P.map(f);return v=>{let lo=0,hi=0;for(const z of a){if(z<v)lo++;if(z<=v)hi++}const r=(lo+hi-1)/2/(a.length-1);return up?r:1-r}};
  const rMo=rank(p=>p.mo,1),rVal=rank(p=>p.val,1),rGap=rank(p=>p.gap,0),ord=(f,p)=>P.filter(q=>f(q)>f(p)).length+1;
  for(const p of P){p.rMo=rMo(p.mo);p.rVal=rVal(p.val);p.rGap=rGap(p.gap);p.oMo=ord(q=>q.mo,p);p.oVal=ord(q=>q.val,p);p.oGap=ord(q=>-q.gap,p)}
  ENGP.p=P;return P;
}
const engFw=m=>clamp((30-m)/22,0,1);   // on foot: 8 minutes or less = 1, 30 or more = 0 (the lens's walk curve)
const engYr=y=>{const m=Math.round((y-Math.floor(y))*12);return `${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Math.min(11,m)]} ${Math.floor(y)}`};
// residents arriving: rises over the three years to handover, then fades as the building settles
function engHnd(p){
  const H=ENGHD[p.n],t=S.t;
  if(H!=null){if(t<H)return {v:clamp(1-(H-t)/3,.3,1),raw:`Hands over ${engYr(H)} · in ${(H-t).toFixed(1)} years`};
    const v=Math.max(.2,1-(t-H)*.4);return {v,raw:`Handed over ${engYr(H)} · residents ${v>.5?'moving in':'settled'}`}}
  if(/Ready/.test(p.stat))return {v:.5,raw:'Ready · residents moving in'};
  return {v:.2,raw:'Completed · residents settled'};
}
// Asset, Pulse, Alpha and Gravity of one project at the rail date
function engProject(name){
  const P=engPeers(),p=P.find(q=>q.n===name);if(!p)return null;const N=P.length,blue=S.t>=BLUE,trend=MKT.m_dch[1],yrs=BLUE-S.t;
  const sig={
    vol:{v:p.rMo,raw:`${p.mo.toFixed(1)} sales a month, ${CI.from}–${CI.to} · ${p.oMo} of ${N} on the island`},
    val:{v:p.rVal,raw:`AED ${Math.round(p.val/1e6)}M sold, ${CI.from}–${CI.to} · ${p.oVal} of ${N}`},
    ptr:{v:clamp((trend+10)/20,0,1),raw:`${trend>0?'+':'−'}${Math.abs(trend)}% Creek Harbour, Jul–Oct against Mar–Jun 2026 · −10% = 0, +10% = 10`},
    frq:{v:p.rMo,raw:`${p.mo.toFixed(1)} sales a month · ${p.oMo} of ${N} on the island`},
    gap:{v:p.rGap,raw:`${p.gap>=0?'+':'−'}${Math.abs(p.gap*100).toFixed(1)}% against the island, bedroom by bedroom · ${p.oGap} of ${N} for value`},
    met:{v:blue?0:engFw(p.min),raw:blue?'The Blue Line is open: in the price now':`Festival City station ${p.min} min on foot${p.home?' along the streets':''} · opens 9 Sep 2029`},
    inf:{v:engFw(p.min)*(blue?.5:clamp(1-yrs/4,.25,1)),raw:blue?`Blue Line open · ${p.min} min on foot`:`Blue Line ${p.min} min on foot · opens in ${yrs.toFixed(1)} years`},
    hnd:engHnd(p)};
  sig.spd={v:p.rMo,raw:`${p.mo.toFixed(1)} sales a month · ${p.oMo} of ${N}`};sig.cap={v:p.rVal,raw:sig.val.raw};
  const o={p};for(const k of ['asset','pulse','alpha','gravity'])o[k]=engScore(ENGS[k],sig);
  return o;
}
// Life of 4503 for this buyer: the Afile (the five questions) against 4503's places and its timeline (the Cfile we have)
function engLife(){
  const A=V2.af||{},L=v2Place(),pv=i=>L[i].v/10,v={},me=v2Units().find(u=>u.no==='03');
  const care={school:1,health:2,park:3,shop:4,mosque:5}[A.care];
  if(A.care)v.lifestyle={v:A.care==='view'?me.view/10:pv(care),raw:A.care==='view'?`The view · ${me.view.toFixed(1)} / 10`:`${L[care].d}`};
  const st={single:[4,0],couple:[4,3],kids:[1,3],teens:[1,0],retired:[2,5]}[A.who];
  if(st)v.stage={v:(pv(st[0])+pv(st[1]))/2,raw:st.map(i=>`${L[i].n} ${L[i].v.toFixed(1)}`).join(' · ')};
  const mob={metro:[0],foot:[3,4,5],car:[1,2],mix:[0,1,2]}[A.go];
  if(mob)v.mobility={v:mob.reduce((a,i)=>a+pv(i),0)/mob.length,raw:mob.map(i=>`${L[i].n} ${L[i].v.toFixed(1)}`).join(' · ')};
  if(A.hz){const f={s:A.use==='flipper'?.8:.4,m:.9,l:.8}[A.hz];
    v.horizon={v:f,raw:`${v2QLab('hz',A.hz)}: 4503 hands over Dec 2027, the Blue Line opens Sep 2029`}}
  const sig=ENGL.map(([k,w,n,need])=>{const o=v[k];return {k,w,n,need,src:o?(k==='horizon'?'afile':'osm'):null,cad:'static',v:o?o.v:null,raw:o?o.raw:'',fresh:!!o}});
  const av=sig.filter(s=>s.v!=null),conf=av.length?Math.round((av.length/sig.length*.6+.4)*100):0,tw=av.reduce((a,s)=>a+s.w,0),val=tw?av.reduce((a,s)=>a+s.w*s.v,0)/tw*10:null;
  return {v:conf>=40&&val!=null?val:null,v0:val,conf,n:av.length,N:sig.length,sig};
}
// home 4503: the Atlas score and its four scores (its project is Creek Waters 2), and Gravity
function engAtlas(){
  const pr=engProject('Creek Waters 2'),sc={asset:pr.asset,life:engLife(),pulse:pr.pulse,alpha:pr.alpha},ks=Object.keys(ENGW);
  const ok=ks.filter(k=>sc[k].v!=null),tw=ok.reduce((a,k)=>a+ENGW[k],0);
  const conf=Math.round(ks.reduce((a,k)=>a+ENGW[k]*sc[k].conf,0)),v0=tw?ok.reduce((a,k)=>a+ENGW[k]*sc[k].v,0)/tw:null;
  return {sc,atlas:{v:conf>=40?v0:null,v0,conf,n:ks.reduce((a,k)=>a+sc[k].n,0),N:ks.reduce((a,k)=>a+sc[k].N,0),miss:ks.filter(k=>sc[k].v==null)},gravity:pr.gravity,p:pr.p};
}
// every island project's Gravity at the rail date, strongest first (the map's wells, the Growth lens's card)
function engGravity(){
  const k=S.t.toFixed(3);if(engGravity.k===k)return engGravity.r;
  const r=CI.p.map(x=>{const o=engProject(x[0]);return {n:x[0],g:o.gravity,p:o.p}}).sort((a,b)=>(b.g.v0||0)-(a.g.v0||0));
  r.forEach((x,i)=>{x.rk=i+1});engGravity.k=k;engGravity.r=r;return r;
}
const engFmt=s=>s.v==null?'—':`${engShow(s.conf)==='approx'?'~':''}${s.v.toFixed(1)}`;
// the same in a big number: the ~ in a small mono mark (in the numbers' font it reads like a minus)
const engFmtH=s=>s.v==null?'—':`${engShow(s.conf)==='approx'?'<span class="apx" title="approximate: confidence 60–80%">~</span>':''}${s.v.toFixed(1)}`;
