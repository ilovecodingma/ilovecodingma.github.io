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
const FZ=!!q.get('fz'),NOCG=!!q.get('nocg'),REC=!!q.get('rec');if(FZ)document.body.classList.add('fz');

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
/* 피부 셰이더(12/18 세나 3D): 그림처럼 따뜻한 2단 음영·부드러운 경계·가장자리 살짝 어둡게·작은 하이라이트. 빛은 화면 기준 고정(앞 위 왼쪽) */
const SKIN_GLSL=`{vec3 n=normalize(normal);vec3 L=normalize(vec3(-.25,.62,.74));float ndl=dot(n,L);
 float lit=smoothstep(.30,.44,ndl);vec3 sh=mix(vec3(.95,.84,.80),vec3(1.),lit);sh*=mix(.93,1.,smoothstep(-.55,-.22,ndl));
 float fr=1.-abs(n.z);sh*=mix(vec3(1.),vec3(.93,.80,.76),smoothstep(.45,.97,fr));
 float cs=smoothstep(SKC1-.03,SKC1+.03,vCrease);sh*=mix(vec3(1.),vec3(.90,.70,.66),cs);
 float ink=smoothstep(SKC2-.03,SKC2+.03,vCrease);sh=mix(sh,vec3(.74,.42,.38),ink*.85);
 vec3 Hh=normalize(L+vec3(0.,0.,1.));float sp=smoothstep(.9965,.9990,dot(n,Hh))*.16;
 outgoingLight=diffuseColor.rgb*sh+sp+totalEmissiveRadiance;
 #ifdef SKPROJ
 {vec3 rn=normalize(vRn);float wf=pow(clamp((rn.z-.2)/.8,0.,1.),2.)*vVis.x,ws=pow(clamp((abs(rn.x)-.2)/.8,0.,1.),2.)*vVis.y,wb=pow(clamp((-rn.z-.2)/.8,0.,1.),2.)*vVis.z;float wt=wf+ws+wb;
  float pv=(projD.z-vRp.y*projK.w)/projD.y,PW=projD.w;
  vec3 cF=texture2D(projMap,vec2(clamp(projK.x+vRp.x*projK.w,2.,PW-2.)/projD.x,pv)).rgb;
  vec3 cS=texture2D(projMap,vec2(clamp(projK.y-vRp.z*projK.w,PW+2.,2.*PW-2.)/projD.x,pv)).rgb;
  vec3 cB=texture2D(projMap,vec2(clamp(projK.z-vRp.x*projK.w,2.*PW+2.,3.*PW-2.)/projD.x,pv)).rgb;
  vec3 pc=(cF*wf+cS*ws+cB*wb)/max(wt,1e-4);
  outgoingLight=mix(outgoingLight,pc*mix(1.,.94,smoothstep(.55,.97,fr)),smoothstep(.0,.06,wt));}
 #endif
}`;
const _projTex={};
function skinMat(m,o={}){const c1=o.c1??.30,c2=o.c2??.62,P=o.proj;let tex=null;
 if(P){const u=(o.base||'')+P.tex;tex=_projTex[u]||(_projTex[u]=new THREE.TextureLoader().load(u,t=>{t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.needsUpdate=true}));tex.colorSpace=THREE.SRGBColorSpace;tex.flipY=false}
 m.onBeforeCompile=s=>{let vs='attribute float _crease;\nvarying float vCrease;\n',fs='varying float vCrease;\n',vb='\n vCrease=_crease;';
  if(P){vs+='attribute vec3 _rp;attribute vec3 _rn;attribute vec3 _vis;varying vec3 vRp;varying vec3 vRn;varying vec3 vVis;\n';vb+='vRp=_rp;vRn=_rn;vVis=_vis;';
   fs+='#define SKPROJ\nuniform sampler2D projMap;uniform vec4 projK;uniform vec4 projD;varying vec3 vRp;varying vec3 vRn;varying vec3 vVis;\n';
   s.uniforms.projMap={value:tex};s.uniforms.projK={value:new THREE.Vector4(P.K[0],P.K[1],P.K[2],P.SC)};s.uniforms.projD={value:new THREE.Vector4(P.W,P.H,P.V0,P.PW)}}
  s.vertexShader=vs+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+vb);
  s.fragmentShader=fs+s.fragmentShader.replace('#include <opaque_fragment>',SKIN_GLSL.replaceAll('SKC1',c1.toFixed(3)).replaceAll('SKC2',c2.toFixed(3))+'\n#include <opaque_fragment>')};
 m.customProgramCacheKey=()=>'skin3_'+c1+'_'+c2+(P?'_p':'');return m}
const OLM={};function outlineMat(w,zo=0,col=0x1c1118){const key=w+'_'+zo+'_'+col;if(!OLM[key]){const m=new THREE.MeshBasicMaterial({color:col,side:THREE.BackSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed += normalize(normal) * '+w.toFixed(4)+';');if(zo)s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n gl_Position.z += '+zo.toFixed(5)+' * gl_Position.w;')};m.customProgramCacheKey=()=>'ol'+key;OLM[key]=m}return OLM[key]}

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
function makeBones(SP=SPEC){const bones=SP.map(b=>{const x=new THREE.Bone();x.name=b[0];return x});
 SP.forEach((b,i)=>{const p=b[1]?SP[BI[b[1]]]:null;bones[i].position.set(b[2]-(p?p[2]:0),b[3]-(p?p[3]:0),b[4]-(p?p[4]:0));if(p)bones[BI[b[1]]].add(bones[i])});return bones}
function dollRig(look){const geo=dollGeo(look),bones=makeBones(),mat=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:grad,side:THREE.DoubleSide}),mesh=new THREE.SkinnedMesh(geo,mat),rig=new THREE.Group();
 mesh.add(bones[0]);mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));const ol=new THREE.SkinnedMesh(geo,outlineMat(.011));ol.bind(mesh.skeleton,mesh.bindMatrix);
 mesh.frustumCulled=ol.frustumCulled=false;rig.add(mesh,ol);const B={};bones.forEach(b=>B[b.name]=b);return{rig,mats:[mat],B,mesh,ol,look}}

/* ── 세나 5등신 (12/18 「세나부터 SD 고도화」「한 5등신으로」) ──
   키 1.0 = 머리 5개. 뼈 이름·순서는 공통 규격 그대로라 동작 한 벌을 같이 쓴다. 옷 단계 S: 0 갑옷 / 1 갑옷 파손 / 2 옷 찢김 */
const SPEC5=[['root',null,0,0,0],['hips','root',0,.5,0],['spine','hips',0,.56,0],['chest','spine',0,.64,0],['neck','chest',0,.775,0],['head','neck',0,.83,0],
 ['shoulder_L','chest',.035,.74,0],['upper_arm_L','shoulder_L',.1,.735,0],['lower_arm_L','upper_arm_L',.205,.63,0],['hand_L','lower_arm_L',.3,.535,0],
 ['shoulder_R','chest',-.035,.74,0],['upper_arm_R','shoulder_R',-.1,.735,0],['lower_arm_R','upper_arm_R',-.205,.63,0],['hand_R','lower_arm_R',-.3,.535,0],
 ['upper_leg_L','hips',.055,.49,0],['lower_leg_L','upper_leg_L',.06,.265,0],['foot_L','lower_leg_L',.064,.05,0],
 ['upper_leg_R','hips',-.055,.49,0],['lower_leg_R','upper_leg_R',-.06,.265,0],['foot_R','lower_leg_R',-.064,.05,0]];
function capS(a,b,r,sx,sz,bone,col){const A=new THREE.Vector3(...a),Bv=new THREE.Vector3(...b),d=Bv.clone().sub(A),g=new THREE.CapsuleGeometry(r,d.length(),6,14);g.scale(sx,1,sz);
 g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,d.clone().normalize()));g.translate((A.x+Bv.x)/2,(A.y+Bv.y)/2,(A.z+Bv.z)/2);return part(g,bone,col)}
/* 꼭짓점마다 뼈를 고르는 부품 */
function partF(g,fn,col){const n=g.attributes.position.count,p=g.attributes.position,c=new THREE.Color(col),ca=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4);
 for(let i=0;i<n;i++){ca[i*3]=c.r;ca[i*3+1]=c.g;ca[i*3+2]=c.b;si[i*4]=BI[fn(p.getX(i),p.getY(i),p.getZ(i))];sw[i*4]=1}
 g.setAttribute('color',new THREE.BufferAttribute(ca,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));return g}
