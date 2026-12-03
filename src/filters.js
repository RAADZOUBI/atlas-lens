// ---------- the filters on the map: the buyer's graphic layer (Raed, 3 Dec: "oky approved 4 steps"; mockup: design canvas, page "Filters on the map") ----------
// One layer over the map in every mood (Real, X-ray, Bones), projected with the camera the tags use (render(): the film's, or the free one):
// the buyer's kinds of place lit on stems, the rest faint; walk rings of 5, 10 and 15 minutes and a 10-minute drive ring round home 4503;
// dotted routes to the nearest park (on foot) and school (by car) with their minutes; three numbered points chosen for the buyer.
// Minutes as everywhere in the lens: on foot the straight line x 1.3 at 80 m a minute, by car x 1.4 at 27 km/h (xmWalk, xmDrive).
// Places: OpenStreetMap (the X-ray's data; in Real it is fetched on its own, without building the X-ray).
var FLREADY=false;   // var: read by hooks in earlier files (render, updGeo, xmFrame, v2CoList) before this file has run
const FL={po:null,ld:0,key:'',sel:[],focus:[],g:null,gp:null,rg:[],ro:[],pins:[],ov:null,cn:null};
const FLN=['Schools','Clinics','Parks','Shops','Mosques','Sport'];
const FLOK='atlasLens.onmap';   // the switches of "On the map": changes from the buyer's own plan, kept for that set of answers
FL.ov=(()=>{try{return JSON.parse(localStorage.getItem(FLOK))}catch(e){return null}})();
const FLK=[['School','#e9eef7'],['Clinic','#f87070'],['Park','#22c58b'],['Shop','#6f97ff'],['Mosque','#d8c48c'],['Sport','#a78bfa']];
const FLI=['<path class="ics" d="M8 4.2C6.5 3.3 4.4 3.1 2.5 3.6v8.6c1.9-.5 4-.3 5.5.6 1.5-.9 3.6-1.1 5.5-.6V3.6c-1.9-.5-4-.3-5.5.6zM8 4.2v8.6"></path>',
  '<path class="icf" d="M6.6 2.5h2.8v4.1h4.1v2.8H9.4v4.1H6.6V9.4H2.5V6.6h4.1z"></path>',
  '<circle class="icf" cx="8" cy="6.5" r="4.5"></circle><path class="icf" d="M7.2 10h1.6v4.5H7.2z"></path>',
  '<path class="icf" d="M3 6h10v8H3z"></path><path class="ics" d="M5.5 6a2.5 2.5 0 0 1 5 0"></path>',
  '<path class="icf" d="M10.5 2.6A5.6 5.6 0 1 0 13.4 11 4.6 4.6 0 0 1 10.5 2.6z"></path>',
  '<path class="icf" d="M2 7h12v2H2zM1.5 5h2v6h-2zM12.5 5h2v6h-2z"></path>'];
const FLW=[5,10,15].map(t=>t*80/1.3),FLD=10*450/1.4;   // metres: the minutes back to a straight line
const flHome=()=>[PI.unit.p[0],PI.unit.p[1]];
const flSv=(t,a)=>{const e=document.createElementNS(SVGN,t);for(const k in a)e.setAttribute(k,a[k]);return e};

