// ---- Photos, logos and portraits on the Desk (Raed, 12 Dec 2026: "add photos for people and developers, projects, buildings") ----
// His choices: AI portraits for the demo agency's made-up people; each developer's logo from its own site; the developers'
// brochure photos for projects and buildings; units later.
// - People: data/desk/demo-agency.json gives each person a photo (data/desk/people/<id>.jpg, Higgsfield Soul 2, 12 Dec 2026),
//   read from wherever the demo file was found. Every portrait says "AI portrait · DEMO" on hover.
// - Projects, buildings, developers: engine-media.json, written by the engine (atlas_engine/v4/media4.py) and checked against
//   the manifest like every engine file: per DLD project number its photos and their source, per DLD developer number its
//   name, site and logo, and the developer of each project. The engine's first photo is the cover; the Desk picks nothing.
//   Photos are linked where they are hosted; the caption says whose image it is and that it is a preview.
// - Satellite (Raed, 12 Dec 2026: "Yes" to satellite views for projects with no developer photo): engine-media.json also
//   gives a checked GPS point per project (atlas_engine/v4/sites4.py) with its confidence. The Desk draws it from Mapbox's
//   satellite with the Lens's own map token (liveToken(), never in the repo): High = the site, close, with a pin;
//   Medium = the area around it, wider, no pin, said to be approximate. In the card the satellite view comes after the
//   developer's photos; in a row it stands in only where there is no photo. No token: no satellite, initials as before.
// A photo or logo that fails to load gives way to initials.
function dkMLoad(){if(DK.mst||!DK.man)return;if(!DK.man.files.some(f=>f.file==='engine-media.json')){DK.mst=-1;return}DK.mst=1;
  dkFile('engine-media.json').then(({text})=>{const d=JSON.parse(text);if(d.data_as_of!==DK.man.data_as_of)throw new Error('data date');DK.media=d;DK.mst=2;dkPaint();dkSide()})
    .catch(()=>{DK.mst=-1})}
const dkIni=s=>String(s||'').replace(/[^\p{L}\p{N} ]/gu,' ').trim().split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const dkPn=v=>v==null||v===''?null:String(parseInt(v,10));
function dkPh(pn){const m=DK.media,k=dkPn(pn);return m&&k?(m.projects[k]||null):null}
function dkDevOf(pn){const m=DK.media,k=dkPn(pn);return m&&m.pdev&&k?m.pdev[k]:null}
const DKIMG='loading="lazy" decoding="async" referrerpolicy="no-referrer" alt=""';
const DKIMGX=`onerror="var p=this.parentNode;p.classList.add('no');this.remove()"`;
function dkSite(pn){const m=DK.media,k=dkPn(pn);return m&&m.sites&&k?(m.sites[k]||null):null}
function dkTok(){try{return typeof liveToken==='function'?liveToken():''}catch(e){return ''}}
// Mapbox static satellite for a site: High close with a gold pin, Medium wider and unpinned. w,h in CSS px (sent @2x)
function dkSat(pn,w,h,thumb){const s=dkSite(pn),t=dkTok();if(!s||!t)return null;const [la,lo,c]=s,hi=c==='High',ar=c==='Area',
  z=thumb?(hi?17:ar?14.8:15.5):(hi?16.6:ar?14.3:15),ll=`${lo.toFixed(6)},${la.toFixed(6)}`;
  return `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/${hi&&!thumb?`pin-s+e8c26a(${ll})/`:''}${ll},${z},0/${w}x${h}@2x?access_token=${encodeURIComponent(t)}&attribution=false&logo=false`}
function dkSatCap(pn){const s=dkSite(pn);if(!s)return '';
  return (s[2]==='High'?`Satellite · the site (${s[3]})`:s[2]==='Area'?`Satellite · the area of ${s[3]} · not the building's own spot`
    :`Satellite · the area around the project · location approximate (${s[3]})`)+' · © Mapbox © Maxar © OpenStreetMap · imagery may predate the building'}
function dkThumb(pn,name){const L=dkPh(pn),u=L?L[0][0]:dkSat(pn,64,64,1);
  return `<span class="dkph${u?'':' no'}${!L&&u?' sat':''}" aria-hidden="true" data-i="${dkE(dkIni(name))}">${u?`<img ${DKIMG} src="${dkE(u)}" ${DKIMGX}>`:''}</span>`}
function dkLogo(no,name){const m=DK.media,d=m&&no!=null?m.developers[dkPn(no)]:null,u=d&&d[2];
  return `<span class="dklg${u?'':' no'}" aria-hidden="true" data-i="${dkE(dkIni(name||(d&&d[0])))}"${d&&d[1]?` title="${dkE(d[1])}"`:''}>${u?`<img ${DKIMG} src="${dkE(u)}" ${DKIMGX}>`:''}</span>`}
function dkGallery(pn){const L=(dkPh(pn)||[]).slice(0,5).map(x=>[x[0],`The developer's image, via ${x[1]} · preview only`]),
  sat=dkSat(pn,560,315);if(sat)L.push([sat,dkSatCap(pn)]);if(!L.length)return '';
  return `<figure class="dkgal"><div class="hero"><img ${DKIMG} src="${dkE(L[0][0])}" onerror="dkGalErr(this)"></div>
    ${L.length>1?`<div class="strip">${L.slice(0,6).map((x,i)=>`<button type="button" data-dkph="${dkE(x[0])}" data-dkcap="${dkE(x[1])}" aria-label="${i===L.length-1&&sat?'Satellite view':'Photo '+(i+1)}" aria-pressed="${i===0}"><img ${DKIMG} src="${dkE(x[0])}" onerror="this.parentNode.remove()"></button>`).join('')}</div>`:''}
    <figcaption>${dkE(L[0][1])}</figcaption></figure>`}
