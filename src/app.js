const CDN='https://d2ol7oe51mr4n9.cloudfront.net/user_39wvlc1C5jE8VjNzGYnopx5vE1b/';
// the new look for every layer (Raed, 3 Dec 2026: "improve everything"): only with ?bones until he approves it
const LK2=!/[?&]classic\b/.test(location.search);   // the new screen for everyone since 4 Dec 2026 (Raed: "yes"); ?classic still opens the old one
// each layer's own mark in the layer list, so the list is also the key
const SWS=b=>`<svg class="sw" viewBox="0 0 22 12" aria-hidden="true">${b}</svg>`;
const SW={
  xbld:SWS('<rect x="6" y="1.5" width="10" height="9" fill="rgba(95,224,255,.16)" stroke="#5fe0ff"/>'),
  xsun:SWS('<circle cx="11" cy="6" r="4.3" fill="#f5a524"/><path d="M11 1.7a4.3 4.3 0 0 1 0 8.6z" fill="#5a3a0c"/>'),
  xroad:SWS('<path d="M1 6h20" stroke="#7f95ab" stroke-width="3.2"/><path d="M3.5 6h4M12 6h3.5" stroke="#fff" stroke-width="1.1"/><path d="M17.5 6h2" stroke="#ff6a55" stroke-width="1.1"/>'),
  xmetro:SWS('<path d="M2 6h18" stroke="#9fb3c4" stroke-width="1"/><circle cx="5" cy="6" r="2.6" fill="#e8423f"/><circle cx="11" cy="6" r="2.6" fill="#2fb457"/><circle cx="17" cy="6" r="2.1" fill="none" stroke="#3b78e7" stroke-width="1.5"/>'),
  xgrid:SWS('<path d="M7 1.5h8l3.6 4.5-3.6 4.5H7L3.4 6z" fill="rgba(34,197,139,.38)" stroke="#22c58b"/>'),
  xlife:SWS('<circle cx="6" cy="6" r="4.2" fill="none" stroke="#22c58b"/><path d="M6 3.9v4.2M3.9 6h4.2" stroke="#22c58b" stroke-width="1.4"/><circle cx="16" cy="6" r="4.2" fill="none" stroke="#22c58b"/><circle cx="16" cy="5.3" r="1.9" fill="#22c58b"/>'),
  xzone:SWS('<rect x="3" y="1.5" width="16" height="9" fill="none" stroke="#5b8cff" stroke-width=".9"/><path d="M3 8.5l5.5-7M8 10.5l7.5-9M13 10.5l6-7.4" stroke="#5b8cff" stroke-width=".8"/>'),
  xair:SWS('<path d="M2 10.5a9 9 0 0 1 18 0" fill="none" stroke="#ff9a3c" stroke-width="1.3" stroke-dasharray="1.2 2"/><path d="M7.5 6l7-3.3-1.8 3.3 1.8 3.3z" fill="#e8f4ff"/>'),
  xwind:SWS('<path d="M2 3.5h11M6 7h13M3 10.5h8" stroke="#bfeaff" stroke-width="1.3" stroke-linecap="round"/>'),
  btag:SWS('<rect x="4" y="1.5" width="14" height="8" rx="1.5" fill="#fafaf7" stroke="#8b95a6" stroke-width=".8"/><path d="M7.5 5.5h7" stroke="#1b2130" stroke-width="1.1"/>'),
  bproj:SWS('<path d="M3 1.5v9" stroke="#e9eef5" stroke-width="2"/><path d="M6.5 4h12M6.5 8h8" stroke="#9fb3c4" stroke-width="1.2"/>'),
  bstat:SWS('<rect x="2" y="2" width="8" height="8" fill="#14a5d9"/><rect x="12.5" y="2.5" width="7.5" height="7.5" fill="none" stroke="#9fb3c4" stroke-dasharray="1.6 1.4"/>'),
  bdist:SWS('<path d="M2 6h18" stroke="#e9eef5" stroke-width="1.2" stroke-dasharray="3 2"/><path d="M20 3.5v5" stroke="#e9eef5" stroke-width="1.2"/>'),
  bfloor:SWS('<path d="M2 6h18" stroke="#1ec0ff" stroke-width="1.8"/>'),
  bview:SWS('<path d="M11 10.5L3 2h16z" fill="rgba(107,204,242,.35)" stroke="#6bccf2" stroke-width=".8"/>'),
  bring:SWS('<path d="M2 10.5a9 9 0 0 1 18 0M6 10.5a5 5 0 0 1 10 0" fill="none" stroke="#e9eef5" stroke-width=".9" stroke-dasharray="1.6 1.6"/>'),
  btree:SWS('<circle cx="11" cy="5.5" r="4" fill="#e9eef5"/><path d="M11 9v2.5" stroke="#e9eef5" stroke-width="1.4"/>'),
  bcity:SWS('<rect x="3" y="4.5" width="5" height="7" fill="#c9cfd6"/><rect x="9" y="1" width="5" height="10.5" fill="#e9eef5"/><rect x="15" y="5.5" width="4" height="6" fill="#c9cfd6"/>'),
};
const SRC={
  // the 4503 film: the approved flight to Creek Waters 2 (frames 0-240), then four 1080p moves down to home 4503 (240-732)
  in:{hi:CDN+'5aa7e7fa-189a-47b8-93ca-27d8f56f7854.mp4',lo:CDN+'3a840338-9c5d-4ef6-a864-8c6b94daa8f5.mp4'},
  out:{hi:CDN+'8f81d6fe-7f7c-4f94-b49d-3e6cd157254c.mp4',lo:CDN+'2c8c5ceb-974d-44a4-8b76-623850078f66.mp4'},
  poster:CDN+'84090710-635c-498c-b024-9a79dc36cf3c.jpg',
  label:'film 1080p · Dubai to home 4503'
};
const FPS=24,LAST=732;
const ONE=true;   // one mode: no 3D-world switch, no 'Open in 3D' badges
// the map first (Raed, 10 Dec 2026: "use the mapbox 3d map"): Dubai, Creek Harbour and Creek Waters 2 are the live Mapbox 3D map,
// free to zoom, turn and tilt; the photographic film is the optional case study tour down to home 4503. ?film keeps the film first
const MAP3D=!/[?&]film\b/.test(location.search);
// the second take is warped onto the end of the first to hide the seam; projected overlays get the same correction
const JOIN={f:240,s:1.0782,dx:-1.08,dy:-2.9,pre:40,post:0};   // after 240 the 4503 descent begins: new frames, no warp

// ---------- geo-reference: scene metres <-> world (solved on four landmarks, rms 20 m) ----------
const D2R=Math.PI/180,R2D=180/Math.PI,HROT=53.668,LAT0=25.20985,LON0=55.34825,SCL=1.0005;
const CT=Math.cos(-HROT*D2R),ST=Math.sin(-HROT*D2R),MLON=111320*Math.cos(LAT0*D2R),MLAT=110540;
const s2w=(x,y)=>[SCL*(x*CT-y*ST),SCL*(x*ST+y*CT)];
const dirS=(E,N)=>[E*CT+N*ST,-E*ST+N*CT];
const FAC=53.67,QIBLA=258.3,TWR=[193.1,261.3];

// ---------- layers ----------
const L=[
  {id:'dubai',name:'Dubai',short:'Dubai',kind:'City',f:0,focus:'unit',rings:[[1000,'1 km'],[2500,'2.5 km'],[5000,'5 km']],rr:9500,sub:'The city around home 4503 · Creek Waters 2, level 45',q:'Why Dubai, and why now?'},
  {id:'creek-harbour',name:'Dubai Creek Harbour',short:'Creek Harbour',kind:'District',f:120,focus:'harbour',rings:[[1000,'1 km'],[2000,'2 km']],rr:2400,sub:'Emaar master community on Dubai Creek, beside Ras Al Khor',q:'Why this district?'},
  {id:'creek-waters-2',name:'Creek Waters 2',short:'Creek Waters 2',kind:'Project',f:240,focus:'cw2',rings:[[50,'50 m'],[100,'100 m'],[200,'200 m']],rr:620,sub:'Emaar · Creek Island, Dubai Creek Harbour',q:'Is the project real, and on time?'},
  {id:'tower',name:'The tower',short:'Tower',kind:'Tower',f:372,focus:'unit',rings:[],rr:620,sub:'Creek Waters 2 · 54 floors · 196 m · the home is on level 45',q:'Where is the home in the tower?'},
  {id:'level-45',name:'Level 45',short:'Level 45',kind:'Floor',f:492,focus:'unit',rings:[],rr:150,sub:'Home 4503 · the west corner, 152 m up',q:'Which home is it?'},
  {id:'home-4503',name:'Home 4503',short:'4503',kind:'Home',f:612,focus:null,rings:[],rr:120,sub:'3 bedrooms · 1,552 ft² · AI render of the finished home',q:'What do I get?'},
  {id:'the-view',name:'The view',short:'View',kind:'View',f:732,focus:'burj',rings:[[1000,'1 km'],[2500,'2.5 km'],[5000,'5 km']],rr:9500,sub:'From the living room, west to Burj Khalifa',q:'What will I see every day?'}
];
const R=L.map(l=>l.f),TOP=L.length-1;
// what each layer locks on screen (priority order) and what it points to at the window edge
const LV=[
  {m:['unit','cwx','burj','rak','festival','ctower','marina','dwc','m_dt','m_bb','m_jd'],e:['dxb','sea','frame','difc','mamzar']},
  {m:['harbour','cw2','cw1','canal','rak','marina','dwc','m_dch','m_bb','m_dt'],e:['dxb','sea','burj','metro','festival','ctower','sisd','medi','uas','dis']},
  {m:['cw2','cw1','unit','harbour'],e:['dxb','sea','burj','metro','festival','ctower','rak','canal']},
  {m:['unit'],e:['burj','dxb','sea','ctower','festival']},
  {m:['unit'],e:['burj','dxb','sea','difc']},
  {m:['@rooms45'],e:['burj']},
  {m:['burj','difc','frame','etowers','m_dt','m_bb','m_jd','rak','creek','ctower'],e:['marina','sea','dwc']}
];
// wireframes the scanner draws on the real geometry
const TOWER=[-17.8,-64.3,0,29.2,-34.1,196.5],PODIUM=[-54,-72.4,0,100.6,1.6,17],UNITB=[-6.04,-4.31,0,6.04,5.73,3],SLIDER=[2.11,4.2,0,5.66,4.24,2.75];
// the twin tower, Creek Waters (phase one): footprint and height from the map, approximate
const TOWER1=[8.6,-122.6,0,53.6,-94.6,182];
// home 4503: the 3D model's corner home on level 45 (scene metres; the tower is square to the scene axes within 0.3°)
const H45=(()=>{const t=TWT[0],u=twUnit('03'),y0=twY(t,45),c=[[u.r[0],u.r[2]],[u.r[1],u.r[2]],[u.r[1],u.r[3]],[u.r[0],u.r[3]]].map(([X,Z])=>{const [e,n]=twWorld(t,X,Z);const [x,y]=dirS(e,n);return [x/SCL,y/SCL]});
  const xs=c.map(v=>v[0]),ys=c.map(v=>v[1]);return {box:[Math.min(...xs),Math.min(...ys),y0,Math.max(...xs),Math.max(...ys),y0+t.ftf],y0,t,u}})();
const UNIT45=H45.box;
const BOX=[[[-35,-35,0,35,35,420]],[TOWER,PODIUM,TOWER1],[TOWER,UNIT45,TOWER1],[],[UNIT45],[],[]];
// the two towers of the complex: their tags open the 3D world on that tower
const TW3=ONE?{}:{cw2:1,cw1:1,cwx:1};   // one mode: no 'Open in 3D' badges

// ---------- categories and place notes (sources live in intel.js) ----------
const CAT={land:'Landmarks',water:'Water',move:'Transport',life:'Daily life',sun:'Sun & light',mkt:'Market'};
const CK=Object.keys(CAT);
const PX={
  burj:['828 m, the world\'s tallest building. Downtown and Dubai Mall sit at its foot.','wikiburj'],
  difc:['Dubai International Financial Centre.','geo'],etowers:['Sheikh Zayed Road towers.','geo'],frame:['150 m landmark in Zabeel Park.','geo'],
  ctower:['Planned centrepiece of Dubai Creek Harbour. Redesign under way; the 2026 tender was delayed.','zwct'],
  festival:['Festival City Mall and waterfront, north across the water.','geo'],dcc:['Deira City Centre mall.','geo'],
  harbour:['Emaar master community on Dubai Creek, next to the Ras Al Khor sanctuary.','emaar'],
  cw2:['54 floors, 82% built at the July 2026 DLD inspection, handover December 2027.','dub1'],
  cw1:['Creek Waters, phase one: the twin tower 70 m south-west of Creek Waters 2. 50 floors, handover Q3 2027 (demo).','baycw'],
  cwx:['Creek Waters, phases one and two: two Emaar towers on Creek Island, 50 and 54 floors (demo).','baycw'],
  unit:['Creek Waters 2, level 45, the west corner. Its glass faces south-west and north-west.','geo'],
  sea:['Nearest open sea: where Dubai Creek meets the Arabian Gulf at Shindagha.','geo'],
  lamer:['Public beach in Jumeirah 1.','geo'],mamzar:['Beach park on the Gulf, Al Mamzar.','geo'],
  creek:['The creek channel west of Creek Island.','geo'],
  canal:['The canal in front of the unit, between Creek Island and the mainland. Water about 45 m from the balcony.','geo'],
  rak:['Ramsar wetland since 2007: 620 ha, flamingos in winter.','ramsar'],
  dxb:['95.2M passengers in 2025 (+3.1%), 291 destinations. About 10 minutes by car.','dmo'],
  metro:['Green Line, Al Jaddaf, across the creek. The Blue Line reaches Creek Harbour in September 2029.','ktblue'],
  dwc:['Al Maktoum International, Dubai South. About 40 minutes by car.','emaar'],marina:['About 25 minutes by car.','emaar'],
  sisd:['IB school, KHDA Very Good.','sisdsy'],uas:['American curriculum, KHDA Very Good.','pfs'],dis:['British and IB, KHDA Outstanding.','disbay'],
  medi:['280 beds, open 24/7, JCI accredited.','medi'],
  park:['Waterfront promenade and lawn in front of the unit.','geo'],pool:['Podium pools of Creek Waters 2.','geo'],gym:['Podium gym of Creek Waters 2.','geo'],
  m_dch:['Median ready-apartment price, Jul to Oct 2026, from DLD data.','wgavg'],m_dt:['Median ready-apartment price, Jul to Oct 2026, from DLD data.','wgavg'],
  m_bb:['Median ready-apartment price, Jul to Oct 2026, from DLD data.','wgavg'],m_jd:['DHCC Phase 2 median, Jul to Oct 2026, from DLD data.','wgavg']
};
// places that also have a full data card
const PMET={rak:'rakM',dxb:'dxb2025',metro:'blue',sisd:'sisd',uas:'uas',dis:'dis',medi:'mediM',ctower:'ctowerM',cw2:'cw2Prog',m_dch:'areaMed',m_dt:'areaMed',m_bb:'areaMed',m_jd:'areaMed',canal:'canalDist',park:'promenade',pool:'amenDist',gym:'amenDist',unit:'facing'};
const SCENEP=new Set(['harbour','cw2','unit','creek','canal','park','pool','gym','m_dch']);
const RL={burj:'BURJ',dxb:'DXB',sea:'GULF',frame:'FRAME',difc:'DIFC',etowers:'E.TOWERS',ctower:'C.TOWER',festival:'FESTIVAL',dcc:'CITY CTR',lamer:'LA MER',mamzar:'MAMZAR',creek:'CREEK',canal:'CANAL',rak:'RAS AL KHOR',metro:'METRO',sisd:'SISD',uas:'UAS',dis:'DIS',medi:'MEDICLINIC',park:'PROMENADE',pool:'POOLS',gym:'GYM',dwc:'DWC',marina:'MARINA'};
const MKT={m_dch:[2238,-6.4],m_dt:[2363,-9],m_bb:[1715,-7.3],m_jd:[1585,null]};
// the second tower of the complex, Creek Waters (phase one); position from the map, approximate
// the tag sits on the tower's south-east side, the part that shows beside Creek Waters 2 from the lens
POIS.push({id:'cw1',n:'Creek Waters',s:'CREEK WATERS',c:'land',p:[50,-104,72],w:[-69.1,-89.4],d:113.0,b:217.7,ll:[25.20904,55.34756],ax:0});
// both towers as one tag on the city view, where they are a few pixels apart
POIS.push({id:'cwx',n:'Creek Waters, both towers',s:'CREEK WATERS 1 + 2',c:'land',p:[17.97,-75.69,95],w:[-50.35,-59.35],d:77.8,b:220.3,ll:[25.20931,55.34775],ax:0});
const PI={};POIS.forEach(q=>{PI[q.id]=q});
const RM=PLAN.rooms.map((r,i)=>{const [a,b]=r.d.split('×').map(Number);const x=r.r;return {id:'r'+i,n:r.n,s:r.n,c:'land',p:[r.c[0],r.c[1],1.2],dims:r.d,area:a*b,room:r}});
RM.forEach(r=>{PI[r.id]=r});
const RM45=(()=>{const t=TWT[0],z=twY(t,45)+.45+1.2;return twLayout('03').rooms.filter(r=>['Living & dining','Kitchen','Bedroom 2'].includes(r[1])).map((r,i)=>{
  const [k,n,x0,x1,z0,z1]=r,[e,nn]=twWorld(t,(x0+x1)/2,(z0+z1)/2),[x,y]=dirS(e,nn),w=x1-x0,d=z1-z0;
  return {id:'h'+i,n,s:n,c:'land',p:[x/SCL,y/SCL,z],dims:`${w.toFixed(1)} × ${d.toFixed(1)}`,area:w*d,room:{n},h45:1}})})();
RM45.forEach(r=>{PI[r.id]=r});
const WSEG=[];PLAN.wallsS.forEach(w=>{for(let i=0;i<w.length;i+=2){const k=(i+2)%w.length;WSEG.push([w[i],w[i+1],w[k],w[k+1]])}});

// ---------- helpers ----------
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
const norm=a=>((a%360)+360)%360,rel=a=>((a%360)+540)%360-180;
const CARD=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
const card=b=>CARD[Math.floor(norm(b+11.25)/22.5)%16];
const fmD=m=>m>=20000?Math.round(m/1000)+' km':m>=1000?(m/1000).toFixed(1)+' km':m>=10?Math.round(m)+' m':m.toFixed(1)+' m';
const fmI=v=>Math.round(v).toLocaleString('en-US');
const fmT=t=>{t=Math.round(t);t=((t%1440)+1440)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
const fmB=b=>Math.round(b)+'° '+card(b);
const pct=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)+'%';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const phoneQ=matchMedia('(max-width:899px),(max-aspect-ratio:1/1)');
const isPhone=()=>phoneQ.matches;
const KEY='atlas-lens-v3';
const SUBS={},SUBOF={};LAYERS.forEach(g=>g.sub.forEach(s=>{s.g=g.g;SUBS[s.id]=s;(s.ids||[]).forEach(id=>{SUBOF[id]=s.id})}));
const S={vis:Object.fromEntries(Object.keys(SUBS).map(k=>[k,!SUBS[k].off])),solo:null,dens:'mid',preset:'all',gx:{},open:{},cnt:{},sunMin:null,cam:null,rr:L[0].rr,ping:0,wx:null,sea:null,hl:null,meas:{on:false,a:null,b:null},t:NOWT,play:false,tDirty:true,buyer:null};
try{const o=JSON.parse(localStorage.getItem(KEY+'.2')||'{}');if(o.vis)Object.assign(S.vis,o.vis);if(o.bnv!==2)for(const k in SUBS)if(SUBS[k].g==='bn')S.vis[k]=!SUBS[k].off;   // Bones' layers start from their new defaults
  if(o.dens)S.dens=o.dens;if(o.preset&&PRESETS[o.preset])S.preset=o.preset;if(o.gx)S.gx=o.gx;if(o.buyer&&BUY[o.buyer])S.buyer=o.buyer}catch(e){}
const save=()=>{try{localStorage.setItem(KEY+'.2',JSON.stringify({vis:S.vis,dens:S.dens,preset:S.preset,gx:S.gx,buyer:S.buyer,bnv:2}))}catch(e){}};
const isHud=k=>SUBS[k]&&SUBS[k].g==='hud';
const subOn=k=>{if(!k)return true;if(S.solo)return k===S.solo||(isHud(k)&&!!S.vis[k]);return !!S.vis[k]};
const poiOn=q=>q.room?true:subOn(SUBOF[q.id]);
const fxOn=subOn;
const grpOn=g=>{const x=LAYERS.find(y=>y.g===g);return !x||x.sub.some(s=>subOn(s.id))};

