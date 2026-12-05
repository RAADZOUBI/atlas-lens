// ---------- X-ray flights and noise (step 4 of the X-ray plan) ----------
// DXB's two runways come from the radar's map (MAP.runways, world metres). The runway direction in use follows the live wind:
// aircraft land and take off into the wind, so a wind from the north-west means runway 30, otherwise 12. Arrivals come down a
// 3° glide path; departures climb out straight at about 5° (real departures turn after a few km). The planes are DEMO timing:
// an arrival and a departure every 150 s on each runway. Noise is an ESTIMATE of the yearly day-evening-night level (Lden)
// from the slant distance to the flight paths in both directions (60% runway 30, 40% runway 12) and about 1,100 movements a
// day, not a measured contour: each path's level at 300 m, then -20 log10(r/300) and 2 dB a km of air.
const XA={rw:[],seg:[],dir:30,planes:null,trail:null,paths:null,noise:null,P:[]};
const XA_N=1100,XA_W30=.6,XA_ARR=253,XA_DEP=216,XA_GAP=150;   // movements a day, share on 30, seconds on approach / climb, spacing
const XA_GS=Math.tan(3*D2R),XA_CL=Math.tan(5*D2R);
function xaUnit(b){const [x,y]=dirS(Math.sin(b*D2R),Math.cos(b*D2R));return [x,y]}
function xaBuild(){
  const T=TW.T;
  // the runways: each polygon's short sides give its two ends; a = north-west end, b = south-east end
  XA.rw=MAP.runways.map(r=>{
    const P=[];for(let i=0;i+1<r.length;i+=2)P.push(xrS(r[i],r[i+1]));
    const L=k=>Math.hypot(P[(k+1)%4][0]-P[k][0],P[(k+1)%4][1]-P[k][1]),s=L(0)<L(1)?0:1,m=k=>[(P[k%4][0]+P[(k+1)%4][0])/2,(P[k%4][1]+P[(k+1)%4][1])/2];
    let a=m(s),b=m(s+2);const [ae,an]=xmW(a[0],a[1]),[be,bn]=xmW(b[0],b[1]);
    if(Math.abs(rel(Math.atan2(ae-be,an-bn)*R2D-300))>60){const t=a;a=b;b=t}
    return {a,b,len:Math.hypot(b[0]-a[0],b[1]-a[1])};
  });
  // the flight paths of both directions: [from, to] in scene metres with height, kind 0 arrival / 1 departure, direction 30 / 12
  const u30=xaUnit(300),u12=xaUnit(120),at=(p,u,d,z)=>[p[0]+u[0]*d,p[1]+u[1]*d,z];
  XA.seg=[];
  for(const r of XA.rw){
    XA.seg.push({k:0,dir:30,A:at(r.b,u12,19000,19000*XA_GS+15),B:[r.b[0],r.b[1],15]});
    const l30=at(r.b,u30,r.len*.6,0);XA.seg.push({k:1,dir:30,A:l30,B:at(l30,u30,15000,15000*XA_CL)});
    XA.seg.push({k:0,dir:12,A:at(r.a,u30,19000,19000*XA_GS+15),B:[r.a[0],r.a[1],15]});
    const l12=at(r.a,u12,r.len*.6,0);XA.seg.push({k:1,dir:12,A:l12,B:at(l12,u12,15000,15000*XA_CL)});
  }
  // each path's yearly level at 300 m: SEL at 300 m (arrival 92, departure 97 dB(A)) + 10 log10 of the weighted movements
  // (evening and night weigh 3.16 and 10: about 3 on average here) - 49.4 (a day's seconds)
  for(const s of XA.seg){const n=XA_N/2/XA.rw.length*(s.dir===30?XA_W30:1-XA_W30)*3;s.K=(s.k?97:92)+10*Math.log10(n)-49.4}
  const grp=xmGroup('xair',3);
  // noise: a ground layer, bands of 5 dB from 55 dB
  const ctr=XA.rw.reduce((o,r)=>[o[0]+(r.a[0]+r.b[0])/4,o[1]+(r.a[1]+r.b[1])/4],[0,0]);
  const nm=xrMat(`uniform vec3 uA[8],uB[8];uniform float uK[8],uDataA;varying vec3 vW;
    float xaL(vec3 p){float e=0.;for(int i=0;i<8;i++){vec3 ab=uB[i]-uA[i];float t=clamp(dot(p-uA[i],ab)/dot(ab,ab),0.,1.);float r=max(distance(p,uA[i]+ab*t),30.);
      e+=pow(10.,(uK[i]-20.*log(r/300.)/log(10.)-.002*(r-300.))/10.);}return 10.*log(max(e,1e-9))/log(10.);}
    void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;
      float L=xaL(vec3(vW.xy,0.));if(L<53.)discard;
      float b=floor((L-55.)/5.),f=(L-55.)/5.-b,fw=fwidth((L-55.)/5.);
      vec3 c=b>=3.?vec3(.95,.4,.38):b>=2.?vec3(1.,.54,.5):b>=1.?vec3(1.,.66,.62):vec3(1.,.8,.76);   // coral, deeper with each 5 dB (Light & air: noise is a warning)
      float ln=(1.-smoothstep(0.,fw*1.6+1e-4,min(f,1.-f)))*(1.-step(72.5,L)),a=L<55.?smoothstep(53.,55.,L)*.1:.2+.09*min(b,3.);
      ${LK2?'a*=.45;ln*=step(.45,fract((vW.x+vW.y)/26.));':''}   // the new look: an estimate is dotted, its bands light
      gl_FragColor=vec4(xrFog(c*(.75+.6*ln),vW,.3),(a+ln*.6)*uDataA);}`,
    {u:{uA:{value:XA.seg.map(s=>xv3(s.A))},uB:{value:XA.seg.map(s=>xv3(s.B))},uK:{value:XA.seg.map(s=>s.K)},uDataA:{value:0}}});
  const nq=new T.Mesh(new T.PlaneGeometry(44000,44000),nm);nq.position.set(ctr[0],ctr[1],1.6);nq.renderOrder=3;nq.frustumCulled=false;grp.add(nq);XA.noise=nq;
  // the flight paths in use: dashed light in the sky (arrivals light blue, departures mid blue: Access, layer style)
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(XA.rw.length*2*2*3),3));
  pg.setAttribute('aK',new T.Float32BufferAttribute(new Float32Array(XA.rw.length*2*2),1));
  const pm=xrMat(`uniform float uDataA;varying vec3 vW;varying float vK;void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;
      float s=step(.45,fract(length(vW.xy)/90.));vec3 c=vK>.5?vec3(.435,.612,.941):vec3(.663,.765,1.);
      gl_FragColor=vec4(xrFog(c*(.25+.5*s),vW,.5)*uDataA,1.);}`,{add:true,u:{uDataA:{value:0}}},
    `attribute float aK;varying vec3 vW;varying float vK;void main(){vK=aK;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`);
  const pl=new T.LineSegments(pg,pm);pl.frustumCulled=false;pl.renderOrder=44;grp.add(pl);XA.paths=pl;
  // planes: a light with a blinking strobe, kept a size on screen, and a short trail
  const N=16,g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('aC',new T.InstancedBufferAttribute(new Float32Array(N*4),4));g.instanceCount=0;
  const qm=xrMat(`uniform float uDataA;varying vec2 vQ;varying float vS;varying vec3 vW;
    void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;float r=length(vQ);if(r>1.)discard;
      float bl=step(.86,fract(uTime*.9+vS*.37)),ring=smoothstep(.14,0.,abs(r-.72));vec3 c=vec3(.75,.84,1.)*(smoothstep(.4,.18,r)*1.7+exp(-r*r*4.)*.3+ring*.55)+vec3(.35,.55,1.)*bl*smoothstep(.7,.3,r)*1.4;
      gl_FragColor=vec4(xrFog(c,vW,.35)*uDataA,1.);}`,{add:true,u:{uDataA:{value:0},uVP:{value:new T.Vector2(1,1)}}},
    `attribute vec4 aC;uniform vec2 uVP;varying vec2 vQ;varying float vS;varying vec3 vW;
    void main(){vec4 c=projectionMatrix*viewMatrix*vec4(aC.xyz,1.);float s=12.*clamp(5000./distance(aC.xyz,uCam),.9,1.8);
      c.xy+=position.xy*s/uVP*2.*c.w;vQ=position.xy;vS=aC.w;vW=aC.xyz;gl_Position=c;}`);
  const pq=new T.Mesh(g,qm);pq.frustumCulled=false;pq.renderOrder=46;grp.add(pq);XA.planes=pq;
  const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(N*6),3));tg.setAttribute('aE',new T.Float32BufferAttribute(new Float32Array(N*2).map((_,i)=>i%2),1));
  const tm=xrMat(`uniform float uDataA;varying float vE;varying vec3 vW;void main(){gl_FragColor=vec4(xrFog(vec3(.663,.765,1.)*vE*vE*.7,vW,.4)*uDataA,1.);}`,{add:true,u:{uDataA:{value:0}}},
    `attribute float aE;varying float vE;varying vec3 vW;void main(){vE=aE;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`);
  const tl=new T.LineSegments(tg,tm);tl.frustumCulled=false;tl.renderOrder=45;grp.add(tl);XA.trail=tl;
}
// the runway direction in use: into the wind
function xaDir(){if(!S.wx)return 30;return Math.cos((S.wx.wd-300)*D2R)>=0?30:12}
// every frame: the paths in use and where each plane is (DEMO timing on the X-ray clock)
function xaFrame(now){
  if(!XA.planes)return;
  const dir=xaDir();
  if(dir!==XA.dir||!XA.pathsSet){XA.dir=dir;XA.pathsSet=1;const S2=XA.seg.filter(s=>s.dir===dir),p=XA.paths.geometry.attributes.position,k=XA.paths.geometry.attributes.aK;
    S2.forEach((s,i)=>{p.setXYZ(i*2,...s.A);p.setXYZ(i*2+1,...s.B);k.setX(i*2,s.k);k.setX(i*2+1,s.k)});p.needsUpdate=true;k.needsUpdate=true}
  const P=[],tr=[],lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  XA.seg.filter(s=>s.dir===dir).forEach((s,i)=>{
    const dur=s.k?XA_DEP:XA_ARR,off=i*37+(s.k?XA_GAP/2:0);
    for(let n=0;n<3;n++){const t=((now+off)%XA_GAP+n*XA_GAP)/dur;if(t>1)continue;
      const tt=s.k?Math.pow(t,1.15):t,p=lerp3(s.A,s.B,tt),q=lerp3(s.A,s.B,Math.max(0,tt-(s.k?.012:.008)));P.push([...p,i*3+n]);tr.push(q,p)}
  });
  const a=XA.planes.geometry.attributes.aC,N=Math.min(P.length,16);for(let i=0;i<N;i++)a.setXYZW(i,...P[i]);a.needsUpdate=true;XA.planes.geometry.instanceCount=N;
  const tp=XA.trail.geometry.attributes.position;for(let i=0;i<16;i++){const A=tr[i*2]||[0,0,-1e4],B=tr[i*2+1]||[0,0,-1e4];tp.setXYZ(i*2,...A);tp.setXYZ(i*2+1,...B)}tp.needsUpdate=true;
}
// the yearly noise estimate at a ground point (scene metres), the same sum as the ground layer
function xaNoise(x,y){
  let e=0;for(const s of XA.seg){const ab=[s.B[0]-s.A[0],s.B[1]-s.A[1],s.B[2]-s.A[2]],ap=[x-s.A[0],y-s.A[1],-s.A[2]],L2=ab[0]**2+ab[1]**2+ab[2]**2,t=clamp((ap[0]*ab[0]+ap[1]*ab[1]+ap[2]*ab[2])/L2,0,1);
    const r=Math.max(30,Math.hypot(ap[0]-ab[0]*t,ap[1]-ab[1]*t,ap[2]-ab[2]*t));e+=Math.pow(10,(s.K-20*Math.log10(r/300)-.002*(r-300))/10)}
  return 10*Math.log10(Math.max(e,1e-9));
}
function xaRows(s){
  if(!XA.seg.length||!subOn('xair'))return '';
  let x,y;
  if(s.k==='spot')[x,y]=xrS(s.e,s.n);else if(s.k==='po'){x=XM.po[s.i].x;y=XM.po[s.i].y}else if(s.k==='cell')[x,y]=xrS(XM.cells[s.i].e,XM.cells[s.i].n);
  else if(s.k==='home'){const H=xmHome();x=H.x;y=H.y}else if(s.k==='bld'){x=XR.B[s.i][0];y=XR.B[s.i][1]}else return '';
  const L=xaNoise(x,y),w=L>=65?'loud':L>=55?'noticeable':L>=45?'some aircraft heard':'quiet';
  return rw('Aircraft noise',`≈ ${Math.round(L)} dB Lden · ${w} <span class="xdm xes">ESTIMATE</span>`,'From the DXB flight paths, both directions, a year\'s average; not a measured contour');
}
