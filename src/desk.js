// ---------- Atlas Desk (branch `desk`, 9 Dec 2026): the agency's side of Atlas, a fifth mood of the same app ----------
// Raed, 9 Dec 2026: "The Desk lives in the atlas-lens app as a mood, on its own desk branch. It only reads data/engine/ and takes
// dates from engine-manifest.json; it never calculates a score."
// What this file does with the engine's files: reads them as written, checks each against the manifest (size, checksum, data
// date, engine version), then sorts, filters and counts rows and turns AED/m² into AED/ft². Nothing else: no average, no re-score,
// no filled gap. A score under 20% confidence reads "pending", 20–40% "low confidence" (the Lens's rule, eng2.js).
// Parts: Today, HQ, Stockyard, Integration Market. Built so far: the shell, Today (desk-today.js, from engine-today.json, with Today.ai's
// cases for a DEMO agency in desk-cases.js) and Stockyard. See DESK.md.
// Everything here is prefixed dk / DK and lives under #desk; the Lens's own files are not changed.
const DK={v2:!/[?&]deskv1\b/.test(location.search),c2:undefined,tk2:'',q2:'',on:false,view:'today',st:0,err:'',man:null,acc:null,td:null,files:{},scope:'',sort:'fwd',tim:'',q:'',bbb:false,conf:false,n:60,sel:'',selF:'',lang:'en',pane:'',
  day:'today',tk:'',ta:'',ym:'sales',ymo:null,fl:'lead',fx:'',
  eg:null,eng:'',es:'',ed:false,eta:false,ea:'',wy:null,ew:'',ewf:'',mm:null,mma:false,   // the Engine view (desk-engine.js): the map, the box open, its table's sort, all rows, area
  dst:0,derr:'',demo:null,cs:null,cv:0,asg:'',cz:null,
  k4:'all',q4:'',s4:'ret',l4:false,n4:60};   // k4…n4: the engine v4 preview (desk-v4.js)   // dst…cz: the demo agency and Today.ai's cases (desk-cases.js)   // day…fl: the Today view (desk-today.js); selF: the file of a card opened from Today
const DKDIR='data/engine/';
// where the engine's files are looked for, in order: this site, then the repo on GitHub (the live server serves only the page)
const DKSRC=['','https://raw.githubusercontent.com/RAADZOUBI/atlas-lens/main/','https://raw.githubusercontent.com/RAADZOUBI/atlas-lens/desk/'];
const DKRO=['AAA','AA','A','BBB','BB','B','CCC','CC','C'];
const DKMON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DKVIEWS=[['today','Today','Yesterday, today and tomorrow on one screen, with the cases Today.ai raises and the action it suggests for each.'],
  ['hq','HQ','Pipeline, team, targets and commissions. Runs on one demo agency until a real one is connected; every demo number is tagged DEMO.'],
  ['stockyard','Stockyard','Every project the engine has scored.'],
  ['engine','Engine','The engine without the map: every data source, layer and output, how they connect, their proof and the values each gives.'],
  ['v4','Engine v4','Preview of engine v4: Return, Value, Liquidity and Risk for every building, the rating and unit types, and v4 against v3. Not live.'],
  ['market','Integration Market','Every system the agency plugs in, with a Dashroom for each. Built on demo connections first; the Atlas Engine\'s own Dashroom is real.']];
const DKBUILT=new Set(['today','stockyard','engine','v4']);

// ---- small helpers ----
const dkE=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dkHas=v=>v!=null&&v!==''&&!(typeof v==='number'&&isNaN(v));
const dkDate=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');return m?`${+m[3]} ${DKMON[+m[2]-1]} ${m[1]}`:'—'};
const dkNum=(v,d=1)=>dkHas(v)?Number(v).toFixed(d):'—';
const dkInt=v=>dkHas(v)?Math.round(Number(v)).toLocaleString('en-US'):'—';
const dkSign=v=>v>0?'+':v<0?'−':'±';
const dkPts=v=>dkHas(v)?`${dkSign(v)}${Math.abs(v).toFixed(1)} pts`:'—';
const dkPct=(v,d=1)=>dkHas(v)?`${v>0?'+':v<0?'−':''}${Math.abs(v).toFixed(d)}%`:'—';
const dkFt=v=>dkHas(v)?Math.round(Number(v)/10.764):null;   // AED/m² → AED/ft² (a unit, not a score)
const dkRk=r=>{const i=DKRO.indexOf(r);return i<0?99:i};   // lower = better
const dkLab=c=>c>=40?'':c>=20?'low confidence':'pending';
// a number the engine gave with a confidence: shown at 20% and over, flagged under 40%, "pending" under 20%
function dkSc(v,c){if(!dkHas(v))return {v:null,st:'none'};if(!dkHas(c))return {v,st:'ok'};return c>=40?{v,st:'ok',c}:c>=20?{v,st:'lo',c}:{v:null,st:'pd',c}}
const dkCf=c=>dkHas(c)?`<span class="dkc ${c>=40?'ok':c>=20?'lo':'pd'}">${Math.round(c)}%${c<40?` · ${dkLab(c)}`:''}</span>`:'';
const dkOut=o=>o==='Positive'?'▲':o==='Negative'?'▼':o==='Stable'?'▶':'';
const dkStore=(k,v)=>{try{if(v===undefined){const x=localStorage.getItem('atlasDesk.'+k);return typeof x==='string'?x:null}localStorage.setItem('atlasDesk.'+k,v)}catch(e){}return null};

// ---- reading the engine's files ----
function dkBytes(u){return fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);
  if((r.headers.get('content-type')||'').includes('text/html'))throw new Error('not on this site');return r.arrayBuffer()})}
const dkText=b=>new TextDecoder('utf-8').decode(b);
async function dkHex(b){const h=await crypto.subtle.digest('SHA-256',b);return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')}
// the manifest: the first place that has one
async function dkManifest(){let last;
  for(const s of DKSRC){try{const m=JSON.parse(dkText(await dkBytes(s+DKDIR+'engine-manifest.json')));
    if(m&&m.data_as_of&&m.engine&&Array.isArray(m.files)){m._src=s;return m}throw new Error('not a manifest')}catch(e){last=e}}
  throw last||new Error('no manifest')}
// one of the manifest's files, taken only if it is the file the manifest lists: same size, and the same checksum where the browser can check
async function dkFile(name){const ent=DK.man.files.find(f=>f.file===name);if(!ent)throw new Error(name+' is not in the manifest');let last,why;
  for(const s of [DK.man._src,...DKSRC.filter(x=>x!==DK.man._src)]){try{const b=await dkBytes(s+DKDIR+name);
    if(dkHas(ent.bytes)&&b.byteLength!==ent.bytes){why=why||new Error('its size differs from the manifest');throw why}
    let sum='size';if(ent.sha256&&window.crypto&&crypto.subtle){if(await dkHex(b)!==ent.sha256){why=why||new Error('its checksum differs from the manifest');throw why}sum='checksum'}
    return {text:dkText(b),ent,sum}}catch(e){last=e}}
  throw why||last||new Error('could not read '+name)}   // a file that was found but did not match says so, rather than the last place's network error
// a small CSV reader (quoted fields, doubled quotes, commas and line breaks inside quotes)
function dkCsv(t){const rows=[];let row=[],f='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===','){row.push(f);f=''}else if(c==='\n'){row.push(f);rows.push(row);row=[];f=''}else if(c!=='\r')f+=c}
  if(f!==''||row.length){row.push(f);rows.push(row)}
  const head=rows.shift()||[];return rows.filter(r=>r.length>1||r[0]!=='').map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]===undefined?'':r[i]])))}
const DKNUMF=['forward_score','forward_vs_area_pct','forward_low_pct','forward_high_pct','forward_conf_pct','area_trend_12m_pct','lookalike_vs_area_pct','lookalike_beat_area_pct','path_next_12m_pct','path_vs_usual_pts'];

function dkLoad(){if(DK.st)return;DK.st=1;DK.err='';
  dkManifest().then(m=>{DK.man=m;DK.st=2;
    const sc=dkScopes(),want=dkStore('scope');DK.scope=(sc.find(s=>s.id===want)||sc[0]||{}).id||'';
    dkRender();if(DK.scope)dkLoadScope(DK.scope);dkLoadToday();
    dkFile('engine-accuracy.json').then(f=>{DK.acc=JSON.parse(f.text);DK.files['engine-accuracy.json']={st:2,sum:f.sum};dkPaint()}).catch(e=>{DK.files['engine-accuracy.json']={st:-1,err:String(e.message||e)}})
  }).catch(e=>{DK.st=-1;DK.err=String(e.message||e).slice(0,160);dkRender()})}
function dkLoadScope(id){const F=DK.files[id]||(DK.files[id]={st:0});if(F.st===1||F.st===2)return;F.st=1;F.err='';
  dkFile(id).then(f=>{
    if(/\.geojson$/.test(id)){const g=JSON.parse(f.text),A=g.atlas||{};
      // the file must be the manifest's run: same data date, same engine
      if(A.data_as_of!==DK.man.data_as_of||A.engine_version!==DK.man.engine)throw new Error(`it is dated ${A.data_as_of||'?'} on engine ${A.engine_version||'?'}; the manifest says ${DK.man.data_as_of} on ${DK.man.engine}`);
      F.kind='area';F.atlas=A;F.fields=g.fields||{};
      F.rows=(g.features||[]).filter(x=>x.properties&&x.properties.engine_building_key).map(x=>{const p=x.properties,gm=x.geometry;return {id:p.engine_building_key,name:p.name||p.engine_building_key,p,ll:gm&&gm.type==='Point'&&Array.isArray(gm.coordinates)?gm.coordinates:null}})}
    else{F.kind='fwd';F.fields={};
      F.rows=dkCsv(f.text).map(r=>{const p={...r,timing:r.timing_learned||null,verdict_flags:String(r.verdict_flags||'').split(/[;,|\s]+/).filter(Boolean)};
        for(const k of DKNUMF)p[k]=r[k]===''||r[k]==null||isNaN(+r[k])?null:+r[k];
        const pn=String(r.pn||'').replace(/\.0$/,'');p.dld_project_no=pn;return {id:'pn:'+pn,name:r.name||('Project '+pn),p}})}
    F.sum=f.sum;F.st=2;dkPaint()
  }).catch(e=>{F.st=-1;F.err=String(e.message||e).slice(0,200);dkPaint()})}
