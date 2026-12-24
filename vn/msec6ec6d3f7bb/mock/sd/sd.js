/* SD 3D 전투 시험 (12/17) — 사용자 확정 「할 거면 처음부터 SD 모델링, 실제 블루 아카처럼, 천천히」「전투 잠시 멈추고 CG」
   규칙은 rtb.js 의 sk*(인원 자유 N대M·한쪽 10·형 3상성·예고와 끊기)를 그대로 쓰고, 보이는 쪽만 3D.
   뼈대 규격(20개·rest 회전 없음·키 1.0·+Z 를 봄)은 tools/sd3d/rig_chibi.py 가 내는 GLB 와 같다 → 동작 한 벌을 전원이 공유.
   models/<id>.glb 가 없으면 코드로 만든 임시 인형을 쓴다. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {KIT} from './kit.js?v=4';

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
 /* 12/21 총 쥐는 이(소총·권총·대포) 전용: 앞으로 낮게 겨눈 대기 / 겨눈 채 달리기 / 어깨높이로 올려 쏘고 반동. 팔 앞으로=Y축, 수평=Z -20 (점검 화면 qp 로 맞춤) */
  mkClip('g_idle',1.6,t=>{const s=Math.sin(t*TAU);return{root:[0,-.005+.005*Math.cos(t*TAU),0],chest:[2+1.2*s,-8,0],head:[-2-s,8,0],upper_arm_R:[0,72,-8+2*s],lower_arm_R:[0,0,0],upper_arm_L:[0,-76,8-2*s],lower_arm_L:[0,-15,0],upper_leg_L:[-6,0,0],upper_leg_R:[6,0,0]}}),
  mkClip('g_run',.44,t=>{const p=t*TAU,s=Math.sin(p),c=Math.cos(p);return{root:[0,.022*Math.abs(s),0],spine:[12,0,0],chest:[4,-8+4*s,0],head:[-10,8,0],upper_leg_L:[-46*s,0,0],upper_leg_R:[46*s,0,0],lower_leg_L:[18+40*Math.max(0,c),0,0],lower_leg_R:[18+40*Math.max(0,-c),0,0],upper_arm_R:[0,66,-4+3*s],lower_arm_R:[0,0,0],upper_arm_L:[0,-72,4-3*s],lower_arm_L:[0,-15,0]}}),
  mkClip('g_atk',.7,t=>{const up=K(t,[[0,0],[.25,1],[.85,1],[1,0]]),r=K(t,[[0,0],[.3,0],[.36,1],[.6,0],[1,0]]);return{root:[0,-.01*up,-.03*r],spine:[4*up-8*r,0,0],chest:[0,-8-6*up,0],head:[-2*up+5*r,8+6*up,0],upper_arm_R:[0,72+13*up,-8-12*up-10*r],lower_arm_R:[0,0,0],upper_arm_L:[0,-76-9*up,8+12*up-10*r],lower_arm_L:[0,-15+15*up,0],upper_leg_L:[-10*up,0,0],upper_leg_R:[10*up,0,0],lower_leg_R:[6*up,0,0]}}),
  /* 12/21 저격수(소총) 전용 — 사용자 「사격자세 저게 최선?」: 소총을 가슴(어깨)에 붙이고 뺨을 댄 무릎 쏴. 오른팔 팔꿈치 들고 손잡이, 왼손 총열 받침 */
  mkClip('s_idle',1.6,t=>{const s=Math.sin(t*TAU);return{root:[0,-.14+.003*Math.cos(t*TAU),0],chest:[3+.8*s,0,0],head:[8,0,-12],upper_arm_R:[0,40,-40],lower_arm_R:[0,100,0],upper_arm_L:[0,-80,25],lower_arm_L:[0,-50,0],upper_leg_L:[-85,0,0],lower_leg_L:[85,0,0],upper_leg_R:[5,0,0],lower_leg_R:[90,0,0]}}),
  mkClip('s_atk',.5,t=>{const r=K(t,[[0,0],[.08,1],[.45,0],[1,0]]);return{root:[0,-.14,-.025*r],chest:[3-8*r,0,0],head:[8-7*r,0,-12],upper_arm_R:[0,40,-40-8*r],lower_arm_R:[0,100,0],upper_arm_L:[0,-80,25+6*r],lower_arm_L:[0,-50,0],upper_leg_L:[-85,0,0],lower_leg_L:[85,0,0],upper_leg_R:[5,0,0],lower_leg_R:[90,0,0]}}),
  mkClip('s_run',.44,t=>{const p=t*TAU,s=Math.sin(p),c=Math.cos(p);return{root:[0,.02*Math.abs(s),0],spine:[10,0,0],chest:[0,3*s,0],head:[2,0,-8],upper_leg_L:[-44*s,0,0],upper_leg_R:[44*s,0,0],lower_leg_L:[18+40*Math.max(0,c),0,0],lower_leg_R:[18+40*Math.max(0,-c),0,0],upper_arm_R:[0,40,-40],lower_arm_R:[0,100,0],upper_arm_L:[0,-80,25],lower_arm_L:[0,-50,0]}}),
 /* 12/21 스킬1·2 동작(클래스·효과별, 사용자「클래스별·스킬 모션 고도화」). 이름 sk_* → skClip() 이 고른다 */
 mkClip('sk_thrust',.55,t=>{const a=K(t,[[0,0],[.25,1],[.45,0],[1,0]]),h=K(t,[[0,0],[.25,0],[.4,1],[.75,1],[1,0]]);return{root:[0,-.03*h,.16*h],spine:[-8*a+22*h,0,0],chest:[0,-30*a+10*h,0],head:[6*a-16*h,0,0],upper_arm_R:[40*a-95*h,0,ARM-8],lower_arm_R:[-70*a,0,0],upper_arm_L:[20*h,0,-ARM-30*h],upper_leg_L:[-50*h,0,0],lower_leg_L:[40*h,0,0],upper_leg_R:[34*h,0,0],lower_leg_R:[6*h,0,0]}}),
 mkClip('sk_block',.7,t=>{const h=K(t,[[0,0],[.2,1],[.85,1],[1,0]]);return{root:[0,-.05*h,-.03*h],spine:[18*h,0,0],head:[8*h,0,0],upper_arm_R:[-85*h,0,ARM+6*h],lower_arm_R:[-95*h,0,0],upper_arm_L:[-85*h,0,-ARM-6*h],lower_arm_L:[-95*h,0,0],upper_leg_L:[-30*h,0,8*h],lower_leg_L:[46*h,0,0],upper_leg_R:[-30*h,0,-8*h],lower_leg_R:[46*h,0,0]}}),
 mkClip('sk_taunt',.8,t=>{const h=K(t,[[0,0],[.2,1],[.8,1],[1,0]]),b=Math.sin(t*TAU*3)*h;return{root:[0,.03*Math.abs(b),0],spine:[-14*h,0,0],chest:[-8*h,0,0],head:[-22*h,0,0],upper_arm_R:[-30*h,0,ARM-80*h+8*b],upper_arm_L:[-30*h,0,-ARM+80*h-8*b],lower_arm_R:[-30*h,0,0],lower_arm_L:[-30*h,0,0],upper_leg_L:[0,0,10*h],upper_leg_R:[0,0,-10*h]}}),
 mkClip('sk_combo',.6,t=>{const r=K(t,[[0,0],[.12,1],[.24,0],[.48,1],[.6,0],[1,0]]),l=K(t,[[0,0],[.24,0],[.36,1],[.48,0],[.72,1],[.84,0],[1,0]]);return{root:[0,0,.06*(r+l)],spine:[12,0,0],chest:[0,-26*r+26*l,0],upper_arm_R:[-60*r-40,0,ARM-8],lower_arm_R:[-100+95*r,0,0],upper_arm_L:[-60*l-40,0,-ARM+8],lower_arm_L:[-100+95*l,0,0],upper_leg_L:[-26,0,0],lower_leg_L:[20,0,0],upper_leg_R:[18,0,0]}}),
 mkClip('sk_power',.9,t=>{const c=K(t,[[0,0],[.3,1],[.6,1],[.75,0],[1,0]]),o=K(t,[[0,0],[.6,0],[.75,1],[.9,1],[1,0]]),s=Math.sin(t*TAU*8)*c;return{root:[.004*s,-.06*c+.03*o,0],spine:[24*c-14*o,0,0],head:[14*c-24*o,0,0],upper_arm_R:[10*c-20*o,0,ARM-10*c-70*o],lower_arm_R:[-80*c,0,0],upper_arm_L:[10*c-20*o,0,-ARM+10*c+70*o],lower_arm_L:[-80*c,0,0],upper_leg_L:[-36*c,0,12*c+10*o],lower_leg_L:[56*c,0,0],upper_leg_R:[-36*c,0,-12*c-10*o],lower_leg_R:[56*c,0,0]}}),
 mkClip('sk_smash',.7,t=>{const j=Math.sin(Math.min(1,t/.55)*Math.PI),up=K(t,[[0,0],[.35,1],[.55,0],[1,0]]),h=K(t,[[0,0],[.4,0],[.55,1],[.85,1],[1,0]]);return{root:[0,.22*j-.04*h,.08*h],spine:[-14*up+30*h,0,0],head:[10*up-14*h,0,0],upper_arm_R:[-170*up-40*h,0,ARM-30],lower_arm_R:[-20,0,0],upper_arm_L:[-170*up-40*h,0,-ARM+30],lower_arm_L:[-20,0,0],upper_leg_L:[-30*j-30*h,0,0],lower_leg_L:[50*j+30*h,0,0],upper_leg_R:[10*j+20*h,0,0],lower_leg_R:[40*j,0,0]}}),
 mkClip('sk_sweep',.7,t=>{const sp=K(t,[[0,0],[.15,0],[.75,1],[1,1]]),h=K(t,[[0,0],[.15,1],[.85,1],[1,0]]);return{root:[0,-.04*h,0],rootRot:[0,-360*sp,0],spine:[14*h,0,0],upper_arm_R:[-60*h,0,ARM-80*h],lower_arm_R:[-10,0,0],upper_arm_L:[-60*h,0,-ARM+40*h],upper_leg_L:[-24*h,0,10*h],lower_leg_L:[30*h,0,0],upper_leg_R:[-10*h,0,-14*h],lower_leg_R:[20*h,0,0]}}),
 mkClip('sk_cross',.5,t=>{const w=K(t,[[0,0],[.22,1],[.36,0],[1,0]]),h=K(t,[[0,0],[.22,0],[.38,1],[.75,1],[1,0]]);return{root:[0,-.03*h,.12*h],spine:[20*h,0,0],head:[-10*h,0,0],upper_arm_R:[-120*w+20*h,0,ARM-40*w+20*h],lower_arm_R:[-40*w,0,0],upper_arm_L:[-120*w+20*h,0,-ARM+40*w-20*h],lower_arm_L:[-40*w,0,0],upper_leg_L:[-40*h,0,0],lower_leg_L:[34*h,0,0],upper_leg_R:[26*h,0,0]}}),
 mkClip('sk_dodge',.55,t=>{const h=K(t,[[0,0],[.25,1],[.7,1],[1,0]]);return{root:[0,-.07*h,-.14*h],rootRot:[-24*h,0,0],spine:[30*h,0,0],head:[10*h,0,0],upper_arm_R:[-50*h,0,ARM-30*h],lower_arm_R:[-60*h,0,0],upper_arm_L:[-50*h,0,-ARM+30*h],lower_arm_L:[-60*h,0,0],upper_leg_L:[-70*h,0,0],lower_leg_L:[100*h,0,0],upper_leg_R:[-20*h,0,0],lower_leg_R:[80*h,0,0]}}),
 mkClip('sk_cast',.7,t=>{const h=K(t,[[0,0],[.3,1],[.8,1],[1,0]]),s=Math.sin(t*TAU*2)*h;return{root:[0,.02*h,0],spine:[-10*h,0,0],head:[-14*h,0,0],upper_arm_R:[-155*h,0,ARM-10+4*s],lower_arm_R:[-10*h,0,0],upper_arm_L:[-50*h,0,-ARM+6*h],lower_arm_L:[-90*h,0,0],upper_leg_L:[-10*h,0,0],upper_leg_R:[10*h,0,0]}}),
 mkClip('sk_slam',.75,t=>{const up=K(t,[[0,0],[.35,1],[.5,0],[1,0]]),h=K(t,[[0,0],[.35,0],[.5,1],[.85,1],[1,0]]);return{root:[0,.04*up-.04*h,.04*h],spine:[-12*up+22*h,0,0],head:[10*up-8*h,0,0],upper_arm_R:[-170*up-80*h,0,ARM-20],upper_arm_L:[-170*up-80*h,0,-ARM+20],lower_arm_R:[-10,0,0],lower_arm_L:[-10,0,0],upper_leg_L:[-24*h,0,0],lower_leg_L:[30*h,0,0]}}),
 mkClip('sk_heal1',.8,t=>{const h=K(t,[[0,0],[.3,1],[.85,1],[1,0]]),s=Math.sin(t*TAU*2)*h;return{spine:[10*h,0,0],chest:[0,16*h,0],head:[6*h,10*h,0],upper_arm_R:[-95*h,0,ARM-10*h+3*s],lower_arm_R:[-8*h,0,0],upper_arm_L:[-40*h,0,-ARM+4*h],lower_arm_L:[-100*h,0,0],upper_leg_L:[-16*h,0,0],lower_leg_L:[14*h,0,0]}}),
 mkClip('sk_heal2',.9,t=>{const h=K(t,[[0,0],[.3,1],[.85,1],[1,0]]),s=Math.sin(t*TAU*2)*h;return{root:[0,.04*h,0],spine:[-14*h,0,0],chest:[-8*h,0,0],head:[-26*h,0,0],upper_arm_R:[-165*h,0,ARM-18*h+5*s],upper_arm_L:[-165*h,0,-ARM+18*h-5*s],lower_arm_R:[-10*h,0,0],lower_arm_L:[-10*h,0,0],upper_leg_L:[0,0,6*h],upper_leg_R:[0,0,-6*h]}}),
 mkClip('sk_throw',.55,t=>{const b=K(t,[[0,0],[.3,1],[.45,0],[1,0]]),h=K(t,[[0,0],[.3,0],[.45,1],[.75,1],[1,0]]);return{root:[0,0,.05*h],spine:[-14*b+20*h,0,0],chest:[0,-30*b+30*h,0],upper_arm_R:[-160*b-60*h,0,ARM-20],lower_arm_R:[-80*b,0,0],upper_arm_L:[-40*b+20*h,0,-ARM-10],upper_leg_L:[-30*h,0,0],upper_leg_R:[20*h,0,0]}}),
 mkClip('sk_cheer',.8,t=>{const h=K(t,[[0,0],[.15,1],[.85,1],[1,0]]),s=Math.sin(t*TAU*3)*h;return{root:[0,.05*Math.abs(s),0],spine:[-8*h,0,0],head:[-12*h,10*s,0],upper_arm_R:[-160*h+20*s,0,ARM-15*h],upper_arm_L:[-160*h-20*s,0,-ARM+15*h],lower_arm_R:[-20*h,0,0],lower_arm_L:[-20*h,0,0]}}),
 mkClip('sk_whistle',.8,t=>{const h=K(t,[[0,0],[.25,1],[.85,1],[1,0]]);return{spine:[-6*h,0,0],head:[-10*h,-10*h,0],upper_arm_L:[-60*h,0,-ARM+4*h],lower_arm_L:[-135*h,0,0],upper_arm_R:[-95*h,0,ARM-8*h],lower_arm_R:[0,0,0],upper_leg_L:[-20*h,0,0],upper_leg_R:[12*h,0,0]}}),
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
/* 12/21 CG 때 흐려질 배경 조각(나무·바위 등). 윤곽선은 캐릭터와 재질을 같이 쓸 수 있어 숨기기만 */const ENVO=[],ENVM=new Set();scene.children.forEach(o=>{if(!o.isMesh||GROUND.includes(o))return;if(o.material.side===THREE.BackSide)ENVO.push(o);else{ENVM.add(o.material);o.material.transparent=true}});
/* 카메라: 싸움이 벌어지는 곳을 따라가며 당겨 잡는다(캐릭터가 크게 보이게) */
const camT=new THREE.Vector3(W/2,.3,D/2),camDir=new THREE.Vector3();let camD=18,camPort=false,shakeT=0,stopT=0,cgK=0;
/* ?fol=sena : 그 캐릭터만 따라가는 가까운 카메라(검사·영상용) */const FOL=q.get('fol');
function camBox(){if(FOL&&st){const V=VS.find(v=>v.f.id===FOL);if(V&&!V.u.down){const x=V.u.x/100,z=V.u.y/100;return{x0:x-.55,x1:x+.55,z0:z-.35,z1:z+.35,top:1.35}}}if(ultC&&ultC.t>0){const [ax,az]=ultC.a,[bx,bz]=ultC.b;return{x0:Math.min(ax,bx)-.7,x1:Math.max(ax,bx)+.7,z0:Math.min(az,bz)-.45,z1:Math.max(az,bz)+.45,top:1.4}}/* 12/21 필살기 때 시전자·대상으로 당겨 잡음 */let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,top=1.3;const inc=(x,z,r)=>{x0=Math.min(x0,x-r);x1=Math.max(x1,x+r);z0=Math.min(z0,z-r);z1=Math.max(z1,z+r)};
 if(st){st.U.forEach(u=>{if(!u.down){inc(u.x/100,u.y/100,u.boss?.8:.4);if(u.boss)top=2.3}});st.tele.forEach(t=>{if(t.k!=='line')inc(t.x/100,t.y/100,Math.min(1.1,t.r/100))})}
 if(x0>x1){x0=0;x1=W;z0=0;z1=D}const mx=Math.max(0,(3.8-(x1-x0))/2),mz=Math.max(0,(2.8-(z1-z0))/2);return{x0:x0-mx,x1:x1+mx,z0:z0-mz,z1:z1+mz,top}}
