// ---------- v4 chart kit: small SVG charts that follow the time rail ----------
const CW=320;
const f1=v=>v.toFixed(1);
const cxTag=(x,y)=>`<text class="dtag" x="${x}" y="${y}" text-anchor="end">DEMO</text>`;
// a time chart: lines, a forecast band, bars, published dots, whiskers, event marks, NOW line and the rail cursor
function chT(o){
  const h=o.h||140,L=o.L||38,R=8,T=14,B=16,t0=o.t0,t1=o.t1,y0=o.y0,y1=o.y1;
  const X=t=>L+(t-t0)/(t1-t0)*(CW-L-R),Y=v=>T+(1-(v-y0)/(y1-y0))*(h-T-B);
  let s=`<svg class="cx" viewBox="0 0 ${CW} ${h}" style="--c:var(--${o.c||'mkt'})" role="img" aria-label="${o.lab||''}">`;
  for(const v of o.yt||[]){s+=`<line class="gr" x1="${L}" x2="${CW-R}" y1="${f1(Y(v))}" y2="${f1(Y(v))}"/><text x="${L-4}" y="${f1(Y(v)+3)}" text-anchor="end">${o.yf?o.yf(v):v}</text>`}
  for(const y of o.xt||[])s+=`<text x="${f1(X(y))}" y="${h-3}" text-anchor="middle">${y}</text>`;
  s+=`<line class="ax" x1="${L}" x2="${CW-R}" y1="${f1(h-B)}" y2="${f1(h-B)}"/>`;
  for(const m of o.marks||[]){if(m[0]<t0||m[0]>t1)continue;s+=`<g class="mk2"><line x1="${f1(X(m[0]))}" x2="${f1(X(m[0]))}" y1="${T}" y2="${h-B}"/><text x="${f1(X(m[0])+3)}" y="${T+18}">${m[1]}</text></g>`}
  if(NOWT>=t0&&NOWT<=t1)s+=`<g class="now"><line x1="${f1(X(NOWT))}" x2="${f1(X(NOWT))}" y1="${T}" y2="${h-B}"/><text x="${f1(X(NOWT)+3)}" y="${T+7}">NOW</text></g>`;
  if(o.band&&o.band.length){let d='';o.band.forEach((p,i)=>{d+=(i?'L':'M')+f1(X(p[0]))+' '+f1(Y(p[3]))});for(let i=o.band.length-1;i>=0;i--){const p=o.band[i];d+='L'+f1(X(p[0]))+' '+f1(Y(p[2]))}s+=`<path class="band" d="${d}Z"/>`}
  if(o.hline)s+=`<g class="hln"><line x1="${L}" x2="${CW-R}" y1="${f1(Y(o.hline[0]))}" y2="${f1(Y(o.hline[0]))}"/><text x="${CW-R}" y="${f1(Y(o.hline[0])-4)}" text-anchor="end">${o.hline[1]}</text></g>`;
  for(const b of o.bars||[])for(const p of b.d){const xa=X(p[0]-b.w/2+(b.dx||0)),xb=X(p[0]+b.w/2+(b.dx||0));s+=`<rect class="${b.k||'bar'}" x="${f1(xa+.4)}" y="${f1(Y(p[1]))}" width="${f1(Math.max(1,xb-xa-.8))}" height="${f1(Math.max(0,Y(y0)-Y(p[1])))}"/>`}
  for(const l of o.lines||[]){if(!l.d.length)continue;s+=`<path class="${l.k||'ln'}" d="${l.d.map((p,i)=>(i?'L':'M')+f1(X(p[0]))+' '+f1(Y(p[1]))).join('')}"/>`}
  for(const w of o.whisk||[])s+=`<g class="wk2"><line x1="${f1(X(w[0]))}" x2="${f1(X(w[0]))}" y1="${f1(Y(w[2]))}" y2="${f1(Y(w[1]))}"/><line x1="${f1(X(w[0])-3)}" x2="${f1(X(w[0])+3)}" y1="${f1(Y(w[2]))}" y2="${f1(Y(w[2]))}"/><line x1="${f1(X(w[0])-3)}" x2="${f1(X(w[0])+3)}" y1="${f1(Y(w[1]))}" y2="${f1(Y(w[1]))}"/><text x="${f1(X(w[0])-5)}" y="${f1(Y(w[2])+3)}" text-anchor="end">${w[3]}</text></g>`;
  for(const p of o.dots||[])s+=`<circle class="dot r" cx="${f1(X(p[0]))}" cy="${f1(Y(p[1]))}" r="2.6"/>`;
  s+=`<g class="tcur" data-t0="${t0}" data-t1="${t1}" data-x0="${f1(X(t0))}" data-x1="${f1(X(t1))}"><line x1="0" x2="0" y1="${T-4}" y2="${h-B}"/><path d="M-4 ${T-8}h8l-4 5z"/></g>`;
  if(o.demo!==false)s+=cxTag(CW-R,9);
  return s+'</svg>';
}
const legend=items=>`<p class="cxl">${items.map(i=>`<span><i class="${i[1]||''}" style="--c:var(--${i[2]||'mkt'})"></i>${i[0]}</span>`).join('')}</p>`;
const yr=r=>[r[0]+.5,r[1]];

