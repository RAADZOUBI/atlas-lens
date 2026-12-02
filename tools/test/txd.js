// X-ray sun and shade on the real film and real map data: node txd.js <tag> <desk|phone> [lens.html]
// Shots: Creek Harbour at 16:00 (shadows), looking west at 16:50 (the sun, its path, the glint), the same view at night
// (19:30, closer: windows and streets), and a tapped grid cell with its hours of direct sun. Same routing as txs.js.
const {chromium,devices}=require('playwright');
const fs=require('fs');
const [tag,mode,file]=[process.argv[2]||'x',process.argv[3]||'desk',process.argv[4]||'/home/user/prod/xr/lens.html'];
const MAP=JSON.parse(fs.readFileSync('/home/user/prod/asm/webmap.json','utf8'));
const OUT=process.env.OUT||'/home/user/prod/xr/shots';fs.mkdirSync(OUT,{recursive:true});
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
  const shot=async n=>{await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:84,timeout:150000});console.log(T(),'shot',n)};
  const raf=()=>pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const at=async(m,v)=>{if(v)await pg.evaluate(v=>__lens.xfSet(v),v);await pg.evaluate(m=>__lens.sun(m),m);await raf();await pg.waitForTimeout(700);
    console.log(T(),m,await pg.evaluate('JSON.stringify(__lens.xs)'),'NaN px',await pg.evaluate('__lens.xsNaN().n'))};
  await pg.goto('http://lens.local/index.html#creek-harbour');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForFunction(()=>{const v=document.querySelector('#vin');return v.readyState>=2&&!v.seeking},null,{timeout:60000}).catch(()=>console.log('video not ready'));
  await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{window.__xrHold=1;window.__xrT=1003.6;__lens.xr(true)});
  await pg.waitForFunction(()=>document.body.classList.contains('xr2')&&__lens.xm.st===2,null,{timeout:150000});
  await pg.evaluate(()=>{const h=document.querySelector('#xhint');if(h)h.hidden=true});
  const near={T:[-60,-180,0],d:ph?3000:2300,az:2.15,el:.62},west={T:[-60,-180,20],d:ph?1700:1400,az:1.373,el:.1},close={T:[-60,-180,40],d:ph?1300:1000,az:2.15,el:.32};
  await at(960,near);await shot('aft');
  if(!ph){await at(1010,west);await shot('west');await at(1170,close);await shot('night')}
  // a grid cell at 16:00: the first of a few points on the stage that lands on one
  await at(960,near);
  const box=await pg.locator('#stage').boundingBox();
  for(const [x,y] of [[.64,.68],[.55,.76],[.72,.74],[.45,.72],[.6,.84],[.35,.8]]){
    await pg.evaluate(([x,y])=>__lens.xmPick(x,y),[box.x+box.width*x,box.y+box.height*y]);
    const s=await pg.evaluate('JSON.stringify(__lens.xm.sel&&{k:__lens.xm.sel.k,i:__lens.xm.sel.i,sun:__lens.xm.sel.sun&&__lens.xm.sel.sun.v})');
    console.log(T(),'pick',x,y,s);if(s&&JSON.parse(s).k==='cell')break;
  }
  await raf();await pg.waitForTimeout(500);await shot('cell');
  if(ph){await pg.evaluate(()=>{const el=document.querySelector('.xsel');if(el)el.scrollIntoView({block:'start'})});await pg.waitForTimeout(400);await shot('card')}
  console.log(errs.slice(0,10).join('\n')||'no page errors');console.log('lensErr',await pg.evaluate('JSON.stringify((window.__lensErr||[]).slice(0,6))'));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