function camFit(b){const T=new THREE.Vector3((b.x0+b.x1)/2,.35,(b.z0+b.z1)/2),pts=[];for(const x of[b.x0,b.x1])for(const z of[b.z0,b.z1])for(const y of[0,b.top])pts.push(new THREE.Vector3(x,y,z));
 const ok=d=>{cam.position.copy(T).addScaledVector(camDir,d);cam.lookAt(T);cam.updateMatrixWorld();for(const p of pts){const v=p.clone().project(cam);if(Math.abs(v.x)>.95||v.y>.82||v.y<(camPort?-.62:-.7))return false}return true};
 let lo=3,hi=70;for(let i=0;i<14;i++){const m=(lo+hi)/2;ok(m)?hi=m:lo=m}return{T,d:hi}}
function camUpdate(dt){const g=camFit(camBox()),k=dt>=9?1:1-Math.exp(-dt*(ultC&&ultC.t>0?5:2.6));if(ultC&&dt<9)ultC.t-=dt;camT.lerp(g.T,k);camD+=(g.d-camD)*k;cam.position.copy(camT).addScaledVector(camDir,camD);cam.lookAt(camT);if(shakeT>0&&dt<9){shakeT-=dt;const a=.09*Math.max(0,shakeT)/.3;cam.position.x+=(Math.random()-.5)*a;cam.position.y+=(Math.random()-.5)*a}cam.updateMatrixWorld()}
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
/* 12/21 CG 후보: 파손=cg/<id>/BT1·BT2 → _battle/<id>, 사망=cg/<id>/DS1_dead → BT3_down. 없는 그림은 건너뜀 */const cgPic=(V,stage)=>{const d=`../cg/${V.f.id}/`;return stage>=3?[d+'DS1_dead.webp',d+BT[3]+'.webp']:[d+BT[stage]+'.webp']/*12/21 _battle(무기 휘두르는 그림)은 필살기 CG로 옮김*/};const CGOK={},CGK={};/* 12/21 흰 단색 배경 CG(개발 세션 BT 규격)는 가장자리에서 이어진 흰색을 지워 캐릭터만 세운다 */function cgPrep(s,ok,ng){if(CGK[s])return ok(CGK[s]);const im=new Image();im.onload=()=>{let r={u:s,w:0};try{const W=im.naturalWidth,H=im.naturalHeight,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(im,0,0);const D=g.getImageData(0,0,W,H),p=D.data,wh=i=>p[i]>226&&p[i+1]>226&&p[i+2]>226,cn=[0,(W-1)*4,(H-1)*W*4,((H-1)*W+W-1)*4];if(cn.filter(wh).length>=3){const seen=new Uint8Array(W*H),q=[];for(let x=0;x<W;x++){q.push(x,(H-1)*W+x)}for(let y=0;y<H;y++){q.push(y*W,y*W+W-1)}while(q.length){const k=q.pop();if(seen[k])continue;seen[k]=1;const i=k*4;if(!wh(i))continue;p[i+3]=0;const x=k%W;if(x>0)q.push(k-1);if(x<W-1)q.push(k+1);if(k>=W)q.push(k-W);if(k<W*(H-1))q.push(k+W)}g.putImageData(D,0,0);r={u:c.toDataURL('image/png'),w:1}}}catch(e){}CGK[s]=r;ok(r)};im.onerror=()=>ng&&ng();im.src=s}
function cgTry(L,c){const s=L[0];if(!s)return;if(CGOK[s]===0)return cgTry(L.slice(1),c);cgPrep(s,r=>{CGOK[s]=1;c.src=r.u;c.w=r.w;cgPush(c)},()=>{CGOK[s]=0;cgTry(L.slice(1),c)})}
const WOLFI='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#1a1612"/><text x="32" y="45" font-size="38" text-anchor="middle" fill="#d8b56c" font-family="serif">狼</text></svg>');let OWNID=[],PRISID=[],PRISN=[],st=null,VS=[],spd=1,cgOn=null,cgQ=[],evI=0,endT=0,TEL=new Map(),FX=[],seenFx=new WeakSet(),tNow=0;
const ov=$('#ov'),bar=$('#bar');
function weapon(ty,boss){const m=new THREE.MeshToonMaterial({color:boss?0x4a3a30:ty==='mag'?0x8a5a2a:0xdfe6f0,gradientMap:grad}),g=new THREE.Group();
 if(boss){const a=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.5),m);a.position.z=.22;const b=new THREE.Mesh(new THREE.BoxGeometry(.04,.26,.2),new THREE.MeshToonMaterial({color:0xb8c0c8,gradientMap:grad}));b.position.set(0,0,.42);g.add(a,b)}
 else if(ty==='mag'){const a=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.62,8),m);a.position.y=.12;const o=new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),new THREE.MeshBasicMaterial({color:0x9fd8ff}));o.position.y=.45;g.add(a,o)}
 else{const L=ty==='agi'?.2:.36,a=new THREE.Mesh(new THREE.BoxGeometry(.018,.05,L),m);a.position.z=L/2+.04;const h=new THREE.Mesh(new THREE.BoxGeometry(.07,.025,.025),new THREE.MeshToonMaterial({color:0x8a6a2a,gradientMap:grad}));h.position.z=.04;g.add(a,h)}
 return g}
