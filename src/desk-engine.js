// ==== Atlas Desk · Engine: the engine without the map (10 Dec 2026) ====
// engine-graph.json is the engine's own map: the data it reads, the layers it builds, what agents see, the arrows between
// them (with weights) and each box's clean proof. The Desk draws that file and, for each layer, the values the engine already
// publishes in engine-today.json and engine-accuracy.json. It works nothing out: it lays out, sorts and shows.

const DKEST={proven:['Works','ok'],modest:['Works, modestly','ok2'],partial:['Partly','md'],descriptive:['Describes','ds'],weak:['Weak','md'],
  fails:['Fails','bd'],warning:['Warning','md'],source:['Data','src']};
const DKEKIND={source:'Data',layer:'Layer',output:'What agents see'};

function dkLoadGraph(){const F=DK.files['engine-graph.json']||(DK.files['engine-graph.json']={st:0});if(F.st===1||F.st===2)return;F.st=1;F.err='';
  dkFile('engine-graph.json').then(f=>{const g=JSON.parse(f.text);
    if(g.data_as_of!==DK.man.data_as_of||g.engine!==DK.man.engine)throw new Error(`it is dated ${g.data_as_of||'?'} on engine ${g.engine||'?'}; the manifest says ${DK.man.data_as_of} on ${DK.man.engine}`);
    if(!Array.isArray(g.nodes)||!Array.isArray(g.edges))throw new Error('it has no boxes and arrows');
    DK.eg=g;F.sum=f.sum;F.st=2;dkPaint()
  }).catch(e=>{F.st=-1;F.err=String(e.message||e).slice(0,200);dkPaint()})}

// columns from the arrows: data first, then each box one column right of the furthest box it takes from
function dkEgLayout(g){if(g._lay)return g._lay;const by=Object.fromEntries(g.nodes.map(n=>[n.id,n])),dep={};
  const ins=id=>g.edges.filter(e=>e.dst===id&&!/not yet|warning/.test(e.label||'')).map(e=>e.src);
  const d=id=>{if(dep[id]!=null)return dep[id];const n=by[id];dep[id]=0;if(n.kind==='source')return 0;const s=ins(id);dep[id]=1+Math.max(0,...s.map(d));return dep[id]};
  g.nodes.forEach(n=>d(n.id));
  const nc=1+Math.max(...Object.values(dep)),cols=[...Array(nc)].map(()=>[]);g.nodes.forEach(n=>cols[dep[n.id]].push(n.id));
  // order the columns to cut crossings: sweeps right and left, each box placed at the mean height of its neighbours; keep the best
  const nb=(id,dir)=>g.edges.filter(e=>dir>0?e.dst===id:e.src===id).map(e=>dir>0?e.src:e.dst);
  const place=()=>{const pos={};cols.forEach(c=>c.forEach((id,i)=>pos[id]=(i+.5)/c.length));return pos};
  const cross=()=>{const pos=place(),E=g.edges.map(e=>[pos[e.src],pos[e.dst],dep[e.src],dep[e.dst]]);let n=0;
    for(let i=0;i<E.length;i++)for(let j=i+1;j<E.length;j++){const a=E[i],b=E[j];if(a[2]===b[2]&&a[3]===b[3]&&(a[0]-b[0])*(a[1]-b[1])<0)n++}return n};
  let best=cols.map(c=>c.slice()),bn=cross();
  for(let it=0;it<6;it++){const dir=it%2?-1:1,order=dir>0?[...cols.keys()].slice(1):[...cols.keys()].reverse().slice(1);
    for(const c of order){const pos=place(),bc=id=>{const s=nb(id,dir);return s.length?s.reduce((a,x)=>a+pos[x],0)/s.length:pos[id]};
      const k=Object.fromEntries(cols[c].map(id=>[id,bc(id)]));cols[c].sort((a,b)=>k[a]-k[b])}
    const n=cross();if(n<bn){bn=n;best=cols.map(c=>c.slice())}}
  best.forEach((c,i)=>cols[i]=c);
  cols.forEach((c,ci)=>{const m=c.filter(id=>by[id].group);if(m.length<2)return;   // a group's boxes sit together (Gravity)
    const at=c.indexOf(m[Math.floor(m.length/2)]),rest=c.filter(id=>!by[id].group),k=Math.max(0,Math.min(rest.length,at-Math.floor(m.length/2)));
    cols[ci]=rest.slice(0,k).concat(m,rest.slice(k))});
  const W=168,H=42,GX=64,GY=8,GG=24,xy={};               // GG: room around a group's bracket and its label
  const hasG=c=>c.filter(id=>by[id].group).length>=2,colH=c=>c.length*(H+GY)-GY+(hasG(c)?2*GG:0),hh=Math.max(...cols.map(colH));
  cols.forEach((c,ci)=>{let y=(hh-colH(c))/2,inG=false;const gm=hasG(c);
    c.forEach(id=>{const g=gm&&!!by[id].group;if(g!==inG){y+=GG;inG=g}xy[id]={x:ci*(W+GX),y};y+=H+GY})});
  return g._lay={cols,xy,W,H,w:nc*(W+GX)-GX,h:hh,dep}}

const dkEgShort=n=>{if(n.kind!=='source')return (DKEST[n.status]||['',''])[0];const f=n.facts||{};
  return dkHas(f.rows)?`${dkInt(f.rows)} rows`:dkHas(f.places_now)?`${dkInt(f.places_now)} places`:dkHas(f.areas)?`${dkInt(f.areas)} areas`:f.as_of?`as of ${f.as_of}`:'Data'};

function dkEgMap(g){const L=dkEgLayout(g),by=Object.fromEntries(g.nodes.map(n=>[n.id,n])),P=12;
  const edges=g.edges.map((e,i)=>{const a=L.xy[e.src],b=L.xy[e.dst];if(!a||!b)return '';
    const x1=a.x+L.W+P,y1=a.y+L.H/2+P,x2=b.x+P,y2=b.y+L.H/2+P,back=x2<=x1,mx=(x1+x2)/2;
    const d=back?`M${x1},${y1} C${x1+40},${y1} ${x1+40},${y2} ${x2+L.W},${y2}`:`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2-4},${y2}`;
    return `<path class="eg${e.weak?' wk':''}" data-s="${dkE(e.src)}" data-d="${dkE(e.dst)}" d="${d}" marker-end="url(#dkEgA)"><title>${dkE(by[e.src].name)} → ${dkE(by[e.dst].name)}${e.label?': '+dkE(e.label):''}</title></path>`}).join('');
  const boxes=g.nodes.map(n=>{const p=L.xy[n.id],st=DKEST[n.status]||['',''];
    return `<g class="en ${st[1]}${n.trial?' tr':''}" data-dkeng="${dkE(n.id)}" data-dkegn="${dkE(n.id)}" tabindex="0" role="button" aria-label="${dkE(n.name)}: ${dkE(n.status_text)}" transform="translate(${p.x+P},${p.y+P})">
      <rect width="${L.W}" height="${L.H}" rx="10"/><circle cx="12" cy="15" r="3.5"/><text class="t" x="22" y="19">${dkE(n.short||n.name)}</text>
      <text class="s" x="12" y="34">${dkE(dkEgShort(n))}${n.trial?' · trial':''}</text></g>`}).join('');
  const grp=L.cols.map((c,ci)=>{const m=c.filter(id=>by[id].group);if(m.length<2)return '';const ys=m.map(id=>L.xy[id].y),x=L.xy[m[0]].x;
    return `<g class="grp"><rect x="${x+P-7}" y="${Math.min(...ys)+P-20}" width="${L.W+14}" height="${Math.max(...ys)-Math.min(...ys)+L.H+27}" rx="16"/><text x="${x+P}" y="${Math.min(...ys)+P-7}">${dkE(String(by[m[0]].group).toUpperCase())}</text></g>`}).join('');
  const allOut=c=>c.every(id=>by[id].kind==='output'),firstOut=L.cols.findIndex(allOut);
  const heads=L.cols.map((c,i)=>{const lab=i===0?'Data':i===1?'Layers':allOut(c)?(i===firstOut?'What agents see':''):'Built from layers';
    return lab?`<text class="ch" x="${i*(L.W+64)+P}" y="12">${dkE(lab.toUpperCase())}</text>`:''}).join('');
  return `<div class="dkegw"><svg class="dkeg" viewBox="0 0 ${L.w+2*P} ${L.h+2*P+22}" width="${L.w+2*P}" height="${L.h+2*P+22}" role="group" aria-label="The Atlas Engine: data, layers and outputs">
    <defs><marker id="dkEgA" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 z"/></marker></defs>
    ${heads}<g transform="translate(0,22)">${grp}${edges}${boxes}</g></svg></div>`}

