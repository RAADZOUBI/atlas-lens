// ---------- X-ray live traffic (step 4 of the X-ray plan) ----------
// With a Mapbox token (the live site injects one; tests pass ?mbt=), the X-ray reads Mapbox Traffic v1 round the home every
// 5 minutes: vector tiles, layer "traffic", congestion low / moderate / heavy / severe on each direction of each road. It is
// drawn over the roads: a ribbon per direction (offset to its right), coloured by congestion, its car streaks as slow and
// dense as the congestion; the DEMO streaks on the OpenStreetMap roads stop. Without a token, or if the tiles do not load,
// the roads keep the DEMO pattern. Attribution: © Mapbox, in the key.
const XT={st:0,t:0,lines:[],mesh:null,live:false,n:0,err:''};
const XT_Z=13,XT_R=6500,XT_EVERY=300;                       // zoom, radius round the home (m), seconds between reads
const XTC=['low','moderate','heavy','severe'],XTSP=[22,12,5,1.6],XTGAP=[62,40,26,17];
const XTW={motorway:22,motorway_link:12,trunk:20,trunk_link:12,primary:16,primary_link:10,secondary:13,tertiary:11,link:10};   // ribbon width (m) by road class, else 8
// a vector tile's layers (protobuf, Mapbox Vector Tile 2.1): names, keys, values, features (tags, type, geometry)
function mvtLayers(buf){
  let p=0;const td=new TextDecoder(),rd=()=>{let v=0,s=1,b;do{b=buf[p++];v+=(b&127)*s;s*=128}while(b&128);return v};
  const str=()=>{const l=rd(),t=td.decode(buf.subarray(p,p+l));p+=l;return t},end=()=>{const l=rd();return p+l};   // the length first, then where it ends
  const skip=w=>{if(w===0)rd();else if(w===1)p+=8;else if(w===2){const l=rd();p+=l}else if(w===5)p+=4};
  const out={};
  while(p<buf.length){const k=rd();
    if((k>>3)!==3||(k&7)!==2){skip(k&7);continue}
    const e=end(),L={name:'',keys:[],vals:[],ext:4096,features:[]};
    while(p<e){const k2=rd(),f2=k2>>3,w2=k2&7;
      if(f2===1)L.name=str();
      else if(f2===3)L.keys.push(str());
      else if(f2===5)L.ext=rd();
      else if(f2===2){const e2=end(),F={tags:[],type:0,geom:[]};
        while(p<e2){const k3=rd(),f3=k3>>3;
          if((f3===2||f3===4)&&(k3&7)===2){const e3=end(),a=[];while(p<e3)a.push(rd());if(f3===2)F.tags=a;else F.geom=a}
          else if(f3===3)F.type=rd();else skip(k3&7)}
        L.features.push(F)}
      else if(f2===4){const e2=end();let v=null;
        while(p<e2){const k3=rd(),f3=k3>>3,w3=k3&7;
          if(f3===1)v=str();else if(w3===0){const x=rd();v=f3===7?!!x:f3===6?(x%2?-(x+1)/2:x/2):x}
          else if(w3===5){v=new DataView(buf.buffer,buf.byteOffset+p,4).getFloat32(0,true);p+=4}else if(w3===1){v=new DataView(buf.buffer,buf.byteOffset+p,8).getFloat64(0,true);p+=8}else skip(w3)}
        L.vals.push(v)}
      else skip(w2)}
    out[L.name]=L}
  return out;
}
function mvtLines(g){const L=[];let x=0,y=0,i=0,cur=null;const zz=v=>v%2?-(v+1)/2:v/2;
  while(i<g.length){const c=g[i++],id=c&7,n=c>>3;if(id===1||id===2){for(let k=0;k<n&&i+1<g.length;k++){x+=zz(g[i++]);y+=zz(g[i++]);if(id===1){cur=[];L.push(cur)}if(cur)cur.push([x,y])}}}
  return L}
