// ---------- the 3D model under the lens: the third world (Film · Live 3D · Model) ----------
// One app. The 3D model of Creek Waters 1 + 2 is drawn in the lens's own stage, under the lens's own HUD and chrome:
// the same top bar, compass, layers panel, radar, telemetry, level rail, time rail and intel panel. Its deeper places
// (the tower, a floor, a home) are more stops on the lens's rail, not tabs. Every overlay is projected from the 3D
// camera, as on the live map, so the lens's tags, rings, wireframes and data lines land on the model.
const LM={rail:null,key:'',kt:0,hk:'',ho:null,fl:'',tr:false,tour:false,tt:0,tw:false,v:null,flBox:null};
const LMSH=['dubai','creek-harbour','project','tower','floor','home'];                 // the rail's six stops
const LMOF={project:2,tower:3,floor:4,home:5,view:5,street:2,cone:3};                  // where each 3D shot sits on it
const LMRR={project:620,tower:320,floor:90,home:70,view:1200,street:180,cone:2400};    // radar range per shot
// the lens's places, by shot: locked on screen (m) and pointed to from the window's edge (e)
const LMLV={
  project:{m:['cw2','cw1','burj','festival','ctower','harbour'],e:['dxb','sea','burj','metro','rak','festival']},
  tower:{m:['burj','festival','ctower','difc'],e:['dxb','sea','burj','metro','festival']},
  floor:{m:[],e:['dxb','sea','burj']},
  home:{m:[],e:['dxb','sea','burj']},
  view:{m:['burj','difc','etowers','festival','ctower'],e:['dxb','sea','frame']},
  street:{m:['cw2','cw1'],e:['dxb','sea','burj']},
  cone:{m:['burj','difc','festival'],e:['dxb','sea']}
};
const LMM=[['status','Status','Sold · resale · available'],['price','Price','AED per ft², window by window'],['sun','Sun','Direct sun on the glass'],
  ['view','View','What each home sees'],['build','Build','The time rail builds the towers'],['photo','Photo','AI render over the model']];
const LMMC={status:'linear-gradient(90deg,#f5a524 50%,#22c4f0 50%)',price:'#f47230',sun:'#f2a600',view:'#00b894',
  build:'linear-gradient(90deg,#b3ada3 50%,#f2b705 50%)',photo:'linear-gradient(135deg,#fff 0%,#ffd25c 55%,#b06a00 100%)'};

// ---- the world switch: Film · Live 3D · Model (safe to call before this file has run: no constants of its own) ----
function l3World(){
  const m=document.getElementById('w3d');if(!m||typeof TW==='undefined')return;
  m.setAttribute('aria-pressed',TW.on?'true':'false');m.classList.toggle('busy',!!(TW.loading||TW.opening));m.disabled=!!TW.err;
  m.title=TW.err||'Creek Waters 1 + 2 as a 3D model: both towers, every floor, every home';
  if(TW.on){document.getElementById('wFilm').setAttribute('aria-pressed','false');document.getElementById('wLive').setAttribute('aria-pressed','false');l3Hint()}
}

// ---- the lens camera rebuilt from the 3D camera, and the lens's projection set to the 3D camera's lens ----
function l3Geom(){
  // three.js: the full frame is (W+2x) by (H+2y) pixels, the stage the window at (2x, 0) in it; vertical fov, the camera's aspect
  const cv=TW.ren.domElement,W=cv.clientWidth||G0.W,H=cv.clientHeight||G0.H,ox=TW.vo||0,oy=TW.voy||0;
  KY=.5/Math.tan(TW.cam.fov*D2R/2);KX=KY/TW.cam.aspect;G={W,H,dw:W+2*ox,dh:H+2*oy,ox:-2*ox,oy:0};
}
function camTwin(){
  const c=TW.cam,p=c.position,d=c.getWorldDirection(LM.v||(LM.v=new TW.T.Vector3()));
  // three.js: x east, y up, z south
  const brg=norm(Math.atan2(d.x,-d.z)*R2D),pit=Math.acos(clamp(-d.y,-1,1))*R2D,f=lfwd(brg,pit),b=brg*D2R,ph=pit*D2R;
  const r=[Math.cos(b),-Math.sin(b)],u=[Math.sin(b)*Math.cos(ph),Math.cos(b)*Math.cos(ph),Math.sin(ph)];
  const [fx,fy]=dirS(f[0],f[1]),[rx,ry]=dirS(r[0],r[1]),[ux,uy]=dirS(u[0],u[1]),[x,y]=dirS(p.x/SCL,-p.z/SCL);
  return {x,y,z:p.y,M:[rx,ux,-fx,ry,uy,-fy,0,u[2],-f[2]],p:R[2],hd:brg,pitch:pit-90,live:true,tw:true};
}