function dkEgLegend(g){const c={};g.nodes.forEach(n=>c[n.status]=(c[n.status]||0)+1);
  return `<div class="dkegl">${Object.entries(DKEST).filter(([k])=>c[k]).map(([k,[n,cl]])=>`<span class="${cl}"><i></i>${dkE(n)} <b>${c[k]}</b></span>`).join('')}<span class="wk"><i></i>Not carried into Atlas Outlook</span><span class="tr"><i></i>On trial</span></div>`}

// the overview: the map, then every box as a card (the phone reads the cards)
function dkEgOver(g){const L=dkEgLayout(g);
  const card=n=>{const st=DKEST[n.status]||['',''];return `<button type="button" class="dkegc ${st[1]}" data-dkeng="${dkE(n.id)}"><span class="k">${dkE(DKEKIND[n.kind]||'')}${n.level?' · '+dkE(n.level):''}</span><b>${dkE(n.name)}</b>
    ${n.question&&n.question!=='–'?`<span class="q">${dkE(n.question)}</span>`:''}<span class="st"><i></i>${dkE(n.kind==='source'?dkEgShort(n):n.status_text)}</span>${n.proof&&n.proof.figure?`<span class="fg">${dkE(n.proof.figure)}</span>`:''}</button>`};
  const grp=[['source','Data',n=>n.kind==='source'],['gravity','Gravity: Money, People and Life',n=>n.group==='gravity'],
    ['layer','Other layers',n=>n.kind==='layer'&&!n.group],['output','What agents see',n=>n.kind==='output']];
  return `<section class="dkhd"><div><p class="k">Atlas Desk · the engine without the map</p><h1>Engine</h1>
      <p class="lead">${dkE(g.what)} Tap a box for its page: what it answers, what goes in and out, its proof year by year, and every value it gives.</p></div>
      <p class="dkegd">Engine ${dkE(g.engine)} · data to ${dkDate(g.data_as_of)}</p></section>
    ${dkEgLegend(g)}${dkEgMap(g)}
    ${grp.map(([k,n,fn])=>`<h3 class="dkgh">${n}<span>${g.nodes.filter(fn).length}</span></h3><div class="dkegcs ${k==='gravity'?'gv':''}">${g.nodes.filter(fn).map(card).join('')}</div>`).join('')}
    <p class="dknt">Figures are rank correlations on the clean back-test unless the box says otherwise: 0 is no edge, +0.10 is useful, +0.25 is strong for a 3-year price call. ${L.cols.length} columns from the arrows in engine-graph.json.</p>`}

// ---- one box's page ----
const DKETB={   // the values each layer gives, from the files the Desk already reads: [key, column, format, title]
  phase:[['reading_now','Reading now','rk'],['reading_if_turns','If it turns','rk'],['momentum_pct','Last year','pct'],['price_aed_sqm','AED/m²','int'],['home_sales_ytd','Home sales','int']],
  people:[['people','People','rk'],['holding','Holding','rk'],['home_sales_ytd','Home sales','int']],
  life:[['life','Life','rk'],['arrivals','Arrivals','rk'],['life_why','What a resident can reach','txt']],
  supply:[['supply_pct','Supply ahead','pc0'],['units_due_5y','Homes due in 5 yrs','int'],['supply_rank','Rank','rk']],
  area_score:[['area_score','Area score','rk'],['reading_now','Phase reading','rk'],['people','People','rk'],['life','Life','rk']],
  gravity:[['gravity','Gravity','rk'],['money','Money','rk'],['people','People','rk'],['life','Life','rk'],['gravity_strong','Strong','strong']],
  money:[['money','Money','rk'],['money_parts.family_share_pct','Family share','pc1'],['money_parts.gifts_per_1000_homes','Gifts per 1,000 homes','n1'],
    ['money_parts.r_family_pull','Family pull','rk'],['watch.land','Land (watched)','rk'],['watch.ripple','Ripple (watched)','rk']],
  b_forward:[['outlook','Forward rank in area','rk'],['odds_beat_area_1y_pct','Beat area, 1 yr','odd'],['odds_beat_area_3y_pct','3 yrs','odd'],['n6','Sales, 6 mo','int']],
  b_alpha:[['value_signal','Value signal','rk'],['value_signal_source','From','txt']],
  b_quality:[['quality','Quality','w']],b_liquidity:[['liquidity','Liquidity','w']],b_risk:[['risk','Risk','risk']],
  b_atlas_rating:[['rating_v3','Atlas rating','rt'],['rating_v3_uncapped','Before the risk cap','rt'],['outlook','Outlook','rk'],['odds_beat_area_1y_pct','Beat area, 1 yr','odd']],
  b_timing:[['timing_v3','Atlas Outlook','tm'],['timing_today','Today','tm']],
  b_market_atlas:[['rating','Today’s rating','rt'],['quality','Quality','w'],['liquidity','Liquidity','w']],
  b_outlook:[['outlook','Outlook in area','rk'],['outlook_dubai','Across Dubai','rk'],['odds_beat_area_3y_pct','Beat area, 3 yrs','odd'],['odds_beat_dubai_3y_pct','Beat Dubai, 3 yrs','odd']],
  dubai:[['outlook_dubai','Atlas Outlook','rk'],['odds_beat_dubai_3y_pct','Beat Dubai, 3 yrs','odd'],['area_score','Area score','rk'],['forward_score','Forward today','w']]};
const dkGet=(o,k)=>k.split('.').reduce((a,x)=>a==null?a:a[x],o);
const DKERK={'watch.land':1,'watch.ripple':1,'money_parts.r_family_pull':1,money:1,gravity:1,reading_now:1,reading_if_turns:1,people:1,holding:1,life:1,arrivals:1,supply_rank:1,area_score:1,outlook:1,outlook_dubai:1,value_signal:1};
function dkEgCell(v,f){if(!dkHas(v))return '<span class="dkna">—</span>';
  if(f==='strong')return Array.isArray(v)?(v.length?`<span class="dkegst2">${['money','people','life'].map(k=>`<i class="${v.includes(k)?'on':''}" title="${k}">${k[0].toUpperCase()}</i>`).join('')}</span>`:'<span class="dkna">none</span>'):'<span class="dkna">—</span>';
  if(f==='pc1')return `${Number(v).toFixed(1)}%`;if(f==='n1')return Number(v).toFixed(1);
  return f==='rk'?`<span class="dkrk2">${dkInt(v)}</span>`:f==='pct'?`<span class="${dkUD(v)}">${dkPW(v)}</span>`:f==='pc0'?`${dkInt(v)}%`:f==='int'?dkInt(v):f==='odd'?dkOdd(v):f==='w'?dkW(v):
    f==='rt'?dkRt(v):f==='tm'?dkTm(v):f==='risk'?dkKb(v):`<span class="tx">${dkE(v)}</span>`}

function dkEgRows(n){const d=DK.td,acc=DK.acc;if(!n.table)return null;
  if(n.table==='value'){const V=(acc||{}).fair_price;if(!V)return {wait:'engine-accuracy.json'};
    return {head:'Area',cols:[['err','Median error','pc1'],['win','Window','txt']],rows:Object.entries(V.by_area_pct||{}).map(([a,v])=>({name:a,v:{err:v,win:V.by_area_window}})),
      note:`Dubai-wide: ${V.result_pct}% against a bar of ${V.bar_pct}%, better than the old method in ${V.half_years_better} of ${V.half_years} half-years. ${V.newest&&V.newest.note?'Newest half-year: '+V.newest.note+'.':''}`}}
  if(!d)return {wait:'engine-today.json'};
  if(['phase','people','life','supply','money','gravity'].includes(n.table)||n.id==='area_score'){const key=n.id==='area_score'?'area_score':n.table;
    return {head:'Area · DLD',cols:DKETB[key],rows:((d.phase||{}).areas||[]).map(a=>({name:a.area,v:a,ew:'a:'+a.area})),def:DKETB[key][0][0]}}
  const O=d.outlook;if(!O)return {wait:'engine-today.json'};
  if(n.id==='outlook'&&(DK.ea==='dubai'||!DK.ea)){DK.ea='dubai';const L=(O.dubai.leaders||[]).concat(O.dubai.laggards||[]);
    return {head:'Project',cols:DKETB.dubai,rows:L.map(r=>({name:r.name||('Project '+r.pn),sub:r.area_l,v:r,ew:'p:'+r.pn})),def:'outlook_dubai',areas:true,
      note:`The top and bottom ${dkInt((O.dubai.leaders||[]).length)} of ${dkInt(O.dubai.projects)} projects read across Dubai.`}}
  const cols=DKETB['b_'+n.id];if(!cols)return null;
  const A=O.areas.find(a=>a.id===DK.ea)||O.areas[0];DK.ea=A.id;
  return {head:'Building',cols,rows:(A.buildings||[]).map(b=>({name:b.name||b.engine_building_key,v:b,ew:'b:'+b.engine_building_key})),def:cols[0][0],areas:true}}

