// Camera path for the 4503 descent: keeps the film's Blender samples up to frame 240 (Creek Waters 2),
// then writes samples every 6 frames for the four new moves, from the cameras the stills were made with.
// node tools/cam4503.js            (rewrites the CAM line of src/data.js; prints the stop poses)
const fs=require('fs'),path=require('path');
const F=path.join(__dirname,'..','src','data.js');
const src=fs.readFileSync(F,'utf8');
const m=src.match(/^const CAM=(\[[^\]]*\]);/m);if(!m)throw new Error('CAM not found');
const OLD=JSON.parse(m[1]);
const D2R=Math.PI/180,R2D=180/Math.PI,HROT=53.668,SCL=1.0005;
const CT=Math.cos(-HROT*D2R),ST=Math.sin(-HROT*D2R);
const dirS=(E,N)=>[E*CT+N*ST,-E*ST+N*CT];
const s2w=(x,y)=>[SCL*(x*CT-y*ST),SCL*(x*ST+y*CT)];
const w2s=(e,n)=>{const [x,y]=dirS(e,n);return [x/SCL,y/SCL]};
const brg=(de,dn)=>((Math.atan2(de,dn)*R2D)%360+360)%360;
const CW2=[-31.6,-29.3];
const ss=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;

// stop 3: the film's own camera at frame 240
const o=OLD.slice(40*6,40*6+6),[e3,n3]=s2w(o[0],o[1]);
const K3={e:e3,n:n3,h:o[2],hd:0,pt:o[3]-90};
// heading from the camera's right vector: right=(cos hd,-sin hd) in world
{const c=o[5]*D2R,rs=[Math.cos(c),Math.sin(c)],rw=[rs[0]*CT-rs[1]*ST,rs[0]*ST+rs[1]*CT];K3.hd=((Math.atan2(-rw[1],rw[0])*R2D)%360+360)%360}
// stop 4: where the orbit was trimmed (solved by eye on the frame: tower 1.6° left of centre, crown at y≈110 of 1080)
const b4=320,d4=360,K4={e:CW2[0]+d4*Math.sin(b4*D2R),n:CW2[1]+d4*Math.cos(b4*D2R),h:98,pt:-3.6};K4.hd=brg(CW2[0]-K4.e,CW2[1]-K4.n)+1.6;
// stops 5-7: the 3D model's cameras the stills were rendered from (cf.js)
const pose=(P,L)=>({e:P[0],n:P[1],h:P[2],hd:brg(L[0]-P[0],L[1]-P[1]),pt:Math.atan2(L[2]-P[2],Math.hypot(L[0]-P[0],L[1]-P[1]))*R2D});
const K5=pose([-85.30917909591008,3.0173235999915313,153.6],[-52.40021375210141,-15.982676400008472,153.6]);
const K6=pose([-51.569723401496454,-16.615357818695674,153.6],[-21.843930382400686,-43.38058207305001,153.6]);
const K7=pose([-48.255352996472126,-19.64602586688222,153.6],[-87.52044033437869,-27.278385681944002,151.43367743651885]);
const FOV=[[240,45.75],[372,45.75],[492,40],[612,55],[732,55]];
const STOP=[[240,K3],[372,K4],[492,K5],[612,K6],[732,K7]];

const unwrap=(a,ref)=>{while(a-ref>180)a-=360;while(a-ref<-180)a+=360;return a};
function poseAt(f){
  if(f<=372){ // orbit round Creek Waters 2, keeping it in frame
    const t=(f-240)/132,b0=brg(K3.e-CW2[0],K3.n-CW2[1]),d0=Math.hypot(K3.e-CW2[0],K3.n-CW2[1]);
    const b=b0+(unwrap(b4,b0)-b0)*t,d=lerp(d0,d4,t),e=CW2[0]+d*Math.sin(b*D2R),n=CW2[1]+d*Math.cos(b*D2R);
    return {e,n,h:lerp(K3.h,K4.h,t),hd:brg(CW2[0]-e,CW2[1]-n)+lerp(0,1.6,t),pt:lerp(K3.pt,K4.pt,t)};
  }
  const i=STOP.findIndex(s=>s[0]>=f),[f0,A]=STOP[i-1],[f1,B]=STOP[i],t=ss((f-f0)/(f1-f0));
  // the last move turns right (clockwise) to the view, the long way round is never taken
  const hb=unwrap(B.hd,A.hd);
  return {e:lerp(A.e,B.e,t),n:lerp(A.n,B.n,t),h:lerp(A.h,B.h,t),hd:lerp(A.hd,hb,t),pt:lerp(A.pt,B.pt,t)};
}
const out=OLD.slice(0,41*6);let rz=out[out.length-1];
for(let f=246;f<=732;f+=6){
  const p=poseAt(f),[x,y]=w2s(p.e,p.n),h=p.hd*D2R,[rx,ry]=dirS(Math.cos(h),-Math.sin(h));
  rz=unwrap(Math.atan2(ry,rx)*R2D,rz);
  out.push(+x.toFixed(2),+y.toFixed(2),+p.h.toFixed(2),+(90+p.pt).toFixed(2),0,+rz.toFixed(2));
}
fs.writeFileSync(F,src.replace(m[0],'const CAM='+JSON.stringify(out)+';'));
for(const [f,K] of STOP)console.log(f,K.e.toFixed(1),K.n.toFixed(1),K.h.toFixed(1),'hdg',K.hd.toFixed(1),'pitch',K.pt.toFixed(2));
console.log('samples',out.length/6,'last frame',(out.length/6-1)*6);
console.log('FOV',JSON.stringify(FOV));
