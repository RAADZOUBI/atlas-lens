// ---------- Atlas Desk · Today.ai cases for the demo agency (branch `desk`, 9 Dec 2026) ----------
// Raed, 9 Dec 2026: agency cases (deals, follow-ups, matches) in the Today feed, as DEMO data.
// data/desk/demo-agency.json is a made-up agency (team, buyers, clients, deals, tasks, meetings, log). Its dates are days from
// the day the Desk is opened, so the demo never goes stale. Every deal points at a real engine project.
// Today.ai here is a set of rules (dkCases): they join the demo records with the engine's map files and engine-today.json, compare
// dates and count records. Engine values are shown as the engine wrote them, never changed; a buyer's matches are the engine's Buy
// calls that pass the buyer's brief, in the engine's Forward order. No live AI call yet: the wording is fixed text.
// What the user does to a case (done, snooze, assign, approve) is kept in this browser only (localStorage 'atlasDesk.cases').
// Loaded before desk-today.js and desk.js (build.py).

const DKDEMOF='data/desk/demo-agency.json';
const DKRA=[['a:deals','Deals','deals'],['a:match','Matches','match'],['a:task','Follow-ups','task'],['a:meet','Meetings','meet']];
const DKSTG={enquiry:'Enquiry',viewing:'Viewing',offer:'Offer',reservation:'Reservation',spa:'SPA signed',closed:'Closed'};
const DKSTN={enquiry:'enquiry',viewing:'viewing',offer:'offer',reservation:'reservation',spa:'signed SPA',closed:'sale'};
const DKLIVE=['enquiry','viewing','offer','reservation','spa'];
const DKCI={deals:'<path d="M4 7h16v12H4zM9 7V5h6v2"/>',match:'<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
  task:'<path d="M4 5h16v11H9l-5 4z"/>',meet:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  ho:'<path d="M4 20V9l8-5 8 5v11M9 20v-6h6v6"/>',log:'<path d="M5 12l5 5 9-10"/>'};
