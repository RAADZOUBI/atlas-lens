// ---------- X-ray map: the city as a live map you can explore (step 2 of the X-ray plan) ----------
// In X-ray the camera is free: drag to move, wheel or pinch to zoom, right-drag or two fingers to turn, tap for data.
// The layers sit in the Layers panel (group X-ray). Real: buildings and heights, water, roads, metro, schools, clinics, parks,
// shops, mosques, land use and communities (OpenStreetMap, tools/osm_xray.py, hosted on the CDN), wind (live, Open-Meteo).
// Calculated: walk times and the quality of life of each grid cell. DEMO: traffic (a pattern by road type and hour of day
// until live traffic is wired) and the Atlas scores Asset, Pulse and Alpha.
const XMAP_URL=CDN+'289023e7-2c1b-47c4-8be2-18a1f843283a.json';
const XPOP_URL=CDN+'660bee5e-820e-4492-8f20-81988d6cc80d.json';      // people per 100 m round the home: WorldPop 2026 (tools/xr_data.py)
const XM={st:0,d:null,rd:[],cells:[],cm:[],po:[],sts:[],sel:null,metric:'life',prev:'life',mt0:0,hint:0,obj:{},hl:null};
const XF={C:null,T:[0,0,0],d:1000,az:0,el:.3,ptr:new Map(),down:null,moved:false,g:null,anim:null,tool:'hand',tw:null,spin:false,st:0};   // tool, tw, spin: the map tools (shell.js v2Nav)
const XMET=['life','dens','asset','pulse','alpha','pop'];
const XMN={life:'Quality of life',dens:'Built density',asset:'Asset',pulse:'Pulse',alpha:'Alpha',pop:'People'};
const XMC={life:[.133,.773,.545],dens:[.624,.714,.784],asset:[.984,.573,.235],pulse:[.769,.71,.992],alpha:[.545,.361,.965],pop:[.525,.937,.757]};   // the layer style's families (asset: the slate · sand · ember ramp in the shader)
const XPC=[[.133,.773,.545],[.133,.773,.545],[.133,.773,.545],[.133,.773,.545],[.133,.773,.545],[.133,.773,.545]];   // daily life: the six kinds as green dots, their icons tell them apart (Living)
const XPN=['School','Health','Park','Shop','Mosque','Sport'];
const XLC=[[1,.3,.3],[.3,.95,.5],[.35,.62,1]],XLN=['Red Line','Green Line','Blue Line'];
const XRDN=['Motorway','Trunk road','Main road','Secondary road','Local road','Slip road','Street'];
const XRW=[24,18,14,11,8,7,5],XRW2=[26,19,14,10.5,8,6.5,5.5],XRB=[1.15,1.05,.95,.85,.75,.7,.58],XRSP=[30,26,17,14,12,15,8],XRGAP=[46,52,66,80,96,86,170];   // XRW2: the new look's carriageways, metres
const XLUC=[[.357,.549,1],[.97,.44,.44],[.62,.62,.76],[.961,.647,.141],[.133,.773,.545],[.91,.93,.97]];
const XLUN=['Residential','Commercial','Industrial','Under construction','Recreation','Education'];
const XHEX=220;                                   // grid cell: hexagon, 220 m to the corner (0.126 km²)
const xl=(a,b,t)=>a+(b-a)*t;
const xv3=c=>new TW.T.Vector3(c[0],c[1],c[2]);

// ---- the free camera: an orbit round a point on the ground, made into a lens camera so every tag follows it ----
const xfLive=()=>XR.built&&XR.want&&XR.P>=1&&ready&&!flying&&!LIVE.act&&!TW.on&&!(GV&&GV.ph);   // Gravity (gdx.js) drives the camera itself
function xfFrom(C){
  const f=[-C.M[2],-C.M[5],-C.M[8]],t=f[2]<-.03?clamp(-C.z/f[2],80,9000):900;
  XF.T=[C.x+f[0]*t,C.y+f[1]*t,Math.max(0,C.z+f[2]*t)];XF.d=t;
  XF.el=clamp(Math.asin(clamp(-f[2],-1,1)),.08,1.45);XF.az=Math.atan2(-f[1],-f[0]);
}
function xfMake(){
  const ce=Math.cos(XF.el),se=Math.sin(XF.el),ca=Math.cos(XF.az),sa=Math.sin(XF.az),T=XF.T,d=XF.d;
  const f=[-ce*ca,-ce*sa,-se],r=[-sa,ca,0],u=[-ca*se,-sa*se,ce];
  return {x:T[0]+d*ce*ca,y:T[1]+d*ce*sa,z:T[2]+d*se,M:[r[0],u[0],-f[0],r[1],u[1],-f[1],r[2],u[2],-f[2]],p:R[cur],
    hd:norm(Math.atan2(f[0],f[1])*R2D+HROT),pitch:-XF.el*R2D,free:true};
}
function xfApply(){XF.d=clamp(XF.d,60,16000);XF.el=clamp(XF.el,Math.max(.08,Math.asin(Math.min(1,25/XF.d))),1.45);XF.C=xfMake();dirty=true}
function xfStart(){
  if(XF.C||XF.anim)return;const C=S.cam;if(!C)return;
  xfFrom(C);XF.C=xfMake();document.body.classList.add('xfree');stopTour();xmHint(0);xmUI();dirty=true;
}
// back to the film's camera at stop j (the lens's own path), then go on
function xfBack(j,done){
  if(XF.anim)return;XF.tw=null;XF.spin=false;if(!XF.C){if(done)done();return}
  const T=TW.T,C0=XF.C,C1=camAt(R[j]),q=M=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().set(M[0],M[1],M[2],0,M[3],M[4],M[5],0,M[6],M[7],M[8],0,0,0,0,1));
  const far=Math.hypot(C1.x-C0.x,C1.y-C0.y,C1.z-C0.z);
  XF.anim={t0:performance.now(),dur:clamp(700+far*.12,900,1800),C0,C1,q0:q(C0.M),q1:q(C1.M),K0:KY,K1:.5/Math.tan(fovAt(R[j])*D2R/2),j,done};
}
// the map tools: a step of the free camera, eased (a second press adds to the step in flight); f gets the state to step from
function xfTo(f,dur=420){
  if(!xfLive())return false;xfStart();if(!XF.C||XF.anim)return false;
  const c=XF.tw?XF.tw.b:{T:XF.T.slice(),d:XF.d,az:XF.az,el:XF.el},b=Object.assign({T:c.T.slice(),d:c.d,az:c.az,el:c.el},f(c));
  b.d=clamp(b.d,60,16000);b.el=clamp(b.el,Math.max(.08,Math.asin(Math.min(1,25/b.d))),1.45);
  XF.tw={t0:performance.now(),dur,a:{T:XF.T.slice(),d:XF.d,az:XF.az,el:XF.el},b};dirty=true;return true;
}
function xfStep(){
  const now=performance.now();
  if(XF.tw&&XF.C&&!XF.anim){const W=XF.tw,k=ease(clamp((now-W.t0)/W.dur,0,1));
    XF.T=[xl(W.a.T[0],W.b.T[0],k),xl(W.a.T[1],W.b.T[1],k),xl(W.a.T[2],W.b.T[2],k)];XF.d=Math.exp(xl(Math.log(W.a.d),Math.log(W.b.d),k));
    XF.az=xl(W.a.az,W.b.az,k);XF.el=xl(W.a.el,W.b.el,k);xfApply();if(k>=1)XF.tw=null}
  else if(XF.tw&&!XF.C)XF.tw=null;
  // spin: a slow turn round the point in the middle, until a hand takes the map
  if(XF.spin&&XF.C&&!XF.anim&&!XF.tw&&!XF.ptr.size&&xfLive()){const dt=Math.min(.05,(now-(XF.st||now))/1000);XF.az-=dt*.16;xfApply()}
  XF.st=now;if(XF.spin&&!XF.C&&!XF.anim)XF.spin=false;
  const A=XF.anim;if(!A)return;
  const k=ease(clamp((performance.now()-A.t0)/A.dur,0,1)),T=TW.T,m=new T.Matrix4().makeRotationFromQuaternion(A.q0.clone().slerp(A.q1,k)).elements;
  const M=[m[0],m[4],m[8],m[1],m[5],m[9],m[2],m[6],m[10]];
  KY=xl(A.K0,A.K1,k);KX=KY*9/16;
  XF.C={x:xl(A.C0.x,A.C1.x,k),y:xl(A.C0.y,A.C1.y,k),z:xl(A.C0.z,A.C1.z,k),M,p:R[A.j],hd:norm(Math.atan2(-M[2],-M[5])*R2D+HROT),pitch:Math.asin(clamp(-M[8],-1,1))*R2D,free:true};
  dirty=true;
  if(k>=1){XF.anim=null;XF.C=null;document.body.classList.remove('xfree');xmUI();dirty=true;if(A.done)A.done()}
}
// screen point (client px) to a ray, and to the ground at height h
function xfRay(C,X,Y){
  const r=stage.getBoundingClientRect(),u=(X-r.left-G.ox)/G.dw,v=(Y-r.top-G.oy)/G.dh,xs=(u-.5)/KX,ys=(.5-v)/KY,M=C.M;
  return [M[0]*xs+M[1]*ys-M[2],M[3]*xs+M[4]*ys-M[5],M[6]*xs+M[7]*ys-M[8]];
}
function xfHit(C,X,Y,h=0){const d=xfRay(C,X,Y);if(d[2]>-1e-4)return null;const t=(h-C.z)/d[2];return t>0&&t<80000?[C.x+d[0]*t,C.y+d[1]*t,h]:null}

