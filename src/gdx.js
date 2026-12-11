// ---------- Gravity, the fourth mood (Raed, 5 Dec 2026: "this should be a mood like X-ray and Bones: when you click, the map becomes 2D and
// changes colour, the camera moves and locks in 2D and the Gravity results appear, no map over map") ----------
// It runs on X-ray's free camera (xmap.js). From the photo, X-ray's twin covers it first (quicker than X-ray's own switch); then the camera
// turns north up and tilts straight down, and rises until all of Dubai fits the lens window. On the way up Gravity's own map takes the whole
// picture, drawn through the same camera so the two line up: dark ground, the coast, the big roads, the metro and the community outlines,
// with the results on it. The camera stays locked straight down and north up: drag moves it, scroll, pinch and + / - zoom it, a tap opens a
// district. Another mood takes it back down the same way.
// The results: each DLD district with enough deals is a well if money is moving toward it (its share of Dubai's deals, 1 Jan to 8 Jul 2026,
// above its 2025 share) or a ring of ripples if money is moving away; the size is the deals above or below its share. The grid bends toward
// the wells and light streams in. A tap opens the district's Gravity prediction in the shape of the Atlas Gravity prediction contract (Raed's
// Drive: 12-ATLAS-GRAVITY-PREDICTION-CONTRACT): type, direction, probability, horizon, confidence, drivers, evidence, model, evaluated, data
// date. The engine's legacy district gravity is shown as evidence only (ADR-ATLAS-0002). Close in on Creek Harbour and the island's 22
// projects appear as wells of their own (engine.js).
// Geometry: OpenStreetMap (community boundaries, coastline, motorways), Dec 2026, on the CDN like the metro.
const GDX_URL=CDN+'54a7f7f5-0a37-4366-8489-80a0f6a1631c.json';   // tools: the sandbox's geo.py (OSM via Overpass, Nominatim for the rest)
const GDX={st:0,geo:null,cv:null,x:null,el:null,W:0,H:0,dpr:1,v:{e:0,n:0,s:1},ax:0,ay:0,D:null,Dk:[],mx:1,mo:1,pts:[],t:0,k:'',paths:null,mt:null,
  ptr:new Map(),gest:null,sel:null,hov:null,boxes:[],tip:''};
// the mood. ph: '' off, 'wait' (X-ray covering the photo), 'in' (the camera going up), 'on', 'out' (going back down). M: how much of the
// picture is Gravity's map. e, n, d: where the camera looks (world metres) and how high it is, while on. A var: other files ask it early.
var GV={want:false,ph:'',M:0,from:'real',next:'',tw:null,back:null,az:0,e:0,n:0,d:1,fit:null,lk:'',pend:null,pendF:null,after:null,man:false,tt:0};
const GVB={E0:-37000,E1:25000,N0:-40000,N1:13000},GV_IN=2.6,GV_OUT=1.7,GVEL=Math.PI/2;
const GDXC=['226,232,255','214,206,255','200,186,253','184,164,252','170,144,250'];   // Gravity's white to violet, as on the island
const gdxDec=a=>{const P=[];let x=0,y=0;for(let i=0;i+1<a.length;i+=2){x+=a[i];y+=a[i+1];P.push([x,y])}return P};
// Gravity over the years (Raed, 5 Dec 2026: "go ahead"): the time bar picks the year, 2019 to 2026 (2026 is 1 Jan to 8 Jul); before 2019
// it shows 2019, after 2026 the latest. Each year: a district's deals against its share of Dubai's deals the year before (DLD, dxb.js).
function gvYear(){const y=Math.floor(S.t);return y<2019?2019:y>2026?2026:y}
function gvYrS(y){return y===2026?`1 Jan–${DXB.asof} against 2025`:`${y} against ${y-1}`}
// a district's money flow in a year; under 30 deals the year before it gets no class (as in 2026)
function gdxFlow(r,yr){
  if(yr===2026||!r[20])return {yr:2026,tp:r[2],tc:r[3],ex:r[4],sg:r[5],k:r[6]};
  const i=DXB.Y.indexOf(yr),tp=r[20][i-1]||0,tc=r[20][i]||0,Tp=DXB.TY[i-1],Tc=DXB.TY[i],sg=tp>=30?(tc/Tc)/(tp/Tp)-1:null;
  return {yr,tp,tc,ex:Math.round(tc-tp/Tp*Tc),sg,k:sg==null?null:sg>.1?'g':sg<-.1?'l':'f'};
}
// the districts: the engine's data joined to their place, for the year on the time bar
function gdxData(){
  const yr=gvYear();
  if(GDX.D&&GDX.yr===yr||!GDX.geo)return GDX.D;
  const G2=GDX.geo.dist||{},D=[],old=GDX.D;
  for(const r of DXB.d){const g=G2[r[0]];if(!g||!g.c)continue;const f=gdxFlow(r,yr);
    D.push({en:r[0],nm:r[1],t25:r[2],t26:r[3],ex:f.ex,sg:f.sg,k:f.k,p:yr===2026?r[7]:null,yr,tp:f.tp,tc:f.tc,dl:r[20],py:r[21],n:r[8],ps25:r[9],ps26:r[10],pg:r[11],g2:r[12],cm:r[13],pi:r[14],fw:r[15],rn:r[16],act:r[17],un:r[18],pc:r[19],
      c:g.c,poly:g.p!=null?g.p:null,how:g.m})}
  const act=D.filter(d=>d.k);GDX.mx=Math.max(1,...act.map(d=>d.ex));GDX.mo=Math.max(1,...act.map(d=>-d.ex));
  for(const d of D){d.s=!d.k?0:d.ex>0?Math.sqrt(d.ex/GDX.mx):-Math.sqrt(-d.ex/GDX.mo);d.R=d.k?700+2600*Math.abs(d.s):500}
  GDX.D=D;GDX.yr=yr;GDX.k='';
  // a new year: the tapped, hovered and open districts follow to the new year's rows
  if(old){const m=new Map(D.map(d=>[d.en,d]));if(GDX.sel)GDX.sel=m.get(GDX.sel.en)||null;if(GDX.hov)GDX.hov=m.get(GDX.hov.en)||null;
    if(typeof FL!=='undefined'&&FL.tap&&FL.tap.t==='gdx'&&FL.tap.x){const n=m.get(FL.tap.x.en);if(n){FL.tap.x=n;flCardRender(false)}}}
  return D;
}
function gdxLoad(){
  if(GDX.st)return;GDX.st=1;
  fetch(GDX_URL).then(r=>r.ok?r.json():Promise.reject(new Error('http '+r.status))).then(J=>{GDX.geo=J;GDX.st=2;GDX.paths=null;GDX.D=null;GDX.k=''})
    .catch(e=>{GDX.st=-1;(window.__lensErr=window.__lensErr||[]).push('gdx '+String(e).slice(0,140))});
  if(!GDX.mt&&typeof XMT_URL!=='undefined')fetch(XMT_URL).then(r=>r.ok?r.json():null).then(M=>{if(M)GDX.mt=M;GDX.paths=null}).catch(()=>{});
}

// ---- the view: X-ray's free camera, straight down and north up; world metres (east, north of the lens's origin) on the picture ----
const gvNow=()=>GV.man?GV.tt:performance.now()/1000;
const gvFoc=()=>KY*G.dh;                         // the camera's focal length on the screen, px
const gvWin=()=>[(LW.l+LW.r)/2,(LW.t+LW.b)/2];   // the middle of the lens window, between the columns
function gdxView(){const [e,n]=s2w(XF.T[0],XF.T[1]);GDX.v={e,n,s:gvFoc()/(XF.d*SCL)};GDX.ax=G.ox+G.dw/2;GDX.ay=G.oy+G.dh/2}
const gdxX=e=>GDX.ax+(e-GDX.v.e)*GDX.v.s,gdxY=n=>GDX.ay-(n-GDX.v.n)*GDX.v.s;
const gdxE=X=>GDX.v.e+(X-GDX.ax)/GDX.v.s,gdxN=Y=>GDX.v.n-(Y-GDX.ay)/GDX.v.s;
const gvLK=()=>[LW.l,LW.t,LW.r,LW.b,G.dw,G.dh,G.ox,G.oy,KY*100].map(v=>Math.round(v)).join('|');
// all of Dubai in the lens window: the point under the camera and its height
function gvFit(){
  const ww=Math.max(1,LW.r-LW.l),wh=Math.max(1,LW.b-LW.t),s=Math.min(ww/(GVB.E1-GVB.E0),wh/(GVB.N1-GVB.N0))*.98,[wx,wy]=gvWin(),ax=G.ox+G.dw/2,ay=G.oy+G.dh/2;
  return {e:(GVB.E0+GVB.E1)/2-(wx-ax)/s,n:(GVB.N0+GVB.N1)/2+(wy-ay)/s,d:gvFoc()/(s*SCL),s};
}
// a view kept to Dubai: from all of it (a little smaller) to 60 times closer, the window's middle never off the city
function gvKeep(o){
  const F=GV.fit||gvFit(),d=clamp(o.d,F.d/60,F.d/.7),s=gvFoc()/(d*SCL),[wx,wy]=gvWin(),ax=G.ox+G.dw/2,ay=G.oy+G.dh/2;
  const ce=clamp(o.e+(wx-ax)/s,GVB.E0,GVB.E1),cn=clamp(o.n-(wy-ay)/s,GVB.N0,GVB.N1);
  return {e:ce-(wx-ax)/s,n:cn+(wy-ay)/s,d};
}
// a view with world point (e, n) in the middle of the window, from height d
function gvAt(e,n,d){const s=gvFoc()/(d*SCL),[wx,wy]=gvWin(),ax=G.ox+G.dw/2,ay=G.oy+G.dh/2;return {e:e-(wx-ax)/s,n:n+(wy-ay)/s,d}}
// the camera from the view
function gvApply(){const [x,y]=w2s(GV.e,GV.n);XF.T=[x,y,0];XF.d=GV.d;XF.el=GVEL;XF.az=GV.az;XF.C=xfMake();dirty=true;gdxView()}
function gvSet(o){Object.assign(GV,gvKeep(o));gvApply()}
// zoom by f round a point on the screen (the window's middle if none): the point under it stays put
function gvZoom(f,X,Y){if(X==null)[X,Y]=gvWin();const e=gdxE(X),n=gdxN(Y),F=GV.fit,d=clamp(GV.d/f,F.d/60,F.d/.7),s=gvFoc()/(d*SCL);
  GV.tw=null;gvSet({e:e-(X-GDX.ax)/s,n:n+(Y-GDX.ay)/s,d})}
