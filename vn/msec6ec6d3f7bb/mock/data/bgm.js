/* 12/22 BGM (「BGM도 넣고」) — 음원 파일 없이 코드로 소리를 만든다(WebAudio). 화면·상황마다 곡이 바뀐다.
   곡: title 타이틀 / dungeon 던전 / dorm 숙소 / market 암시장 / assoc 협회 / war 부대·전쟁 / battle 전투 / scene 장면
   - 어느 화면에 어느 곡인지는 src/ui_v3_zm.js 의 bgmPick() 이 정한다. 여기는 소리만.
   - 진짜 음원이 생기면: mockup/bgm/<곡>.mp3|ogg 를 넣고 python tools/build_bgm.py → data/bgm_index.js (window.BGMFILES) → 그 곡만 파일로 바뀐다.
   - 끄기: localStorage.majo_bgm='0' (메뉴 → BGM) · 음량: majo_bgmv 0|1|2 (메뉴 → 음량)
   - 브라우저 규칙: 첫 누름 뒤에 소리가 난다. 화면을 내리면 멈춘다.
   - 검사: BGM.render(곡, 초) 가 소리를 그려서 최대값·평균값을 돌려준다(tools/bgm_check.py). BGM.score(곡, 초) 는 낸 음의 목록(악보)을 돌려준다.
   - 12/22 「던전 느낌이 아닌데」: 던전 곡은 고전 RPG 던전 곡 23개의 악보를 잰 틀로 다시 썼다(tools/bgm_ref_dungeon.json · 企画_画面の整理_1222.md §6b). */
(function(){
'use strict';
const FILES=window.BGMFILES||{},AC=window.AudioContext||window.webkitAudioContext,OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
const VOLS=[0.32,0.6,0.95];
const ls=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},lset=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const isOn=()=>ls('majo_bgm','1')!=='0',volI=()=>Math.max(0,Math.min(2,+ls('majo_bgmv','1')||0));
const mtof=m=>440*Math.pow(2,(m-69)/12);
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ── 소리의 길: 곡(dry·mid·far) → 곡 페이더 → 전체 음량 → 누르개 → 스피커 / 울림(동굴 같은 긴 잔향) ── */
function chain(c,vol){
 const m=c.createGain();m.gain.value=vol;
 const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.knee.value=10;comp.ratio.value=3;comp.attack.value=.012;comp.release.value=.28;
 m.connect(comp);comp.connect(c.destination);
 const len=Math.floor(c.sampleRate*3.4),ir=c.createBuffer(2,len,c.sampleRate);
 for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch),r=rng(7+ch*13);let lp=0;for(let i=0;i<len;i++){const x=(r()*2-1)*Math.pow(1-i/len,2.6);lp+=(x-lp)*.32;d[i]=lp}}
 const cv=c.createConvolver();cv.buffer=ir;const ri=c.createGain(),ro=c.createGain();ro.gain.value=.5;ri.connect(cv);cv.connect(ro);ro.connect(m);
 const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),nd=nb.getChannelData(0),r2=rng(11);for(let i=0;i<nd.length;i++)nd[i]=r2()*2-1;
 return{c,m,ri,nb}}
function mkBus(ch){const c=ch.c,fd=c.createGain(),fw=c.createGain();fd.gain.value=0;fw.gain.value=0;fd.connect(ch.m);fw.connect(ch.ri);
 const mk=(d,w)=>{const g=c.createGain(),a=c.createGain(),b=c.createGain();a.gain.value=d;b.gain.value=w;g.connect(a);a.connect(fd);g.connect(b);b.connect(fw);return g};
 return{c,nb:ch.nb,fd,fw,dry:mk(1,.1),mid:mk(.9,.38),far:mk(.7,.85),nodes:[]}}

/* ── 악기 ── (KS 낮은 지속음 · KP 깔리는 화음 · KB 종 · KL 뜯는 줄 · KE 전기 피아노 · KD 북: 휴대폰 스피커에서도 들리게 가운데 음을 키운 값) */
const KS=.4,KP=2.3,KB=1.9,KL=1.7,KE=1.9,KD=.6,KV=1;
/* 검사용: NL 이 있으면 낸 음을 적는다(악보). SOLO 가 있으면 그 성부만 소리 낸다 */
let NL=null,SOLO=null;const mute=(v,t,m,d)=>{if(NL)NL.push([+t.toFixed(3),m,+(d||0).toFixed(3),v]);return !!SOLO&&SOLO!==v};
function env(g,t,a,peak,hold,rel){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.setValueAtTime(peak,t+a+hold);g.gain.linearRampToValueAtTime(0,t+a+hold+rel)}
function pad(B,out,t,m,dur,vel,o){if(mute('pad',t,m,dur))return;o=o||{};vel*=KP;const c=B.c,f=mtof(m),g=c.createGain(),lp=c.createBiquadFilter(),cut=o.cut||900,att=o.att==null?1.4:o.att,rel=o.rel==null?2.2:o.rel,end=t+dur+rel+.05,det=o.det==null?7:o.det;
 lp.type='lowpass';lp.Q.value=.6;lp.frequency.value=cut;if(o.sweep){lp.frequency.setValueAtTime(cut*.55,t);lp.frequency.linearRampToValueAtTime(cut,t+att+dur*.4)}
 [[-det,.5,f],[det,.5,f]].concat(o.sub?[[0,.35,f/2]]:[]).forEach(([d,k,ff],i)=>{const os=c.createOscillator(),og=c.createGain();os.type=i<2?(o.type||'sawtooth'):'triangle';os.frequency.value=ff;os.detune.value=d;og.gain.value=k;os.connect(og);og.connect(lp);os.start(t);os.stop(end)});
 lp.connect(g);env(g,t,att,vel,Math.max(0,dur-att),rel);g.connect(out)}
