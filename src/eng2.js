// ---------- Atlas Engine v2 (beta): the Lens reads the engine's map files and shows them; it scores nothing itself ----------
// Design brief for Engine v2 (Raed, 5 Dec 2026), step 1: Creek Island. One map file per area, one point per GPS building key
// (data/engine/<area>-map.geojson, copied unchanged from the Atlas project). Every score keeps its confidence: 40% and over shown,
// 20–40% "low confidence", under 20% "pending". The Lens never averages, re-scores or fills a gap.
const ENG2={st:0,area:null,keys:[],by:{},proj:[],fields:{},atlas:null,err:'',all:{}};
const ENG2URL='data/engine/creek-island-map.geojson';
// the live server (Replit) serves only the page, so the engine's files come from the repo on GitHub when the site has none
// (a missing file there comes back as the page itself: text/html)
const ENG2GH='https://raw.githubusercontent.com/RAADZOUBI/atlas-lens/main/';
function eng2Get(u,txt){
  const one=x=>fetch(x).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);if((r.headers.get('content-type')||'').includes('text/html'))throw new Error('not on this site');return txt?r.text():r.json()});
  return one(u).catch(()=>one(ENG2GH+u));
}
// the 3D map's names, floors and heights for each key (Creek Island key table v3, 5 Dec 2026): the engine's names lag v3 in places
// (Address Harbour Point's towers were swapped; "Unidentified low-rise" is The Bay). [name, project, kind, floors, height m]
const ENG2B={
  'ATL-B-thrr7mmec':['Creek Edge Tower 1','Creek Edge','tower',40,165],'ATL-B-thrr7mm33':['Creek Edge Tower 2','Creek Edge','tower',20,90],
  'ATL-B-thrr7mq6m':['Creek Crescent','Creek Crescent','tower',22,95],
  'ATL-B-thrr7mk6x':['Address Harbour Point · north low-rise','Address Harbour Point','podium',5,30],'ATL-B-thrr7mk0t':['Address Harbour Point Tower 2','Address Harbour Point','tower',69,284],
  'ATL-B-thrr7m5u8':['Address Harbour Point Tower 1','Address Harbour Point','tower',57,239],'ATL-B-thrr7m53k':['Address Harbour Point · west podium','Address Harbour Point','podium',5,30],
  'ATL-B-thrr7mjke':['Creek Rise podium','Creek Rise','podium',3,14],'ATL-B-thrr7mn50':['Creek Rise Tower 1','Creek Rise','tower',38,160],'ATL-B-thrr7mjdc':['Creek Rise Tower 2','Creek Rise','tower',29,125],
  'ATL-B-thrr7mhfz':['Island Park I podium','Island Park I','podium',4,16],'ATL-B-thrr7mhdw':['Island Park I · main block','Island Park I','midrise',10,45],
  'ATL-B-thrr7kysv':['Harbour Gate podium','Harbour Gate','podium',2,10],'ATL-B-thrr7mn2k':['Harbour Gate Tower 1','Harbour Gate','tower',37,145],'ATL-B-thrr7kydr':['Harbour Gate Tower 2','Harbour Gate','tower',31,125],
  'ATL-B-thrr7kumm':['Island Park II','Island Park II','midrise',10,45],
  'ATL-B-thrr7kfcr':['The Grand podium','The Grand at Dubai Creek Harbour','podium',3,12],'ATL-B-thrr7kg5w':['The Grand','The Grand at Dubai Creek Harbour','tower',63,256],
  'ATL-B-thrr7ktnt':['Creek Horizon Tower 1','Creek Horizon','tower',43,161],'ATL-B-thrr7ku9u':['Creek Horizon Tower 2','Creek Horizon','tower',40,150],'ATL-B-thrr7kucx':['Creek Horizon podium','Creek Horizon','podium',3,14],
  'ATL-B-thrr7kg8y':['DCR North podium','Dubai Creek Residences North','podium',3,12],'ATL-B-thrr7keus':['DCR North Tower 1','Dubai Creek Residences North','tower',44,136],
  'ATL-B-thrr7kspb':['DCR North Tower 2','Dubai Creek Residences North','tower',38,129],'ATL-B-thrr7kery':['DCR North Tower 3','Dubai Creek Residences North','tower',33,119],
  'ATL-B-thrr7k5xz':['DCR South podium','Dubai Creek Residences South','podium',3,12],'ATL-B-thrr7k7u7':['DCR South Tower 1','Dubai Creek Residences South','tower',44,136],
  'ATL-B-thrr7k7bz':['DCR South Tower 2','Dubai Creek Residences South','tower',38,129],'ATL-B-thrr7k78b':['DCR South Tower 3','Dubai Creek Residences South','tower',33,118],
  'ATL-B-thrr7kt0x':['Harbour Views podium','Harbour Views','podium',3,12],'ATL-B-thrr7kkvy':['Harbour Views Tower 1','Harbour Views','tower',51,207],'ATL-B-thrr7ksfp':['Harbour Views Tower 2','Harbour Views','tower',51,207],
  'ATL-B-thrr7khz0':['Creekside 18 podium','Creekside 18','podium',3,12],'ATL-B-thrr7kk9r':['Creekside 18 Tower A','Creekside 18','tower',37,140],'ATL-B-thrr7kht6':['Creekside 18 Tower B','Creekside 18','tower',37,140],
  'ATL-B-thrr7kjk7':['17 Icon Bay','17 Icon Bay','tower',43,165],'ATL-B-thrr7kjrs':['The Bay','17 Icon Bay','podium',7,24],
  'ATL-B-thrr7kwkv':['Creek Gate Tower 1','Dubai Creek Gate','tower',30,136],'ATL-B-thrr7kw0j':['Creek Gate Tower 2','Dubai Creek Gate','tower',36,150],
  'ATL-B-thrr7kx4f':['Palace Residences North','Palace Residences North','tower',35,140],
  'ATL-B-thrr7knt2':['Palace complex podium','Palace Residences','podium',3,12],'ATL-B-thrr7knrp':['Palace Residences Towers 1–2','Palace Residences','tower',44,170],
  'ATL-B-thrr7kjcz':['Creek Palace','Creek Palace Residences','tower',34,116],
  'ATL-B-thrr77v7u':['The Cove Building 1','The Cove','tower',22,95],'ATL-B-thrr77ugn':['The Cove Building 2','The Cove','midrise',9,45],'ATL-B-thrr77sv4':['The Cove Building 3','The Cove','midrise',7,30],
  'ATL-B-thrr77u6f':['The Cove II Building 4','The Cove II','tower',23,84.2],'ATL-B-thrr77s7u':['The Cove II Building 5','The Cove II','midrise',8,40],
  'ATL-B-thrr77ggw':['The Cove II Building 6','The Cove II','midrise',8,31.2],'ATL-B-thrr77eud':['The Cove II Building 7','The Cove II','midrise',9,40],
  'ATL-B-thrr77eqh':['The Cove II Building 8','The Cove II','midrise',9,40],'ATL-B-thrr77gt6':['The Cove II Building 9','The Cove II','tower',20,72],
  'ATL-B-thrr77fbg':['The Cove II Building 10','The Cove II','midrise',8,40],'ATL-B-thrr77f7q':['The Cove II Building 11','The Cove II','midrise',8,40],
  'ATL-B-thrr7mpk6':['Creek Waters 1 podium','Creek Waters','podium',3,14],'ATL-B-thrr7mp9b':['Creek Waters 1 Tower','Creek Waters','tower',52,194.8],
  'ATL-B-thrr7kzev':['Creek Waters 2 podium and B-block','Creek Waters 2','podium',4,15],'ATL-B-thrr7kzmu':['Creek Waters 2 Tower','Creek Waters 2','tower',52,194.8]};
