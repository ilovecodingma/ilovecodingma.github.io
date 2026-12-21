/* 부대전 SD (12/18 사용자 「블록 말고 문명처럼, 맵은 좁게, SD 로 움직이고, 병력을 쪼개 궁수·마법사 등으로」
   「부대전에는 히로인 SD 는 안 나오고 포함되어 있다고만」「비상식량 먹으면 버프·회복」「바로 만들어 봐 — 흐름 먼저」)
   규칙은 rtb.js 의 부대전(make/step/order/feed/split/result) 그대로. 한 부대 = SD 병사 몇 명. 모델은 공용 임시(모델링 시험은 따로). */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const q=new URLSearchParams(location.search),RTB=window.RTB,$=s=>document.querySelector(s),TAU=Math.PI*2,FZ=!!q.get('fz');
const errBox=$('#err'),say=m=>{errBox.textContent+=m+'\n'};addEventListener('error',e=>say(e.message));addEventListener('unhandledrejection',e=>say(String(e.reason&&e.reason.message||e.reason)));
if(FZ)document.body.classList.add('fz');

/* ── 장면 ── */
const MAPH=+(q.get('maph')||420);/* 맵은 좁게: 세로 600 → 420 (엔진 좌표를 눌러 담는다) */
const SY=MAPH/600,W=RTB.W/100,D=MAPH/100,canvas=$('#gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:FZ});renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0,0);
const scene=new THREE.Scene();scene.fog=new THREE.Fog('#141019',22,44);
const cam=new THREE.PerspectiveCamera(30,1,.1,120);
scene.add(new THREE.HemisphereLight(0xfff6e8,0x5a5070,1.3));const sun=new THREE.DirectionalLight(0xfff0d8,1.6);sun.position.set(3,9,6);scene.add(sun);const rim=new THREE.DirectionalLight(0xb89cff,.9);rim.position.set(-5,6,-7);scene.add(rim);
const grad=new THREE.DataTexture(new Uint8Array([120,120,120,255,205,205,205,255,255,255,255,255]),3,1,THREE.RGBAFormat);grad.minFilter=grad.magFilter=THREE.NearestFilter;grad.needsUpdate=true;
const TMC={},toon=c=>TMC[c]||(TMC[c]=new THREE.MeshToonMaterial({color:c,gradientMap:grad}));
const OL=new THREE.MeshBasicMaterial({color:0x1c1118,side:THREE.BackSide});OL.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed += normalize(normal) * 0.012;')};
const ex=(x,y)=>[x/100,y*SY/100];/* 엔진 → 장면 */
const GROUND=[];
{let sd=11;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,c=document.createElement('canvas');c.width=1500;c.height=Math.round(1500*D/W);const g=c.getContext('2d'),Hc=c.height;
 const gr=g.createLinearGradient(0,0,1500,0);gr.addColorStop(0,'#5d6a3e');gr.addColorStop(.5,'#6b7444');gr.addColorStop(1,'#5f6a48');g.fillStyle=gr;g.fillRect(0,0,1500,Hc);
 for(let i=0;i<900;i++){g.fillStyle=`rgba(${R()<.5?40:120},${R()<.5?60:140},${30+R()*30},.10)`;g.beginPath();g.ellipse(R()*1500,R()*Hc,6+R()*30,4+R()*14,R()*3,0,TAU);g.fill()}
 g.strokeStyle='rgba(120,90,60,.35)';g.lineWidth=26;g.beginPath();g.moveTo(0,Hc*.55);g.bezierCurveTo(500,Hc*.35,900,Hc*.75,1500,Hc*.5);g.stroke();
 for(const f of RTB.DEMO.terr){const [x,y]=[f.x*1.5,f.y*SY*1.5*(Hc/(1.5*MAPH))*1.0];const rr=f.r*1.5;g.fillStyle=f.t==='f'?'rgba(40,70,30,.45)':'rgba(140,120,80,.35)';g.beginPath();g.arc(f.x*1.5,f.y*SY*Hc/MAPH,rr,0,TAU);g.fill()}
 const vg=g.createRadialGradient(750,Hc/2,200,750,Hc/2,900);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=vg;g.fillRect(0,0,1500,Hc);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const f=new THREE.Mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshLambertMaterial({map:t,transparent:true}));f.rotation.x=-Math.PI/2;f.position.set(W/2,0,D/2);scene.add(f);
 const o=new THREE.Mesh(new THREE.PlaneGeometry(W+60,D+60),new THREE.MeshBasicMaterial({color:0x26222c,transparent:true}));o.rotation.x=-Math.PI/2;o.position.set(W/2,-.01,D/2);scene.add(o);GROUND.push(f,o);
 /* 지형: 숲=나무, 언덕=흙더미 */
 const tg=new THREE.ConeGeometry(.22,.6,7),tk=new THREE.CylinderGeometry(.04,.05,.16,6);
 for(const fz of RTB.DEMO.terr){const [cx,cz]=ex(fz.x,fz.y),r=fz.r/100;
  if(fz.t==='f')for(let i=0;i<14;i++){const a=R()*TAU,d=Math.sqrt(R())*r*.9,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d*SY,s=.7+R()*.6,tr=new THREE.Mesh(tg,toon(R()<.5?0x2f5a2c:0x3a6a34));tr.scale.setScalar(s);tr.position.set(x,.38*s,z);const st=new THREE.Mesh(tk,toon(0x5a3e2a));st.position.set(x,.08,z);scene.add(tr,st)}
  else{const g2=new THREE.SphereGeometry(r,28,12,0,TAU,0,Math.PI/2);g2.scale(1,.18,SY);const h=new THREE.Mesh(g2,toon(0x8a7a52));h.position.set(cx,0,cz);scene.add(h)}}
 /* 양쪽 끝 진영 깃발 */
 for(const [x,col] of [[.25,0xc9a24a],[W-.25,0xb8403a]])for(const z of [D*.2,D*.5,D*.8]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.8,6),toon(0x5a4030));p.position.set(x,.4,z);const fl=new THREE.Mesh(new THREE.PlaneGeometry(.28,.18),new THREE.MeshToonMaterial({color:col,gradientMap:grad,side:THREE.DoubleSide}));fl.position.set(x+.14,.68,z);scene.add(p,fl)}}

