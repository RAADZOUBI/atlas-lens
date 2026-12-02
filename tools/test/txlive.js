// X-ray on the published site: node txlive.js <tag> <desk|phone> [url]
// Loads the live page (its Mapbox token included, so live traffic is read as a visitor's browser would), the film's MP4s
// answered with the local WebM transcodes. Shots: the stop with X-ray on, and closer over the roads at the lens's hour.
// Prints the live traffic state (__lens.xt) and any page errors.
const {chromium,devices}=require('playwright');
const fs=require('fs');
const [tag,mode,url]=[process.argv[2]||'x',process.argv[3]||'desk',process.argv[4]||'https://atlas-lens.replit.app/'];
const MAP=JSON.parse(fs.readFileSync('/home/user/prod/asm/webmap.json','utf8'));
const OUT=process.env.OUT||'/home/user/prod/xr/shots';fs.mkdirSync(OUT,{recursive:true});
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ctx=mode==='phone'?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  const pg=await ctx.newPage();
  await pg.route(/d2ol7oe51mr4n9\.cloudfront\.net\/.*\.mp4/,r=>{const id=r.request().url().split('/').pop().replace('.mp4','');const f=MAP[id];
    if(!f)return r.continue();
    const buf=fs.readFileSync(f),rg=r.request().headers()['range'],H={'content-type':'video/webm','accept-ranges':'bytes','access-control-allow-origin':'*'};
    if(rg){const m=/bytes=(\d+)-(\d*)/.exec(rg),a=+m[1],e=m[2]?Math.min(+m[2],buf.length-1):buf.length-1;
      return r.fulfill({status:206,body:buf.subarray(a,e+1),headers:{...H,'content-range':`bytes ${a}-${e}/${buf.length}`}})}
    r.fulfill({status:200,body:buf,headers:H})});
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e).slice(0,300)));pg.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text().slice(0,200))});
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  const shot=async n=>{await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:84,timeout:150000});console.log(T(),'shot',n)};
  const raf=()=>pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await pg.goto(url+'#creek-harbour');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForFunction(()=>{const v=document.querySelector('#vin');return v.readyState>=2&&!v.seeking},null,{timeout:60000}).catch(()=>console.log('video not ready'));
  await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{window.__xrHold=1;window.__xrT=1003.6;__lens.xr(true)});
  await pg.waitForFunction(()=>document.body.classList.contains('xr2')&&__lens.xm.st===2,null,{timeout:150000});
  await pg.evaluate(()=>{const h=document.querySelector('#xhint');if(h)h.hidden=true});await raf();await pg.waitForTimeout(400);
  await shot('stop');
  await pg.waitForTimeout(4000);console.log(T(),'traffic',await pg.evaluate('JSON.stringify(__lens.xt)'));
  await pg.evaluate(m=>__lens.xfSet({T:[-300,-600,0],d:m==='phone'?3200:2600,az:2.15,el:.62}),mode);await raf();await pg.waitForTimeout(900);await shot('roads');
  console.log(T(),'traffic',await pg.evaluate('JSON.stringify(__lens.xt)'),'NaN px',await pg.evaluate('__lens.xsNaN().n'));
  console.log(errs.slice(0,10).join('\n')||'no page errors');console.log('lensErr',await pg.evaluate('JSON.stringify((window.__lensErr||[]).slice(0,6))'));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