function dkAv(p,cls){if(!p)return '';const base=(DK.demo&&DK.demo._base)||'';
  return p.photo?`<img class="dkav${cls?' '+cls:''}" src="${dkE(base+p.photo)}" ${DKIMG} title="${dkE(p.name)} · AI portrait · DEMO" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'dkav no${cls?' '+cls:''}',title:this.title}))">`
    :`<span class="dkav no${cls?' '+cls:''}" data-i="${dkE(dkIni(p.name))}"></span>`}
// a picture that fails: drop it and show the next one (the satellite view stays as the last resort); none left, no gallery
function dkGalErr(img){const f=img.closest('figure');if(!f)return;const bad=img.getAttribute('src');
  for(const b of f.querySelectorAll('[data-dkph]'))if(b.dataset.dkph===bad)b.remove();
  const nx=f.querySelector('[data-dkph]');if(!nx){f.remove();return}
  img.src=nx.dataset.dkph;const cap=f.querySelector('figcaption');if(cap)cap.textContent=nx.dataset.dkcap||'';
  for(const b of f.querySelectorAll('[data-dkph]'))b.setAttribute('aria-pressed',String(b===nx));
  if(f.querySelectorAll('[data-dkph]').length<2){const st=f.querySelector('.strip');if(st)st.remove()}}
function dkMClick(c){const el=c('[data-dkph]');if(!el)return false;const f=el.closest('.dkgal'),h=f&&f.querySelector('.hero img'),cap=f&&f.querySelector('figcaption');
  if(h)h.src=el.dataset.dkph;if(cap&&el.dataset.dkcap)cap.textContent=el.dataset.dkcap;
  for(const b of f.querySelectorAll('[data-dkph]'))b.setAttribute('aria-pressed',String(b===el));return true}

const DKMCSS=`
#desk .dkrow .c.nm{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:12px;align-content:center}
#desk .dkrow .c.nm>:not(.dkph){grid-column:2;min-width:0}
#desk .dkph{grid-row:1/span 4;align-self:center;position:relative;display:block;width:54px;height:54px;border-radius:14px;overflow:hidden;
  background:linear-gradient(135deg,rgba(56,225,255,.2),rgba(139,92,246,.16));border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 6px 16px rgba(0,0,0,.25)}
#desk .dkph img{display:block;width:100%;height:100%;object-fit:cover}
#desk .dkph.sat::before{content:"SAT";position:absolute;z-index:1;right:3px;bottom:3px;padding:1px 3px;border-radius:4px;background:rgba(6,12,22,.72);font:700 7px/1 "IBM Plex Mono",monospace;letter-spacing:.08em;color:rgba(242,251,255,.86)}
#desk .dkph.no::after,#desk .dklg.no::after,#desk .dkav.no::after{content:attr(data-i);position:absolute;inset:0;display:grid;place-items:center;font:700 16px/1 Rajdhani,"IBM Plex Mono",monospace;letter-spacing:.04em;color:rgba(242,251,255,.78)}
#desk .dklg{position:relative;display:inline-block;width:18px;height:18px;margin:0 6px 0 0;vertical-align:-4px;border-radius:5px;overflow:hidden;background:#fff;box-shadow:0 0 0 1px rgba(255,255,255,.25)}
#desk .dklg img{display:block;width:100%;height:100%;object-fit:contain}
#desk .dklg.no{background:rgba(255,255,255,.14)}#desk .dklg.no::after{font:700 8px/1 "IBM Plex Mono",monospace;letter-spacing:0}
#desk #dkSide .sb .dklg{width:20px;height:20px}
#desk .dkgal{margin:14px 0 4px}
#desk .dkgal .hero{aspect-ratio:16/9;border-radius:18px;overflow:hidden;border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 12px 30px rgba(0,0,0,.35);background:rgba(255,255,255,.04)}
#desk .dkgal .hero img{display:block;width:100%;height:100%;object-fit:cover}
#desk .dkgal .strip{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin-top:7px}
#desk .dkgal .strip button{padding:0;border:1px solid rgba(255,255,255,.14);border-radius:10px;overflow:hidden;background:none;cursor:pointer;opacity:.72}
#desk .dkgal .strip button[aria-pressed="true"]{opacity:1;border-color:rgba(56,225,255,.6);box-shadow:0 0 0 1px rgba(56,225,255,.35)}
#desk .dkgal .strip img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}
#desk .dkgal figcaption{margin-top:7px;font:500 10px/1.3 "IBM Plex Mono",monospace;color:var(--dkn)}
#desk .dkav{position:relative;display:inline-block;width:22px;height:22px;margin:0 6px 0 0;vertical-align:-6px;border-radius:50%;object-fit:cover;border:1px solid rgba(255,255,255,.32);box-shadow:0 2px 8px rgba(0,0,0,.35)}
#desk .dkav.lg{width:30px;height:30px;vertical-align:-10px}
#desk .dkav.no{background:linear-gradient(135deg,rgba(56,225,255,.3),rgba(139,92,246,.24))}#desk .dkav.no::after{font-size:10px}
#desk .dkag1 em .dkav{width:18px;height:18px;vertical-align:-5px;margin-right:5px}
#desk .dkeng .hd{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:10px;align-items:center}
#desk .dkeng .hd>:not(.dkph){grid-column:2}#desk .dkeng .hd .dkph{width:44px;height:44px;border-radius:12px}
#desk .dkit .nm{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:10px;align-items:center}
#desk .dkit .nm>:not(.dkph){grid-column:2}#desk .dkit .nm .dkph{width:44px;height:44px;border-radius:12px}
@media (max-width:899px){#desk .dkph{width:46px;height:46px;border-radius:12px}#desk .dkrow .c.nm{grid-column:1/-1}}
`;
