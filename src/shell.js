// ---------- the new screen (only with ?bones, branch layers): the command-centre layout ----------
// Raed's go on 3 Dec 2026 for the design at https://claude.ai/artifact/8EEigUpkGmAM7CVTJYfwDe: a title plate, six lens tabs
// over four number tiles, two columns of cards, and a footer with the day, the mood (Real, X-ray, Bones) and the years.
// The Value lens is built first; the other tabs say they come next. Nothing is lost: "Layers" opens the layer manager and
// "All data" the classic intel panel. Every number keeps its card with the figures and sources behind it (data-m).
// Every hook below starts by checking body.lk2, so it is safe to call from the earlier files at any time.
const V2={menu:'',j:-1,off:false,box:[],skip:new Set(),fold:new Set((()=>{try{const a=JSON.parse(localStorage.getItem('atlasLens.fold')||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string'):[]}catch(e){return []}})())};
const V2LENS=[['value','Value'],['access','Access'],['living','Living'],['light','Light & air'],['growth','Growth'],['home','Home']];
// the six lenses (Raed, 4 Dec: "build them all"; the plan: each lens sets the layers, the map's three points, the key and the cards;
// the buyer's answers choose what comes first): the lens colour and its question
const V2LQ={value:['#fb923c','What is it worth?'],access:['#22d3ee','How do I get around?'],living:['#34d399','What is daily life like here?'],
  light:['#facc15','How much sun, view and air?'],growth:['#a78bfa','Where is the area going?'],home:['#60a5fa','Is 4503 right for this buyer?']};   // the design system's lens colours (lens-*)
// the layers each lens turns on, everything else off: the photo's marks, X-ray's and Bones' own (the Layers drawer still changes any of them)
// the old G labels and flows (gravGeo) are in no lens: Gravity is its own view (gdx.js), opened from Growth (UX review, 5 Dec)
const V2LL={
  value:['icons','districts','prices','sea','creekw','metro','rings','wire','edges','xbld','xgrid','xroad','xmetro','btag','bproj','bstat','bdist','bfloor','btree','bcity'],
  access:['icons','districts','air','metro','walk','creekw','lines','wire','edges','xbld','xroad','xmetro','xair','bdist','bfloor','btree','bcity'],
  living:['schools','health','amen','walk','creekw','wetland','qibla','icons','wire','edges','xbld','xlife','xzone','xgrid','xmetro','bfloor','btree','bcity'],   // xgrid: the life grid (layer style)
  light:['sunnow','sunpath','riseset','sea','creekw','wetland','icons','qibla','wire','edges','xbld','xsun','xwind','xair','btag','bview','bfloor','btree','bcity'],
  growth:['districts','prices','metro','icons','creekw','wire','edges','xbld','xgrid','xmetro','btag','bproj','bstat','btree','bcity'],
  home:['icons','rings','lines','qibla','creekw','sea','districts','sunnow','wire','edges','xbld','xsun','xmetro','btag','bfloor','bview','bdist','bring','btree','bcity']};
const V2LK='atlasLens.lens';   // the lens is kept on this browser; ?lens=access in the address opens on that lens
V2.lens=(()=>{const q=(location.search.match(/[?&]lens=(\w+)/)||[])[1];if(V2LQ[q])return q;try{const v=localStorage.getItem(V2LK);if(V2LQ[v])return v}catch(e){}return 'value'})();
// Around you and the metro are counted from the X-ray's OpenStreetMap data once it has loaded; until then these, counted the same way
const V2AR0={n:[0,1,8,3,3,0],shop:['Spinneys',485],health:['Mediclinic',749],sch3:7};
const V2MT0=[['Dubai Festival City',[2],1,1050,612,0],['Creek',[1,2],0,0,1134,0],['Emaar Properties',[2],1,3116,2386,1]];   // name, lines, planned, walk m (0: no route), straight m, landmark
const V2FEST=[375.1,413.9,24];   // the Blue Line's Dubai Festival City station (scene metres, from the metro data), until the X-ray's metro has loaded
function v2On(){return document.body.classList.contains('lk2')}   // a declaration, so the hooks work before this file runs
// the quiet map: fewer tags unless the free camera is in close (under 900 m)
function v2Quiet(){if(!v2On())return false;try{return !(XF.C&&XF.d<900)}catch(e){return true}}
// the callouts' boxes for the other labels to keep clear of, and the labels they replace (marks, metro and Bones labels ask these)
function v2Boxes(){return v2On()&&V2.box?V2.box.slice():[]}
function v2Skip(k){return v2On()&&V2.skip.has(k)}
// which group of cards a stop belongs to
function v2G(j){return j<=0?'city':j===1?'district':j===2?'project':j===3?'tower':j===4?'floor':j===5?'home':'view'}
const v2el=(tag,id,cls,html)=>{const e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const v2btn=(a,label,cls='')=>`<button type="button" ${a}${cls?` class="${cls}"`:''}>${label}</button>`;

function v2Init(){
  eng2Load();phoLoad();
  if(!LK2)return;
  document.body.classList.add('lk2');document.body.dataset.lens=V2.lens;
  const fl=document.createElement('link');fl.rel='stylesheet';fl.href='https://fonts.googleapis.com/css2?family=Rajdhani:wght@600;700&display=swap';document.head.append(fl);
  const app=$('#app'),top=$('#top'),dp=$('#depth');
  // header: the place selector (the crumbs plus a menu of every stop) and the title plate
  const pl=v2el('button','v2pl','gl','<span id="v2pln"></span><i aria-hidden="true">▾</i>');pl.type='button';pl.title='Go to a place';
  pl.setAttribute('aria-haspopup','menu');pl.setAttribute('aria-expanded','false');pl.setAttribute('aria-controls','v2pm');$('#crumbs').after(pl);
  const pm=v2el('div','v2pm','gl br');pm.hidden=true;pm.setAttribute('role','menu');pm.setAttribute('aria-label','Places');app.append(pm);
  app.append(v2el('div','v2t','','<p id="v2tn"></p><p id="v2ts"></p>'));
  const co=v2el('div','v2co','',[1,2,3].map(()=>'<div class="v2cl" hidden></div>').join(''));co.setAttribute('aria-label','The story on the map');app.append(co);
  const moods=`<span class="v2ml">Mood</span>${v2btn('data-v2mood="real" aria-pressed="true" title="The photo: the film or the live map"','Real')}${v2btn('data-v2mood="xray" aria-pressed="false" title="X-ray: the city as data (X)"','X-ray')}${v2btn('data-v2mood="bones" aria-pressed="false" title="Bones: the city as a white model (B)"','Bones')}${v2btn('data-v2mood="gravity" aria-pressed="false" title="Gravity: where money is moving across Dubai, from above (G)"','Gravity')}`;
  const mp=v2el('div','v2moodp','v2mood',moods);mp.setAttribute('role','group');mp.setAttribute('aria-label','Mood');top.append(mp);   // phone: in the header
  // the lens row: search, the six lenses and the number tiles, the layer and data drawers
  const sr=v2el('div','v2srch');sr.append($('#layers .srch'));app.append(sr);
  const ln=v2el('nav','v2lens','',V2LENS.map(([k,n])=>v2btn(`data-v2lens="${k}"${k===V2.lens?' aria-current="true"':''} title="${n}: ${V2LQ[k][1]}" style="--lc:${V2LQ[k][0]}"`,n)).join(''));
  ln.setAttribute('aria-label','Lenses');app.append(ln);
  const kp=v2el('div','v2kp');kp.setAttribute('role','group');kp.setAttribute('aria-label','The lens in four numbers');app.append(kp);
  const st=v2el('div','v2st');st.setAttribute('aria-label','The numbers on the map');app.append(st);   // phone: the callouts as a list
  const nL=LAYERS.reduce((n,g)=>n+g.sub.length,0);
  app.append(v2el('div','v2tools','',`<div class="v2au">${v2btn('id="v2au" aria-haspopup="dialog" aria-expanded="false" aria-controls="v2aum" title="Who the lens is for: five questions that match 4503 to the buyer"','<span id="v2aul">For · All</span> ▾')}<div id="v2aum" class="gl" role="dialog" aria-label="Buyer match: five questions" hidden></div></div>`+
    v2btn('id="v2dat" aria-pressed="false" title="The classic intel panel: every section, chart and source"','All data ▸')+v2btn(`id="v2ly" aria-pressed="false" title="Every layer, one by one"`,`Layers · ${nL} ▸`)));
  // the two columns of cards
  const lnm=V2LENS.find(l=>l[0]===V2.lens)[1];
  const cL=v2el('aside','v2L');cL.setAttribute('aria-label',`${lnm} lens: the area`);app.append(cL);
  const cR=v2el('aside','v2R');cR.setAttribute('aria-label',`${lnm} lens: your home`);app.append(cR);
  // footer: the day bar (left), the mood with the world switch (middle), the years (right)
  const md=v2el('div','v2mood','v2mood',moods);md.setAttribute('role','group');md.setAttribute('aria-label','Mood');md.append($('#world'));dp.append(md);
  // the 3D model world keeps its own panels: the new screen steps aside while it is open
  new MutationObserver(()=>{const tw=document.body.classList.contains('twin');
    if(tw&&!V2.off){V2.off=true;document.body.classList.remove('lk2')}
    else if(!tw&&V2.off){V2.off=false;document.body.classList.add('lk2');v2Path(base());v2Render(shownL>=0?shownL:cur,false);v2Mood();try{measure()}catch(e){}}
  }).observe(document.body,{attributes:true,attributeFilter:['class']});
  v2NavInit();
  lqInit();
  for(const sd of ['L','R']){const e=v2el('button','v2e'+sd,'v2edge',`<i aria-hidden="true"></i><span>${sd==='L'?'The area':'4503'}</span>`);e.type='button';e.setAttribute('aria-expanded','true');e.setAttribute('aria-controls','v2'+sd);e.title=`Fold ${sd==='L'?'the area column':'the 4503 column'}`;e.setAttribute('aria-label',e.title);app.append(e)}
  try{const cs=localStorage.getItem('atlasLens.cols');
    if(cs==null){if(matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)>=700)v2Col('R',true)}   // an iPad starts with the film wide: the 4503 column waits on its tab
    else for(const sd of ['L','R'])if(String(cs).includes(sd))v2Col(sd,true)}catch(e){}
  v2DblInit();
  v2Touch();
  v2LensApply();v2Path(base());v2Render(shownL>=0?shownL:cur,false);v2Mood();
  try{measure()}catch(e){}
  requestAnimationFrame(()=>v2TabShow(false));addEventListener('resize',()=>v2TabShow(false));
  // the four numbers can grow a line (a lens with longer labels, an iPad): the film then starts lower
  if(window.ResizeObserver){let kh=0;new ResizeObserver(()=>{const h=$('#v2kp').offsetHeight;if(Math.abs(h-kh)>1){kh=h;if(!isPhone())try{measure()}catch(e){}}}).observe($('#v2kp'))}
  if(window.__lens)window.__lens.v2=()=>{const A=v2Old(),E=engAtlas(),f=v=>v==null?null:+v.toFixed(2),eo=s=>({v:f(s.v),v0:f(s.v0),conf:s.conf,n:s.n,N:s.N,sig:s.sig.filter(g=>g.v!=null).map(g=>[g.k,f(g.v),g.raw])});return {ar:v2Around().v,mt:v2MetroRows().map(r=>r.slice(0,6)),j:V2.j,mood:GV&&GV.want?'gravity':bnOn()?'bones':XR.want?'xray':'real',
    sc:{atlas:{v:f(E.atlas.v),v0:f(E.atlas.v0),conf:E.atlas.conf,n:E.atlas.n,N:E.atlas.N},asset:eo(E.sc.asset),life:eo(E.sc.life),pulse:eo(E.sc.pulse),alpha:eo(E.sc.alpha),gravity:eo(E.gravity)},
    grav:engGravity().map(x=>[x.n,f(x.g.v0),x.g.conf,x.rk]),
    units:A.U.map(u=>[u.no,f(u.h21),f(u.E),f(u.need),f(u.cool),f(u.sun),f(u.view),u.corner,f(u.q)]),
    vd:v2Verdicts().map(v=>[v.b,v.lab,f(v.s)]),tm:(T=>T&&[T.lab,f(T.s),T.phase,T.rec])(v2Time()),af:V2.af,
    mt:(M=>M&&[Math.round(M.mt),M.rec,M.D.map(x=>[x.n,f(x.v)])])(v2Match())}};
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
  el.textContent=`${l.kind} · ${j+1}/${L.length} · ${dateF.format(new Date())}${w?` · ${w.t.toFixed(0)}°C · wind ${Math.round(w.ws)} km/h ${card(w.wd)}`:''}`;
}
function v2PlaceMenu(){
  const j=base(),pm=$('#v2pm');
  pm.innerHTML=L.map((l,i)=>`<button type="button" role="menuitem" data-i="${i}"${i===j?' aria-current="true"':''}><b>${String(i+1).padStart(2,'0')}</b><span>${esc(l.name)}</span><small>${esc(l.kind)}</small></button>`).join('')+
    `<hr><button type="button" role="menuitem" class="v2go" data-v2act="tour"><b>▸</b><span>${touring?'Stop the descent':'Descend to home 4503'}</span><small>Film</small></button>`;
  const a=($('#crumbs').offsetParent?$('#crumbs'):$('#v2pl')).getBoundingClientRect(),b=$('#v2pl').getBoundingClientRect();
  if(!isPhone()){pm.style.left=Math.round(a.left)+'px';pm.style.top=Math.round(b.bottom+6)+'px'}else{pm.style.left='';pm.style.top=''}
}
function v2Menu(k,from){
  if(k)v2Hi(false);const was=V2.menu;V2.menu=k;const pm=$('#v2pm'),am=$('#v2aum');
  if(k==='pl')v2PlaceMenu();
  if(k==='au'){if(was!=='au'){const A=V2.af||{},i=V2Q.findIndex(q=>!A[q[0]]);V2.qs=i<0?0:i;V2.qa=from||$('#v2au')}am.innerHTML=v2QForm()}
  pm.hidden=k!=='pl';am.hidden=k!=='au';
  // on a large screen the five questions open beside the button that opened them (UX review, 5 Dec); a phone keeps its sheet
  if(k==='au'){const a=V2.qa;if(!isPhone()&&a&&a.getClientRects().length){const r=a.getBoundingClientRect(),w=Math.min(372,innerWidth-24),h=am.offsetHeight;
      am.style.position='fixed';am.style.right='auto';am.style.left=Math.round(clamp(r.left,12,innerWidth-w-12))+'px';
      am.style.top=Math.round(r.bottom+6+h<=innerHeight-12?r.bottom+6:Math.max(12,r.top-6-h))+'px'}
    else{am.style.position=am.style.left=am.style.top=am.style.right=''}}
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
  const glv=!!(GV&&GV.lv),m=LIVE.act||glv?(glv&&GV.ph?(GV.want?'gravity':GV.next||'real'):LMD.m):GV&&GV.want?'gravity':GV&&GV.ph==='out'?GV.next||'real':bnOn()?'bones':XR.want?'xray':'real';   // on the way down: the mood asked for
  for(const b of document.querySelectorAll('[data-v2mood]')){const k=b.dataset.v2mood;b.setAttribute('aria-pressed',k===m?'true':'false');
    b.classList.toggle('busy',(k==='xray'&&XR.busy)||(k==='bones'&&BN.busy)||(k==='gravity'&&!!GV&&GV.ph==='wait'));b.disabled=((k==='xray'||k==='gravity')&&!!XR.err)||(k==='bones'&&!!BN.err)}
  document.body.classList.toggle('v2real',m==='real');
  V2.nvk='';if(S.cam)v2Nav(S.cam);
}
function v2SetMood(m){
  if(LIVE.act&&lmSet(m))return;   // the live map's moods (livemood.js)
  if(m==='gravity'){if(!GV.want)gvToggle(true);return}   // Gravity (gdx.js): the camera rises over Dubai; any other mood brings it down
  if(GV&&GV.ph){if(GV.want)gvToggle(false,m);else GV.next=m;return}
  const x=$('#xrB'),b=$('#bnB'),xp=XR.want&&!BN.want,bp=bnOn();
  if(m==='real'){if(bp)b.click();else if(XR.want)x.click()}
  else if(m==='xray'){if(!xp)x.click()}
  else if(m==='bones'){if(!bp)b.click()}
}

// ---- the cards ----
const v2k=t=>t.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
const v2c=(t,body,cls,sum)=>{const k=v2k(t),f=V2.fold.has(k);
  return `<section class="v2c${cls?' '+cls:''}${f?' fold':''}" data-k="${esc(k)}"><h2 class="v2h"><button type="button" class="v2fb" aria-expanded="${f?'false':'true'}" title="Fold or open this card"><span class="v2ht">${t}</span><i class="v2ln" aria-hidden="true"></i><span class="v2sum"${sum!=null?' data-fix="1"':''}>${sum||''}</span><i class="v2cv" aria-hidden="true"></i></button></h2>${body}</section>`};
const v2a=(m,lab)=>`${m.startsWith('p:')?Pp(m.slice(2)):Mm(m)} role="button" tabindex="0"${lab?` aria-label="${lab}"`:''}`;
const v2d=v=>`<span class="v2dn">▼ ${typeof v==='string'?v.replace('-',''):Math.abs(v).toLocaleString('en-US')}%</span>`,v2u=v=>`<span class="v2up">▲ ${v.toLocaleString('en-US')}%</span>`;
function v2Kp(j){
  if(V2.lens!=='value')return v2KpL(V2.lens);
  const k=(l,v,s,m,cls)=>`<div class="v2k ck${cls?' '+cls:''}" ${v2a(m)}><p>${l}</p><b>${v}</b><span>${s}</span>${RI}</div>`,bl=daysTo(2029,9,9);
  const blue=k('Blue Line opens in',`${cu(bl)}<small> days</small>`,'9 Sep 2029 · RTA','blue','acc');
  const g=v2G(j),tv=(id,v)=>`<span data-tv="${id}">${v}</span>`;
  if(g==='city')return k('Sales 2025 · AED',`${cu(917)}<small>B</small>`,`${v2u(20)} · 270,328 deals`,'dld2025')+k('Median · AED/ft²',cu(1368),'Dubai, ready apts','medianCity')+
    k('Price trend 2026',`−4.5<small>%</small>`,'ValuStrat · YoY','idx2026')+blue;
  if((g==='project'||g==='tower')&&ENG2.st!==0){const p=eng2On()&&ENG2.by[ENG2HOME]?ENG2.by[ENG2HOME].p:null,W=f=>eng2Why(ENG2HOME,f),wt=ENG2.st===1?'loading':'could not load';
    if(!p)return k('Value today · AED/ft²','—',wt,W('market_atlas'))+k('Paid vs fair','—',wt,W('market_atlas'))+k('Deals in profit','—',wt,W('market_atlas'))+k('Median ROI','—',wt,W('market_atlas'));
    const pf=p.cs_recent_paid_vs_fair_pct,ro=p.cs_median_roi_pct,sg=v=>v>0?'+':v<0?'−':'±';
    return k('Value today · AED/ft²',cu(Math.round(p.cs_value_now_aed_sqm/10.764)),`Creek Waters 2 · ${Math.round(p.cs_value_conf_pct||0)}% · engine`,W('market_atlas'),'gold')+
      k('Paid vs fair',pf!=null?`${sg(pf)}${Math.abs(pf).toFixed(1)}<small>%</small>`:'—',`${Math.round(p.cs_recent_under_fair_pct||0)}% of ${Math.round(p.cs_recent_sales_6m||0)} recent buyers under`,W('market_atlas'))+
      k('Deals in profit',`${Math.round(p.cs_successful_pct||0)}<small>%</small>`,`of ${fmI(p.cs_deals||0)} deals`,W('market_atlas'))+
      k('Median ROI',ro!=null?`${sg(ro)}${Math.abs(ro).toFixed(1)}<small>%</small>`:'—',`${p.cs_median_multiple!=null?(+p.cs_median_multiple).toFixed(2)+'×':''} · ${e2pc(p.cs_median_annual_pct)} a year`,W('market_atlas'))}
  if(g==='project')return k('Construction',tv('cw2Prog',TV.cw2Prog(S.t)),'DLD · 31 Jul 2026','cw2Prog')+k('Handover','Dec 2027',`${tv('hand',TV.hand(S.t))} · Emaar`,'cw2Time')+
    k('2 BR asking · AED/ft²','2,432<small>–2,802</small>','2026 listings','cw2Ask')+k('Over the area median','+9<small>% to </small>+25<small>%</small>','vs AED 2,238/ft²','cw2Prem','gold');
  if(g==='tower')return k('Creek Waters 2',`54<small> floors</small>`,'≈196 m to the crown','cw2Floors')+k('Home 4503','Level 45',`≈${H45Y} m up · west corner`,'h45Pos','gold')+
    k('Construction',tv('cw2Prog',TV.cw2Prog(S.t)),tv('cw2State',TV.cw2State(S.t)),'cw2Time')+k('Handover','Dec 2027',tv('hand',TV.hand(S.t)),'cw2Prog');
  if(g==='floor')return k('Home 4503',`3<small> BR</small>`,'west corner · level 45','h45Home')+k('Size',`${cu(H45FT)}<small> ft²</small>`,`${Math.round(H45FT/10.764)} m² · 3D model`,'h45Home')+
    k('Value',`<small>AED </small>${(H45V/1e6).toFixed(2)}<small>M</small>`,`${fmI(H45PSF)}/ft² · 5 sales`,'h45Price')+
    (()=>{const U=v2Units(),me=U.find(u=>u.no==='03'),rk=[...U].sort((a,b)=>b.q-a.q).indexOf(me)+1;
      return k('Home score',`${me.q.toFixed(1)}<small> / 10</small>`,rk===1?'the best on the floor':`${rk}${rk===2?'nd':rk===3?'rd':'th'} of 8 on the floor`,'v2u03','gold')})();
  if(g==='home'){const sn=sunSel(),lit=glassLit(sn);
    return k('Bedrooms','3','walk-in · 2 baths','h45Layout')+k('Living & dining',`45<small> m²</small>`,'7.5 × 6.0 m','h45Living')+
      k('Corner glass',`2<small> sides</small>`,'south-west and north-west','h45Face')+k('Sun on the glass',lit?'Yes':'No',`at ${fmT(sn.t)}`,'sunNow',lit?'gold':'')}
  if(g==='view'){const D=day();
    const km=d=>d>=1000?`${(d/1000).toFixed(1)}<small> km</small>`:`${Math.round(d)}<small> m</small>`;   // as the list writes it (fmD)
    return k('Burj Khalifa',km(PI.burj.d),`${fmB(PI.burj.b)} · in the view`,'p:burj')+k('Eye height',`${H45Y}<small> m</small>`,'level 45','h45Pos')+
      k('Sunset',fmT(D.set),`in view · ${fmB(D.setAz)}`,'sunT','sun')+k('Dubai Creek',km(PI.creek.d),fmB(PI.creek.b),'p:creek')}
  return k('Median · AED/ft²',cu(2238),`${v2d(-6.4)} · Jul–Oct 2026`,'areaMed')+k('Gross yield',`${cu(5.56,2)}<small> %</small>`,'Resale · Q3 2026','dchQ3')+
    k('Resale deals',cu(294),`${v2d(-28.1)} · Q3 2026`,'dchQ3')+blue;
}
function v2Prices(){
  const d=[['Palm Jumeirah',2547],['Downtown',2363],['Creek Harbour',2238,1],['Business Bay',1715],['Al Jaddaf',1585]],mx=Math.max(...d.map(r=>r[1]));
  // each bar in its class against Creek Harbour, as on the map (layer style: slate cheaper, sand the same, ember dearer)
  const vc=v=>{const p=(v/2238-1)*100;return Math.abs(p)<=5?'#E9DCC6':p<=-20?'#7A8BA3':p<0?'#A2B0C2':p>=20?'#EA580C':'#FB923C'};
  return v2c('Area prices',`<p class="v2s">Median, ready apartments · AED/ft² · Jul–Oct 2026</p><div class="v2bars ck" ${v2a('areaMed','Area prices: the figures behind them')}>${d.map(r=>`<div class="v2b vc${r[2]?' hi':''}" style="--bc:${vc(r[1])}"><span>${r[0]}</span><i><b style="width:${(r[1]/mx*100).toFixed(1)}%"></b></i><em>${fmI(r[1])}</em></div>`).join('')}</div>`+
    `<p class="v2n ck" ${v2a('dchChange')}>Since spring: Creek Harbour ${v2d(MKT.m_dch[1].toFixed(1))} · Downtown ${v2d(MKT.m_dt[1].toFixed(1))} · Business Bay ${v2d(MKT.m_bb[1].toFixed(1))}</p>`);
}
function v2Resale(){
  const t=(l,v,ch,m)=>`<div class="v2tile ck" ${v2a(m)}><p>${l}</p><b>${v}</b>${ch}</div>`;
  return v2c('Resale · Q3 2026',`<div class="v2tiles">${t('Value','AED 780.3M',v2d(-30.4),'dchQ3')}${t('Average','2,300<small>/ft²</small>',v2d(-2.7),'dchQ3')}${t('2 BR rent','AED 139,611',v2d(-7),'dchQ3')}${t('H1 2026 average','2,399<small>/ft²</small>',v2u(5.3),'dchH1')}</div>`+
    `<p class="v2sig"><b>Signal</b> · volume down, prices softening, yield holding above 5.5%.</p>`);
}
const v2r=(m,a,b,n)=>`<div class="v2r ck" ${v2a(m)}><span>${a}</span><b>${b}</b>${n?`<small>${n}</small>`:''}</div>`;
const v2bars=(d,m,lab)=>{const mx=Math.max(1,...d.map(r=>r[1]));return `<div class="v2bars ck" ${v2a(m,lab)}>${d.map(r=>`<div class="v2b${r[2]?' hi':''}"><span>${r[0]}</span><i><b style="width:${(r[1]/mx*100).toFixed(1)}%"></b></i><em>${fmI(r[1])}</em></div>`).join('')}</div>`};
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
  const pr=Math.round((H45PSF/2238-1)*100),M=v2Money(),c2=ciGet('Creek Waters 2');
  return v2c('Value of 4503 <span class="v2calc">from sales</span>',`<p class="v2s">AED/ft² · the home against its tower, the island and the area</p>${v2bars([['Area median',2238],['Island, sold',CI.psf],['2 BR asks, from',2432],['2 BR asks, to',2802],['Home 4503',H45PSF,1]],'h45Price','The value of 4503 against the tower, the island and the area')}`+
    `<div class="v2rl">${v2r('h45Price','Home 4503, value',`AED ${(H45V/1e6).toFixed(2)}M`,`${fmI(H45FT)} ft² × AED ${fmI(H45PSF)}/ft², the median of the tower's 3-bed sales`)}${v2r('h45Price','Against the area median',(v=>`${v>=0?'+':'−'}${Math.abs(v)}%`)(pr),'Creek Harbour, AED 2,238/ft²')}`+
    `${v2r('v2m_comps','3-bed sold, tower',`${fmI(Math.round(M.lo))}–${fmI(Math.round(M.hi))}/ft²`,'5 sales, Aug 2025–May 2026 · two on levels 39–48')}`+
    `${c2?v2r('ci_cw2','Creek Waters 2, Jan–Oct 2026',`${c2[4]} sales`,`about AED ${fmI(c2[5])}/ft² · all bedrooms`):''}${v2r('cw2Plan','Payment plan','10 / 80 / 10','Emaar')}</div>`);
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
// ---------- Atlas scores, calculated (Raed, 3 Dec: "more data, scoring system, micro scoring") ----------
// Every score is built from micro-scores 0-10 measured from data the lens already has, each tagged with where it comes from:
// calc (computed here from the map, the 3D model or the sun), pub (published market data), demo (made up for the design pass).
//   Life  = daily life: the metro on foot along the streets (open at the rail date), park, shop, mosque on foot, school and clinic by car (OSM)
//   Asset = the home itself: sun (enough by the standard, less the summer heat), view, corner (3D model and sun), delivery (DLD), income (yield)
//   Pulse = the market now: price trend and resale volume (published), new supply against sales (demo model)
//   Alpha = what the price does not show yet: value for money (against the demo price), the Blue Line before it opens
//   Market Atlas = Asset 45 · Pulse 30 · Alpha 25; Personal Atlas = 70% Market + 30% Life (Atlas Engine v2, 5 Dec 2026)
Object.assign(SRCS,{osm:['OpenStreetMap contributors: places, streets and metro stations (ODbL)','https://www.openstreetmap.org/copyright'],
  bre209:['BRE 209, 3rd edition (2022): a home should get at least 1.5 h of sun on 21 March','https://egi.co.uk/legal/right-of-light-revised-guidance-receives-green-light'],
  en17037:['EN 17037 Daylight in buildings: sun 1.5 h minimum, 3 h medium, 4 h high','https://genorma.com/en/project/show/cen:proj:74896'],
  safat:['Al Sa\'fat, Dubai Green Building System: glazing and solar heat (Dubai Municipality)','https://www.dm.gov.ae/wp-content/uploads/2023/01/Al-Safat-–-Dubai-Green-Building-System-2nd-editionJan2023.pdf']});
const V2NEAR0=[['Swiss International Scientific School',1663],['Mediclinic',750],['a park',376],['Spinneys',486],['a mosque',1186]];   // from 4503 in a straight line (the X-ray's data), until it loads
const V2FAC={'01':[234],'02':[234],'03':[234,324],'04':[324,54],'05':[54],'06':[54],'07':[54,144],'08':[144,234]};   // the bearings of each level-45 home's glass (the tower's four sides)
const V2VW=[['burj',3],['creek',2],['m_dt',1.5],['sea',1.5],['rak',1],['canal',1],['ctower',.5],['difc',.5],['frame',.5]];   // what is worth seeing, Atlas's weights
const V2AW={asset:.35,pulse:.25,alpha:.2,life:.2};
const V2SC=[['asset','Asset','#FB923C','251,146,60'],['life','Life','#22C58B','34,197,139'],['pulse','Pulse','#C4B5FD','196,181,253'],['alpha','Alpha','#8B5CF6','139,92,246']];   // the lens families (Raed, 5 Dec)
const v2fw=t=>clamp((30-t)/22,0,1)*10,v2fd=t=>clamp((20-t)/14,0,1)*10,v2lin=(v,a,b)=>clamp((v-a)/(b-a),0,1)*10;   // on foot up to 30 min, by car up to 20 (the X-ray grid's curves)
let V2SUN=null;
// the sun on each home's glass, against the standard need (Raed, 3 Dec: "the sun could be positive and negative based on the standard needs of sun for each apartment")
//   enough (+): hours of direct sun on the glass on 21 March, every 5 minutes (BRE 209 and EN 17037: 1.5 h minimum, 3 h medium, 4 h high)
//   heat (−): clear-sky direct sun on the glass on summer afternoons, noon to sunset, the 15th of May to September, every 10 minutes,
//             kWh per m² of glass a day (Meinel, Kasten–Young air mass; a corner home averages its two sides), against glass facing due west
//   both before shade from other towers
const v2Dni=el=>{const am=1/(Math.sin(el*D2R)+.50572*Math.pow(el+6.07995,-1.6364));return 1.353*Math.pow(.7,Math.pow(am,.678))};
const v2Irr=(s,f)=>Math.max(0,Math.cos(s.el*D2R)*Math.cos((s.az-f)*D2R))*v2Dni(s.el);   // kW per m² of vertical glass facing f
const v2Need=h=>h>=4?10:h>=3?7.5+(h-3)*2.5:h>=1.5?5+(h-1.5)/1.5*2.5:h/1.5*5;
function v2SunStd(){
  if(V2SUN)return V2SUN;const y=dxbNow().y,ks=Object.keys(V2FAC),h={},E={};let W=0;for(const k of ks){h[k]=0;E[k]=0}
  for(let t=0;t<1440;t+=5){const s=sunPos(dxbDate(y,3,21,t));if(s.el<=.5)continue;for(const k of ks)if(V2FAC[k].some(f=>Math.abs(rel(s.az-f))<90))h[k]+=5/60}
  for(let mo=5;mo<=9;mo++)for(let t=720;t<1440;t+=10){const s=sunPos(dxbDate(y,mo,15,t));if(s.el<=.5)continue;
    W+=v2Irr(s,270)/30;for(const k of ks)E[k]+=V2FAC[k].reduce((a,f)=>a+v2Irr(s,f),0)/V2FAC[k].length/30}
  V2SUN={h,E,W};return V2SUN;
}
// the eight homes on level 45: sun, view and corner, and their home score (sun 2 : view 3 : corner 1)
function v2Units(){
  const S2=v2SunStd(),tw=V2VW.reduce((a,v)=>a+v[1],0);
  return TWU.map(u=>{const fs=V2FAC[u.no],seen=V2VW.filter(([id])=>PI[id]&&fs.some(f=>Math.abs(rel(PI[id].b-f))<60));
    const h21=S2.h[u.no],E=S2.E[u.no],need=v2Need(h21),cool=clamp(1-E/S2.W,0,1)*10,sun=(need+cool)/2;
    const view=seen.reduce((a,v)=>a+v[1],0)/tw*10,corner=fs.length>1?10:5;
    return {no:u.no,u,fs,h21,E,W:S2.W,need,cool,sun,view,corner,seen:seen.map(v=>v[0]==='m_dt'?'Downtown':PI[v[0]].n),q:(2*sun+3*view+corner)/6}});
}
// daily life from 4503: the X-ray's places when loaded; the metro along the streets, open at the rail date
function v2Place(){
  let near=V2NEAR0;
  if(XM.st===2&&XM.po.length&&XR.U){const H=XR.U.uHome.value;near=[0,1,2,3,4].map(k=>{let b=null;for(const p of XM.po){if(p.c!==k)continue;const d=Math.hypot(p.x-H.x,p.y-H.y);if(!b||d<b[1])b=[p.n||V2NEAR0[k][0],d]}return b||V2NEAR0[k]})}
  const blue=S.t>=BLUE,all=MT.st===2&&MT.sts.length&&XR.U?(()=>{const H=XR.U.uHome.value;return MT.sts.map(s=>[s.n,s.lines,s.con?1:0,s.walk>0&&s.walk<4000?s.walk:0,Math.hypot(s.x-H.x,s.y-H.y)])})():V2MT0;
  const st=all.filter(r=>r[3]>0&&(!r[2]||blue)).sort((a,b)=>a[3]-b[3])[0],mw=st?Math.max(1,Math.round(st[3]/80)):0;
  const nb=all.filter(r=>r[3]>0&&r[2]&&!blue).sort((a,b)=>a[3]-b[3])[0];
  const W=k=>xmWalk(near[k][1]),D=k=>xmDrive(near[k][1]);
  return [
    {n:'Metro on foot',v:mw?v2fw(mw):0,d:mw?`${st[0]} · ${mw} min along the streets`:`No open station within a walk${nb?` · ${nb[0]} opens 9 Sep 2029, ${Math.max(1,Math.round(nb[3]/80))} min`:''}`,g:'calc'},
    {n:'School by car',v:v2fd(D(0)),d:`${near[0][0]} · ${D(0)} min`,g:'calc'},
    {n:'Clinic by car',v:v2fd(D(1)),d:`${near[1][0]} · ${D(1)} min`,g:'calc'},
    {n:'Park on foot',v:v2fw(W(2)),d:`${near[2][0]} · ${W(2)} min`,g:'calc'},
    {n:'Shop on foot',v:v2fw(W(3)),d:`${near[3][0]} · ${W(3)} min`,g:'calc'},
    {n:'Mosque on foot',v:v2fw(W(4)),d:`${near[4][0]} · ${W(4)} min`,g:'calc'}];
}
// the parts model the verdicts and the match report still use (Raed's order, step 4 moves them onto the engine); the four scores and
// the Atlas score now come from the engine (engine.js)
function v2Old(){
  const P=v2Place(),U=v2Units(),me=U.find(u=>u.no==='03'),blue=S.t>=BLUE,prog=S.t>=HANDOVER?100:cw2Prog(S.t);
  const wl=v2LifeW();
  P.forEach((p,i)=>{p.w=wl[i]});
  const prem=Math.round((H45PSF/MKT.m_dch[0]-1)*100),ratio=supRatio(S.t);
  const fest=(MT.st===2&&MT.sts.length?MT.sts.map(s=>[s.n,s.walk]).find(r=>r[0]==='Dubai Festival City'):null)||[V2MT0[0][0],V2MT0[0][3]],fm=Math.max(1,Math.round(fest[1]/80));
  const S4={
    asset:[{n:'Sunlight',v:me.need,w:.1,d:`${me.h21.toFixed(1)} h of sun on the glass on 21 March · the standard asks 1.5 h; 3 h medium, 4 h high`,g:'calc'},
      {n:'Summer heat',v:me.cool,w:.1,d:`${me.E.toFixed(1)} kWh/m² of afternoon sun on the glass a summer day · less is better: none = 10, west glass (${me.W.toFixed(1)}) = 0`,g:'calc'},
      {n:'View',v:me.view,w:.3,d:`Faces ${me.seen.slice(0,4).join(', ')}`,g:'calc'},
      {n:'Corner',v:me.corner,w:.1,d:me.fs.length>1?'Glass on two sides':'Glass on one side',g:'calc'},
      {n:'Delivery',v:prog/10,w:.2,d:`${prog}% built at the rail date · DLD 82% on 31 Jul 2026`,g:'pub'},
      {n:'Income',v:v2lin(5.56,4,8),w:.2,d:'5.56% gross yield, Creek Harbour resale, Q3 2026 · 4% = 0, 8% = 10',g:'pub'}],
    life:P,
    pulse:[{n:'Price trend',v:v2lin(MKT.m_dch[1],-10,10),w:.4,d:`${MKT.m_dch[1]}% since spring · −10% = 0, +10% = 10`,g:'pub'},
      {n:'Sales',v:v2lin(-28.1,-40,40),w:.3,d:'294 resale deals in Q3, −28.1% on a year · −40% = 0, +40% = 10',g:'pub'},
      {n:'New supply',v:v2lin(ratio,2.5,.5),w:.3,d:`Homes handed over in a year: ${ratio.toFixed(1)}× what the district sells · 2.5× = 0`,g:'demo'}],
    alpha:[{n:'Value for money',v:clamp(me.q-prem/5,0,10),w:.5,d:`Home score ${me.q.toFixed(1)} against a value ${Math.abs(prem)}% ${prem>=0?'over':'under'} the area median (from the tower's sales) · 1 point a 5%`,g:'calc'},
      {n:'Blue Line ahead',v:blue?0:v2fw(fm),w:.5,d:blue?'Open: in the price now':`Dubai Festival City, ${fm} min on foot from 9 Sep 2029`,g:'calc'}]};
  const sc={};for(const k in S4){const a=S4[k];sc[k]={parts:a,v:a.reduce((t,p)=>t+p.v*p.w,0)/a.reduce((t,p)=>t+p.w,0),demo:a.some(p=>p.g==='demo')}}
  return {sc,U,me};
}
// the score cards behind the rings (the standard data card: the numbers, how they were made, the sources)
// the score cards behind the rings (the standard data card): the engine's signals, the ones with data first, what each missing one needs
const V2SN={asset:'Asset · what the market says',life:'Life · this buyer and 4503',pulse:'Pulse · momentum now',alpha:'Alpha · what the price does not show yet',gravity:'Gravity · where money is going'};
const V2SH={asset:'The engine\'s thirteen Asset signals (supply and capital), each weighted as in the engine. A signal counts only with real data; each is ranked among the island\'s 22 projects (0 = the lowest, 10 = the highest) or read on the range shown. The sun, view and corner of 4503 are not market signals: they are its Home score.',
  life:'The engine\'s seven Life dimensions: the buyer\'s answers (the Afile) against what 4503 offers (its Cfile: so far the places round it from OpenStreetMap and its timeline). On foot 10 up to 8 minutes and 0 from 30; by car 10 up to 6 and 0 from 20. Community and language need the residents\' profile, work pattern a question we do not ask yet.',
  pulse:'Atlas Engine v2: sales activity 70%, price change 30% (its backtest set them: rank correlation 0.33 with next year\'s sales). The engine reads 90 days of sales against the project\'s own year; the lens has Jan–Oct 2026, so it ranks the sales pace among the island\'s 22 projects. Price change: Creek Harbour\'s resale price, Jul–Oct against Mar–Jun.',
  alpha:'Atlas Engine v2: is it priced below what it should be? Fair-value gap 58%: each bedroom size\'s AED/ft² against the island\'s median for that size, weighted by sales, ranked among the 22 projects (cheaper = more). Gravity gap 10% (until Gravity passes a backtest; 30% at most): its Gravity\'s rank against its price\'s. Rent yield against peers 32%: needs Ejari rents by project.',
  gravity:'Atlas 3.1: the engine reads the present, Gravity reads where committed money is going before the price moves. Sales speed and money committed are ranked among the island\'s 22 projects; infrastructure arriving is the walk to the new Blue Line station, stronger as its opening comes closer (a quarter of its weight four years out, all of it at opening, half once open); residents arriving rises over the three years to handover.'};
const V2SS={asset:['cifs','wg'],life:['osm','ktblue'],pulse:['cifs'],alpha:['cifs','ktblue','osm'],gravity:['cifs','ktblue','osm']};
const V2CFN='Confidence = signals with data × 60% + fresh data × 40% (a monthly release is fresh for 45 days, a quarterly one for 123). As in Atlas Engine v2: 40% and over shown; 20–40%: low confidence; under 20%: pending.';
const v2Cf=s=>`${s.v==null?'Pending':engFmtH(s)+' / 10'}`;
const v2CfL=s=>`Confidence ${s.conf}%${engLab(s.conf)?' · '+engLab(s.conf):''}${s.N?` · ${s.n} of ${s.N} signals`:s.eng?' · Atlas Engine':''}`;
// a score's signals as a compact list: bars for those with data, then the missing ones and the data each needs
const V2SCC={asset:'#FB923C',life:'#22C58B',pulse:'#C4B5FD',alpha:'#8B5CF6',gravity:'linear-gradient(90deg,#e2e8ff,#a78bfa)'};
const v2SigX=(s,k)=>`<div class="v2sx"${k?` style="--sc:${V2SCC[k]}"`:''}>${s.sig.filter(g=>g.v!=null).map(g=>`<div><span>${esc(g.n)} <em>${Math.round(g.w*100)}%</em></span><i><b style="width:${Math.round(g.v*100)}%"></b></i><strong>${(g.v*10).toFixed(1)}</strong><small>${esc(g.raw)}</small></div>`).join('')}`+
  `${s.n<s.N?`<p>Not in yet: ${s.sig.filter(g=>g.v==null).map(g=>`${esc(g.n.toLowerCase())} <em>(${esc(g.need)})</em>`).join(' · ')}</p>`:''}</div>`;
const v2Sc=k=>{const A=engAtlas();return k==='gravity'?A.gravity:A.sc[k]};
for(const k of ['asset','life','pulse','alpha','gravity'])MET['v2sc_'+k]={t:V2SN[k],g:'calc',p:k==='life'?'for this buyer':k==='gravity'?'Creek Waters 2 · at the rail date':'Creek Waters 2 · at the rail date',
  v:()=>v2Cf(v2Sc(k)),x:()=>`<p class="v2cfl">${v2CfL(v2Sc(k))}${k==='gravity'?` · ${engGravity().find(x=>x.n==='Creek Waters 2').rk} of 22 on the island`:''}</p>`+v2SigX(v2Sc(k),k),
  r:()=>v2Sc(k).sig.map(g=>[`${g.n} · ${Math.round(g.w*100)}%`,g.v!=null?`${(g.v*10).toFixed(1)} · ${esc(g.raw)}${g.fresh?'':' · not fresh'}`:`no data yet · needs ${esc(g.need)}`]),
  h:V2SH[k],n:V2CFN,s:V2SS[k]};
MET.v2sc_atlas={t:'Atlas score · home 4503',g:'calc',p:'at the rail date',v:()=>v2Cf(engAtlas().atlas),x:()=>`<p class="v2cfl">${engAtlas().atlas.kind==='personal'?'Personal Atlas':'Market Atlas'} · ${v2CfL(engAtlas().atlas)}</p>`,
  r:()=>{const A=engAtlas(),f=s=>s.v==null?'pending':engFmt(s);return [...Object.keys(ENGM).map(k=>[`${ENGN[k]} · ${Math.round(ENGM[k]*100)}% of Market`,`${f(A.sc[k])} · confidence ${A.sc[k].conf}% · ${A.sc[k].n} of ${A.sc[k].N} signals`]),
    ['Market Atlas',`${f(A.market)} · confidence ${A.market.conf}%`],['Life · 30% of Personal',`${f(A.sc.life)} · confidence ${A.sc.life.conf}%`],['Personal Atlas · 70% Market + 30% Life',A.personal?`${f(A.personal)} · confidence ${A.personal.conf}%`:'needs the buyer: the five questions']]},
  h:'Atlas Engine v2 (agreed 5 Dec 2026): Market Atlas = Asset 45% + Pulse 30% + Alpha 25%, no buyer needed; Personal Atlas = 70% Market Atlas + 30% Life, for the buyer who answered. Each over the scores that are not pending (20% confidence and over); its confidence is the parts\' confidence, weighted the same way. Gravity counts only inside Alpha (10% until it passes a backtest). Fear & Greed has no weight in any score. Macro, geopolitical and seasonal multipliers have no data yet and count as 1.',
  n:V2CFN,s:['cifs','wg','osm','ktblue']};
// Engine v2: once the engine's file is in, these cards show its numbers, its field meanings, its test results and its sources
const v2E2=()=>ENG2.st===2;
for(const k of ['asset','pulse','alpha','gravity']){const m=MET['v2sc_'+k],L={g:m.g,p:m.p,x:m.x,r:m.r,h:m.h,n:m.n,s:m.s},W=()=>MET[eng2Why(ENG2HOME,k)];
  Object.defineProperties(m,{g:{get:()=>v2E2()?'eng':L.g},p:{get:()=>v2E2()?`Creek Waters 2 · data to ${eng2Date()}`:L.p},x:{get:()=>v2E2()?()=>`<p class="v2cfl">${v2CfL(v2Sc(k))}</p>`:L.x},
    r:{get:()=>v2E2()?W().r:L.r},h:{get:()=>v2E2()?W().h:L.h},n:{get:()=>v2E2()?W().n:L.n},s:{get:()=>v2E2()?W().s:L.s}})}
{const m=MET.v2sc_atlas,L={g:m.g,r:m.r,h:m.h,n:m.n,s:m.s};
  Object.defineProperties(m,{g:{get:()=>v2E2()?'eng':L.g},
    r:{get:()=>v2E2()?()=>{const A=engAtlas(),f=s=>s.v==null?'pending':engFmt(s);return [...['asset','pulse','alpha'].map(k=>[`${ENGN[k]} · ${Math.round(ENGM[k]*100)}% of Market`,`${f(A.sc[k])} · confidence ${A.sc[k].conf}%`]),
      ['Market Atlas · the engine',`${f(A.market)} · confidence ${A.market.conf}%`],['Gravity · 10% of Alpha, not yet passed its test',`${f(A.gravity)} · confidence ${A.gravity.conf}%`],
      ['Life · 30% of Personal · the Lens\'s, from the buyer\'s answers',`${f(A.sc.life)} · confidence ${A.sc.life.conf}%`],['Personal Atlas · 70% Market + 30% Life',A.personal?`${f(A.personal)} · confidence ${A.personal.conf}%`:'needs the buyer: the five questions'],
      ['Data',`to ${eng2Date()} · engine ${esc((ENG2.atlas||{}).engine_version||'')}`]]}:L.r},
    h:{get:()=>v2E2()?esc(ENG2.fields.market_atlas||'')+' The Personal Atlas adds the Lens\'s Life score (30%) once the buyer has answered: the engine does not score Life yet.':L.h},
    n:{get:()=>v2E2()?'The Lens shows the engine\'s numbers as they are. '+esc((ENG2.atlas||{}).disclaimer||''):L.n},s:{get:()=>v2E2()?['eng2','eng2h']:L.s}})}
// each island project's Gravity (the Growth lens's list, the wells' chips and the story points open these)
CI.p.forEach((x,i)=>{const r=()=>engGravity().find(y=>y.n===x[0]);MET['gv'+i]={t:`Gravity · ${x[0]}`,get g(){return v2E2()?'eng':'calc'},get p(){return v2E2()?`data to ${eng2Date()}`:'at the rail date'},
  v:()=>`${v2Cf(r().g)} · ${r().rk} of 22`,x:()=>`<p class="v2cfl">${v2CfL(r().g)}</p>`+v2SigX(r().g,'gravity'),
  r:()=>r().g.sig.map(g=>[`${g.n} · ${Math.round(g.w*100)}%`,g.v!=null?`${(g.v*10).toFixed(1)} · ${esc(g.raw)}`:`no data yet · needs ${esc(g.need)}`]),get h(){return v2E2()?esc(ENG2.fields.gravity||''):V2SH.gravity},get n(){return v2E2()?'A project score from the Atlas Engine, the same on each of the project\'s buildings.':V2CFN},get s(){return v2E2()?['eng2','eng2h']:V2SS.gravity}}});
for(const u of TWU)MET['v2u'+u.no]={t:`Home 45${u.no}`,g:'model',v:()=>{const x=v2Units().find(o=>o.no===u.no);return `Home score ${x.q.toFixed(1)} / 10`},
  r:()=>{const x=v2Units().find(o=>o.no===u.no);return [['Type',`${u.type} · ${fmI(u.ft)} ft²`],['Glass faces',x.fs.map(f=>fmB(f)).join(' and ')],
    ['Sun on 21 March',`${x.h21.toFixed(1)} h · ${x.h21>=4?'high':x.h21>=3?'medium':x.h21>=1.5?'meets the minimum':'below the standard'} · ${x.need.toFixed(1)}`],
    ['Summer afternoon sun',`${x.E.toFixed(1)} kWh/m² a day · ${x.cool.toFixed(1)}`],['Sun, both ways',`${x.sun.toFixed(1)} / 10`],
    ['In view',x.seen.join(', ')||'the canal side'],['View',`${x.view.toFixed(1)} / 10`],['Corner',x.fs.length>1?'two sides · 10':'one side · 5']]},
  h:'From the 3D model: which way each home\'s glass faces. Sun counts both ways. Enough sun is a plus, against the standard: hours of direct sun on the glass on 21 March (at least 1.5 h; 3 h medium, 4 h high: BRE 209, EN 17037). Summer heat is a minus: clear-sky direct sun on the glass from noon to sunset, May to September, in kWh per m² of glass a day (a corner home averages its two sides); none = 10, as much as glass facing west = 0. Both before shade from other towers. View: what lies within 60° of the glass, weighted (Burj Khalifa 3, the Creek 2, Downtown 1.5, the Gulf 1.5, Ras Al Khor 1, the canal 1, the rest 0.5). Home score: sun 2 : view 3 : corner 1.',s:['geo','noaa','bre209','en17037','safat']};
const v2tg=g=>`<u class="v2g ${g}" title="${g==='calc'?'Computed here':g==='pub'?'Published':'Demo'}">${g==='calc'?'calc':g==='pub'?'pub':'demo'}</u>`;
function v2Scores(j){
  const A=engAtlas(),sc=A.sc,def=({access:'life',living:'life',light:'asset',growth:'alpha',home:'asset'})[V2.lens]||{city:'pulse',district:'life',project:'asset',tower:'asset',floor:'asset',home:'asset',view:'alpha'}[v2G(j)],k=V2.scU||def,r=24,cf=2*Math.PI*r,a=sc[k];
  const op=s=>({ok:1,approx:.85,low:.6,none:0})[engShow(s.conf)];
  const rings=V2SC.map(([m,n,c,rgb])=>{const s=sc[m],v=s.v;return `<button type="button" data-v2sc="${m}" aria-pressed="${m===k}" title="${n}: ${v==null?'pending':engFmt(s)}, confidence ${s.conf}%">`+
    `<span class="rg${v==null?' nd':''}"><svg width="58" height="58" viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="${r}" fill="none" stroke="rgba(${rgb},${v==null?.35:.22})" stroke-width="${v==null?2:5}"${v==null?' stroke-dasharray="3 4"':''}/>`+
    (v==null?'':`<circle cx="29" cy="29" r="${r}" fill="none" stroke="${c}" stroke-opacity="${op(s)}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(v/10*cf).toFixed(1)} ${cf.toFixed(1)}" transform="rotate(-90 29 29)"/>`)+
    `</svg><b>${v==null?'—':engFmtH(s)}</b></span><span>${n}</span><small class="cf ${engShow(s.conf)}">${s.conf}%</small></button>`}).join('');
  const has=a.sig.filter(g=>g.v!=null),no=a.sig.filter(g=>g.v==null);
  // the engine's scores carry no signal list in the Lens yet (its score inputs are in the engine zip): the score, its confidence, Why
  const mic=a.eng?`<p class="v2nd">${V2SN[k]} from the Atlas Engine: ${a.v==null?`pending${a.v0!=null?' ('+a.v0.toFixed(1)+')':''}`:engFmt(a)} · confidence ${a.conf}%${a.conf<40?' · '+eng2Lab(a.conf):''}. `+
      (A.eng?`The signals behind it are in the engine's score inputs, not in the Lens yet. <button type="button" class="v2lnk" ${Mm(eng2Why(ENG2HOME,k))}>Why ▸</button>`:ENG2.st===1?'Loading the engine\'s data.':'The engine\'s data could not load.')+`</p>`:has.map(g=>`<div class="v2mr ck" ${v2a('v2sc_'+k)}><span>${esc(g.n)}<em>${Math.round(g.w*100)}%</em></span><i><b style="width:${Math.round(g.v*100)}%"></b></i><strong>${(g.v*10).toFixed(1)}</strong><small>${esc(g.raw)}${g.fresh?'':' · not fresh'}</small></div>`).join('')+
    (k==='life'&&!has.length?`<p class="v2nd">Life is the buyer against the home: it needs the buyer's answers. <button type="button" class="v2lnk" data-v2act="match">Answer the five questions ▸</button></p>`:'')+
    (no.length?`<p class="v2nx ck" ${v2a('v2sc_'+k,'The signals still missing and the data each needs')}><b>Not in yet · ${no.length}</b> ${no.map(g=>esc(g.n.toLowerCase())).join(' · ')}</p>`:'');
  const G=A.gravity,gr=engGravity().find(x=>x.n==='Creek Waters 2'),me=v2Units().find(u=>u.no==='03'),at=A.atlas;
  const why=at.v==null?'Most signals are not in yet.':at.kind==='market'?'no buyer needed · answer the five questions for the Personal Atlas':'for this buyer';
  return v2c(`Atlas score · 4503 ${A.eng?'<span class="v2calc e2">engine</span>':ENG2.st!==0?'<span class="v2calc">pending</span>':'<span class="v2calc">calculated</span>'}`,`<div class="v2atl ck${at.v==null?' nd':''}" ${v2a('v2sc_atlas','The Atlas score: how it is built')}><b>${at.v==null?'—':engFmtH(at)}</b><span>/ 10</span><em class="v2cf ${engShow(at.conf)}">${at.v==null?'pending':engLab(at.conf)||'confidence'} · ${at.conf}%</em>`+
      `<small>${at.kind==='personal'?'Personal Atlas · 70% Market + 30% Life':'Market Atlas · Asset 45 · Pulse 30 · Alpha 25'} · ${at.N?`${at.n} of ${at.N} signals`:A.eng?`Atlas Engine · data to ${eng2Date()}`:ENG2.st===1?'loading the engine\'s data':'the engine\'s data could not load'}${why?' · '+why:''}</small></div>`+
    `<div class="v2rings">${rings}</div><div class="v2mic" style="--v2c:${V2SCC[k]}"><p class="v2s">${V2SN[k]} <span class="v2cfs">· ${esc(v2CfL(a))}</span></p>${mic}</div>`+
    `<div class="v2gvr ck" ${v2a('v2sc_gravity','Gravity: where money is going')}><i aria-hidden="true"></i><span><b>Gravity</b> where money is going<small>${gr.rk} of 22 on the island · confidence ${G.conf}%</small></span><strong>${engFmtH(G)}</strong></div>`+
    `<div class="v2hsr ck" ${v2a('v2u03','Home 4503: sun, view and corner')}><span>Home score <small>sun, view and corner · the home itself, not the market</small></span><strong>${me.q.toFixed(1)}</strong></div>`+
    `<p class="v2n">${A.eng?`Atlas Engine ${esc((ENG2.atlas||{}).engine_version||'')} · data to ${eng2Date()}. Life is the Lens's own, from the buyer's answers. Tap a ring for its detail.`:'Engine rule: only real data counts; each score shows its confidence. Tap a ring for its signals.'}${k==='life'&&XR.want?` <button type="button" class="v2lnk" data-xm="life">Life on the map ▸</button>`:''}</p>`);
}
// level 45: the eight homes, scored
function v2Floor(){
  const U=v2Units(),best=Math.max(...U.map(u=>u.q));
  return v2c('Level 45 · 8 homes, scored',`<p class="v2s">Sun (enough, less the summer heat), view and corner <span class="v2key"><i class="l"></i>sun <i class="v"></i>view <i class="c"></i>corner</span></p><div class="v2hs">`+
    U.map(x=>`<div class="ck${x.no==='03'?' hi':''}" ${v2a('v2u'+x.no,`Home 45${x.no}: its scores`)}><b>45${x.no}</b><span>${x.u.type} · ${fmI(x.u.ft)} ft²<small>${esc(x.u.face)}</small></span>`+
      `<i class="mb"><i class="l" style="width:${(x.sun*10).toFixed(0)}%"></i><i class="v" style="width:${(x.view*10).toFixed(0)}%"></i><i class="c" style="width:${(x.corner*10).toFixed(0)}%"></i></i><strong${x.q===best?' class="top"':''}>${x.q.toFixed(1)}</strong></div>`).join('')+`</div>`);
}
// ---------- money for 4503 and the verdict for each buyer (Raed, 3 Dec: "ok" to items 3 and 4) ----------
// Published inputs, each with its source; the value of 4503 (H45PSF) is worked out from the tower's registered 3-bed sales, so the money is calculated.
Object.assign(SRCS,{
  pfcw2:['Property Finder: Creek Waters 2 sales (DLD records), 3-bed, Aug 2025 to May 2026','https://www.propertyfinder.ae/en/transactions/buy/dubai/dubai-creek-harbour-the-lagoons-creek-waters-2'],
  pfrent3:['Property Finder: Creek Crescent 3-bed rents (registered), Apr to Jun 2026','https://www.propertyfinder.ae/en/plp/rent/apartment-for-rent-dubai-dubai-creek-harbour-the-lagoons-creek-crescent-86612458.html'],
  pfrent3b:['Property Finder: Harbour Views 1 3-bed rents (registered), Apr to Jun 2026','https://www.propertyfinder.ae/en/plp/rent/apartment-for-rent-dubai-dubai-creek-harbour-the-lagoons-harbour-views-harbour-views-1-74622546.html'],
  famsc:['fäm Properties (RERA service charge index): Creek Gate, Harbour Gate, Creek Horizon','https://famproperties.com/service-charges-dubai/dubai-creek-harbour/creek-gate'],
  cbltv:['UAE Central Bank rulebook: mortgage loan-to-value limits','https://rulebook.centralbank.ae/node/2856'],
  ktoff:['Khaleej Times: off-plan mortgages capped at 50% of the value','https://www.khaleejtimes.com/uae/uae-property-law-mortgage-financing-personal-loan-down-payment'],
  fabrate:['FAB: fixed mortgage rates from 3.99% with a salary transfer (offer to 31 Dec 2026)','https://www.bankfab.com/en-ae/personal/mortgages/mortgage-loan-for-residences-investment-in-uae'],
  cbdrate:['CBD: 3-year fixed 3.99% with a salary transfer, from 15 Nov 2026 (Mortgease)','https://mortgease.ae/market-brief/2026-11-13-cbd-november-pricing/'],
  dldfees:['Property Finder: DLD fees 2026 (4%, title deed, trustee, mortgage registration)','https://www.propertyfinder.ae/blog/dld-fees-dubai/']});
const V2R3=[['1 Jun 2026',245000],['26 May 2026',230000],['15 May 2026',250000],['1 Apr 2026',240000]];   // 3-bed rents, Creek Crescent: new Emaar tower, 1,578 ft²
const V2R3B=[['20 Jun 2026',215000,1707],['15 May 2026',200000,1708],['15 May 2026',200000,1709],['25 Apr 2026',200000,1708]];   // Harbour Views 1: five years old (context)
const V2SVC=[['Creek Gate',20.21],['Harbour Gate',19.55],['Creek Horizon',19.51]];   // AED/ft² a year, Emaar towers in Creek Harbour
const V2CW3=H45CMP;   // Creek Waters 2 3-bed sales, off-plan (home.js: they set the value of 4503)
const V2LOAN={rate:3.99,yrs:25,ltv:.8,off:.5};   // 3-year fixed with a salary transfer (FAB, CBD); expat first home up to AED 5M: 80%; off-plan: 50%
const v2M=v=>v>=1e6?`AED ${(v/1e6).toFixed(2)}M`:v>=1e5?`AED ${Math.round(v/1e3)}k`:`AED ${(v/1e3).toFixed(1)}k`;
function v2Money(){
  const P=H45V,rent=V2R3.reduce((a,r)=>a+r[1],0)/V2R3.length,sc=V2SVC.reduce((a,r)=>a+r[1],0)/V2SVC.length,svc=sc*H45FT;
  const L=P*V2LOAN.ltv,r=V2LOAN.rate/1200,n=V2LOAN.yrs*12,mo=L*r/(1-Math.pow(1+r,-n));
  const psf=V2CW3.map(x=>x[1]/x[2]).sort((a,b)=>a-b);
  return {P,rent,sc,svc,gross:rent/P*100,net:(rent-svc)/P*100,L,mo,own:mo+svc/12,rentMo:rent/12,oq:P*.04,reg:L*.0025+290,
    lo:psf[0],hi:psf[psf.length-1],med:psf[Math.floor(psf.length/2)],plan:[[.1,'On booking',''],[.8,'During construction','to Dec 2027'],[.1,'On handover','Dec 2027']]};
}
function v2Cash(){
  const M=v2Money();
  return v2c('Money · 4503 <span class="v2calc">calculated</span>',`<p class="v2s">At its value from sales, ${v2M(M.P)} · Emaar plan 10 / 80 / 10</p><div class="v2rl">`+
    M.plan.map(([f,n,x])=>v2r('v2m_plan',`${n} · ${f*100}%`,v2M(M.P*f),x)).join('')+
    v2r('v2m_plan','DLD registration · 4%',v2M(M.oq),'Oqood, when the sale is registered')+
    v2r('v2m_loan','Mortgage, bought ready',`${v2M(M.mo)} a month`,`80% loan, ${V2LOAN.rate}% fixed for 3 years, ${V2LOAN.yrs} years · off-plan loans stop at 50%`)+`</div>`);
}
function v2Yield(){
  const M=v2Money();
  return v2c('Rent and yield · 4503',`<p class="v2s">3-bed rents in a new Creek Harbour tower · 2026</p><div class="v2rl">`+
    v2r('v2m_rent','Rent, 3-bed',`${v2M(M.rent)} a year`,'4 contracts, Creek Crescent, Apr–Jun 2026 · AED 230–250k')+
    v2r('v2m_yield','Gross yield',`${M.gross.toFixed(1)}%`,'at its value from sales')+
    v2r('v2m_svc','Service charge',`${v2M(M.svc)} a year`,`AED ${M.sc.toFixed(1)}/ft² in similar Emaar towers`)+
    v2r('v2m_yield','Net yield',`${M.net.toFixed(1)}%`,'after the service charge')+
    v2r('v2m_own','To own or to rent',`${v2M(M.own)} · ${v2M(M.rentMo)}`,'a month: mortgage and service charge · the rent')+`</div>`);
}
Object.assign(MET,{
  v2m_plan:{t:'Payment plan · 4503',g:'calc',v:()=>`${v2M(H45V)} · 10 / 80 / 10`,
    r:()=>{const M=v2Money();return [...M.plan.map(([f,n,x])=>[`${n} · ${f*100}%`,v2M(M.P*f)+(x?' · '+x:'')]),['DLD registration (Oqood) · 4%',v2M(M.oq)],['DLD admin, off-plan','AED 40 · developer fees vary']]},
    h:'Emaar\'s plan for Creek Waters 2: 10% on booking, 80% during construction, 10% on handover (December 2027). An off-plan sale is registered with the Dubai Land Department (Oqood) at 4% of the price, and there is no second 4% at handover. The value of 4503 comes from the tower\'s registered 3-bed sales.',s:['baycw2','dldfees','pfcw2']},
  v2m_rent:{t:'3-bed rents · Creek Harbour',g:'pub',v:()=>`${v2M(v2Money().rent)} a year`,
    r:()=>[...V2R3.map(r=>['Creek Crescent · '+r[0],`AED ${fmI(r[1])} · 1,578 ft²`]),...V2R3B.map(r=>['Harbour Views 1 · '+r[0],`AED ${fmI(r[1])} · ${fmI(r[2])} ft²`])],
    h:'Registered 3-bed rents. Creek Crescent is the closest match to 4503: a new Emaar tower in Creek Harbour, homes of 1,578 ft² against 1,552. The figure used is the mean of its four contracts. Harbour Views 1, five years old, is shown for context. 2-bed rents in the area were down 7% on the year in Q3 2026.',s:['pfrent3','pfrent3b','mpq3']},
  v2m_svc:{t:'Service charge',g:'pub',v:()=>`AED ${v2Money().sc.toFixed(1)}/ft² a year`,
    r:()=>[...V2SVC.map(r=>[r[0],`AED ${r[1].toFixed(2)}/ft²`]),['4503 at the mean',`${v2M(v2Money().svc)} a year`]],
    h:'Residential service charges in Emaar\'s Creek Harbour towers, from the RERA index. Creek Waters 2 gets its own charge from RERA after handover; branded towers run higher.',s:['famsc']},
  v2m_yield:{t:'Yield · 4503',g:'calc',v:()=>{const M=v2Money();return `${M.gross.toFixed(1)}% gross · ${M.net.toFixed(1)}% net`},
    r:()=>{const M=v2Money();return [['Rent a year',v2M(M.rent)],['Value from sales',v2M(M.P)],['Gross yield',M.gross.toFixed(2)+'%'],['Service charge a year',v2M(M.svc)],['Net yield',M.net.toFixed(2)+'%'],['At the dearest 3-bed sale',`${(M.rent/(M.hi*H45FT)*100).toFixed(1)}% gross`]]},
    h:'Gross yield: a year\'s rent divided by the price. Net: the rent less the service charge, divided by the price; before empty months, upkeep and fees. The value of 4503 is the median of the tower\'s registered 3-bed sales; the last row prices it at the dearest of them instead.',s:['pfrent3','famsc','pfcw2']},
  v2m_loan:{t:'Mortgage · 4503 bought ready',g:'calc',v:()=>`${v2M(v2Money().mo)} a month`,
    r:()=>{const M=v2Money();return [['Value from sales',v2M(M.P)],['Loan · 80%',v2M(M.L)+' · expat, first home, up to AED 5M'],['Down payment · 20%',v2M(M.P-M.L)],['Rate',`${V2LOAN.rate}% fixed for 3 years · with a salary transfer`],['Term',`${V2LOAN.yrs} years`],['A month',`AED ${fmI(Math.round(M.mo))}`],['Mortgage registration',`AED ${fmI(Math.round(M.reg))} · 0.25% + AED 290`],['Off-plan, before handover','loans stop at 50% of the value']]},
    h:'A repayment mortgage on 4503 bought ready after handover. Central Bank limits: an expat\'s first home up to AED 5 million, 80% of the value; a second or investment home, 60%; off-plan, 50% whoever buys. Rates as of November–December 2026 (FAB, CBD); after the fixed years the rate follows EIBOR, and a US rate rise on 9 December may lift new offers.',s:['cbltv','ktoff','fabrate','cbdrate','dldfees','pfcw2']},
  v2m_own:{t:'To own or to rent · a month',g:'calc',v:()=>{const M=v2Money();return `${v2M(M.own)} · ${v2M(M.rentMo)}`},
    r:()=>{const M=v2Money();return [['Mortgage',`AED ${fmI(Math.round(M.mo))}`],['Service charge',`AED ${fmI(Math.round(M.svc/12))}`],['To own',`AED ${fmI(Math.round(M.own))}`],['To rent a 3-bed',`AED ${fmI(Math.round(M.rentMo))}`],['Cash to buy ready',`${v2M(M.P-M.L+M.oq+M.reg+580+4200)} · 20% down, DLD 4% and fees`]]},
    h:'Owning: the mortgage plus the service charge. It leaves out the cash put in (the 20% down payment and the DLD fees) and what that cash could earn, and upkeep. Renting: the 3-bed rent a month. The value of 4503 comes from the tower\'s registered 3-bed sales.',s:['pfrent3','famsc','cbltv','fabrate','dldfees','pfcw2']},
  v2m_comps:{t:'3-bed sales · Creek Waters 2',g:'pub',v:()=>{const M=v2Money();return `AED ${fmI(Math.round(M.lo))}–${fmI(Math.round(M.hi))}/ft²`},
    r:()=>V2CW3.map(x=>[x[0],`AED ${(x[1]/1e6).toFixed(2)}M · ${fmI(x[2])} ft² · AED ${fmI(Math.round(x[1]/x[2]))}/ft²`]),
    h:'Registered 3-bed sales in Creek Waters 2, all off-plan, from Dubai Land Department records. Their median AED/ft² times the size of 4503 is its value.',s:['pfcw2']}
});
// the verdict for each buyer: the Atlas scores' parts and the money, weighted for what that buyer wants (BUY: the four lenses of "For")
function v2Verdicts(){
  const {sc,me}=v2Old(),M=v2Money(),pt=(k,n)=>sc[k].parts.find(p=>p.n===n),prog=S.t>=HANDOVER?100:cw2Prog(S.t),mo=Math.max(0,(HANDOVER-S.t)*12);
  const LW=b=>b==='enduser'?[.12,.3,.2,.23,.12,.03]:[.35,.12,.12,.13,.23,.05],life=b=>{const w=LW(b);return sc.life.parts.reduce((a,p,i)=>a+p.v*w[i],0)/w.reduce((a,x)=>a+x,0)};
  const X=(n,v,w,d,g)=>({n,v:clamp(v,0,10),w,d,g}),Y=(k,n,w,m)=>{const p=pt(k,n);return X(m||n,p.v,w,p.d,p.g)},prem=Math.round((H45PSF/MKT.m_dch[0]-1)*100);
  const D={
    investor:[Y('pulse','Price trend',.25),Y('pulse','Sales',.15),Y('pulse','New supply',.15),Y('alpha','Value for money',.2),Y('alpha','Blue Line ahead',.25)],
    yield:[X('Net yield',v2lin(M.net,3,7),.4,`${M.net.toFixed(1)}% after the service charge, at its value from sales · 3% = 0, 7% = 10`,'calc'),
      X('Rent trend',v2lin(-7,-10,10),.2,'2-bed rents −7% on the year, Q3 2026 · −10% = 0, +10% = 10','pub'),Y('pulse','New supply',.2),
      X('Tenant demand',life('yield'),.2,'daily life from 4503, weighted for tenants','calc')],
    enduser:[X('Daily life',life('enduser'),.35,'schools, clinic, park, shop, mosque and the metro, weighted for a family','calc'),
      X('Sun',me.sun,.15,'enough sun by the standard, less the summer heat','calc'),X('View',me.view,.15,'faces '+me.seen.slice(0,3).join(', '),'calc'),X('Corner',me.corner,.05,'glass on two sides','calc'),
      X('Move-in',prog/10,.1,S.t>=HANDOVER?'ready':`December 2027 · ${prog}% built`,'pub'),
      X('Own or rent',v2lin(M.own/M.rentMo,1.5,.8),.2,`${v2M(M.own)} a month to own, ${v2M(M.rentMo)} to rent · 1.5× = 0, 0.8× = 10`,'calc')],
    flipper:[Y('pulse','Sales',.3,'Resale volume'),Y('pulse','Price trend',.25),X('Time to sell',v2lin(mo,0,24),.2,mo>0?`${Math.round(mo)} months to handover · 24 = 10`:'handed over','pub'),Y('alpha','Value for money',.25)]};
  // the reasons shown: the part that lifts the verdict most and the one that pulls it down most (weight × distance from the verdict)
  return Object.keys(BUY).map(b=>{const p=D[b],s=p.reduce((a,x)=>a+x.v*x.w,0)/p.reduce((a,x)=>a+x.w,0),k=vBand(s),o=[...p].sort((a,c)=>c.w*(c.v-s)-a.w*(a.v-s));
    return {b,s,k,lab:BUY[b].labs[k],col:VCOL[k],p,up:o[0],dn:o[o.length-1],demo:p.some(x=>x.g==='demo')}});
}
function v2Verdict(){
  const V=v2Verdicts();
  return v2c('Verdict · 4503 <span class="v2calc">calculated</span>',`<p class="v2s">For each buyer: the scores and the money, weighted for what they want</p><div class="v2vd">`+
    V.map(v=>`<div class="ck${v.b===S.buyer?' on':''}" ${v2a('v2vd_'+v.b,`${BUY[v.b].n}: ${v.lab}`)} style="--vc:${v.col}"><span>${BUY[v.b].n}<small>${esc(BUY[v.b].ask)}</small></span><b>${v.lab}</b><strong>${v.s.toFixed(1)}${v.demo?'*':''}</strong>`+
      `<em>▲ ${esc(v.up.n)} ${v.up.v.toFixed(1)} · ▼ ${esc(v.dn.n)} ${v.dn.v.toFixed(1)}</em></div>`).join('')+
    `</div><p class="v2n">* part demo: some inputs are still demo. A model's reading of the numbers, not financial advice.</p>`);
}
for(const b of Object.keys(BUY))MET['v2vd_'+b]={t:()=>`${BUY[b].n} · 4503`,g:'ctx',v:()=>{const v=v2Verdicts().find(x=>x.b===b);return `<span style="color:${v.col}">${v.lab}</span> · ${v.s.toFixed(1)} / 10`},
  r:()=>v2Verdicts().find(x=>x.b===b).p.map(x=>[`${x.n} · ${Math.round(x.w*100)}%`,`${x.v.toFixed(1)} · ${x.d}${x.g==='demo'?' (demo)':''}`]),
  h:`What a buyer who wants ${BUY[b].ask.toLowerCase()} would weigh, from the parts of the Atlas scores and the money for 4503. Bands: 7.5 and above, ${BUY[b].labs[0]}; 6 to 7.5, ${BUY[b].labs[1]}; 4.5 to 6, ${BUY[b].labs[2]}; below 4.5, ${BUY[b].labs[3]}. Move the time rail to see it change. A model's reading of the numbers, not financial advice.`,
  s:['atlas','osm','mpq3','pfrent3','famsc','fabrate','demo']};
// ---------- timing: Buy, Hold or Wait, from the area's price cycle (demo series: published to Q3 2026, then the forecast) ----------
const V2HZ={s:'under 2 years',m:'2 to 5 years',l:'5 years or more'};
function v2Time(){
  const t=S.t,now=chAt(t).v;if(now==null)return null;
  let pk=0;for(let k=0;k<=24;k++){const v=chAt(t-k/12).v;if(v!=null&&v>pk)pk=v}
  const off=(1-now/pk)*100,dir=(chAt(t+1).v/now-1)*100,sr=supRatio(t),liq=liqAt(t),mb=(BLUE-t)*12;
  let turn=null;for(let k=0;k<=48;k++){const x=t+k/12,a=chAt(x).v,b=chAt(x+1).v;if(a&&b&&(b/a-1)*100>=1){turn=x;break}}
  const ch=chAt(t).ch||0,ac=ch-(chAt(t-.5).ch||0);
  const phase=ch>=3?(ac>=0?'growth':'late growth'):ch<=-3?(ac<0?'cooling':'bottoming'):(ac>=0?'early recovery':'topping out');
  const hz=V2.af&&V2.af.hz,W=hz==='s'?[.15,.35,.15,.25,.1]:hz==='l'?[.3,.15,.2,.1,.25]:[.25,.25,.2,.15,.15];
  const parts=[
    {n:'Prices now',v:v2lin(off,0,15),w:W[0],d:`${off.toFixed(1)}% under the two-year high · 15% under = 10`,g:'demo'},
    {n:'Direction',v:v2lin(dir,-8,8),w:W[1],d:`${dir>=0?'+':'−'}${Math.abs(dir).toFixed(1)}% in the next 12 months, forecast · −8% = 0, +8% = 10`,g:'demo'},
    {n:'New supply ahead',v:v2lin(sr,2.5,.5),w:W[2],d:`handovers ${sr.toFixed(1)}× what the area takes in a year · 2.5× = 0`,g:'demo'},
    {n:'Sales pace',v:liq,w:W[3],d:`resale index ${liq.toFixed(1)} of 10`,g:'demo'},
    {n:'Blue Line ahead',v:t<BLUE?clamp(10-Math.abs(mb-24)/3,0,10):0,w:W[4],d:t<BLUE?`opens in ${Math.round(mb)} months (9 Sep 2029) · best 12 to 36 months ahead`:'open: in the price now',g:'pub'}];
  const sc=parts.reduce((a,p)=>a+p.v*p.w,0)/parts.reduce((a,p)=>a+p.w,0),k=sc>=6.5?0:sc>=4.5?1:2;
  const win=turn&&turn>t+.05?`window ${fmY(Math.max(t,turn-.25))} to ${fmY(turn+.5)}`:'';
  return {s:sc,k,lab:['Buy','Hold','Wait'][k],col:['#f1f5f9','#94a3b8','#ff8a7f'][k],phase,parts,turn,hz,
    rec:k===0?'Enter now':`${k===1?'Watch':'Wait'} for the turn${win?' · '+win:''}`};
}
function v2Timing(){
  // Engine v2: the engine's learned Timing for Creek Waters 2 replaces the Lens's DEMO timing (DEMO comes off where the engine has the key)
  if(ENG2.st!==0){const p=eng2On()&&ENG2.by[ENG2HOME]?ENG2.by[ENG2HOME].p:null;
    if(!p)return v2c('Timing · when to buy',`<p class="v2nd">${ENG2.st===1?'Loading the engine\'s data.':'The engine\'s data could not load.'}</p>`);
    const col={Buy:'#9ff0ff',Hold:'#94a3b8',Wait:'#ff8a7f'}[p.timing]||'#c7d6e2';
    return v2c('Timing · when to buy <span class="v2calc e2">engine</span>',`<div class="v2tm ck" ${Mm(eng2Why(ENG2HOME,'timing'))} role="button" tabindex="0" aria-label="Timing: why" style="--vc:${col}"><b>${esc(p.timing||'pending')}</b><span>${esc(p.timing_basis||'')}${p.forward_conf_pct!=null&&p.forward_conf_pct<40?` · ${p.forward_conf_pct<20?'pending':'low confidence'} (${Math.round(p.forward_conf_pct)}%)`:''}</span>`+
      `<em>Creek Waters 2 · the old rule says ${esc(p.timing_rule||'—')}<br>Forward ${p.forward_score!=null?(+p.forward_score).toFixed(1):'pending'} · ${eng2Pt(p.forward_vs_area_pct)} vs its area</em></div>`+
      `<p class="v2n">Learned from past dates: in its test, Buy beat Wait by 10.3 pts over the next 12 months against the area (the old rule: 2.3 pts). Data to ${eng2Date()}.</p>`)}
  const T=v2Time();if(!T)return '';
  return v2c('Timing · when to buy <span class="v2demo">DEMO</span>',`<div class="v2tm ck" ${v2a('v2tim','Timing: how it is worked out')} style="--vc:${T.col}"><b>${T.lab}</b><span>${T.s.toFixed(1)}<small> / 10</small></span>`+
    `<em>Creek Harbour's prices: ${T.phase}<br>${T.rec}</em></div><div class="v2mic">`+
    T.parts.map(p=>`<div class="v2mr ck" ${v2a('v2tim')}><span>${p.n}<em>${Math.round(p.w*100)}%</em></span><i><b style="width:${(p.v*10).toFixed(0)}%"></b></i><strong>${p.v.toFixed(1)}</strong>${v2tg(p.g)}<small>${esc(p.d)}</small></div>`).join('')+
    `</div><p class="v2n">${T.hz?`Weighted for keeping it ${V2HZ[T.hz]}. `:''}Move the time rail to watch the timing change.</p>`);
}
MET.v2tim={t:'Timing · when to buy',g:'demo',v:()=>{const T=v2Time();return T?`<span style="color:${T.col}">${T.lab}</span> · ${T.s.toFixed(1)} / 10`:'—'},
  r:()=>{const T=v2Time();return T?[['Price cycle',T.phase],...T.parts.map(p=>[`${p.n} · ${Math.round(p.w*100)}%`,`${p.v.toFixed(1)} · ${p.d}`]),['The turn',T.turn?fmY(T.turn)+': the next 12 months turn up by 1% or more':'not within four years']]:[]},
  h:'When to buy, 0 to 10. Prices now: how far under the two-year high. Direction: the forecast for the next 12 months. New supply ahead: homes handed over this year and next against what the area takes in a year. Sales pace: the resale index. Blue Line ahead: prices tend to move in the years before a line opens. 6.5 and above: Buy; 4.5 to 6.5: Hold; under 4.5: Wait. The window runs from three months before the turn to six months after it. The weights follow how long the buyer will keep the home. The price series is published to Q3 2026 and demo after it.',
  s:['mpq3','ktblue','demo']};
// ---------- buyer match: five quick questions (Holmes' cold read) build the buyer's profile (Afile); 4503 is matched to it ----------
const V2Q=[
  ['use','What is it for?',[['enduser','Live in it'],['yield','Rent it out'],['investor','Grow my money'],['flipper','Sell before handover']]],
  ['who','Who will live there?',[['single','Single'],['couple','Couple'],['kids','Young children'],['teens','Teenagers'],['retired','Retired']]],
  ['go','Getting around',[['car','Car'],['metro','Metro'],['foot','On foot'],['mix','A mix']]],
  ['hz','How long will you keep it?',[['s','Under 2 years'],['m','2–5 years'],['l','5 years +']]],
  ['care','What matters most?',[['school','Schools'],['health','Health'],['park','Parks'],['shop','Shops'],['mosque','Mosque'],['view','The view']]]];
const V2AFK='atlasLens.afile';
V2.af=(()=>{try{return JSON.parse(localStorage.getItem(V2AFK))||{}}catch(e){return {}}})();
function v2AfSave(){try{localStorage.setItem(V2AFK,JSON.stringify(V2.af))}catch(e){}}
const v2QLab=(k,v)=>{const q=V2Q.find(x=>x[0]===k),o=q&&q[2].find(x=>x[0]===v);return o?o[1]:''};
function v2AuLabel(){
  const A=V2.af||{},el=$('#v2aul');if(!el)return;
  const U={enduser:'Live in',yield:'Rent out',investor:'Growth',flipper:'Flip'};
  // "For" over the answer on a phone (the bar is narrow), "For · …" on one line elsewhere
  el.innerHTML=`<span class="k">For<i> · </i></span><span class="v">${esc(A.use?U[A.use]:S.preset==='custom'?'Custom':(PRESETS[S.preset]||PRESETS.all).n)}</span>`;
  el.title=A.use?V2Q.map(([k])=>v2QLab(k,A[k])).filter(Boolean).join(' · '):'';
}
// one question at a time (UX review, 5 Dec): the step and five dots (answered ones filled, any can be tapped), Back and Skip, Done at the end
function v2QForm(){
  const A=V2.af||{},i=clamp(V2.qs||0,0,V2Q.length-1),[k,q,o]=V2Q[i],last=i===V2Q.length-1;
  return `<p class="v2qh">Buyer match · ${i+1} of ${V2Q.length}</p><div class="v2qd" role="group" aria-label="The five questions">`+
    V2Q.map(([kk,qq],j)=>`<button type="button" data-v2q="step:${j}" class="${A[kk]?'ok':''}${j===i?' on':''}" aria-label="${esc(qq)}${A[kk]?': '+esc(v2QLab(kk,A[kk])):''}" aria-current="${j===i}"></button>`).join('')+`</div>`+
    `<div class="v2q" role="group" aria-label="${q}"><span>${q}</span><div>`+o.map(([v,l])=>`<button type="button" data-v2q="${k}:${v}" aria-pressed="${A[k]===v}">${l}</button>`).join('')+`</div></div>`+
    `<div class="v2qf"><button type="button" data-v2q="${i?'back':'clear'}">${i?'‹ Back':'Clear · all buyers'}</button>`+
    `<button type="button" data-v2q="${last?'done':'skip'}"${last?' class="pri"':''}>${last?'Done':'Skip ›'}</button></div>`;
}
// the lens that fits the buyer: rent it out → Value (yield); grow the money or sell before handover → Growth; the view → Light & air;
// living in it, or a place first → Living
function v2LensFor(A){return A.use==='yield'?'value':A.use==='investor'||A.use==='flipper'?'growth':A.care==='view'?'light':A.use==='enduser'||A.care?'living':null}
function v2QDone(){
  v2Menu('');const k=v2LensFor(V2.af||{});
  if(k&&k!==V2.lens){v2Lens(k);v2Render(shownL<0?cur:shownL,false);const t=document.querySelector(`[data-v2lens="${k}"]`);
    if(t){t.classList.remove('v2pick');void t.offsetWidth;t.classList.add('v2pick');setTimeout(()=>t.classList.remove('v2pick'),1800)}}
  if(isPhone())try{window.scrollTo({top:0,behavior:'smooth'})}catch(e){}
  const a=V2.qa&&V2.qa.getClientRects().length?V2.qa:$('#v2au');if(a)a.focus({preventScroll:true});
}
function v2Answer(q){
  const fo=()=>{const b=$('#v2aum .v2q button[aria-pressed="true"]')||$('#v2aum .v2q button');if(b)b.focus({preventScroll:true})};
  if(q==='done'){v2QDone();return}
  if(q==='clear'){V2.af={};V2.qs=0;v2AfSave();applyPreset('all');v2LensApply();v2Menu('au');v2AuLabel();fo();return}
  if(q==='back'||q==='skip'||q.startsWith('step:')){V2.qs=q==='back'?V2.qs-1:q==='skip'?V2.qs+1:+q.slice(5);v2Menu('au');fo();return}
  const [k,v]=q.split(':'),A=Object.assign({},V2.af);A[k]=A[k]===v?undefined:v;V2.af=A;v2AfSave();
  if(k==='use'){applyPreset(A.use||'all');v2LensApply()}else v2Render(shownL<0?cur:shownL,false);
  v2AuLabel();
  // an answer moves on to the next question; the last one finishes (the lens that fits the buyer opens)
  if(A[k]&&V2.qs>=V2Q.length-1){v2Menu('au');setTimeout(v2QDone,260);return}
  if(A[k])V2.qs++;v2Menu('au');fo();
}
// Life's weights for this buyer: metro, school, clinic, park, shop, mosque (the X-ray's lenses, then the answers)
function v2LifeW(){
  const A=V2.af||{},b=A.use||S.buyer,w=b==='enduser'?[.12,.3,.2,.23,.12,.03]:b?[.35,.12,.12,.13,.23,.05]:[.25,.2,.17,.18,.15,.05];
  if(!A.use)return w;
  const m=(i,f)=>{w[i]*=f};
  ({single:()=>{m(4,1.5);m(0,1.3);m(1,.2)},couple:()=>{m(4,1.3);m(3,1.2);m(1,.5)},kids:()=>{m(1,2);m(3,1.5)},teens:()=>{m(1,1.8);m(0,1.3)},retired:()=>{m(2,2);m(5,1.5);m(1,.2)}}[A.who]||(()=>{}))();
  ({metro:()=>m(0,2.5),foot:()=>{m(0,1.5);m(3,1.3);m(4,1.3);m(5,1.3)},car:()=>m(0,.4)}[A.go]||(()=>{}))();
  const ci={school:1,health:2,park:3,shop:4,mosque:5}[A.care];if(ci!=null)m(ci,2);
  const t=w.reduce((a,x)=>a+x,0);return w.map(x=>x/t);
}
// the match report: five dimensions 0-10, the match %, the strongest match, the biggest gap and what the agent does next
function v2Match(){
  const A=V2.af||{};if(!A.use)return null;
  const {sc,me}=v2Old(),V=v2Verdicts().find(x=>x.b===A.use),T=v2Time(),L=sc.life.parts,lv=i=>L[i].v,ld=i=>L[i].d;
  const D=[{n:'What it is for',v:V.s,d:`${BUY[A.use].n}: ${V.lab}`}];
  const who={single:[[4,0],'shops and the metro'],couple:[[4,3],'shops and a park'],kids:[[1,3],'schools and a park'],teens:[[1,0],'schools and the metro'],retired:[[2,5],'a clinic and a mosque']}[A.who];
  if(who)D.push({n:'Who lives there',v:who[0].reduce((a,i)=>a+lv(i),0)/who[0].length,d:`${v2QLab('who',A.who)}: ${who[1]} · ${who[0].map(i=>ld(i).split(' · ').pop()).join(', ')}`});
  if(A.go){const g={car:[[1,2],'school and clinic by car'],metro:[[0],'the metro on foot'],foot:[[3,4,5],'park, shop and mosque on foot'],mix:[[0,1,2],'the metro, and school and clinic by car']}[A.go];
    D.push({n:'Getting around',v:g[0].reduce((a,i)=>a+lv(i),0)/g[0].length,d:`${v2QLab('go',A.go)}: ${g[1]}${A.go==='metro'&&S.t<BLUE?' · no station on foot until the Blue Line, 9 Sep 2029':''}`})}
  if(A.hz&&T)D.push({n:'How long',v:T.s,d:`${V2HZ[A.hz]}: timing ${T.lab}, prices ${T.phase}`});
  if(A.care){const ci={school:1,health:2,park:3,shop:4,mosque:5}[A.care];D.push({n:'What matters most',v:ci!=null?lv(ci):me.view,d:`${v2QLab('care',A.care)}: ${ci!=null?ld(ci):'faces '+me.seen.slice(0,3).join(', ')}`})}
  const mt=D.reduce((a,x)=>a+x.v,0)/D.length*10,o=[...D].sort((a,b)=>b.v-a.v);
  return {mt,life:sc.life.v,D,best:o[0],gap:o[o.length-1],rec:mt>=75?'Present 4503':mt>=55?'Present 4503, and explain the gap':'Show alternatives'};
}
function v2MatchCard(){
  const M=v2Match();
  if(!M)return v2c('Buyer match',`<p class="v2s">Five quick questions match 4503 to the buyer in front of you, and set every score for them.</p><button type="button" class="v2go2" data-v2act="match">Answer five questions ▸</button>`);
  return v2c('Buyer match · 4503 <span class="v2calc">calculated</span>',`<div class="v2bm ck" ${v2a('v2match','The buyer match: how it is worked out')}><b>${Math.round(M.mt)}%</b><span>match<small>Life for this buyer ${M.life.toFixed(1)} / 10</small></span><em>${M.rec}</em></div>`+
    `<div class="v2mic">`+M.D.map(x=>`<div class="v2mr ck" ${v2a('v2match')}><span>${x.n}</span><i><b style="width:${(x.v*10).toFixed(0)}%"></b></i><strong>${x.v.toFixed(1)}</strong><u></u><small>${esc(x.d)}</small></div>`).join('')+`</div>`+
    `<p class="v2n"><b>Strongest</b> · ${esc(M.best.n.toLowerCase())} · <b>Biggest gap</b> · ${esc(M.gap.n.toLowerCase())}. <button type="button" class="v2lnk" data-v2act="match">Change the answers</button></p>`);
}
MET.v2match={t:'Buyer match · 4503',g:'ctx',v:()=>{const M=v2Match();return M?`${Math.round(M.mt)}% · ${M.rec}`:'Answer the five questions'},
  r:()=>{const M=v2Match();return M?[...M.D.map(x=>[x.n,`${x.v.toFixed(1)} · ${x.d}`]),['Life for this buyer',M.life.toFixed(1)+' / 10'],['Strongest match',M.best.n],['Biggest gap',M.gap.n]]:[]},
  h:'Five questions build the buyer\'s profile. What it is for sets the buyer type and its verdict; who lives there and getting around pick the places that matter; how long sets the timing; what matters most adds its own score. The answers also re-weight the Life score. Match: the mean of the five, as a percentage. 75% and above: present 4503; 55% to 75%: present it and explain the gap; below 55%: show alternatives. A model\'s reading, not advice.',
  s:['atlas','osm','demo']};
function v2Home(){
  const p=S.t>=HANDOVER?100:cw2Prog(S.t),r=35,cf=2*Math.PI*r,ab=BN.above&&BN.above.length?` · ${BN.above.length} towers above`:'';
  const row=(m,a,b)=>`<div class="ck" ${v2a(m)}>${a}${b?`<small>${b}</small>`:''}</div>`;
  return v2c('Home 4503 · Creek Waters 2',`<div class="v2home"><div class="v2ring ck" ${v2a('cw2Prog','Construction progress')}><svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="${r}" fill="none" stroke="rgba(96,165,250,.18)" stroke-width="6"/>`+
    `<circle id="v2hr" cx="42" cy="42" r="${r}" fill="none" stroke="#60a5fa" stroke-width="6" stroke-dasharray="${(p/100*cf).toFixed(1)} ${cf.toFixed(1)}" transform="rotate(-90 42 42)"/><circle cx="42" cy="42" r="27" fill="none" stroke="rgba(96,165,250,.25)" stroke-width="1" stroke-dasharray="2 3"/></svg>`+
    `<div><b data-tv="cw2Prog">${TV.cw2Prog(S.t)}</b><span>BUILT</span></div></div><div class="v2rows">${row('h45Home','3 bed · 1,552 ft² · west corner')}${row('h45Pos',`Level 45 · ${H45Y} m${ab}`)}${row('cw2Time','Handover Dec 2027',`<span data-tv="hand">${TV.hand(S.t)}</span>`)}${row('cw2Prog','DLD 82% · 31 Jul 2026','Emaar 95% · Sep 2026')}</div></div>`+
    `<div class="v2ask ck" ${v2a('cw2Ask')}><span>2 BR asking in the tower</span><b>AED 2,432–2,802<small>/ft²</small></b></div>`,'gold',`${TV.cw2Prog(S.t)} built · handover ${TV.hand(S.t)}`);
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
  // Living is green: one green, five shapes
  const I=[[2,'Park','Parks','#22c58b','34,197,139','<circle cx="8" cy="6.5" r="4.5" fill="#22c58b"/><rect x="7.2" y="10" width="1.6" height="4.5" fill="#22c58b"/>'],
    [3,'Shop','Shops','#22c58b','34,197,139','<rect x="3" y="6" width="10" height="8" fill="#22c58b"/><path d="M5.5 6a2.5 2.5 0 0 1 5 0" fill="none" stroke="#22c58b" stroke-width="1.4"/>'],
    [4,'Mosque','Mosques','#22c58b','34,197,139','<path d="M10.5 2.6A5.6 5.6 0 1 0 13.4 11 4.6 4.6 0 0 1 10.5 2.6z" fill="#22c58b"/>'],
    [1,'Clinic','Clinics','#22c58b','34,197,139','<path d="M6.6 2.5h2.8v4.1h4.1v2.8H9.4v4.1H6.6V9.4H2.5V6.6h4.1z" fill="#22c58b"/>'],
    [0,'School','Schools','#22c58b','34,197,139','<path d="M8 4.2C6.5 3.3 4.4 3.1 2.5 3.6v8.6c1.9-.5 4-.3 5.5.6 1.5-.9 3.6-1.1 5.5-.6V3.6c-1.9-.5-4-.3-5.5.6zM8 4.2v8.6" fill="none" stroke="#22c58b" stroke-width="1.3"/>']];
  const h=v2c('Around you · 1.5 km',`<div class="v2ic">${I.map(([c,one,many,col,rgb,svg])=>`<div><i style="border-color:${col};box-shadow:0 0 10px rgba(${rgb},.32)"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">${svg}</svg></i><b>${v.n[c]}</b><span>${v.n[c]===1?one:many}</span></div>`).join('')}</div>`+
    `<p class="v2n">Nearest: ${esc(v.shop[0])} ${fmD(v.shop[1])}, ${esc(v.health[0])} ${fmD(v.health[1])}. Schools: ${v.sch3} within 3 km.</p>`,null,`${v.n[2]} parks · ${v.n[3]} shops · ${v.n[1]} clinic${v.n[1]===1?'':'s'}`);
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
  return v2c('Metro',`<div class="v2mt ck" ${v2a('blue','The Blue Line: when it opens and where')}>${rows}</div><p class="v2n">Walks along the mapped streets (OpenStreetMap). Blue Line stations open 9 Sep 2029 (RTA).</p>`,null,(r=>r?`${r[0].replace(/^Dubai /,'')} · ${r[3]?Math.max(1,Math.round(r[3]/80))+' min walk':fmD(r[4])}`:'')(v2MetroRows()[0]));
}
// what was tapped on the map, at the top of the right-hand column
function v2Sel(){
  let h='';
  if(bnOn())h=BN.sel?bnSelHTML():XM.sel?xmSelHTML():'';else if(XR.want&&XM.sel)h=xmSelHTML();
  return h?`<div class="v2c v2sel">${h}</div>`:'';
}
// ---------- Projects (Raed, 5 Dec): the right column switches from 4503's cards to a list that follows the map's level:
// Dubai → its areas, Creek Harbour → the island's projects, Creek Waters → its two towers, the tower → its homes by bedrooms,
// level 45 → its eight homes. Each card: a picture cut from the lens's own view (the film at this stop; a plan where the film
// cannot show it), the name, and the Atlas score (Market Atlas, the lens's own, best first); at the homes, the price.
// DEMO where the lens has no data yet. A tap goes one level down where the lens has that level, else marks the place on the map.
const V2RPK='atlasLens.rp';
function v2RP(){if(V2.rp==null){let r=null;try{r=localStorage.getItem(V2RPK)}catch(e){}V2.rp=r==='proj'?'proj':'home'}return V2.rp}
function v2RSw(){const p=v2RP()==='proj';
  return `<div class="v2rsw" role="group" aria-label="What the right column shows"><button type="button" data-v2rp="home" aria-pressed="${!p}">4503</button><button type="button" data-v2rp="proj" aria-pressed="${p}">Projects</button></div>`}
// DEMO: a steady made-up score from the name, until the engine scores the area
const v2Dm=n=>{let h=7;for(const c of n)h=(h*31+c.charCodeAt(0))>>>0;return 4.2+(h%320)/100};
const V2PJL={city:'Areas · Dubai',district:'Projects · Creek Island',project:'Buildings · Creek Waters',tower:'Homes · Creek Waters 2'};
function v2PjItems(j){
  const g=v2G(j),A=[],P=engPeers(),tw=n=>{const p=P.find(q=>q.n===n),x=ciGet(n);return p&&x?{k:'v',P:p.p,h:x[3]*3.7}:null};
  if(g==='city'&&!V2.pja){
    const geo=FLREADY?flPx():null;
    for(const n of ['Creek Harbour',...Object.keys(FLPX)]){
      const e=n==='Creek Harbour'?[MKT.m_dch[0],MKT.m_dch[1],'']:FLPX[n];if(e[2]==='n')continue;
      const c=typeof e[1]==='string'?MKT[e[1]][1]:e[1],gx=geo&&geo.find(x=>x.n===n),isl1=n==='Creek Harbour';
      // Engine v2: the Lens does not average its projects into an area score; the engine's area summary is still to come
      A.push({k:'a:'+n,n:n==='Downtown Dubai'?'Downtown':n,sub:`AED ${fmI(e[0])}/ft²${e[2]==='d'?' <em class="v2dm">DEMO</em>':''}${c!=null?` · ${c>0?'+':'−'}${Math.abs(c)}%${e[2]==='c'?' <em class="v2dm">DEMO</em>':''}`:''}`,
        v:isl1?null:v2Dm(n),demo:!isl1,num:isl1?`<b class="v2pv">—</b><small>area score pending</small>`:null,
        note:isl1?(eng2On()?`Creek Island: ${ENG2.proj.length} projects scored by the engine`:ENG2.st===1?'loading the engine\'s data':''):'',more:isl1?'':'No projects in the lens here yet',
        home:isl1,go:isl1?1:null,shot:gx?{k:'area',P:gx.P}:null,real:e[2]!=='d',d:gx?gx.d:9e9});
    }
    // Creek Harbour, the areas with market prices, then the nearest: twelve
    const bbo=(A.find(x=>x.k==='a:Business Bay')||{}).shot;
    const keep=[...A.filter(x=>x.real),...A.filter(x=>!x.real).sort((a,b)=>a.d-b.d)].slice(0,12).filter(x=>x.k!=='a:Business Bay');A.length=0;A.push(...keep);
    // Business Bay and JVC: scored by the engine (step 3); their map files load with this list. No area score: the Lens does not average.
    const bbp=FLPX['Business Bay'],bbc=MKT[bbp[1]][1];
    for(const a of ['bb','jvc']){const X=ENG2X[a];eng2LoadX(a);
      A.splice(a==='bb'?1:2,0,{k:'a:'+X.nm,n:X.sn||X.nm,sub:a==='bb'?`AED ${fmI(bbp[0])}/ft²${bbc!=null?` · ${bbc>0?'+':'−'}${Math.abs(bbc)}%`:''}`:'Al Barsha South Fourth (DLD)',
        num:`<b class="v2pv">—</b><small>area score pending</small>`,note:X.st===2?`${X.proj.length} projects scored by the engine · no film map yet`:X.st===1?'loading the engine\'s data':X.st<0?'the engine\'s data could not load':'',
        pja:a,real:true,shot:a==='bb'&&bbo?bbo:X.st===2?{k:'pts',a}:null})}
    A.splice(3,0,{k:'a:dxf',n:'Dubai · Forward list',sub:'every project the engine scores for the next 12 months',num:`<b class="v2pv">${ENG2F.st===2?fmI(ENG2F.rows.length):'—'}</b><small>projects</small>`,
      note:'a list to search: no map positions yet',pja:'dxf',real:true,shot:{k:'rng',lo:-8,ex:2,hi:9}});
  }else if(g==='city'){
    // inside Business Bay, JVC or the Dubai-wide list (V2.pja): rows are the engine's projects; tap one for its card
    const a=V2.pja,F=V2.pjf||new Set(),q=(V2.pq||'').trim().toLowerCase();
    if(a==='dxf'){if(ENG2F.st!==2)return A;
      for(const k of ENG2F.keys){const p=k.p;if(F.has('buy')&&p.timing!=='Buy')continue;if(q&&!(`${p.name} ${p.area}`.toLowerCase().includes(q)))continue;
        A.push({k:'f:'+k.key,n:k.n,sub:`<span class="e2a">${esc(p.area||'—')}</span>${eng2Tm(p)}`,note:eng2Vd(p)||`${eng2Pt(p.forward_vs_area_pct)} vs its area · ${eng2Cf(p.forward_conf_pct||0)}`,
          num:`<b class="v2pv${(p.forward_conf_pct||0)<40?' lc':''}">${p.forward_score!=null?(+p.forward_score).toFixed(1):'—'}</b><small>forward</small>`,sv:{fwd:p.forward_score,cf:p.forward_conf_pct},fw:k,
          shot:{k:'rng',lo:p.forward_low_pct,ex:p.forward_vs_area_pct,hi:p.forward_high_pct}})}
      return A}
    const X=ENG2X[a];if(!X||X.st!==2)return A;
    for(const pr of X.proj)for(const k of pr.K){const p=k.p;
      if(F.has('buy')&&p.timing!=='Buy')continue;if(F.has('bbb')&&!(p.rating&&eng2Rk(p.rating)<=eng2Rk('BBB')))continue;if(q&&!k.n.toLowerCase().includes(q))continue;
      A.push({k:'e:'+k.key,n:k.n,sub:`${eng2Badge(p)}${eng2Tm(p)}${p.risk&&p.risk!=='Low'?`<span class="e2k">risk ${p.risk}</span>`:''}${csChip(p.cs_successful_pct,p.cs_deals)}`,
        note:eng2Vd(p)||`${eng2Pt(p.forward_vs_area_pct)} vs its area · ${eng2Cf(p.forward_conf_pct||0)}${pr.K.length>1?' · '+esc(pr.n):''}`,
        num:`<b class="v2pv${(p.forward_conf_pct||0)<40?' lc':''}">${p.forward_score!=null?(+p.forward_score).toFixed(1):'—'}</b><small>forward</small>`,
        sv:{fwd:p.forward_score,rat:p.rating?-eng2Rk(p.rating):null,cs:p.cs_successful_pct,csd:p.cs_deals},eng:k,shot:{k:'pts',a,key:k.key}})}
  }else if(g==='district'&&!V2.pjp){
    // Creek Island's projects from the engine: Forward Score, Timing, the Rating of its buildings (best–worst, as written), risk
    if(!eng2On())return A;
    const F=V2.pjf||new Set();
    for(const pr of ENG2.proj){const p=pr.p,home=pr.n==='Creek Waters 2';
      if(F.has('buy')&&p.timing!=='Buy')continue;if(F.has('bbb')&&!(pr.best&&eng2Rk(pr.best)<=eng2Rk('BBB')))continue;
      const rg=pr.best?(pr.best===pr.worst?pr.best:`${pr.best}–${pr.worst}`):'';
      A.push({k:'p:'+pr.n,n:CISN[pr.n]||pr.n,sub:`${rg?`<span class="e2r">${rg}</span>`:''}${eng2Tm(p)}${p.risk&&p.risk!=='Low'?`<span class="e2k">risk ${p.risk}</span>`:''}${csChip(pr.cs,pr.csd)}`,
        note:eng2Vd(p)||`${eng2Pt(p.forward_vs_area_pct)} vs its area · ${eng2Cf(p.forward_conf_pct||0)}`,
        num:`<b class="v2pv${(p.forward_conf_pct||0)<40?' lc':''}">${p.forward_score!=null?(+p.forward_score).toFixed(1):'—'}</b><small>forward</small>`,
        sv:{fwd:p.forward_score,rat:pr.best?-eng2Rk(pr.best):null,cs:pr.cs,csd:pr.csd},
        home,go:home?2:null,pjp:home?null:pr.n,shot:{k:'v',P:pr.tall.P,h:pr.tall.h}})}
  }else if(g==='district'||g==='project'){
    // a project's buildings, each with its own Rating and Market Atlas (Forward, Timing and Risk are the project's)
    const pr=eng2On()&&ENG2.proj.find(x=>x.n===(V2.pjp||'Creek Waters 2'));if(!pr)return A;
    for(const k of pr.K){const p=k.p;
      A.push({k:'b:'+k.key,n:k.n,sub:`${eng2Badge(p)}${eng2Tm(p)}${csChip(p.cs_successful_pct,p.cs_deals)}`,note:p.basis==='project'?'project scores: no flat sales under its own name':p.cs_deals!=null?`${fmI(p.cs_deals)} deals registered`:'',
        num:`<b class="v2pv">${p.market_atlas!=null?(+p.market_atlas).toFixed(1):'—'}</b><small>market atlas</small>`,sv:{fwd:p.market_atlas,rat:p.rating?-eng2Rk(p.rating):null,cs:p.cs_successful_pct,csd:p.cs_deals},
        home:k.key===ENG2HOME,eng:k,shot:{k:'v',P:k.P,h:k.h}})}
  }else if(g==='tower'){
    const x=ciGet('Creek Waters 2');
    for(const [b,n,med,psf,lo,hi,sm] of x[6]){const u=TWU.filter(z=>+z.type[0]===b).map(z=>z.no);
      A.push({k:'t:'+b,n:`${b} bedroom${b>1?'s':''}`,sub:`AED ${fmI(psf)}/ft² · ${n} sale${n>1?'s':''}${sm?' · small sample':''}`,note:`${fmI(lo)}${hi>lo?'–'+fmI(hi):''} ft²`,
        price:med,src:'median',home:b===3,go:4,shot:{k:'plan',u,t:u.length?'':'Upper floors'}})}
  }else{
    for(const u of TWU){const b=+u.type[0],me=u.no==='03',r=ciBeds('Creek Waters 2',b),psf=b===3?H45PSF:r?r[3]:null;
      A.push({k:'u:'+u.no,n:`45${u.no}`,sub:`${u.type} · ${fmI(u.ft)} ft² · ${u.face.split(' · ')[0]}`,price:me?H45V:psf?psf*u.ft:null,src:me?'from sales':'the Lens\'s estimate',
        note:psf?`AED ${fmI(psf)}/ft²`:'',home:me,go:me?5:null,shot:{k:'plan',u:[u.no]}})}
  }
  return A;
}
// a building's card when its row is open: the brief's header (Rating, Market Atlas, Timing, risk when it matters), then panels that
// fold to one line; each lens opens the panel that answers its question first (Growth: Forward and look-alikes; Value: value and
// deals; Home: Rating). Every number opens its Why. Prices: the engine's AED per m², shown per ft² (÷ 10.764), m² in the detail.
const e2ft=v=>v==null?'—':fmI(v/10.764),e2pc=(v,d=1)=>v==null?'—':`${v>0?'+':v<0?'−':''}${Math.abs(v).toFixed(d)}%`;
function eng2Range(lo,ex,hi){
  if(lo==null||hi==null)return '';const m=Math.max(5,Math.abs(lo),Math.abs(hi))*1.1,W=260,x=v=>((v+m)/(2*m)*W).toFixed(1);
  return `<svg class="e2rg" viewBox="0 0 ${W} 34" role="img" aria-label="Likely range ${eng2Pt(lo)} to ${eng2Pt(hi)} against its area, expected ${eng2Pt(ex)}">`+
    `<line class="ax" x1="0" y1="14" x2="${W}" y2="14"/><rect class="bd" x="${x(lo)}" y="8" width="${(x(hi)-x(lo)).toFixed(1)}" height="12"/>`+
    `<line class="z" x1="${x(0)}" y1="3" x2="${x(0)}" y2="25"/>${ex!=null?`<rect class="ex" x="${(x(ex)-1.5).toFixed(1)}" y="5" width="3" height="18"/>`:''}`+
    // labels: kept inside the picture; 'area' only where it does not sit on an end's number
    `${[lo,hi].map(v=>{const X=+x(v),a=X<34?'start':X>W-34?'end':'middle';return `<text x="${X}" y="33" text-anchor="${a}">${eng2Pt(v)}</text>`}).join('')}`+
    `${Math.min(Math.abs(x(lo)-x(0)),Math.abs(x(hi)-x(0)))>40?`<text class="zt" x="${x(0)}" y="33" text-anchor="middle">area</text>`:''}</svg>`;
}
function eng2Deals(p){
  const G=['A','B','C','D','E'],n=G.map(g=>p['cs_rating_'+g]||0),t=n.reduce((a,b)=>a+b,0);if(!t)return '';let x=0;
  return `<div class="e2dl" role="img" aria-label="Deal ratings: ${G.map((g,i)=>g+' '+n[i]).join(', ')}">`+G.map((g,i)=>{const w=n[i]/t*100;x+=w;return w?`<i class="g${g}" style="width:${w.toFixed(2)}%" title="${g}: ${n[i]} deals"></i>`:''}).join('')+`</div>`+
    `<div class="e2dk">${G.map((g,i)=>`<span><i class="g${g}"></i>${g} ${n[i]}</span>`).join('')}</div>`;
}
const e2pn=(id,t,line,body,open)=>`<details class="e2pn"${open?' open':''}><summary><span>${t}</span><em>${line}</em></summary><div class="e2pb">${body}</div></details>`;
const eng2AT=k=>(k&&k.area&&ENG2X[k.area]&&ENG2X[k.area].atlas)||ENG2.atlas||{};
// Forward: the score, what it means against its area, the likely range, confidence, the area's year and the reasons
function eng2FwdP(k,open){
  const p=k.p,W=f=>Mm(eng2Why(k.key,f)),n=f=>p[f]!=null?(+p[f]).toFixed(1):'pending',why=(p.forward_reasons||'').split(/;\s*/).filter(Boolean).slice(0,4);
  return e2pn('fwd','Forward',`Forward ${n('forward_score')} · ${eng2Pt(p.forward_vs_area_pct)}`,
    `<button type="button" class="e2f" ${W('forward_score')}><span>Forward Score <b>${n('forward_score')}</b> / 10</span><span>expected ${eng2Pt(p.forward_vs_area_pct)} vs its area over the next 12 months · ${eng2Cf(p.forward_conf_pct||0)}</span></button>`+
    eng2Range(p.forward_low_pct,p.forward_vs_area_pct,p.forward_high_pct)+
    `<p class="e2s">Likely ${eng2Pt(p.forward_low_pct)} to ${eng2Pt(p.forward_high_pct)} against its area: in testing, the bands held ${ENG2ACC.a?ENG2ACC.a.forward.band_held_pct:57}% of the time. Its area's last 12 months: ${e2pc(p.area_trend_12m_pct)}. Not a price forecast.</p>`+
    eng2Track('fwd')+
    (why.length?`<ul class="e2ul">${why.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>`:''),open);
}
// look-alike projects and the usual path for its stage (a look-alike on Creek Island opens in the list and on the map)
function eng2LkaP(k,open){
  const p=k.p,lk=(p.lookalike_projects||'').split(/;\s*/).filter(Boolean).map(s=>{const m=/^(.*) \((\d{4})\):\s*(.*)$/.exec(s);return m?{n:m[1],y:m[2],r:m[3]}:{n:s,y:'',r:''}});
  const onMap=nm=>{if(k.area)return null;const q=ENG2.proj.find(x=>x.n===nm||(CISN[x.n]||'')===nm||x.n.startsWith(nm));return q&&q.n!==k.proj?q.n:null};
  const pv=p.path_vs_usual_pts;
  return e2pn('lka','Look-alikes and stage',p.lookalike_beat_area_pct!=null?`${Math.round(p.lookalike_beat_area_pct)}% of look-alikes beat their area`:'pending',
    `<p class="e2s"><b>Similar projects did ${eng2Pt(p.lookalike_vs_area_pct)} against their areas; ${p.lookalike_beat_area_pct!=null?Math.round(p.lookalike_beat_area_pct)+'%':'—'} beat their area.</b></p>`+
    (lk.length?`<div class="e2lk">${lk.map(x=>{const m=onMap(x.n),inner=`<span>${esc(x.n)}</span><small>${esc(x.y)}</small><b>${esc(x.r)}</b>`;return m?`<button type="button" class="e2lr" data-v2fw="${esc(m)}" title="Open it in the list and on the map">${inner}</button>`:`<div class="e2lr">${inner}</div>`}).join('')}</div>`:'')+
    `<p class="e2s"><span class="e2st">${esc(p.path_stage||'stage pending')}</span> usually ${eng2Pt(p.path_next_12m_pct)} against its area next year. `+
    (pv!=null?`It is ${Math.abs(pv).toFixed(1)} pts ${pv<0?'behind':'ahead of'} the usual path for its stage${pv>0?'; ahead tends to lag next':''}.`:'')+`</p>`,open);
}
// the Dubai-wide list's card: Forward and look-alikes only (the engine's list has no Rating, value or map position yet)
function eng2FwCard(k){
  const p=k.p;
  return `<div class="e2cd"><div class="e2hd"><button type="button" class="e2b" ${Mm(eng2Why(k.key,'forward_score'))}><b>${p.forward_score!=null?(+p.forward_score).toFixed(1):'pending'}</b><small>Forward · ${Math.round(p.forward_conf_pct||0)}% conf.</small></button>`+
    `<span class="e2b">${eng2Tm(p)||'—'}<small>timing · learned</small></span><span class="e2b"><b class="sm">${esc(p.area||'—')}</b><small>its area · ${e2pc(p.area_trend_12m_pct)} in 12 months</small></span></div>`+
    (eng2Vd(p)?`<p class="e2vl">${eng2Vd(p)}</p>`:'')+eng2FwdP(k,true)+eng2LkaP(k,false)+
    `<p class="e2d">Atlas Engine Forward list · data to ${eng2Date()} · DLD project ${esc(p.pn||'—')}. Rating, value and deals come with the project's own map file.</p></div>`;
}
function eng2Card(k){
  const p=k.p,W=f=>Mm(eng2Why(k.key,f)),n=f=>p[f]!=null?(+p[f]).toFixed(1):'pending',cf=f=>Math.round(p[f+'_conf_pct']||0),L=V2.lens||'value',pn=e2pn,AT=eng2AT(k);
  const fwd=eng2FwdP(k,L==='growth'),lka=eng2LkaP(k,L==='growth');
  // the engine's note, in English and Arabic (Home opens it first)
  const note=p.note_en||p.note_ar?pn('note','Note','English · العربية · copy',eng2Note(p,AT),L==='home'):'';
  // value today and how buyers did here (Customer Success)
  const dl=p.cs_deals!=null?Math.round(p.cs_deals):null;
  const val=pn('val','Value and deals',dl!=null?`${Math.round(p.cs_successful_pct||0)}% of ${fmI(dl)} deals in profit`:'pending',
    `<div class="e2vg"><div><small>Value today</small><b>AED ${e2ft(p.cs_value_now_aed_sqm)}<em>/ft²</em></b><span>AED ${p.cs_value_now_aed_sqm!=null?fmI(p.cs_value_now_aed_sqm):'—'}/m² · ${eng2Cf(p.cs_value_conf_pct||0)}</span></div>`+
    `<div><small>Recent buyers vs fair</small><b>${e2pc(p.cs_recent_paid_vs_fair_pct)}</b><span>${p.cs_recent_under_fair_pct!=null?Math.round(p.cs_recent_under_fair_pct)+'% paid under':''} · ${p.cs_recent_sales_6m!=null?Math.round(p.cs_recent_sales_6m)+' sales in 6 months':''}</span></div>`+
    `<div><small>Deals in profit</small><b>${p.cs_successful_pct!=null?Math.round(p.cs_successful_pct)+'%':'—'}</b><span>of ${dl!=null?fmI(dl):'—'} deals</span></div>`+
    `<div><small>Median ROI</small><b>${e2pc(p.cs_median_roi_pct)}</b><span>${p.cs_median_multiple!=null?(+p.cs_median_multiple).toFixed(2)+'×':''} · ${e2pc(p.cs_median_annual_pct)} a year</span></div></div>`+
    `<p class="e2s">Deal ratings, A best</p>${eng2Deals(p)}`+
    `<p class="e2s">${p.cs_best_deal_multiple!=null?`Best deal ${(+p.cs_best_deal_multiple).toFixed(2)}× · ${esc(p.cs_best_deal_date||'')}${p.cs_best_deal_price_aed?` · AED ${fmAED(p.cs_best_deal_price_aed).replace('AED ','')}`:''}. `:''}`+
    `${p.cs_launch_aed_sqm!=null?`Since launch (${esc(p.cs_launch_date||'')}): AED ${e2ft(p.cs_launch_aed_sqm)} → ${e2ft(p.cs_value_now_aed_sqm)}/ft², ${e2pc(p.cs_value_increase_pct)} in ${p.cs_years_since_launch!=null?(+p.cs_years_since_launch).toFixed(1):'—'} years, against its area's ${e2pc(p.cs_area_median_change_same_years_pct)} over the same years. `:''}`+
    `Ready resales: ${p.cs_resales_ready!=null?Math.round(p.cs_resales_ready):'—'}${p.cs_resales_ready_12m!=null?` (${Math.round(p.cs_resales_ready_12m)} in the last 12 months)`:''}.</p>`,L==='value');
  // the Rating: the band, the parts of Market Atlas with their confidence, cap and watch, the disclaimer, and how it did in its test
  const rat=pn('rat','Rating',p.rating?`${p.rating} · ${esc((p.outlook||'').toLowerCase())} outlook`:'not rated',
    `<div class="e2pt">${['asset','pulse','alpha','gravity'].map(f=>`<button type="button" class="e2p" ${W(f)}><span>${ENG2N[f]}</span><b>${n(f)}</b><small>${cf(f)}%${f==='pulse'&&p.pulse_zone?' · '+esc(p.pulse_zone):''}</small></button>`).join('')}</div>`+
    `<p class="e2s">Gravity has not yet passed its test: it counts 10% of Alpha. ${p.rating_capped?`Capped by Risk: ${esc(String(p.rating_capped))}. `:''}${p.rating_watch?`On watch: ${esc(String(p.rating_watch))}. `:''}`+
    `In its test the Rating was below the bar (−0.148 against 0.1); A and above had the fewest falls (2 of 14, none over 5%).</p>`,false);
  return `<div class="e2cd">`+
    `<div class="e2hd"><button type="button" class="e2b" ${W('rating')}>${eng2Badge(p)||'<span class="e2r nr">not rated</span>'}<small>${p.outlook?esc(p.outlook.toLowerCase())+' outlook':'rating'}</small></button>`+
    `<button type="button" class="e2b" ${W('market_atlas')}><b>${n('market_atlas')}</b><small>Market Atlas · ${eng2Cf(cf('market_atlas'))}</small></button>`+
    `<button type="button" class="e2b" ${W('timing')}>${eng2Tm(p)||'—'}<small>timing · ${esc(p.timing_basis||'')}</small></button></div>`+
    (eng2Vd(p)?`<p class="e2vl">${eng2Vd(p)}</p>`:'')+
    (p.risk&&p.risk!=='Low'?`<button type="button" class="e2w" ${W('risk')}>Handover risk ${esc(p.risk)} · ${esc(p.risk_note||'')}</button>`:'')+
    (L==='value'?val+fwd+lka+rat+note:L==='home'?note+rat+fwd+lka+val:fwd+lka+val+rat+note)+
    `<p class="e2d">Data to ${eng2Date()} · ${esc(AT.disclaimer||'')}${k.key===ENG2HOME?` <button type="button" class="v2lnk" data-v2pgo="3">Go to the tower ›</button>`:''}</p></div>`;
}
// each row's photo, where Drive has one (areas: the AI pictures)
function v2PjPho(A,g,xa){
  for(const x of A){let p=null;const k=x.k||'';
    if(k.startsWith('a:'))p=phoOf('areas',k.slice(2));
    else if(k.startsWith('p:'))p=phoOf('ci',k.slice(2));
    else if(k.startsWith('b:')){const e=ENG2.by[k.slice(2)];p=e?phoOf('ci',e.proj):null}
    else if(k.startsWith('e:')&&x.eng){const pn=x.eng.p.dld_project_no;p=pn!=null?phoOf(x.eng.area,String(Math.round(+pn))):null}
    else if(k.startsWith('f:')&&x.fw){const pn=x.fw.p.pn;p=phoOf('bb',pn)||phoOf('jvc',pn)}
    if(p){x.ph=p;if(x.shot&&x.shot.k!=='plan')x.shot={...x.shot,ph:p};else if(!x.shot)x.shot={k:'pho',ph:p}}}
}
function v2Proj(j){
  const g=v2G(j);if(v2G(base())!=='district')V2.pjp=null;if(v2G(base())!=='city')V2.pja=null;
  const xa=g==='city'?V2.pja:null,XA=xa&&xa!=='dxf'?ENG2X[xa]:null,xst=xa==='dxf'?ENG2F.st:XA?XA.st:0;
  const A=v2PjItems(j);v2PjPho(A,g,g==='city'?V2.pja:null);const unit=g==='tower'||g==='floor'||g==='home'||g==='view',jj=Math.min(j,4),projs=g==='district'&&!V2.pjp,blds=(g==='district'&&V2.pjp)||g==='project';
  const sk=V2.pjs||'fwd',sv=x=>x.sv&&x.sv[sk]!=null?x.sv[sk]:null,few=x=>sk==='cs'&&x.sv&&x.sv.csd!=null&&x.sv.csd<CSFEW;
  if(unit)A.sort((a,b)=>(a.price||9e9)-(b.price||9e9));
  else if(projs||blds||xa)A.sort((a,b)=>(few(a)-few(b))||((sv(b)??-1e9)-(sv(a)??-1e9)));
  // sorted by In profit, the number on the right is the share itself
  if(sk==='cs'&&(projs||blds||(xa&&xa!=='dxf')))for(const x of A)if(x.sv)x.num=x.sv.cs!=null?`<b class="v2pv" style="color:${CSC(x.sv.cs)}">${Math.round(x.sv.cs)}%</b><small>in profit</small>`:`<b class="v2pv">—</b><small>${x.k.startsWith('p:')?'by building':'no deals yet'}</small>`;
  else A.sort((a,b)=>(!!a.demo-!!b.demo)||((b.v!=null?b.v:-1)-(a.v!=null?a.v:-1)));   // real first, then the DEMO ones
  const pr=blds&&eng2On()?ENG2.proj.find(x=>x.n===(V2.pjp||'Creek Waters 2')):null;
  const crumbs=[[0,'Dubai'],[1,'Creek Harbour'],[2,'Creek Waters 2'],[3,'Tower'],[4,'Level 45']].filter(([i])=>i<=jj);
  if(g==='district'&&V2.pjp)crumbs.push([9,CISN[V2.pjp]||V2.pjp]);
  if(xa)crumbs.push([8,xa==='dxf'?'Forward list':XA.nm]);
  const cn=crumbs.length-1;
  const path=`<nav class="v2pp" aria-label="Where the list is">`+crumbs.map(([i,n],q)=>q===cn?`<span aria-current="location">${esc(n)}</span>`:`<button type="button" data-v2pgo="${i}">${esc(n)}</button>`).join('<i aria-hidden="true">›</i>')+`</nav>`;
  V2.pshot={};
  const phn=A.filter(x=>x.ph).length,tot=A.length,cap=xa?(V2.pjn||30):1e9;if(tot>cap){const s=A.findIndex(x=>x.k===V2.psel);A.length=cap;if(s>=cap)V2.psel=null}
  const li=A.map((x,i)=>{V2.pshot[x.k]=x;const sel=V2.psel===x.k,dv=x.demo&&!(A[i-1]||{}).demo&&i>0?'<li class="v2pd" aria-hidden="true">Scores DEMO until the engine scores them</li>':'',
      num=x.num||(unit?`<b class="v2pv pr">${x.price?fmAED(x.price):'—'}</b><small>${x.src}</small>`:
        `<b class="v2pv">${x.v!=null?x.v.toFixed(1):'—'}</b><small>${x.demo?'<em class="v2dm">DEMO</em>':''}</small>`),dr=x.go!=null||x.pjp||x.pja;
    return dv+`<li><button type="button" class="v2pi${x.home?' home':''}" data-v2pi="${esc(x.k)}" aria-pressed="${sel}"${x.go!=null?` data-go="${x.go}"`:''}${x.pjp?` data-pjp="${esc(x.pjp)}"`:''}${x.pja?` data-pja="${esc(x.pja)}"`:''}${x.eng||x.fw?' aria-expanded="'+sel+'"':''}>`+
      `<canvas class="v2ps" data-sk="${esc(x.k)}" width="128" height="96" aria-hidden="true"></canvas>`+
      `<span class="v2pn"><b>${esc(x.n)}</b><span class="sb">${x.sub}</span>${x.note?`<span class="nt">${x.note}</span>`:''}${sel&&x.more?`<span class="mo">${x.more}</span>`:''}</span>`+
      `<span class="v2pr">${num}</span>${dr?'<i class="v2pa" aria-hidden="true">›</i>':''}</button>${sel&&x.eng?eng2Card(x.eng):sel&&x.fw?eng2FwCard(x.fw):''}</li>`}).join('')+
    (tot>A.length?`<li><button type="button" class="v2pm" data-v2pm="1">Show ${Math.min(30,tot-A.length)} more · ${A.length} of ${fmI(tot)}</button></li>`:'');
  // sort and filter: the projects' list (brief: Forward, Rating, share of deals in profit; Timing = Buy, Rating BBB or better)
  const SO=xa==='dxf'?[['fwd','Forward'],['cf','Confidence']]:blds?[['fwd','Market Atlas'],['rat','Rating'],['cs','In profit']]:[['fwd','Forward'],['rat','Rating'],['cs','In profit']],FO=blds?[]:xa==='dxf'?[['buy','Buy']]:[['buy','Buy'],['bbb','BBB or better']];
  const ctl=(projs&&eng2On())||(blds&&pr)||(xa&&xst===2)?`<div class="e2sf" role="group" aria-label="Sort and filter the ${blds?'buildings':'projects'}"><span>Sort</span>`+
    SO.map(([k,l])=>`<button type="button" data-v2ps="${k}" aria-pressed="${sk===k}">${l}</button>`).join('')+
    (FO.length?`<span>Only</span>`:'')+FO.map(([k,l])=>`<button type="button" data-v2pf="${k}" aria-pressed="${!!(V2.pjf&&V2.pjf.has(k))}">${l}</button>`).join('')+`</div>`+
    (xa?`<label class="e2q"><span class="v2sr">Search</span><input type="search" data-v2pq="1" value="${esc(V2.pq||'')}" placeholder="${xa==='dxf'?'Search a project or an area':'Search a project'}" autocomplete="off" spellcheck="false"></label>`:''):'';
  // a project's own line above its buildings: Forward, Timing and Risk are the project's
  const ph=pr?`<div class="e2ph"><button type="button" class="e2f" ${Mm(eng2Why(pr.tall.key,'forward_score'))}><span>Forward <b>${pr.p.forward_score!=null?(+pr.p.forward_score).toFixed(1):'pending'}</b></span>`+
    `<span>${eng2Pt(pr.p.forward_vs_area_pct)} vs its area · ${eng2Cf(pr.p.forward_conf_pct||0)}</span></button>${eng2Tm(pr.p)}<span class="e2k${pr.p.risk&&pr.p.risk!=='Low'?' hi':''}">risk ${esc(pr.p.risk||'—')}</span></div>`:'';
  const key=xa?`${{fwd:'Forward Score · how likely it beats its area over the next 12 months',rat:'Atlas Rating',cs:'Share of deals in profit',cf:'Forward confidence'}[sk]||'Forward Score'} · best first · tap one for its card`:unit?'Price · lowest first':projs?`${{fwd:'Forward Score · how likely it beats its area over the next 12 months',rat:'Atlas Rating · its best building',cs:'Share of deals in profit'}[sk]} · best first`:
    blds?`${{fwd:'Market Atlas · each building, with its Rating and Timing',rat:'Atlas Rating · each building',cs:'Share of deals in profit · each building'}[sk]||'Market Atlas'} · best first · tap one for its card`:'Atlas score · best first';
  const keyx=sk==='cs'&&(projs||blds||(xa&&xa!=='dxf'))?` · under ${CSFEW} deals last`:'';
  const e2f=`Atlas Engine ${esc((ENG2.atlas||{}).engine_version||'')} · data to ${eng2Date()}. ${esc((ENG2.atlas||{}).disclaimer||'')}`;
  const wait=xa&&xst!==2?`<p class="v2pk">${xst===1||!xst?'Loading the engine\'s data…':`The engine's data could not load${(xa==='dxf'?ENG2F:XA).err?' ('+esc((xa==='dxf'?ENG2F:XA).err)+')':''}.`}</p>`:(projs||blds)&&!eng2On()?`<p class="v2pk">${ENG2.st===1?'Loading the engine\'s data…':`The engine's data could not load${ENG2.err?' ('+esc(ENG2.err)+')':''}.`}</p>`:'';
  const none=((projs||blds)&&eng2On()||xa&&xst===2)&&!A.length?`<p class="v2pk">No project matches${V2.pjf&&V2.pjf.size?': '+[...V2.pjf].map(f=>f==='buy'?'Timing Buy':'BBB or better').join(' and '):''}${xa&&V2.pq?`${V2.pjf&&V2.pjf.size?' and':':'} “${esc(V2.pq)}”`:''}.</p>`:'';
  const foot={city:'Creek Harbour, Business Bay and JVC: their projects are scored by the Atlas Engine; an area\'s own score waits for the engine\'s area summary. The Forward list: every Dubai project the engine scores, to search. Other areas: score DEMO until the engine scores them. Prices: market data for Downtown, Business Bay and Al Jaddaf, the rest DEMO.',
    district:e2f+(projs?' In profit: the project\'s share of deals worth more today than they cost, where the engine gives it for the whole project.':''),project:e2f,
    tower:'Creek Waters 2, January–October 2026 registered sales by bedrooms (DLD-based medians). The engine prices buildings, not single homes, yet.'}[g]||
    '4503: the median of 5 three-bed sales in the tower. The others: the Lens\'s estimate, their size × the tower\'s median AED/ft² for the same bedrooms; the engine does not price single homes yet.';
  const xat=XA?XA.atlas||{}:{},xf=xa==='dxf'?`Atlas Engine Forward list · ${ENG2F.st===2?fmI(ENG2F.rows.length)+' Dubai projects · ':''}data to ${eng2Date()}. No map positions yet: the pictures show each project's likely range against its area, and Timing is the engine's learned one. Rating, value and deals come with each area's map file.`:
    xa?`Atlas Engine ${esc(xat.engine_version||'')} · ${esc(XA.nm)} · data to ${eng2Date()}. ${esc(xat.disclaimer||'')} No film map here yet: each picture is the project's GPS point among the area's others.`:'';
  const ttl=xa?(xa==='dxf'?'Forward · Dubai':`Projects · ${esc(XA.nm)}`):projs?'Projects · Creek Island':blds?`Buildings · ${esc(CISN[pr?pr.n:'']||(pr?pr.n:'Creek Waters 2'))}`:V2PJL[g]||'Homes · level 45';
  const pf=phn?` <span class="v2pc">${g==='city'&&!xa?'Area pictures: made by AI, not photographs.':'Pictures: the developers\' brochures and renders, and project photos, from the Drive project files.'}${xa&&xa!=='dxf'?` ${phn} of ${tot} in this list have one; the rest show their GPS point.`:''}</span>`:'';
  const trk=projs||(xa&&xst===2)||(blds&&pr)?eng2Track(blds&&sk==='fwd'?'rat':sk,xa&&xa!=='dxf'?(XA.atlas&&XA.atlas.area)||XA.nm:projs||blds?'Creek Island':''):'';
  return v2c(ttl,path+ctl+ph+`<p class="v2pk">${key}${keyx}</p>`+trk+wait+none+`<ol class="v2pl">${li}</ol><p class="v2pf">${xf||foot}${pf}</p>`,'v2pj');
}
// the pictures: the film's frame at this stop, cut around the place; a plan of the floor for homes; the area's outline off the film
function v2PjUV(C,P){const q=toCam(C,P);if(q[2]<NEAR)return null;const ky=.5/Math.tan(fovAt(C.p)*D2R/2),kx=ky*9/16;return [.5+q[0]/q[2]*kx,.5-q[1]/q[2]*ky]}
function v2PjCrop(j,s){
  if(LIVE.act||XF.C||!s)return null;const C=camAt(R[j]);let x0=1,x1=0,y0=1,y1=0,n=0;
  const pts=s.k==='v'?[[s.P[0],s.P[1],0],[s.P[0],s.P[1],s.h]]:s.P.map(p=>[p[0],p[1],0]);
  for(const p of pts){const uv=v2PjUV(C,p);if(!uv)continue;n++;x0=Math.min(x0,uv[0]);x1=Math.max(x1,uv[0]);y0=Math.min(y0,uv[1]);y1=Math.max(y1,uv[1])}
  if(n<(s.k==='v'?2:3))return null;const cx=(x0+x1)/2,cy=(y0+y1)/2;if(cx<.03||cx>.97||cy<.03||cy>.97)return null;
  let h=clamp(Math.max((y1-y0)*(s.k==='v'?1.5:1.25),(x1-x0)*1.25*9/16*3/4),s.k==='v'?.08:.12,.6),w=h*(4/3)*(9/16);
  return [clamp(cx-w/2,0,1-w),clamp(cy-h/2,0,1-h),w,h];
}
function v2PjPlan(x,W,H,s){
  const sc=Math.min(W/52,H/30),ox=W/2,oy=H/2;x.lineWidth=1;
  x.fillStyle='rgba(56,225,255,.06)';x.fillRect(ox-24*sc,oy-13*sc,48*sc,26*sc);
  for(const u of TWU){const [a,b,c,d]=u.r,on=s.u.includes(u.no),me=u.no==='03';
    x.fillStyle=on?(me?'rgba(96,165,250,.85)':'rgba(56,225,255,.6)'):'rgba(160,190,210,.08)';x.strokeStyle=on?(me?'#60a5fa':'#9ff0ff'):'rgba(160,190,210,.35)';
    x.fillRect(ox+a*sc,oy+c*sc,(b-a)*sc,(d-c)*sc);x.strokeRect(ox+a*sc+.5,oy+c*sc+.5,(b-a)*sc-1,(d-c)*sc-1)}
  x.fillStyle='rgba(4,12,22,.9)';x.fillRect(ox-9*sc,oy-4*sc,18*sc,8*sc);
  if(s.t){x.fillStyle='#c7d6e2';x.font='600 9px "IBM Plex Mono",monospace';x.textAlign='center';x.fillText(s.t.toUpperCase(),ox,oy+3)}
}
function v2PjShape(x,W,H,s){
  let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of s.P){a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}
  const sc=Math.min((W-14)/(b-a||1),(H-14)/(d-c||1)),ox=W/2-(a+b)/2*sc,oy=H/2+(c+d)/2*sc;
  x.strokeStyle='rgba(110,210,255,.08)';for(let i=8;i<W;i+=12){x.beginPath();x.moveTo(i,0);x.lineTo(i,H);x.stroke()}
  x.beginPath();s.P.forEach((p,i)=>{const X=ox+p[0]*sc,Y=oy-p[1]*sc;i?x.lineTo(X,Y):x.moveTo(X,Y)});x.closePath();
  x.fillStyle='rgba(251,146,60,.22)';x.fill();x.strokeStyle='#fb923c';x.lineWidth=1.5;x.stroke();
}
// Business Bay and JVC have no film yet: the area's projects as GPS points, this one ringed (north up)
// the small map behind a building with no photo: its area's water, big roads and community lines (OpenStreetMap, the city map's own
// geometry, clipped by tools/photos/pjgeo.json), every scored building a dot, this one ringed, and the area's name: a map, not a chart
const V2PJG={"bb":{"f":[-9646,-5282,-4446,-1172],"c":[[490,229,-23,9,-29,17,-24,6,-7,-1,-16,-7,-16,-12,-11,-15,0,-11,-5,-8,-12,-5,-10,2,-1,-15,-6,-15,-13,-13,-17,-12,-21,-8,-20,-2,-21,4,-21,9,-12,1,-12,-5,-18,-16,-19,-5,-85,15,-13,6,-25,21,-14,8,-45,0,-16,5],[-38,191,15,-5,33,1,17,-2,14,-7,34,-24,33,-9,5,0,18,21,0,8,3,0,1,-12,-15,-17,23,3,28,17,16,3,-8,16,-17,6,0,4,7,1,14,-2,42,-30,16,-9,25,-3,25,6,15,11,13,18,5,13,4,29,7,8,7,4,0,-4,-8,-5,-1,-6,14,1,6,8,-8,3,-1,3,13,-3,21,22,26,13,17,1,16,-7,21,-1,19,3]],"r":[[311,124,31,22],[419,187,-2,30],[337,132,41,14,36,3],[323,139,-16,-8],[362,283,37,-21,14,-36],[413,226,1,-4],[413,246,35,46],[446,294,-25,-31],[307,131,-27,-17],[29,185,22,26],[6,157,23,28],[119,291,21,27],[210,432,-67,-105,-46,-57],[52,211,28,34],[430,151,-7,0],[49,213,-42,-50],[95,268,-43,-52],[295,119,16,5],[377,281,-138,80],[220,366,14,-8],[359,284,3,-1],[311,313,48,-29],[405,234,2,4],[411,247,-18,-25],[471,315,-25,-21],[500,331,-29,-16],[234,358,77,-45],[414,222,3,-35],[362,147,-39,-8],[235,76,49,31,53,25],[448,292,41,30],[227,69,39,32,29,18],[106,-73,82,103,39,39],[-62,76,68,81],[96,264,23,27],[140,318,79,123],[342,146,63,88],[393,222,-60,-83,-53,-25],[280,114,-26,-18,-59,-54,-80,-94],[423,149,159,-23],[414,149,9,0],[423,151,-8,0],[415,151,-53,-4],[587,128,-157,23],[421,263,-10,-16],[407,238,6,8],[381,280,-4,1],[97,270,-2,-2],[95,263,1,1],[80,245,15,18],[7,163,-4,-5],[52,216,-3,-3],[51,211,1,0],[3,158,-232,-280]],"p":[[-224,-117,195,235,109,-84,32,-21,31,-12,14,-9,25,-41],[599,124,-180,26,-5,72,-6,26,-9,15,-195,116],[257,168,0,0],[-128,190,99,-72,-85,-101],[185,390,-52,-80,-162,-192,-99,72],[185,-53,-30,47,58,63,57,47,23,14,66,25,31,6,39,0,170,-25]]},"jvc":{"f":[-16121,-11955,-18344,-15219],"c":[],"r":[[-4,-39,221,56,113,57,49,20],[148,-54,-14,23],[115,-12,3,-6],[109,-3,6,-9],[124,-13,-1,3],[90,48,-13,37,-5,34],[129,-22,-5,9],[116,2,-26,46],[79,53,30,-56],[69,126,-1,-30],[73,67,6,-14],[68,96,5,-29],[123,-10,-7,12],[72,119,7,44,20,43,216,267],[450,114,-45,-9,-69,-25,-120,-61,-220,-55],[647,887,-546,-673,-22,-41,-10,-47],[134,-31,-5,9],[127,-34,14,-24],[118,-18,9,-16],[416,104,71,11],[379,94,37,10]],"p":[[458,272,-15,-6,-53,-53,-22,-8,-39,0,29,-117,77,22,182,23],[116,-6,-99,-24,-40,-17],[-198,-146,271,334,33,30,-26,-51,-8,-33,-1,-25,3,-27,12,-34,30,-54]]}};
function v2PjPts(x,W,H,s){
  const X=ENG2X[s.a];if(!X||X.st!==2)return;const G=V2PJG[s.a];if(!G)return;
  const [x0,x1,y0,y1]=G.f,sc=Math.min(W/(x1-x0),H/(y1-y0)),ox=Math.round(x0/10),oy=Math.round(y0/10);
  const M=(e,n)=>[(e-x0)*sc,H-(n-y0)*sc],P=ll=>M((ll[0]-LON0)*MLON,(ll[1]-LAT0)*MLAT);
  const ln=L=>{for(const a of L){let e=ox,n=oy;x.beginPath();for(let i=0;i+1<a.length;i+=2){e+=a[i];n+=a[i+1];const [u,v]=M(e*10,n*10);i?x.lineTo(u,v):x.moveTo(u,v)}x.stroke()}};
  x.save();x.beginPath();x.rect(0,0,W,H);x.clip();x.lineJoin=x.lineCap='round';
  x.setLineDash([2,2]);x.strokeStyle='rgba(110,210,255,.2)';x.lineWidth=.6;ln(G.p);x.setLineDash([]);
  x.strokeStyle='rgba(200,215,230,.26)';x.lineWidth=.9;ln(G.r);
  x.strokeStyle='rgba(56,140,214,.22)';x.lineWidth=4;ln(G.c);x.strokeStyle='rgba(96,170,235,.8)';x.lineWidth=1;ln(G.c);
  x.fillStyle='rgba(160,190,210,.45)';for(const k of X.keys){const [u,v]=P(k.ll);x.fillRect(u-.8,v-.8,1.6,1.6)}
  x.fillStyle='#9fb3c4';x.font='600 6.4px "IBM Plex Mono",monospace';x.textAlign='left';x.textBaseline='top';x.fillText((X.sn||X.nm).toUpperCase(),3,3);
  const k=s.key&&ENG2.all[s.key];if(k){let [u,v]=P(k.ll);u=Math.max(5,Math.min(W-5,u));v=Math.max(5,Math.min(H-5,v));
    x.fillStyle='#9ff0ff';x.beginPath();x.arc(u,v,2.4,0,7);x.fill();x.strokeStyle='#38e1ff';x.lineWidth=1.3;x.beginPath();x.arc(u,v,6,0,7);x.stroke()}
  x.restore();
}
// the Dubai-wide list: the likely range against its area (violet above, slate below), its expected mark, the area at zero
function v2PjRng(x,W,H,s){
  if(s.lo==null||s.hi==null){x.fillStyle='#7f93a6';x.font='500 8px "IBM Plex Mono",monospace';x.textAlign='center';x.fillText('RANGE PENDING',W/2,H/2+3);return}
  const m=Math.max(6,Math.abs(s.lo),Math.abs(s.hi))*1.1,X=v=>6+(v+m)/(2*m)*(W-12),y=H/2;
  x.strokeStyle='rgba(160,190,210,.3)';x.lineWidth=1;x.beginPath();x.moveTo(4,y);x.lineTo(W-4,y);x.stroke();
  const z=X(0);x.fillStyle='rgba(100,116,139,.5)';x.fillRect(X(s.lo),y-6,Math.max(0,Math.min(z,X(s.hi))-X(s.lo)),12);
  x.fillStyle='rgba(167,139,250,.55)';x.fillRect(Math.max(z,X(s.lo)),y-6,Math.max(0,X(s.hi)-Math.max(z,X(s.lo))),12);
  x.strokeStyle='#e8eef4';x.beginPath();x.moveTo(z,y-11);x.lineTo(z,y+11);x.stroke();
  if(s.ex!=null){x.fillStyle='#f2fbff';x.fillRect(X(s.ex)-1.2,y-9,2.4,18)}
  x.fillStyle='#9fb3c4';x.font='500 7.5px "IBM Plex Mono",monospace';x.textAlign='center';x.fillText('AREA',z,y+19);
}
function v2PjShots(tries){
  const el=$('#v2R .v2pj');if(!el)return;const j=V2.j,v=V(active),still=!flying&&!scrubbing&&cur===j&&v.readyState>=2&&v.videoWidth>0;let wait=false;
  for(const cv of el.querySelectorAll('canvas[data-sk]')){const it=V2.pshot&&V2.pshot[cv.dataset.sk];if(!it)continue;
    const x=cv.getContext('2d'),W=cv.width,H=cv.height,s=it.shot;x.setTransform(1,0,0,1,0,0);x.fillStyle='#07121d';x.fillRect(0,0,W,H);
    if(s&&s.ph){const im=phoImg(s.ph.f);if(im){x.setTransform(1,0,0,1,0,0);const r=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*r,h=im.naturalHeight*r;
        x.drawImage(im,(W-w)/2,(H-h)/2,w,h);if(s.ph.src==='ai'){x.fillStyle='rgba(4,12,22,.78)';x.fillRect(W-26,H-17,24,15);x.fillStyle='#e8eef4';x.font='600 10px "IBM Plex Mono",monospace';x.textAlign='center';x.fillText('AI',W-14,H-6)}continue}}
    if(s&&s.k==='pho')continue;   // a photo still loading; it redraws when it arrives
    if(s&&s.k==='plan'){x.setTransform(2,0,0,2,0,0);v2PjPlan(x,W/2,H/2,s);continue}
    if(s&&s.k==='pts'){x.setTransform(2,0,0,2,0,0);v2PjPts(x,W/2,H/2,s);continue}
    if(s&&s.k==='rng'){x.setTransform(2,0,0,2,0,0);v2PjRng(x,W/2,H/2,s);continue}
    const cr=v2PjCrop(j,s);
    if(cr&&still){const vw=v.videoWidth,vh=v.videoHeight;try{x.drawImage(v,cr[0]*vw,cr[1]*vh,cr[2]*vw,cr[3]*vh,0,0,W,H)}catch(e){}continue}
    if(cr&&!still){wait=true;continue}
    if(s&&s.k==='area'){x.setTransform(2,0,0,2,0,0);v2PjShape(x,W/2,H/2,s)}
  }
  tries=tries||0;if(tries<8)setTimeout(()=>v2PjShots(tries+1),wait?300:tries<2?500:1500);
}
// the place under the finger or the pointer, on the map: a ring and its stem for a tower, the outline for an area
function v2PjMark(C){
  let g=V2.pmg;const it=v2On()&&v2RP()==='proj'&&V2.pshot&&(V2.pshot[V2.phov]||V2.pshot[V2.psel]),s=it&&it.shot;
  if(!s||s.k==='plan'||s.k==='pts'||s.k==='rng'||s.k==='pho'){if(g)g.style.display='none';return}
  if(!g){const host=$('#grings');if(!host)return;g=V2.pmg=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('class','v2pmk');
    g.innerHTML='<path class="ar"/><line class="st"/><circle class="rg" r="13"/><circle class="dt" r="3.5"/><text class="tx"></text>';host.parentNode.appendChild(g)}
  const ar=g.firstChild,st=g.children[1],rg=g.children[2],dt=g.children[3],tx=g.children[4];
  // its name and number beside it, so the mark reads on a busy view
  const nm=it.price?fmAED(it.price):it.v!=null?it.v.toFixed(1):it.sv&&it.sv.fwd!=null?(+it.sv.fwd).toFixed(1):'',lb=`${it.n.toUpperCase()}${nm?' · '+nm:''}${it.demo?' DEMO':''}`;if(tx.textContent!==lb)tx.textContent=lb;
  if(s.k==='area'){const r=flPoly(C,s.P);if(!r){g.style.display='none';return}ar.setAttribute('d',r.d);ar.style.display='';st.style.display=rg.style.display=dt.style.display='none';
    let mx=-1e9,my=0;for(const p of r.S)if(p[0]>mx){mx=p[0];my=p[1]}tx.setAttribute('x',mx+10);tx.setAttribute('y',my+4)}
  else{const a=prj(C,[s.P[0],s.P[1],0]),b=prj(C,[s.P[0],s.P[1],s.h]);if(!a.front||!b.front){g.style.display='none';return}
    ar.style.display='none';st.style.display=rg.style.display=dt.style.display='';
    st.setAttribute('x1',a.X);st.setAttribute('y1',a.Y);st.setAttribute('x2',b.X);st.setAttribute('y2',b.Y);
    for(const c of [rg,dt]){c.setAttribute('cx',b.X);c.setAttribute('cy',b.Y)}tx.setAttribute('x',b.X+20);tx.setAttribute('y',b.Y+4)}
  g.classList.toggle('home',!!it.home);g.style.display='';
}
function v2Set(el,h){if(el._h!==h){el._h=h;el.innerHTML=h;return true}return false}
function v2Render(j,anim){
  if(!v2On())return;
  if(j==null||j<0)j=cur;
  const first=V2.j!==j;V2.j=j;
  const kp=$('#v2kp'),cL=$('#v2L'),cR=$('#v2R');
  const g=v2G(j),sc=()=>v2Scores(j);
  const C=V2.lens!=='value'?v2LensCards(V2.lens,j):g==='city'?[v2Market()+v2Prices()+sc()]:g==='district'?[v2Prices()+v2Resale()+v2Timing()+sc()]:g==='project'?[v2Pricing()+v2Project()+sc()]:
    g==='tower'?[v2Tower()+v2Constr()+sc(),v2Where()+v2Sun(j,'Sun on the tower')]:g==='floor'?[v2Floor()+sc(),v2Build()+v2Sun(j,'Sun and light')]:
    g==='home'?[v2MatchCard()+v2Verdict()+v2Timing()+sc(),v2Layout()+v2Cash()+v2Yield()+v2Sun(j,'Light today')+v2Pic()]:[v2View()+sc(),v2Sun(j,'Sun and sunset')+v2Next()];
  const right=v2RSw()+(v2RP()==='proj'?v2Proj(j):v2Sel()+v2Home()+(C[1]||v2Around().h+v2Metro()));
  const a=v2Set(kp,v2Kp(j)),b=v2Set(cL,(FLREADY?flPanel(j):'')+C[0]),c=v2Set(cR,right);if(b)v2SumFill(cL);if(c)v2SumFill(cR);if(c&&v2RP()==='proj')v2PjShots();
  const st=$('#v2st'),fh=FLREADY?flPhone(j):'';v2Set(st,fh||v2Story(j));st.classList.toggle('fl',!!fh);   // phone: the buyer's layer, else the stop's points
  dirty=true;   // the callouts compare their words on the next frame
  v2Sub(base());v2AuLabel();
  if((anim||first)&&!reduce){if(a)countUp(kp)}
}
// ---------- the six lenses: switch, layers, the four numbers and the cards of each ----------
function v2LensApply(){
  const on=new Set(V2LL[V2.lens]||V2LL.value);
  for(const id in SUBS)S.vis[id]=on.has(id);
  // X-ray's grid follows the lens (layer style): Value the price grid, Living the life grid, Growth the pulse
  const gm={value:'asset',living:'life',growth:'pulse'}[V2.lens];
  if(gm&&XM.metric!==gm){XM.prev=XM.metric;XM.metric=gm;XM.mt0=performance.now()}
  S.solo=null;syncLayers();layerCounts();RAD.key='';dirty=true;
}
// when the lens tabs scroll sideways (phone, narrow iPad), keep the current one in the middle of the row
function v2TabShow(anim){
  const row=$('#v2lens'),on=row&&row.querySelector('[aria-current]');if(!on||row.scrollWidth<=row.clientWidth+1)return;
  const a=on.getBoundingClientRect(),r=row.getBoundingClientRect(),x=row.scrollLeft+(a.left+a.width/2)-(r.left+r.width/2);
  try{row.scrollTo({left:x,behavior:anim&&!reduce?'smooth':'auto'})}catch(e){row.scrollLeft=x}
}
// first visit (UX review, 5 Dec): a short welcome, once on this browser: the lenses, who it's for, time; then the five questions,
// the descent to 4503, or just a look around. Choosing a lens or opening a menu closes it too.
const V2HI='atlasLens.hi';
function v2Hi(show){
  let e=$('#v2hi');
  if(!show){if(!e)return;e.remove();try{localStorage.setItem(V2HI,'1')}catch(x){}return}
  if(e)return;
  e=document.createElement('section');e.id='v2hi';e.className='gl';e.setAttribute('role','dialog');e.setAttribute('aria-labelledby','v2hih');
  e.innerHTML=`<p class="v2hih" id="v2hih">Welcome to Atlas Lens</p><ol>`+
    `<li><b>Lenses</b><span>Each tab asks one question about this home: what it's worth, getting around, daily life, light and air, where the area is going.</span></li>`+
    `<li><b>For</b><span>Five quick questions say who it's for. The lens follows the answers.</span></li>`+
    `<li><b>Time</b><span>The bar at the bottom moves through the years, past and planned.</span></li></ol>`+
    `<div class="v2hif"><button type="button" class="pri" data-v2hi="q">Answer five questions</button><button type="button" data-v2hi="tour">Descend to 4503</button><button type="button" data-v2hi="x">Look around</button></div>`+
    `<button type="button" class="v2hix" data-v2hi="x" aria-label="Close the welcome">×</button>`;
  document.body.appendChild(e);
}
function v2HiWait(){let seen=1;try{seen=localStorage.getItem(V2HI)}catch(x){}if(seen)return;
  const t=setInterval(()=>{if(!ready)return;clearInterval(t);setTimeout(()=>{if(v2On()&&!V2.menu)v2Hi(true)},900)},400)}
function v2Lens(k){
  if(!V2LQ[k])return;v2Hi(false);
  if(k!==V2.lens){V2.lens=k;try{localStorage.setItem(V2LK,k)}catch(e){}V2.scU=null;v2LensApply();if(FLREADY){FL.key='';FL.loud=null;if(FL.tap)flClose()}}
  document.body.dataset.lens=k;
  for(const b of document.querySelectorAll('[data-v2lens]'))if(b.dataset.v2lens===k)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
  v2TabShow(true);
  const n=V2LENS.find(l=>l[0]===k)[1];$('#v2L').setAttribute('aria-label',`${n} lens: the area`);$('#v2R').setAttribute('aria-label',`${n} lens: your home`);
  v2Render(shownL<0?cur:shownL,true);
}
// the nearest places of a kind from 4503 (the map layer's OpenStreetMap places once loaded; else the nearest known one)
function v2Near(k,max,r){
  const po=FLREADY?flPlaces():null,H=FLREADY?flHome():null;
  if(!po||!H){const f=V2NEAR0[k];return f&&(!r||f[1]<=r)?[{n:f[0],d:f[1]}]:[]}
  return po.filter(p=>p.c===k).map(p=>({n:p.n,d:Math.hypot(p.x-H[0],p.y-H[1])})).filter(p=>!r||p.d<=r).sort((a,b)=>a.d-b.d).slice(0,max);
}
const v2add=(a,src)=>`<div class="v2r v2ad"><span>${a}</span><b>to add · ${src}</b></div>`;   // data we do not have yet, and where it will come from
const v2mv=k=>{const m=MET[k];return m?(typeof m.v==='function'?m.v():m.v):''};
const v2walk=r=>r[3]?`${Math.max(1,Math.round(r[3]/80))} min on foot`:fmD(r[4]);
// Access: the metro, roads, airports, walk times
function v2Getting(){
  const R=v2MetroRows(),f=R.find(r=>r[0]==='Dubai Festival City')||V2MT0[0],cr=R.find(r=>r[0]==='Creek')||V2MT0[1];
  return v2c('Getting around · from 4503',`<p class="v2s">Drive times as published (Emaar, Bayut, Engel &amp; Völkers) · walks along the mapped streets</p><div class="v2rl">`+
    v2r('blue','Metro · Blue Line',v2walk(f),'Dubai Festival City · opens 9 Sep 2029')+
    v2r('blue','Metro · open now',v2walk(cr),`Creek · Green Line${cr[3]?'':' · across the Creek: no walking route'}`)+
    v2r('drive','DXB airport','10–18 min',`by car · ${fmD(PI.dxb.d)} · ${fmB(PI.dxb.b)}`)+
    v2r('drive','Downtown · Burj Khalifa','15–20 min',`by car · ${fmD(PI.burj.d)} · ${fmB(PI.burj.b)}`)+
    v2r('drive','Ras Al Khor sanctuary','5–12 min',`by car · ${fmD(PI.rak.d)}`)+
    v2r('drive','Dubai Marina','25–35 min','by car')+v2r('drive','Al Maktoum airport · DWC','40–50 min','by car')+`</div>`);
}
function v2BlueCard(){
  const open=S.t>=BLUE,f=v2MetroRows().find(r=>r[0]==='Dubai Festival City')||V2MT0[0];
  return v2c('Blue Line · 2029',`<div class="v2atl ck" ${v2a('blue','The Blue Line: when it opens and where')}><b>${open?'Open':cu(daysTo(2029,9,9))}</b><span>${open?'since 9 Sep 2029':'days to opening'}</span><small>9 Sep 2029 · RTA · 30 km, 14 stations</small></div><div class="v2rl">`+
    v2r('blue','Nearest station','Dubai Festival City',f[3]?`${v2walk(f)} · ${fmD(f[3])} along the streets`:fmD(f[4]))+
    v2r('blue','Creek Harbour station','Emaar Properties','74 m, by SOM · the world\'s tallest metro station')+
    v2r('blue','Across the Creek','1.3 km viaduct','to Creek station · Green Line')+
    v2add('Homes within 800 m','DLD')+v2add('Prices near new stations','DLD sales')+`</div>`);
}
function v2Airports(){
  return v2c('Airports',`<div class="v2rl">`+v2r('p:dxb','DXB · Dubai International',fmD(PI.dxb.d),`${fmB(PI.dxb.b)} · 10–18 min by car`)+
    v2r('dxb2025','DXB passengers, 2025',v2mv('dxb2025'),'the busiest year in its history')+
    v2r('runway','The runway line',v2mv('runway'),'approaches fly along it; 4503 sits to the side')+
    (PI.dwc&&PI.dwc.d!=null?v2r('p:dwc','DWC · Al Maktoum',fmD(PI.dwc.d),'40–50 min by car'):'')+`</div>`);
}
// Living: schools, health, daily life, the community
function v2Schools(){
  const L=v2Near(0,4,3000),c=FLREADY?flCount():null,n=c?c[0]:V2AR0.sch3;
  return v2c('Schools · 3 km',`<div class="v2atl ck" ${v2a('sisd','Schools near 4503')}><b>${n}</b><span>schools</span><small>within 3 km of 4503 · OpenStreetMap</small></div><div class="v2rl">`+
    L.map(p=>v2r('v2sc_life',esc(p.n||'A school'),`${xmDrive(p.d)} min by car`,`${fmD(p.d)} · ${xmWalk(p.d)} min on foot`)).join('')+v2add('Ratings and fees','KHDA')+`</div>`);
}
function v2Health(){
  const L=v2Near(1,3,3000),c=FLREADY?flCount():null,n=c?c[1]:L.length;
  return v2c('Health · 3 km',`<div class="v2rl">`+v2r('mediM','Clinics and hospitals',String(n),'within 3 km · OpenStreetMap')+
    L.map(p=>v2r('v2sc_life',esc(p.n||'A clinic'),`${xmDrive(p.d)} min by car`,fmD(p.d))).join('')+v2add('Ratings and specialities','DHA')+`</div>`);
}
function v2Daily(){
  const c=FLREADY?flCount():null,K=[[2,'Parks','parks'],[3,'Shops','v2sc_life'],[4,'Mosques','v2sc_life'],[5,'Sport','v2sc_life']];
  return v2c('Daily life · 1.5 km',`<p class="v2s">How many, and the nearest on foot: straight line × 1.3 at 80 m a minute</p><div class="v2rl">`+
    K.map(([k,n,m])=>{const p=v2Near(k,1)[0],cn=c?c[k]:(V2AR0.n[k]||0);return v2r(m,`${n} · ${cn}`,p?`${xmWalk(p.d)} min on foot`:'none near',p?`${esc(p.n||'unnamed')} · ${fmD(p.d)}`:'')}).join('')+`</div>`);
}
function v2Community(){
  return v2c('The community',`<div class="v2rl">${v2r('cw2Dev','Master plan','Dubai Creek Harbour','Emaar · The Lagoons')}${v2r('parks','Parks and open space',v2mv('parks'),'Creek Harbour')}${v2r('cw2Amen','In the tower',v2mv('cw2Amen'))}`+
    v2add('Who lives here','DLD ownership (Cfile)')+v2add('Noise and safety','Dubai Municipality')+`</div>`);
}
// Light & air: the sun against the standard, the view, the air now
function v2SunStd4503(){
  const me=v2Units().find(u=>u.no==='03'),lv=me.h21>=4?'high':me.h21>=3?'medium':me.h21>=1.5?'meets the minimum':'below the minimum';
  return v2c('Sun by the standard · 4503 <span class="v2calc">calculated</span>',`<div class="v2atl ck" ${v2a('v2u03','Sun on the glass: how it is worked out')}><b>${me.h21.toFixed(1)}</b><span>h of sun · 21 March</span><small>${lv} · the standard asks 1.5 h; 3 h medium, 4 h high (BRE 209, EN 17037)</small></div><div class="v2rl">`+
    v2r('v2u03','Summer afternoon sun',`${me.E.toFixed(1)} kWh/m²`,`on a summer day · west glass gets ${me.W.toFixed(1)} · less is cooler`)+
    v2r('v2u03','Sun, both ways',`${me.sun.toFixed(1)} / 10`,'enough sun, less the summer heat')+
    v2r('h45Face','Glass faces','south-west · north-west','a corner home on level 45')+`</div>`);
}
function v2Air(){
  const w=S.wx,se=S.sea;
  return v2c('Air · now <span class="v2calc">live</span>',`<div class="v2rl">`+
    (w?v2r('wx','Wind',`${Math.round(w.ws)} km/h ${card(w.wd)}`,`from ${Math.round(w.wd)}° · Open-Meteo`)+v2r('wx','Temperature',`${w.t.toFixed(0)}°C`,`feels ${w.f.toFixed(0)}°C · humidity ${Math.round(w.h)}%`):v2r('wx','Weather','loading','Open-Meteo, live'))+
    (se&&se.sst!=null?v2r('wx','The Gulf',`${se.sst.toFixed(0)}°C`,se.wh!=null?`waves ${se.wh.toFixed(1)} m`:''):'')+
    v2r('runway','Aircraft noise','beside the DXB approach',`the runway line is ${v2mv('runway')} away · estimate in X-ray`)+
    v2add('Air quality','NCM, Dubai Municipality')+`</div>`);
}
// Growth: the price trend, the supply ahead, the timing
function v2Trend(){
  const P=[];for(let t=2022;t<=2029.01;t+=.25){const c=chAt(t);if(c.v!=null)P.push([t,c.v,!!c.fut,!!c.real])}
  if(P.length<2)return '';
  const x0=2022,x1=2029,lo=Math.min(...P.map(p=>p[1])),hi=Math.max(...P.map(p=>p[1])),W=300,H=64,X=t=>((t-x0)/(x1-x0)*(W-16)+8).toFixed(1),Y=v=>(4+(1-(v-lo)/(hi-lo||1))*(H-8)).toFixed(1);
  const a=P.filter(p=>!p[2]),b=[a[a.length-1],...P.filter(p=>p[2])],pl=q=>q.map(p=>`${X(p[0])},${Y(p[1])}`).join(' '),nx=X(clamp(S.t,x0,x1));
  const svg=`<svg class="v2spk" viewBox="0 0 ${W} ${H+14}" aria-hidden="true"><polyline class="p" points="${pl(a)}"/><polyline class="f" points="${pl(b)}"/>`+
    a.filter(p=>p[3]).map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="2.6"/>`).join('')+`<line class="n" x1="${nx}" x2="${nx}" y1="0" y2="${H}"/>`+
    [2022,2024,2026,2028].map(y=>`<text x="${X(y)}" y="${H+12}">${y}</text>`).join('')+`</svg>`;
  return v2c('Price trend · Creek Harbour',`<p class="v2s">AED/ft², resale · dots published · line DEMO · dashed forecast · the blue line is the rail's date</p><div class="ck" ${v2a('dchChange','Creek Harbour prices over time')}>${svg}</div><div class="v2rl">`+
    v2r('dchChange','Since spring',v2d(MKT.m_dch[1].toFixed(1)),`Downtown ${v2d(MKT.m_dt[1].toFixed(1))} · Business Bay ${v2d(MKT.m_bb[1].toFixed(1))}`)+
    v2r('dchQ3','Resale deals · Q3 2026','294',`${v2d(-28.1)} on a year`)+v2r('dchH1','Average · H1 2026','AED 2,399/ft²')+`</div>`);
}
function v2Supply(){
  const U=FLREADY?flSu():null,by={};if(U)for(const s of U)if(s.yr>=2026&&s.yr<=2029)by[s.yr]=(by[s.yr]||0)+s.u;
  const d=[2026,2027,2028,2029].map(y=>[String(y),by[y]||0,y===2027]);
  return v2c('Supply ahead · 4 km <span class="v2demo">DEMO</span>',`<p class="v2s">Homes handing over a year on the building sites round 4503 · sites from OpenStreetMap, years and units DEMO</p>${U?v2bars(d,'v2tim','Homes handing over a year').replace(/class="v2b(?=[ "])/g,'class="v2b gr'):'<p class="v2n">Loading the sites…</p>'}<div class="v2rl">`+
    v2r('v2tim','Sites with 4503',String(FLREADY?flWin():0),'handing over within 6 months of Dec 2027')+
    v2r('v2tim','Handovers against sales',`${supRatio(S.t).toFixed(1)}×`,'what the district sells in a year · 2.5× scores 0')+`</div>`);
}
// Home: your floor, your view, the distances from 4503
function v2Dist(){
  const ids=[['burj','Burj Khalifa'],['m_dt','Downtown'],['difc','DIFC'],['frame','Dubai Frame'],['dxb','DXB airport'],['rak','Ras Al Khor'],['creek','Dubai Creek'],['sea','The Gulf']];
  return v2c('Distances from 4503',`<p class="v2s">As the crow flies from level 45, with the bearing</p><div class="v2rl">`+
    ids.map(([id,n])=>{const q=PI[id];return q&&q.d!=null?`<div class="v2r ck" ${v2a('p:'+id)}><span>${esc(n)}</span><b>${fmD(q.d)}${q.ax?' ≈':''}</b><small>${fmB(q.b)}</small></div>`:''}).join('')+`</div>`);
}
// Gravity: where money is moving in Dubai (the districts, gdx.js), then the island's projects (engine.js); 4503's tower always in the list
function v2Gravity(){
  const R=engGravity(),hm=R.find(x=>x.n==='Creek Waters 2'),L=R.slice(0,3);if(!L.includes(hm))L.push(hm);
  // the districts for the year on the time bar (Gravity over the years); rows as [area, name, deals that year, deals on its share, share change]
  const yr=gvYear(),Dd=DXB.d.map(r=>{const f=gdxFlow(r,yr);return [r[0],r[1],f.tc,f.ex,f.sg,f.k]}).filter(r=>r[5]),inn=Dd.slice().sort((a,b)=>b[3]-a[3]).slice(0,5),out=Dd.slice().sort((a,b)=>a[3]-b[3]).slice(0,3),pc=v=>v==null?'':`${v>=0?'+':'−'}${Math.round(Math.abs(v)*100)}%`;
  const row=(r,up)=>`<div class="ck${up?'':' dn'}" data-gdxd="${esc(r[0])}" role="button" tabindex="0" aria-label="${esc(r[1])} on the Gravity map"><em>${up?'▲':'▼'}</em><span>${esc(r[1])}<small>${fmI(r[2])} deals ${yr===2026?`to ${DXB.asof}`:`in ${yr}`} · ${r[3]>=0?'+':'−'}${fmI(Math.abs(r[3]))} on its share</small></span><i><b style="width:${Math.round(Math.min(1,Math.sqrt(Math.abs(r[3])/Math.max(1,Math.abs((up?inn:out)[0][3]))))*100)}%"></b></i><strong>${pc(r[4])}</strong></div>`;
  return v2c(`Gravity · where money is going${yr===2026?'':` · ${yr}`} <span class="v2calc">calculated</span>`,`<p class="v2s">Each district's share of Dubai's deals, ${gvYrS(yr)} (DLD). Tap one to find it on the map.${yr===2026?' Move the time bar to see 2019 to 2025.':''}</p>`+
    `<p class="v2gh">Moving in</p><div class="v2gl">${inn.map(r=>row(r,1)).join('')}</div><p class="v2gh">Moving out</p><div class="v2gl">${out.map(r=>row(r,0)).join('')}</div>`+
    `<p class="v2gh">Creek Island · the projects</p><div class="v2gl">`+
    L.map(x=>{const i=CI.p.findIndex(y=>y[0]===x.n),h=x.n==='Creek Waters 2';return `<div class="ck${h?' hi':''}" ${v2a('gv'+i,`Gravity of ${x.n}`)}><em>${x.rk}</em><span>${esc(CISN[x.n]||x.n)}${h?' · 4503':''}<small>${esc(gvWhy(x))}</small></span><i><b style="width:${Math.round((x.g.v0||0)*10)}%"></b></i><strong>${engFmt(x.g)}</strong></div>`}).join('')+
    `</div><p class="v2n">Districts: the engine's DLD data to ${DXB.asof}, so their predictions carry low confidence. Projects: confidence ${hm.g.conf}%, ${hm.g.n} of ${hm.g.N} signals.</p>`);
}
// each lens's cards: [left column, right column] (the right one opens with what was tapped and home 4503)
function v2LensCards(L,j){
  const sc=()=>v2Scores(j);
  if(L==='access')return [v2Getting()+v2BlueCard(),v2Metro()+v2Airports()];
  if(L==='living')return [v2Schools()+v2Health()+v2Daily()+sc(),v2Around().h+v2Community()];
  if(L==='light')return [v2SunStd4503()+v2Sun(j,'Sun and light today')+v2Floor(),v2View()+v2Air()];
  if(L==='growth')return [v2Gravity()+v2Trend()+sc(),v2Supply()+v2Timing()+v2Constr()];
  return [v2Where()+v2MatchCard()+v2Verdict()+sc(),v2Dist()+v2Cash()+v2Yield()+v2Layout()];
}
// each lens's four numbers
function v2KpL(L){
  const k=(l,v,s,m,cls)=>`<div class="v2k ck${cls?' '+cls:''}" ${v2a(m)}><p>${l}</p><b>${v}</b><span>${s}</span>${RI}</div>`;
  const blue=k('Blue Line opens in',S.t>=BLUE?'Open':`${cu(daysTo(2029,9,9))}<small> days</small>`,'9 Sep 2029 · RTA','blue','acc');
  if(L==='access'){const f=v2MetroRows().find(r=>r[0]==='Dubai Festival City')||V2MT0[0];
    return k('Metro on foot',f[3]?`${Math.max(1,Math.round(f[3]/80))}<small> min</small>`:fmD(f[4]),'Festival City station','blue')+blue+
      k('DXB airport',`10<small>–18 min</small>`,`by car · ${fmD(PI.dxb.d)}`,'drive')+k('Downtown',`15<small>–20 min</small>`,`by car · ${fmD(PI.burj.d)}`,'drive')}
  if(L==='living'){const c=FLREADY?flCount():null,cl=v2Near(1,1)[0],lf=engLife();
    return k('Schools · 3 km',String(c?c[0]:V2AR0.sch3),'OpenStreetMap','sisd')+k('Parks · 1.5 km',String(c?c[2]:V2AR0.n[2]),'OpenStreetMap','parks')+
      k('Nearest clinic',cl?`${xmDrive(cl.d)}<small> min</small>`:'—',cl?`${esc(cl.n||'a clinic')} · by car`:'','mediM')+k('Life score',lf.v==null?'—':`${engFmtH(lf)}<small> / 10</small>`,lf.v==null?'answer the 5 questions':`for this buyer · ${lf.conf}%`,'v2sc_life','life')}
  if(L==='light'){const me=v2Units().find(u=>u.no==='03'),D=day(),w=S.wx;
    return k('Sun on the glass',`${me.h21.toFixed(1)}<small> h</small>`,`21 March · ${me.h21>=4?'high':'by the standard'}`,'v2u03','sun')+k('Summer heat',`${me.E.toFixed(1)}<small> kWh/m²</small>`,`summer day · west ${me.W.toFixed(1)}`,'v2u03')+
      k('Sunset today',fmT(D.set),`${fmB(D.setAz)} · in view`,'sunT')+k('Wind now',w?`${Math.round(w.ws)}<small> km/h</small>`:'—',w?`from the ${card(w.wd)} · live`:'loading','wx')}
  if(L==='growth'&&ENG2.st!==0){const p=eng2On()&&ENG2.by[ENG2HOME]?ENG2.by[ENG2HOME].p:null,W=f=>eng2Why(ENG2HOME,f),wt=ENG2.st===1?'loading':'could not load';
    if(!p)return k('Forward · 4503\'s tower','—',wt,W('forward_score'))+k('Expected vs its area','—',wt,W('forward_score'))+k('Timing','—',wt,W('timing'))+k('Its area · 12 months','—',wt,W('forward_score'));
    const vs=p.forward_vs_area_pct,at=p.area_trend_12m_pct,c=Math.round(p.forward_conf_pct||0),sg=v=>v>0?'+':v<0?'−':'±';
    return k('Forward · 4503\'s tower',`${p.forward_score!=null?(+p.forward_score).toFixed(1):'—'}<small> / 10</small>`,`${c}%${c<40?' · '+eng2Lab(c):''}`,W('forward_score'),'gvk')+
      k('Expected vs its area',vs!=null?`${sg(vs)}${Math.abs(vs).toFixed(1)}<small> pts</small>`:'—',`likely ${eng2Pt(p.forward_low_pct)} to ${eng2Pt(p.forward_high_pct)}`,W('forward_score'))+
      k('Timing',esc(p.timing||'pending'),`${p.forward_conf_pct!=null&&p.forward_conf_pct<40?(p.forward_conf_pct<20?'pending':'low confidence'):esc(p.timing_basis||'')} · Atlas Engine`,W('timing'))+
      k('Its area · 12 months',at!=null?`${sg(at)}${Math.abs(at)}<small>%</small>`:'—',`to ${eng2Date()} · DLD`,W('forward_score'))}
  if(L==='growth'){const T=v2Time(),U=FLREADY?flSu():null,u=U?U.filter(s=>s.yr===2027||s.yr===2028).reduce((a,s)=>a+s.u,0):null,ch=MKT.m_dch[1];
    return k('Creek Harbour',`${ch<0?'−':'+'}${Math.abs(ch)}<small>%</small>`,'since spring · resale','dchChange')+(ENG2.st!==0?(()=>{const p=eng2On()&&ENG2.by[ENG2HOME]?ENG2.by[ENG2HOME].p:null;return k('Timing',p?esc(p.timing||'pending'):'—',p?`${esc(p.timing_basis||'')} · Atlas Engine`:ENG2.st===1?'loading':'could not load',eng2Why(ENG2HOME,'timing'))})():T?k('Timing · DEMO',T.lab,`${T.s.toFixed(1)} / 10 · ${T.phase}`,'v2tim'):'')+
      (()=>{const g=engGravity().find(x=>x.n==='Creek Waters 2');return k('Gravity · 4503\'s tower',`${engFmtH(g.g)}<small> / 10</small>`,`${g.rk} of 22 on the island`,'v2sc_gravity','gvk')})()+blue}
  const M=v2Money(),Mt=v2Match(),me=v2Units().find(u=>u.no==='03');
  return k('4503 · value',`<small>AED </small>${(H45V/1e6).toFixed(2)}<small>M</small>`,`${fmI(H45PSF)}/ft² · 5 sales`,'h45Price','gold')+k('Gross yield',`${M.gross.toFixed(1)}<small> %</small>`,'at its value','v2m_yield')+
    (Mt?k('Buyer match',`${Math.round(Mt.mt)}<small>%</small>`,Mt.rec,'v2match'):k('Home score',`${me.q.toFixed(1)}<small> / 10</small>`,'sun, view and corner','v2u03'))+
    k('Handover','Dec 2027',`<span data-tv="hand">${TV.hand(S.t)}</span>`,'cw2Time');
}
// ---- the callouts: three numbered points that tell the stop's story (focus); every other tag steps back (context) ----
function v2FestP(){if(MT.st===2){const s=MT.sts.find(s=>s.n==='Dubai Festival City');if(s)return [s.x,s.y,s.lvl>0?s.z+10:3]}return V2FEST}
function v2CoList(j){
  const fo=flFocus(j);if(fo&&fo.length)return fo;
  if(j>=4)return [];
  if(V2.lens!=='value'){const P=FLREADY&&flPlan();return P&&(j>=2||P.city)?(flFocusFree()||[]):[]}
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
  V2.box=v2UIBoxes();V2.skip.clear();V2.taken=null;if(FLREADY)flSkipTags(j);
  const list=flying||scrubbing?[]:v2CoList(j),els=root.children,hit=b=>V2.box.some(o=>b.x<o.x+o.w+3&&b.x+b.w+3>o.x&&b.y<o.y+o.h+3&&b.y+b.h+3>o.y);
  // where each point is: on its mark's shoulder, or (off the window) waiting at the window's edge, pointing the way
  const T=[];
  for(let i=0;i<els.length;i++){
    const el=els[i],c=list[i];if(!c){el.hidden=true;continue}
    const P=c.at();let r=P&&prj(C,P),hd=null,edge=null;
    if(r&&r.front&&(c.dy||c.dx||c.dyf)){const X2=r.X+(c.dx||0),Y2=r.Y+(c.dyf?c.dyf(r.Y):c.dy||0);if(inLW(X2,Y2,14)){r.X=X2;r.Y=Y2;if(c.hb)hd={x:X2+c.hb[0]-c.hb[2],y:Y2+c.hb[1]-c.hb[2],w:2*c.hb[2],h:2*c.hb[2]}}}   // on its mark's shoulder, unless that leaves the window
    if(!r||!r.front||Math.abs(r.X)>3e4||Math.abs(r.Y)>3e4){el.hidden=true;continue}
    if(!inLW(r.X,r.Y,14)){const m=isPhone()?20:34,cx=(LW.l+LW.r)/2,cy=(LW.t+LW.b)/2,dx=r.X-cx,dy=r.Y-cy,s=Math.min(((LW.r-LW.l)/2-m)/Math.max(1e-6,Math.abs(dx)),((LW.b-LW.t)/2-m)/Math.max(1e-6,Math.abs(dy)));
      r={X:cx+dx*s,Y:cy+dy*s,front:true};edge=Math.atan2(dy,dx);hd=null}
    T.push({el,c,i,r,hd,edge});
  }
  // the numbers first, the points in the window before those at its edge; another number there leaves one out
  T.sort((a,b)=>(a.edge!=null)-(b.edge!=null));
  for(const t of T){const {el,c,i,r,hd,edge}=t;
    const key=`${i}|${c.t}|${c.s}|${c.col||''}|${c.bar??''}|${edge!=null}`;
    if(el.dataset.k!==key){el.dataset.k=key;el.className='v2cl'+(c.gold?' gold':'')+(c.col?' cc':'')+(c.fl?' fl':'')+(edge!=null?' edge':'');el.style.setProperty('--cc',c.col||'');el._w=-1;
      el.innerHTML=`<span class="v2cb" aria-hidden="true">${i+1}<i class="v2ea"></i></span><button type="button" class="v2cx" ${c.fc!=null?`data-flcard="${c.fc}"`:c.m&&c.m.startsWith('p:')?Pp(c.m.slice(2)):Mm(c.m)}><b>${c.t}</b><span>${c.s}</span>${c.bar!=null?`<i class="v2mb" aria-hidden="true"><i style="width:${Math.min(15,c.bar)*6}px"></i></i>`:''}</button>`}
    if(edge!=null)el.style.setProperty('--ea',edge.toFixed(2)+'rad');
    if(el.hidden){el.hidden=false;el._w=-1}
    const cb=el.firstChild,cx=el.lastChild;
    if(el._w<0){cx.hidden=false;el._w=cx.offsetWidth;el._h=cx.offsetHeight}   // 0 on a phone: there the number stands alone
    const bh=c.fl?9.5:12,nb={x:r.X-bh-1,y:r.Y-bh-1,w:2*bh+2,h:2*bh+2};t.bh=bh;
    if(hit(nb)){el.hidden=true;t.out=1;if(hd)V2.box.push(hd);continue}
    cb.style.transform=`translate(${(r.X-bh).toFixed(1)}px,${(r.Y-bh).toFixed(1)}px)`;V2.box.push(nb);if(hd)V2.box.push(hd);if(c.skip)V2.skip.add(c.skip);
  }
  // then the boxes, clear of every number: right, left, above, below, then a little up or down; none free, the number alone
  for(const t of T){if(t.out)continue;const {el,r,bh}=t,cx=el.lastChild,w=el._w,h=el._h;
    if(!w){cx.hidden=true;continue}
    let ok=false;
    for(const [sd,dy] of [['r',0],['l',0],['a',0],['b',0],['r',-20],['r',20],['l',-20],['l',20],['r',-40],['r',40],['l',-40],['l',40],['a',-24],['b',24]]){
      const g=bh+5,x=sd==='r'?r.X+g:sd==='l'?r.X-g-w:clamp(r.X-w/2,LW.l+6,LW.r-6-w),y=sd==='a'?r.Y-g-h+dy:sd==='b'?r.Y+g+dy:r.Y-bh-1+dy,b={x,y,w,h};
      if(x<LW.l+6||x+w>LW.r-6||y<LW.t+4||y+h>LW.b-4||hit(b))continue;
      cx.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;V2.box.push(b);ok=true;break}
    cx.hidden=!ok;
  }
}
function v2Story(j){
  return v2CoList(j).map((c,i)=>`<div class="ck" ${v2a(c.m)}><span class="v2cb${c.gold?' gold':''}"${c.col?` style="background:${c.col};color:#071019"`:''} aria-hidden="true">${i+1}</span><span>${c.t}<small>${c.s}</small></span></div>`).join('');
}
// the time rail moved: the home's progress ring follows it
function v2Tv(){
  if(!v2On())return;const c=$('#v2hr');if(!c)return;
  const p=S.t>=HANDOVER?100:cw2Prog(S.t),cf=2*Math.PI*35;c.setAttribute('stroke-dasharray',`${(p/100*cf).toFixed(1)} ${cf.toFixed(1)}`);
  const key=`${S.t>=BLUE}|${p}|${Math.floor(S.t*4)}`;if(V2.tk!==key){const first=V2.tk==null;V2.tk=key;if(!first)v2Render(shownL,false)}
}

// ---- the map tools (Raed, 4 Dec: "bring back the map square in the corner, add zoom, zoom out, camera tilt, 3D, hand, rotate camera,
// and more"): the old lens's radar is back at the picture's bottom-left; the tool bar sits on the picture's right edge.
// X-ray and Bones: every tool moves the free camera (xmap.js xfTo). Real is the film's fixed flight (Raed: "zoom only in Real"):
// + / - fly a layer in or out, 4503 flies home, measure works; the camera tools are greyed and say where they work.
const NVI={in:'<path d="M12 5v14M5 12h14"/>',out:'<path d="M5 12h14"/>',
  tup:'<path d="M4 19h16M7 14l5-5 5 5"/>',tdn:'<path d="M4 19h16M7 9l5 5 5-5"/>',
  rl:'<path d="M3 4v6h6"/><path d="M3.5 15a9 9 0 1 0 2.1-9.4L3 10"/>',rr:'<path d="M21 4v6h-6"/><path d="M20.5 15a9 9 0 1 1-2.1-9.4L21 10"/>',
  hand:'<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12"/><path d="M11 11.5V5a1.5 1.5 0 0 1 3 0v6.5"/><path d="M14 11.5V6.5a1.5 1.5 0 0 1 3 0V14"/><path d="M8 12.5a1.5 1.5 0 0 0-3 0V15a6 6 0 0 0 6 6h1.5a5.5 5.5 0 0 0 5.5-5.5V14"/>',
  rot:'<path d="M12 7C7 7 3 8.8 3 11.5c0 2.2 3 4 7 4.4"/><path d="M14 13l-3 3 3 3"/><path d="M17 15.4c2.4-.7 4-2.1 4-3.9 0-1.6-1.3-3-3.5-3.8"/>',
  home:'<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>',back:'<path d="M9 14l-5-5 5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  focus:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  meas:'<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',spin:'<circle cx="12" cy="12" r="2"/><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M18 2v4.5h-4.5"/>'};
const NVHOME=Math.max(0,L.findIndex(l=>l.id==='home-4503'));
const NVCAM=['north','tup','tdn','rl','rr','d2','d3','dim','hand','rot','back','spin'];   // the tools that need the free camera
function v2NavInit(){
  const app=$('#app'),b=(k,t,cls,inner)=>`<button type="button" data-nv="${k}" title="${t}" aria-label="${t}"${cls?` class="${cls}"`:''}>${inner||`<svg viewBox="0 0 24 24" aria-hidden="true">${NVI[k]}</svg>`}</button>`;
  const nv=v2el('div','v2nav','',
    `<button type="button" data-nv="north" class="nvc" title="Compass: turn north up" aria-label="Compass: turn north up"><svg viewBox="-20 -20 40 40" aria-hidden="true"><circle class="r" r="18"/><g id="v2nvn"><path class="n" d="M0-14 4.2 0h-8.4z"/><path class="s" d="M0 14 4.2 0h-8.4z"/></g><circle class="c" r="2"/></svg><span id="v2nvr"><b>---°</b><small>--</small></span></button>`+
    b('in','Zoom in')+b('out','Zoom out')+b('tup','Tilt toward the horizon','nvd')+b('tdn','Tilt down to the ground','nvd')+
    b('rl','Turn left 15°','nvd')+b('rr','Turn right 15°','nvd')+b('d2','2D: look straight down','nvt','2D')+b('d3','3D: look across','nvt','3D')+b('dim','2D: look straight down','nvt nvp','2D')+
    b('hand','Hand: drag moves the map','nvd')+b('rot','Rotate: drag turns the camera','nvd')+b('home','Back to 4503')+b('back','Back to the stop','nvd')+
    b('meas','Measure a distance','nvd')+b('spin','Spin round the view','nvd')+
    b('focus','Focus: fold both columns, the map takes the screen','nvf',`<svg viewBox="0 0 24 24" aria-hidden="true">${NVI.focus}</svg><span>Focus</span>`)+
    // the level scale: City, District, Project on the live map (the case study goes on down to the home)
    `<div class="nvl" role="group" aria-label="Level">${[[0,'City','Dubai'],[1,'District','Creek Harbour'],[2,'Project','Creek Waters 2']].map(([j,t,n])=>`<button type="button" data-nvl="${j}" title="${t}: ${n}" aria-label="${t}: ${n}"><i aria-hidden="true"></i><span data-s="${t.slice(0,4)}">${t}</span></button>`).join('')}</div>`+
    b('case','Case study tour: the film down to home 4503','nvf nvcs',`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg><span>Case study</span>`));
  nv.setAttribute('role','toolbar');nv.setAttribute('aria-label','Map tools');app.append(nv);
  const h=v2el('div','v2nvh','',`<p>Turn, tilt and move the camera freely on the live map, in X-ray or Bones. The case study is a film: its camera follows the flight, and zoom flies it in and out. Gravity stays flat: drag to move, pinch or + and − to zoom.</p><div>${v2btn('data-v2mood="xray"','X-ray')}${v2btn('data-v2mood="bones"','Bones')}</div>`);
  h.hidden=true;h.setAttribute('role','note');app.append(h);
  // while the case study plays: what it is, and the way back to the map
  const cs=v2el('div','v2case','',`<span><b>Case study</b> Creek Waters 2 · home 4503 · the film</span><button type="button" data-nv="case">Back to the map</button>`);
  cs.hidden=true;cs.setAttribute('role','status');stage.append(cs);
  // phone: the level scale and the case study sit on the map's top edge (the tool bar keeps the camera tools)
  const lv=v2el('div','v2lvl','',[[0,'City'],[1,'District'],[2,'Project']].map(([j,t])=>`<button type="button" data-nvl="${j}" aria-label="${t}">${t}</button>`).join('')+
    `<button type="button" data-nv="case" class="lvcs" aria-label="Case study tour: the film down to home 4503"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>Case</button>`);
  lv.setAttribute('role','group');lv.setAttribute('aria-label','Level');stage.append(lv);
  const mr=v2el('div','v2mr');mr.hidden=true;mr.setAttribute('aria-live','polite');mr.append(measR);app.append(mr);   // the measure readout, out of the old layers panel
}
const v2NavMode=()=>GV&&GV.ph?'gravity':bnOn()?'bones':XR.want?'xray':'real';   // Gravity's tools until the camera is back down
function v2NavHint(on){const h=$('#v2nvh');if(!h)return;h.hidden=!on;V2.nvh=on;clearTimeout(V2.nvhT);if(on)V2.nvhT=setTimeout(()=>v2NavHint(false),6000)}
function v2NavDo(k){
  if(k==='case'){caseTour();V2.nvk='';v2Nav(S.cam);return}
  if(typeof gdxNav==='function'&&gdxNav(k))return;   // the Gravity map takes + / - / home while it is open
  if(mapNav()&&k!=='focus'&&k!=='meas'&&liveNavDo(k)){V2.nvk='';v2Nav(S.cam);return}   // the live map: Mapbox's own camera
  const m=v2NavMode(),free=m!=='real',D=15*D2R;
  if(k==='in'||k==='out'){
    if(free){if(xfLive())xfTo(c=>({d:c.d*(k==='in'?.6:1/.6)}));}
    else{stopTour();go(base()+(k==='in'?1:-1))}
  }else if(k==='home'){stopTour();go(NVHOME)}
  else if(k==='focus')v2Focus();
  else if(k==='meas')measToggle();
  else if(!free)v2NavHint(true);
  else if(k==='hand'||k==='rot')XF.tool=k;
  else if(k==='back'){if(XF.C&&!XF.anim)xfBack(cur)}
  else if(xfLive()){
    if(k==='north')xfTo(c=>{let d=(HROT-90)*D2R-c.az;d=Math.atan2(Math.sin(d),Math.cos(d));return {az:c.az+d}},650);
    else if(k==='tup')xfTo(c=>({el:c.el-.14}));
    else if(k==='tdn')xfTo(c=>({el:c.el+.14}));
    else if(k==='rl')xfTo(c=>({az:c.az+D}));
    else if(k==='rr')xfTo(c=>({az:c.az-D}));
    else if(k==='d2')xfTo(()=>({el:1.45}),650);
    else if(k==='d3')xfTo(()=>({el:.6}),650);
    else if(k==='dim')xfTo(c=>({el:c.el>1.25?.6:1.45}),650);   // the phone's one 2D / 3D button
    else if(k==='spin'){XF.spin=!XF.spin;if(XF.spin)xfStart()}
  }
  V2.nvk='';v2Nav(S.cam);
}
// every frame the lens draws: the compass needle, and which tools work now
function v2Nav(C){
  if(!v2On()||!C)return;const nv=$('#v2nav');if(!nv)return;
  const hd=norm(C.hd);
  if(V2.nvhd==null||Math.abs(hd-V2.nvhd)>.25){V2.nvhd=hd;$('#v2nvn').setAttribute('transform',`rotate(${(-hd).toFixed(1)})`);$('#v2nvr').innerHTML=`<b>${Math.round(hd)%360}°</b><small>${card(hd)}</small>`}
  const m=v2NavMode(),gv=m==='gravity',free=m!=='real'&&!gv,lv=free&&xfLive(),j=base(),el=XF.C?XF.el:Math.asin(clamp(C.M[8],-1,1)),two=el>1.25;
  // Gravity: zoom, all of Dubai (the compass), 4503's island (the house), 2D held, focus; the camera's other tools stay with X-ray and Bones
  const g0=GV||{},gF=g0.fit,gin=gv&&(g0.ph!=='on'||!gF||g0.d<=gF.d/59.5),gout=gv&&(g0.ph!=='on'||!gF||g0.d>=gF.d/.705);
  const mp=mapNav(),mz=mp?LIVE.map.getZoom():0,m2=mp&&LIVE.map.getPitch()<20;
  const fo=v2Focused(),key=[m,lv,j,!!XF.C,XF.tool,!!XF.spin,two,!!S.meas.on,fo,gin,gout,g0.ph,mp,mp&&LIVE.off,mp&&Math.round(mz*2),m2,LIVE.spin,CASE.on,cur].join('|');if(V2.nvk===key)return;V2.nvk=key;
  nv.dataset.mode=mp?'map':m;
  for(const b of document.querySelectorAll('[data-nvl]')){const k=+b.dataset.nvl;b.setAttribute('aria-pressed',String(!CASE.on&&k===Math.min(j,LTOP)&&j<=LTOP));b.classList.toggle('off',gv)}
  {const lv=$('#v2lvl');if(lv)lv.hidden=gv||CASE.on}
  if(mp){   // the live map: every camera tool works (drag moves, right-drag or two fingers turn and tilt; Hand and Rotate stay with X-ray and Bones)
    for(const bt of nv.querySelectorAll('[data-nv]')){const k=bt.dataset.nv;
      bt.classList.toggle('nvx',k==='hand'||k==='rot');
      const off=k==='in'?mz>=19.9:k==='out'?mz<=8.1:k==='back'?!LIVE.off:false;
      bt.classList.toggle('off',off);bt.setAttribute('aria-disabled',off?'true':'false');
      if(k==='north'&&bt.title!=='Compass: turn north up'){bt.title='Compass: turn north up';bt.setAttribute('aria-label',bt.title)}
      if(k==='home'){const t='Re-centre: back to this level';if(bt.title!==t){bt.title=t;bt.setAttribute('aria-label',t)}}
      const pr=k==='d2'?m2:k==='d3'?!m2:k==='spin'?!!LIVE.spin:k==='meas'?!!S.meas.on:k==='focus'?fo:k==='case'?CASE.on:null;
      if(pr==null)bt.removeAttribute('aria-pressed');else bt.setAttribute('aria-pressed',pr?'true':'false');
      if(k==='dim'){const t=m2?'3D':'2D';if(bt.textContent!==t){const l=t==='2D'?'2D: look straight down':'3D: look across';bt.textContent=t;bt.title=l;bt.setAttribute('aria-label',l)}}}
    const mr=$('#v2mr');if(mr)mr.hidden=!S.meas.on;return;
  }
  nv.dataset.mode=m;
  {const hb=nv.querySelector('[data-nv="home"]');if(hb&&hb.title!=='Back to 4503'){hb.title='Back to 4503';hb.setAttribute('aria-label',hb.title)}}
  for(const bt of nv.querySelectorAll('[data-nv]')){const k=bt.dataset.nv,cam=NVCAM.includes(k);
    // Real shows only what works there: zoom, 4503, measure, focus; the compass stays as a reading (a tap says where the camera tools are)
    bt.classList.toggle('nvx',gv?(cam&&k!=='north'&&k!=='d2'&&k!=='dim')||k==='meas':!free&&cam&&k!=='north');
    const off=gv?(k==='in'?gin:k==='out'?gout:g0.ph!=='on'&&k!=='focus'):cam?(free&&(!lv||(k==='back'&&!XF.C))):(k==='in'||k==='out')?(free?!lv:(k==='in'?j>=TOP:j<=0)):false;
    bt.classList.toggle('off',off);bt.setAttribute('aria-disabled',off?'true':'false');
    if(k==='north'){const t=gv?'All of Dubai':'Compass: turn north up';if(bt.title!==t){bt.title=t;bt.setAttribute('aria-label',t)}}
    const pr=gv&&(k==='d2'||k==='dim')?true:k==='hand'?free&&XF.tool!=='rot':k==='rot'?free&&XF.tool==='rot':k==='d2'?free&&two:k==='d3'?free&&!two:k==='spin'?!!XF.spin:k==='meas'?!!S.meas.on:k==='focus'?fo:null;
    if(pr==null)bt.removeAttribute('aria-pressed');else bt.setAttribute('aria-pressed',pr?'true':'false');
    if(k==='dim'){const t=gv?'2D':free&&two?'3D':'2D';if(bt.textContent!==t){const l=t==='2D'?'2D: look straight down':'3D: look across';bt.textContent=t;bt.title=l;bt.setAttribute('aria-label',l)}}}
  const mr=$('#v2mr');if(mr)mr.hidden=!S.meas.on;
}
// what the corner map and the tool bar cover on the picture: the callouts, the tags and the buyer's marks keep clear of it
function v2UIBoxes(){
  if(!v2On())return [];const s=stage.getBoundingClientRect(),o=[];
  for(const id of isPhone()?['v2nav']:['radar','v2nav']){const e=document.getElementById(id);if(!e)continue;const r=e.getBoundingClientRect();if(r.width&&r.height)o.push({x:r.left-s.left-4,y:r.top-s.top-4,w:r.width+8,h:r.height+8})}
  return o;
}

// ---- folding cards (Raed, 4 Dec: "keep the cards, smarter navigation"): a card's title folds it to two lines, the title and its
// key number; the choice is remembered. A tap on a story point or a map tag opens its card in the column and lights it.
function v2Fold(sec,fold){
  if(!sec)return;const k=sec.dataset.k;if(fold==null)fold=!sec.classList.contains('fold');
  sec.classList.toggle('fold',fold);const b=sec.querySelector('.v2fb');if(b)b.setAttribute('aria-expanded',fold?'false':'true');
  if(fold)V2.fold.add(k);else V2.fold.delete(k);try{localStorage.setItem('atlasLens.fold',JSON.stringify([...V2.fold]))}catch(e){}
  if(fold){const sm=sec.querySelector('.v2sum');if(sm&&!sm.dataset.fix&&!sm.textContent)sm.textContent=v2SumOf(sec)}
  V2.box=[];dirty=true;
}
// a card's key number, read off the card: its big number, its highlighted bar, its first tile or its first row
function v2SumOf(sec){
  const q=x=>sec.querySelector(x),t=e=>e?e.textContent.replace(/\s+/g,' ').trim():'',cut=x=>x.length>40?x.slice(0,39)+'…':x;let e;
  if(sec.classList.contains('flp')){const n=sec.querySelectorAll('.flsw[aria-pressed="true"]').length,pt=sec.querySelectorAll('.flsl>div').length;return `${n} layer${n===1?'':'s'} on${pt?` · ${pt} points`:''}`}
  if(e=q('.v2atl'))return cut([t(e.querySelector('b')),t(e.querySelector('span'))].filter(Boolean).join(' '));
  if(e=q('.v2tm'))return cut([t(e.querySelector('b')),t(e.querySelector('span'))].filter(Boolean).join(' · '));
  if(e=q('.v2bm'))return cut(t(e.querySelector('b'))+' match');
  if(e=q('.v2hs>div.hi'))return cut(`${t(e.querySelector('b'))} · ${t(e.querySelector('strong'))} / 10`);
  if(e=q('.v2vd>div.on')||q('.v2vd>div')){const sp=e.querySelector('span');return cut(`${sp&&sp.firstChild?sp.firstChild.textContent.trim():''} · ${t(e.querySelector('b'))}`)}
  if(e=q('.v2b.hi'))return cut(`${t(e.querySelector('span'))} ${t(e.querySelector('em'))}`);
  if(e=q('.v2tile'))return cut(`${t(e.querySelector('p'))} ${t(e.querySelector('b'))}`);
  if(e=q('.v2r')){const l=t(e.querySelector('span')),v=t(e.querySelector('b'));return cut(l&&v?`${l} · ${v}`:v||l)}
  return '';
}
function v2SumFill(root){if(root)for(const sm of root.querySelectorAll('.v2c.fold .v2sum:not([data-fix])'))if(!sm.textContent)sm.textContent=v2SumOf(sm.closest('.v2c'))}
// a point whose own card is not in this lens opens the nearest card that has it (4503's price → the home card)
const V2AKA={h45Price:'[data-m="cw2Ask"],[data-m="h45Home"]'};
function v2Reveal(sel,src,aka){
  const own=src&&src.closest('.v2c'),tries=[[sel,false]];if(aka)tries.push([aka,false]);tries.push([sel,true]);
  for(const [q,list] of tries)for(const id of ['v2L','v2R']){const col=$('#'+id);if(!col)continue; // a data card first; the On the map list only if nothing else has it
    for(const hit of col.querySelectorAll(q)){const sec=hit.closest('.v2c');if(!sec||sec===own||sec.classList.contains('flp')!==list)continue;
      if(document.body.classList.contains(id==='v2L'?'v2fL':'v2fR'))v2Col(id==='v2L'?'L':'R',false);
      if(sec.classList.contains('fold'))v2Fold(sec,false);
      sec.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});
      sec.classList.remove('v2hl');void sec.offsetWidth;sec.classList.add('v2hl');clearTimeout(sec._hl);sec._hl=setTimeout(()=>sec.classList.remove('v2hl'),1600);
      return true}}
  return false;
}
// ---- the columns fold away (desktop and iPad): a swipe toward the edge, or the tab on the column's edge; the tab brings it back
const v2Desk=()=>!isPhone();
function v2Col(side,fold){
  const c='v2f'+side,b=document.body;if(fold==null)fold=!b.classList.contains(c);
  b.classList.toggle(c,fold);const e=$('#v2e'+side);
  if(e){e.setAttribute('aria-expanded',fold?'false':'true');e.title=`${fold?'Open':'Fold'} ${side==='L'?'the area column':'the 4503 column'}`;e.setAttribute('aria-label',e.title)}
  try{localStorage.setItem('atlasLens.cols',(b.classList.contains('v2fL')?'L':'')+(b.classList.contains('v2fR')?'R':''))}catch(e){}
  try{measure()}catch(e){}dirty=true;
  clearTimeout(V2.colT);V2.colT=setTimeout(()=>{try{measure()}catch(e){}dirty=true},320);
}
// focus (Raed, 4 Dec: "most use is on iPad and desktop"): both columns fold, the map takes the screen; again brings them back
const v2Focused=()=>{const B=document.body.classList;return B.contains('v2fL')&&B.contains('v2fR')};
function v2Focus(on){if(!v2Desk())return;if(on==null)on=!v2Focused();v2Col('L',on);v2Col('R',on);V2.nvk=''}
// a double tap (or double click) on the film in Real toggles focus; the free camera keeps its own double tap (the live map's zoom)
function v2DblInit(){
  const ok=e=>v2On()&&v2Desk()&&v2NavMode()==='real'&&!TW.on&&!(e.target&&e.target.closest&&e.target.closest('.mk .lb,.mk .rt,#v2co,button,a,input,[role="button"],#flcard,#radar,#v2nav,#v2nvh,#v2mr'));
  const hit=e=>{const t=e.timeStamp;if(Math.abs(t-(V2.dblT||-1e9))<500)return;V2.dblT=t;v2Focus()};
  stage.addEventListener('dblclick',e=>{if(ok(e)){e.preventDefault();hit(e)}});
  let t0=0,x0=0,y0=0,st=0,sx=0,sy=0,multi=false;
  // times from the events themselves (when the finger touched), not from when a busy frame let the handler run
  stage.addEventListener('touchstart',e=>{if(e.touches.length>1){multi=true;return}multi=false;const t=e.touches[0];st=e.timeStamp;sx=t.clientX;sy=t.clientY},{passive:true});
  stage.addEventListener('touchend',e=>{
    if(multi||e.touches.length)return;const t=e.changedTouches[0],now=e.timeStamp;
    if(now-st>300||Math.hypot(t.clientX-sx,t.clientY-sy)>14){t0=0;return}   // a hold or a drag, not a tap
    if(t0&&now-t0<330&&Math.hypot(t.clientX-x0,t.clientY-y0)<44){t0=0;if(ok(e)){e.preventDefault();hit(e)}return}
    t0=now;x0=t.clientX;y0=t.clientY},{passive:false});
}
// ---- map first in liquid glass (Raed, 10 Dec): the map takes the screen; on a phone the data rides a bottom sheet ----
// The sheet is the page's own scroll: #app starts a peek above the time rail, so a drag on the sheet scrolls the page up over
// the fixed map, and a drag on the map moves the map. The grabber flips between the peek and half the screen.
const GLQ=!/[?&]classic\b/.test(location.search);
function lqInit(){
  if(!GLQ)return;document.body.classList.add('lq');
  const sh=v2el('div','v2sheet','','<button type="button" id="v2grab" aria-label="Pull up the data"><i aria-hidden="true"></i></button>');
  $('#app').prepend(sh);sh.after(v2el('div','v2band'));
  const half=()=>Math.max(0,sh.offsetTop+30-Math.round(innerHeight*.42));
  sh.querySelector('#v2grab').addEventListener('click',()=>{const h=half();scrollTo({top:scrollY<h-24?h:0,behavior:reduce?'auto':'smooth'})});
  const up=()=>{const u=isPhone()&&scrollY>24;if(u!==document.body.classList.contains('sheetup')){document.body.classList.toggle('sheetup',u);sh.querySelector('#v2grab').setAttribute('aria-label',u?'Back to the map':'Pull up the data')}};
  addEventListener('scroll',up,{passive:true});up();
}
function lqPhone(){const B=document.body.classList;return B.contains('lq')&&B.contains('lk2')&&isPhone()}   // a declaration: measure() may ask before this line runs
function v2Touch(){
  // a swipe on the four numbers changes the lens
  const swipe=(el,fn)=>{let o=null;
    el.addEventListener('touchstart',e=>{const t=e.touches[0];o=e.touches.length===1?{x:t.clientX,y:t.clientY}:null},{passive:true});
    el.addEventListener('touchend',e=>{if(!o)return;const t=e.changedTouches[0],dx=t.clientX-o.x,dy=t.clientY-o.y;o=null;if(Math.abs(dx)>56&&Math.abs(dx)>Math.abs(dy)*1.4)fn(dx)},{passive:true})};
  swipe($('#v2kp'),dx=>{if(lqPhone())return;const i=V2LENS.findIndex(l=>l[0]===V2.lens),n=V2LENS.length;v2Lens(V2LENS[(i+(dx<0?1:-1)+n)%n][0])});
  // a column swiped toward its edge folds away
  swipe($('#v2L'),dx=>{if(v2Desk()&&dx<0)v2Col('L',true)});
  swipe($('#v2R'),dx=>{if(v2Desk()&&dx>0)v2Col('R',true)});
  // a pinch on the film flies it a layer in or out, like + and − (X-ray and Bones pinch the free camera themselves)
  let pz=null;const gap=e=>{const [a,b]=e.touches;return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
  stage.addEventListener('touchstart',e=>{pz=e.touches.length===2&&v2On()&&!XR.want&&!(XR.P>0)&&!LIVE.act&&!TW.on?{d:gap(e),done:false}:null},{passive:true});
  stage.addEventListener('touchmove',e=>{if(!pz||pz.done||e.touches.length!==2)return;const k=gap(e)/pz.d;if(k>1.28||k<.78){pz.done=true;stopTour();go(base()+(k>1?1:-1))}},{passive:true});
  stage.addEventListener('touchend',e=>{if(e.touches.length<2)pz=null},{passive:true});
}

// ---- clicks and keys of the new screen (the app's own handler still does [data-i], [data-pre], [data-m] and [data-xm]) ----
// Projects: the card under the pointer is marked on the map
addEventListener('pointerover',e=>{const b=e.target.closest&&e.target.closest('#v2R .v2pi'),k=b?b.dataset.v2pi:null;if(k!==V2.phov){V2.phov=k;dirty=true}});
document.addEventListener('click',e=>{
  if(!v2On())return;
  const T=e.target,c=s=>T.closest(s);let el;
  if(V2.nvh&&!c('[data-nv]'))v2NavHint(false);
  if(el=c('.v2fb')){v2Fold(el.closest('.v2c'));return}
  // Projects: the switch, the path back up, a card (one level down where the lens has it, else the place marked on the map)
  if(el=c('[data-v2rp]')){V2.rp=el.dataset.v2rp;try{localStorage.setItem(V2RPK,V2.rp)}catch(x){}V2.psel=V2.phov=null;v2Render(shownL<0?cur:shownL,false);dirty=true;return}
  // from a map card: a Business Bay or JVC building, or a district's Forward list, opened in the Projects panel at Dubai
  if(el=c('[data-cspj],[data-gxfw]')){const cs=el.dataset.cspj,[a,key,nm]=cs?cs.split('|'):['dxf',null,el.dataset.gxfw];
    V2.rp='proj';try{localStorage.setItem(V2RPK,'proj')}catch(x){}V2.pja=a;V2.pq=nm||'';V2.pjn=30;V2.phov=null;V2.psel=key?'e:'+key:null;if(a==='dxf')eng2LoadF();else eng2LoadX(a);
    if(v2G(base())!=='city'){stopTour();go(0)}else v2Render(shownL<0?cur:shownL,false);
    setTimeout(()=>{const h=document.querySelector('#v2R .v2pj');if(h)h.scrollIntoView({block:'start'})},60);return}
  if(el=c('[data-v2pm]')){V2.pjn=(V2.pjn||30)+30;v2Render(shownL<0?cur:shownL,false);return}
  if(el=c('[data-e2nl]')){const w=el.closest('.e2nt'),ar=el.dataset.e2nl==='ar';V2.nl=ar?'ar':'en';if(!w)return;const t=w.querySelector('.e2tx'),cp=w.querySelector('[data-e2cp]');
    t.textContent=(ar?w.dataset.ar:w.dataset.en)||'';if(ar){t.lang='ar';t.dir='rtl'}else{t.removeAttribute('lang');t.removeAttribute('dir')}
    for(const b of w.querySelectorAll('[data-e2nl]'))b.setAttribute('aria-pressed',String(b===el));if(cp)cp.dataset.e2cp=V2.nl;
    for(const v of document.querySelectorAll('.e2vd[data-en]')){const t=ar&&v.dataset.ar?v.dataset.ar:v.dataset.en||v.dataset.ar;v.textContent=t;if(ar&&v.dataset.ar){v.lang='ar';v.dir='rtl'}else{v.removeAttribute('lang');v.removeAttribute('dir')}}return}
  if(el=c('[data-e2cp]')){const w=el.closest('.e2nt'),t=w?(el.dataset.e2cp==='ar'?w.dataset.ar:w.dataset.en)||'':'';
    const ok=()=>{el.textContent='Copied';setTimeout(()=>{el.textContent='Copy'},1600)},old=()=>{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;opacity:0;top:0';document.body.appendChild(a);a.select();
      try{document.execCommand('copy');ok()}catch(x){el.textContent='Select the text'}a.remove()};
    try{navigator.clipboard.writeText(t).then(ok,old)}catch(x){old()}return}
  if(el=c('[data-v2pgo]')){const t=+el.dataset.v2pgo;V2.psel=null;V2.pjp=null;V2.pja=null;if(V2.pjs==='cf')V2.pjs='fwd';if(t===cur&&!flying)v2Render(shownL<0?cur:shownL,false);else{stopTour();go(t)}dirty=true;return}
  if(el=c('[data-v2fw]')){V2.rp='proj';try{localStorage.setItem(V2RPK,'proj')}catch(x){}V2.pjp=el.dataset.v2fw;V2.psel=null;V2.phov=null;
    if(v2G(cur)!=='district'){stopTour();go(1)}else v2Render(shownL<0?cur:shownL,false);const h=document.querySelector('#v2R .v2pj');if(h&&isPhone())h.scrollIntoView({block:'start',behavior:'smooth'});dirty=true;return}
  if(el=c('[data-v2ps]')){V2.pjs=el.dataset.v2ps;v2Render(shownL<0?cur:shownL,false);return}
  if(el=c('[data-v2pf]')){const f=el.dataset.v2pf,F=V2.pjf=V2.pjf||new Set();F.has(f)?F.delete(f):F.add(f);v2Render(shownL<0?cur:shownL,false);return}
  if(el=c('[data-v2pi]')){const k=el.dataset.v2pi;
    if(el.dataset.pja){const a=el.dataset.pja;V2.pja=a;if(a==='dxf'?V2.pjs==='rat'||V2.pjs==='cs':V2.pjs==='cf')V2.pjs='fwd';V2.psel=null;V2.phov=null;V2.pq='';V2.pjn=30;if(a==='dxf')eng2LoadF();else eng2LoadX(a);
      v2Render(shownL<0?cur:shownL,false);const h=document.querySelector('#v2R .v2pj .v2pp');if(h)h.scrollIntoView({block:'nearest'});return}
    if(el.dataset.pjp){V2.pjp=el.dataset.pjp;V2.psel=null;V2.phov=null;v2Render(shownL<0?cur:shownL,false);const h=document.querySelector('#v2R .v2pj .v2pp');if(h)h.scrollIntoView({block:'nearest'})}
    else if(el.dataset.go!=null){V2.psel=null;V2.pjp=null;stopTour();go(+el.dataset.go)}
    else{V2.psel=V2.psel===k?null:k;v2Render(shownL<0?cur:shownL,false);const b=[...document.querySelectorAll('#v2R [data-v2pi]')].find(x=>x.dataset.v2pi===k);if(b)b.focus({preventScroll:true})}
    dirty=true;return}
  if(el=c('.v2edge')){v2Col(el.id.slice(-1));return}
  // quiet map: a tap on a place's dot shows its tag for a while
  if(v2On()&&(el=c('#marks .mk .rt'))){const lb=el.closest('.mk').querySelector('.lb');if(lb&&lb.dataset.id){V2.peek={id:lb.dataset.id,t:performance.now()};dirty=true;clearTimeout(V2.peekT);V2.peekT=setTimeout(()=>{dirty=true},8100)}return}
  if(v2Desk()&&(el=c('#v2co [data-m],#v2co [data-p],#marks .lb[data-id],.flsl [data-m],.flsl [data-p]'))){const m=el.dataset.m,pp=el.dataset.p||el.dataset.id,q=window.CSS.escape;try{v2Reveal(m?`[data-m="${q(m)}"]`:`[data-p="${q(pp)}"]`,el,m&&V2AKA[m])}catch(er){}}
  if(el=c('[data-islk]')){islOpen(el.dataset.islk);islSelect(null);return}
  if(el=c('[data-twk]')){const id=el.dataset.twk;islSelect(null);mapTwCard(id);return}
  if(el=c('[data-tw3d]')){const id=el.dataset.tw3d;islSelect(null);twinOpen(id);return}
  if(el=c('[data-nvl]')){const j=+el.dataset.nvl;if(CASE.on)caseEnd();stopTour();go(j);return}
  if(el=c('[data-nv]')){v2NavDo(el.dataset.nv);return}
  if(el=c('[data-v2lens]')){v2Lens(el.dataset.v2lens);return}
  if(el=c('[data-v2mood]')){v2SetMood(el.dataset.v2mood);return}
  if(el=c('[data-v2sc]')){V2.scU=el.dataset.v2sc;v2Render(shownL,false);return}
  if(c('#v2pl')){v2Menu(V2.menu==='pl'?'':'pl');return}
  if(c('#v2au')){v2Menu(V2.menu==='au'?'':'au');return}
  if(c('#v2ly')){v2Drawer('lay');return}
  if(c('#v2dat')){v2Drawer('dat');return}
  if(el=c('[data-v2hi]')){const a=el.dataset.v2hi;v2Hi(false);
    if(a==='q'){const b=[...document.querySelectorAll('[data-v2act="match"]')].find(x=>x.getClientRects().length);v2Menu('au',b||$('#v2au'))}
    if(a==='tour')tour();return}
  if(el=c('[data-v2q]')){v2Answer(el.dataset.v2q);return}
  if(el=c('[data-v2act]')){const a=el.dataset.v2act;v2Menu(a==='match'?'au':'',el);if(a==='tour')tour();return}
  if(V2.menu&&(!c('#v2pm,#v2aum')||c('[data-i],[data-pre]')))v2Menu('');
});
// the area lists' search box: the list re-renders as you type; the box keeps its focus and caret
addEventListener('input',e=>{const t=e.target;if(!t||!t.matches||!t.matches('[data-v2pq]'))return;
  V2.pq=t.value;V2.pjn=30;V2.psel=null;const a=t.selectionStart,b=t.selectionEnd;v2Render(shownL<0?cur:shownL,false);
  const q=document.querySelector('#v2R [data-v2pq]');if(q&&q!==document.activeElement){q.focus({preventScroll:true});try{q.setSelectionRange(a,b)}catch(x){}}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#v2hi')){e.stopImmediatePropagation();v2Hi(false);return}if(e.key==='Escape'&&V2.menu&&v2On()){e.stopImmediatePropagation();const k=V2.menu;v2Menu('');const a=k==='au'&&V2.qa&&V2.qa.getClientRects().length?V2.qa:$(k==='pl'?'#v2pl':'#v2au');a.focus()}},true);
// a failure here must not stop the files after this one (On the map, Gravity, the live map's moods, the layout): it is recorded instead
try{v2Init()}catch(e){(window.__lensErr=window.__lensErr||[]).push('v2Init '+String(e&&e.stack||e).slice(0,300))}
setTimeout(()=>{try{if(LK2)v3Init()}catch(e){(window.__lensErr=window.__lensErr||[]).push('v3Init '+String(e).slice(0,160))}});   // after every file has run (v3.js is the last)
if(LK2)v2HiWait();