const V3=a=>new THREE.Vector3(...a);
/* 두께가 줄어드는 관(팔다리) */
function taper(a,b,r1,r2,bone,col,seg=14){const A=V3(a),Bv=V3(b),d=Bv.clone().sub(A),g=new THREE.CylinderGeometry(r2,r1,d.length(),seg,4,true);
 g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,d.clone().normalize()));g.translate((A.x+Bv.x)/2,(A.y+Bv.y)/2,(A.z+Bv.z)/2);return part(g,bone,col)}
/* 돌림체(몸통·치마·갑옷) : prof=[[r,y]...] */
function lathe(prof,sx,sz,fn,col,seg=28,ph0=0,phl=TAU,wave){const g=new THREE.LatheGeometry(prof.map(([r,y])=>new THREE.Vector2(r,y)),seg,ph0,phl);g.scale(sx,1,sz);
 if(wave){const p=g.attributes.position,y0=prof[prof.length-1][1];for(let k=0;k<p.count;k++)if(Math.abs(p.getY(k)-y0)<1e-4){const a=Math.atan2(p.getX(k),p.getZ(k));p.setY(k,y0+wave(a))}g.computeVertexNormals()}
 return partF(g,typeof fn==='string'?()=>fn:fn,col)}
/* 머리카락 한 갈래: 납작하고 끝이 가늘어지는 다발 */
const HEADC=new THREE.Vector3(0,.905,0);
function strand(p0,p1,p2,w0,w1,th,fn,col,n=14){const C=new THREE.QuadraticBezierCurve3(V3(p0),V3(p1),V3(p2)),pos=[],idx=[];
 for(let i=0;i<=n;i++){const t=i/n,P=C.getPoint(t),T=C.getTangent(t),O=P.clone().sub(HEADC);O.y*=.35;O.normalize();const sd=new THREE.Vector3().crossVectors(T,O).normalize(),O2=new THREE.Vector3().crossVectors(sd,T).normalize(),
   w=(w0+(w1-w0)*Math.pow(t,.8))*(t<.12?.55+t/.12*.45:1),h=th*(1-t*.6);
  for(const v of[P.clone().addScaledVector(sd,w),P.clone().addScaledVector(O2,h),P.clone().addScaledVector(sd,-w),P.clone().addScaledVector(O2,-h*.4)])pos.push(v.x,v.y,v.z)}
 for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4,c2=a+4,d=b+4;idx.push(a,c2,b,b,c2,d)}
 idx.push(0,1,2,0,2,3);const e=n*4;idx.push(e,e+2,e+1,e,e+3,e+2);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return partF(g,typeof fn==='string'?()=>fn:fn,col)}
