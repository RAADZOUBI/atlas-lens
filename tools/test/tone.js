// one look: the lens, then the 3D model as the world under the lens (tower and project shots); desktop or phone
// node tone.js <tag> <desk|phone> [shots]      shots: comma list of tower,project,floor,home (default tower,project)
// env: MBT (token). Frames go to /home/user/lens/shots/<tag>_<mode>_<name>.jpg
const {chromium,devices}=require('playwright');
const TOKEN=require('./_token.js');
const [tag,mode,list]=[process.argv[2]||'o',process.argv[3]||'desk',(process.argv[4]||'tower,project').split(',')];
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=mode==='phone'?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  const pg=await ctx.newPage();
  await pg.route('http://lens.local/**',r=>r.fulfill({path:'/home/user/lens/t5/lens.html',contentType:'text/html'}));
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e).slice(0,300)));pg.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text().slice(0,200))});
  pg.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url().replace(/access_token=[^&]+/,'access_token=…').slice(0,160))});
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  const shot=async n=>{await pg.screenshot({path:`/home/user/lens/shots/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:78,timeout:150000});console.log(T(),'shot',n)};
  await pg.goto('http://lens.local/index.html?mbt='+TOKEN+'#dubai');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForTimeout(2500);await shot('lens');
  await pg.click('#w3d');
  await pg.waitForFunction('window.__tw&&__tw.on&&__tw.built',null,{timeout:150000});console.log(T(),'model open');
  const settle=async()=>{await pg.waitForFunction('!__tw.tr',null,{timeout:150000,polling:500});
    await pg.waitForFunction('__tw.satOk>=3||__tw.flat',null,{timeout:90000,polling:500}).catch(()=>console.log('satellite not loaded'));
    await pg.evaluate(()=>{__tw.user=true;__tw.ctl.autoRotate=false});await pg.waitForTimeout(2500)};
  for(const s of list){
    await settle();await pg.click(`#dstops [data-i3="${{project:2,tower:3,floor:4,home:5}[s]}"]`);await pg.waitForTimeout(600);
    await settle();await shot(s);
    console.log('  holo',await pg.evaluate("(()=>{const h=document.querySelector('#holo');return h.className+' '+h.style.transform+' '+getComputedStyle(h).opacity})()"));
    console.log('  rail',await pg.evaluate("[...document.querySelectorAll('#dstops li')].map(l=>(l.classList.contains('cur')?'*':'')+l.querySelector('span').textContent).join(' | ')"));
    console.log('  crumbs',await pg.evaluate("document.querySelector('#crumbs').innerText.replace(/\\n/g,' ')"),'| panel',await pg.evaluate("document.querySelector('#ih h2').textContent"));
  }
  if(mode==='phone'){await pg.evaluate('scrollTo(0,document.body.scrollHeight*.36)');await pg.waitForTimeout(800);await shot('panel');await pg.evaluate('scrollTo(0,0)')}
  console.log('sat',await pg.evaluate('JSON.stringify({ok:__tw.satOk,flat:!!__tw.flat})'));
  console.log(errs.slice(0,10).join('\n')||'no page errors');console.log('lensErr',await pg.evaluate('JSON.stringify((window.__lensErr||[]).slice(0,6))'));
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
