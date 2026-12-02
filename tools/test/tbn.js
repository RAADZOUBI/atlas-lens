// Bones on the real film and data: node tbn.js <tag> <desk|phone> [lens.html]
// Shots: the Creek Harbour stop, the island from the south-west, Creek Waters in the afternoon, your floor from high up,
// a tapped tower (card or chip), night, and X-ray half way to Bones. Same routing as txa.js (film MP4s answered with WebM).
const {chromium,devices}=require('playwright');
const fs=require('fs');
const [tag,mode,file]=[process.argv[2]||'b',process.argv[3]||'desk',process.argv[4]||'/home/user/prod/bn/lens.html'];
const MAP=JSON.parse(fs.readFileSync('/home/user/prod/asm/webmap.json','utf8'));
const OUT=process.env.OUT||'/home/user/prod/bn/shots';fs.mkdirSync(OUT,{recursive:true});
const ONLY=(process.env.ONLY||'').split(',').filter(Boolean),want=n=>!ONLY.length||ONLY.includes(n);
// scene metres and the free camera's azimuth from a compass bearing (target to camera): the lens's rotation, HROT 53.668°
const CT=Math.cos(-53.668*Math.PI/180),ST=Math.sin(-53.668*Math.PI/180),SCL=1.0005;
const w2s=(e,n)=>[(e*CT+n*ST)/SCL,(-e*ST+n*CT)/SCL],azB=b=>{const [x,y]=w2s(Math.sin(b*Math.PI/180),Math.cos(b*Math.PI/180));return Math.atan2(y,x)};
const ISL=w2s(-330,-470),CW2=w2s(-31.6,-29.3);
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ph=mode==='phone',ctx=ph?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  const pg=await ctx.newPage();
  await pg.route('http://lens.local/**',r=>r.fulfill({path:file,contentType:'text/html'}));
  await pg.route(/d2ol7oe51mr4n9\.cloudfront\.net\/.*\.mp4/,r=>{const id=r.request().url().split('/').pop().replace('.mp4','');const f=MAP[id];
    if(!f)return r.continue();
    const buf=fs.readFileSync(f),rg=r.request().headers()['range'],H={'content-type':'video/webm','accept-ranges':'bytes','access-control-allow-origin':'*'};
    if(rg){const m=/bytes=(\d+)-(\d*)/.exec(rg),a=+m[1],e=m[2]?Math.min(+m[2],buf.length-1):buf.length-1;
      return r.fulfill({status:206,body:buf.subarray(a,e+1),headers:{...H,'content-range':`bytes ${a}-${e}/${buf.length}`}})}
    r.fulfill({status:200,body:buf,headers:H})});
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e).slice(0,300)));pg.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text().slice(0,200))});
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  const shot=async n=>{await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:84,timeout:180000});console.log(T(),'shot',n)};
  const raf=()=>pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const at=async(m,v)=>{if(v)await pg.evaluate(v=>__lens.xfSet(v),v);await pg.evaluate(m=>__lens.sun(m),m);await raf();await pg.waitForTimeout(900);await raf()};
  await pg.goto('http://lens.local/index.html?bones=1#creek-harbour');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForFunction(()=>{const v=document.querySelector('#vin');return v.readyState>=2&&!v.seeking},null,{timeout:60000}).catch(()=>console.log('video not ready'));
  await pg.waitForTimeout(1500);
  if(want('mix')){
    await pg.evaluate(()=>{window.__xrHold=1;window.__xrT=1003.6;__lens.xr(true)});
    await pg.waitForFunction(()=>document.body.classList.contains('xr2')&&__lens.xm.st===2,null,{timeout:150000});
  }
  // the test clock is pinned (dt 0), so the X-ray to Bones crossfade is pinned too
  await pg.evaluate(()=>{window.__xrHold=1;window.__xrT=1003.6;if(__lens.xrP>=1){window.__bnHold=1;__lens.bnMood(true)}else __lens.bones(true)});
  await pg.waitForFunction(()=>__lens.bn.built&&__lens.bn.st===2&&__lens.bn.M>=1,null,{timeout:150000}).catch(async()=>console.log('bones not ready',await pg.evaluate('JSON.stringify(__lens.bn)')));
  await pg.waitForFunction(()=>__lens.xm.st===2,null,{timeout:120000}).catch(()=>console.log('x-ray map not ready'));   // X-ray's layers, drawn over Bones
  await pg.evaluate(()=>{const h=document.querySelector('#xhint');if(h)h.hidden=true});
  console.log(T(),'bones',await pg.evaluate('JSON.stringify(__lens.bn)'),'classes',await pg.evaluate('document.body.className'));
  if(want('stop')){await at(615);await shot('stop')}
  if(want('island')){await at(615,{T:[ISL[0],ISL[1],0],d:ph?4200:3300,az:azB(222),el:.5});await shot('island')}
  if(want('cw')){await at(940,{T:[CW2[0],CW2[1],105],d:ph?1100:820,az:azB(298),el:.3});await shot('cw')}
  if(want('floor')){await at(615,{T:[CW2[0],CW2[1],0],d:ph?3600:2700,az:azB(205),el:.7});await shot('floor')}
  if(want('tap')){await pg.evaluate(()=>__lens.bnSel({k:'cw1'}));await raf();await pg.waitForTimeout(700);
    console.log(T(),'card',await pg.evaluate(()=>{const e=document.querySelector('.bsel');return e?e.innerText.replace(/\s+/g,' ').slice(0,400):'none'}));await shot('tap')}
  if(want('filter')){await pg.evaluate(()=>{__lens.bnSel(null);__lens.bnHF(1)});await at(615,{T:[ISL[0],ISL[1],0],d:ph?4200:3300,az:azB(222),el:.5});await shot('filter');
    await pg.evaluate(()=>__lens.bnHF(2));await at(615);await shot('above');await pg.evaluate(()=>__lens.bnHF(0))}
  if(want('night')){await pg.evaluate(()=>__lens.bnSel(null));await at(1170,{T:[ISL[0],ISL[1],0],d:ph?4200:3300,az:azB(222),el:.5});await shot('night')}
  if(want('mix')){await pg.evaluate(()=>{window.__bnHold=.5});await at(615,{T:[ISL[0],ISL[1],0],d:3300,az:azB(222),el:.5});await shot('mix');await pg.evaluate(()=>{window.__bnHold=1})}
  console.log(errs.length?errs.slice(0,8).join('\n'):'no page errors');
  console.log('lensErr',await pg.evaluate('JSON.stringify(window.__lensErr||[])'));
  await b.close();
})();