function bell(B,out,t,m,dur,vel){if(mute('bell',t,m,dur*.3))return;vel*=KB;const c=B.c,f=mtof(m);
 [[1,1,1],[2,.34,.6],[3.01,.17,.4],[4.2,.08,.25],[5.4,.035,.16]].forEach(([r,k,dk])=>{if(f*r>9000)return;const os=c.createOscillator(),og=c.createGain();os.type='sine';os.frequency.value=f*r;og.gain.setValueAtTime(0,t);og.gain.linearRampToValueAtTime(vel*k,t+.006);og.gain.setTargetAtTime(0,t+.006,dur*dk/4.2);os.connect(og);og.connect(out);os.start(t);os.stop(t+dur*dk*1.7+.1)})}
function pluck(B,out,t,m,dur,vel,o){if(mute('pluck',t,m,dur*.5))return;o=o||{};vel*=KL;const c=B.c,f=mtof(m),os=c.createOscillator(),os2=c.createOscillator(),lp=c.createBiquadFilter(),g=c.createGain(),c0=o.cut||2600;
 os.type=o.type||'sawtooth';os2.type='triangle';os.frequency.value=f;os2.frequency.value=f*1.003;lp.type='lowpass';lp.Q.value=1.1;lp.frequency.setValueAtTime(c0,t);lp.frequency.setTargetAtTime(Math.max(420,c0*.3),t,.1);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel,t+.004);g.gain.setTargetAtTime(0,t+.004,dur/4.5);os.connect(lp);os2.connect(lp);lp.connect(g);g.connect(out);os.start(t);os2.start(t);os.stop(t+dur*1.6+.1);os2.stop(t+dur*1.6+.1)}
function ep(B,out,t,m,dur,vel){if(mute('ep',t,m,dur))return;vel*=KE;const c=B.c,f=mtof(m);
 [['sine',1,1,.25,.35],['triangle',1.004,.3,.3,.3]].forEach(([ty,r,k,dk,sus])=>{const os=c.createOscillator(),og=c.createGain();os.type=ty;os.frequency.value=f*r;og.gain.setValueAtTime(0,t);og.gain.linearRampToValueAtTime(vel*k,t+.008);og.gain.setTargetAtTime(vel*k*sus,t+.008,dk);og.gain.setTargetAtTime(0,t+dur,.16);os.connect(og);og.connect(out);os.start(t);os.stop(t+dur+1.2)});
 const b=c.createOscillator(),bg=c.createGain();b.type='sine';b.frequency.value=f*4;bg.gain.setValueAtTime(0,t);bg.gain.linearRampToValueAtTime(vel*.3,t+.004);bg.gain.setTargetAtTime(0,t+.004,.07);b.connect(bg);bg.connect(out);b.start(t);b.stop(t+.5)}
function sub(B,out,t,m,dur,vel,o){if(mute('sub',t,m,dur))return;o=o||{};vel*=KS;const c=B.c,g=c.createGain(),att=o.att==null?.6:o.att,rel=o.rel==null?1.2:o.rel;env(g,t,att,vel,Math.max(0,dur-att),rel);g.connect(out);
 [[1,1],[2,.5],[3,.18]].forEach(([r,k])=>{const os=c.createOscillator(),og=c.createGain();os.type='sine';os.frequency.value=mtof(m)*r;og.gain.value=k;os.connect(og);og.connect(g);os.start(t);os.stop(t+dur+rel+.1)})}
