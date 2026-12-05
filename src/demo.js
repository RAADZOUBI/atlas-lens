// ---------- v4 demo data for the design pass ----------
// Every series here is tagged DEMO unless a point is a published anchor (marked real).
// The data phase replaces these with DLD engine output.
const T0=2007,T1=2032;
const NOWT=(()=>{const d=new Date(Date.now()+4*3600e3),y=d.getUTCFullYear(),a=Date.UTC(y,0,1),b=Date.UTC(y+1,0,1);return y+(d.getTime()-4*3600e3-a)/(b-a)})();
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmY=t=>{const y=Math.floor(t),m=Math.min(11,Math.floor((t-y)*12+1e-9));return MON[m]+' '+y};
const fmQ=t=>{const y=Math.floor(t);return 'Q'+(Math.min(3,Math.floor((t-y)*4))+1)+' '+y};
const qT=(y,q)=>y+(q-1)/4+.125;
// piecewise-linear value of a [[t,v,...]] series at t (column k), clamped at the ends
const sAt=(S,t,k=1)=>{if(t<=S[0][0])return S[0][k];const n=S.length;if(t>=S[n-1][0])return S[n-1][k];for(let i=1;i<n;i++)if(t<=S[i][0]){const a=S[i-1],b=S[i],f=(t-a[0])/(b[0]-a[0]);return a[k]+(b[k]-a[k])*f}return S[n-1][k]};
const fmM=v=>'AED '+(v/1e6).toFixed(2)+'M';

// Dubai: sales value by year, AED billions. 2025 is the published DLD total; the rest is demo shape.
const DUBY=[[2007,220],[2008,300],[2009,110],[2010,120],[2011,125],[2012,150],[2013,235],[2014,245],[2015,210],[2016,245],[2017,285],[2018,230],[2019,225],[2020,205],[2021,300],[2022,528],[2023,634],[2024,761],[2025,917],[2026,860]];
const DUBF=[[2026,860,860,860],[2027,880,800,950],[2028,920,800,1040],[2029,980,820,1140],[2030,1040,850,1240],[2031,1100,870,1340],[2032,1180,900,1460]];
function dubAt(t){
  const y=Math.min(2032,Math.floor(t));
  if(y<=2026){const v=DUBY.find(r=>r[0]===y)||DUBY[0],p=DUBY.find(r=>r[0]===y-1);return {y,v:v[1],ch:p?(v[1]/p[1]-1)*100:null,real:y===2025,lab:y===2026?'2026 · demo full-year estimate':String(y)}}
  const f=DUBF.find(r=>r[0]===y);return {y,v:f[1],lo:f[2],hi:f[3],ch:null,fut:true,lab:y+' · forecast'};
}

// Creek Harbour: average AED/ft² by quarter. Real = Metropolitan published averages.
const CHQR=[[qT(2024,3),2171],[qT(2024,4),2282],[qT(2025,1),2256],[qT(2025,2),2297],[qT(2025,3),2364],[qT(2026,1),2446],[qT(2026,3),2300]];
const CHQD=[[qT(2016,1),1650],[qT(2016,3),1700],[qT(2017,2),1720],[qT(2017,4),1660],[qT(2018,3),1560],[qT(2019,2),1440],[qT(2019,4),1380],[qT(2020,2),1250],[qT(2020,4),1290],[qT(2021,2),1400],[qT(2021,4),1520],[qT(2022,2),1700],[qT(2022,4),1820],[qT(2023,2),1950],[qT(2023,4),2040],[qT(2024,2),2120]];
const CHQ=[...CHQD,...CHQR].sort((a,b)=>a[0]-b[0]);
const CHL=CHQ[CHQ.length-1][0];
const CHF=(()=>{const P=[[CHL,2300],[qT(2027,2),2260],[qT(2027,4),2240],[qT(2028,2),2270],[qT(2028,4),2320],[qT(2029,3),2420],[qT(2030,2),2480],[qT(2031,2),2560],[qT(2032,4),2650]];return P.map(([t,v])=>{const w=.03+.028*Math.max(0,t-CHL);return [t,v,Math.round(v*(1-w)),Math.round(v*(1+w))]})})();
function chAt(t){
  if(t<CHQ[0][0])return {v:null,lab:'before launch'};
  if(t<=CHL){const v=sAt(CHQ,t),r=CHQR.find(p=>Math.abs(p[0]-t)<.13);return {v,real:!!r,lab:fmQ(t)+(r?'':' · demo'),ch:t-1>=CHQ[0][0]?(v/sAt(CHQ,t-1)-1)*100:null}}
  return {v:sAt(CHF,t),lo:sAt(CHF,t,2),hi:sAt(CHF,t,3),fut:true,lab:fmQ(t)+' · forecast',ch:(sAt(CHF,t)/(t-1<=CHL?sAt(CHQ,t-1):sAt(CHF,t-1))-1)*100};
}
// sales count per quarter (demo shape with a fixed seed)
const CHV=(()=>{let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};const A={2016:820,2017:700,2018:450,2019:380,2020:300,2021:650,2022:1100,2023:1500,2024:1800,2025:2100,2026:1600};const r=[];for(let y=2016;y<=2026;y++)for(let q=1;q<=4;q++){if(y===2026&&q>3)break;r.push([qT(y,q),Math.round(A[y]/4*(.82+rnd()*.36))])}return r})();
// handovers per year in the district: scheduled vs likely (demo), and the yearly absorption it can take
const CHS=[[2018,800,700],[2019,1500,1100],[2020,2200,1400],[2021,1800,1500],[2022,2100,1700],[2023,2600,1900],[2024,3200,2300],[2025,3800,2700],[2026,5200,3400],[2027,7400,4700],[2028,6100,5200],[2029,3900,4300],[2030,2500,3000],[2031,1400,2000],[2032,900,1200]];
const ABSORB=3000;

