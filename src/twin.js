// ---------- The twin: our own 3D world for the Creek Waters complex (demo data) ----------
// Six camera stations reached in sweeping arcs (orbit + crane), never a straight push-in:
// project · tower · floor · home · view · street. The chosen floor opens like a doll's house.
// Two towers, one open at a time: switching closes the old one and carries the open floor across.
// Three.js loads only when the twin is first opened. Positions are approximate; all figures are DEMO.
const TW={on:false,ok:false,built:false,loading:false,err:'',T:null,X:null,ren:null,scene:null,cam:null,comp:null,bloom:null,ctl:null,
  shot:'',tr:null,ti:0,floor:45,unit:'03',lift:0,hover:'',raf:0,la:0,labs:[],picks:[],phone:false,idle:0,M:null,MI:null,ptr:null,user:false,rooms:[],wash:{},
  plate:null,plateT:null,pend:false,mode:'status',sun:null,sunDir:null,vc:{},tip:null};
// k/u: the home the visitor last chose in each tower; home: the story home, listed for resale
const TWT=[
  {id:'cw2',name:'Creek Waters 2',short:'CW2',e:-31.6,n:-29.3,brg:234,floors:54,ftf:3.35,len:46,dep:24,hand:'Dec 2027',built:74,sold:98,crown:0x8b7a66,
    home:[45,'03'],k:45,u:'03',street:[[12,-112],[-2,4,72]],blk:['Creek Waters','181°–215°']},
  {id:'cw1',name:'Creek Waters',short:'CW1',e:-69.1,n:-89.4,brg:234,floors:50,ftf:3.35,len:44,dep:23,hand:'Q3 2027',built:72,sold:99,crown:0x6d7680,
    home:[38,'02'],k:38,u:'02',street:[[34,40],[-4,2,64]],blk:['Creek Waters 2','12°–52°'],
    face:{'01':'South-west · the Creek','02':'South-west · the Creek and Downtown','05':'North-east · Creek Waters 2','06':'North-east · Creek Waters 2'}}
];
const twT=()=>TWT[TW.ti];
const TWG0=4.2;                                   // lobby height: floor k sits at TWG0+(k-1)*ftf
const twY=(t,k)=>TWG0+(k-1)*t.ftf;
// one typical plate: 8 homes around the core. x runs along the tower (+x south-east), z across it (+z the south-west face)
const TWU=[
  {no:'01',type:'1 Bed',ft:775, r:[0,9,4,12],     face:'South-west'},
  {no:'02',type:'1 Bed',ft:775, r:[-9,0,4,12],    face:'South-west'},
  {no:'03',type:'3 Bed',ft:1552,r:[-23,-9,.8,12], face:'West · Burj Khalifa and the Creek'},
  {no:'04',type:'2 Bed',ft:1290,r:[-23,-9,-12,-.8],face:'North-west'},
  {no:'05',type:'1 Bed',ft:775, r:[-9,0,-12,-4],  face:'North-east · the canal'},
  {no:'06',type:'1 Bed',ft:775, r:[0,9,-12,-4],   face:'North-east · the canal'},
  {no:'07',type:'2 Bed',ft:1290,r:[9,23,-12,-.8], face:'East'},
  {no:'08',type:'3 Bed',ft:1552,r:[9,23,.8,12],   face:'South'}
];
// rooms [kind,label,x0,x1,z0,z1] and doors [x,z,width,axis] of the 3-bed west corner and of a 1-bed; the others mirror these
const TWR3=[['living','Living & dining',-23,-15.5,6,12],['master','Master bedroom',-23,-18,.8,6],['ensuite','En-suite',-18,-15.5,.8,4],
  ['wardrobe','Walk-in',-18,-15.5,4,6],['bed','Bedroom 2',-15.5,-12,8,12],['bed','Bedroom 3',-12,-9,8,12],['kitchen','Kitchen',-15.5,-12,3.5,8],
  ['bath','Bathroom',-12,-9,5.5,8],['entry','Entry',-12,-9,.8,5.5],['laundry','Laundry',-15.5,-12,.8,3.5]];
const TWD3=[[-9,2.6,1,'z'],[-12,4.6,.9,'z'],[-10.5,5.5,.8,'x'],[-15.5,7,1.8,'z'],[-15.5,9,.9,'z'],[-10.3,8,.8,'x'],[-19.6,6,.9,'x'],[-18,2.4,.8,'z'],[-18,5,1,'z'],[-12,2.2,.8,'z']];
const TWR1=[['living','Living',-9,-3,7.5,12],['bed','Bedroom',-3,0,7.5,12],['kitchen','Kitchen',-9,-5.5,4,7.5],['entry','Entry',-5.5,-3,4,7.5],['bath','Bathroom',-3,0,4,7.5]];
const TWD1=[[-4.2,4,1,'x'],[-4.2,7.5,.9,'x'],[-7.2,7.5,2.4,'x'],[-3,8.4,.9,'z'],[-3,5.6,.8,'z']];
const TWRL=['living','master','bed','kitchen','study'];
const TWC={sold:[.43,.55,.62],resale:[1,.62,.1],avail:[.12,.78,.96],hero:[1,1,1]};
const TWST={sold:'Sold',resale:'Resale listing',avail:'Available from Emaar'};

function twHash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0)/4294967296}
function twRng(seed){let s=seed>>>0;return ()=>{s=Math.imul(s^(s>>>15),2246822507)+0x9e3779b9>>>0;s^=s>>>13;return (s>>>0)/4294967296}}
function twStatus(t,k,no){
  if(k===t.home[0]&&no===t.home[1])return 'resale';
  const r=twHash(t.id+'|'+k+'|'+no),a=(100-t.sold)/100;
  return r<a?'avail':r<a+.08?'resale':'sold';
}
const TWPREM={'03':1,'01':.99,'02':.99,'08':.985,'04':.975,'05':.965,'06':.965,'07':.955};
function twPrice(t,k,u){
  const b=u.type==='3 Bed'?2250:u.type==='2 Bed'?2180:2120,nb=t.id==='cw1'&&(u.no==='05'||u.no==='06')?.97:1;   // CW1's north-east homes look at Creek Waters 2
  const ft=Math.round(b*(1+Math.max(0,k-10)*.005)*(t.id==='cw1'?.97:1)*TWPREM[u.no]*nb);
  return {ft,aed:Math.round(ft*u.ft/1e4)*1e4,launch:Math.round(ft*u.ft*.82/1e4)*1e4};
}
const twUnit=no=>TWU.find(u=>u.no===no);
const twNo=(k,no)=>String(k)+no;
const twFace=(t,u)=>(t.face&&t.face[u.no])||u.face;
// compass bearings of a home's glass walls, and their mean
function twFacing(t,u){const [x0,x1,z0,z1]=u.r,f=[];if(z1>=11.99)f.push(t.brg);if(z0<=-11.99)f.push(t.brg+180);if(x0<=-22.99)f.push(t.brg+90);if(x1>=22.99)f.push(t.brg-90);return f.map(b=>(b+360)%360)}
function twFaceAz(t,u){let x=0,y=0;for(const b of twFacing(t,u)){x+=Math.sin(b*D2R);y+=Math.cos(b*D2R)}return (Math.atan2(x,y)*R2D+360)%360}
const fmAED=v=>'AED '+(v>=1e6?(v/1e6).toFixed(2).replace(/0$/,'')+'M':Math.round(v/1e3)+'k');

// ---- geometry: the tower frame (x along the tower, z across it) and the world (x east, y up, z south) ----
const twW=(e,n,h=0)=>new TW.T.Vector3(e,h,-n);
function twWorld(t,X,Z){const b=t.brg*D2R;return [t.e+X*Math.sin(b-Math.PI/2)+Z*Math.sin(b),t.n+X*Math.cos(b-Math.PI/2)+Z*Math.cos(b)]}
function twLocal(t,e,n){const b=t.brg*D2R,dE=e-t.e,dN=n-t.n;return [dE*Math.sin(b-Math.PI/2)+dN*Math.cos(b-Math.PI/2),dE*Math.sin(b)+dN*Math.cos(b)]}
// a point on the typical plate (drawn for a 46 × 24 m floor), scaled to this tower, in the world
function twAt(t,X,Z,h){const [e,n]=twWorld(t,X*t.len/46,Z*t.dep/24);return twW(e,n,h)}
const twLand=(e,n)=>{const d=e*.809+n*.588;return !(d>100&&d<160)&&!(e>-1150&&e<-620)};
function twBox(w,h,d,x,y,z,ry){const g=new TW.T.BoxGeometry(w,h,d);if(ry)g.rotateY(ry);g.translate(x,y,z);return g}
function twMeshes(bag,mats,parent,cast,recv){
  for(const k in bag){if(!bag[k].length)continue;const m=new TW.T.Mesh(TW.X.merge(bag[k],false),mats[k]);m.castShadow=!!cast;m.receiveShadow=!!recv;parent.add(m)}
}
function twCanvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new TW.T.CanvasTexture(c);t.colorSpace=TW.T.SRGBColorSpace;return t}

// ---- loading ----
function twLoad(){
  // one shared promise: a tap while the world is still loading simply waits for it
  if(!TW.loadP)TW.loadP=twLoadNow();
  return TW.loadP;
}
async function twLoadNow(){
  TW.loading=true;TW.err='';twCTA(true);
  try{
    const [T,OC,BU]=await Promise.all([import('three'),import('three/addons/controls/OrbitControls.js'),import('three/addons/utils/BufferGeometryUtils.js')]);
    TW.T=T;TW.X={OC:OC.OrbitControls,merge:BU.mergeGeometries};
    TW.ok=true;
  }catch(e){TW.err='The 3D world needs a newer browser';TW.loadP=null;(window.__lensErr=window.__lensErr||[]).push('twin '+String(e).slice(0,180))}
  TW.loading=false;twCTA(true);
}

// ---- building the world ----
function twBuild(){
  const T=TW.T,X=TW.X,cv=$('#twc');
  TW.phone=isPhone()||matchMedia('(pointer:coarse)').matches||/[?&]twq=lo/.test(location.search);
  // daylight: smooth edges and sun shadows on phones too
  const ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance',logarithmicDepthBuffer:true});
  ren.setPixelRatio(Math.min(devicePixelRatio||1,TW.phone?2:1.75));
  ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=.9;
  ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();scene.fog=new T.FogExp2(0xdce3e7,.000105);
  const cam=new T.PerspectiveCamera(40,1,.1,40000);
  TW.ren=ren;TW.scene=scene;TW.cam=cam;
  twSky();
  scene.add(new T.HemisphereLight(0xd3e0ec,0xb9a88c,.3));
  twMaterials();twGround();twCity();twBurj();twLights();
  twT().open=true;
  for(const t of TWT)twTowerBuild(t);
  twSite(TWT[0],true);twSite(TWT[1],false);
  twPlate(twT());
  const ctl=new X.OC(cam,cv);ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.rotateSpeed=.55;ctl.zoomSpeed=.8;ctl.panSpeed=.7;
  ctl.screenSpacePanning=true;ctl.maxPolarAngle=88*D2R;ctl.addEventListener('start',()=>{TW.user=true;TW.idle=performance.now();ctl.autoRotate=false});
  TW.ctl=ctl;
  twLabelsBuild();twBind();
  TW.built=true;window.__tw=TW;
}
// the sun: early afternoon, high in the south-south-east, so both towers' faces and the plate are lit
// (plain radians: this runs before app.js defines D2R)
const TWSUN=(()=>{const r=Math.PI/180,az=158*r,el=52*r;return [Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)]})();
function twSky(dir){
  const T=TW.T,tex=twSkyTex(dir);
  const old=[TW.scene.background,TW.scene.environment];TW.scene.background=tex;
  const pm=new T.PMREMGenerator(TW.ren);TW.scene.environment=pm.fromEquirectangular(tex).texture;pm.dispose();
  for(const o of old)if(o&&o.dispose)o.dispose();
  TW.scene.environmentIntensity=.62;
}
function twSkyTex(dir){
  const T=TW.T,S=dir||TWSUN,low=Math.max(0,1-Math.asin(S[1])*180/Math.PI/18),tex=twCanvas(1024,512,(x,w,h)=>{
    // clear Gulf sky, a pale haze band at the horizon, warm dust below it
    const g=x.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#3f7fc4');g.addColorStop(.22,'#6aa0d6');g.addColorStop(.4,'#a9c9e6');g.addColorStop(.48,'#d3e0ea');g.addColorStop(.5,'#e4e8e8');
    g.addColorStop(.53,'#d8d2c6');g.addColorStop(1,'#b6ab98');
    x.fillStyle=g;x.fillRect(0,0,w,h);
    // the sun's glow
    const u=(Math.atan2(S[2],S[0])/(2*Math.PI)+.5)*w,v=(.5-Math.asin(S[1])/Math.PI)*h;
    for(const off of [0,-w,w]){
      // a low sun warms its side of the sky
      if(low>0){const r2=x.createRadialGradient(u+off,h*.5,0,u+off,h*.5,w*.3);r2.addColorStop(0,`rgba(255,176,104,${.55*low})`);r2.addColorStop(1,'rgba(255,176,104,0)');
        x.save();x.translate(u+off,h*.5);x.scale(1,.45);x.translate(-(u+off),-h*.5);x.fillStyle=r2;x.fillRect(0,0,w,h);x.restore()}
      const r=x.createRadialGradient(u+off,v,0,u+off,v,w*.16);
      r.addColorStop(0,'rgba(255,252,240,1)');r.addColorStop(.06,'rgba(255,248,228,.85)');r.addColorStop(.3,'rgba(255,244,222,.22)');r.addColorStop(1,'rgba(255,244,222,0)');
      x.fillStyle=r;x.fillRect(0,0,w,h);
    }
    // a few high streaks of cloud
    const rnd=twRng(3);x.globalAlpha=.12;
    for(let i=0;i<22;i++){const cx=rnd()*w,cy=h*(.3+rnd()*.14),cw=60+rnd()*180,ch=3+rnd()*6;
      const c=x.createRadialGradient(cx,cy,0,cx,cy,cw/2);c.addColorStop(0,'#fff');c.addColorStop(1,'rgba(255,255,255,0)');
      x.save();x.translate(cx,cy);x.scale(1,ch/cw);x.translate(-cx,-cy);x.fillStyle=c;x.fillRect(cx-cw,cy-cw,cw*2,cw*2);x.restore()}
    x.globalAlpha=1;
  });
  tex.mapping=T.EquirectangularReflectionMapping;
  return tex;
}
function twMaterials(){const r=twMats();TW.M=r.M;TW.MI=r.MI}
// one set of materials per renderer: the 3D world has its own, the live map's three.js layer its own
function twMats(){
  const T=TW.T,S=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.8,...o});
  // a tower crane's lattice: yellow steel, see-through between the members
  const lat=twCanvas(64,64,(x,w,h)=>{x.strokeStyle='#f2b705';x.lineWidth=7;x.strokeRect(3.5,3.5,w-7,h-7);x.lineWidth=4.5;x.beginPath();x.moveTo(5,h-5);x.lineTo(w-5,5);x.stroke()});
  lat.wrapS=lat.wrapT=T.RepeatWrapping;lat.anisotropy=4;
  // a window panel: the status colour, with thin mullions
  const pane=twCanvas(64,128,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff');g.addColorStop(1,'#d9d9d9');
    x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='rgba(0,0,0,.22)';for(let i=0;i<5;i++)x.fillRect(4+i*13,0,2,h)});
  const M={
    band:S(0xf2f0eb,{roughness:.55}),
    glass:S(0x3d6178,{roughness:.05,metalness:.88,envMapIntensity:1.25}),
    pane:new T.MeshBasicMaterial({map:pane,transparent:true,opacity:.9,depthWrite:false}),
    crown:S(0x8b7a66,{roughness:.35,metalness:.7}),
    crownLit:S(0xe7e3dc,{roughness:.4}),
    land:S(0xcdbfa6,{roughness:.95}),water:S(0x2f7e9c,{roughness:.12,metalness:.55,envMapIntensity:1.1}),
    stone:S(0xece6dc,{roughness:.7}),stoneD:S(0xb9b1a3,{roughness:.85}),lawn:S(0x6f9b4c,{roughness:1}),
    trunk:S(0x8a6b4f,{roughness:1}),frond:S(0x4c7d3a,{roughness:.9,side:T.DoubleSide}),post:S(0x5d6168,{roughness:.5,metalness:.6}),
    bulb:S(0xf1efe8,{roughness:.3}),
    poolW:S(0x45b8d6,{roughness:.06,metalness:.2,emissive:0x0c6f8f,emissiveIntensity:.3}),
    led:S(0x9aa3ad,{roughness:.35,metalness:.7}),
    sel:new T.LineBasicMaterial({color:new T.Color(.05,.72,1),transparent:true}),
    stat:new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthWrite:false}),
    // building sites: bare concrete, the dark inside of an open floor, climbing screens, formwork, crane steel, hoarding
    conc:S(0xb3ada3,{roughness:.92}),concD:S(0x958f86,{roughness:.95}),void:S(0x2b2f35,{roughness:1}),screen:S(0xdde1e4,{roughness:.6}),
    form:S(0xa0482a,{roughness:.8}),lat:new T.MeshStandardMaterial({map:lat,roughness:.55,metalness:.3,alphaTest:.5,side:T.DoubleSide}),
    yel:S(0xf2b705,{roughness:.5,metalness:.3}),cwt:S(0x9aa0a6,{roughness:.9}),cab:S(0xf4f4f0,{roughness:.4}),
    hoard:S(0xf2f1ec,{roughness:.8}),hoardB:S(0x1d5f7a,{roughness:.7}),cabin:S(0xeceae4,{roughness:.6}),sand:S(0xc9b48f,{roughness:1}),
    ghost:new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.5,depthWrite:false}),
    tie:new T.LineBasicMaterial({color:0xd9a404})
  };
  const MI={
    oak:S(0x9a7352,{roughness:.55}),floorS:S(0xd2cabd,{roughness:.4}),wall:S(0xe9e5de,{roughness:.95}),core:S(0x7f848c,{roughness:.9}),
    fabric:S(0xcdc5b8,{roughness:1}),fabric2:S(0x8e8275,{roughness:1}),cream:S(0xe4ddd1,{roughness:1}),throw:S(0xb99f80,{roughness:1}),
    white:S(0xf2f0eb,{roughness:.6}),wood:S(0x6c4a33,{roughness:.6}),dark:S(0x22252b,{roughness:.55}),brass:S(0xb48a52,{roughness:.35,metalness:.85}),
    rug:S(0x887c6f,{roughness:1}),rug2:S(0x5c636d,{roughness:1}),top:S(0xddd6cb,{roughness:.3}),screen:S(0x090b0f,{roughness:.15,metalness:.4}),
    green:S(0x3c6a3b,{roughness:.9}),pot:S(0x8a6c54,{roughness:.9}),mull:S(0x2a2d33,{roughness:.5,metalness:.6}),
    glassF:new T.MeshBasicMaterial({color:0xbfe3ff,transparent:true,opacity:.05,depthWrite:false}),
    glassI:new T.MeshStandardMaterial({color:0xcfe9ff,roughness:.05,metalness:.2,transparent:true,opacity:.22,depthWrite:false}),
    lamp:S(0xf4efe6,{roughness:.5})
  };
  return {M,MI};
}
function twGround(){
  const T=TW.T,M=TW.M,b=54*D2R;
  const water=new T.Mesh(new T.CircleGeometry(30000,48),M.water);water.rotation.x=-Math.PI/2;water.position.y=-.6;TW.scene.add(water);
  // land on both sides of the canal (a straight band 100–160 m north-east of B203), with Dubai Creek cut out further west
  const slab=(d0,d1)=>{const g=new T.PlaneGeometry(9000,d1-d0);g.rotateX(-Math.PI/2);g.translate(0,0,-(d0+d1)/2);g.rotateY(-b);return g};
  const land=new T.Mesh(TW.X.merge([slab(-6000,100),slab(160,6000)],false),M.land);land.receiveShadow=true;TW.scene.add(land);
  const creek=new T.Mesh(new T.PlaneGeometry(530,14000),M.water);creek.rotation.x=-Math.PI/2;creek.position.set(-885,.05,0);creek.receiveShadow=true;TW.scene.add(creek);
}
// a daylight facade: pale cladding with bands of glass, eight floors to a tile
function twWinTex(base,glass,seed){
  const rnd=twRng(seed);
  return twCanvas(256,256,(x)=>{x.fillStyle=base;x.fillRect(0,0,256,256);
    for(let r=0;r<8;r++){x.fillStyle=glass;x.globalAlpha=.78+rnd()*.22;x.fillRect(0,r*32+7,256,19);
      x.globalAlpha=1;x.fillStyle='rgba(255,255,255,.18)';for(let k=0;k<8;k++)x.fillRect(k*32,r*32+7,2,19)}
    x.globalAlpha=1;});
}
function twRepeat(t){t.wrapS=t.wrapT=TW.T.RepeatWrapping;t.anisotropy=4;return t}
function twTowerGeo(w,h,d,x,z,ry){
  const T=TW.T,g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv,nn=g.attributes.normal;
  for(let i=0;i<uv.count;i++){let u=uv.getX(i),v=uv.getY(i);if(Math.abs(nn.getY(i))>.5){u=0;v=0}else{u*=(Math.abs(nn.getX(i))>.5?d:w)/24;v*=h/27.2}uv.setXY(i,u,v)}
  g.rotateY(ry);g.translate(x,h/2,z);return g;
}
function twCity(){
  const T=TW.T,rnd=twRng(7),A=[],B=[];
  const far=(e,n)=>Math.hypot(e-TWT[0].e,n-TWT[0].n)>190&&Math.hypot(e-TWT[1].e,n-TWT[1].n)>150;
  const c0=[(TWT[0].e+TWT[1].e)/2,(TWT[0].n+TWT[1].n)/2],lanes=[[100,640],[262,420],[52,380],[300,300]].map(([az,d])=>[c0[0]+Math.sin(az*D2R)*d,c0[1]+Math.cos(az*D2R)*d]);
  const clear=(e,n)=>lanes.every(([le,ln])=>{const vx=le-c0[0],vy=ln-c0[1],t=Math.max(0,Math.min(1,((e-c0[0])*vx+(n-c0[1])*vy)/(vx*vx+vy*vy)));return Math.hypot(e-c0[0]-vx*t,n-c0[1]-vy*t)>150});
  // the rest of Creek Harbour and the island, and the far shores
  for(let i=0;i<420;i++){
    const a=rnd()*Math.PI*2,r=200+Math.pow(rnd(),.75)*2600,e=-60+Math.cos(a)*r,n=-60+Math.sin(a)*r;
    if(!twLand(e,n)||!twLand(e+30,n+30)||!far(e,n)||!clear(e,n))continue;
    const [lx,lz]=twLocal(TWT[0],e,n);if(lz<-40&&lz>-215&&lx>-160&&lx<240)continue;   // keep the park and the canal clear
    const near=r<700,h=near?30+Math.pow(rnd(),1.6)*150:18+Math.pow(rnd(),2)*150,w=16+rnd()*28,d=14+rnd()*24;
    (i%2?A:B).push(twTowerGeo(w,h,d,e,-n,rnd()*Math.PI));
  }
  // Downtown around Burj Khalifa
  for(let i=0;i<140;i++){
    const a=rnd()*Math.PI*2,r=110+Math.pow(rnd(),.8)*1700,e=-7467+Math.cos(a)*r,n=-1405+Math.sin(a)*r;
    const h=70+Math.pow(rnd(),1.25)*340,w=22+rnd()*30,d=20+rnd()*28;(i%2?A:B).push(twTowerGeo(w,h,d,e,-n,rnd()*Math.PI));
  }
  // the city as a light architectural model: pale cladding, blue-grey glass, soft shadows
  const mk=(tex)=>new T.MeshStandardMaterial({map:tex,roughness:.55,metalness:.15,envMapIntensity:.7});
  const a=new T.Mesh(TW.X.merge(A,false),mk(twRepeat(twWinTex('#e2dcd1','#5f7787',11)))),b=new T.Mesh(TW.X.merge(B,false),mk(twRepeat(twWinTex('#d2cfc8','#4d6574',23))));
  for(const m of [a,b]){m.castShadow=true;m.receiveShadow=true}
  TW.scene.add(a,b);
}
function twBurj(){
  const T=TW.T,g=new T.Group(),gs=[],leds=[];g.position.copy(twW(-7467,-1405,0));
  const segs=[[40,150],[35,130],[30,118],[25,104],[20,92],[15,78],[11,62],[7.5,44],[4.5,26]];let y=0;
  for(const [r,h] of segs){const c=new T.CylinderGeometry(r*.9,r,h,6);c.translate(0,y+h/2,0);gs.push(c);
    for(let k=0;k<6;k++){const a=k/6*Math.PI*2+Math.PI/6,l=new T.BoxGeometry(.8,h*.96,.8);l.translate(Math.cos(a)*r*.93,y+h/2,Math.sin(a)*r*.93);leds.push(l)}y+=h}
  const sp=new T.CylinderGeometry(.5,3,828-y,6);sp.translate(0,y+(828-y)/2,0);gs.push(sp);
  g.add(new T.Mesh(TW.X.merge(gs,false),new T.MeshStandardMaterial({color:0xc9d2dc,roughness:.16,metalness:.9,envMapIntensity:1.3})));
  g.add(new T.Mesh(TW.X.merge(leds,false),new T.MeshStandardMaterial({color:0xe9edf1,roughness:.3,metalness:.6})));
  TW.scene.add(g);TW.burj=g;
}
function twLights(){
  // the sun; its shadows are fitted to the shot (see twKeyAim)
  const T=TW.T,k=new T.DirectionalLight(0xfff0da,2.35),n=TW.phone?1024:2048;k.castShadow=true;
  k.shadow.mapSize.set(n,n);k.shadow.bias=-.0003;k.shadow.normalBias=.05;
  TW.key=k;TW.scene.add(k,k.target);TW.sunMode='site';
}

