// The 4503 descent: every stop of the film, desktop or phone, plus a frame in the middle of each new move.
// node t4503.js <tag> <desk|phone> [lens.html]
// Test Chromium has no H.264: the film's MP4s are answered with local WebM transcodes (byte ranges, so seeking works).
// /home/user/prod/asm/webmap.json maps each CDN id to its WebM.
const {chromium,devices}=require('playwright');
const fs=require('fs');
const [tag,mode,file]=[process.argv[2]||'h',process.argv[3]||'desk',process.argv[4]||'/home/user/prod/lens4503.html'];
const MAP=JSON.parse(fs.readFileSync('/home/user/prod/asm/webmap.json','utf8'));
const OUT='/home/user/prod/shots';fs.mkdirSync(OUT,{recursive:true});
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
  pg.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url().slice(0,150))});
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  const shot=async n=>{await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:74,timeout:150000});console.log(T(),'shot',n)};
  const st=()=>pg.evaluate("JSON.stringify({cur:__lens.cur,p:+__lens.p.toFixed(1),fly:__lens.flying,mv:document.body.classList.contains('mv'),crumbs:document.querySelector('#crumbs').innerText.replace(/\\n/g,' '),h2:(document.querySelector('#ih h2')||{}).textContent,q:(document.querySelector('#ih .q45 span')||{}).textContent,marks:[...document.querySelectorAll('#marks .on')].length,holo:document.querySelector('#holo').classList.contains('on')})");
  await pg.goto('http://lens.local/index.html#dubai');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForTimeout(2500);
  console.log(T(),'loaded',await st());
  const names=['dubai','harbour','cw2','tower','l45','home','view'];
  for(let j=0;j<7;j++){
    await pg.evaluate(j=>__lens.go(j,{jump:true}),j);
    await pg.waitForFunction(j=>__lens.cur===j&&!__lens.flying,j,{timeout:60000});
    await pg.waitForFunction(()=>{const v=document.querySelector('#vin');return v.readyState>=2&&!v.seeking},null,{timeout:60000}).catch(()=>console.log('video not ready'));
    await pg.waitForTimeout(2200);
    await shot(names[j]);console.log('  ',await st());
  }
  if(mode==='desk'){
    // a frame inside each new move: fly down from stop 3 and pause on the way
    for(const [j,frac,n] of [[3,.5,'mv34'],[4,.5,'mv45'],[5,.55,'mv56'],[6,.5,'mv67']]){
      await pg.evaluate(j=>__lens.go(j-1,{jump:true}),j);await pg.waitForFunction(j=>__lens.cur===j-1,j,{timeout:60000});await pg.waitForTimeout(800);
      await pg.evaluate(j=>__lens.go(j,{rate:1}),j);
      const R=[0,120,240,372,492,612,732],tgt=R[j-1]+(R[j]-R[j-1])*frac;
      const ok=await pg.waitForFunction(t=>__lens.p>=t,tgt,{timeout:60000,polling:50}).then(()=>true).catch(()=>false);
      await pg.evaluate(()=>{document.querySelector('#vin').pause()});await pg.waitForTimeout(700);
      await shot(n);console.log('  ',ok,await st());
    }
    // the roadmap
    await pg.evaluate(()=>__lens.go(6,{jump:true}));await pg.waitForTimeout(1500);
    await pg.click('#roadB');await pg.waitForTimeout(700);await shot('road');
    console.log('  road',await pg.evaluate("!document.querySelector('#road').hidden"));
  }else{
    await pg.click('#roadB');await pg.waitForTimeout(700);await shot('road');
  }
  console.log(errs.slice(0,10).join('\n')||'no page errors');console.log('lensErr',await pg.evaluate('JSON.stringify((window.__lensErr||[]).slice(0,6))'));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