// ---- opening and closing ----
function l3Open(){
  closeCard();stopTour();
  // the lens's own overlays for the film's levels step aside
  gfill.setAttribute('d','');glvl.setAttribute('d','');gflt.textContent='';ggrav.style.display='none';gmeas.setAttribute('d','');gmeast.textContent='';
  for(const [p,t] of DLN){p.setAttribute('d','');t.textContent=''}
  LM.rail=null;LM.key='';LM.hk='';LM.fl='';LM.ho=null;
  $('#lg3').hidden=false;$('#twAttr').hidden=!TW.satOk;
  measure();liveUI();l3UI();
}
function l3Close(){
  l3TourStop();
  $('#lg3').hidden=true;$('#twFl').hidden=true;$('#twAttr').hidden=true;
  holo._j=-1;holo.classList.remove('on');
  buildDepth();renderPath(cur);renderIntel(shownL<0?cur:shownL,false);
  measure();liveUI();dirty=true;
}

// ---- the chrome: everything the lens shows round the model ----
function l3UI(){if(!TW.on)return;l3Rail();l3Intel();l3Layers();l3Floors();l3Hint();l3World();LM.key=''}
function l3Stops(){
  const t=twT(),u=twUnit(TW.unit),no=twNo(TW.floor,TW.unit);
  return [{s:L[0].short,n:L[0].name,sm:'City'},{s:L[1].short,n:L[1].name,sm:'District'},
    {s:'Creek Waters',n:'Creek Waters 1 + 2',sm:'Project · 2 towers'},{s:t.short,n:t.name,sm:`Tower · ${t.floors} floors`},
    {s:'L'+TW.floor,n:'Level '+TW.floor,sm:'Floor · 8 homes'},{s:no,n:'Home '+no,sm:'Home · '+u.type}];
}
function l3Rail(){
  const st=l3Stops(),key=st.map(x=>x.s).join('|'),j=LMOF[TW.shot]??2;
  if(LM.rail!==key){
    LM.rail=key;
    stopsEl.innerHTML=st.map((x,i)=>`<li style="left:${(i/5*100).toFixed(3)}%"><button data-i3="${i}" aria-label="${i<2?'Back to the lens: ':''}${esc(x.n)}" title="${esc(x.n)}"><b>${String(i+1).padStart(2,'0')}</b><span>${esc(x.s)}</span></button><small>${esc(x.sm)}</small></li>`).join('');
    fitDepth();
  }
  [...stopsEl.children].forEach((li,i)=>{li.classList.toggle('cur',i===j);li.classList.remove('near');li.querySelector('button').setAttribute('aria-current',i===j?'true':'false')});
  mk.style.left=(j/5*100)+'%';
  $('#up').disabled=false;$('#down').disabled=TW.shot==='view';
  tourB.textContent=LM.tour?'Stop':j<5||TW.shot==='home'?'Descend':'Fly out';
  $('#crumbs').innerHTML=st.slice(0,j+1).map((x,i)=>i<j?`<button data-i3="${i}">${esc(x.s)}</button><span class="sep">›</span>`:`<span aria-current="page">${esc(x.s)}</span>`).join('')+
    (TW.shot==='view'?'<span class="sep">›</span><span aria-current="page">View</span>':TW.shot==='street'?'<span class="sep">›</span><span aria-current="page">Street</span>':'');
}
function l3Go(i){
  l3TourStop();
  if(i<=1){twinClose();go(i);return}
  const sh=LMSH[i];if(sh)twShot(sh);
}
function l3Step(d){
  l3TourStop();const j=LMOF[TW.shot]??2;
  if(d<0){if(TW.shot==='view'){twShot('home');return}l3Go(Math.max(0,j-1));return}
  if(j>=5){if(TW.shot!=='view')twShot('view');return}
  twShot(LMSH[j+1]);
}
// Descend: tower, floor, home, the view, a few seconds on each
function l3Tour(){
  if(LM.tour){l3TourStop();return}
  if(TW.shot==='view'){twShot('project');return}
  LM.tour=true;l3Next();
}
function l3Next(){
  if(!LM.tour)return;
  const j=LMOF[TW.shot]??2,nx=TW.shot==='home'?'view':j<5?LMSH[j+1]:null;
  if(!nx){l3TourStop();return}
  TW.user=false;twShot(nx);LM.tw=true;
}
function l3TourStop(){if(!LM.tour)return;LM.tour=false;LM.tw=false;clearTimeout(LM.tt);if(TW.on)l3Rail()}