// Creek Waters 2: build progress (74% and 82% are DLD inspections), sales, price path, forecast
const CW2PH=[[2023.75,0],[2024.5,18],[2025.25,45],[2025.75,60],[2026.29,74],[2026.54,82],[Math.max(2026.55,NOWT),82]];
const CW2PF=[[Math.max(2026.55,NOWT),82],[2027.25,92],[2027.7,98],[2027.92,100]];
const CW2PR=[[2026.29,74],[2026.54,82]];
const CW2S=[[2023.33,0],[2023.36,38],[2023.6,61],[2023.9,74],[2024.5,86],[2025.5,94],[2026.5,97],[2027.92,100]];
const CW2X=[[2023.33,2050],[2024.5,2260],[2025.5,2420],[NOWT,2617]];
const CW2F=[[NOWT,2617,2617,2617],[2027.92,2700,2450,2950],[2030,2850,2450,3250],[2032,3000,2500,3500]];
const HANDOVER=2027.92,LAUNCH=2023.33,BUILD0=2023.75,BLUE=2029.69;
const CW2MIX=[['1 BR',28],['2 BR',42],['3 BR',22],['4 BR +',8]];
const SCORE=[['Asset',7.6,.35],['Pulse',6.8,.25],['Alpha',7.2,.2],['Life',7.6,.2]];
const ATLAS=SCORE.reduce((s,a)=>s+a[1]*a[2],0);
const cw2Prog=t=>t<BUILD0?0:Math.round(t<=NOWT?sAt(CW2PH,t):sAt(CW2PF,t));
// Creek Waters (phase one): a demo build curve, a little ahead of CW2, with handover in Q3 2027
const CW1PH=[[2023.6,0],[2024.4,21],[2025.2,48],[2025.7,63],[2026.29,76],[Math.max(2026.55,NOWT),84]];
const CW1PF=[[Math.max(2026.55,NOWT),84],[2027.2,96],[2027.6,100]];
const HANDOVER1=2027.67,BUILD1=2023.6;
const cw1Prog=t=>t<BUILD1?0:Math.round(t<=NOWT?sAt(CW1PH,t):sAt(CW1PF,t));
// a tower's share built at time t, 0 to 1 (1 from handover on)
const towerProg=(id,t)=>id==='cw1'?(t>=HANDOVER1?1:cw1Prog(t)/100):(t>=HANDOVER?1:cw2Prog(t)/100);
// how a tower stands at time t: the structure leads (topped out at 62%), the glass follows from 25% (closed at 85%),
// the crane leaves at 90%, the crown goes on from 92%. A demo build sequence shaped round the progress figure.
function towerBuild(id,t){
  const p=towerProg(id,t),c=v=>Math.max(0,Math.min(1,v));
  return {p,fr:c(p/.62),gl:c((p-.25)/.6),crown:p>=.92,crane:p>0&&p<.9,done:p>=1};
}
const progTxt=(id,t)=>t<LAUNCH?'not launched':t<(id==='cw1'?BUILD1:BUILD0)?'not started':t>=(id==='cw1'?HANDOVER1:HANDOVER)?'handed over':`${Math.round(towerProg(id,t)*100)}% built`;
const cw2Sold=t=>t<LAUNCH?0:Math.round(sAt(CW2S,t));
const cw2Px=t=>t<LAUNCH?null:t<=NOWT?sAt(CW2X,t):sAt(CW2F,t);

// Unit B203: price steps, model value over time, comparables, 10/80/10 plan, yield
const FT2=1121,AREA=2238,PREM=246,VIEW=36,UPSF=AREA+PREM+VIEW,UVAL=UPSF*FT2,RENT=139611;
const UREL=UPSF/2617;
const unitAt=t=>{if(t<LAUNCH)return null;if(t<=NOWT)return {v:sAt(CW2X,t)*UREL*FT2};return {v:sAt(CW2F,t)*UREL*FT2,lo:sAt(CW2F,t,2)*UREL*FT2,hi:sAt(CW2F,t,3)*UREL*FT2,fut:true}};
const COMPS=[[1054,2180],[1098,2310],[1120,2250],[1140,2420],[1165,2380],[1190,2520],[1213,2432,1],[1249,2802,1],[1262,2290],[1288,2610],[1305,2360],[1340,2470]];
const CASH=[[2023.33,10,'Booking'],[2023.83,10],[2024.33,10],[2024.83,10],[2025.33,10],[2025.83,10],[2026.33,10],[2026.83,10],[2027.33,10],[2027.92,10,'Handover']];
const paidAt=t=>CASH.reduce((s,c)=>s+(c[0]<=t?c[1]:0),0);