// ---------- camera: Blender path, sampled every 6 frames, Catmull-Rom between ----------
const NS=CAM.length/6;
const cr=(a0,a1,a2,a3,t)=>.5*(2*a1+(a2-a0)*t+(2*a0-5*a1+4*a2-a3)*t*t+(3*a1-a0-3*a2+a3)*t*t*t);
function camAt(p){
  p=clamp(p,0,LAST);
  const k=p/6,i=Math.min(NS-2,Math.floor(k)),t=k-i,g=(j,q)=>CAM[clamp(j,0,NS-1)*6+q],v=[];
  for(let q=0;q<6;q++)v.push(cr(g(i-1,q),g(i,q),g(i+1,q),g(i+2,q),t));
  const a=v[3]*D2R,b=v[4]*D2R,c=v[5]*D2R,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
  const M=[cc*cb,cc*sb*sa-sc*ca,cc*sb*ca+sc*sa,sc*cb,sc*sb*sa+cc*ca,sc*sb*ca-cc*sa,-sb,cb*sa,cb*ca];
  const fz=-M[8];
  return {x:v[0],y:v[1],z:v[2],M,p,hd:norm(Math.atan2(-M[2],-M[5])*R2D+HROT),pitch:Math.asin(clamp(fz,-1,1))*R2D};
}
const KX0=1/1.5,KY0=1/(2*.421875),NEAR=.08;let KX=KX0,KY=KY0;
function toCam(C,P){const dx=P[0]-C.x,dy=P[1]-C.y,dz=P[2]-C.z,M=C.M;return [dx*M[0]+dy*M[3]+dz*M[6],dx*M[1]+dy*M[4]+dz*M[7],-(dx*M[2]+dy*M[5]+dz*M[8])]}
function corr(p,x,y){
  if(LIVE.act||TW.on||XF.C)return [x,y];
  const J=JOIN;let w=0;
  if(p>J.f-J.pre&&p<=J.f)w=ease((p-J.f+J.pre)/J.pre);else if(p>J.f&&p<J.f+J.post)w=1-ease((p-J.f)/J.post);
  if(w<=0)return [x,y];
  const s=1+(J.s-1)*w;return [50+(x-50)*s+J.dx*w,50+(y-50)*s+J.dy*w];
}
let G={W:1,H:1,dw:1,dh:1,ox:0,oy:0},G0=G,LW={l:0,t:0,r:1,b:1};
const fx=x=>G.ox+x/100*G.dw,fy=y=>G.oy+y/100*G.dh;
function scr(C,q){const [u,v]=corr(C.p,(.5+q[0]/q[2]*KX)*100,(.5-q[1]/q[2]*KY)*100);return [fx(u),fy(v)]}
function prj(C,P){const q=toCam(C,P);if(q[2]<NEAR)return {front:false,q};const s=scr(C,q);return {front:true,q,X:s[0],Y:s[1]}}
const inLW=(X,Y,m=0)=>X>=LW.l+m&&X<=LW.r-m&&Y>=LW.t+m&&Y<=LW.b-m;
const camEN=C=>s2w(C.x,C.y);
function brgFrom(C,q){const [e,n]=camEN(C);return norm(Math.atan2(q.w[0]-e,q.w[1]-n)*R2D)}
function segX(ax,ay,bx,by,cx,cy,dx,dy){const d=(bx-ax)*(dy-cy)-(by-ay)*(dx-cx);if(Math.abs(d)<1e-9)return false;const t=((cx-ax)*(dy-cy)-(cy-ay)*(dx-cx))/d,u=((cx-ax)*(by-ay)-(cy-ay)*(bx-ax))/d;return t>1e-6&&t<1&&u>=0&&u<=1}
function blocked(C,P){for(const s of WSEG)if(segX(C.x,C.y,P[0],P[1],s[0],s[1],s[2],s[3]))return true;return false}
const lf=p=>{p=clamp(p,0,LAST);for(let k=0;k<TOP;k++)if(p<=R[k+1])return k+(p-R[k])/(R[k+1]-R[k]);return TOP};
const pf=x=>{x=clamp(x,0,TOP);const k=Math.min(TOP-1,Math.floor(x));return R[k]+(x-k)*(R[k+1]-R[k])};
const lg=(a,b,f)=>Math.exp(Math.log(a)+(Math.log(b)-Math.log(a))*f);

// ---------- sun: NOAA algorithm, Dubai time ----------
function sunPos(date){
  const jd=date.getTime()/864e5+2440587.5,T=(jd-2451545)/36525;
  const L0=(280.46646+T*(36000.76983+T*.0003032))%360,M=357.52911+T*(35999.05029-.0001537*T),e=.016708634-T*(.000042037+.0000001267*T),Mr=M*D2R;
  const C=Math.sin(Mr)*(1.914602-T*(.004817+.000014*T))+Math.sin(2*Mr)*(.019993-.000101*T)+Math.sin(3*Mr)*.000289;
  const om=125.04-1934.136*T,lam=L0+C-.00569-.00478*Math.sin(om*D2R);
  const eps=23+(26+(21.448-T*(46.815+T*(.00059-T*.001813)))/60)/60+.00256*Math.cos(om*D2R);
  const dec=Math.asin(Math.sin(eps*D2R)*Math.sin(lam*D2R)),y=Math.tan(eps*D2R/2)**2,L0r=L0*D2R;
  const eot=4*R2D*(y*Math.sin(2*L0r)-2*e*Math.sin(Mr)+4*e*y*Math.sin(Mr)*Math.cos(2*L0r)-.5*y*y*Math.sin(4*L0r)-1.25*e*e*Math.sin(2*Mr));
  const um=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;
  const tst=((um+eot+4*LON0)%1440+1440)%1440,ha=(tst/4-180)*D2R,lat=LAT0*D2R;
  const cz=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(ha),zen=Math.acos(clamp(cz,-1,1));
  return {el:90-zen*R2D,az:norm(Math.atan2(Math.sin(ha),Math.cos(ha)*Math.sin(lat)-Math.tan(dec)*Math.cos(lat))*R2D+180)};
}
const dxbNow=()=>{const t=new Date(Date.now()+4*36e5);return {y:t.getUTCFullYear(),m:t.getUTCMonth()+1,d:t.getUTCDate(),min:t.getUTCHours()*60+t.getUTCMinutes()+t.getUTCSeconds()/60,wd:t.getUTCDay()}};
const dxbDate=(y,m,d,min)=>new Date(Date.UTC(y,m-1,d)-4*36e5+min*6e4);
const FAC45=[234,324],glassLit=s=>s.el>-.833&&FAC45.some(f=>Math.abs(rel(s.az-f))<90);
const towerShade=s=>s.el>-.833&&s.az>=TWR[0]&&s.az<=TWR[1]&&s.el<72;
const DAYS={};
function dayOf(y,m,d){
  const key=y+'-'+m+'-'+d;if(DAYS[key])return DAYS[key];
  const st=2,P=[];for(let t=0;t<=1440;t+=st){const s=sunPos(dxbDate(y,m,d,t));P.push({t,el:s.el,az:s.az})}
  const ev=th=>{const r=[];for(let i=1;i<P.length;i++){const a=P[i-1].el-th,b=P[i].el-th;if(a<0&&b>=0)r.push({t:P[i-1].t+st*(-a/(b-a)),up:1});else if(a>=0&&b<0)r.push({t:P[i-1].t+st*(a/(a-b)),up:0})}return r};
  const win=f=>{const r=[];let s0=null;for(const p of P){if(f(p)){if(s0==null)s0=p.t}else if(s0!=null){r.push([s0,p.t]);s0=null}}if(s0!=null)r.push([s0,1440]);return r};
  const rs=ev(-.833),g6=ev(6),up=rs.find(e=>e.up),dn=rs.find(e=>!e.up);
  let noon=P[0];P.forEach(p=>{if(p.el>noon.el)noon=p});
  const rise=up?up.t:0,set=dn?dn.t:1440,at=t=>sunPos(dxbDate(y,m,d,t));
  const path=[];for(let t=Math.ceil(rise/10)*10;t<=set;t+=10)path.push(Object.assign({t},at(t)));
  return DAYS[key]={key,y,m,d,rise,set,riseAz:at(rise).az,setAz:at(set).az,noon:noon.t,noonEl:noon.el,
    gAm:(g6.find(e=>e.up)||{}).t,gPm:(g6.find(e=>!e.up)||{}).t,glass:win(glassLit),shade:win(towerShade),path,at};
}
function day(){const n=dxbNow();return dayOf(n.y,n.m,n.d)}
const sunT=()=>S.sunMin==null?dxbNow().min:S.sunMin;
const sunSel=()=>{const D=day(),t=sunT();return Object.assign({t},D.at(t))};
const winTxt=w=>w.length?w.map(x=>fmT(x[0])+'–'+fmT(x[1])).join(', '):'none';
function sunDir(az,el){const ce=Math.cos(el*D2R),[x,y]=dirS(Math.sin(az*D2R)*ce,Math.cos(az*D2R)*ce);return [x,y,Math.sin(el*D2R)]}

// ---------- DOM refs ----------
const vin=$('#vin'),vout=$('#vout'),stage=$('#stage'),load=$('#load'),bar=$('#bar'),lmsg=$('#lmsg'),buf=$('#buf');
const geo=$('#geo'),grings=$('#grings'),gbox=$('#gbox'),glines=$('#glines'),sunpath=$('#sunpath'),hl=$('#hl'),lwr=$('#lwr');
const marksEl=$('#marks'),holo=$('#holo'),sunm=$('#sunm'),win=$('#win'),sweepEl=$('#sweep'),swt=$('#swt');
const cmp=$('#cmp'),hdgv=$('#hdgv'),hdgc=$('#hdgc'),rdr=$('#rdr'),rrng=$('#rrng'),tele=$('#tele');
const layersEl=$('#layers'),lgEl=$('#lg'),qIn=$('#q'),qres=$('#qres'),measB=$('#measB'),measR=$('#measR'),depthEl=$('#depth'),stopsEl=$('#dstops'),mk=$('#dmk'),intel=$('#intel'),ih=$('#ih'),ib=$('#ib'),dcard=$('#card'),sr=$('#sr');
const tourB=$('#tour'),fsB=$('#fs'),sndB=$('#snd'),pnlB=$('#pnl');
const V=d=>d==='in'?vin:vout;
const say=t=>{sr.textContent='';setTimeout(()=>{sr.textContent=t},30)};
let active='in',fdir='in',target=-1,flying=false,scrubbing=false,ready=false,token=0,want=0,touring=false,tourT=0,dirty=true,lastP=-1,shownL=-1,lockedAt=0;
const hashIdx=()=>L.findIndex(l=>'#'+l.id===location.hash);
let cur=Math.max(0,hashIdx());

// ---------- layout ----------
function measure(){
  const r=stage.getBoundingClientRect(),W=r.width,H=r.height,sc=Math.max(W/16,H/9);
  G0={W,H,dw:16*sc,dh:9*sc,ox:(W-16*sc)/2,oy:(H-9*sc)/2};if(LIVE.map){const k=W+'x'+H;if(LIVE.rk!==k){LIVE.rk=k;LIVE.map.resize();liveFov()}}liveGeom();   // resized only when its box changed: a panel's re-draw must not stall a camera move
  if(isPhone()){LW={l:8,t:104,r:W-8,b:H-10};
    // map first (liquid glass): the map fills the screen; the lens window runs from under the level scale to the sheet's peek
    if(lqPhone()){const lv=$('#v2lvl'),sh=$('#v2sheet'),t=lv&&lv.offsetParent?Math.round(lv.getBoundingClientRect().bottom)+8:104,b=sh?sh.offsetTop-12:H-10;
      LW={l:8,t,r:W-8,b:Math.max(t+140,Math.min(H-10,b))}}}
  else{
    const B=document.body.classList,lk=B.contains('lk2');
    if(lk&&B.contains('v3')){ // version 2: the map's window runs from the answer column to the tools (or the open inspector), above the dock
      const cL=$('#v2L'),cR=$('#v2R'),nv=$('#v2nav'),dk=$('#v3dock');
      LW={l:B.contains('v2fL')||!cL.offsetWidth?36:cL.offsetLeft+cL.offsetWidth+20,t:132,r:!B.contains('v2fR')&&cR.offsetWidth?cR.offsetLeft-20:nv&&nv.offsetWidth?nv.offsetLeft-16:W-36,b:(dk&&dk.offsetTop?dk.offsetTop:H-196)-12};
    }else if(lk){ // layout edges, not the sliding transform, so a column that is folding counts as folded at once
      const cL=$('#v2L'),cR=$('#v2R'),kp=$('#v2kp'); // the film starts under the four numbers (two-line labels on an iPad)
      LW={l:B.contains('v2fL')||!cL.offsetWidth?36:cL.offsetLeft+cL.offsetWidth+20,t:Math.max(178,kp&&kp.offsetHeight?kp.offsetTop+kp.offsetHeight+10:0),r:B.contains('v2fR')||!cR.offsetWidth?W-36:cR.offsetLeft-20,b:H-96};
    }else{
      const a=layersEl.getBoundingClientRect(),b=intel.getBoundingClientRect(),pn=!B.contains('nopanel');
      LW={l:a.right+20,t:120,r:(pn?b.left:W-16)-20,b:H-158};
    }
  }
  Object.assign(win.style,{left:LW.l+'px',top:LW.t+'px',width:(LW.r-LW.l)+'px',height:(LW.b-LW.t)+'px'});
  Object.assign(sweepEl.style,{left:LW.l+'px',top:LW.t+'px',width:(LW.r-LW.l)+'px',height:(LW.b-LW.t)+'px'});
  sweepEl.style.setProperty('--sh',(LW.b-LW.t+80)+'px');
  lwr.setAttribute('x',LW.l);lwr.setAttribute('y',LW.t);lwr.setAttribute('width',LW.r-LW.l);lwr.setAttribute('height',LW.b-LW.t);
  geo.setAttribute('viewBox',`0 0 ${W} ${H}`);fitDepth();
  for(const el of Object.values(MK))el._w=0;
  sizeCanvas(cmp);sizeCanvas(rdr);RAD.key='';dirty=true;xrSize();
}
function sizeCanvas(c){const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}c._d=d}

// ---------- markers ----------
const MK={};
const ARR='<svg viewBox="0 0 22 22"><path d="M8 5l7 6-7 6"/></svg>';
function line2(q){
  if(MKT[q.id]){const m=MKT[q.id];return `AED ${fmI(m[0])}/ft²${m[1]!=null?` <em class="${m[1]<0?'dn':'up'}">${pct(m[1])}</em>`:''}`}
  if(q.room)return `${q.dims} m · ${q.area.toFixed(1)} m²`;
  if(q.id==='unit')return 'Home · level 45';
  if(q.id==='harbour')return 'District · Emaar';
  if(q.id==='cw2')return `54 floors · ${progTxt('cw2',S.t)}`;
  if(q.id==='cw1')return `50 floors · ${progTxt('cw1',S.t)} · demo`;
  if(q.id==='cwx')return '2 towers · 104 floors';
  return `${fmD(q.d)} · ${fmB(q.b)}${q.ax?' ≈':''}`;
}
function mkEl(q){
  const el=document.createElement('div');
  el.className='mk'+(q.ax?' ax':'')+(q.c==='mkt'?' mkt':'')+(TW3[q.id]||q.id==='unit'?' pj':'');el.style.setProperty('--c',`var(--${q.c})`);
  el.innerHTML=`<i class="rt"><svg viewBox="0 0 16 16"><path d="M1 5V1h4M11 1h4v4M15 11v4h-4M5 15H1v-4"/></svg></i><i class="ld"></i><div class="ar">${ARR}</div><div class="lb" data-id="${q.id}"${TW3[q.id]?` title="Open ${esc(q.n)} in 3D"`:''}><b>${esc(q.s)}</b><span>${line2(q)}</span>${TW3[q.id]?'<u class="t3">Open in 3D ›</u>':''}</div>`;
  el._lb=el.querySelector('.lb');el._ld=el.querySelector('.ld');el._ar=el.querySelector('.ar');el._on=false;el._w=0;
  marksEl.appendChild(el);MK[q.id]=el;return el;
}
POIS.forEach(mkEl);RM.forEach(mkEl);RM45.forEach(mkEl);
const SPOT={}; // where each mark landed this frame, for data lines
let BNBOX=null;   // Bones's own labels this frame (bones.js): the marks keep clear of them
function updMarks(C,j,lv0){
  const lv=lv0||LV[j],placed=[],used=new Set(),dn=DENS[S.dens]||DENS.mid,calm=LIVE.act&&MAPSTD&&S.dens==='mid';   // the bright live map reads better with fewer tags
  // the new screen (?bones): fewer tags, so the numbered callouts carry the story
  // quiet map (Raed, 4 Dec): two place tags and one edge pointer by default; zooming in close brings the rest; a tapped dot shows its tag
  const qt=v2Quiet(),pk=v2On()&&V2.peek&&performance.now()-V2.peek.t<8000?V2.peek.id:null;
  const maxLab=Math.min(v2On()?(qt?2:isPhone()?3:4):99,isPhone()?Math.min(calm?4:5,dn[0]):calm?Math.min(5,dn[0]):dn[0]),maxE=Math.min(v2On()?(qt?(isPhone()?0:1):2):99,!fxOn('edges')?0:isPhone()?Math.min(3,dn[1]):calm?Math.min(3,dn[1]):dn[1]);
  const foc=lv0?null:L[j].focus,showHolo=!v2On()&&!flying&&!scrubbing&&ready&&!isPhone();
  for(const k in SPOT)delete SPOT[k];
  const hb=!v2On()&&holo.classList.contains('on')&&holo._box?holo._box:null;if(hb)placed.push(hb);for(const b of v2Boxes())placed.push(b);
  const cb=twCTABox();if(cb)placed.push(cb);
  if(TW.on&&LM.flBox)placed.push(LM.flBox);   // the 3D model's floor tape
  if(TW.on&&TW.uBox)placed.push(TW.uBox);     // and the chosen home's tag
  if(BNBOX)for(const b of BNBOX)placed.push(b);
  if(v2On()&&CONBOX)placed.push(CONBOX);
  let nl=0,ne=0;const edges=[],marks=[];
  const ids=[];lv.m.forEach(id=>{if(id==='@rooms')RM.forEach(r=>ids.push([r.id,1]));else if(id==='@rooms45')RM45.forEach(r=>ids.push([r.id,1]));else ids.push([id,1])});lv.e.forEach(id=>ids.push([id,0]));
  // pass 1: who is on screen, who points from the edge
  for(const [id,isM] of ids){
    if(used.has(id)||v2Skip(id))continue;const q=PI[id];if(!q)continue;
    const core=id==='unit'||id===foc||id===pk;
    if(!core&&!poiOn(q))continue;
    used.add(id);
    const P=q.p,r=prj(C,P);
    if(q.room){if(r.front&&inLW(r.X,r.Y,8)&&!blocked(C,P)&&r.q[2]>=.9)marks.push([id,r]);continue}
    const occl=false;   // B203's walls no longer stand between the camera and anything
    if(r.front&&!occl&&inLW(r.X,r.Y,6)){marks.push([id,r]);continue}
    if(isM&&!core&&!lv.e.includes(id))continue;
    edges.push([id,r]);
  }
  marks.forEach(([id,r])=>placed.push({x:r.X-9,y:r.Y-9,w:18,h:18}));
  if(pk){const i=marks.findIndex(m=>m[0]===pk);if(i>0)marks.unshift(marks.splice(i,1)[0])}
  // pass 2: labels, in priority order, clear of every reticle and of the holo tag
  for(const [id,r] of marks){
    const lab=!(showHolo&&id===foc&&j!==4);let v=null;
    if(lab&&(nl<maxLab+(pk?1:0)||id===pk)){v=placeLabel(MK[id],r.X,r.Y,placed,!!TW3[id]);
      if(!v&&id===pk){const tmp=[];v=placeLabel(MK[id],r.X,r.Y,tmp,true)||clampLabel(MK[id],r.X,r.Y);placed.push(...tmp)}   // a tapped dot always shows its tag, even over a crowded spot
      if(v)nl++}
    setMark(MK[id],'m',r.X,r.Y,v,lab&&!!v);SPOT[id]=[r.X,r.Y,'m'];
  }
  const ov=(p,q)=>p.x<q.x+q.w+3&&p.x+p.w+3>q.x&&p.y<q.y+q.h+3&&p.y+p.h+3>q.y;
  for(const [id,r] of edges){
    if(ne>=maxE)break;
    const cx=(LW.l+LW.r)/2,cy=(LW.t+LW.b)/2;let dx,dy;
    if(r.front){dx=r.X-cx;dy=r.Y-cy}else{dx=r.q[0];dy=-r.q[1];if(Math.abs(dx)<1e-6&&Math.abs(dy)<1e-6)dy=1}
    const hw=(LW.r-LW.l)/2-22,hh=(LW.b-LW.t)/2-22,s=Math.min(Math.abs(dx)>1e-9?hw/Math.abs(dx):1e9,Math.abs(dy)>1e-9?hh/Math.abs(dy):1e9);
    let X=cx+dx*s,Y=cy+dy*s;const side=Math.abs(X-cx)>=hw-1?(X>cx?'r':'l'):(Y>cy?'b':'t');
    const el=MK[id],[w,h]=lbSize(el);
    const lb=(X,Y)=>{let x=X-w/2,y=Y-h/2;if(side==='r')x=X-w-16;else if(side==='l')x=X+16;else if(side==='t')y=Y+16;else y=Y-h-16;return {x,y,w,h}};
    let ok=false;
    for(let k=0;k<9;k++){
      const bb=lb(X,Y),ab={x:X-12,y:Y-12,w:24,h:24};
      if(inLW(X,Y,6)&&bb.x>=LW.l&&bb.x+w<=LW.r&&bb.y>=LW.t&&bb.y+h<=LW.b&&!placed.some(b=>ov(b,bb)||ov(b,ab))){ok=true;break}
      const st=(k+1)*(k%2?-1:1);if(side==='l'||side==='r')Y+=st*(h+6);else X+=st*(w+12);
    }
    if(!ok)continue;
    setEdge(el,X,Y,Math.atan2(dy,dx),side);placed.push(lb(X,Y),{x:X-12,y:Y-12,w:24,h:24});SPOT[id]=[X,Y,'e'];ne++;
  }
  for(const id in MK){if(!SPOT[id]&&MK[id]._on){MK[id].classList.remove('on');MK[id]._on=false}}
  const hid=S.hl&&performance.now()-S.hl.t<4200?S.hl.id:null;
  for(const id in MK)MK[id].classList.toggle('hl',id===hid&&!!SPOT[id]);
  const cnt={};for(const id in SPOT){const k=SUBOF[id];if(k)cnt[k]=(cnt[k]||0)+1}
  const sig=JSON.stringify(cnt);if(sig!==S.cntSig){S.cntSig=sig;S.cnt=cnt;layerCounts()}
  if(v2On()&&!lv0)V2.taken=placed;   // the buyer's layer (filters.js) places its marks clear of these
}
function lbSize(el){if(!el._w){el._w=el._lb.offsetWidth||120;el._h=el._lb.offsetHeight||34}return [el._w,el._h]}
// far: the towers' tags may also sit further out on a longer leader when the near spots are taken
function placeLabel(el,X,Y,placed,far){
  const [w,h]=lbSize(el),opts=X>(LW.l+LW.r)/2+60?[[-1,-1],[1,-1],[-1,1],[1,1]]:[[1,-1],[-1,-1],[1,1],[-1,1]];
  for(const s of far?[1,2.6]:[1])for(const [dx,dy] of opts){
    const ex=dx*20*s,ey=dy*18*s,x=X+(dx>0?ex:ex-w),y=Y+ey-h/2;
    if(x<LW.l+2||x+w>LW.r-2||y<LW.t+2||y+h>LW.b-2)continue;
    if(placed.some(b=>!(b.x===X-9&&b.y===Y-9)&&x<b.x+b.w+4&&x+w+4>b.x&&y<b.y+b.h+3&&y+h+3>b.y))continue;
    placed.push({x,y,w,h});return {dx,dy,s,x:x-X,y:y-Y};
  }
  return null;
}
// the last resort for a tapped dot near the film's edge: the tag pushed inside the window
function clampLabel(el,X,Y){const [w,h]=lbSize(el),x=Math.max(LW.l+2,Math.min(LW.r-2-w,X+20)),y=Math.max(LW.t+2,Math.min(LW.b-2-h,Y-18-h/2));return {dx:x+w/2>=X?1:-1,dy:y+h/2>=Y?1:-1,s:1,x:x-X,y:y-Y}}
function setMark(el,mode,X,Y,v,lab){
  el.classList.remove('e');el.classList.toggle('nl',!lab);
  el.style.transform=`translate3d(${X.toFixed(1)}px,${Y.toFixed(1)}px,0)`;
  if(lab&&v){el._lb.style.transform=`translate(${v.x.toFixed(1)}px,${v.y.toFixed(1)}px)`;el._ld.style.width=Math.round(26*(v.s||1))+'px';el._ld.style.transform=`rotate(${Math.atan2(v.dy*18,v.dx*20)*R2D}deg)`}
  if(!el._on){el.classList.add('on');el._on=true}
}
function setEdge(el,X,Y,ang,side){
  el.classList.add('e');el.classList.remove('nl');
  el.style.transform=`translate3d(${X.toFixed(1)}px,${Y.toFixed(1)}px,0)`;
  el._ar.style.transform=`rotate(${(ang*R2D).toFixed(1)}deg)`;
  const [w,h]=lbSize(el);let x=-w/2,y=-h/2;
  if(side==='r')x=-w-16;else if(side==='l')x=16;else if(side==='t')y=16;else y=-h-16;
  el._lb.style.transform=`translate(${x}px,${y}px)`;
  if(!el._on){el.classList.add('on');el._on=true}
}