function bass(B,out,t,m,dur,vel){if(mute('bass',t,m,dur))return;vel*=.8;const c=B.c,f=mtof(m),os=c.createOscillator(),s=c.createOscillator(),lp=c.createBiquadFilter(),g=c.createGain();os.type='sawtooth';s.type='triangle';os.frequency.value=f;s.frequency.value=f;lp.type='lowpass';lp.frequency.value=780;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel,t+.008);g.gain.setTargetAtTime(vel*.6,t+.008,.08);g.gain.setTargetAtTime(0,t+dur*.85,.05);os.connect(lp);s.connect(lp);lp.connect(g);g.connect(out);os.start(t);s.start(t);os.stop(t+dur+.45);s.stop(t+dur+.45)}
function thump(B,out,t,vel,f0,f1,dec){if(mute('drum',t,-1,0))return;vel*=KD;const c=B.c,os=c.createOscillator(),g=c.createGain();os.type='sine';os.frequency.setValueAtTime(f0,t);os.frequency.exponentialRampToValueAtTime(f1,t+dec*.45);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel,t+.004);g.gain.setTargetAtTime(0,t+.004,dec/4);os.connect(g);g.connect(out);os.start(t);os.stop(t+dec*1.7+.05)}
function noise(B,out,t,vel,type,freq,q,dec){if(mute('drum',t,-1,0))return;const c=B.c,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=B.nb;s.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel,t+.002);g.gain.setTargetAtTime(0,t+.002,dec/4);s.connect(f);f.connect(g);g.connect(out);s.start(t,(t*7.13)%1.7);s.stop(t+dec*1.7+.05)}
const taiko=(B,out,t,v)=>{thump(B,out,t,v,118,46,.5);noise(B,out,t,v*.25,'lowpass',320,.7,.12)},kick=(B,out,t,v)=>thump(B,out,t,v,150,48,.26),
 snare=(B,out,t,v)=>{noise(B,out,t,v,'bandpass',1900,.8,.16);thump(B,out,t,v*.5,210,170,.08)},hat=(B,out,t,v)=>noise(B,out,t,v,'highpass',7000,.7,.05),
 tek=(B,out,t,v)=>{noise(B,out,t,v,'bandpass',3200,2,.06);thump(B,out,t,v*.6,520,380,.05)},rim=(B,out,t,v)=>noise(B,out,t,v,'bandpass',1700,3,.05);
function drip(B,out,t,vel,f){if(mute('fx',t,-1,0))return;const c=B.c,os=c.createOscillator(),g=c.createGain();os.type='sine';os.frequency.setValueAtTime(f,t);os.frequency.exponentialRampToValueAtTime(f*.62,t+.07);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel,t+.003);g.gain.setTargetAtTime(0,t+.003,.045);os.connect(g);g.connect(out);os.start(t);os.stop(t+.5)}
function wind(B,out,t,vel,freq){if(mute('fx',t,-1,0))return;const c=B.c,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain(),l2=c.createOscillator(),l2g=c.createGain();
 s.buffer=B.nb;s.loop=true;f.type='bandpass';f.frequency.value=freq;f.Q.value=.7;g.gain.value=vel;l.frequency.value=.07;lg.gain.value=vel*.6;l.connect(lg);lg.connect(g.gain);l2.frequency.value=.11;l2g.gain.value=freq*.35;l2.connect(l2g);l2g.connect(f.frequency);
 s.connect(f);f.connect(g);g.connect(out);s.start(t);l.start(t);l2.start(t);B.nodes.push(s,l,l2)}

/* 목소리(「아」 합창): 톱니파 2개 → 모음의 자리 3곳만 통과. 떨림은 늦게 들어온다 */
function choir(B,out,t,m,dur,vel,o){if(mute('choir',t,m,dur))return;o=o||{};vel*=KV;const c=B.c,f=mtof(m),g=c.createGain(),mix=c.createGain(),att=o.att==null?.28:o.att,rel=o.rel==null?.9:o.rel,end=t+dur+rel+.1;
 const vib=c.createOscillator(),vg=c.createGain();vib.frequency.value=4.7;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(f*.005,t+att+.5);vib.connect(vg);vib.start(t);vib.stop(end);
 [-7,7].forEach(d=>{const os=c.createOscillator();os.type='sawtooth';os.frequency.value=f;os.detune.value=d;vg.connect(os.frequency);os.connect(mix);os.start(t);os.stop(end)});
 (o.oo?[[330,3,1],[820,5,.4],[2400,6,.12]]:[[620,3.2,1],[1080,4.5,.6],[2650,6,.22]]).forEach(([fq,q,k])=>{const bp=c.createBiquadFilter(),bg=c.createGain();bp.type='bandpass';bp.frequency.value=fq;bp.Q.value=q;bg.gain.value=k;mix.connect(bp);bp.connect(bg);bg.connect(g)});
 env(g,t,att,vel,Math.max(0,dur-att),rel);g.connect(out)}
/* 팀파니: 음높이가 있는 큰 북(배음 1 · 1.5 · 2 · 2.5) + 채 소리 */
function timp(B,out,t,m,vel){if(mute('timp',t,m,.6))return;vel*=KD;const c=B.c,f=mtof(m);
 [[1,1,.55],[1.5,.55,.4],[2,.3,.28],[2.5,.14,.2]].forEach(([r,k,dk])=>{const os=c.createOscillator(),og=c.createGain();os.type='sine';os.frequency.setValueAtTime(f*r*1.07,t);os.frequency.exponentialRampToValueAtTime(f*r,t+.05);og.gain.setValueAtTime(0,t);og.gain.linearRampToValueAtTime(vel*k,t+.005);og.gain.setTargetAtTime(0,t+.005,dk/2.2);os.connect(og);og.connect(out);os.start(t);os.stop(t+dk*2.2+.1)});
 const s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=B.nb;s.loop=true;fl.type='lowpass';fl.frequency.value=520;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel*.35,t+.003);g.gain.setTargetAtTime(0,t+.003,.03);s.connect(fl);fl.connect(g);g.connect(out);s.start(t,(t*3.31)%1.5);s.stop(t+.3)}
