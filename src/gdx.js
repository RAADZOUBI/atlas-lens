// ---------- Gravity, all of Dubai, from above (Raed, 5 Dec 2026: "gravity should only be on 2D top view, because it should show full Dubai gravity") ----------
// The Growth lens's Gravity switch opens this map in the lens window: Dubai flat, north up, dark. Each DLD district with enough deals is a well
// if money is moving toward it (its share of Dubai's deals, 1 Jan to 8 Jul 2026, above its 2025 share) or a ring of ripples if money is moving
// away; the size is the deals above or below its share. The grid bends toward the wells and light streams in. A tap opens the district's
// Gravity prediction in the shape of the Atlas Gravity prediction contract (Raed's Drive: 12-ATLAS-GRAVITY-PREDICTION-CONTRACT): type,
// direction, probability, horizon, confidence, drivers, evidence, model, evaluated, data date. The engine's legacy district gravity is shown as
// evidence only (ADR-ATLAS-0002). Close in on Creek Harbour and the island's 22 projects appear as wells of their own (engine.js).
// Geometry: OpenStreetMap (community boundaries, coastline, motorways), Dec 2026, on the CDN like the metro.
const GDX_URL=CDN+'54a7f7f5-0a37-4366-8489-80a0f6a1631c.json';   // tools: the sandbox's geo.py (OSM via Overpass, Nominatim for the rest)
const GDX={on:false,st:0,geo:null,cv:null,x:null,el:null,W:0,H:0,dpr:1,v:null,fit:null,D:null,mx:1,mo:1,pts:[],t:0,k:'',paths:null,mt:null,
  ptr:new Map(),gest:null,sel:null,hov:null,boxes:[],tip:''};
const GDXC=['226,232,255','214,206,255','200,186,253','184,164,252','170,144,250'];   // Gravity's white to violet, as on the island
const gdxDec=a=>{const P=[];let x=0,y=0;for(let i=0;i+1<a.length;i+=2){x+=a[i];y+=a[i+1];P.push([x,y])}return P};
// the districts: the engine's data joined to their place
function gdxData(){
  if(GDX.D||!GDX.geo)return GDX.D;
  const G=GDX.geo.dist||{},D=[];
  for(const r of DXB.d){const g=G[r[0]];if(!g||!g.c)continue;
    D.push({en:r[0],nm:r[1],t25:r[2],t26:r[3],ex:r[4],sg:r[5],k:r[6],p:r[7],n:r[8],ps25:r[9],ps26:r[10],pg:r[11],g2:r[12],cm:r[13],pi:r[14],fw:r[15],rn:r[16],act:r[17],un:r[18],pc:r[19],
      c:g.c,poly:g.p!=null?g.p:null,how:g.m})}
  const act=D.filter(d=>d.k);GDX.mx=Math.max(1,...act.map(d=>d.ex));GDX.mo=Math.max(1,...act.map(d=>-d.ex));
  for(const d of D){d.s=!d.k?0:d.ex>0?Math.sqrt(d.ex/GDX.mx):-Math.sqrt(-d.ex/GDX.mo);d.R=d.k?700+2600*Math.abs(d.s):500}
  GDX.D=D;return D;
}
function gdxLoad(){
  if(GDX.st)return;GDX.st=1;
  fetch(GDX_URL).then(r=>r.ok?r.json():Promise.reject(new Error('http '+r.status))).then(J=>{GDX.geo=J;GDX.st=2;GDX.paths=null;GDX.D=null;GDX.k=''})
    .catch(e=>{GDX.st=-1;(window.__lensErr=window.__lensErr||[]).push('gdx '+String(e).slice(0,140))});
  if(!GDX.mt&&typeof XMT_URL!=='undefined')fetch(XMT_URL).then(r=>r.ok?r.json():null).then(M=>{if(M)GDX.mt=M;GDX.paths=null}).catch(()=>{});
}
// the view: world metres (east, north of the lens's origin) to the lens window, north up
const gdxW=()=>Math.max(1,LW.r-LW.l),gdxH=()=>Math.max(1,LW.b-LW.t);
function gdxFit(){const w=gdxW(),h=gdxH(),E0=-37000,E1=25000,N0=-40000,N1=13000,s=Math.min(w/(E1-E0),h/(N1-N0))*.98;return {e:(E0+E1)/2,n:(N0+N1)/2,s}}
const gdxX=(e)=>LW.l+gdxW()/2+(e-GDX.v.e)*GDX.v.s,gdxY=(n)=>LW.t+gdxH()/2-(n-GDX.v.n)*GDX.v.s;
const gdxE=(X)=>GDX.v.e+(X-LW.l-gdxW()/2)/GDX.v.s,gdxN=(Y)=>GDX.v.n-(Y-LW.t-gdxH()/2)/GDX.v.s;
function gdxZoom(f,X,Y){const v=GDX.v,lo=GDX.fit.s*.7,hi=GDX.fit.s*60;if(X==null){X=LW.l+gdxW()/2;Y=LW.t+gdxH()/2}
  const e=gdxE(X),n=gdxN(Y),s=clamp(v.s*f,lo,hi);v.s=s;v.e=e-(X-LW.l-gdxW()/2)/s;v.n=n+(Y-LW.t-gdxH()/2)/s;GDX.k=''}