// ---------- hero tag: one big answer per layer (built in the v4 section) ----------
function renderHolo(j){
  if(TW.on)return;
  if(holo._j!==j)holo._opt=null;
  holo.innerHTML=heroHTML(j);
  holo._w=holo.offsetWidth;holo._h=holo.offsetHeight;holo._j=j;holo._t=S.t;
}
function placeHolo(C,j){
  const show=!flying&&!scrubbing&&ready&&shownL===j&&!isPhone();
  if(!show){holo.classList.remove('on');holo._box=null;hl.setAttribute('x1',0);hl.setAttribute('x2',0);hl.setAttribute('y1',0);hl.setAttribute('y2',0);return}
  if(holo._j!==j||holo._t!==S.t)renderHolo(j);
  const w=holo._w||268,h=holo._h||150;let x,y,ax=null,ay=null;
  const foc=L[j].focus;
  // keep clear of the Enter-3D button and of the towers' tags (other than the one this tag is about)
  const cb=twCTABox(),avoid=cb?[cb]:[];
  for(const id in TW3){if(id===foc)continue;const r=prj(C,PI[id].p);if(r.front&&inLW(r.X,r.Y,0))avoid.push({x:r.X-40,y:r.Y-30,w:80,h:60})}
  const free=([a,b])=>a>=LW.l+8&&a+w<=LW.r-8&&b>=LW.t+8&&b+h<=LW.b-8&&!avoid.some(q=>a<q.x+q.w&&a+w>q.x&&b<q.y+q.h&&b+h>q.y);
  if(foc){
    const r=prj(C,PI[foc].p);
    if(!r.front||!inLW(r.X,r.Y,4)){holo.classList.remove('on');holo._box=null;return}
    ax=r.X;ay=r.Y;
    // beside the subject first, then the window's corners; the last good choice wins ties so the tag does not hop
    const opts=[[ax+48,ay-h-38],[ax-48-w,ay-h-38],[ax+48,ay+40],[ax-48-w,ay+40],[LW.l+18,LW.t+18],[LW.r-w-18,LW.t+18],[LW.l+18,LW.b-h-18],[LW.r-w-18,LW.b-h-18]];
    let k=holo._opt!=null&&free(opts[holo._opt])?holo._opt:opts.findIndex(free);
    if(k>=0){[x,y]=opts[k];holo._opt=k}
    else{
      holo._opt=null;
      x=ax+48;y=ay-h-38;
      if(x+w>LW.r-8)x=ax-48-w;
      if(x<LW.l+8)x=LW.l+8;
      if(y<LW.t+8)y=Math.min(ay+40,LW.b-h-8);
      if(y+h>LW.b-8)y=LW.b-h-8;
      if(cb&&x<cb.x+cb.w&&x+w>cb.x&&y<cb.y+cb.h&&y+h>cb.y){
        if(cb.y-h-8>=LW.t+8)y=cb.y-h-8;
        else x=ax<cb.x+cb.w/2?Math.max(LW.l+8,cb.x-w-12):Math.min(LW.r-w-8,cb.x+cb.w+12);
      }
    }
  }else{x=LW.l+18;y=LW.t+18}
  holo.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
  holo._box={x,y,w,h};
  if(ax!=null){const tx=ax<x?x:x+w,ty=clamp(ay,y+12,y+h-12);hl.setAttribute('x1',ax);hl.setAttribute('y1',ay);hl.setAttribute('x2',tx);hl.setAttribute('y2',ty)}
  else{hl.setAttribute('x1',0);hl.setAttribute('x2',0);hl.setAttribute('y1',0);hl.setAttribute('y2',0)}
  holo.classList.add('on');
}

// ---------- projected geometry: rings, wireframes, data lines, sun ----------
const RINGS=[0,1,2].map(()=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('class','rg');grings.appendChild(p);const t=document.createElementNS('http://www.w3.org/2000/svg','text');t.setAttribute('class','rgt');grings.appendChild(t);return [p,t]});
const BXP=[0,1,2].map(()=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('pathLength','1');gbox.appendChild(p);return p});
const DLN=[0,1,2,3,4].map(()=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('class','dl');glines.appendChild(p);const t=document.createElementNS('http://www.w3.org/2000/svg','text');t.setAttribute('class','dlt');glines.appendChild(t);return [p,t]});
function pathFrom(C,pts){
  let d='',pen=false,best=null;
  for(const P of pts){const q=toCam(C,P);if(q[2]<NEAR){pen=false;continue}const [X,Y]=scr(C,q);if(Math.abs(X)>3e4||Math.abs(Y)>3e4){pen=false;continue}d+=(pen?'L':'M')+X.toFixed(1)+' '+Y.toFixed(1);pen=true;if(inLW(X,Y,14)&&X<LW.r-70&&(!best||Y>best[1]))best=[X,Y]}
  return {d,best};
}
function edgeSeg(C,A,B){
  let a=toCam(C,A),b=toCam(C,B);
  if(a[2]<NEAR&&b[2]<NEAR)return '';
  if(a[2]<NEAR){const t=(NEAR-a[2])/(b[2]-a[2]);a=[lerp(a[0],b[0],t),lerp(a[1],b[1],t),NEAR]}
  else if(b[2]<NEAR){const t=(NEAR-b[2])/(a[2]-b[2]);b=[lerp(b[0],a[0],t),lerp(b[1],a[1],t),NEAR]}
  const [x1,y1]=scr(C,a),[x2,y2]=scr(C,b);
  if(Math.max(Math.abs(x1),Math.abs(y1),Math.abs(x2),Math.abs(y2))>3e4)return '';
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
}
function boxPath(C,b){
  const [x0,y0,z0,x1,y1,z1]=b,v=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  const E=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
  return E.map(e=>edgeSeg(C,v[e[0]],v[e[1]])).join('');
}
const SVGN='http://www.w3.org/2000/svg',gwalk=$('#gwalk'),gmeas=$('#gmeas'),gmeast=$('#gmeast');
const WRING=[0,1].map(()=>{const p=document.createElementNS(SVGN,'path');p.setAttribute('class','wk');gwalk.appendChild(p);const t=document.createElementNS(SVGN,'text');t.setAttribute('class','wkt');gwalk.appendChild(t);return [p,t]});
function ringSet(C,els,rs){
  els.forEach(([p,t],i)=>{
    const rr=rs[i];if(!rr){p.setAttribute('d','');t.textContent='';return}
    const pts=[];for(let k=0;k<=120;k++){const a=k/120*2*Math.PI;pts.push([rr[0]*Math.sin(a),rr[0]*Math.cos(a),0])}
    const o=pathFrom(C,pts);p.setAttribute('d',o.d);
    if(o.best){t.setAttribute('x',o.best[0]+6);t.setAttribute('y',o.best[1]-6);t.textContent=rr[1].toUpperCase()}else t.textContent='';
  });
}
function updGeo(C,j){
  ringSet(C,RINGS,fxOn('rings')?L[j].rings:[]);
  ringSet(C,WRING,fxOn('walk')&&j>=1&&j<=2&&!flShow(j)?[[400,'5 min walk'],[800,'10 min walk']]:[]);
  // wireframes on real geometry; on the bright live map the towers are solid glass of their own, so only the rest is drawn
  const bs=fxOn('wire')?BOX[j].filter(b=>!LIVE.act||MAPSAT||(b!==TOWER&&b!==TOWER1&&b!==PODIUM)):[];
  BXP.forEach((p,i)=>{const b=bs[i];p.setAttribute('d',b?boxPath(C,b):'');p.setAttribute('class','bx'+(b===TOWER1?' t2':i?' f':''))});
  if((j===1||j===2)&&fxOn('wire')&&S.t<BUILD0)BXP[0].classList.add('ghost');   // (conFill runs first now, before the tags)
  gravGeo(C,j);progTags();if(LIVE.act)liveTowerSync();
  // data lines from the unit to the reference landmarks
  const u=SPOT.unit,pairs=fxOn('lines')&&j<=2?[['burj','land','icons'],['dxb','move','air'],['sea','water','sea']]:[];
  DLN.forEach(([p,t],i)=>{
    const pr=pairs[i],to=pr&&SPOT[pr[0]];t.textContent='';
    if(!u||!to||!subOn(pr[2])){p.setAttribute('d','');return}
    p.setAttribute('d',`M${u[0].toFixed(1)} ${u[1].toFixed(1)}L${to[0].toFixed(1)} ${to[1].toFixed(1)}`);p.style.stroke=`var(--${pr[1]})`;
  });
  measLine(C);
  // the sun and its path today
  const D=day(),far=1e6;
  const xs=xsOn();
  if(fxOn('sunpath')||xs)sunpath.setAttribute('d',pathFrom(C,D.path.map(s=>{const d=sunDir(s.az,s.el);return [C.x+d[0]*far,C.y+d[1]*far,C.z+d[2]*far]})).d);
  else sunpath.setAttribute('d','');
  const s=sunSel();
  if((fxOn('sunnow')||xs)&&s.el>-1){
    const d=sunDir(s.az,s.el),r=prj(C,[C.x+d[0]*far,C.y+d[1]*far,C.z+d[2]*far]);
    if(r.front&&inLW(r.X,r.Y,10)){sunm.style.transform=`translate3d(${r.X.toFixed(1)}px,${r.Y.toFixed(1)}px,0)`;sunm.querySelector('span').textContent=`SUN ${fmT(s.t)} · ALT ${Math.round(s.el)}° · ${fmB(s.az)}`;sunm.classList.add('on');return}
  }
  sunm.classList.remove('on');
}
function measLine(C){
  const M=S.meas;
  if(!M.on||!M.a||!M.b){gmeas.setAttribute('d','');gmeast.textContent='';return}
  const pa=prj(C,M.a.p),pb=prj(C,M.b.p);
  if(!pa.front||!pb.front){gmeas.setAttribute('d','');gmeast.textContent='';return}
  gmeas.setAttribute('d',`M${pa.X.toFixed(1)} ${pa.Y.toFixed(1)}L${pb.X.toFixed(1)} ${pb.Y.toFixed(1)}`);
  const de=M.b.w[0]-M.a.w[0],dn=M.b.w[1]-M.a.w[1];
  const lx=pb.X+(pb.X>=pa.X?10:-10),ly=pb.Y+(pb.Y>=pa.Y?16:-8);gmeast.setAttribute('x',lx.toFixed(1));gmeast.setAttribute('y',ly.toFixed(1));gmeast.setAttribute('text-anchor',pb.X>=pa.X?'start':'end');
  gmeast.textContent=`${fmD(Math.hypot(de,dn))} · ${fmB(norm(Math.atan2(de,dn)*R2D))}`;
}

// ---------- compass: heading tape with bearings to what matters ----------
function compassMarks(C,j){
  const m=[],s=sunSel(),D=day();
  const xs=xsOn();
  if((fxOn('sunnow')||xs)&&s.el>-1)m.push({b:s.az,c:'--sun',t:'SUN',s:fmT(s.t)});
  if(subOn('air'))m.push({b:brgFrom(C,PI.dxb),c:'--move',t:'DXB',s:fmD(PI.dxb.d)});
  if(subOn('icons'))m.push({b:brgFrom(C,PI.burj),c:'--land',t:'BURJ',s:fmD(PI.burj.d)});
  if(subOn('sea'))m.push({b:brgFrom(C,PI.sea),c:'--water',t:'SEA',s:fmD(PI.sea.d)});
  if(j>=3)m.push({b:259,c:'--lock',t:'VIEW',s:'259°'});
  if(fxOn('qibla'))m.push({b:QIBLA,c:'--qibla',t:'QIBLA',s:'258°'});
  if(subOn('metro')&&j>=1&&j<=3)m.push({b:brgFrom(C,PI.metro),c:'--move',t:'METRO',s:fmD(PI.metro.d)});
  if(subOn('wetland')&&j>=1&&j<=3)m.push({b:brgFrom(C,PI.rak),c:'--water',t:'RAS AL KHOR',s:fmD(PI.rak.d)});
  if(fxOn('riseset')||xs){m.push({b:D.riseAz,c:'--sun',t:'RISE',s:fmT(D.rise),dim:1});m.push({b:D.setAz,c:'--sun',t:'SET',s:fmT(D.set),dim:1})}
  return m;
}
const CSS=getComputedStyle(document.documentElement),cv=n=>CSS.getPropertyValue(n).trim()||'#fff';
function drawCompass(C,j){
  const c=cmp,d=c._d||1,w=c.clientWidth,h=c.clientHeight,x=c.getContext('2d');if(!w)return;
  x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);
  const ph=isPhone(),span=ph?46:72,ppd=w/(2*span),cx=w/2,y0=ph?24:28,hd=C.hd;
  const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(191,234,255,0)');g.addColorStop(.1,'rgba(191,234,255,.55)');g.addColorStop(.9,'rgba(191,234,255,.55)');g.addColorStop(1,'rgba(191,234,255,0)');
  x.fillStyle=g;x.fillRect(0,y0,w,1);x.textAlign='center';x.textBaseline='alphabetic';
  for(let b=Math.ceil((hd-span)/5)*5;b<=hd+span;b+=5){
    const X=cx+(b-hd)*ppd,n=norm(b),maj=n%45===0,mid=n%15===0,a=clamp(1.15-Math.abs(b-hd)/span,0,1);
    x.globalAlpha=.2+.8*a;x.fillStyle='#bfeaff';x.fillRect(Math.round(X),y0,1,maj?10:mid?7:4);
    if(maj){x.font='600 11px "IBM Plex Mono",monospace';x.fillStyle=n===0?cv('--lock'):'#eef3fa';x.fillText(CARD[(n/22.5)|0],X,y0+21)}
    else if(mid&&!ph){x.font='500 9.5px "IBM Plex Mono",monospace';x.fillStyle='#7c899e';x.fillText(String(n).padStart(3,'0'),X,y0+20)}
  }
  x.globalAlpha=1;x.font='600 9.5px "IBM Plex Mono",monospace';
  const rowA=[],rowB=[],hz=ph?40:50,fits=(row,a,b)=>a>2&&b<w-2&&!row.some(s=>a<s[1]+8&&b>s[0]-8),pins={l:[],r:[]},ins=[];
  for(const m of compassMarks(C,j)){const r=rel(m.b-hd);if(Math.abs(r)>span-1)(r<0?pins.l:pins.r).push(m);else ins.push([m,r])}
  [['l',3,'left'],['r',w-3,'right']].forEach(([k,X,al])=>{x.textAlign=al;pins[k].slice(0,2).forEach((m,i)=>{
    const t=k==='l'?`◂ ${m.t} ${m.s}`:`${m.t} ${m.s} ▸`,tw=x.measureText(t).width,a=k==='l'?X:X-tw,b=a+tw;
    (i?rowB:rowA).push([a,b]);x.fillStyle=cv(m.c);x.globalAlpha=m.dim?.55:.9;x.fillText(t,X,i?h-2:y0-11)})});
  x.textAlign='center';
  for(const [m,r] of ins){
    const X=cx+r*ppd;x.fillStyle=cv(m.c);x.globalAlpha=m.dim?.65:1;
    x.beginPath();x.moveTo(X-5,y0-8);x.lineTo(X+5,y0-8);x.lineTo(X,y0-1);x.closePath();x.fill();
    const t=m.t+' '+m.s,tw=x.measureText(t).width,a=X-tw/2,b=X+tw/2;
    if(fits(rowA,a,b)&&(b<cx-hz||a>cx+hz)){rowA.push([a,b]);x.fillText(t,X,y0-11)}
    else if(fits(rowB,a,b)){rowB.push([a,b]);x.fillText(t,X,h-2)}
    x.globalAlpha=1;
  }
  x.globalAlpha=1;x.textAlign='center';
  x.fillStyle=cv('--lock');x.beginPath();x.moveTo(cx-6,y0+1);x.lineTo(cx+6,y0+1);x.lineTo(cx,y0+8);x.closePath();x.fill();
  hdgv.textContent=String(Math.round(hd)%360).padStart(3,'0')+'°';hdgc.textContent=card(hd);
}

