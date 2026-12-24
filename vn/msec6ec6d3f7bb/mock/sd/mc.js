/* 12/21 주인공전(간수장 출격) v3 — 1인칭, 쳐들어온 적 영웅 CG와 일대일 (企画_主人公戦.md)
   사용자「1인칭으로 적 영웅 CG와」「국민용사로」「피지컬로 뒤집을 수 있게」「다른 게임들 보고 만들어」
   참고한 것: 인피니티 블레이드(적이 휘두르는 방향으로 스와이프=막기, 막기·피하기가 이어지면 무너짐→자유 공격),
             펀치아웃(몸짓으로 예고, 패턴을 외워 이김), 타격감(맞는 순간 멈춤·하얀 번쩍임·밀려남·튀는 파편, 흔들림은 큰 것만)
   조작: 스와이프=할퀴기(손가락 길 그대로 발톱 자국)·막기(적 칼이 움직이는 방향으로) / 화면 왼쪽·오른쪽 탭=그쪽으로 피하기
        키보드: ←→↑↓=그 방향 스와이프, A·D=피하기
   레벨·달은 버틸 수 있는 실수와 판정 폭만 늘림. 큰 피해는 '무너뜨린 틈'에서만 → 약해도 손으로 이김
   주소: mc.html?foe=hero&bhp=.8&moon=0~24&lv=1&down=sena,hina&ret=   시험: &auto=1&bot=.7 &t=초 &fz=1 */
(()=>{'use strict';
const q=new URLSearchParams(location.search),$=s=>document.querySelector(s);
const cv=$('#c'),g=cv.getContext('2d');const W=1280,H=720;let S=1,OX=0,OY=0;
function fit(){S=Math.min(innerWidth/W,innerHeight/H);OX=(innerWidth-W*S)/2;OY=(innerHeight-H*S)/2;cv.width=innerWidth*devicePixelRatio;cv.height=innerHeight*devicePixelRatio}addEventListener('resize',fit);fit();
const toG=(cx,cy)=>[(cx-OX)/S,(cy-OY)/S];

/* ── 설정 ── */
const FOE=q.get('foe')||'hero',GDH=(window.GD&&GD.heroines||[]).find(h=>h.id===FOE)||{},FNM=GDH.name||'국민 용사';
const moon=Math.max(0,Math.min(24,+(q.get('moon')??12))),moonF=1-Math.abs(moon-12)/12;
const lv=Math.max(1,+(q.get('lv')||1)),bhp=Math.max(.05,Math.min(1,+(q.get('bhp')||.8)));
const DOWN=(q.get('down')||'sena,hina,nurse').split(',').filter(Boolean);
const AUTO=!!q.get('auto'),BP=+(q.get('bp')||0)/*자동전: 완벽 판정 비율*/,BOT=+(q.get('bot')||1),FZ=!!q.get('fz');
/* 12/21 사용자「그렇다고 피지컬로만 다 이길 수 있는 건 아니고」: 적의 힘(초월 30·네임드 15·일반 8)과 간수장 레벨의 차이 gap.
   밀릴수록 틈 피해↓·맞는 피해↑·보통 판정 폭↓(완벽 판정 0.08초는 그대로 = 고수는 밀려도 해볼 만, 보통은 못 이김) */
const FP=+(q.get('fp')||({'超越':30,'ネームド':15}[GDH.tier]||(FOE==='hero'?30:8))),GAP=Math.max(-1,Math.min(2,(FP-lv)/10));
const MC={hp0:Math.round(100*(1+Math.min(.5,(lv-1)*.05))),win:Math.max(.12,(.22+.05*moonF)*(1-.18*Math.max(0,GAP))),perf:.08*(1-.15*Math.max(0,GAP)),poke:.008,
  brk:.035*(GAP>0?1/(1+1.8*GAP):1+.25*-GAP),brkT:2.6,rageT:22/*이 시간이 지나면 광폭*/,hitM:Math.max(.6,1+.45*GAP),spd:1+.1*Math.max(0,GAP)};/* 12/21 사용자「피지컬로 뒤집을 수 있게」: 레벨은 체력만 조금, 판정 폭은 손 실력과 달뿐 */
const low=()=>st.p.hp/MC.hp0<.3;/* 궁지: 무너뜨리기 2번, 틈 피해 1.6배 */
/* 적의 수: 칼이 움직이는 방향 dir(-1=오른쪽→왼쪽, 1=왼쪽→오른쪽, 0=위→아래). 막기=같은 방향 스와이프, 피하기=칼이 오는 쪽 반대로 */
const MOVES=[['slash',.75],['slash',.65],['rest',.7],['over',.9],['rest',.8],['combo',.55],['rest',1]];
const HIT={slash:26,over:34,combo:20,feint:28,ult:55};
const MOONNM=moon===12?'보름달':moon===0||moon===24?'그믐':moon<12?'차오르는 달':'기우는 달';

/* ── 소리(WebAudio로 즉석 합성) ── */
let AC=null;function snd(k){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime,o=AC.createGain();o.connect(AC.destination);
  const noise=(d,f,v)=>{const b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length);const s=AC.createBufferSource(),fl=AC.createBiquadFilter();fl.type='bandpass';fl.frequency.value=f;s.buffer=b;s.connect(fl);fl.connect(o);o.gain.setValueAtTime(v,t);s.start(t)};
  const tone=(f,d,v,ty)=>{const s=AC.createOscillator();s.type=ty||'sine';s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(f*.4,t+d);const gg=AC.createGain();gg.gain.setValueAtTime(v,t);gg.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(gg);gg.connect(AC.destination);s.start(t);s.stop(t+d)};
  if(k==='whoosh')noise(.18,1800,.25);else if(k==='hit'){noise(.12,900,.5);tone(120,.15,.5)}else if(k==='big'){noise(.3,600,.7);tone(70,.35,.8)}
  else if(k==='parry'){tone(1800,.25,.25,'square');tone(2600,.18,.15,'triangle');noise(.08,4000,.3)}else if(k==='hurt'){tone(90,.3,.7,'sawtooth');noise(.2,400,.5)}else if(k==='block'){tone(900,.08,.15,'square')}}catch(e){}}

