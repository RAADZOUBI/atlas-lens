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
const FL={po:null,ld:0,key:'',sel:[],focus:[],g:null,gp:null,rg:[],ro:[],pins:[],ov:null,cn:null,nm:null,hm:[],gb2:null,tap:null,tapJ:-1,rtTo:null,fan:null,cd:null,ygs:[],gy:null,df:null,pxr:null,pdf:0,pfl:0,
  D:null,px:null,su:null,bl:null,mld:0,gx:null,gs:null,gb:null,gc:null,gt:null,pxp:[],pxc:[],sup:[],sut:[],blp:[],bls:[],blr:null};
// Living is green (layer style, 5 Dec): every kind one green, told apart by its glyph (the clinic a green cross, sport green)
const FLK=[['School','#22c58b'],['Clinic','#22c58b'],['Park','#22c58b'],['Shop','#22c58b'],['Mosque','#22c58b'],['Sport','#22c58b']];
const FLN=['Schools','Clinics','Parks','Shops','Mosques','Sport'];
// the kit's glyphs (design canvas, Map layers · 03 places): one line drawing each, 16 px; health places named "hospital" get the H
const FLG=['<path d="M1.5 6.2 8 3.2l6.5 3L8 9.2z"/><path d="M4.2 7.6v3.2c0 1.3 7.6 1.3 7.6 0V7.6"/><path d="M14.5 6.2v4.3"/>',
  '<path class="fw" d="M8 3.2v9.6M3.2 8h9.6"/>',
  '<path d="M3 13c0-6 4.5-9.6 10-9.6 0 6.2-3.6 9.6-10 9.6z"/><path d="M3 13l6.4-6.4"/>',
  '<path d="M3.6 6h8.8l-.8 7.6H4.4z"/><path d="M6 6V4.8c0-1.6 4-1.6 4 0V6"/>',
  '<path d="M3.6 13V9.4c0-2.5 2-4.3 4.4-5.3 2.4 1 4.4 2.8 4.4 5.3V13z"/><path d="M2.4 13.3h11.2M8 4.1V1.8"/>',
  '<circle cx="8" cy="8" r="5.6"/><path d="M2.4 8h11.2M8 2.4c-2.3 2.4-2.3 8.8 0 11.2M8 2.4c2.3 2.4 2.3 8.8 0 11.2"/>'];
const FLGH='<rect x="2.5" y="2.5" width="11" height="11" rx="2.2"/><path d="M5.7 5.3v5.4M10.3 5.3v5.4M5.7 8h4.6"/>';
const FLGW='<circle cx="9.2" cy="2.8" r="1.3"/><path d="M8.6 5.3 6.6 9l2.2 1.8.8 3.6M8.6 5.3l2.3 2.3 1.9.5M6.6 9l-1.8 4.6M8.6 5.3 6.1 6.6 5 8.7"/>';
const FLGC='<path d="M2.4 10.6V8.2L4 4.8h8l1.6 3.4v2.4z"/><path d="M2.4 10.6v1.8M13.6 10.6v1.8M4.3 8.2h7.4"/><circle cx="5" cy="10.4" r=".6"/><circle cx="11" cy="10.4" r=".6"/>';
// points every step px along a screen polyline, with the direction there (ticks on a walk, chevrons on a drive)
function flAlong(S,step,off){const o=[];let acc=-off;
  for(let k=1;k<S.length;k++){const [x0,y0]=S[k-1],[x1,y1]=S[k],L=Math.hypot(x1-x0,y1-y0);if(L<.01)continue;const a=Math.atan2(y1-y0,x1-x0);let d=-acc;
    while(d<=L){if(d>=0)o.push([x0+(x1-x0)*d/L,y0+(y1-y0)*d/L,a]);d+=step}acc=(acc+L)%step}
  return o}
const FLKB=['#0f8f63','#0f8f63','#0f8f63','#0f8f63','#0f8f63','#0f8f63'];   // the same kinds on the white Bones model: Living's deep green
const flGlyph=(k,n)=>k===1&&/hospital/i.test(n||'')?FLGH:FLG[k];
const flPol=(a,r)=>{const t=(a-90)*Math.PI/180;return [r*Math.cos(t),r*Math.sin(t)]};
function flArc(cx,cy,r,a0,a1){
  if(a1-a0>=359.9)return `M${cx} ${cy-r}a${r} ${r} 0 1 1 0 ${2*r}a${r} ${r} 0 1 1 0 ${-2*r}`;
  const p=flPol(a0,r),q=flPol(a1,r);return `M${(cx+p[0]).toFixed(2)} ${(cy+p[1]).toFixed(2)}A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${(cx+q[0]).toFixed(2)} ${(cy+q[1]).toFixed(2)}`;
}
const FLW=[5,10,15].map(t=>t*80/1.3),FLD=10*450/1.4;   // metres: the minutes back to a straight line
// price in five steps (AED/ft²) and the colours of the handover years (the mockup's)
// value (design canvas, Map layers · 05): price against Creek Harbour in five classes, printed on the ground in dots; dot size is the price
const FLVC={c2:['#7A8BA3','Much cheaper'],c1:['#A2B0C2','Cheaper'],n:['#E9DCC6','About the same'],w1:['#FB923C','Dearer'],w2:['#EA580C','Much dearer']},FLVK=['c2','c1','n','w1','w2'];
const flRef=()=>MKT.m_dch[0];
const flVcl=p=>{const r=(p-flRef())/flRef()*100;return r<=-20?'c2':r<-5?'c1':r<=5?'n':r<20?'w1':'w2'};
const flDotR=p=>Math.max(.8,Math.min(2.8,.8+(p-1100)/1500*2));
// yield (Map layers · 06): gross; Creek Harbour from the resale data (Q3 2026, 294 deals), every other district DEMO
// (Downtown, Business Bay and Al Jaddaf as in the Gravity demo, demo.js GD)
const FLYREF=5.56,FLYD={'Downtown Dubai':5.2,'Business Bay':6.1,'Al Jaddaf':7.0,'Nadd Al Hamar':7.2,'Al Garhoud':6.4,'Umm Ramool':7.4,'Port Saeed':6.8,'Umm Hurair':6.5,
  'Bukadra':6.0,'Zabeel':5.3,'Oud Metha':6.6,'Al Karama':7.3,'Riggat Al Buteen':7.1,'Al Twar':7.0,'Nad Al Sheba':5.7,'MBR- Al Merkad':5.4,'Al Rashidiya':6.9,'Mirdif':6.2};
const FLNM={'MBR- Al Merkad':'Al Merkad','Dubai International Airport':'DXB airport','Umm Hurair 1':'Umm Hurair','Downtown Dubai':'Downtown'};   // OpenStreetMap's names, shortened for the chips   // the lens tags these itself (price and change): no second chip
// districts round home (OpenStreetMap's names): [AED/ft², change since spring (or the market key), flags]; d = DEMO, c = change DEMO, n = no homes
const FLPX={'Downtown Dubai':[2363,'m_dt',''],'Business Bay':[1715,'m_bb',''],'Al Jaddaf':[1585,-4.1,'c'],
  'Nadd Al Hamar':[1240,-2.1,'d'],'Al Garhoud':[1380,-3.4,'d'],'Umm Ramool':[1150,-1.8,'d'],'Port Saeed':[1260,-2.6,'d'],'Umm Hurair':[1310,-3,'d'],
  'Umm Hurair 1':[1290,-2.8,'d'],'Bukadra':[1690,-4.2,'d'],'Zabeel':[2050,-5.1,'d'],'Oud Metha':[1420,-3.1,'d'],'Al Karama':[1180,-2.2,'d'],
  'Riggat Al Buteen':[1230,-2.4,'d'],'Al Twar':[1160,-1.6,'d'],'Nad Al Sheba':[1720,-3.9,'d'],'Nadd Al Sheba 2':[1650,-3.5,'d'],'Nadd Al Sheba 3':[1580,-3.2,'d'],
  'MBR- Al Merkad':[1980,-4.8,'d'],'Al Rashidiya':[1190,-1.9,'d'],'Mirdif':[1210,-1.5,'d'],'Al Khabisi':[1140,-2,'d'],'Dubai International Airport':[0,0,'n']};
// Growth (layer style, 5 Dec): every handover year lavender, the year itself written on the tag (gold stays 4503's)
const FLYC={2026:'#c4b5fd',2027:'#c4b5fd',2028:'#c4b5fd',2029:'#c4b5fd'},FLYT={2026:'#ddd6fe',2027:'#ddd6fe',2028:'#ddd6fe',2029:'#ddd6fe'},
  FLYB={2026:'rgba(20,12,34,.92)',2027:'rgba(20,12,34,.92)',2028:'rgba(20,12,34,.92)',2029:'rgba(20,12,34,.92)'};
const FLSY=[2027,2028,2026,2028,2027,2029,2028,2027,2029,2026,2028,2027],FLSQ=[2,4,1,3,3,1,4,2,2,3,1,4];   // DEMO: quarters too   // DEMO: handover years for the sites, nearest first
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
      dp:e[2]==='d',dc:e[2]==='d'||e[2]==='c',nh:e[2]==='n',cls:e[2]==='n'?'nh':flVcl(e[0]),dr:flDotR(e[0]),yv:FLYD[c.n]??null,yd:true})}
  const I=MAP.island[0],P=[];for(let i=0;i+1<I.length;i+=2)P.push(xrS(I[i],I[i+1]));
  out.push({n:'Creek Harbour',P,c:flMid(P),d:0,pr:MKT.m_dch[0],ch:()=>MKT.m_dch[1],dp:false,dc:false,nh:false,cls:'ref',dr:flDotR(MKT.m_dch[0]),yv:FLYREF,yd:false,isl:true});
  out.sort((a,b)=>b.d-a.d);out.forEach((x,i)=>{x.i=i});FL.px=out;return out;   // far first: the near ones draw on top
}
// building sites (OpenStreetMap's construction land) within 4 km, with a DEMO handover year
function flSu(){
  if(FL.su)return FL.su;const G=flGeo();if(!G)return null;const H=flHome(),U=[];
  for(const l of G.lu){const P=l.P.map(p=>xrS(p[0],p[1])),m=flMid(P),d=Math.hypot(m[0]-H[0],m[1]-H[1]);if(d>4000)continue;
    let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]}U.push({P,c:m,d,a:Math.abs(a)/2})}
  U.sort((a,b)=>a.d-b.d);U.forEach((s,i)=>{s.yr=FLSY[i%FLSY.length];s.q=FLSQ[i%FLSQ.length];s.u=Math.max(80,Math.min(1600,Math.round(s.a*.006)*10))});FL.su=U;return U;
}
// the supply wave: the two years ahead with the most sites; its point sits on the largest of them
function flWave(){
  const U=flSu();if(!U)return null;const y0=Math.floor(S.t),n={};U.forEach(s=>{if(s.yr>=y0)n[s.yr]=(n[s.yr]||0)+1});
  let b=null;for(let y=y0;y<=2029;y++){const c=(n[y]||0)+(n[y+1]||0);if(c&&(!b||c>b.c))b={y,c}}if(!b)return null;
  const W=U.filter(s=>s.yr===b.y||s.yr===b.y+1).sort((p,q)=>q.a-p.a);
  return {y0:b.y,y1:n[b.y+1]?b.y+1:b.y,n:b.c,s:W[0]};
}
const flQt=(y,q)=>y*4+q-1,FLHQ=flQt(2027,4);
const flWin=()=>{const U=flSu();return U?U.filter(s=>Math.abs(flQt(s.yr,s.q)-FLHQ)<=2).length:0};
const flDone=s=>S.t>=s.yr+s.q/4;   // handed over once the rail passes its quarter
// the Blue Line: its tracks (one of each pair) and stations, in scene metres; the metro's own once it has loaded, else the same file
function flBl(){
  if(FL.bl&&(FL.bl.src==='mt'||!(MT.st===2&&MT.tr.length)))return FL.bl;
  const one=tr=>tr.filter((t,i)=>i%2===0);
  if(MT.st===2&&MT.tr.length){FL.bl={src:'mt',tr:one(MT.tr.filter(t=>t.l===2)).map(t=>t.P),st:MT.sts.filter(s=>s.lines.includes(2)).map(s=>({x:s.x,y:s.y,z:s.z,n:s.n,o:s.lines.find(k=>k<2)}))};return FL.bl}
  if(!FL.mld){FL.mld=1;
    fetch(XMT_URL).then(r=>r.ok?r.json():Promise.reject(new Error('http '+r.status))).then(D=>{
      const tr=one(D.tr.filter(t=>t[0]===2)).map(t=>mtDec(t,2,3).map(p=>{const [x,y]=xrS(p[0],p[1]);return [x,y,p[2]/10]}));
      const zAt=(x,y)=>{let b=1e18,z=13;for(const t of tr)for(const p of t){const d=(p[0]-x)**2+(p[1]-y)**2;if(d<b){b=d;z=p[2]}}return z};
      const st=D.st.filter(s=>s[3]>>2&1).map(s=>{const [x,y]=xrS(s[0],s[1]),ls=[0,1].filter(k=>s[3]>>k&1);return {x,y,z:s[5]>0?zAt(x,y):0,n:D.nm[s[2]],o:ls[0]}});
      if(!FL.bl)FL.bl={src:'file',tr,st};dirty=true})
    .catch(e=>{FL.mld=-1;(window.__lensErr=window.__lensErr||[]).push('flbl '+String(e).slice(0,140))})}
  return null;
}

