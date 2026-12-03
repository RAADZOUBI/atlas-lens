// ---------- the filters on the map: the buyer's graphic layer (Raed, 3 Dec: "oky approved 4 steps"; mockup: design canvas, page "Filters on the map") ----------
// One layer over the map in every mood (Real, X-ray, Bones), projected with the camera the tags use (render(): the film's, or the free one).
// For a family: the buyer's kinds of place lit on stems, the rest faint; walk rings of 5, 10 and 15 minutes and a 10-minute drive ring
// round home 4503; dotted routes to the nearest park (on foot) and school (by car) with their minutes; three numbered points.
// For an investor: districts filled by price in five steps with the change since spring by their names, the Blue Line dashed with hollow
// stations until it opens and 800 m round the nearest station, building sites tagged by handover year (in Bones the plots take the colour).
// Minutes as everywhere in the lens: on foot the straight line x 1.3 at 80 m a minute, by car x 1.4 at 27 km/h (xmWalk, xmDrive).
// Places, districts and building sites: OpenStreetMap (the X-ray's file; on the film it is read on its own, without building the X-ray).
// Prices: the Area prices card's medians (Creek Harbour, Downtown, Business Bay, Al Jaddaf); every other district DEMO.
// Handover years of the building sites: DEMO (the sites are OpenStreetMap's construction land; their years are not in the lens yet).
var FLREADY=false;   // var: read by hooks in earlier files (render, updGeo, xmFrame, xmUI, v2CoList, v2Render) before this file has run
const FL={po:null,ld:0,key:'',sel:[],focus:[],g:null,gp:null,rg:[],ro:[],pins:[],ov:null,cn:null,
  D:null,px:null,su:null,bl:null,mld:0,gx:null,gs:null,gb:null,gc:null,gt:null,pxp:[],pxc:[],sup:[],sut:[],blp:[],bls:[],blr:null};
const FLK=[['School','#e9eef7'],['Clinic','#f87070'],['Park','#22c58b'],['Shop','#6f97ff'],['Mosque','#d8c48c'],['Sport','#a78bfa']];
const FLN=['Schools','Clinics','Parks','Shops','Mosques','Sport'];
const FLI=['<path class="ics" d="M8 4.2C6.5 3.3 4.4 3.1 2.5 3.6v8.6c1.9-.5 4-.3 5.5.6 1.5-.9 3.6-1.1 5.5-.6V3.6c-1.9-.5-4-.3-5.5.6zM8 4.2v8.6"></path>',
  '<path class="icf" d="M6.6 2.5h2.8v4.1h4.1v2.8H9.4v4.1H6.6V9.4H2.5V6.6h4.1z"></path>',
  '<circle class="icf" cx="8" cy="6.5" r="4.5"></circle><path class="icf" d="M7.2 10h1.6v4.5H7.2z"></path>',
  '<path class="icf" d="M3 6h10v8H3z"></path><path class="ics" d="M5.5 6a2.5 2.5 0 0 1 5 0"></path>',
  '<path class="icf" d="M10.5 2.6A5.6 5.6 0 1 0 13.4 11 4.6 4.6 0 0 1 10.5 2.6z"></path>',
  '<path class="icf" d="M2 7h12v2H2zM1.5 5h2v6h-2zM12.5 5h2v6h-2z"></path>'];
const FLW=[5,10,15].map(t=>t*80/1.3),FLD=10*450/1.4;   // metres: the minutes back to a straight line
// price in five steps (AED/ft²) and the colours of the handover years (the mockup's)
const FLPS=['#1b4f7a','#227fae','#38c4e8','#f5c96b','#f59e0b'],FLPB=[1400,1800,2200,2500];
const FLPT=[['#2f6fa5','#8fc3ea'],['#4aa6d6','#9fd4f0'],['#38c4e8','#a6ecff'],['#f5c96b','#ffe3a6'],['#f59e0b','#ffd08a']];
const flStep=v=>FLPB.filter(b=>v>=b).length;
const FLTAG=new Set(['Downtown Dubai','Business Bay']);
const FLNM={'MBR- Al Merkad':'Al Merkad','Dubai International Airport':'DXB airport','Umm Hurair 1':'Umm Hurair'};   // OpenStreetMap's names, shortened for the chips   // the lens tags these itself (price and change): no second chip
// districts round home (OpenStreetMap's names): [AED/ft², change since spring (or the market key), flags]; d = DEMO, c = change DEMO, n = no homes
const FLPX={'Downtown Dubai':[2363,'m_dt',''],'Business Bay':[1715,'m_bb',''],'Al Jaddaf':[1585,-4.1,'c'],
  'Nadd Al Hamar':[1240,-2.1,'d'],'Al Garhoud':[1380,-3.4,'d'],'Umm Ramool':[1150,-1.8,'d'],'Port Saeed':[1260,-2.6,'d'],'Umm Hurair':[1310,-3,'d'],
  'Umm Hurair 1':[1290,-2.8,'d'],'Bukadra':[1690,-4.2,'d'],'Zabeel':[2050,-5.1,'d'],'Oud Metha':[1420,-3.1,'d'],'Al Karama':[1180,-2.2,'d'],
  'Riggat Al Buteen':[1230,-2.4,'d'],'Al Twar':[1160,-1.6,'d'],'Nad Al Sheba':[1720,-3.9,'d'],'Nadd Al Sheba 2':[1650,-3.5,'d'],'Nadd Al Sheba 3':[1580,-3.2,'d'],
  'MBR- Al Merkad':[1980,-4.8,'d'],'Al Rashidiya':[1190,-1.9,'d'],'Mirdif':[1210,-1.5,'d'],'Al Khabisi':[1140,-2,'d'],'Dubai International Airport':[0,0,'n']};
const FLYC={2026:'#38e1ff',2027:'#f5b83d',2028:'#fb923c',2029:'#a78bfa'},FLYT={2026:'#9ff0ff',2027:'#ffd98a',2028:'#ffc08f',2029:'#d4c6ff'},
  FLYB={2026:'rgba(4,18,28,.92)',2027:'rgba(28,20,6,.92)',2028:'rgba(30,14,4,.92)',2029:'rgba(20,12,34,.92)'};