/* ── SD 병사: 뼈 없이 부품 회전으로 움직인다(수가 많아서 가볍게) ── */
const G={body:new THREE.CapsuleGeometry(.075,.09,4,10),head:new THREE.SphereGeometry(.088,16,12),limb:new THREE.CapsuleGeometry(.024,.08,3,8),leg:new THREE.CapsuleGeometry(.028,.07,3,8),
 sword:new THREE.BoxGeometry(.012,.02,.2),spear:new THREE.CylinderGeometry(.008,.008,.5,5),tip:new THREE.ConeGeometry(.02,.06,5),shield:new THREE.BoxGeometry(.13,.15,.02),big:new THREE.BoxGeometry(.18,.24,.025),
 bow:new THREE.TorusGeometry(.12,.008,4,12,Math.PI),staff:new THREE.CylinderGeometry(.009,.009,.42,5),orb:new THREE.SphereGeometry(.035,10,8),gun:new THREE.BoxGeometry(.025,.03,.24),
 horse:new THREE.CapsuleGeometry(.08,.22,4,10),hhead:new THREE.CapsuleGeometry(.04,.1,3,8),hleg:new THREE.CapsuleGeometry(.022,.12,3,6),wing:new THREE.PlaneGeometry(.22,.12),
 hair:new THREE.SphereGeometry(.094,16,10,0,TAU,0,Math.PI*.55),helm:new THREE.SphereGeometry(.096,16,10,0,TAU,0,Math.PI*.5),horn:new THREE.ConeGeometry(.02,.07,5),bug:new THREE.SphereGeometry(.07,10,8),
 ring:new THREE.RingGeometry(.0,1,40),shadow:new THREE.CircleGeometry(.1,14)};
/* 종류별 모습: sk 피부, cl 옷, hd 머리(머리카락/투구), w 무기, mt 탈것, sc 크기 */
const LOOK={gob:{sk:0x8bbf4a,cl:0x7a5a3a,w:'sword',sh:1},orc:{sk:0x6f8f58,cl:0x4a4a52,hd:'helm',hc:0x5a5a64,w:'sword',sh:'big',sc:1.25},liz:{sk:0x3e9a82,cl:0x6a5030,w:'spear',sc:1.1},
 dog:{quad:1,sk:0x6a5a4a,sc:1},hrs:{sk:0x8bbf4a,cl:0x7a5a3a,w:'spear',mt:1},trl:{sk:0x7a8a70,cl:0x5a4630,sc:2.1,w:'club'},hpy:{sk:0xd9b0a0,cl:0x8a6a9a,wing:1,hair:0x8a6a9a},
 gun:{sk:0x8bbf4a,cl:0x5a5a3a,w:'gun'},nga:{sk:0x9a7aa0,cl:0x4a2a5a,w:'staff'},bug:{bugs:1,sk:0x6a4a2a},wlf:{quad:1,sk:0x8a8a90,sc:1.3},can:{sk:0x8bbf4a,cl:0x5a5a3a,w:'gun',sc:1.2},min:{sk:0x6a4a3a,cl:0x4a2a20,sc:2.2,w:'club',horn:1},
 h_sw:{sk:0xf3d2b8,cl:0x3a5aa8,hair:0x6a4a30,w:'sword',sh:1},h_sp:{sk:0xf3d2b8,cl:0x4a6a9a,hd:'helm',hc:0xb8c0cc,w:'spear'},h_sh:{sk:0xf3d2b8,cl:0xc8d0dc,hd:'helm',hc:0xd8dee8,w:'sword',sh:'big',sc:1.1},
 h_cv:{sk:0xf3d2b8,cl:0xc8d0dc,hd:'helm',hc:0xd8dee8,w:'spear',mt:2},h_bw:{sk:0xf3d2b8,cl:0x4a7a3a,hair:0x8a6a30,w:'bow'},h_mg:{sk:0xf3d2b8,cl:0x6a3a9a,hair:0x2a2a3a,w:'staff'},h_pr:{sk:0xf3d2b8,cl:0xf0ece0,hair:0xd8c890,w:'staff',orb:0xfff0a0},
 h_nj:{sk:0xf3d2b8,cl:0x2a2430,hair:0x2a2430,w:'sword'},h_gn:{sk:0xf3d2b8,cl:0x5a6a5a,hd:'helm',hc:0x5a6a5a,w:'gun'},h_mc:{sk:0x8a9098,cl:0x6a7078,hd:'helm',hc:0x8a9098,sc:1.9,w:'gun'},h_dr:{bugs:1,sk:0x9aa0a8},h_bk:{sk:0xf3d2b8,cl:0x8a2a2a,hair:0xb04030,w:'club',sc:1.25}};