const dkCIco=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${DKCI[k]||''}</svg>`;
const dkDemoTag=(t)=>`<span class="dkdemo">${t||'DEMO'}</span>`;

// ---- days: the demo counts from today ----
function dkT0(){const d=new Date();d.setHours(0,0,0,0);return d}
function dkOn(off){const d=dkT0();d.setDate(d.getDate()+(+off||0));return d}
const dkIso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dkDay=off=>{const d=dkOn(off);return `${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()]} ${d.getDate()} ${DKMON[d.getMonth()]}`};
const dkAgo=n=>!dkHas(n)?'':n===0?'today':n===-1?'yesterday':n===1?'tomorrow':n<0?`${-n} days ago`:`in ${n} days`;
const dkAED=v=>dkHas(v)?'AED '+Number(v).toLocaleString('en-US'):'—';
const dkPl=(n,one,many)=>`${dkInt(n)} ${n===1?one:many}`;

// ---- the demo file: read like any other file, but it is not the engine's, so no manifest; it must say it is demo ----
function dkLoadDemo(){if(DK.dst===1||DK.dst===2)return;DK.dst=1;DK.derr='';
  (async()=>{let last='not found';
    for(const base of DKSRC){try{const r=await fetch(base+DKDEMOF,{cache:'no-cache'});if(!r.ok){last=`not found (${r.status})`;continue}
        const t=await r.text();if(/^\s*</.test(t)){last='the server answered with a page, not the file';continue}
        const d=JSON.parse(t);if(d.demo!==true||!Array.isArray(d.deals)||!Array.isArray(d.team))throw new Error('it is not marked as demo data');
        d._base=base;DK.demo=d;DK.dst=2;dkPaint();return}catch(e){last=String(e.message||e)}}
    DK.dst=-1;DK.derr=last.slice(0,160);dkPaint()})()}
// the three map files: the cases need all of them (a buyer's brief can cover any area)
const dkMaps=()=>DK.man?DK.man.files.filter(f=>/-map\.geojson$/.test(f.file)):[];
const dkMapsSt=()=>dkMaps().map(m=>(DK.files[m.file]||{}).st||0);
function dkIx(){const out=[];for(const m of dkMaps()){const F=DK.files[m.file];if(!F||F.st!==2)continue;for(const r of F.rows)out.push({key:r.id,name:r.name,p:r.p,area:m.area,f:m.file,ll:r.ll||null})}return out}

// ---- a buyer's brief against the engine: a filter, not a score ----
function dkFits(br,x){const p=x.p,ft=dkFt(p.cs_value_now_aed_sqm),st=String(p.path_stage||'');
  return !!p.name&&(br.areas||[]).includes(x.area)&&p.timing==='Buy'&&p.risk!=='Severe'&&p.risk!=='High'&&ft!=null&&ft<=br.max_aed_ft2
    &&(!br.min_rating||dkRk(p.rating)<=dkRk(br.min_rating))&&(br.stage==='ready'?/^handed over/.test(st):br.stage==='off-plan'?/^off-plan/.test(st):true)}
// the engine's own order: Forward score where it is shown (20%+ confidence), then name
// one row per DLD project: a project's buildings carry the same engine values, and a buyer buys a project
const dkOneEach=xs=>{const seen=new Set();return xs.filter(x=>{const k=x.p.dld_project_no||x.key;if(seen.has(k))return false;seen.add(k);return true})};
const dkFwdOrd=(a,b)=>{const x=dkSc(a.p.forward_score,a.p.forward_conf_pct).v,y=dkSc(b.p.forward_score,b.p.forward_conf_pct).v;return ((y==null?-1:y)-(x==null?-1:x))||String(a.name).localeCompare(String(b.name))};

// ---- Today.ai: the rules ----
function dkCases(){const A=DK.demo,td=DK.td;if(!A||!td||dkMapsSt().some(s=>s!==2))return null;
  const ix=dkIx(),byKey=new Map(ix.map(x=>[x.key,x])),T=td.today||{},items=T.items||[];
  const chg=new Map(items.map(i=>[i.engine_building_key,i])),newBuy=new Set(items.filter(i=>i.kind==='new_buy').map(i=>i.engine_building_key));
  const hos=new Map(((td.tomorrow||{}).handovers_engine_areas||[]).filter(h=>h.engine_building_key).map(h=>[h.engine_building_key,h]));
  const team=Object.fromEntries(A.team.map(t=>[t.id,t])),buy=Object.fromEntries((A.buyers||[]).map(b=>[b.id,b])),deals=Object.fromEntries(A.deals.map(d=>[d.id,d]));
  const who=d=>d&&d.buyer&&buy[d.buyer]?buy[d.buyer].name:(d&&d.client)||'A client';
  const pn=k=>{const x=byKey.get(k);return x?x.name:'a project'};
  const L=[],add=c=>{c.x=c.key?byKey.get(c.key)||null:null;if(c.area==null)c.area=c.x?c.x.area:'';L.push(c)};
  // 1. a live deal on a project whose engine call just moved against it
  for(const d of A.deals){if(!DKLIVE.includes(d.stage))continue;const i=chg.get(d.project);if(!i||!['newly_severe','buy_dropped','rating_down'].includes(i.kind))continue;
    const b=buy[d.buyer]||null,alts=b?dkOneEach(ix.filter(x=>x.key!==d.project&&dkFits(b.brief,x)).sort(dkFwdOrd)):[];
    const tt=i.kind==='newly_severe'?`${pn(d.project)} moved to Severe risk with ${who(d)}'s ${DKSTN[d.stage]} on it`:
      i.kind==='buy_dropped'?`${pn(d.project)} lost its Buy call while ${who(d)}'s ${DKSTN[d.stage]} is open`:`${pn(d.project)}'s rating went down while ${who(d)}'s ${DKSTN[d.stage]} is open`;
    add({id:'risk:'+d.id,type:'risk',ring:'a:deals',day:'today',pri:1,key:d.project,deal:d,ch:i,buyer:b,alts,tt})}
  // 2. a task past its day
  for(const t of A.tasks||[]){if(dkHas(t.done_on)||!(t.due<0))continue;const d=deals[t.deal]||null;
    add({id:'task:'+t.id,type:'task',ring:'a:task',day:'today',pri:2,task:t,deal:d,key:d?d.project:null,tt:t.title})}
  // 3. a buyer who is looking, and the engine's Buy calls that fit the brief (first when one of them is a new Buy call)
  for(const b of A.buyers||[]){if(!b.looking)continue;const m=dkOneEach(ix.filter(x=>dkFits(b.brief,x)).sort(dkFwdOrd));if(!m.length)continue;
    const nb=m.filter(x=>newBuy.has(x.key)),ar=(b.brief.areas||[]);
    add({id:'match:'+b.id,type:'match',ring:'a:match',day:'today',pri:nb.length?3:7,buyer:b,m,nb,key:null,area:ar.length===1?ar[0]:'',
      tt:nb.length?`${dkPl(nb.length,'project that just became Buy fits','projects that just became Buy fit')} ${b.name}'s brief`:`${dkPl(m.length,'project fits','projects fit')} ${b.name}'s brief`})}
  // 4. a meeting today or tomorrow, with its pack
  for(const mt of A.meetings||[]){if(mt.kind==='Team'||!(mt.day===0||mt.day===1))continue;const b=buy[mt.buyer]||null;
    add({id:'meet:'+mt.id,type:'meet',ring:'a:meet',day:mt.day===0?'today':'tomorrow',pri:4,meet:mt,key:mt.project,buyer:b,deal:A.deals.find(d=>d.project===mt.project&&d.buyer===mt.buyer)||null,
      tt:`${mt.time} · ${mt.title}: ${mt.project?pn(mt.project):''}${b?' with '+b.name:''}`})}
  // 5. a live deal with no contact for a week or more
  for(const d of A.deals){if(!['viewing','offer','reservation'].includes(d.stage)||!(d.last_activity<=-7)||L.some(c=>c.deal===d&&c.type==='risk'))continue;
    add({id:'stall:'+d.id,type:'stall',ring:'a:deals',day:'today',pri:5,deal:d,key:d.project,buyer:buy[d.buyer]||null,tt:`${who(d)}'s ${DKSTN[d.stage]} at ${pn(d.project)}: no contact for ${-d.last_activity} days`})}
  // 6. a task due today or tomorrow
  for(const t of A.tasks||[]){if(dkHas(t.done_on)||!(t.due===0||t.due===1))continue;const d=deals[t.deal]||null;
    add({id:'task:'+t.id,type:'task',ring:'a:task',day:t.due===0?'today':'tomorrow',pri:6,task:t,deal:d,key:d?d.project:null,tt:t.title})}
  // 8. a client whose project has a filed handover ahead: the engine's progress, risk and chance of a late handover
  for(const d of A.deals){const h=hos.get(d.project);if(!h||!['reservation','spa'].includes(d.stage))continue;
    add({id:'ho:'+d.id,type:'ho',ring:'a:deals',day:'tomorrow',pri:2,deal:d,key:d.project,ho:h,buyer:buy[d.buyer]||null,tt:`${who(d)}'s home at ${pn(d.project)}: handover filed for ${dkDate(h.filed_handover)}`})}
  return {L,team,buy,deals,who,pn,byKey}}

// ---- what the user did to a case (this browser only) ----
function dkCS(){if(!DK.cs){try{DK.cs=JSON.parse(dkStore('cases')||'{}')||{}}catch(e){DK.cs={}}}return DK.cs}
function dkCSave(){dkStore('cases',JSON.stringify(DK.cs||{}));DK.cv=(DK.cv||0)+1}
function dkSt(id){const s=dkCS()[id],t=dkIso(dkT0());if(!s)return {open:true};if(s.st==='done')return {done:true,on:s.on,ap:s.ap,to:s.to};
  if(s.st==='snz'&&s.until>t)return {snz:true,until:s.until,to:s.to};return {open:true,to:s.to}}
