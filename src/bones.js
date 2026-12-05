// ---------- Bones: the city as a white model (the second mood of the 3D view; X-ray is the first) ----------
// Same camera, rail, day bar and free camera as X-ray, a different finish: ink on white. Creek Island, the lens's test land,
// in detail from OpenStreetMap (its buildings and mapped heights, roads, paths, parks, the marina, bridges); the rest of Dubai as
// white boxes from the radar's 3,311 footprints; Creek Waters 1 + 2 floor by floor from the lens's own model; Burj Khalifa.
// Home 4503 is the one colour. The sun is the day bar's, with real shadows. The marks answer Bones' question (how big, how high,
// what is around it, what will block my view): your floor as a plane with the towers that rise above it, the view from 4503
// tinted where a tower stands above your floor, rings round the home and heights drawn like an architect's drawing.
// Its own canvas (#bn), lit with three.js's standard materials; X-ray's canvas fades under it (BN.M, 0 = X-ray, 1 = Bones).
const BONES_URL=CDN+'3a668d9e-1a3f-460f-9fbb-4b240a2cff5b.json';   // v3: tools/bones (bones_data.py + proj.py): the island and its projects
const BN={want:false,M:0,built:false,busy:false,err:'',st:0,d:null,ren:null,scene:null,cam:null,cv:null,sun:null,hemi:null,U:null,sel:null,
  isl:null,ib:[],city:null,ci:[],cw:{},burj:null,trees:null,plane:null,dim:null,lab:{},dc:[0,0],tl:0,above:[],cnt:{isl:0,map:0,est:0,box:0,city:0}};
const BNK=1/1.1,BN_ZB=-6,BN_WR=2000;                 // mood crossfade 1.1 s; the model's base; your floor's reach round the home
const BN_VIEW=[159,399];                             // the view from 4503: its glass faces 234° and 324°, 75° either side
const bnFZ=()=>twY(TWT[0],45);                       // level 45, scene metres up
const bnOn=()=>BN.built&&BN.want&&XR.want;
const BN_XL=['xroad','xmetro','xgrid','xlife','xzone','xair','xwind'];   // X-ray's layers drawn over Bones in ink (Buildings and Sun & shade act on Bones itself)
function bnXL(){return BN_XL.some(k=>subOn(k))}
const BN_GATE=!/[?&]classic\b/.test(location.search);   // Bones, the new metro and the new screen for everyone since 4 Dec 2026; ?classic opens the old lens
if(!BN_GATE)document.documentElement.classList.add('nobn');

// ---- the switch ----
async function bnToggle(on){
  if(on===undefined)on=!bnOn();
  if(on&&!BN_GATE)return;
  if(!on){if(XR.want)xrToggle(false);else{BN.want=false;bnUI()}return}
  if(!ready||LIVE.act||TW.on)return;
  if(!BN.built){
    if(BN.busy)return;BN.busy=true;BN.err='';bnUI();
    try{await xrLoad();await bnLoadPP();bnBuild()}catch(e){BN.err='Bones needs a newer browser';(window.__lensErr=window.__lensErr||[]).push('bones '+String(e).slice(0,200))}
    BN.busy=false;if(!BN.built){bnUI();return}
  }
  const fromPhoto=!XR.want&&XR.P<=.05;
  BN.want=true;if(fromPhoto)BN.M=1;
  if(!XR.want)await xrToggle(true);
  if(!XR.want){BN.want=false;bnUI();return}
  bnUI();xrUI();xmChip();if(shownL>=0)renderIntel(shownL,false);
  say('Bones on: the city as a white model. Press B to go back to the photo, X for X-ray.');
}
// in the 3D view: Bones (true) or X-ray (false), a crossfade under the same camera
function bnMood(b){
  if(b&&!BN_GATE)return;
  if(b&&!BN.built){bnToggle(true);return}
  BN.want=!!b;bnUI();xrUI();xmChip();if(shownL>=0)renderIntel(shownL,false);
  say(b?'Bones: the city as a white model.':'X-ray: the city as data.');
}
function bnUI(){
  const b=$('#bnB');if(!b)return;b.setAttribute('aria-pressed',bnOn()?'true':'false');b.classList.toggle('busy',BN.busy);b.disabled=!!BN.err;
  b.title=BN.err||(bnOn()?'Back to the photo (B)':'Bones: the city as a white model (B)');v2Mood();
}

// ---- materials: three.js's standard material, with the lens's reveal, facade lines, your floor and the view patched in ----
function bnPatch(m,o={}){
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,BN.U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
uniform float uReveal;uniform vec2 uHome;varying vec3 vBW,vBN;varying float vH;${o.h==='attr'?'attribute float aH;':''}${o.grow==='attr'?'attribute vec2 aC;':''}${o.sel==='attr'?'attribute float aId;varying float vId;':''}${o.sel==='inst'?'uniform float uSelI;varying float vSelI;':''}`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
${o.grow?`{vec2 c=${o.grow==='inst'?'(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xy':'aC'};float d=distance(c,uHome);float g=clamp((uReveal-d)/(90.+d*.22),0.,1.);g=g*g*(3.-2.*g);transformed.z*=max(g,.002);}`:''}
{vec4 bw=vec4(transformed,1.);vec3 bq=normal;
#ifdef USE_INSTANCING
bw=instanceMatrix*bw;bq=mat3(instanceMatrix)*bq;
#endif
vBW=(modelMatrix*bw).xyz;vBN=normalize(mat3(modelMatrix)*bq);}
${o.h==='attr'?'vH=aH;':o.h==='inst'?'vH=1.;\n#ifdef USE_INSTANCING\nvH=length(instanceMatrix[2].xyz);\n#endif\n':typeof o.h==='number'?`vH=${o.h.toFixed(1)};`:'vH=0.;'}
${o.sel==='attr'?'vId=aId;':''}${o.sel==='inst'?'vSelI=abs(float(gl_InstanceID)-uSelI)<.5?1.:0.;':''}`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform float uReveal,uTime,uPlaneZ,uPlaneK,uViewK,uWC,uWH,uWR,uNight,uRingK,uDiscR,uSelA,uRimK,uHF,uSiteK,uSiteN;uniform vec2 uHome,uDC;uniform vec3 uSite[12],uSiteC[12];varying vec3 vBW,vBN;varying float vH;
${o.sel==='attr'?'varying float vId;':''}${o.sel==='inst'?'varying float vSelI;':''}
float bnLine(float d,float w){float f=fwidth(d);return 1.-smoothstep(w,w+f*1.5,abs(d));}`)
    .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
float bnGlass=0.;
if(distance(vBW.xy,uHome)>uReveal)discard;
${o.disc>0?'if(uDiscR>0.&&distance(vBW.xy,uDC)>uDiscR+.6)discard;':o.disc<0?'if(uDiscR>0.&&distance(vBW.xy,uDC)<uDiscR-.6)discard;':''}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
${o.fac?`{float wall=1.-smoothstep(.3,.6,abs(vBN.z));
  // towers (24 m and up): a white slab at each floor and pale glass between, like a sales-gallery model; the rest: etched floor lines
  float fz=(vBW.z-2.)/${(o.ftf||3.4).toFixed(2)},fr=fract(fz),df=min(fr,1.-fr),fw=fwidth(fz),far=smoothstep(.34,.85,fw);
  float tall=${o.floors===false?'0.':'step(24.,vH)'}*step(2.,vBW.z);
  float sl=1.-smoothstep(.17,.17+fw*1.3,fr);
  bnGlass=tall*wall*mix(1.-sl,.5,far);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.88,.93),bnGlass*.55);
  float gf=${o.floors===false?'0.':'(1.-tall)*(1.-smoothstep(.03,.03+fw*1.4,df))*(1.-smoothstep(.45,.9,fw))'};
  vec2 t=normalize(vec2(vBN.y,-vBN.x)+1e-5);float u=dot(vBW.xy,t)/1.75,fu=fract(u),du=min(fu,1.-fu),fwu=fwidth(u);
  float gm=(1.-smoothstep(.022,.022+fwu*1.4,du))*(1.-smoothstep(.22,.55,fwu))*.42;
  float gg=max(gf,gm)*wall;diffuseColor.rgb*=1.-.3*gg;
  diffuseColor.rgb*=mix(1.,mix(.7,1.,smoothstep(0.,11.,vBW.z)),wall);}`:''}
${o.hf?`if(uHF>.5&&vH>0.){vec3 c=vec3(1.);
  if(uHF<1.5)c=vH<30.?vec3(1.):vH<80.?vec3(.86,.93,.98):vH<150.?vec3(.66,.84,.96):vH<200.?vec3(.44,.7,.93):vec3(.24,.52,.88);
  else c=vH>uPlaneZ?vec3(.44,.77,.95):vec3(1.);
  diffuseColor.rgb*=c;bnGlass*=.4;}`:''}
${o.hf?`if(uSiteK>.5&&vH>0.){for(int i=0;i<12;i++){if(float(i)>=uSiteN)break;vec3 s=uSite[i];
  if(distance(vBW.xy,s.xy)<s.z){diffuseColor.rgb=mix(diffuseColor.rgb,uSiteC[i],.72);bnGlass*=.3;break;}}}`:''}
${o.view?`if(uViewK>0.&&vBW.z>uPlaneZ+.4){vec2 v=vBW.xy-uHome;float L=length(v),a=atan(v.y,v.x),da=abs(mod(a-uWC+3.14159265,6.2831853)-3.14159265);
  float k=(1.-smoothstep(uWH-.004,uWH,da))*(1.-smoothstep(uWR*.82,uWR,L))*step(60.,L)*uViewK;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.80,.95),.55*k);}`:''}
${o.sel==='attr'?'if(abs(vId-uSelA)<.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,.74,.38),.5);':''}
${o.sel==='inst'?'if(vSelI>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,.74,.38),.5);':''}
${o.rings?`if(uRingK>0.){float d=distance(vBW.xy,uHome),a=atan(vBW.y-uHome.y,vBW.x-uHome.x),ink=0.;
  for(int i=0;i<3;i++){float r=i==0?250.:i==1?500.:1000.;ink=max(ink,bnLine(d-r,.35)*step(.38,fract(a*r/14.)));}
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.13,.18),ink*.8*uRingK);}
if(uRimK>0.&&uDiscR>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.13,.18),bnLine(distance(vBW.xy,uDC)-uDiscR-2.5,.45)*.7*uRimK);`:''}`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
${o.plane?`if(uPlaneK>0.){float L=distance(vBW.xy,uHome),ln=bnLine(vBW.z-uPlaneZ,.32)*(1.-smoothstep(uWR*.85,uWR,L))*(1.-smoothstep(.3,.6,abs(vBN.z)));
  totalEmissiveRadiance+=vec3(.12,.7,1.)*ln*2.6*uPlaneK;}`:''}