const FLSY=[2027,2028,2026,2028,2027,2029,2028,2027,2029,2026,2028,2027];   // DEMO: handover years for the sites, nearest first
const FLOK='atlasLens.onmap';   // the switches of "On the map": changes from the buyer's own plan, kept for that set of answers
FL.ov=(()=>{try{return JSON.parse(localStorage.getItem(FLOK))}catch(e){return null}})();
const flHome=()=>[PI.unit.p[0],PI.unit.p[1]];
const flSv=(t,a)=>{const e=document.createElementNS(SVGN,t);for(const k in a)e.setAttribute(k,a[k]);return e};
const flPct=v=>v==null?'':`${v<0?'▼':'▲'} ${Math.abs(v).toFixed(1)}%`;

// the places, districts and building sites: the X-ray's once it has them, else the same file read for the layer alone
function flPlaces(){
  if(XM.st===2&&XM.po&&XM.po.length)return XM.po;
  if(FL.po)return FL.po;
  if(!FL.ld){FL.ld=1;
    fetch(XMAP_URL).then(r=>r.ok?r.json():Promise.reject(new Error('http '+r.status))).then(D=>{const nm=i=>i>=0?D.nm[i]:'';
      FL.po=D.po.map(p=>{const [x,y]=xrS(p[1],p[2]);return {c:p[0],x,y,n:nm(p[3])}});
      FL.D={cm:D.cm.map(c=>({n:nm(c[0]),P:xmPts(c,1)})),lu:D.lu.filter(l=>l[0]===3).map(l=>({c:3,P:xmPts(l,1)}))};
      FL.key='';dirty=true;if(v2On())v2Render(shownL<0?cur:shownL,false)})
    .catch(e=>{FL.ld=-1;(window.__lensErr=window.__lensErr||[]).push('flpo '+String(e).slice(0,140))})}
  return null;
}
function flGeo(){if(XM.st===2&&XM.cm&&XM.cm.length)return {cm:XM.cm,lu:XM.lu.filter(l=>l.c===3)};flPlaces();return FL.D}
const flMid=P=>{let x=0,y=0;for(const p of P){x+=p[0];y+=p[1]}return [x/P.length,y/P.length]};
// the districts with their price step (in scene metres); Creek Harbour is the island
function flPx(){
  if(FL.px)return FL.px;const G=flGeo();if(!G)return null;const H=flHome(),out=[];
  for(const c of G.cm){const e=FLPX[c.n];if(!e)continue;const P=c.P.map(p=>xrS(p[0],p[1])),m=flMid(P);
    out.push({n:c.n,P,c:m,d:Math.hypot(m[0]-H[0],m[1]-H[1]),pr:e[0],ch:typeof e[1]==='string'?(k=>()=>MKT[k][1])(e[1]):(v=>()=>v)(e[1]),
      dp:e[2]==='d',dc:e[2]==='d'||e[2]==='c',nh:e[2]==='n',st:flStep(e[0])})}
  const I=MAP.island[0],P=[];for(let i=0;i+1<I.length;i+=2)P.push(xrS(I[i],I[i+1]));
  out.push({n:'Creek Harbour',P,c:flMid(P),d:0,pr:MKT.m_dch[0],ch:()=>MKT.m_dch[1],dp:false,dc:false,nh:false,st:flStep(MKT.m_dch[0]),isl:true});
  out.sort((a,b)=>b.d-a.d);FL.px=out;return out;   // far first: the near ones draw on top
}
// building sites (OpenStreetMap's construction land) within 4 km, with a DEMO handover year
function flSu(){
  if(FL.su)return FL.su;const G=flGeo();if(!G)return null;const H=flHome(),U=[];
  for(const l of G.lu){const P=l.P.map(p=>xrS(p[0],p[1])),m=flMid(P),d=Math.hypot(m[0]-H[0],m[1]-H[1]);if(d>4000)continue;
    let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]}U.push({P,c:m,d,a:Math.abs(a)/2})}
  U.sort((a,b)=>a.d-b.d);U.forEach((s,i)=>{s.yr=FLSY[i%FLSY.length]});FL.su=U;return U;
}
// the supply wave: the two years ahead with the most sites; its point sits on the largest of them
function flWave(){
  const U=flSu();if(!U)return null;const y0=Math.floor(S.t),n={};U.forEach(s=>{if(s.yr>=y0)n[s.yr]=(n[s.yr]||0)+1});
  let b=null;for(let y=y0;y<=2029;y++){const c=(n[y]||0)+(n[y+1]||0);if(c&&(!b||c>b.c))b={y,c}}if(!b)return null;
  const W=U.filter(s=>s.yr===b.y||s.yr===b.y+1).sort((p,q)=>q.a-p.a);
  return {y0:b.y,y1:n[b.y+1]?b.y+1:b.y,n:b.c,s:W[0]};
}
// the Blue Line: its tracks (one of each pair) and stations, in scene metres; the metro's own once it has loaded, else the same file
function flBl(){
  if(FL.bl)return FL.bl;
  const one=tr=>tr.filter((t,i)=>i%2===0);
  if(MT.st===2&&MT.tr.length){FL.bl={tr:one(MT.tr.filter(t=>t.l===2)).map(t=>t.P),st:MT.sts.filter(s=>s.lines.includes(2)).map(s=>({x:s.x,y:s.y,z:s.z,n:s.n,o:s.lines.find(k=>k<2)}))};return FL.bl}
  if(!FL.mld){FL.mld=1;
    fetch(XMT_URL).then(r=>r.ok?r.json():Promise.reject(new Error('http '+r.status))).then(D=>{
      const tr=one(D.tr.filter(t=>t[0]===2)).map(t=>mtDec(t,2,3).map(p=>{const [x,y]=xrS(p[0],p[1]);return [x,y,p[2]/10]}));
      const zAt=(x,y)=>{let b=1e18,z=13;for(const t of tr)for(const p of t){const d=(p[0]-x)**2+(p[1]-y)**2;if(d<b){b=d;z=p[2]}}return z};
      const st=D.st.filter(s=>s[3]>>2&1).map(s=>{const [x,y]=xrS(s[0],s[1]),ls=[0,1].filter(k=>s[3]>>k&1);return {x,y,z:s[5]>0?zAt(x,y):0,n:D.nm[s[2]],o:ls[0]}});
      FL.bl={tr,st};dirty=true})
    .catch(e=>{FL.mld=-1;(window.__lensErr=window.__lensErr||[]).push('flbl '+String(e).slice(0,140))})}
  return null;
}

