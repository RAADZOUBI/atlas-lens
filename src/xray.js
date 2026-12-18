// ---------- X-ray: the city as data, under the lens's own camera ----------
// A filter on the lens, not another world: the same camera, HUD, rail and panels. The photo dims and a glowing twin of the
// same view spreads out from home 4503: the real buildings (the radar's 3,311 footprints, with their heights), the land, the
// water and the districts from the radar's own map, Creek Waters 1 + 2, Burj Khalifa. A pulse keeps running out from the home.
// Everything is built in scene metres, so the film's camera is used as it is and every tag of the lens lands on the twin.
// Three.js loads on the first switch (the 3D model's own loader). One number drives the switch: P, 0 = photo, 1 = X-ray.
const XR={P:0,want:false,built:false,busy:false,err:'',ren:null,scene:null,cam:null,comp:null,bloom:null,U:null,cv:null,sky:null,tl:0,PP:null};
const XRC={lock:[.373,.878,1],hud:[.749,.918,1],sun:[.961,.647,.141],gold:[1,.824,.361],water:[.212,.827,.949],life:[.133,.773,.545],move:[.655,.545,.98]};
const XRK=1/2.1,XRK2=1/1.3;               // switch speed: on in 2.1 s, off in 1.3 s
// the reveal: a wave from the home, 12 m to 30 km, fast once it is far
const xrR=k=>k<=0?0:k>=1?1e6:12*Math.pow(2500,k);