// Creek Waters 1 and 2 stand where the lens's own towers stand (the film and the 3D model), as the price layer's towers do
const ENG2TW={'ATL-B-thrr7kzmu':'cw2','ATL-B-thrr7mp9b':'cw1'};
const ENG2HOME='ATL-B-thrr7kzmu';
// how each score did in its test: the engine's health report (atlas-engine-health.md, 5 Dec 2026), Accuracy table
const ENG2T={
  asset:['Fair value: median error against the next real sale','9.9% (bar 12%)','passed','114,589 sales from 2010; 73.9% within 20%'],
  pulse:['Rank correlation with next-year sales, 2020–2025','0.33 (bar 0.2)','passed','right direction in 95% of quarters'],
  risk:['Separates late from on-time handovers (0.5 = chance)','0.587 (bar 0.55)','passed','construction-evidence rules not backtested'],
  gravity:['Beats cheapness and momentum in the 2020 test','0.0 (bar 1.0)','below the bar','held at 10% of Alpha until direct commitment data is tested'],
  alpha:['Top fifth against bottom fifth, next-year price change','—','not tested','needs historical asking prices'],
  forward:['Rank correlation with the next 12 months against its area, Dubai-wide, 2017–2025','0.256 (bar 0.15)','passed','positive in 9 of 9 years; each project\'s band held 57% (aim 60%)'],
  timing:['Buy minus Wait, next 12 months against its area, 3 past dates','10.3 pts (bar 2.3)','passed','471 project-dates'],
  rating:['Rank correlation of Market Atlas with the next 12 months\' price change (May 2025 → May 2026)','−0.148 (bar 0.1)','below the bar','A and above had the fewest falls (2 of 14, none over 5%)'],
  market_atlas:['Rank correlation of Market Atlas with the next 12 months\' price change (May 2025 → May 2026)','−0.148 (bar 0.1)','below the bar','Asset (the price level) runs against growth in both test years']};
