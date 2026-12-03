// ---------- the new screen (only with ?bones, branch layers): the command-centre layout ----------
// Raed's go on 3 Dec 2026 for the design at https://claude.ai/artifact/8EEigUpkGmAM7CVTJYfwDe: a title plate, six lens tabs
// over four number tiles, two columns of cards, and a footer with the day, the mood (Real, X-ray, Bones) and the years.
// The Value lens is built first; the other tabs say they come next. Nothing is lost: "Layers" opens the layer manager and
// "All data" the classic intel panel. Every number keeps its card with the figures and sources behind it (data-m).
// Every hook below starts by checking body.lk2, so it is safe to call from the earlier files at any time.
const V2={menu:'',j:-1,off:false};
const V2LENS=[['value','Value'],['access','Access'],['living','Living'],['light','Light & air'],['growth','Growth'],['home','Home']];
// Around you and the metro are counted from the X-ray's OpenStreetMap data once it has loaded; until then these, counted the same way
const V2AR0={n:[0,1,8,3,3,0],shop:['Spinneys',485],health:['Mediclinic',749],sch3:7};
const V2MT0=[['Dubai Festival City',[2],1,1050,612,0],['Creek',[1,2],0,0,1134,0],['Emaar Properties',[2],1,3116,2386,1]];   // name, lines, planned, walk m (0: no route), straight m, landmark
function v2On(){return document.body.classList.contains('lk2')}   // a declaration, so the hooks work before this file runs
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
  const moods=`<span class="v2ml">Mood</span>${v2btn('data-v2mood="real" aria-pressed="true" title="The photo: the film or the live map"','Real')}${v2btn('data-v2mood="xray" aria-pressed="false" title="X-ray: the city as data (X)"','X-ray')}${v2btn('data-v2mood="bones" aria-pressed="false" title="Bones: the city as a white model (B)"','Bones')}`;
  const mp=v2el('div','v2moodp','v2mood',moods);mp.setAttribute('role','group');mp.setAttribute('aria-label','Mood');top.append(mp);   // phone: in the header
  // the lens row: search, the six lenses and the number tiles, the layer and data drawers
  const sr=v2el('div','v2srch');sr.append($('#layers .srch'));app.append(sr);
  const ln=v2el('nav','v2lens','',V2LENS.map(([k,n])=>k==='value'?v2btn(`data-v2lens="${k}" aria-current="true"`,n):v2btn(`data-v2lens="${k}" disabled title="${n}: next, after the Value lens"`,n)).join(''));
  ln.setAttribute('aria-label','Lenses');app.append(ln);
  const kp=v2el('div','v2kp');kp.setAttribute('role','group');kp.setAttribute('aria-label','The lens in four numbers');app.append(kp);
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
const v2a=(m,lab)=>`${Mm(m)} role="button" tabindex="0"${lab?` aria-label="${lab}"`:''}`;
const v2d=v=>`<span class="v2dn">▼ ${typeof v==='string'?v.replace('-',''):Math.abs(v).toLocaleString('en-US')}%</span>`,v2u=v=>`<span class="v2up">▲ ${v.toLocaleString('en-US')}%</span>`;
function v2Kp(j){
  const k=(l,v,s,m,cls)=>`<div class="v2k ck${cls?' '+cls:''}" ${v2a(m)}><p>${l}</p><b>${v}</b><span>${s}</span>${RI}</div>`,bl=daysTo(2029,9,9);
  const blue=k('Blue Line opens in',`${cu(bl)}<small> days</small>`,'9 Sep 2029 · RTA','blue','gold');
  if(j===0)return k('Dubai sales 2025 · AED',`${cu(917)}<small>B</small>`,`${v2u(20)} · 270,328 deals`,'dld2025')+k('Dubai median · AED/ft²',cu(1368),'Ready apartments · Jul–Oct 2026','medianCity')+
    k('Price trend 2026',`−4.5<small>%</small>`,'ValuStrat · year on year','idx2026')+blue;
  return k('Median · AED/ft²',cu(2238),`${v2d(-6.4)} · Jul–Oct 2026`,'areaMed')+k('Gross yield',`${cu(5.56,2)}<small> %</small>`,'Resale · Q3 2026','dchQ3')+
    k('Resale deals',cu(294),`${v2d(-28.1)} · Q3 2026`,'dchQ3')+blue;
}
function v2Prices(){
  const d=[['Palm Jumeirah',2547],['Downtown',2363],['Creek Harbour',2238,1],['Business Bay',1715],['Al Jaddaf',1585]],mx=Math.max(...d.map(r=>r[1]));
  return v2c('Area prices',`<p class="v2s">Median, ready apartments · AED/ft² · Jul–Oct 2026</p><div class="v2bars ck" ${v2a('areaMed','Area prices: the figures behind them')}>${d.map(r=>`<div class="v2b${r[2]?' hi':''}"><span>${r[0]}</span><i><b data-w="${(r[1]/mx*100).toFixed(1)}"></b></i><em>${fmI(r[1])}</em></div>`).join('')}</div>`+
    `<p class="v2n ck" ${v2a('dchChange')}>Since spring: Creek Harbour ${v2d(MKT.m_dch[1].toFixed(1))} · Downtown ${v2d(MKT.m_dt[1].toFixed(1))} · Business Bay ${v2d(MKT.m_bb[1].toFixed(1))}</p>`);
}
function v2Resale(){
  const t=(l,v,ch,m)=>`<div class="v2tile ck" ${v2a(m)}><p>${l}</p><b>${v}</b>${ch}</div>`;
  return v2c('Resale · Q3 2026',`<div class="v2tiles">${t('Value','AED 780.3M',v2d(-30.4),'dchQ3')}${t('Average','2,300<small>/ft²</small>',v2d(-2.7),'dchQ3')}${t('2 BR rent','AED 139,611',v2d(-7),'dchQ3')}${t('H1 2026 average','2,399<small>/ft²</small>',v2u(5.3),'dchH1')}</div>`+
    `<p class="v2sig"><b>Signal</b> · volume down, prices softening, yield holding above 5.5%.</p>`);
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
  const a=v2Set(kp,v2Kp(j)),b=v2Set(cL,v2Prices()+v2Resale()+v2Scores()),c=v2Set(cR,v2Sel()+v2Home()+v2Around().h+v2Metro());
  v2Sub(base());$('#v2aul').textContent=`For · ${S.preset==='custom'?'Custom':(PRESETS[S.preset]||PRESETS.all).n}`;
  if(b)requestAnimationFrame(()=>cL.querySelectorAll('[data-w]').forEach(e=>{e.style.width=e.dataset.w+'%'}));
  if((anim||first)&&!reduce){if(a)countUp(kp)}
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