// the map tools (+, -, home, north) work the map while it is open
function gdxNav(k){if(!GDX.on||k==='focus')return false;
  if(k==='in'){gdxZoom(1.6);return true}if(k==='out'){gdxZoom(1/1.6);return true}
  if(k==='home'||k==='north'||k==='back'){GDX.v=Object.assign({},GDX.fit);GDX.k='';return true}
  return true}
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
function gdxEls(){
  if(GDX.cv)return;const cv=document.createElement('canvas');cv.id='gdxc';cv.setAttribute('aria-hidden','true');
  const el=document.createElement('div');el.id='gdxin';el.setAttribute('role','application');el.setAttribute('aria-label','Gravity map of Dubai: drag to move, scroll or pinch to zoom, tap an area for its prediction');
  $('#geo').before(cv,el);GDX.cv=cv;GDX.x=cv.getContext('2d');GDX.el=el;
  try{GDX.rm=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  const pos=e=>[e.clientX-el.getBoundingClientRect().left+LW.l,e.clientY-el.getBoundingClientRect().top+LW.t];
  for(const t of ['click','dblclick','pointerdown','pointermove','pointerup','wheel','touchstart','touchmove'])el.addEventListener(t,e=>e.stopPropagation());
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);const [X,Y]=pos(e);GDX.ptr.set(e.pointerId,[X,Y]);GDX.used=1;
    GDX.gest={x0:X,y0:Y,t0:performance.now(),moved:false,n:GDX.ptr.size};e.preventDefault()});
  el.addEventListener('pointermove',e=>{const [X,Y]=pos(e);
    if(!GDX.ptr.has(e.pointerId)){GDX.hov=gdxHit(X,Y);el.style.cursor=GDX.hov?'pointer':'grab';return}
    const old=GDX.ptr.get(e.pointerId),g=GDX.gest;
    if(GDX.ptr.size===1){const dx=X-old[0],dy=Y-old[1];GDX.v.e-=dx/GDX.v.s;GDX.v.n+=dy/GDX.v.s;GDX.k=''}
    else if(GDX.ptr.size===2){const o=[...GDX.ptr.entries()].find(([id])=>id!==e.pointerId)[1],d0=Math.hypot(old[0]-o[0],old[1]-o[1]),d1=Math.hypot(X-o[0],Y-o[1]);
      if(d0>4)gdxZoom(d1/d0,(X+o[0])/2,(Y+o[1])/2)}
    GDX.ptr.set(e.pointerId,[X,Y]);if(g&&Math.hypot(X-g.x0,Y-g.y0)>6)g.moved=true;el.style.cursor='grabbing'});
  const up=e=>{const g=GDX.gest,[X,Y]=pos(e);GDX.ptr.delete(e.pointerId);el.style.cursor='grab';
    if(g&&!g.moved&&g.n===1&&performance.now()-g.t0<500){const h=gdxHit(X,Y);if(h){GDX.sel=h;flOpen(h.isl?{t:'gv',x:h.w}:{t:'gdx',x:h})}else if(FL.tap)flClose()}
    if(!GDX.ptr.size)GDX.gest=null};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('pointerleave',()=>{if(!GDX.ptr.size)GDX.hov=null});
  el.addEventListener('wheel',e=>{e.preventDefault();const [X,Y]=pos(e);gdxZoom(Math.exp(-e.deltaY*.0015),X,Y)},{passive:false});
  el.addEventListener('dblclick',e=>{e.preventDefault();const [X,Y]=pos(e);gdxZoom(2,X,Y)});
}
// the nearest district (or island project when close in) under a point on the screen
function gdxHit(X,Y){
  let b=null,bd=34;
  for(const w of GDX.isl||[]){const d=Math.hypot(gdxX(w.e)-X,gdxY(w.nn)-Y);if(d<bd){bd=d;b={isl:1,w}}}
  if(b)return b;bd=Math.max(30,Math.min(60,900*GDX.v.s));
  for(const d of GDX.D||[]){if(!d.k)continue;const q=Math.hypot(gdxX(d.c[0])-X,gdxY(d.c[1])-Y);if(q<bd){bd=q;b=d}}
  return b;
}
function gdxSet(on){
  if(on){gdxEls();gdxLoad()}
  if(on===GDX.on)return;GDX.on=on;document.body.classList.toggle('gdx',on);
  if(GDX.el)GDX.el.hidden=!on;if(GDX.cv)GDX.cv.hidden=!on;
  if(!on){GDX.pts.length=0;GDX.hov=null;if(FL.tap&&(FL.tap.t==='gdx'||FL.tap.t==='gv'))flClose()}
}
// the pull at a point (metres a second, towards the wells; away from the rings of districts losing share)
function gdxPull(e,n){let fx=0,fy=0;
  for(const d of GDX.Dk){const dx=d.c[0]-e,dy=d.c[1]-n,r=Math.hypot(dx,dy)||1,u=r/(d.R*2.4),f=(d.s>0?d.s*d.s:-.25*d.s*d.s)/(1+u*u);fx+=dx/r*f;fy+=dy/r*f}
  return [fx,fy];
}
function gdxSpawn(p){
  const D=GDX.Dk;let tot=0;for(const d of D)tot+=Math.sqrt(d.t25);let r=Math.random()*tot,d=D[0];for(const q of D){r-=Math.sqrt(q.t25);if(r<=0){d=q;break}}
  const a=Math.random()*Math.PI*2,R=600+Math.random()*2600;p.e=d.c[0]+Math.cos(a)*R;p.n=d.c[1]+Math.sin(a)*R;p.a=-Math.random()*1.2;p.L=5+Math.random()*5;p.tr=[];return p;
}
// the frame
function gdxFrame(ts,man){
  if(!GDX.cv||(GDX.man&&!man))return;const c=GDX.cv,x=GDX.x;
  if(!GDX.on)return;
  const w=c.clientWidth,h=c.clientHeight,dp=Math.min(2,window.devicePixelRatio||1);if(!w||!h)return;
  if(w!==GDX.W||h!==GDX.H||dp!==GDX.dpr){GDX.W=w;GDX.H=h;GDX.dpr=dp;c.width=Math.round(w*dp);c.height=Math.round(h*dp);GDX.k=''}
  const el=GDX.el,lk=`${LW.l}|${LW.t}|${LW.r}|${LW.b}`;if(el._lk!==lk){el._lk=lk;Object.assign(el.style,{left:LW.l+'px',top:LW.t+'px',width:gdxW()+'px',height:gdxH()+'px'});GDX.fit=gdxFit();if(!GDX.v)GDX.v=Object.assign({},GDX.fit)}
  if(!GDX.v){GDX.fit=gdxFit();GDX.v=Object.assign({},GDX.fit)}
  const dt=Math.min(.05,Math.max(0,(ts-(GDX.t||ts))/1000));GDX.t=ts;const T=ts/1000,ph=isPhone();
  x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,w,h);x.save();x.beginPath();x.rect(LW.l,LW.t,gdxW(),gdxH());x.clip();
  x.fillStyle='#04060d';x.fillRect(LW.l,LW.t,gdxW(),gdxH());
  if(GDX.st!==2){x.fillStyle='rgba(226,232,255,.6)';x.font='500 12px "IBM Plex Mono",monospace';x.textAlign='center';x.fillText(GDX.st<0?'The map could not load':'Loading the map of Dubai…',LW.l+gdxW()/2,LW.t+gdxH()/2);x.restore();return}
  const D=gdxData(),P=gdxPaths(),v=GDX.v,s=v.s;GDX.Dk=D.filter(d=>d.k);
  // the ground: the grid, bent towards the wells (recomputed when the view moves)
  if(GDX.k!==`${v.e.toFixed(1)}|${v.n.toFixed(1)}|${s.toFixed(6)}|${w}|${h}`){GDX.k=`${v.e.toFixed(1)}|${v.n.toFixed(1)}|${s.toFixed(6)}|${w}|${h}`;GDX.grid=gdxGrid()}
  x.lineCap='round';x.lineJoin='round';
  for(let b=0;b<5;b++){x.strokeStyle=`rgba(${GDXC[b]},${(.075+.08*b).toFixed(3)})`;x.lineWidth=.6+.3*b;x.stroke(GDX.grid[b])}
  // the base map through the view's transform: coast, big roads, the metro (transport in thin neutral lines; the Blue Line dashed until it opens)
  x.save();x.setTransform(dp*s,0,0,-dp*s,dp*(LW.l+gdxW()/2-v.e*s),dp*(LW.t+gdxH()/2+v.n*s));
  x.lineWidth=1.1/s;x.strokeStyle='rgba(120,150,190,.42)';x.stroke(P.coast);
  x.lineWidth=.9/s;x.strokeStyle='rgba(150,160,178,.16)';x.stroke(P.roads);
  x.lineWidth=1.4/s;x.strokeStyle='rgba(200,210,224,.34)';x.stroke(P.mt);
  x.setLineDash([5/s,4/s]);x.strokeStyle=`rgba(200,210,224,${S.t>=BLUE?.34:.26})`;x.stroke(P.mtc);x.setLineDash([]);
  x.lineWidth=.8/s;for(const d of D){if(d.poly==null)continue;const on=GDX.sel===d||GDX.hov===d;x.strokeStyle=on?'rgba(221,214,254,.75)':'rgba(255,255,255,.045)';if(on)x.lineWidth=1.6/s;x.stroke(P.poly[d.poly]);if(on)x.lineWidth=.8/s}
  x.restore();
  if(s>.004){x.fillStyle='rgba(200,210,224,.4)';for(const st of P.st){const X=gdxX(st[0]),Y=gdxY(st[1]);if(X<LW.l||X>LW.r||Y<LW.t||Y>LW.b)continue;x.beginPath();x.arc(X,Y,s>.02?2.2:1.4,0,Math.PI*2);x.fill()}}
  // the rings: districts losing share send slow ripples out
  x.globalCompositeOperation='lighter';
  for(const d of GDX.Dk){if(d.s>=0)continue;const X=gdxX(d.c[0]),Y=gdxY(d.c[1]),R=d.R*s;if(X<LW.l-R||X>LW.r+R||Y<LW.t-R||Y>LW.b+R)continue;
    for(let k=0;k<2;k++){const u=GDX.rm?.4+k*.3:(((T/4.4)+k/2+d.c[0]*1e-4)%1+1)%1,r=R*(.25+.85*u),a=-d.s*.42*(1-u)*(1-u);if(a<.01)continue;x.beginPath();x.arc(X,Y,r,0,Math.PI*2);x.strokeStyle=`rgba(190,200,215,${a.toFixed(3)})`;x.lineWidth=1;x.stroke()}}
  // the wells: closing rings and a light at the bottom
  for(const d of GDX.Dk){if(d.s<=0)continue;const X=gdxX(d.c[0]),Y=gdxY(d.c[1]),R=d.R*s;if(X<LW.l-R||X>LW.r+R||Y<LW.t-R||Y>LW.b+R)continue;
    const pu=GDX.rm?1:.85+.15*Math.sin(T*1.2+d.c[0]*3e-4);
    for(const [f,a] of [[.95,.1],[.62,.17],[.36,.26]]){x.beginPath();x.arc(X,Y,R*f,0,Math.PI*2);x.strokeStyle=`rgba(${GDXC[f<.5?4:f<.8?2:0]},${(a*(.4+.6*d.s)).toFixed(3)})`;x.lineWidth=f<.5?1.4:1;x.stroke()}
    const g=x.createRadialGradient(X,Y,0,X,Y,R*.55);g.addColorStop(0,`rgba(255,255,255,${(.8*d.s*pu).toFixed(3)})`);g.addColorStop(.25,`rgba(221,214,254,${(.5*d.s*pu).toFixed(3)})`);g.addColorStop(.6,`rgba(139,92,246,${(.2*d.s*pu).toFixed(3)})`);g.addColorStop(1,'rgba(109,40,217,0)');
    x.fillStyle=g;x.beginPath();x.arc(X,Y,R*.55,0,Math.PI*2);x.fill()}
  // the light: it rises where Dubai is busy and runs towards the pull, faster as it nears a well
  if(!GDX.rm){const N=ph?110:260;while(GDX.pts.length<N)GDX.pts.push(gdxSpawn({}));
    for(const p of GDX.pts){if(!gdxStep(p,dt)){gdxSpawn(p);continue}if(p.a<0||p.tr.length<2)continue;
      const f=clamp(p.f||0,0,1),a=Math.min(1,p.a/.8)*Math.min(1,(p.L-p.a)/1)*(.35+.6*f);if(a<.02)continue;
      x.beginPath();x.moveTo(gdxX(p.tr[0][0]),gdxY(p.tr[0][1]));for(let i=1;i<p.tr.length;i++)x.lineTo(gdxX(p.tr[i][0]),gdxY(p.tr[i][1]));x.lineTo(gdxX(p.e),gdxY(p.n));
      x.strokeStyle=`rgba(${GDXC[Math.min(4,Math.floor(f*5))]},${a.toFixed(3)})`;x.lineWidth=1+1.1*f;x.stroke()}}
  // close in on Creek Harbour: the island's projects as wells of their own
  GDX.isl=null;if(s>.09){const R=engGravity(),L=[];for(const r of R){const p=r.p,X=gdxX(p.e),Y=gdxY(p.nn);if(X<LW.l||X>LW.r||Y<LW.t||Y>LW.b)continue;L.push({n:r.n,e:p.e,n2:p.nn,o:r,X,Y})}
    GDX.isl=L.map(q=>({n:q.n,e:q.e,nn:q.n2,o:q.o,X:q.X,Y:q.Y}));
    for(const q of GDX.isl){const gv=(q.o.g.v||0)/10,r=Math.max(5,(30+60*gv)*s);
      for(const f of [1,.55]){x.beginPath();x.arc(q.X,q.Y,r*f,0,Math.PI*2);x.strokeStyle=`rgba(${GDXC[f<1?4:1]},${(.25+.5*gv).toFixed(3)})`;x.lineWidth=1;x.stroke()}
      const g=x.createRadialGradient(q.X,q.Y,0,q.X,q.Y,r*.6);g.addColorStop(0,`rgba(255,255,255,${(.7*gv).toFixed(3)})`);g.addColorStop(1,'rgba(139,92,246,0)');x.fillStyle=g;x.beginPath();x.arc(q.X,q.Y,r*.6,0,Math.PI*2);x.fill()}}
  x.globalCompositeOperation='source-over';
  gdxLabels(x,ph);gdxKey(x,ph);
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
  const v=GDX.v,s=v.s,B=[0,1,2,3,4].map(()=>new Path2D()),cell=46,st=cell/s,w=gdxW(),h=gdxH();
  const e0=gdxE(LW.l)-st,e1=gdxE(LW.r)+st,n0=gdxN(LW.b)-st,n1=gdxN(LW.t)+st,W=GDX.Dk.filter(d=>d.s>0);
  const disp=(e,n)=>{let dx=0,dy=0,dep=0;for(const d of W){const ax=d.c[0]-e,ay=d.c[1]-n,r=Math.hypot(ax,ay)||1,u=r/d.R;if(u>3)continue;const g=u*Math.exp(-u*u)*2.3,A=.42*d.R*Math.pow(d.s,.6);dx+=ax/r*A*g;dy+=ay/r*A*g;dep=Math.max(dep,d.s*Math.exp(-u*u))}return [e+dx,n+dy,dep]};
  const line=(ax,ay,bx,by)=>{const L=Math.hypot(bx-ax,by-ay),k=Math.max(2,Math.ceil(L*s/12));let pv=null;
    for(let i=0;i<=k;i++){const [e,n,dep]=disp(ax+(bx-ax)*i/k,ay+(by-ay)*i/k),X=gdxX(e),Y=gdxY(n);
      if(pv){const b=Math.min(4,Math.floor((dep+pv.d)/2*5*.999)),p=B[b];p.moveTo(pv.X,pv.Y);p.lineTo(X,Y)}pv={X,Y,d:dep}}};
  for(let e=Math.floor(e0/st)*st;e<=e1;e+=st)line(e,n0,e,n1);for(let n=Math.floor(n0/st)*st;n<=n1;n+=st)line(e0,n,e1,n);
  return B;
}
// what the names must keep clear of: the key, the hint line, the map tools
function gdxObst(ph){const B=[{x:LW.l+12,y:LW.b-12-(ph?30:84),w:ph?250:390,h:ph?30:84}];if(!ph&&!GDX.used)B.push({x:LW.l+8,y:LW.t+8,w:400,h:18});
  const nv=$('#v2nav');if(nv&&nv.getClientRects().length){const r=nv.getBoundingClientRect(),a=GDX.cv.getBoundingClientRect();B.push({x:r.left-a.left-6,y:r.top-a.top-6,w:r.width+12,h:r.height+12})}
  if(GDX.sbr)B.push(GDX.sbr);return B}