// what this buyer sees: the kinds lit, rings, the investor's layers, and the order of the three points
// ('m' = the metro, 'px' = Creek Harbour's price, 'sw' = the supply wave); flPlan adds the switches
function flPlan0(){
  const A=V2.af||{},use=A.use||S.buyer;if(!use)return null;
  const inv=use==='investor'||use==='flipper';
  const lit=new Set(use==='enduser'?[0,1,2]:use==='yield'?[2,3,5]:[]);
  ({kids:[0,2],teens:[0],retired:[1,4],single:[3],couple:[2,3]}[A.who]||[]).forEach(k=>lit.add(k));
  const care={school:0,health:1,park:2,shop:3,mosque:4}[A.care];if(care!=null)lit.add(care);
  const walk=use==='enduser'||use==='yield'||A.go==='foot'||A.go==='metro',drive=(use==='enduser'&&A.go!=='foot'&&A.go!=='metro')||A.go==='car';
  const base=use==='enduser'?(A.who==='retired'?[1,4,2]:A.who==='single'?[3,'m',2]:[0,2,1]):use==='yield'?['m',3,2]:inv?['px','m','sw']:[];
  const order=use==='enduser'||use==='yield'?[...new Set([...(care!=null?[care]:[]),...(A.go==='metro'?['m']:[]),...base])].slice(0,3):base;
  return {use,inv,lit,care,walk,drive,price:inv,chg:inv,blue:inv||use==='yield'||A.go==='metro',sup:inv,order,key:[use,A.who,A.go,A.care].join('|')};
}
function flPlan(){
  const P=flPlan0();if(!P)return null;
  const o=FL.ov&&FL.ov.k===P.key&&FL.ov.v;if(!o||!Object.keys(o).length)return P;
  const lit=new Set(P.lit);for(let k=0;k<6;k++){const v=o['k'+k];if(v===true)lit.add(k);else if(v===false)lit.delete(k)}
  const b=k=>o[k]!=null?o[k]:P[k],R={use:P.use,inv:P.inv,lit,care:P.care,walk:b('walk'),drive:b('drive'),price:b('price'),chg:b('chg'),blue:b('blue'),sup:b('sup'),key:P.key+'|'+JSON.stringify(o)};
  R.order=P.order.filter(k=>k==='px'?R.price:k==='sw'?R.sup:k==='m'?(!P.inv||R.blue):lit.has(k));
  return R;
}
// how many of each kind round home: schools and clinics to 3 km, the rest to 1.5 km
function flCount(){
  const po=flPlaces();if(!po)return null;if(FL.cn&&FL.cn.n===po.length)return FL.cn.c;
  const H=flHome(),c=[0,0,0,0,0,0];for(const p of po)if(p.c>=0&&p.c<6&&Math.hypot(p.x-H[0],p.y-H[1])<=(p.c<2?3000:1500))c[p.c]++;
  FL.cn={n:po.length,c};return c;
}
// which places to draw: lit kinds to 3 km (school, clinic) or 1.5 km (the rest), ten of each; faint ones to 1 km, six of each
function flSel(P){
  const po=flPlaces();if(!po)return null;
  const key=P.key+'|'+po.length;if(FL.key===key)return FL;
  const H=flHome(),byK=[0,1,2,3,4,5].map(()=>[]);
  for(const p of po){if(!(p.c>=0&&p.c<6))continue;const d=Math.hypot(p.x-H[0],p.y-H[1]);if(d<=(P.lit.has(p.c)?(p.c<2?3000:1500):1000))byK[p.c].push({c:p.c,x:p.x,y:p.y,n:p.n,d})}
  const fk=new Set(P.order.filter(k=>typeof k==='number'));FL.sel=[];
  byK.forEach((a,k)=>{a.sort((u,v)=>u.d-v.d);const on=P.lit.has(k);
    a.slice(0,on?10:6).forEach((p,i)=>FL.sel.push({p,k,on,dr:k<2,lab:on&&(fk.has(k)?i>=1&&i<3:i<2)}))});
  FL.focus=P.order.map(k=>k==='m'?{m:true}:k==='px'?{px:true}:k==='sw'?{sw:true}:byK[k]&&byK[k][0]?{p:byK[k][0],k,dr:k<2}:null).filter(Boolean);
  FL.sel.sort((a,b)=>(a.on-b.on)||(b.p.d-a.p.d));   // faint first, far first: the near and lit ones draw on top
  FL.key=key;return FL;
}
function flOn(){if(!FLREADY||!document.body.classList.contains('lk2'))return false;return !!flPlan()}
// the layer belongs here: at the district in every mood, where the camera looks down on the ground, and with the free camera
// of X-ray and Bones at any stop (from Creek Waters 2 on the film's camera is low: the rings would read as lines across the picture)
function flStop(j){if(!flOn())return false;return j===1||!!XF.C||(j===0&&flPlan().inv)}
function flShow(j){return flStop(j)&&!flying&&!scrubbing}
// the free camera came or went (xmUI), or a switch moved: the cards follow
function flSync(){if(FLREADY&&v2On()){dirty=true;v2Render(shownL<0?cur:shownL,false)}}
// the three numbered points for this buyer (v2CoList asks first); null keeps the stop's own story
function flFocus(j){return FLREADY&&flShow(j)?flFocusList():null}
function flFocusList(){
  const P=flPlan(),F=P&&flSel(P);if(!F||!F.focus.length)return null;
  return F.focus.map(f=>{
    if(f.px)return {at:()=>PI.m_dch.p,col:'#f5c96b',t:`Creek Harbour · AED ${fmI(MKT.m_dch[0])}/ft²`,s:`${flPct(MKT.m_dch[1])} since spring · Downtown ${flPct(MKT.m_dt[1])}`,m:'areaMed',skip:'m_dch',
      h:'Creek Harbour · AED/ft²',v:fmI(MKT.m_dch[0])};
    if(f.sw){const W=flWave();if(!W)return null;
      const yy=`${W.y0}${W.y1>W.y0?'–'+String(W.y1).slice(2):''}`;
      return {at:()=>[W.s.c[0],W.s.c[1],0],dy:-34,col:'#fb923c',t:`Supply wave · ${yy}`,s:`${W.n} building sites hand over · DEMO years`,m:'v2tim',h:'Supply wave',v:yy}}
    if(f.m){const r=v2MetroRows().find(x=>x[0]==='Dubai Festival City')||V2MT0[0],w=r[3]?`${Math.max(1,Math.round(r[3]/80))} min on foot`:fmD(r[4]);
      return {at:v2FestP,col:'#6f9cf0',t:P.inv?`Festival City station · ${S.t>=BLUE?'open':'2029'}`:'Metro · Festival City',s:`${w} · Blue Line opens 9 Sep 2029`,m:'blue',skip:'st:Dubai Festival City',
        h:P.inv?'Festival City station':'Metro, on foot',v:r[3]?`${Math.max(1,Math.round(r[3]/80))} min`:fmD(r[4]),s2:`Festival City · Blue Line opens 9 Sep 2029`}}
    const p=f.p,mn=f.dr?xmDrive(p.d):xmWalk(p.d),how=f.dr?'by car':'on foot';
    return {at:()=>[p.x,p.y,0],dy:-28,col:FLK[f.k][1],t:f.k===0?`School run · ${mn} min ${how}`:`${FLK[f.k][0]} · ${mn} min ${how}`,s:`${p.n||'Unnamed '+FLK[f.k][0].toLowerCase()} · ${fmD(p.d)}`,m:'v2sc_life',
      h:f.k===0&&f.dr?'School run':`${FLK[f.k][0]}, ${how}`,v:`${mn} min`};
  }).filter(Boolean);
}
// screen paths: a ring on the ground round a point, a straight line on the ground, a polyline in 3D, a closed outline on the ground
function flCircle(C,H,r){
  let d='',pen=false,best=null,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(let k=0;k<=96;k++){const a=k/96*2*Math.PI,q=prj(C,[H[0]+r*Math.sin(a),H[1]+r*Math.cos(a),0]);
    if(!q.front||Math.abs(q.X)>3e4||Math.abs(q.Y)>3e4){pen=false;continue}
    x0=Math.min(x0,q.X);x1=Math.max(x1,q.X);y0=Math.min(y0,q.Y);y1=Math.max(y1,q.Y);
    d+=(pen?'L':'M')+q.X.toFixed(1)+' '+q.Y.toFixed(1);pen=true;if(inLW(q.X,q.Y,24)&&q.X<LW.r-130&&(!best||q.Y>best[1]))best=[q.X,q.Y]}
  return {d,best,flat:x1>x0&&(y1-y0)<(x1-x0)/12};
}
function flLine(C,A,B){
  let d='',pen=false,mid=null;const n=24;
  for(let k=0;k<=n;k++){const t=k/n,q=prj(C,[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,0]);if(!q.front){pen=false;continue}
    d+=(pen?'L':'M')+q.X.toFixed(1)+' '+q.Y.toFixed(1);pen=true;if(k===n/2)mid=[q.X,q.Y]}
  return {d,mid};
}
function flPath3(C,P){let d='',pen=false;for(const p of P){const q=prj(C,p);if(!q.front||Math.abs(q.X)>4e4||Math.abs(q.Y)>4e4){pen=false;continue}d+=(pen?'L':'M')+q.X.toFixed(1)+' '+q.Y.toFixed(1);pen=true}return d}
// a closed outline on the ground, clipped in camera space to the frame and a quarter more on each side (and 20 m in front of the
// camera), so a district that reaches behind the camera still draws its visible part; cx, cy: the middle of what is left
function flClip(R){
  const ax=.75/KX,ay=.75/KY;
  for(const f of [q=>q[2]-20,q=>q[0]+ax*q[2],q=>ax*q[2]-q[0],q=>q[1]+ay*q[2],q=>ay*q[2]-q[1]]){if(R.length<3)return R;const O=[];
    for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],fa=f(a),fb=f(b);if(fa>=0)O.push(a);
      if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);O.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t])}}
    R=O}
  return R;
}
function flPoly(C,P){
  const R=flClip(P.map(p=>toCam(C,[p[0],p[1],0])));if(R.length<3)return null;
  let d='';const S2=[];
  for(let i=0;i<R.length;i++){const s=scr(C,R[i]);S2.push(s);d+=(i?'L':'M')+s[0].toFixed(1)+' '+s[1].toFixed(1)}
  return {d:d+'Z',S:S2};
}
// where a district's name goes: the middle (area-weighted) of its part inside the lens window, with that part's area
function flLab(S2,m){
  let R=S2;const l=LW.l+m,r=LW.r-m,t=LW.t+m,b=LW.b-m;
  for(const f of [q=>q[0]-l,q=>r-q[0],q=>q[1]-t,q=>b-q[1]]){if(R.length<3)return null;const O=[];
    for(let i=0;i<R.length;i++){const a=R[i],c=R[(i+1)%R.length],fa=f(a),fc=f(c);if(fa>=0)O.push(a);
      if((fa>=0)!==(fc>=0)){const k=fa/(fa-fc);O.push([a[0]+(c[0]-a[0])*k,a[1]+(c[1]-a[1])*k])}}
    R=O}
  if(R.length<3)return null;let A=0,x=0,y=0;
  for(let i=0;i<R.length;i++){const p=R[i],q=R[(i+1)%R.length],c=p[0]*q[1]-q[0]*p[1];A+=c;x+=(p[0]+q[0])*c;y+=(p[1]+q[1])*c}
  if(Math.abs(A)<1e-6)return null;return {x:x/(3*A),y:y/(3*A),a:Math.abs(A)/2};
}
function flPool(par,arr,mk){const e=mk();par.appendChild(e);arr.push(e);return e}
const flHide=(arr,n)=>{for(let i=n;i<arr.length;i++)if(arr[i].style.display!=='none')arr[i].style.display='none'};
const flShowEl=e=>{if(e.style.display)e.style.display=''};
// boxes taken on screen this frame: the callouts' (v2Callouts runs first) and the layer's own chips
const flFree=(b,B)=>!B.some(o=>b.x<o.x+o.w+3&&b.x+b.w+3>o.x&&b.y<o.y+o.h+3&&b.y+b.h+3>o.y);