async function newBattle(){VS.forEach(V=>{scene.remove(V.g);if(V.pet)scene.remove(V.pet.g);V.hp.remove()});VS=[];TEL.forEach(m=>scene.remove(m));TEL.clear();FX.forEach(f=>scene.remove(f.o));FX=[];ov.innerHTML='';cgQ=[];cgHide();$('#res').className='';
 const A=clamp(+(q.get('a')||5),1,10),B=clamp(+(q.get('b')||1),1,10),boss=B===1&&q.get('boss')!=='0',mk=(r,i)=>({...r,hp0:900,atk:62,iv:1.25});
 /* 부대전에서 넘어올 때(12/18 확): own=살아남은 히로인, hp=남은 체력%, pris=포로(전멸한 부대의 히로인 — 남작 곁에 묶여 있고 이기면 구출). 적 장수는 별동대전에만 나온다 */
 const ONM=decodeURIComponent(q.get('onm')||'').split(','),OWN=(q.get('own')||'').split(',').filter(Boolean),HP=(q.get('hp')||'').split(',').map(Number),PRIS=(q.get('pris')||'').split(',').filter(Boolean);
 const PW=(q.get('pw')||'').split(',').map(Number),FXQ=+(q.get('fx')||1),BNM=q.get('bnm')?decodeURIComponent(q.get('bnm')):'';
 const own=(OWN.length?OWN.map((id,i)=>({...(ROSTER.find(r=>r.id===id)||{...ROSTER[i%ROSTER.length],id,nm:ONM[i]||(KIT[id]?KIT[id][0]:id),ty:KIT[id]?KIT[id][1]:ROSTER[i%ROSTER.length].ty}),hpf:HP[i]?Math.max(.15,HP[i]/100):1,pw:PW[i]||1})):ROSTER.slice(0,A)).map(r=>{const m=mk(r),p=Math.max(.4,Math.min(3,r.pw||1));return{...m,hp0:Math.round(m.hp0*Math.sqrt(p)),atk:Math.round(m.atk*Math.sqrt(p)),hpf:r.hpf,rng:KIT[r.id]&&KIT[r.id][8]||undefined}});
 const NG=boss?clamp(+(q.get('gen')==null?(OWN.length?9:0):q.get('gen')),0,9):0,GEN=[{id:'gen_orc',nm:'오크 장수',mon:1,k:'orc',ty:'str',hp0:900,atk:40,iv:1.35,look:{hair:'#2a2a22',cloth:'#4a4a52',skin:'#6f8f58',eye:'#ffd040',horn:1,sock:'#2a2a22',shoe:'#221810'}},{id:'gen_gob',nm:'고블린 주술 장수',mon:1,k:'gob',ty:'mag',hp0:600,atk:45,iv:1.6,look:{hair:'#3a3a2a',cloth:'#4a2a5a',skin:'#8bbf4a',eye:'#ff6040',sock:'#2a2a22',shoe:'#221810'}},{id:'gen_wlf',nm:'늑대 기수 장수',mon:1,k:'wlf',ty:'agi',hp0:700,atk:40,iv:1,look:{hair:'#8a8a90',cloth:'#3a3030',skin:'#c8a890',eye:'#ffd040',tail:1,sock:'#2a2a22',shoe:'#221810'}}];
 /* 12/18：간수장（늑대인간）も別働隊戦に出る。強さ＝本編のレベル（mep） */if(q.get('mep')){const p=Math.max(.4,Math.min(6,+q.get('mep')||1)),m=mk({id:'warden',nm:'간수장',ty:'str',look:{hair:'#9a9aa2',cloth:'#2a2a30',cloth2:'#44444c',eye:'#ffd040'}});own.push({...m,hp0:Math.round(m.hp0*Math.sqrt(p)),atk:Math.round(m.atk*Math.sqrt(p)),hpf:1,pimg:WOLFI})}
 /* 12/18 確：별동대전은 10 대 10 — 남작+장수 9 */const foe=boss?[{...BARON,nm:BNM||BARON.nm},...Array.from({length:NG},(_,i)=>({...GEN[i%3],id:GEN[i%3].id+i,nm:GEN[i%3].nm+(i>2?' '+(1+Math.floor(i/3)):'')}))]:Array.from({length:B},(_,i)=>mk(ROSTER[ROSTER.length-1-i]));if(FXQ!==1)foe.forEach(f=>{f.hp0=Math.round(f.hp0*FXQ);f.atk=Math.round(f.atk*Math.sqrt(FXQ))});
 OWNID=OWN.slice();PRISID=PRIS.slice();PRISN=PRIS.map(id=>(ROSTER.find(r=>r.id===id)||{nm:id}).nm);{let pb=$('#pris');if(!pb){pb=document.createElement('div');pb.id='pris';document.body.appendChild(pb)}pb.innerHTML=PRIS.map(id=>`<span><img src="../cg/${id}/x_portrait.webp" alt="">${(ROSTER.find(r=>r.id===id)||{nm:id}).nm}<small>포로 · 남작 곁</small></span>`).join('');pb.style.display=PRIS.length?'':'none'}
 st=RTB.skMake(own,foe,{seed:+(q.get('seed')||7)});{let sb=document.getElementById('synb');if(!sb){sb=document.createElement('div');sb.id='synb';document.body.appendChild(sb)}const K=window.SKL;sb.innerHTML=(st.fac&&st.fac.length&&K.FAC2?st.fac.map(f=>{const F=K.FAC2.find(x=>x.k===f.k);return `<span class="fac" title="${F.d}">${f.nm} ${f.full?'완성':f.stage+'단'} <small>${f.n}/${f.max}명${f.flag?' · 깃발 '+((st.U.find(u=>u.hid===f.flag)||{}).nm||f.flag):''} — ${F.d}</small></span>`}).join(''):'')+(K&&st.syn&&st.syn.length?'<b>편성 효과</b>'+st.syn.map(k=>{const s=K.SYN.find(x=>x.k===k);return `<span title="${s.d}">${s.nm}${s.lk?`<small>${s.lk}</small>`:''}</span>`}).join('')+(st.joint&&st.joint.length?'<b>합동</b>'+st.joint.map(k=>`<span class="j">${K.JOINT.find(x=>x.k===k).nm}</span>`).join(''):''):'');{const ntr=K&&K.TR?st.U.filter(u=>!u.side&&K.TR.includes(u.hid)).length:0;if(ntr>=2)sb.innerHTML+='<span class="trw">초월급은 한 덱에 1명을 권장합니다 — 초월급끼리는 조합이 붙지 않습니다</span>'}/* 12/21 사용자「한 전투덱에 초월은 1명인게 권장」: 잠금 없이 안내만 */sb.style.display=sb.innerHTML?'':'none'}/* 12/21 편성 효과·합동 스킬 표시 */if(q.get('ug'))st.U.forEach(u=>{if(!u.side&&q.get('ug').split(',').includes(u.hid))u.g=100});/* 검사: 이 히로인 게이지 가득 */evI=0;endT=0;tNow=0;const F=[...own,...foe],mdl=q.get('model')||'standin';
 for(let i=0;i<st.U.length;i++){const u=st.U[i],f=F[i],src=await loadModel(MODELS[f.id]!==undefined?f.id:(await loadModel(f.id))?f.id:mdl),SM=f.id==='sena'&&q.get('senam')?await loadModel(q.get('senam')):null,R=SM?Object.assign(glbRig(SM,null),{rapier:1}):f.id==='sena'&&!MODELS.sena&&q.get('sena')!=='0'?senaRig():src&&!f.boss&&q.get('doll')!=='1'?glbRig(src,q.get('tint')==='0'?null:new THREE.Color(f.look.hair).lerp(new THREE.Color('#ffffff'),.55)):dollRig(f.look);
  const g=new THREE.Group(),h=u.boss?2.5:u.mon?1.35:R.hs||(R.rapier?1.22:.95);R.rig.scale.setScalar(h);g.add(R.rig);if(u.mon&&R.B.head)R.B.head.scale.setScalar(u.boss?.68:.62)/* 12/21 머리 큰 몬스터가 히로인을 가려서 줄임 */;
  const sh=new THREE.Mesh(new THREE.CircleGeometry(.24*h,24),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.32,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.012;g.add(sh);const rg=new THREE.Mesh(new THREE.RingGeometry(.25*h,.29*h,32),new THREE.MeshBasicMaterial({color:u.side?0xff7a66:0xf5e2ab,transparent:true,opacity:.75,depthWrite:false}));rg.rotation.x=-Math.PI/2;rg.position.y=.016;g.add(rg);
  const KT=!u.mon&&KIT[f.id];if(R.rapier)R.B.hand_R.add(rapier());else if(KT){const wr=KT[2]&&wMesh(KT[2],KT[5]),wl=KT[3]&&wMesh(KT[3],KT[5]);if(KT[2]==='rifle'&&R.B.chest){const k=wr.children[0];k.rotation.set(-3*D2R,0,0);k.position.set(-.07,.08,.16);R.B.chest.add(k)}/* 소총은 어깨(가슴뼈)에 붙임 */else if(wr&&R.B.hand_R)R.B.hand_R.add(wr);if(wl&&R.B.hand_L)R.B.hand_L.add(wl)}else{if(R.B.hand_R)R.B.hand_R.add(weapon(u.ty,u.boss));if(u.ty==='agi'&&!u.mon&&R.B.hand_L)R.B.hand_L.add(weapon('agi'))}
  const mixer=new THREE.AnimationMixer(R.rig),act={};CLIPS.forEach(c=>act[c.name]=mixer.clipAction(c));
  const hp=document.createElement('div');hp.className='hp '+(u.side?'foe':'own')+(u.boss?' big':'');hp.innerHTML='<i></i>';ov.appendChild(hp);
  const V={u,f,g,R,h,mixer,act,cur:null,lock:0,now:0,pcd:u.cd,phit:0,yaw:Math.PI/2-u.fa,hp};g.rotation.y=V.yaw;scene.add(g);V.kit=KT||null;if(KT&&KT[2]==='rifle')V.cmap={idle:'s_idle',run:'s_run',charge:'s_idle',atk_str:'s_atk',atk_agi:'s_atk',atk_mag:'s_atk',ult:'s_atk'};else if(KT&&GUNW.has(KT[2]))V.cmap={idle:'g_idle',run:'g_run',charge:'g_idle',atk_str:'g_atk',atk_agi:'g_atk',atk_mag:'g_atk'};if(KT&&KT[7]){V.pet=petMesh(KT[7]);V.pet.g.position.set(u.x/100-.4,0,u.y/100);V.pet.g.scale.setScalar(.85);scene.add(V.pet.g)}VS.push(V);play(V,'idle')}
 bar.className=A>6?'n6':'';bar.innerHTML=VS.filter(V=>!V.u.side).map(V=>`<button class="sk t${V.u.ty}" data-u="${V.u.id}"><img src="${V.f.pimg||'../cg/'+V.f.id+'/x_portrait.webp'}" alt=""><i>${TYN[V.u.ty]}</i><u><s></s></u></button>`).join('');
 const bs=VS.find(V=>V.u.boss);$('#boss').className=bs?'on':'';if(bs)$('#boss b').textContent=bs.u.nm;fitCam()}
function play(V,name,once){if(V.cmap&&V.cmap[name])name=V.cmap[name];if(V.cur===name&&!once)return;const a=V.act[name],p=V.act[V.cur];a.reset();a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,Infinity);a.clampWhenFinished=!!once;a.fadeIn(.07).play();if(p&&p!==a)p.fadeOut(.07);
 V.cur=name;V.lock=once?V.now+(name==='down'?1e9:a.getClip().duration*.94):0}
