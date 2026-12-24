/* 부대전 SD (12/18 사용자 「블록 말고 문명처럼, 맵은 좁게, SD 로 움직이고, 병력을 쪼개 궁수·마법사 등으로」
   「부대전에는 히로인 SD 는 안 나오고 포함되어 있다고만」「비상식량 먹으면 버프·회복」「바로 만들어 봐 — 흐름 먼저」)
   규칙은 rtb.js 의 부대전(make/step/order/feed/split/result) 그대로. 한 부대 = SD 병사 몇 명. 모델은 공용 임시(모델링 시험은 따로). */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {KIT} from './kit.js?v=4';
const q=new URLSearchParams(location.search),RTB=window.RTB,$=s=>document.querySelector(s),TAU=Math.PI*2,FZ=!!q.get('fz');
const errBox=$('#err'),say=m=>{errBox.textContent+=m+'\n'};addEventListener('error',e=>say(e.message));addEventListener('unhandledrejection',e=>say(String(e.reason&&e.reason.message||e.reason)));
if(FZ)document.body.classList.add('fz');

/* ── 장면 ── */
/* 12/21 사용자 「맵이 너무 작아」: 전장 1000×600 → 1600×1000(?mw·mh), 세로 누르기 없앰. 카메라는 싸움을 따라가고 끌기·휠·두 손가락으로 움직인다 */
const TW=+(q.get('mw')||1600),TH=+(q.get('mh')||1000),MAPH=TH;
const SY=MAPH/TH,W=TW/100,D=MAPH/100,canvas=$('#gl');const TERR0=()=>RTB.scaleTerr(RTB.MAPS[MAPK].terr,TW/1000,TH/600);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:FZ});renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0,0);
const scene=new THREE.Scene();scene.fog=new THREE.Fog('#141019',22,44);
const cam=new THREE.PerspectiveCamera(30,1,.1,120);
scene.add(new THREE.HemisphereLight(0xfff6e8,0x5a5070,1.3));const sun=new THREE.DirectionalLight(0xfff0d8,1.6);sun.position.set(3,9,6);scene.add(sun);const rim=new THREE.DirectionalLight(0xb89cff,.9);rim.position.set(-5,6,-7);scene.add(rim);
const grad=new THREE.DataTexture(new Uint8Array([120,120,120,255,205,205,205,255,255,255,255,255]),3,1,THREE.RGBAFormat);grad.minFilter=grad.magFilter=THREE.NearestFilter;grad.needsUpdate=true;
const TMC={},toon=c=>TMC[c]||(TMC[c]=new THREE.MeshToonMaterial({color:c,gradientMap:grad}));
const OL=new THREE.MeshBasicMaterial({color:0x1c1118,side:THREE.BackSide});OL.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed += normalize(normal) * 0.012;')};
const ex=(x,y)=>[x/100,y*SY/100];/* 엔진 → 장면 */
const GROUND=[],mapGrp=new THREE.Group();scene.add(mapGrp);
/* 12/21 지형은 rtb.js 의 TERR 표·MAPS 지도에서 그린다(사용자 「지형 등도 추가 가능하게」). 새 지형=TERR 1줄 + 아래 PROP 에 모습 1줄(없으면 칸 색만) */
let MAPK=RTB.MAPS[q.get('map')]?q.get('map'):'forest';
const tg=new THREE.ConeGeometry(.22,.6,7),tk=new THREE.CylinderGeometry(.04,.05,.16,6),rk=new THREE.DodecahedronGeometry(.12,0),reed=new THREE.CylinderGeometry(.008,.012,.22,4),hs=new THREE.BoxGeometry(.32,.2,.26),roof=new THREE.ConeGeometry(.26,.18,4),wall=new THREE.BoxGeometry(.3,.12,.05),pud=new THREE.CircleGeometry(.12,14),plank=new THREE.BoxGeometry(1,.04,1);
const CW=2048;function buildMap(TER){while(mapGrp.children.length)mapGrp.remove(mapGrp.children[0]);GROUND.length=0;const add=(...o)=>mapGrp.add(...o);
 let sd=11;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,c=document.createElement('canvas');c.width=CW;c.height=Math.round(CW*D/W);const g=c.getContext('2d'),Hc=c.height,KX=CW/TW,KY=Hc/TH;
 const HR=Math.round(.37*CW/W),HW=Math.sqrt(3)*HR,hex=(cx,cy,r)=>{g.beginPath();for(let k=0;k<6;k++){const a=Math.PI/6+k*Math.PI/3;g.lineTo(cx+r*Math.cos(a),cy+r*Math.sin(a))}g.closePath()};
 const shade=(hx,v)=>{const n=parseInt(hx.slice(1),16),f=1+(v-.5)*.16;return`rgb(${Math.min(255,(n>>16)*f)|0},${Math.min(255,((n>>8)&255)*f)|0},${Math.min(255,(n&255)*f)|0})`};
 for(let row=-1;row*HR*1.5<Hc+HR;row++)for(let col=-1;col*HW<CW+HW;col++){const cx=col*HW+(row&1?HW/2:0),cy=row*HR*1.5,v=R(),ty=RTB.terrHere(TER,cx/KX,cy/KY).filter(k=>k!=='d'&&k!=='b');
  const T=ty.length?RTB.TERR[ty[ty.length-1]]:null;g.fillStyle=T?shade(T.col,v):(v<.62?(v<.31?'#6f8a40':'#79933f'):(v<.85?'#94904e':'#8a8a48'));hex(cx,cy,HR+.6);g.fill();
  if(cx<CW*.22){g.fillStyle='rgba(230,190,80,.14)';hex(cx,cy,HR);g.fill()}else if(cx>CW*.78){g.fillStyle='rgba(210,70,60,.14)';hex(cx,cy,HR);g.fill()}
  g.strokeStyle='rgba(20,30,10,.28)';g.lineWidth=2;hex(cx,cy,HR);g.stroke();g.strokeStyle='rgba(255,255,220,.07)';g.lineWidth=1.2;hex(cx,cy,HR-4);g.stroke()}
 /* 띠 지형(강·길)은 칸 위에 부드럽게 한 번 더 */
 for(const f of TER)if(f.pts&&(f.t==='r'||f.t==='d')){g.lineCap='round';g.lineJoin='round';const path=()=>{g.beginPath();f.pts.forEach(([x,y],i)=>i?g.lineTo(x*KX,y*KY):g.moveTo(x*KX,y*KY))};
  if(f.t==='r'){path();g.strokeStyle='rgba(40,70,100,.9)';g.lineWidth=f.w*KX+8;g.stroke();path();g.strokeStyle='#4f86b4';g.lineWidth=f.w*KX;g.stroke();path();g.strokeStyle='rgba(200,230,255,.25)';g.lineWidth=f.w*KX*.3;g.setLineDash([30,40]);g.stroke();g.setLineDash([])}
  else{path();g.strokeStyle='rgba(90,70,40,.5)';g.lineWidth=f.w*KX+4;g.stroke();path();g.strokeStyle='rgba(168,142,96,.85)';g.lineWidth=f.w*KX;g.stroke()}}
 for(const [x0,col] of [[CW*.22,'rgba(240,200,90,.9)'],[CW*.78,'rgba(230,80,70,.9)']]){g.strokeStyle=col;g.lineWidth=5;g.setLineDash([18,10]);g.beginPath();g.moveTo(x0,0);g.lineTo(x0,Hc);g.stroke();g.setLineDash([])}
 const vg=g.createRadialGradient(CW/2,Hc/2,CW*.13,CW/2,Hc/2,CW*.6);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=vg;g.fillRect(0,0,CW,Hc);
 const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;const f0=new THREE.Mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshLambertMaterial({map:tx,transparent:true}));f0.rotation.x=-Math.PI/2;f0.position.set(W/2,0,D/2);add(f0);
 const o=new THREE.Mesh(new THREE.PlaneGeometry(W+60,D+60),new THREE.MeshBasicMaterial({color:0x26222c,transparent:true}));o.rotation.x=-Math.PI/2;o.position.set(W/2,-.01,D/2);add(o);GROUND.push(f0,o);
 /* 지형 모습(PROP): 숲=나무, 언덕=흙더미, 늪=물웅덩이·갈대, 마을=부서진 집·담, 바위=돌, 다리=널판·난간 */
 const pts=(f,n)=>{const bb=f.pts?[Math.min(...f.pts.map(p=>p[0]))-f.w/2,Math.max(...f.pts.map(p=>p[0]))+f.w/2,Math.min(...f.pts.map(p=>p[1]))-f.w/2,Math.max(...f.pts.map(p=>p[1]))+f.w/2]:f.w!=null?[f.x-f.w/2,f.x+f.w/2,f.y-f.h/2,f.y+f.h/2]:[f.x-f.r,f.x+f.r,f.y-f.r,f.y+f.r],L=[];
  for(let i=0;i<n*6&&L.length<n;i++){const x=bb[0]+R()*(bb[1]-bb[0]),y=bb[2]+R()*(bb[3]-bb[2]);if(RTB.inShape(f,x,y,-8))L.push(ex(x,y))}return L};
 const area=f=>f.pts?f.w*f.pts.reduce((a,p,i)=>i?a+Math.hypot(p[0]-f.pts[i-1][0],p[1]-f.pts[i-1][1]):0,0):f.w!=null?f.w*f.h:Math.PI*f.r*f.r;
 const PROP={
  f:f=>pts(f,Math.round(area(f)/1600)).forEach(([x,z])=>{const s=.7+R()*.6,tr=new THREE.Mesh(tg,toon(R()<.5?0x2f5a2c:0x3a6a34));tr.scale.setScalar(s);tr.position.set(x,.38*s,z);const st=new THREE.Mesh(tk,toon(0x5a3e2a));st.position.set(x,.08,z);add(tr,st)}),
  h:f=>{if(f.r==null)return;const [cx,cz]=ex(f.x,f.y),r=f.r/100,g2=new THREE.SphereGeometry(r,28,12,0,TAU,0,Math.PI/2);g2.scale(1,.18,SY);const h=new THREE.Mesh(g2,toon(0x8a7a52));h.position.set(cx,0,cz);add(h)},
  s:f=>{pts(f,Math.round(area(f)/2600)).forEach(([x,z])=>{const p=new THREE.Mesh(pud,new THREE.MeshLambertMaterial({color:0x3e5a52,transparent:true,opacity:.8}));p.rotation.x=-Math.PI/2;p.position.set(x,.006,z);p.scale.setScalar(.7+R()*.9);add(p)});
   pts(f,Math.round(area(f)/700)).forEach(([x,z])=>{const r=new THREE.Mesh(reed,toon(R()<.5?0x7a8a4a:0x6a7a3a));r.position.set(x,.11,z);r.rotation.z=(R()-.5)*.4;add(r)})},
  v:f=>{pts(f,Math.max(3,Math.round(area(f)/4500))).forEach(([x,z])=>{const ruined=R()<.45,hm=new THREE.Mesh(hs,toon(R()<.5?0xb8a888:0xa89474));hm.position.set(x,.1,z);hm.rotation.y=R()*1.5;add(hm);if(!ruined){const rf=new THREE.Mesh(roof,toon(0x8a4a34));rf.position.set(x,.29,z);rf.rotation.y=hm.rotation.y+Math.PI/4;add(rf)}else{const w=new THREE.Mesh(wall,toon(0x7a6a58));w.position.set(x+.2,.06,z+.1);w.rotation.y=R()*3;add(w)}})},
  k:f=>pts(f,Math.round(area(f)/1100)).forEach(([x,z])=>{const r=new THREE.Mesh(rk,toon(R()<.5?0x8a8880:0x6e6c66));r.position.set(x,.05,z);r.scale.set(.6+R()*.9,.4+R()*.5,.6+R()*.9);r.rotation.y=R()*3;add(r)}),
  b:f=>{if(f.w==null)return;const [cx,cz]=ex(f.x,f.y),wx=f.w/100,wz=f.h*SY/100,dk=new THREE.Mesh(plank,toon(0x8a6a44));dk.scale.set(wx,1,wz);dk.position.set(cx,.03,cz);add(dk);for(const m of[1,-1]){const rl=new THREE.Mesh(plank,toon(0x5a4030));rl.scale.set(wx,1.6,.03);rl.position.set(cx,.08,cz+m*wz/2);add(rl)}}};
 for(const f of TER)if(PROP[f.t])PROP[f.t](f);
 for(const [x,col] of [[.25,0xc9a24a],[W-.25,0xb8403a]])for(const z of [D*.2,D*.5,D*.8]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.8,6),toon(0x5a4030));p.position.set(x,.4,z);const fl=new THREE.Mesh(new THREE.PlaneGeometry(.28,.18),new THREE.MeshToonMaterial({color:col,gradientMap:grad,side:THREE.DoubleSide}));fl.position.set(x+.14,.68,z);add(p,fl)}}
