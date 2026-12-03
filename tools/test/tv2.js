// The new screen (src/shell.js): node tv2.js <tag> <desk|phone> [lens.html] — Real, place menu, X-ray, All data, Bones at the Creek Harbour stop.
// ONLY=real,menu,lv0,lv2,lv3,lv4,lv5,lv6,xray,data,bones picks shots; FULL=1 takes full-length phone shots; SCROLL=1 also shoots each stop with the left column scrolled down; RING=life clicks that score ring at home 4503; VIEW="Verdict|Money" scrolls those cards to the top at home 4503. Prints __lens.v2() (Around you and the metro as counted).
// Same routing as tlk.js: the film's MP4s are answered with local WebM (/home/user/prod/asm/webmap.json).
const {chromium,devices}=require('playwright');
const fs=require('fs');
const [tag,mode,file]=[process.argv[2]||'v',process.argv[3]||'desk',process.argv[4]||'/home/user/prod/bn/lens_v2.html'];
const MAP=JSON.parse(fs.readFileSync('/home/user/prod/asm/webmap.json','utf8'));
const OUT=process.env.OUT||'/home/user/prod/bn/shots';fs.mkdirSync(OUT,{recursive:true});
const ONLY=(process.env.ONLY||'').split(',').filter(Boolean),want=n=>!ONLY.length||ONLY.includes(n);
const CT=Math.cos(-53.668*Math.PI/180),ST=Math.sin(-53.668*Math.PI/180),SCL=1.0005;
const w2s=(e,n)=>[(e*CT+n*ST)/SCL,(-e*ST+n*CT)/SCL],azB=b=>{const [x,y]=w2s(Math.sin(b*Math.PI/180),Math.cos(b*Math.PI/180));return Math.atan2(y,x)};
const ISL=w2s(-330,-470);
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
  const shot=async n=>{await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:84,timeout:180000,fullPage:ph&&!!process.env.FULL});console.log(T(),'shot',n)};
  const raf=()=>pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const at=async(m,v)=>{if(v)await pg.evaluate(v=>__lens.xfSet(v),v);await pg.evaluate(m=>__lens.sun(m),m);await raf();await pg.waitForTimeout(900);await raf()};
  await pg.goto('http://lens.local/index.html?bones=1#creek-harbour');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForFunction(()=>{const v=document.querySelector('#vin');return v.readyState>=2&&!v.seeking},null,{timeout:60000}).catch(()=>console.log('video not ready'));
  await pg.waitForTimeout(2500);
  console.log(T(),'lk2',await pg.evaluate(()=>document.body.className));
  if(want('real'))await shot('real');
  if(want('menu')){await pg.click('#v2pl');await raf();await shot('menu');await pg.click('#v2pl');await raf()}
  // the cards and callouts at other stops (the film flies there): lv0 Dubai, lv2 Creek Waters 2, lv3 the tower, lv4 level 45, lv5 home 4503, lv6 the view; then back to Creek Harbour
  for(const j of [0,2,3,4,5,6]){if(!want('lv'+j))continue;await pg.evaluate(j=>__lens.go(j),j);
    await pg.waitForFunction(j=>!__lens.flying&&__lens.cur===j,j,{timeout:90000}).catch(()=>console.log('no arrival',j));await pg.waitForTimeout(1500);await shot('lv'+j);
    const low=async n=>{await pg.evaluate(()=>{const e=document.querySelector('#v2L');if(e)e.scrollTop=e.scrollHeight});await raf();await pg.waitForTimeout(400);await shot(n)};
    if(process.env.SCROLL)await low('lv'+j+'s');
    if(process.env.VIEW&&j===5){await pg.evaluate(v=>{for(const t of v.split('|')){const h=[...document.querySelectorAll('#v2L .v2h,#v2R .v2h')].find(x=>x.textContent.startsWith(t));if(h)h.closest('section').scrollIntoView({block:'start'})}},process.env.VIEW);await raf();await pg.waitForTimeout(400);await shot('lv5v')}
    if(process.env.RING&&j===5){await pg.click(`[data-v2sc="${process.env.RING}"]`);await raf();await low('lv5'+process.env.RING)}}
  if(['lv0','lv2','lv3','lv4','lv5','lv6'].some(n=>ONLY.includes(n))){await pg.evaluate(()=>__lens.go(1));await pg.waitForFunction(()=>!__lens.flying&&__lens.cur===1,null,{timeout:90000}).catch(()=>{});await pg.waitForTimeout(1000)}
  await pg.evaluate(()=>{window.__xrHold=1;window.__xrT=1003.6;__lens.xr(true)});
  await pg.waitForFunction(()=>document.body.classList.contains('xr2')&&__lens.xm.st===2,null,{timeout:150000}).catch(async()=>{console.log('NOT READY',await pg.evaluate('JSON.stringify({xm:__lens.xm.st,err:window.__lensErr||[]})'));console.log(errs.slice(0,8).join('\n'));process.exit(1)});
  await pg.waitForFunction(()=>__lens.mt().st===2,null,{timeout:60000}).catch(()=>console.log('metro not loaded'));
  await pg.waitForTimeout(2500);await pg.evaluate(()=>{const h=document.querySelector('#xhint');if(h)h.hidden=true});
  console.log(T(),'v2',JSON.stringify(await pg.evaluate(()=>__lens.v2())));
  if(want('xray')){await at(615,{T:[ISL[0]+300,ISL[1]+200,0],d:ph?2300:1700,az:azB(200),el:.62});await shot('xray')}
  if(want('data')){await pg.click('#v2dat');await raf();await pg.waitForTimeout(600);await shot('data');await pg.click('#v2dat');await raf()}
  if(want('bones')){await pg.evaluate(()=>{window.__bnHold=1;__lens.bnMood(true)});
    await pg.waitForFunction(()=>__lens.bn.built&&__lens.bn.st===2&&__lens.bn.M>=1,null,{timeout:150000}).catch(async()=>console.log('bones not ready',await pg.evaluate('JSON.stringify(__lens.bn)')));
    await raf();await at(615,{T:[ISL[0]+300,ISL[1]+200,0],d:ph?2300:1700,az:azB(200),el:.62});await shot('bones');
    console.log(T(),'v2 after bones',JSON.stringify(await pg.evaluate(()=>__lens.v2())))}
  console.log(errs.length?errs.slice(0,8).join('\n'):'no page errors');
  console.log('lensErr',await pg.evaluate('JSON.stringify(window.__lensErr||[])'));
  await b.close();
})();