// ---------- radar: strategy map built from the georeferenced scene ----------
const BI=(()=>{const b=atob(BLD),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Int16Array(u.buffer)})();
const RAD={key:'',map:document.createElement('canvas'),hits:[]};
function niceStep(r){const t=r/3,p=Math.pow(10,Math.floor(Math.log10(t))),f=t/p;return (f<1.5?1:f<3.5?2:f<7.5?5:10)*p}
function drawMap(range,sz,d){
  const m=RAD.map;m.width=Math.round(sz*d);m.height=Math.round(sz*d);const x=m.getContext('2d');x.setTransform(d,0,0,d,0,0);
  const c=sz/2,R0=c-3,k=R0/range,O=RAD.c||[0,0],T=(e,n)=>[c+(e-O[0])*k,c-(n-O[1])*k];
  x.save();x.beginPath();x.arc(c,c,R0,0,Math.PI*2);x.clip();
  x.fillStyle='#04101d';x.fillRect(0,0,sz,sz);
  const poly=(arr,fill,stroke,sc=1)=>{for(const L2 of arr){if(L2.length<6)continue;x.beginPath();for(let i=0;i<L2.length;i+=2){const [X,Y]=T(L2[i]/sc,L2[i+1]/sc);i?x.lineTo(X,Y):x.moveTo(X,Y)}x.closePath();if(fill){x.fillStyle=fill;x.fill()}if(stroke){x.strokeStyle=stroke;x.lineWidth=1;x.stroke()}}};
  poly(MAP.land,'#0d1828','rgba(120,190,255,.22)');poly(MAP.island,'#122236','rgba(120,190,255,.28)');
  poly(MAP.mangrove,'#0e2a24');poly(MAP.park,'#0f2a1e');poly(MAP.lawn,'#123222');poly(MAP.quay,'#1b2a3c');
  // buildings
  if(!YB)ybuild();const tq=S.t;
  x.fillStyle=range>3200?'#26364f':'#1f2d45';
  if(range>3200){for(let i=0,b=0;i<BI.length;i+=9,b++){if(YB[b]>tq)continue;const e=BI[i],n=BI[i+1];if(Math.abs(e-O[0])>range||Math.abs(n-O[1])>range)continue;const [X,Y]=T(e,n);x.fillRect(X-.6,Y-.6,1.3,1.3)}}
  else{const shape=i=>{for(let v=0;v<8;v+=2){const [X,Y]=T(BI[i+v],BI[i+v+1]);v?x.lineTo(X,Y):x.moveTo(X,Y)}x.closePath()},near=i=>Math.abs(BI[i]-O[0])<=range*1.1&&Math.abs(BI[i+1]-O[1])<=range*1.1;
    x.beginPath();for(let i=0,b=0;i<BI.length;i+=9,b++){if(YB[b]>tq||!near(i))continue;shape(i)}x.fill();
    x.beginPath();for(let i=0,b=0;i<BI.length;i+=9,b++){if(!(YB[b]>tq)||!near(i))continue;shape(i)}x.setLineDash([2,2]);x.strokeStyle='rgba(150,205,255,.42)';x.lineWidth=.8;x.stroke();x.setLineDash([])}
  poly(MAP.apron,'#1a2433');poly(MAP.runways,'#5b6b84');poly(MAP.festival,'#2a3a55');
  poly(MAP.podium,'#24344e','rgba(150,205,255,.35)');poly(MAP.pools,'#1d5f85');if(S.t>=HANDOVER)poly(MAP.tower,'#cfe0f5');else{x.setLineDash([3,2]);poly(MAP.tower,S.t>=BUILD0?'rgba(207,224,245,.22)':null,'rgba(207,224,245,.9)');x.setLineDash([])}poly(MAP.burj,'#eef3fa');poly(MAP.etowers,'#9fb0c8');
  if(range<45){
    poly(PLAN.rooms.map(r=>r.r),'rgba(95,224,255,.06)','rgba(95,224,255,.35)',100);
    poly([PLAN.balcony],'rgba(95,224,255,.04)','rgba(95,224,255,.3)',100);
    poly(PLAN.walls,'#e8eef7',null,100);
    poly(PLAN.glass,cv('--lock'),null,100);
    if(range<16){x.font='600 8.5px "IBM Plex Mono",monospace';x.textAlign='center';x.fillStyle='rgba(238,243,250,.85)';
      PLAN.rooms.forEach(r=>{const q=r.r;let e=0,n=0;for(let i=0;i<8;i+=2){e+=q[i]/400;n+=q[i+1]/400}const [X,Y]=T(e,n);const nm=r.n.replace('Kitchen + dining','Kitchen').replace('Master bedroom','Master').replace('Master bath','M. bath');if(r.d.startsWith('1.')||r.d.startsWith('2.5')||r.d.startsWith('3.50 × 1'))return;x.fillText(nm.toUpperCase(),X,Y)})}
  }
  x.restore();RAD.key=range.toFixed(2)+'|'+sz+'|'+Math.floor(S.t*4)+'|'+O[0];
}
function drawRadar(ts){
  const c=rdr,d=c._d||1,sz=c.clientWidth,C=S.cam;if(!sz||!C)return;
  const range=S.rr;RAD.c=!LIVE.act&&Math.round(lf(C.p))>=3?PI.unit.w:[0,0];if(RAD.key!==range.toFixed(2)+'|'+sz+'|'+Math.floor(S.t*4)+'|'+RAD.c[0])drawMap(range,sz,d);
  const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.drawImage(RAD.map,0,0);x.setTransform(d,0,0,d,0,0);
  const cx=sz/2,R0=cx-3,k=R0/range,O=RAD.c,T=(e,n)=>[cx+(e-O[0])*k,cx-(n-O[1])*k];
  x.save();x.beginPath();x.arc(cx,cx,R0,0,Math.PI*2);x.clip();
  // range rings
  const st=niceStep(range);x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=1;x.font='500 11px "IBM Plex Mono",monospace';x.fillStyle='rgba(255,255,255,.55)';x.textAlign='left';
  for(let r=st;r<range*.99;r+=st){x.beginPath();x.arc(cx,cx,r*k,0,Math.PI*2);x.stroke();const a=-Math.PI/4;x.fillText(fmD(r),cx+Math.cos(a)*r*k+3,cx+Math.sin(a)*r*k-2)}
  // sun rays
  const ray=(az,len,style,w,dash)=>{const a=az*D2R;x.strokeStyle=style;x.lineWidth=w;x.setLineDash(dash||[]);x.beginPath();x.moveTo(cx,cx);x.lineTo(cx+Math.sin(a)*len,cx-Math.cos(a)*len);x.stroke();x.setLineDash([])};
  if(fxOn('qibla'))ray(QIBLA,R0,'rgba(134,239,193,.75)',1,[2,3]);
  if(subOn('air')&&range>1500){x.strokeStyle='rgba(167,139,250,.55)';x.lineWidth=1;x.setLineDash([6,4]);x.beginPath();
    for(let i=0;i<MAP.runways.length;i++){const r=MAP.runways[i],ae=(r[0]+r[6])/2,an=(r[1]+r[7])/2,be=(r[2]+r[4])/2,bn=(r[3]+r[5])/2,ux=be-ae,uy=bn-an,ul=Math.hypot(ux,uy)||1,L2=range*2.2;
      const [x1,y1]=T(ae-ux/ul*L2,an-uy/ul*L2),[x2,y2]=T(be+ux/ul*L2,bn+uy/ul*L2);x.moveTo(x1,y1);x.lineTo(x2,y2)}x.stroke();x.setLineDash([])}
  if(fxOn('walk')&&range>500&&range<4000){x.strokeStyle='rgba(52,211,153,.6)';x.setLineDash([4,3]);[400,800].forEach(r=>{x.beginPath();x.arc(cx,cx,r*k,0,Math.PI*2);x.stroke()});x.setLineDash([])}
  if(fxOn('riseset')){const D=day();ray(D.riseAz,R0,'rgba(253,224,71,.45)',1,[3,3]);ray(D.setAz,R0,'rgba(253,224,71,.45)',1,[3,3])}
  if(fxOn('sunnow')){const s=sunSel();
    if(s.el>-1){ray(s.az,R0,'rgba(253,224,71,.9)',1.4);const a=s.az*D2R;x.fillStyle=cv('--sun');x.beginPath();x.arc(cx+Math.sin(a)*(R0-7),cx-Math.cos(a)*(R0-7),4,0,Math.PI*2);x.fill()}}
  // facade normal at unit scale
  if(range<200){const a=(O[0]?259:FAC)*D2R,l=Math.min(R0*.8,R0);x.strokeStyle=cv('--lock');x.lineWidth=1.2;x.beginPath();x.moveTo(cx,cx);x.lineTo(cx+Math.sin(a)*l,cx-Math.cos(a)*l);x.stroke();
    x.fillStyle=cv('--lock');x.font='600 11px "IBM Plex Mono",monospace';x.textAlign='left';x.fillText(O[0]?'VIEW 259°':'FACADE 54°',cx+Math.sin(a)*l*.55+4,cx-Math.cos(a)*l*.55-4)}
  // blips
  RAD.hits=[];const j=Math.round(lf(C.p));let nlab=0;const labIds=new Set([...LV[j].m,...LV[j].e]);
  x.font='600 11px "IBM Plex Mono",monospace';x.textAlign='left';
  for(const q of POIS){
    if(q.id==='unit'||!poiOn(q))continue;
    const dd=Math.hypot(q.w[0]-O[0],q.w[1]-O[1]);if(dd>range*.97||dd<range*.02)continue;
    const [X,Y]=T(q.w[0],q.w[1]);x.fillStyle=cv('--'+q.c);x.globalAlpha=q.ax?.75:1;
    if(q.c==='mkt'){x.strokeStyle=x.fillStyle;x.lineWidth=1;x.strokeRect(X-3,Y-3,6,6)}else x.fillRect(X-2,Y-2,4,4);
    x.globalAlpha=1;RAD.hits.push([X,Y,q.id]);
    if(nlab<(isPhone()?3:7)&&labIds.has(q.id)&&RL[q.id]&&sz>120&&Math.hypot(X-cx,Y-cx)>20){x.fillStyle='rgba(238,243,250,.85)';x.fillText(RL[q.id],X+5,Y+3);nlab++}
  }
  gravRadar(x,ts,T,cx,R0);
  // highlight from search
  if(S.hl&&performance.now()-S.hl.t<4200){const q=PI[S.hl.id];if(q&&q.w){const [X,Y]=T(q.w[0],q.w[1]),ph=((ts/500)%1);x.strokeStyle=`rgba(253,224,71,${(1-ph).toFixed(2)})`;x.lineWidth=1.6;x.beginPath();x.arc(X,Y,4+ph*12,0,Math.PI*2);x.stroke()}}
  // measuring line
  const M=S.meas;if(M.on&&M.a){const [ax,ay]=T(M.a.w[0],M.a.w[1]);x.fillStyle=cv('--sun');x.fillRect(ax-3,ay-3,6,6);
    if(M.b){const [bx,by]=T(M.b.w[0],M.b.w[1]);x.strokeStyle=cv('--sun');x.lineWidth=1.4;x.setLineDash([4,3]);x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.stroke();x.setLineDash([]);x.fillRect(bx-3,by-3,6,6)}}
  // camera and its view cone
  const [ce,cn]=camEN(C),[CX,CY]=T(ce,cn),half=36.87;
  const g=x.createRadialGradient(CX,CY,0,CX,CY,R0*1.6);g.addColorStop(0,'rgba(147,197,253,.26)');g.addColorStop(1,'rgba(147,197,253,0)');
  x.fillStyle=g;x.beginPath();x.moveTo(CX,CY);x.arc(CX,CY,R0*2,(C.hd-half-90)*D2R,(C.hd+half-90)*D2R);x.closePath();x.fill();
  x.strokeStyle='rgba(147,197,253,.6)';x.lineWidth=1;x.beginPath();for(const s of [-half,half]){const a=(C.hd+s)*D2R;x.moveTo(CX,CY);x.lineTo(CX+Math.sin(a)*R0*2,CY-Math.cos(a)*R0*2)}x.stroke();
  x.save();x.translate(CX,CY);x.rotate(C.hd*D2R);x.fillStyle=cv('--lock');x.beginPath();x.moveTo(0,-7);x.lineTo(5,5);x.lineTo(0,2);x.lineTo(-5,5);x.closePath();x.fill();x.restore();
  // sweep
  if(!reduce){const a=(ts/2600*360)%360;x.save();x.translate(cx,cx);x.rotate(a*D2R);
    const sg=x.createLinearGradient(0,0,R0,0);sg.addColorStop(0,'rgba(147,197,253,.0)');sg.addColorStop(1,'rgba(147,197,253,.0)');
    for(let i=0;i<18;i++){x.fillStyle=`rgba(147,197,253,${(.09*(1-i/18)).toFixed(3)})`;x.beginPath();x.moveTo(0,0);x.arc(0,0,R0,-Math.PI/2-(i+1)*.035,-Math.PI/2-i*.035);x.closePath();x.fill()}
    x.strokeStyle='rgba(255,255,255,.5)';x.beginPath();x.moveTo(0,0);x.lineTo(0,-R0);x.stroke();x.restore()}
  // the unit at the centre
  const pt=(ts-S.ping)/1200;if(pt>=0&&pt<1){x.strokeStyle=`rgba(147,197,253,${(1-pt).toFixed(2)})`;x.lineWidth=1.5;x.beginPath();x.arc(cx,cx,4+pt*R0*.8,0,Math.PI*2);x.stroke()}
  x.fillStyle='#fff';x.fillRect(cx-2.5,cx-2.5,5,5);x.strokeStyle=cv('--lock');x.lineWidth=1;x.strokeRect(cx-6.5,cx-6.5,13,13);
  x.restore();
  // rim, ticks and cardinals
  x.strokeStyle='rgba(255,255,255,.22)';x.lineWidth=1;x.beginPath();x.arc(cx,cx,R0,0,Math.PI*2);x.stroke();
  for(let b=0;b<360;b+=10){const a=b*D2R,l=b%90===0?7:b%30===0?5:3;x.strokeStyle=b%90===0?'rgba(255,255,255,.8)':'rgba(255,255,255,.35)';x.beginPath();x.moveTo(cx+Math.sin(a)*R0,cx-Math.cos(a)*R0);x.lineTo(cx+Math.sin(a)*(R0-l),cx-Math.cos(a)*(R0-l));x.stroke()}
  x.font='600 11px "IBM Plex Mono",monospace';x.textAlign='center';x.textBaseline='middle';
  [['N',0],['E',90],['S',180],['W',270]].forEach(([t,b])=>{const a=b*D2R;x.fillStyle=t==='N'?cv('--lock'):'rgba(238,243,250,.75)';x.fillText(t,cx+Math.sin(a)*(R0-13),cx-Math.cos(a)*(R0-13))});
  x.textBaseline='alphabetic';
  // live wind
  if(S.wx&&S.wx.wd!=null){const a=S.wx.wd*D2R,ox=cx+Math.sin(a)*(R0+0),oy=cx-Math.cos(a)*(R0+0);x.save();x.translate(ox,oy);x.rotate(a+Math.PI);x.fillStyle='rgba(238,243,250,.85)';x.beginPath();x.moveTo(0,8);x.lineTo(4,0);x.lineTo(-4,0);x.closePath();x.fill();x.restore()}
  rrng.textContent=fmD(range);
}

// ---------- telemetry ----------
let lastCam=null;
function updTele(C){
  const U=PI.unit.p,rng=Math.hypot(C.x-U[0],C.y-U[1],C.z-U[2]),[e,n]=camEN(C),lat=LAT0+n/MLAT,lon=LON0+e/MLON,inside=C.p>=R[5]-30;
  let spd='HOLD';
  if((flying||scrubbing)&&lastCam){const dp=Math.abs(C.p-lastCam.p);if(dp>.01){const ds=Math.hypot(C.x-lastCam.x,C.y-lastCam.y,C.z-lastCam.z);spd=fmI(ds/dp*FPS*(flying?V(active).playbackRate:1)*3.6)+' km/h'}}
  lastCam=C;
  tele.innerHTML=`<div class="pill"><span>${inside?'Eye':'Alt'}<b>${fmD(C.z)}</b></span><span>Rng 4503<b>${inside?'inside':fmD(rng)}</b></span><span>Hdg<b>${String(Math.round(C.hd)%360).padStart(3,'0')}° ${card(C.hd)}</b></span><span class="xp">Pitch<b>${C.pitch>=0?'+':'−'}${Math.abs(C.pitch).toFixed(1)}°</b></span><span>Spd<b>${spd}</b></span><span class="xp">Pos<b>${lat.toFixed(4)}° N ${lon.toFixed(4)}° E</b></span></div>`;
}

// ---------- the frame: everything the lens draws for film position p ----------
const FOVK=[[240,45.75],[372,45.75],[492,40],[612,55],[732,55]];
function fovAt(p){if(p<=FOVK[0][0])return FOVK[0][1];for(let i=1;i<FOVK.length;i++)if(p<=FOVK[i][0]){const [f0,a]=FOVK[i-1],[f1,b]=FOVK[i];return a+(b-a)*ease((p-f0)/(f1-f0))}return FOVK[FOVK.length-1][1]}
function render(p){
  if(!LIVE.act&&!XF.C){const v=fovAt(p);KY=.5/Math.tan(v*D2R/2);KX=KY*9/16}
  const mv=!LIVE.act&&p>R[2]+.5&&Math.abs(p-R[Math.round(lf(p))])>.5;
  if(mv!==render.mv){render.mv=mv;document.body.classList.toggle('mv',mv)}
  const C=LIVE.act?camLive(p):XF.C||camAt(p);S.cam=C;const x=lf(p),j=Math.round(x);
  const k=Math.min(TOP-1,Math.floor(x));S.rr=lg(L[k].rr,L[k+1].rr,ease(x-k));
  if(XF.C&&!LIVE.act){const [ce,cn]=camEN(C),O=j>=3?PI.unit.w:[0,0],dd=Math.hypot(ce-O[0],cn-O[1])*1.2;if(dd>S.rr)S.rr=Math.min(16000,Math.pow(1.15,Math.ceil(Math.log(dd)/Math.log(1.15))))}   // the free camera stays on the radar (steps of 15%: the map redraws only then)
  conFill(C,j);placeHolo(C,j);v2Callouts(C,j);conYield();updMarks(C,j);updGeo(C,j);flDraw(C,j);if(typeof v2PjMark==='function')v2PjMark(C);drawCompass(C,j);updTele(C);
  mk.style.left=(x/TOP*100)+'%';
  const n=Math.round(x);[...stopsEl.children].forEach((li,i)=>li.classList.toggle('near',(flying||scrubbing)&&i===n&&i!==cur));
}
// the lens's own drawing (tags, callouts, the window): from the frame loop, and on the live map from the map's own frame
function lensFrame(){
  const p=window.__pinP!=null?window.__pinP:ready&&(flying||scrubbing||LIVE.act)?pos():R[cur];   // __pinP: tests pin the lens on the film
  if(!TW.on&&(dirty||Math.abs(p-lastP)>.002)){render(p);lastP=p;dirty=false}
}
function main(ts){
  requestAnimationFrame(main);
  timeTick(ts);
  if(LIVE.act)liveStep(performance.now());else if(flying)flightStep();
  if(S.hl&&!flying&&performance.now()-S.hl.t>4300){S.hl=null;dirty=true}
  lensFrame();
  if(!LIVE.act&&GV&&(GV.lv||LMD.m!=='real'))lmReset();   // off the live map: its moods end
  if(XR.want||XR.P>0||XR.lg)xrFrame(ts);
  drawRadar(ts);twCTA();gdxFrame(ts);
  if(LK2)v2Nav(S.cam);   // the map tools' compass and states (shell.js)
}

