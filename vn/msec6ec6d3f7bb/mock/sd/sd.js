/* SD 3D 전투 시험 (12/17) — 사용자 확정 「할 거면 처음부터 SD 모델링, 실제 블루 아카처럼, 천천히」「전투 잠시 멈추고 CG」
   규칙은 rtb.js 의 sk*(인원 자유 N대M·한쪽 10·형 3상성·예고와 끊기)를 그대로 쓰고, 보이는 쪽만 3D.
   뼈대 규격(20개·rest 회전 없음·키 1.0·+Z 를 봄)은 tools/sd3d/rig_chibi.py 가 내는 GLB 와 같다 → 동작 한 벌을 전원이 공유.
   models/<id>.glb 가 없으면 코드로 만든 임시 인형을 쓴다. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const q=new URLSearchParams(location.search),RTB=window.RTB,$=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const errBox=$('#err'),say=m=>{errBox.textContent+=m+'\n'};
window.addEventListener('error',e=>say(e.message||String(e)));window.addEventListener('unhandledrejection',e=>say(String(e.reason&&e.reason.message||e.reason)));
const FZ=!!q.get('fz'),NOCG=!!q.get('nocg');if(FZ)document.body.classList.add('fz');

/* ── 뼈대 규격 ── */
const SPEC=[['root',null,0,0,0],['hips','root',0,.36,0],['spine','hips',0,.42,0],['chest','spine',0,.5,0],['neck','chest',0,.585,0],['head','neck',0,.62,0],
 ['shoulder_L','chest',.06,.56,0],['upper_arm_L','shoulder_L',.105,.555,0],['lower_arm_L','upper_arm_L',.17,.49,0],['hand_L','lower_arm_L',.23,.43,0],
 ['shoulder_R','chest',-.06,.56,0],['upper_arm_R','shoulder_R',-.105,.555,0],['lower_arm_R','upper_arm_R',-.17,.49,0],['hand_R','lower_arm_R',-.23,.43,0],
 ['upper_leg_L','hips',.055,.34,0],['lower_leg_L','upper_leg_L',.06,.19,0],['foot_L','lower_leg_L',.065,.05,0],
 ['upper_leg_R','hips',-.055,.34,0],['lower_leg_R','upper_leg_R',-.06,.19,0],['foot_R','lower_leg_R',-.065,.05,0]];
const BI={};SPEC.forEach((b,i)=>BI[b[0]]=i);

/* ── 동작 한 벌 (뼈 회전값만. 전원 공유) ── */
const D2R=Math.PI/180,ARM=38,TAU=Math.PI*2;
const BASE={upper_arm_L:[4,0,-ARM],upper_arm_R:[4,0,ARM],lower_arm_L:[-14,0,0],lower_arm_R:[-14,0,0]};
const K=(t,ks)=>{if(t<=ks[0][0])return ks[0][1];for(let i=1;i<ks.length;i++)if(t<=ks[i][0]){const a=ks[i-1],b=ks[i],x=(t-a[0])/(b[0]-a[0]||1),s=x*x*(3-2*x);return a[1]+(b[1]-a[1])*s}return ks[ks.length-1][1]};
function mkClip(name,dur,fn){const n=Math.max(2,Math.round(dur*30)),times=[],tr={},rp=[],e=new THREE.Euler(),qq=new THREE.Quaternion();
 const put=(k,v)=>{e.set(v[0]*D2R,v[1]*D2R,v[2]*D2R,'XYZ');qq.setFromEuler(e);(tr[k]=tr[k]||[]).push(qq.x,qq.y,qq.z,qq.w)};
 for(let f=0;f<=n;f++){const t=f/n,p=Object.assign({},BASE,fn(t));times.push(t*dur);SPEC.forEach(b=>{if(b[0]!=='root')put(b[0],p[b[0]]||[0,0,0])});put('root',p.rootRot||[0,0,0]);const ro=p.root||[0,0,0];rp.push(ro[0],ro[1],ro[2])}
 const tracks=Object.keys(tr).map(k=>new THREE.QuaternionKeyframeTrack(k+'.quaternion',times,tr[k]));tracks.push(new THREE.VectorKeyframeTrack('root.position',times,rp));return new THREE.AnimationClip(name,dur,tracks)}
