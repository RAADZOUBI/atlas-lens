// ---------- live 3D: the real city under the lens (Mapbox Standard, with our two towers in it) ----------
// The film stays the cinematic flight. Live mode swaps the film for the real city on the aerial layers
// (Dubai, Creek Harbour, Creek Waters 2); Creekside Park and the inside of the unit stay on film.
// The map camera follows the film's camera path, and every overlay is projected from the map's own camera,
// so the lens lands on the real buildings. At rest the map is yours, like Google Earth: drag to move,
// right-drag (or Ctrl+drag) to turn and tilt, scroll to zoom, double-click to zoom in. Pinch and twist on touch.
const MAPBOX_TOKEN='%%MAPBOX_TOKEN%%';
const MBV='3.36.0',LTOP=2;
const MB_JS=window.MB_JS||`https://api.mapbox.com/mapbox-gl-js/v${MBV}/mapbox-gl.js`;
const MB_CSS=window.MB_CSS||`https://api.mapbox.com/mapbox-gl-js/v${MBV}/mapbox-gl.css`;
const LIVE={on:false,ok:false,loading:false,act:false,map:null,p:0,pend:-1,fly:null,blend:null,off:false,last:0,err:'',supp:0,hands:null};
const HANDS=['dragPan','scrollZoom','dragRotate','touchZoomRotate','touchPitch','doubleClickZoom'];
const coarse=()=>matchMedia('(pointer:coarse)').matches;
const LQ=(()=>{try{return new URLSearchParams(location.search)}catch(e){return new URLSearchParams('')}})();
// Mapbox Standard in daylight: a bright, clean city where Dubai's landmarks are real 3D models (Burj Khalifa,
// Dubai Mall, Address Downtown). Its labels, POIs and boundaries stay off: the lens draws its own.
// Creek Waters 1 and 2 are ours, in blue glass. ?map=sat brings back the satellite city with our own extrusions.
const MAPSAT=LQ.get('map')==='sat';
const LIGHTS=['dawn','day','dusk','night'];
const lightPreset=()=>{const q=LQ.get('light')||'';return LIGHTS.includes(q)?q:'day'};
const BASEMAP=()=>{
  const b={lightPreset:lightPreset(),showPlaceLabels:false,showPointOfInterestLabels:false,showRoadLabels:false,showTransitLabels:false,
    showAdminBoundaries:false,showPedestrianRoads:false};
  if(MAPSAT)return {...b,showRoadsAndTransit:false};
  const th=LQ.get('theme');
  // desert-sand land and a deeper creek, close to the 3D world's ground and water; facade detail has no Dubai tiles
  return {...b,theme:['default','faded','monochrome'].includes(th)?th:'default',show3dObjects:true,show3dBuildings:true,show3dLandmarks:true,
    show3dTrees:true,show3dFacades:false,showLandmarkIcons:false,colorLand:'#ebe4d6',colorWater:'#6fb5d6',
    colorBuildingHighlight:'#fbe7b8',colorBuildingSelect:'#f2bd55'};
};