`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.2,bnGlass);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
${o.water?`{vec2 w=vBW.xy;float e=.6;float n1=sin(w.x*.045+uTime*.6)*sin(w.y*.038-uTime*.45)+.6*sin((w.x+w.y)*.11+uTime*1.1)*sin((w.x-w.y)*.09-uTime*.8);
  float n2=sin((w.x+e)*.045+uTime*.6)*sin(w.y*.038-uTime*.45)+.6*sin((w.x+e+w.y)*.11+uTime*1.1)*sin((w.x+e-w.y)*.09-uTime*.8);
  float n3=sin(w.x*.045+uTime*.6)*sin((w.y+e)*.038-uTime*.45)+.6*sin((w.x+w.y+e)*.11+uTime*1.1)*sin((w.x-w.y-e)*.09-uTime*.8);
  float fz=1.-smoothstep(.04,.2,length(fwidth(w*.11)));vec3 dn=vec3((n1-n2)/e,(n1-n3)/e,0.)*.9*fz;normal=normalize(normal+(viewMatrix*vec4(dn,0.)).xyz*.3);}`:''}`);
  };
  m.customProgramCacheKey=()=>'bn'+JSON.stringify(o);
  return m;
}
function bnStd(hex,o={},p={}){const T=TW.T;return bnPatch(new T.MeshStandardMaterial(Object.assign({color:new T.Color(hex),roughness:.82,metalness:0},p)),o)}

// ---- geometry: prisms from rings (scene metres), grouped by key ----
class BnAcc{
  constructor(){this.g={}}
  arr(k){return this.g[k]||(this.g[k]={p:[],c:[],id:[],h:[]})}
  push(k,a,b,c,cx,cy,id,h=0){const A=this.arr(k);A.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);A.c.push(cx,cy,cx,cy,cx,cy);A.id.push(id,id,id);A.h.push(h,h,h)}
  // rings: [[x,y,x,y,...], hole, ...]; o: {top (default true), wall (default true), cut (key for walls on the disc's rim), c:[cx,cy], id}
  prism(k,rings,z0,z1,o={}){
    const T=TW.T,sa=v=>{let s=0;for(let i=0,j=v.length-1;i<v.length;j=i++)s+=v[j].x*v[i].y-v[i].x*v[j].y;return s/2};
    let R=rings.map(r=>{const v=[];for(let i=0;i+1<r.length;i+=2)v.push(new T.Vector2(r[i],r[i+1]));return v}).filter(v=>v.length>=3);
    if(!R.length)return;
    if(sa(R[0])<0)R[0].reverse();for(let i=1;i<R.length;i++)if(sa(R[i])>0)R[i].reverse();
    const cx=o.c?o.c[0]:0,cy=o.c?o.c[1]:0,id=o.id==null?-1:o.id,hh=o.h==null?z1:o.h;
    if(o.top!==false){
      const ct=R[0].slice(),hs=R.slice(1).map(h=>h.slice());
      let F;try{F=T.ShapeUtils.triangulateShape(ct,hs)}catch(e){F=[]}
      const V=ct.concat(...hs);
      for(const f of F){const a=V[f[0]],b=V[f[1]],c=V[f[2]];if(!a||!b||!c)continue;
        const cr=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
        if(cr>=0)this.push(k,[a.x,a.y,z1],[b.x,b.y,z1],[c.x,c.y,z1],cx,cy,id,hh);else this.push(k,[a.x,a.y,z1],[c.x,c.y,z1],[b.x,b.y,z1],cx,cy,id,hh)}
    }
    if(o.wall===false)return;
    const D=BN.dc,rim=(p)=>Math.abs(Math.hypot(p.x-D[0],p.y-D[1])-D[2])<1.2;
    for(const r of R)for(let i=0;i<r.length;i++){
      const a=r[i],b=r[(i+1)%r.length];if(a.x===b.x&&a.y===b.y)continue;
      const kk=o.cut&&D[2]&&rim(a)&&rim(b)?o.cut:k;
      this.push(kk,[a.x,a.y,z0],[b.x,b.y,z0],[b.x,b.y,z1],cx,cy,id,hh);this.push(kk,[a.x,a.y,z0],[b.x,b.y,z1],[a.x,a.y,z1],cx,cy,id,hh);
    }
  }
  geo(k){
    const T=TW.T,A=this.g[k];if(!A||!A.p.length)return null;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(A.p,3));
    g.setAttribute('aC',new T.Float32BufferAttribute(A.c,2));g.setAttribute('aId',new T.Float32BufferAttribute(A.id,1));g.setAttribute('aH',new T.Float32BufferAttribute(A.h,1));g.computeVertexNormals();return g;
  }
}
// thin ink lines on every edge sharper than 30°: what makes a white model read like an architect's model
function bnEdges(g,op,ang=30){const T=TW.T;if(!g)return null;const L=new T.LineSegments(new T.EdgesGeometry(g,ang),new T.LineBasicMaterial({color:0x1b2130,transparent:true,opacity:op,depthWrite:false}));
  L.frustumCulled=false;L.renderOrder=2;L.userData.noAO=true;L.userData.op=op;BN.scene.add(L);(BN.edges=BN.edges||[]).push(L);return L}
const bnRing=(t,x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].flatMap(([X,Z])=>{const [e,n]=twWorld(t,X,Z);return xrS(e,n)});
const bnArea=f=>{let s=0;for(let i=0,j=f.length-2;i<f.length;j=i,i+=2)s+=f[j]*f[i+1]-f[i]*f[j+1];return Math.abs(s/2)};
const bnCtr=f=>{let x=0,y=0,n=f.length/2;for(let i=0;i<f.length;i+=2){x+=f[i];y+=f[i+1]}return [x/n,y/n]};
const bnIn=(x,y,f)=>{let c=false;for(let i=0,k=f.length-2;i<f.length;k=i,i+=2){const xi=f[i],yi=f[i+1],xk=f[k],yk=f[k+1];if((yi>y)!==(yk>y)&&x<(xk-xi)*(y-yi)/(yk-yi)+xi)c=!c}return c};

// ---- building ----
// ambient occlusion (GTAO) on desktop only; phones draw straight to the screen
async function bnLoadPP(){if(BN.PP!==undefined)return;BN.PP=null;if(isPhone())return;
  try{const [GT,OP]=await Promise.all(['postprocessing/GTAOPass.js','postprocessing/OutputPass.js'].map(f=>import('three/addons/'+f)));BN.PP={GT:GT.GTAOPass,OP:OP.OutputPass}}catch(e){BN.PP=null}}