// ---- the two towers: one instance per floor, one lit pane per window bay (the living skyline) ----
function twEdges(r,t){
  const [x0,x1,z0,z1]=r,E=[],sx=t.len/46,sz=t.dep/24,hx=t.len/2,hz=t.dep/2;
  if(z1>=11.99)E.push({a:[x0*sx,hz],b:[x1*sx,hz],ry:0});
  if(z0<=-11.99)E.push({a:[x1*sx,-hz],b:[x0*sx,-hz],ry:Math.PI});
  if(x0<=-22.99)E.push({a:[-hx,z0*sz],b:[-hx,z1*sz],ry:-Math.PI/2});
  if(x1>=22.99)E.push({a:[hx,z1*sz],b:[hx,z0*sz],ry:Math.PI/2});
  return E;
}
// one floor's white frame: the slab edge, the corner columns and the mullions
function twBandGeo(t){
  const fh=t.ftf-.36,hx=t.len/2+.3,hz=t.dep/2+.3,fr=[twBox(t.len+1.1,.36,t.dep+1.1,0,0,0)];
  for(const sx of [-1,1])for(const sz of [-1,1])fr.push(twBox(1.1,fh,1.1,sx*hx,.18+fh/2,sz*hz));
  for(let i=1;i<8;i++){const x=-t.len/2+t.len*i/8;fr.push(twBox(.28,fh,.7,x,.18+fh/2,hz),twBox(.28,fh,.7,x,.18+fh/2,-hz))}
  for(let i=1;i<4;i++){const z=-t.dep/2+t.dep*i/4;fr.push(twBox(.7,fh,.28,hx,.18+fh/2,z),twBox(.7,fh,.28,-hx,.18+fh/2,z))}
  return TW.X.merge(fr,false);
}
function twTowerBuild(t){
  const T=TW.T,M=TW.M,g=new T.Group();g.position.copy(twW(t.e,t.n,0));g.rotation.y=(180-t.brg)*D2R;TW.scene.add(g);t.g=g;
  t.P=[];
  for(let k=1;k<=t.floors;k++)for(const u of TWU){
    const st=twStatus(t,k,u.no),hero=t===twT()&&k===TW.floor&&u.no===TW.unit;
    for(const ed of twEdges(u.r,t)){
      const L=Math.hypot(ed.b[0]-ed.a[0],ed.b[1]-ed.a[1]),n=Math.max(1,Math.round(L/1.55)),pw=L/n-.16;
      const nx=Math.round(Math.sin(ed.ry)*1e3)/1e3,nz=Math.round(Math.cos(ed.ry)*1e3)/1e3;
      for(let i=0;i<n;i++){
        const f=(i+.5)/n,x=ed.a[0]+(ed.b[0]-ed.a[0])*f+nx*.05,z=ed.a[1]+(ed.b[1]-ed.a[1])*f+nz*.05;
        const v=twHash(t.id+k+u.no+i),b=st==='sold'?1:.88+v*.12;
        t.P.push({k,no:u.no,x,z,ry:ed.ry,w:pw,st,b,hero});
      }
    }
  }
  t.band=new T.InstancedMesh(twBandGeo(t),M.band,t.floors);
  t.glass=new T.InstancedMesh(new T.BoxGeometry(t.len,t.ftf-.45,t.dep),M.glass,t.floors);
  t.pane=new T.InstancedMesh(new T.PlaneGeometry(1,1),M.pane,t.P.length);
  for(const x of [t.band,t.glass])x.castShadow=true;t.band.receiveShadow=true;
  t.up=new T.Group();
  t.Mu={band:M.band.clone(),glass:M.glass.clone(),pane:M.pane.clone(),crown:M.crown.clone(),crownLit:M.crownLit.clone()};
  for(const k in t.Mu){t.Mu[k].transparent=true}
  t.bandU=new T.InstancedMesh(t.band.geometry,t.Mu.band,t.floors);
  t.glassU=new T.InstancedMesh(t.glass.geometry,t.Mu.glass,t.floors);
  t.paneU=new T.InstancedMesh(t.pane.geometry,t.Mu.pane,t.P.length);
  for(const x of [t.bandU,t.glassU])x.castShadow=true;t.bandU.receiveShadow=true;
  t.pane.renderOrder=t.paneU.renderOrder=2;
  const top=twY(t,t.floors)+t.ftf,cr=new T.Mesh(new T.BoxGeometry(t.len+1.5,8.5,t.dep+1.5),t.Mu.crown);cr.position.y=top+4.25;
  const lit=new T.Mesh(new T.BoxGeometry(t.len+1.62,.5,t.dep+1.62),t.Mu.crownLit);lit.position.y=top+1.6;
  t.Mu.crown.color.setHex(t.crown);cr.castShadow=true;
  t.up.add(t.bandU,t.glassU,t.paneU,cr,lit);
  // the selected home, outlined in the facade (shown on the current tower only)
  t.selBox=new T.LineSegments(new T.BoxGeometry(1,1,1),M.sel);twSelBox(t);
  t.selBox.visible=false;t.lift=0;
  g.add(t.band,t.glass,t.pane,t.up,t.selBox);
  twTowerFill(t);
}
function twSelBox(t){
  const u=twUnit(TW.unit),sx=t.len/46,sz=t.dep/24;t.selBox.geometry.dispose();
  t.selBox.geometry=new TW.T.EdgesGeometry(new TW.T.BoxGeometry((u.r[1]-u.r[0])*sx+.4,t.ftf-.2,(u.r[3]-u.r[2])*sz+.4));
}
// one tower's floors and lit windows; an open tower leaves its chosen floor empty for the plate
function twTowerFill(t){
  const T=TW.T,m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),c=new T.Color(),cur=t===twT(),k0=cur?TW.floor:t.k,cut=t.open?k0:t.floors+1;
  let ib=0,ig=0,ibu=0,igu=0,ip=0,ipu=0;t.pi=[];t.piU=[];const md=TW.mode==='build'?'status':TW.mode;
  for(let k=1;k<=t.floors;k++){
    const y=twY(t,k);
    m.makeTranslation(0,y+.225,0);
    if(k<=cut){t.band.setMatrixAt(ib++,m)}else{t.bandU.setMatrixAt(ibu++,m)}
    m.makeTranslation(0,y+.45+(t.ftf-.45)/2,0);
    if(k<cut)t.glass.setMatrixAt(ig++,m);else if(k>cut)t.glassU.setMatrixAt(igu++,m);
  }
  t.band.count=ib;t.glass.count=ig;t.bandU.count=ibu;t.glassU.count=igu;
  for(let i=0;i<t.P.length;i++){
    const P=t.P[i];if(P.k===cut)continue;
    const hero=cur&&P.k===TW.floor&&P.no===TW.unit;
    if(md==='status'&&P.st==='sold'&&!hero)continue;
    p.set(P.x,twY(t,P.k)+.45+1.3,P.z);q.setFromAxisAngle(new T.Vector3(0,1,0),P.ry);s.set(P.w,2.25,1);m.compose(p,q,s);
    if(hero)c.setRGB(1,1,1);else if(md==='status'){const C=TWC[P.st];c.setRGB(C[0]*P.b,C[1]*P.b,C[2]*P.b)}else c.copy(twRampC(md,twLayerN(t,P.k,P.no)));
    if(P.k<cut){t.pi[ip]=i;t.pane.setMatrixAt(ip,m);t.pane.setColorAt(ip++,c)}else{t.piU[ipu]=i;t.paneU.setMatrixAt(ipu,m);t.paneU.setColorAt(ipu++,c)}
  }
  t.pane.count=ip;t.paneU.count=ipu;
  // counts change with the open floor: let three re-measure the bounds it culls and picks with
  for(const x of [t.band,t.glass,t.bandU,t.glassU,t.pane,t.paneU]){x.instanceMatrix.needsUpdate=true;if(x.instanceColor)x.instanceColor.needsUpdate=true;x.boundingSphere=null;x.boundingBox=null}
  if(cur&&t.selBox){const u=twUnit(TW.unit),sx=t.len/46,sz=t.dep/24;t.selBox.position.set((u.r[0]+u.r[1])/2*sx,twY(t,TW.floor)+t.ftf/2,(u.r[2]+u.r[3])/2*sz)}
  if(TW.plate&&TW.plateT===t)TW.plate.position.y=twY(t,k0)+.45;
}

