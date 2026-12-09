// The engine's track record, low-confidence calls muted, the verdict slot (with a test verdict injected): node ttr.js <tag> <desk|phone> <file|url>
const {chromium,devices}=require('playwright');
const fs=require('fs');
const [tag,mode,file]=[process.argv[2]||'tr',process.argv[3]||'desk',process.argv[4]];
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
  const txt=sel=>pg.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(x=>x.offsetParent);return e?e.textContent.replace(/\s+/g,' ').slice(0,400):'none'},sel);
  const badges=()=>pg.evaluate(()=>[...document.querySelectorAll('.v2pj .e2t')].filter(e=>e.offsetParent).slice(0,8).map(e=>e.className.replace('e2t ','')+':'+e.textContent).join(' | '));
  const top=async()=>{await pg.evaluate(()=>{const h=[...document.querySelectorAll('.v2pj')].find(e=>e.offsetParent);if(h)h.scrollIntoView({block:'start'})});await pg.waitForTimeout(700)};
  await pg.goto((LIVE?file:'http://lens.local/index.html')+'?lens=growth#creek-harbour');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForTimeout(3500);if(await pg.locator('#v2hi').count())await pg.locator('#v2hi .v2hif [data-v2hi="x"]').click().catch(()=>{});
  await pg.waitForFunction(()=>__lens.cur===1&&!__lens.flying,null,{timeout:60000}).catch(()=>console.log('not at 1'));
  await pg.waitForTimeout(2500);
  // 1. the film: Creek Waters 2's Timing tag
  console.log(T(),'film tag',await pg.evaluate(()=>{const t=document.querySelector('#gflt .flfw.home .tm');return t?t.getAttribute('class')+' '+t.textContent+' shown:'+(t.style.display!=='none'):'none'}));
  await pg.evaluate(()=>window.scrollTo(0,0));await shot('a_film');
  // 2. Creek Island's list: the track record and the quiet calls
  await pg.locator('.v2pj [data-v2ps="fwd"]:visible').first().click().catch(()=>{});await pg.waitForTimeout(1200);await top();
  console.log(T(),'island track',await txt('.v2pj .e2tr'));console.log(T(),'island badges',await badges());await shot('b_island');
  // 4. Business Bay sorted by Rating: the Rating's own test
  await pg.locator('.v2pj [data-v2pgo="0"]:visible').first().click();await pg.waitForTimeout(1500);
  await pg.waitForFunction(()=>__lens.cur===0&&!__lens.flying,null,{timeout:60000}).catch(()=>console.log('not at 0'));await pg.waitForTimeout(2000);
  await pg.locator('.v2pj [data-pja="bb"]:visible').first().click();
  await pg.waitForFunction(()=>[...document.querySelectorAll('.v2pj .e2t')].some(e=>e.offsetParent),null,{timeout:40000}).catch(()=>console.log('no bb rows'));
  await pg.waitForTimeout(2000);await top();
  console.log(T(),'bb track fwd',await txt('.v2pj .e2tr'));console.log(T(),'bb badges',await badges());await shot('c_bb_fwd');
  await pg.locator('.v2pj [data-v2ps="rat"]:visible').first().click();await pg.waitForTimeout(1200);await top();
  console.log(T(),'bb track rat',await txt('.v2pj .e2tr'));await shot('d_bb_rat');
  await pg.locator('.v2pj [data-v2ps="cs"]:visible').first().click();await pg.waitForTimeout(1200);await top();
  console.log(T(),'bb track cs',await txt('.v2pj .e2tr'));
  await pg.locator('.v2pj [data-v2ps="fwd"]:visible').first().click();await pg.waitForTimeout(1200);
  // 5. the engine's own verdicts: the first Business Bay row's line, its card, then Arabic
  console.log(T(),'bb rows',await pg.evaluate(()=>[...document.querySelectorAll('.v2pj .v2pi .nt')].filter(e=>e.offsetParent).slice(0,4).map(e=>e.textContent.slice(0,140)).join(' || ')));
  const vk=await pg.evaluate(()=>{const b=[...document.querySelectorAll('.v2pj [data-v2pi^="e:"]')].find(e=>e.offsetParent);return b?b.dataset.v2pi.slice(2):null});
  if(vk){await pg.locator(`.v2pj [data-v2pi="e:${vk}"]:visible`).first().click();await pg.waitForTimeout(1500);
    await pg.evaluate(()=>{const r=document.querySelector('.v2pj .v2pi[aria-pressed="true"]');if(r)r.scrollIntoView({block:'start'})});await pg.waitForTimeout(800);
    console.log(T(),'card verdict',await txt('.v2pj .e2vl'));console.log(T(),'card forward track',await txt('.v2pj .e2cd .e2tr'));await shot('e_verdict');
    const ar=pg.locator('.v2pj .e2cd [data-e2nl="ar"]');if(await ar.count()){await pg.evaluate(()=>document.querySelector('.v2pj .e2cd [data-e2nl="ar"]').click());await pg.waitForTimeout(600);
      console.log(T(),'card verdict ar',await pg.evaluate(()=>{const v=document.querySelector('.v2pj .e2vl .e2vd');return v?v.lang+' '+v.textContent.slice(0,120):'none'}));
      await pg.evaluate(()=>{const r=document.querySelector('.v2pj .e2vl');if(r)r.scrollIntoView({block:'center'})});await pg.waitForTimeout(500);await shot('e2_verdict_ar');
      await pg.evaluate(()=>{const b=document.querySelector('.v2pj .e2cd [data-e2nl="en"]');if(b)b.click()})}}
  // the Dubai Forward list's verdicts
  console.log(T(),'data date',await pg.evaluate(()=>{const e=[...document.querySelectorAll('.v2pj .v2pf')].find(x=>x.offsetParent);return e?e.textContent.slice(0,200):'none'}));
  // 6. the Gravity card: the engine's test of Gravity
  await pg.locator('[data-v2mood="gravity"]:visible').first().click();
  await pg.waitForFunction(()=>{const g=__lens.gdx();return g.ph==='on'&&g.st===2},null,{timeout:60000}).catch(()=>console.log('gravity not on'));await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{const b=document.createElement('button');b.dataset.gdxd='Business Bay';document.body.appendChild(b);b.click();b.remove()});await pg.waitForTimeout(3500);
  console.log(T(),'gravity test row',await pg.evaluate(()=>{const r=[...document.querySelectorAll('#flcard .fgx > div, #flcard .fgx div')].find(d=>/Engine's test/.test(d.textContent));return r?r.textContent.replace(/\s+/g,' ').slice(0,300):'none'}));
  await pg.evaluate(()=>{const r=[...document.querySelectorAll('#flcard div')].find(d=>/^Engine's test/.test(d.textContent.trim()));if(r)r.scrollIntoView({block:'center'})});await pg.waitForTimeout(600);await shot('f_gravity');
  console.log(errs.slice(0,8).join('\n')||'no page errors');
  await b.close();
})();