const M=(geo,col,x,y,z,ol=1)=>{const m=new THREE.Mesh(geo,toon(col));m.position.set(x,y,z);if(ol){const o=new THREE.Mesh(geo,OL);m.add(o)}return m};
function weapon(L){const g=new THREE.Group(),w=L.w;
 if(w==='sword'){const b=M(G.sword,0xe4e9f0,0,0,.1);g.add(b)}else if(w==='spear'){const s=M(G.spear,0x6a4a2a,0,0,.12,0);s.rotation.x=Math.PI/2;const t=M(G.tip,0xd8dde4,0,0,.38,0);t.rotation.x=Math.PI/2;g.add(s,t)}
 else if(w==='bow'){const b=M(G.bow,0x7a5a2a,0,.0,.03,0);b.rotation.y=Math.PI/2;g.add(b)}else if(w==='staff'){const s=M(G.staff,0x6a4a2a,0,.1,0,0);const o=new THREE.Mesh(G.orb,new THREE.MeshBasicMaterial({color:L.orb||0x9fd0ff}));o.position.y=.33;g.add(s,o)}
 else if(w==='gun'){const s=M(G.gun,0x3a3a40,0,0,.1);g.add(s)}else if(w==='club'){const s=M(G.leg,0x6a4a2a,0,.0,.1);s.rotation.x=Math.PI/2;s.scale.set(1.4,1.8,1.4);g.add(s)}return g}