// ---- the intel panel: the lens's own header, hero, tiles and sections, about the model ----
function l3Sec(id,c,t,sum,h){
  const open=S.open[id]!=null?S.open[id]:!!l3Sec.first;l3Sec.first=false;
  return `<section class="sc${open?'':' cl'}" data-sec="${id}" style="--c:var(--${c})"><div class="sh"><button class="tg" data-tg="${id}" aria-expanded="${open}"><i class="chev"></i><span class="st">${t}</span><span class="ss">${sum}</span></button></div><div class="sb">${h}</div></section>`;
}
const l3Ring=(v,l)=>{const r=30,L=2*Math.PI*r;return `<svg class="ring" viewBox="0 0 74 74" aria-hidden="true"><circle class="rt" cx="37" cy="37" r="${r}"/><circle class="rp" cx="37" cy="37" r="${r}" stroke-dasharray="${(L*v/10).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 37 37)"/><text class="rv" x="37" y="40" text-anchor="middle">${v}</text><text class="rl" x="37" y="51" text-anchor="middle">${l}</text></svg>`};
function l3Home(){
  const t=twT(),u=twUnit(TW.unit),no=twNo(TW.floor,TW.unit),st=twStatus(t,TW.floor,TW.unit),pr=twPrice(t,TW.floor,u);
  const big=u.type==='3 Bed',one=u.type==='1 Bed',yl=one?.066:big?.057:.061;
  return {t,u,no,st,pr,big,one,yl,up:Math.round((pr.aed/pr.launch-1)*100),rent:Math.round(pr.aed*yl/1e3)*1e3,score:big?'8.4':one?'7.9':'7.6',vw:twViewOf(t,TW.floor,TW.unit)};
}
function l3Intel(){
  const H=l3Home(),{t,u,no,st,pr}=H,o=TWT[1-TW.ti],sh=TW.shot||'project',j=LMOF[sh]??2;
  const bp=id=>Math.round(towerBuild(id,S.t).p*100);
  const nm=['','','Creek Waters 1 + 2',t.name,`${t.name} · Level ${TW.floor}`,`Home ${no}`][j];
  const k=TWU.map(U=>twStatus(t,TW.floor,U.no)),av=k.filter(x=>x==='avail').length,rs=k.filter(x=>x==='resale').length;
  const sub=['','','Emaar · Creek Island, Dubai Creek Harbour · two towers, 104 floors',`Emaar · ${t.floors} floors · ${bp(t.id)}% built · handover ${t.hand}`,
    `8 homes · ${av} available from Emaar · ${rs} resale`,`${u.type} · ${u.ft.toLocaleString('en-US')} ft² · ${esc(twFace(t,u))}`][j];
  const kind=['City','District','Project','Tower','Floor','Home'][j];
  ih.innerHTML=`<p class="k"><span>Layer ${j+1} / 6 · ${kind}</span><span>${dateF.format(new Date())}</span></p><h2>${esc(nm)}</h2><p>${sub}</p>
    <div class="l3tw"><div class="seg" role="group" aria-label="Tower">${[TWT[1],TWT[0]].map(x=>`<button type="button" data-twt="${x.id}" aria-pressed="${x===t}" title="${x.name}, ${x.floors} floors">${x.short}</button>`).join('')}</div><span>${sh==='view'?'The view from '+no:sh==='street'?'Eye level on the promenade':'Tap a tower in the model, or switch here'}</span></div>`;
  const row=(a,b,i)=>rw(a,b,i);
  const hero=`<div class="hero l3h"><p class="hk"><span>Selected home · ${t.short} · Level ${TW.floor}</span><i class="tm">◆ ${fmY(S.t)}</i></p><h3>${no}</h3>
    <div class="hb"><div><p class="big">AED ${(pr.aed/1e6).toFixed(2)}<small>M</small></p><p class="sub">AED ${pr.ft.toLocaleString('en-US')}/ft² · <em class="l3s ${st}">${TWST[st]}</em></p><p class="dlt">+${H.up}% since launch</p></div>${l3Ring(H.score,'ATLAS')}</div>
    <dl><dt>Type</dt><dd>${u.type} · ${u.ft.toLocaleString('en-US')} ft²</dd><dt>Faces</dt><dd>${esc(twFace(t,u).split(' · ')[0])}</dd><dt>View</dt><dd>${H.vw.score.toFixed(1)} / 10</dd></dl>
    <p class="l3b">${sh==='view'?'<button type="button" class="btn sm" data-tw="home">Walk the plan</button><button type="button" class="btn sm" data-tw="tower">Back to the tower</button>':'<button type="button" class="btn pri sm" data-tw="view">See the view</button><button type="button" class="btn sm" data-tw="home">Walk the plan</button>'}</p>${htag(['demo'])}</div>`;
  let K=[],X=[];l3Sec.first=true;
  if(j===2){
    K=[kp('land',bp('cw2')+'%','','Creek Waters 2 built',towerBuild('cw2',S.t).p>=1?'handed over':'handover Dec 2027'),kp('land',bp('cw1')+'%','','Creek Waters built','handover Q3 2027 · demo'),
      kp('mkt',TWT[0].sold+'%','','CW2 sold','demo'),kp('mkt',TWT[1].sold+'%','','CW1 sold','demo')];
    for(const x of [TWT[0],TWT[1]])X.push(l3Sec('P3-'+x.id,'land',x.name,`${x.floors} floors · ${bp(x.id)}% built`,
      row('Floors',x.floors)+row('Built',bp(x.id)+'%'+(x.id==='cw2'?' · DLD 82% Jul 2026':' · demo'))+row('Sold',x.sold+'% · demo')+row('Handover',x.hand)+row('Homes','8 per floor · 1 to 3 bed')+`<p class="l3b"><button type="button" class="btn sm" data-twt="${x.id}">Fly to ${x.short}</button></p>`));
  }else{
    const vw=H.vw,sj=twSunH(t,TW.floor,TW.unit,twSunDayOf('jun')),sd=twSunH(t,TW.floor,TW.unit,twSunDayOf('dec'));
    K=[kp('life',vw.score.toFixed(1),'/ 10','View score',`${vw.open.length*2}° open`),kp('sun',sj.toFixed(1),'h','Direct sun','21 June'),
      kp('mkt',(H.yl*100).toFixed(1),'%','Gross yield','expected rent'),kp('mkt',H.pr.ft.toLocaleString('en-US'),'AED/ft²','Asking',TWST[st].toLowerCase())];
    X.push(l3Sec('T3-px','mkt','Price',`${fmAED(pr.aed)} · +${H.up}%`,row('Asking',fmAED(pr.aed))+row('Per ft²','AED '+pr.ft.toLocaleString('en-US'))+row('At launch',fmAED(pr.launch))+row('Since launch','+'+H.up+'%')+row('Status',TWST[st])));
    X.push(l3Sec('T3-pay','land','Payment','90 / 10',row('Plan','90 / 10')+row('Paid to Emaar so far','40%')+row('Due at handover, '+t.hand,'60%')));
    X.push(l3Sec('T3-rent','mkt','Rent and yield',(H.yl*100).toFixed(1)+'% gross',row('Expected rent',fmAED(H.rent)+' a year')+row('Gross yield',(H.yl*100).toFixed(1)+'%')));
    X.push(l3Sec('T3-vw','life','View and light',`${vw.score.toFixed(1)} / 10 · Burj ${vw.burj?'in view':'hidden'}`,row('View score',vw.score.toFixed(1)+' / 10')+row('Open view',vw.open.length*2+'°, '+twFace(t,u).split(' · ')[0].toLowerCase())+row('Burj Khalifa',vw.burj?'7.6 km, in view':'Not in view')+row('Direct sun, 21 Jun',sj.toFixed(1)+' h')+row('Direct sun, 21 Dec',sd.toFixed(1)+' h')+(vw.blk.length?row('Blocked by '+o.name,twArcTxt(twArcs(vw.blk))):row('In front','Nothing taller'))));
    X.push(l3Sec('T3-fit','grav','Who it suits',H.big?'View buyer 9.2':H.one?'Investor 8.6':'Investor 8.3',row('View buyer',H.big?'9.2':H.one?'6.8':'7.1')+row('Family',H.big?'8.0':H.one?'3.9':'5.2')+row('Investor',H.big?'7.4':H.one?'8.6':'8.3')));
  }
  const same=ib._j==='tw'+j,sc=ib.scrollTop;
  const act=`<div class="hero l3a"><p class="hk"><span>Selected home · ${t.short} · Level ${TW.floor}</span><i class="tm">◆ ${fmY(S.t)}</i></p><h3>${no} <small>${u.type} · ${fmAED(pr.aed)}</small></h3><p class="l3b"><button type="button" class="btn pri sm" data-tw="view">See the view</button><button type="button" class="btn sm" data-tw="home">Walk the plan</button></p></div>`;
  ib.innerHTML=(j>2?(!isPhone()&&['tower','floor','cone'].includes(sh)?act:hero):'')+`<div class="kp">${K.map(x=>x.h).join('')}</div>`+X.join('')+`<p id="note">DEMO DATA. The 3D model is drawn from published plans; positions are approximate. Click a section to open it.</p>`;
  ib._j='tw'+j;ib.scrollTop=same?sc:0;
}