/* ── 그림 ── */
const IM={};function load(k,src,c){const im=new Image();im.onload=()=>{const o=c?cut(im):im;o.__k=k;if(o.white)o.white.__par=o;IM[k]=o};im.src=src}
function cut(im){const w=im.naturalWidth,h=im.naturalHeight,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(im,0,0);
  try{const D=x.getImageData(0,0,w,h),p=D.data,seen=new Uint8Array(w*h),sk=[];const wh=i=>p[i*4]>226&&p[i*4+1]>226&&p[i*4+2]>226;
   for(let i=0;i<w;i++)sk.push(i,(h-1)*w+i);for(let j=0;j<h;j++)sk.push(j*w,j*w+w-1);
   while(sk.length){const i=sk.pop();if(seen[i]||!wh(i))continue;seen[i]=1;p[i*4+3]=0;const X=i%w,Y=(i/w)|0;if(X>0)sk.push(i-1);if(X<w-1)sk.push(i+1);if(Y>0)sk.push(i-w);if(Y<h-1)sk.push(i+w)}
   x.putImageData(D,0,0)}catch(e){}
  const wc=document.createElement('canvas');wc.width=w;wc.height=h;const y=wc.getContext('2d');y.drawImage(c,0,0);y.globalCompositeOperation='source-in';y.fillStyle='#fff';y.fillRect(0,0,w,h);c.white=wc;/* 맞을 때 하얀 번쩍임용 */
  return c}
['BT0_gear','BT1_broken','BT2_torn'].forEach(k=>load(k,'../cg/'+FOE+'/'+k+'.webp',1));load('UL1','../cg/'+FOE+'/UL1_skill.webp');load('UL2','../cg/'+FOE+'/UL2_torn.webp');['UA1_skill','UA1_torn','UA2_skill','UA2_torn'].forEach(k=>load(k,'../cg/'+FOE+'/'+k+'.webp'));/* 12/22 개발 CG: 스킬 1=내려찍기, 2=연타, 장비가 깨지면 _torn */load('DOWN','../cg/'+FOE+'/BT3_down.webp');
load('BG','../cg/x_bg/BG42.webp');
const PIM={};DOWN.forEach(id=>{const im=new Image();im.src='../cg/'+id+'/x_portrait.webp';PIM[id]=im});

/* ── 상태 ── */
const stageOf=h=>h>.66?0:h>.33?1:2;
let st;
function reset(){st={t:0,ph:'in',inT:0,stop:0,slow:0,shake:0,red:0,cam:0,flash:0,
  p:{hp:MC.hp0,dodge:0,dDir:0,chain:0,iT:0},
  b:{hp:bhp,ph:'rest',pT:1.4,pi:0,kind:null,dir:0,tel:0,tel0:1,hurt:0,kx:0,ky:0,brk:0,reel:0,n2:0,fake:0,ultN:0,stage:stageOf(bhp)},
  trails:[],parts:[],nums:[],cuts:[],over:null,stats:{parry:0,dodge:0,brk:0,miss:0}}}
reset();

/* ── 입력 ── */
let ptr=null;
cv.addEventListener('pointerdown',e=>{const [x,y]=toG(e.clientX,e.clientY);ptr={pts:[[x,y]]}});
cv.addEventListener('pointermove',e=>{if(!ptr)return;ptr.pts.push(toG(e.clientX,e.clientY))});
cv.addEventListener('pointerup',e=>{if(!ptr)return;const P=ptr.pts,a=P[0],z=P[P.length-1],dx=z[0]-a[0],dy=z[1]-a[1];
  if(Math.hypot(dx,dy)>60)swipe(dx,dy,P);else if(a[0]<W*.35)dodge(-1);else if(a[0]>W*.65)dodge(1);ptr=null});