// a glide to a view: the tools, the keys, a district from the story or the cards
function gvTo(o,dur=.45){GV.tw={t0:gvNow(),dur,a:{e:GV.e,n:GV.n,d:GV.d},b:gvKeep(o)}}
// the map tools while Gravity is on: + and - zoom, the compass shows all of Dubai, the house flies to 4503's island; turning and tilting
// stay with X-ray and Bones (the tool bar hides them, the hint says where they are)
function gdxNav(k){
  if(!GV.ph||k==='focus')return false;if(GV.ph!=='on')return true;
  const F=GV.fit;
  if(k==='in'||k==='out'){const [wx,wy]=gvWin();gvTo(gvAt(gdxE(wx),gdxN(wy),clamp(GV.d/(k==='in'?1.8:1/1.8),F.d/60,F.d/.7)));return true}
  if(k==='north'){gvTo({e:F.e,n:F.n,d:F.d},.8);return true}
  if(k==='home'){const u=PI.unit.w;gvTo(gvAt(u[0],u[1],gvFoc()/(.16*SCL)),.9);return true}
  if(typeof v2NavHint==='function')v2NavHint(true);return true;
}
// the base map as paths in world metres (drawn through the view's transform): coast, big roads, the metro, the district outlines
function gdxPaths(){
  if(GDX.paths)return GDX.paths;const J=GDX.geo,P={coast:new Path2D(),roads:new Path2D(),poly:[],mt:new Path2D(),mtc:new Path2D(),st:[]};
  const add=(path,a)=>{const Q=gdxDec(a);if(Q.length<2)return;path.moveTo(Q[0][0],Q[0][1]);for(let i=1;i<Q.length;i++)path.lineTo(Q[i][0],Q[i][1])};
  for(const a of J.coast||[])add(P.coast,a);for(const a of J.roads||[])add(P.roads,a);
  for(const rs of J.polys||[]){const p=new Path2D();for(const a of rs){add(p,a);p.closePath()}P.poly.push(p)}
  if(GDX.mt){const M=GDX.mt;for(const t of M.tr){const Q=mtDec(t,2,3);if(Q.length<2)continue;const p=t[1]?P.mtc:P.mt;p.moveTo(Q[0][0],Q[0][1]);for(let i=1;i<Q.length;i++)p.lineTo(Q[i][0],Q[i][1])}
    for(const s of M.st)P.st.push([s[0],s[1],s[4]])}
  GDX.paths=P;return P;
}
// the picture's own input while Gravity is on (X-ray's stays out: xfLive)
function gdxEls(){
  if(GDX.cv)return;const cv=document.createElement('canvas');cv.id='gdxc';cv.setAttribute('aria-hidden','true');cv.hidden=true;
  const el=document.createElement('div');el.id='gdxin';el.hidden=true;el.setAttribute('role','application');el.setAttribute('aria-label','Gravity map of Dubai: drag to move, scroll or pinch to zoom, tap an area for its prediction');
  $('#geo').before(cv,el);GDX.cv=cv;GDX.x=cv.getContext('2d');GDX.el=el;
  try{GDX.rm=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  const pos=e=>{const r=el.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]},live=()=>GV.ph==='on';
  for(const t of ['click','dblclick','pointerdown','pointermove','pointerup','wheel','touchstart','touchmove'])el.addEventListener(t,e=>e.stopPropagation());
  el.addEventListener('pointerdown',e=>{if(!live())return;el.setPointerCapture(e.pointerId);const [X,Y]=pos(e);GDX.ptr.set(e.pointerId,[X,Y]);GDX.used=1;GV.tw=null;
    GDX.gest={x0:X,y0:Y,t0:performance.now(),moved:false,n:GDX.ptr.size};e.preventDefault()});
  el.addEventListener('pointermove',e=>{if(!live())return;const [X,Y]=pos(e);
    if(!GDX.ptr.has(e.pointerId)){GDX.hov=gdxHit(X,Y);el.style.cursor=GDX.hov?'pointer':'grab';return}
    const old=GDX.ptr.get(e.pointerId),g=GDX.gest;
    if(GDX.ptr.size===1){const s=GDX.v.s;gvSet({e:GV.e-(X-old[0])/s,n:GV.n+(Y-old[1])/s,d:GV.d})}
    else if(GDX.ptr.size===2){const o=[...GDX.ptr.entries()].find(([id])=>id!==e.pointerId)[1],d0=Math.hypot(old[0]-o[0],old[1]-o[1]),d1=Math.hypot(X-o[0],Y-o[1]);
      if(d0>4)gvZoom(d1/d0,(X+o[0])/2,(Y+o[1])/2)}
    GDX.ptr.set(e.pointerId,[X,Y]);if(g&&Math.hypot(X-g.x0,Y-g.y0)>6)g.moved=true;el.style.cursor='grabbing'});
  const up=e=>{const g=GDX.gest,[X,Y]=pos(e);GDX.ptr.delete(e.pointerId);el.style.cursor='grab';
    if(live()&&g&&!g.moved&&g.n===1&&performance.now()-g.t0<500){const ck=gdxCsHit(X,Y);if(ck){flOpen({t:'cs',k:ck});if(!GDX.ptr.size)GDX.gest=null;return}const h=gdxHit(X,Y);if(h){GDX.sel=h;flOpen(h.isl?{t:'gv',x:h.w}:{t:'gdx',x:h})}else if(FL.tap)flClose()}
    if(!GDX.ptr.size)GDX.gest=null};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('pointerleave',()=>{if(!GDX.ptr.size)GDX.hov=null});
  el.addEventListener('wheel',e=>{e.preventDefault();if(!live())return;const [X,Y]=pos(e);gvZoom(Math.exp(-e.deltaY*.0015),X,Y)},{passive:false});
  el.addEventListener('dblclick',e=>{e.preventDefault();if(!live())return;const [X,Y]=pos(e);gvZoom(2,X,Y)});
}
// Customer Success dots on the city map (the layer's switch): the nearest within a finger's reach
function gdxCsHit(X,Y){let b=null,bd=isPhone()?16:11;for(const q of GDX.csp||[]){const d=Math.hypot(q.X-X,q.Y-Y)-q.r;if(d<bd){bd=d;b=q.k}}return b}
// the nearest district (or island project when close in) under a point on the screen
function gdxHit(X,Y){
  let b=null,bd=34;
  for(const w of GDX.isl||[]){const d=Math.hypot(gdxX(w.e)-X,gdxY(w.nn)-Y);if(d<bd){bd=d;b={isl:1,w}}}
  if(b)return b;bd=Math.max(30,Math.min(60,900*GDX.v.s));
  for(const d of GDX.D||[]){if(!d.k)continue;const q=Math.hypot(gdxX(d.c[0])-X,gdxY(d.c[1])-Y);if(q<bd){bd=q;b=d}}
  return b;
}