// ---- the investor's layers ----
function flDrawPx(C,P,B){
  const L=P.price&&flPx();let n=0,m=0;
  if(L){
    for(const x of L){const r=flPoly(C,x.P);x._r=r;if(!r)continue;const el=FL.pxp[n]||flPool(FL.gx,FL.pxp,()=>flSv('path',{}));n++;
      el.setAttribute('d',r.d);const k='flpx '+(x.nh?'nh':'s'+x.st)+(x.isl?' isl':'');if(el._k!==k){el._k=k;el.setAttribute('class',k)}flShowEl(el)}
    // names with price and change: the nearest five in view that are wide enough on screen, none over a callout or another chip
    const cand=L.filter(x=>!x.isl&&!FLTAG.has(x.n)&&x._r).sort((a,b)=>a.d-b.d),mx=isPhone()?3:5;
    for(const x of cand){if(m>=mx)break;const c=flLab(x._r.S,30);if(!c||c.a<9000)continue;const q={X:c.x,Y:c.y};
      const nm=x.nh?'NO HOMES':(FLNM[x.n]||x.n).toUpperCase()+(x.dp?' · DEMO':''),cv=x.ch(),ch=P.chg&&!x.nh?flPct(cv):'',pr=x.nh?(FLNM[x.n]||x.n):fmI(x.pr),w=Math.max(nm.length*7.1,(pr.length+(ch?ch.length+1:0))*7.3)+18,b={x:q.X-w/2,y:q.Y-16,w,h:32};
      if(!flFree(b,B))continue;B.push(b);
      const g=FL.pxc[m]||flPool(FL.gc,FL.pxc,()=>{const g=flSv('g',{class:'flpc'}),r=flSv('rect',{y:-16,height:32}),t=flSv('text',{class:'n',y:-3}),u=flSv('text',{class:'p',y:12}),
        a=flSv('tspan',{}),c=flSv('tspan',{dx:7});u.append(a,c);g.append(r,t,u);g._r=r;g._t=t;g._u=u;g._a=a;g._c=c;return g});m++;
      const k=nm+'|'+pr+'|'+ch+'|'+x.st;
      if(g._k!==k){g._k=k;g.style.setProperty('--sb',x.nh?'rgba(111,138,160,.6)':FLPT[x.st][0]);g.style.setProperty('--st',x.nh?'#9fb6c8':FLPT[x.st][1]);g.setAttribute('class','flpc'+(x.nh?' nh':''));g._r.setAttribute('x',(-w/2).toFixed(1));g._r.setAttribute('width',w.toFixed(1));
        g._t.setAttribute('x',(-w/2+9).toFixed(1));g._t.textContent=nm;g._u.setAttribute('x',(-w/2+9).toFixed(1));g._a.textContent=pr;g._c.textContent=ch;
        g._c.setAttribute('class',ch?(cv<0?'dn':'up'):'')}
      g.setAttribute('transform',`translate(${q.X.toFixed(1)},${q.Y.toFixed(1)})`);flShowEl(g)}
  }
  flHide(FL.pxp,n);flHide(FL.pxc,m);
}
function flDrawBl(C,P){
  const L=P.blue&&flBl();let n=0,m=0;
  if(L){const open=S.t>=BLUE,k0='flbls'+(open?' open':'');if(FL.gb._k!==k0){FL.gb._k=k0;FL.gb.setAttribute('class',k0)}
    for(const T of L.tr){const d=flPath3(C,T);if(!d)continue;const o=FL.blp[n]||flPool(FL.gb,FL.blp,()=>{const g=flSv('g',{}),a=flSv('path',{class:'flbg'}),b=flSv('path',{class:'flbd'});g.append(a,b);g._a=a;g._b=b;return g});n++;
      o._a.setAttribute('d',d);o._b.setAttribute('d',d);flShowEl(o)}
    // stations: hollow until the line opens; the nearest to home bigger, with 800 m round it
    const H=flHome();let near=null;for(const s of L.st){const d=Math.hypot(s.x-H[0],s.y-H[1]);if(!near||d<near.d)near={s,d}}
    if(near){const c=flCircle(C,[near.s.x,near.s.y],800);FL.blr.setAttribute('d',c.flat?'':c.d)}
    for(const s of L.st){const q=prj(C,[s.x,s.y,s.z||0]);if(!q.front||!inLW(q.X,q.Y,10))continue;
      const g=FL.bls[m]||flPool(FL.gb,FL.bls,()=>{const g=flSv('g',{}),h=flSv('circle',{class:'h',r:15}),c=flSv('circle',{class:'c',r:9}),i=flSv('circle',{class:'i',r:4});g.append(h,c,i);g._h=h;g._c=c;g._i=i;return g});m++;
      const nr=!!near&&s===near.s,k=(nr?1:0)+'|'+s.o;
      if(g._k!==k){g._k=k;g.setAttribute('class','flbs'+(nr?' near':''));g._c.setAttribute('r',nr?11:8);g._h.style.display=nr?'':'none';
        g._i.style.display=s.o!=null?'':'none';if(s.o!=null)g._i.style.fill=MTH[s.o]}
      g.setAttribute('transform',`translate(${q.X.toFixed(1)},${q.Y.toFixed(1)})`);flShowEl(g)}
  }else FL.blr.setAttribute('d','');
  flHide(FL.blp,n);flHide(FL.bls,m);
}
function flDrawSu(C,P,B){
  const U=P.sup&&flSu();let n=0,m=0;
  if(U){const y0=Math.floor(S.t),W=P.order.includes('sw')&&flWave(),fx=W&&W.s;
    const vis=[];for(const s of U){if(s.yr<y0)continue;const r=flPoly(C,s.P);if(!r)continue;const el=FL.sup[n]||flPool(FL.gs,FL.sup,()=>flSv('path',{class:'flsu'}));n++;
      el.setAttribute('d',r.d);if(el._y!==s.yr){el._y=s.yr;el.style.setProperty('--yc',FLYC[s.yr])}flShowEl(el);if(s!==fx)vis.push(s)}
    // a tag on a stem for each site, the nearest first, none over a callout or a chip
    for(const s of vis){const q=prj(C,[s.c[0],s.c[1],0]);if(!q.front||!inLW(q.X,q.Y,30))continue;const b={x:q.X-25,y:q.Y-36,w:50,h:20};if(!flFree(b,B))continue;B.push(b);
      const g=FL.sut[m]||flPool(FL.gt,FL.sut,()=>{const g=flSv('g',{class:'flsg'}),l=flSv('line',{x1:0,y1:-16,x2:0,y2:0}),r=flSv('rect',{x:-24,y:-35,width:48,height:19}),t=flSv('text',{x:0,y:-21.5});g.append(l,r,t);g._t=t;return g});m++;
      if(g._y!==s.yr){g._y=s.yr;g.style.setProperty('--yc',FLYC[s.yr]);g.style.setProperty('--yt',FLYT[s.yr]);g.style.setProperty('--yb',FLYB[s.yr]);g._t.textContent=s.yr}
      g.setAttribute('transform',`translate(${q.X.toFixed(1)},${q.Y.toFixed(1)})`);flShowEl(g)}
  }
  flHide(FL.sup,n);flHide(FL.sut,m);
}