addEventListener('keydown',e=>{if(e.repeat)return;const k=e.code;
  if(k==='ArrowRight')swipe(1,0,[[420,400],[860,340]]);if(k==='ArrowLeft')swipe(-1,0,[[860,340],[420,400]]);if(k==='ArrowDown')swipe(0,1,[[640,180],[640,560]]);if(k==='ArrowUp')swipe(0,-1,[[640,560],[640,180]]);
  if(k==='KeyA')dodge(-1);if(k==='KeyD')dodge(1)});

/* ── 규칙 ── */
function num(x,y,s,c,big){st.nums.push({x,y,s,c,t:0,big})}
function sdir(dx,dy){return Math.abs(dx)>Math.abs(dy)?(dx>0?1:-1):(dy>0?0:9)}/* 9=위로 */
function swipe(dx,dy,P){if(st.ph!=='fight'||st.over)return;const b=st.b,d=sdir(dx,dy);snd('whoosh');
  st.trails.push({P:P.map(v=>v.slice()),t:0});
  /* 막기: 적이 휘두르는 중, 칼이 움직이는 방향으로 */
  if(b.ph==='tel'&&b.kind!=='ult'&&d===b.dir){if(b.tel<=MC.win){parry(b.tel<=MC.perf);return}if(b.tel<=MC.win*1.8){num(640,300,'일러','#aab');return}}
  const mid=P[(P.length/2)|0];
  if(b.brk>0){hitB(MC.brk*(.85+.3*Math.random())*(low()?1.6:1),mid,1,dx,dy);return}/* 무너진 틈: 큰 피해 */
  if(b.ph==='rest'||b.reel>0){hitB(MC.poke*(.8+.4*Math.random()),mid,0,dx,dy);return}
  snd('block');spark(mid[0],mid[1],'#ffe9a0',6);num(mid[0],mid[1]-30,'막힘','#aab')}
function parry(pf){const b=st.b;snd('parry');st.stats.parry++;st.stop=pf?.14:.09;st.flash=pf?.2:.12;spark(640,330,'#fff6c0',pf?40:24);num(640,250,pf?'완벽하게 막아냄':'막아냄',pf?'#fff':'#ffe680',1);
  b.ph='rest';b.pT=.6;b.reel=.5;b.kx=b.dir*-60;if(pf){st.stats.perf=(st.stats.perf||0)+1;hitB(.012,[640,330],0,b.dir,0)}if(!st.over)defended(false,pf)}
function dodge(dir){const p=st.p,b=st.b;if(st.ph!=='fight'||p.dodge>0||st.over)return;p.dodge=.36;p.dDir=dir;snd('whoosh');
  if(b.ph!=='tel')return;const need=b.dir===0?0:-b.dir;if(need!==0&&dir!==need)return;
  if(b.tel<=MC.win*1.15){const pf=b.tel<=MC.perf;p.iT=1;st.stats.dodge++;if(pf)st.stats.perf=(st.stats.perf||0)+1;num(dir<0?380:900,380,pf?'완벽 회피':'회피',pf?'#fff':'#9cf');st.slow=pf?.6:.35;defended(b.kind==='ult',pf)}}
function defended(big,pf){const p=st.p,b=st.b;p.chain+=pf?2:1;if(big||p.chain>=(low()?2:3)){p.chain=0;b.brk=MC.brkT;b.ph='rest';b.pT=MC.brkT+.4;st.stats.brk++;st.slow=.5;st.flash=.2;snd('big');if(low())st.shake=.4;num(640,200,low()?'궁지의 역습! — 찢어발겨라':'무너뜨렸다! — 마구 할퀴어라','#ff5050',1)}}
function josa(s){const c=s.charCodeAt(s.length-1)-44032;return c>=0&&c<11172&&c%28?'을':'를'}
function hitB(f,at,big,dx,dy){const b=st.b;b.hp=Math.max(0,b.hp-f);b.hurt=.12;b.hurtA=big?.55:.28;b.kx+=Math.sign(dx||0)*(big?40:22);b.ky+=Math.sign(dy||0)*(big?20:10);
  st.stop=big?.07:.04;if(big)st.shake=Math.max(st.shake,.25);snd(big?'big':'hit');spark(at[0],at[1],big?'#ff3030':'#ffd0a0',big?18:9,1);num(at[0]+20,at[1]-30,(f*100).toFixed(1)+'%',big?'#ff6060':'#ffe0b0',big);
  const s=stageOf(b.hp);if(s>b.stage){b.stage=s;st.slow=.45;st.flash=.25;for(let i=0;i<40;i++)st.parts.push({x:640+Math.random()*200-100,y:380+Math.random()*200-100,vx:Math.random()*600-300,vy:-Math.random()*500,t:0,d:1.1,c:Math.random()<.5?'#f4f0e6':'#d8b040',r:3+Math.random()*4,g:900});num(640,160,'장비 파손','#fff',1)}
  if(low())st.stats.lowHit=1;if(b.hp<=0)end(true)}