// the places: the X-ray's once it has them, else the same file read for the places alone
function flPlaces(){
  if(XM.st===2&&XM.po&&XM.po.length)return XM.po;
  if(FL.po)return FL.po;
  if(!FL.ld){FL.ld=1;
    fetch(XMAP_URL).then(r=>r.ok?r.json():Promise.reject(new Error('http '+r.status))).then(D=>{const nm=i=>i>=0?D.nm[i]:'';
      FL.po=D.po.map(p=>{const [x,y]=xrS(p[1],p[2]);return {c:p[0],x,y,n:nm(p[3])}});FL.key='';dirty=true;if(v2On())v2Render(shownL<0?cur:shownL,false)})
    .catch(e=>{FL.ld=-1;(window.__lensErr=window.__lensErr||[]).push('flpo '+String(e).slice(0,140))})}
  return null;
}
// what this buyer sees: the kinds lit, rings, and the order of the three points ('m' = the metro); flPlan adds the switches
function flPlan0(){
  const A=V2.af||{},use=A.use||S.buyer;if(!use)return null;
  const lit=new Set(use==='enduser'?[0,1,2]:use==='yield'?[2,3,5]:[]);
  ({kids:[0,2],teens:[0],retired:[1,4],single:[3],couple:[2,3]}[A.who]||[]).forEach(k=>lit.add(k));
  const care={school:0,health:1,park:2,shop:3,mosque:4}[A.care];if(care!=null)lit.add(care);
  const walk=use==='enduser'||use==='yield'||A.go==='foot'||A.go==='metro',drive=(use==='enduser'&&A.go!=='foot'&&A.go!=='metro')||A.go==='car';
  const base=use==='enduser'?(A.who==='retired'?[1,4,2]:A.who==='single'?[3,'m',2]:[0,2,1]):use==='yield'?['m',3,2]:[];
  const order=use==='enduser'||use==='yield'?[...new Set([...(care!=null?[care]:[]),...(A.go==='metro'?['m']:[]),...base])].slice(0,3):[];
  return {use,lit,care,walk,drive,order,key:[use,A.who,A.go,A.care].join('|')};
}
function flPlan(){
  const P=flPlan0();if(!P)return null;
  const o=FL.ov&&FL.ov.k===P.key&&FL.ov.v;if(!o||!Object.keys(o).length)return P;
  const lit=new Set(P.lit);for(let k=0;k<6;k++){const v=o['k'+k];if(v===true)lit.add(k);else if(v===false)lit.delete(k)}
  return {use:P.use,lit,care:P.care,walk:o.walk!=null?o.walk:P.walk,drive:o.drive!=null?o.drive:P.drive,
    order:P.order.filter(k=>k==='m'||lit.has(k)),key:P.key+'|'+JSON.stringify(o)};
}
// how many of each kind round home: schools and clinics to 3 km, the rest to 1.5 km
function flCount(){
  const po=flPlaces();if(!po)return null;if(FL.cn&&FL.cn.n===po.length)return FL.cn.c;
  const H=flHome(),c=[0,0,0,0,0,0];for(const p of po)if(p.c>=0&&p.c<6&&Math.hypot(p.x-H[0],p.y-H[1])<=(p.c<2?3000:1500))c[p.c]++;
  FL.cn={n:po.length,c};return c;
}
// which places to draw: lit kinds to 3 km (school, clinic) or 1.5 km (the rest), ten of each; faint ones to 1 km, six of each
function flSel(P){
  const po=flPlaces();if(!po)return null;
  const key=P.key+'|'+po.length;if(FL.key===key)return FL;
  const H=flHome(),byK=[0,1,2,3,4,5].map(()=>[]);
  for(const p of po){if(!(p.c>=0&&p.c<6))continue;const d=Math.hypot(p.x-H[0],p.y-H[1]);if(d<=(P.lit.has(p.c)?(p.c<2?3000:1500):1000))byK[p.c].push({c:p.c,x:p.x,y:p.y,n:p.n,d})}
  const fk=new Set(P.order.filter(k=>k!=='m'));FL.sel=[];
  byK.forEach((a,k)=>{a.sort((u,v)=>u.d-v.d);const on=P.lit.has(k);
    a.slice(0,on?10:6).forEach((p,i)=>FL.sel.push({p,k,on,dr:k<2,lab:on&&(fk.has(k)?i>=1&&i<3:i<2)}))});
  FL.focus=P.order.map(k=>k==='m'?{m:true}:byK[k]&&byK[k][0]?{p:byK[k][0],k,dr:k<2}:null).filter(Boolean);
  FL.sel.sort((a,b)=>(a.on-b.on)||(b.p.d-a.p.d));   // faint first, far first: the near and lit ones draw on top
  FL.key=key;return FL;
}
function flOn(){if(!FLREADY||!document.body.classList.contains('lk2'))return false;return !!flPlan()}
// the layer belongs here: at the district in every mood, where the camera looks down on the ground, and with the free camera
// of X-ray and Bones at any stop (from Creek Waters 2 on the film's camera is low: the rings would read as lines across the picture)
function flStop(j){return flOn()&&(j===1||!!XF.C)}
function flShow(j){return flStop(j)&&!flying&&!scrubbing}
// the free camera came or went (xmUI), or a switch moved: the cards follow
function flSync(){if(FLREADY&&v2On()){dirty=true;v2Render(shownL<0?cur:shownL,false)}}
// the three numbered points for this buyer (v2CoList asks first); null keeps the stop's own story
function flFocus(j){return FLREADY&&flShow(j)?flFocusList():null}
function flFocusList(){
  const P=flPlan(),F=P&&flSel(P);if(!F||!F.focus.length)return null;
  return F.focus.map(f=>{
    if(f.m){const r=v2MetroRows().find(x=>x[0]==='Dubai Festival City')||V2MT0[0],w=r[3]?`${Math.max(1,Math.round(r[3]/80))} min on foot`:fmD(r[4]);
      return {at:v2FestP,col:'#6f9cf0',t:'Metro · Festival City',s:`${w} · Blue Line opens 9 Sep 2029`,m:'blue',skip:'st:Dubai Festival City'}}
    const p=f.p,mn=f.dr?xmDrive(p.d):xmWalk(p.d),how=f.dr?'by car':'on foot';
    return {at:()=>[p.x,p.y,0],dy:-28,col:FLK[f.k][1],t:f.k===0?`School run · ${mn} min ${how}`:`${FLK[f.k][0]} · ${mn} min ${how}`,s:`${p.n||'Unnamed '+FLK[f.k][0].toLowerCase()} · ${fmD(p.d)}`,m:'v2sc_life'};
  });
}
// a ring on the ground round home, and a straight line on the ground, as screen paths
function flCircle(C,H,r){
  let d='',pen=false,best=null,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(let k=0;k<=96;k++){const a=k/96*2*Math.PI,q=prj(C,[H[0]+r*Math.sin(a),H[1]+r*Math.cos(a),0]);
    if(!q.front||Math.abs(q.X)>3e4||Math.abs(q.Y)>3e4){pen=false;continue}
    x0=Math.min(x0,q.X);x1=Math.max(x1,q.X);y0=Math.min(y0,q.Y);y1=Math.max(y1,q.Y);
    d+=(pen?'L':'M')+q.X.toFixed(1)+' '+q.Y.toFixed(1);pen=true;if(inLW(q.X,q.Y,24)&&q.X<LW.r-130&&(!best||q.Y>best[1]))best=[q.X,q.Y]}
  return {d,best,flat:x1>x0&&(y1-y0)<(x1-x0)/12};
}
function flLine(C,A,B){
  let d='',pen=false,mid=null;const n=24;
  for(let k=0;k<=n;k++){const t=k/n,q=prj(C,[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,0]);if(!q.front){pen=false;continue}
    d+=(pen?'L':'M')+q.X.toFixed(1)+' '+q.Y.toFixed(1);pen=true;if(k===n/2)mid=[q.X,q.Y]}
  return {d,mid};
}
function flPin(){
  const g=flSv('g',{class:'fp'}),s=flSv('line',{class:'fs',x1:0,y1:0,x2:0,y2:-28}),d=flSv('circle',{class:'fg',r:2.6}),h=flSv('g',{transform:'translate(0,-28)'}),
    o=flSv('circle',{class:'fo',r:17}),b=flSv('circle',{class:'fb',r:12}),i=flSv('g',{class:'fi',transform:'translate(-8,-8)'}),m=flSv('text',{class:'fm',y:15});
  h.append(o,b,i);g.append(s,d,h,m);FL.gp.appendChild(g);g._s=s;g._h=h;g._i=i;g._m=m;FL.pins.push(g);return g;
}
function flSet(o,d,t,cls,x,y){o.u.setAttribute('d',d);o.t.setAttribute('d',d);o.t.setAttribute('class',cls);
  if(t){o.x.setAttribute('x',x.toFixed(1));o.x.setAttribute('y',y.toFixed(1))}if(o.x.textContent!==t)o.x.textContent=t}
