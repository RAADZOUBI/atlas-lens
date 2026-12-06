// Gravity card (more numbers, engine gravity big) and the Customer Success layer: node tgx.js <tag> <desk|phone> <file>
const {chromium,devices}=require('playwright');
const fs=require('fs');
const [tag,mode,file]=[process.argv[2]||'gx',process.argv[3]||'desk',process.argv[4]];
const MAP=JSON.parse(fs.readFileSync('/home/user/prod/asm/webmap.json','utf8'));
const OUT='/home/user/prod/bn/shots';fs.mkdirSync(OUT,{recursive:true});
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--disable-accelerated-2d-canvas']});
  const ph=mode==='phone',ctx=ph?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  const pg=await ctx.newPage();
  await pg.route('http://lens.local/**',r=>{const u=r.request().url().split('?')[0].split('#')[0];if(u.includes('/data/'))return r.fulfill({path:'/home/user/prod/bn/data/'+u.split('/data/')[1],contentType:u.endsWith('.csv')?'text/csv':u.endsWith('.jpg')?'image/jpeg':'application/json'});r.fulfill({path:file,contentType:'text/html'})});
  await pg.route(/d2ol7oe51mr4n9\.cloudfront\.net\/.*\.mp4/,r=>{const id=r.request().url().split('/').pop().replace('.mp4','');const f=MAP[id];
    if(!f)return r.continue();
    const buf=fs.readFileSync(f),rg=r.request().headers()['range'],H={'content-type':'video/webm','accept-ranges':'bytes','access-control-allow-origin':'*'};
    if(rg){const m=/bytes=(\d+)-(\d*)/.exec(rg),a=+m[1],e=m[2]?Math.min(+m[2],buf.length-1):buf.length-1;
      return r.fulfill({status:206,body:buf.subarray(a,e+1),headers:{...H,'content-range':`bytes ${a}-${e}/${buf.length}`}})}
    r.fulfill({status:200,body:buf,headers:H})});
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e.stack||e).slice(0,600)));pg.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text().slice(0,200))});
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  const shot=async n=>{await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:84,timeout:180000});console.log(T(),'shot',n)};
  const card=()=>pg.evaluate(()=>{const c=document.querySelector('#flcard');return c&&!c.hidden?c.textContent.replace(/\s+/g,' ').slice(0,900):'closed'});
  await pg.goto('http://lens.local/index.html?lens=growth#creek-harbour');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000});
  await pg.waitForTimeout(3500);if(await pg.locator('#v2hi').count())await pg.locator('#v2hi .v2hif [data-v2hi="x"]').click().catch(()=>{});
  await pg.locator('[data-v2mood="gravity"]:visible').first().click();
  await pg.waitForFunction(()=>{const g=__lens.gdx();return g.ph==='on'&&g.st===2&&g.M>=1},null,{timeout:60000}).catch(()=>console.log('gravity not on'));
  await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{const b=document.createElement('button');b.dataset.gdxd='Madinat Al Mataar';document.body.appendChild(b);b.click();b.remove()});
  await pg.waitForTimeout(4000);console.log(T(),'card',await card());await shot('a_card');
  await pg.evaluate(()=>{const c=document.querySelector('#flcard');if(c){c.scrollTop=c.scrollHeight;const R=document.getElementById('v2R');if(R)R.scrollTop=0}});
  await pg.locator('#flcard .gxe').scrollIntoViewIfNeeded().catch(()=>{});await pg.waitForTimeout(600);await shot('b_card_engine');
  // Business Bay's card: its Customer Success list, then the layer on
  await pg.evaluate(()=>{const b=document.createElement('button');b.dataset.gdxd='Business Bay';document.body.appendChild(b);b.click();b.remove()});
  await pg.waitForTimeout(4000);console.log(T(),'bb card cs',await pg.evaluate(()=>{const e=document.querySelector('#flcard .gxe');return e?e.textContent.replace(/\s+/g,' ').slice(0,700):'none'}));
  await pg.locator('#flcard .gxe .gxh').nth(1).scrollIntoViewIfNeeded().catch(()=>{});await pg.waitForTimeout(500);await shot('b2_bb_cs');
  await pg.locator('#flcard [data-flsw="cs"]').click().catch(e=>console.log('no cs button',String(e).slice(0,80)));
  await pg.waitForTimeout(3000);
  const MLON=111320*Math.cos(25.20985*Math.PI/180),MLAT=110540,E=(55.272-55.34825)*MLON,N=(25.1855-25.20985)*MLAT;
  console.log(T(),'view',await pg.evaluate(o=>__lens.gdxView(o),{e:E,n:N,s:ph?.05:.075}));await pg.waitForTimeout(2500);
  console.log(T(),'cs dots',await pg.evaluate(()=>__lens.csp().length));
  await pg.evaluate(()=>{const c=document.querySelector('#flcard .fcx');if(c)c.click()});await pg.waitForTimeout(800);await shot('c_cs_city');
  // tap a dot: the first Business Bay one on screen
  const xy=await pg.evaluate(ph=>{const L=__lens.csp();return L.find(q=>q[2]==='bb'&&q[0]>(ph?40:300)&&q[0]<(ph?350:1100)&&q[1]>200&&q[1]<(ph?600:800))||L[0]||null},ph);
  console.log(T(),'tap',xy);
  if(xy){const r=await pg.evaluate(()=>{const c=document.getElementById('gdxc');const b=c.getBoundingClientRect();return [b.left,b.top]});await pg.mouse.click(r[0]+xy[0],r[1]+xy[1]);await pg.waitForTimeout(1200);console.log(T(),'cs card',await card());await shot('d_cs_card')}
  // back to the film at Creek Harbour with the layer on
  await pg.locator('[data-v2mood="real"]:visible').first().click();await pg.waitForTimeout(6000);
  await pg.evaluate(()=>{const c=document.querySelector('#flcard .fcx');if(c)c.click()});
  await pg.waitForFunction(()=>__lens.cur===1&&!__lens.flying,null,{timeout:40000}).catch(()=>console.log('not at 1, cur',''));
  await pg.waitForTimeout(2500);console.log(T(),'film dots',await pg.evaluate(()=>[...document.querySelectorAll('#gflt .flcs')].filter(e=>e.style.display!=='none').length));await shot('e_cs_film');
  const fd=pg.locator('#gflt .flcs.home');if(await fd.count()){await fd.first().click({force:true}).catch(()=>{});await pg.waitForTimeout(900);console.log(T(),'film card',await card());await shot('f_cs_film_card')}
  console.log(errs.slice(0,8).join('\n')||'no page errors');
  await b.close();
})();