function spark(x,y,c,n,blood){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=150+Math.random()*450,bl=blood&&i%2;st.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120,t:0,d:.35+Math.random()*.3,c:bl?'#a00010':c,r:bl?3:2,g:bl?1200:300,bl})}}
function hitP(d){const p=st.p,b=st.b;if(p.iT){p.iT=0;return}p.hp=Math.max(0,p.hp-d);p.chain=0;st.red=.7;st.shake=.45;st.stop=.08;st.stats.miss++;snd('hurt');
  st.cuts.push({dir:b.dir,t:0});num(640,600,'-'+d,'#ff7070',1);if(p.hp<=0)end(false)}
function phase(){const h=st.b.hp;return h>.5?1:h>.25?2:3}
function bossStep(dt){const b=st.b;b.kx*=Math.pow(.002,dt);b.ky*=Math.pow(.002,dt);b.hurt=Math.max(0,b.hurt-dt);b.reel=Math.max(0,b.reel-dt);
  if(b.brk>0){b.brk-=dt;return}
  const rage=st.t>MC.rageT;if(rage&&!b.rageOn){b.rageOn=1;st.flash=.3;st.shake=.4;num(640,200,FNM+' 광폭 — 서둘러라','#ff3030',1)}const sp=[1,1,1.15,1.32][phase()]*MC.spd*(rage?1.45:1);b.pT-=dt*sp;
  if(b.ph==='tel'){b.tel-=dt*sp;if(b.kind==='feint'&&!b.fake&&b.tel<b.tel0*.5){b.fake=1;b.dir=-b.dir}
    if(b.tel<=0){b.ph='hit';b.pT=.25;hitP(Math.round(HIT[b.kind]*MC.hitM*(st.t>MC.rageT?2:1)));if(b.kind==='combo'&&b.n2<1){b.n2++;b.ph='tel';b.dir=-b.dir;b.tel=b.tel0=.5;b.pT=.8;b.botDone=0;st.p.iT=0}}}
  else if(b.pT<=0){let [k,d]=MOVES[b.pi%MOVES.length];b.pi++;
    if(k!=='rest'&&phase()>=2&&Math.random()<.3)k='feint';if(k!=='rest'&&++b.ultN%8===0)k='ult';
    if(k==='rest'){b.ph='rest';b.pT=d*(phase()===3?.6:1);return}
    b.ph='tel';b.kind=k;b.n2=0;b.fake=0;b.dir=k==='over'||k==='ult'?0:(Math.random()<.5?-1:1);b.tel=b.tel0=k==='ult'?1.3:k==='feint'?1:d;b.pT=b.tel+.4;b.botOk=Math.random()<BOT;b.botPf=b.botOk&&Math.random()<BP/BOT;b.botDone=0;st.p.iT=0}}
function step(dt){st.t+=dt;if(st.over){upFx(dt);return}
  if(st.ph==='in'){st.inT+=dt;if(st.inT>1.6)st.ph='fight';return}
  const p=st.p;p.dodge=Math.max(0,p.dodge-dt);st.cam+=((p.dodge>0?p.dDir*-160:0)-st.cam)*Math.min(1,dt*14);
  bossStep(dt);if(AUTO)bot(dt);upFx(dt)}
function upFx(dt){st.trails=st.trails.filter(s=>(s.t+=dt)<.32);st.cuts=st.cuts.filter(s=>(s.t+=dt)<.45);st.nums=st.nums.filter(n=>(n.t+=dt)<1);
  st.parts=st.parts.filter(s=>(s.t+=dt)<s.d);st.parts.forEach(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=s.g*dt;s.vx*=.98});
  st.shake=Math.max(0,st.shake-dt);st.red=Math.max(0,st.red-dt);st.flash=Math.max(0,st.flash-dt)}
let botCd=0;function bot(dt){const b=st.b;botCd-=dt;
  if(b.ph==='tel'){if(b.tel<(b.botPf?MC.perf*.92:Math.max(MC.perf*1.2,MC.win*.7))&&b.botOk&&!b.botDone){b.botDone=1;if(b.kind==='ult'||b.kind==='over'||Math.random()<.4)dodge(b.dir===0?1:-b.dir);else swipe(b.dir,0,[[640-b.dir*220,400],[640+b.dir*220,340]])}}
  else if(botCd<=0&&(b.brk>0||b.ph==='rest')){botCd=b.brk>0?.16:.3;const s=Math.random()<.5?1:-1;swipe(s,.3,[[640-s*200,300],[640,380],[640+s*200,460]])}}
function end(win){if(st.over)return;st.over={win,t:st.t};st.slow=1;st.flash=.4;
  try{sessionStorage.setItem('majo_mc',JSON.stringify({win,t:+st.t.toFixed(1),foe:FOE,moon,lv,down:DOWN,parry:st.stats.parry,brk:st.stats.brk,miss:st.stats.miss,comeback:!!(win&&st.stats.lowHit)}))}catch(e){}
  setTimeout(()=>{$('#resH').textContent=win?FNM+josa(FNM)+' 쓰러뜨렸다':'간수장이 쓰러졌다';
   $('#resT').innerHTML=win?`쓰러진 ${DOWN.length}명을 데리고 돌아온다<br><small>${st.t.toFixed(1)}초 · 막아냄 ${st.stats.parry} · 무너뜨림 ${st.stats.brk} · 맞음 ${st.stats.miss}</small>`:`간수장은 깊은 상처로 며칠 출격할 수 없다<br>쓰러진 ${DOWN.length}명은 ${FNM}에게 끌려간다`;
   $('#res').classList.remove('hide')},1800)}