/* 애니 얼굴형: 아래쪽을 좁히고 턱을 살짝 길게 */
function headShape(g,cy,r){const p=g.attributes.position;for(let k=0;k<p.count;k++){const y=p.getY(k),dy=(y-cy)/r;if(dy<0){const s=Math.pow(-dy,1.35);p.setX(k,p.getX(k)*(1-.3*s));p.setZ(k,p.getZ(k)*(1-.08*s)+.01*s);p.setY(k,cy+(y-cy)*1.12)}}g.computeVertexNormals();return g}
const SN={skin:'#ffe8dc',hair:'#f1ead8',hair2:'#d9ccae',metal:'#d3dae4',metal2:'#9aa6b6',blue:'#26387e',blue2:'#1b2860',white:'#f8f6f1',gold:'#dcb85e',black:'#2a2430',eye:'#3a62d6'};
const SENAG={};
const bTorso=(x,y)=>y>.625?'chest':y>.545?'spine':'hips',bHair=(x,y)=>y>.79?'head':'chest';
function senaGeo(S){if(SENAG[S])return SENAG[S];const G=[],k=SN;
 /* 머리 */
 {const g=new THREE.SphereGeometry(.098,36,28);g.scale(.95,1,.97);g.translate(0,.905,0);headShape(g,.905,.098);G.push(part(g,'head',k.skin))}
 for(const m of[1,-1])G.push(ball([.09*m,.89,-.005],.018,'head',k.skin,[.5,1,.8]));
 G.push(taper([0,.765,0],[0,.83,-.004],.026,.023,'neck',k.skin));
 /* 머리카락 */
 {const g=new THREE.SphereGeometry(.108,32,16,0,TAU,0,Math.PI*.47);g.scale(.97,1.02,1.02);g.translate(0,.902,-.008);G.push(part(g,'head',k.hair))}
 [[-.078,.012,.902],[-.052,.016,.886],[-.026,.02,.896],[0,.022,.878],[.026,.02,.89],[.052,.016,.9],[.076,.01,.912]].forEach(([x,dx,y2],i)=>
  G.push(strand([x*.7,1.0,.035],[x*1.08+dx*.4,.985,.105],[x+dx,y2,.098],.024,.003,.009,'head',i%2?k.hair:k.hair2)));
 for(const m of[1,-1]){G.push(strand([.08*m,.95,.045],[.118*m,.86,.06],[.104*m,.66,.045],.03,.004,.01,bHair,k.hair));G.push(strand([.09*m,.95,.0],[.13*m,.83,.01],[.12*m,.62,-.01],.03,.004,.01,bHair,k.hair2))}
 for(let i=0;i<11;i++){const a=(-1+i/5)*1.75,sx=Math.sin(a),cz=-Math.cos(a),L=.44+.05*Math.cos(i*2.1);
  G.push(strand([sx*.075,.985,cz*.06-.01],[sx*.15,.82,cz*.14-.02],[sx*(.15+.02*Math.sin(i)),L,cz*.11-.07],.05,.008,.013,bHair,i%2?k.hair:k.hair2))}
 {const g=new THREE.TorusGeometry(.094,.011,8,30,Math.PI*1.15);g.rotateX(Math.PI/2);g.rotateY(Math.PI*.93);g.rotateX(-.42);g.translate(0,.958,-.012);G.push(part(g,'head',k.hair2))}
 /* 목깃·리본 */
 if(S<2){G.push(lathe([[.028,.77],[.034,.775],[.036,.8],[.028,.805]],1,1,'neck',k.blue,20));
  G.push(ball([0,.765,.045],.016,'chest',k.blue,[1.7,.8,.6]));G.push(strand([.004,.76,.05],[.016,.735,.058],[.02,.7,.06],.009,.006,.003,'chest',k.blue,6));G.push(strand([-.004,.76,.05],[-.014,.735,.058],[-.017,.705,.06],.009,.006,.003,'chest',k.blue,6))}
 /* 몸통(이어진 돌림체) */
 const torso=[[0,.47],[.062,.472],[.088,.5],[.09,.53],[.074,.57],[.064,.6],[.07,.635],[.084,.672],[.086,.705],[.074,.74],[.05,.762],[.027,.775]];
 if(S<2)G.push(lathe(torso,1.12,.8,bTorso,k.blue));
 else{G.push(lathe(torso.slice(0,7),1.12,.8,bTorso,k.skin));G.push(lathe([[.071,.615],[.074,.635],[.088,.672],[.09,.705],[.077,.74],[.052,.762],[.029,.776]],1.12,.8,bTorso,k.blue,28,0,TAU,a=>-.012-.012*Math.abs(Math.sin(a*5))))}
 for(const m of[1,-1])G.push(ball([.036*m,.67,.052],.036,'chest',S<2?k.metal:k.blue,[1,1,.85]));
 if(S<2){G.push(lathe([[.082,.6],[.09,.64],[.098,.675],[.097,.71],[.085,.742],[.062,.762]],1.12,.86,bTorso,k.metal,28,-1.9,3.8));
  G.push(lathe([[.083,.598],[.084,.606]],1.13,.87,'spine',k.gold,28,-1.9,3.8));
  if(S===1)for(const [p0,p1] of [[[.03,.72,.08],[.05,.64,.088]],[[-.02,.69,.088],[-.05,.63,.075]],[[.0,.66,.09],[-.015,.61,.08]]])G.push(capS(p0,p1,.0035,1,1,'chest',k.black))}
 if(S===0)G.push(lathe([[.076,.585],[.094,.55],[.1,.515]],1.12,.86,'spine',k.metal2,28));
 G.push(lathe([[.07,.56],[.073,.565],[.073,.575],[.07,.58]],1.12,.82,'spine',k.black,24));
 {const g=new THREE.BoxGeometry(.022,.02,.01);g.translate(0,.57,.062);G.push(part(g,'spine',k.gold))}
 /* 치마: 앞 오른쪽 트임, 밑단 물결 */
 if(S<2){G.push(lathe([[.074,.565],[.09,.5],[.13,.36],[.17,.22],[.2,.1]],1.08,1,'hips',k.white,32,.12,TAU-.68,a=>.008*Math.sin(a*7)));
  G.push(lathe([[.2,.1],[.202,.086]],1.08,1,'hips',k.gold,32,.12,TAU-.68))}
 else G.push(lathe([[.074,.565],[.09,.5],[.12,.4],[.15,.31]],1.08,1,'hips',k.white,32,.3,TAU-.9,a=>.03*Math.abs(Math.sin(a*4.5))+.012*Math.sin(a*13)));
 G.push(ball([0,.485,0],.068,'hips',k.white,[1.1,.65,.9]));
 /* 팔 */
 for(const m of[1,-1]){const s=m>0?'L':'R',ua='upper_arm_'+s,la='lower_arm_'+s;
  G.push(ball([.1*m,.735,0],.029,ua,S<2?k.blue:k.skin));
  if(S===0){G.push(lathe([[0,.79],[.045,.77],[.058,.74],[.06,.715]],1,1.05,ua,k.metal,20));G.push(lathe([[.045,.75],[.062,.725],[.064,.7]],1,1.05,ua,k.metal2,20))}
  G.push(taper([.1*m,.735,0],[.205*m,.63,0],.027,.02,ua,S<2?k.blue:k.skin));if(S===2)G.push(taper([.1*m,.735,0],[.135*m,.7,0],.03,.027,ua,k.blue));
  G.push(ball([.205*m,.63,0],.02,la,S===0?k.metal:S===1?k.blue:k.skin));
  G.push(taper([.205*m,.63,0],[.29*m,.545,0],S===0?.026:.02,S===0?.022:.015,la,S===0?k.metal:S===1?k.blue:k.skin));
  G.push(ball([.305*m,.528,0],.022,'hand_'+s,S<2?k.blue2:k.skin,[1,1.25,.7]));G.push(ball([.296*m,.535,.015],.008,'hand_'+s,S<2?k.blue2:k.skin,[1,1.6,1]));
  /* 다리 */
  const ul='upper_leg_'+s,ll='lower_leg_'+s;
  G.push(taper([.055*m,.49,0],[.06*m,.27,0],.05,.032,ul,k.skin));G.push(ball([.06*m,.27,0],.032,ll,S<2?k.metal:k.skin));
  G.push(taper([.06*m,.27,0],[.064*m,.06,0],.032,.02,ll,k.skin));G.push(ball([.062*m,.19,-.012],.03,ll,k.skin,[1,1.6,1]));
  if(S<2){G.push(taper([.06*m,.25,0],[.064*m,.06,0],.037,.026,ll,k.metal));G.push(ball([.066*m,.03,.022],.036,'foot_'+s,k.metal,[.95,.75,1.7]))}
  else G.push(ball([.066*m,.03,.022],.032,'foot_'+s,k.black,[.95,.75,1.7]))}
 const M=mergeGeometries(G.map(g=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');if(!g.attributes.normal)g.computeVertexNormals();return g}));if(!M)say('세나 합치기 실패');return SENAG[S]=M}
let FACET=null;
function faceTex(){if(FACET)return FACET;const c=document.createElement('canvas');c.width=512;c.height=384;const g=c.getContext('2d');
 const eye=(cx,f)=>{const cy=214,w=62,h=78;g.save();g.translate(cx,cy);
  g.fillStyle='#fff';g.beginPath();g.ellipse(0,4,w*.62,h*.5,0,0,TAU);g.fill();
  const ig=g.createLinearGradient(0,-h*.45,0,h*.45);ig.addColorStop(0,'#141c48');ig.addColorStop(.45,SN.eye);ig.addColorStop(1,'#9ec2ff');g.fillStyle=ig;g.beginPath();g.ellipse(0,6,w*.42,h*.46,0,0,TAU);g.fill();
  g.fillStyle='#0d1230';g.beginPath();g.ellipse(0,4,w*.18,h*.24,0,0,TAU);g.fill();
  g.fillStyle='#fff';g.beginPath();g.ellipse(-w*.16*f,-h*.14,w*.13,h*.12,0,0,TAU);g.fill();g.globalAlpha=.8;g.beginPath();g.arc(w*.14*f,h*.24,w*.06,0,TAU);g.fill();g.globalAlpha=1;
  g.strokeStyle='#2a1c24';g.lineCap='round';g.lineWidth=11;g.beginPath();g.moveTo(-w*.68*f,h*.02);g.quadraticCurveTo(-w*.1*f,-h*.62,w*.66*f,-h*.26);g.stroke();
  g.lineWidth=7;g.beginPath();g.moveTo(w*.6*f,-h*.28);g.lineTo(w*.8*f,-h*.4);g.stroke();
  g.lineWidth=3;g.beginPath();g.moveTo(-w*.4*f,h*.5);g.quadraticCurveTo(0,h*.58,w*.42*f,h*.46);g.stroke();g.restore()};
 eye(176,1);eye(336,-1);
 g.strokeStyle='#b8aa8c';g.lineWidth=5;g.lineCap='round';for(const [x,f] of[[176,1],[336,-1]]){g.beginPath();g.moveTo(x-40*f,118);g.quadraticCurveTo(x,100,x+36*f,112);g.stroke()}
 g.fillStyle='rgba(255,120,130,.28)';for(const x of[150,362]){g.beginPath();g.ellipse(x,292,36,14,0,0,TAU);g.fill()}
 g.strokeStyle='#8a4a50';g.lineWidth=4;g.beginPath();g.moveTo(240,336);g.quadraticCurveTo(256,346,272,334);g.stroke();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return FACET=t}
function senaFaceGeo(){const g=new THREE.SphereGeometry(.0995,40,24,Math.PI/2-.82,1.64,Math.PI*.36,Math.PI*.42);g.scale(.95,1,.97);g.translate(0,.905,.0012);headShape(g,.905,.0985);
 const n=g.attributes.position.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n;i++){si[i*4]=BI.head;sw[i*4]=1}
 g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));return g}
function senaRig(){const bones=makeBones(SPEC5),mat=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:grad,side:THREE.DoubleSide}),geo=senaGeo(0),mesh=new THREE.SkinnedMesh(geo,mat),rig=new THREE.Group();
 mesh.add(bones[0]);mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));const ol=new THREE.SkinnedMesh(geo,outlineMat(.0045));ol.bind(mesh.skeleton,mesh.bindMatrix);
 const fm=new THREE.MeshBasicMaterial({map:faceTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),face=new THREE.SkinnedMesh(senaFaceGeo(),fm);face.bind(mesh.skeleton,mesh.bindMatrix);
 [mesh,ol,face].forEach(o=>o.frustumCulled=false);rig.add(mesh,ol,face);const B={};bones.forEach(b=>B[b.name]=b);
 return{rig,mats:[mat],B,setStage:s=>{const g=senaGeo(s);mesh.geometry=g;ol.geometry=g},rapier:1}}
function rapier(){const g=new THREE.Group(),bl=new THREE.Mesh(new THREE.BoxGeometry(.008,.014,.5),toonC(0xe8eef6));bl.position.z=.3;const gd=new THREE.Mesh(new THREE.TorusGeometry(.03,.006,6,16),toonC(0xd9b55c));gd.position.z=.05;
 const gr2=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,.07,8),toonC(0x3a2a20));gr2.rotation.x=Math.PI/2;gr2.position.z=0;g.add(bl,gd,gr2);return g}