Object.assign(TAGS,{eng:['Atlas Engine','#9ff0ff']});
Object.assign(SRCS,{eng2:['Atlas Engine 2.0.0-beta.2 · Creek Island map file (creek-island-map.geojson), data to 20 May 2026, made 5 Dec 2026 · Atlas project',null],
  eng2h:['Atlas Engine health report, 5 Dec 2026 (atlas-engine-health.md): source grades and how each score did in its test · Atlas project',null],
  eng2k:['Creek Island building key table v3, 5 Dec 2026: names, floors and heights of the 3D map\'s buildings · Atlas project',null]});
const ENG2RO=['AAA','AA','A','BBB','BB','B','CCC','CC','C'];
const eng2Rk=r=>{const i=ENG2RO.indexOf(r);return i<0?99:i};   // lower = better
const eng2On=()=>ENG2.st===2;
// a score with its confidence, as the engine gives it (null below 20%: pending)
function eng2S(v,c){c=c==null?0:Math.round(c);return {v:v!=null&&c>=20?v:null,v0:v,conf:c,n:null,N:null,sig:[],eng:1}}
// the engine's own test results, as its health report writes them (data/engine/engine-accuracy.json): the Lens shows them, never works them out
const ENG2ACC={st:0,a:null},ENG2MAN={st:0,m:null};
function eng2LoadMan(){if(ENG2MAN.st)return;ENG2MAN.st=1;
  eng2Get('data/engine/engine-manifest.json').then(m=>{ENG2MAN.m=m;ENG2MAN.st=2;
    SRCS.eng2=[`Atlas Engine ${m.engine} · map files (Creek Island, Business Bay, JVC) and the Dubai Forward list, data to ${eng2Date()}, published ${m.published} · engine-manifest.json`,null];
    if(v2On())v2Render(shownL<0?cur:shownL,false)}).catch(()=>{ENG2MAN.st=-1})}
function eng2LoadAcc(){if(ENG2ACC.st)return;ENG2ACC.st=1;
  eng2Get('data/engine/engine-accuracy.json').then(a=>{ENG2ACC.a=a;ENG2ACC.st=2;const F=a.forward,T=a.timing,V=a.fair_price;
    if(F)ENG2T.forward=[ENG2T.forward[0],`${F.result} (bar ${F.bar})`,F.status==='ok'?'passed':F.status,`positive in ${F.positive_years} of ${F.years_tested} years; each project's band held ${F.band_held_pct}% (aim ${F.band_aim_pct}%)`];
    if(T)ENG2T.timing=[ENG2T.timing[0],`${T.result_pts} pts (bar ${T.bar_pts})`,T.status==='ok'?'passed':T.status,`${T.project_dates} project-dates`];const R=a.rating;if(R){ENG2T.rating=[R.measure||ENG2T.rating[0],`${R.result} (bar ${R.bar})`,R.status==='ok'?'passed':R.status,R.note||''];ENG2T.market_atlas=[...ENG2T.rating]}if(F&&F.measure)ENG2T.forward[0]=F.measure;if(v2On())v2Render(shownL<0?cur:shownL,false);eng2CardWake()}).catch(()=>{ENG2ACC.st=-1})}
// a list's track-record line, by what the list is sorted by ('fwd' Forward, 'rat' Rating or Market Atlas, 'cs' In profit); '' until the file is in
function eng2Track(sk,area){const A=ENG2ACC.a;if(!A)return '';const F=A.forward||{},T=A.timing||{},R=A.rating||{},V=A.fair_price||{};
  const t=sk==='rat'?`The Rating did not predict price in its test (${R.result} against a bar of ${R.bar}): read it as quality, not timing.`:
    sk==='cs'?(V.by_area_pct&&V.by_area_pct[area]!=null?`Value today is within ${V.by_area_pct[area]}% of the next real sale (median, ${esc(area)}${V.by_area_window?', '+esc(V.by_area_window.replace(/,.*$/,'')):''}); deals in profit are counted from each building's own DLD deals.`:`Deals in profit are counted from each building's own DLD deals.`):
    `Tested ${esc(F.years||'')}: the top tenth beat the bottom tenth by ${F.top_vs_bottom_tenth_pts} pts against their areas, the right order ${F.positive_years} of ${F.years_tested} years${T.result_pts!=null?`; Buy beat Wait by ${T.result_pts} pts at ${T.dates} past dates`:''}. Ranges held ${F.band_held_pct}% of the time.`+
    (F.live?` Half-way live check (${eng2D(F.live.predicted_on)} → ${eng2D(F.live.checked_on)}, ${F.live.projects} projects): right order ${F.live.result}; Buy ${F.live.buy_vs_area_pts>=0?'+':'−'}${Math.abs(F.live.buy_vs_area_pts)} pts vs its area, Wait ${F.live.wait_vs_area_pts>=0?'+':'−'}${Math.abs(F.live.wait_vs_area_pts)}. The full test is at 12 months.`:'');
  return `<p class="e2tr"><b>Track record</b> ${t} <span>Atlas Engine ${esc(A.engine||'')} · report ${esc(A.report||'')}</span></p>`}
