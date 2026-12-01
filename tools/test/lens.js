// full lens on the live map: Dubai, Creek Harbour, Creek Waters 2, a picked building; desktop or phone
// node lens.js <tag> <desk|phone> [lens.html] [extra query]   env: MBT (token), SKIP, MAPONLY, VISIT, NOTWIN
const {chromium,devices}=require('playwright');
const TOKEN=require('./_token.js');
const [tag,mode,file,extra]=[process.argv[2]||'d',process.argv[3]||'desk',process.argv[4]||'lens.html',process.argv[5]||''];
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ctx=mode==='phone'?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  const pg=await ctx.newPage();
  await pg.route('http://lens.local/**',r=>r.fulfill({path:'/home/user/lens/t5/'+file,contentType:'text/html'}));
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e).slice(0,300)));pg.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url().slice(0,150))});
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  await pg.goto('http://lens.local/index.html?mbt='+TOKEN+extra+'#dubai');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:120000});
  await pg.click('#wLive');await pg.waitForFunction('__lens.live.act',null,{timeout:90000});console.log(T(),'live');
  const settle=async(n=60)=>{await pg.waitForFunction('!__lens.flying',null,{timeout:120000});for(let k=0;k<n;k++){await pg.waitForTimeout(700);const ok=await pg.evaluate('(()=>{const m=__lens.live.map;return m.isStyleLoaded()&&m.areTilesLoaded()&&!m.isMoving()})()');if(ok&&k>3)return k}return -1};
  const shot=async n=>{await pg.screenshot({path:'/home/user/lens/t5/'+tag+'_'+n+'.jpg',type:'jpeg',quality:70,timeout:120000});console.log(T(),n)};
  if(!process.env.SKIP){await settle();await shot('dubai');
  await pg.keyboard.press('2');await pg.waitForTimeout(400);await settle();await shot('harbour');}
  await pg.keyboard.press('3');await pg.waitForTimeout(400);await settle();await shot('cw2');
  if(process.env.MAPONLY){await pg.evaluate("for(const s of ['#marks','#geo','#holo','#twinB','#livenote','#win'])document.querySelector(s).style.visibility='hidden'");await pg.waitForTimeout(500);await shot('maponly');await pg.evaluate("for(const s of ['#marks','#geo','#holo','#twinB','#livenote','#win'])document.querySelector(s).style.visibility=''")}
  // pick a building: try points across the map until the chip shows
  const pts=mode==='phone'?[[300,260],[90,250],[320,180],[60,200]]:[[1000,330],[560,360],[980,420],[520,300],[900,300]];
  for(const [x,y] of pts){await pg.mouse.click(x,y);await pg.waitForTimeout(900);const on=await pg.evaluate("!document.querySelector('#bchip').hidden");if(on){console.log('picked at',x,y,await pg.evaluate("document.querySelector('#bchip').textContent"));break}}
  await settle(20);await shot('pick');
  if(process.env.VISIT){
    const has=await pg.evaluate("!!document.querySelector('#card [data-act=visit]')");
    if(!has){await pg.evaluate("document.querySelector('.lb[data-id=burj]')&&document.querySelector('.lb[data-id=burj]').click()");await pg.waitForTimeout(600)}
    await pg.click('#card [data-act=visit]');await pg.waitForTimeout(5200);await settle(40);await shot('burj');
    console.log('note',await pg.evaluate("document.querySelector('#livenote').textContent"));
  }
  if(mode!=='phone'&&!process.env.NOTWIN){
    await pg.waitForFunction("(()=>{const b=document.querySelector('#twinB');return b&&!b.hidden&&!b.disabled})()",null,{timeout:120000});
    await pg.click('#twinB');await pg.waitForFunction('window.__tw&&__tw.on&&__tw.built',null,{timeout:120000});
    await pg.waitForFunction('!__tw.tr',null,{timeout:150000});await pg.waitForTimeout(1500);await shot('twin');
  }
  console.log(errs.slice(0,8).join('\n')||'no page errors');console.log('lensErr',await pg.evaluate('JSON.stringify((window.__lensErr||[]).slice(0,6))'));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