/* ── 실제 모델(GLB) ── */
const MODELS={};
async function loadModel(id){if(id in MODELS)return MODELS[id];try{const g=await new GLTFLoader().loadAsync('models/'+id+'.glb');const P=g.scene.userData&&g.scene.userData.sd3d_rig&&g.scene.userData.sd3d_rig.proj;if(P){const u='models/'+P.tex,t=await new THREE.TextureLoader().loadAsync(u);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.needsUpdate=true;_projTex[u]=t}MODELS[id]=g.scene}catch(e){MODELS[id]=null}return MODELS[id]}
/* 모델이 GLB scene extras(sd3d_rig)로 자기 설정을 낸다(12/18 세나 3D): ol=외곽선 두께·zo=외곽선 깊이 밀기(살 비침 방지)·skin=피부 셰이더·proj=참고 그림 칠 옮기기(아틀라스 models/<id>_proj.png)·olc=외곽선 색·rapier=레이피어(키 1.22)·notint=머리색 물들이기 안 함 */
function glbRig(src,tint){const X=(src.userData&&src.userData.sd3d_rig)||{},OW=X.ol||.011;if(X.notint)tint=null;const rig=SkeletonUtils.clone(src),mats=[],B={},add=[];rig.traverse(o=>{if(o.isBone)B[o.name]=o;
  if(o.isSkinnedMesh){const m0=o.material,m=new THREE.MeshToonMaterial({map:m0.map||null,color:m0.map?0xffffff:m0.color,vertexColors:!!o.geometry.attributes.color&&!m0.map,gradientMap:grad});if(X.keepmat){m.side=m0.side;m.transparent=m0.transparent;m.alphaTest=m0.alphaTest;m.depthWrite=!m0.transparent;const k=/^nol_(\d)/.exec(o.name);if(k)o.renderOrder=1+ +k[1]}if(tint)m.color.multiply(new THREE.Color(tint));if(X.skin&&/^(body|head)/.test(o.name))skinMat(m,{proj:X.proj,base:'models/'});
   o.material=m;o.frustumCulled=false;mats.push(m);const ol=new THREE.SkinnedMesh(o.geometry,outlineMat(OW,X.zo||0,X.olc?new THREE.Color(X.olc).getHex():0x1c1118));ol.frustumCulled=false;if(!/^nol_/.test(o.name))add.push([o,ol])}});
 add.forEach(([o,ol])=>{o.parent.add(ol);ol.position.copy(o.position);ol.quaternion.copy(o.quaternion);ol.scale.copy(o.scale);ol.bind(o.skeleton,o.bindMatrix)});
 /* 12/21 파손 단계: 메쉬 이름 끝 _st012 = 그 단계에서만 보임(0 멀쩡 1 장비 파손 2 옷 찢김). ?stg=1 검사용 */const SG=[];add.forEach(([o,ol])=>{const k=/_st(\d+)$/.exec(o.name);if(k)SG.push([o,ol,k[1]])});const setStage=SG.length?s=>SG.forEach(([o,ol,k])=>{o.visible=ol.visible=k.includes(String(s))}):null;if(setStage)setStage(q.get('stg')||0);
 const miss=SPEC.filter(b=>!B[b[0]]).map(b=>b[0]);if(miss.length)say('모델에 없는 뼈: '+miss.join(','));return{rig,mats,B,setStage,rapier:X.rapier?1:0,hs:X.hs||0}}

/* ── 장면 ── */
const W=RTB.W/100,D=RTB.H/100,canvas=$('#gl');
let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:FZ})}catch(e){say('WebGL 을 열 수 없습니다: '+e.message);throw e}
renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.setClearColor(0x000000,0);const scene=new THREE.Scene();scene.fog=new THREE.Fog('#120e16',22,46);
const cam=new THREE.PerspectiveCamera(30,1,.1,120);
scene.add(new THREE.HemisphereLight(0xffffff,0x665577,1.25));const sun=new THREE.DirectionalLight(0xfff2dd,1.7);sun.position.set(3,9,6);scene.add(sun);const rim=new THREE.DirectionalLight(0xb89cff,1.3);rim.position.set(-5,6,-7);scene.add(rim);
/* 바닥·맵 엔진(12/18 確 「맵은 대충 엔진만, 게임 만들면서 완성」)
   맵 = 테마(바닥 그리는 법) + 조각 목록(성벽·문·탑·나무·바위·천막·횃불…)을 씨앗(seed)으로 다시 배치. 조각은 싸우는 판 바깥 테두리에만 놓아 길을 막지 않는다.
   상황 3가지：atk 우리가 쳐들어감(적 성채 앞, 적 쪽 뒤에 성벽·문) / def 우리가 공격받음(우리 소굴 앞, 우리 쪽 뒤에 동굴 벽·방책) / field 야전(풀밭·숲·바위). arena=옛 투기장(시험용)
   테마·조각을 늘리려면 MAPS 에 한 줄, PIECE 에 함수 하나. CG 가 뜨면 바닥이 반투명해져 뒤의 CG 가 비친다 */
const GROUND=[],PROPS=[];
const MAPK=q.get('map')||(q.get('own')?'field':'arena');
const MAPS={
 arena:{g0:'#5a4c46',g1:'#2c2630',tile:'stone',edge:'#c8a0ff',fog:'#120e16',L:[]},
 field:{g0:'#6b7444',g1:'#3e4a2c',tile:'grass',edge:'#f5e2ab',fog:'#1a1a14',L:[['tree',26,'all'],['rock',8,'all'],['flag',3,'own'],['flagf',3,'foe']]},
 atk:{g0:'#6a6048',g1:'#3a3228',tile:'dirt',edge:'#ff9a86',fog:'#1a1210',L:[['wall',1,'foe'],['gate',1,'foe'],['tower',2,'foe'],['torch',6,'foe'],['tent',3,'own'],['rock',6,'side'],['tree',8,'side']]},
 def:{g0:'#4a4250',g1:'#221c28',tile:'cave',edge:'#c8a0ff',fog:'#0e0a12',L:[['cave',1,'own'],['palis',1,'own'],['torch',6,'own'],['crys',6,'side'],['rock',10,'side'],['flagf',3,'foe']]}};