// ---- Creek Waters 1 and 2 on the map: blue glass, white floor plates and the crown, as in the 3D world ----
// Footprints, floors and heights come from the 3D world's towers (TWT), so the cut into 3D lands on the same shapes.
const CWL=['cw-glass','cw-band','cw-crown','cw-front','cw-ghost'];
// the corners of a tower's footprint in east/north metres; x runs along the tower (to the south-east), z across it (to the south-west face)
function towerEN(t,hl,hd,ox=0,oz=0){
  const a=(t.brg-90)*D2R,b=t.brg*D2R,A=[Math.sin(a),Math.cos(a)],B=[Math.sin(b),Math.cos(b)];
  const P=(x,z)=>[t.e+A[0]*(ox+x)+B[0]*(oz+z),t.n+A[1]*(ox+x)+B[1]*(oz+z)];
  return [P(hl,hd),P(hl,-hd),P(-hl,-hd),P(-hl,hd)];
}
function towerRect(t,hl,hd,ox=0,oz=0){
  const c=towerEN(t,hl,hd,ox,oz).map(([e,n])=>poseLL({e,n}));
  return [[...c,c[0]]];
}
// where each tower stands on the time rail: floors built, the height they reach, the finished height.
// CW2 follows the DLD inspections (74% Apr, 82% Jul 2026) and the forecast; CW1 is a demo curve.
function towerState(t){
  const full=twY(t,t.floors)+t.ftf,pr=towerProg(t.id,S.t);
  const n=pr>=1?t.floors:Math.max(0,Math.floor(pr*t.floors+1e-6)),hb=pr>=1?full:pr>0?twY(t,1)+n*t.ftf:0;
  return {full,pr,n,hb};
}
let TWKEY='';
const towerKey=()=>TWT.map(t=>{const st=towerState(t);return st.pr>=1?'F':st.n+(st.pr>0?'b':'p')}).join('|');
// built floors are solid glass with their white plates; the floors still to come are a pale ghost of the finished
// tower, with an amber band on the working floor; the crown goes on at completion
function towerData(){
  const F=[],f=(t,kind,g,base,top,x={})=>F.push({type:'Feature',properties:{tw:t.id,kind,base,top,...x},geometry:{type:'Polygon',coordinates:g}});
  for(const t of TWT){
    const {full,pr,n,hb}=towerState(t);
    if(hb>0)f(t,'glass',towerRect(t,t.len/2,t.dep/2),0,hb);
    for(let k=1;k<=t.floors;k++){const y=twY(t,k);f(t,k<=n?'band':'gband',towerRect(t,t.len/2+.55,t.dep/2+.55),y,y+.45)}
    if(hb>0)for(const sx of [-1,1])for(const sz of [-1,1])f(t,'band',towerRect(t,.6,.6,sx*(t.len/2+.25),sz*(t.dep/2+.25)),0,hb);
    if(pr>=1)f(t,'crown',towerRect(t,t.len/2+.75,t.dep/2+.75),full,full+8.5,{color:t.id==='cw2'?'#a8957c':'#8a939c'});
    else{
      f(t,'ghost',towerRect(t,t.len/2,t.dep/2),hb,full+8.5);
      if(pr>0)f(t,'front',towerRect(t,t.len/2+.95,t.dep/2+.95),Math.max(0,hb-1),hb+.15);
    }
  }
  TWKEY=towerKey();
  return {type:'FeatureCollection',features:F};
}
// called on every lens render: new data only when a tower gains or loses a floor
function liveTowerSync(){
  const m=LIVE.map;if(!m||!LIVE.act||!m.getSource('cw')||towerKey()===TWKEY)return;
  try{m.getSource('cw').setData(towerData())}catch(e){}
}
function liveTowers(m){
  const fc=fs=>({type:'FeatureCollection',features:fs});
  m.addSource('cw',{type:'geojson',data:towerData()});
  m.addSource('cwc',{type:'geojson',data:fc(TWT.map(t=>({type:'Feature',properties:{tw:t.id},geometry:{type:'Point',coordinates:poseLL(t)}})))});
  m.addSource('cwclip',{type:'geojson',data:fc(TWT.map(t=>({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:towerRect(t,t.len/2+6,t.dep/2+6)}})))});
  // nothing of the base map stands inside our towers
  m.addLayer({id:'cw-clip',type:'clip',source:'cwclip',layout:{'clip-layer-types':['model'],'clip-layer-scope':['basemap']}});
  // a soft glow on the ground round each tower: the project is the one lit thing in the city
  const mpp=z=>40075016.686*Math.cos(LAT0*D2R)/(512*2**z),R=80;
  m.addLayer({id:'cw-halo',type:'circle',source:'cwc',slot:'middle',paint:{'circle-radius':['interpolate',['exponential',2],['zoom'],10,R/mpp(10),22,R/mpp(22)],
    'circle-color':'#38bdf8','circle-opacity':.45,'circle-blur':1,'circle-pitch-alignment':'map','circle-emissive-strength':1}});
  const X=(id,kind,paint)=>m.addLayer({id,type:'fill-extrusion',source:'cw',filter:['==',['get','kind'],kind],
    paint:{'fill-extrusion-base':['get','base'],'fill-extrusion-height':['get','top'],...paint}});
  X('cw-glass','glass',{'fill-extrusion-color':'#4d88b6','fill-extrusion-emissive-strength':.2,'fill-extrusion-cast-shadows':true,'fill-extrusion-ambient-occlusion-intensity':.2});
  X('cw-band','band',{'fill-extrusion-color':'#e3ebf2','fill-extrusion-emissive-strength':.22,'fill-extrusion-vertical-gradient':false,'fill-extrusion-ambient-occlusion-intensity':0,'fill-extrusion-cast-shadows':false});
  X('cw-crown','crown',{'fill-extrusion-color':['get','color'],'fill-extrusion-emissive-strength':.1,'fill-extrusion-vertical-gradient':false,'fill-extrusion-cast-shadows':true});
  X('cw-front','front',{'fill-extrusion-color':'#f5a524','fill-extrusion-emissive-strength':.65,'fill-extrusion-vertical-gradient':false,'fill-extrusion-ambient-occlusion-intensity':0,'fill-extrusion-cast-shadows':false});
  // the floors still to come: one pale, see-through layer drawn last, so the solid towers show through it
  m.addLayer({id:'cw-ghost',type:'fill-extrusion',source:'cw',filter:['match',['get','kind'],['ghost','gband'],true,false],
    paint:{'fill-extrusion-base':['get','base'],'fill-extrusion-height':['get','top'],'fill-extrusion-color':['match',['get','kind'],'gband','#ffffff','#cfe2f0'],
      'fill-extrusion-opacity':.34,'fill-extrusion-emissive-strength':.6,'fill-extrusion-vertical-gradient':false,'fill-extrusion-ambient-occlusion-intensity':0,'fill-extrusion-cast-shadows':false}});
  // a tap on either tower opens it in the 3D world
  for(const id of CWL){
    m.on('mouseenter',id,()=>{if(LIVE.hands)m.getCanvas().style.cursor='pointer'});
    m.on('mouseleave',id,()=>{m.getCanvas().style.cursor=''});
  }
}

