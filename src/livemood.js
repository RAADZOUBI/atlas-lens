// ---------- the moods on the live map (Raed, 11 Dec 2026: "xray, bones, gravity is not working on the new map"; chose "all moods on
// the 3D city", and "keep gravity 2d") ----------
// Real: the 3D city by day. Bones: the same city in white clay (the base map's monochrome theme; the city's buildings, our towers and
// the island white). X-ray: the city at night, dimmed, with X-ray's data glowing on it: the data grid, roads with live traffic, the
// metro, daily life and the communities (X-ray's own data, tools/osm_xray.py on the CDN; traffic: Mapbox's live traffic).
// Gravity: its own 2D map (gdx.js) over all of Dubai: the camera turns north up, looks straight down and rises, and Gravity's map
// takes the picture; another mood brings the camera back down to where it was.
const LMD={m:'real',lx:0,lxk:'',tw:null,back:null,wm:new Map()};
const lmLive=()=>!!(LIVE.act&&LIVE.map);
// the base map per mood (Mapbox Standard's config; the satellite style takes only the light)
const LMCFG={real:{lightPreset:'day',theme:'default'},bones:{lightPreset:'day',theme:'monochrome'},xray:{lightPreset:'night',theme:'monochrome'},gravity:{lightPreset:'night',theme:'monochrome'}};
// the city's own buildings (our 'bld' layer) per mood
const LMBLD={
  real:{c:['interpolate',['linear'],['get','height'],0,'#dcd6cc',80,'#e6e1d8',250,'#f0ece5'],e:0},
  dusk:{c:['interpolate',['linear'],['get','height'],0,'#25303d',120,'#2c3846',300,'#34424f'],e:.08},   // bld-low, bld-mid, bld-high
  bones:{c:['interpolate',['linear'],['get','height'],0,'#ecebe7',120,'#f4f3f0',300,'#fafaf8'],e:.05},
  xray:{c:['interpolate',['linear'],['get','height'],0,'#1c2a3e',120,'#24364f',300,'#2e4562'],e:.35},
  gravity:{c:'#1c2a3e',e:.2}};

function lmSet(m){
  if(!lmLive())return false;
  if(m===LMD.m&&!(m==='gravity'&&GV.ph==='lout'))return true;
  if(GV.lv&&GV.ph&&m!=='gravity'){lgvOut(m);return true}
  if(m==='gravity'){lgvIn();return true}
  lmStyle(m);return true;
}
function lmStyle(m){
  LMD.m=m;const map=LIVE.map;
  document.body.classList.toggle('lm-xray',m==='xray');document.body.classList.toggle('lm-bones',m==='bones');
  const C=LMCFG[m]||LMCFG.real,th=LQ.get('theme');document.body.classList.toggle('mlight',MAPSTD&&((m==='real'&&!darkLight())||m==='bones'));
  try{map.setConfigProperty('basemap','lightPreset',m==='real'?lightPreset():C.lightPreset)}catch(e){}   // Real: the light asked for (?light=)
  if(MAPSTD)try{map.setConfigProperty('basemap','theme',m==='real'&&['faded','monochrome'].includes(th)?th:C.theme)}catch(e){}
  clearTimeout(LMD.thT);LMD.thT=setTimeout(()=>{if(document.body.dataset.theme!==LMD.m)document.body.dataset.theme=LMD.m},m==='gravity'?LGV_IN*1000+120:0);   // the design system's theme follows the mood (for Gravity once the camera is up)
  const B=(m==='real'&&darkLight()?LMBLD.dusk:LMBLD[m])||LMBLD.real;
  if(map.getLayer('bld'))try{
    map.setPaintProperty('bld','fill-extrusion-color',['case',['boolean',['feature-state','select'],false],'#60a5fa',B.c]);
    map.setPaintProperty('bld','fill-extrusion-emissive-strength',B.e);
  }catch(e){}
  l3Light(m);ISL.tk='';if(ISL.st===2)islTint();lmWhite(m==='bones');
  if(m==='xray')lxEnsure();lxVis();
  if(typeof v2Mood==='function')v2Mood();dirty=true;try{map.triggerRepaint()}catch(e){}
}
// the light in our 3D scene follows the mood: night for X-ray (the towers dark glass), a whiter day for Bones
function l3Light(m){
  if(!L3.ready)return;const S3=L3.scene;
  if(!L3.lt){L3.lt=[];S3.traverse(o=>{if(o.isLight)L3.lt.push([o,o.intensity])});L3.ei=S3.environmentIntensity}
  // Real at dusk: the island lit for dusk too, so it does not look cut out of a day scene
  const dk=m==='real'&&darkLight(),k=m==='xray'?.28:m==='bones'?1.12:dk?.5:1;for(const [o,i] of L3.lt)o.intensity=i*k;S3.environmentIntensity=(L3.ei||.7)*(m==='xray'?.35:dk?.45:1);
}
// Bones: every mesh of our scene (the towers, their works and sites, the island) in white clay; the layers still tint the island
const LMW='#f2f1ec';
function lmWhiteOf(mt){
  let w=LMD.wm.get(mt.uuid);if(w)return w;
  const T=TW.T;w=mt.clone();if(w.color)w.color.set(LMW);if(w.map)w.map=null;
  if('metalness' in w)w.metalness=0;if('roughness' in w)w.roughness=.85;if('transmission' in w)w.transmission=0;if('envMapIntensity' in w)w.envMapIntensity=.25;
  if(w.emissive)w.emissive=new T.Color(0);if(w.transparent&&w.opacity<.9)w.opacity=Math.max(w.opacity,.85);w.needsUpdate=true;
  LMD.wm.set(mt.uuid,w);return w;
}
function lmWhite(on){
  if(!L3.ready)return;
  const sk=o=>{for(let p=o;p;p=p.parent){if(p===ISL.box)return true;if(ISL.root&&p===ISL.root)return true}return false};   // the island: islTint does it
  L3.scene.traverse(o=>{if(!o.isMesh||sk(o))return;
    if(on){if(!o.userData.lw0)o.userData.lw0=o.material;const m=o.userData.lw0;o.material=Array.isArray(m)?m.map(lmWhiteOf):lmWhiteOf(m)}
    else if(o.userData.lw0){o.material=o.userData.lw0;delete o.userData.lw0}});
  if(LIVE.map)LIVE.map.triggerRepaint();
}