// Bones: the buildings on each site take its handover year's colour (bones.js tints them in its shader; circles of the site's area)
function flBnSites(P){
  if(typeof BN==='undefined'||!BN.U||!BN.U.uSite)return;
  const on=!!(P&&P.sup&&bnOn()),U=on?flSu():null,y0=Math.floor(S.t),L=U?U.filter(s=>s.yr>=y0).slice(0,12):[],key=L.map(s=>s.yr).join(',');
  if(FL.bk===key)return;FL.bk=key;
  BN.U.uSiteK.value=L.length?1:0;BN.U.uSiteN.value=L.length;
  L.forEach((s,i)=>{BN.U.uSite.value[i].set(s.c[0],s.c[1],Math.sqrt(s.a/Math.PI));const c=new TW.T.Color(FLYC[s.yr]);BN.U.uSiteC.value[i].set(c.r,c.g,c.b)});
  BN.dirty=1;
}
function flPin(){
  const g=flSv('g',{class:'fp'}),s=flSv('line',{class:'fs',x1:0,y1:0,x2:0,y2:-28}),d=flSv('circle',{class:'fg',r:2.6}),h=flSv('g',{transform:'translate(0,-28)'}),
    o=flSv('circle',{class:'fo',r:17}),b=flSv('circle',{class:'fb',r:12}),i=flSv('g',{class:'fi',transform:'translate(-8,-8)'}),m=flSv('text',{class:'fm',y:15});
  h.append(o,b,i);g.append(s,d,h,m);FL.gp.appendChild(g);g._s=s;g._h=h;g._i=i;g._m=m;FL.pins.push(g);return g;
}
function flSet(o,d,t,cls,x,y){o.u.setAttribute('d',d);o.t.setAttribute('d',d);o.t.setAttribute('class',cls);
  if(t){o.x.setAttribute('x',x.toFixed(1));o.x.setAttribute('y',y.toFixed(1))}if(o.x.textContent!==t)o.x.textContent=t}