// ---- any other building: hover to light it, tap to pick it and read its height and distance from the project ----
let BSEL=null,BHOV=null;
const BTARGET={featuresetId:'buildings',importId:'basemap'};
function geoMid(g){
  const r=g&&(g.type==='Polygon'?g.coordinates[0]:g.type==='MultiPolygon'?g.coordinates[0][0]:null);
  if(!r||!r.length)return null;let x=0,y=0;for(const p of r){x+=p[0];y+=p[1]}return [x/r.length,y/r.length];
}
function bselClear(){
  const m=LIVE.map;if(BSEL&&m){try{m.setFeatureState(BSEL,{select:false})}catch(e){}}BSEL=null;
  const c=$('#bchip');if(c)c.hidden=true;
}
function bselSet(f,pt){
  const m=LIVE.map;bselClear();BSEL=f;try{m.setFeatureState(f,{select:true})}catch(e){}
  const c=$('#bchip');if(!c)return;
  const h=Math.round(+(f.properties&&f.properties.height)||0),mid=geoMid(f.geometry),t=TWT[0];
  let where='';
  if(mid){const de=(mid[0]-LON0)*MLON-t.e,dn=(mid[1]-LAT0)*MLAT-t.n;where=`${fmD(Math.hypot(de,dn))} from Creek Waters 2 · ${fmB(norm(Math.atan2(de,dn)*R2D))}`}
  c.innerHTML=`<b>${h?`${h} m tall${h>=24?` · ≈${Math.max(1,Math.round((h-4)/3.35))} floors`:''}`:'Building'}</b>${where?`<span>${where}</span>`:''}`;
  c.hidden=false;
  // beside the tap, inside the lens window (clear of the panels)
  const w=c.offsetWidth,hh=c.offsetHeight;
  const x=clamp(pt.x+14>LW.r-w-6?pt.x-w-14:pt.x+14,LW.l+6,LW.r-w-6),y=clamp(pt.y-hh-12,LW.t+6,LW.b-hh-6);
  c.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
}
function liveBuildings(m){
  m.addInteraction('b-on',{type:'mouseenter',target:BTARGET,handler:e=>{
    if(coarse()||!LIVE.hands)return false;
    if(BHOV)try{m.setFeatureState(BHOV,{highlight:false})}catch(x){}
    BHOV=e.feature;try{m.setFeatureState(BHOV,{highlight:true})}catch(x){}
    return true;
  }});
  m.addInteraction('b-off',{type:'mouseleave',target:BTARGET,handler:()=>{
    if(BHOV)try{m.setFeatureState(BHOV,{highlight:false})}catch(x){}
    BHOV=null;return true;
  }});
}
// ---- a place's card can fly the live map there: Dubai's landmarks are real 3D models (Burj Khalifa, Dubai Frame...) ----
// zoom and pitch per place: 15.4 and closer, where the base map draws its 3D buildings and landmarks; Re-centre brings the lens back
const VISIT={burj:[15.45,55],frame:[15.9,58],etowers:[15.6,58],difc:[15.5,58],festival:[15.5,56],dcc:[15.6,56],marina:[15.4,58],dxb:[15.4,50],lamer:[15.5,56],mamzar:[15.4,56],ctower:[15.8,56],rak:[15,45],metro:[15.8,56]};
function liveVisit(id){
  const m=LIVE.map,q=PI[id];if(!m||!LIVE.act||!q||!q.ll)return;
  stopTour();bselClear();closeCard();
  const [z,p]=VISIT[id]||[15.6,56];
  LIVE.off=true;LIVE.blend=null;liveUI();
  m.flyTo({center:[q.ll[1],q.ll[0]],zoom:z,pitch:p,bearing:m.getBearing(),duration:reduce?0:4200,essential:true});
}
// one click handler for the map: our towers first (they open in 3D), then any building of the base map
function liveClick(m){
  m.on('click',e=>{
    if(!LIVE.act||!LIVE.hands||S.meas.on)return;
    let hit=[];try{hit=m.queryRenderedFeatures(e.point,{layers:CWL})}catch(x){}
    if(hit.length){bselClear();closeCard();twinOpen(hit[0].properties.tw);return}
    if(MAPSAT)return;
    let f=null;try{f=m.queryRenderedFeatures(e.point,{target:BTARGET})[0]||null}catch(x){}
    if(f&&f.properties&&f.properties.group!=='building-2d')bselSet(f,e.point);else bselClear();
  });
  m.on('movestart',e=>{if(e&&e.originalEvent)bselClear()});
}