// ---- the switch: Gravity on from any mood; another mood takes it back down ----
async function gvToggle(on,next){
  if(on===undefined)on=!GV.want;
  if(LIVE.act||GV.lv){lmSet(on?'gravity':(next||GV.from||'real'));return}   // on the live map: livemood.js
  if(on){
    if(GV.want||GV.ph==='out')return;if(!ready||LIVE.act||TW.on)return;
    gdxEls();gdxLoad();GV.from=bnOn()?'bones':XR.want?'xray':'real';Object.assign(GV,{want:true,ph:'wait',M:0,tw:null,next:'',after:null});
    if(BN.want){BN.want=false;bnUI()}
    gvUI();
    if(!XR.want){XR.kf=1/1.1;XR.gvK=1;await xrToggle(true);if(!XR.want&&GV.ph==='wait'){Object.assign(GV,{want:false,ph:''});XR.kf=0;gvUI();return}}
    say('Gravity: where money is moving across Dubai, from above. Press G or Escape to go back.');
    return;
  }
  if(!GV.want)return;GV.want=false;GV.next=next||GV.from;
  if(GV.ph==='wait'||!XF.C){gvEnd();return}
  GV.ph='out';GV.tw={t0:gvNow(),dur:GV_OUT,a:{T:XF.T.slice(),d:XF.d,el:XF.el,az:XF.az}};gvUI();
}
// the city's height while the camera looks down: 1 standing, near 0 flat (the towers and the Burj)
function gvFlat(z){z=Math.max(.002,Math.min(1,z));if(XR.city)XR.city.scale.z=z;if(XR.burj)XR.burj.scale.z=z}
// back on the ground: hand over to the mood asked for (the photo: X-ray flies the camera home and fades)
function gvEnd(){
  const nx=GV.next||'real',af=GV.after;
  Object.assign(GV,{ph:'',want:false,M:0,tw:null,pend:null,pendF:null,after:null});XR.kf=0;
  gvFlat(1);GV.ok=0;if(nx==='real'&&XR.want)XR.gvHold=1;   // the twin fades back to the photo in Gravity's colours
  if(GDX.cv){GDX.cv.hidden=true;GDX.el.hidden=true;GDX.cv.style.opacity=''}
  GDX.pts.length=0;GDX.hov=null;GDX.ptr.clear();GDX.gest=null;if(FL.tap&&(FL.tap.t==='gdx'||FL.tap.t==='gv'))flClose();
  gvUI();dirty=true;
  if(nx==='real'){
    if(af){if(XF.C)xfBack(cur,()=>{xrToggle(false);af()});else{xrToggle(false);af()}}
    else if(XR.want)xrToggle(false);
  }else if(nx==='bones')bnMood(true);
}
function gvUI(){const was=document.body.classList.contains('gvm');document.body.classList.toggle('gvm',!!GV.ph);if(was!==!!GV.ph&&isPhone())try{measure()}catch(e){}   // the phone's map grows in Gravity (CSS)
  if(typeof v2Mood==='function')v2Mood();if(typeof flSync==='function'&&FLREADY){FL.key='';flSync()}}