function syncUnit(V,dt){const u=V.u;V.now+=dt;{const s=u.down?2:Math.min(2,u.stage||0);if(V.stg!==s){V.stg=s;if(V.R.setStage)V.R.setStage(s);else if(V.R.mesh){const g=dollGeo({...V.R.look,st:s});V.R.mesh.geometry=g;V.R.ol.geometry=g}}}V.g.position.set(u.x/100,0,u.y/100);let d=Math.PI/2-u.fa-V.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));V.yaw+=d*Math.min(1,dt*14);V.g.rotation.y=V.yaw;
 if(u.down){if(V.cur!=='down'){play(V,'down',1);V.dT=0}V.dT+=dt;if(V.dT>.45&&!V.vfx){V.vfx=1;deathFx(V)}}
 else{if(u.cd>V.pcd+.25&&!u.cast){play(V,ATK[u.mon?'str':u.ty],1);if(V.pet)petGo(V,0)}else if(u.hitT>0&&V.phit<=0&&V.now>=V.lock)play(V,'hit',1);
  if(V.now>=V.lock)play(V,st.over&&st.over.win===u.side?'win':u.cast?'charge':u.stun>0?'stun':u.mv?'run':'idle')}
 if(V.pet)petStep(V,dt);V.pcd=u.cd;V.phit=u.hitT;V.mixer.update(dt);V.flash=Math.max(0,(V.flash||0)-dt);const e=u.down?0:V.flash>0?.95:u.hitT>0?.5:0;V.R.mats.forEach(m=>{m.emissive.setScalar(e);m.color.setScalar(u.down?Math.max(.62,1-(V.dT||0)*.5):1)})}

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
function spawnFx(){for(const f of st.fx){if(seenFx.has(f))continue;seenFx.add(f);{const V=f.f!=null&&VS.find(v=>v.u.id===f.f);if(V&&V.kit){if(V.ultAt===f.t&&f.k!=='num')continue;if(!f.big&&(f.k==='slash'||f.k==='bolt')){atkFx(f,V);continue}}}
  if(f.k==='num'){num(f.x/100,1.15,f.y/100,(f.eff>0?'▲':'')+f.v,(f.heal?'heal ':f.side?'':'own ')+(f.eff>0?'eff ':'')+(f.big?'big':''));if(!f.heal)burst(f.x/100,.55+Math.random()*.25,f.y/100,f.big?9:4,GEO.spark,[MSPK[f.side?0:1],MSPK[2]],f.big?2.8:1.7,1.3,.26,3)}
  else if(f.k==='slash'){const o=new THREE.Mesh(new THREE.RingGeometry(f.big?.42:.26,f.big?.56:.34,20,1,-1,2),new THREE.MeshBasicMaterial({color:f.side?0xcfe2ff:0xfff0b8,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false}));o.position.set(f.x/100,.55,f.y/100);o.rotation.set(-.9,-f.a,0,'YXZ');scene.add(o);FX.push({o,t:0,d:.2,k:'slash'})}
  else if(f.k==='bolt'){const o=new THREE.Mesh(new THREE.SphereGeometry(f.big?.14:.08,10,8),new THREE.MeshBasicMaterial({color:f.side?0xa8c8ff:0xffe08a}));scene.add(o);FX.push({o,t:0,d:.2,k:'bolt',a:[f.x1/100,.6,f.y1/100],b:[f.x2/100,.5,f.y2/100]})}
  else if(f.k==='boom'){const o=new THREE.Mesh(new THREE.RingGeometry(.86,1,40),new THREE.MeshBasicMaterial({color:f.side?0xa8c8ff:0xffd98a,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}));o.rotation.x=-Math.PI/2;o.position.set(f.x/100,.05,f.y/100);o.userData.r=f.r/100;scene.add(o);FX.push({o,t:0,d:.4,k:'boom'})}
  else if(f.k==='land'){const o=teleMesh({k:f.tk,x:f.x,y:f.y,r:f.r,a:f.a,w:f.w,len:f.len});o.children.forEach(c=>{c.material=new THREE.MeshBasicMaterial({color:0xffb080,transparent:true,opacity:.8,depthWrite:false})});scene.add(o);FX.push({o,t:0,d:.35,k:'land'})}}}
/* 12/21 도착 때 생기는 효과는 목록 정리 뒤에 만든다(도는 중에 넣으면 목록에서 빠져 화면에 영영 남음) */const FXE=[];function stepFx(dt){FX=FX.filter(f=>{if(f.dl>0){f.dl-=dt;if(f.dl>0)return true;f.o.visible=true}f.t+=dt;const p=Math.min(1,f.t/f.d);if(f.k==='slash'){f.o.scale.setScalar(.7+p*.6);f.o.material.opacity=1-p}else if(f.k==='bolt'){f.o.position.set(f.a[0]+(f.b[0]-f.a[0])*p,f.a[1]+(f.b[1]-f.a[1])*p+.25*Math.sin(p*Math.PI),f.a[2]+(f.b[2]-f.a[2])*p)}
  else if(f.k==='boom'){f.o.scale.setScalar(f.o.userData.r*(.3+.7*p));f.o.material.opacity=1-p}
  else if(f.k==='pt'){f.v.y-=f.g*dt;f.o.position.addScaledVector(f.v,dt);if(f.o.position.y<.03&&f.v.y<0){f.o.position.y=.03;f.v.y*=-.3;f.v.x*=.5;f.v.z*=.5}f.o.rotation.x+=f.w[0]*dt;f.o.rotation.y+=f.w[1]*dt;f.o.scale.setScalar(Math.max(.01,1-p*p))}
  else if(f.k==='pillar'){f.o.scale.set(1-p*.6,.5+p*.7,1-p*.6);f.o.material.opacity=.85*(1-p)}else if(f.k==='land')f.o.children.forEach(c=>c.material.opacity=.8*(1-p));else if(f.k==='crack'){f.o.scale.setScalar(.25+.75*Math.min(1,p/.12));const q=p<.6?1:1-(p-.6)/.4;f.o.children.forEach(c=>c.material.opacity=c.userData.op*q)}
   else if(f.k==='fade'||f.k==='beam'){f.o.material.opacity=(f.k==='beam'?1:.85)*(1-p);if(f.k==='beam')f.o.scale.set(1-p*.7,1,1-p*.7)}else if(f.k==='circle'){f.o.rotation.z+=dt*2;f.o.children.forEach(c=>c.material.opacity=p<.7?1:1-(p-.7)/.3)}
   else if(f.k==='proj'){const q=f.a.clone().lerp(f.b,p);q.y+=f.arc*Math.sin(p*Math.PI);if(f.orient)f.o.lookAt(q);f.o.position.copy(q);if(f.spin){f.o.rotation.x+=dt*14;f.o.rotation.y+=dt*9}if(p>=1&&f.end){FXE.push(f.end);f.end=null}}
  if(f.t>=f.d&&!FZ){scene.remove(f.o);return false}return true});FXE.splice(0).forEach(fn=>fn())}

/* ── 12/21 캐릭터별 무기·평타·필살기 연출 (표는 kit.js, 정본 복장·소지품 기준) ──
   필살기 갈래: slash 돌진 베기 / spin 회전 / smash 내려치기 충격파 / rain 화살비 / shot 사격 / flash 섬광 / magic 마법진+빛기둥
   계산(rtb.js)은 형(str·agi·mag)대로 그대로, 여기서는 보이는 것만 바꾼다 */