const dkOpenC=day=>DK.cz?DK.cz.L.filter(c=>c.day===day&&dkSt(c.id).open).sort((a,b)=>a.pri-b.pri||a.id.localeCompare(b.id)):[];
function dkPace(){const A=DK.demo,t=dkT0();if(!A)return null;const n=A.deals.filter(d=>['reservation','spa','closed'].includes(d.stage)&&dkHas(d.reserved_on)&&(x=>x.getMonth()===t.getMonth()&&x.getFullYear()===t.getFullYear())(dkOn(d.reserved_on))).length;
  const end=new Date(t.getFullYear(),t.getMonth()+1,0);return {n,of:(A.target||{}).month_reservations,left:Math.round((end-t)/864e5),month:['January','February','March','April','May','June','July','August','September','October','November','December'][t.getMonth()]}}

// ---- parts of a case ----
function dkEng(x,o){o=o||{};if(!x)return '<div class="dkeng"><p class="lb">Atlas Engine</p><p class="dknt">This project is not in the engine\'s map files.</p></div>';const p=x.p,ft=dkFt(p.cs_value_now_aed_sqm);
  return `<div class="dkeng"><p class="lb">Atlas Engine</p><button type="button" class="hd" data-dkcard="${dkE(x.f+'|'+x.key)}" aria-pressed="false">${dkThumb(p.dld_project_no,x.name)}<b>${dkE(x.name)}</b><span class="sb">${dkE(x.area)}${p.dld_project_no?' · DLD '+dkE(p.dld_project_no):''}${p.path_stage?' · '+dkE(p.path_stage):''}</span></button>
    <div class="cp">${dkBadge(p)}${dkChip(p)}<span class="fx">Forward ${dkVal(p.forward_score,p.forward_conf_pct,v=>v.toFixed(1))}</span>${ft!=null?`<span class="fx">${dkInt(ft)} AED/ft²</span>`:''}${dkHas(p.cs_successful_pct)?`<span class="fx">${dkW(p.cs_successful_pct)}% of ${dkInt(p.cs_deals)} deals in profit</span>`:''}${p.risk?`<span class="dkrk ${dkRiskCl(p.risk)}">${dkE(p.risk)} risk</span>`:''}</div>
    ${dkVerdict(p)}${o.note&&p.risk_note?`<p class="dknt">${dkE(p.risk_note)}</p>`:''}</div>`}
function dkDealL(d,Z){if(!d)return '';const a=Z.team[d.agent];
  return `<p class="dkdl">${dkDemoTag()}<b>${dkAv((DK.cz&&DK.cz.buy[d.buyer])||null,'lg')}${dkE(Z.who(d))}</b><span>${dkE(d.unit||'')}</span><span>${dkAED(d.price_aed)}</span><span class="stg">${dkE(DKSTG[d.stage]||d.stage)}</span>${a?`<span>${dkAv(a)}${dkE(a.name)}</span>`:''}<span>last contact ${dkAgo(d.last_activity)}</span></p>`}
function dkBriefL(b){if(!b)return '';const r=b.brief||{};
  return `<p class="dkdl">${dkDemoTag()}<b>${dkAv(b,'lg')}${dkE(b.name)}</b><span>${dkE(b.kind||'')}</span><span>${dkE(r.beds||'')}</span><span>${dkE((r.areas||[]).join(', '))}</span><span>${r.stage==='ready'?'Ready':r.stage==='off-plan'?'Off-plan':'Ready or off-plan'}</span><span>up to ${dkInt(r.max_aed_ft2)} AED/ft²</span>${r.min_rating?`<span>${dkE(r.min_rating)} or better</span>`:''}${r.note?`<span class="q">“${dkE(r.note)}”</span>`:''}</p>`}
function dkMrow(x,isNew){const p=x.p,ft=dkFt(p.cs_value_now_aed_sqm);
  return `<button type="button" class="dkit" data-dkcard="${dkE(x.f+'|'+x.key)}" aria-pressed="false"><span class="nm">${dkThumb(p.dld_project_no,x.name)}<b>${dkE(x.name)}</b><span class="sb">${dkE(x.area)}${p.path_stage?' · '+dkE(p.path_stage):''}</span>${dkVerdict(p)}</span>
    <span class="ch">${dkBadge(p)}${dkChip(p)}${isNew?'<span class="dknew">New Buy</span>':''}</span><span class="ma"><span>${ft!=null?dkInt(ft)+' AED/ft²':'Forward'}</span>${dkVal(p.forward_score,p.forward_conf_pct,v=>v.toFixed(1))}${dkCf(p.forward_conf_pct)}</span></button>`}
function dkDraft(t){return t?`<div class="dkdraft"><p class="lb">Draft · not sent</p><p>${dkE(t)}</p></div>`:''}
function dkActs(c,prim){const s=dkSt(c.id),Z=DK.cz,to=s.to&&Z.team[s.to];
  return `<div class="dkacts">${prim||''}<button type="button" class="dkbtn sm gh" data-dkasg="${dkE(c.id)}" aria-expanded="${DK.asg===c.id}">${to?'Reassign':'Assign'}</button><button type="button" class="dkbtn sm gh" data-dksnz="${dkE(c.id)}">Snooze to tomorrow</button></div>
    ${to?`<p class="dkto">Assigned to <b>${dkE(to.name)}</b> · ${dkE(to.role)}</p>`:''}
    ${DK.asg===c.id?`<div class="dkchips dkasgm" role="group" aria-label="Assign to">${Z.L&&DK.demo.team.map(t=>`<button type="button" data-dkasgto="${dkE(c.id+'|'+t.id)}" aria-pressed="${s.to===t.id}">${dkE(t.name)} <i>${dkE(t.role)}</i></button>`).join('')}</div>`:''}`}