// the scopes Stockyard offers come from the manifest, in its order: the map files, then the Forward list
function dkScopes(){if(!DK.man)return [];
  return DK.man.files.filter(f=>/-map\.geojson$/.test(f.file)).map(f=>({id:f.file,label:f.area||f.file,rows:f.rows,kind:'area'}))
    .concat(DK.man.files.filter(f=>f.file==='forward-scores-dubai.csv').map(f=>({id:f.file,label:'All Dubai',rows:f.rows,kind:'fwd'})))}

// ---- Stockyard: the rows in view ----
const DKSORTS={area:[['fwd','Forward'],['rat','Rating'],['atl','Market Atlas'],['val','Value today'],['cs','In profit'],['name','Name']],fwd:[['fwd','Forward'],['cf','Confidence'],['name','Name']]};
function dkTim(p){return p.timing==='Buy'||p.timing==='Hold'||p.timing==='Wait'?p.timing:''}
function dkView(){const F=DK.files[DK.scope];if(!F||F.st!==2)return {F,rows:[],all:[],cnt:{Buy:0,Hold:0,Wait:0,none:0}};
  const cnt={Buy:0,Hold:0,Wait:0,none:0};for(const r of F.rows)cnt[dkTim(r.p)||'none']++;
  const q=DK.q.trim().toLowerCase();
  let rows=F.rows.filter(r=>{const p=r.p;
    if(DK.tim&&(DK.tim==='none'?dkTim(p)!=='':dkTim(p)!==DK.tim))return false;
    if(DK.bbb&&F.kind==='area'&&dkRk(p.rating)>dkRk('BBB'))return false;
    if(DK.conf&&!(p.forward_conf_pct>=40))return false;
    if(q&&!`${r.name} ${p.developer_name||''} ${p.dld_project_no||''} ${p.area_l||''}`.toLowerCase().includes(q))return false;
    return true});
  const key=DKSORTS[F.kind].some(s=>s[0]===DK.sort)?DK.sort:'fwd';
  const num=(v,c)=>{const s=dkSc(v,c);return s.v==null?-Infinity:s.v};
  const by={fwd:r=>num(r.p.forward_score,r.p.forward_conf_pct),cf:r=>dkHas(r.p.forward_conf_pct)?r.p.forward_conf_pct:-Infinity,
    atl:r=>num(r.p.market_atlas,r.p.market_atlas_conf_pct),val:r=>num(r.p.cs_value_now_aed_sqm,r.p.cs_value_conf_pct),cs:r=>dkHas(r.p.cs_successful_pct)?r.p.cs_successful_pct:-Infinity,
    rat:r=>{const a=num(r.p.market_atlas,r.p.market_atlas_conf_pct);return -dkRk(r.p.rating)*100+(a===-Infinity?0:a)}}[key];
  rows=rows.slice().sort(key==='name'?(a,b)=>a.name.localeCompare(b.name):(a,b)=>{const x=by(a),y=by(b);return x===y?a.name.localeCompare(b.name):y-x});
  return {F,rows,all:F.rows,cnt,key}}

// ---- the parts of a row ----
function dkBadge(p){if(!p.rating)return '<span class="dkr nr">Not rated</span>';const cp=!!p.rating_capped,w=!!p.rating_watch;
  return `<span class="dkr${cp?' cap':''}" title="Atlas Rating ${dkE(p.rating)}${p.outlook?', '+dkE(String(p.outlook).toLowerCase())+' outlook':''}${cp?': '+dkE(p.rating_capped):''}${w?', on watch':''}">${dkE(p.rating)}${dkOut(p.outlook)?`<i>${dkOut(p.outlook)}</i>`:''}${w?'<b aria-hidden="true"></b>':''}</span>`}
// the call is only as loud as the engine's confidence in it: 40% and up solid; 20–40% outlined, "low conf"; under 20% dashed, "pending"
function dkChip(p){if(p.timing==='pending')return '<span class="dkt pd">Pending</span>';const t=dkTim(p);if(!t)return '<span class="dkt no">Not called</span>';
  const c=p.forward_conf_pct,lo=dkHas(c)&&c<40,l2=dkHas(c)&&c<20;
  return `<span class="dkt ${t.toLowerCase()}${lo?' lo':''}${l2?' l2':''}"${lo?` title="${l2?'Confidence under 20%: pending':'Low confidence: '+Math.round(c)+'%'}"`:''}>${t}${p.timing_basis==='rule'?'<small>rule</small>':''}${lo?`<small>${l2?'pending':'low conf'}</small>`:''}</span>`}
function dkVal(v,c,fmt){const s=dkSc(v,c);return s.st==='none'?'<span class="dkna">—</span>':s.st==='pd'?'<span class="dkna">pending</span>':`<b class="${s.st==='lo'?'lo':''}">${fmt(s.v)}</b>`}
const dkRiskCl=r=>r==='Low'?'low':r==='Medium'?'med':r==='High'?'high':r==='Severe'?'sev':'';
function dkVerdict(p){const ar=DK.lang==='ar'&&p.verdict_ar,t=ar?p.verdict_ar:p.verdict_en||p.verdict_ar;
  return t?`<span class="dkvd"${ar||!p.verdict_en?' lang="ar" dir="rtl"':''}>${dkE(t)}</span>`:''}
function dkRow(r,kind){const p=r.p,sel=DK.sel===r.id;
  const sub=kind==='area'?[p.developer_name?dkLogo(dkDevOf(p.dld_project_no),p.developer_name)+dkE(p.developer_name):'',p.dld_project_no?'DLD '+dkE(p.dld_project_no):'',p.key_kind==='pin'?'project pin':''].filter(Boolean).join(' · '):
    [p.area_l?`<span class="cap">${dkE(p.area_l)}</span>`:'',p.dld_project_no?'DLD '+dkE(p.dld_project_no):''].filter(Boolean).join(' · ');
  const why=!p.rating&&!dkTim(p)&&p.notes?`<span class="dkwhy">${dkE(p.notes)}</span>`:'';
  const name=`<span class="c nm">${dkThumb(p.dld_project_no,r.name)}<b>${dkE(r.name)}</b><span class="sb">${sub}</span>${dkVerdict(p)||why}</span>`;
  const fw=`<span class="c fw" data-l="Forward">${dkVal(p.forward_score,p.forward_conf_pct,v=>v.toFixed(1))}${dkSc(p.forward_score,p.forward_conf_pct).v!=null?`<em>${dkPts(p.forward_vs_area_pct)} vs area</em>${dkCf(p.forward_conf_pct)}`:''}</span>`;
  const cells=kind==='area'?[
    `<span class="c rt" data-l="Rating">${dkBadge(p)}</span>`,
    `<span class="c tm" data-l="Timing">${dkChip(p)}</span>`,fw,
    `<span class="c at" data-l="Market Atlas">${dkVal(p.market_atlas,p.market_atlas_conf_pct,v=>v.toFixed(1))}${dkSc(p.market_atlas,p.market_atlas_conf_pct).v!=null?dkCf(p.market_atlas_conf_pct):''}</span>`,
    `<span class="c vl" data-l="Value today">${dkVal(p.cs_value_now_aed_sqm,p.cs_value_conf_pct,v=>dkInt(dkFt(v)))}${dkSc(p.cs_value_now_aed_sqm,p.cs_value_conf_pct).v!=null?`<em>AED/ft²${dkHas(p.cs_recent_paid_vs_fair_pct)?` · paid ${dkPct(p.cs_recent_paid_vs_fair_pct)} vs fair`:''}</em>`:''}</span>`,
    `<span class="c ds" data-l="In profit">${dkHas(p.cs_successful_pct)?`<b>${Math.round(p.cs_successful_pct)}%</b><em>of ${dkInt(p.cs_deals)} deals</em>`:'<span class="dkna">—</span>'}</span>`,
    `<span class="c rk" data-l="Risk">${p.risk?`<span class="dkrk ${dkRiskCl(p.risk)}">${dkE(p.risk)}</span>`:'<span class="dkna">—</span>'}</span>`]:[
    `<span class="c tm" data-l="Timing">${dkChip(p)}</span>`,fw,
    `<span class="c rg" data-l="Likely range">${dkHas(p.forward_low_pct)&&dkSc(p.forward_score,p.forward_conf_pct).v!=null?`<b>${dkPts(p.forward_low_pct).replace(' pts','')} to ${dkPts(p.forward_high_pct)}</b><em>vs its area, 12 months</em>`:'<span class="dkna">—</span>'}</span>`,
    `<span class="c st" data-l="Stage">${p.path_stage?dkE(p.path_stage):'<span class="dkna">—</span>'}</span>`];
  return `<button type="button" class="dkrow ${kind}${sel?' sel':''}" data-dkrow="${dkE(r.id)}" aria-pressed="${sel}">${name}${cells.join('')}</button>`}

// the engine's own test results for the sort in use, in the Lens's words (eng2Track): shown, never worked out here
function dkTrack(sk,area){const A=DK.acc;if(!A)return '';const F=A.forward||{},T=A.timing||{},R=A.rating||{},V=A.fair_price||{};
  const t=sk==='rat'||sk==='atl'?`The Rating did not predict price in its test (${dkE(R.result)} against a bar of ${dkE(R.bar)}): read it as quality, not timing.`:
    sk==='cs'||sk==='val'?(V.by_area_pct&&V.by_area_pct[area]!=null?`Value today is within ${dkE(V.by_area_pct[area])}% of the next real sale (median, ${dkE(area)}); deals in profit are counted from each building's own DLD deals.`:`Value today is within ${dkE(V.result_pct)}% of the next real sale (median, Dubai-wide); deals in profit are counted from each building's own DLD deals.`):
    `Tested ${dkE(F.years||'')}: the top tenth beat the bottom tenth by ${dkE(F.top_vs_bottom_tenth_pts)} pts against their areas, the right order ${dkE(F.positive_years)} of ${dkE(F.years_tested)} years${T.result_pts!=null?`; Buy beat Wait by ${dkE(T.result_pts)} pts at ${dkE(T.dates)} past dates`:''}. Ranges held ${dkE(F.band_held_pct)}% of the time.`;
  return `<p class="dktr"><b>Track record</b> ${t} <span>Atlas Engine ${dkE(A.engine||'')} · report ${dkE(dkDate(A.report))}</span></p>`}