// ---- the site around each tower: podium, pool deck, the park on the canal, palms and lamps ----
function twSite(t,full,P){
  P=P||{parent:TW.scene,M:TW.M,MI:TW.MI};
  const T=TW.T,M=P.M,own=P.parent===TW.scene,g=new T.Group();g.position.copy(twW(t.e,t.n,0));g.rotation.y=(180-t.brg)*D2R;P.parent.add(g);
  const bag={},put=(k,geo)=>(bag[k]=bag[k]||[]).push(geo);
  if(full){
    put('stone',twBox(105,16,60,22.5,8,-16));                       // podium, B203 on its canal side
    put('stoneD',twBox(105.6,.5,60.6,22.5,16.2,-16));
    for(const y of [3.2,7.4,11.6])put('led',twBox(106,.18,.2,22.5,y,-46.1));
    put('poolW',twBox(26,.3,11,52,16.3,-34));put('led',twBox(26.4,.12,.12,52,16.5,-28.4));
    for(let i=0;i<6;i++)put('stone',twBox(.8,.35,2,42+i*3.6,16.6,-40.5));
    put('lawn',twBox(200,.3,94,45,.15,-95));
    for(const z of [-50,-96,-139])put('stoneD',twBox(200,.36,4,45,.18,z));
    for(let x=-50;x<=140;x+=38)put('stoneD',twBox(3,.37,94,x,.19,-95));
    put('stone',twBox(200,1.2,5,45,.6,-145.5));put('led',twBox(200,.12,.12,45,1.25,-148));
    for(let x=-54;x<=144;x+=2.2)put('post',twBox(.06,1.1,.06,x,1.75,-147.6));
    put('post',twBox(200,.06,.08,45,2.3,-147.6));
  }else{
    put('stone',twBox(70,14,48,6,7,-6));put('stoneD',twBox(70.6,.5,48.6,6,14.2,-6));
    for(const y of [3.2,7.4,11.6])put('led',twBox(70.6,.18,.2,6,y,-30.1));
  }
  twMeshes(bag,{...M,...P.MI},g,false,true);
  if(own)t.siteG=g;
  if(!full)return g;
  // palms along the promenade
  const rnd=twRng(5),trunks=[],fronds=[];
  for(let x=-48;x<=138;x+=11)for(const z of [-58,-88,-118,-134]){
    if(rnd()<.18)continue;const px=x+(rnd()-.5)*4,pz=z+(rnd()-.5)*4,h=7+rnd()*5;
    const tr=new T.CylinderGeometry(.18,.3,h,6);tr.translate(px,h/2,pz);trunks.push(tr);
    for(let f=0;f<9;f++){const a=f/9*Math.PI*2+rnd(),fr=new T.BoxGeometry(.5,.05,3.4);fr.translate(0,0,1.6);fr.rotateX(.55+rnd()*.35);fr.rotateY(a);fr.translate(px,h,pz);fronds.push(fr)}
  }
  g.add(new T.Mesh(TW.X.merge(trunks,false),M.trunk),new T.Mesh(TW.X.merge(fronds,false),M.frond));
  // lamps with pools of light
  const posts=[],bulbs=[];
  for(let x=-44;x<=136;x+=18)for(const z of [-52,-98,-141]){
    const p=new T.CylinderGeometry(.06,.09,4.2,6);p.translate(x,2.1,z);posts.push(p);
    const b=new T.SphereGeometry(.22,8,6);b.translate(x,4.3,z);bulbs.push(b);
  }
  g.add(new T.Mesh(TW.X.merge(posts,false),M.post),new T.Mesh(TW.X.merge(bulbs,false),M.bulb));
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});
  if(own)TW.site=g;
  return g;
}

// ---- a tower under construction, for the Build layer and the live map ----
// The glass floors; above them the bare concrete frame, dark inside; the core and its formwork leading the frame, with
// climbing screens round the top floors and a tower crane on the core; a faint outline of the finished tower above.
// How far each part has got comes from towerBuild (the progress figure, shaped into a demo build sequence).
function twBuildN(t,st){
  const nF=st.fr>=1?t.floors:Math.floor(st.fr*t.floors+1e-6);
  return [nF,st.gl>=1?t.floors:Math.min(Math.max(0,nF-2),Math.floor(st.gl*t.floors+1e-6))];
}
// a box whose faces repeat a texture every 2.2 m (the crane's lattice)
function twLatBox(w,h,d,x,y,z){
  const b=new TW.T.BoxGeometry(w,h,d),uv=b.attributes.uv,nn=b.attributes.normal;
  for(let i=0;i<uv.count;i++){const ax=Math.abs(nn.getX(i))>.5,ay=Math.abs(nn.getY(i))>.5;uv.setXY(i,uv.getX(i)*(ax?d:w)/2.2,uv.getY(i)*(ay?d:h)/2.2)}
  b.translate(x,y,z);return b;
}
// a tower crane: the lattice mast, and on the slewing ring the jib, the counter-jib and its weights, the cab, the hook
function twCrane(M,jib){
  const T=TW.T,g=new T.Group(),H=22,sl=new T.Group();sl.position.y=H;
  g.add(new T.Mesh(twLatBox(2.2,H,2.2,0,H/2,0),M.lat));
  const lat=[twLatBox(jib,1.8,1.8,jib/2+1.1,.9,0),twLatBox(16,1.5,2.2,-8-1.1,.75,0),twLatBox(1.5,7.5,1.5,0,1.8+3.75,0)];
  sl.add(new T.Mesh(TW.X.merge(lat,false),M.lat));
  sl.add(new T.Mesh(TW.X.merge([twBox(3.2,.7,3.2,0,.35,0),twBox(1.2,.5,2.4,jib*.62,-.25,0)],false),M.yel));
  const cw=new T.Mesh(twBox(3,3.2,2.6,-15,-.9,0),M.cwt),cab=new T.Mesh(twBox(2.2,2.3,2,2.2,-1.2,1.9),M.cab);sl.add(cw,cab);
  // the pendants from the apex to both ends, and the hook hanging from the trolley
  const P=[0,9.3,0, jib+1.1,1.8,0, 0,9.3,0, -17,1.5,0, jib*.62,-.5,0, jib*.62,-26,0];
  const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(P,3));sl.add(new T.LineSegments(tg,M.tie));
  sl.add(new T.Mesh(twBox(1,1.4,1,jib*.62,-26.7,0),M.yel));
  g.add(sl);g.traverse(o=>{if(o.isMesh)o.castShadow=true});
  return {g,sl};
}
function twCMBuild(t,M,parent){
  const T=TW.T,g=new T.Group();g.position.copy(twW(t.e,t.n,0));g.rotation.y=(180-t.brg)*D2R;parent.add(g);
  const cm={t,g,key:''};
  cm.band=new T.InstancedMesh(twBandGeo(t),M.band,t.floors);
  cm.glass=new T.InstancedMesh(new T.BoxGeometry(t.len,t.ftf-.45,t.dep),M.glass,t.floors);
  // the bare frame: the slab and a ring of columns in concrete
  const fh=t.ftf-.32,fr=[twBox(t.len+.5,.32,t.dep+.5,0,.16,0)];
  for(let i=0;i<=6;i++){const x=-t.len/2+.5+(t.len-1)*i/6;for(const z of [-t.dep/2+.5,t.dep/2-.5])fr.push(twBox(.8,fh,.8,x,.32+fh/2,z))}
  for(let i=1;i<3;i++){const z=-t.dep/2+.5+(t.dep-1)*i/3;for(const x of [-t.len/2+.5,t.len/2-.5])fr.push(twBox(.8,fh,.8,x,.32+fh/2,z))}
  cm.frame=new T.InstancedMesh(TW.X.merge(fr,false),M.conc,t.floors);
  cm.void=new T.InstancedMesh(new T.BoxGeometry(t.len-2.6,t.ftf-.5,t.dep-2.6),M.void,t.floors);
  cm.core=new T.Mesh(new T.BoxGeometry(16,1,9),M.concD);
  cm.form=new T.Mesh(new T.BoxGeometry(17.4,4.2,10.4),M.form);
  const H=3*t.ftf+1.2,sc=[twBox(t.len+2.4,H,.25,0,H/2,t.dep/2+1.1),twBox(t.len+2.4,H,.25,0,H/2,-t.dep/2-1.1),twBox(.25,H,t.dep+2.4,t.len/2+1.1,H/2,0),twBox(.25,H,t.dep+2.4,-t.len/2-1.1,H/2,0)];
  cm.screen=new T.Mesh(TW.X.merge(sc,false),M.screen);
  const cr=twCrane(M,t.id==='cw2'?40:36);cm.crane=cr.g;cm.sl=cr.sl;cm.yaw0=t.id==='cw2'?.9:-2.2;cm.ph=t.id==='cw2'?0:2.1;cm.sl.rotation.y=cm.yaw0;
  const cmat=M.crown.clone();cmat.color.setHex(t.crown);
  cm.crown=new T.Mesh(new T.BoxGeometry(t.len+1.5,8.5,t.dep+1.5),cmat);
  cm.crownLit=new T.Mesh(new T.BoxGeometry(t.len+1.62,.5,t.dep+1.62),M.crownLit);
  cm.ghost=new T.LineSegments(new T.BufferGeometry(),M.ghost);
  for(const x of [cm.band,cm.glass,cm.frame,cm.core,cm.form,cm.screen,cm.crown])x.castShadow=true;cm.band.receiveShadow=cm.frame.receiveShadow=true;
  g.add(cm.band,cm.glass,cm.frame,cm.void,cm.core,cm.form,cm.screen,cm.crane,cm.crown,cm.crownLit,cm.ghost);
  return cm;
}
// set one tower to a build state; false when nothing visible changed
function twCMApply(cm,st){
  const t=cm.t,[nF,nG]=twBuildN(t,st),key=nF+'|'+nG+'|'+(st.crown?1:0)+(st.crane?1:0);
  if(key===cm.key)return false;cm.key=key;
  const m=new TW.T.Matrix4();let ib=0,ig=0,iff=0,iv=0;
  for(let k=1;k<=t.floors;k++){
    const y=twY(t,k);
    if(k<=nG){m.makeTranslation(0,y+.225,0);cm.band.setMatrixAt(ib++,m);m.makeTranslation(0,y+.45+(t.ftf-.45)/2,0);cm.glass.setMatrixAt(ig++,m)}
    else if(k<=nF){m.makeTranslation(0,y,0);cm.frame.setMatrixAt(iff++,m);m.makeTranslation(0,y+.32+(t.ftf-.5)/2,0);cm.void.setMatrixAt(iv++,m)}
  }
  cm.band.count=ib;cm.glass.count=ig;cm.frame.count=iff;cm.void.count=iv;
  for(const x of [cm.band,cm.glass,cm.frame,cm.void]){x.instanceMatrix.needsUpdate=true;x.boundingSphere=null;x.boundingBox=null}
  const full=twY(t,t.floors)+t.ftf,topF=nF>0?twY(t,nF)+t.ftf:0,rising=nF>0&&nF<t.floors;
  // the core leads the floors by two; once topped out it stands at the roof until the crown goes on
  const coreTop=nF<=0?0:rising?Math.min(full+3,topF+2*t.ftf):full+1.2;
  cm.core.visible=nF>0&&!st.crown;cm.core.scale.y=Math.max(.01,coreTop);cm.core.position.y=coreTop/2;
  cm.form.visible=rising;cm.form.position.y=coreTop-1.6;
  cm.screen.visible=rising&&nF>=4;cm.screen.position.y=Math.max(0,topF-3*t.ftf+.4);
  cm.crane.visible=st.crane&&nF>0;cm.crane.position.y=coreTop+(rising?.6:0);
  cm.crown.visible=cm.crownLit.visible=!!st.crown;cm.crown.position.y=full+4.25;cm.crownLit.position.y=full+1.6;
  // the finished tower's outline above the frame: its four edges and a line every second floor
  const hx=t.len/2+.55,hz=t.dep/2+.55,P=[],ring=y=>P.push(-hx,y,-hz,hx,y,-hz, hx,y,-hz,hx,y,hz, hx,y,hz,-hx,y,hz, -hx,y,hz,-hx,y,-hz);
  if(!st.crown){
    const y0=topF,y1=full+8.5;
    for(const [x,z] of [[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]])P.push(x,y0,z,x,y1,z);
    for(let k=nF+2;k<=t.floors;k+=2)ring(twY(t,k));ring(full);ring(y1);
  }
  cm.ghost.geometry.dispose();cm.ghost.geometry=new TW.T.BufferGeometry();cm.ghost.geometry.setAttribute('position',new TW.T.Float32BufferAttribute(P,3));
  cm.ghost.visible=P.length>0;
  return true;
}
// the building site: hoarding round the plot with a brand stripe, site cabins, the podium rising in concrete
function twWorksBuild(t,M,parent){
  const T=TW.T,g=new T.Group();g.position.copy(twW(t.e,t.n,0));g.rotation.y=(180-t.brg)*D2R;parent.add(g);
  const P=t.id==='cw2'?[105,16,60,22.5,-16]:[70,14,48,6,-6],W=P[0]+16,D=P[2]+16,cx=P[3],cz=P[4],bag={},put=(k,geo)=>(bag[k]=bag[k]||[]).push(geo);
  for(const [w,d,x,z] of [[W,.2,cx,cz+D/2],[W,.2,cx,cz-D/2],[.2,D,cx+W/2,cz],[.2,D,cx-W/2,cz]]){put('hoard',twBox(w,2.6,d,x,1.3,z));put('hoardB',twBox(w+.04,.5,d+.04,x,2.05,z))}
  put('sand',twBox(W-.4,.12,D-.4,cx,.06,cz));
  for(let i=0;i<3;i++){put('cabin',twBox(6,2.6,2.4,cx-W/2+5+i*6.4,1.42,cz+D/2-3));if(i<2)put('cabin',twBox(6,2.6,2.4,cx-W/2+5+i*6.4,4.02,cz+D/2-3))}
  twMeshes(bag,M,g,true,true);
  const pod=new T.Mesh(new T.BoxGeometry(P[0],1,P[2]),M.conc);pod.position.set(cx,.5,cz);pod.castShadow=pod.receiveShadow=true;g.add(pod);
  return {g,pod,P,key:''};
}
function twWorksApply(w,st){
  w.g.visible=st.p<1;
  const h=w.P[1]*Math.max(0,Math.min(1,(st.p-.02)/.16));w.pod.visible=h>.2;w.pod.scale.y=Math.max(.01,h);w.pod.position.y=h/2;
  const key=(st.p<1?1:0)+'|'+Math.round(h*2);if(key===w.key)return false;w.key=key;return true;
}

