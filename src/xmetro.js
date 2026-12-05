// ---- the metro, rebuilt from OpenStreetMap: only with ?bones for now; the public X-ray keeps today's ----
// The real structure: tracks at their true height (viaduct, ramps, tunnels), a pillar every 30 m, each station's shell at its
// platform's size, entrances, the Blue Line's Emaar Properties station (74 m tall, 38 m wide) as a see-through outline until
// the line opens on 9 Sep 2029 (RTA), trains on a DEMO timetable, 5- and 10-minute walk areas along the streets, labels like a
// transit map. One structure, two finishes: X-ray draws it in light, Bones in white with ink edges.
// Data: tools/metro (metro_data.py, OpenStreetMap Dec 2026) -> metro.json on the CDN.
const XMT_URL=CDN+'bf5f4907-72e3-4877-88d0-f3d5db7d5bb5.json';
const MT={st:0,d:null,tr:[],sts:[],wa:[],pl:[],en:[],lm:null,x:null,b:null,tn:[],xc:null,bc:null,bw:null,sel:-1,bsel:-2,lab:[]};
// Access is blue (layer style, 5 Dec): the lines in the family's three blues (Red mid, Green light, Blue deep); MTH, the RTA colours, only as dots
const MTC=[[.435,.612,.941],[.663,.765,1],[.31,.5,.9]],MTB=['#2f5bc4','#5b86e0','#1d4aa8'],MTH=['#e8423f','#2fb457','#3b78e7'],MTN=['Red Line','Green Line','Blue Line'],MTP='#1d4aa8';   // MTP: Bones' planned outlines, dark enough to read on water too
const MT_W=5.4,MT_D=1.7;                          // deck: width per track (two tracks side by side read as one deck), depth under the rail
const MT_SPD=15,MT_GAP=2600,MT_CAR=17.4,MT_CARS=5,MT_MAX=900;   // trains DEMO: 54 km/h, one every 2.6 km a track, five cars of 17.4 m
const mtOn=()=>BN_GATE;
const mtDec=(a,i,k)=>{const P=[];let p=null;for(let j=i;j+k<=a.length;j+=k){const q=a.slice(j,j+k);p=p?p.map((v,m)=>v+q[m]):q;P.push(p)}return P};
const mtHex=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];

async function mtLoad(){
  if(MT.st)return;MT.st=1;
  try{const r=await fetch(XMT_URL);if(!r.ok)throw new Error('http '+r.status);MT.d=await r.json();mtPrep();mtX();if(BN.built)mtB();MT.st=2}
  catch(e){MT.st=-1;(window.__lensErr=window.__lensErr||[]).push('metro '+String(e).slice(0,160))}
  if(shownL>=0&&XR.want)renderIntel(shownL,false);
}
// world metres to scene metres; lengths along each track for the trains; the stations take over X-ray's picks and cards
function mtPrep(){
  const D=MT.d;
  MT.tr=D.tr.map(t=>{const P=mtDec(t,2,3).map(p=>{const [x,y]=xrS(p[0],p[1]);return [x,y,p[2]/10]}),s=[0];
    for(let i=1;i<P.length;i++)s.push(s[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]));
    return {l:t[0],con:t[1],P,s,L:s[s.length-1]}});
  const zAt=(x,y)=>{let b=1e18,z=13;for(const t of MT.tr)for(const p of t.P){const d=(p[0]-x)**2+(p[1]-y)**2;if(d<b){b=d;z=p[2]}}return z};
  MT.sts=D.st.map((s,i)=>{const [x,y]=xrS(s[0],s[1]),b=s[6]/10*D2R,[ux,uy]=dirS(Math.sin(b),Math.cos(b)),ul=Math.hypot(ux,uy)||1,lines=[0,1,2].filter(k=>s[3]>>k&1);
    return {i,x,y,n:D.nm[s[2]],lines,l:lines.find(k=>k<2)??lines[0],con:s[4],lvl:s[5],ux:ux/ul,uy:uy/ul,L:s[7],W:s[8],walk:s[9],z:s[5]>0?zAt(x,y):s[5]<0?-15:0}});
  // a pillar under the Blue Line (still being built) is drawn as planned: the track nearest it says which
  const tg=new Map();for(const t of MT.tr)for(const p of t.P){const k=Math.floor(p[0]/40)+','+Math.floor(p[1]/40);(tg.get(k)||tg.set(k,[]).get(k)).push([p[0],p[1],t.con])}
  const conAt=(x,y)=>{let b=1e9,c=0;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of tg.get((Math.floor(x/40)+i)+','+(Math.floor(y/40)+j))||[]){const d=(q[0]-x)**2+(q[1]-y)**2;if(d<b){b=d;c=q[2]}}return c};
  MT.pl=D.pl.map(p=>{const [x,y]=xrS(p[0],p[1]),b=p[3]/10*D2R,[ux,uy]=dirS(Math.sin(b),Math.cos(b));return {x,y,z:p[2]/10,a:Math.atan2(uy,ux),con:conAt(x,y)}});
  MT.en=D.en.map(e=>{const [x,y]=xrS(e[0],e[1]);return {x,y,s:e[2]}});
  MT.wa=D.wa.map(w=>({s:w[0],m:w[1],est:w[2],P:mtDec(w,3,2).map(p=>xrS(p[0],p[1]))}));
  if(D.lm&&D.lm.length){const [x,y]=xrS(D.lm[0],D.lm[1]);MT.lm={x,y,r:D.lm[2],h:D.lm[3],s:D.lm[4]}}
  XM.sts=MT.sts.map(s=>({x:s.x,y:s.y,n:s.n,l:s.l,con:s.con,mt:s}));
  // trains run on the right: a track whose partner lies to its left carries trains along its points, else against them
  for(const t of MT.tr){t.dir=1;if(t.con||t.L<600)continue;const k=Math.floor(t.P.length/2),p=t.P[k],q=t.P[Math.min(k+1,t.P.length-1)],o=t.P[Math.max(k-1,0)],
    tx=q[0]-o[0],ty=q[1]-o[1],tl=Math.hypot(tx,ty)||1;let best=9;
    for(const u of MT.tr){if(u===t||u.l!==t.l||u.con)continue;for(const r of u.P){const dx=r[0]-p[0],dy=r[1]-p[1],d=Math.hypot(dx,dy);if(d<best&&d>2){best=d;t.dir=(tx*dy-ty*dx)/tl>0?1:-1}}}}
}