function liveToken(){
  let t='';
  try{t=new URLSearchParams(location.search).get('mbt')||localStorage.getItem('atlas.mbt')||''}catch(e){}
  if(/^pk\./.test(t)){try{localStorage.setItem('atlas.mbt',t)}catch(e){}return t}
  return /^pk\./.test(MAPBOX_TOKEN)?MAPBOX_TOKEN:'';
}
function liveWhyNot(){
  if(location.protocol==='file:'&&!window.LIVE_FORCE)return 'Live 3D needs the web link: open the lens from its web address, not as a file';
  if(!liveToken()&&!window.MB_STYLE)return 'Live 3D needs a Mapbox token';
  return '';
}
const liveWanted=()=>LIVE.on&&LIVE.ok;

// ---- poses: where the camera is, in metres east/north of unit B203, and which way it looks ----
function camPose(C){
  const [E,N]=s2w(C.x,C.y),M=C.M,f0=-M[2],f1=-M[5],f2=-M[8];
  const fe=f0*CT-f1*ST,fn=f0*ST+f1*CT;
  return {e:E,n:N,alt:C.z,brg:Math.atan2(fe,fn)*R2D,pit:clamp(90+Math.asin(clamp(f2,-1,1))*R2D,0,85)};
}
const livePose=p=>camPose(camAt(p));
const poseLL=P=>[LON0+P.e/MLON,LAT0+P.n/MLAT];
function setPose(P){
  const m=LIVE.map;if(!m)return;
  const fc=m.getFreeCameraOptions();
  fc.position=mapboxgl.MercatorCoordinate.fromLngLat(poseLL(P),Math.max(1.5,P.alt));
  fc.setPitchBearing(clamp(P.pit,0,85),P.brg);
  m.setFreeCameraOptions(fc);
}
function readPose(){
  const m=LIVE.map,fc=m.getFreeCameraOptions(),ll=fc.position.toLngLat();
  return {e:(ll.lng-LON0)*MLON,n:(ll.lat-LAT0)*MLAT,alt:fc.position.toAltitude(),brg:m.getBearing(),pit:m.getPitch()};
}
function mixPose(a,b,w){
  let d=((b.brg-a.brg)%360+540)%360-180;
  return {e:lerp(a.e,b.e,w),n:lerp(a.n,b.n,w),alt:lerp(a.alt,b.alt,w),brg:a.brg+d*w,pit:lerp(a.pit,b.pit,w)};
}
const lfwd=(brg,pit)=>{const b=brg*D2R,p=pit*D2R;return [Math.sin(b)*Math.sin(p),Math.cos(b)*Math.sin(p),-Math.cos(p)]};
// the lens camera rebuilt from the live map, so every overlay is drawn from what the map shows
function camLive(p){
  const P=readPose(),f=lfwd(P.brg,P.pit),b=P.brg*D2R,ph=P.pit*D2R;
  const r=[Math.cos(b),-Math.sin(b)],u=[Math.sin(b)*Math.cos(ph),Math.cos(b)*Math.cos(ph),Math.sin(ph)];
  const [fx,fy]=dirS(f[0],f[1]),[rx,ry]=dirS(r[0],r[1]),[ux,uy]=dirS(u[0],u[1]),[x,y]=dirS(P.e/SCL,P.n/SCL);
  return {x,y,z:P.alt,M:[rx,ux,-fx,ry,uy,-fy,0,u[2],-f[2]],p,hd:norm(P.brg),pitch:P.pit-90,live:true};
}