// ---- the page ----
function dkPlate(){const m=DK.man;if(!m)return DK.st<0?'<span class="bad">Engine files not found</span>':'Reading the engine';
  return `<span class="v">Engine ${dkE(m.engine)}</span><span>Sales to ${dkDate(m.data_as_of)}</span>${m.rents_as_of?`<span class="w">Rents to ${dkDate(m.rents_as_of)}</span>`:''}`}
function dkRender(){const root=document.getElementById('desk');if(!root)return;
  root.classList.toggle('v2',!!DK.v2);if(DK.v2){root.innerHTML=dk2Shell();dkPaint(true);return}
  const nav=DKVIEWS.map(([k,n])=>`<button type="button" data-dkview="${k}" aria-pressed="${DK.view===k}"${DKBUILT.has(k)?'':' class="nx"'}>${n}${DKBUILT.has(k)?'':'<small>next</small>'}</button>`).join('');
  root.innerHTML=`<header id="dkTop"><div class="dkBrand"><i></i>ATLAS<span>DESK</span></div>
    <nav id="dkNav" aria-label="Desk">${nav}</nav>
    <button type="button" id="dkEng" data-dkpane="engine" title="The engine files the Desk is reading, from engine-manifest.json">${dkPlate()}</button>
    <button type="button" id="dkBack" data-desk="close" title="Back to the Lens">Lens ▸</button></header>
    <main id="dkMain" tabindex="-1"></main><aside id="dkSide" hidden aria-label="Details"></aside>`;
  dkPaint(true)}
function dkPaint(full){const main=document.getElementById('dkMain');if(!main)return;if(DK.st===2&&!DK.mst)dkMLoad();
  const eng=document.getElementById('dkEng');if(eng)eng.innerHTML=dkPlate();
  if(DK.st<0){main.innerHTML=`<div class="dkmsg"><h1>The engine's files could not be read</h1><p>The Desk shows only what the Atlas Engine publishes to <code>data/engine/</code>, and it starts from <code>engine-manifest.json</code>. That file was not found (${dkE(DK.err)}).</p><button type="button" class="dkbtn" data-dkretry>Try again</button></div>`;return}
  if(DK.st<2){main.innerHTML='<div class="dkmsg"><p class="k">Reading the engine</p></div>';return}
  if(!DKBUILT.has(DK.view)){const v=DKVIEWS.find(x=>x[0]===DK.view);
    main.innerHTML=`<div class="dkmsg"><p class="k">Next step</p><h1>${dkE(v[1])}</h1><p>${dkE(v[2])}</p><p class="dim">Not built yet. Today, Stockyard and Engine work now.</p><button type="button" class="dkbtn" data-dkview="today">Open Today</button> <button type="button" class="dkbtn" data-dkview="stockyard">Open Stockyard</button></div>`;dkSide();return}
  if(DK.view==='today'){if(DK.v2)dk2Today(main,full);else dkToday(main,full);dkSide();return}
  if(DK.view==='engine'){dkEngine(main,full);dkSide();return}
  if(DK.view==='v4'){dk4View(main,full);dkSide();return}
  main.dataset.v='stockyard';dkStock(main,full);dkSide()}

function dkStock(main,full){const m=DK.man,sc=dkScopes(),cur=sc.find(s=>s.id===DK.scope)||sc[0],V=dkView(),F=V.F,kind=cur?cur.kind:'area';
  // the frame (title, scopes, tools) is drawn once per scope, so typing in the search box keeps its place
  if(full||main.dataset.scope!==DK.scope||!document.getElementById('dkList')){main.dataset.scope=DK.scope;
    const sorts=DKSORTS[kind];if(!sorts.some(s=>s[0]===DK.sort))DK.sort='fwd';
    main.innerHTML=`<section class="dkhd"><div><p class="k">Atlas Desk · asset and inventory intelligence</p><h1>Stockyard</h1>
        <p class="lead">Every project the engine has scored, as the engine wrote it. The Desk sorts and filters; it calculates no score.</p></div>
      <p class="dkpub"><span>Published ${dkDate(m.published)}</span><span>Sales to ${dkDate(m.data_as_of)}</span>${m.rents_as_of?`<span>Rents to ${dkDate(m.rents_as_of)}</span>`:''}<span>Engine ${dkE(m.engine)}</span></p></section>
      <div class="dksc" role="group" aria-label="Area">${sc.map(s=>`<button type="button" data-dkscope="${dkE(s.id)}" aria-pressed="${s.id===DK.scope}">${dkE(s.label)}<small>${dkInt(s.rows)}</small>${s.kind==='fwd'?'<em>Forward list</em>':''}</button>`).join('')}</div>
      <div id="dkTiles" class="dktiles" role="group" aria-label="Timing"></div>
      <div class="dktools"><label class="dksrch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/></svg><input id="dkQ" type="search" autocomplete="off" placeholder="${kind==='fwd'?'Search a project or an area':'Search a project, a developer or a DLD number'}" aria-label="Search" value="${dkE(DK.q)}"></label>
        <label class="dksel"><span>Sort</span><select id="dkSort" aria-label="Sort">${sorts.map(([k,n])=>`<option value="${k}"${k===DK.sort?' selected':''}>${n}</option>`).join('')}</select></label>
        ${kind==='area'?`<button type="button" class="dktg" data-dktg="bbb" aria-pressed="${DK.bbb}" title="Only projects rated BBB or better">BBB or better</button>`:''}
        <button type="button" class="dktg" data-dktg="conf" aria-pressed="${DK.conf}" title="Only projects whose Forward score has 40% confidence or more">Confidence 40%+</button>
        <span class="dklang" role="group" aria-label="Language of the engine's verdicts"><button type="button" data-dklang="en" aria-pressed="${DK.lang==='en'}">EN</button><button type="button" data-dklang="ar" aria-pressed="${DK.lang==='ar'}" lang="ar">ع</button></span></div>
      <div id="dkTrack"></div><div id="dkList"></div>`}
  const tiles=document.getElementById('dkTiles'),list=document.getElementById('dkList'),track=document.getElementById('dkTrack');
  for(const b of main.querySelectorAll('[data-dktg]'))b.setAttribute('aria-pressed',String(!!DK[b.dataset.dktg]));
  for(const b of main.querySelectorAll('[data-dklang]'))b.setAttribute('aria-pressed',String(DK.lang===b.dataset.dklang));
  if(!F||F.st<2){tiles.innerHTML='';track.innerHTML='';
    list.innerHTML=F&&F.st<0?`<div class="dkmsg in"><h2>This file could not be used</h2><p><code>${dkE(DK.scope)}</code>: ${dkE(F.err)}. The Desk shows a file only when it matches the manifest.</p><button type="button" class="dkbtn" data-dkretry>Try again</button></div>`:'<div class="dkmsg in"><p class="k">Reading the engine</p></div>';return}
  const c=V.cnt,tl=[['Buy','buy','Buy'],['Hold','hold','Hold'],['Wait','wait','Wait'],['none','no',kind==='fwd'?'No call':'Not called']];
  tiles.innerHTML=tl.map(([k,cl,n])=>`<button type="button" class="dktile ${cl}" data-dktim="${k}" aria-pressed="${DK.tim===k}" title="${k==='none'?'Rows the engine has not given a Timing call':'Rows the engine calls '+n}: tap to filter"><span>${n}</span><b>${dkInt(c[k])}</b></button>`).join('')+
    `<p class="dkcnt"><b>${dkInt(V.rows.length)}</b> of ${dkInt(V.all.length)} ${kind==='fwd'?'projects':'keys'}<span>${dkE(cur.label)}${kind==='fwd'?' · Forward list':''}</span></p>`;
  track.innerHTML=dkTrack(V.key,cur.label);
  const hdr=kind==='area'?['Project','Rating','Timing','Forward','Market Atlas','Value today','In profit','Risk']:['Project','Timing','Forward','Likely range','Stage'];
  const shown=V.rows.slice(0,DK.n);
  list.innerHTML=V.rows.length?`<div class="dkth ${kind}" aria-hidden="true">${hdr.map((h,i)=>`<span class="c${i?'':' nm'}">${h}</span>`).join('')}</div>${shown.map(r=>dkRow(r,kind)).join('')}${V.rows.length>shown.length?`<button type="button" class="dkmore" data-dkmore>Show ${Math.min(60,V.rows.length-shown.length)} more · ${dkInt(V.rows.length-shown.length)} left</button>`:''}
      <p class="dkfoot">${dkE((F.atlas&&F.atlas.disclaimer)||'Atlas Ratings are opinions built from data, not investment advice.')} Read from <code>${dkE(DK.scope)}</code>, checked against the manifest by ${F.sum==='checksum'?'checksum':'size'}.</p>`
    :`<div class="dkmsg in"><h2>Nothing matches</h2><p>No ${kind==='fwd'?'project':'key'} in ${dkE(cur.label)} fits these filters.</p><button type="button" class="dkbtn" data-dkclear>Clear the filters</button></div>`}

// ---- the side panel: one project's full engine card, or the engine's files ----
function dkLine(l,v,tip){return `<div class="ln"${tip?` title="${dkE(tip)}"`:''}><span>${l}</span><b>${v}</b></div>`}
function dkRange(p){if(!dkHas(p.forward_low_pct)||!dkHas(p.forward_high_pct)||!dkHas(p.forward_vs_area_pct))return '';
  const lo=Math.min(p.forward_low_pct,0,p.forward_vs_area_pct),hi=Math.max(p.forward_high_pct,0,p.forward_vs_area_pct),pad=(hi-lo)*.14||1,a=lo-pad,b=hi+pad,X=v=>(8+(v-a)/(b-a)*284).toFixed(1);
  return `<svg class="dkrg" viewBox="0 0 300 46" role="img" aria-label="Likely range against its area over 12 months: ${dkPts(p.forward_low_pct)} to ${dkPts(p.forward_high_pct)}, expected ${dkPts(p.forward_vs_area_pct)}"><line class="ax" x1="8" x2="292" y1="20" y2="20"/><rect class="bd" x="${X(p.forward_low_pct)}" y="13" width="${(X(p.forward_high_pct)-X(p.forward_low_pct)).toFixed(1)}" height="14" rx="2"/><line class="z" x1="${X(0)}" x2="${X(0)}" y1="6" y2="34"/><circle class="ex" cx="${X(p.forward_vs_area_pct)}" cy="20" r="4.5"/><text x="${X(p.forward_low_pct)}" y="43" text-anchor="middle">${dkPts(p.forward_low_pct).replace(' pts','')}</text><text x="${X(p.forward_high_pct)}" y="43" text-anchor="middle">${dkPts(p.forward_high_pct).replace(' pts','')}</text><text class="zt" x="${X(0)}" y="5" text-anchor="middle">its area</text></svg>`}