function eng2Load(){
  eng2LoadAcc();eng2LoadMan();if(ENG2.st)return;ENG2.st=1;
  eng2Get(ENG2URL).then(g=>{
    ENG2.atlas=g.atlas||{};ENG2.fields=g.fields||{};
    for(const f of g.features||[]){const p=f.properties||{},c=(f.geometry||{}).coordinates||[0,0],b=ENG2B[p.engine_building_key],tw=ENG2TW[p.engine_building_key]&&TWT.find(t=>t.id===ENG2TW[p.engine_building_key]);
      const [X,Y]=tw?xrS(tw.e,tw.n):xrS((c[0]-LON0)*MLON,(c[1]-LAT0)*MLAT);
      const k={key:p.engine_building_key,p,n:b?b[0]:p.name,proj:b?b[1]:null,kind:b?b[2]:'',fl:b?b[3]:null,h:b?b[4]:20,P:[X,Y],ll:c,scored:p.market_atlas!=null||!!p.rating};
      ENG2.keys.push(k);ENG2.by[k.key]=k;ENG2.all[k.key]=k}
    // projects: the keys grouped by the 3D map's project (Dubai Creek Residences North and South are one DLD project, two on the map)
    const G={};for(const k of ENG2.keys){if(!k.proj||!k.scored)continue;(G[k.proj]=G[k.proj]||[]).push(k)}
    ENG2.proj=Object.entries(G).map(([n,K])=>{const p=K[0].p,tall=K.reduce((a,k)=>k.h>a.h?k:a,K[0]),pk=K.find(k=>k.p.basis==='project'),rs=K.map(k=>k.p.rating).filter(Boolean).sort((a,b)=>eng2Rk(a)-eng2Rk(b));
      return {n,K,p,tall,best:rs[0]||null,worst:rs[rs.length-1]||null,cs:pk?pk.p.cs_successful_pct:K.length===1?K[0].p.cs_successful_pct:null,csd:pk?pk.p.cs_deals:K.length===1?K[0].p.cs_deals:null,csBy:!pk&&K.length>1}});
    ENG2.st=2;ENG2.area=ENG2.atlas.area||'Creek Island';
    if(v2On()){dirty=true;v2Render(shownL<0?cur:shownL,false)}
  }).catch(e=>{ENG2.st=-1;ENG2.err=String(e.message||e).slice(0,120);if(v2On())v2Render(shownL<0?cur:shownL,false)});
}
const eng2D=d=>{const [y,m,dd]=String(d||'').split('-').map(Number);return dd?`${dd} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m-1]}`:''};
const eng2Date=()=>{const d=(ENG2MAN.m&&ENG2MAN.m.data_as_of)||(ENG2.atlas&&ENG2.atlas.data_as_of)||'2026-05-20',[y,m,dd]=d.split('-').map(Number);return `${dd} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m-1]} ${y}`};
const eng2Lab=c=>c>=40?'':c>=20?'low confidence':'pending';
const eng2Pt=v=>v==null?'—':`${v>0?'+':v<0?'−':'±'}${Math.abs(v).toFixed(1)} pts`;
// a confidence the way the brief asks: low confidence reads normal and flagged, not broken
const eng2Cf=c=>`<span class="e2c ${c>=40?'ok':c>=20?'lo':'pd'}">${Math.round(c)}%${c<40?` · ${eng2Lab(c)}`:''}</span>`;
const eng2Out=o=>o==='Positive'?'▲':o==='Negative'?'▼':o==='Stable'?'▶':'';
function eng2Badge(p){if(!p.rating)return '';const w=!!p.rating_watch,cp=!!p.rating_capped;
  return `<span class="e2r${cp?' cap':''}" title="Atlas Rating ${p.rating}${p.outlook?', '+p.outlook.toLowerCase()+' outlook':''}${cp?', capped by Risk':''}${w?', on watch':''}">${p.rating}${p.outlook?`<i>${eng2Out(p.outlook)}</i>`:''}${w?'<b aria-hidden="true"></b>':''}</span>`}
function eng2Tm(p){if(!p.timing||p.timing==='pending')return p.timing==='pending'?'<span class="e2t pd">Timing pending</span>':'';
  // the call is only as loud as the engine's confidence in it: 40% and up solid; 20–40 outlined, 'low conf'; under 20 dashed, 'pending'
  const c=p.forward_conf_pct,lo=c!=null&&c<40,l2=c!=null&&c<20;
  return `<span class="e2t ${p.timing.toLowerCase()}${lo?' lo':''}${l2?' l2':''}"${lo?` title="${l2?'Confidence under 20%: pending':'Low confidence: '+Math.round(c)+'%'}"`:''}>${p.timing}${p.timing_basis==='rule'?'<small>rule</small>':''}${lo?`<small>${l2?'pending':'low conf'}</small>`:''}</span>`}
// the engine's one-line verdict for a building, when it writes one (verdict_en / verdict_ar): the Lens shows it, never writes it
const eng2Vd=p=>{if(!p||!(p.verdict_en||p.verdict_ar))return '';const ar=(V2.nl==='ar'&&p.verdict_ar)||!p.verdict_en;
  return `<span class="e2vd" data-en="${esc(p.verdict_en||'')}" data-ar="${esc(p.verdict_ar||'')}"${ar?' lang="ar" dir="rtl"':''}>${esc(ar?p.verdict_ar:p.verdict_en)}</span>`};