// ---------- intel panel: expandable sections, every number clickable ----------
const daysTo=(y,m,d)=>{const n=dxbNow();return Math.max(0,Math.round((Date.UTC(y,m-1,d)-Date.UTC(n.y,n.m-1,n.d))/864e5))};
const monthsTo=(y,m)=>{const n=dxbNow();return Math.max(0,(y-n.y)*12+(m-n.m))};
const cu=(v,d=0,pre='',suf='')=>`<b class="cu" data-n="${v}" data-d="${d}" data-cp="${pre}" data-cs="${suf}">${pre}${Number(v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})}${suf}</b>`;
const Mm=id=>`data-m="${id}"`,Pp=id=>`data-p="${id}"`;
const RI='<em class="ri" aria-hidden="true">i</em>';
const kp=(c,v,u,l,s,at)=>({c,h:`<div class="${at?'ck':''}" ${at||''} ${at?'tabindex="0" role="button"':''} style="--c:var(--${c})"><p class="v">${v}${u?`<small>${u}</small>`:''}</p><p class="l">${l}</p>${s?`<p class="s">${s}</p>`:''}${at?RI:''}</div>`});
const rw=(a,b,i,at)=>`<div class="rw${at?' ck':''}" ${at||''} ${at?'tabindex="0" role="button"':''}><span>${a}</span><b>${b}</b>${at?RI:''}${i?`<i>${i}</i>`:''}</div>`;
const sg=t=>`<p class="sig">${t}</p>`;
const SECMETA={};
function sec(id,c,t,sum,h,s,live){
  SECMETA[id]={t,c,s};
  const open=S.open[id]!=null?S.open[id]:!!sec.first;sec.first=false;
  return {c,s,h:`<section class="sc${open?'':' cl'}" data-sec="${id}" style="--c:var(--${c})"><div class="sh"><button class="tg" data-tg="${id}" aria-expanded="${open}"><i class="chev"></i><span class="st">${t}</span>${live?'<em>● Live</em>':''}<span class="ss">${sum}</span></button><button class="si" data-si="${id}" aria-label="Sources for ${t}">i</button></div><div class="sb">${h}</div></section>`};
}
const bars=(c,items,unit,dec=0)=>{const mx=Math.max(...items.map(i=>i[1]));return items.map(i=>`<div class="br2${i[2]?' hi':''}" style="--c:var(--${c})"><span>${i[0]}</span><div class="t"><i data-w="${(i[1]/mx*100).toFixed(1)}"></i></div><b>${i[1].toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec})}${unit||''}</b></div>`).join('')};
const pr=(id,label)=>{const q=PI[id];return rw(label||q.n,`${fmD(q.d)} · ${fmB(q.b)}${q.ax?' ≈':''}`,'',Pp(id))};
function sunSec(j,id,title){
  const D=day(),s=sunSel(),t=s.t,dl=D.set-D.rise,sid='S'+j+'-'+id;
  let h=rw('Sunrise',`${fmT(D.rise)} · ${Math.round(D.riseAz)}°`,'',Mm('sunT'))+rw('Sunset',`${fmT(D.set)} · ${Math.round(D.setAz)}°`,'',Mm('sunT'))+rw('Daylight',`${Math.floor(dl/60)}h ${String(Math.round(dl%60)).padStart(2,'0')}m · noon ${fmT(D.noon)} at ${Math.round(D.noonEl)}°`,'',Mm('sunT'));
  if(D.gAm!=null&&D.gPm!=null)h+=rw('Golden hour',`to ${fmT(D.gAm)} · from ${fmT(D.gPm)}`,'',Mm('sunT'));
  if(j>=2)h+=rw('Sun on the home\'s glass',winTxt(D.glass),'Home 4503 is a west corner: the sun reaches it from early afternoon to sunset.',Mm('glass'));
  const pc=v=>(v/1440*100).toFixed(2)+'%',bar=(w,cl)=>w.map(r=>`<i class="${cl}" style="left:${pc(r[0])};width:${pc(r[1]-r[0])}"></i>`).join('');
  h+=`<div class="tl"><div class="bg"><i class="day" style="left:${pc(D.rise)};width:${pc(D.set-D.rise)}"></i>${j>=2?bar(D.glass,'gls'):''}</div><i class="nw" id="sunnw" style="left:${pc(t)}"></i><div class="ax"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div><input type="range" id="sunin" min="0" max="1439" step="1" value="${Math.round(t)}" aria-label="Time of day for the sun"></div>`;
  if(j>=2)h+=`<div class="lg"><span><i style="background:rgba(253,224,71,.3)"></i>Daylight</span><span><i style="background:var(--sun)"></i>Sun on glass</span></div>`;
  h+=`<div class="sunrd"><span id="sunrd" class="ck" ${Mm('sunNow')} role="button" tabindex="0">${sunTxt(s)}</span><button data-act="sunnow"${S.sunMin==null?' hidden':''}>Now</button></div>`;
  return sec(sid,'sun',title||'Sun today',`${fmT(D.rise)} / ${fmT(D.set)}`,h,['noaa','wsp','geo'],S.sunMin==null);
}
const sunTxt=s=>`${fmT(s.t)} · ${s.el>-.833?`ALT ${Math.round(s.el)}° · ${fmB(s.az)}`:'below the horizon'}${glassLit(s)?' · on the glass':''}`;
function wxSec(j){
  const w=S.wx,se=S.sea;if(!w&&!se)return null;let h='';
  if(w)h+=rw('Air',`${w.t.toFixed(0)}°C · feels ${w.f.toFixed(0)}°C`,'',Mm('wx'))+rw('Humidity',`${Math.round(w.h)}%`,'',Mm('wx'))+rw('Wind',`${Math.round(w.ws)} km/h from ${fmB(w.wd)}`,'',Mm('wx'));
  if(se&&se.sst!=null)h+=rw('Sea surface',`${se.sst.toFixed(1)}°C`,'',Mm('wx'));
  if(se&&se.wh!=null)h+=rw('Waves, Gulf',`${se.wh.toFixed(1)} m`,'',Mm('wx'));
  return sec('W'+j,'water','Weather now',w?`${w.t.toFixed(0)}°C`:'',h,['om'],true);
}
function intelOf(j){
  const D=day(),bl=daysTo(2029,9,9),ho=monthsTo(2027,12),fl=[11,12,1,2,3].includes(dxbNow().m);
  const K=[],X=[];sec.first=true;if(S.buyer&&j<=2)X.push(verdictSec(j));X.push(...v4Sec(j));
  if(j===0){
    K.push(kp('land','7.6','km','Burj Khalifa','259° W · 828 m',Pp('burj')),kp('move','5.0','km','DXB airport','19° NNE · 10 min drive',Pp('dxb')),kp('water','8.5','km','Arabian Gulf','320° NW · creek mouth',Pp('sea')),kp('sun',fmT(D.set),'','Sunset today',`Sunrise ${fmT(D.rise)}`,Mm('sunT')));
    X.push(sec('L0-or','land','Orientation from 4503','Burj 7.6 km W',pr('burj')+pr('difc')+pr('etowers')+pr('frame')+pr('marina')+rw('Qibla','258° WSW','Within 1° of the line to Burj Khalifa.',Mm('qibla')),['geo','wikiburj']));
    X.push(sec('L0-sea','water','The sea','Gulf 8.5 km NW',pr('sea','Arabian Gulf, creek mouth')+pr('lamer')+pr('mamzar')+pr('creek'),['geo']));
    X.push(sec('L0-air','move','Air and road','95.2M passengers · 10 min',pr('dxb','DXB airport')+rw('DXB in 2025',`${cu(95.2,1,'','M')} passengers`,'+3.1% on 2024. Jan–Sep 2026: 50.4M, −28.1%.',Mm('dxb2025'))+rw('Runway line','4.8 km away','Outside the straight-in approach to runways 12/30.',Mm('runway'))+pr('dwc')+rw('By car','DXB 10 · Downtown 15 · Marina 25 min','',Mm('drive')),['dmo','avw','geo','emaar']));
    X.push(sec('L0-mkt','mkt','Dubai market','AED 917B in 2025 · cooling 2026',rw('Transactions 2025',cu(917,0,'AED ','B'),'+20%; 270,328 deals; 193,100 investors.',Mm('dld2025'))+rw('Price trend 2026','ValuStrat −4.5% YoY','',Mm('idx2026'))+rw('Apartments, Savills Q3','AED 1,817/ft²','',Mm('savills'))+rw('Ready apartment median','AED 1,368/ft²','Jul to Oct 2026.',Mm('medianCity'))+rw('Ready-home sales, Q3','+16.4% QoQ','Buyers shifting from off-plan.',Mm('ready'))+rw('Population',cu(4.81,2,'','M'),'29 Sep 2026.',Mm('pop'))+sg('<b>Signal:</b> record 2025, cooling 2026. Prime-area prices eased 6% to 9% between spring and autumn.')+`<div class="brs" ${Mm('buyers')} role="button" tabindex="0"><p class="k" style="margin:10px 0 2px">Buyer mix, Atlas context</p>${bars('mkt',[['India',22],['UK',17],['China',14],['Saudi',11],['Russia',9]],'%')}</div>`,['dld','vs','sav','wgavg','zwready','pop','atlas']));
    X.push(sunSec(0,'sun'));
  }
  if(j===1){
    K.push(kp('mkt',cu(2238),'AED/ft²','Median, ready apts','Jul–Oct 2026 · −6.4%',Mm('areaMed')),kp('mkt',cu(5.56,2,'','%'),'','Gross yield','Q3 2026 · 294 deals',Mm('dchQ3')),kp('move',cu(bl),'days','Blue Line opens','9 Sep 2029',Mm('blue')),kp('water','3.3','km','Ras Al Khor',fl?'Flamingos in season':'Wetland, 620 ha',Mm('rakM')));
    X.push(sec('L1-px','mkt','Area prices','AED 2,238/ft² · −6.4%',`<div class="brs" ${Mm('areaMed')} role="button" tabindex="0">${bars('mkt',[['Palm Jumeirah',2547],['Downtown',2363],['Creek Harbour',2238,1],['Business Bay',1715],['Al Jaddaf',1585]],'')}</div>`+rw('Change since spring','<span class="neg">−6.4%</span>','Downtown −9.0%, Business Bay −7.3%.',Mm('dchChange')),['wgavg','wg']));
    X.push(sec('L1-q3','mkt','Resale, Q3 2026','294 deals · 5.56% yield',rw('Resale deals','294 <span class="neg">−28.1%</span>','',Mm('dchQ3'))+rw('Resale value','AED 780.3M <span class="neg">−30.4%</span>','',Mm('dchQ3'))+rw('Average price','AED 2,300/ft² <span class="neg">−2.7%</span>','',Mm('dchQ3'))+rw('Gross yield','5.56%','',Mm('dchQ3'))+rw('2 BR rent','AED 139,611 <span class="neg">−7%</span>','',Mm('dchQ3'))+rw('H1 2026 average','AED 2,399/ft² <span class="pos">+5.3%</span>','',Mm('dchH1'))+sg('<b>Signal:</b> volume down, prices softening, yield holding above 5.5%.'),['mpq3','mph1']));
    X.push(sec('L1-tr','move','Transport',`Blue Line in ${fmI(bl)} days`,rw('Blue Line, Emaar Properties Station',`opens 9 Sep 2029 · ${fmI(bl)} days`,'74 m tall, the world\'s tallest metro station; 1.3 km viaduct over the creek.',Mm('blue'))+pr('metro','Creek metro, Green Line')+rw('By car','DXB 10 · Downtown 15 · DWC 40 min','',Mm('drive')),['ktblue','zwblue','emaar']));
    X.push(sec('L1-nat','water','Water & nature','Ras Al Khor 3.3 km',rw('Ras Al Khor Wildlife Sanctuary','3.3 km · 233° SW','Ramsar site since 2007, 620 ha.',Mm('rakM'))+rw('Flamingos','November to March',fl?'In season now.':'Out of season now.',Mm('rakM'))+rw('Creek Beach','on the canal','',Mm('parks'))+rw('Parks and open space','≈500,000 m²','',Mm('parks')),['ramsar','bayparks']));
    X.push(sec('L1-sch','life','Schools & health','3 schools · 1 hospital',rw('Swiss International Scientific School','IB · Very Good','≈1.4 km NW, Al Jaddaf.',Mm('sisd'))+rw('Universal American School','US · Very Good','≈1.7 km NNE, Festival City.',Mm('uas'))+rw('Deira International School','UK + IB · Outstanding','≈2.6 km NE, Al Badia.',Mm('dis'))+rw('Mediclinic City Hospital','280 beds · 24/7','≈3.6 km NW.',Mm('mediM')),['sisdsy','disbay','medi']));
    X.push(sec('L1-lm','land','Landmarks','Creek Tower 1.5 km',rw('Dubai Creek Tower site','1.5 km · 153° SSE','Redesign; the 2026 tender was delayed.',Mm('ctowerM'))+pr('festival'),['wikict','zwct','geo']));
    X.push(sunSec(1,'sun'));
  }
  if(j===2){
    K.push(kp('land','54','floors','Creek Waters 2','DLD building record',Mm('cw2Floors')),kp('land',tvs('cw2Prog'),'','Construction',tvs('cw2State'),Mm('cw2Time')),kp('land','Dec 2027','','Handover',tvs('hand'),Mm('cw2Prog')),kp('mkt','2,432–2,802','AED/ft²','2 BR asking','2026 listings',Mm('cw2Ask')));
    X.push(sec('L2-pr','land','Project','82% built · Dec 2027',`<div class="pg" style="--c:var(--land)"><i data-w="82"></i></div>`+rw('Progress','82%, Jul 2026','74% in April 2026.',Mm('cw2Prog'))+rw('Developer','Emaar','Registered as The Lagoons Phase One LLC.',Mm('cw2Dev'))+rw('Zone','Al Khairan First','',Mm('cw2Dev'))+rw('Launched','Q2 2023','',Mm('cw2Launch'))+rw('Payment plan','10 / 80 / 10','',Mm('cw2Plan'))+rw('Units','1–4 BR apts · 3 BR townhouses · 5 BR penthouses','',Mm('cw2Units'))+rw('Building','564 parking · 10 lifts · 3 retail','',Mm('cw2Bldg')),['dub1','dub2','baycw2']));
    X.push(sec('L2-px','mkt','Pricing','AED 2,432–2,802/ft²',rw('2 BR, 1,213 ft²','AED 2.95M · 2,432/ft²','',Mm('cw2Ask'))+rw('2 BR, 1,249 ft²','AED 3.50M · 2,802/ft²','',Mm('cw2Ask'))+rw('Against the area','+9% to +25%','Over the AED 2,238/ft² Creek Harbour median.',Mm('cw2Prem'))+rw('All units, asking','AED 1.94M – 6.20M','',Mm('cw2Launch')),['dub3','dub4','wgavg']));
    X.push(sec('L2-am','life','Amenities','pool · gym · kids\' play',rw('Podium','infinity pool · gym · kids\' play','',Mm('cw2Amen')),['dub5']));
    X.push(sec('L2-or','land','The home in it','4503 · level 45',rw('Tower height','≈196 m, 54 floors','',Mm('cw2H'))+rw('Home 4503',`level 45 · ≈${H45Y} m up`,'The west corner, facing Burj Khalifa.',Mm('h45Pos')),['geo']));
    X.push(sunSec(2,'sun','Light and shade'));
  }
  if(j>=3)intel45(j,K,X);
  const w=wxSec(j);if(w&&(j===0||j===6))X.push(w);
  return {K,X};
}
function renderIntel(j,anim){
  if(TW.on){l3Intel();return}
  const l=L[j],st=ib.scrollTop,same=ib._j===j;
  ih.innerHTML=`<p class="k"><span>Layer ${j+1} / ${L.length} · ${l.kind}</span><span>${dateF.format(new Date())}</span></p><h2>${esc(l.name)}</h2><p class="q45"><b>The question</b><span>${esc(l.q)}</span></p><p>${esc(l.sub)}</p><p class="tbar" hidden></p>`;
  const o=intelOf(j),K=o.K.filter(k=>grpOn(k.c)),X=buyerOrder(o.X.filter(x=>x.c==='verdict'||grpOn(x.c)));
  const keys=[];X.forEach(x=>x.s.forEach(k=>{if(!keys.includes(k))keys.push(k)}));
  ib.innerHTML=(isPhone()?`<div class="hero">${heroHTML(j)}</div>`:'')+(XR.want?(bnOn()?(bnXL()&&XM.sel&&!BN.sel?xmSelHTML():'')+bnKey()+(bnXL()?xrKey(true):''):xrKey()):'')+(K.length?`<div class="kp">${K.map(k=>k.h).join('')}</div>`:'')+X.map(x=>x.h).join('')+(X.length?'':'<p class="sig">Every data layer is switched off. Turn one on in the layer manager.</p>')+
    `<div id="srcs"><p class="k">Sources on this layer</p><ol>${keys.map(k=>{const s=SRCS[k];return `<li>${s[1]?`<a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a>`:s[0]}</li>`}).join('')}</ol><p id="note">Demo build, ${SRC.label}. Click any number to see the figures behind it, how it was produced and where it comes from. ≈ marks approximate positions. The film is a rendered draft, not site footage.</p></div>`;
  ib._j=j;if(same)ib.scrollTop=st;else ib.scrollTop=0;
  requestAnimationFrame(()=>{ib.querySelectorAll('[data-w]').forEach(e=>{e.style.width=e.dataset.w+'%'})});
  if(anim&&!reduce)countUp(ib);
  tvRefresh();v2Render(j,anim);
}
function countUp(root){
  root.querySelectorAll('.cu').forEach(el=>{
    const n=+el.dataset.n,d=+el.dataset.d,pre=el.dataset.cp,suf=el.dataset.cs,t0=performance.now();
    const f=t=>{const k=Math.min(1,(t-t0)/900),v=n*(1-Math.pow(1-k,3));el.textContent=pre+v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})+suf;if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f);
  });
}
function sunRefresh(){
  const s=sunSel(),rd=$('#sunrd'),nw=$('#sunnw');
  if(rd)rd.textContent=sunTxt(s);if(nw)nw.style.left=(s.t/1440*100).toFixed(2)+'%';
  const nb=ib.querySelector('[data-act="sunnow"]');if(nb)nb.hidden=S.sunMin==null;
  const si=$('#sunin');if(si&&document.activeElement!==si)si.value=Math.round(s.t);
  xdUI();
  if(shownL>=0&&holo._j===shownL)renderHolo(shownL);
  if(!dcard.hidden&&dcard._k&&(dcard._k[1]==='sunNow'||dcard._k[1]==='glass'))openCard(dcard._k[0],dcard._k[1],true);
  dirty=true;v2Render(shownL,false);
}

// ---------- data cards: the numbers behind a row ----------
const val=x=>typeof x==='function'?x():x;
const srcList=keys=>`<ol>${[...new Set(keys.filter(Boolean))].map(k=>{const s=SRCS[k];if(!s)return '';return `<li>${s[1]?`<a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a>`:s[0]}</li>`}).join('')}</ol>`;
const tagH=(g,p)=>{const t=TAGS[g]||TAGS.calc;return `<div class="ch"><span class="tag" style="--t:${t[1]}">${t[0]}</span>${p?`<span class="per">${p}</span>`:''}<button class="x" data-act="cardx" aria-label="Close">×</button></div>`};
function chartSVG(c){
  const W=356,H=c.k==='bars'?c.d.length*22+6:120;
  if(c.k==='bars'){const mx=Math.max(...c.d.map(d=>d[1]));return `<svg class="chart" viewBox="0 0 ${W} ${H}">${c.d.map((d,i)=>{const y=4+i*22,w=(W-170)*d[1]/mx;return `<text x="0" y="${y+12}" fill="${d[2]?'#eef3fa':'#a9b5c7'}" font-size="11" font-family="IBM Plex Sans,system-ui,sans-serif">${d[0]}</text><rect x="104" y="${y+3}" width="${w.toFixed(1)}" height="11" rx="1" fill="${d[2]?'#5fe0ff':'rgba(95,224,255,.45)'}"/><text x="${(110+w).toFixed(1)}" y="${y+12}" fill="#eef3fa" font-size="10.5" font-family="IBM Plex Mono,ui-monospace,monospace">${d[1].toLocaleString('en-US')}${c.u}</text>`}).join('')}</svg>`}
  const vs=c.d.map(d=>d[1]),mn=Math.min(...vs),mx=Math.max(...vs),pad=(mx-mn)*.18||1,lo=mn-pad,hi=mx+pad,n=c.d.length;
  const X=i=>18+i*(W-36)/Math.max(1,n-1),Y=v=>12+(1-(v-lo)/(hi-lo))*(H-38);
  const pts=c.d.map((d,i)=>`${X(i).toFixed(1)},${Y(d[1]).toFixed(1)}`).join(' ');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}"><polyline points="${pts}" fill="none" stroke="#5fe0ff" stroke-width="1.6"/>${c.d.map((d,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(d[1]).toFixed(1)}" r="3" fill="#03060b" stroke="#5fe0ff" stroke-width="1.4"/><text x="${X(i).toFixed(1)}" y="${(Y(d[1])-8).toFixed(1)}" text-anchor="middle" fill="#eef3fa" font-size="10" font-family="IBM Plex Mono,ui-monospace,monospace">${d[1].toLocaleString('en-US')}${c.u}</text><text x="${X(i).toFixed(1)}" y="${H-4}" text-anchor="middle" fill="#7c899e" font-size="9.5" font-family="IBM Plex Mono,ui-monospace,monospace">${d[0]}</text>`).join('')}</svg>`;
}
function metricHTML(id){
  const m=MET[id];if(!m)return '';const r=val(m.r)||[];
  return `${tagH(m.g,val(m.p))}<h3 id="cdt">${m.t}</h3><p class="cv">${val(m.v)}</p>${m.w?`<p class="cw">${m.w}</p>`:''}${m.x?`<div class="cxw">${val(m.x)}</div>`:m.c?chartSVG(m.c):''}`+
    (r.length?`<h4>The numbers behind it</h4><table>${r.map(x=>`<tr><th>${x[0]}</th><td>${x[1]}</td></tr>`).join('')}</table>`:'')+
    (m.h?`<h4>How it was produced</h4><p>${m.h}</p>`:'')+(m.n?`<p class="cn"><b>Note.</b> ${m.n}</p>`:'')+`<h4>Sources</h4>${srcList(m.s||[])}`;
}
function placeHTML(id){
  const q=PI[id];if(!q)return '';
  if(q.room){const r=q.room;return `${tagH('model')}<h3 id="cdt">${esc(q.n)}</h3><p class="cv">${q.dims} m · ${q.area.toFixed(1)} m²</p><h4>The numbers behind it</h4><table><tr><th>Width × depth</th><td>${q.dims} m</td></tr><tr><th>Floor area</th><td>${q.area.toFixed(1)} m² · ${fmI(q.area*10.764)} ft²</td></tr><tr><th>Ceiling</th><td>3.0 m</td></tr></table><h4>How it was produced</h4><p>Measured from the room rectangle in the 3D model of ${q.h45?'home 4503':'B203'}.</p><button class="lk" data-m="layout">Open the whole layout →</button><h4>Sources</h4>${srcList(['geo'])}`}
  const px=PX[id]||[],cs=CSRC[id],scn=SCENEP.has(id),g=q.ax?'approx':scn?'model':'calc',de=q.w[0],dn=q.w[1];
  const rows=id==='unit'?[['Position','25.2097° N, 55.3477° E'],['Tower','Creek Waters 2 · level 45'],['Glass','234° SW · 324° NW']]:
    [['From','Creek Waters 2 · 25.2099° N, 55.3483° E'],['To',`${q.ll[0].toFixed(4)}° N, ${q.ll[1].toFixed(4)}° E`],['East / west',`${de>=0?'+':'−'}${fmI(Math.abs(de))} m`],['North / south',`${dn>=0?'+':'−'}${fmI(Math.abs(dn))} m`],['Straight line',fmD(q.d)+(q.ax?' (approximate)':'')],['Bearing',`${q.b.toFixed(1)}° ${card(q.b)}`],['Position from',cs?cs[0]:scn?'the georeferenced 3D scene (±20 m)':'published map coordinates']];
  if(MKT[id])rows.unshift(['Median, ready apartments',`AED ${fmI(MKT[id][0])}/ft²`+(MKT[id][1]!=null?` · ${pct(MKT[id][1])} since spring`:'')]);
  const fly=LIVE.act&&id!=='unit'&&!TW3[id]&&q.ll?`<button class="lk" data-act="visit" data-id="${id}">Fly there on the live map →</button>`:'';
  return `${tagH(g)}<h3 id="cdt">${esc(q.n)}</h3><p class="cv">${id==='unit'?'Target':`${fmD(q.d)} · ${fmB(q.b)}`}</p>${px[0]?`<p class="cw">${px[0]}</p>`:''}${fly}<h4>The numbers behind it</h4><table>${rows.map(x=>`<tr><th>${x[0]}</th><td>${x[1]}</td></tr>`).join('')}</table>`+
    (id==='unit'?'':`<h4>How it was produced</h4><p>East and north metres from the two coordinates (111,320 m × cos(latitude) per degree of longitude, 110,540 m per degree of latitude), then the straight-line distance and the bearing from true north. Accurate to a few metres at these distances; the position itself carries the uncertainty shown.</p>`)+
    (PMET[id]?`<button class="lk" data-m="${PMET[id]}">Open the full data card →</button>`:'')+(TW3[id]?`<button class="lk" data-tw3="${id}">Open ${esc(q.n)} in 3D →</button>`:'')+`<h4>Sources</h4>${srcList([cs&&cs[1],px[1],'geo'])}`;
}
function secHTML(id){
  const m=SECMETA[id];if(!m)return '';
  return `<div class="ch"><span class="tag" style="--t:var(--${m.c})">${CAT[m.c]||'Section'}</span><button class="x" data-act="cardx" aria-label="Close">×</button></div><h3 id="cdt">${m.t}</h3><p class="cw">Every row in this section opens its own card with the figures behind it. Each card carries one of these tags:</p><div class="legend" style="margin-top:8px">${Object.values(TAGS).map(t=>`<span style="--t:${t[1]}"><i></i>${t[0]}</span>`).join('')}</div><h4>Sources for this section</h4>${srcList(m.s)}`;
}
function openCard(kind,id,keep){
  const h=kind==='m'?metricHTML(id):kind==='p'?placeHTML(id):secHTML(id);if(!h)return;
  const st=dcard.scrollTop;dcard.innerHTML=h;dcard.hidden=false;dcard._k=[kind,id];if(keep)dcard.scrollTop=st;else dcard.scrollTop=0;tvRefresh();
  if(!keep){const x=dcard.querySelector('.x');if(x)x.focus({preventScroll:true})}
}
const closeCard=()=>{dcard.hidden=true;dcard._k=null};