const CLIPS=[
 mkClip('idle',1.6,t=>{const s=Math.sin(t*TAU);return{root:[0,-.006+.006*Math.cos(t*TAU),0],chest:[2+1.5*s,0,0],head:[-2-s,0,0],upper_arm_L:[4,0,-ARM+2*s],upper_arm_R:[4,0,ARM-2*s]}}),
 mkClip('run',.44,t=>{const p=t*TAU,s=Math.sin(p),c=Math.cos(p);return{root:[0,.025*Math.abs(s),0],spine:[12,0,0],chest:[4,10*s,0],head:[-10,-6*s,0],
  upper_leg_L:[-46*s,0,0],upper_leg_R:[46*s,0,0],lower_leg_L:[18+40*Math.max(0,c),0,0],lower_leg_R:[18+40*Math.max(0,-c),0,0],
  upper_arm_L:[44*s,0,-ARM+8],upper_arm_R:[-44*s,0,ARM-8],lower_arm_L:[-60,0,0],lower_arm_R:[-60,0,0]}}),
 mkClip('atk_str',.5,t=>{const up=K(t,[[0,0],[.28,1],[.5,0],[1,0]]),h=K(t,[[0,0],[.28,0],[.5,1],[.75,1],[1,0]]);
  return{root:[0,0,.07*h],spine:[-6*up+14*h,0,0],chest:[0,-22*up+26*h,0],head:[0,10*up-12*h,0],upper_arm_R:[-150*up-55*h,0,ARM-20*up],lower_arm_R:[-30*up-10*h,0,0],upper_arm_L:[30*h,0,-ARM-10*h],
   upper_leg_L:[-22*h,0,0],upper_leg_R:[14*h,0,0],lower_leg_R:[16*h,0,0]}}),
 mkClip('atk_agi',.36,t=>{const w=K(t,[[0,0],[.2,1],[.4,0],[1,0]]),h=K(t,[[0,0],[.2,0],[.42,1],[.7,1],[1,0]]);
  return{root:[0,-.02*h,.12*h],spine:[18*h,0,0],chest:[0,-30*w+28*h,0],head:[-14*h,0,0],upper_arm_R:[40*w-88*h,0,ARM-10],lower_arm_R:[-70*w-4*h,0,0],upper_arm_L:[50*h,0,-ARM-14*h],
   upper_leg_L:[-38*h,0,0],lower_leg_L:[30*h,0,0],upper_leg_R:[28*h,0,0],lower_leg_R:[10*h,0,0]}}),
 mkClip('atk_mag',.6,t=>{const up=K(t,[[0,0],[.35,1],[.55,0],[1,0]]),h=K(t,[[0,0],[.35,0],[.55,1],[.8,1],[1,0]]);
  return{root:[0,.02*up,-.02*up+.03*h],spine:[-8*up+10*h,0,0],head:[8*up-6*h,0,0],upper_arm_L:[-120*up-85*h,0,-ARM],upper_arm_R:[-120*up-85*h,0,ARM],lower_arm_L:[-30*up-6*h,0,0],lower_arm_R:[-30*up-6*h,0,0]}}),
 mkClip('hit',.3,t=>{const h=K(t,[[0,0],[.25,1],[1,0]]);return{root:[0,0,-.05*h],spine:[-16*h,0,0],chest:[-10*h,6*h,0],head:[-20*h,0,0],upper_arm_L:[20*h,0,-ARM+25*h],upper_arm_R:[20*h,0,ARM-25*h],upper_leg_L:[10*h,0,0],upper_leg_R:[-6*h,0,0]}}),
 mkClip('down',.8,t=>{const f=K(t,[[0,0],[.55,1],[1,1]]),b=K(t,[[0,0],[.55,0],[.7,1],[1,0]]);return{rootRot:[-88*f,0,0],root:[0,.16*f+.04*b,-.05*f],head:[-10*f,14*f,0],
  upper_arm_L:[0,0,-ARM+62*f],upper_arm_R:[0,0,ARM-62*f],lower_arm_L:[-20*f,0,0],lower_arm_R:[-20*f,0,0],upper_leg_L:[-8*f,0,10*f],upper_leg_R:[-8*f,0,-10*f],lower_leg_L:[24*f,0,0]}}),
 mkClip('ult',.9,t=>{const j=Math.sin(Math.min(1,t/.7)*Math.PI),sp=K(t,[[0,0],[.15,0],[.6,1],[1,1]]),h=K(t,[[0,0],[.55,0],[.7,1],[.9,1],[1,0]]);
  return{root:[0,.32*j,.1*h],rootRot:[0,360*sp,0],spine:[16*h,0,0],upper_arm_R:[-160+110*h,0,ARM-20],lower_arm_R:[-20,0,0],upper_arm_L:[-160+110*h,0,-ARM+20],lower_arm_L:[-20,0,0],
   upper_leg_L:[-30*j,0,0],lower_leg_L:[50*j,0,0],upper_leg_R:[10*j,0,0],lower_leg_R:[40*j,0,0]}}),
 mkClip('charge',.5,t=>{const s=Math.sin(t*TAU*2);return{root:[.006*s,0,0],spine:[-10,0,0],head:[10,0,0],upper_arm_L:[-140,0,-ARM+30+3*s],upper_arm_R:[-140,0,ARM-30-3*s],lower_arm_L:[-25,0,0],lower_arm_R:[-25,0,0],upper_leg_L:[0,0,8],upper_leg_R:[0,0,-8]}}),
 mkClip('stun',.9,t=>{const s=Math.sin(t*TAU);return{spine:[14,0,6*s],head:[16,10*s,8*s],upper_arm_L:[10,0,-ARM-4],upper_arm_R:[10,0,ARM+4],lower_arm_L:[-6,0,0],lower_arm_R:[-6,0,0],upper_leg_L:[-6,0,0],lower_leg_L:[14,0,0],upper_leg_R:[-6,0,0],lower_leg_R:[14,0,0]}}),
 mkClip('win',.7,t=>{const j=Math.abs(Math.sin(t*Math.PI));return{root:[0,.12*j,0],head:[-8,0,0],upper_arm_R:[-165,0,ARM-10],lower_arm_R:[-10,0,0],upper_arm_L:[10,0,-ARM],upper_leg_L:[-20*j,0,0],lower_leg_L:[40*j,0,0],upper_leg_R:[-20*j,0,0],lower_leg_R:[40*j,0,0]}})];
const ATK={str:'atk_str',agi:'atk_agi',mag:'atk_mag'};

/* ── 재질 (만화식 채색 + 외곽선) ── */
const grad=new THREE.DataTexture(new Uint8Array([120,120,120,255,200,200,200,255,255,255,255,255]),3,1,THREE.RGBAFormat);grad.minFilter=grad.magFilter=THREE.NearestFilter;grad.needsUpdate=true;
const OLM={};function outlineMat(w){if(!OLM[w]){const m=new THREE.MeshBasicMaterial({color:0x1c1118,side:THREE.BackSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed += normalize(normal) * '+w.toFixed(4)+';')};m.customProgramCacheKey=()=>'ol'+w;OLM[w]=m}return OLM[w]}

/* ── 임시 인형 (실제 모델이 오기 전) ── */
const UP=new THREE.Vector3(0,1,0);
function part(g,bone,col){const n=g.attributes.position.count,c=new THREE.Color(col),ca=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4);
 for(let i=0;i<n;i++){ca[i*3]=c.r;ca[i*3+1]=c.g;ca[i*3+2]=c.b;si[i*4]=BI[bone];sw[i*4]=1}
 g.setAttribute('color',new THREE.BufferAttribute(ca,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));return g}
function limb(a,b,r,bone,col){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),g=new THREE.CapsuleGeometry(r,d.length(),4,10);
 g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,d.clone().normalize()));g.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);return part(g,bone,col)}