// ---- shaders: one set of uniforms for every layer ----
const XRG=`uniform float uTime,uReveal,uSky,uPulse,uPulseA,uFog,uSelB,uDay,uLit,uWin,uWarm,uSunA,uShK;uniform vec2 uHome,uRot;uniform vec3 uCam,uSun;
vec2 xrW(vec2 s){return vec2(s.x*uRot.x-s.y*uRot.y,s.x*uRot.y+s.y*uRot.x);}
const vec3 XFOG=vec3(.018,.07,.11);
vec3 xrFog(vec3 c,vec3 w,float k){return mix(c,XFOG*(1.+.8*uDay),(1.-exp(-distance(w,uCam)*uFog))*k);}
vec3 xrWave(vec3 c,float d){
  float rf=uReveal<9e5?exp(-max(uReveal-d,0.)/max(12.,uReveal*.03)):0.;
  float pr=exp(-(d-uPulse)*(d-uPulse)/225.)*uPulseA,pt=d<uPulse?exp(-(uPulse-d)/260.)*.14*uPulseA:0.;
  return c+vec3(.75,.95,1.)*rf*1.05+vec3(.37,.88,1.)*(pr*.9+pt);
}
vec2 xrG2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
float xrN(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  return mix(mix(dot(xrG2(i),f),dot(xrG2(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(xrG2(i+vec2(0,1)),f-vec2(0,1)),dot(xrG2(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
`;
// fragment shaders only: the shadow mask (xsun.js), drawn top-down round the home whenever the sun moves
const XRF=`uniform sampler2D uShT;uniform vec4 uShB;
float xrSh(vec2 p){if(uShK<=0.)return 0.;vec2 u=(p-uShB.xy)/uShB.z*.5+.5;if(u.x<=0.||u.y<=0.||u.x>=1.||u.y>=1.)return 0.;return texture2D(uShT,u).r*uShK;}
`;
const XRV=`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
function xrMat(frag,o={},vert){
  const T=TW.T;
  return new T.ShaderMaterial({uniforms:{...XR.U,...(o.u||{})},vertexShader:XRG+(vert||XRV),fragmentShader:XRG+XRF+frag,transparent:true,
    depthTest:o.dt!==undefined?o.dt:false,depthWrite:!!o.dw,side:o.side!==undefined?o.side:T.DoubleSide,blending:o.add?T.AdditiveBlending:T.NormalBlending});
}
const xrV3=c=>new TW.T.Vector3(c[0],c[1],c[2]);
const xrS=(e,n)=>w2s(e,n);                 // world metres (east, north) to scene metres

// ---- loading and building ----
async function xrLoad(){
  await twLoad();if(!TW.ok)throw new Error(TW.err||'three');
  if(!XR.PP){const [EC,RP,UB,SP,CS]=await Promise.all(['postprocessing/EffectComposer.js','postprocessing/RenderPass.js','postprocessing/UnrealBloomPass.js','postprocessing/ShaderPass.js','shaders/CopyShader.js'].map(f=>import('three/addons/'+f)));
    XR.PP={EC:EC.EffectComposer,RP:RP.RenderPass,UB:UB.UnrealBloomPass,SP:SP.ShaderPass,CS:CS.CopyShader}}
}
function xrBuild(){
  const T=TW.T,cv=$('#xr');XR.cv=cv;
  const ren=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance'});
  ren.outputColorSpace=T.LinearSRGBColorSpace;ren.setClearColor(0x000000,0);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,16/9,2,60000);cam.matrixAutoUpdate=false;
  const [hx,hy]=xrS(PI.unit.w[0],PI.unit.w[1]);
  XR.U={uTime:{value:0},uReveal:{value:0},uSky:{value:0},uPulse:{value:0},uPulseA:{value:0},uFog:{value:1/16000},
    uHome:{value:new T.Vector2(hx,hy)},uCam:{value:new T.Vector3()},uRot:{value:new T.Vector2(CT,ST)},uSelB:{value:-1},
    uSun:{value:new T.Vector3(0,0,1)},uDay:{value:1},uLit:{value:0},uWin:{value:0},uWarm:{value:0},uSunA:{value:0},uShK:{value:0},uShB:{value:new T.Vector4(0,0,1,0)},uShT:{value:null}};
  XR.ren=ren;XR.scene=scene;XR.cam=cam;
  xrSky();xrGround();xrZones();xrCity();xrBurj();xrHome();xsBuild();
  // bloom that keeps the canvas's alpha: while the wave spreads, the photo still shows outside it, and the glow lies on top
  const P=XR.PP,rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});
  const comp=new P.EC(ren,rt);comp.addPass(new P.RP(scene,cam));
  const bl=new P.UB(new T.Vector2(512,512),.8,.5,.38);
  Object.assign(bl.blendMaterial,{blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquationAlpha:T.AddEquation,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
  comp.addPass(bl);comp.addPass(new P.SP(P.CS));
  // the ink finish (Bones): each layer keeps its hue, drawn darker as ink, as opaque as it was bright; off in X-ray itself
  const ink=new P.SP({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 t=texture2D(tDiffuse,vUv);float m=max(max(t.r,t.g),t.b);
      vec3 h=t.rgb/max(m,1e-4);float a=clamp(pow(m,1.55)*2.1,0.,.9);vec3 c=mix(vec3(.1,.12,.18),h*.64,.84);gl_FragColor=vec4(c*a,a);}   // faint fills stay faint, lines read`});
  ink.enabled=false;comp.addPass(ink);XR.inkPass=ink;
  // Gravity's colours (gdx.js, Raed: "Gravity colours from the start"): the twin in Gravity's night-to-violet from its first frame, the
  // home's gold kept; brightness decides the step on the ramp, so lines stay lines and glass stays glass
  const gp=new P.SP({uniforms:{tDiffuse:{value:null},uK:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tDiffuse;uniform float uK;varying vec2 vUv;
      vec3 gvR(float v){return v<.25?mix(vec3(.016,.024,.051),vec3(.09,.07,.22),v/.25):v<.55?mix(vec3(.09,.07,.22),vec3(.42,.3,.86),(v-.25)/.3):v<.8?mix(vec3(.42,.3,.86),vec3(.8,.74,1.),(v-.55)/.25):mix(vec3(.8,.74,1.),vec3(1.),(v-.8)/.2);}
      void main(){vec4 t=texture2D(tDiffuse,vUv);float a=t.a;vec3 u=a>1e-4?t.rgb/a:t.rgb;
        float l=dot(u,vec3(.2126,.7152,.0722)),m=max(max(u.r,u.g),u.b),v=clamp(max(l*1.3,m*.8),0.,1.);
        float w=smoothstep(.12,.3,u.r-u.b)*smoothstep(.08,.25,u.g-u.b);
        vec3 o=mix(u,mix(gvR(v),u,w),uK);gl_FragColor=vec4(o*a,a);}`});
  gp.enabled=false;comp.addPass(gp);XR.gvPass=gp;
  XR.comp=comp;XR.bloom=bl;XR.built=true;xrSize();xmLoad();
}

// the sky: a dark dome round the camera, a thin glow at the horizon; it covers the photo last
function xrSky(){
  const T=TW.T,m=xrMat(`varying vec3 vW;void main(){vec3 d=normalize(vW-uCam);float e=d.z;
    vec3 top=mix(vec3(.004,.012,.026),vec3(.014,.05,.09),uDay),hor=mix(vec3(.03,.105,.16),vec3(.07,.2,.27),uDay),low=mix(vec3(.008,.024,.04),vec3(.016,.048,.072),uDay);
    vec3 c=e>0.?mix(hor,top,pow(clamp(e*3.2,0.,1.),.55)):mix(hor,low,clamp(-e*14.,0.,1.));
    c+=vec3(.08,.26,.34)*exp(-abs(e)*90.)*.5;
    vec2 hs=uSun.xy/max(length(uSun.xy),1e-4),hd=d.xy/max(length(d.xy),1e-4);
    c+=vec3(.55,.24,.06)*uWarm*pow(max(dot(hd,hs),0.),5.)*exp(-abs(e)*6.);
    float sd=dot(d,uSun);
    c+=vec3(1.,.75,.35)*(smoothstep(.99965,.99985,sd)*1.5+exp((sd-1.)*500.)*.16)*uSunA*step(-.03,uSun.z);
    if(e>.02&&uDay<.98){vec3 q=d*360.,f=fract(q)-.5,id=floor(q);float s=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453);
      c+=vec3(.75,.88,1.)*step(.998,s)*smoothstep(.3,0.,length(f))*(1.-uDay)*smoothstep(.02,.25,e)*(.3+.25*sin(uTime*1.7+s*60.));}
    gl_FragColor=vec4(c,uSky);}`,{side:T.BackSide});
  const s=new T.Mesh(new T.SphereGeometry(30000,48,24),m);s.renderOrder=-10;s.frustumCulled=false;XR.scene.add(s);XR.sky=s;
}

// polygons of the radar's map (world metres) as flat scene geometry
function xrPoly(rings){
  const T=TW.T,pos=[];
  for(const r of rings){
    const pts=[];for(let i=0;i<r.length;i+=2){const [x,y]=xrS(r[i],r[i+1]);pts.push(new T.Vector2(x,y))}
    if(pts.length>2&&pts[0].distanceTo(pts[pts.length-1])<.01)pts.pop();
    if(pts.length<3)continue;
    for(const f of T.ShapeUtils.triangulateShape(pts,[]))for(const k of f)pos.push(pts[k].x,pts[k].y,0);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));return g;
}
function xrLines(rings,z=.5){
  const T=TW.T,pos=[];
  for(const r of rings){const n=r.length/2;for(let i=0;i<n;i++){const j=(i+1)%n,[a,b]=xrS(r[2*i],r[2*i+1]),[c,d]=xrS(r[2*j],r[2*j+1]);pos.push(a,b,z,c,d,z)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));return g;
}
function xrLineMat(c,a){
  return xrMat(`uniform vec3 uC;uniform float uA;varying vec3 vW;void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;
    vec3 c=xrWave(uC,d);gl_FragColor=vec4(xrFog(c,vW,.75),uA);}`,{u:{uC:{value:xrV3(c)},uA:{value:a}}});
}
// water under everything, then the land with a north-up grid (100 m and 1 km), the coast drawn in light
function xrGround(){
  const T=TW.T,S=XR.scene;
  const wm=xrMat(`varying vec3 vW;void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;
    vec2 w=xrW(vW.xy);
    float n=xrN(w/1100.+vec2(uTime*.011,uTime*.007))*.7+xrN(w/330.-vec2(uTime*.018,-uTime*.012))*.3;
    float k=n*9.,f=abs(fract(k)-.5),fw=fwidth(k);
    float iso=(1.-smoothstep(fw*.4,fw*1.5,f))*(1.-smoothstep(.12,.45,fw));
    vec3 v=normalize(vW-uCam);
    float sh=.5+.5*xrN(w/140.+vec2(uTime*.05,0.));
    vec3 c=vec3(.008,.05,.098)*(.85+.3*sh)+vec3(.08,.42,.6)*iso*.6+vec3(.03,.14,.2)*pow(1.-abs(v.z),6.);
    float so=xrSh(vW.xy);c+=vec3(.012,.06,.095)*uDay*(1.-so/max(uShK,1e-3));c*=1.-.45*so;
    float sp=.5+.5*xrN(w/26.+vec2(uTime*.35,-uTime*.27)),gl=pow(max(dot(vec3(v.xy,-v.z),uSun),0.),90.);
    c+=vec3(1.,.84,.58)*gl*(.2+1.6*sp*sp)*uSunA*smoothstep(-.02,.06,uSun.z)*(1.-so);
    c=xrWave(c,d);gl_FragColor=vec4(xrFog(c,vW,1.),1.);}`);
  const wa=new T.Mesh(new T.PlaneGeometry(90000,90000),wm);wa.renderOrder=0;wa.frustumCulled=false;S.add(wa);
  const lm=xrMat(`varying vec3 vW;void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;
    vec2 w=xrW(vW.xy),a=w/100.,b=w/1000.;
    vec2 ga=abs(fract(a-.5)-.5)/fwidth(a),gb=abs(fract(b-.5)-.5)/fwidth(b);
    float la=(1.-min(min(ga.x,ga.y),1.))*(1.-smoothstep(.06,.25,max(fwidth(a.x),fwidth(a.y))));
    float lb=(1.-min(min(gb.x,gb.y),1.))*(1.-smoothstep(.06,.3,max(fwidth(b.x),fwidth(b.y))));
    vec3 c=vec3(.01,.018,.03)+vec3(.12,.46,.64)*(la*.11+lb*.26);
    float so=xrSh(vW.xy),fs=fwidth(so),se=uShK>0.?(1.-smoothstep(0.,fs*1.4+1e-4,abs(so-.5*uShK)))*step(.003,fs):0.;
    c+=vec3(.095,.105,.1)*uDay*(1.-so/max(uShK,1e-3));c*=1.-.45*so;c+=vec3(.35,.7,.85)*se*.3;
    c=xrWave(c,d);gl_FragColor=vec4(xrFog(c,vW,1.),1.);}`);
  const la=new T.Mesh(xrPoly(MAP.land),lm);la.renderOrder=1;la.frustumCulled=false;S.add(la);
  const co=new T.LineSegments(xrLines(MAP.land),xrLineMat(XRC.water,.85));co.renderOrder=5;co.frustumCulled=false;S.add(co);
}
// districts and zones from the radar's map: Creek Harbour, Ras Al Khor's mangroves and the parks, the airport
function xrZones(){
  const T=TW.T,S=XR.scene;
  const zm=(c,a,hatch)=>xrMat(`uniform vec3 uC;uniform float uA,uH;varying vec3 vW;void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;
    vec2 w=xrW(vW.xy);float s=(w.x+w.y)/26.,f=abs(fract(s)-.5),fw=fwidth(s);
    float h=(1.-smoothstep(fw*.5,fw*1.5,f))*(1.-smoothstep(.15,.45,fw))*uH;
    gl_FragColor=vec4(xrFog(xrWave(uC,d),vW,1.)*(1.-.5*xrSh(vW.xy)),uA+h*.16);}`,{u:{uC:{value:xrV3(c)},uA:{value:a},uH:{value:hatch?1:0}}});
  const Z=[[MAP.island,XRC.lock,.05,0,.95],[MAP.mangrove,XRC.life,.13,1,.85],[[...MAP.park,...MAP.lawn],XRC.life,.16,0,.6],[[...MAP.apron,...MAP.runways],XRC.move,.1,1,.7]];
  Z.forEach(([r,c,a,h,la],i)=>{
    const f=new T.Mesh(xrPoly(r),zm(c,a,h));f.renderOrder=2;f.frustumCulled=false;S.add(f);
    const l=new T.LineSegments(xrLines(r),xrLineMat(c,la));l.renderOrder=6+i;l.frustumCulled=false;S.add(l);
  });
}

// the city: one box per footprint, risen to its height as the wave passes; edges and floors drawn in light, taller = brighter.
// kind 0 the city, 1 Creek Harbour (on the island), 2 the project's towers, 3 their podiums
function xrCity(){
  const T=TW.T,B=[],isl=MAP.island[0];
  const inP=(e,n,P)=>{let c=false;for(let i=0,k=P.length-2;i<P.length;k=i,i+=2){const xi=P[i],yi=P[i+1],xk=P[k],yk=P[k+1];if((yi>n)!==(yk>n)&&e<(xk-xi)*(n-yi)/(yk-yi)+xi)c=!c}return c};
  const inRect=(t,e,n,w,d,cx,cz,m)=>{const [x,z]=twLocal(t,e,n);return Math.abs(x-cx)<w/2+m&&Math.abs(z-cz)<d/2+m};
  const skip=(e,n)=>TWT.some(t=>{const P=towerPod(t);return inRect(t,e,n,t.len,t.dep,0,0,14)||inRect(t,e,n,P[0],P[2],P[3],P[4],8)})||Math.hypot(e+7467,n+1405)<85;
  for(let i=0;i<BI.length;i+=9){
    const ce=(BI[i]+BI[i+4])/2,cn=(BI[i+1]+BI[i+5])/2;if(skip(ce,cn))continue;
    const q=[0,2,4,6].map(k=>xrS(BI[i+k],BI[i+k+1]));
    B.push([(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2,Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]),Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]),
      Math.atan2(q[1][1]-q[0][1],q[1][0]-q[0][0]),Math.max(3,BI[i+8]),inP(ce,cn,isl)?1:0,3.6]);
  }
  // Creek Waters 2 and 1: the lens's own scanner boxes (scene metres, square to the scene axes), and their podiums
  const bx=(b,k,fl)=>B.push([(b[0]+b[3])/2,(b[1]+b[4])/2,b[3]-b[0],b[4]-b[1],0,b[5],k,fl]);
  XR.cw2=B.length;bx(TOWER,2,3.35);XR.cw1=B.length;bx(TOWER1,2,3.35);bx(PODIUM,3,4.25);
  {const t=TWT[1],P=towerPod(t),[e,n]=twWorld(t,P[3],P[4]),[x,y]=xrS(e,n),a=twWorld(t,1,0),o=twWorld(t,0,0),[ax,ay]=dirS(a[0]-o[0],a[1]-o[1]);
    B.push([x,y,P[0],P[2],Math.atan2(ay,ax),P[1],3,4.25])}
  const box=new T.BoxGeometry(1,1,1);box.translate(0,0,.5);
  const n=B.length,aB=new Float32Array(n*4);
  B.forEach((b,k)=>aB.set([b[5],b[6],twHash('x'+k),b[7]],k*4));
  box.setAttribute('aB',new T.InstancedBufferAttribute(aB,4));
  const m=xrMat(`varying vec3 vL,vS,vNl,vW,vNw;varying vec4 vB;varying float vG,vSel;
    void main(){
      float d=distance(vW.xy,uHome);if(d>uReveal)discard;
      float H=vS.z*vG;vec3 m=vec3(vL.xy*vS.xy,vL.z*vS.z),an=abs(vNl);
      float eR=min(vS.x*.5-abs(m.x),vS.y*.5-abs(m.y)),eZ=min(m.z,H-m.z);
      float e=an.z>.5?eR:an.x>.5?min(vS.y*.5-abs(m.y),eZ):min(vS.x*.5-abs(m.x),eZ);
      float fw=fwidth(e),ln=1.-smoothstep(fw*.5,fw*1.6,e),halo=exp(-e/(1.2+fw*2.5));
      float fa=smoothstep(.05,.35,fw/max(min(vS.x,vS.y),1.));ln*=1.-fa*.6;halo*=1.-fa;
      float z=m.z/vB.w,fz=fwidth(z),fl=an.z<.5?(1.-smoothstep(fz*.4,fz*1.4,abs(fract(z+.5)-.5)))*(1.-smoothstep(.2,.55,fz)):0.;
      float h01=smoothstep(6.,170.,vS.z),up=m.z/max(H,1.),k=vB.y;
      vec3 body=mix(vec3(.012,.034,.064),vec3(.022,.08,.14),h01),edge=mix(vec3(.11,.42,.6),vec3(.42,.86,1.),h01)*mix(.62,1.,h01);
      float scan=0.;
      if(k>.5&&k<1.5){edge=vec3(.6,.9,1.)*.95;body*=1.15;}
      else if(k>1.5){vec3 a=vec3(.961,.647,.141);body=vec3(.07,.04,.012)*(k>2.5?.8:1.);edge=a*(k>2.5?.9:1.35);
        float y=fract(uTime*.09+vB.z)*H,sq=(m.z-y)/clamp(fw*1.6,.25,2.2);scan=exp(-sq*sq)*(k>2.5?0.:1.);}
      float lam=max(dot(normalize(vNw),uSun),0.)*uShK;
      body=body*(1.-.45*uShK*(1.-lam))*(1.-.35*uLit)+vec3(.085,.1,.105)*lam*(.45+.55*h01);
      edge*=(1.+.55*lam)*(1.-.28*uLit);edge=mix(edge,edge*vec3(1.12,1.,.86),lam*.6);
      if(vSel>.5){edge=vec3(1.,.84,.42)*1.7;body=body*.6+vec3(.08,.06,.02);}
      vec3 c=body*(.55+.95*up)+edge*(ln*1.05+halo*.13+fl*(k>1.5?.4:.05+.07*h01))+(an.z>.5?edge*.1:vec3(0.));
      c+=vec3(1.,.8,.4)*scan*1.4;
      if(an.z<.5&&k<1.5&&uWin>.002&&vSel<.5){
        float u=an.x>.5?m.y:m.x;vec2 g=vec2(u/4.2,m.z/vB.w),f=fract(g),id=floor(g);
        float hw=fract(sin(dot(id+vB.z*vec2(91.7,37.3),vec2(12.9898,78.233)))*43758.5453);
        float bx=smoothstep(.14,.24,f.x)*smoothstep(.86,.76,f.x)*smoothstep(.2,.3,f.y)*smoothstep(.86,.76,f.y);
        float fg=max(fwidth(g.x),fwidth(g.y)),wv=mix(step(1.-uWin,hw)*bx,uWin*.22,smoothstep(.12,.45,fg))*step(.5,id.y);
        c+=mix(vec3(1.,.6,.24),vec3(.75,.88,1.),step(.82,fract(hw*7.13)))*wv*.9;
      }
      c=xrWave(c,d);
      vec3 cf=xrFog(c,vW,1.),ce=xrFog(c,vW,.55);
      gl_FragColor=vec4(mix(cf,ce,clamp(ln+halo*.4,0.,1.)),1.);
    }`,{dt:true,dw:true,side:T.FrontSide},
    `attribute vec4 aB;varying vec3 vL,vS,vNl,vW,vNw;varying vec4 vB;varying float vG,vSel;
    void main(){
      vec3 c=vec3(instanceMatrix[3].xy,0.);float d=distance(c.xy,uHome);
      float g=clamp((uReveal-d)/(90.+d*.22),0.,1.);g=g*g*(3.-2.*g);
      vec3 p=position;p.z*=max(g,.002);
      vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);
      vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vL=vec3(position.xy,position.z*max(g,.002));vNl=normal;vNw=mat3(modelMatrix*instanceMatrix)*normal;vW=w.xyz;vB=aB;vG=g;vSel=abs(float(gl_InstanceID)-uSelB)<.5?1.:0.;
      gl_Position=projectionMatrix*viewMatrix*w;
    }`);
  const im=new T.InstancedMesh(box,m,n),M=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),Zx=new T.Vector3(0,0,1);
  B.forEach((b,k)=>{q.setFromAxisAngle(Zx,b[4]);p.set(b[0],b[1],0);s.set(b[2],b[3],b[5]);M.compose(p,q,s);im.setMatrixAt(k,M)});
  im.renderOrder=20;im.frustumCulled=false;XR.scene.add(im);XR.city=im;XR.B=B;
}
// Burj Khalifa: the 3D model's stepped hexagon, in light
function xrBurj(){
  const T=TW.T,gs=[],segs=[[40,150],[35,130],[30,118],[25,104],[20,92],[15,78],[11,62],[7.5,44],[4.5,26]];let z=0;
  for(const [r,h] of segs){const c=new T.CylinderGeometry(r*.9,r,h,6,1);c.rotateX(Math.PI/2);c.translate(0,0,z+h/2);gs.push(c);z+=h}
  const sp=new T.CylinderGeometry(.5,3,828-z,6,1);sp.rotateX(Math.PI/2);sp.translate(0,0,z+(828-z)/2);gs.push(sp);
  const g=TW.X.merge(gs,false),[bx,by]=xrS(-7467,-1405);
  const grow=`float g=clamp((uReveal-distance(vec2(${bx.toFixed(1)},${by.toFixed(1)}),uHome))/1800.,0.,1.);g=g*g*(3.-2.*g);`;
  const vs=`varying vec3 vW,vN;void main(){${grow}vec3 p=position;p.z*=max(g,.002);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
  const m=xrMat(`varying vec3 vW,vN;void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;
    vec3 v=normalize(uCam-vW);float fr=pow(max(1.-abs(dot(normalize(vN),v)),0.),2.2);
    float z=vW.z/4.,fz=fwidth(z),fl=(1.-smoothstep(fz*.4,fz*1.4,abs(fract(z+.5)-.5)))*(1.-smoothstep(.2,.55,fz));
    vec3 c=vec3(.03,.1,.17)*(.6+vW.z/828.)+vec3(.62,.93,1.)*(fr*.95+fl*.16)+vec3(.8,.97,1.)*smoothstep(560.,828.,vW.z)*.7;
    c+=vec3(.06,.09,.11)*max(dot(normalize(vN),uSun),0.)*uShK+vec3(.55,.8,1.)*fl*.22*uLit;
    c=xrWave(c,d);gl_FragColor=vec4(xrFog(c,vW,.5),1.);}`,{dt:true,dw:true,side:T.FrontSide},vs);
  const b=new T.Mesh(g,m);b.position.set(bx,by,0);b.renderOrder=21;b.frustumCulled=false;XR.scene.add(b);XR.burj=b;
  const em=xrMat(`varying vec3 vW,vN;void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;gl_FragColor=vec4(xrFog(vec3(.7,.95,1.)*1.3,vW,.45),1.);}`,{dt:true},vs);
  const e=new T.LineSegments(new T.EdgesGeometry(g,20),em);e.position.copy(b.position);e.renderOrder=22;e.frustumCulled=false;XR.scene.add(e);
}
// home 4503: seen through the tower's walls, gold, with a thin beam up into the sky so it can be found from anywhere
function xrHome(){
  const T=TW.T,b=UNIT45,w=b[3]-b[0],d=b[4]-b[1],h=b[5]-b[2],cx=(b[0]+b[3])/2,cy=(b[1]+b[4])/2;
  const kn=`smoothstep(60.,260.,distance(uCam,vec3(${cx.toFixed(2)},${cy.toFixed(2)},${(b[2]+h/2).toFixed(2)})))`;
  const g=new T.BoxGeometry(w,d,h);g.translate(cx,cy,b[2]+h/2);
  const m=xrMat(`varying vec3 vW;void main(){float k=${kn};if(uReveal<30.||k<=0.)discard;float p=.75+.25*sin(uTime*3.);gl_FragColor=vec4(vec3(1.,.82,.36)*1.6*p,.55*k);}`,{add:true,side:T.FrontSide});
  const u=new T.Mesh(g,m);u.renderOrder=40;u.frustumCulled=false;XR.scene.add(u);
  const em=xrMat(`varying vec3 vW;void main(){float k=${kn};if(uReveal<30.||k<=0.)discard;gl_FragColor=vec4(vec3(1.,.86,.45)*2.2,k);}`,{add:true});
  const e=new T.LineSegments(new T.EdgesGeometry(g),em);e.renderOrder=41;e.frustumCulled=false;XR.scene.add(e);
  const bg=new T.CylinderGeometry(1.6,1.6,520,8,1,true);bg.rotateX(Math.PI/2);bg.translate(cx,cy,b[5]+260);
  const bm=xrMat(`varying vec3 vW;void main(){float k=clamp(uReveal/400.-1.,0.,1.)*${kn}*smoothstep(150.,700.,distance(uCam.xy,vW.xy));if(k<=0.)discard;float t=(vW.z-${b[5].toFixed(1)})/520.;
    float a=(1.-t)*(1.-t)*k*(.75+.25*sin(uTime*2.-t*14.));gl_FragColor=vec4(vec3(1.,.8,.38)*1.5*a,a);}`,{add:true,dt:true});
  const be=new T.Mesh(bg,bm);be.renderOrder=42;be.frustumCulled=false;XR.scene.add(be);
  const hm=new T.ShaderMaterial({uniforms:XR.U,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:XRG+`varying vec2 vU;void main(){vU=position.xy;vec4 c=viewMatrix*vec4(${cx.toFixed(2)},${cy.toFixed(2)},${(b[2]+h/2).toFixed(2)},1.);float s=clamp(-c.z*.03,9.,140.);c.xy+=position.xy*s;gl_Position=projectionMatrix*c;}`,
    fragmentShader:XRG+`varying vec2 vU;void main(){float k=${kn};if(uReveal<30.||k<=0.)discard;float r=length(vU),p=.8+.2*sin(uTime*3.);float a=(exp(-r*r*7.)*.9+smoothstep(.06,0.,abs(r-.55-.04*sin(uTime*3.)))*.8)*k;gl_FragColor=vec4(vec3(1.,.85,.45)*a*p,a);}`});
  const ha=new T.Mesh(new T.PlaneGeometry(2,2),hm);ha.renderOrder=43;ha.frustumCulled=false;XR.scene.add(ha);
}

