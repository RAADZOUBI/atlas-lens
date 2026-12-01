// X-ray at Creek Harbour on the real film: node txr.js <tag> <desk|phone|vid> [lens.html] [first frame] [frames]
// Shots: the photo, the wave half way, the X-ray on (with and without the HUD). Mode vid (1280x720): frames of the switch
// (2.1 s) and 3.5 s of the X-ray, 24 fps, written to $OUT/<tag>_vid/ with P, the X-ray's clock and the lens's clock pinned
// per frame, so SwiftShader's speed does not matter; [first frame] [frames] split the work into jobs under 15 minutes.
// Needs /home/user/prod/asm/webmap.json (film ids -> WebM, Chromium here has no H.264).
const {chromium,devices}=require('playwright');
const fs=require('fs');
const [tag,mode,file,f0,fn]=[process.argv[2]||'x',process.argv[3]||'desk',process.argv[4]||'/home/user/prod/xr/lens.html',+(process.argv[5]||0),+(process.argv[6]||999)];const vid=mode==='vid';
const MAP=JSON.parse(fs.readFileSync('/home/user/prod/asm/webmap.json','utf8'));
const OUT=process.env.OUT||'/home/user/prod/xr/shots';fs.mkdirSync(OUT,{recursive:true});
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ctx=mode==='phone'?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:vid?{width:1280,height:720}:{width:1440,height:900}});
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
  const shot=async(n,q=80)=>{await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:q,timeout:150000});console.log(T(),'shot',n)};
  const raf=()=>pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await pg.goto('http://lens.local/index.html#creek-harbour');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForFunction(()=>{const v=document.querySelector('#vin');return v.readyState>=2&&!v.seeking},null,{timeout:60000}).catch(()=>console.log('video not ready'));
  await pg.waitForTimeout(2500);
  console.log(T(),'loaded',await pg.evaluate('__lens.cur'));
  if(!vid)await shot('photo');
  // the photo's dimming is a CSS transition in real time: pin it per frame instead
  await pg.addStyleTag({content:'#stage video{transition:none!important}'});
  const setP=(P,t)=>pg.evaluate(([P,t])=>{window.__xrHold=P;window.__xrT=t;const k=Math.min(1,P/.333),e=k*k*(3-2*k);
    document.querySelectorAll('#stage video').forEach(v=>{v.style.filter=`brightness(${(1-.58*e).toFixed(3)}) saturate(${(1.08-.83*e).toFixed(3)}) contrast(1.06)`});
    const ho=document.querySelector('#holo');if(ho){ho.style.transition='none';ho.style.opacity=String(Math.max(0,1-P/.15))}},[P,t]);
  await setP(0,1000);
  await pg.evaluate(()=>__lens.xr(true));
  await pg.waitForFunction(()=>document.body.classList.contains('xr')||(window.__lensErr||[]).length,null,{timeout:120000});
  console.log(T(),'x-ray built',await pg.evaluate('JSON.stringify(window.__lensErr||[])'));
  if(!vid){
    await setP(.45,1000);await raf();await pg.waitForTimeout(300);await shot('mid');
    await setP(1,1000);await raf();await pg.waitForTimeout(300);await shot('on');
    await pg.addStyleTag({content:'#top,#layers,#intel,#radar,#depth,#marks,#geo,#tele,#compass,#win,#sunm,#sweep,#twl{visibility:hidden!important}'});await raf();await shot('clean');
  }else{
    // the lens's clock runs in real time: show a pinned copy that moves with the frames
    const c0=await pg.evaluate(()=>{const c=document.querySelector('#clk'),s=document.createElement('b');s.id='clkv';c.style.display='none';c.after(s);return c.textContent});
    const [h,m,sec]=c0.split(':').map(Number),base=h*3600+m*60+sec;
    const D=`${OUT}/${tag}_vid`;fs.mkdirSync(D,{recursive:true});
    // the X-ray's clock starts so that a pulse leaves 4503 just as the switch completes (pulses at multiples of 4.5 s)
    const F=24,on=2.1,T0=1003.5-on,N1=Math.round(on*F),list=[];
    for(let i=0;i<=N1;i++)list.push([i/N1,T0+i/F]);
    for(let i=1;i<=3.5*F;i++)list.push([1,T0+on+i/F]);
    for(let n=f0;n<Math.min(list.length,f0+fn);n++){
      const [P,t]=list[n],k=Math.floor(base+(t-T0)),cl=[Math.floor(k/3600)%24,Math.floor(k/60)%60,k%60].map(v=>String(v).padStart(2,'0')).join(':');
      await setP(P,t);await pg.evaluate(cl=>{document.querySelector('#clkv').textContent=cl},cl);await raf();
      await pg.screenshot({path:`${D}/f${String(n).padStart(4,'0')}.jpg`,type:'jpeg',quality:90,timeout:150000});
      if(n%10===0)console.log(T(),'frame',n,'/',list.length);
    }
    console.log(T(),'frames done',f0,'to',Math.min(list.length,f0+fn)-1);
  }
  console.log(errs.slice(0,10).join('\n')||'no page errors');console.log('lensErr',await pg.evaluate('JSON.stringify((window.__lensErr||[]).slice(0,6))'));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