/* ── 그리기 ── */
/* 12/22 살아 있는 그림(사용자 「GIF처럼 생동감, 그림이 통째로 미끄러지는 느낌 말고」): live.js(WebGL 격자)로
   숨·머리 끄덕임·머리카락·망토를 부위별로 움직이고, 칼·발은 고정(live.js HINT). WebGL 이 없으면 그냥 그림. */
function drawLive(im,x,y,w,h,T,A){if(!window.LIVE){g.drawImage(im,x,y,w,h);return}
  if(!im.__L){const P=im.__par;im.__L=P?LIVE(im,FOE+'/'+P.__k,(P.__L||(P.__L=LIVE(P,FOE+'/'+P.__k))).m):LIVE(im,FOE+'/'+im.__k)}
  im.__L.draw(g,x,y,w,h,T,A)}
function foeImg(){return [IM.BT0_gear,IM.BT1_broken,IM.BT2_torn][st.b.stage]||IM.BT0_gear}
function drawFoe(T){const b=st.b,im=foeImg();if(!im)return;const tel=b.ph==='tel',k=tel?1-b.tel/b.tel0:0;
  const h=650;let rot=0,sc=1;/* 숨쉬기는 drawLive가 */
  if(tel){sc*=1-.05*k;rot=(b.dir||0)*-.06*k}/* 휘두르기 전: 몸을 젖힘 */
  if(b.ph==='hit')sc*=1.16;if(b.brk>0)rot=Math.sin(T*9)*.02;if(b.reel>0)sc*=.97;
  const w=h*im.width/im.height;g.save();g.translate(640+st.cam+b.kx,720+b.ky+(b.brk>0?30:0));g.rotate(rot);g.scale(sc,sc);
  if(b.ph==='hit'){g.globalAlpha=.25;for(let i=1;i<=3;i++)g.drawImage(im,-w/2-(b.dir||0)*i*26,-h+i*6,w,h);g.globalAlpha=1}/* 돌진 잔상 */
  const LA=b.brk>0?.4:tel?1.6:1;drawLive(im,-w/2,-h,w,h,T,LA);if(b.hurt>0&&im.white){g.globalAlpha=b.hurt/.12*(b.hurtA||.3);drawLive(im.white,-w/2,-h,w,h,T,LA);g.globalAlpha=1}
  if(b.brk>0&&im.white){g.globalAlpha=.07+.05*Math.sin(T*12);drawLive(im.white,-w/2,-h,w,h,T,.4);g.globalAlpha=1}
  /* 칼끝 번쩍임: 오는 쪽에서, 막기/피하기 시점이면 크게 */
  if(tel&&b.kind!=='ult'){const gx=(b.dir===0?.15:b.dir*-.42)*w,gy=b.dir===0?-h*1.02:-h*.62,now=b.tel<=MC.win,r=now?70:20+30*k;
    g.save();g.globalCompositeOperation='lighter';const rg=g.createRadialGradient(gx,gy,0,gx,gy,r);rg.addColorStop(0,now?'rgba(255,255,255,1)':'rgba(255,240,200,.8)');rg.addColorStop(.3,now?'rgba(255,220,120,.8)':'rgba(255,200,120,.35)');rg.addColorStop(1,'rgba(255,180,80,0)');
    g.fillStyle=rg;g.fillRect(gx-r,gy-r,r*2,r*2);g.strokeStyle=now?'rgba(255,255,255,.95)':'rgba(255,230,180,.5)';g.lineWidth=now?4:2;g.beginPath();g.moveTo(gx-r*1.6,gy);g.lineTo(gx+r*1.6,gy);g.moveTo(gx,gy-r*1.6);g.lineTo(gx,gy+r*1.6);g.stroke();g.restore()}
  g.restore()}
function strokeTrail(P,k){if(P.length<2)return;const n=P.length;for(let c=-1;c<=1;c++){g.beginPath();for(let i=0;i<n;i++){const a=P[i],b=P[Math.min(n-1,i+1)],a0=P[Math.max(0,i-1)],nx=-(b[1]-a0[1]),ny=b[0]-a0[0],l=Math.hypot(nx,ny)||1;const x=a[0]+nx/l*c*26,y=a[1]+ny/l*c*26;i?g.lineTo(x,y):g.moveTo(x,y)}
  g.lineCap='round';g.lineJoin='round';g.strokeStyle=`rgba(255,40,40,${.55*(1-k)})`;g.lineWidth=16*(1-k*.6);g.stroke();g.strokeStyle=`rgba(255,245,235,${1-k})`;g.lineWidth=5*(1-k*.5);g.stroke()}}