const ULTC={sword:'slash',katana:'slash',rapier:'slash',holy:'slash',mblade:'slash',dagger:'slash',kunai:'slash',knife:'slash',cleaver:'slash',scalpel:'slash',baton:'slash',bokken:'slash',axe2:'spin',whip:'spin',pole:'spin',hammer:'smash',club:'smash',mop:'smash',shovel:'smash',pick:'smash',ladle:'smash',brush:'smash',bow:'rain',rifle:'shot',pistol:'shot',sling:'shot',cannon:'shot',camera:'flash',stick:'flash',lantern:'flash',staff:'magic',cross:'magic',rosary:'magic',wand:'magic',talis:'magic',book:'magic',board:'magic',syringe:'magic',cards:'magic'};
const HEAVY=new Set(['hammer','club','mop','shovel','pick','ladle','brush','axe2','pole','']),DUAL=new Set(['dagger','kunai','mblade','scalpel','knife']);
const PROJ={bow:'arrow',rifle:'beam',pistol:'bullet',sling:'stone',talis:'card',cards:'card',cannon:'shell',camera:'flash',stick:'flash'};
const wpnOf=K=>K[2]||K[3]||'',GUNW=new Set(['rifle','pistol','cannon']);
function wMesh(k,col){const g=new THREE.Group(),P=Math.PI/2,add=(geo,c,x,y,z,rx=0,ry=0,rz=0,glow=0)=>{const m=new THREE.Mesh(geo,glow?new THREE.MeshBasicMaterial({color:c}):toonC(c));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);g.add(m);return m},
 Bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d),Cy=(a,b,h,s=8)=>new THREE.CylinderGeometry(a,b,h,s),Sp=r=>new THREE.SphereGeometry(r,10,8),
 ST=0xe4eaf2,WD=0x8a5a32,DK=0x2a2630,GD=0xd9b55c,rod=(a,b,r=.012,c=WD)=>add(Cy(r,r,b-a),c,0,0,(a+b)/2,P);
 switch(k){
 case 'rapier':return rapier();
 case 'sword':rod(-.06,.06,.012,DK);add(Bx(.08,.02,.02),GD,0,0,.065);add(Bx(.012,.05,.44),ST,0,0,.3);add(Cy(0,.025,.05,4),ST,0,0,.545,P);break;
 case 'bokken':rod(-.08,.08,.013,0x6a4424);add(Bx(.016,.04,.5),0xc8a070,0,0,.34);break;
 case 'katana':rod(-.08,.08,.012,DK);add(Cy(.03,.03,.008,12),GD,0,0,.085,P);add(Bx(.009,.034,.58),ST,0,.006,.38,-.05);break;
 case 'holy':rod(-.07,.07,.013,GD);add(Bx(.14,.025,.03),GD,0,0,.08);add(Bx(.014,.07,.62),0xfff6c8,0,0,.42,0,0,0,1);add(Sp(.022),col,0,0,.08,0,0,0,1);break;
 case 'baton':rod(-.05,.4,.011,DK);break;
 case 'mblade':rod(-.06,.06,.016,DK);add(Bx(.05,.05,.05),0x3a3a44,0,0,.08);add(Bx(.016,.08,.5),0x2a2a30,0,-.012,.36);add(Bx(.01,.05,.5),col,0,.02,.36,0,0,0,1);break;
 case 'dagger':rod(-.05,.05,.01,DK);add(Bx(.05,.016,.016),GD,0,0,.055);add(Bx(.01,.034,.2),ST,0,0,.16);break;
 case 'kunai':add(Cy(.012,.012,.1,6),DK,0,0,0,P);add(new THREE.TorusGeometry(.018,.005,5,10),DK,0,0,-.06);add(Cy(.026,0,.17,4),0x4a4a58,0,0,.135,P);break;
 case 'knife':rod(-.05,.05,.011,0x5a3a22);add(Bx(.006,.03,.16),0xc8ccd0,0,.006,.13);break;
 case 'scalpel':rod(-.05,.06,.007,0xd0d8e0);add(Bx(.004,.014,.05),0xf0f4f8,0,0,.085);break;
 case 'cleaver':rod(-.05,.05,.012,0x3a2a20);add(Bx(.008,.11,.2),ST,0,.035,.15);break;
 case 'axe2':rod(-.2,.62,.016,DK);for(const s of[-1,1])add(Bx(.02,.22,.2),ST,0,s*.12,.52);add(Cy(.02,0,.08,4),ST,0,0,.66,P);break;
 case 'hammer':rod(-.1,.5,.018);add(Cy(.075,.075,.22,10),0x7a5a40,0,0,.52,0,0,P);add(Cy(.08,.08,.02,10),0x4a3a2a,.11,0,.52,0,0,P);add(Cy(.08,.08,.02,10),0x4a3a2a,-.11,0,.52,0,0,P);break;
 case 'club':add(Cy(.018,.042,.5,8),WD,0,0,.2,P);break;
 case 'mop':rod(-.25,.7,.011,0x5a7aa0);add(Bx(.16,.04,.06),0xd8d8c8,0,0,.72);break;
 case 'shovel':rod(-.2,.55,.012);add(Bx(.11,.01,.16),0x8a8a90,0,0,.63);break;
 case 'pick':rod(-.1,.45,.014);add(Bx(.025,.36,.03),0x7a7a82,0,0,.45);break;
 case 'ladle':rod(-.05,.28,.008,0xb0b0b8);add(Sp(.04),0xb0b0b8,0,.02,.3);break;
 case 'pot':add(Cy(.09,.08,.1,12),0x707078,0,-.02,.08);break;
 case 'brush':rod(-.05,.12,.012,0x2a6ab0);add(Bx(.06,.03,.12),0xf0d040,0,-.02,.16);break;
 case 'pole':rod(-.5,.9,.01,0xa08a60);break;
 case 'whip':{rod(-.05,.08,.012,0x4a2a1a);let p=new THREE.Vector3(0,0,.08);for(let i=0;i<7;i++){const q=p.clone().add(new THREE.Vector3(0,-.022*i,.07)),s=add(Cy(.006,.006,p.distanceTo(q),5),0x5a3020,(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2);s.lookAt(q);s.rotateX(P);p=q}}break;
 case 'staff':rod(-.35,.55,.013);add(Sp(.05),col,0,0,.6,0,0,0,1);add(new THREE.TorusGeometry(.065,.008,6,16),GD,0,0,.6);break;
 case 'cross':rod(-.35,.55,.013,0xf4f0e8);add(Bx(.02,.02,.18),GD,0,0,.62);add(Bx(.14,.02,.02),GD,0,0,.64);add(Sp(.03),col,0,0,.64,0,0,0,1);break;
 case 'rosary':for(let i=0;i<10;i++){const a=i/10*Math.PI*2;add(Sp(.012),0x8a5a32,Math.sin(a)*.05,0,.05+Math.cos(a)*.05)}add(Bx(.012,.012,.06),0x8a5a32,0,0,.13);add(Bx(.04,.012,.012),0x8a5a32,0,0,.14);break;
 case 'wand':rod(-.04,.26,.008,0xf4f0f0);add(new THREE.OctahedronGeometry(.035),col,0,0,.29,0,0,0,1);break;
 case 'talis':for(let i=-1;i<=1;i++)add(Bx(.05,.002,.11),0xf8f2e0,i*.02,0,.08,0,0,i*.25);add(Bx(.012,.003,.08),0xd03030,0,.002,.08);break;
 case 'cards':for(let i=-2;i<=2;i++)add(Bx(.045,.002,.065),i%2?0xd03030:0xf4f4f4,i*.015,0,.05,0,0,i*.2);break;
 case 'book':add(Bx(.12,.035,.16),0x2a4a8a,0,0,.06);break;
 case 'board':add(Bx(.14,.008,.19),0x8a6a40,0,0,.08);add(Bx(.12,.009,.15),0xf4f4ee,0,.002,.07);break;
 case 'syringe':add(Cy(.016,.016,.14,10),0xe8f4ff,0,0,.06,P);add(Cy(.011,.011,.12,8),col,0,0,.06,P,0,0,1);add(Cy(.002,.002,.08,4),0xd0d0d0,0,0,.17,P);break;
 case 'pistol':add(Bx(.025,.06,.03),DK,0,-.02,0);add(Bx(.028,.03,.14),0x3a3a44,0,.01,.06);break;
 case 'rifle':add(Bx(.03,.05,.16),0x2a2228,0,0,-.06);add(Bx(.028,.04,.3),0x22222a,0,.01,.16);add(Cy(.009,.009,.42,8),0x18181e,0,.015,.5,P);add(Cy(.016,.016,.12,8),0x18181e,0,.05,.18,P);break;
 case 'sling':rod(-.05,.06,.01);add(Cy(.008,.008,.09,6),WD,.025,0,.1,P,0,-.4);add(Cy(.008,.008,.09,6),WD,-.025,0,.1,P,0,.4);break;
 case 'camera':add(Bx(.11,.075,.06),0x222228,0,0,.05);add(Cy(.03,.03,.06,12),0x111116,0,0,.1,P);break;
 case 'stick':rod(-.05,.5,.007,0x2a2a30);add(Bx(.07,.012,.13),0x1a1a20,0,0,.55);break;
 case 'lantern':add(Bx(.09,.13,.09),0xfff0a0,0,-.1,.05,0,0,0,1);add(Bx(.1,.02,.1),0x3a3a3a,0,-.03,.05);break;
 case 'cannon':add(Cy(.05,.06,.42,10),0x34343a,0,0,.12,P);add(Cy(.054,.054,.06,10),col,0,0,.2,P);add(Cy(.03,.03,.06,10),col,0,0,.35,P,0,0,1);break;
 case 'shield':{add(Cy(.14,.14,.025,16),0xb0b8c4,0,0,.04,P);add(new THREE.TorusGeometry(.14,.012,6,20),GD,0,0,.04);add(Sp(.03),GD,0,0,.06)}break;
 case 'bow':{const t=add(new THREE.TorusGeometry(.32,.009,6,24,Math.PI*.8),0x6a3a2a,0,0,0);t.rotation.set(0,P,Math.PI*.6)}break;
 default:return null}
 if(GUNW.has(k)){g.rotation.y=-Math.PI/2;const h=new THREE.Group();h.rotation.z=25*D2R;h.add(g);return h}/* 12/21 총은 겨눴을 때 앞을 보게(점검 화면 wr 로 맞춤) */
 return g}
/* 효과 조각: dl=늦게 시작(초) */
const fxAdd=(o,d,k,x={})=>{scene.add(o);const f={o,t:0,d,k,...x};if(f.dl>0)o.visible=false;FX.push(f);return f};
function crescent(x,y,z,r,col,yaw,tilt,d,dl,w=.24){const o=new THREE.Mesh(new THREE.RingGeometry(r*(1-w),r,40,1,-1.25,2.5),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));o.position.set(x,y,z);o.rotation.set(tilt,-yaw,0,'YXZ');return fxAdd(o,d,'slash',{dl})}
function gring(x,z,r,col,d,dl,y=.05){const o=new THREE.Mesh(new THREE.RingGeometry(.84,1,48),ADD(col));o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.userData.r=r;return fxAdd(o,d,'boom',{dl})}
function streak(a,b,col,wd,d,dl=0){const L=a.distanceTo(b),o=new THREE.Mesh(new THREE.PlaneGeometry(L,wd),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));o.position.copy(a).lerp(b,.5);o.lookAt(b);o.rotateY(Math.PI/2);o.rotateX(Math.PI/2);return fxAdd(o,d,'fade',{dl})}
function beam(a,b,col,r,d,dl=0){const L=a.distanceTo(b),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,10,1,true),ADD(col));o.position.copy(a).lerp(b,.5);o.lookAt(b);o.rotateX(Math.PI/2);return fxAdd(o,d,'beam',{dl})}
function proj(kind,a,b,col,d,dl=0,arc=0,end){let geo,mat=new THREE.MeshBasicMaterial({color:col});
 if(kind==='arrow'){geo=new THREE.CylinderGeometry(.008,.008,.34,5);geo.rotateX(Math.PI/2);mat=toonC(0xe8dcc0)}else if(kind==='bullet'){geo=new THREE.CylinderGeometry(.012,.012,.22,5);geo.rotateX(Math.PI/2);mat=new THREE.MeshBasicMaterial({color:0xfff0a0})}
 else if(kind==='stone'){geo=new THREE.DodecahedronGeometry(.035);mat=toonC(0x8a8478)}else if(kind==='card'){geo=new THREE.BoxGeometry(.07,.004,.1);mat=new THREE.MeshBasicMaterial({color:0xfff6e0})}else if(kind==='shell'){geo=new THREE.CylinderGeometry(.025,.025,.14,6);geo.rotateX(Math.PI/2);mat=toonC(0xe8e8ec)}else geo=new THREE.SphereGeometry(.07,10,8);
 const o=new THREE.Mesh(geo,mat);o.position.copy(a);return fxAdd(o,d,'proj',{dl,a:a.clone(),b:b.clone(),arc,orient:kind!=='orb'&&kind!=='stone',spin:kind==='card'||kind==='stone',end})}
/* 평타: 무기에 맞는 궤적·탄 */
function atkFx(f,V){const K=V.kit,w=wpnOf(K),col=K[5];
 if(f.k==='slash'){const x=f.x/100,z=f.y/100;if(HEAVY.has(w)){gring(x,z,.55,col,.26,0);burst(x,.08,z,6,GEO.shard,[toonC(0x8a7a62),toonC(0xb0a080)],1.2,1.6,.4,7);shakeT=Math.max(shakeT,.06)}
  else{crescent(x,.55,z,.34,col,f.a,-.9,.2,0);if(DUAL.has(K[3]||''))crescent(x,.62,z,.3,col,f.a+.4,-1.9,.2,.07)}return}
 const a=new THREE.Vector3(f.x1/100,.62,f.y1/100),b=new THREE.Vector3(f.x2/100,.5,f.y2/100),pk=PROJ[w]||'orb';
 if(pk==='beam'){beam(a,b,col,.012,.14);gring(b.x,b.z,.25,col,.2,0)}else if(pk==='flash'){gring(a.x,a.z,.35,0xffffff,.18,0,.6);proj('orb',a,b,0xffffff,.16)}
 else{const o=proj(pk,a,b,pk==='orb'?col:col,pk==='stone'||pk==='shell'?.3:pk==='arrow'?.22:.18,0,pk==='stone'||pk==='shell'?.5:pk==='arrow'?.18:.06);if(pk==='orb')o.o.scale.setScalar(.8)}}
/* 필살기 */
let ultC=null,ulbAge=9,ulfAge=9,ulfCol='#fff';const ulb=document.body.appendChild(Object.assign(document.createElement('div'),{id:'ulb',innerHTML:'<img alt=""><div><em></em><b></b></div>'})),ulf=document.body.appendChild(Object.assign(document.createElement('div'),{id:'ulf'}));
/* 12/21 땅 갈라짐(사용자「스킬 쓰면 땅 갈라지는 것도」): 중심에서 들쭉날쭉한 금 7~9갈래 + 틈 속 스킬 색 빛 + 그을린 자국. 퍼지며 생겼다가 서서히 사라짐 */
function mkCrack(col,s){const g=new THREE.Group(),PG=mkCrack.G||(mkCrack.G=new THREE.PlaneGeometry(1,1)),D=new THREE.Color(0x0e0906),C=new THREE.Color(col);
 const seg=(x1,z1,x2,z2,w,y,c,add,op)=>{const m=new THREE.Mesh(PG,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:op,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));const L=Math.hypot(x2-x1,z2-z1);m.scale.set(L+w*.6,w,1);m.rotation.x=-Math.PI/2;m.rotation.z=-Math.atan2(z2-z1,x2-x1);m.position.set((x1+x2)/2,y,(z1+z2)/2);m.userData.op=op;g.add(m)};
 const sc=new THREE.Mesh(new THREE.CircleGeometry(.7*s,20),new THREE.MeshBasicMaterial({color:0x140c08,transparent:true,opacity:.6,depthWrite:false}));sc.rotation.x=-Math.PI/2;sc.position.y=.012;sc.userData.op=.6;g.add(sc);
 const n=7+Math.floor(Math.random()*3);for(let i=0;i<n;i++){let a=i/n*Math.PI*2+Math.random()*.5,x=0,z=0,w=.2*s;const k=3+Math.floor(Math.random()*2),len=(.38+Math.random()*.42)*s;
  for(let j=0;j<k;j++){a+=(Math.random()-.5)*.9;const l=len/k,nx=x+Math.cos(a)*l,nz=z+Math.sin(a)*l;seg(x,z,nx,nz,w,.015,D,0,.95);seg(x,z,nx,nz,w*.22,.02,C,1,.55);
   if(j>0&&Math.random()<.45){const b=a+(Math.random()<.5?1:-1)*(.6+Math.random()*.5),bl=l*.7;seg(nx,nz,nx+Math.cos(b)*bl,nz+Math.sin(b)*bl,w*.6,.015,D,0,.9)}x=nx;z=nz;w*=.72}}
 return g}