const chDub=(h=140)=>chT({h,c:'mkt',lab:'Dubai property sales by year',t0:2007,t1:2032.6,y0:0,y1:1500,yt:[0,500,1000,1500],yf:v=>v?fmI(v)+'B':'0',xt:[2010,2015,2020,2025,2030],
  lines:[{d:DUBY.map(yr)},{d:DUBF.map(yr),k:'ln fut'}],band:DUBF.map(r=>[r[0]+.5,r[1],r[2],r[3]]),dots:[[2025.5,917]],marks:[[2008.71,'2008'],[2020.2,'2020']]});
const chCH=(h=140)=>chT({h,c:'mkt',lab:'Creek Harbour price over time',t0:2016,t1:2033,y0:1000,y1:3000,yt:[1000,1500,2000,2500,3000],yf:v=>fmI(v),xt:[2016,2020,2024,2028,2032],
  lines:[{d:CHQ},{d:CHF,k:'ln fut'}],band:CHF,dots:CHQR,marks:[[BLUE,'Blue Line']]});
const chVol=(h=120)=>chT({h,c:'mkt',lab:'Creek Harbour sales per quarter',t0:2016,t1:2027,y0:0,y1:700,yt:[0,350,700],xt:[2016,2018,2020,2022,2024,2026],bars:[{d:CHV,w:.22}]});
const chSup=(h=140)=>chT({h,c:'land',lab:'Supply wave',t0:2018,t1:2033,y0:0,y1:8000,yt:[0,4000,8000],yf:v=>v?fmI(v/1000)+'k':'0',xt:[2018,2022,2026,2030],
  bars:[{d:CHS.map(r=>[r[0]+.5,r[1]]),w:.38,dx:-.2,k:'bar o'},{d:CHS.map(r=>[r[0]+.5,r[2]]),w:.38,dx:.2}],hline:[ABSORB,'absorbs ≈3,000 a year']});
const chCW2=(h=140)=>chT({h,c:'land',lab:'Creek Waters 2 build and sales',t0:2023,t1:2028.4,y0:0,y1:100,yt:[0,50,100],yf:v=>v+'%',xt:[2023,2024,2025,2026,2027,2028],
  lines:[{d:CW2PH},{d:CW2PF,k:'ln fut'},{d:CW2S,k:'ln2'}],dots:CW2PR,marks:[[HANDOVER,'Handover']]});
const chCW2P=(h=140)=>chT({h,c:'mkt',lab:'Creek Waters 2 price path',t0:2023,t1:2032.5,y0:1800,y1:3600,yt:[2000,2500,3000,3500],yf:v=>fmI(v),xt:[2024,2026,2028,2030,2032],
  lines:[{d:CW2X},{d:CW2F,k:'ln fut'}],band:CW2F,whisk:[[NOWT,2432,2802,'asks']],marks:[[HANDOVER,'Handover']]});