function bnBuild(){
  const T=TW.T,cv=$('#bn');BN.cv=cv;
  const ren=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance'});
  ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.NeutralToneMapping;ren.toneMappingExposure=.94;ren.setClearColor(0x000000,0);
  ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,16/9,2,60000);cam.matrixAutoUpdate=false;
  BN.ren=ren;BN.scene=scene;BN.cam=cam;
  const [hx,hy]=xrS(PI.unit.w[0],PI.unit.w[1]);
  const wc=d=>{const [x,y]=dirS(Math.sin(d*D2R),Math.cos(d*D2R));return Math.atan2(y,x)};
  BN.U={uReveal:{value:0},uHome:{value:new T.Vector2(hx,hy)},uTime:{value:0},uPlaneZ:{value:bnFZ()},uPlaneK:{value:0},uViewK:{value:0},
    uWC:{value:wc((BN_VIEW[0]+BN_VIEW[1])/2)},uWH:{value:(BN_VIEW[1]-BN_VIEW[0])/2*D2R},uWR:{value:BN_WR},uNight:{value:0},uRingK:{value:0},uRimK:{value:0},
    uDiscR:{value:0},uDC:{value:new T.Vector2()},uHF:{value:bnHFget()},uSelA:{value:-9},uSelI:{value:-1},uSky:{value:0},uDay:{value:1},uSunV:{value:new T.Vector3(0,0,1)},uCam:{value:new T.Vector3()},
    uSiteK:{value:0},uSiteN:{value:0},uSite:{value:Array.from({length:12},()=>new T.Vector3())},uSiteC:{value:Array.from({length:12},()=>new T.Vector3())}};
  // light: the sun (shadows), a soft sky and an image of the sky for reflections
  const sun=new T.DirectionalLight(0xffffff,3);sun.castShadow=true;const ss=isPhone()?2048:4096;sun.shadow.mapSize.set(ss,ss);
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.9;scene.add(sun,sun.target);BN.sun=sun;
  const hemi=new T.HemisphereLight(0xe4ecf6,0xb8b2a6,.35);scene.add(hemi);BN.hemi=hemi;
  {const es=new T.Scene(),em=new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 vP;void main(){float e=normalize(vP).y;vec3 c=e>0.?mix(vec3(1.05,1.06,1.08),vec3(.46,.58,.78),pow(e,.6)):mix(vec3(1.,.98,.95),vec3(.42,.4,.37),clamp(-e*4.,0.,1.));gl_FragColor=vec4(c,1.);}'});
    es.add(new T.Mesh(new T.SphereGeometry(10,32,16),em));const pm=new T.PMREMGenerator(ren);scene.environment=pm.fromScene(es,.02).texture;scene.environmentIntensity=.85;pm.dispose()}
  scene.fog=new T.Fog(0xdfe4ea,6000,42000);
  if(BN.PP){try{const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}),comp=new XR.PP.EC(ren,rt);comp.addPass(new XR.PP.RP(scene,cam));
    const gt=new BN.PP.GT(scene,cam,4,4);gt.output=BN.PP.GT.OUTPUT.Default;gt.blendIntensity=.92;
    gt.updateGtaoMaterial({radius:10,distanceExponent:1.3,thickness:8,scale:1.3,samples:16,distanceFallOff:1,screenSpaceRadius:false});
    gt.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:5,rings:2,samples:16});
    const ov=gt.overrideVisibility;gt.overrideVisibility=function(){ov.call(this);this.scene.traverse(o=>{if(o.userData.noAO)o.visible=false})};
    comp.addPass(gt);comp.addPass(new BN.PP.OP());BN.comp=comp;BN.gt=gt}catch(e){BN.comp=null;(window.__lensErr=window.__lensErr||[]).push('bones ao '+String(e).slice(0,120))}}
  bnSky();bnGround();bnCity();bnBurj();bnHero();bnMarks();
  BN.built=true;bnSize();bnLoad();
}
// the sky: light by day, dark by night, warm by the sun; it covers the photo last
function bnSky(){
  const T=TW.T,m=new T.ShaderMaterial({uniforms:BN.U,side:T.BackSide,transparent:true,depthWrite:false,fog:false,
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform float uSky,uDay;uniform vec3 uSunV,uCam;varying vec3 vW;void main(){vec3 d=normalize(vW-uCam);float e=d.z;
      vec3 top=mix(vec3(.05,.07,.12),vec3(.60,.70,.82),uDay),hor=mix(vec3(.12,.15,.21),vec3(.90,.92,.94),uDay),low=mix(vec3(.08,.09,.12),vec3(.80,.81,.82),uDay);
      vec3 c=e>0.?mix(hor,top,pow(clamp(e*2.4,0.,1.),.7)):mix(hor,low,clamp(-e*10.,0.,1.));
      vec2 hs=uSunV.xy/max(length(uSunV.xy),1e-4),hd=d.xy/max(length(d.xy),1e-4);
      c+=vec3(.55,.30,.12)*(1.-smoothstep(.0,.35,uSunV.z))*step(-.12,uSunV.z)*pow(max(dot(hd,hs),0.),6.)*exp(-abs(e)*5.);
      gl_FragColor=vec4(c,uSky);}`});
  const s=new T.Mesh(new T.SphereGeometry(30000,48,24),m);s.renderOrder=-10;s.frustumCulled=false;s.userData.noAO=true;BN.scene.add(s);BN.sky=s;
}
// the ground beyond the island: the radar's land and the water; inside the island's disc the detailed ground takes over
function bnGround(){
  const T=TW.T,S=BN.scene,wm=bnStd(0xaebccb,{water:true,rings:true,disc:-1},{roughness:.34});
  const w=new T.Mesh(new T.PlaneGeometry(90000,90000),wm);w.position.z=-2.4;w.receiveShadow=true;w.frustumCulled=false;S.add(w);BN.water=w;
  const pos=[];for(const r of MAP.land){const pts=[];for(let i=0;i<r.length;i+=2){const [x,y]=xrS(r[i],r[i+1]);pts.push(new T.Vector2(x,y))}
    if(pts.length>2&&pts[0].distanceTo(pts[pts.length-1])<.01)pts.pop();if(pts.length<3)continue;
    for(const f of T.ShapeUtils.triangulateShape(pts,[]))for(const k of f)pos.push(pts[k].x,pts[k].y,0)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();
  const l=new T.Mesh(g,bnStd(0xdad7cf,{rings:true,disc:-1},{side:T.DoubleSide}));l.receiveShadow=true;l.frustumCulled=false;S.add(l);BN.land=l;
}
// the rest of Dubai: one white box per radar footprint (hidden inside the island's disc once the island has loaded)
function bnCity(){
  const T=TW.T,B=[];
  const inRect=(t,e,n,w,d,cx,cz,m)=>{const [x,z]=twLocal(t,e,n);return Math.abs(x-cx)<w/2+m&&Math.abs(z-cz)<d/2+m};
  const skip=(e,n)=>TWT.some(t=>{const P=towerPod(t);return inRect(t,e,n,t.len,t.dep,0,0,14)||inRect(t,e,n,P[0],P[2],P[3],P[4],8)})||Math.hypot(e+7467,n+1405)<85;
  for(let i=0;i<BI.length;i+=9){
    const ce=(BI[i]+BI[i+4])/2,cn=(BI[i+1]+BI[i+5])/2;if(skip(ce,cn))continue;
    const q=[0,2,4,6].map(k=>xrS(BI[i+k],BI[i+k+1]));
    B.push({i,e:ce,n:cn,x:(q[0][0]+q[2][0])/2,y:(q[0][1]+q[2][1])/2,w:Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]),d:Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]),
      a:Math.atan2(q[1][1]-q[0][1],q[1][0]-q[0][0]),h:Math.max(3,BI[i+8])});
  }
  const box=new T.BoxGeometry(1,1,1);box.translate(0,0,.5);
  const im=new T.InstancedMesh(box,bnStd(0xebebe7,{grow:'inst',h:'inst',hf:true,fac:true,view:true,plane:true,sel:'inst'},{roughness:.78,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}),B.length);
  BN.ci=B;bnCityMat(im,false);im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;BN.scene.add(im);BN.city=im;BN.cnt.city=B.length;
}
function bnCityMat(im,hideDisc){
  const T=TW.T,M=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),Z=new T.Vector3(0,0,1),D=BN.d;let n=0;
  BN.ci.forEach((b,k)=>{const inD=hideDisc&&D&&Math.hypot(b.e-D.C[0],b.n-D.C[1])<D.R-4;b.hid=inD;if(!inD)n++;
    q.setFromAxisAngle(Z,b.a);p.set(b.x,b.y,0);s.set(inD?1e-4:b.w,inD?1e-4:b.d,inD?1e-4:b.h);M.compose(p,q,s);im.setMatrixAt(k,M)});
  im.instanceMatrix.needsUpdate=true;BN.cnt.city=n;bnCityEdges();
}
function bnCityEdges(){
  const T=TW.T,pos=[];
  for(const b of BN.ci){if(b.hid)continue;const ca=Math.cos(b.a),sa=Math.sin(b.a),c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[b.x+ca*u*b.w/2-sa*v*b.d/2,b.y+sa*u*b.w/2+ca*v*b.d/2]);
    for(let i=0;i<4;i++){const a=c[i],q=c[(i+1)%4];pos.push(a[0],a[1],b.h,q[0],q[1],b.h, a[0],a[1],0,q[0],q[1],0, a[0],a[1],0,a[0],a[1],b.h)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(BN.cityE){BN.cityE.geometry.dispose();BN.cityE.geometry=g;return}
  const L=new T.LineSegments(g,new T.LineBasicMaterial({color:0x1b2130,transparent:true,opacity:.13,depthWrite:false}));L.frustumCulled=false;L.renderOrder=2;L.userData.noAO=true;L.userData.op=.13;
  BN.scene.add(L);(BN.edges=BN.edges||[]).push(L);BN.cityE=L;
}
// Burj Khalifa: the stepped hexagon, in white
function bnBurj(){
  const T=TW.T,gs=[],segs=[[40,150],[35,130],[30,118],[25,104],[20,92],[15,78],[11,62],[7.5,44],[4.5,26]];let z=0;
  for(const [r,h] of segs){const c=new T.CylinderGeometry(r*.9,r,h,6,1);c.rotateX(Math.PI/2);c.translate(0,0,z+h/2);gs.push(c);z+=h}
  const sp=new T.CylinderGeometry(.5,3,828-z,6,1);sp.rotateX(Math.PI/2);sp.translate(0,0,z+(828-z)/2);gs.push(sp);
  const g=TW.X.merge(gs,false),[bx,by]=xrS(-7467,-1405);
  const b=new T.Mesh(g,bnStd(0xf1f1ee,{fac:true,floors:false,view:true,plane:true,h:828,hf:true},{roughness:.55,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));b.position.set(bx,by,0);b.castShadow=b.receiveShadow=true;b.frustumCulled=false;
  BN.scene.add(b);BN.burj=b;const e=bnEdges(g,.3,20);if(e){e.position.copy(b.position);e.userData.bld=true}
}
// Creek Waters 2 and 1 from the lens's own model: podium, floor slabs with glass balconies, a glass core set back, a two-step crown;
// home 4503 in cyan. The finest detail in the model: these are the towers the lens is about
function bnHero(){
  const T=TW.T,PO={polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1};
  TWT.forEach(t=>{
    const A=new BnAcc(),P=towerPod(t),L=t.len,W=t.dep,f=t.ftf,k0=TWG0,top=k0+t.floors*f,cr=t.id==='cw2'?11.4:10.3,ins=1.35;
    A.prism('pod',[bnRing(t,P[3]-P[0]/2,P[3]+P[0]/2,P[4]-P[2]/2,P[4]+P[2]/2)],0,P[1],{h:P[1]});
    A.prism('core',[bnRing(t,-L/2+ins,L/2-ins,-W/2+ins,W/2-ins)],k0,top,{h:top});
    for(let k=0;k<=t.floors;k++){const z=k0+k*f-.17;A.prism('slab',[bnRing(t,-L/2,L/2,-W/2,W/2)],z,z+.34,{h:top});
      if(k>0&&k<t.floors)A.prism('rail',[bnRing(t,-L/2+.08,L/2-.08,-W/2+.08,W/2-.08)],z+.34,z+1.36,{top:false,h:top})}
    A.prism('crown',[bnRing(t,-L/2+1.2,L/2-1.2,-W/2+1.2,W/2-1.2)],top,top+cr*.62,{h:top+cr});
    A.prism('crown',[bnRing(t,-L/2+4.5,L/2-4.5,-W/2+4.5,W/2-4.5)],top+cr*.62,top+cr,{h:top+cr});
    if(t.id==='cw2'){const u=twUnit('03'),zb=twY(t,45)+.17;A.prism('home',[bnRing(t,Math.max(u.r[0],-L/2+ins-.05),u.r[1],u.r[2],Math.min(u.r[3],W/2-ins+.05))],zb,zb+f-.36)}
    const o={view:t.id!=='cw2',plane:t.id!=='cw2',hf:true,h:top+cr},G=new T.Group();
    const mats={pod:bnStd(0xecece8,Object.assign({},o,{fac:true,ftf:4.25,h:P[1]}),PO),
      core:bnStd(0xd0d9e1,o,Object.assign({roughness:.2,metalness:.04},PO)),
      slab:bnStd(0xfbfbf9,o,Object.assign({roughness:.7},PO)),crown:bnStd(0xe9e5dc,o,Object.assign({roughness:.5},PO)),
      rail:new T.MeshStandardMaterial({color:0xe4edf3,roughness:.08,metalness:0,transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide}),
      home:new T.MeshStandardMaterial({color:0x2fc6f0,emissive:0x3fd6ff,emissiveIntensity:2.4,roughness:.35})};mats.home.userData.home=true;
    const ED={pod:.4,slab:.3,crown:.42,rail:.16};
    for(const k in mats){mats[k].userData.part=k;mats[k].userData.c0=mats[k].color.getHex()}
    for(const k in mats){const g=A.geo(k);if(!g)continue;const m=new T.Mesh(g,mats[k]);m.castShadow=k!=='home'&&k!=='rail';m.receiveShadow=true;m.frustumCulled=false;m.userData.tw=t.id;
      if(k==='rail'){m.userData.noAO=true;m.renderOrder=3}G.add(m);if(ED[k]){const e=bnEdges(g,ED[k],25);if(e){BN.scene.remove(e);e.userData.tw=t.id;G.add(e)}}}
    BN.scene.add(G);BN.cw[t.id]=G;
  });
}
// the marks: your floor as a plane round the home, the height dimension line
function bnMarks(){
  const T=TW.T,U=BN.U;
  const pm=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform float uPlaneK,uViewK,uWC,uWH,uWR,uReveal;uniform vec2 uHome;varying vec3 vW;void main(){
      vec2 v=vW.xy-uHome;float L=length(v);if(L>uWR||L>uReveal||uPlaneK<=0.)discard;
      float a=atan(v.y,v.x),da=abs(mod(a-uWC+3.14159265,6.2831853)-3.14159265),inW=(1.-smoothstep(uWH-.006,uWH,da))*uViewK;
      float f=1.-smoothstep(uWR*.5,uWR,L);vec2 g=vW.xy/50.,gg=abs(fract(g-.5)-.5)/fwidth(g);float gl=1.-min(min(gg.x,gg.y),1.);
      float rr=abs(fract(L/250.+.5)-.5)*250.,rl=1.-smoothstep(0.,fwidth(L)*1.5+.6,rr),ed=1.-smoothstep(0.,fwidth(da)*1.5,abs(da-uWH));
      float al=(.012+.04*inW+gl*.035*(1.-smoothstep(300.,1400.,L))+rl*.2+ed*.3*uViewK*step(30.,L))*f*uPlaneK;
      gl_FragColor=vec4(mix(vec3(.30,.82,1.),vec3(.18,.74,.98),inW),al);}`});
  const pl=new T.Mesh(new T.CircleGeometry(BN_WR,160),pm);pl.position.set(U.uHome.value.x,U.uHome.value.y,bnFZ());pl.renderOrder=30;pl.frustumCulled=false;pl.userData.noAO=true;BN.scene.add(pl);BN.plane=pl;
  const dm=new T.LineBasicMaterial({color:0x1b2130,transparent:true,opacity:.85,depthTest:false,fog:false});
  const dg=new T.BufferGeometry();dg.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(30),3));
  const dl=new T.LineSegments(dg,dm);dl.renderOrder=40;dl.frustumCulled=false;BN.scene.add(dl);BN.dim=dl;
  bnDist();
  const L=$('#bnl');if(L){L.innerHTML='<div class="bl cy" data-b="floor"></div><div class="bl" data-b="r250"></div><div class="bl" data-b="r500"></div><div class="bl" data-b="r1000"></div><div class="bl dm" data-b="dim"></div><div class="bl ed" data-b="rim"></div>';
    L.querySelectorAll('.bl').forEach(e=>{BN.lab[e.dataset.b]=e})}
}