// ---- geometry: in live mode the overlays project with the map's lens over the whole stage ----
function liveFov(){
  const m=LIVE.map;if(!m||!m.transform)return;
  // match the film's lens over the part of the 16:9 frame that is on screen
  try{m.transform.fov=2*Math.atan(.421875*G0.H/G0.dh)*R2D;m.triggerRepaint()}catch(e){}
}
function liveGeom(){
  if(LIVE.act&&LIVE.map){
    const W=G0.W,H=G0.H,fov=(LIVE.map.transform&&LIVE.map.transform.fov)||36.87;
    KY=.5/Math.tan(fov*D2R/2);KX=KY*H/W;G={W,H,dw:W,dh:H,ox:0,oy:0};
  }else{KX=KX0;KY=KY0;G=G0}
}

// ---- loading ----
function liveLoad(){
  if(LIVE.loading||LIVE.map)return;
  LIVE.loading=true;LIVE.err='';liveUI();
  const css=document.createElement('link');css.rel='stylesheet';css.href=MB_CSS;document.head.appendChild(css);
  const s=document.createElement('script');s.src=MB_JS;
  s.onload=liveMake;
  s.onerror=()=>{LIVE.loading=false;LIVE.on=false;LIVE.err='The live map could not load';liveUI()};
  document.head.appendChild(s);
}
function liveMake(){
  try{
    mapboxgl.accessToken=liveToken()||'pk.offline';
    const P=livePose(R[Math.min(cur,LTOP)]);
    const STD=!window.MB_STYLE;
    const map=new mapboxgl.Map({container:'mapw',style:window.MB_STYLE||`mapbox://styles/mapbox/${MAPSAT?'standard-satellite':'standard'}`,...(STD?{config:{basemap:BASEMAP()}}:{}),
      interactive:true,keyboard:false,boxZoom:false,pitchWithRotate:true,dragRotate:true,touchPitch:true,
      attributionControl:false,logoPosition:'bottom-left',center:poseLL(P),zoom:15,pitch:60,bearing:P.brg,
      minZoom:8,maxZoom:20,maxPitch:85,fadeDuration:0,antialias:true});
    map.addControl(new mapboxgl.AttributionControl({compact:true}),'bottom-left');
    LIVE.map=map;liveHands(false);
    map.on('move',()=>{dirty=true});
    // the person took the camera: leave the flight path until they re-centre or pick a level
    map.on('movestart',e=>{if(e&&e.originalEvent&&LIVE.act){LIVE.off=true;LIVE.blend=null;stopTour();liveUI()}});
    map.on('error',e=>{
      const m=String(e&&e.error&&(e.error.message||e.error.status)||'');(window.__lensErr=window.__lensErr||[]).push(m.slice(0,200));
      // only a refusal before the map has loaded is fatal; a failed tile later just stays blank
      if(!LIVE.ok&&/401|403|token/i.test(m)){LIVE.err='The Mapbox token was refused';LIVE.on=false;LIVE.loading=false;liveUI()}
    });
    map.on('load',()=>{
      if(STD){
        try{map.setTerrain(null)}catch(e){}   // Dubai is flat; the lens projects onto sea level
        if(MAPSAT){
          // the satellite style has no buildings of its own: ours, lit and casting shadows
          map.addSource('streets',{type:'vector',url:'mapbox://mapbox.mapbox-streets-v8'});
          map.addLayer({id:'bld',type:'fill-extrusion',source:'streets','source-layer':'building',minzoom:12,
            filter:['==',['get','extrude'],'true'],
            paint:{'fill-extrusion-color':['interpolate',['linear'],['get','height'],0,'#d3d9de',120,'#e4e9ed',300,'#f1f4f6'],
              'fill-extrusion-height':['get','height'],'fill-extrusion-base':['get','min_height'],'fill-extrusion-opacity':1,
              'fill-extrusion-cast-shadows':true,'fill-extrusion-ambient-occlusion-intensity':.35,'fill-extrusion-ambient-occlusion-radius':3}});
        }
        const fail=(w,e)=>(window.__lensErr=window.__lensErr||[]).push(w+' '+String(e).slice(0,180));
        try{liveTowers(map)}catch(e){fail('towers',e)}
        if(!MAPSAT)try{liveBuildings(map)}catch(e){fail('buildings',e)}
        try{liveClick(map)}catch(e){fail('click',e)}
      }
      liveFov();setPose(P);
      LIVE.ok=true;LIVE.loading=false;
      if(LIVE.on&&!flying&&cur<=LTOP)filmToLive(cur);
      if(LIVE.act&&!ready)markReady();   // the live city needs no film to open
      liveUI();dirty=true;
    });
  }catch(e){LIVE.loading=false;LIVE.on=false;LIVE.err='The live map could not start';liveUI()}
}