/* 조종(弔鐘): 큰 종. 배음이 어긋나 있고(단3도 배음) 오래 남는다 */
function toll(B,out,t,m,vel){if(mute('toll',t,m,2))return;vel*=KB;const c=B.c,f=mtof(m);
 [[.5,.45,4.2],[1,1,3.2],[1.19,.6,2.4],[1.5,.32,1.8],[2,.45,1.5],[2.4,.2,1],[3.01,.12,.7],[4.1,.06,.45]].forEach(([r,k,dk])=>{const os=c.createOscillator(),og=c.createGain();os.type='sine';os.frequency.value=f*r;og.gain.setValueAtTime(0,t);og.gain.linearRampToValueAtTime(vel*k,t+.008);og.gain.setTargetAtTime(0,t+.008,dk/2.6);os.connect(og);og.connect(out);os.start(t);os.stop(t+dk*2.4+.2)})}

/* ── 곡 (spb = 한 칸의 길이(초), tick(T,i,t) = i 번째 칸에 낼 소리) ── */
const TR={};
/* 타이틀: 라단조, 느린 성가. 2마디마다 화음, 종소리 가락 */
(()=>{const CH=[[38,50,57,62,65],[34,46,53,58,62],[41,48,53,57,60],[36,48,55,60,64],[38,50,57,62,65],[34,46,53,58,62],[31,43,50,55,58],[33,45,52,57,61]],
 ML=[[69,0,74,0],[77,0,76,74],[74,0,0,70],[77,0,74,0],[72,0,69,0],[65,0,69,72],[76,0,74,72],[67,0,0,0],[69,0,74,77],[81,0,79,77],[74,0,77,0],[82,0,81,77],[79,0,74,0],[70,0,74,79],[76,0,73,0],[69,0,0,0]];
 TR.title={spb:1,tick(T,i,t){const B=T.B,bar=Math.floor(i/4)%16,b=i%4;
  if(b===0&&bar%2===0){const C=CH[bar/2];sub(B,B.dry,t,C[0],8,.2,{att:1.2,rel:2});C.slice(1).forEach(m=>pad(B,B.mid,t,m,8,.05,{cut:1050,att:1.8,rel:2.6,sweep:1}));pad(B,B.far,t,C[C.length-1]+12,8,.03,{cut:2800,att:2.5,rel:3})}
  const m=ML[bar][b];if(m)bell(B,B.far,t,m,3.4,.15);
  if(b===0&&bar%4===0)taiko(B,B.far,t,.3);if(bar===15&&b>=2)taiko(B,B.far,t,.16+.08*(b-2))}}})();
/* 던전: 가단조. 고전 RPG 던전 곡 23개를 잰 틀 — 가운데 음역에서 초당 4음으로 도는 반복 음형 + 움직이는 저음(초당 2음) + 느린 선율(낮은 목소리) + 팀파니.
   음형 = 으뜸음(라)을 계속 짚고 그 사이를 다른 음이 돈다. 짚는 음이 반음 위·아래(시♭·솔#)로 흔들리는 마디가 섬뜩한 맛.
   앞 8마디 = 반음씩 내려가는 저음(라·솔#·솔·파#·파·파·미·미), 뒤 8마디 = 더 깊은 곳(레·레·미·라·파·레#·미·미). 한 칸 0.25초 · 한 마디 8칸 · 한 바퀴 32초.
   BAR = [저음, 저음 둘째 음, 짚는 음, 도는 음 셋(x·y·z), 줄 화음 세 음] (음형은 이 값보다 한 옥타브 위에서 친다) · ML = [칸, 음, 길이(칸)] */
