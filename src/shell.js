// ---------- the new screen (only with ?bones, branch layers): the command-centre layout ----------
// Raed's go on 3 Dec 2026 for the design at https://claude.ai/artifact/8EEigUpkGmAM7CVTJYfwDe: a title plate, six lens tabs
// over four number tiles, two columns of cards, and a footer with the day, the mood (Real, X-ray, Bones) and the years.
// The Value lens is built first; the other tabs say they come next. Nothing is lost: "Layers" opens the layer manager and
// "All data" the classic intel panel. Every number keeps its card with the figures and sources behind it (data-m).
// Every hook below starts by checking body.lk2, so it is safe to call from the earlier files at any time.
const V2={menu:'',j:-1,off:false,box:[],skip:new Set()};
const V2LENS=[['value','Value'],['access','Access'],['living','Living'],['light','Light & air'],['growth','Growth'],['home','Home']];
// Around you and the metro are counted from the X-ray's OpenStreetMap data once it has loaded; until then these, counted the same way
const V2AR0={n:[0,1,8,3,3,0],shop:['Spinneys',485],health:['Mediclinic',749],sch3:7};
const V2MT0=[['Dubai Festival City',[2],1,1050,612,0],['Creek',[1,2],0,0,1134,0],['Emaar Properties',[2],1,3116,2386,1]];   // name, lines, planned, walk m (0: no route), straight m, landmark
const V2FEST=[375.1,413.9,24];   // the Blue Line's Dubai Festival City station (scene metres, from the metro data), until the X-ray's metro has loaded
function v2On(){return document.body.classList.contains('lk2')}   // a declaration, so the hooks work before this file runs
// the callouts' boxes for the other labels to keep clear of, and the labels they replace (marks, metro and Bones labels ask these)
function v2Boxes(){return v2On()&&V2.box?V2.box.slice():[]}
function v2Skip(k){return v2On()&&V2.skip.has(k)}
// which group of cards a stop belongs to
function v2G(j){return j<=0?'city':j===1?'district':j===2?'project':j===3?'tower':j===4?'floor':j===5?'home':'view'}
const v2el=(tag,id,cls,html)=>{const e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const v2btn=(a,label,cls='')=>`<button type="button" ${a}${cls?` class="${cls}"`:''}>${label}</button>`;

function v2Init(){
  if(!LK2)return;
  document.body.classList.add('lk2');
  const fl=document.createElement('link');fl.rel='stylesheet';fl.href='https://fonts.googleapis.com/css2?family=Rajdhani:wght@600;700&display=swap';document.head.append(fl);
  const app=$('#app'),top=$('#top'),dp=$('#depth');
  // header: the place selector (the crumbs plus a menu of every stop) and the title plate
  const pl=v2el('button','v2pl','gl','<span id="v2pln"></span><i aria-hidden="true">▾</i>');pl.type='button';pl.title='Go to a place';
  pl.setAttribute('aria-haspopup','menu');pl.setAttribute('aria-expanded','false');pl.setAttribute('aria-controls','v2pm');$('#crumbs').after(pl);
  const pm=v2el('div','v2pm','gl br');pm.hidden=true;pm.setAttribute('role','menu');pm.setAttribute('aria-label','Places');app.append(pm);
  app.append(v2el('div','v2t','','<p id="v2tn"></p><p id="v2ts"></p>'));
  const co=v2el('div','v2co','',[1,2,3].map(()=>'<div class="v2cl" hidden></div>').join(''));co.setAttribute('aria-label','The story on the map');app.append(co);
  const moods=`<span class="v2ml">Mood</span>${v2btn('data-v2mood="real" aria-pressed="true" title="The photo: the film or the live map"','Real')}${v2btn('data-v2mood="xray" aria-pressed="false" title="X-ray: the city as data (X)"','X-ray')}${v2btn('data-v2mood="bones" aria-pressed="false" title="Bones: the city as a white model (B)"','Bones')}`;
  const mp=v2el('div','v2moodp','v2mood',moods);mp.setAttribute('role','group');mp.setAttribute('aria-label','Mood');top.append(mp);   // phone: in the header
  // the lens row: search, the six lenses and the number tiles, the layer and data drawers
  const sr=v2el('div','v2srch');sr.append($('#layers .srch'));app.append(sr);
  const ln=v2el('nav','v2lens','',V2LENS.map(([k,n])=>k==='value'?v2btn(`data-v2lens="${k}" aria-current="true"`,n):v2btn(`data-v2lens="${k}" disabled title="${n}: next, after the Value lens"`,n)).join(''));
  ln.setAttribute('aria-label','Lenses');app.append(ln);
  const kp=v2el('div','v2kp');kp.setAttribute('role','group');kp.setAttribute('aria-label','The lens in four numbers');app.append(kp);
  const st=v2el('div','v2st');st.setAttribute('aria-label','The numbers on the map');app.append(st);   // phone: the callouts as a list
  const nL=LAYERS.reduce((n,g)=>n+g.sub.length,0);
  app.append(v2el('div','v2tools','',`<div class="v2au">${v2btn('id="v2au" aria-haspopup="menu" aria-expanded="false" aria-controls="v2aum" title="Who the lens is for: sets the layers and the order of the cards"','<span id="v2aul">For · All</span> ▾')}<div id="v2aum" class="gl" role="menu" aria-label="Who the lens is for" hidden></div></div>`+
    v2btn('id="v2dat" aria-pressed="false" title="The classic intel panel: every section, chart and source"','All data ▸')+v2btn(`id="v2ly" aria-pressed="false" title="Every layer, one by one"`,`Layers · ${nL} ▸`)));
  // the two columns of cards
  const cL=v2el('aside','v2L');cL.setAttribute('aria-label','Value lens: the area');app.append(cL);
  const cR=v2el('aside','v2R');cR.setAttribute('aria-label','Value lens: your home');app.append(cR);
  // footer: the day bar (left), the mood with the world switch (middle), the years (right)
  const md=v2el('div','v2mood','v2mood',moods);md.setAttribute('role','group');md.setAttribute('aria-label','Mood');md.append($('#world'));dp.append(md);
  // the 3D model world keeps its own panels: the new screen steps aside while it is open
  new MutationObserver(()=>{const tw=document.body.classList.contains('twin');
    if(tw&&!V2.off){V2.off=true;document.body.classList.remove('lk2')}
    else if(!tw&&V2.off){V2.off=false;document.body.classList.add('lk2');v2Path(base());v2Render(shownL>=0?shownL:cur,false);v2Mood();try{measure()}catch(e){}}
  }).observe(document.body,{attributes:true,attributeFilter:['class']});
  v2Path(base());v2Render(shownL>=0?shownL:cur,false);v2Mood();
  try{measure()}catch(e){}
  if(window.__lens)window.__lens.v2=()=>({ar:v2Around().v,mt:v2MetroRows().map(r=>r.slice(0,6)),j:V2.j,mood:bnOn()?'bones':XR.want?'xray':'real'});
}

// ---- the plate and the place menu ----
function v2Path(j){
  if(!v2On())return;const l=L[j];if(!l)return;
  $('#v2tn').textContent=l.name;
  v2Sub(j);
  $('#v2pln').textContent=l.short;
  if(V2.menu==='pl')v2PlaceMenu();
}
function v2Sub(j){
  const l=L[j],w=S.wx,el=$('#v2ts');if(!l||!el)return;
  el.textContent=`${l.kind} · Layer ${j+1}/${L.length} · ${dateF.format(new Date())}${w?` · ${w.t.toFixed(0)}°C · wind ${Math.round(w.ws)} km/h ${card(w.wd)}`:''}`;
}
function v2PlaceMenu(){
  const j=base(),pm=$('#v2pm');
  pm.innerHTML=L.map((l,i)=>`<button type="button" role="menuitem" data-i="${i}"${i===j?' aria-current="true"':''}><b>${String(i+1).padStart(2,'0')}</b><span>${esc(l.name)}</span><small>${esc(l.kind)}</small></button>`).join('')+
    `<hr><button type="button" role="menuitem" class="v2go" data-v2act="tour"><b>▸</b><span>${touring?'Stop the descent':'Descend to home 4503'}</span><small>Film</small></button>`;
  const a=($('#crumbs').offsetParent?$('#crumbs'):$('#v2pl')).getBoundingClientRect(),b=$('#v2pl').getBoundingClientRect();
  if(!isPhone()){pm.style.left=Math.round(a.left)+'px';pm.style.top=Math.round(b.bottom+6)+'px'}else{pm.style.left='';pm.style.top=''}
}
function v2Menu(k){
  V2.menu=k;const pm=$('#v2pm'),am=$('#v2aum');
  if(k==='pl')v2PlaceMenu();
  if(k==='au')am.innerHTML=Object.entries(PRESETS).map(([p,o])=>`<button type="button" role="menuitemradio" data-pre="${p}" aria-checked="${S.preset===p}">${o.n}</button>`).join('');
  pm.hidden=k!=='pl';am.hidden=k!=='au';
  $('#v2pl').setAttribute('aria-expanded',k==='pl'?'true':'false');$('#v2au').setAttribute('aria-expanded',k==='au'?'true':'false');
}
function v2Drawer(k){
  const c=k==='lay'?'v2lay':'v2dat',on=!document.body.classList.contains(c);
  document.body.classList.toggle(c,on);$(k==='lay'?'#v2ly':'#v2dat').setAttribute('aria-pressed',on?'true':'false');
  if(on&&isPhone())(k==='lay'?layersEl:intel).scrollIntoView({behavior:'smooth',block:'start'});
}

// ---- the mood: Real, X-ray or Bones, through the same switches as the keys X and B ----
function v2Mood(){
  if(!v2On())return;
  const m=bnOn()?'bones':XR.want?'xray':'real';
  for(const b of document.querySelectorAll('[data-v2mood]')){const k=b.dataset.v2mood;b.setAttribute('aria-pressed',k===m?'true':'false');
    b.classList.toggle('busy',(k==='xray'&&XR.busy)||(k==='bones'&&BN.busy));b.disabled=(k==='xray'&&!!XR.err)||(k==='bones'&&!!BN.err)}
  document.body.classList.toggle('v2real',m==='real');
}
function v2SetMood(m){
  const x=$('#xrB'),b=$('#bnB'),xp=XR.want&&!BN.want,bp=bnOn();
  if(m==='real'){if(bp)b.click();else if(XR.want)x.click()}
  else if(m==='xray'){if(!xp)x.click()}
  else if(m==='bones'){if(!bp)b.click()}
}

// ---- the cards ----
const v2c=(t,body,cls)=>`<section class="v2c${cls?' '+cls:''}"><h2 class="v2h">${t}</h2>${body}</section>`;
const v2a=(m,lab)=>`${m.startsWith('p:')?Pp(m.slice(2)):Mm(m)} role="button" tabindex="0"${lab?` aria-label="${lab}"`:''}`;
const v2d=v=>`<span class="v2dn">▼ ${typeof v==='string'?v.replace('-',''):Math.abs(v).toLocaleString('en-US')}%</span>`,v2u=v=>`<span class="v2up">▲ ${v.toLocaleString('en-US')}%</span>`;
function v2Kp(j){
  const k=(l,v,s,m,cls)=>`<div class="v2k ck${cls?' '+cls:''}" ${v2a(m)}><p>${l}</p><b>${v}</b><span>${s}</span>${RI}</div>`,bl=daysTo(2029,9,9);
  const blue=k('Blue Line opens in',`${cu(bl)}<small> days</small>`,'9 Sep 2029 · RTA','blue','gold');
  const g=v2G(j),tv=(id,v)=>`<span data-tv="${id}">${v}</span>`;
  if(g==='city')return k('Sales 2025 · AED',`${cu(917)}<small>B</small>`,`${v2u(20)} · 270,328 deals`,'dld2025')+k('Median · AED/ft²',cu(1368),'Dubai, ready apts','medianCity')+
    k('Price trend 2026',`−4.5<small>%</small>`,'ValuStrat · YoY','idx2026')+blue;
  if(g==='project')return k('Construction',tv('cw2Prog',TV.cw2Prog(S.t)),'DLD · 31 Jul 2026','cw2Prog')+k('Handover','Dec 2027',`${tv('hand',TV.hand(S.t))} · Emaar`,'cw2Time')+
    k('2 BR asking · AED/ft²','2,432<small>–2,802</small>','2026 listings','cw2Ask')+k('Over the area median','+9<small>% to </small>+25<small>%</small>','vs AED 2,238/ft²','cw2Prem','gold');
  if(g==='tower')return k('Creek Waters 2',`54<small> floors</small>`,'≈196 m to the crown','cw2Floors')+k('Home 4503','Level 45',`≈${H45Y} m up · west corner`,'h45Pos','gold')+
    k('Construction',tv('cw2Prog',TV.cw2Prog(S.t)),tv('cw2State',TV.cw2State(S.t)),'cw2Time')+k('Handover','Dec 2027',tv('hand',TV.hand(S.t)),'cw2Prog');
  if(g==='floor')return k('Home 4503',`3<small> BR</small>`,'west corner · level 45','h45Home')+k('Size',`${cu(H45FT)}<small> ft²</small>`,`${Math.round(H45FT/10.764)} m² · 3D model`,'h45Home')+
    k('Price · DEMO',`<small>AED </small>${(H45V/1e6).toFixed(2)}<small>M</small>`,`AED ${fmI(H45PSF)}/ft²`,'h45Price','gold')+k('Faces',`259°<small> W</small>`,'Burj Khalifa','h45Face');
  if(g==='home'){const sn=sunSel(),lit=glassLit(sn);
    return k('Bedrooms','3','walk-in · 2 baths','h45Layout')+k('Living & dining',`45<small> m²</small>`,'7.5 × 6.0 m','h45Living')+
      k('Corner glass',`2<small> sides</small>`,'south-west and north-west','h45Face')+k('Sun on the glass',lit?'Yes':'No',`at ${fmT(sn.t)}`,'sunNow',lit?'gold':'')}
  if(g==='view'){const D=day();
    const km=d=>d>=1000?`${(d/1000).toFixed(1)}<small> km</small>`:`${Math.round(d)}<small> m</small>`;   // as the list writes it (fmD)
    return k('Burj Khalifa',km(PI.burj.d),`${fmB(PI.burj.b)} · in the view`,'p:burj')+k('Eye height',`${H45Y}<small> m</small>`,'level 45','h45Pos')+
      k('Sunset',fmT(D.set),`in the view · ${fmB(D.setAz)}`,'sunT','gold')+k('Dubai Creek',km(PI.creek.d),fmB(PI.creek.b),'p:creek')}
  return k('Median · AED/ft²',cu(2238),`${v2d(-6.4)} · Jul–Oct 2026`,'areaMed')+k('Gross yield',`${cu(5.56,2)}<small> %</small>`,'Resale · Q3 2026','dchQ3')+
    k('Resale deals',cu(294),`${v2d(-28.1)} · Q3 2026`,'dchQ3')+blue;
}
function v2Prices(){
  const d=[['Palm Jumeirah',2547],['Downtown',2363],['Creek Harbour',2238,1],['Business Bay',1715],['Al Jaddaf',1585]],mx=Math.max(...d.map(r=>r[1]));
  return v2c('Area prices',`<p class="v2s">Median, ready apartments · AED/ft² · Jul–Oct 2026</p><div class="v2bars ck" ${v2a('areaMed','Area prices: the figures behind them')}>${d.map(r=>`<div class="v2b${r[2]?' hi':''}"><span>${r[0]}</span><i><b style="width:${(r[1]/mx*100).toFixed(1)}%"></b></i><em>${fmI(r[1])}</em></div>`).join('')}</div>`+
    `<p class="v2n ck" ${v2a('dchChange')}>Since spring: Creek Harbour ${v2d(MKT.m_dch[1].toFixed(1))} · Downtown ${v2d(MKT.m_dt[1].toFixed(1))} · Business Bay ${v2d(MKT.m_bb[1].toFixed(1))}</p>`);
}
function v2Resale(){
  const t=(l,v,ch,m)=>`<div class="v2tile ck" ${v2a(m)}><p>${l}</p><b>${v}</b>${ch}</div>`;
  return v2c('Resale · Q3 2026',`<div class="v2tiles">${t('Value','AED 780.3M',v2d(-30.4),'dchQ3')}${t('Average','2,300<small>/ft²</small>',v2d(-2.7),'dchQ3')}${t('2 BR rent','AED 139,611',v2d(-7),'dchQ3')}${t('H1 2026 average','2,399<small>/ft²</small>',v2u(5.3),'dchH1')}</div>`+
    `<p class="v2sig"><b>Signal</b> · volume down, prices softening, yield holding above 5.5%.</p>`);
}
const v2r=(m,a,b,n)=>`<div class="v2r ck" ${v2a(m)}><span>${a}</span><b>${b}</b>${n?`<small>${n}</small>`:''}</div>`;
const v2bars=(d,m,lab)=>{const mx=Math.max(...d.map(r=>r[1]));return `<div class="v2bars ck" ${v2a(m,lab)}>${d.map(r=>`<div class="v2b${r[2]?' hi':''}"><span>${r[0]}</span><i><b style="width:${(r[1]/mx*100).toFixed(1)}%"></b></i><em>${fmI(r[1])}</em></div>`).join('')}</div>`};
function v2Market(){
  return v2c('Dubai market',`<div class="v2rl">${v2r('dld2025','Transactions 2025','AED 917B','+20% · 270,328 deals · 193,100 investors')}${v2r('idx2026','Price trend 2026',v2d(-4.5),'ValuStrat, year on year')}`+
    `${v2r('medianCity','Ready apartments, median','AED 1,368/ft²','Jul to Oct 2026')}${v2r('savills','Apartments, Savills Q3','AED 1,817/ft²')}${v2r('ready','Ready-home sales, Q3',v2u(16.4),'Quarter on quarter: buyers moving from off-plan')}${v2r('pop','Population','4.81M','29 Sep 2026')}</div>`+
    `<p class="v2sig"><b>Signal</b> · a record 2025, a cooling 2026: prime areas eased 6% to 9% between spring and autumn.</p>`);
}
function v2Pricing(){
  return v2c('Pricing · Creek Waters 2',`<p class="v2s">Asking · AED/ft² · 2026 listings, against the area</p>${v2bars([['Area median',2238],['2 BR, from',2432,1],['2 BR, to',2802,1]],'cw2Ask','Asking prices in the tower')}`+
    `<div class="v2rl">${v2r('cw2Ask','2 BR · 1,213 ft²','AED 2.95M','AED 2,432/ft²')}${v2r('cw2Ask','2 BR · 1,249 ft²','AED 3.50M','AED 2,802/ft²')}${v2r('cw2Prem','Over the area median','+9% to +25%')}${v2r('cw2Launch','All homes, asking','AED 1.94M–6.20M')}</div>`);
}
function v2Project(){
  return v2c('The project',`<div class="v2rl">${v2r('cw2Dev','Developer','Emaar','The Lagoons Phase One LLC')}${v2r('cw2Launch','Launched','Q2 2023')}${v2r('cw2Plan','Payment plan','10 / 80 / 10')}`+
    `${v2r('cw2Units','Homes','1–4 BR · townhouses · penthouses')}${v2r('cw2Bldg','Building','564 parking · 10 lifts')}${v2r('cw2Floors','Tower','54 floors · ≈196 m')}</div>`);
}
function v2Build(){
  const pr=Math.round((H45PSF/2238-1)*100);
  return v2c('Price of 4503 <span class="v2demo">DEMO</span>',`<p class="v2s">AED/ft² · the home against its tower and its area</p>${v2bars([['Area median',2238],['Tower, from',2432],['Tower, to',2802],['Home 4503',H45PSF,1]],'h45Price','The price of 4503 against the tower and the area')}`+
    `<div class="v2rl">${v2r('h45Price','Home 4503, asking',`AED ${(H45V/1e6).toFixed(2)}M`,`${fmI(H45FT)} ft² × AED ${fmI(H45PSF)}/ft² · demo`)}${v2r('h45Price','Over the area median',`+${pr}%`,'The corner, level 45, the view to Burj Khalifa')}${v2r('cw2Plan','Payment plan','10 / 80 / 10','Emaar')}</div>`);
}
function v2Tower(){
  return v2c('The tower',`<div class="v2rl">${v2r('cw2H','Height','≈196 m','To the crown')}${v2r('cw2Floors','Floors','54')}${v2r('h45Plate','Homes a floor','8')}${v2r('cw2Dev','Developer','Emaar')}${v2r('cw2Plan','Payment plan','10 / 80 / 10')}</div>`);
}
function v2Constr(){
  const p=S.t>=HANDOVER?100:cw2Prog(S.t);
  return v2c('Construction',`<div class="v2pg ck" ${v2a('cw2Prog','Construction progress')}><i style="width:${p}%"></i><b style="left:74%" title="74%, April 2026"></b><b style="left:82%" title="82%, July 2026"></b></div>`+
    `<div class="v2rl">${v2r('cw2Prog','Built · DLD','82% · 31 Jul 2026','74% in April 2026')}${v2r('cw2Prog','Built · Emaar','95% · Sep 2026')}${v2r('cw2Time','Handover','Dec 2027',`<span data-tv="hand">${TV.hand(S.t)}</span>`)}`+
    `${v2r('cw2Time','At the rail date',`<span data-tv="cw2State">${TV.cw2State(S.t)}</span>`)}</div>`);
}
function v2Where(){
  const ab=BN.above&&BN.above.length;
  return v2c('Where 4503 is',`<div class="v2rl">${v2r('h45Pos','Level','45 of 54')}${v2r('h45Pos','Height',`≈${H45Y} m up`)}${v2r('h45Face','Corner','west','glass on two sides')}${v2r('h45Face','Faces','Burj Khalifa and the Creek')}`+
    (ab?v2r('h45Pos','Towers above your floor',String(ab),'counted in Bones'):'')+`</div>`,'gold');
}
// the sun on the stop: the day's numbers, the hours the sun is on the home's glass, and now
function v2Sun(j,t){
  const D=day(),sn=sunSel(),dl=D.set-D.rise,pc=v=>(v/1440*100).toFixed(2)+'%';
  const strip=`<div class="v2day" aria-hidden="true"><i class="d" style="left:${pc(D.rise)};width:${pc(D.set-D.rise)}"></i>${D.glass.map(w=>`<i class="g" style="left:${pc(w[0])};width:${pc(w[1]-w[0])}"></i>`).join('')}<b style="left:${pc(sn.t)}"></b></div>`+
    `<div class="v2dax"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>`;
  return v2c(t,strip+`<div class="v2rl">${v2r('glass','Sun on the glass',winTxt(D.glass),'Glass facing south-west and north-west')}${v2r('sunNow','Now',sunTxt(sn))}`+
    `${v2r('sunT','Sunrise · sunset',`${fmT(D.rise)} · ${fmT(D.set)}`,`daylight ${Math.floor(dl/60)}h ${String(Math.round(dl%60)).padStart(2,'0')}m`)}`+
    (j===6&&D.gPm!=null?v2r('sunT','Golden hour',`from ${fmT(D.gPm)}`,`the sun sets at ${fmB(D.setAz)}`):'')+`</div>`);
}
function v2Floor(){
  return v2c('Level 45 · 8 homes',`<p class="v2s">4503 is the west corner, glass on two sides</p><div class="v2fl ck" ${v2a('h45Plate','The homes on level 45')}>`+
    TWU.map(u=>`<div${u.no==='03'?' class="hi"':''}><b>45${u.no}</b><span>${u.type}<small>${esc(u.face)}</small></span><em>${fmI(u.ft)} ft²</em></div>`).join('')+`</div>`);
}
function v2Layout(){
  const R=H45R.map(r=>[r.n,r.a,r.k==='living']).sort((a,b)=>b[1]-a[1]),mx=R[0][1];
  return v2c(`Layout · ${fmI(H45FT)} ft²`,`<p class="v2s">Room by room, m² · from the 3D model</p><div class="v2bars ck" ${v2a('h45Layout','The layout of 4503')}>`+
    R.map(r=>`<div class="v2b${r[2]?' hi':''}"><span>${esc(r[0])}</span><i><b style="width:${(r[1]/mx*100).toFixed(1)}%"></b></i><em>${r[1].toFixed(1)}</em></div>`).join('')+`</div>`+
    `<div class="v2rl">${v2r('h45Layout','Bedrooms','3','walk-in · 2 baths')}${v2r('h45Living','Ceiling','3.0 m')}${v2r('h45Home','Size',`${fmI(H45FT)} ft² · ${Math.round(H45FT/10.764)} m²`)}</div>`);
}
function v2Pic(){
  return v2c('About the picture',`<p class="v2tag">AI render of this 3D model · not a photograph</p><p class="v2sig">The interior is an AI render of the finished home, made from the 3D model's plan. Furniture and finishes are illustrative.</p>`);
}
function v2View(){
  const pv=(id,lab)=>{const q=PI[id];return q?`<div class="v2r ck" ${v2a('p:'+id)}><span>${esc(lab||q.n)}</span><b>${fmD(q.d)}${q.ax?' ≈':''}</b><small>${fmB(q.b)}</small></div>`:''};
  return v2c('In the view',`<p class="v2s">From level 45, west: what you see and how far</p><div class="v2rl">${pv('burj')}${pv('m_dt','Downtown')}${pv('difc')}${pv('frame')}${pv('creek')}${pv('rak')}`+
    `${v2r('qibla','Qibla','258° WSW','within 1° of the line to Burj Khalifa')}</div>`);
}
function v2Next(){
  return v2c('What comes next',`<p class="v2sig">From one home to the whole market: the plan for Atlas.</p><button type="button" class="v2go2" data-act="road">Open the roadmap ▸</button>`);
}
const V2SC=[['Asset','asset','#1A56DB','26,86,219'],['Life','life','#0EA47A','14,164,122'],['Pulse','pulse','#F59E0B','245,158,11'],['Alpha','alpha','#8B5CF6','139,92,246']];
function v2Scores(){
  const v=Object.fromEntries(SCORE.map(s=>[s[0],s[1]])),r=24,cf=2*Math.PI*r;
  return v2c('Atlas scores <span class="v2demo">DEMO</span>',`<div class="v2rings">${V2SC.map(([n,m,c,rgb])=>`<button type="button" data-xm="${m}" aria-pressed="${XR.want&&XM.metric===m}" title="${n}: colour the X-ray grid by it">`+
    `<span class="rg"><svg width="58" height="58" viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="${r}" fill="none" stroke="rgba(${rgb},.25)" stroke-width="5"/><circle cx="29" cy="29" r="${r}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(v[n]/10*cf).toFixed(1)} ${cf.toFixed(1)}" transform="rotate(-90 29 29)"/></svg><b>${v[n].toFixed(1)}</b></span><span>${n}</span></button>`).join('')}</div>`+
    `<p class="v2n ck" ${v2a('cw2Score')}>Atlas score <b>${ATLAS.toFixed(1)}</b> / 10 · tap a ring to colour the X-ray grid by it</p>`);
}
function v2Home(){
  const p=S.t>=HANDOVER?100:cw2Prog(S.t),r=35,cf=2*Math.PI*r,ab=BN.above&&BN.above.length?` · ${BN.above.length} towers above`:'';
  const row=(m,a,b)=>`<div class="ck" ${v2a(m)}>${a}${b?`<small>${b}</small>`:''}</div>`;
  return v2c('Home 4503 · Creek Waters 2',`<div class="v2home"><div class="v2ring ck" ${v2a('cw2Prog','Construction progress')}><svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="${r}" fill="none" stroke="rgba(245,184,61,.18)" stroke-width="6"/>`+
    `<circle id="v2hr" cx="42" cy="42" r="${r}" fill="none" stroke="#f5b83d" stroke-width="6" stroke-dasharray="${(p/100*cf).toFixed(1)} ${cf.toFixed(1)}" transform="rotate(-90 42 42)"/><circle cx="42" cy="42" r="27" fill="none" stroke="rgba(245,184,61,.25)" stroke-width="1" stroke-dasharray="2 3"/></svg>`+
    `<div><b data-tv="cw2Prog">${TV.cw2Prog(S.t)}</b><span>BUILT</span></div></div><div class="v2rows">${row('h45Home','3 bed · 1,552 ft² · west corner')}${row('h45Pos',`Level 45 · ${H45Y} m${ab}`)}${row('cw2Time','Handover Dec 2027',`<span data-tv="hand">${TV.hand(S.t)}</span>`)}${row('cw2Prog','DLD 82% · 31 Jul 2026','Emaar 95% · Sep 2026')}</div></div>`+
    `<div class="v2ask ck" ${v2a('cw2Ask')}><span>2 BR asking in the tower</span><b>AED 2,432–2,802<small>/ft²</small></b></div>`,'gold');
}
// daily life within 1.5 km of 4503, from the X-ray's places when they are loaded
function v2Around(){
  let v=V2AR0;
  if(XM.st===2&&XM.po.length&&XR.U){
    const H=XR.U.uHome.value,n=[0,0,0,0,0,0];let shop=null,health=null,sch3=0;
    for(const p of XM.po){const d=Math.hypot(p.x-H.x,p.y-H.y);if(d<1500)n[p.c]++;if(p.c===0&&d<3000)sch3++;
      if(p.n&&p.c===3&&(!shop||d<shop[1]))shop=[p.n,d];if(p.n&&p.c===1&&(!health||d<health[1]))health=[p.n,d]}
    v={n,shop:shop||V2AR0.shop,health:health||V2AR0.health,sch3};
  }
  const I=[[2,'Park','Parks','#22c58b','34,197,139','<circle cx="8" cy="6.5" r="4.5" fill="#22c58b"/><rect x="7.2" y="10" width="1.6" height="4.5" fill="#22c58b"/>'],
    [3,'Shop','Shops','#6f97ff','91,140,255','<rect x="3" y="6" width="10" height="8" fill="#6f97ff"/><path d="M5.5 6a2.5 2.5 0 0 1 5 0" fill="none" stroke="#6f97ff" stroke-width="1.4"/>'],
    [4,'Mosque','Mosques','#d8c48c','216,196,140','<path d="M10.5 2.6A5.6 5.6 0 1 0 13.4 11 4.6 4.6 0 0 1 10.5 2.6z" fill="#d8c48c"/>'],
    [1,'Clinic','Clinics','#f87070','248,112,112','<path d="M6.6 2.5h2.8v4.1h4.1v2.8H9.4v4.1H6.6V9.4H2.5V6.6h4.1z" fill="#f87070"/>'],
    [0,'School','Schools','#c9d3e3','201,211,227','<path d="M8 4.2C6.5 3.3 4.4 3.1 2.5 3.6v8.6c1.9-.5 4-.3 5.5.6 1.5-.9 3.6-1.1 5.5-.6V3.6c-1.9-.5-4-.3-5.5.6zM8 4.2v8.6" fill="none" stroke="#c9d3e3" stroke-width="1.3"/>']];
  const h=v2c('Around you · 1.5 km',`<div class="v2ic">${I.map(([c,one,many,col,rgb,svg])=>`<div><i style="border-color:${col};box-shadow:0 0 10px rgba(${rgb},.32)"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">${svg}</svg></i><b>${v.n[c]}</b><span>${v.n[c]===1?one:many}</span></div>`).join('')}</div>`+
    `<p class="v2n">Nearest: ${esc(v.shop[0])} ${fmD(v.shop[1])}, ${esc(v.health[0])} ${fmD(v.health[1])}. Schools: ${v.sch3} within 3 km.</p>`);
  return {h,v};
}
// the three nearest stations, with the walk along the streets when the map has one
function v2MetroRows(){
  if(MT.st===2&&MT.sts.length&&XR.U){const H=XR.U.uHome.value;
    const R=MT.sts.map(s=>[s.n,s.lines,s.con?1:0,s.walk>0&&s.walk<4000?s.walk:0,Math.hypot(s.x-H.x,s.y-H.y),MT.lm&&MT.lm.s===s.i?1:0]).sort((a,b)=>a[4]-b[4]),lm=R.find(r=>r[5]);
    return lm&&R.indexOf(lm)>2?[R[0],R[1],lm]:R.slice(0,3)}
  return V2MT0;
}
function v2Metro(){
  // the Blue Line is still being built: its dot is a ring, as on the map
  const rows=v2MetroRows().map(([n,ls,con,w,d,lm])=>`<div><span class="v2dots">${ls.map(k=>`<i class="${k===2?'pl':''}" style="--c:${MTH[k]}"></i>`).join('')}</span><span class="v2mn">${esc(n)}<small>${ls.map(k=>MTN[k].split(' ')[0]).join(' + ')}${ls.includes(2)?' · 2029':''}${lm?' · 74 m landmark':''}</small></span><b>${w?`${Math.max(1,Math.round(w/80))} min walk<small>${fmD(w)} on foot</small>`:`${fmD(d)}<small>no walking route</small>`}</b></div>`).join('');
  return v2c('Metro',`<div class="v2mt ck" ${v2a('blue','The Blue Line: when it opens and where')}>${rows}</div><p class="v2n">Walks along the mapped streets (OpenStreetMap). Blue Line stations open 9 Sep 2029 (RTA).</p>`);
}
// what was tapped on the map, at the top of the right-hand column
function v2Sel(){
  let h='';
  if(bnOn())h=BN.sel?bnSelHTML():XM.sel?xmSelHTML():'';else if(XR.want&&XM.sel)h=xmSelHTML();
  return h?`<div class="v2c v2sel">${h}</div>`:'';
}
function v2Set(el,h){if(el._h!==h){el._h=h;el.innerHTML=h;return true}return false}
function v2Render(j,anim){
  if(!v2On())return;
  if(j==null||j<0)j=cur;
  const first=V2.j!==j;V2.j=j;
  const kp=$('#v2kp'),cL=$('#v2L'),cR=$('#v2R');
  const g=v2G(j),C={city:[v2Market()+v2Prices()+v2Scores(),0],district:[v2Prices()+v2Resale()+v2Scores(),0],project:[v2Pricing()+v2Project()+v2Scores(),0],
    tower:[v2Tower()+v2Constr()+v2Build(),v2Where()+v2Sun(j,'Sun on the tower')],floor:[v2Floor()+v2Build(),v2Sun(j,'Sun and light')],
    home:[v2Layout(),v2Sun(j,'Light today')+v2Pic()],view:[v2View(),v2Sun(j,'Sun and sunset')+v2Next()]}[g];
  const right=v2Sel()+v2Home()+(C[1]||v2Around().h+v2Metro());
  const a=v2Set(kp,v2Kp(j)),b=v2Set(cL,C[0]),c=v2Set(cR,right);v2Set($('#v2st'),v2Story(j));
  dirty=true;   // the callouts compare their words on the next frame
  v2Sub(base());$('#v2aul').textContent=`For · ${S.preset==='custom'?'Custom':(PRESETS[S.preset]||PRESETS.all).n}`;
  if((anim||first)&&!reduce){if(a)countUp(kp)}
}
// ---- the callouts: three numbered points that tell the stop's story (focus); every other tag steps back (context) ----
function v2FestP(){if(MT.st===2){const s=MT.sts.find(s=>s.n==='Dubai Festival City');if(s)return [s.x,s.y,s.lvl>0?s.z+10:3]}return V2FEST}
function v2CoList(j){
  if(j>=4)return [];
  const f=v2MetroRows().find(r=>r[0]==='Dubai Festival City')||V2MT0[0],walk=f[3]?`${Math.max(1,Math.round(f[3]/80))} min walk`:fmD(f[4]),ab=BN.above&&BN.above.length;
  const floor={gold:1,at:()=>PI.unit.p,t:'Your floor · level 45',s:`${H45Y} m${ab?` · ${ab} towers above`:' up · west corner'}`,m:'h45Pos',skip:'bn:floor'};
  const blue={at:v2FestP,t:'Blue Line · Festival City',s:`${walk} · opens 9 Sep 2029`,m:'blue',skip:'st:Dubai Festival City'};
  const dch={at:()=>PI.m_dch.p,t:'Creek Harbour · AED 2,238/ft²',s:'▼ 6.4% since spring · Downtown ▼ 9.0%',m:'areaMed',skip:'m_dch'};
  if(j<=0)return [dch,{at:()=>PI.m_dt.p,t:'Downtown · AED 2,363/ft²',s:'▼ 9.0% since spring',m:'areaMed',skip:'m_dt'},blue];
  return [floor,blue,dch];
}
function v2Callouts(C,j){
  if(!v2On())return;
  const root=$('#v2co');if(!root)return;
  V2.box=[];V2.skip.clear();
  const list=flying||scrubbing?[]:v2CoList(j),els=root.children;
  for(let i=0;i<els.length;i++){
    const el=els[i],c=list[i];if(!c){el.hidden=true;continue}
    const P=c.at(),r=P&&prj(C,P);
    if(!r||!r.front||!inLW(r.X,r.Y,14)){el.hidden=true;continue}
    const key=`${i}|${c.t}|${c.s}`;
    if(el.dataset.k!==key){el.dataset.k=key;el.className='v2cl'+(c.gold?' gold':'');el._w=-1;
      el.innerHTML=`<span class="v2cb" aria-hidden="true">${i+1}</span><button type="button" class="v2cx" ${Mm(c.m)}><b>${c.t}</b><span>${c.s}</span></button>`}
    const cb=el.firstChild,cx=el.lastChild;
    if(el.hidden){el.hidden=false;el._w=-1}
    if(el._w<0){cx.hidden=false;el._w=cx.offsetWidth;el._h=cx.offsetHeight}   // 0 on a phone: there the number stands alone
    const w=el._w,h=el._h,hit=b=>V2.box.some(o=>b.x<o.x+o.w+3&&b.x+b.w+3>o.x&&b.y<o.y+o.h+3&&b.y+b.h+3>o.y);
    // the number sits on its point; another callout's box there leaves it out
    const nb={x:r.X-13,y:r.Y-13,w:26,h:26};if(hit(nb)){el.hidden=true;continue}
    cb.style.transform=`translate(${(r.X-12).toFixed(1)}px,${(r.Y-12).toFixed(1)}px)`;V2.box.push(nb);if(c.skip)V2.skip.add(c.skip);
    if(!w){cx.hidden=true;continue}
    // the box beside it: right, left, above, below, then a little up or down; none free, the number alone
    let ok=false;
    for(const [sd,dy] of [['r',0],['l',0],['a',0],['b',0],['r',-20],['r',20],['l',-20],['l',20],['r',-40],['r',40],['l',-40],['l',40],['a',-24],['b',24]]){
      const x=sd==='r'?r.X+17:sd==='l'?r.X-17-w:clamp(r.X-w/2,LW.l+6,LW.r-6-w),y=sd==='a'?r.Y-17-h+dy:sd==='b'?r.Y+17+dy:r.Y-13+dy,b={x,y,w,h};
      if(x<LW.l+6||x+w>LW.r-6||y<LW.t+4||y+h>LW.b-4||hit(b))continue;
      cx.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;V2.box.push(b);ok=true;break}
    cx.hidden=!ok;
  }
}
function v2Story(j){
  return v2CoList(j).map((c,i)=>`<div class="ck" ${v2a(c.m)}><span class="v2cb${c.gold?' gold':''}" aria-hidden="true">${i+1}</span><span>${c.t}<small>${c.s}</small></span></div>`).join('');
}
// the time rail moved: the home's progress ring follows it
function v2Tv(){
  if(!v2On())return;const c=$('#v2hr');if(!c)return;
  const p=S.t>=HANDOVER?100:cw2Prog(S.t),cf=2*Math.PI*35;c.setAttribute('stroke-dasharray',`${(p/100*cf).toFixed(1)} ${cf.toFixed(1)}`);
}

// ---- clicks and keys of the new screen (the app's own handler still does [data-i], [data-pre], [data-m] and [data-xm]) ----
document.addEventListener('click',e=>{
  if(!v2On())return;
  const T=e.target,c=s=>T.closest(s);let el;
  if(el=c('[data-v2mood]')){v2SetMood(el.dataset.v2mood);return}
  if(c('#v2pl')){v2Menu(V2.menu==='pl'?'':'pl');return}
  if(c('#v2au')){v2Menu(V2.menu==='au'?'':'au');return}
  if(c('#v2ly')){v2Drawer('lay');return}
  if(c('#v2dat')){v2Drawer('dat');return}
  if(el=c('[data-v2act]')){v2Menu('');if(el.dataset.v2act==='tour')tour();return}
  if(V2.menu&&(!c('#v2pm,#v2aum')||c('[data-i],[data-pre]')))v2Menu('');
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&V2.menu&&v2On()){e.stopImmediatePropagation();const k=V2.menu;v2Menu('');$(k==='pl'?'#v2pl':'#v2au').focus()}},true);
v2Init();