// Creekside Park: what is within a 5 and 10 minute walk (demo), and the Life Score parts (demo)
const LIFE=[['Cafés and dining',4,14],['Fitness and pools',2,4],['Parks and beach',2,3],['Groceries',1,3],['Schools, nurseries',0,2],['Health',0,1]];
const LIFES=[['Green and water',9.2],['Walkability',8.6],['Daily needs',7.4],['Transit',7.0],['Schools',6.8],['Health',6.5]];
const lifeAt=t=>{const r=LIFES.map(a=>a[0]==='Transit'&&t>=BLUE?[a[0],8.4]:a);return {parts:r,v:r.reduce((s,a)=>s+a[1],0)/r.length}};

// the time rail: things that happened, and things that are scheduled
const EVT=[
  {t:2008.71,n:'Global financial crisis',k:'hist'},
  {t:2020.2,n:'Pandemic',k:'hist'},
  {t:2021.75,n:'Expo 2020 opens',k:'hist'},
  {t:LAUNCH,n:'Creek Waters 2 launches',k:'proj',j:2},
  {t:2026.54,n:'Creek Waters 2 82% built',k:'proj',j:2},
  {t:HANDOVER,n:'Creek Waters 2 handover',k:'proj',j:2},
  {t:BLUE,n:'Blue Line opens',k:'move',j:1},
  {t:2032,n:'DWC airport Phase 1',k:'move',j:0}
];
const relT=(t,at)=>{const d=at-t;if(Math.abs(d)<1/24)return 'now';const m=Math.round(Math.abs(d)*12);const s=m>=24?(Math.abs(d)).toFixed(1)+' years':m+(m===1?' month':' months');return d>0?'in '+s:s+' ago'};

// time-bound values: elements with data-tv re-read these as the rail moves
const TV={
  tLabel:t=>fmY(t),
  dubVal:t=>{const a=dubAt(t);return 'AED '+fmI(a.v)+'B'},
  dubLab:t=>dubAt(t).lab,
  dubCh:t=>{const a=dubAt(t);return a.fut?`range ${fmI(a.lo)}–${fmI(a.hi)}B`:a.ch==null?'—':pct(a.ch)+' on the year'},
  chPx:t=>{const a=chAt(t);return a.v==null?'—':'AED '+fmI(a.v)},
  chLab:t=>chAt(t).lab,
  chCh:t=>{const a=chAt(t);return a.v==null?'—':a.fut?`range ${fmI(a.lo)}–${fmI(a.hi)}`:a.ch==null?'—':pct(a.ch)+' on the year'},
  chHand:t=>{const y=Math.floor(clamp(t,2018,2032)),r=CHS.find(a=>a[0]===y);return fmI(r[2])+' homes in '+y},
  cw2Prog:t=>t>=HANDOVER?'100%':cw2Prog(t)+'%',
  cw2State:t=>t<LAUNCH?'Not launched':t<BUILD0?'Launched, not started':t>=HANDOVER?'Handed over':t>=2026.54&&t<=NOWT+.01?'Last DLD inspection, Jul 2026':t>NOWT?'Forecast progress':'Under construction',
  cw2Sold:t=>cw2Sold(t)+'%',
  cw2Px:t=>{const v=cw2Px(t);return v==null?'—':'AED '+fmI(v)+'/ft²'},
  hand:t=>t>=HANDOVER?'handed over':relT(t,HANDOVER),
  blue:t=>t>=BLUE?'open since Sep 2029':'opens '+relT(t,BLUE),
  life:t=>lifeAt(t).v.toFixed(1),
  uVal:t=>{const a=unitAt(t);return a?fmM(a.v):'not launched'},
  uLab:t=>{const a=unitAt(t);return !a?fmY(t):a.fut?'Forecast · '+fmY(t):(Math.abs(t-NOWT)<.02?'Model value · now':'Model value · '+fmY(t))},
  uRange:t=>{const a=unitAt(t);return !a?'—':a.fut?fmM(a.lo)+' – '+fmM(a.hi):'AED 2.51M – 3.14M'},
  paid:t=>paidAt(t)+'%',
  paidAmt:t=>'AED '+fmI(UVAL*paidAt(t)/100)
};

