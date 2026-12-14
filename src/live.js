// ---------- live 3D: the real city under the lens (Mapbox satellite at dawn, with our two towers in it) ----------
// The film stays the cinematic flight. Live mode swaps the film for the real city on the aerial layers
// (Dubai, Creek Harbour, Creek Waters 2); Creekside Park and the inside of the unit stay on film.
// The map camera follows the film's camera path, and every overlay is projected from the map's own camera,
// so the lens lands on the real buildings. At rest the map is yours, like Google Earth: drag to move,
// right-drag (or Ctrl+drag) to turn and tilt, scroll to zoom, double-click to zoom in. Pinch and twist on touch.
const MAPBOX_TOKEN='%%MAPBOX_TOKEN%%';
const MBV='3.36.0',LTOP=2;
const MB_JS=window.MB_JS||`https://api.mapbox.com/mapbox-gl-js/v${MBV}/mapbox-gl.js`;
const MB_CSS=window.MB_CSS||`https://api.mapbox.com/mapbox-gl-js/v${MBV}/mapbox-gl.css`;
const LIVE={on:false,ok:false,loading:false,act:false,map:null,p:0,pend:-1,fly:null,blend:null,off:false,last:0,err:'',supp:0,hands:null,spin:false};
// the case study tour: the 4503 film from Dubai to the view, played over the map's place; the map comes back after
const CASE={on:false,live:false};
function caseTour(){
  if(!ready)return;if(CASE.on){caseEnd();return}
  if(typeof v2SetMood==='function'&&v2NavMode()!=='real')v2SetMood('real');
  CASE.on=true;CASE.live=LIVE.on;LIVE.on=false;LIVE.spin=false;bselClear();   // not saved: the map comes back after
  jump(0);touring=true;tourLabel();clearTimeout(tourT);tourT=setTimeout(tourNext,900);
  caseUI();dirty=true;
}
function caseEnd(){
  if(!CASE.on)return;CASE.on=false;stopTour();LIVE.on=CASE.live;
  if(LIVE.on&&!LIVE.map)liveLoad();
  jump(Math.min(cur,LTOP));buf.hidden=true;   // straight back to the map at the nearest map level
  caseUI();dirty=true;
}
function caseUI(){
  const c=$('#v2case');if(c)c.hidden=!CASE.on;
  document.body.classList.toggle('case',CASE.on);
  for(const b of document.querySelectorAll('[data-nv="case"]'))b.setAttribute('aria-pressed',CASE.on?'true':'false');
  if(typeof V2!=='undefined')V2.nvk='';
}
const HANDS=['dragPan','scrollZoom','dragRotate','touchZoomRotate','touchPitch','doubleClickZoom'];
const coarse=()=>matchMedia('(pointer:coarse)').matches;
const LQ=(()=>{try{return new URLSearchParams(location.search)}catch(e){return new URLSearchParams('')}})();
// Mapbox Standard Satellite at dawn: satellite ground under real sun light and sky, the lens's own look. Its labels,
// roads and boundaries stay off (the lens draws its own); the city's buildings are ours, lit and casting shadows, and
// Creek Waters 1 and 2 are the 3D world's tower models. ?map=std is the bright daylight city of Mapbox Standard,
// where Dubai's landmarks are 3D models (Burj Khalifa, Dubai Mall), with a calmer lens drawn for a white map.
const MAPSTD=LQ.get('map')!=='sat',MAPSAT=!MAPSTD;   // the full 3D city by default (Raed, 11 Dec 2026: "yes do the full 3d city"); ?map=sat: the satellite photo
if(MAPSTD)document.body.classList.add('std');
const LIGHTS=['dawn','day','dusk','night'];
const lightPreset=()=>{const q=LQ.get('light')||'';return LIGHTS.includes(q)?q:MAPSAT?'dawn':'dusk'};   // dusk by default: the city dark, the data light on it (design system v2)
const darkLight=()=>['dusk','night'].includes(lightPreset());
// the base map's colours from the moods (livemood.js); if that file has not run, the dusk set, so the map still starts
const liveCols=()=>{try{return lmCols('real')}catch(e){(window.__lensErr=window.__lensErr||[]).push('lmCols '+String(e).slice(0,120));
  return {colorLand:'#1b2431',colorWater:'#0d2c42',colorGreenspace:'#1c3328',colorRoads:'#2c3747',colorMotorways:'#4a4330',colorTrunks:'#36404f'}}};
const BASEMAP=()=>{
  const b={lightPreset:lightPreset(),showPlaceLabels:false,showPointOfInterestLabels:false,showRoadLabels:false,showTransitLabels:false,
    showAdminBoundaries:false,showPedestrianRoads:false};
  if(MAPSAT)return {...b,showRoadsAndTransit:false};
  const th=LQ.get('theme');
  // desert-sand land and a deeper creek, close to the 3D world's ground and water; facade detail has no Dubai tiles
  // the city's buildings are ours (the 'bld' layer: they take the moods' colours and step aside for the island); landmarks and trees are the map's
  return {...b,theme:['default','faded','monochrome'].includes(th)?th:'default',show3dObjects:true,show3dBuildings:false,show3dLandmarks:true,
    show3dTrees:true,show3dFacades:false,showLandmarkIcons:false,...liveCols(),
    colorBuildingHighlight:'#fbe7b8',colorBuildingSelect:'#60a5fa'};
};