function ball(p,r,bone,col,s){const g=new THREE.SphereGeometry(r,20,14);if(s)g.scale(...s);g.translate(...p);return part(g,bone,col)}
const DOLLG={};
function dollGeo(o){const key=JSON.stringify(o);if(DOLLG[key])return DOLLG[key];const skin=o.skin||'#ffe1cf',G=[];
 G.push(ball([0,.8,0],.2,'head',skin,[1,.96,.95]));
 {const g=new THREE.SphereGeometry(.214,24,12,0,TAU,0,Math.PI*.4);g.translate(0,.812,-.004);G.push(part(g,'head',o.hair))}
 {const g=new THREE.SphereGeometry(.216,20,14,Math.PI,Math.PI,0,Math.PI*.8);g.translate(0,.808,-.012);G.push(part(g,'head',o.hair))}
 for(const m of[1,-1]){G.push(ball([.075*m,.79,.172],.034,'head',o.eye||'#4a2a5a',[.78,1.25,.4]));G.push(ball([.085*m,.803,.184],.011,'head','#ffffff',[1,1,.4]));G.push(ball([.19*m,.76,.02],.05,'head',o.hair,[.7,1.5,.9]))}
 if(o.tail)for(const m of[1,-1])G.push(limb([.2*m,.84,-.04],[.27*m,.6,-.08],.045,'head',o.hair));
 if(o.long)G.push(limb([0,.74,-.17],[0,.46,-.16],.09,'head',o.hair));
 if(o.horn)for(const m of[1,-1]){const g=new THREE.ConeGeometry(.045,.22,10);g.rotateZ(-m*.9);g.translate(.2*m,.95,0);G.push(part(g,'head','#e8dcc0'))}
 const S=o.st||0;
 if(S<2)G.push(limb([0,.44,0],[0,.555,0],.078,'chest',o.cloth));else{G.push(limb([0,.44,0],[0,.555,0],.074,'chest',skin));G.push(limb([0,.515,0],[0,.55,0],.081,'chest',o.cloth))}
 if(S===1)for(const [x,y,z] of [[.05,.5,.05],[-.06,.46,.045],[.035,.45,-.055]])G.push(ball([x,y,z],.03,'chest',skin,[1,1,.5]));
 if(!o.horn){const hh=[.13,.1,.075][S],g=new THREE.CylinderGeometry(.075,.15-.01*S,hh,[18,14,7][S],1,true);g.translate(0,.45-hh/2-.0,0);G.push(part(g,'hips',o.cloth2||o.cloth))}
 G.push(ball([0,.36,0],.085,'hips',o.horn?o.cloth:skin,[1,.8,1]));
 for(const m of[1,-1]){const s=m>0?'L':'R';
  G.push(limb([.1*m,.56,0],[.165*m,.495,0],.04,'upper_arm_'+s,S>=2?skin:o.cloth));G.push(limb([.17*m,.49,0],[.225*m,.435,0],.036,'lower_arm_'+s,S>=1?skin:o.sleeve||o.cloth));G.push(ball([.24*m,.42,0],.042,'hand_'+s,skin));
  G.push(limb([.055*m,.33,0],[.06*m,.2,0],.05,'upper_leg_'+s,o.horn?o.cloth:skin));G.push(limb([.06*m,.19,0],[.064*m,.07,0],.043,'lower_leg_'+s,o.sock||'#f4f4f8'));G.push(ball([.066*m,.035,.02],.05,'foot_'+s,o.shoe||'#5a3a2a',[1,.7,1.5]))}
 return DOLLG[key]=mergeGeometries(G)}
function makeBones(){const bones=SPEC.map(b=>{const x=new THREE.Bone();x.name=b[0];return x});
 SPEC.forEach((b,i)=>{const p=b[1]?SPEC[BI[b[1]]]:null;bones[i].position.set(b[2]-(p?p[2]:0),b[3]-(p?p[3]:0),b[4]-(p?p[4]:0));if(p)bones[BI[b[1]]].add(bones[i])});return bones}
function dollRig(look){const geo=dollGeo(look),bones=makeBones(),mat=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:grad,side:THREE.DoubleSide}),mesh=new THREE.SkinnedMesh(geo,mat),rig=new THREE.Group();
 mesh.add(bones[0]);mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));const ol=new THREE.SkinnedMesh(geo,outlineMat(.011));ol.bind(mesh.skeleton,mesh.bindMatrix);
 mesh.frustumCulled=ol.frustumCulled=false;rig.add(mesh,ol);const B={};bones.forEach(b=>B[b.name]=b);return{rig,mats:[mat],B,mesh,ol,look}}

/* ── 실제 모델(GLB) ── */
const MODELS={};
async function loadModel(id){if(id in MODELS)return MODELS[id];try{const g=await new GLTFLoader().loadAsync('models/'+id+'.glb');MODELS[id]=g.scene}catch(e){MODELS[id]=null}return MODELS[id]}
function glbRig(src,tint){const rig=SkeletonUtils.clone(src),mats=[],B={},add=[];rig.traverse(o=>{if(o.isBone)B[o.name]=o;
  if(o.isSkinnedMesh){const m0=o.material,m=new THREE.MeshToonMaterial({map:m0.map||null,color:m0.map?0xffffff:m0.color,vertexColors:!!o.geometry.attributes.color&&!m0.map,gradientMap:grad});if(tint)m.color.multiply(new THREE.Color(tint));
   o.material=m;o.frustumCulled=false;mats.push(m);const ol=new THREE.SkinnedMesh(o.geometry,outlineMat(.011));ol.frustumCulled=false;add.push([o,ol])}});
 add.forEach(([o,ol])=>{o.parent.add(ol);ol.position.copy(o.position);ol.quaternion.copy(o.quaternion);ol.scale.copy(o.scale);ol.bind(o.skeleton,o.bindMatrix)});
 const miss=SPEC.filter(b=>!B[b[0]]).map(b=>b[0]);if(miss.length)say('모델에 없는 뼈: '+miss.join(','));return{rig,mats,B}}