const MP=MAPS[MAPK]||MAPS.arena;scene.fog.color.set(MP.fog);
{let sd=+(q.get('mseed')||7);const R=()=>(sd=(sd*16807)%2147483647)/2147483647;const c=document.createElement('canvas');c.width=1500;c.height=900;const g=c.getContext('2d');
 const gr=g.createRadialGradient(750,450,80,750,450,880);gr.addColorStop(0,MP.g0);gr.addColorStop(1,MP.g1);g.fillStyle=gr;g.fillRect(0,0,1500,900);
 if(MP.tile==='stone'){for(let y=0;y<900;y+=60){const off=(y/60)%2?45:0;for(let x=-90;x<1500;x+=90){const v=R()*26-13,w=86-R()*6,h=56-R()*5;g.fillStyle=`rgba(${120+v},${108+v},${104+v},.22)`;g.beginPath();g.roundRect(x+off+2,y+2,w,h,7);g.fill();
   if(R()<.18){g.strokeStyle='rgba(20,14,18,.45)';g.lineWidth=1.4;g.beginPath();let px=x+off+10+R()*60,py=y+8+R()*30;g.moveTo(px,py);for(let k=0;k<4;k++){px+=R()*18-4;py+=R()*14-2;g.lineTo(px,py)}g.stroke()}}}
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;for(let y=0;y<=900;y+=60){g.beginPath();g.moveTo(0,y);g.lineTo(1500,y);g.stroke()}
  g.save();g.translate(750,450);g.strokeStyle='rgba(245,226,171,.13)';g.lineWidth=5;g.beginPath();g.arc(0,0,190,0,TAU);g.stroke();g.restore()}
 else{const pal={grass:[[60,90,40],[110,130,70],[90,80,50]],dirt:[[110,90,60],[80,64,44],[140,120,90]],cave:[[70,60,80],[40,34,48],[100,90,110]]}[MP.tile];
  for(let i=0;i<1400;i++){const [r,gg,b]=pal[Math.floor(R()*3)];g.fillStyle=`rgba(${r},${gg},${b},${.08+R()*.1})`;g.beginPath();g.ellipse(R()*1500,R()*900,6+R()*34,4+R()*16,R()*3,0,TAU);g.fill()}
  if(MP.tile==='grass')for(let i=0;i<900;i++){g.strokeStyle=`rgba(${150+R()*60},${170+R()*50},90,.18)`;g.lineWidth=1.2;const x=R()*1500,y=R()*900;g.beginPath();g.moveTo(x,y);g.lineTo(x+R()*4-2,y-5-R()*6);g.stroke()}
  if(MP.tile==='dirt'){g.strokeStyle='rgba(60,44,30,.35)';g.lineWidth=60;g.beginPath();g.moveTo(0,450);g.bezierCurveTo(500,380,1000,520,1500,450);g.stroke();for(let i=0;i<40;i++){g.strokeStyle='rgba(40,30,20,.3)';g.lineWidth=3;const y=430+R()*40;g.beginPath();g.moveTo(R()*1500,y);g.lineTo(R()*1500,y+R()*10-5);g.stroke()}}
  if(MP.tile==='cave')for(let i=0;i<30;i++){g.strokeStyle='rgba(15,10,20,.45)';g.lineWidth=1.6;g.beginPath();let px=R()*1500,py=R()*900;g.moveTo(px,py);for(let k=0;k<6;k++){px+=R()*40-20;py+=R()*40-20;g.lineTo(px,py)}g.stroke()}}
 const vg=g.createRadialGradient(750,450,300,750,450,900);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,6,14,.55)');g.fillStyle=vg;g.fillRect(0,0,1500,900);
 g.shadowColor=MP.edge;g.shadowBlur=18;g.strokeStyle=MP.edge;g.globalAlpha=.75;g.lineWidth=6;g.setLineDash([30,18]);g.strokeRect(9,9,1482,882);g.globalAlpha=1;
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const f=new THREE.Mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshBasicMaterial({map:t,transparent:true}));f.rotation.x=-Math.PI/2;f.position.set(W/2,0,D/2);scene.add(f);
 const o=new THREE.Mesh(new THREE.PlaneGeometry(W+60,D+60),new THREE.MeshBasicMaterial({color:new THREE.Color(MP.g1).multiplyScalar(.55),transparent:true}));o.rotation.x=-Math.PI/2;o.position.set(W/2,-.01,D/2);scene.add(o);GROUND.push(f,o);
 /* 조각 */
 const T=c=>new THREE.MeshToonMaterial({color:c,gradientMap:grad}),OLm=outlineMat(.02),put=(m,x,y,z,ol=1)=>{m.position.set(x,y,z);scene.add(m);if(ol){const l=new THREE.Mesh(m.geometry,OLm);l.position.copy(m.position);l.rotation.copy(m.rotation);l.scale.copy(m.scale);scene.add(l)}return m};
 const PIECE={
  tree:(x,z)=>{const s=.8+R()*.7;put(new THREE.Mesh(new THREE.CylinderGeometry(.06*s,.09*s,.5*s,6),T(0x5a3e2a)),x,.25*s,z);put(new THREE.Mesh(new THREE.ConeGeometry(.42*s,1.1*s,7),T(R()<.5?0x2f5a2c:0x3a6a34)),x,.95*s,z)},
  rock:(x,z)=>{const s=.25+R()*.45,m=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0),T(0x7a7470));m.scale.y=.6;m.rotation.y=R()*3;put(m,x,s*.3,z)},
  crys:(x,z)=>{const m=new THREE.Mesh(new THREE.OctahedronGeometry(.18+R()*.2),new THREE.MeshBasicMaterial({color:0xc9a6ff}));m.scale.y=2;put(m,x,.35,z,0);PROPS.push(m)},
  flag:(x,z,col=0xc9a24a)=>{put(new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.6,6),T(0x5a4030)),x,.8,z);const fl=new THREE.Mesh(new THREE.PlaneGeometry(.5,.32),new THREE.MeshToonMaterial({color:col,gradientMap:grad,side:THREE.DoubleSide}));put(fl,x+.25,1.4,z,0)},
  flagf:(x,z)=>PIECE.flag(x,z,0xb8403a),
  torch:(x,z)=>{put(new THREE.Mesh(new THREE.CylinderGeometry(.03,.04,1,6),T(0x4a3426)),x,.5,z);put(new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),new THREE.MeshBasicMaterial({color:0xffb050})),x,1.05,z,0);const L=new THREE.PointLight(0xff9a40,1.2,3.5);L.position.set(x,1.2,z);scene.add(L)},
  tent:(x,z)=>{const m=new THREE.Mesh(new THREE.ConeGeometry(.6,.9,4),T(0xa08a60));m.rotation.y=Math.PI/4;put(m,x,.45,z)},
  wall:(x,z,side)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.5,1.6,D+2),T(0x8a8478));put(m,x,.8,D/2);for(let k=-1;k<=D+1;k+=.6)put(new THREE.Mesh(new THREE.BoxGeometry(.56,.3,.3),T(0x8a8478)),x,1.75,k)},
  gate:(x,z)=>{put(new THREE.Mesh(new THREE.BoxGeometry(.56,1.3,1.4),T(0x5a3e2a)),x,.65,D/2)},
  tower:(x,z)=>{const s=R()<.5?1:-1,zz=s>0?.3:D-.3;put(new THREE.Mesh(new THREE.CylinderGeometry(.55,.6,2.6,10),T(0x9a9488)),x,1.3,zz);put(new THREE.Mesh(new THREE.ConeGeometry(.7,.8,10),T(0x8a3a30)),x,3,zz)},
  cave:(x,z)=>{for(let k=-1;k<=D+1;k+=.7){const m=new THREE.Mesh(new THREE.DodecahedronGeometry(.7+R()*.4,0),T(0x4a4252));m.scale.y=1.6+R();put(m,x+R()*.4,.8,k)}put(new THREE.Mesh(new THREE.CircleGeometry(.9,20),new THREE.MeshBasicMaterial({color:0x060408})),x+.5,.9,D/2,0).rotation.y=-Math.PI/2},
  palis:(x,z)=>{for(let k=.2;k<D;k+=.22){if(Math.abs(k-D/2)<.7)continue;const m=new THREE.Mesh(new THREE.ConeGeometry(.08,.9,5),T(0x7a5a3a));m.rotation.z=(x<W/2?-1:1)*.35;put(m,x,.4,k)}}};
 /* 자리: own=우리 쪽(왼쪽) 뒤, foe=적 쪽(오른쪽) 뒤, side=위아래 가장자리, all=판 바깥 전부 */
 const spot=w=>{if(w==='own')return[-.6-R()*.8,R()*D];if(w==='foe')return[W+.6+R()*.8,R()*D];if(w==='side')return[R()*W,R()<.5?-.5-R()*1.2:D+.5+R()*1.2];const k=R();return k<.25?spot('own'):k<.5?spot('foe'):spot('side')};
 for(const [k,n,w] of MP.L)for(let i=0;i<n;i++){if(k==='wall'||k==='gate'||k==='cave'||k==='palis'){PIECE[k](w==='own'?(k==='palis'?.0-.25:-1.2):(k==='palis'?W+.25:W+1.2),0);continue}if(k==='tower'){PIECE.tower(w==='own'?-1.2:W+1.2,0);continue}const [x,z]=spot(w);PIECE[k](x,z)}
 if(MAPK==='arena'){const sm=T(0x6a6070),cm=new THREE.MeshBasicMaterial({color:0xc9a6ff}),pg=new THREE.CylinderGeometry(.2,.26,1.5,8),cg=new THREE.OctahedronGeometry(.16);
  for(const [x,z] of [[-.5,-.5],[W/2,-.7],[W+.5,-.5],[-.7,D/2],[W+.7,D/2]]){const p=new THREE.Mesh(pg,sm);p.position.set(x,.75,z);const k=new THREE.Mesh(cg,cm);k.position.set(x,1.75,z);const l=new THREE.Mesh(pg,outlineMat(.02));l.position.copy(p.position);scene.add(p,k,l);PROPS.push(k)}}}
/* 카메라: 싸움이 벌어지는 곳을 따라가며 당겨 잡는다(캐릭터가 크게 보이게) */
const camT=new THREE.Vector3(W/2,.3,D/2),camDir=new THREE.Vector3();let camD=18,camPort=false,shakeT=0,stopT=0,cgK=0;
/* ?fol=sena : 그 캐릭터만 따라가는 가까운 카메라(검사·영상용) */const FOL=q.get('fol');
function camBox(){if(FOL&&st){const V=VS.find(v=>v.f.id===FOL);if(V&&!V.u.down){const x=V.u.x/100,z=V.u.y/100;return{x0:x-.55,x1:x+.55,z0:z-.35,z1:z+.35,top:1.35}}}let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,top=1.3;const inc=(x,z,r)=>{x0=Math.min(x0,x-r);x1=Math.max(x1,x+r);z0=Math.min(z0,z-r);z1=Math.max(z1,z+r)};
 if(st){st.U.forEach(u=>{if(!u.down){inc(u.x/100,u.y/100,u.boss?.8:.4);if(u.boss)top=2.3}});st.tele.forEach(t=>{if(t.k!=='line')inc(t.x/100,t.y/100,Math.min(1.1,t.r/100))})}
 if(x0>x1){x0=0;x1=W;z0=0;z1=D}const mx=Math.max(0,(3.8-(x1-x0))/2),mz=Math.max(0,(2.8-(z1-z0))/2);return{x0:x0-mx,x1:x1+mx,z0:z0-mz,z1:z1+mz,top}}