(()=>{const SP=.25,
 BAR=[[45,52,57,64,60,59, 57,60,64],[44,52,56,64,62,59, 59,62,64],[43,52,57,64,60,62, 57,60,64],[42,48,57,63,60,66, 57,60,63],[41,48,57,64,60,65, 57,60,65],[41,50,57,65,62,64, 57,62,65],[40,47,57,64,59,62, 52,59,64],[40,47,56,62,59,64, 56,59,62],
      [38,45,57,65,62,64, 57,62,65],[38,46,58,65,62,65, 58,62,65],[40,47,56,64,59,62, 56,59,64],[45,52,57,64,60,59, 57,60,64],[41,48,57,65,60,64, 57,60,65],[39,45,57,63,60,66, 57,60,63],[40,47,57,64,59,62, 52,59,64],[40,47,56,62,59,64, 56,59,62]],
 ML=[[[0,64,6]],[[0,62,4],[4,59,4]],[[0,60,6]],[[0,57,4],[5,60,3]],[[0,65,6]],[[0,62,5],[5,65,3]],[[0,64,8]],[[0,62,3],[3,59,3],[6,56,2]],
     [[0,57,4],[4,62,4]],[[0,62,4],[4,58,4]],[[0,59,4],[4,68,4]],[[0,69,8]],[[0,72,5],[5,69,3]],[[0,66,4],[4,63,4]],[[0,64,8]],[]],
 drum=(B,t,v)=>{thump(B,B.far,t,v,170,80,.32);noise(B,B.far,t,v*.45,'bandpass',650,.9,.1)};
 TR.dungeon={spb:SP,seed:3,key:9,gain:.8,init(T,t){wind(T.B,T.B.far,t,.03,520)},tick(T,i,t){const B=T.B,bar=Math.floor(i/8)%16,s=i%8,lap=Math.floor(i/128),r=T.r,C=BAR[bar],mv=s%2===1,o=(mv?[C[3],C[4],C[5],C[4]][(s-1)/2]:C[2])+12;
  pluck(B,B.mid,t,o,.8,mv?.09:(s===0?.07:.055),{cut:mv?5200:2400});                         /* 도는 음형: 짝수 칸 = 짚는 음, 홀수 칸 = 도는 음 */
  if(s===0){bass(B,B.dry,t,C[0],.7,.2);pluck(B,B.dry,t,C[0]+12,.6,.07,{cut:1100})}if(s===3)bass(B,B.dry,t,C[0],.2,.11);if(s===4)bass(B,B.dry,t,C[1],.45,.15);if(s===6)bass(B,B.dry,t,bar%8===7?44:C[0],.4,.12);   /* 저음(8·16마디 끝은 이끎음 솔#) */
  if(s===0){sub(B,B.dry,t,C[0],1.9,.08,{att:.04,rel:.5});[C[6],C[7],C[8]].forEach(m=>pad(B,B.mid,t,m,1.9,.034,{cut:1150,att:.45,rel:1.1}))}                 /* 줄 화음 */
  if(s===0)drum(B,t,.42);if(s===4)drum(B,t,.2);                                             /* 걸음 같은 북 */
  if(bar%8===0&&s===0)timp(B,B.far,t,bar?50:45,.34);if(bar===7&&s===6)timp(B,B.far,t,52,.2);if(bar===15&&s>=4)timp(B,B.far,t,52,.12+.07*(s-4));
  if(bar===0&&s===0)toll(B,B.far,t,57,.09);                                                /* 한 바퀴에 한 번 종 */
  if(lap>0||bar>=2)ML[bar].forEach(([st,m,d])=>{if(st!==s)return;choir(B,B.far,t,m,SP*d*.95,.3);if(lap%2===1&&bar>=8)choir(B,B.far,t,m+12,SP*d*.95,.08,{oo:1})});   /* 선율(두 바퀴째 뒤 8마디는 한 옥타브 위 목소리가 겹침) */
  if(r()<.04)drip(B,B.far,t+r()*.2,.06+r()*.04,900+r()*800)}}})();
/* 숙소: 바장조, 오르골 자장가 */
(()=>{const CH=[[41,53,57,60],[45,57,60,64],[38,50,53,57],[34,46,50,53],[41,53,57,60],[36,48,52,55],[38,50,53,57],[34,46,50,53]],
 ML=[[[0,81]],[[0,79],[4,76]],[[0,77],[6,74]],[[0,74],[4,77]],[[0,81],[4,84]],[[0,79],[6,76]],[[0,77],[4,81]],[[0,82],[4,79]]];
 TR.dorm={spb:.4545,tick(T,i,t){const B=T.B,bar=Math.floor(i/8)%8,s=i%8,C=CH[bar],lap=Math.floor(i/64);
  if(s===0){sub(B,B.dry,t,C[0],3.3,.13,{att:.1,rel:.8});C.slice(1).forEach(m=>pad(B,B.mid,t,m,3.6,.03,{type:'triangle',cut:2000,att:.8,rel:1.5}))}
  bell(B,B.mid,t,[C[1]+12,C[3]+12,C[2]+24,C[3]+12,C[1]+24,C[3]+12,C[2]+24,C[3]+12][s],1.7,s===0?.1:.07);
  ML[bar].forEach(([st,m])=>{if(st===s)bell(B,B.far,t,m,2.6,lap%2?.085:.12)})}}})();