// ---- the layers panel: the model's six layers, one at a time, in the lens's own panel ----
function l3Layers(){
  const el=$('#lg3');if(!el)return;
  const pmo=!!(TW.pm&&TW.pm.on),cur=pmo?'photo':TW.mode;
  el.innerHTML=`<p class="l3k k">3D model · one layer at a time</p>`+LMM.map(([id,n,s])=>{
    const on=id===cur,at=id==='photo'?'data-twp="1"':`data-twm="${id}"`;
    return `<button type="button" class="l3r" ${at} aria-pressed="${on}"><i style="background:${LMMC[id]}"></i><span><b>${n}</b><small>${s}</small></span></button>${on?`<div class="l3x">${l3LayerX(id)}</div>`:''}`;
  }).join('');
  if(cur==='sun'&&TW.sun)twSunUI();
  if(cur==='build')twBuildP();
}
function l3Ramp(m){return `<span class="ramp" style="background:linear-gradient(90deg,${(TWRAMP[m]||[]).join(',')})"></span>`}
function l3LayerX(id){
  if(id==='status')return `<p class="lgd"><i style="--c:#6e8c9e"></i>Sold<i style="--c:#f5a524"></i>Resale<i style="--c:#22c4f0"></i>Available<i style="--c:#fff"></i>Selected</p><p>Every window is a home: amber are resale listings, cyan are available from Emaar.</p>`;
  if(id==='price'){const R=twPriceRange();return `<p class="lgd r"><b>AED ${R.lo.toLocaleString('en-US')}</b>${l3Ramp('price')}<b>${R.hi.toLocaleString('en-US')}</b></p><p>Price per ft² of each window's home. Tap one to select it.</p>`}
  if(id==='sun'){const D=twSunDayOf();return `<p class="lgd r"><b>0 h</b>${l3Ramp('sun')}<b>${Math.round((D.set-D.rise)/60)} h</b></p><div id="l3sun"></div>`}
  if(id==='view')return `<p class="lgd r"><b>0</b>${l3Ramp('view')}<b>10</b></p><p>View score of each home: open bearings, Burj Khalifa, the Creek, the canal and the height.</p>`;
  if(id==='build')return `<p class="lgd"><i style="--c:#3d6178"></i>Glass<i style="--c:#b3ada3"></i>Frame<i style="--c:#f2b705"></i>Crane<i style="--c:transparent;box-shadow:inset 0 0 0 1px #fff"></i>Finished</p><p id="l3build"></p><p>Drag the time rail below the view · ▶ plays it.</p>`;
  if(id==='photo'){
    const pm=TW.pm,F=TWFILM[pm.shot]||{};
    return `<p class="l3n">AI render of this 3D model, from the same camera · not a photograph</p><p class="l3d">${TWPH_D.map(([d,l])=>`<button type="button" data-twpd="${d}" aria-pressed="${pm.d===d}">${l}</button>`).join('')}</p>`+
      (F.mv?`<p class="l3d"><button type="button" class="mv" data-twpm="1">&#9654; ${F.mv.l}</button></p>`:'')+
      `<p>${pm.film?(pm.film.kind==='tl'?`&#9654; Time-lapse · ${TWPH_D[pm.film.from][1]} to ${TWPH_D[pm.film.to][1]}`:`&#9654; ${F.mv.l} · AI camera move`):F.tl?'Pick a later date to watch it being built · drag sideways on the view to compare with the 3D model':'Drag sideways on the view to compare with the 3D model · tap a floor'}</p>`;
  }
  return '';
}