function camFit(b){const T=new THREE.Vector3((b.x0+b.x1)/2,.35,(b.z0+b.z1)/2),pts=[];for(const x of[b.x0,b.x1])for(const z of[b.z0,b.z1])for(const y of[0,b.top])pts.push(new THREE.Vector3(x,y,z));
 const ok=d=>{cam.position.copy(T).addScaledVector(camDir,d);cam.lookAt(T);cam.updateMatrixWorld();for(const p of pts){const v=p.clone().project(cam);if(Math.abs(v.x)>.95||v.y>.82||v.y<(camPort?-.62:-.7))return false}return true};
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
/* 12/21 CG 후보: 파손=cg/<id>/BT1·BT2 → _battle/<id>, 사망=cg/<id>/DS1_dead → BT3_down. 없는 그림은 건너뜀 */const cgPic=(V,stage)=>{const d=`../cg/${V.f.id}/`;return stage>=3?[d+'DS1_dead.webp',d+BT[3]+'.webp']:[d+BT[stage]+'.webp',`../cg/x_battle/${V.f.id}.webp`]};const CGOK={};function cgTry(L,c){const s=L[0];if(!s)return;if(CGOK[s]===1){c.src=s;cgPush(c);return}if(CGOK[s]===0)return cgTry(L.slice(1),c);const im=new Image();im.onload=()=>{CGOK[s]=1;c.src=s;cgPush(c)};im.onerror=()=>{CGOK[s]=0;cgTry(L.slice(1),c)};im.src=s}
const WOLFI='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#1a1612"/><text x="32" y="45" font-size="38" text-anchor="middle" fill="#d8b56c" font-family="serif">狼</text></svg>');let OWNID=[],PRISID=[],PRISN=[],st=null,VS=[],spd=1,cgOn=null,cgQ=[],evI=0,endT=0,TEL=new Map(),FX=[],seenFx=new WeakSet(),tNow=0;
const ov=$('#ov'),bar=$('#bar');
function weapon(ty,boss){const m=new THREE.MeshToonMaterial({color:boss?0x4a3a30:ty==='mag'?0x8a5a2a:0xdfe6f0,gradientMap:grad}),g=new THREE.Group();
 if(boss){const a=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.5),m);a.position.z=.22;const b=new THREE.Mesh(new THREE.BoxGeometry(.04,.26,.2),new THREE.MeshToonMaterial({color:0xb8c0c8,gradientMap:grad}));b.position.set(0,0,.42);g.add(a,b)}
 else if(ty==='mag'){const a=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.62,8),m);a.position.y=.12;const o=new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),new THREE.MeshBasicMaterial({color:0x9fd8ff}));o.position.y=.45;g.add(a,o)}
 else{const L=ty==='agi'?.2:.36,a=new THREE.Mesh(new THREE.BoxGeometry(.018,.05,L),m);a.position.z=L/2+.04;const h=new THREE.Mesh(new THREE.BoxGeometry(.07,.025,.025),new THREE.MeshToonMaterial({color:0x8a6a2a,gradientMap:grad}));h.position.z=.04;g.add(a,h)}
 return g}
async function newBattle(){VS.forEach(V=>{scene.remove(V.g);V.hp.remove()});VS=[];TEL.forEach(m=>scene.remove(m));TEL.clear();FX.forEach(f=>scene.remove(f.o));FX=[];ov.innerHTML='';cgQ=[];cgHide();$('#res').className='';
 const A=clamp(+(q.get('a')||5),1,10),B=clamp(+(q.get('b')||1),1,10),boss=B===1&&q.get('boss')!=='0',mk=(r,i)=>({...r,hp0:900,atk:62,iv:1.25});
 /* 부대전에서 넘어올 때(12/18 확): own=살아남은 히로인, hp=남은 체력%, pris=포로(전멸한 부대의 히로인 — 남작 곁에 묶여 있고 이기면 구출). 적 장수는 별동대전에만 나온다 */
 const ONM=decodeURIComponent(q.get('onm')||'').split(','),OWN=(q.get('own')||'').split(',').filter(Boolean),HP=(q.get('hp')||'').split(',').map(Number),PRIS=(q.get('pris')||'').split(',').filter(Boolean);
 const PW=(q.get('pw')||'').split(',').map(Number),FXQ=+(q.get('fx')||1),BNM=q.get('bnm')?decodeURIComponent(q.get('bnm')):'';
 const own=(OWN.length?OWN.map((id,i)=>({...(ROSTER.find(r=>r.id===id)||{...ROSTER[i%ROSTER.length],id,nm:ONM[i]||id}),hpf:HP[i]?Math.max(.15,HP[i]/100):1,pw:PW[i]||1})):ROSTER.slice(0,A)).map(r=>{const m=mk(r),p=Math.max(.4,Math.min(3,r.pw||1));return{...m,hp0:Math.round(m.hp0*Math.sqrt(p)),atk:Math.round(m.atk*Math.sqrt(p)),hpf:r.hpf}});
 const NG=boss?clamp(+(q.get('gen')==null?(OWN.length?9:0):q.get('gen')),0,9):0,GEN=[{id:'gen_orc',nm:'오크 장수',mon:1,k:'orc',ty:'str',hp0:900,atk:40,iv:1.35,look:{hair:'#2a2a22',cloth:'#4a4a52',skin:'#6f8f58',eye:'#ffd040',horn:1,sock:'#2a2a22',shoe:'#221810'}},{id:'gen_gob',nm:'고블린 주술 장수',mon:1,k:'gob',ty:'mag',hp0:600,atk:45,iv:1.6,look:{hair:'#3a3a2a',cloth:'#4a2a5a',skin:'#8bbf4a',eye:'#ff6040',sock:'#2a2a22',shoe:'#221810'}},{id:'gen_wlf',nm:'늑대 기수 장수',mon:1,k:'wlf',ty:'agi',hp0:700,atk:40,iv:1,look:{hair:'#8a8a90',cloth:'#3a3030',skin:'#c8a890',eye:'#ffd040',tail:1,sock:'#2a2a22',shoe:'#221810'}}];
 /* 12/18：간수장（늑대인간）も別働隊戦に出る。強さ＝本編のレベル（mep） */if(q.get('mep')){const p=Math.max(.4,Math.min(6,+q.get('mep')||1)),m=mk({id:'warden',nm:'간수장',ty:'str',look:{hair:'#9a9aa2',cloth:'#2a2a30',cloth2:'#44444c',eye:'#ffd040'}});own.push({...m,hp0:Math.round(m.hp0*Math.sqrt(p)),atk:Math.round(m.atk*Math.sqrt(p)),hpf:1,pimg:WOLFI})}
 /* 12/18 確：별동대전은 10 대 10 — 남작+장수 9 */const foe=boss?[{...BARON,nm:BNM||BARON.nm},...Array.from({length:NG},(_,i)=>({...GEN[i%3],id:GEN[i%3].id+i,nm:GEN[i%3].nm+(i>2?' '+(1+Math.floor(i/3)):'')}))]:Array.from({length:B},(_,i)=>mk(ROSTER[ROSTER.length-1-i]));if(FXQ!==1)foe.forEach(f=>{f.hp0=Math.round(f.hp0*FXQ);f.atk=Math.round(f.atk*Math.sqrt(FXQ))});
 OWNID=OWN.slice();PRISID=PRIS.slice();PRISN=PRIS.map(id=>(ROSTER.find(r=>r.id===id)||{nm:id}).nm);{let pb=$('#pris');if(!pb){pb=document.createElement('div');pb.id='pris';document.body.appendChild(pb)}pb.innerHTML=PRIS.map(id=>`<span><img src="../cg/${id}/_portrait.webp" alt="">${(ROSTER.find(r=>r.id===id)||{nm:id}).nm}<small>포로 · 남작 곁</small></span>`).join('');pb.style.display=PRIS.length?'':'none'}
 st=RTB.skMake(own,foe,{seed:+(q.get('seed')||7)});evI=0;endT=0;tNow=0;const F=[...own,...foe],mdl=q.get('model')||'standin';
 for(let i=0;i<st.U.length;i++){const u=st.U[i],f=F[i],src=await loadModel(MODELS[f.id]!==undefined?f.id:(await loadModel(f.id))?f.id:mdl),SM=f.id==='sena'&&q.get('senam')?await loadModel(q.get('senam')):null,R=SM?Object.assign(glbRig(SM,null),{rapier:1}):f.id==='sena'&&!MODELS.sena&&q.get('sena')!=='0'?senaRig():src&&!f.boss&&q.get('doll')!=='1'?glbRig(src,q.get('tint')==='0'?null:new THREE.Color(f.look.hair).lerp(new THREE.Color('#ffffff'),.55)):dollRig(f.look);
  const g=new THREE.Group(),h=u.boss?2.5:u.mon?1.35:R.hs||(R.rapier?1.22:.95);R.rig.scale.setScalar(h);g.add(R.rig);if(u.mon&&R.B.head)R.B.head.scale.setScalar(u.boss?.68:.62)/* 12/21 머리 큰 몬스터가 히로인을 가려서 줄임 */;
  const sh=new THREE.Mesh(new THREE.CircleGeometry(.24*h,24),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.32,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.012;g.add(sh);const rg=new THREE.Mesh(new THREE.RingGeometry(.25*h,.29*h,32),new THREE.MeshBasicMaterial({color:u.side?0xff7a66:0xf5e2ab,transparent:true,opacity:.75,depthWrite:false}));rg.rotation.x=-Math.PI/2;rg.position.y=.016;g.add(rg);
  if(R.rapier)R.B.hand_R.add(rapier());else{if(R.B.hand_R)R.B.hand_R.add(weapon(u.ty,u.boss));if(u.ty==='agi'&&!u.mon&&R.B.hand_L)R.B.hand_L.add(weapon('agi'))}
  const mixer=new THREE.AnimationMixer(R.rig),act={};CLIPS.forEach(c=>act[c.name]=mixer.clipAction(c));
  const hp=document.createElement('div');hp.className='hp '+(u.side?'foe':'own')+(u.boss?' big':'');hp.innerHTML='<i></i>';ov.appendChild(hp);
  const V={u,f,g,R,h,mixer,act,cur:null,lock:0,now:0,pcd:u.cd,phit:0,yaw:Math.PI/2-u.fa,hp};g.rotation.y=V.yaw;scene.add(g);VS.push(V);play(V,'idle')}
 bar.className=A>6?'n6':'';bar.innerHTML=VS.filter(V=>!V.u.side).map(V=>`<button class="sk t${V.u.ty}" data-u="${V.u.id}"><img src="${V.f.pimg||'../cg/'+V.f.id+'/_portrait.webp'}" alt=""><i>${TYN[V.u.ty]}</i><u><s></s></u></button>`).join('');
 const bs=VS.find(V=>V.u.boss);$('#boss').className=bs?'on':'';if(bs)$('#boss b').textContent=bs.u.nm;fitCam()}
function play(V,name,once){if(V.cur===name&&!once)return;const a=V.act[name],p=V.act[V.cur];a.reset();a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,Infinity);a.clampWhenFinished=!!once;a.fadeIn(.07).play();if(p&&p!==a)p.fadeOut(.07);
 V.cur=name;V.lock=once?V.now+(name==='down'?1e9:a.getClip().duration*.94):0}