/* 암시장: 미 프리지안, 손북과 뜯는 줄 */
(()=>{const BS=[[40,0,40,47,0,40,50,0],[40,0,40,47,0,40,50,0],[40,0,40,47,0,40,50,0],[40,0,40,47,0,40,52,0],[41,0,41,48,0,41,45,0],[41,0,41,48,0,41,45,0],[40,0,40,47,0,40,50,0],[40,0,40,47,0,47,50,0]],
 ML=[[[0,64],[2,65],[3,68],[4,69],[6,71]],[[0,69],[2,68],[3,65],[4,64]],[[4,76],[6,74]],[[0,72],[2,71],[4,68]],[[0,69],[2,72],[3,77],[4,76],[6,72]],[[0,69],[3,65],[4,64]],[[0,68],[2,71],[4,76],[6,77]],[[0,76],[4,64]]];
 TR.market={spb:.357,tick(T,i,t){const B=T.B,bar=Math.floor(i/8)%8,s=i%8,lap=Math.floor(i/64);
  if(s===0&&(bar===0||bar===4||bar===6)){const r0=bar===4?41:40,d=(bar===0?4:2)*8*.357;pad(B,B.mid,t,r0,d,.04,{cut:480,att:.8,rel:1.2});pad(B,B.mid,t,r0+7,d,.03,{cut:480,att:.8,rel:1.2})}
  const b=BS[bar][s];if(b)bass(B,B.dry,t,b,.32,.2);
  if(s===0||s===4)thump(B,B.dry,t,s?.22:.36,95,55,.3);if(s===1||s===3||s===6)tek(B,B.mid,t,.14);hat(B,B.dry,t,s%2?.07:.04);
  if(lap%2===0||bar>=4)ML[bar].forEach(([st,m])=>{if(st===s)pluck(B,B.mid,t,m,.95,.12,{cut:2400})})}}})();
/* 협회: 다단조, 도시의 라운지(전기 피아노) */
(()=>{const CH=[[36,[55,58,62,63]],[32,[55,56,60,63]],[29,[53,56,60,63]],[31,[53,55,60,62]],[36,[55,58,62,63]],[32,[55,56,60,63]],[29,[53,56,60,63]],[31,[53,55,59,62]]],PN=[75,77,79,82,84,87],
 HK={3:[[4,79],[6,77]],7:[[2,74],[4,79],[6,82]]};
 TR.assoc={spb:.4167,seed:5,tick(T,i,t){const B=T.B,bar=Math.floor(i/8)%8,s=i%8,C=CH[bar],r=T.r;
  if(s===0)C[1].forEach((m,k)=>ep(B,B.mid,t+k*.018,m,1.5,.085));if(s===3)C[1].slice(1).forEach(m=>ep(B,B.mid,t,m,.4,.045));if(s===5)C[1].forEach((m,k)=>ep(B,B.mid,t+k*.012,m,.9,.055));
  if(s===0)bass(B,B.dry,t,C[0],.8,.24);if(s===3)bass(B,B.dry,t,C[0],.3,.15);if(s===6)bass(B,B.dry,t,C[0]+7,.4,.16);if(s===7)bass(B,B.dry,t,C[0]+10,.3,.12);
  if(s===0||s===5)kick(B,B.dry,t,s?.2:.3);if(s===2||s===6)rim(B,B.mid,t,.1);hat(B,B.dry,t,s%2?.06:.03);
  if(HK[bar])HK[bar].forEach(([st,m])=>{if(st===s)ep(B,B.far,t,m,1.3,.09)});else if((s===2||s===4||s===6)&&r()<.28)ep(B,B.far,t,PN[Math.floor(r()*PN.length)],1.2,.07)}}})();
/* 부대·전쟁: 라단조 행진. 큰북·낮은 줄·뿔나팔 */
(()=>{const CH=[[38,[50,57,62,65]],[38,[50,57,62,65]],[34,[46,53,58,62]],[34,[46,53,58,62]],[36,[48,55,60,64]],[36,[48,55,60,64]],[38,[50,57,62,65]],[33,[45,52,57,61]]],
 OS=[[50,50,0,50,53,0,52,0],[50,50,0,50,53,0,52,0],[46,46,0,46,50,0,48,0],[46,46,0,46,50,0,48,0],[48,48,0,48,52,0,50,0],[48,48,0,48,52,0,50,0],[50,50,0,50,53,0,52,0],[45,45,0,45,49,0,52,0]],
 ML=[[[0,62,4],[4,65,4]],[[0,69,6],[6,67,2]],[[0,65,4],[4,62,4]],[[0,62,8]],[[0,64,4],[4,67,4]],[[0,72,8]],[[0,69,4],[4,65,4]],[[0,64,6],[6,61,2]]];
 TR.war={spb:.326,tick(T,i,t){const B=T.B,bar=Math.floor(i/8)%8,s=i%8,C=CH[bar],sp=.326;
  if(s===0){sub(B,B.dry,t,C[0],sp*8,.2,{att:.05,rel:.4});C[1].forEach(m=>pad(B,B.mid,t,m,sp*7.4,.04,{cut:1300,att:.25,rel:.7}))}
  const o=OS[bar][s];if(o)pluck(B,B.dry,t,o,.3,.12,{cut:1500});
  if(bar%4===3&&s>=4)thump(B,B.mid,t,.3+.05*(s-4),150-18*(s-4),70-8*(s-4),.3);else{if(s===0)taiko(B,B.mid,t,.5);if(s===3)taiko(B,B.mid,t,.26);if(s===6)taiko(B,B.mid,t,.36)}
  if(s===2||s===6)snare(B,B.mid,t,.11);if(s===5)snare(B,B.mid,t,.05);
  ML[bar].forEach(([st,m,d])=>{if(st===s)pad(B,B.mid,t,m,sp*d*.92,.075,{cut:1900,att:.07,rel:.45,det:5})})}}})();
