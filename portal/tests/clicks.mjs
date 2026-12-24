// Clicks every button and link of the approved boards once and says what is not connected (LOOSE) or did
// nothing (often a tab that was already on). Only against a local server.
//   NODE_PATH=<where playwright is> node tests/clicks.mjs /desk /desk/hq /studio/pack ...
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
(async()=>{const routes=process.argv.slice(2);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const c=await b.newContext({viewport:{width:1440,height:900}});const p=await c.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('popup',x=>x.close().catch(()=>{}));p.on('download',()=>{});
await p.goto('http://127.0.0.1:5055/login');await p.waitForTimeout(500);await p.evaluate(()=>fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json','x-atlas':'1'},body:JSON.stringify({id:'raed',pin:'0000'})}));
for(const r of routes){
 const go=async()=>{await p.goto('http://127.0.0.1:5055'+r);await p.waitForFunction(()=>[...document.querySelectorAll('[data-board]')].some(h=>h.style.visibility==='visible'),{timeout:8000}).catch(()=>{});await p.waitForTimeout(150)};
 await go();
 const n=await p.evaluate(()=>{const h=document.querySelector('[data-board]');return h.shadowRoot.querySelectorAll('a,button,[role=button],[role=tab],[role=switch],[role=checkbox],[role=slider]').length});
 const seen={};
 for(let i=0;i<n;i++){
  const url0=p.url();
  const t=await p.evaluate(async i=>{const h=document.querySelector('[data-board]');if(!h||!h.shadowRoot)return null;const el=h.shadowRoot.querySelectorAll('a,button,[role=button],[role=tab],[role=switch],[role=checkbox],[role=slider]')[i];if(!el)return null;const s=getComputedStyle(el);if(s.visibility==='hidden'||!el.offsetParent&&s.position!=='fixed'&&!el.getClientRects().length)return {t:'(hidden)'};const label=(el.textContent||'').replace(/\s+/g,' ').trim()||el.getAttribute('aria-label')||'?';window.__loose=[];const before=h.shadowRoot.innerHTML.length;const bh=h.shadowRoot.innerHTML;const tn=document.querySelectorAll('.toast').length;const last=[...document.querySelectorAll('.toast span')].pop()?.textContent;el.click();await new Promise(r=>setTimeout(r,90));const toast=[...document.querySelectorAll('.toast span')].pop()?.textContent;const d=document.querySelector('dialog[open]');const ch=h.isConnected&&h.shadowRoot&&h.shadowRoot.innerHTML!==bh;const res={t:label.slice(0,70),loose:window.__loose.length>0,dlg:d?d.getAttribute('aria-label'):null,toast:toast!==last||document.querySelectorAll('.toast').length!==tn?toast:null,ch,url:location.pathname+location.search};if(d){d.close();await new Promise(r=>setTimeout(r,60))}return res},i).catch(e=>({t:'ERR '+e.message.slice(0,60)}));
  if(!t||t.t==='(hidden)')continue;
  const moved=p.url()!==url0;
  const key=t.t;const what=t.loose?'LOOSE':moved?'-> '+t.url:t.dlg?'dialog '+t.dlg:t.toast?'say '+t.toast:t.ch?'changes':'NOTHING';
  if(!(key in seen)||what==='LOOSE'||what==='NOTHING')seen[key]=what;
  if(moved)await go();
 }
 console.log('## '+r+' ('+n+')');for(const[k,v]of Object.entries(seen))if(process.env.ALL||v==='LOOSE'||v==='NOTHING')console.log('   '+v+' | '+k);
}
if(errs.length)console.log('ERRORS',[...new Set(errs)]);await b.close()})();
