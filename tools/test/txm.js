// X-ray map at Creek Harbour on the real film and the real map data: node txm.js <tag> <desk|phone> [lens.html]
// Shots: the map at the stop, a tap (building or cell card), the free camera (moved, zoomed out, turned), the grid on Pulse.
// Needs /home/user/prod/asm/webmap.json (film ids -> WebM; Chromium here has no H.264). Map data and three.js come from the web.
const {chromium,devices}=require('playwright');
const fs=require('fs');
const [tag,mode,file]=[process.argv[2]||'x',process.argv[3]||'desk',process.argv[4]||'/home/user/prod/xr/lens.html'];
const MAP=JSON.parse(fs.readFileSync('/home/user/prod/asm/webmap.json','utf8'));
const OUT=process.env.OUT||'/home/user/prod/xr/shots';fs.mkdirSync(OUT,{recursive:true});
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ctx=mode==='phone'?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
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
  const shot=async n=>{await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:82,timeout:150000});console.log(T(),'shot',n)};
  const raf=()=>pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const xm=()=>pg.evaluate('JSON.stringify(__lens.xm)');
  await pg.goto('http://lens.local/index.html#creek-harbour');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForFunction(()=>{const v=document.querySelector('#vin');return v.readyState>=2&&!v.seeking},null,{timeout:60000}).catch(()=>console.log('video not ready'));
  await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{window.__xrHold=1;window.__xrT=1003.2;__lens.xr(true)});
  await pg.waitForFunction(()=>document.body.classList.contains('xr2')&&__lens.xm.st!==1&&__lens.xm.st!==0,null,{timeout:150000});
  await pg.evaluate(()=>{const h=document.querySelector('#xhint');if(h)h.hidden=true});
  console.log(T(),'x-ray on',await xm());await raf();await pg.waitForTimeout(500);await shot('map');
  const box=await pg.locator('#stage').boundingBox(),at=(fx,fy)=>[box.x+box.width*fx,box.y+box.height*fy];
  // a tap on the foreground city (no tags there)
  const [tx,ty]=mode==='phone'?at(.30,.80):at(.33,.72);await pg.mouse.click(tx,ty);await raf();await pg.waitForTimeout(400);
  console.log(T(),'tap',await xm());await shot('tap');
  // free camera: move, zoom out, turn
  const [cx,cy]=at(.45,.62);
  if(mode==='desk'){
    await pg.mouse.move(cx,cy);await pg.mouse.down();for(let i=1;i<=6;i++)await pg.mouse.move(cx+i*18,cy+i*14);await pg.mouse.up();
    for(let i=0;i<4;i++){await pg.mouse.move(cx,cy);await pg.mouse.wheel(0,110);await pg.waitForTimeout(60)}
    await pg.mouse.move(cx,cy);await pg.mouse.down({button:'right'});for(let i=1;i<=6;i++)await pg.mouse.move(cx-i*22,cy+i*10);await pg.mouse.up({button:'right'});
  }else{
    const cdp=await pg.context().newCDPSession(pg),tp=(pts,type)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((p,i)=>({x:p[0],y:p[1],id:i}))});
    await tp([[cx,cy]],'touchStart');for(let i=1;i<=6;i++)await tp([[cx+i*8,cy+i*8]],'touchMove');await tp([],'touchEnd');
    await tp([[cx-50,cy],[cx+50,cy]],'touchStart');for(let i=1;i<=6;i++)await tp([[cx-50+i*5,cy-i*3],[cx+50-i*5,cy+i*3]],'touchMove');await tp([],'touchEnd');
  }
  await raf();await pg.waitForTimeout(500);console.log(T(),'free',await xm());await shot('free');
  await pg.evaluate(()=>{const b=document.querySelector('[data-xm="pulse"]');if(b)b.click()});await pg.waitForTimeout(900);await raf();await shot('pulse');
  console.log(errs.slice(0,10).join('\n')||'no page errors');console.log('lensErr',await pg.evaluate('JSON.stringify((window.__lensErr||[]).slice(0,6))'));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