function fig(k){const L=LOOK[k]||LOOK.gob,g=new THREE.Group(),r=new THREE.Group();g.add(r);const P={g,r,L,k};
 const sh=new THREE.Mesh(G.shadow,new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.005;g.add(sh);
 if(L.bugs){const b=M(G.bug,L.sk,0,.12,0);r.add(b);P.body=b;if(k==='h_dr'){const w1=M(G.wing,0xcfd6e0,0,.16,0,0);w1.rotation.x=-Math.PI/2;r.add(w1);P.wg=[w1]}return P}
 if(L.quad){const b=M(G.horse,L.sk,0,.13,0);b.rotation.x=Math.PI/2;b.scale.setScalar(.75);const h=M(G.head,L.sk,0,.2,.15);h.scale.set(.6,.6,.8);r.add(b,h);P.legs=[[.04,.08],[-.04,.08],[.04,-.08],[-.04,-.08]].map(([x,z])=>{const p=new THREE.Group();p.position.set(x,.12,z);const l=M(G.hleg,L.sk,0,-.06,0);l.scale.setScalar(.8);p.add(l);r.add(p);return p});
  r.scale.setScalar(L.sc||1);return P}
 let base=0;if(L.mt){base=.16;const hb=M(G.horse,L.mt===2?0xeeeae2:0x6a4a30,0,.15,0);hb.rotation.x=Math.PI/2;const hh=M(G.hhead,L.mt===2?0xeeeae2:0x6a4a30,0,.26,.18);hh.rotation.x=.7;r.add(hb,hh);
  P.legs=[[.05,.1],[-.05,.1],[.05,-.1],[-.05,-.1]].map(([x,z])=>{const p=new THREE.Group();p.position.set(x,.12,z);p.add(M(G.hleg,L.mt===2?0xeeeae2:0x6a4a30,0,-.06,0));r.add(p);return p})}
 const up=new THREE.Group();up.position.y=base;r.add(up);
 const body=M(G.body,L.cl,0,.2,0);up.add(body);const head=M(G.head,L.sk,0,.36,0);up.add(head);P.head=head;
 if(L.hd==='helm')head.add(M(G.helm,L.hc,0,.01,-.005));else if(L.hair)head.add(M(G.hair,L.hair,0,.012,-.008));
 if(L.horn)for(const m of[1,-1]){const h=M(G.horn,0xe8dcc0,.07*m,.07,0);h.rotation.z=-m*.8;head.add(h)}
 for(const m of[1,-1]){const e=new THREE.Mesh(G.orb,new THREE.MeshBasicMaterial({color:0x1a1420}));e.scale.set(.45,.7,.3);e.position.set(.03*m,.0,.082);head.add(e)}
 P.arms=[1,-1].map(m=>{const p=new THREE.Group();p.position.set(.085*m,.25,0);p.add(M(G.limb,L.cl,0,-.05,0));const hand=new THREE.Group();hand.position.set(0,-.1,.01);p.add(hand);up.add(p);p.userData.hand=hand;return p});
 if(L.w)P.arms[1].userData.hand.add(weapon(L));if(L.sh){const s=M(L.sh==='big'?G.big:G.shield,L.sh==='big'?0x9aa4b2:0x8a6a3a,0,.02,.04);P.arms[0].userData.hand.add(s)}
 if(L.wing){P.wg=[1,-1].map(m=>{const w=M(G.wing,L.cl,.13*m,.25,-.03,0);w.material=new THREE.MeshToonMaterial({color:L.cl,gradientMap:grad,side:THREE.DoubleSide});up.add(w);return w});r.position.y=.12}
 if(!L.mt)P.legs2=[1,-1].map(m=>{const p=new THREE.Group();p.position.set(.04*m,.12,0);p.add(M(G.leg,L.sk===0xf3d2b8?0x4a3a30:L.sk,0,-.06,0));up.add(p);return p});
 r.scale.setScalar(L.sc||1);return P}
/* 동작: 0 서 있기 1 걷기 2 공격 3 도망 */
function pose(P,mode,t,ph){const s=Math.sin(t*10+ph),c=Math.cos(t*10+ph),r=P.r;r.position.y=(P.L.wing?.12+.03*Math.sin(t*6+ph):0)+(mode===1||mode===3?Math.abs(s)*.02:0);r.rotation.x=mode===2?.15+.1*Math.max(0,s):mode===3?-.1:0;
 if(P.legs2)P.legs2.forEach((l,i)=>l.rotation.x=(mode===1||mode===3)?(i?s:-s)*.7:0);
 if(P.legs)P.legs.forEach((l,i)=>l.rotation.x=(mode===1||mode===3)?((i%2)^(i>>1)?s:-s)*.6:0);
 if(P.arms){const a=P.arms;if(mode===2){a[1].rotation.x=-1.6+1.6*Math.max(0,Math.sin(t*7+ph));a[0].rotation.x=-.4}else if(mode===1||mode===3){a[0].rotation.x=s*.6;a[1].rotation.x=-s*.6-(P.L.w==='spear'?.9:0)}else{a[0].rotation.x=0;a[1].rotation.x=P.L.w==='spear'||P.L.w==='bow'||P.L.w==='gun'?-.9:0}
  if(P.L.w==='bow'||P.L.w==='gun'||P.L.w==='staff'){if(mode===2){a[1].rotation.x=-1.4;a[0].rotation.x=-1.3}}}
 if(P.wg)P.wg.forEach((w,i)=>w.rotation.y=(i?-1:1)*(.3+.6*Math.sin(t*18+ph)))}

/* ── 부대 ── */
/* 12/18 본편 전쟁 탭에서 넘겨받기（army・ld・food・det・dnm・ret）。없으면 시험용 DEMO */
const ARMY=(q.get('army')||'').split(',').filter(Boolean).map(s=>{const[k,n,qq]=s.split(':');return{k,n:+n,q:+qq||1}}).filter(o=>RTB.KIND[o.k]&&o.n>0),FOEQ=(q.get('foe')||'').split(',').filter(Boolean).map(s=>{const[k,n]=s.split(':');return{k,n:+n}}).filter(o=>RTB.KIND[o.k]&&o.n>0),REAL=!!q.get('real'),LDQ=(q.get('ld')||'').split('|').map(s=>s?s.split('~'):null);
const FOEX=+(q.get('foex')||1.2),own0=ARMY.length?ARMY:RTB.DEMO.own.map(o=>({...o})),SC=q.get('sc')||'B',LDR=ARMY.length?LDQ.map((x,i)=>x&&x[0]?[x[0],decodeURIComponent(x[1]||x[0]),i]:null).filter(Boolean):[['sakura','사쿠라',1],['hina','히나',2],['nana','나나',0]],FOOD0=q.get('food')!=null?+q.get('food'):3,FLDR=[['sena','세나',0],['saint','성녀',1],['priest','사제',2]];
let st=null,VS=new Map(),phase='dep',form=q.get('form')||'line',spd=1,paused=false,sel=null,FX=[],seenFx=new WeakSet(),evI=0,endT=0,res=null;
const NM=k=>RTB.KIND[k].nm||{gob:'고블린 보병',orc:'오크 중보병',liz:'리자드맨',dog:'마견',hrs:'마물 말',trl:'트롤',hpy:'하피',gun:'고블린 총병',nga:'나가',bug:'벌레 떼',wlf:'늑대',can:'대포',min:'미노타우로스'}[k]||k;
const PER=12,MAXF=9,figN=u=>u.st==='dead'||u.st==='gone'?0:Math.max(1,Math.min(MAXF,Math.ceil(u.n/PER)));
const ov=$('#ov');
function newBattle(){VS.forEach(V=>{scene.remove(V.g);V.ub.remove()});VS.clear();FX.forEach(f=>scene.remove(f.o));FX=[];ov.querySelectorAll('.num').forEach(e=>e.remove());
 const own=own0.map(o=>({...o})),foe=FOEQ.length?FOEQ.map(o=>({...o})):RTB.DEMO.foe[SC].L.map(o=>({...o}));LDR.forEach(([id,nm,i])=>{if(own[i])own[i].ldr={id,nm}});/* 12/18 確：적 AI 부대에는 영웅·비상식량 버프가 없다. 대신 수가 많다(×1.2 — 버프 없이는 지고 히로인·비상식량을 쓰면 이기는 선, A·B·C 모두 확인) */if(ARMY.length&&!FOEQ.length){const so=own.reduce((a,o)=>a+o.n,0),sf=foe.reduce((a,o)=>a+o.n,0),m=so/Math.max(1,sf);foe.forEach(o=>o.n=Math.max(4,Math.round(o.n*m)))}if(!FOEQ.length)foe.forEach(o=>o.n=Math.round(o.n*FOEX));if(!ARMY.length&&own[6])own[6].hero=1;
 st=RTB.make({own,foe,terr:RTB.DEMO.terr,form,feed:FOOD0});phase='dep';sel=null;evI=0;endT=0;res=null;$('#res').className='';$('#dep').className='on';$('#sel').className='';syncAll(0);camFit(1)}
function unitView(u){const g=new THREE.Group();scene.add(g);const ring=new THREE.Mesh(G.ring,new THREE.MeshBasicMaterial({color:u.side?0xff7a66:0xf5e2ab,transparent:true,opacity:.0,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.012;g.add(ring);
 const ub=document.createElement('div');ub.className='ub'+(u.side?' foe':'');ov.appendChild(ub);const V={u,g,ring,ub,F:[],dying:[],px:u.x,py:u.y,mv:0,yaw:u.side?-Math.PI/2:Math.PI/2,ph:Math.random()*9};VS.set(u.id,V);return V}
function slots(n,k){const L=[],sp=(LOOK[k]&&LOOK[k].sc||1)*.17*((LOOK[k]&&LOOK[k].mt)||(LOOK[k]&&LOOK[k].quad)?1.35:1),cols=Math.ceil(Math.sqrt(n*1.4));for(let i=0;i<n;i++){const r=Math.floor(i/cols),c=i%cols,rowN=Math.min(cols,n-r*cols);L.push([(c-(rowN-1)/2)*sp,(r-(Math.ceil(n/cols)-1)/2)*sp*.95])}return L}
function syncUnit(V,dt,t){const u=V.u,[x,z]=ex(u.x,u.y);const dx=u.x-V.px,dy=u.y-V.py;V.mv=Math.hypot(dx,dy)/Math.max(dt,1e-3);V.px=u.x;V.py=u.y;
 V.g.position.set(x,0,z);let a=Math.PI/2-u.fa,d=a-V.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));V.yaw+=d*Math.min(1,dt*6);
 const want=figN(u);while(V.F.length<want){const P=fig(u.k);V.g.add(P.g);V.F.push(P)}
 while(V.F.length>want){const P=V.F.pop();P.dieT=0;V.dying.push(P)}
 const sl=slots(V.F.length,u.k),cy=Math.cos(V.yaw),sy=Math.sin(V.yaw),near=u.st!=='rout'&&st.U.some(e=>e.side!==u.side&&RTB.active(e)&&RTB.dist(u,e)<RTB.rad(u)+RTB.rad(e)+(RTB.KIND[u.k].rng||8)),mode=u.st==='rout'?3:near&&phase==='run'?2:V.mv>4&&phase==='run'?1:0;
 V.F.forEach((P,i)=>{const [ox,oz]=sl[i],jx=Math.sin(i*7.3)*.02,jz=Math.cos(i*3.1)*.02;P.g.position.set(ox*cy+oz*sy+jx,0,-ox*sy+oz*cy+jz);P.g.rotation.y=V.yaw;pose(P,mode,t,V.ph+i*.9)});
 V.dying=V.dying.filter(P=>{P.dieT+=dt;P.r.rotation.x=-Math.min(1.5,P.dieT*5);P.g.position.y=-Math.max(0,P.dieT-.6)*.3;if(P.dieT>1.4&&!FZ){V.g.remove(P.g);return false}return true});
 const R=RTB.rad(u)/100;V.ring.scale.setScalar(R*1.15);V.ring.material.opacity=sel===u.id?.85:u.ldr&&u.ldr.st==='ok'?.35:.18;V.ring.material.color.set(sel===u.id?0xffffff:u.side?0xff7a66:0xf5e2ab);
 if(!RTB.alive(u)&&!V.dying.length)V.g.visible=false}
function P2(x,y,z){const v=new THREE.Vector3(x,y,z).project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight,v.z<1]}
function badges(){VS.forEach(V=>{const u=V.u,[x,z]=ex(u.x,u.y),p=P2(x,.62*((LOOK[u.k]||{}).sc||1)+.15,z);if(!RTB.alive(u)||!p[2]){V.ub.style.display='none';return}V.ub.style.display='';V.ub.style.left=p[0]+'px';V.ub.style.top=p[1]+'px';
  const L=u.ldr&&u.ldr.st==='ok'?`<img src="../cg/${u.ldr.id}/_portrait.webp" alt="">`:'',mor=Math.max(0,Math.min(1,u.mor/u.mor0));
  V.ub.className='ub'+(u.side?' foe':'')+(sel===u.id?' sel':'')+(u.st==='rout'?' rout':'');const h=`${L}<i class="g">${RTB.GLY[u.cls]}</i>${u.n}${u.fedT>0?'<span class="fd">▲</span>':''}<span class="m"><i style="width:${mor*100}%"></i></span>`;if(V.ub._h!==h){V.ub.innerHTML=h;V.ub._h=h}})}
function syncAll(dt){const t=st.t+performance.now()/1000*(phase==='run'?0:1);st.U.forEach(u=>{const V=VS.get(u.id)||unitView(u);syncUnit(V,dt,phase==='run'?st.t:performance.now()/1000)});badges();tot()}
function tot(){const s=k=>st.U.filter(u=>u.side===k&&RTB.alive(u)).reduce((a,u)=>a+u.n,0);$('#tot .own').textContent=s(0);$('#tot .foe').textContent=s(1)}

/* ── 효과: 화살·마법·회복 ── */
const ARW=new THREE.BoxGeometry(.01,.01,.16),ORB=new THREE.SphereGeometry(.05,8,6);
function spawnFx(){for(const f of st.fx){if(seenFx.has(f))continue;seenFx.add(f);if(st.t-f.t>.5)continue;const [x1,z1]=ex(f.x1,f.y1),[x2,z2]=ex(f.x2,f.y2);
  const o=f.big?new THREE.Mesh(ORB,new THREE.MeshBasicMaterial({color:f.side?0xb8a0ff:0xffd98a})):new THREE.Mesh(ARW,new THREE.MeshBasicMaterial({color:0x2a2018}));scene.add(o);FX.push({o,t:0,d:.35,a:[x1,.3,z1],b:[x2,.15,z2],big:f.big})}}
function stepFx(dt){FX=FX.filter(f=>{f.t+=dt;const p=Math.min(1,f.t/f.d);if(f.k==='heal'){f.o.position.y+=dt*.6;f.o.material.opacity=1-p}else{const x=f.a[0]+(f.b[0]-f.a[0])*p,z=f.a[2]+(f.b[2]-f.a[2])*p,y=f.a[1]+(f.b[1]-f.a[1])*p+Math.sin(p*Math.PI)*.5;f.o.lookAt(x,y,z);f.o.position.set(x,y,z)}
  if(f.t>=f.d&&!FZ){scene.remove(f.o);return false}return true})}
function num(x,y,z,txt,cls){const e=document.createElement('span');e.className='num '+cls;e.textContent=txt;const p=P2(x,y,z);e.style.left=p[0]+'px';e.style.top=p[1]+'px';ov.appendChild(e);if(!FZ)setTimeout(()=>e.remove(),900)}
const HG=new THREE.OctahedronGeometry(.03);
function healFx(u){const [x,z]=ex(u.x,u.y);for(let i=0;i<14;i++){const o=new THREE.Mesh(HG,new THREE.MeshBasicMaterial({color:0x9ff0b0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));o.position.set(x+(Math.random()-.5)*.6,.05+Math.random()*.3,z+(Math.random()-.5)*.5);scene.add(o);FX.push({o,t:0,d:.9,k:'heal'})}
 num(x,.8,z,`+${u.healN||0} · 공격↑`,'heal big')}

/* ── 배경 CG: 전체를 채우지 않는 패널. 동시에 여러 건이면 자리(왼·오른·가운데)를 나눠 쓰고, 넘치면 가장 오래된 것을 바꾼다 ── */
const CGS=$('#cgs'),CGP=[0,1,2].map(s=>{const p=document.createElement('div');p.className='cgp s'+s;p.innerHTML='<img alt="">';CGS.appendChild(p);const l=document.createElement('div');l.className='cgl s'+s;l.innerHTML='<b></b><em></em>';document.body.appendChild(l);return{p,l,until:0,t0:0,key:''}});
let clk=0;const cgOnN=()=>CGP.filter(x=>x.until>clk).length;
function cgShow(src,nm,t,kind,dur=2.8,key=''){let s=CGP.find(x=>key&&x.key===key&&x.until>clk)||CGP.find(x=>x.until<=clk)||CGP.reduce((a,b)=>a.t0<b.t0?a:b);
 const im=s.p.querySelector('img');im.onerror=()=>{s.until=0};im.src=src;s.l.querySelector('b').textContent=nm;s.l.querySelector('em').textContent=t;s.l.className='cgl on '+kind+' s'+CGP.indexOf(s);s.p.className='cgp on s'+CGP.indexOf(s);s.until=clk+dur;s.t0=clk;s.key=key}
function cgTick(dt){clk+=dt;CGP.forEach((x,i)=>{if(x.until<=clk&&x.p.className.includes(' on')&&!FZ){x.p.className='cgp s'+i;x.l.className='cgl s'+i}})}
/* 비상식량 = 오나홀로 가공된 히로인. 먹이면 그 부대 마물에게 쓰이는 CG(G1x_<마물>) — 12/18 확 */
const FOOD=['generic','generic_b','generic_m3','generic_s3','misaki','koharu','sling','sniper','shizuku','onmyo'],FOODNM={generic:'범용 히로인',generic_b:'범용 히로인',generic_m3:'범용 히로인',generic_s3:'범용 히로인',misaki:'미사키',koharu:'코하루',sling:'슬링',sniper:'스나이퍼',shizuku:'시즈쿠',onmyo:'음양사'};let foodI=0;
function feedCG(u){const id=FOOD[foodI++%FOOD.length],m={gob:'goblin',orc:'orc',trl:'orc',min:'minotaur'}[u.k]||'goblin';cgShow(`../cg/${id}/G1x_${m}.webp`,FOODNM[id]||id,`비상식량 · ${NM(u.k)}에게 먹힌다`,'feed',3.2)}
function events(){for(;evI<st.ev.length;evI++){const e=st.ev[evI];if(e.k==='capt'){const c=e.cap;if(c.side===0)cgShow(`../cg/${c.id}/GR1_hum.webp`,c.nm,'부대 붕괴 · 포로로 끌려간다','capt',3,c.id);else cgShow(`../cg/${c.id}/_portrait.webp`,c.nm,'포획','capt',2.4,c.id)}
  else if(e.k==='resc'){const [x,z]=ex(e.x,e.y);num(x,.9,z,'구출 '+e.cap.nm,'say')}}}
/* ── 카메라 ── */
const camT=new THREE.Vector3(W/2,0,D/2);let camD=12;
function camFit(snap){const w=innerWidth,h=innerHeight,port=w<h*.8;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=port?40:30;cam.updateProjectionMatrix();
 const dir=(port?new THREE.Vector3(-.62,.78,0):new THREE.Vector3(0,.74,.67)).normalize(),T=new THREE.Vector3(W/2,0,D/2),pts=[];for(const x of[0,W])for(const z of[0,D])pts.push(new THREE.Vector3(x,0,z));
 let lo=3,hi=60;for(let i=0;i<16;i++){const m=(lo+hi)/2;cam.position.copy(T).addScaledVector(dir,m);cam.lookAt(T);cam.updateMatrixWorld();if(pts.every(p=>{const v=p.clone().project(cam);return Math.abs(v.x)<.97&&v.y<.82&&v.y>(port?-.62:-.74)}))hi=m;else lo=m}
 camD=hi;camT.copy(T);cam.position.copy(T).addScaledVector(dir,camD);cam.lookAt(T);cam.updateMatrixWorld()}
addEventListener('resize',()=>camFit(1));

/* ── 누르기: 우리 부대 선택 → 땅=이동 / 적=공격. 아래 칸: 쪼개기·비상식량·버티기 ── */
const ray=new THREE.Raycaster(),pl=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function pick(e){const r=canvas.getBoundingClientRect(),m=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(m,cam);const p=new THREE.Vector3();if(!ray.ray.intersectPlane(pl,p))return null;return{x:p.x*100,y:p.z*100/SY}}
function unitAt(p,side){let b=null,bd=1e9;for(const u of st.U){if(!RTB.alive(u)||(side!=null&&u.side!==side))continue;const d=RTB.dist(u,p)-RTB.rad(u)-14;if(d<bd&&d<20){bd=d;b=u}}return b}
canvas.addEventListener('click',e=>{if(!st||st.over)return;const p=pick(e);if(!p)return;const mine=unitAt(p,0),en=unitAt(p,1);
 if(phase==='dep'){if(mine){sel=sel===mine.id?null:mine.id}else if(sel!=null){const u=st.U.find(x=>x.id===sel);if(u&&p.x<380){u.x=p.x;u.y=Math.max(20,Math.min(RTB.H-20,p.y))}}selDraw();return}
 if(mine&&(sel==null||!en)){sel=mine.id;selDraw();return}if(sel!=null){const u=st.U.find(x=>x.id===sel);if(u&&RTB.active(u)){RTB.order(st,u.id,en?{t:en.id}:{x:p.x,y:p.y})}}});
function selDraw(){const u=sel!=null&&st.U.find(x=>x.id===sel),box=$('#sel');if(!u||!RTB.alive(u)){box.className='';sel=null;return}
 box.className='on';box.innerHTML=`<div class="nm">${NM(u.k)} ${u.n}${u.ldr&&u.ldr.st==='ok'?` · <span style="color:#f5e2ab">장수 ${u.ldr.nm}</span>`:''}<small>${RTB.CLS[u.cls]}${u.spl?' · 쪼갠 부대':''}${u.fedT>0?' · 먹음(공격↑)':''}</small></div>
  <button data-a="split" ${u.n<10||st.over?'disabled':''}>쪼개기</button><button data-a="feed" ${!(st.feed>0)||st.over||phase!=='run'?'disabled':''}>비상식량 ${st.feed}</button><button data-a="hold" class="${u.hold?'on':''}" ${phase!=='run'?'disabled':''}>버티기</button>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a],[data-f]');if(!b)return;if(b.dataset.f){if(phase!=='dep')return;form=b.dataset.f;document.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===b));newBattle();return}
 const a=b.dataset.a,u=sel!=null&&st.U.find(x=>x.id===sel);
 if(a==='go'){phase='run';$('#dep').className='';selDraw()}else if(a==='pause'){paused=!paused;b.textContent=paused?'▶':'❚❚'}else if(a==='spd'){spd=spd===1?2:spd===2?4:1;b.textContent='×'+spd}else if(a==='new')newBattle();
 else if(a==='split'&&u){const v=RTB.split(st,u.id);if(v){const V=unitView(v);syncUnit(V,0,st.t);sel=v.id}selDraw()}
 else if(a==='feed'&&u){if(RTB.feed(st,u.id)){healFx(u);feedCG(u)}selDraw()}else if(a==='hold'&&u){RTB.order(st,u.id,{hold:!u.hold});selDraw()}
 else if(a==='cmd')preCut()});

/* ── 결과 → 포로 CG → 별동대전 ── */
function showRes(){res=RTB.result(st);if(REAL){const loss={};res.own.forEach(u=>{loss[u.k]=(loss[u.k]||0)+(u.n0-u.n)});try{sessionStorage.setItem('majo_war_tr',JSON.stringify({w:res.win,loss,fed:Math.max(0,FOOD0-(st.feed||0)),caps:res.caps.filter(c=>c.side===0).map(c=>({k:c.k,id:c.id,st:c.st}))}))}catch(e){}}const R=$('#res');R.querySelector('h1').textContent=res.win?'승리':'패배';R.className='on'+(res.win?'':' lose');
 const lab=c=>c.side?(c.st==='lost'?['포획','ok']:['후퇴','']):c.st==='lost'?['끌려갔다','no']:c.st==='pris'?['포로 · 대장 곁','no']:c.st==='resc'?['구출','ok']:[Math.round(c.hp*100)+'%',''];
 R.querySelector('.caps').innerHTML=res.caps.map(c=>{const [t,k]=lab(c);return `<div class="cap ${k}"><img src="../cg/${c.id}/_portrait.webp" alt=""><span>${c.nm}<small>${t}</small></span></div>`}).join('');
 R.querySelector('[data-a=cmd]').style.display=res.win?'':'none';{const nb=R.querySelector('[data-a=new]');if(nb)nb.style.display=res.win||REAL?'none':''};
 /* 12/18 確：부대전에 이기면 바로 보스전(포로가 있으면 그 CG 를 먼저) */if(res.win&&!FZ)setTimeout(preCut,1800)}
function preCut(){const P=(res&&res.caps||[]).filter(c=>c.side===0&&c.st==='pris'),own=(res.caps||[]).filter(c=>c.side===0&&c.st!=='pris'&&c.st!=='lost');
 let gone=0;const go=()=>{if(gone++)return;const DET=(q.get('det')||'').split(',').filter(Boolean),DNM=(q.get('dnm')||'').split(',');let ids=own.map(c=>c.id),hp=own.map(c=>Math.round(c.hp*100)),nm=own.map(c=>c.nm);
 if(DET.length){const pr=new Set(P.map(c=>c.id));ids=[];hp=[];nm=[];DET.forEach((id,i)=>{if(pr.has(id))return;const c=own.find(x=>x.id===id);ids.push(id);hp.push(c?Math.round(c.hp*100):100);nm.push(DNM[i]||id)})}
 location.href=`index.html?map=${q.get('bmap')||'atk'}&a=${Math.max(1,ids.length)}&b=1&own=${ids.join(',')}&onm=${encodeURIComponent(nm.join(','))}&hp=${hp.join(',')}&pris=${P.map(c=>c.id).join(',')}${q.get('ret')?'&ret=1':''}${REAL?'&real=1':''}${q.get('pw')?'&pw='+(()=>{const PW=q.get('pw').split(',');return ids.map(id=>PW[DET.indexOf(id)]||1).join(',')})():''}${q.get('bnm')?'&bnm='+encodeURIComponent(q.get('bnm')):''}${q.get('fx')?'&fx='+q.get('fx'):''}${q.get('gen')?'&gen='+q.get('gen'):''}${q.get('mep')?'&mep='+q.get('mep'):''}`};
 if(!P.length){go();return}const seq=[];P.forEach(c=>[1,2,3].forEach(i=>seq.push({src:`../cg/${c.id}/GR${i}_hum.webp`,nm:c.nm})));let i=0;
 let pc=$('#pcg');if(!pc){pc=document.createElement('div');pc.id='pcg';pc.innerHTML='<img alt=""><div><b></b><em></em></div><small></small>';document.body.appendChild(pc)}
 const show=()=>{const s=seq[i];pc.querySelector('img').src=s.src;pc.querySelector('b').textContent=s.nm+' · 포로';pc.querySelector('em').textContent='적 영웅 부대에게 · 별동대전에서 되찾는다';pc.querySelector('small').textContent=`${i+1} / ${seq.length}`;pc.className='on'};
 pc.querySelector('img').onerror=()=>{if(i<seq.length-1){i++;show()}else go()};pc.onclick=()=>{if(i<seq.length-1){i++;show()}else go()};show()}

/* ── 돌리기 ── */
let last=0,cgK=0;
function frame(ts){requestAnimationFrame(frame);const dt=Math.min(.05,(ts-last)/1000||0);last=ts;if(!st)return;
 if(phase==='run'&&!paused&&!st.over)for(let i=0;i<spd;i++)RTB.step(st,dt);
 if(phase==='run'){events();spawnFx()}stepFx(dt);syncAll(dt);cgTick(dt);cgK+=((cgOnN()?1:0)-cgK)*Math.min(1,dt*5);GROUND[0].material.opacity=1-.6*cgK;GROUND[1].material.opacity=1-.75*cgK;
 if(sel!=null&&ts%500<20)selDraw();
 if(st.over&&!res){endT+=dt;if(endT>1.2){phase='end';showRes()}}
 renderer.render(scene,cam)}
newBattle();
/* 검사: ?go=1&t=20 (시작 후 t 초) &end=1 (결과) &sel=1 (부대 선택) &split=1 &feed=1 &fz=1 */
if(q.get('go')){phase='run';$('#dep').className='';const T=+(q.get('t')||0);if(q.get('split')){const v=RTB.split(st,1);if(v)unitView(v)}
 while(st.t<T&&!st.over){RTB.step(st,.05);if(st.t>T-1.2){events();spawnFx();stepFx(.05);syncAll(.05)}}
 if(q.get('feed')){const u=st.U[0];if(RTB.feed(st,u.id)){healFx(u);feedCG(u)}}if(q.get('cgs')){const c0=st.U.find(u=>u.ldr&&u.side===0);cgShow('../cg/sakura/GR1_hum.webp','사쿠라','부대 붕괴 · 포로로 끌려간다','capt',3,'sakura');feedCG(st.U[1])}if(q.get('sel'))sel=+q.get('sel');
 if(q.get('end')){RTB.run(st);phase='end';syncAll(.05);showRes()}selDraw()}
if(FZ){syncAll(.05);if(cgOnN()){GROUND[0].material.opacity=.4;GROUND[1].material.opacity=.25}renderer.render(scene,cam);setTimeout(()=>{badges();renderer.render(scene,cam);const im=new Image();im.src=canvas.toDataURL('image/png');im.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';canvas.after(im);document.title='ready';
  if(q.get('pre')){preCut()}},300)}else requestAnimationFrame(frame);

/* 12/18 본편에서 왔으면（ret=1）결과에 「던전으로」 */
if(new URLSearchParams(location.search).get('ret'))document.querySelectorAll('#res .ret').forEach(a=>{a.hidden=false;if(REAL)a.href='../index.html?wres=1'});