const UVS=()=>({p:CW2X.map(r=>[r[0],r[1]*UREL*FT2/1e6]),f:CW2F.map(r=>[r[0],r[1]*UREL*FT2/1e6,r[2]*UREL*FT2/1e6,r[3]*UREL*FT2/1e6])});
const chUnitV=(h=140)=>{const u=UVS();return chT({h,c:'mkt',lab:'B203 value over time',t0:2023,t1:2032.5,y0:2,y1:4,yt:[2,2.5,3,3.5,4],yf:v=>v.toFixed(1)+'M',xt:[2024,2026,2028,2030,2032],lines:[{d:u.p},{d:u.f,k:'ln fut'}],band:u.f,marks:[[HANDOVER,'Handover']]})};
function chDonut(parts,o={}){
  const cx=62,cy=62,r=46,tot=parts.reduce((s,p)=>s+p[1],0);let a=-Math.PI/2,s=`<svg class="cx" viewBox="0 0 ${CW} 126" style="--c:var(--${o.c||'land'})" role="img" aria-label="Unit mix">`;
  parts.forEach((p,i)=>{const b=a+p[1]/tot*Math.PI*2,lg=b-a>Math.PI?1:0,x1=cx+Math.cos(a)*r,y1=cy+Math.sin(a)*r,x2=cx+Math.cos(b)*r,y2=cy+Math.sin(b)*r;
    s+=`<path class="dn d${i}" d="M${f1(x1)} ${f1(y1)}A${r} ${r} 0 ${lg} 1 ${f1(x2)} ${f1(y2)}"/>`;
    s+=`<rect class="dn2 d${i}" x="150" y="${18+i*24}" width="10" height="10" rx="1"/><text class="lab" x="168" y="${27+i*24}">${p[0]}</text><text class="lab b" x="${CW-10}" y="${27+i*24}" text-anchor="end">${p[1]}${o.u||''}</text>`;a=b});
  return s+`<text class="lab b big" x="${cx}" y="${cy+4}" text-anchor="middle">${parts.length} types</text>`+cxTag(CW-8,9)+'</svg>';
}
function chSpider(ax){
  const cx=80,cy=70,R0=54,n=ax.length,P=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/n;return [cx+Math.cos(a)*R0*v/10,cy+Math.sin(a)*R0*v/10]};
  let s=`<svg class="cx" viewBox="0 0 ${CW} 146" style="--c:var(--mkt)" role="img" aria-label="Atlas Score">`;
  for(const g of [2.5,5,7.5,10])s+=`<path class="gr" d="${ax.map((a,i)=>(i?'L':'M')+P(i,g).map(f1).join(' ')).join('')}Z" fill="none"/>`;
  ax.forEach((a,i)=>{const [x,y]=P(i,10),[lx,ly]=P(i,12.4);s+=`<line class="gr" x1="${cx}" y1="${cy}" x2="${f1(x)}" y2="${f1(y)}"/><text x="${f1(lx)}" y="${f1(ly+3)}" text-anchor="middle">${a[0].toUpperCase()}</text>`});
  s+=`<path class="sp" d="${ax.map((a,i)=>(i?'L':'M')+P(i,a[1]).map(f1).join(' ')).join('')}Z"/>`;
  ax.forEach((a,i)=>{const [x,y]=P(i,a[1]);s+=`<circle class="dot r" cx="${f1(x)}" cy="${f1(y)}" r="2.4"/>`});
  s+=`<text x="176" y="30">ATLAS SCORE</text><text class="lab b big2" x="176" y="58">${ATLAS.toFixed(1)}<tspan class="u"> / 10</tspan></text>`;
  ax.forEach((a,i)=>{s+=`<text class="lab" x="176" y="${82+i*15}">${a[0]}</text><text x="250" y="${82+i*15}" text-anchor="end">${Math.round(a[2]*100)}%</text><text class="lab b" x="${CW-10}" y="${82+i*15}" text-anchor="end">${a[1].toFixed(1)}</text>`});
  return s+cxTag(CW-8,9)+'</svg>';
}
function chLife(){
  const rows=LIFE,h=rows.length*20+24,L=118,W2=CW-L-46,mx=Math.max(...rows.map(r=>r[2]));let s=`<svg class="cx" viewBox="0 0 ${CW} ${h}" style="--c:var(--life)" role="img" aria-label="Places within a short walk">`;
  rows.forEach((r,i)=>{const y=10+i*20;s+=`<text class="lab" x="0" y="${y+9}">${r[0]}</text><rect class="bar o" x="${L}" y="${y+1}" width="${f1(Math.max(1,r[2]/mx*W2))}" height="11"/><rect class="bar" x="${L}" y="${y+1}" width="${f1(r[1]/mx*W2)}" height="11"/><text class="lab b" x="${CW-8}" y="${y+10}" text-anchor="end">${r[1]} · ${r[2]}</text>`});
  return s+`<text x="${L}" y="${h-2}">FILLED 5 MIN · OUTLINE 10 MIN</text>`+cxTag(CW-8,8)+'</svg>';
}
function chParts(parts,c){
  const h=parts.length*17+10,L=104,W2=CW-L-36;let s=`<svg class="cx" viewBox="0 0 ${CW} ${h}" style="--c:var(--${c})" role="img" aria-label="Score parts">`;
  parts.forEach((p,i)=>{const y=4+i*17;s+=`<text class="lab" x="0" y="${y+9}">${p[0]}</text><rect class="trk" x="${L}" y="${y+2}" width="${W2}" height="8" rx="1"/><rect class="bar" x="${L}" y="${y+2}" width="${f1(p[1]/10*W2)}" height="8" rx="1"/><text class="lab b" x="${CW-8}" y="${y+10}" text-anchor="end">${p[1].toFixed(1)}</text>`});
  return s+cxTag(CW-8,8)+'</svg>';
}
function chSteps(){
  const rows=[['Area median',2000,AREA,'2,238','pub'],['Project premium',AREA,AREA+PREM,'+246'],['Floor and view',AREA+PREM,UPSF,'+36'],['B203',2000,UPSF,fmI(UPSF),'tot']];
  const L=104,W2=CW-L-46,a=2000,b=2600,X=v=>L+(v-a)/(b-a)*W2;let s=`<svg class="cx" viewBox="0 0 ${CW} 112" style="--c:var(--mkt)" role="img" aria-label="Price steps">`;
  rows.forEach((r,i)=>{const y=6+i*22;s+=`<text class="lab${r[4]==='tot'?' b':''}" x="0" y="${y+11}">${r[0]}</text><rect class="${r[4]==='tot'?'bar acc':r[4]==='pub'?'bar':'bar o'}" x="${f1(X(r[1]))}" y="${y+2}" width="${f1(Math.max(2,X(r[2])-X(r[1])))}" height="12"/><text class="lab b" x="${CW-8}" y="${y+12}" text-anchor="end">${r[3]}</text>`;
    if(i<3)s+=`<line class="gr" x1="${f1(X(r[2]))}" x2="${f1(X(r[2]))}" y1="${y+14}" y2="${y+24}"/>`});
  return s+`<text x="${L}" y="108">AED/FT² · AXIS FROM 2,000</text>`+cxTag(CW-8,108)+'</svg>';
}
function chComps(){
  const h=150,L=38,R=8,T=10,B=18,xa=1000,xb=1400,ya=2000,yb=2900,X=v=>L+(v-xa)/(xb-xa)*(CW-L-R),Y=v=>T+(1-(v-ya)/(yb-ya))*(h-T-B);
  let s=`<svg class="cx" viewBox="0 0 ${CW} ${h}" style="--c:var(--mkt)" role="img" aria-label="Comparables">`;
  for(const v of [2000,2300,2600,2900])s+=`<line class="gr" x1="${L}" x2="${CW-R}" y1="${f1(Y(v))}" y2="${f1(Y(v))}"/><text x="${L-4}" y="${f1(Y(v)+3)}" text-anchor="end">${fmI(v)}</text>`;
  for(const v of [1000,1100,1200,1300,1400])s+=`<text x="${f1(X(v))}" y="${h-4}" text-anchor="middle">${fmI(v)}</text>`;
  s+=`<g class="hln"><line x1="${L}" x2="${CW-R}" y1="${f1(Y(AREA))}" y2="${f1(Y(AREA))}"/><text x="${CW-R}" y="${f1(Y(AREA)+11)}" text-anchor="end">area median 2,238</text></g>`;
  for(const p of COMPS)s+=p[2]?`<circle class="dot r" cx="${f1(X(p[0]))}" cy="${f1(Y(p[1]))}" r="3.4"/><circle class="ring" cx="${f1(X(p[0]))}" cy="${f1(Y(p[1]))}" r="6"/>`:`<circle class="dot" cx="${f1(X(p[0]))}" cy="${f1(Y(p[1]))}" r="3"/>`;
  const bx=X(FT2),by=Y(UPSF);s+=`<path class="me" d="M${f1(bx)} ${f1(by-6)}l6 6l-6 6l-6 -6z"/><text class="lab b" x="${f1(bx+9)}" y="${f1(by-6)}">B203</text>`;
  return s+cxTag(CW-R,9)+'</svg>';
}
function chCash(){
  const h=130,L=34,R=8,T=14,B=16,t0=2023,t1=2028.4,X=t=>L+(t-t0)/(t1-t0)*(CW-L-R),Y=v=>T+(1-v/100)*(h-T-B);
  let s=`<svg class="cx" viewBox="0 0 ${CW} ${h}" style="--c:var(--mkt)" role="img" aria-label="Payment plan">`;
  for(const v of [0,50,100])s+=`<line class="gr" x1="${L}" x2="${CW-R}" y1="${f1(Y(v))}" y2="${f1(Y(v))}"/><text x="${L-4}" y="${f1(Y(v)+3)}" text-anchor="end">${v}%</text>`;
  for(const y of [2023,2024,2025,2026,2027,2028])s+=`<text x="${f1(X(y))}" y="${h-3}" text-anchor="middle">${y}</text>`;
  if(NOWT>=t0&&NOWT<=t1)s+=`<g class="now"><line x1="${f1(X(NOWT))}" x2="${f1(X(NOWT))}" y1="${T}" y2="${h-B}"/><text x="${f1(X(NOWT)+3)}" y="${T+7}">NOW</text></g>`;
  let d='',cum=0,px=X(t0);d+=`M${f1(px)} ${f1(Y(0))}`;
  CASH.forEach(c=>{d+=`H${f1(X(c[0]))}`;cum+=c[1];d+=`V${f1(Y(cum))}`});d+=`H${f1(X(t1))}`;s+=`<path class="ln" d="${d}"/>`;
  cum=0;CASH.forEach(c=>{cum+=c[1];s+=`<circle class="dot${c[2]?' r':''}" cx="${f1(X(c[0]))}" cy="${f1(Y(cum))}" r="2.6"/>`;if(c[2])s+=`<text class="lab" x="${f1(X(c[0])+(c[2]==='Booking'?5:-5))}" y="${f1(Y(cum)+(c[2]==='Booking'?-6:14))}" text-anchor="${c[2]==='Booking'?'start':'end'}">${c[2]} 10%</text>`});
  s+=`<g class="tcur" data-t0="${t0}" data-t1="${t1}" data-x0="${f1(X(t0))}" data-x1="${f1(X(t1))}"><line x1="0" x2="0" y1="${T-4}" y2="${h-B}"/><path d="M-4 ${T-8}h8l-4 5z"/></g>`;
  return s+cxTag(CW-R,9)+'</svg>';
}
function chGauge(v){
  const cx=160,cy=92,r=68,a=t=>Math.PI*(1-t),P=t=>[cx+Math.cos(a(t))*r,cy-Math.sin(a(t))*r],f=Math.min(1,v/8),[x1,y1]=P(0),[x2,y2]=P(f),[x3,y3]=P(1);
  let s=`<svg class="cx" viewBox="0 0 ${CW} 112" style="--c:var(--mkt)" role="img" aria-label="Gross yield">`;
  s+=`<path class="trk2" d="M${f1(x1)} ${f1(y1)}A${r} ${r} 0 0 1 ${f1(x3)} ${f1(y3)}"/><path class="arc" d="M${f1(x1)} ${f1(y1)}A${r} ${r} 0 0 1 ${f1(x2)} ${f1(y2)}"/>`;
  for(const t of [0,2,4,6,8]){const [x,y]=P(t/8),[xo,yo]=[cx+Math.cos(a(t/8))*(r+10),cy-Math.sin(a(t/8))*(r+10)];s+=`<text x="${f1(xo)}" y="${f1(yo+3)}" text-anchor="middle">${t}%</text>`}
  return s+`<text class="lab b big2" x="${cx}" y="${cy-8}" text-anchor="middle">${v.toFixed(1)}%</text><text x="${cx}" y="${cy+8}" text-anchor="middle">GROSS YIELD</text>`+cxTag(CW-8,9)+'</svg>';
}
// hero visuals
function chRing(p,lab){
  const r=30,C=2*Math.PI*r;return `<svg class="ring" viewBox="0 0 74 74" role="img" aria-label="${p}% built"><circle class="rt" cx="37" cy="37" r="${r}"/><circle class="rp" cx="37" cy="37" r="${r}" stroke-dasharray="${f1(C*p/100)} ${f1(C)}" transform="rotate(-90 37 37)"/><text class="rv" x="37" y="39" text-anchor="middle">${p}%</text><text class="rl" x="37" y="51" text-anchor="middle">${lab}</text></svg>`;
}
function chSpark(o){
  const w=244,h=48,t0=o.t0,t1=o.t1,y0=o.y0,y1=o.y1,X=t=>2+(t-t0)/(t1-t0)*(w-4),Y=v=>4+(1-(v-y0)/(y1-y0))*(h-14);
  let s=`<svg class="sp" viewBox="0 0 ${w} ${h}" style="--c:var(--${o.c||'mkt'})" aria-hidden="true">`;
  if(o.band){let d='';o.band.forEach((p,i)=>{d+=(i?'L':'M')+f1(X(p[0]))+' '+f1(Y(p[3]))});for(let i=o.band.length-1;i>=0;i--){const p=o.band[i];d+='L'+f1(X(p[0]))+' '+f1(Y(p[2]))}s+=`<path class="band" d="${d}Z"/>`}
  for(const l of o.lines)s+=`<path class="${l.k||'ln'}" d="${l.d.map((p,i)=>(i?'L':'M')+f1(X(p[0]))+' '+f1(Y(p[1]))).join('')}"/>`;
  if(NOWT>=t0&&NOWT<=t1)s+=`<line class="nw" x1="${f1(X(NOWT))}" x2="${f1(X(NOWT))}" y1="2" y2="${h-10}"/>`;
  const tc=clamp(S.t,t0,t1),v=o.at(tc);if(v!=null)s+=`<line class="cu2" x1="${f1(X(tc))}" x2="${f1(X(tc))}" y1="2" y2="${h-10}"/><circle class="cd" cx="${f1(X(tc))}" cy="${f1(Y(v))}" r="3"/>`;
  return s+`<text x="2" y="${h-1}">${Math.floor(t0)}</text><text x="${w-2}" y="${h-1}" text-anchor="end">${Math.floor(t1)}</text></svg>`;
}
// ---------- phase B charts: gravity and verdicts ----------
function chGravRank(t){
  const R=GD.slice().sort((a,b)=>gAt(b,t)-gAt(a,t)),h=R.length*17+18,L=92,W2=CW-L-74;
  let s=`<svg class="cx" viewBox="0 0 ${CW} ${h}" style="--c:var(--grav)" role="img" aria-label="Gravity by district">`;
  R.forEach((d,i)=>{const y=4+i*17,g=gAt(d,t),m=gMom(d,t),me=d.id==='dch';
    s+=`<text class="lab${me?' b':''}" x="0" y="${y+9}">${d.n}</text><rect class="trk" x="${L}" y="${y+2}" width="${W2}" height="8" rx="1"/><rect class="bar${me?' acc':''}" x="${L}" y="${y+2}" width="${f1(g/100*W2)}" height="8" rx="1"/><text class="lab b" x="${L+W2+26}" y="${y+10}" text-anchor="end">${Math.round(g)}</text><text class="${m>=.5?'up':m<=-.5?'dn3':''}" x="${CW-8}" y="${y+10}" text-anchor="end">${arrow(m)}</text>`});
  return s+`<text x="${L}" y="${h-2}">GRAVITY 0–100 · CHANGE A YEAR</text>`+cxTag(CW-8,h-2)+'</svg>';
}
function chLead(){
  const gp=v=>1000+v/100*2000,G=[];for(let y=2016;y<=2032;y+=.25)G.push([y,gp(gAt(GDI.dch,y))]);
  let s=chT({h:150,c:'mkt',lab:'Gravity against price',t0:2016,t1:2033,y0:1000,y1:3000,yt:[1000,2000,3000],yf:v=>fmI(v),xt:[2016,2020,2024,2028,2032],lines:[{d:CHQ},{d:CHF,k:'ln fut'},{d:G,k:'ln3'}],dots:CHQR,marks:[[2024,'gravity peak'],[2026.12,'price peak']]});
  return s.replace('</svg>',`<text x="${CW-6}" y="16" text-anchor="end" class="gtx">G 100</text><text x="${CW-6}" y="${150-18}" text-anchor="end" class="gtx">G 0</text></svg>`);
}
function chFit(b,t){
  const R=GD.map(d=>({d,f:dFit(b,d,t)})).sort((a,c)=>c.f-a.f),h=R.length*17+18,L=92,W2=CW-L-40;
  let s=`<svg class="cx" viewBox="0 0 ${CW} ${h}" role="img" aria-label="District fit">`;
  R.forEach((r,i)=>{const y=4+i*17,me=r.d.id==='dch';s+=`<text class="lab${me?' b':''}" x="0" y="${y+9}">${r.d.n}</text><rect class="trk" x="${L}" y="${y+2}" width="${W2}" height="8" rx="1"/><rect x="${L}" y="${y+2}" width="${f1(r.f/10*W2)}" height="8" rx="1" fill="${VCOL[vBand(r.f)]}" opacity=".8"/><text class="lab b" x="${CW-8}" y="${y+10}" text-anchor="end">${r.f.toFixed(1)}</text>`});
  return s+`<text x="${L}" y="${h-2}">FIT 0–10 FOR ${BUY[b].n.toUpperCase()}</text>`+cxTag(CW-8,h-2)+'</svg>';
}
function chVerdict(v){
  const h=v.p.length*22+34,L=130,W2=CW-L-40;
  let s=`<svg class="cx" viewBox="0 0 ${CW} ${h}" role="img" aria-label="Verdict parts">`;
  v.p.forEach((x,i)=>{const y=4+i*22;s+=`<text class="lab" x="0" y="${y+10}">${x.l}</text><text x="0" y="${y+19}">WEIGHT ${Math.round(x.w*100)}%</text><rect class="trk" x="${L}" y="${y+4}" width="${W2}" height="9" rx="1"/><rect x="${L}" y="${y+4}" width="${f1(x.s/10*W2)}" height="9" rx="1" fill="${VCOL[vBand(x.s)]}" opacity=".85"/><text class="lab b" x="${CW-8}" y="${y+12}" text-anchor="end">${x.s.toFixed(1)}</text>`});
  const y=v.p.length*22+10;
  return s+`<line class="ax" x1="0" x2="${CW}" y1="${y}" y2="${y}"/><text class="lab b" x="0" y="${y+16}">Weighted score</text><text class="lab b" x="${CW-8}" y="${y+16}" text-anchor="end" style="fill:${v.col}">${v.s.toFixed(1)} · ${v.lab}</text>`+cxTag(CW-8,9)+'</svg>';
}