// ---- the island: data from the CDN ----
async function bnLoad(){
  if(BN.st)return;BN.st=1;
  try{const r=await fetch(BONES_URL);if(!r.ok)throw new Error('http '+r.status);BN.d=await r.json();bnIsland();BN.st=2}
  catch(e){BN.st=-1;(window.__lensErr=window.__lensErr||[]).push('bones '+String(e).slice(0,160))}
  if(shownL>=0&&bnOn())renderIntel(shownL,false);
}
function bnIsland(){
  const T=TW.T,D=BN.d,S=BN.scene,P=f=>{const o=[];for(let i=0;i+1<f.length;i+=2){const [x,y]=xrS(f[i],f[i+1]);o.push(x,y)}return o};
  const [cx,cy]=xrS(D.C[0],D.C[1]);BN.dc=[cx,cy,D.R];BN.U.uDC.value.set(cx,cy);
  // ground: each layer at its own height, the disc's rim cut like a model
  const A=new BnAcc();
  for(const [k,z0,z1] of [['rest',BN_ZB,0],['road',BN_ZB,-.16],['foot',BN_ZB,.07],['park',BN_ZB,.38],['water',BN_ZB,-2.4],['pier',-1.75,-1.05],['bridge',.6,2]])
    for(const pg of D.g[k]||[])A.prism(k,pg.map(P),z0,z1,{cut:k==='water'?'wcut':k==='pier'||k==='bridge'?null:'cut'});
  // water: a pale neutral grey-blue (layer style, 5 Dec: blue is for getting around)
  const GM={rest:bnStd(0xdad7cf,{rings:true}),road:bnStd(0xc8cace,{rings:true},{roughness:.9}),foot:bnStd(0xd3d0c8,{rings:true}),park:bnStd(0xd3dbc8,{rings:true},{roughness:.95}),
    water:bnStd(0xaebccb,{water:true,rings:true},{roughness:.34}),pier:bnStd(0xe2e2de),bridge:bnStd(0xebebe8,{},{roughness:.6}),cut:bnStd(0xbdbbb4,{},{roughness:.95}),wcut:bnStd(0x1c3f86,{},{roughness:.5})};
  const GE={road:.13,foot:.1,park:.12,pier:.22,bridge:.3,water:.2};   // the site plan: road edges, paths, parks, the shore, piers and bridges in fine ink
  for(const k in GM){const g=A.geo(k);if(!g)continue;const m=new T.Mesh(g,GM[k]);m.receiveShadow=true;m.castShadow=k==='bridge'||k==='pier';m.frustumCulled=false;S.add(m);if(GE[k])bnEdges(g,GE[k],40)}
  // buildings: one mesh; parapets and roof plant in their own
  const B=new BnAcc(),rng=twRng(4503),FZ=bnFZ();BN.ib=[];
  const H=BN.U.uHome.value;
  D.b.forEach((b,i)=>{
    const [h,mh,est,ni]=b,rings=b.slice(4).map(P),ex=rings[0],[bx,by]=bnCtr(ex),ar=bnArea(ex);
    BN.ib.push({h,mh,est,n:ni>=0?D.nm[ni]:'',x:bx,y:by,a:ar,r:ex,p:D.bp?D.bp[i]:-1});
    B.prism('b',rings,mh,h,{c:[bx,by],id:i,cut:'b'});
    if(ar>140&&h-mh>6)B.prism('par',[ex],h,h+.9,{top:false,c:[bx,by],id:i});
    if(h>40&&ar>300){
      let L=0,ang=0;for(let k=0;k<ex.length;k+=2){const j=(k+2)%ex.length,dx=ex[j]-ex[k],dy=ex[j+1]-ex[k+1],l=Math.hypot(dx,dy);if(l>L){L=l;ang=Math.atan2(dy,dx)}}
      const ca=Math.cos(ang),sn=Math.sin(ang),n=1+Math.floor(rng()*2.6);
      for(let m=0;m<n;m++){
        const w=4+rng()*6,d=3+rng()*4,ox=(rng()-.5)*Math.sqrt(ar)*.35,oy=(rng()-.5)*Math.sqrt(ar)*.35,zh=h+2.2+rng()*2.6;
        const C=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[bx+ox+ca*u-sn*v,by+oy+sn*u+ca*v]);
        if(C.every(c=>bnIn(c[0],c[1],ex)))B.prism('roof',[C.flat()],h,zh,{c:[bx,by],id:i});
      }
    }
  });
  const bo={grow:'attr',h:'attr',hf:true,fac:true,view:true,plane:true,sel:'attr'},gb=B.geo('b');
  const mb=new T.Mesh(gb,bnStd(0xf0f0ec,bo,{roughness:.76,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));mb.castShadow=mb.receiveShadow=true;mb.frustumCulled=false;S.add(mb);BN.isl=mb;{const e=bnEdges(gb,.34,30);if(e)e.userData.bld=true}
  for(const [k,mt,op] of [['par',bnStd(0xf3f3f0,{grow:'attr',h:'attr',hf:true,view:true,sel:'attr'},{side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}),.26],['roof',bnStd(0xe7e7e3,{grow:'attr',h:'attr',hf:true,sel:'attr'},{polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}),.3]]){
    const g=B.geo(k);if(!g)continue;const m=new T.Mesh(g,mt);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;S.add(m);(BN.bpart=BN.bpart||[]).push(m);const e=bnEdges(g,op,30);if(e)e.userData.bld=true}
  // trees: pale green crowns on stalks, three sizes (Living, layer style)
  {const cr=new T.IcosahedronGeometry(1,1);cr.translate(0,0,1.95);const tr=new T.CylinderGeometry(.07,.09,1.3,6);tr.rotateX(Math.PI/2);tr.translate(0,0,.65);
    const g=TW.X.merge([cr.toNonIndexed(),tr.toNonIndexed()],false),n=D.t.length/2;
    const im=new T.InstancedMesh(g,bnStd(0xcfeedd,{grow:'inst'},{roughness:.85}),n),M=new T.Matrix4(),s=new T.Vector3(),p=new T.Vector3(),q=new T.Quaternion();
    for(let i=0;i<n;i++){const [x,y]=xrS(D.t[2*i],D.t[2*i+1]),k=[2.3,3,3.7][i%3];p.set(x,y,0);s.set(k,k,k);M.compose(p,q,s);im.setMatrixAt(i,M)}
    im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;S.add(im);BN.trees=im}
  bnCityMat(BN.city,true);BN.U.uDiscR.value=D.R;
  // counts for the key, and the towers that rise above your floor within reach
  const c=BN.cnt;c.isl=D.b.length;c.map=D.b.filter(b=>b[2]===0).length;c.est=D.b.filter(b=>b[2]===2).length;c.box=D.b.filter(b=>b[2]===3).length;
  bnAbove();bnProj();bnTagCands();
}
// what rises above level 45 within 2 km, and which of it stands in the view from 4503 (bearing span as seen from the home)
function bnAbove(){
  const FZ=bnFZ(),H=BN.U.uHome.value,out=[];
  const span=(pts)=>{const b=pts.map(([x,y])=>{const [e,n]=s2w(x-H.x,y-H.y);return norm(Math.atan2(e,n)*R2D)});const c=b[0];const r=b.map(v=>rel(v-c));return [norm(c+Math.min(...r)),norm(c+Math.max(...r))]};
  const inView=b=>{const m=(BN_VIEW[0]+BN_VIEW[1])/2,hw=(BN_VIEW[1]-BN_VIEW[0])/2;return Math.abs(rel(b-m))<=hw};
  const add=(k,i,name,h,pts,cx,cy)=>{const d=Math.hypot(cx-H.x,cy-H.y);if(h<=FZ||d>BN_WR||d<45)return;const [a0,a1]=span(pts),mid=norm(a0+rel(a1-a0)/2);
    out.push({k,i,n:name,h,d,a0,a1,view:inView(mid)||inView(a0)||inView(a1)})};
  BN.ib.forEach((b,i)=>{const p=[];for(let k=0;k<b.r.length;k+=2)p.push([b.r[k],b.r[k+1]]);add('isl',i,b.n,b.h,p,b.x,b.y)});
  BN.ci.forEach((b,i)=>{if(b.hid)return;const ca=Math.cos(b.a),sa=Math.sin(b.a),p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[b.x+ca*u*b.w/2-sa*v*b.d/2,b.y+sa*u*b.w/2+ca*v*b.d/2]);add('city',i,'',b.h,p,b.x,b.y)});
  {const t=TWT[1],p=bnRing(t,-t.len/2,t.len/2,-t.dep/2,t.dep/2),pts=[];for(let k=0;k<8;k+=2)pts.push([p[k],p[k+1]]);const [e,n]=twWorld(t,0,0),[x,y]=xrS(e,n);add('cw1',0,'Creek Waters',twY(t,t.floors+1)+10.3,pts,x,y)}
  out.sort((a,b)=>a.d-b.d);BN.above=out;
}