buildMap(TERR0());

/* ── SD 병사: 뼈 없이 부품 회전으로 움직인다(수가 많아서 가볍게) ── */
const G={body:new THREE.CapsuleGeometry(.075,.09,4,10),head:new THREE.SphereGeometry(.088,16,12),limb:new THREE.CapsuleGeometry(.024,.08,3,8),leg:new THREE.CapsuleGeometry(.028,.07,3,8),
 sword:new THREE.BoxGeometry(.012,.02,.2),spear:new THREE.CylinderGeometry(.008,.008,.5,5),tip:new THREE.ConeGeometry(.02,.06,5),shield:new THREE.BoxGeometry(.13,.15,.02),big:new THREE.BoxGeometry(.18,.24,.025),
 bow:new THREE.TorusGeometry(.12,.008,4,12,Math.PI),staff:new THREE.CylinderGeometry(.009,.009,.42,5),orb:new THREE.SphereGeometry(.035,10,8),gun:new THREE.BoxGeometry(.025,.03,.24),
 horse:new THREE.CapsuleGeometry(.08,.22,4,10),hhead:new THREE.CapsuleGeometry(.04,.1,3,8),hleg:new THREE.CapsuleGeometry(.022,.12,3,6),wing:new THREE.PlaneGeometry(.22,.12),
 hair:new THREE.SphereGeometry(.094,16,10,0,TAU,0,Math.PI*.55),helm:new THREE.SphereGeometry(.096,16,10,0,TAU,0,Math.PI*.5),horn:new THREE.ConeGeometry(.02,.07,5),bug:new THREE.SphereGeometry(.07,10,8),
 ring:new THREE.CircleGeometry(1,6),rimg:new THREE.RingGeometry(.9,1,6),ear:new THREE.ConeGeometry(.026,.09,5),tusk:new THREE.ConeGeometry(.012,.04,5),shadow:new THREE.CircleGeometry(.1,14)};
/* 종류별 모습: sk 피부, cl 옷, hd 머리(머리카락/투구), w 무기, mt 탈것, sc 크기 */
const LOOK={gob:{sk:0x8bbf4a,cl:0x7a5a3a,w:'sword',sh:1},orc:{sk:0x6f8f58,cl:0x4a4a52,hd:'helm',hc:0x5a5a64,w:'sword',sh:'big',sc:1.25},liz:{sk:0x3e9a82,cl:0x6a5030,w:'spear',sc:1.1},
 dog:{quad:1,sk:0x6a5a4a,sc:1},hrs:{sk:0x8bbf4a,cl:0x7a5a3a,w:'spear',mt:1},trl:{sk:0x7a8a70,cl:0x5a4630,sc:2.1,w:'club'},hpy:{sk:0xd9b0a0,cl:0x8a6a9a,wing:1,hair:0x8a6a9a},
 gun:{sk:0x8bbf4a,cl:0x5a5a3a,w:'gun'},nga:{sk:0x9a7aa0,cl:0x4a2a5a,w:'staff'},bug:{bugs:1,sk:0x6a4a2a},wlf:{quad:1,sk:0x8a8a90,sc:1.3},can:{sk:0x8bbf4a,cl:0x5a5a3a,w:'gun',sc:1.2},min:{sk:0x6a4a3a,cl:0x4a2a20,sc:2.2,w:'club',horn:1},
 h_sw:{sk:0xf3d2b8,cl:0x3a5aa8,hair:0x6a4a30,w:'sword',sh:1},h_sp:{sk:0xf3d2b8,cl:0x4a6a9a,hd:'helm',hc:0xb8c0cc,w:'spear'},h_sh:{sk:0xf3d2b8,cl:0xc8d0dc,hd:'helm',hc:0xd8dee8,w:'sword',sh:'big',sc:1.1},
 h_cv:{sk:0xf3d2b8,cl:0xc8d0dc,hd:'helm',hc:0xd8dee8,w:'spear',mt:2},h_bw:{sk:0xf3d2b8,cl:0x4a7a3a,hair:0x8a6a30,w:'bow'},h_mg:{sk:0xf3d2b8,cl:0x6a3a9a,hair:0x2a2a3a,w:'staff'},h_pr:{sk:0xf3d2b8,cl:0xf0ece0,hair:0xd8c890,w:'staff',orb:0xfff0a0},
 h_nj:{sk:0xf3d2b8,cl:0x2a2430,hair:0x2a2430,w:'sword'},h_gn:{sk:0xf3d2b8,cl:0x5a6a5a,hd:'helm',hc:0x5a6a5a,w:'gun'},h_mc:{sk:0x8a9098,cl:0x6a7078,hd:'helm',hc:0x8a9098,sc:1.9,w:'gun'},h_dr:{bugs:1,sk:0x9aa0a8},h_bk:{sk:0xf3d2b8,cl:0x8a2a2a,hair:0xb04030,w:'club',sc:1.25}};
const FS=1.5,EAR=new Set(['gob','gun','can','hrs']);/* 12/21 위에서 보니 병사를 키우고 고블린 귀·오크 엄니로 구분 */
const M=(geo,col,x,y,z,ol=1)=>{const m=new THREE.Mesh(geo,toon(col));m.position.set(x,y,z);if(ol){const o=new THREE.Mesh(geo,OL);m.add(o)}return m};
/* 12/21 병사 다시 깎기(사용자 「병사 모델·연출」): 위에서 보이는 머리·어깨·방패로 구분. 어깨받이=진영 색, 고블린=긴 귀·코, 오크=턱·엄니·넓은 어깨, 인간=투구 코가리개·깃털 */
const TEAM=[0xe8b84a,0xd8443a],G2={pad:new THREE.SphereGeometry(.044,10,8,0,TAU,0,Math.PI/2),belt:new THREE.TorusGeometry(.068,.012,5,14),guard:new THREE.BoxGeometry(.06,.012,.014),blade:new THREE.BoxGeometry(.012,.016,.2),cleav:new THREE.BoxGeometry(.012,.07,.17),knife:new THREE.BoxGeometry(.01,.018,.12),rsh:new THREE.CylinderGeometry(.078,.078,.016,14),boss:new THREE.SphereGeometry(.022,8,6),nose:new THREE.ConeGeometry(.02,.06,5),jaw:new THREE.BoxGeometry(.11,.05,.07),nasal:new THREE.BoxGeometry(.012,.05,.012),plume:new THREE.ConeGeometry(.022,.1,6),eye:new THREE.SphereGeometry(.014,6,5)};
function weapon(L,k){const g=new THREE.Group(),w=L.w;
 if(w==='sword'){if(k==='gob')g.add(M(G2.knife,0xc8ccd2,0,0,.07));else if(k==='orc')g.add(M(G2.cleav,0xb8bcc4,0,.025,.1));else g.add(M(G2.blade,0xe4e9f0,0,0,.12),M(G2.guard,0x8a6a2a,0,0,.02,0))}
 else if(w==='spear'){const s=M(G.spear,0x6a4a2a,0,0,.12,0);s.rotation.x=Math.PI/2;const tp=M(G.tip,0xd8dde4,0,0,.38,0);tp.rotation.x=Math.PI/2;g.add(s,tp)}
 else if(w==='bow'){const b=M(G.bow,0x7a5a2a,0,0,.03,0);b.rotation.y=Math.PI/2;g.add(b)}else if(w==='staff'){const s=M(G.staff,0x6a4a2a,0,.1,0,0);const o=new THREE.Mesh(G.orb,new THREE.MeshBasicMaterial({color:L.orb||0x9fd0ff}));o.position.y=.33;g.add(s,o)}
 else if(w==='gun')g.add(M(G.gun,0x3a3a40,0,0,.1));else if(w==='club'){const s=M(G.leg,0x6a4a2a,0,0,.1);s.rotation.x=Math.PI/2;s.scale.set(1.5,1.9,1.5);g.add(s)}return g}