/* 12/21 스킬1·2: 효과 첫 낱말과 클래스로 동작을 고른다 */
function skClip(cls,ef,w){const e=ef.split(';')[0].split(':'),k=e[0],gun=GUNW.has(w)||w==='rifle';
 if(k==='heal')return e[1]==='one'?'sk_heal1':'sk_heal2';if(k==='grd')return /heal|support|mage/.test(cls)?'sk_cast':'sk_block';if(k==='taunt')return 'sk_taunt';if(k==='dash')return 'sk_dodge';if(k==='pet')return 'sk_whistle';
 if(k==='buf')return /fist|crush|sword|tamer|guard/.test(cls)?'sk_power':'sk_cheer';if(k==='mark'||k==='slow'||k==='stun')return gun?'g_atk':cls==='support'?'sk_throw':'sk_cast';
 if(k==='aoe')return gun?'g_atk':/crush|fist|sword|guard|tamer/.test(cls)?'sk_sweep':'sk_slam';
 return gun?'g_atk':cls==='sword'?'sk_thrust':cls==='fist'?'sk_combo':cls==='rogue'?'sk_cross':/crush|guard|tamer/.test(cls)?'sk_smash':cls==='support'?'sk_throw':'sk_cast'}
let skc=null;function skCut(V,e){if(NOCG)return;const id=V.f.id,st0=V.u.stage>=1;if(!skc){skc=document.createElement('div');skc.id='skc';skc.innerHTML='<img alt=""><div><em></em><b></b></div>';document.body.appendChild(skc)}
 cgFirst([...(st0?[`../cg/${id}/UA${e.n}_torn.webp`]:[]),`../cg/${id}/UA${e.n}_skill.webp`,`../cg/${id}/x_portrait.webp`],r=>{skc.querySelector('img').src=r.u;skc.querySelector('em').textContent=V.u.nm;skc.querySelector('b').textContent=e.nm;skc.style.setProperty('--c','#'+new THREE.Color(V.kit?V.kit[5]:0xffffff).getHexString());skc.classList.remove('on');void skc.offsetWidth;skc.classList.add('on');clearTimeout(skc.tm);if(!FZ)skc.tm=setTimeout(()=>skc.classList.remove('on'),1300)})}
function skFx(V,e){const u=V.u,col=V.kit?V.kit[5]:0xffffff,k=e.ef.split(';')[0].split(':')[0],t=st.U.find(x=>x.id===e.to),p=V.g.position,up=new THREE.Vector3(0,.6,0);
 play(V,skClip(u.cls||'',e.ef,V.kit?V.kit[2]:''),1);num(u.x/100,V.h+.55,u.y/100,e.nm,'say');skCut(V,e);
 if(k==='heal'){VS.forEach((W2,i)=>{const x=W2.u;if(x.side!==u.side||x.down)return;if(e.ef.startsWith('heal:one')&&W2!==VS.filter(v=>!v.u.side&&!v.u.down).sort((a,b)=>a.u.hp/a.u.hp0-b.u.hp/b.u.hp0)[0])return;const pl=new THREE.Mesh(GEO.pillar,ADD(col));pl.position.set(x.x/100,1.2,x.y/100);pl.scale.set(.3,.3,.3);fxAdd(pl,.5,'pillar',{dl:i*.04});burst(x.x/100,.2,x.y/100,8,GEO.spark,[ADD(col)],1,2.6,.6,-1.2)})}
 else if(k==='buf'||k==='grd'){VS.forEach(W2=>{const x=W2.u;if(x.side!==u.side||x.down)return;if(k==='grd'&&!/heal|support|mage/.test(u.cls||'')&&W2!==V)return;gring(x.x/100,x.y/100,.7,col,.45,0,.5);burst(x.x/100,.3,x.y/100,6,GEO.spark,[ADD(col)],.8,2.2,.5,-1)})}
 else if(k==='taunt'){gring(p.x,p.z,1.6,col,.5,0,.6);gring(p.x,p.z,2.4,col,.5,.12,.4)}
 else if(t){const tg=new THREE.Vector3(t.x/100,0,t.y/100);if(k==='aoe'){gring(tg.x,tg.z,1.1,col,.45,.1);const cr=mkCrack(col,1);cr.position.set(tg.x,0,tg.z);fxAdd(cr,1.8,'crack',{dl:.15});burst(tg.x,.1,tg.z,10,GEO.shard,[toonC(0x8a7a62)],2,2.6,.6,8)}
  else{crescent(tg.x,.6,tg.z,.85,col,Math.atan2(tg.z-p.z,tg.x-p.x)-.3,-.25,.26,.08,.15);burst(tg.x,.6,tg.z,10,GEO.spark,[ADD(col),MSPK[2]],2,1.8,.4,3);if(k==='stun')gring(tg.x,tg.z,.9,0xffffff,.4,0,.6)}}}
function ultFx(V){const u=V.u,K=V.kit,w=wpnOf(K),c=K[6]||ULTC[w]||'smash',col=K[5],t=st.U.find(x=>x.id===u.tgt)||u,p0=V.g.position.clone(),tg=new THREE.Vector3(t.x/100,0,t.y/100),yaw=Math.atan2(tg.z-p0.z,tg.x-p0.x),up=new THREE.Vector3(0,.6,0);
 ulb.querySelector('img').src=V.f.pimg||`../cg/${V.f.id}/x_portrait.webp`;ulb.querySelector('b').textContent=K[4];ulb.querySelector('em').textContent=u.nm;ulb.style.setProperty('--c','#'+new THREE.Color(col).getHexString());ulbAge=0;ulfAge=0;ulfCol='#'+new THREE.Color(col).getHexString();
 ultC={a:[p0.x,p0.z],b:[tg.x,tg.z],t:1.2};ultCg(V);stopT=Math.max(stopT,.42);shakeT=Math.max(shakeT,.3);
 const spark=(p,n,s=3)=>burst(p.x,p.y,p.z,n,GEO.spark,[ADD(col),MSPK[2]],s,2.2,.5,3);
 if(c==='beast'){petGo(V,1);spark(tg.clone().add(up),18,3)}
 else if(c==='slash'){const me=new THREE.Vector3(u.x/100,0,u.y/100);streak(p0.clone().add(up),me.clone().add(up),col,.22,.35);
  const n=u.ty==='agi'?4:1;for(let i=0;i<n;i++){const dl=.06+i*.09;crescent(tg.x,.6,tg.z,n>1?.75:1.15,col,yaw+(i%2?.9:-.3)*(n>1?1:0),n>1?-.4-i*.5:-.25,.32,dl,.2);crescent(tg.x,.55,tg.z,n>1?.6:.95,0xffffff,yaw+(i%2?.9:-.3)*(n>1?1:0),n>1?-.4-i*.5:-.25,.22,dl,.08)}
  gring(tg.x,tg.z,1.5,col,.45,.08);spark(tg.clone().add(up),26,3.6)}
 else if(c==='spin'){for(let i=0;i<3;i++){crescent(p0.x,.45+i*.08,p0.z,1.25,col,yaw+i*2.1,-Math.PI/2+.12,.3,i*.08,.3);gring(p0.x,p0.z,1.3+i*.45,col,.35,i*.08)}spark(p0.clone().add(up),24,4);burst(p0.x,.1,p0.z,14,GEO.shard,[toonC(0x8a7a62)],2.4,2.4,.6,8)}
 else if(c==='smash'){for(let i=0;i<3;i++)gring(tg.x,tg.z,1.1+i*.7,i?col:0xffffff,.42,i*.08);burst(tg.x,.1,tg.z,22,GEO.shard,[toonC(0x8a7a62),toonC(0xb0a080),toonC(0x5a5048)],2.6,3.6,.8,9);spark(tg.clone().add(up),16,3);shakeT=Math.max(shakeT,.5);
  const pl=new THREE.Mesh(GEO.pillar,ADD(col));pl.position.set(tg.x,1.4,tg.z);pl.scale.set(.6,.4,.6);fxAdd(pl,.35,'pillar',{dl:.02})}
 else if(c==='rain'){proj('arrow',p0.clone().add(up),p0.clone().add(new THREE.Vector3(0,4,0)),col,.18,0,0);for(let i=0;i<18;i++){const r=Math.sqrt(Math.random())*.85,a=Math.random()*TAU,e=new THREE.Vector3(tg.x+Math.cos(a)*r,.02,tg.z+Math.sin(a)*r);proj('arrow',e.clone().add(new THREE.Vector3(-.4,3.2,-.3)),e,col,.2,.18+i*.025,0,()=>gring(e.x,e.z,.22,col,.2,0))}gring(tg.x,tg.z,1,col,.6,.15)}
 else if(c==='shot'){const a=p0.clone().add(up),b=tg.clone().add(new THREE.Vector3(0,.5,0));gring(a.x,a.z,.45,col,.22,0,.6);
  if(w==='rifle'){beam(a,b,col,.05,.4,.05);beam(a,b,0xffffff,.018,.3,.05);gring(tg.x,tg.z,1.2,col,.45,.1);spark(b,28,4)}
  else if(w==='cannon'&&K[4].includes('미사일')){for(let i=0;i<10;i++){const e=new THREE.Vector3(tg.x+(Math.random()-.5)*1.4,.05,tg.z+(Math.random()-.5)*1.1);proj('shell',a.clone().add(new THREE.Vector3(0,.2,0)),e,col,.42,i*.05,1.4,()=>{gring(e.x,e.z,.5,col,.3,0);burst(e.x,.1,e.z,5,GEO.spark,[ADD(col)],2,2,.3,3)})}}
  else if(w==='cannon'){beam(a,b,col,.1,.45,.08);beam(a,b,0xffffff,.035,.35,.08);gring(tg.x,tg.z,1.6,col,.5,.12);spark(b,30,4.4)}
  else{const pk=PROJ[w]||'bullet';for(let i=0;i<7;i++){const e=b.clone().add(new THREE.Vector3((Math.random()-.5)*.4,(Math.random()-.5)*.3,(Math.random()-.5)*.4));proj(pk,a,e,col,.16,i*.06,pk==='stone'?.4:0,()=>burst(e.x,e.y,e.z,4,GEO.spark,[ADD(col)],1.6,1.4,.25,3))}gring(tg.x,tg.z,.9,col,.4,.3)}}
 else if(c==='heal'){const me=new THREE.Vector3(u.x/100,0,u.y/100),mc=new THREE.Group();[[.95,1,48],[.7,.74,48],[.78,.86,6]].forEach(([a,b,s])=>mc.add(new THREE.Mesh(new THREE.RingGeometry(a,b,s),ADD(col))));mc.rotation.x=-Math.PI/2;mc.position.set(me.x,.04,me.z);mc.scale.setScalar(1.4);fxAdd(mc,.9,'circle');
  VS.forEach((W2,i)=>{const e=W2.u;if(e.side!==u.side||e.down)return;const pl=new THREE.Mesh(GEO.pillar,ADD(col));pl.position.set(e.x/100,1.4,e.y/100);pl.scale.set(.45,.4,.45);fxAdd(pl,.6,'pillar',{dl:.1+i*.05});burst(e.x/100,.2,e.y/100,12,GEO.spark,[ADD(col),MSPK[2]],1.2,3.4,.7,-1.5)});ulfCol='#'+new THREE.Color(col).getHexString()}/* 12/21 회복 스킬: 시전자 발밑 회복진 + 아군마다 빛기둥 */
 else if(c==='flash'){ulfCol='#ffffff';gring(p0.x,p0.z,2.4,0xffffff,.5,0,.6);gring(tg.x,tg.z,1.4,col,.45,.06);spark(p0.clone().add(up),20,4)}
 else{const mc=new THREE.Group();[[.95,1,48],[.7,.74,48],[.78,.86,3],[.78,.86,3]].forEach(([a,b,s],i)=>{const m=new THREE.Mesh(new THREE.RingGeometry(a,b,s),ADD(col));if(i===3)m.rotation.z=Math.PI;mc.add(m)});mc.rotation.x=-Math.PI/2;mc.position.set(tg.x,.04,tg.z);mc.scale.setScalar(1.05);fxAdd(mc,.75,'circle');
  const pl=new THREE.Mesh(GEO.pillar,ADD(col));pl.position.set(tg.x,1.4,tg.z);fxAdd(pl,.5,'pillar',{dl:.16});burst(tg.x,.2,tg.z,24,GEO.spark,[ADD(col),MSPK[2]],1.4,4.2,.7,-1.5);gring(tg.x,tg.z,1.5,col,.45,.18);
  const a=p0.clone().add(up);proj('orb',a,tg.clone().add(new THREE.Vector3(0,.6,0)),col,.16,0,.2)}
 if(c!=='heal'&&c!=='flash'){const C0=c==='spin'?p0:tg,cr=mkCrack(col,c==='smash'?1.9:c==='slash'?1.25:1.5);cr.position.set(C0.x,0,C0.z);fxAdd(cr,2.4,'crack',{dl:c==='rain'?.5:.12});burst(C0.x,.1,C0.z,c==='smash'?16:10,GEO.shard,[toonC(0x8a7a62),toonC(0x5a5048)],2.2,3,.7,9)}}