// ---- the open floor: the typical plate with eight homes, furnished, lit warm ----
function twMirror(rooms,doors,mx,mz,swap){
  const fx=v=>mx?-v:v,fz=v=>mz?-v:v;
  return {rooms:rooms.map(r=>{const x=[fx(r[2]),fx(r[3])].sort((a,b)=>a-b),z=[fz(r[4]),fz(r[5])].sort((a,b)=>a-b);
      let k=r[0],l=r[1];if(swap&&l==='Bedroom 3'){k='study';l='Study'}return [k,l,x[0],x[1],z[0],z[1]]}),
    doors:doors.map(d=>[fx(d[0]),fz(d[1]),d[2],d[3]])};
}
function twLayout(no){
  return {'03':twMirror(TWR3,TWD3,0,0),'08':twMirror(TWR3,TWD3,1,0),'04':twMirror(TWR3,TWD3,0,1,1),'07':twMirror(TWR3,TWD3,1,1,1),
    '02':twMirror(TWR1,TWD1,0,0),'01':twMirror(TWR1,TWD1,1,0),'05':twMirror(TWR1,TWD1,0,1),'06':twMirror(TWR1,TWD1,1,1)}[no];
}
function twPlate(t){
  const T=TW.T,MI=TW.MI,g=new T.Group(),bag={},put=(k,geo)=>(bag[k]=bag[k]||[]).push(geo);
  TW.plate=g;TW.plateT=t;t.g.add(g);g.scale.set(t.len/46,1,t.dep/24);g.position.y=twY(t,TW.floor)+.45;
  TW.rooms=[];TW.picks=[];
  put('core',twBox(12,2.9,8,0,1.45,0));
  for(const x of [-3.6,-1.2,1.2,3.6])put('dark',twBox(1.1,2.2,.06,x,1.1,4.03));
  put('floorS',twBox(46,.04,24,0,-.02,0));
  const H=2.9,on=(v,a)=>Math.abs(v-a)<.01;
  for(const U of TWU){
    const lay=twLayout(U.no),hero=U.no===TW.unit;
    for(const r of lay.rooms){
      const [kind,label,x0,x1,z0,z1]=r,cx=(x0+x1)/2,cz=(z0+z1)/2;
      put(['kitchen','bath','ensuite','laundry'].includes(kind)?'floorS':'oak',twBox(x1-x0-.02,.05,z1-z0-.02,cx,.025,cz));
      // walls: the facade is glass, the rest are walls with door gaps
      const edges=[[x0,z0,x1,z0],[x1,z0,x1,z1],[x0,z1,x1,z1],[x0,z0,x0,z1]];
      for(const [ax,az,bx,bz] of edges){
        const facade=(on(az,12)&&on(bz,12))||(on(az,-12)&&on(bz,-12))||(on(ax,-23)&&on(bx,-23))||(on(ax,23)&&on(bx,23));
        const alongX=on(az,bz),len=alongX?bx-ax:bz-az;
        if(facade){
          const n=Math.max(1,Math.round(len/1.5));
          put('glassF',alongX?twBox(len,H,.05,(ax+bx)/2,H/2,az):twBox(.05,H,len,ax,H/2,(az+bz)/2));
          for(let i=0;i<=n;i++){const f=i/n;put('mull',alongX?twBox(.07,H,.1,ax+(bx-ax)*f,H/2,az):twBox(.1,H,.07,ax,H/2,az+(bz-az)*f))}
          continue;
        }
        // door gaps on this edge
        const gaps=lay.doors.filter(d=>alongX?(d[3]==='x'&&on(d[1],az)&&d[0]>ax&&d[0]<bx):(d[3]==='z'&&on(d[0],ax)&&d[1]>az&&d[1]<bz))
          .map(d=>[(alongX?d[0]:d[1])-d[2]/2,(alongX?d[0]:d[1])+d[2]/2]).sort((a,b)=>a[0]-b[0]);
        let s=alongX?ax:az;const e=alongX?bx:bz;
        for(const [g0,g1] of [...gaps,[e,e]]){
          if(g0-s>.05){const m=(s+g0)/2,l=g0-s;put('wall',alongX?twBox(l,H,.12,m,H/2,az):twBox(.12,H,l,ax,H/2,m))}
          s=Math.max(s,g1);
        }
      }
      twFurn(kind,x0,x1,z0,z1,put);
      if(hero&&TWRL.includes(kind))TW.rooms.push({label,kind,x:cx,z:cz,a:(x1-x0)*(z1-z0)});
    }
    // light: warm, one per room in the chosen home, one per home elsewhere
    if(hero)twRoomLights(g,lay);
    // the picking surface and the status wash
    const [x0,x1,z0,z1]=U.r,pk=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),new T.MeshBasicMaterial());
    pk.rotation.x=-Math.PI/2;pk.position.set((x0+x1)/2,.12,(z0+z1)/2);pk.visible=false;pk.userData.no=U.no;g.add(pk);TW.picks.push(pk);
  }
  twMeshes(bag,MI,g,true,true);
  // status washes for this floor, re-coloured when the floor changes
  TW.wash={};
  for(const U of TWU){const [x0,x1,z0,z1]=U.r,w=new T.Mesh(new T.PlaneGeometry(x1-x0-.3,z1-z0-.3),TW.M.stat.clone());
    w.rotation.x=-Math.PI/2;w.position.set((x0+x1)/2,.09,(z0+z1)/2);w.renderOrder=2;g.add(w);TW.wash[U.no]=w}
  twWash();twKeyAim();
}
function twKeyAim(mode){
  const T=TW.T,k=TW.key,c=k.shadow.camera;mode=TW.sunMode=mode||TW.sunMode||'site';
  let ctr;
  if(mode==='plate'){TW.plateT.g.updateMatrixWorld(true);ctr=TW.plate.localToWorld(new T.Vector3(0,0,0))}
  else ctr=twW((TWT[0].e+TWT[1].e)/2,(TWT[0].n+TWT[1].n)/2,0).setY(30);
  // a low sun throws long shadows: widen the frame to keep them whole
  const S0=TW.sunDir||TWSUN,low=Math.min(700,190/Math.max(.15,S0[1]/Math.hypot(S0[0],S0[2]))*.6+120);
  const R=mode==='plate'?30:Math.max(250,low),D=mode==='plate'?160:Math.max(700,R*1.6);
  c.left=-R;c.right=R;c.top=R;c.bottom=-R;c.near=1;c.far=D*2.2;c.updateProjectionMatrix();
  const S=TW.sunDir||TWSUN;k.target.position.copy(ctr);k.position.set(ctr.x+S[0]*D,ctr.y+S[1]*D,ctr.z+S[2]*D);k.target.updateMatrixWorld();
}
// carry the open floor (walls, furniture, lights) into another tower
function twMovePlate(t){
  const g=TW.plate;t.g.add(g);TW.plateT=t;g.scale.set(t.len/46,1,t.dep/24);g.position.y=twY(t,TW.floor)+.45;
  twRebuildPlateLights();twWash();twKeyAim();twLabelsPlace();
}
function twRoomLights(g,lay){
  // a fixed set of five lights follows the chosen home, so changing homes never recompiles the shaders
  const T=TW.T,keep=lay.rooms.filter(r=>['living','master','bed','kitchen','study'].includes(r[0])).slice(0,5);
  if(!TW.rl){TW.rl=[];for(let i=0;i<5;i++){const L=new T.PointLight(0xffd3a0,0,10,2);TW.rl.push(L)}}
  TW.rl.forEach((L,i)=>{const r=keep[i];g.add(L);if(!r){L.intensity=0;return}L.intensity=r[0]==='living'?5:3;L.userData.base=L.intensity;L.position.set((r[2]+r[3])/2,2.6,(r[4]+r[5])/2)});
}
function twWash(){
  const t=twT();
  if(TW.mode!=='status'&&TW.mode!=='build'){for(const U of TWU){const w=TW.wash[U.no],sel=U.no===TW.unit;w.userData.on=true;w.visible=TW.shot==='floor';
    if(sel)w.material.color.setRGB(.55,.93,1);else w.material.color.copy(twRampC(TW.mode,twLayerN(t,TW.floor,U.no)));w.material.opacity=sel?.42:.55}return}
  for(const U of TWU){const st=twStatus(t,TW.floor,U.no),w=TW.wash[U.no],sel=U.no===TW.unit,C=sel?TWC.hero:TWC[st];
    w.userData.on=sel||st!=='sold';w.visible=w.userData.on&&TW.shot==='floor';
    if(sel)w.material.color.setRGB(.55,.93,1);else w.material.color.setRGB(C[0],C[1],C[2]);w.material.opacity=sel?.42:.34}
}
// furniture by room, facing the window where there is one
function twFurn(kind,x0,x1,z0,z1,put){
  const cx=(x0+x1)/2,cz=(z0+z1)/2,on=(v,a)=>Math.abs(v-a)<.01;
  // the window side: the longest facade edge
  const f=[];if(on(z1,12))f.push(['+z',x1-x0]);if(on(z0,-12))f.push(['-z',x1-x0]);if(on(x0,-23))f.push(['-x',z1-z0]);if(on(x1,23))f.push(['+x',z1-z0]);
  f.sort((a,b)=>b[1]-a[1]);const dir=f.length?f[0][0]:(cz>0?'+z':'-z');
  const ry={'+z':0,'-z':Math.PI,'+x':Math.PI/2,'-x':-Math.PI/2}[dir],c=Math.cos(ry),s=Math.sin(ry);
  const hw=(dir[1]==='z'?x1-x0:z1-z0)/2-.15,hd=(dir[1]==='z'?z1-z0:x1-x0)/2-.15;
  const B=(m,w,h,d,a,y,b,rr=0)=>put(m,twBox(w,h,d,cx+a*c+b*s,y,cz-a*s+b*c,ry+rr));
  if(kind==='living'){
    const big=hw>3.2,sa=big?-.6:0;
    B('fabric',2.7,.42,.95,sa,.21,-hd+.8);B('fabric',2.7,.48,.24,sa,.62,-hd+.4);B('fabric',.24,.32,.95,sa-1.33,.58,-hd+.8);B('fabric',.24,.32,.95,sa+1.33,.58,-hd+.8);
    B('rug',3.3,.02,2.4,sa,.06,-hd+2.2);B('wood',1.25,.36,.7,sa,.2,-hd+2.2);B('lamp',.06,.02,.06,sa,.39,-hd+2.2);
    B('cream',.85,.45,.85,sa-1.8,.23,-hd+3.2,.6);B('cream',.85,.45,.85,sa+1.8,.23,-hd+3.2,-.6);
    B('brass',.05,1.6,.05,sa+1.75,.8,-hd+.5);B('lamp',.42,.3,.42,sa+1.75,1.7,-hd+.5);
    if(big){B('wood',1.0,.75,2.0,hw-1.1,.375,-hd+2.6);for(const k of [-.6,0,.6]){B('dark',.45,.85,.45,hw-1.75,.43,-hd+2.6+k);B('dark',.45,.85,.45,hw-.45,.43,-hd+2.6+k)}}
    B('pot',.45,.45,.45,-hw+.35,.23,hd-.4);B('green',.7,.9,.7,-hw+.35,.95,hd-.4);
    B('dark',.45,.5,1.9,-hw+.25,.25,-hd+2.2);B('screen',.07,.75,1.45,-hw+.22,1.15,-hd+2.2);
  }else if(kind==='bed'||kind==='master'){
    const bw=kind==='master'?1.9:1.45,bl=2.15,b0=-hd+bl/2+.15;
    B('wood',bw+.1,.3,bl,0,.15,b0);B('white',bw,.26,bl-.12,0,.43,b0+.03);B('throw',bw+.04,.06,bl*.45,0,.6,b0+bl*.22);
    B('white',bw*.42,.14,.45,-bw*.24,.63,-hd+.5);B('white',bw*.42,.14,.45,bw*.24,.63,-hd+.5);B('fabric2',bw+.3,1.05,.1,0,.52,-hd+.08);
    for(const sg of [-1,1]){B('wood',.48,.5,.42,sg*(bw/2+.36),.25,-hd+.3);B('lamp',.2,.26,.2,sg*(bw/2+.36),.66,-hd+.3)}
    B('rug2',bw+1.3,.02,1.7,0,.06,b0+.5);
    if(hw>1.9)B('white',.62,2.3,Math.min(2.4,2*hd-1.3),hw-.32,1.15,hd*.2);
  }else if(kind==='kitchen'){
    const L=2*hw-.2;B('white',L,.88,.62,0,.44,-hd+.32);B('top',L,.05,.64,0,.9,-hd+.32);B('white',L,.7,.36,0,1.9,-hd+.2);
    if(hd>1.5){const il=Math.min(2.2,L-.8);B('wood',il,.9,.9,0,.45,.15);B('top',il+.06,.05,.96,0,.92,.15);for(const k of [-.6,0,.6])B('dark',.38,.7,.38,k*il/1.6,.35,.92)}
  }else if(kind==='bath'||kind==='ensuite'){
    B('white',Math.min(1.5,2*hw-.3),.85,.5,0,.43,-hd+.27);B('top',Math.min(1.5,2*hw-.3)+.04,.04,.54,0,.87,-hd+.27);
    B('white',.38,.42,.62,hw-.3,.21,hd-.4);B('glassI',.95,2,.95,-hw+.5,1,hd-.5);B('top',.95,.05,.95,-hw+.5,.03,hd-.5);
  }else if(kind==='wardrobe'){
    B('white',.55,2.2,2*hd-.2,-hw+.3,1.1,0);B('white',.55,2.2,2*hd-.2,hw-.3,1.1,0);
  }else if(kind==='entry'){
    B('wood',1.1,.8,.36,0,.4,-hd+.2);B('lamp',.18,.24,.18,.3,.92,-hd+.2);B('rug',1.2,.02,1.8,0,.06,0);
  }else if(kind==='laundry'){
    B('white',.62,.85,.62,-hw+.4,.43,-hd+.36);B('white',.62,.85,.62,-hw+1.06,.43,-hd+.36);B('white',2*hw-.3,.5,.38,0,1.9,-hd+.2);
  }else if(kind==='study'){
    B('wood',1.4,.75,.65,0,.375,hd-.45);B('dark',.5,.9,.5,0,.45,hd-1.15);B('wood',.35,1.8,1.6,-hw+.2,.9,0);
  }
}

// ---- labels: a few words on the world, projected every frame ----
// tw: in these shots, show only while this tower is the current one; twt: a tap flies to that tower
function twLab(id,html,shots,cls,P,tw,twt){
  const el=document.createElement('div'),inn=document.createElement('div');el.className='twlb '+(cls||'');inn.className='in';inn.innerHTML=html;el.appendChild(inn);
  if(twt){el.dataset.twt=twt;el.title='Fly to '+TWT.find(t=>t.id===twt).name}
  $('#twl').appendChild(el);TW.labs.push({id,el,in:inn,shots,P,tw,twt,vis:false});
}
function twLabelsBuild(){
  const t=TWT[0],t1=TWT[1],T=TW.T;
  $('#twl').textContent='';TW.labs=[];
  const top=k=>twY(k,k.floors)+k.ftf+14;
  twLab('cw2',`<b>CREEK WATERS 2</b><i>54 floors · ${t.sold}% sold · handover ${t.hand}</i>`,['project','street'],'big tap',twW(t.e,t.n,top(t)+18),{street:'cw2'},'cw2');
  twLab('cw1',`<b>CREEK WATERS</b><i>50 floors · ${t1.sold}% sold · handover ${t1.hand}</i>`,['project','street'],'big tap',twW(t1.e,t1.n,top(t1)),{street:'cw1'},'cw1');
  twLab('burj','<b>BURJ KHALIFA</b><i>7.6 km · 259° W</i>',['project','view','cone'],'',twW(-7467,-1405,860));
  twLab('cone','',['cone'],'big',new T.Vector3());twLab('coneb','',['cone'],'',new T.Vector3());
  twLab('difc','<b>DIFC</b><i>6.6 km</i>',['view'],'',twW(-6602,182,330));
  twLab('creek','<b>DUBAI CREEK</b>',['project','view','cone'],'w',twW(-885,-200,30));
  twLab('canal','<b>CANAL</b><i>120 m from B203</i>',['project','street'],'w',twW(130,92,6),{street:'cw2'});
  twLab('cw1v','<b>CREEK WATERS</b><i>73 m · blocks 181°–215°</i>',['view'],'',twW(t1.e,t1.n,170),{view:'cw2'});
  twLab('cw2v','<b>CREEK WATERS 2</b><i>71 m · blocks 12°–52°</i>',['view'],'',twW(t.e,t.n,170),{view:'cw1'});
  twLab('b203','<b>B203</b><i>2 Bed · podium · our first home</i>',['street'],'',twW(0,0,6),{street:'cw2'});
  twLab('pool','<b>PODIUM POOLS</b>',['street'],'',(()=>{const [e,n]=twWorld(t,52,-34);return twW(e,n,19)})(),{street:'cw2'});
  twLab('park','<b>CREEKSIDE PARK</b>',['street'],'',(()=>{const [e,n]=twWorld(t,70,-96);return twW(e,n,3)})(),{street:'cw2'});
  // the chosen home on the facade
  twLab('unit','',['tower'],'unit',new T.Vector3());
  // homes on the open floor, rooms in the chosen home
  for(const U of TWU)twLab('u'+U.no,'',['floor'],'badge',new T.Vector3());
  for(const r of TW.rooms)twLab('r'+r.label,`<b>${r.label.toUpperCase()}</b><i>${Math.round(r.a)} m²</i>`,['home'],'room',new T.Vector3());
  twLabelsPlace();
}
function twLabelsPlace(){
  const t=twT(),y=twY(t,TW.floor)+.45,u=twUnit(TW.unit);
  const at=(X,Z,h)=>twAt(t,X,Z,h);
  for(const L of TW.labs){
    if(L.id==='unit'){L.P.copy(at((u.r[0]+u.r[1])/2,(u.r[2]+u.r[3])/2,y+t.ftf+6));
      const st=twStatus(t,TW.floor,TW.unit),pr=twPrice(t,TW.floor,u);
      L.in.innerHTML=`<b>${t.short} · ${twNo(TW.floor,TW.unit)} · LEVEL ${TW.floor}</b><i>${u.type} · ${u.ft.toLocaleString('en-US')} ft² · ${TWST[st]} · ${fmAED(pr.aed)}</i>`}
    else if(L.id[0]==='u'&&L.id.length===3){const U=twUnit(L.id.slice(1)),st=twStatus(t,TW.floor,U.no);
      L.P.copy(at((U.r[0]+U.r[1])/2,(U.r[2]+U.r[3])/2,y+3.2));L.el.className='twlb badge '+(U.no===TW.unit?'hero':st);
      L.in.innerHTML=`<b>${twNo(TW.floor,U.no)}</b><i>${twLayerTxt(t,TW.floor,U.no,1)}</i>`}
    else if(L.id[0]==='r'){const r=TW.rooms.find(q=>'r'+q.label===L.id);if(r)L.P.copy(at(r.x,r.z,y+1.2))}
  }
}
function twLabels(){
  const T=TW.T,W=innerWidth,H=innerHeight,v=new T.Vector3(),moving=!!TW.tr,id=twT().id;
  for(const L of TW.labs){
    const only=L.tw&&L.tw[TW.shot];
    const show=L.shots.includes(TW.shot)&&(!only||only===id)&&!(moving&&TW.tr.k<.82);
    if(!show){if(L.vis){L.el.style.opacity=0;L.el.classList.remove('on');L.vis=false}continue}
    v.copy(L.P).project(TW.cam);
    if(v.z>1||Math.abs(v.x)>1.15||Math.abs(v.y)>1.15){if(L.vis){L.el.style.opacity=0;L.el.classList.remove('on');L.vis=false}continue}
    L.el.style.transform=`translate(${((v.x+1)/2*W).toFixed(1)}px,${((1-v.y)/2*H).toFixed(1)}px)`;
    if(!L.vis){L.el.style.opacity=1;L.el.classList.add('on');L.vis=true}
  }
}