/* ── 장면 ── */
const W=RTB.W/100,D=RTB.H/100,canvas=$('#gl');
let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:FZ})}catch(e){say('WebGL 을 열 수 없습니다: '+e.message);throw e}
renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.setClearColor(0x000000,0);const scene=new THREE.Scene();scene.fog=new THREE.Fog('#120e16',22,46);
const cam=new THREE.PerspectiveCamera(30,1,.1,120);
scene.add(new THREE.HemisphereLight(0xffffff,0x665577,1.25));const sun=new THREE.DirectionalLight(0xfff2dd,1.7);sun.position.set(3,9,6);scene.add(sun);const rim=new THREE.DirectionalLight(0xb89cff,1.3);rim.position.set(-5,6,-7);scene.add(rim);
/* 바닥: 돌판 투기장. CG 가 뜨면 반투명해져 뒤의 CG 가 비친다 */
const GROUND=[],PROPS=[];
{let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;const c=document.createElement('canvas');c.width=1500;c.height=900;const g=c.getContext('2d');
 const gr=g.createRadialGradient(750,450,80,750,450,880);gr.addColorStop(0,'#5a4c46');gr.addColorStop(1,'#2c2630');g.fillStyle=gr;g.fillRect(0,0,1500,900);
 for(let y=0;y<900;y+=60){const off=(y/60)%2?45:0;for(let x=-90;x<1500;x+=90){const v=R()*26-13,w=86-R()*6,h=56-R()*5;g.fillStyle=`rgba(${120+v},${108+v},${104+v},.22)`;g.beginPath();g.roundRect(x+off+2,y+2,w,h,7);g.fill();
  if(R()<.18){g.strokeStyle='rgba(20,14,18,.45)';g.lineWidth=1.4;g.beginPath();let px=x+off+10+R()*60,py=y+8+R()*30;g.moveTo(px,py);for(let k=0;k<4;k++){px+=R()*18-4;py+=R()*14-2;g.lineTo(px,py)}g.stroke()}
  if(R()<.1){g.fillStyle='rgba(90,120,70,.16)';g.beginPath();g.ellipse(x+off+R()*80,y+R()*50,14+R()*20,8+R()*10,R()*3,0,TAU);g.fill()}}}
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;for(let y=0;y<=900;y+=60){g.beginPath();g.moveTo(0,y);g.lineTo(1500,y);g.stroke()}
 g.save();g.translate(750,450);g.strokeStyle='rgba(245,226,171,.13)';g.lineWidth=5;g.beginPath();g.arc(0,0,190,0,TAU);g.stroke();g.lineWidth=2;g.beginPath();g.arc(0,0,160,0,TAU);g.stroke();
 for(let k=0;k<8;k++){g.rotate(TAU/8);g.beginPath();g.moveTo(0,-160);g.lineTo(14,-190);g.lineTo(-14,-190);g.closePath();g.stroke()}g.restore();
 const vg=g.createRadialGradient(750,450,300,750,450,900);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,6,14,.55)');g.fillStyle=vg;g.fillRect(0,0,1500,900);
 g.shadowColor='#b48cff';g.shadowBlur=18;g.strokeStyle='rgba(200,160,255,.95)';g.lineWidth=7;g.setLineDash([30,18]);g.strokeRect(9,9,1482,882);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const f=new THREE.Mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshBasicMaterial({map:t,transparent:true}));f.rotation.x=-Math.PI/2;f.position.set(W/2,0,D/2);scene.add(f);
 const o=new THREE.Mesh(new THREE.PlaneGeometry(W+60,D+60),new THREE.MeshBasicMaterial({color:0x1a1520,transparent:true}));o.rotation.x=-Math.PI/2;o.position.set(W/2,-.01,D/2);scene.add(o);GROUND.push(f,o);
 const sm=new THREE.MeshToonMaterial({color:0x6a6070,gradientMap:grad}),cm=new THREE.MeshBasicMaterial({color:0xc9a6ff}),pg=new THREE.CylinderGeometry(.2,.26,1.5,8),cg=new THREE.OctahedronGeometry(.16);
 for(const [x,z] of [[-.5,-.5],[W/2,-.7],[W+.5,-.5],[-.7,D/2],[W+.7,D/2]]){const p=new THREE.Mesh(pg,sm);p.position.set(x,.75,z);const k=new THREE.Mesh(cg,cm);k.position.set(x,1.75,z);k.userData.spin=1;const l=new THREE.Mesh(pg,outlineMat(.02));l.position.copy(p.position);scene.add(p,k,l);PROPS.push(k)}}
/* 카메라: 싸움이 벌어지는 곳을 따라가며 당겨 잡는다(캐릭터가 크게 보이게) */
const camT=new THREE.Vector3(W/2,.3,D/2),camDir=new THREE.Vector3();let camD=18,camPort=false,shakeT=0,stopT=0,cgK=0;
function camBox(){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,top=1.3;const inc=(x,z,r)=>{x0=Math.min(x0,x-r);x1=Math.max(x1,x+r);z0=Math.min(z0,z-r);z1=Math.max(z1,z+r)};
 if(st){st.U.forEach(u=>{if(!u.down){inc(u.x/100,u.y/100,u.boss?1.3:.55);if(u.boss)top=3}});st.tele.forEach(t=>{if(t.k!=='line')inc(t.x/100,t.y/100,Math.min(1.1,t.r/100))})}
 if(x0>x1){x0=0;x1=W;z0=0;z1=D}const mx=Math.max(0,(4.6-(x1-x0))/2),mz=Math.max(0,(2.8-(z1-z0))/2);return{x0:x0-mx,x1:x1+mx,z0:z0-mz,z1:z1+mz,top}}
function camFit(b){const T=new THREE.Vector3((b.x0+b.x1)/2,.35,(b.z0+b.z1)/2),pts=[];for(const x of[b.x0,b.x1])for(const z of[b.z0,b.z1])for(const y of[0,b.top])pts.push(new THREE.Vector3(x,y,z));
 const ok=d=>{cam.position.copy(T).addScaledVector(camDir,d);cam.lookAt(T);cam.updateMatrixWorld();for(const p of pts){const v=p.clone().project(cam);if(Math.abs(v.x)>.9||v.y>.74||v.y<(camPort?-.62:-.66))return false}return true};
 let lo=3,hi=70;for(let i=0;i<14;i++){const m=(lo+hi)/2;ok(m)?hi=m:lo=m}return{T,d:hi}}
function camUpdate(dt){const g=camFit(camBox()),k=dt>=9?1:1-Math.exp(-dt*2.6);camT.lerp(g.T,k);camD+=(g.d-camD)*k;cam.position.copy(camT).addScaledVector(camDir,camD);cam.lookAt(camT);if(shakeT>0&&dt<9){shakeT-=dt;const a=.09*Math.max(0,shakeT)/.3;cam.position.x+=(Math.random()-.5)*a;cam.position.y+=(Math.random()-.5)*a}cam.updateMatrixWorld()}
function fitCam(){const w=innerWidth,h=innerHeight;camPort=w<h*.8;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=camPort?36:30;cam.updateProjectionMatrix();camDir.copy(camPort?new THREE.Vector3(-.6,.72,0):new THREE.Vector3(0,.6,.8)).normalize();camUpdate(99)}
addEventListener('resize',fitCam);

/* ── 싸우는 이들 ── */
const ROSTER=[{id:'sakura',nm:'사쿠라',ty:'str',look:{hair:'#b9a0ea',cloth:'#6a55b0',cloth2:'#7b6a9a',eye:'#d23a8a'}},{id:'hina',nm:'히나',ty:'str',look:{hair:'#f3d27a',cloth:'#c85a5a',eye:'#3a8a4a',tail:1}},
 {id:'nana',nm:'나나',ty:'agi',look:{hair:'#8fe0d0',cloth:'#3c8f86',eye:'#2a6a8a',tail:1}},{id:'sena',nm:'세나',ty:'agi',look:{hair:'#e8e8f0',cloth:'#5566aa',eye:'#5a6ad0',long:1}},
 {id:'priest',nm:'사제',ty:'mag',look:{hair:'#f2a0b8',cloth:'#3a3a48',eye:'#a03a5a',long:1}},{id:'saint',nm:'성녀',ty:'mag',look:{hair:'#f5f0e0',cloth:'#e8d9a0',eye:'#c8a030',long:1}},
 {id:'knight',nm:'방패 기사',ty:'str',look:{hair:'#d8d8d8',cloth:'#707888',eye:'#4a5a6a'}},{id:'ninja',nm:'쿠노이치',ty:'agi',look:{hair:'#5a4a8a',cloth:'#2a2430',eye:'#c03030',tail:1}},
 {id:'onmyo',nm:'음양사',ty:'mag',look:{hair:'#c03030',cloth:'#f0ece0',eye:'#8a2a2a',long:1}},{id:'miko2',nm:'무녀',ty:'mag',look:{hair:'#2a2228',cloth:'#c8343a',cloth2:'#f4f0ea',eye:'#5a2a2a',long:1}}];