// ---- Creek Waters 1 and 2 on the map: the 3D world's own tower models, at their build state on the time rail ----
// Footprints, floors and heights come from the 3D world's towers (TWT), so the cut into 3D lands on the same shapes.
// Until three.js has loaded (or if it cannot run) the towers are simple extrusions; then the full models take over:
// glass and white floor plates, the bare concrete frame above, core, screens and a crane, the building site.
const CWL=['cw-glass','cw-band','cw-crown','cw-front','cw-ghost','cw-frame','cw-proxy'];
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
// the podium's footprint and height, as the 3D world's site has it
const towerPod=t=>t.id==='cw2'?[105,16,60,22.5,-16]:[70,14,48,6,-6];
// where each tower stands on the time rail (towerBuild: CW2 from the DLD inspections and forecast, CW1 a demo curve)
function towerState(t){
  const full=twY(t,t.floors)+t.ftf,st=towerBuild(t.id,S.t),[n,g]=twBuildN(t,st);
  return {full,pr:st.p,n,g,hb:n>0?twY(t,n)+t.ftf:0,st};
}
let TWKEY='';
const towerKey=()=>TWT.map(t=>{const s=towerState(t);return s.n+'.'+s.g+(s.st.crown?'c':'')+(s.pr>0?'b':'p')+Math.round(towerPod(t)[1]*Math.max(0,Math.min(1,(s.pr-.02)/.16))*2)}).join('|');
// the simple version: glass floors, concrete frame above, an amber band on the working floor, a pale ghost of the rest;
// plus the stand-in for the full models: near invisible, it casts the tower's shadow and takes the taps
function towerData(){
  const F=[],f=(t,kind,g,base,top,x={})=>F.push({type:'Feature',properties:{tw:t.id,kind,base,top,...x},geometry:{type:'Polygon',coordinates:g}});
  for(const t of TWT){
    const {full,pr,n,g,hb,st}=towerState(t),hg=g>0?twY(t,g)+t.ftf:0;
    if(hg>0)f(t,'glass',towerRect(t,t.len/2,t.dep/2),0,hg);
    if(hb>hg)f(t,'frame',towerRect(t,t.len/2-.4,t.dep/2-.4),hg,hb);
    for(let k=1;k<=g;k++){const y=twY(t,k);f(t,'band',towerRect(t,t.len/2+.55,t.dep/2+.55),y,y+.45)}
    if(hg>0)for(const sx of [-1,1])for(const sz of [-1,1])f(t,'band',towerRect(t,.6,.6,sx*(t.len/2+.25),sz*(t.dep/2+.25)),0,hg);
    if(st.crown)f(t,'crown',towerRect(t,t.len/2+.75,t.dep/2+.75),full,full+8.5,{color:t.id==='cw2'?'#a8957c':'#8a939c'});
    else{
      f(t,'ghost',towerRect(t,t.len/2,t.dep/2),hb,full+8.5);
      if(pr>0&&n<t.floors)f(t,'front',towerRect(t,t.len/2+.95,t.dep/2+.95),Math.max(0,hb-1),hb+.15);
    }
    // the stand-in: the built structure, a little inside the model so it never shows; and the podium
    const top=st.crown?full+8.5:hb;
    if(top>0)f(t,'proxy',towerRect(t,t.len/2-1.6,t.dep/2-1.6),0,top);
    const P=towerPod(t),ph=P[1]*Math.max(0,Math.min(1,(pr-.02)/.16));
    if(ph>.2)f(t,'proxy',towerRect(t,P[0]/2-.6,P[2]/2-.6,P[3],P[4]),0,ph);
  }
  TWKEY=towerKey();
  return {type:'FeatureCollection',features:F};
}
// called on every lens render: new data only when a tower's state changes
function liveTowerSync(){
  const m=LIVE.map;if(!m||!LIVE.act||!m.getSource('cw'))return;
  if(!ISL.st&&islWant())islLoad();
  if(ISL.st===2)islTint();
  lxVis();
  if(towerKey()!==TWKEY){try{m.getSource('cw').setData(towerData())}catch(e){}}
  live3dSync();
}
function liveTowers(m){
  const fc=fs=>({type:'FeatureCollection',features:fs});
  m.addSource('cw',{type:'geojson',data:towerData()});
  m.addSource('cwc',{type:'geojson',data:fc(TWT.map(t=>({type:'Feature',properties:{tw:t.id},geometry:{type:'Point',coordinates:poseLL(t)}})))});
  // nothing of the base map stands inside our towers or on their podiums
  const P=t=>towerPod(t);
  m.addSource('cwclip',{type:'geojson',data:fc(TWT.flatMap(t=>[towerRect(t,t.len/2+6,t.dep/2+6),towerRect(t,P(t)[0]/2+4,P(t)[2]/2+4,P(t)[3],P(t)[4])].map(g=>({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:g}}))))});
  m.addLayer({id:'cw-clip',type:'clip',source:'cwclip',layout:{'clip-layer-types':['model'],'clip-layer-scope':['basemap']}});
  // a soft glow on the ground round each tower: the project is the one lit thing in the city
  const mpp=z=>40075016.686*Math.cos(LAT0*D2R)/(512*2**z),R=80;
  m.addLayer({id:'cw-halo',type:'circle',source:'cwc',slot:'middle',paint:{'circle-radius':['interpolate',['exponential',2],['zoom'],10,R/mpp(10),22,R/mpp(22)],
    'circle-color':'#38bdf8','circle-opacity':.4,'circle-blur':1,'circle-pitch-alignment':'map','circle-emissive-strength':1}});
  const X=(id,kind,paint)=>m.addLayer({id,type:'fill-extrusion',source:'cw',filter:['==',['get','kind'],kind],
    paint:{'fill-extrusion-base':['get','base'],'fill-extrusion-height':['get','top'],...paint}});
  X('cw-glass','glass',{'fill-extrusion-color':'#4d88b6','fill-extrusion-emissive-strength':.2,'fill-extrusion-cast-shadows':true,'fill-extrusion-ambient-occlusion-intensity':.2});
  X('cw-frame','frame',{'fill-extrusion-color':'#a9a39a','fill-extrusion-emissive-strength':.1,'fill-extrusion-cast-shadows':true,'fill-extrusion-ambient-occlusion-intensity':.25});
  X('cw-band','band',{'fill-extrusion-color':'#e3ebf2','fill-extrusion-emissive-strength':.22,'fill-extrusion-vertical-gradient':false,'fill-extrusion-ambient-occlusion-intensity':0,'fill-extrusion-cast-shadows':false});
  X('cw-crown','crown',{'fill-extrusion-color':['get','color'],'fill-extrusion-emissive-strength':.1,'fill-extrusion-vertical-gradient':false,'fill-extrusion-cast-shadows':true});
  X('cw-front','front',{'fill-extrusion-color':'#f5a524','fill-extrusion-emissive-strength':.65,'fill-extrusion-vertical-gradient':false,'fill-extrusion-ambient-occlusion-intensity':0,'fill-extrusion-cast-shadows':false});
  // the floors still to come: one pale, see-through layer drawn last, so the solid towers show through it
  m.addLayer({id:'cw-ghost',type:'fill-extrusion',source:'cw',filter:['==',['get','kind'],'ghost'],
    paint:{'fill-extrusion-base':['get','base'],'fill-extrusion-height':['get','top'],'fill-extrusion-color':'#cfe2f0',
      'fill-extrusion-opacity':.34,'fill-extrusion-emissive-strength':.6,'fill-extrusion-vertical-gradient':false,'fill-extrusion-ambient-occlusion-intensity':0,'fill-extrusion-cast-shadows':false}});
  // the stand-in for the full models: hidden until they are up (a layer at opacity 0 casts no shadow, so 0.02)
  m.addLayer({id:'cw-proxy',type:'fill-extrusion',source:'cw',filter:['==',['get','kind'],'proxy'],layout:{visibility:'none'},
    paint:{'fill-extrusion-base':['get','base'],'fill-extrusion-height':['get','top'],'fill-extrusion-color':'#5b7a8f','fill-extrusion-opacity':.02,'fill-extrusion-cast-shadows':true}});
  // a tap on either tower opens it in the 3D world
  for(const id of CWL){
    m.on('mouseenter',id,()=>{if(LIVE.hands)m.getCanvas().style.cursor='pointer'});
    m.on('mouseleave',id,()=>{m.getCanvas().style.cursor=''});
  }
  // the full models, once three.js is in (the same loader as the 3D world)
  twLoad().then(()=>{if(TW.ok&&LIVE.map===m)live3d(m)}).catch(()=>{});
}