// ---- camera stations and the sweeping moves between them ----
function twStations(){
  // in photo mode the cameras are exactly those the photos were rendered from: Creek Waters 2 with its story home, no phone stand-off
  const pmo=!!(TW.pm&&TW.pm.on);
  const t=pmo?TWT[0]:twT(),o=pmo?TWT[1]:TWT[1-TW.ti],T=TW.T,y=twY(t,TW.floor)+.45,u=twUnit(pmo?'03':TW.unit);
  const at=(X,Z,h)=>twAt(t,X,Z,h);
  const ux=(u.r[0]+u.r[1])/2,uz=(u.r[2]+u.r[3])/2,face=u.r[3]>=11.99?1:-1;
  // eye positions: in the living room looking at the view, and at the tower's foot looking up
  const lay=twLayout(TW.unit),liv=lay.rooms.find(r=>r[0]==='living')||lay.rooms[0];
  const lx=liv[2]+(liv[3]-liv[2])*.72,lz=liv[4]+(liv[5]-liv[4])*.3;
  const eye=at(lx,lz,y+1.55);
  const vb=TW.unit==='03'?259:t.brg+(face>0?0:180);
  const look=eye.clone().add(new T.Vector3(Math.sin(vb*D2R)*40,-2.2,-Math.cos(vb*D2R)*40));
  const [se,sl]=t.street,street=at(se[0],se[1],1.7),stLook=at(sl[0],sl[1],sl[2]);
  const mid=twW(TWT[0].e,TWT[0].n,0).lerp(twW(TWT[1].e,TWT[1].n,0),.45);
  // the tower shot looks at the chosen home's side, swung clear of the other tower
  const fa=twFaceAz(t,u),ob=(Math.atan2(o.e-t.e,o.n-t.n)*R2D+360)%360;
  let az=fa+23;for(const c of [fa+23,fa-23,fa+50,fa-50,fa+80,fa-80])if(Math.abs(rel(c-ob))>42){az=c;break}
  // a phone held upright has less room between its bars: stand further back in the wide shots
  const ph=TW.phone&&innerWidth<innerHeight&&!pmo?1.3:1;
  return {
    project:{tg:mid.setY(92),az:100+(pmo?TWPH_DAZ[TW.pm.d]||0:0),el:15,dist:600*ph,fov:36},
    tower:{tg:twW(t.e,t.n,0).setY(Math.round((twY(t,t.floors)+8)*.53)),az:(az+360)%360,el:6,dist:400*ph,fov:34},
    floor:{tg:at(-4,1,y),az:t.brg+16,el:58,dist:94,fov:40},
    home:{tg:at(ux,uz,y),az:t.brg-6,el:54,dist:34,fov:42},
    view:{pos:eye,look,fov:58},
    street:{pos:street,look:stLook,fov:64},
    cone:(()=>{const v=twViewOf(t,TW.floor,TW.unit);return {tg:twW(v.e+Math.sin(fa*D2R)*550,v.n+Math.cos(fa*D2R)*550,0),az:(fa+180)%360,el:62,dist:2100*ph,fov:46}})()
  };
}
function twOrbitOf(S){
  if(!S.pos)return S;
  const v=S.pos.clone().sub(S.look),d=v.length();
  return {tg:S.look.clone(),az:(Math.atan2(v.x,-v.z)*R2D+360)%360,el:Math.asin(v.y/d)*R2D,dist:d,fov:S.fov,eye:true};
}
function twNow(){
  const c=TW.cam,tg=TW.ctl.target.clone(),v=c.position.clone().sub(tg),d=Math.max(.01,v.length());
  return {tg,az:(Math.atan2(v.x,-v.z)*R2D+360)%360,el:Math.asin(Math.max(-1,Math.min(1,v.y/d)))*R2D,dist:d,fov:c.fov};
}
function twPlace(o){
  const c=TW.cam,e=o.el*D2R,a=o.az*D2R;
  c.position.set(o.tg.x+o.dist*Math.cos(e)*Math.sin(a),o.tg.y+o.dist*Math.sin(e),o.tg.z-o.dist*Math.cos(e)*Math.cos(a));
  c.fov=o.fov;c.updateProjectionMatrix();c.lookAt(o.tg);TW.ctl.target.copy(o.tg);
}
const TWOPEN={floor:1,home:1};
function twShot(name,o={}){
  if(!TW.built)return;
  if(TW.pm&&TW.pm.on&&!o.ph){if(TWPH_SHOTS.includes(name)){twPhShot(name);return}twPhOff()}
  if(TW.mode==='build'&&!['project','tower','street'].includes(name))twMode('status');
  if(TW.pend&&name!=='project'&&name!=='tower')twSettle();
  const S=twStations()[name];if(!S)return;
  const to=twOrbitOf(S),from=o.from||twNow();
  // never a straight push-in: always some orbit and some crane in the move
  const dAz=((to.az-from.az+540)%360)-180,span=Math.abs(Math.log(to.dist/from.dist));
  const sweep=o.sweep??(Math.abs(dAz)<40?(dAz>=0?1:-1)*(24+10*Math.min(1,span)):0);
  const crane=o.crane??Math.min(26,7+10*span);
  const dur=o.dur??Math.max(2100,Math.min(4300,1900+700*span+6*Math.abs(dAz)));
  const l1=TWOPEN[name]?1:0;
  TW.tr={from,to,dAz,sweep,crane,dur,t0:performance.now(),k:0,l0:TW.lift,l1,name,v0:TW.vo||0,v1:twOffFor(name)};
  TW.shot=name;TW.ctl.enabled=false;TW.ctl.autoRotate=false;TW.user=false;
  twUI();
}
function twStep(now){
  const R=TW.tr;if(!R)return;
  const k=Math.min(1,(now-R.t0)/R.dur),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,s=Math.sin(Math.PI*k);R.k=k;
  const o={tg:R.from.tg.clone().lerp(R.to.tg,e),az:R.from.az+R.dAz*e+R.sweep*s,
    el:R.from.el+(R.to.el-R.from.el)*e+R.crane*s,dist:Math.exp(Math.log(R.from.dist)+(Math.log(R.to.dist)-Math.log(R.from.dist))*e),fov:R.from.fov+(R.to.fov-R.from.fov)*e};
  o.el=Math.max(-70,Math.min(86,o.el));
  twOffset(R.v0+(R.v1-R.v0)*e);
  twPlace(o);
  // the floors above lift first when the floor opens, and settle last when the camera goes inside
  if(!R.sun&&k>=.5){R.sun=1;twKeyAim(['floor','home','view'].includes(R.name)?'plate':'site')}
  const [a,b]=R.l1>R.l0?[0,.45]:[.62,1],q=Math.max(0,Math.min(1,(k-a)/(b-a)));
  TW.lift=R.l0+(R.l1-R.l0)*(q*q*(3-2*q));
  if(k>=1){
    TW.tr=null;TW.lift=R.l1;
    const ctl=TW.ctl;ctl.enabled=true;
    if(R.to.eye){const d=TW.cam.position.clone().sub(R.to.tg).normalize();ctl.target.copy(TW.cam.position).sub(d.multiplyScalar(.6));
      ctl.minDistance=ctl.maxDistance=.6;ctl.enablePan=false;ctl.minPolarAngle=25*D2R;ctl.maxPolarAngle=135*D2R}
    else{ctl.minDistance=R.to.dist*.35;ctl.maxDistance=R.to.dist*2.4;ctl.enablePan=true;ctl.minPolarAngle=0;ctl.maxPolarAngle=88*D2R}
    ctl.update();TW.idle=performance.now();twUI();
  }
}
function twAnim(now){
  const cur=twT();
  for(const t of TWT){
    // the stack above the open floor rises and fades away; a tower left behind settles and closes
    let L=TW.lift;
    if(t!==cur){
      // settles over 0.9 s by the clock, whatever the frame rate
      if(t.lift>0)t.lift=t.l0*(1-ease(Math.min(1,(now-t.t0)/900)));
      L=t.lift;
      if(L<=0&&t.open&&(!TW.tr||TW.tr.k>.7)){t.open=false;twTowerFill(t)}
    }
    t.up.position.y=L*L*46;
    const op=Math.max(0,1-L*1.25);for(const k in t.Mu)t.Mu[k].opacity=op;
    t.up.visible=op>.01;
    t.selBox.visible=t===cur&&(TW.shot==='tower'||TW.shot==='cone'||(TW.shot==='project'&&!TW.tr));
  }
  // once the old tower has closed, the open floor moves into the new one
  if(TW.pend&&!TWT.some(t=>t!==cur&&t.open))twSettle();
  if(TW.wash)for(const k in TW.wash){const w=TW.wash[k];w.visible=!!w.userData.on&&TW.shot==='floor'&&(!TW.tr||TW.tr.k>.6)}
  cur.selBox.material.opacity=.55+.45*Math.sin(now/260);
  if(TW.rl){const dim=TW.shot==='view'&&!TW.tr?.35:1;for(const Lr of TW.rl)if(Lr.userData.base)Lr.intensity+=(Lr.userData.base*dim-Lr.intensity)*.08}
  // Build: the timeline plays; the cranes slew slowly
  if(TW.bplay){const B=TW.bplay,k=Math.min(1,(now-B.t0)/B.dur);setT(B.a+(TWB1-B.a)*k);dirty=true;twBuildApply();if(k>=1){TW.bplay=null;twBuildP()}}
  if(TW.mode==='build'&&TW.cm)for(const id in TW.cm){const c=TW.cm[id];if(c.crane.visible)c.sl.rotation.y=c.yaw0+.55*Math.sin(now/5600+c.ph)}
  // in the project view, drift slowly when nobody is steering
  if(!TW.tr&&TW.shot==='project'&&!TW.user&&!(TW.pm&&TW.pm.on)&&now-TW.idle>2500){TW.ctl.autoRotate=true;TW.ctl.autoRotateSpeed=.32}
}

// ---- graphic layers: every window coloured by price, direct sun or view; the sun moves; a home's view is drawn ----
const TWMODES=[['status','Status'],['price','Price'],['sun','Sun'],['view','View'],['build','Build']];
// one hue per layer, dark for low and light for high: the glass is dark, so the best homes stand out
const TWRAMP={price:['#6e2a0d','#ad4618','#f47230','#f9a46e','#fde0cc'],sun:['#5f4300','#a07000','#f2a600','#ffd25c','#fff3c4'],view:['#003f35','#00775f','#00b894','#6fdcc0','#d2f6ec']};
function twRampC(m,v){
  const T=TW.T;TW.rc=TW.rc||{};TW.cT=TW.cT||new T.Color();
  const S=TW.rc[m]||(TW.rc[m]=TWRAMP[m].map(h=>new T.Color(h)));
  v=Math.max(0,Math.min(1,v||0))*(S.length-1);const i=Math.min(S.length-2,Math.floor(v));
  return TW.cT.copy(S[i]).lerp(S[i+1],v-i);
}
function twPriceRange(){
  if(TW.pr)return TW.pr;let lo=1e9,hi=0;
  for(const t of TWT)for(let k=1;k<=t.floors;k++)for(const u of TWU){const f=twPrice(t,k,u).ft;lo=Math.min(lo,f);hi=Math.max(hi,f)}
  return TW.pr={lo,hi};
}
// a home's value in the active layer, as 0..1 for colour and in words for tags
function twLayerN(t,k,no){
  const m=TW.mode;
  if(m==='price'){const R=twPriceRange();return (twPrice(t,k,twUnit(no)).ft-R.lo)/(R.hi-R.lo)}
  if(m==='sun'){const D=twSunDayOf();return twSunH(t,k,no)/((D.set-D.rise)/60)}
  if(m==='view')return twViewOf(t,k,no).score/10;
  return 0;
}
function twLayerTxt(t,k,no,short){
  const m=TW.mode,u=twUnit(no);
  if(m==='price'){const pr=twPrice(t,k,u);return short?`AED ${pr.ft.toLocaleString('en-US')}/ft²`:`AED ${pr.ft.toLocaleString('en-US')}/ft² · ${fmAED(pr.aed)}`}
  if(m==='sun'){const h=twSunH(t,k,no).toFixed(1);return short?`${h} h sun`:`${h} h direct sun · ${twSunLbl()}`}
  if(m==='view'){const v=twViewOf(t,k,no);return short?`View ${v.score.toFixed(1)}`:`View ${v.score.toFixed(1)} · ${v.open.length*2}° open${v.burj?' · Burj in view':''}`}
  const st=twStatus(t,k,no);return short?`${u.type} · ${st==='sold'?'Sold':st==='resale'?'Resale':'Available'}`:`${u.type} · ${TWST[st]}`;
}
// the middle of a home's glass, on the plate's 46 × 24 m drawing
function twGlassXZ(u){const [x0,x1,z0,z1]=u.r;let x=(x0+x1)/2,z=(z0+z1)/2;if(z1>=11.99)z=12;else if(z0<=-11.99)z=-12;if(x0<=-22.99)x=-23;else if(x1>=22.99)x=23;return [x,z]}
const twBrg=(e,n,E,N)=>(Math.atan2(E-e,N-n)*R2D+360)%360;
// does a ray from (e,n,h), toward bearing az and rising at el degrees, pass through tower o?
function twHitTower(o,e,n,h,az,el){
  const [X,Z]=twLocal(o,e,n),a=(az-o.brg)*D2R,dx=-Math.sin(a),dz=Math.cos(a),hx=o.len/2+.5,hz=o.dep/2+.5;
  let t0=0,t1=1e9;
  for(const [p,d,hw] of [[X,dx,hx],[Z,dz,hz]]){
    if(Math.abs(d)<1e-9){if(Math.abs(p)>hw)return false;continue}
    let a1=(-hw-p)/d,a2=(hw-p)/d;if(a1>a2)[a1,a2]=[a2,a1];t0=Math.max(t0,a1);t1=Math.min(t1,a2);if(t0>t1)return false;
  }
  return h+t0*Math.tan(el*D2R)<twY(o,o.floors)+o.ftf+8.5;
}
// runs of bearings (2° steps) as arcs, joined across north
function twArcs(L){
  if(!L.length)return [];const r=[];let a=L[0],p=L[0];
  for(let i=1;i<L.length;i++){if(L[i]-p>2){r.push([a,p+2]);a=L[i]}p=L[i]}r.push([a,p+2]);
  if(r.length>1&&r[0][0]===0&&r[r.length-1][1]===360){const z=r.pop();r[0][0]=z[0]-360}
  return r;
}
const twArcTxt=A=>A.map(([a,b])=>`${(a+360)%360}°–${b%360}°`).join(', ');

// -- sun: the real sun over Dubai on a chosen day; hours of direct sun on every home's glass --
const TWSUND={jun:[6,21],dec:[12,21]};
const twSunLbl=()=>TW.sun&&TW.sun.pre==='jun'?'21 Jun':TW.sun&&TW.sun.pre==='dec'?'21 Dec':'today';
function twSunDayOf(pre){pre=pre||(TW.sun?TW.sun.pre:'today');const n=dxbNow();if(pre==='today')return dayOf(n.y,n.m,n.d);const [m,d]=TWSUND[pre];return dayOf(n.y,m,d)}
function twSunTable(D){
  D=D||twSunDayOf();TW.sunTs=TW.sunTs||{};if(TW.sunTs[D.key])return TW.sunTs[D.key];
  const H={};
  for(const t of TWT){const o=TWT.find(x=>x!==t);
    for(const u of TWU){const fz=twFacing(t,u),[gx,gz]=twGlassXZ(u),[e,n]=twWorld(t,gx*t.len/46,gz*t.dep/24);
      const pts=D.path.filter(p=>p.el>2&&fz.some(f=>Math.abs(rel(p.az-f))<85));
      for(let k=1;k<=t.floors;k++){const h=twY(t,k)+1.5;let c=0;for(const p of pts)if(!twHitTower(o,e,n,h,p.az,p.el))c++;H[t.id+k+u.no]=c/6}}}
  return TW.sunTs[D.key]=H;
}
const twSunH=(t,k,no,D)=>twSunTable(D)[t.id+k+no]||0;
function twSunInit(){if(!TW.sun){const n=dxbNow();TW.sun={pre:'today',min:Math.round(n.min/5)*5}}}
function twSunLight(el){const f=Math.max(0,Math.min(1,(el-3)/28)),k=TW.key;k.intensity=1+1.35*f;k.color.setRGB(1,.55+.32*f,.28+.42*f)}
// put the sun where it is at the chosen minute; the sky follows once the slider rests
function twSunApply(skyNow){
  const D=twSunDayOf(),lo=Math.ceil((D.rise+25)/5)*5,hi=Math.floor((D.set-25)/5)*5;
  TW.sun.min=Math.max(lo,Math.min(hi,TW.sun.min));
  const p=D.at(TW.sun.min),az=p.az*D2R,el=Math.max(3,p.el)*D2R;
  TW.sunDir=[Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)];
  twSunLight(p.el);twKeyAim();
  clearTimeout(TW.skyT);if(skyNow)twSky(TW.sunDir);else TW.skyT=setTimeout(()=>{if(TW.mode==='sun')twSky(TW.sunDir)},220);
  const P=$('#twSunP');if(!P)return;
  if(!P.dataset.key||P.dataset.key!==D.key+TW.sun.pre){
    P.dataset.key=D.key+TW.sun.pre;
    P.innerHTML=`<div class="dd">${[['jun','21 Jun'],['today','Today'],['dec','21 Dec']].map(([k,l])=>`<button type="button" data-twsd="${k}" aria-pressed="${TW.sun.pre===k}">${l}</button>`).join('')}</div>
      <input id="twSunR" type="range" min="${lo}" max="${hi}" step="5" value="${TW.sun.min}" aria-label="Time of day">
      <p id="twSunTx"></p>`;
  }
  $('#twSunTx').innerHTML=`<b>${fmT(TW.sun.min)}</b> · sun at ${Math.round(p.az)}° and ${Math.round(p.el)}° high · rises ${fmT(D.rise)}, sets ${fmT(D.set)}`;
}
function twSunReset(){clearTimeout(TW.skyT);TW.sunDir=null;if(!TW.key)return;TW.key.intensity=2.35;TW.key.color.setHex(0xfff0da);twKeyAim();twSky()}