// ---------- depth bar, crumbs, live strip ----------
function buildDepth(){
  stopsEl.innerHTML=L.map((l,i)=>{const C=camAt(l.f),r=Math.hypot(C.x,C.y,C.z-1.5);return `<li style="left:${(i/TOP*100).toFixed(3)}%"><button data-i="${i}" aria-label="Fly to ${esc(l.name)}" title="${esc(l.name)}"><b>${String(i+1).padStart(2,'0')}</b><span>${l.short}</span></button><small>${l.kind} · ${i>=4?'inside':fmD(r)}</small></li>`}).join('');
}
function fitDepth(){
  depthEl.classList.remove('cmp');
  const rs=[...stopsEl.querySelectorAll('span')].map(s=>s.getBoundingClientRect());let ov=false;
  for(let i=1;i<rs.length;i++)if(rs[i].left<rs[i-1].right+8)ov=true;
  depthEl.classList.toggle('cmp',ov);
}
function renderPath(j){
  $('#crumbs').innerHTML=L.slice(0,j+1).map((x,i)=>i<j?`<button data-i="${i}">${x.short}</button><span class="sep">›</span>`:`<span aria-current="page">${x.short}</span>`).join('');
  [...stopsEl.children].forEach((li,i)=>{li.classList.toggle('cur',i===j);li.querySelector('button').setAttribute('aria-current',i===j?'true':'false')});
  $('#up').disabled=j===0;$('#down').disabled=j===TOP;tourLabel();v2Path(j);
}
const dateF=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dubai',weekday:'short',day:'2-digit',month:'short'});
const clkF=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dubai',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
let lastMin=-1;
function clock(){
  $('#clk').textContent=clkF.format(new Date());
  const m=Math.floor(dxbNow().min);
  if(m!==lastMin){lastMin=m;xdUI();if(S.sunMin==null){sunRefresh();if(shownL>=0&&!drag)renderIntel(shownL,false)}}
}
async function liveWx(){
  try{const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=25.2099&longitude=55.3483&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_direction_10m&timezone=Asia%2FDubai');
    if(r.ok){const c=(await r.json()).current||{};if(c.temperature_2m!=null)S.wx={t:c.temperature_2m,h:c.relative_humidity_2m,f:c.apparent_temperature,ws:c.wind_speed_10m,wd:c.wind_direction_10m}}}catch(e){}
  try{const r=await fetch('https://marine-api.open-meteo.com/v1/marine?latitude=25.30&longitude=55.25&current=wave_height,sea_surface_temperature&timezone=Asia%2FDubai');
    if(r.ok){const c=(await r.json()).current||{};S.sea={wh:c.wave_height,sst:c.sea_surface_temperature}}}catch(e){}
  const w=S.wx,el=$('#wx');
  if(w){el.innerHTML=`<b>${w.t.toFixed(0)}°C</b> · ${Math.round(w.h)}% · wind ${Math.round(w.ws)} km/h ${card(w.wd)}${S.sea&&S.sea.sst!=null?` · sea <b>${S.sea.sst.toFixed(0)}°C</b>`:''}`;el.hidden=false}
  if(shownL>=0&&!drag)renderIntel(shownL,false);
}

// ---------- layer manager: on/off, solo, density, presets ----------
const $$=s=>[...document.querySelectorAll(s)];
const EYE='<svg viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>';
const GDEF={land:1,move:1,xr:1,bn:1};
function buildLayers(){
  $('#layers .pre').innerHTML=Object.entries(PRESETS).map(([k,p])=>`<button data-pre="${k}" aria-pressed="false">${p.n}</button>`).join('');
  lgEl.innerHTML=LAYERS.map(g=>{
    const op=S.gx[g.g]!=null?S.gx[g.g]:!!GDEF[g.g];
    return `<div class="grp${op?' op':''}" data-g="${g.g}" style="--c:var(--${g.g})"><div class="gh"><button class="gx" data-gx="${g.g}" aria-expanded="${op}" aria-label="${g.n}: show sub-layers"><i class="chev"></i></button><i class="cdot"></i><span class="gn">${g.n}</span><span class="gc" data-gc="${g.g}"></span><button class="eye" data-ge="${g.g}" aria-pressed="true" aria-label="${g.n} on or off">${EYE}</button></div>`+
      `<div class="gsub">${g.sub.map(s=>`<div class="row" data-r="${s.id}"><button class="eye" data-se="${s.id}" aria-pressed="true" aria-label="${s.n} on or off">${EYE}</button><span>${LK2&&SW[s.id]?SW[s.id]:''}${s.n}</span><span class="sc2" data-sc="${s.id}"></span>${g.g==='hud'?'<i></i>':`<button class="solo" data-so="${s.id}" aria-pressed="false" title="Solo: show only this layer" aria-label="Solo ${s.n}">S</button>`}</div>`).join('')}</div></div>`;
  }).join('');
  syncLayers();layerCounts();
}
function syncLayers(){
  $$('[data-dens]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.dens===S.dens?'true':'false'));
  $$('[data-pre]').forEach(b=>{const k=b.dataset.pre,on=S.buyer?PRESETS[k].buyer===S.buyer:k===S.preset;b.setAttribute('aria-pressed',on?'true':'false');b.classList.toggle('bl',!!PRESETS[k].buyer)});
  layersEl.classList.toggle('soloing',!!S.solo);
  LAYERS.forEach(g=>{
    const el=lgEl.querySelector(`[data-g="${g.g}"]`);if(!el)return;
    el.classList.toggle('off',!grpOn(g.g));
    el.querySelector('[data-ge]').setAttribute('aria-pressed',g.sub.some(s=>S.vis[s.id])?'true':'false');
    g.sub.forEach(s=>{
      const r=el.querySelector(`[data-r="${s.id}"]`);r.classList.toggle('off',!subOn(s.id));r.classList.toggle('solo-on',S.solo===s.id);
      r.querySelector('[data-se]').setAttribute('aria-pressed',S.vis[s.id]?'true':'false');
      const so=r.querySelector('[data-so]');if(so)so.setAttribute('aria-pressed',S.solo===s.id?'true':'false');
    });
  });
}
function layerCounts(){
  LAYERS.forEach(g=>{
    let t=0,has=false;
    g.sub.forEach(s=>{const e=lgEl.querySelector(`[data-sc="${s.id}"]`);if(!e)return;
      if(s.ids){has=true;const n=subOn(s.id)?(S.cnt[s.id]||0):0;t+=n;e.textContent=n;e.title=`${n} of ${s.ids.length} in view`;e.style.opacity=n?1:.4}else e.textContent=''});
    const ge=lgEl.querySelector(`[data-gc="${g.g}"]`);if(ge){ge.textContent=has?t:'';ge.title=has?`${t} in view`:'';ge.style.opacity=t?1:.4}
  });
}
function layersChanged(){save();syncLayers();layerCounts();RAD.key='';renderIntel(shownL<0?cur:shownL,false);dirty=true}
function applyPreset(k){
  const p=PRESETS[k];if(!p)return;
  for(const id in SUBS)if(SUBS[id].g!=='xr'&&SUBS[id].g!=='bn')S.vis[id]=p.subs==='*'||p.subs.includes(id);
  S.solo=null;S.dens=p.dens||S.dens;S.preset=k;S.buyer=p.buyer||null;buyerUI();if(shownL>=0)renderHolo(shownL);layersChanged();
}

// ---------- search: places, rooms and data cards ----------
function search(v){
  v=v.trim().toLowerCase();if(!v){qres.hidden=true;qres.innerHTML='';return}
  const P=[...POIS,...RM].filter(q=>(q.n+' '+(q.s||'')+' '+(RL[q.id]||'')).toLowerCase().includes(v)).slice(0,6);
  const X=Object.entries(MET).filter(([k,m])=>m.t.toLowerCase().includes(v)).slice(0,4);
  qres.innerHTML=P.map(q=>`<button data-fp="${q.id}" style="--c:var(--${q.c})"><i></i><span>${esc(q.n)}</span><small>${q.room?'room':q.id==='unit'?'target':fmD(q.d)}</small></button>`).join('')+
    X.map(([k,m])=>`<button data-m="${k}" style="--c:var(--lock)"><i></i><span>${m.t}</span><small>data</small></button>`).join('')+(P.length||X.length?'':'<p>No match</p>');
  qres.hidden=false;
}
const closeSearch=()=>{qres.hidden=true;qIn.value=''};
function focusPOI(id){
  const q=PI[id];if(!q)return;
  const k=SUBOF[id];if(k&&!subOn(k)){S.solo=null;S.vis[k]=true;S.preset='custom';layersChanged()}
  const near=a=>a.reduce((b,x)=>Math.abs(x-cur)<Math.abs(b-cur)?x:b);
  let j=cur;
  if(q.room)j=cur>=4?cur:4;
  else{const m=[],e=[];LV.forEach((l,i)=>{if(l.m.includes(id))m.push(i);else if(l.e.includes(id))e.push(i)});j=m.length?near(m):e.length?near(e):cur}
  S.hl={id,t:performance.now(),j};dirty=true;
  if(j!==base()){stopTour();go(j)}
  openCard('p',id);closeSearch();qIn.blur();
}

// ---------- measuring: places, radar points or the ground ----------
const w2s=(e,n)=>{const [x,y]=dirS(e,n);return [x/SCL,y/SCL]};
function poiPt(id){const q=PI[id];if(!q)return null;return {n:q.s||q.n,w:q.w||s2w(q.p[0],q.p[1]),p:q.p}}
function enPt(e,n,lab){const [x,y]=w2s(e,n);return {n:lab,w:[e,n],p:[x,y,0]}}
function groundAt(X,Y){
  const C=S.cam;if(!C)return null;
  let u=(X-G.ox)/G.dw*100,v=(Y-G.oy)/G.dh*100;
  const J=JOIN,p=C.p;let w=0;
  if(p>J.f-J.pre&&p<=J.f)w=ease((p-J.f+J.pre)/J.pre);else if(p>J.f&&p<J.f+J.post)w=1-ease((p-J.f)/J.post);
  if(w>0&&!LIVE.act&&!XF.C){const s=1+(J.s-1)*w;u=50+(u-50-J.dx*w)/s;v=50+(v-50-J.dy*w)/s}
  const xs=(u/100-.5)/KX,ys=(.5-v/100)/KY,M=C.M;
  const dx=M[0]*xs+M[1]*ys-M[2],dy=M[3]*xs+M[4]*ys-M[5],dz=M[6]*xs+M[7]*ys-M[8];
  if(dz>=-1e-6)return null;const t=-C.z/dz;if(!(t>0)||t*Math.hypot(dx,dy,dz)>60000)return null;
  const x=C.x+t*dx,y=C.y+t*dy;return {n:'Ground point',w:s2w(x,y),p:[x,y,0]};
}
function measPick(pt){if(!pt)return;const M=S.meas;if(!M.a||M.b){M.a=pt;M.b=null}else M.b=pt;measOut();dirty=true}
function measOut(){
  const M=S.meas;
  if(!M.on)measR.innerHTML='';
  else if(!M.a)measR.innerHTML='<b>Pick point A</b>a place, the radar or the ground';
  else if(!M.b){const d=Math.hypot(M.a.w[0],M.a.w[1]);measR.innerHTML=`<b>A · ${esc(M.a.n)}</b>${d>2?fmD(d)+' from Creek Waters 2 · ':''}now pick B`}
  else{const de=M.b.w[0]-M.a.w[0],dn=M.b.w[1]-M.a.w[1];measR.innerHTML=`<b>${esc(M.a.n)} → ${esc(M.b.n)}</b><span>${fmD(Math.hypot(de,dn))}</span> · ${fmB(norm(Math.atan2(de,dn)*R2D))}`}
}
function measToggle(on){
  const M=S.meas;M.on=on==null?!M.on:on;M.a=M.b=null;
  measB.setAttribute('aria-pressed',M.on?'true':'false');stage.classList.toggle('meas',M.on);measOut();dirty=true;
}

// ---------- arrival: scan, lock, ping ----------
function arriveFx(j){
  if(S.hl&&S.hl.j===j)S.hl.t=performance.now();
  shownL=j;renderIntel(j,true);renderHolo(j);
  if(reduce){dirty=true;return}
  swt.textContent='Scanning · '+L[j].name;sweepEl.classList.remove('go');void sweepEl.offsetWidth;sweepEl.classList.add('go');
  geo.classList.remove('scan');void geo.getBoundingClientRect();geo.classList.add('scan');
  holo.classList.remove('lk');void holo.offsetWidth;holo.classList.add('lk');
  const f=L[j].focus&&MK[L[j].focus];if(f){f.classList.remove('lk');void f.offsetWidth;f.classList.add('lk')}
  S.ping=performance.now();sweep();setTimeout(()=>tone([659.25,987.77],{dur:.5,gain:.03,gap:.07}),700);
  clearTimeout(arriveFx.t);arriveFx.t=setTimeout(()=>{sweepEl.classList.remove('go')},1300);
  dirty=true;
}

// ---------- flight engine: two films, the zoom-in and its exact reverse ----------
const tIn=p=>(p+.5)/FPS,tOut=p=>(LAST-p+.5)/FPS;
const pos=()=>LIVE.act?LIVE.p:(active==='in'?vin.currentTime*FPS-.5:LAST-(vout.currentTime*FPS-.5));
const base=()=>flying&&target>=0?target:cur;
function show(d){active=d;vin.classList.toggle('on',d==='in');vout.classList.toggle('on',d==='out')}
function tourLabel(){tourB.textContent=touring||flying?'Stop':cur<TOP?'Descend':'Fly out'}
function setFlying(b){flying=b;document.body.classList.toggle('flying',b);if(!b)wind(0);tourLabel();dirty=true}
function preseek(){const o=active==='in'?vout:vin;if(o.readyState>=1)o.currentTime=active==='in'?tOut(R[cur]):tIn(R[cur])}
// if the phone refuses to play without a tap, a flight already under way cuts straight to its level
function start(v){const p=v.play();if(p)p.catch(e=>{if(e&&e.name==='NotAllowedError'&&flying&&target>=0)jump(target)})}
function stamp(j){try{history.replaceState(null,'','#'+L[j].id)}catch(e){}}
function go(j,o={}){
  if(!ready)return;if(gvGo(j,o))return;warmOut();
  if((XF.C||XF.anim)&&!o.xf){xfBack(cur,()=>go(j,Object.assign({},o,{xf:1})));return}
  j=clamp(j,0,TOP);
  if(reduce||o.jump)return jump(j);
  if(LIVE.act){
    if(j<=LTOP){liveFly(j,o);return}
    LIVE.pend=j;
    if(!LIVE.fly&&!LIVE.blend&&Math.abs(LIVE.p-R[LTOP])<.5){LIVE.pend=-1;liveToFilm();filmGo(j,o)}
    else liveFly(LTOP,o);
    return;
  }
  if(liveWanted()&&j<=LTOP){LIVE.pend=j;filmGo(LTOP,o);return}
  filmGo(j,o);
}
function filmGo(j,o={}){
  const p=pos();
  if(!flying&&Math.abs(p-R[j])<1){if(j!==cur)arrive(j);return}
  const dir=R[j]>p?'in':'out',hops=Math.abs(j-lf(p));
  const rate=o.rate||Math.min(1.75,1+.25*Math.max(0,Math.ceil(hops-.05)-1));
  target=j;fdir=dir;setFlying(true);renderPath(j);
  const v=V(dir);v.playbackRate=rate;
  if(dir===active){token++;if(v.paused)start(v)}
  else{
    const my=++token,q=pos();V(active).pause();
    const t=dir==='in'?tIn(q):tOut(q);
    const go2=()=>{if(my!==token)return;show(dir);start(v)};
    if(Math.abs(v.currentTime-t)<.6/FPS&&v.readyState>=2)go2();
    else{v.addEventListener('seeked',go2,{once:true});v.currentTime=t}
  }
}
function arrive(j){
  if(LIVE.act){liveArrive(j);return}
  token++;const v=V(active);v.pause();
  const t=active==='in'?tIn(R[j]):tOut(R[j]);
  if(Math.abs(v.currentTime-t)>.3/FPS)v.currentTime=t;
  cur=j;target=-1;setFlying(false);renderPath(j);preseek();stamp(j);buf.hidden=true;
  if(liveWanted()&&j<=LTOP){const t2=LIVE.pend;filmToLive(j);if(t2>=0&&t2!==j){liveFly(t2,{});return}}
  arriveFx(j);
  say(`${L[j].name}. ${L[j].q} ${L[j].sub}.`);
  if(touring){clearTimeout(tourT);tourT=setTimeout(tourNext,3600)}
}
function jump(j){
  LIVE.fly=null;LIVE.blend=null;LIVE.pend=-1;
  token++;V(active).pause();show('in');vin.currentTime=tIn(R[j]);vout.currentTime=tOut(R[j]);
  cur=j;target=-1;setFlying(false);renderPath(j);stamp(j);
  if(liveWanted()&&j<=LTOP)filmToLive(j);else if(LIVE.act){LIVE.act=false;liveGeom();document.body.classList.remove('live');liveUI()}
  arriveFx(j);
}
function flightStep(){
  const p=pos();
  if(target>=0&&active===fdir){
    const rem=fdir==='in'?R[target]-p:p-R[target];
    if(rem<=.35||V(active).ended){arrive(target);return}
  }
  wind(Math.min(1,.6+.35*(V(active).playbackRate-1)),lf(p)/TOP);
}
function tour(){
  if(!ready)return;
  if(touring){stopTour();return}
  if(flying){const x=lf(pos());go(fdir==='in'?Math.ceil(x-.02):Math.floor(x+.02),{rate:1});return}
  if(cur<TOP){touring=true;tourLabel();clearTimeout(tourT);tourT=setTimeout(tourNext,300)}
  else go(0,{rate:1});
}
function tourNext(){if(!touring)return;if(cur>=TOP){stopTour();return}go(cur+1,{rate:1})}
function stopTour(){if(!touring)return;touring=false;clearTimeout(tourT);tourLabel()}

// scrub: drag the depth gauge to move through the film by hand
function seekWant(){if(!vin.seeking&&Math.abs(vin.currentTime-tIn(want))>.4/FPS)vin.currentTime=tIn(want)}
vin.addEventListener('seeked',()=>{if(scrubbing)seekWant()});
(function(el){
  const at=e=>{const r=el.getBoundingClientRect();want=pf(clamp((e.clientX-r.left)/r.width,0,1)*TOP);
    if(liveWanted()){
      if(want<=R[LTOP]){if(!LIVE.act){LIVE.act=true;liveGeom();document.body.classList.add('live');liveUI()}LIVE.p=want;LIVE.off=false;setPose(livePose(want));dirty=true;return}
      if(LIVE.act){LIVE.act=false;liveGeom();document.body.classList.remove('live');show('in');liveUI()}
    }
    seekWant()};
  el.addEventListener('pointerdown',e=>{
    if(!ready||TW.on)return;e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(x){}
    stopTour();const q=pos();LIVE.fly=null;LIVE.blend=null;LIVE.pend=-1;token++;target=-1;setFlying(false);V(active).pause();
    if(active!=='in'){vin.currentTime=tIn(q);show('in')}
    scrubbing=true;document.body.classList.add('scrub');at(e);dirty=true;
  });
  el.addEventListener('pointermove',e=>{if(scrubbing)at(e)});
  const end=()=>{if(!scrubbing)return;scrubbing=false;document.body.classList.remove('scrub');const j=Math.round(lf(want));if(Math.abs(pos()-R[j])<1)arrive(j);else go(j,{rate:1})};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
})($('#drail'));

// ---------- sound: synthesised, off until you turn it on ----------
const AU={on:false,ctx:null};
function auInit(){
  if(AU.ctx)return;const Cx=window.AudioContext||window.webkitAudioContext;if(!Cx)return;
  const ctx=new Cx(),len=ctx.sampleRate*2,b=ctx.createBuffer(1,len,ctx.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  const src=ctx.createBufferSource();src.buffer=b;src.loop=true;
  const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=600;bp.Q.value=.7;
  const wg=ctx.createGain();wg.gain.value=0;const m=ctx.createGain();m.gain.value=.6;
  src.connect(bp).connect(wg).connect(m).connect(ctx.destination);src.start();Object.assign(AU,{ctx,bp,wg,m});
}
function tone(fs,o={}){
  if(!AU.on||!AU.ctx)return;const {dur=.5,gain=.05,type='sine',gap=.09}=o,t0=AU.ctx.currentTime+.01;
  fs.forEach((f,i)=>{const os=AU.ctx.createOscillator(),g=AU.ctx.createGain(),s=t0+i*gap;os.type=type;os.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(gain,s+.012);g.gain.exponentialRampToValueAtTime(.0001,s+dur);os.connect(g).connect(AU.m);os.start(s);os.stop(s+dur+.05)});
}
function wind(level,depth=0){if(!AU.ctx)return;const t=AU.ctx.currentTime;AU.wg.gain.setTargetAtTime(AU.on?level*.12:0,t,.35);AU.bp.frequency.setTargetAtTime(900-depth*520,t,.5)}
function sweep(){
  if(!AU.on||!AU.ctx)return;const os=AU.ctx.createOscillator(),g=AU.ctx.createGain(),t=AU.ctx.currentTime+.01;
  os.type='sine';os.frequency.setValueAtTime(300,t);os.frequency.exponentialRampToValueAtTime(1300,t+.9);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.02,t+.08);g.gain.linearRampToValueAtTime(0,t+.95);os.connect(g).connect(AU.m);os.start(t);os.stop(t+1);
}
function sound(){auInit();if(!AU.ctx)return;AU.on=!AU.on;if(AU.ctx.state==='suspended')AU.ctx.resume();sndB.setAttribute('aria-pressed',AU.on?'true':'false');if(AU.on)tone([523.25,659.25],{dur:.5,gain:.035});else wind(0)}
function fs(){if(!document.fullscreenEnabled)return;const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();if(p)p.catch(()=>{})}
function panel(on){document.body.classList.toggle('nopanel',!on);pnlB.setAttribute('aria-pressed',on?'true':'false');setTimeout(measure,480);measure()}

// ---------- input ----------
let drag=false;
const roadEl=$('#road');let roadFrom=null;
function road(on){if(on===!roadEl.hidden)return;roadEl.hidden=!on;if(on){roadFrom=document.activeElement;stopTour();$('#roadX').focus()}else if(roadFrom&&roadFrom.focus)roadFrom.focus()}
document.addEventListener('click',e=>{
  const T=e.target,c=s=>T.closest(s);let el;
  if(c('#xrB')){if(LIVE.act){lmSet(LMD.m==='xray'?'real':'xray');return}if(bnOn())bnMood(false);else xrToggle();return}
  if(c('#bnB')){if(LIVE.act){lmSet(LMD.m==='bones'?'real':'bones');return}if(XR.want&&!BN.want)bnMood(true);else bnToggle();return}
  if(c('#roadB')||c('[data-act="road"]')){road(true);return}
  if(c('#roadX')||T===roadEl){road(false);return}
  if(el=c('[data-act]')){const a=el.dataset.act;if(a==='cardx')closeCard();else if(a==='recentre')liveRecentre();else if(a==='visit')liveVisit(el.dataset.id);else if(a==='sunnow'){S.sunMin=null;sunRefresh();renderIntel(shownL,false)}return}
  if(el=c('[data-tg]')){const id=el.dataset.tg,sc=el.closest('.sc'),op=sc.classList.contains('cl');sc.classList.toggle('cl',!op);el.setAttribute('aria-expanded',op?'true':'false');S.open[id]=op;
    if(op)requestAnimationFrame(()=>sc.querySelectorAll('[data-w]').forEach(x=>{x.style.width=x.dataset.w+'%'}));return}
  if(el=c('[data-si]')){openCard('s',el.dataset.si);return}
  if(el=c('[data-se]')){const k=el.dataset.se;S.vis[k]=!S.vis[k];if(!S.vis[k]&&S.solo===k)S.solo=null;S.preset='custom';layersChanged();return}
  if(el=c('[data-ge]')){const g=LAYERS.find(x=>x.g===el.dataset.ge),any=g.sub.some(s=>S.vis[s.id]);g.sub.forEach(s=>{S.vis[s.id]=!any});if(any&&S.solo&&SUBS[S.solo].g===g.g)S.solo=null;S.preset='custom';layersChanged();return}
  if(el=c('[data-so]')){const k=el.dataset.so;S.solo=S.solo===k?null:k;if(S.solo)S.vis[k]=true;layersChanged();return}
  if(el=c('[data-gx]')){const g=el.dataset.gx,gr=el.closest('.grp'),op=!gr.classList.contains('op');gr.classList.toggle('op',op);el.setAttribute('aria-expanded',op?'true':'false');S.gx[g]=op;save();return}
  if(el=c('[data-dens]')){S.dens=el.dataset.dens;layersChanged();return}
  if(el=c('[data-pre]')){applyPreset(el.dataset.pre);return}
  if(el=c('[data-fp]')){focusPOI(el.dataset.fp);return}
  if(el=c('[data-m]')){openCard('m',el.dataset.m);if(el.closest('#qres')){closeSearch();qIn.blur()}return}
  if(el=c('[data-p]')){openCard('p',el.dataset.p);return}
  if(el=c('[data-tw3]')){closeCard();twinOpen(el.dataset.tw3);return}
  if(el=c('.lb')){const id=el.dataset.id;if(S.meas.on)measPick(poiPt(id));else if(TW3[id])twinOpen(id);else openCard('p',id);return}
  if(el=c('[data-ev]')){const e=EVT[+el.dataset.ev];S.play=false;setT(e.t);if(e.j!=null&&e.j!==base()){stopTour();go(e.j)}return}
  if(el=c('[data-i]')){stopTour();go(+el.dataset.i);return}
  const id=c('button')?.id;
  if(id==='up'){stopTour();go(base()-1)}else if(id==='down'){stopTour();go(base()+1)}else if(id==='tour')tour();else if(id==='fs')fs();else if(id==='snd')sound();
  else if(id==='pnl')panel(document.body.classList.contains('nopanel'));
  else if(id==='lyB'){const o=document.body.classList.toggle('lyopen');$('#lyB').setAttribute('aria-expanded',o?'true':'false');$('#lyB').title=o?'Fold the layers':'Show the layers';dirty=true}
  else if(id==='measB')measToggle();
  else if(id==='tplay')togglePlay();
  else if(id==='tnowb'){S.play=false;setT(NOWT)}
  else if(id==='xdplay'){XD.play=!XD.play;if(XD.play&&S.sunMin==null)S.sunMin=sunT();xdUI()}
  else if(id==='xdnowb'){XD.play=false;xdSet(dxbNow().min,true)}
  else if(id==='wLive'){liveSet(true)}else if(id==='wFilm'){liveSet(false)}
  else if(c('#twinB')){twinOpen()}
  else if(c('#stage')){if(performance.now()-LIVE.supp<300)return;if(S.meas.on)measPick(groundAt(e.clientX,e.clientY));else if(!dcard.hidden)closeCard()}
  if(!c('.srch'))qres.hidden=true;
});
document.addEventListener('input',e=>{if(e.target.id==='sunin'){S.sunMin=+e.target.value;drag=true;sunRefresh()}else if(e.target===qIn)search(qIn.value)});
document.addEventListener('change',e=>{if(e.target.id==='sunin'){drag=false;renderIntel(shownL,false)}});
qIn.addEventListener('focus',()=>{if(qIn.value)search(qIn.value)});
qIn.addEventListener('keydown',e=>{
  const b=qres.querySelector('button');
  if(e.key==='Enter'&&b){e.preventDefault();b.click()}else if(e.key==='ArrowDown'&&b){e.preventDefault();b.focus()}else if(e.key==='Escape'){closeSearch();qIn.blur()}
});
qres.addEventListener('keydown',e=>{
  const bs=[...qres.querySelectorAll('button')],i=bs.indexOf(document.activeElement);if(i<0)return;
  if(e.key==='ArrowDown'){e.preventDefault();(bs[i+1]||bs[i]).focus()}else if(e.key==='ArrowUp'){e.preventDefault();(i?bs[i-1]:qIn).focus()}else if(e.key==='Escape'){closeSearch();qIn.focus()}
});
rdr.addEventListener('click',e=>{
  const r=rdr.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top;let best=null,bd=12;
  for(const h of RAD.hits){const d=Math.hypot(h[0]-X,h[1]-Y);if(d<bd){bd=d;best=h}}
  if(S.meas.on){
    e.stopPropagation();
    if(best)measPick(poiPt(best[2]));
    else{const sz=rdr.clientWidth,cx=sz/2,R0=cx-3,k=R0/S.rr;if(Math.hypot(X-cx,Y-cx)<=R0)measPick(enPt((X-cx)/k,(cx-Y)/k,'Radar point'))}
    return;
  }
  if(best){e.stopPropagation();openCard('p',best[2])}
});
let wt=0,armed=true,acc=0;
function wheel(e){
  if(isPhone()||TW.on)return;
  // at rest on the live map the wheel zooms the map, like Google Earth; the level bar still flies between levels
  if(LIVE.act&&LIVE.hands&&e.currentTarget===stage){if(!e.target.closest('#mapw')){e.preventDefault();liveWheel(e)}return}
  e.preventDefault();if(!ready)return;
  clearTimeout(wt);wt=setTimeout(()=>{armed=true;acc=0},180);
  if(!armed)return;acc+=e.deltaY;
  if(Math.abs(acc)>=24){armed=false;stopTour();go(base()+Math.sign(acc))}
}
stage.addEventListener('wheel',wheel,{passive:false});depthEl.addEventListener('wheel',wheel,{passive:false});
let sy=null,sx=0;
stage.addEventListener('touchstart',e=>{if(e.touches.length>1){sy=null;return}const t=e.touches[0];sy=t.clientY;sx=t.clientX},{passive:true});   // two fingers: a pinch (shell.js), not a swipe
stage.addEventListener('touchend',e=>{
  if(sy===null)return;if(LIVE.act||TW.on||XR.P>0){sy=null;return}const t=e.changedTouches[0],dy=t.clientY-sy,dx=t.clientX-sx;sy=null;
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.2){stopTour();go(base()+(dx<0?1:-1))}
},{passive:true});
addEventListener('keydown',e=>{
  if(!roadEl.hidden){if(e.key==='Escape'){e.preventDefault();road(false)}return}
  if(TW.on){if(!e.metaKey&&!e.ctrlKey&&!e.altKey)twKey(e);return}
  if(e.metaKey||e.ctrlKey||e.altKey)return;if(e.target.matches('input'))return;
  if(gvKey(e)){e.preventDefault();return}   // Gravity (gdx.js): G, and the map's own keys while it is on
  const k=e.key;if((k===' '||k==='Enter')&&e.target.closest('button'))return;
  if((k===' '||k==='Enter')&&e.target.closest('[role="button"]')){e.preventDefault();e.target.closest('[role="button"]').click();return}
  let j=null;
  if(k==='ArrowDown'||k==='ArrowRight'||k==='PageDown'||k==='+'||k==='=')j=base()+1;
  else if(k==='ArrowUp'||k==='ArrowLeft'||k==='PageUp'||k==='-')j=base()-1;
  else if(k==='Home')j=0;else if(k==='End')j=TOP;
  else if(k>='1'&&k<='9'&&+k<=L.length)j=+k-1;
  else if(k===' '){e.preventDefault();tour();return}
  else if(k==='f'){fs();return}else if(k==='m'){sound();return}
  else if(k==='i'){panel(document.body.classList.contains('nopanel'));return}
  else if(k==='Escape'){if(XF.C){xfBack(cur);return}if(!dcard.hidden)closeCard();else if(S.meas.on)measToggle(false);else qres.hidden=true;return}
  else if(k==='r'){measToggle();return}
  else if(k==='x'){if(LIVE.act){lmSet(LMD.m==='xray'?'real':'xray');return}if(bnOn())bnMood(false);else xrToggle();return}
  else if(k==='b'){if(LIVE.act){lmSet(LMD.m==='bones'?'real':'bones');return}if(XR.want&&!BN.want)bnMood(true);else bnToggle();return}
  else if(k==='c'&&LIVE.act){liveRecentre();return}
  else if(k==='l'){liveSet(!LIVE.on);return}
  else if(k==='['){S.play=false;setT(S.t-1);return}
  else if(k===']'){S.play=false;setT(S.t+1);return}
  else if(k==='0'){S.play=false;setT(NOWT);return}
  else if(k==='p'){togglePlay();return}
  if(j!==null){e.preventDefault();stopTour();go(j)}
});
addEventListener('hashchange',()=>{const j=hashIdx();if(j>=0&&j!==cur&&!flying)go(j)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&flying&&target>=0)jump(target)});
addEventListener('resize',()=>{clearTimeout(measure.t);measure.t=setTimeout(measure,80)});
phoneQ.addEventListener('change',()=>{measure();renderIntel(shownL<0?cur:shownL,false)});
if(!document.fullscreenEnabled)fsB.hidden=true;

