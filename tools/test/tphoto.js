// the 3D world's Photo mode: enter, hover and pick a floor, wipe, dates, stations, leave
// node tphoto.js <desk|phone>
const {chromium,devices}=require('playwright');
const mode=process.argv[2]||'desk';
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=mode==='phone'?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  const pg=await ctx.newPage();
  await pg.route('http://lens.local/**',r=>r.fulfill({path:'/home/user/lens/t5/lens.html',contentType:'text/html'}));
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e).slice(0,300)));pg.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text().slice(0,200))});
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  await pg.goto('http://lens.local/index.html'+(mode==='phone'?'?twq=lo':'')+'#creek-waters-2');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForFunction("(()=>{const b=document.querySelector('#twinB');return b&&!b.hidden&&!b.disabled})()",null,{timeout:150000});
  await pg.click('#twinB');await pg.waitForFunction('window.__tw&&__tw.on&&__tw.built',null,{timeout:150000});console.log(T(),'twin open');
  await pg.waitForFunction('!__tw.tr',null,{timeout:150000});
  const ready=async()=>{await pg.waitForFunction("__tw.pm&&!__tw.pm.pend&&!__tw.pm.anim&&!__tw.tr&&!__tw.pm.film&&__tw.pm.k>=1&&__tw.pm.tb&&__tw.pm.tb.ok",null,{timeout:150000});await pg.waitForTimeout(900)};
  const shot=async n=>{await pg.screenshot({path:`/home/user/lens/t5/p_${mode}_${n}.jpg`,type:'jpeg',quality:72,timeout:150000});
    console.log(T(),n,await pg.evaluate("JSON.stringify({shot:__tw.shot,d:__tw.pm&&__tw.pm.d,on:__tw.pm&&__tw.pm.on,xd:__tw.pm&&Math.round(__tw.pm.xd),tip:(document.querySelector('#twTip')&&!document.querySelector('#twTip').hidden)?document.querySelector('#twTip').innerText.replace(/\\n/g,' / '):''})"))};
  await pg.click('#twLayers button[data-twp]');console.log(T(),'photo on');
  await ready();await shot('project_now');
  // point at CW2 level 30, then tap it
  const pt=await pg.evaluate(()=>{const W=__tw,T=W.T,o=W.pm.tw.cw2,v=o.tg.localToWorld(new T.Vector3(0,4.2+29*3.35+1.6,0)).project(W.cam);
    return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]});
  await pg.mouse.move(pt[0]-20,pt[1]);await pg.mouse.move(pt[0],pt[1]);await pg.waitForTimeout(1500);await shot('hover');
  await pg.mouse.click(pt[0],pt[1]);await pg.waitForTimeout(1500);await shot('select');
  // wipe: drag from the left to the middle
  const vw=pg.viewportSize();
  await pg.mouse.move(vw.width*.12,vw.height*.7);await pg.mouse.down();await pg.mouse.move(vw.width*.3,vw.height*.7,{steps:4});await pg.mouse.move(vw.width*.55,vw.height*.7,{steps:4});await pg.mouse.up();
  await pg.waitForTimeout(1500);await shot('wipe');
  // backwards date changes fade (forward ones play the time-lapse, see tfilm.js)
  await pg.click('#twPhotoP button[data-twpd="2025"]');await ready();await shot('project_2025');
  await pg.mouse.move(5,vw.height*.7);await pg.mouse.down();await pg.mouse.move(1,vw.height*.7,{steps:2});await pg.mouse.up();
  for(const s of ['tower','street']){await pg.click(`#twTabs button[data-tw="${s}"]`);await ready();await shot(s+'_2025')}
  await pg.click('#twLayers button[data-twp]');await pg.waitForTimeout(1500);await shot('off');
  console.log(errs.slice(0,8).join('\n')||'no page errors');console.log('lensErr',await pg.evaluate('JSON.stringify((window.__lensErr||[]).slice(0,6))'));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
