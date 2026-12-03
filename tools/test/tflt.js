// The filters on the map (src/filters.js): node tflt.js <tag> <desk|phone> [lens.html] — answers the five questions, then shoots the buyer's layer.
// ANS=use:enduser,who:kids,go:car,hz:l,care:school (default; an investor: ANS=use:investor,hz:l). ONLY=rd,sw,rc,rp,xr,bn picks shots:
// rd the district on the film, sw the same with the Schools switch off, rc the city stop, rp the project stop, xr X-ray, bn Bones (free camera;
// XD= its distance, e.g. 5200 for the investor's districts). FULL=1 takes full-length phone shots. Prints __lens.fl() at each shot.
// Same routing as tlk.js: the film's MP4s are answered with local WebM (/home/user/prod/asm/webmap.json). Runs in the sandbox.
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
  const shot=async n=>{if(ph&&!process.env.FULL)await pg.evaluate(()=>{window.scrollTo(0,0);for(const e of [document.scrollingElement,document.body,document.querySelector('#app')])if(e)e.scrollTop=0});await pg.waitForTimeout(300);await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:84,timeout:180000,fullPage:ph&&!!process.env.FULL});console.log(T(),'shot',n)};
  const raf=()=>pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const at=async(m,v)=>{if(v)await pg.evaluate(v=>__lens.xfSet(v),v);await pg.evaluate(m=>__lens.sun(m),m);await raf();await pg.waitForTimeout(900);await raf()};
  await pg.goto('http://lens.local/index.html?bones=1#creek-harbour');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForFunction(()=>{const v=document.querySelector('#vin');return v.readyState>=2&&!v.seeking},null,{timeout:60000}).catch(()=>console.log('video not ready'));
  await pg.waitForTimeout(2500);
  await pg.evaluate(()=>{try{localStorage.removeItem('atlasLens.afile')}catch(e){}});
  await pg.click('#v2au');await raf();
  for(const q of (process.env.ANS||'use:enduser,who:kids,go:car,hz:l,care:school').split(',')){await pg.click(`[data-v2q="${q}"]`);await raf()}
  await pg.click('[data-v2q="done"]');await raf();
  await pg.waitForFunction(()=>__lens.fl().po>0,null,{timeout:30000}).catch(()=>console.log('places not loaded'));
  await pg.waitForTimeout(1500);
  console.log(T(),'fl real d',JSON.stringify(await pg.evaluate(()=>__lens.fl())));
  if(want('rd'))await shot('rd');
  if(want('sw')){await pg.click('[data-flsw="k0"]:visible');await raf();await pg.waitForTimeout(800);console.log(T(),'fl sw',JSON.stringify(await pg.evaluate(()=>__lens.fl())));await shot('sw');
    await pg.click('[data-flsw="k0"]:visible');await raf();await pg.waitForTimeout(500);console.log(T(),'fl back',JSON.stringify(await pg.evaluate(()=>[__lens.fl().sw,__lens.fl().ov])))}
  if(want('rc')){await pg.evaluate(()=>__lens.go(0));await pg.waitForFunction(()=>!__lens.flying&&__lens.cur===0,null,{timeout:90000}).catch(()=>console.log('no arrival 0'));await pg.waitForTimeout(2000);
    console.log(T(),'fl real c',JSON.stringify(await pg.evaluate(()=>__lens.fl())));await shot('rc');
    await pg.evaluate(()=>__lens.go(1));await pg.waitForFunction(()=>!__lens.flying&&__lens.cur===1,null,{timeout:90000}).catch(()=>{});await pg.waitForTimeout(1000)}
  if(want('rp')){await pg.evaluate(()=>__lens.go(2));await pg.waitForFunction(()=>!__lens.flying&&__lens.cur===2,null,{timeout:90000}).catch(()=>console.log('no arrival 2'));await pg.waitForTimeout(1500);
    console.log(T(),'fl real p',JSON.stringify(await pg.evaluate(()=>__lens.fl())));await shot('rp');
    await pg.evaluate(()=>__lens.go(1));await pg.waitForFunction(()=>!__lens.flying&&__lens.cur===1,null,{timeout:90000}).catch(()=>{});await pg.waitForTimeout(1000)}
  if(want('xr')||want('bn')){
    await pg.evaluate(()=>{window.__xrHold=1;window.__xrT=1003.6;__lens.xr(true)});
    await pg.waitForFunction(()=>document.body.classList.contains('xr2')&&__lens.xm.st===2,null,{timeout:150000}).catch(()=>console.log('xray not ready'));
    await pg.waitForTimeout(2500);await at(615,{T:[ISL[0]+300,ISL[1]+200,0],d:+(process.env.XD||(ph?2300:1700)),az:azB(200),el:.62});
    console.log(T(),'fl xray',JSON.stringify(await pg.evaluate(()=>__lens.fl())));if(want('xr'))await shot('xr');
    if(want('bn')){await pg.evaluate(()=>{window.__bnHold=1;__lens.bnMood(true)});
      await pg.waitForFunction(()=>__lens.bn.built&&__lens.bn.st===2&&__lens.bn.M>=1,null,{timeout:150000}).catch(async()=>console.log('bones not ready'));
      await raf();await at(615,{T:[ISL[0]+300,ISL[1]+200,0],d:+(process.env.XD||(ph?2300:1700)),az:azB(200),el:.62});await pg.waitForTimeout(800);
      console.log(T(),'fl bones',JSON.stringify(await pg.evaluate(()=>__lens.fl())));await shot('bn')}}
  console.log(errs.length?errs.slice(0,8).join('\n'):'no page errors');
  console.log('lensErr',await pg.evaluate('JSON.stringify(window.__lensErr||[])'));
  await b.close();
})();