// ---- every frame ----
function bnSize(){if(!BN.built)return;const pr=Math.min(devicePixelRatio||1,isPhone()?2:1.5);BN.ren.setPixelRatio(pr);BN.ren.setSize(G0.W,G0.H,false);
  if(BN.comp){BN.comp.setPixelRatio(pr);BN.comp.setSize(G0.W,G0.H)}}
function bnOff(){
  if(!BN.built)return;BN.want=false;BN.M=0;if(!BN.cv.hidden)BN.cv.hidden=true;
  const b=document.body.classList;b.remove('bn','bn2');if(XR.cv)XR.cv.style.opacity='';if(BNBOX){BNBOX=null;BN.bk='';dirty=true}bnUI();
}
// the blend between X-ray (0) and Bones (1); returns it
function bnStep(dt){
  if(!BN.built)return 0;
  BN.M=window.__bnHold!=null?window.__bnHold:clamp(BN.M+(BN.want?dt*BNK:-dt*BNK),0,1);
  const b=document.body.classList,m=BN.M;
  b.toggle('bn',BN.want||m>.5);b.toggle('bn2',m>=1&&XR.P>=1);
  if(m<=0){if(!BN.cv.hidden)BN.cv.hidden=true;if(BNBOX){BNBOX=null;BN.bk='';dirty=true}return 0}
  if(BN.cv.hidden){BN.cv.hidden=false;bnSize()}
  BN.cv.style.opacity=m>=1?'':m.toFixed(3);
  return m;
}
function bnCam(C){
  const c=BN.cam,M=C.M;
  c.matrix.set(M[0],M[1],M[2],C.x,M[3],M[4],M[5],C.y,M[6],M[7],M[8],C.z,0,0,0,1);c.matrixWorld.copy(c.matrix);c.matrixWorldInverse.copy(c.matrix).invert();
  c.fov=2*Math.atan(.5/KY)*R2D;c.aspect=KY/KX;c.near=clamp(C.z*.006,.3,3);c.far=60000;c.setViewOffset(G.dw,G.dh,-G.ox,-G.oy,G.W,G.H);
  BN.U.uCam.value.set(C.x,C.y,C.z);BN.sky.position.set(C.x,C.y,C.z);
  if(BN.cv.style.transform!==XR.cv.style.transform)BN.cv.style.transform=XR.cv.style.transform;
}
function bnRender(C,now){
  bnCam(C);
  const U=BN.U,T=TW.T,P=XR.P,on=P>=1;
  U.uReveal.value=XR.U.uReveal.value;U.uSky.value=XR.U.uSky.value;U.uTime.value=now%1000;
  // Bones is a white model at any hour: the day bar's sun while it is well up; before and after, a studio sun from the south-west
  const s=sunSel(),d0=sunDir(s.az,s.el),el=s.el,sk=clamp((el-8)/14,0,1),ds=BN.studio||(BN.studio=sunDir(228,36)),d=[0,1,2].map(i=>ds[i]+(d0[i]-ds[i])*sk),dl=Math.hypot(d[0],d[1],d[2])||1;
  for(let i=0;i<3;i++)d[i]/=dl;
  U.uDay.value=1;U.uSunV.value.set(d[0],d[1],d[2]);U.uNight.value=0;BN.studioOn=sk<1;
  const sun=BN.sun,warm=sk*(1-clamp((el-12)/26,0,1));
  sun.color.setRGB(1,1-.08*warm,1-.2*warm);sun.intensity=3;sun.castShadow=on&&subOn('xsun');
  BN.hemi.intensity=.12;BN.hemi.color.setRGB(.9,.94,1);BN.hemi.groundColor.setRGB(.72,.7,.65);
  BN.scene.environmentIntensity=.55;BN.scene.fog.color.setRGB(.87,.89,.92);
  // the shadow's reach follows what the camera looks at
  let F;if(XF.C)F=[XF.T[0],XF.T[1],0];else{const f=[-C.M[2],-C.M[5],-C.M[8]],t=f[2]<-.03?clamp(-C.z/f[2],50,6000):900;F=[C.x+f[0]*t,C.y+f[1]*t,0]}
  const dist=Math.hypot(C.x-F[0],C.y-F[1],C.z),ext=clamp(dist*.8,320,3600),sn=ext/256;F[0]=Math.round(F[0]/sn)*sn;F[1]=Math.round(F[1]/sn)*sn;
  sun.target.position.set(F[0],F[1],0);sun.position.set(F[0]+d[0]*6000,F[1]+d[1]*6000,Math.max(60,d[2]*6000));
  const sc=sun.shadow.camera;if(sc.right!==ext){sc.left=-ext;sc.right=ext;sc.top=ext;sc.bottom=-ext;sc.near=200;sc.far=14000;sc.updateProjectionMatrix()}
  const key=[F[0],F[1],ext,d[0].toFixed(4),d[1].toFixed(4),d[2].toFixed(4),sun.castShadow,BN.st,BN.dirty|0].join();if(key!==BN.shKey){BN.shKey=key;BN.ren.shadowMap.needsUpdate=true}BN.dirty=0;
  // marks: your floor, the view, rings, the rim of the island's disc
  const k=a=>a?1:0,ease2=x=>x*x*(3-2*x),dk=ease2(clamp((P-.9)/.1,0,1));
  U.uPlaneK.value=lerp(U.uPlaneK.value,k(subOn('bfloor'))*dk,.15);U.uViewK.value=lerp(U.uViewK.value,k(subOn('bview')&&subOn('bfloor'))*dk,.15);
  U.uRingK.value=k(subOn('bring'))*dk;U.uRimK.value=0;
  const bv=subOn('xbld'),cv=subOn('bcity')&&bv,tv=subOn('btree');if(BN.city&&BN.city.visible!==cv){BN.city.visible=cv;BN.dirty=1}
  if(bv!==BN.bv){BN.bv=bv;for(const o of [BN.isl,BN.burj,...(BN.bpart||[])])if(o)o.visible=bv;BN.dirty=1}if(BN.trees&&BN.trees.visible!==tv){BN.trees.visible=tv;BN.dirty=1}
  for(const L of BN.edges||[])L.visible=on&&(L!==BN.cityE||cv)&&(bv||!L.userData.bld);
  bnLayersFrame(on);mtFrameB(on);
  bnDim(C);bnLabels(C,on);
  if(BN.comp&&on&&!window.__bnNoAO)BN.comp.render();else BN.ren.render(BN.scene,BN.cam);
}
// the height dimension: the tapped building, else Creek Waters 2
function bnDim(C){
  const L=BN.dim,lab=BN.lab.dim;if(!L)return;
  const t=BN.sel?bnDimOf(BN.sel):null;L.visible=!!t&&XR.P>=1;if(!L.visible){if(lab)lab.hidden=true;return}
  const [x,y,h,z0]=t,a=L.geometry.attributes.position.array,T=9,C2=[x,y];
  const v=[[C2[0],C2[1],z0],[C2[0],C2[1],h],[C2[0]-T,C2[1],z0],[C2[0]+T,C2[1],z0],[C2[0]-T,C2[1],h],[C2[0]+T,C2[1],h]];
  // ticks drawn across the line, square to the camera
  const r=[C.M[0],C.M[3]],rl=Math.hypot(r[0],r[1])||1;for(const i of [2,3,4,5]){const s=i%2?1:-1;v[i][0]=C2[0]+s*T*r[0]/rl;v[i][1]=C2[1]+s*T*r[1]/rl}
  const seg=[0,1,2,3,4,5];let j=0;for(const i of seg){a[j++]=v[i][0];a[j++]=v[i][1];a[j++]=v[i][2]}
  L.geometry.setDrawRange(0,6);L.geometry.attributes.position.needsUpdate=true;
  if(lab){lab.dataset.x=x;lab.dataset.y=y;lab.dataset.z=h;const sub=[t[4]!=='Building'?esc(t[4]):'',t[5]].filter(Boolean).join(' · '),ht=`${Math.round(h-z0)} m${sub?`<span>${sub}</span>`:''}`;if(lab.dataset.k!==ht){lab.dataset.k=ht;lab.innerHTML=ht}}
}
function bnDimOf(s){
  const C=S.cam;if(!C)return null;
  const right=(pts)=>{let b=-1e9,o=pts[0];for(const p of pts){const q=prj(C,[p[0],p[1],0]);if(q.front&&q.X>b){b=q.X;o=p}}return o};
  if(!s||s.k==='cw2'||s.k==='home'){const t=TWT[0],p=bnRing(t,-t.len/2,t.len/2,-t.dep/2,t.dep/2),pts=[];for(let k=0;k<8;k+=2)pts.push([p[k],p[k+1]]);const o=right(pts);
    return [o[0],o[1],twY(t,t.floors+1)+11.4,0,'Creek Waters 2',`${t.floors} floors`]}
  if(s.k==='cw1'){const t=TWT[1],p=bnRing(t,-t.len/2,t.len/2,-t.dep/2,t.dep/2),pts=[];for(let k=0;k<8;k+=2)pts.push([p[k],p[k+1]]);const o=right(pts);return [o[0],o[1],twY(t,t.floors+1)+10.3,0,'Creek Waters',`${t.floors} floors`]}
  if(s.k==='isl'){const b=BN.ib[s.i],pts=[];for(let k=0;k<b.r.length;k+=2)pts.push([b.r[k],b.r[k+1]]);const o=right(pts);return [o[0],o[1],b.h,b.mh,b.n||'Building',b.est===2?'estimate':'']}
  if(s.k==='city'){const b=BN.ci[s.i],ca=Math.cos(b.a),sa=Math.sin(b.a),pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[b.x+ca*u*b.w/2-sa*v*b.d/2,b.y+sa*u*b.w/2+ca*v*b.d/2]);const o=right(pts);return [o[0],o[1],b.h,0,'Building','']}
  if(s.k==='burj'){const [x,y]=xrS(-7467,-1405);return [x+44,y,828,0,'Burj Khalifa','']}
  return null;
}
// ---- the layers on the white model: heights on the roofs, the projects on their plots, their status, the height filter, distances ----
const BN_LM=['burj','difc','frame','dxb','metro','festival','rak'];   // (the Creek Tower site is on the projects layer, as planned)   // what the distances layer measures to, from 4503
function bnHFget(){try{return Math.min(2,Math.max(0,+(localStorage.getItem('atlas.bhf')||0)||0))}catch(e){return 0}}
function bnDens(){const d=S.dens||'mid',p=isPhone(),k=d==='low'?0:d==='high'?2:1;
  return {tags:(p?[4,7,11]:[8,15,26])[k],pj:(p?[3,5,8]:[6,11,18])[k],dl:(p?[3,4,6]:[4,6,8])[k]}}