// ---- the floor tape: a vertical HUD tape at the window's right edge ----
function l3Floors(){
  const F=$('#twFl'),show=['tower','floor','home'].includes(TW.shot)&&!(TW.pm&&TW.pm.on&&TW.pm.film);
  F.hidden=!show;if(!show)return;
  const t=twT(),ph=isPhone(),n=ph?2:4,key=t.id+TW.floor+'|'+ph+TW.mode;
  if(LM.fl!==key){
    LM.fl=key;const rows=[];
    for(let k=Math.min(t.floors-1,TW.floor+n);k>=Math.max(5,TW.floor-n);k--){
      const av=TWU.filter(U=>twStatus(t,k,U.no)!=='sold').length;
      rows.push(`<button type="button" data-twf="${k}" aria-pressed="${k===TW.floor}"><b>L${k}</b><i>${av?av+' open':'sold'}</i></button>`);
    }
    F.innerHTML=`<p class="k"><span>Floor</span><span>${t.short}</span></p><button type="button" class="ar" data-twf="${TW.floor+1}" aria-label="Up a floor">&#9650;</button>${rows.join('')}<button type="button" class="ar" data-twf="${TW.floor-1}" aria-label="Down a floor">&#9660;</button>`;
    F._x=null;
  }
  l3FlPos();
}
function l3FlPos(){
  const F=$('#twFl');if(!F||F.hidden){LM.flBox=null;return}
  const w=F.offsetWidth||92,h=F.offsetHeight||240,x=Math.round(LW.r-w-(isPhone()?0:6)),y=Math.round(Math.max(LW.t,(LW.t+LW.b)/2-h/2));
  if(F._x!==x||F._y!==y){F._x=x;F._y=y;F.style.transform=`translate3d(${x}px,${y}px,0)`}
  LM.flBox={x:x-8,y:y-8,w:w+16,h:h+16};
}
function l3Hint(){
  const n=$('#livenote');if(!n||!TW.on)return;
  const pmo=TW.pm&&TW.pm.on,t=twT(),no=twNo(TW.floor,TW.unit);
  const h=TW.tr||pmo?'':TW.mode==='price'&&['project','tower','cone'].includes(TW.shot)?'Every window shows its home’s price per ft² · tap one to select it':
    TW.mode==='view'&&TW.shot==='cone'?`What ${no} sees · ${twViewOf(t,TW.floor,TW.unit).open.length*2}° of open view`:
    ({project:'Tap a tower to fly to it · drag to orbit',tower:'Tap a window to pick its home · drag to orbit',floor:'Tap a home to select it · tap it again to go in',
      home:'Drag to look around the home',view:'Drag to look around · the view from the living room',street:t.id==='cw2'?'Eye level on the promenade':'Eye level at the foot of Creek Waters'}[TW.shot]||'');
  n.textContent=h;n.hidden=!h;n.classList.remove('err');
}