function syncUnit(V,dt){const u=V.u;V.now+=dt;{const s=u.down?2:Math.min(2,u.stage||0);if(V.stg!==s){V.stg=s;if(V.R.setStage)V.R.setStage(s);else if(V.R.mesh){const g=dollGeo({...V.R.look,st:s});V.R.mesh.geometry=g;V.R.ol.geometry=g}}}V.g.position.set(u.x/100,0,u.y/100);let d=Math.PI/2-u.fa-V.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));V.yaw+=d*Math.min(1,dt*14);V.g.rotation.y=V.yaw;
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
const cg=$('#cg'),cgt=$('#cgt');let cgT=0,cgLeft=0,cgGap=0;/* 12/21 CG 시간은 전투 시계로(녹화에서도 같은 길이) */
function cgShow(c){cgOn=c;cg.querySelector('img').src=c.src;cg.className='on '+c.c;cgt.querySelector('b').textContent=c.nm;cgt.querySelector('em').textContent=c.t;cgt.className='on '+c.c;cgLeft=FZ?1e9:2.6}
function cgHide(){cg.className='';cgt.className='';cgOn=null;cgGap=.35}
function cgPush(c){if(cgOn&&cgOn.id===c.id){cgShow(c);return}const k=cgQ.findIndex(x=>x.id===c.id);if(k>=0){cgQ[k]=c;return}if(cgOn){if(cgQ.length<2)cgQ.push(c)}else cgShow(c)}
function events(){for(;evI<st.ev.length;evI++){const e=st.ev[evI],V=VS.find(v=>v.u.id===e.f);if(!V)continue;const u=V.u,x=u.x/100,z=u.y/100;
  if(e.k==='ult'){play(V,'ult',1);num(x,V.h+.5,z,u.mon?'포효':SKULT[u.ty],'say')}
  else if(e.k==='cut')num(x,V.h+.5,z,'끊었다','say');
  else{if(e.k==='brk'&&!u.mon)breakFx(V);if(!NOCG&&!u.mon&&(e.k==='brk'||e.k==='down')){const stg=e.k==='brk'?e.stage:3;cgTry(cgPic(V,stg),{id:u.id,nm:u.nm,t:e.k==='brk'?SQBRK[e.stage]:'쓰러졌다',c:u.side?'foe':'own'})}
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
function cgFade(dt){cgK+=((cgOn?1:0)-cgK)*(dt>=9?1:Math.min(1,dt*5));if(dt<9){if(cgOn){cgLeft-=dt;if(cgLeft<=0)cgHide()}else if(cgQ.length){cgGap-=dt;if(cgGap<=0)cgShow(cgQ.shift())}}}/* 12/21 바닥 반투명 대신 위에 컷인 카드 */
function visuals(dt){VS.forEach(V=>syncUnit(V,dt));syncTele();camUpdate(dt);spawnFx();stepFx(dt);PROPS.forEach(k=>k.rotation.y+=dt*1.4);cgFade(dt);hud()}
/* 영상 뽑기용 ?rec=1 : 실시간 대신 __rec(ms) 한 번에 한 장면씩 진행·그리기 */let _rt=0;window.__rec=ms=>{frame(_rt+=ms);const im=document.getElementById('recim')||Object.assign(document.createElement('img'),{id:'recim'});im.style.cssText='position:fixed;inset:0;width:100%;height:100%';if(!im.parentNode)canvas.after(im);im.src=canvas.toDataURL('image/png')/*투명 유지: 뒤의 CG가 비치게*/;return im.decode()};
function frame(ts){if(!REC)requestAnimationFrame(frame);const dt=Math.min(.05,(ts-last)/1000||0);last=ts;if(!st)return;
 if(!FZ){let k=1;if(stopT>0){stopT-=dt;k=.08}if(!st.over)for(let i=0;i<spd;i++)RTB.skStep(st,dt*k);events();visuals(dt*spd*k);
  if(st.over&&!cgOn){endT+=dt;if(endT>1.6&&!$('#res').className){if(q.get('real')){try{sessionStorage.setItem('majo_war_det',JSON.stringify({w:st.over.win===0,own:st.U.filter(u=>u.side===0).map((u,i)=>({id:OWNID[i],down:!!u.down})).filter(o=>o.id),pris:PRISID.map(id=>({id,st:st.over.win===0?'resc':'lost'}))}))}catch(e){}document.querySelectorAll('#res .ret').forEach(a=>a.href='../index.html?wres=1');document.querySelectorAll('#res [data-a=new]').forEach(b=>b.remove())}$('#res h1').textContent=st.over.win===0?'승리':'패배';if(PRISN.length){const p=$('#pris');p.querySelectorAll('small').forEach(s=>s.textContent=st.over.win===0?'구출':'끌려갔다');p.classList.add(st.over.win===0?'ok':'no')}$('#res').className='on'+(st.over.win===0?'':' lose')}}}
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
/* 검사·보여주기: ?show=sena | senaface */
async function show(){const w=innerWidth,h=innerHeight,face=q.get('show')==='senaface';scene.fog=null;GROUND.forEach(o=>o.visible=false);PROPS.forEach(o=>o.visible=false);scene.children.filter(o=>o.isMesh&&o.geometry&&o.geometry.type==='CylinderGeometry').forEach(o=>o.visible=false);
 renderer.setSize(w,h,false);document.body.classList.add('fz');$('#top').style.display='none';
 const fl=new THREE.Mesh(new THREE.CircleGeometry(3,48),new THREE.MeshBasicMaterial({color:0x2a2232}));fl.rotation.x=-Math.PI/2;scene.add(fl);
 const L=face?[[0,'idle',.3,0,.15]]:[[0,'idle',.2,-1.05,.25],[0,'atk_agi',.42,-.35,.5],[1,'hit',.2,.35,-.2],[2,'idle',.6,1.05,-.35]];
 for(const [s,cl,t,x,yaw] of L){const R=senaRig();R.setStage(s);R.B.hand_R.add(rapier());const g=new THREE.Group();g.add(R.rig);g.position.set(x,0,0);g.rotation.y=yaw;scene.add(g);
  const sh=new THREE.Mesh(new THREE.CircleGeometry(.2,24),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.set(x,.003,0);scene.add(sh);
  const m=new THREE.AnimationMixer(R.rig),c0=CLIPS.find(c=>c.name===cl);m.clipAction(c0).play();m.setTime(t*c0.duration);
  if(!face){const v=new THREE.Vector3(x,-.08,0);g.userData.lab=[v,['갑옷','갑옷','장비 파손','옷 찢김'][L.indexOf(L.find(a=>a[3]===x))]]}}
 cam.fov=face?18:24;cam.aspect=w/h;cam.updateProjectionMatrix();if(face){cam.position.set(.05,.9,.62);cam.lookAt(0,.86,0)}else{cam.position.set(0,.72,3.3);cam.lookAt(0,.5,0)}cam.updateMatrixWorld();
 if(!face)scene.children.forEach(g=>{if(g.userData.lab){const [v,t]=g.userData.lab,p=v.clone().project(cam),e=document.createElement('span');e.textContent=t;e.style.cssText=`position:fixed;left:${(p.x+1)/2*w}px;top:${(1-p.y)/2*h}px;transform:translate(-50%,0);color:#f5e2ab;font:700 15px Pretendard,sans-serif;z-index:5`;document.body.appendChild(e)}});
 renderer.render(scene,cam);setTimeout(()=>{renderer.render(scene,cam);const im=new Image();im.src=canvas.toDataURL('image/png');im.style.cssText='position:fixed;inset:0;width:100%;height:100%';canvas.after(im);document.title='ready'},300)}
/* 여러 명 한 장에: ?line=<모델,모델,…>&cols=10&yaw=.35&clip=idle&ct=.3&stg=0&face=1(얼굴 확대) */
async function line(){const ids=q.get('line').split(','),C=+(q.get('cols')||10),rows=Math.ceil(ids.length/C),w=innerWidth,h=innerHeight,fc=q.get('face'),cw=fc?.3:.62,ch=fc?.34:1.16;scene.fog=null;renderer.setSize(w,h,false);document.body.classList.add('fz');$('#top').style.display='none';
 scene.children.filter(o=>o.isMesh||PROPS.includes(o)||GROUND.includes(o)).forEach(o=>scene.remove(o));const oc=new THREE.OrthographicCamera(0,C*cw,0,-rows*ch,.1,200);oc.position.set(0,0,20);oc.updateMatrixWorld();
 for(let i=0;i<ids.length;i++){const src=await loadModel(ids[i]);if(!src){say('모델 없음: '+ids[i]);continue}const R=glbRig(src,null),g=new THREE.Group();g.add(R.rig);g.position.set((i%C+.5)*cw,-(Math.floor(i/C)+1)*ch+(fc?-.73:.07),Math.floor(i/C)*2);g.rotation.y=+(q.get('yaw')||.35);const cl=CLIPS.find(c=>c.name===(q.get('clip')||'idle')),m=new THREE.AnimationMixer(R.rig);m.clipAction(cl).play();m.setTime(+(q.get('ct')||.3)*cl.duration);if(fc){const bx=(i%C)*cw,by=-Math.floor(i/C)*ch,P=[new THREE.Plane(new THREE.Vector3(0,1,0),-(by-ch)),new THREE.Plane(new THREE.Vector3(0,-1,0),by)];renderer.localClippingEnabled=true;g.traverse(o=>{if(o.material)o.material.clippingPlanes=P})}if(i%C===0){const bk=new THREE.Mesh(new THREE.PlaneGeometry(C*cw,ch),new THREE.MeshBasicMaterial({color:'#b9b4c0',fog:false}));bk.position.set(C*cw/2,-(Math.floor(i/C)+.5)*ch,Math.floor(i/C)*2-.8);scene.add(bk)}scene.add(g);
  const e=document.createElement('span');{const k=ids[i].split('/').pop(),r=ROSTER.find(r=>r.id===k);e.textContent=r?r.nm:k}e.style.cssText=`position:fixed;left:${(i%C+.5)/C*100}%;top:${(Math.floor(i/C)+1)/rows*100}%;transform:translate(-50%,-110%);color:#402;font:700 12px sans-serif;z-index:5`;document.body.appendChild(e)}
 renderer.render(scene,oc);setTimeout(()=>{renderer.render(scene,oc);const im=new Image();im.src=canvas.toDataURL('image/png');im.style.cssText='position:fixed;inset:0;width:100%;height:100%';canvas.after(im);im.decode().then(()=>document.title='ready')},300)}
(async()=>{if(q.get('line')){await line();return}if(q.get('show')){await show();return}if(q.get('sheet')){await sheet();return}await newBattle();
 /* 검사용: ?a=5&b=1&t=8&pol=1&fz=1  /  &ev=brk (그 사건에서 멈춤) */
 const T=+(q.get('t')||0),ev=q.get('ev'),pol=q.get('pol');if(T||ev){let hit=-1;const pre=Math.max(0,T-.8);
  while(!st.over&&st.t<(ev?300:pre)&&hit<0){const n=st.ev.length;if(pol)RTB.skAI(st);RTB.skStep(st,.05);if(ev)for(let i=n;i<st.ev.length;i++){const u=st.U.find(x=>x.id===st.ev[i].f);if(st.ev[i].k===ev&&u&&!u.mon&&(ev!=='brk'||!u.side)){hit=i;break}}}
  evI=hit>=0?hit:st.ev.length;VS.forEach(V=>{V.pcd=V.u.cd;V.yaw=Math.PI/2-V.u.fa});
  if(hit<0)for(let i=0;i<16&&!st.over;i++){if(pol)RTB.skAI(st);RTB.skStep(st,.05);events();visuals(.05)}else{visuals(.05);events()}
  camUpdate(99);if(hit<0){ov.querySelectorAll('.num').forEach(e=>e.remove());st.fx.forEach(f=>seenFx.delete(f))}visuals(0);const AF=+(q.get('af')||0);for(let i=0;i<AF/.05;i++)visuals(.05);cgFade(99)}
 /* 멈춘 검사 화면은 한 번만 그린다(소프트웨어 그리기로 매 프레임 돌리면 캡처가 끝나지 않는다) */
 if(FZ){renderer.render(scene,cam);setTimeout(()=>{hud();renderer.render(scene,cam);document.title='ready';/* 창 없는 캡처는 WebGL 화면을 못 잡는다 → 그린 것을 그림으로 옮겨 놓는다 */{const im=new Image();im.src=canvas.toDataURL('image/png');im.style.cssText='position:fixed;inset:0;width:100%;height:100%';canvas.after(im)}if(q.get('dbg')){const gl=renderer.getContext(),d=gl.getExtension('WEBGL_debug_renderer_info');say('lost='+gl.isContextLost()+' '+gl.getParameter(gl.VERSION)+' | '+(d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):'-')+' | tris='+renderer.info.render.triangles+' calls='+renderer.info.render.calls+' cam='+cam.position.toArray().map(v=>v.toFixed(1))+' size='+canvas.width+'x'+canvas.height)}},300)}else if(REC)document.title='ready';else requestAnimationFrame(frame)})();

/* 12/18 본편에서 왔으면（ret=1）결과에 「던전으로」 */
if(new URLSearchParams(location.search).get('ret'))document.querySelectorAll('#res .ret').forEach(a=>a.hidden=false);
