// ---------- home 4503: the story home, Creek Waters 2, level 45, west corner ----------
// Layout and position come from the 3D model (twin.js). No asking price is public: its value is worked out from the tower's own
// registered 3-bed sales (Raed, 4 Dec: real data over DEMO).
const H45R=twLayout('03').rooms.map(r=>{const w=r[3]-r[2],d=r[5]-r[4];return {k:r[0],n:r[1],w,d,a:w*d}});
const H45CMP=[['1 May 2026',3881900,1848],['12 Dec 2025',3807888,1848],['8 Dec 2025',4524888,1857],['30 Sep 2025',3550000,1598],['6 Aug 2025',3250000,1598]];   // Creek Waters 2, 3-bed, DLD (Property Finder); the 1,598 ft² homes are on levels 39–48
const H45PS=H45CMP.map(x=>x[1]/x[2]).sort((a,b)=>a-b);   // AED/ft², low to high
const H45U=twUnit('03'),H45FT=H45U.ft,H45PSF=Math.round(H45PS[2]/10)*10,H45V=Math.round(H45PSF*H45FT/1e4)*1e4;   // the median AED/ft² × 1,552 ft²
const H45Y=Math.round(twY(TWT[0],45));   // floor height above the ground, m
Object.assign(MET,{
  h45Pos:{t:'Where home 4503 sits',v:`Level 45 of 54 · ≈${H45Y} m`,g:'model',
    r:[['Tower','Creek Waters 2 · 54 floors'],['Level','45'],['Floor height',`≈${H45Y} m above the ground`],['Place on the floor','the west corner'],['Floor to floor','3.35 m']],
    h:'From the 3D model: a 4.2 m lobby, then 3.35 m a floor.',s:['geo','dub2']},
  h45Home:{t:'Home 4503',v:`${H45U.type} · ${fmI(H45FT)} ft²`,g:'model',
    r:[['Type','3 bedrooms'],['Size',`${fmI(H45FT)} ft² · ${Math.round(H45FT/10.764)} m²`],['Corner','west: glass on the south-west and north-west sides'],['Faces','Burj Khalifa and the Creek'],['On the floor','home 03 of 8']],
    n:'Size and layout are the 3D model\'s. Check them against the developer\'s floor plan.',s:['geo']},
  h45Plate:{t:'Level 45',v:'8 homes',g:'model',r:()=>TWU.map(u=>['45'+u.no,`${u.type} · ${fmI(u.ft)} ft² · ${u.face}`]),s:['geo']},
  h45Layout:{t:'Layout of 4503',v:'3 bedrooms · 10 spaces',g:'model',r:()=>H45R.map(r=>[r.n,`${r.w.toFixed(1)} × ${r.d.toFixed(1)} m · ${r.a.toFixed(1)} m²`]),
    n:'Room rectangles of the 3D model\'s plate; walls are drawn on the centre lines.',s:['geo']},
  h45Living:{t:'Living & dining',v:'45 m²',g:'model',r:[['Size','7.5 × 6.0 m'],['Glass','two sides, the corner'],['Ceiling','3.0 m']],s:['geo']},
  h45Price:{t:'Value of 4503',v:fmM(H45V),g:'calc',
    r:()=>{const cw=ciBeds('Creek Waters',3),c2=ciBeds('Creek Waters 2',3);return [['Worked out',`${fmI(H45FT)} ft² × AED ${fmI(H45PSF)}/ft²`],
      ['AED/ft²','the median of 5 registered 3-bed sales in this tower, Aug 2025–May 2026'],['Those sales',`AED ${fmI(Math.round(H45PS[0]))}–${fmI(Math.round(H45PS[4]))}/ft² · two on levels 39–48`],
      ...(c2?[['3-beds, Creek Waters 2, Jan–Oct 2026',`AED ${fmI(c2[3])}/ft² · ${c2[1]} sales`]]:[]),...(cw?[['3-beds, Creek Waters, Jan–Oct 2026',`AED ${fmI(cw[3])}/ft² · ${cw[1]} sales`]]:[]),
      ['2 BR asks in the tower','AED 2,432–2,802/ft² · listings, not sales']]},
    n:'No asking price is public for 4503. This is a value from registered sales, not an offer; the corner, the height and the view can move it.',s:['pfcw2','cifs','dub3']},
  h45Face:{t:'Which way 4503 faces',v:'West · Burj Khalifa at 259°',g:'calc',
    r:[['South-west glass','faces 234°'],['North-west glass','faces 324°'],['Burj Khalifa','259° W · 7.5 km'],['Dubai Creek','283° WNW · 0.9 km'],['Qibla','258° WSW, within 1° of the Burj']],s:['geo']}
});
Object.assign(MET.glass,{t:'Direct sun on the home\'s glass',w:'When the sun can shine straight onto the glass of 4503: the south-west and north-west sides of the corner.',
  h:'NOAA sun position every 2 minutes against both facade directions. A west corner takes the sun from early afternoon until sunset.',n:'Unobstructed geometry: other towers can cut the low sun.'});