// every render (app.js render() calls it after the rings, the callouts and the boxes)
function flDraw(C,j){
  if(!FLREADY||!FL.g)return;
  const P=flShow(j)&&flPlan(),F=P&&flSel(P);
  if(!F){if(FL.g.style.display!=='none')FL.g.style.display='none';flBnSites(null);return}
  FL.g.style.display='';flBnSites(P);
  const B=(V2.box||[]).slice(),city=j===0&&!XF.C;
  flDrawPx(C,P,B);flDrawBl(C,P);flDrawSu(C,P,B);
  if(city){FL.rg.forEach(o=>flSet(o,'','','flr'));FL.ro.forEach(o=>flSet(o,'','','flro'));flHide(FL.pins,0);return}
  const ph=isPhone(),H=flHome(),rs=[...(P.walk?FLW.map((r,i)=>[r,i===2?'15 MIN ON FOOT':ph?'':(i?'10':'5')+' MIN','flr r'+i]):[]),...(P.drive?[[FLD,'10 MIN BY CAR','flr dr']]:[])];
  FL.rg.forEach((o,i)=>{const r=rs[i];if(!r)return flSet(o,'','','flr');const c=flCircle(C,H,r[0]),dr=r[2].includes('dr');
    if(c.flat)return flSet(o,'','','flr');o.x.setAttribute('class','flrt'+(dr?' dr':''));o.u.setAttribute('class','flu'+(dr?' d':''));
    flSet(o,c.d,c.best?r[1]:'',r[2],c.best?c.best[0]+6:0,c.best?c.best[1]+14:0)});
  // routes: on foot to the first point reached on foot, by car to the first reached by car
  const fw=P.walk&&F.focus.find(f=>f.p&&!f.dr),fd=P.drive&&F.focus.find(f=>f.p&&f.dr),rt=[fw,fd].filter(Boolean);
  FL.ro.forEach((o,i)=>{const f=rt[i];if(!f)return flSet(o,'','','flro');const l=flLine(C,H,[f.p.x,f.p.y]),mn=f.dr?xmDrive(f.p.d):xmWalk(f.p.d);o.x.setAttribute('class','flrt'+(f.dr?' dr':''));o.u.setAttribute('class','flu'+(f.dr?' d':''));
    flSet(o,l.d,l.mid&&!ph?`${mn} MIN${f.dr?' BY CAR':''}`:'',f.dr?'flro d':'flro w',l.mid?l.mid[0]+8:0,l.mid?l.mid[1]-6:0)});
  // the places
  const fx=new Set(F.focus.filter(f=>f.p).map(f=>f.p));let n=0;
  for(const s of F.sel){
    const q=prj(C,[s.p.x,s.p.y,0]);if(!q.front||!inLW(q.X,q.Y,6))continue;
    const el=FL.pins[n]||flPin();n++;
    const st=fx.has(s.p)?'fx':s.on?'on':'off',k=s.k+'|'+st;
    if(el._k!==k){el._k=k;el.setAttribute('class','fp '+st);el.style.setProperty('--pc',FLK[s.k][1]);
      if(el._c!==s.k){el._c=s.k;el._i.innerHTML=FLI[s.k]}
      el._s.setAttribute('y2',st==='off'?'0':'-28');el._h.setAttribute('transform',st==='off'?'translate(0,-8) scale(.62)':'translate(0,-28)')}
    const mt=s.lab&&st!=='fx'&&!ph?`${s.dr?xmDrive(s.p.d):xmWalk(s.p.d)} MIN`:'';if(el._m.textContent!==mt)el._m.textContent=mt;
    el.setAttribute('transform',`translate(${q.X.toFixed(1)},${q.Y.toFixed(1)})`);if(el.style.display)el.style.display='';
  }
  for(let i=n;i<FL.pins.length;i++)if(FL.pins[i].style.display!=='none')FL.pins[i].style.display='none';
}

// ---- "On the map": the buyer's answers on top, one switch per layer, the story's three points (top of the left column) ----
const FLRI='<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><ellipse class="w" cx="12" cy="12" rx="10.5" ry="6"></ellipse><ellipse class="w" cx="12" cy="12" rx="5" ry="2.8"></ellipse></svg>';
const FLDI='<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><ellipse class="d" cx="12" cy="12" rx="10.5" ry="6"></ellipse><path class="d2" d="M4 16l6-4 5 1 6-5"></path></svg>';
const FLBI='<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path class="b" d="M1 15l22-6"></path><circle class="bs" cx="12" cy="12" r="5"></circle></svg>';
const flIc=k=>`<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" style="--pc:${FLK[k][1]}"><circle class="o" cx="12" cy="12" r="11"></circle><g transform="translate(4,4)">${FLI[k]}</g></svg>`;
const flLegend=()=>`<div class="flx"><div class="flbar">${FLPS.map(c=>`<i style="background:${c}"></i>`).join('')}</div><div class="flbk">${FLPB.map(v=>`<span>${fmI(v)}</span>`).join('')}</div>`+
  `<small>Market data: Creek Harbour, Downtown, Business Bay, Al Jaddaf · other districts DEMO</small></div>`;