const dkDoneB=(c,label)=>`<button type="button" class="dkbtn sm" data-dkdone="${dkE(c.id)}">${label||'Mark done'}</button>`;
const dkApprB=(c)=>`<button type="button" class="dkbtn sm" data-dkapprove="${dkE(c.id)}">Approve and send</button>`;
function dkCPost(c,o){const Z=DK.cz,s=dkSt(c.id),kind={risk:'Deal at risk',stall:'Deal gone quiet',task:'Follow-up',match:'Match',meet:'Meeting prep',ho:'Handover ahead'}[c.type];
  const ic={risk:'deals',stall:'deals',task:'task',match:'match',meet:'meet',ho:'ho'}[c.type];
  return dkPost({cls:'ag',ico:dkCIco(ic),av:'a'+ic,who:`Today.ai · ${kind}`,when:o.when||'',tag:dkDemoTag(),title:dkE(c.tt),body:o.body,foot:o.foot,id:'dkc-'+c.id.replace(/[^\w-]/g,'-')})}

// ---- one case ----
function dkCase(c){const Z=DK.cz,d=c.deal;
  if(c.type==='risk'){const i=c.ch,b=c.buyer,fn=i.kind==='buy_dropped'?dkTb:i.kind==='newly_severe'?dkKb:dkRb;
    return dkCPost(c,{when:`Engine change · ${dkDate((DK.td.today||{}).compared_with)} → ${dkDate(DK.man.data_as_of)}`,
      body:`<p class="dkcl">The engine moved it ${fn(i.was)}<i class="ar">→</i>${fn(i.now)} between ${dkDate((DK.td.today||{}).compared_with)} and ${dkDate(DK.man.data_as_of)}.</p>${dkDealL(d,Z)}${dkEng(c.x,{note:true})}
        ${b?(c.alts.length?`<p class="dkgl">Engine Buy calls that fit ${dkE(b.name)}'s brief</p><div class="dkits">${c.alts.slice(0,2).map(x=>dkMrow(x,false)).join('')}</div>`:`<p class="dknt">No other engine Buy call fits ${dkE(b.name)}'s brief.</p>`):''}`,
      foot:dkActs(c,dkDoneB(c,`Called ${Z.who(d).split(' ')[0]}`)+(c.alts&&c.alts.length?`<button type="button" class="dkbtn sm gh" data-dkcmp="${dkE(c.id)}">Compare</button>`:''))})}
  if(c.type==='task'){const t=c.task,a=Z.team[t.owner];
    return dkCPost(c,{when:`${t.due<0?`Due ${dkDay(t.due)} · ${dkPl(-t.due,'day','days')} late`:`Due ${dkAgo(t.due)}, ${dkDay(t.due)}`}${a?' · '+dkE(a.name):''}`,
      body:`${dkDealL(d,Z)}${dkDraft(t.draft)}${c.x?`<p class="dkgl">The project</p>${dkEng(c.x)}`:''}`,foot:dkActs(c,t.draft?dkApprB(c):dkDoneB(c))})}
  if(c.type==='match'){const show=[...c.nb,...c.m.filter(x=>!c.nb.includes(x))].slice(0,3),nbs=new Set(c.nb.map(x=>x.key));
    return dkCPost(c,{when:`Buyer matching · ${dkE((c.buyer.brief.areas||[]).join(', '))}`,
      body:`${dkBriefL(c.buyer)}<p class="dkgl">The engine's Buy calls that fit, in its Forward order${c.nb.length?', new Buy calls first':''}</p><div class="dkits">${show.map(x=>dkMrow(x,nbs.has(x.key))).join('')}</div>
        ${c.m.length>show.length?`<p class="dknt">${dkPl(c.m.length-show.length,'more fits','more fit')} the brief.</p>`:''}`,
      foot:dkActs(c,`<button type="button" class="dkbtn sm" data-dkcmp="${dkE(c.id)}">Compare ${Math.min(3,show.length)}</button>`+dkDoneB(c,'Sent to the buyer'))})}
  if(c.type==='meet'){const m=c.meet,a=Z.team[m.agent],p=c.x&&c.x.p;
    const pts=p?[dkHas(p.cs_successful_pct)?`${dkW(p.cs_successful_pct)}% of ${dkInt(p.cs_deals)} past deals here are in profit.`:'',
      dkHas(p.cs_recent_paid_vs_fair_pct)?`Recent buyers paid ${dkPW(p.cs_recent_paid_vs_fair_pct)} against the engine's fair price.`:'',
      dkSc(p.forward_score,p.forward_conf_pct).v!=null&&dkHas(p.forward_low_pct)?`Next 12 months against its area: ${dkPts(p.forward_low_pct)} to ${dkPts(p.forward_high_pct)}, expected ${dkPts(p.forward_vs_area_pct)}${(p.forward_conf_pct||0)<40?' (low confidence)':''}.`:'',
      p.risk_note?`Risk: ${p.risk_note}.`:''].filter(Boolean):[];
    return dkCPost(c,{when:`${dkE(m.kind)} · ${dkDay(m.day)} ${dkE(m.time)}${a?' · '+dkE(a.name):''}`,
      body:`${dkBriefL(c.buyer)}${dkDealL(d,Z)}${dkEng(c.x)}${pts.length?`<p class="dkgl">From the engine, for the conversation</p><ul class="dkpts">${pts.map(t=>`<li>${dkE(t)}</li>`).join('')}</ul>`:''}`,
      foot:dkActs(c,dkDoneB(c,m.day===0?'Mark held':'Pack ready'))})}
  if(c.type==='stall'){const first=Z.who(d).split(' ')[0];
    return dkCPost(c,{when:`Pipeline · next step: ${dkE(d.next_step||'—')}${dkHas(d.next_due)?', '+(d.next_due<0?'was due '+dkAgo(d.next_due):'due '+dkAgo(d.next_due)):''}`,
      body:`${dkDealL(d,Z)}${dkEng(c.x)}${dkDraft(`Hi ${first}, I wanted to check in on the ${String(d.unit||'home').split(',')[0].toLowerCase()} at ${Z.pn(d.project)}. Happy to answer any questions, or set up a call this week.`)}`,
      foot:dkActs(c,dkApprB(c))})}
  if(c.type==='ho'){const h=c.ho,pc=dkHas(h.progress_pct)?Math.max(0,Math.min(100,+h.progress_pct)):null;
    return dkCPost(c,{when:`Handover · filed for ${dkDate(h.filed_handover)}`,
      body:`${dkDealL(d,Z)}<div class="dkeng"><p class="lb">Atlas Engine · filed handovers</p><div class="dkhob">${pc==null?'<span class="dkna">no progress reading</span>':`<span class="bar"><i style="width:${pc}%"></i></span><em>${dkW(h.progress_pct)}% built${h.progress_date?' · '+dkDate(h.progress_date):''}</em>`}</div>
        <div class="cp">${dkKb(h.risk)}${dkHas(h.late_handover_chance_pct)?`<span class="fx">${dkW(h.late_handover_chance_pct)}% chance of a late handover</span>`:''}</div>${c.x&&c.x.p.risk_note?`<p class="dknt">${dkE(c.x.p.risk_note)}</p>`:''}
        ${c.x?`<button type="button" class="dkbtn sm gh" data-dkcard="${dkE(c.x.f+'|'+c.x.key)}" aria-pressed="false">Open the engine card</button>`:''}</div>`,
      foot:dkActs(c,dkDoneB(c,'Client updated'))})}
  return ''}