// names: the strongest pulls in view, then the biggest losses, then the one tapped or under the pointer; chips never overlap
function gdxLabels(x,ph){
  const B=gdxObst(ph),L=[],inV=d=>{const X=gdxX(d.c[0]),Y=gdxY(d.c[1]);return X>LW.l+8&&X<LW.r-8&&Y>LW.t+8&&Y<LW.b-8};
  const up=GDX.Dk.filter(d=>d.s>0&&inV(d)).sort((a,b)=>b.ex-a.ex),dn=GDX.Dk.filter(d=>d.s<0&&inV(d)).sort((a,b)=>a.ex-b.ex);
  const pick=[...(GDX.sel&&!GDX.sel.isl?[GDX.sel]:[]),...(GDX.hov&&!GDX.hov.isl?[GDX.hov]:[]),...up.slice(0,ph?3:7),...dn.slice(0,ph?1:3)];
  const seen=new Set();x.textBaseline='middle';
  for(const d of pick){if(seen.has(d))continue;seen.add(d);const X=gdxX(d.c[0]),Y=gdxY(d.c[1]),gain=d.s>0,v=d.sg==null?'':`${d.sg>=0?'+':'−'}${Math.round(Math.abs(d.sg)*100)}%`;
    const nm=d.nm.toUpperCase();x.font='600 9px "IBM Plex Sans",sans-serif';const w1=x.measureText(nm).width+nm.length*1.1;x.font='700 14px Rajdhani,"IBM Plex Sans",sans-serif';const w2=x.measureText(v).width;
    const W=Math.round(w1+w2+30),H=22,R=Math.max(10,d.R*GDX.v.s*.4);let at=null;
    for(const [ox,oy] of [[0,-R-8-H],[0,R+8],[R+8,-H/2],[-R-8-W,-H/2]]){const b={x:X-(ox===0?W/2:0)+ox,y:Y+oy,w:W,h:H};
      if(b.x<LW.l+4||b.x+W>LW.r-4||b.y<LW.t+4||b.y+H>LW.b-4)continue;if(B.some(o=>b.x<o.x+o.w+4&&b.x+b.w+4>o.x&&b.y<o.y+o.h+4&&b.y+b.h+4>o.y))continue;at=b;break}
    if(!at)continue;B.push(at);const sel=GDX.sel===d||GDX.hov===d;
    x.fillStyle=gain?'rgba(12,8,30,.86)':'rgba(10,14,22,.82)';x.strokeStyle=sel?'#fff':gain?'rgba(196,181,253,.7)':'rgba(170,182,200,.45)';x.lineWidth=sel?1.6:1;
    x.beginPath();x.roundRect?x.roundRect(at.x,at.y,W,H,11):x.rect(at.x,at.y,W,H);x.fill();x.stroke();
    x.font='600 9px "IBM Plex Sans",sans-serif';x.fillStyle=gain?'#ddd6fe':'#b8c4d4';x.textAlign='left';
    if(x.letterSpacing!==undefined)x.letterSpacing='1.1px';x.fillText(nm,at.x+11,at.y+H/2+.5);if(x.letterSpacing!==undefined)x.letterSpacing='0px';
    x.font='700 14px Rajdhani,"IBM Plex Sans",sans-serif';x.fillStyle=gain?'#fff':'#c9d3e0';x.textAlign='right';x.fillText(v,at.x+W-10,at.y+H/2+1)}
  for(const q of GDX.isl||[]){if(!(q.o.rk<=3||q.n==='Creek Waters 2'))continue;const nm=((CISN[q.n]||q.n)+(q.n==='Creek Waters 2'?' · 4503':'')).toUpperCase(),v=engFmt(q.o.g);
    x.font='600 9px "IBM Plex Sans",sans-serif';const W=Math.round(x.measureText(nm).width+nm.length*1.1+46),H=20,at={x:q.X-W/2,y:q.Y-28-H,w:W,h:H};
    if(B.some(o=>at.x<o.x+o.w+4&&at.x+at.w+4>o.x&&at.y<o.y+o.h+4&&at.y+at.h+4>o.y)||at.x<LW.l+4||at.x+W>LW.r-4||at.y<LW.t+4)continue;B.push(at);
    x.fillStyle='rgba(12,8,30,.86)';x.strokeStyle=q.n==='Creek Waters 2'?'#f5b83d':'rgba(196,181,253,.7)';x.lineWidth=1;x.beginPath();x.roundRect?x.roundRect(at.x,at.y,W,H,10):x.rect(at.x,at.y,W,H);x.fill();x.stroke();
    x.fillStyle=q.n==='Creek Waters 2'?'#f5c96b':'#ddd6fe';x.textAlign='left';if(x.letterSpacing!==undefined)x.letterSpacing='1.1px';x.fillText(nm,at.x+10,at.y+H/2+.5);if(x.letterSpacing!==undefined)x.letterSpacing='0px';
    x.font='700 13px Rajdhani,"IBM Plex Sans",sans-serif';x.fillStyle='#fff';x.textAlign='right';x.fillText(v,at.x+W-9,at.y+H/2+1)}
  GDX.boxes=B.filter(b=>b.h!==18);
}
// the live key and the scale, bottom left; the title, top left
function gdxKey(x,ph){
  const l=LW.l+12,b=LW.b-12,pad=10;x.textAlign='left';x.textBaseline='alphabetic';
  const L=ph?[['GRAVITY · WHERE MONEY IS MOVING','t']]:[['GRAVITY · WHERE MONEY IS MOVING','t'],[`Share of Dubai's deals, 1 Jan–${DXB.asof} against 2025 · DLD`,'s'],['','k'],[`Predictions: low confidence until a newer DLD export`,'s']];
  const fT='600 10px "IBM Plex Mono",monospace',fS='500 10.5px "IBM Plex Mono",monospace';let W=0;
  for(const [t,k] of L){x.font=k==='t'?fT:fS;W=Math.max(W,k==='k'?318:x.measureText(t).width+(k==='t'?t.length*1.4:0))}
  W=Math.ceil(W+2*pad);const H=ph?30:84,y0=b-H;x.fillStyle='rgba(6,8,18,.84)';x.strokeStyle='rgba(196,181,253,.28)';x.lineWidth=1;x.beginPath();x.rect(l,y0,W,H);x.fill();x.stroke();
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
  const sg=d.sg,c='#c4b5fd',pct=v=>`${v>=0?'+':'−'}${Math.abs(Math.round(v*100))}%`,fm=v=>v==null?'—':fmI(Math.round(v));
  const has={share:d.sg!=null,price:d.pg!=null,own:d.n>=3,pipe:d.act!=null,renew:d.rn!=null,infra:false,buyers:false},N=7,n=Object.values(has).filter(Boolean).length;
  const conf=Math.round(n/N*.6*100),dir=!d.k?'—':d.k==='g'?'Forming ↑ · gaining share':d.k==='l'?'Cooling ↓ · losing share':'Steady · holding its share';
  const prob=conf>=40&&d.p!=null?`${Math.round(d.p*100)}%`:'insufficient data';
  const big=flBig(sg==null?'—':pct(sg),"SHARE OF DUBAI'S DEALS",`${fmI(d.t26)} deals 1 Jan–${DXB.asof} · ${fmI(d.t25)} in 2025 · ${d.ex>=0?'+':'−'}${fmI(Math.abs(d.ex))} against its 2025 share`,c);
  const kv=(l,v,o)=>`<div${o?' class="add"':''}><span>${l}</span><b>${v}</b></div>`;
  const body=`<div class="fgx">`+kv('Prediction','Price per m² beats Dubai\'s')+kv('Horizon',`12 months from ${DXB.asof}`)+kv('Direction',dir)+
    kv('Probability',`${prob}${conf>=40&&d.p!=null?` · its own ${d.n} past case${d.n===1?'':'s'} weighted with Dubai's ${Math.round(DXB.base[d.k||'f']*100)}% (${DXB.nb[d.k||'f']} cases)`:''}`)+
    kv('Confidence',`${conf}% · ${engLab(conf)||'shown'} · ${n} of ${N} signals · data ${DXB.asof}`)+
    kv('Price',d.ps26?`AED ${fm(d.ps26)}/m² in 2026${d.pg!=null?` · ${pct(d.pg)} on 2025`:''}`:'—')+
    kv('Off-plan',d.act?`${d.act} projects · ${fmI(d.un)} units · ${d.pc!=null?Math.round(d.pc)+'% built on average':''} · register ${DXB.reg}`:'none registered')+
    (d.cm!=null?kv('Owners',`${Math.round(d.cm)}% kept, not flipped · renewals ${d.rn!=null?Math.round(d.rn*100)+'%':'—'}`):'')+
    (d.g2!=null?kv('Engine gravity',`${d.g2} / 100 · legacy evidence, not a prediction`):'')+
    kv('Not in yet','infrastructure dates by district (RTA, Etihad Rail) · buyer inflow by nationality (DLD)',1)+
    kv('Model','lens-gravity 0.1 · empirical, not back-tested')+kv('Evaluated','5 Dec 2026 · expires with the next DLD export')+`</div>`;
  return flShell(c,`GRAVITY · ${d.k==='g'?'MONEY MOVING IN':d.k==='l'?'MONEY MOVING OUT':'DUBAI DISTRICT'}`,d.nm,flGlyphGrav(),big,body,
    flNote(`DLD area ${d.en}. The share is its part of Dubai's registered deals (${fmI(DXB.T26)} from 1 Jan to ${DXB.asof}; ${fmI(DXB.T25)} in 2025). The probability is how often a district's price per m² beat Dubai's in the year after it ${d.k==='g'?'gained':d.k==='l'?'lost':'held'} share, its own years weighted with Dubai's (2008–2025).`))
}
// the story's three points on the map: the strongest pull, 4503's district, the biggest outflow
function gdxStory(k){
  const D=(gdxData()||[]).filter(d=>d.k),fb=DXB.d.filter(r=>r[6]).map(r=>({en:r[0],nm:r[1],ex:r[4],sg:r[5],k:r[6]})),L=D.length?D:fb;if(!L.length)return null;
  const d=k==='gx1'?L.reduce((a,b)=>b.ex>a.ex?b:a):k==='gx3'?L.reduce((a,b)=>b.ex<a.ex?b:a):L.find(d=>d.en==='Al Khairan First');if(!d)return null;
  const v=d.sg==null?'':`${d.sg>=0?'+':'−'}${Math.round(Math.abs(d.sg)*100)}%`,home=d.en==='Al Khairan First';
  return {gdx:D.length?d:null,at:()=>PI.unit.p,col:k==='gx3'?'#b8c4d4':home?'#f5c96b':'#c4b5fd',t:`${k==='gx1'?'Strongest pull':home?'4503\'s district':'Biggest outflow'} · ${d.nm} · ${v}`,
    s:`Share of Dubai's deals, 1 Jan–${DXB.asof} against 2025`,h:k==='gx1'?'Strongest pull':home?'4503\'s district':'Biggest outflow',v,s2:`${d.nm} · its share of Dubai's deals`}
}
function gdxFocus(d){if(!GDX.v)return;GDX.sel=d;GDX.v.e=d.c[0];GDX.v.n=d.c[1];GDX.v.s=Math.max(GDX.v.s,GDX.fit?GDX.fit.s*2.2:.02);GDX.k=''}
// the Gravity card's districts: tap one to find it on the map (and open its card)
document.addEventListener('click',e=>{const r=e.target.closest&&e.target.closest('[data-gdxd]');if(!r)return;const D=gdxData();if(!D)return;
  const d=D.find(x=>x.en===r.dataset.gdxd);if(d&&GDX.on){gdxFocus(d);flOpen({t:'gdx',x:d})}});