// what the map shows: the lens sets the layers and the three points; the buyer's answers choose what comes first
// (points: 'm' the metro, 'px' Creek Harbour's price, 'sw' the supply wave, 'yl' the yield, a number a place; the lens's own: FLX); flPlan adds the switches
function flPlan0(){
  const A=V2.af||{},use=A.use||S.buyer||null,L=V2.lens||'value',inv=use==='investor'||use==='flipper';
  const care={school:0,health:1,park:2,shop:3,mosque:4}[A.care],car=A.go!=='foot'&&A.go!=='metro';
  // the buyer's own places: the Living lens lights them; in the other lenses every place stays faint (the ground)
  const lit=new Set(use==='yield'||inv?[2,3,5]:[0,1,2]);
  ({kids:[0,2],teens:[0],retired:[1,4],single:[3],couple:[2,3]}[A.who]||[]).forEach(k=>lit.add(k));if(care!=null)lit.add(care);
  const P={use,inv,lens:L,care,lit:new Set(),walk:false,drive:false,price:false,chg:false,yld:false,blue:false,sup:false,view:false,grav:false,fwd:false,cs:false,city:false,order:[]};
  if(L==='value')Object.assign(P,{price:true,chg:true,yld:true,city:true,order:use==='yield'?['yl','px','hm']:use==='enduser'?['hm','px','yl']:use==='flipper'?['px','hm','yl']:['px','yl','hm']});
  else if(L==='access')Object.assign(P,{walk:true,drive:car,blue:true,city:true,order:A.go==='car'?['dt','ap','m']:['m','dt','ap']});
  else if(L==='living'){const base=A.who==='retired'?[1,4,2]:A.who==='single'?[3,'m',2]:use==='yield'||inv?[2,3,'m']:[0,2,1];
    Object.assign(P,{lit,walk:true,drive:car,blue:A.go==='metro',order:[...new Set([...(care!=null?[care]:[]),...(A.go==='metro'?['m']:[]),...base])].slice(0,3)})}
  else if(L==='light')Object.assign(P,{view:true,city:true,order:['sn','vw','wd']});
  else if(L==='growth')Object.assign(P,{grav:true,fwd:true,sup:true,city:true,order:['gx1','gx2','gx3']});
  else Object.assign(P,{view:true,city:true,order:['fl','vw','ap']});
  P.key=[L,use,A.who,A.go,A.care].join('|');return P;
}
function flPlan(){
  const P=flPlan0();if(!P)return null;
  const o=FL.ov&&FL.ov.k===P.key&&FL.ov.v;if(!o||!Object.keys(o).length)return P;
  const lit=new Set(P.lit);for(let k=0;k<6;k++){const v=o['k'+k];if(v===true)lit.add(k);else if(v===false)lit.delete(k)}
  const b=k=>o[k]!=null?o[k]:P[k],R=Object.assign({},P,{lit,walk:b('walk'),drive:b('drive'),price:b('price'),chg:b('chg'),yld:b('yld'),blue:b('blue'),sup:b('sup'),view:b('view'),grav:b('grav'),fwd:b('fwd'),cs:b('cs'),key:P.key+'|'+JSON.stringify(o)});
  R.order=P.order.filter(k=>k==='sw'?R.sup:k==='yl'?R.yld:/^gx\d$/.test(k)?R.grav:k==='m'?(!P.inv||R.blue||P.lens==='access'):typeof k==='number'?lit.has(k):true);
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
  FL.sel=[];
  byK.forEach((a,k)=>{a.sort((u,v)=>u.d-v.d);const on=P.lit.has(k);
    a.slice(0,on?10:6).forEach(p=>FL.sel.push({p,k,on,dr:k<2&&P.drive}))});
  FL.nm=byK.map((a,k)=>a[0]?(k<2&&P.drive?xmDrive(a[0].d):xmWalk(a[0].d)):null);
  FL.focus=P.order.map(k=>k==='m'?{m:true}:k==='px'?{px:true}:k==='sw'?{sw:true}:k==='yl'?{yl:true}:typeof k==='string'?{x:k}:byK[k]&&byK[k][0]?{p:byK[k][0],k,dr:k<2&&P.drive}:null).filter(Boolean);
  FL.sel.sort((a,b)=>(a.on-b.on)||(b.p.d-a.p.d));   // faint first, far first: the near and lit ones draw on top
  FL.key=key;return FL;
}
function flOn(){if(!FLREADY||!document.body.classList.contains('lk2'))return false;return !!flPlan()}
// the layer belongs here: at the district in every mood, where the camera looks down on the ground, and with the free camera
// of X-ray and Bones at any stop (from Creek Waters 2 on the film's camera is low: the rings would read as lines across the picture)
function flStop(j){if(!flOn())return false;const P=flPlan();return j===1||!!XF.C||(j===0&&P.city)}
function flShow(j){return flStop(j)&&!flying&&!scrubbing}
function flSkipTags(j){const P=flShow(j)&&flPlan();if(P&&P.price)for(const id of ['m_dch','m_dt','m_bb','m_jd'])V2.skip.add(id)}
// the free camera came or went (xmUI), or a switch moved: the cards follow
function flSync(){if(FLREADY&&v2On()){dirty=true;v2Render(shownL<0?cur:shownL,false)}}
// the three numbered points for this buyer (v2CoList asks first); null keeps the stop's own story
function flFocus(j){return FLREADY&&flShow(j)?flFocusList():null}
function flFocusList(){
  const P=flPlan(),F=P&&flSel(P);if(!F||!F.focus.length)return null;
  return F.focus.map(f=>{
    if(f.x){const c=FLX[f.x];if(!c)return null;const o=c();return o&&'gdx' in o?o:o&&Object.assign(o,{nc:1})}   // no tap card: they open their data card (the map's own points open on the map)
    if(f.px)return {at:()=>PI.m_dch.p,col:'#E9DCC6',t:`Creek Harbour · AED ${fmI(MKT.m_dch[0])}/ft²`,s:`${flPct(MKT.m_dch[1])} since spring · Downtown ${flPct(MKT.m_dt[1])}`,m:'areaMed',skip:'m_dch',
      h:'Creek Harbour · AED/ft²',v:fmI(MKT.m_dch[0])};
    if(f.sw){const W=flWave();if(!W)return null;
      const yy=`${W.y0}${W.y1>W.y0?'–'+String(W.y1).slice(2):''}`;
      const fp=P.use==='flipper',n6=flWin();
      return {at:()=>[W.s.c[0],W.s.c[1],0],dy:-34,col:'#a78bfa',t:`Supply wave · ${yy}`,s:fp?`${n6} sites hand over within 6 months of 4503 · DEMO`:`${W.n} building sites hand over · DEMO years`,m:'v2tim',h:'Supply wave',v:yy,
        s2:fp?`${n6} sites hand over within 6 months of 4503 · they sell or let at the same time · DEMO`:undefined}}
    if(f.yl){const x=(flPx()||[]).find(x=>x.isl);if(!x)return null;const r=flGr(FLYREF)*(isPhone()?.8:1),o=Math.round(r*.74);
      return {at:()=>[x.c[0],x.c[1],0],dyf:Y=>-(flGaugeH(Y,r)+o),dx:o,hb:[-o,o,Math.round(r+6)],fl:1,col:'#FB923C',t:`Gross yield · Creek Harbour ${FLYREF}%`,s:'Resale · Q3 2026 · 294 deals',m:'dchQ3',
        h:'Gross yield, Creek Harbour',v:`${FLYREF}%`,s2:'Resale, Q3 2026 · sand tick on every gauge'}}
    if(f.m){const r=v2MetroRows().find(x=>x[0]==='Dubai Festival City')||V2MT0[0],w=r[3]?`${Math.max(1,Math.round(r[3]/80))} min on foot`:fmD(r[4]);
      const sh=P.blue?{dx:19,dy:-19,hb:[-19,19,26]}:{};
      return {at:v2FestP,...sh,col:'#22d3ee',t:P.inv?`Festival City station · ${S.t>=BLUE?'open':'2029'}`:'Metro · Festival City',s:`${w} · Blue Line opens 9 Sep 2029`,m:'blue',skip:'st:Dubai Festival City',
        h:P.inv?'Festival City station':'Metro, on foot',v:r[3]?`${Math.max(1,Math.round(r[3]/80))} min`:fmD(r[4]),s2:`Festival City · Blue Line opens 9 Sep 2029`}}
    const p=f.p,mn=f.dr?xmDrive(p.d):xmWalk(p.d),how=f.dr?'by car':'on foot';
    const SF=(isPhone()?FLSTP:FLST).fx,o=Math.round(SF.R*.74);   // not S: that is the lens's state, read above for the metro
    return {at:()=>[p.x,p.y,0],dyf:Y=>-(flMastH(Y,SF)+o),dx:o,hb:[-o,o,SF.R+6],fl:1,bar:mn,col:FLK[f.k][1],t:f.k===0?`School run · ${mn} min ${how}`:`${FLK[f.k][0]} · ${mn} min ${how}`,s:`${p.n||'Unnamed '+FLK[f.k][0].toLowerCase()} · ${fmD(p.d)}`,m:'v2sc_life',
      h:f.k===0&&f.dr?'School run':`${FLK[f.k][0]}, ${how}`,v:`${mn} min`};
  }).map((c,i)=>c&&(c.nc?c:Object.assign(c,{fc:i}))).filter(Boolean);
}
// the lens's points where the layer is not drawn (the project and tower stops): on their spot, without a mark's shoulder
function flFocusFree(){const L=flFocusList();return L?L.map(c=>Object.assign({},c,{dyf:null,dx:0,dy:0,hb:null,fl:0})):null}
// the lens's own story points (not places): where each sits and what it says
const FLX={
  gx1:()=>gdxStory('gx1'),gx2:()=>gdxStory('gx2'),gx3:()=>gdxStory('gx3'),
  hm:()=>{const pr=Math.round((H45PSF/MKT.m_dch[0]-1)*100),ou=`${Math.abs(pr)}% ${pr>=0?'over':'under'}`;return {at:()=>PI.unit.p,col:'#60a5fa',t:`4503 · AED ${fmI(H45PSF)}/ft² · value`,s:`${ou} Creek Harbour · AED ${(H45V/1e6).toFixed(2)}M · from sales`,m:'h45Price',
    h:'4503, value from sales',v:`AED ${fmI(H45PSF)}/ft²`,s2:`${ou} the Creek Harbour median · the tower's 3-bed sales`}},
  ap:()=>({at:()=>PI.dxb.p,col:'#22d3ee',t:'DXB airport · 10–18 min by car',s:`${fmD(PI.dxb.d)} · ${fmB(PI.dxb.b)} · published drive times`,m:'drive',skip:'dxb',
    h:'DXB airport, by car',v:'10–18 min',s2:`${fmD(PI.dxb.d)} away · Emaar, Bayut, Engel & Völkers`}),
  dt:()=>({at:()=>PI.burj.p,col:'#22d3ee',t:'Downtown · 15–20 min by car',s:`Burj Khalifa ${fmD(PI.burj.d)} · ${fmB(PI.burj.b)}`,m:'drive',skip:'burj',
    h:'Downtown, by car',v:'15–20 min',s2:`Burj Khalifa ${fmD(PI.burj.d)} away · published drive times`}),
  sn:()=>{const me=v2Units().find(u=>u.no==='03'),lv=me.h21>=4?'high':me.h21>=3?'medium':'enough';
    return {at:()=>PI.unit.p,col:'#facc15',t:`Sun on the glass · ${me.h21.toFixed(1)} h on 21 March`,s:`${lv} by the standard · summer heat ${me.E.toFixed(1)} kWh/m²`,m:'v2u03',
      h:'Sun on the glass',v:`${me.h21.toFixed(1)} h`,s2:`21 March · a summer afternoon ${me.E.toFixed(1)} kWh/m²`}},
  vw:()=>({at:()=>PI.burj.p,col:'#f5c96b',t:'In the view · Burj Khalifa',s:`${fmD(PI.burj.d)} · ${fmB(PI.burj.b)} · from level 45`,m:'p:burj',skip:'burj',
    h:'In the view',v:'Burj Khalifa',s2:`${fmD(PI.burj.d)} · ${fmB(PI.burj.b)} from level 45`}),
  wd:()=>{const w=S.wx,b=w?w.wd:315,u=PI.unit,o=u.w||s2w(u.p[0],u.p[1]),q=w2s(o[0]+900*Math.sin(b*D2R),o[1]+900*Math.cos(b*D2R));
    return {at:()=>[q[0],q[1],0],col:'#CBD5E1',t:w?`Wind · ${Math.round(w.ws)} km/h from the ${card(b)}`:'Wind · from the Gulf',s:w?`live · ${w.t.toFixed(0)}°C, feels ${w.f.toFixed(0)}°C`:'live weather is loading',m:'wx',
      h:'Wind now',v:w?`${Math.round(w.ws)} km/h ${card(b)}`:'—',s2:w?`live · ${w.t.toFixed(0)}°C`:'loading'}},
  fl:()=>{const ab=BN.above&&BN.above.length;return {at:()=>PI.unit.p,col:'#60a5fa',gold:1,t:'Your floor · level 45',s:`${H45Y} m up · west corner${ab?` · ${ab} towers above`:''}`,m:'h45Pos',skip:'bn:floor',
    h:'Your floor',v:'Level 45',s2:`${H45Y} m up · west corner`}}
};
// screen paths: a ring on the ground round a point, a straight line on the ground, a polyline in 3D, a closed outline on the ground
function flCircle(C,H,r,hw){
  let d='',pen=false,best=null,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const cand=[];
  for(let k=0;k<=96;k++){const a=k/96*2*Math.PI,q=prj(C,[H[0]+r*Math.sin(a),H[1]+r*Math.cos(a),0]);
    if(!q.front||Math.abs(q.X)>3e4||Math.abs(q.Y)>3e4){pen=false;continue}
    x0=Math.min(x0,q.X);x1=Math.max(x1,q.X);y0=Math.min(y0,q.Y);y1=Math.max(y1,q.Y);
    d+=(pen?'L':'M')+q.X.toFixed(1)+' '+q.Y.toFixed(1);pen=true;
    if(hw?q.X-hw>=LW.l+6&&q.X+hw<=LW.r-6&&q.Y>=LW.t+8&&q.Y+28<=LW.b-4:inLW(q.X,q.Y,24)&&q.X<LW.r-130){cand.push([q.X,q.Y]);if(!best||q.Y>best[1])best=[q.X,q.Y]}}
  cand.sort((a,b)=>b[1]-a[1]);
  return {d,best,cand,flat:x1>x0&&(y1-y0)<(x1-x0)/12};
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
// one dot pattern per district (its class colour, its price as the dot's size), flattened like the ground under the camera
function flPxDefs(L,fl){
  if(!FL.pdf){FL.pdf=1;
    for(const x of L){if(x.nh)continue;const col=x.isl?'#E9DCC6':FLVC[x.cls][0],p=flSv('pattern',{id:'flht'+x.i,class:'flhtp '+x.cls,width:8,height:8,patternUnits:'userSpaceOnUse'});
      p.append(flSv('rect',{width:8,height:8,fill:col,'fill-opacity':.05}),flSv('circle',{cx:4,cy:4,r:x.dr.toFixed(2),fill:col,'fill-opacity':x.cls==='n'?.7:x.cls==='c2'||x.cls==='c1'?.85:.95}));FL.df.appendChild(p)}
    // layout v2: the same classes as heat on the ground (the design system's heat field): strongest at the district's heart, gone at its edge
    for(const x of L){if(x.nh)continue;const col=x.isl?'#E9DCC6':FLVC[x.cls][0],o=x.isl?.34:x.cls==='w2'?.62:x.cls==='w1'?.52:x.cls==='n'?.4:.36,g=flSv('radialGradient',{id:'flhg'+x.i});
      g.append(flSv('stop',{offset:0,'stop-color':col,'stop-opacity':o}),flSv('stop',{offset:.55,'stop-color':col,'stop-opacity':(o*.45).toFixed(2)}),flSv('stop',{offset:1,'stop-color':col,'stop-opacity':0}));FL.df.appendChild(g)}}
  const f=Math.max(.6,fl);if(FL.pfl!==f){FL.pfl=f;for(const p of FL.df.querySelectorAll('.flhtp'))p.setAttribute('patternTransform',`scale(1 ${f})`)}
}
// a value tag (Map layers · 05): class diamond, name, DEMO, price, change since spring, the bar against Creek Harbour with its sand tick
function flVtag(){
  const g=flSv('g',{class:'flvt'}),ld=flSv('line',{class:'ld'}),dt=flSv('circle',{class:'dt',r:2.6}),pl=flSv('rect',{class:'pl',width:184,height:62}),
    dm=flSv('polygon',{class:'dm',points:'10,7 15,12 10,17 5,12'}),nm=flSv('text',{class:'nm',x:21,y:15.5}),de=flSv('text',{class:'de',x:175,y:15.5}),
    pr=flSv('text',{class:'pr',x:10,y:40}),un=flSv('text',{class:'un',y:39}),ch=flSv('text',{class:'ch',x:175,y:39}),
    tk=flSv('rect',{class:'tk',x:10,y:49,width:96,height:3}),fb=flSv('rect',{class:'fb',y:49,height:3}),gt=flSv('rect',{class:'gt',x:57.4,y:46,width:1.2,height:9}),rl=flSv('text',{class:'rl',x:175,y:54});
  g.append(ld,dt,pl,dm,nm,de,pr,un,ch,tk,fb,gt,rl);Object.assign(g,{_ld:ld,_dt:dt,_pl:pl,_nm:nm,_de:de,_pr:pr,_un:un,_ch:ch,_tk:tk,_fb:fb,_gt:gt,_rl:rl});return g;
}
const flVchipW=(x,chg)=>{const nm=(FLNM[x.n]||x.n).toUpperCase(),de=x.dp?'DEMO':x.dc&&chg?'CHANGE DEMO':'',p=fmI(x.pr),cv=chg?x.ch():null;
  return Math.round(Math.max(20+nm.length*7.4+(de?de.length*6+16:0),16+p.length*8+44+(cv!=null?52:0))+8)};
function flVtagSet(g,x,chg,cp){
  const ref=!!x.isl,cls=ref?'ref':x.cls,col=ref?'#E9DCC6':FLVC[cls][0],cv=chg?x.ch():null,R=flRef(),rel=(x.pr-R)/R*100,k=[x.n,x.pr,cv,cls,!!cp].join('|');
  if(g._k===k)return;g._k=k;g.setAttribute('class','flvt '+cls+(cp?' cp':''));g.style.setProperty('--vc',col);
  const W=cp?flVchipW(x,chg):184,H=cp?34:62,p=fmI(x.pr);g._pl.setAttribute('width',W);g._pl.setAttribute('height',H);
  g._nm.textContent=(FLNM[x.n]||x.n).toUpperCase();g._de.textContent=x.dp?'DEMO':x.dc&&cv!=null?'CHANGE DEMO':'';g._de.setAttribute('x',W-9);
  g._pr.textContent=p;g._pr.setAttribute('y',cp?28:40);g._un.setAttribute('y',cp?27:39);
  g._un.setAttribute('x',(cp?15+p.replace(',','').length*7.9+(p.includes(',')?3:0):13+p.replace(',','').length*11.2+(p.includes(',')?4:0)).toFixed(1));g._un.textContent='AED/FT²';
  g._ch.textContent=cv==null?'':flPct(cv);g._ch.setAttribute('class','ch '+(cv<0?'dn':'up'));g._ch.setAttribute('x',W-9);g._ch.setAttribute('y',cp?28:39);
  for(const e of [g._tk,g._fb,g._gt,g._rl])e.style.display=cp?'none':'';
  if(!cp){const L=ref?0:Math.max(-48,Math.min(48,rel/50*48));g._fb.setAttribute('x',(58+Math.min(0,L)).toFixed(1));g._fb.setAttribute('width',Math.abs(L).toFixed(1));
    g._rl.textContent=ref?'REFERENCE':`${rel>0?'+':'−'}${Math.abs(rel).toFixed(0)}% VS CREEK H.`}
}
function flDrawPx(C,P,B,fl,j){
  const L=P.price&&flPx();let n=0,m=0;
  if(L){flPxDefs(L,fl);
    for(const x of L){const r=flPoly(C,x.P);x._r=r;if(!r)continue;const el=FL.pxp[n]||flPool(FL.gx,FL.pxp,()=>flSv('path',{}));n++;
      el.setAttribute('d',r.d);const k=x.nh?'nh':x.cls+' '+x.i;const hv=!!window.__v3on;if(el._k!==k+hv){el._k=k+hv;el.setAttribute('class','flpx '+(x.nh?'nh':x.cls)+(hv?' v3h':''));el.style.fill=x.nh?'url(#flhatch)':hv?`url(#flhg${x.i})`:`url(#flht${x.i})`;if(hv&&!x.nh)el.style.setProperty('--hc',x.isl?'#E9DCC6':FLVC[x.cls][0])}flShowEl(el)}
    const isl=L.find(x=>x.isl);FL.pxr.setAttribute('d',isl&&isl._r?isl._r.d:'');
    // value tags: the nearest districts in view, clear of everything placed; at the district stop only a couple (Map layers · 02: value is the city's layer)
    const ph=isPhone(),sc=ph?.8:1,W=184*sc,Hh=62*sc,mx=j===0?(ph?2:4):(ph?1:2),story=P.order.includes('px');
    const cand=L.filter(x=>x._r&&!x.nh&&!(x.isl&&story)).sort((a,b)=>(a.dp-b.dp)||a.d-b.d);   // market data first, then the nearest DEMO
    FL.vdbg=[];
    const qt=v2Quiet()&&FL.loud!=='price'&&FL.loud!=='chg';   // quiet map: value tags as chips; the full tag on a tap, or when the layer is switched on
    for(const x of cand){if(m>=mx)break;if(qt&&x.dp&&!flTapIs(FL.tap,'dist',x))continue;const c=flLab(x._r.S,30);FL.vdbg.push([x.n,c?Math.round(c.a):-1]);if(!c||(!x.isl&&c.a<(x.dp?9000:1200)))continue;
      let at=null;if(!qt||flTapIs(FL.tap,'dist',x))for(const [dx,dy] of [[0,0],[0,-52],[0,52],[-124,0],[124,0],[-112,-48],[112,-48],[-112,48],[112,48],[0,-96],[0,96],[-206,0],[206,0],[-190,-84],[190,-84],[-190,84],[190,84]]){
        const bx={x:c.x+dx*sc-W/2,y:c.y+dy*sc-Hh/2,w:W,h:Hh};if(bx.x<LW.l+4||bx.x+W>LW.r-4||bx.y<LW.t+4||bx.y+Hh>LW.b-4||!flFree(bx,B))continue;at=[bx,dx||dy];break}
      let cp=false;
      if(!at){const w=flVchipW(x,P.chg)*sc,h=34*sc;
        for(const [dx,dy] of [[0,0],[0,-40],[0,40],[-100,0],[100,0],[-90,-36],[90,-36],[-90,36],[90,36],[0,-76],[0,76],[-170,0],[170,0]]){
          const bx={x:c.x+dx*sc-w/2,y:c.y+dy*sc-h/2,w,h};if(bx.x<LW.l+4||bx.x+w>LW.r-4||bx.y<LW.t+4||bx.y+h>LW.b-4||!flFree(bx,B))continue;at=[bx,dx||dy];cp=true;break}}
      FL.vdbg[FL.vdbg.length-1].push(at?(cp?2:1):0);if(!at)continue;const [bx,off]=at;B.push(bx);
      const g=FL.pxc[m]||flPool(FL.gc,FL.pxc,flVtag);m++;flVtagSet(g,x,P.chg,cp);
      flTapAttr(g,{t:'dist',x},`${FLNM[x.n]||x.n}: AED ${fmI(x.pr)} a square foot${x.dp?', DEMO':''}`);g.classList.toggle('tap',flTapIs(FL.tap,'dist',x));
      // off its district: a leader to the district's point
      const px=(c.x-bx.x)/sc,py=(c.y-bx.y)/sc,qx=Math.max(0,Math.min(bx.w/sc,px)),qy=Math.max(0,Math.min(bx.h/sc,py));
      for(const e of [g._ld,g._dt])e.style.display=off?'':'none';
      if(off){g._ld.setAttribute('x1',px.toFixed(1));g._ld.setAttribute('y1',py.toFixed(1));g._ld.setAttribute('x2',qx.toFixed(1));g._ld.setAttribute('y2',qy.toFixed(1));g._dt.setAttribute('cx',px.toFixed(1));g._dt.setAttribute('cy',py.toFixed(1))}
      g.setAttribute('transform',`translate(${bx.x.toFixed(1)},${bx.y.toFixed(1)})${sc!==1?` scale(${sc})`:''}`);flShowEl(g)}
  }else FL.pxr.setAttribute('d','');
  flHide(FL.pxp,n);flHide(FL.pxc,m);
}
// island towers (Raed, 4 Dec: real data): every island project at its towers, coloured like the districts against Creek Harbour and
// sized by its January–October 2026 sales; chips for 4503's tower and the dearest and the cheapest in view (all of them close in, or
// when Price has just been switched on); a tap opens the project's sales by bedroom
// Engine v2 (Raed, 6 Dec: the engine's prices on the map, the fact sheets as the second source): each dot's price is the Atlas
// Engine's value today for the project's main tower (data to 20 May 2026); the fact sheet's January–October 2026 median goes in its card
function flTwr(){
  if(FL.tw&&FL.twk===ENG2.st)return FL.tw;FL.twk=ENG2.st;
  // Creek Waters 1 and 2 stand where the lens's own towers stand (the film and the 3D model); the register traced them off a render
  FL.tw=CI.p.map(x=>{const tw=TWT.find(t=>t.name===x[0]),[X,Y]=tw?xrS(tw.e,tw.n):xrS((x[2]-LON0)*MLON,(x[1]-LAT0)*MLAT);
    const q=eng2On()&&ENG2.proj.find(o=>o.n===x[0]),ep=q&&q.tall.p.cs_value_now_aed_sqm!=null?q.tall.p:null,pr=ep?Math.round(ep.cs_value_now_aed_sqm/10.764):x[5];
    return {n:x[0],sn:(CISN[x[0]]||x[0])+(x[0]==='Creek Waters 2'?' · 4503':''),p:[X,Y],f:x[3],s:x[4],pr,fsp:x[5],e:ep?{k:q.tall,p:ep,pj:q}:null,b:x[6],fs:x[7],st:x[8],cls:flVcl(pr),home:x[0]==='Creek Waters 2'}});
  return FL.tw;
}
// the dot is _dot, not _d: flTapAttr keeps the tap card's data in _d
function flTwEl(){
  const g=flSv('g',{class:'flci'}),ht=flSv('circle',{class:'ht',r:12}),hm=flSv('circle',{class:'hm'}),st=flSv('line',{class:'st'}),d=flSv('circle',{class:'d'}),pf=flSv('circle',{class:'pf',transform:'rotate(-90)'}),pv=flSv('path',{class:'pv'}),
    c=flSv('g',{}),pl=flSv('rect',{class:'pl',height:31}),nm=flSv('text',{class:'nm',x:8,y:11.5}),pr=flSv('text',{class:'pr',x:8,y:26.5}),un=flSv('text',{class:'un',y:26});
  c.append(pl,nm,pr,un);g.append(ht,hm,st,pf,pv,d,c);Object.assign(g,{_hm:hm,_st:st,_dot:d,_pf:pf,_pv:pv,_c:c,_pl:pl,_nm:nm,_pr:pr,_un:un});FL.gw.appendChild(g);FL.tws.push(g);return g;
}
function flDrawTw(C,P,B,j){
  let m=0;
  if(P.price&&(j>=1||XF.C)){
    const T=flTwr(),ph=isPhone(),sc=ph?.85:1,qt=v2Quiet()&&FL.loud!=='price',V=[];
    const tt=FL.tap&&FL.tap.t==='twr'?FL.tap.x:null;
    for(const t of T){if(ph&&qt&&!t.home&&t!==tt)continue;   // a phone's small film: only 4503's tower until Price is switched on or the camera is close
      const q=prj(C,[t.p[0],t.p[1],0]);if(q.front&&inLW(q.X,q.Y,10))V.push({t,q})}
    const lab=new Set(),hv=V.find(v=>v.t.home),rest=V.filter(v=>!v.t.home).sort((a,b)=>b.t.pr-a.t.pr);if(hv)lab.add(hv);
    if(qt){if(!ph&&rest.length){lab.add(rest[0]);lab.add(rest[rest.length-1])}}else rest.forEach(v=>lab.add(v));
    const tv=tt&&V.find(v=>v.t===tt);if(tv)lab.add(tv);
    for(const v of [...V].sort((a,b)=>(lab.has(b)-lab.has(a))||(b.t.home-a.t.home))){
      const {t,q}=v,r=(3+Math.min(4,t.s/18))*sc,h=31*sc;let at=null,w=0;
      if(lab.has(v)){w=Math.round(Math.max(t.sn.length*6.4+18,fmI(t.pr).length*8.4+56)*sc);
        for(const [dx,dy] of [[0,-1],[-.65,-1],[.65,-1],[0,1],[-1,0],[1,0]]){
          const b={x:dy?q.X-w/2+dx*(w/2+10):dx<0?q.X-r-12-w:q.X+r+12,y:dy<0?q.Y-r-12-h:dy>0?q.Y+r+12:q.Y-h/2,w,h};
          if(b.x<LW.l+4||b.x+w>LW.r-4||b.y<LW.t+4||b.y+h>LW.b-4||!flFree(b,B))continue;at=b;break}
        if(at)B.push(at)}
      const g=FL.tws[m]||flTwEl();m++;
      const k=[t.n,t.pr,r.toFixed(1),at?Math.round(at.x-q.X)+','+Math.round(at.y-q.Y):'',w].join('|');
      if(g._k!==k){g._k=k;g.setAttribute('class','flci '+t.cls+(t.home?' home':''));g.style.setProperty('--vc',FLVC[t.cls][0]);
        g._dot.setAttribute('r',r.toFixed(1));g._hm.setAttribute('r',(r+4).toFixed(1));
        // the engine's two marks: a ring for the share of deals in profit, a tick under the dot for what recent buyers paid against value
        if(t.e){const p=t.e.p,R=r+(t.home?7:3.4),C2=2*Math.PI*R,f=clamp((p.cs_successful_pct||0)/100,0,1),v=p.cs_recent_paid_vs_fair_pct;
          g._pf.style.display='';g._pf.setAttribute('r',R.toFixed(1));g._pf.style.strokeDasharray=`${(C2*f).toFixed(1)} ${C2.toFixed(1)}`;
          if(v!=null){const L=clamp(Math.abs(v)/20,0,1)*12+2,y=R+5;g._pv.style.display='';g._pv.setAttribute('d',`M0 ${y.toFixed(1)}h${(v<0?-L:L).toFixed(1)}M0 ${(y-3).toFixed(1)}v6`);g._pv.setAttribute('class','pv '+(v<0?'u':'o'))}
          else g._pv.style.display='none'}
        else{g._pf.style.display='none';g._pv.style.display='none'}
        if(at){const x=at.x-q.X,y=at.y-q.Y,W=w/sc;g._c.style.display='';g._c.setAttribute('transform',`translate(${x.toFixed(1)},${y.toFixed(1)})${sc!==1?` scale(${sc})`:''}`);
          g._pl.setAttribute('width',W);g._nm.textContent=t.sn.toUpperCase();g._pr.textContent=fmI(t.pr);g._un.setAttribute('x',(14+fmI(t.pr).length*8.4).toFixed(1));g._un.textContent='AED/FT²';
          // the stem: from the dot to the chip's nearest edge
          const ex=Math.max(at.x,Math.min(at.x+w,q.X))-q.X,ey=Math.max(at.y,Math.min(at.y+h,q.Y))-q.Y,L=Math.hypot(ex,ey)||1;
          g._st.style.display='';g._st.setAttribute('x1',(ex/L*r).toFixed(1));g._st.setAttribute('y1',(ey/L*r).toFixed(1));g._st.setAttribute('x2',ex.toFixed(1));g._st.setAttribute('y2',ey.toFixed(1))}
        else{g._c.style.display='none';g._st.style.display='none'}}
      flTapAttr(g,{t:'twr',x:t},t.e?`${t.n}: value today about AED ${fmI(t.pr)} a square foot (Atlas Engine, data to ${eng2Date()}); recent buyers paid ${e2pc(t.e.p.cs_recent_paid_vs_fair_pct)} against it; ${Math.round(t.e.p.cs_successful_pct||0)}% of deals in profit`:
        `${t.n}: about AED ${fmI(t.pr)} a square foot, ${t.s} sales from January to October 2026`);g.classList.toggle('tap',flTapIs(FL.tap,'twr',t));
      g.setAttribute('transform',`translate(${q.X.toFixed(1)},${q.Y.toFixed(1)})`);flShowEl(g)}}
  for(let i=m;i<FL.tws.length;i++)if(FL.tws[i].style.display!=='none')FL.tws[i].style.display='none';
}
const flGlyphTower=c=>`<svg width="42" height="48" viewBox="0 0 42 48" aria-hidden="true" fill="none" stroke="${c}"><path d="M14 42V9l8-4 6 4v33" stroke-width="1.6"/><path d="M18 14h6M18 19h6M18 24h6M18 29h6M18 34h6" stroke-width="1.2" stroke-opacity=".7"/><path d="M6 42h30" stroke-width="1.6"/></svg>`;
// ---------- Gravity (Raed, 5 Dec 2026): first drawn as wells in the film; then a map of Dubai from above; then "this should be a mood like
// X-ray and Bones" (gdx.js). The Growth lens's Gravity switch is the mood's switch; its story points and cards take you there. ----------
// why a project pulls: its two strongest signals, in words
function gvWhy(x){
  const p=x.p,t={spd:`${p.mo.toFixed(1)} sales a month`,cap:`AED ${Math.round(p.val/1e6)}M committed`,inf:`Blue Line ${p.min} min`,hnd:engHnd(p).raw.split(' · ')[0]};
  return x.g.sig.filter(g=>g.v!=null&&t[g.k]).sort((a,b)=>b.w*b.v-a.w*a.v).slice(0,2).map(g=>t[g.k]).join(' · ');
}
function flDrawGv(){}   // Gravity draws itself as a mood (gdx.js)
const flGlyphGrav=()=>`<svg width="42" height="48" viewBox="0 0 42 48" aria-hidden="true" fill="none"><path d="M3 18c8 0 10 2 13 9s3 9 5 9 2-2 5-9 5-9 13-9" stroke="#c4b5fd" stroke-width="1.4"/><path d="M3 12c9 0 12 2 15 7m6 0c3-5 6-7 15-7" stroke="#e2e8ff" stroke-opacity=".5" stroke-width="1"/><circle cx="21" cy="34" r="3.2" fill="#fff"/><circle cx="21" cy="34" r="7" fill="#a78bfa" fill-opacity=".3"/></svg>`;
const FLGVI='<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path class="gw" d="M1 9c5 0 6 1 8 5s2 5 3 5 1-1 3-5 3-5 8-5"></path><circle class="gc" cx="12" cy="17" r="2.2"></circle></svg>';
// yield gauges (Map layers · 06): standing where the yield is measured, Creek Harbour first; the size is the yield, the arc the yield out of 10%,
// a sand tick at Creek Harbour's 5.56% on every one; ember above Creek Harbour, slate below (layer style)
const flGr=yv=>Math.max(10,Math.min(30,11+(yv-4)*4.2));
const flGaugeH=(Y,r)=>Math.round(Math.max(r+8,Math.min(34+r,Y-LW.t-r-14)));
function flGauge(){
  const g=flSv('g',{class:'flyg'}),a=flSv('ellipse',{class:'ga',rx:7,ry:2.6}),u=flSv('line',{class:'gu',x1:0,y1:-1,x2:0,y2:-20}),s=flSv('line',{class:'gs',x1:0,y1:-2,x2:0,y2:-20}),h=flSv('g',{}),
    o=flSv('circle',{class:'go'}),pl=flSv('circle',{class:'gp'}),t=flSv('path',{class:'gt'}),v=flSv('path',{class:'gv'}),rf=flSv('line',{class:'gr'}),n=flSv('text',{class:'gn'}),pc=flSv('text',{class:'gc'}),dm=flSv('text',{class:'gd'});
  h.append(o,pl,t,v,rf,n,pc,dm);g.append(a,u,s,h);Object.assign(g,{_a:a,_u:u,_s:s,_h:h,_o:o,_p:pl,_t:t,_v:v,_rf:rf,_n:n,_pc:pc,_dm:dm});return g;
}
function flGaugeSet(g,yv,demo,H,r,fl){
  const k=[yv,demo,H,r.toFixed(1),fl].join('|');if(g._k===k)return;g._k=k;
  g.setAttribute('class','flyg '+(yv>=FLYREF?'up':'dn'));
  // layout v2: the foot is the yield ring (the design system's yield rings): wider and thicker with the yield
  const rr=window.__v3on?Math.max(12,Math.min(30,12+(yv-4)*4)):7;g._a.setAttribute('rx',rr);g._a.setAttribute('ry',(rr*fl).toFixed(2));
  if(rr!==7)g._a.style.strokeWidth=Math.max(2,Math.min(5,2+(yv-4)*1.2)).toFixed(1);
  g._h.setAttribute('transform',`translate(0,${-H})`);g._u.setAttribute('y2',(-(H-r-4)).toFixed(1));g._s.setAttribute('y2',(-(H-r-4)).toFixed(1));
  const R=+(r+4).toFixed(1);g._o.setAttribute('r',R);g._p.setAttribute('r',r.toFixed(1));
  g._t.setAttribute('d',flArc(0,0,R,-135,135));g._v.setAttribute('d',flArc(0,0,R,-135,-135+270*Math.min(yv/10,1)));
  const a=-135+270*FLYREF/10,p0=flPol(a,r+.5),p1=flPol(a,r+8.5);
  g._rf.setAttribute('x1',p0[0].toFixed(1));g._rf.setAttribute('y1',p0[1].toFixed(1));g._rf.setAttribute('x2',p1[0].toFixed(1));g._rf.setAttribute('y2',p1[1].toFixed(1));
  const fs=Math.max(10,r*.78);g._n.setAttribute('y',(fs*.36).toFixed(1));g._n.style.fontSize=fs.toFixed(1)+'px';g._n.textContent=yv.toFixed(1);
  g._pc.setAttribute('y',(fs*.36+9.5).toFixed(1));g._pc.textContent='%';
  g._dm.setAttribute('x',(r+7).toFixed(1));g._dm.setAttribute('y','3');g._dm.textContent=demo?'DEMO':'';
}
function flDrawYd(C,P,B,fl){
  const L=P.yld&&flPx();let m=0;
  if(L){const ph=isPhone(),sc=ph?.8:1,qt=v2Quiet()&&FL.loud!=='yld',mx=qt?(ph?1:2):(ph?2:4);   // quiet map: Creek Harbour's gauge and the nearest one
    const cand=L.filter(x=>x.yv!=null).sort((a,b)=>(b.isl?1:0)-(a.isl?1:0)||a.d-b.d);
    FL.ydbg=[];const story=P.order.includes('yl');
    for(const x of cand){if(m>=mx)break;if(qt&&x.yd&&!x.isl&&!flTapIs(FL.tap,'yld',x))continue;const r=flGr(x.yv)*sc,e=r+9,dw=x.yd?28:0,V=x.P.length>8?[0,1,2,3,4,5,6,7].map(i=>x.P[Math.floor(i*x.P.length/8)]):x.P;
      let H=null,q=null,seen=0;
      if(x.isl&&story){const p=prj(C,[x.c[0],x.c[1],0]);if(p.front&&inLW(p.X,p.Y,14)){seen=1;q=p;H=flGaugeH(p.Y,r);B.push({x:p.X-e,y:p.Y-H-e,w:2*e,h:2*e},{x:p.X-8,y:p.Y-H+e,w:16,h:Math.max(0,H-e)+4})}}
      if(H==null)
      for(const A of [x.c,...V.map(v=>[x.c[0]+(v[0]-x.c[0])*.5,x.c[1]+(v[1]-x.c[1])*.5])]){const p=prj(C,[A[0],A[1],0]);if(!p.front||!inLW(p.X,p.Y,20))continue;seen=1;
        const Hf=flGaugeH(p.Y,r);
        for(const h of [...new Set([Hf,Math.min(Hf,r+8),Hf+34,Hf+68])]){if(p.Y-h-e<LW.t+4)continue;const b={x:p.X-e,y:p.Y-h-e,w:2*e+dw,h:2*e};if(b.x<LW.l+4||b.x+b.w>LW.r-4)continue;if(flFree(b,B)){H=h;q=p;B.push(b,{x:p.X-8,y:p.Y-h+e,w:16,h:Math.max(0,h-e)+4});break}}
        if(H!=null)break}
      FL.ydbg.push([x.n,seen,H==null?0:1]);if(H==null)continue;
      const g=FL.ygs[m]||flPool(FL.gy,FL.ygs,flGauge);m++;flGaugeSet(g,x.yv,x.yd,H,r,fl);
      flTapAttr(g,{t:'yld',x},`Gross yield, ${FLNM[x.n]||x.n}: ${x.yv}%${x.yd?', DEMO':''}`);g.classList.toggle('tap',flTapIs(FL.tap,'yld',x));
      g.setAttribute('transform',`translate(${q.X.toFixed(1)},${q.Y.toFixed(1)})`);flShowEl(g)}}
  flHide(FL.ygs,m);
}
// the Blue Line (Map layers · 08): before it opens a dashed track with sleepers and hollow hexagon stations, the nearest with a countdown
// ring and its 800 m walk zone; from 9 Sep 2029 on the time rail a solid line and filled stations
const flHex=r=>[0,60,120,180,240,300].map(a=>`${(r*Math.cos(a*Math.PI/180)).toFixed(1)},${(r*Math.sin(a*Math.PI/180)).toFixed(1)}`).join(' ');
const FLBL0=2025;   // the ring fills from 2025 (works under way) to the opening
function flProj3(C,P){const R=[];let cur=null;for(const p of P){const q=prj(C,p);if(!q.front||Math.abs(q.X)>4e4||Math.abs(q.Y)>4e4){cur=null;continue}if(!cur){cur=[];R.push(cur)}cur.push([q.X,q.Y])}return R}
function flBstn(){
  const g=flSv('g',{class:'flbs'}),gl=flSv('polygon',{class:'bg',points:flHex(18)}),rt=flSv('circle',{class:'rt',r:24}),ra=flSv('path',{class:'ra'}),ih=flSv('polygon',{class:'ih',points:flHex(14.5)}),
    c=flSv('polygon',{class:'c'}),tg=flSv('g',{class:'tg',transform:'translate(-5.3,-5.3) scale(.66)'}),pr=flSv('rect',{class:'dr',height:17}),pt=flSv('text',{class:'dt',x:0,y:40});
  tg.innerHTML='<rect x="3.6" y="2.6" width="8.8" height="8.8" rx="2"/><path d="M3.6 7.1h8.8M5.6 13.6l1-2.2M10.4 13.6l-1-2.2"/>';
  g.append(gl,rt,ra,ih,c,tg,pr,pt);Object.assign(g,{_gl:gl,_rt:rt,_ra:ra,_ih:ih,_c:c,_pr:pr,_pt:pt});return g;
}
function flDrawBl(C,P,B,fl){
  const L=P.blue&&flBl();let n=0,m=0;const ph=isPhone();
  if(L){const open=S.t>=BLUE,k0='flbls'+(open?' open':'');if(FL.gb._k!==k0){FL.gb._k=k0;FL.gb.setAttribute('class',k0)}
    for(const T of L.tr){const R=flProj3(C,T);if(!R.length)continue;const d=R.map(r=>'M'+r.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')).join('');
      const o=FL.blp[n]||flPool(FL.gb,FL.blp,()=>{const g=flSv('g',{}),u=flSv('path',{class:'flbu'}),a=flSv('path',{class:'flbg'}),b=flSv('path',{class:'flbd'}),x=flSv('path',{class:'flbx'});g.append(u,a,b,x);g._u=u;g._a=a;g._b=b;g._x=x;return g});n++;
      o._u.setAttribute('d',d);o._a.setAttribute('d',d);o._b.setAttribute('d',d);
      // sleepers every 19 px while it is a plan; a light core once it runs
      let x='';if(!open)for(const r of R)for(const [px,py,a] of flAlong(r,19,9.5)){const nx=-Math.sin(a)*3.6,ny=Math.cos(a)*3.6;x+=`M${(px-nx).toFixed(1)} ${(py-ny).toFixed(1)}L${(px+nx).toFixed(1)} ${(py+ny).toFixed(1)}`}
      o._x.setAttribute('d',open?d:x);o._x.setAttribute('class','flbx'+(open?' core':''));flShowEl(o)}
    // the nearest station to home: its 800 m walk zone with a label
    const H=flHome();let near=null;for(const s of L.st){const d=Math.hypot(s.x-H[0],s.y-H[1]);if(!near||d<near.d)near={s,d}}
    if(near){const c=flCircle(C,[near.s.x,near.s.y],800,(17*6.48+14)/2);FL.blr.setAttribute('d',c.flat?'':c.d);
      const lb='800 M · 10 MIN ON FOOT',w=lb.length*6.48+14,at=!c.flat&&!ph&&c.cand.filter((p,i)=>i%3===0).slice(0,12).find(p=>flFree({x:p[0]-w/2,y:p[1]+6,w,h:16},B));
      if(at){B.push({x:at[0]-w/2,y:at[1]+6,w,h:16});FL.blrp.setAttribute('x',(at[0]-w/2).toFixed(1));FL.blrp.setAttribute('y',(at[1]+6).toFixed(1));FL.blrp.setAttribute('width',w.toFixed(1));
        FL.blrt.setAttribute('x',at[0].toFixed(1));FL.blrt.setAttribute('y',(at[1]+17.5).toFixed(1));FL.blrt.textContent=lb;FL.blrp.style.display=''}
      else{FL.blrp.style.display='none';FL.blrt.textContent=''}}
    for(const s of L.st){const q=prj(C,[s.x,s.y,s.z||0]);if(!q.front||!inLW(q.X,q.Y,10))continue;
      const g=FL.bls[m]||flPool(FL.gb,FL.bls,flBstn);m++;
      const nr=!!near&&s===near.s,days=Math.abs(S.t-NOWT)<.01?daysTo(2029,9,9):Math.max(0,Math.round((BLUE-S.t)*365.25)),fr=Math.max(0,Math.min(1,(S.t-FLBL0)/(BLUE-FLBL0))),k=[nr,s.o,open,nr?days:0,ph].join('|');
      if(g._k!==k){g._k=k;g.setAttribute('class','flbs'+(nr?' near':'')+(open?' open':''));
        const r=nr?11:9.5;g._c.setAttribute('points',flHex(r));g._gl.style.display=nr?'':'none';
        g._ih.style.display=s.o!=null?'':'none';if(s.o!=null)g._ih.style.stroke=MTH[s.o];
        for(const e of [g._rt,g._ra])e.style.display=nr&&!open?'':'none';if(nr&&!open)g._ra.setAttribute('d',flArc(0,0,24,0,360*fr));
        const lb=open?'OPEN':`${fmI(days)} DAYS`,w=lb.length*6.84+16;const sh=nr&&!ph;g._pr.style.display=sh?'':'none';g._pt.textContent=sh?lb:'';
        if(sh){g._pr.setAttribute('x',(-w/2).toFixed(1));g._pr.setAttribute('y',28);g._pr.setAttribute('width',w.toFixed(1))}}
      flTapAttr(g,{t:'stn',s},`Station: ${s.n}`);g.classList.toggle('tap',flTapIs(FL.tap,'stn',s));
      g.setAttribute('transform',`translate(${q.X.toFixed(1)},${q.Y.toFixed(1)})`);flShowEl(g)}
  }else{FL.blr.setAttribute('d','');FL.blrp.style.display='none';FL.blrt.textContent=''}
  flHide(FL.blp,n);flHide(FL.bls,m);
}
// a site's tag (Map layers · 07): ripples on the ground, a mast, a square head with a tower, the year tag with its stack of units
function flStag(){
  const g=flSv('g',{class:'flsg'}),R=[13,24,36].map((r,i)=>flSv('ellipse',{class:'rp r'+i,rx:r})),u=flSv('line',{class:'su',x1:0,y1:-1,x2:0}),l=flSv('line',{class:'sl',x1:0,y1:-1,x2:0}),
    h=flSv('rect',{class:'sh',width:24,height:24,rx:2.5}),gl=flSv('g',{class:'sgl'}),ld=flSv('line',{class:'sld'}),bx=flSv('rect',{class:'sb',height:30}),yr=flSv('text',{class:'sy'}),
    bs=flSv('g',{class:'sbs'}),un=flSv('text',{class:'sn'}),dm=flSv('text',{class:'sd'});
  gl.innerHTML='<path d="M5 14V2.6h6V14M5 5.6h6M5 8.6h6M5 11.6h6M3 14h10"/>';
  for(let i=0;i<6;i++)bs.appendChild(flSv('rect',{width:3,height:(4+i*1.6).toFixed(1)}));
  g.append(...R,u,l,h,gl,ld,bx,yr,bs,un,dm);Object.assign(g,{_R:R,_u:u,_l:l,_h:h,_gl:gl,_ld:ld,_bx:bx,_yr:yr,_bs:bs,_un:un,_dm:dm});return g;
}
function flStagSet(g,s,H,side,fl,done){
  const w=104,tx=side>0?20:-20-w,k=[s.yr,s.u,H,side,fl,done].join('|');if(g._k===k)return;g._k=k;
  g.setAttribute('class','flsg'+(done?' done':''));g.style.setProperty('--yc',FLYC[s.yr]);g.style.setProperty('--yt',FLYT[s.yr]);g.style.setProperty('--yb',FLYB[s.yr]);
  g._R.forEach((e,i)=>e.setAttribute('ry',([13,24,36][i]*fl).toFixed(1)));
  g._u.setAttribute('y2',-(H-12));g._l.setAttribute('y2',-(H-12));g._h.setAttribute('x',-12);g._h.setAttribute('y',-H-12);
  g._gl.setAttribute('transform',`translate(${(-8*.86).toFixed(2)},${(-H-8*.86).toFixed(2)}) scale(.86)`);
  g._ld.setAttribute('x1',side>0?12:-12);g._ld.setAttribute('x2',side>0?tx:tx+w);g._ld.setAttribute('y1',-H);g._ld.setAttribute('y2',-H);
  g._bx.setAttribute('x',tx);g._bx.setAttribute('y',-H-15);g._bx.setAttribute('width',w);
  g._yr.setAttribute('x',tx+8);g._yr.setAttribute('y',-H+6);g._yr.textContent=s.yr;
  const n=Math.max(1,Math.min(6,Math.round(s.u/200)));[...g._bs.children].forEach((r,i)=>{const bh=4+i*1.6;r.setAttribute('x',tx+52+i*5);r.setAttribute('y',(-H+8-bh).toFixed(1));r.setAttribute('class',i<n?'on':'')});
  g._un.setAttribute('x',tx+w-6);g._un.setAttribute('y',-H-5);g._un.textContent=done?'HANDED OVER':fmI(s.u)+' UNITS';
  g._dm.setAttribute('x',tx+w-6);g._dm.setAttribute('y',-H+11.5);g._dm.textContent='DEMO';
}
function flDrawSu(C,P,B,fl){
  const U=P.sup&&flSu();let n=0,m=0;
  if(U){const W=P.order.includes('sw')&&flWave(),fx=W&&W.s,ph=isPhone(),mx=ph?2:5;
    const vis=[];for(const s of U){const r=flPoly(C,s.P);if(!r)continue;const el=FL.sup[n]||flPool(FL.gs,FL.sup,()=>flSv('path',{class:'flsu'}));n++;
      const done=flDone(s);el.setAttribute('d',r.d);const k=s.yr+'|'+done;if(el._y!==k){el._y=k;el.style.setProperty('--yc',FLYC[s.yr]);el.setAttribute('class','flsu'+(done?' done':''))}flShowEl(el);if(s!==fx)vis.push(s)}
    // tags: the coming ones first, nearest first; a handed-over one only where there is room
    vis.sort((a,b)=>(flDone(a)-flDone(b))||a.d-b.d);
    for(const s of vis){if(m>=mx)break;const q=prj(C,[s.c[0],s.c[1],0]);if(!q.front||!inLW(q.X,q.Y,30))continue;
      let at=null;for(const [H,side] of [[48,1],[48,-1],[32,1],[32,-1]]){if(q.Y-H-16<LW.t+4)continue;const x0=side>0?q.X-14:q.X-124,b={x:x0,y:q.Y-H-16,w:138,h:32};
        if(b.x<LW.l+4||b.x+b.w>LW.r-4||!flFree(b,B))continue;at=[H,side,b];break}
      if(!at)continue;B.push(at[2]);
      const g=FL.sut[m]||flPool(FL.gt,FL.sut,flStag);m++;flStagSet(g,s,at[0],at[1],fl,flDone(s));
      flTapAttr(g,{t:'site',s},`Building site, hands over ${s.yr} (DEMO)`);g.classList.toggle('tap',flTapIs(FL.tap,'site',s));
      g.setAttribute('transform',`translate(${q.X.toFixed(1)},${q.Y.toFixed(1)})`);flShowEl(g)}
  }
  flHide(FL.sup,n);flHide(FL.sut,m);
}
// the supply wave (Map layers · 07), docked at the foot of the lens window: units handing over a quarter, 2026–29, and 4503's window
function flDrawWave(P,B){
  const el=FL.wv||(FL.wv=(()=>{const e=document.createElement('section');e.id='flwave';e.setAttribute('aria-label','Supply wave, units handing over a quarter (DEMO)');e.hidden=true;document.getElementById('app').appendChild(e);return e})());
  const U=P&&P.sup&&!isPhone()&&flSu();
  if(!U){if(!el.hidden)el.hidden=true;return}
  // it starts right of the corner map (the radar, bottom-left of the picture)
  const xb=$('#xback'),up=xb&&!xb.hidden?54:0,rb=v2On()?$('#radar').getBoundingClientRect():null,l0=Math.max(LW.l+12,rb&&rb.width?rb.right+12:0),W=Math.round(Math.min(760,LW.r-12-l0)),h=96,x=Math.round(l0+(LW.r-12-l0-W)/2),y=Math.round(LW.b-10-up-h);
  const Q=[];for(let i=0;i<16;i++)Q.push(0);for(const s of U){const t=flQt(s.yr,s.q)-flQt(2026,1);if(t>=0&&t<16)Q[t]+=s.u}
  const fp=P.use==='flipper',n6=flWin(),mo=Math.round(S.t*12),key=[W,fp,n6,mo,Q.join(',')].join('|');
  if(el._k!==key){el._k=key;
    const pw=W-36,ph=h-46,bw=pw/16,mx=Math.max(...Q,1),bx0=18,by0=8;let o='';
    o+=`<rect class="win" x="${(bx0+bw*5.5).toFixed(1)}" y="${by0-4}" width="${(bw*5).toFixed(1)}" height="${ph+4}"></rect>`;
    Q.forEach((u,i)=>{const yr=2026+Math.floor(i/4),bh=u/mx*ph;if(bh>0)o+=`<rect x="${(bx0+i*bw+2).toFixed(1)}" y="${(by0+ph-bh).toFixed(1)}" width="${(bw-4).toFixed(1)}" height="${bh.toFixed(1)}" fill="${FLYC[yr]}" fill-opacity="${yr===2027||yr===2028?.85:.5}"></rect>`;
      if(i%4===0)o+=`<text class="yr" x="${(bx0+i*bw+2).toFixed(1)}" y="${by0+ph+13}" fill="${FLYT[yr]}">${yr}</text>`});
    const hx=bx0+bw*(FLHQ-flQt(2026,1)+.5);
    o+=`<line class="ho" x1="${hx.toFixed(1)}" y1="${by0-4}" x2="${hx.toFixed(1)}" y2="${by0+ph}"></line><polygon class="hd" points="${hx.toFixed(1)},${by0-10} ${(hx+5).toFixed(1)},${by0-5} ${hx.toFixed(1)},${by0} ${(hx-5).toFixed(1)},${by0-5}"></polygon>`+
      `<text class="hl" x="${(hx+9).toFixed(1)}" y="${by0+2}">4503 HANDS OVER · DEC 2027</text>`;
    const nt=(S.t-2026)*4;if(nt>=0&&nt<=16){const nx=bx0+bw*nt;o+=`<line class="now" x1="${nx.toFixed(1)}" y1="${by0-4}" x2="${nx.toFixed(1)}" y2="${by0+ph}"></line><text class="nw" x="${(nx-4).toFixed(1)}" y="${by0+ph-4}">NOW</text>`}
    el.innerHTML=`<div class="flwh"><span>Supply wave · units a quarter <em>DEMO</em></span><b>${fp?`For a flipper: ${n6} sites hand over within 6 months of 4503`:`${n6} sites hand over within 6 months of 4503`}</b></div>`+
      `<svg width="${W}" height="${h-24}" viewBox="0 0 ${W} ${h-24}" role="img" aria-label="Units handing over each quarter from 2026 to 2029, DEMO; 4503 hands over in December 2027">${o}</svg>`}
  const pos=`${x}|${y}`;if(el._p!==pos){el._p=pos;el.style.left=x+'px';el.style.top=y+'px';el.style.width=W+'px'}
  if(el.hidden)el.hidden=false;B.push({x,y,w:W,h});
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
// ---- the marks (design canvas, Map layers · 01 grammar): anchor on the ground, mast, round head, the minutes dial round it ----
const FLST={on:{R:12,H:36,ar:6},grp:{R:12.5,H:38,ar:6.5},fx:{R:15,H:50,ar:7.5},off:{R:6.2,H:9,ar:4.6}},FLSTP={on:{R:10,H:27,ar:5},grp:{R:10.5,H:29,ar:5.2},fx:{R:12.5,H:37,ar:6.5},off:{R:5.4,H:8,ar:4}};
const flMastH=(Y,S)=>Math.round(Math.max(S.R+6,Math.min(S.H,Y-LW.t-S.R-12)));   // a mast short enough to keep its head in the window
function flPin(){
  const g=flSv('g',{class:'fp'}),p1=flSv('ellipse',{class:'fp1',rx:14,ry:5}),p2=flSv('ellipse',{class:'fp2',rx:22,ry:8}),a=flSv('ellipse',{class:'fa',rx:6,ry:2.3}),d=flSv('circle',{class:'fg',r:1.8}),
    u=flSv('line',{class:'fu',x1:0,y1:-1,x2:0,y2:-24}),s=flSv('line',{class:'fs',x1:0,y1:-2,x2:0,y2:-24}),h=flSv('g',{class:'fh'}),
    t=flSv('circle',{class:'ft',r:17}),dl=flSv('path',{class:'fd'}),tk=flSv('path',{class:'fk'}),o=flSv('circle',{class:'fo',r:12.5}),
    b=flSv('circle',{class:'fb',r:12}),r=flSv('circle',{class:'fr',r:9.4}),i=flSv('g',{class:'fi'}),
    q1=flSv('circle',{class:'fq1',r:12.5}),q2=flSv('circle',{class:'fq2',r:12.5}),c=flSv('g',{class:'fc'}),cr=flSv('rect',{height:15,rx:7.5}),ct=flSv('text',{});
  c.append(cr,ct);h.append(q1,q2,t,dl,tk,o,b,r,i,c);g.append(p1,p2,a,d,u,s,h);FL.gp.appendChild(g);
  Object.assign(g,{_p1:p1,_p2:p2,_a:a,_u:u,_s:s,_h:h,_t:t,_dl:dl,_tk:tk,_o:o,_b:b,_r:r,_i:i,_q1:q1,_q2:q2,_c:c,_cr:cr,_ct:ct});FL.pins.push(g);return g;
}
// its shape for a state and a number of minutes (only when they change)
function flPinSet(el,s,st,mn,Hm,cnt,so,ox=0){
  const Z=(isPhone()?FLSTP:FLST)[st],R=Z.R,H=Hm||Z.H,dial=(st==='on'||st==='fx')&&mn!=null,sc=st==='off'?R/11:R/12*.98;
  el.setAttribute('class','fp '+st+(so?' so':''));
  // a group: two plates behind the head, the count on a pill (Map layers · 02 groups)
  const gp=st==='grp';for(const e of [el._q1,el._q2,el._c])e.style.display=gp?'':'none';
  if(gp){el._q1.setAttribute('r',R);el._q2.setAttribute('r',R);el._q1.setAttribute('transform','translate(9.5,-9.5)');el._q2.setAttribute('transform','translate(5,-5)');
    const t=String(cnt),cw=10+t.length*7,x=R*.45,y=R*.25;el._cr.setAttribute('x',x.toFixed(1));el._cr.setAttribute('y',y.toFixed(1));el._cr.setAttribute('width',cw);
    el._ct.setAttribute('x',(x+cw/2).toFixed(1));el._ct.setAttribute('y',(y+11.2).toFixed(1));el._ct.textContent=t}el.style.setProperty('--pc',FLK[s.k][1]);el.style.setProperty('--pb',FLKB[s.k]);
  el._i.innerHTML=flGlyph(s.k,s.p.n);el._i.setAttribute('transform',`translate(${(-8*sc).toFixed(2)},${(-8*sc).toFixed(2)}) scale(${sc.toFixed(3)})`);
  el._h.setAttribute('transform',`translate(${ox.toFixed(1)},${-H})`);el._b.setAttribute('r',R);el._o.setAttribute('r',R+.5);el._r.setAttribute('r',(R-2.6).toFixed(1));
  for(const e of [el._t,el._dl,el._tk])e.style.display=dial?'':'none';
  if(dial){el._t.setAttribute('r',R+5);el._dl.setAttribute('d',flArc(0,0,R+5,0,360*Math.min(mn,15)/15));
    el._tk.setAttribute('d',[120,240,360].map(a=>{const p=flPol(a,R+7.2),q=flPol(a,R+10);return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`}).join(''))}
  const ml=Math.hypot(ox,H)||1,ux=ox/ml,uy=-H/ml,m1=Math.max(0,ml-R),m2=Math.max(0,ml-R-(dial?7:1));
  el._s.setAttribute('y1',st==='off'?0:(uy*2).toFixed(1));el._s.setAttribute('x1',(ux*2).toFixed(1));el._s.setAttribute('x2',(ux*m2).toFixed(1));el._s.setAttribute('y2',(uy*m2).toFixed(1));
  el._u.setAttribute('x2',(ux*m1).toFixed(1));el._u.setAttribute('y2',(uy*m1).toFixed(1));el._ar=Z.ar;el._f=-1;
  el._p1.style.display=el._p2.style.display=st==='fx'?'':'none';
}
function flSet(o,d,t,cls,x,y){o.u.setAttribute('d',d);o.t.setAttribute('d',d);o.t.setAttribute('class',cls);
  if(t){o.x.setAttribute('x',x.toFixed(1));o.x.setAttribute('y',y.toFixed(1))}if(o.x.textContent!==t)o.x.textContent=t}
// a ring's bezel: a tick each minute on the ground, a long one each five
function flTicks(C,H,r,mins){
  let a1='',a2='';
  for(let i=0;i<mins;i++){const a=i/mins*2*Math.PI,mj=i%5===0,sn=Math.sin(a),cs=Math.cos(a),
    p=prj(C,[H[0]+r*sn,H[1]+r*cs,0]),q=prj(C,[H[0]+r*1.02*sn,H[1]+r*1.02*cs,0]);
    if(!p.front||!q.front||Math.abs(p.X)>3e4||Math.abs(q.X)>3e4)continue;
    let dx=q.X-p.X,dy=q.Y-p.Y;const l=Math.hypot(dx,dy);if(l<.05)continue;dx/=l;dy/=l;
    const L=mj?7:3.6,sg=`M${(p.X-dx*1.5).toFixed(1)} ${(p.Y-dy*1.5).toFixed(1)}L${(p.X+dx*L).toFixed(1)} ${(p.Y+dy*L).toFixed(1)}`;if(mj)a2+=sg;else a1+=sg}
  return [a1,a2];
}
function flRing(o,c,label,cls='flr',tk,dr,B){
  flSet(o,c?c.d:'','',cls,0,0);o.k1.setAttribute('d',tk?tk[0]:'');o.k2.setAttribute('d',tk?tk[1]:'');
  const k=dr?' dr':'';o.k1.setAttribute('class','flk1'+k);o.k2.setAttribute('class','flk2'+k);o.u.setAttribute('class','flu'+(dr?' d':''));
  const w=label?label.length*6.84+16:0,at=c&&label?(c.cand.filter((p,i)=>i%3===0).slice(0,16).find(p=>!B||flFree({x:p[0]-w/2,y:p[1]+7,w,h:17},B))):null;
  if(at){const x=at[0],y=at[1]+7;if(B)B.push({x:x-w/2,y,w,h:17});
    o.pr.setAttribute('class','flrp'+k);o.pr.setAttribute('x',(x-w/2).toFixed(1));o.pr.setAttribute('y',y.toFixed(1));o.pr.setAttribute('width',w.toFixed(1));o.pr.style.display='';
    o.x.setAttribute('class','flrt flplt'+k);o.x.setAttribute('x',x.toFixed(1));o.x.setAttribute('y',(y+12.2).toFixed(1));if(o.x.textContent!==label)o.x.textContent=label}
  else{o.pr.style.display='none';if(o.x.textContent)o.x.textContent=''}
}
// a measured route: on foot a dotted chain with a tick each 100 m, by car a dash with chevrons; its minutes on a badge
function flRoute(o,C,H,f,ph,B){
  if(!f){flSet(o,'','','flro',0,0);o.c.setAttribute('d','');o.b.style.display='none';return}
  const D=[f.p.x,f.p.y],l=flLine(C,H,D),mn=f.mn||(f.dr?xmDrive(f.p.d):xmWalk(f.p.d)),dx=D[0]-H[0],dy=D[1]-H[1],L=Math.hypot(dx,dy)||1;
  flSet(o,l.d,'',(f.dr?'flro d':'flro w')+(f.sel?' sel':''),0,0);o.u.setAttribute('class','flu'+(f.dr?' d':'')+(f.sel?' sel':''));
  const SC=[];for(let k=0;k<=24;k++){const q=prj(C,[H[0]+dx*k/24,H[1]+dy*k/24,0]);if(q.front&&Math.abs(q.X)<3e4)SC.push([q.X,q.Y])}
  let c='';
  if(!f.dr)for(const [x,y,a] of flAlong(SC,26,13).slice(1,-1)){const nx=-Math.sin(a)*3.6,ny=Math.cos(a)*3.6;c+=`M${(x-nx).toFixed(1)} ${(y-ny).toFixed(1)}L${(x+nx).toFixed(1)} ${(y+ny).toFixed(1)}`}
  else for(const [x,y,a] of flAlong(SC,64,40)){const ca=Math.cos(a),sa=Math.sin(a);c+=`M${(x-4.5*ca+4*sa).toFixed(1)} ${(y-4.5*sa-4*ca).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}L${(x-4.5*ca-4*sa).toFixed(1)} ${(y-4.5*sa+4*ca).toFixed(1)}`}
  o.c.setAttribute('d',c);o.c.setAttribute('class',f.dr?'flcv':'flwt');
  if(ph){o.b.style.display='none';return}
  const key=mn+'|'+f.dr;if(o.b._k!==key){o.b._k=key;o.b.setAttribute('class','flrb'+(f.dr?' d':''));o.b._g.innerHTML=f.dr?FLGC:FLGW;o.b._n.textContent=mn;o.b._u.innerHTML=`<tspan class="m">MIN</tspan> ${f.dr?'BY CAR':'ON FOOT'}`;
    const w=30+String(mn).length*8+(f.dr?10:11)*6.1+10;o.b._w=w;o.b._r.setAttribute('width',w.toFixed(1));o.b._r.setAttribute('x',(-w/2).toFixed(1));
    o.b._g.setAttribute('transform',`translate(${(-w/2+8).toFixed(1)},-7.5) scale(.95)`);o.b._n.setAttribute('x',(-w/2+27).toFixed(1));o.b._u.setAttribute('x',(-w/2+30+String(mn).length*8).toFixed(1))}
  // the badge: the first free spot along the line, or a little to either side of it; a route the buyer asked for also tries
  // further out and round the place's own spot. Never over another label: with no room it stays off (the card has the minutes)
  const w=o.b._w,put=(X,Y)=>{const b={x:X-w/2,y:Y-13,w,h:26};if(b.x<LW.l+6||b.x+w>LW.r-6||b.y<LW.t+6||b.y+26>LW.b-6||!flFree(b,B))return false;
    o.b.setAttribute('transform',`translate(${X.toFixed(1)},${Y.toFixed(1)})`);o.b.style.display='';B.push(b);return true};
  for(const t of [.5,.38,.62,.28,.72,.2,.8,.12,.88]){const q=prj(C,[H[0]+dx*t,H[1]+dy*t,0]),q2=prj(C,[H[0]+dx*(t+.02),H[1]+dy*(t+.02),0]);if(!q.front||!q2.front)continue;
    let nx=q.Y-q2.Y,ny=q2.X-q.X;const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=nl;
    for(const s of f.sel?[0,22,-22,44,-44]:[0,22,-22])if(put(q.X+nx*s,q.Y+ny*s))return}
  if(f.sel){const q=prj(C,[D[0],D[1],0]);if(q.front)for(const [ax,ay] of [[0,1.3],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]])if(put(q.X+ax*(w/2+14),q.Y+ay*28))return}
  o.b.style.display='none';
}
// Access: the walk to the Blue Line's nearest station, in its minutes along the streets
function flStRt(H){const s=v2FestP(),r=v2MetroRows().find(x=>x[0]==='Dubai Festival City')||V2MT0[0];if(!s)return null;
  return {p:{x:s[0],y:s[1],d:Math.hypot(s[0]-H[0],s[1]-H[1])},dr:false,mn:r[3]?Math.max(1,Math.round(r[3]/80)):0}}
// Light & air and Home: sight lines from 4503's glass on level 45 to what lies within 60° of it (the home score's view), the strong ones heavier
function flDrawVw(C,P){
  let n=0;const u=PI.unit,E=P.view&&u?prj(C,u.p):null;
  if(E&&E.front&&Math.abs(E.X)<3e4){const fs=V2FAC['03'];
    for(const [id,w] of V2VW){const q=PI[id];if(!q||q.b==null||!fs.some(f=>Math.abs(rel(q.b-f))<60))continue;const T=prj(C,q.p);if(!T.front||Math.abs(T.X)>3e4)continue;
      const el=FL.vwp[n]||flPool(FL.gv,FL.vwp,()=>flSv('path',{}));n++;el.setAttribute('d',`M${E.X.toFixed(1)} ${E.Y.toFixed(1)}L${T.X.toFixed(1)} ${T.Y.toFixed(1)}`);
      const k='flvw'+(w>=2?' k':'');if(el._k!==k){el._k=k;el.setAttribute('class',k)}flShowEl(el)}
    if(n){FL.vwe.setAttribute('cx',E.X.toFixed(1));FL.vwe.setAttribute('cy',E.Y.toFixed(1));flShowEl(FL.vwe);if(FL.gv.lastChild!==FL.vwe)FL.gv.appendChild(FL.vwe)}}
  flHide(FL.vwp,n);if(!n&&FL.vwe.style.display!=='none')FL.vwe.style.display='none';
}
// home: gold rings on the ground under 4503, a crosshair round them
function flHomeMark(C,H,fl){
  const q=prj(C,[H[0],H[1],0]);
  if(!q.front||!inLW(q.X,q.Y,0)){FL.hm.forEach(e=>e.style.display='none');return}
  [10,19,30].forEach((r,i)=>{const e=FL.hm[i];e.setAttribute('cx',q.X.toFixed(1));e.setAttribute('cy',q.Y.toFixed(1));e.setAttribute('rx',r);e.setAttribute('ry',(r*fl).toFixed(1));e.style.display=''});
  const t=FL.hm[3],X=q.X,Y=q.Y;t.setAttribute('d',`M${(X-41).toFixed(1)} ${Y.toFixed(1)}h7M${(X+34).toFixed(1)} ${Y.toFixed(1)}h7M${X.toFixed(1)} ${(Y+33.5*fl).toFixed(1)}v${(9.5*fl).toFixed(1)}`);t.style.display='';
}
// every render (app.js render() calls it after the rings, the callouts and the boxes)
function flDraw(C,j){
  if(!FLREADY||!FL.g)return;
  const P=flShow(j)&&flPlan(),F=P&&flSel(P);
  if(FL.tap&&(!flOn()||(j!==FL.tapJ&&!XF.C)))flClose();
  if(!F){if(FL.g.style.display!=='none')FL.g.style.display='none';flBnSites(null);flDrawWave(null);flDrawGv(null,null,null);return}
  FL.g.style.display='';flBnSites(P);
  // the buyer's priorities breathe once as they light (layer style): only when the set of lit kinds changes, not as pins move
  {const lk=[...P.lit].sort().join(',');if(lk!==FL.litK){const was=FL.litK;FL.litK=lk;if(was!=null&&lk){FL.g.classList.remove('br');void FL.g.getBoundingClientRect();FL.g.classList.add('br');clearTimeout(FL.brT);FL.brT=setTimeout(()=>FL.g.classList.remove('br'),1400)}}}
  // one list of taken boxes for every label on the map (Map layers · 02 rules): the story's boxes and the lens's own tags are in it already
  const B=[...(V2.taken||V2.box||[]),...(typeof MT!=='undefined'&&MT.box&&document.body.classList.contains('xr2')?MT.box:[]),...(CONBOX?[CONBOX]:[])],city=j===0&&!XF.C,ph=isPhone(),SP=ph?FLSTP:FLST,H=flHome();
  // the camera's flattening of the ground, for the anchors, home's rings and the price dots (a 12 m circle round home, projected)
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let a=0;a<8;a++){const q=prj(C,[H[0]+12*Math.cos(a*Math.PI/4),H[1]+12*Math.sin(a*Math.PI/4),0]);if(q.front){x0=Math.min(x0,q.X);x1=Math.max(x1,q.X);y0=Math.min(y0,q.Y);y1=Math.max(y1,q.Y)}}
  const fl=x1>x0?Math.round(Math.min(1,Math.max(.2,(y1-y0)/(x1-x0)))*20)/20:.38;
  const box=(q,Hm,e)=>({x:q.X-e,y:q.Y-Hm-e,w:2*e,h:2*e});
  // the story's places first: their heads are kept before anything else is placed
  const fx=new Set(F.focus.filter(f=>f.p).map(f=>f.p)),vis=[],I=[];
  if(!city){for(const s of F.sel){const q=prj(C,[s.p.x,s.p.y,0]);if(q.front&&inLW(q.X,q.Y,6))vis.push({s,q,f:fx.has(s.p)})}
    for(const v of vis)if(v.f){const Z=SP.fx;v.st='fx';v.H=flMastH(v.q.Y,Z);I.push(v);B.push(box(v.q,v.H,Z.R+6))}}
  // then the yield gauges (they stand on their spot), the value layer (its tags can move), the Blue Line, supply tags
  flDrawWave(P,B);flDrawGv(C,P,B);flDrawYd(C,P,B,fl);flDrawPx(C,P,B,fl,j);flDrawTw(C,P,B,j);flDrawFw(C,P,B,j);flDrawCs(C,P,B,j);flDrawBl(C,P,B,fl);flDrawSu(C,P,B,fl);flDrawVw(C,P);
  if(city){FL.rg.forEach(o=>flRing(o,null));FL.ro.forEach(o=>flRoute(o));flHide(FL.pins,0);for(const e of FL.hm)e.style.display='none';return}
  flHomeMark(C,H,fl);
  // lit places, kind by kind in the buyer's order, nearest first; the same kind within 48 px on screen is one head with a count;
  // a head with no room comes down its mast, and with still none steps out (its anchor stays on the ground)
  const near=(u,v)=>Math.hypot(u.q.X-v.q.X,u.q.Y-v.q.Y)<48,fv=vis.filter(v=>v.f),ko=P.order.filter(k=>typeof k==='number');
  // a group fanned out from its card: its places' heads on an arc round their spot, left to right, each on a leader to its own anchor
  // (up when there is room under the top cards, else down); they are placed before the other lit heads
  const fm=FL.fan?vis.filter(v=>!v.f&&v.s.on&&FL.fan.set.has(v.s.p)).sort((u,v)=>u.q.X-v.q.X):[];
  if(fm.length){const n=fm.length,Z=SP.on,cx=fm.reduce((a,v)=>a+v.q.X,0)/n,cy=fm.reduce((a,v)=>a+v.q.Y,0)/n,sp=n<2?0:n<3?100:n<5?140:180,
      da=n<2?1:sp/(n-1)*Math.PI/180,r=Math.max(Z.H,(2*Z.R+10)/da),up=cy-r-Z.R-6>LW.t;
    fm.forEach((v,i)=>{const a=(up?270-sp/2+i*(n<2?0:sp/(n-1)):90+sp/2-i*(n<2?0:sp/(n-1)))*Math.PI/180,hx=cx+r*Math.cos(a),hy=cy+r*Math.sin(a),e=Z.R+6;
      B.push({x:hx-e,y:hy-e,w:2*e,h:2*e});const H=v.q.Y-hy;I.push({...v,st:'on',H:Math.abs(H)<1?1:H,ox:hx-v.q.X,fan:1})})}
  for(const k of [...ko,...[0,1,2,3,4,5].filter(k=>!ko.includes(k))]){
    const L=vis.filter(v=>!v.f&&v.s.on&&v.s.k===k&&!fv.some(f=>f.s.k===k&&near(f,v))).sort((u,v)=>u.s.p.d-v.s.p.d),used=new Set();
    const fan=u=>!!FL.fan&&FL.fan.set.has(u.s.p);
    for(const v of L){if(used.has(v)||fan(v))continue;const m=L.filter(u=>!used.has(u)&&!fan(u)&&near(u,v));m.forEach(u=>used.add(u));
      const st=m.length>1?'grp':'on',Z=SP[st],e=Z.R+(st==='grp'?9:6),Hf=flMastH(v.q.Y-(st==='grp'?10:0),Z),Hs=Math.min(Hf,Z.R+6);let Hm=null;
      for(const h of Hf>Hs?[Hf,Hs]:[Hf]){const b=box(v.q,h,e);if(flFree(b,B)){Hm=h;B.push(b);break}}
      I.push({...v,st,n:m.length,mem:m.map(u=>u.s),H:Hm??Hs,so:Hm==null})}}
  // reach: the rings' labels and the routes' badges, each at the first free spot along its line (they can move, the heads can't)
  const rs=[...(P.walk?FLW.map((r,i)=>[r,i===2?'15 MIN ON FOOT':ph?'':(i?'10':'5')+' MIN','flr r'+i,[5,10,15][i]]):[]),...(P.drive?[[FLD,ph?'':'10 MIN BY CAR','flr dr',10]]:[])];
  FL.rg.forEach((o,i)=>{const r=rs[i];if(!r)return flRing(o,null);const c=flCircle(C,H,r[0],r[1]?(r[1].length*6.84+16)/2:0),dr=r[2].includes('dr');
    if(c.flat)return flRing(o,null);flRing(o,c,r[1],r[2],flTicks(C,H,r[0],r[3]),dr,B)});
  const fw=P.walk&&F.focus.find(f=>f.p&&!f.dr),fd=P.drive&&F.focus.find(f=>f.p&&f.dr),sr=!fw&&P.lens==='access'&&P.walk?flStRt(H):null,rt=FL.rtTo?[{p:FL.rtTo.p,dr:FL.rtTo.dr,sel:1}]:[sr||fw,fd].filter(Boolean);
  FL.ro.forEach((o,i)=>flRoute(o,C,H,rt[i],ph,B));
  // faint places last, only where there is room
  for(const v of vis)if(!v.f&&!v.s.on){const Z=SP.off,b=box(v.q,Z.H,Z.R+3);if(!flFree(b,B))continue;B.push(b);I.push({...v,st:'off',H:Z.H})}
  // drawn far to near, the story's on top
  I.sort((u,v)=>(u.st==='fx')-(v.st==='fx')||u.q.Y-v.q.Y);let n=0;
  for(const v of I){const s=v.s,q=v.q,st=v.st,el=FL.pins[n]||flPin();n++;
    const mn=st==='on'||st==='fx'?(s.dr?xmDrive(s.p.d):xmWalk(s.p.d)):null,ox=v.ox||0,k=[s.k,st,mn,s.k===1&&/hospital/i.test(s.p.n||''),ph,v.H.toFixed(1),v.n||0,!!v.so,ox.toFixed(1)].join('|');
    if(el._k!==k){el._k=k;flPinSet(el,s,st,mn,v.H,v.n,v.so,ox)}
    if(el._f!==fl){el._f=fl;el._a.setAttribute('ry',(el._ar*fl).toFixed(2));el._p1.setAttribute('ry',(14*fl).toFixed(2));el._p2.setAttribute('ry',(22*fl).toFixed(2))}
    el.setAttribute('transform',`translate(${q.X.toFixed(1)},${q.Y.toFixed(1)})`);if(el.style.display)el.style.display='';
    // its card: a place, or the group's places
    const fi=F.focus.findIndex(f=>f.p===s.p),nm=s.p.n||'Unnamed '+FLK[s.k][0].toLowerCase();
    if(st==='grp'){flTapAttr(el,{t:'group',k:s.k,mem:v.mem},`${v.n} ${FLN[s.k].toLowerCase()} together: open the list`);el.classList.toggle('tap',!!FL.tap&&FL.tap.t==='group'&&FL.tap.mem.includes(s))}
    else{flTapAttr(el,{t:'place',p:s.p,k:s.k,dr:s.dr,fi:fi<0?null:fi,m:fi<0?null:'v2sc_life'},`${FLK[s.k][0]}: ${nm}`);el.classList.toggle('tap',flTapIs(FL.tap,'place',s.p)||(!!v.fan&&!!FL.tap&&FL.tap.t==='group'))}
  }
  for(let i=n;i<FL.pins.length;i++)if(FL.pins[i].style.display!=='none')FL.pins[i].style.display='none';
}

// ---- tap cards (design canvas, Map layers · 09): tap a mark and its card opens at the top of the right column: the kind and the name,
// one big number, the facts a buyer asks next, then what to do. Real data where we have it; what we don't have says where it will come from ----
const flKv=(l,v,o={})=>`<div class="fkv"><span>${l}</span><b${o.col?` style="color:${o.col}"`:''}${o.add?' class="add"':''}>${v}${o.demo?' <em class="v2demo">DEMO</em>':''}</b></div>`;
const flAdd=(l,src)=>flKv(l,`to add · ${src}`,{add:1});
const flBig=(v,u,sub,col)=>`<div class="fbig"><b style="color:${col}">${v}</b><span>${u}</span></div>${sub?`<p class="fbs">${sub}</p>`:''}`;
const flBtn=(lab,act,pri)=>`<button type="button" class="fbt${pri?' p':''}" data-flact="${act}">${lab}</button>`;
const flMbar=(mn,c)=>`<i class="fmb" aria-hidden="true" style="--fc:${c}"><i style="width:${(Math.min(15,mn)*16).toFixed(0)}px"></i></i>`;
const flNote=t=>`<p class="fnt">${t}</p>`;
const FLMIN='Minutes from the lens: straight line × 1.3 at 80 m a minute on foot, × 1.4 at 27 km/h by car.';
// the mark itself, small, at the card's corner
function flGlyphHead(k,mn,n,hosp){
  const c=FLK[k][1],g=k===1&&hosp?FLGH:FLG[k];
  return `<svg width="42" height="48" viewBox="0 0 42 48" aria-hidden="true" style="--pc:${c}"><ellipse cx="21" cy="44" rx="6" ry="2.2" fill="none" stroke="${c}" stroke-opacity=".8"></ellipse><line x1="21" y1="43" x2="21" y2="${n?33:38}" stroke="${c}" stroke-width="1.2"></line>`+
    (n?`<circle cx="30" cy="11" r="11" fill="#0a1626" stroke="${c}" stroke-opacity=".35"></circle><circle cx="26" cy="15" r="11" fill="#0a1626" stroke="${c}" stroke-opacity=".6"></circle>`:'')+
    (mn!=null?`<circle cx="21" cy="20" r="16" fill="none" stroke="${c}" stroke-opacity=".22" stroke-width="1"></circle><path d="${flArc(21,20,16,0,360*Math.min(mn,15)/15)}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"></path>`:'')+
    `<circle cx="21" cy="20" r="11" fill="#0a1626" stroke="${c}" stroke-width="1.5"></circle><g transform="translate(12.4,11.4) scale(1.08)" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${g}</g>`+
    (n?`<rect x="27" y="23" width="${10+String(n).length*7}" height="15" rx="7.5" fill="${c}" stroke="#0a1626" stroke-width="1.4"></rect><text x="${32+String(n).length*3.5}" y="34.2" text-anchor="middle" fill="#0a1626" style="font:700 11px Rajdhani,sans-serif">${n}</text>`:'')+`</svg>`;
}
function flGlyphField(cls){const c=cls==='ref'?'#E9DCC6':FLVC[cls][0];let d='';for(let y=8;y<40;y+=6)for(let x=6;x<40;x+=6)d+=`<circle cx="${x}" cy="${y}" r="${cls==='c2'?1:cls==='c1'?1.3:cls==='n'?1.5:cls==='w1'?1.9:2.3}"></circle>`;
  return `<svg width="42" height="48" viewBox="0 0 42 48" aria-hidden="true"><clipPath id="fgc"><path d="M4 30 14 10 32 7 39 25 24 41z"></path></clipPath><path d="M4 30 14 10 32 7 39 25 24 41z" fill="${c}" fill-opacity=".08" stroke="${c}" stroke-width="1.2"></path><g clip-path="url(#fgc)" fill="${c}">${d}</g></svg>`}
function flGlyphGauge(yv){const c=yv>=FLYREF?'#FB923C':'#A2B0C2',a=-135+270*FLYREF/10,p0=flPol(a,11),p1=flPol(a,18);
  return `<svg width="42" height="48" viewBox="0 0 42 48" aria-hidden="true"><line x1="21" y1="44" x2="21" y2="34" stroke="${c}" stroke-width="1.2"></line><circle cx="21" cy="20" r="11" fill="#0a1626" stroke="${c}" stroke-opacity=".5"></circle>`+
    `<path d="${flArc(21,20,15,-135,135)}" fill="none" stroke="${c}" stroke-opacity=".22" stroke-width="2.6"></path><path d="${flArc(21,20,15,-135,-135+270*Math.min(yv/10,1))}" fill="none" stroke="${c}" stroke-width="2.6"></path>`+
    `<line x1="${(21+p0[0]).toFixed(1)}" y1="${(20+p0[1]).toFixed(1)}" x2="${(21+p1[0]).toFixed(1)}" y2="${(20+p1[1]).toFixed(1)}" stroke="#60a5fa" stroke-width="1.8"></line><text x="21" y="24" text-anchor="middle" fill="#eef3fa" style="font:700 11px Rajdhani,sans-serif">${yv.toFixed(1)}</text></svg>`}
function flGlyphStation(open,o){const c=open?'#3b6bd8':'#6f9cf0';
  return `<svg width="42" height="48" viewBox="0 0 42 48" aria-hidden="true"><path d="M1 34 41 18" stroke="${c}" stroke-width="2.2" stroke-dasharray="${open?'none':'7 4'}" fill="none"></path>`+
    (o!=null?`<polygon transform="translate(21,26)" points="${flHex(15.5)}" fill="#0a1626" stroke="${MTH[o]}" stroke-width="2.2"></polygon>`:'')+
    `<polygon transform="translate(21,26)" points="${flHex(11)}" fill="${open?'#3b6bd8':'#0a1626'}" stroke="${open?'#a9c3ff':c}" stroke-width="2.2"></polygon><g transform="translate(15.7,20.7) scale(.66)" fill="none" stroke="${open?'#fff':c}" stroke-width="1.6" stroke-linecap="round"><rect x="3.6" y="2.6" width="8.8" height="8.8" rx="2"></rect><path d="M3.6 7.1h8.8M5.6 13.6l1-2.2M10.4 13.6l-1-2.2"></path></g></svg>`}
function flGlyphSite(yr){const c=FLYC[yr];
  return `<svg width="42" height="48" viewBox="0 0 42 48" aria-hidden="true"><ellipse cx="21" cy="44" rx="13" ry="3" fill="none" stroke="${c}" stroke-opacity=".5"></ellipse><line x1="21" y1="43" x2="21" y2="32" stroke="${c}" stroke-width="1.2"></line><rect x="9" y="8" width="24" height="24" rx="2.5" fill="#0a1626" stroke="${c}" stroke-width="1.7"></rect>`+
    `<g transform="translate(13.8,12.8) scale(.9)" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 14V2.6h6V14M5 5.6h6M5 8.6h6M5 11.6h6M3 14h10"></path></g></svg>`}
function flShell(col,kind,name,glyph,key,body,foot){
  return `<div class="fct">${glyph}<div class="fcn"><p class="fck" style="color:${col}">${kind}</p><h3>${esc(name)}</h3></div><button type="button" class="fcx" data-flact="close" aria-label="Close the card">×</button></div>`+
    `<div class="fcy">${key}</div>${body?`<div class="fcb">${body}</div>`:''}<div class="fcf">${foot}</div>`;
}
function flCardHTML(d){
  const P=flPlan();
  if(d.t==='place'){const p=d.p,k=d.k,hosp=k===1&&/hospital/i.test(p.n||''),dr=d.dr,mn=dr?xmDrive(p.d):xmWalk(p.d),c=FLK[k][1],kind=(hosp?'Hospital':FLK[k][0]).toUpperCase()+(d.fi!=null?` · THE STORY’S POINT ${d.fi+1}`:'');
    const other=dr?`${xmWalk(p.d)} min on foot`:P&&P.drive?`${xmDrive(p.d)} min by car`:'';
    const key=flBig(mn,dr?'MIN BY CAR':'MIN ON FOOT',`${fmD(p.d)} from 4503${other?' · '+other:''}`,c)+flMbar(mn,c);
    const R=k===0?[3000,'Schools in 3 km']:k===1?[3000,'Hospitals and clinics in 3 km']:[1500,`${FLN[k]} in 1.5 km`];
    const body=flKv(R[1],fmI((flCount()||[])[k]||0))+(k===0?flAdd('Curriculum, fees, rating','KHDA'):k===1?flAdd('Emergency, insurers','DHA'):k===2?flAdd('Size, shade at 4 pm','OSM area, sun model'):k===3?flAdd('Opening hours','OpenStreetMap'):'');
    const foot=`<div class="fbr">${flBtn(d.rt?'ROUTE SHOWN':'ROUTE HERE','route',1)}${d.m?`<button type="button" class="fbt" data-m="${d.m}">HOW IT’S WORKED OUT</button>`:''}</div>`+flNote('Name and place: OpenStreetMap. '+FLMIN);
    return flShell(c,kind,p.n||`Unnamed ${FLK[k][0].toLowerCase()}`,flGlyphHead(k,mn,0,hosp),key,body,foot)}
  if(d.t==='group'){const k=d.k,c=FLK[k][1],M=d.mem.slice().sort((a,b)=>a.p.d-b.p.d);
    const list=M.map((u,i)=>{const dr=u.dr,mn=dr?xmDrive(u.p.d):xmWalk(u.p.d);return `<button type="button" class="fgi" data-flact="mem:${i}"><span>${esc(u.p.n||'Unnamed '+FLK[k][0].toLowerCase())}</span><b>${mn} min${dr?' by car':''}</b></button>`}).join('');
    return flShell(c,`GROUP · ${M.length} ${FLN[k].toUpperCase()} TOGETHER`,`${FLN[k]} in one spot`,flGlyphHead(k,null,M.length),`<p class="fbs">Nearest first. Too close on screen to show apart; fan them out or zoom in.</p>`,list,
      `<div class="fbr">${flBtn(d.fan?'FANNED OUT':'FAN OUT ON MAP','fan',1)}</div>`+flNote('Names: OpenStreetMap. '+FLMIN))}
  if(d.t==='dist'){const x=d.x,ref=!!x.isl,cls=ref?'ref':x.cls,c=ref?'#E9DCC6':FLVC[cls][0],R=flRef(),rel=(x.pr-R)/R*100,cv=x.ch(),nm=FLNM[x.n]||x.n;
    const kind=ref?'DISTRICT · THE REFERENCE':cls==='n'?'DISTRICT · ABOUT THE SAME AS CREEK HARBOUR':`DISTRICT · ${FLVC[cls][1].toUpperCase()} THAN CREEK HARBOUR`;
    const bar=ref?'':`<div class="fvb"><span>vs Creek H.</span><i><i style="${rel<0?'right':'left'}:50%;width:${Math.min(50,Math.abs(rel)).toFixed(0)}%;background:${c}"></i><i class="g"></i></i><b style="color:${c}">${rel>0?'+':'−'}${Math.abs(rel).toFixed(0)}%</b></div>`;
    const key=flBig(fmI(x.pr),'AED/FT² · MEDIAN',x.dp?'Price: DEMO':'Ready apartments · Jul–Oct 2026',c)+bar;
    const bl=flBl(),st=bl&&bl.st.slice().sort((a,b)=>Math.hypot(a.x-x.c[0],a.y-x.c[1])-Math.hypot(b.x-x.c[0],b.y-x.c[1]))[0];
    const body=(cv!=null?flKv('Since spring',flPct(cv),{demo:x.dc,col:cv<0?'#ff8a7f':'#4ade80'}):'')+(x.yv!=null?flKv('Gross yield',`${x.yv}%`,{demo:x.yd}):'')+
      (ref?flKv('Resale deals, Q3 2026','294'):'')+(st&&Math.hypot(st.x-x.c[0],st.y-x.c[1])<=3000?flKv('Blue Line',`${esc(st.n)} · ${fmD(Math.hypot(st.x-x.c[0],st.y-x.c[1]))}`):'')+(ref?'':flAdd('Deals, homes for sale','DLD transactions'));
    return flShell(c,kind,nm,flGlyphField(cls),key,body,flNote(ref?'Creek Harbour: DLD median (Area prices), resale data Q3 2026.':x.dp?'Price, change, yield: DEMO, to add from DLD.':'Price: DLD median (Area prices).'+(x.dc?' Change since spring: DEMO.':'')))}
  if(d.t==='gdx')return gdxCard(d.x);
  if(d.t==='cs')return csCard(d.k);
  if(d.t==='gv'){const w=d.x,o=w.o,g=o.g,c='#c4b5fd',has=g.sig.filter(z=>z.v!=null),no=g.sig.filter(z=>z.v==null);
    const body=v2SigX(g,'gravity');
    return flShell(c,`GRAVITY · ${o.rk} OF 22 ON THE ISLAND`,w.n,flGlyphGrav(),flBig(engFmt(g),`/ 10 · CONFIDENCE ${g.conf}%`,gvWhy(o),c),body,
      flNote('Gravity reads where committed money is going before the price moves. Only real signals count: sales speed and money committed ranked among the island\'s 22 projects (January–October 2026 sales), the walk to the new Blue Line station, the handover. The well on the map is as deep as this score.'))}
  if(d.t==='twr'){const x=d.x,c=FLVC[x.cls][0],R=flRef(),rel=(x.pr-R)/R*100,dx=CI.dxb[x.n];
    const kind=x.home?'ISLAND TOWER · 4503’S TOWER':x.cls==='n'?'ISLAND TOWER · ABOUT THE SAME AS CREEK HARBOUR':`ISLAND TOWER · ${FLVC[x.cls][1].toUpperCase()} THAN CREEK HARBOUR`;
    const bar=`<div class="fvb"><span>vs Creek H.</span><i><i style="${rel<0?'right':'left'}:50%;width:${Math.min(50,Math.abs(rel)).toFixed(0)}%;background:${c}"></i><i class="g"></i></i><b style="color:${c}">${rel>=0?'+':'−'}${Math.abs(rel).toFixed(0)}%</b></div>`;
    const fsb=x.b.map(r=>flKv(`${r[0]} bed · ${r[1]} sale${r[1]>1?'s':''}${r[6]?' · few':''}`,`AED ${(r[2]/1e6).toFixed(2)}M · ${fmI(r[3])}/ft²`)).join('')+
      (dx?flKv('Last 12 months · DXB Interact',`${dx[0]} sales · AED ${fmI(dx[2])}/ft²`):'')+flKv('Status',esc(x.st))+flKv('Tallest',`${x.f} floors`);
    if(x.e){const p=x.e.p,gp=(x.fsp-x.pr)/x.pr*100;
      const body=flKv('Recent buyers vs value',`${e2pc(p.cs_recent_paid_vs_fair_pct)} · ${Math.round(p.cs_recent_under_fair_pct||0)}% of ${Math.round(p.cs_recent_sales_6m||0)} paid under`)+
        flKv('Deals in profit',`${Math.round(p.cs_successful_pct||0)}% of ${fmI(p.cs_deals||0)}`)+flKv('Median ROI',`${e2pc(p.cs_median_roi_pct)} · ${p.cs_median_multiple!=null?(+p.cs_median_multiple).toFixed(2)+'×':''}`)+
        x.e.pj.K.filter(k=>k.p.cs_value_now_aed_sqm!=null).map(k=>flKv(esc(k.n),`AED ${fmI(Math.round(k.p.cs_value_now_aed_sqm/10.764))}/ft² · ${Math.round(k.p.cs_value_conf_pct||0)}%`)).join('')+
        flKv('Fact sheet',`AED ${fmI(x.fsp)}/ft² · ${gp>=0?'+':'−'}${Math.abs(gp).toFixed(1)}% · Jan–Oct 2026`)+fsb;
      return flShell(c,kind,x.n,flGlyphTower(c),flBig(fmI(x.pr),'AED/FT² · VALUE TODAY',`Atlas Engine · data to ${eng2Date()} · ${Math.round(p.cs_value_conf_pct||0)}% confidence`,c)+bar,body,
        flNote(`Value today: the Atlas Engine's fair value for ${esc(x.e.k.n)}, from sales to ${eng2Date()}; on Creek Island it lands within 6.4% of the next real sale (median). The ring on the map: deals in profit; the tick under the dot: what recent buyers paid against this value. Second source: the project's fact sheet, January–October 2026 registered sales (newer, one median for the project).`)+
        `<div class="fbr"><a class="fbt" href="${CI.fs+x.fs}" target="_blank" rel="noopener">FACT SHEET</a></div>`)}
    const body=fsb;
    return flShell(c,kind,x.n,flGlyphTower(c),flBig(fmI(x.pr),'AED/FT² · ABOUT',`${x.s} sales · January–October 2026`,c)+bar,body,
      flNote('Registered sales, January–October 2026: the medians in the project’s fact sheet (October 2026). “About” weighs each bedroom’s median by its sales.')+
      `<div class="fbr"><a class="fbt" href="${CI.fs+x.fs}" target="_blank" rel="noopener">FACT SHEET</a></div>`)}
  if(d.t==='yld'){const x=d.x,c=x.yv>=FLYREF?'#FB923C':'#A2B0C2',nm=FLNM[x.n]||x.n;
    if(x.isl){const M=v2Money();
      return flShell(c,'YIELD · CREEK HARBOUR','Creek Harbour, resale',flGlyphGauge(x.yv),flBig(FLYREF.toFixed(2),'% GROSS','Resale · Q3 2026 · 294 deals',c),
        flKv('3-bed rent nearby',`AED ${fmI(M.rent)} a year`)+flKv('Service charge',`AED ${M.sc.toFixed(2)}/ft² a year`)+flKv('4503 at its price',`${M.gross.toFixed(1)}% gross · ${M.net.toFixed(1)}% net`),
        flNote('Gross yield: resale data, Q3 2026. Rents: Creek Crescent, 3 beds. Service charges: fäm Properties (RERA index). Sand tick on every gauge: this 5.56%.'))}
    return flShell(c,`YIELD · ${nm.toUpperCase()}`,nm,flGlyphGauge(x.yv),flBig(x.yv.toFixed(1),'% GROSS','DEMO',c),
      flKv('vs Creek Harbour',`${x.yv>=FLYREF?'+':'−'}${Math.abs(x.yv-FLYREF).toFixed(1)} pts`,{demo:1})+flKv('Price',`AED ${fmI(x.pr)}/ft²`,{demo:x.dp})+flAdd('Rents','Ejari'),
      flNote('DEMO yields, to add from Ejari rents and DLD sales. Creek Harbour’s 5.56% is real.'))}
  if(d.t==='stn'){const s=d.s,open=S.t>=BLUE,days=Math.abs(S.t-NOWT)<.01?daysTo(2029,9,9):Math.max(0,Math.round((BLUE-S.t)*365.25)),fr=Math.max(0,Math.min(1,(S.t-FLBL0)/(BLUE-FLBL0)));
    const H=flHome(),r=v2MetroRows().find(x=>x[0]===s.n),w=r&&r[3]?r[3]:0,dd=Math.hypot(s.x-H[0],s.y-H[1]);
    const key=open?flBig('OPEN','SINCE 9 SEP 2029','Blue Line · RTA','#a9c3ff'):flBig(fmI(days),'DAYS TO OPENING','Opens 9 Sep 2029 · RTA','#a9c3ff')+`<i class="fpg" aria-hidden="true"><i style="width:${(fr*100).toFixed(0)}%"></i></i>`;
    const body=flKv('On foot from 4503',w?`${Math.max(1,Math.round(w/80))} min · ${fmD(w)}`:`${fmD(dd)} straight line`)+flKv('Lines','Blue'+(s.o!=null?` + ${MTN[s.o].split(' ')[0]}`:''))+flAdd('Homes in 800 m','DLD')+flAdd('Prices near new stations','DLD sales');
    return flShell('#a9c3ff',`STATION · BLUE LINE${s.o!=null?' + '+MTN[s.o].split(' ')[0].toUpperCase():''}`,s.n,flGlyphStation(open,s.o),key,body,
      `<div class="fbr">${flBtn(d.rt?'ROUTE SHOWN':'WALK HERE','route',1)}</div>`+flNote('RTA: opening 9 Sep 2029. Walks along OpenStreetMap streets.'))}
  if(d.t==='site'){const s=d.s,done=flDone(s),c=FLYC[s.yr],win=Math.abs(flQt(s.yr,s.q)-FLHQ)<=2;
    return flShell(c,`SUPPLY · ${done?'HANDED OVER':'HANDS OVER'} ${s.yr}`,`Building site · ${fmD(s.d)} from 4503`,flGlyphSite(s.yr),flBig(`Q${s.q} ${s.yr}`,'HANDOVER','Year and quarter: DEMO',FLYT[s.yr]),
      flKv('Units',fmI(s.u),{demo:1})+flKv('Site area',`${fmI(s.a)} m²`)+flKv('With 4503 (Dec 2027 ± 6 months)',win?'yes':'no',{demo:1})+flKv('Sites in that window',fmI(flWin()),{demo:1}),
      flNote('Outline: OpenStreetMap (land use: construction). Units from the site area. DEMO: years, quarters and units, to add from the DLD project register.'))}
  return '';
}
// open, refresh, close; the card sits over the top of the right column (on a phone, under the map)
function flCardEl(){
  if(FL.cd)return FL.cd;const e=document.createElement('section');e.id='flcard';e.setAttribute('aria-live','polite');e.hidden=true;
  const app=document.getElementById('app'),st=document.getElementById('v2st');if(st&&st.parentNode===app)app.insertBefore(e,st);else app.appendChild(e);FL.cd=e;return e;
}
function flOpen(d){FL.tap=d;FL.tapJ=shownL<0?cur:shownL;flCardRender(true);dirty=true}
function flCardRender(focus){
  const e=flCardEl(),d=FL.tap,R=document.getElementById('v2R');if(!d){if(!e.hidden){e.hidden=true;e.innerHTML=''}if(R&&R.style.paddingTop)R.style.paddingTop='';return}
  d.rt=!!(FL.rtTo&&FL.rtTo.d===d);d.fan=!!(FL.fan&&FL.fan.d===d);
  const h=flCardHTML(d);if(!h){flClose();return}
  e.innerHTML=h;e.setAttribute('aria-label',(e.querySelector('h3')||{}).textContent||'Card');e.hidden=false;
  if(R){if(isPhone())R.style.paddingTop='';else{R.style.paddingTop=(e.offsetHeight+12)+'px';if(focus)R.scrollTop=0}}
  if(focus){const x=e.querySelector('.fcx');if(x)x.focus({preventScroll:true});if(isPhone())e.scrollIntoView({block:'nearest',behavior:'smooth'})}
}
function flClose(){const had=!!FL.tap;FL.tap=null;FL.rtTo=null;FL.fan=null;flCardRender();if(had)dirty=true}
const flTapIs=(d,t,o)=>!!d&&d.t===t&&(d.p===o||d.x===o||d.s===o);
// what each story point opens
function flStoryCard(i){
  const P=flPlan(),F=P&&flSel(P),f=F&&F.focus[i];if(!f)return null;const L=flPx()||[];
  if(f.p)return {t:'place',p:f.p,k:f.k,dr:f.dr,fi:i,m:'v2sc_life'};
  if(f.x&&/^gx/.test(f.x)){const k=f.x,c=gdxStory(k);if(c&&c.gdx){gvFocus(c.gdx);return {t:'gdx',x:c.gdx}}gvPend(()=>{const q=gdxStory(k);return q&&q.gdx});return null}
  if(f.px||f.yl){const x=L.find(x=>x.isl);return x?{t:f.px?'dist':'yld',x}:null}
  if(f.m){const B=flBl(),s=B&&(B.st.find(s=>s.n==='Dubai Festival City')||B.st[0]);return s?{t:'stn',s}:null}
  if(f.sw){const W=flWave();return W?{t:'site',s:W.s}:null}
  return null;
}
document.addEventListener('click',e=>{
  if(!FLREADY||!e.target.closest)return;const T=e.target;
  const a=T.closest('#flcard [data-flact]');
  if(a){const v=a.dataset.flact,d=FL.tap;
    if(v==='close')flClose();
    else if(v==='route'&&d){if(FL.rtTo&&FL.rtTo.d===d)FL.rtTo=null;else{const p=d.p||{x:d.s.x,y:d.s.y,d:Math.hypot(d.s.x-flHome()[0],d.s.y-flHome()[1]),n:d.s.n};FL.rtTo={d,p,dr:d.t==='place'?!!d.dr:false}}flCardRender();dirty=true}
    else if(v==='fan'&&d){FL.fan=FL.fan&&FL.fan.d===d?null:{d,set:new Set(d.mem.map(u=>u.p))};flCardRender();dirty=true}
    else if(v.startsWith('mem:')&&d){const u=d.mem.slice().sort((a,b)=>a.p.d-b.p.d)[+v.slice(4)];if(u)flOpen({t:'place',p:u.p,k:u.k,dr:u.dr})}
    return}
  const c=T.closest('[data-flcard]');if(c){const d=flStoryCard(+c.dataset.flcard);if(d){e.stopPropagation();flOpen(d)}return}
  const m=T.closest('#gflt .fp,#gflt .flvt,#gflt .flyg,#gflt .flbs,#gflt .flsg,#gflt .flci,#gflt .flgw,#gflt .flcs');if(m&&m._d)flOpen(m._d);
},true);
// (capture: Esc closes the card first, before it would also take the free camera back to the stop; the menus' Esc runs before this)
addEventListener('keydown',e=>{
  if(!FLREADY)return;
  if(e.key==='Escape'&&FL.tap&&!e.defaultPrevented&&!(e.target.closest&&e.target.closest('input,textarea,select'))&&roadEl.hidden){e.preventDefault();e.stopImmediatePropagation();flClose();return}
  if((e.key==='Enter'||e.key===' ')&&e.target.closest){const m=e.target.closest('#gflt .fp,#gflt .flvt,#gflt .flyg,#gflt .flbs,#gflt .flsg,#gflt .flci,#gflt .flgw,[data-flcard]');
    if(m){e.preventDefault();if(m.dataset&&m.dataset.flcard!=null){const d=flStoryCard(+m.dataset.flcard);if(d)flOpen(d)}else if(m._d)flOpen(m._d)}}
},true);
// a mark's handle for the card and the keyboard
function flTapAttr(el,d,label){el._d=d;if(!el._ta){el._ta=1;el.setAttribute('role','button');el.setAttribute('tabindex','0')}if(el._al!==label){el._al=label;el.setAttribute('aria-label',label)}}

// ---- "On the map": the buyer's answers on top, one switch per layer, the story's three points (top of the left column) ----
const FLRI='<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><ellipse class="w" cx="12" cy="12" rx="10.5" ry="6"></ellipse><ellipse class="w" cx="12" cy="12" rx="5" ry="2.8"></ellipse></svg>';
const FLDI='<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><ellipse class="d" cx="12" cy="12" rx="10.5" ry="6"></ellipse><path class="d2" d="M4 16l6-4 5 1 6-5"></path></svg>';
const FLVI='<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path class="vr" d="M5 17L21 5M5 17L22 12"></path><circle class="ve" cx="5" cy="17" r="2.6"></circle></svg>';
const FLBI='<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path class="b" d="M1 15l22-6"></path><polygon class="bs" points="17.5,12 14.8,16.8 9.3,16.8 6.5,12 9.3,7.2 14.8,7.2"></polygon></svg>';
const flIc=(k,mn)=>`<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" style="--pc:${FLK[k][1]}">${mn!=null?`<circle class="dt" cx="12" cy="12" r="10.8"></circle><path class="da" d="${flArc(12,12,10.8,0,360*Math.min(mn,15)/15)}"></path>`:''}<circle class="o" cx="12" cy="12" r="${mn!=null?7.6:10}"></circle><g class="gl" transform="translate(${mn!=null?6.9:5.2},${mn!=null?6.9:5.2}) scale(${mn!=null?.64:.85})">${FLG[k]}</g></svg>`;
// the key: five swatches of dots, much cheaper to much dearer than Creek Harbour
const flSwatch=k=>{const r={c2:1,c1:1.45,n:1.55,w1:2,w2:2.6}[k],c=FLVC[k][0];let d='';for(let y=3.5;y<16;y+=7)for(let x=3.5;x<46;x+=7)d+=`<circle cx="${x}" cy="${y}" r="${r}"></circle>`;
  return `<span><svg width="46" height="16" viewBox="0 0 46 16" aria-hidden="true"><rect width="46" height="16" fill="${c}" fill-opacity=".06" stroke="${c}" stroke-opacity=".5"></rect><g fill="${c}">${d}</g></svg>${{c2:'−20%',c1:'−5',n:'±5',w1:'+5',w2:'+20%'}[k]}</span>`};
const flLegend=()=>`<div class="flx"><div class="flht" role="img" aria-label="Dots: much cheaper, cheaper, about the same, dearer, much dearer than Creek Harbour">${FLVK.map(flSwatch).join('')}</div>`+
  `<small>Against Creek Harbour, AED ${fmI(flRef())}/ft² (sand). Market data: Creek Harbour, Downtown, Business Bay, Al Jaddaf (its change DEMO) · other districts DEMO${eng2On()?`. Island towers: the Atlas Engine's value today (data to ${eng2Date()}); the ring: deals in profit; the tick under: what recent buyers paid against it`:''}</small></div>`;
const flYLegend=()=>`<div class="flx"><small>Gross yield where it is measured; the gauge grows with it. Sand tick: Creek Harbour ${FLYREF}% (resale, Q3 2026). Ember above it, slate below. Other districts DEMO</small></div>`;
const FLGI=`<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle class="gp" cx="12" cy="13" r="6.5"></circle><path class="gt" d="${flArc(12,13,9.5,-135,135)}"></path><path class="gv" d="${flArc(12,13,9.5,-135,40)}"></path><line class="gr" x1="${(12+flPol(-135+270*FLYREF/10,6.8)[0]).toFixed(1)}" y1="${(13+flPol(-135+270*FLYREF/10,6.8)[1]).toFixed(1)}" x2="${(12+flPol(-135+270*FLYREF/10,12)[0]).toFixed(1)}" y2="${(13+flPol(-135+270*FLYREF/10,12)[1]).toFixed(1)}"></line></svg>`;
// Engine v2 · Growth: Forward against its area, a dot at each island project's tallest building (brief: Map)
const FLFWI='<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="13" r="5" fill="#8b5cf6"/><circle cx="18" cy="9" r="3.5" fill="#94a3b8"/><circle cx="8" cy="13" r="7.5" fill="none" stroke="#8b5cf6" stroke-dasharray="2.5 2"/></svg>';
const flFwLegend=()=>`<div class="flx"><div class="flfk"><span><i style="background:#8b5cf6"></i>above its area</span><span><i style="background:#e2e8f0"></i>about the same</span><span><i style="background:#94a3b8"></i>below</span></div>`+
  `<small>Expected against its area over the next 12 months (not a price forecast); size: sales in the last 6 months; a dashed edge: low confidence; the chip: Timing. Atlas Engine · data to ${eng2Date()}. Tap a dot to open the project.</small></div>`;
function flFwEl(){
  const g=flSv('g',{class:'flfw'}),o=flSv('circle',{class:'o'}),d=flSv('circle',{class:'d'}),t=flSv('g',{class:'tm'}),tr=flSv('rect',{class:'tr',height:12,y:0}),tt=flSv('text',{class:'tt',x:4,y:9}),
    l=flSv('g',{class:'lb'}),lr=flSv('rect',{class:'lr',height:18,y:-9}),lt=flSv('text',{class:'lt',y:4,'text-anchor':'middle'});
  t.append(tr,tt);l.append(lr,lt);g.append(o,d,t,l);Object.assign(g,{_o:o,_d:d,_t:t,_tr:tr,_tt:tt,_l:l,_lr:lr,_lt:lt});FL.gf.appendChild(g);return g;
}
// violet when expected above its area, slate below, pale near zero; size by its last 6 months' sales; a dashed edge at low
// confidence; the Timing chip beside it (Buy bright, Hold slate, Wait coral); labels for 4503's project and the strongest
function flDrawFw(C,P,B,j){
  let n=0;
  if(P.fwd&&eng2On()&&(j>=1||XF.C)){
    if(!FL.gf){FL.gf=flSv('g',{class:'flfws'});FL.g.appendChild(FL.gf);FL.fwp=[]}
    const ph=isPhone(),qt=v2Quiet(),V=[];
    for(const pr of ENG2.proj){const t=pr.tall,q=prj(C,[t.P[0],t.P[1],0]);if(q.front&&inLW(q.X,q.Y,8))V.push({pr,q})}
    const top=new Set([...V].sort((a,b)=>(b.pr.p.forward_score??-1)-(a.pr.p.forward_score??-1)).slice(0,qt||ph?1:3).map(v=>v.pr));
    for(const v of V.sort((a,b)=>((b.pr.n==='Creek Waters 2')-(a.pr.n==='Creek Waters 2'))||((b.pr.p.forward_score??-1)-(a.pr.p.forward_score??-1)))){
      const p=v.pr.p,vs=p.forward_vs_area_pct,c=vs==null?'#64748b':vs>.5?'#8b5cf6':vs<-.5?'#94a3b8':'#e2e8f0',s=v.pr.tall.p.cs_recent_sales_6m||0,r=clamp(4+Math.sqrt(s)*1.3,4,12)*(ph?.55:1),lo=(p.forward_conf_pct||0)<40;
      const g=FL.fwp[n]||(FL.fwp[n]=flFwEl());n++;flShowEl(g);
      g.setAttribute('transform',`translate(${v.q.X.toFixed(1)},${v.q.Y.toFixed(1)})`);g.dataset.v2fw=v.pr.n;g.classList.toggle('home',v.pr.n==='Creek Waters 2');
      g._d.setAttribute('r',r.toFixed(1));g._d.style.fill=c;g._o.setAttribute('r',(r+3).toFixed(1));g._o.style.stroke=c;g._o.style.strokeDasharray=lo?'3 2.5':'';
      // the Timing chip beside the dot, where it has room (4503's project first); the dot's own box is taken
      let tm=p.timing&&p.timing!=='pending'?p.timing:'';const tt=tm?tm.toUpperCase()+(p.timing_basis==='rule'?' · R':''):'',tw=tt.length*6.1+8,tb={x:v.q.X+r+5,y:v.q.Y-6,w:tw,h:12};
      if(tm&&(!flFree(tb,B)||(ph&&v.pr.n!=='Creek Waters 2')))tm='';   // a phone's small film: 4503's project's chip onlyif(tm)B.push(tb);B.push({x:v.q.X-r,y:v.q.Y-r,w:2*r,h:2*r});g._t.style.display=tm?'':'none';
      if(tm){g._t.setAttribute('class','tm '+tm.toLowerCase()+(lo?' lo':''));g._tt.textContent=tt;g._tr.setAttribute('width',tw.toFixed(1));g._t.setAttribute('transform',`translate(${(r+5).toFixed(1)},-6)`)}
      let shown=false;
      if(v.pr.n==='Creek Waters 2'||top.has(v.pr)){const tx=`${(CISN[v.pr.n]||v.pr.n).toUpperCase()} · ${p.forward_score!=null?(+p.forward_score).toFixed(1):'—'} · ${eng2Pt(vs)}`,w=tx.length*6.3+14,bx={x:v.q.X-w/2,y:v.q.Y-r-30,w,h:18};
        if(flFree(bx,B)){B.push(bx);shown=true;g._lt.textContent=tx;g._lr.setAttribute('x',(-w/2).toFixed(1));g._lr.setAttribute('width',w.toFixed(1));g._l.setAttribute('transform',`translate(0,${(-r-21).toFixed(1)})`)}}
      g._l.style.display=shown?'':'none';if(v.pr.n==='Creek Waters 2')FL.fwh=g}
    // placed first, drawn last: 4503's project stays on top
    if(FL.fwh&&FL.fwh.parentNode&&FL.fwh!==FL.gf.lastChild)FL.gf.appendChild(FL.fwh);
  }
  if(FL.fwp)flHide(FL.fwp,n);
}
// Customer Success: each island building with deal history, at its roof; colour: deals in profit; size: deals; the ring: grades A–E
const FLCSI='<svg class="fli" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="#ea580c" stroke-width="2" stroke-dasharray="18 42"/><circle cx="12" cy="12" r="9.5" fill="none" stroke="#a2b0c2" stroke-width="2" stroke-dasharray="0 18 24 18"/><circle cx="12" cy="12" r="5.5" fill="#8b5cf6"/></svg>';
const flCsLegend=()=>`<div class="flx"><div class="flfk"><span><i style="background:#8b5cf6"></i>75%+ in profit</span><span><i style="background:#c4b5fd"></i>50–75</span><span><i style="background:#94a3b8"></i>25–50</span><span><i style="background:#ff8a7a"></i>under 25</span></div>`+
  `<small>Share of each building's DLD deals worth more today than they cost; size: deals; the ring: deal grades A (ember) to E (slate). With Gravity on, Business Bay and JVC show on the city map too. Atlas Engine · data to ${eng2Date()}. Tap a dot for the full card.</small></div>`;
function flCsEl(){
  const g=flSv('g',{class:'flcs'}),r=flSv('g',{class:'rg'}),d=flSv('circle',{class:'d'}),l=flSv('g',{class:'lb'}),lr=flSv('rect',{class:'lr',height:18,y:-9}),lt=flSv('text',{class:'lt',y:4,'text-anchor':'middle'});
  l.append(lr,lt);g.append(r,d,l);Object.assign(g,{_r:r,_c:d,_l:l,_lr:lr,_lt:lt});FL.gcs.appendChild(g);return g;
}
function flCsRing(g,R,p){   // the grades as arcs round the dot
  const G=CSG.map(x=>p['cs_rating_'+x]||0),t=G.reduce((a,b)=>a+b,0),key=R.toFixed(1)+'|'+G.join(',');if(g._rk===key)return;g._rk=key;g._r.innerHTML='';if(!t)return;
  let a=-90;CSG.forEach((x,i)=>{if(!G[i])return;const b=a+360*G[i]/t,e=flSv('path',{d:flArc(0,0,R,a+1,Math.max(a+1.5,b-1))});e.style.stroke=CSGC[x];g._r.appendChild(e);a=b});
}
function flDrawCs(C,P,B,j){
  let n=0;
  if(P.cs&&eng2On()&&(j>=1||XF.C)&&!(GV&&GV.ph)){
    if(!FL.gcs){FL.gcs=flSv('g',{class:'flcss'});FL.g.appendChild(FL.gcs);FL.csp=[]}
    const ph=isPhone(),V=[];
    for(const k of ENG2.keys){if(!(k.p.cs_deals>0))continue;const q=prj(C,[k.P[0],k.P[1],k.h||20]);if(q.front&&inLW(q.X,q.Y,8))V.push({k,q})}
    const home=ENG2.by[ENG2HOME],lab=new Set([home,...V.map(v=>v.k).filter(k=>k!==home&&k.p.cs_deals>=150).sort((a,b)=>b.p.cs_successful_pct-a.p.cs_successful_pct).slice(0,ph?0:2)]);
    for(const v of V.sort((a,b)=>(b.k===home)-(a.k===home)||b.k.p.cs_deals-a.k.p.cs_deals)){
      const p=v.k.p,c=CSC(p.cs_successful_pct),r=clamp(3+Math.sqrt(p.cs_deals)*.32,4,11)*(ph?.6:1);
      const g=FL.csp[n]||(FL.csp[n]=flCsEl());n++;flShowEl(g);g.setAttribute('transform',`translate(${v.q.X.toFixed(1)},${v.q.Y.toFixed(1)})`);g.classList.toggle('home',v.k===home);
      g._c.setAttribute('r',r.toFixed(1));g._c.style.fill=c;flCsRing(g,r+3,p);
      flTapAttr(g,{t:'cs',k:v.k},`Customer Success: ${v.k.n}, ${Math.round(p.cs_successful_pct)}% of deals in profit`);
      let shown=false;
      if(lab.has(v.k)){const tx=`${v.k.n.toUpperCase()} · ${Math.round(p.cs_successful_pct)}% IN PROFIT · ROI ${p.cs_median_roi_pct>=0?'+':'−'}${Math.abs(p.cs_median_roi_pct).toFixed(0)}%`,w=tx.length*6.3+14,bx={x:v.q.X-w/2,y:v.q.Y-r-30,w,h:18};
        if(flFree(bx,B)){B.push(bx);shown=true;g._lt.textContent=tx;g._lr.setAttribute('x',(-w/2).toFixed(1));g._lr.setAttribute('width',w.toFixed(1));g._l.setAttribute('transform',`translate(0,${(-r-21).toFixed(1)})`)}}
      B.push({x:v.q.X-r,y:v.q.Y-r,w:2*r,h:2*r});g._l.style.display=shown?'':'none';if(v.k===home)FL.csh=g}
    if(FL.csh&&FL.csh.parentNode&&FL.csh!==FL.gcs.lastChild)FL.gcs.appendChild(FL.csh);
  }
  if(FL.csp)flHide(FL.csp,n);
}
const flYears=()=>`<div class="flx"><div class="flyr">${[2026,2027,2028,2029].map(y=>`<span style="--yc:${FLYC[y]};--yt:${FLYT[y]}">${y}</span>`).join('')}<em>DEMO</em></div></div>`;
function flRows(P0,P,A,cnt){
  const R=[],rad=k=>k<2?'3 km':'1.5 km',gvr=P0.grav||P.grav?{id:'grav',on:!!(GV&&GV.want),lab:'Gravity mood, where money is moving across Dubai',ic:FLGVI,n:'Gravity · where money is moving',m:'all Dubai'}:null,ks=[...new Set([...(P0.care!=null&&P0.lit.size?[P0.care]:[]),...P0.order.filter(k=>typeof k==='number'),...[...P0.lit].sort((a,b)=>a-b)])];
  if(gvr)R.push(gvr);
  if(P0.price)R.push({id:'price',on:P.price,lab:'Price against Creek Harbour',n:'Price against Creek Harbour',m:'AED/ft²',x:flLegend()});
  if(P0.chg)R.push({id:'chg',on:P.chg,lab:'Change since spring',ic:'<span class="flud" aria-hidden="true"><b>▼</b><b>▲</b></span>',n:'Change since spring',m:'%'});
  if(P0.yld||P.yld)R.push({id:'yld',on:P.yld,lab:'Gross yield',ic:FLGI,n:'Gross yield',m:'size = %',x:flYLegend()});
  ks.forEach(k=>{const on=P.lit.has(k);R.push({id:'k'+k,on,lab:FLN[k],ic:flIc(k,on&&FL.nm?FL.nm[k]:null),n:FLN[k]+(k===P0.care?' <em>· matters most</em>':''),m:on?(cnt?`${cnt[k]} · ${rad(k)}`:rad(k)):'faint'})});
  if(P0.walk||P.walk)R.push({id:'walk',on:P.walk,lab:'Walk rings',ic:FLRI,n:'Walk rings',m:'5 · 10 · 15 min'});
  const sch=(A.who==='kids'||A.who==='teens')&&P0.lit.has(0)?'School run':'Drive ring';
  if(P0.drive||P.drive)R.push({id:'drive',on:P.drive,lab:sch,ic:FLDI,n:sch,m:'10 min by car'});
  if(P0.blue||P.blue)R.push({id:'blue',on:P.blue,lab:'Blue Line and stations',ic:FLBI,n:'Blue Line, stations',m:S.t>=BLUE?'open':'2029'});
  if(P0.fwd||P.fwd)R.push({id:'fwd',on:P.fwd,lab:'Forward against its area, from the Atlas Engine',ic:FLFWI,n:'Forward vs its area',m:eng2On()?'12 months':ENG2.st===1?'loading':'engine',x:flFwLegend()});
  // Customer Success: every lens can switch it on (island buildings on the film; with Gravity, Business Bay and JVC too)
  R.push({id:'cs',on:P.cs,lab:'Customer Success, how buyers did, from the Atlas Engine',ic:FLCSI,n:'Customer Success',m:eng2On()?'deals in profit':ENG2.st===1?'loading':'engine',x:P.cs?flCsLegend():''});
  if(P0.sup)R.push({id:'sup',on:P.sup,lab:'New towers by handover year',n:'New towers by handover',m:'year',x:flYears()});
  if(P0.view||P.view)R.push({id:'view',on:P.view,lab:'Sight lines from 4503',ic:FLVI,n:'The view from 4503',m:'level 45'});
  const rest=[0,1,2,3,4,5].filter(k=>!P0.lit.has(k));
  if(rest.length){const on=rest.every(k=>P.lit.has(k)),nm=rest.length>4?'Schools, parks, shops and more':rest.map(k=>FLN[k].toLowerCase()).join(', ');
    R.push({id:'rest',on,lab:nm,ic:flIc(rest.includes(2)?2:rest[0]),n:nm[0].toUpperCase()+nm.slice(1),m:on?(cnt?`${rest.reduce((a,k)=>a+cnt[k],0)} places`:''):'faint'})}
  return R;
}
const FLLT={value:'Price, change and yield come first; places stay faint.',access:'The metro, walks and drives come first; places stay faint.',living:'Schools, health and daily life come first.',
  light:'The sun, the view from level 45 and the air come first.',growth:'Gravity comes first: switch it on and the camera rises over Dubai to show where money is moving. New towers by handover year sit under the film.',home:'Your floor, your view and the distances come first.'};
function flPanel(j){
  if(!FLREADY||!flStop(j))return '';
  const P0=flPlan0(),P=flPlan(),A=V2.af||{},U={enduser:'Live in',yield:'Rent out',investor:'Grow my money',flipper:'Sell before handover'};flSel(P);
  const ans=[U[P0.use]||'',...['who','go','hz','care'].map(k=>v2QLab(k,A[k]))].filter(Boolean),LQ=V2LQ[P0.lens]||V2LQ.value,LN=(V2LENS.find(l=>l[0]===P0.lens)||V2LENS[0])[1];
  if(!ans.length)ans.push('All buyers','Answer five questions');
  const rows=flRows(P0,P,A,flCount()).map(r=>`<div class="flrw${r.on?'':' off'}${r.ic?'':' ni'}"><button type="button" class="flsw" data-flsw="${r.id}" aria-pressed="${r.on}" aria-label="${esc(r.lab)} on the map"><i></i></button>${r.ic||''}<span>${r.n}</span><small>${r.m}</small>${r.x||''}</div>`).join('');
  const fo=flFocusList()||[];
  return v2c(`On the map <span class="fllens" style="color:${LQ[0]}">· ${esc(LN)}</span>`,`<button type="button" class="flans" data-v2act="match" title="The buyer's answers: change them">${ans.map((a,i)=>`<span${i?'':' class="u"'}>${esc(a)}</span>`).join('')}</button>`+
    `<p class="v2s">${esc(LQ[1])} ${FLLT[P0.lens]||''} ${A.use?'The buyer\'s answers set the order.':'Answer the five questions to set the order for a buyer.'}</p>`+
    `<div class="flrws" role="group" aria-label="Layers for this buyer">${rows}</div>`+
    (fo.length?`<p class="flsh">The story · ${fo.length} point${fo.length>1?'s':''}</p><div class="flsl">${fo.map((c,i)=>`<div class="ck" ${c.fc!=null?`data-flcard="${c.fc}" role="button" tabindex="0" aria-label="Open the card: ${esc(c.t)}"`:v2a(c.m)}><span class="v2cb" style="background:${c.col};color:#071019" aria-hidden="true">${i+1}</span><span>${esc(c.t)}</span></div>`).join('')}</div>`:''),'flp');
}
// ---- the phone: under the map, who it is for, the layers as chips to tap, the three points as a list (in #v2st; the card above stays on desktop) ----
function flWho(P0,A){
  const pl=['kids','teens','couple'].includes(A.who),v=(a,b)=>pl?a:b;
  const who={kids:'a young family',teens:'a family with teenagers',couple:'a couple',single:'a single buyer',retired:'a retired buyer'}[A.who]||
    {enduser:'a buyer who will live in it',yield:'a landlord',investor:'an investor',flipper:'a buyer selling before handover'}[P0.use]||'all buyers';
  const x=[{car:v('drive','drives'),metro:v('take the metro','takes the metro'),foot:v('walk','walks'),mix:v('mix car and metro','mixes car and metro')}[A.go],
    {s:v('stay under 2 years','stays under 2 years'),m:v('stay 2 to 5 years','stays 2 to 5 years'),l:v('stay 5 years or more','stays 5 years or more')}[A.hz]].filter(Boolean);
  return `For ${who}${x.length?' who '+x.join(' and '):''}.`;
}
const FLCI={cs:'<i class="ccs"></i>',fwd:'<i class="cf"></i>',grav:'<i class="cg"></i>',walk:'<i class="cw"></i>',drive:'<i class="cd"></i>',blue:'<i class="cb"></i>',price:'<i class="cp"></i>',chg:'<i class="cc"><b>▼</b><b>▲</b></i>',yld:'<i class="cy"></i>',sup:'<i class="cs"></i>',view:'<i class="cv"></i>'};
function flPhone(j){
  if(!FLREADY||!flStop(j))return '';
  const P0=flPlan0(),P=flPlan(),A=V2.af||{},lab={walk:'Walk rings',price:'Price',chg:'Change',yld:'Yield',blue:'Blue Line',sup:'Handover',view:'View',grav:'Gravity',fwd:'Forward',cs:'Success'};
  const R=flRows(P0,P,A,null).filter(r=>r.id!=='rest').map(r=>({id:r.id,on:r.on,n:lab[r.id]||(r.id==='drive'?r.lab:FLN[+r.id.slice(1)]),
    i:FLCI[r.id]||`<i class="cdt${r.id==='k0'?' o':''}" style="--c:${FLK[+r.id.slice(1)][1]}"></i>`}));
  [0,1,2,3,4,5].filter(k=>!P0.lit.has(k)).forEach(k=>R.push({id:'k'+k,on:P.lit.has(k),n:FLN[k],i:''}));
  const fo=flFocusList()||[];
  return `<section class="v2c flph" aria-label="On the map"><h2 class="v2h">On the map</h2><p class="v2s">${esc(flWho(P0,A))} Tap a layer to switch it. <button type="button" class="v2lnk" data-v2act="match">Change the answers</button></p>`+
    `<div class="flch" role="group" aria-label="Layers for this buyer">${R.map(r=>`<button type="button" data-flsw="${r.id}" aria-pressed="${r.on}">${r.i}${esc(r.n)}</button>`).join('')}</div>`+
    (fo.length?`<div class="flpl">${fo.map((c,i)=>`<div class="ck" ${c.fc!=null?`data-flcard="${c.fc}" role="button" tabindex="0" aria-label="Open the card: ${esc(c.t)}"`:v2a(c.m)} style="--cc:${c.col}"><span class="v2cb" aria-hidden="true">${i+1}</span><span><b>${esc(c.h||c.t)}</b><small>${esc(c.s2||c.s)}</small></span><em>${esc(c.v||'')}</em></div>`).join('')}</div>`:'')+`</section>`;
}
// a switch: lit or faint (a kind of place, or the rest together), a layer on or off; back to the buyer's own plan drops the change
function flToggle(id){
  if(id==='grav'){v2SetMood(GV.want?(GV.from||'real'):'gravity');return}   // the Gravity switch is the mood's
  const P0=flPlan0(),P=flPlan();if(!P0)return;
  const v=FL.ov&&FL.ov.k===P0.key&&FL.ov.v?Object.assign({},FL.ov.v):{};
  if(id==='rest'){const R=[0,1,2,3,4,5].filter(k=>!P0.lit.has(k)),on=R.every(k=>P.lit.has(k));R.forEach(k=>{v['k'+k]=!on})}
  else if(/^k\d$/.test(id)){const k=+id.slice(1);v['k'+k]=!P.lit.has(k)}
  else if(['walk','drive','price','chg','yld','blue','sup','view','grav','fwd','cs'].includes(id))v[id]=!P[id];
  if(id==='cs'&&!P.cs){eng2LoadX('bb');eng2LoadX('jvc')}   // the city map's dots need Business Bay and JVC
  if(id==='cs'&&v.cs)v.fwd=false;else if(id==='fwd'&&v.fwd)v.cs=false;   // the engine's two layers take turns: Forward or Success, one at a time
  for(const x in v){const d=/^k\d$/.test(x)?P0.lit.has(+x.slice(1)):P0[x];if(v[x]===d)delete v[x]}
  FL.ov={k:P0.key,v};try{localStorage.setItem(FLOK,JSON.stringify(FL.ov))}catch(e){}
  const P2=flPlan();FL.loud=P2&&['price','chg','yld'].includes(id)&&P2[id]?id:null;   // a layer just switched on shows in full
  FL.key='';flSync();if(FL.tap&&(FL.tap.t==='gdx'||FL.tap.t==='cs'))flCardRender(false);
  const b=[...document.querySelectorAll(`[data-flsw="${id}"]`)].find(e=>e.offsetParent);if(b)b.focus();
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-flsw]');if(b&&FLREADY)flToggle(b.dataset.flsw)});

function flInit(){
  if(!LK2||!grings)return;
  const g=flSv('g',{id:'gflt'}),df=flSv('defs',{}),pt=flSv('pattern',{id:'flhatch',width:10,height:10,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'});
  pt.appendChild(flSv('line',{x1:0,y1:0,x2:0,y2:10,stroke:'#6f8aa0','stroke-width':1.2,'stroke-opacity':.5}));df.appendChild(pt);
  FL.df=df;FL.pxr=flSv('path',{class:'flpxr'});FL.gy=flSv('g',{class:'flygs'});
  FL.gx=flSv('g',{class:'flpxs'});FL.gs=flSv('g',{class:'flsus'});FL.gb=flSv('g',{class:'flbls'});FL.blr=flSv('path',{class:'flbr'});FL.blrp=flSv('rect',{class:'flbrp',height:16});FL.blrt=flSv('text',{class:'flbrt'});FL.blrp.style.display='none';FL.gb.append(FL.blr,FL.blrp,FL.blrt);
  const gr=flSv('g',{class:'flrs'}),go=flSv('g',{class:'flros'});FL.gc=flSv('g',{class:'flpcs'});FL.gt=flSv('g',{class:'flsts'});FL.gw=flSv('g',{class:'flcis'});FL.tws=[];FL.gg=flSv('g',{class:'flgws'});FL.gvc=[];FL.gp=flSv('g',{class:'flps'});
  const gh=flSv('g',{class:'flhms'});FL.hm=[0,1,2].map(i=>flSv('ellipse',{class:'flhm h'+i}));FL.hm.push(flSv('path',{class:'flhm t'}));gh.append(...FL.hm);FL.gb2=flSv('g',{class:'flrbs'});
  const slot=(par,cls)=>{const u=flSv('path',{class:'flu'}),t=flSv('path',{class:cls}),x=flSv('text',{class:'flrt'});par.append(u,t,x);return {u,t,x}};
  for(let i=0;i<4;i++){const o=slot(gr,'flr');o.k1=flSv('path',{class:'flk1'});o.k2=flSv('path',{class:'flk2'});o.pr=flSv('rect',{class:'flrp',height:17});o.pr.style.display='none';
    gr.insertBefore(o.k1,o.x);gr.insertBefore(o.k2,o.x);gr.insertBefore(o.pr,o.x);FL.rg.push(o)}
  for(let i=0;i<2;i++){const o=slot(go,'flro');o.c=flSv('path',{class:'flwt'});go.insertBefore(o.c,o.x);
    const b=flSv('g',{class:'flrb'}),r=flSv('rect',{y:-13,height:26,rx:13}),g=flSv('g',{}),n=flSv('text',{class:'n',y:5.5}),u=flSv('text',{class:'u',y:4});
    b.append(r,g,n,u);b._r=r;b._g=g;b._n=n;b._u=u;b.style.display='none';FL.gb2.appendChild(b);o.b=b;FL.ro.push(o)}
  FL.gv=flSv('g',{class:'flvws'});FL.vwp=[];FL.vwe=flSv('circle',{class:'flve',r:4});FL.vwe.style.display='none';FL.gv.appendChild(FL.vwe);
  g.append(df,FL.gx,FL.pxr,FL.gs,FL.gb,FL.gv,gr,gh,go,FL.gw,FL.gg,FL.gy,FL.gc,FL.gt,FL.gp,FL.gb2);g.style.display='none';grings.parentNode.appendChild(g);FL.g=g;
}
flInit();FLREADY=true;
// (Gravity's test hooks live in gdx.js)
if(window.__lens)window.__lens.fl=()=>({on:flOn(),stop:flStop(shownL<0?cur:shownL),ov:FL.ov,panel:!!document.querySelector('#v2L .flp'),sw:[...document.querySelectorAll('[data-flsw]')].map(b=>b.dataset.flsw+':'+b.getAttribute('aria-pressed')),
  po:FL.po?FL.po.length:XM.st,sel:FL.sel.length,lit:FL.sel.filter(x=>x.on).length,drawn:FL.pins.filter(p=>p.style.display!=='none').length,
  lens:V2.lens,focus:FL.focus.map(f=>f.x?f.x:f.m?'metro':f.px?'price':f.sw?'supply':f.yl?'yield':[FLK[f.k][0],f.p.n,Math.round(f.p.d)]),shown:!!FL.g&&FL.g.style.display!=='none',rings:FL.rg.map(o=>o.x.textContent),
  px:FL.px?[FL.px.length,FL.pxp.filter(e=>e.style.display!=='none').length,FL.pxc.filter(e=>e.style.display!=='none').map(e=>e._k)]:null,
  pxd:FL.px?FL.px.filter(x=>x._r).map(x=>{const c=flLab(x._r.S,30);return [x.n,c?Math.round(c.x):null,c?Math.round(c.y):null,c?Math.round(c.a):0]}).slice(-8):null,lw:[LW.l,LW.t,LW.r,LW.b].map(Math.round),
  pxs:[...document.querySelectorAll('#gflt .flpxs path')].slice(-3).map(p=>[p.getAttribute('class'),(p.getAttribute('d')||'').slice(0,60),getComputedStyle(p).fill,getComputedStyle(p).fillOpacity]),
  bl:FL.bl?[FL.bl.tr.length,FL.bl.st.length,FL.bls.filter(e=>e.style.display!=='none').length]:FL.mld,
  su:FL.su?[FL.su.length,FL.sup.filter(e=>e.style.display!=='none').length,FL.sut.filter(e=>e.style.display!=='none').length,(W=>W&&[W.y0,W.y1,W.n])(flWave())]:null,
  ps:(()=>{const c={};FL.pins.forEach(p=>{if(p.style.display==='none')return;const k=(p.getAttribute('class')||'').slice(3);c[k]=(c[k]||0)+1});return c})(),
  grp:FL.pins.filter(p=>p.style.display!=='none'&&p.classList.contains('grp')).map(p=>p._ct.textContent),taken:(V2.taken||[]).length,
  yg:FL.ygs.filter(e=>e.style.display!=='none').map(e=>e._k),vd:FL.vdbg||null,yd:FL.ydbg||null,
  badges:FL.ro.map(o=>o.b.style.display==='none'?'':o.b._n.textContent)});
if(v2On()){dirty=true;v2Render(shownL<0?cur:shownL,false)}