// -- view: open bearings within 60° of each glass wall, minus the other tower where it stands taller --
function twViewOf(t,k,no){
  const key=t.id+k+no;if(TW.vc[key])return TW.vc[key];
  const u=twUnit(no),o=TWT.find(x=>x!==t),fz=twFacing(t,u),[gx,gz]=twGlassXZ(u),[e,n]=twWorld(t,gx*t.len/46,gz*t.dep/24),h=twY(t,k)+1.5;
  const open=[],blk=[];
  for(let b=0;b<360;b+=2){if(!fz.some(f=>Math.abs(rel(b-f))<=60))continue;(twHitTower(o,e,n,h,b,0)?blk:open).push(b)}
  const near=(b,w)=>open.some(x=>Math.abs(rel(x-b))<=w);
  const burj=near(twBrg(e,n,-7467,-1405),2),creek=open.some(b=>b>=232&&b<=308),canal=near(54,30);
  const score=Math.min(10,open.length*2/240*4+(burj?3:0)+(creek?1.2:0)+(canal?.7:0)+k/t.floors*1.6);
  return TW.vc[key]={open,blk,burj,creek,canal,score:Math.round(score*10)/10,e,n,h};
}
// the cone: a sheet at the home's height fanning out across the city, fading with distance
function twCone(){
  const T=TW.T;
  if(TW.cone){TW.scene.remove(TW.cone);TW.cone.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}TW.cone=null;
  const L=TW.labs.find(q=>q.id==='cone');
  if(TW.mode!=='view'){return}
  const t=twT(),v=twViewOf(t,TW.floor,TW.unit),g=new T.Group(),y=v.h;
  const pt=(b,r)=>[v.e+Math.sin(b*D2R)*r,y,-(v.n+Math.cos(b*D2R)*r)];
  const fan=(arcs,col,a0,R1,R2)=>{
    const pos=[],cols=[],c=new T.Color(col),A=[v.e,y,-v.n];
    const C=a=>cols.push(c.r,c.g,c.b,a);
    for(const [b0,b1] of arcs){const n=Math.max(2,Math.round((b1-b0)/2));
      for(let i=0;i<n;i++){const a=b0+(b1-b0)*i/n,b=b0+(b1-b0)*(i+1)/n,p1=pt(a,R1),q1=pt(b,R1),p2=pt(a,R2),q2=pt(b,R2);
        pos.push(...A,...p1,...q1);C(a0);C(a0*.55);C(a0*.55);
        pos.push(...p1,...p2,...q2);C(a0*.55);C(0);C(0);
        pos.push(...p1,...q2,...q1);C(a0*.55);C(0);C(a0*.55)}}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,4));
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));m.renderOrder=3;return m};
  const wide=A=>A.filter(([a,b])=>b-a>=6),open=wide(twArcs(v.open)),blk=wide(twArcs(v.blk));
  if(open.length)g.add(fan(open,'#00b894',.34,650,4500));
  if(blk.length)g.add(fan(blk,'#3d4650',.6,110,380));
  const rib=new T.MeshBasicMaterial({color:'#00b894',transparent:true,opacity:.85,depthWrite:false,side:T.DoubleSide});
  for(const [b0,b1] of open)for(const b of [b0,b1]){const r=new T.Mesh(new T.PlaneGeometry(7,3400),rib);r.rotation.order='YXZ';r.rotation.set(-Math.PI/2,-b*D2R,0);
    const [x,,z]=pt(b,1700);r.position.set(x,y+.5,z);r.renderOrder=4;g.add(r)}
  const bb=twBrg(v.e,v.n,-7467,-1405),sl=new T.Mesh(new T.PlaneGeometry(10,7600),new T.MeshBasicMaterial({color:v.burj?'#d2f6ec':'#8a929c',transparent:true,opacity:v.burj?.9:.5,depthWrite:false,side:T.DoubleSide}));
  sl.rotation.order='YXZ';sl.rotation.set(-Math.PI/2,-bb*D2R,0);{const [x,,z]=pt(bb,3800);sl.position.set(x,y+1,z)}sl.renderOrder=5;g.add(sl);
  TW.scene.add(g);TW.cone=g;
  const LB=TW.labs.find(q=>q.id==='coneb');
  if(LB){LB.P.copy(twW(v.e+Math.sin(bb*D2R)*1400,v.n+Math.cos(bb*D2R)*1400,y+14));LB.in.innerHTML=`<b>TO BURJ KHALIFA</b><i>7.6 km · ${v.burj?'in view':'not in view'}</i>`}
  if(L){L.P.copy(twW(v.e,v.n,y+16));L.in.innerHTML=`<b>${t.short} · ${twNo(TW.floor,TW.unit)} SEES</b><i>${v.open.length*2}° open · view ${v.score.toFixed(1)} / 10 · Burj ${v.burj?'in view':'hidden'}</i>`}
}
// switch layer: recolour both towers, move the sun, draw or clear the cone
function twMode(m){
  if(m!=='status'&&m!=='build'&&!TWRAMP[m])return;
  if(TW.pm&&TW.pm.on){twPhOff();if(m==='build'){twUI();return}}
  const was=TW.mode;if(m===was&&m!=='view')return;TW.mode=m;
  if(m==='sun'){twSunInit();twSunApply(true)}else if(was==='sun')twSunReset();
  if(was==='build')twBuildOff();
  for(const t of TWT)twTowerFill(t);
  twWash();twCone();twLabelsPlace();
  if(m==='build'){twBuildOn();twUI();twShot('project',{dur:3200});return}
  twUI();
  if(m==='view')twShot('cone',{dur:3400});
}
// ---- Build: the time rail drives both towers, from the empty plot to handover ----
// Both towers swap to their construction model and the plot to its building site until handover. The time is the
// lens's own (S.t): what is set here is where the map's time rail stands when the 3D world closes.
const TWB0=2023.3,TWB1=2028.3;
function twBuildOn(){
  if(!TW.cm){TW.cm={};TW.wk={};for(const t of TWT){TW.cm[t.id]=twCMBuild(t,TW.M,TW.scene);TW.wk[t.id]=twWorksBuild(t,TW.M,TW.scene)}}
  for(const t of TWT){t.g.visible=false;TW.cm[t.id].g.visible=true}
  twBuildApply(true);
}
function twBuildOff(){
  TW.bplay=null;
  for(const t of TWT){t.g.visible=true;if(t.siteG)t.siteG.visible=true;if(TW.cm){TW.cm[t.id].g.visible=false;TW.wk[t.id].g.visible=false}}
}
function twBuildApply(force){
  if(!TW.cm||TW.mode!=='build')return;
  for(const t of TWT){
    const st=towerBuild(t.id,S.t);
    if(force)TW.cm[t.id].key='';
    twCMApply(TW.cm[t.id],st);twWorksApply(TW.wk[t.id],st);
    if(t.siteG)t.siteG.visible=st.p>=1;
  }
  twBuildP();
}
// a tower's state in words: "82% · topped out · glass to L51 · crane on top"
function twBuildTxt(t){
  const st=towerBuild(t.id,S.t),[nF,nG]=twBuildN(t,st),dm=t.id==='cw1'?' <i>demo</i>':'';
  if(st.p<=0)return `<b>${t.short}</b> ${S.t<LAUNCH?'not launched':'not started'}${dm}`;
  if(st.done)return `<b>${t.short}</b> handed over${dm}`;
  const pr=Math.round(st.p*100)+'%',fr=nF>=t.floors?'topped out':`frame at L${nF}`,gl=nG>=t.floors?'glass closed':nG>0?`glass to L${nG}`:'no glass yet';
  return `<b>${t.short}</b> ${pr} · ${fr} · ${gl}${st.crane?' · crane on top':st.crown?' · crown on':''}${dm}`;
}
function twBuildP(){
  const P=$('#twBuildP');if(!P)return;
  if(!P.dataset.on){
    P.dataset.on='1';
    P.innerHTML=`<div class="lg"><span class="bg"></span>Glass<span class="bf"></span>Frame<span class="bc"></span>Crane<span class="bo"></span>Finished</div><div class="bt"><button type="button" id="twBPlay" aria-label="Play the build">▶</button><input id="twBR" type="range" min="${TWB0}" max="${TWB1}" step=".01" aria-label="Time"></div>
      <div class="yr">${[2024,2025,2026,2027,2028].map(y=>`<span style="left:${((y-TWB0)/(TWB1-TWB0)*100).toFixed(1)}%">${y}</span>`).join('')}</div><p id="twBTx"></p>`;
  }
  const r=$('#twBR');if(document.activeElement!==r||TW.bplay)r.value=Math.max(TWB0,Math.min(TWB1,S.t));
  $('#twBPlay').textContent=TW.bplay?'❚❚':'▶';$('#twBPlay').setAttribute('aria-label',TW.bplay?'Pause':'Play the build');
  $('#twBTx').innerHTML=`<em>${fmY(S.t)}${S.t>NOWT+.02?' · forecast':''}</em>${twBuildTxt(TWT[0])}<br>${twBuildTxt(TWT[1])}`;
}
function twBuildPlay(){
  if(TW.bplay){TW.bplay=null;twBuildP();return}
  const a=S.t>=TWB1-.05||S.t<TWB0?TWB0:S.t;TW.bplay={a,t0:performance.now(),dur:Math.max(1500,(TWB1-a)/(TWB1-TWB0)*14000)};twBuildP();
}
// ---- Photo: AI renders of this 3D world, from the same cameras, laid exactly over it ----
// Each photo was rendered (GPT Image 2.6) from a clean frame of the Build layer at a fixed date and camera, so it lines
// up with the model. In photo mode the camera sits on that station, the photo fills the frame and the hidden model stays
// live: floors glow on the photo under the pointer, a tap selects one, the chosen home lights up. Drag sideways to wipe
// between the 3D model and the render. The renders are illustrations of the demo model, not photographs.
const TWPH_CDN='https://d2ol7oe51mr4n9.cloudfront.net/user_39wvlc1C5jE8VjNzGYnopx5vE1b/';
const TWPH_ID={project_2025:'38e3c38c-c24b-4c1e-b5b1-d1c733e03573',project_now:'c8634292-a17c-411d-a6f0-ceb5159550b1',project_done:'2cb67166-f1d9-4321-a177-2510414772da',
  tower_2025:'10a530cc-374f-4c83-823a-6e2fc067fe26',tower_now:'9a0b17e1-57f4-45e4-a340-53339bb3be38',tower_done:'4707e5dc-00f7-4083-8d40-73842a15ee9c',
  street_2025:'a1d5f588-e5de-4677-869e-7abd77a36b67',street_now:'6e6487e8-2633-4656-84e8-ee78bc364523',street_done:'5a7df008-c0ff-4744-8a76-1c4248ce0202'};
const TWPH_D=[['2025','Jan 2025',2025],['now','Nov 2026',2026.914],['done','Handover',2028.2]];
// the film: AI clips (Seedance 2.5) made from these photos. A time-lapse keeps its photos' camera and runs Jan 2025 to handover
// (now: how far into it Nov 2026 sits); a move starts on the Nov 2026 photo and flies, then lands on a station photo.
const TWFILM={
  project:{tl:{id:'c07e372e-434a-4e0b-8f0f-22f69efaab90',now:.5},mv:{id:'58158aed-06d4-40f0-a4ce-fe2b6ead7311',l:'Fly in',land:'tower'}},
  tower:{tl:{id:'6b788caa-ccaf-466b-9518-66325bdeead5',now:.62}},
  street:{tl:{id:'815f9c46-c1e7-495b-baa3-4a1edfe99c6d',now:.5},mv:{id:'f35ed3ae-87bb-44a7-a319-5d3654b149be',l:'Rise',land:'street'}}};
