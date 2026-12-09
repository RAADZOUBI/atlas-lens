// The Desk over the running Lens, in the Higgsfield sandbox (the film streams from the CDN, as in ttr.js):
//   node tdesklens.js <tag> <desk|phone> <repo checkout dir | https://atlas-lens.replit.app/>
// A checkout is served as http://lens.local/ (index.html and data/), so the Desk reads its files from that checkout first.
// Checks: without ?desk the Lens is unchanged (no Desk button, the Desk shut); with ?desk the Desk opens on Today over the Lens,
// with the engine's posts and the demo agency's cases; Lens ▸ goes back to the running Lens, which now has the Desk button;
// the button opens the Desk again; Stockyard lists projects; no page errors.
const {chromium,devices}=require('playwright');
const fs=require('fs'),path=require('path');
const [tag,mode,src]=[process.argv[2]||'dl',process.argv[3]||'desk',process.argv[4]||'/home/user/desk/atlas-lens'];
const LIVE=/^https?:/.test(src),OUT=process.env.OUT||'/home/user/desk/shots';fs.mkdirSync(OUT,{recursive:true});
const ok=[],bad=[],check=(n,c,x)=>{(c?ok:bad).push(n);console.log((c?'PASS ':'FAIL ')+n+(x&&!c?'  ['+x+']':''))};
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--disable-accelerated-2d-canvas']});
  const ph=mode==='phone',ctx=ph?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  const pg=await ctx.newPage();
  const root=path.resolve(src);
  if(!LIVE)await pg.route('http://lens.local/**',r=>{const u=new URL(r.request().url()),f=path.join(root,decodeURIComponent(u.pathname));
    if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.fulfill({status:404,contentType:'text/plain',body:'not found'});
    r.fulfill({path:f,contentType:f.endsWith('.html')?'text/html':/\.(json|geojson)$/.test(f)?'application/json':f.endsWith('.csv')?'text/csv':'application/octet-stream'})});
  const pe=[],ce=[];pg.on('pageerror',e=>pe.push(String(e.stack||e).slice(0,400)));pg.on('console',m=>{if(m.type()==='error')ce.push(m.text().slice(0,160))});
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  const shot=async n=>{await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:82,timeout:180000});console.log(T(),'shot',n)};
  const base=LIVE?src.replace(/\/?$/,'/'):'http://lens.local/index.html';
  // 1. the Lens as everyone sees it
  await pg.goto(base);
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForTimeout(3500);
  check('without ?desk: no Desk button, the Desk shut',(await pg.$$eval('[data-desk]',E=>E.length))===0&&await pg.$eval('#desk',e=>e.hidden).catch(()=>false));
  check('the Lens film is playing',await pg.evaluate(()=>{const v=[...document.querySelectorAll('video')].find(x=>x.readyState>=2);return !!v}));
  await shot('1_lens');
  // 2. ?desk: the Desk opens on Today over the Lens
  await pg.goto(base+'?desk');
  await pg.waitForSelector('#desk:not([hidden]) #dkMain .dkbrief',{timeout:150000});
  await pg.waitForSelector('#dkMain .dkpost.ag',{timeout:150000}).catch(()=>{});
  const plate=await pg.$eval('#dkEng',e=>e.textContent).catch(()=>'');
  check('the engine plate reads the manifest',/30 Nov 2026/.test(plate),plate.replace(/\s+/g,' ').slice(0,120));
  const nE=await pg.$$eval('#dkMain .dkpost:not(.ag)',E=>E.length),nA=await pg.$$eval('#dkMain .dkpost.ag',E=>E.length);
  check('Today: the engine\'s posts and the agency\'s cases',nE>0&&nA>0,`${nE} engine, ${nA} agency`);
  const ag=await pg.$eval('.dkbrief .tx.ag',e=>e.textContent).catch(()=>'none');console.log(T(),'agency brief:',ag);
  await shot('2_desk_today');
  // the Lens under the Desk finishes loading too
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000}).catch(()=>console.log('lens still loading under the Desk'));
  // 3. Lens ▸ goes back to the running Lens, which now has the Desk button
  await pg.click('#dkBack');await pg.waitForTimeout(3000);
  const vis=await pg.evaluate(()=>[...document.querySelectorAll('.v2mood [data-desk="open"]')].some(x=>x.offsetParent));
  check('Lens ▸: the Desk shuts, the Lens shows again',await pg.$eval('#desk',e=>e.hidden));
  check('with ?desk the mood switch has the Desk button',(await pg.$$eval('.v2mood [data-desk="open"]',E=>E.length))>0,vis?'':'attached, not visible on this screen');
  console.log(T(),'Desk button visible:',vis);
  await shot('3_lens_with_button');
  // 4. the button opens the Desk again; Stockyard over the Lens
  await pg.evaluate(()=>{const b=[...document.querySelectorAll('.v2mood [data-desk="open"]')].find(x=>x.offsetParent)||document.querySelector('.v2mood [data-desk="open"]');b.click()});
  await pg.waitForSelector('#desk:not([hidden]) #dkMain',{timeout:30000});
  check('the Desk button opens the Desk',!(await pg.$eval('#desk',e=>e.hidden)));
  await pg.click('#dkNav [data-dkview="stockyard"]');
  await pg.waitForSelector('#dkList .dkrow',{timeout:120000}).catch(()=>{});
  check('Stockyard lists projects',(await pg.$$eval('#dkList .dkrow',E=>E.length))>0);
  await shot('4_stockyard');
  check('no page errors',pe.length===0,pe.join(' | '));
  if(ce.length)console.log(T(),'console errors (not failures):',[...new Set(ce)].slice(0,6).join(' | '));
  console.log(`\n[${tag} ${mode}] ${ok.length} passed, ${bad.length} failed`);
  await b.close();process.exit(bad.length?1:0)})().catch(e=>{console.log('ERROR',e.message);process.exit(2)});
