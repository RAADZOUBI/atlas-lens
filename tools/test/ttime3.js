// the towers on the time rail (live map): now, then each date in TS ("2025.0:y2025,2028.2:done,2023.5:plan")
// node ttime3.js <tag> <desk|phone> [hash]   env: MBT (token), TS
const {chromium,devices}=require('playwright');
const TOKEN=require('./_token.js');
const [tag,mode,hash]=[process.argv[2]||'t',process.argv[3]||'desk',process.argv[4]||'creek-waters-2'];
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ctx=mode==='phone'?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  const pg=await ctx.newPage();
  await pg.route('http://lens.local/**',r=>r.fulfill({path:'/home/user/lens/t5/lens.html',contentType:'text/html'}));
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e).slice(0,300)));
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  await pg.goto('http://lens.local/index.html?mbt='+TOKEN+'#'+hash);
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:120000});
  await pg.click('#wLive');await pg.waitForFunction('__lens.live.act',null,{timeout:90000});
  const settle=async(n=60)=>{await pg.waitForFunction('!__lens.flying',null,{timeout:120000});for(let k=0;k<n;k++){await pg.waitForTimeout(600);const ok=await pg.evaluate('(()=>{const m=__lens.live.map;return m.isStyleLoaded()&&m.areTilesLoaded()&&!m.isMoving()})()');if(ok&&k>3)return k}return -1};
  const info=()=>pg.evaluate("JSON.stringify({t:__lens.t.toFixed(2),cw2:(document.querySelector('.lb[data-id=cw2] span')||{}).textContent,cw1:(document.querySelector('.lb[data-id=cw1] span')||{}).textContent,lab:(document.querySelector('.clt')||{}).textContent,n:__lens.live.map.querySourceFeatures('cw').length})");
  const shot=async n=>{await pg.screenshot({path:'/home/user/lens/t5/'+tag+'_'+n+'.jpg',type:'jpeg',quality:70,timeout:120000});console.log(T(),n,await info())};
  await settle();
  try{await pg.waitForFunction("!!__lens.live.map.getLayer('cw-3d')&&__lens.live.map.getLayoutProperty('cw-proxy','visibility')==='visible'",null,{timeout:60000});console.log(T(),'3d layer up')}catch(e){console.log(T(),'no 3d layer',await pg.evaluate('JSON.stringify((window.__lensErr||[]).slice(0,6))'))}
  await pg.waitForTimeout(1500);await settle(20);await shot('now');
  for(const [n,t] of (process.env.TS||'2025.0:y2025,2028.2:done,2023.5:plan').split(',').map(x=>x.split(':')).map(([t,n])=>[n,+t])){
    await pg.evaluate(`__lens.setT(${t})`);await pg.waitForTimeout(900);await settle(20);await shot(n);
  }
  console.log(errs.slice(0,6).join('\n')||'no page errors');console.log('lensErr',await pg.evaluate('JSON.stringify((window.__lensErr||[]).slice(0,6))'));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