// input: in X-ray the stage is the map
// (the buyer's map-layer marks are buttons too: a tap on one opens its card, it doesn't grab the map)
const xfOn=e=>xfLive()&&!e.target.closest('.lb,button,a,input,select,textarea,#gflt .fp,#gflt .flvt,#gflt .flyg,#gflt .flbs,#gflt .flsg,#gflt .flci,#gflt .flgw');
stage.addEventListener('pointerdown',e=>{
  if(!xfOn(e)||e.button>2)return;
  e.preventDefault();try{stage.setPointerCapture(e.pointerId)}catch(_){}
  XF.ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});XF.g=null;XF.tw=null;XF.spin=false;
  if(XF.ptr.size===1){XF.down={x:e.clientX,y:e.clientY,t:performance.now(),btn:e.button,mods:e.ctrlKey||e.shiftKey||e.altKey||e.metaKey};XF.moved=false}
},true);
stage.addEventListener('pointermove',e=>{
  const P=XF.ptr.get(e.pointerId);if(!P||!xfLive())return;
  if(!XF.moved&&Math.hypot(e.clientX-XF.down.x,e.clientY-XF.down.y)<6&&XF.ptr.size<2)return;
  XF.moved=true;xfStart();if(!XF.C||XF.anim)return;
  if(XF.ptr.size===1){
    const dx=e.clientX-P.x,dy=e.clientY-P.y;
    if(XF.down.btn===2||XF.down.mods||XF.tool==='rot'){XF.az-=dx*.0055;XF.el+=dy*.0045}   // the Rotate tool: a plain drag turns
    else{const C=XF.C,a=xfHit(C,P.x,P.y,XF.T[2]),b=xfHit(C,e.clientX,e.clientY,XF.T[2]);if(a&&b){XF.T[0]+=a[0]-b[0];XF.T[1]+=a[1]-b[1]}}
  }
  P.x=e.clientX;P.y=e.clientY;
  if(XF.ptr.size===2){
    const [p1,p2]=[...XF.ptr.values()],cx=(p1.x+p2.x)/2,cy=(p1.y+p2.y)/2,ds=Math.hypot(p2.x-p1.x,p2.y-p1.y),an=Math.atan2(p2.y-p1.y,p2.x-p1.x);
    if(XF.g){
      const C=XF.C,a=xfHit(C,XF.g.cx,XF.g.cy,XF.T[2]),k=XF.g.ds/Math.max(ds,1);
      XF.d*=k;XF.az+=an-XF.g.an;XF.el+=(cy-XF.g.cy)*.0035;
      const b=xfHit(xfMake(),cx,cy,XF.T[2]);if(a&&b){XF.T[0]+=a[0]-b[0];XF.T[1]+=a[1]-b[1]}
    }
    XF.g={cx,cy,ds,an};
  }
  xfApply();
},true);
const xfUp=e=>{
  if(!XF.ptr.has(e.pointerId))return;XF.ptr.delete(e.pointerId);XF.g=null;
  if(e.type==='pointerup'&&!XF.moved&&XF.ptr.size===0&&XF.down&&performance.now()-XF.down.t<700&&xfLive()&&!S.meas.on)xmPick(e.clientX,e.clientY);   // measuring: the tap is a point
};
stage.addEventListener('pointerup',xfUp,true);stage.addEventListener('pointercancel',xfUp,true);
stage.addEventListener('contextmenu',e=>{if(xfLive())e.preventDefault()});
stage.addEventListener('wheel',e=>{
  if(!(XR.want&&XR.P>0))return;
  e.preventDefault();e.stopImmediatePropagation();if(!xfLive())return;xfStart();if(!XF.C||XF.anim)return;XF.tw=null;XF.spin=false;
  const C=XF.C,g=xfHit(C,e.clientX,e.clientY,XF.T[2]),d2=clamp(XF.d*Math.exp(clamp(e.deltaY,-150,150)*.0016),60,16000),k=d2/XF.d;
  if(g){XF.T[0]=g[0]+(XF.T[0]-g[0])*k;XF.T[1]=g[1]+(XF.T[1]-g[1])*k}
  XF.d=d2;xfApply();
},{capture:true,passive:false});