const TWPH_SHOTS=['project','tower','street'];
const TWPH_OC={tower:211};              // the view offset when the frame was taken (1920 px wide: room for the intel panel)
const TWPH_DAZ={};                       // per-date nudge of the wide shot's camera (degrees), if a frame was taken off its station
const twPhNear=t=>TWPH_D.reduce((b,d)=>Math.abs(d[2]-t)<Math.abs(b[2]-t)?d:b,TWPH_D[0]);
function twPhTex(shot,d){
  const pm=TW.pm,k=shot+'_'+d;if(pm.tex[k])return pm.tex[k];
  const T=TW.T,tex=new T.TextureLoader().load(TWPH_CDN+TWPH_ID[k]+'.jpg',()=>{tex.ok=true},undefined,()=>{tex.err=true;(window.__lensErr=window.__lensErr||[]).push('photo '+k)});
  tex.colorSpace=T.SRGBColorSpace;pm.tex[k]=tex;return tex;
}
function twPhInit(){
  const T=TW.T,pm={on:false,tex:{},xd:0,k:1,ta:null,tb:null,hov:null,dn:null,drag:false,pend:false,anim:null,fade:0};
  // the photo: a full-frame quad drawn only in the photo pass (layer 4), cross-fading between two dates
  // video frames arrive sRGB-encoded (three.js keeps video in a linear format), so the shader decodes them; photos decode in hardware
  const qm=new T.ShaderMaterial({uniforms:{ta:{value:null},tb:{value:null},k:{value:1},r:{value:new T.Vector4(1,1,0,0)},va:{value:0},vb:{value:0}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D ta,tb;uniform float k,va,vb;uniform vec4 r;varying vec2 vUv;vec3 s2l(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}void main(){vec2 p=vUv*r.xy+r.zw;vec4 a=texture2D(ta,p),b=texture2D(tb,p);if(va>.5)a.rgb=s2l(a.rgb);if(vb>.5)b.rgb=s2l(b.rgb);gl_FragColor=mix(a,b,k);\n#include <colorspace_fragment>\n}',
    depthTest:false,depthWrite:false,toneMapped:false});
  const q=new T.Mesh(new T.PlaneGeometry(2,2),qm);q.frustumCulled=false;q.renderOrder=-1e6;q.layers.set(4);TW.scene.add(q);pm.q=q;
  // the live layer over it: glowing floor bands and the chosen home (layer 2, also over the 3D); each tower and podium hides what is
  // behind it on the photo (layer 5, depth only, photo pass only)
  const g=new T.Group();g.visible=false;TW.scene.add(g);pm.g=g;pm.tw={};
  const occ=new T.MeshBasicMaterial({colorWrite:false});
  const fill=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,fog:false});
  const line=c=>new T.LineBasicMaterial({color:c,transparent:true,opacity:.95,depthWrite:false,fog:false});
  const lay=(o,n)=>{o.traverse(x=>x.layers.set(n));return o};
  // a floor band: the slab's own box, and two soft halos around it so it reads as light on the photo
  const band=(t,c,o,inf)=>{
    const b=new T.Group(),geo=new T.BoxGeometry(t.len+inf,t.ftf+.5,t.dep+inf),f=new T.Mesh(geo,fill(c,o));
    const h1=new T.Mesh(new T.BoxGeometry(t.len+inf+2.4,t.ftf+2.6,t.dep+inf+2.4),fill(c,o*.45)),h2=new T.Mesh(new T.BoxGeometry(t.len+inf+5.5,t.ftf+5.5,t.dep+inf+5.5),fill(c,o*.16));
    const e=new T.LineSegments(new T.EdgesGeometry(geo),line(c));f.renderOrder=h1.renderOrder=h2.renderOrder=e.renderOrder=10;b.add(h2,h1,f,e);b.visible=false;return lay(b,2);
  };
  for(const t of TWT){
    const tg=new T.Group();tg.position.copy(twW(t.e,t.n,0));tg.rotation.y=(180-t.brg)*D2R;g.add(tg);
    const P=t.id==='cw2'?[105,16,60,22.5,-16]:[70,14,48,6,-6];
    const to=lay(new T.Mesh(new T.BoxGeometry(t.len,1,t.dep),occ),5),po=lay(new T.Mesh(new T.BoxGeometry(P[0],1,P[2]),occ),5);
    to.renderOrder=po.renderOrder=-10;po.position.set(P[3],.5,P[4]);tg.add(to,po);
    const top=twY(t,t.floors)+t.ftf+6,pick=new T.Mesh(new T.BoxGeometry(t.len+.8,top,t.dep+.8),new T.MeshBasicMaterial());pick.position.y=top/2;pick.layers.set(3);tg.add(pick);
    const hov=band(t,0xdff6ff,.26,.8),sel=band(t,0xffc94d,.5,1),home=new T.Group();
    tg.add(hov,sel,home);
    pm.tw[t.id]={t,tg,to,po,P,pick,hov,sel,home};
  }
  pm.homeMat=[fill(0xfff1c4,.55),line(0xffffff)];
  TW.pm=pm;
}
// the occluders follow the build on the photo's date
function twPhOcc(){
  const pm=TW.pm;
  for(const id in pm.tw){const o=pm.tw[id],t=o.t,st=towerBuild(t.id,S.t),[nF]=twBuildN(t,st);
    const h=st.done||st.crown?twY(t,t.floors)+t.ftf+4:nF>0?twY(t,nF)+t.ftf:.1;o.to.scale.y=h;o.to.position.y=h/2;
    const ph=Math.max(.1,o.P[1]*Math.max(0,Math.min(1,(st.p-.02)/.16)));o.po.scale.y=ph;o.po.position.y=ph/2}
}
function twPhBand(b,t,k){if(!k){b.visible=false;return}b.visible=true;b.position.y=twY(t,k)+t.ftf/2}
// the selected floor in gold, and the chosen home on it brighter still
function twPhSel(){
  const pm=TW.pm,t=twT();
  for(const id in pm.tw){const o=pm.tw[id];twPhBand(o.sel,o.t,o.t===t?TW.floor:0);o.home.clear()}
  const o=pm.tw[t.id],u=twUnit(TW.unit),T=TW.T;if(!o||!u)return;
  const [x0,x1,z0,z1]=u.r,sx=t.len/46,sz=t.dep/24,w=(x1-x0)*sx+1.4,d=(z1-z0)*sz+1.4,geo=new T.BoxGeometry(w,t.ftf+.4,d);
  const m=new T.Mesh(geo,pm.homeMat[0]),e=new T.LineSegments(new T.EdgesGeometry(geo),pm.homeMat[1]);m.renderOrder=e.renderOrder=11;
  for(const x of [m,e]){x.position.set((x0+x1)/2*sx,twY(t,TW.floor)+t.ftf/2,(z0+z1)/2*sz);x.layers.set(2);o.home.add(x)}
}
function twPhOn(){
  if(!TW.built)return;
  if(!TW.pm)twPhInit();
  const pm=TW.pm,shot=TWPH_SHOTS.includes(TW.shot)?TW.shot:'project',d=twPhNear(S.t);
  TW.bplay=null;
  if(TW.mode!=='build'){const was=TW.mode;TW.mode='build';if(was==='sun')twSunReset();for(const t of TWT)twTowerFill(t);twWash();twCone();twLabelsPlace();twBuildOn()}
  // the photos were taken from Creek Waters 2 with its story home chosen
  if(TW.ti!==0||TW.unit!=='03'){const old=twT();old.k=TW.floor;old.u=TW.unit;TW.ti=0;const t=twT();TW.floor=t.home[0];TW.unit=t.home[1];TW.pend=true;twSettle();twSelBox(t)}
  pm.on=true;pm.shot=shot;pm.d=d[0];pm.pend=true;pm.xd=innerWidth;pm.anim=null;pm.k=1;pm.hov=null;pm.drag=false;
  setT(d[2]);dirty=true;twBuildApply(true);twPhOcc();twPhSel();
  for(const k in pm.tex)if(!k.startsWith(shot+'_')){pm.tex[k].dispose();delete pm.tex[k]}
  pm.ta=pm.tb=twPhTex(shot,d[0]);for(const x of TWPH_D)twPhTex(shot,x[0]);twFilmPre(shot);
  pm.g.visible=true;$('#twin').classList.add('pm');
  twShot(shot,{dur:1500,sweep:0,crane:0,ph:1});
  twUI();
}
function twPhOff(){
  const pm=TW.pm;if(!pm||!pm.on)return;
  twFilmStop(true);
  pm.on=false;pm.g.visible=false;pm.hov=null;pm.anim=null;
  $('#twin').classList.remove('pm');$('#twWipe').hidden=true;twTip(null,null);
  if(!TW.tr)TW.ctl.enabled=true;
  twUI();
}
// another station or date while the photo is up
function twPhShot(name){
  const pm=TW.pm;if(name===pm.shot&&!TW.tr)return;
  twFilmStop(true);
  for(const k in pm.tex)if(!k.startsWith(name+'_')){pm.tex[k].dispose();delete pm.tex[k]}
  pm.shot=name;pm.ta=pm.tb=twPhTex(name,pm.d);for(const x of TWPH_D)twPhTex(name,x[0]);twFilmPre(name);pm.pend=true;pm.xd=innerWidth;pm.k=1;pm.hov=null;
  twShot(name,{ph:1});twUI();
}
function twPhDate(id){
  const pm=TW.pm,d=TWPH_D.find(x=>x[0]===id);if(!pm||!pm.on||!d||id===pm.d)return;
  twFilmStop();
  const F=TWFILM[pm.shot]&&TWFILM[pm.shot].tl,from=TWPH_D.findIndex(x=>x[0]===pm.d),to=TWPH_D.findIndex(x=>x[0]===id);
  if(F&&to>from&&!pm.pend){twFilmTL(F,from,to);return}
  pm.d=id;setT(d[2]);dirty=true;twBuildApply(true);twPhOcc();
  pm.ta=pm.k>=.5?pm.tb:pm.ta;pm.tb=twPhTex(pm.shot,id);pm.k=0;pm.fade=performance.now();
  if(TWPH_DAZ[id])twShot(pm.shot,{dur:650,sweep:0,crane:0,ph:1});
  twUI();
}
// ---- the film in Photo mode: a clip plays on the photo's own frame, then hands back to a photo ----
function twFilmTex(id){
  const pm=TW.pm;pm.vid=pm.vid||{};if(pm.vid[id])return pm.vid[id];
  const T=TW.T,v=document.createElement('video');v.crossOrigin='anonymous';v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';
  v.src=TWPH_CDN+id+'.mp4';
  const tex=new T.VideoTexture(v);tex.colorSpace=T.SRGBColorSpace;tex.v=v;
  v.addEventListener('loadeddata',()=>{tex.ok=true});v.addEventListener('error',()=>{tex.err=true;(window.__lensErr=window.__lensErr||[]).push('film '+id)});
  pm.vid[id]=tex;return tex;
}
function twFilmPre(shot){const F=TWFILM[shot]||{};for(const k of ['tl','mv'])if(F[k])twFilmTex(F[k].id)}
function twFilmStop(land){
  const pm=TW.pm;if(!pm||!pm.film)return;
  const f=pm.film;pm.film=null;try{f.tex.v.pause()}catch(e){}
  $('#twin').classList.remove('pmf');pm.g.visible=pm.on;
  if(land)return;
  // cut short: settle on the target's photo straight away
  if(f.kind==='tl'){const d=TWPH_D[f.to];pm.d=d[0];setT(d[2]);dirty=true;twBuildApply(true);twPhOcc();pm.ta=pm.tb=twPhTex(pm.shot,d[0]);pm.k=1}
  else{pm.ta=pm.tb=twPhTex(pm.shot,pm.d);pm.k=1}
  twUI();
}
// a time-lapse between two dates on this station: the 3D model and the floor bands build along with it
function twFilmTL(F,from,to){
  const pm=TW.pm,tex=twFilmTex(F.id),v=tex.v,dur=v.duration||5,at=i=>i===0?0:i===1?F.now*dur:dur;
  if(tex.err){pm.d=TWPH_D[to][0];setT(TWPH_D[to][2]);dirty=true;twBuildApply(true);twPhOcc();pm.ta=pm.tb;pm.tb=twPhTex(pm.shot,pm.d);pm.k=0;pm.fade=performance.now();twUI();return}
  pm.film={kind:'tl',tex,from,to,a:at(from),b:at(to),t0:TWPH_D[from][2],t1:TWPH_D[to][2],last:0,started:false,w0:performance.now()};
  pm.d=TWPH_D[to][0];
  try{v.currentTime=pm.film.a}catch(e){}
  const p=v.play();if(p&&p.catch)p.catch(()=>{twFilmStop()});
  twUI();
}
// a camera move from the Nov 2026 photo: labels and bands step aside while the camera flies, then it lands on a station
function twFilmMove(){
  const pm=TW.pm,F=TWFILM[pm.shot]&&TWFILM[pm.shot].mv;if(!F)return;
  twFilmStop();
  if(pm.d!=='now'){const d=TWPH_D[1];pm.d='now';setT(d[2]);dirty=true;twBuildApply(true);twPhOcc();pm.ta=pm.tb=twPhTex(pm.shot,'now');pm.k=1}
  const tex=twFilmTex(F.id),v=tex.v;if(tex.err)return;
  pm.film={kind:'mv',tex,F,a:0,b:0,started:false,w0:performance.now()};pm.xd=0;pm.anim=null;
  for(const id in pm.tw)twPhBand(pm.tw[id].hov,pm.tw[id].t,0);twTip(null,null);
  try{v.currentTime=0}catch(e){}
  const p=v.play();if(p&&p.catch)p.catch(()=>{twFilmStop()});
  twUI();
}
// each frame while a clip runs
function twFilmStep(now){
  const pm=TW.pm,f=pm.film;if(!f)return;
  const v=f.tex.v,dur=v.duration||5;
  if(!f.started){
    if(now-f.w0>6000){twFilmStop();return}
    if(v.readyState>=1&&f.a>0&&v.currentTime<f.a-.25&&!v.seeking){try{v.currentTime=f.a}catch(e){}}
    if(!f.tex.ok||v.readyState<2||v.paused&&v.currentTime<=f.a)return;f.started=true;
    // the clip takes over the frame: from the photo when it starts where the photo is, else a quick dissolve
    pm.ta=pm.k>=.5?pm.tb:pm.ta;pm.tb=f.tex;pm.k=f.kind==='tl'&&f.from===0||f.kind==='mv'?1:0;pm.fade=now;
    if(f.kind==='mv'){$('#twin').classList.add('pmf');pm.g.visible=false}
  }
  const b=f.kind==='tl'?f.b:dur;
  if(f.kind==='tl'){
    const q=Math.max(0,Math.min(1,(v.currentTime-f.a)/Math.max(.01,b-f.a)));
    if(now-f.last>90){f.last=now;setT(f.t0+(f.t1-f.t0)*q);dirty=true;twBuildApply();twPhOcc();twBuildP()}
  }
  if(v.currentTime>=b-.04||v.ended){
    try{v.pause()}catch(e){}
    pm.film=null;$('#twin').classList.remove('pmf');pm.g.visible=true;
    if(f.kind==='tl'){const d=TWPH_D[f.to];setT(d[2]);dirty=true;twBuildApply(true);twPhOcc();pm.ta=f.tex;pm.tb=twPhTex(pm.shot,d[0]);pm.k=0;pm.fade=now;twUI()}
    else{
      // landed: the fly-in brings you to the tower station, the rise settles back on the street
      pm.ta=f.tex;pm.k=0;pm.fade=now;
      if(f.F.land&&f.F.land!==pm.shot){const n=f.F.land;for(const k in pm.tex)if(!k.startsWith(n+'_')&&!k.startsWith(pm.shot+'_')){pm.tex[k].dispose();delete pm.tex[k]}
        pm.shot=n;pm.tb=twPhTex(n,pm.d);for(const x of TWPH_D)twPhTex(n,x[0]);twShot(n,{dur:10,sweep:0,crane:0,ph:1})}
      else pm.tb=twPhTex(pm.shot,pm.d);
      twUI();
    }
  }
}
// which floor of which tower is under the pointer: the ray against each tower's full height
function twPhPick(e){
  const pm=TW.pm,ray=twRay(e);ray.layers.set(3);
  const objs=Object.values(pm.tw).map(o=>o.pick),h=ray.intersectObjects(objs,false)[0];if(!h)return null;
  const o=Object.values(pm.tw).find(x=>x.pick===h.object),p=o.tg.worldToLocal(h.point.clone()),t=o.t;
  const k=Math.floor((p.y-TWG0)/t.ftf)+1;if(k<1||k>t.floors)return null;
  return {t,k};
}
function twPhTip(e,h){
  if(!h){twTip(null,null);return}
  let el=$('#twTip');if(!el){el=document.createElement('div');el.id='twTip';el.className='gl';$('#twin').appendChild(el)}
  const t=h.t,k=h.k,st=towerBuild(t.id,S.t),[nF,nG]=twBuildN(t,st),sts=TWU.map(U=>twStatus(t,k,U.no));
  const av=sts.filter(x=>x==='avail').length,rs=sts.filter(x=>x==='resale').length,fts=TWU.map(U=>twPrice(t,k,U).ft);
  const lo=Math.min(...fts).toLocaleString('en-US'),hi=Math.max(...fts).toLocaleString('en-US'),d=TWPH_D.find(x=>x[0]===TW.pm.d)[1];
  const now=st.done?'Handed over':k>nF?`Not built yet in ${d} · frame at L${nF}`:k>nG?`Concrete frame in ${d}, no glass yet`:`Glass on in ${d}`;
  el.hidden=false;el.innerHTML=`<b>${t.short} · Level ${k}</b><span>8 homes · ${av} available · ${rs} resale</span><i>AED ${lo}–${hi} /ft²</i><em>${now} · tap to select</em>`;
  el.style.transform=`translate(${Math.min(e.clientX+16,innerWidth-260)}px,${Math.min(e.clientY+16,innerHeight-120)}px)`;
}
function twPhPtr(e,ty){
  const pm=TW.pm,cv=$('#twc');
  if(ty==='down'){pm.dn=[e.clientX,e.clientY];pm.drag=false;return}
  if(ty==='leave'){pm.hov=null;for(const id in pm.tw)twPhBand(pm.tw[id].hov,pm.tw[id].t,0);twTip(null,null);return}
  if(ty==='move'){
    if(pm.film&&pm.film.kind==='mv')return;
    if(e.buttons&&pm.dn){if(pm.drag||Math.abs(e.clientX-pm.dn[0])>6){pm.drag=true;pm.anim=null;pm.xd=Math.max(0,Math.min(innerWidth,e.clientX));twTip(null,null)}return}
    if(pm.pend||TW.tr||pm.film)return;
    const h=twPhPick(e),key=h?h.t.id+h.k:'';
    if(key!==pm.hov){pm.hov=key;for(const id in pm.tw){const o=pm.tw[id];twPhBand(o.hov,o.t,h&&h.t===o.t&&!(o.t===twT()&&h.k===TW.floor)?h.k:0)}}
    cv.style.cursor=h?'pointer':'ew-resize';twPhTip(e,h);return;
  }
  if(ty==='up'){
    const dn=pm.dn;pm.dn=null;if(pm.film||pm.drag||!dn||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>6)return;
    const h=twPhPick(e);if(!h)return;
    const i=TWT.indexOf(h.t);
    if(i!==TW.ti){const old=twT();old.k=TW.floor;old.u=TW.unit;TW.ti=i;TW.unit=h.t.u;TW.pend=true}
    TW.floor=h.k;pm.hov=null;for(const id in pm.tw)twPhBand(pm.tw[id].hov,pm.tw[id].t,0);
    twPhSel();twLabelsPlace();twUI();twPhTip(e,h);
  }
}
// the frame: the 3D model where the photo is not (left of the divider, and past the photo's edges), the photo and its live layer elsewhere
function twRender(){
  const r=TW.ren,sc=TW.scene,c=TW.cam,pm=TW.pm;
  if(!pm||!pm.on){c.layers.mask=1;r.render(sc,c);return}
  const now=performance.now(),cw=r.domElement.clientWidth||innerWidth,ch=r.domElement.clientHeight||innerHeight;
  if(!TW.tr)TW.ctl.enabled=false;TW.ctl.autoRotate=false;
  // the photo sweeps in once the camera has landed on its station and the image is in
  if(pm.pend&&!TW.tr&&pm.tb&&(pm.tb.ok||pm.tb.err)){pm.pend=false;pm.anim={t0:now,from:cw,to:0,dur:1200}}
  if(pm.anim){const k=Math.min(1,(now-pm.anim.t0)/pm.anim.dur),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;pm.xd=pm.anim.from+(pm.anim.to-pm.anim.from)*e;if(k>=1)pm.anim=null}
  twFilmStep(now);
  if(pm.k<1){pm.k=Math.min(1,(now-pm.fade)/650);if(pm.k>=1)pm.ta=pm.tb}
  const W=$('#twWipe'),show=!pm.pend&&pm.xd>1&&pm.xd<cw-1;
  if(W){if(W.hidden===show)W.hidden=!show;if(show)W.style.transform=`translate3d(${pm.xd.toFixed(1)}px,0,0)`}
  const ok=!pm.pend&&pm.tb&&pm.tb.ok&&pm.ta&&pm.ta.ok;
  if(!ok){c.layers.mask=1|4;r.render(sc,c);return}
  const kk=ch/1080,o=TW.vo||0,pw=1920*kk,xl=(cw/2-o)-kk*(960-(TWPH_OC[pm.shot]||0));
  const U=pm.q.material.uniforms;U.ta.value=pm.ta;U.tb.value=pm.tb;U.k.value=pm.k;U.r.value.set(cw/pw,1,-xl/pw,0);
  U.va.value=pm.ta.isVideoTexture?1:0;U.vb.value=pm.tb.isVideoTexture?1:0;
  const a=Math.max(0,Math.min(cw,Math.max(xl,pm.xd))),b=Math.max(a,Math.min(cw,xl+pw));
  if(a>.5||b<cw-.5){c.layers.mask=1|4;r.render(sc,c)}
  if(b-a>.5){
    r.setScissorTest(true);r.setScissor(a,0,b-a,ch);c.layers.mask=4|16|32;
    const bg=sc.background;sc.background=null;r.render(sc,c);sc.background=bg;
    r.setScissorTest(false);
  }
  c.layers.mask=1|4;
}
function twLegendHTML(){
  const m=TW.mode,ramp=`<span class="ramp" style="background:linear-gradient(90deg,${(TWRAMP[m]||[]).join(',')})"></span>`;
  if(m==='price'){const R=twPriceRange();return `Price per ft² <i>AED ${R.lo.toLocaleString('en-US')}</i>${ramp}<i>AED ${R.hi.toLocaleString('en-US')}</i>`}
  if(m==='sun'){const D=twSunDayOf();return `Direct sun, ${twSunLbl()} <i>0 h</i>${ramp}<i>${Math.round((D.set-D.rise)/60)} h</i>`}
  if(m==='view')return `View score <i>0</i>${ramp}<i>10</i>`;
  if(m==='build')return '<span class="bg"></span>Glass<span class="bf"></span>Frame<span class="bc"></span>Crane<span class="bo"></span>Finished outline';
  return '<span class="s"></span>Sold<span class="r"></span>Resale<span class="a"></span>Available<span class="h"></span>Selected';
}
// tap any window in the wide shots: see its home, then select it
function twPickPane(e){
  if(!['project','tower','cone'].includes(TW.shot)||TW.tr||TW.mode==='build')return null;
  const objs=[];for(const t of TWT)objs.push(t.pane,t.paneU);
  const h=twRay(e).intersectObjects(objs,false)[0];if(!h||h.instanceId==null)return null;
  const t=TWT.find(q=>q.pane===h.object||q.paneU===h.object),i=(h.object===t.pane?t.pi:t.piU)[h.instanceId];if(i==null)return null;
  const P=t.P[i];return {t,k:P.k,no:P.no};
}
function twTip(e,hit){
  let el=$('#twTip');
  if(!hit){if(el)el.hidden=true;return}
  if(!el){el=document.createElement('div');el.id='twTip';el.className='gl';$('#twin').appendChild(el)}
  el.hidden=false;el.innerHTML=`<b>${hit.t.short} · ${twNo(hit.k,hit.no)}</b><span>Level ${hit.k} · ${twUnit(hit.no).type}</span><i>${twLayerTxt(hit.t,hit.k,hit.no)}</i><em>Tap to select</em>`;
  el.style.transform=`translate(${Math.min(e.clientX+16,innerWidth-250)}px,${Math.min(e.clientY+16,innerHeight-110)}px)`;
}
function twPickHome(hit){
  if(hit.t===twT()){twSelect(hit.no,hit.k);if(TW.shot==='cone')twShot('cone',{dur:2400})}
  else{hit.t.k=hit.k;hit.t.u=hit.no;twTower(hit.t.id)}
}