// the engine's Atlas score for 4503 (its tower's key); Life and the Personal Atlas stay the Lens's until the engine scores Life
function eng2Atlas(){
  const k=ENG2.by[ENG2HOME];if(!k)return null;const p=k.p,sc={asset:eng2S(p.asset,p.asset_conf_pct),pulse:eng2S(p.pulse,p.pulse_conf_pct),alpha:eng2S(p.alpha,p.alpha_conf_pct),life:engLife()};
  const market=Object.assign(eng2S(p.market_atlas,p.market_atlas_conf_pct),{kind:'market',miss:['asset','pulse','alpha'].filter(x=>sc[x].v==null)});
  const L=sc.life,pc=Math.round(ENGPA.market*market.conf+ENGPA.life*L.conf),pv=market.v0!=null&&L.v!=null?ENGPA.market*market.v0+ENGPA.life*L.v:null;
  const personal=L.v!=null?{kind:'personal',v:pc>=20?pv:null,v0:pv,conf:pc,n:L.n,N:L.N,miss:market.miss,eng:1}:null;
  return {sc,market,personal,atlas:personal||market,gravity:eng2S(p.gravity,p.gravity_conf_pct),eng:k};
}
// where a project-level score stands among the island's projects (an order, not a new score)
function eng2Of(field,proj){const P=ENG2.proj.filter(x=>x.p[field]!=null),me=P.find(x=>x.n===proj);if(!me)return null;return {i:P.filter(x=>x.p[field]>me.p[field]).length+1,N:P.length}}
// Why: one detail card per number, from the engine's own fields and its health report
const ENG2N={market_atlas:'Market Atlas',asset:'Asset',pulse:'Pulse',alpha:'Alpha',gravity:'Gravity',forward_score:'Forward Score',rating:'Atlas Rating',timing:'Timing',risk:'Handover risk'};
const ENG2TK={market_atlas:'market_atlas',asset:'asset',pulse:'pulse',alpha:'alpha',gravity:'gravity',forward_score:'forward',rating:'rating',timing:'timing',risk:'risk'};
function eng2Why(key,f){
  const id=`eng:${key}:${f}`;if(MET[id])return id;const k=ENG2.all[key];if(!k)return id;const AT=k.area&&ENG2X[k.area]?ENG2X[k.area].atlas||{}:ENG2.atlas||{};
  MET[id]={t:`${ENG2N[f]||f} · ${esc(k.n)}`,g:'eng',p:`data to ${eng2Date()}`,
    v:()=>{const p=k.p,v=p[f];if(f==='rating')return v?`${v}${p.outlook?' · '+p.outlook.toLowerCase()+' outlook':''}`:'Not rated';
      if(f==='timing')return v?`${v} · ${p.timing_basis||''}`:'Pending';if(f==='risk')return v||'Pending';
      const c=p[f+'_conf_pct'];return v==null?`Pending${c!=null?` · confidence ${Math.round(c)}%`:''}`:`${(+v).toFixed(1)} / 10${c!=null?` · confidence ${Math.round(c)}%${c<40?' · '+eng2Lab(c):''}`:''}`},
    r:()=>{const p=k.p,T=ENG2T[ENG2TK[f]],R=[];
      if(f==='market_atlas')for(const x of ['asset','pulse','alpha','gravity'])R.push([ENG2N[x],p[x]==null?`pending · confidence ${Math.round(p[x+'_conf_pct']||0)}%`:`${(+p[x]).toFixed(1)} · confidence ${Math.round(p[x+'_conf_pct']||0)}%${x==='pulse'&&p.pulse_zone?' · '+p.pulse_zone:''}`]);
      if(f==='forward_score')R.push(['Expected vs its area',`${eng2Pt(p.forward_vs_area_pct)} · likely ${eng2Pt(p.forward_low_pct)} to ${eng2Pt(p.forward_high_pct)}`],['Its area, last 12 months',p.area_trend_12m_pct!=null?`${p.area_trend_12m_pct>0?'+':'−'}${Math.abs(p.area_trend_12m_pct)}%`:'—'],['Why',esc(p.forward_reasons||'—')]);
      if(f==='rating')R.push(['Outlook',`${p.outlook||'—'}${p.outlook_change!=null?` · Market Atlas ${p.outlook_change>0?'+':'−'}${Math.abs(p.outlook_change).toFixed(2)} in 6 months`:''}`],['Capped by Risk',p.rating_capped?esc(String(p.rating_capped)):'no'],['On watch',p.rating_watch?esc(String(p.rating_watch)):'no']);
      if(f==='timing')R.push(['Learned or rule',p.timing_basis||'—'],['The old rule says',p.timing_rule||'—']);
      if(f==='risk')R.push(['Why',esc(p.risk_note||'—')]);
      if(k.area==='dxf')R.push(['Built from','the engine\'s Dubai-wide Forward list (forward-scores-dubai.csv): no map position, Rating or value yet']);else R.push(['Built from',k.p.basis==='project'?'the project (no flat sales under this building\'s name)':k.p.basis==='inherited'?'its developer or area (a new project, capped at 39%)':'its own building\'s sales']);
      if(p.notes)R.push(['Notes',esc(p.notes)]);
      R.push(['Signals and sources',`to add · the engine's score inputs (health/${{bb:'business-bay',jvc:'jvc',dxf:'dubai'}[k.area]||'creek-island'}/score_inputs.csv, in the engine zip)`]);
      if(T)R.push(['In its test',`${T[1]} · ${T[2]}`],['The test',`${T[0]} · ${T[3]}`]);
      R.push(['Data',`to ${eng2Date()} · engine ${esc(p.engine_version||'')}`],['Key',`<code>${esc(key)}</code>`]);return R},
    h:esc((ENG2.fields[f]||'')+(f==='rating'||f==='market_atlas'?' '+(AT.disclaimer||''):'')),
    n:'The Lens shows the engine\'s numbers as they are: it does not average, re-score or fill a gap. 40% confidence and over: shown; 20–40%: low confidence; under 20%: pending.',
    s:['eng2','eng2h','eng2k']};
  return id;
}

