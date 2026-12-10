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
  const W=168,H=42,GX=64,GY=8,tall=Math.max(...cols.map(c=>c.length)),hh=tall*(H+GY)-GY,xy={};
  cols.forEach((c,ci)=>{const top=(hh-(c.length*(H+GY)-GY))/2;c.forEach((id,i)=>xy[id]={x:ci*(W+GX),y:top+i*(H+GY)})});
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
      <rect width="${L.W}" height="${L.H}" rx="6"/><circle cx="12" cy="15" r="3.5"/><text class="t" x="22" y="19">${dkE(n.short||n.name)}</text>
      <text class="s" x="12" y="34">${dkE(dkEgShort(n))}${n.trial?' · trial':''}</text></g>`}).join('');
  const allOut=c=>c.every(id=>by[id].kind==='output'),firstOut=L.cols.findIndex(allOut);
  const heads=L.cols.map((c,i)=>{const lab=i===0?'Data':i===1?'Layers':allOut(c)?(i===firstOut?'What agents see':''):'Built from layers';
    return lab?`<text class="ch" x="${i*(L.W+64)+P}" y="12">${dkE(lab.toUpperCase())}</text>`:''}).join('');
  return `<div class="dkegw"><svg class="dkeg" viewBox="0 0 ${L.w+2*P} ${L.h+2*P+22}" width="${L.w+2*P}" height="${L.h+2*P+22}" role="group" aria-label="The Atlas Engine: data, layers and outputs">
    <defs><marker id="dkEgA" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 z"/></marker></defs>
    ${heads}<g transform="translate(0,22)">${edges}${boxes}</g></svg></div>`}

function dkEgLegend(g){const c={};g.nodes.forEach(n=>c[n.status]=(c[n.status]||0)+1);
  return `<div class="dkegl">${Object.entries(DKEST).filter(([k])=>c[k]).map(([k,[n,cl]])=>`<span class="${cl}"><i></i>${dkE(n)} <b>${c[k]}</b></span>`).join('')}<span class="wk"><i></i>Not carried into Atlas Outlook</span><span class="tr"><i></i>On trial</span></div>`}

// the overview: the map, then every box as a card (the phone reads the cards)
function dkEgOver(g){const L=dkEgLayout(g);
  const card=n=>{const st=DKEST[n.status]||['',''];return `<button type="button" class="dkegc ${st[1]}" data-dkeng="${dkE(n.id)}"><span class="k">${dkE(DKEKIND[n.kind]||'')}${n.level?' · '+dkE(n.level):''}</span><b>${dkE(n.name)}</b>
    ${n.question&&n.question!=='–'?`<span class="q">${dkE(n.question)}</span>`:''}<span class="st"><i></i>${dkE(n.kind==='source'?dkEgShort(n):n.status_text)}</span>${n.proof&&n.proof.figure?`<span class="fg">${dkE(n.proof.figure)}</span>`:''}</button>`};
  const grp=[['source','Data'],['layer','Layers'],['output','What agents see']];
  return `<section class="dkhd"><div><p class="k">Atlas Desk · the engine without the map</p><h1>Engine</h1>
      <p class="lead">${dkE(g.what)} Tap a box for its page: what it answers, what goes in and out, its proof year by year, and every value it gives.</p></div>
      <p class="dkegd">Engine ${dkE(g.engine)} · data to ${dkDate(g.data_as_of)}</p></section>
    ${dkEgLegend(g)}${dkEgMap(g)}
    ${grp.map(([k,n])=>`<h3 class="dkgh">${n}<span>${g.nodes.filter(x=>x.kind===k).length}</span></h3><div class="dkegcs">${g.nodes.filter(x=>x.kind===k).map(card).join('')}</div>`).join('')}
    <p class="dknt">Figures are rank correlations on the clean back-test unless the box says otherwise: 0 is no edge, +0.10 is useful, +0.25 is strong for a 3-year price call. ${L.cols.length} columns from the arrows in engine-graph.json.</p>`}

// ---- one box's page ----
const DKETB={   // the values each layer gives, from the files the Desk already reads: [key, column, format, title]
  phase:[['reading_now','Reading now','rk'],['reading_if_turns','If it turns','rk'],['momentum_pct','Last year','pct'],['price_aed_sqm','AED/m²','int'],['home_sales_ytd','Home sales','int']],
  people:[['people','People','rk'],['holding','Holding','rk'],['home_sales_ytd','Home sales','int']],
  life:[['life','Life','rk'],['arrivals','Arrivals','rk'],['life_why','What a resident can reach','txt']],
  supply:[['supply_pct','Supply ahead','pc0'],['units_due_5y','Homes due in 5 yrs','int'],['supply_rank','Rank','rk']],
  area_score:[['area_score','Area score','rk'],['reading_now','Phase reading','rk'],['people','People','rk'],['life','Life','rk']],
  b_forward:[['outlook','Forward rank in area','rk'],['odds_beat_area_1y_pct','Beat area, 1 yr','odd'],['odds_beat_area_3y_pct','3 yrs','odd'],['n6','Sales, 6 mo','int']],
  b_alpha:[['value_signal','Value signal','rk'],['value_signal_source','From','txt']],
  b_quality:[['quality','Quality','w']],b_liquidity:[['liquidity','Liquidity','w']],b_risk:[['risk','Risk','risk']],
  b_atlas_rating:[['rating_v3','Atlas rating','rt'],['rating_v3_uncapped','Before the risk cap','rt'],['outlook','Outlook','rk'],['odds_beat_area_1y_pct','Beat area, 1 yr','odd']],
  b_timing:[['timing_v3','Atlas Outlook','tm'],['timing_today','Today','tm']],
  b_market_atlas:[['rating','Today’s rating','rt'],['quality','Quality','w'],['liquidity','Liquidity','w']],
  b_outlook:[['outlook','Outlook in area','rk'],['outlook_dubai','Across Dubai','rk'],['odds_beat_area_3y_pct','Beat area, 3 yrs','odd'],['odds_beat_dubai_3y_pct','Beat Dubai, 3 yrs','odd']],
  dubai:[['outlook_dubai','Atlas Outlook','rk'],['odds_beat_dubai_3y_pct','Beat Dubai, 3 yrs','odd'],['area_score','Area score','rk'],['forward_score','Forward today','w']]};
const DKERK={reading_now:1,reading_if_turns:1,people:1,holding:1,life:1,arrivals:1,supply_rank:1,area_score:1,outlook:1,outlook_dubai:1,value_signal:1};
function dkEgCell(v,f){if(!dkHas(v))return '<span class="dkna">—</span>';
  return f==='rk'?`<span class="dkrk2">${dkInt(v)}</span>`:f==='pct'?`<span class="${dkUD(v)}">${dkPW(v)}</span>`:f==='pc0'?`${dkInt(v)}%`:f==='int'?dkInt(v):f==='odd'?dkOdd(v):f==='w'?dkW(v):
    f==='rt'?dkRt(v):f==='tm'?dkTm(v):f==='risk'?dkKb(v):`<span class="tx">${dkE(v)}</span>`}

function dkEgRows(n){const d=DK.td,acc=DK.acc;if(!n.table)return null;
  if(n.table==='value'){const V=(acc||{}).fair_price;if(!V)return {wait:'engine-accuracy.json'};
    return {head:'Area',cols:[['err','Median error','pc1'],['win','Window','txt']],rows:Object.entries(V.by_area_pct||{}).map(([a,v])=>({name:a,v:{err:v,win:V.by_area_window}})),
      note:`Dubai-wide: ${V.result_pct}% against a bar of ${V.bar_pct}%, better than the old method in ${V.half_years_better} of ${V.half_years} half-years. ${V.newest&&V.newest.note?'Newest half-year: '+V.newest.note+'.':''}`}}
  if(!d)return {wait:'engine-today.json'};
  if(['phase','people','life','supply'].includes(n.table)||n.id==='area_score'){const key=n.id==='area_score'?'area_score':n.table;
    return {head:'Area · DLD',cols:DKETB[key],rows:((d.phase||{}).areas||[]).map(a=>({name:a.area,v:a})),def:DKETB[key][0][0]}}
  const O=d.outlook;if(!O)return {wait:'engine-today.json'};
  if(n.id==='outlook'&&(DK.ea==='dubai'||!DK.ea)){DK.ea='dubai';const L=(O.dubai.leaders||[]).concat(O.dubai.laggards||[]);
    return {head:'Project',cols:DKETB.dubai,rows:L.map(r=>({name:r.name||('Project '+r.pn),sub:r.area_l,v:r})),def:'outlook_dubai',areas:true,
      note:`The top and bottom ${dkInt((O.dubai.leaders||[]).length)} of ${dkInt(O.dubai.projects)} projects read across Dubai.`}}
  const cols=DKETB['b_'+n.id];if(!cols)return null;
  const A=O.areas.find(a=>a.id===DK.ea)||O.areas[0];DK.ea=A.id;
  return {head:'Building',cols,rows:(A.buildings||[]).map(b=>({name:b.name||b.engine_building_key,v:b})),def:cols[0][0],areas:true}}

function dkEgTable(n){const T=dkEgRows(n);if(!T)return `<p class="dknt">${n.id==='money'?'Money Gravity has no published values yet: only land purchases passed, and the engine has not put it in a score.':n.id==='gravity_old'?'The old Gravity is not published on its own: it sits inside Alpha at 10% in today’s scores, and Atlas Outlook drops it.':'This box has no table of its own.'}</p>`;
  if(T.wait){const F=DK.files[T.wait]||{};return `<p class="dknt">${F.st===-1?`${dkE(T.wait)} could not be read: ${dkE(F.err)}`:'Reading '+dkE(T.wait)}</p>`}
  const O=(DK.td||{}).outlook,pick=T.areas&&O?`<div class="dkpills" role="group" aria-label="Where">${n.id==='outlook'?`<button type="button" data-dkea="dubai" aria-pressed="${DK.ea==='dubai'}">Dubai</button>`:''}${O.areas.map(a=>`<button type="button" data-dkea="${dkE(a.id)}" aria-pressed="${DK.ea===a.id}">${dkE(a.name)}</button>`).join('')}</div>`:'';
  const key=T.cols.some(c=>c[0]===DK.es)||DK.es==='name'?DK.es:(T.def||T.cols[0][0]),f=(T.cols.find(c=>c[0]===key)||[])[2];
  const ix=(L,v)=>{const i=L.indexOf(v);return i<0?null:-i};
  const val=r=>{const v=r.v[key];return f==='rt'?ix(['AAA','AA','A','BBB','BB','B','CCC','CC','C'],v):f==='risk'?ix(['Low','Medium','High','Severe'],v):f==='tm'?ix(['Buy','Hold','Wait'],v):v};
  const nm=(a,b)=>String(a.name).localeCompare(String(b.name));
  let rows=T.rows.slice();
  rows.sort(key==='name'?(a,b)=>DK.ed?nm(a,b):nm(b,a):(a,b)=>{const x=val(a),y=val(b),hx=dkHas(x),hy=dkHas(y);
    if(hx!==hy)return hx?-1:1;if(!hx)return nm(a,b);const o=typeof x==='string'?String(x).localeCompare(String(y)):x-y;return (DK.ed?o:-o)||nm(a,b)});
  const N=DK.eta?rows.length:Math.min(rows.length,25),shown=rows.slice(0,N);
  const th=(k,l)=>`<th scope="col"><button type="button" data-dkes="${dkE(k)}" aria-pressed="${key===k}">${dkE(l)}${key===k?(DK.ed?' ↑':' ↓'):''}</button></th>`;
  return `${pick}<div class="dktw"><table class="dktb dkpht dkegt"><thead><tr>${th('name',T.head)}${T.cols.map(c=>th(c[0],c[1])).join('')}</tr></thead>
    <tbody>${shown.map(r=>`<tr><th scope="row">${dkE(r.name)}${r.sub?`<small class="cap">${dkE(r.sub)}</small>`:''}${T.cols.filter(c=>c[2]==='txt'&&dkHas(r.v[c[0]])).map(c=>`<small class="dkegm">${dkE(r.v[c[0]])}</small>`).join('')}</th>${T.cols.map(c=>`<td class="${c[2]==='txt'?'wr':'tn'}">${dkEgCell(r.v[c[0]],c[2])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="dkegf"><span>Showing ${dkInt(N)} of ${dkInt(rows.length)} · sorted by ${dkE(key==='name'?T.head:(T.cols.find(c=>c[0]===key)||[])[1])}${DKERK[key]?' (0–100, higher is stronger)':''}</span>${rows.length>25?`<button type="button" class="dkbtn sm" data-dketa="1">${DK.eta?'Show 25':'Show all'}</button>`:''}</p>${T.note?dkNoteP(T.note):''}`}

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
    ${n.kind!=='source'?`<h3 class="dkgh">The values it gives</h3>${dkEgTable(n)}`:''}
    <p class="dknt">From engine-graph.json · engine ${dkE(g.engine)} · data to ${dkDate(g.data_as_of)}.</p>`}

function dkEngine(main,full){main.dataset.v='engine';const F=DK.files['engine-graph.json']||{st:0};
  if(F.st!==2){if(F.st===-1){main.innerHTML=`<div class="dkmsg"><h1>The engine map could not be read</h1><p>${dkE(F.err)}</p><button type="button" class="dkbtn" data-dkretry>Try again</button></div>`;return}
    main.innerHTML='<div class="dkmsg"><p class="k">Reading the engine map</p></div>';dkLoadGraph();return}
  if(DK.eng){dkLoadToday()}
  const g=DK.eg,n=DK.eng&&g.nodes.find(x=>x.id===DK.eng);
  main.innerHTML=`<div class="dkeg0">${n?dkEgPage(g,n):dkEgOver(g)}</div>`;
  if(DK.fx){const el=main.querySelector(DK.fx);DK.fx='';if(el)try{el.focus({preventScroll:true})}catch(e){}}}

function dkEgClick(c){let el;
  if(el=c('[data-dkeng]')){DK.eng=el.dataset.dkeng;DK.es='';DK.ed=false;DK.eta=false;DK.ea=DK.ea||'';if(DK.view!=='engine'){DK.view='engine';dkRender()}else dkPaint(true);const m=document.getElementById('dkMain');if(m)m.scrollTop=0;return true}
  if(el=c('[data-dkes]')){const k=el.dataset.dkes;if(el.getAttribute('aria-pressed')==='true')DK.ed=!DK.ed;else DK.ed=k==='name';DK.es=k;DK.fx=`[data-dkes="${k}"]`;dkPaint();return true}
  if(el=c('[data-dketa]')){DK.eta=!DK.eta;DK.fx='[data-dketa]';dkPaint();return true}
  if(el=c('[data-dkea]')){DK.ea=el.dataset.dkea;DK.es='';DK.ed=false;DK.eta=false;DK.fx=`[data-dkea="${DK.ea}"]`;dkPaint();return true}
  return false}
// pointing at a box lights its arrows
function dkEgHover(e){const g=e.target.closest&&e.target.closest('[data-dkegn]'),svg=e.currentTarget.querySelector&&e.currentTarget.querySelector('svg.dkeg');if(!svg)return;
  const id=g?g.dataset.dkegn:'';svg.classList.toggle('hv',!!id);
  for(const p of svg.querySelectorAll('path.eg'))p.classList.toggle('on',!!id&&(p.dataset.s===id||p.dataset.d===id));
  for(const b of svg.querySelectorAll('g.en'))b.classList.toggle('on',!!id&&(b.dataset.dkegn===id||[...svg.querySelectorAll(`path.eg.on`)].some(p=>p.dataset.s===b.dataset.dkegn||p.dataset.d===b.dataset.dkegn)))}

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
@media (max-width:899px){.dkegfl{grid-template-columns:1fr}.dkegfl .me{order:-1}.dkegfl>div:first-child,.dkegfl>div:last-child{align-items:stretch}.dkegk{width:100%}.dkegw{display:none}.dkegcs{grid-template-columns:1fr}
  .dkegt td.wr,.dkegt thead th:has([data-dkes="life_why"]),.dkegt thead th:has([data-dkes="value_signal_source"]){display:none}.dkegt small.dkegm{display:block;max-width:220px;white-space:normal;color:var(--dkl)}}
`;