/* 12/21 필살기 CG: cg/<id>/UL1_skill.webp → 없으면 cg/x_battle/<id>.webp, 있으면 필살기 때 전장 뒤에 1.6초(장비 파손·사망 CG와 같은 연출). 그림은 개발 세션에 요청함, 파일만 생기면 자동 */
function cgFirst(L,cb){const s=L[0];if(!s)return;if(CGOK[s]===0)return cgFirst(L.slice(1),cb);cgPrep(s,r=>{CGOK[s]=1;cb(r)},()=>{CGOK[s]=0;cgFirst(L.slice(1),cb)})}
function ultCg(V){if(NOCG)return;const u=V.u;cgFirst([...(V.jt?[`../cg/x_joint/${V.jt}.webp`]:[]),...(u.stage>=1?[`../cg/${V.f.id}/UL2_torn.webp`]:[]),`../cg/${V.f.id}/UL1_skill.webp`,`../cg/x_battle/${V.f.id}.webp`]/* 12/21 장비가 깨진 뒤엔 UL2_torn(같은 필살기, 옷 찢김) */,r=>{cgShow({id:u.id,src:r.u,w:r.w,nm:u.nm,t:V.kit[4],c:'own'});cgLeft=FZ?1e9:1.6})}
/* 띠·섬광·카메라 (전투 시계) */
function ultDraw(dt){if(dt<9){ulbAge+=dt;ulfAge+=dt}const a=ulbAge,x=a<.16?-110+110*(1-Math.pow(1-a/.16,3)):a<1?0:Math.min(130,(a-1)/.2*130);ulb.style.opacity=a<1.2?1:0;ulb.style.transform=`translateX(${x}%) skewX(-12deg)`;ulf.style.background=ulfCol;ulf.style.opacity=(Math.max(0,1-ulfAge/.2)*.35).toFixed(3)}

/* 12/21 테이머의 짐승(사용자 「히나는 테이머, 짐승이 나가야」): kit.js 8번째 칸 = 짐승 종류. 보이는 것만(계산은 주인 몫).
   평소엔 주인 옆을 따라다니고, 주인이 칠 때 대상에게 들이받고 돌아온다. 필살기(갈래 beast)는 크게 돌진. 주인이 쓰러지면 작아지며 사라진다 */
function petMesh(k){const g=new THREE.Group(),b=new THREE.Group();b.rotation.y=-Math.PI/2;g.add(b);const legs=[],add=(geo,c,x,y,z,sc,rz=0,ol=1,glow=0)=>{const m=new THREE.Mesh(geo,glow?new THREE.MeshBasicMaterial({color:c}):toonC(c));m.position.set(x,y,z);if(sc)m.scale.set(...sc);m.rotation.z=rz;b.add(m);if(ol){const o=new THREE.Mesh(geo,outlineMat(.012));o.position.copy(m.position);o.scale.copy(m.scale);o.rotation.copy(m.rotation);b.add(o)}return m},Sp=r=>new THREE.SphereGeometry(r,14,10),Cap=(r,l)=>new THREE.CapsuleGeometry(r,l,4,10);
 /* 12/21 둥근 SD 짐승(상자 모양은 싸구려 같아 버림) */
 if(k==='cow'){const W=0xf8f5f0,K=0x2e2a2c,PK=0xf4b6ae;add(Cap(.17,.26),W,0,.36,0,null,Math.PI/2);add(Sp(.085),K,.04,.42,.15,[1.1,.9,.25],0,0);add(Sp(.07),K,-.14,.34,-.15,[1,.9,.25],0,0);add(Sp(.06),K,-.06,.5,.0,[1.2,.3,1],0,0);
  add(Sp(.15),W,.3,.5,0);add(Sp(.09),PK,.42,.44,0,[.75,.7,1.05]);for(const s of[-1,1]){add(new THREE.ConeGeometry(.025,.09,8),0xeadfc4,.3,.66,s*.08,null,s*.0);add(Sp(.05),W,.24,.56,s*.15,[.6,.35,1]);add(Sp(.022),0x151215,.4,.54,s*.075,null,0,0);add(Sp(.012),0x6a3a3a,.48,.44,s*.035,null,0,0)}
  add(Sp(.05),PK,-.04,.2,0,[1,.7,1]);add(new THREE.CylinderGeometry(.012,.012,.18,5),W,-.33,.36,0,null,-.6);add(Sp(.03),K,-.39,.28,0);
  for(const [x,z] of[[.16,.1],[.16,-.1],[-.16,.1],[-.16,-.1]]){const l=add(Cap(.05,.12),W,x,.12,z);legs.push(l);add(Sp(.05),K,x,.03,z,[1,.5,1],0,0)}}
 else{const G=0x8a8a9a,D=0x4c4c5a;add(Cap(.13,.24),G,0,.33,0,null,Math.PI/2);add(Sp(.13),G,.27,.44,0);add(new THREE.ConeGeometry(.06,.14,10),D,.4,.41,0,null,-Math.PI/2);for(const s of[-1,1]){add(new THREE.ConeGeometry(.035,.1,6),D,.26,.58,s*.07);add(Sp(.02),0xff4a3a,.37,.47,s*.06,null,0,0,1)}
  add(new THREE.ConeGeometry(.05,.24,8),G,-.3,.4,0,null,Math.PI/2+.7);for(const [x,z] of[[.14,.08],[.14,-.08],[-.14,.08],[-.14,-.08]])legs.push(add(Cap(.04,.12),D,x,.11,z))}
 return{g,legs,l:0,hit:0,tp:null,big:0,ph:0}}function petStep(V,dt){const P=V.pet,u=V.u,y=V.yaw,fw=new THREE.Vector3(Math.sin(y),0,Math.cos(y)),sd=new THREE.Vector3(Math.cos(y),0,-Math.sin(y)),home=V.g.position.clone().addScaledVector(sd,-.55).addScaledVector(fw,-.22),old=P.g.position.clone();
 if(u.down){const s=Math.max(0,P.g.scale.x-dt*1.5);P.g.scale.setScalar(s);P.g.visible=s>0;return}
 if(P.l>0&&P.tp){P.l+=dt;const D=P.big?.6:.42,p=Math.min(1,P.l/D),dir=P.tp.clone().sub(home).setY(0),L=dir.length();dir.normalize();const reach=P.tp.clone().addScaledVector(dir,P.big?.1:-.3),k=P.big?(p<.55?p/.55:1-(p-.55)/.45):Math.sin(p*Math.PI);P.g.position.copy(home).lerp(reach,k);P.g.position.y=(P.big?.12:.06)*Math.sin(Math.min(1,p*2)*Math.PI);
  if(p>=(P.big?.5:.45)&&!P.hit){P.hit=1;const c=V.kit[5];if(P.big){for(let i=0;i<3;i++)gring(P.tp.x,P.tp.z,1+i*.6,i?c:0xffffff,.4,i*.07);burst(P.tp.x,.1,P.tp.z,22,GEO.shard,[toonC(0x8a7a62),toonC(0xb0a080)],2.6,3.4,.8,9);shakeT=Math.max(shakeT,.45)}else{gring(P.tp.x,P.tp.z,.45,c,.24,0);burst(P.tp.x,.1,P.tp.z,5,GEO.shard,[toonC(0x8a7a62)],1.2,1.5,.35,7)}}
  if(p>=1){P.l=0;P.big=0}}
 else P.g.position.lerp(home,Math.min(1,dt*6));
 const mv=P.g.position.clone().sub(old).setY(0),sp=mv.length()/Math.max(dt,1e-4);if(sp>.15){const a=Math.atan2(mv.x,mv.z);let d=a-P.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));P.g.rotation.y+=d*Math.min(1,dt*12)}else{let d=y-P.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));P.g.rotation.y+=d*Math.min(1,dt*6)}
 P.ph+=dt*Math.min(14,2+sp*9);const sw=Math.min(.7,sp*.6);P.legs.forEach((l,i)=>l.rotation.z=Math.sin(P.ph+(i%2?Math.PI:0)+(i>1?Math.PI:0))*sw)}
function petGo(V,big){const P=V.pet,t=st.U.find(x=>x.id===V.u.tgt);if(!P||!t||t.down&&!big)return;P.l=1e-4;P.hit=0;P.big=big?1:0;P.tp=new THREE.Vector3(t.x/100,0,t.y/100);if(big)streak(P.g.position.clone().setY(.4),P.tp.clone().setY(.4),V.kit[5],.3,.45)}