function dkDeals(p){const k=['A','B','C','D','E'],n=k.map(x=>+p['cs_rating_'+x]||0),t=n.reduce((a,b)=>a+b,0);if(!t)return '';
  return `<div class="dkae" role="img" aria-label="Deals by grade: ${k.map((x,i)=>`${x} ${n[i]}`).join(', ')}">${k.map((x,i)=>n[i]?`<i class="g${x}" style="flex:${n[i]}" title="Grade ${x}: ${dkInt(n[i])} deals"></i>`:'').join('')}</div><p class="dkael">${k.map((x,i)=>`<span class="g${x}">${x} <b>${dkInt(n[i])}</b></span>`).join('')}</p>`}
function dkPart(l,v,c,ex){const s=dkSc(v,c);return `<div class="pt"><span>${l}</span>${s.st==='none'?'<b class="na">—</b>':s.st==='pd'?'<b class="na">pending</b>':`<b class="${s.st==='lo'?'lo':''}">${s.v.toFixed(1)}</b>`}${dkHas(c)?dkCf(c):''}${ex?`<em>${dkE(ex)}</em>`:''}</div>`}
function dkCard(r,F){const p=r.p,kind=F.kind,ar=DK.lang==='ar',fd=F.fields||{},tip=k=>fd[k]||'';
  const vd=dkVerdict(p),sec=(t,b)=>b?`<section><h3>${t}</h3>${b}</section>`:'';
  const fsc=dkSc(p.forward_score,p.forward_conf_pct);
  const fwd=fsc.st==='none'?`<p class="dim">The engine has no Forward score for this ${kind==='area'?'key':'project'}${kind==='area'?': it needs enough recent sales':''}.</p>`:
    `<div class="big"><b class="${fsc.st==='lo'?'lo':''}">${fsc.v==null?'pending':fsc.v.toFixed(1)}</b><span>Forward score, 0–10${dkHas(p.forward_conf_pct)?' · '+dkCf(p.forward_conf_pct):''}</span></div>${dkRange(p)}
     ${dkLine('Expected against its area',dkPts(p.forward_vs_area_pct),tip('forward_vs_area_pct'))}${dkLine('Likely range',`${dkPts(p.forward_low_pct).replace(' pts','')} to ${dkPts(p.forward_high_pct)}`,tip('forward_low_pct / forward_high_pct'))}${dkLine('Its area, last 12 months',dkPct(p.area_trend_12m_pct),tip('area_trend_12m_pct'))}
     ${p.path_stage?dkLine('Stage',dkE(p.path_stage),tip('path_stage')):''}${dkHas(p.path_next_12m_pct)?dkLine('Usual next year at this stage',dkPts(p.path_next_12m_pct)+' vs area',tip('path_next_12m_pct')):''}${dkHas(p.path_vs_usual_pts)?dkLine('Against its usual path',dkPts(p.path_vs_usual_pts),tip('path_vs_usual_pts')):''}
     ${p.forward_reasons?`<h4>Why</h4><ul>${String(p.forward_reasons).split(/;\s*/).filter(Boolean).map(x=>`<li>${dkE(x)}</li>`).join('')}</ul>`:''}
     ${p.lookalike_projects?`<h4>Look-alike projects${dkHas(p.lookalike_beat_area_pct)?` · ${Math.round(p.lookalike_beat_area_pct)}% beat their area`:''}</h4><ul>${String(p.lookalike_projects).split(/;\s*/).filter(Boolean).map(x=>`<li>${dkE(x)}</li>`).join('')}</ul>`:''}`;
  const vsc=dkSc(p.cs_value_now_aed_sqm,p.cs_value_conf_pct);
  const val=kind!=='area'||!dkHas(p.cs_deals)?'':`<div class="big"><b class="${vsc.st==='lo'?'lo':''}">${vsc.v==null?'pending':dkInt(dkFt(vsc.v))}</b><span>Value today, AED/ft²${dkHas(p.cs_value_conf_pct)?' · '+dkCf(p.cs_value_conf_pct):''}</span></div>
     ${dkHas(p.cs_launch_aed_sqm)?dkLine('At launch'+(p.cs_launch_date?', '+dkDate(p.cs_launch_date):''),dkInt(dkFt(p.cs_launch_aed_sqm))+' AED/ft²'):''}${dkHas(p.cs_value_increase_x)?dkLine('Value since launch',`×${dkNum(p.cs_value_increase_x,2)} (${dkPct(p.cs_value_increase_pct)})`,tip('cs_value_increase_pct')):''}${dkHas(p.cs_area_median_change_same_years_pct)?dkLine('Its area over the same years',dkPct(p.cs_area_median_change_same_years_pct),tip('cs_area_median_change_same_years_pct')):''}
     ${dkLine('Deals',dkInt(p.cs_deals),tip('cs_deals'))}${dkLine('Worth more today than they cost',dkHas(p.cs_successful_pct)?Math.round(p.cs_successful_pct)+'%':'—',tip('cs_successful_pct'))}${dkHas(p.cs_median_roi_pct)?dkLine('Median return',`${dkPct(p.cs_median_roi_pct)}${dkHas(p.cs_median_annual_pct)?' · '+dkPct(p.cs_median_annual_pct)+' a year':''}`,tip('cs_median_roi_pct')):''}
     ${dkHas(p.cs_recent_paid_vs_fair_pct)?dkLine('Recent buyers paid',dkPct(p.cs_recent_paid_vs_fair_pct)+' vs the fair price',tip('cs_recent_paid_vs_fair_pct')):''}${dkHas(p.cs_recent_sales_6m)?dkLine('Sales, last 6 months',dkInt(p.cs_recent_sales_6m)):''}${dkHas(p.cs_resales_ready)?dkLine('Ready resales',dkInt(p.cs_resales_ready)+(dkHas(p.cs_resales_ready_12m)?` · ${dkInt(p.cs_resales_ready_12m)} in 12 months`:''),tip('cs_resales_ready')):''}
     ${dkHas(p.cs_best_deal_multiple)?dkLine('Best deal',`×${dkNum(p.cs_best_deal_multiple,2)}${p.cs_best_deal_date?' · '+dkDate(p.cs_best_deal_date):''}`):''}<h4>Deals by grade</h4>${dkDeals(p)}`;
  const atl=kind!=='area'||(!dkHas(p.market_atlas)&&!dkHas(p.asset))?'':`<div class="pts">${dkPart('Market Atlas',p.market_atlas,p.market_atlas_conf_pct)}${dkPart('Asset',p.asset,p.asset_conf_pct)}${dkPart('Pulse',p.pulse,p.pulse_conf_pct,p.pulse_zone)}${dkPart('Alpha',p.alpha,p.alpha_conf_pct)}${dkPart('Gravity',p.gravity,p.gravity_conf_pct)}</div>
     ${DK.acc&&DK.acc.gravity?`<p class="dim sm">Gravity: ${dkE(DK.acc.gravity.status)} in its test; ${dkE(DK.acc.gravity.note||'')}.</p>`:''}`;
  const rsk=kind!=='area'||!p.risk?'':`<p><span class="dkrk ${dkRiskCl(p.risk)}">${dkE(p.risk)} risk</span></p>${p.risk_note?`<p class="dim">${dkE(p.risk_note)}</p>`:''}${p.rating_capped?`<p class="dim">Rating: ${dkE(p.rating_capped)}.</p>`:''}`;
  const dev=kind!=='area'||!p.developer_name?'':`${dkLine('Developer',dkE(p.developer_name))}${p.developer_registered?dkLine('Registered',dkDate(p.developer_registered)):''}${p.developer_licence_expiry?dkLine('Licence to',dkDate(p.developer_licence_expiry)):''}`;
  const nt=ar&&p.note_ar?p.note_ar:p.note_en||p.note_ar,nar=(ar&&p.note_ar)||!p.note_en;
  const note=nt?`<p class="dknote"${nar?' lang="ar" dir="rtl"':''} id="dkNote">${dkE(nt)}</p><button type="button" class="dkbtn sm" data-dkcopy>Copy the note</button>`:'';
  return `<header><div><p class="k">${kind==='area'?dkE((F.atlas&&F.atlas.area)||''):'Dubai · Forward list'}</p><h2>${dkE(r.name)}</h2>
      <p class="sb">${[kind==='area'&&p.developer_name?dkLogo(dkDevOf(p.dld_project_no),p.developer_name)+dkE(p.developer_name):'',p.area_l?`<span class="cap">${dkE(p.area_l)}</span>`:'',p.dld_project_no?'DLD project '+dkE(p.dld_project_no):''].filter(Boolean).join(' · ')}</p></div>
      <div class="hx">${p.verdict_ar||p.note_ar?`<span class="dklang" role="group" aria-label="Language of the engine's verdict and note"><button type="button" data-dklang="en" aria-pressed="${!ar}">EN</button><button type="button" data-dklang="ar" aria-pressed="${ar}" lang="ar">ع</button></span>`:''}<button type="button" class="x" data-dkx aria-label="Close">×</button></div></header>
    ${dkGallery(p.dld_project_no)}<div class="chips">${kind==='area'?dkBadge(p):''}${dkChip(p)}${p.timing_basis?`<span class="dim sm">${p.timing_basis==='rule'?'by rule':'learned'}${p.timing_rule&&p.timing_rule!==p.timing?`; the rule alone says ${dkE(p.timing_rule)}`:''}</span>`:''}</div>
    ${vd?`<p class="dkvl">${vd}</p>`:!p.rating&&p.notes?`<p class="dkvl no">${dkE(p.notes)}</p>`:''}
    ${sec('The next 12 months',fwd)}${sec('Value and deals',val)}${sec('Market Atlas and its parts',atl)}${sec('Risk',rsk)}${sec('Developer',dev)}${sec('The engine\'s note',note)}
    <footer><p>${[kind==='area'?'Key '+dkE(r.id):'',p.basis?'Basis: '+dkE(p.basis):'','Data to '+dkDate(p.data_as_of||DK.man.data_as_of),'Engine '+dkE(p.engine_version||DK.man.engine)].filter(Boolean).join(' · ')}</p>
      ${p.rating&&p.notes?`<p>${dkE(p.notes)}</p>`:''}<p>${dkE(p.rating_note||(F.atlas&&F.atlas.disclaimer)||'Atlas Ratings are opinions built from data, not investment advice.')}</p></footer>`}