/* 전투: 라단조, 빠르게 몰아침 */
(()=>{const CH=[[38,[62,65,69]],[38,[62,65,69]],[34,[62,65,70]],[36,[60,64,67]],[38,[62,65,69]],[38,[62,65,69]],[34,[62,65,70]],[33,[61,64,69]]],
 AR=[[74,69,77,69,74,69,76,69],[74,69,77,69,74,69,76,69],[74,70,77,70,74,70,77,70],[72,67,76,67,72,67,79,67],[74,69,77,69,81,69,77,69],[74,69,77,69,74,69,76,69],[74,70,77,70,82,70,77,70],[73,69,76,69,73,69,79,69]];
 TR.battle={spb:.238,tick(T,i,t){const B=T.B,bar=Math.floor(i/8)%8,s=i%8,C=CH[bar];
  bass(B,B.dry,t,C[0]+(s===3||s===7?12:0),.2,.13);
  if(bar%4===3&&s>=5)thump(B,B.mid,t,.34,170-25*(s-5),80-10*(s-5),.25);else{if(s===0||s===3||s===4)kick(B,B.dry,t,.42);if(s===2||s===6)snare(B,B.mid,t,.19)}
  hat(B,B.dry,t,s%2?.08:.05);
  if(s===0||s===3||s===6)C[1].forEach(m=>pad(B,B.mid,t,m,.2,.06,{cut:2200,att:.01,rel:.22}));
  pluck(B,B.mid,t,AR[bar][s],.34,.12,{cut:3200})}}})();
/* 장면: 가락 없음. 낮은 지속음·심장 소리·차가운 반짝임 */
TR.scene={spb:1,seed:9,init(T,t){wind(T.B,T.B.mid,t,.05,300)},tick(T,i,t){const B=T.B,s=i%16,r=T.r;
 if(s===0){sub(B,B.dry,t,38,16,.17,{att:3,rel:4});sub(B,B.dry,t,50,16,.05,{att:3,rel:4});sub(B,B.dry,t,39,16,.028,{att:5,rel:4})}
 if(s%8===0)[50,51,57].forEach(m=>pad(B,B.far,t,m,6,.045,{cut:640,att:4,rel:3}));
 if(s%2===0){thump(B,B.dry,t,.3,70,40,.25);thump(B,B.dry,t+.28,.19,64,38,.22)}
 if(r()<.13)bell(B,B.far,t+r()*.5,r()<.5?86:87,4,.045)}};

/* ── 틀기 ── */
let ctx=null,CH0=null,live=null,want=null,timer=null,sw=null,armed=false;
function startTrack(name,t0){
 if(FILES[name]){const a=new Audio(FILES[name]);a.loop=true;a.volume=0;const T={name,a,v:0};a.play().catch(()=>{});fadeA(T,1,1500);return T}
 const def=TR[name];if(!def)return null;const B=mkBus(CH0),T={name,def,B,step:0,next:t0+.06,r:rng(def.seed||1)};
 if(def.init)def.init(T,T.next);[B.fd,B.fw].forEach(g=>{g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(def.gain||1,t0+1.4)});return T}
function fadeA(T,to,ms){clearInterval(T.iv);const from=T.v,t0=Date.now();T.iv=setInterval(()=>{const k=Math.min(1,(Date.now()-t0)/ms);T.v=from+(to-from)*k;try{T.a.volume=Math.max(0,Math.min(1,T.v*VOLS[volI()]))}catch(e){}if(k>=1){clearInterval(T.iv);if(!to)T.a.pause()}},60)}
function stopTrack(T){if(!T)return;if(T.a){fadeA(T,0,1100);return}const t0=ctx.currentTime;[T.B.fd,T.B.fw].forEach(g=>{try{g.gain.cancelScheduledValues(t0);g.gain.setValueAtTime(g.gain.value,t0);g.gain.linearRampToValueAtTime(0,t0+1.1)}catch(e){}});
 setTimeout(()=>{T.B.nodes.forEach(n=>{try{n.stop()}catch(e){}});try{T.B.fd.disconnect();T.B.fw.disconnect()}catch(e){}},1700)}
function run(){const T=live;if(!T||T.a||!ctx||ctx.state!=='running')return;const lim=ctx.currentTime+.6;if(T.next<ctx.currentTime-.3){T.next=ctx.currentTime+.05}let n=0;while(T.next<lim&&n++<64){T.def.tick(T,T.step,T.next);T.next+=T.def.spb;T.step++}}
function apply(){sw=null;if(!ctx||!isOn())return;if(live&&live.name===want)return;const old=live;live=null;stopTrack(old);if(want&&(TR[want]||FILES[want])){live=startTrack(want,ctx.currentTime);run()}}
function boot(){if(ctx||!AC)return;try{ctx=new AC()}catch(e){ctx=null;return}CH0=chain(ctx,isOn()?VOLS[volI()]:0);timer=setInterval(run,120);
 document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden){ctx.suspend();if(live&&live.a)live.a.pause()}else if(isOn()){ctx.resume();if(live&&live.a)live.a.play().catch(()=>{})}});
 if(isOn()){if(ctx.state==='suspended')ctx.resume();apply()}else ctx.suspend()}