// ---------- v4: layer heroes ----------
const htag=a=>`<p class="ft">${a.map(k=>{const t=TAGS[k]||TAGS.calc;return `<span class="htag" style="--t:${t[1]}">${t[0]}</span>`}).join('')}</p>`;
function heroHTML(j){
  const t=S.t,D=day(),s=sunSel(),live=j===5||Math.abs(t-NOWT)<.02;
  const kk=k=>`<p class="hk"><span>${k}</span><i class="${live?'lv':'tm'}">${live?'● Live':'◆ '+fmY(t)}</i></p>`;
  if(j===0){const a=dubAt(t),Yd=DUBY.map(yr),Fd=DUBF.map(yr);
    return kk('City pulse')+`<h3>Dubai property sales</h3><div class="hb"><div><p class="big">AED ${fmI(a.v)}<small>B</small></p><p class="sub">${a.lab}</p><p class="dlt">${TV.dubCh(t)}</p></div></div>`+
      chSpark({c:'mkt',t0:2007,t1:2032.6,y0:0,y1:1500,lines:[{d:Yd},{d:Fd,k:'ln fut'}],band:DUBF.map(r=>[r[0]+.5,r[1],r[2],r[3]]),at:x=>x<=2026.5?sAt(Yd,x):sAt(Fd,x)})+
      `<dl><dt>Burj Khalifa</dt><dd>7.6 km W</dd><dt>DXB airport</dt><dd>5.0 km NNE</dd></dl>`+htag(a.real?['pub']:['demo'])}
  if(j===1){const a=chAt(t);
    return kk('District pulse')+`<h3>Creek Harbour</h3><div class="hb"><div><p class="big">${a.v==null?'—':'AED '+fmI(a.v)}<small>${a.v==null?'':'/ft²'}</small></p><p class="sub">${a.lab}</p><p class="dlt">${TV.chCh(t)}</p></div></div>`+
      chSpark({c:'mkt',t0:2016,t1:2033,y0:1000,y1:3000,lines:[{d:CHQ},{d:CHF,k:'ln fut'}],band:CHF,at:x=>x<CHQ[0][0]?null:x<=CHL?sAt(CHQ,x):sAt(CHF,x)})+
      `<dl><dt>Handovers</dt><dd>${TV.chHand(t)}</dd><dt>Blue Line</dt><dd>${TV.blue(t)}</dd></dl>`+htag(a.real?['pub']:['demo'])+vstrip(t)}
  if(j===2){const p=t>=HANDOVER?100:cw2Prog(t),real=CW2PR.some(r=>Math.abs(r[0]-t)<.05);
    return kk('Project')+`<h3>Creek Waters 2</h3><div class="hb">${chRing(p,t>=HANDOVER?'DONE':'BUILT')}<div><p class="sub">${TV.cw2State(t)}</p><p class="big2">Dec 2027</p><p class="sub">handover · ${TV.hand(t)}</p></div></div>`+
      `<dl><dt>Sold</dt><dd>${TV.cw2Sold(t)}</dd><dt>Price</dt><dd>${TV.cw2Px(t)}</dd></dl>`+htag(real?['pub']:['demo'])+vstrip(t)}
  return hero45(j,kk);
}

// ---------- v4: chart sections in the panel ----------
const chw=(m,html,leg)=>`<div class="chw ck" ${Mm(m)} role="button" tabindex="0">${html}${leg||''}</div>`;
const tvs=k=>`<span data-tv="${k}" class="tvb">${TV[k](S.t)}</span>`;
function v4Sec(j){
  const X=[],t=S.t;
  if(j===0){
    const F=flowsAt(t);
    X.push(sec('V0-grav','mkt','Gravity',tvs('gTop'),chw('gravRank',chGravRank(t),legend([['Gravity','','grav'],['Creek Harbour','acc','lock']]))+rw('Creek Harbour',tvs('gDch'),'',Mm('gravLead'))+F.slice(0,4).map(f=>rw(`${f.from.n} → ${f.to.n}`,'AED '+f.v.toFixed(1)+'B a year','',Mm('gravRank'))).join('')+sg('<b>Demo signal:</b> committed money is heading south toward Dubai South and the new airport; Creek Harbour\'s gravity cooled through 2025–26, ahead of its price.')+rw('Published context','Dubai South led H1 2026 off-plan apartment sales: 7,306 deals','',Mm('gravRank')),['demo','gnh1']));
    X.push(sec('V0-sales','mkt','Sales over time',tvs('dubVal'),chw('dubSeries',chDub(),legend([['Sales value'],['Forecast','fut'],['Range','bd'],['Published','dt']]))+rw('At the rail date',tvs('dubVal'),'',Mm('dubSeries'))+rw('Change',tvs('dubCh'),'',Mm('dubSeries')),['dld','demo']));
    X.push(sec('V0-ev','land','On the time rail',`${EVT.filter(e=>e.t>NOWT).length} events ahead`,EVT.map((e,i)=>`<div class="rw ck" data-ev="${i}" role="button" tabindex="0"><span>${e.n}</span><b>${fmY(e.t)}</b>${RI}<i>${relT(NOWT,e.t)}</i></div>`).join('')+sg('Click an event to move the time rail there and fly to its layer.'),['dub1','ktblue','gndwc']));
  }
  if(j===1){
    X.push(sec('V1-px','mkt','Price over time',tvs('chPx')+'/ft²',chw('chPriceT',chCH(),legend([['AED per ft²'],['Forecast','fut'],['Range','bd'],['Published','dt']]))+rw('At the rail date',tvs('chPx')+'/ft²','',Mm('chPriceT'))+rw('Change',tvs('chCh'),'',Mm('chPriceT')),['mpq3','mph1','demo']));
    X.push(sec('V1-sw','land','Supply wave','2027 peak · 7,400 scheduled',chw('chSupply',chSup(),legend([['Scheduled','o','land'],['Likely','','land'],['Absorbed a year','hl2','land']]))+rw('At the rail date',tvs('chHand'),'',Mm('chSupply'))+sg('<b>Demo signal:</b> 2027 schedules more than twice what the district absorbs in a year; slippage spreads the wave into 2028.'),['demo']));
    X.push(sec('V1-grav','mkt','Gravity against price',tvs('gDch'),chw('gravLead',chLead(),legend([['Price'],['Gravity','l3','grav'],['Forecast','fut'],['Published','dt']]))+rw('Gravity now',tvs('gDch'),'',Mm('gravLead'))+rw('Lead over price','about 18 months','Demo: gravity peaked in 2024, the price in Q1 2026.',Mm('gravLead')),['demo','mpq3','mph1']));
    X.push(sec('V1-vol','mkt','Sales speed',fmI(CHV[CHV.length-1][1])+' sales in Q3 2026',chw('chVolume',chVol()),['demo']));
  }
  if(j===2){
    X.push(sec('V2-tl','land','Build and sales',`${tvs('cw2Prog')} built · ${tvs('cw2Sold')} sold`,chw('cw2Time',chCW2(),legend([['Built','','land'],['Sold','l2','hud'],['DLD inspection','dt','land']]))+rw('State',tvs('cw2State'),'',Mm('cw2Time'))+rw('Handover','Dec 2027 · '+tvs('hand'),'',Mm('cw2Time')),['dub1','dub2','demo']));
    X.push(sec('V2-pp','mkt','Price path',tvs('cw2Px'),chw('cw2PriceT',chCW2P(),legend([['AED per ft²'],['Forecast','fut'],['Range','bd'],['2026 asks','wk']])),['dub3','dub4','demo']));
    X.push(sec('V2-mix','land','Unit mix','42% two-bedroom',chw('cw2Mix',chDonut(CW2MIX,{c:'land',u:'%'})),['dub2','demo']));
    X.push(sec('V2-sc','mkt','Atlas Score',ATLAS.toFixed(1)+' / 10',chw('cw2Score',chSpider(SCORE))+sg('Composite = Asset 35% + Pulse 25% + Alpha 20% + Life 20%; Gravity sits inside Alpha. The weights are the engine\'s, the scores are demo.'),['demo']));
  }
  return X;
}

// ---------- v4: time rail ----------
const tPct=t=>(t-T0)/(T1-T0)*100;
const trail=$('#trail'),tmk=$('#tmk'),tread=$('#tread'),tplay=$('#tplay'),tnowb=$('#tnowb');
function buildTime(){
  const n=tPct(NOWT).toFixed(2)+'%';$('#tpast').style.width=n;$('#tfut').style.left=n;$('#tnow').style.left=n;
  $('#tev').innerHTML=EVT.map((e,i)=>`<button class="ev k-${e.k}${tPct(e.t)>86?' er':tPct(e.t)<14?' el':''}" data-ev="${i}" style="left:${tPct(e.t).toFixed(2)}%" aria-label="${e.n}, ${fmY(e.t)}"><span>${e.n}<small>${fmY(e.t)}</small></span></button>`).join('');
  $('#tyrs').innerHTML=[2010,2015,2020,2025,2030].map(y=>`<span style="left:${tPct(y).toFixed(2)}%">${y}</span>`).join('');
  timeUI();
}
function setT(t,snap){t=clamp(t,T0,T1);if(snap&&Math.abs(t-NOWT)<.12)t=NOWT;if(t===S.t)return;S.t=t;S.tDirty=true}
function timeUI(){
  tmk.style.left=tPct(S.t).toFixed(3)+'%';
  const d=S.t-NOWT,now=Math.abs(d)<.01,ad=Math.abs(d);
  tread.innerHTML=`${fmY(S.t)}<small>${now?'now':(ad<1?Math.max(1,Math.round(ad*12))+' mo':ad.toFixed(1)+' yrs')+(d>0?' ahead · forecast':' back · history')}</small>`;
  document.body.classList.toggle('tfut',d>.01);document.body.classList.toggle('tpast',d<-.01);
  tnowb.hidden=now;tplay.setAttribute('aria-pressed',S.play?'true':'false');
}
function tvRefresh(){
  for(const el of document.querySelectorAll('[data-tv]')){const f=TV[el.dataset.tv];if(!f)continue;const v=f(S.t);if(el._v!==v){el._v=v;el.innerHTML=v}}
  for(const g of document.querySelectorAll('.tcur')){const t0=+g.dataset.t0,t1=+g.dataset.t1,on=S.t>=t0&&S.t<=t1;g.style.opacity=on?1:0;if(on)g.setAttribute('transform',`translate(${(+g.dataset.x0+(S.t-t0)/(t1-t0)*(+g.dataset.x1-+g.dataset.x0)).toFixed(1)},0)`)}
  const tb=ih.querySelector('.tbar');if(tb){const now=Math.abs(S.t-NOWT)<.01;tb.hidden=now;if(!now)tb.textContent=`◆ ${fmY(S.t)} · ${S.t>NOWT?'forecast':'history'}. Underlined values follow the time rail.`}
  v2Tv();
}
let tphase='',tLast=0;
function timeTick(ts){
  const dt=tLast?Math.min(.1,(ts-tLast)/1000):0;tLast=ts;xdStep(dt);
  if(S.play){const gv=typeof GV!=='undefined'&&GV&&GV.ph,end=gv?NOWT:T1;let t=S.t+dt*(gv?.8:2.2);if(t>=end){t=end;S.play=false}S.t=t;S.tDirty=true}   // in Gravity: the years, slower
  if(!S.tDirty)return;S.tDirty=false;
  timeUI();
  const ph=[S.t>=LAUNCH,S.t>=BUILD0,S.t>=HANDOVER,S.t>=BLUE,S.t>NOWT+.01,S.t<NOWT-.01,Math.floor(S.t*2),S.buyer].join('');
  if(ph!==tphase){tphase=ph;if(ib._j!=null)renderIntel(ib._j,false)}
  tvRefresh();
  if(isPhone()){const hb=ib.querySelector('.hero');if(hb)hb.innerHTML=heroHTML(ib._j)}
  dirty=true;
}
function togglePlay(){const gv=typeof GV!=='undefined'&&GV&&GV.ph;S.play=!S.play;if(S.play&&(gv?S.t>=NOWT-.01||S.t<2019:S.t>=T1-.01||Math.abs(S.t-NOWT)<.01))S.t=gv?2019:2016;S.tDirty=true}
(el=>{let on=false;const at=e=>{const r=el.getBoundingClientRect();S.play=false;setT(T0+clamp((e.clientX-r.left)/r.width,0,1)*(T1-T0),true)};
  el.addEventListener('pointerdown',e=>{e.preventDefault();on=true;el.setPointerCapture(e.pointerId);document.body.classList.add('tscrub');at(e)});
  el.addEventListener('pointermove',e=>{if(on)at(e)});
  const end=e=>{if(!on)return;on=false;document.body.classList.remove('tscrub');try{el.releasePointerCapture(e.pointerId)}catch(_){}};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
})(trail);