function dkEgTable(n){const T=dkEgRows(n);if(!T)return `<p class="dknt">${n.id==='money'?'Money Gravity has no published values yet: only land purchases passed, and the engine has not put it in a score.':n.id==='gravity_old'?'The old Gravity is not published on its own: it sits inside Alpha at 10% in today’s scores, and Atlas Outlook drops it.':'This box has no table of its own.'}</p>`;
  if(T.wait){const F=DK.files[T.wait]||{};return `<p class="dknt">${F.st===-1?`${dkE(T.wait)} could not be read: ${dkE(F.err)}`:'Reading '+dkE(T.wait)}</p>`}
  const O=(DK.td||{}).outlook,pick=T.areas&&O?`<div class="dkpills" role="group" aria-label="Where">${n.id==='outlook'?`<button type="button" data-dkea="dubai" aria-pressed="${DK.ea==='dubai'}">Dubai</button>`:''}${O.areas.map(a=>`<button type="button" data-dkea="${dkE(a.id)}" aria-pressed="${DK.ea===a.id}">${dkE(a.name)}</button>`).join('')}</div>`:'';
  const key=T.cols.some(c=>c[0]===DK.es)||DK.es==='name'?DK.es:(T.def||T.cols[0][0]),f=(T.cols.find(c=>c[0]===key)||[])[2];
  const ix=(L,v)=>{const i=L.indexOf(v);return i<0?null:-i};
  const val=r=>{const v=f==='strong'?(dkGet(r.v,key)||[]).length:dkGet(r.v,key);return f==='rt'?ix(['AAA','AA','A','BBB','BB','B','CCC','CC','C'],v):f==='risk'?ix(['Low','Medium','High','Severe'],v):f==='tm'?ix(['Buy','Hold','Wait'],v):v};
  const nm=(a,b)=>String(a.name).localeCompare(String(b.name));
  let rows=T.rows.slice();
  rows.sort(key==='name'?(a,b)=>DK.ed?nm(a,b):nm(b,a):(a,b)=>{const x=val(a),y=val(b),hx=dkHas(x),hy=dkHas(y);
    if(hx!==hy)return hx?-1:1;if(!hx)return nm(a,b);const o=typeof x==='string'?String(x).localeCompare(String(y)):x-y;return (DK.ed?o:-o)||nm(a,b)});
  const N=DK.eta?rows.length:Math.min(rows.length,25),shown=rows.slice(0,N);
  const th=(k,l)=>`<th scope="col"><button type="button" data-dkes="${dkE(k)}" aria-pressed="${key===k}">${dkE(l)}${key===k?(DK.ed?' ↑':' ↓'):''}</button></th>`;
  return `${pick}<div class="dktw"><table class="dktb dkpht dkegt"><thead><tr>${th('name',T.head)}${T.cols.map(c=>th(c[0],c[1])).join('')}</tr></thead>
    <tbody>${shown.map(r=>`<tr><th scope="row">${r.ew?`<button type="button" class="dkewl" data-dkew="${dkE(r.ew)}">${dkE(r.name)}</button>`:dkE(r.name)}${r.sub?`<small class="cap">${dkE(r.sub)}</small>`:''}${T.cols.filter(c=>c[2]==='txt'&&dkHas(dkGet(r.v,c[0]))).map(c=>`<small class="dkegm">${dkE(dkGet(r.v,c[0]))}</small>`).join('')}</th>${T.cols.map(c=>`<td class="${c[2]==='txt'?'wr':'tn'}">${dkEgCell(dkGet(r.v,c[0]),c[2])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="dkegf"><span>${T.rows.some(r=>r.ew)?'Tap a name to see why it scores what it does · ':''}Showing ${dkInt(N)} of ${dkInt(rows.length)} · sorted by ${dkE(key==='name'?T.head:(T.cols.find(c=>c[0]===key)||[])[1])}${DKERK[key]?' (0–100, higher is stronger)':''}</span>${rows.length>25?`<button type="button" class="dkbtn sm" data-dketa="1">${DK.eta?'Show 25':'Show all'}</button>`:''}</p>${T.note?dkNoteP(T.note):''}`}

function dkEgYears(p){const Y=Object.entries((p&&p.by_year)||{}).filter(([,v])=>dkHas(v));if(!Y.length)return '';
  const mx=Math.max(.3,...Y.map(([,v])=>Math.abs(v)));
  return `<h3 class="dkgh">Proof, year by year<span>${Y.filter(([,v])=>v>0).length} of ${Y.length} right</span></h3>
    <div class="dkegy" role="img" aria-label="The clean test each year">${Y.map(([y,v])=>`<span title="${dkE(y)}: ${dkSg(v)}"><i class="${v>=0?'p':'n'}" style="height:${Math.max(2,Math.round(Math.abs(v)/mx*46))}px;${v>=0?'bottom:50%':'top:50%'}"></i><b>${dkSg(v)}</b><em>${dkE(y)}</em></span>`).join('')}</div>`}

function dkEgPage(g,n){const by=Object.fromEntries(g.nodes.map(x=>[x.id,x])),st=DKEST[n.status]||['',''],p=n.proof||{};
  const ein=g.edges.filter(e=>e.dst===n.id),eout=g.edges.filter(e=>e.src===n.id);
  const chip=(id,lab,wk)=>by[id]?`<button type="button" class="dkegk ${(DKEST[by[id].status]||['',''])[1]}${wk?' wk':''}" data-dkeng="${dkE(id)}"><i></i>${dkE(by[id].name)}${lab?`<small>${dkE(lab)}</small>`:''}</button>`:'';
  const flow=`<div class="dkegfl"><div><p class="k">Takes in</p>${ein.length?ein.map(e=>chip(e.src,e.label,e.weak)).join(''):'<span class="dkna">Nothing: it is data</span>'}</div>
    <div class="me ${st[1]}"><b>${dkE(n.name)}</b><span>${dkE(n.level||DKEKIND[n.kind])}</span></div>
    <div><p class="k">Feeds</p>${eout.length?eout.map(e=>chip(e.dst,e.label,e.weak)).join(''):'<span class="dkna">Agents see it directly</span>'}</div></div>`;
  const facts=n.facts?`<div class="dkst dkegst">${Object.entries(n.facts).filter(([,v])=>dkHas(v)).map(([k,v])=>dkStat(dkE(k.replace(/_/g,' ')),typeof v==='number'?dkInt(v):dkE(v),'')).join('')}</div>`:'';
  const stats=n.kind==='source'?facts:`<div class="dkst dkegst">${dkStat('Clean proof',dkE(p.figure||'—'),dkE(p.bar?'bar '+p.bar:''))}${p.years_right?dkStat('Right',dkE(p.years_right),'years or dates'):''}${dkStat('Level',dkE(n.level||'—'),'')}${dkStat('Status',dkE(st[0]),n.trial?'side by side, trial month':'')}</div>`;
  return `<section class="dkhd"><div><button type="button" class="dkegb" data-dkeng="">← Engine map</button><p class="k">${dkE(DKEKIND[n.kind]||'')}</p>
      <h1>${dkE(n.name)}</h1>${n.question&&n.question!=='–'?`<p class="lead">${dkE(n.question)}</p>`:''}</div><span class="dkegs ${st[1]}"><i></i>${dkE(n.status_text)}</span></section>
    ${stats}<p class="dkegw2">${dkE(n.what)}</p>${flow}
    ${p.measure?dkNoteP('Measured as: '+p.measure+'.'):''}${dkEgYears(p)}
    ${n.id==='gravity'?dkGvOverlap(n):''}
    ${n.kind!=='source'?`<h3 class="dkgh">The values it gives</h3>${dkEgTable(n)}`:''}
    ${n.id==='money'?dkMoneyMap():''}
    <p class="dknt">From engine-graph.json · engine ${dkE(g.engine)} · data to ${dkDate(g.data_as_of)}.</p>`}

function dkEngine(main,full){main.dataset.v='engine';const F=DK.files['engine-graph.json']||{st:0};
  if(F.st!==2){if(F.st===-1){main.innerHTML=`<div class="dkmsg"><h1>The engine map could not be read</h1><p>${dkE(F.err)}</p><button type="button" class="dkbtn" data-dkretry>Try again</button></div>`;return}
    main.innerHTML='<div class="dkmsg"><p class="k">Reading the engine map</p></div>';dkLoadGraph();return}
  if(DK.eng||DK.ew){dkLoadToday()}
  if(DK.eng==='money')dkLoadMoney();
  const g=DK.eg,n=DK.eng&&g.nodes.find(x=>x.id===DK.eng);
  if(DK.ew){const W=DK.files['engine-why.json']||{st:0};
    if(W.st!==2){main.innerHTML=W.st===-1?`<div class="dkmsg"><h1>Why this score could not be read</h1><p>${dkE(W.err)}</p><button type="button" class="dkbtn" data-dkew="">Back</button></div>`:'<div class="dkmsg"><p class="k">Reading why this score</p></div>';dkLoadWhy();return}
    main.innerHTML=`<div class="dkeg0">${dkWhyPage(DK.ew)}</div>`}
  else main.innerHTML=`<div class="dkeg0">${n?dkEgPage(g,n):dkEgOver(g)}</div>`;
  if(DK.fx){const el=main.querySelector(DK.fx);DK.fx='';if(el)try{el.focus({preventScroll:true})}catch(e){}}}

function dkEgClick(c){let el;
  if(el=c('[data-dkew]')){DK.ew=el.dataset.dkew;DK.fx=DK.ew?'':(DK.ewf||'');DK.ewf=DK.ew?`[data-dkew="${DK.ew.replace(/["\\]/g,"\\$&")}"]`:'';dkPaint(true);const m=document.getElementById('dkMain');if(m&&DK.ew)m.scrollTop=0;return true}
  if(el=c('[data-dkeng]')){DK.ew='';DK.eng=el.dataset.dkeng;DK.es='';DK.ed=false;DK.eta=false;DK.ea=DK.ea||'';if(DK.view!=='engine'){DK.view='engine';dkRender()}else dkPaint(true);const m=document.getElementById('dkMain');if(m)m.scrollTop=0;return true}
  if(el=c('[data-dkes]')){const k=el.dataset.dkes;if(el.getAttribute('aria-pressed')==='true')DK.ed=!DK.ed;else DK.ed=k==='name';DK.es=k;DK.fx=`[data-dkes="${k}"]`;dkPaint();return true}
  if(el=c('[data-dkmma]')){DK.mma=!DK.mma;DK.fx='[data-dkmma]';dkPaint();return true}
  if(el=c('[data-dketa]')){DK.eta=!DK.eta;DK.fx='[data-dketa]';dkPaint();return true}
  if(el=c('[data-dkea]')){DK.ea=el.dataset.dkea;DK.es='';DK.ed=false;DK.eta=false;DK.fx=`[data-dkea="${DK.ea}"]`;dkPaint();return true}
  return false}
// pointing at a box lights its arrows
function dkEgHover(e){const g=e.target.closest&&e.target.closest('[data-dkegn]'),svg=e.currentTarget.querySelector&&e.currentTarget.querySelector('svg.dkeg');if(!svg)return;
  const id=g?g.dataset.dkegn:'';svg.classList.toggle('hv',!!id);
  for(const p of svg.querySelectorAll('path.eg'))p.classList.toggle('on',!!id&&(p.dataset.s===id||p.dataset.d===id));
  for(const b of svg.querySelectorAll('g.en'))b.classList.toggle('on',!!id&&(b.dataset.dkegn===id||[...svg.querySelectorAll(`path.eg.on`)].some(p=>p.dataset.s===b.dataset.dkegn||p.dataset.d===b.dataset.dkegn)))}

// ---- Gravity: the overlap of Money, People and Life; the money map (engine-money.json) ----
function dkGvOverlap(n){const A=((DK.td||{}).phase||{}).areas||[],L=n.ladder||{};
  const read=A.filter(a=>Array.isArray(a.gravity_strong)&&dkHas(a.gravity)),cnt=[0,1,2,3].map(k=>read.filter(a=>a.gravity_strong.length===k).length);
  const all3=read.filter(a=>a.gravity_strong.length===3);
  return `<h3 class="dkgh">Where the three overlap</h3>
    <div class="dkgvl">${[0,1,2,3].map(k=>`<div><b>${k} strong</b><span class="bz"><i style="height:${dkHas(L[k])?L[k]:0}%"></i></span><em>${dkHas(L[k])?L[k]+'th':'—'}</em><small>${dkInt(cnt[k])} area${cnt[k]===1?'':'s'} now</small></div>`).join('')}</div>
    ${dkNoteP('Strong = in the top third of the areas read. The bars: where areas with that many strong layers ended, on average, among all areas for the next 3 years’ price change (percentile, 2018-2023 starts; 50 is the middle).')}
    ${all3.length?`<p class="dkgva"><b>All three strong now:</b> ${all3.map(a=>`<button type="button" class="dkegk ok" data-dkew="${dkE('a:'+a.area)}"><i></i>${dkE(a.area)}<small>Gravity ${dkInt(a.gravity)}</small></button>`).join('')}</p>`:''}`}

function dkLoadMoney(){const F=DK.files['engine-money.json']||(DK.files['engine-money.json']={st:0});if(F.st===1||F.st===2)return;F.st=1;F.err='';
  dkFile('engine-money.json').then(f=>{const m=JSON.parse(f.text);
    if(m.data_as_of!==DK.man.data_as_of||m.engine!==DK.man.engine)throw new Error(`it is dated ${m.data_as_of||'?'} on engine ${m.engine||'?'}; the manifest says ${DK.man.data_as_of} on ${DK.man.engine}`);
    DK.mm=m;F.sum=f.sum;F.st=2;dkPaint()
  }).catch(e=>{F.st=-1;F.err=String(e.message||e).slice(0,200);dkPaint()})}
const DKMT={studio:'#ffc861',['1br']:'#f0a64a',['2br']:'#7fe3f5',['3br']:'#4cc3dd',villa:'#2a93ad',other_home:'#6f8aa0',land:'#a78bfa',building:'#5b6b84'};
const dkAedM=m=>!dkHas(m)?'—':Math.abs(m)>=1000?`AED ${(m/1000).toLocaleString('en-US',{maximumFractionDigits:1})}bn`:`AED ${dkInt(m)}m`;
const dkAedD=m=>!dkHas(m)?'—':`${m>0?'+':m<0?'−':''}${dkAedM(Math.abs(m)).replace('AED ','AED ')}`;
function dkMoneyMap(){const F=DK.files['engine-money.json']||{st:0};
  if(F.st!==2)return `<h3 class="dkgh">Where Dubai’s money went</h3><p class="dknt">${F.st===-1?'The money map could not be read: '+dkE(F.err):'Reading the money map'}</p>`;
  const M=DK.mm,T=M.types,mx=Math.max(...M.dubai.map(d=>d.total_aed_bn));
  const cols=M.dubai.map(d=>`<div class="c" title="${d.year}: AED ${d.total_aed_bn}bn"><span class="st" style="height:${Math.round(d.total_aed_bn/mx*100)}%">${T.map(t=>d.aed_bn[t.key]>0?`<i style="flex:${d.aed_bn[t.key]};background:${DKMT[t.key]}"></i>`:'').reverse().join('')}</span><b>${Math.round(d.total_aed_bn)}</b><em>${d.year}${d.to_date?'*':''}</em></div>`).join('');
  const leg=`<div class="dkmml">${T.map(t=>`<span><i style="background:${DKMT[t.key]}"></i>${dkE(t.name)}</span>`).join('')}</div>`;
  const by=Object.fromEntries(M.areas.map(a=>[a.area,a]));
  const mv=(k,title,field)=>`<div class="dkmmv"><b>${title}</b>${(M.movers[k]||[]).slice(0,8).map(n=>{const a=by[n]||{};const v=a[field];
    return `<p><span>${a.read?`<button type="button" class="dkewl" data-dkew="${dkE('a:'+n)}">${dkE(n)}</button>`:dkE(n)}</span><em class="${v>=0?'up':'dn'}">${dkAedD(v)}</em></p>`}).join('')}</div>`;
  const rows=M.areas.slice(0,DK.mma?M.areas.length:15);
  return `<h3 class="dkgh">Where Dubai’s money went<span>AED bn a year, by home type</span></h3>
    <div class="dkmm">${cols}</div>${leg}${dkNoteP(`* ${M.this_year} runs ${M.months}. ${M.notes.slice(0,2).join(' ')}`)}
    <h3 class="dkgh">This year against the same months last year</h3>
    <div class="dkmmvs">${mv('family_gain','Gaining family-home money','family_change_aed_m')}${mv('investor_gain','Gaining investor-unit money','investor_change_aed_m')}${mv('family_loss','Losing family-home money','family_change_aed_m')}</div>
    <div class="dktw"><table class="dktb dkpht dkegt"><thead><tr><th scope="col">Area · DLD</th><th scope="col">This year</th><th scope="col">Change</th><th scope="col">Family share</th><th scope="col">Family money</th><th scope="col">Investor money</th></tr></thead>
    <tbody>${rows.map(a=>`<tr><th scope="row">${a.read?`<button type="button" class="dkewl" data-dkew="${dkE('a:'+a.area)}">${dkE(a.area)}</button>`:dkE(a.area)}</th><td class="tn">${dkAedM(a.total_aed_m)}</td><td class="tn"><span class="${dkUD(a.change_pct)}">${dkPW(a.change_pct)}</span></td><td class="tn">${dkHas(a.family_share_pct)?a.family_share_pct.toFixed(0)+'%':'—'}</td><td class="tn"><span class="${(a.family_change_aed_m||0)>=0?'up':'dn'}">${dkAedD(a.family_change_aed_m)}</span></td><td class="tn"><span class="${(a.investor_change_aed_m||0)>=0?'up':'dn'}">${dkAedD(a.investor_change_aed_m)}</span></td></tr>`).join('')}</tbody></table></div>
    <p class="dkegf"><span>${dkInt(rows.length)} of ${dkInt(M.areas.length)} areas with AED 50m+ of sales this year, largest first</span>${M.areas.length>15?`<button type="button" class="dkbtn sm" data-dkmma="1">${DK.mma?'Show 15':'Show all'}</button>`:''}</p>
    ${dkNoteP(M.notes.slice(2).join(' '))}`}

// ---- why this score: each number broken into its parts (engine-why.json; the Desk only lays them out) ----
function dkLoadWhy(){const F=DK.files['engine-why.json']||(DK.files['engine-why.json']={st:0});if(F.st===1||F.st===2)return;F.st=1;F.err='';
  dkFile('engine-why.json').then(f=>{const w=JSON.parse(f.text);
    if(w.data_as_of!==DK.man.data_as_of||w.engine!==DK.man.engine)throw new Error(`it is dated ${w.data_as_of||'?'} on engine ${w.engine||'?'}; the manifest says ${DK.man.data_as_of} on ${DK.man.engine}`);
    DK.wy=w;F.sum=f.sum;F.st=2;dkPaint()
  }).catch(e=>{F.st=-1;F.err=String(e.message||e).slice(0,200);dkPaint()})}

const dkCap1=t=>String(t).charAt(0).toUpperCase()+String(t).slice(1);
const dkW2=v=>dkHas(v)?(Math.round(Number(v)*1000)/1000).toFixed(3):'—';
// pushes either side of zero: rows of [label, what it is, push]; the bar's scale is the largest push shown
function dkWDiv(rows,unit,total,totalLab){const mx=Math.max(1e-9,...rows.map(r=>Math.abs(r[2]||0)),Math.abs(total||0));
  const bar=v=>{const w=Math.round(Math.abs(v||0)/mx*50*10)/10;return `<span class="bz"><i class="${(v||0)>=0?'p':'n'}" style="width:${w}%;${(v||0)>=0?'left:50%':'right:50%'}"></i></span>`};
  return `<div class="dkwd">${rows.map(r=>`<div class="r"><span class="l"><b>${dkE(r[0])}</b>${r[1]?`<small>${dkE(r[1])}</small>`:''}</span>${bar(r[2])}<span class="v ${(r[2]||0)>=0?'up':'dn'}">${unit==='pts'?dkPW(r[2]).replace('%',' pts'):dkSg(r[2])}</span></div>`).join('')}
    ${dkHas(total)?`<div class="r t"><span class="l"><b>${dkE(totalLab)}</b></span>${bar(total)}<span class="v ${total>=0?'up':'dn'}">${unit==='pts'?dkPW(total).replace('%',' pts'):dkSg(total)}</span></div>`:''}</div>`}
// ranks 0-100: rows of [label, what it is, rank]
function dkWRk(rows){return `<div class="dkwr">${rows.map(r=>`<div class="r"><span class="l"><b>${dkE(r[0])}</b>${r[1]?`<small>${dkE(r[1])}</small>`:''}</span><span class="bz"><i style="width:${dkHas(r[2])?Math.max(1,Math.min(100,r[2])):0}%"></i><em></em></span><span class="v">${dkHas(r[2])?dkInt(r[2]):'—'}</span></div>`).join('')}</div>`}
const dkWSec=(t,v,node,body)=>`<section class="dkws"><h3 class="dkgh">${dkE(t)}${dkHas(v)?`<span class="dkwv">${v}</span>`:''}${node?`<button type="button" class="dkwl" data-dkeng="${dkE(node)}">The layer ›</button>`:''}</h3>${body}</section>`;
const dkWEq=parts=>`<p class="dkweq">${parts.map(p=>Array.isArray(p)?`<span class="${p[1]||''}">${p[0]}</span>`:`<i>${p}</i>`).join('')}</p>`;
const dkWAreaKey=(W,al)=>Object.keys(W.areas).find(k=>k.toLowerCase()===String(al||'').toLowerCase());

function dkWReading(r,side){if(!r)return dkNoteP('No reading: the area has too few sales this year.');
  const row=p=>`<tr><th scope="row">${dkE(p.label)}${p.shown?`<small>${dkE(p.shown)}</small>`:''}</th><td class="tn">${dkInt(p.rank)}</td><td class="tn">× ${dkSg(p.weight).replace(/(\.\d{2})$/,'$1')}</td><td class="tn ${p.push>=0?'up':'dn'}">${dkW2(p.push)}</td></tr>`;
  return `<div class="dktw"><table class="dktb dkwt"><caption>${dkE(side)}</caption><thead><tr><th scope="col">Part</th><th scope="col">Rank</th><th scope="col">Weight</th><th scope="col">Push</th></tr></thead>
    <tbody><tr><th scope="row">Constant</th><td></td><td></td><td class="tn">${dkW2(r.const)}</td></tr>${r.parts.map(row).join('')}
    <tr class="t"><th scope="row">Total, ranked among ${dkInt(r.of)} areas</th><td></td><td class="tn">${dkW2(r.raw)}</td><td class="tn"><b>${dkInt(r.value)}</b></td></tr></tbody></table></div>`}

function dkWhyArea(W,a){const ph=W.market||{},L=W.labels||{};
  const st=`<div class="dkst dkegst">${dkStat('Gravity',a.gravity&&dkHas(a.gravity.value)?dkInt(a.gravity.value):'—',a.gravity?`${(a.gravity.strong||[]).length} of 3 strong`:'')}${dkStat('Money',a.money?dkInt(a.money.value):'—','')}${dkStat('Area score',a.area_score&&dkHas(a.area_score.value)?dkInt(a.area_score.value):'—','')}${dkStat('Phase reading',a.reading?dkInt(a.reading.value):'—',`if it turns ${a.if_turns?dkInt(a.if_turns.value):'—'}`)}${dkStat('People',dkInt(a.people.value),'')}${dkStat('Life',a.life?dkInt(a.life.value):'—',a.life?`arrivals ${dkInt(a.life.arrivals)}`:'')}${dkStat('Supply ahead',dkHas(a.supply.pct)?dkInt(a.supply.pct)+'%':'—',dkHas(a.supply.units_due_5y)?dkInt(a.supply.units_due_5y)+' homes due in 5 yrs':'')}</div>`;
  const AS=a.area_score;
  const s1=dkWSec('Area score',AS?dkInt(AS.value):null,'area_score',AS?`${dkWRk(AS.parts.map(p=>[p.label,dkHas(p.value)?`${dkInt(p.value)} among the areas; the bar is its rank across Dubai's projects`:'not read',p.rank]))}
      ${dkWEq([[`Average of the three ranks ${dkHas(AS.mean)?AS.mean.toFixed(1):'—'}`],'=',[`Area score ${dkInt(AS.value)}`,'b']])}${dkNoteP('How: '+W.how.area_score)}`:dkNoteP('No Area score: no project in this area has a Forward Score yet.'));
  const s2=dkWSec(`Phase reading`,a.reading?dkInt(a.reading.value):null,'phase',`<div class="dkw2c">${dkWReading(a.reading,`Now: ${ph.phase} market, ${ph.side} side`)}${dkWReading(a.if_turns,`If it turns ${String(ph.if_turns||'').toLowerCase()}`)}</div>${dkNoteP('How: '+W.how.reading)}`);
  const s3=dkWSec('People Gravity',dkInt(a.people.value),'people',`${dkWRk(a.people.parts.map(p=>[(L.people||{})[p[0]]||p[0],'',p[1]]))}${dkNoteP('How: '+W.how.people)}`);
  const s4=a.life?dkWSec('Life Gravity',dkInt(a.life.value),'life',`${dkWRk(a.life.parts.map(p=>[(L.life||{})[p[0]]||p[0],p[2]||'',p[1]]))}${dkWEq([[`Arrivals ${dkInt(a.life.arrivals)}`],'·',['new places against two years earlier, ranked']])}${dkNoteP('How: '+W.how.life)}`):'';
  const Mo=a.money,Gv=a.gravity;
  const s0=Gv?dkWSec('Gravity',dkHas(Gv.value)?dkInt(Gv.value):'—','gravity',`${dkWRk(Gv.parts.map(p=>[(L.gravity||{})[p[0]]||p[0],(Gv.strong||[]).includes(p[0])?'strong: in the top third':'',p[1]]))}
      ${dkWEq([['a third each'],'→',['ranked again among the areas'],'=',[`Gravity ${dkHas(Gv.value)?dkInt(Gv.value):'— (one layer missing)'}`,'b'],'·',[`${(Gv.strong||[]).length} of 3 strong`]])}${dkNoteP('How: '+W.how.gravity)}`):'';
  const sM=Mo?dkWSec('Money Gravity',dkInt(Mo.value),'money',`${dkWRk(Mo.parts.map(p=>[(L.money||{})[p[0]]||p[0],p[2]||'',p[1]]))}
      <div class="dkwwatch">${dkWRk(Mo.watch.map(p=>[(L.money||{})[p[0]]||p[0],p[2]||'',p[1]]))}</div>${dkNoteP('How: '+W.how.money)}`):'';
  const s5=dkWSec('Supply ahead',dkHas(a.supply.pct)?dkInt(a.supply.pct)+'%':null,'supply',dkNoteP(`${dkHas(a.supply.units_due_5y)?dkInt(a.supply.units_due_5y)+' homes due within 5 years against the homes finished here, weighted by how soon; rank '+dkInt(a.supply.rank)+' of the areas. ':''}A warning beside the scores, not part of them.`));
  return `<section class="dkhd"><div><button type="button" class="dkegb" data-dkew="">← Back</button><p class="k">Why this score · Area</p><h1>${dkE(a.area)}</h1>
    <p class="lead">${dkInt(a.home_sales_ytd)} home sales this year. Each number is broken into the parts the engine made it from.</p></div></section>${st}${s0}${s1}${s2}${sM}${s3}${s4}${s5}`}

function dkWProj(W,p,opts){const L=W.labels||{},f=p.forward,m=p.model,t=p.timing,d=p.dubai,o=opts||{};
  const ak=dkWAreaKey(W,p.area_l);
  const sF=dkWSec(`Forward Score ${f.score}/10`,`top ${dkInt(100-f.dubai_pct)}%`,'forward',`${dkWDiv(f.parts.map(x=>[(L.forward||{})[x[0]]||x[0],x[1],x[2]]),'z',f.total,'Forward Score, before ranking')}
      ${dkWEq([[`Ranked across ${dkInt(f.of)} Dubai projects`],'→',[`ahead of ${dkInt(f.dubai_pct)}%`,'b'],'→',[`Forward Score ${f.score}/10`]])}${dkNoteP('How: '+W.how.forward)}`);
  const sM=dkWSec('Inside the model',`${dkPW(m.pred_pts).replace('%',' pts')}`,'forward',`${dkWDiv(m.inputs.map(x=>[dkCap1((L.inputs||{})[x[0]]||x[0]),x[1],x[2]]).concat(m.other&&m.other.n?[[`${m.other.n} other inputs`,'together',m.other.pts]]:[]),'pts',dkHas(m.pred_pts)&&dkHas(m.avg_pts)?m.pred_pts-m.avg_pts:null,'Against the average Dubai project')}
      ${dkWEq([[`Dubai average ${dkPW(m.avg_pts).replace('%',' pts')}`],'+',['the pushes'],'=',[`this project ${dkPW(m.pred_pts).replace('%',' pts')}`,'b'],'·',['expected 12-month price change against its area']])}${dkNoteP('How: '+W.how.model)}
      ${f.lookalikes?`<p class="dkwla"><b>Look-alike projects</b> (what similar projects did next, against their areas): ${dkE(f.lookalikes)}</p>`:''}`);
  const sT=dkWSec('Buy / Hold / Wait',t.value?dkTm(t.value):null,'timing',`${dkWEq([[`Forward Score ahead of ${dkInt(t.dubai_pct)}% of Dubai`],'+',[`stage: ${t.stage||'—'}${t.price_pos?', '+t.price_pos:''}`],'+',[`usual next 12 months at that stage ${dkHas(t.path_next_pct)?dkPW(t.path_next_pct).replace('%',' pts'):'not known'}`],'=',[t.value||'—','b']])}${dkNoteP('The rule: '+W.timing_rule)}${o.timingNote?dkNoteP(o.timingNote):''}`);
  const sD=d?dkWSec('Atlas Outlook across Dubai',dkInt(d.value),'outlook',`${d.basis==='area and project'?`<div class="dkwd2">
        <div><b>The area</b><small>Area score ${dkInt(d.area_score)}, ranked across Dubai's projects, half of it</small><span>${dkW2(d.area_part)}</span></div><i>+</i>
        <div><b>The project</b><small>Forward rank ${dkInt(d.fwd_in_area)} among ${dkInt(d.in_area_of)} projects in its area, half of it</small><span>${dkW2(d.project_part)}</span></div><i>=</i>
        <div class="b"><b>${dkW2(d.combined)}</b><small>ranked across ${dkInt(d.of)} Dubai projects</small><span>${dkInt(d.value)}</span></div></div>`:dkNoteP('Its area has no reading yet, so the Dubai Outlook is its Forward rank across Dubai alone.')}
      ${dkWEq([[`Odds of beating Dubai: ${dkOdd(d.odds_beat_dubai_1y_pct)} over 1 year, ${dkOdd(d.odds_beat_dubai_3y_pct)} over 3`]])}${dkNoteP('How: '+W.how.dubai)}${ak?`<p><button type="button" class="dkbtn sm" data-dkew="${dkE('a:'+ak)}">Why ${dkE(ak)} scores what it does ›</button></p>`:''}`):'';
  return {sF,sM,sT,sD,ak}}

function dkWhyBuilding(W,b){const p=W.projects[String(b.pn)],ea=(W.engine_areas||{})[b.area_id]||{},o=b.outlook,r=b.rating;
  const st=`<div class="dkst dkegst">${dkStat('Atlas rating',r.value?dkRt(r.value):'pending',r.today?'today '+r.today:'')}${dkStat('Outlook in area',dkHas(o.value)?dkInt(o.value):'—',o.fifth||'')}${dkStat('Across Dubai',p&&p.dubai?dkInt(p.dubai.value):'—','')}${dkStat('Buy / Hold / Wait',b.timing.value?dkTm(b.timing.value):'—','')}</div>`;
  let sR;
  if(!dkHas(o.value))sR=dkWSec('Atlas rating','pending','atlas_rating',dkNoteP(`No Forward Score yet: fewer than 5 flat sales in the last 6 months, so no Outlook, odds or rating.${b.value_signal?` Shown instead: a value signal of ${dkInt(b.value_signal.value)} (${b.value_signal.source==='alpha'?'Alpha: yield and cheapness':'cheapness against its area'}), which had no reliable edge in the back-test.`:''}`));
  else sR=dkWSec('Atlas rating',dkRt(r.value),'atlas_rating',`${dkWEq([[`Outlook in area ${dkInt(o.value)}`],'→',[`band ${r.uncapped}${r.band?` (${r.band.from}–${r.band.to})`:''}`],'→',[`Risk ${r.risk||'—'}: ${r.capped?'caps it at '+r.cap:r.cap?'cap '+r.cap+' not reached':'no cap'}`],'=',[r.value,'b']])}
      ${dkNoteP(`How: ${W.how.rating} Today's rating, which Atlas Outlook replaces after the trial month: ${r.today||'—'}.`)}`);
  const sO=dkHas(o.value)?dkWSec('Outlook in its area',dkInt(o.value),'outlook',`${dkWEq([[`Forward Score rank among the ${dkInt(o.of)} buildings in ${ea.name||''} that have one`],'=',[dkInt(o.value),'b'],'·',[o.fifth||''],'·',[`beat the area ${dkOdd(o.odds_beat_area_1y_pct)} over 1 year${dkHas(o.odds_beat_area_3y_pct)?', '+dkOdd(o.odds_beat_area_3y_pct)+' over 3':''}`]])}
      ${o.source==='forward (5-9 sales)'?dkNoteP(`Read from ${dkInt(o.n6)} sales in 6 months (5 to 9): thin, so it carries the weaker odds of such projects.`):''}${dkNoteP('How: '+W.how.outlook)}`):'';
  const P=p?dkWProj(W,p,{timingNote:b.timing.basis&&b.timing.basis!=='Forward and price path (learned)'?'Here: '+b.timing.basis+'.':''}):null;
  return `<section class="dkhd"><div><button type="button" class="dkegb" data-dkew="">← Back</button><p class="k">Why this score · Building in ${dkE(ea.name||'')}</p><h1>${dkE(b.name)}</h1>
    <p class="lead">${p?`Project: ${dkE(p.name)}${p.n6?` · ${dkInt(p.n6)} flat sales in 6 months`:''}. `:''}Buildings in one project share its Forward Score and Dubai Outlook; the rating and Risk are the building's.</p></div></section>
    ${st}${sR}${sO}${P?P.sF+P.sM+P.sT+P.sD:''}${!(P&&P.ak)&&ea.dld_area&&W.areas[ea.dld_area]?`<p><button type="button" class="dkbtn sm" data-dkew="${dkE('a:'+ea.dld_area)}">Why ${dkE(ea.dld_area)} scores what it does ›</button></p>`:''}`}

function dkWhyProject(W,p){const P=dkWProj(W,p,{});
  const st=`<div class="dkst dkegst">${dkStat('Across Dubai',p.dubai?dkInt(p.dubai.value):'—','')}${dkStat('Forward Score',p.forward.score+'/10','')}${dkStat('Buy / Hold / Wait',p.timing.value?dkTm(p.timing.value):'—','')}</div>`;
  return `<section class="dkhd"><div><button type="button" class="dkegb" data-dkew="">← Back</button><p class="k">Why this score · Project</p><h1>${dkE(p.name)}</h1>
    <p class="lead"><span class="cap">${dkE(p.area_l)}</span>${p.n6?` · ${dkInt(p.n6)} flat sales in 6 months`:''}.</p></div></section>${st}${P.sD}${P.sF}${P.sM}${P.sT}`}

function dkWhyPage(id){const W=DK.wy,k=id.slice(2),t=id[0];
  const x=t==='a'?W.areas[k]:t==='b'?W.buildings[k]:W.projects[k];
  const body=!x?`<div class="dkmsg"><h1>No breakdown for this one</h1><p>The engine did not write parts for it.</p><button type="button" class="dkbtn" data-dkew="">Back</button></div>`:
    t==='a'?dkWhyArea(W,x):t==='b'?dkWhyBuilding(W,x):dkWhyProject(W,x);
  return `${body}<p class="dknt">From engine-why.json · engine ${dkE(W.engine)} · data to ${dkDate(W.data_as_of)}. The Desk shows the engine's own parts; it works nothing out.</p>`}

const DKECSS=`
.dkeg0{display:flex;flex-direction:column;gap:12px;max-width:1240px}
.dkegd{margin:0;font:500 11px "IBM Plex Mono",monospace;color:var(--dkn);white-space:nowrap}
.dkegl{display:flex;flex-wrap:wrap;gap:6px 14px;font:500 11px "IBM Plex Mono",monospace;color:var(--dkl)}
.dkegl span{display:inline-flex;align-items:center;gap:6px}.dkegl b{color:#f2fbff;font-weight:600}
.dkegl i,.dkegc .st i,.dkegs i,.dkegk i{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--ec,var(--dkl))}
.dkegl .wk i{width:16px;height:0;border-radius:0;border-top:1.5px dashed var(--dkn);background:none}.dkegl .tr i{width:16px;height:10px;border-radius:3px;border:1px dashed var(--dkl);background:none}
#desk .ok{--ec:#9ff0ff}#desk .ok2{--ec:#5fb8cc}#desk .md{--ec:#ffc861}#desk .ds{--ec:#9fb6c8}#desk .bd{--ec:#ff8a7f}#desk .src{--ec:#a78bfa}
.dkegw{overflow-x:auto;border:1px solid var(--dke);border-radius:8px;background:rgba(4,10,19,.55);padding:6px}
svg.dkeg{display:block}
svg.dkeg .ch{font:600 9.5px "IBM Plex Mono",monospace;letter-spacing:.14em;fill:var(--dkn)}
svg.dkeg path.eg{fill:none;stroke:rgba(150,205,255,.28);stroke-width:1.2}
svg.dkeg path.eg.wk{stroke-dasharray:4 4;stroke:rgba(150,205,255,.18)}
svg.dkeg marker path{fill:rgba(150,205,255,.45)}
svg.dkeg.hv path.eg{opacity:.18}svg.dkeg.hv path.eg.on{opacity:1;stroke:var(--dkc);stroke-width:1.8}
svg.dkeg.hv g.en{opacity:.45}svg.dkeg.hv g.en.on{opacity:1}
svg.dkeg g.en{cursor:pointer;outline:none}
svg.dkeg g.en rect{fill:rgba(9,20,34,.92);stroke:var(--ec,var(--dke2));stroke-opacity:.55;stroke-width:1}
svg.dkeg g.en.tr rect{stroke-dasharray:5 3}
svg.dkeg g.en:hover rect,svg.dkeg g.en:focus rect{stroke-opacity:1;fill:rgba(14,30,48,.95)}
svg.dkeg g.en circle{fill:var(--ec,var(--dkl))}
svg.dkeg g.en .t{font:600 12.5px "IBM Plex Sans",sans-serif;fill:#f2fbff}
svg.dkeg g.en .s{font:500 10px "IBM Plex Mono",monospace;fill:var(--dkl)}
.dkegcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
.dkegc{display:flex;flex-direction:column;gap:4px;padding:11px 13px;border:1px solid var(--dke);border-left:3px solid var(--ec,var(--dke2));border-radius:7px;background:var(--dkp)}
.dkegc:hover{border-color:var(--dke2);border-left-color:var(--ec)}
.dkegc b{font:600 14px "IBM Plex Sans",sans-serif;color:#f2fbff}.dkegc .q{font-size:12.5px;color:var(--dkl)}
.dkegc .st{display:flex;align-items:center;gap:6px;font:500 10.5px "IBM Plex Mono",monospace;color:var(--ec)}
.dkegc .fg{font:500 11.5px "IBM Plex Mono",monospace;color:var(--dkl)}
.dkegb{margin-bottom:8px;font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--dkc)}
.dkegs{display:inline-flex;align-items:center;gap:7px;align-self:flex-start;padding:5px 11px;border:1px solid var(--ec);border-radius:14px;font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.06em;color:var(--ec);white-space:nowrap}
.dkegw2{margin:0;max-width:820px;font-size:14px;line-height:1.55;color:#dceaf5}
.dkegfl{display:grid;grid-template-columns:1fr auto 1fr;gap:14px;align-items:center;padding:14px;border:1px solid var(--dke);border-radius:8px;background:rgba(4,10,19,.5)}
.dkegfl>div{display:flex;flex-direction:column;gap:6px;min-width:0}
.dkegfl>div:first-child{align-items:flex-end}.dkegfl>div:last-child{align-items:flex-start}
.dkegst .dkst1 b{font:600 16px/1.3 "IBM Plex Sans",sans-serif;letter-spacing:0}
.dkegfl .me{align-items:center;padding:12px 18px;border:1.5px solid var(--ec);border-radius:8px;background:rgba(9,20,34,.9);text-align:center}
.dkegfl .me b{font:600 15px "IBM Plex Sans",sans-serif;color:#f2fbff}.dkegfl .me span{font:500 10.5px "IBM Plex Mono",monospace;color:var(--dkl)}
.dkegk{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:100%;padding:6px 10px;border:1px solid var(--dke);border-radius:6px;background:var(--dkp);font:600 12.5px "IBM Plex Sans",sans-serif;color:#f2fbff}
.dkegk:hover{border-color:var(--ec)}.dkegk.wk{border-style:dashed;opacity:.8}
.dkegk small{flex-basis:100%;font:500 10.5px "IBM Plex Mono",monospace;color:var(--dkl)}
.dkegy{display:flex;gap:4px;overflow-x:auto;padding:4px 0}
.dkegy span{position:relative;flex:1 0 46px;height:128px;border:1px solid var(--dke);border-radius:5px;background:rgba(6,16,28,.6)}
.dkegy span::after{content:"";position:absolute;left:4px;right:4px;top:50%;border-top:1px solid rgba(150,205,255,.2)}
.dkegy i{position:absolute;left:30%;width:40%;border-radius:2px}.dkegy i.p{background:#9ff0ff}.dkegy i.n{background:#ff8a7f}
.dkegy b{position:absolute;top:4px;left:0;right:0;text-align:center;font:600 10px "IBM Plex Mono",monospace;color:#f2fbff}
.dkegy em{position:absolute;bottom:4px;left:0;right:0;text-align:center;font:500 9.5px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkn)}
.dkegt thead th button{font:inherit;color:inherit;letter-spacing:inherit;text-transform:inherit}
.dkegt thead th button[aria-pressed="true"]{color:var(--dkc)}
.dkegt td.wr{white-space:normal;min-width:260px;font-size:12px;color:var(--dkl)}.dkegt small.dkegm{display:none;font-size:11px}
.dkegt td .up{color:var(--dkbuy)}.dkegt td .dn{color:var(--dkwait)}
.dkegf{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:0;font-size:12px;color:var(--dkn)}
.dkegf .dkbtn{margin-top:0}
.dkewl{font:inherit;color:inherit;text-align:left;text-decoration:underline;text-decoration-color:rgba(150,205,255,.35);text-underline-offset:3px}
.dkewl:hover{color:var(--dkc);text-decoration-color:var(--dkc)}
.dkws{display:flex;flex-direction:column;gap:8px;padding-top:4px}
.dkws .dkgh{display:flex;align-items:center;gap:10px}
.dkwv{font:600 13px "IBM Plex Mono",monospace;letter-spacing:0;color:#f2fbff;text-transform:none}
.dkwl{margin-left:auto;font:600 10px "IBM Plex Mono",monospace;letter-spacing:.1em;color:var(--dkc);text-transform:uppercase}
.dkwd,.dkwr{display:flex;flex-direction:column;border:1px solid var(--dke);border-radius:8px;background:rgba(4,10,19,.5);overflow:hidden}
.dkwd .r,.dkwr .r{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(120px,1.4fr) 76px;gap:12px;align-items:center;padding:8px 12px;border-top:1px solid var(--dke)}
.dkwd .r:first-child,.dkwr .r:first-child{border-top:0}
.dkwd .r.t{background:rgba(14,30,48,.7)}
.dkwd .l,.dkwr .l{display:flex;flex-direction:column;min-width:0}
.dkwd .l b,.dkwr .l b{font:600 13px "IBM Plex Sans",sans-serif;color:#f2fbff}
.dkwd .l small,.dkwr .l small{font-size:11.5px;color:var(--dkl)}
.dkwd .bz,.dkwr .bz{position:relative;height:14px;border-radius:3px;background:rgba(150,205,255,.06)}
.dkwd .bz::after{content:"";position:absolute;left:50%;top:-3px;bottom:-3px;border-left:1px solid rgba(150,205,255,.35)}
.dkwd .bz i{position:absolute;top:2px;bottom:2px;border-radius:2px}.dkwd .bz i.p{background:#9ff0ff}.dkwd .bz i.n{background:#ff8a7f}
.dkwr .bz i{position:absolute;left:0;top:2px;bottom:2px;border-radius:2px;background:#5fb8cc}
.dkwr .bz em{position:absolute;left:50%;top:-3px;bottom:-3px;border-left:1px dashed rgba(150,205,255,.3)}
.dkwd .v,.dkwr .v{text-align:right;font:600 12.5px "IBM Plex Mono",monospace;color:#f2fbff}
.dkwd .v.up{color:var(--dkbuy)}.dkwd .v.dn{color:var(--dkwait)}
.dkweq{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0;font:500 12.5px "IBM Plex Mono",monospace;color:var(--dkl)}
.dkweq span{padding:4px 9px;border:1px solid var(--dke);border-radius:5px;background:var(--dkp);color:#dceaf5}
.dkweq span.b{border-color:var(--dkc);color:#f2fbff;font-weight:600}
.dkweq i{font-style:normal;color:var(--dkn)}
.dkw2c{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.dkwt caption{caption-side:top;text-align:left;padding:8px 12px;font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--dkc)}
.dkwt th small{display:block;font-size:11px;font-weight:400;color:var(--dkl)}
.dkwt td.up{color:var(--dkbuy)}.dkwt td.dn{color:var(--dkwait)}.dkwt tr.t th,.dkwt tr.t td{background:rgba(14,30,48,.7)}
.dkwd2{display:flex;flex-wrap:wrap;align-items:stretch;gap:8px}
.dkwd2>div{flex:1 1 200px;display:flex;flex-direction:column;gap:3px;padding:10px 12px;border:1px solid var(--dke);border-radius:7px;background:var(--dkp)}
.dkwd2>div.b{border-color:var(--dkc)}
.dkwd2 b{font:600 13px "IBM Plex Sans",sans-serif;color:#f2fbff}.dkwd2 small{font-size:11.5px;color:var(--dkl)}
.dkwd2 span{margin-top:auto;font:600 18px "IBM Plex Mono",monospace;color:#f2fbff}
.dkwd2>i{align-self:center;font:600 16px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkn)}
.dkwla{margin:0;font-size:12.5px;line-height:1.5;color:var(--dkl)}.dkwla b{color:#f2fbff}
.dkwd .v,.dkwr .v{white-space:nowrap}
@media (max-width:899px){.dkw2c{grid-template-columns:1fr}.dkwd .r,.dkwr .r{grid-template-columns:minmax(0,1fr) 64px 78px;gap:8px;padding:8px 10px}.dkwd .v,.dkwr .v{font-size:11.5px}.dkwd2>i{display:none}}
svg.dkeg .grp rect{fill:rgba(127,227,245,.05);stroke:rgba(127,227,245,.45);stroke-dasharray:5 4}
svg.dkeg .grp text{font:700 9.5px "IBM Plex Mono",monospace;letter-spacing:.16em;fill:#7fe3f5}
.dkegcs.gv .dkegc{background:linear-gradient(180deg,rgba(127,227,245,.07),var(--dkp))}
.dkegst2{display:inline-flex;gap:3px}.dkegst2 i{width:18px;height:18px;display:inline-grid;place-items:center;border:1px solid var(--dke);border-radius:4px;font:700 10px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkn)}
.dkegst2 i.on{border-color:#7fe3f5;color:#04121c;background:#7fe3f5}
.dkgvl{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.dkgvl>div{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px;border:1px solid var(--dke);border-radius:7px;background:var(--dkp)}
.dkgvl b{font:600 12px "IBM Plex Sans",sans-serif;color:#f2fbff}.dkgvl em{font:700 15px "IBM Plex Mono",monospace;font-style:normal;color:#9ff0ff}.dkgvl small{font-size:11px;color:var(--dkl)}
.dkgvl .bz{position:relative;width:34px;height:80px;border-radius:4px;background:rgba(150,205,255,.06)}
.dkgvl .bz::after{content:"";position:absolute;left:-4px;right:-4px;top:50%;border-top:1px dashed rgba(150,205,255,.35)}
.dkgvl .bz i{position:absolute;left:0;right:0;bottom:0;border-radius:3px;background:#4cc3dd}
.dkgva{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0;font-size:12.5px;color:var(--dkl)}.dkgva .dkegk{width:auto}
.dkmm{display:flex;align-items:flex-end;gap:6px;height:190px;padding:10px 10px 0;border:1px solid var(--dke);border-radius:8px;background:rgba(4,10,19,.5);overflow-x:auto}
.dkmm .c{flex:1 0 34px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:3px}
.dkmm .st{display:flex;flex-direction:column;width:70%;min-height:2px;border-radius:3px 3px 0 0;overflow:hidden}
.dkmm .st i{display:block;min-height:1px}
.dkmm b{font:600 10px "IBM Plex Mono",monospace;color:#f2fbff}.dkmm em{font:500 9.5px "IBM Plex Mono",monospace;font-style:normal;color:var(--dkn);padding-bottom:6px}
.dkmml{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11.5px;color:var(--dkl)}.dkmml span{display:inline-flex;align-items:center;gap:5px}.dkmml i{width:10px;height:10px;border-radius:2px}
.dkmmvs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.dkmmv{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1px solid var(--dke);border-radius:7px;background:var(--dkp)}
.dkmmv>b{margin-bottom:4px;font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--dkc)}
.dkmmv p{display:flex;justify-content:space-between;gap:8px;margin:0;font-size:12.5px;color:#dceaf5}.dkmmv em{font:600 11.5px "IBM Plex Mono",monospace;font-style:normal;white-space:nowrap}
.dkmmv em.up,.dkegt span.up{color:var(--dkbuy)}.dkmmv em.dn,.dkegt span.dn{color:var(--dkwait)}
.dkwwatch{opacity:.7}
@media (max-width:899px){.dkmmvs{grid-template-columns:1fr}.dkgvl{grid-template-columns:repeat(2,1fr)}}
@media (max-width:899px){.dkegfl{grid-template-columns:1fr}.dkegfl .me{order:-1}.dkegfl>div:first-child,.dkegfl>div:last-child{align-items:stretch}.dkegk{width:100%}.dkegw{display:none}.dkegcs{grid-template-columns:1fr}
  .dkegt td.wr,.dkegt thead th:has([data-dkes="life_why"]),.dkegt thead th:has([data-dkes="value_signal_source"]){display:none}.dkegt small.dkegm{display:block;max-width:220px;white-space:normal;color:var(--dkl)}}
`;