// ---- every frame: the lens's HUD drawn from the 3D camera ----
function l3Frame(now){
  if(!TW.on)return;
  l3Geom();const C=camTwin();S.cam=C;S.rr=LMRR[TW.shot]||320;
  if(LM.tour&&TW.user)l3TourStop();
  if(LM.tour&&LM.tw&&!TW.tr){LM.tw=false;clearTimeout(LM.tt);LM.tt=setTimeout(l3Next,3400)}
  // arrival: the scanner draws the wireframes in and the radar pings
  if(LM.tr&&!TW.tr&&!reduce){geo.classList.remove('scan');void geo.getBoundingClientRect();geo.classList.add('scan');S.ping=performance.now();LM.key=''}
  LM.tr=!!TW.tr;
  // nothing moved: skip the work (redrawn at least once a second for the clock-driven parts)
  const k=[C.x,C.y,C.z,C.hd,C.pitch,TW.cam.fov,TW.vo||0,TW.voy||0,TW.vs||0,G.W,G.H].map(v=>(+v).toFixed(2)).join()+'|'+TW.shot+TW.floor+TW.unit+TW.ti+TW.mode+'|'+S.t.toFixed(3)+'|'+(TW.pm&&TW.pm.on?1:0)+S.dens+(S.sunMin??'');
  if(k===LM.key&&now-LM.kt<1000)return;LM.key=k;LM.kt=now;
  l3FlPos();l3Holo(C);updMarks(C,2,LMLV[TW.shot]||LMLV.tower);progTags();l3Geo(C);drawCompass(C,2);updTele(C);
}
// the holographic tag on the chosen home (desktop), with its line to the home
function l3HoloHTML(){
  const H=l3Home(),{t,u,no,st,pr}=H;
  return `<p class="hk"><span>Home · ${t.short} · L${TW.floor}</span><i class="tm">◆ ${fmY(S.t)}</i></p><h3>${no}</h3>
    <div class="hb"><div><p class="big">AED ${(pr.aed/1e6).toFixed(2)}<small>M</small></p><p class="sub">AED ${pr.ft.toLocaleString('en-US')}/ft² · ${TWST[st]}</p><p class="dlt">+${H.up}% since launch</p></div></div>
    <dl><dt>Type</dt><dd>${u.type} · ${u.ft.toLocaleString('en-US')} ft²</dd><dt>Faces</dt><dd>${esc(twFace(t,u).split(' · ')[0])}</dd><dt>View</dt><dd>${H.vw.score.toFixed(1)} / 10</dd><dt>Burj Khalifa</dt><dd>${H.vw.burj?'in view':'not in view'}</dd></dl>${htag(['demo'])}`;
}
function l3HomePt(C){
  const t=twT(),u=twUnit(TW.unit),[gx,gz]=TW.shot==='tower'||TW.shot==='cone'?twGlassXZ(u):[(u.r[0]+u.r[1])/2,(u.r[2]+u.r[3])/2],[e,n]=twWorld(t,gx*t.len/46,gz*t.dep/24),[x,y]=w2s(e,n);
  return prj(C,[x,y,twY(t,TW.floor)+t.ftf/2]);
}
function l3Holo(C){
  const off=()=>{holo.classList.remove('on');holo._box=null;for(const a of ['x1','x2','y1','y2'])hl.setAttribute(a,0)};
  const show=!isPhone()&&['tower','floor','cone'].includes(TW.shot)&&!TW.tr&&!(TW.pm&&TW.pm.on);
  LM.holo=false;if(!show)return off();
  const r=l3HomePt(C);if(!r.front||!inLW(r.X,r.Y,4))return off();
  const key=[twT().id,TW.floor,TW.unit,TW.mode,Math.floor(S.t*12)].join();
  if(LM.hk!==key){LM.hk=key;holo.innerHTML=l3HoloHTML();holo._w=holo.offsetWidth;holo._h=holo.offsetHeight;holo._j=-1;holo.classList.remove('lk');void holo.offsetWidth;holo.classList.add('lk')}
  const w=holo._w||268,h=holo._h||160,ax=r.X,ay=r.Y,avoid=LM.flBox?[LM.flBox]:[];
  const free=([a,b])=>a>=LW.l+8&&a+w<=LW.r-8&&b>=LW.t+8&&b+h<=LW.b-8&&!avoid.some(q=>a<q.x+q.w&&a+w>q.x&&b<q.y+q.h&&b+h>q.y);
  const opts=[[ax-56-w,ay-h-30],[ax+56,ay-h-30],[ax-56-w,ay+36],[ax+56,ay+36],[LW.l+18,LW.t+18],[LW.l+18,LW.b-h-18]];
  let k=LM.ho!=null&&free(opts[LM.ho])?LM.ho:opts.findIndex(free);if(k<0)k=4;LM.ho=k;
  const [px,py]=opts[k];holo.style.transform=`translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;holo._box={x:px,y:py,w,h};
  hl.setAttribute('x1',ax);hl.setAttribute('y1',ay);hl.setAttribute('x2',ax<px?px:px+w);hl.setAttribute('y2',clamp(ay,py+12,py+h-12));
  holo.classList.add('on');LM.holo=true;
}
// rings on the ground round a point (east/north metres) at height z
function l3RingSet(C,els,rs,e0,n0,z){
  els.forEach(([p,t],i)=>{
    const rr=rs[i];if(!rr){p.setAttribute('d','');t.textContent='';return}
    const pts=[];for(let k=0;k<=96;k++){const a=k/96*2*Math.PI,[x,y]=w2s(e0+rr[0]*Math.sin(a),n0+rr[0]*Math.cos(a));pts.push([x,y,z])}
    const o=pathFrom(C,pts);p.setAttribute('d',o.d);
    if(o.best){t.setAttribute('x',o.best[0]+6);t.setAttribute('y',o.best[1]-6);t.textContent=rr[1].toUpperCase()}else t.textContent='';
  });
}
// a box in a tower's own frame (metres along and across it), as the scanner's wireframe
function l3Box(C,t,X0,X1,Z0,Z1,h0,h1){
  const c=[[X0,Z0],[X1,Z0],[X1,Z1],[X0,Z1]].map(([X,Z])=>{const [e,n]=twWorld(t,X,Z);return w2s(e,n)});
  const v=[...c.map(p=>[p[0],p[1],h0]),...c.map(p=>[p[0],p[1],h1])];
  return [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].map(e=>edgeSeg(C,v[e[0]],v[e[1]])).join('');
}
function l3Geo(C){
  const t=twT(),o=TWT[1-TW.ti],sh=TW.shot,pmo=TW.pm&&TW.pm.on;
  // rings on the ground
  const c=sh==='project'?[(TWT[0].e+TWT[1].e)/2,(TWT[0].n+TWT[1].n)/2]:[t.e,t.n];
  const rs=!fxOn('rings')||pmo?[]:sh==='project'?[[100,'100 m'],[250,'250 m'],[500,'500 m']]:sh==='tower'?[[50,'50 m'],[100,'100 m'],[200,'200 m']]:[];
  l3RingSet(C,RINGS,rs,c[0],c[1],0);ringSet(C,WRING,[]);
  // the scanner's wireframes: the tower, the open floor, the chosen home
  const u=twUnit(TW.unit),sx=t.len/46,sz=t.dep/24,y0=twY(t,TW.floor),hx=t.len/2+.6,hz=t.dep/2+.6;
  const top=x=>TW.mode==='build'?Math.max(2,towerState(x).st.crown?towerState(x).full+8.5:towerState(x).hb):twY(x,x.floors)+x.ftf+8.5;
  const homeB=()=>l3Box(C,t,u.r[0]*sx-.4,u.r[1]*sx+.4,u.r[2]*sz-.4,u.r[3]*sz+.4,y0+.2,y0+t.ftf-.1);
  let B=[];
  if(fxOn('wire')&&!pmo){
    if(sh==='project')B=[[l3Box(C,t,-hx,hx,-hz,hz,0,top(t)),'bx'],[l3Box(C,o,-o.len/2-.6,o.len/2+.6,-o.dep/2-.6,o.dep/2+.6,0,top(o)),'bx t2']];
    else if(sh==='tower'||sh==='cone')B=[[l3Box(C,t,-hx,hx,-hz,hz,0,top(t)),'bx f'],[l3Box(C,t,-hx,hx,-hz,hz,y0,y0+t.ftf),'bx f'],[homeB(),'bx']];
    else if(sh==='floor')B=[[l3Box(C,t,-hx,hx,-hz,hz,y0,y0+t.ftf),'bx f'],[homeB(),'bx']];
  }
  BXP.forEach((p,i)=>{const b=B[i];p.setAttribute('d',b?b[0]:'');p.setAttribute('class',b?b[1]:'bx')});
  // data lines from the chosen home to the three reference landmarks
  const hp=sh==='tower'&&fxOn('lines')&&!pmo?l3HomePt(C):null,pairs=hp&&hp.front?[['burj','land','icons'],['dxb','move','air'],['sea','water','sea']]:[];
  DLN.forEach(([p,tx],i)=>{
    const pr=pairs[i],to=pr&&SPOT[pr[0]];tx.textContent='';
    if(!to||!subOn(pr[2])){p.setAttribute('d','');return}
    p.setAttribute('d',`M${hp.X.toFixed(1)} ${hp.Y.toFixed(1)}L${to[0].toFixed(1)} ${to[1].toFixed(1)}`);p.style.stroke=`var(--${pr[1]})`;
  });
  // the sun and its path today, as on the film
  const D=day(),far=1e6;
  if(fxOn('sunpath')&&!pmo)sunpath.setAttribute('d',pathFrom(C,D.path.map(s=>{const d=sunDir(s.az,s.el);return [C.x+d[0]*far,C.y+d[1]*far,C.z+d[2]*far]})).d);
  else sunpath.setAttribute('d','');
  const s=sunSel();
  if(fxOn('sunnow')&&s.el>-1&&!pmo){
    const d=sunDir(s.az,s.el),r=prj(C,[C.x+d[0]*far,C.y+d[1]*far,C.z+d[2]*far]);
    if(r.front&&inLW(r.X,r.Y,10)){sunm.style.transform=`translate3d(${r.X.toFixed(1)}px,${r.Y.toFixed(1)}px,0)`;sunm.querySelector('span').textContent=`SUN ${fmT(s.t)} · ALT ${Math.round(s.el)}° · ${fmB(s.az)}`;sunm.classList.add('on');return}
  }
  sunm.classList.remove('on');
}

// ---- input that belongs to the lens's chrome while the model is the world ----
document.addEventListener('click',e=>{
  const c=s=>e.target.closest(s),stop=()=>{e.stopPropagation();e.stopImmediatePropagation()};
  if(!TW.on){if(c('#w3d')){stop();twinOpen()}return}
  let el;
  if(el=c('[data-i3]')){stop();l3Go(+el.dataset.i3);return}
  if((el=c('#marks .lb'))&&TW3[el.dataset.id]&&!S.meas.on){stop();twTower(el.dataset.id==='cwx'?'cw2':el.dataset.id);return}
  if(el=c('[data-tw3]')){stop();closeCard();twTower(el.dataset.tw3==='cwx'?'cw2':el.dataset.tw3);return}
  const id=c('button')?.id;
  if(id==='up'){stop();l3Step(-1)}else if(id==='down'){stop();l3Step(1)}else if(id==='tour'){stop();l3Tour()}
  else if(id==='wFilm'){stop();twinClose();liveSet(false)}else if(id==='wLive'){stop();twinClose();liveSet(true)}else if(id==='w3d')stop();
},true);