// ---- the full models inside the map: three.js draws into the map's own canvas and depth buffer ----
// The scene is the 3D world's frame (x east, y up, z south, metres from B203), placed on the map at B203.
// Mapbox hands over its camera matrix; the camera's real position goes in too, so the glass reflects the sky properly.
const L3={on:false,ready:false,ren:null,scene:null,cam:null,cm:{},wk:{},site:{},mc:null,s:0};
const L3SUN={dawn:[120,50],day:[180,20],dusk:[240,80],night:[270,20]};   // the base map's sun per light preset
function live3d(m){
  if(L3.on)return;L3.on=true;
  const T=TW.T,mc=mapboxgl.MercatorCoordinate.fromLngLat([LON0,LAT0],0);L3.mc=mc;L3.s=mc.meterInMercatorCoordinateUnits();
  const fail=(w,e)=>(window.__lensErr=window.__lensErr||[]).push(w+' '+String(e).slice(0,180));
  const layer={id:'cw-3d',type:'custom',renderingMode:'3d',
    onAdd(map,gl){
      try{
        const ren=new T.WebGLRenderer({canvas:map.getCanvas(),context:gl,antialias:true});
        ren.autoClear=false;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.05;
        const sc=new T.Scene(),cam=new T.PerspectiveCamera();cam.matrixAutoUpdate=false;
        const [az,po]=(L3SUN[lightPreset()]||L3SUN.day).map(v=>v*D2R),dir=[Math.sin(az)*Math.sin(po),Math.cos(po),-Math.cos(az)*Math.sin(po)];
        const key=new T.DirectionalLight(0xfff4e2,2.3);key.position.set(dir[0],dir[1],dir[2]);sc.add(key);
        sc.add(new T.HemisphereLight(0xdde8f2,0xc7b694,.9));
        sc.environment=twSkyTex(dir);sc.environmentIntensity=.7;
        const R=twMats();
        for(const t of TWT){
          L3.cm[t.id]=twCMBuild(t,R.M,sc);L3.wk[t.id]=twWorksBuild(t,R.M,sc);
          L3.site[t.id]=twSite(t,t.id==='cw2',{parent:sc,M:R.M,MI:R.MI});
        }
        Object.assign(L3,{ren,scene:sc,cam,ready:true});
        live3dSync(true);
        // the full models take over from the simple extrusions; the stand-in keeps the shadows and the taps
        for(const id of ['cw-glass','cw-frame','cw-band','cw-crown','cw-front','cw-ghost'])map.setLayoutProperty(id,'visibility','none');
        map.setLayoutProperty('cw-proxy','visibility','visible');
      }catch(e){L3.ready=false;fail('3d',e)}
    },
    render(gl,matrix){
      if(!L3.ready)return;
      try{
        const T=TW.T,mc=L3.mc,s=L3.s,cp=LIVE.map.getFreeCameraOptions().position;
        const V=new T.Matrix4().makeTranslation((cp.x-mc.x)/s,(cp.z-mc.z)/s,(cp.y-mc.y)/s);
        const Lm=new T.Matrix4().makeTranslation(mc.x,mc.y,mc.z).scale(new T.Vector3(s,-s,s)).multiply(new T.Matrix4().makeRotationX(Math.PI/2));
        const c=L3.cam;c.matrix.copy(V);c.matrixWorld.copy(V);c.matrixWorldInverse.copy(V).invert();
        c.projectionMatrix.fromArray(matrix).multiply(Lm).multiply(V);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
        L3.ren.resetState();L3.ren.render(L3.scene,c);
      }catch(e){L3.ready=false;fail('3d render',e)}
    }};
  try{m.addLayer(layer)}catch(e){fail('3d add',e)}
}
// the models follow the time rail; the map redraws only when something visible changed
function live3dSync(force){
  if(!L3.ready)return;
  let ch=!!force;
  for(const t of TWT){
    const st=towerBuild(t.id,S.t);
    if(force)L3.cm[t.id].key='';
    if(twCMApply(L3.cm[t.id],st))ch=true;
    if(twWorksApply(L3.wk[t.id],st))ch=true;
    const fin=st.p>=1;if(L3.site[t.id].visible!==fin){L3.site[t.id].visible=fin;ch=true}
  }
  if(ch&&LIVE.map)LIVE.map.triggerRepaint();
}

