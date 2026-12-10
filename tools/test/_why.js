const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const shots=[['a','a:Business Bay',1440,900],['b','b:ATL-B-thrr7kzev',1440,900],['p','p:'+process.argv[2],1440,900],['bph','b:ATL-B-thrr7kzev',390,844]];
for(const [n,id,w,h] of shots){const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort());
await p.goto('http://127.0.0.1:8790/index.html?desk=engine&why='+encodeURIComponent(id));
try{await p.waitForSelector('#dkMain .dkws',{timeout:20000})}catch(e){console.log(n,'no sections',await p.$eval('#dkMain',e=>e.innerText.slice(0,300)))}
const sw=await p.evaluate(()=>{const m=document.querySelector('#dkMain');return m.scrollWidth-m.clientWidth});
const h2=await p.evaluate(()=>document.querySelector('#dkMain').scrollHeight);
await p.setViewportSize({width:w,height:Math.min(h2+80,6000)});await p.waitForTimeout(200);
await p.screenshot({path:`/tmp/why-${n}.png`});console.log(n,errs.join('|')||'ok','spill',sw,'height',h2);await p.close()}
await b.close()})();