// ---- what the feed and the rail show ----
function dkAgWait(){if(DK.dst<0)return dkPost({cls:'ag',ico:dkCIco('deals'),av:'adeals',who:'Today.ai',tag:dkDemoTag(),title:'The demo agency could not be read',body:`<p class="dknt"><code>${DKDEMOF}</code>: ${dkE(DK.derr)}.</p><button type="button" class="dkbtn sm" data-dkdemoretry>Try again</button>`});
  const bad=dkMaps().filter(m=>(DK.files[m.file]||{}).st<0);if(bad.length)return dkPost({cls:'ag',ico:dkCIco('deals'),av:'adeals',who:'Today.ai',tag:dkDemoTag(),title:'The agency cases need the engine\'s map files',body:`<p class="dknt">${bad.map(m=>`<code>${dkE(m.file)}</code>: ${dkE(DK.files[m.file].err)}`).join('<br>')}</p>`});
  return '<div class="dkmsg in sm"><p class="k">Today.ai is reading the agency\'s records</p></div>'}
function dkAgFeed(day){if(!DK.cz)return dkAgWait();const ok=c=>!DK.ta||!c.area||c.area===DK.ta;
  let out=dkOpenC(day).filter(c=>ok(c)&&(!DK.tk||DK.tk===c.ring)).map(dkCase).join('');
  if(day==='today'){const dn=DK.cz.L.filter(c=>{const s=dkSt(c.id);return s.done&&s.on===dkIso(dkT0())});
    if(dn.length&&!DK.tk)out+=dkPost({cls:'ag dn',ico:dkCIco('log'),av:'alog',who:'Today.ai · Done today',tag:dkDemoTag(),title:dkPl(dn.length,'case closed today','cases closed today'),
      body:`<div class="dkdn">${dn.map(c=>`<div class="dkdn1"><span>${dkE(c.tt)}${dkSt(c.id).ap?' <em>Approved. DEMO: nothing was sent.</em>':''}</span><button type="button" class="dkbtn sm gh" data-dkundo="${dkE(c.id)}">Undo</button></div>`).join('')}</div>`})}
  if(day==='tomorrow'){const sz=DK.cz.L.filter(c=>dkSt(c.id).snz);
    if(sz.length)out+=dkPost({cls:'ag',ico:dkCIco('log'),av:'alog',who:'Today.ai · Snoozed',tag:dkDemoTag(),title:dkPl(sz.length,'case snoozed to tomorrow','cases snoozed to tomorrow'),
      body:`<div class="dkdn">${sz.map(c=>`<div class="dkdn1"><span>${dkE(c.tt)}</span><button type="button" class="dkbtn sm gh" data-dkundo="${dkE(c.id)}">Bring back today</button></div>`).join('')}</div>`})}
  return out}
// yesterday at the agency: from the demo records (reservations, meetings, tasks, log) and the cases closed in this browser
function dkRecap(){if(!DK.cz)return dkAgWait();const A=DK.demo,Z=DK.cz,y=dkIso(dkOn(-1)),R=[];const tn=id=>(Z.team[id]||{}).name||'';
  for(const d of A.deals)if(d.reserved_on===-1)R.push(['deals',`${tn(d.agent)} signed a reservation: ${Z.who(d)} at ${Z.pn(d.project)}, ${dkAED(d.price_aed)}`]);
  for(const m of A.meetings||[])if(m.day===-1&&m.kind!=='Team')R.push(['meet',`${tn(m.agent)} held a ${m.kind.toLowerCase()} at ${Z.pn(m.project)}${m.buyer&&Z.buy[m.buyer]?' with '+Z.buy[m.buyer].name:''}`]);
  for(const t of A.tasks||[])if(t.done_on===-1)R.push(['task',`${tn(t.owner)}: ${t.title}`]);
  for(const g of A.log||[])if(g.day===-1)R.push(['log',`${tn(g.who)}: ${g.text}`]);
  for(const c of Z.L){const s=dkSt(c.id);if(s.done&&s.on===y)R.push(['log',`Closed in Today.ai: ${c.tt}`])}
  return dkPost({cls:'ag',ico:dkCIco('log'),av:'alog',who:`Today.ai · ${dkE(A.agency.name)}`,when:dkDay(-1),tag:dkDemoTag(),title:`${dkPl(R.length,'thing','things')} happened at ${dkE(A.agency.name)} yesterday`,
    body:R.length?`<ul class="dkrc">${R.map(([k,t])=>`<li><span class="ri a${k}">${dkCIco(k)}</span><span>${dkE(t)}</span></li>`).join('')}</ul>`:'<p class="dknt">Nothing was recorded yesterday.</p>'})}