// ---- Creek Island from the 3D map chat (data/3d/creek-island, pack.json): the island as built, inside the live map ----
// The pack's frame is the 3D world's (x east, y up, z south, metres), so the model goes into the towers' three.js scene at
// its anchor. The Lens's own Creek Waters 1 and 2 stay (they grow on the time rail), so the pack's copies are hidden.
// The map's own buildings on the island are flattened (feature state 'hide', found by the pack's outline).
const ISLDIR='data/3d/creek-island/',ISLSKIP=['CW1-T','CW2-T','CW1-POD','CW2-POD'];
const ISL={st:0,err:'',root:null,pack:null,ring:null,b:{},hid:new Set(),sel:null,box:null,ray:null,tk:'',tn:0};
async function islUrl(f){   // a host that serves the repo's files, else GitHub (the Replit server serves only the page)
  try{const r=await fetch(ISLDIR+f,{method:'HEAD'});if(r.ok&&!/text\/html/.test(r.headers.get('content-type')||''))return ISLDIR+f}catch(e){}
  return ENG2GH+ISLDIR+f;
}
const islWant=()=>L3.ready&&LIVE.act&&LIVE.map&&(cur>=1||LIVE.map.getZoom()>=12.5);
async function islLoad(){
  if(ISL.st)return;ISL.st=1;
  try{
    const T=TW.T,[{GLTFLoader},{MeshoptDecoder}]=await Promise.all([import('three/addons/loaders/GLTFLoader.js'),import('three/addons/libs/meshopt_decoder.module.js')]);
    const [pk,out]=await Promise.all([eng2Get(ISLDIR+'pack.json'),eng2Get(ISLDIR+'outline.geojson')]);
    ISL.pack=pk;const g0=(out.features||[out])[0].geometry;ISL.ring=g0.type==='MultiPolygon'?g0.coordinates[0][0]:g0.coordinates[0];
    // the 3D city's own trees and landmarks step aside inside the island too (the model has its own)
    try{const m=LIVE.map;if(m&&!m.getLayer('isl-clip')){m.addSource('isl-out',{type:'geojson',data:out});m.addLayer({id:'isl-clip',type:'clip',source:'isl-out',layout:{'clip-layer-types':['model'],'clip-layer-scope':['basemap']}})}}catch(e){}
    islHideBld();
    const ld=new GLTFLoader();ld.setMeshoptDecoder(MeshoptDecoder);
    const gl=await ld.loadAsync(await islUrl('island.glb'));
    const root=gl.scene;root.name='creek-island-pack';
    // the anchor in the towers' scene (metres from B203); a hair above the map's ground so the flattened map buildings never show through
    root.position.set((pk.anchor.lon-LON0)*MLON,.12,-(pk.anchor.lat-LAT0)*MLAT);
    const rows={};for(const r of pk.buildings||[])rows[r.model_id]=r;
    root.traverse(o=>{if(o.parent&&o.parent.name==='buildings'&&rows[o.name]){ISL.b[o.name]={o,r:rows[o.name]};if(ISLSKIP.includes(o.name))o.visible=false}
      if(o.isMesh){o.frustumCulled=true;o.matrixAutoUpdate=false;o.updateMatrix()}});
    root.updateMatrixWorld(true);
    ISL.root=root;L3.scene.add(root);ISL.ray=new T.Raycaster();
    // the Lens's rings stand on the pack's roofs (its heights are the measured ones, v3)
    for(const id in ISL.b){const r=ISL.b[id].r,k=r.engine_key&&ENG2.all[r.engine_key];if(k&&r.height_m>0&&!ISLSKIP.includes(id))k.h=r.height_m}
    ISL.st=2;if(LIVE.map)LIVE.map.triggerRepaint();dirty=true;
  }catch(e){ISL.st=-1;ISL.err=String(e).slice(0,200);(window.__lensErr=window.__lensErr||[]).push('island '+ISL.err)}
}
// ---- step 3: the active layer on the buildings themselves: Success by the share of deals in profit (its own colours), Forward by
// the expected move against the area (violet above, white near, slate below); a call with low confidence, or a history of few
// deals, is a lighter wash; buildings with nothing to say go dim. Off: the model's own look again ----
function islTintMode(){if(typeof flPlan!=='function'||!eng2On())return '';const P=flPlan();return P.cs?'cs':P.fwd?'fwd':''}
function islTintOf(mode,p){
  if(!p)return null;
  if(mode==='cs'){const v=p.cs_successful_pct;if(v==null||!(p.cs_deals>0))return null;return [CSC(v),p.cs_deals<CSFEW?.7:.9]}
  const vs=p.forward_vs_area_pct;if(vs==null)return null;const c=p.forward_conf_pct;
  return [vs>.5?'#8b5cf6':vs<-.5?'#475569':'#f1f5f9',c!=null&&c<20?.7:c!=null&&c<40?.85:1];   // the slate is deeper than the dots': the sunlit towers wash a pale shade out to white
}
function islTint(){
  if(ISL.st!==2)return;const mode=islTintMode(),bn=LMD.m==='bones',key=mode+'|'+ENG2.st+'|'+ENG2.keys.length+'|'+bn;if(key===ISL.tk)return;ISL.tk=key;
  const T=TW.T,pale=new T.Color('#0f141a');let n=0;   // nothing to say: darker, so it reads apart from the slate of 'below'
  for(const x of ISL.tm||[])x.dispose();ISL.tm=[];const cache=new Map();   // one tinted copy per material and colour
  for(const id in ISL.b){const {o,r}=ISL.b[id];if(ISLSKIP.includes(id))continue;
    const k=r.engine_key&&ENG2.all[r.engine_key],t=mode?islTintOf(mode,k&&k.p):null;if(t)n++;
    o.traverse(m=>{if(!m.isMesh)return;
      if(!m.userData.m0)m.userData.m0=m.material;
      const base=mt=>bn?lmWhiteOf(mt):mt;   // Bones: white clay under the layer's colours
      if(!mode||bn&&!t){m.material=Array.isArray(m.userData.m0)?m.userData.m0.map(base):base(m.userData.m0);return}
      const tint=mt=>{const ck=mt.uuid+'|'+(t?t.join():'pale');let x=cache.get(ck);if(x)return x;
        x=base(mt).clone();   // a layer turns the towers to painted clay: glass and its reflections otherwise drown a slate or white wash
        if('metalness' in x)x.metalness=0;if('roughness' in x)x.roughness=Math.max(x.roughness,.7);if('transmission' in x)x.transmission=0;if('envMapIntensity' in x)x.envMapIntensity=.35;if(x.transparent)x.opacity=Math.max(x.opacity,.92);
        if(x.color){const c=x.color.clone().convertLinearToSRGB().lerp((t?new T.Color(t[0]):pale).convertLinearToSRGB(),t?t[1]:.8);x.color.copy(c.convertSRGBToLinear())}   // mixed as the eye sees it (sRGB): in linear light a slate or white wash vanishes on pale concrete
        if(t&&x.emissive)x.emissive=new T.Color(t[0]).multiplyScalar((t[0]==='#f1f5f9'?.3:.14)*t[1]);cache.set(ck,x);ISL.tm.push(x);return x};
      m.material=Array.isArray(m.userData.m0)?m.userData.m0.map(tint):tint(m.userData.m0)})}
  ISL.tn=n;if(LIVE.map)LIVE.map.triggerRepaint();
}
function islInside(x,y){const R=ISL.ring;let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const [xi,yi]=R[i],[xj,yj]=R[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c}return c}
// flatten the map's buildings that stand on the island (each tile's piece is tested; a building keeps one id across tiles)
function islHideBld(){
  const m=LIVE.map;if(!m||!ISL.ring||!m.getSource('streets'))return;
  let fs=[];try{fs=m.querySourceFeatures('streets',{sourceLayer:'building'})}catch(e){return}
  for(const f of fs){if(f.id==null||ISL.hid.has(f.id))continue;const c=geoMid(f.geometry);
    if(c&&islInside(c[0],c[1])){ISL.hid.add(f.id);try{m.setFeatureState({source:'streets',sourceLayer:'building',id:f.id},{hide:true})}catch(e){}}}
}
// a tap: the nearest thing under the finger in the 3D scene, the island's buildings and the Lens's own Creek Waters towers alike
// (the map's tap layers cannot say what is in front, so the scene decides): {isl:model_id} or {tw:'cw2'|'cw1'}
function l3Pick(pt){
  if(ISL.st!==2||!L3.cam)return null;const T=TW.T,c=LIVE.map.getCanvas(),w=c.clientWidth,h=c.clientHeight;
  ISL.ray.setFromCamera(new T.Vector2(pt.x/w*2-1,-(pt.y/h)*2+1),L3.cam);
  const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};   // the pack's hidden Creek Waters copies take no taps
  for(const x of ISL.ray.intersectObjects(L3.scene.children,true)){
    if(!shown(x.object))continue;let top=x.object;while(top.parent&&top.parent!==L3.scene)top=top.parent;
    if(top===ISL.box)continue;
    if(top===ISL.root){let o=x.object;while(o&&!(o.parent&&o.parent.name==='buildings'))o=o.parent;
      if(o&&ISL.b[o.name]&&!ISLSKIP.includes(o.name))return {isl:o.name};continue}   // ground, park: look further
    // one of the Lens's towers (its frame, glass, crane or site): the nearer tower to the hit
    const P=x.point;let best=null,bd=1e9;for(const t of TWT){const d=Math.hypot(P.x-t.e,P.z+t.n);if(d<bd){bd=d;best=t}}
    return best&&bd<160?{tw:best.id}:null;
  }
  return null;
}
const islPick=pt=>{const h=l3Pick(pt);return h&&h.isl||null};
function islSelect(id,pt){
  ISL.sel=id;selBox(id&&ISL.b[id]?ISL.b[id].o:null);
  const c=$('#bchip');if(!c)return;if(!id){c.hidden=true;return}
  const r=ISL.b[id].r,k=r.engine_key&&ENG2.all[r.engine_key];
  const eng=islEng(k&&k.p);
  c.innerHTML=`<b>${esc(r.name||id)}</b><span>${r.floors?r.floors+' floors · ':''}${r.height_m?r.height_m+' m':''}${r.project&&r.project!==r.name?' · '+esc(r.project):''}</span>${eng?`<span>${esc(eng)}</span>`:''}`+
    (k&&k.proj?`<button type="button" data-islk="${esc(k.key)}">Open its card</button>`:'');
  chipAt(c,pt);
}
const islEng=p=>p?`${p.forward_score!=null?`Forward ${(+p.forward_score).toFixed(1)} · `:''}${p.timing||''}${p.cs_successful_pct!=null?` · ${Math.round(p.cs_successful_pct)}% of deals in profit`:''}`:'';
function selBox(o){   // the gold box round the picked building (drawn over everything)
  if(ISL.box){L3.scene.remove(ISL.box);ISL.box=null}
  if(o&&L3.ready){const T=TW.T,bx=new T.Box3().setFromObject(o);ISL.box=new T.Box3Helper(bx,0xf2bd55);ISL.box.material.depthTest=false;ISL.box.renderOrder=9;L3.scene.add(ISL.box)}
  if(LIVE.map)LIVE.map.triggerRepaint();
}
function chipAt(c,pt){   // beside the tap, inside the lens window (clear of the panels)
  c.hidden=false;c.classList.add('isl');
  const w=c.offsetWidth,hh=c.offsetHeight;
  const x=clamp(pt.x+14>LW.r-w-6?pt.x-w-14:pt.x+14,LW.l+6,LW.r-w-6),y=clamp(pt.y-hh-12,LW.t+6,LW.b-hh-6);
  c.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
}
// Creek Waters 1 and 2 on the map: picked like any island building (Raed, 10 Dec: tapping them stays on the new map).
// Their card: CW2 is home 4503's tower, so its card is the 4503 tab; CW1's is its row in the Projects list.
// The old 3D model (floors, homes, the view) opens only from the chip's own button.
const TWEK={cw2:'ATL-B-thrr7kzmu',cw1:'ATL-B-thrr7mp9b'};   // the towers' engine keys (pack v1.0.0: CW2-T, CW1-T)
function mapTwSel(id,pt){
  const t=TWT.find(x=>x.id===id);if(!t)return;
  ISL.sel='tw:'+id;selBox(L3.cm[id]&&L3.cm[id].g);
  const c=$('#bchip');if(!c)return;
  const k=ENG2.all&&ENG2.all[TWEK[id]],eng=islEng(k&&k.p);
  c.innerHTML=`<b>${esc(t.name)}</b><span>Emaar · ${t.floors} floors · ${progTxt(id,S.t)} · handover ${esc(t.hand)}</span>${eng?`<span>${esc(eng)}</span>`:''}`+
    `<button type="button" data-twk="${id}">${id==='cw2'?'Open home 4503':'Open its card'}</button><button type="button" class="tw3" data-tw3d="${id}">Floors and homes · 3D model</button>`;
  chipAt(c,pt);
}
function mapTwCard(id){
  if(id!=='cw2'){const k=ENG2.all&&ENG2.all[TWEK[id]];if(k&&k.proj)return islOpen(k.key)}
  V2.rp='home';try{localStorage.setItem(V2RPK,'home')}catch(x){}V2.psel=V2.phov=null;
  if(v2G(cur)!=='district'){stopTour();go(1)}else v2Render(shownL<0?cur:shownL,false);dirty=true;
}
// the card: the building in the Projects list of its project, at the district
function islOpen(key){
  const k=ENG2.all[key];if(!k||!k.proj)return;
  V2.rp='proj';try{localStorage.setItem(V2RPK,'proj')}catch(x){}V2.pjp=k.proj;V2.psel='b:'+k.key;V2.phov=null;
  if(v2G(cur)!=='district'){stopTour();go(1)}else v2Render(shownL<0?cur:shownL,false);
  setTimeout(()=>{const r=document.querySelector('#v2R .v2pi[aria-pressed="true"]')||document.querySelector('#v2R .v2pj');if(r)r.scrollIntoView({block:isPhone()?'start':'nearest',behavior:'smooth'})},80);dirty=true;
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
  c.classList.remove('isl');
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
// one click handler for the map: our towers and the island's buildings first (picked, with a chip), then any building of the base map
function liveClick(m){
  m.on('click',e=>{
    if(!LIVE.act||!LIVE.hands||S.meas.on)return;
    if(ISL.st===2){   // the 3D scene decides what is in front
      const h=l3Pick(e.point);
      if(h&&h.isl){bselClear();closeCard();islSelect(h.isl,e.point);return}
      if(ISL.sel)islSelect(null);
      if(h&&h.tw){bselClear();closeCard();mapTwSel(h.tw,e.point);return}
    }else{
      let hit=[];try{hit=m.queryRenderedFeatures(e.point,{layers:CWL})}catch(x){}
      if(ISL.sel)islSelect(null);
      if(hit.length){bselClear();closeCard();mapTwSel(hit[0].properties.tw,e.point);return}
    }
    let f=null;
    if(MAPSAT){try{f=m.queryRenderedFeatures(e.point,{layers:['bld']})[0]||null}catch(x){}if(f)bselSet(f,e.point);else bselClear();return}
    try{f=m.queryRenderedFeatures(e.point,{target:BTARGET})[0]||null}catch(x){}
    if(f&&f.properties&&f.properties.group!=='building-2d')bselSet(f,e.point);else bselClear();
  });
  m.on('movestart',e=>{if(e&&e.originalEvent){bselClear();if(ISL.sel)islSelect(null)}});
  // the map's buildings on the island, as their tiles come in
  let it=0;m.on('sourcedata',e=>{if(e&&e.sourceId==='streets'&&ISL.ring){clearTimeout(it);it=setTimeout(islHideBld,120)}});m.on('idle',()=>{if(ISL.ring)islHideBld()});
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
// The map draws at most 1.5 pixels per CSS pixel on a big screen (2 on a phone): a full Retina canvas is 4x the pixels for little gain
// with the labels off (Raed, 10 Dec: "the map is so slow")
function livePR(){const d=devicePixelRatio||1;return Math.min(d,innerWidth>=900?1.5:2)}
// The city's own buildings cast shadows only close in (from zoom 15.5): thousands of them in a shadow pass cost every frame
function liveShade(m){
  let on=null;const f=()=>{const v=m.getZoom()>=15.5;if(v===on)return;on=v;try{m.setPaintProperty('bld','fill-extrusion-cast-shadows',v);m.setPaintProperty('bld','fill-extrusion-ambient-occlusion-intensity',v?.35:0)}catch(e){}};
  m.on('zoomend',f);f();
}
// High up, the camera tilts less, so the view does not run to the horizon: far tiles are what showed as flat pale and grey patches
// while they loaded. The ground point it looks at stays where it was; the camera swings up round it.
const PCAP=alt=>alt>=3200?60:alt>=1400?60+(3200-alt)/1800*14:85;
function poseCap(P){
  const pc=PCAP(P.alt);if(!(P.pit>pc))return P;
  const a=P.pit*D2R,L=P.alt/Math.cos(a),d=P.alt*Math.tan(a),br=P.brg*D2R,te=P.e+d*Math.sin(br),tn=P.n+d*Math.cos(br),b=pc*D2R,h=L*Math.sin(b);
  return {...P,e:te-h*Math.sin(br),n:tn-h*Math.cos(br),alt:L*Math.cos(b),pit:pc};
}
function setPose(P){
  const m=LIVE.map;if(!m)return;P=poseCap(P);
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
      minZoom:8,maxZoom:20,maxPitch:85,fadeDuration:0,antialias:true,preserveDrawingBuffer:!!window.MB_PDB,pixelRatio:livePR()});   // MB_PDB: tests only, so screenshots catch the map
    map.addControl(new mapboxgl.AttributionControl({compact:true}),'bottom-left');
    LIVE.map=map;liveHands(false);
    map.on('move',()=>{dirty=true});
    // free hands keep the same low horizon high up
    map.on('zoom',()=>{if(LIVE.fly||LIVE.blend||LMD.tw)return;let c=85;try{c=Math.min(85,Math.round(PCAP(readPose().alt))+3)}catch(e){}if(map.getMaxPitch()!==c)try{map.setMaxPitch(c)}catch(e){}});
    // the lens's tags and callouts move in the map's own frame, so they never trail the map by a frame (the "glitching" when it moves)
    map.on('render',()=>{if(dirty&&typeof lensFrame==='function')lensFrame()});
    // the person took the camera: leave the flight path until they re-centre or pick a level
    map.on('movestart',e=>{if(e&&e.originalEvent&&LIVE.act){LIVE.off=true;LIVE.blend=null;LIVE.spin=false;stopTour();liveUI()}});
    map.on('error',e=>{
      const m=String(e&&e.error&&(e.error.message||e.error.status)||'');(window.__lensErr=window.__lensErr||[]).push(m.slice(0,200));
      // only a refusal before the map has loaded is fatal; a failed tile later just stays blank
      if(!LIVE.ok&&/401|403|token/i.test(m)){LIVE.err='The Mapbox token was refused';LIVE.on=false;LIVE.loading=false;liveUI()}
    });
    map.on('load',()=>{
      if(STD||window.MB_TEST){
        try{map.setTerrain(null)}catch(e){}   // Dubai is flat; the lens projects onto sea level
        if(STD){
          // the city's buildings: ours (the satellite style has none; the 3D city's are off), lit, casting shadows close in
          map.addSource('streets',{type:'vector',url:'mapbox://mapbox.mapbox-streets-v8'});
          map.addLayer({id:'bld',type:'fill-extrusion',source:'streets','source-layer':'building',minzoom:12,
            filter:['==',['get','extrude'],'true'],
            paint:{'fill-extrusion-color':['case',['boolean',['feature-state','select'],false],'#60a5fa',
                ['interpolate',['linear'],['get','height'],0,'#d3d9de',120,'#e4e9ed',300,'#f1f4f6']],
              'fill-extrusion-height':['case',['boolean',['feature-state','hide'],false],0,['get','height']],'fill-extrusion-base':['case',['boolean',['feature-state','hide'],false],0,['get','min_height']],'fill-extrusion-opacity':1,
              'fill-extrusion-cast-shadows':false,'fill-extrusion-ambient-occlusion-intensity':.35,'fill-extrusion-ambient-occlusion-radius':3}});
          liveShade(map);lmStyle(LMD.m);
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
  }catch(e){const m=String(e&&e.message||e).slice(0,70);(window.__lensErr=window.__lensErr||[]).push('liveMake '+String(e&&e.stack||e).slice(0,300));LIVE.loading=false;LIVE.on=false;LIVE.err='The live map could not start · '+m;liveUI()}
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
  if(LIVE.spin){if(F||LIVE.blend||!LIVE.act)LIVE.spin=false;else try{LIVE.map.setBearing(LIVE.map.getBearing()+dt*7)}catch(e){}}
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
// ---- the tool bar on the live map: every move is Mapbox's own camera, eased; the person has the camera after it (Re-centre brings the level back) ----
const mapNav=()=>!!(LIVE.act&&LIVE.ok&&LIVE.map&&!CASE.on&&!(GV&&GV.ph));
function liveNavDo(k){
  const m=LIVE.map;if(!m)return false;
  if(k==='back'||k==='home'){if(LIVE.off)liveRecentre();else if(!LIVE.fly&&!flying)liveFly(Math.min(cur,LTOP));return true}
  if(LIVE.fly||LIVE.blend||flying)return true;   // a flight is driving the camera
  const z=m.getZoom(),p=m.getPitch(),b=m.getBearing();
  const ease=o=>{stopTour();bselClear();LIVE.spin=false;LIVE.off=true;LIVE.blend=null;liveHands(true);m.easeTo({duration:reduce?0:650,essential:true,...o});liveUI();dirty=true};
  if(k==='in')ease({zoom:Math.min(20,z+1)});
  else if(k==='out')ease({zoom:Math.max(8,z-1)});
  else if(k==='tup')ease({pitch:Math.min(85,p+12)});
  else if(k==='tdn')ease({pitch:Math.max(0,p-12)});
  else if(k==='rl')ease({bearing:b-15});
  else if(k==='rr')ease({bearing:b+15});
  else if(k==='north')ease({bearing:0});
  else if(k==='d2'||(k==='dim'&&p>=20))ease({pitch:0});
  else if(k==='d3'||k==='dim')ease({pitch:60});
  else if(k==='spin'){const on=!LIVE.spin;stopTour();LIVE.off=true;LIVE.blend=null;liveHands(true);LIVE.spin=on;liveUI()}
  else return false;
  return true;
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
  l3World();   // the third world, the 3D model, on the same switch
}
function liveInit(){
  liveBind();
  window.__lens={get live(){return LIVE},get kase(){return CASE.on},isl:()=>({st:ISL.st,err:ISL.err,n:Object.keys(ISL.b).length,hid:ISL.hid.size,sel:ISL.sel,l3:!!L3.ready}),
    islTint:()=>({mode:islTintMode(),n:ISL.tn,tk:ISL.tk}),twAt:id=>{const g=L3.cm[id]&&L3.cm[id].g;if(!g||!L3.cam||!LIVE.map)return null;const T=TW.T,c=LIVE.map.getCanvas(),v=new T.Box3().setFromObject(g).getCenter(new T.Vector3()).project(L3.cam);return v.z>1?null:[(v.x+1)/2*c.clientWidth,(1-v.y)/2*c.clientHeight]},get tw(){return TW.on},islAt:id=>{const b=ISL.b[id];if(!b||!L3.cam||!LIVE.map)return null;const T=TW.T,c=LIVE.map.getCanvas(),v=new T.Box3().setFromObject(b.o).getCenter(new T.Vector3()).project(L3.cam);
      return v.z>1?null:[(v.x+1)/2*c.clientWidth,(1-v.y)/2*c.clientHeight]},islPickAt:(x,y)=>islPick({x,y}),pickAt:(x,y)=>l3Pick({x,y}),islIds:()=>Object.keys(ISL.b),mz:()=>LIVE.map&&{z:+LIVE.map.getZoom().toFixed(2),p:+LIVE.map.getPitch().toFixed(1),b:+LIVE.map.getBearing().toFixed(1)},get LW(){return LW},lm:()=>{const m=LIVE.map;return {m:LMD.m,lx:LMD.lx,gv:GV.ph,lv:!!GV.lv,M:+(GV.M||0).toFixed(2),pitch:m?Math.round(m.getPitch()):null,brg:m?Math.round(m.getBearing()):null,zoom:m?+m.getZoom().toFixed(2):null,lxOn:m?LXL.filter(id=>m.getLayer(id)&&m.getLayoutProperty(id,'visibility')==='visible'):[],gvm:document.body.classList.contains('gvm'),mlight:document.body.classList.contains('mlight')}},get cur(){return cur},get flying(){return flying},get K(){return [KX,KY]},pose:()=>LIVE.map&&readPose(),setT:t=>{setT(t);dirty=true},get t(){return S.t},go:(j,o)=>go(j,o||{}),get p(){return pos()},get n(){return L.length},xr:on=>xrToggle(on),bones:on=>bnToggle(on),bnMood:b=>bnMood(b),get bn(){return {st:BN.st,M:BN.M,want:BN.want,built:BN.built,err:BN.err,above:BN.above.length,view:BN.above.filter(x=>x.view).length,cnt:BN.cnt,sel:BN.sel}},bnPick:(x,y)=>bnPick(x,y),bnHF:v=>{BN.hf=v;if(BN.U)BN.U.uHF.value=v;BN.dirty=1;if(shownL>=0)renderIntel(shownL,false)},mt:()=>({st:MT.st,n:MT.sts.length,tn:MT.tn.length,x:!!MT.x,b:!!MT.b,bv:!!(MT.b&&MT.b.visible),lm:MT.lm,nb:MT.b?MT.b.children.length:0,lab:MT.lab.filter(e=>!e.hidden).map(e=>e.textContent)}),mtCars:()=>MT.tn.map(([m,l])=>[m.elements[12],m.elements[13],m.elements[14],l]),mtSt:n=>{const s=MT.sts.find(s=>s.n===n);return s&&[s.x,s.y,s.z]},mtDbg:()=>{const o=[];MT.b&&MT.b.traverse(m=>{if(m.isMesh&&m.material&&m.material.isMeshBasicMaterial)o.push([m.material.color.getHexString(),m.visible,m.material.opacity,m.userData.noAO?1:0,m.geometry.attributes.position.count])});return o},mtSel:n=>{const k=XM.sts.findIndex(s=>s.n===n);if(k<0)return false;if(BN.sel){BN.sel=null;bnHL()}XM.sel={k:'st',i:k};xmHL();if(shownL>=0)renderIntel(shownL,false);xmChip();return true},bnSel:o=>{BN.sel=o;bnHL();if(shownL>=0)renderIntel(shownL,false);bnChip()},get xrP(){return XR.P},get xm(){return {st:XM.st,sel:XM.sel,free:!!XF.C,anim:!!XF.anim,d:Math.round(XF.d),el:+XF.el.toFixed(2),n:XM.cells.length}},
  xfSet:o=>{xfStart();Object.assign(XF,o);xfApply()},get xf(){return {on:!!XF.C,d:XF.d,az:XF.az,el:XF.el,T:XF.T.slice(),tool:XF.tool,spin:XF.spin,hd:S.cam&&S.cam.hd,meas:!!S.meas.on}},xmPick:(x,y)=>xmPick(x,y),sun:m=>{XD.play=false;S.sunMin=m;sunRefresh();if(shownL>=0)renderIntel(shownL,false)},get xt(){return {st:XT.st,live:XT.live,n:XT.n,err:XT.err,traf:XM.roadMat&&XM.roadMat.uniforms.uTraf.value,p0:XT.lines[0]&&XT.lines[0].P.slice(0,2).map(q=>q.map(Math.round)),mesh:XT.mesh&&{vis:XT.mesh.visible,par:!!XT.mesh.parent,n:XT.mesh.geometry.index&&XT.mesh.geometry.index.count,da:XT.mat.uniforms.uDataA.value}}},xsNaN:(px)=>{const T=TW.T,W=XR.ren.domElement.width,H=XR.ren.domElement.height,rt=new T.WebGLRenderTarget(W,H,{type:T.FloatType});XR.ren.setRenderTarget(rt);XR.ren.setClearColor(0,0);XR.ren.clear();XR.ren.render(XR.scene,XR.cam);const b=new Float32Array(W*H*4);XR.ren.readRenderTargetPixels(rt,0,0,W,H,b);XR.ren.setRenderTarget(null);rt.dispose();let n=0,neg=0,big=0,mx=0;const pts=[];for(let i=0;i<b.length;i++){const v=b[i];if(v!==v){n++;if(pts.length<6)pts.push([(i>>2)%W,H-1-Math.floor((i>>2)/W),i&3])}else{if(v<-1e-4)neg++;if(v>8)big++;if(v>mx)mx=v}}const at=p=>{const i=((H-1-p[1])*W+p[0])*4;return Array.from(b.slice(i,i+4)).map(v=>+v.toFixed(3))};return {W,H,n,neg,big,mx:+mx.toFixed(2),pts,px:px?at(px):null,c:at([W>>1,H>>1])}},xsMask:(x0,y0,w,h)=>{const b=new Uint8Array(w*h);XR.ren.readRenderTargetPixels(XS.rt,x0,y0,w,h,b);let n=0;for(const v of b)if(v>127)n++;return {n,b:Array.from(b)}},get xs(){return {key:XS.key,a:+XS.a.toFixed(2),day:XR.U&&+XR.U.uDay.value.toFixed(2),win:XR.U&&+XR.U.uWin.value.toFixed(2),shk:XR.U&&+XR.U.uShK.value.toFixed(2),shb:XR.U&&XR.U.uShB.value.toArray().map(v=>Math.round(v))}},xmMetric:k=>{XM.prev=XM.metric;XM.metric=k;XM.mt0=performance.now();if(shownL>=0)renderIntel(shownL,false)},
  get xmdbg(){const o={};for(const k in XM.obj){const g=XM.obj[k];o[k]={v:g.visible,ch:g.children.map(c=>{const u=c.material&&c.material.uniforms,gm=c.geometry;return {vis:c.visible,n:gm&&(gm.index?gm.index.count:gm.attributes.position.count),inst:gm&&gm.instanceCount,da:u&&u.uDataA&&u.uDataA.value,vp:u&&u.uVP&&[u.uVP.value.x,u.uVP.value.y]}})}}
    return {o,rd:XM.rd.length,po:XM.po.length,sts:XM.sts.length,traf:XM.roadMat&&XM.roadMat.uniforms.uTraf.value,p0:XM.po[0],rd0:XM.rd[0]&&XM.rd[0].P.slice(0,2),home:[XR.U.uHome.value.x,XR.U.uHome.value.y],cam:S.cam&&[S.cam.x,S.cam.y,S.cam.z]}}};
  try{LIVE.on=MAP3D?!liveWhyNot():!ONE&&localStorage.getItem('atlas.live')==='1'&&!liveWhyNot()}catch(e){}
  liveUI();
  if(LIVE.on)liveLoad();
}