MET.sunNow.r=()=>{const s=sunSel();return [['Time',fmT(s.t)+(S.sunMin==null?' (now)':' (slider)')],['Altitude',`${s.el.toFixed(1)}°`],['Azimuth',`${s.az.toFixed(1)}° ${card(s.az)}`],['On the home\'s glass',glassLit(s)?'yes':'no']]};

// the panel for the four stops of the descent into 4503 (layers 4 to 7)
function intel45(j,K,X){
  const D=day(),s=sunSel();
  if(j===3){
    K.push(kp('land','54','floors','Creek Waters 2','≈196 m to the crown',Mm('cw2Floors')),kp('land','45','th','Home 4503',`≈${H45Y} m up · west corner`,Mm('h45Pos')),
      kp('land',tvs('cw2Prog'),'','Construction',tvs('cw2State'),Mm('cw2Time')),kp('land','Dec 2027','','Handover',tvs('hand'),Mm('cw2Prog')));
    X.push(sec('T3-home','land','Where the home is','level 45 · west corner',rw('Level','45 of 54','',Mm('h45Pos'))+rw('Height',`≈${H45Y} m above the ground`,'',Mm('h45Pos'))+rw('Corner','west, glass on two sides','',Mm('h45Face'))+rw('Faces','Burj Khalifa and the Creek','',Mm('h45Face')),['geo']));
    X.push(sec('T3-tw','land','The tower','54 floors · ≈196 m',rw('Height','≈196 m','',Mm('cw2H'))+rw('Floors','54','',Mm('cw2Floors'))+rw('Homes a floor','8','',Mm('h45Plate'))+rw('Developer','Emaar','',Mm('cw2Dev')),['dub1','dub2','geo']));
    X.push(sec('T3-bd','land','Construction',`${tvs('cw2Prog')} built · Dec 2027`,`<div class="pg" style="--c:var(--land)"><i data-w="82"></i></div>`+rw('Progress','82%, Jul 2026','74% in April 2026.',Mm('cw2Prog'))+rw('Handover','Dec 2027 · '+tvs('hand'),'',Mm('cw2Prog')),['dub1','dub2']));
    X.push(sunSec(3,'sun','Sun on the tower'));
  }
  if(j===4){
    K.push(kp('land','3','BR','Home 4503','west corner · level 45',Mm('h45Home')),kp('land',cu(H45FT),'ft²','Size',`${Math.round(H45FT/10.764)} m² · 3D model`,Mm('h45Home')),
      kp('mkt',fmM(H45V),'','Value',`from sales · AED ${fmI(H45PSF)}/ft²`,Mm('h45Price')),kp('sun','259°','W','Faces','Burj Khalifa',Mm('h45Face')));
    X.push(sec('F4-fl','land','Level 45','8 homes · 4503 the corner',rw('Homes on the floor','8','',Mm('h45Plate'))+rw('4503',`3 bedrooms · ${fmI(H45FT)} ft²`,'The west corner: glass on the south-west and north-west.',Mm('h45Home'))+rw('Next door','4502 one bedroom · 4504 two bedrooms','',Mm('h45Plate')),['geo']));
    X.push(sec('F4-px','mkt','Value',`${fmM(H45V)} · from sales`,rw('Value',`AED ${fmI(H45PSF)}/ft² · ${fmM(H45V)}`,'The median of 5 three-bed sales in the tower.',Mm('h45Price'))+rw('2 BR asks in the tower','AED 2,432–2,802/ft²','2026 listings.',Mm('cw2Ask'))+rw('Creek Harbour median','AED 2,238/ft²','',Mm('areaMed')),['pfcw2','cifs','dub3']));
    X.push(sunSec(4,'sun','Sun and light'));
  }
  if(j===5){
    K.push(kp('land','3','BR','Bedrooms','walk-in · 2 baths',Mm('h45Layout')),kp('land','45','m²','Living & dining','7.5 × 6.0 m',Mm('h45Living')),
      kp('land','2','sides','Corner glass','south-west and north-west',Mm('h45Face')),kp('sun',glassLit(s)?'Yes':'No','','Sun on the glass',`at ${fmT(s.t)}`,Mm('sunNow')));
    const rooms=H45R.map(r=>[r.n,Math.round(r.a*10)/10,r.k==='living']).sort((a,b)=>b[1]-a[1]);
    X.push(sec('H5-lay','land','Layout',`${fmI(H45FT)} ft² · 10 spaces`,`<div class="brs" ${Mm('h45Layout')} role="button" tabindex="0">${bars('land',rooms,' m²',1)}</div>`+rw('Ceiling','3.0 m','',Mm('h45Living')),['geo']));
    X.push(sec('H5-pic','land','About the picture','AI render',sg('The interior is an AI render of the finished home, made from the 3D model\'s plan. Furniture and finishes are illustrative.'),['geo']));
    X.push(sunSec(5,'sun','Light today'));
  }
  if(j===6){
    K.push(kp('land','7.5','km','Burj Khalifa','259° W · in the view',Pp('burj')),kp('land',String(H45Y),'m','Eye height','level 45',Mm('h45Pos')),
      kp('sun',fmT(D.set),'','Sunset',`in the view · ${fmB(D.setAz)}`,Mm('sunT')),kp('water','0.9','km','Dubai Creek','283° WNW',Pp('creek')));
    X.push(sec('V6-vw','land','In the view','Burj Khalifa · 259°',pr('burj')+pr('m_dt','Downtown')+pr('difc')+pr('frame')+pr('creek')+pr('rak')+rw('Qibla','258° WSW','Within 1° of the line to Burj Khalifa.',Mm('qibla')),['geo','wikiburj']));
    X.push(sunSec(6,'sun','Sun and sunset'));
    X.push(sec('V6-rm','land','What comes next','the roadmap',`<button class="lk" data-act="road">Open the roadmap →</button>`,[]));
  }
}
// the tag beside the subject at those stops
function hero45(j,kk){
  const t=S.t,D=day(),s=sunSel();
  if(j===3)return kk('The tower')+`<h3>Creek Waters 2 · 54 floors</h3><div class="hb"><div class="tw45"><i style="height:${(45/54*100).toFixed(1)}%"></i></div><div><p class="big2">Level 45</p><p class="sub">home 4503 · ≈${H45Y} m up</p><p class="sub">${TV.cw2State(t)}</p></div></div>`+
    `<dl><dt>Handover</dt><dd>Dec 2027 · ${TV.hand(t)}</dd><dt>Corner</dt><dd>west · Burj Khalifa</dd></dl>`+htag(['model','pub']);
  if(j===4)return kk('Home 4503')+`<h3>3 bedrooms · ${fmI(H45FT)} ft²</h3><div class="hb"><div><p class="big">${fmM(H45V)}</p><p class="sub">value from sales · AED ${fmI(H45PSF)}/ft²</p></div></div>`+
    `<dl><dt>Corner</dt><dd>west · glass on two sides</dd><dt>Faces</dt><dd>Burj Khalifa 259°</dd></dl>`+htag(['calc','model']);
  if(j===5)return kk('Inside 4503')+`<h3>Living & dining · 45 m²</h3><dl><dt>Bedrooms</dt><dd>3 · walk-in</dd><dt>Glass</dt><dd>corner, two sides</dd><dt>Sun on it</dt><dd>${winTxt(D.glass)}</dd></dl>`+htag(['model']);
  return kk('View axis')+`<h3>Burj Khalifa · 259° W</h3><dl><dt>Distance</dt><dd>7.5 km</dd><dt>Sunset</dt><dd>${fmT(D.set)} · ${fmB(D.setAz)}</dd><dt>At ${fmT(s.t)}</dt><dd>${glassLit(s)?'sun on the glass':'no direct sun'}</dd></dl>`+htag(['calc']);
}

boot();   // start the lens now that home 4503's data exists
