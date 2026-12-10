// Step 2: the Creek Island model (data/3d/creek-island) inside the live map; the map's buildings flattened under it; tap a building. node tisl.js <tag> <desk|phone> <file|url>
// The test never uses the production Mapbox token: on a local file it sets window.MB_STYLE to a keyless style
// (Esri World Imagery + OpenFreeMap buildings), so the real look (Mapbox satellite and buildings) shows only on the live site.
const {chromium,devices}=require('playwright');
const fs=require('fs');
const [tag,mode,file]=[process.argv[2]||'map',process.argv[3]||'desk',process.argv[4]];
const LIVE=/^https?:/.test(file||'');
const OUT='/home/user/prod/bn/shots';fs.mkdirSync(OUT,{recursive:true});
const STYLE={version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources:{sat:{type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:19,attribution:'Esri World Imagery'},
    streets:{type:'vector',url:'https://tiles.openfreemap.org/planet'}},
  layers:[{id:'sat',type:'raster',source:'sat'},
    {id:'bld',type:'fill-extrusion',source:'streets','source-layer':'building',minzoom:12,
      paint:{'fill-extrusion-color':'#dfe5ea','fill-extrusion-height':['case',['boolean',['feature-state','hide'],false],0,['coalesce',['get','render_height'],8]],
        'fill-extrusion-base':['case',['boolean',['feature-state','hide'],false],0,['coalesce',['get','render_min_height'],0]],'fill-extrusion-opacity':.92}}]};
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});   // not --disable-accelerated-2d-canvas: with it the map's WebGL draws black in a phone layout
  const ph=mode==='phone',ctx=ph?await b.newContext({...devices['iPhone 13'],deviceScaleFactor:2}):await b.newContext({viewport:{width:1440,height:900}});
  if(!LIVE)await ctx.addInitScript(s=>{window.MB_STYLE=s;window.LIVE_FORCE=1;window.MB_TEST=1},STYLE);
  const pg=await ctx.newPage();
  // the keyless test map: Mapbox's own sign-in check (api.mapbox.com) is not made, since its 401 to the placeholder token stops the map drawing
  if(!LIVE)await pg.route(/api\.mapbox\.com\/(map-sessions|events)|events\.mapbox\.com/,r=>r.abort());
  if(!LIVE)await pg.route('http://lens.local/**',r=>{const u=r.request().url().split('?')[0].split('#')[0];if(u.includes('/data/'))return r.fulfill({path:'/home/user/prod/bn/data/'+u.split('/data/')[1],contentType:u.endsWith('.csv')?'text/csv':u.endsWith('.jpg')?'image/jpeg':'application/json'});r.fulfill({path:file,contentType:'text/html'})});
  const errs=[];pg.on('pageerror',e=>errs.push('PE '+String(e.stack||e).slice(0,600)));pg.on('console',m=>{if(m.type()==='error'&&!/tiles\.openfreemap|arcgisonline|events\.mapbox|Failed to load resource/.test(m.text()))errs.push('CE '+m.text().slice(0,200))});
  const t0=Date.now(),T=()=>Math.round((Date.now()-t0)/1000)+'s';
  // headless Chromium paints a narrow (phone) layout's map container without its canvas in screenshots, though the canvas
  // draws the map (checked with toDataURL); so on phone each shot also saves the map's own frame and its place on the page,
  // and tools/test/tmapcomp.py lays the frame under the shot's dark map area (the overlays stay on top)
  const frame=async n=>{if(!ph)return;
    const du=await pg.evaluate(()=>new Promise(res=>{const m=__lens.live.map;if(!m||!__lens.live.act)return res(null);m.once('render',()=>{try{const r=document.querySelector('#mapw').getBoundingClientRect();res(JSON.stringify({d:m.getCanvas().toDataURL('image/jpeg',.88),r:[r.x,r.y,r.width,r.height]}))}catch(e){res(null)}});m.triggerRepaint();setTimeout(()=>res(null),8000)}));
    if(du){const o=JSON.parse(du);fs.writeFileSync(`${OUT}/${tag}_${mode}_${n}_map.jpg`,Buffer.from(o.d.split(',')[1],'base64'));fs.writeFileSync(`${OUT}/${tag}_${mode}_${n}_map.json`,JSON.stringify(o.r))}};
  const shot=async n=>{await frame(n);await pg.screenshot({path:`${OUT}/${tag}_${mode}_${n}.jpg`,type:'jpeg',quality:84,timeout:180000});console.log(T(),'shot',n)};
  const st=()=>pg.evaluate(()=>{const L=__lens.live,nv=document.querySelector('#v2nav');return JSON.stringify({act:L.act,ok:L.ok,off:L.off,err:L.err,cur:__lens.cur,fly:__lens.flying,kase:__lens.kase,mz:__lens.mz(),mode:nv&&nv.dataset.mode,
    lvl:[...document.querySelectorAll('[data-nvl]')].filter(b=>b.offsetParent).map(b=>b.textContent+(b.getAttribute('aria-pressed')==='true'?'*':'')).join(' ')})});
  const tap=async sel=>{const l=pg.locator(sel+':visible').first();if(await l.count())await l.click();else console.log(T(),'no button',sel)};
  const rest=()=>pg.waitForFunction(()=>!__lens.flying&&!__lens.live.fly&&!__lens.live.blend,null,{timeout:60000}).catch(()=>console.log(T(),'still moving'));
  const isl=()=>pg.evaluate(()=>JSON.stringify(__lens.isl()));
  await pg.goto((LIVE?file:'http://lens.local/index.html')+'#creek-harbour');
  await pg.waitForFunction("document.querySelector('#load').hidden",null,{timeout:150000}).catch(()=>console.log(T(),'load still showing'));
  await pg.waitForTimeout(2500);if(await pg.locator('#v2hi').count())await pg.locator('#v2hi .v2hif [data-v2hi="x"]').click().catch(()=>{});
  await pg.waitForFunction(()=>__lens.live.act,null,{timeout:60000}).catch(()=>console.log(T(),'map not active'));
  await pg.waitForFunction(()=>Math.abs(__lens.isl().st)===2||__lens.isl().st<0,null,{timeout:150000}).catch(()=>console.log(T(),'island not loaded'));
  await rest();await pg.waitForTimeout(5000);
  console.log(T(),'island',await isl(),await st());await pg.evaluate(()=>window.scrollTo(0,0));await shot('a_island');
  // closer: two zoom steps
  await tap('[data-nv="in"]');await pg.waitForTimeout(1200);await tap('[data-nv="in"]');await pg.waitForTimeout(4000);
  console.log(T(),'closer',await isl(),await st());await shot('b_close');
  // tap a building the finger can reach (the map is on top there and the model's own pick agrees), then open its card
  const cand=await pg.evaluate(()=>{const r=document.querySelector('#mapw').getBoundingClientRect(),o=[];
    for(const id of __lens.islIds()){const q=__lens.islAt(id);if(!q||q[0]<30||q[1]<30||q[0]>r.width-30||q[1]>r.height-30)continue;
      const x=r.left+q[0],y=r.top+q[1],e=document.elementFromPoint(x,y);if(!e||!e.classList.contains('mapboxgl-canvas'))continue;
      if(__lens.islPickAt(q[0],q[1])===id)o.push([id,x,y])}return o});
  console.log(T(),'reachable',cand.length,cand.slice(0,6).map(c=>c[0]).join(' '),'hands',await pg.evaluate(()=>__lens.live.hands));
  for(const [id,x,y] of cand.slice(0,3)){await pg.mouse.click(x,y);await pg.waitForTimeout(1500);
    const sel=await pg.evaluate(()=>__lens.isl().sel);console.log(T(),'tap',id,[x,y].map(Math.round),'→',sel,await pg.evaluate(()=>{const c=document.querySelector('#bchip');return c&&!c.hidden?c.textContent:'no chip'}));if(sel)break}
  await shot('c_tap');
  const ob=pg.locator('#bchip button:visible');
  if(await ob.count()){await ob.click();await pg.waitForTimeout(4000);await rest();
    console.log(T(),'card',await pg.evaluate(()=>{const r=document.querySelector('#v2R .v2pi[aria-pressed="true"]');return r?r.textContent.replace(/\s+/g,' ').slice(0,160):'no selected row'}));await shot('d_card')}
  console.log(errs.slice(0,10).join('\n')||'no page errors');
  await b.close();
})();