const flYears=()=>`<div class="flx"><div class="flyr">${[2026,2027,2028,2029].map(y=>`<span style="--yc:${FLYC[y]};--yt:${FLYT[y]}">${y}</span>`).join('')}<em>DEMO</em></div></div>`;
function flRows(P0,P,A,cnt){
  const R=[],rad=k=>k<2?'3 km':'1.5 km',ks=[...new Set([...(P0.care!=null?[P0.care]:[]),...P0.order.filter(k=>typeof k==='number'),...[...P0.lit].sort((a,b)=>a-b)])];
  if(P0.inv){R.push({id:'price',on:P.price,lab:'Price by district',n:'Price by district',m:'AED/ft²',x:flLegend()});
    R.push({id:'chg',on:P.chg,lab:'Change since spring',ic:'<span class="flud" aria-hidden="true">▼▲</span>',n:'Change since spring',m:'%'})}
  ks.forEach(k=>{const on=P.lit.has(k);R.push({id:'k'+k,on,lab:FLN[k],ic:flIc(k),n:FLN[k]+(k===P0.care?' <em>· matters most</em>':''),m:on?(cnt?`${cnt[k]} · ${rad(k)}`:rad(k)):'faint'})});
  if(P0.walk||P.walk)R.push({id:'walk',on:P.walk,lab:'Walk rings',ic:FLRI,n:'Walk rings',m:'5 · 10 · 15 min'});
  const sch=(A.who==='kids'||A.who==='teens')&&P0.lit.has(0)?'School run':'Drive ring';
  if(P0.drive||P.drive)R.push({id:'drive',on:P.drive,lab:sch,ic:FLDI,n:sch,m:'10 min by car'});
  if(P0.inv||P0.blue||P.blue)R.push({id:'blue',on:P.blue,lab:'Blue Line and stations',ic:FLBI,n:'Blue Line, stations',m:S.t>=BLUE?'open':'2029'});
  if(P0.inv)R.push({id:'sup',on:P.sup,lab:'New towers by handover year',n:'New towers by handover',m:'year',x:flYears()});
  const rest=[0,1,2,3,4,5].filter(k=>!P0.lit.has(k));
  if(rest.length){const on=rest.every(k=>P.lit.has(k)),nm=rest.length>4?'Schools, parks, shops and more':rest.map(k=>FLN[k].toLowerCase()).join(', ');
    R.push({id:'rest',on,lab:nm,ic:flIc(rest.includes(2)?2:rest[0]),n:nm[0].toUpperCase()+nm.slice(1),m:on?(cnt?`${rest.reduce((a,k)=>a+cnt[k],0)} places`:''):'faint'})}
  return R;
}
function flPanel(j){
  if(!FLREADY||!flStop(j))return '';
  const P0=flPlan0(),P=flPlan(),A=V2.af||{},U={enduser:'Live in',yield:'Rent out',investor:'Grow my money',flipper:'Sell before handover'};
  const ans=[U[P0.use]||'',...['who','go','hz','care'].map(k=>v2QLab(k,A[k]))].filter(Boolean);
  const rows=flRows(P0,P,A,flCount()).map(r=>`<div class="flrw${r.on?'':' off'}${r.ic?'':' ni'}"><button type="button" class="flsw" data-flsw="${r.id}" aria-pressed="${r.on}" aria-label="${esc(r.lab)} on the map"><i></i></button>${r.ic||''}<span>${r.n}</span><small>${r.m}</small>${r.x||''}</div>`).join('');
  const fo=flFocusList()||[];
  return v2c('On the map',`<button type="button" class="flans" data-v2act="match" title="The buyer's answers: change them">${ans.map((a,i)=>`<span${i?'':' class="u"'}>${esc(a)}</span>`).join('')}</button>`+
    `<p class="v2s">${A.use?'From the buyer match':'From the buyer type'}. ${P0.inv?'Price, transport and supply come first; places stay faint.':'These layers come first; everything else stays faint.'}</p>`+
    `<div class="flrws" role="group" aria-label="Layers for this buyer">${rows}</div>`+
    (fo.length?`<p class="flsh">The story · ${fo.length} point${fo.length>1?'s':''}</p><div class="flsl">${fo.map((c,i)=>`<div class="ck" ${v2a(c.m)}><span class="v2cb" style="background:${c.col};color:#071019" aria-hidden="true">${i+1}</span><span>${esc(c.t)}</span></div>`).join('')}</div>`:''),'flp');
}
// ---- the phone: under the map, who it is for, the layers as chips to tap, the three points as a list (in #v2st; the card above stays on desktop) ----
function flWho(P0,A){
  const pl=['kids','teens','couple'].includes(A.who),v=(a,b)=>pl?a:b;
  const who={kids:'a young family',teens:'a family with teenagers',couple:'a couple',single:'a single buyer',retired:'a retired buyer'}[A.who]||
    {enduser:'a buyer who will live in it',yield:'a landlord',investor:'an investor',flipper:'a buyer selling before handover'}[P0.use]||'this buyer';
  const x=[{car:v('drive','drives'),metro:v('take the metro','takes the metro'),foot:v('walk','walks'),mix:v('mix car and metro','mixes car and metro')}[A.go],
    {s:v('stay under 2 years','stays under 2 years'),m:v('stay 2 to 5 years','stays 2 to 5 years'),l:v('stay 5 years or more','stays 5 years or more')}[A.hz]].filter(Boolean);
  return `For ${who}${x.length?' who '+x.join(' and '):''}.`;
}
const FLCI={walk:'<i class="cw"></i>',drive:'<i class="cd"></i>',blue:'<i class="cb"></i>',price:'<i class="cp"></i>',chg:'<i class="cc">▼▲</i>',sup:'<i class="cs"></i>'};
function flPhone(j){
  if(!FLREADY||!flStop(j))return '';
  const P0=flPlan0(),P=flPlan(),A=V2.af||{},lab={walk:'Walk rings',price:'Price',chg:'Change',blue:'Blue Line',sup:'Handover'};
  const R=flRows(P0,P,A,null).filter(r=>r.id!=='rest').map(r=>({id:r.id,on:r.on,n:lab[r.id]||(r.id==='drive'?r.lab:FLN[+r.id.slice(1)]),
    i:FLCI[r.id]||`<i class="cdt${r.id==='k0'?' o':''}" style="--c:${FLK[+r.id.slice(1)][1]}"></i>`}));
  [0,1,2,3,4,5].filter(k=>!P0.lit.has(k)).forEach(k=>R.push({id:'k'+k,on:P.lit.has(k),n:FLN[k],i:''}));
  const fo=flFocusList()||[];
  return `<section class="v2c flph" aria-label="On the map"><h2 class="v2h">On the map</h2><p class="v2s">${esc(flWho(P0,A))} Tap a layer to switch it. <button type="button" class="v2lnk" data-v2act="match">Change the answers</button></p>`+
    `<div class="flch" role="group" aria-label="Layers for this buyer">${R.map(r=>`<button type="button" data-flsw="${r.id}" aria-pressed="${r.on}">${r.i}${esc(r.n)}</button>`).join('')}</div>`+
    (fo.length?`<div class="flpl">${fo.map((c,i)=>`<div class="ck" ${v2a(c.m)} style="--cc:${c.col}"><span class="v2cb" aria-hidden="true">${i+1}</span><span><b>${esc(c.h||c.t)}</b><small>${esc(c.s2||c.s)}</small></span><em>${esc(c.v||'')}</em></div>`).join('')}</div>`:'')+`</section>`;
}
// a switch: lit or faint (a kind of place, or the rest together), a layer on or off; back to the buyer's own plan drops the change
function flToggle(id){
  const P0=flPlan0(),P=flPlan();if(!P0)return;
  const v=FL.ov&&FL.ov.k===P0.key&&FL.ov.v?Object.assign({},FL.ov.v):{};
  if(id==='rest'){const R=[0,1,2,3,4,5].filter(k=>!P0.lit.has(k)),on=R.every(k=>P.lit.has(k));R.forEach(k=>{v['k'+k]=!on})}
  else if(/^k\d$/.test(id)){const k=+id.slice(1);v['k'+k]=!P.lit.has(k)}
  else if(['walk','drive','price','chg','blue','sup'].includes(id))v[id]=!P[id];
  for(const x in v){const d=/^k\d$/.test(x)?P0.lit.has(+x.slice(1)):P0[x];if(v[x]===d)delete v[x]}
  FL.ov={k:P0.key,v};try{localStorage.setItem(FLOK,JSON.stringify(FL.ov))}catch(e){}
  FL.key='';flSync();
  const b=[...document.querySelectorAll(`[data-flsw="${id}"]`)].find(e=>e.offsetParent);if(b)b.focus();
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-flsw]');if(b&&FLREADY)flToggle(b.dataset.flsw)});