function draw(){const T=st.t,b=st.b,p=st.p;g.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);g.fillStyle='#000';g.fillRect(0,0,innerWidth,innerHeight);
  g.translate(OX,OY);g.scale(S,S);g.save();if(st.shake>0){const s=st.shake*st.shake*80;g.translate((Math.random()-.5)*s,(Math.random()-.5)*s)}
  /* 배경 */
  if(IM.BG){const bw=W*1.25,bh=bw*IM.BG.height/IM.BG.width;g.drawImage(IM.BG,(W-bw)/2+st.cam*.35,(H-bh)/2-30,bw,bh)}else{g.fillStyle='#14101c';g.fillRect(0,0,W,H)}
  g.fillStyle=b.brk>0?'rgba(60,0,0,.45)':'rgba(5,3,12,.55)';g.fillRect(-40,-40,W+80,H+80);
  g.save();g.globalCompositeOperation='lighter';const mb=g.createLinearGradient(900,0,560,720);mb.addColorStop(0,`rgba(200,210,255,${.08+.12*moonF})`);mb.addColorStop(1,'rgba(200,210,255,0)');g.fillStyle=mb;g.beginPath();g.moveTo(820,0);g.lineTo(1040,0);g.lineTo(760,720);g.lineTo(420,720);g.fill();g.restore();
  /* 오는 쪽 가장자리가 붉어짐 */
  if(b.ph==='tel'&&b.kind!=='ult'){const k=1-b.tel/b.tel0;g.save();g.globalAlpha=.15+.5*k;const s=b.dir;let gr;
    if(s===0){gr=g.createLinearGradient(0,0,0,260);gr.addColorStop(0,'rgba(255,20,20,.8)');gr.addColorStop(1,'rgba(255,20,20,0)');g.fillStyle=gr;g.fillRect(0,0,W,260)}
    else{const x0=s<0?W:0;gr=g.createLinearGradient(x0,0,s<0?W-380:380,0);gr.addColorStop(0,'rgba(255,20,20,.8)');gr.addColorStop(1,'rgba(255,20,20,0)');g.fillStyle=gr;g.fillRect(s<0?W-380:0,0,380,H)}g.restore()}
  if(!(st.over&&st.over.win))drawFoe(T);
  else if(IM.DOWN){const k=Math.min(1,(st.t-st.over.t)/1.2),h=640,w=h*IM.DOWN.width/IM.DOWN.height;g.save();g.globalAlpha=k;g.beginPath();g.ellipse(640,380,w*.62,h*.55,0,0,7);g.clip();g.drawImage(IM.DOWN,640-w/2,380-h/2,w,h);g.restore()}
  /* 필살기 컷: 흐린 확대본으로 화면을 채우고 위에 원본 */
  if(b.ph==='tel'&&(b.kind==='over'||b.kind==='combo')){const n=b.kind==='over'?1:2,u=(b.stage>=1&&IM['UA'+n+'_torn'])||IM['UA'+n+'_skill'],e=b.tel0-b.tel;if(u&&e<1.1){const a=Math.min(1,e/.12)*Math.min(1,(1.1-e)/.25),x=-40+Math.min(1,e/.15)*40;g.save();g.globalAlpha=a;g.beginPath();g.moveTo(x+0,96);g.lineTo(x+420,96);g.lineTo(x+380,300);g.lineTo(x,300);g.closePath();g.fillStyle='rgba(0,0,0,.6)';g.fill();g.clip();const w=420,h=w*u.height/u.width;g.drawImage(u,x,96-h*.18+e*14,w,h);g.restore();g.save();g.globalAlpha=a;g.textAlign='left';g.font='bold 22px sans-serif';g.lineWidth=5;g.strokeStyle='#000';const tx=b.kind==='over'?'내려찍기':'연격';g.strokeText(tx,x+18,290);g.fillStyle='#ffd27a';g.fillText(tx,x+18,290);g.restore()}}
  if(b.ph==='tel'&&b.kind==='ult'&&IM.UL1){const u=(b.stage>=1&&IM.UL2)||IM.UL1,k=1-b.tel/b.tel0,now=b.tel<=MC.win*1.15;g.save();g.globalAlpha=Math.min(1,k*3);
    g.filter='blur(14px) brightness(.55)';const bw=W*1.1,bh=bw*u.height/u.width;g.drawImage(u,(W-bw)/2,(H-bh)/2+k*40,bw,bh);g.filter='none';
    const h=H*(1+k*.1),w=h*u.width/u.height;g.drawImage(u,640-w/2,(H-h)/2,w,h);
    g.globalCompositeOperation='lighter';g.strokeStyle=`rgba(255,240,180,${.25*k})`;g.lineWidth=3;for(let i=0;i<40;i++){const a=i*.157+T,r0=380+((i*97)%120);g.beginPath();g.moveTo(640+Math.cos(a)*r0,360+Math.sin(a)*r0);g.lineTo(640+Math.cos(a)*900,360+Math.sin(a)*900);g.stroke()}g.restore();
    g.fillStyle='rgba(0,0,0,.7)';g.fillRect(0,0,W,120);g.fillRect(0,H-64,W,64);g.fillStyle='#ffe07a';g.font='900 34px sans-serif';g.textAlign='center';g.fillText(FNM+' — 필살기',640,104);
    g.fillStyle=now?'#fff':'#bba';g.font='bold 22px sans-serif';g.fillText(now?'지금! 피하라':'번쩍이는 순간 피하면 무너뜨린다',640,H-24);
    if(now){g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,0,W,H)}}
  /* 적의 칼에 베인 자국(내가 맞음) */
  st.cuts.forEach(c=>{const k=c.t/.45;g.save();g.globalAlpha=1-k;g.strokeStyle='#ff2020';g.shadowColor='#f00';g.shadowBlur=20;const L=()=>{g.beginPath();if(c.dir===0){g.moveTo(520,-30);g.quadraticCurveTo(700,360,600,760)}else{g.moveTo(c.dir<0?W+30:-30,90);g.quadraticCurveTo(640,300,c.dir<0?-30:W+30,600)}};L();g.lineWidth=60*(1-k);g.strokeStyle='rgba(140,0,0,.6)';g.stroke();L();g.lineWidth=22*(1-k*.5);g.strokeStyle='#ff3030';g.stroke();L();g.lineWidth=6;g.strokeStyle='#fff0f0';g.stroke();g.restore()});
  /* 내 발톱 자국: 손가락 길 그대로 */
  st.trails.forEach(s=>strokeTrail(s.P,s.t/.32));
  g.save();st.parts.forEach(s=>{g.globalCompositeOperation=s.bl?'source-over':'lighter';g.globalAlpha=1-s.t/s.d;g.fillStyle=s.c;g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.fill()});g.restore();g.globalAlpha=1;
  g.restore();
  if(st.red>0){const v=g.createRadialGradient(640,360,180,640,360,760);v.addColorStop(0,'rgba(200,0,0,0)');v.addColorStop(1,`rgba(200,0,0,${st.red})`);g.fillStyle=v;g.fillRect(0,0,W,H)}
  if(low()&&!st.over){g.fillStyle='rgba(255,40,40,.9)';g.font='900 18px sans-serif';g.textAlign='left';g.fillText('궁지 — 여기서 뒤집는다',38,650)}
  if(p.hp/MC.hp0<.35){const v=g.createRadialGradient(640,360,260,640,360,760);v.addColorStop(0,'rgba(110,0,0,0)');v.addColorStop(1,`rgba(110,0,0,${.4+.15*Math.sin(T*6)})`);g.fillStyle=v;g.fillRect(0,0,W,H)}
  if(st.flash>0){g.fillStyle=`rgba(255,255,255,${Math.min(.6,st.flash*2.4)})`;g.fillRect(0,0,W,H)}
  g.textAlign='center';st.nums.forEach(n=>{const k=n.t;g.globalAlpha=Math.min(1,(1-k)*2);const sz=(n.big?36:24)*(k<.08?1.4:1);g.font=`900 ${sz}px sans-serif`;g.lineWidth=6;g.strokeStyle='rgba(0,0,0,.85)';g.strokeText(n.s,n.x,n.y-k*50);g.fillStyle=n.c;g.fillText(n.s,n.x,n.y-k*50)});g.globalAlpha=1;
  /* 들어올 때 */
  if(st.ph==='in'&&$('#pre').classList.contains('hide')){const k=st.inT/1.6;g.fillStyle=`rgba(0,0,0,${Math.max(0,1-k*1.4)})`;g.fillRect(0,0,W,H);g.globalAlpha=Math.max(0,Math.min(1,k*2)*(k>.8?(1-k)*5:1));g.fillStyle='#fff';g.font='900 40px sans-serif';g.fillText(FNM,640,330);g.font='20px sans-serif';g.fillStyle='#e9b';g.fillText('감옥 깊숙이 쳐들어왔다 — 간수장, 인랑으로',640,370);g.globalAlpha=1}
  /* 머리 위: 적 체력(장비 단계 눈금) */
  const bx=340,bw2=600;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(bx-4,22,bw2+8,22);g.fillStyle='#3a2a10';g.fillRect(bx,26,bw2,14);const hg=g.createLinearGradient(bx,0,bx+bw2,0);hg.addColorStop(0,'#f6d36a');hg.addColorStop(1,'#c88a1a');g.fillStyle=hg;g.fillRect(bx,26,bw2*b.hp,14);
  g.fillStyle='rgba(0,0,0,.8)';[.33,.66].forEach(v=>g.fillRect(bx+bw2*v-1,24,3,18));g.fillStyle='#fff';g.font='bold 15px sans-serif';g.textAlign='center';g.fillText(FNM+(st.t>MC.rageT?'  ·  광폭':phase()>1?'  ·  격앙':''),640,62);const rl=Math.max(0,MC.rageT-st.t);if(st.ph==='fight'&&!st.over){g.font='bold 13px sans-serif';g.fillStyle=rl<6?'#ff5050':'#ccb';g.fillText(rl>0?'광폭까지 '+rl.toFixed(0)+'초':'광폭',640,80)}
  /* 아래: 내 체력·연속 방어 눈금 */
  g.textAlign='left';g.fillStyle='rgba(0,0,0,.55)';g.fillRect(30,662,330,34);g.fillStyle='#401010';g.fillRect(38,676,314,12);g.fillStyle='#d83a3a';g.fillRect(38,676,314*p.hp/MC.hp0,12);g.fillStyle='#ddd';g.font='12px sans-serif';g.fillText('간수장 (인랑) Lv'+lv,38,672);
  const need=low()?2:3;for(let i=0;i<need;i++){g.beginPath();g.arc(640-(need-1)*20+i*40,684,11,0,7);g.fillStyle=i<p.chain?(low()?'#ff4040':'#ffd24a'):'rgba(255,255,255,.15)';g.fill();g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=2;g.stroke()}
  g.fillStyle='#bbb';g.font='12px sans-serif';g.textAlign='center';g.fillText(low()?'궁지 — 2번이면 무너뜨리고, 틈 피해 1.6배':'막기·피하기 3번 = 무너뜨림 (완벽하면 2칸)',640,712);
  g.textAlign='right';g.fillText(MOONNM+' · 판정 '+Math.round(MC.win*1000)+'ms · 힘 차이 '+(GAP>0?'밀림 ':GAP<0?'앞섬 ':'비슷 ')+(FP)+' 대 Lv'+lv,1250,712);
  DOWN.forEach((id,i)=>{const im=PIM[id],x=30+i*44;g.save();g.beginPath();g.arc(x+17,96,17,0,7);g.clip();if(im.complete&&im.naturalWidth){g.globalAlpha=.8;g.drawImage(im,0,0,im.naturalWidth,im.naturalWidth,x,79,34,34)}g.restore()});
  g.textAlign='left';g.fillStyle='#e99';g.font='12px sans-serif';g.fillText('쓰러진 아이들이 버틴 시간 '+st.t.toFixed(1)+'초',30,132);
  /* 처음 몇 초만 짧은 도움말 */
  if(st.ph==='fight'&&st.t<10&&b.ph==='tel'&&b.kind!=='ult'){g.textAlign='center';g.fillStyle='rgba(255,255,255,.9)';g.font='bold 20px sans-serif';g.lineWidth=5;g.strokeStyle='rgba(0,0,0,.8)';const tx=b.dir===0?'칼끝이 번쩍이면 → 왼쪽이나 오른쪽을 탭해 피하기':'칼끝이 번쩍이면 → 칼이 가는 방향('+(b.dir>0?'→':'←')+')으로 스와이프해 막기';g.strokeText(tx,640,610);g.fillText(tx,640,610)}}