// ---------- step 3: Business Bay and JVC (their map files load when their list opens), the Dubai-wide Forward list, the notes ----------
// Neither area is in the Lens's film: their projects are lists with plan pictures from their GPS points, until the full 3D map arrives.
const ENG2X={bb:{url:'data/engine/business-bay-map.geojson',nm:'Business Bay',st:0},jvc:{url:'data/engine/jvc-map.geojson',nm:'Jumeirah Village Circle',sn:'JVC',st:0}};
function eng2LoadX(a){
  const A=ENG2X[a];if(!A||A.st)return;A.st=1;
  eng2Get(A.url).then(g=>{
    A.atlas=g.atlas||{};A.keys=[];if(!ENG2.fields||!Object.keys(ENG2.fields).length)ENG2.fields=g.fields||{};
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for(const f of g.features||[]){const p=f.properties||{},c=(f.geometry||{}).coordinates||[0,0],k={key:p.engine_building_key,p,n:p.name||(p.dld_project_no!=null?`Unnamed · DLD project ${Math.round(+p.dld_project_no)}`:p.engine_building_key),ll:c,area:a,scored:p.market_atlas!=null||!!p.rating};
      A.keys.push(k);ENG2.all[k.key]=k;x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);y0=Math.min(y0,c[1]);y1=Math.max(y1,c[1])}
    A.bb=[x0,x1,y0,y1];
    // projects: the keys grouped by DLD project number (one key each, mostly)
    const G={};for(const k of A.keys){if(!k.scored)continue;const id=String(k.p.dld_project_no||k.key);(G[id]=G[id]||[]).push(k)}
    A.proj=Object.values(G).map(K=>{const p=K[0].p,pk=K.find(k=>k.p.basis==='project'),rs=K.map(k=>k.p.rating).filter(Boolean).sort((a,b)=>eng2Rk(a)-eng2Rk(b));
      return {n:K.length===1?K[0].n:K[0].n.replace(/\s+(Tower|Building|Block)\s*\S*$/i,''),K,p,tall:K[0],best:rs[0]||null,worst:rs[rs.length-1]||null,cs:pk?pk.p.cs_successful_pct:K.length===1?K[0].p.cs_successful_pct:null,area:a}});
    A.st=2;if(v2On())v2Render(shownL<0?cur:shownL,false);eng2CardWake();
  }).catch(e=>{A.st=-1;A.err=String(e.message||e).slice(0,120);if(v2On())v2Render(shownL<0?cur:shownL,false)});
}
// the Dubai-wide Forward list (forward-scores-dubai.csv): no coordinates yet, so a list to search, not a map
const ENG2F={url:'data/engine/forward-scores-dubai.csv',st:0,rows:[]};
function eng2Csv(t){const R=[];let row=[],f='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];
  if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}
  else if(ch==='"')q=true;else if(ch===','){row.push(f);f=''}else if(ch==='\n'){row.push(f);R.push(row);row=[];f=''}else if(ch!=='\r')f+=ch}
  if(f||row.length){row.push(f);R.push(row)}return R}
