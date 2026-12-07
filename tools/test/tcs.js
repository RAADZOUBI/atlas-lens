// Forward and Success take turns on the film; Projects show each building's share in profit and sort by it: node tcs.js <tag> <desk|phone> <file|url>
const {chromium,devices}=require('playwright');
const fs=require('fs');
const [tag,mode,file]=[process.argv[2]||'cs',process.argv[3]||'desk',process.argv[4]];
const LIVE=/^https?:/.test(file||'');
const MAP=JSON.parse(fs.readFileSync('/home/user/prod/asm/webmap.json','utf8'));
const OUT='/home/user/prod/bn/shots';fs.mkdirSync(OUT,{recursive:true});
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--disable-accelerated-2d-canvas']});
  const ph=mode==='phone',ctx=ph?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  await ctx.addInitScript(()=>{try{localStorage.setItem('atlasLens.rp','proj')}catch(e){}});
  const pg=await ctx.newPage();
  if(!LIVE)await pg.route('http://lens.local/**',r=>{const u=r.request().url().split('?')[0].split('#')[0];if(u.includes('/data/'))return r.fulfill({path:'/home/user/prod/bn/data/'+u.split('/data/')[1],contentType:u.endsWith('.csv')?'text/csv':u.endsWith('.jpg')?'image/jpeg':'application/json'});r.fulfill({path:file,contentType:'text/html'})});
  await pg.route(/d2ol7oe51mr4n9\.cloudfront\.net\/.*\.mp4/,r=>{const id=r.request().url().split('/').pop().replace('.mp4','');const f=MAP[id];
    if(!f)return r.continue();
    const buf=fs.readFileSync(f),rg=r.request().headers()['range'],H={'content-type':'video/webm','accept-ranges':'bytes','access-control-allow-origin':'*'};
    if(rg){const m=/bytes=(\d+)-(\d*)/.exec(rg),a=+m[1],e=m[2]?Math.min(+m[2],buf.length-1):buf.length-1;
      return r.fulfill({status:206,body:buf.subarray(a,e+1),headers:{...H,'content-range':`bytes ${a}-${e}/${buf.length}`}})}
    r.fulfill({status:200,body:buf,headers:H})});
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e.stack||e).slice(0,600)));pg.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text().slice(0,200))});
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  const shot=async n=>{await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:84,timeout:180000});console.log(T(),'shot',n)};
  const sw=()=>pg.evaluate(()=>__lens.fl().sw.filter(s=>/^(fwd|cs):/.test(s)).join(' '));
  const vis=()=>pg.evaluate(()=>({cs:[...document.querySelectorAll('#gflt .flcs')].filter(e=>e.style.display!=='none').length}));
  const rows=()=>pg.evaluate(()=>[...document.querySelectorAll('.v2pj .v2pi')].filter(e=>e.offsetParent).slice(0,8).map(e=>{const n=e.querySelector('.v2pn b'),c=e.querySelector('.e2cs'),r=e.querySelector('.v2pr');return [n&&n.textContent,c?c.textContent:'-',r&&r.textContent.replace(/\s+/g,' ')].join(' | ')}));
  const key=()=>pg.evaluate(()=>{const k=[...document.querySelectorAll('.v2pj .v2pk')].find(e=>e.offsetParent);return k?k.textContent:'none'});
  const sorts=()=>pg.evaluate(()=>[...document.querySelectorAll('.v2pj [data-v2ps]')].filter(e=>e.offsetParent).map(e=>e.textContent+':'+e.getAttribute('aria-pressed')).join(' '));
  const top=async()=>{await pg.evaluate(()=>{const h=[...document.querySelectorAll('.v2pj')].find(e=>e.offsetParent);if(h)h.scrollIntoView({block:'start'})});await pg.waitForTimeout(700)};
  const idle=()=>pg.waitForFunction(()=>!__lens.flying,null,{timeout:60000}).catch(()=>console.log('still flying'));
  await pg.goto((LIVE?file:'http://lens.local/index.html')+'?lens=growth#creek-harbour');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForTimeout(3500);if(await pg.locator('#v2hi').count())await pg.locator('#v2hi .v2hif [data-v2hi="x"]').click().catch(()=>{});
  await pg.waitForFunction(()=>__lens.cur===1&&!__lens.flying,null,{timeout:60000}).catch(()=>console.log('not at 1'));
  await pg.waitForTimeout(2500);
  // 1. the film: Forward on by itself; Success switches Forward off; Forward switches Success off
  console.log(T(),'start',await sw(),JSON.stringify(await vis()));
  await pg.locator('[data-flsw="cs"]:visible').first().click();await pg.waitForTimeout(2500);
  console.log(T(),'success on',await sw(),JSON.stringify(await vis()));
  await pg.evaluate(()=>window.scrollTo(0,0));await shot('a_film_success');
  await pg.locator('[data-flsw="fwd"]:visible').first().click();await pg.waitForTimeout(2500);
  console.log(T(),'forward on',await sw(),JSON.stringify(await vis()));
  await pg.evaluate(()=>window.scrollTo(0,0));await shot('b_film_forward');
  // 2. Creek Island's projects: chips, then sorted by In profit
  await top();console.log(T(),'island rows',await sorts(),'\n  '+(await rows()).join('\n  '));
  await pg.locator('.v2pj [data-v2ps="cs"]:visible').first().click();await pg.waitForTimeout(1500);await top();
  console.log(T(),'island in profit',await key(),'\n  '+(await rows()).join('\n  '));await shot('c_island_cs');
  // 3. one project's buildings (the first with its own list), sorted by In profit
  const pj=pg.locator('.v2pj [data-pjp]:visible').first();
  if(await pj.count()){await pj.click();await pg.waitForTimeout(2500);await top();
    console.log(T(),'buildings',await sorts(),await key(),'\n  '+(await rows()).join('\n  '));await shot('d_buildings_cs')}
  // 4. Business Bay's list, sorted by In profit
  await pg.locator('.v2pj [data-v2pgo="0"]:visible').first().click();await pg.waitForTimeout(1500);await idle();
  await pg.waitForFunction(()=>__lens.cur===0,null,{timeout:60000}).catch(()=>console.log('not at 0'));await pg.waitForTimeout(2000);
  await pg.locator('.v2pj [data-pja="bb"]:visible').first().click();
  await pg.waitForFunction(()=>[...document.querySelectorAll('.v2pj .e2cs')].some(e=>e.offsetParent),null,{timeout:40000}).catch(()=>console.log('no bb chips'));
  await pg.waitForTimeout(2500);await top();
  console.log(T(),'business bay',await sorts(),await key(),'\n  '+(await rows()).join('\n  '));await shot('e_bb_cs');
  await pg.locator('.v2pj [data-v2ps="fwd"]:visible').first().click();await pg.waitForTimeout(1500);await top();
  console.log(T(),'bb forward','\n  '+(await rows()).slice(0,4).join('\n  '));await shot('f_bb_fwd');
  console.log(errs.slice(0,8).join('\n')||'no page errors');
  await b.close();
})();