// sources and data cards for the demo series
Object.assign(SRCS,{
  demo:['Demo data for the design pass, replaced by DLD engine output in the data phase',''],
  avw:['Aviation Week, DXB traffic down 28.1% in the first nine months of 2026 (19 Nov 2026)','https://aviationweek.com/air-transport/airports-networks/dubais-35b-mega-airport-gathers-pace-dxb-traffic-slumps-28'],
  gndwc:['Gulf News, Al Maktoum airport Phase 1 on track for 2032','https://gulfnews.com/business/aviation/dubais-al-maktoum-airport-expansion-on-track-for-2032-launch-1.500574719']
});
TAGS.demo=['Demo data','#f472b6'];
const DEMOH='Demo series made for the design pass. In the data phase the engine computes it from DLD transactions, and this card shows that method instead.';
Object.assign(MET,{
  dubSeries:{t:'Dubai property sales by year',v:()=>`<span data-tv="dubVal">${TV.dubVal(S.t)}</span>`,g:'demo',p:'2007 to 2032',w:'Total value of property sales each year, with a forecast range after 2026. The 2025 total (AED 917B) is the published DLD figure; every other year is demo.',
    x:()=>chDub(150),r:()=>[...DUBY.slice(-6).map(r=>[String(r[0]),'AED '+fmI(r[1])+'B'+(r[0]===2025?' · published':' · demo')]),...DUBF.slice(1,4).map(r=>[r[0]+' forecast',`AED ${fmI(r[1])}B (${fmI(r[2])}–${fmI(r[3])})`])],h:DEMOH,s:['dld','demo']},
  chPriceT:{t:'Creek Harbour price over time',v:()=>`<span data-tv="chPx">${TV.chPx(S.t)}</span>/ft²`,g:'demo',p:'Q1 2016 to Q4 2032',w:'Average AED per square foot by quarter, then a forecast range. Filled dots are published Metropolitan averages; the rest of the line is demo.',
    x:()=>chCH(150),r:()=>[...CHQR.map(r=>[fmQ(r[0]),'AED '+fmI(r[1])+' · published']),['Forecast, Q4 2027','AED '+fmI(sAt(CHF,qT(2027,4)))+' (range '+fmI(sAt(CHF,qT(2027,4),2))+'–'+fmI(sAt(CHF,qT(2027,4),3))+')'],['Forecast, Q3 2029','AED '+fmI(sAt(CHF,qT(2029,3)))+' (Blue Line opens)']],h:DEMOH,n:'Q4 2025 and Q2 2026 were not published as quarters, so the line bridges them.',s:['mpq3','mph1','demo']},
  chVolume:{t:'Creek Harbour sales per quarter',v:()=>fmI(CHV[CHV.length-1][1])+' in Q3 2026',g:'demo',p:'2016 to Q3 2026',w:'How many homes changed hands each quarter: the speed of the market, which the engine calls Pulse.',x:()=>chVol(130),r:()=>CHV.slice(-6).map(r=>[fmQ(r[0]),fmI(r[1])+' sales']),h:DEMOH,s:['demo']},
  chSupply:{t:'Supply wave, Creek Harbour',v:()=>`<span data-tv="chHand">${TV.chHand(S.t)}</span>`,g:'demo',p:'2018 to 2032',w:'Homes handing over each year: what developers scheduled, what is likely to arrive given past delivery rates, and how many the district absorbs in a year.',
    x:()=>chSup(150),r:()=>CHS.filter(r=>r[0]>=2025&&r[0]<=2030).map(r=>[String(r[0]),fmI(r[1])+' scheduled · '+fmI(r[2])+' likely']).concat([['Absorbed per year',fmI(ABSORB)+' homes']]),h:DEMOH,n:'Published Dubai-wide counts for 2027 differ by more than twice between sources, which is why scheduled and likely are shown apart.',s:['demo']},
  cw2Time:{t:'Creek Waters 2: build and sales',v:()=>`<span data-tv="cw2Prog">${TV.cw2Prog(S.t)}</span> built · <span data-tv="cw2Sold">${TV.cw2Sold(S.t)}</span> sold`,g:'demo',p:'Q2 2023 to Dec 2027',w:'Construction progress and the share of units sold since launch. The 74% (April 2026) and 82% (July 2026) points are DLD inspections; the rest is demo.',
    x:()=>chCW2(150),r:()=>[['Launch','Q2 2023'],['DLD inspection','74%, April 2026 · published'],['DLD inspection','82%, July 2026 · published'],['Handover','December 2027 · published'],['Sold at launch','38% · demo'],['Sold now','97% · demo']],h:DEMOH,s:['dub1','dub2','demo']},
  cw2PriceT:{t:'Creek Waters 2 price path',v:()=>`<span data-tv="cw2Px">${TV.cw2Px(S.t)}</span>`,g:'demo',p:'Launch to 2032',w:'AED per square foot from launch to today\'s listing asks, then a forecast range through handover.',x:()=>chCW2P(150),
    r:()=>[['At launch, Q2 2023','AED 2,050/ft² · demo'],['Listing asks, 2026','AED 2,432–2,802/ft² · published'],['At handover, Dec 2027','AED 2,700/ft² (2,450–2,950) · demo'],['2032','AED 3,000/ft² (2,500–3,500) · demo']],h:DEMOH,s:['dub3','dub4','demo']},
  cw2Mix:{t:'Creek Waters 2 unit mix',v:'42% two-bedroom',g:'demo',p:'All units',w:'Share of units by bedroom count.',x:()=>chDonut(CW2MIX,{c:'land',u:'%'}),r:()=>CW2MIX.map(r=>[r[0],r[1]+'%']),h:DEMOH,s:['dub2','demo']},
  cw2Score:{t:'Atlas Score, Creek Waters 2',v:()=>ATLAS.toFixed(1)+' / 10',g:'demo',p:'Demo scores',w:'The engine\'s composite score and its four parts. The weights are the engine\'s own; the scores are demo.',x:()=>chSpider(SCORE),
    r:()=>[...SCORE.map(r=>[r[0]+' × '+Math.round(r[2]*100)+'%',r[1].toFixed(1)]),['Atlas Score',ATLAS.toFixed(2)]],h:'Composite = Asset × 35% + Pulse × 25% + Alpha × 20% + Life × 20%. Gravity is one input inside Alpha. '+DEMOH,s:['demo']},
  lifeRadius:{t:'Within a 5 and 10 minute walk',v:()=>LIFE.reduce((s,r)=>s+r[2],0)+' places in 10 minutes',g:'demo',p:'From the unit',w:'Places reachable on foot from B203, at 80 m a minute.',x:()=>chLife(),r:()=>LIFE.map(r=>[r[0],r[1]+' in 5 min · '+r[2]+' in 10 min']),h:DEMOH,s:['demo']},
  lifeScore:{t:'Life Score, Creekside Park',v:()=>`<span data-tv="life">${TV.life(S.t)}</span> / 10`,g:'demo',p:'Demo parts',w:'How well daily life works from this spot. Transit rises when the Blue Line opens in September 2029.',x:()=>chParts(lifeAt(S.t).parts,'life'),r:()=>lifeAt(S.t).parts.map(r=>[r[0],r[1].toFixed(1)]),h:DEMOH,s:['demo','ktblue']},
  unitSteps:{t:'Price steps to B203',v:()=>'AED '+fmI(UPSF)+'/ft² · '+fmM(UVAL),g:'demo',p:'Now',w:'How the unit\'s price builds up from the area median.',x:()=>chSteps(),r:()=>[['Creek Harbour median','AED 2,238/ft² · published'],['Creek Waters 2 premium','+AED 246/ft² · demo'],['Floor and view','+AED 36/ft² · demo'],['B203',`AED ${fmI(UPSF)}/ft² × ${fmI(FT2)} ft² = ${fmM(UVAL)}`]],h:DEMOH,s:['wgavg','demo']},
  unitComps:{t:'Comparables, 2 BR in Creek Harbour',v:()=>'B203 at AED '+fmI(UPSF)+'/ft²',g:'demo',p:'Recent asks and sales',w:'Each dot is a two-bedroom unit by size and price per square foot. Ringed dots are Creek Waters 2 listing asks.',x:()=>chComps(),
    r:()=>COMPS.map(r=>[fmI(r[0])+' ft²','AED '+fmI(r[1])+'/ft²'+(r[2]?' · published ask':' · demo')]),h:DEMOH,s:['dub3','dub4','demo']},
  unitCash:{t:'Payment plan, 10 / 80 / 10',v:()=>`<span data-tv="paid">${TV.paid(S.t)}</span> paid`,g:'demo',p:'Booking to handover',w:'What a launch buyer pays over time on the published 10/80/10 plan: 10% at booking, 80% during construction, 10% at handover. The instalment dates and amounts are demo.',
    x:()=>chCash(),r:()=>CASH.map(r=>[fmY(r[0])+(r[2]?' · '+r[2]:''),r[1]+'% · AED '+fmI(UVAL*r[1]/100)]),h:DEMOH,s:['dub2','demo']},
  unitYieldT:{t:'Gross yield, B203',v:(RENT/UVAL*100).toFixed(1)+'%',g:'demo',p:'Now',w:'Yearly rent over the model value.',x:()=>chGauge(RENT/UVAL*100),r:()=>[['2 BR rent, Creek Harbour','AED 139,611 a year · published'],['Model value',fmM(UVAL)+' · demo'],['Gross yield',(RENT/UVAL*100).toFixed(2)+'%']],h:'Rent divided by the model value. '+DEMOH,s:['mpq3','demo']},
  unitValueT:{t:'B203 value over time',v:()=>`<span data-tv="uVal">${TV.uVal(S.t)}</span>`,g:'demo',p:'Launch to 2032',w:'The model value of the unit at the date on the time rail, with a range after today.',x:()=>chUnitV(150),r:()=>[['At launch',fmM(2050*UREL*FT2)],['Now',fmM(UVAL)],['At handover',fmM(sAt(CW2F,HANDOVER)*UREL*FT2)+' ('+fmM(sAt(CW2F,HANDOVER,2)*UREL*FT2)+' – '+fmM(sAt(CW2F,HANDOVER,3)*UREL*FT2)+')'],['2032',fmM(3000*UREL*FT2)]],h:DEMOH,s:['demo']}
});
// airport card: the February forecast no longer holds
Object.assign(MET.dxb2025,{
  r:[['2025','95.2M, +3.1%'],['Jan–Sep 2026','50.4M, −28.1%, after disruptions earlier in the year'],['December 2025','8.7M, a monthly record'],['Q4 2025','25.1M, +5.9%'],['Bags handled','86.75M, +4.95%'],['Network','291 destinations, 110 countries, 108 airlines'],['Load factor','77.6%'],['Forecast made in Feb 2026','99.5M, no longer likely'],['Top markets','India 11.9M · Saudi 7.5M · UK 6.3M · Pakistan 4.3M · USA 3.3M'],['After 2032','traffic moves to Al Maktoum International (150M a year in its first phase)']],
  c:{k:'line',u:'M',d:[['2018',89.1],['2019',86.3],['2023',86.9],['2024',92.3],['2025',95.2]]},
  n:'The February 2026 forecast of 99.5M no longer holds: DXB handled 50.4M in the first nine months of 2026, down 28.1%.',
  s:['dmo','avw','tndxb','gndxb','mddxb','apdxb','rte']
});