function dkEngPane(){const m=DK.man;if(!m)return '';
  return `<header><div><p class="k">Atlas Engine</p><h2>What the Desk is reading</h2><p class="sb">From <code>engine-manifest.json</code>. The Desk takes every date and version from this file.</p></div><button type="button" class="x" data-dkx aria-label="Close">×</button></header>
    <section>${dkLine('Engine',dkE(m.engine))}${dkLine('Sales data to',dkDate(m.data_as_of))}${m.rents_as_of?dkLine('Rents to',dkDate(m.rents_as_of)):''}${dkLine('Published',dkDate(m.published))}${m.sales_source?dkLine('Sales source',dkE(m.sales_source)):''}</section>
    <section><h3>Files</h3>${m.files.map(f=>{const s=DK.files[f.file];return `<div class="fl"><b>${dkE(f.file)}</b><span>${[f.area,dkHas(f.rows)?dkInt(f.rows)+' rows':'',dkInt(f.bytes/1024)+' KB'].filter(Boolean).map(dkE).join(' · ')}</span><em class="${s&&s.st===2?'ok':s&&s.st<0?'bad':''}">${s&&s.st===2?`matches the manifest (${s.sum})`:s&&s.st<0?dkE(s.err):s&&s.st===1?'reading':'not opened yet'}</em></div>`}).join('')}</section>
    ${DK.acc?`<section><h3>How the engine did in its own tests</h3>${[['Forward score',DK.acc.forward],['Timing',DK.acc.timing],['Fair price',DK.acc.fair_price],['Rating',DK.acc.rating],['Gravity',DK.acc.gravity]].filter(x=>x[1]).map(([n,a])=>`<div class="fl"><b>${n}</b><span>${dkE(a.measure||'')}</span><em class="${a.status==='ok'?'ok':'bad'}">${a.status==='ok'?'passed':dkE(a.status||'')}${a.note?' · '+dkE(a.note):''}</em></div>`).join('')}<p class="dim sm">Report of ${dkDate(DK.acc.report)}, written by the engine. The Desk shows it as written.</p></section>`:''}
    <footer><p>${dkE(m.note||'')}</p></footer>`}
function dkSide(){const side=document.getElementById('dkSide'),root=document.getElementById('desk');if(!side)return;
  let html='';
  if(DK.pane==='engine')html=dkEngPane();
  else if(DK.pane&&DK.pane.indexOf('cmp:')===0)html=dkCmpPane(DK.pane.slice(4));
  else if(DK.sel&&DK.view==='v4')html=dk4Card(DK.sel);
  else if(DK.sel&&DK.view==='stockyard'){const F=DK.files[DK.scope],r=F&&F.st===2&&F.rows.find(x=>x.id===DK.sel);if(r)html=dkCard(r,F)}
  else if(DK.sel&&DK.selF){const F=DK.files[DK.selF],hd=t=>`<header><div><p class="k">Atlas Engine</p><h2>${t}</h2><p class="sb"><code>${dkE(DK.selF)}</code></p></div><button type="button" class="x" data-dkx aria-label="Close">×</button></header>`;
    // a card opened from Today: its map file (or the Forward list) is read, and checked, the first time it is needed
    if(F&&F.st===2){const r=F.rows.find(x=>x.id===DK.sel);html=r?dkCard(r,F):hd('No engine card')+'<p class="dim">This project is not in that file, so the Desk has no card for it.</p>'}
    else html=F&&F.st<0?hd('No engine card')+`<p class="dim">The file could not be used: ${dkE(F.err)}.</p>`:hd('Reading the engine')}
  side.hidden=!html;root.classList.toggle('side',!!html);if(html){const y=side.dataset.k===(DK.pane||DK.sel)?side.scrollTop:0;side.innerHTML=html;side.dataset.k=DK.pane||DK.sel;side.scrollTop=y}
  for(const b of document.querySelectorAll('#dk4List .dkrow')){const on=b.dataset.dk4row===DK.sel&&!DK.pane;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))}
  for(const b of document.querySelectorAll('#dkList .dkrow')){const on=b.dataset.dkrow===DK.sel&&!DK.pane;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))}
  for(const b of document.querySelectorAll('#dkMain [data-dkcard]')){const on=!DK.pane&&!!DK.sel&&b.dataset.dkcard===DK.selF+'|'+DK.sel;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))}}

// ---- opening, closing, and the page's events ----
function dkOpen(){const root=document.getElementById('desk');if(!root||DK.on)return;DK.on=true;root.hidden=false;document.body.classList.add('desk');
  for(const b of document.querySelectorAll('[data-desk="open"]'))b.setAttribute('aria-pressed','true');
  dkRender();dkLoad();try{root.focus({preventScroll:true})}catch(e){}}
function dkClose(){const root=document.getElementById('desk');if(!root||!DK.on)return;DK.on=false;root.hidden=true;document.body.classList.remove('desk');
  for(const b of document.querySelectorAll('[data-desk="open"]'))b.setAttribute('aria-pressed','false')}