// ---------- X-ray: the day bar, in the time rail's place (the lens's time of day, S.sunMin; null = now) ----------
const XD={play:false,last:0};
const xdTrack=$('#xdtrack'),xdMk=$('#xdmk'),xdNow=$('#xdnow'),xdDay=$('#xdday'),xdRead=$('#xdread'),xdNowB=$('#xdnowb'),xdPlay=$('#xdplay');
$('#xdhrs').innerHTML=[0,6,12,18,24].map(h=>`<span style="left:${(h/24*100).toFixed(2)}%">${String(h).padStart(2,'0')}</span>`).join('');
function xdUI(){
  const D=day(),s=sunSel(),t=s.t,pc=v=>(v/1440*100).toFixed(2)+'%',live=S.sunMin==null;
  xdDay.style.left=pc(D.rise);xdDay.style.width=pc(D.set-D.rise);xdNow.style.left=pc(dxbNow().min);xdMk.style.left=pc(t);
  xdRead.innerHTML=`${fmT(t)}<small>${live?'now · ':''}${s.el>-.833?'sun '+Math.round(s.el)+'° '+card(s.az):s.el>-6?'twilight':'night'}</small>`;
  xdNowB.hidden=live;xdPlay.setAttribute('aria-pressed',XD.play?'true':'false');
  xdTrack.setAttribute('aria-valuenow',Math.round(t));xdTrack.setAttribute('aria-valuetext',fmT(t)+(live?', now':''));
}
// within 5 minutes of the clock it snaps back to now
function xdSet(m,end){m=((m%1440)+1440)%1440;S.sunMin=!XD.play&&Math.abs(m-dxbNow().min)<5?null:m;sunRefresh();if(end&&shownL>=0)renderIntel(shownL,false)}
// play: an hour a second, round the clock, while X-ray is on
function xdStep(dt){
  if(!XD.play)return;if(!XR.want){XD.play=false;xdUI();return}
  S.sunMin=(sunT()+dt*60)%1440;
  const n=performance.now();if(n-XD.last>250){XD.last=n;sunRefresh()}else{xdUI();dirty=true}
}
(el=>{let on=false;const at=(e,end)=>{const r=el.getBoundingClientRect();XD.play=false;xdSet(Math.round(clamp((e.clientX-r.left)/r.width,0,1)*1439),end)};
  el.addEventListener('pointerdown',e=>{e.preventDefault();on=true;drag=true;try{el.setPointerCapture(e.pointerId)}catch(_){}at(e)});
  el.addEventListener('pointermove',e=>{if(on)at(e)});
  el.addEventListener('pointerup',e=>{if(!on)return;on=false;drag=false;try{el.releasePointerCapture(e.pointerId)}catch(_){}at(e,true)});
  el.addEventListener('pointercancel',()=>{if(!on)return;on=false;drag=false;if(shownL>=0)renderIntel(shownL,false)});
  el.addEventListener('keydown',e=>{const d={ArrowRight:15,ArrowUp:15,ArrowLeft:-15,ArrowDown:-15,PageUp:60,PageDown:-60}[e.key];if(!d)return;e.preventDefault();e.stopPropagation();XD.play=false;xdSet(Math.round(sunT()/15)*15+d,true)});
})(xdTrack);

// ---------- v4: construction fill on the tower, by date ----------
const gboxEl=$('#gbox'),gfill=document.createElementNS(SVGN,'path'),glvl=document.createElementNS(SVGN,'path'),gflt=document.createElementNS(SVGN,'text');
let CONBOX=null;   // the tower's "82% BUILT" line: a taken box for the tags and the buyer's layer
gfill.setAttribute('class','cfill');glvl.setAttribute('class','clvl');gflt.setAttribute('class','clt');
gboxEl.insertBefore(gfill,gboxEl.firstChild);gboxEl.appendChild(glvl);gboxEl.appendChild(gflt);
function hull(P){
  P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
  for(const p of P){while(lo.length>=2&&cr(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p)}
  for(let i=P.length-1;i>=0;i--){const p=P[i];while(up.length>=2&&cr(up.at(-2),up.at(-1),p)<=0)up.pop();up.push(p)}
  up.pop();lo.pop();return lo.concat(up);
}
// the towers' tags read their build state at the rail's time
function progTags(){
  for(const id of ['cw2','cw1']){const el=MK[id],sp=el&&el.querySelector('.lb span');if(!sp)continue;const v=line2(PI[id]);if(sp._s!==v){sp.innerHTML=v;sp._s=v;el._w=0}}
}
function conFill(C,j){
  const off=()=>{gfill.setAttribute('d','');glvl.setAttribute('d','');gflt.textContent='';CONBOX=null};
  const put=(tp,tx)=>{gflt.setAttribute('x',(tp[0]+10).toFixed(1));gflt.setAttribute('y',(tp[1]+4).toFixed(1));gflt.textContent=tx;CONBOX={x:tp[0]+8,y:tp[1]-7,w:tx.length*7.2+4,h:14}};
  if(!(j===1||j===2)||!fxOn('wire'))return off();
  const t=S.t,f=t>=HANDOVER?1:cw2Prog(t)/100;
  if(LIVE.act){
    // on the live map the tower is solid and grows by floors: the label sits on its working floor (or its top)
    gfill.setAttribute('d','');glvl.setAttribute('d','');
    const T2=TWT[0],st=towerState(T2),zl=st.pr>0&&st.pr<1?st.hb:st.full+8.5,TP=[];
    for(const [e,n] of towerEN(T2,T2.len/2,T2.dep/2)){const [x,y]=w2s(e,n),q=toCam(C,[x,y,zl]);if(q[2]<NEAR){gflt.textContent='';CONBOX=null;return}TP.push(scr(C,q))}
    put(TP.reduce((a,p)=>p[0]>a[0]?p:a,[-1e9,0]),conTxt(t,f));return;
  }
  const [x0,y0,z0,x1,y1,z1]=TOWER,zf=z0+(z1-z0)*f,zl=f>0?zf:z1;
  const V=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,zf],[x1,y0,zf],[x1,y1,zf],[x0,y1,zf]],P=[];
  for(const v of V){const q=toCam(C,v);if(q[2]<NEAR)return off();P.push(scr(C,q))}
  const pth=a=>'M'+a.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z';
  if(f>0&&f<1){gfill.setAttribute('d',pth(hull(P)));glvl.setAttribute('d',pth(P.slice(4)))}else if(f>=1){gfill.setAttribute('d',pth(hull(P)));glvl.setAttribute('d','')}else{gfill.setAttribute('d','');glvl.setAttribute('d','')}
  const TP=[];for(const v of [[x0,y0,zl],[x1,y0,zl],[x1,y1,zl],[x0,y1,zl]]){const q=toCam(C,v);if(q[2]<NEAR){gflt.textContent='';CONBOX=null;return}TP.push(scr(C,q))}
  put(TP.reduce((a,p)=>p[0]>a[0]?p:a,[-1e9,0]),conTxt(t,f));
}
// the story's boxes outrank the tower's built line: under one, the line steps out
function conYield(){
  if(!CONBOX||!v2On()||!V2.box)return;const b=CONBOX;
  if(V2.box.some(o=>b.x<o.x+o.w&&b.x+b.w>o.x&&b.y<o.y+o.h&&b.y+b.h>o.y)){gflt.textContent='';CONBOX=null}
}
function conTxt(t,f){return t<LAUNCH?'NOT LAUNCHED':t<BUILD0?'LAUNCHED · NOT STARTED':t>=HANDOVER?'HANDED OVER':t>=2026.54&&t<=NOWT+.01?`${Math.round(f*100)}% BUILT · DLD, JUL 2026`:`${Math.round(f*100)}% BUILT · ${fmY(t).toUpperCase()}${t>NOWT?' · FORECAST':''}`}

// ---------- v4: radar build-up, demo completion years for the district's buildings ----------
let YB=null;
function ybuild(){
  YB=new Float32Array(BI.length/9);const isl=MAP.island[0],cx=PI.harbour.w[0],cy=PI.harbour.w[1];let s=11;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  const inP=(e,n,P)=>{let c=false;for(let i=0,k=P.length-2;i<P.length;k=i,i+=2){const xi=P[i],yi=P[i+1],xk=P[k],yk=P[k+1];if((yi>n)!==(yk>n)&&e<(xk-xi)*(n-yi)/(yk-yi)+xi)c=!c}return c};
  for(let b=0,i=0;i<BI.length;i+=9,b++){const e=(BI[i]+BI[i+2]+BI[i+4]+BI[i+6])/4,n=(BI[i+1]+BI[i+3]+BI[i+5]+BI[i+7])/4;
    YB[b]=inP(e,n,isl)?Math.round(clamp(2016.5+Math.hypot(e-cx,n-cy)/180+(rnd()-.5)*3,2016.5,2031.5)*4)/4:0}
}

// ---------- v4 phase B: buyer lenses ----------
function buyerUI(){
  document.body.dataset.buyer=S.buyer||'';
  const mb=$('#modeb');if(mb){mb.hidden=!S.buyer;mb.textContent=S.buyer?BUY[S.buyer].n+' lens':''}
  const rm=$('#rmode');if(rm)rm.textContent=S.buyer?BUY[S.buyer].n+' fit':'N up';
}
const vstrip=t=>{if(!S.buyer)return '';const v=verdict(S.buyer,t);return `<div class="vst" style="--v:${v.col}"><span>${BUY[S.buyer].n} lens</span><b>${v.lab}</b><em>${v.s.toFixed(1)}</em></div>`};
function verdictSec(j){
  const b=S.buyer,B=BUY[b];
  if(j===0){
    const R=GD.map(d=>({d,f:dFit(b,d,S.t)})).sort((a,c)=>c.f-a.f),ri=R.findIndex(r=>r.d.id==='dch')+1;
    return sec('VB0','verdict',`${B.n} lens: where to look`,`${R[0].d.n} first`,chw('vRank',chFit(b,S.t))+sg(`<b>Demo verdict:</b> for ${B.ask.toLowerCase()}, ${R[0].d.n} and ${R[1].d.n} lead; Creek Harbour ranks ${ri} of ${R.length}.`),['demo']);
  }
  const v=verdict(b,S.t);
  const rows=v.p.map(x=>`<div class="vrow ck" data-m="${x.m}" role="button" tabindex="0"><span>${x.l}<small>${x.v}${x.tg==='pub'?' · published':x.tg==='calc'?' · computed':''}</small></span><i class="vbar"><b style="width:${(x.s*10).toFixed(0)}%;background:${VCOL[vBand(x.s)]}"></b></i><em>${x.s.toFixed(1)}</em></div>`).join('');
  return sec('VB','verdict',`${B.n} verdict`,`${v.lab} · ${v.s.toFixed(1)}`,`<div class="vhd ck" data-m="${B.m}" role="button" tabindex="0" style="--v:${v.col}"><p class="vk">${B.ask} · ${fmY(S.t)}</p><p class="vl">${v.lab}</p><p class="vs">${v.s.toFixed(1)}<small> / 10</small></p><i class="vbar big"><b style="width:${(v.s*10).toFixed(0)}%;background:${v.col}"></b></i>${RI}</div>`+rows+sg('Each part scores 0–10; the verdict is the weighted sum. Click a part for the numbers behind it.'),['demo','mpq3']);
}
// which sections each buyer reads first
const VPRI={
  investor:['V0-grav','V1-grav','V1-px','V1-sw','V0-sales','L0-mkt','L1-px','L1-q3','V2-pp','V2-tl','V2-sc','V4-val','V4-steps','V4-comp'],
  yield:['V4-yld','L1-q3','V1-px','V4-val','V1-sw','V4-cash','L0-mkt','V3-ls'],
  enduser:['V3-life','V3-ls','L1-sch','L1-tr','L1-nat','L3-ft','L3-wf','S2-sun','S3-sun','S4-sun','L4-lay','L4-or','L5-rm','L5-vw'],
  flipper:['V1-vol','L1-q3','V2-tl','V4-cash','V2-pp','V1-px','V1-grav','V0-grav']
};
function buyerOrder(X){
  if(!S.buyer)return X;const P=VPRI[S.buyer],rank=x=>{const id=(x.h.match(/data-sec="([^"]+)"/)||[])[1];if(id==='VB'||id==='VB0')return -1;const i=P.indexOf(id);return i<0?999:i};
  return X.map((x,i)=>[x,i]).sort((a,b)=>rank(a[0])-rank(b[0])||a[1]-b[1]).map(a=>a[0]);
}

// ---------- v4 phase B: Gravity flows on the film and the radar ----------
const ggrav=document.createElementNS(SVGN,'g');ggrav.setAttribute('id','ggrav');gboxEl.parentNode.insertBefore(ggrav,gboxEl);
const GFL=Array.from({length:8},()=>{const g=document.createElementNS(SVGN,'g'),a=document.createElementNS(SVGN,'path'),b=document.createElementNS(SVGN,'path');a.setAttribute('class','gfb');b.setAttribute('class','gfl');g.appendChild(a);g.appendChild(b);ggrav.appendChild(g);return [a,b]});
const GND=GD.map(()=>{const g=document.createElementNS(SVGN,'g'),p=document.createElementNS(SVGN,'circle'),c=document.createElementNS(SVGN,'circle'),t=document.createElementNS(SVGN,'text');g.setAttribute('class','gnd');p.setAttribute('class','pu');c.setAttribute('class','co');t.setAttribute('class','gt');g.appendChild(p);g.appendChild(c);g.appendChild(t);ggrav.appendChild(g);return {g,p,c,t}});
const ncol=(d,t)=>S.buyer?VCOL[vBand(dFit(S.buyer,d,t))]:'var(--grav)';
function gravGeo(C,j){
  const on=fxOn('gravity')&&j<=1;ggrav.style.display=on?'':'none';if(!on)return;
  const t=S.t,F=flowsAt(t),P={};
  GD.forEach((d,i)=>{const r=prj(C,PI[d.poi].p),n=GND[i];P[d.id]=r;
    if(!r.front||!inLW(r.X,r.Y,-6)){n.g.style.display='none';return}
    const g=gAt(d,t),rad=4+g/12,col=ncol(d,t);n.g.style.display='';
    n.g.setAttribute('transform',`translate(${r.X.toFixed(1)},${r.Y.toFixed(1)})`);n.g.style.setProperty('--n',col);
    n.c.setAttribute('r',rad.toFixed(1));n.p.setAttribute('r',rad.toFixed(1));
    n.t.setAttribute('x',(rad+5).toFixed(1));n.t.setAttribute('y','4');n.t.textContent=`G ${Math.round(g)} ${gMom(d,t)>=.5?'▲':gMom(d,t)<=-.5?'▼':'■'}`;
  });
  GFL.forEach(([a,b],i)=>{const f=F[i];if(!f){a.setAttribute('d','');b.setAttribute('d','');return}
    const A=P[f.from.id],B=P[f.to.id];if(!A||!B||!A.front||!B.front){a.setAttribute('d','');b.setAttribute('d','');return}
    const dx=B.X-A.X,dy=B.Y-A.Y,L2=Math.hypot(dx,dy)||1,nx=-dy/L2,ny=dx/L2,s=ny>0?-1:1,cx=(A.X+B.X)/2+nx*s*L2*.22,cy=(A.Y+B.Y)/2+ny*s*L2*.22;
    const d=`M${A.X.toFixed(1)} ${A.Y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${B.X.toFixed(1)} ${B.Y.toFixed(1)}`,w=(1+f.v).toFixed(1);
    a.setAttribute('d',d);b.setAttribute('d',d);a.style.strokeWidth=w;b.style.strokeWidth=w;
  });
}
function gravRadar(x,ts,T,cx,R0){
  if(!fxOn('gravity'))return;const t=S.t,F=flowsAt(t),Q={};
  GD.forEach(d=>{let [X,Y]=T(PI[d.poi].w[0],PI[d.poi].w[1]);const dx=X-cx,dy=Y-cx,r=Math.hypot(dx,dy),lim=R0-7;if(r>lim){X=cx+dx/r*lim;Y=cx+dy/r*lim}Q[d.id]=[X,Y,r>lim]});
  x.save();x.lineCap='round';
  for(const f of F){const A=Q[f.from.id],B=Q[f.to.id],dx=B[0]-A[0],dy=B[1]-A[1],L2=Math.hypot(dx,dy)||1;if(L2<6)continue;const mx=(A[0]+B[0])/2-dy/L2*L2*.22,my=(A[1]+B[1])/2+dx/L2*L2*.22;
    x.strokeStyle='rgba(190,242,100,.22)';x.lineWidth=1+f.v*.9;x.setLineDash([]);x.beginPath();x.moveTo(A[0],A[1]);x.quadraticCurveTo(mx,my,B[0],B[1]);x.stroke();
    x.strokeStyle='rgba(190,242,100,.95)';x.setLineDash([2,7]);x.lineDashOffset=-(ts/45)%9;x.beginPath();x.moveTo(A[0],A[1]);x.quadraticCurveTo(mx,my,B[0],B[1]);x.stroke()}
  x.setLineDash([]);
  GD.forEach(d=>{const [X,Y,edge]=Q[d.id],g=gAt(d,t),col=S.buyer?VCOL[vBand(dFit(S.buyer,d,t))]:'#bef264';x.globalAlpha=edge?.55:1;x.strokeStyle=col;x.lineWidth=1.3;x.beginPath();x.arc(X,Y,2.5+g/30,0,Math.PI*2);x.stroke();x.fillStyle=col;x.beginPath();x.arc(X,Y,1.6,0,Math.PI*2);x.fill()});
  x.globalAlpha=1;x.restore();
}

// ---------- loading ----------
const hi=stage.clientWidth*(devicePixelRatio||1)>1400&&!(navigator.connection&&navigator.connection.saveData);
const BOOT=['Calibrating the lens','Georeferencing the scene · ±20 m','Loading 31 places · 3,311 buildings','Computing the sun for today','Locking the camera path'];
let bi=0;const bt=setInterval(()=>{if(ready){clearInterval(bt);return}bi=Math.min(BOOT.length-1,bi+1);lmsg.textContent=BOOT[bi]},650);
function progress(){const L=outWarm?[vin,vout]:[vin];let s=0;for(const v of L){const d=v.duration;if(d){const b=v.buffered;let e=0;for(let i=0;i<b.length;i++)e=Math.max(e,b.end(i));s+=Math.min(1,e/d)/L.length}}bar.style.width=Math.max(4,s*100)+'%'}
function prime(v,t){const p=v.play();if(p)p.then(()=>{if(!(flying&&v===V(active))&&!scrubbing){v.pause();v.currentTime=t()}}).catch(()=>{})}
for(const v of [vin,vout]){
  v.addEventListener('progress',progress);
  v.addEventListener('waiting',()=>{if(flying&&v===V(active))buf.hidden=false});
  v.addEventListener('playing',()=>{buf.hidden=true});
  v.addEventListener('error',()=>{load.hidden=false;lmsg.textContent='The film could not load here. Open this page in Chrome, Safari or Edge with an internet connection.'});
}
function markReady(){
  if(ready)return;ready=true;load.hidden=true;measure();renderPath(cur);arriveFx(cur);setTimeout(warmOut,4000);
}
// the film back up (vout) waits until the lens is open, so a first visit fetches one film, not two (audit, 4 Dec 2026):
// it starts buffering 4 s after the lens opens, or at once on the first move
let outWarm=false;
function warmOut(){if(outWarm)return;outWarm=true;vout.preload='auto';if(vout.readyState>=1)prime(vout,()=>tOut(R[cur]));else vout.addEventListener('loadedmetadata',()=>prime(vout,()=>tOut(R[cur])),{once:true})}
const atRest=()=>vin.paused&&!vin.seeking&&vin.readyState>=2&&Math.abs(vin.currentTime-tIn(R[cur]))<.05;
vin.addEventListener('loadedmetadata',()=>{vin.currentTime=tIn(R[cur]);setTimeout(()=>{if(!ready)prime(vin,()=>tIn(R[cur]))},2500)},{once:true});
vin.addEventListener('seeked',()=>{if(!ready&&atRest())markReady()});
vin.addEventListener('canplay',()=>{if(!ready&&atRest())markReady()});
// A phone may refuse to start the film on its own (iPhone Low Power Mode, data saver, a film hidden under the
// live map). After a few seconds the loading screen asks for a tap, which may always start it; if the film still
// will not settle, the lens opens on the poster and the film starts with the first flight.
setTimeout(()=>{if(!ready){lmsg.textContent='Tap to start';load.classList.add('tap')}},6000);
load.addEventListener('click',()=>{
  if(ready||!load.classList.contains('tap'))return;
  lmsg.textContent='Starting the film';load.classList.remove('tap');
  prime(vin,()=>tIn(R[cur]));warmOut();
  setTimeout(()=>{if(!ready)markReady()},3000);
});
// start-up runs from the end of home.js, once every part of the page is defined (a link straight to a 4503 stop needs home.js)
function boot(){
if(!document.fullscreenEnabled)document.body.classList.add('nofs');
buildDepth();buildLayers();buildTime();buyerUI();liveInit();show('in');measure();renderPath(cur);renderIntel(cur,false);shownL=-1;
clock();setInterval(clock,1000);liveWx();setInterval(liveWx,15*6e4);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{for(const el of Object.values(MK))el._w=0;RAD.key='';fitDepth();dirty=true});
vin.poster=SRC.poster;vin.src=hi?SRC.in.hi:SRC.in.lo;vout.src=hi?SRC.out.hi:SRC.out.lo;
requestAnimationFrame(main);
}