// ---------- v4 phase B: Gravity (committed money moving between districts) — demo ----------
const GD=[
  {id:'downtown',poi:'burj',n:'Downtown',g:[[2014,80],[2018,60],[2020,50],[2022,70],[2024,72],[2026,64],[2030,60],[2032,58]],yld:5.2,life:8.4,liq:9.0},
  {id:'bb',poi:'m_bb',n:'Business Bay',g:[[2014,70],[2018,55],[2020,48],[2022,75],[2024,78],[2026,66],[2030,62],[2032,60]],yld:6.1,life:7.2,liq:9.2},
  {id:'difc',poi:'difc',n:'DIFC',g:[[2014,55],[2020,45],[2023,60],[2026,58],[2030,56],[2032,55]],yld:5.6,life:7.8,liq:7.0},
  {id:'marina',poi:'marina',n:'Dubai Marina',g:[[2014,75],[2018,58],[2020,52],[2022,68],[2026,55],[2030,50],[2032,48]],yld:6.4,life:8.0,liq:9.4},
  {id:'jumeirah',poi:'lamer',n:'Jumeirah',g:[[2014,50],[2022,62],[2026,60],[2030,58],[2032,57]],yld:4.6,life:8.8,liq:6.0},
  {id:'jaddaf',poi:'m_jd',n:'Al Jaddaf',g:[[2014,20],[2018,30],[2022,45],[2024,58],[2026,66],[2030,70],[2032,70]],yld:7.0,life:6.6,liq:6.8},
  {id:'dch',poi:'harbour',n:'Creek Harbour',g:[[2014,30],[2016,62],[2018,50],[2020,44],[2022,72],[2024,80],[2026,74],[2027,72],[2029,84],[2032,80]],yld:5.6,life:7.6,liq:7.6},
  {id:'festival',poi:'festival',n:'Festival City',g:[[2014,35],[2020,38],[2024,46],[2026,50],[2030,54],[2032,55]],yld:6.0,life:7.6,liq:5.2},
  {id:'south',poi:'dwc',n:'Dubai South',g:[[2014,15],[2018,25],[2022,40],[2024,70],[2026,88],[2030,92],[2032,95]],yld:7.4,life:6.0,liq:7.8},
  {id:'deira',poi:'mamzar',n:'Deira',g:[[2014,40],[2020,30],[2024,38],[2026,42],[2030,46],[2032,48]],yld:7.6,life:6.4,liq:6.4}
];
const GDI=Object.fromEntries(GD.map(d=>[d.id,d]));
const GSRC=['downtown','bb','marina','difc','jumeirah','deira'];
const gAt=(d,t)=>sAt(d.g,clamp(t,2014,2032));
const gMom=(d,t)=>gAt(d,t)-gAt(d,t-1);
const arrow=m=>(m>=.5?'▲':m<=-.5?'▼':'■')+' '+Math.abs(m).toFixed(1);
function flowsAt(t){
  const D=GD.map(d=>({d,g:gAt(d,t),m:gMom(d,t)})),out=[];
  const dest=D.filter(x=>x.g>=60&&x.m>-2).sort((a,b)=>(b.g+b.m*3)-(a.g+a.m*3)).slice(0,4);
  for(const x of dest){
    const P=PI[x.d.poi].w;
    const src=D.filter(s=>s.d!==x.d&&GSRC.includes(s.d.id)&&s.g<x.g).map(s=>({s,k:Math.hypot(PI[s.d.poi].w[0]-P[0],PI[s.d.poi].w[1]-P[1])})).sort((a,b)=>a.k-b.k).slice(0,2);
    const vol=Math.max(.2,(x.g-50)*.12+x.m*.15);
    src.forEach((o,i)=>out.push({from:o.s.d,to:x.d,v:vol*(i?.4:.6)}));
  }
  return out;
}
// the four buyer lenses: each scores the same unit on what that buyer needs (weights and rules are the design; signals are demo unless tagged)
const BUY={
  investor:{n:'Investor',ask:'Capital growth',m:'vInvestor',labs:['Strong buy','Buy','Hold','Avoid']},
  yield:{n:'Yield buyer',ask:'Rental income',m:'vYield',labs:['Strong income','Good income','Thin income','Weak income']},
  enduser:{n:'End-user',ask:'A home to live in',m:'vEnduser',labs:['Strong fit','Good fit','Mixed fit','Weak fit']},
  flipper:{n:'Flipper',ask:'Resale before handover',m:'vFlipper',labs:['Strong flip','Flip possible','Window closing','Hold to handover']}
};
const VCOL=['#f1f5f9','#cbd5e1','#94a3b8','#ff8a7f'];   // layer style: strong bright, good light, thin slate, weak coral
const vBand=s=>s>=7.5?0:s>=6?1:s>=4.5?2:3;
const mTo=t=>Math.max(0,(HANDOVER-t)*12);
const supRatio=t=>{const y=Math.floor(clamp(t,2018,2031)),a=CHS.find(r=>r[0]===y),b=CHS.find(r=>r[0]===y+1)||a;return (a[2]+b[2])/(2*ABSORB)};
const liqAt=t=>sAt([[2022,7.5],[2023,8.2],[2024,7.4],[2025,5.6],[2026,2.6],[2027,3.8],[2028,5.2],[2030,6.2]],clamp(t,2022,2030));
const fwd=t=>{const a=chAt(t),b=chAt(t+2);return a.v&&b.v?(b.v/a.v-1)*100:0};
function vParts(b,t){
  const c=chAt(t),g=gAt(GDI.dch,t),gm=gMom(GDI.dch,t),u=unitAt(t),yl=u?RENT/u.v*100:RENT/UVAL*100,mo=mTo(t),sr=supRatio(t),lf=lifeAt(t).v,pd=paidAt(t),ch=c.ch==null?0:c.ch,pr=(UPSF/AREA-1)*100;
  const P=(l,v,s,w,m,tg)=>({l,v,s:clamp(s,0,10),w,m,tg:tg||'demo'});
  if(b==='investor')return [P('Price momentum',pct(ch)+' on the year',5+ch/2,.25,'chPriceT',c.real?'pub':'demo'),P('Gravity',Math.round(g)+' · '+arrow(gm)+' a year',(g-40)/6+gm/2,.25,'gravLead'),P('Supply wave',sr.toFixed(1)+'× what the area absorbs',10-(sr-1)*8,.2,'chSupply'),P('Forecast, 24 months',pct(fwd(t)),5+fwd(t)*.4,.2,'chPriceT'),P('Entry vs area',pct(pr)+' over the median',6-pr/4,.1,'unitSteps')];
  if(b==='yield')return [P('Gross yield',yl.toFixed(1)+'%',(yl-3)*3,.35,'unitYieldT'),P('Rent trend','−7% on the year (2 BR, Q3 2026)',1.5,.2,'dchQ3','pub'),P('Rent starts',t>=HANDOVER?'now, handed over':'Dec 2027 · '+relT(t,HANDOVER),t>=HANDOVER?9:9-mo/3,.15,'cw2Time'),P('Supply pressure on rents',sr.toFixed(1)+'× absorption',10-(sr-1)*8,.2,'chSupply'),P('Tenant demand (Life Score)',lf.toFixed(1)+' / 10',lf,.1,'lifeScore')];
  if(b==='enduser')return [P('Life Score',lf.toFixed(1)+' / 10',lf,.3,'lifeScore'),P('Light','morning sun, afternoon tower shade',8,.15,'glass','calc'),P('Schools within 3 km','3, two rated Very Good, one Outstanding',7,.15,'sisd','pub'),P('Commute',t>=BLUE?'DXB 10 min · Blue Line open':'DXB 10 · Downtown 15 min',t>=BLUE?8.5:7,.2,'drive','pub'),P('Move-in',t>=HANDOVER?'ready':'Dec 2027 · '+relT(t,HANDOVER),t>=HANDOVER?9:9-mo/4,.2,'cw2Time')];
  return [P('Resale liquidity',t>=2026&&t<2027?'off-plan resales −51% in H1 2026':'demo index '+liqAt(t).toFixed(1),liqAt(t),.3,'dchQ3',t>=2026&&t<2027?'pub':'demo'),P('Price momentum',pct(ch)+' on the year',5+ch/2,.2,'chPriceT',c.real?'pub':'demo'),P('Capital at risk',pd+'% of the price paid',10-pd/10,.15,'unitCash'),P('Flip window',t>=HANDOVER?'closed, handed over':Math.round(mo)+' months to handover',t>=HANDOVER?0:mo/3,.2,'cw2Time'),P('Gravity momentum',arrow(gm)+' a year',5+gm,.15,'gravLead')];
}
function verdict(b,t){const p=vParts(b,t),s=p.reduce((a,x)=>a+x.s*x.w,0),k=vBand(s);return {p,s,k,col:VCOL[k],lab:BUY[b].labs[k]}}
// how well each district fits a buyer (demo attributes), for the map colours and the city ranking
function dFit(b,d,t){const g=gAt(d,t),m=gMom(d,t);
  if(b==='investor')return clamp((g-40)/6+m/2+d.liq/10,0,10);
  if(b==='yield')return clamp((d.yld-3)*2.2,0,10);
  if(b==='enduser')return clamp(d.life*1.05,0,10);
  return clamp(d.liq*.7+m*.5+(g-50)/20,0,10);
}
Object.assign(TV,{
  gTop:t=>{const d=GD.slice().sort((a,b)=>gAt(b,t)-gAt(a,t))[0];return d.n+' · '+Math.round(gAt(d,t))},
  gDch:t=>Math.round(gAt(GDI.dch,t))+' · '+arrow(gMom(GDI.dch,t))+' a year',
  vLab:t=>S.buyer?verdict(S.buyer,t).lab:'—',
  vScore:t=>S.buyer?verdict(S.buyer,t).s.toFixed(1):'—'
});
Object.assign(SRCS,{gnh1:['Gulf News, H1 2026: Dubai South led off-plan apartment sales with 7,306 deals','https://gulfnews.com/business/property/dubai-homebuyers-get-more-choice-as-24800-new-units-enter-the-market-1.500625443']});
const GRAVH='Gravity reads committed money (bookings, deposits, new launches) before it shows in prices. In the data phase the engine computes it from DLD transactions; here every value is demo.';
const vMET=b=>({t:BUY[b].n+' verdict, B203',v:()=>{const v=verdict(b,S.t);return `<span style="color:${v.col}">${v.lab}</span> · ${v.s.toFixed(1)} / 10`},g:'demo',p:()=>fmY(S.t),w:`How B203 scores for a buyer who wants ${BUY[b].ask.toLowerCase()}. Each part scores 0–10 from the signal beside it; the verdict is the weighted sum.`,
  x:()=>chVerdict(verdict(b,S.t)),r:()=>verdict(b,S.t).p.map(x=>[x.l+' × '+Math.round(x.w*100)+'%',x.v+' → '+x.s.toFixed(1)+(x.tg==='pub'?' · published':x.tg==='calc'?' · computed':' · demo')]),
  h:'Verdict bands: 7.5 and above, '+BUY[b].labs[0]+'; 6 to 7.5, '+BUY[b].labs[1]+'; 4.5 to 6, '+BUY[b].labs[2]+'; below 4.5, '+BUY[b].labs[3]+'. Move the time rail to see how the verdict changes. '+DEMOH,s:['demo','mpq3','gnh1']});