/* ── 돌리기 ── */
let last=0;function frame(ts){requestAnimationFrame(frame);let dt=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(!FZ&&$('#pre').classList.contains('hide')){if(st.stop>0){st.stop-=dt;dt=0}else if(st.slow>0){st.slow-=dt;dt*=.3}step(dt)}draw()}
$('#preH').textContent=FNM+' 침입';
$('#preT').innerHTML=`별동대가 무너졌다. 쓰러진 아이 ${DOWN.length}명<br><b>${FNM}</b> 체력 ${Math.round(bhp*100)}% 남음 · 오늘 밤: ${MOONNM}<br><small>칼이 가는 방향으로 스와이프해 막고, 화면 양쪽을 탭해 피한다. 세 번 이어가면 무너진다</small>`;
const RET=q.get('ret')||'index.html';
$('#go').onclick=()=>{$('#pre').classList.add('hide');snd('block')};
$('#back').onclick=()=>{try{sessionStorage.setItem('majo_mc',JSON.stringify({win:false,retreat:1,down:DOWN}))}catch(e){}location.href=RET};
$('#again').onclick=()=>{reset();$('#res').classList.add('hide')};$('#ret').onclick=()=>{location.href=RET};
if(q.get('t')||AUTO)$('#pre').classList.add('hide');
/* 시험용: 원하는 순간까지 돌림 */
window.__seek=k=>{for(let i=0;i<30000&&!st.over;i++){const b=st.b;if(k==='ult'&&b.ph!=='tel'&&b.ultN%8<7)b.ultN=7;step(1/60);
  if(k==='tel'&&b.ph==='tel'&&b.kind==='slash'&&b.tel<MC.win)break;if(k==='ult'&&b.ph==='tel'&&b.kind==='ult'&&b.tel<b.tel0*.5)break;if(k==='brk'&&b.brk>0&&b.brk<MC.brkT-.3&&st.trails.length)break;if(k==='hurt'&&st.cuts.length&&st.cuts[0].t>.04)break;if(k==='low'&&low()&&b.brk>0&&b.brk<MC.brkT-.3&&st.trails.length)break;if(k==='low'&&st.p.hp/MC.hp0>.3)st.p.hp=MC.hp0*.25}};
if(q.get('t')){const T=+q.get('t');while(st.t<T&&!st.over)step(1/60)}
requestAnimationFrame(frame);document.title='ready';
})();