// ---- geometry, shared by both finishes ----
// a box section swept along a polyline: top, bottom and both sides; colour, distance along (dashes) and kind per vertex
function mtSweep(runs,w,dp){
  const pos=[],nor=[],col=[],au=[],ak=[];
  for(const r of runs){const P=r.P,n=P.length,c=r.c;if(n<2)continue;
    const N=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;return [-dy/L,dx/L]});
    let u=r.u0||0;
    for(let i=0;i+1<n;i++){const a=P[i],b=P[i+1],na=N[i],nb=N[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;
      const C=(p,q,s,h)=>[p[0]+q[0]*s*w/2,p[1]+q[1]*s*w/2,p[2]-h];
      const aL=C(a,na,1,0),aR=C(a,na,-1,0),bL=C(b,nb,1,0),bR=C(b,nb,-1,0),aL2=C(a,na,1,dp),aR2=C(a,na,-1,dp),bL2=C(b,nb,1,dp),bR2=C(b,nb,-1,dp);
      const sx=(na[0]+nb[0])/2,sy=(na[1]+nb[1])/2,sl=Math.hypot(sx,sy)||1,u1=u+L;
      const quad=(p0,p1,p2,p3,nx,ny,nz)=>{pos.push(...p0,...p1,...p2,...p0,...p2,...p3);for(let k=0;k<6;k++){nor.push(nx,ny,nz);col.push(c[0],c[1],c[2]);ak.push(r.k)}au.push(u,u,u1,u,u1,u1)};
      quad(aR,aL,bL,bR,0,0,1);quad(aL2,aR2,bR2,bL2,0,0,-1);quad(aL,aL2,bL2,bL,sx/sl,sy/sl,0);quad(aR2,aR,bR,bR2,-sx/sl,-sy/sl,0);u=u1}}
  return mtGeo(pos,nor,col,au,ak);
}
function mtGeo(pos,nor,col,au,ak){const T=TW.T,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('aU',new T.Float32BufferAttribute(au,1));g.setAttribute('aK',new T.Float32BufferAttribute(ak,1));return g}
// a box: centre x, y; from z0 to z1; turned to angle a; half length hl (along a), half width hw
function mtBox(B,x,y,z0,z1,a,hl,hw,c,k){
  const ca=Math.cos(a),sa=Math.sin(a),P=(u,v,z)=>[x+u*ca-v*sa,y+u*sa+v*ca,z];
  const q=(p0,p1,p2,p3,nx,ny,nz)=>{B.pos.push(...p0,...p1,...p2,...p0,...p2,...p3);for(let i=0;i<6;i++){B.nor.push(nx,ny,nz);B.col.push(c[0],c[1],c[2]);B.au.push(0);B.ak.push(k)}};
  const a0=P(-hl,-hw,z0),a1=P(hl,-hw,z0),a2=P(hl,hw,z0),a3=P(-hl,hw,z0),b0=P(-hl,-hw,z1),b1=P(hl,-hw,z1),b2=P(hl,hw,z1),b3=P(-hl,hw,z1);
  q(b0,b1,b2,b3,0,0,1);q(a3,a2,a1,a0,0,0,-1);q(a0,a1,b1,b0,sa,-ca,0);q(a2,a3,b3,b2,-sa,ca,0);q(a1,a2,b2,b1,ca,sa,0);q(a3,a0,b0,b3,-ca,-sa,0);
}
const mtB0=()=>({pos:[],nor:[],col:[],au:[],ak:[]});
// a station's shell: a long rounded roof over the platforms, from the concourse (6 m under the rail) to 9 m over it
function mtShell(s,NU=26,NV=14){
  const pos=[],idx=[],ast=[],L=s.L,W=s.W,z0=s.z-6,Hs=15,vx=-s.uy,vy=s.ux;
  for(let i=0;i<=NU;i++){const t=-1+2*i/NU,e=Math.pow(Math.max(0,1-Math.pow(Math.abs(t),4)),.25),u=t*L/2;
    for(let j=0;j<=NV;j++){const th=Math.PI*j/NV,v=Math.cos(th)*W/2*e,z=z0+Math.sin(th)*Hs*e;pos.push(s.x+s.ux*u+vx*v,s.y+s.uy*u+vy*v,z);ast.push(s.i)}}
  for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const a=i*(NV+1)+j,b=a+NV+1;idx.push(a,b,a+1,b,b+1,a+1)}
  return {pos,idx,ast};
}
// the shell's ribs, for ink and light: arcs across every 9 m and the ridge
function mtRibs(s,out){
  const L=s.L,W=s.W,z0=s.z-6,Hs=15,vx=-s.uy,vy=s.ux,n=Math.max(4,Math.round(L/9));
  const pt=(t,th)=>{const e=Math.pow(Math.max(0,1-Math.pow(Math.abs(t),4)),.25),u=t*L/2,v=Math.cos(th)*W/2*e;return [s.x+s.ux*u+vx*v,s.y+s.uy*u+vy*v,z0+Math.sin(th)*Hs*e]};
  for(let i=1;i<n;i++){const t=-1+2*i/n;for(let j=0;j<12;j++)out.push(...pt(t,Math.PI*j/12),...pt(t,Math.PI*(j+1)/12))}
  for(let i=0;i<24;i++)out.push(...pt(-1+2*i/24,Math.PI/2),...pt(-1+2*(i+1)/24,Math.PI/2));
}
// the landmark's outline: rings every 7.4 m and 16 uprights, in dashes
function mtLandmark(out){
  const m=MT.lm;if(!m)return;const N=64;
  for(let k=0;k<=10;k++){const z=m.h*k/10;for(let i=0;i<N;i+=2){const a=2*Math.PI*i/N,b=2*Math.PI*(i+1)/N;out.push(m.x+Math.cos(a)*m.r,m.y+Math.sin(a)*m.r,z,m.x+Math.cos(b)*m.r,m.y+Math.sin(b)*m.r,z)}}
  for(let i=0;i<16;i++){const a=2*Math.PI*i/16,x=m.x+Math.cos(a)*m.r,y=m.y+Math.sin(a)*m.r;for(let z=0;z<m.h;z+=7)out.push(x,y,z,x,y,Math.min(m.h,z+4))}
}
// a walk area's outline: solid along the streets, dotted where it is an estimate
function mtOutline(w,out){const P=w.P,n=P.length;
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];if(!w.est){out.push(a[0],a[1],.9,b[0],b[1],.9);continue}
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.round(L/9));for(let j=0;j<k;j++){const t0=j/k,t1=(j+.4)/k;out.push(a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0,.9,a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1,.9)}}}
function mtFill(w){const T=TW.T,pts=w.P.map(p=>new T.Vector2(p[0],p[1]));const pos=[];for(const f of T.ShapeUtils.triangulateShape(pts,[]))for(const k of f)pos.push(pts[k].x,pts[k].y,.7);return pos}
// the runs: above ground (z over -1 m) and below, per line and status
function mtRuns(){
  const up=[],dn=[];
  for(const t of MT.tr){const c=MTC[t.l];let cur=null,u=0;
    for(let i=0;i<t.P.length;i++){const p=t.P[i],below=p[2]<-1;
      if(!cur||cur.below!==below){cur={below,P:i>0?[t.P[i-1]]:[],c,k:t.con?1:below?2:0,u0:t.s[Math.max(0,i-1)],l:t.l,con:t.con};(below?dn:up).push(cur)}
      cur.P.push(p)}}
  return {up:up.filter(r=>r.P.length>1),dn:dn.filter(r=>r.P.length>1)};
}