const BARON={id:'baron',nm:'남작',boss:1,mon:1,k:'min',ty:'str',hp0:8500,atk:85,iv:1.5,look:{hair:'#3a2a22',cloth:'#5a3a2a',skin:'#9a6a4a',eye:'#ffd040',horn:1,sock:'#3a2a22',shoe:'#221810'}};
const BT=['BT0_gear','BT1_broken','BT2_torn','BT3_down'],SQBRK=['','장비 파손','옷이 찢어졌다','쓰러졌다'],SKULT={str:'일섬',agi:'난무',mag:'폭렬'},TYN={str:'힘',agi:'속',mag:'마'};
const cgPic=(V,stage)=>V.f.id==='sakura'?`../cg/sakura/${BT[stage]}.webp`:`../cg/x_battle/${V.f.id}.webp`;
let st=null,VS=[],spd=1,cgOn=null,cgQ=[],evI=0,endT=0,TEL=new Map(),FX=[],seenFx=new WeakSet(),tNow=0;
const ov=$('#ov'),bar=$('#bar');
function weapon(ty,boss){const m=new THREE.MeshToonMaterial({color:boss?0x4a3a30:ty==='mag'?0x8a5a2a:0xdfe6f0,gradientMap:grad}),g=new THREE.Group();
 if(boss){const a=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.5),m);a.position.z=.22;const b=new THREE.Mesh(new THREE.BoxGeometry(.04,.26,.2),new THREE.MeshToonMaterial({color:0xb8c0c8,gradientMap:grad}));b.position.set(0,0,.42);g.add(a,b)}
 else if(ty==='mag'){const a=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.62,8),m);a.position.y=.12;const o=new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),new THREE.MeshBasicMaterial({color:0x9fd8ff}));o.position.y=.45;g.add(a,o)}
 else{const L=ty==='agi'?.2:.36,a=new THREE.Mesh(new THREE.BoxGeometry(.018,.05,L),m);a.position.z=L/2+.04;const h=new THREE.Mesh(new THREE.BoxGeometry(.07,.025,.025),new THREE.MeshToonMaterial({color:0x8a6a2a,gradientMap:grad}));h.position.z=.04;g.add(a,h)}
 return g}
async function newBattle(){VS.forEach(V=>{scene.remove(V.g);V.hp.remove()});VS=[];TEL.forEach(m=>scene.remove(m));TEL.clear();FX.forEach(f=>scene.remove(f.o));FX=[];ov.innerHTML='';cgQ=[];cgHide();$('#res').className='';
 const A=clamp(+(q.get('a')||5),1,10),B=clamp(+(q.get('b')||1),1,10),boss=B===1&&q.get('boss')!=='0',mk=(r,i)=>({...r,hp0:900,atk:62,iv:1.25});
 const own=ROSTER.slice(0,A).map(mk),foe=boss?[BARON]:Array.from({length:B},(_,i)=>mk(ROSTER[ROSTER.length-1-i]));
 st=RTB.skMake(own,foe,{seed:+(q.get('seed')||7)});evI=0;endT=0;tNow=0;const F=[...own,...foe],mdl=q.get('model')||'standin';
 for(let i=0;i<st.U.length;i++){const u=st.U[i],f=F[i],src=await loadModel(MODELS[f.id]!==undefined?f.id:(await loadModel(f.id))?f.id:mdl),R=src&&!f.boss&&q.get('doll')!=='1'?glbRig(src,q.get('tint')==='0'?null:new THREE.Color(f.look.hair).lerp(new THREE.Color('#ffffff'),.55)):dollRig(f.look);
  const g=new THREE.Group(),h=u.boss?2.5:u.mon?1.35:.95;R.rig.scale.setScalar(h);g.add(R.rig);
  const sh=new THREE.Mesh(new THREE.CircleGeometry(.24*h,24),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.32,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.012;g.add(sh);const rg=new THREE.Mesh(new THREE.RingGeometry(.25*h,.29*h,32),new THREE.MeshBasicMaterial({color:u.side?0xff7a66:0xf5e2ab,transparent:true,opacity:.75,depthWrite:false}));rg.rotation.x=-Math.PI/2;rg.position.y=.016;g.add(rg);
  if(R.B.hand_R)R.B.hand_R.add(weapon(u.ty,u.boss));if(u.ty==='agi'&&!u.mon&&R.B.hand_L)R.B.hand_L.add(weapon('agi'));
  const mixer=new THREE.AnimationMixer(R.rig),act={};CLIPS.forEach(c=>act[c.name]=mixer.clipAction(c));
  const hp=document.createElement('div');hp.className='hp '+(u.side?'foe':'own')+(u.boss?' big':'');hp.innerHTML='<i></i>';ov.appendChild(hp);
  const V={u,f,g,R,h,mixer,act,cur:null,lock:0,now:0,pcd:u.cd,phit:0,yaw:Math.PI/2-u.fa,hp};g.rotation.y=V.yaw;scene.add(g);VS.push(V);play(V,'idle')}
 bar.className=A>6?'n6':'';bar.innerHTML=VS.filter(V=>!V.u.side).map(V=>`<button class="sk t${V.u.ty}" data-u="${V.u.id}"><img src="../cg/${V.f.id}/_portrait.webp" alt=""><i>${TYN[V.u.ty]}</i><u><s></s></u></button>`).join('');
 const bs=VS.find(V=>V.u.boss);$('#boss').className=bs?'on':'';if(bs)$('#boss b').textContent=bs.u.nm;fitCam()}
function play(V,name,once){if(V.cur===name&&!once)return;const a=V.act[name],p=V.act[V.cur];a.reset();a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,Infinity);a.clampWhenFinished=!!once;a.fadeIn(.07).play();if(p&&p!==a)p.fadeOut(.07);
 V.cur=name;V.lock=once?V.now+(name==='down'?1e9:a.getClip().duration*.94):0}