// ---- data: OpenStreetMap layers from the CDN, built once ----
async function xmLoad(){
  if(XM.st)return;XM.st=1;
  const pp=fetch(XPOP_URL).then(r=>r.ok?r.json():null).catch(()=>null);
  try{const r=await fetch(XMAP_URL);if(!r.ok)throw new Error('http '+r.status);XM.d=await r.json();xmBuild();XM.st=2}
  catch(e){XM.st=-1;(window.__lensErr=window.__lensErr||[]).push('xmap '+String(e).slice(0,160))}
  const pj=await pp;if(XM.st===2&&pj&&pj.b64)try{xmPop(pj)}catch(e){(window.__lensErr=window.__lensErr||[]).push('xpop '+String(e).slice(0,160))}
  if(shownL>=0&&XR.want)renderIntel(shownL,false);
}
const xmPts=(a,i)=>{const P=[];let x=0,y=0;for(let k=i;k+1<a.length;k+=2){if(k===i){x=a[k];y=a[k+1]}else{x+=a[k];y+=a[k+1]}P.push([x,y])}return P};
const xmS=P=>P.map(p=>xrS(p[0],p[1]));
const xmIn=(x,y,P)=>{let c=false;for(let i=0,k=P.length-1;i<P.length;k=i++){const a=P[i],b=P[k];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const xmW=(x,y)=>s2w(x,y);                         // scene to world metres
const xmHome=()=>XR.U.uHome.value;
const xmWalk=m=>Math.max(1,Math.round(m*1.3/80));  // minutes on foot: straight line x 1.3, 80 m a minute
const xmDrive=m=>Math.max(1,Math.round(m*1.4/450)); // minutes by car in town: x 1.4, 27 km/h with lights
// quality of life, 0-10, calculated from OpenStreetMap places: metro, park, shop and mosque on foot; school and clinic by car.
// The buyer lens changes the weights (End-user: school and park first; Investor: metro and shops)
function xmLife(c,b){
  const fw=t=>clamp((30-t)/22,0,1),fd=t=>clamp((20-t)/14,0,1),f=[fw(c.walk[0]),fd(c.drive[1]),fd(c.drive[2]),fw(c.walk[3]),fw(c.walk[4]),fw(c.walk[5])];
  const w=b==='enduser'?[.12,.3,.2,.23,.12,.03]:b==='investor'||b==='yield'||b==='flipper'?[.35,.12,.12,.13,.23,.05]:[.25,.2,.17,.18,.15,.05];
  return 10*f.reduce((a,x,i)=>a+x*w[i],0);
}

function xmBuild(){
  const D=XM.d,T=TW.T,nm=i=>i>=0?D.nm[i]:'';
  // roads, metro: ribbons on the ground (metro on its viaduct, 14 m up)
  XM.rd=D.rd.map((r,i)=>({c:r[0],one:r[1],n:nm(r[2]),P:xmS(xmPts(r,3)),i}));
  XM.rd.forEach(r=>{let L=0;for(let k=1;k<r.P.length;k++)L+=Math.hypot(r.P[k][0]-r.P[k-1][0],r.P[k][1]-r.P[k-1][1]);r.L=L});
  xmRoads();
  XM.mt=D.mt.map(m=>({l:m[0],con:m[1],P:xmS(xmPts(m,2))}));
  XM.sts=D.st.map(s=>{const [x,y]=xrS(s[0],s[1]);return {x,y,n:nm(s[2]),l:s[3],con:s[4]}});
  if(mtOn()){xmGroup('xmetro',30);mtLoad()}else xmMetro();   // ?bones: the metro rebuilt (xmetro.js)
  XM.po=D.po.map(p=>{const [x,y]=xrS(p[1],p[2]);return {c:p[0],x,y,n:nm(p[3])}});
  xmPois();
  XM.cm=D.cm.map(c=>({n:nm(c[0]),P:xmPts(c,1)}));      // communities stay in world metres (point-in-polygon)
  XM.lu=D.lu.map(l=>({c:l[0],P:xmPts(l,1)}));
  xmZones();xmGrid();xmWind();xaBuild();
  XM.t0=performance.now();
}
function xmGroup(id,ro){const g=new TW.T.Group();g.renderOrder=ro||0;XR.scene.add(g);XM.obj[id]=g;return g}

// roads: a glowing line per road; cars as light streaks, light blue coming towards you, deep blue going away (DEMO pattern; Access is blue)
function xmRibbon(lines){
  const T=TW.T;let n=0;for(const l of lines)n+=Math.max(0,l.P.length-1);
  const pos=new Float32Array(n*12),aR=new Float32Array(n*16),aD=new Float32Array(n*8),aP=new Float32Array(n*16),idx=new Uint32Array(n*6);
  let v=0,s=0;
  for(const l of lines){
    let u=0;
    for(let i=0;i+1<l.P.length;i++){
      const a=l.P[i],b=l.P[i+1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<.3)continue;
      const ux=dx/L,uy=dy/L,nx=-uy*l.w/2,ny=ux*l.w/2,V=[[a[0]+nx,a[1]+ny,u,1],[a[0]-nx,a[1]-ny,u,-1],[b[0]+nx,b[1]+ny,u+L,1],[b[0]-nx,b[1]-ny,u+L,-1]];
      for(let k=0;k<4;k++){const q=v+k;pos.set([V[k][0],V[k][1],l.z||0],q*3);aR.set([V[k][2],V[k][3],l.c,l.one],q*4);aD.set([ux,uy],q*2);aP.set(l.p,q*4)}
      idx.set([v,v+1,v+2,v+1,v+3,v+2],s*6);v+=4;s++;u+=L;
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos.slice(0,v*3),3));g.setAttribute('aR',new T.BufferAttribute(aR.slice(0,v*4),4));
  g.setAttribute('aD',new T.BufferAttribute(aD.slice(0,v*2),2));g.setAttribute('aP',new T.BufferAttribute(aP.slice(0,v*4),4));
  g.setIndex(new T.BufferAttribute(idx.slice(0,s*6),1));return g;
}
const XRV2=`attribute vec4 aR,aP;attribute vec2 aD;varying vec4 vR,vP;varying vec2 vD;varying vec3 vW;
void main(){vR=aR;vP=aP;vD=aD;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
function xmRoads(){
  const g=xmRibbon(XM.rd.map(r=>({P:r.P,w:LK2?XRW2[r.c]*(r.one?.62:1):XRW[r.c]*(r.one?.62:1)*2.4,c:r.c,one:r.one,p:[XRSP[r.c],XRGAP[r.c],XRB[r.c],r.i]})));
  const m=xrMat(`uniform float uTraf,uSelRoad,uDataA,uLiveDim,uQ;varying vec4 vR,vP;varying vec2 vD;varying vec3 vW;
    float xh(float n){return fract(sin(n*91.7)*43758.55);}
    void main(){
      float d=distance(vW.xy,uHome);if(d>uReveal)discard;
      float u=vR.x,v=vR.y,one=vR.w,br=vP.z;
      float core=exp(-v*v*20.),glow=exp(-v*v*3.5)*.3;
      vec3 col=mix(vec3(.45,.8,1.),vec3(.4,.55,.7),uQ)*(core*.9+glow*(1.-.7*uQ))*br*mix(1.1,.5,uQ);col*=mix(vec3(1.),vec3(1.5,1.38,1.2),uLit)*(1.-.8*uLiveDim);
      float lane=v>0.?1.:-1.,dirn=one>.5?1.:lane,lc=one>.5?exp(-v*v*25.):exp(-(abs(v)-.18)*(abs(v)-.18)*100.);
      float gap=vP.y/max(uTraf,.06),s=u*dirn-uTime*vP.x+xh(vP.w*7.31+lane)*gap,m=mod(s,gap),Lc=9.+4.*br;
      float car=m<Lc?pow(max(m,0.)/Lc,1.6):0.,fu=fwidth(u);
      car=mix(car,.45*Lc/gap,smoothstep(.4,1.6,fu/Lc));
      vec2 tc=normalize(uCam.xy-vW.xy);vec3 cc=dot(vD*dirn,tc)>0.?vec3(.663,.765,1.):vec3(.31,.5,1.);
      col+=cc*car*lc*3.*clamp(uTraf,0.,1.6)*(.5+.5*br)*mix(1.,.55,uQ);
      if(abs(vP.w-uSelRoad)<.5)col+=vec3(1.)*(core*1.2+glow);   // the picked road: a white halo
      col=xrWave(col,d);
      gl_FragColor=vec4(xrFog(col,vW,.55)*uDataA,1.);
    }`,{add:true,u:{uTraf:{value:1},uSelRoad:{value:-1},uDataA:{value:0},uLiveDim:{value:0},uQ:{value:LK2?1:0}}},XRV2);
  XM.roadMat=m;const me=new TW.T.Mesh(g,m);me.frustumCulled=false;me.renderOrder=12;xmGroup('xroad',12).add(me);
}
// metro: Red and Green lines on their viaducts, trains as light (DEMO timing); the Blue Line dashed, opens 2029
function xmMetro(){
  const g=xmRibbon(XM.mt.map((m,i)=>({P:m.P,w:9,c:m.l,one:m.con,z:14,p:[22,1700,1,i]})));
  const m=xrMat(`uniform float uDataA;varying vec4 vR,vP;varying vec2 vD;varying vec3 vW;
    void main(){
      float d=distance(vW.xy,uHome);if(d>uReveal)discard;
      float u=vR.x,v=vR.y,con=vR.w;int l=int(vR.z+.5);
      vec3 c=l==0?vec3(1.,.3,.3):l==1?vec3(.3,.95,.5):vec3(.35,.62,1.);
      float core=exp(-v*v*3.);
      if(con>.5){float dsh=step(.5,fract(u/60.));gl_FragColor=vec4(xrFog(c*core*.75*dsh,vW,.5)*uDataA,1.);return;}
      float m=mod(u-uTime*vP.x+vP.w*517.,vP.y),tr=m<120.?1.-abs(m/60.-1.)*.4:0.;
      vec3 col=c*(.2+.65*core)+vec3(1.,.97,.9)*tr*core*1.3;
      col=xrWave(col,d);gl_FragColor=vec4(xrFog(col,vW,.5)*uDataA,1.);
    }`,{add:true,u:{uDataA:{value:0}}},XRV2);
  XM.metroMat=m;const me=new TW.T.Mesh(g,m);me.frustumCulled=false;me.renderOrder=30;
  const grp=xmGroup('xmetro',30);grp.add(me);
  grp.add(xmDots(XM.sts.map(s=>[s.x,s.y,14,s.l+10+(s.con?10:0)]),13,31));
}
// points that keep a size on screen: daily life (cat 0-5), metro stations (10-12 open, 20-22 building)
function xmDots(list,px,ro){
  const T=TW.T,g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const a=new Float32Array(list.length*4);list.forEach((p,i)=>a.set(p,i*4));
  g.setAttribute('aC',new T.InstancedBufferAttribute(a,4));g.instanceCount=list.length;
  const PC=XPC.concat([[0,0,0],[0,0,0],[0,0,0],[0,0,0]]).concat(XLC).map(xv3);
  const m=xrMat(`uniform vec3 uPC[13];uniform float uDataA,uSelDot,uSelSet;varying vec2 vQ;varying float vC,vI;varying vec3 vW;
    void main(){
      float d=distance(vW.xy,uHome);if(d>uReveal)discard;
      float r=length(vQ);if(r>1.)discard;
      float k=vC>=20.?vC-10.:vC;vec3 c=uPC[int(k+.5)];
      float ring=smoothstep(.16,0.,abs(r-.62)),dot=smoothstep(.42,.3,r),halo=exp(-r*r*3.)*.25;
      float a=vC>=20.?ring*.8:dot+ring*.55+halo;
      vec3 col=c*a*1.5;
      if(abs(vI-uSelDot)<.5&&abs(uSelSet-${ro}.)<.5)col+=vec3(1.,.85,.45)*(ring+dot)*1.4;
      gl_FragColor=vec4(xrFog(col,vW,.4)*uDataA,1.);
    }`,{add:true,u:{uPC:{value:PC},uDataA:{value:0},uSelDot:{value:-1},uSelSet:{value:-1},uVP:{value:new T.Vector2(1,1)}}},
    `attribute vec4 aC;uniform vec2 uVP;varying vec2 vQ;varying float vC,vI;varying vec3 vW;
    void main(){
      vec4 c=projectionMatrix*viewMatrix*vec4(aC.xyz,1.);float dist=distance(aC.xyz,uCam);
      float s=${px.toFixed(1)}*clamp(2400./dist,.5,1.35);
      c.xy+=position.xy*s/uVP*2.*c.w;vQ=position.xy;vC=aC.w;vI=float(gl_InstanceID);vW=aC.xyz;gl_Position=c;
    }`);
  const me=new T.Mesh(g,m);me.frustumCulled=false;me.renderOrder=ro;me.userData.list=list;return me;
}
function xmPois(){
  if(!LK2){xmGroup('xlife',28).add(XM.poiMesh=xmDots(XM.po.map(p=>[p.x,p.y,7,p.c]),7.5,28));return}
  // the new look: an icon per kind of place; large if named and within 1.5 km of 4503, middle if named, small if not
  const H=xmHome();xmGroup('xlife',28).add(XM.poiMesh=xmIcons(XM.po.map(p=>[p.x,p.y,7,p.c,p.n?(Math.hypot(p.x-H.x,p.y-H.y)<1500?2:1):0]),28));
}
// one family of icons for daily life: white glyphs in an atlas, each tinted by its kind in the shader
function xmAtlas(){
  const T=TW.T,S=64,cv=document.createElement('canvas');cv.width=S*6;cv.height=S;const g=cv.getContext('2d');
  g.strokeStyle='#fff';g.fillStyle='#fff';g.lineWidth=5;g.lineCap='round';g.lineJoin='round';
  const at=(k,f)=>{g.save();g.translate(k*S+S/2,S/2);f();g.restore()};
  at(0,()=>{g.beginPath();g.moveTo(0,-10);g.quadraticCurveTo(-9,-15,-18,-12);g.lineTo(-18,12);g.quadraticCurveTo(-9,9,0,13);g.quadraticCurveTo(9,9,18,12);g.lineTo(18,-12);g.quadraticCurveTo(9,-15,0,-10);g.closePath();g.stroke();
    g.beginPath();g.moveTo(0,-10);g.lineTo(0,13);g.stroke()});                                           // school: an open book
  at(1,()=>{g.fillRect(-5,-16,10,32);g.fillRect(-16,-5,32,10)});                                         // health: a cross
  at(2,()=>{g.beginPath();g.arc(0,-5,12,0,Math.PI*2);g.fill();g.fillRect(-3,3,6,15)});                   // park: a tree
  at(3,()=>{g.fillRect(-13,-5,26,20);g.lineWidth=4;g.beginPath();g.arc(0,-5,7,Math.PI,0);g.stroke()});   // shop: a bag
  at(4,()=>{g.beginPath();g.arc(-2,1,15,0,Math.PI*2);g.fill();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(5,-3,12,0,Math.PI*2);g.fill();
    g.globalCompositeOperation='source-over'});                                                           // mosque: a crescent
  at(5,()=>{g.fillRect(-11,-3,22,6);g.fillRect(-18,-11,6,22);g.fillRect(12,-11,6,22)});                 // sport: a dumbbell
  const t=new T.CanvasTexture(cv);t.colorSpace=T.NoColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;return t;
}
function xmIcons(list,ro){
  const T=TW.T,g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const a=new Float32Array(list.length*4),b=new Float32Array(list.length);list.forEach((p,i)=>{a.set(p.slice(0,4),i*4);b[i]=p[4]});
  g.setAttribute('aC',new T.InstancedBufferAttribute(a,4));g.setAttribute('aS',new T.InstancedBufferAttribute(b,1));g.instanceCount=list.length;
  const m=xrMat(`uniform vec3 uPC[6];uniform sampler2D uAt;uniform float uDataA,uSelDot,uSelSet;varying vec2 vQ;varying float vC,vI,vS;varying vec3 vW;
    void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;float r=length(vQ);if(r>1.)discard;
      vec3 c=uPC[int(vC+.5)];float gm=texture2D(uAt,vec2((vC+.5+vQ.x*.5)/6.,.5+vQ.y*.5)).a;
      float ring=smoothstep(.11,0.,abs(r-.88)),halo=exp(-r*r*2.2)*.1;
      vec3 col=c*(gm*1.5+ring*(.35+.2*vS)+halo);
      if(abs(vI-uSelDot)<.5&&abs(uSelSet-${ro}.)<.5)col+=vec3(1.)*(ring+gm)*1.3;   // picked: a white halo
      gl_FragColor=vec4(xrFog(col,vW,.4)*uDataA,1.);}`,
    {add:true,u:{uPC:{value:XPC.map(xv3)},uAt:{value:xmAtlas()},uDataA:{value:0},uSelDot:{value:-1},uSelSet:{value:-1},uVP:{value:new T.Vector2(1,1)}}},
    `attribute vec4 aC;attribute float aS;uniform vec2 uVP;varying vec2 vQ;varying float vC,vI,vS;varying vec3 vW;
    void main(){vec4 c=projectionMatrix*viewMatrix*vec4(aC.xyz,1.);float dist=distance(aC.xyz,uCam);
      float s=(aS>1.5?19.:aS>.5?14.5:10.5)*clamp(2400./dist,.7,1.3);
      c.xy+=position.xy*s/uVP*2.*c.w;vQ=position.xy;vC=aC.w;vS=aS;vI=float(gl_InstanceID);vW=aC.xyz;gl_Position=c;}`);
  const me=new T.Mesh(g,m);me.frustumCulled=false;me.renderOrder=ro;me.userData.list=list;return me;
}

// communities (outlines) and land use (fills: residential, commercial, industrial, under construction, recreation, education)
function xmZones(){
  const T=TW.T,grp=xmGroup('xzone',3),pos=[],cat=[];
  for(const l of XM.lu){
    const P=xmS(l.P).map(p=>new T.Vector2(p[0],p[1]));if(P.length<3)continue;
    for(const f of T.ShapeUtils.triangulateShape(P,[]))for(const k of f){pos.push(P[k].x,P[k].y,0);cat.push(l.c)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aK',new T.Float32BufferAttribute(cat,1));
  const m=xrMat(`uniform vec3 uLC[6];uniform float uDataA,uQ;varying vec3 vW;varying float vK;
    void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;
      vec2 w=xrW(vW.xy);float s=(w.x-w.y)/30.,f=abs(fract(s)-.5),fw=fwidth(s);
      float h=(1.-smoothstep(fw*.5,fw*1.5,f))*(1.-smoothstep(.15,.45,fw));
      vec3 c=uLC[int(vK+.5)]*(1.-.5*xrSh(vW.xy));gl_FragColor=vec4(xrFog(xrWave(c,d),vW,1.),(.07*(1.-uQ)+h*mix(.13,.2,uQ))*uDataA);}`,{u:{uLC:{value:XLUC.map(xv3)},uDataA:{value:0},uQ:{value:LK2?1:0}}},
    `attribute float aK;varying vec3 vW;varying float vK;void main(){vK=aK;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`);
  const me=new T.Mesh(g,m);me.frustumCulled=false;me.renderOrder=3;grp.add(me);XM.zoneMat=m;
  const lp=[];for(const c of XM.cm){const P=xmS(c.P);for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];lp.push(a[0],a[1],.8,b[0],b[1],.8)}}
  const lg2=new T.BufferGeometry();lg2.setAttribute('position',new T.Float32BufferAttribute(lp,3));
  const lm=xrMat(`uniform float uDataA;varying vec3 vW;void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;gl_FragColor=vec4(xrFog(vec3(.8,.9,1.),vW,.6),.32*uDataA);}`,{u:{uDataA:{value:0}}});
  const li=new T.LineSegments(lg2,lm);li.frustumCulled=false;li.renderOrder=7;grp.add(li);XM.cmMat=lm;
}

// the data grid: hexagons over the land within 6.5 km of 4503, each with real counts and calculated walk times
function xmGrid(){
  const T=TW.T,H=xmHome(),[he,hn]=xmW(H.x,H.y),R0=XHEX,W3=Math.sqrt(3),cells=[],key={};
  const land=MAP.land.map(r=>{const P=[];for(let i=0;i<r.length;i+=2)P.push([r[i],r[i+1]]);return P});
  const isl=[];for(let i=0;i<MAP.island[0].length;i+=2)isl.push([MAP.island[0][i],MAP.island[0][i+1]]);
  const onLand=(e,n)=>xmIn(e,n,isl)||land.some(P=>xmIn(e,n,P));
  const ax=(e,n)=>{const q=(2/3*e)/R0,r=(-1/3*e+W3/3*n)/R0;let x=q,z=r,y=-x-z,rx=Math.round(x),ry=Math.round(y),rz=Math.round(z);
    const dx=Math.abs(rx-x),dy=Math.abs(ry-y),dz=Math.abs(rz-z);if(dx>dy&&dx>dz)rx=-ry-rz;else if(dy<=dz)rz=-rx-ry;return [rx,rz]};
  const ctr=(q,r)=>[R0*1.5*q,R0*W3*(r+q/2)];
  const [q0,r0]=ax(he,hn);
  for(let q=q0-22;q<=q0+22;q++)for(let r=r0-24;r<=r0+24;r++){
    const [e,n]=ctr(q,r);if(Math.hypot(e-he,n-hn)>6500||!onLand(e,n))continue;
    const c={q,r,e,n,i:cells.length,isl:xmIn(e,n,isl)?1:0,nb:0,fa:0,hm:0,con:0};key[q+','+r]=c;cells.push(c);
  }
  // buildings: count, floor area (footprint x floors of 3.5 m), tallest
  for(let i=0;i<BI.length;i+=9){
    const e=(BI[i]+BI[i+4])/2,n=(BI[i+1]+BI[i+5])/2,c=key[ax(e,n).join(',')];if(!c)continue;
    const w=Math.hypot(BI[i+2]-BI[i],BI[i+3]-BI[i+1]),d=Math.hypot(BI[i+4]-BI[i+2],BI[i+5]-BI[i+3]),h=BI[i+8];
    c.nb++;c.fa+=w*d*Math.max(1,Math.round(h/3.5));c.hm=Math.max(c.hm,h);
  }
  // land use under construction (OSM): share of the cell's sample points
  const site=XM.lu.filter(l=>l.c===3).map(l=>{let a=1e9,b=1e9,c2=-1e9,d=-1e9;for(const p of l.P){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c2=Math.max(c2,p[0]);d=Math.max(d,p[1])}return {P:l.P,bb:[a,b,c2,d]}});
  for(const c of cells){let k=0;for(const [oe,on] of [[0,0],[90,0],[-90,0],[0,90],[0,-90]]){const e=c.e+oe,n=c.n+on;if(site.some(l=>e>=l.bb[0]&&e<=l.bb[2]&&n>=l.bb[1]&&n<=l.bb[3]&&xmIn(e,n,l.P)))k++}c.con=k/5}
  // nearest by category: metro (open), school, health, park, shop, mosque
  const near=(c,list)=>{let b=1e9,o=null;for(const p of list){const d=Math.hypot(p.e-c.e,p.n-c.n);if(d<b){b=d;o=p}}return [b,o]};
  const W=(x,y)=>{const [e,n]=xmW(x,y);return [e,n]};
  const byCat=[0,1,2,3,4].map(k=>XM.po.filter(p=>p.c===k).map(p=>{const [e,n]=W(p.x,p.y);return {e,n,name:p.n}}));
  const metro=XM.sts.filter(s=>!s.con).map(s=>{const [e,n]=W(s.x,s.y);return {e,n,name:s.n,l:s.l}});
  const burj=[-7467,-1405];
  for(const c of cells){
    const nm=[near(c,metro)].concat(byCat.map(L=>near(c,L)));
    c.walk=nm.map(x=>xmWalk(x[0]));c.drive=nm.map(x=>xmDrive(x[0]));c.near=nm.map(x=>x[1]&&x[1].name);
    c.life=xmLife(c,null);
    const far=c.fa/(1.5*W3*R0*R0);c.far=far;c.dens=clamp(far/2.5,0,1);
    const hs=(twHash('c'+c.q+','+c.r)-.5);
    c.asset=clamp(10*(.42*(1-clamp(Math.hypot(c.e-burj[0],c.n-burj[1])/11000,0,1))+.22*clamp(c.hm/180,0,1)+.18*c.dens+.12*c.isl)+hs*1.6+2,1,10);
    c.pulse=clamp(10*(.45*c.con+.35*c.isl+.2*(.5+hs))+1,1,10);
    c.alpha=clamp(5+(c.life-c.asset)*.6+hs*1.2,1,10);
  }
  XM.cells=cells;XM.ckey=key;XM.ax=ax;
  // tiles and columns: one instance per cell; values for every metric, so switching animates
  const hex=[];for(let k=0;k<6;k++){const a=k*Math.PI/3;hex.push([Math.cos(a),Math.sin(a)])}
  const tg=new T.InstancedBufferGeometry(),tp=[],tl=[];
  for(let k=0;k<6;k++){const a=hex[k],b=hex[(k+1)%6];for(const p of [[0,0],a,b]){const [x,y]=dirS(p[0]*R0*.97,p[1]*R0*.97);tp.push(x/SCL,y/SCL,0);tl.push(p[0]*.97,p[1]*.97)}}
  tg.setAttribute('position',new T.Float32BufferAttribute(tp,3));tg.setAttribute('aL',new T.Float32BufferAttribute(tl,2));
  const aC=new Float32Array(cells.length*4),aV=new Float32Array(cells.length*4),aV2=new Float32Array(cells.length*4);
  cells.forEach((c,i)=>{const [x,y]=xrS(c.e,c.n);aC.set([x,y,i,c.isl],i*4);aV.set([c.life/10,c.dens,c.asset/10,c.pulse/10],i*4);aV2.set([c.alpha/10,0,0,0],i*4)});
  for(const g of [tg]){g.setAttribute('aC',new T.InstancedBufferAttribute(aC,4));g.setAttribute('aV',new T.InstancedBufferAttribute(aV,4));g.setAttribute('aV2',new T.InstancedBufferAttribute(aV2,4));g.instanceCount=cells.length}
  // asset (the price grid): slate below Creek Harbour's own cells, sand about the same, ember above (Value, layer style)
  const aIs=cells.filter(c=>c.isl),aRef=aIs.length?aIs.reduce((s,c)=>s+c.asset,0)/aIs.length/10:.5;
  // the span: the spread of the cells round 4503 (within 3 km), so near neighbours still split into slate and ember
  const aH=xmHome(),aNb=cells.filter(c=>{const [x,y]=xrS(c.e,c.n);return Math.hypot(x-aH.x,y-aH.y)<3000}).map(c=>c.asset/10),
    aMu=aNb.reduce((s,v)=>s+v,0)/Math.max(1,aNb.length),aSd=Math.sqrt(aNb.reduce((s,v)=>s+(v-aMu)*(v-aMu),0)/Math.max(1,aNb.length)),aSpan=Math.min(.22,Math.max(.035,aSd*1.1));
  const pick=`uniform float uRef,uSpan;float xmVal(vec4 v,vec4 v2,float m){return m<.5?v.x:m<1.5?v.y:m<2.5?v.z:m<3.5?v.w:m<4.5?v2.x:v2.y;}
    vec3 xmRamp(float v){float t=clamp((v-uRef)/uSpan,-1.,1.);return t<0.?mix(vec3(.914,.863,.776),vec3(.58,.64,.72),-t):mix(vec3(.914,.863,.776),vec3(.984,.573,.235),t);}
    vec3 xmCol(float m,float v){return m<.5?vec3(.133,.773,.545):m<1.5?vec3(.624,.714,.784):m<2.5?xmRamp(v):m<3.5?vec3(.769,.71,.992):m<4.5?vec3(.545,.361,.965):vec3(.525,.937,.757);}`;
  const U={uMet:{value:0},uMet0:{value:0},uMix:{value:1},uSelCell:{value:-1},uDataA:{value:0},uRef:{value:aRef},uSpan:{value:aSpan}};
  const tm=xrMat(pick+`uniform float uMet,uMet0,uMix,uSelCell,uDataA;varying vec2 vL;varying vec4 vC,vV,vV2;varying vec3 vW;
    void main(){
      float d=distance(vW.xy,uHome);if(d>uReveal)discard;
      float v=mix(xmVal(vV,vV2,uMet0),xmVal(vV,vV2,uMet),uMix);vec3 c=mix(xmCol(uMet0,xmVal(vV,vV2,uMet0)),xmCol(uMet,xmVal(vV,vV2,uMet)),uMix);
      vec2 p=abs(vL);float e=.84-max(p.y,dot(p,vec2(.866,.5))),fe=fwidth(e),ln=1.-smoothstep(fe*.5,fe*1.8,e);
      bool sel=abs(vC.z-uSelCell)<.5;
      float pa=step(1.5,uMet)*step(uMet,2.5),vb=mix(v,.4+.22*(clamp((v-uRef)/uSpan,-1.,1.)+1.),pa);   // the price grid: slate dim, sand mid, ember bright
      vec3 col=c*(.05+.6*vb*vb)+c*ln*(.2+.5*vb)+(sel?vec3(1.)*(ln*1.6+.12):vec3(0.));
      float so=xrSh(vW.xy);col*=1.-.72*so;
      float a=((.1+.5*vb*vb)*(1.-smoothstep(4500.,6500.,d))+ln*.22+(sel?.3:0.))*(1.-.25*so);
      gl_FragColor=vec4(xrFog(xrWave(col,d),vW,.8),clamp(a,0.,1.)*uDataA);
    }`,{u:U},`attribute vec2 aL;attribute vec4 aC,aV,aV2;varying vec2 vL;varying vec4 vC,vV,vV2;varying vec3 vW;
    void main(){vL=aL;vC=aC;vV=aV;vV2=aV2;vec4 w=vec4(position.xy+aC.xy,1.2,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`);
  const tiles=new T.Mesh(tg,tm);tiles.frustumCulled=false;tiles.renderOrder=4;
  // columns: a thin light per cell, its height the value
  const cg0=new T.CylinderGeometry(4.5,4.5,1,6,1,false);cg0.rotateX(Math.PI/2);cg0.translate(0,0,.5);
  const cg=new T.InstancedBufferGeometry();cg.index=cg0.index;for(const k of ['position','normal','uv'])cg.setAttribute(k,cg0.getAttribute(k));
  cg.setAttribute('aC',tg.getAttribute('aC'));cg.setAttribute('aV',tg.getAttribute('aV'));cg.setAttribute('aV2',tg.getAttribute('aV2'));cg.instanceCount=cells.length;
  const cm=xrMat(pick+`uniform float uMet,uMet0,uMix,uSelCell,uDataA;varying vec4 vC;varying float vV,vZ;varying vec3 vW;
    void main(){
      float d=distance(vW.xy,uHome);if(d>uReveal||vV<.12)discard;
      vec3 c=mix(xmCol(uMet0,vV),xmCol(uMet,vV),uMix);bool sel=abs(vC.z-uSelCell)<.5;
      float fc=1.-smoothstep(1200.,5200.,distance(vW,uCam));
      vec3 col=c*(.15+.9*vZ*vZ)*(.4+vV)*(.45+.55*fc)+(sel?vec3(1.,.9,.6)*1.2:vec3(0.));
      gl_FragColor=vec4(xrFog(xrWave(col,d),vW,.6)*uDataA*(1.-smoothstep(4000.,6200.,d))*${LK2?'.6':'1.'},1.);   // the new look: columns quieter
    }`,{u:U,add:true,dt:true},pick+`uniform float uMet,uMet0,uMix;attribute vec4 aC,aV,aV2;varying vec4 vC;varying float vV,vZ;varying vec3 vW;
    void main(){
      float v=mix(xmVal(aV,aV2,uMet0),xmVal(aV,aV2,uMet),uMix);vC=aC;vV=v;vZ=position.z;
      vec4 w=vec4(position.xy+aC.xy,position.z*(6.+170.*v*v),1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
    }`);
  const cols=new T.Mesh(cg,cm);cols.frustumCulled=false;cols.renderOrder=29;
  const grp=xmGroup('xgrid',4);grp.add(tiles);grp.add(cols);XM.gridU=U;XM.gridAV2=tg.getAttribute('aV2');
}
// people: each 100 m cell of the WorldPop grid goes into the hexagon under its centre; tiles and columns linear in people
function xmPop(pj){
  const b=atob(pj.b64),n=pj.nx,H=pj.H,dx=pj.dx;
  for(const c of XM.cells)c.pop=0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*2,v=b.charCodeAt(k)|(b.charCodeAt(k+1)<<8);if(!v)continue;
    const c=XM.ckey[XM.ax(-H+(i+.5)*dx,-H+(j+.5)*dx).join(',')];if(c)c.pop+=v}
  // the scale: the 95th percentile of the cells (the densest 5% read full)
  const v=XM.cells.map(c=>c.pop).sort((x,y)=>x-y),cap=Math.max(300,v[Math.floor(v.length*.95)]);XM.popCap=cap;
  const a=XM.gridAV2;XM.cells.forEach((c,i)=>a.setY(i,Math.sqrt(Math.min(1,c.pop/cap))));a.needsUpdate=true;XM.pop=pj;
  if(shownL>=0&&XR.want)renderIntel(shownL,false);
}
// wind: live direction and speed from the lens's weather; streaks drift over the city
function xmWind(){
  const T=TW.T,N=520,aB=new Float32Array(N*2*4),aE=new Float32Array(N*2);
  for(let i=0;i<N;i++){const x=(Math.random()-.5)*9000,y=(Math.random()-.5)*9000,z=40+Math.random()*320,s=Math.random();
    aB.set([x,y,z,s],i*8);aB.set([x,y,z,s],i*8+4);aE[i*2]=0;aE[i*2+1]=1}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(N*6),3));
  g.setAttribute('aB',new T.BufferAttribute(aB,4));g.setAttribute('aE',new T.BufferAttribute(aE,1));
  const U={uWind:{value:new T.Vector3(1,0,0)},uWC:{value:new T.Vector2()},uWA:{value:0}};
  const m=xrMat(`uniform float uWA;varying float vE;varying vec3 vW;void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;gl_FragColor=vec4(vec3(.796,.835,.882)*vE*vE*${LK2?'.32':'.55'}*uWA,1.);}`,{add:true,dt:true,u:U},
    `attribute vec4 aB;attribute float aE;uniform vec3 uWind;uniform vec2 uWC;varying float vE;varying vec3 vW;
    void main(){float L=9000.;vec2 p=aB.xy+uWind.xy*(uTime*uWind.z+aB.w*L);p=uWC+mod(p-uWC+L*.5,L)-L*.5;
      vec3 w=vec3(p+uWind.xy*aE*(60.+50.*fract(aB.w*7.3)),aB.z);vE=aE;vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`);
  const l=new T.LineSegments(g,m);l.frustumCulled=false;l.renderOrder=45;xmGroup('xwind',45).add(l);XM.windU=U;
}

// ---- every frame ----
function xmFrame(now){
  xfStep();
  if(XM.st!==2)return;
  const U=XR.U,a=clamp((performance.now()-XM.t0)/900,0,1);
  // (in Gravity's colours, XR.gvL: the roads and the metro only)
  for(const id in XM.obj){const o=XM.obj[id];o.visible=subOn(id)&&!(id==='xwind'&&!S.wx)&&!(id==='xlife'&&FLREADY&&flStop(base()))&&!(XR.gvL&&id!=='xroad'&&id!=='xmetro');o.traverse(x=>{if(x.material&&x.material.uniforms&&x.material.uniforms.uDataA)x.material.uniforms.uDataA.value=a})}
  if(XR.city)XR.city.visible=subOn('xbld');
  // traffic by hour (DEMO): morning and evening peaks, quiet at night; the hour is the day bar's
  const h=sunT()/60,pk=(c,w)=>Math.exp(-((h-c)*(h-c))/(2*w*w));
  XM.roadMat.uniforms.uTraf.value=XR.gvL?0:.55+.25*clamp((h-5.5)/3,0,1)*clamp((24.5-h)/3,0,1)+.7*pk(8,1.1)+.8*pk(18.3,1.5);   // no cars in Gravity
  xtFrame(now);
  xaFrame(now);
  mtFrameX(now);
  // grid metric: blend over 0.6 s
  const G2=XM.gridU,mi=XMET.indexOf(XM.metric),m0=XMET.indexOf(XM.prev);G2.uMet.value=mi;G2.uMet0.value=m0;G2.uMix.value=ease(clamp((performance.now()-XM.mt0)/600,0,1));
  // the dots keep their size on screen
  const vp=new TW.T.Vector2(G0.W,G0.H);XR.scene.traverse(o=>{if(o.material&&o.material.uniforms&&o.material.uniforms.uVP)o.material.uniforms.uVP.value=vp});
  // wind: blowing towards wd+180, speed made visible (x12)
  if(S.wx){const b=(S.wx.wd+180)*D2R,[x,y]=dirS(Math.sin(b),Math.cos(b));XM.windU.uWind.value.set(x,y,Math.max(.4,S.wx.ws/3.6)*12);
    const C=S.cam;if(C)XM.windU.uWC.value.set(XF.C?XF.T[0]:C.x,XF.C?XF.T[1]:C.y);XM.windU.uWA.value=a}
}

// ---- tap for data ----
function xmPick(X,Y,raw){
  if(bnOn()&&!raw){bnPick(X,Y);return}
  if(raw&&BN.sel){BN.sel=null;bnHL()}
  const C=S.cam;if(!C)return;
  const r=stage.getBoundingClientRect(),sx=X-r.left,sy=Y-r.top,H=xmHome();
  const near=(pts,max)=>{let b=max,o=-1;pts.forEach((p,i)=>{const s=prj(C,p);if(!s.front)return;const d=Math.hypot(s.X-sx,s.Y-sy);if(d<b){b=d;o=i}});return o};
  let sel=null;
  const hb=UNIT45,hc=[(hb[0]+hb[3])/2,(hb[1]+hb[4])/2,(hb[2]+hb[5])/2];
  if(near([hc],22)===0)sel={k:'home'};
  if(!sel&&subOn('xmetro')&&XM.st===2){const i=near(XM.sts.map(s=>[s.x,s.y,s.mt?(s.mt.lvl>0?s.mt.z+5:2):14]),22);if(i>=0)sel={k:'st',i}}
  if(!sel&&subOn('xlife')&&XM.st===2){const i=near(XM.po.map(p=>[p.x,p.y,7]),13);if(i>=0)sel={k:'po',i}}
  if(!sel&&subOn('xbld')){
    const T=TW.T,rc=new T.Raycaster(),ndc=new T.Vector2(sx/G0.W*2-1,-(sy/G0.H*2-1));rc.setFromCamera(ndc,XR.cam);
    const hits=rc.intersectObjects([XR.city,XR.burj].filter(Boolean),false);
    if(hits.length){const h=hits[0];sel=h.object===XR.burj?{k:'burj'}:{k:'bld',i:h.instanceId}}
  }
  const g=xfHit(C,X,Y,0);
  if(!sel&&g&&subOn('xroad')&&XM.st===2){
    let b=1e9,o=-1;for(const rd of XM.rd){const w=XRW[rd.c]*.5+10,P=rd.P;
      for(let k=1;k<P.length;k++){const a=P[k-1],c=P[k],dx=c[0]-a[0],dy=c[1]-a[1],L2=dx*dx+dy*dy||1,t=clamp(((g[0]-a[0])*dx+(g[1]-a[1])*dy)/L2,0,1),d=Math.hypot(a[0]+dx*t-g[0],a[1]+dy*t-g[1]);if(d<w&&d<b){b=d;o=rd.i}}}
    if(o>=0)sel={k:'road',i:o}
  }
  if(!sel&&g&&subOn('xgrid')&&XM.st===2){const [e,n]=xmW(g[0],g[1]),c=XM.ckey[XM.ax(e,n).join(',')];if(c)sel={k:'cell',i:c.i}}
  if(!sel&&g){const [e,n]=xmW(g[0],g[1]);sel={k:'spot',e,n}}
  if(!sel)return;
  XM.sel=sel;xmHL();
  if(shownL>=0)renderIntel(shownL,false);ib.scrollTop=0;xmChip();
  say(xmTitle(sel));
}
function xmHL(){
  const s=XM.sel,U=XR.U;
  U.uSelB.value=s&&s.k==='bld'?s.i:-1;
  if(XM.roadMat)XM.roadMat.uniforms.uSelRoad.value=s&&s.k==='road'?s.i:-1;
  if(XM.gridU)XM.gridU.uSelCell.value=s&&s.k==='cell'?s.i:-1;
  XR.scene.traverse(o=>{const u=o.material&&o.material.uniforms;if(u&&u.uSelDot){const set=o.renderOrder;u.uSelSet.value=s&&((s.k==='st'&&set===31)||(s.k==='po'&&set===28))?set:-1;u.uSelDot.value=s&&(s.k==='st'||s.k==='po')?s.i:-1}});
}
const xmCommunity=(e,n)=>{const c=XM.cm.find(c=>xmIn(e,n,c.P));if(c)return c.n;let isl=[];for(let i=0;i<MAP.island[0].length;i+=2)isl.push([MAP.island[0][i],MAP.island[0][i+1]]);return xmIn(e,n,isl)?'Dubai Creek Harbour':''};
function xmTitle(s){
  if(s.k==='home')return 'Home 4503';if(s.k==='burj')return 'Burj Khalifa';
  if(s.k==='st')return XM.sts[s.i].n+' metro';if(s.k==='po')return XM.po[s.i].n||XPN[XM.po[s.i].c];
  if(s.k==='road')return XM.rd[s.i].n||XRDN[XM.rd[s.i].c];if(s.k==='cell')return 'Grid cell';
  if(s.k==='bld'){const b=XR.B[s.i];return s.i===XR.cw2?'Creek Waters 2':s.i===XR.cw1?'Creek Waters 1':b[6]===3?'Podium · Creek Waters':'Building'}
  return 'This spot';
}
// the card for what was tapped, at the top of the intel panel
function xmSelHTML(){
  const s=XM.sel;if(!s)return '';
  const H=xmHome(),dist=(x,y)=>Math.hypot(x-H.x,y-H.y),wk=d=>`${fmD(d)} · ${xmWalk(d)} min walk`,R2=(a,b)=>rw(a,b);
  const dm='<span class="xdm">DEMO</span>';
  const bars=(o)=>`<div class="xsc">${[['Asset','mkt',o.asset,1],['Life','life',o.life,0],['Pulse','pls',o.pulse,1],['Alpha','grav',o.alpha,1]].map(([n,c,v,d])=>
    `<div style="--c:var(--${c})"><span>${n}${d?'':' <i>calculated</i>'}</span><i class="t"><b style="width:${(v*10).toFixed(0)}%"></b></i><b>${v.toFixed(1)}</b></div>`).join('')}</div>`;
  const cellAt=(x,y)=>{const [e,n]=xmW(x,y),c=XM.ckey&&XM.ckey[XM.ax(e,n).join(',')];return c};
  const lifeOf=c=>c?xmLife(c,S.buyer):null;
  const scores=c=>c?bars({asset:c.asset,life:lifeOf(c),pulse:c.pulse,alpha:c.alpha})+`<p class="sig">Atlas scores ${dm} · Life is calculated from OpenStreetMap places${S.buyer?' for the '+BUY[S.buyer].n+' lens':''}; new districts can be missing some.</p>`:'';
  let t=xmTitle(s),sub='',h='';
  if(s.k==='home'){sub='Creek Waters 2 · level 45';const c=cellAt(H.x,H.y);
    h=R2('Home','3 bed · 1,552 ft² · west corner')+R2('Tower','54 floors · 82% built (DLD, Jul 2026)')+R2('Handover','Dec 2027')+scores(c)}
  else if(s.k==='burj'){const [x,y]=xrS(-7467,-1405),[he,hn]=xmW(H.x,H.y);sub='828 m · Downtown Dubai';h=R2('From 4503',`${fmD(dist(x,y))} · ${fmB(norm(Math.atan2(-7467-he,-1405-hn)*R2D))}`)}
  else if(s.k==='st'){const q=XM.sts[s.i];sub=q.mt?q.mt.lines.map(k=>XLN[k]).join(' · ')+(q.con?' · opens 2029':''):XLN[q.l]+(q.con?' · opens 2029':'');
    h=q.mt?mtCard(q):R2('From 4503',wk(dist(q.x,q.y)))+R2('Status',q.con?'Under construction':'Open')}
  else if(s.k==='po'){const q=XM.po[s.i],[e,n]=xmW(q.x,q.y);sub=XPN[q.c]+(xmCommunity(e,n)?' · '+xmCommunity(e,n):'');h=R2('From 4503',wk(dist(q.x,q.y)))}
  else if(s.k==='bld'){const b=XR.B[s.i],[e,n]=xmW(b[0],b[1]),c=cellAt(b[0],b[1]);sub=(xmCommunity(e,n)||'Dubai')+(b[6]>=2?' · Emaar':'');
    h=R2('Height',`${Math.round(b[5])} m · about ${Math.max(1,Math.round(b[5]/3.5))} floors`)+R2('Footprint',`${Math.round(b[2]*b[3]).toLocaleString('en-US')} m²`)+R2('From 4503',wk(dist(b[0],b[1])))+
      (s.i===XR.cw2?R2('Status','54 floors · 82% built (DLD, Jul 2026) · handover Dec 2027'):s.i===XR.cw1?R2('Status','Handover Q3 2027'):'')+scores(c)}
  else if(s.k==='road'){const q=XM.rd[s.i],mid=q.P[Math.floor(q.P.length/2)],tr=XM.roadMat.uniforms.uTraf.value;
    const cg=XT.live?xtNear(mid[0],mid[1]):-1;
    sub=XRDN[q.c]+(q.one?' · one way':'');h=R2('Length in view',fmD(q.L))+R2('From 4503',fmD(dist(mid[0],mid[1])))+
      (XT.live?R2('Traffic now',cg>=0?`${XTC[cg]} · live, Mapbox`:'no live reading here'):R2('Traffic now',`${tr>1.2?'Heavy':tr>.8?'Busy':tr>.5?'Moving':'Light'} ${dm}`))}
  else if(s.k==='cell'){const c=XM.cells[s.i],nm=c.near;sub=(xmCommunity(c.e,c.n)||'Dubai')+' · 0.13 km²';
    h=R2('Buildings',`${c.nb} · tallest ${Math.round(c.hm)} m`)+R2('Built density',`${c.far.toFixed(2)} floor area ratio`)+
      R2('Metro',`${c.walk[0]} min walk · ${esc(nm[0]||'')}`)+R2('School',`${c.drive[1]} min drive`)+R2('Clinic',`${c.drive[2]} min drive`)+R2('Park',`${c.walk[3]} min walk`)+R2('Supermarket',`${c.walk[4]} min walk`)+
      R2('Quality of life',`${c.life.toFixed(1)} / 10 · calculated`)+
      (XM.pop?rw('People',`≈ ${Math.round(c.pop).toLocaleString('en-US')} · ${Math.round(c.pop/.1258).toLocaleString('en-US')} a km²`,'Modelled: WorldPop 2026, 100 m; it spreads people over built ground, so new tower districts like Creek Harbour read low'):'')+scores(c)}
  else{const [x,y]=xrS(s.e,s.n);sub=xmCommunity(s.e,s.n)||'Dubai';h=R2('From 4503',wk(dist(x,y)))}
  h+=xsRows(s)+xaRows(s);
  return `<section class="sc xsel" data-sec="xsel" style="--c:var(--lock)"><div class="sh"><button class="tg" aria-expanded="true"><i class="chev"></i><span class="st">${esc(t)}</span><span class="ss">${esc(sub)}</span></button><button class="si" data-xsel="x" aria-label="Close">×</button></div><div class="sb">${h}</div></section>`;
}
// the grid's colour scale with its numbers (the new look)
function xmScale(){
  const k=XM.metric,c=XMC[k].map(v=>Math.round(v*255)).join(','),cap=XM.popCap,n=v=>Math.round(v).toLocaleString('en-US');
  const R={life:['0','5','10'],dens:['0','1.25','2.5+'],asset:['Lower','Creek Harbour','Higher'],pulse:['1','5','10'],alpha:['1','5','10'],pop:cap?['0',n(cap/4),n(cap)+'+']:['','','']}[k];
  const u={life:'Quality of life, 0 to 10 · calculated',dens:'Floor area ratio: floor area over land',asset:'Atlas score against Creek Harbour DEMO',pulse:'Atlas score DEMO',alpha:'Atlas score DEMO',pop:'People in a cell · WorldPop 2026'}[k];
  return `<div class="xlg"><i style="background:${k==='asset'?'linear-gradient(90deg,#94a3b8,#e9dcc6 50%,#fb923c)':`linear-gradient(90deg,rgba(${c},.08),rgba(${c},.55) 55%,rgb(${c}))`}"></i><span>${R[0]}</span><span>${R[1]}</span><span>${R[2]}</span><b>${u}</b></div>`;
}
// the grid's metric, the way back to the stop, and what is loading
function xmKeyHTML(){
  const st=XM.st===1?'<p class="sig">Loading the map data…</p>':XM.st<0?'<p class="sig">Map data could not load: buildings and water only.</p>':'';
  return `<div class="xmet" role="group" aria-label="The data grid shows">${XMET.map(k=>`<button data-xm="${k}" aria-pressed="${XM.metric===k}">${k==='life'?'Life':k==='dens'?'Density':XMN[k]}</button>`).join('')}</div>`+
    (LK2?xmScale():'')+`<p class="sig">Grid: ${XMN[XM.metric]}${XM.metric==='pop'?(XM.pop?' · modelled, WorldPop 2026':' · no data'):XM.metric==='life'||XM.metric==='dens'?'':' <span class="xdm">DEMO</span>'} · tap a cell for its numbers.</p>`+st;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-xm],[data-xsel],#xback');if(!b)return;
  if(b.dataset.xm){if(XM.metric!==b.dataset.xm){XM.prev=XM.metric;XM.metric=b.dataset.xm;XM.mt0=performance.now()}if(shownL>=0)renderIntel(shownL,false);return}
  if(b.dataset.xsel){XM.sel=null;xmHL();xmChip();if(shownL>=0)renderIntel(shownL,false);return}
  if(b.id==='xback')xfBack(cur);
});
function xmHint(on){const h=$('#xhint');if(!h)return;if(on){h.textContent=isPhone()?'Drag · pinch · two fingers to turn · tap':'Drag to move · scroll to zoom · right-drag to turn · tap anything';h.hidden=false;clearTimeout(XM.hint);XM.hint=setTimeout(()=>{h.hidden=true},6000)}else h.hidden=true}
function xmUI(){const b=$('#xback');if(b)b.hidden=!XF.C||!!XF.anim;if(FLREADY)flSync()}
// phones: the panel sits below the map, so what was tapped also shows in a chip on the map; tap it for the card
function xmChip(){
  if(bnOn()&&(BN.sel||!XM.sel)){bnChip();return}
  const c=$('#xchip');if(!c)return;const s=XM.sel;
  if(!s||!XR.want||!isPhone()){c.hidden=true;return}
  const H=xmHome(),cl=k=>XM.cells[k],cellAt=(x,y)=>{const [e,n]=xmW(x,y);return XM.ckey&&XM.ckey[XM.ax(e,n).join(',')]};
  let sub='';
  const sun=s.sun&&s.sun.v?` · Sun ${(s.sun.v.min/60).toFixed(1)} h`:'';
  if(s.k==='cell'){const q=cl(s.i);sub=`Life ${xmLife(q,S.buyer).toFixed(1)}${sun} · Asset ${q.asset.toFixed(1)} DEMO`}
  else if(s.k==='spot'){const [x,y]=xrS(s.e,s.n);sub=`${xmWalk(Math.hypot(x-H.x,y-H.y))} min walk from 4503${sun} today`}
  else if(s.k==='bld'){const b=XR.B[s.i];sub=`${Math.round(b[5])} m · ${xmWalk(Math.hypot(b[0]-H.x,b[1]-H.y))} min walk from 4503`}
  else if(s.k==='road')sub=XRDN[XM.rd[s.i].c];else if(s.k==='st')sub=XLN[XM.sts[s.i].l];else if(s.k==='po')sub=XPN[XM.po[s.i].c]+sun;
  else if(s.k==='home')sub='3 bed · level 45 · Dec 2027';else if(s.k==='burj')sub='828 m';
  c.innerHTML=`<b>${esc(xmTitle(s))}</b><span>${esc(sub)}</span><em>Details ↓</em>`;c.hidden=false;
}
document.addEventListener('click',e=>{if(!e.target.closest('#xchip'))return;const el=document.querySelector('.xsel');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})});