/* ── CG: 장비 파괴·사망 때 전장 뒤에 반투명으로 겹친다(전투는 계속) ── */
const cg=$('#cg'),cgt=$('#cgt');let cgT=0,cgLeft=0,cgGap=0,cgAge=9;const cgIm=cg.querySelector('img'),cgF=document.body.appendChild(Object.assign(document.createElement('div'),{id:'cgf'}));/* 12/21 CG 시간은 전투 시계로(녹화에서도 같은 길이) */
function cgShow(c){cgOn=c;cg.querySelector('img').src=c.src;cg.style.backgroundImage=c.w?'none':`url(${c.src})`;cg.className='on '+c.c+(c.w?' cut':'');cgt.querySelector('b').textContent=c.nm;cgt.querySelector('em').textContent=c.t;cgt.className='on '+c.c;cgLeft=FZ?1e9:2.8;cgAge=0;if(!FZ){stopT=Math.max(stopT,.32);shakeT=Math.max(shakeT,.22)}}
function cgHide(){cg.className='';cgt.className='';cgOn=null;cgGap=.35}
function cgPush(c){if(cgOn&&cgOn.id===c.id){cgShow(c);return}const k=cgQ.findIndex(x=>x.id===c.id);if(k>=0){cgQ[k]=c;return}if(cgOn){if(cgQ.length<2)cgQ.push(c)}else cgShow(c)}
function events(){for(;evI<st.ev.length;evI++){const e=st.ev[evI],V=VS.find(v=>v.u.id===e.f);if(!V)continue;const u=V.u,x=u.x/100,z=u.y/100;
  if(e.k==='rev'){num(V.u.x/100,V.h+.8,V.u.y/100,'협회 직원 · 다시 일으킴','lnk');gring(V.u.x/100,V.u.y/100,1,0x7aff9a,.4,0,.8);play(V,'idle')}
  else if(e.k==='link'){const s=window.SKL&&SKL.SYN.find(x=>x.k===e.lk);num(V.u.x/100,V.h+.85,V.u.y/100,'연계 · '+(s?s.nm:e.lk),'lnk');gring(V.u.x/100,V.u.y/100,.8,0xffd24a,.35,0,.5)}
  else if(e.k==='sk'){skFx(V,e)}
  else if(e.k==='joint'){const B=VS.find(v=>v.u.id===e.f2);play(V,'ult',1);if(B)play(B,'ult',1);if(V.kit){const kt=V.kit;V.kit=kt.slice();V.kit[4]=e.nm;V.jt=e.j;V.jb=B;V.ultAt=e.t;if(B)B.ultAt=e.t;ultFx(V);V.kit=kt;V.jt=null;ulb.querySelector('em').textContent=V.u.nm+(B?' × '+B.u.nm:'')+' · 합동';if(B&&B.kit){const T=st.U.find(x=>x.id===e.to);if(T){const cr=mkCrack(B.kit[5],1.6);cr.position.set(T.x/100,0,T.y/100);fxAdd(cr,2.4,'crack',{dl:.3});gring(T.x/100,T.y/100,2.4,B.kit[5],.6,.25)}}shakeT=Math.max(shakeT,.6)}}/* 12/21 합동 스킬: 둘 다 필살 동작 + 합동 띠 + 합동 CG(cg/x_joint/<k>) */
  else if(e.k==='ult'){play(V,'ult',1);if(V.kit&&V.kit[4]){V.ultAt=e.t;ultFx(V)}else num(x,V.h+.5,z,u.mon?'포효':SKULT[u.ty],'say')}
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
function cgFade(dt){cgK+=((cgOn?1:0)-cgK)*(dt>=9?1:Math.min(1,dt*5));if(dt<9){cgAge+=dt;if(cgOn){cgLeft-=dt;if(cgLeft<=0)cgHide()}else if(cgQ.length){cgGap-=dt;if(cgGap<=0)cgShow(cgQ.shift())}}}
/* 12/21 CG 연출(전투 시계로 움직여 녹화에서도 같음): 사선으로 열림 → 천천히 당겨짐, 번쩍임, 그동안 바닥·나무 흐려짐 */function cgDraw(){const e=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3),w=e(cgAge/.42),foe=cg.classList.contains('foe');cg.style.opacity=cgK.toFixed(3);cg.style.clipPath=foe?`polygon(0 0,${-30+150*w}% 0,${-5+150*w}% 100%,0 100%)`:`polygon(${130-150*w}% 0,100% 0,100% 100%,${105-150*w}% 100%)`;cgIm.style.transform=`scale(${(1.1-.1*e(cgAge/3)).toFixed(4)})`;cgF.style.opacity=(Math.max(0,1-cgAge/.16)*.28*(cgOn?1:0)).toFixed(3);const a=1-.88*cgK;GROUND[0].material.opacity=1-.82*cgK;GROUND[1].material.opacity=1-.92*cgK;ENVM.forEach(m=>m.opacity=a);ENVO.forEach(o=>o.visible=cgK<.35)}
/* 12/21 몸에 붙는 상태 표시: 강화(발밑 주황 고리)·방어(푸른 막)·표식(머리 위 붉은 ▼)·느림(발밑 하늘 고리)·지속 피해(불꽃 알갱이) */
function stVis(V,dt){const u=V.u;if(!u||u.down){if(V.sv)V.sv.g.visible=false;return}const T=st.t;
 if(!V.sv){const g=new THREE.Group(),M=(geo,c,op)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));m.visible=false;g.add(m);return m};
  const aura=M(new THREE.RingGeometry(.42,.52,32),0xff8a2a,.7);aura.rotation.x=-Math.PI/2;aura.position.y=.03;
  const slow=M(new THREE.RingGeometry(.3,.36,32),0x7ad8ff,.75);slow.rotation.x=-Math.PI/2;slow.position.y=.035;
  const bub=M(new THREE.SphereGeometry(.5,20,14),0x6ab8ff,.16);bub.position.y=.5;bub.scale.set(1,1.25,1);
  const mk=M(new THREE.ConeGeometry(.09,.18,4),0xff3a3a,.95);mk.rotation.x=Math.PI;
  V.sv={g,aura,slow,bub,mk,dotT:0};scene.add(g)}
 const s=V.sv,bf=u.bf||{},on=k=>bf[k]&&bf[k][1]>T;s.g.visible=true;s.g.position.set(u.x/100,0,u.y/100);
 s.aura.visible=!!(on('atk')&&bf.atk[0]>1);if(s.aura.visible){s.aura.rotation.z+=dt*2;s.aura.material.opacity=.5+.25*Math.sin(T*8)}
 s.bub.visible=!!(on('grd')&&bf.grd[0]<1);if(s.bub.visible)s.bub.material.opacity=.12+.06*Math.sin(T*6);
 s.mk.visible=!!on('mk');if(s.mk.visible)s.mk.position.y=V.h+.35+.05*Math.sin(T*6);
 s.slow.visible=!!(u.slowT>T);
 if(u.dot&&u.dot[1]>T){s.dotT-=dt;if(s.dotT<=0){s.dotT=.18;burst(u.x/100,.3+Math.random()*.5,u.y/100,2,GEO.spark,[ADD(0xff6a2a)],.5,1.6,.35,-2)}}}
function visuals(dt){VS.forEach(V=>{syncUnit(V,dt);stVis(V,dt)});syncTele();camUpdate(dt);spawnFx();stepFx(dt);PROPS.forEach(k=>k.rotation.y+=dt*1.4);cgFade(dt);cgDraw();ultDraw(dt);hud()}
/* 영상 뽑기용 ?rec=1 : 실시간 대신 __rec(ms) 한 번에 한 장면씩 진행·그리기 */let _rt=0;window.__rec=ms=>{frame(_rt+=ms);const im=document.getElementById('recim')||Object.assign(document.createElement('img'),{id:'recim'});im.style.cssText='position:fixed;inset:0;width:100%;height:100%';if(!im.parentNode)canvas.after(im);im.src=canvas.toDataURL('image/png')/*투명 유지: 뒤의 CG가 비치게*/;return im.decode()};
function frame(ts){if(!REC)requestAnimationFrame(frame);const dt=Math.min(.05,(ts-last)/1000||0);last=ts;if(!st)return;
 if(!FZ){let k=1;if(stopT>0){stopT-=dt;k=.08}if(!st.over)for(let i=0;i<spd;i++)RTB.skStep(st,dt*k);events();visuals(dt*spd*k);
  if(st.over&&!cgOn){endT+=dt;if(endT>1.6&&!$('#res').className){if(q.get('real')){try{sessionStorage.setItem('majo_war_det',JSON.stringify({w:st.over.win===0,own:st.U.filter(u=>u.side===0).map((u,i)=>({id:OWNID[i],down:!!u.down})).filter(o=>o.id),res:RTB.skResult?RTB.skResult(st):[]/* 12/21 몸 엔진용: 누가 쓰러졌고 무엇에 몇 번 맞았나 */,pris:PRISID.map(id=>({id,st:st.over.win===0?'resc':'lost'}))}))}catch(e){}document.querySelectorAll('#res .ret').forEach(a=>a.href='../index.html?wres=1');document.querySelectorAll('#res [data-a=new]').forEach(b=>b.remove())}$('#res h1').textContent=st.over.win===0?'승리':'패배';if(PRISN.length){const p=$('#pris');p.querySelectorAll('small').forEach(s=>s.textContent=st.over.win===0?'구출':'끌려갔다');p.classList.add(st.over.win===0?'ok':'no')}$('#res').className='on'+(st.over.win===0?'':' lose')}}}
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
 for(let i=0;i<ids.length;i++){const src=await loadModel(ids[i]);if(!src){say('모델 없음: '+ids[i]);continue}const R=glbRig(src,null),g=new THREE.Group();{const KT=KIT[ids[i]];if(KT){const wr=KT[2]&&wMesh(KT[2],KT[5]),wl=KT[3]&&wMesh(KT[3],KT[5]);if(wr&&R.B.hand_R){const W=(q.get('wr')||'').split('|')[i];let hold=wr;if(W){const [A,B]=W.split(';'),v=A.split(',').map(Number);wr.rotation.set(v[0]*D2R,v[1]*D2R,v[2]*D2R);if(B){const o=B.split(',').map(Number);hold=new THREE.Group();hold.rotation.set(o[0]*D2R,o[1]*D2R,o[2]*D2R);hold.add(wr)}}R.B.hand_R.add(hold);const MT=(q.get('mount')||'').split('|')[i];if(MT){/* 점검: 가슴에 붙이기 px,py,pz:rx,ry,rz */const [P0,R0]=MT.split(':'),pp=P0.split(',').map(Number),rr=(R0||'0,0,0').split(',').map(Number),k=wMesh(KT[2],KT[5]),inner=k.children[0]||k;R.B.hand_R.remove(hold);inner.rotation.set(rr[0]*D2R,rr[1]*D2R,rr[2]*D2R);inner.position.set(...pp);R.B.chest.add(inner)}}if(wl&&R.B.hand_L)R.B.hand_L.add(wl)}}g.add(R.rig);g.position.set((i%C+.5)*cw,-(Math.floor(i/C)+1)*ch+(fc?-.73:.07),Math.floor(i/C)*2);g.rotation.y=+(q.get('yaw')||.35);/* 12/21 점검: clips=a,b,c 로 칸마다 다른 동작, qp=JSON|JSON 로 칸마다 임의 자세 */const QP=(q.get('qp')||'').split('|'),cn=(q.get('clips')||'').split(',')[i]||q.get('clip')||'idle',cl=QP[i]?mkClip('qp'+i,1,()=>JSON.parse(QP[i])):CLIPS.find(c=>c.name===cn),m=new THREE.AnimationMixer(R.rig);m.clipAction(cl).play();m.setTime(+(q.get('ct')||.3)*cl.duration);if(fc){const bx=(i%C)*cw,by=-Math.floor(i/C)*ch,P=[new THREE.Plane(new THREE.Vector3(0,1,0),-(by-ch)),new THREE.Plane(new THREE.Vector3(0,-1,0),by)];renderer.localClippingEnabled=true;g.traverse(o=>{if(o.material)o.material.clippingPlanes=P})}if(i%C===0){const bk=new THREE.Mesh(new THREE.PlaneGeometry(C*cw,ch),new THREE.MeshBasicMaterial({color:'#b9b4c0',fog:false}));bk.position.set(C*cw/2,-(Math.floor(i/C)+.5)*ch,Math.floor(i/C)*2-.8);scene.add(bk)}scene.add(g);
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