function syncUnit(V,dt){const u=V.u;V.now+=dt;{const s=u.down?2:Math.min(2,u.stage||0);if(V.R.mesh&&V.stg!==s){V.stg=s;const g=dollGeo({...V.R.look,st:s});V.R.mesh.geometry=g;V.R.ol.geometry=g}}V.g.position.set(u.x/100,0,u.y/100);let d=Math.PI/2-u.fa-V.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));V.yaw+=d*Math.min(1,dt*14);V.g.rotation.y=V.yaw;
 if(u.down){if(V.cur!=='down'){play(V,'down',1);V.dT=0}V.dT+=dt;if(V.dT>.45&&!V.vfx){V.vfx=1;deathFx(V)}}
 else{if(u.cd>V.pcd+.25&&!u.cast)play(V,ATK[u.mon?'str':u.ty],1);else if(u.hitT>0&&V.phit<=0&&V.now>=V.lock)play(V,'hit',1);
  if(V.now>=V.lock)play(V,st.over&&st.over.win===u.side?'win':u.cast?'charge':u.stun>0?'stun':u.mv?'run':'idle')}
 V.pcd=u.cd;V.phit=u.hitT;V.mixer.update(dt);V.flash=Math.max(0,(V.flash||0)-dt);const e=u.down?0:V.flash>0?.95:u.hitT>0?.5:0;V.R.mats.forEach(m=>{m.emissive.setScalar(e);m.color.setScalar(u.down?Math.max(.62,1-(V.dT||0)*.5):1)})}

/* ── 예고(붉은 범위)·효과 ── */
const TM=[new THREE.MeshBasicMaterial({color:0xe23c2d,transparent:true,opacity:.22,depthWrite:false}),new THREE.MeshBasicMaterial({color:0xff4a32,transparent:true,opacity:.5,depthWrite:false})];
function teleMesh(t){const g=new THREE.Group(),mk=()=>{let geo;if(t.k==='circ')geo=new THREE.CircleGeometry(t.r/100,48);else if(t.k==='cone')geo=new THREE.CircleGeometry(t.r/100,32,-(t.a+t.w),t.w*2);else{geo=new THREE.PlaneGeometry(t.len/100,t.w/50);geo.translate(t.len/200,0,0)}geo.rotateX(-Math.PI/2);return geo};
 const a=new THREE.Mesh(mk(),TM[0]),b=new THREE.Mesh(mk(),TM[1]);a.position.y=.02;b.position.y=.03;g.add(a,b);g.position.set(t.x/100,0,t.y/100);if(t.k==='line')g.rotation.y=-t.a;g.userData.b=b;return g}
function syncTele(){const live=new Set(st.tele);TEL.forEach((m,t)=>{if(!live.has(t)){scene.remove(m);TEL.delete(t)}});
 st.tele.forEach(t=>{let m=TEL.get(t);if(!m){m=teleMesh(t);TEL.set(t,m);scene.add(m)}const p=Math.max(.02,Math.min(1,t.t/t.dur)),b=m.userData.b;if(t.k==='line')b.scale.set(p,1,1);else b.scale.set(p,1,p)})}
const GEO={shard:new THREE.TetrahedronGeometry(.05),spark:new THREE.OctahedronGeometry(.028),pillar:new THREE.CylinderGeometry(.24,.32,2.8,20,1,true)};
const ADD=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),MSPK=[ADD(0xfff0b8),ADD(0xcfe2ff),ADD(0xffffff)],TMC={};
const toonC=c=>TMC[c]||(TMC[c]=new THREE.MeshToonMaterial({color:c,gradientMap:grad}));
function burst(x,y,z,n,geo,mats,sp,up,life,gv){for(let i=0;i<n;i++){const o=new THREE.Mesh(geo,mats[i%mats.length]),a=Math.random()*TAU,s=sp*(.45+Math.random()*.8);o.position.set(x,y,z);scene.add(o);
  FX.push({o,t:0,d:life*(.7+Math.random()*.6),k:'pt',v:new THREE.Vector3(Math.cos(a)*s,up*(.4+Math.random()),Math.sin(a)*s),w:[Math.random()*14,Math.random()*14],g:gv})}}
function ring(x,y,z,r,col,d,up){const o=new THREE.Mesh(new THREE.RingGeometry(.8,1,40),ADD(col));if(up){o.lookAt(cam.position.clone().sub(new THREE.Vector3(x,y,z)));o.position.set(x,y,z)}else{o.rotation.x=-Math.PI/2;o.position.set(x,.05,z)}o.userData.r=r;scene.add(o);FX.push({o,t:0,d,k:'boom'})}
function breakFx(V){const u=V.u,x=u.x/100,z=u.y/100,y=V.h*.55,L=V.f.look||{};V.flash=.18;shakeT=.3;stopT=.12;
 burst(x,y,z,18,GEO.shard,[toonC(0xdfe6f0),toonC(new THREE.Color(L.cloth||'#888').getHex()),toonC(new THREE.Color(L.cloth2||L.hair||'#f5e2ab').getHex())],2.4,3.4,1,9);
 burst(x,y,z,12,GEO.spark,[MSPK[2],MSPK[0]],3.4,2,.35,2);ring(x,y,z,.85,0xffffff,.3,1);ring(x,0,z,1.6,0xffd9a0,.45);num(x,V.h+.62,z,'BREAK','brk')}
function deathFx(V){const u=V.u,x=u.x/100,z=u.y/100;shakeT=Math.max(shakeT,.15);burst(x,.05,z,14,GEO.spark,[toonC(0x8a7a6a),toonC(0x5a4c46)],1.3,1,.6,5);ring(x,0,z,u.boss?2.4:1.1,0xd8c8b0,.45)}
function P2(x,y,z){const v=new THREE.Vector3(x,y,z).project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]}
function num(x,h,z,txt,cls){const e=document.createElement('span');e.className='num '+cls;e.textContent=txt;const p=P2(x,h,z);e.style.left=p[0]+'px';e.style.top=p[1]+'px';ov.appendChild(e);if(!FZ)setTimeout(()=>e.remove(),820)}
function spawnFx(){for(const f of st.fx){if(seenFx.has(f))continue;seenFx.add(f);
  if(f.k==='num'){num(f.x/100,1.15,f.y/100,(f.eff>0?'▲':'')+f.v,(f.heal?'heal ':f.side?'':'own ')+(f.eff>0?'eff ':'')+(f.big?'big':''));if(!f.heal)burst(f.x/100,.55+Math.random()*.25,f.y/100,f.big?9:4,GEO.spark,[MSPK[f.side?0:1],MSPK[2]],f.big?2.8:1.7,1.3,.26,3)}
  else if(f.k==='slash'){const o=new THREE.Mesh(new THREE.RingGeometry(f.big?.42:.26,f.big?.56:.34,20,1,-1,2),new THREE.MeshBasicMaterial({color:f.side?0xcfe2ff:0xfff0b8,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false}));o.position.set(f.x/100,.55,f.y/100);o.rotation.set(-.9,-f.a,0,'YXZ');scene.add(o);FX.push({o,t:0,d:.2,k:'slash'})}
  else if(f.k==='bolt'){const o=new THREE.Mesh(new THREE.SphereGeometry(f.big?.14:.08,10,8),new THREE.MeshBasicMaterial({color:f.side?0xa8c8ff:0xffe08a}));scene.add(o);FX.push({o,t:0,d:.2,k:'bolt',a:[f.x1/100,.6,f.y1/100],b:[f.x2/100,.5,f.y2/100]})}
  else if(f.k==='boom'){const o=new THREE.Mesh(new THREE.RingGeometry(.86,1,40),new THREE.MeshBasicMaterial({color:f.side?0xa8c8ff:0xffd98a,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}));o.rotation.x=-Math.PI/2;o.position.set(f.x/100,.05,f.y/100);o.userData.r=f.r/100;scene.add(o);FX.push({o,t:0,d:.4,k:'boom'})}
  else if(f.k==='land'){const o=teleMesh({k:f.tk,x:f.x,y:f.y,r:f.r,a:f.a,w:f.w,len:f.len});o.children.forEach(c=>{c.material=new THREE.MeshBasicMaterial({color:0xffb080,transparent:true,opacity:.8,depthWrite:false})});scene.add(o);FX.push({o,t:0,d:.35,k:'land'})}}}