// the agency's line in the brief
function dkAgBrief(day){if(!DK.cz)return '';const A=DK.demo,nm=dkE(A.agency.name);
  if(day==='today'){const L=dkOpenC('today'),n=r=>L.filter(c=>c.ring===r).length,P=dkPace();
    const parts=[[n('a:deals'),'on deals'],[n('a:match'),'buyer matches'],[n('a:task'),'follow-ups'],[n('a:meet'),'meetings to prepare']].filter(x=>x[0]).map(([k,t])=>`${dkInt(k)} ${t}`);
    return `For ${nm}, <b>${dkInt(L.length)}</b> ${L.length===1?'case needs':'cases need'} you today${parts.length?': '+parts.join(', '):''}.${P&&dkHas(P.of)?` Reservations this month: <b>${dkInt(P.n)}</b> of ${dkInt(P.of)}.`:''}`}
  if(day==='tomorrow'){const L=dkOpenC('tomorrow'),n=t=>L.filter(c=>c.type===t).length;
    return `Tomorrow at ${nm}: ${dkPl(n('meet'),'meeting','meetings')} with packs ready, ${dkPl(n('task'),'task','tasks')} due, and ${dkPl(n('ho'),'client','clients')} with a filed handover ahead.`}
  const A2=DK.demo;const r=A2.deals.filter(d=>d.reserved_on===-1).length,m=(A2.meetings||[]).filter(x=>x.day===-1&&x.kind!=='Team').length,t=(A2.tasks||[]).filter(x=>x.done_on===-1).length;
  return `Yesterday at ${nm}: ${dkPl(r,'reservation','reservations')} signed, ${dkPl(m,'meeting','meetings')} held, ${dkPl(t,'task','tasks')} done.`}
// the agency in the rail
function dkAgRail(){const A=DK.demo;if(!A||!DK.cz)return '';const P=dkPace(),T=DK.cz.team;
  const ag=(A.meetings||[]).filter(m=>m.day===0).sort((a,b)=>a.time.localeCompare(b.time));
  const st=['enquiry','viewing','offer','reservation','spa'].map(s=>[s,A.deals.filter(d=>d.stage===s).length]);
  return `<section class="dkrl ag"><h3>${dkE(A.agency.name)} ${dkDemoTag()}</h3>
    ${P&&dkHas(P.of)?`<div class="dkpace"><span>Reservations in ${P.month}</span><b>${dkInt(P.n)} <small>of ${dkInt(P.of)}</small></b><span class="bar"><i style="width:${Math.min(100,P.n/P.of*100).toFixed(1)}%"></i></span><em>${dkPl(P.left,'day','days')} left in ${P.month}</em></div>`:''}
    <h4>Today's agenda</h4>${ag.map(m=>`<div class="dkag1"><b>${dkE(m.time)}</b><span>${dkE(m.title)}${m.project&&DK.cz.byKey.get(m.project)?': '+dkE(DK.cz.pn(m.project)):''}${m.buyer&&DK.cz.buy[m.buyer]?' · '+dkE(DK.cz.buy[m.buyer].name):''}</span><em>${T[m.agent]?dkAv(T[m.agent]):''}${dkE((T[m.agent]||{}).name||'')}</em></div>`).join('')||'<p class="dknt">Nothing booked.</p>'}
    <h4>Pipeline</h4><div class="dkstg">${st.map(([s,n])=>`<span><b>${dkInt(n)}</b>${dkE(DKSTG[s])}</span>`).join('')}</div>
    <p class="dknt">Made-up agency: its people, buyers, deals and tasks are not real. The projects and every engine value are. What you do to a case is kept in this browser only.</p>
    <button type="button" class="dkbtn sm gh" data-dkreset>Reset the demo</button></section>`}

// ---- compare, in the side panel: the engine's values for the projects a case puts forward ----
function dkCmpPane(id){const c=DK.cz&&DK.cz.L.find(x=>x.id===id);if(!c)return '';
  const xs=c.type==='match'?[...c.nb,...c.m.filter(x=>!c.nb.includes(x))].slice(0,3):[c.x,...(c.alts||[]).slice(0,2)].filter(Boolean);
  const row=(l,f)=>`<tr><th scope="row">${l}</th>${xs.map(x=>`<td>${f(x.p,x)}</td>`).join('')}</tr>`;
  return `<header><div><p class="k">Today.ai · Compare · engine values</p><h2>${dkE(c.type==='match'?c.buyer.name+"'s matches":c.tt)}</h2><p class="sb">${c.type==='match'?'Brief: '+dkE((c.buyer.brief.areas||[]).join(', '))+', up to '+dkInt(c.buyer.brief.max_aed_ft2)+' AED/ft²':'The project and the Buy calls that fit the buyer\'s brief'}</p></div><button type="button" class="x" data-dkx aria-label="Close">×</button></header>
    <div class="dktw"><table class="dktb dkcmp"><thead><tr><th scope="col"></th>${xs.map(x=>`<th scope="col"><button type="button" data-dkcard="${dkE(x.f+'|'+x.key)}" aria-pressed="false">${dkE(x.name)}</button><span>${dkE(x.area)}</span></th>`).join('')}</tr></thead><tbody>
      ${row('Rating',p=>dkBadge(p))}${row('Timing',p=>dkChip(p))}${row('Forward',p=>dkVal(p.forward_score,p.forward_conf_pct,v=>v.toFixed(1))+(dkHas(p.forward_conf_pct)?'<br>'+dkCf(p.forward_conf_pct):''))}
      ${row('Against its area',p=>dkSc(p.forward_score,p.forward_conf_pct).v!=null?dkPts(p.forward_vs_area_pct):'—')}
      ${row('Likely range',p=>dkSc(p.forward_score,p.forward_conf_pct).v!=null&&dkHas(p.forward_low_pct)?`${dkPts(p.forward_low_pct)} to ${dkPts(p.forward_high_pct)}`:'—')}
      ${row('Value today',p=>dkHas(p.cs_value_now_aed_sqm)?dkInt(dkFt(p.cs_value_now_aed_sqm))+' AED/ft²':'—')}${row('Recent buyers paid',p=>dkHas(p.cs_recent_paid_vs_fair_pct)?dkPW(p.cs_recent_paid_vs_fair_pct)+' vs fair':'—')}
      ${row('Deals in profit',p=>dkHas(p.cs_successful_pct)?`${dkW(p.cs_successful_pct)}% of ${dkInt(p.cs_deals)}`:'—')}${row('Market Atlas',p=>dkVal(p.market_atlas,p.market_atlas_conf_pct,v=>v.toFixed(1)))}
      ${row('Risk',p=>p.risk?`<span class="dkrk ${dkRiskCl(p.risk)}">${dkE(p.risk)}</span>`:'—')}${row('Stage',p=>dkE(p.path_stage||'—'))}${row('Developer',p=>dkE(p.developer_name||'—'))}
      <tr><th scope="row">Verdict</th>${xs.map(x=>`<td class="vd">${dkVerdict(x.p)}</td>`).join('')}</tr></tbody></table></div>
    <p class="dim">Every value is the engine's, as written. Today.ai picked these projects with the buyer's brief; it does not score them.</p>`}