function arm(){if(armed)return;armed=true;const go=()=>{boot();if(ctx&&ctx.state==='suspended'&&isOn()&&!document.hidden)ctx.resume()};['pointerdown','keydown','touchend'].forEach(ev=>window.addEventListener(ev,go,{capture:true,passive:true}))}
/* 검사용: 곡을 sec 초 그려서 최대값·평균값(dBFS)·끊김을 돌려준다. pcm=1 이면 소리 자체(16비트, 22.05kHz, 좌우)도 준다 */
async function render(name,sec,pcm,solo){SOLO=solo||null;const sr=44100,oc=new OAC(2,Math.floor(sr*sec),sr),ch=chain(oc,VOLS[1]),def=TR[name],B=mkBus(ch),T={name,def,B,step:0,next:.06,r:rng(def.seed||1)};
 if(def.init)def.init(T,T.next);[B.fd,B.fw].forEach(g=>{g.gain.setValueAtTime(0,0);g.gain.linearRampToValueAtTime(def.gain||1,1.4)});
 while(T.next<sec){def.tick(T,T.step,T.next);T.next+=def.spb;T.step++}SOLO=null;
 const buf=await oc.startRendering(),L=buf.getChannelData(0),R=buf.getChannelData(1);let pk=0,sq=0,dmax=0,dc=0,clip=0;
 for(let i=0;i<L.length;i++){const a=Math.abs(L[i]),b=Math.abs(R[i]);if(a>pk)pk=a;if(b>pk)pk=b;if(a>=.999||b>=.999)clip++;sq+=L[i]*L[i]+R[i]*R[i];dc+=L[i];if(i){const d=Math.abs(L[i]-L[i-1]);if(d>dmax)dmax=d}}
 const o={name,sec,steps:T.step,peak:+pk.toFixed(3),peakDb:+(20*Math.log10(pk||1e-9)).toFixed(1),rmsDb:+(10*Math.log10(sq/(2*L.length)||1e-12)).toFixed(1),clip,jump:+dmax.toFixed(3),dc:+(dc/L.length).toFixed(4)};
 if(pcm){const n=Math.floor(L.length/2),out=new Int16Array(n*2);for(let i=0;i<n;i++){out[i*2]=Math.max(-1,Math.min(1,(L[i*2]+L[i*2+1])/2))*32767;out[i*2+1]=Math.max(-1,Math.min(1,(R[i*2]+R[i*2+1])/2))*32767}let s='';const u=new Uint8Array(out.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));o.pcm=btoa(s)}
 return o}
function score(name,sec){const oc=new OAC(2,2048,44100),def=TR[name],B=mkBus(chain(oc,VOLS[1])),T={name,def,B,step:0,next:.06,r:rng(def.seed||1)};NL=[];try{if(def.init)def.init(T,T.next);while(T.next<sec){def.tick(T,T.step,T.next);T.next+=def.spb;T.step++}}finally{var o=NL;NL=null}return{name,sec,spb:def.spb,key:def.key==null?null:def.key,notes:o}}
window.BGM={names:Object.keys(TR),ok:!!AC,on:isOn,vol:volI,cur:()=>live?live.name:null,want:()=>want,state:()=>ctx?ctx.state:'none',render,score,
 set(name){want=name;arm();if(!ctx)return;clearTimeout(sw);sw=setTimeout(apply,220)},
 toggle(){const v=!isOn();lset('majo_bgm',v?'1':'0');if(!ctx){if(v)boot();return v}const t=ctx.currentTime;
  if(v){ctx.resume();CH0.m.gain.cancelScheduledValues(t);CH0.m.gain.setValueAtTime(0,t);CH0.m.gain.linearRampToValueAtTime(VOLS[volI()],t+.5);if(live&&live.a)live.a.play().catch(()=>{});apply()}
  else{CH0.m.gain.cancelScheduledValues(t);CH0.m.gain.setValueAtTime(CH0.m.gain.value,t);CH0.m.gain.linearRampToValueAtTime(0,t+.35);if(live&&live.a)live.a.pause();setTimeout(()=>{if(!isOn()&&ctx)ctx.suspend()},450)}return v},
 setVol(i){i=Math.max(0,Math.min(2,i|0));lset('majo_bgmv',String(i));if(ctx&&isOn()){const t=ctx.currentTime;CH0.m.gain.cancelScheduledValues(t);CH0.m.gain.setValueAtTime(CH0.m.gain.value,t);CH0.m.gain.linearRampToValueAtTime(VOLS[i],t+.2)}if(live&&live.a)try{live.a.volume=live.v*VOLS[i]}catch(e){}return i}};
arm();
})();