function stepFx(dt){FX=FX.filter(f=>{f.t+=dt;const p=Math.min(1,f.t/f.d);if(f.k==='slash'){f.o.scale.setScalar(.7+p*.6);f.o.material.opacity=1-p}else if(f.k==='bolt'){f.o.position.set(f.a[0]+(f.b[0]-f.a[0])*p,f.a[1]+(f.b[1]-f.a[1])*p+.25*Math.sin(p*Math.PI),f.a[2]+(f.b[2]-f.a[2])*p)}
  else if(f.k==='boom'){f.o.scale.setScalar(f.o.userData.r*(.3+.7*p));f.o.material.opacity=1-p}
  else if(f.k==='pt'){f.v.y-=f.g*dt;f.o.position.addScaledVector(f.v,dt);if(f.o.position.y<.03&&f.v.y<0){f.o.position.y=.03;f.v.y*=-.3;f.v.x*=.5;f.v.z*=.5}f.o.rotation.x+=f.w[0]*dt;f.o.rotation.y+=f.w[1]*dt;f.o.scale.setScalar(Math.max(.01,1-p*p))}
  else if(f.k==='pillar'){f.o.scale.set(1-p*.6,.5+p*.7,1-p*.6);f.o.material.opacity=.85*(1-p)}else if(f.k==='land')f.o.children.forEach(c=>c.material.opacity=.8*(1-p));
  if(f.t>=f.d&&!FZ){scene.remove(f.o);return false}return true})}

/* ── CG: 장비 파괴·사망 때 전장 뒤에 반투명으로 겹친다(전투는 계속) ── */
const cg=$('#cg'),cgt=$('#cgt');let cgT=0;
function cgShow(c){cgOn=c;cg.querySelector('img').src=c.src;cg.className='on';cgt.querySelector('b').textContent=c.nm;cgt.querySelector('em').textContent=c.t;cgt.className='on '+c.c;clearTimeout(cgT);if(!FZ)cgT=setTimeout(cgHide,2300)}
function cgHide(){clearTimeout(cgT);cg.className='';cgt.className='';cgOn=null;if(cgQ.length)setTimeout(()=>{if(!cgOn&&cgQ.length)cgShow(cgQ.shift())},350)}
function cgPush(c){if(cgOn&&cgOn.id===c.id){cgOn.t=c.t;cgt.querySelector('em').textContent=c.t;return}const k=cgQ.findIndex(x=>x.id===c.id);if(k>=0){cgQ[k]=c;return}if(cgOn){if(cgQ.length<2)cgQ.push(c)}else cgShow(c)}
function events(){for(;evI<st.ev.length;evI++){const e=st.ev[evI],V=VS.find(v=>v.u.id===e.f);if(!V)continue;const u=V.u,x=u.x/100,z=u.y/100;
  if(e.k==='ult'){play(V,'ult',1);num(x,V.h+.5,z,u.mon?'포효':SKULT[u.ty],'say')}
  else if(e.k==='cut')num(x,V.h+.5,z,'끊었다','say');
  else{if(e.k==='brk'&&!u.mon)breakFx(V);if(!NOCG&&!u.mon&&(e.k==='brk'||e.k==='down')){const stg=e.k==='brk'?e.stage:3;cgPush({id:u.id,src:cgPic(V,stg),nm:u.nm,t:e.k==='brk'?SQBRK[e.stage]:'쓰러졌다',c:u.side?'foe':'own'})}
   if(e.k==='capt'&&u.mon)num(x,V.h+.5,z,'격파','say')}}}

/* ── 화면 위 표시 ── */
function hud(){VS.forEach(V=>{const u=V.u,p=P2(u.x/100,V.h+.12,u.y/100),r=u.hp/u.hp0;V.hp.style.left=p[0]+'px';V.hp.style.top=p[1]+'px';V.hp.className='hp '+(u.side?'foe':'own')+(u.boss?' big':'')+(u.down||u.boss?' off':'')+(!u.side?' s'+u.stage:'');V.hp.firstChild.style.width=r*100+'%'});
 bar.querySelectorAll('.sk').forEach(b=>{const V=VS.find(v=>v.u.id===+b.dataset.u),u=V.u;b.style.setProperty('--g',u.g);b.className=`sk t${u.ty} s${u.stage}${u.down?' down':''}${u.g>=100&&!u.down&&!st.over?' rdy':''}`;b.querySelector('s').style.width=u.hp/u.hp0*100+'%'});
 const bs=VS.find(V=>V.u.boss);if(bs)$('#boss>i>i').style.width=bs.u.hp/bs.u.hp0*100+'%';
 $('#cnt').textContent=`${st.U.filter(u=>!u.side&&!u.down).length} : ${st.U.filter(u=>u.side&&!u.down).length}`}
document.addEventListener('click',e=>{const s=e.target.closest('.sk');if(s&&st&&!st.over){RTB.skUlt(st,+s.dataset.u);return}const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
 if(a==='auto'){st.auto=!st.auto;b.classList.toggle('on',st.auto)}else if(a==='spd'){spd=spd===1?2:1;b.textContent='×'+spd}else if(a==='new')newBattle()});