// ---- X-ray's data on the map ----
const LXL=['lx-grid','lx-road','lx-traffic','lx-metro','lx-metroc','lx-st','lx-life','lx-zone'];
const LXSUB={'lx-grid':'xgrid','lx-road':'xroad','lx-traffic':'xroad','lx-metro':'xmetro','lx-metroc':'xmetro','lx-st':'xmetro','lx-life':'xlife','lx-zone':'xzone'};
const lxLL=(e,n)=>[+(LON0+e/MLON).toFixed(6),+(LAT0+n/MLAT).toFixed(6)];
const lxFC=f=>({type:'FeatureCollection',features:f});
async function lxEnsure(){
  if(LMD.lx)return;LMD.lx=1;
  try{
    const r=await fetch(XMAP_URL);if(!r.ok)throw new Error('http '+r.status);const D=await r.json();
    if(!lmLive())return;lxBuild(D);LMD.lx=2;lxVis();
  }catch(e){LMD.lx=-1;(window.__lensErr=window.__lensErr||[]).push('xray map '+String(e).slice(0,160))}
}
function lxBuild(D){
  const m=LIVE.map,nm=i=>i>=0?D.nm[i]:'',L=P=>P.map(p=>lxLL(p[0],p[1]));
  const rd=D.rd.map(r=>({type:'Feature',properties:{c:r[0]},geometry:{type:'LineString',coordinates:L(xmPts(r,3))}}));
  const mt=D.mt.map(q=>({type:'Feature',properties:{l:q[0],con:q[1]},geometry:{type:'LineString',coordinates:L(xmPts(q,2))}}));
  const st=D.st.map(s=>({type:'Feature',properties:{n:nm(s[2]),con:s[4]},geometry:{type:'Point',coordinates:lxLL(s[0],s[1])}}));
  const po=D.po.map(p=>({type:'Feature',properties:{c:p[0],n:nm(p[3])},geometry:{type:'Point',coordinates:lxLL(p[1],p[2])}}));
  const cm=D.cm.map(c=>{const P=L(xmPts(c,1));if(P.length)P.push(P[0]);return {type:'Feature',properties:{n:nm(c[0])},geometry:{type:'LineString',coordinates:P}}});
  const add=(id,d)=>{if(!m.getSource(id))m.addSource(id,{type:'geojson',data:lxFC(d)})};
  add('lx-rd',rd);add('lx-mt',mt);add('lx-st',st);add('lx-po',po);add('lx-cm',cm);add('lx-grid',lxGrid(D));
  if(!m.getSource('lx-traffic'))m.addSource('lx-traffic',{type:'vector',url:'mapbox://mapbox.mapbox-traffic-v1'});
  const V={visibility:'none'},E={'line-emissive-strength':1};
  // the data grid: one hexagon a cell (220 m to the corner), its height and colour the metric (quality of life by default)
  m.addLayer({id:'lx-grid',type:'fill-extrusion',source:'lx-grid',layout:V,paint:{'fill-extrusion-base':0,'fill-extrusion-height':['*',['get','v'],90],
    'fill-extrusion-color':['interpolate',['linear'],['get','v'],0,'#0b3b2c',.5,'#17a06f',1,'#7cf2c2'],'fill-extrusion-opacity':.42,'fill-extrusion-emissive-strength':.9,
    'fill-extrusion-vertical-gradient':false,'fill-extrusion-cast-shadows':false,'fill-extrusion-ambient-occlusion-intensity':0}});
  m.addLayer({id:'lx-road',type:'line',source:'lx-rd',layout:{...V,'line-cap':'round'},paint:{...E,'line-color':'#3b6bd8','line-opacity':.42,
    'line-width':['interpolate',['exponential',1.6],['zoom'],11,['match',['get','c'],0,1.6,1,1.3,2,1,.5],16,['match',['get','c'],0,9,1,7,2,5,3,4,2.5]]}});
  // live traffic: blue streaks, brighter where it is heavier
  m.addLayer({id:'lx-traffic',type:'line',source:'lx-traffic','source-layer':'traffic',layout:{...V,'line-cap':'round'},paint:{...E,
    'line-color':['match',['get','congestion'],'low','#6f9cf0','moderate','#a9c3ff','heavy','#dbe7ff','severe','#ffffff','#6f9cf0'],
    'line-opacity':['match',['get','congestion'],'low',.45,'moderate',.7,'heavy',.9,'severe',1,.4],'line-width':['interpolate',['linear'],['zoom'],11,1,16,4]}});
  // the metro: X-ray's colours (Red, Green, Blue Line); the Blue Line dashed until it opens
  const MC=['match',['get','l'],0,'#ff4d4d',1,'#4df27f',2,'#5a9eff','#cbd5e1'];
  m.addLayer({id:'lx-metro',type:'line',source:'lx-mt',filter:['!=',['get','con'],1],layout:{...V,'line-cap':'round'},paint:{...E,'line-color':MC,'line-width':['interpolate',['linear'],['zoom'],11,2,16,5],'line-opacity':.95,'line-blur':.6}});
  m.addLayer({id:'lx-metroc',type:'line',source:'lx-mt',filter:['==',['get','con'],1],layout:V,paint:{...E,'line-color':MC,'line-width':['interpolate',['linear'],['zoom'],11,1.6,16,4],'line-opacity':.8,'line-dasharray':[2,1.6]}});
  m.addLayer({id:'lx-st',type:'circle',source:'lx-st',layout:V,paint:{'circle-radius':['interpolate',['linear'],['zoom'],11,2.5,16,6],'circle-color':'#ffffff','circle-opacity':['case',['==',['get','con'],1],.5,.95],
    'circle-stroke-color':'#0b1a2e','circle-stroke-width':1.2,'circle-emissive-strength':1,'circle-pitch-alignment':'map'}});
  // daily life: the six kinds as green dots (Living's green)
  m.addLayer({id:'lx-life',type:'circle',source:'lx-po',layout:V,paint:{'circle-radius':['interpolate',['linear'],['zoom'],11,1.6,16,5],'circle-color':'#22c58b','circle-opacity':.9,
    'circle-blur':.2,'circle-emissive-strength':1,'circle-pitch-alignment':'map'}});
  m.addLayer({id:'lx-zone',type:'line',source:'lx-cm',layout:V,paint:{...E,'line-color':'#cfe2ff','line-opacity':.28,'line-width':1}});
}
// the grid's cells, as X-ray's (xmGrid): hexagons on land within 6.5 km of 4503, real counts and calculated walk times
function lxGrid(D){
  const R0=XHEX,W3=Math.sqrt(3),he=0,hn=0,cells=[],key={};
  const land=MAP.land.map(r=>{const P=[];for(let i=0;i<r.length;i+=2)P.push([r[i],r[i+1]]);return P});
  const isl=[];for(let i=0;i<MAP.island[0].length;i+=2)isl.push([MAP.island[0][i],MAP.island[0][i+1]]);
  const onLand=(e,n)=>xmIn(e,n,isl)||land.some(P=>xmIn(e,n,P));
  const ax=(e,n)=>{const q=(2/3*e)/R0,r=(-1/3*e+W3/3*n)/R0;let x=q,z=r,y=-x-z,rx=Math.round(x),ry=Math.round(y),rz=Math.round(z);
    const dx=Math.abs(rx-x),dy=Math.abs(ry-y),dz=Math.abs(rz-z);if(dx>dy&&dx>dz)rx=-ry-rz;else if(dy<=dz)rz=-rx-ry;return [rx,rz]};
  const ctr=(q,r)=>[R0*1.5*q,R0*W3*(r+q/2)],[q0,r0]=ax(he,hn);
  for(let q=q0-22;q<=q0+22;q++)for(let r=r0-24;r<=r0+24;r++){const [e,n]=ctr(q,r);if(Math.hypot(e-he,n-hn)>6500||!onLand(e,n))continue;
    const c={q,r,e,n,isl:xmIn(e,n,isl)?1:0,nb:0,fa:0,hm:0,con:0};key[q+','+r]=c;cells.push(c)}
  for(let i=0;i<BI.length;i+=9){const e=(BI[i]+BI[i+4])/2,n=(BI[i+1]+BI[i+5])/2,c=key[ax(e,n).join(',')];if(!c)continue;
    const w=Math.hypot(BI[i+2]-BI[i],BI[i+3]-BI[i+1]),d=Math.hypot(BI[i+4]-BI[i+2],BI[i+5]-BI[i+3]),h=BI[i+8];c.nb++;c.fa+=w*d*Math.max(1,Math.round(h/3.5));c.hm=Math.max(c.hm,h)}
  const lu=D.lu.map(l=>({c:l[0],P:xmPts(l,1)})).filter(l=>l.c===3).map(l=>{let a=1e9,b=1e9,c2=-1e9,d=-1e9;for(const p of l.P){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c2=Math.max(c2,p[0]);d=Math.max(d,p[1])}return {P:l.P,bb:[a,b,c2,d]}});
  for(const c of cells){let k=0;for(const [oe,on] of [[0,0],[90,0],[-90,0],[0,90],[0,-90]]){const e=c.e+oe,n=c.n+on;if(lu.some(l=>e>=l.bb[0]&&e<=l.bb[2]&&n>=l.bb[1]&&n<=l.bb[3]&&xmIn(e,n,l.P)))k++}c.con=k/5}
  const near=(c,list)=>{let b=1e9;for(const p of list){const d=Math.hypot(p[0]-c.e,p[1]-c.n);if(d<b)b=d}return b};
  const byCat=[0,1,2,3,4].map(k=>D.po.filter(p=>p[0]===k).map(p=>[p[1],p[2]])),metro=D.st.filter(s=>!s[4]).map(s=>[s[0],s[1]]),burj=[-7467,-1405];
  const met=XM.metric&&XMET.includes(XM.metric)?XM.metric:'life';
  const F=[],hex=[0,1,2,3,4,5].map(k=>[Math.cos(k*Math.PI/3)*R0*.96,Math.sin(k*Math.PI/3)*R0*.96]);
  for(const c of cells){
    const nm=[near(c,metro)].concat(byCat.map(L=>near(c,L)));c.walk=nm.map(xmWalk);c.drive=nm.map(xmDrive);
    const life=xmLife(c,null),dens=clamp(c.fa/(1.5*W3*R0*R0)/2.5,0,1),hs=twHash('c'+c.q+','+c.r)-.5;
    const asset=clamp(10*(.42*(1-clamp(Math.hypot(c.e-burj[0],c.n-burj[1])/11000,0,1))+.22*clamp(c.hm/180,0,1)+.18*dens+.12*c.isl)+hs*1.6+2,1,10);
    const pulse=clamp(10*(.45*c.con+.35*c.isl+.2*(.5+hs))+1,1,10),alpha=clamp(5+(life-asset)*.6+hs*1.2,1,10);
    const v={life:life/10,dens,asset:asset/10,pulse:pulse/10,alpha:alpha/10,pop:life/10}[met];
    const ring=hex.map(h=>lxLL(c.e+h[0],c.n+h[1]));ring.push(ring[0]);
    F.push({type:'Feature',properties:{v:+v.toFixed(3),life:+life.toFixed(1)},geometry:{type:'Polygon',coordinates:[ring]}});
  }
  return F;
}
// which of X-ray's layers show: X-ray on, and each switched on in the Layers panel
function lxVis(){
  const m=LIVE.map;if(!m||LMD.lx!==2)return;const on=LMD.m==='xray'&&lmLive();
  const k=LXL.map(id=>on&&subOn(LXSUB[id])?1:0).join('');if(k===LMD.lxk)return;LMD.lxk=k;
  LXL.forEach((id,i)=>{if(m.getLayer(id))try{m.setLayoutProperty(id,'visibility',k[i]==='1'?'visible':'none')}catch(e){}});
}