// a flight on the film (a place, a stop) leaves Gravity for the photo first
function gvGo(j,o){if(!GV||!GV.ph||o.gv)return false;GV.after=()=>go(j,Object.assign({},o,{gv:1}));if(GV.want)gvToggle(false,'real');else GV.next='real';return true}
// keys: G switches Gravity; while it is on, Escape leaves it (a card first), + / - zoom, the arrows move the map, X and B go to those moods
function gvKey(e){
  if(!GV)return false;const k=e.key;
  if(k==='g'||k==='G'){if(GV.want)gvToggle(false);else gvToggle(true);return true}
  if(!GV.ph)return false;
  if(k==='Escape'){if(FL.tap)flClose();else if(GV.want)gvToggle(false);return true}
  if(k==='x'||k==='X'){if(GV.want)gvToggle(false,'xray');return true}
  if(k==='b'||k==='B'){if(GV.want)gvToggle(false,'bones');return true}
  if(k==='+'||k==='='){gdxNav('in');return true}if(k==='-'){gdxNav('out');return true}
  const P={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[k];
  if(P){if(GV.ph==='on'){const st=120/GDX.v.s;gvTo({e:GV.e+P[0]*st,n:GV.n+P[1]*st,d:GV.d},.3)}return true}
  return k==='Home'||k==='End'||k==='PageUp'||k==='PageDown'||/^[0-9]$/.test(k);
}
// a district from the story or the cards: into Gravity if it is off, then there
function gvFocus(d){if(!d)return;GDX.sel=d;
  if(!GV.want){GV.pend=d;gvToggle(true);return}
  if(GV.ph!=='on'){GV.pend=d;return}
  gvTo(gvAt(d.c[0],d.c[1],Math.min(GV.d,GV.fit.d/2.6)),.9);
}
// the same before the map of Dubai has loaded: f finds the district once it has
function gvPend(f){gdxLoad();GV.pendF=f;if(!GV.want)gvToggle(true)}

// ---- every frame: the camera's way up and down, and the view while on ----
function gvStep(){
  const now=gvNow();
  if(GV.lv&&GV.ph!=='on'){lgvStep(now);return}   // the live map's way up and down (livemood.js)
  if(GV.ph==='wait'){
    if(!XR.want){if(!XR.busy){Object.assign(GV,{want:false,ph:''});XR.kf=0;gvUI()}return}
    if(XR.P<1||XF.anim||!S.cam)return;
    XR.kf=0;XF.tw=null;XF.spin=false;xfStart();if(!XF.C)return;
    GV.back={T:XF.T.slice(),d:XF.d,az:XF.az,el:XF.el};GV.fit=gvFit();GV.lk=gvLK();
    let d=(HROT-90)*D2R-XF.az;d=Math.atan2(Math.sin(d),Math.cos(d));GV.az=XF.az+d;   // north up, the short way round
    const P=GV.pend;GV.tw={t0:now,dur:GV_IN,a:Object.assign({},GV.back),b:P?gvKeep(gvAt(P.c[0],P.c[1],GV.fit.d/2.6)):{e:GV.fit.e,n:GV.fit.n,d:GV.fit.d}};
    GV.ph='in';GDX.cv.hidden=false;GDX.el.hidden=false;if(typeof v2Mood==='function')v2Mood();
  }
  if(GV.ph==='in'){
    // first the camera turns north and looks straight down (the city flattens), then it rises; Gravity's map comes in on the way up
    const W=GV.tw,k=clamp((now-W.t0)/W.dur,0,1),k1=ease(clamp(k/.38,0,1)),k2=ease(clamp((k-.2)/.8,0,1)),A=W.a,B=W.b,[bx,by]=w2s(B.e,B.n);
    XF.el=xl(A.el,GVEL,k1);XF.az=xl(A.az,GV.az,k1);XF.T=[xl(A.T[0],bx,k2),xl(A.T[1],by,k2),xl(A.T[2],0,k2)];XF.d=Math.exp(xl(Math.log(A.d),Math.log(B.d),k2));
    XF.C=xfMake();dirty=true;gvFlat(1-k1);
    const m=clamp((k-.4)/.38,0,1);GV.M=m*m*(3-2*m);
    if(k>=1){Object.assign(GV,{ph:'on',tw:null,e:B.e,n:B.n,d:B.d});gvApply();if(typeof v2Mood==='function')v2Mood();
      if(GV.pend){const d=GV.pend;GV.pend=null;GDX.sel=d;if(!(FL.tap&&FL.tap.x===d))flOpen({t:'gdx',x:d})}}
  }else if(GV.ph==='on'){
    const lk=gvLK();if(lk!==GV.lk){GV.lk=lk;GV.fit=gvFit();GV.tw=null;gvSet(GV)}   // the window changed: a column folded, the screen turned
    if(GV.pendF&&gdxData()){const d=GV.pendF();GV.pendF=null;if(d){GDX.sel=d;gvTo(gvAt(d.c[0],d.c[1],Math.min(GV.d,GV.fit.d/2.6)),.9);flOpen({t:'gdx',x:d})}}
    if(GV.tw){const W=GV.tw,k=ease(clamp((now-W.t0)/W.dur,0,1));GV.e=xl(W.a.e,W.b.e,k);GV.n=xl(W.a.n,W.b.n,k);GV.d=Math.exp(xl(Math.log(W.a.d),Math.log(W.b.d),k));gvApply();if(k>=1)GV.tw=null}
    else if(!XF.C||XF.d!==GV.d||XF.el!==GVEL)gvApply();   // something else moved the camera: put it back
    GV.M=1;
  }else if(GV.ph==='out'){
    // back down the same way: the map gives way to the city as the camera comes down, then it tilts back to where it was
    const W=GV.tw,B=GV.back,A=W.a,k=clamp((now-W.t0)/W.dur,0,1),k2=ease(clamp(k/.75,0,1)),k1=ease(clamp((k-.5)/.5,0,1));
    XF.T=[xl(A.T[0],B.T[0],k2),xl(A.T[1],B.T[1],k2),xl(A.T[2],B.T[2],k2)];XF.d=Math.exp(xl(Math.log(A.d),Math.log(B.d),k2));
    XF.el=xl(A.el,B.el,k1);XF.az=xl(A.az,B.az,k1);XF.C=xfMake();dirty=true;GV.ok=k;gvFlat(Math.max(W.f0==null?(W.f0=XR.city?XR.city.scale.z:1):W.f0,k1));
    const m=1-clamp(k/.4,0,1);GV.M=m*m*(3-2*m);
    if(k>=1)gvEnd();
  }
}
// a community's fill: the land, mixed toward violet as money moves in, toward grey as it moves out (as strong as its well or ripples)
const GDXL=[12,16,32];
function gdxTint(d){if(d.tc)return d.tc;const L=GDXL,m=(C,t)=>L.map((v,i)=>Math.round(v+(C[i]-v)*t));
  return d.tc=`rgb(${(d.k&&d.s>0?m([139,92,246],.1+.24*d.s):d.k&&d.s<0?m([150,165,190],.05+.13*-d.s):L).join(',')})`}
// the pull at a point (metres a second, towards the wells; away from the rings of districts losing share)
function gdxPull(e,n){let fx=0,fy=0;
  for(const d of GDX.Dk){const dx=d.c[0]-e,dy=d.c[1]-n,r=Math.hypot(dx,dy)||1,u=r/(d.R*2.4),f=(d.s>0?d.s*d.s:-.25*d.s*d.s)/(1+u*u);fx+=dx/r*f;fy+=dy/r*f}
  return [fx,fy];
}
function gdxSpawn(p){
  const D=GDX.Dk;let tot=0;for(const d of D)tot+=Math.sqrt(d.tc);let r=Math.random()*tot,d=D[0];for(const q of D){r-=Math.sqrt(q.tc);if(r<=0){d=q;break}}
  const a=Math.random()*Math.PI*2,R=600+Math.random()*2600;p.e=d.c[0]+Math.cos(a)*R;p.n=d.c[1]+Math.sin(a)*R;p.a=-Math.random()*1.2;p.L=5+Math.random()*5;p.tr=[];return p;
}
// the frame: the whole picture (under the glass columns too), through the camera
function gdxFrame(ts,man){
  if(!GDX.cv||(GV.man&&!man)||!GV.ph)return;
  gvStep();if(!GV.ph)return;
  const c=GDX.cv,x=GDX.x,w=c.clientWidth,h=c.clientHeight,dp=Math.min(2,window.devicePixelRatio||1);
  const op=GV.M>=1?'':GV.M.toFixed(3);if(c.style.opacity!==op)c.style.opacity=op;
  if(GV.M<=0||!w||!h||!XF.C)return;
  if(w!==GDX.W||h!==GDX.H||dp!==GDX.dpr){GDX.W=w;GDX.H=h;GDX.dpr=dp;c.width=Math.round(w*dp);c.height=Math.round(h*dp);GDX.k=''}
  gdxView();
  const dt=Math.min(.05,Math.max(0,(ts-(GDX.t||ts))/1000));GDX.t=ts;const T=ts/1000,ph=isPhone(),out=(X,Y,R)=>X<-R||X>w+R||Y<-R||Y>h+R;
  x.setTransform(dp,0,0,dp,0,0);x.save();x.fillStyle='#04060d';x.fillRect(0,0,w,h);
  if(GDX.st!==2){const [wx,wy]=gvWin();x.fillStyle='rgba(226,232,255,.6)';x.font='500 12px "IBM Plex Mono",monospace';x.textAlign='center';x.fillText(GDX.st<0?'The map could not load':'Loading the map of Dubai…',wx,wy);x.restore();return}
  const D=gdxData(),P=gdxPaths(),v=GDX.v,s=v.s,geo=()=>x.setTransform(dp*s,0,0,-dp*s,dp*(GDX.ax-v.e*s),dp*(GDX.ay+v.n*s));GDX.Dk=D.filter(d=>d.k);
  GDX.top=new Set(GDX.Dk.filter(d=>d.s>0).sort((a,b)=>b.ex-a.ex).slice(0,3));   // the three strongest pulls
  // the land: every community a shade lighter than the sea, tinted violet where money moves in, grey where it moves out
  x.save();geo();for(const d of D){if(d.poly==null)continue;x.fillStyle=gdxTint(d);x.fill(P.poly[d.poly],'evenodd')}x.restore();
  // the ground: the grid, bent towards the wells (recomputed when the view moves)
  const gk=`${v.e.toFixed(1)}|${v.n.toFixed(1)}|${s.toFixed(7)}|${w}|${h}|${GDX.ax.toFixed(1)}|${GDX.ay.toFixed(1)}`;if(GDX.k!==gk){GDX.k=gk;GDX.grid=gdxGrid()}
  x.lineCap='round';x.lineJoin='round';
  for(let b=0;b<5;b++){x.strokeStyle=`rgba(${GDXC[b]},${(.075+.08*b).toFixed(3)})`;x.lineWidth=.6+.3*b;x.stroke(GDX.grid[b])}
  // the base map through the view's transform: coast, big roads, the metro (transport in thin neutral lines; the Blue Line dashed until it opens)
  x.save();geo();
  x.lineWidth=1.1/s;x.strokeStyle='rgba(120,150,190,.42)';x.stroke(P.coast);
  x.lineWidth=.9/s;x.strokeStyle='rgba(150,160,178,.16)';x.stroke(P.roads);
  x.lineWidth=1.4/s;x.strokeStyle='rgba(200,210,224,.34)';x.stroke(P.mt);
  x.setLineDash([5/s,4/s]);x.strokeStyle=`rgba(200,210,224,${S.t>=BLUE?.34:.26})`;x.stroke(P.mtc);x.setLineDash([]);
  x.lineWidth=.8/s;for(const d of D){if(d.poly==null)continue;const on=GDX.sel===d||GDX.hov===d;x.strokeStyle=on?'rgba(221,214,254,.75)':'rgba(255,255,255,.06)';if(on)x.lineWidth=1.6/s;x.stroke(P.poly[d.poly]);if(on)x.lineWidth=.8/s}
  x.restore();
  if(s>.004){x.fillStyle='rgba(200,210,224,.4)';for(const st of P.st){const X=gdxX(st[0]),Y=gdxY(st[1]);if(out(X,Y,0))continue;x.beginPath();x.arc(X,Y,s>.02?2.2:1.4,0,Math.PI*2);x.fill()}}
  // the rings: districts losing share send slow ripples out
  x.globalCompositeOperation='lighter';
  for(const d of GDX.Dk){if(d.s>=0)continue;const X=gdxX(d.c[0]),Y=gdxY(d.c[1]),R=d.R*s;if(out(X,Y,R))continue;
    for(let k=0;k<2;k++){const u=GDX.rm?.4+k*.3:(((T/4.4)+k/2+d.c[0]*1e-4)%1+1)%1,r=R*(.25+.85*u),a=-d.s*.42*(1-u)*(1-u);if(a<.01)continue;x.beginPath();x.arc(X,Y,r,0,Math.PI*2);x.strokeStyle=`rgba(190,200,215,${a.toFixed(3)})`;x.lineWidth=1;x.stroke()}}
  // the wells: closing rings and a light at the bottom
  for(const d of GDX.Dk){if(d.s<=0)continue;const X=gdxX(d.c[0]),Y=gdxY(d.c[1]),R=d.R*s;if(out(X,Y,R))continue;
    const pu=GDX.rm?1:.85+.15*Math.sin(T*1.2+d.c[0]*3e-4),tp=GDX.top.has(d),ka=tp?1.45:.75,gr=R*(tp?.72:.5),sg=tp?Math.max(d.s,.55):d.s;
    for(const [f,a] of [[.95,.1],[.62,.17],[.36,.26]]){x.beginPath();x.arc(X,Y,R*f,0,Math.PI*2);x.strokeStyle=`rgba(${GDXC[f<.5?4:f<.8?2:0]},${Math.min(.7,a*(.4+.6*d.s)*ka).toFixed(3)})`;x.lineWidth=f<.5?1.4:1;x.stroke()}
    if(tp&&!GDX.rm){const u=(((T/2.6)+d.c[0]*1e-4)%1+1)%1;x.beginPath();x.arc(X,Y,R*(1.6-1.1*u),0,Math.PI*2);x.strokeStyle=`rgba(221,214,254,${(.34*Math.sin(Math.PI*u)).toFixed(3)})`;x.lineWidth=1.2;x.stroke()}   // the pull: a ring closing in
    const g=x.createRadialGradient(X,Y,0,X,Y,gr);g.addColorStop(0,`rgba(255,255,255,${Math.min(1,.8*sg*pu*(tp?1.15:.85)).toFixed(3)})`);g.addColorStop(.25,`rgba(221,214,254,${(.5*sg*pu).toFixed(3)})`);g.addColorStop(.6,`rgba(139,92,246,${(.22*sg*pu).toFixed(3)})`);g.addColorStop(1,'rgba(109,40,217,0)');
    x.fillStyle=g;x.beginPath();x.arc(X,Y,gr,0,Math.PI*2);x.fill()}
  // the light: it rises where Dubai is busy and runs towards the pull, faster as it nears a well
  if(!GDX.rm){const N=ph?110:260;while(GDX.pts.length<N)GDX.pts.push(gdxSpawn({}));
    for(const p of GDX.pts){if(!gdxStep(p,dt)){gdxSpawn(p);continue}if(p.a<0||p.tr.length<2)continue;
      const f=clamp(p.f||0,0,1),a=Math.min(1,p.a/.8)*Math.min(1,(p.L-p.a)/1)*(.35+.6*f);if(a<.02)continue;
      x.beginPath();x.moveTo(gdxX(p.tr[0][0]),gdxY(p.tr[0][1]));for(let i=1;i<p.tr.length;i++)x.lineTo(gdxX(p.tr[i][0]),gdxY(p.tr[i][1]));x.lineTo(gdxX(p.e),gdxY(p.n));
      x.strokeStyle=`rgba(${GDXC[Math.min(4,Math.floor(f*5))]},${a.toFixed(3)})`;x.lineWidth=1+1.1*f;x.stroke()}}
  // close in on Creek Harbour: the island's projects as wells of their own
  GDX.isl=null;if(s>.09){const R=engGravity(),L=[];for(const r of R){const p=r.p,X=gdxX(p.e),Y=gdxY(p.nn);if(out(X,Y,0))continue;L.push({n:r.n,e:p.e,n2:p.nn,o:r,X,Y})}
    GDX.isl=L.map(q=>({n:q.n,e:q.e,nn:q.n2,o:q.o,X:q.X,Y:q.Y}));
    for(const q of GDX.isl){const gv=(q.o.g.v||0)/10,r=Math.max(5,(30+60*gv)*s);
      for(const f of [1,.55]){x.beginPath();x.arc(q.X,q.Y,r*f,0,Math.PI*2);x.strokeStyle=`rgba(${GDXC[f<1?4:1]},${(.25+.5*gv).toFixed(3)})`;x.lineWidth=1;x.stroke()}
      const g=x.createRadialGradient(q.X,q.Y,0,q.X,q.Y,r*.6);g.addColorStop(0,`rgba(255,255,255,${(.7*gv).toFixed(3)})`);g.addColorStop(1,'rgba(139,92,246,0)');x.fillStyle=g;x.beginPath();x.arc(q.X,q.Y,r*.6,0,Math.PI*2);x.fill()}}
  x.globalCompositeOperation='source-over';
  // Customer Success (its layer switched on): every engine building with deal history, island, Business Bay and JVC; colour: deals in
  // profit; size: deals; close in, the share beside each dot
  GDX.csp=[];const PL=typeof FLREADY!=='undefined'&&FLREADY&&flPlan();
  if(PL&&PL.cs&&eng2On()){const zm=s>.03,lab=s>.06;x.lineWidth=1;
    for(const k of csAll()){const ll=k.ll;if(!ll)continue;const X=gdxX((ll[0]-LON0)*MLON),Y=gdxY((ll[1]-LAT0)*MLAT);if(out(X,Y,8))continue;
      const p=k.p,r=clamp(1.6+Math.sqrt(p.cs_deals)*(zm?.16:.08),2,zm?7.5:4.5);GDX.csp.push({X,Y,r,k});
      x.beginPath();x.arc(X,Y,r,0,Math.PI*2);x.fillStyle=CSC(p.cs_successful_pct);x.fill();x.strokeStyle=FL.tap&&FL.tap.t==='cs'&&FL.tap.k===k?'#60a5fa':'rgba(4,12,22,.85)';x.stroke();
      if(lab){x.font='600 9.5px "IBM Plex Mono",monospace';x.textAlign='left';x.fillStyle='rgba(237,233,254,.9)';x.fillText(`${Math.round(p.cs_successful_pct)}%`,X+r+3,Y+3)}}}
  gdxLabels(x,ph);gdxKey(x,ph);gdxYear(x,ph);
  x.restore();
}
function gdxStep(p,dt){
  const v=GDX.v,[fx,fy]=gdxPull(p.e,p.n),m=Math.hypot(fx,fy)||1e-9;let near=0;
  for(const d of GDX.Dk){if(d.s<=0)continue;const r=Math.hypot(d.c[0]-p.e,d.c[1]-p.n);if(r<d.R*.16)return false;near=Math.max(near,d.s*clamp(1-r/(d.R*1.4),0,1))}
  p.f=near;const sp=(40+150*near)/v.s;   // screen pixels a second, the same at every zoom
  p.e+=fx/m*sp*dt;p.n+=fy/m*sp*dt;p.a+=dt;const l=p.tr[p.tr.length-1];
  if(!l||Math.hypot(p.e-l[0],p.n-l[1])*v.s>=5){p.tr.push([p.e,p.n]);if(p.tr.length>7)p.tr.shift()}
  return p.a<p.L;
}
// the grid: about 46 px a cell on the screen, each crossing pulled towards the wells (in screen space, by depth bands)
function gdxGrid(){
  const v=GDX.v,s=v.s,B=[0,1,2,3,4].map(()=>new Path2D()),cell=46,st=cell/s;
  const e0=gdxE(0)-st,e1=gdxE(GDX.W)+st,n0=gdxN(GDX.H)-st,n1=gdxN(0)+st,W=GDX.Dk.filter(d=>d.s>0);
  const disp=(e,n)=>{let dx=0,dy=0,dep=0;for(const d of W){const ax=d.c[0]-e,ay=d.c[1]-n,r=Math.hypot(ax,ay)||1,u=r/d.R;if(u>3)continue;const g=u*Math.exp(-u*u)*2.3,A=.42*d.R*Math.pow(d.s,.6);dx+=ax/r*A*g;dy+=ay/r*A*g;dep=Math.max(dep,d.s*Math.exp(-u*u))}return [e+dx,n+dy,dep]};
  const line=(ax,ay,bx,by)=>{const L=Math.hypot(bx-ax,by-ay),k=Math.max(2,Math.ceil(L*s/12));let pv=null;
    for(let i=0;i<=k;i++){const [e,n,dep]=disp(ax+(bx-ax)*i/k,ay+(by-ay)*i/k),X=gdxX(e),Y=gdxY(n);
      if(pv){const b=Math.min(4,Math.floor((dep+pv.d)/2*5*.999)),p=B[b];p.moveTo(pv.X,pv.Y);p.lineTo(X,Y)}pv={X,Y,d:dep}}};
  for(let e=Math.floor(e0/st)*st;e<=e1;e+=st)line(e,n0,e,n1);for(let n=Math.floor(n0/st)*st;n<=n1;n+=st)line(e0,n,e1,n);
  return B;
}
// what the names must keep clear of: the key, the hint line, the map tools
const GDXKH=100;   // the key's height on a large screen
function gdxObst(ph){const B=[{x:LW.l+12,y:LW.b-12-(ph?30:GDXKH),w:ph?250:420,h:ph?30:GDXKH}];if(!ph&&!GDX.used)B.push({x:LW.l+8,y:LW.t+8,w:400,h:18});
  const nv=$('#v2nav');if(nv&&nv.getClientRects().length){const r=nv.getBoundingClientRect(),a=GDX.cv.getBoundingClientRect();B.push({x:r.left-a.left-6,y:r.top-a.top-6,w:r.width+12,h:r.height+12})}
  if(GDX.sbr)B.push(GDX.sbr);const Y=gdxYearBox(ph);B.push(Y);return B}
function gdxYearBox(ph){const w=ph?96:132,h=ph?34:44;return ph?{x:(LW.l+LW.r)/2-w/2,y:LW.t+6,w,h}:{x:LW.r-14-w,y:LW.t+10,w,h}}
function gdxYear(x,ph){const yr=GDX.yr||2026,B=gdxYearBox(ph),cx=B.x+B.w/2;x.textAlign='center';x.textBaseline='alphabetic';
  x.font=`600 ${ph?24:32}px Rajdhani,"IBM Plex Sans",sans-serif`;x.fillStyle=S.play?'rgba(236,230,255,.95)':'rgba(226,232,255,.72)';x.fillText(String(yr),cx,B.y+(ph?22:30));
  x.font=`500 ${ph?8.5:9.5}px "IBM Plex Mono",monospace`;x.fillStyle='rgba(154,168,188,.85)';if(x.letterSpacing!==undefined)x.letterSpacing='1px';
  x.fillText(yr===2026?`TO ${DXB.asof.toUpperCase()}`:`AGAINST ${yr-1}`,cx,B.y+(ph?32:42));if(x.letterSpacing!==undefined)x.letterSpacing='0px'}
// names: the strongest pulls in view, then the biggest losses, then the one tapped or under the pointer; chips never overlap
function gdxLabels(x,ph){
  const B=gdxObst(ph),L=[],inV=d=>{const X=gdxX(d.c[0]),Y=gdxY(d.c[1]);return X>LW.l+8&&X<LW.r-8&&Y>LW.t+8&&Y<LW.b-8};
  const up=GDX.Dk.filter(d=>d.s>0&&inV(d)).sort((a,b)=>b.ex-a.ex),dn=GDX.Dk.filter(d=>d.s<0&&inV(d)).sort((a,b)=>a.ex-b.ex);
  const pick=[...(GDX.sel&&!GDX.sel.isl?[GDX.sel]:[]),...(GDX.hov&&!GDX.hov.isl?[GDX.hov]:[]),...up.slice(0,ph?3:7),...dn.slice(0,ph?1:3)];
  const seen=new Set();x.textBaseline='middle';
  for(const d of pick){if(seen.has(d))continue;seen.add(d);const X=gdxX(d.c[0]),Y=gdxY(d.c[1]),gain=d.s>0,v=d.sg==null?'':`${d.sg>=0?'+':'−'}${Math.round(Math.abs(d.sg)*100)}%`;
    const tp=GDX.top&&GDX.top.has(d),fN=tp?'600 10px "IBM Plex Sans",sans-serif':'600 8.5px "IBM Plex Sans",sans-serif',fV=tp?'700 17px Rajdhani,"IBM Plex Sans",sans-serif':'700 13px Rajdhani,"IBM Plex Sans",sans-serif';
    const nm=d.nm.toUpperCase().replace(/ /g,'\u2002');x.font=fN;const w1=x.measureText(nm).width+nm.length*(tp?1.3:1);x.font=fV;const w2=x.measureText(v).width;
    const W=Math.round(w1+w2+(tp?34:28)),H=tp?27:20,R=Math.max(10,d.R*GDX.v.s*.4);let at=null;
    for(const [ox,oy] of [[0,-R-8-H],[0,R+8],[R+8,-H/2],[-R-8-W,-H/2]]){const b={x:X-(ox===0?W/2:0)+ox,y:Y+oy,w:W,h:H};
      if(b.x<LW.l+4||b.x+W>LW.r-4||b.y<LW.t+4||b.y+H>LW.b-4)continue;if(B.some(o=>b.x<o.x+o.w+4&&b.x+b.w+4>o.x&&b.y<o.y+o.h+4&&b.y+b.h+4>o.y))continue;at=b;break}
    if(!at)continue;B.push(at);const sel=GDX.sel===d||GDX.hov===d;
    x.fillStyle=tp?'rgba(24,14,52,.93)':gain?'rgba(12,8,30,.8)':'rgba(10,14,22,.76)';x.strokeStyle=sel?'#fff':tp?'rgba(221,214,254,.92)':gain?'rgba(196,181,253,.5)':'rgba(170,182,200,.36)';x.lineWidth=sel||tp?1.5:1;
    x.beginPath();x.roundRect?x.roundRect(at.x,at.y,W,H,H/2):x.rect(at.x,at.y,W,H);x.fill();x.stroke();
    x.font=fN;x.fillStyle=tp?'#f3efff':gain?'#cfc6fb':'#aab6c6';x.textAlign='left';
    if(x.letterSpacing!==undefined)x.letterSpacing=tp?'1.3px':'1px';x.fillText(nm,at.x+(tp?13:10),at.y+H/2+.5);if(x.letterSpacing!==undefined)x.letterSpacing='0px';
    x.font=fV;x.fillStyle=tp||gain?'#fff':'#c0cad8';x.textAlign='right';x.fillText(v,at.x+W-(tp?12:9),at.y+H/2+1)}
  for(const q of GDX.isl||[]){if(!(q.o.rk<=3||q.n==='Creek Waters 2'))continue;const nm=((CISN[q.n]||q.n)+(q.n==='Creek Waters 2'?' · 4503':'')).toUpperCase().replace(/ /g,'\u2002'),v=engFmt(q.o.g);
    x.font='600 9px "IBM Plex Sans",sans-serif';const W=Math.round(x.measureText(nm).width+nm.length*1.1+46),H=20,at={x:q.X-W/2,y:q.Y-28-H,w:W,h:H};
    if(B.some(o=>at.x<o.x+o.w+4&&at.x+at.w+4>o.x&&at.y<o.y+o.h+4&&at.y+at.h+4>o.y)||at.x<LW.l+4||at.x+W>LW.r-4||at.y<LW.t+4)continue;B.push(at);
    x.fillStyle='rgba(12,8,30,.86)';x.strokeStyle=q.n==='Creek Waters 2'?'#60a5fa':'rgba(196,181,253,.7)';x.lineWidth=1;x.beginPath();x.roundRect?x.roundRect(at.x,at.y,W,H,10):x.rect(at.x,at.y,W,H);x.fill();x.stroke();
    x.fillStyle=q.n==='Creek Waters 2'?'#f5c96b':'#ddd6fe';x.textAlign='left';if(x.letterSpacing!==undefined)x.letterSpacing='1.1px';x.fillText(nm,at.x+10,at.y+H/2+.5);if(x.letterSpacing!==undefined)x.letterSpacing='0px';
    x.font='700 13px Rajdhani,"IBM Plex Sans",sans-serif';x.fillStyle='#fff';x.textAlign='right';x.fillText(v,at.x+W-9,at.y+H/2+1)}
  GDX.boxes=B.filter(b=>b.h!==18);
}
// the live key and the scale, bottom left; the title, top left
function gdxKey(x,ph){
  const l=LW.l+12,b=LW.b-12,pad=10;x.textAlign='left';x.textBaseline='alphabetic';
  const yr=GDX.yr||2026,L=ph?[[`GRAVITY · MONEY MOVING · ${yr}`,'t']]:[[`GRAVITY · WHERE MONEY IS MOVING · ${yr}`,'t'],[`Share of Dubai's deals, ${gvYrS(yr)} · DLD`,'s'],['','k'],['Areas tinted the same way · brightest: the 3 strongest pulls','s'],
    [yr===2026?'Time bar: 2019 → 2026 · ▶ plays the years':'Each area\'s card: what happened the year after','s']];
  const fT='600 10px "IBM Plex Mono",monospace',fS='500 10.5px "IBM Plex Mono",monospace';let W=0;
  for(const [t,k] of L){x.font=k==='t'?fT:fS;W=Math.max(W,k==='k'?318:x.measureText(t).width+(k==='t'?t.length*1.4:0))}
  W=Math.ceil(W+2*pad);const H=ph?30:GDXKH,y0=b-H;x.fillStyle='rgba(6,8,18,.84)';x.strokeStyle='rgba(196,181,253,.28)';x.lineWidth=1;x.beginPath();x.rect(l,y0,W,H);x.fill();x.stroke();
  GDX.boxes.push({x:l,y:y0,w:W,h:H});
  let y=y0+18;for(const [t,k] of L){
    if(k==='t'){x.font=fT;x.fillStyle='#ece6ff';if(x.letterSpacing!==undefined)x.letterSpacing='1.4px';x.fillText(t,l+pad,y);if(x.letterSpacing!==undefined)x.letterSpacing='0px';y+=17}
    else if(k==='s'){x.font=fS;x.fillStyle='#9aa8bc';x.fillText(t,l+pad,y);y+=16}
    else{const cx=l+pad+9,cy=y-4;const g=x.createRadialGradient(cx,cy,0,cx,cy,9);g.addColorStop(0,'#fff');g.addColorStop(.35,'rgba(196,181,253,.7)');g.addColorStop(1,'rgba(139,92,246,0)');x.fillStyle=g;x.beginPath();x.arc(cx,cy,9,0,Math.PI*2);x.fill();
      x.font=fS;x.fillStyle='#ddd6fe';x.fillText('gaining share',l+pad+24,y);
      const c2=l+pad+148;x.strokeStyle='rgba(190,200,215,.55)';x.beginPath();x.arc(c2,cy,7,0,Math.PI*2);x.stroke();x.beginPath();x.arc(c2,cy,3.5,0,Math.PI*2);x.stroke();
      x.fillStyle='#b8c4d4';x.fillText('losing share · size = deals',c2+14,y);y+=16}}
  // the scale: bottom right, clear of the key and the map tools; top left on a phone, or when the bottom has no room
  const cr=GDX.cv.getBoundingClientRect(),nv=$('#v2nav'),nr=nv&&nv.getClientRects().length?nv.getBoundingClientRect():null,sy0=LW.b-18,
    rx=nr&&nr.left-cr.left<LW.r&&nr.bottom-cr.top>sy0-16&&nr.top-cr.top<sy0+4?Math.min(LW.r,nr.left-cr.left)-12:LW.r-24;
  const s=GDX.v.s,MS=[20000,10000,5000,2000,1000,500,200,100,50],mn=ph?36:48,mx=ph?96:150,room=rx-(l+W+16);
  let m=ph?0:MS.find(k=>k*s>=mn&&k*s<=Math.min(room,mx));const top=!m;
  if(top)m=MS.find(k=>k*s>=mn&&k*s<=mx)||MS.find(k=>k*s<=mx)||50;
  const Lp=m*s,sx=top?LW.l+14:rx-Lp,sy=top?LW.t+(ph||GDX.used?28:48):sy0;GDX.sbr=top?{x:sx-6,y:sy-20,w:Lp+12,h:26}:null;
  x.strokeStyle='rgba(226,232,255,.6)';x.lineWidth=1;x.beginPath();x.moveTo(sx,sy-4);x.lineTo(sx,sy);x.lineTo(sx+Lp,sy);x.lineTo(sx+Lp,sy-4);x.stroke();
  x.font='500 10px "IBM Plex Mono",monospace';x.fillStyle='rgba(226,232,255,.75)';x.textAlign='center';x.fillText(m>=1000?`${m/1000} KM`:`${m} M`,sx+Lp/2,sy-6);
  if(!ph&&!GDX.used){x.textAlign='left';x.font='500 10px "IBM Plex Mono",monospace';x.fillStyle='rgba(154,168,188,.8)';x.fillText('DRAG TO MOVE · SCROLL OR PINCH TO ZOOM · TAP AN AREA',LW.l+14,LW.t+20)}
}
// the district's card: its money flow, then its Gravity prediction in the contract's fields
function gdxCard(d){
  if(d.yr&&d.yr!==2026)return gdxCardPast(d);
  const sg=d.sg,c='#c4b5fd',pct=v=>`${v>=0?'+':'−'}${Math.abs(Math.round(v*100))}%`,fm=v=>v==null?'—':fmI(Math.round(v));
  const has={share:d.sg!=null,price:d.pg!=null,own:d.n>=3,pipe:d.act!=null,renew:d.rn!=null,infra:false,buyers:false},N=7,n=Object.values(has).filter(Boolean).length;
  const conf=Math.round(n/N*.6*100),dir=!d.k?'—':d.k==='g'?'Forming ↑ · gaining share':d.k==='l'?'Cooling ↓ · losing share':'Steady · holding its share';
  const prob=conf>=40&&d.p!=null?`${Math.round(d.p*100)}%`:'insufficient data';
  // the big number: the engine's district gravity (legacy evidence); the share change beside it
  const big=d.g2!=null?flBig(`${(+d.g2).toFixed(1)}<small class="gxu">/100</small>`,'ENGINE GRAVITY',`District gravity v2 · legacy evidence, not a prediction · share of Dubai's deals ${sg==null?'—':pct(sg)} against 2025`,c):
    flBig(sg==null?'—':pct(sg),"SHARE OF DUBAI'S DEALS",`${fmI(d.t26)} deals 1 Jan–${DXB.asof} · the engine has no district gravity here`,c);
  const tile=(l,v,s2)=>`<div><span>${l}</span><b>${v}</b><small>${s2||''}</small></div>`;
  const sh25=d.t25/DXB.T25*100,sh26=d.t26/DXB.T26*100;
  const tiles=`<div class="gxt">`+tile('Share change',sg==null?'—':pct(sg),`${sh25.toFixed(2)}% → ${sh26.toFixed(2)}% of Dubai`)+tile('Deals 2026',fmI(d.t26),`1 Jan–${DXB.asof}`)+tile('Deals 2025',fmI(d.t25),`${d.ex>=0?'+':'−'}${fmI(Math.abs(d.ex))} vs its 2025 share`)+
    tile('AED/m² 2026',fm(d.ps26),d.ps26?`AED ${fmI(Math.round(d.ps26/10.764))}/ft²`:'')+tile('Price change',d.pg!=null?pct(d.pg):'—','2026 on 2025')+tile('Probability',prob,'price beats Dubai\'s')+`</div>`;
  // its years: deals (bars) and median AED/m² (line) against Dubai's (dashed), 2018–2026 (2026 to 8 Jul)
  const Y=DXB.Y,dl=d.dl||[],py=d.py||[],W=300,H=74;
  const bars=(()=>{const mx=Math.max(1,...dl.filter(v=>v!=null)),bw=W/Y.length;return dl.map((v,i)=>v==null?'':`<rect x="${(i*bw+3).toFixed(1)}" y="${(H-14-(H-26)*v/mx).toFixed(1)}" width="${(bw-6).toFixed(1)}" height="${((H-26)*v/mx).toFixed(1)}" class="${i===Y.length-1?'b26':'b'}"/>`).join('')+
    Y.map((y,i)=>`<text x="${(i*bw+bw/2).toFixed(1)}" y="${H-2}" text-anchor="middle">${String(y).slice(2)}</text>`).join('')+(dl.length?`<text class="v" x="${(W-W/Y.length/2).toFixed(1)}" y="${(H-18-(H-26)*(dl[dl.length-1]||0)/mx).toFixed(1)}" text-anchor="middle">${fmI(dl[dl.length-1]||0)}</text>`:'')})();
  const line=(()=>{const A=[...py,...DXB.PY].filter(v=>v!=null&&v>0);if(!A.length)return '';const lo=Math.min(...A)*.92,hi=Math.max(...A)*1.04,bw=W/Y.length,X=i=>(i*bw+bw/2).toFixed(1),Yv=v=>(H-14-(H-24)*(v-lo)/(hi-lo)).toFixed(1);
    const pth=a=>a.map((v,i)=>v==null||!(v>0)?null:`${X(i)},${Yv(v)}`).filter(Boolean).join(' ');
    return `<polyline class="dx" points="${pth(DXB.PY)}"/><polyline class="ds" points="${pth(py)}"/>`+py.map((v,i)=>v>0?`<circle cx="${X(i)}" cy="${Yv(v)}" r="2"/>`:'').join('')+
      Y.map((y,i)=>`<text x="${X(i)}" y="${H-2}" text-anchor="middle">${String(y).slice(2)}</text>`).join('')})();
  const charts=`<div class="gxc"><p>Deals a year <em>2026: to ${DXB.asof}</em></p><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Deals a year in ${esc(d.nm)}, 2018 to 2026">${bars}</svg>`+
    `<p>Median AED/m² <em><i class="ds"></i>${esc(d.nm)} <i class="dx"></i>Dubai</em></p><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Median price per square metre a year against Dubai's">${line}</svg></div>`;
  const gain=(GDX.Dk||[]).filter(x=>x.ex>0).sort((a,b)=>b.ex-a.ex),rk=gain.indexOf(d);
  const kv=(l,v,o)=>`<div${o?' class="add"':''}><span>${l}</span><b>${v}</b></div>`;
  const body=tiles+charts+`<div class="fgx">`+kv('Prediction','Price per m² beats Dubai\'s')+kv('Horizon',`12 months from ${DXB.asof}`)+kv('Direction',dir)+
    kv('Rank',rk>=0?`#${rk+1} of ${gain.length} districts adding deals above their 2025 share`:'not adding deals above its 2025 share')+
    kv('Probability',`${prob}${conf>=40&&d.p!=null?` · its own ${d.n} past case${d.n===1?'':'s'} weighted with Dubai's ${Math.round(DXB.base[d.k||'f']*100)}% (${DXB.nb[d.k||'f']} cases)`:''}`)+
    kv('Confidence',`${conf}% · ${engLab(conf)||'shown'} · ${n} of ${N} signals · data ${DXB.asof}`)+
    kv('Price',d.ps26?`AED ${fm(d.ps26)}/m² in 2026 · ${fm(d.ps25)} in 2025${d.pg!=null?` · ${pct(d.pg)}`:''}`:'—')+
    kv('Off-plan',d.act?`${d.act} projects · ${fmI(d.un)} units · ${d.pc!=null?Math.round(d.pc)+'% built on average':''} · register ${DXB.reg}`:'none registered')+
    (d.cm!=null?kv('Owners',`${Math.round(d.cm)}% kept, not flipped · renewals ${d.rn!=null?Math.round(d.rn*100)+'%':'—'}`):'')+
    (d.pi!=null?kv('Permanence',`${(+d.pi).toFixed(2)} · how long owners hold (engine, 0–1)`):'')+
    (d.fw!=null?kv('Formation windows',`${d.fw} · years it gained share before prices followed (engine)`):'')+
    (d.g2!=null?kv('Engine gravity',`${d.g2} / 100 · district gravity v2, legacy evidence, not a prediction`):'')+
    kv('Not in yet','infrastructure dates by district (RTA, Etihad Rail) · buyer inflow by nationality (DLD)',1)+
    kv('Model','lens-gravity 0.1 · empirical, not back-tested')+
    (ENG2ACC.a&&ENG2ACC.a.gravity?kv('Engine\'s test',`Gravity ${esc(ENG2ACC.a.gravity.status)}: it did not ${esc(ENG2ACC.a.gravity.measure.replace(/^beats/,'beat'))} · ${esc(ENG2ACC.a.gravity.note)}`):'')+kv('Evaluated','5 Dec 2026 · expires with the next DLD export')+`</div>`+gdxEng(d);
  return flShell(c,`GRAVITY · ${d.k==='g'?'MONEY MOVING IN':d.k==='l'?'MONEY MOVING OUT':'DUBAI DISTRICT'}`,d.nm,flGlyphGrav(),big,body,
    flNote(`DLD area ${d.en}. The share is its part of Dubai's registered deals (${fmI(DXB.T26)} from 1 Jan to ${DXB.asof}; ${fmI(DXB.T25)} in 2025). The probability is how often a district's price per m² beat Dubai's in the year after it ${d.k==='g'?'gained':d.k==='l'?'lost':'held'} share, its own years weighted with Dubai's (2008–2025). Engine v2 below: the engine's own project scores in this DLD area, as listed (the Lens does not average them).`))
}
// the Atlas Engine v2 in this district: its projects' Forward and Timing (the Dubai-wide list), and Customer Success where the engine has the area's map
function gdxEng(d){
  if(typeof ENG2F==='undefined')return '';if(!ENG2F.st)eng2LoadF();
  const a=String(d.en||'').toLowerCase(),F=ENG2F.st===2?ENG2F.keys.filter(k=>(k.p.area_l||'').toLowerCase()===a):null;
  let h=`<div class="gxe"><p class="gxh">Atlas Engine v2 · ${esc(d.nm)}</p>`;
  if(!F)h+=`<p class="gxn">${ENG2F.st===1?'Loading the engine\'s Forward list…':'The engine\'s Forward list could not load.'}</p>`;
  else if(!F.length)h+=`<p class="gxn">No project here in the engine's Forward list yet.</p>`;
  else{const T={Buy:0,Hold:0,Wait:0};for(const k of F)if(T[k.p.timing]!=null)T[k.p.timing]++;
    const top=[...F].sort((x,y)=>(y.p.forward_score??-1)-(x.p.forward_score??-1)).slice(0,5);
    h+=`<p class="gxn"><b>${F.length}</b> project${F.length>1?'s':''} scored for the next 12 months · Timing: <b>${T.Buy}</b> Buy · <b>${T.Hold}</b> Hold · <b>${T.Wait}</b> Wait</p>`+
      `<div class="gxl">${top.map(k=>`<div><span>${esc(k.n)}</span><b>${k.p.forward_score!=null?(+k.p.forward_score).toFixed(1):'—'}</b><small>${eng2Pt(k.p.forward_vs_area_pct)} · ${Math.round(k.p.forward_conf_pct||0)}% · ${esc(k.p.timing||'—')}</small></div>`).join('')}</div>`+
      `<button type="button" class="fbt" data-gxfw="${esc(d.en)}">ALL ${F.length} IN THE FORWARD LIST</button>`}
  // Customer Success: the island (Al Khairan First), Business Bay and JVC (Al Barsha South Fourth)
  const ar=a==='al khairan first'?'isl':a==='business bay'?'bb':a==='al barsha south fourth'?'jvc':null;
  if(ar){const X=ar==='isl'?null:ENG2X[ar];if(X&&!X.st)eng2LoadX(ar);
    const K=ar==='isl'?ENG2.keys:X&&X.st===2?X.keys:null;
    if(K){const C=K.filter(k=>k.p.cs_deals>=30).sort((x,y)=>y.p.cs_successful_pct-x.p.cs_successful_pct);
      if(C.length){const row=k=>`<div><span>${esc(k.n)}</span><b style="color:${CSC(k.p.cs_successful_pct)}">${Math.round(k.p.cs_successful_pct)}%</b><small>${fmI(k.p.cs_deals)} deals · ROI ${k.p.cs_median_roi_pct>=0?'+':'−'}${Math.abs(k.p.cs_median_roi_pct).toFixed(1)}%</small></div>`;
        h+=`<p class="gxh">Customer Success · how buyers did</p><p class="gxn"><b>${C.length}</b> building${C.length>1?'s':''} with 30+ deals · most and fewest in profit:</p>`+
          `<div class="gxl">${C.slice(0,3).map(row).join('')}${C.length>5?'<i></i>':''}${C.slice(Math.max(3,C.length-2)).map(row).join('')}</div>`+
          `<button type="button" class="fbt" data-flsw="cs">${flPlan()&&flPlan().cs?'CUSTOMER SUCCESS ON THE MAP: ON':'SHOW CUSTOMER SUCCESS ON THE MAP'}</button>`}}
    else h+=`<p class="gxn">Loading the engine's Customer Success…</p>`}
  return h+`</div>`;
}
// a past year's card: the flow that year, then the year after: its price per m² against Dubai's (DLD medians)
function gdxCardPast(d){
  const yr=d.yr,i=DXB.Y.indexOf(yr),c='#c4b5fd',pct=v=>`${v>=0?'+':'−'}${Math.abs(Math.round(v*100))}%`,kv=(l,v,o)=>`<div${o?' class="add"':''}><span>${l}</span><b>${v}</b></div>`;
  const big=flBig(d.sg==null?'—':pct(d.sg),`SHARE OF DUBAI'S DEALS · ${yr}`,`${fmI(d.tc)} deals in ${yr} · ${fmI(d.tp)} in ${yr-1} · ${d.ex>=0?'+':'−'}${fmI(Math.abs(d.ex))} against its ${yr-1} share`,c);
  const dir=!d.k?'too few deals the year before (under 30)':d.k==='g'?'Forming ↑ · gained share':d.k==='l'?'Cooling ↓ · lost share':'Steady · held its share';
  const p0=d.py&&d.py[i],p1=d.py&&d.py[i+1],D0=DXB.PY[i],D1=DXB.PY[i+1],nx=yr+1,part=nx===2026?' (to 8 Jul)':'';
  const next=p0&&p1&&D0&&D1?(()=>{const a=p1/p0-1,b=D1/D0-1;return `${pct(a)} price per m² in ${nx}${part} · Dubai ${pct(b)} · ${a>b?'beat Dubai':'did not beat Dubai'}`})():'no price data';
  const body=`<div class="fgx">`+kv('Year',`${gvYrS(yr)} · DLD`)+kv('Direction',dir)+kv('The year after',next)+
    kv('Price',p0?`AED ${fmI(p0)}/m² in ${yr} · Dubai AED ${fmI(D0)}/m²`:'—')+
    kv('Deals',(d.dl||[]).map((v,k)=>`${String(DXB.Y[k]).slice(2)}: ${fmI(v)}`).join(' · '))+
    kv('Model','the record from DLD data, not a prediction · today\'s prediction is on 2026')+`</div>`;
  return flShell(c,`GRAVITY · ${yr} · ${d.k==='g'?'MONEY MOVING IN':d.k==='l'?'MONEY MOVING OUT':'DUBAI DISTRICT'}`,d.nm,flGlyphGrav(),big,body,
    flNote(`DLD area ${d.en}. The share is its part of Dubai's registered deals (${fmI(DXB.TY[i])} in ${yr}; ${fmI(DXB.TY[i-1])} in ${yr-1}). Prices: the district's median AED/m²; Dubai's: the districts' medians weighted by their priced deals.`))
}
// the story's three points on the map: the strongest pull, 4503's district, the biggest outflow
function gdxStory(k){
  const yr=gvYear(),D=(gdxData()||[]).filter(d=>d.k),fb=DXB.d.map(r=>Object.assign({en:r[0],nm:r[1]},gdxFlow(r,yr))).filter(d=>d.k),L=D.length?D:fb;if(!L.length)return null;
  const d=k==='gx1'?L.reduce((a,b)=>b.ex>a.ex?b:a):k==='gx3'?L.reduce((a,b)=>b.ex<a.ex?b:a):L.find(d=>d.en==='Al Khairan First');if(!d)return null;
  const v=d.sg==null?'':`${d.sg>=0?'+':'−'}${Math.round(Math.abs(d.sg)*100)}%`,home=d.en==='Al Khairan First';
  return {gdx:D.length?d:null,at:()=>PI.unit.p,col:k==='gx3'?'#b8c4d4':home?'#f5c96b':'#c4b5fd',t:`${k==='gx1'?'Strongest pull':home?'4503\'s district':'Biggest outflow'} · ${d.nm} · ${v}`,
    s:`Share of Dubai's deals, ${gvYrS(yr)}`,h:k==='gx1'?'Strongest pull':home?'4503\'s district':'Biggest outflow',v,s2:`${d.nm} · its share of Dubai's deals`}
}
// the Gravity card's districts: tap one to go there in Gravity (it opens if it is off) and open its card
document.addEventListener('click',e=>{const r=e.target.closest&&e.target.closest('[data-gdxd]');if(!r)return;const en=r.dataset.gdxd,D=gdxData(),d=D&&D.find(x=>x.en===en);
  if(d){gvFocus(d);flOpen({t:'gdx',x:d})}else gvPend(()=>(GDX.D||[]).find(x=>x.en===en))});
// tests: step Gravity by hand (a recording on a slow machine still plays at an even frame rate), read its state, set the view
if(window.__lens){
  window.__lens.gv=(on,ms)=>{GV.man=!!on;if(on&&ms){GV.tt=(GV.tt||performance.now()/1000)+ms/1000;gdxFrame(GV.tt*1000,true)}else if(!on)GV.tt=0;return {ph:GV.ph,M:GV.M,st:GDX.st,pts:GDX.pts.length}};
  window.__lens.gdx=()=>{const top=(GDX.D||[]).filter(d=>d.k).sort((a,b)=>b.ex-a.ex),C=XF.C,pc=(e,n)=>{if(!C)return null;const p=prj(C,[...w2s(e,n),0]);return p.front?[p.X,p.Y]:null};
    const al=top[0]&&C&&GV.ph==='on'?(()=>{const p=pc(top[0].c[0],top[0].c[1]);return p?[+(gdxX(top[0].c[0])-p[0]).toFixed(2),+(gdxY(top[0].c[1])-p[1]).toFixed(2)]:null})():null;
    const nu=C&&GV.ph==='on'?(()=>{const a=pc(GV.e,GV.n),b=pc(GV.e,GV.n+1000);return a&&b?[+(b[0]-a[0]).toFixed(2),+(b[1]-a[1]).toFixed(2)]:null})():null;
    return {on:!!GV.ph,ph:GV.ph,want:GV.want,M:+GV.M.toFixed(3),st:GDX.st,v:GDX.v,fit:GV.fit,d:GV.d,cam:C?{z:+C.z.toFixed(0),el:+XF.el.toFixed(4),az:+XF.az.toFixed(4)}:null,align:al,north1km:nu,
      yr:GDX.yr,n:GDX.D?GDX.D.length:0,top:top.slice(0,6).map(d=>[d.nm,d.ex,d.sg,d.c]),low:top.slice(-4).reverse().map(d=>[d.nm,d.ex,d.sg]),labels:GDX.boxes.length,isl:GDX.isl?GDX.isl.length:0,
      sel:GDX.sel?GDX.sel.nm||GDX.sel.n:null,xr:{P:+XR.P.toFixed(3),want:XR.want,hid:XR.cv?XR.cv.style.visibility:null},mood:typeof v2NavMode==='function'?v2NavMode():null,cls:document.body.classList.contains('gvm'),
      unplaced:DXB.d.filter(r=>!(GDX.geo&&GDX.geo.dist&&GDX.geo.dist[r[0]]&&GDX.geo.dist[r[0]].c)).map(r=>r[0])}};
  window.__lens.gdxView=o=>{if(GV.ph!=='on')return false;GV.tw=null;gvSet(o.s?gvAt(o.e,o.n,gvFoc()/(o.s*SCL)):Object.assign({e:GV.e,n:GV.n,d:GV.d},o));return true};
  window.__lens.gdxXY=(e,n)=>[gdxX(e),gdxY(n)];
  window.__lens.csp=()=>(GDX.csp||[]).map(q=>[+q.X.toFixed(1),+q.Y.toFixed(1),q.k.area||'isl',q.k.n]);
  window.__lens.eng2All=()=>ENG2.all;window.__lens.eng2Acc=()=>ENG2ACC;
}