function fig(k,side){const L=LOOK[k]||LOOK.gob,TC=TEAM[side|0],g=new THREE.Group(),r=new THREE.Group();g.add(r);const P={g,r,L,k};
 const sh=new THREE.Mesh(G.shadow,new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.3,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.005;g.add(sh);
 if(L.bugs){const b=M(G.bug,L.sk,0,.12,0);r.add(b);P.body=b;if(k==='h_dr'){const w1=M(G.wing,0xcfd6e0,0,.16,0,0);w1.rotation.x=-Math.PI/2;r.add(w1);P.wg=[w1]}return P}
 if(L.quad){const b=M(G.horse,L.sk,0,.13,0);b.rotation.x=Math.PI/2;b.scale.setScalar(.75);const h=M(G.head,L.sk,0,.2,.15);h.scale.set(.6,.6,.8);r.add(b,h);for(const m of[1,-1]){const e=M(G.ear,L.sk,.035*m,.06,-.02);e.rotation.z=-m*.3;h.add(e);const y=new THREE.Mesh(G2.eye,new THREE.MeshBasicMaterial({color:0xffc040}));y.position.set(.04*m,.02,.08);h.add(y)}
  const cl=M(G2.belt,TC,0,.17,.08,0);cl.scale.setScalar(.6);r.add(cl);
  P.legs=[[.04,.08],[-.04,.08],[.04,-.08],[-.04,-.08]].map(([x,z])=>{const p=new THREE.Group();p.position.set(x,.12,z);const l=M(G.hleg,L.sk,0,-.06,0);l.scale.setScalar(.8);p.add(l);r.add(p);return p});
  r.scale.setScalar((L.sc||1)*FS);return P}
 let base=0;if(L.mt){base=.16;const hc=L.mt===2?0xeeeae2:0x6a4a30,hb=M(G.horse,hc,0,.15,0);hb.rotation.x=Math.PI/2;const hh=M(G.hhead,hc,0,.26,.18);hh.rotation.x=.7;const cap=M(G.big,TC,0,.2,0,0);cap.scale.set(1,.5,1.4);cap.rotation.x=Math.PI/2;r.add(hb,hh,cap);
  P.legs=[[.05,.1],[-.05,.1],[.05,-.1],[-.05,-.1]].map(([x,z])=>{const p=new THREE.Group();p.position.set(x,.12,z);p.add(M(G.hleg,hc,0,-.06,0));r.add(p);return p})}
 const up=new THREE.Group();up.position.y=base;r.add(up);const hum=L.sk===0xf3d2b8,big=k==='orc'||k==='trl'||k==='min'||L.sh==='big',wd=big?1.3:1;
 const body=M(G.body,L.cl,0,.2,0);body.scale.set(wd,1,wd*.9);up.add(body);const bt=M(G2.belt,0x3a2a1a,0,.15,0,0);bt.rotation.x=Math.PI/2;bt.scale.set(wd,wd*.9,1);up.add(bt);
 if(!L.wing)for(const m of[1,-1])up.add(M(G2.pad,TC,.078*m*wd,.262,0));
 const head=M(G.head,L.sk,0,.36,0);up.add(head);P.head=head;
 if(EAR.has(k)){head.scale.set(1.05,.92,1);for(const m of[1,-1]){const e=M(G.ear,L.sk,.095*m,.02,-.01);e.scale.set(1,1.7,1);e.rotation.z=-m*1.35;head.add(e)}const n=M(G2.nose,L.sk,0,-.012,.095,0);n.rotation.x=Math.PI/2;head.add(n)}
 if(k==='orc'||k==='trl'){head.add(M(G2.jaw,L.sk,0,-.055,.03));for(const m of[1,-1]){const e=M(G.tusk,0xf4ecd8,.035*m,-.04,.08,0);e.scale.setScalar(1.4);e.rotation.x=-.3;head.add(e)}}
 if(L.hd==='helm'){head.add(M(G.helm,L.hc,0,.01,-.005));if(hum){head.add(M(G2.nasal,L.hc,0,-.015,.094,0));if(L.sh==='big'||L.mt)head.add(M(G2.plume,TC,0,.11,-.01,0))}}else if(L.hair)head.add(M(G.hair,L.hair,0,.012,-.008));
 if(L.horn)for(const m of[1,-1]){const h=M(G.horn,0xe8dcc0,.07*m,.07,0);h.rotation.z=-m*.8;head.add(h)}
 const ec=hum?0x1a1420:k==='orc'||k==='trl'||k==='min'?0xff5030:0xffd040;for(const m of[1,-1]){const e=new THREE.Mesh(G2.eye,new THREE.MeshBasicMaterial({color:ec}));e.scale.set(.9,1.2,.5);e.position.set(.032*m,0,.084);head.add(e)}
 P.arms=[1,-1].map(m=>{const p=new THREE.Group();p.position.set(.088*m*wd,.25,0);p.add(M(G.limb,hum?L.cl:L.sk,0,-.05,0));const hand=new THREE.Group();hand.position.set(0,-.1,.01);p.add(hand);up.add(p);p.userData.hand=hand;return p});
 if(L.w)P.arms[1].userData.hand.add(weapon(L,k));
 if(L.sh){const s=new THREE.Group(),f=M(G2.rsh,L.sh==='big'?0x9aa4b2:0x8a6a3a,0,0,0);f.rotation.x=Math.PI/2;if(L.sh==='big')f.scale.set(1.25,1,1.5);const bs=M(G2.boss,TC,0,0,.012,0);s.add(f,bs);s.position.set(.02,.02,.05);P.arms[0].userData.hand.add(s)}
 if(L.wing){P.wg=[1,-1].map(m=>{const w=M(G.wing,L.cl,.13*m,.25,-.03,0);w.material=new THREE.MeshToonMaterial({color:L.cl,gradientMap:grad,side:THREE.DoubleSide});up.add(w);return w});r.position.y=.12}
 if(!L.mt)P.legs2=[1,-1].map(m=>{const p=new THREE.Group();p.position.set(.042*m*wd,.12,0);p.add(M(G.leg,hum?0x4a3a30:L.sk,0,-.06,0));up.add(p);return p});
 r.scale.setScalar((L.sc||1)*FS);return P}
/* 동작: 0 서 있기 1 걷기 2 공격 3 도망 */
function pose(P,mode,t,ph){const s=Math.sin(t*10+ph),c=Math.cos(t*10+ph),r=P.r;r.position.y=(P.L.wing?.12+.03*Math.sin(t*6+ph):0)+(mode===1||mode===3?Math.abs(s)*.02:0);r.rotation.x=mode===2?.15+.1*Math.max(0,s):mode===3?-.1:0;
 if(P.legs2)P.legs2.forEach((l,i)=>l.rotation.x=(mode===1||mode===3)?(i?s:-s)*.7:0);
 if(P.legs)P.legs.forEach((l,i)=>l.rotation.x=(mode===1||mode===3)?((i%2)^(i>>1)?s:-s)*.6:0);
 if(P.arms){const a=P.arms;if(mode===2){a[1].rotation.x=-1.6+1.6*Math.max(0,Math.sin(t*7+ph));a[0].rotation.x=-.4}else if(mode===1||mode===3){a[0].rotation.x=s*.6;a[1].rotation.x=-s*.6-(P.L.w==='spear'?.9:0)}else{a[0].rotation.x=0;a[1].rotation.x=P.L.w==='spear'||P.L.w==='bow'||P.L.w==='gun'?-.9:0}
  if(P.L.w==='bow'||P.L.w==='gun'||P.L.w==='staff'){if(mode===2){a[1].rotation.x=-1.4;a[0].rotation.x=-1.3}}}
 if(P.wg)P.wg.forEach((w,i)=>w.rotation.y=(i?-1:1)*(.3+.6*Math.sin(t*18+ph)))}


/* ── 12/21 히로인 장수 3D(사용자 「부대원과 히로인은 나오게」「전투 중에도 스킬」): 장수가 있는 부대 앞에 그 히로인 SD 모델이 서서 같이 움직인다. 동작은 보스전(sd.js)과 같은 값 */
const HSC=1.9,HSRC={},HB=['hips','spine','chest','neck','head','upper_arm_L','upper_arm_R','lower_arm_L','lower_arm_R','upper_leg_L','upper_leg_R','lower_leg_L','lower_leg_R'],D2R=Math.PI/180,ARM=38,HE=new THREE.Euler();
const KF=(t,ks)=>{if(t<=ks[0][0])return ks[0][1];for(let i=1;i<ks.length;i++)if(t<=ks[i][0]){const a=ks[i-1],b=ks[i],x=(t-a[0])/(b[0]-a[0]||1),s=x*x*(3-2*x);return a[1]+(b[1]-a[1])*s}return ks[ks.length-1][1]};
const HP={idle:t=>{const s=Math.sin(t*TAU);return{root:[0,-.006+.006*Math.cos(t*TAU),0],chest:[2+1.5*s,0,0],head:[-2-s,0,0],upper_arm_L:[4,0,-ARM+2*s],upper_arm_R:[4,0,ARM-2*s]}},
 run:t=>{const p=t*TAU,s=Math.sin(p),c=Math.cos(p);return{root:[0,.025*Math.abs(s),0],spine:[12,0,0],chest:[4,10*s,0],head:[-10,-6*s,0],upper_leg_L:[-46*s,0,0],upper_leg_R:[46*s,0,0],lower_leg_L:[18+40*Math.max(0,c),0,0],lower_leg_R:[18+40*Math.max(0,-c),0,0],upper_arm_L:[44*s,0,-ARM+8],upper_arm_R:[-44*s,0,ARM-8],lower_arm_L:[-60,0,0],lower_arm_R:[-60,0,0]}},
 atk:t=>{const up=KF(t,[[0,0],[.28,1],[.5,0],[1,0]]),h=KF(t,[[0,0],[.28,0],[.5,1],[.75,1],[1,0]]);return{root:[0,0,.07*h],spine:[-6*up+14*h,0,0],chest:[0,-22*up+26*h,0],head:[0,10*up-12*h,0],upper_arm_R:[-150*up-55*h,0,ARM-20*up],lower_arm_R:[-30*up-10*h,0,0],upper_arm_L:[30*h,0,-ARM-10*h],upper_leg_L:[-22*h,0,0],upper_leg_R:[14*h,0,0],lower_leg_R:[16*h,0,0]}},
 ult:t=>{const j=Math.sin(Math.min(1,t/.7)*Math.PI),sp=KF(t,[[0,0],[.15,0],[.6,1],[1,1]]),h=KF(t,[[0,0],[.55,0],[.7,1],[.9,1],[1,0]]);return{root:[0,.32*j,.1*h],rootRot:[0,360*sp,0],spine:[16*h,0,0],upper_arm_R:[-160+110*h,0,ARM-20],lower_arm_R:[-20,0,0],upper_arm_L:[-160+110*h,0,-ARM+20],lower_arm_L:[-20,0,0],upper_leg_L:[-30*j,0,0],lower_leg_L:[50*j,0,0],upper_leg_R:[10*j,0,0],lower_leg_R:[40*j,0,0]}}};
const HBASE={upper_arm_L:[4,0,-ARM],upper_arm_R:[4,0,ARM],lower_arm_L:[-14,0,0],lower_arm_R:[-14,0,0]};
function heroSrc(id){return HSRC[id]||(HSRC[id]=new GLTFLoader().loadAsync('models/'+id+'.glb').then(g=>g.scene).catch(e=>{say('모델 '+id+' '+e.message);return null}))}
function heroMake(V){const L=V.u.ldr;V.heroP=1;heroSrc(L.id).then(src=>{if(!src||!VS.has(V.u.id))return;const X=(src.userData&&src.userData.sd3d_rig)||{},rig=SkeletonUtils.clone(src),B={},add=[];
  rig.traverse(o=>{if(o.isBone)B[o.name]=o;if(o.isSkinnedMesh){const m0=o.material,m=new THREE.MeshToonMaterial({map:m0.map||null,color:m0.map?0xffffff:m0.color,vertexColors:!!o.geometry.attributes.color&&!m0.map,gradientMap:grad});
   if(X.keepmat){m.side=m0.side;m.transparent=m0.transparent;m.alphaTest=m0.alphaTest;m.depthWrite=!m0.transparent;const k=/^nol_(\d)/.exec(o.name);if(k)o.renderOrder=1+ +k[1]}o.material=m;o.frustumCulled=false;add.push([o,/^nol_/.test(o.name)?null:new THREE.SkinnedMesh(o.geometry,OL)])}});
  add.forEach(([o,ol])=>{if(!ol)return;ol.frustumCulled=false;o.parent.add(ol);ol.position.copy(o.position);ol.quaternion.copy(o.quaternion);ol.scale.copy(o.scale);ol.bind(o.skeleton,o.bindMatrix)});
  /* 파손 단계: 메쉬 이름 끝 _st012 = 그 단계에서만(0 멀쩡 1 장비 파손 2 옷 찢김). 히로인 체력으로 고른다 */
  const SG=add.map(([o,ol])=>{const k=/_st(\d+)$/.exec(o.name);return k?[o,ol,k[1]]:null}).filter(Boolean),setStage=s=>SG.forEach(([o,ol,k])=>{o.visible=k.includes(String(s));if(ol)ol.visible=o.visible});setStage(0);
  const bb=new THREE.Box3().setFromObject(src),h=(bb.max.y-bb.min.y)||1.5,g=new THREE.Group();rig.scale.setScalar(1.05/h);g.add(rig);g.scale.setScalar(HSC);
  const sh=new THREE.Mesh(G.shadow,new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.006;sh.scale.setScalar(1.8);g.add(sh);
  const ring=new THREE.Mesh(G.rimg,new THREE.MeshBasicMaterial({color:V.u.side?0xff8a70:0xffe08a,transparent:true,opacity:.9,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.01;ring.scale.setScalar(.2);g.add(ring);
  V.g.add(g);V.hero={g,B,rig,sk:0,ph:Math.random(),ring,setStage,stg:0}})}
function heroStep(V,mode,dt,t){const H=V.hero,u=V.u;if(!H)return;
 if(u.ldr&&u.ldr.st==='capt'){const C=VS.get(u.ldr.by);if(C&&RTB.alive(C.u)){if(H.g.parent!==C.g){C.g.add(H.g);H.setStage(2);H.stg=2}H.g.visible=true;const R=RTB.rad(C.u)/100;H.g.position.set(-Math.sin(C.yaw)*R*1.1,0,-Math.cos(C.yaw)*R*1.1);H.g.rotation.y=C.yaw+Math.PI;H.ring.visible=false;
  const f=1,P=Object.assign({},HBASE,{rootRot:[-82,0,0],root:[0,.15,-.05],head:[-10,14,0],upper_arm_L:[-150,0,-20],upper_arm_R:[-150,0,20],upper_leg_L:[-8,0,10],upper_leg_R:[-8,0,-10],lower_leg_L:[24,0,0]});/* 두 팔 잡힌 채 누워 끌려감 */
  for(const k of HB){const b=H.B[k];if(!b)continue;const v=P[k]||[0,0,0];HE.set(v[0]*D2R,v[1]*D2R,v[2]*D2R,'XYZ');b.quaternion.setFromEuler(HE)}const rt=H.B.root;if(rt){const r=P.rootRot;HE.set(r[0]*D2R,r[1]*D2R,r[2]*D2R,'XYZ');rt.quaternion.setFromEuler(HE);rt.position.set(...P.root)}return}H.g.visible=false;return}
 const ok=u.ldr&&u.ldr.st==='ok'&&RTB.alive(u);H.g.visible=ok;if(!ok)return;
 const R=RTB.rad(u)/100;H.g.position.set(Math.sin(V.yaw)*R*.95,0,Math.cos(V.yaw)*R*.95);H.g.rotation.y=V.yaw;
 let P;if(H.sk>0){H.sk-=dt;P=HP.ult(Math.min(1,1-H.sk/.9))}else if(mode===1||mode===3)P=HP.run((t/.44+H.ph)%1);else if(mode===2)P=HP.atk((t/.75+H.ph)%1);else P=HP.idle((t/1.6+H.ph)%1);
 P=Object.assign({},HBASE,P);for(const k of HB){const b=H.B[k];if(!b)continue;const v=P[k]||[0,0,0];HE.set(v[0]*D2R,v[1]*D2R,v[2]*D2R,'XYZ');b.quaternion.setFromEuler(HE)}
 const rt=H.B.root;if(rt){const r=P.rootRot||[0,0,0];HE.set(r[0]*D2R,r[1]*D2R,r[2]*D2R,'XYZ');rt.quaternion.setFromEuler(HE);const ro=P.root||[0,0,0];rt.position.set(ro[0],ro[1],ro[2])}
 {const hp=u.ldr.hp==null?1:u.ldr.hp,s=hp>.6?0:hp>.3?1:2;if(s!==H.stg){H.stg=s;H.setStage(s);if(s){const [x,z]=ex(u.x,u.y);sparks(x,.5,z,14,0xe0e6f0,1.1);num(x,1.1,z,s===1?u.ldr.nm+' · 장비 파손':u.ldr.nm+' · 옷이 찢긴다','say')}}}
 const g=u.ldr.g||0;H.ring.material.opacity=g>=100?.6+.4*Math.sin(t*10):.5;H.ring.scale.setScalar(g>=100?.24:.2)}
/* 奥義: 배너 + CG(UL1_skill → _battle) + 장수 필살 동작 + 대상에 큰 탄 → 폭발 */
const ULB=document.createElement('div');ULB.id='tulb';document.body.appendChild(ULB);let ulbT=0;
/* 12/21 땅 갈라짐(사용자「스킬 쓰면 땅 갈라지는 것도」): 중심에서 들쭉날쭉한 금 7~9갈래 + 틈 속 스킬 색 빛 + 그을린 자국. 퍼지며 생겼다가 서서히 사라짐 */
function mkCrack(col,s){const g=new THREE.Group(),PG=mkCrack.G||(mkCrack.G=new THREE.PlaneGeometry(1,1)),D=new THREE.Color(0x0e0906),C=new THREE.Color(col);
 const seg=(x1,z1,x2,z2,w,y,c,add,op)=>{const m=new THREE.Mesh(PG,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:op,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));const L=Math.hypot(x2-x1,z2-z1);m.scale.set(L+w*.6,w,1);m.rotation.x=-Math.PI/2;m.rotation.z=-Math.atan2(z2-z1,x2-x1);m.position.set((x1+x2)/2,y,(z1+z2)/2);m.userData.op=op;g.add(m)};
 const sc=new THREE.Mesh(new THREE.CircleGeometry(.7*s,20),new THREE.MeshBasicMaterial({color:0x140c08,transparent:true,opacity:.6,depthWrite:false}));sc.rotation.x=-Math.PI/2;sc.position.y=.012;sc.userData.op=.6;g.add(sc);
 const n=7+Math.floor(Math.random()*3);for(let i=0;i<n;i++){let a=i/n*Math.PI*2+Math.random()*.5,x=0,z=0,w=.2*s;const k=3+Math.floor(Math.random()*2),len=(.38+Math.random()*.42)*s;
  for(let j=0;j<k;j++){a+=(Math.random()-.5)*.9;const l=len/k,nx=x+Math.cos(a)*l,nz=z+Math.sin(a)*l;seg(x,z,nx,nz,w,.015,D,0,.95);seg(x,z,nx,nz,w*.22,.02,C,1,.55);
   if(j>0&&Math.random()<.45){const b=a+(Math.random()<.5?1:-1)*(.6+Math.random()*.5),bl=l*.7;seg(nx,nz,nx+Math.cos(b)*bl,nz+Math.sin(b)*bl,w*.6,.015,D,0,.9)}x=nx;z=nz;w*=.72}}
 return g}
function skillFx(e){const V=VS.get(e.f),T=VS.get(e.to);if(!V||!V.u.ldr)return;const L=V.u.ldr,KT=KIT[L.id]||[],nm=L.nm,sk=KT[4]||'필살기',col=KT[5]||0xffd98a;
 if(V.hero)V.hero.sk=.9;const [x1,z1]=ex(V.u.x,V.u.y),[x2,z2]=ex(e.x,e.y);
 const o=new THREE.Mesh(ORB,new THREE.MeshBasicMaterial({color:col}));o.scale.setScalar(2.6);FXQ.push({o,t:-.35,d:.5,a:[x1,.6,z1],b:[x2,.1,z2],big:1,col});
 if(e.heal){VS.forEach(W2=>{const u=W2.u;if(u.side!==V.u.side||!RTB.alive(u)||Math.hypot(u.x-V.u.x,u.y-V.u.y)>=260)return;const [tx,tz]=ex(u.x,u.y);ringFx(tx,tz,1.6,col,.8);sparks(tx,.2,tz,18,col,1.4)});num(x1,1.2,z1,`+${e.n}`,'big heal')}/* 12/21 회복 장수: 주변 아군 부대마다 고리 + 회복 숫자 */
 else setTimeout(()=>{if(T){const [tx,tz]=ex(T.u.x,T.u.y);{const cr=mkCrack(col,3.2);cr.position.set(tx,0,tz);cr.visible=false;FXQ.push({o:cr,t:0,d:2.6,k:'crack'})}ringFx(tx,tz,1.8,col,.7);sparks(tx,.2,tz,24,col,1.8);num(tx,1,tz,`-${e.n}`,'big')}shk=Math.max(shk,.35)},FZ?0:900);
 ULB.className='on'+(V.u.side?' foe':'');ULB.innerHTML=`<img src="../cg/${L.id}/x_portrait.webp" alt=""><div><small>${nm}</small><b>${sk}</b></div>`;ulbT=1.8;
 cgShow([...((L.hp==null?1:L.hp)<=.6?[`../cg/${L.id}/UL2_torn.webp`]:[]),`../cg/${L.id}/UL1_skill.webp`,`../cg/x_battle/${L.id}.webp`],nm,sk,'skill',2.6,'sk'+L.id)}
/* ── 부대 ── */
/* 12/18 본편 전쟁 탭에서 넘겨받기（army・ld・food・det・dnm・ret）。없으면 시험용 DEMO */
const ARMY=(q.get('army')||'').split(',').filter(Boolean).map(s=>{const[k,n,qq]=s.split(':');return{k,n:+n,q:+qq||1}}).filter(o=>RTB.KIND[o.k]&&o.n>0),FOEQ=(q.get('foe')||'').split(',').filter(Boolean).map(s=>{const[k,n]=s.split(':');return{k,n:+n}}).filter(o=>RTB.KIND[o.k]&&o.n>0),REAL=!!q.get('real'),LDQ=(q.get('ld')||'').split('|').map(s=>s?s.split('~'):null);
const FOEX=+(q.get('foex')||1.2),own0=ARMY.length?ARMY:RTB.DEMO.own.map(o=>({...o})),SC=q.get('sc')||'B',LDR=ARMY.length?LDQ.map((x,i)=>x&&x[0]?[x[0],decodeURIComponent(x[1]||x[0]),i]:null).filter(Boolean):[['sakura','사쿠라',1],['hina','히나',2],['nana','나나',0]],FOOD0=q.get('food')!=null?+q.get('food'):3,FLDR=[['sena','세나',0],['saint','성녀',1],['priest','사제',2]];
/* 12/21 사용자 「기본은 자동전투고 조작도 가능하게」「중간에 비상식량 먹이는 거 가능하게」: AUTO(기본 켬)=배치 후 5초 뒤 저절로 개전, 부대는 알아서 싸우고 누르면 그때만 명령. AUTO 끔=명령 없는 우리 부대는 제자리 버티기. 비상식량 단추는 늘 아래에 — 고른 부대에 바로, 안 골랐으면 먹일 부대를 누른다 */
let AUTO=q.get('auto')!=='0',autoT=5,feedMode=false,pickMode=null;/* pickMode: food·shield·decoy = 다음에 누르는 곳에 쓴다 */
let st=null,VS=new Map();if(q.get('dbg'))window.__VS=()=>VS;window.__SK=e=>skillFx(e);window.__ST=()=>st;let phase='dep',form=q.get('form')||'line',spd=1,paused=false,sel=null,FX=[],seenFx=new WeakSet(),evI=0,endT=0,res=null;
const NM=k=>RTB.KIND[k].nm||{gob:'고블린 보병',orc:'오크 중보병',liz:'리자드맨',dog:'마견',hrs:'마물 말',trl:'트롤',hpy:'하피',gun:'고블린 총병',nga:'나가',bug:'벌레 떼',wlf:'늑대',can:'대포',min:'미노타우로스'}[k]||k;
const PER=20,MAXF=6,/* 12/21 위에서 볼 때 머리 더미 대신 또렷한 몇 명 */figN=u=>u.st==='dead'||u.st==='gone'?0:Math.max(1,Math.min(MAXF,Math.ceil(u.n/PER)));
const ov=$('#ov');
function newBattle(){VS.forEach(V=>{scene.remove(V.g);V.ub.remove()});VS.clear();FX.forEach(f=>scene.remove(f.o));FX=[];ov.querySelectorAll('.num').forEach(e=>e.remove());
 const own=own0.map(o=>({...o})),foe=FOEQ.length?FOEQ.map(o=>({...o})):RTB.DEMO.foe[SC].L.map(o=>({...o}));LDR.forEach(([id,nm,i])=>{if(own[i])own[i].ldr={id,nm}});/* 12/18 確：적 AI 부대에는 영웅·비상식량 버프가 없다. 대신 수가 많다(×1.2 — 버프 없이는 지고 히로인·비상식량을 쓰면 이기는 선, A·B·C 모두 확인) */if(ARMY.length&&!FOEQ.length){const so=own.reduce((a,o)=>a+o.n,0),sf=foe.reduce((a,o)=>a+o.n,0),m=so/Math.max(1,sf);foe.forEach(o=>o.n=Math.max(4,Math.round(o.n*m)))}if(!FOEQ.length)foe.forEach(o=>o.n=Math.round(o.n*FOEX));if(!ARMY.length&&own[6])own[6].hero=1;
 st=RTB.make({W:TW,H:TH,own,foe,terr:TERR0(),form,feed:FOOD0});phase='dep';autoT=5;feedMode=false;pickMode=null;DECO.forEach(d=>scene.remove(d.o));DECO.length=0;sel=null;evI=0;endT=0;res=null;$('#res').className='';$('#dep').className='on';$('#sel').className='';syncAll(0);camFit(1)}
function unitView(u){const g=new THREE.Group();scene.add(g);const ring=new THREE.Mesh(G.ring,new THREE.MeshBasicMaterial({color:u.side?0xff7a66:0xf5e2ab,transparent:true,opacity:.0,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.rotation.z=Math.PI/6;ring.position.y=.012;g.add(ring);const rim=new THREE.Mesh(G.rimg,new THREE.MeshBasicMaterial({color:u.side?0xd8443a:0xe8b84a,transparent:true,opacity:.9,depthWrite:false}));rim.position.z=.001;ring.add(rim);
 const ub=document.createElement('div');ub.className='ub'+(u.side?' foe':'');ov.appendChild(ub);const V={u,g,ring,ub,F:[],dying:[],px:u.x,py:u.y,mv:0,yaw:u.side?-Math.PI/2:Math.PI/2,ph:Math.random()*9};VS.set(u.id,V);return V}
function slots(n,k){const L=[],sp=1.3*FS*(LOOK[k]&&LOOK[k].sc||1)*.17*((LOOK[k]&&LOOK[k].mt)||(LOOK[k]&&LOOK[k].quad)?1.35:1),cols=Math.ceil(Math.sqrt(n*1.4));for(let i=0;i<n;i++){const r=Math.floor(i/cols),c=i%cols,rowN=Math.min(cols,n-r*cols);L.push([(c-(rowN-1)/2)*sp,(r-(Math.ceil(n/cols)-1)/2)*sp*.95])}return L}
function syncUnit(V,dt,t){const u=V.u,[x,z]=ex(u.x,u.y);const dx=u.x-V.px,dy=u.y-V.py;V.mv=Math.hypot(dx,dy)/Math.max(dt,1e-3);V.px=u.x;V.py=u.y;
 V.g.position.set(x,0,z);let a=Math.PI/2-u.fa,d=a-V.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));V.yaw+=d*Math.min(1,dt*6);
 if(u.ldr&&!V.heroP)heroMake(V);const want=figN(u);while(V.F.length<want){const P=fig(u.k,u.side);V.g.add(P.g);V.F.push(P)}
 while(V.F.length>want){const P=V.F.pop();P.dieT=0;V.dying.push(P)}
 const sl=slots(V.F.length,u.k),cy=Math.cos(V.yaw),sy=Math.sin(V.yaw),near=u.st!=='rout'&&st.U.some(e=>e.side!==u.side&&RTB.active(e)&&RTB.dist(u,e)<RTB.rad(u)+RTB.rad(e)+(RTB.KIND[u.k].rng||8)),mode=u.st==='rout'?3:near&&phase==='run'?2:V.mv>4&&phase==='run'?1:0;
 V.F.forEach((P,i)=>{const [ox,oz]=sl[i],jx=Math.sin(i*7.3)*.02,jz=Math.cos(i*3.1)*.02;P.g.position.set(ox*cy+oz*sy+jx,0,-ox*sy+oz*cy+jz);P.g.rotation.y=V.yaw;pose(P,mode,t,V.ph+i*.9)});
 heroStep(V,mode,dt,t);
 V.dying=V.dying.filter(P=>{P.dieT+=dt;P.r.rotation.x=-Math.min(1.5,P.dieT*5);P.g.position.y=-Math.max(0,P.dieT-.6)*.3;if(P.dieT>1.4&&!FZ){V.g.remove(P.g);return false}return true});
 /* 12/21 연출: 근접 충돌 불꽃, 돌격 충격(먼지 고리·흔들림·글자), 창병 저지, 빠른 부대 흙먼지 */if(phase==='run'&&!paused){const fw=[Math.sin(V.yaw),Math.cos(V.yaw)],Rr=RTB.rad(u)/100,K0=RTB.KIND[u.k]||{};
  if(mode===2&&!(K0.rng>30)){V.sp=(V.sp||0)-dt;if(V.sp<=0){V.sp=.25+Math.random()*.45;sparks(x+fw[0]*Rr*1.05+(Math.random()-.5)*Rr,.18,z+fw[1]*Rr*1.05+(Math.random()-.5)*Rr*.6,6,0xffe08a,.9)}}
  if((u.chT||0)>(V.chP||0)+.5){ringFx(x+fw[0]*Rr,z+fw[1]*Rr,1.3,0xf0d8a0,.6);for(let i=0;i<8;i++)dust(x+fw[0]*Rr+(Math.random()-.5)*Rr,z+fw[1]*Rr+(Math.random()-.5)*Rr,1.4);sparks(x+fw[0]*Rr,.2,z+fw[1]*Rr,16,0xfff0b0,1.5);shk=Math.max(shk,.28);num(x,.9,z,'돌격!','say')}V.chP=u.chT||0;
  if((u.brT||0)>(V.brP||0)+.5){sparks(x+fw[0]*Rr,.2,z+fw[1]*Rr,14,0xc0e0ff,1.2);num(x,.9,z,'저지!','say')}V.brP=u.brT||0;
  if(V.mv>40&&(u.cls==='cv'||u.cls==='bs'||u.cls==='gt')){V.ds=(V.ds||0)-dt;if(V.ds<=0){V.ds=.07;dust(x-fw[0]*Rr*.8,z-fw[1]*Rr*.8,.8+Rr)}}}
 if((u.shT>0)!==!!V.shOn){V.shOn=u.shT>0;V.F.forEach(P=>{if(V.shOn&&!P.hs&&P.arms){const h=new THREE.Group(),b=M(G.body,0xf3d2b8,0,-.02,.0),hd=M(G.head,0xf3d2b8,0,.13,0);hd.add(M(G.hair,[0x2a2428,0x8a5638,0xd8c890][Math.floor(Math.random()*3)],0,.012,-.008));for(const m of[1,-1]){const l=M(G.leg,0xf3d2b8,.03*m,-.14,.02);h.add(l)}h.add(b,hd);h.scale.setScalar(.8);h.position.set(-.02,0,.16);P.up0=P.up0||P.r;P.r.add(h);P.hs=h;h.position.y=.22}else if(!V.shOn&&P.hs){P.r.remove(P.hs);P.hs=null}})}
 const R=RTB.rad(u)/100;V.ring.scale.setScalar(R*1.25);V.ring.material.opacity=sel===u.id?.6:.42;V.ring.material.color.set(sel===u.id?0xffffff:u.side?0xb8302a:0xd8a838);V.ring.children[0].material.color.set(sel===u.id?0xffffff:u.side?0xd8443a:0xe8b84a);
 if(!RTB.alive(u)&&!V.dying.length)V.g.visible=false}
function P2(x,y,z){const v=new THREE.Vector3(x,y,z).project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight,v.z<1]}
function badges(){VS.forEach(V=>{const u=V.u,[x,z]=ex(u.x,u.y),p=P2(x,.55*FS*((LOOK[u.k]||{}).sc||1)+.1,z);if(!RTB.alive(u)||!p[2]){V.ub.style.display='none';return}V.ub.style.display='';V.ub.style.left=p[0]+'px';V.ub.style.top=p[1]+'px';
  const L=u.ldr&&u.ldr.st==='ok'?`<span class="hr${(u.ldr.g||0)>=100?' full':''}"><img src="../cg/${u.ldr.id}/x_portrait.webp" alt=""><i class="hp" style="width:${Math.round((u.ldr.hp==null?1:u.ldr.hp)*100)}%"></i><i class="sg" style="width:${Math.round(u.ldr.g||0)}%"></i></span>`:'',mor=Math.max(0,Math.min(1,u.mor/u.mor0));
  V.ub.className='ub'+(u.side?' foe':'')+(sel===u.id?' sel':'')+(u.st==='rout'?' rout':'');const h=`${L}<i class="g">${RTB.GLY[u.cls]}</i>${u.n}${u.fedT>0?'<span class="fd">▲</span>':''}<span class="m"><i style="width:${mor*100}%"></i></span>`;if(V.ub._h!==h){V.ub.innerHTML=h;V.ub._h=h}})}
function syncAll(dt){const t=st.t+performance.now()/1000*(phase==='run'?0:1);st.U.forEach(u=>{const V=VS.get(u.id)||unitView(u);syncUnit(V,dt,phase==='run'?st.t:performance.now()/1000)});badges();tot()}
function tot(){const s=k=>st.U.filter(u=>u.side===k&&RTB.alive(u)).reduce((a,u)=>a+u.n,0);$('#tot .own').textContent=s(0);$('#tot .foe').textContent=s(1)}

/* ── 효과: 화살·마법·회복 ── */
const ARW=new THREE.BoxGeometry(.01,.01,.16),ORB=new THREE.SphereGeometry(.05,8,6);
function spawnFx(){for(const f of st.fx){if(seenFx.has(f))continue;seenFx.add(f);if(st.t-f.t>.5||f.x1==null)continue;const [x1,z1]=ex(f.x1,f.y1),[x2,z2]=ex(f.x2,f.y2);
  if(f.big){const o=new THREE.Mesh(ORB,new THREE.MeshBasicMaterial({color:f.side?0xb8a0ff:0xffd98a}));o.scale.setScalar(1.6);scene.add(o);FX.push({o,t:0,d:.45,a:[x1,.35,z1],b:[x2,.1,z2],big:1,col:f.side?0xb8a0ff:0xffc060});continue}
  /* 12/21 화살은 한 발 대신 일제 사격(4발, 조금씩 흩어지고 시차) */for(let i=0;i<4;i++){const o=new THREE.Mesh(ARW,new THREE.MeshBasicMaterial({color:0x2a2018}));o.visible=false;scene.add(o);FX.push({o,t:-i*.07,d:.42,a:[x1+(Math.random()-.5)*.2,.3,z1+(Math.random()-.5)*.2],b:[x2+(Math.random()-.5)*.35,.05,z2+(Math.random()-.5)*.3]})}}}
const SPK=new THREE.OctahedronGeometry(.022),RNG=new THREE.RingGeometry(.8,1,32),DST=new THREE.SphereGeometry(.07,8,6),FXQ=[];let shk=0;
function sparks(x,y,z,n,col,sp){for(let i=0;i<n;i++){const o=new THREE.Mesh(SPK,new THREE.MeshBasicMaterial({color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));o.position.set(x,y,z);const a=Math.random()*TAU,v=sp*(.5+Math.random());FXQ.push({o,t:0,d:.3+Math.random()*.25,k:'spk',v:[Math.cos(a)*v,sp*(.6+Math.random()),Math.sin(a)*v]})}}
function ringFx(x,z,r,col,d=.5){const o=new THREE.Mesh(RNG,new THREE.MeshBasicMaterial({color:col,transparent:true,depthWrite:false,side:THREE.DoubleSide}));o.rotation.x=-Math.PI/2;o.position.set(x,.03,z);FXQ.push({o,t:0,d,k:'ring',r})}
function dust(x,z,s=1){const o=new THREE.Mesh(DST,new THREE.MeshLambertMaterial({color:0xb8a27a,transparent:true,opacity:.55,depthWrite:false}));o.position.set(x+(Math.random()-.5)*.1,.05,z+(Math.random()-.5)*.1);o.scale.setScalar(s);FXQ.push({o,t:0,d:.7,k:'dust',s})}

function stepFx(dt){FXQ.forEach(f=>scene.add(f.o));FX.push(...FXQ.splice(0));shk=Math.max(0,shk-dt);FX=FX.filter(f=>{f.t+=dt;if(f.t<0)return true;f.o.visible=true;const p=Math.min(1,f.t/f.d);if(f.k==='heal'){f.o.position.y+=dt*.6;f.o.material.opacity=1-p}else if(f.k==='spk'){f.v[1]-=dt*3;f.o.position.x+=f.v[0]*dt;f.o.position.y=Math.max(.02,f.o.position.y+f.v[1]*dt);f.o.position.z+=f.v[2]*dt;f.o.material.opacity=1-p}else if(f.k==='crack'){f.o.scale.setScalar(.25+.75*Math.min(1,p/.12));const q=p<.6?1:1-(p-.6)/.4;f.o.children.forEach(c=>c.material.opacity=c.userData.op*q)}else if(f.k==='ring'){f.o.scale.setScalar(.1+f.r*p);f.o.material.opacity=.85*(1-p)}else if(f.k==='dust'){f.o.scale.setScalar(f.s*(1+p*1.6));f.o.position.y+=dt*.12;f.o.material.opacity=.55*(1-p)}else{const x=f.a[0]+(f.b[0]-f.a[0])*p,z=f.a[2]+(f.b[2]-f.a[2])*p,y=f.a[1]+(f.b[1]-f.a[1])*p+Math.sin(p*Math.PI)*.5;f.o.lookAt(x,y,z);f.o.position.set(x,y,z)}
  if(f.t>=f.d&&f.big&&!f.done){f.done=1;const [x,,z]=f.b;ringFx(x,z,.9,f.col,.5);sparks(x,.1,z,12,f.col,1.2);shk=Math.max(shk,.12)}/* 마법 폭발 */
  if(f.t>=f.d&&!FZ){scene.remove(f.o);return false}return true})}
function num(x,y,z,txt,cls){const e=document.createElement('span');e.className='num '+cls;e.textContent=txt;const p=P2(x,y,z);e.style.left=p[0]+'px';e.style.top=p[1]+'px';ov.appendChild(e);if(!FZ)setTimeout(()=>e.remove(),900)}
const HG=new THREE.OctahedronGeometry(.03);
function healFx(u){const [x,z]=ex(u.x,u.y);for(let i=0;i<14;i++){const o=new THREE.Mesh(HG,new THREE.MeshBasicMaterial({color:0x9ff0b0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));o.position.set(x+(Math.random()-.5)*.6,.05+Math.random()*.3,z+(Math.random()-.5)*.5);scene.add(o);FX.push({o,t:0,d:.9,k:'heal'})}
 num(x,.8,z,`+${u.healN||0} · 공격↑`,'heal big')}

/* ── 배경 CG: 전체를 채우지 않는 패널. 동시에 여러 건이면 자리(왼·오른·가운데)를 나눠 쓰고, 넘치면 가장 오래된 것을 바꾼다 ── */
const CGS=$('#cgs'),CGP=[0,1,2].map(s=>{const p=document.createElement('div');p.className='cgp s'+s;p.innerHTML='<img alt="">';CGS.appendChild(p);const l=document.createElement('div');l.className='cgl s'+s;l.innerHTML='<b></b><em></em>';document.body.appendChild(l);return{p,l,until:0,t0:0,key:''}});
let clk=0;const cgOnN=()=>CGP.filter(x=>x.until>clk).length;
function cgShow(src,nm,t,kind,dur=2.8,key=''){let s=CGP.find(x=>key&&x.key===key&&x.until>clk)||CGP.find(x=>x.until<=clk)||CGP.reduce((a,b)=>a.t0<b.t0?a:b);
 const im=s.p.querySelector('img'),L=Array.isArray(src)?src.slice():[src];im.onerror=()=>{if(L.length)im.src=L.shift();else s.until=0};im.src=L.shift();s.l.querySelector('b').textContent=nm;s.l.querySelector('em').textContent=t;s.l.className='cgl on '+kind+' s'+CGP.indexOf(s);s.p.className='cgp on s'+CGP.indexOf(s);s.until=clk+dur;s.t0=clk;s.key=key}
function cgTick(dt){clk+=dt;CGP.forEach((x,i)=>{if(x.until<=clk&&x.p.className.includes(' on')&&!FZ){x.p.className='cgp s'+i;x.l.className='cgl s'+i}})}
/* 비상식량 = 오나홀로 가공된 히로인. 먹이면 그 부대 마물에게 쓰이는 CG(G1x_<마물>) — 12/18 확 */
const FOOD=['generic','generic_b','generic_m3','generic_s3','misaki','koharu','sling','sniper','shizuku','onmyo'],FOODNM={generic:'범용 히로인',generic_b:'범용 히로인',generic_m3:'범용 히로인',generic_s3:'범용 히로인',misaki:'미사키',koharu:'코하루',sling:'슬링',sniper:'스나이퍼',shizuku:'시즈쿠',onmyo:'음양사'};let foodI=0;
function feedCG(u){const id=FOOD[foodI++%FOOD.length],m={gob:'goblin',orc:'orc',trl:'orc',min:'minotaur'}[u.k]||'goblin';cgShow(`../cg/${id}/G1x_${m}.webp`,FOODNM[id]||id,`비상식량 · ${NM(u.k)}에게 먹힌다`,'feed',3.2)}
function events(){for(;evI<st.ev.length;evI++){const e=st.ev[evI];if(e.k==='capt'){const c=e.cap;if(c.side===0){cgShow([`../cg/${c.id}/GR1_hum.webp`,`../cg/${c.id}/KD0f_kneel.webp`,`../cg/${c.id}/BT3_down.webp`],c.nm,'부대 전멸 · 포로로 끌려간다 · 보스전에 못 나간다','capt',3.4,c.id);shk=Math.max(shk,.25)}/* 12/21 포로 CG: GR1_hum → KD0f_kneel(감옥에 꿇린 포로) → BT3(쓰러짐). 초상은 포로 사진이 아니라 안 씀(사용자) */else cgShow(`../cg/${c.id}/x_portrait.webp`,c.nm,'포획','capt',2.4,c.id)}
  else if(e.k==='skill')skillFx(e);
  else if(e.k==='resc'){const [x,z]=ex(e.x,e.y);num(x,.9,z,'구출 '+e.cap.nm,'say')}}}
/* ── 카메라 ── */
const camT=new THREE.Vector3(W/2,0,D/2),camG=new THREE.Vector3(W/2,0,D/2);let camD=12,camFull=12,zoom=1,zoomG=1,userT=0,camDir=new THREE.Vector3(0,.94,.34).normalize();
function camFit(snap){const w=innerWidth,h=innerHeight,port=w<h*.8;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=port?40:30;cam.updateProjectionMatrix();
 camDir=(port?new THREE.Vector3(-.34,.94,0):new THREE.Vector3(0,.94,.34)).normalize();const T=new THREE.Vector3(W/2,0,D/2),pts=[];for(const x of[0,W])for(const z of[0,D])pts.push(new THREE.Vector3(x,0,z));
 let lo=3,hi=90;for(let i=0;i<18;i++){const m=(lo+hi)/2;cam.position.copy(T).addScaledVector(camDir,m);cam.lookAt(T);cam.updateMatrixWorld();if(pts.every(p=>{const v=p.clone().project(cam);return Math.abs(v.x)<.97&&v.y<.82&&v.y>(port?-.62:-.74)}))hi=m;else lo=m}
 camFull=hi;if(snap){camAuto();camT.copy(camG);zoom=zoomG}camApply()}
/* 따라가기: 살아 있는 부대 전체를 감싸게(배치 때는 우리 진영 쪽). 손으로 움직이면 4초 동안 멈춘다. 두 번 누르면 다시 따라가기 */
function camAuto(){if(!st)return;const L=st.U.filter(u=>RTB.alive(u)&&u.st!=='gone'&&(phase!=='dep'||u.side===0||u.x<TW*.62));if(!L.length)return;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const u of L){x0=Math.min(x0,u.x);x1=Math.max(x1,u.x);y0=Math.min(y0,u.y);y1=Math.max(y1,u.y)}
 const [cx,cz]=ex((x0+x1)/2,(y0+y1)/2);camG.set(cx,0,cz);zoomG=Math.max(.42,Math.min(1,Math.max((x1-x0+260)/TW,(y1-y0+260)/TH*1.15)))}
function camClamp(){const hw=W*zoom*.5,hd=D*zoom*.5;camT.x=Math.max(Math.min(hw,W/2),Math.min(W-Math.min(hw,W/2),camT.x));camT.z=Math.max(Math.min(hd,D/2),Math.min(D-Math.min(hd,D/2),camT.z))}
function camApply(){const port=innerWidth<innerHeight*.8,k=Math.max(0,Math.min(1,(1-zoom)/.65));camDir=(port?new THREE.Vector3(-(.34+.32*k),.94-.2*k,0):new THREE.Vector3(0,.94-.2*k,.34+.32*k)).normalize();camD=camFull*zoom;camClamp();cam.position.copy(camT).addScaledVector(camDir,camD);cam.lookAt(camT);cam.updateMatrixWorld()}
function camStep(dt){userT=Math.max(0,userT-dt);if(userT<=0){camAuto();const k=FZ?1:Math.min(1,dt*1.6);camT.lerp(camG,k);zoom+=(zoomG-zoom)*k}camApply()}
{let drag=null,moved=0;const P=new Map();
 canvas.addEventListener('pointerdown',e=>{P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1){drag=[e.clientX,e.clientY];moved=0}});
 addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const prev=P.get(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);
  if(P.size===2){const [a,b]=[...P.values()],[pa]=[...P.values()].filter((_,i)=>0);const d1=Math.hypot(a[0]-b[0],a[1]-b[1]),o=[...P.entries()].find(([k])=>k!==e.pointerId)[1],d0=Math.hypot(prev[0]-o[0],prev[1]-o[1]);if(d0>0){zoom=Math.max(.3,Math.min(1.05,zoom*d0/d1));userT=4;moved=99}return}
  if(!drag)return;const dx=e.clientX-prev[0],dy=e.clientY-prev[1];moved+=Math.abs(dx)+Math.abs(dy);if(moved<6)return;const k=camD*Math.tan(cam.fov*Math.PI/360)*2/innerHeight;
  if(camDir.x){camT.z-=dx*k;camT.x+=dy*k*1.06}else{camT.x-=dx*k;camT.z-=dy*k*1.06}userT=4});
 addEventListener('pointerup',e=>{P.delete(e.pointerId);if(!P.size)drag=null});addEventListener('pointercancel',e=>{P.delete(e.pointerId);if(!P.size)drag=null});
 canvas.addEventListener('click',e=>{if(moved>=6){e.stopImmediatePropagation();moved=0}},true);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.3,Math.min(1.05,zoom*(e.deltaY>0?1.12:.89)));userT=4},{passive:false});
 canvas.addEventListener('dblclick',()=>{userT=0})}