// ---- clicks on cases (called from dkClick in desk.js) ----
function dkCaseClick(c){let el;const cs=()=>dkCS(),t=dkIso(dkT0());
  const set=(id,v)=>{const s=cs();s[id]=Object.assign({},s[id]||{},v);dkCSave();dkPaint()};
  if(el=c('[data-dkdone]')){set(el.dataset.dkdone,{st:'done',on:t,ap:false});DK.asg='';return true}
  if(el=c('[data-dkapprove]')){set(el.dataset.dkapprove,{st:'done',on:t,ap:true});DK.asg='';return true}
  if(el=c('[data-dksnz]')){set(el.dataset.dksnz,{st:'snz',until:dkIso(dkOn(1))});DK.asg='';return true}
  if(el=c('[data-dkundo]')){const s=cs(),id=el.dataset.dkundo;if(s[id]){delete s[id].st;delete s[id].on;delete s[id].until;delete s[id].ap}dkCSave();dkPaint();return true}
  if(el=c('[data-dkasgto]')){const i=el.dataset.dkasgto.lastIndexOf('|');DK.asg='';DK.fx=`[data-dkasg="${el.dataset.dkasgto.slice(0,i)}"]`;set(el.dataset.dkasgto.slice(0,i),{to:el.dataset.dkasgto.slice(i+1)});return true}
  if(el=c('[data-dkasg]')){const id=el.dataset.dkasg;DK.asg=DK.asg===id?'':id;DK.cv=(DK.cv||0)+1;DK.fx=DK.asg?`[data-dkasgto^="${id}|"]`:`[data-dkasg="${id}"]`;dkPaint();return true}
  if(el=c('[data-dkcmp]')){DK.pane='cmp:'+el.dataset.dkcmp;DK.sel='';dkSide();return true}
  if(el=c('[data-dkreset]')){DK.cs={};DK.asg='';dkCSave();dkPaint();return true}
  if(el=c('[data-dkdemoretry]')){DK.dst=0;dkLoadDemo();dkPaint();return true}
  return false}