function eng2LoadF(){
  if(ENG2F.st)return;ENG2F.st=1;
  eng2Get(ENG2F.url,true).then(t=>{
    const R=eng2Csv(t),H=R.shift(),num=new Set(['forward_score','forward_vs_area_pct','forward_low_pct','forward_high_pct','forward_conf_pct','area_trend_12m_pct','lookalike_vs_area_pct','lookalike_beat_area_pct','path_next_12m_pct','path_vs_usual_pts']);
    const tc=s=>s.replace(/\b\w/g,c=>c.toUpperCase());
    ENG2F.rows=R.filter(r=>r.length>=H.length-1).map(r=>{const o={};H.forEach((h,i)=>{const v=r[i]==null?'':r[i];o[h]=num.has(h)?(v===''?null:+v):v});o.pn=o.pn?String(Math.round(+o.pn)):'';o.area=tc(o.area_l||'');
      o.timing=o.timing_learned||'';o.timing_basis='learned';return o}).sort((a,b)=>(b.forward_score??-1)-(a.forward_score??-1));
    ENG2F.keys=ENG2F.rows.map((o,i)=>{const k={key:'DXF-'+(o.pn||i),p:o,n:o.name||('Project '+o.pn),area:'dxf'};ENG2.all[k.key]=k;return k});
    ENG2F.st=2;if(v2On())v2Render(shownL<0?cur:shownL,false);eng2CardWake();
  }).catch(e=>{ENG2F.st=-1;ENG2F.err=String(e.message||e).slice(0,120);if(v2On())v2Render(shownL<0?cur:shownL,false)});
}
// a note in English and Arabic, with a copy button (brief: Home · Note; IBM Plex Sans Arabic, right to left)
function eng2Note(p,AT){
  if(!p||(!p.note_en&&!p.note_ar))return '<p class="e2s">No note for this key yet.</p>';
  const ar=V2.nl==='ar',t=ar?(p.note_ar||''):(p.note_en||'');
  return `<div class="e2nt" data-en="${esc(p.note_en||'')}" data-ar="${esc(p.note_ar||'')}"><div class="e2nl" role="group" aria-label="Language"><button type="button" data-e2nl="en" aria-pressed="${!ar}">English</button><button type="button" data-e2nl="ar" aria-pressed="${ar}" lang="ar">العربية</button>`+
    `<button type="button" class="e2cp" data-e2cp="${ar?'ar':'en'}">Copy</button></div>`+
    `<p class="e2tx"${ar?' lang="ar" dir="rtl"':''}>${esc(t)}</p><p class="e2d">Written by the Atlas Engine from its scores · data to ${eng2Date()}</p></div>`;
}

// ---------- photos (6 Dec): projects and buildings from the developers' brochures and renders on Drive; areas made by AI ----------
// data/photos/index.json: {areas:{name:{f,src}}, ci:{project:{f,src}}, bb:{pn:{f,src}}, jvc:{pn:{f,src}}}; src brochure | render | exterior | ai
const PHO={st:0,m:null,img:{}};
function phoLoad(){if(PHO.st)return;PHO.st=1;eng2Get('data/photos/index.json').then(m=>{PHO.m=m;PHO.st=2;if(v2On())v2Render(shownL<0?cur:shownL,false)}).catch(()=>{PHO.st=-1})}
function phoOf(kind,key){const m=PHO.m&&PHO.m[kind];return m&&key!=null&&m[key]?m[key]:null}
// an image, from this site or else from the repo on GitHub (the live server serves only the page); redraws the list when it arrives
function phoImg(f){
  let o=PHO.img[f];if(o)return o.ok?o.im:null;
  o=PHO.img[f]={ok:false,im:new Image(),t:0};o.im.decoding='async';
  o.im.onload=()=>{o.ok=true;if(v2On())v2PjShots(6)};
  o.im.onerror=()=>{if(o.t++<1)o.im.src=ENG2GH+'data/photos/'+f};
  o.im.src='data/photos/'+f;return null;
}

function eng2CardWake(){if(typeof FL!=='undefined'&&FL.tap&&(FL.tap.t==='gdx'||FL.tap.t==='cs'))flCardRender(false);dirty=true}
// ---------- Customer Success (6 Dec): how DLD buyers of each building did, from the engine's map files (cs_*) ----------
// colour: share of deals in profit (violet 75%+, lavender 50–75, slate 25–50, coral under 25); size: deals; ring: deal grades A–E
const CSC=v=>v==null?'#64748b':v>=75?'#8b5cf6':v>=50?'#c4b5fd':v>=25?'#94a3b8':'#ff8a7a';
// a list row's Customer Success chip: its share of deals in profit, coloured as on the map; under 30 deals it says so (and sorts last)
// sorted by In profit, the share is the row's number, so the chip gives its deals instead
const CSFEW=30,csChip=(v,d)=>v==null?'':`<span class="e2cs" style="--c:${CSC(v)}"><i aria-hidden="true"></i>${V2.pjs==='cs'?(d!=null?fmI(d)+' deals':''):Math.round(v)+'% in profit'}${d!=null&&d<CSFEW?(V2.pjs==='cs'?' · few':' · few deals'):''}</span>`;
const CSG=['A','B','C','D','E'],CSGC={A:'#ea580c',B:'#fb923c',C:'#e9dcc6',D:'#a2b0c2',E:'#7a8ba3'};
function csAll(){const L=[];for(const k of ENG2.keys)if(k.p.cs_deals>0)L.push(k);
  for(const a of ['bb','jvc']){const X=ENG2X[a];if(X.st===2)for(const k of X.keys)if(k.p.cs_deals>0)L.push(k)}return L}