// every render (app.js render() calls it after the rings and boxes)
function flDraw(C,j){
  if(!FLREADY||!FL.g)return;
  const P=flShow(j)&&flPlan(),F=P&&flSel(P);
  if(!F){if(FL.g.style.display!=='none')FL.g.style.display='none';return}
  FL.g.style.display='';
  const H=flHome(),rs=[...(P.walk?FLW.map((r,i)=>[r,i===2?'15 MIN ON FOOT':(i?'10':'5')+' MIN','flr r'+i]):[]),...(P.drive?[[FLD,'10 MIN BY CAR','flr dr']]:[])];
  FL.rg.forEach((o,i)=>{const r=rs[i];if(!r)return flSet(o,'','','flr');const c=flCircle(C,H,r[0]),dr=r[2].includes('dr');
    if(c.flat)return flSet(o,'','','flr');o.x.setAttribute('class','flrt'+(dr?' dr':''));o.u.setAttribute('class','flu'+(dr?' d':''));
    flSet(o,c.d,c.best?r[1]:'',r[2],c.best?c.best[0]+6:0,c.best?c.best[1]+14:0)});
  // routes: on foot to the first point reached on foot, by car to the first reached by car
  const fw=P.walk&&F.focus.find(f=>f.p&&!f.dr),fd=P.drive&&F.focus.find(f=>f.p&&f.dr),rt=[fw,fd].filter(Boolean);
  FL.ro.forEach((o,i)=>{const f=rt[i];if(!f)return flSet(o,'','','flro');const l=flLine(C,H,[f.p.x,f.p.y]),mn=f.dr?xmDrive(f.p.d):xmWalk(f.p.d);o.x.setAttribute('class','flrt'+(f.dr?' dr':''));o.u.setAttribute('class','flu'+(f.dr?' d':''));
    flSet(o,l.d,l.mid?`${mn} MIN${f.dr?' BY CAR':''}`:'',f.dr?'flro d':'flro w',l.mid?l.mid[0]+8:0,l.mid?l.mid[1]-6:0)});
  // the places
  const fx=new Set(F.focus.filter(f=>f.p).map(f=>f.p));let n=0;
  for(const s of F.sel){
    const q=prj(C,[s.p.x,s.p.y,0]);if(!q.front||!inLW(q.X,q.Y,6))continue;
    const el=FL.pins[n]||flPin();n++;
    const st=fx.has(s.p)?'fx':s.on?'on':'off',k=s.k+'|'+st;
    if(el._k!==k){el._k=k;el.setAttribute('class','fp '+st);el.style.setProperty('--pc',FLK[s.k][1]);
      if(el._c!==s.k){el._c=s.k;el._i.innerHTML=FLI[s.k]}
      el._s.setAttribute('y2',st==='off'?'0':'-28');el._h.setAttribute('transform',st==='off'?'translate(0,-8) scale(.62)':'translate(0,-28)')}
    const mt=s.lab&&st!=='fx'?`${s.dr?xmDrive(s.p.d):xmWalk(s.p.d)} MIN`:'';if(el._m.textContent!==mt)el._m.textContent=mt;
    el.setAttribute('transform',`translate(${q.X.toFixed(1)},${q.Y.toFixed(1)})`);if(el.style.display)el.style.display='';
  }
  for(let i=n;i<FL.pins.length;i++)if(FL.pins[i].style.display!=='none')FL.pins[i].style.display='none';
}
// ---- "On the map": the buyer's answers on top, one switch per layer, the story's three points (top of the left column) ----
const FLRI='<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><ellipse class="w" cx="12" cy="12" rx="10.5" ry="6"></ellipse><ellipse class="w" cx="12" cy="12" rx="5" ry="2.8"></ellipse></svg>';
const FLDI='<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><ellipse class="d" cx="12" cy="12" rx="10.5" ry="6"></ellipse><path class="d2" d="M4 16l6-4 5 1 6-5"></path></svg>';
const flIc=k=>`<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" style="--pc:${FLK[k][1]}"><circle class="o" cx="12" cy="12" r="11"></circle><g transform="translate(4,4)">${FLI[k]}</g></svg>`;
function flRows(P0,P,A,cnt){
  const rad=k=>k<2?'3 km':'1.5 km',ks=[...new Set([...(P0.care!=null?[P0.care]:[]),...P0.order.filter(k=>k!=='m'),...[...P0.lit].sort((a,b)=>a-b)])];
  const R=ks.map(k=>{const on=P.lit.has(k);return {id:'k'+k,on,lab:FLN[k],ic:flIc(k),n:FLN[k]+(k===P0.care?' <em>· matters most</em>':''),m:on?(cnt?`${cnt[k]} · ${rad(k)}`:rad(k)):'faint'}});
  R.push({id:'walk',on:P.walk,lab:'Walk rings',ic:FLRI,n:'Walk rings',m:'5 · 10 · 15 min'});
  const sch=(A.who==='kids'||A.who==='teens')&&P0.lit.has(0)?'School run':'Drive ring';
  R.push({id:'drive',on:P.drive,lab:sch,ic:FLDI,n:sch,m:'10 min by car'});
  const rest=[0,1,2,3,4,5].filter(k=>!P0.lit.has(k));
  if(rest.length){const on=rest.every(k=>P.lit.has(k)),nm=rest.map(k=>FLN[k].toLowerCase()).join(', ');
    R.push({id:'rest',on,lab:nm,ic:flIc(rest[0]),n:nm[0].toUpperCase()+nm.slice(1),m:on?(cnt?`${rest.reduce((a,k)=>a+cnt[k],0)} places`:''):'faint'})}
  return R;
}
function flPanel(j){
  if(!FLREADY||!flStop(j))return '';
  const P0=flPlan0(),P=flPlan(),A=V2.af||{},U={enduser:'Live in',yield:'Rent out',investor:'Growth',flipper:'Flip'};
  const ans=[U[P0.use]||'',...['who','go','hz','care'].map(k=>v2QLab(k,A[k]))].filter(Boolean);
  const rows=flRows(P0,P,A,flCount()).map(r=>`<div class="flrw${r.on?'':' off'}"><button type="button" class="flsw" data-flsw="${r.id}" aria-pressed="${r.on}" aria-label="${esc(r.lab)} on the map"><i></i></button>${r.ic}<span>${r.n}</span><small>${r.m}</small></div>`).join('');
  const fo=flFocusList()||[];
  return v2c('On the map',`<button type="button" class="flans" data-v2act="match" title="The buyer's answers: change them">${ans.map((a,i)=>`<span${i?'':' class="u"'}>${esc(a)}</span>`).join('')}</button>`+
    `<p class="v2s">${A.use?'From the buyer match':'From the buyer type'}. These layers come first; everything else stays faint.</p>`+
    `<div class="flrws" role="group" aria-label="Layers for this buyer">${rows}</div>`+
    (fo.length?`<p class="flsh">The story · ${fo.length} point${fo.length>1?'s':''}</p><div class="flsl">${fo.map((c,i)=>`<div class="ck" ${v2a(c.m)}><span class="v2cb" style="background:${c.col};color:#071019" aria-hidden="true">${i+1}</span><span>${esc(c.t)}</span></div>`).join('')}</div>`:''),'flp');
}
// a switch: lit or faint (a kind of place, or the rest together), rings on or off; back to the buyer's own plan drops the change
function flToggle(id){
  const P0=flPlan0(),P=flPlan();if(!P0)return;
  const v=FL.ov&&FL.ov.k===P0.key&&FL.ov.v?Object.assign({},FL.ov.v):{};
  if(id==='walk')v.walk=!P.walk;else if(id==='drive')v.drive=!P.drive;
  else if(id==='rest'){const R=[0,1,2,3,4,5].filter(k=>!P0.lit.has(k)),on=R.every(k=>P.lit.has(k));R.forEach(k=>{v['k'+k]=!on})}
  else{const k=+id.slice(1);v['k'+k]=!P.lit.has(k)}
  for(const x in v){const d=x==='walk'?P0.walk:x==='drive'?P0.drive:P0.lit.has(+x.slice(1));if(v[x]===d)delete v[x]}
  FL.ov={k:P0.key,v};try{localStorage.setItem(FLOK,JSON.stringify(FL.ov))}catch(e){}
  FL.key='';flSync();
  const b=document.querySelector(`[data-flsw="${id}"]`);if(b)b.focus();
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-flsw]');if(b&&FLREADY)flToggle(b.dataset.flsw)});
function flInit(){
  if(!LK2||!grings)return;
  const g=flSv('g',{id:'gflt'}),gr=flSv('g',{class:'flrs'}),go=flSv('g',{class:'flros'});FL.gp=flSv('g',{class:'flps'});
  const slot=(par,cls)=>{const u=flSv('path',{class:'flu'}),t=flSv('path',{class:cls}),x=flSv('text',{class:'flrt'});par.append(u,t,x);return {u,t,x}};
  for(let i=0;i<4;i++)FL.rg.push(slot(gr,'flr'));for(let i=0;i<2;i++)FL.ro.push(slot(go,'flro'));
  g.append(gr,go,FL.gp);g.style.display='none';grings.parentNode.appendChild(g);FL.g=g;
}
flInit();FLREADY=true;
if(window.__lens)window.__lens.fl=()=>({on:flOn(),stop:flStop(shownL<0?cur:shownL),ov:FL.ov,panel:!!document.querySelector('#v2L .flp'),sw:[...document.querySelectorAll('[data-flsw]')].map(b=>b.dataset.flsw+':'+b.getAttribute('aria-pressed')),po:FL.po?FL.po.length:XM.st,sel:FL.sel.length,lit:FL.sel.filter(x=>x.on).length,drawn:FL.pins.filter(p=>p.style.display!=='none').length,
  focus:FL.focus.map(f=>f.m?'metro':[FLK[f.k][0],f.p.n,Math.round(f.p.d)]),shown:FL.g&&FL.g.style.display!=='none',rings:FL.rg.map(o=>o.x.textContent)});
if(v2On()){dirty=true;v2Render(shownL<0?cur:shownL,false)}
