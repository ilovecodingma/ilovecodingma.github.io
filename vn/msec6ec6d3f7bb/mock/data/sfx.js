/* 소리 장치 (12/23) — 효과음 · 환경음 · 곡을 한 곳에서 낸다.
   · 효과음: data/sfx_pack.js (먼저 읽음) + bgm/sfx_more.js (뒤에 읽음). SFX.play('이름')
   · 환경음: bgm/amb_<이름>.js 를 필요할 때 읽어 끊김 없이 돌린다. SFX.amb('이름')
   · 곡: bgm/bgm_<이름>.js. BGM.set('이름') — 장소를 떠났다 돌아오면 멈춘 자리부터 잇는다.
   · 음량: BGM.level()/setLevel(0~10), SFX.level()/setLevel(0~10). 저장 열쇠 majo_vb · majo_vs · majo_bgm · majo_sfx
   전투 쪽에서 쓸 때: window.SFX.play('hit') 처럼 이름만 부르면 된다 (SFX.names() 로 목록). */
(function(){
'use strict';
const W=window,D=document,AC0=W.AudioContext||W.webkitAudioContext;
const get=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const VER=(()=>{try{return (D.currentScript.src.split('?')[1]||'')}catch(e){return ''}})();
let lvM=+get('majo_vb',get('majo_bgmv',null)==null?6:[3,6,9][+get('majo_bgmv',1)]||6),lvS=+get('majo_vs',7),onM=get('majo_bgm','1')!=='0',onS=get('majo_sfx','1')!=='0';
const cv=x=>Math.pow(Math.max(0,Math.min(10,x))/10,1.6);
let AC=null,bM,bS,bA,dk,unlocked=false,hidden=false;
const RAW=Object.assign({},W.SFXPACK||{}),BUF={},PEND={};          /* 짧은 소리 */
const LRAW={},LMETA={},LBUF={},LWAIT={},LUSE=[];                    /* 긴 소리(환경음·곡) */
const JING={fanfare:1,win:1,lose:1,over:1,month:1,start:1,moon:1,sting:1,horn:1,rare:1,shock:1};
const GAP={tap:35,hover:70,coin:90,coins:160,pay:120,next:60,chain:140,step:200,bell:600,notice:150,deny:150};
const MUSIC=['title','dungeon','dorm','market','assoc','war','battle','scene'];

function ctx(){
 if(AC||!AC0)return AC;
 try{AC=new AC0({latencyHint:'interactive',sampleRate:32000})}catch(e){try{AC=new AC0()}catch(e2){AC=null;return null}}
 const lim=AC.createDynamicsCompressor();lim.threshold.value=-9;lim.knee.value=8;lim.ratio.value=6;lim.attack.value=.004;lim.release.value=.18;
 const out=AC.createGain();out.gain.value=.95;lim.connect(out);out.connect(AC.destination);
 bM=AC.createGain();dk=AC.createGain();bS=AC.createGain();bA=AC.createGain();bM.connect(dk);dk.connect(lim);bS.connect(lim);bA.connect(lim);setG(0);return AC}
function setG(t){if(!AC)return;const n=AC.currentTime,r=(g,v)=>{g.gain.cancelScheduledValues(n);g.gain.setTargetAtTime(v,n,t||.03)};
 r(bM,onM?cv(lvM)*.8:0);r(bS,onS?cv(lvS):0);r(bA,onS?cv(lvS)*.75:0)}
function b64(s){const b=atob(s),n=b.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=b.charCodeAt(i);return u.buffer}
function decode(ab){return new Promise(res=>{try{const p=AC.decodeAudioData(ab,b=>res(b),()=>res(null));if(p&&p.catch)p.catch(()=>res(null))}catch(e){res(null)}})}
function lead(b){const d=b.getChannelData(0),n=Math.min(d.length,AC.sampleRate*.09|0);let s=0;while(s<n&&Math.abs(d[s])<.003)s++;return s>=n?0:Math.max(0,s/AC.sampleRate-.0015)}

/* ── 짧은 소리 */
function dec(name,i){const k=name+'#'+i;if(BUF[k])return Promise.resolve(BUF[k]);if(PEND[k])return PEND[k];
 return PEND[k]=decode(b64(RAW[name][i])).then(b=>{delete PEND[k];if(!b)return null;return BUF[k]={b,off:lead(b)}})}
const last={},lastI={},LOG=[];let nPlay=0;
function play(name,o){
 o=o||{};if(!onS||!RAW[name]||!unlocked||hidden||!ctx())return false;
 if(AC.state!=='running'){try{AC.resume()}catch(e){}}
 const now=performance.now(),gap=o.gap!=null?o.gap:(GAP[name]||45);if(now-(last[name]||0)<gap)return false;last[name]=now;
 const L=RAW[name];let i=Math.random()*L.length|0;if(L.length>1&&i===lastI[name])i=(i+1)%L.length;lastI[name]=i;
 const late=o.late!=null?o.late:(JING[name]?1500:260),dl=o.delay||0;
 dec(name,i).then(B=>{if(!B||!onS||hidden)return;const lag=(performance.now()-now)/1000;if(lag*1000>late)return;
  const s=AC.createBufferSource();s.buffer=B.b;s.playbackRate.value=(o.rate||1)*(1+(Math.random()*2-1)*(o.jit!=null?o.jit:(JING[name]?0:.035)));
  const g=AC.createGain();g.gain.value=o.vol!=null?o.vol:1;s.connect(g);let n=g;
  if(o.pan&&AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=o.pan;g.connect(p);n=p}
  n.connect(bS);s.start(AC.currentTime+Math.max(0,dl-lag),B.off);nPlay++;if(LOG.length<400)LOG.push(name);
  if(JING[name]&&o.duck!==0)duck(Math.max(.8,B.b.duration-B.off-.6+dl))});
 return true}
function seq(L){let ok=false;for(const x of L){if(typeof x==='string')ok=play(x)||ok;else ok=play(x[0],Object.assign({delay:x[1]||0},x[2]||{}))||ok}return ok}
const CORE=Object.keys(RAW);
function warm(){const ns=CORE;let k=0;(function go(){if(!AC||k>=ns.length)return;const n=ns[k++];if(JING[n]){setTimeout(go,0);return}let i=0;(function one(){if(i>=RAW[n].length){setTimeout(go,12);return}dec(n,i++).then(one)})()})()}

/* ── 긴 소리: 파일은 [앞머리][반복 구간][반복 앞부분 조금] — ls~le 를 돌린다 */
function script(name){if(LWAIT[name])return LWAIT[name].p;let ok;const p=new Promise(r=>ok=r);LWAIT[name]={p,ok};
 const s=D.createElement('script');s.src='bgm/'+name+'.js'+(VER?'?'+VER:'');s.async=true;s.onerror=()=>{delete LWAIT[name];ok(false)};D.head.appendChild(s);return p}
function pre(name){if(!LRAW[name]&&!LWAIT[name])script(name)}
W.SNDLOAD=function(name,b,meta){LRAW[name]=b;LMETA[name]=meta||{};if(LWAIT[name])LWAIT[name].ok(true)};
W.SNDPACK=function(o){for(const k in o)RAW[k]=o[k]};
function need(name){
 if(LBUF[name]){const i=LUSE.indexOf(name);if(i>=0)LUSE.splice(i,1);LUSE.push(name);return Promise.resolve(LBUF[name])}
 if(PEND['L'+name])return PEND['L'+name];
 return PEND['L'+name]=(LRAW[name]?Promise.resolve(true):script(name)).then(ok=>{if(!ok||!LRAW[name]||!ctx()){delete PEND['L'+name];return null}
  return decode(b64(LRAW[name])).then(b=>{delete PEND['L'+name];if(!b)return null;const m=LMETA[name],d=lead(b);
   const B={b,ls:(m.ls||0)+d,le:Math.min(b.duration,(m.le||b.duration)+d),g:m.g||1};if(B.le-B.ls<1){B.ls=0;B.le=b.duration}
   LBUF[name]=B;LUSE.push(name);const kind=name.slice(0,4),same=LUSE.filter(x=>x.slice(0,4)===kind);
   while(same.length>2){const x=same.shift();if((M&&M.busy(x))||(A&&A.busy(x)))continue;delete LBUF[x];LUSE.splice(LUSE.indexOf(x),1)}
   return B})})}
function Chan(bus,fi,fo){
 let cur=null,want=null;const pos={};
 const where=T=>{const el=AC.currentTime-T.t0+T.off;return el<T.le?el:T.ls+((el-T.ls)%(T.le-T.ls))};
 function stop(T,f){if(!T)return;const t=AC.currentTime;pos[T.name]=where(T);try{T.g.gain.cancelScheduledValues(t);T.g.gain.setValueAtTime(T.g.gain.value,t);T.g.gain.linearRampToValueAtTime(0,t+f);T.s.stop(t+f+.08)}catch(e){}}
 function start(name,B,f,keep){const s=AC.createBufferSource();s.buffer=B.b;s.loop=true;s.loopStart=B.ls;s.loopEnd=B.le;const g=AC.createGain();s.connect(g);g.connect(bus);
  let off=keep&&pos[name]||0;if(off>=B.le-.05)off=B.ls;const t=AC.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(B.g,t+f);s.start(t,off);return{name,s,g,t0:t,off,ls:B.ls,le:B.le}}
 function apply(){if(!AC||!unlocked)return;const name=want;
  if(!name){if(cur){stop(cur,fo);cur=null}return}
  if(cur&&cur.name===name)return;
  need(name).then(B=>{if(want!==name||!B||(cur&&cur.name===name))return;if(cur)stop(cur,fo);cur=start(name,B,fi,true)})}
 return{set(n){want=n||null;apply()},apply,cur:()=>cur&&cur.name,want:()=>want,busy:n=>!!(cur&&cur.name===n)||want===n}}
let wantM=null,wantA=null;
function duck(sec){if(!AC||!dk)return;const t=AC.currentTime;dk.gain.cancelScheduledValues(t);dk.gain.setTargetAtTime(.3,t,.06);dk.gain.setTargetAtTime(1,t+sec,.45)}

/* 버스는 문맥이 생긴 뒤에야 있으므로, 통로를 그때 다시 만든다 */
let M=null,A=null;
function boot(){if(!ctx())return;if(!M){M=Chan(bM,1.6,1.3);A=Chan(bA,1.2,1.0)}M.set(onM?wantM&&('bgm_'+wantM):null);A.set(onS?wantA&&('amb_'+wantA):null)}
function unlock(){if(!AC0)return;if(!ctx())return;const first=!unlocked;unlocked=true;if(AC.state!=='running'&&!hidden){try{AC.resume()}catch(e){}}
 if(first){boot();setTimeout(warm,60);}}
let moreAsk=0;function more(){if(moreAsk||RAW.fanfare)return;moreAsk=1;const s=D.createElement('script');s.src='bgm/sfx_more.js'+(VER?'?'+VER:'');s.async=true;D.head.appendChild(s)}
if(D.readyState==='complete')setTimeout(more,300);else W.addEventListener('load',()=>setTimeout(more,300));
['pointerdown','keydown','touchend','click'].forEach(ev=>D.addEventListener(ev,unlock,{capture:true,passive:true}));
D.addEventListener('visibilitychange',()=>{hidden=D.hidden;if(!AC)return;try{if(hidden)AC.suspend();else if(unlocked)AC.resume()}catch(e){}});

W.SFX={ok:!!AC0,play,seq,
 amb(n){wantA=n||null;if(A)A.set(onS?wantA&&('amb_'+wantA):null);else if(wantA&&onS)pre('amb_'+wantA)},ambCur:()=>A&&A.cur(),
 on:()=>onS,toggle(){onS=!onS;put('majo_sfx',onS?'1':'0');setG();if(A)A.set(onS?wantA&&('amb_'+wantA):null);return onS},
 level:()=>lvS,setLevel(v){lvS=Math.max(0,Math.min(10,Math.round(v)));put('majo_vs',lvS);if(!onS&&lvS>0){onS=true;put('majo_sfx','1');if(A)A.set(wantA&&('amb_'+wantA))}setG()},
 names:()=>Object.keys(RAW),has:n=>!!RAW[n],count:()=>nPlay,log:LOG,state:()=>AC?AC.state:'none',duck};
W.BGM={ok:!!AC0,names:MUSIC,
 on:()=>onM,cur:()=>{const c=M&&M.cur();return c?c.slice(4):null},want:()=>wantM,state:()=>!AC?'none':(!onM?'suspended':AC.state),
 set(n){if(n&&MUSIC.indexOf(n)<0)n='dungeon';if(wantM===n)return;wantM=n||null;if(M)M.set(onM?wantM&&('bgm_'+wantM):null);else if(wantM&&onM)pre('bgm_'+wantM)},
 toggle(){onM=!onM;put('majo_bgm',onM?'1':'0');setG();if(M)M.set(onM?wantM&&('bgm_'+wantM):null);return onM},
 level:()=>lvM,setLevel(v){lvM=Math.max(0,Math.min(10,Math.round(v)));put('majo_vb',lvM);if(!onM&&lvM>0){onM=true;put('majo_bgm','1');if(M)M.set(wantM&&('bgm_'+wantM))}setG()},
 vol:()=>lvM<=3?0:lvM<=6?1:2,setVol(i){this.setLevel([3,6,9][i]||6)},duck};
})();