// the tiles round the home at zoom 13 (about 4.4 km a tile here)
function xtTiles(){
  const n=2**XT_Z,tx=l=>Math.floor((l+180)/360*n),ty=a=>{const r=a*D2R;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n)};
  const T=[];for(let x=tx(LON0-XT_R/MLON);x<=tx(LON0+XT_R/MLON);x++)for(let y=ty(LAT0+XT_R/MLAT);y<=ty(LAT0-XT_R/MLAT);y++)T.push([XT_Z,x,y]);return T;
}
async function xtLoad(){
  const tok=liveToken();if(!tok||XT.st===1)return;XT.st=1;XT.t=performance.now()/1000;
  try{
    const L=[],n=2**XT_Z;
    await Promise.all(xtTiles().map(async([z,x,y])=>{
      const r=await fetch(`https://api.mapbox.com/v4/mapbox.mapbox-traffic-v1/${z}/${x}/${y}.vector.pbf?access_token=${encodeURIComponent(tok)}`);
      if(r.status===404||r.status===204)return;if(!r.ok)throw new Error('http '+r.status);
      const lay=mvtLayers(new Uint8Array(await r.arrayBuffer())).traffic;if(!lay)return;
      const ci=lay.keys.indexOf('congestion'),ki=lay.keys.indexOf('class');
      for(const f of lay.features){
        if(f.type!==2)continue;let cg=0,w=8;for(let k=0;k+1<f.tags.length;k+=2){if(f.tags[k]===ci)cg=Math.max(0,XTC.indexOf(lay.vals[f.tags[k+1]]));if(f.tags[k]===ki)w=XTW[lay.vals[f.tags[k+1]]]||8}
        for(const line of mvtLines(f.geom)){
          const P=[];for(const [px,py] of line){const X=x+px/lay.ext,Y=y+py/lay.ext,lon=X/n*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*Y/n)))*R2D;
            const e=(lon-LON0)*MLON,nn=(lat-LAT0)*MLAT;P.push(xrS(e,nn))}
          if(P.length<2||Math.min(...P.map(q=>Math.hypot(q[0]-xmHome().x,q[1]-xmHome().y)))>XT_R)continue;
          // to the right of the direction of travel, 3.5 m, so the two directions sit side by side
          const o=w*.45,Q=P.map((q,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return [q[0]+dy/l*o,q[1]-dx/l*o]});
          L.push({P:Q,c:cg,w});
        }
      }
    }));
    XT.lines=L;xtBuild();XT.st=2;XT.live=true;XT.n=L.length;
  }catch(e){XT.st=-1;XT.live=false;XT.err=String(e).slice(0,120);(window.__lensErr=window.__lensErr||[]).push('traffic '+XT.err)}
  if(shownL>=0&&XR.want)renderIntel(shownL,false);
}
function xtBuild(){
  const T=TW.T,grp=XM.obj.xroad;if(!grp)return;
  if(XT.mesh){grp.remove(XT.mesh);XT.mesh.geometry.dispose()}
  const g=xmRibbon(XT.lines.map((l,i)=>({P:l.P,w:l.w,c:l.c,one:1,z:.6,p:[XTSP[l.c],XTGAP[l.c],1,i]})));
  if(!XT.mat)XT.mat=xrMat(`uniform float uDataA;varying vec4 vR,vP;varying vec2 vD;varying vec3 vW;
    void main(){float d=distance(vW.xy,uHome);if(d>uReveal)discard;
      float u=vR.x,v=vR.y;int cg=int(vR.z+.5);
      vec3 c=cg==0?vec3(.12,1.,.42):cg==1?vec3(1.,.74,.12):cg==2?vec3(1.,.24,.18):vec3(.95,.05,.38);
      float core=exp(-v*v*2.2),gap=vP.y,s=u-uTime*vP.x+fract(vP.w*.618)*gap,m=mod(s,gap),Lc=7.;
      float car=m<Lc?pow(max(m,0.)/Lc,1.4):0.;car=mix(car,.4*Lc/gap,smoothstep(.4,1.6,fwidth(u)/Lc));
      gl_FragColor=vec4(xrFog(xrWave(c*core*(1.+1.5*car),d),vW,.4)*uDataA,1.);}`,{add:true,u:{uDataA:{value:1}}},XRV2);
  XT.mesh=new T.Mesh(g,XT.mat);XT.mesh.frustumCulled=false;XT.mesh.renderOrder=13;grp.add(XT.mesh);
}
// every X-ray frame: read again every 5 minutes; while live, the DEMO streaks on the roads stop
function xtFrame(now){
  if(XM.st!==2)return;
  const n=performance.now()/1000;if(liveToken()&&(XT.st===0||(XT.st===2&&n-XT.t>XT_EVERY)))xtLoad();
  XM.roadMat.uniforms.uLiveDim.value=XT.live?1:0;if(XT.live)XM.roadMat.uniforms.uTraf.value=0;
}
// traffic on a road now: the congestion of the nearest live segment to the road's middle
function xtNear(x,y){let b=60,c=-1;for(const l of XT.lines)for(const q of l.P){const d=Math.hypot(q[0]-x,q[1]-y);if(d<b){b=d;c=l.c}}return c}