addEventListener('resize',()=>camFit(1));

/* ── 누르기: 우리 부대 선택 → 땅=이동 / 적=공격. 아래 칸: 쪼개기·비상식량·버티기 ── */
const ray=new THREE.Raycaster(),pl=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function pick(e){const r=canvas.getBoundingClientRect(),m=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(m,cam);const p=new THREE.Vector3();if(!ray.ray.intersectPlane(pl,p))return null;return{x:p.x*100,y:p.z*100/SY}}
function unitAt(p,side){let b=null,bd=1e9;for(const u of st.U){if(!RTB.alive(u)||(side!=null&&u.side!==side))continue;const d=RTB.dist(u,p)-RTB.rad(u)-14;if(d<bd&&d<20){bd=d;b=u}}return b}
canvas.addEventListener('click',e=>{if(!st||st.over)return;const p=pick(e);if(!p)return;const mine=unitAt(p,0),en=unitAt(p,1);
 if(pickMode&&phase==='run'){const m=pickMode;pickMode=null;if(m==='food'&&mine)doFeed(mine);else if(m==='shield'&&mine)doShield(mine);else if(m==='decoy')doDecoy(p);foodDraw();return}
 if(!mine&&!en&&(phase==='dep'&&sel==null||phase==='run'&&sel==null))tInfo(p,e);
 if(phase==='dep'){autoT=-1;if(mine){sel=sel===mine.id?null:mine.id}else if(sel!=null){const u=st.U.find(x=>x.id===sel);if(u&&p.x<TW*.38){u.x=p.x;u.y=Math.max(20,Math.min(TH-20,p.y))}}selDraw();return}
 if(mine&&(sel==null||!en)){sel=mine.id;selDraw();return}if(sel!=null){const u=st.U.find(x=>x.id===sel);if(u&&RTB.active(u)){RTB.order(st,u.id,en?{t:en.id}:{x:p.x,y:p.y})}}});
