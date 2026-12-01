// Photo mode's film: time-lapses on a later date, the fly-in and the rise.
// node tfilm.js <desk|phone>
// Test Chromium has no H.264, so the CDN's MP4 clips are answered with local WebM transcodes (with byte ranges, so seeking works):
//   ffmpeg -i clip.mp4 -an -c:v libvpx-vp9 -b:v 0 -crf 34 -deadline realtime -cpu-used 8 clip.webm
// and /home/user/lens/vid/webmap.json maps each CDN id to its WebM (see HANDOFF.md, Assets).
const {chromium,devices}=require('playwright');
const fs=require('fs');
const mode=process.argv[2]||'desk';
const MAP=JSON.parse(fs.readFileSync('/home/user/lens/vid/webmap.json','utf8'));
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ctx=mode==='phone'?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  const pg=await ctx.newPage();
  await pg.route('http://lens.local/**',r=>r.fulfill({path:'/home/user/lens/t5/lens.html',contentType:'text/html'}));
  await pg.route(/d2ol7oe51mr4n9\.cloudfront\.net\/.*\.mp4/,r=>{const id=r.request().url().split('/').pop().replace('.mp4','');const f=MAP[id];
    if(!f)return r.continue();
    const buf=fs.readFileSync(f),rg=r.request().headers()['range'],H={'content-type':'video/webm','accept-ranges':'bytes','access-control-allow-origin':'*'};
    if(rg){const m=/bytes=(\d+)-(\d*)/.exec(rg),a=+m[1],b=m[2]?Math.min(+m[2],buf.length-1):buf.length-1;
      return r.fulfill({status:206,body:buf.subarray(a,b+1),headers:{...H,'content-range':`bytes ${a}-${b}/${buf.length}`}})}
    r.fulfill({status:200,body:buf,headers:H})});
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e).slice(0,300)));pg.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text().slice(0,200))});
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  await pg.goto('http://lens.local/index.html'+(mode==='phone'?'?twq=lo':'')+'#creek-waters-2');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForFunction("(()=>{const b=document.querySelector('#twinB');return b&&!b.hidden&&!b.disabled})()",null,{timeout:150000});
  await pg.click('#twinB');await pg.waitForFunction('window.__tw&&__tw.on&&__tw.built',null,{timeout:150000});console.log(T(),'twin open');
  await pg.waitForFunction('!__tw.tr',null,{timeout:150000});
  const ready=async()=>{await pg.waitForFunction("__tw.pm&&!__tw.pm.pend&&!__tw.pm.anim&&!__tw.tr&&!__tw.pm.film&&__tw.pm.k>=1&&__tw.pm.tb&&__tw.pm.tb.ok",null,{timeout:150000});await pg.waitForTimeout(700)};
  const st=()=>pg.evaluate("JSON.stringify({shot:__tw.shot,d:__tw.pm&&__tw.pm.d,film:__tw.pm&&__tw.pm.film?__tw.pm.film.kind+':'+(__tw.pm.film.tex.v.currentTime||0).toFixed(2)+(__tw.pm.film.started?'+':'-'):'',t:__lens.t.toFixed(2),txt:document.querySelector('#twPhotoP p')?document.querySelector('#twPhotoP p').innerText:''})");
  // a screenshot takes seconds under SwiftShader, so the clip is paused for it, then let run on
  const hold=async(t)=>{const ok=await pg.waitForFunction(t=>__tw.pm.film&&__tw.pm.film.started&&__tw.pm.film.tex.v.currentTime>t,t,{timeout:60000,polling:50}).then(()=>true).catch(()=>false);
    if(ok)await pg.evaluate(()=>__tw.pm.film.tex.v.pause());return ok};
  const go=async()=>{await pg.evaluate(()=>{if(__tw.pm.film)__tw.pm.film.tex.v.play()})};
  const shot=async n=>{await pg.screenshot({path:`/home/user/lens/t5/f_${mode}_${n}.jpg`,type:'jpeg',quality:72,timeout:150000});console.log(T(),n,await st())};
  await pg.click('#twLayers button[data-twp]');await ready();await shot('p_now');
  await pg.click('#twPhotoP button[data-twpd="2025"]');await ready();await shot('p_2025');
  await pg.click('#twPhotoP button[data-twpd="done"]');
  console.log('held',await hold(2.2));await pg.waitForTimeout(600);await shot('p_tl_mid');await go();
  await ready();await shot('p_done');
  await pg.click('#twPhotoP button[data-twpm]');
  console.log('held',await hold(2.6));await pg.waitForTimeout(600);await shot('fly_mid');await go();
  await ready();await shot('fly_land');
  await pg.click(`#twTabs button[data-tw="street"]`);await ready();
  await pg.click('#twPhotoP button[data-twpm]');
  console.log('held',await hold(2.6));await pg.waitForTimeout(600);await shot('rise_mid');await go();
  await ready();await shot('rise_land');
  await pg.click('#twPhotoP button[data-twpd="done"]');
  console.log('held',await hold(1.2));await pg.waitForTimeout(600);await shot('s_tl_mid');await go();
  await ready();await shot('s_done');
  console.log(errs.slice(0,8).join('\n')||'no page errors');console.log('lensErr',await pg.evaluate('JSON.stringify((window.__lensErr||[]).slice(0,6))'));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