const DKCCSS=`
#desk .dkdemo{display:inline-flex;align-items:center;height:18px;padding:0 5px;border:1px solid #f472b6;border-radius:2px;font:600 9px "IBM Plex Mono",monospace;letter-spacing:.14em;color:#f472b6;white-space:nowrap;flex:none}
.dkpost .ph .dkdemo{margin-left:auto}
.av.adeals{--ac:#ffb38a}.av.amatch{--ac:#c4b5fd}.av.atask{--ac:#c7d6e2}.av.ameet{--ac:#8fe3c0}.av.aho{--ac:#e6cf8a}.av.alog{--ac:#8fe3c0}
.dkpost.ag{background:linear-gradient(180deg,rgba(244,114,182,.035),rgba(244,114,182,0) 80px),var(--dkp)}
.dkcl{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 10px;font-size:13.5px;color:#c7d6e2}
.dkcl .ar{font-style:normal;color:var(--dkn)}
.dkdl{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin:0 0 10px;padding:8px 10px;border:1px dashed rgba(244,114,182,.35);border-radius:6px;font-size:12.5px;color:var(--dkl)}
.dkdl b{font-weight:600;color:#f2fbff}.dkdl .stg{padding:2px 7px;border:1px solid var(--dke2);border-radius:10px;font:600 10px "IBM Plex Mono",monospace;letter-spacing:.08em;text-transform:uppercase;color:#f2fbff}
.dkdl .q{font-style:italic;color:#c7d6e2}
.dkeng{margin:0 0 10px;padding:10px 12px;border:1px solid rgba(56,225,255,.28);border-radius:6px;background:rgba(6,16,28,.6)}
.dkeng .lb,.dkdraft .lb,.dkgl{margin:0 0 6px;font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--dkc)}
.dkgl{margin:12px 0 6px}
.dkeng .hd{display:block;width:100%;padding:0;margin:0 0 6px}.dkeng .hd b{display:block;font:600 15px "IBM Plex Sans",sans-serif;color:#f2fbff}.dkeng .hd:hover b{color:var(--dkc)}
.dkeng .hd .sb{display:block;font:500 10px/1.5 "IBM Plex Mono",monospace;letter-spacing:.05em;text-transform:uppercase;color:var(--dkn)}
.dkeng .cp{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:0 0 6px}
.dkeng .fx{font:500 12px "IBM Plex Mono",monospace;color:var(--dkl)}.dkeng .fx b{color:#f2fbff}
.dkeng .dkbtn{margin-top:8px}
.dkhob{display:flex;flex-direction:column;gap:4px;margin:0 0 8px}.dkhob em{font:500 11px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkn)}
.dkdraft{margin:0 0 10px;padding:10px 12px;border:1px dashed var(--dke2);border-radius:6px;background:rgba(6,16,28,.5)}
.dkdraft .lb{color:var(--dkn)}.dkdraft p:last-child{margin:0;font-size:13.5px;line-height:1.55;color:#dbe7f1}
.dkpts{margin:0 0 4px;padding-left:18px;font-size:13px;line-height:1.55;color:#dbe7f1}.dkpts li{margin:0 0 3px}
.dknew{display:inline-flex;align-items:center;height:20px;padding:0 6px;border-radius:3px;background:var(--dkbuy);font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:#04121c}
.dkpost footer .dkacts{display:flex;flex-wrap:wrap;gap:8px;width:100%}
.dkacts .dkbtn{margin-top:0;height:36px}
#desk .dkbtn.gh{background:rgba(6,16,28,.7)!important;border-color:var(--dke2)!important;color:var(--dkl)}
#desk .dkbtn.gh:hover{color:#fff;border-color:var(--dkc)!important}
.dkto{width:100%;margin:2px 0 0;font-size:12px;color:var(--dkl)}.dkto b{color:#f2fbff}
.dkasgm{width:100%;margin:4px 0 0}.dkasgm button i{font-style:normal;color:var(--dkn);margin-left:4px}
.dkdn{display:flex;flex-direction:column}
.dkdn1{display:flex;align-items:center;gap:12px;padding:8px 0;border-top:1px solid rgba(150,205,255,.08);font-size:13px;color:#dbe7f1}
.dkdn1:first-child{border-top:0}.dkdn1>span{flex:1;min-width:0}.dkdn1 em{display:block;font:500 10.5px "IBM Plex Mono",monospace;font-style:normal;color:#f472b6}
.dkdn1 .dkbtn{margin-top:0}
.dkpost.dn{opacity:.85}
.dkrc{list-style:none;margin:0;padding:0}
.dkrc li{display:flex;align-items:flex-start;gap:10px;padding:8px 0;border-top:1px solid rgba(150,205,255,.08);font-size:13.5px;color:#dbe7f1}
.dkrc li:first-child{border-top:0}
.dkrc .ri{flex:none;width:26px;height:26px;border-radius:6px;border:1px solid var(--ac);display:flex;align-items:center;justify-content:center;color:var(--ac)}
.dkrc .ri svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.8}
.dkrc .adeals{--ac:#ffb38a}.dkrc .ameet{--ac:#8fe3c0}.dkrc .atask{--ac:#c7d6e2}.dkrc .alog{--ac:#8fe3c0}
.dkbrief .tx+.tx{margin-top:10px}
.dkbrief .tx.ag .dkdemo{margin-right:8px;vertical-align:2px}
.dkrings .rg{position:relative}
.dkrings .rg .dm{position:absolute;top:1px;right:1px;width:9px;height:9px;border-radius:50%;background:#f472b6;border:2px solid #050d17}
.dkrings .deals{--rc:#ffb38a}.dkrings .match{--rc:#c4b5fd}.dkrings .task{--rc:#c7d6e2}.dkrings .meet{--rc:#8fe3c0}
.dkrings .sep{flex:none;width:1px;margin:10px 4px 24px;background:var(--dke)}
.dkrl.ag h3{display:flex;align-items:center;gap:8px}
.dkrl h4{margin:12px 0 4px;font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--dkn)}
.dkpace>span{display:block;font-size:12.5px;color:var(--dkl)}.dkpace>b{display:block;font:700 24px/1.15 Rajdhani,"IBM Plex Mono",monospace;color:#f2fbff}.dkpace>b small{font:500 12px "IBM Plex Sans",sans-serif;color:var(--dkl)}
.dkpace .bar{margin:4px 0}.dkpace em{font:500 10.5px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkn)}
.dkag1{display:grid;grid-template-columns:44px minmax(0,1fr);gap:0 8px;padding:6px 0;border-top:1px solid rgba(150,205,255,.08);font-size:12.5px;color:#dbe7f1}
.dkag1:first-of-type{border-top:0}.dkag1 b{font:600 12px "IBM Plex Mono",monospace;color:var(--dkc)}.dkag1 em{grid-column:2;font:500 10.5px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkn)}
.dkstg{display:flex;flex-wrap:wrap;gap:6px}.dkstg span{display:flex;align-items:baseline;gap:5px;padding:4px 8px;border:1px solid var(--dke);border-radius:4px;font-size:11.5px;color:var(--dkl)}.dkstg b{font:700 16px Rajdhani,"IBM Plex Mono",monospace;color:#f2fbff}
.dkrl.ag .dkbtn{margin-top:10px}
.dkmsg.sm{padding:18px}
.dkcmp th,.dkcmp td{white-space:normal;vertical-align:top;min-width:100px;padding:8px 9px}
.dkcmp thead th button{display:block;padding:0;font:600 13px/1.3 "IBM Plex Sans",sans-serif;letter-spacing:0;text-transform:none;color:#f2fbff;text-align:left}
.dkcmp thead th button:hover{color:var(--dkc)}.dkcmp thead th span{display:block;margin-top:2px;font:500 9.5px "IBM Plex Mono",monospace;letter-spacing:.08em;color:var(--dkn)}
.dkcmp tbody th{font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--dkn);min-width:78px}
.dkcmp td{font:500 12px "IBM Plex Mono",monospace;color:#dbe7f1}.dkcmp td.vd{font:400 12.5px/1.45 "IBM Plex Sans",sans-serif}
@media (max-width:899px){.dkacts .dkbtn{flex:1 1 auto}.dkdl{font-size:12px}}
`;