function tNames(u){const k=RTB.terrHere(st.terr,u.x,u.y);return k.length?' · <span style="color:#cfe8a8">'+k.map(t=>RTB.TERR[t].nm).join('·')+'</span>':''}
let tiT=0;function tInfo(p,e){const k=RTB.terrHere(st.terr,p.x,p.y),box=$('#tinfo');if(!box)return;box.innerHTML=k.length?k.map(t=>`<b>${RTB.TERR[t].nm}</b> ${RTB.TERR[t].note}`).join('<br>'):'<b>평지</b> 효과 없음';box.style.left=e.clientX+'px';box.style.top=e.clientY+'px';box.className='on';clearTimeout(tiT);tiT=setTimeout(()=>box.className='',2600)}
function selDraw(){const u=sel!=null&&st.U.find(x=>x.id===sel),box=$('#sel');if(!u||!RTB.alive(u)){box.className='';sel=null;return}
 box.className='on';box.innerHTML=`<div class="nm">${NM(u.k)} ${u.n}${u.ldr&&u.ldr.st==='ok'?` · <span style="color:#f5e2ab">장수 ${u.ldr.nm}</span>`:''}<small>${RTB.CLS[u.cls]}${u.spl?' · 쪼갠 부대':''}${u.fedT>0?' · 먹음(공격↑)':''}${tNames(u)}</small></div>
  <button data-a="split" ${u.n<10||st.over?'disabled':''}>쪼개기</button><button data-a="feed" ${!(st.feed>0)||st.over||phase!=='run'?'disabled':''}>비상식량 ${st.feed}</button>${u.ldr&&u.ldr.st==='ok'?`<button data-a="skill" ${(u.ldr.g||0)<100||phase!=='run'?'disabled':''}>${(KIT[u.ldr.id]||[])[4]||'스킬'} ${Math.round(u.ldr.g||0)}%</button>`:''}<button data-a="hold" class="${u.hold?'on':''}" ${phase!=='run'?'disabled':''}>버티기</button>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a],[data-f],[data-m]');if(!b)return;if(b.dataset.m){if(phase!=='dep')return;MAPK=b.dataset.m;document.querySelectorAll('[data-m]').forEach(x=>x.classList.toggle('on',x===b));buildMap(TERR0());newBattle();return}
 if(b.dataset.f){if(phase!=='dep')return;form=b.dataset.f;document.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===b));newBattle();return}
 const a=b.dataset.a,u=sel!=null&&st.U.find(x=>x.id===sel);
 if(a==='go')goRun();else if(a==='auto'){AUTO=!AUTO;if(AUTO&&st)st.U.forEach(x=>{if(x.side===0)x.hold=false});autoDraw()}else if(a==='food'||a==='shield'||a==='decoy'||a==='drink'){if(phase!=='run'||st.over)return;const su=sel!=null&&st.U.find(x=>x.id===sel&&x.side===0&&RTB.alive(x));
  if(a==='drink')doDrink();else if(a==='food'){if(!(st.feed>0))return;if(su)doFeed(su);else pickMode=pickMode==='food'?null:'food'}else if(a==='shield'){if(!(st.shield>0))return;if(su&&RTB.shieldOk(su))doShield(su);else pickMode=pickMode==='shield'?null:'shield'}else{if(!(st.decoy>0))return;pickMode=pickMode==='decoy'?null:'decoy'}foodDraw()}else if(a==='pause'){paused=!paused;b.textContent=paused?'▶':'❚❚'}else if(a==='spd'){spd=spd===1?2:spd===2?4:1;b.textContent='×'+spd}else if(a==='new')newBattle();
 else if(a==='split'&&u){const v=RTB.split(st,u.id);if(v){const V=unitView(v);syncUnit(V,0,st.t);sel=v.id}selDraw()}
 else if(a==='feed'&&u){doFeed(u)}else if(a==='skill'&&u){RTB.ldrSkill(st,u.id);selDraw()}else if(a==='hold'&&u){RTB.order(st,u.id,{hold:!u.hold});selDraw()}
 else if(a==='cmd')preCut()});

/* ── 결과 → 포로 CG → 별동대전 ── */
function showRes(){res=RTB.result(st);if(REAL){const loss={};res.own.forEach(u=>{loss[u.k]=(loss[u.k]||0)+(u.n0-u.n)});try{sessionStorage.setItem('majo_war_tr',JSON.stringify({w:res.win,loss,fed:Math.max(0,FOOD0-(st.feed||0)),caps:res.caps.filter(c=>c.side===0).map(c=>({k:c.k,id:c.id,st:c.st}))}))}catch(e){}}const R=$('#res');R.querySelector('h1').textContent=res.win?'승리':'패배';R.className='on'+(res.win?'':' lose');
 const lab=c=>c.side?(c.st==='lost'?['포획','ok']:['후퇴','']):c.st==='lost'?['끌려갔다','no']:c.st==='pris'?['포로 · 대장 곁','no']:c.st==='resc'?['구출','ok']:[Math.round(c.hp*100)+'%',''];
 R.querySelector('.caps').innerHTML=res.caps.map(c=>{const [t,k]=lab(c);return `<div class="cap ${k}"><img src="../cg/${c.id}/x_portrait.webp" alt=""><span>${c.nm}<small>${t}</small></span></div>`}).join('');
 R.querySelector('[data-a=cmd]').style.display=res.win?'':'none';{const nb=R.querySelector('[data-a=new]');if(nb)nb.style.display=res.win||REAL?'none':''};
 /* 12/18 確：부대전에 이기면 바로 보스전(포로가 있으면 그 CG 를 먼저) */if(res.win&&!FZ)setTimeout(preCut,1800)}
/* 12/21 보스전 준비: 부대전에서 깎인 체력(부대 비율) 그대로 → 싸우기 전 히로인이 엑기스(포션)를 직접 마셔 회복. 비상식량은 인육=병사(마물)용이라 히로인에겐 못 먹인다(사용자). CG 없음 */
function prep(own,done){if(!own.length||q.get('noprep')){done();return}let ext=q.get('ext')!=null?+q.get('ext'):2,food=Math.max(0,st.feed||0),eu=0,fu=0;
 let el=$('#prep');if(!el){el=document.createElement('div');el.id='prep';document.body.appendChild(el)}
 const draw=()=>{el.innerHTML=`<div class="pw"><h2>보스전 준비</h2><p>부대가 잃은 만큼 체력이 깎인 채로 보스전에 나간다 · 싸우기 전에 엑기스를 마셔 회복</p><div class="pl">${own.map((c,i)=>{const h=Math.round(c.hp*100);return `<div class="pc" data-i="${i}"><img src="../cg/${c.id}/x_portrait.webp" alt=""><b>${c.nm}</b><div class="bar"><i style="width:${h}%;background:${h>60?'#6fd36f':h>30?'#e8b84a':'#d8443a'}"></i></div><small>체력 ${h}%</small><div class="pb"><button data-k="ext" ${ext>0&&h<100?'':'disabled'}>엑기스 +40</button></div></div>`}).join('')}</div><div class="pf"><span>엑기스 ${ext}병</span><button class="go">보스전 시작</button></div></div>`};
 draw();el.className='on';el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('go')){el.className='';try{const k='majo_war_tr',o=JSON.parse(sessionStorage.getItem(k)||'null');if(o){o.ext=eu;o.fed=(o.fed||0)+fu;o.bhp=own.map(c=>({id:c.id,hp:Math.round(c.hp*100)}));sessionStorage.setItem(k,JSON.stringify(o))}}catch(_){}done();return}
  const c=own[+b.closest('.pc').dataset.i];if(b.dataset.k==='ext'&&ext>0){ext--;eu++;c.hp=Math.min(1,c.hp+.4)}draw();const pc=el.querySelector(`.pc[data-i="${own.indexOf(c)}"]`);if(pc){pc.classList.add('heal');setTimeout(()=>pc.classList.remove('heal'),600)}}}
function preCut(){const P=(res&&res.caps||[]).filter(c=>c.side===0&&c.st==='pris'),own=(res.caps||[]).filter(c=>c.side===0&&c.st!=='pris'&&c.st!=='lost');
 let gone=0;const go=()=>{if(gone++)return;prep(own,nav)};const nav=()=>{const DET=(q.get('det')||'').split(',').filter(Boolean),DNM=(q.get('dnm')||'').split(',');let ids=own.map(c=>c.id),hp=own.map(c=>Math.round(c.hp*100)),nm=own.map(c=>c.nm);
 if(DET.length){const pr=new Set(P.map(c=>c.id));ids=[];hp=[];nm=[];DET.forEach((id,i)=>{if(pr.has(id))return;const c=own.find(x=>x.id===id);ids.push(id);hp.push(c?Math.round(c.hp*100):100);nm.push(DNM[i]||id)})}
 location.href=`index.html?map=${q.get('bmap')||'atk'}&a=${Math.max(1,ids.length)}&b=1&own=${ids.join(',')}&onm=${encodeURIComponent(nm.join(','))}&hp=${hp.join(',')}&pris=${P.map(c=>c.id).join(',')}${q.get('ret')?'&ret=1':''}${REAL?'&real=1':''}${q.get('pw')?'&pw='+(()=>{const PW=q.get('pw').split(',');return ids.map(id=>PW[DET.indexOf(id)]||1).join(',')})():''}${q.get('bnm')?'&bnm='+encodeURIComponent(q.get('bnm')):''}${q.get('fx')?'&fx='+q.get('fx'):''}${q.get('gen')?'&gen='+q.get('gen'):''}${q.get('mep')?'&mep='+q.get('mep'):''}`};
 if(!P.length){go();return}const seq=[];P.forEach(c=>[1,2,3].forEach(i=>seq.push({src:i===1?[`../cg/${c.id}/GR1_hum.webp`,`../cg/${c.id}/KD0f_kneel.webp`,`../cg/${c.id}/BT3_down.webp`]:[`../cg/${c.id}/GR${i}_hum.webp`],nm:c.nm})));let i=0;
 let pc=$('#pcg');if(!pc){pc=document.createElement('div');pc.id='pcg';pc.innerHTML='<img alt=""><div><b></b><em></em></div><small></small>';document.body.appendChild(pc)}
 const show=()=>{const s=seq[i];s.L=s.L||s.src.slice();pc.querySelector('img').src=s.L.shift();pc.querySelector('b').textContent=s.nm+' · 포로';pc.querySelector('em').textContent='적 영웅 부대에게 · 별동대전에서 되찾는다';pc.querySelector('small').textContent=`${i+1} / ${seq.length}`;pc.className='on'};
 pc.querySelector('img').onerror=()=>{const s=seq[i];if(s.L&&s.L.length){pc.querySelector('img').src=s.L.shift();return}if(i<seq.length-1){i++;show()}else go()};pc.onclick=()=>{if(i<seq.length-1){i++;show()}else go()};show()}

/* ── 돌리기 ── */
let last=0,cgK=0;
function frame(ts){requestAnimationFrame(frame);const dt=Math.min(.05,(ts-last)/1000||0);last=ts;if(!st)return;
 if(phase==='run'&&!paused&&!st.over)for(let i=0;i<spd;i++)RTB.step(st,dt);
 if(phase==='run'){events();spawnFx()}stepFx(dt);syncAll(dt);cgTick(dt);cgK+=((cgOnN()?1:0)-cgK)*Math.min(1,dt*5);GROUND[0].material.opacity=1-.6*cgK;GROUND[1].material.opacity=1-.75*cgK;
 if(phase==='dep'&&AUTO&&autoT>0&&!paused){autoT-=dt;$('#dep .go').textContent='개전 '+Math.ceil(autoT);if(autoT<=0)goRun()}
 if(st)st.autoSk=AUTO;if(ulbT>0){ulbT-=dt;if(ulbT<=0)ULB.className=''}
 if(phase==='run'&&!AUTO)st.U.forEach(x=>{if(x.side===0&&RTB.active(x)&&!x.ord)x.hold=true});
 for(let i=DECO.length-1;i>=0;i--){const d=DECO[i];if(phase==='run'&&!paused)d.t-=dt;d.o.rotation.z=Math.sin(ts/90)*.15;if(d.t<=0&&!FZ){scene.remove(d.o);DECO.splice(i,1)}}
 if(sel!=null&&ts%500<20)selDraw();if(ts%400<20)foodDraw();
 if(st.over&&!res){endT+=dt;if(endT>1.2){phase='end';showRes()}}
 camStep(dt);
 if(shk>0){const o=cam.position.clone();cam.position.x+=(Math.random()-.5)*shk*.5;cam.position.z+=(Math.random()-.5)*shk*.5;renderer.render(scene,cam);cam.position.copy(o)}else renderer.render(scene,cam)}
function goRun(){phase='run';autoT=-1;$('#dep').className='';$('#dep .go').textContent='개전';selDraw();foodDraw()}
function doFeed(u){if(RTB.feed(st,u.id)){healFx(u);feedCG(u)}selDraw();foodDraw()}
/* 12/21 持ち込み4つ：비상식량·술·히로인 방패·미끼. 쓰면 CG */
const LIQ=['generic','generic_b','generic_m','generic_s','hina','koharu','misaki','nana','onmyo','sena','shizuku','sling','sniper','saint','priest'],SHD=['bait','carver','cleaner','debtor','errand','intern','porter','scout','streamer','subject'],DECO=[];let liqI=0,shdI=0;
const JO=s=>{const c=s.charCodeAt(s.length-1)-0xac00;return c>=0&&c<11172&&c%28?'이':'가'};const ITEMS=[['food','비상식량','feed'],/* 12/21 술은 뺌(사용자) */['shield','히로인 방패','shield'],['decoy','미끼','decoy']],HINT={food:'먹일 부대를 누르세요',shield:'히로인을 방패로 들 오크·트롤 부대를 누르세요',decoy:'미끼를 둘 곳을 누르세요'};
function foodDraw(){const bar=$('#items');if(!bar||!st)return;const on=phase==='run'&&!st.over;bar.className=on?'on':'';
 for(const [a,nm,k] of ITEMS){const b=bar.querySelector(`[data-a=${a}]`),n=a==='drink'?(st.drunk?0:st.drink):st[k];const h=`${nm} <b>${n||0}</b>`;if(b._h!==h){b.innerHTML=h;b._h=h}b.disabled=!on||!(n>0);b.classList.toggle('pick',pickMode===a)}
 const hb=$('#fhint');hb.textContent=HINT[pickMode]||'';hb.className=pickMode?'on':''}
function doDrink(){if(!RTB.drink(st))return;const id=LIQ[liqI++%LIQ.length];cgShow(`../cg/${id}/L2_jarfin.webp`,'히로인 술','술 · 전 부대 사기↑ 공격↑','drink',3.2);st.U.forEach(u=>{if(u.side===0&&RTB.alive(u)){const [x,z]=ex(u.x,u.y);sparks(x,.3,z,8,0xffb040,.8)}});num(W/4,1,D/2,'술 · 사기↑ 공격↑','heal big');selDraw();foodDraw()}
function doShield(u){if(!RTB.shieldUse(st,u.id))return;const id=SHD[shdI++%SHD.length];cgShow(`../cg/${id}/SH_shield_${1+(shdI&1)}.webp`,'히로인 방패',`${NM(u.k)}${JO(NM(u.k))} 히로인을 방패로 든다 · 받는 피해↓`,'shield',3.2);const [x,z]=ex(u.x,u.y);num(x,.9,z,'방패 · 피해↓','say');selDraw();foodDraw()}
function doDecoy(p){const e=RTB.decoy(st,p.x,p.y);if(!e){foodDraw();return}const [x,z]=ex(p.x,p.y),g=new THREE.Group(),po=M(G.spear,0x6a4a2a,0,.25,0,0),bd=M(G.body,0xf3d2b8,0,.22,.0),hd=M(G.head,0xf3d2b8,0,.4,0),hr=M(G.hair,0x2a2428,0,.012,-.008);hd.add(hr);bd.scale.set(.85,1,.85);g.add(po,bd,hd);g.scale.setScalar(FS);g.position.set(x,0,z);scene.add(g);DECO.push({o:g,t:7});
 ringFx(x,z,.8,0xff8aa0,.7);cgShow('../cg/bait/x_portrait.webp','미끼',`${NM(e.k)}${JO(NM(e.k))} 미끼에 끌려간다`,'decoy',2.6);num(x,.9,z,'미끼','say');foodDraw()}
function autoDraw(){const b=document.querySelector('[data-a=auto]');if(b){b.className=AUTO?'on':'';b.textContent=AUTO?'AUTO':'수동'}}
autoDraw();document.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===MAPK));
newBattle();
/* 검사: ?go=1&t=20 (시작 후 t 초) &end=1 (결과) &sel=1 (부대 선택) &split=1 &feed=1 &fz=1 */
if(q.get('go')){phase='run';$('#dep').className='';const T=q.get('end')?9999:+(q.get('t')||0);/* 검사: end=1 이면 끝까지 */if(q.get('split')){const v=RTB.split(st,1);if(v)unitView(v)}
 let skf=0,cpf=0;while(st.t<T&&!st.over){if(q.get('cap')&&!cpf&&st.t>T-1.0){cpf=1;const u=st.U.find(x=>x.ldr&&x.ldr.id==='nana');if(u){u.n=1;u.mor=-1}}/* 검사: 끝나기 1초 전 나나 부대 붕괴 → 포로 */if(q.get('skill')&&!skf&&st.t>T-1.0){skf=1;st.U.forEach(u=>{if(u.ldr)u.ldr.g=100})}/* 검사: 끝나기 1초 전 장수 게이지 가득 */RTB.step(st,.05);if(st.t>T-1.2){events();spawnFx();stepFx(.05);syncAll(.05)}}
 if(q.get('feed')){const u=st.U[0];if(RTB.feed(st,u.id)){healFx(u);feedCG(u)}}if(q.get('cgs')){const c0=st.U.find(u=>u.ldr&&u.side===0);cgShow('../cg/sakura/GR1_hum.webp','사쿠라','부대 붕괴 · 포로로 끌려간다','capt',3,'sakura');feedCG(st.U[1])}if(q.get('sel'))sel=+q.get('sel');
 if(q.get('end')){RTB.run(st);phase='end';syncAll(.05);showRes()}selDraw()}
if(FZ){syncAll(.05);userT=0;camStep(1);if(cgOnN()){GROUND[0].material.opacity=.4;GROUND[1].material.opacity=.25}renderer.render(scene,cam);setTimeout(()=>{badges();renderer.render(scene,cam);const im=new Image();im.src=canvas.toDataURL('image/png');im.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';canvas.after(im);document.title='ready';
  if(q.get('pre')){preCut()}},300)}else requestAnimationFrame(frame);

/* 12/18 본편에서 왔으면（ret=1）결과에 「던전으로」 */
if(new URLSearchParams(location.search).get('ret'))document.querySelectorAll('#res .ret').forEach(a=>{a.hidden=false;if(REAL)a.href='../index.html?wres=1'});
