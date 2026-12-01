// clean 3D-world frames for photoreal renders: no UI, 1920x1080, Build layer at a given date and station
// node rshot.js project:now,tower:2025.0,street:done        (date = now | yyyy.yy | done)
// The camera is pinned on its station: the wide shot's idle orbit is stopped the moment each flight lands, so every
// frame (and the photo rendered from it) lines up exactly with the in-app camera. Frames go to /home/user/lens/rend/.
const {chromium}=require('playwright');
const list=(process.argv[2]||'project:now').split(',');
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  const pg=await ctx.newPage();
  await pg.route('http://lens.local/**',r=>r.fulfill({path:'/home/user/lens/t5/lens.html',contentType:'text/html'}));
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e).slice(0,300)));
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  await pg.goto('http://lens.local/index.html#creek-waters-2');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForFunction("(()=>{const b=document.querySelector('#twinB');return b&&!b.hidden&&!b.disabled})()",null,{timeout:150000});
  await pg.click('#twinB');await pg.waitForFunction('window.__tw&&__tw.on&&__tw.built',null,{timeout:150000});console.log(T(),'twin open');
  const settle=async()=>{await pg.waitForFunction('!__tw.tr',null,{timeout:150000,polling:'raf'});
    await pg.evaluate(()=>{__tw.user=true;__tw.ctl.autoRotate=false});await pg.waitForTimeout(2500)};
  await settle();
  await pg.click('#twLayers button[data-twm="build"]');await settle();
  const hide=v=>pg.evaluate(v=>{for(const el of document.querySelectorAll('#twin > *'))if(el.id!=='twc')el.style.visibility=v},v);
  for(const it of list){
    const [shot,tm]=it.split(':');
    const t=tm==='now'?null:tm==='done'?'2028.2':tm;
    if(t!==null)await pg.evaluate(t=>{const r=document.querySelector('#twBR');r.value=t;r.dispatchEvent(new Event('input',{bubbles:true}))},t);
    await pg.click(`#twTabs button[data-tw="${shot}"]`).catch(()=>{});
    await settle();
    await hide('hidden');await pg.waitForTimeout(800);
    const f=`/home/user/lens/rend/src_${shot}_${tm}.png`;
    await pg.screenshot({path:f,type:'png',timeout:150000});
    await hide('');
    console.log(T(),'shot',f,await pg.evaluate("document.querySelector('#twBTx').innerText.replace(/\\n/g,' / ')"));
  }
  console.log(errs.slice(0,6).join('\n')||'no page errors');
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