function dkClick(e){e.stopPropagation();const c=s=>e.target.closest&&e.target.closest(s);let el;
  if(DK.v2&&dk2Click(c))return;
  if(c('[data-desk]')){dkClose();return}
  if(el=c('[data-dkx]')){DK.pane='';DK.sel='';dkSide();return}
  if(dkCaseClick(c))return;
  if(dkEgClick(c))return;
  if(dk4Click(c))return;
  if(dkMClick(c))return;
  if(el=c('[data-dkcopy]')){const t=(document.getElementById('dkNote')||{}).textContent||'';const done=()=>{el.textContent='Copied';setTimeout(()=>{el.textContent='Copy the note'},1600)};
    try{navigator.clipboard.writeText(t).then(done,()=>{})}catch(x){}return}
  if(el=c('[data-dkpane]')){DK.pane=DK.pane===el.dataset.dkpane?'':el.dataset.dkpane;dkSide();return}
  if(el=c('[data-dkview]')){DK.view=el.dataset.dkview;DK.pane='';DK.sel='';DK.selF='';dkRender();return}
  if(el=c('[data-dkretry]')){if(DK.st<0){DK.st=0;dkRender();dkLoad()}else if(DK.view==='today'){const F=DK.files['engine-today.json'];if(F)F.st=0;dkPaint();dkLoadToday()}else if(DK.view==='engine'){const F=DK.files['engine-graph.json'];if(F)F.st=0;dkPaint()}else if(DK.view==='v4'){const F=DK.files['engine-v4.json'];if(F)F.st=0;dkPaint()}else{const F=DK.files[DK.scope];if(F)F.st=0;dkPaint();dkLoadScope(DK.scope)}return}
  // Today: the day, the kind of change, the area, the measure and month of the sales chart, the Forward list
  if(el=c('[data-dkday]')){DK.day=el.dataset.dkday;DK.tk='';DK.fx=`[data-dkday="${DK.day}"]`;if(DK.view!=='today'){DK.view='today';DK.sel='';DK.pane='';dkRender()}else dkPaint(true);const m=document.getElementById('dkMain');if(m)m.scrollTop=0;return}
  if(el=c('[data-dktk]')){DK.tk=DK.tk===el.dataset.dktk?'':el.dataset.dktk;DK.fx=`[data-dktk="${DK.tk}"]`;dkPaint();return}
  if(el=c('[data-dkta]')){DK.ta=el.dataset.dkta;DK.fx=`[data-dkta="${DK.ta.replace(/["\\]/g,'\\$&')}"]`;dkPaint();return}
  if(el=c('[data-dkym]')){DK.ym=el.dataset.dkym;DK.fx=`[data-dkym="${DK.ym}"]`;dkPaint();return}
  if(el=c('[data-dkymo]')){DK.ymo=+el.dataset.dkymo;DK.fx=`[data-dkymo="${DK.ymo}"]`;dkPaint();return}
  if(el=c('[data-dkfl]')){DK.fl=el.dataset.dkfl;DK.fx=`[data-dkfl="${DK.fl}"]`;dkPaint();return}
  if(el=c('[data-dkps]')){DK.ps=el.dataset.dkps;DK.fx=`[data-dkps="${DK.ps}"]`;dkPaint();return}
  if(el=c('[data-dkpa]')){DK.pa=!DK.pa;DK.fx='[data-dkpa]';dkPaint();return}
  if(el=c('[data-dkov]')){DK.ov=el.dataset.dkov;DK.oa=false;DK.fx=`[data-dkov="${DK.ov}"]`;dkPaint();return}
  if(el=c('[data-dkol]')){DK.ol=el.dataset.dkol;DK.oa=false;DK.fx=`[data-dkol="${DK.ol}"]`;dkPaint();return}
  if(el=c('[data-dkoa]')){DK.oa=!DK.oa;DK.fx='[data-dkoa]';dkPaint();return}
  if(el=c('[data-dkgo]')){const f=el.dataset.dkgo;DK.view='stockyard';DK.scope=f;dkStore('scope',f);DK.sel='';DK.selF='';DK.pane='';DK.tim='';DK.q='';DK.n=60;dkRender();dkLoadScope(f);return}
  if(el=c('[data-dkcard]')){const i=el.dataset.dkcard.indexOf('|'),f=el.dataset.dkcard.slice(0,i),id=el.dataset.dkcard.slice(i+1);DK.pane='';
    if(DK.sel===id&&DK.selF===f)DK.sel='';else{DK.sel=id;DK.selF=f;dkLoadScope(f)}dkSide();return}
  if(el=c('[data-dkscope]')){DK.scope=el.dataset.dkscope;DK.sel='';DK.pane='';DK.tim='';DK.n=60;dkStore('scope',DK.scope);dkPaint(true);dkLoadScope(DK.scope);return}
  if(el=c('[data-dktim]')){DK.tim=DK.tim===el.dataset.dktim?'':el.dataset.dktim;DK.n=60;dkPaint();return}
  if(el=c('[data-dktg]')){DK[el.dataset.dktg]=!DK[el.dataset.dktg];DK.n=60;dkPaint();return}
  if(el=c('[data-dklang]')){DK.lang=el.dataset.dklang;dkStore('lang',DK.lang);dkPaint();return}
  if(el=c('[data-dkclear]')){DK.q='';DK.tim='';DK.bbb=false;DK.conf=false;DK.n=60;dkPaint(true);return}
  if(el=c('[data-dkmore]')){DK.n+=60;dkPaint();return}
  if(el=c('[data-dkrow]')){DK.pane='';DK.sel=DK.sel===el.dataset.dkrow?'':el.dataset.dkrow;dkSide();return}
}
function dkInit(){
  if(document.getElementById('desk'))return;
  const st=document.createElement('style');st.id='dkCss';st.textContent=DKCSS+DKTCSS+DKCCSS+DKECSS+DK4CSS+DKKCSS+DKMCSS+DK2CSS;   // DKKCSS (desk-kit.js): the Lens Visual Kit, last
  if(!document.querySelector('link[data-dkfont]')){const fl=document.createElement('link');fl.rel='stylesheet';fl.dataset.dkfont='1';fl.href='https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;600;700&display=swap';document.head.append(fl)}document.head.append(st);
  const root=document.createElement('div');root.id='desk';root.hidden=true;root.tabIndex=-1;root.setAttribute('role','region');root.setAttribute('aria-label','Atlas Desk');document.body.append(root);
  const lg=dkStore('lang');if(lg==='ar'||lg==='en')DK.lang=lg;
  // the mood switch gains a fifth button, after the Lens's four, only with ?desk in the address (the Desk is behind ?desk on the
  // live site, as Bones was behind ?bones): everyone else sees the Lens unchanged
  if(/[?&]desk\b/.test(location.search))for(const g of document.querySelectorAll('.v2mood')){const ms=g.querySelectorAll('[data-v2mood]'),last=ms[ms.length-1];if(!last||g.querySelector('[data-desk]'))continue;
    const b=document.createElement('button');b.type='button';b.dataset.desk='open';b.setAttribute('aria-pressed','false');b.title='Desk: run the agency (Today, HQ, Stockyard, Integration Market)';b.textContent='Desk';last.after(b)}
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-desk="open"]');if(b){if(DK.on)dkClose();else dkOpen()}});
  root.addEventListener('click',dkClick);
  root.addEventListener('mouseover',dkEgHover);root.addEventListener('focusin',dkEgHover);
  root.addEventListener('input',e=>{if(e.target.id==='dk2Q'){DK.q2=e.target.value;DK.c2=undefined;if(DK.view!=='today'){DK.view='today';dkRender();const q=document.getElementById('dk2Q');if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length)}}else dkPaint()}else if(e.target.id==='dkQ'){DK.q=e.target.value;DK.n=60;dkPaint()}else if(e.target.id==='dk4Q'){DK.q4=e.target.value;DK.n4=60;dkPaint()}});
  root.addEventListener('change',e=>{if(e.target.id==='dkSort'){DK.sort=e.target.value;DK.n=60;dkPaint()}else if(e.target.id==='dk4Sort'){DK.s4=e.target.value;DK.n4=60;dkPaint()}});
  // while the Desk is open the Lens underneath must not hear the wheel, touches or keys
  for(const t of ['wheel','touchstart','touchmove','touchend','pointerdown','pointermove','pointerup','mousedown','dblclick','contextmenu','keyup'])root.addEventListener(t,e=>e.stopPropagation(),{passive:true});
  addEventListener('keydown',e=>{if(!DK.on)return;e.stopImmediatePropagation();
    const eg=(e.key==='Enter'||e.key===' ')&&e.target&&e.target.closest&&e.target.closest('g[data-dkeng]');
    if(eg){e.preventDefault();dkEgClick(s=>eg.closest(s))}
    else if(e.key==='Escape'){if(DK.pane||DK.sel){DK.pane='';DK.sel='';dkSide()}else if(DK.view==='engine'&&DK.ew){dkEgClick(s=>s==='[data-dkew]'?{dataset:{dkew:''}}:null)}else if(DK.view==='engine'&&DK.eng){DK.eng='';dkPaint(true)}}
    // Today: 1, 2, 3 for Yesterday, Today, Tomorrow (not while typing)
    else if(DK.view==='today'&&/^[123]$/.test(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!(e.target&&e.target.closest&&e.target.closest('input,select,textarea'))){
      DK.day=DKDAYS[+e.key-1][0];DK.tk='';dkPaint(true);const m=document.getElementById('dkMain');if(m)m.scrollTop=0}},true);
  // ?desk opens the Desk on Today; ?desk=stockyard (or another part) opens that part
  const mv=/[?&]desk=([a-z0-9]+)/.exec(location.search);if(mv&&DKVIEWS.some(v=>v[0]===mv[1]))DK.view=mv[1];
  const me=/[?&]eng=([a-z_]+)/.exec(location.search);if(me)DK.eng=me[1];   // ?desk=engine&eng=life opens a layer's page
  const mw=/[?&]why=([^&]+)/.exec(location.search),wv=mw?decodeURIComponent(mw[1].replace(/\+/g,' ')):'';if(/^[abp]:./.test(wv))DK.ew=wv;   // ?desk=engine&why=b:<key> opens why this score
  // Desk v2: the map follows the window; the header clock ticks
  let rz=0;addEventListener('resize',()=>{if(!DK.on||!DK.v2)return;clearTimeout(rz);rz=setTimeout(()=>{if(DK.view==='today')dkPaint();dk2MapFit()},180)});
  setInterval(()=>{const k=document.getElementById('dk2Clk');if(k&&DK.on)k.textContent=dk2Clock()},30000);
  if(/[?&]desk\b/.test(location.search))dkOpen();
}