// ---- the loop, sizes, input ----
function twSize(){
  if(!TW.built)return;
  const w=innerWidth,h=innerHeight;TW.ren.setSize(w,h,false);
  TW.cam.aspect=w/h;
  twOffset(twOffFor(TW.shot));
}
const TWINTEL={tower:1,floor:1,home:1,cone:1};
const twOffFor=shot=>innerWidth>1180&&TWINTEL[shot]?Math.round(Math.min(220,innerWidth*.11)):0;
function twOffset(off){
  const w=innerWidth,h=innerHeight;TW.vo=off;
  if(off>.5)TW.cam.setViewOffset(w+2*off,h,2*off,0,w,h);else TW.cam.clearViewOffset();
  TW.cam.updateProjectionMatrix();
}
function twLoop(now){
  if(!TW.on)return;
  TW.raf=requestAnimationFrame(twLoop);
  twStep(now);if(!TW.tr)TW.ctl.update();
  twAnim(now);twRender();twLabels();
}
function twRay(e){
  const T=TW.T,r=TW.ren.domElement.getBoundingClientRect(),m=new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  const ray=new T.Raycaster();ray.setFromCamera(m,TW.cam);return ray;
}
function twPick(e){
  if(!['floor','home'].includes(TW.shot)||TW.tr)return null;
  const h=twRay(e).intersectObjects(TW.picks,false)[0];
  return h?h.object.userData.no:null;
}
// which tower is under the pointer, in the wide shots
function twPickTower(e){
  if(!['project','tower'].includes(TW.shot)||TW.tr)return null;
  const objs=[];for(const t of TWT)objs.push(t.glass,t.glassU,t.band);
  const h=twRay(e).intersectObjects(objs,false)[0];if(!h)return null;
  const t=TWT.find(t=>t.glass===h.object||t.glassU===h.object||t.band===h.object);return t?t.id:null;
}
function twBind(){
  const cv=$('#twc');
  const pmo=()=>TW.pm&&TW.pm.on;
  cv.addEventListener('pointerdown',e=>{TW.ptr=[e.clientX,e.clientY];if(pmo())twPhPtr(e,'down')});
  cv.addEventListener('pointermove',e=>{
    if(pmo()){twPhPtr(e,'move');return}
    if(e.buttons){twTip(null,null);return}
    const hp=twPickPane(e);twTip(e,hp);if(hp){cv.style.cursor='pointer';return}
    const tw=twPickTower(e);if(tw){cv.style.cursor=tw!==twT().id||TW.shot==='project'?'pointer':'';return}
    const no=twPick(e);if(no!==TW.hover){TW.hover=no;cv.style.cursor=no?'pointer':'';twCard()}else if(!no)cv.style.cursor='';
  });
  cv.addEventListener('pointerup',e=>{
    if(pmo()){TW.ptr=null;twPhPtr(e,'up');return}
    if(!TW.ptr||Math.hypot(e.clientX-TW.ptr[0],e.clientY-TW.ptr[1])>5)return;TW.ptr=null;
    const hp=twPickPane(e);if(hp){twTip(null,null);twPickHome(hp);return}
    const tw=twPickTower(e);if(tw){if(tw!==twT().id||TW.shot==='project')twTower(tw);return}
    const no=twPick(e);if(!no)return;
    if(no===TW.unit&&TW.shot==='floor'){twShot('home');return}
    twSelect(no);
  });
  cv.addEventListener('pointerleave',e=>{if(pmo())twPhPtr(e,'leave');else twTip(null,null)});
  addEventListener('resize',()=>{if(TW.on)twSize()});
  $('#twin').addEventListener('input',e=>{if(e.target.id==='twSunR'&&TW.sun){TW.sun.min=+e.target.value;twSunApply(false)}
    if(e.target.id==='twBR'){twPhOff();TW.bplay=null;setT(+e.target.value);dirty=true;twBuildApply()}});
  $('#twin').addEventListener('click',e=>{
    const w=e.target.closest('[data-twt]');if(w){twTower(w.dataset.twt);return}
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='twBack'){twinClose();return}
    if(b.id==='twBPlay'){twBuildPlay();return}
    if(b.dataset.twp){if(TW.pm&&TW.pm.on)twPhOff();else twPhOn();return}
    if(b.dataset.twpd){twPhDate(b.dataset.twpd);return}
    if(b.dataset.twpm){twFilmMove();return}
    if(b.dataset.twm){twMode(b.dataset.twm);return}
    if(b.dataset.twsd){TW.sun.pre=b.dataset.twsd;twSunApply(true);for(const t of TWT)twTowerFill(t);twWash();twLabelsPlace();twUI();return}
    if(b.dataset.tw){twShot(b.dataset.tw);return}
    if(b.dataset.twf){twFloorTo(+b.dataset.twf);return}
    if(b.dataset.twu){twSelect(b.dataset.twu);twShot('home')}
  });
}
// switch towers: the old one closes as the camera sweeps across, the open floor follows once it has
function twTower(id,o={}){
  const i=TWT.findIndex(t=>t.id===id);if(i<0||!TW.built)return;
  twPhOff();
  if(i===TW.ti){twShot(o.shot||(TW.mode==='view'?'cone':'tower'),o.mv||{});return}
  const old=twT();old.k=TW.floor;old.u=TW.unit;old.lift=old.l0=TW.lift;old.t0=performance.now();
  TW.ti=i;const t=twT();TW.floor=t.k;TW.unit=t.u;TW.lift=0;TW.hover='';TW.pend=true;
  if(!old.open)twTowerFill(old);
  twSelBox(t);twTowerFill(t);twLabelsPlace();twCone();
  twShot(o.shot||(TW.mode==='view'?'cone':'tower'),o.mv||{});
}
function twSettle(){
  const cur=twT();
  for(const t of TWT)if(t!==cur){t.lift=0;if(t.open){t.open=false;twTowerFill(t)}}
  TW.pend=false;cur.open=true;
  if(TW.plateT!==cur)twMovePlate(cur);
  twTowerFill(cur);twCone();
}
function twSelect(no,k){
  if(TW.pend)twSettle();
  if(k&&k!==TW.floor){TW.floor=k}
  TW.unit=no;
  const t=twT();
  twRebuildPlateLights();twWash();twSelBox(t);twTowerFill(t);twLabelsPlace();twCone();twUI();
}
function twRebuildPlateLights(){
  // the chosen home is lit room by room; rebuild the plate's lights and room labels
  const g=TW.plate,T=TW.T;
  twRoomLights(g,twLayout(TW.unit));
  TW.rooms=twLayout(TW.unit).rooms.filter(r=>TWRL.includes(r[0])).map(r=>({label:r[1],kind:r[0],x:(r[2]+r[3])/2,z:(r[4]+r[5])/2,a:(r[3]-r[2])*(r[5]-r[4])}));
  TW.labs=TW.labs.filter(L=>{if(L.id[0]==='r'){L.el.remove();return false}return true});
  for(const r of TW.rooms)twLab('r'+r.label,`<b>${r.label.toUpperCase()}</b><i>${Math.round(r.a)} m²</i>`,['home'],'room',new T.Vector3());
}
function twFloorTo(k){
  if(TW.pend)twSettle();
  const t=twT();k=Math.max(5,Math.min(t.floors-1,k));if(k===TW.floor)return;
  if(TW.pm&&TW.pm.on){TW.floor=k;twPhSel();twLabelsPlace();twUI();return}
  TW.floor=k;
  twTowerFill(t);twWash();twKeyAim();twLabelsPlace();
  if(!['tower','floor','home'].includes(TW.shot)||TW.shot==='home')twShot('floor');else if(TW.shot==='floor')twShot('floor',{sweep:12,crane:6,dur:1500});
  twUI();
}
function twKey(e){
  const k=e.key;
  if(k==='Escape'){twinClose();return}
  const i='123456'.indexOf(k);if(i>=0){twShot(['project','tower','floor','home','view','street'][i]);return}
  if(k==='t'||k==='T'){twTower(TWT[1-TW.ti].id);return}
  if(k==='ArrowUp'||k==='PageUp'){e.preventDefault();twFloorTo(TW.floor+1)}else if(k==='ArrowDown'||k==='PageDown'){e.preventDefault();twFloorTo(TW.floor-1)}
}

// ---- the HUD ----
const TWSHOTS=[['project','Project'],['tower','Tower'],['floor','Floor'],['home','Home'],['view','View'],['street','Street']];
function twUI(){
  const tabs=$('#twTabs');if(!tabs)return;
  tabs.innerHTML=TWSHOTS.map(([id,l])=>`<button type="button" data-tw="${id}" aria-pressed="${TW.shot===id}">${l}</button>`).join('');
  const t=twT();
  $('#twCrumb').innerHTML=`<span>Level ${TW.floor}</span><b>${twNo(TW.floor,TW.unit)}</b>`;
  // the tower switch, and the current tower's tag lit in the wide shots
  $('#twTw').innerHTML='<span>Creek Waters</span>'+[TWT[1],TWT[0]].map(x=>`<button type="button" data-twt="${x.id}" aria-pressed="${x===t}" title="${x.name}, ${x.floors} floors"><b>${x.short}</b><i>${x.floors} fl</i></button>`).join('');
  for(const L of TW.labs)if(L.twt)L.el.classList.toggle('cur',L.twt===t.id);
  // floors
  const F=$('#twFloors');F.hidden=!['tower','floor','home'].includes(TW.shot)||(TW.phone&&TW.mode==='sun');
  if(!F.hidden){
    const rows=[];for(let k=Math.min(t.floors-1,TW.floor+4);k>=Math.max(5,TW.floor-4);k--){
      const av=TWU.filter(U=>twStatus(t,k,U.no)!=='sold').length;
      rows.push(`<button type="button" data-twf="${k}" aria-pressed="${k===TW.floor}"><b>L${k}</b><i>${av?av+' open':'sold out'}</i></button>`)}
    F.innerHTML=`<button type="button" data-twf="${TW.floor+1}" aria-label="Up a floor">▲</button>${rows.join('')}<button type="button" data-twf="${TW.floor-1}" aria-label="Down a floor">▼</button>`;
  }
  twCard();twIntel();
  $('#twIntel').hidden=!TWINTEL[TW.shot];
  const pmo=!!(TW.pm&&TW.pm.on);
  $('#twLayers').innerHTML='<span>Layer</span>'+TWMODES.map(([id,l])=>`<button type="button" data-twm="${id}" aria-pressed="${TW.mode===id&&!pmo}"><i style="background:${id==='status'?'linear-gradient(90deg,#f5a524 50%,#22c4f0 50%)':id==='build'?'linear-gradient(90deg,#b3ada3 50%,#f2b705 50%)':TWRAMP[id][2]}"></i>${l}</button>`).join('')
    +`<button type="button" class="ph" data-twp="1" aria-pressed="${pmo}" title="AI render of this 3D model, from the same camera"><i></i>Photo</button>`;
  const PP=$('#twPhotoP');PP.hidden=!pmo;
  if(pmo)PP.innerHTML=`<div class="hd"><b>AI render</b><span>of this 3D model, from the same camera · not a photograph</span></div>
    <div class="dt">${TWPH_D.map(([id,l])=>`<button type="button" data-twpd="${id}" aria-pressed="${TW.pm.d===id}">${l}</button>`).join('')}${TWFILM[TW.pm.shot]&&TWFILM[TW.pm.shot].mv?`<button type="button" class="mv" data-twpm="1">&#9654; ${TWFILM[TW.pm.shot].mv.l}</button>`:''}</div>
    <p>${TW.pm.film?(TW.pm.film.kind==='tl'?`&#9654; Time-lapse · ${TWPH_D[TW.pm.film.from][1]} to ${TWPH_D[TW.pm.film.to][1]}`:`&#9654; ${TWFILM[TW.pm.shot].mv.l} · AI camera move`):TWFILM[TW.pm.shot]&&TWFILM[TW.pm.shot].tl?'Pick a later date to watch it being built · drag sideways to compare with the 3D model':TW.phone?'Drag sideways to compare with the 3D model · tap a floor':'Drag sideways to compare with the 3D model · point at a floor, tap to select it'}</p>`;
  const wide=['project','tower','floor','cone'].includes(TW.shot),lg=$('#twLegend');
  lg.hidden=TW.mode==='status'?!(TW.phone?TW.shot==='floor':wide):!wide;
  lg.innerHTML=twLegendHTML();lg.classList.toggle('ramped',TW.mode!=='status');
  $('#twSunP').hidden=TW.mode!=='sun';$('#twBuildP').hidden=TW.mode!=='build'||pmo;$('#twin').classList.toggle('bm',TW.mode==='build');
  if(pmo)lg.hidden=true;
  const vw=TW.mode==='view'?twViewOf(t,TW.floor,TW.unit):null;
  const hint=TW.mode==='sun'||TW.mode==='build'?'':TW.mode==='price'&&wide?'Every window shows its home’s price per ft² · tap one to select it':TW.mode==='view'&&TW.shot==='cone'?`What ${twNo(TW.floor,TW.unit)} sees: ${vw.open.length*2}° of open view across the city`:({project:'Tap a tower to fly to it · drag to orbit · pick a shot above',tower:'Amber windows are resale listings · cyan are available from Emaar',
    floor:'Tap a home to select it · tap the selected one to go in',home:'Drag to look around the home',view:'Drag to look around · this is the view from the living room',
    street:t.id==='cw2'?'Eye level on the promenade':'Eye level at the foot of Creek Waters'}[TW.shot]||'');
  $('#twHint').textContent=TW.tr?'':hint;$('#twHint').hidden=!hint||!!TW.tr||pmo;
}
function twCard(){
  const c=$('#twCard');if(!c)return;
  const t=twT(),no=TW.hover||TW.unit,u=twUnit(no),st=twStatus(t,TW.floor,no),pr=twPrice(t,TW.floor,u);
  const sel=no===TW.unit;
  c.innerHTML=`<p class="k">${sel?'Selected home':'Home'} · ${t.short} · Level ${TW.floor}</p>
    <div class="no"><b>${twNo(TW.floor,no)}</b><span>${u.type}<br>${u.ft.toLocaleString('en-US')} ft²</span></div>
    <p class="f">${twFace(t,u)}</p>
    <div class="px"><b>${fmAED(pr.aed)}</b><span>AED ${pr.ft.toLocaleString('en-US')}/ft² · <em class="${st}">${TWST[st]}</em></span></div>
    <div class="bt">${sel?`<button type="button" data-tw="view">See the view</button><button type="button" data-tw="home">Walk the plan</button>`:`<button type="button" data-twu="${no}">Select ${twNo(TW.floor,no)}</button>`}</div>
    <p class="dm">DEMO DATA</p>`;
}
function twIntel(){
  const el=$('#twIntel');if(!el)return;
  const t=twT(),o=TWT[1-TW.ti],u=twUnit(TW.unit),st=twStatus(t,TW.floor,TW.unit),pr=twPrice(t,TW.floor,u),up=Math.round((pr.aed/pr.launch-1)*100);
  const big=u.type==='3 Bed',one=u.type==='1 Bed',yl=one?.066:big?.057:.061,rent=Math.round(pr.aed*yl/1e3)*1e3;
  // what the glass walls see and how much sun they get, worked out from the two towers' shapes
  const vw=twViewOf(t,TW.floor,TW.unit),sj=twSunH(t,TW.floor,TW.unit,twSunDayOf('jun')),sd=twSunH(t,TW.floor,TW.unit,twSunDayOf('dec'));
  const row=(k,v)=>`<div class="r"><span>${k}</span><b>${v}</b></div>`;
  el.innerHTML=`<p class="k">Atlas read · ${t.short} · ${twNo(TW.floor,TW.unit)}</p>
    <div class="score"><b>${big?'8.4':one?'7.9':'7.6'}</b><span>Atlas Score<br><i>demo</i></span></div>
    <h4>Price</h4>${row('Asking',fmAED(pr.aed))}${row('Per ft²','AED '+pr.ft.toLocaleString('en-US'))}${row('At launch',fmAED(pr.launch))}${row('Since launch','+'+up+'%')}${row('Status',TWST[st])}
    <h4>Payment</h4>${row('Plan','90 / 10')}${row('Paid to Emaar so far','40%')}${row('Due at handover, '+t.hand,'60%')}
    <h4>Rent and yield</h4>${row('Expected rent',fmAED(rent)+' a year')}${row('Gross yield',(yl*100).toFixed(1)+'%')}
    <h4>View and light</h4>${row('View score',vw.score.toFixed(1)+' / 10')}${row('Open view',vw.open.length*2+'°, '+twFace(t,u).split(' · ')[0].toLowerCase())}${row('Burj Khalifa',vw.burj?'7.6 km, in view':'Not in view')}${row('Direct sun, 21 Jun',sj.toFixed(1)+' h')}${row('Direct sun, 21 Dec',sd.toFixed(1)+' h')}${vw.blk.length?row('Blocked by '+o.name,twArcTxt(twArcs(vw.blk))):row('In front','Nothing taller')}
    <h4>Who it suits</h4>${row('View buyer',big?'9.2':one?'6.8':'7.1')}${row('Family',big?'8.0':one?'3.9':'5.2')}${row('Investor',big?'7.4':one?'8.6':'8.3')}
    <p class="dm">DEMO DATA · positions approximate</p>`;
}
function twCTA(force){
  const b=$('#twinB');if(!b)return;
  const near=()=>cur<=2,show=ready&&near()&&!flying&&!scrubbing&&!TW.on;
  if(b.hidden===!show&&!force)return;
  b.hidden=!show;b.disabled=!!TW.err;b.classList.toggle('busy',TW.loading||!!TW.opening);
  b.innerHTML=TW.err?TW.err:TW.loading?'Loading the 3D world':'<b>Enter Creek Waters in 3D</b><i>Both towers · every floor · homes · the view</i>';
  dirty=true;   // the labels make room for the button
  // load the 3D world quietly while the visitor looks at the district or the project
  if(show&&!TW.ok&&!TW.loading&&!TW.err)setTimeout(()=>{if(near()&&!TW.ok&&!TW.loading)twLoad()},1200);
}
// the button's box in stage coordinates, for labels and the hero tag to keep clear of
function twCTABox(){
  const b=$('#twinB');if(!b||b.hidden)return null;
  const r=b.getBoundingClientRect(),s=stage.getBoundingClientRect();
  return {x:r.left-s.left-6,y:r.top-s.top-6,w:r.width+12,h:r.height+12};
}
// id: open straight onto that tower ('cw1' or 'cw2'); without it, the wide shot of both
async function twinOpen(id){
  if(TW.on||TW.opening)return;
  stopTour();
  if(!TW.ok){TW.opening=true;twCTA(true);await twLoad();TW.opening=false;if(!TW.ok){twCTA(true);return}}
  const box=$('#twin');box.hidden=false;
  if(!TW.built){try{twBuild()}catch(e){TW.err='The 3D world could not start';(window.__lensErr=window.__lensErr||[]).push('twin build '+String(e).slice(0,200));box.hidden=true;twCTA(true);return}}
  TW.on=true;document.body.classList.add('twin');twSize();
  if(TW.mode==='build')twBuildApply(true);
  // match-cut: start where the lens camera is, then sweep out to the project shot
  const C=LIVE.act?camLive(pos()):camAt(R[cur]),P=camPose(C),f=lfwd(P.brg,P.pit),T=TW.T;
  const p0=twW(P.e,P.n,P.alt),tg=p0.clone().add(new T.Vector3(f[0]*300,f[2]*300,-f[1]*300));
  TW.cam.fov=2*Math.atan(.421875*G0.H/G0.dh)*R2D;TW.cam.position.copy(p0);TW.ctl.target.copy(tg);TW.cam.lookAt(tg);TW.cam.updateProjectionMatrix();
  TW.shot='';
  if(id&&TWT.some(t=>t.id===id))twTower(id,{shot:'tower',mv:{dur:4600,sweep:-30,crane:16}});else twShot('project',{dur:4200,sweep:-38,crane:14});
  requestAnimationFrame(()=>box.classList.add('on'));
  TW.raf=requestAnimationFrame(twLoop);
  twCTA(true);
}
function twinClose(){
  twTip(null,null);twPhOff();
  if(!TW.on)return;
  TW.on=false;cancelAnimationFrame(TW.raf);
  const box=$('#twin');box.classList.remove('on');setTimeout(()=>{if(!TW.on)box.hidden=true},600);
  document.body.classList.remove('twin');dirty=true;twCTA(true);
}