// ---- X-ray: in light ----
function mtX(){
  const T=TW.T,g=XM.obj.xmetro||xmGroup('xmetro',30),R=mtRuns();
  const vs=`attribute vec3 color;attribute float aU,aK,aSt;varying vec3 vW,vN,vC;varying float vU,vK,vSt;
    void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vC=color;vU=aU;vK=aK;vSt=aSt;gl_Position=projectionMatrix*viewMatrix*w;}`;
  // bodies: dark, like X-ray's buildings, so the edges carry the light
  const sm=(ghost)=>xrMat(`uniform float uDataA,uMtSel;varying vec3 vW,vN,vC;varying float vU,vK,vSt;
    void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;
      vec3 v=normalize(uCam-vW),n=normalize(vN);float fr=pow(max(1.-abs(dot(n,v)),0.),2.),top=step(.7,abs(n.z));
      vec3 c=vec3(.012,.03,.05)+vC*(${ghost?'.05+.16*fr':'.45+.35*fr+.1*top'});
      if(abs(vSt-uMtSel)<.5)c=mix(c,vec3(1.,.84,.42),.35);
      c=xrWave(c,d);gl_FragColor=vec4(xrFog(c,vW,.6)*uDataA,${ghost?'.35':'1.'});}`,
    {dt:true,dw:!ghost,side:T.DoubleSide,u:{uDataA:{value:0},uMtSel:{value:-1}}},vs);
  const solid=sm(false),ghost=sm(true);MT.xm=[solid,ghost];
  const st=geo=>{const n=geo.attributes.position.count;if(!geo.attributes.aSt)geo.setAttribute('aSt',new T.Float32BufferAttribute(new Float32Array(n).fill(-9),1));return geo};
  const add=(geo,m,ro)=>{const o=new T.Mesh(st(geo),m);o.frustumCulled=false;o.renderOrder=ro;g.add(o);return o};
  // edges in light: solid where it runs, dashed where it is planned (the Blue Line) or under the ground
  const lvs=`attribute float lineDistance;varying float vD;varying vec3 vW;void main(){vD=lineDistance;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const edges=(geo,c,a,dash,ro=34)=>{const L=new T.LineSegments(new T.EdgesGeometry(geo,28),xrMat(`uniform vec3 uC;uniform float uA,uDataA,uDash;varying float vD;varying vec3 vW;
      void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;if(uDash>0.&&fract(vD/uDash)>.58)discard;gl_FragColor=vec4(xrFog(xrWave(uC,d),vW,.45)*uA*uDataA,1.);}`,
      {add:true,dt:true,u:{uC:{value:xrV3(c)},uA:{value:a},uDataA:{value:0},uDash:{value:dash||0}}},lvs));if(dash)L.computeLineDistances();L.frustumCulled=false;L.renderOrder=ro;g.add(L);return L};
  for(const k of [0,1,2]){
    const up=R.up.filter(r=>r.l===k&&!r.con),pl=R.up.filter(r=>r.l===k&&r.con),dn=R.dn.filter(r=>r.l===k);
    if(up.length){const gg=mtSweep(up,MT_W,MT_D);add(gg,solid,30);edges(gg,MTC[k],1.15,0)}
    if(pl.length)edges(mtSweep(pl,MT_W,MT_D),MTC[k],1.25,7);
    if(dn.length){const gg=mtSweep(dn,MT_W,MT_D);add(gg,ghost,29);edges(gg,MTC[k],.6,4)}
  }
  // pillars, entrances, underground station boxes
  const B=mtB0(),G=mtB0(),U=mtB0(),grey=[.62,.8,.92];
  for(const p of MT.pl){const O=p.con?G:B;mtBox(O,p.x,p.y,0,p.z-1.3,p.a,1.3,1,grey,0);mtBox(O,p.x,p.y,p.z-1.3,p.z,p.a,1.2,4.4,grey,0)}
  for(const e of MT.en){const s=MT.sts[e.s];mtBox(B,e.x,e.y,0,3.6,s?Math.atan2(s.uy,s.ux):0,3.5,2,MTC[s?s.l:0],0)}
  for(const s of MT.sts)if(s.lvl<0)mtBox(U,s.x,s.y,-21,-9,Math.atan2(s.uy,s.ux),s.L/2,s.W/2,MTC[s.l],2);
  {const gg=mtGeo(B.pos,B.nor,B.col,B.au,B.ak);add(gg,solid,30);edges(gg,[.55,.78,.92],.5,0)}
  if(G.pos.length)edges(mtGeo(G.pos,G.nor,G.col,G.au,G.ak),MTC[2],.55,3);
  if(U.pos.length){const gg=mtGeo(U.pos,U.nor,U.col,U.au,U.ak);add(gg,ghost,29);edges(gg,[.75,.9,1],.55,4)}
  // shells: one merged mesh, each vertex knows its station (for the tap's highlight)
  const pos=[],idx=[],ast=[],col=[],skd=[];let base=0;
  for(const s of MT.sts){if(s.lvl<=0||(MT.lm&&MT.lm.s===s.i))continue;const S=mtShell(s);for(const k of S.idx)idx.push(k+base);pos.push(...S.pos);ast.push(...S.ast);
    for(let k=0;k<S.ast.length;k++){const c=MTC[s.l];col.push(c[0]*.75+.25,c[1]*.75+.25,c[2]*.75+.25);skd.push(s.con?1.6:0)}base+=S.ast.length}
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(pos,3));sg.setIndex(idx);sg.computeVertexNormals();
  sg.setAttribute('color',new T.Float32BufferAttribute(col,3));sg.setAttribute('aU',new T.Float32BufferAttribute(new Float32Array(ast.length),1));
  sg.setAttribute('aK',new T.Float32BufferAttribute(skd,1));
  sg.setAttribute('aSt',new T.Float32BufferAttribute(ast,1));
  const shellM=xrMat(`uniform float uDataA,uMtSel;varying vec3 vW,vN,vC;varying float vU,vK,vSt;
    void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;
      vec3 v=normalize(uCam-vW),n=normalize(vN);float fr=pow(max(1.-abs(dot(n,v)),0.),1.6);
      vec3 c=vC*(.08+.7*fr)+vec3(.9,.97,1.)*fr*.25;float a=.55+.45*fr;
      if(vK>1.)a*=.55;if(abs(vSt-uMtSel)<.5){c=mix(c,vec3(1.,.84,.42)*1.3,.6);a=1.;}
      c=xrWave(c,d);gl_FragColor=vec4(xrFog(c,vW,.55)*uDataA,a);}`,{dt:true,dw:false,add:true,side:T.DoubleSide,u:{uDataA:{value:0},uMtSel:{value:-1}}},vs);
  MT.xm.push(shellM);const sh=new T.Mesh(sg,shellM);sh.frustumCulled=false;sh.renderOrder=33;g.add(sh);
  // lines in light: the shells' ribs, the landmark's outline, the walk areas' outlines
  const lm=(arr,c,a)=>{if(!arr.length)return;const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(arr,3));
    const m=xrMat(`uniform vec3 uC;uniform float uA,uDataA;varying vec3 vW;void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;gl_FragColor=vec4(xrFog(xrWave(uC,d),vW,.5)*uA*uDataA,1.);}`,
      {add:true,dt:true,u:{uC:{value:xrV3(c)},uA:{value:a},uDataA:{value:0}}});const L=new T.LineSegments(lg,m);L.frustumCulled=false;L.renderOrder=34;g.add(L);return L};
  for(const k of [0,1,2]){const r=[];for(const s of MT.sts)if(s.lvl>0&&s.l===k&&!(MT.lm&&MT.lm.s===s.i))mtRibs(s,r);lm(r,MTC[k],.55)}
  {const r=[];mtLandmark(r);lm(r,[1,.84,.45],.95)}
  for(const k of [0,1,2]){const r=[];for(const w of MT.wa)if(MT.sts[w.s].l===k)mtOutline(w,r);lm(r,MTC[k],.4)}
  // walk areas on the ground: 10 minutes faint, 5 minutes stronger
  for(const w of MT.wa){const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(mtFill(w),3));
    const m=xrMat(`uniform vec3 uC;uniform float uA,uDataA;varying vec3 vW;void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;gl_FragColor=vec4(xrFog(xrWave(uC,d),vW,.6)*uA*uDataA,1.);}`,
      {add:true,u:{uC:{value:xrV3(MTC[MT.sts[w.s].l])},uA:{value:w.m===5?.05:.025},uDataA:{value:0}}});
    const o=new T.Mesh(fg,m);o.frustumCulled=false;o.renderOrder=11;g.add(o)}
  // trains: five cars each, light in the line's colour with a band of windows
  const cg=new T.BoxGeometry(1,1,1);cg.translate(0,0,.5);
  const cm=xrMat(`varying vec3 vW,vL,vC2;void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;
      float w=smoothstep(.5,.56,vL.z)*(1.-smoothstep(.78,.84,vL.z))*step(.48,abs(vL.y));vec3 c=vC2*.9+vec3(1.,.97,.9)*w*1.2;
      gl_FragColor=vec4(xrFog(c,vW,.5),1.);}`,{dt:true,dw:true,side:T.FrontSide},
    `attribute vec3 aCol;varying vec3 vW,vL,vC2;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vL=position;vC2=aCol;gl_Position=projectionMatrix*viewMatrix*w;}`);
  cg.setAttribute('aCol',new T.InstancedBufferAttribute(new Float32Array(MT_MAX*3),3));
  const cars=new T.InstancedMesh(cg,cm,MT_MAX);cars.count=0;cars.frustumCulled=false;cars.renderOrder=32;g.add(cars);MT.xc=cars;
  MT.x=g;
}

// ---- Bones: in white, with ink edges; what is planned as a dashed outline ----
function mtB(){
  if(MT.b||!BN.built||!MT.tr.length)return;
  const T=TW.T,g=new T.Group(),R=mtRuns(),ink=0x1b2130;
  const white=bnStd(0xf1f1ec,{},{side:T.DoubleSide,roughness:.78});
  const edge=(geo,op,ang=28)=>{const L=new T.LineSegments(new T.EdgesGeometry(geo,ang),new T.LineBasicMaterial({color:ink,transparent:true,opacity:op,depthWrite:false}));L.frustumCulled=false;L.renderOrder=2;L.userData.noAO=true;g.add(L);return L};
  const mesh=(geo,m,sh=true)=>{const o=new T.Mesh(geo,m);o.castShadow=sh;o.receiveShadow=true;o.frustumCulled=false;g.add(o);return o};
  const open=R.up.filter(r=>!r.con),deck=mtSweep(open,MT_W,MT_D);mesh(deck,white);edge(deck,.5);
  // the line's colour: a band along each side of the deck
  for(const k of [0,1,2]){const rs=open.filter(r=>r.l===k);if(!rs.length)continue;
    const band=mtSweep(rs.map(r=>({...r,P:r.P.map(p=>[p[0],p[1],p[2]+.05])})),MT_W+.12,.75),bo=new T.Mesh(band,new T.MeshBasicMaterial({color:mtHexN(MTB[k]),side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}));
    bo.frustumCulled=false;bo.userData.noAO=true;g.add(bo)}
  // pillars and entrances: white boxes with ink edges
  const B=mtB0(),w0=[1,1,1];
  const PB=mtB0();for(const p of MT.pl){const O=p.con?PB:B;mtBox(O,p.x,p.y,0,p.z-1.3,p.a,1.3,1,w0,0);mtBox(O,p.x,p.y,p.z-1.3,p.z,p.a,1.2,4.4,w0,0)}
  for(const e of MT.en){const s=MT.sts[e.s];mtBox(B,e.x,e.y,0,3.6,s?Math.atan2(s.uy,s.ux):0,3.5,2,w0,0)}
  const pg=mtGeo(B.pos,B.nor,B.col,B.au,B.ak);mesh(pg,white);edge(pg,.32);
  if(PB.pos.length){const L=new T.LineSegments(new T.EdgesGeometry(mtGeo(PB.pos,PB.nor,PB.col,PB.au,PB.ak),28),new T.LineDashedMaterial({color:mtHexN(MTP),dashSize:2.2,gapSize:1.6,transparent:true,opacity:.75}));L.computeLineDistances();L.frustumCulled=false;g.add(L)}
  // shells: one mesh each (the tap tints its own); ribs in ink
  MT.bs=[];const sm=bnStd(0xf6f5f1,{},{side:T.DoubleSide,roughness:.5,metalness:.05}),ss=bnStd(0xf4d9a8,{},{side:T.DoubleSide,roughness:.5});MT.bsm=[sm,ss];
  for(const s of MT.sts){if(s.lvl<=0||(MT.lm&&MT.lm.s===s.i))continue;const S=mtShell(s),sg=new T.BufferGeometry();
    sg.setAttribute('position',new T.Float32BufferAttribute(S.pos,3));sg.setIndex(S.idx);sg.computeVertexNormals();
    if(s.con){const r=[];mtRibs(s,r);const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(r,3));
      const L=new T.LineSegments(lg,new T.LineDashedMaterial({color:mtHexN(MTP),dashSize:3,gapSize:2.2,transparent:true,opacity:.9}));L.computeLineDistances();L.frustumCulled=false;g.add(L);MT.bs.push({s,o:L});continue}
    const o=mesh(sg,sm);MT.bs.push({s,o});const r=[];mtRibs(s,r);const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(r,3));
    const L=new T.LineSegments(lg,new T.LineBasicMaterial({color:ink,transparent:true,opacity:.42,depthWrite:false}));L.frustumCulled=false;L.userData.noAO=true;g.add(L)}
  // what is planned or underground: dashed outlines (the Blue Line's viaduct and tunnels; tunnels under the open lines show as a band on the ground)
  {const pl=mtSweep(R.up.filter(r=>r.con),MT_W,MT_D),L=new T.LineSegments(new T.EdgesGeometry(pl,28),new T.LineDashedMaterial({color:mtHexN(MTP),dashSize:5,gapSize:3.5,transparent:true,opacity:.9}));
    L.computeLineDistances();L.frustumCulled=false;g.add(L)}
  {const r=[];mtLandmark(r);const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(r,3));
    const L=new T.LineSegments(lg,new T.LineBasicMaterial({color:mtHexN(MTP),transparent:true,opacity:.95}));L.frustumCulled=false;g.add(L)}
  for(const k of [0,1,2]){const rs=R.dn.filter(r=>!r.con&&r.l===k);if(!rs.length)continue;
    const ug=mtSweep(rs.map(r=>({...r,P:r.P.map(p=>[p[0],p[1],.55])})),3.2,.01),o=new T.Mesh(ug,new T.MeshBasicMaterial({color:mtHexN(MTB[k]),side:T.DoubleSide,transparent:true,opacity:.45,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
    o.frustumCulled=false;o.renderOrder=3;o.userData.noAO=true;g.add(o)}
  // walk areas: a wash of the line's colour, the outline in ink-colour; dotted where estimated
  for(const w of MT.wa){const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(mtFill(w),3));const k=MT.sts[w.s].l;
    const o=new T.Mesh(fg,new T.MeshBasicMaterial({color:mtHexN(MTB[k]),side:T.DoubleSide,transparent:true,opacity:w.m===5?.16:.08,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));o.frustumCulled=false;o.renderOrder=3;o.userData.noAO=true;g.add(o)}
  for(const k of [0,1,2]){const r=[];for(const w of MT.wa)if(MT.sts[w.s].l===k)mtOutline(w,r);if(!r.length)continue;const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(r,3));
    const L=new T.LineSegments(lg,new T.LineBasicMaterial({color:mtHexN(MTB[k]),transparent:true,opacity:.85,depthWrite:false}));L.frustumCulled=false;L.renderOrder=4;g.add(L)}
  // trains: the line's colour with a white band of windows
  const cg=new T.BoxGeometry(1,1,1);cg.translate(0,0,.5);
  const cars=new T.InstancedMesh(cg,new T.MeshStandardMaterial({roughness:.5}),MT_MAX);cars.count=0;cars.frustumCulled=false;g.add(cars);MT.bc=cars;
  const wg=new T.BoxGeometry(1,1,1);wg.translate(0,0,.5);const win=new T.InstancedMesh(wg,new T.MeshBasicMaterial({color:0xf4f7fb}),MT_MAX);win.count=0;win.frustumCulled=false;g.add(win);MT.bw=win;
  for(let i=0;i<MT_MAX;i++)cars.setColorAt(i,new T.Color(0xffffff));
  g.traverse(o=>{if(o.isLine||o.isLineSegments)o.userData.noAO=true});
  g.visible=false;BN.scene.add(g);MT.b=g;BN.dirty=1;
}
const mtHexN=h=>parseInt(h.slice(1),16);

// ---- every frame: trains (DEMO timetable: 5:00 to midnight by the day bar), visibility, the tap's highlight ----
function mtTrains(now){
  const T=TW.T,h=sunT()/60,run=h>=5&&h<24,PO=MT.pool||(MT.pool=Array.from({length:MT_MAX},()=>new T.Matrix4())),Q=new T.Quaternion(),V=new T.Vector3(),S3=new T.Vector3(),X1=new T.Vector3(1,0,0),D=new T.Vector3();
  const out=[];if(!run)return out;
  const at=(t,s)=>{const S=t.s;let lo=0,hi=S.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(S[m]<=s)lo=m;else hi=m}const a=t.P[lo],b=t.P[hi],L=S[hi]-S[lo]||1,f=(s-S[lo])/L;
    return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,b[0]-a[0],b[1]-a[1],b[2]-a[2]]};
  for(const t of MT.tr){if(t.con||t.L<600)continue;const o=((now*MT_SPD)+t.L*.37)%MT_GAP;
    for(let s0=o;s0<t.L+MT_CAR*MT_CARS;s0+=MT_GAP)for(let j=0;j<MT_CARS;j++){if(out.length>=MT_MAX)return out;let s=s0-(j+.5)*MT_CAR;if(s<0||s>t.L)continue;if(t.dir<0)s=t.L-s;
      const p=at(t,s);D.set(p[3]*t.dir,p[4]*t.dir,p[5]*t.dir).normalize();Q.setFromUnitVectors(X1,D);V.set(p[0],p[1],p[2]+.25);S3.set(MT_CAR-.7,3,3.5);
      const M=PO[out.length].compose(V,Q,S3);out.push([M,t.l])}}
  return out;
}
function mtFrameX(now){
  if(MT.st!==2||!MT.x)return;
  const sel=XM.sel&&XM.sel.k==='st'&&XM.sts[XM.sel.i]&&XM.sts[XM.sel.i].mt?XM.sts[XM.sel.i].mt.i:-1;MT.sel=sel;
  for(const m of MT.xm)m.uniforms.uMtSel.value=sel;
  const vis=subOn('xmetro')&&XR.P>0;if(!vis){MT.tn=[];return}
  MT.tn=mtTrains(now);const c=MT.xc,a=c.geometry.attributes.aCol;
  MT.tn.forEach(([M,l],i)=>{c.setMatrixAt(i,M);a.setXYZ(i,...MTC[l])});c.count=MT.tn.length;c.instanceMatrix.needsUpdate=true;a.needsUpdate=true;
}
function mtFrameB(on){
  if(MT.st===2&&!MT.b&&BN.built)mtB();
  if(!MT.b)return;const v=on&&subOn('xmetro');if(MT.b.visible!==v){MT.b.visible=v;BN.dirty=1}if(!v)return;
  const c=MT.bc,w=MT.bw,T=TW.T,col=new T.Color(),M=new T.Matrix4(),S3=new T.Vector3(),P=new T.Vector3(),Q=new T.Quaternion();
  MT.tn.forEach(([m,l],i)=>{c.setMatrixAt(i,m);col.set(MTB[l]);c.setColorAt(i,col);m.decompose(P,Q,S3);S3.set(S3.x-1.2,S3.y+.12,1.05);P.z+=1.7;M.compose(P,Q,S3);w.setMatrixAt(i,M)});
  c.count=w.count=MT.tn.length;c.instanceMatrix.needsUpdate=true;if(c.instanceColor)c.instanceColor.needsUpdate=true;w.instanceMatrix.needsUpdate=true;
  if(MT.bsel!==MT.sel){MT.bsel=MT.sel;for(const b of MT.bs)if(b.o.isMesh)b.o.material=b.s.i===MT.sel?MT.bsm[1]:MT.bsm[0]}
}

// ---- labels like a transit map: the line's dots, the name, the walk from 4503 ----
function mtWalkTxt(s){const H=xmHome(),d=Math.hypot(s.x-H.x,s.y-H.y);return s.walk>0&&s.walk<4000?`${Math.max(1,Math.round(s.walk/80))} min walk`:fmD(d)}
function mtLabels(C){
  const root=$('#mtl');if(!root)return;
  const on=MT.st===2&&subOn('xmetro')&&XR.P>=1&&(BN.M<=0||BN.M>=1);root.hidden=!on;MT.box=[];if(!on)return;
  const H=xmHome(),dn=Math.min(v2On()?4:99,S.dens==='low'?4:S.dens==='high'?11:7),bx=v2On()&&V2.taken?V2.taken.slice():v2Boxes();if(document.body.classList.contains('bn2')&&BNBOX)for(const b of BNBOX)bx.push(b);
  const F=XF.C?[XF.T[0],XF.T[1]]:[H.x,H.y];
  const os=MT.sts.map(s=>({s,q:prj(C,[s.x,s.y,MT.lm&&MT.lm.s===s.i?MT.lm.h+6:s.lvl>0?s.z+10:3]),d:Math.hypot(s.x-F[0],s.y-F[1])})).filter(o=>o.q.front).sort((a,b)=>a.d-b.d);
  let n=0;
  for(const o of os){if(n>=dn)break;if(v2Skip('st:'+o.s.n))continue;const s=o.s,el=MT.lab[n]||(MT.lab[n]=(()=>{const e=document.createElement('button');e.className='mtl';e.hidden=true;root.appendChild(e);return e})());
    const sub=[s.lines.map(k=>MTN[k].split(' ')[0]+(k===2?' 2029':'')).join(' · '),s.con?'opens 2029':mtWalkTxt(s)].join(' · ');
    const key=s.i+'|'+sub+'|'+(s.i===MT.sel);
    if(el.dataset.k!==key){el.dataset.k=key;el.dataset.i=s.i;el.classList.toggle('sel',s.i===MT.sel);
      el.innerHTML=`<span class="d">${s.lines.map(k=>`<i${k===2?' class="pl"':''} style="--c:${MTH[k]}"></i>`).join('')}</span><b>${esc(s.n)}</b><span class="s">${esc(sub)}</span>`;
      el.hidden=false;el._w=el.offsetWidth;el._h=el.offsetHeight}
    const w=el._w||150,h=el._h||32,x=o.q.X-w/2,y=o.q.Y-h-12;
    if(x<LW.l+6||x+w>LW.r-6||y<LW.t+36||y+h>LW.b-26){el.hidden=true;continue}
    const r={x:x-3,y:y-3,w:w+6,h:h+6};if(bx.some(b=>r.x<b.x+b.w&&r.x+r.w>b.x&&r.y<b.y+b.h&&r.y+r.h>b.y)){el.hidden=true;continue}
    bx.push(r);MT.box.push(r);el.hidden=false;el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;n++}
  for(const e of MT.lab.slice(n))e.hidden=true;
  const sg=MT.box.map(b=>Math.round(b.x/4)+','+Math.round(b.y/4)).join('|');if(sg!==MT.bsg){MT.bsg=sg;if(FLREADY&&flOn())dirty=true}   // the buyer's layer redraws clear of them
}
document.addEventListener('click',e=>{const b=e.target.closest('#mtl .mtl');if(!b)return;const i=+b.dataset.i,k=XM.sts.findIndex(s=>s.mt&&s.mt.i===i);if(k<0)return;
  if(BN.sel){BN.sel=null;bnHL()}XM.sel={k:'st',i:k};xmHL();if(shownL>=0)renderIntel(shownL,false);ib.scrollTop=0;xmChip();say(xmTitle(XM.sel))});

// ---- the card for a tapped station ----
function mtCard(q){
  const s=q.mt,H=xmHome(),d=Math.hypot(s.x-H.x,s.y-H.y),walk=s.walk>0&&s.walk<4000;
  let h=rw('Lines',s.lines.map(k=>MTN[k].split(' ')[0]).join(' · '),s.lines.includes(2)?'The Blue Line opens on 9 Sep 2029 (RTA)':'');
  h+=rw('From 4503',walk?`${Math.max(1,Math.round(s.walk/80))} min walk`:fmD(d),walk?`${fmD(s.walk)} along the streets (OpenStreetMap)`:'In a straight line: there is no walking route on the map');
  h+=rw('Platforms',s.lvl>0?`viaduct · ${Math.round(s.z)} m up`:s.lvl<0?'underground':'street level',`The station is about ${Math.round(s.L)} m long`);
  if(MT.lm&&MT.lm.s===s.i)h+=rw('Landmark','74 m tall · 38 m wide','RTA: the Blue Line\'s station at Creek Harbour');
  h+=rw('Metro hours','5:00 to 24:00','Friday to 1:00, Sunday from 8:00; first and last trains vary by station (RTA)');
  const wa=MT.wa.filter(w=>w.s===s.i);if(wa.length)h+=rw('Walk areas','5 and 10 min',wa.some(w=>w.est)?'An estimate: the streets round it are a building site':'Along the streets (OpenStreetMap)');
  h+=rw('Trains','<span class="xdm">DEMO</span>','Shown on a made-up timetable');
  return h;
}