function flInit(){
  if(!LK2||!grings)return;
  const g=flSv('g',{id:'gflt'}),df=flSv('defs',{}),pt=flSv('pattern',{id:'flhatch',width:10,height:10,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'});
  pt.appendChild(flSv('line',{x1:0,y1:0,x2:0,y2:10,stroke:'#6f8aa0','stroke-width':1.2,'stroke-opacity':.5}));df.appendChild(pt);
  FL.gx=flSv('g',{class:'flpxs'});FL.gs=flSv('g',{class:'flsus'});FL.gb=flSv('g',{class:'flbls'});FL.blr=flSv('path',{class:'flbr'});FL.gb.appendChild(FL.blr);
  const gr=flSv('g',{class:'flrs'}),go=flSv('g',{class:'flros'});FL.gc=flSv('g',{class:'flpcs'});FL.gt=flSv('g',{class:'flsts'});FL.gp=flSv('g',{class:'flps'});
  const slot=(par,cls)=>{const u=flSv('path',{class:'flu'}),t=flSv('path',{class:cls}),x=flSv('text',{class:'flrt'});par.append(u,t,x);return {u,t,x}};
  for(let i=0;i<4;i++)FL.rg.push(slot(gr,'flr'));for(let i=0;i<2;i++)FL.ro.push(slot(go,'flro'));
  g.append(df,FL.gx,FL.gs,FL.gb,gr,go,FL.gc,FL.gt,FL.gp);g.style.display='none';grings.parentNode.appendChild(g);FL.g=g;
}
flInit();FLREADY=true;
if(window.__lens)window.__lens.fl=()=>({on:flOn(),stop:flStop(shownL<0?cur:shownL),ov:FL.ov,panel:!!document.querySelector('#v2L .flp'),sw:[...document.querySelectorAll('[data-flsw]')].map(b=>b.dataset.flsw+':'+b.getAttribute('aria-pressed')),
  po:FL.po?FL.po.length:XM.st,sel:FL.sel.length,lit:FL.sel.filter(x=>x.on).length,drawn:FL.pins.filter(p=>p.style.display!=='none').length,
  focus:FL.focus.map(f=>f.m?'metro':f.px?'price':f.sw?'supply':[FLK[f.k][0],f.p.n,Math.round(f.p.d)]),shown:!!FL.g&&FL.g.style.display!=='none',rings:FL.rg.map(o=>o.x.textContent),
  px:FL.px?[FL.px.length,FL.pxp.filter(e=>e.style.display!=='none').length,FL.pxc.filter(e=>e.style.display!=='none').map(e=>e._k)]:null,
  pxd:FL.px?FL.px.filter(x=>x._r).map(x=>{const c=flLab(x._r.S,30);return [x.n,c?Math.round(c.x):null,c?Math.round(c.y):null,c?Math.round(c.a):0]}).slice(-8):null,lw:[LW.l,LW.t,LW.r,LW.b].map(Math.round),
  pxs:[...document.querySelectorAll('#gflt .flpxs path')].slice(-3).map(p=>[p.getAttribute('class'),(p.getAttribute('d')||'').slice(0,60),getComputedStyle(p).fill,getComputedStyle(p).fillOpacity]),
  bl:FL.bl?[FL.bl.tr.length,FL.bl.st.length,FL.bls.filter(e=>e.style.display!=='none').length]:FL.mld,
  su:FL.su?[FL.su.length,FL.sup.filter(e=>e.style.display!=='none').length,FL.sut.filter(e=>e.style.display!=='none').length,(W=>W&&[W.y0,W.y1,W.n])(flWave())]:null});
if(v2On()){dirty=true;v2Render(shownL<0?cur:shownL,false)}