// Raed's projects (bones.json v3: plots from OpenStreetMap, status and floors from his register and named sources); Creek Waters 1 + 2 from the lens's model
function bnProj(){
  const T=TW.T,D=BN.d,P=f=>{const o=[];for(let i=0;i+1<f.length;i+=2){const [x,y]=xrS(f[i],f[i+1]);o.push(x,y)}return o};
  const pj=(D.p||[]).map(p=>{const r=P(p.plot),[cx,cy]=xrS(p.c[0],p.c[1]);return Object.assign({},p,{r,cx,cy})});
  TWT.forEach(t=>{const P0=towerPod(t),r=bnRing(t,P0[3]-P0[0]/2-4,P0[3]+P0[0]/2+4,P0[4]-P0[2]/2-4,P0[4]+P0[2]/2+4),[cx,cy]=bnCtr(r);
    pj.push({n:t.id==='cw2'?'Creek Waters 2':'Creek Waters',st:'uc',hero:t.id,fl:String(t.floors),fs:'Emaar',nt:1,ns:'Emaar',nk:'towers',b:[],r,cx,cy,
      pr:t.id==='cw2'?'DLD 82% (31 Jul 2026) · Emaar 95% (Sep 2026)':'DLD 81% (3 Aug 2026) · Emaar 94% (Sep 2026)'})});
  BN.pj=pj;
  const segs={ink:[],cy:[],pl:[]};
  pj.forEach(p=>{const a=segs[p.st==='uc'?'cy':p.st==='planned'?'pl':'ink'],r=p.r,n=r.length/2;for(let i=0;i<n;i++){const j=(i+1)%n;a.push(r[2*i],r[2*i+1],.9,r[2*j],r[2*j+1],.9)}});
  BN.pjL={};
  for(const [k,col,op,dash] of [['ink',0x1b2130,.62,0],['cy',0x1b2130,.9,0],['pl',0x3a4c66,.8,1]]){
    if(!segs[k].length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(segs[k],3));
    const m=dash?new T.LineDashedMaterial({color:col,transparent:true,opacity:op,dashSize:10,gapSize:7,depthWrite:false}):new T.LineBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false});
    const L=new T.LineSegments(g,m);if(dash)L.computeLineDistances();L.frustumCulled=false;L.renderOrder=4;L.userData.noAO=true;BN.scene.add(L);BN.pjL[k]=L}
}
// what gets a height on its roof: towers of 45 m and more with a mapped or radar height, Creek Waters 1 + 2, Burj Khalifa
function bnTagCands(){
  const c=[];BN.ib.forEach((b,i)=>{if(b.h>=45&&b.est!==2)c.push({x:b.x,y:b.y,z:b.h,h:b.h,e:b.est,k:'isl',i})});
  TWT.forEach(t=>{const [e,n]=twWorld(t,0,0),[x,y]=xrS(e,n),hh=twY(t,t.floors+1)+(t.id==='cw2'?11.4:10.3);c.push({x,y,z:hh,h:hh,e:0,k:t.id})});
  {const [x,y]=xrS(-7467,-1405);c.push({x,y,z:828,h:828,e:0,k:'burj'})}
  BN.tc=c;
}
// distances drawn on the ground like a site plan: a dashed line from 4503 to each landmark, a tick at the end
function bnDist(){
  const T=TW.T,H=BN.U.uHome.value,pos=[];BN.dlm=[];
  for(const id of BN_LM){const q=PI[id];if(!q)continue;const [x,y]=xrS(q.w[0],q.w[1]);pos.push(H.x,H.y,1.2,x,y,1.2);
    const dx=x-H.x,dy=y-H.y,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,tk=Math.min(70,l*.025);pos.push(x-nx*tk,y-ny*tk,1.2,x+nx*tk,y+ny*tk,1.2);
    BN.dlm.push({id,x,y,d:q.d,b:q.b,s:q.n})}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const L=new T.LineSegments(g,new T.LineDashedMaterial({color:0x1b2130,transparent:true,opacity:.6,dashSize:24,gapSize:15,depthWrite:false}));L.computeLineDistances();
  L.frustumCulled=false;L.renderOrder=4;L.userData.noAO=true;BN.scene.add(L);BN.dist=L;
}
// every frame: which layers show, and Creek Waters in cyan while the status layer is on
function bnLayersFrame(on){
  const pv=on&&BN.st===2&&subOn('bproj');if(BN.pjL)for(const k in BN.pjL)BN.pjL[k].visible=pv;
  if(BN.dist)BN.dist.visible=on&&subOn('bdist');
  const st=on&&subOn('bstat');
  if(st!==BN.stOn){BN.stOn=st;const TI={core:0x9fd6ec,rail:0xb7e6f6,slab:0xeef8fc,crown:0xdcecf3,pod:0xe8f1f5};
    for(const id in BN.cw)BN.cw[id].children.forEach(o=>{const m=o.material,pt=m&&m.userData&&m.userData.part;if(!pt||pt==='home'||!m.color)return;m.color.setHex(st&&TI[pt]?TI[pt]:m.userData.c0)});
    if(BN.pjL&&BN.pjL.cy)BN.pjL.cy.material.color.setHex(st?0x0e9fd8:0x1b2130);BN.dirty=1}
  if(BN.U.uHF.value!==BN.hf){BN.hf=BN.hf==null?bnHFget():BN.hf;BN.U.uHF.value=BN.hf}
}

