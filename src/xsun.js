// ---------- X-ray sun and shade (step 3 of the X-ray plan) ----------
// One hour for the whole lens: S.sunMin (null = now), set by the day bar that takes the time rail's place in X-ray (app.js).
// The sun is NOAA's position for Dubai (sunPos in app.js). Its light falls on the twin: faces towards the sun brighten, the
// ground lifts by day and the buildings cast shadows from their real heights, drawn top-down into a mask round the home
// (R8, 4096² on desktop, 2048² on phones) whenever the sun moves; the land, water, zones and grid read it (xrSh).
// After sunset a share of the windows (by hour) and the streets light up. Tap a spot, a place or a grid cell for its hours
// of direct sun today at street level: the sun every 10 minutes against every building's box and Burj Khalifa's steps.
const XS={rt:null,scene:null,cam:null,mat:null,city:null,key:'',a:0,tl:0,B:null};
const XOCC=[[0,.3],[2,.18],[4,.14],[6,.3],[7,.25],[17,.42],[19,.6],[22,.5],[24,.3]];   // share of windows lit, by hour
function xsOcc(h){for(let i=1;i<XOCC.length;i++)if(h<=XOCC[i][0]){const [a,p]=XOCC[i-1],[b,q]=XOCC[i];return p+(q-p)*(h-a)/(b-a)}return .3}
function xsSm(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function xsOn(){return XR.want&&subOn('xsun')}

// the shadow mask: every building box and Burj Khalifa pressed flat onto the ground along the sun's direction
function xsBuild(){
  const T=TW.T,N=isPhone()?2048:4096,H=XR.U.uHome.value;
  let R=0;for(const b of XR.B)R=Math.max(R,Math.hypot(b[0]-H.x,b[1]-H.y)+Math.hypot(b[2],b[3])/2);
  XR.U.uShB.value.set(H.x,H.y,Math.min(R+1500,10000),1);
  XS.rt=new T.WebGLRenderTarget(N,N,{format:T.RedFormat,type:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false});
  XR.U.uShT.value=XS.rt.texture;
  XS.mat=new T.ShaderMaterial({uniforms:{uL:{value:new T.Vector3(0,0,1)},uB:XR.U.uShB},side:T.DoubleSide,depthTest:false,depthWrite:false,
    vertexShader:`uniform vec3 uL;uniform vec4 uB;
void main(){
#ifdef USE_INSTANCING
  vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
#else
  vec4 w=modelMatrix*vec4(position,1.);
#endif
  vec2 q=w.xy-uL.xy*(max(w.z,0.)/uL.z);gl_Position=vec4((q-uB.xy)/uB.z,0.,1.);
}`,
    fragmentShader:`void main(){gl_FragColor=vec4(1.);}`});
  XS.scene=new T.Scene();XS.cam=new T.OrthographicCamera(-1,1,1,-1,-1,1);
  const im=new T.InstancedMesh(XR.city.geometry,XS.mat,XR.city.count);im.instanceMatrix=XR.city.instanceMatrix;im.frustumCulled=false;XS.scene.add(im);XS.city=im;
  if(XR.burj){const b=new T.Mesh(XR.burj.geometry,XS.mat);b.position.copy(XR.burj.position);b.frustumCulled=false;XS.scene.add(b)}
}
function xsRender(s){
  if(!XS.rt)return;
  const on=subOn('xsun')&&s.el>.3,key=on?[s.az.toFixed(1),s.el.toFixed(1),subOn('xbld')?1:0].join():'off';
  if(key===XS.key)return;XS.key=key;if(!on)return;
  const d=sunDir(s.az,Math.max(s.el,1.5));XS.mat.uniforms.uL.value.set(d[0],d[1],d[2]);XS.city.visible=subOn('xbld');
  const r=XR.ren,p=r.getRenderTarget();r.setRenderTarget(XS.rt);r.clear(true,false,false);r.render(XS.scene,XS.cam);r.setRenderTarget(p);
}
// every X-ray frame: the sun, day and night, the lights, the shadows
function xsFrame(){
  const U=XR.U,s=sunSel(),d=sunDir(s.az,s.el),el=s.el,n=performance.now()/1000,dt=Math.min(.1,n-(XS.tl||n));XS.tl=n;   // real time: tests pin the X-ray clock
  U.uSun.value.set(d[0],d[1],d[2]).normalize();
  U.uDay.value=xsSm(-6,6,el);
  const dark=1-xsSm(-3,7,el);U.uLit.value=dark;U.uWin.value=dark*xsOcc(s.t/60);
  U.uWarm.value=el>-9?clamp(1-Math.abs(el-1.5)/9,0,1):0;
  XS.a+=((subOn('xsun')?1:0)-XS.a)*Math.min(1,dt*5);U.uSunA.value=XS.a;U.uShK.value=XS.a*xsSm(.3,4,el);
  if(window.__xsPin)for(const k in window.__xsPin)U[k].value=window.__xsPin[k];   // tests pin a uniform
  xsRender(s);
}

// ---- hours of direct sun: rays towards the sun against the building boxes ----
// a box: [x, y, cos, sin, half width, half depth, bottom, top, radius, index in XR.B or -1]
function xsBoxes(){
  if(XS.B)return XS.B;const L=[];
  XR.B.forEach((b,i)=>L.push([b[0],b[1],Math.cos(b[4]),Math.sin(b[4]),b[2]/2,b[3]/2,0,b[5],Math.hypot(b[2],b[3])/2,i]));
  const [bx,by]=xrS(-7467,-1405);let z=0;
  for(const [r,h] of [[40,150],[35,130],[30,118],[25,104],[20,92],[15,78],[11,62],[7.5,44],[4.5,26]]){const a=r*.87;L.push([bx,by,1,0,a,a,z,z+h,a*1.415,-1]);z+=h}
  return XS.B=L;
}
function xsInside(x,y){
  for(const b of xsBoxes()){if(b[6]>0)continue;const ox=x-b[0],oy=y-b[1];if(Math.abs(ox)>b[8]||Math.abs(oy)>b[8])continue;
    if(Math.abs(ox*b[2]+oy*b[3])<b[4]&&Math.abs(-ox*b[3]+oy*b[2])<b[5])return true}
  return false;
}
// is the sun (unit direction d, tn = tan of its altitude) hidden from the point (x, y, z)? skip: one box index to leave out
function xsBlk(x,y,z,d,tn,skip){
  const hl=Math.hypot(d[0],d[1])||1e-9,ux=d[0]/hl,uy=d[1]/hl;
  for(const b of xsBoxes()){
    if(b[9]===skip)continue;
    const ox=b[0]-x,oy=b[1]-y;
    if(ox*ux+oy*uy<-b[8]||Math.abs(ox*uy-oy*ux)>b[8])continue;          // behind the point, or off the line to the sun
    if(Math.hypot(ox,oy)-b[8]>(b[7]-z)/tn)continue;                     // the ray is above its roof by then
    const lx=-ox*b[2]-oy*b[3],ly=ox*b[3]-oy*b[2],vx=d[0]*b[2]+d[1]*b[3],vy=-d[0]*b[3]+d[1]*b[2];
    let t0=0,t1=1e9;
    if(Math.abs(vx)<1e-12){if(Math.abs(lx)>b[4])continue}else{let a=(-b[4]-lx)/vx,e=(b[4]-lx)/vx;if(a>e){const q=a;a=e;e=q}if(a>t0)t0=a;if(e<t1)t1=e;if(t0>t1)continue}
    if(Math.abs(vy)<1e-12){if(Math.abs(ly)>b[5])continue}else{let a=(-b[5]-ly)/vy,e=(b[5]-ly)/vy;if(a>e){const q=a;a=e;e=q}if(a>t0)t0=a;if(e<t1)t1=e;if(t0>t1)continue}
    if(z+d[2]*t0<b[7]&&z+d[2]*t1>b[6])return true;
  }
  return false;
}
// minutes of direct sun today, averaged over the points; glass: only while the sun is on 4503's two facades
function xsDay(pts,z,skip,glass){
  const D=day(),P=D.path.filter(s=>s.el>=.5&&(!glass||glassLit(s))).map(s=>({t:s.t,d:sunDir(s.az,s.el),tn:Math.tan(s.el*D2R)}));
  let sum=0,first=null,last=null;
  for(const p of pts)for(const s of P)if(!xsBlk(p[0],p[1],z,s.d,s.tn,skip)){sum+=10;if(first==null||s.t<first)first=s.t;if(last==null||s.t>last)last=s.t}
  return {min:pts.length?sum/pts.length:0,dl:D.set-D.rise,first,last};
}
function xsNowAt(pts,z,skip,glass){
  const s=sunSel();if(s.el<.5)return s.el>-.833?'sun on the horizon':'sun down';
  if(glass&&!glassLit(s))return 'sun on the other side';
  const d=sunDir(s.az,s.el),tn=Math.tan(s.el*D2R),k=pts.filter(p=>!xsBlk(p[0],p[1],z,d,tn,skip)).length;
  return k===pts.length?'in the sun':k===0?'in shade':`${k} of ${pts.length} points in the sun`;
}
const xsH=m=>{const t=Math.round(m/10)*10;return `${Math.floor(t/60)} h ${String(t%60).padStart(2,'0')} m`};
// the points a selection stands for (scene metres): a cell is its centre and six points 110 m out
function xsPts(s){
  let P=[];
  if(s.k==='spot')P=[xrS(s.e,s.n)];
  else if(s.k==='po'){const q=XM.po[s.i];P=[[q.x,q.y]]}
  else if(s.k==='cell'){const c=XM.cells[s.i];P=[[0,0]].concat([0,1,2,3,4,5].map(k=>[Math.cos(k*Math.PI/3+.52)*110,Math.sin(k*Math.PI/3+.52)*110])).map(o=>xrS(c.e+o[0],c.n+o[1]))}
  return P.filter(p=>!xsInside(p[0],p[1]));
}
// the sun rows of a card (xmSelHTML); the day's numbers are kept on the selection until the date changes
function xsRows(s){
  if(!XR.built)return '';
  const D=day(),now=sunSel(),at=S.sunMin==null?'Now':'At '+fmT(now.t);
  if(s.k==='bld'){const b=XR.B[s.i];return rw(`Shadow, ${at.toLowerCase()}`,now.el>=.5?`${fmD(b[5]/Math.tan(now.el*D2R))} long · towards ${fmB(norm(now.az+180))}`:'sun down')}
  if(s.k==='home'){
    const b=UNIT45,P=[[(b[0]+b[3])/2,(b[1]+b[4])/2]],z=(b[2]+b[5])/2;
    if(!s.sun||s.sun.key!==D.key)s.sun={key:D.key,v:xsDay(P,z,XR.cw2,true)};const v=s.sun.v;
    return rw('Sun on the glass today',v.min?`${xsH(v.min)} · ${fmT(v.first)}–${fmT(Math.min(v.last+10,D.set))}`:'none','Level 45, west corner · the other towers counted')+rw(at,xsNowAt(P,z,XR.cw2,true));
  }
  if(s.k!=='spot'&&s.k!=='po'&&s.k!=='cell')return '';
  const P=xsPts(s);if(!P.length)return rw('Direct sun','indoors');
  if(!s.sun||s.sun.key!==D.key)s.sun={key:D.key,v:xsDay(P,1.5,null,false)};const v=s.sun.v;
  return rw(`Direct sun today${s.k==='cell'?', average':''}`,`${xsH(v.min)} of ${xsH(v.dl)}`,'Street level · NOAA sun every 10 minutes against the real building heights')+rw(at,xsNowAt(P,1.5,null,false));
}
