// A person using the Desk: every main thing done once, and seen again where it should show.
const { chromium } = require('playwright'); const B='http://127.0.0.1:5055';
const ok=[],bad=[]; const check=(n,v)=>{(v?ok:bad).push(n); console.log(v?'  ✓':'  ✗',n)};
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c=await b.newContext({viewport:{width:1440,height:950},acceptDownloads:true});await c.grantPermissions(['clipboard-read','clipboard-write'],{origin:B});const p=await c.newPage();
p.on('pageerror',e=>{console.log('PAGEERR',p.url(),e.message);bad.push('page error')});
await p.goto(B+'/login');await p.evaluate(async()=>{await fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json','x-atlas':'1'},body:JSON.stringify({person:'raed',id:'raed',pin:'0000'})});await fetch('/api/demo/reset',{method:'POST',headers:{'content-type':'application/json','x-atlas':'1'},body:'{"confirm":"reset"}'})});
p.setDefaultTimeout(7000);
const go=async u=>{await p.goto(B+u);await p.waitForSelector('.kx',{timeout:9000});await p.waitForTimeout(350)};
const txt=async()=>p.locator('main').innerText(); const has=async s=>(await txt()).includes(s);
const dlg=()=>p.locator('dialog[open]'); const fld=(l)=>dlg().locator('label.fld',{hasText:l}).first();
const fill=async(l,v)=>{const e=fld(l).locator('input,textarea').first();await e.fill(v)}; const pick=async(l,v)=>fld(l).locator('select').first().selectOption(v);
const send=async()=>{await dlg().locator('button[type=submit]').click();await p.waitForTimeout(700)};
const homePick=async(q,n)=>{await dlg().locator('label.fld',{hasText:'Building'}).locator('input').fill(q);await dlg().locator('.hits button',{hasText:n}).first().click()};
// 1 buyer
await go('/desk/buyers');await p.click('text=New buyer');await fill('Name','Nour T.');await fill('Budget, up to','2600000');await fill('Phone','+971 50 111 2222');await dlg().locator('label:has-text("Creek Island") input').check();await send();
check('new buyer opens',await has('Nour T.'));check('fits counted for a new buyer',(await p.locator('.shelf .home').count())>0);
await p.click('button:has-text("Questions")').catch(()=>{});await p.waitForTimeout(200);const q0=await p.locator('.c.hot .in b').first().innerText();await p.locator('.c.hot .in button.btn.s').first().click();await p.waitForTimeout(700);
check('answer moves the A.file',await has('2 of 20 points'));check('next question comes',(await p.locator('.c.hot .in b').first().innerText())!==q0);
// 2 deal
await p.click('button:has-text("Open a deal")');await homePick('harbour gate','Harbour Gate Tower 1');await fill('Asking price','2550000');await fill('Size','1145');await fill('Next step','First viewing');await send();
check('deal room opens',await has('Harbour Gate Tower 1'));check('offer plan drawn',await has('Offer plan'));const dealUrl=p.url();
await p.click('button:has-text("Log an offer")');await send();check('offer logged and stage moved',await has('Nour offered'));
await p.locator('main select[aria-label=Stage]').selectOption('reservation');await p.waitForTimeout(700);check('stage saved',await p.locator('.path .now').innerText().then(t=>t.startsWith('Reservation')));
await p.reload();await p.waitForSelector('.path');check('stage kept after reload',await p.locator('.path .now').innerText().then(t=>t.startsWith('Reservation')));
await p.click('button:has-text("Draft the invoice")');await send();await go('/desk/finance');check('invoice in Finance',await has('Emaar')||await has('AED 51.0k'));
// 3 board drag
await go('/desk/deals');const from=p.locator('.deal',{hasText:'Zaid O.'}),to=p.locator('.lane').nth(1);const f=await from.boundingBox(),t=await to.boundingBox();await p.mouse.move(f.x+60,f.y+50);await p.mouse.down();await p.mouse.move(f.x+80,f.y+60,{steps:4});await p.mouse.move(t.x+60,t.y+150,{steps:10});await p.mouse.move(t.x+62,t.y+160,{steps:3});await p.mouse.up();await p.waitForTimeout(800);check('drag moves a deal',await p.locator('.lane').nth(1).innerText().then(t=>t.includes('Zaid O.')));
await p.locator('.toast button',{hasText:'Undo'}).first().click();await p.waitForTimeout(800);check('undo puts it back',await p.locator('.lane').nth(0).innerText().then(t=>t.includes('Zaid O.')));
await go('/desk/deals?view=list');const[dl]=await Promise.all([p.waitForEvent('download'),p.click('text=Download the list')]);check('list downloads',dl.suggestedFilename()==='atlas-deals.csv');
// 4 listing + price
await go('/desk/listings');await p.click('text=Add a listing');await homePick('sls dubai','SLS');await fill('Size','900');await fill('Asking price','1600000');await send();await go('/desk/listings');check('new listing on the shelf',(await p.locator('.home').count())===10);
await go('/desk/listings?open=l04');const cut=p.locator('.c.hot button.btn.pri:has-text("Cut to AED")').first();if(await cut.count()){await cut.click();await send();check('price cut saved',!(await has('Cut to AED')))}else check('cut offered',false);
// 5 calendar
await go('/desk/calendar');await p.click('text=Book a time');await pick('With','layla');await fill('Day','2026-12-20');await fill('Time','15:10');await pick('Agent','noor');await dlg().locator('button[type=submit]').click();await p.waitForTimeout(400);check('clash is caught',await dlg().innerText().then(t=>t.includes('already has')));await fill('Time','09:30');await send();check('time booked',await has('09:30'));
await p.locator('.kx .tick').first().click();await p.waitForTimeout(700);check('task done',await has('Done this week, 3'));
// 6 reply
await go('/desk/replies');const n0=await p.locator('.pills button').first().innerText();const[pop]=await Promise.all([p.waitForEvent('popup').catch(()=>null),p.click('button:has-text("Approve and open")').then(()=>p.waitForTimeout(700)).then(()=>p.locator('.toast button',{hasText:'Open'}).first().click())]);check('reply opens WhatsApp',!!pop);if(pop)await pop.close();check('one fewer waits',(await p.locator('.pills button').first().innerText())!==n0);
// 7 today
await go('/desk/today');check('feed has cards',(await p.locator('.post').count())>4);await p.fill('input[aria-label="Ask Today.ai, or post to the team"]','what is late?');await p.click('button:has-text("Ask")');await p.waitForTimeout(500);check('Today.ai answers',await has('late'));
await p.fill('input[aria-label="Ask Today.ai, or post to the team"]','fair price of harbour gate');await p.click('button:has-text("Ask")');await p.waitForTimeout(900);check('Today.ai reads the engine',await has('Atlas Outlook'));
await p.fill('input[aria-label="Ask Today.ai, or post to the team"]','Great week, team.');await p.click('button:has-text("Post")>>nth=0');await p.waitForTimeout(700);await p.click('.pills button:has-text("Team")');check('post to the team',await has('Great week, team.'));
await p.locator('.story').first().click();await p.waitForTimeout(400);check('story opens',await dlg().count()===1);await p.keyboard.press('Escape');
// 8 market + project
await go('/desk/market?q=binghatti');check('market search',(await p.locator('.home').count())>5);await p.locator('.home').first().click();await p.waitForTimeout(900);check('project page',await has('Homes in it'));
await p.click('button:has-text("Watch")');await p.waitForTimeout(600);check('watching',await has('Watching'));await go('/desk/watchlist');check('seven watched',await p.locator('.tabs').innerText().then(t=>/Watchlist\s*7/.test(t)));
// 9 import
await go('/desk/import');await p.setInputFiles('input[type=file]',{name:'my buyers.csv',mimeType:'text/csv',buffer:Buffer.from('Full name,Mobile,Budget,Bedrooms,Location,Broker\n"Test, One",+971501,2.4M,2BR,Dubai Creek Harbour,Sara\nTwo Test,+971502,"1,200,000",1,JVC,Dev\n')});await p.waitForTimeout(500);check('file read',await has('2 buyers are ready'));await p.click('button:has-text("Import 2")');await p.waitForTimeout(900);await go('/desk/buyers');check('imported buyers show',await has('Test, One'));
await go('/desk/import?what=deals');await p.setInputFiles('input[type=file]',{name:'d.csv',mimeType:'text/csv',buffer:Buffer.from('Date,Building,Type,Price AED,Client,Stage\n12/03/2026,Cove 2 Bldg 10,2BR,3100000,Old Client,Closed\n')});await p.waitForTimeout(1200);check('a misspelled building gets a suggestion',await has('Atlas thinks: The Cove II Building 10'));await p.click('button:has-text("Yes")');await p.waitForTimeout(200);check('then it is ready',await has('1 deals are ready'));
// 10 search + alerts
await p.keyboard.press('Control+k');await p.fill('.srch input','emaar');await p.waitForTimeout(700);check('search finds more than ours',(await p.locator('.srch-pop .r').count())>0);await p.keyboard.press('Escape');
await go('/desk/alerts');await p.click('text=Mark all as read');await p.waitForTimeout(800);check('badge clears',(await p.locator('.s-badge').count())===0);
// 11 the market meters: the engine's own lines, folded where they are long, and only where there is one
const M=JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'..','..','data','engine','engine-meters.json'),'utf8')).meters, card=()=>p.locator('.c.mt');
await go('/desk/today');await card().waitFor();check('home sales on Today',await has('Home sales, last 4 weeks')&&await has(M.shock_reaction.city.ready.meter_en)&&await has(M.shock_reaction.city.off_plan.meter_en));check('no alert on Today',!/alerts? (are|is) o/i.test(await card().innerText()));check('the yearly price is called yearly',await has('+0.4% this year against last year'));
await go('/desk/market');await card().waitFor();check('Owner Borrowing with its caution',(await card().innerText()).includes(M.owner_borrowing.city.meter_en));check('folded at first',await p.locator('.ob-c').count()===0);await p.click('text=Show the chart and the areas');check('ten areas inside',await p.locator('.ob-c').count()===10);
await p.locator('.ob-c',{hasText:'Business Bay'}).click();await p.waitForTimeout(900);check('an area filters the homes and the line',p.url().includes('area=Business')&&(await card().innerText()).includes(M.owner_borrowing.areas.find(a=>a.dld_area==='Business Bay').meter_en));
const v=M.visa_demand.projects[0];await go('/desk/project/p:'+v.dld_project_no);await card().waitFor();check('Visa Demand on its project',await has(v.meter_en));await go('/desk/project/p:2634');await p.waitForTimeout(700);check('no Visa Demand on another',!(await has('Visa Demand')));
await go('/desk/deals/d13');await card().waitFor();check('Hidden Discount in the Deal Room',await has(M.hidden_discount.projects.find(x=>x.dld_project_no===2634).meter_en));check('never “no discount”',!/no discount/i.test(await txt()));await go('/desk/deals/d04');await p.waitForTimeout(700);check('no Hidden Discount without a line',!(await has('Hidden Discount')));
await go('/desk/deals/d13');await p.click('button:has-text("Message")');await dlg().locator('textarea').fill(M.hidden_discount.projects.find(x=>x.dld_project_no===2634).meter_en);check('a message with a meter cannot be sent',await dlg().locator('text=Open WhatsApp').count()===0);await p.keyboard.press('Escape');
await p.goto(B+'/engine-app/');await p.waitForSelector('#sbp .mln',{timeout:15000});check('Same-building price on the Engine page',(await p.locator('#sbp .mln').innerText())===M.same_building_price.city.meter_en);check('short and long together',await p.locator('#sbp .shd').count()===2);
await p.locator('#sbp [data-area="Business Bay"]').click();check('another area is read',(await p.locator('#sbp .mln').innerText())===M.same_building_price.areas.find(a=>a.dld_area==='Business Bay').meter_en);
// 11b How it works: every engine explains itself with the building's own numbers, and follows the one picked
await p.waitForSelector('#how .hwr');for(const id of ['root','atlas','asset','pulse','alpha','life','outlook','forward','risk','stage','fng']){await p.click(`#hownav [data-id=${id}]`);await p.waitForTimeout(250);const t=await p.locator('#howbody').innerText(),ok=/What goes in/.test(t)&&/What it does/.test(t)&&/What comes out/.test(t)&&/Its test/i.test(t)&&!/undefined|NaN|null/.test(t);if(!ok)check('How it works, '+id,false)}
check('How it works for all 11',(await p.locator('#hownav button').count())===11);await p.click('#hownav [data-id=forward]');check('Forward says 20 similar projects',/20 most similar past projects/i.test(await p.locator('#howbody').innerText()));
// 11c the small "i": one on every engine and card, and each opens a clean text
{const ks=await p.evaluate(()=>[...document.querySelectorAll('.ib')].filter(x=>x.offsetWidth&&getComputedStyle(x).visibility!=='hidden').map((x,i)=>(x.dataset.t=i,x.dataset.i)));const want=['root','fng','atlas','outlook','asset','pulse','alpha','life','forward','risk','stage','live','space','next','track','deals','sales','phase','off','sbp','vsd','proof','mach'];
const miss=want.filter(k=>!ks.includes(k));let bad=miss.length?['missing '+miss]:[];for(let i=0;i<ks.length;i++){await p.locator(`.ib[data-t="${i}"]`).evaluate(x=>x.scrollIntoView({block:'center'}));await p.locator(`.ib[data-t="${i}"]`).click();const t=await p.locator('#inf').innerText();if(t.length<120||/undefined|NaN|null/.test(t))bad.push(ks[i]);await p.keyboard.press('Escape');if(await p.locator('#inf').isVisible())bad.push(ks[i]+' stays')}
check('A small i on every engine and card'+(bad.length?' '+bad:''),!bad.length);
const was=await p.evaluate(()=>location.hash);await p.locator('.card[data-id=asset] + .ib').click();check('The i does not pick the engine',await p.evaluate(()=>location.hash)===was);await p.click('#inf [data-go]');await p.waitForTimeout(400);check('Full calculation goes to it',await p.locator('#hownav [data-id=asset]').getAttribute('aria-pressed')==='true')}
// 12 Fear & Greed: the engine's number, never without the month before and its plain line
const F=JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'..','..','data','engine','engine-fng.json'),'utf8')).now, said='Passed its first test, live record from December 2026';
const whole=async(sel)=>{const t=await p.locator(sel).innerText();return t.includes(String(F.index))&&t.includes(F.label)&&t.includes(String(F.month_before.index))&&t.includes(F.plain_en)&&t.includes(said)};
check('Fear & Greed at the top of the Engine page',await whole('#now'));check('Fear & Greed in the market chapter',await whole('#fngw'));check('the read names the word, not the number alone',!/Extreme fear \(|\(13\)/.test(await p.locator('#mread').innerText()));
await p.goto(B+'/lens-app/');await p.waitForSelector('.v3fg em',{timeout:20000});await p.waitForFunction((l)=>document.querySelector('.v3fg em')?.textContent===l,F.label,{timeout:15000});check('the Lens bar shows the word',!/\d/.test(await p.locator('.v3fg').innerText()));await p.locator('.v3fg').evaluate(x=>x.click());check('the Lens panel says all of it',await whole('#v3fgp'));
await p.goto(B+'/lens-app/?desk');await p.waitForSelector('.dk2fg p',{timeout:20000});await p.waitForFunction((l)=>document.querySelector('.dk2fg p')?.textContent.includes(l),F.plain_en,{timeout:15000});check('the Lens’s own Desk too',await whole('.dk2fg'));
console.log('ok',ok.length,'bad',bad.length,bad);await b.close()})().catch(async e=>{console.log('STOP',e.message.slice(0,600));process.exit(1)});