// labels in ink: your floor, the rings, the dimension, the island's rim
function bnLabels(C,on){
  const L=BN.lab,H=BN.U.uHome.value,FZ=bnFZ();if(!L.floor)return;
  const fit=(el,q)=>q.front&&q.X>=LW.l+8&&q.X+(el._w||(el._w=el.offsetWidth)||170)+14<=LW.r&&q.Y>=LW.t+40&&q.Y<=LW.b-30;
  const bx=v2Boxes();   // the new screen's callouts stay clear
  const put=(el,ps,show)=>{if(!el)return;if(!show){el.hidden=true;return}if(el.hidden){el.hidden=false;el._w=0;el._h=0}
    const dm=el.classList.contains('dm');
    for(const p of (Array.isArray(ps[0])?ps:[ps])){const q=prj(C,p);if(!fit(el,q))continue;
      const r={x:q.X+(dm?9:7)-4,y:q.Y-(dm?30:11)-4,w:el._w+8,h:(el._h||(el._h=el.offsetHeight)||34)+8};
      if(bx.some(o=>r.x<o.x+o.w&&r.x+r.w>o.x&&r.y<o.y+o.h&&r.y+r.h>o.y))continue;   // Bones labels never sit on each other
      el.style.transform=`translate(${(q.X).toFixed(1)}px,${(q.Y).toFixed(1)}px)`;bx.push(r);return}
    el.hidden=true};
  const r=[C.M[0],C.M[3]],rl=Math.hypot(r[0],r[1])||1,f=[-C.M[2],-C.M[5]],fl=Math.hypot(f[0],f[1])||1,R2=[r[0]/rl,r[1]/rl],F2=[f[0]/fl,f[1]/fl];
  const nA=BN.above.length,nV=BN.above.filter(a=>a.view).length;
  const dl=L.dim;if(dl&&BN.dim.visible){if(dl.dataset.k!==dl._k){dl._k=dl.dataset.k;dl._w=0}put(dl,[+dl.dataset.x,+dl.dataset.y,+dl.dataset.z],true)}else if(dl)dl.hidden=true;
  if(on&&subOn('bfloor')){const ht=`Your floor · level 45<span>${Math.round(FZ)} m · ${nA} tower${nA===1?'':'s'} above${subOn('bview')&&nV?` · ${nV} in view`:''}</span>`;if(L.floor.dataset.k!==ht){L.floor.dataset.k=ht;L.floor.innerHTML=ht;L.floor._w=0}}
  const fr=BN_WR*.55,fp=(u,v)=>[H.x+(R2[0]*u-F2[0]*v)*fr,H.y+(R2[1]*u-F2[1]*v)*fr,FZ];
  put(L.floor,[fp(.62,.2),fp(-.7,.2),fp(.4,.5),fp(-.5,.5),fp(.3,-.3),fp(-.4,-.3),fp(.25,.1),fp(-.35,.1),fp(.15,.6),fp(-.25,.6)],on&&subOn('bfloor')&&!v2Skip('bn:floor'));
  // the layers' labels: sizes from the text (no layout per frame), centred on a point or above it
  const PL=BN.pool||(BN.pool={}),root=$('#bnl');
  const get=(k,cls)=>i=>{const a=PL[k]||(PL[k]=[]);if(!a[i]){const e=document.createElement('div');e.className=cls;e.hidden=true;root.appendChild(e);a[i]=e}return a[i]};
  const hideFrom=(k,n)=>{for(const e of (PL[k]||[]).slice(n))e.hidden=true};
  const setT=(el,ht,cls,w,h)=>{if(el.dataset.k!==ht){el.dataset.k=ht;el.innerHTML=ht}if(el.className!==cls)el.className=cls;el._W=w;el._H=h};
  const putC=(el,q,up)=>{if(!q.front){el.hidden=true;return false}const w=el._W,h=el._H,x=q.X-w/2,y=up?q.Y-h-9:q.Y-h/2;
    if(x<LW.l+6||x+w>LW.r-6||y<LW.t+36||y+h>LW.b-26){el.hidden=true;return false}
    const r={x:x-3,y:y-3,w:w+6,h:h+6};if(bx.some(o=>r.x<o.x+o.w&&r.x+r.w>o.x&&r.y<o.y+o.h&&r.y+r.h>o.y)){el.hidden=true;return false}
    el.hidden=false;el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;bx.push(r);return true};
  const lw=(a,b)=>Math.ceil(Math.max(a.length*7.7,(b||'').length*6.2))+22,dn=bnDens(),r2=on&&BN.st===2;
  let np=0;
  if(r2&&subOn('bproj')&&BN.pj){const st=subOn('bstat'),g=get('p','bp');
    const os=BN.pj.map(p=>({p,q:prj(C,[p.cx,p.cy,1]),d:Math.hypot(p.cx-H.x,p.cy-H.y)-(p.st==='uc'?1e5:0)})).filter(o=>o.q.front).sort((a,b)=>a.d-b.d);
    for(const o of os){if(np>=dn.pj)break;const p=o.p,el=g(np),pa=[];
      if(st&&p.st==='uc')pa.push('under construction');if(st&&p.st==='planned')pa.push('planned');if(p.st==='hotel')pa.push('hotel');
      if(p.nt&&!p.hero)pa.push(`${p.nt} ${p.nk==='buildings'?(p.nt===1?'building':'buildings'):(p.nt===1?'tower':'towers')}`);if(p.fl)pa.push(`${p.fl} floors`);
      const sub=pa.join(' · ');setT(el,`${esc(p.n)}${sub?`<span>${sub}</span>`:''}`,'bp'+(st&&p.st==='uc'?' uc':st&&p.st==='planned'?' pl':''),lw(p.n,sub),sub?32:19);
      if(putC(el,o.q,false))np++}}
  hideFrom('p',np);
  let nd=0;
  if(on&&subOn('bdist')&&BN.dlm){const g=get('d','bd');
    for(const m of BN.dlm){if(nd>=dn.dl)break;if(m.id==='metro'&&mtOn()&&subOn('xmetro'))continue;   // the rebuilt metro labels its own stations
     const el=g(nd),sub=`${fmD(m.d)} · ${fmB(m.b)}`;setT(el,`${esc(m.s)}<span>${sub}</span>`,'bd',lw(m.s,sub),32);
      for(const t of [.92,.84,.76,.68,.6,.52,.44,.36])if(putC(el,prj(C,[H.x+(m.x-H.x)*t,H.y+(m.y-H.y)*t,1.2]),false)){nd++;break}}}   // labels towards the far end: they point where the line goes
  hideFrom('d',nd);
  let nt=0;
  if(r2&&subOn('btag')&&BN.tc){const g=get('t','bt');
    const os=BN.tc.map(c=>({c,q:prj(C,[c.x,c.y,c.z]),s:c.h/Math.sqrt(Math.hypot(c.x-C.x,c.y-C.y,c.z-C.z)+250)})).filter(o=>o.q.front).sort((a,b)=>b.s-a.s);
    for(const o of os){if(nt>=dn.tags)break;const c=o.c,el=g(nt),rd=c.e===1||c.e===3,tx=`${rd?'≈ ':''}${Math.round(c.h)} m`;
      setT(el,tx,'bt'+(rd?' r':'')+(c.k==='cw1'||c.k==='cw2'?' cy':''),Math.ceil(tx.length*6.3)+14,19);
      if(putC(el,o.q,true))nt++}}
  hideFrom('t',nt);
  [[250,'r250'],[500,'r500'],[1000,'r1000']].forEach(([m,k])=>{if(L[k]&&!L[k].dataset.t){L[k].dataset.t=1;L[k].innerHTML=`${fmD(m)}<span>${xmWalk(m)} min walk</span>`}
    put(L[k],[[H.x-F2[0]*m*.72+R2[0]*m*.69,H.y-F2[1]*m*.72+R2[1]*m*.69,0],[H.x-F2[0]*m*.72-R2[0]*m*.69,H.y-F2[1]*m*.72-R2[1]*m*.69,0]],on&&subOn('bring'))});
  if(L.rim){if(!L.rim.dataset.t){L.rim.dataset.t=1;L.rim.innerHTML='Creek Island<span>in full detail · OpenStreetMap</span>'}
    const D=BN.dc,rp=(u,v)=>[D[0]+(R2[0]*u-F2[0]*v)*D[2]*.98,D[1]+(R2[1]*u-F2[1]*v)*D[2]*.98,0];put(L.rim,[rp(1,0),rp(.7,.71),rp(-.7,.71),rp(-1,0)],false)}
  const nb=on&&bx.length&&document.body.classList.contains('bn2')?bx:null,bk=nb?nb.map(b=>(b.x>>3)+','+(b.y>>3)).join(';'):'';
  BNBOX=nb;if(bk!==BN.bk){BN.bk=bk;dirty=true}   // the film's marks lay out again, clear of these
}

