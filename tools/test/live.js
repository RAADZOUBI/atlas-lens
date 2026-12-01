// the published site (token injected by the Replit server): opens live 3D at Creek Waters 2 and takes one shot
// node live.js <desk|phone>
const {chromium,devices}=require('playwright');
const mode=process.argv[2]||'desk';
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ctx=mode==='phone'?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e).slice(0,200)));
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  await pg.goto('https://atlas-lens.replit.app/?v='+Date.now()+'#creek-waters-2');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:120000});
  await pg.click('#wLive');await pg.waitForFunction('__lens.live.act',null,{timeout:90000});
  for(let k=0;k<80;k++){await pg.waitForTimeout(700);const ok=await pg.evaluate('(()=>{const m=__lens.live.map;return m.isStyleLoaded()&&m.areTilesLoaded()&&!m.isMoving()})()');if(ok&&k>4)break}
  await pg.screenshot({path:'/home/user/lens/t5/live_'+mode+'.jpg',type:'jpeg',quality:72,timeout:120000});
  console.log(T(),'shot',await pg.evaluate("JSON.stringify({layers:__lens.live.map.getStyle().layers.length,towers:!!__lens.live.map.getLayer('cw-glass'),err:(window.__lensErr||[]).slice(0,4)})"));
  console.log(errs.join('\n')||'no page errors');await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