// ---- switching worlds ----
function filmToLive(j){
  LIVE.act=true;LIVE.p=R[j];LIVE.fly=null;LIVE.blend=null;LIVE.off=false;LIVE.pend=-1;
  token++;V(active).pause();
  liveFov();setPose(livePose(R[j]));liveGeom();
  document.body.classList.add('live');RAD.key='';dirty=true;liveUI();
}
function liveToFilm(){
  liveHands(false);bselClear();
  LIVE.act=false;LIVE.fly=null;LIVE.blend=null;LIVE.off=false;liveGeom();
  token++;V(active).pause();show('in');vin.currentTime=tIn(LIVE.p);vout.currentTime=tOut(LIVE.p);
  document.body.classList.remove('live');RAD.key='';dirty=true;liveUI();
}
function liveLeave(){
  if(!LIVE.act)return;
  const j=clamp(Math.round(lf(LIVE.p)),0,TOP);liveToFilm();
  cur=j;target=-1;setFlying(false);renderPath(j);stamp(j);
}
function liveSet(on){
  if(on&&liveWhyNot())return;
  LIVE.on=on;try{localStorage.setItem('atlas.live',on?'1':'0')}catch(e){}
  if(on){if(!LIVE.map)liveLoad();else if(LIVE.ok&&!flying&&cur<=LTOP)filmToLive(cur)}
  else liveLeave();
  liveUI();
}

// ---- flying on the live map: the same path as the film, at the same pace ----
function liveFly(j,o={}){
  liveHands(false);bselClear();
  const now=performance.now();
  if(Math.abs(LIVE.p-R[j])<.5&&!LIVE.fly){
    if(LIVE.off){LIVE.blend={from:readPose(),t0:now,dur:900};LIVE.off=false}
    if(j!==cur)liveArrive(j);
    return;
  }
  const hops=Math.abs(j-lf(LIVE.p)),rate=o.rate||Math.min(1.75,1+.25*Math.max(0,Math.ceil(hops-.05)-1));
  if(LIVE.off){LIVE.blend={from:readPose(),t0:now,dur:900};LIVE.off=false}
  target=j;fdir=R[j]>LIVE.p?'in':'out';LIVE.fly={j,rate};LIVE.last=now;setFlying(true);renderPath(j);
}
function liveStep(now){
  const dt=Math.min(.1,Math.max(0,(now-(LIVE.last||now))/1000));LIVE.last=now;
  const F=LIVE.fly;
  if(F){
    const to=R[F.j],d=to-LIVE.p,stepp=dt*FPS*F.rate;
    LIVE.p=Math.abs(d)<=stepp?to:LIVE.p+Math.sign(d)*stepp;
    wind(Math.min(1,.6+.35*(F.rate-1)),lf(LIVE.p)/TOP);
  }
  if(F||LIVE.blend){
    let P=livePose(LIVE.p);
    if(LIVE.blend){const k=clamp((now-LIVE.blend.t0)/LIVE.blend.dur,0,1);P=mixPose(LIVE.blend.from,P,ease(k));if(k>=1)LIVE.blend=null}
    setPose(P);
  }
  if(F&&LIVE.p===R[F.j]&&!LIVE.blend){LIVE.fly=null;liveArrive(F.j)}
  liveHands(!LIVE.fly&&!LIVE.blend&&!flying&&!scrubbing);
}
function liveArrive(j){
  cur=j;target=-1;LIVE.p=R[j];setFlying(false);renderPath(j);stamp(j);buf.hidden=true;
  if(LIVE.pend>LTOP&&j===LTOP){const t=LIVE.pend;LIVE.pend=-1;liveToFilm();filmGo(t,{});return}
  LIVE.pend=-1;arriveFx(j);say(`${L[j].name}. ${L[j].sub}.`);
  if(touring){clearTimeout(tourT);tourT=setTimeout(tourNext,3600)}
}
function liveRecentre(){
  if(!LIVE.act||flying||!LIVE.off)return;
  liveHands(false);
  LIVE.blend={from:readPose(),t0:performance.now(),dur:900};LIVE.off=false;liveUI();
}