// ---- tap: what is it, how high, what does it do to your view ----
function bnPick(X,Y){
  const C=S.cam;if(!C||!BN.built)return;
  const r=stage.getBoundingClientRect(),sx=X-r.left,sy=Y-r.top,T=TW.T;
  let sel=null;
  const hb=UNIT45,hc=[(hb[0]+hb[3])/2,(hb[1]+hb[4])/2,(hb[2]+hb[5])/2],q=prj(C,hc);
  if(q.front&&Math.hypot(q.X-sx,q.Y-sy)<22)sel={k:'home'};
  if(!sel){
    const rc=new T.Raycaster(),ndc=new T.Vector2(sx/G0.W*2-1,-(sy/G0.H*2-1));rc.setFromCamera(ndc,BN.cam);
    const objs=[BN.isl,BN.city,BN.burj,...Object.values(BN.cw)].filter(o=>o&&o.visible);
    const hits=rc.intersectObjects(objs,true).filter(h=>!(h.object===BN.city&&BN.ci[h.instanceId]&&BN.ci[h.instanceId].hid));
    if(hits.length){const h=hits[0],o=h.object;
      if(o===BN.isl)sel={k:'isl',i:Math.round(o.geometry.attributes.aId.getX(h.face.a))};
      else if(o===BN.city)sel={k:'city',i:h.instanceId};
      else if(o===BN.burj)sel={k:'burj'};
      else if(o.userData.tw)sel={k:o.userData.tw}}
  }
  if(!sel&&bnXL()){BN.sel=null;bnHL();xmPick(X,Y,true);return}
  if(!sel){const g=xfHit(C,X,Y,0);if(g)sel={k:'spot',x:g[0],y:g[1]}}
  if(!sel)return;
  if(XM.sel){XM.sel=null;if(typeof xmHL==='function')xmHL()}
  BN.sel=sel;bnHL();if(shownL>=0)renderIntel(shownL,false);ib.scrollTop=0;bnChip();say(bnTitle(sel));
}
function bnHL(){
  const s=BN.sel,U=BN.U,t=s?s.k:'';U.uSelA.value=t==='isl'?s.i:-9;U.uSelI.value=t==='city'?s.i:-1;
  const tint=(m,on)=>{if(m.userData.home||!m.emissive)return;m.emissive.setRGB(on?.2:0,on?.12:0,on?.02:0)};
  for(const id in BN.cw)BN.cw[id].children.forEach(o=>tint(o.material,id===t));if(BN.burj)tint(BN.burj.material,t==='burj');
}
function bnTitle(s){
  if(s.k==='home')return 'Home 4503';if(s.k==='cw2')return 'Creek Waters 2';if(s.k==='cw1')return 'Creek Waters';if(s.k==='burj')return 'Burj Khalifa';
  if(s.k==='isl'){const b=BN.ib[s.i],p=BN.pj&&b.p>=0?BN.pj[b.p]:null;return p?p.n:b.n||'Building'}if(s.k==='city')return 'Building';return 'This spot';
}
const bnBear=(x,y)=>{const H=BN.U.uHome.value,[e,n]=s2w(x-H.x,y-H.y);return norm(Math.atan2(e,n)*R2D)};
const bnInView=b=>Math.abs(rel(b-(BN_VIEW[0]+BN_VIEW[1])/2))<=(BN_VIEW[1]-BN_VIEW[0])/2;
function bnFloorRow(h){const FZ=bnFZ(),d=h-FZ;return rw('Your floor',d>0?`Rises ${Math.round(d)} m above level 45`:`${Math.round(-d)} m below level 45 · you look over it`)}
function bnViewRow(x,y,h,ab){
  const b=bnBear(x,y),iv=bnInView(b);
  if(!iv)return rw('Your view',`Outside it · ${fmB(b)} from 4503`);
  if(h<=bnFZ())return rw('Your view',`In it, below your floor · ${fmB(b)}`);
  return rw('Your view',ab?`Blocks ${Math.round(ab.a0)}°–${Math.round(ab.a1)}° of it`:`In it, above your floor · ${fmB(b)}`);
}
function bnSelHTML(){
  const s=BN.sel;if(!s)return '';
  const H=BN.U.uHome.value,dist=(x,y)=>Math.hypot(x-H.x,y-H.y);
  const from=(x,y)=>rw('From 4503',`${fmD(dist(x,y))} · ${fmB(bnBear(x,y))} · ${xmWalk(dist(x,y))} min walk`);
  const es='<span class="xdm xes">ESTIMATE</span>',ab=(k,i)=>BN.above.find(a=>a.k===k&&a.i===i);
  let t=bnTitle(s),sub='',h='';
  if(s.k==='home'){sub='Creek Waters 2 · level 45';const nV=BN.above.filter(a=>a.view);
    h=rw('Home','3 bed · 1,552 ft² · west corner')+rw('Height',`Level 45 · ${Math.round(bnFZ())} m up`)+rw('Glass',`Faces ${FAC45.map(fmB).join(' and ')}`)+
      rw('Above your floor',`${BN.above.length} towers within ${fmD(BN_WR)} · ${nV.length} in your view`)+
      (nV.length?rw('In your view',nV.slice(0,3).map(a=>`${esc(a.n||'Tower')} ${Math.round(a.a0)}°–${Math.round(a.a1)}°`).join(' · ')):'')}
  else if(s.k==='cw2'){const t2=TWT[0];sub='Emaar · under construction';
    h=rw('Height',`${t2.floors} floors · ${Math.round(twY(t2,t2.floors+1)+11.4)} m with the crown`)+rw('Status',`${progTxt('cw2',S.t)} · handover Dec 2027`)+rw('Built · DLD','82% · 31 Jul 2026')+rw('Built · Emaar','95% · Sep 2026')+rw('Home 4503',`Level 45 · ${Math.round(bnFZ())} m up`)+rw('Source','the lens\'s model of the tower')}
  else if(s.k==='cw1'){const t1=TWT[1],x=ab('cw1',0),[e,n]=twWorld(t1,0,0),[cx,cy]=xrS(e,n),hh=twY(t1,t1.floors+1)+10.3;sub='Emaar · under construction';
    h=rw('Height',`${t1.floors} floors · ${Math.round(hh)} m with the crown`)+rw('Status','Handover Q3 2027')+rw('Built · DLD','81% · 3 Aug 2026')+rw('Built · Emaar','94% · Sep 2026')+bnFloorRow(hh)+bnViewRow(cx,cy,hh,x)+from(cx,cy)}
  else if(s.k==='burj'){const [x,y]=xrS(-7467,-1405);sub='828 m · Downtown Dubai';h=from(x,y)+bnFloorRow(828)+bnViewRow(x,y,828,null)}
  else if(s.k==='isl'){const b=BN.ib[s.i],x=ab('isl',s.i),p=BN.pj&&b.p>=0?BN.pj[b.p]:null;
    sub=p?`Creek Island · ${p.st==='hotel'?'hotel':'Emaar'} · ${p.st==='built'||p.st==='hotel'?'completed':p.st}`:'Creek Island · '+(b.est===3?'shape from the radar':'OpenStreetMap');
    h=rw('Height',b.est===0?`${Math.round(b.h)} m · OpenStreetMap`:b.est===2?`≈ ${Math.round(b.h)} m ${es}`:`≈ ${Math.round(b.h)} m · radar`,b.est===2?'OpenStreetMap has no height for this building: it stands at 12 m until it is surveyed':'')+
      (p&&p.fl?rw('Floors',`${esc(p.fl)} · ${esc(p.fs)}`):rw('Floors',`about ${Math.max(1,Math.round((b.h-b.mh)/3.4))}`))+
      (p&&p.nt?rw('Project',`${p.nt} ${p.nk==='buildings'?'buildings':p.nt===1?'tower':'towers'} · ${esc(p.ns)}`):'')+
      rw('Footprint',`${Math.round(b.a).toLocaleString('en-US')} m²`)+from(b.x,b.y)+bnFloorRow(b.h)+bnViewRow(b.x,b.y,b.h,x)+
      (p?rw('Source','Raed\'s register (1 Dec 2026) · plot OpenStreetMap'):'')}
  else if(s.k==='city'){const b=BN.ci[s.i],x=ab('city',s.i),[e,n]=s2w(b.x,b.y);sub=(XM.st===2?xmCommunity(e,n):'')||'Dubai';
    h=rw('Height',`${Math.round(b.h)} m · radar`)+rw('Floors',`about ${Math.max(1,Math.round(b.h/3.4))}`)+rw('Footprint',`${Math.round(b.w*b.d).toLocaleString('en-US')} m²`)+from(b.x,b.y)+bnFloorRow(b.h)+bnViewRow(b.x,b.y,b.h,x)}
  else{sub='Ground';h=from(s.x,s.y)}
  return `<section class="sc xsel bsel" data-sec="bsel" style="--c:#f4f6f9"><div class="sh"><button class="tg" aria-expanded="true"><i class="chev"></i><span class="st">${esc(t)}</span><span class="ss">${esc(sub)}</span></button><button class="si" data-bsel="x" aria-label="Close">×</button></div><div class="sb">${h}</div></section>`;
}
// the key at the top of the intel panel
function bnKey(){
  const r=(c,t,s)=>`<div class="xk"><i style="--c:${c}"></i><span>${t}</span><b>${s}</b></div>`,es='<span class="xdm xes">ESTIMATE</span>',c=BN.cnt;
  const st=BN.st===1?'<p class="sig">Loading Creek Island…</p>':BN.st<0?'<p class="sig">Creek Island could not load: the city model only.</p>':'';
  const tg=(id,n)=>`<button data-bn="${id}" aria-pressed="${subOn(id)}">${n}</button>`,hf=BN.hf==null?bnHFget():BN.hf;
  const hb=(v,n)=>`<button data-bhf="${v}" aria-pressed="${hf===v}">${n}</button>`;
  const leg=hf===1?`<div class="bnleg">${[['#ffffff','under 30 m'],['#dbecf8','30–80'],['#a8d6f5','80–150'],['#70b3ed','150–200'],['#3d85e0','200 m +']].map(([c,t])=>`<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>`:
    hf===2?`<div class="bnleg"><span><i style="background:#70c4f2"></i>taller than your floor (${Math.round(bnFZ())} m)</span><span><i style="background:#ffffff"></i>lower</span></div>`:'';
  const np=BN.pj?BN.pj.filter(p=>!p.hero&&p.st!=='planned').length:0;
  return bnSelHTML()+`<section class="sc xrk bnk" data-sec="bn" style="--c:#f4f6f9"><div class="sh"><button class="tg" data-tg="bn" aria-expanded="true"><i class="chev"></i><span class="st">Bones</span><span class="ss">The city as a white model · tap any building</span></button></div><div class="sb">`+
    `<div class="xmet bnt" role="group" aria-label="Bones shows">${tg('btag','Heights')}${tg('bproj','Projects')}${tg('bstat','Status')}${tg('bdist','Distances')}${tg('bfloor','Your floor')}${tg('bview','Your view')}${tg('bring','Rings')}</div>`+
    `<div class="bnhf" role="group" aria-label="Height filter"><span>Height filter</span>${hb(0,'Off')}${hb(1,'By height')}${hb(2,'Above your floor')}</div>${leg}`+st+
    r('#ffffff','Creek Island',BN.st===2?`${c.isl} buildings · ${c.map} mapped heights`:'OpenStreetMap')+
    (BN.st===2?r('#1b2130','Projects',`${np} placed from your register · Creek Palace, Palace Residences North and The Cove II not placed yet`):'')+
    r('#9fd6ec','Under construction','Creek Waters 1 + 2 · the lens\'s model, floor by floor')+r('#3a4c66','Planned','the Dubai Creek Tower site')+
    r('#d9dde3','Rest of Dubai',`${c.city.toLocaleString('en-US')} boxes · radar heights`)+r('#3fd6ff','Home 4503','the one colour')+
    r('#5fd2ff','Your floor',`level 45 · ${Math.round(bnFZ())} m · ${BN.above.length} towers above it`)+
    r('#f5a524','Sun & shadows','the day bar\'s sun · a studio light after dark')+
    (BN.st===2?r('#c8cace',`Heights ${es}`,`on the roofs: as mapped, ≈ from the radar · ${c.est} small buildings with no height stand at 12 m`):'')+
    `<p class="sig">Sources: OpenStreetMap contributors (ODbL), the lens radar, Raed's Creek Island register (1 Dec 2026), CTBUH and Emaar for floors, the lens's model of Creek Waters.</p></div></section>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-bn],[data-bsel],[data-bhf]');if(!b)return;
  if(b.dataset.bhf){BN.hf=+b.dataset.bhf;try{localStorage.setItem('atlas.bhf',String(BN.hf))}catch(x){}if(BN.U)BN.U.uHF.value=BN.hf;BN.dirty=1;if(shownL>=0)renderIntel(shownL,false);dirty=true;return}
  if(b.dataset.bn){const k=b.dataset.bn;S.vis[k]=!subOn(k);save();syncLayers();BN.dirty=1;if(shownL>=0)renderIntel(shownL,false);dirty=true;return}
  if(b.dataset.bsel){BN.sel=null;bnHL();bnChip();if(shownL>=0)renderIntel(shownL,false)}
});
// phones: what was tapped also shows in the chip on the map
function bnChip(){
  const c=$('#xchip');if(!c)return;const s=BN.sel;
  if(!s||!bnOn()||!isPhone()){c.hidden=true;return}
  const H=BN.U.uHome.value,FZ=bnFZ();let sub='';
  const hh=s.k==='isl'?BN.ib[s.i].h:s.k==='city'?BN.ci[s.i].h:s.k==='burj'?828:s.k==='cw1'?twY(TWT[1],51)+10.3:s.k==='cw2'?twY(TWT[0],55)+11.4:0;
  if(s.k==='home')sub=`Level 45 · ${BN.above.length} towers above your floor`;
  else if(s.k==='spot')sub=`${xmWalk(Math.hypot(s.x-H.x,s.y-H.y))} min walk from 4503`;
  else sub=`${Math.round(hh)} m · ${hh>FZ?'above':'below'} your floor`;
  c.innerHTML=`<b>${esc(bnTitle(s))}</b><span>${esc(sub)}</span><em>Details ↓</em>`;c.hidden=false;
}
