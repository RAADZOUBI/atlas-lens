// node tools/check.js — run after `python3 build.py`, before every push.
// 1) syntax check of the bundled script, 2) a dry run of its top level with stub browser globals,
// to catch errors that stop the page from starting (a const used before it is declared, a typo at top level).
const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const i=h.lastIndexOf('<script>\n{\n'),j=h.lastIndexOf('</script>');
if(i<0||j<i){console.log('could not find the bundled script in index.html');process.exit(1)}
const src=h.slice(i+9,j),tmp=path.join(os.tmpdir(),'atlas_lens_check.js');
fs.writeFileSync(tmp,src);
try{execFileSync(process.execPath,['--check',tmp],{stdio:'inherit'})}catch(e){console.log('SYNTAX ERROR');process.exit(1)}
const el=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='style'||k==='dataset'||k==='classList'?new Proxy({},{get:()=>()=>{}}):el(),apply:()=>el(),construct:()=>el(),set:()=>true});
// both screens: the new one (everyone, since 4 Dec 2026) and the old one (?classic)
for(const search of ['','?classic']){
  const g={document:el(),window:el(),navigator:el(),location:{search,hash:'',href:''},localStorage:el(),matchMedia:()=>({matches:false,addEventListener(){}}),
    innerWidth:1280,innerHeight:800,devicePixelRatio:1,performance:{now:()=>0},requestAnimationFrame:()=>0,setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},addEventListener(){},
    history:el(),Intl,Date,Math,JSON,Promise,console,URLSearchParams,Image:function(){},CSS:{supports:()=>true},getComputedStyle:()=>el(),fetch:()=>Promise.resolve(el()),
    MutationObserver:function(){return {observe(){},disconnect(){}}},ResizeObserver:function(){return {observe(){},disconnect(){}}}};
  try{new Function(...Object.keys(g),src)(...Object.values(g))}catch(e){console.log('TOP LEVEL ERROR'+(search?' ('+search+')':''),e.message);process.exit(1)}
}
console.log('TOP LEVEL OK');
if((h.match(/%%MAPBOX_TOKEN%%/g)||[]).length!==1){console.log('expected exactly one %%MAPBOX_TOKEN%% placeholder (the token must never be in the repo)');process.exit(1)}
if(/pk\.eyJ[A-Za-z0-9._-]{20,}/.test(h)){console.log('a Mapbox token is in index.html: remove it, the server injects it');process.exit(1)}
console.log('token placeholder OK');