// ---- free navigation at rest: Mapbox's own handlers, switched off while a flight drives the camera ----
function liveHands(on){
  const m=LIVE.map;if(!m||LIVE.hands===on)return;
  LIVE.hands=on;
  if(!on)try{m.stop()}catch(e){}
  for(const h of HANDS)try{m[h][on?'enable':'disable']()}catch(e){}
  document.body.classList.toggle('lnav',on);liveUI();
}
// a scroll over a label or box still zooms the map
function liveWheel(e){
  const c=LIVE.map&&LIVE.map.getCanvasContainer();if(!c)return;
  c.dispatchEvent(new WheelEvent('wheel',{clientX:e.clientX,clientY:e.clientY,screenX:e.screenX,screenY:e.screenY,
    deltaX:e.deltaX,deltaY:e.deltaY,deltaZ:e.deltaZ,deltaMode:e.deltaMode,ctrlKey:e.ctrlKey,shiftKey:e.shiftKey,altKey:e.altKey,metaKey:e.metaKey,bubbles:true,cancelable:true}));
}
function liveBind(){
  // a press that turns into a drag on the map is not a click on the stage
  let pd=null;
  stage.addEventListener('pointerdown',e=>{pd=LIVE.act?[e.clientX,e.clientY]:null},true);
  stage.addEventListener('pointerup',e=>{if(pd&&Math.hypot(e.clientX-pd[0],e.clientY-pd[1])>4)LIVE.supp=performance.now();pd=null},true);
}

// ---- the switch in the header and the note on the stage ----
function liveUI(){
  const b=$('#wLive'),f=$('#wFilm'),why=liveWhyNot();
  if(b){
    b.disabled=!!why;b.title=why||'The real city under the lens: Dubai in 3D with its landmarks, Creek Harbour and Creek Waters 2. Move around freely, like Google Earth; tap a building for its height and distance';
    b.setAttribute('aria-pressed',LIVE.on?'true':'false');f.setAttribute('aria-pressed',LIVE.on?'false':'true');
    b.classList.toggle('busy',LIVE.loading);
  }
  const n=$('#livenote');
  if(n){
    const help=coarse()?'drag to move · pinch to zoom · two fingers to tilt':'drag to move · right-drag to tilt · scroll to zoom';
    const msg=LIVE.err?LIVE.err:LIVE.loading?'Loading the live city':!LIVE.act?'':LIVE.off?'Live city':LIVE.hands?'Live city · '+help:'Live city';
    n.textContent=msg;n.hidden=!msg;n.classList.toggle('err',!!LIVE.err);
    if(LIVE.act&&LIVE.off&&!LIVE.err){const r=document.createElement('button');r.type='button';r.dataset.act='recentre';r.textContent='Re-centre';r.title='Back to this level (C)';n.append(' · ',r)}
  }
}
function liveInit(){
  liveBind();
  window.__lens={get live(){return LIVE},get cur(){return cur},get flying(){return flying},get K(){return [KX,KY]},pose:()=>LIVE.map&&readPose(),setT:t=>{setT(t);dirty=true},get t(){return S.t}};
  try{LIVE.on=localStorage.getItem('atlas.live')==='1'&&!liveWhyNot()}catch(e){}
  liveUI();
  if(LIVE.on)liveLoad();
}