// ---- every frame: the lens's camera, the switch, the pulse ----
function xrSize(){
  if(!XR.built)return;const W=G0.W,H=G0.H,pr=Math.min(devicePixelRatio||1,isPhone()?2:1.5);
  XR.ren.setPixelRatio(pr);XR.ren.setSize(W,H,false);XR.comp.setPixelRatio(pr);XR.comp.setSize(W,H);bnSize();
}
function xrCam(C){
  const c=XR.cam,M=C.M;
  c.matrix.set(M[0],M[1],M[2],C.x,M[3],M[4],M[5],C.y,M[6],M[7],M[8],C.z,0,0,0,1);c.matrixWorld.copy(c.matrix);c.matrixWorldInverse.copy(c.matrix).invert();
  c.fov=2*Math.atan(.5/KY)*R2D;c.aspect=KY/KX;c.near=clamp(C.z*.006,.3,3);c.far=60000;
  c.setViewOffset(G.dw,G.dh,-G.ox,-G.oy,G.W,G.H);
  XR.U.uCam.value.set(C.x,C.y,C.z);XR.sky.position.set(C.x,C.y,C.z);
  // the film's seam warp near frame 240 moves the lens's tags: move the twin with them
  const J=JOIN,p=C.p;let w=0;if(XF.C||C.live)w=0;else if(p>J.f-J.pre&&p<=J.f)w=ease((p-J.f+J.pre)/J.pre);else if(p>J.f&&p<J.f+J.post)w=1-ease((p-J.f)/J.post);
  const tf=w>0?`translate(${(J.dx*w/100*G.dw).toFixed(1)}px,${(J.dy*w/100*G.dh).toFixed(1)}px) scale(${(1+(J.s-1)*w).toFixed(4)})`:'';
  if(XR.cv.style.transform!==tf)XR.cv.style.transform=tf;
}
function xrFrame(ts){
  const now=window.__xrT!=null?window.__xrT:performance.now()/1000,dt=Math.min(.1,now-(XR.tl||now));XR.tl=now;   // __xrT: tests pin the clock
  const want=XR.lg?XR.lw:XR.want;   // over the live map (xrLive) its own switch, so none of X-ray's panels take it for X-ray
  XR.P=window.__xrHold!=null?window.__xrHold:clamp(XR.P+(want?dt*(XR.kf||XRK):-dt*XRK2),0,1);   // kf: Gravity covers the photo faster
  // Gravity's colours: on while Gravity runs, and while the twin fades back to the photo after it; back to X-ray's as it comes down into X-ray or Bones
  if(XR.gvHold&&XR.P<=0&&!want){XR.gvHold=0;XR.gvK=0}
  const gw=!!(GV&&GV.ph&&(GV.ph!=='out'||GV.next==='real'||(GV.ok||0)<.45))||!!XR.gvHold;
  XR.gvK=clamp((XR.gvK||0)+(gw?dt/.5:-dt/.8),0,1);XR.gvL=!!(GV&&GV.ph)||!!XR.gvHold;
  if(XR.gvPass){XR.gvPass.enabled=XR.gvK>0;XR.gvPass.uniforms.uK.value=ease(XR.gvK)}   // __xrHold: tests pin the switch
  xmFrame(now);
  const P=XR.P,b=document.body.classList,lg=XR.lg;
  if(lg){   // over the live map, only as Gravity's way in and out (xrLive): none of X-ray's own screen
    if(!LIVE.act){XR.lw=false;XR.P=0}   // the live map was left
    if(XR.P<=0&&!XR.lw){XR.cv.hidden=true;XR.cv.style.visibility='';XR.lg=false;XR.gvHold=0;XR.gvK=0;gvFlat(1);return}
  }else{
    if(P>=1&&!XR.hinted){XR.hinted=1;xmHint(1)}
    if(P<=0&&!XR.want){if(!XR.cv.hidden){XR.cv.hidden=true;b.remove('xr','xr2');xmChip()}bnOff();if(XR.ov){XR.ov=false;b.remove('xov')}return}
    b.toggle('xr',XR.want||P>.3);b.toggle('xr2',P>=1);
  }
  const U=XR.U;U.uReveal.value=xrR(clamp((P-.07)/.8,0,1));U.uSky.value=ease(clamp((P-.55)/.4,0,1));U.uTime.value=now%1000;
  const pt=(now%4.5)/4.5;U.uPulse.value=pt*3600;U.uPulseA.value=(1-pt)*(1-pt)*ease(clamp((P-.9)/.1,0,1))*(1-(XR.gvK||0));   // no home pulse in Gravity's colours
  XR.bloom.strength=.8*ease(clamp(P/.4,0,1));
  xsFrame();
  const C=lg?(LIVE.map?camLive(0):null):S.cam;if(!C)return;xrCam(C);   // over the live map: the map's own camera, this frame
  if(lg){const gh=!!(GV&&GV.ph&&GV.M>=1),v=gh?'hidden':'';if(XR.cv.style.visibility!==v)XR.cv.style.visibility=v;if(!gh)XR.comp.render();return}   // Gravity's map covers it once up
  const m=bnStep(dt),ov=m>=1&&bnXL();
  const gh=!!(GV&&GV.ph&&GV.M>=1);if(gh!==!!XR.gh){XR.gh=gh;XR.cv.style.visibility=gh?'hidden':'';if(BN.cv)BN.cv.style.visibility=gh?'hidden':''}
  if(gh)return;   // Gravity's map (gdx.js) covers the whole picture: X-ray rests under it   // Bones (bones.js) fades over X-ray; with X-ray's layers on, they are drawn over Bones in ink
  XR.cv.style.opacity=ov?'':m>0?(1-m).toFixed(3):'';if(ov!==XR.ov){XR.ov=ov;b.toggle('xov',ov)}
  if(m<1||ov){if(ov)xrInk(true);XR.comp.render();if(ov)xrInk(false)}
  if(m>0)bnRender(C,now);
  mtLabels(C);
}
// X-ray's layers over Bones: only the layers draw (sky, ground, zones and the home stay off), the city writes depth only and first,
// so roads, grid and dots hide behind buildings as they would on the white model; no bloom, no fog; the ink pass does the finish
function xrInk(on){
  const S=XR.scene,K=XR.ink||(XR.ink={v:new Map(),d:new Map()}),cm=XR.city.material,lay=new Set(Object.entries(XM.obj).filter(([k])=>!(k==='xmetro'&&mtOn())).map(([,o])=>o));   // ?bones: Bones draws the metro itself
  if(on){S.children.forEach(o=>{if(lay.has(o))return;K.v.set(o,o.visible);if(o!==XR.city)o.visible=false});
    K.c=[cm.colorWrite,cm.depthWrite,XR.city.renderOrder];cm.colorWrite=false;cm.depthWrite=true;XR.city.renderOrder=-20;XR.city.visible=subOn('xbld');
    S.traverse(o=>{const q=o.material;if(!q||o===XR.city||Array.isArray(q))return;if(!K.d.has(q))K.d.set(q,q.depthTest);q.depthTest=true});
    K.b=XR.bloom.strength;XR.bloom.strength=0;K.f=XR.U.uFog.value;XR.U.uFog.value=0;XR.inkPass.enabled=true;return}
  for(const [o,v] of K.v)o.visible=v;K.v.clear();[cm.colorWrite,cm.depthWrite,XR.city.renderOrder]=K.c;
  for(const [q,d] of K.d)q.depthTest=d;K.d.clear();XR.bloom.strength=K.b;XR.U.uFog.value=K.f;XR.inkPass.enabled=false;
}
async function xrToggle(on){
  if(on===undefined)on=!XR.want;
  if(!on&&(XF.C||XF.anim)){xfBack(cur,()=>xrToggle(false));return}
  if(on&&(!ready||LIVE.act||TW.on))return;
  if(on&&!XR.built){
    if(XR.busy)return;XR.busy=true;XR.err='';xrUI();
    try{await xrLoad();xrBuild()}catch(e){XR.err='X-ray needs a newer browser';(window.__lensErr=window.__lensErr||[]).push('xray '+String(e).slice(0,200))}
    XR.busy=false;if(!XR.built){xrUI();return}
  }
  if(!XR.built)return;
  XR.want=on;if(on){XR.cv.hidden=false;XR.tl=performance.now()/1000;xrSize();XR.gvHold=0;if(!(GV&&GV.ph))XR.gvK=0}
  xrUI();if(shownL>=0)renderIntel(shownL,false);
  say(on?'X-ray on: the city as data. Press X to go back to the photo.':'X-ray off: back to the photo.');
}
// Gravity's way in and out on the live map, as it was on the film (Raed, 17–18 Dec 2026: "it was very beautiful ... before we change
// the map"; chose "bring back the old effect itself"): X-ray's glowing twin spreads out from home 4503 over the map in Gravity's violet,
// the sky closes over it, then the camera turns over; on the way back the twin draws back into home and the map comes out round it.
// Drawn on X-ray's own canvas over the map with the map's camera; none of X-ray's panels or hints. on: true starts the cover,
// false lets it fade (Gravity's colours held). still(): whether it is still wanted once built. Resolves false when it did not start.
async function xrLive(on,still){
  if(!on){if(XR.lg){XR.lw=false;XR.kf=0}return true}
  if(!LIVE.map||XR.err)return false;
  if(!XR.built){
    if(XR.busy)return false;XR.busy=true;
    try{await xrLoad();xrBuild()}catch(e){XR.err='X-ray needs a newer browser';(window.__lensErr=window.__lensErr||[]).push('xray '+String(e).slice(0,200))}
    XR.busy=false;if(!XR.built)return false;
  }
  if(!LIVE.map||(still&&!still()))return false;   // no longer wanted (Gravity left, or it went on without the cover)
  Object.assign(XR,{lg:true,lw:true,kf:1/1.1,gvK:1,gvHold:0,tl:performance.now()/1000});
  if(XR.P<=0)XR.P=0;XR.cv.hidden=false;XR.cv.style.visibility='';XR.cv.style.transform='';XR.cv.style.opacity='';xrSize();gvFlat(1);
  return true;
}
function xrUI(){
  const b=$('#xrB');if(!b)return;b.setAttribute('aria-pressed',XR.want&&!BN.want?'true':'false');bnUI();b.classList.toggle('busy',XR.busy);b.disabled=!!XR.err;
  b.title=XR.err||(XR.want?'Back to the photo (X)':'X-ray: the city as data (X)');xdUI();v2Mood();
}
// the key to what the X-ray shows, at the top of the intel panel
function xrKey(noSel){
  const r=(c,t,s)=>`<div class="xk"><i style="--c:${c}"></i><span>${t}</span><b>${s}</b></div>`,dm='<span class="xdm">DEMO</span>';
  return (noSel?'':xmSelHTML())+`<section class="sc xrk" data-sec="xr" style="--c:var(--lock)"><div class="sh"><button class="tg" data-tg="xr" aria-expanded="true"><i class="chev"></i><span class="st">X-ray</span><span class="ss">Drag, zoom, turn · tap anything</span></button></div><div class="sb">`+
    xmKeyHTML()+
    r('#5fe0ff','Buildings','3,311 · real heights')+r('#fde047','Sun & shade','NOAA sun · shadows from the heights')+r('#f5a524','Creek Waters 1 + 2','under construction')+r('#ffd25c','Home 4503','the pulse starts here')+
    r('#bfeaff','Roads','OpenStreetMap')+(XT.live?r('#a9c3ff','Traffic · live','Mapbox congestion · © Mapbox'):r('#a9c3ff',`Traffic ${dm}`,'light blue towards you, deep blue away'))+
    r('#6f9cf0','Metro',mtOn()?'on its viaducts, in its tunnels · trains DEMO · Blue Line 2029':'Red, Green · Blue Line 2029')+r('#22c58b','Daily life','schools, clinics, parks, shops')+
    r('#5b8cff','Communities','and land use · OSM')+r('#a9c3ff','Flights · DXB',`runway ${XA.dir} in use (wind) · planes DEMO`)+r('#ff8a7f','Aircraft noise','ESTIMATE · bands from 55 dB')+r('#cbd5e1','Wind',S.wx?`live · ${Math.round(S.wx.ws)} km/h ${card(S.wx.wd)}`:'no live data')+
    `</div></section>`;
}