function csArea(k){return k.area==='bb'?'Business Bay':k.area==='jvc'?'Jumeirah Village Circle':'Creek Island'}
function csGlyph(c){return `<svg width="42" height="48" viewBox="0 0 42 48" aria-hidden="true"><circle cx="21" cy="24" r="15" fill="none" stroke="${c}" stroke-width="2.2" stroke-dasharray="58 36"/><circle cx="21" cy="24" r="9" fill="${c}" fill-opacity=".25" stroke="${c}" stroke-width="1.6"/><path d="M16.5 24.5l3 3 6-6.5" fill="none" stroke="#f2fbff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
function csCard(k){
  const p=k.p,ft=v=>v==null?'—':fmI(v/10.764),pc=(v,d=1)=>v==null?'—':`${v>0?'+':v<0?'−':''}${Math.abs(v).toFixed(d)}%`,n=v=>v==null?'—':fmI(Math.round(v)),x2=v=>v==null?'—':(+v).toFixed(2)+'×';
  const s=p.cs_successful_pct,c=CSC(s),G=CSG.map(g=>p['cs_rating_'+g]||0),gt=G.reduce((a,b)=>a+b,0);
  const big=flBig(s!=null?`${Math.round(s)}%`:'—','OF DEALS IN PROFIT',`${n(p.cs_deals)} deals · median ROI ${pc(p.cs_median_roi_pct)} · ${x2(p.cs_median_multiple)} · ${pc(p.cs_median_annual_pct)} a year`,c);
  const bar=gt?`<div class="e2dl csg" role="img" aria-label="Deal grades: ${CSG.map((g,i)=>g+' '+G[i]).join(', ')}">${CSG.map((g,i)=>G[i]?`<i class="g${g}" style="width:${(G[i]/gt*100).toFixed(2)}%"></i>`:'').join('')}</div>`+
    `<div class="e2dk">${CSG.map((g,i)=>`<span><i class="g${g}"></i>${g} ${G[i]}</span>`).join('')}</div>`:'';
  const kv=(l,v)=>`<div><span>${l}</span><b>${v}</b></div>`;
  const body=`<div class="fgx fcs">`+
    kv('Deals',`${n(p.cs_deals)} registered`)+`<div class="fcsg"><span>Deal grades</span><b>${bar||'—'}</b></div>`+
    kv('Median deal',`${x2(p.cs_median_multiple)} · ROI ${pc(p.cs_median_roi_pct)} · ${pc(p.cs_median_annual_pct)} a year`)+
    kv('Best deal',p.cs_best_deal_multiple!=null?`${x2(p.cs_best_deal_multiple)} · ${esc(p.cs_best_deal_date||'')}${p.cs_best_deal_price_aed?` · AED ${fmI(p.cs_best_deal_price_aed)}`:''}`:'—')+
    kv('At launch',p.cs_launch_aed_sqm!=null?`AED ${ft(p.cs_launch_aed_sqm)}/ft² · ${esc(p.cs_launch_date||'')}`:'—')+
    kv('Value today',`AED ${ft(p.cs_value_now_aed_sqm)}/ft² · confidence ${n(p.cs_value_conf_pct)}%`)+
    kv('Since launch',`${pc(p.cs_value_increase_pct)} · ${x2(p.cs_value_increase_x)} in ${p.cs_years_since_launch!=null?(+p.cs_years_since_launch).toFixed(1):'—'} years`)+
    kv('Its area, same years',pc(p.cs_area_median_change_same_years_pct))+
    kv('Ready resales',`${n(p.cs_resales_ready)} · ${n(p.cs_resales_ready_12m)} in 12 months${p.cs_resale_vs_launch_x!=null?` · ${x2(p.cs_resale_vs_launch_x)} launch`:''}`)+
    kv('Recent buyers',`${n(p.cs_recent_sales_6m)} sales in 6 months · ${pc(p.cs_recent_paid_vs_fair_pct)} vs fair${p.cs_recent_under_fair_pct!=null?` · ${Math.round(p.cs_recent_under_fair_pct)}% paid under`:''}`)+
    kv('Built from',p.basis==='project'?'the project\'s deals (no flat sales under this building\'s name)':'this building\'s own DLD deals')+`</div>`;
  const open=k.area?`<button type="button" class="fbt" data-cspj="${k.area}|${esc(k.key)}|${esc(k.n)}">OPEN IN PROJECTS</button>`:k.proj?`<button type="button" class="fbt" data-v2fw="${esc(k.proj)}">OPEN IN PROJECTS</button>`:'';
  return flShell(c,`CUSTOMER SUCCESS · ${esc(csArea(k).toUpperCase())}`,k.n,csGlyph(c),big,body,
    `<div class="fbr">${open}</div>`+flNote(`Atlas Engine, Customer Success · DLD deals to ${eng2Date()}. A deal is in profit when the unit is worth more today (the engine's fair value) than it cost; the grade A–E ranks each deal against the others. Not a forecast.`));
}
