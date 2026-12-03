// Timing and the buyer match: district timing, the five questions, the match at home 4503. node tmatch.js <tag> <desk|phone>
// Same routing as tv2.js: the film's MP4s are answered with local WebM (/home/user/prod/asm/webmap.json). Page: /home/user/prod/bn/lens_v2.html
const {chromium,devices}=require('playwright');const fs=require('fs');
const [tag,mode]=[process.argv[2]||'m',process.argv[3]||'desk'],ph=mode==='phone',OUT='/home/user/prod/bn/shots';
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ctx=await b.newContext(ph?{...devices['iPhone 13'],deviceScaleFactor:2}:{viewport:{width:1440,height:900}});
  const pg=await ctx.newPage();
  const file='/home/user/prod/bn/lens_v2.html',MAP=JSON.parse(fs.readFileSync('/home/user/prod/asm/webmap.json','utf8'));
  await pg.route('http://lens.local/**',r=>r.fulfill({path:file,contentType:'text/html'}));
  await pg.route(/d2ol7oe51mr4n9\.cloudfront\.net\/.*\.mp4/,r=>{const id=r.request().url().split('/').pop().replace('.mp4','');const f=MAP[id];
    if(!f)return r.continue();
    const buf=fs.readFileSync(f),rg=r.request().headers()['range'],H={'content-type':'video/webm','accept-ranges':'bytes','access-control-allow-origin':'*'};
    if(rg){const m=/bytes=(\d+)-(\d*)/.exec(rg),a=+m[1],e=m[2]?Math.min(+m[2],buf.length-1):buf.length-1;
      return r.fulfill({status:206,body:buf.subarray(a,e+1),headers:{...H,'content-range':`bytes ${a}-${e}/${buf.length}`}})}
    r.fulfill({status:200,body:buf,headers:H})});
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e).slice(0,300)));
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s',shot=async n=>{await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:84,fullPage:ph&&!!process.env.FULL});console.log(T(),'shot',n)};
  const raf=()=>pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const top=async t=>{await pg.evaluate(t=>{const h=[...document.querySelectorAll('#v2L .v2h,#v2R .v2h')].find(x=>x.textContent.startsWith(t));if(h)h.closest('section').scrollIntoView({block:'start'})},t);await raf();await pg.waitForTimeout(400)};
  await pg.goto('http://lens.local/index.html?bones=1#creek-harbour');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});await pg.waitForTimeout(2500);
  await pg.evaluate(()=>{try{localStorage.removeItem('atlasLens.afile')}catch(e){}});
  if(!ph){await top('Timing');await shot('dist_timing')}
  await pg.click('#v2au');await raf();await shot('form0');
  for(const q of ['use:enduser','who:kids','go:car','hz:l','care:school']){await pg.click(`[data-v2q="${q}"]`);await raf()}
  await pg.waitForTimeout(300);await shot('form1');
  console.log(T(),'label',await pg.evaluate(()=>document.querySelector('#v2aul').textContent),'buyer',await pg.evaluate(()=>document.body.dataset.buyer));
  await pg.click('[data-v2q="done"]');await raf();
  await pg.evaluate(()=>__lens.go(5));await pg.waitForFunction(()=>!__lens.flying&&__lens.cur===5,null,{timeout:90000}).catch(()=>console.log('no arrival'));await pg.waitForTimeout(1500);
  if(!ph){await top('Buyer match');await shot('home_match')}else{await pg.screenshot({path:`${OUT}/${tag}_${mode}_home.jpg`,type:'jpeg',quality:84,fullPage:true});console.log(T(),'shot home (full)')}
  console.log(T(),'v2',JSON.stringify(await pg.evaluate(()=>{const v=__lens.v2();return {sc:{atlas:v.sc.atlas,life:v.sc.life},vd:v.vd,tm:v.tm,af:v.af,mt:v.mt}})));
  console.log(errs.length?errs.slice(0,8).join('\n'):'no page errors');
  await b.close();
})();