// ---- Gravity on the live map: 2D, north up, straight down, all of Dubai; Gravity's own map (gdx.js) takes the picture ----
const LGV_IN=2.6,LGV_OUT=1.7;   // the film's (gdx.js GV_IN, GV_OUT)
function lgvPose(V){   // the map camera straight down over Gravity's view: the middle of the stage over (e, n), the same metres a pixel
  const m=LIVE.map,F=V||GV.fit,s=gvFoc()/(F.d*SCL),fov=(m.transform&&m.transform.fov||36.87)*D2R,H=m.getCanvas().clientHeight||innerHeight;
  return {e:F.e,n:F.n,alt:(H/2)/(s*Math.tan(fov/2)),brg:0,pit:0};
}
// The way in, as on the film (Raed, 17–18 Dec 2026: "it was very beautiful ... before we change the map"; chose "bring back the old
// effect itself"): X-ray's glowing twin spreads out from home 4503 over the map in Gravity's violet and the sky closes over it
// (xray.js, xrLive); under that cover the map turns to night and the camera turns over: first north and straight down round the
// point it looks at (the twin's towers lie down), then it rises, and Gravity's map comes in on the way up.
function lgvIn(){
  if(GV.ph&&GV.lv)return;stopTour();bselClear();closeCard();if(ISL.sel)islSelect(null);
  gdxEls();gdxLoad();const from=LMD.m==='gravity'?'real':LMD.m;
  Object.assign(GV,{want:true,lv:true,ph:'lin',M:0,tw:null,next:'',after:null,from,az:(HROT-90)*D2R,man:false});
  GV.fit=gvFit();GV.lk=gvLK();Object.assign(GV,{e:GV.fit.e,n:GV.fit.n,d:GV.fit.d});gvApply();
  if(GV.pend){const d=GV.pend;GV.e=d.c[0];GV.n=d.c[1];Object.assign(GV,gvKeep(gvAt(d.c[0],d.c[1],GV.fit.d/2.6)));gvApply()}
  LMD.back=readPose();LMD.off=LIVE.off;const now=gvNow();
  LMD.tw={t0:now,h0:now,dur:reduce?.01:LGV_IN,a:LMD.back,b:lgvPose(GV),cov:!reduce,go:false};LIVE.off=true;LIVE.blend=null;LIVE.spin=false;
  LMD.xrq=!reduce;if(!reduce)xrLive(true,()=>LMD.xrq&&GV.lv&&GV.ph==='lin');   // the camera waits for the cover (lgvStep)
  GDX.cv.hidden=false;GDX.el.hidden=false;gvUI();liveUI();
  say('Gravity: where money is moving across Dubai, from above. Press G or Escape to go back.');
}
function lgvOut(next){
  if(!GV.lv)return;GV.want=false;GV.next=next||GV.from||'real';
  LMD.tw={t0:gvNow(),dur:reduce?.01:LGV_OUT,a:lgvPose({e:GV.e,n:GV.n,d:GV.d}),b:LMD.back||readPose(),go:true};GV.ph='lout';gvUI();
}
// a pose as the ground point it looks at, how far away, its tilt and turn: so the camera can swing over that point, as the film's did
function lgvTg(P){const p=clamp(P.pit,0,85)*D2R,b=P.brg*D2R,d=P.alt*Math.tan(p);return {e:P.e+d*Math.sin(b),n:P.n+d*Math.cos(b),L:P.alt/Math.cos(p),pit:clamp(P.pit,0,85),brg:P.brg}}
// k1 the tilt and turn, k2 the point and the distance
function lgvOrbit(W,k1,k2){
  const A=W.ta||(W.ta=lgvTg(W.a)),B=W.tb||(W.tb=lgvTg(W.b)),db=((B.brg-A.brg)%360+540)%360-180;
  const pit=lerp(A.pit,B.pit,k1),brg=A.brg+db*k1,e=lerp(A.e,B.e,k2),n=lerp(A.n,B.n,k2),L=Math.exp(lerp(Math.log(A.L),Math.log(B.L),k2)),p=pit*D2R,b=brg*D2R;
  return {e:e-L*Math.sin(p)*Math.sin(b),n:n-L*Math.sin(p)*Math.cos(b),alt:L*Math.cos(p),pit,brg};
}
// the camera as asked, without the high-up tilt cap (setPose's): the twin follows this camera, so a cap would make it jump
function lgvSet(P){const m=LIVE.map,fc=m.getFreeCameraOptions();fc.position=mapboxgl.MercatorCoordinate.fromLngLat(poseLL(P),Math.max(1.5,P.alt));fc.setPitchBearing(clamp(P.pit,0,85),P.brg);m.setFreeCameraOptions(fc)}
// every frame (from gvStep): the camera's way up and down; while on, gdx.js runs Gravity as it does over the film
function lgvStep(now){
  const W=LMD.tw;if(!W){if(GV.ph==='lin')GV.ph='on';return}
  if(GV.ph==='lin'&&!W.go){   // hold until the twin covers the map (X-ray builds on the first switch; up to 5 s)
    const cv=XR.lg&&XR.P>=1;if(W.cov&&!cv&&now-W.h0<5){W.t0=now;return}
    W.go=true;W.t0=now;LMD.xrq=false;if(!cv)xrLive(false);else XR.kf=0;lmStyle('gravity');
  }
  const k=clamp((now-W.t0)/W.dur,0,1);
  if(GV.ph==='lin'){
    const k1=ease(clamp(k/.38,0,1)),k2=ease(clamp((k-.2)/.8,0,1));
    try{lgvSet(lgvOrbit(W,k1,k2))}catch(x){}gvFlat(1-k1);
    const m=clamp((k-.4)/.38,0,1);GV.M=m*m*(3-2*m);
    if(k>=1){LMD.tw=null;GV.ph='on';GV.M=1;if(typeof v2Mood==='function')v2Mood();
      if(GV.pend){const d=GV.pend;GV.pend=null;GDX.sel=d;if(!(FL.tap&&FL.tap.x===d))flOpen({t:'gdx',x:d})}}}
  else if(GV.ph==='lout'){   // back down the same way: the map gives way to the twin as the camera comes down, then it tilts back
    const k2=ease(clamp(k/.75,0,1)),k1=ease(clamp((k-.5)/.5,0,1));
    try{lgvSet(lgvOrbit(W,k1,k2))}catch(x){}gvFlat(Math.max(W.f0==null?(W.f0=XR.city?XR.city.scale.z:1):W.f0,k1));
    const m=1-clamp(k/.4,0,1);GV.M=m*m*(3-2*m);if(k>=1){LMD.tw=null;lgvEnd()}}
}
function lgvEnd(){
  const nx=GV.next||'real',af=GV.after;LIVE.off=LMD.off!=null?LMD.off:LIVE.off;
  Object.assign(GV,{ph:'',want:false,lv:false,M:0,tw:null,pend:null,pendF:null,after:null});XF.C=null;
  if(GDX.cv){GDX.cv.hidden=true;GDX.el.hidden=true;GDX.cv.style.opacity=''}
  GDX.pts.length=0;GDX.hov=null;GDX.ptr.clear();GDX.gest=null;if(FL.tap&&(FL.tap.t==='gdx'||FL.tap.t==='gv'))flClose();
  lmStyle(nx);gvUI();liveUI();dirty=true;if(af)af();gvFlat(1);
  // the twin draws back into home 4503 in Gravity's colours and the map comes out round it (at once when the live map is left)
  if(XR.lg){if(LMD.noFx){XR.lw=false;XR.P=0}else{XR.gvHold=1;xrLive(false)}}
  LMD.xrq=false;LMD.noFx=false;
}
// leaving the live map (the case study, the old 3D model): Real again, at once
function lmReset(){
  if(GV.lv){LMD.tw=null;GV.next='real';LMD.noFx=true;lgvEnd();return}
  if(LMD.m!=='real'&&LIVE.map)lmStyle('real');
}