// ---- the look: the Lens's own (LOOK.md): dark glass, IBM Plex, the lock cyan, mono labels; pink is for DEMO tags only ----
const DKCSS=`
#desk{position:fixed;inset:0;z-index:400;display:flex;flex-direction:column;background:rgba(3,7,13,.92);-webkit-backdrop-filter:blur(26px) saturate(150%);backdrop-filter:blur(26px) saturate(150%);color:var(--ink);font:14px/1.45 "IBM Plex Sans",system-ui,-apple-system,"Segoe UI",sans-serif;outline:none;
  --dkc:#38e1ff;--dkl:#9fb6c8;--dkn:#6f8aa0;--dke:rgba(150,205,255,.16);--dke2:rgba(150,205,255,.3);--dkp:rgba(9,20,34,.66);--dkv:#a78bfa;--dkbuy:#9ff0ff;--dkwait:#ff8a7f}
#desk[hidden]{display:none}
#desk *{box-sizing:border-box}
:where(#desk) button{font:inherit;color:inherit;cursor:pointer;background:none;border:0;padding:0;text-align:left}
#desk code{font:500 .86em "IBM Plex Mono",monospace;color:var(--dkl)}
#desk .k{margin:0;font:500 10.5px/1.2 "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:var(--dkn)}
#desk .dim{color:var(--dkl)}#desk .sm{font-size:12px}#desk .cap{text-transform:capitalize}
#dkTop{flex:none;display:flex;align-items:center;gap:12px;height:56px;padding:0 18px;border-bottom:1px solid var(--dke);background:rgba(4,10,19,.6)}
.dkBrand{display:flex;align-items:center;gap:9px;height:36px;padding:0 12px;border:1px solid var(--dke);border-radius:6px;background:rgba(5,10,19,.5);font:600 13px/1 "IBM Plex Sans",sans-serif;letter-spacing:.26em;white-space:nowrap}
.dkBrand i{width:9px;height:9px;border:1.5px solid var(--lock);transform:rotate(45deg)}
.dkBrand span{font:500 10.5px "IBM Plex Mono",monospace;letter-spacing:.18em;color:var(--lock)}
#dkNav{display:flex;align-items:center;min-width:0;overflow-x:auto;scrollbar-width:none}
#dkNav::-webkit-scrollbar{display:none}
#dkNav button{flex:none;height:34px;padding:0 14px;border:1px solid rgba(110,210,255,.25);background:rgba(6,16,28,.9);color:var(--dkl);font:600 11.5px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap}
#dkNav button+button{border-left:0}
#dkNav button:hover{color:#fff}
#dkNav button[aria-pressed="true"]{background:linear-gradient(180deg,rgba(56,225,255,.32),rgba(56,225,255,.12)),rgba(6,16,28,.95);border-color:var(--dkc);color:#f2fbff;box-shadow:0 0 12px rgba(56,225,255,.35)}
#dkNav button small{margin-left:7px;font:500 8.5px "IBM Plex Mono",monospace;letter-spacing:.12em;color:var(--dkn)}
#dkEng{margin-left:auto;display:flex;align-items:center;gap:0;height:34px;padding:0 4px;border:1px solid var(--dke);border-radius:4px;font:500 10px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--dkl);white-space:nowrap}
#dkEng span{padding:0 9px}#dkEng span+span{border-left:1px solid var(--dke)}#dkEng .bad{color:var(--dkwait)}
#dkNav{flex:0 1 auto}#dkEng,#dkBack{flex:none}
#dkEng:hover{border-color:var(--dke2);color:#fff}
#dkBack{flex:none;height:34px;padding:0 13px;border:1px solid rgba(110,210,255,.25);border-radius:4px;font:600 11.5px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--dkl);white-space:nowrap}
#dkBack:hover{color:#fff;border-color:var(--dkc)}
#dkMain{flex:1;min-height:0;overflow:auto;padding:22px 26px 40px;outline:none;scrollbar-color:rgba(150,205,255,.25) transparent}
#desk.side #dkMain{margin-right:460px}
.dkhd{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin-bottom:18px}
.dkhd h1{margin:6px 0 4px;font:700 30px/1 Rajdhani,"IBM Plex Sans",sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#f2fbff;text-shadow:0 0 14px rgba(56,225,255,.4)}
.dkhd .lead{margin:0;max-width:62ch;color:var(--dkl)}
.dkpub{flex:none;margin:0;display:grid;gap:3px;text-align:right;font:500 10px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--dkn)}
.dkpub span:nth-child(2){color:var(--ink)}
.dksc{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
.dksc button{display:flex;align-items:center;gap:8px;height:38px;padding:0 14px;border:1px solid var(--dke);border-radius:6px;background:var(--dkp);font:600 13px "IBM Plex Sans",sans-serif;color:var(--dkl)}
.dksc button small{font:500 11px "IBM Plex Mono",monospace;color:var(--dkn)}
.dksc button em{font:500 9px "IBM Plex Mono",monospace;font-style:normal;letter-spacing:.12em;text-transform:uppercase;color:var(--dkv)}
.dksc button:hover{border-color:var(--dke2);color:#fff}
.dksc button[aria-pressed="true"]{border-color:var(--dkc);color:#f2fbff;background:linear-gradient(180deg,rgba(56,225,255,.16),rgba(56,225,255,.04)),var(--dkp)}
.dksc button[aria-pressed="true"] small{color:var(--dkc)}
.dktiles{display:grid;grid-template-columns:repeat(4,minmax(0,150px)) 1fr;gap:10px;align-items:stretch;margin-bottom:14px}
.dktile{display:block;padding:10px 13px 9px;border:1px solid var(--dke);border-left:3px solid var(--tc,var(--dkn));border-radius:6px;background:var(--dkp)}
.dktile span{display:block;font:600 10px "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:var(--tc,var(--dkl))}
.dktile b{display:block;margin-top:3px;font:700 30px/1 Rajdhani,"IBM Plex Mono",monospace;color:#f2fbff}
.dktile.buy{--tc:var(--dkbuy)}.dktile.hold{--tc:#b6c2d1}.dktile.wait{--tc:var(--dkwait)}.dktile.no{border-left-style:dashed}
.dktile:hover{border-color:var(--dke2)}
.dktile[aria-pressed="true"]{border-color:var(--tc,var(--dkc));box-shadow:0 0 0 1px var(--tc,var(--dkc)) inset,0 0 14px rgba(56,225,255,.14)}
.dkcnt{margin:0;align-self:end;justify-self:end;text-align:right;font:500 12px "IBM Plex Mono",monospace;color:var(--dkl)}
.dkcnt b{font:700 20px Rajdhani,"IBM Plex Mono",monospace;color:#f2fbff}
.dkcnt span{display:block;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--dkn)}
.dktools{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px}
.dksrch{flex:1 1 280px;max-width:440px;display:flex;align-items:center;gap:8px;height:36px;padding:0 11px;border:1px solid var(--dke);border-radius:4px;background:rgba(6,16,28,.7)}
.dksrch:focus-within{border-color:var(--dkc)}
.dksrch svg{flex:none;width:15px;height:15px;fill:none;stroke:var(--dkn);stroke-width:2}
.dksrch input{flex:1;min-width:0;height:100%;border:0;outline:0;background:none;color:var(--ink);font:400 13.5px "IBM Plex Sans",sans-serif}
.dksrch input::placeholder{color:var(--dkn)}
.dksel{display:flex;align-items:center;gap:8px;height:36px;padding:0 4px 0 11px;border:1px solid var(--dke);border-radius:4px;background:rgba(6,16,28,.7)}
.dksel span{font:500 10px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--dkn)}
.dksel select{height:30px;border:0;outline:0;background:transparent;color:var(--ink);font:600 12.5px "IBM Plex Sans",sans-serif;cursor:pointer}
.dksel select option{background:#07111d;color:#e8f3fb}
.dktg{height:36px;padding:0 12px;border:1px solid var(--dke);border-radius:4px;background:rgba(6,16,28,.7);font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--dkl);white-space:nowrap}
.dktg:hover{color:#fff;border-color:var(--dke2)}
.dktg[aria-pressed="true"]{border-color:var(--dkc);color:#f2fbff;background:rgba(56,225,255,.14)}
.dklang{margin-left:auto;display:flex}
.dklang button{width:38px;height:36px;border:1px solid var(--dke);background:rgba(6,16,28,.7);text-align:center!important;font:600 11px "IBM Plex Mono",monospace;color:var(--dkl)}
.dklang button+button{border-left:0}
.dklang button[lang=ar]{font:600 15px "IBM Plex Sans Arabic","IBM Plex Sans",sans-serif}
.dklang button[aria-pressed="true"]{border-color:var(--dkc);color:#f2fbff;background:rgba(56,225,255,.14)}
.dktr{margin:0 0 12px;padding:7px 10px;border-left:2px solid rgba(139,92,246,.7);background:rgba(139,92,246,.07);font:400 12.5px/1.45 "IBM Plex Sans",sans-serif;color:#c9d6e2}
.dktr b{font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:#c4b5fd;margin-right:5px}
.dktr span{display:block;margin-top:2px;font:500 9.5px "IBM Plex Mono",monospace;letter-spacing:.06em;color:#7f93a6}
.dkth,.dkrow{display:grid;gap:0 14px;align-items:center;width:100%;padding:0 14px}
.dkth.area,.dkrow.area{grid-template-columns:minmax(230px,2.4fr) 86px 128px minmax(120px,1fr) minmax(104px,.8fr) minmax(128px,1fr) minmax(92px,.8fr) 78px}
.dkth.fwd,.dkrow.fwd{grid-template-columns:minmax(260px,2.4fr) 128px minmax(140px,1fr) minmax(160px,1fr) minmax(150px,1.1fr)}
.dkth{position:sticky;top:-22px;z-index:2;height:34px;border:1px solid var(--dke);border-radius:6px 6px 0 0;background:rgba(7,16,28,.96);font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--dkn)}
.dkrow{min-height:62px;padding-top:9px;padding-bottom:9px;border:1px solid var(--dke);border-top:0;background:var(--dkp);position:relative}
.dkrow:hover{background:rgba(14,30,48,.8)}
.dkrow.sel{background:rgba(20,44,66,.85);box-shadow:inset 3px 0 0 var(--dkc)}
.dkrow:focus-visible{outline:2px solid var(--lock);outline-offset:-2px}
.dkrow .c{display:block;min-width:0;font:400 12px/1.35 "IBM Plex Sans",sans-serif;color:var(--dkl)}
.dkrow .c>b{display:block;font:600 16px/1.15 "IBM Plex Mono",monospace;font-variant-numeric:tabular-nums;color:#f2fbff}
.dkrow .c>b.lo{color:#c7d6e2}
.dkrow .c em{display:block;font-style:normal;font-size:11px;color:var(--dkn);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dkrow .nm>b{font:600 14.5px/1.25 "IBM Plex Sans",sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dkrow .nm .sb{display:block;font:500 10px/1.5 "IBM Plex Mono",monospace;letter-spacing:.05em;text-transform:uppercase;color:var(--dkn);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dkrow .st{font-size:12px;color:var(--dkl)}
.dkvd{display:block;margin-top:2px;font:400 12.5px/1.4 "IBM Plex Sans",sans-serif;color:#dbe7f1;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dkvd[lang=ar]{font:400 14px/1.6 "IBM Plex Sans Arabic","IBM Plex Sans",sans-serif;text-align:right}
.dkwhy{display:block;margin-top:2px;font-size:12px;color:var(--dkn);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dkna{font:500 11px "IBM Plex Mono",monospace;letter-spacing:.06em;color:var(--dkn)}
.dkc{font:500 10px "IBM Plex Mono",monospace;letter-spacing:.04em;color:var(--dkn);white-space:nowrap}
.dkc.lo{color:#c7d6e2;text-decoration:underline dashed rgba(199,214,226,.45);text-underline-offset:3px}
.dkr{position:relative;display:inline-flex;align-items:center;gap:4px;height:24px;min-width:38px;padding:0 8px;justify-content:center;border:1px solid rgba(150,205,255,.4);border-radius:3px;background:rgba(6,16,28,.8);font:600 12px "IBM Plex Mono",monospace;letter-spacing:.06em;color:#f2fbff;white-space:nowrap}
.dkr i{font-style:normal;font-size:8px;color:#c7d6e2}
.dkr.cap{border-color:var(--dkwait);box-shadow:inset 0 0 0 1px var(--dkwait)}
.dkr b{position:absolute;top:-3px;right:-3px;width:6px;height:6px;border-radius:50%;background:var(--dkwait)}
.dkr.nr{border-style:dashed;border-color:rgba(160,190,210,.4);color:var(--dkn);font-weight:500;font-size:10px;letter-spacing:.08em;text-transform:uppercase}
.dkt{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px;border:1px solid;font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;white-space:nowrap}
.dkt.buy{color:#04121c;background:var(--dkbuy);border-color:var(--dkbuy)}
.dkt.hold{color:#cbd5e1;border-color:rgba(148,163,184,.7);background:rgba(148,163,184,.12)}
.dkt.wait{color:#ffb4ac;border-color:rgba(255,138,127,.75);background:rgba(255,138,127,.12)}
.dkt.pd,.dkt.no{color:var(--dkn);border-style:dashed;border-color:rgba(160,190,210,.4)}
.dkt.lo{background:transparent!important}.dkt.buy.lo{color:var(--dkbuy);border-color:rgba(159,240,255,.6)}.dkt.l2{border-style:dashed;opacity:.72}
.dkt small{font-size:8px;letter-spacing:.06em;opacity:.85;text-transform:lowercase}
.dkrk{font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--dkl);white-space:nowrap}
.dkrk::before{content:"";display:inline-block;width:7px;height:7px;margin-right:6px;border-radius:50%;background:currentColor}
.dkrk.low{color:#8fb3a8}.dkrk.med{color:#e6cf8a}.dkrk.high{color:#ffb38a}.dkrk.sev{color:var(--dkwait)}
.dkmore{display:block;width:100%;height:42px;margin-top:8px;border:1px dashed var(--dke2)!important;border-radius:6px;text-align:center!important;font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--dkl)}
.dkmore:hover{color:#fff;border-color:var(--dkc)!important}
.dkfoot{margin:14px 2px 0;font-size:12px;color:var(--dkn)}
.dkmsg{max-width:60ch;margin:9vh auto 0;padding:26px 28px;border:1px solid var(--dke);border-radius:6px;background:var(--dkp)}
.dkmsg.in{margin:18px 0 0}
.dkmsg h1,.dkmsg h2{margin:8px 0 8px;font:700 24px/1.1 Rajdhani,"IBM Plex Sans",sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#f2fbff}
.dkmsg h2{font-size:18px}.dkmsg p{margin:0 0 10px;color:var(--dkl)}
.dkbtn{display:inline-flex;align-items:center;height:36px;margin-top:6px;padding:0 14px;border:1px solid var(--dkc)!important;border-radius:4px;background:rgba(56,225,255,.12)!important;font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:#f2fbff}
.dkbtn.sm{height:30px;padding:0 10px}
.dkbtn:hover{background:rgba(56,225,255,.22)!important}
#dkSide{position:absolute;z-index:6;top:56px;right:0;bottom:0;width:460px;overflow:auto;padding:18px 20px 30px;border-left:1px solid var(--dke2);background:#050d17;scrollbar-color:rgba(150,205,255,.25) transparent}
#dkSide header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
#dkSide h2{margin:5px 0 3px;font:600 20px/1.2 "IBM Plex Sans",sans-serif;color:#f2fbff}
#dkSide .sb{margin:0;font:500 10.5px/1.5 "IBM Plex Mono",monospace;letter-spacing:.05em;text-transform:uppercase;color:var(--dkn)}
#dkSide .sb code{text-transform:none}
#dkSide .hx{flex:none;display:flex;gap:8px}#dkSide .hx .dklang{margin:0}#dkSide .hx .dklang button{width:34px;height:34px}
#dkSide .x{flex:none;width:34px;height:34px;border:1px solid var(--dke);border-radius:4px;text-align:center!important;font:400 20px/1 "IBM Plex Sans",sans-serif;color:var(--dkl)}
#dkSide .x:hover{color:#fff;border-color:var(--dkc)}
#dkSide .chips{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0 0}
.dkvl{margin:12px 0 0;padding:9px 11px;border-left:2px solid var(--dkbuy);background:rgba(159,240,255,.06);font:500 13.5px/1.45 "IBM Plex Sans",sans-serif}
.dkvl .dkvd{margin:0;font:inherit;color:#eef6fb;display:block;-webkit-line-clamp:unset}
.dkvl .dkvd[lang=ar]{font:500 15.5px/1.75 "IBM Plex Sans Arabic","IBM Plex Sans",sans-serif}
.dkvl.no{border-left-color:var(--dkn);background:rgba(160,190,210,.06);color:var(--dkl);font-weight:400}
#dkSide section{margin-top:18px;padding-top:14px;border-top:1px solid var(--dke)}
#dkSide h3{margin:0 0 10px;font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:var(--dkc)}
#dkSide h4{margin:12px 0 5px;font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--dkn)}
#dkSide p{margin:0 0 8px}
#dkSide ul{margin:0;padding-left:17px;color:#d5e1eb;font-size:13px}#dkSide li{margin-bottom:3px}
#dkSide .big{display:flex;align-items:baseline;gap:10px;margin-bottom:8px}
#dkSide .big b{font:700 34px/1 Rajdhani,"IBM Plex Mono",monospace;color:#f2fbff}
#dkSide .big b.lo{color:#c7d6e2}
#dkSide .big span{font-size:12.5px;color:var(--dkl)}
#dkSide .ln{display:flex;justify-content:space-between;align-items:baseline;gap:14px;padding:5px 0;border-bottom:1px solid rgba(150,205,255,.07);font-size:13px}
#dkSide .ln span{color:var(--dkl)}
#dkSide .ln b{font:500 13px "IBM Plex Mono",monospace;font-variant-numeric:tabular-nums;color:#f2fbff;text-align:right}
.dkrg{display:block;width:100%;height:auto;margin:2px 0 8px}
.dkrg .ax{stroke:rgba(196,181,253,.25)}.dkrg .bd{fill:rgba(139,92,246,.32);stroke:#a78bfa}.dkrg .z{stroke:#e2e8f0;stroke-dasharray:2 2}.dkrg .ex{fill:#ede9fe}
.dkrg text{font:500 9px "IBM Plex Mono",monospace;fill:#c4b5fd}.dkrg .zt{fill:#94a3b8}
.dkae{display:flex;height:12px;gap:2px;margin:4px 0 6px}
.dkae i{display:block;min-width:3px;border-radius:1px}
.dkae .gA{background:#9ff0ff}.dkae .gB{background:#5fb9d6}.dkae .gC{background:#7f93a6}.dkae .gD{background:#c98a80}.dkae .gE{background:#ff8a7f}
.dkael{display:flex;gap:14px;margin:0;font:500 10.5px "IBM Plex Mono",monospace;color:var(--dkn)}
.dkael b{color:#f2fbff;font-weight:600}
#dkSide .pts{display:grid;grid-template-columns:1.4fr repeat(4,1fr);gap:8px;margin-bottom:8px}
#dkSide .pt{padding:8px 8px 7px;border:1px solid var(--dke);border-radius:4px;background:rgba(6,16,28,.6)}
#dkSide .pt:first-child{border-color:var(--dke2)}
#dkSide .pt span{display:block;font:600 8.5px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--dkn);white-space:nowrap}
#dkSide .pt>b{display:block;margin:3px 0 2px;font:700 21px/1 Rajdhani,"IBM Plex Mono",monospace;color:#f2fbff}
#dkSide .pt>b.lo{color:#c7d6e2}#dkSide .pt>b.na{font:500 10px "IBM Plex Mono",monospace;color:var(--dkn);line-height:21px}
#dkSide .pt .dkc{display:block;white-space:normal;font-size:9px}
#dkSide .pt em{display:block;margin-top:2px;font:500 9px "IBM Plex Mono",monospace;font-style:normal;letter-spacing:.08em;text-transform:uppercase;color:var(--dkl)}
.dknote{padding:9px 11px;border-left:2px solid rgba(56,225,255,.45);background:rgba(4,12,22,.55);font:400 13px/1.6 "IBM Plex Sans",sans-serif;color:#e8eef4;user-select:text;-webkit-user-select:text}
.dknote[lang=ar]{border-left:0;border-right:2px solid rgba(56,225,255,.45);text-align:right;font:400 15px/1.85 "IBM Plex Sans Arabic","IBM Plex Sans",sans-serif}
#dkSide .fl{padding:7px 0;border-bottom:1px solid rgba(150,205,255,.07)}
#dkSide .fl b{display:block;font:600 12.5px "IBM Plex Mono",monospace;color:#f2fbff;word-break:break-all}
#dkSide .fl span{display:block;font-size:12px;color:var(--dkl)}
#dkSide .fl em{display:block;font:500 10.5px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkn)}
#dkSide .fl em.ok{color:#8fe3c0}#dkSide .fl em.bad{color:var(--dkwait)}
#dkSide footer{margin-top:18px;padding-top:12px;border-top:1px solid var(--dke);font-size:11.5px;color:var(--dkn)}
#dkSide footer p{margin:0 0 5px}
@media (min-width:1440px) and (max-width:1799px){
  #desk.side .dkth.area,#desk.side .dkrow.area{grid-template-columns:minmax(200px,2.2fr) 80px 124px minmax(112px,1fr) minmax(120px,1fr) 70px}
  #desk.side .dkth.area .c:nth-child(5),#desk.side .dkrow.area .at,#desk.side .dkth.area .c:nth-child(7),#desk.side .dkrow.area .ds{display:none}
  #desk.side .dkth.fwd,#desk.side .dkrow.fwd{grid-template-columns:minmax(220px,2.2fr) 124px minmax(130px,1fr) minmax(150px,1fr)}
  #desk.side .dkth.fwd .c:nth-child(5),#desk.side .dkrow.fwd .st{display:none}}
@media (max-width:1439px){#desk.side #dkMain{margin-right:0}#dkSide{box-shadow:-24px 0 60px rgba(0,0,0,.55)}#dkEng .w{display:none}
  .dkth.area,.dkrow.area{grid-template-columns:minmax(210px,2.2fr) 80px 124px minmax(112px,1fr) minmax(96px,.8fr) minmax(120px,1fr) minmax(84px,.7fr) 70px}}
@media (max-width:1279px){#dkEng .v{display:none}#dkEng .v+span{border-left:0}}
@media (max-width:1179px){
  .dkth.area,.dkrow.area{grid-template-columns:minmax(200px,2.2fr) 80px 124px minmax(112px,1fr) minmax(120px,1fr) 70px}
  .dkth.area .c:nth-child(5),.dkrow.area .at,.dkth.area .c:nth-child(7),.dkrow.area .ds{display:none}
  .dkth.fwd,.dkrow.fwd{grid-template-columns:minmax(220px,2.2fr) 124px minmax(130px,1fr) minmax(150px,1fr)}
  .dkth.fwd .c:nth-child(5),.dkrow.fwd .st{display:none}}
@media (max-width:899px){
  #dkTop{flex-wrap:wrap;height:auto;padding:8px 10px;gap:8px}
  .dkBrand{height:32px;padding:0 9px;font-size:11px}
  #dkEng{order:2;margin-left:auto;height:32px;font-size:8.5px;letter-spacing:.08em}#dkEng span{padding:0 6px}
  #dkBack{order:3;height:32px;padding:0 10px}
  #dkNav{order:4;flex:1 0 100%}
  #dkNav button{height:36px;padding:0 12px;font-size:10.5px;letter-spacing:.1em}
  #dkMain{padding:14px 12px 34px}
  .dkhd{display:block;margin-bottom:12px}.dkhd h1{font-size:24px}.dkpub{display:none}
  .dksc{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-right:-12px;padding-right:12px}.dksc::-webkit-scrollbar{display:none}
  .dksc button{flex:none;height:36px;padding:0 11px;font-size:12.5px;white-space:nowrap}
  .dktiles{grid-template-columns:repeat(4,1fr);gap:6px}
  .dktile{padding:8px 8px 7px}.dktile span{font-size:8.5px;letter-spacing:.1em}.dktile b{font-size:24px}
  .dkcnt{grid-column:1/-1;justify-self:start;text-align:left}
  .dklang{margin-left:0}
  .dkth{display:none}
  .dkrow.area,.dkrow.fwd{grid-template-columns:1fr 1fr;gap:8px 12px;padding:12px;border-top:1px solid var(--dke);border-radius:6px;margin-bottom:8px}
  .dkrow .nm{grid-column:1/-1}
  .dkrow .nm>b{white-space:normal}
  .dkrow.area .at,.dkrow.area .ds,.dkrow.fwd .st{display:block}
  .dkrow .c:not(.nm)::before{content:attr(data-l);display:block;margin-bottom:3px;font:600 8.5px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--dkn)}
  #dkSide{position:fixed;inset:0;width:auto;top:0;z-index:6;padding:14px 14px 30px;border-left:0}
  #dkSide .pts{grid-template-columns:repeat(3,1fr)}
}
@media (prefers-reduced-motion:no-preference){.dkrow,.dktile,.dksc button,#dkNav button{transition:background-color .14s,border-color .14s,color .14s}}
`;
try{dkInit()}catch(e){try{console.warn('Atlas Desk did not start',e)}catch(x){}}