Object.assign(MET,{
  gravRank:{t:'Gravity by district',v:()=>`<span data-tv="gTop">${TV.gTop(S.t)}</span>`,g:'demo',p:()=>fmY(S.t),w:'Where committed money is pulling hardest, 0 to 100, with how fast it is changing.',x:()=>chGravRank(S.t),r:()=>GD.slice().sort((a,b)=>gAt(b,S.t)-gAt(a,S.t)).map(d=>[d.n,Math.round(gAt(d,S.t))+' · '+arrow(gMom(d,S.t))+' a year']),h:GRAVH,n:'Published context: Dubai South led off-plan apartment sales in H1 2026 with 7,306 deals.',s:['demo','gnh1']},
  gravLead:{t:'Gravity against price, Creek Harbour',v:()=>`<span data-tv="gDch">${TV.gDch(S.t)}</span>`,g:'demo',p:'2016 to 2032',w:'The Gravity Theory in one chart: committed money turns before price does. Here gravity peaks in 2024 and the price follows in early 2026.',x:()=>chLead(),r:()=>[['Gravity peak','2024 · 80 · demo'],['Price peak','Q1 2026 · AED 2,446/ft² · published'],['Lead','about 18 months · demo'],['Next turn','gravity rises from 2027 ahead of the Blue Line · demo']],h:GRAVH,s:['demo','mpq3','mph1']},
  vInvestor:vMET('investor'),vYield:vMET('yield'),vEnduser:vMET('enduser'),vFlipper:vMET('flipper'),
  vRank:{t:'Where each buyer should look',v:()=>S.buyer?BUY[S.buyer].n+' lens':'Choose a lens',g:'demo',p:()=>fmY(S.t),w:'Each district scored for the selected buyer from its demo gravity, yield, Life Score and liquidity.',x:()=>S.buyer?chFit(S.buyer,S.t):'',r:()=>S.buyer?GD.map(d=>[d.n,dFit(S.buyer,d,S.t).toFixed(1)]).sort((a,b)=>b[1]-a[1]):[],h:DEMOH,s:['demo']}
});