/* ── 돌리기 ── */
let last=0;
function cgFade(dt){cgK+=((cgOn?1:0)-cgK)*(dt>=9?1:Math.min(1,dt*5));GROUND[0].material.opacity=1-.6*cgK;GROUND[1].material.opacity=1-.75*cgK}
function visuals(dt){VS.forEach(V=>syncUnit(V,dt));syncTele();camUpdate(dt);spawnFx();stepFx(dt);PROPS.forEach(k=>k.rotation.y+=dt*1.4);cgFade(dt);hud()}
function frame(ts){requestAnimationFrame(frame);const dt=Math.min(.05,(ts-last)/1000||0);last=ts;if(!st)return;
 if(!FZ){let k=1;if(stopT>0){stopT-=dt;k=.08}if(!st.over)for(let i=0;i<spd;i++)RTB.skStep(st,dt*k);events();visuals(dt*spd*k);
  if(st.over&&!cgOn){endT+=dt;if(endT>1.6&&!$('#res').className){$('#res h1').textContent=st.over.win===0?'승리':'패배';$('#res').className='on'+(st.over.win===0?'':' lose')}}}
 renderer.render(scene,cam)}
/* 검사용 동작 모음판: ?sheet=doll | ?sheet=<models 안의 이름>  — 동작마다 6 순간을 한 장에 */
async function sheet(){const mdl=q.get('sheet'),src=mdl==='doll'?null:await loadModel(mdl),cols=[0,.2,.4,.6,.8,1],dx=1.0,dy=1.32,per=Math.ceil(CLIPS.length/2),w=innerWidth,h=innerHeight;
 if(mdl!=='doll'&&!src)say('모델 없음: '+mdl);scene.fog=null;renderer.setSize(w,h,false);document.body.classList.add('fz');$('#top').style.display='none';
 scene.children.filter(o=>o.isMesh).forEach(o=>scene.remove(o));
 const bw=cols.length*dx+1.3,dir=new THREE.Vector3(+(q.get('vx')||.5),+(q.get('vy')||.2),1).normalize(),oc=new THREE.OrthographicCamera(-1,1,1,-1,.1,200);oc.position.copy(dir).multiplyScalar(60);oc.lookAt(0,0,0);oc.updateMatrixWorld();
 {const inv=oc.matrixWorldInverse,b=[1e9,-1e9,1e9,-1e9];for(const x of[-1.5,bw*2-1])for(const y of[-(per-1)*dy-.15,1.25])for(const z of[-.6,.6]){const v=new THREE.Vector3(x,y,z).applyMatrix4(inv);b[0]=Math.min(b[0],v.x);b[1]=Math.max(b[1],v.x);b[2]=Math.min(b[2],v.y);b[3]=Math.max(b[3],v.y)}
  const cx=(b[0]+b[1])/2,cy=(b[2]+b[3])/2,hy=Math.max((b[3]-b[2])/2,(b[1]-b[0])/2*h/w),hx=hy*w/h;oc.left=cx-hx;oc.right=cx+hx;oc.bottom=cy-hy;oc.top=cy+hy;oc.updateProjectionMatrix()}
 CLIPS.forEach((cl,i)=>{const bx=Math.floor(i/per)*bw,y=-(i%per)*dy;cols.forEach((t,j)=>{const R=src?glbRig(src,null):dollRig(ROSTER[0].look),g=new THREE.Group();g.add(R.rig);g.position.set(bx+j*dx,y,0);
   const d=new THREE.Mesh(new THREE.CircleGeometry(.3,24),new THREE.MeshBasicMaterial({color:0x3a3344}));d.rotation.x=-Math.PI/2;g.add(d);if(R.B.hand_R)R.B.hand_R.add(weapon(i%3===0?'str':i%3===1?'agi':'mag'));
   const m=new THREE.AnimationMixer(R.rig);m.clipAction(cl).play();m.setTime(Math.min(cl.duration-.001,t*cl.duration));scene.add(g)});
  const v=new THREE.Vector3(bx-.75,y+.5,0).project(oc),e=document.createElement('span');e.textContent=cl.name;e.style.cssText=`position:fixed;left:${(v.x+1)/2*w}px;top:${(1-v.y)/2*h}px;color:#ffe27a;font:700 13px sans-serif;transform:translate(-50%,-50%);z-index:5`;document.body.appendChild(e)});
 renderer.render(scene,oc);setTimeout(()=>{renderer.render(scene,oc);const im=new Image();im.src=canvas.toDataURL('image/png');im.style.cssText='position:fixed;inset:0;width:100%;height:100%';canvas.after(im);document.title='ready'},300)}
(async()=>{if(q.get('sheet')){await sheet();return}await newBattle();
 /* 검사용: ?a=5&b=1&t=8&pol=1&fz=1  /  &ev=brk (그 사건에서 멈춤) */
 const T=+(q.get('t')||0),ev=q.get('ev'),pol=q.get('pol');if(T||ev){let hit=-1;const pre=Math.max(0,T-.8);
  while(!st.over&&st.t<(ev?300:pre)&&hit<0){const n=st.ev.length;if(pol)RTB.skAI(st);RTB.skStep(st,.05);if(ev)for(let i=n;i<st.ev.length;i++){const u=st.U.find(x=>x.id===st.ev[i].f);if(st.ev[i].k===ev&&u&&!u.mon&&(ev!=='brk'||!u.side)){hit=i;break}}}
  evI=hit>=0?hit:st.ev.length;VS.forEach(V=>{V.pcd=V.u.cd;V.yaw=Math.PI/2-V.u.fa});
  if(hit<0)for(let i=0;i<16&&!st.over;i++){if(pol)RTB.skAI(st);RTB.skStep(st,.05);events();visuals(.05)}else{visuals(.05);events()}
  camUpdate(99);if(hit<0){ov.querySelectorAll('.num').forEach(e=>e.remove());st.fx.forEach(f=>seenFx.delete(f))}visuals(0);const AF=+(q.get('af')||0);for(let i=0;i<AF/.05;i++)visuals(.05);cgFade(99)}
 /* 멈춘 검사 화면은 한 번만 그린다(소프트웨어 그리기로 매 프레임 돌리면 캡처가 끝나지 않는다) */
 if(FZ){renderer.render(scene,cam);setTimeout(()=>{hud();renderer.render(scene,cam);document.title='ready';/* 창 없는 캡처는 WebGL 화면을 못 잡는다 → 그린 것을 그림으로 옮겨 놓는다 */{const im=new Image();im.src=canvas.toDataURL('image/png');im.style.cssText='position:fixed;inset:0;width:100%;height:100%';canvas.after(im)}if(q.get('dbg')){const gl=renderer.getContext(),d=gl.getExtension('WEBGL_debug_renderer_info');say('lost='+gl.isContextLost()+' '+gl.getParameter(gl.VERSION)+' | '+(d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):'-')+' | tris='+renderer.info.render.triangles+' calls='+renderer.info.render.calls+' cam='+cam.position.toArray().map(v=>v.toFixed(1))+' size='+canvas.width+'x'+canvas.height)}},300)}else requestAnimationFrame(frame)})();
