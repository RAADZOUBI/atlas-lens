// the 3D world's Build layer: now, Jan 2025, mid 2024, plus the panel text
// node tbuild.js <desk|phone>
const {chromium,devices}=require('playwright');
const mode=process.argv[2]||'desk';
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ctx=mode==='phone'?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  const pg=await ctx.newPage();
  await pg.route('http://lens.local/**',r=>r.fulfill({path:'/home/user/lens/t5/lens.html',contentType:'text/html'}));
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e).slice(0,300)));
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  await pg.goto('http://lens.local/index.html?twq=lo#creek-waters-2');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:120000});
  await pg.waitForFunction("(()=>{const b=document.querySelector('#twinB');return b&&!b.hidden&&!b.disabled})()",null,{timeout:120000});
  await pg.click('#twinB');await pg.waitForFunction('window.__tw&&__tw.on&&__tw.built',null,{timeout:120000});console.log(T(),'twin open');
  const settle=async()=>{await pg.waitForFunction('!__tw.tr',null,{timeout:150000});await pg.waitForTimeout(1500)};
  const shot=async n=>{await pg.screenshot({path:'/home/user/lens/t5/b_'+mode+'_'+n+'.jpg',type:'jpeg',quality:72,timeout:150000});console.log(T(),n,await pg.evaluate("document.querySelector('#twBTx')?document.querySelector('#twBTx').innerText.replace(/\\n/g,' / '):''"))};
  await settle();
  await pg.click('#twLayers button[data-twm="build"]');await pg.waitForTimeout(400);
  await settle();await shot('now');
  for(const [n,v] of [['y2025','2025.0'],['y2024','2024.3']]){
    await pg.evaluate(v=>{const r=document.querySelector('#twBR');r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}))},v);
    await pg.waitForTimeout(1200);await shot(n);
  }
  console.log(errs.slice(0,6).join('\n')||'no page errors');console.log('lensErr',await pg.evaluate('JSON.stringify((window.__lensErr||[]).slice(0,6))'));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
