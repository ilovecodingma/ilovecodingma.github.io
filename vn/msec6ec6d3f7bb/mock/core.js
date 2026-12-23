/* 魔装戦姫 モック v2 — 規則（画面なし）。数値はぜんぶ仮（CFG）。 node でも動く。 */
(function(root){
const CFG={
 start:{gold:3000,karma:10,aggr:20,rel:0,raidD:30,moonD:14},
 jailCap:20,dormCap:8,dormUpkeep:8,dormUp:{r1:4,r2:6,r3:8,b:20,g:50},condK:.008,trainMul:{g:.6},penCap:15,penFeed:2,cap:{o:45,r1:60,r2:75,r3:90,b:120,g:150},jailFeed:10,idleInt:2,stonePrice:90,
 tier:{o:{nm:'오렌지',cl:'Lo',base:60,trib:1,stat:14,dur:60},r1:{nm:'범용 일반',cl:'Lr',base:160,trib:2,stat:26,dur:90},r2:{nm:'범용 중급',cl:'Lr',base:420,trib:3,stat:40,dur:110},r3:{nm:'범용 고급',cl:'Lr',base:900,trib:5,stat:54,dur:130},b:{nm:'네임드',cl:'Lb',base:4200,trib:10,stat:66,dur:150},g:{nm:'초월',cl:'Lg',base:22000,trib:25,stat:88,dur:180}},
 types:['검','창','방패','활','술','유','패'],
 /* 出口：mult=値に掛ける率、drop=1回流すと相場が下がる%、keep=戻るか */
 exits:{
  rent:{nm:'대여',to:'농장',mult:.12,drop:3,keep:1,back:2,wear:25,note:'이틀 빌려줍니다. 내구 −25, 돌아옵니다'},
  teach:{nm:'협회 대여',to:'협회',mult:.16,drop:3,keep:1,back:3,wear:12,karma:.2,note:'협회에 빌려줍니다. 교재 · 변기 · 전시 · 애완 · 신부 · 목장. 대여 중에 팔리거나 죽을 수 있습니다'},
  auction:{nm:'경매',to:'협회 · VVIP',mult:.8,drop:10,karma:1,note:'협회 VVIP 경매에 내놓습니다. 카르마 +1, 돌아오지 않습니다'},
  organ:{nm:'장기 의뢰',to:'매수된 의사',mult:0,drop:0,karma:.5,note:'의뢰가 왔을 때만 넘깁니다. 장기 값과 고기 값을 따로 받습니다. 돌아오지 않습니다'},
  meat:{nm:'고기',to:'도축장',mult:.4,drop:5,note:'돌아오지 않음'},
  cook:{nm:'요리',to:'주방 (3일)',mult:.75,drop:4,days:3,slots:2,note:'3일 뒤 요리 1접시가 됩니다 (판매하거나 숙소 히로인에게 먹일 수 있습니다)'},
  ext:{nm:'엑기스',to:'엑기스 정제소 (2일)',mult:.55,drop:4,days:2,slots:2,note:'2일 뒤 엑기스 1병이 됩니다 (판매하거나 숙소 히로인에게 먹일 수 있습니다)'},
  lab:{nm:'연구소',to:'협회 연구소',mult:0,drop:0,note:'연구소에 넘깁니다. 14일마다 고른 병력을 낳습니다. 돌아오지 않습니다'}},
 marketRecover:2,marketMax:15,marketMin:-60,
 quota:[6,10,14,20,26,32],quotaLatePenalty:7,
 titles:['간수장','남작','자작','백작','후작','공작','마왕성'],
 foes:[['선봉장 뮈제','남작 네필라'],['선봉 실페','자작 나가라'],['선봉 이바라','백작 스텐노'],['시녀장 카밀라','후작 에르제'],['부장 티아마','공작 발바라']]
};
function rng(S){S.seed=(S.seed*1664525+1013904223)>>>0;return S.seed/4294967296}
const ri=(S,a,b)=>a+Math.floor(rng(S)*(b-a+1));
function tierOf(h){if(h.tier==='フリー')return'o';if(h.tier==='汎用')return h.grade==='高級'?'r3':h.grade==='中級'?'r2':'r1';if(h.tier==='超越')return'g';return'b'}
/* 確 692：メカの4人は研究所の略奪で1人ずつ入荷＝物語の入荷（ARRIVE）でだけ来る。捕獲・闇市・囲いの中身などの無作為の出どころには混ぜない */
const STORYONLY=['mecha_r','mecha_b','mecha_o','mecha_y'];
function pool(GD){const p={};GD.heroines.filter(h=>h.name&&h.portrait&&!STORYONLY.includes(h.id)).forEach(h=>{const t=tierOf(h);(p[t]=p[t]||[]).push(h)});return p}
/* 12/23 座（자리）の梯子【確：方向（勝ったら そこへ上がる・位ごとに規模が大きくなる）／案：数ぜんぶ】 企画_他ダンジョンと勢力_全体地図.md §11。1 行＝1 座（足す時は 1 行）。
   k＝運営の倍率（囲いの器・던전 の戦利品・연구소 の器 に同じ値）／jail・pen＝個別の房・囲いの数／fly＝소모품 の流れ込みの倍率／
   rs・rc・rf・nb＝지상 약탈 の規模の名・兵の上限の倍率・相手（ギルド・던전・討伐隊）の強さの倍率・1 回にさらえる 네임드 の数／q＝月の 상납／inc・gov＝座の上がり（自分で回す時・任せた時）
   ※ SEATS（전선・후방・유수・참모）は女魔族の席で別物 */
const SEAT=[
 {t:0,id:'jail', nm:'감옥',     k:1,  jail:20,pen:15,fly:1,  rs:'골목 납치',rc:1,  rf:1,  nb:1,q:6,  inc:0,     gov:500},
 {t:1,id:'baron',nm:'실의 성',  k:3,  jail:24,pen:20,fly:1.5,rs:'거점 습격',rc:3,  rf:2.2,nb:2,q:18, inc:6000,  gov:1500},
 {t:2,id:'visc', nm:'뱀의 강',  k:8,  jail:28,pen:25,fly:2.5,rs:'구역 약탈',rc:8,  rf:5,  nb:2,q:48, inc:16000, gov:4000},
 {t:3,id:'count',nm:'돌의 뜰',  k:20, jail:32,pen:30,fly:4,  rs:'대약탈',   rc:20, rf:11, nb:3,q:120,inc:40000, gov:10000},
 {t:4,id:'marq', nm:'밤의 성',  k:50, jail:36,pen:35,fly:6,  rs:'도시 함락',rc:50, rf:24, nb:3,q:300,inc:100000,gov:25000},
 {t:5,id:'duke', nm:'용의 화구',k:120,jail:40,pen:40,fly:10, rs:'대원정',   rc:120,rf:50, nb:4,q:720,inc:240000,gov:60000}];
const zariT=S=>Math.max(0,Math.min(S.title||0,SEAT.length-1)),zari=S=>SEAT[zariT(S)],zariK=S=>zari(S).k,jailCap=S=>zari(S).jail,penCap=S=>zari(S).pen;
function newGame(GD,seed){const S={v:2,seed:seed||12345,day:1,hm:480,acts:3,cnt:{},quests:null,uid:1,title:0,stage:0,troops:{gob:300},stock:{},demons:[],place:{},deck:{f:[],b:[],r:[]},pending:0,B:null,dishes:0,
  jail:[],pen:[],dorm:[],out:[],jobs:[],items:[],market:{},log:[],me:{lv:1,exp:0},quota:{done:0},over:null,taken:{},last:null,...CFG.start};
 Object.keys(CFG.exits).forEach(k=>S.market[k]=0);
 intake(S,GD,5);{const h=GD.heroines.find(x=>x.id==='sakura');if(h&&h.portrait&&!S.taken.sakura){S.taken.sakura=1;S.jail.unshift(makeUnit(S,h))}}S.pro=1;addLog(S,'실의 성 지하 감옥의 간수가 되었다. 첫 재고가 들어왔다.');return S}
function addLog(S,t,c){S.log.unshift({d:S.day,t,c:c||''});if(S.log.length>200)S.log.pop()}
/* 12/18 ユーザー「범용 일반 아니라 범용들과 소모품들도 랜덤으로 이름 부여」：汎用・消耗品（フリー）は名前を振る。種類名（범용 일반 1・짐꾼…）は u.kind に残す。
   ネームドの名前・「루카」は使わない */
const GNM=['유이','미유','아오이','리코','나나미','카나','마이','아야','레나','유나','하루카','치히로','사야','마나','에리','아즈사','유즈','카에데','노아','모모','사키','아카리','츠바사','호노카','미나미','아스카','유카','마유','리사','에마','아이','카호','메이','나츠키','치카','하나','스즈','토모카','유리','레이','미즈키','사나','코코로','아키','후유','마코','리오','키라','쿠루미','시오리','나기사','미키','유키','아유미','소라','카린','모에','마리','이즈미','와카바','치사토','루리','사요','히카리','니나','코토네','미레이','아마네','세리','하즈키'];
function randNm(S){const used=new Set([...S.jail,...S.pen,...S.dorm,...(S.out||[]).map(o=>o.u).filter(Boolean)].map(u=>u.nm)),free=GNM.filter(n=>!used.has(n)),L=free.length?free:GNM,hh=(Math.imul((S.seed||1)>>>0,2654435761)^Math.imul(S.uid||1,40503))>>>0,n=L[hh%L.length];return free.length?n:n+' '+(2+hh%8)}/* 本編の乱数（rng）は使わない＝他の結果を変えない */
function makeUnit(S,h){const t=tierOf(h),T=CFG.tier[t],st={},ty=CFG.types[ri(S,0,CFG.types.length-1)];
 ['str','vit','mag','agi','spi'].forEach(k=>st[k]=Math.max(3,Math.round(T.stat*(.55+rng(S)*.9))));
 const hi={검:'str',창:'str',방패:'vit',활:'agi',술:'mag',유:'spi',패:'vit'}[ty];st[hi]=Math.round(st[hi]*1.35)+6;for(const k in st)st[k]=Math.min(st[k],Math.round(CFG.cap[t]*.8));
 const gen=t!=='b'&&t!=='g';return{u:S.uid++,id:h.id,nm:gen?randNm(S):h.name,kind:gen?h.name:undefined,t,ty,st,dur:T.dur,durMax:T.dur,int:ri(S,55,95),aff:0,obe:ri(S,5,25)+10*rbL(S,'obe0'),shame:ri(S,70,100),fear:ri(S,10,30),hate:0,tr:bornTraits(S,h,t),part:{mouth:0,breast:0,vag:0,anal:0},busy:0,in:S.day,entry:0}}
/* ── 畜舎（12/17 ユーザー）──
   消耗品（オレンジ）は分類しない＝捕まえて来て、牢ではなく畜舎に縛っておき、欲しい所へ「納品」する。汎用も畜舎に入れられる（入荷の分類・牢から）。数で持ち、数で動かす。
   畜舎は体力と健康が急激に悪くなる（確）。汎用と消耗品は使い道が違うので調教のやり方も別（確）。協会が開いた時の「調教して送る」は1〜2回の調教で満たせる低さ（確）。数値は案 */
const BULKT=['o','r1','r2','r3'],BULKKG={o:14,r1:16,r2:17,r3:18},BULKMANA={o:6,r1:12,r2:19,r3:27},FERT={need:300,pay:260},PENROT=8,PENDIE=40;
function bulkOf(S){S.bulk=S.bulk||{};BULKT.forEach(t=>S.bulk[t]=S.bulk[t]||0);return S.bulk}
function tameOf(S,t){t=t||'o';S.tame=S.tame||{};if(typeof S.tame[1]==='number'){S.tame={o:{1:S.tame[1]||0,2:S.tame[2]||0}}}const T=S.tame[t]=S.tame[t]||{};T[1]=T[1]||0;T[2]=T[2]||0;return T}
const penN=(S,t)=>bulkOf(S)[t]+tameOf(S,t)[1]+tameOf(S,t)[2],penAll=S=>BULKT.reduce((a,t)=>a+penN(S,t),0)+S.pen.length;
/* 確（12/17）：頭数が多いほど健康はもっと速く悪くなる。案：1日 8＋頭数÷10（上限40） */
const penRot=S=>Math.min(40,Math.round(PENROT+penAll(S)/(10*zariK(S))));
/* 群れの健康（0〜100、等級ごとの平均）。新しく入った分は元気、毎日 penRot ずつ落ち、PENDIE を切ると死に始める。囲いに入れたネームド（個体）は耐久と体力が同じ速さで落ちる（案：死にはしない＝耐久1で止まる） */
function penCond(S,t){S.pcond=S.pcond||{};return S.pcond[t]==null?100:S.pcond[t]}
const penCf=(S,t)=>.5+.5*penCond(S,t)/100;
function penAdd(S,t,n,c){const old=penN(S,t);S.pcond=S.pcond||{};S.pcond[t]=Math.round((penCond(S,t)*old+(c==null?100:c)*n)/Math.max(1,old+n));bulkOf(S)[t]+=n}
function penTake(S,t,n){const B=bulkOf(S),T=tameOf(S,t);let k=Math.min(n,B[t]);B[t]-=k;n-=k;k=Math.min(n,T[1]);T[1]-=k;n-=k;k=Math.min(n,T[2]);T[2]-=k}
function penDay(S){const rot=penRot(S);let dead=0;S.pen.forEach(u=>{u.dur=Math.max(1,Math.round(u.dur-u.durMax*rot/100));u.st.vit=Math.max(1,Math.round(u.st.vit*(1-rot/200)))});BULKT.forEach(t=>{const n=penN(S,t);if(!n)return;const c=Math.max(0,penCond(S,t)-rot);S.pcond[t]=c;if(c<PENDIE){const d=Math.min(n,Math.max(1,Math.round(n*(PENDIE-c)/300)));penTake(S,t,d);dead+=d}});if(dead)addLog(S,`가축 우리에서 ${dead}마리가 죽었다`,'r');return{dead,rot}}
/* 切り替え時：手元にいる消耗品の個体は畜舎の数に戻し、初日は捕獲分を置く */
function bulkStart(S){if(S.bulkOn)return;S.bulkOn=1;bulkOf(S);[...S.pen].filter(u=>u.t==='o'&&!reserved(S).has(u.u)).forEach(u=>{if(take(S,u.u))penAdd(S,'o',1)});if(S.day<=1&&!S.bulk.o)bulkIn(S)}
function bulkIn(S){const add={o:ri(S,10,20),r1:0,r2:0,r3:0};penAdd(S,'o',add.o);return add}
/* 確（12/17）：消耗品は時も場所も選ばずダンジョンに入って来る羽虫。案：1時間ごとに45%で1〜3匹 */
const FLYP=.45;
function flyTick(S,m0,m1,ev){if(!S.bulkOn)return;const h=Math.floor(m1/60)-Math.floor(m0/60);let n=0;for(let i=0;i<h;i++)if(rng(S)<FLYP)n+=ri(S,1,3);if(!n)return;n=Math.max(1,Math.round(n*zari(S).fly));penAdd(S,'o',n);S.fly=S.fly&&S.fly.d===S.day?S.fly:{d:S.day,n:0};S.fly.n+=n;S.fly.last=n;if(ev)ev.push(`소모품 ${n}마리가 기어들어 왔다`)}
/* 確（12/17）：気になれば囲いの中に何がいるか見られる。数のまま、種類ごとの内訳だけ持つ（割り振りは無作為＝案）。ゲームの乱数は使わない */
function mixRng(S){S.mxs=(Math.imul(S.mxs||S.seed||1,1103515245)+12345)>>>0;return S.mxs/4294967296}
function mixAdd(S,t,id,n){const m=(S.pmix=S.pmix||{})[t]=S.pmix[t]||{};m[id]=(m[id]||0)+(n||1)}
function penMix(S,GD,t){const m=(S.pmix=S.pmix||{})[t]=S.pmix[t]||{},L=(pool(GD)[t]||[]).map(h=>h.id),tot=penN(S,t);for(const id in m)if(!L.includes(id)||!(m[id]>0))delete m[id];let sum=0;for(const id in m)sum+=m[id];if(!L.length)return m;
 while(sum<tot){const d=Math.max(1,Math.floor((tot-sum)/(L.length*2))),id=L[Math.floor(mixRng(S)*L.length)];m[id]=(m[id]||0)+d;sum+=d}
 while(sum>tot){const K=Object.keys(m);let r=mixRng(S)*sum,id=K[K.length-1];for(const k of K){r-=m[k];if(r<0){id=k;break}}const d=Math.min(m[id],Math.max(1,Math.floor((sum-tot)/(K.length*2))));m[id]-=d;sum-=d;if(!m[id])delete m[id]}
 return m}
/* 1匹取り出して人物にする：群れの健康がその子の耐久・体力になる */
function bulkPull(S,GD,t,id){const B=bulkOf(S);if(!B[t])return{ok:0,msg:'묶어 둔 게 없습니다'};if(S.jail.length>=jailCap(S))return{ok:0,msg:'감옥에 빈자리가 없습니다'};const L=pool(GD)[t]||pool(GD).r1,m=penMix(S,GD,t),K=Object.keys(m),sum=K.reduce((a,k)=>a+m[k],0);let pick=id&&m[id]?id:null,r=ri(S,0,Math.max(0,(pick?L.length:sum||L.length)-1));if(!pick&&sum)for(const k of K){r-=m[k];if(r<0){pick=k;break}}const h=L.find(x=>x.id===pick)||L[r%L.length],u=makeUnit(S,h),c=penCond(S,t);B[t]--;if(m[h.id]&&!--m[h.id])delete m[h.id];u.dur=Math.max(1,Math.round(u.durMax*c/100));u.st.vit=Math.max(1,Math.round(u.st.vit*(.6+.4*c/100)));S.jail.push(u);dexAdd(S,h.id,'in');return{ok:1,u}}
/* 牢→囲い。消耗品・汎用は数に戻る。ネームド以上は人物のまま囲いに繋ぐ（確 12/17：ネームドも入れられる） */
function bulkPut(S,uid){const u=find(S,uid);if(!u)return{ok:0,msg:'감옥에 있는 히로인만 됩니다'};if(reserved(S).has(u.u))return{ok:0,msg:'예약된 히로인입니다'};
 if(!BULKKG[u.t]){if(!S.pen.includes(u)){take(S,uid);u.pen=1;S.pen.push(u);addLog(S,`${u.nm} — 가축 우리에 묶어 뒀다`)}return{ok:1,nm:u.nm,t:u.t,ind:1}}
 take(S,uid);penAdd(S,u.t,1,Math.round(100*u.dur/u.durMax));mixAdd(S,u.t,u.id,1);addLog(S,`${u.nm} — 가축 우리에 묶어 뒀다`);return{ok:1,nm:u.nm,t:u.t}}
function penOut(S,uid){const i=S.pen.findIndex(u=>u.u===uid);if(i<0)return{ok:0,msg:'우리에 없습니다'};if(S.jail.length>=jailCap(S))return{ok:0,msg:'감옥에 빈자리가 없습니다'};const u=S.pen.splice(i,1)[0];u.pen=0;S.jail.push(u);return{ok:1,nm:u.nm}}
/* 欲しい数値：兵舎＝部隊ごとの肉kg（今日食べる分に足りない分）、肥料畑＝魔力（案：300たまると収穫260G） */
/* 12/21 §9-7：内臓を食う병종は오물 급식の고기を嫌う（×0.8）。작위 3（백작）から냉동고＝고기を 14 일분まで */
const dungX=(S,tk)=>{const K=feedKind(S,'pen');return K&&K.meal==='meal_dung'&&(DIET[tk]||[]).includes('gut')?.8:1},coldDays=S=>(S.title||0)>=3?14:7;
function bulkWants(S){const own=Object.keys(S.troops).filter(k=>S.troops[k]>0),units=own.map(k=>({k,need:Math.ceil(meatNeed(S,k)*coldDays(S)/7),have:Math.round(larderOf(S,k))})).map(x=>({...x,lack:Math.max(0,x.need-x.have)})),lack=units.reduce((a,x)=>a+x.lack,0);
 return{army:{units,need:units.reduce((a,x)=>a+x.need,0),lack},fert:{need:FERT.need,have:S.fert||0,lack:Math.max(0,FERT.need-(S.fert||0)),n:S.fertN||0}}}
const bulkKg=(S,t)=>Math.round(BULKKG[t]*penCf(S,t)*10)/10,bulkMana=(S,t)=>Math.max(1,Math.round(BULKMANA[t]*penCf(S,t)));
const bulkHeads=(S,t,k)=>{const W=bulkWants(S);return k==='army'?Math.ceil(W.army.lack/bulkKg(S,t)):k==='fert'?Math.ceil(W.fert.lack/bulkMana(S,t)):k==='trib'?(t==='o'?0:Math.max(0,quotaNeed(S)-S.quota.done)):0};
/* 確（12/11）：オレンジ集団屠畜＝一括・1匹10G・相場制限なし・魔王軍+2/匹。飼い葉鍋・粉砕機は無料（魔物の餌・魔王軍↑）。
   案：飼い葉鍋＝兵舎が欲しいkgだけ納品、粉砕機＝数の制限なし・金なし・ゴブリン+3/匹（消耗品だけ）、汎用の屠畜単価＝等級の基準値×肉×0.8×健康 */
function bulkQuote(S,t,k,n){const B=bulkOf(S);n=Math.max(0,Math.min(n,B[t]));
 if(k==='kill')return{n,g:n*(t==='o'?10:Math.round(CFG.tier[t].base*CFG.exits.meat.mult*SALE*.8*penCf(S,t))),gob:t==='o'?n*2:0};
 if(k==='grind')return{n:t==='o'?n:0,gob:t==='o'?n*3:0};
 if(k==='army')return{n,kg:Math.round(n*bulkKg(S,t))};
 if(k==='fert')return{n,mana:n*bulkMana(S,t)};
 if(k==='trib')return t==='o'?{n:0}:{n,a:Math.round(n*CFG.tier[t].trib/zariK(S)*10)/10,mx:n*Math.round(CFG.tier[t].base*penCf(S,t)*TRIBX)};
 return{n}}
function bulkMass(S,t,k,n){if(S.over)return{ok:0};if(n==null)n=bulkHeads(S,t,k);const q=bulkQuote(S,t,k,n),B=bulkOf(S);if(!q.n)return{ok:0,msg:n?'묶어 둔 게 없습니다':'지금은 더 원하지 않습니다'};
 if(k==='kill'){S.gold+=q.g;if(q.gob)S.troops.gob=(S.troops.gob||0)+q.gob;q.by=byAdd(S,byOf(S,{bulk:1,t},'meat'),q.n);addLog(S,`${CFG.tier[t].nm} ${q.n}마리 집단 도축 +${q.g}G${q.gob?` · 고블린 +${q.gob}`:''}`)}
 else if(k==='grind'){S.troops.gob=(S.troops.gob||0)+q.gob;addLog(S,`${CFG.tier[t].nm} ${q.n}마리 분쇄기 — 고블린 +${q.gob}`)}
 else if(k==='army'){const W=bulkWants(S).army;if(!W.units.length)return{ok:0,msg:'먹일 부대가 없습니다'};S.larder=S.larder||{};let left=q.kg;W.units.forEach(x=>{const g=Math.min(left,x.lack);S.larder[x.k]=Math.round((larderOf(S,x.k)+g*dungX(S,x.k))*10)/10;left-=g});if(left>0)W.units.forEach(x=>S.larder[x.k]=Math.round((larderOf(S,x.k)+left/W.units.length)*10)/10);addLog(S,`${CFG.tier[t].nm} ${q.n}마리 병영에 납품 — 고기 +${q.kg}kg`)}
 else if(k==='fert'){const fr=fertPay(S,q.mana);q.crop=fr.crop;fertSatAdd(S,q.n*.25);addLog(S,`${CFG.tier[t].nm} ${q.n}마리 비료밭에 납품 — 마력 +${q.mana}${q.crop?` · 수확 +${q.crop}G`:''}`)}
 else if(k==='trib'){S.quota.done+=q.n;gmv(S,'aggr',(q.a),'집단 처분');S.me.exp+=q.mx;addLog(S,`${CFG.tier[t].nm} ${q.n}마리 마왕에게 상납 · 공격성 +${q.a} · 남은 마나 +${q.mx}`);check(S)}
 else return{ok:0};B[t]-=q.n;S.cnt=S.cnt||{};S.cnt.mass=(S.cnt.mass||0)+q.n;S.cntA=S.cntA||{};S.cntA.mass=(S.cntA.mass||0)+q.n;return{ok:1,...q}}
/* 12/18 ユーザー「소모품을 부대에 못넣노」：부대の窓から、가축 우리の数の소모품をその部隊の병영に고기로（足りない分だけ／n 匹） */
function bulkArmyTo(S,t,tk,n){if(S.over)return{ok:0};if(!(S.troops[tk]>0))return{ok:0,msg:'해당 부대가 없습니다'};const B=bulkOf(S);if(!(B[t]>0))return{ok:0,msg:'가축 우리에 묶어 둔 소모품이 없습니다'};
 const per=Math.max(.1,bulkKg(S,t)),x=bulkWants(S).army.units.find(y=>y.k===tk),lack=x?x.lack:0;n=Math.min(B[t],n==null?Math.max(1,Math.ceil(lack/per)):Math.max(1,n|0));
 const dx=dungX(S,tk),kg=Math.round(per*n*dx*10)/10;S.larder=S.larder||{};S.larder[tk]=Math.round((larderOf(S,tk)+kg)*10)/10;B[t]-=n;S.cnt=S.cnt||{};S.cnt.mass=(S.cnt.mass||0)+n;S.cntA=S.cntA||{};S.cntA.mass=(S.cntA.mass||0)+n;
 addLog(S,`${CFG.tier[t].nm} ${n}마리 → ${TROOP[tk].nm} 병영 — 고기 +${kg}kg${dx<1?' (오물 먹인 고기 ×0.8)':''}`);return{ok:1,n,kg,dx,nm:`${CFG.tier[t].nm} ${n}마리`}}
/* 群れの調教（個別の場面・数値は無い。ネームド・超越・個別の汎用の調教とは別物）。1回ごとに1割が使い物にならなくなる。
   案・消耗品（家畜として仕込む＝家畜番が鎖で）：①首輪歩き ②マウントの姿勢 → 使い道＝協会の宴（確 12/16：VIPの犬のマウント人形→食われる）1匹60G／110G・関係+2
   案・汎用（奴隷として仕込む＝看守が号令で）：①復唱 ②奉仕 → 使い道＝闇市ブローカーの奴隷の束（確：束売り4〜5匹）1匹＝等級の基準値×45%／70%×健康 */
const HERD={o:{1:{nm:'목줄 걷기',pay:60},2:{nm:'마운트 자세',pay:110}},r:{1:{nm:'복창',rate:.45},2:{nm:'봉사',rate:.7}}},HERDLOSS=.1,herdOf=t=>HERD[t==='o'?'o':'r'];
function herdTrain(S,t,lv,n){if(S.over)return{ok:0};lv=+lv;const B=bulkOf(S),Tm=tameOf(S,t),H=herdOf(t)[lv],src=lv===1?B[t]:Tm[1];n=Math.max(0,Math.min(n,src||0));if(!H||!BULKKG[t]||!n)return{ok:0,msg:lv===1?'묶어 둔 게 없습니다':`${herdOf(t)[1].nm}을 익힌 게 없습니다`};
 let lost=0;for(let i=0;i<n;i++)if(rng(S)<HERDLOSS)lost++;if(lv===1)B[t]-=n;else Tm[1]-=n;Tm[lv]+=n-lost;addLog(S,`${CFG.tier[t].nm} ${n}마리 ${H.nm}${lost?` — ${lost}마리는 못 쓰게 됐다`:''}`);return{ok:1,n,lost,lv,nm:H.nm}}
/* 仕込み済みを欲しがる所：banq＝協会の宴（消耗品・密約後）、slave＝闇市ブローカーの奴隷の束（汎用・5匹単位） */
const PREQ={banq:{nm:'협회 연회',cls:'o'},slave:{nm:'노예 묶음',cls:'r'}},GEN=['r1','r2','r3'];
function preqOf(S){S.preq=S.preq||{};if(S.areq){S.preq.banq=S.areq;delete S.areq}return S.preq}
const preqHave=(S,k)=>{const q=preqOf(S)[k];if(!q)return 0;const f=t=>{const T=tameOf(S,t);return q.lv===1?T[1]+T[2]:T[2]};return k==='banq'?f('o'):GEN.reduce((a,t)=>a+f(t),0)};
const slavePay=(S,t,lv)=>Math.round(CFG.tier[t].base*HERD.r[lv].rate*penCf(S,t));
function preqTick(S){const Q=preqOf(S);S.preqNext=S.preqNext||{};for(const k in PREQ){if(k==='banq'&&!S.pact)continue;const q=Q[k];if(q&&q.due<S.day){addLog(S,`${PREQ[k].nm} — 기한이 지나 요청이 사라졌다`);delete Q[k];S.preqNext[k]=S.day+ri(S,4,7)}
  if(S.preqNext[k]==null)S.preqNext[k]=S.day+ri(S,1,3);if(!Q[k]&&S.day>=S.preqNext[k]){const lv=rng(S)<.6?1:2;Q[k]=k==='banq'?{n:ri(S,3,8),lv,pay:HERD.o[lv].pay,due:S.day+6}:{n:5,lv,due:S.day+8};addLog(S,`${PREQ[k].nm} 요청 — ${herdOf(PREQ[k].cls)[lv].nm}을 익힌 ${k==='banq'?'소모품':'범용'} ${Q[k].n}마리`)}}}
function preqFill(S,k){const Q=preqOf(S),q=Q[k];S.preqNext=S.preqNext||{};if(!q)return{ok:0,msg:'요청이 없습니다'};const have=preqHave(S,k);if(have<q.n)return{ok:0,msg:`익힌 게 모자랍니다 (${have} / ${q.n})`};let n=q.n,g=0;
 for(const t of(k==='banq'?['o']:GEN)){const T=tameOf(S,t);for(const lv of(q.lv===1?[1,2]:[2])){const a=Math.min(n,T[lv]);T[lv]-=a;n-=a;g+=a*(k==='banq'?q.pay:slavePay(S,t,q.lv))}}
 S.gold+=g;const rel=k==='banq'?2:0;if(rel)relUp(S,rel);S.cnt=S.cnt||{};S.cnt[k]=(S.cnt[k]||0)+q.n;addLog(S,`${PREQ[k].nm}에 ${q.n}마리 납품 +${g}G${rel?` · 관계 +${rel}`:''}`);delete Q[k];S.preqNext[k]=S.day+ri(S,4,7);return{ok:1,n:q.n,g,rel}}
function intake(S,GD,force){const P=pool(GD),n=force||((S.bulkOn?ri(S,2,3):Math.max(1,Math.round(1+IREL(S)/30+rng(S)*2)))+rbL(S,'inq')),got=[];
 for(let i=0;i<n;i++){const r=rng(S)*100,k=S.karma;
  /* 確：協会関係で質、カルマが高いと男ハンターが混ざる */if(rng(S)<k/250){S.men=(S.men||0)+1;addLog(S,'남자 헌터가 섞여 들어왔다 — 병영 고기로 넘겼다');continue}const q=(IREL(S)-50)*.3;let t=r<45-q?'o':r<75-q?'r1':r<90-q*.6?'r2':r<97+k*-.02-q*.2?'r3':'b';
  if(t==='b'){const free=(P.b||[]).filter(h=>!S.taken[h.id]);if(!free.length||S.day<8)t='r3'}if(S.bulkOn&&t==='o')t='r1';if(S.bulkOn&&t!=='b'){penAdd(S,t,1);(got.bulk=got.bulk||{})[t]=(got.bulk[t]||0)+1;continue}
  let list=P[t]||P.r1;if(t==='b')list=list.filter(h=>!S.taken[h.id]);
  const h=list[ri(S,0,list.length-1)];if(t==='b')S.taken[h.id]=1;const u=makeUnit(S,h);dexAdd(S,h.id,'in');if(t==='o'&&S.pen.length<penCap(S)){u.pen=1;S.pen.push(u);got.push(u)}else if(t!=='o'&&S.jail.length<jailCap(S)){S.jail.push(u);got.push(u)}else if(t==='b'){if(S.bulkOn){u.pen=1;S.pen.push(u);got.push(u)}else delete S.taken[h.id]}else if(S.bulkOn)penAdd(S,t,1)}
 return got}
function value(u){const T=CFG.tier[u.t],avg=(u.st.str+u.st.vit+u.st.mag+u.st.agi+u.st.spi)/5;
 return Math.round(T.base*(.5+.5*u.dur/u.durMax)*(.3+.7*u.int/100)*(.8+.4*avg/T.stat/1.1)*wornOf(u)*grownOf(u))}
/* 確 12/16：貸して稼ぐと原材料としての値は下がる／育てると値は少しずつ上がる。貸出1回−4%・犯す1回−2%（下限40%）／部位開発の平均100で＋50%・服従100で＋30%・訓練1回＋1%（上限＋30%） */
/* 確：実験体（零式アヤメ＝再生する）は貸して稼いでも値が落ちない＝そこが反則級 */
const NOWEAR={ayame:1};
const wornOf=u=>Math.max(.4,1-(NOWEAR[u.id]?0:(u.lentN||0)*.04)-(u.useN||0)*.02);
const grownOf=u=>1+(u.part?(u.part.mouth+u.part.breast+u.part.vag+u.part.anal)/800:0)+(u.obe||0)/333+Math.min(.3,(u.trainN||0)*.01);
const EXHEAD={cook:'cook',ext:'lich',rent:'queen'},ASSOC={auction:1,organ:1,teach:1},ARELUP={teach:2,organ:1,auction:2,lab:2};function relUp(S,n){if(S.pact)S.rel=Math.min(100,(S.rel||0)+n)}const IREL=S=>Math.max(50,S.rel||0);
/* 金は稼ぎにくく（確）。シミュで30日2.2万Gだったので売値全体を0.45倍 */
const SALE=.38;
/* 手を掛けるほど高い（確 12/16：「原材料を売るだけでは限界、育てるか調理して売って初めて大金」）。調理の下ごしらえ：腹を空にした＋30%／60kg以上＋30%／内耐80%以上（新鮮）＋20%／身体検査済み＋10%。羞恥・処女は肉には意味が無いので外した（12/16 ユーザー指摘） */
function prepOf(S,u,ex){if(ex!=='cook'&&ex!=='ext')return{m:1,L:[]};const L=[],w=weigh(u);if(u.bd&&u.bd.dung<=.2&&u.bd.stom<=.2)L.push(['속을 비웠다',.3]);if(u.t!=='o'&&u.t!=='r1')L.push(['보기 좋다(중급 이상)',.2]);if(u.dur>=u.durMax*.8)L.push(['싱싱하다(내구 80% 이상)',.2]);if(u.insp)L.push(['신체검사',.1]);return{m:1+L.reduce((a,x)=>a+x[1],0),L}}
const aMult=(S,u)=>(1+meOf(S).st.talk/500)*(1+sk(S,'deal')*.03)*(S.pact?1+(S.terms||0)/100:1)*(u.erased?.8:1);
function price(S,u,ex){return Math.round(price0(S,u,ex)*(1+.06*rbL(S,'sale')))}
function price0(S,u,ex){if(ex==='organ'){const q=orgQuote(S,u);return q?q.g:0}const E=CFG.exits[ex],hk=EXHEAD[ex],a=ASSOC[ex];return Math.max(1,Math.round((ex==='meat'?1+Math.min(.2,.05*dispOf(S,'butcher').length):1)*SALE*prepOf(S,u,ex).m*value(u)*E.mult*(1+(S.market[ex]||0)/100)*(hk?coopMult(coopOf(S,hk)):1)*(a?aMult(S,u):1)))}
/* ===== 협회 대여＝協会へ貸す。方式は 6 つ（12/22 ユーザー「그 VVIP 아들성교육 수업일건데? 그리고 변기로도 가고」「대여했다가 팔릴수도 있는걸로 가격도 책정하고」「저 대여 종류도 많이 만들자 그 보면 강아지 신부 사진도 있을건데 그것도 하고」「협회대여도 많이해서 기획해봐」）=====
   絵で決めた（開発の指定と 出来た絵を見た）。方式ごとに 場所・日数・席・得る物 が違う。数は全部【案】：
   ・교재（교실 3 日・席 2）＝textbook：VVIP 자제 の性教育の授業。金は 値打ちに比例・처녀 ×1.5・내구 −12・처녀を失う・관계 ＋2・授業で気に入られれば 매입（10％〜・경매 の 2.5 倍）
   ・변기（화장실 3 日・席 3）＝assoc_toilet：幹部専用の便所。1 日 5 G の定額・내구 −6・관계 ＋3（유명인・네임드・초월 ＋5）・매입 無し
   ・전시（전시장 5 日・席 2）＝LD1b/LD34：ショールームのガラスケース。1 日 2 G の定額・내구 −2・관계 ＋1・매입 30％（경매 の 1.25 倍＝確 L677 愛玩 肉値×2.5 と同じ桁）
   ・애완（저택 7 日・席 2）＝LD3/LD13：VVIP の屋敷で 猟犬の玩具。金は 교재 の 1.5 倍・내구 −16・관계 0・매입 15％（경매 の 1.6 倍）・폐사 5％
   ・신부（예식장 2 日・席 1）＝LD8/12/14：猟犬との結婚式の余興。金は 교재 の 3 倍（처녀 ×1.5）・내구 −20・처녀を失う・관계 0・폐사 15％（確 12/14：月経の血→狩りの本能→LD38）
   ・목장（목장 10 日・席 2）＝LD9/LD4：VVIP の繁殖農場。金は 교재 の 4 倍・내구 −22・처녀を失う・관계 0・戻ると 출산＝젖이 돈다（착유약 300 G が要らない）
   관계 は 協会の施設（교실・화장실・전시장）でだけ上がる。屋敷の仕事（애완・신부・목장）は VVIP 個人の趣味（確 12/14）なので 協会との 관계 は動かない＝方式を増やしても 관계 の速さは ほぼ変わらない（席が全部埋まって 1 日 +4.7。2 方式の時は +4.3）。
   cap:1 の方式（전시・애완・신부・목장）＝VVIP の個人の趣味（確 12/14：対象は 범용 일반・소모품。中級以上は 경매）。禁止にはしない（確：ハードロック無し）。
     代わりに 金と 매입가 と 배상 は「범용 일반 の値打ち（TEACHCAP）まで」しか見ない＝高い子を送っても 安い子と同じ金で、体だけ傷む。
   폐사＝戻らない。배상＝その子の 고기 の値 × TEACHCOMP（cap の方式は 上の天井つき）。
   席＝物の数（埋まっていれば送れない）。送る時に ％ と 値 を控える（見せた数のまま 戻る日に決まる）。乱数は本編の rng を使わない（他の結果を変えない）＝種・子・日 から決める */
const TEACHBUY={p:.1,virgin:1.5,fame:1.5,cap:.4,m:2.5,karma:.5},TEACHV=1.5,TEACHCOMP=2,TEACHCAP='r1';
const TEACHUSE={
 class:{nm:'교재',at:'교실',seat:2,days:3,wear:12,rel:2,fk:1,vg:TEACHV,p:TEACHBUY.p,pv:TEACHBUY.virgin,pf:TEACHBUY.fame,pm:TEACHBUY.m,lose:1,cg:'textbook'},
 toilet:{nm:'변기',at:'화장실',seat:3,days:3,wear:6,rel:3,relF:5,day:5,cg:'assoc_toilet'},
 show:{nm:'전시',at:'전시장',seat:2,days:5,wear:2,rel:1,day:2,p:.3,pm:1.25,cap:1},
 pet:{nm:'애완',at:'저택',seat:2,days:7,wear:16,rel:0,fk:1.5,p:.15,pm:1.6,d:.05,cap:1},
 bride:{nm:'신부',at:'예식장',seat:1,days:2,wear:20,rel:0,fk:3,vg:TEACHV,d:.15,cap:1,lose:1},
 farm:{nm:'목장',at:'목장',seat:2,days:10,wear:22,rel:0,fk:4,cap:1,lose:1,milk:1}};
const hash01=(a,b,c)=>{let x=(Math.imul(a|0,2654435761)^Math.imul((b|0)+7,40503)^Math.imul((c|0)+13,69069))>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;x=Math.imul(x,3266489917)>>>0;x^=x>>>16;return(x>>>0)/4294967296};
const teachUse=o=>TEACHUSE[o.use]?o.use:'class',teachOut=(S,use)=>S.out.filter(o=>!o.dorm&&o.ex==='teach'&&teachUse(o)===use);
function teachSeats(S){const r={};Object.keys(TEACHUSE).forEach(k=>{const L=teachOut(S,k);r[k]={n:L.length,cap:TEACHUSE[k].seat,L}});return r}
function teachQuote(S,u,use){use=TEACHUSE[use]?use:'class';const U=TEACHUSE[use],T=traits(u),lk=looksOf(u),vg=T.includes('처녀'),fm=u.t==='b'||u.t==='g'||T.includes('유명인'),n=teachOut(S,use).length,
  tf=T.includes('튼튼')?.8:T.includes('허약')?1.2:1,wear=Math.round(U.wear*tf),k=U.cap?Math.min(1,CFG.tier[TEACHCAP].base/Math.max(1,value(u))):1;
 const g=Math.max(1,Math.round(U.day?U.day*U.days*aMult(S,u)*(1+(S.market.teach||0)/100):price(S,u,'teach')*U.fk*k*lk*(vg&&U.vg?U.vg:1))),
  p=U.p?Math.min(TEACHBUY.cap,Math.round(U.p*lk*(vg&&U.pv?U.pv:1)*(fm&&U.pf?U.pf:1)*1000)/1000):0,buy=U.p?Math.round(price(S,u,'auction')*U.pm*k):0,
  d=U.d?Math.round(U.d*tf*1000)/1000:0,comp=U.d?Math.max(1,Math.round(price(S,u,'meat')*TEACHCOMP*k)):0;
 return{use,nm:U.nm,at:U.at,days:U.days,wear,dead:u.dur-wear<=0?1:0,n,cap:U.seat,full:n>=U.seat?1:0,g,rel:fm&&U.relF?U.relF:U.rel,p,buy,d,comp,ev:Math.round(g+p*buy+d*comp),virgin:vg&&U.lose?1:0,milk:U.milk?1:0,k:Math.round(k*100)/100}}
function best(S,u){let b='rent',bv=-1;['rent','auction','meat','cook','ext'].forEach(k=>{if(CFG.exits[k].slots&&slotsUsed(S,k)>=slotsOf(S,k))return;let v=price(S,u,k);if(k==='rent')v*=Math.max(1,Math.floor(u.dur/25))*.8;if(v>bv){bv=v;b=k}});return b}
function slotsUsed(S,ex){return ex==='lab'?labOf(S).length:S.jobs.filter(j=>j.ex===ex).length}
/* 確 12/17：施設長との関係が良いほど、その施設にもっと多くのヒロインを入れられる。
   案：協力60（한패）で＋1、80（공범）で＋2、女魔族を施設長に据えたら＋3。調理・精製の台／労働の席／貸し出しでストレスが出はじめる頭数 に同じ分だけ足す */
function coopRoom(c){return c>=100?3:c>=80?2:c>=60?1:0}
function slotsOf(S,ex){if(ex==='lab')return labSlots(S);const E=CFG.exits[ex];if(!E||!E.slots)return 0;const hk=Object.keys(HEADS).find(k=>HEADS[k].ex===ex);return E.slots+(hk?coopRoom(coopOf(S,hk)):0)}
function facRoom(S,hk){return 2+coopRoom(coopOf(S,hk))}
function find(S,uid){return S.jail.find(u=>u.u===uid)||S.pen.find(u=>u.u===uid)}
function take(S,uid){for(const L of[S.jail,S.pen]){const i=L.findIndex(u=>u.u===uid);if(i>=0)return L.splice(i,1)[0]}return null}
/* 牢の子を出口へ。戻り値 {ok,msg} */
/* ── ゲーム内時間（12/16 確定：日送りボタン無し・時間はゲーム内時間に統一・依頼と行動で次のシナリオへ） ── */
const now=S=>(S.day-1)*1440+(S.hm==null?480:S.hm),clock=S=>{const m=S.hm==null?480:S.hm;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0')};
const DUR={train:240,cond:180,night:480};
const left=(S,t)=>{const m=Math.max(0,t-now(S));return m>=1440?Math.floor(m/1440)+'일 '+Math.floor(m%1440/60)+'시간':m>=60?Math.floor(m/60)+'시간 '+Math.floor(m%60)+'분':Math.ceil(m)+'분'};
/* 12/18 운명의 저울：카르마・공격성 の増減を理由つきで残す（S.gl 最新 60）。why=null は記録しない（毎日の自然減） */
const gmv=(S,k,d,why)=>{if(d>0)d*=DF(S).gauge*(1-.1*rbL(S,'karma'));const b=S[k]||0;S[k]=Math.max(0,Math.min(100,b+d));const r=S[k]-b;if(r&&why){S.gl=S.gl||[];S.gl.push([S.day,k,Math.round(r*10)/10,why]);if(S.gl.length>60)S.gl.shift()}return r};
/* 12/18 혹사（参考：ドーナドーナ「働かせ続けると心が不安定・稼ぎが落ちる」）：쓴 날（시식・조교・대여・대회、빌려가 있는 동안も）が続くと ow が積もる。
   3 日目から 정신 −2/日・대여 수입 −10%/日（最低 50%）。쓰지 않은 날は ow −2、숙소で쉬면 내구 +8%。 */
const owUse=(S,u)=>{if(u)u.ud=S.day};
/* 12/18 案：밤（20〜6 時）の조련は 복종 ×1.2（参考：監獄戦艦＝夜が洗脳の時間）。画面は夜の色 */
const isNight=S=>S.hm>=1200||S.hm<360;
const owM=u=>{const o=(u&&u.ow)||0,f=2+(u&&u.owt||0);return o<=f?1:Math.max(.5,1-.1*(o-f))};
function owDay(S){const outU=(S.out||[]).map(o=>o.u).filter(Boolean);[...S.dorm,...S.jail,...outU].forEach(u=>{if(u.ud===S.day||outU.includes(u)){u.ow=(u.ow||0)+1;u.owt=rbL(S,'owt');if(u.ow>=3+u.owt&&u.st)u.st.spi=Math.max(1,u.st.spi-2)}else{u.ow=Math.max(0,(u.ow||0)-2);if(S.dorm.includes(u)&&u.durMax)u.dur=Math.min(u.durMax,u.dur+Math.round(u.durMax*.08))}})}
/* 12/18 ユーザー【確】難易度は 쉬움／중급／고급 の 3 段。数は 案（シミュはユーザーが遊んでから）。
   gold＝始めのお金／foe＝작위전の敵の軍／gauge＝카르마・공격성の上がり方／quota＝마왕 상납／raid＝작위전までの日数 */
/* 12/18 夜 ユーザー「환생은 다른 시스템이 안정화된 다음에」→ 환생を前提にした「ずっと難しい」数は戻した（下の RB／rebirth は眠らせて残す：RB_ON=0） */
const RB_ON=0;
const DIFF={easy:{nm:'쉬움',gold:1.6,foe:.7,gauge:.6,quota:.7,raid:1.3,rb:.5,note:'자금 · 기한 여유 · 적 약화'},
 normal:{nm:'중급',gold:1,foe:1,gauge:1,quota:1,raid:1,rb:1,note:'기준'},
 hard:{nm:'고급',gold:.75,foe:1.3,gauge:1.3,quota:1.25,raid:.85,rb:2,note:'자금 부족 · 기한 단축 · 적 강화'}};
const BASE1={nm:'기본',gold:1,foe:1,gauge:1,quota:1,raid:1,rb:1};
const DF=S=>(S&&DIFF[S.diff])||BASE1;
/* 12/18 ユーザー「난이도를 존나 어렵게 해서 환생도 넣어」：죽거나 엔딩 → 환생。その生の成果で 혼 を得て、ずっと残る強化を買う。数は全部 案 */
/* ユーザー「조교 능력・습득률・본인이 강해지던가・돈 버는 수완 등 다양하게」「이 5개에 추가해서」→ 6 つの枝（조교・습득・본인・수완・운명・계승） */
const RBB={tame:'조교',hunt:'습득',self:'본인',coin:'수완',fate:'운명',heir:'계승'};
/* 계승 트리（ユーザー「다른 게임들처럼 계승 트리도・업그레이드 할 수도 있게」）：t＝段、req＝[前の札, その Lv]。前を上げると次が開く */
const RB={
 obe:{br:'tame',t:1,nm:'조련 솜씨',fx:'복종 오름 +10%',max:5,c:[4,3]},
 cdur:{br:'tame',t:2,req:['obe',1],nm:'빠른 손',fx:'조련 시간 −15%',max:3,c:[3,3]},ccost:{br:'tame',t:2,req:['obe',1],nm:'싼 도구',fx:'조련 비용 −10%',max:3,c:[2,2]},
 owt:{br:'tame',t:3,req:['cdur',2],nm:'혹사 버티기',fx:'지침이 하루 늦게 온다',max:2,c:[5,5]},obe0:{br:'tame',t:4,req:['owt',1],nm:'첫눈에 굴복',fx:'들어오는 아이의 처음 복종 +10',max:2,c:[10,8]},
 cap:{br:'hunt',t:1,nm:'사냥 솜씨',fx:'약탈 포획 수 +15%',max:5,c:[4,3]},
 aimc:{br:'hunt',t:2,req:['cap',1],nm:'정보상',fx:'표적 −15%',max:3,c:[3,3]},inq:{br:'hunt',t:2,req:['cap',2],nm:'입하 연줄',fx:'매일 입하 +1',max:2,c:[6,6]},
 named:{br:'hunt',t:3,req:['aimc',1],nm:'네임드 감',fx:'습격 1마리마다 네임드 +3%p',max:5,c:[5,4]},
 lv:{br:'self',t:1,nm:'간수장 경험',fx:'시작 Lv +1',max:5,c:[3,3]},
 troop:{br:'self',t:2,req:['lv',1],nm:'고블린 징집',fx:'시작 고블린 +60',max:5,c:[3,2]},pow:{br:'self',t:3,req:['troop',2],nm:'병영 단련',fx:'내 부대 힘 +6%',max:5,c:[4,4]},
 gold:{br:'coin',t:1,nm:'비자금',fx:'시작 자금 +20%',max:5,c:[3,2]},
 sale:{br:'coin',t:2,req:['gold',1],nm:'장사 수완',fx:'모든 판매가 +6%',max:5,c:[4,3]},upk:{br:'coin',t:2,req:['gold',1],nm:'살림',fx:'유지비 −8%',max:3,c:[3,3]},
 lend:{br:'coin',t:3,req:['sale',2],nm:'대여 수완',fx:'대여료 +10%',max:3,c:[3,3]},
 karma:{br:'fate',t:1,nm:'소문 막기',fx:'카르마 · 공격성 오름 −10%',max:3,c:[4,4]},
 days:{br:'fate',t:2,req:['karma',1],nm:'시간 벌기',fx:'작위전까지 +3일',max:3,c:[5,4]},quota:{br:'fate',t:3,req:['days',1],nm:'상납 흥정',fx:'마왕 상납 −8%',max:3,c:[5,4]},
 soul:{br:'heir',t:1,nm:'영혼 그릇',fx:'함께 환생하는 아이 +1명 (기본 2)',max:4,c:[6,5]},stock:{br:'heir',t:1,nm:'첫 재고',fx:'시작 감옥 +1마리',max:3,c:[4,3]},
 thr:{br:'heir',t:2,req:['soul',1],nm:'얕은 종속',fx:'순종(복종 50)부터 영혼이 묶인다 (기본 절대 80)',max:1,c:[10,0]},
 body:{br:'heir',t:3,req:['soul',2],nm:'몸의 기억',fx:'함께 온 아이의 부위 개발이 절반 남는다',max:1,c:[12,0]}};
/* 12/18 ユーザー「히로인들도 주인공에 종속되어 같이 환생… 영혼이 종속된 거고」：복종が閾値（절대 80・트리で 순종 50）の 네임드 は魂が간수장に縛られ、一緒に환생する。
   心は持って行く（복종・호감・戦闘の能力・性格の特性）、体は新しい（部位の開発 0・내구 満タン・처녀も戻る）。縛られていない子は世界へ戻る（도감・회상には残る） */
const soulMax=S=>2+rbL(S,'soul'),soulThr=S=>rbL(S,'thr')?50:80;
const soulOk=(S,u)=>(u.t==='b'||u.t==='g')&&u.obe>=soulThr(S)&&!u.empty;
const soulList=S=>[...S.dorm,...S.jail].filter(u=>soulOk(S,u));
const rbReq=(S,k)=>{const r=RB[k].req;return !r||rbL(S,r[0])>=r[1]};
const rbL=(S,k)=>((S&&S.rb&&S.rb.lv)||{})[k]||0;
const rbCost=(S,k)=>RB[k].c[0]+RB[k].c[1]*rbL(S,k);
function rbGain(S){const sn=Object.values(S.seen||{}).reduce((a,o)=>a+Object.keys(o).length,0),L=[['도달한 작위',S.title*12],['버틴 날',Math.floor(S.day/3)],['본 장면',Math.floor(sn/4)],['칭호',Object.keys(S.ttls||{}).length*2],['엔딩',S.won?60:0],['처음의 죽음',S.tut===2&&!(S.rb&&S.rb.n)?14:0]].filter(x=>x[1]>0),m=DF(S).rb,t=Math.round(L.reduce((a,x)=>a+x[1],0)*m);return{L,m,t}}
function rbOpen(S){S.rb=S.rb||{pts:0,lv:{},n:0};if(!S.rbGot){const g=rbGain(S);S.rb.pts+=g.t;S.rbGot=g}return S.rbGot}
function rbBuy(S,k){if(!RB[k]||!S.rb)return{ok:0};const L=rbL(S,k);if(L>=RB[k].max)return{ok:0,msg:'최대'};if(!rbReq(S,k))return{ok:0,msg:`먼저 「${RB[RB[k].req[0]].nm}」 Lv ${RB[k].req[1]}`};const c=rbCost(S,k);if(S.rb.pts<c)return{ok:0,msg:'혼이 모자란다'};S.rb.pts-=c;S.rb.lv[k]=L+1;return{ok:1}}
function rebirth(GD,o){rbOpen(o);const S=newGame(GD,(Date.now()>>>0)%100000),nd=S.dex||{};S.rb={pts:o.rb.pts,lv:{...o.rb.lv},n:(o.rb.n||0)+1};S.ng=S.rb.n;S.ngWon=(o.ngWon||0)+(o.won?1:0);
 S.seen=o.seen||{};S.dex=o.dex||{};for(const k in nd)if(!S.dex[k])S.dex[k]=nd[k];S.ttls=o.ttls||{};S.ttl=o.ttl;S.cntA=o.cntA||{};S.tut=2;S.pro=3;S.g1=(o.g1&&o.g1.end)?{end:1}:{};
 S.gold=Math.round(S.gold*(1+.2*rbL(S,'gold')));const pk=new Set(o.rbKeep||[]);soulList(o).filter(u=>pk.has(u.u)).slice(0,soulMax(o)).forEach(k=>{if(S.taken[k.id])S.jail=S.jail.filter(x=>x.id!==k.id);const u=JSON.parse(JSON.stringify(k));u.u=S.uid++;u.busyT=0;u.ow=0;u.ud=0;u.busy=0;u.in=1;u.soul=(u.soul||0)+1;u.dur=u.durMax;delete u.bd;delete u.pen;
  if(!rbL(o,'body')){for(const q in u.part)u.part[q]=0;u.useN=0}else for(const q in u.part)u.part[q]=Math.round(u.part[q]/2);if(!(u.tr||[]).includes('처녀'))u.tr=[...(u.tr||[]),'처녀'];S.taken[u.id]=1;S.dorm.push(u)});S.troops.gob=(S.troops.gob||0)+60*rbL(S,'troop');S.raidD+=3*rbL(S,'days');S.me.lv+=rbL(S,'lv');for(let i=0;i<rbL(S,'stock');i++)intake(S,GD,1);
 if(o.diff)setDiff(S,o.diff);addLog(S,`환생 ${S.rb.n}번째 — 도감 · 회상 · 칭호와 혼의 강화를 가지고 다시 부임했다`);return S}
/* 12/18 案：周回（ユーザー【確】総プレイ 300〜1000 時間）。持って行く物＝도감・회상・칭호・記録・간수장 Lv の半分。ヒロインと作位は最初から。敵は 1 周ごとに +20% */
function ngPlus(GD,o){const S=newGame(GD,(Date.now()>>>0)%100000),nd=S.dex||{};S.ng=(o.ng||0)+1;S.seen=o.seen||{};S.dex=o.dex||{};for(const k in nd)if(!S.dex[k])S.dex[k]=nd[k];
 S.ttls=o.ttls||{};S.ttl=o.ttl;S.cntA=o.cntA||{};S.me.lv=Math.max(1,Math.floor(((o.me||{}).lv||1)/2));S.tut=1;S.g1={end:1};S.ngWon=(o.ngWon||0)+(o.won?1:0);addLog(S,`${S.ng+1}회차 — 도감 · 회상 · 칭호를 가지고 다시 부임했다`);return S}
function setDiff(S,k){if(!DIFF[k])return{ok:0};const o=DF(S),n=DIFF[k];S.diff=k;S.gold=Math.round(S.gold/o.gold*n.gold);S.raidD=Math.max(1,Math.round(S.raidD/o.raid*n.raid));return{ok:1}}
const bump=(S,k,n)=>{S.cnt=S.cnt||{};S.cnt[k]=(S.cnt[k]||0)+(n||1);S.cntA=S.cntA||{};S.cntA[k]=(S.cntA[k]||0)+(n||1)};/* cnt は章ごとに消える（승급で S.cnt={}）。칭호の記録は cntA（ずっと） */
function jobsDue(S,ev){S.jobs=S.jobs.filter(j=>{if((j.end!=null?j.end:(j.done-1)*1440)>now(S))return true;if(j.ex==='cook'&&j.way){const it=dishMake(S,j);S.items.push(it);byAdd(S,j.by);ev.push(`${it.nm} 완성`);addLog(S,`${it.nm} 완성${j.combo?' · '+j.combo:''} · ${it.g} G`)}
  else if(j.ex==='cook'||j.ex==='ext'){const it=makeItem(S,j);S.items.push(it);if(j.ex==='ext'){const pv=FORGEV.pure[j.u.t]||[0,0];matAdd(S,'pure',pv[0]);matAdd(S,'shard',pv[1])}ev.push(`${it.nm} 완성 — 아이템 창으로`);addLog(S,`${it.nm} 완성`)}else if(j.ex==='lab'){S.troops.dog=(S.troops.dog||0)+3;ev.push('연구소: 헬하운드 +3');addLog(S,'연구소: 헬하운드 +3')}return false})}
/* 時計を mins 分進める。戻り値＝起きた事（画面を描き直す合図） */
function tick(S,GD,mins){const ev=[];if(S.over||S.pending||S.B||duelOn(S))return{ev,stop:1};let rest=mins,last=null;while(rest>0&&!S.over&&!S.pending&&!duelOn(S)){const step=Math.min(rest,1440-S.hm);bodyTick(S,S.hm,S.hm+step);flyTick(S,S.hm,S.hm+step,ev);S.hm+=step;rest-=step;if(S.hm>=1440){S.hm=0;last=dayRoll(S,GD);[...last.done,...last.notes,...(last.fed||[])].forEach(t=>ev.push(t));if(last.in&&last.in.length)ev.push(`입하 ${last.in.length}마리`)}jobsDue(S,ev)}
 questCheck(S,ev);return{ev,last}}
function endDay(S,GD){if(S.over)return null;if(S.pending||S.B||duelOn(S))return{blocked:1};(S.dorm||[]).forEach(u=>finGrant(S,u));const r=tick(S,GD,1440);return r.last||S.last}
/* 案 12/17：協会側の出口は関係で開く */const AGATE={teach:0,organ:20,auction:30,lab:40,lendAssoc:40,order:50,show:60,verdict:70,ship:80},ASTEP=[{at:20,who:'매수된 의사',img:'N05_doctor',open:'장기 의뢰'},{at:30,who:'브로커',img:'N04_broker',open:'VVIP 경매'},{at:40,who:'협회의 사자',env:1,open:'협회 접대 · 연구소'},{at:60,who:'브로커',img:'N04_broker',open:'품평회'},{at:70,who:'협회장',img:'N02_assoc_chairman',open:'판결 전시회'},{at:80,who:'협회장',img:'N02_assoc_chairman',open:'교살 쇼 · VVIP 전속'}];function aNeed(k){return AGATE[k]||0}function aOpen(S,k){return !!S.pact&&S.rel>=aNeed(k)}function aLock(S,k){return aOpen(S,k)?'':!S.pact?'밀약 필요':'관계 '+aNeed(k)}function aMsg(S,k){return{ok:0,msg:S.pact?`협회 관계 ${aNeed(k)} 필요`:'협회와 밀약을 맺어야 합니다'}}function relNews(S){if(!S.pact)return null;if(S.relSeen==null)S.relSeen=S.rel;const st=ASTEP.find(x=>x.at>S.relSeen&&x.at<=S.rel);if(!st)return null;S.relSeen=st.at;addLog(S,`협회 관계 ${st.at} — ${st.open} 개방`);return st}
/* 確（12/17）：貸し出しの途中にも死ぬ確率がある。施設の満腹度やストレスなどで決まる。
   満腹度＝労働と同じ物（確 L956：餌を入れておくと上がる・1日−15・50以上で食われない）。
   ストレス＝案：その施設に同時にいる数（3匹目から+15ずつ）＋満月+25＋施設長が冷たい+15（0〜100）。
   1日の確率＝案 8% ×（満腹50以上×0.2／0で×1）×（1＋ストレス÷100）×（健康4割未満×1.5）×（丈夫×0.7／虚弱×1.3）、上限60%。
   死んだら労働と同じく施設が肉の半値を出し、その施設の満腹度が上がる（案） */
const LENDDIE=.08;
function facStress(S,hk){const n=(S.out||[]).filter(o=>!o.dorm&&o.ex==='rent'&&(o.hk||'queen')===hk).length+(DISP[hk]?dispOf(S,hk).length:0);const cap=facRoom(S,hk);return Math.max(0,Math.min(100,(n>cap?(n-cap)*15:0)+(moonOn(S)?25:0)+(coopOf(S,hk)<30?15:0)))}
function lendRisk(S,o){const hk=o.hk||'queen',f=fullAt(S,hk),u=o.u,tr=u.tr||[];return Math.min(.6,LENDDIE*(f>=50?.2:1-.8*f/50)*(1+facStress(S,hk)/100)*(u.dur<u.durMax*.4?1.5:1)*(tr.includes('튼튼')?.7:tr.includes('허약')?1.3:1))}
/* m＝貸し出しの方式（data/routes.js の行）、hk＝その方式の施設。決まりは同じで、どの方式でどこへ出したかだけ覚える */
/* ── 研究所の兵力生産 ──
   確（README 215〜300・793・861・974）：協会側の施設でダンジョンの外・協会関係40で開く／母体は引き渡す＝回収不可／2週間ごと／1回の出産で関係に応じて最大10頭／
     汎用は2回目でたいてい死ぬ・ネームド3か月・聖女と司祭は無制限／ネームドは質が上がり たまに英雄級／ここで生まれた兵だけが「自分の兵」（魔王城で数える）
   確（12/17 ユーザー）：産ませる兵は自分で選ぶ・兵の種類（ヘルハウンド・馬など）はこれからも増える／消耗品も母体にできるが、母体が弱ければ子は低品質の兵
   数は案。兵を増やす時：TROOP と OWN に兵種を足し、LABKIND に1行。 */
const LABKIND={dog:{nm:'헬하운드'},hrs:{nm:'마물 말'}};
const LABCYC=14,LABBIRTH={o:1,r1:2,r2:3,r3:4,b:6,g:6},LABTQ={o:.6,r1:1,r2:1.1,r3:1.2,b:1.5,g:2},LABHERO={b:.15,g:.4},LABFREE=['saint','priest'];
function labLitter(S){const r=S.rel||0;return r>=80?10:r>=70?8:r>=60?6:r>=50?4:3}
/* 確 12/17：研究所（協会）との関係が良いほど多く入れられる。案：関係40で2台、10上がるごとに＋1、100で8台 */
function labSlots(S){return Math.max(2,Math.min(8,2+Math.floor(((S.rel||0)-40)/10)))}
function tqAdd(S,k,n,q){const old=S.troops[k]||0;S.tq=S.tq||{};S.tq[k]=Math.round((tqOf(S,k)*old+q*n)/Math.max(1,old+n)*100)/100;S.troops[k]=old+n}
function labOf(S){return S.lab=S.lab||[]}
function tqOf(S,k){return(S.tq&&S.tq[k])||1}
/* 母体の見積もり：n＝1回の頭数、max＝出産できる回数（0＝無制限）、q＝生まれる兵の質。
   質＝等級の基準×（能力の合計÷その等級の標準、0.6〜1.3）×（健康が半分未満なら×0.8）＝弱い母体からは弱い兵 */
function labQuote(S,u){const T=CFG.tier[u.t],sum=u.st.str+u.st.vit+u.st.mag+u.st.agi+u.st.spi,str=Math.max(.6,Math.min(1.3,sum/(T.stat*5))),tr=u.tr||[],free=LABFREE.includes(u.id);
 return{n:Math.max(1,Math.round(labLitter(S)*(u.t==='o'?.5:1))+(tr.includes('다산')?2:0)),max:free?0:Math.max(1,LABBIRTH[u.t]+(tr.includes('튼튼')?1:0)-(tr.includes('허약')?1:0)),q:Math.round(LABTQ[u.t]*str*(u.dur>=u.durMax*.5?1:.8)*100)/100,free,hero:free?.15:LABHERO[u.t]||0}}
function labPut(S,uid,kind){if(S.over)return{ok:0,msg:'게임이 이미 끝났습니다'};if(!aOpen(S,'lab'))return aMsg(S,'lab');if(!LABKIND[kind]||!TROOP[kind])return{ok:0,msg:'없음'};if(labOf(S).length>=labSlots(S))return{ok:0,msg:'연구소에 빈 분만대가 없습니다'};
 const u=find(S,uid);if(!u)return{ok:0,msg:'감옥 · 가축 우리의 아이만'};if(reserved(S).has(uid))return{ok:0,msg:'이미 다른 용도로 지정된 히로인입니다'};take(S,uid);S.lab.push({u,kind,n:0,next:S.day+LABCYC});dexAdd(S,u.id,'lab');if(ARELUP.lab)relUp(S,ARELUP.lab);bump(S,'lab');u.used=1;if(u.tr)u.tr=u.tr.filter(t=>t!=='처녀');
 addLog(S,`${u.nm} → 협회 연구소 (${LABKIND[kind].nm})`);return{ok:1,q:labQuote(S,u),nm:u.nm,id:u.id,kind}}
/* ── 臓器＝依頼制（確 12/10・12/17 ユーザー「依頼制で」）──
   協会が開いていて（密約＋関係20）、21日ごとに依頼が1件来る。依頼主の格で要る等級が変わる（庶民→消耗品・汎用一般／下級ハンター→汎用中級・高級／上級ハンター→ネームド）。
   断る・期限切れ＝関係が大きく下がる／要求より低い等級＝値が削られ関係が少し下がる／合うか上＝満額＋関係が上がる。摘出後の体は肉の値で別に精算（結果＝臓器＋肉）。
   数は案：値＝等級の基準価格×4（企画の「基準価格の10倍」×売値係数 SALE .38 ≒ ×4＝その等級を1匹で売る道の中で一番高い）／低い等級は その等級の値×0.6／期限5日／関係 +3・−2・−8／最初の1件は庶民 */
const ORGCYC=21,ORGDUE=5,ORGX=4,ORGLOW=.6,ORGREL={ok:3,low:-2,no:-8},TRANK=['o','r1','r2','r3','b','g'],
 ORGWHO=[{k:'civ',nm:'서민',need:['o','r1'],w:45},{k:'low',nm:'하급 헌터',need:['r2','r3'],w:40},{k:'high',nm:'상급 헌터',need:['b'],w:15}];
const orgOf=S=>S.orgReq||null;
function orgNew(S,need,org,abo){let W=ORGWHO[0];if(need&&CFG.tier[need])W=ORGWHO.find(w=>w.need.includes(need))||ORGWHO[ORGWHO.length-1];else if(S.orgN){let r=rng(S)*100;W=ORGWHO.find(w=>(r-=w.w)<0)||ORGWHO[0]}
 const t=need&&CFG.tier[need]?need:W.need[ri(S,0,W.need.length-1)];S.orgN=(S.orgN||0)+1;
 /* 12/18 欲しい臓器と受け手の血液型（ゲームの乱数は使わない＝他の流れを変えない） */
 const sd=((S.seed||1)>>>0)%10007,ww=OGD.OGWANT[W.k]||[[Object.keys(HARV)[0],1]];let r2=hh01(sd+S.orgN*3.1,7.7)*ww.reduce((a,b)=>a+b[1],0),r3=hh01(sd+S.orgN*5.3,2.9)*100;
 const og=org&&HARV[org]?org:(ww.find(([,w])=>(r2-=w)<0)||ww[0])[0],ab=abo||(OGD.ABO.find(([,w])=>(r3-=w)<0)||OGD.ABO[0])[0];
 S.orgReq={need:t,who:W.nm,wk:W.k,org:og,abo:ab,g:ogPrice(S,og,t,2),day:S.day,until:S.day+ORGDUE};S.orgNext=S.day+ORGCYC;addLog(S,`장기 의뢰 — ${W.nm} · ${HARV[og]?HARV[og].nm:og} · ${ab}형 · ${CFG.tier[t].nm}`);return S.orgReq}
/* 次の依頼まで何日か（依頼が来ていれば0、協会が閉じていれば null） */
const orgIn=S=>!aOpen(S,'organ')?null:S.orgReq?0:Math.max(1,(S.orgNext==null?S.day+1:S.orgNext)-S.day);
function orgQuote(S,u){const q=S.orgReq;if(!q||!u)return null;const hk=HARV[q.org]?q.org:Object.keys(HARV).includes('hrt')?'hrt':Object.keys(HARV)[0],H=HARV[hk],O=ORGANS[H.og]||{},sl=ogSlot(u,hk),ab=aboOf(u),low=TRANK.indexOf(u.t)<TRANK.indexOf(q.need);
 const h=sl.ok?sl.h:0,gr=sl.ok?ogGrade(u,hk,h):0;let why=sl.ok?'':sl.why;if(!why&&(gr===0||(H.min&&h<H.min)))why='상태 '+Math.round(h);if(!why&&O.abo&&!aboOk(ab,q.abo))why='혈액형 '+ab;
 const kill=!!(H.kill||(H.side&&sl.last&&O.vit)),fee=why?0:Math.max(1,Math.round(ogPrice(S,hk,low?u.t:q.need,gr)*(low?ORGLOW:1)*aMult(S,u))),meat=why||!kill?0:price(S,u,'meat');
 return{fee,meat,g:fee+meat,low,rel:low?ORGREL.low:ORGREL.ok,ok:!why,why,kill,h:Math.round(h),gr,grn:OGQ[gr].nm,abo:ab,hk,hnm:H.nm}}
/* 生きたまま取った後の体（手術）：片肺→体力・内耐、角膜→敏捷、腎→内耐、子宮→불임。戻り値＝手術で死んだか */
function ogCut(S,u,H,sl){const L=ogOf(u)[H.og];if(H.part)L.forEach(s=>{if(s)s.h=Math.max(0,s.h-H.part)});else if(H.side)L[sl.idx]=null;else L.forEach((s,i)=>{L[i]=null});
 u.ogc=u.ogc||{};(u.ogc[H.og]=u.ogc[H.og]||{})['적출']=(u.ogc[H.og]['적출']||0)+1;u.fear=Math.min(100,(u.fear||0)+10);
 if(H.og==='lng'&&!H.part){u.st.vit=Math.max(1,Math.round(u.st.vit*.8));u.durMax=Math.round(u.durMax*.85)}
 if(H.og==='eye'){const left=L.filter(Boolean).length;u.st.agi=Math.max(1,Math.round(u.st.agi*(left?.85:.5/.85)))}
 if(H.og==='kid')u.durMax=Math.round(u.durMax*.95);if(H.og==='ute')u.ogSterile=1;
 u.dur=Math.min(u.durMax,Math.round(u.dur-u.durMax*.25));return u.dur<=0}
function orgGive(S,uid,body){if(!aOpen(S,'organ'))return aMsg(S,'organ');const inD=S.dorm.find(x=>x.u===uid),u=find(S,uid)||inD,q=S.orgReq;if(!q)return{ok:0,msg:'장기 의뢰가 없습니다'};if(!u)return{ok:0,msg:'없음'};const Q=orgQuote(S,u);if(!Q.ok)return{ok:0,msg:`${Q.hnm} — ${Q.why}`};
 const H=HARV[Q.hk],sl=ogSlot(u,Q.hk),out=()=>{if(inD)S.dorm.splice(S.dorm.indexOf(u),1);else take(S,uid)};dexAdd(S,u.id,'organ');bump(S,'organ');ogSatAdd(S,H.og);S.gold+=Q.g;gmv(S,'karma',(CFG.exits.organ.karma),'장기 출하');S.rel=Math.max(0,Math.min(100,(S.rel||0)+Q.rel));S.orgReq=null;
 const base={ok:1,g:Q.g,fee:Q.fee,meat:Q.meat,rel:Q.rel,low:Q.low,nm:u.nm,id:u.id,u:u.u,hk:Q.hk,hnm:H.nm};
 if(Q.kill){let tx=null;if(body==='tx'){const tq=txQuote(S,u,{cut:1});if(tq.ok&&S.gold>=tq.cost){const m2=Math.round(Q.meat*TX.meatX);S.gold-=Q.meat-m2;base.meat=m2;base.g=Q.fee+m2;tx=txMake(S,u,{cut:1})}}
  out();S.market.meat=Math.max(CFG.marketMin,(S.market.meat||0)-CFG.exits.meat.drop);addLog(S,`${u.nm} ${H.nm} +${Q.fee}G · 고기 +${base.meat}G`);return Object.assign(base,{kill:1},tx&&tx.ok?{tx}:{})}
 if(ogCut(S,u,H,sl)){corpseAdd(S,u,'수술');out();addLog(S,`${u.nm} ${H.nm} 적출 — 수술 중에 죽었다 · +${Q.fee}G · 시체 보관소`,'r');return Object.assign(base,{dead:1})}
 addLog(S,`${u.nm} ${H.nm} 적출 · 살아 있다 · +${Q.fee}G`);return Object.assign(base,{live:1})}
function orgRefuse(S,why){if(!S.orgReq)return{ok:0};S.orgReq=null;S.rel=Math.max(0,(S.rel||0)+ORGREL.no);addLog(S,`장기 의뢰 ${why||'거절'} · 협회 관계 ${ORGREL.no}`);return{ok:1,rel:ORGREL.no}}
function orgDay(S,R){if(!aOpen(S,'organ')){if(S.orgReq&&S.day>S.orgReq.until)S.orgReq=null;return}
 if(S.orgReq){if(S.day>S.orgReq.until){orgRefuse(S,'기한 초과');if(R&&R.notes)R.notes.push(`장기 의뢰 기한 초과 — 협회 관계 ${ORGREL.no}`)}return}
 if(S.orgNext==null)S.orgNext=S.day;if(S.day>=S.orgNext){orgNew(S);if(R&&R.notes)R.notes.push('장기 의뢰가 들어왔다')}}
/* 12/23 ユーザー「연구소에 많은 히로인을 처박아서 병력 생성도 할수 있는거고」：群れごと 연구소 に放り込む【確：方向／案：数】。
   囲いの 소모품・범용（数のまま）を n 頭 → 母体の群れ。LABCYC 日ごとに 1 頭あたり labLitter 匹（소모품 は半分）、LABBIRTH 回産んだら使い潰す。
   器＝LABROOM×座の K（個体の分娩台 labSlots とは別）。質＝LABTQ×群れの健康。協会の 연구소 が開いているか、自分の城（남작 から）なら使える */
const LABROOM=20,labRoom=S=>LABROOM*zariK(S),labHerdOf=S=>S.labH=S.labH||[],labHerdN=S=>labHerdOf(S).reduce((a,b)=>a+b.n,0),labHerdOn=S=>aOpen(S,'lab')||(S.title||0)>=1;
function labHerdQuote(S,t,kind,n){const B=bulkOf(S),free=Math.max(0,labRoom(S)-labHerdN(S));n=Math.max(0,Math.min(n==null?free:n|0,B[t]||0,free));const per=Math.max(1,Math.round(labLitter(S)*(t==='o'?.5:1))),max=LABBIRTH[t]||1;return{n,per,max,free,room:labRoom(S),q:Math.round((LABTQ[t]||1)*penCf(S,t)*100)/100,once:n*per,all:n*per*max,days:LABCYC}}
function labHerdPut(S,t,kind,n){if(S.over)return{ok:0};if(!labHerdOn(S))return aMsg(S,'lab');if(!LABKIND[kind]||!TROOP[kind]||!BULKKG[t])return{ok:0,msg:'없음'};const q=labHerdQuote(S,t,kind,n);if(!q.free)return{ok:0,msg:'연구소에 빈자리가 없습니다'};if(!q.n)return{ok:0,msg:'묶어 둔 게 없습니다'};
 bulkOf(S)[t]-=q.n;labHerdOf(S).push({t,kind,n:q.n,i:0,max:q.max,per:q.per,q:q.q,next:S.day+LABCYC});S.cnt=S.cnt||{};S.cnt.mass=(S.cnt.mass||0)+q.n;S.cntA=S.cntA||{};S.cntA.mass=(S.cntA.mass||0)+q.n;addLog(S,`${CFG.tier[t].nm} ${q.n}마리 → 연구소 (${LABKIND[kind].nm})`);return{ok:1,...q,t,kind,nm:LABKIND[kind].nm}}
function labHerdDay(S,R){const L=labHerdOf(S);if(!L.length)return;S.labH=L.filter(b=>{if(b.next>S.day)return true;const got=b.n*b.per;tqAdd(S,b.kind,got,b.q);b.i++;b.next=S.day+LABCYC;const end=b.i>=b.max;(R.labH=R.labH||[]).push({t:b.t,kind:b.kind,n:b.n,got,end:end?1:0});R.notes.push(`연구소 — ${CFG.tier[b.t].nm} ${b.n}마리: ${LABKIND[b.kind].nm} +${got}${end?' · 모체는 버티지 못했다':''}`);addLog(S,`연구소 — ${CFG.tier[b.t].nm} ${b.n}마리: ${LABKIND[b.kind].nm} +${got}`);return !end})}
/* 12/23 ユーザー「무료로 그렇게 병력도 소환하는 기능도 있어야하고」：金を使わず、囲いの群れを生贄にして兵を呼ぶ【確：方向／案：数】。
   生贄 1 頭の魔力＝BULKMANA×群れの健康。兵 1 体に要る魔力＝その兵の値段（G）と同じ数。余りは S.smana に残る。연구소 産・レベルで増える兵・제철소 の兵は呼べない（物が無い） */
const summonCost=k=>{const T=TROOP[k];return T&&T.g&&!T.lv&&!T.modern?T.g:0},summonKinds=()=>Object.keys(TROOP).filter(k=>summonCost(k));
function summonQuote(S,t,k,n){const B=bulkOf(S),c=summonCost(k);n=Math.max(0,Math.min(n==null?(B[t]||0):n|0,B[t]||0));const per=BULKKG[t]?bulkMana(S,t):0,mana=n*per+(S.smana||0);return{n,c,per,mana,got:c?Math.floor(mana/c):0,left:c?mana%c:mana}}
function summon(S,t,k,n){if(S.over)return{ok:0};const T=TROOP[k];if(!T||!BULKKG[t])return{ok:0,msg:'없음'};if(!summonCost(k))return{ok:0,msg:T.lv?'간수장 레벨로 늘어나는 병종입니다':T.modern?'제철소에서 만드는 병종입니다':'연구소에서 생산되는 병종입니다'};const q=summonQuote(S,t,k,n);if(!q.n)return{ok:0,msg:'묶어 둔 게 없습니다'};if(!q.got)return{ok:0,msg:`제물이 모자랍니다 (마력 ${q.mana} / ${q.c})`};
 bulkOf(S)[t]-=q.n;S.smana=q.left;tqAdd(S,k,q.got,1);S.cnt=S.cnt||{};S.cnt.mass=(S.cnt.mass||0)+q.n;S.cntA=S.cntA||{};S.cntA.mass=(S.cntA.mass||0)+q.n;addLog(S,`${CFG.tier[t].nm} ${q.n}마리를 제물로 — ${T.nm} +${q.got}`);return{ok:1,...q,t,k,nm:T.nm}}
function labDay(S,R){const L=labOf(S);if(!L.length)return;S.lab=L.filter(m=>{if(m.next>S.day)return true;const q=labQuote(S,m.u),k=m.kind;tqAdd(S,k,q.n,q.q);m.n++;m.next=S.day+LABCYC;ogOf(m.u);m.u.ogBirth=(m.u.ogBirth||0)+1;ogHit(m.u,'c_breedB');lacOn(S,m.u,'출산');if(typeof m.u.int==='number')m.u.int=Math.max(0,m.u.int-MIND.birth);m.u.dur=Math.max(1,Math.round(m.u.dur*(1-.2*(1-nurseCut(S)))));
  let hero=0;if(q.hero&&rng(S)<q.hero){const h=spawnSpec(S,k,'연구소에서 태어남');if(h){S.troops[k]++;h.hero=1;h.p=HEROB[m.u.t]||HEROB.b;h.from=m.u.nm;h.nm=TROOP[k].nm.split(' ')[0]+' 영웅';h.heroDay=S.day;hero=1}}
  const end=q.max&&m.n>=q.max;(R.lab=R.lab||[]).push({id:m.u.id,nm:m.u.nm,kind:k,n:q.n,q:q.q,hero,dead:end?1:0,i:m.n,max:q.max});R.notes.push(`연구소 — ${m.u.nm}: ${LABKIND[k].nm} +${q.n}${hero?' · 영웅 개체':''}${end?' · 모체는 버티지 못했다':''}`);addLog(S,`연구소 — ${m.u.nm}: ${LABKIND[k].nm} +${q.n}`);if(end){R.dead.push(m.u);return false}return true})}
function send(S,uid,ex,m,hk){if(S.over)return{ok:0,msg:'게임이 이미 끝났습니다'};if(ex==='lab')return labPut(S,uid,m&&LABKIND[m]?m:'dog');if(ex==='organ')return orgGive(S,uid);if(AGATE[ex]!=null&&!aOpen(S,ex))return aMsg(S,ex);const E=CFG.exits[ex],u=find(S,uid);if(!u)return{ok:0,msg:'없음'};
 if(E.slots&&slotsUsed(S,ex)>=slotsOf(S,ex))return{ok:0,msg:E.nm+'에 빈자리가 없습니다'};
 const tu=ex==='teach'?(TEACHUSE[m]?m:'class'):null,tq=tu?teachQuote(S,u,tu):null;if(tq&&tq.full)return{ok:0,msg:tq.at+'에 빈자리가 없습니다'};
 const g=tq?tq.g:price(S,u,ex);if(E.keep)u.lentN=(u.lentN||0)+1;take(S,uid);dexAdd(S,u.id,ex);S.market[ex]=Math.max(CFG.marketMin,(S.market[ex]||0)-E.drop);if(ARELUP[ex])relUp(S,tq?tq.rel:ARELUP[ex]);
 if(tu&&TEACHUSE[tu].lose&&u.tr)u.tr=u.tr.filter(t=>t!=='처녀');if(tu)bump(S,'teach_'+tu);
 if(E.karma)gmv(S,'karma',(E.karma),(E.nm||ex));
 bump(S,ex);if(E.keep){S.gold+=g;S.out.push({u,back:S.day+(tq?tq.days:(E.back||1)),wear:tq?TEACHUSE[tu].wear:E.wear,ex,...(tq?{use:tu,p:tq.p,buy:tq.buy,d:tq.d,comp:tq.comp}:m?{m}:{}),...(ex==='rent'?{hk:HEADS[hk]?hk:'queen'}:{})});if(m&&!tu)S.cnt['rent_'+m]=(S.cnt['rent_'+m]||0)+1;addLog(S,`${u.nm} ${E.nm}${tu?' · '+TEACHUSE[tu].nm:''} +${g}G`)}
 else if(E.days){S.jobs.push({u,ex,done:S.day+E.days,end:now(S)+E.days*1440,g});addLog(S,`${u.nm} → ${E.to}`)}
 else{S.gold+=g;addLog(S,`${u.nm} ${E.nm} +${g}G`)}
 if(ex==='meat'){const by=byAdd(S,byOf(S,{u},'meat'));return{ok:1,g,by}}
 return{ok:1,g}}
function tribute(S,uid){const u0=find(S,uid);if(u0&&u0.t==='o')return{ok:0,msg:'소모품은 상납할 수 없습니다'};const u=take(S,uid);if(!u)return{ok:0};dexAdd(S,u.id,'trib');const a=Math.round(CFG.tier[u.t].trib/zariK(S)*10)/10;S.quota.done++;gmv(S,'aggr',(a),'공물');const mx=Math.round(value(u)*TRIBX);S.me.exp+=mx;addLog(S,`${u.nm} 마왕에게 상납 · 공격성 +${a} · 남은 마나 +${mx}`);check(S);return{ok:1,a,mx}}
/* 上納の見返り（案 12/16 企画_上納の見返り）：残りマナ／庇護／決闘の許可／下賜 */
const TRIBX=.2,TRIBHOST=10,DUELG=3000,DUELHOST=15,GRANTN=3;
function duelOk(S){return !!(S.quota.ok||S.quota.done>=quotaNeed(S))}
function eat(S,uid){const u=take(S,uid);if(!u)return{ok:0};const x=Math.round(value(u)*.5*(1+sk(S,'glut')*.15)*(moonOn(S)?1+sk(S,'raw')*.5:1));S.me.exp+=x;dexAdd(S,u.id,'eat');let up=0;while(S.me.exp>=need(S.me.lv)){S.me.exp-=need(S.me.lv);S.me.lv++;up++;S.troops.wlf=(S.troops.wlf||0)+2+sk(S,'pack')}if(sk(S,'taste')&&rng(S)<sk(S,'taste')*.3){const ks=Object.keys(MEST);meOf(S).st[ks[ri(S,0,ks.length-1)]]++}if((u.t==='b'||u.t==='g')&&BLOOD[u.ty]){S.me.blood=S.me.blood||[];if(!S.me.blood.includes(BLOOD[u.ty])){S.me.blood.push(BLOOD[u.ty]);addLog(S,`피의 기억 — 「${BLOOD[u.ty]}」을(를) 익혔다`)}}const tk=['str','vit','mag','agi','spi'].sort((a,b)=>u.st[b]-u.st[a])[0],tg=Math.max(1,Math.round(u.st[tk]*.05));meOf(S).st[tk]+=tg;addLog(S,`${u.nm}을(를) 먹었다 · 경험치 +${x} · ${MEST[tk]} +${tg}${up?' · 레벨 '+S.me.lv:''}`);return{ok:1,x,up,tk,tg}}
const need=lv=>Math.round(120*Math.pow(lv,1.6));
function toDorm(S,uid){if(S.dorm.length>=dormCap(S))return{ok:0,msg:'숙소에 빈자리가 없습니다'};const u=take(S,uid);if(!u)return{ok:0};u.pen=0;S.dorm.push(u);addLog(S,`${u.nm}을(를) 숙소로 올렸다`);return{ok:1}}
function toJail(S,uid){const i=S.dorm.findIndex(u=>u.u===uid);if(i<0)return{ok:0};if(S.jail.length>=jailCap(S))return{ok:0,msg:'감옥에 빈자리가 없습니다'};const u=S.dorm.splice(i,1)[0];u.entry=0;u.aff=0;u.broken=1;u.int=Math.min(u.int,20);S.jail.push(u);addLog(S,`${u.nm}을(를) 감옥으로 내렸다 — 정신 붕괴`,'r');return{ok:1}}
function setEntry(S,uid){const u=S.dorm.find(u=>u.u===uid);if(!u)return{ok:0};if(!u.entry&&S.dorm.filter(x=>x.entry).length>=5)return{ok:0,msg:'엔트리는 5마리까지'};u.entry=u.entry?0:1;return{ok:1}}
function idleLoss(S){return S.jail.reduce((a,u)=>{const v=value(u),w={...u,int:Math.max(0,u.int+Math.min(0,u.bDi||0))};return a+(v-value(w))+CFG.jailFeed},0)}
function forecast(S){return{rentBack:S.out.length,jobs:S.jobs.filter(j=>j.done===S.day+1&&j.g).length,upkeep:dormUpSum(S),idle:idleLoss(S)}}
function quotaNeed(S){return Math.max(1,Math.round(zari(S).q*DF(S).quota*(1-.08*rbL(S,'quota'))))}
/* 12/23 午後：計器が満ちても終わらない。결전 の予告を出すだけ（終わるのは duelFight で負けた時） */
function check(S){if(S.over)return S.over;if(!S.duel){if(S.karma>=100)duelStart(S,'assoc');else if(S.aggr>=100)duelStart(S,'lord')}if(S.duel&&!S.duel.on&&S.day>=S.duel.d){S.duel.on=1;addLog(S,S.duel.k==='lord'?'마왕이 내려왔다':'협회의 총공격이 도착했다','r')}return S.over}
/* 1日送り。戻り値＝精算 */
function dayRoll(S,GD){const R={day:S.day,back:[],dead:[],done:[],gold0:S.gold,in:[],notes:[]};owDay(S);
 const up=dormUpSum(S);S.gold-=up;R.upkeep=up;
 R.idle=S.jail.length;if(S.day%30===0)Object.keys(TROOP).forEach(k=>{if(S.troops[k]>0&&vetOf(S,k)>0&&rng(S)<.25)spawnSpec(S,k,'오래 살아남음')});R.fed=[];Object.keys(TROOP).forEach(k=>{if(S.troops[k]>0&&larderOf(S,k)<=0&&(foodOf(S)[k]||[]).length){const r=eatNow(S,k,1);if(r.ok)R.fed.push(`${TROOP[k].nm} — 배가 고파 ${r.nm}을(를) 잡아먹었다`)}});R.feed=feedCost(S)+upkeep(S);for(const k in (S.larder||{}))if(S.larder[k]>0)S.larder[k]=Math.max(0,Math.round((S.larder[k]-daily(S,k))*10)/10);S.gold-=R.feed;S.dorm.forEach(u=>{u.busy=0;if(!u.empty)u.int=Math.min(100,u.int+.5);u.dormD=(u.dormD||0)+1;if(!u.empty&&!u.broken)u.aff=Math.min(100,u.aff+.5)});
 S.day++;S.acts=3;
 S.out=S.out.filter(o=>{if(!o.dorm&&o.ex==='rent'&&rng(S)<lendRisk(S,o)){const hk=o.hk||'queen',g=Math.round(price(S,o.u,'meat')*.5);S.gold+=g;S.full=S.full||{};S.full[hk]=Math.min(100,fullAt(S,hk)+FULLV[o.u.t]);dexAdd(S,o.u.id,'eaten');R.dead.push(o.u);R.notes.push(`${o.u.nm} — 대여 중 ${HEADS[hk].at}에서 먹혔다 · 보상금 +${g} G`);addLog(S,`${o.u.nm} — 대여 중 ${HEADS[hk].at}에서 먹혔다`,'r');return false}if(o.back>S.day)return true;if(!o.dorm&&o.ex==='teach'){const tu=teachUse(o),U=TEACHUSE[tu],q0=(o.p==null||o.d==null)?teachQuote(S,o.u,tu):null,p=o.p!=null?o.p:q0.p,buy=o.buy!=null?o.buy:q0.buy,d=o.d!=null?o.d:q0.d,comp=o.comp!=null?o.comp:q0.comp;
  if(d&&hash01(S.seed,o.u.u+7919,S.day)<d){S.gold+=comp;dexAdd(S,o.u.id,'lost');tagAdd(S,o.u,U.nm+' 대여 · 폐사');bump(S,'teachDead');R.dead.push(o.u);(R.comp=R.comp||[]).push({u:o.u,g:comp,use:tu});R.notes.push(`${o.u.nm} — ${U.nm} 대여 중 폐사 · 배상 +${comp} G`);addLog(S,`${o.u.nm} — ${U.nm} 대여 중 폐사 · 배상 +${comp} G`,'r');return false}
  if(p&&hash01(S.seed,o.u.u,S.day)<p){S.gold+=buy;gmv(S,'karma',TEACHBUY.karma,'협회 대여');dexAdd(S,o.u.id,'sold');tagAdd(S,o.u,U.nm+' 대여 · VVIP 매입');bump(S,'teachSold');(R.sold=R.sold||[]).push({u:o.u,g:buy,use:tu});R.notes.push(`${o.u.nm} — ${U.nm} 대여 중 VVIP 매입 · +${buy} G`);addLog(S,`${o.u.nm} — ${U.nm} 대여 중 VVIP 매입 · +${buy} G`);return false}
  if(U.milk&&o.u.dur-Math.round((o.wear||0)*((o.u.tr||[]).includes('튼튼')?.8:(o.u.tr||[]).includes('허약')?1.2:1))>0){ogOf(o.u);o.u.ogBirth=(o.u.ogBirth||0)+1;ogHit(o.u,'c_breedB');lacOn(S,o.u,'출산');(R.milk=R.milk||[]).push(o.u);R.notes.push(`${o.u.nm} — 목장에서 출산 · 젖이 돈다`)}}bodyOf(o.u);o.u.bd.f=Math.max(-o.u.bd.f-99,o.u.bd.f-.4);o.u.bd.stom=0;o.u.bd.dung=.2;if(!o.dorm)o.u.dur-=Math.round((o.wear||CFG.exits.rent.wear)*((o.u.tr||[]).includes('튼튼')?.8:(o.u.tr||[]).includes('허약')?1.2:1));if(o.u.dur<=0){R.dead.push(o.u);addLog(S,`${o.u.nm} 대여 중 소진`,'r')}else if(o.dorm){o.u.busy=0;S.dorm.push(o.u);R.back.push(o.u)}else if(o.u.pen){S.pen.push(o.u);R.back.push(o.u)}else if(S.jail.length<jailCap(S)){S.jail.push(o.u);R.back.push(o.u)}else{R.dead.push(o.u);R.notes.push(`${o.u.nm} — 귀환 · 감옥 가득 · 처분`);addLog(S,`${o.u.nm} — 귀환했지만 감옥이 가득 차 처분됐다`,'r')}return false});
 jobsDue(S,R.done);
 Object.keys(S.market).forEach(k=>{S.market[k]=Math.min(CFG.marketMax,S.market[k]+CFG.marketRecover)});
 if(S.day%5===0)gmv(S,'karma',-(1),null);if(S.day%3===0)gmv(S,'aggr',-(1),null);
 if(S.bulkOn)R.pen=penDay(S);R.in=intake(S,GD);if(S.bulkOn){R.bulk={o:(S.fly&&S.fly.d===R.day?S.fly.n:0),r1:0,r2:0,r3:0};for(const t in(R.in.bulk||{}))R.bulk[t]+=R.in.bulk[t];const gn=R.bulk.r1+R.bulk.r2+R.bulk.r3;addLog(S,`어제 기어든 소모품 ${R.bulk.o}마리${gn?` · 잡힌 범용 ${gn}마리`:''} — 가축 우리`);preqTick(S)}
 moonNight(S,R);S.moonD--;if(S.moonD<-2)S.moonD=27;if(S.moonD===0&&S.me.lv>=5)R.notes.push('보름이 떴다 — 사흘 동안 밤마다 상대를 대 줘야 한다');tvDay(S,R);envoyDay(S);tripDay(S);alertDay(S);fdefDay(S);outDaily(S,R);labDay(S,R);labHerdDay(S,R);ogDay(S,R);sickDay(S,R);bodyDay(S,R);vitalDay(S,R);milkDay(S,R);jcDay(S,R);brewRotTick(S,R);mindDay(S,R);ogRejDay(S,R);ogSatDay(S);fertSatDay(S);txDay(S,R);orgDay(S,R);dispDay(S,R);hostDay(S,R);feastDay(S,R);monthDay(S);ransomDay(S);arriveDay(S,GD);fiefDay(S);if(S.watch>0)S.watch--;
 if((S.day-1)%30===0){const nd=quotaNeed(S);if(S.quota.done<nd){S.raidD=Math.max(1,S.raidD-CFG.quotaLatePenalty);R.notes.push(`상납 ${S.quota.done}/${nd} — 모자랐다. 위 귀족이 거두러 온다 (습격 ${CFG.quotaLatePenalty}일 당겨짐)`)}else{R.notes.push(`상납 ${S.quota.done}/${nd} — 할당을 채웠다 · 마왕의 비호 (귀족 적의 −${TRIBHOST}) · 결투 허가`);hostAdd(S,-TRIBHOST);S.quota.streak=(S.quota.streak||0)+1;if(S.quota.streak%GRANTN===0){const n=20*(S.title+1);S.troops.orc=(S.troops.orc||0)+n;R.notes.push(`${GRANTN}달 연속 — 마왕의 하사: 오크 병사 ${n}`)}}S.quota.ok=S.quota.done>=nd?1:0;if(!S.quota.ok)S.quota.streak=0;S.quota.done=0}
 if(S.raidD>0&&S.stage===0)S.raidD--;(S.demons||[]).forEach(d=>{if(S.day%6===0&&d.nightD!==S.day)d.loy=Math.max(d.noble?40:0,d.loy-1)});
 if(S.raidD===0&&S.stage===0&&S.title<5&&!S.pending){S.pending=1;R.notes.push(`${CFG.foes[S.title][0]}이(가) 감옥으로 쳐들어왔다 — 편성하고 전장에 배치해 맞아 싸운다`)}
 if(S.gold<0){R.notes.push(`유지비를 못 냈다 (${S.gold}G) — 숙소 전원 내구 −10 · 호감 −5`);S.dorm.forEach(u=>{u.dur=Math.max(1,u.dur-10);u.aff=Math.max(0,u.aff-5)});S.gold=0}R.gold=S.gold-R.gold0;R.notes.forEach(n=>addLog(S,n,'r'));check(S);S.last=R;return R}

/* ── 依頼（既定：協会の依頼／ダンジョン＝施設長の依頼。レベルデザイン §5 を下敷き、中身は案）。主の依頼を全部果たすと次のシナリオ（先鋒将の襲来）が2日後に開く。果たさなくても刻限（raidD）で来る ── */
const QDEF=[{id:'q1',from:'던전 · 요리장',main:1,nm:t=>`히로인 ${2+t}마리를 요리로 보내거나 병영 먹이로 넣기`,need:t=>2+t,get:S=>(S.cnt.cook||0)+(S.cnt.fed||0),rw:'엑기스 2병',give:S=>{for(let i=0;i<2;i++)S.items.push({i:S.uid++,k:'ext',nm:'엑기스',st:'vit',gain:2,g:60,t:'o'})}},
 {id:'q2',from:'던전 · 벌레 여왕',main:1,nm:t=>`히로인 ${1+t}마리를 농장에 대여하기`,need:t=>1+t,get:S=>S.cnt.rent||0,rw:'500G',give:S=>{S.gold+=500}},
 {id:'q3',from:'던전 · 간수 부관',main:1,nm:t=>`숙소 히로인 ${3+t}마리를 순종(복종 50)까지 조련하기`,need:t=>3+t,get:S=>S.dorm.filter(u=>u.obe>=50).length,rw:'술 2병',give:S=>{for(let i=0;i<2;i++)S.items.push({i:S.uid++,k:'liq',nm:'술',g:60})}},
 {id:'q4',from:'협회',main:0,nm:t=>`히로인 ${3+t}마리를 고기로 판매하기`,need:t=>3+t,get:S=>S.cnt.meat||0,rw:'800G',give:S=>{S.gold+=800}},
 {id:'q5',from:'던전 · 병영',main:0,nm:t=>`부대 하나를 먹여서 단련 +5% 달성하기`,need:t=>5,get:S=>Math.floor(Math.max(0,...Object.values(S.vet||{}))),rw:'고블린 +50',give:S=>{S.troops.gob=(S.troops.gob||0)+50}}];
function quests(S){S.cnt=S.cnt||{};if(!S.quests||S.quests.t!==S.title)S.quests={t:S.title,done:{},opened:0};return QDEF.map(q=>({id:q.id,from:q.from,main:q.main,nm:q.nm(S.title),need:q.need(S.title),have:Math.min(q.need(S.title),q.get(S)),rw:q.rw,done:!!S.quests.done[q.id]}))}
function questCheck(S,ev){const Q=quests(S);QDEF.forEach((q,i)=>{if(!S.quests.done[q.id]&&Q[i].have>=Q[i].need){S.quests.done[q.id]=1;q.give(S);const t=`의뢰 완료 (${q.from}) — ${q.rw}`;addLog(S,t);ev&&ev.push(t)}});
 if(!S.quests.opened&&S.stage===0&&S.title<5&&QDEF.filter(q=>q.main).every(q=>S.quests.done[q.id])){S.quests.opened=1;if(S.raidD>2)S.raidD=2;const t=`주 의뢰를 다 마쳤다 — ${CFG.foes[S.title][0]}이(가) 움직인다 (이틀 뒤)`;addLog(S,t,'r');ev&&ev.push(t)}}
/* ── 2段目：育成 ── */
const TRAIN={str:{nm:'근력',g:'A',st:'str'},vit:{nm:'체력',g:'A',st:'vit'},agi:{nm:'민첩',g:'A',st:'agi'},mag:{nm:'마력',g:'A',st:'mag',stone:1,slow:.6},
 mouth:{nm:'입',g:'B',pt:'mouth'},breast:{nm:'가슴',g:'B',pt:'breast'},vag:{nm:'질',g:'B',pt:'vag'},anal:{nm:'항문',g:'B',pt:'anal'}};
const dormU=(S,uid)=>S.dorm.find(u=>u.u===uid);
/* 訓練費＝肉価格×1%×(1＋訓練値/10)（設定_育成） */
function trainCost(u,k){const T=TRAIN[k],v=T.st?u.st[T.st]:u.part[T.pt];return Math.max(1,Math.round(value(u)*.005*(1+v/50)*((CFG.trainMul||{})[u.t]||1)))}
/* 拡張（確）：膣・肛門の上限100→150、費用＝値×4% */
function extend(S,uid,pt){const u=dormU(S,uid);if(!u||!['vag','anal'].includes(pt))return{ok:0};if((u.ext||{})[pt])return{ok:0,msg:'이미 확장했습니다'};if(u.part[pt]<100)return{ok:0,msg:'개발 100부터'};const c=Math.max(1,Math.round(value(u)*.04));if(S.gold<c)return{ok:0,msg:`자금이 부족합니다 (필요: ${c} G)`};S.gold-=c;u.ext=u.ext||{};u.ext[pt]=1;u.dur=Math.max(1,u.dur-5);addLog(S,`${u.nm} ${pt==='vag'?'질':'항문'} 확장 — 상한 150`);return{ok:1,nm:u.nm,id:u.id}}
function trainPrev(u,k){const T=TRAIN[k];if(T.st){const v=u.st[T.st];return{gain:Math.max(0,Math.round(3.5*(1-v/CFG.cap[u.t])*(T.slow||1))),cap:CFG.cap[u.t],wear:0,durUp:T.st==='vit'?5:T.st==='str'?2:0,stone:T.stone?1:0}}const v=u.part[T.pt];return{gain:Math.max(2,Math.round(9*(1-v/110)*((T.pt==='breast'&&(u.tr||[]).includes('거유'))?1.25:1))),wear:0,cost:0,shame:-3}}
/* 12/18 流れの中心＝戦闘：この訓練で次の작위전の별동대がどれだけ伸びるか（編成していなければ「編成したら」） */
function trainWar(S,u,k){const T=TRAIN[k];if(!T||!T.st||!u)return null;const p=trainPrev(u,k),v=JSON.parse(JSON.stringify(u));v.st[T.st]+=p.gain;const cl=x=>Math.max(.4,Math.min(3,x)),a=cl(heroPw(u)),b=cl(heroPw(v)),D=deckOf(S),inD=['f','b','r'].some(r=>D[r].includes(u.u)),O=warOdds(S),dw=O.o.dw+(inD?b-a:b),pc=(b-a)/Math.max(.1,O.o.dw+(inD?0:a))*100;return{d:Math.round((b-a)*100)/100,pc:pc<1?Math.round(pc*10)/10:Math.round(pc),inD,band:inD?oddsBand(dw/Math.max(.1,O.f.dw)):O.bandD,now:O.bandD,dep:inD?0:Math.round(a/Math.max(.1,O.o.dw)*100)}}
function act(S,u){if(S.over)return'게임이 이미 끝났습니다';if(!u)return'없음';if((u.busyT||0)>now(S))return`다른 일을 하는 중입니다 (${left(S,u.busyT)} 남음)`;return''}
function train(S,uid,k){const u=dormU(S,uid),e=act(S,u);if(e)return{ok:0,msg:e};if(k==='str'||k==='vit'){bodyOf(u);u.bd.f+=.15}const T=TRAIN[k],p=trainPrev(u,k),tc=trainCost(u,k);if(S.gold<tc)return{ok:0,msg:`훈련비가 부족합니다 (필요: ${tc} G)`};if(T.stone&&stoneN(S)<1)return{ok:0,msg:'마석이 없습니다. 거래 화면에서 구매할 수 있습니다'};
 if(T.stone)stoneAdd(S,-1);u.trainN=(u.trainN||0)+1;u.busyT=now(S)+DUR.train;bump(S,'train');if(p.durUp){u.durMax=Math.min(200,u.durMax+p.durUp);u.dur=Math.min(u.durMax,u.dur+p.durUp)}if(T.pt==='vag'&&u.tr)u.tr=u.tr.filter(t=>t!=='처녀');if(T.st&&p.gain<=0)return{ok:0,msg:'이 등급의 훈련 상한에 도달했습니다'};S.gold-=tc;if(k==='str'){u.trn=(u.trn||0)+1;if(u.trn>=10&&!u.tr.includes('단련된 몸'))u.tr.push('단련된 몸')}if(T.st)u.st[T.st]=Math.min(p.cap,u.st[T.st]+p.gain);else{u.part[T.pt]=Math.min((u.ext||{})[T.pt]?150:100,u.part[T.pt]+p.gain);u.shame=Math.max(0,u.shame-3)}addLog(S,`${u.nm} ${T.nm} ${T.st?'훈련':'개발'} +${p.gain}`);return{ok:1,...p}}
/* 調教＝場面（ノベル）で進め、終わりに値を当てる。種類は既定の9種（設定_育成とステータス §1-4b B）。
   選び方3つ：0=人として扱う寄り 1=物として扱う 2=魔物・恐怖に任せる。d=[服従,羞恥,恐怖,憎しみ,好感,知能] */
const COEF={o:1,r1:1.5,r2:1.5,r3:1.5,b:2,g:3};
/* 調教の科目は台帳 data/acts.js（12/18）。足す時はそちらに 1 行 */
const ACTS=(typeof window!=='undefined'&&window.ACTS)||require('./data/acts.js');
const COND=ACTS.cond;
const TRAITS=(typeof window!=='undefined'&&window.TRAITS)||require('./data/traits.js');
const TRN=k=>TRAITS.filter(t=>t.kind===k&&t.born).map(t=>t.id);
/* 気質ごとの返し（選び方 0/1/2） */
const REACT={순종:['"…네. 해 볼게요." 시키는 대로 하고는, 칭찬을 기다리는 눈으로 올려다본다.','"네." 망설임 없이 따른다. 손끝만 조금 떨린다.','"네, 네…!" 울면서도 한 번도 거스르지 않는다.'],
 반항:['"…왜 이런 걸." 한참 노려보다가, 끝내 고개를 돌린 채 따른다.','"웃기지 마." 버티다 버티다, 입술을 깨물고 따른다.','"…죽여 버릴 거야." 목소리가 갈라진다. 그래도 끝에는 따랐다.'],
 울보:['"흑… 고, 고맙습니다…" 울면서 따른다.','"잘못했어요, 잘못했어요…" 무엇을 잘못했는지도 모르고 빈다.','소리도 못 내고 운다. 다리에 힘이 풀려 주저앉는다.'],
 꿋꿋:['"…알겠습니다." 표정을 바꾸지 않는다. 손등에 힘줄이 선다.','"그걸로 끝입니까." 고개를 든 채 따른다.','이를 악문다. 끝까지 소리를 내지 않았다.'],
 무지:['"응! 이렇게?" 무슨 일인지 모르는 얼굴로 웃는다.','"에… 또 해?" 고개를 갸웃하고는 따라 한다.','"아파… 왜 화났어?" 영문을 모르고 운다.'],
 총명:['"…친절하시네요. 이유가 있겠죠." 따르면서도 방 안을 살핀다.','"규칙은 알겠습니다." 빠르게 익힌다. 눈은 문 쪽을 본다.','"…기억해 두겠습니다." 조용히 따른다.']};
const STAGE=[[20,'복종','"…싫어." 그렇게 말하던 입이, 오늘은 "…알겠습니다" 라고 했다.'],[50,'순종','부르기 전에 스스로 와서 꿇는다. "네."'],[80,'절대','명령을 기다리는 얼굴이다. "다음은, 무엇을."']];
/* ネームドの宿舎ノベル（物語_全ヒロイン の②〜⑤）。依存付けで好感が 20/40/60/80 を越えた時に出る */
const NOVEL={sakura:['숙소에서도 손을 앞으로 내밀고 묶이기를 기다린다. 줄을 풀어 주자, 어쩔 줄 몰라 운다.','"명령해 주세요. 명령이 없으면, 무서워요."','간수장의 발치에서 자는 것이 일과가 되었다.','"간수장님의 명령이라면, 마왕 앞에도 갈 수 있어요."'],
 sena:['숙소에 차려 준 식사에 손을 대지 않는다. 다음 날 아침, 그릇이 몰래 비워져 있다.','감옥에서 히나가 우는 소리를 듣고 처음으로 고개를 숙인다. "…저 애도, 여기 넣어 줄 수 없어?"','간수장에게만 머리를 빗게 한다.','"착각하지 마. 당신 것이 된 게 아니야. …당신밖에, 없을 뿐이야."'],
 hina:['숙소 침대에서 뛰며 "푹신푹신!"','간수장이 글자를 가르친다. 제 이름만 쓸 수 있게 되자 울면서 기뻐한다.','"간수장님 이름도 쓸 수 있게 됐어!" 종이를 들고 온다.','"잘 모르겠지만, 간수장님이랑 같이면 돼."'],
 nana:['숙소의 인형을 안고 놓지 않는다.','"간수장님, 나나, 쓸모 있어?"','간수장의 무릎에 멋대로 앉는다.','"나나, 이제 정령 없어도 돼. 간수장님이 있으니까."'],
 shizuku:['숙소에서 간수장이 다가올 때마다 사과한다.','간수장이 머리를 감겨 준다. 처음으로 사과하지 않고 말한다. "…고맙, 습니다."','머리를 간수장에게만 만지게 한다.','"죄송하다고 말하지 않아도 되는 곳은, 여기뿐이에요."']};
const temper=u=>(u.tr||[]).find(t=>REACT[t])||'순종';
const has=(u,t)=>(u.tr||[]).includes(t);
function condBlock(S,u,k){const c=COND[k];if(u.empty)return'인격을 지운 히로인에게는 효과가 없습니다';if(c.cost&&S.gold<c.cost)return`약값이 부족합니다 (필요: ${c.cost} G)`;return(c.need&&c.need(u,S))||''}
function condCost(S,u,k){return COND[k].cost||Math.max(1,Math.round(value(u)*(CFG.condK||.004)*(1-sk(S,'tame')*.1)*(1-.1*rbL(S,'ccost'))))}
/* 選び方 ci での最終の増減 [服従,羞恥,恐怖,憎しみ,好感,知能] */
function condCalc(S,u,k,ci){const c=COND[k],ch=c.ch[ci],d=ch.d.slice();if(ch.base)d[0]+=Math.round(20*ch.base/COEF[u.t]);
 const t=temper(u);if(d[0]>0){d[0]=Math.round(d[0]*(t==='순종'?1.3:t==='반항'?.7:1)*(has(u,'엄살')?1.3:1)*(u.int<40?1.3:1)*(1+.1*rbL(S,'obe')));if(u.obe>=80)d[0]=Math.ceil(d[0]/2)}
 if(d[2]>0)d[2]=Math.round(d[2]*(t==='울보'?1.5:t==='꿋꿋'?.5:1));if(d[3]>0&&t==='무지')d[3]=Math.round(d[3]/2);if(d[5]>0)d[5]=Math.round(d[5]*(t==='총명'?1.5:t==='무지'?.5:1));
 if(d[4]>0){d[4]=Math.round(d[4]*(u.hate>=40?1.5:1)*(1+u.fear/200));if(u.fear>60||u.noname)d[4]=Math.ceil(d[4]/2)}return d}
/* 12/18 案：押す前の結果。cond と同じ計算（夜×1.2・조련약×1.5）を、何も変えずに返す */
function condPrev(S,u,k,ci){const c=COND[k],ch=c&&c.ch[ci];if(!ch||ch.cancel||ch.erase)return null;const d=condCalc(S,u,k,ci);if(d[0]>0){if(isNight(S))d[0]=Math.round(d[0]*1.2);if(S.condBuff>0)d[0]=Math.round(d[0]*1.5)}return d}
function cond(S,uid,k,ci){const u=dormU(S,uid),e=act(S,u)||condBlock(S,u,k);if(e)return{ok:0,msg:e};const c=COND[k],ch=c.ch[ci];if(ch.cancel)return{ok:1,cancel:1};bodyOf(u);u.bd.f-=.05;u.bd.stom*=.5;
 const cl=v=>Math.max(0,Math.min(100,v)),b={obe:u.obe,shame:u.shame,fear:u.fear,hate:u.hate,aff:u.aff,int:u.int},cost=condCost(S,u,k);S.gold-=cost;u.busyT=now(S)+Math.round(DUR.cond*(1-.15*rbL(S,'cdur')));bump(S,'cond');owUse(S,u);const R={ok:1,before:b,cost,notes:[],k,ci};
 if(ch.erase){u.obe=100;u.int=9;u.aff=0;u.empty=1;u.entry=0;R.notes.push('텅 빈 아이가 되었다 — 싸우지 못하고, 말하지 않는다. 되돌릴 수 없다.')}
 else{const d=condCalc(S,u,k,ci);if(isNight(S)&&d[0]>0){d[0]=Math.round(d[0]*1.2);R.notes.push('밤 — 복종 효과 ×1.2')}if(S.condBuff>0&&d[0]>0){d[0]=Math.round(d[0]*1.5);S.condBuff--;R.notes.push(`조련약 — 복종 효과 1.5배 (남은 ${S.condBuff}번)`)}u.obe=cl(u.obe+d[0]);u.shame=cl(u.shame+d[1]);u.fear=cl(u.fear+d[2]);u.hate=cl(u.hate+d[3]);u.aff=cl(u.aff+d[4]);u.int=cl(u.int+d[5]);
  if(c.victim){const v=[...S.pen,...S.jail].sort((a,b)=>value(a)-value(b))[0];take(S,v.u);R.notes.push(`본보기로 ${v.nm}을(를) 썼다`)}
  if(ch.pt)for(const p in ch.pt){u.part[p]=Math.min((u.ext||{})[p]?150:100,u.part[p]+ch.pt[p])}if(ch.breed){u.breed=u.breed||{};u.breed[ch.breed]=(u.breed[ch.breed]||0)+1;R.notes.push(`교배 훈련 — ${ch.tone} ${u.breed[ch.breed]}번째`)}if(ch.n){u.lesson=u.lesson||{};u.lesson[ch.n]=(u.lesson[ch.n]||0)+1+(ch.n2||0);R.notes.push(`${c.nm} ${u.lesson[ch.n]}번째`)}if(ch.dur){u.dur=Math.max(1,u.dur-ch.dur);R.notes.push(`내구 −${ch.dur}`)}if(c.flag)u[c.flag]=S.day;if(ch.loyal){u.loyal=1;u.obe=100;R.notes.push('달아나지 않았다. 목줄을 제 손으로 다시 채운다 — 특성 「충견」')}
  if(k==='shame'&&has(u,'꿋꿋')&&u.shame<30){u.tr=u.tr.filter(t=>t!=='꿋꿋');R.notes.push('특성 「꿋꿋」이 사라졌다')}
  if(k==='name'&&has(u,'유명인')){R.notes.push('「유명인」 값이 옅어졌다 (경매 −20%)');u.faded=1}}
 STAGE.forEach(([th,nm,line])=>{if(b.obe<th&&u.obe>=th)R.stage={nm,line}});
 if(k==='depend'&&NOVEL[u.id]){const i=[20,40,60,80].findIndex(th=>b.aff<th&&u.aff>=th);if(i>=0)R.novel=NOVEL[u.id][i]}
 if(u.fear>60)R.notes.push('공포 60 초과 — 전투에서 사기가 떨어지고 호감이 절반만 오릅니다');if(u.hate>=40&&b.hate<40)R.notes.push('협회 증오 40 이상 — 협회 접대에 보내면 사고가 납니다. 대신 호감은 1.5배로 오릅니다');
 R.after={obe:u.obe,shame:u.shame,fear:u.fear,hate:u.hate,aff:u.aff,int:u.int};addLog(S,`${u.nm} 조련 「${c.nm}」 — ${ch.t}`);R.fin=finGrant(S,u);return R}
function condLine(u,k,ci){return REACT[temper(u)][Math.min(2,ci)]}
function talk(S,uid){return cond(S,uid,'depend',1)}
/* 特性（企画_特性.md）。生まれつき：体1・体質0〜1・気質1＋経歴 */
const FIX={sakura:['순종'],sena:['반항','꿋꿋'],hina:['무지','거유'],nana:['소형'],shizuku:['울보'],koharu:['엄살'],rin:['꿋꿋']};
function bornTraits(S,h,t){const pick=a=>a[ri(S,0,a.length-1)],tr=[];if(FIX[h.id])tr.push(...FIX[h.id]);
 if(!tr.some(x=>TRN('body').includes(x)))tr.push(pick(TRN('body')));
 if(rng(S)<.45)tr.push(pick(TRN('con')));if(!tr.some(x=>REACT[x]))tr.push(pick(Object.keys(REACT)));
 if(rng(S)<.5)tr.push('처녀');if(t==='b'||t==='g')tr.push('유명인');return[...new Set(tr)]}
function traits(u){const a=[...(u.tr||[])];TRAITS.forEach(t=>{if(t.when&&t.when(u)&&!a.includes(t.id))a.push(t.id)});Object.keys(u.fins||{}).forEach(k=>{const f=ACTS.finish[k];if(f&&f.tr&&!a.includes(f.tr))a.push(f.tr)});return a}
const trFx=id=>{const t=TRAITS.find(x=>x.id===id);return t?t.fx:''};
function topStat(u){return Object.entries(u.st).sort((a,b)=>b[1]-a[1])[0]}
const SNM={str:'근력',vit:'체력',mag:'마력',agi:'민첩',spi:'정신'};
/* 食べさせる物は必ず加工してから：料理（厨房3日・伸びが大きい・気づかれ得る）／エキス（精製所2日・伸びは7割・気づかれない） */
function makeItem(S,j){const u=j.u,[k,v]=topStat(u),hi=CFG.tier[u.t].base>=900?1.5:1,dish=j.ex==='cook';
 return{i:S.uid++,k:dish?'dish':'ext',nm:`${u.nm} ${dish?'요리':'엑기스'}`,from:u.nm,t:u.t,st:k,gain:Math.max(1,Math.round(v*.08*hi*(dish?1:.7))),g:j.g}}
function item(S,id){return S.items.find(x=>x.i===id)}
function dropItem(S,id){const i=S.items.findIndex(x=>x.i===id);return i<0?null:S.items.splice(i,1)[0]}
function sellItem(S,id){const it=dropItem(S,id);if(!it)return{ok:0};S.gold+=it.g;addLog(S,`${it.nm} 판매 +${it.g}G`);return{ok:1,g:it.g}}
function buyStone(S){if(S.gold<CFG.stonePrice)return{ok:0,msg:'자금이 부족합니다'};S.gold-=CFG.stonePrice;stoneAdd(S,1);return{ok:1}}
function feed(S,dUid,id,tell){const d=dormU(S,dUid),it=item(S,id);if(!d||!it||!it.st)return{ok:0,msg:'없음'};if(d.fed===S.day)return{ok:0,msg:'오늘은 이미 먹였습니다'};dropItem(S,id);d.fed=S.day;bodyOf(d);d.bd.stom+=it.k==='dish'?.4:.1;if(it.k==='dish')d.bd.f+=.2;d.st[it.st]=Math.min(120,d.st[it.st]+it.gain);
 let a=0,note='';if(it.k==='dish'){if(tell){a=d.obe>=70?-1:-6;d.obe=Math.min(100,d.obe+3);d.acc=Math.min(100,(d.acc||0)+8);note=' · 무엇인지 알렸다'}else if(rng(S)<.1){a=-10;d.fear=Math.min(100,d.fear+10);note=' · 눈치챘다'}d.aff=Math.max(0,d.aff+a)}
 addLog(S,`${d.nm}에게 ${it.nm}을(를) 먹였다 · ${SNM[it.st]} +${it.gain}${note}${a?' (호감 '+a+')':''}`);return{ok:1,k:it.st,gain:it.gain,a}}
function power(u){const s=u.st;return Math.round((s.str+s.vit+s.mag+s.agi+s.spi+gearOf(u))*(1+(u.obe>=80?.25:u.obe>=50?.1:0)+u.aff/100+Math.min(.15,u.eve||0))*ogFit(u)*(u.empty||u.broken||u.limbless?0:1)*(u.fear>60?.8:1))}
/* 高級貸し出し＝魔族の宴か協会の接待。オレンジは受け取ってもらえない */
const LEND={banquet:{nm:'마족 연회',mult:1,note:'귀족 적의가 낮아지고 습격이 하루 늦춰집니다 (한 달에 5번까지)'},assoc:{nm:'협회 접대',mult:1.3,note:'협회 관계 +1, 카르마 +0.5. 협회 증오가 40 이상이면 사고가 납니다'},
 /* 12/18 ジャンル textbook（교보재・協会側）の出口。12/22 ユーザー「그 VVIP 아들성교육 수업일건데?」→ 協会教育院の VVIP の息子（白い制服の若い貴族の男たち・開発の絵の指定どおり）の性教育の授業の教材（前の「헌터 양성소の解剖・実習」は間違い） */
 tbook:{nm:'협회 교보재',mult:1.15,note:'협회 교육원의 VVIP 자제 성교육 수업에 교재로 빌려준다. 복종 50 이상 · 협회 관계 +1 · 수치 −8'}};
function lendPrice(S,u,w){return Math.round(lendPrice0(S,u,w)*(1+.1*rbL(S,'lend')))}
function lendPrice0(S,u,w){const pt=(u.part.mouth+u.part.breast+u.part.vag+u.part.anal)/4;return Math.round(value(u)*.3*(1+pt/50)*(1+(100-u.shame)/300)*(1+S.market.rent/100)*LEND[w||'banquet'].mult*(has(u,'처녀')?1.2:1)*(has(u,'거유')?1.1:1)*(traits(u).some(t=>t.startsWith('명기'))?1.5:1)*(u.int>=70?1:.7)*owM(u))}
function lend(S,uid,w){w=w||'banquet';if((w==='assoc'||w==='tbook')&&!aOpen(S,'lendAssoc'))return aMsg(S,'lendAssoc');if(w==='tbook'&&(dormU(S,uid)||{}).obe<50)return{ok:0,msg:'복종 50(순종) 이상이어야 교재로 얌전히 누워 있는다'};const i=S.dorm.findIndex(u=>u.u===uid);if(i<0)return{ok:0};const u=S.dorm[i];if(u.t==='o')return{ok:0,msg:'주황 등급은 연회와 접대에 보낼 수 없습니다'};if((u.busyT||0)>now(S))return{ok:0,msg:`다른 일을 하는 중입니다 (${left(S,u.busyT)} 남음)`};if(u.dur<=30)return{ok:0,msg:'내구가 부족합니다. 체력 훈련으로 올릴 수 있습니다'};
 let g=lendPrice(S,u,w),bad=0;owUse(S,u);u.lentN=(u.lentN||0)+1;S.dorm.splice(i,1);u.aff=Math.max(0,u.aff-4);u.used=1;if(u.tr)u.tr=u.tr.filter(t=>t!=='처녀');u.dur=Math.max(1,u.dur-Math.round(25*(1-Math.max(u.part.mouth,u.part.breast,u.part.vag,u.part.anal)/200)*(has(u,'튼튼')?.8:has(u,'허약')?1.2:1)));S.market.rent=Math.max(CFG.marketMin,S.market.rent-2);
 if(w==='assoc'){const acc=ACC[u.truth||0];if(u.hate>=40||(acc&&rng(S)<acc)){bad=1;gmv(S,'karma',(1),'대여');g=0;S.rel=Math.max(0,S.rel-5);addLog(S,`${u.nm} 협회 접대에서 사고 — 관계 −5`,'r')}else{S.rel=Math.min(100,S.rel+1+sk(S,'tie'));gmv(S,'karma',(.5),'대여')}u.truth=Math.min(3,(u.truth||0)+1)}
 else if(w==='tbook'){S.rel=Math.min(100,S.rel+1);u.shame=Math.max(0,u.shame-8);gmv(S,'karma',(.3),'대여')}
 else{const m=Math.floor((S.day-1)/30);if(S.bqM!==m){S.bqM=m;S.bqN=0}if(S.bqN<5){S.bqN++;S.raidD++}hostAdd(S,-2)}
 S.gold+=g;S.out.push({u,back:S.day+1,dorm:1});if(!bad)addLog(S,`${u.nm} ${LEND[w].nm} +${g}G`);check(S);return{ok:1,g,bad}}

/* ── 4段目：兵・編成・戦場の配置・カード戦 ── */
const TROOP={gob:{nm:'고블린 보병',ty:'보병',p:1,g:4},orc:{nm:'오크 중보병',ty:'중보병',p:2,g:9},dog:{nm:'헬하운드',ty:'짐승',p:2,g:0},bug:{nm:'벌레 떼',ty:'벌레',p:.5,g:2},hrs:{nm:'마물 말',ty:'기병',p:3,g:14},trl:{nm:'트롤',ty:'거수',p:5,g:24},
 hpy:{nm:'하피',ty:'비행',p:2.5,g:18},nga:{nm:'나가',ty:'뱀',p:4,g:22},
 liz:{nm:'리자드맨',ty:'창수',p:2.8,g:12},min:{nm:'미노타우로스',ty:'돌격',p:8.8,g:40},wlf:{nm:'늑대인간',ty:'늑대',p:5,g:0,lv:1},
 gun:{nm:'고블린 총병',ty:'총병',p:2.5,g:16,modern:1},can:{nm:'오크 포병',ty:'포병',p:6,g:40,modern:1}};
const AFF={창수:{기병:1.5,창병:1,사수:.6},돌격:{창병:.6,사수:1.5,기병:1},늑대:{사수:1.5,기병:1.5,창병:.6},비행:{사수:.6,창병:1.5,기병:1.5},뱀:{기병:1.5,사수:.6},보병:{사수:1.5,기병:.6},중보병:{창병:1.5,사수:.6},거수:{창병:.6,기병:1.5},벌레:{사수:1.5,거수:.6},짐승:{기병:1.5,창병:.6},기병:{사수:1.5,창병:.6},총병:{기병:1.5,창병:1.5,사수:1},포병:{창병:1.5,사수:1.5,기병:.6}};
const fill=(o,t,x0,x1,y0,y1)=>{for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)o[x+','+y]=t;return o};
const MAPS={
 jail:{nm:'감옥 구역',kind:'방어',hint:'던전 지도의 B1 그대로. 들어오는 길은 지상 계단(북)과 시설 통로(남) 둘',
  ter:(()=>{const o={};fill(o,'감옥',0,2,0,1);fill(o,'훈련실',4,5,0,0);fill(o,'벽',3,3,0,0);fill(o,'벽',0,5,2,2);fill(o,'문',3,3,2,2);fill(o,'숙소',0,2,3,4);fill(o,'조련실',4,5,5,5);fill(o,'간수실',0,1,5,5);fill(o,'문',6,6,1,1);fill(o,'문',6,6,4,4);fill(o,'벽',6,6,0,0);fill(o,'벽',6,6,2,3);fill(o,'벽',6,6,5,5);fill(o,'계단',9,9,0,1);fill(o,'통로',9,9,4,5);return o})(),
  zoneX:6,block:['벽'],bonus:{문:1.5,훈련실:1.1,간수실:1.25},lanes:['북쪽 — 감옥 · 훈련실','남쪽 — 숙소 · 조련실 · 간수실'],lose:['감옥의 히로인을 빼앗깁니다','숙소의 히로인을 빼앗깁니다'],
  en:[[8,1,'창병',700,1.2],[9,0,'사수',300,1.5],[8,4,'기병',400,2.4]],boss:[9,5],legend:'문: 지키는 쪽 전력 ×1.5 / 간수실: ×1.25 / 벽: 지나갈 수 없음'},
 web:{nm:'실의 성',kind:'공격',hint:'거미줄이 길을 덮고 있습니다. 거미줄 위에서는 기병과 짐승의 전력이 떨어집니다',
  ter:(()=>{const o={};fill(o,'벽',4,4,2,3);fill(o,'거미줄',4,6,0,1);fill(o,'거미줄',5,6,4,5);fill(o,'고지',1,2,5,5);fill(o,'본진',9,9,2,3);return o})(),
  zoneX:3,block:['벽'],bonus:{고지:1.25,거미줄:.7},lanes:['위쪽 길 (거미줄)','아래쪽 길 (거미줄)'],lose:['—','—'],
  en:[[6,0,'사수',500,1.5],[7,1,'창병',800,1.2],[6,4,'창병',700,1.2],[7,5,'기병',300,2.4]],boss:[9,2],legend:'거미줄 = ×0.7 / 고지 = ×1.25'},
 stone:{nm:'돌의 정원',kind:'공격',hint:'적 본진과 일직선인 칸에 서면 석화됩니다. 석상 뒤에 배치하면 막을 수 있습니다',
  ter:(()=>{const o={};fill(o,'석상',3,3,1,1);fill(o,'석상',3,3,4,4);fill(o,'석상',2,2,2,3);fill(o,'시선',0,1,2,3);fill(o,'숲',0,1,0,0);fill(o,'본진',9,9,2,3);return o})(),
  zoneX:3,block:[],bonus:{석상:1.3,시선:.6,숲:1.25},lanes:['위쪽 뜰','아래쪽 뜰'],lose:['—','—'],
  en:[[6,1,'창병',1000,1.2],[7,0,'사수',600,1.5],[6,4,'기병',600,2.4],[7,5,'사수',500,1.5]],boss:[9,2],legend:'석상 뒤 = ×1.3 / 시선이 닿는 줄 = ×0.6'},
 night:{nm:'밤의 성',kind:'공격',hint:'길이 세 갈래입니다. 벌의 탑을 먼저 무너뜨리지 않으면 적이 계속 늘어납니다',
  ter:(()=>{const o={};fill(o,'해자',4,4,0,5);fill(o,'다리',4,4,0,0);fill(o,'다리',4,4,2,3);fill(o,'다리',4,4,5,5);fill(o,'탑',2,2,0,0);fill(o,'탑',2,2,5,5);fill(o,'본진',9,9,2,3);return o})(),
  zoneX:3,block:['해자'],bonus:{탑:1.3,다리:.85},lanes:['위쪽 다리 · 벌의 탑','아래쪽 다리'],lose:['—','—'],
  en:[[6,0,'사수',900,1.5],[6,2,'기병',700,2.4],[7,3,'창병',1100,1.2],[6,5,'사수',700,1.5]],boss:[9,2],legend:'탑: ×1.3 / 다리 위: ×0.85 / 해자는 다리로만 건널 수 있음'},
 crater:{nm:'용의 화구',kind:'공격',hint:'용암 때문에 길이 좁습니다. 바위 턱에 배치하면 유리합니다',
  ter:(()=>{const o={};fill(o,'용암',3,5,2,3);fill(o,'용암',6,6,0,0);fill(o,'바위 턱',1,2,0,1);fill(o,'바위 턱',1,2,4,5);fill(o,'잿길',3,3,0,1);fill(o,'잿길',3,3,4,5);fill(o,'본진',9,9,2,3);return o})(),
  zoneX:3,block:['용암'],bonus:{'바위 턱':1.25,잿길:.8},lanes:['위쪽 잿길','아래쪽 잿길'],lose:['—','—'],
  en:[[6,1,'기병',900,2.4],[7,0,'사수',800,1.5],[6,4,'창병',1400,1.2],[7,5,'기병',700,2.4]],boss:[9,2],legend:'바위 턱: ×1.25 / 잿길: ×0.8 / 용암: 지나갈 수 없음'},
 fief:{nm:'영지 어귀',kind:'공격',hint:'강이 가로막고 있다. 건널 곳은 다리와 여울 둘뿐',
  ter:(()=>{const o={};fill(o,'강',4,5,0,5);fill(o,'다리',4,5,1,1);fill(o,'여울',4,5,4,4);fill(o,'고지',1,2,0,0);fill(o,'숲',2,2,4,5);fill(o,'본진',9,9,2,3);return o})(),
  zoneX:3,block:['강'],bonus:{숲:1.25,고지:1.25,여울:.7},lanes:['위쪽 길 (다리)','아래쪽 길 (여울)'],lose:['—','—'],
  en:[[6,1,'창병',900,1.2],[7,1,'사수',400,1.5],[6,4,'기병',500,2.4],[7,3,'창병',500,1.2]],boss:[9,2],legend:'숲 · 고지: 전력 ×1.25 / 여울: ×0.7 / 강은 다리와 여울로만 건널 수 있음'}};
const ENM={창병:'창병',사수:'석궁',기병:'기병'};
function warInfo(S){const def=S.stage===0,t=Math.min(S.title,4),foe=CFG.foes[t][def?0:1],sc=(1+t*.9)*(def?.45*(1-fortCut(S)):1)*DF(S).foe/(1+.06*rbL(S,'pow'))*(RB_ON?1:1+.2*(S.ng||0));/* 환생 は周回で強くしない／回차（今）は +20% */return{def,map:def?'jail':['web','fief','stone','night','crater'][t],foe,scale:sc}}
function enemies(S){const w=warInfo(S),M=MAPS[w.map];return M.en.map(([x,y,ty,n,p])=>({x,y,ty,nm:ENM[ty],n:Math.round(n*w.scale),p}))}
function canPlace(S,x,y){const M=MAPS[warInfo(S).map],t=M.ter[x+','+y];return x<=M.zoneX&&!M.block.includes(t)}
function place(S,k,x,y){const pl=S.place=S.place||{};if(k!=='sq'&&!(S.troops[k]>0))return{ok:0,msg:'해당 병력이 없습니다'};if(!canPlace(S,x,y))return{ok:0,msg:'그 칸에는 배치할 수 없습니다'};if(pl[k]&&pl[k][0]===x&&pl[k][1]===y)delete pl[k];else pl[k]=[x,y];return{ok:1}}
function lanes(S){const w=warInfo(S),M=MAPS[w.map],pl=S.place||{},en=enemies(S),half=y=>y<=2?0:1,cm=1+commander(S)/200,out=[];
 for(const h of[0,1]){const E=en.filter(e=>half(e.y)===h);let ev=E.reduce((a,e)=>a+e.n*e.p,0),mv=0;
  Object.keys(TROOP).forEach(k=>{if(!pl[k]||!(S.troops[k]>0)||half(pl[k][1])!==h)return;const T=TROOP[k];let m=S.troops[k]*T.p*tqOf(S,k),best=1;E.forEach(e=>{const a=(AFF[T.ty]||{})[e.ty];if(a&&a!==1)best=best===1?a:Math.max(best,a)});const b=M.bonus[M.ter[pl[k].join(',')]];if(b)m*=b;mv+=m*best*cm*(1+vetOf(S,k)/100)*(1+heroPct(S,k)/100)*(1+foodBonus(S,k)/100)*(liqOf(S)[k]?1.1:1)*(carryOf(S).shield&&(S.troops.orc>0||S.troops.trl>0)?1.15:1)});
  if(w.def){mv+=allyPower(S)/2;mv*=1+sk(S,'tact')*.05;if(seatOn(S,'staff'))ev*=.9}const r=ev?mv/ev:9;out.push({mine:Math.round(mv),enemy:Math.round(ev),r,v:r>=1.5?'완승':r>=1?'우세':r>=.7?'열세':'붕괴'})}return out}
function commander(S){const d=(S.demons||[]).find(x=>x.seat==='front');return d?d.loy:0}
function buyTroop(S,k,n){const T=TROOP[k],c=T.g*n;if(T.lv)return{ok:0,msg:'구매 한도에 도달했습니다. 간수장 레벨이 오르면 한도가 늘어납니다'};if(!T.g)return{ok:0,msg:'구매할 수 없는 병종입니다. 연구소에서 생산됩니다'};if(T.modern&&S.title<1)return{ok:0,msg:'남작 작위부터 사용할 수 있습니다. 제철소에서 만듭니다'};if(S.gold<c)return{ok:0,msg:'자금이 부족합니다'};S.gold-=c;tqAdd(S,k,n,1);return{ok:1}}
/* 編成 */
/* 持ち込み（既定：企画_戦闘 §1・企画_兵力と編成 §57）：牢・家畜小屋の消耗品を 非常食／盾／囮 として連れて行く */
const CARRY={ration:{nm:'비상식량',note:'전투 중에 병사(마물)에게 먹입니다. 3턴 동안 병사가 엄호 공격을 하고 적 예비대가 1 줄어듭니다'},shield:{nm:'방패',note:'오크나 트롤이 방패로 답니다. 본대 전력 +15%, 전투에서 공격을 한 번 대신 맞고 죽습니다'},bait:{nm:'미끼',note:'후퇴할 때 미끼로 남겨 둡니다. 감옥의 히로인을 빼앗기지 않습니다'}};
function setCarry(S,k,uid){const c=S.carry=S.carry||{};for(const x in c)if(c[x]===uid)c[x]=null;if(uid&&c[k]!==uid&&reserved(S).has(uid))return{ok:0,msg:'이미 다른 용도로 지정된 히로인입니다'};if(uid&&!find(S,uid))return{ok:0,msg:'감옥 · 가축 우리의 아이만'};c[k]=c[k]===uid?null:uid;return{ok:1}}
function carryOf(S){const c=S.carry=S.carry||{};for(const k in c)if(c[k]&&!find(S,c[k]))c[k]=null;return c}
/* 兵の食糧：開戦前に消耗品を兵種ごとに食わせておく（その戦いだけ戦力＋、上限＋30%）。開戦で消える */
const FOODPCT={o:3,r1:6,r2:10,r3:15,b:30,g:30};
function reserved(S){const c=carryOf(S);return new Set(Object.values(c).filter(Boolean))}
/* 部隊付きの消耗品：牢・家畜小屋から部隊へ移して連れ歩かせる（牢の枠を空ける）。戦いの前に、部隊が食う量だけ食われる。残りは次の戦いまで部隊に付いたまま */
function foodOf(S){const F=S.stock=S.stock||{};for(const k in F)if(!(S.troops[k]>0)&&F[k].length){F[k].forEach(u=>(u.t==='o'?S.pen:S.jail).push(u));F[k]=[]}return F}
const stockCap=(S,k)=>Math.max(2,Math.ceil((S.troops[k]||0)/50)),stockN=S=>Object.values(foodOf(S)).reduce((a,L)=>a+L.length,0);
const EAT={liz:.6,min:2.5,wlf:1.2,hpy:.4,nga:1.5,gob:.2,orc:.5,dog:.6,bug:.05,hrs:.8,trl:3,gun:.2,can:.5},MANA={o:1,r1:1.2,r2:1.4,r3:1.7,b:3,g:5};
/* 1匹ごとの体：身長・体重と、肉・内臓・骨・血・皮その他の重さ。ネームドは表（案）、ほかは特性＋その子固有のぶれ（番号から決まる＝いつ見ても同じ） */
const BODY={sakura:[160,50],sena:[166,51],hina:[163,56],nana:[150,41],shizuku:[157,46],koharu:[155,47],rin:[162,49]};
const PARTS={flesh:['살',.60],gut:['내장',.12],bone:['뼈',.13],blood:['피',.07],rest:['가죽 · 그 밖',.08]};
/* 体は時間と行動で変わる：u.bd＝{f:肉の増減kg, dung, stom, urine, w:胃の水, wg:腸の水}。骨格（weigh0）は変わらない */
function bodyOf(u){const w=weigh0(u),has=t=>(u.tr||[]).includes(t),j=n=>{const x=Math.sin((u.u||1)*45.164+n*94.673)*43758.5453;return x-Math.floor(x)},kg=w.kg;
 const d={dung:kg*(.012+j(1)*.012)*(has('살집')?1.15:1),stom:kg*(.004+j(2)*.008),urine:kg*(.003+j(3)*.004)};
 const lim=Math.min(.30,Math.max(.10,.18+(has('튼튼')?.06:0)+(has('살집')?.04:0)-(has('허약')?.05:0)-(has('가녀림')?.03:0)+(j(6)-.5)*.06));
 const stomCap=kg*(.035+j(4)*.02),gutCap=kg*(.03+j(5)*.02),wmax=Math.max(kg*lim,stomCap+gutCap+.5);
 if(!u.bd)u.bd={f:0,dung:d.dung,stom:d.stom,urine:d.urine,w:0,wg:0};
 return{w,d,stomCap,gutCap,wmax,dungCap:kg*.03,fMin:-w.flesh*.15,fMax:w.flesh*.12}}
function weigh(u){const B=bodyOf(u),w=B.w,b=u.bd,r1=x=>Math.round(x*10)/10;
 const rest=Math.max(.5,w.rest-(B.d.dung+B.d.stom+B.d.urine)),frame=w.gut+w.bone+w.blood+rest;
 w.kg0=w.kg;w.fd=r1(b.f);w.flesh=r1(w.flesh+b.f);w.rest=r1(rest);w.dung=r1(b.dung);w.stom=r1(b.stom);w.urine=r1(b.urine);w.water=r1(b.w+b.wg);w.cont=r1(b.dung+b.stom+b.urine);
 w.kg=r1(w.flesh+frame+b.dung+b.stom+b.urine+b.w+b.wg);
 w.stomCap=r1(B.stomCap);w.gutCap=r1(B.gutCap);w.wmax=r1(B.wmax);w.limKg=r1(w.kg-w.water+B.wmax);
 w.bleed=r1(w.blood*.55);w.emptyKg=r1(w.kg-b.dung-b.wg);w.bledKg=r1(w.kg-w.bleed);w.carcass=r1(w.flesh+w.bone+rest*.5+w.blood-w.bleed);w.lean=w.flesh;return w}
/* 時間：食べる→胃→腸→出す、水は抜ける、置き場所で肉が増減する */
const BODYDAY={jail:-.12,pen:.10,dorm:0,stock:-.05},MEAL={jail:.3,pen:.55,dorm:.5,stock:.2};
const FEEDLV=[{nm:'굶기기',cost:0,meal:0,day:{jail:-.25,pen:-.12}},{nm:'보통',cost:1,meal:1,day:{jail:-.12,pen:.10}},{nm:'많이 먹이기',cost:3,meal:1.8,day:{jail:.06,pen:.22}}];
const feedLv=(S,w)=>FEEDLV[(S.feedLv&&S.feedLv[w]!=null)?S.feedLv[w]:1];
function setFeedLv(S,w,n){S.feedLv=S.feedLv||{jail:1,pen:1};S.feedLv[w]=Math.max(0,Math.min(2,n));return{ok:1}}
const feedCost=S=>Math.round((S.jail.length*CFG.jailFeed*feedLv(S,'jail').cost*feedKind(S,'jail').cost+S.pen.length*CFG.penFeed*feedLv(S,'pen').cost*feedKind(S,'pen').cost)*(1-sk(S,'keep')*.1));
function bodyStep(u,where,h,meals,L){const B=bodyOf(u),b=u.bd;
 if(meals)b.stom+=MEAL[where]*meals*(L?L.meal:1);
 for(let i=0;i<h;i++){const dg=b.stom*.15;b.stom-=dg;b.dung+=dg*.6;b.urine+=.04;const a=b.w*.25;b.w-=a;b.urine+=a*.7;b.wg*=.6;
  if(b.urine>B.w.kg*.012)b.urine=.05;if(b.dung>B.dungCap)b.dung=.2;if(b.w<.05)b.w=0;if(b.wg<.05)b.wg=0}
 const tg=L?L.day[where]:BODYDAY[where];if(where==='dorm')b.f+=(0-b.f)*.02*h/24;else b.f=Math.max(B.fMin,Math.min(B.fMax,b.f+tg*h/24))}
function bodyTick(S,m0,m1){const h=Math.floor(m1/60)-Math.floor(m0/60);const meals=[480,1080].filter(t=>m0<t&&m1>=t).length;if(h<=0&&!meals)return;
 S.jail.forEach(u=>bodyStep(u,'jail',h,meals,feedLv(S,'jail')));S.pen.forEach(u=>bodyStep(u,'pen',h,meals,feedLv(S,'pen')));S.dorm.forEach(u=>bodyStep(u,'dorm',h,meals));Object.values(S.stock||{}).forEach(L=>L.forEach(u=>bodyStep(u,'stock',h,meals)))}
/* 行動：水（胃）・水（腸）・限界まで・浣腸 */
const BODYACT={water:{nm:'물 먹이기',note:'위가 찰 때까지 먹입니다. 1시간마다 25%씩 빠집니다'},waterg:{nm:'장에 물 넣기',note:'항문으로 넣습니다. 1시간마다 40%씩 샙니다',burst:3},max:{nm:'한계까지 물 넣기',note:'배가 터지기 직전까지 물을 넣습니다',burst:15},enema:{nm:'관장으로 비우기',note:'배설물과 장에 넣은 물을 뺍니다'}};
function bodyAct(S,uid,k){const u=find(S,uid);if(!u)return{ok:0,msg:'없음'};const B=bodyOf(u),b=u.bd,A=BODYACT[k],weak=(u.tr||[]).includes('허약');
 const over=k!=='enema'&&b.w+b.wg>=B.wmax*.95,p=(A.burst||0)*(weak?2:1)+(over?40:0);
 if(p&&ri(S,1,100)<=p){u.burst=1;b.w=B.stomCap;b.wg=B.gutCap;addLog(S,`${u.nm} — 물을 넣다가 숨이 끊겼다`,'r');return{ok:1,burst:1,nm:u.nm,id:u.id,k}}
 if(k==='water')b.w=Math.max(b.w,B.stomCap);else if(k==='waterg')b.wg=Math.max(b.wg,B.gutCap);else if(k==='max'){b.w=Math.max(b.w,B.stomCap);b.wg=Math.max(b.wg,B.wmax-B.stomCap)}else{b.dung=0;b.wg=0}
 return{ok:1,nm:u.nm,id:u.id,k,kg:weigh(u).kg}}
/* 売る形：生体（量った重さ）／放血／枝肉／正肉。加工して売ると水は効かない（ばれない）が単価が上がる */
const MEATFORM={live:{nm:'산 채로 계량',note:'지금 무게 그대로 답니다. 넣은 물도 무게에 포함됩니다',unit:1},bled:{nm:'방혈해서',note:'피를 뺀 무게로 답니다. 단가 ×1.12',unit:1.12},carcass:{nm:'지육으로',note:'내장과 내용물을 뺀 무게로 답니다. 단가 ×1.36',unit:1.36},lean:{nm:'정육으로',note:'살코기만 답니다. 단가 ×1.8',unit:1.8}};
const favOf=(S,k)=>(S.fav&&S.fav[k])||0,favAdd=(S,k,n)=>{S.fav=S.fav||{};S.fav[k]=Math.max(-50,Math.min(50,favOf(S,k)+n))};
const MEATINT=75;
function meatQuote(S,u,form){form=form||'live';const w=weigh(u),b=u.bd,B=bodyOf(u),F=MEATFORM[form],base=price(S,{...u,int:MEATINT},'meat')*(1+favOf(S,'butcher')/200),live=form==='live',wet=form==='live'||form==='bled',clean=b.dung<.1&&w.water<.1,det=wet?Math.min(90,Math.round(70*(b.w+b.wg)/B.wmax)):0;
 const kg1=form==='bled'?w.bledKg:form==='carcass'?w.carcass:form==='lean'?w.lean:w.kg;
 /* 12/21 臓器を抜いた体：内臓の分だけ減り、開けた体は単価も落ちる */
 const MX=ogMeatX(S,u),kg=Math.max(.1,Math.round((kg1-((form==='carcass'||form==='lean')?MX.lostC:MX.lost))*10)/10);
 const g=u.burst?Math.max(1,Math.round(base*.3)):Math.max(1,Math.round(base*kg/w.kg0*F.unit*(live&&clean?1.08:1)*MX.x));
 return{form,kg0:w.kg0,kg,ox:MX.x,ocut:MX.cuts,olost:Math.round((kg1-kg)*10)/10,live:w.kg,add:Math.round((w.kg-w.kg0)*10)/10,water:w.water,base:Math.round(base),g,det,clean,burst:!!u.burst}}
/* 12/18 骨組み §11【案】도축も 본대 に返る：売り方で切り落とした部位（방혈＝피／지육＝내장・피／정육＝내장・피・뼈・가죽）は、それを食べる부대の 병영 고기へ（굶주린 부대 우선は しない・食べる부대で等分。digest の残り部位と同じ） */
const CUTOFF={live:[],bled:['blood'],carcass:['gut','blood'],lean:['gut','blood','bone','rest']};
function meatBy(S,u,form){const w=weigh(u),out={};(CUTOFF[form||'live']||[]).forEach(p=>{const E=Object.keys(TROOP).filter(x=>S.troops[x]>0&&DIET[x].includes(p));if(!E.length)return;E.forEach(x=>{out[x]=Math.round(((out[x]||0)+w[p]*(MANA[u.t]||MANA.r3)/E.length)*10)/10})});return out}
function sendMeat(S,uid,form){const u=find(S,uid);if(!u)return{ok:0,msg:'없음'};const q=meatQuote(S,u,form),nm=u.nm,id=u.id,by=u.burst?{}:meatBy(S,u,q.form);dexAdd(S,id,'meat');let g=q.g,st=q.burst?'burst':'ok';
 if(!q.burst&&q.det&&ri(S,1,100)<=q.det){g=Math.max(1,Math.round(q.base*.7));st='caught'}
 const r=send(S,uid,'meat');if(!r.ok)return r;S.gold+=g-r.g;S.larder=S.larder||{};Object.entries(by).forEach(([k,kg])=>{S.larder[k]=Math.round((larderOf(S,k)+kg)*10)/10});if(Object.keys(by).length)addLog(S,`${nm}의 부산물 → 병영 고기 ${Object.entries(by).map(([k,kg])=>TROOP[k].nm+' '+kg+'kg').join(' · ')}`);if(st==='caught')favAdd(S,'butcher',-8);else if(st==='ok'&&q.clean)favAdd(S,'butcher',6);else if(st==='burst')favAdd(S,'butcher',-3);
 addLog(S,st==='burst'?`${nm} — 터진 고기 · 값 ×0.3 (${g}G)`:st==='caught'?`${nm} — 물 먹인 것을 도축장이 알아챘다 · 값 ×0.7 (${g}G) · 도축장 호감 −8`:`${nm} — ${MEATFORM[q.form].nm} ${q.kg}kg · ${g}G`,st==='ok'?'':'r');
 return{ok:1,g,kg:q.kg,kg0:q.kg0,st,nm,id,water:q.water,clean:q.clean,form:q.form,by}}
function weigh0(u){const has=t=>(u.tr||[]).includes(t),j=n=>{const x=Math.sin((u.u||1)*12.9898+n*78.233)*43758.5453;return x-Math.floor(x)},B=BODY[u.id];
 const cm=B?B[0]:Math.round(158*(has('소형')?.94:1)*(has('장신')?1.07:1)+(j(1)-.5)*8);
 let kg=B?B[1]:48*(cm/158)**2*(has('살집')?1.22:1)*(has('가녀림')?.86:1)*(has('거유')?1.05:1)*(.95+j(2)*.1);kg*=1+((u.st.str+u.st.vit)/2-30)/500;
 const f={flesh:.60+(has('살집')?.04:0)-(has('가녀림')?.04:0)+(has('거유')?.01:0)+((u.st.str-30)/1500),gut:.12+(j(3)-.5)*.01,bone:.13+(has('가녀림')?.02:0)+(has('장신')?.01:0)-(has('살집')?.015:0),blood:.07+(has('튼튼')?.005:0)-(has('허약')?.008:0),rest:.08},sum=Object.values(f).reduce((a,b)=>a+b,0),o={cm,kg:Math.round(kg*10)/10};
 for(const p in f)o[p]=Math.round(kg*f[p]/sum*10)/10;o.bloodL=Math.round(o.blood/1.06*10)/10;return o}
const body=u=>weigh(u).kg,parts=weigh;
const DIET={liz:['flesh','gut'],min:['flesh','gut','blood'],wlf:['flesh','gut','bone','blood'],hpy:['flesh','gut'],nga:['flesh','gut','bone','blood','rest'],gob:['flesh'],gun:['flesh'],orc:['flesh','gut'],can:['flesh','gut'],hrs:['flesh','gut','blood'],dog:['flesh','gut','bone'],bug:['flesh','gut','bone','blood','rest'],trl:['flesh','gut','bone','blood','rest']};
const dietPct=k=>k?DIET[k].reduce((a,p)=>a+PARTS[p][1],0):.6,dietNm=k=>DIET[k].length===5?'통째로':DIET[k].map(p=>PARTS[p][0]).join(' · ');
function meat(u,k){const w=weigh(u);return Math.round((k?DIET[k]:['flesh']).reduce((a,p)=>a+w[p],0)*MANA[u.t])}
function meatNeed(S,k){return Math.ceil((S.troops[k]||0)*EAT[k])}
/* 次の戦いで食われる子：安い順に、必要量に届くまで */
/* 必要なヒロインの数の目安：オレンジ並み（体48kg）で数えて何匹か */
function headNeed(S,k){return Math.ceil(meatNeed(S,k)/(48*dietPct(k)))}
/* 兵営の肉の蔵(kg)：屠殺した肉が入り、1日に 一食の1/7 ずつ減る。蔵に肉がある間は維持費0。空になり、生きた消耗品が居れば、兵が1匹殺して食う */
const larderOf=(S,k)=>((S.larder=S.larder||{})[k]||0),daily=(S,k)=>Math.max(.1,meatNeed(S,k)/7);
function eatPlan(S,k){const n=meatNeed(S,k),out=[];let m=larderOf(S,k);[...(foodOf(S)[k]||[])].sort((a,b)=>value(a)-value(b)).forEach(u=>{if(m<n){out.push(u);m+=meat(u,k)}});return out}
function meatHave(S,k){return Math.round(larderOf(S,k)+eatPlan(S,k).reduce((a,u)=>a+meat(u,k),0))}
function foodBonus(S,k){const n=meatNeed(S,k);return n?Math.round(30*Math.min(1,meatHave(S,k)/n)):0}
function feedTroop(S,k,uid){const F=foodOf(S),L=F[k]=F[k]||[];if(!(S.troops[k]>0))return{ok:0,msg:'해당 부대가 없습니다'};
 if(uid==null){const u=L.pop();if(!u)return{ok:0,msg:'병영에 넣어 둔 히로인이 없습니다'};(u.t==='o'?S.pen:S.jail).push(u);return{ok:1,nm:u.nm}}
 if(L.length>=stockCap(S,k))return{ok:0,msg:`이 부대의 병영에는 ${stockCap(S,k)}마리까지 넣을 수 있습니다`};const r=reserved(S),v=uid?find(S,uid):[...S.pen,...S.jail].filter(u=>!r.has(u.u)).sort((a,b)=>value(a)-value(b))[0];if(!v||r.has(v.u))return{ok:0,msg:'보낼 수 있는 히로인이 없습니다'};take(S,v.u);L.push(v);return{ok:1,nm:v.nm}}
/* 兵の維持費（1日）＝頭数×食う量×0.1G。ヒロインを食わせると、その部隊は満腹の日数だけ維持費0、鍛え（恒久の戦力＋、20%まで）が少し上がる */
const vetOf=(S,k)=>((S.vet=S.vet||{})[k]||0),fullOf=(S,k)=>larderOf(S,k)>0?Math.ceil(larderOf(S,k)/daily(S,k)):0;
/* 確 12/17：兵力にも維持費。率は案：0.1→0.25 G（ゴブリン300＝15G/日・ヘルハウンド100＝15G/日・馬100＝20G/日・トロル100＝75G/日）。
   理由：1,000頭の犬を満腹にするには消耗品が毎日20匹要る。率0.1だと金で払うほうが ずっと安く、食わせる意味が薄かった */
const KEEPG=.25,keepOf=k=>EAT[k]*KEEPG;
function troopCost(S,k){return fullOf(S,k)>0?0:Math.ceil((S.troops[k]||0)*keepOf(k))}
/* 宿舎の維持費（12/18：企画_派遣の三階級 §3.6 案B を入れる＝汎用 8／ネームド 20／超越 50 G/日） */
function dormUpOf(u){return (CFG.dormUp&&CFG.dormUp[u.t])||CFG.dormUpkeep}
function dormUpSum(S){return Math.round(S.dorm.reduce((a,u)=>a+dormUpOf(u),0)*(1+.15*(dLv(S)-1)))}
function upkeep(S){return Math.round(upkeep0(S)*(1-sk(S,'supply')*.05)*(seatOn(S,'rear')?.85:1)*(1-.08*rbL(S,'upk')))}
function upkeep0(S){return Object.keys(TROOP).reduce((a,k)=>a+troopCost(S,k),0)+stockN(S)}
/* 等級が高い子ほど鍛えが大きく上がり、食った兵の中から一定の確率で英雄が出る（部隊ごと3体まで、1体＝その部隊＋8%） */
const VETM={o:1,r1:2,r2:3,r3:4,b:10,g:20},SPECP={o:.005,r1:.02,r2:.04,r3:.07,b:.3,g:.6},VETCAP=30,HEROB={o:0,r1:8,r2:10,r3:12,b:18,g:25};
/* 特殊個体：食った兵の中から、または長く生き残った兵の中から出る。出たら部隊から分けて別枠に置く（部隊ごと特殊＋英雄で3体まで）。
   そこへ汎用以上（ネームドなら尚良い）を投げ与えると、食って英雄になる。英雄＝同じ兵種の部隊の戦力＋（食った子の等級で 8〜25%） */
const specOf=(S,k)=>(S.specials=S.specials||[]).filter(h=>!k||h.k===k),heroesOf=(S,k)=>specOf(S,k).filter(h=>h.hero),heroPct=(S,k)=>heroesOf(S,k).reduce((a,h)=>a+h.p,0);
function spawnSpec(S,k,why){if(specOf(S,k).length>=3)return null;const h={i:S.uid++,k,nm:TROOP[k].nm.split(' ')[0]+' 특수 개체',why,day:S.day,hero:0,p:0};S.specials.push(h);if(S.troops[k]>0)S.troops[k]--;addLog(S,`${TROOP[k].nm}에서 특수 개체가 나왔다 (${why}) — 따로 떼어 둔다`);return h}
function feedSpec(S,i,uid){const h=specOf(S).find(x=>x.i===i);if(!h)return{ok:0};if(h.hero)return{ok:0,msg:'이미 영웅 개체입니다'};let v=null,L=null;for(const X of[S.jail,S.pen,...Object.values(foodOf(S))]){const u=X.find(z=>z.u===uid);if(u){v=u;L=X}}if(!v)return{ok:0,msg:'먹일 히로인을 골라 주세요'};L.splice(L.indexOf(v),1);
 if(v.t==='o'){addLog(S,`${h.nm}에게 ${v.nm}을(를) 던져 줬다 — 먹었지만 달라지지 않았다`);return{ok:1,hero:0,id:v.id,msg:'주황으로는 모자란다 — 범용 이상을 던져 준다'}}
 h.hero=1;h.p=HEROB[v.t];h.from=v.nm;h.nm=TROOP[h.k].nm.split(' ')[0]+' 영웅';h.heroDay=S.day;addLog(S,`${v.nm}을(를) 먹고 영웅이 됐다 — ${TROOP[h.k].nm} +${h.p}%`);return{ok:1,hero:1,p:h.p,id:v.id}}
/* 屠り方（案）：alive=生きたまま放り込む／whole=絞め殺して丸ごと／bleed=血を抜いて（血は樽で血を飲む部隊へ）／cut=完全に解体（食わない部位は、それを食う他の部隊へ回る）
   兵種ごとに好み：好き＝肉×1.2・鍛え×1.5、嫌い＝肉×0.8・鍛え×0.7 */
const KILL={alive:{nm:'산 채로',note:'산 채로 병영에 넣어 줍니다'},whole:{nm:'교살 · 통째로',note:'목 졸라 죽인 뒤 통째로 줍니다'},hang:{nm:'목 매달기',note:'목을 매달아 걸어 둡니다'},bleed:{nm:'방혈',note:'피를 뽑아 따로 받습니다. 고기는 그만큼 가벼워지고, 피는 피를 마시는 부대로 갑니다'},cut:{nm:'토막',note:'부위별로 토막 냅니다. 이 부대가 먹지 않는 부위는 그 부위를 먹는 부대로 갑니다'}};
/* 【確】12/16 ユーザー：ハーピー＝首を吊って高い木に掛けたもの／ゴブリン＝放血したもの／ハウンド＝完全に解体したもの／トロル＝骨ごと、そのまま入れると生きたまま即食う／ナーガ＝入れるとすぐ丸呑み。ほか（オーク・馬・虫・銃兵・砲兵と「嫌い」）は案 */
const PREF={liz:{like:'whole',hate:'cut'},min:{like:'alive',hate:'bleed'},wlf:{like:'alive',hate:'hang',now:'산 채로 물어뜯는다'},gob:{like:'bleed',hate:'whole'},gun:{like:'bleed',hate:'alive'},dog:{like:'cut',hate:'hang'},trl:{like:'alive',hate:'cut',now:'뼈째 그 자리에서 먹어 치운다'},nga:{like:'alive',hate:'cut',now:'넣자마자 통째로 삼킨다'},hpy:{like:'hang',hate:'cut'},
 orc:{like:'whole',hate:'bleed'},can:{like:'whole',hate:'alive'},hrs:{like:'bleed',hate:'alive'},bug:{like:'alive',hate:'bleed'}};
/* 切り込みの絵：屠り方→既存のジャンル（その子の絵があればそれ、無ければ共用の背景） */
const KILLCG={alive:['monster_feed','bugs','feeding'],whole:['strangle','disposal'],hang:['execution','strangle','disposal'],bleed:['prep','butcher'],cut:['butcher','prep'],hero:['monster_feed','bugs','disposal']};
const prefM=(k,m)=>PREF[k].like===m?1.2:PREF[k].hate===m?.8:1;
function digest(S,k,u,m){m=m||'alive';const n=meatNeed(S,k)||1,w=weigh(u),pm=prefM(k,m),mine=DIET[k].filter(p=>!(m==='bleed'&&p==='blood'&&PREF[k].like!=='bleed')),kg=Math.round(mine.reduce((a,p)=>a+w[p],0)*MANA[u.t]*pm*10)/10,raw=mine.reduce((a,p)=>a+w[p],0)/n;
 S.larder=S.larder||{};S.vet=S.vet||{};S.larder[k]=Math.round((larderOf(S,k)+kg)*10)/10;bump(S,'fed');const g=Math.round(raw*2*VETM[u.t]*(pm>1?1.5:pm<1?.7:1)*10)/10;S.vet[k]=Math.min(VETCAP,Math.round((vetOf(S,k)+g)*10)/10);
 /* 残りの部位の行き先 */
 const give=[],rest=m==='cut'?Object.keys(PARTS).filter(p=>!mine.includes(p)):m==='bleed'&&!mine.includes('blood')?['blood']:[];let waste=0;
 rest.forEach(p=>{const eaters=Object.keys(TROOP).filter(x=>x!==k&&S.troops[x]>0&&DIET[x].includes(p));if(!eaters.length){waste+=w[p];return}eaters.forEach(x=>{const a=Math.round(w[p]*MANA[u.t]/eaters.length*10)/10;S.larder[x]=Math.round((larderOf(S,x)+a)*10)/10;give.push(`${PARTS[p][0]} ${a}kg → ${TROOP[x].nm}`)})});
 if(m!=='cut')Object.keys(PARTS).forEach(p=>{if(!mine.includes(p)&&!rest.includes(p))waste+=w[p]});
 return{g,kg,m,pm,give,waste:Math.round(waste*10)/10,spec:null}}
function eatNow(S,k,hungry,m){const L=foodOf(S)[k]||[];if(!L.length)return{ok:0,msg:'병영에 넣어 둔 소모품이 없습니다'};m=hungry?'alive':(KILL[m]?m:PREF[k].like);const u=[...L].sort((a,b)=>value(a)-value(b))[0];L.splice(L.indexOf(u),1);const d=digest(S,k,u,m);
 addLog(S,hungry?`${TROOP[k].nm}이(가) 배가 고파 ${u.nm}을(를) 산 채로 잡아먹었다 · 고기 ${d.kg}kg · 단련 +${d.g}%`:`${u.nm} — ${KILL[m].nm} → ${TROOP[k].nm} · ${d.kg}kg${d.pm>1?' (좋아함)':d.pm<1?' (싫어함)':''} · 단련 +${d.g}%${d.give.length?' · '+d.give.join(', '):''}`);return{ok:1,nm:u.nm,id:u.id,u:u.u,kg:d.kg,g:d.g,m,pm:d.pm,give:d.give,waste:d.waste,now:m==='alive'&&PREF[k].now||''}}
/* 絶えず投げ与える：部隊ごとに既定でオン。満腹が切れた日に、付いている子を1匹ずつ自動で食う。オフ＝戦いの時だけ食う */
const autoOf=()=>true; /* 12/16 ユーザー：切り替えは無し。兵営に入れておけば兵が勝手に食う */
function setAuto(S,k){S.auto=S.auto||{};S.auto[k]=!autoOf(S,k);return{ok:1}}
function liqOf(S){const L=S.liq=S.liq||{};for(const k in L)if(!S.items.some(x=>x.i===L[k]))delete L[k];return L}
function setLiq(S,k){const L=liqOf(S);if(L[k]){delete L[k];return{ok:1}}if(k!=='sq'&&!(S.troops[k]>0))return{ok:0,msg:'해당 부대가 없습니다'};const used=Object.values(L),it=S.items.filter(x=>x.k==='liq'&&!used.includes(x.i)).sort((a,b)=>(a.g||0)-(b.g||0))[0];if(!it)return{ok:0,msg:'보유한 술이 없습니다'};L[k]=it.i;return{ok:1}}
function buyLiquor(S){if(S.gold<120)return{ok:0,msg:'자금이 부족합니다'};S.gold-=120;S.items.push({i:S.uid++,k:'liq',nm:'술',g:60});return{ok:1}}
function setLead(S,row){deckOf(S).lead=row==='b'?'b':'f';return{ok:1}}
function deckOf(S){const D=S.deck=S.deck||{f:[],b:[],r:[]};D.lead=D.lead||'f';for(const k of['f','b','r'])D[k]=D[k].filter(id=>S.dorm.some(u=>u.u===id));return D}
function setSlot(S,uid,slot){const D=deckOf(S);for(const k of['f','b','r'])D[k]=D[k].filter(x=>x!==uid);if(slot&&(dormU(S,uid)||{}).limbless)return{ok:0,msg:'팔다리가 없어 싸울 수 없습니다'};if(!slot)return{ok:1};const cap={f:2,b:3,r:4}[slot];/* 12/18：별동대전 10 対 10【確】＝간수장＋9（앞2・뒤3・예비4） */if(D[slot].length>=cap)return{ok:0,msg:'그 줄에는 빈자리가 없습니다'};const u=dormU(S,uid);if(!u||u.empty)return{ok:0,msg:'인격을 지운 히로인은 전투에 나갈 수 없습니다'};D[slot].push(uid);return{ok:1}}
function synergy(us){const c={};us.forEach(u=>c[u.ty]=(c[u.ty]||0)+1);return c}
const SYN={방패:'받는 피해 −15%',검:'공격 +15%',창:'공격 +10% · 방어 무시',활:'뒷줄 공격 +15%',술:'약점 피해 +25%',유:'턴 끝 전원 회복 5%',패:'사기 +5/턴'};
/* カード戦 */
const BOSS=[{ty:'마력형',weak:'검',sp:'매혹 — 사기 −15'},{ty:'체력형',weak:'술',sp:'조이기 — 앞줄 1마리 매 턴 −12%'},{ty:'체력형',weak:'활',sp:'석화의 눈 — 1마리 1턴 정지'},{ty:'마력형',weak:'방패',sp:'흡혈 — 준 피해만큼 회복'},{ty:'체력형',weak:'술',sp:'불숨 — 전체 공격'}];
/* 12/18 §9 A：装備が戦闘に効く（今までは値打ちだけ）。武器・장신구＝공격 +v、방어구＝체력 +3v【案】 */ const gearAtk=u=>{const g=u.gear||{};return(g.w?g.w.v:0)+(g.c?g.c.v:0)},gearHp=u=>{const g=u.gear||{};return g.a?g.a.v*3:0};
function fighter(u,row){const s=u.st,hp=40+s.vit*2+gearHp(u);return{u:u.u,id:u.id,nm:u.nm,ty:u.ty,row,hp,max:hp,mor:60+Math.round(u.aff/4),atk:Math.round(({검:s.str,창:s.str,패:s.str,방패:s.vit*.6,활:s.agi,술:s.mag,유:s.mag*.5})[u.ty]*(1+(u.obe>=80?.25:u.obe>=50?.1:0)+u.aff/100+Math.min(.15,u.eve||0))*ogFit(u)*(u.fear>60?.8:1))+5+gearAtk(u),def:Math.round(s.vit/5),agi:s.agi,spi:s.spi,entry:u.entry,ko:0}}
function startBattle(S){if(S.B)return{ok:0,msg:'이미 싸우는 중'};const D=deckOf(S),w=warInfo(S),t=Math.min(S.title,4),L=lanes(S),pl=S.place||{};const eaten=[];Object.keys(foodOf(S)).forEach(k=>{if(!pl[k])return;eatPlan(S,k).forEach(u=>{const L=S.stock[k];L.splice(L.indexOf(u),1);digest(S,k,u,PREF[k].like);eaten.push(`개목줄에 끌려 나온 ${u.nm} → ${TROOP[k].nm}의 먹이`)});S.larder=S.larder||{};S.larder[k]=Math.max(0,Math.round((larderOf(S,k)-meatNeed(S,k))*10)/10)});const LQ=liqOf(S),sqLiq=!!LQ.sq;Object.keys(LQ).forEach(k=>{if(k==='sq'||pl[k]){dropItem(S,LQ[k]);if(k!=='sq')eaten.push(`${TROOP[k].nm}에게 술을 풀었다`)}});S.liq={};
 const sqLane=pl.sq?(pl.sq[1]<=2?0:1):0,adv=L[sqLane],bt=BOSS[t],hp=Math.round((3000+t*2600)*(w.def?.7:1.2)),me=S.me;
 const B=S.B={turn:1,def:w.def,foe:w.foe,lanes:L,sqLane,adv:adv.v,boss:{nm:w.foe,...bt,hp,max:hp,atk:Math.round((34+t*18)*(w.def?.85:1.1)*(adv.r>=1?.9:adv.r<.7?1.15:1)),shield:3,brk:0,res:adv.r>=1.5?0:adv.r>=1?1:adv.r>=.7?2:3},
  f:D.f.map(id=>fighter(dormU(S,id),'f')),b:D.b.map(id=>fighter(dormU(S,id),'b')),r:D.r.map(id=>fighter(dormU(S,id),'r')),lead:{u:'me',lead:1,id:null,nm:'간수장',ty:'늑대',row:D.lead||'f',hp:160+me.lv*40,max:160+me.lv*40,mor:100,atk:14+me.lv*6,def:4+me.lv*2,agi:30+me.lv,ko:0},orders:3,log:[],focus:0,guard:null,buff:0,over:null,carry:{...carryOf(S)},support:0,liq:sqLiq?1:0,army:Object.keys(TROOP).reduce((a,k)=>a+(S.troops[k]||0)*TROOP[k].p*tqOf(S,k),0)};
 eaten.forEach(t=>B.log.push('식량: '+t));if(eaten.length)addLog(S,`병력에게 ${eaten.length}마리를 먹였다`);B.log.push(`본대: ${MAPS[w.map].lanes[sqLane]} ${adv.v} — 적 예비 ${B.boss.res}`);intent(S);return{ok:1}}
function field(B){return[...B.f,...B.b,B.lead].filter(x=>!x.ko)}
const rowOf=(B,r)=>field(B).filter(x=>x.row===r);
function intent(S){const B=S.B,p=B.turn%4,a=B.boss.atk,fr=rowOf(B,'f'),tg=(fr.length?fr:rowOf(B,'b'));const t=tg.length?tg[Math.floor(rng(S)*tg.length)]:null;
 B.intent=B.boss.brk?{k:'brk',t:'무너진 상태라 이번 턴에는 행동할 수 없습니다'}:p===0?{k:'heavy',dmg:a*2,to:t&&t.u,t:`강공 → ${t?t.nm:'간수장'} · ${a*2}`}:p===2?{k:'all',dmg:Math.round(a*.6),t:`전체 공격 · 각 ${Math.round(a*.6)}`}:p===3?{k:'sp',dmg:Math.round(a*.5),to:t&&t.u,t:B.boss.sp}:{k:'hit',dmg:a,to:t&&t.u,t:`공격 → ${t?t.nm:'간수장'} · ${a}`}}
const bo_res=B=>B.boss.res;
function order(S,k,arg){const B=S.B;if(!B||B.over)return{ok:0};if(B.orders<=0)return{ok:0,msg:'이번 턴의 명령 횟수를 모두 사용했습니다'};const all=[...B.f,...B.b,...B.r],x=all.find(z=>z.u===arg);
 if(k==='swap'){const out=field(B).filter(z=>!z.lead).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]||[...B.f,...B.b][0],inn=x&&x.row==='r'&&!x.ko?x:null;if(!inn||!out)return{ok:0,msg:'교대할 예비 인원이 없습니다'};const L=out.row==='f'?B.f:B.b;L[L.indexOf(out)]=inn;B.r[B.r.indexOf(inn)]=out;inn.row=out.row;out.row='r';inn.wait=1;B.log.push(`교대: ${out.nm} ↔ ${inn.nm}`)}
 else if(k==='focus'){B.focus=1;B.log.push('집중: 이번 턴 전원 공격 +20%')}
 else if(k==='liquor'){if(!B.liq)return{ok:0,msg:'별동대가 가져온 술이 없습니다'};B.liq--;B.buff=2;field(B).forEach(z=>z.mor=Math.min(100,z.mor+10));B.log.push('술: 2턴 공격 +15% · 사기 +10')}
 else if(k==='ration'){const v=B.carry.ration&&find(S,B.carry.ration);if(!v)return{ok:0,msg:'데려온 비상식량이 없습니다. 편성 화면에서 지정할 수 있습니다'};take(S,v.u);B.carry.ration=null;S.carry.ration=null;B.support=3;if(bo_res(B)>0)B.boss.res--;B.log.push(`비상식량: 개목줄에 매어 둔 ${v.nm}을(를) 병사들 앞에 끌어내 먹였다 — 엄호 공격 3턴 · 적 예비 −1`)}
 else if(k==='shield'){if(!x||x.ko||x.row==='r')return{ok:0,msg:'방패로 쓸 히로인을 골라 주세요'};B.guard=x.u;B.log.push(`방패: ${x.nm}이(가) 이번 턴 공격을 대신 받는다`)}
 else if(k==='retreat'){B.over='retreat';finish(S);return{ok:1}}else return{ok:0};
 B.orders--;return{ok:1}}
function turn(S){const B=S.B;if(!B||B.over)return{ok:0};const fs=field(B).filter(z=>!z.lead),syn=synergy(fs),bo=B.boss;
 [...fs].sort((a,b)=>b.agi-a.agi).forEach(z=>{if(z.wait){z.wait=0;return}if(bo.hp<=0)return;if(z.ty==='유'){const t=field(B).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];const h=Math.round(z.atk*1.2);t.hp=Math.min(t.max,t.hp+h);B.log.push(`${z.nm} → ${t.nm} 회복 +${h}`);return}
  let d=z.atk*(B.focus?1.2:1)*(B.buff?1.15:1)*(z.mor<30?.8:z.mor>=70?1.1:1)*(syn[z.ty]>=2&&'검창'.includes(z.ty)?1.15:1)*(z.row==='b'&&syn['활']>=2?1.15:1)*(bo.brk?1.5:1);const wk=z.ty===bo.weak;if(wk){d*=syn['술']>=2&&z.ty==='술'?1.5:1.25;if(!bo.brk&&--bo.shield<=0){bo.brk=1;B.log.push(`약점을 ${3}번 찔렀다 — ${bo.nm} 무너짐`)}}
  d=Math.max(1,Math.round(d));bo.hp=Math.max(0,bo.hp-d);B.log.push(`${z.nm} → ${bo.nm} −${d}${wk?' (약점)':''}`)});
 if(bo.hp>0){const d=Math.max(1,Math.round(B.lead.atk*(B.focus?1.2:1)));bo.hp=Math.max(0,bo.hp-d);B.log.push(`간수장 → ${bo.nm} −${d}`)}
 if(B.support>0&&bo.hp>0){const d=Math.max(5,Math.round(B.army*.05));bo.hp=Math.max(0,bo.hp-d);B.support--;B.log.push(`병사들의 엄호 → ${bo.nm} −${d} (남은 ${B.support}턴)`)}
 if(bo.hp<=0){if(bo.res>0){bo.res--;bo.hp=Math.round(bo.max*.35);B.log.push(`적 예비가 막아섰다 — ${bo.nm} 다시 일어섬 (예비 ${bo.res})`)}else{B.over='win';finish(S);return{ok:1}}}
 const I=B.intent,hit=(z,dmg)=>{if(!z)z=B.lead;const cs=B.carry.shield&&find(S,B.carry.shield);if(cs&&dmg>=bo.atk*1.5){take(S,cs.u);B.carry.shield=null;S.carry.shield=null;B.log.push(`${bo.nm}의 강공 — 방패로 단 ${cs.nm}이(가) 대신 맞고 죽었다`);return}const g=B.guard&&field(B).find(q=>q.u===B.guard);if(g)z=g;const d=Math.max(1,Math.round((dmg-z.def)*(syn['방패']>=2?.85:1)*(z.ty==='방패'?.7:1)));z.hp-=d;B.log.push(`${bo.nm} → ${z.nm} −${d}`);if(z.hp<=0){z.hp=0;z.ko=1;if(!z.lead){field(B).forEach(q=>q.mor=Math.max(0,q.mor-10));B.log.push(`${z.nm} 퇴장 — 사기 전원 −10`)}}};
 if(I.k==='brk'){bo.brk=0;bo.shield=3}else if(I.k==='all')field(B).forEach(z=>hit(z,I.dmg));else{const z=field(B).find(q=>q.u===I.to)||field(B)[0];hit(z,I.dmg);if(I.k==='sp')field(B).forEach(q=>q.mor=Math.max(0,q.mor-15))}
 if(syn['유']>=2)field(B).forEach(z=>z.hp=Math.min(z.max,z.hp+Math.round(z.max*.05)));if(syn['패']>=2)field(B).forEach(z=>z.mor=Math.min(100,z.mor+5));
 /* 空いた席へ予備が自動で上がる */
 for(const L of[B.f,B.b])L.forEach((z,i)=>{if(z.ko){const inn=B.r.find(q=>!q.ko&&q.row==='r');if(inn){B.r[B.r.indexOf(inn)]=z;z.row='r';L[i]=inn;inn.row=L===B.f?'f':'b';B.log.push(`${inn.nm}이(가) 빈자리로 올라왔다`)}}});
 if(B.lead.hp<=0){B.lead.hp=0;B.over='dead';finish(S);return{ok:1}}
 B.turn++;B.orders=3;B.focus=0;B.guard=null;if(B.buff)B.buff--;if(B.log.length>60)B.log.splice(0,B.log.length-60);intent(S);return{ok:1}}
function finish(S){if(S.B.over!=='dead')Object.keys(TROOP).forEach(k=>{if((S.place||{})[k]&&S.troops[k]>0&&vetOf(S,k)>0&&rng(S)<.35)spawnSpec(S,k,'싸움에서 살아남음')});const B=S.B,all=[...B.f,...B.b,...B.r],R=B.result={dead:[],back:[],lines:[]};
 /* 12/18 ユーザー「끌려가서 먹혔다 등등」「처녀상실・정신 수치 감소も」：運命ごとに R.fate へ {id,nm,k,chg}（結果の窓で顔・変化・CG） */R.fate=[];
 all.filter(z=>z.ko===1).forEach(z=>{const u=dormU(S,z.u);if(!u)return;const F={id:u.id,nm:u.nm,k:'',chg:[]};R.fate.push(F);
  if(B.over==='win'){if(rng(S)<.1-(z.entry?.05:0)){S.dorm.splice(S.dorm.indexOf(u),1);R.dead.push(u.nm);dexAdd(S,u.id,'eaten');F.k='downEaten';R.lines.push(`${u.nm} — 쓰러진 채 끌려가서 먹혔다`)}else{u.dur=Math.max(1,u.dur-10);R.back.push(u.nm);F.k='down';F.chg.push('건강 −10')}return}
  /* 確：負けたら相手の兵に輪姦され、戻る40／買い戻し20／戻らない30／死ぬ10。12/18：精神 −15 を足した */const r=rng(S),virg=u.tr.includes('처녀'),sp0=u.st.spi;R.raped=R.raped||[];R.raped.push(u.nm);u.tr=u.tr.filter(t=>t!=='처녀');u.fear=Math.min(100,u.fear+25);u.dur=Math.max(1,u.dur-25);u.useN=(u.useN||0)+5;u.st.spi=Math.max(0,u.st.spi-15);
  if(virg)F.chg.push('처녀 상실');F.chg.push(`정신 −${sp0-u.st.spi}`,'공포 +25','건강 −25');
  if(r<.4){/* 12/18 ユーザー「먹다 남겨진건 팔 다리 썰린거네?」→ 手足を食いちぎられ胴だけで戻る（사지 상실・もう戦えない） */u.int=Math.max(0,u.int-10);u.limbless=1;['귀환자','사지 상실'].forEach(t=>{if(!u.tr.includes(t))u.tr.push(t)});{const D=deckOf(S);for(const k of['f','b','r'])D[k]=D[k].filter(x=>x!==u.u)}F.chg.push('사지 상실','지능 −10');R.back.push(u.nm);F.k='back';R.lines.push(`${u.nm} — 끌려가 마물들에게 돌려지고, 팔다리를 뜯어먹힌 채 몸통만 버려졌다`)}
  else{S.dorm.splice(S.dorm.indexOf(u),1);u.entry=0;if(r<.6){S.ransom=S.ransom||[];S.ransom.push({u,g:Math.round(value(u)*.6+200),d:S.day+7});F.k='ransom';F.g=Math.round(value(u)*.6+200);R.lines.push(`${u.nm} — 끌려가 ${B.foe}의 식료고에 매달렸다. 이레 안에 몸값을 내면 되찾는다`)}else if(r<.9){dexAdd(S,u.id,'eaten');F.k='eaten';F.chg=virg?['처녀 상실']:[];R.lines.push(`${u.nm} — 끌려가서 먹혔다`)}else{R.dead.push(u.nm);dexAdd(S,u.id,'eaten');F.k='dead';F.chg=virg?['처녀 상실']:[];R.lines.push(`${u.nm} — 그 자리에서 산 채로 먹혔다`)}}});
 if(B.over==='win'){S.me.exp+=200*(S.title+1);if(B.def){S.stage=1;S.pending=0;S.raidD=0;S.demons=S.demons||[];S.demons.push({id:'d'+S.title+'a',nm:B.foe,loy:0,seat:null});R.lines.push(`${B.foe}을(를) 사로잡았다 — 간수실로`,`이제 ${CFG.foes[Math.min(S.title,4)][1]}의 영지로 쳐들어갈 수 있다`)}
  else{S.demons.push({id:'d'+S.title+'b',nm:B.foe,loy:50,seat:null,noble:1});{const cr=captFree(S,S.title);if(cr.back.length)R.lines.push(`되찾았다 — ${cr.back.slice(0,5).join(' · ')}${cr.back.length>5?' 외 '+(cr.back.length-5):''}`);if(cr.eaten.length)R.lines.push(`이미 먹혔다 — ${cr.eaten.slice(0,5).join(' · ')}${cr.eaten.length>5?' 외 '+(cr.eaten.length-5):''}`);R.capt=cr}const dk=duelOk(S);S.title++;hostAdd(S,10);S.stage=0;S.raidD=Math.round(30*DF(S).raid)+3*rbL(S,'days');S.cnt={};R.lines.push(`${B.foe}을(를) 꺾었다 — 직속으로 들어온다 (충성 50)`,`작위: ${CFG.titles[S.title]}`);{/* 12/18 §9 A：貴族の財宝と直轄領【案】 */const tg=TREAS*zariK(S);S.gold+=tg;R.treas=tg;R.lines.push(`${B.foe}의 보물고를 털었다 +${tg} G · 직할령 매달 +${DOMG*S.title} G`);const nr=Object.keys(REGION).filter(k=>REGYEAR[k]===eraOf(S)&&eraOf(S)>1&&Math.ceil(S.day/360)<REGYEAR[k]).map(k=>REGION[k].nm);if(nr.length)R.lines.push(`약탈지가 열렸다 — ${nr.join(' · ')}`);R.up={t:S.title,nm:CFG.titles[S.title],treas:tg,dom:zari(S).inc,tcap:Math.round(sortieBase(S)*(zari(S).rc-SEAT[Math.max(0,zariT(S)-1)].rc)),seat:zari(S).id,reg:nr,next:S.title<5?CFG.foes[Math.min(S.title,4)][1]:''}}if(dk){const g=DUELG*S.title,n=30*S.title;S.gold+=g;S.troops.orc=(S.troops.orc||0)+n;R.lines.push(`허가받은 결투 — 진 쪽의 것을 물려받았다: +${g} G · 병사 ${n}`)}else{hostAdd(S,DUELHOST);R.lines.push(`허가 없는 싸움 — 물려받은 것이 없다 · 남은 귀족의 적의 +${DUELHOST}`)}}}
 else if(B.over==='dead'){S.over='작위전에서 간수장이 쓰러졌다.';R.lines.push(S.over)}
 else{/* 撤退 */const bt=B.carry.bait&&find(S,B.carry.bait);if(bt){take(S,bt.u);S.carry.bait=null;if(B.def){S.raidD=10;S.pending=0}R.lines.push(`물러났다 — 미끼로 ${bt.nm}을(를) 남겨 두고 왔다. 빼앗긴 재고는 없다`)}else if(B.def){const n=Math.min(S.jail.length,3+S.title*2);const lost=S.jail.splice(0,n);S.capt=S.capt||[];lost.forEach(u=>S.capt.push({u,t:S.title,d:S.day}));S.raidD=10;S.pending=0;R.lines.push(`물러났다 — 감옥 재고 ${n}마리를 끌려갔다`,'10일 뒤 다시 쳐들어옵니다')}else R.lines.push('물러났다 — 다시 준비해 쳐들어간다')}
 if(B.def)fortSpend(S);addLog(S,`${B.foe}전: ${({win:'승리',dead:'패배',retreat:'후퇴'})[B.over]}`,B.over==='win'?'':'r')}
/* 確 12/17：貴族を倒した時、奪われていた子の一部は取り返せ、一部はもう食われている。
   案：食われている率＝20%＋捕まっていた日数×1%（上限80%）。戻った子は恐怖＋30・耐久−20・「귀환자」。牢が満杯なら囲いへ */
function captEat(c,day){return Math.min(.8,.2+Math.max(0,day-c.d)*.01)}
function captFree(S,t){const back=[],eaten=[],keep=[];(S.capt||[]).forEach(c=>{if(c.t>t){keep.push(c);return}const u=c.u;if(rng(S)<captEat(c,S.day)){eaten.push(u.nm);dexAdd(S,u.id,'eaten');return}
  u.fear=Math.min(100,(u.fear||0)+30);u.dur=Math.max(1,u.dur-20);u.used=1;if(u.tr){u.tr=u.tr.filter(x=>x!=='처녀');if(!u.tr.includes('귀환자'))u.tr.push('귀환자')}if(S.jail.length<jailCap(S))S.jail.push(u);else{u.pen=1;S.pen.push(u)}back.push(u.nm)});S.capt=keep;return{back,eaten}}
function endBattle(S){S.B=null;S.place={}}
/* 看守室：魔族 */
function night(S,id){const d=(S.demons||[]).find(x=>x.id===id);if(!d)return{ok:0};if((d.nightT||0)>now(S))return{ok:0,msg:`아직 부를 수 없습니다 (${left(S,d.nightT)} 남음)`};d.nightT=now(S)+DUR.night;d.nightD=S.day;const g=4;d.loy=Math.min(100,d.loy+g);addLog(S,`${d.nm}와(과) 밤을 보냈다 · 충성 +${g}`);return{ok:1,g,lead:d.loy<50?'마족이 주도하려 합니다':d.loy<80?'주도권이 비슷합니다':'간수장이 주도합니다'}}
function bestow(S,id,uid){const d=(S.demons||[]).find(x=>x.id===id),i=S.dorm.findIndex(u=>u.u===uid);if(!d||i<0)return{ok:0};const u=S.dorm[i],base={o:1,r1:2,r2:3,r3:5,b:10,g:20}[u.t],m=u.t==='g'?5:u.entry||u.aff>=80?4:u.t==='b'?3:2,g=base*m;S.dorm.splice(i,1);if(DMR[u.id])dmOpenK(S,u,'betray');S.dmIds=S.dorm.map(x=>x.u);d.loy=Math.min(100,d.loy+g);d.gift=(d.gift||0)+1;addLog(S,`${u.nm}을(를) ${d.nm}에게 하사했다 · 충성 +${g}`);return{ok:1,g}}
function seat(S,id,s){(S.demons||[]).forEach(d=>{if(d.seat===s)d.seat=null});const d=(S.demons||[]).find(x=>x.id===id);if(!d)return{ok:0};if(d.loy<20)return{ok:0,msg:'충성 20 이상이어야 합니다'};d.seat=d.seat===s?null:s;return{ok:1}}
const loyStage=l=>l>=100?'반려':l>=80?'부하':l>=50?'인정함':l>=20?'값을 재 봄':'패장';
/* ══ 企画にあって未実装だった分（12/16）。数値はすべて案 ══ */
/* 宿舎の席：看守長8 → 男爵15 → 伯爵25（確：席数） */
/* 12/18 ユーザー「레벨별로 숙소가 점점 좋아지게」【案】（「스위트룸은 그거 경매장인데」→ BG14 は경매장・BG15 は VVIP なので使わない。4・5 段は침실の別の一枚で仮 → ユーザー「저것도 대충 그리고」で 5 段とも SVG の手描き（tools/draw_dorm_bg.py） 숙소 단계 1〜5：작위で開き、돈で上げる。席・背景・일과の効き目・開く일과が増える。
   値は各段の合計（累積しない）。背景は仮（現代の部屋の段階絵は要リクエスト） */
const DLV=[{nm:'창고 방',seat:8,g:0,t:0,aff:0,bg:'DR1.webp',open:['meal','spar','rest']},
 {nm:'침실',seat:12,g:4000,t:1,aff:1,bg:'DR2.webp',open:['bath']},
 {nm:'개인실',seat:15,g:10000,t:2,aff:2,dur:5,bg:'DR3.webp',open:['gift']},
 {nm:'고급실',seat:20,g:25000,t:3,aff:3,dur:5,ns:1,bg:'DR4.webp'},
 {nm:'스위트',seat:25,g:60000,t:4,aff:4,dur:8,ns:1,eve:.15,bg:'DR5.webp'}];
const dLv=S=>Math.max(1,Math.min(DLV.length,(S&&S.dlv)||1)),dLvOf=S=>DLV[dLv(S)-1];
function dormCap(S){return dLvOf(S).seat}
function rtOpen(S,k){return DLV.slice(0,dLv(S)).some(L=>(L.open||[]).includes(k))}
function rtNeed(k){const i=DLV.findIndex(L=>(L.open||[]).includes(k));return i<0?null:DLV[i]}
function dormLvUp(S){const l=dLv(S);if(l>=DLV.length)return{ok:0,msg:'최고 단계'};const n=DLV[l];if(S.title<n.t)return{ok:0,msg:CFG.titles[n.t]+' 필요'};if(S.gold<n.g)return{ok:0,msg:'돈이 모자라다'};
 S.gold-=n.g;S.dlv=l+1;bump(S,'dlv');addLog(S,`숙소 확장 → ${n.nm} · 자리 ${n.seat} · −${n.g} G`);return{ok:1,nm:n.nm,lv:l+1}}
/* 看守長の能力 7つ（設定_主人公）。Lvごとに能力点5 */
const MEST={str:'근력',vit:'체력',mag:'마력',agi:'민첩',spi:'정신',lead:'통솔',talk:'화술'};
function meOf(S){const m=S.me;if(!m.st){m.st={};Object.keys(MEST).forEach(k=>m.st[k]=10);m.pt=0;m.ptLv=1}if(m.lv>m.ptLv){m.pt+=(m.lv-m.ptLv)*5;m.ptLv=m.lv}return m}
function meSpend(S,k){const m=meOf(S);if(!MEST[k]||m.pt<=0)return{ok:0,msg:'남은 능력 점수가 없습니다'};m.pt--;m.st[k]++;return{ok:1}}
/* 12/18 §9 A：爵位ごとに습격部隊 +TCAP【案】 */ const RGROW=240; /* 12/23 規模：兵の上限＝（50＋통솔×5＋선봉×10）× その規模の rc。s を省くと今の座の規模 */ const sortieBase=S=>50+meOf(S).st.lead*5+sk(S,'van')*10; function sortieCap(S,s){return Math.round(sortieBase(S)*SEAT[s==null?zariT(S):Math.max(0,Math.min(zariT(S),s))].rc)}
/* 施設長の協力度 0〜100（企画_施設長との関係 §2・§8c）。贈り物＝合計点と合格点（確）、中身は案 */
const HEADS={cook:{nm:'요리장',at:'주방',pass:50,ex:'cook'},troll:{nm:'트롤 대장',at:'마물 둥지',pass:50},smith:{nm:'대장장',at:'제철소',pass:55,ex:'smelt'},lich:{nm:'리치',at:'엑기스 정제소',pass:60,ex:'ext'},queen:{nm:'벌레 여왕',at:'농장',pass:40,ex:'rent'},butcher:{nm:'도축장',at:'도축장',pass:45,ex:'meat'},herd:{nm:'가축지기',at:'가축 우리',pass:35}};
function coopOf(S,k){S.coop=S.coop||{};if((S.demons||[]).some(d=>d.head===k))return 100;return S.coop[k]==null?30:S.coop[k]}
/* 任命（確）：忠誠80の女魔族を施設長に据える。元の魔物は下で働く＝その施設は常に共犯 */
function appoint(S,k,id){const d=(S.demons||[]).find(x=>x.id===id);if(!d||!HEADS[k])return{ok:0};if(d.loy<80)return{ok:0,msg:'충성 80 이상이어야 맡길 수 있습니다'};(S.demons||[]).forEach(x=>{if(x.head===k)x.head=null});d.head=d.head===k?null:k;d.seat=null;addLog(S,`${d.nm}을(를) ${HEADS[k].nm} 자리에 앉혔다`);return{ok:1,nm:d.nm}}
function ransomPay(S,i){const L=S.ransom||[],r=L[i];if(!r)return{ok:0};if(S.gold<r.g)return{ok:0,msg:'자금이 부족합니다'};if(S.dorm.length>=dormCap(S))return{ok:0,msg:'숙소에 빈자리가 없습니다'};S.gold-=r.g;S.dorm.push(r.u);L.splice(i,1);addLog(S,`${r.u.nm}을(를) 몸값 ${r.g} G에 되찾았다`);return{ok:1,nm:r.u.nm,id:r.u.id}}
function ransomDay(S){S.ransom=(S.ransom||[]).filter(r=>{if(S.day>r.d){addLog(S,`${r.u.nm} — 몸값 기한이 지났다. 돌아오지 않는다`,'r');return false}return true})}
function coopAdd(S,k,n){S.coop=S.coop||{};S.coop[k]=Math.max(0,Math.min(100,coopOf(S,k)+n))}
const coopStage=c=>c>=80?'공범':c>=60?'한패':c>=40?'보통':c>=20?'냉담':'적의';
const coopMult=c=>c>=80?1.2:c>=60?1.1:c<20?.8:1;
function giftScore(S,u,hk){const H=HEADS[hk],L=[],add=(n,t)=>{if(n)L.push([t,n])},h=t=>has(u,t),dev=(u.part.mouth+u.part.breast+u.part.vag+u.part.anal)/4,sum=u.st.str+u.st.vit+u.st.mag+u.st.agi+u.st.spi;
 add({o:0,r1:5,r2:10,r3:20,b:40,g:60}[u.t],'등급');if(u.dur>=80)add(5,'내구 80 이상');if(S.day-u.in<=3&&!u.used)add(10,'새것');if(u.used)add(-15,'쓰던 것');if(u.dur<u.durMax*.5)add(-15,'흠');if(u.empty)add(-20,'텅 빔');if(u.ribbon)add(3,'리본');
 const T={cook:()=>{add(h('살집')?15:0,'살집');add(h('거유')?10:0,'거유');add(h('처녀')?10:0,'처녀');add(h('유명인')?10:0,'유명인');add(u.int<40?5:0,'지능 낮음');add(h('가녀림')?-15:0,'가녀림');add(h('허약')?-5:0,'허약');add(u.t==='o'?-20:0,'주황')},
  troll:()=>{add(Math.min(20,Math.round(u.dur/5)),'내구');add(Math.min(10,Math.round(u.st.vit/10)),'체력');add(u.obe>=50?5:0,'조련 50');add(h('튼튼')?15:0,'튼튼');add(h('울보')?10:0,'울보');add(h('꿋꿋')?10:0,'꿋꿋');add(h('장신')?5:0,'장신');add(u.used?-10:0,'쓰던 것은 더 싫어함');add(h('허약')?-20:0,'허약')},
  smith:()=>{add(Math.min(25,Math.round(u.st.mag/4)),'마력');add(u.st.vit>=60?5:0,'체력 60');add(h('고마나')?15:0,'고마나');add(h('유명인')?10:0,'유명인');add(h('허약')?-20:0,'허약');add(u.st.mag<20?-10:0,'마력 낮음')},
  lich:()=>{add(Math.min(20,Math.round(u.int/5)),'지능');add(h('유명인')?15:0,'유명인');add(h('총명')?10:0,'총명');add(h('처녀')?5:0,'처녀');add(h('무지')?-10:0,'무지');add(u.empty?-10:0,'텅 빈 것은 더 싫어함')},
  queen:()=>{add(Math.min(20,Math.round(u.obe/5)),'조련');add(h('순종')?10:0,'순종');add(h('다산')?10:0,'다산');add(u.obe>=80?10:0,'절대 복종');add(h('소형')?5:0,'소형');add(h('반항')?-15:0,'반항')},
  butcher:()=>{add(h('살집')?15:0,'살집');add(h('거유')?15:0,'거유');add(h('장신')?10:0,'장신');add(h('유명인')?15:0,'유명인');add(h('가녀림')?-15:0,'가녀림');add(h('소형')?-10:0,'소형')},
  herd:()=>{add(Math.min(20,Math.round(u.obe/5)),'조련');add(u.int>=40&&u.int<70?5:0,'지능 중간');add(h('순종')?15:0,'순종');add(h('울보')?5:0,'울보');add(h('다산')?10:0,'다산');add(h('소형')?5:0,'소형');add(u.t==='r3'?-20:0,'고급은 부담');add(h('반항')?-20:0,'반항');add(h('꿋꿋')?-10:0,'꿋꿋')}};
 T[hk]();add(sk(S,'eye')*3,'감식안');S.giftM=S.giftM||{};const m=Math.floor((S.day-1)/30),n=S.giftM[hk]&&S.giftM[hk].m===m?S.giftM[hk].n:0,pass=H.pass+n*10+(feastOn(S,hk)?10:0),score=L.reduce((a,x)=>a+x[1],0);return{score,pass,ok:score>=pass,L,n,dev,sum}}
function gift(S,uid,hk){const u=find(S,uid)||S.dorm.find(x=>x.u===uid);if(!u||!HEADS[hk])return{ok:0,msg:'없음'};if(u.t==='b'||u.t==='g')return{ok:0,msg:'시설장에게는 주황 · 빨강 등급만 선물할 수 있습니다'};
 const q=giftScore(S,u,hk),H=HEADS[hk],m=Math.floor((S.day-1)/30);if(!take(S,uid)){const i=S.dorm.indexOf(u);if(i>=0)S.dorm.splice(i,1)}S.giftM[hk]={m,n:q.n+1,feast:feastOn(S,hk)||(S.giftM[hk]&&S.giftM[hk].m===m&&S.giftM[hk].feast)};let d,back='';dexAdd(S,u.id,'gift');const fx=feastOn(S,hk)?2:1;
 if(q.ok){d=Math.min(12,4+Math.floor((q.score-q.pass)/10))*fx;coopAdd(S,hk,d);if(rng(S)<(q.score-q.pass)*.02+(fx>1?.3:0))back=returnGift(S,hk);addLog(S,`${H.nm}에게 ${u.nm}을(를) 보냈다 — 합격 (${q.score}/${q.pass}) · 협력 +${d}`)}
 else{d=-Math.min(8,2+Math.floor((q.pass-q.score)/10));coopAdd(S,hk,d);addLog(S,`${H.nm}에게 ${u.nm}을(를) 보냈다 — 불합격 (${q.score}/${q.pass}) · 그 자리에서 먹혔다 · 협력 ${d}`,'r')}
 return{ok:1,pass:q.ok,d,score:q.score,need:q.pass,nm:u.nm,id:u.id,back}}
function bribe(S,hk){const c=100+coopOf(S,hk)*5;if(S.gold<c)return{ok:0,msg:`뇌물 비용이 부족합니다 (필요: ${c} G)`};S.gold-=c;coopAdd(S,hk,5);addLog(S,`${HEADS[hk].nm}에게 뇌물 −${c}G · 협력 +5`);return{ok:1,c}}
const bribeCost=(S,hk)=>100+coopOf(S,hk)*5;
/* 牢が攻められた時に来る施設長の私兵（協力度60〜＝3割、80〜＝半分）。戦力に足す数 */
function allyPower(S){return Object.keys(HEADS).reduce((a,k)=>{const c=coopOf(S,k);return a+(c>=80?60:c>=60?35:0)},0)}
/* 満月の発情期（確：満月から3日・あてがわないと暴走・量は毎回変わる。Lv5から）。数は案 */
function moonOn(S){return S.moonD<=0&&S.me.lv>=5}
function moonBase(S){const l=S.me.lv;return l>=30?1000:l>=20?500:l>=10?250:100}
function moonOf(S){if(!S.moon||S.moon.d!==S.day){const r=rng(S),k=r<.25?.5:r<.7?1:r<.9?1.6:r<.98?1.2:3,sp=Math.min(.5,meOf(S).st.spi/400);S.moon={d:S.day,need:Math.round(moonBase(S)*k*(.8+rng(S)*.4)*(1-sp)*(1-sk(S,'moon')*.1)),got:0,who:[],k}}return S.moon}
const moonNm=k=>k<=.5?'흐린 달':k>=3?'붉은 달':k>=1.6?'밝은 달':'보름달';
function moonCap(u){return Math.round(u.dur*(1+(u.part.mouth+u.part.breast+u.part.vag+u.part.anal)/400))}
function moonGive(S,uid){if(!moonOn(S))return{ok:0,msg:'보름밤이 아닙니다'};const M=moonOf(S),lackN=M.need-M.got;if(lackN<=0)return{ok:0,msg:'오늘 밤 필요한 양은 이미 채웠습니다'};
 const d=(S.demons||[]).find(x=>x.id===uid);if(d){if(M.who.includes(d.nm))return{ok:0,msg:'오늘 밤에는 이미 불렀습니다'};M.got+=Math.round(M.need*.6);d.loy=Math.min(100,d.loy+12);M.who.push(d.nm);addLog(S,`보름밤 — ${d.nm}와(과) 보냈다 · 충성 +12`);return{ok:1,nm:d.nm,demon:1}}
 const inDorm=S.dorm.find(x=>x.u===uid),u=inDorm||find(S,uid);if(!u)return{ok:0,msg:'없음'};const cap=moonCap(u),use=Math.min(cap,lackN);M.got+=use;M.who.push(u.nm);dexAdd(S,u.id,'moon');u.used=1;if(u.tr)u.tr=u.tr.filter(t=>t!=='처녀');
 u.dur=Math.max(0,Math.round(u.dur*(1-use/cap)));if(u.dur<=0){if(inDorm)S.dorm.splice(S.dorm.indexOf(u),1);else take(S,uid);addLog(S,`보름밤 — ${u.nm}은(는) 버티지 못했다`,'r');return{ok:1,nm:u.nm,id:u.id,dead:1,use}}
 if(inDorm){u.aff=Math.min(100,u.aff+15);u.obe=Math.min(100,u.obe+10)}if(!has(u,'늑대의 냄새'))(u.tr=u.tr||[]).push('늑대의 냄새');addLog(S,`보름밤 — ${u.nm}이(가) 받아냈다 (${use})`);return{ok:1,nm:u.nm,id:u.id,use}}
/* 満月に囲いの「数」の子をあてがう（確 L364：消耗品は魔物の発情処理などに使い潰す用途・設定§7-2 オレンジを数で使い潰す）。牢を通さず n 匹。
   1匹が受けられる量＝等級の耐久×囲いの状態（案）。受け切った子は死ぬ＝数が減る。最後の1匹が受け残した時は生きて囲いに残る */
function moonPenCap(S,t){return Math.max(1,Math.round(CFG.tier[t].dur*penCond(S,t)/100))}
function moonBulk(S,GD,t,id,n){if(!moonOn(S))return{ok:0,msg:'보름밤이 아닙니다'};const B=bulkOf(S),M=moonOf(S);n=Math.min(n||1,B[t]||0);if(n<=0)return{ok:0,msg:'묶어 둔 게 없습니다'};if(M.got>=M.need)return{ok:0,msg:'오늘 밤 필요한 양은 이미 채웠습니다'};
 const cap=moonPenCap(S,t),m=penMix(S,GD,t);let dead=0,used=0,use=0;for(let i=0;i<n&&M.got<M.need;i++){const x=Math.min(cap,M.need-M.got);M.got+=x;use+=x;used++;if(x>=cap){dead++;B[t]--;const k=id&&m[id]?id:Object.keys(m).sort((a,b)=>m[b]-m[a])[0];if(k&&m[k]&&!--m[k])delete m[k]}}
 const h=(pool(GD)[t]||[]).find(x=>x.id===id);M.who.push(`${CFG.tier[t].nm} ${used}마리`);if(h)dexAdd(S,h.id,'moon');addLog(S,`보름밤 — ${CFG.tier[t].nm} ${used}마리${dead?` · ${dead}마리가 버티지 못했다`:''}`,dead?'r':'');return{ok:1,n:used,dead,use,id:h&&h.id,t}}
/* 画面用：選んだ順にあてがった時の見積もり（状態は変えない）。picks＝{k:'u',u}（牢・囲い・宿舎の1匹）／{k:'d',id}（女魔族）／{k:'p',t,id,n}（囲いの数） */
function moonPlan(S,picks){const M=moonOf(S);let got=M.got;const L=(picks||[]).map(p=>{const lack=Math.max(0,M.need-got);
  if(p.k==='d'){const use=lack>0?Math.round(M.need*.6):0;got+=use;return{use,dead:0,demon:1}}
  if(p.k==='p'){const cap=moonPenCap(S,p.t);let use=0,dead=0,n=0;for(let i=0;i<(p.n||1)&&got<M.need;i++){const x=Math.min(cap,M.need-got);got+=x;use+=x;n++;if(x>=cap)dead++}return{use,dead,n,cap}}
  const u=S.dorm.find(x=>x.u===p.u)||find(S,p.u);if(!u)return{use:0,dead:0};const cap=moonCap(u),use=Math.min(cap,lack);got+=use;return{use,cap,dead:use>=cap&&use>0?1:0,left:Math.round(u.dur*(1-use/cap))}});
 return{need:M.need,got0:M.got,got,L}}
function moonNight(S,R){if(!moonOn(S))return;S.day--;const M=moonOf(S);S.day++;if(M.got>=M.need){R.notes.push(`보름밤 — 채웠다 (${M.got}/${M.need})`);return}
 const n=Math.max(1,Math.round((3+ri(S,0,7))*(1-M.got/M.need))),dead=[];for(let i=0;i<n;i++){const L=S.jail.length?S.jail:S.pen;if(!L.length)break;dead.push(L.splice(ri(S,0,L.length-1),1)[0].nm)}
 R.notes.push(`보름밤 — 모자랐다 (${M.got}/${M.need}). 간수장이 날뛰어 ${dead.length}마리가 죽었다${dead.length?': '+dead.slice(0,4).join(' · ')+(dead.length>4?' …':''):''}`)}
/* 真実段階 0〜3 と宿舎のテレビ・英雄消し（確 12/15）。率は案 */
const TRUTH=['모름','의심함','알아챔','다 앎'],ACC=[0,.1,.25,.4];
const NEWS=[S=>`협회 회견 — 「실종 헌터 수색은 계속된다」`,S=>S.karma>=40?'유족 인터뷰 — 「협회는 아무것도 알려 주지 않는다」':'협회장과 재벌의 회식 사진',S=>'순직 보도 — 지난달 실종자 전원 「순직」 처리',S=>'랭크 말소 공고 — 돌아오지 않은 헌터의 등록이 지워졌다',S=>'새 영웅 소개 — 빈자리에 신인이 섰다'];
const ERASE=['행방불명 보도','독단 행동이었다는 발표','과거 의혹 기사','랭크 박탈','유족에게 배상 청구','새 영웅 등장','아무도 찾지 않는다'];
function tvDay(S,R){S.tv=S.tv==null?1:S.tv;[...S.jail,...S.dorm].forEach(u=>{if((u.t==='b'||u.t==='g')&&(u.erase||0)<7){u.erase=(u.erase||0)+1;const inD=S.dorm.includes(u);if(inD&&S.tv){u.truth=Math.min(3,(u.truth||0)+(u.erase%3===0?1:0));u.hate=Math.min(100,u.hate+4)}if(u.erase===7){u.erased=1;R.notes.push(`${u.nm} — 영웅 지우기가 끝났다. 세상은 잊었다 (협회 쪽 값 −20% · 호감이 더 잘 오른다)`)}else if(inD&&S.tv)addLog(S,`TV — ${u.nm}: ${ERASE[u.erase-1]}`)}});
 if(!S.tv||!S.dorm.length)return;const n=NEWS[ri(S,0,NEWS.length-1)](S);S.news=n;let up=0;S.dorm.forEach(u=>{if(!u.empty&&(u.truth||0)<3&&rng(S)<.12){u.truth=(u.truth||0)+1;u.hate=Math.min(100,u.hate+8);up++}});addLog(S,`TV — ${n}${up?` · ${up}마리가 뭔가 알아챘다`:''}`)}
function setTv(S,on){S.tv=on?1:0;return{ok:1}}
/* 協会の使者 3人（物語_全体 序章〜1年目前半）。1人目は固定、2人目から「聞く／聞かない」 */
const ENVOY=[{d:6,nm:'협회의 사자 — 첫 번째',fix:1,v:1},{d:36,nm:'협회의 사자 — 두 번째',v:2},{d:66,nm:'협회의 사자 — 세 번째',v:3}];
/* 確：使者は月1回。何人処分しても次が来る。密約は最短2か月目 */function envOf(i){return ENVOY[i]||{d:66+30*(i-2),nm:'협회의 사자',v:2+(i%2)}}
/* 協会の使者は女 3 人（12/14 確）。密約を結んだ人（2 人目か 3 人目）がその後も窓口として来る。密約の前は 今来ている／最後に来た人。
   12/22 ユーザー「협회사자 쟤 아냐… 사자도 3명임」「사자이벤트도 CG가 있는거임」→ 黒い背広の男（N03_envoy）は使者ではない。使者の場面は cg/x_envoy の絵を使う */
const envV=S=>S.pact?(S.pactV===3?3:2):envOf(Math.max(0,(S.env||0)-1)).v;
function envoyDay(S){if(S.event||S.pact)return;S.env=S.env||0;const E=envOf(S.env);if(E&&S.day>=E.d){S.event={t:'envoy',i:S.env,sta:100,terms:0,n:0};S.env++}}
/* 確：1人目は固定で粉砕機。2人目から ①すぐ処分（金なし・魔王軍+4）②拷問で交渉（1回 体力−25・条件+7%、最大28%、3回目で秘密、体力0で死亡＝条件も消える）③解放＝密約。3人目だけ汎用とのレズ（体力−10・条件+4%） */
function envoy(S,ch,uid){const e=S.event;if(!e||e.t!=='envoy')return{ok:0};const E=envOf(e.i);if(e.sta==null){e.sta=100;e.terms=0;e.n=0}if(ch==='hear')ch='release';
 if(E.fix||ch==='kill'){S.event=null;S.troops.gob=(S.troops.gob||0)+4;addLog(S,`${E.nm} — ${E.fix?'분쇄기로 보냈다':'처분했다'} · 고블린 +4`);return{ok:1,end:E.fix?'grind':'kill',v:E.v}}
 if(ch==='release'){S.event=null;S.pact=1;S.pactV=E.v;S.terms=e.terms;S.rel=0;S.relSeen=0;S.pactDay=S.day;addLog(S,`${E.nm} — 밀약을 맺었다${e.terms?` · 협회 쪽 값 +${e.terms}%`:''}`);return{ok:1,end:'pact',terms:e.terms,v:E.v}}
 const die=()=>{S.event=null;gmv(S,'karma',(2),'협회 사절이 죽었다');addLog(S,`${E.nm} — 버티지 못하고 죽었다 · 카르마 +2`,'r');return{ok:1,end:'dead',v:E.v,n:e.n}};
 if(ch==='lez'){if(E.v!==3)return{ok:0};const g=S.jail.find(u=>u.u===uid)||S.jail.find(u=>u.t!=='b'&&u.t!=='g'&&!u.named);if(!g)return{ok:0,msg:'감옥에 범용 히로인이 없습니다'};e.lez=(e.lez||0)+1;e.sta-=10;e.terms=Math.min(28,e.terms+4);if(e.sta<=0)return die();return{ok:1,lez:e.lez,sta:e.sta,terms:e.terms,v:E.v,g}}
 if(ch==='torture'){e.n++;e.sta-=25;e.terms=Math.min(28,e.terms+7);let sec=0;if(e.n===3&&!e.sec){e.sec=1;sec=1;S.secrets=(S.secrets||0)+1}if(e.sta<=0)return die();return{ok:1,n:e.n,sta:e.sta,terms:e.terms,sec,v:E.v}}
 return{ok:0}}
/* 地上への出撃（確：ギルドの縄張り＝出撃地域、ふだんは自動）。数は案（シミュ：捕獲＝兵÷12、損害3〜30%） */
const REGION={port:{nm:'항구 창고가',g:'비색의 송곳니',en:'창병',pw:60,k:.5,tier:[50,35,12,3,0]},plant:{nm:'공장 지대',g:'금성 중공',en:'사수',pw:120,k:.5,tier:[40,38,17,5,0]},univ:{nm:'대학가',g:'금성 중공',en:'사수',pw:220,k:1,tier:[25,40,25,9,1]},night:{nm:'환락가',g:'야타가라스',en:'기병',pw:350,k:1,tier:[20,35,30,13,2]},office:{nm:'업무 지구',g:'백은 · 성광',en:'창병',pw:600,k:1.5,tier:[10,30,35,20,5]},branch:{nm:'협회 지부 앞',g:'백은 · 협회',en:'기병',pw:1000,k:4,tier:[0,20,40,30,10]}};
function sortiePlan(S,s){const cap=sortieCap(S,s);let left=cap;const P={};Object.keys(TROOP).sort((a,b)=>TROOP[b].p-TROOP[a].p).forEach(k=>{const n=Math.min(left,S.troops[k]||0);if(n>0){P[k]=n;left-=n}});return{P,n:cap-left,cap}}
function sortieQ1(S,rk,s){const R=REGION[rk],Z=SEAT[s],{P,n,cap}=sortiePlan(S,s);let pw=0;for(const k in P)pw+=P[k]*TROOP[k].p*tqOf(S,k)*((AFF[TROOP[k].ty]||{})[R.en]||1);pw*=(1+(S.me.blood||[]).length*.02)*(1+.06*rbL(S,'pow'));/* 12/18 §9 A：地域の敵の伸びを 1+日/90 → 1+日/240（爵位で開いた地域へ行けるように）【案】 */const foe=Math.round(R.pw*(1+(S.day-1)/RGROW)*(1+guildOf(S,R.g)/40)*(regOpen(S,rk)?1:2.5)*coalMult(S,rk)*Z.rf),r=pw/Math.max(1,foe),rat=rationOf(S)>0?1:0,loss=(r>=1.5?.03:r>=1?.08:r>=.7?.15:.3)*(rat?.75:1),cm=(r>=1.5?1.4:r>=1?1:r>=.7?.5:0)*(1+sk(S,'hunt')*.1);return{P,n,cap,pw:Math.round(pw),foe,r,loss,cm,cap0:Math.round(n/36*cm*(1+.15*rbL(S,'cap'))),rat,coal:coalMult(S,rk),s,sn:Z.rs,nb:Z.nb}}
/* 規模は選べる（S.rscale）。選んでいなければ 一番多くさらえる規模を自動で（同じなら 失う兵の少ない方）＝位だけ上がって襲えなくなる事が無い */
function sortieQuote(S,rk,s){const T=zariT(S);if(s==null)s=S.rscale;if(s!=null&&s>=0)return{...sortieQ1(S,rk,Math.min(T,s|0)),auto:0,sMax:T};let b=null;for(let i=T;i>=0;i--){const q=sortieQ1(S,rk,i);if(!b||q.cap0>b.cap0||(q.cap0===b.cap0&&q.n*q.loss<b.n*b.loss))b=q}return{...b,auto:1,sMax:T}}
function sortieScale(S,s){S.rscale=(s==null||s<0||s==='')?null:Math.max(0,Math.min(zariT(S),s|0));return{ok:1,s:S.rscale}}
function sortie(S,GD,rk,A){const R=REGION[rk];if(!R)return{ok:0};if(A&&A.k){const ae=aimOk(S,GD,A);if(ae)return{ok:0,msg:ae}}if((S.sortieT||0)>now(S))return{ok:0,msg:`부대가 아직 복귀하지 않았습니다 (${left(S,S.sortieT)} 남음)`};const q=sortieQuote(S,rk);if(!q.n)return{ok:0,msg:'보낼 병력이 없습니다'};
 S.sortieT=now(S)+360;if(q.rat)rationUse(S,1);let lost=0,nb=0,ng=0,used=0;if(S.bulkOn){used=Math.min(2,bulkOf(S).o);S.bulk.o-=used}for(const k in q.P){const d=Math.round(q.P[k]*q.loss*(.7+rng(S)*.6));S.troops[k]-=d;lost+=d}const Pp=pool(GD),got=[],ks=['o','r1','r2','r3','b'];let nbm=0;
 for(let i=0;i<q.cap0;i++){let r=rng(S)*100,t='o';for(let j=0;j<5;j++){if(r<R.tier[j]){t=ks[j];break}r-=R.tier[j]}if(t!=='b'&&rng(S)<.03*rbL(S,'named'))t='b';if(t==='b'){const free=(Pp.b||[]).filter(h=>!S.taken[h.id]);if(!free.length||nbm>=q.nb)t='r3'}let list=Pp[t]||Pp.r1;if(t==='b')list=list.filter(h=>!S.taken[h.id]);if(S.bulkOn&&t!=='b'){penAdd(S,t,1);nb++;if(t!=='o')ng++;continue}const h=list[ri(S,0,list.length-1)],u=makeUnit(S,h);if(t==='b')nbm++;
  if(t==='o'&&S.pen.length<penCap(S)){u.pen=1;S.pen.push(u);got.push(u)}else if(t!=='o'&&S.jail.length<jailCap(S)){S.jail.push(u);got.push(u);if(t==='b')S.taken[h.id]=1}else if(S.bulkOn&&t==='b'){u.pen=1;S.pen.push(u);got.push(u);S.taken[h.id]=1}}
 let aimU=null;if(A&&AIM[A.k]){S.gold-=aimG(S,A.k);aimU=aimPick(S,GD,A);got.push(aimU);addLog(S,`노리고 간 ${AIM[A.k].nm} — ${aimU.nm}`)}
 gmv(S,'karma',(R.k*(got.length+nb?1:.3)*(1-sk(S,'dark')*.15)),'약탈');S.guild=S.guild||{};S.guild[R.g]=(S.guild[R.g]||0)+got.length;const c0=coalOf(S);(REGG[rk]||[]).forEach((g,i)=>alertAdd(S,g,i?ALSUB:ALUP));const c1=coalOf(S),cnew=c1.on&&c1.n>(c0.on?c0.n:1);addLog(S,`${R.nm} 습격 — ${got.length+nb}마리 잡음 · 병력 −${lost} · 카르마 +${R.k}`);if(cnew)addLog(S,`${c1.L.map(g=>GUILDS[g].nm).join(' · ')} — 연합했다 (상대 전력 ×${c1.m})`,'r');check(S);return{ok:1,got,lost,r:q.r,nm:R.nm,bulk:nb,gen:ng,used,rat:q.rat,coal:c1.on?c1.L:null,cnew,aim:aimU,s:q.s,sn:q.sn,n:q.n}}
/* 製錬＝装備（確：3枠・一番高い能力で種類が決まる・銘入り）。値＝合計÷5（案） */
const GSLOT={w:'무기',a:'방어구',c:'장신구'};
function smelt(S,uid){const u=find(S,uid);if(!u)return{ok:0,msg:'없음'};const st=u.st,hi=Object.keys(st).sort((a,b)=>st[b]-st[a])[0],sl=hi==='str'||hi==='agi'?'w':hi==='mag'?'c':'a',sum=st.str+st.vit+st.mag+st.agi+st.spi,v=Math.max(1,Math.round(sum/5*coopMult(coopOf(S,'smith'))*pairMult(S,u))),named=u.t==='b'||u.t==='g';
 take(S,uid);bump(S,'smelt');dexAdd(S,u.id,'smelt');const it={i:S.uid++,k:'gear',sl,v,nm:named?`${u.nm}의 ${GSLOT[sl]}`:`${SNM[hi]||hi} ${GSLOT[sl]}`,g:v*12,named,from:u.nm,up:0};S.items.push(it);coopAdd(S,'smith',1);addLog(S,`${u.nm}을(를) 용광로에 넣었다 → ${it.nm} (+${v})`);return{ok:1,it,nm:u.nm,id:u.id}}
function equip(S,uid,iid){const u=S.dorm.find(x=>x.u===uid),i=S.items.findIndex(x=>x.i===iid);if(!u||i<0)return{ok:0};const it=S.items[i];if(it.k!=='gear')return{ok:0};u.gear=u.gear||{};S.items.splice(i,1);if(u.gear[it.sl])S.items.push(u.gear[it.sl]);u.gear[it.sl]=it;return{ok:1}}
function unequip(S,uid,sl){const u=S.dorm.find(x=>x.u===uid);if(!u||!u.gear||!u.gear[sl])return{ok:0};S.items.push(u.gear[sl]);delete u.gear[sl];return{ok:1}}
const gearOf=u=>Object.values(u.gear||{}).reduce((a,x)=>a+x.v,0);
/* 宿舎＝陳列棚：1匹ごとの今の値打ち4つ（確） */
function worth(S,u){const base={o:1,r1:2,r2:3,r3:5,b:10,g:20}[u.t],m=u.t==='g'?5:u.entry||u.aff>=80?4:u.t==='b'?3:2;return{power:power(u),lend:u.t==='o'?0:lendPrice(S,u,'banquet'),bestow:base*m,trib:CFG.tier[u.t].trib}}
/* 同室とヤンデレ（確 12/15）。2人1部屋＝宿舎の並び順で2匹ずつ。洗脳段階＝真実2以上かつ好感60以上（案） */
function mateOf(S,u){const i=S.dorm.indexOf(u);return i<0?null:S.dorm[i%2?i-1:i+1]||null}
const washed=u=>(u.truth||0)>=2&&u.aff>=60;
function yanRate(S,u){const m=mateOf(S,u);if(!m||!washed(m))return 0;return Math.min(.9,.2+(m.t===u.t?.2:0)+Math.max(0,(m.truth||0)-(u.truth||0))*.1+(m.yan?.2:0))}
function twoOne(S,uid){const u=S.dorm.find(x=>x.u===uid),m=u&&mateOf(S,u);if(!m)return{ok:0,msg:'같은 방을 쓰는 히로인이 없습니다'};if((u.busyT||0)>now(S)||(m.busyT||0)>now(S))return{ok:0,msg:'두 히로인 모두 대기 중이어야 합니다'};const p=yanRate(S,u);u.busyT=m.busyT=now(S)+DUR.cond;u.aff=Math.min(100,u.aff+6);m.aff=Math.min(100,m.aff+6);
 if(p&&rng(S)<p){S.dorm.splice(S.dorm.indexOf(u),1);m.aff=100;m.yan=1;addLog(S,`${m.nm}이(가) 같은 방 ${u.nm}을(를) 죽였다`,'r');return{ok:1,kill:1,nm:u.nm,id:u.id,by:m.nm}}addLog(S,`${u.nm} · ${m.nm} — 둘을 함께 불렀다 · 호감 +6`);return{ok:1,nm:u.nm,by:m.nm}}
/* 施設の防衛（確：自動で守る。プレイヤーは支援を送るだけ）。30日目から20日ごと（案） */
/* 12/17 確（ユーザー「あちこち襲撃するほどギルド同士で来る」）＝相手の側の連合。数は全部 案。
   警戒 0〜100（ギルドごと）：襲った地域の主ギルド +20・相方 +10、1日 −2。30 以上＝出動。
   出動が2つ以上＝連合：連合に入ったギルドの縄張りは相手 ×(1＋0.25×(数−1))。施設への討伐隊も同じ倍率で、10日ごとに来る（ふだん20日）。追い返すと参加ギルドの警戒 −20。
   1つの地域だけを叩けば、その地域のギルドしか出動しない（共同の縄張り＝業務地区・支部前は相方も半分ずつ上がる）。 */
const GUILDS={fang:{nm:'비색의 송곳니',g:'비',kinds:['h_sw','h_bk']},gold:{nm:'금성 중공',g:'금',kinds:['h_gn','h_mc','h_dr']},crow:{nm:'야타가라스',g:'야',kinds:['h_nj','h_bw']},silver:{nm:'백은 기사단',g:'백',kinds:['h_sh','h_cv']},holy:{nm:'성광 교회',g:'성',kinds:['h_pr','h_sh']},assoc:{nm:'헌터 협회',g:'협',kinds:['h_sw','h_bw','h_mg']}};
const REGG={port:['fang'],plant:['gold'],univ:['gold'],night:['crow'],office:['silver','holy'],branch:['silver','assoc']};
const ALUP=20,ALSUB=10,ALDEC=2,ALON=30,COALM=.25,ALWIN=20;
const alertOf=(S,g)=>Math.round((S.galert&&S.galert[g])||0);
function alertAdd(S,g,n){S.galert=S.galert||{};S.galert[g]=Math.max(0,Math.min(100,(S.galert[g]||0)+n))}
function coalOf(S){const L=Object.keys(GUILDS).filter(g=>alertOf(S,g)>=ALON).sort((a,b)=>alertOf(S,b)-alertOf(S,a));return{L,n:L.length,on:L.length>=2,m:L.length>=2?1+COALM*(L.length-1):1}}
function coalMult(S,rk){const c=coalOf(S);return c.on&&(REGG[rk]||[]).some(g=>c.L.includes(g))?c.m:1}
function alertDay(S){if(!S.galert)return;const was=coalOf(S).on;for(const g in S.galert)S.galert[g]=Math.max(0,S.galert[g]-ALDEC);if(was&&!coalOf(S).on)addLog(S,'길드 연합이 흩어졌다')}
function fdefDay(S){const c=coalOf(S);if(S.event||S.pending||S.day<30||(S.day%20!==10&&!(c.on&&S.day%10===0)))return;const ks=Object.keys(HEADS);S.event={t:'fdef',hk:ks[ri(S,0,ks.length-1)],pw:Math.round(120*(1+S.day/60)*c.m*zari(S).rf),by:c.on?c.L.slice():c.L.slice(0,1)}}
function fdef(S,ch){const e=S.event;if(!e||e.t!=='fdef')return{ok:0};S.event=null;const H=HEADS[e.hk];if(ch!=='send'){coopAdd(S,e.hk,-5);addLog(S,`${H.at} 습격 — 지원을 보내지 않았다 · 협력 −5`,'r');return{ok:1,line:`${H.nm} 협력 −5`}}
 const mine=Object.keys(TROOP).reduce((a,k)=>a+(S.troops[k]||0)*TROOP[k].p*tqOf(S,k),0)*.3*(seatOn(S,'home')?1.5:1)*(1+fortOf(S)/200),win=mine>=e.pw;fortSpend(S);if(win)(e.by||[]).forEach(g=>alertAdd(S,g,-ALWIN));let lost=0;Object.keys(TROOP).forEach(k=>{if(!(S.troops[k]>0))return;const d=Math.round(S.troops[k]*.3*(win?.05:.15));S.troops[k]-=d;lost+=d});coopAdd(S,e.hk,win?8:3);addLog(S,`${H.at} 지원 — ${win?'방어 성공':'돌파당함'} · 병력 −${lost} · 협력 +${win?8:3}`,win?'':'r');return{ok:1,win,line:`${H.at} — ${win?'방어 성공':'돌파당함'} · 병력 −${lost} · ${H.nm} 협력 +${win?8:3}`}}
const guildOf=(S,g)=>(S.guild&&S.guild[g])||0;
/* ══ 企画の残り（12/16 その3）。数値はすべて案 ══ */
/* 看守長のスキル 5系統×3つ×3段（設定_主人公）。Lvごとに1点 */
const SKILL={hunt:['인랑','추격','약탈 포획 수 +10%'],moon:['인랑','보름의 광란','보름밤에 필요한 양 −10%'],pack:['인랑','무리','레벨이 오를 때 늑대인간 +1'],
 glut:['포식','대식','먹어서 얻는 경험치 +15%'],taste:['포식','미식','먹을 때마다 능력 하나 +1 (단계만큼의 확률 ×30%)'],raw:['포식','생식','보름밤에 먹으면 경험치 +50%'],
 tame:['간수','조련술','조련 값 −10%'],eye:['간수','감식안','선물 점수 +3'],keep:['간수','사육','먹이 값 −10%'],
 deal:['밀약','흥정','협회 쪽 값 +3%'],tie:['밀약','인맥','협회 접대 때 관계 +1 더'],dark:['밀약','뒷거래','약탈로 오르는 카르마 −15%'],
 van:['지휘','진두','약탈 병력 +10'],supply:['지휘','병참','부대 유지비 −5%'],tact:['지휘','전술','방어전 본대 전력 +5%']};
function sk(S,k){return(S.me.sk&&S.me.sk[k])||0}
function skPt(S){const m=S.me;m.sk=m.sk||{};return Math.max(0,m.lv-1-Object.values(m.sk).reduce((a,b)=>a+b,0))}
function skUp(S,k){if(!SKILL[k])return{ok:0};if(skPt(S)<=0)return{ok:0,msg:'남은 스킬 점수가 없습니다'};if(sk(S,k)>=3)return{ok:0,msg:'3단계까지'};S.me.sk[k]=sk(S,k)+1;return{ok:1}}
const BLOOD={방패:'철의 가죽',검:'일섬',활:'먼 눈',술:'식 먹기',유:'낫는 몸',패:'그림자 걸음',창:'꿰는 송곳니'};
/* 三階級と高級貸し出し5種（企画_派遣の三階級）。芸妓＝宿舎・知能70以上・服従50以上 */
function rankOf(S,u){return S.dorm.includes(u)?(u.int>=70&&u.obe>=50?'예기':'창기'):'창기'}
const HILEND={pick:{nm:'하룻밤 지명',m:.10,days:1,wear:5},soiree:{nm:'야회 동반',m:.25,days:3,wear:10},excl:{nm:'전속 계약',m:.05,days:30,wear:1,daily:1},bid:{nm:'지명 경매',m:.40,days:1,wear:30},debut:{nm:'선보임',m:.60,days:1,wear:5,once:1}};
function hiQuote(S,u,k){const H=HILEND[k],gk=rankOf(S,u)==='예기';return Math.round(value(u)*H.m*(gk?1:.4)*(1+(u.pop||0)/100)*(u.deb&&k!=='debut'?1.2:1)*(u.erased?.8:1)*owM(u)*(1+.1*rbL(S,'lend')))}
function hiLend(S,uid,k){const H=HILEND[k],i=S.dorm.findIndex(u=>u.u===uid);if(i<0||!H)return{ok:0};const u=S.dorm[i];if(u.t==='o')return{ok:0,msg:'주황 등급은 보낼 수 없습니다'};if((u.busyT||0)>now(S))return{ok:0,msg:`다른 일을 하는 중입니다 (${left(S,u.busyT)} 남음)`};if(H.once&&u.deb)return{ok:0,msg:'선보임은 한 번만 할 수 있습니다'};
 const g=hiQuote(S,u,k);owUse(S,u);u.lentN=(u.lentN||0)+1;S.dorm.splice(i,1);u.used=1;if(u.tr)u.tr=u.tr.filter(t=>t!=='처녀');if(H.once)u.deb=1;u.pop=Math.min(50,(u.pop||0)+3);u.entry=H.days>3?0:u.entry;if(!H.daily){S.gold+=g;u.dur=Math.max(1,u.dur-H.wear)}S.out.push({u,back:S.day+H.days,dorm:1,daily:H.daily?g:0,wear:H.daily?H.wear:0});addLog(S,`${u.nm} ${H.nm} ${H.daily?`— ${H.days}일 동안 하루 +${g}G`:`+${g}G`}`);return{ok:1,g,nm:u.nm,id:u.id,days:H.days,daily:H.daily}}
function outDaily(S,R){let g=0;S.out.forEach(o=>{if(o.daily){g+=o.daily;o.u.dur=Math.max(1,o.u.dur-o.wear)}});if(g){S.gold+=g;R.notes.push(`전속 계약 수입 +${g}G`)}}
/* 派遣（企画_施設と派遣）と施設Lv。牢の子を施設に預け、毎日稼ぐ。耐久が尽きたら終わり。派遣中は牢の枠が空く */
function facLv(S,hk){S.flv=S.flv||{};return S.flv[hk]||1}
const facCost=(S,hk)=>500*facLv(S,hk);
function facUp(S,hk){if(facLv(S,hk)>=10)return{ok:0,msg:'시설 레벨은 10까지'};const c=facCost(S,hk);if(S.gold<c)return{ok:0,msg:`확장 비용이 부족합니다 (필요: ${c} G)`};S.gold-=c;S.flv[hk]=facLv(S,hk)+1;addLog(S,`${HEADS[hk].at} 확장 → Lv ${S.flv[hk]} · −${c}G`);return{ok:1,c}}
const dispCap=(S,hk)=>WORKX[hk]?2+S.title:2+Math.floor(facLv(S,hk)/2)+coopRoom(coopOf(S,hk));
const DISP={cook:['주방 잡일',.03,4],troll:['둥지 시중',.035,6],smith:['광석 나르기',.03,6],queen:['알 품기',.04,5],butcher:['도축장 걸이',.03,4],herd:['젖 짜이기 · 수레',.02,2]};
function dispOf(S,hk){return(S.disp||[]).filter(d=>d.hk===hk)}
/* 労働（案 12/16 企画_労働）：金ではなく物を出す。仕事ごとに要る体が違う */
const WORK={cook:{st:'agi',out:'조리 기간이 하루 줄어듭니다'},troll:{st:'vit',out:'병력 유지비 −'},smith:{st:'str',out:'광석 (제작 · 강화)'},queen:{st:'dur',out:'벌레 병사'},butcher:{st:'spi',out:'도축 값 +5% · 감옥 복종 +'},herd:{st:'str',out:'젖 (먹이 값 · 숙소 유지비 −)'}};
/* 12/17 確（ユーザー「入れて」）：新しい仕事場＝陣地工事・兵站・分娩台の補助。数は全部 案。
   施設長がいない自分の仕事場なので日当は無い。枠＝2＋爵位。危険＝兵舎（トロル）の満腹度に従う（分娩台の補助は安全）。
   陣地工事：陣地 0〜100 を積む → 防衛戦の相手 −（陣地÷5）%（上限 −20%）・施設防衛の味方 +（陣地÷2）%。1回守るごとに −40。
   兵站：非常食を詰める（100点で1つ）。持てる数＝兵站の頭数×2。地上襲撃は1つ使って損害 ×0.75。戦闘中の「餌」もここから（rationOf / rationUse）。
   分娩台の補助：研究所の母体の耐久の減りを軽くする（1回の出産 −20% → 最大 −8%）。
   案：消耗品は頭数で陣地工事に入れられる（gang）。1頭＝陣地 +0.5/日、1日に1割が潰れる。 */
const WORKX={fort:{nm:'진지 공사',job:'목책 · 함정 · 참호',st:'str',y:4,wear:5,risk:'troll'},supply:{nm:'병참',job:'식량 지고 따르기',st:'vit',y:25,wear:4,risk:'troll'},nurse:{nm:'분만대 보조',job:'모체 돌보기',st:'spi',y:25,wear:2,risk:null}};
const workAt=hk=>WORKX[hk]?WORKX[hk].nm:HEADS[hk].at,workJob=hk=>WORKX[hk]?WORKX[hk].job:DISP[hk][0];
const FORTUSE=40,GANGY=.5,GANGDIE=.1;
const fortOf=S=>Math.round(S.fort||0),fortCut=S=>Math.min(.2,fortOf(S)/500),fortTerr=S=>({fence:Math.floor(fortOf(S)/34),trap:fortOf(S)>=50?1:0});
function fortSpend(S){if(fortOf(S)>0){S.fort=Math.max(0,S.fort-FORTUSE);addLog(S,`진지가 닳았다 (남은 진지 ${fortOf(S)})`)}}
const rationCap=S=>2*dispOf(S,'supply').length,rationOf=S=>Math.floor((S.ration||0)+1e-9);
function rationUse(S,n){n=n==null?1:n;if(rationOf(S)<n)return false;S.ration-=n;return true}
const nurseCut=S=>Math.min(.6,dispOf(S,'nurse').reduce((a,d)=>a+dispYield(S,d.u,'nurse'),0)/100);
function gangOf(S){S.gang=S.gang||{};S.gang.fort=S.gang.fort||0;return S.gang}
function gangSet(S,hk,n){if(hk!=='fort')return{ok:0};const G=gangOf(S),B=bulkOf(S);n=Math.max(-G.fort,Math.min(n,B.o));if(!n)return{ok:0,msg:n>=0?'가축 우리에 소모품이 없습니다':''};if(n>0)B.o-=n;else penAdd(S,'o',-n,Math.min(50,penCond(S,'o')));G.fort+=n;return{ok:1,n:G.fort}}
function workXDay(S,R,d,X){const W=WORKX[d.hk],y=dispYield(S,d.u,d.hk);if(d.hk==='fort')X.fort+=y;else if(d.hk==='supply')X.sup+=y;d.u.dur-=W.wear;d.u.used=1;d.u.hab=d.u.hab||{};d.u.hab[d.hk]=(d.u.hab[d.hk]||0)+1;d.earn=(d.earn||0)+y;
 if(d.u.dur<=0){X.dead.push(d.u.nm);return false}
 if(W.risk&&rng(S)<eatRisk(S,d.hk)){S.full=S.full||{};S.full[W.risk]=Math.min(100,fullAt(S,W.risk)+FULLV[d.u.t]);dexAdd(S,d.u.id,'eaten');R.notes.push(`${d.u.nm} — ${W.nm} 중에 병사에게 먹혔다`);return false}return true}
function apt(u,hk){const k=(WORK[hk]||WORKX[hk]).st,v=k==='dur'?u.durMax/2:(u.st[k]||0),m=Math.max(.5,Math.min(2,v/50));return hk==='herd'&&has(u,'거유')?Math.max(m,1.5):m}
/* 確 12/16：働いている途中で魔物に食われる。看守長の間は約40%。爵位を得た後は施設ごとに餌用ヒロインを入れておける（満腹度）。食われたら施設が肉の半値を補償（数は案） */
const EATP=.4,FEEDCAP=3,FULLDAY=15,FULLV={o:30,r1:45,r2:60,r3:80,b:100,g:100};
const fullAt=(S,hk)=>((S.full=S.full||{})[hk]||0),feedAt=(S,hk)=>((S.feedH=S.feedH||{})[hk]=S.feedH[hk]||[]);
function eatRisk(S,hk){if(WORKX[hk]){if(!WORKX[hk].risk)return 0;hk=WORKX[hk].risk}if(S.title<1)return EATP;const f=fullAt(S,hk);return f>=50?0:EATP*(1-f/50)}
function wageOf(S,u,hk){if(WORKX[hk])return 0;if(u.t==='o')return DISP[hk][1]>=.035?3:2;return Math.max(1,Math.round(value(u)*DISP[hk][1]*coopMult(coopOf(S,hk))))}
function feedPut(S,uid,hk){if(!DISP[hk])return{ok:0};if(S.title<1)return{ok:0,msg:'작위를 얻은 뒤부터 시설에 먹이를 넣어 둘 수 있습니다'};if(feedAt(S,hk).length>=FEEDCAP)return{ok:0,msg:'먹이 칸에 빈자리가 없습니다'};const u=take(S,uid);if(!u)return{ok:0,msg:'없음'};feedAt(S,hk).push(u);dexAdd(S,u.id,'feed');addLog(S,`${u.nm} → ${HEADS[hk].at}에 먹이로 넣어 두었다`);return{ok:1,nm:u.nm,id:u.id}}
function feedDay(S,R){S.full=S.full||{};if(S.title<1)return;Object.keys(DISP).forEach(hk=>{S.full[hk]=Math.max(0,fullAt(S,hk)-FULLDAY);const L=feedAt(S,hk);if(S.full[hk]<50&&L.length){const u=L.shift();S.full[hk]=Math.min(100,S.full[hk]+FULLV[u.t]);R.notes.push(`${HEADS[hk].at} — 먹이로 넣어 둔 ${u.nm}을(를) 먹었다 (포만도 ${S.full[hk]})`)}})}
function dispOut(S,u,hk){const y=dispYield(S,u,hk);if(WORKX[hk])return hk==='fort'?`진지 +${y}/일`:hk==='supply'?`비상식량 ${Math.ceil(100/y)}일에 1개`:`모체 소모 −${Math.min(60,y)}%`;return hk==='queen'?`벌레 ${Math.max(1,Math.round(y/2))}/일`:hk==='smith'?`광석 ${y}/일`:hk==='troll'||hk==='herd'?`−${y} G/일`:WORK[hk].out}
function dispYield(S,u,hk){if(WORKX[hk])return Math.max(1,Math.round(WORKX[hk].y*apt(u,hk)*(1+Math.min(20,u.hab&&u.hab[hk]||0)/100)));return Math.max(1,Math.round(apt(u,hk)*value(u)*DISP[hk][1]*coopMult(coopOf(S,hk))*(1+(facLv(S,hk)-1)*.05)*(1+Math.min(20,u.hab&&u.hab[hk]||0)/100)))}
function dispatch(S,uid,hk){const u=find(S,uid);if(!u||!(DISP[hk]||WORKX[hk]))return{ok:0,msg:'없음'};if(dispOf(S,hk).length>=dispCap(S,hk))return{ok:0,msg:WORKX[hk]?`${workAt(hk)}에 빈자리가 없습니다. 작위가 오르면 늘어납니다`:`${HEADS[hk].at}의 노동 칸에 빈자리가 없습니다. 시설을 확장하면 늘어납니다`};take(S,uid);dexAdd(S,u.id,'disp');S.disp=S.disp||[];S.disp.push({u,hk,d0:S.day});addLog(S,`${u.nm} → ${workAt(hk)} 노역 (${workJob(hk)})`);return{ok:1,nm:u.nm,id:u.id}}
function recall(S,uid){const i=(S.disp||[]).findIndex(d=>d.u.u===uid);if(i<0)return{ok:0};const d=S.disp[i];if(S.jail.length>=jailCap(S)&&!d.u.pen)return{ok:0,msg:'감옥에 빈자리가 없습니다'};S.disp.splice(i,1);(d.u.pen?S.pen:S.jail).push(d.u);return{ok:1}}
function dispDay(S,R){feedDay(S,R);let save=0,bug=0,ore=0,dead=[];const X={fort:0,sup:0,dead};const up=upkeep(S),fd=dormUpSum(S)+(S.jail.length+S.pen.length)*CFG.jailFeed;let sT=0,sH=0,wage=0;S.disp=(S.disp||[]).filter(d=>{if(WORKX[d.hk])return workXDay(S,R,d,X);if(!DISP[d.hk]){(d.u.pen?S.pen:S.jail).push(d.u);return false}const y=dispYield(S,d.u,d.hk);wage+=wageOf(S,d.u,d.hk);if(d.hk==='troll')sT+=y;else if(d.hk==='herd'){sH+=y;d.u.part.breast=Math.min(150,d.u.part.breast+.5)}else if(d.hk==='queen')bug+=Math.max(1,Math.round(y/2));else if(d.hk==='smith')ore+=y;else if(d.hk==='cook')S.jobs.forEach(j=>{if(j.ex==='cook'&&!j.help){j.help=1;if(j.end!=null)j.end-=1440;else j.done-=1}});else if(d.hk==='butcher')S.jail.forEach(x=>x.obe=Math.min(100,x.obe+.2));d.u.dur-=DISP[d.hk][2];d.u.used=1;d.u.hab=d.u.hab||{};d.u.hab[d.hk]=(d.u.hab[d.hk]||0)+1;d.earn=(d.earn||0)+y;if(d.u.dur<=0){dead.push(d.u.nm);return false}if(rng(S)<eatRisk(S,d.hk)){const g=Math.round(price(S,d.u,'meat')*.5);S.gold+=g;S.full[d.hk]=Math.min(100,fullAt(S,d.hk)+FULLV[d.u.t]);dexAdd(S,d.u.id,'eaten');R.notes.push(`${d.u.nm} — ${HEADS[d.hk].at}에서 일하다가 먹혔다 · 보상금 +${g} G (고기 반값)`);return false}return true});if(wage){S.gold+=wage;R.notes.push(`노동 일당 +${wage} G`)}save=Math.min(sT,up)+Math.min(sH,fd);if(save){S.gold+=save;R.notes.push(`노동 — 유지비 · 먹이 값 −${save} G`)}if(bug){S.troops.bug=(S.troops.bug||0)+bug;R.notes.push(`노동 — 농장에서 벌레 병사 +${bug}`)}if(ore){S.ore=(S.ore||0)+ore;R.notes.push(`노동 — 광석 +${ore} (지금 ${S.ore})`)}{const G=S.gang&&S.gang.fort||0;if(G>0){X.fort+=G*GANGY;const die=Math.min(G,Math.floor(G*GANGDIE+rng(S)));if(die){S.gang.fort-=die;R.notes.push(`진지 공사 — 소모품 ${die}마리가 깔려 죽었다 (남은 ${S.gang.fort}마리)`)}}}
 if(X.fort){const f0=fortOf(S);S.fort=Math.min(100,(S.fort||0)+X.fort);if(fortOf(S)!==f0)R.notes.push(`노역 — 진지 +${fortOf(S)-f0} (지금 ${fortOf(S)})`)}
 {const cap=rationCap(S),r0=rationOf(S);S.ration=Math.min(cap,(S.ration||0)+X.sup/100);if(rationOf(S)>r0)R.notes.push(`노역 — 비상식량 +${rationOf(S)-r0} (지금 ${rationOf(S)} / ${cap})`)}
 if(dead.length)R.notes.push(`일터에서 내구가 다했다 — ${dead.join(' · ')} · 네펜데스로 넘겼다`)}
/* 判決の展示会（企画_派遣の三階級 §3）。客の札で生か死か */
function verdictQuote(S,u){const p=Math.min(.9,.3+(has(u,'유명인')?.3:0)+(u.t==='b'||u.t==='g'?.15:0)+(u.shown||0)*.1);return{p,die:Math.round(value(u)*1.5*(1+(u.shown||0)*.1)),live:Math.round(value(u)*.15)}}
function verdict(S,uid){if(!aOpen(S,'verdict'))return aMsg(S,'verdict');if(S.showD===S.day)return{ok:0,msg:'전시회는 하루에 한 번'};const u=find(S,uid);if(!u)return{ok:0,msg:'없음'};const q=verdictQuote(S,u);S.showD=S.day;if(rng(S)<q.p){take(S,uid);S.gold+=q.die;gmv(S,'karma',(1),'판결 전시회');dexAdd(S,u.id,'show');addLog(S,`판결 전시회 — ${u.nm}: 「죽음」 +${q.die}G`);check(S);return{ok:1,die:1,g:q.die,nm:u.nm,id:u.id}}u.shown=(u.shown||0)+1;S.gold+=q.live;addLog(S,`판결 전시회 — ${u.nm}: 「삶」 +${q.live}G · 다음에 또 선다`);return{ok:1,g:q.live,nm:u.nm,id:u.id}}
/* 他ダンジョンへのゲート侵攻と異種族の捕虜房（確：資源化できない・調教だけ・魔王専属に送れる）
   確 12/23（企画_他ダンジョンと勢力_全体地図.md §3・§4）：相手は 변방 던전 6。台帳 DUN＝1 行 1 던전（足す時は 1 行）。数（pw・loot・DUNV）は全部 案。
   t＝門が開く 작위／st＝立場（free 자립・trib 조공・coll 내통・amb 야심）／sv＝관할 の貴族を倒した事になる 작위（そこまで上がれば こちらが 관할）／x＝棚が立つと 1 枠増える品（BMP の鍵）
   1 日 1 回は全部の 던전 で共通（S.gateD）。売った分で育つ（S.gateSold）のも今は共通。越えた回数・거래・棚を閉める日だけ 던전 ごと（S.dun[id]）。 */
const ALIEN=['서큐버스','아라크네','라미아','인어','설녀','하피 처녀','오니 아가씨'];   /* 12/23 より前の捕虜の名前（乱数の並びを変えないために残す。新しい捕虜は その 던전 の種族） */
const DUN={
 fang:{nm:'송곳니 협곡',gr:'B',lord:'족장 라자',sp:'흑표 수인',st:'free',t:0,pw:350,loot:400,goods:'용병'},
 wood:{nm:'검은 숲',gr:'A',lord:'여왕 네리사',sp:'다크엘프',st:'trib',sv:2,svn:'자작 나가라',t:1,pw:600,loot:800,goods:'약',x:'heal2'},
 lamp:{nm:'붉은 등 거리',gr:'A',lord:'누님 쿠레하',sp:'구미호',st:'coll',t:2,pw:900,loot:1300,goods:'술 · 요리',x:'liq2'},
 ash:{nm:'재의 대장간',gr:'S',lord:'대장 이그나',sp:'이프리트',st:'trib',sv:5,svn:'공작 발바라',t:3,pw:1300,loot:2000,goods:'장비 · 마석',x:'gear'},
 sea:{nm:'물밑 궁',gr:'S',lord:'여주 세이레',sp:'세이렌',st:'free',t:4,pw:1800,loot:3000,goods:'사람 · 약',x:'r3b'},
 crown:{nm:'가시 왕관',gr:'SS',lord:'참칭왕 릴리트',sp:'대악마',st:'amb',t:5,pw:2600,loot:5000,goods:'초월'}};
const DUNST={free:'자립',trib:'조공',coll:'내통',amb:'야심'};
/* shut＝자립 の棚が閉まる日数／host・raid＝조공 を襲った時の 귀족 적의＋・관할 の 습격 が早まる日数／karma・rel＝내통／calm＝야심 を襲うと 귀족 적의−／hit＝襲うと 거래−／buy＝買うと 거래＋／off＝거래 100 の時の値引き %／trib＝こちらが 관할 の時の月の貢ぎ（loot の何倍） */
const DUNV={shut:2,host:8,raid:2,karma:2,rel:5,calm:10,hit:20,buy:3,off:10,trib:1};
const dunSt=(S,id)=>{if(!S.dun)S.dun={fang:{n:S.gateN||0,rel:0,shut:0}};return S.dun[id]=S.dun[id]||{n:0,rel:0,shut:0}};
const dunOpen=(S,id)=>!!DUN[id]&&S.title>=DUN[id].t,dunLoot=id=>Math.round(DUN[id].loot*SEAT[DUN[id].t].k);
const dunShut=(S,id)=>!!DUN[id]&&S.day<(dunSt(S,id).shut||0);
/* 立場ごとの響き。襲う前に見せる物（dunBackOf）と、勝った時に起こす物（dunBack）は同じ表から */
function dunBackOf(S,id){const D=DUN[id],V=DUNV,L=[];if(!D)return L;
 if(D.st==='free')L.push({k:'shut',n:V.shut,t:`좌판 ${V.shut}일 닫힘`});
 else if(D.st==='trib'){if(S.title<D.sv){L.push({k:'host',n:V.host,t:`귀족 적의 +${V.host}`});if(S.title===D.sv-1&&S.stage===0&&S.raidD>1){const n=Math.min(V.raid,S.raidD-1);L.push({k:'raid',n,t:`${D.svn} 습격 −${n}일`})}}}
 else if(D.st==='coll'){L.push({k:'karma',n:V.karma,t:`카르마 +${V.karma}`});if(S.pact)L.push({k:'rel',n:V.rel,t:`협회 관계 −${V.rel}`})}
 else if(D.st==='amb')L.push({k:'calm',n:V.calm,t:`귀족 적의 −${V.calm}`});
 return L}
function dunBack(S,id){const d=dunSt(S,id),L=dunBackOf(S,id);L.forEach(x=>{
  if(x.k==='shut'){d.shut=S.day+1+x.n;if(S.bm)S.bm.L=S.bm.L.filter(o=>(o.d||bmSrc(o))!==id)}
  else if(x.k==='host')hostAdd(S,x.n);else if(x.k==='raid')S.raidD-=x.n;
  else if(x.k==='karma')gmv(S,'karma',(x.n),'협회의 양식장을 털었다');else if(x.k==='rel')S.rel=Math.max(0,(S.rel||0)-x.n);
  else if(x.k==='calm')hostAdd(S,-x.n)});
 d.rel=Math.max(0,(d.rel||0)-DUNV.hit);return L.map(x=>x.t)}
const alienCap=S=>S.title>=3?6:S.title>=1?4:2;
function gateQuote(S,id){id=DUN[id]?id:'fang';const D=DUN[id],n=dunSt(S,id).n,pw=Math.round(D.pw*SEAT[D.t].rf*(1+n*.45)*(1+(S.gateSold||0)/60)),mine=Math.round(Object.keys(TROOP).reduce((a,k)=>a+(S.troops[k]||0)*TROOP[k].p*tqOf(S,k),0)*.5);const win=mine>=pw;return{id,pw,mine,win,loot:dunLoot(id)*(n+1),lost:Object.keys(TROOP).reduce((a,k)=>a+(S.troops[k]>0?Math.round(S.troops[k]*.5*(win?.08:.25)):0),0)}}
function gateRaid(S,id){id=DUN[id]?id:'fang';const D=DUN[id];if(!dunOpen(S,id))return{ok:0,msg:`${D.nm} — 아직 문이 없습니다`};if(S.gateD===S.day)return{ok:0,msg:'게이트는 하루에 한 번만 이용할 수 있습니다'};const q=gateQuote(S,id);S.gateD=S.day;let lost=0;Object.keys(TROOP).forEach(k=>{if(!(S.troops[k]>0))return;const d=Math.round(S.troops[k]*.5*(q.win?.08:.25));S.troops[k]-=d;lost+=d});
 if(!q.win){addLog(S,`던전 약탈 — ${D.nm}에서 밀려났다 · 병력 −${lost}`,'r');return{ok:1,win:0,lost,id}}dunSt(S,id).n++;S.gateN=(S.gateN||0)+1;S.gold+=q.loot;S.alien=S.alien||[];let cap=null;if(S.alien.length<alienCap(S)){ri(S,0,ALIEN.length-1);cap={i:S.uid++,nm:D.sp,from:id,obe:0,d0:S.day};S.alien.push(cap)}const back=dunBack(S,id);addLog(S,`던전 약탈 — ${D.nm}에서 이겼다 · +${q.loot}G · 병력 −${lost}${cap?` · ${cap.nm}을(를) 사로잡았다`:''}${back.length?' · '+back.join(' · '):''}`);return{ok:1,win:1,lost,loot:q.loot,cap,id,back}}
function alienTame(S,i){const a=(S.alien||[]).find(x=>x.i===i);if(!a)return{ok:0};if(a.tD===S.day)return{ok:0,msg:'오늘은 이미 조련했습니다'};a.tD=S.day;a.obe=Math.min(100,a.obe+12);return{ok:1,nm:a.nm,obe:a.obe}}
function alienSend(S,i){const k=(S.alien||[]).findIndex(x=>x.i===i);if(k<0)return{ok:0};const a=S.alien.splice(k,1)[0],d=5+Math.round(a.obe*.15);gmv(S,'aggr',-(d),'마왕 전속으로 보냄');addLog(S,`${a.nm}을(를) 마왕 전속으로 보냈다 · 공격성 −${d}`);return{ok:1,d,nm:a.nm}}
/* 魔王城 5階（確：公爵の次・負け＝ゲームオーバー・勝てば真エンド。買った兵は魔王の物なので使えない＝研究所の兵とエントリーと看守長だけ） */
const OWN=['dog','hrs','wlf'];
/* 精神の征服度（企画_肉体の征服と精神の征服 §3・案）：服従×.5＋好感×.3＋憎しみ×.2、上限は知能 */
/* 心は急がせられない：上限＝20＋宿舎で暮らした日×0.5（80まで120日）。シミュで20日で落ちたため 12/16 追加 */
const conqCap=u=>Math.min(100,20+(u.dormD||0)*.5);
function conq(u){if(u.empty||u.broken)return 0;return Math.round(Math.max(0,Math.min(u.int,conqCap(u),u.obe*.5+u.aff*.3+(u.hate||0)*.2)))}
const conqNm=c=>c>=80?'마음까지 떨어졌다':c>=50?'말을 듣는다':'몸뿐';
function castleQuote(S){const f=S.castle||0,own=OWN.reduce((a,k)=>a+(S.troops[k]||0)*TROOP[k].p*tqOf(S,k)*(1+vetOf(S,k)/100),0),E=S.dorm.filter(u=>u.entry),won=E.filter(u=>conq(u)>=80).length,deck=Math.round(E.reduce((a,u)=>{const c=conq(u);return a+power(u)*(c>=80?2:c>=50?1:f>=2?0:.5)},0)*comboOf(S).m),me=S.me.lv*40+Object.values(meOf(S).st).reduce((a,b)=>a+b,0)*3,ally=Object.keys(HEADS).filter(k=>coopOf(S,k)>=80).length*150,dem=(S.demons||[]).filter(d=>d.loy>=80).length*200;return{f,own:Math.round(own),deck,me,ally,dem,won,mine:Math.round(own+deck+me+ally+dem),pw:Math.round(1800*(1+f*.6)*(1-Math.min(5,won)*.06))}}
function castle(S){if(S.title<5)return{ok:0,msg:'공작을 꺾어야 마왕성에 들어갈 수 있습니다'};const q=castleQuote(S),wc=warChest(q.f);if(S.gold<wc)return{ok:0,msg:`이 층에 오르려면 군자금 ${wc} G가 필요합니다`};S.gold-=wc;if(q.mine<q.pw){S.over=`마왕성 ${q.f+1}층에서 쓰러졌다.`;addLog(S,S.over,'r');return{ok:1,win:0}}S.castle=q.f+1;OWN.forEach(k=>{if(S.troops[k]>0)S.troops[k]=Math.round(S.troops[k]*.85)});if(S.castle>=5){S.over='마왕을 쓰러뜨렸다 — 이제 간수장이 마왕이다. 협회의 사자가 다시 찾아와 고개를 숙인다. 「변함없는 거래를 부탁드립니다.」';S.won=1;addLog(S,'마왕을 쓰러뜨렸다')}else addLog(S,`마왕성 ${S.castle}층을 넘었다`);return{ok:1,win:1,f:S.castle}}
/* 貴族の敵意 0〜100（設定_世界と勢力 §さらに改定）。30＝嫌がらせ、50〜＝襲来が早まる。宴・贈り物で下がる */
function hostAdd(S,n){S.host=Math.max(0,Math.min(100,(S.host||0)+n))}
function hostDay(S,R){if(S.day%3===0)hostAdd(S,1);const h=S.host||0;if(h>=30&&S.day%10===0&&S.jail.length){const n=Math.min(S.jail.length,h>=70?3:1),L=S.jail.splice(0,n).map(u=>u.nm);R.notes.push(`귀족의 심술 — 감옥 재고 ${n}마리를 가져갔다 (${L.join(' · ')})`)}if(h>=50&&S.stage===0&&S.raidD>1&&S.day%2===0)S.raidD--}
function nobleGift(S,uid){const i=S.dorm.findIndex(u=>u.u===uid);if(i<0)return{ok:0,msg:'숙소에 있는 히로인만 보낼 수 있습니다'};const u=S.dorm[i],sc=Math.round({o:0,r1:5,r2:10,r3:20,b:40,g:60}[u.t]+u.obe/5+u.aff/5+(has(u,'처녀')?10:0)+(has(u,'유명인')?10:0)-(u.used?10:0)),need=55+S.title*10,ok=sc>=need;S.dorm.splice(i,1);if(ok){hostAdd(S,-20);if(S.stage===0)S.raidD+=5;addLog(S,`${u.nm}을(를) 귀족에게 선물했다 — 받아들였다 (${sc}/${need}) · 적의 −20 · 습격 +5일`)}else{hostAdd(S,5);addLog(S,`${u.nm}을(를) 귀족에게 선물했다 — 퇴짜 (${sc}/${need}) · 그 자리에서 버려졌다 · 적의 +5`,'r')}return{ok:1,pass:ok,sc,need,nm:u.nm,id:u.id}}
/* 司令官の席4つ（企画_地図 §2）：前線＝本隊の倍率／後方＝維持費−15%／留守＝施設の防衛×1.5／参謀＝守る時の相手−10% */
const SEATS={front:['전선','본대 전력 × (1 + 충성/200)'],rear:['후방','부대 유지비 −15%'],home:['유수','시설 방위에 보내는 전력 ×1.5'],staff:['참모','방어전에서 상대 전력 −10%']};
const seatOn=(S,s)=>(S.demons||[]).some(d=>d.seat===s);
/* 月の事件（企画_長期コンテンツ）。毎月15日に1つ */
const MONTH=[{k:'broker',nm:'브로커',t:'암시장 브로커가 네임드 하나를 들고 왔다.',yes:'산다 (4,000 G)',no:'돌려보내기'},{k:'men',nm:'남자 헌터 혼입',t:'이번 토벌대에 남자 헌터가 섞였다. 쓸 데가 없다.',yes:'전부 병영 먹이로 (고블린 +30)',no:'묻어 버리기'},{k:'buyer',nm:'다른 던전의 매입',t:'다른 던전의 사자가 주황 다섯을 한꺼번에 사겠다고 한다.',yes:'판다 (+600 G)',no:'거절'}];
function monthDay(S){if(S.event||S.pending||(S.day-1)%30!==14)return;S.event={t:'month',i:ri(S,0,MONTH.length-1)}}
function monthEv(S,GD,ch){const e=S.event;if(!e||e.t!=='month')return{ok:0};const M=MONTH[e.i];S.event=null;if(ch!=='yes'){addLog(S,`${M.nm} — 넘겼다`);return{ok:1,line:'넘겼다'}}
 if(M.k==='broker'){if(S.gold<4000)return{ok:1,line:'자금이 부족해 구매하지 못했습니다'};const free=(pool(GD).b||[]).filter(h=>!S.taken[h.id]);if(!free.length||S.jail.length>=jailCap(S))return{ok:1,line:'받을 빈자리가 없습니다'};const h=free[ri(S,0,free.length-1)];S.gold-=4000;S.taken[h.id]=1;S.jail.push(makeUnit(S,h));addLog(S,`브로커에게서 ${h.name}을(를) 샀다 −4000G`);return{ok:1,line:`${h.name}이(가) 감옥에 들어왔다`}}
 if(M.k==='men'){S.troops.gob=(S.troops.gob||0)+30;addLog(S,'남자 헌터를 병영에 넘겼다 · 고블린 +30');return{ok:1,line:'고블린 +30'}}
 const n=Math.min(5,S.pen.length);S.pen.splice(0,n);S.gold+=n*120;S.gateSold=(S.gateSold||0)+n;addLog(S,`다른 던전에 주황 ${n}마리를 팔았다 +${n*120}G`);return{ok:1,line:`주황 ${n}마리 +${n*120} G`}}
/* 図鑑：その子に何をしたかの記録（企画_長期コンテンツ） */
function dexAdd(S,id,k){S.dex=S.dex||{};const d=S.dex[id]=S.dex[id]||{};d[k]=(d[k]||0)+1}
const DEXK={in:'입하',rent:'대여',cook:'요리',ext:'엑기스',meat:'고기',auction:'경매',organ:'장기',lab:'연구소',trib:'상납',eat:'먹음',ship:'출하',ord:'납품',con:'대회',barter:'교환',die:'명령으로 죽음',use:'시식',insp:'신체검사',smelt:'제련',gift:'선물',bm:'암시장',ona:'오나홀 가공',moon:'보름밤',show:'전시회',disp:'파견',sold:'매입',lost:'폐사',tx:'박제',liq:'술',jc:'채취'};
/* 施設長の祝いの日・お返し・特別な貢ぎ（企画_施設長との関係 §8b・§8c） */
const FEAST={cook:5,troll:9,smith:13,lich:17,queen:21,butcher:25,herd:29};
const feastOn=(S,hk)=>((S.day-1)%30)+1===FEAST[hk];
function returnGift(S,hk){const mk=(k,nm,o)=>S.items.push({i:S.uid++,k,nm,g:60,...o});if(hk==='cook'){mk('dish','요리장의 요리',{st:'vit',gain:3,t:'r2'});return'요리 한 접시'}if(hk==='lich'){mk('ext','리치의 엑기스',{st:'mag',gain:3,t:'r2'});return'엑기스 한 병'}if(hk==='troll'){S.troops.trl=(S.troops.trl||0)+2;return'트롤 +2'}if(hk==='smith'){S.freeForge=(S.freeForge||0)+1;return'벼림 한 번 공짜'}if(hk==='queen'){S.troops.bug=(S.troops.bug||0)+40;return'벌레 +40'}if(hk==='butcher'){S.gold+=300;return'300 G'}mk('liq','가축지기의 술',{});return'술 한 병'}
const SPECIAL={cook:{nm:'살집 셋',n:3,f:u=>has(u,'살집'),d:25},troll:{nm:'내구 60 이상 열',n:10,f:u=>u.dur>=60,d:15},smith:{nm:'고마나 둘',n:2,f:u=>has(u,'고마나'),d:25},lich:{nm:'지능 40 이상 다섯',n:5,f:u=>u.int>=40,d:30},queen:{nm:'다산 둘',n:2,f:u=>has(u,'다산'),d:30},butcher:{nm:'거유나 장신 셋',n:3,f:u=>has(u,'거유')||has(u,'장신'),d:20},herd:{nm:'순종 둘',n:2,f:u=>has(u,'순종'),d:20}};
function specialHave(S,hk){const X=SPECIAL[hk];return[...S.pen,...S.jail].filter(u=>u.t!=='b'&&u.t!=='g'&&X.f(u)).slice(0,X.n)}
function special(S,hk){const X=SPECIAL[hk];S.spDone=S.spDone||{};if(S.spDone[hk])return{ok:0,msg:'특별 공물은 한 번만 바칠 수 있습니다'};const L=specialHave(S,hk);if(L.length<X.n)return{ok:0,msg:`${X.nm} — 조건에 맞는 히로인이 부족합니다 (${L.length}/${X.n}마리)`};L.forEach(u=>take(S,u.u));S.spDone[hk]=1;coopAdd(S,hk,X.d);addLog(S,`${HEADS[hk].nm}에게 특별 공물 (${X.nm}) · 협력 +${X.d}`);return{ok:1,d:X.d,n:X.n}}
function feastDay(S,R){Object.keys(FEAST).forEach(hk=>{if(((S.day-2)%30)+1===FEAST[hk]){const m=Math.floor((S.day-2)/30);if(!(S.giftM&&S.giftM[hk]&&S.giftM[hk].m===m&&S.giftM[hk].feast)){coopAdd(S,hk,-5);R.notes.push(`${HEADS[hk].nm}의 축일을 그냥 넘겼다 · 협력 −5`)}}})}
/* 闇市（確：買う・売るがある／他ダンジョンに売るほどその相手が育つ。品ぞろえ・値は案）。5日ごとに入れ替わる */
const BMCAT={girl:'아이',gear:'장비',drug:'약',food:'먹을 것 · 술',troop:'병력'};
/* 確 12/23：암시장＝他の 던전 の品を売る所。品の産地（BMSRC）＝棚。足す時は 1 行。bk＝場の主（人間のブローカー）。
   門がまだ無い 던전 の品＝행상（今までの値・数のまま）。門が開く＝棚が立つ：品が 1 枠増え（DUN.x）、買うほど 거래 が上がって値が下がる（最大 DUNV.off %）。
   人（girl・pack）は値を下げない＝買って加工して売る穴を作らない。자립 の 던전 を襲うと その棚は DUNV.shut 日 閉まる。 */
const BMSRC={gob:'fang',orc:'fang',liz:'fang',heal:'wood',condbuff:'wood',intkeep:'wood',reset:'wood',liq:'lamp',dish:'lamp',ext:'lamp',gun:'lamp',gear:'ash',stone:'ash',tdrug:'sea',r3:'sea',b:'sea',g:'crown'};
const bmSrc=o=>BMSRC[o.k==='troop'?o.tk:o.k==='girl'?o.t:o.k]||'bk';
/* 闇市の品ぞろえ（確 12/17：プレイ時間と戦力ごとに違う物が出るよう確率で設計・初日に超越が出てはいけない）。数は案。
   段階0〜4＝「時間の段階」と「戦力の段階」の低い方（両方そろって初めて上がる）。
     時間：6日／30日／90日／540日　　戦力（forceOf）：1,500／2,500／4,000／9,000
     実測（tools/longrun 8回）：1日目 約550〜900／10日 約2,000／30日 約2,800／90日 約3,400／180日 3,300〜4,500／365日 3,100〜6,800／760日 3,100〜9,800
   BMP＝品ごとの、段階0〜4で1枠が並ぶ確率。5日ごとの入れ替えで1枠ずつ引く。
   品を足す時は BMP に1行と、bmOf に hit('鍵')&&… を1つ。 */
const BMDAY=[6,30,90,540],BMPOW=[1500,2500,4000,9000];
/* ダンジョンの戦力（案）＝兵の全部（数×強さ、自分の兵は古参の分も）＋出場ヒロインの戦闘力＋看守長。魔王城の比べ方（自分の兵だけ）とは別の、今持っている力の合計 */
function forceOf(S){const tr=Object.keys(TROOP).reduce((a,k)=>a+(S.troops[k]||0)*TROOP[k].p*tqOf(S,k)*(OWN.includes(k)?1+vetOf(S,k)/100:1),0),dk=S.dorm.filter(u=>u.entry).reduce((a,u)=>a+power(u),0),me=S.me.lv*40+Object.values(meOf(S).st).reduce((a,b)=>a+b,0)*3;return Math.round(tr+dk+me)}
function bmStage(S){if(S.bmFix!=null)return S.bmFix;const f=forceOf(S);return Math.min(BMDAY.filter(d=>S.day>=d).length,BMPOW.filter(p=>f>=p).length)}
const BMP={
 o:[1,1,1,1,1],o2:[.6,.8,1,1,1],pack:[1,1,1,1,1],r1:[1,1,1,1,1],r1b:[0,.5,.5,.5,.5],r2:[0,.5,.8,.9,.9],r2b:[0,.2,.5,.7,.8],r3:[0,0,.3,.6,.7],r3b:[0,0,.1,.3,.5],b:[0,0,0,.06,.12],g:[0,0,0,0,.02],
 gear:[0,.5,.7,.8,.9],heal:[1,1,1,1,1],heal2:[.5,.7,.9,1,1],condbuff:[0,.6,.7,.8,.8],intkeep:[0,0,.5,.6,.7],tdrug:[0,0,0,.4,.5],
 stone:[1,1,1,1,1],stone2:[.4,.6,.8,.9,.9],liq:[.7,.8,.9,1,1],liq2:[.3,.5,.7,.8,.8],dish:[0,0,.5,.6,.7],ext:[0,0,.5,.6,.7],
 gob:[1,1,1,1,1],liz:[0,.6,.7,.7,.7],orc:[0,.5,.7,.8,.8],gun:[0,0,.5,.6,.7]};
function bmOf(S,GD){const k=Math.floor((S.day-1)/5);if(S.bm&&S.bm.k===k){S.bm.L=S.bm.L.filter(o=>!(o.k==='girl'&&(o.t==='b'||o.t==='g')&&S.taken[o.id]));return S.bm}const P=pool(GD),L=[],hi=S.title>=2,sg=bmStage(S),hit=x=>rng(S)<BMP[x][sg],o=(c,kk,nm,g,note,x)=>L.push({i:S.uid++,c,k:kk,nm,g,note,...x}),
 girl=(t,m)=>{let list=(P[t]||[]).filter(h=>(t!=='b'&&t!=='g')||(!S.taken[h.id]&&![...S.jail,...S.pen,...S.dorm].some(u=>u.id===h.id)));if(!list.length)return;const h=list[ri(S,0,list.length-1)];if(L.some(x=>x.id===h.id))return;o('girl','girl',h.name,Math.round(CFG.tier[t].base*m),CFG.tier[t].nm+(t==='b'||t==='g'?' · 감옥으로 들어옵니다':' · 가축 우리로 들어옵니다'),{id:h.id,t})};
 /* 確（12/17）：消耗品は個別の売り物と束の売り物の両方 */hit('o')&&girl('o',1.8);hit('o2')&&girl('o',1.8);hit('pack')&&o('girl','pack','소모품 10마리 묶음',Math.round(CFG.tier.o.base*10*.6),'소모품 10마리 · 가축 우리로 들어옵니다',{t:'o',n:10});/* 確（12/21）ユーザー「겨울철에는 소모품 장작으로 파는 그런 이벤트도 암시장에서」：冬の間だけ 장작用の束が必ず並ぶ（1 人 24 G・痩せて肉にならない子たち）*/if(isWinter(S)||calOf(S).toWinter<=5)o('girl','pack','겨울 장작 묶음 · 소모품 20마리',Math.round(CFG.tier.o.base*20*STOVE.sale),'겨울 한정 — 말라서 고기로는 못 파는 소모품을 장작값에 넘깁니다. 가축 우리로 들어옵니다 (마법난로 '+20*STOVE.o+'일분)',{t:'o',n:20,fuel:1});hit('r1')&&girl('r1',1.8);hit('r1b')&&girl('r1',1.8);hit('r2')&&girl('r2',1.8);hit('r2b')&&girl('r2',1.8);hit('r3')&&girl('r3',1.8);hit('r3b')&&girl('r3',1.8);hit('b')&&girl('b',hi?1.6:2.4);hit('g')&&girl('g',S.title>=4?1.5:3);
 ['w','a','c'].forEach(sl=>{if(!hit('gear'))return;const v=18+ri(S,0,12)+S.title*8;o('gear','gear',`암시장 ${GSLOT[sl]}`,v*90,`${GSLOT[sl]} +${v}`,{sl,v})});
 hit('heal')&&o('drug','heal','회복약',1200,'내구 +30 — 내구를 되돌리는 단 하나의 길');hit('heal2')&&o('drug','heal','회복약',1200,'내구 +30 — 내구를 되돌리는 단 하나의 길');hit('condbuff')&&o('drug','condbuff','조련약',900,'다음 조련 3번의 복종 효과 1.5배');hit('intkeep')&&o('drug','intkeep','멍약',1050,'7일 동안 감옥에 있는 히로인의 지능이 떨어지지 않습니다');hit('tdrug')&&o('drug','tdrug','다산약',1800,'숙소 아이에게 먹이면 특성 「다산」',{tr:'다산'});hit('tdrug')&&o('drug','tdrug','착유약',1800,'숙소 아이에게 먹이면 특성 「거유」',{tr:'거유'});o('drug','reset','되돌림 약',200*S.me.lv,'간수장의 능력 점수와 스킬 점수를 모두 돌려받습니다');
 hit('stone')&&o('food','stone','마석',Math.round(CFG.stonePrice*.9),'마력 훈련 1회');hit('stone2')&&o('food','stone','마석',Math.round(CFG.stonePrice*.9),'마력 훈련 1회');hit('liq')&&o('food','liq','술',110,'부대에 실으면 전투에서 전력이 10% 오릅니다');hit('liq2')&&o('food','liq','술',110,'부대에 실으면 전투에서 전력이 10% 오릅니다');const st=['str','vit','mag','agi','spi'][ri(S,0,4)];hit('dish')&&o('food','dish','암시장 요리',1500,`${SNM[st]} +3`,{st,gain:3,t:'r3'});hit('ext')&&o('food','ext','암시장 엑기스',1140,`${SNM[st]} +2`,{st,gain:2,t:'r2'});
 hit('gob')&&o('troop','troop','고블린 용병 50',450,'고블린 +50',{tk:'gob',n:50});hit('orc')&&o('troop','troop','오크 용병 20',520,'오크 +20',{tk:'orc',n:20});hit('liz')&&o('troop','troop','리자드맨 20',260,'리자드맨 +20',{tk:'liz',n:20});if(S.title>=1&&hit('gun'))o('troop','troop','밀수 총병 10',900,'총병 +10',{tk:'gun',n:10});
 {const BMX={heal2:()=>o('drug','heal','회복약',1200,'내구 +30 — 내구를 되돌리는 단 하나의 길'),liq2:()=>o('food','liq','술',110,'부대에 실으면 전투에서 전력이 10% 오릅니다'),gear:()=>{const sl=['w','a','c'][ri(S,0,2)],v=18+ri(S,0,12)+S.title*8;o('gear','gear',`암시장 ${GSLOT[sl]}`,v*90,`${GSLOT[sl]} +${v}`,{sl,v})},r3b:()=>girl('r3',1.8)};
  Object.keys(DUN).forEach(id=>{const x=DUN[id].x;x&&BMX[x]&&dunOpen(S,id)&&hit(x)&&BMX[x]()});
  L.forEach(it=>{it.d=bmSrc(it);if(it.d==='bk'||it.k==='girl'||it.k==='pack'||it.k==='reset'||!dunOpen(S,it.d))return;const r=dunSt(S,it.d).rel||0;if(r>0){it.g0=it.g;it.g=Math.round(it.g*(1-r*DUNV.off/10000))}})}
 return S.bm={k,L:L.filter(it=>it.d==='bk'||!dunShut(S,it.d)),st:sg}}
function bmBuy(S,GD,i){const B=bmOf(S,GD),x=B.L.findIndex(o=>o.i===i);if(x<0)return{ok:0,msg:'이미 판매된 물건입니다'};const o=B.L[x];if(S.gold<o.g)return{ok:0,msg:`자금이 부족합니다 (필요: ${o.g} G)`};
 if(o.k==='pack')penAdd(S,o.t,o.n);else if(o.k==='girl'&&S.bulkOn&&BULKKG[o.t]){penAdd(S,o.t,1);mixAdd(S,o.t,o.id,1);dexAdd(S,o.id,'in')}
 else if(o.k==='girl'){if(S.jail.length>=jailCap(S))return{ok:0,msg:'감옥에 빈자리가 없습니다'};const h=GD.heroines.find(h=>h.id===o.id);if(o.t==='b'||o.t==='g'){if(S.taken[h.id])return{ok:0,msg:'이제 구할 수 없는 히로인입니다'};S.taken[h.id]=1}S.jail.push(makeUnit(S,h));dexAdd(S,h.id,'in')}
 else if(o.k==='gear')S.items.push({i:o.i,k:'gear',sl:o.sl,v:o.v,nm:o.nm,g:o.v*12,up:0});else if(o.k==='heal'||o.k==='tdrug')S.items.push({i:o.i,k:o.k,nm:o.nm,g:Math.round(o.g/2),tr:o.tr});
 else if(o.k==='condbuff')S.condBuff=(S.condBuff||0)+3;else if(o.k==='intkeep')S.intKeep=Math.max(S.intKeep||0,S.day)+7;
 else if(o.k==='stone')stoneAdd(S,1);else if(o.k==='liq')S.items.push({i:o.i,k:'liq',nm:'술',g:60});else if(o.k==='dish'||o.k==='ext')S.items.push({i:o.i,k:o.k,nm:o.nm,st:o.st,gain:o.gain,g:Math.round(o.g/2),t:o.t});
 else if(o.k==='troop')S.troops[o.tk]=(S.troops[o.tk]||0)+o.n;
 else{const m=meOf(S);let p=0;Object.keys(MEST).forEach(k=>{p+=m.st[k]-10;m.st[k]=10});m.pt+=p;m.sk={}}
 S.gold-=o.g;B.L.splice(x,1);{const d=o.d||bmSrc(o);if(d!=='bk'&&dunOpen(S,d)){const st=dunSt(S,d);st.rel=Math.min(100,(st.rel||0)+DUNV.buy)}}addLog(S,`암시장 — ${o.nm} −${o.g}G`);return{ok:1,o}}
function useDrug(S,uid,iid){const u=S.dorm.find(x=>x.u===uid),i=S.items.findIndex(x=>x.i===iid&&x.k==='tdrug');if(!u||i<0)return{ok:0};const it=S.items.splice(i,1)[0];u.tr=u.tr||[];if(!u.tr.includes(it.tr))u.tr.push(it.tr);return{ok:1,tr:it.tr}}
/* 確 12/10・12/17：闇市で売る時に選ぶ＝そのまま梱包（値の半分）／オナホに加工して（四肢切断・舌抜き→検品→スーツケース）。
   案：加工＝梱包の2倍＋口・膣・肛門の開発の平均100で さらに梱包1回分（＝最大3倍）。条件なし・全ヒロイン（鍵は掛けない）。他のダンジョンが育つのは同じ。
   消耗品だけは加工しても値が上がらない（ONAXT.o＝1。確 12/11「オレンジのオナホ加工→そんな価値はない」＋束10匹を買って1匹ずつ加工して売ると儲かる穴をふさぐ）。開発の加算は消耗品にも付く */
const ONAX=2,ONAXT={o:1},ONADEV=1,holeAvg=u=>u.part?Math.min(100,(u.part.mouth+u.part.vag+u.part.anal)/3):0;
const bmSellQuote=(S,u,mode)=>Math.round(value(u)*.5*(mode==='ona'?(ONAXT[u.t]||ONAX)+ONADEV*holeAvg(u)/100:1));
function bmSell(S,uid,mode){const u=find(S,uid);if(!u)return{ok:0,msg:'없음'};const ona=mode==='ona',g=bmSellQuote(S,u,mode);take(S,uid);S.gold+=g;S.gateSold=(S.gateSold||0)+({o:1,r1:2,r2:3,r3:5,b:15,g:40}[u.t]);dexAdd(S,u.id,ona?'ona':'bm');bump(S,ona?'ona':'bm');addLog(S,`${u.nm}을(를) ${ona?'오나홀로 가공해 ':''}암시장에 넘겼다 +${g}G — 다른 던전이 그만큼 큰다`);return{ok:1,g,nm:u.nm,id:u.id,u:u.u,mode:ona?'ona':'pack'}}
function useHeal(S,uid,iid){const u=S.dorm.find(x=>x.u===uid)||find(S,uid),i=S.items.findIndex(x=>x.i===iid&&x.k==='heal');if(!u||i<0)return{ok:0};S.items.splice(i,1);u.dur=Math.min(u.durMax,u.dur+30);return{ok:1,dur:u.dur}}
/* 看守長が自分で手を付ける（12/16 ユーザー「犯す場面が無さすぎる。全部資源として消えるだけ」）。牢・小屋・宿舎のどの子にも、送る直前にも。数は案 */
const USE={mouth:{nm:'입',d:7},breast:{nm:'가슴',d:7},vag:{nm:'질',d:6},anal:{nm:'항문',d:5},all:{nm:'전부',d:4}};
function usePrev(S,u,k){const virgin=has(u,'처녀')&&(k==='vag'||k==='all'),dur=k==='all'?15:8;return{virgin,dur,int:k==='all'?5:3,fear:6,die:u.dur-dur<=0}}
/* 確（12/16）：育てる手段ではない。プレイヤーが「この子かわいい」で使うだけの機能。使うほど壊れる。生殺与奪は看守長のもの＝止めない、内耐が尽きれば死ぬ */
function useHer(S,uid,k){const U=USE[k],u=S.dorm.find(x=>x.u===uid)||find(S,uid);if(!u||!U)return{ok:0,msg:'없음'};const p=usePrev(S,u,k),cl=v=>Math.max(0,Math.min(100,v));
 (k==='all'?['mouth','breast','vag','anal']:[k]).forEach(q=>u.part[q]=Math.min(100,u.part[q]+U.d));if(p.virgin&&u.tr.includes('처녀')){u.tr=u.tr.filter(t=>t!=='처녀');bump(S,'virgin')}u.used=1;u.useN=(u.useN||0)+1;owUse(S,u);u.fear=cl(u.fear+p.fear);u.shame=cl(u.shame-5);u.int=Math.max(0,u.int-p.int);u.dur-=p.dur;bump(S,'use');dexAdd(S,u.id,'use');
 if(u.dur<=0){for(const L of[S.jail,S.pen,S.dorm]){const i=L.indexOf(u);if(i>=0)L.splice(i,1)}addLog(S,`${u.nm}을(를) 시식하다가 죽였다 (${u.useN}번째)`);return{ok:1,nm:u.nm,id:u.id,k,virgin:p.virgin,n:u.useN,dead:1,made:[]}}
 addLog(S,`${u.nm}을(를) 시식했다 (${U.nm})${p.virgin?' · 처녀를 가졌다':''}`);return{ok:1,nm:u.nm,id:u.id,k,virgin:p.virgin,n:u.useN,dur:u.dur,int:u.int,made:[]}}
/* 入荷時の身体検査：1匹に1回。羞恥−・恐怖＋ */
function inspect(S,uid){const u=find(S,uid);if(!u)return{ok:0,msg:'없음'};if(u.insp)return{ok:0,msg:'이미 신체검사를 마쳤습니다'};u.insp=1;u.shame=Math.max(0,u.shame-10);u.fear=Math.min(100,u.fear+3);dexAdd(S,u.id,'insp');addLog(S,`${u.nm} 신체검사 — ${traits(u).join(' · ')}`);return{ok:1,nm:u.nm,id:u.id,tr:traits(u)}}
/* 異種族の捕虜を犯す（確：資源化できない） */
function alienUse(S,i){const a=(S.alien||[]).find(x=>x.i===i);if(!a)return{ok:0};if(a.uD===S.day)return{ok:0,msg:'오늘은 이미 시식했습니다'};a.uD=S.day;a.n=(a.n||0)+1;a.obe=Math.min(100,a.obe+8);return{ok:1,nm:a.nm,obe:a.obe,n:a.n}}
/* 犯している途中でそのまま食う（確：性的にやって、そのまま食うこともある。ヒロインは好きにするもの）。経験値＋20%は案 */
function useEat(S,uid){const u=find(S,uid);if(!u)return{ok:0,msg:'없음'};const virgin=has(u,'처녀'),nm=u.nm,id=u.id;u.useN=(u.useN||0)+1;bump(S,'use');dexAdd(S,id,'use');const b=Math.round(value(u)*.1);const r=eat(S,uid);if(!r.ok)return r;S.me.exp+=b;addLog(S,`${nm}을(를) 시식하다가 그대로 먹었다`);return{ok:1,nm,id,virgin,x:r.x+b,up:r.up}}
/* 絶対服従（服従80〜）の子は命令ひとつで死ぬ */
function orderDie(S,uid){const u=S.dorm.find(x=>x.u===uid);if(!u)return{ok:0};if(u.obe<80)return{ok:0,msg:'절대복종(복종 80 이상)이어야 명령을 따릅니다'};S.dorm.splice(S.dorm.indexOf(u),1);dexAdd(S,u.id,'die');addLog(S,`${u.nm} — 「죽어」 한마디에 스스로 죽었다`);return{ok:1,nm:u.nm,id:u.id}}
/* ===== 12/16 機能表の × を埋める（確の物から）。数は案 ===== */
/* ペア（確）：片方を残して使うと ×1.5 */
const PAIR=[['saint','priest','주종'],['slayer','rin','선후배'],['sena','hina','연인']];
function mateAlive(S,u){const p=PAIR.find(x=>x[0]===u.id||x[1]===u.id);if(!p)return null;const o=p[0]===u.id?p[1]:p[0],m=[...S.jail,...S.pen,...S.dorm].find(x=>x.id===o&&x!==u);return m?{m,rel:p[2]}:null}
const pairMult=(S,u)=>mateAlive(S,u)?1.5:1;
/* デッキの組み合わせ（確）：聖女＋司祭／スレイヤー＋リン／同じギルド3人 */
const GUILD={sakura:'백은',knight:'백은',lieutenant:'백은',saint:'성광',priest:'성광',miko2:'성광',ninja:'야타가라스',onmyo:'야타가라스',slayer:'야타가라스',rin:'야타가라스',berserker:'비색의 송곳니',sling:'비색의 송곳니',sena:'비색의 송곳니',hina:'비색의 송곳니',mecha_y:'금성 중공',mecha_r:'금성 중공',mecha_b:'금성 중공',mecha_o:'금성 중공',nana:'금성 중공',shizuku:'성광',koharu:'백은'};
function comboOf(S){const E=S.dorm.filter(u=>u.entry),ids=E.map(u=>u.id),L=[];let m=1;if(ids.includes('saint')&&ids.includes('priest')){m+=.15;L.push('성녀 + 사제 — 잘 쓰러지지 않는다 +15%')}if(ids.includes('slayer')&&ids.includes('rin')){m+=.3;L.push('슬레이어 + 린 — 사제의 연격 +30%')}const g={};E.forEach(u=>{const k=GUILD[u.id];if(k)g[k]=(g[k]||0)+1});for(const k in g)if(g[k]>=3){m+=.15;L.push(`${k} 셋 — 손발이 맞는다 +15%`)}return{m,L}}
/* 時期の決まった入荷（確）：1年目 セナとヒナ・ナナ・シズク・コハル、2年目 メカ分隊、3年目 リン */
const ARRIVE=[[20,['sena','hina'],'연인 사이인 세나와 히나가 함께 잡혀 왔다'],[45,['nana'],'나나가 들어왔다'],[70,['shizuku'],'시즈쿠가 들어왔다'],[100,['koharu'],'코하루가 들어왔다'],[380,['mecha_r'],'메카 분대의 첫 번째가 들어왔다'],[420,['mecha_b'],'메카 분대의 두 번째가 들어왔다'],[460,['mecha_o'],'메카 분대의 세 번째가 들어왔다'],[500,['mecha_y'],'메카 분대의 대장이 들어왔다'],[760,['rin'],'검성 린이 왔다 — 인기가 협회장을 넘었다']];
function arriveDay(S,GD){ARRIVE.forEach(([d,ids,t])=>{if(S.day!==d)return;ids.forEach(id=>{const h=GD.heroines.find(x=>x.id===id);if(!h||!h.portrait||S.taken[id])return;S.taken[id]=1;const u=makeUnit(S,h);S.jail.push(u);dexAdd(S,id,'in')});addLog(S,t);S.news=t})}
/* 地域の解放（確）：1年目 港・工場／2年目 大学街・歓楽街・業務地区／3年目 支部。禁止はしない＝解放前は敵×2.5 */
const REGYEAR={port:1,plant:1,univ:2,night:2,office:2,branch:3};
/* 12/18 骨組み §9 A【確・方向／値は案】上がる→新しい扉：爵位でも地域が開く（남작→2年目の地域・백작→3年目の地域）。暦の年でも開く（年ごと解放はそのまま） */ const eraOf=S=>Math.max(Math.ceil(S.day/360),1+Math.floor(((S.title||0)+1)/2)); const regOpen=(S,rk)=>eraOf(S)>=REGYEAR[rk];
/* 証の引き出し・最後の一言（確） */
const LASTW=['…집에 고양이 밥, 누가 주고 있을까.','엄마한테 전화한다고 했는데.','한 번만 더 바다 보고 싶었어.','내일 월급날이었는데.','동생 졸업식, 가기로 했는데.','…따뜻한 거, 먹고 싶다.','이름이라도 불러 주면 안 돼?','나 아직 고백도 못 했어.','빨래 널어놓고 나왔는데.','…춥다.','다음 생엔 헌터 안 할래.','사진 한 장만 남겨 줘.'];
function tagAdd(S,u,how){S.tags=S.tags||[];const w=LASTW[(u.u*7+S.day)%LASTW.length];S.tags.unshift({id:u.id,nm:u.nm,t:u.t,d:S.day,how,w});if(S.tags.length>400)S.tags.pop();return w}
/* 交換（確）：子を渡して施設の品を受ける */
const BARTER={cook:{nm:'요리 한 접시',f:(S,u)=>{const[k,v]=topStat(u);S.items.push({i:S.uid++,k:'dish',nm:`${u.nm} 요리`,from:u.nm,t:u.t,st:k,gain:Math.max(1,Math.round(v*.08)),g:Math.round(value(u)*.4)});return '요리 1'}},troll:{nm:'트롤 병사',f:(S,u)=>{const n=Math.max(1,Math.round(value(u)/60));S.troops.trl=(S.troops.trl||0)+n;return `트롤 ${n}`}},smith:{nm:'마석',f:(S,u)=>{const n=Math.max(1,Math.round(value(u)/90));stoneAdd(S,n);return `마석 ${n}`}},lich:{nm:'회복약',f:(S,u)=>{const n=Math.max(1,Math.round(value(u)/600));for(let i=0;i<n;i++)S.items.push({i:S.uid++,k:'heal',nm:'회복약',g:1200});return `회복약 ${n}`}},queen:{nm:'벌레 파수꾼',f:(S,u)=>{S.watch=(S.watch||0)+7;return '벌레 파수 7일 (감옥 방어 +20%)'}},butcher:{nm:'고기 선금',f:(S,u)=>{const g=Math.round(value(u)*.45);S.gold+=g;return `${g} G`}},herd:{nm:'급식',f:(S,u)=>{S.feedFree=(S.feedFree||0)+5;return '급식 5일분'}}};
function barter(S,hk,uid){const B=BARTER[hk],u=find(S,uid);if(!B||!u)return{ok:0};take(S,uid);const got=B.f(S,u);coopAdd(S,hk,2);dexAdd(S,u.id,'barter');const w=tagAdd(S,u,HEADS[hk].nm+'에게 넘김');addLog(S,`${u.nm} → ${HEADS[hk].nm} · ${got}`);return{ok:1,nm:u.nm,id:u.id,got,w}}
/* 新聞を見せる（確）：牢の子の英雄消しは看守長が選ぶ */
function showPaper(S,uid){const u=find(S,uid);if(!u)return{ok:0};if((u.truth||0)>=3)return{ok:0,msg:'이미 다 안다'};u.truth=(u.truth||0)+1;u.hate=Math.min(100,(u.hate||0)+12);u.int=Math.max(0,u.int-1);return{ok:1,nm:u.nm,id:u.id,tr:TRUTH[u.truth]}}
/* 領地（確）：下級貴族に任命＝毎月の上がり */
/* 12/23 영지（필드 1〜5）【確：勝った 귀족령 は自分の領地（필드）になる／案：数】。台帳 LAND：1 行＝1 領地。t＝その 작위 で手に入る。dun＝そこに有る 던전 게이트 の先。
   12/23 夕 ユーザー「거기로 올라간다」：今の 작위 の領地＝本拠（座）。前の座（감옥 も）＝忠誠 80 以上の女魔族に 위임、誰も居なければ 공석（0）。上がりは SEAT の inc（自分で回す時）・gov（任せた時）。d.fief＝任された領地の id（古い保存の番号は fiefId が読み替える）。
   上がりは 공물 창고 に日割りで積もり（vaultNow）、いつでも 수금 できる。取りに行かなくても 월말（30 日ごと）に残りが全部入る＝月の合計は前と同じ。 */
const LAND=[{id:'jail',nm:'감옥',t:0,dun:'fang'},{id:'baron',nm:'실의 성',t:1,dun:'wood'},{id:'visc',nm:'뱀의 강',t:2,dun:'lamp'},{id:'count',nm:'돌의 뜰',t:3,dun:'ash'},{id:'marq',nm:'밤의 성',t:4,dun:'sea'},{id:'duke',nm:'용의 화구',t:5,dun:'crown'}];
const landSeat=S=>Math.min(S.title,5),fiefId=d=>{const f=d&&d.fief;if(!f)return null;if(typeof f==='number'){const L=LAND.find(x=>x.t===f);return L?L.id:null}return f};
function landOf(S,id){const L=LAND.find(x=>x.id===id);if(!L)return null;const own=S.title>=L.t,seat=own&&L.t===landSeat(S),gov=own&&!seat?(S.demons||[]).find(d=>fiefId(d)===L.id)||null:null;return{L,own,seat,gov,inc:seat?SEAT[L.t].inc:gov?SEAT[L.t].gov:0}}
function landMonth(S){const rows=[];LAND.forEach(L=>{const o=landOf(S,L.id);if(o.own&&o.inc)rows.push({k:o.seat?'seat':'gov',id:L.id,nm:L.nm,g:o.inc,who:o.gov?o.gov.nm:''})});Object.keys(DUN).forEach(id=>{const D=DUN[id];if(D.st==='trib'&&S.title>=D.sv)rows.push({k:'trib',id,nm:D.nm,g:Math.round(dunLoot(id)*DUNV.trib)})});campRows(S).forEach(r=>rows.push(r));return{rows,sum:rows.reduce((a,r)=>a+r.g,0)}}
function vaultNow(S){return Math.max(0,Math.floor(landMonth(S).sum*(S.day%30)/30)-(S.vaultT||0))}
function vaultTake(S){const g=vaultNow(S);if(g<=0)return{ok:0,msg:'아직 쌓인 공물이 없습니다'};S.gold+=g;S.vaultT=(S.vaultT||0)+g;addLog(S,`공물 창고 수금 +${g} G`);return{ok:1,g}}
function fiefSet(S,id,t){const D=S.demons||[],d=D.find(x=>x.id===id);if(!d)return{ok:0};if(d.fief){d.fief=0;addLog(S,`${d.nm}에게 맡긴 곳을 회수함`);return{ok:1,nm:d.nm,off:1}}if(d.loy<80)return{ok:0,msg:'충성 80 이상이어야 맡길 수 있습니다'};
 const free=LAND.filter(L=>S.title>=L.t&&L.t!==landSeat(S)&&!D.some(x=>fiefId(x)===L.id)).sort((a,b)=>b.t-a.t).map(L=>L.id);if(!free.length)return{ok:0,msg:'맡길 곳이 없습니다'};
 if(typeof t==='number'){const L=LAND.find(x=>x.t===t);t=L&&L.id}if(!t||free.indexOf(t)<0)t=free[0];d.fief=t;d.seat=null;d.head=null;const L=LAND.find(x=>x.id===t);addLog(S,`${d.nm}에게 ${L.nm}을(를) 맡김`);return{ok:1,nm:d.nm,t,land:L.nm}}
/* ===== 12/23 夜 戦役（봉건 지도 の上の戦い）v1【確：方向＝길목・여러 성・복합・대리／案：数ぜんぶ】企画_封建の世界と本編.md §3 =====
   台帳＝data/world_map.js（tools/gen_world_map.py が作る）。画面が campSet(WMAP) で渡す（node の試験も同じ）。
   舞台＝今の 작위 の主君の領（WM.th[작위]）：主君の本城・同輩（主君の ほかの直臣）の城・길목（道 1 本に 1 つ）。
   길목・同輩の城＝부대전 약식（던전 약탈 と同じ文法：こちらの本隊 対 守備）。指揮＝직접（×me）／대리（부관。忠誠で ×dep〜dep+depL）。指揮ごとに 1 日 1 回。
   主君の本城＝今までの 작위전（startBattle・warApply。ここでは触らない）。道が開いているか（campRoad）だけ ここで出す。
   道：こちらの城から、取った 길목 を通って つながる所だけ攻められる。遠い的を選ぶと 手前の邪魔から（押せない物は作らない）。主君の本城は通り抜けられない。
   S.camp={t:작위,g:{길목:1},c:{城:1}}（작위 が上がると主君の領ごと こちらの物になり、新しい舞台に替わる）
   CAMPV：pass 관문（こちら→主君の道）・road（同輩→主君の道）・side（同輩どうしの道）・keep 同輩の城（同じ位。位が 1 つ下がるごとに −keepR）＝主君の軍勢に対する割合／
          away＝城主が こちらの捕虜（선봉 として来て負けた）の時／lw・ll＝勝ち・負けの時に減る兵／gG・cG＝戦利品（座の倍率 k に掛ける）／cap＝城 1 つで さらえる数（k に掛ける）／trib＝月の貢ぎ（SEAT.gov に掛ける）／hostG・hostC＝귀족 적의 ＋ */
let WM=null;const campSet=w=>{WM=w||null;return !!WM};
const CAMPV={pass:.55,road:.35,side:.25,keep:.45,keepR:.15,duke:1,away:.6,lw:.06,ll:.18,me:1.1,dep:.7,depL:.25,tire:.85,tireL:.5,gG:150,cG:800,cap:6,trib:.5,hostG:3,hostC:6};
const CAMPK={pass:'관문',road:'길목',side:'길목'};
const campT=S=>Math.max(0,Math.min(S.title||0,5));
function campSt(S){const T=campT(S);if(!S.camp||S.camp.t!==T)S.camp={t:T,g:{},c:{}};return S.camp}
function campTh(S){if(!WM)return null;const T=campT(S),h=WM.th[T];if(!h)return null;return{T,me:h.me,liege:h.liege,peers:h.peers||[],gates:(h.gates||[]).map(String)}}
const campBase=S=>{const T=campT(S);return Math.round(4200*(1+Math.min(T,4)*.9)*(T>=5?1.3:1)*DF(S).foe)};
const campAgain=(S,k)=>{const D=S.campD;return D&&D.d===S.day?(D[k]||0):0};   /* 今日その指揮で出た回数（연전） */
function campLead(S,lead){const k=lead==='dep'?'dep':'me',n=campAgain(S,k),f=Math.pow(CAMPV.tire,n),R=v=>Math.round(v*f*100)/100;if(k==='me')return{k,nm:'직접',m:R(CAMPV.me),n};const d=(S.demons||[]).filter(x=>!x.fief).sort((a,b)=>(b.loy||0)-(a.loy||0))[0];
 return d?{k,nm:d.nm,id:d.id,m:R(CAMPV.dep+CAMPV.depL*Math.max(0,Math.min(100,d.loy||0))/100),n}:{k,nm:'부대장',m:R(CAMPV.dep),n}}
/* 的：'g<길목>'・'c<城>' */
function campTarget(S,tg){const h=campTh(S);if(!h||!tg)return null;const st=campSt(S),id=String(tg).slice(1);
 if(tg[0]==='g'){const g=WM.gates[id];if(!g||h.gates.indexOf(id)<0)return null;const kind=g.lat?'side':(g.a===h.me&&g.b===h.liege)?'pass':'road';return{tg:'g'+id,gate:1,k:id,kind,nm:g.nm,kn:CAMPK[kind],done:!!st.g[id]}}
 const n=+id;if(n===h.liege)return{tg:'c'+n,liege:1,id:n,L:WM.lords[n],nm:WM.lords[n].cs,done:0};if(h.peers.indexOf(n)<0)return null;const L=WM.lords[n];
 return{tg:'c'+n,castle:1,id:n,L,nm:L.cs,away:h.T<5&&S.stage>=1&&String((CFG.foes[h.T]||[''])[0]).indexOf(L.nm)>=0,done:!!st.c[n]}}
function campPw(S,t){const b=campBase(S),V=CAMPV,T=campT(S);if(t.gate)return Math.round(b*V[t.kind]);return Math.round(b*(T>=5?V.duke:Math.max(.15,V.keep+V.keepR*(t.L.r-T)))*(t.away?V.away:1))}
function campGraph(S){const h=campTh(S);if(!h)return null;const st=campSt(S),held=new Set([h.me,...h.peers.filter(p=>st.c[p])]);return{h,st,held,E:h.gates.map(k=>({k,a:WM.gates[k].a,b:WM.gates[k].b,open:!!st.g[k]}))}}
/* 的までの道：持っている城から、いちばん少ない戦いで着く道。返す＝まだ取っていない物の並び（手前から） */
function campRoute(S,tg){const G=campGraph(S),t=campTarget(S,tg);if(!G||!t)return null;const{h,held,E,st}=G,D={},P={};held.forEach(n=>{D[n]=0;P[n]=[]});
 for(let it=0;it<8;it++)E.forEach(e=>[[e.a,e.b],[e.b,e.a]].forEach(([u,v])=>{if(D[u]==null||u===h.liege)return;const add=[...(e.open?[]:[{t:'g',k:e.k}]),...(held.has(v)?[]:[{t:'c',id:v}])],c=D[u]+add.length;if(D[v]==null||c<D[v]){D[v]=c;P[v]=P[u].concat(add)}}));
 if(!t.gate){if(t.liege&&!h.gates.length)return[{t:'c',id:t.id}];return P[t.id]||null}
 const g=WM.gates[t.k];let best=null;[g.a,g.b].forEach(n=>{if(n===h.liege||P[n]==null)return;if(!best||P[n].length<best.length)best=P[n]});return best?best.filter(x=>!(x.t==='g'&&x.k===t.k)).concat(st.g[t.k]?[]:[{t:'g',k:t.k}]):null}
/* 主君の本城への道が開いているか（작위전 の前に要る）。first＝手前の邪魔（'g..'／'c..'） */
function campRoad(S){const h=campTh(S);if(!h||h.liege<0)return{open:1,first:null,left:0};const r=campRoute(S,'c'+h.liege);if(!r)return{open:1,first:null,left:0};const f=r[0];return{open:r.length<=1,first:r.length>1?(f.t==='g'?'g'+f.k:'c'+f.id):null,left:Math.max(0,r.length-1)}}
function campQuote(S,tg,lead){const rt=campRoute(S,tg),t0=campTarget(S,tg);if(!t0)return null;const f=rt&&rt[0],ft=f?(f.t==='g'?'g'+f.k:'c'+f.id):t0.tg,t=campTarget(S,ft)||t0,L=campLead(S,lead),o=warOurs(S),mine=Math.round(o.pw*L.m);
 if(t.liege||t.done||!rt)return{t,t0,rt:rt||[],lead:L,mine,liege:!!t.liege,done:!!t.done};
 const pw=campPw(S,t),r=mine/Math.max(1,pw),p=r>=1.15?1:r<.95?0:Math.round((r-.95)/.2*100)/100,tl=1+CAMPV.tireL*L.n,lr=Math.min(.5,(p>=.5?CAMPV.lw*Math.min(1.6,1/Math.max(.4,r)):CAMPV.ll)*tl),T=campT(S),
  lost=Object.keys(TROOP).reduce((a,k)=>a+(S.troops[k]>0?Math.round(S.troops[k]*lr):0),0),
  loot=t.gate?Math.round(CAMPV.gG*SEAT[T].k*(t.kind==='pass'?2:1)):Math.round(CAMPV.cG*SEAT[t.L.r].k),cap=t.gate?0:Math.round(CAMPV.cap*SEAT[t.L.r].k),trib=t.gate?0:Math.round(SEAT[t.L.r].gov*CAMPV.trib);
 return{t,t0,rt,lead:L,mine,pw,r,p,band:oddsBand(r),lr,tl,lost,loot,cap,trib,n:t.gate?0:t.L.n,again:L.n}}
function campFight(S,tg,lead){if(S.B||S.pending)return{ok:0,msg:'방어전이 먼저입니다'};const q=campQuote(S,tg,lead);if(!q)return{ok:0,msg:'갈 수 없는 곳입니다'};if(q.liege)return{ok:0,war:1};if(q.done)return{ok:0,msg:'이미 손에 넣은 곳입니다'};
 if(!q.mine)return{ok:0,msg:'보낼 병력이 없습니다'};
 if(!S.campD||S.campD.d!==S.day)S.campD={d:S.day};S.campD[q.lead.k]=(S.campD[q.lead.k]||0)+1;const st=campSt(S),t=q.t,win=q.p>=1||(q.p>0&&rng(S)<q.p),lr=Math.min(.5,(win?CAMPV.lw*Math.min(1.6,1/Math.max(.4,q.r)):CAMPV.ll)*q.tl),n0=warOurs(S).n;let lost=0;
 Object.keys(TROOP).forEach(k=>{if(!(S.troops[k]>0))return;const d=Math.round(S.troops[k]*lr);S.troops[k]-=d;lost+=d});const who=q.lead.k==='me'?'':` (대리 ${q.lead.nm})`;
 if(!win){S.streak=0;addLog(S,`${t.nm} 공략${who} — 밀려났다 · 병력 −${lost}`,'r');return{ok:1,win:0,lost,t,lead:q.lead}}
 const G=gradeOf(n0?lost/n0:0),gm=G.m*(1+streakOf(S));q.loot=Math.round(q.loot*gm);q.cap=Math.round((q.cap||0)*gm);S.streak=(S.streak||0)+1;S.gold+=q.loot;S.campN=(S.campN||0)+1;
 if(t.gate){st.g[t.k]=1;hostAdd(S,CAMPV.hostG);addLog(S,`${t.kn} ${t.nm}을(를) 뚫었다${who} · 전공 ${G.k} · +${q.loot} G · 병력 −${lost}`);return{ok:1,win:1,lost,loot:q.loot,t,lead:q.lead,grade:G.k,streak:S.streak,more:Math.max(0,q.rt.length-1)}}
 st.c[t.id]=1;hostAdd(S,CAMPV.hostC);[['o',.7],['r1',.2],['r2',.08],['r3',.02]].forEach(([k,r])=>{const n=Math.round(q.cap*r);if(n>0)penAdd(S,k,n)});
 addLog(S,`${t.nm} 함락${who} — ${CFG.titles[t.L.r]} ${t.L.nm}이(가) 무릎을 꿇었다 · 성 +${t.L.n} · +${q.loot} G · 포로 ${q.cap}마리 · 병력 −${lost}`);
 return{ok:1,win:1,lost,loot:q.loot,cap:q.cap,trib:q.trib,t,lead:q.lead,grade:G.k,streak:S.streak,more:Math.max(0,q.rt.length-1)}}
/* 手に入れた城の数（座の領＋今の舞台で落とした同輩の領）と、휘하 の月の貢ぎ */
function campCastles(S){if(!WM)return{n:0,all:0,vas:0};const T=campT(S),st=campSt(S),own=T>=1?WM.lords[WM.chain[T-1]].n:0,L=Object.keys(st.c).map(id=>WM.lords[id]).filter(Boolean);return{n:own+L.reduce((a,x)=>a+x.n,0),all:WM.n,vas:L.length,own}}
function campRows(S){if(!WM)return[];const st=campSt(S);return Object.keys(st.c).map(id=>{const L=WM.lords[id];return L?{k:'vas',id:'c'+id,nm:L.cs,who:L.nm,g:Math.round(SEAT[L.r].gov*CAMPV.trib)}:null}).filter(Boolean)}
/* ===== 전투력 の足し算と 결전（12/23 午後。企画_戦闘力と決戦.md）。数は全部 案 =====
   ユーザー「협회 전체 전투력도 수치화 하고 마왕 전투력도 수치화 해서 100찍으면 게임오버가 아니라 한판 붙은걸로」「전투력도 부대 전투력 부하 전투력 본인전투력등을 합산」
   「협회도 협회장 전투력과 부하들 전투력 합산」「마왕도 그냥 본인이 등판해서 '재밌겠군' 하면서 싸우는」。
   こちら＝부대（본대 전력。마왕 相手は 自前の兵だけ）＋부하（엔트리・별동대 の 히로인＋忠誠 50 以上の 부관）＋본인。
   협회＝협회장＋간부 3（관계 で半分まで減る）＋길드 6（捕まえた数で減る）。跳ね返すと −35%（1 日 1% 戻る）・次は ＋15%。
   마왕＝本人 1 人。카르마 100 → 3 日後に 총공격／공격성 100 → 次の日に 마왕。当日は時間が止まり、duelFight で決める。 */
const PWV={hx:[.5,1,2],demB:200,demT:100,demN:2,demLoy:50,meLv:60,meSt:4};
const ASSOCV={chair:3600,exec:{fin:1800,sec:2200,insp:2700},guild:{fang:3500,gold:3300,crow:2700,silver:3500,holy:2400,assoc:2300},relCut:200,capCut:.001,capMax:.3,dmg:.35,heal:.01,more:.15,moreMax:.6,warn:3,karma:60,capB:60,capG:20,loot:30000,lw:.08,ll:.18,fort:500,fortMax:.2};
const LORDV={pw:40000,warn:1};
const demRank=d=>+((String(d.id||'').match(/\d+/)||[0])[0])||0;
function powerOf(S,vs){const lord=vs==='lord',o=warOurs(S),mul=o.base?o.pw/o.base:1;
 const army=lord?Math.round(OWN.reduce((a,k)=>a+(S.troops[k]||0)*(KPW[k]||5)*tqOf(S,k)*trMul(S,k),0)*mul):o.pw,D=deckOf(S),ids=new Set([...D.f,...D.b,...D.r]);
 const E=S.dorm.filter(u=>u.entry||ids.has(u.u)),deck=Math.round(E.reduce((a,u)=>{const c=conq(u);return a+power(u)*PWV.hx[c>=80?2:c>=50?1:0]},0)*(E.some(u=>u.entry)?comboOf(S).m:1));
 const DM=(S.demons||[]).filter(d=>(d.loy||0)>=PWV.demLoy),dem=Math.round(DM.reduce((a,d)=>a+(PWV.demB+PWV.demT*demRank(d))*(d.noble?PWV.demN:1)*Math.min(100,d.loy)/100,0));
 const m=meOf(S),me=Math.round((m.lv||1)*PWV.meLv+Object.values(m.st).reduce((a,b)=>a+b,0)*PWV.meSt);
 return{vs:lord?'lord':'assoc',army,deck,dem,subs:deck+dem,me,total:army+deck+dem+me,nE:E.length,nD:DM.length,own:lord}}
function assocPower(S){const up=1+Math.min(ASSOCV.moreMax,ASSOCV.more*(S.asN||0)),m=DF(S).foe*up*(1-(S.asDmg||0)),rel=Math.max(0,Math.min(100,S.pact?(S.rel||0):0)),rc=1-rel/ASSOCV.relCut,R=[];
 R.push({k:'chair',g:'chair',nm:EXEC.chair.nm,v:Math.round(ASSOCV.chair*m)});
 Object.keys(ASSOCV.exec).forEach(k=>R.push({k,g:'exec',nm:EXEC[k].nm,v:Math.round(ASSOCV.exec[k]*m*rc)}));
 Object.keys(ASSOCV.guild).forEach(k=>{const c=Math.min(ASSOCV.capMax,guildOf(S,k)*ASSOCV.capCut);R.push({k,g:'guild',nm:GUILDS[k].nm,v:Math.round(ASSOCV.guild[k]*m*(1-c)),cut:c})});
 const sum=g=>R.filter(x=>x.g===g).reduce((a,x)=>a+x.v,0);return{rows:R,chair:sum('chair'),exec:sum('exec'),guild:sum('guild'),total:R.reduce((a,x)=>a+x.v,0),up,dmg:S.asDmg||0,rel,n:S.asN||0}}
function lordPower(S){const v=Math.round(LORDV.pw*DF(S).foe);return{rows:[{k:'lord',g:'lord',nm:'마왕',v}],total:v}}
const duelOn=S=>!!(S.duel&&S.duel.on);
function duelStart(S,k){if(S.duel||S.over)return false;S.duel={k,d:S.day+(k==='lord'?LORDV.warn:ASSOCV.warn),on:0};addLog(S,k==='lord'?'마왕이 옥좌에서 일어섰다 — 「재밌겠군.」':`협회가 총공격을 선언했다 — D-${ASSOCV.warn}`,'r');bump(S,'duel_'+k);return true}
function duelQuote(S,vs){const D=S.duel,k=vs||(D&&D.k);if(!k)return null;const P=powerOf(S,k),F=k==='lord'?lordPower(S):assocPower(S),fb=k==='assoc'?1+Math.min(ASSOCV.fortMax,fortOf(S)/ASSOCV.fort):1,mine=Math.round(P.total*fb),r=mine/Math.max(1,F.total),p=r>=1.15?1:r<.95?0:Math.round((r-.95)/.2*100)/100;
 return{k,d:D&&D.k===k?Math.max(0,D.d-S.day):null,on:!!(D&&D.k===k&&D.on),set:!!(D&&D.k===k),P,F,fb,mine,pw:F.total,r,p,band:oddsBand(r),cap:k==='assoc'?ASSOCV.capB+ASSOCV.capG*Object.keys(ASSOCV.guild).length:0,loot:k==='assoc'?ASSOCV.loot:0}}
function duelFight(S){const q=duelQuote(S);if(!q||!q.set)return{ok:0,msg:'지금은 맞설 상대가 없습니다'};if(!q.on)return{ok:0,msg:`아직 오지 않았습니다 — D-${q.d}`};
 const win=q.p>=1||(q.p>0&&rng(S)<q.p);S.duel=null;
 if(q.k==='lord'){if(win){S.won=1;S.over='마왕을 쓰러뜨렸다 — 이제 간수장이 마왕이다. 협회의 사자가 다시 찾아와 고개를 숙인다. 「변함없는 거래를 부탁드립니다.」';addLog(S,'마왕을 쓰러뜨렸다')}else{S.over='마왕이 직접 내려왔다. 「재밌겠군.」 — 맞섰지만, 닿지 않았다.';addLog(S,S.over,'r')}return{ok:1,k:'lord',win:win?1:0,q}}
 if(!win){S.over='협회의 총공격에 던전이 무너졌다 — 힘이 모자랐다.';addLog(S,S.over,'r');return{ok:1,k:'assoc',win:0,q}}
 const lr=Math.min(.3,ASSOCV.lw*Math.min(1.6,1/Math.max(.4,q.r))*1.4),n0=warOurs(S).n;let lost=0;Object.keys(TROOP).forEach(k=>{if(!(S.troops[k]>0))return;const d=Math.round(S.troops[k]*lr);S.troops[k]-=d;lost+=d});const G=gradeOf(n0?lost/n0:0),gm=G.m*(1+streakOf(S));q.loot=Math.round(q.loot*gm);q.cap=Math.round(q.cap*gm);S.streak=(S.streak||0)+1;
 if(q.fb>1)fortSpend(S);gmv(S,'karma',-(Math.max(0,(S.karma||0)-ASSOCV.karma)),'총공격 격퇴');S.asN=(S.asN||0)+1;S.asDmg=ASSOCV.dmg;S.gold+=q.loot;stoneAdd(S,RESV.stone.rep);
 [['o',.55],['r1',.28],['r2',.12],['r3',.05]].forEach(([k,r])=>{const n=Math.round(q.cap*r);if(n>0)penAdd(S,k,n)});Object.keys(GUILDS).forEach(g=>alertAdd(S,g,-ALWIN));
 addLog(S,`협회의 총공격을 물리쳤다 — 전공 ${G.k} · 포로 ${q.cap}마리 · +${q.loot} G · 병력 −${lost} · 카르마 ${ASSOCV.karma}`);return{ok:1,k:'assoc',win:1,q,lost,cap:q.cap,loot:q.loot,grade:G.k,streak:S.streak}}
/* ===== 자동 전투・전공（보상）・공출（12/23 午後。企画_自動戦闘と報酬と供出.md）。数は全部 案 =====
   ユーザー「자동 전투도 가능하게 하고 너무 우세하면」「보상시스템도 만들고」「영지가 늘어날수록 더 많은 히로인을 확보 가능하게」。
   자동＝작위전・방어전 を その場で決める（力 ×.85・損 ×1.25・보상 ×.8）。압도（元の比 1.5 以上）なら必ず勝つ。結果は warApply（今の決まり）へそのまま渡す。
   전공＝兵の損で S/A/B/C、보상 の倍。연승＝1 勝 +5%（最大 +25%）。공출＝月ごとに 城の数^0.85×6 마리。 */
const AUTOV={pen:.85,over:1.5,lw:.06,ll:.18,lossX:1.25,rew:.8,ko:.3};
const REWV={grade:[['S',.05,1.5],['A',.10,1.2],['B',.18,1],['C',9,.8]],streak:.05,streakMax:.25,atk:{g:1500,cap:30},def:{g:500,cap:8},gear:'S',mix:[['o',.7],['r1',.2],['r2',.08],['r3',.02]]};
const LEVYV={per:6,exp:.85};
const gradeOf=lr=>{const g=REWV.grade.find(x=>lr<=x[1])||REWV.grade[REWV.grade.length-1];return{k:g[0],m:g[2]}};
const streakOf=S=>Math.min(REWV.streakMax,REWV.streak*(S.streak||0));
function capAdd(S,n){let got=0;REWV.mix.forEach(([k,r])=>{const x=Math.round(n*r);if(x>0){penAdd(S,k,x);got+=x}});return got}
function rewardQuote(S,kind,auto){const t=Math.min(S.title||0,5),B=REWV[kind],m=(auto?AUTOV.rew:1)*(1+streakOf(S));return{g:Math.round(B.g*(t+1)*m),cap:Math.round(B.cap*(t+1)*m),streak:S.streak||0}}
/* 戦いの結果を入れる入口（手でも 자동 でも）。warApply の後に 전공・보상・연승 を付ける */
function warDone(S,X,auto){if(!warReal(S))return{ok:0,msg:'지금은 싸울 때가 아닙니다'};const n0=warOurs(S).n,def=warInfo(S).def,t0=Math.min(S.title||0,5),st0=S.streak||0;
 const R=warApply(S,X);if(!R.ok)return R;const lost=R.loss.reduce((a,x)=>a+x[1],0),lr=n0?lost/n0:0;R.auto=auto?1:0;R.lr=lr;
 if(!R.win){S.streak=0;return R}
 const G=gradeOf(lr),B=REWV[def?'def':'atk'],m=G.m*(auto?AUTOV.rew:1)*(1+Math.min(REWV.streakMax,REWV.streak*st0)),g=Math.round(B.g*(t0+1)*m),cap=capAdd(S,Math.round(B.cap*(t0+1)*m));S.gold+=g;S.streak=st0+1;
 let gear=null;if(G.k===REWV.gear&&!auto){const K=Object.keys(GSLOT),sl=K[S.uid%K.length],v=12+t0*4;gear={i:S.uid++,k:'gear',sl,v,nm:`전리품 ${GSLOT[sl]}`,g:v*12,up:0};S.items.push(gear)}
 let rel='',stone=Math.round(RESV.stone.win[def?'def':'atk']*(t0+1)*m);if(G.k===REWV.gear&&!auto){if(def)stone+=RESV.stone.s;else{const rk=Object.keys(RESV.relic).find(k=>RESV.relic[k].t===Math.min(S.title||0,5));if(rk){relicAdd(S,rk,1);rel=RESV.relic[rk].nm}}}stoneAdd(S,stone);const lm=Math.max(1,Math.round((t0+1)*m)),herb=MATWIN.herb*lm,spice=MATWIN.spice*lm;matAdd(S,'herb',herb);matAdd(S,'spice',spice);
 R.rew={grade:G.k,m:G.m,g,cap,gear:gear?gear.nm:'',streak:S.streak,rel,stone,herb,spice};addLog(S,`전공 ${G.k} — 전리품 +${g} G · 포로 ${cap}마리 · 마석 +${stone} · 약초 +${herb} · 향신료 +${spice}${gear?' · '+gear.nm:''}${rel?' · '+rel+' +1':''}${S.streak>1?' · 연승 '+S.streak:''}`);return R}
function autoQuote(S){if(!warReal(S)||S.B)return null;const O=warOdds(S),r0=Math.min(O.r,O.rd),r=r0*AUTOV.pen,p=r>=1.15?1:r<.95?0:Math.round((r-.95)/.2*100)/100,def=warInfo(S).def;
 const lw=Math.min(.4,AUTOV.lw*Math.min(1.6,1/Math.max(.4,r))*AUTOV.lossX),ll=Math.min(.5,AUTOV.ll*AUTOV.lossX),n=O.o.n;
 return{r0,r,p,over:r0>=AUTOV.over,band:oddsBand(r),def,lw,ll,lostW:Math.round(n*lw),lostL:Math.round(n*ll),grade:gradeOf(lw).k,rew:rewardQuote(S,def?'def':'atk',1),O}}
function autoWar(S){const q=autoQuote(S);if(!q)return{ok:0,msg:S.B?'이미 싸우는 중':'지금은 싸울 때가 아닙니다'};const win=q.p>=1||(q.p>0&&rng(S)<q.p),lr=win?q.lw:q.ll,loss={};Object.keys(TROOP).forEach(k=>{if(S.troops[k]>0)loss[k]=Math.round(S.troops[k]*lr)});
 let ko=[];if(!win){const D=deckOf(S),ids=[...D.f,...D.b,...D.r];ko=ids.slice(0,Math.ceil(ids.length*AUTOV.ko))}
 const R=warDone(S,{w:win?1:0,loss,fed:0,ko},1);if(R.ok)R.q={r0:q.r0,p:q.p,over:q.over};return R}
/* 공출：持っている城の数で、月ごとに 히로인 が 가축 우리 へ */
function levyQuote(S){const cs=campCastles(S),n=cs.n||0;return{cas:n,n:n?Math.round(LEVYV.per*Math.pow(n,LEVYV.exp)):0}}
function levyMonth(S){const q=levyQuote(S);if(!q.n)return 0;const got=capAdd(S,q.n);S.levyLast={d:S.day,n:got,cas:q.cas};S.levyN=(S.levyN||0)+got;addLog(S,`공출 — 성 ${q.cas}곳에서 ${got}마리가 가축 우리로`);return got}
/* ===== 재화・용광로（12/23 夜・第 2 版。企画_資源と強化と建築.md）。数は全部 案 =====
   ユーザー「이 게임에서 히로인은 재화인거, 다른 자원들 … 장비 강화 등등 건축 등」
   「재화들이 전부 히로인을 추출해서 하는거네,,,」「그 용광로가 장비 강화할떄 히로인의 몸에 마석과 재료를 넣어서 같이 녹여서 강화하는 설정임」「CG도 있고」「재화도 다양하게 하고」。
   강화＝용광로：그릇（히로인 1 마리）の体に 마석 と 재료（광석・영물）を詰めて、生きたまま一緒に溶かす（既定 企画_施設と派遣.md ③。CG＝smelting 5 枚）。
   그릇 の 용량（마석の数）を越えて詰めると 途中で死ぬ事がある＝失敗（既定「死ぬと魔力が循環しない」）。出来ない事は作らない：小さい 그릇 でも押せる・失敗の率が先に見える。
   재화 の出どころを分ける：마석＝광맥（月・城の数）／戦いの 전리품／암시장、광석＝노동／광산（月）、영물＝座の特産（月）／전공 S。히로인 から取る物は 고기 だけ。
   마석 は 数で持つ（S.res.stone。月に数百 入るので 아이템 1 個ずつにしない）。마력 훈련 にも同じ数を使う。古い保存の 아이템（k:'stone'）も stoneN が数える。 */
const RESV={craft:300,vas:.5,
 stone:{cas:3,seat:[0,4,8,14,22,32],win:{def:2,atk:5},rep:40,s:10},
 ore:{cas:40,seat:[0,60,120,200,300,420]},
 relic:{silk:{nm:'실타래',t:1,m:2,at:'실의 성'},venom:{nm:'뱀독',t:2,m:2,at:'뱀의 강'},gorgon:{nm:'석화석',t:3,m:2,at:'돌의 뜰'},blood:{nm:'혈주',t:4,m:1,at:'밤의 성'},scale:{nm:'용린',t:5,m:1,at:'용의 화구'}}};
const ENHV={max:10,cap:[4,4,5,7,9,10],over:2,ore:40,hold:{o:2,r1:4,r2:6,r3:8,b:12,g:16},gainX:{b:1.5,g:2},relAlt:5,failK:1.2,failMax:.95,failStone:.5,
 slot:{w:['venom','scale'],a:['silk','gorgon'],c:['blood','blood']}};
const resOf=S=>{const R=(S.res=S.res||{});R.relic=R.relic||{};return R};
const relicOf=(S,k)=>resOf(S).relic[k]||0;
function relicAdd(S,k,n){if(!RESV.relic[k]||!n)return 0;const R=resOf(S);R.relic[k]=Math.max(0,(R.relic[k]||0)+n);return n}
const meatAll=S=>Math.round(Object.values(S.larder||{}).reduce((a,b)=>a+(b||0),0)*10)/10;
const stoneN=S=>(resOf(S).stone||0)+S.items.reduce((a,x)=>a+(x.k==='stone'?1:0),0);
function stoneAdd(S,n){n=Math.round(n||0);const R=resOf(S);if(n>=0){R.stone=(R.stone||0)+n;return n}let k=-n;const a=Math.min(R.stone||0,k);R.stone=(R.stone||0)-a;k-=a;for(let i=S.items.length-1;i>=0&&k>0;i--)if(S.items[i].k==='stone'){S.items.splice(i,1);k--}return n}
/* 제작：광석 300 → 장비 1（히로인 を溶かさずに作る。今までは 300 溜まると勝手に出来ていた） */
function craft(S){if(S.over)return{ok:0};if((S.ore||0)<RESV.craft)return{ok:0,msg:`광석 부족 (${S.ore||0} / ${RESV.craft})`};S.ore-=RESV.craft;const K=Object.keys(GSLOT),sl=K[S.uid%K.length],v=8+S.title*4,it={i:S.uid++,k:'gear',sl,v,nm:`광석 ${GSLOT[sl]}`,g:v*12,up:0};S.items.push(it);addLog(S,`제작 — ${it.nm} +${v} · 광석 −${RESV.craft}`);return{ok:1,it}}
/* 그릇：가축 우리 の群れ（'o'・'r1'・'r2'・'r3'）か、감옥・우리 の子（uid） */
function vesselOf(S,v){if(v==null||v==='')return null;if(typeof v==='string'&&BULKKG[v]){const n=bulkOf(S)[v]||0;return n>0?{v,bulk:1,t:v,nm:CFG.tier[v].nm,hold:ENHV.hold[v],x:1,n}:null}
 const u=[...S.jail,...S.pen].find(x=>x.u===+v);return u?{v:u.u,u,t:u.t,id:u.id,nm:u.nm,hold:ENHV.hold[u.t]||ENHV.hold.r1,x:ENHV.gainX[u.t]||1,n:1}:null}
function vesselList(S){const L=[];BULKT.forEach(t=>{const V=vesselOf(S,t);if(V)L.push(V)});[...S.jail,...S.pen].forEach(u=>L.push(vesselOf(S,u.u)));return L}
/* 강화 */
const gearFind=(S,iid)=>S.items.find(x=>x.i===iid&&x.k==='gear')||S.dorm.flatMap(u=>Object.values(u.gear||{})).find(x=>x.i===iid);
const enhCap=S=>ENHV.cap[Math.max(0,Math.min(ENHV.cap.length-1,facLv(S,'smith')))];
function enhNeed(S,it){const n=(it.up||0)+1;if(n>ENHV.max)return null;const cap=enhCap(S),over=n>cap,x=over?ENHV.over:1,brk=n===5||n===10,rk=ENHV.slot[it.sl]||ENHV.slot.w,free=!!(S.freeForge&&!brk);
 let rel=null,stone=free?0:n*x;if(brk){const k=rk[n===5?0:1],need=n===5?1:2,h=relicOf(S,k),miss=Math.max(0,need-h);rel={k,nm:RESV.relic[k].nm,at:RESV.relic[k].at,n:need,have:h,miss,use:need-miss,alt:miss*ENHV.relAlt};stone+=rel.alt}
 return{n,brk,cap,over,x,free,stone,ore:free?0:ENHV.ore*n*x,rel}}
const enhFail=(stone,hold)=>stone>hold?Math.round(Math.min(ENHV.failMax,(stone-hold)/stone*ENHV.failK)*100)/100:0;
function enhQuote(S,iid,v,rc){const it=gearFind(S,+iid);if(!it||it.k!=='gear')return null;const b=enhNeed(S,it);if(!b)return{it,max:1,cap:enhCap(S)};
 const r=rcOf(rc),K=FORGEV.st[r.st],PO=FORGEV.po[r.po]||{},MX=FORGEV.mx[r.mx],ore=Math.round(b.ore*(MX.ox||1));
 const V=vesselOf(S,v),have={stone:stHave(S,r.st),ore:S.ore||0},lack=[],d0=Math.max(1,Math.round(it.v/10))*(b.brk?2:1);
 if(have.stone<b.stone)lack.push('stone');if(have.ore<ore)lack.push('ore');const po=r.po?{k:r.po,nm:PO.nm,have:Math.floor(matN(S,r.po))}:null;if(po&&po.have<1)lack.push('po');
 const hold=V?Math.round(V.hold*(PO.hx||1)*10)/10:0,load=Math.round(b.stone*K.load*10)/10;let fail=null,hp=null;
 if(V){let p=enhFail(load,hold)*(PO.fx||1)*(MX.fx||1)+(PO.fa||0);if(MX.hp&&!V.bulk){hp=Math.round(V.u.dur/(V.u.durMax||100)*100);if(hp<MX.hp)p+=(MX.hp-hp)/100}fail=Math.round(Math.min(ENHV.failMax,Math.max(0,p))*100)/100}
 const gx=Math.round(K.gx*(PO.gx||1)*(MX.gx||1)*100)/100,d=V?Math.max(1,Math.round(d0*V.x*gx)):Math.max(1,Math.round(d0*gx));
 return{it,...b,ore,rc:r,stNm:K.nm,V,have,lack,po,hold,load,hp,fail,gx,d,d0,v1:it.v+d}}
function enhance(S,iid,v,rc){if(S.over)return{ok:0};const q=enhQuote(S,iid,v,rc);if(!q)return{ok:0};if(q.max)return{ok:0,msg:'강화 +10 — 끝'};
 if(!q.V)return{ok:0,need:'v',msg:'그릇 없음'};if(q.lack.length){const k=q.lack[0];return{ok:0,lack:k,msg:k==='po'?`${q.po.nm} 부족 (0 / 1)`:`${k==='stone'?q.stNm:'광석'} 부족 (${q.have[k]} / ${q[k]})`}}
 const V=q.V,it=q.it,who=V.nm,r=q.rc;if(V.bulk)bulkOf(S)[V.t]-=1;else{take(S,V.u.u);dexAdd(S,V.id,'smelt')}bump(S,'smelt');if(r.po)matAdd(S,r.po,-1);if(r.st!=='stone'||r.po||r.mx!=='fast')bump(S,'recipe');
 if(q.fail>0&&rng(S)<q.fail){const ls=Math.ceil(q.stone*ENHV.failStone);stTake(S,r.st,ls);if(r.st!=='shard')matAdd(S,'shard',ls);addLog(S,`용광로 — ${who}: 채우다 숨이 끊겼다 · ${q.stNm} −${ls}`,'r');return{ok:1,fail:1,who,id:V.id||null,bulk:V.bulk?V.t:'',lost:ls,nm:it.nm,n:q.n,p:q.fail,rc:r,stNm:q.stNm,shard:r.st!=='shard'?ls:0}}
 stTake(S,r.st,q.stone);S.ore=(S.ore||0)-q.ore;if(q.rel&&q.rel.use)relicAdd(S,q.rel.k,-q.rel.use);if(q.free)S.freeForge--;
 const v0=it.v;it.up=q.n;it.v+=q.d;it.g=it.v*12;if(q.brk)it.brk=(it.brk||0)+1;if(!V.bulk&&V.x>1)it.by=who;bump(S,q.brk?'brk':'enh');coopAdd(S,'smith',1);
 addLog(S,`용광로 — ${who} · ${it.nm} ${q.brk?'담금':'강화'} +${q.n} (+${q.d})${q.over?' · 무리 ×'+ENHV.over:''}`);
 return{ok:1,d:q.d,n:q.n,brk:q.brk,over:q.over,who,id:V.id||null,bulk:V.bulk?V.t:'',nm:it.nm,stone:q.stone,ore:q.ore,rel:q.rel&&q.rel.use?[q.rel.nm,q.rel.use]:null,v0,v1:it.v,x:V.x,rc:r,stNm:q.stNm,po:q.po?q.po.nm:'',gx:q.gx}}
const reforge=(S,iid,v,rc)=>enhance(S,iid,v,rc);
/* 月ごと：座と 城から 영물（特産）・마석（광맥）・광석（광산） */
function resQuote(S){const T=Math.min(S.title||0,5),cs=campCastles(S),vas=cs.vas||0,n=cs.n||0,rows=[];Object.keys(RESV.relic).forEach(k=>{const r=RESV.relic[k];if(T<r.t)return;const m=r.m+(r.t===T?Math.floor(vas*RESV.vas):0);rows.push({k,nm:r.nm,at:r.at,n:m})});
 return{rows,sum:rows.reduce((a,r)=>a+r.n,0),cas:n,stone:T>=1?RESV.stone.seat[T]+n*RESV.stone.cas:0,ore:T>=1?RESV.ore.seat[T]+n*RESV.ore.cas:0,herb:MATSEAT.herb[T]||0,spice:MATSEAT.spice[T]||0,pure:MATSEAT.pure[T]||0}}
function resMonth(S){const q=resQuote(S);if(!q.sum&&!q.stone&&!q.ore)return q;q.rows.forEach(r=>relicAdd(S,r.k,r.n));stoneAdd(S,q.stone);S.ore=(S.ore||0)+q.ore;matAdd(S,'herb',q.herb);matAdd(S,'spice',q.spice);matAdd(S,'pure',q.pure);
 addLog(S,`영지 — 마석 +${q.stone} · 광석 +${q.ore}${q.herb?` · 약초 +${q.herb} · 향신료 +${q.spice}`:''}${q.pure?` · 정석 +${q.pure}`:''}${q.rows.length?' · '+q.rows.map(r=>r.nm+' +'+r.n).join(' · '):''}`);
 const X={rel:q.rows.map(r=>[r.nm,r.n]),st:q.stone,ore:q.ore};if(S.levyLast&&S.levyLast.d===S.day)Object.assign(S.levyLast,X);else S.levyLast={d:S.day,n:0,cas:q.cas,...X};return q}
/* 재화 の一覧（画面用） */
function resRows(S){const B=bulkOf(S),q=resQuote(S);return{hero:{o:B.o||0,r:(B.r1||0)+(B.r2||0)+(B.r3||0),jail:S.jail.length,dorm:S.dorm.length},gold:S.gold,meat:meatAll(S),stone:stoneN(S),ore:S.ore||0,month:{stone:q.stone,ore:q.ore,relic:q.sum,herb:q.herb,spice:q.spice,pure:q.pure},
 mat:Object.keys(MATV).map(k=>({k,...MATV[k],n:matN(S,k),m:q[k]||0})),dish:(L=>({n:L.length,g:L.reduce((a,x)=>a+(x.g||0),0)}))(S.items.filter(x=>x.k==='dish')),cook:{n:slotsUsed(S,'cook'),cap:slotsOf(S,'cook')},
 liq:(L=>({n:L.length,g:L.reduce((a,x)=>a+(x.g||0),0)}))(S.items.filter(x=>x.k==='liq')),brew:{n:brewOf(S).length,cap:brewCap(S)},
 milk:{n:milkList(S).length,cap:milkCap(S),L:S.milkLast&&S.milkLast.d===S.day?S.milkLast.L:0,g:S.milkLast&&S.milkLast.d===S.day?S.milkLast.g:0},
 juice:{n:Math.floor(resOf(S).juice||0),g:Math.round(resOf(S).juiceG||0),rig:jcList(S).length,cap:jcCap(S),last:S.jcLast&&S.jcLast.d===S.day?S.jcLast.b:0},
 relic:Object.keys(RESV.relic).map(k=>{const r=RESV.relic[k],m=q.rows.find(x=>x.k===k);return{k,nm:r.nm,at:r.at,t:r.t,n:relicOf(S,k),m:m?m.n:0,on:(S.title||0)>=r.t}})}}
const TREAS=5000,DOMG=2000; function fiefDay(S){if(S.asDmg>0)S.asDmg=Math.max(0,Math.round((S.asDmg-ASSOCV.heal)*1000)/1000);if(S.day%30!==0)return;levyMonth(S);resMonth(S);const M=landMonth(S),tk=S.vaultT||0;S.vaultT=0;
 if(!tk){M.rows.filter(r=>r.k==='seat').forEach(r=>{S.gold+=r.g;addLog(S,`직할령 수입 +${r.g} G`)});const gv=M.rows.filter(r=>r.k==='gov');if(gv.length){const g=gv.reduce((a,r)=>a+r.g,0);S.gold+=g;addLog(S,`영지 ${gv.length}곳의 수입 +${g} G`)}
  /* 確 12/23：조공 の 던전 は、관할 の貴族を倒した後は こちらへ貢ぐ */M.rows.filter(r=>r.k==='trib').forEach(r=>{S.gold+=r.g;addLog(S,`${r.nm}의 조공 +${r.g} G`)});{const vs=M.rows.filter(r=>r.k==='vas');if(vs.length){const g=vs.reduce((a,r)=>a+r.g,0);S.gold+=g;addLog(S,`휘하 ${vs.length}곳의 공물 +${g} G`)}}}
 else{const g=Math.max(0,M.sum-tk);if(g){S.gold+=g;addLog(S,`영지 수입 +${g} G`)}}}
/* 魔王の声（確：姿は見せない、声だけ。調子は「錠剤の補充」） */
const LORD={trib:['「…받았다.」','「다음.」','「모자라다. 더 가져와라.」'],short:'「이번 달 몫이, 모자라구나.」',full:'「이번 달 몫은 찼다. 다음 달도.」',pro:['브레이크의 밤. S급 헌터였던 나는 혼자 남아 마왕 앞에 섰고, 손가락 하나에 졌다.','「죽이기엔 아깝구나. 내 던전에서 강해져서, 복수해 보거라.」','늑대인간이 된 몸은 던전 맨 가장자리, 거미 남작 네필라의 거미줄에 떨어졌다.','「마왕님의 냄새가 나는군요. 먹을 수 없는 것은, 일을 시킵니다.」','실의 성 지하 감옥. 남작의 간수가 되었다. 위로는 자작, 백작, 후작, 공작 — 그리고 마왕.','「달마다 마왕님의 몫을 바치세요. 모자라면, 당신부터 장부에서 지웁니다.」']};
/* ===== 大会（確 12/16：「ヒロイン調理大会やオナホ大会のように、仕込んで納品して金を稼ぐイベントが要る」）。10日ごと・種目は順番。数は案 =====
   金は稼ぎにくい世界で、大きく稼げるのは大会。そのために育てる・仕込む。出した子は戻らない種目と戻る種目がある */
const CONTEST={
 cook:{nm:'히로인 조리 대회',at:'주방 · 요리장 주최',gone:1,prize:[2400,1000,400,60],note:'통째로 요리해 납품합니다. 돌아오지 않습니다',f:(S,u)=>{const w=weigh(u);return[['살집 · 무게',Math.round(Math.min(40,(w.kg-45)*1.6))],['내구(신선도)',Math.round(u.dur/u.durMax*25)],['안 쓴 몸(대여·시식 적음)',Math.round(wornOf(u)*15)],['손질(안 비움 −)',u.bd&&u.bd.dung>.5?-10:5],['요리장 협력',Math.round(coopOf(S,'cook')*.15)]]}},
 ona:{nm:'오나홀 대회',at:'암시장 · 브로커 주최',gone:1,prize:[2800,1200,450,60],note:'가공해서 납품합니다. 돌아오지 않습니다',f:(S,u)=>[['질 개발',Math.round(u.part.vag*.3)],['항문 개발',Math.round(u.part.anal*.25)],['입 개발',Math.round(u.part.mouth*.15)],['명기',traits(u).filter(t=>t.startsWith('명기')).length*8],['복종(안 문다)',Math.round(u.obe*.15)]]},
 serve:{nm:'봉사 경연',at:'마족 연회장',gone:0,prize:[1500,650,250,40],note:'하룻밤 내보냅니다. 내구 −20, 다음 날 돌아옵니다',f:(S,u)=>[['입 개발',Math.round(u.part.mouth*.3)],['가슴 개발',Math.round(u.part.breast*.25)],['복종',Math.round(u.obe*.25)],['지능(말귀)',Math.round(u.int*.1)],['공포(굳는다 −)',-Math.round(u.fear*.1)]]},
 show:{nm:'품평회',at:'협회 지하 · VVIP',gone:0,assoc:1,prize:[2000,850,300,50],note:'무대에 세웁니다. 돌아옵니다 · 카르마 +3',f:(S,u)=>[['등급',({o:0,r1:6,r2:12,r3:20,b:32,g:45})[u.t]],['능력 평균',Math.round((u.st.str+u.st.vit+u.st.mag+u.st.agi+u.st.spi)/5*.3)],['내구',Math.round(u.dur/u.durMax*15)],['처녀',has(u,'처녀')?10:0],['수치심(볼거리)',Math.round(u.shame*.1)]]}};
/* 12/16 追加の種目（確：「名器大会など多様な大会を」）。10日ごとに3種目が同時に開く。1種目に1匹 */
Object.assign(CONTEST,{
 meiki:{nm:'명기 대회',at:'마족 연회장 · 귀족 심사',gone:0,prize:[3200,1300,500,60],note:'심사대에 올립니다. 내구 −20, 돌아옵니다 · 우승하면 인기 +1',f:(S,u)=>[['가장 잘 든 곳',Math.round(Math.max(u.part.vag,u.part.anal,u.part.mouth)*.3)],['명기',traits(u).filter(t=>t.startsWith('명기')).length*15],['넓힘(상한 150)',Object.keys(u.ext||{}).length*6],['복종',Math.round(u.obe*.12)],['내구',Math.round(u.dur/u.durMax*10)]]},
 milk:{nm:'착유 대회',at:'가축 우리 · 가축지기 주최',gone:0,prize:[1400,600,220,40],note:'하루 동안 젖을 짭니다. 내구 −20, 돌아옵니다',f:(S,u)=>[['가슴 개발',Math.round(u.part.breast*.35)],['거유',has(u,'거유')?18:0],['살집',Math.round(Math.min(20,(weigh(u).kg-48)*.8))],['체력',Math.round(u.st.vit*.2)],['가축지기 협력',Math.round(coopOf(S,'herd')*.1)]]},
 endure:{nm:'버티기 대회',at:'마물 둥지 · 트롤 대장 주최',gone:0,prize:[1600,700,260,40],note:'트롤 병사들을 상대로 버팁니다. 내구 −40, 돌아옵니다',wear:40,f:(S,u)=>[['내구',Math.round(u.dur*.3)],['체력',Math.round(u.st.vit*.35)],['튼튼',has(u,'튼튼')?12:has(u,'허약')?-12:0],['공포(먼저 기절 −)',-Math.round(u.fear*.12)]]},
 breed:{nm:'다산 품평',at:'농장 · 벌레 여왕 주최',gone:1,prize:[1800,800,300,50],note:'벌레 여왕의 농장에 넘깁니다. 돌아오지 않습니다',f:(S,u)=>[['다산',has(u,'다산')?25:0],['체력',Math.round(u.st.vit*.3)],['내구',Math.round(u.dur/u.durMax*20)],['살집',Math.round(Math.min(15,(weigh(u).kg-48)*.6))],['여왕 협력',Math.round(coopOf(S,'queen')*.12)]]},
 pig:{nm:'통구이 담음새 품평',at:'주방 · 요리사 주최',gone:1,prize:[1500,650,250,50],note:'구워서 연회 상에 올립니다. 돌아오지 않습니다',f:(S,u)=>[['등급(얼굴·몸)',({o:0,r1:8,r2:16,r3:26,b:38,g:50})[u.t]],['싱싱함',Math.round(25*u.dur/u.durMax)],['덜 쓴 몸',Math.round(wornOf(u)*15)],['속을 비웠다',u.bd&&u.bd.dung<=.2?10:0],['주방 협력',Math.round(coopOf(S,'cook')/10)]]},
 doll:{nm:'인형 대회',at:'암시장 · 수집가 심사',gone:1,prize:[2200,900,350,60],note:'상자에 담아 넘깁니다. 돌아오지 않습니다',f:(S,u)=>[['복종',Math.round(u.obe*.35)],['비어 있음(지능 낮음)',Math.round((100-u.int)*.25)],['수치심 없음',Math.round((100-u.shame)*.15)],['내구',Math.round(u.dur/u.durMax*12)]]}});
CONTEST.mast={nm:'자위 대회 (연회 개막 행사)',at:'마족 연회장',gone:1,lastRoast:1,aucM:[2.5,1.8,1.3],prize:[0,0,0,150],note:'무대에서 자위 솜씨를 겨룹니다. 꼴찌는 그 자리에서 오븐에 구워져 연회의 첫 접시가 됩니다 (보상 150 G). 나머지는 경매로 팔립니다 (1등 경매가 ×2.5, 2등 ×1.8, 3등 ×1.3). 출전한 히로인은 돌아오지 않습니다',f:(S,u)=>[['자위 가르치기',Math.min(40,lsN(u,'mast')*8)],['질 개발',Math.round(u.part.vag*.2)],['가슴 개발',Math.round(u.part.breast*.15)],['수치심 없음',Math.round((100-u.shame)*.15)],['등급(얼굴)',({o:0,r1:3,r2:6,r3:10,b:16,g:22})[u.t]],['공포(굳는다 −)',-Math.round(u.fear*.1)]]};
const CPOOL=['cook','ona','serve','show','meiki','milk','endure','breed','pig','doll','mast','serve'];
const conIdx=S=>Math.floor((S.day-1)/10);
function contestList(S){const n=conIdx(S);return[0,1,2].map(i=>CPOOL[(n*3+i)%CPOOL.length])}
const contestNow=S=>contestList(S)[0];
const contestOn=S=>S.day%10===0;
const contestDone=(S,k)=>!!(S.conDone&&S.conDone.d===S.day&&S.conDone[k]);
function contestScore(S,u,k){const L=CONTEST[k||contestNow(S)].f(S,u);return{L,score:Math.max(0,L.reduce((a,x)=>a+x[1],0))}}
const contestBar=S=>Math.round(38+S.day/8);
function contestEnter(S,uid,k){k=k||contestNow(S);const X=CONTEST[k];if(X&&X.assoc&&!aOpen(S,'show'))return aMsg(S,'show');if(!X||!contestList(S).includes(k))return{ok:0,msg:'이번 대회에 열리는 종목이 아닙니다'};if(!contestOn(S))return{ok:0,msg:`대회는 ${10-S.day%10}일 뒤에 열립니다`};if(contestDone(S,k))return{ok:0,msg:'이 종목에는 이미 출전시켰습니다'};const inD=S.dorm.find(x=>x.u===uid),u=inD||find(S,uid);if(!u)return{ok:0,msg:'없음'};const q=contestScore(S,u,k),b=contestBar(S),R=[b+rng(S)*22,b-8+rng(S)*22,b-16+rng(S)*22].sort((a,b)=>b-a).map(Math.round),rank=R.filter(r=>r>q.score).length,g=X.aucM&&rank<3?Math.round(price(S,u,'auction')*X.aucM[rank]):X.prize[rank];
 if(!S.conDone||S.conDone.d!==S.day)S.conDone={d:S.day};S.conDone[k]=1;S.gold+=g;S.conWin=S.conWin||{};if(rank===0)S.conWin[k]=(S.conWin[k]||0)+1;if(X.assoc)gmv(S,'karma',(3),'대회 출전');dexAdd(S,u.id,'con');let w='';const roast=X.lastRoast&&rank===3;
 if(X.gone||roast){if(inD)S.dorm.splice(S.dorm.indexOf(u),1);else take(S,uid);w=tagAdd(S,u,X.nm)}else{u.dur=Math.max(1,u.dur-(X.wear||20));owUse(S,u);u.shame=Math.max(0,u.shame-8);if(rank===0)u.pop=(u.pop||0)+1}
 addLog(S,roast?`${X.nm} — ${u.nm} 꼴찌 · 오븐에 구워 연회의 첫 접시가 되었다 · +${g} G`:`${X.nm} — ${u.nm} ${rank<3?(rank+1)+'등':'등외'}${X.aucM?' · 경매로 팔려 갔다':''} · +${g} G`);return{ok:1,k,nm:u.nm,id:u.id,rank,g,score:q.score,R,w,gone:X.gone||roast,roast}}
/* ===== 納品の注文（確：「VVIP接待用に高級娼妓に育てて送る」「低品質の奴隷として送ることもできる」＝金の稼ぎ方を多様に）。7日ごとに3件 ===== */
const ORDER={
 vvip:{nm:'VVIP 전속 창기',who:'협회 VVIP',n:1,assoc:1,note:'예기 · 복종 80 · 두 곳 이상 개발 70',t:(S,u)=>u.int>=70&&u.obe>=80&&Object.values(u.part).filter(v=>v>=70).length>=2,pay:(S,L)=>6000+Math.round(L.reduce((a,u)=>a+value(u),0)*.5)},
 geiki:{nm:'야회용 예기',who:'마족 귀족',n:1,note:'지능 70 · 복종 50',t:(S,u)=>u.int>=70&&u.obe>=50,pay:(S,L)=>2000+Math.round(L.reduce((a,u)=>a+value(u),0)*.4)},
 virgin:{nm:'처녀 납품',who:'협회 VVIP',n:1,assoc:1,note:'처녀 · 수치심 60 이상',t:(S,u)=>has(u,'처녀')&&u.shame>=60,pay:(S,L)=>900+Math.round(L.reduce((a,u)=>a+value(u),0)*1.2)},
 meiki:{nm:'명기 한 점',who:'수집가',n:1,note:'명기 특성',t:(S,u)=>traits(u).some(x=>x.startsWith('명기')),pay:(S,L)=>3500},
 slave:{nm:'저품질 노예 묶음',who:'암시장 브로커',n:5,note:'등급 무관 5마리를 묶음으로 납품합니다',t:()=>true,pay:(S,L)=>250+Math.round(L.reduce((a,u)=>a+value(u),0)*.25)},
 mine:{nm:'광산 노역',who:'대장장',n:3,note:'내구 80 이상 셋',t:(S,u)=>u.dur>=80,pay:(S,L)=>700},
 test:{nm:'실험체',who:'리치',n:2,note:'등급 무관 2마리 — 지능이 높을수록 값이 오릅니다',t:()=>true,pay:(S,L)=>120+Math.round(L.reduce((a,u)=>a+u.int,0)*3)},
 fat:{nm:'연회 통구이 주문',who:'요리장',n:2,note:'내구 80% 이상이고 속을 비운 히로인 2마리 — 통째로 상에 올립니다',t:(S,u)=>u.dur>=u.durMax*.8&&u.bd&&u.bd.dung<=.2,pay:(S,L)=>Math.round(L.reduce((a,u)=>a+value(u)*.6+250,0))},
 toilet:{nm:'변기용',who:'협회 지부',n:2,assoc:1,note:'복종 30 이상 둘 — 망가져도 되는 것',t:(S,u)=>u.obe>=30,pay:(S,L)=>500},
 broken:{nm:'망가진 것 처분',who:'가축지기',n:3,note:'지능 40 이하 셋 — 사료로',t:(S,u)=>u.int<=40,pay:(S,L)=>240}};
const OKEYS=Object.keys(ORDER);
function orderBoard(S){const w=Math.floor((S.day-1)/7);if(S.ord&&S.ord.w===w)return S.ord;const L=[],used={};while(L.length<3){const k=OKEYS[ri(S,0,OKEYS.length-1)];if(used[k])continue;used[k]=1;L.push({k,done:0})}if(!L.some(o=>o.k==='slave'||o.k==='test'))L[2]={k:'slave',done:0};S.ord={w,L};return S.ord}
function orderPick(S,k){const O=ORDER[k],fine=['vvip','geiki','meiki','virgin'].includes(k),A=[...S.jail,...S.pen,...(fine?S.dorm:[])].filter(u=>!u.entry&&O.t(S,u)).sort((a,b)=>value(a)-value(b));return{have:A.length,L:A.slice(0,O.n),ok:A.length>=O.n}}
function orderFill(S,i){const B=orderBoard(S),o=B.L[i];if(!o)return{ok:0};if(ORDER[o.k]&&ORDER[o.k].assoc&&!aOpen(S,'order'))return aMsg(S,'order');if(o.done)return{ok:0,msg:'이미 납품한 주문입니다'};const O=ORDER[o.k],p=orderPick(S,o.k);if(!p.ok)return{ok:0,msg:`조건에 맞는 히로인이 부족합니다 (${p.have}/${O.n}마리)`};const g=O.pay(S,p.L);p.L.forEach(u=>{const d=S.dorm.indexOf(u);if(d>=0)S.dorm.splice(d,1);else take(S,u.u);dexAdd(S,u.id,'ord');tagAdd(S,u,O.nm)});S.gold+=g;o.done=1;if(O.assoc)gmv(S,'karma',(2*O.n),'협회 납품');S.ordN=(S.ordN||0)+1;addLog(S,`납품 — ${O.nm} (${O.who}) · ${p.L.map(u=>u.nm).join(' · ')} · +${g} G`);return{ok:1,k:o.k,g,L:p.L.map(u=>({nm:u.nm,id:u.id}))}}
/* ===== 出荷（宿舎で仕上げた子を売る）。原材料の値ではなく、仕込んだ分が値になる。SALE は掛けない ===== */
const pavg=u=>(u.part.mouth+u.part.breast+u.part.vag+u.part.anal)/4;
const brN=(u,k)=>(u.breed||{})[k]||0,lsN=(u,k)=>(u.lesson||{})[k]||0;
const SHIP={
 courtesan:{nm:'VVIP 장난감',to:'협회 VVIP',assoc:1,need:'네임드 이상: 지능 70 · 복종 50 / 범용(개 마운트 인형): 복종 50 · 개 교배 훈련 3번 / 소모품: 개 교배 훈련 1번',ok:(S,u)=>(u.t==='b'||u.t==='g')?(u.int>=70&&u.obe>=50):(u.t==='o'?brN(u,'dog')>=1:(u.obe>=50&&brN(u,'dog')>=3)),f:(S,u)=>[['바탕 값',value(u)],['복종',Math.round(value(u)*u.obe/300)],['부위 개발',Math.round(value(u)*pavg(u)/150)],['명기',Math.round(value(u)*.5*traits(u).filter(t=>t.startsWith('명기')).length)],['인기',Math.round(value(u)*.2*(u.pop||0))],['개 교배 훈련',(u.t==='b'||u.t==='g')?0:Math.round(value(u)*.2*Math.min(5,brN(u,'dog')))]]},
 beast:{nm:'이종 교배 쇼용',to:'연회 · 다른 던전의 흥행주',need:'한 종족과 교배 훈련 3번 · 복종 40',ok:(S,u)=>u.obe>=40&&Object.values(u.breed||{}).some(n=>n>=3),f:(S,u)=>[['바탕 값',value(u)],['익힌 종족 수',Math.round(value(u)*.35*Object.keys(u.breed||{}).length)],['횟수',Math.round(value(u)*.03*Math.min(30,Object.values(u.breed||{}).reduce((a,b)=>a+b,0)))],['얀데레',u.yan?Math.round(value(u)):0]]},
 stuffed:{nm:'박제용',to:'귀족의 수집실 (돌아오지 않습니다)',need:'박제용 가꾸기 3번 · 내구 80% 이상(흠 없는 몸)',ok:(S,u)=>lsN(u,'groom')>=3&&u.dur>=u.durMax*.8,after:'가장 고운 자세로 굳혀져 수집실 유리장에 들어갔다.',f:(S,u)=>[['바탕 값',value(u)],['가꾸기',Math.round(value(u)*.3*Math.min(8,lsN(u,'groom')))],['안 쓴 몸',Math.round(value(u)*.5*wornOf(u))],['얼굴(등급)',Math.round(value(u)*({o:0,r1:.1,r2:.2,r3:.4,b:.8,g:1.2})[u.t])],['자세 굳히기',u.posed?Math.round(value(u)*.2):0]]},
 choke:{nm:'교살 쇼용',to:'헌터 협회 (연회용으로 비싸게 매입합니다. 돌아오지 않습니다)',assoc:1,spare:0,after:'무대에서 예쁘게 자위를 해 보인 뒤 목이 졸렸다. 손님이 「살려 줘라」 하면 살 수 있었다 — 아무도 말하지 않았다.',need:'교살 연습 3회 · 복종 50. 무대에서 자위를 해 보인 뒤 목이 졸립니다. 손님이 살려 주라고 하면 삽니다',ok:(S,u)=>u.obe>=50&&lsN(u,'choke')>=3,f:(S,u)=>[['바탕 값',value(u)],['협회 매입 웃돈',value(u)],['교살 연습',Math.round(value(u)*.3*Math.min(8,lsN(u,'choke')))],['얼굴(등급)',Math.round(value(u)*({o:0,r1:.1,r2:.2,r3:.4,b:.8,g:1.2})[u.t])],['자위 솜씨',Math.round(value(u)*.1*Math.min(5,lsN(u,'mast')))],['얀데레',u.yan?Math.round(value(u)):0]]},
 pet:{nm:'애완용',to:'마족 귀족',need:'호감 40 · 복종 50',ok:(S,u)=>u.aff>=40&&u.obe>=50,f:(S,u)=>[['바탕 값',value(u)],['호감',Math.round(value(u)*u.aff/80)],['복종',Math.round(value(u)*u.obe/150)],['정신 정복',Math.round(value(u)*conq(u)/100)]]},
 gladiator:{nm:'투기 노예',to:'다른 던전의 투기장',need:'전투력 200',ok:(S,u)=>power(u)>=200,f:(S,u)=>[['바탕 값',value(u)],['전투력',Math.round(value(u)*Math.min(1.5,power(u)/400))],['장비째',gearOf(u)*20],['얀데레',u.yan?Math.round(value(u)):0]]},
 broodmare:{nm:'씨받이',to:'교배장 · 가축지기',need:'체력 50 · 내구 100',ok:(S,u)=>u.st.vit>=50&&u.dur>=100,f:(S,u)=>[['바탕 값',value(u)],['체력',Math.round(value(u)*u.st.vit/100)],['다산',has(u,'다산')?Math.round(value(u)*.8):0]]},
 cheap:{nm:'저품질 노예',to:'암시장 브로커',need:'아무나',ok:()=>true,f:(S,u)=>[['바탕 값의 절반',Math.round(value(u)*.5)]]}};
/* 確 12/16：仕込んだ先の一番上は等級で決まる。汎用＝VVIPのおもちゃ／ネームド＝性奴隷／超越＝高級なおもちゃ */
/* 確：オレンジ・赤（汎用）は納品されると、そのVIPの飼い犬のマウント人形にされ、そのまま食われる用途 */
const topNm=u=>u.t==='g'?'고급 장난감':u.t==='b'?'성노예':'VIP 개 마운트 인형';
const shipNm=(u,k)=>k==='courtesan'?topNm(u):SHIP[k].nm;
/* 確 12/16：太らせると不細工になる。肉・料理の値は上がるが、見せる・抱く用途の値は下がる（58kgを超えた1kgごとに−4%、下限−60%）。絵は太らせない */
const looksOf=u=>{const kg=weigh(u).kg;return kg<=58?1:Math.max(.4,1-(kg-58)*.04)};
function shipQuote(S,u,k){const X=SHIP[k],L=X.f(S,u).filter(x=>x[1]),g=Math.round(L.reduce((a,x)=>a+x[1],0)*(1+S.market.auction/200));return{ok:X.ok(S,u),L,g}}
function ship(S,uid,k){const X=SHIP[k],u=S.dorm.find(x=>x.u===uid);if(X&&X.assoc&&!aOpen(S,'ship'))return aMsg(S,'ship');if(!X||!u)return{ok:0,msg:'숙소에 있는 히로인만 출하할 수 있습니다'};const q=shipQuote(S,u,k);if(!q.ok)return{ok:0,msg:'조건: '+X.need};if(X.after)addLog(S,`${u.nm} — ${X.after}`);S.dorm.splice(S.dorm.indexOf(u),1);S.gold+=q.g;if(X.assoc)gmv(S,'karma',(3),'VVIP 출하');S.market.auction=Math.max(CFG.marketMin,S.market.auction-6);dexAdd(S,u.id,'ship');S.shipN=(S.shipN||0)+1;const w=tagAdd(S,u,shipNm(u,k)+'로 출하');const m=mateOf(S,u);addLog(S,`${u.nm} → ${X.to} (${shipNm(u,k)}) · +${q.g} G${k==='courtesan'&&u.t!=='b'&&u.t!=='g'?' · VIP의 개가 올라탄 뒤 그대로 먹혔다':''}`);return{ok:1,nm:u.nm,id:u.id,g:q.g,k,w,pn:shipNm(u,k)}}
/* 魔王城の軍資金：一階ごとに補給の金が要る（金の価値を光らせる）。8000×階 */
const warChest=f=>8000*(f+1);
/* 経営育成の三つの道（確 12/16）：入荷してすぐ屠る＝底値／貸して使い潰す／よく育てて高く売る。稼いだ金でエントリーを強くする */
function paths(S,u){const meat=price(S,u,'meat'),cook=price(S,u,'cook');
 /* 貸す：内耐が尽きるまで何回貸せるか、回ごとに値が4%落ちる */
 let n=Math.max(0,Math.floor((u.dur-1)/CFG.exits.rent.wear)),rent=0,c={...u,lentN:u.lentN||0};for(let i=0;i<n;i++){rent+=price(S,c,'rent');c.lentN++}const after=Math.round(price(S,{...c,dur:Math.max(1,u.dur-n*CFG.exits.rent.wear)},'meat'));
 /* 育てる：服従100・部位80・知能はそのまま、で一番高い出荷先 */
 const t={...u,obe:100,aff:Math.max(u.aff,60),part:{mouth:80,breast:80,vag:80,anal:80},trainN:30,tr:(u.tr||[]).filter(x=>x!=='처녀')};let best=null;Object.keys(SHIP).forEach(k=>{const q=shipQuote(S,t,k);if(q.ok&&(!best||q.g>best.g))best={k,g:q.g,nm:shipNm(t,k)}});
 const days=Math.round(Math.max(0,100-u.obe)/6+(320-(u.part.mouth+u.part.breast+u.part.vag+u.part.anal))/9/3);
 return{meat,cook,rent:{n,g:rent,after,total:rent+after},ship:best?{...best,days,cost:days*CFG.dormUpkeep+Math.round(trainCost(u,'vag')*days*.7)}:null}}
/* 稼いだ金でエントリーを強くする（確）：特訓＝金を払って能力を等級の上限を超えて伸ばす。回ごとに高くなる */
/* 12/18 §9 A：특훈＝上限なしの育成（v3「無制限に育てる」）。値は回数に比例（旧 1.35 倍ずつ＝すぐ頭打ち）【案】 */ const BOOST0=600,BOOSTN=300; const boostCost=u=>Math.round(BOOST0+BOOSTN*(u.boost||0));
function boost(S,uid){const u=S.dorm.find(x=>x.u===uid);if(!u)return{ok:0};const c=boostCost(u);if(S.gold<c)return{ok:0,msg:`자금이 부족합니다 (필요: ${c} G)`};S.gold-=c;u.boost=(u.boost||0)+1;const ks=Object.keys(u.st).sort((a,b)=>u.st[b]-u.st[a]).slice(0,2);ks.forEach(k=>u.st[k]=Math.min(999,u.st[k]+5));u.durMax=Math.min(999,u.durMax+5);u.dur=Math.min(u.durMax,u.dur+5);addLog(S,`${u.nm} 특훈 ${u.boost}회 · −${c} G`);return{ok:1,nm:u.nm,c,ks}}
/* ===== 仕込みの目標（案）：宿舎の子を何にするか先に決め、足りない物を表で見せる ===== */
/* 仕上げ（何にするか）は台帳 data/acts.js の finish（12/18）。req の鍵をここで読む */
const FINV={int:u=>u.int,obe:u=>u.obe,aff:u=>u.aff,conq:u=>conq(u),pavg:u=>pavg(u),power:u=>power(u),vit:u=>u.st.vit,dur:u=>u.dur,durp:u=>Math.round(100*u.dur/(u.durMax||100)),breedmax:u=>Math.max(0,...Object.values(u.breed||{})),empty:u=>u.empty||u.int<=9?1:0};
const FINNM={int:'지능',obe:'복종',aff:'호감',conq:'정신 정복',pavg:'부위 개발 평균',power:'전투력',vit:'체력',dur:'내구',durp:'내구 %',breedmax:'한 종족과 교배',empty:'인격 지우기'};
const BRN={dog:'헬하운드',wlf:'늑대',hrs:'마물 말',gob:'고블린',orc:'오크',trl:'트롤',bug:'벌레',nga:'나가',min:'미노타우로스'};
function finV(u,key){if(key.startsWith('n:'))return(u.lesson||{})[key.slice(2)]||0;if(key.startsWith('breed:'))return(u.breed||{})[key.slice(6)]||0;return FINV[key]?FINV[key](u):0}
function finNm(key){if(key.startsWith('n:')){const c=COND[key.slice(2)];return c?c.nm:key.slice(2)}if(key.startsWith('breed:'))return(BRN[key.slice(6)]||key.slice(6))+' 교배';return FINNM[key]||key}
const tgrp=t=>t==='o'?'o':(t==='b'||t==='g')?'named':'gen';
function finReq(u,k){const f=ACTS.finish[k];return(f.reqBy&&f.reqBy[tgrp(u.t)])||f.req}
const GOAL={};Object.entries(ACTS.finish).forEach(([k,f])=>{GOAL[k]={nm:f.nm,need:u=>finReq(u,k).map(([key,t])=>[finNm(key),finV(u,key),t])}});
/* 仕上がった瞬間：選んだ仕上げの条件を全部満たしたら一度だけ記す（特性が付く・出口が光る） */
/* 12/18 ユーザー「습격에 합치기」：지상 습격の「표적」。お金を足すと、捕まえる中の 1 匹の等級を約束する（参考：天下布魔の全域募集）。
   待ち時間は無い（放置型ではない【確 12/18】）。数は全部 案。 */
const AIM={r3:{nm:'범용 고급 이상',g:600,roll:[['r3',85],['b',15]]},b:{nm:'네임드',g:2000,roll:[['b',100]]},pin:{nm:'지목',g:4000,roll:[['b',100]]}};
const aimG=(S,k)=>Math.round(AIM[k].g*(1-.15*rbL(S,'aimc')));
const aimFree=(S,GD)=>(pool(GD).b||[]).filter(h=>!S.taken[h.id]);
function aimOk(S,GD,A){if(!A||!AIM[A.k])return '';const X=AIM[A.k],xg=aimG(S,A.k);if(S.gold<xg)return `노리고 갈 돈이 모자랍니다 (${xg} G)`;if(A.k==='pin'){const h=GD.heroines.find(x=>x.id===A.hid);if(!h||tierOf(h)!=='b'||S.taken[A.hid])return '고를 수 없는 상대입니다'}if((A.k==='b'||A.k==='pin')&&!aimFree(S,GD).length)return '남은 네임드가 없습니다';return ''}
function aimPick(S,GD,A){const X=AIM[A.k],P=pool(GD);let t='b',r=rng(S)*100;for(const [k,w] of X.roll){if(r<w){t=k;break}r-=w}
 let h=A.hid?GD.heroines.find(x=>x.id===A.hid&&!S.taken[x.id]):null;
 if(!h&&t==='b'){const F=aimFree(S,GD),un=F.filter(x=>!(S.dex||{})[x.id]),L=un.length?un:F;if(L.length)h=L[ri(S,0,L.length-1)];else t='r3'}
 if(!h){const L=P[t]||P.r1;h=L[ri(S,0,L.length-1)]}
 const u=makeUnit(S,h);if(tierOf(h)==='b')S.taken[h.id]=1;dexAdd(S,h.id,'in');S.jail.push(u);return u}
/* 12/18 칭호（data/titles.js）：取れた物を S.ttls に日付で残し、新しく取れた物を返す */
const TT=(typeof window!=='undefined'&&window.TITLES3)||require('./data/titles.js');
function titleScan(S){S.ttls=S.ttls||{};const nw=[];TT.TITLES.forEach(t=>{if(S.ttls[t.id])return;const r=TT.REC[t.need[0]];if(r&&r.get(S)>=t.need[1]){S.ttls[t.id]=S.day;nw.push(t);if(!S.ttl)S.ttl=t.id}});return nw}
function finGrant(S,u){if(!u||!u.goal||!ACTS.finish[u.goal])return null;const g=goalCheck(S,u);if(!g||!g.done||(u.fins||{})[u.goal])return null;u.fins=u.fins||{};u.fins[u.goal]=S.day;bump(S,'fin');const f=ACTS.finish[u.goal];addLog(S,`${u.nm} — 「${f.nm}」(으)로 다 만들었다`);return{k:u.goal,nm:f.nm,tr:f.tr,fx:f.fx,g:g.g}}
const goalNm=(u,k)=>k==='courtesan'?topNm(u):GOAL[k].nm;
function setGoal(S,uid,k){const u=S.dorm.find(x=>x.u===uid);if(!u||!GOAL[k])return{ok:0};u.goal=k;return{ok:1,fin:finGrant(S,u)}}
function goalCheck(S,u){const k=u.goal;if(!k||!GOAL[k])return null;const L=GOAL[k].need(u).map(([n,c,t])=>({n,c:Math.round(c),t,ok:c>=t})),left=L.filter(x=>!x.ok).reduce((a,x)=>a+(x.t-x.c),0);return{k,nm:goalNm(u,k),L,done:L.every(x=>x.ok),days:Math.ceil(left/6),g:ACTS.finish[k]&&ACTS.finish[k].ship?shipQuote(S,u,ACTS.finish[k].ship).g:0}}
/* 売るか残すか：今売ればいくら／残せば魔王城でいくつの戦力か */
function sellOrKeep(S,u){let best=null;Object.keys(SHIP).forEach(k=>{const q=shipQuote(S,u,k);if(q.ok&&(!best||q.g>best.g))best={k,g:q.g,nm:shipNm(u,k)}});const c=conq(u),m=c>=80?2:c>=50?1:.5;return{sell:best,keep:Math.round(power(u)*m),m,chest:warChest(S.castle||0)}}
/* ===== 月の決算（案）：API を通った金の出入りを道ごとに記す ===== */
const LEDNM={ship:'출하',lend:'대여',hiLend:'대여',contestEnter:'대회',orderFill:'납품 주문',sellItem:'물건 판매',train:'훈련·조련',cond:'훈련·조련',boost:'특훈',extend:'훈련·조련',endDay:'유지비·상납·그날 정산',tick:'유지비·급식·그날 정산',castle:'군자금',ransomPay:'몸값',barter:'거래',fiefSet:'영지',hallShow:'쇼장',hallUp:'쇼장',tripGo:'연회 출장',galaGo:'연회 개최',brewStart:'술 창고',jcSell:'애액 납품',milkDrug:'착유약',pordFill:'생산 의뢰',cookStart:'요리 재료',matSell:'재료 판매',matBuy:'재료 구입'};
function ledCat(k,a){if(k==='send'&&CFG.exits[a[1]])return CFG.exits[a[1]].nm;if(LEDNM[k])return LEDNM[k];if(/^buy|^bm/i.test(k))return '암시장';return '그 밖'}
function ledNote(S,k,a,d){const m=Math.floor((S.day-1)/30);if(!S.led||S.led.m!==m){S.ledPrev=S.led||null;S.led={m,i:{},o:{}}}const c=ledCat(k,a),T=d>0?S.led.i:S.led.o;T[c]=(T[c]||0)+Math.abs(d)}
function ledger(S){const f=L=>{if(!L)return null;const i=Object.entries(L.i).sort((a,b)=>b[1]-a[1]),o=Object.entries(L.o).sort((a,b)=>b[1]-a[1]),si=i.reduce((a,x)=>a+x[1],0),so=o.reduce((a,x)=>a+x[1],0);return{m:L.m,i,o,si,so,net:si-so}};let need=0;for(let f2=(S.castle||0);f2<5;f2++)need+=warChest(f2);return{now:f(S.led),prev:f(S.ledPrev),need,gold:S.gold}}
/* ══ 12/18 企画_全体の骨組み §7：章の戦い＝部隊戦（sd/troop）→別働隊戦（sd/index）。結果を本編へ戻す（模擬戦ではなく）。
   敵の軍は貴族ごとの魔物。強さ＝今までの作位戦の線（warInfo.scale）× 4200。
   こちらの強さ＝兵の数 × 兵種の重さ √(体力×攻撃)（rtb.js KIND）× 餌の質（tq）× 지휘（1部隊 +8%）× 비상식량（1つ +3%）。
   シミュ（12/18 foecal2）：比 1.0 前後で 지휘 2・비상식량 3 があれば勝ち、なければ負ける線。数値は案 */
const KPW={gob:3.2,orc:6.6,dog:5.3,bug:1.7,hrs:8.2,trl:16.4,hpy:6.2,nga:10.1,liz:7.9,min:25.3,wlf:14.5,gun:5.1,can:12.2};
const NOBARMY=[[['bug',.5],['hpy',.2],['liz',.3]],[['nga',.4],['liz',.4],['hpy',.2]],[['liz',.4],['trl',.15],['bug',.45]],[['wlf',.3],['hpy',.3],['dog',.4]],[['min',.15],['trl',.2],['hrs',.3],['orc',.35]]];
const warReal=S=>!!(S.pending||S.stage===1)&&S.title<5;
/* 別働隊戦：敵将の数（章×防衛/攻め）と強さ fx。シミュ（12/18 det_bal、5人・AI任せ）：育てていない子（pw .8）は敵将3にも負けがち、育てた子（1.5）は5まで勝ち9に負ける。
   こちらの重さ＝子ごとの pw の和、敵の重さ＝（敵将＋3）× fx。比 1.0 前後が分かれ目 */
const NOBGEN=[[3,5],[5,7],[7,9],[9,9],[9,9]];
const wardenPw=S=>{const lv=S.me.lv||1;return Math.max(.4,Math.min(6,Math.round(Math.sqrt((14+lv*6)/78*(160+lv*40)/184)*100)/100))};
const heroPw=u=>{const z=fighter(u,'f');return Math.round(Math.sqrt(Math.max(1,z.atk)/78*Math.max(1,z.max)/184)*100)/100};
function warFoe(S){const w=warInfo(S),t=Math.min(S.title,4),pw=Math.round(4200*w.scale),mix=NOBARMY[t],per=mix.reduce((a,[k,r])=>a+KPW[k]*r,0),n=Math.round(pw/per),gen=NOBGEN[t][w.def?0:1],fx=Math.round((w.def?.85:1.1)*(1+.3*t)*100)/100;
 return{nm:w.foe,def:w.def,pw,n,L:mix.map(([k,r])=>({k,n:Math.max(4,Math.round(n*r))})),gen,fx,dw:Math.round((gen+3)*fx*10)/10}}
/* 12/18 骨組み §11【案】「食わせる→부대が伸びる」を戦力に入れる：단련（먹은 만큼・최대 +30%）は そのまま倍率、병영 고기が切れた부대は ×0.85。今までは 본대 の戦力に入っていなかった＝먹이기 が 章の目標を動かさなかった */
const trMul=(S,k)=>(1+vetOf(S,k)/100)*(fullOf(S,k)>0?1:.85);
function vetGain(S,k,u,m){m=m||'alive';const n=meatNeed(S,k)||1,w=weigh(u),pm=prefM(k,m),mine=DIET[k].filter(p=>!(m==='bleed'&&p==='blood'&&PREF[k].like!=='bleed')),raw=mine.reduce((a,p)=>a+w[p],0)/n;return Math.min(VETCAP-vetOf(S,k),Math.round(raw*2*VETM[u.t]*(pm>1?1.5:pm<1?.7:1)*10)/10)}
function warOurs(S){const L=S.ldr||{},D=deckOf(S),nd=D.f.length+D.b.length+D.r.length,ks=Object.keys(TROOP).filter(k=>S.troops[k]>0),nl=ks.filter(k=>L[k]&&S.dorm.some(u=>u.u===L[k])).length,nf=Object.values(carryOf(S)).filter(Boolean).length,base=ks.reduce((a,k)=>a+S.troops[k]*(KPW[k]||5)*tqOf(S,k)*trMul(S,k),0);
 const dw=Math.round(['f','b','r'].flatMap(k=>D[k]).reduce((a,id)=>{const u=dormU(S,id);return a+(u?Math.max(.4,Math.min(3,heroPw(u))):0)},wardenPw(S))*10)/10;
 return{base:Math.round(base),n:ks.reduce((a,k)=>a+S.troops[k],0),nl,nm:Math.min(ks.length,nd),nd,nf,pw:Math.round(base*(1+.08*Math.min(nl,3))*(1+.03*nf)),dw}}
const oddsBand=r=>r>=1.15?'우세':r>=.95?'호각':'열세';
function warOdds(S){const f=warFoe(S),o=warOurs(S),r=o.pw/Math.max(1,f.pw),rd=o.dw/Math.max(.1,f.dw);return{f,o,r,rd,bandT:oddsBand(r),bandD:oddsBand(rd),band:oddsBand(Math.min(r,rd))}}
/* 「우세まで」に要る兵と金（12/18：金→戦力を見えるように。参考：XCOM2 の計画の棒・調査メモ「허브 화면에 이 돈이 어느 병력에 얼마」）。
   今買える兵種のうち 1 G あたり一番強いものを、본대の比が tg（既定 1.15）に届くまで */
function warNeed(S,tg){tg=tg||1.15;const O=warOdds(S),L=Object.keys(TROOP).filter(k=>TROOP[k].g&&!TROOP[k].lv&&!(TROOP[k].modern&&S.title<1)&&KPW[k]).map(k=>({k,per:KPW[k]*tqOf(S,k)*trMul(S,k)/TROOP[k].g})).sort((a,b)=>b.per-a.per),b=L[0];if(!b)return{k:null,n:0,g:0};
 const mul=O.o.base?O.o.pw/O.o.base:(1+.08*Math.min(3,O.o.nm))*(1+.03*O.o.nf),gap=Math.max(0,tg*O.f.pw/mul-O.o.base),n=Math.ceil(gap/(KPW[b.k]*tqOf(S,b.k)));return{k:b.k,n,g:n*TROOP[b.k].g}}
/* 12/18 ユーザー【確】流れの中心は戦闘：「로비에서 들어온 히로인들을 처분해서 메인 히로인을 키우고 다음 전투에서 이기기 위한 전략을 짜는」。
   家で「이기려면」：次の작위전の劣勢を返す手を、効く順に。nb＝その手のあとの帯 */
function warTips(S){if(S.title>=5)return[];const O=warOdds(S),T=[],D=deckOf(S),inD=new Set(['f','b','r'].flatMap(k=>D[k])),cl=p=>Math.max(.4,Math.min(3,p));
 const free=9-inD.size,cand=S.dorm.filter(u=>!inD.has(u.u)&&!u.empty&&!u.limbless).map(u=>({u,p:cl(heroPw(u))})).sort((a,b)=>b.p-a.p).slice(0,Math.max(0,free));
 if(cand.length){const g=cand.reduce((a,x)=>a+x.p,0);T.push({k:'det',side:'d',nm:`편성 — ${cand.slice(0,3).map(x=>x.u.nm).join(' · ')}${cand.length>3?` 외 ${cand.length-3}`:''}`,nb:oddsBand((O.o.dw+g)/Math.max(.1,O.f.dw)),gain:g/Math.max(.1,O.f.dw),go:'deck'})}
 const ks=Object.keys(TROOP).filter(k=>S.troops[k]>0),L=S.ldr||{},used=new Set(Object.values(L)),sl=Math.min(3,ks.length)-O.o.nl,fr=S.dorm.filter(u=>!used.has(u.u)&&!u.empty).length,n=Math.min(sl,fr);
 if(n>0){const r2=O.r*(1+.08*Math.min(3,O.o.nl+n))/(1+.08*Math.min(3,O.o.nl));T.push({k:'ldr',side:'t',nm:`부대장 임명 ${n} · 본대 +${8*n}%`,nb:oddsBand(r2),gain:r2-O.r,go:'army'})}
 const W=warNeed(S);if(W.n>0)T.push({k:'buy',side:'t',nm:`충원 — ${TROOP[W.k].nm} ${N0(W.n)} · ${N0(W.g)} G`,nb:'우세',gain:Math.max(.01,1.15-O.r),go:'army',g:W.g,lack:S.gold<W.g});
 if(O.rd<1.15&&!cand.length)T.push({k:'train',side:'d',nm:'육성 · 네임드 확보',nb:'',gain:.005,go:'dorm'});
 return T.sort((a,b)=>b.gain-a.gain)}
const N0=n=>Math.round(n).toLocaleString('en-US');
/* 戦わずに退く（습격の時だけ）：兵もヒロインも減らないが、牢の在庫を差し出し、10日後にまた来る。미끼がいれば在庫の代わり（今までの退却と同じ） */
function warYield(S){if(!S.pending)return{ok:0};return warApply(S,{w:false,loss:{},fed:0,ko:[]})}
/* X＝{w:両方勝ったか, loss:{兵種:減った数}, fed:食べさせた 비상식량の数, ko:[倒れた・連れて行かれた子の uid]}
   負けても終わらない＝退却と同じ扱い（防衛なら牢の在庫を奪われ10日後にまた来る／攻めなら出直す）。倒れた子の運命は今までの表（finish） */
function warApply(S,X){if(!warReal(S))return{ok:0,msg:'지금은 싸울 때가 아닙니다'};const w=warInfo(S),loss=[],eaten=[];
 Object.keys(X.loss||{}).forEach(k=>{const d=Math.min(S.troops[k]||0,Math.max(0,Math.round(X.loss[k])));if(d>0){S.troops[k]-=d;loss.push([k,d])}});
 const cr=carryOf(S);let nf=Math.max(0,X.fed|0);['ration','shield','bait'].forEach(k=>{if(nf<=0||!cr[k])return;const u=take(S,cr[k]);cr[k]=null;if(u){nf--;eaten.push(u.nm);dexAdd(S,u.id,'eaten')}});
 const ko=(X.ko||[]).map(uid=>{const u=dormU(S,uid);return u?{u:uid,id:u.id,nm:u.nm,entry:u.entry,ko:1}:null}).filter(Boolean);
 if(X.w)bump(S,'win');S.B={over:X.w?'win':'retreat',def:w.def,foe:w.foe,f:ko,b:[],r:[],carry:{bait:cr.bait||null}};finish(S);const R=S.B.result;endBattle(S);
 return{ok:1,win:!!X.w,foe:w.foe,def:w.def,loss,eaten,lines:R.lines,dead:R.dead,back:R.back,raped:R.raped||[],fate:R.fate||[],up:R.up||null}}
/* 12/18 ユーザー「숙소가 없구나 아직」→【確】숙소＝공용 방 + 개인 방。
   숙소で積む 호감・복종 はそのまま power()（전투력）に入る＝次の戦いのため。결전 전날 밤（작위전 D-1 以内の 밤 시중）は 전투력 +10%。
   일과＝その子に 1 日 1 回／밤 시중＝夜（20〜6 時）だけ・1 日 1 回／숙소 장면（data/dorm_route.js）は条件で開く。開いた記録はヒロイン id ごと（S.dmU）＝出ていっても回想に残る */
const DMR=(typeof window!=='undefined'&&window.DMR)||(()=>{try{return require('./data/dorm_route.js')}catch(e){return{}}})();
const ROUT={meal:{nm:'식사',g:30,aff:3,spi:4},bath:{nm:'목욕',g:0,aff:2,dur:8,shame:-4},spar:{nm:'대련',g:0,aff:1,stat:1},rest:{nm:'휴식',g:0,aff:1,dur:15,spi:3},gift:{nm:'선물',g:120,aff:6}};
const NSTG=[[30,'밤 시중 1'],[50,'밤 시중 2'],[80,'밤 시중 3']];
const nStage=u=>NSTG.reduce((a,[t],i)=>u.obe>=t?i+1:a,0);
const obeNm=u=>u.obe>=80?'절대':u.obe>=50?'순종':u.obe>=20?'복종':'반항';
const DMREQ={intro:'호감',d_wear:'첫 방문',d_meal:'식사',d_bath:'목욕',d_sleep:'휴식',d_etc:'일과',gift:'선물',night1:'밤 시중 1',night2:'밤 시중 2',night3:'밤 시중 3',wit:'동료 퇴거',wit2:'퇴거 뒤',betray:'하사',jail:'감옥행',special:'복종·호감 80',swap1:'만석 입하',swap2:'자리 교체',swap3:'자리 교체'};
function dmU(S,id){S.dmU=S.dmU||{};return S.dmU[id]=S.dmU[id]||{}}
function dmList(S,id){const L=DMR[id]||[],U=dmU(S,id);let ii=0;return L.map(s=>{let req=DMREQ[s.k]||'';if(s.k==='intro'){if(/결전 전날/.test(s.ko))req='결전 전날 밤';else{req=ii?'호감 '+ii*20:'첫 방문';ii++}}return{...s,open:!!U[s.c],req}})}
function dmOpenK(S,u,k,pred){const L=dmList(S,u.id),U=dmU(S,u.id),out=[];L.forEach(s=>{if(s.k===k&&!U[s.c]&&(!pred||pred(s))){U[s.c]=S.day;out.push(s)}});return out}
function dmScan(S,u){if(!DMR[u.id])return[];const R=u.rtN||{},out=[],U=dmU(S,u.id);
 dmList(S,u.id).forEach(s=>{if(U[s.c])return;let ok=0;
  if(s.k==='intro'){if(/결전 전날/.test(s.ko))ok=(u.eveN||0)>0;else ok=(u.vN||0)>0&&u.aff>=(+(s.req.match(/\d+/)||[0])[0])}
  else if(s.k==='d_wear')ok=(u.vN||0)>0;else if(s.k==='d_meal')ok=R.meal>0;else if(s.k==='d_bath')ok=R.bath>0;else if(s.k==='d_sleep')ok=R.rest>0;else if(s.k==='d_etc')ok=R.spar>0;
  else if(s.k==='gift')ok=R.gift>0;else if(/^night\d/.test(s.k))ok=(u.nsMax||0)>=+s.k.slice(5);
  else if(s.k==='special')ok=u.obe>=80&&u.aff>=80;else if(s.k==='wit')ok=(u.wit||0)>0;else if(s.k==='wit2')ok=(u.wit||0)>0&&(u.witV||0)>0;
  if(ok){U[s.c]=S.day;out.push(s)}});
 if(out.length)bump(S,'dm',out.length);return out}
/* 숙소の出入りを見張る：いなくなった子＝감옥행／자리 교체、残った子＝목격。満席で新しいネームドが来た＝いちばん弱い子に 자리 교체 1 */
function dmWatch(S){const now=S.dorm.map(u=>u.u),prev=S.dmIds||now,cap=dormCap(S),gone=prev.filter(id=>!now.includes(id)),out=[];
 gone.forEach(id=>{const j=S.jail.find(x=>x.u===id);if(j&&DMR[j.id]){out.push(...dmOpenK(S,j,'jail'));if(prev.length>=cap){out.push(...dmOpenK(S,j,'swap2'),...dmOpenK(S,j,'swap3'))}}});
 if(gone.length)S.dorm.forEach(u=>{if(DMR[u.id]){u.wit=(u.wit||0)+1;out.push(...dmScan(S,u))}});
 if(S.dorm.length>=cap&&S.jail.some(x=>(x.t==='b'||x.t==='g')&&x.in===S.day)){const w=S.dorm.filter(u=>DMR[u.id]).sort((a,b)=>power(a)-power(b))[0];if(w)out.push(...dmOpenK(S,w,'swap1'))}
 if(S.raidD>2)S.dorm.forEach(u=>{u.eve=0});S.dmIds=now;return out}
const DLINE=[['…(눈을 피한다)','"…또 왔어."','"볼일 없으면 나가."'],['"…안녕하세요."','"오늘은, 뭘 하나요?"','"…기다리고 있었어요."'],['"간수장님!"','"오늘도 와 줬네요."','"곁에 있어도 돼요?"']];
const dLine=(S,u)=>{const b=u.aff>=60?2:u.aff>=25?1:0,L=DLINE[b];return L[(u.u+S.day)%L.length]};
function novelAt(u,a0){const N=NOVEL[u.id];if(!N)return null;const i=[20,40,60,80].findIndex(th=>a0<th&&u.aff>=th);return i>=0?N[i]:null}
function visit(S,uid){const u=S.dorm.find(x=>x.u===uid);if(!u)return{ok:0};const first=u.vD!==S.day,a0=u.aff;if(first){u.vD=S.day;u.vN=(u.vN||0)+1;u.aff=Math.min(100,u.aff+1);if(u.wit&&!u.witV)u.witV=1}
 const open=[...dmWatch(S),...dmScan(S,u)];return{ok:1,first,line:dLine(S,u),novel:first?novelAt(u,a0):null,open}}
function routine(S,uid,k){const u=S.dorm.find(x=>x.u===uid),R=ROUT[k];if(!u||!R)return{ok:0,msg:'없음'};if(!rtOpen(S,k))return{ok:0,msg:'숙소 '+rtNeed(k).nm+'부터'};if(u.rtD===S.day)return{ok:0,msg:'오늘 일과는 끝났다'};if(S.gold<R.g)return{ok:0,msg:'돈이 모자라다'};
 const L=dLvOf(S),ga=R.aff+(L.aff||0),a0=u.aff,fx=[];S.gold-=R.g;u.aff=Math.min(100,u.aff+ga);fx.push('호감 +'+ga);
 if(R.spi){u.st.spi=Math.min(120,u.st.spi+R.spi);fx.push('정신 +'+R.spi)}if(R.dur){const gd=R.dur+(L.dur||0);u.dur=Math.min(u.durMax,u.dur+gd);fx.push('내구 +'+gd)}if(R.shame&&u.shame!=null){u.shame=Math.max(0,u.shame+R.shame);fx.push('수치 '+R.shame)}
 if(R.stat){const sk=['str','vit','agi'].sort((a,b)=>u.st[a]-u.st[b])[0];u.st[sk]+=1;fx.push({str:'근력',vit:'체력',agi:'민첩'}[sk]+' +1')}
 u.rtD=S.day;u.rtN=u.rtN||{};u.rtN[k]=(u.rtN[k]||0)+1;addLog(S,`${u.nm} — ${R.nm} · ${fx.join(' · ')}`);return{ok:1,nm:R.nm,fx:fx.join(' · '),novel:novelAt(u,a0),open:dmScan(S,u)}}
function nightServe(S,uid){const u=S.dorm.find(x=>x.u===uid);if(!u)return{ok:0,msg:'없음'};if(!isNight(S))return{ok:0,msg:'밤에만 (20시 ~ 6시)'};if(u.nsD===S.day)return{ok:0,msg:'오늘 밤은 이미 불렀다'};
 const st=nStage(u);if(!st)return{ok:0,msg:'복종 30 필요'};const DL=dLvOf(S),a0=u.aff,go=[0,3,2,1][st],ga=[0,2,3,4][st]+(DL.ns||0),ev=DL.eve||.1;u.obe=Math.min(100,u.obe+go);u.aff=Math.min(100,u.aff+ga);u.nsD=S.day;u.nsMax=Math.max(u.nsMax||0,st);
 const eve=S.raidD<=1;if(eve){u.eve=ev;u.eveN=(u.eveN||0)+1}addLog(S,`${u.nm} — ${NSTG[st-1][1]} · 복종 +${go} · 호감 +${ga}${eve?` · 결전 전날 밤 (전투력 +${Math.round(ev*100)}%)`:''}`);
 return{ok:1,st,nm:NSTG[st-1][1],fx:`복종 +${go} · 호감 +${ga}`,eve,novel:novelAt(u,a0),open:dmScan(S,u)}}
/* ── 臓器の健康・移植（12/18 企画_臓器_健康.md・data/organs.js）──
   ユーザー「장기 의뢰 스키마면 각 히로인들 장기 건강상태도」「똥 많이먹으면 소화기관 · 연기 많이 마시면 폐」「번식개체면 성기등이 아작」「의학적 지식을 기반으로」「매매 장기도 이식 가능한 장기로 해서 값을」
   状態 h（今）と上限 m（戻れる天井）。傷の一部は上限ごと下がる＝戻らない。数は案 */
const OGD=(typeof window!=='undefined'&&window.OG)||(()=>{try{return require('./data/organs.js')}catch(e){return{ORGANS:{},HARV:{hrt:{nm:'심장',og:'hrt',kill:1,x:1}},OGWANT:{},OGX:{},OGBG:{},OGBRD:{r:[]},OGBRDP:{},ABO:[['O',1]]}}})();
const ORGANS=OGD.ORGANS,HARV=OGD.HARV,OGX=OGD.OGX,OGQ=[{nm:'불가',x:0},{nm:'한계',x:.6},{nm:'표준',x:1},{nm:'우량',x:1.2}],OGPLACE={dorm:1.2,pen:.8,jail:.6,out:.5};
const hh01=(a,b)=>{const x=Math.sin(a*12.9898+b*78.233)*43758.5453;return x-Math.floor(x)},strH=s=>{let h=0;for(const c of String(s))h=(Math.imul(h,31)+c.charCodeAt(0))|0;return h>>>0};
const isNamed=u=>u.t==='b'||u.t==='g';
function aboOf(u){if(!u)return'O';if(u.abo)return u.abo;let r=hh01(isNamed(u)?strH(u.id)%9973+.5:(u.u||1)*7.13,3.7)*100;u.abo=(OGD.ABO.find(([,w])=>(r-=w)<0)||OGD.ABO[0])[0];return u.abo}
const aboOk=(d,r)=>!r||d==='O'||d===r||r==='AB';
function ogOf(u){if(u.og){if(!u.og.brs&&ORGANS.brs){const v=isNamed(u)?100:Math.round(90+hh01((u.u||1)*2.3,5.1)*10);u.og.brs=[{h:v,m:v},{h:v,m:v}]}return u.og}const O={},sd=(u.u||1);
 for(const k in ORGANS){const n=ORGANS[k].n||1;O[k]=[];for(let i=0;i<n;i++){const v=isNamed(u)?100:Math.round(88+hh01(sd*1.7+i*.31,strH(k)%997)*12);O[k].push({h:v,m:v})}}
 if(!isNamed(u)){const lo=(k,a,b,j)=>(O[k]||[]).forEach((s,i)=>{if(!s)return;const v=Math.round(a+(b-a)*hh01(sd*2.3+i,strH(k+j)%991));if(v<s.h){s.h=v;s.m=v}}),bg=OGD.OGBG[u.id];
  if(bg){bg.r.forEach(([k,a,b])=>lo(k,a,b,'bg'));if(bg.kid1&&O.kid&&hh01(sd,5.5)<bg.kid1){O.kid[1]=null;u.ogKid1=1}u.ogBg=bg.why}
  const bp=OGD.OGBRDP[u.t]||0;if(bp&&hh01(sd,9.1)<bp){OGD.OGBRD.r.forEach(([k,a,b])=>lo(k,a,b,'br'));u.ogBrd=1;u.ogBirth=2+Math.floor(hh01(sd,3.3)*8)}}
 u.og=O;u.ogc=u.ogc||{};return O}
/* 臓器ひとつの値（両側の平均・無い側は 0）・無ければ null */
function ogVal(u,k){const L=ogOf(u)[k]||[],a=L.filter(Boolean);if(!a.length)return null;return Math.round(L.reduce((s,x)=>s+(x?x.h:0),0)/L.length)}
function ogHit(u,src,mul){const X=OGX[src];if(!u||!X)return;const O=ogOf(u);mul=mul==null?1:mul;u.ogc=u.ogc||{};
 for(const k in X.d){const d=-X.d[k]*mul;if(!(d>0)||!O[k])continue;O[k].forEach(s=>{if(!s)return;const sc=(ORGANS[k].sc||0)+(s.h<50?.2:0);s.h=Math.max(0,s.h-d);s.m=Math.max(0,s.m-d*sc);if(s.h>s.m)s.h=s.m});
  const c=u.ogc[k]=u.ogc[k]||{};c[src]=Math.round(((c[src]||0)+d)*10)/10}}
function ogRegen(u,pm){const O=ogOf(u);for(const k in O){const r=(ORGANS[k].rg||0)*pm;if(r<=0)continue;O[k].forEach(s=>{if(s&&s.h<s.m)s.h=Math.min(s.m,s.h+(s.m-s.h)*r+r)})}}
/* 生命に要る臓器が尽きた＝장기 부전 */
function ogFail(u){const O=ogOf(u);for(const k in ORGANS){if(!ORGANS[k].vit)continue;const L=O[k]||[];if(!L.some(s=>s&&s.h>.5))return ORGANS[k].nm}return null}
/* 急식の種類（量 FEEDLV とは別の軸）：사료／잔반／오물 */
const FEEDKIND=[{k:'feed',nm:'사료',cost:1},{k:'slop',nm:'잔반',cost:.5,meal:'meal_slop'},{k:'dung',nm:'오물',cost:0,meal:'meal_dung'}];
const feedKind=(S,w)=>FEEDKIND[(S.feedK&&S.feedK[w]!=null)?S.feedK[w]:0];
function setFeedKind(S,w,n){S.feedK=S.feedK||{jail:0,pen:0};S.feedK[w]=Math.max(0,Math.min(FEEDKIND.length-1,n|0));return{ok:1}}
const ogAll=S=>[...S.jail,...S.pen,...S.dorm,...(S.disp||[]).map(d=>d&&d.u),...(S.out||[]).map(o=>o&&o.u)].filter(x=>x&&typeof x==='object');
const ogFind=(S,uid)=>ogAll(S).find(x=>x.u===uid);
function ogDay(S,R){const fl=w=>(S.feedLv&&S.feedLv[w]!=null)?S.feedLv[w]:1;
 const run=(u,place,w)=>{if(!u||typeof u!=='object')return;ogOf(u);let pm=OGPLACE[place]||1;
  if(w){ogHit(u,'p_'+w);const L=fl(w),K=feedKind(S,w);if(L===0){ogHit(u,'starve');pm*=.5}else{if(K.meal)ogHit(u,K.meal,2*(L===2?1.8:1));if(L===2)ogHit(u,'over')}}
  ogRegen(u,pm)};
 S.jail.forEach(u=>run(u,'jail','jail'));S.pen.forEach(u=>run(u,'pen','pen'));S.dorm.forEach(u=>run(u,'dorm'));
 (S.disp||[]).forEach(d=>{if(d&&d.u){ogHit(d.u,'w_'+d.hk);run(d.u,'out')}});(S.out||[]).forEach(o=>{if(o&&o.u&&typeof o.u==='object')run(o.u,'out')});
 const dead=[];for(const L of[S.jail,S.pen,S.dorm])for(let i=L.length-1;i>=0;i--){const u=L[i],f=ogFail(u);if(!f){if(u.ogF)delete u.ogF;continue}u.ogF=f;u.dur-=Math.max(1,Math.round((u.durMax||100)*.2));if(u.dur<=0){L.splice(i,1);corpseAdd(S,u,f+' 부전');dead.push(`${u.nm}(${f})`);addLog(S,`${u.nm} — 장기 부전으로 죽었다 (${f}) · 시체 보관소`,'r')}}
 if(dead.length&&R&&R.notes)R.notes.push('장기 부전 — '+dead.join(' · '))}
/* 12/18 自己点検：臓器が戦う力にも効く（心・肺・脳・骨髄。90 以上は変わらない・最低 ×0.6） */
/* 12/21 §10 病気：汚い所で起き、同じ所の子にうつる。장염（오물 급식・腸）／폐렴（牢の湿気・肺）。
   かかっている間は臓器が売れず、고기も ×0.7。3 日目から自然に治ることがある（숙소は早い）。의무실の치료で即治る。乱数は使わない（hh01） */
const SICK={gut:{nm:'장염',x:'sick_gut'},lng:{nm:'폐렴',x:'sick_lng'}},SICKG=60;
function sickDay(S,R){const got=[];[['jail',S.jail],['pen',S.pen],['dorm',S.dorm]].forEach(([w,L])=>{const n=L.filter(u=>u.sick).length,K=w==='dorm'?null:feedKind(S,w),dung=K&&K.meal==='meal_dung';
  L.forEach(u=>{const r=hh01((S.seed||1)%9973+S.day*3.17,(u.u||1)*1.31);
   if(u.sick){ogHit(u,SICK[u.sick.k].x);const d=S.day-u.sick.d;if(d>=3&&hh01(r*97+1,d)<(w==='dorm'?.6:.35)){delete u.sick;u.sickIm=S.day+12}return}
   if((w==='dorm'&&!n)||(u.sickIm||0)>S.day)return;const p=(w==='dorm'?0:.002)+(dung?.012:0)+Math.min(.08,.015*n);if(r<p){u.sick={k:dung&&hh01(r*53,2)<.7?'gut':hh01(r*53,3)<.5?'gut':'lng',d:S.day};got.push(u.nm+' '+SICK[u.sick.k].nm)}})});
 if(got.length){addLog(S,'감염 — '+got.join(' · '),'r');if(R&&R.notes)R.notes.push('감염 — '+got.slice(0,4).join(' · ')+(got.length>4?` 외 ${got.length-4}`:''))}}
/* 12/21 착유기（ユーザー「착유기는?」→「ㄱ」）：젖は출산の後に出て、搾り続ければ続き、7 日搾らないと止まる（医学どおり）。
   出る子＝연구소で産んだ子・번식 개체（6 割）・착유약。감옥・우리の子を착유기に掛けると毎日 젖が出て가축지기に売れる。出しすぎると値が落ちる */
const MILKP={o:4,r1:8,r2:18,r3:36,b:150,g:700},MILKDRUG=300,MILKDRY=7,milkCap=S=>Math.min(8,2+(S.title||0)),milkX=S=>Math.max(.3,1/(1+.02*(S.milkSat||0)));
const milkList=S=>[...S.jail,...S.pen].filter(u=>u.mkOn);
function lacOn(S,u,why){ogOf(u);u.lac={d:S.day,last:S.day,why:why||'출산'};return u.lac}
function milkYield(S,u){if(!u||!u.lac)return 0;if(ogVal(u,'brs')==null)return 0;const tl=bodyTL(S,u),b=tl.body;if(!b.lac.on&&b.alive)BTL.lactate(tl,b.t,1);
 return Math.round((u.bMilkD===S.day?u.bMilk:b.lac.day>0.9?b.lac.out:b.lac.cap*(u.lac.drug?1.3:1))*100)/100}
/* 12/21 §16 젖 품질・쇠약・폐사：유선と건강で質が決まり、掛けっぱなしは毎日 건강が削れて最後は死ぬ */
const MILKW={risk:.3,riskMax:.08,base:0,drug:0,starve:0,rich:0,sick:0,brs:0},MILKGR=[[1,'특급'],[.8,'상급'],[.6,'중급'],[.4,'하급'],[0,'폐기급']];
function milkQ(S,u){const tl=bodyTL(S,u),b=tl.body,o=b.org.brs,brs=o.s*(1-.5*o.f),conc=u.bConc==null?1:u.bConc;let q=(.3+.4*brs+.4*Math.min(1.2,conc))*(o.p>.3?.7:1)*(u.lac&&u.lac.drug?.9:1);q=Math.max(.3,Math.min(1.1,Math.round(q*100)/100));return{q,nm:(MILKGR.find(x=>q>=x[0])||MILKGR[4])[1]}}
function milkWear(S,u){return u&&u.bDh!=null?Math.max(0,Math.round(-u.bDh*10)/10):0}   /* 어제 하루 건강이 준 폭(%) — 몸이 낸 값 */
const milkLeft=(S,u)=>999;
const milkG=(S,u)=>Math.round(milkYield(S,u)*(MILKP[u.t]||8)*milkX(S)*milkQ(S,u).q);
function milkSet(S,uid,on){const u=find(S,uid);if(!u)return{ok:0,msg:'감옥·우리 아이만 걸 수 있습니다'};if(!on){delete u.mkOn;return{ok:1,nm:u.nm,on:0}}
 if(!u.lac)return{ok:0,msg:'젖이 나오지 않는다'};if(milkList(S).length>=milkCap(S))return{ok:0,msg:`착유기 ${milkCap(S)}대가 다 찼다`};u.mkOn=1;return{ok:1,nm:u.nm,on:1}}
function milkDrug(S,uid){const u=find(S,uid);if(!u)return{ok:0,msg:'감옥·우리 아이만'};if(u.lac)return{ok:0,msg:'이미 젖이 나온다'};if(S.gold<MILKDRUG)return{ok:0,msg:'자금이 부족합니다'};S.gold-=MILKDRUG;lacOn(S,u,'착유약').drug=1;addLog(S,`${u.nm} 착유약 −${MILKDRUG}G — 젖이 돌기 시작했다`);return{ok:1,nm:u.nm,g:MILKDRUG}}
function milkDay(S,R){if(S.milkSat){S.milkSat*=.85;if(S.milkSat<.05)delete S.milkSat}let L=0,g=0,n=0;const dry=[],die=[];
 [...S.jail,...S.pen,...S.dorm].forEach(u=>{if(u.ogBrd&&!u.lacCk){u.lacCk=1;if(!u.lac&&hh01((u.u||1)*4.7,8.3)<.6)lacOn(S,u,'번식')}if(!u.lac)return;
  if(u.mkOn&&!S.dorm.includes(u)){const y=milkYield(S,u),dv=pordMilk(S,u,y),ym=Math.max(0,y-dv.L),p=Math.round(ym*(MILKP[u.t]||8)*milkX(S)*milkQ(S,u).q)+dv.g;u.lac.last=S.day;u.lac.tot=Math.round(((u.lac.tot||0)+y)*10)/10;L+=y;g+=p;n++;S.milkSat=(S.milkSat||0)+ym}
  else if(S.day-u.lac.last>=MILKDRY){dry.push(u.nm);delete u.lac;delete u.mkOn}});
 if(n){L=Math.round(L*10)/10;S.gold+=g;S.milkTot=Math.round(((S.milkTot||0)+L)*10)/10;S.milkLast={d:S.day,L,g,n};addLog(S,`착유기 ${n}대 — 젖 ${L}L · +${g}G`);if(R&&R.notes)R.notes.push(`착유기 — 젖 ${L}L · +${g}G`)}
 if(dry.length)addLog(S,`젖이 말랐다 — ${dry.join(' · ')}`);
 if(die.length){die.forEach(u=>{[S.jail,S.pen].forEach(A=>{const i=A.indexOf(u);if(i>=0)A.splice(i,1)});delete u.mkOn;corpseAdd(S,u,'착유 쇠약');addLog(S,`${u.nm} — 착유기에서 폐사 · 시체 보관소`,'r')});if(R&&R.notes)R.notes.push('폐사 — '+die.map(u=>u.nm).join(' · ')+' (착유기)')}}
/* ── 12/21 정신 단계（企画_臓器_健康.md §15）：지능(u.int)で段を決める。감옥・우리・착유기・교배기 고정で毎日削れる ── */
/* ── 12/21 공통 지표（企画_共通指標.md）：子の状態は sheet() 一つ。毎日の変化は RULES の行、値段は VIEW の行が「その状態ならどうなるか」を読むだけ。
   新しい要望は行を足す：RULES＝{k,nm,when:状態→bool,int:지능/日,hp:건강%/日,og:臓器の傷(OGX),ogx:倍率,fat:살kg/日}／VIEW＝{nm,f:状態→倍率} ── */
function sheet(S,u){const inLab=(S.lab||[]).some(m=>m.u===u),place=S.dorm.includes(u)?'dorm':inLab?'lab':S.pen.includes(u)?'pen':S.jail.includes(u)?'jail':'out',fw=place==='pen'?'pen':'jail',feed=place==='dorm'||inLab?1:((S.feedLv&&S.feedLv[fw]!=null)?S.feedLv[fw]:1);
 const hp=Math.max(0,Math.min(1,(u.dur||0)/(u.durMax||100))),og=k=>{try{const v=ogVal(u,k);return v==null?0:v}catch(e){return 100}},st=u.st||{};
 return{place,feed,t:u.t,hp,hpP:Math.round(hp*100),int:typeof u.int==='number'?u.int:100,mind:mindStage(u).i,sick:!!u.sick,milk:!!u.mkOn,juice:!!u.jcOn&&place==='jail',lac:!!u.lac,drug:!!(u.lac&&u.lac.drug),brs:og('brs'),og,
  st,stSum:(st.str||0)+(st.vit||0)+(st.mag||0)+(st.agi||0)+(st.spi||0),mag:st.mag||0,obe:u.obe||0,fear:u.fear||0,keep:S.intKeep>=S.day,hold:u.mindHold>=S.day}}
const RULES=[
 {k:'jail',nm:'감옥',when:s=>s.place==='jail',int:()=>MIND.jail},
 {k:'pen',nm:'우리',when:s=>s.place==='pen',int:()=>MIND.pen},
 {k:'lab',nm:'교배기 고정',when:s=>s.place==='lab',int:()=>MIND.lab},
 {k:'milk',nm:'착유기 고정',when:s=>s.milk,int:()=>MIND.milk,hp:()=>MILKW.base,og:'w_milk'},
 {k:'juice',nm:'채취기 고정',when:s=>s.juice,og:'w_juice'},
 {k:'drug',nm:'착유약',when:s=>s.milk&&s.drug,int:()=>MIND.drug,hp:()=>MILKW.drug,og:'d_milk'},
 {k:'mast',nm:'유선염',when:s=>s.milk&&s.brs<30,hp:()=>MILKW.brs},
 {k:'starve',nm:'급식 줄임',when:s=>s.feed===0&&s.place!=='dorm',hp:()=>MILKW.starve},
 {k:'rich',nm:'급식 넉넉',when:s=>s.feed===2&&s.place!=='dorm',hp:()=>MILKW.rich},
 {k:'sick',nm:'감염',when:s=>s.sick,int:()=>MIND.sick,hp:()=>MILKW.sick},
 {k:'weak',nm:'쇠약',when:s=>s.hp<.5&&s.place!=='dorm',og:'weak',ogx:s=>(.5-s.hp)*4,fat:.05}];
const rv=(v,s)=>typeof v==='function'?v(s):(v||0);
function ruleSum(S,u,s){s=s||sheet(S,u);const L=RULES.filter(r=>r.when(s)).map(r=>({k:r.k,nm:r.nm,int:rv(r.int,s),hp:rv(r.hp,s),og:r.og,ogx:r.ogx?rv(r.ogx,s):1,fat:rv(r.fat,s)})),sum=f=>Math.round(L.reduce((a,x)=>a+x[f],0)*10)/10;return{s,L,int:sum('int'),hp:sum('hp'),fat:L.reduce((a,x)=>a+x.fat,0)}}
/* 毎日：規則どおり 건강・臓器・살 を動かす（지능は mindDay）。건강が削られている子は 30% を割ると 폐사の判定、0 で必ず */
function vitalDay(S,R){const die=[];[S.jail,S.pen].forEach(A=>A.forEach(u=>{if(!u||typeof u!=='object'||!u.durMax)return;const r=ruleSum(S,u);
  r.L.forEach(x=>{if(x.og)ogHit(u,x.og,x.ogx)});if(r.fat&&u.bd){const B=bodyOf(u);u.bd.f=Math.max(B.fMin,(u.bd.f||0)-r.fat)}
  if(!r.hp)return;u.dur=Math.min(u.durMax,Math.round((u.dur-u.durMax*r.hp/100)*10)/10);if(r.hp<=0)return;const hp=u.dur/u.durMax;
  if(u.dur<=0||(hp<MILKW.risk&&hh01((u.u||1)*1.7,S.day*.37)<MILKW.riskMax*(1-hp/MILKW.risk)))die.push([u,r.L.filter(x=>x.hp>0).sort((a,b)=>b.hp-a.hp)[0].nm])}));
 die.forEach(([u,why])=>{[S.jail,S.pen].forEach(A=>{const i=A.indexOf(u);if(i>=0)A.splice(i,1)});delete u.mkOn;corpseAdd(S,u,why==='착유기 고정'?'착유 쇠약':why+' 쇠약');addLog(S,`${u.nm} — 폐사 (${why}) · 시체 보관소`,'r')});
 if(die.length&&R&&R.notes)R.notes.push('폐사 — '+die.map(x=>x[0].nm+' ('+x[1]+')').join(' · '))}
/* 値段の読み方：状況ごとの倍率の行。viewX が掛け合わせ、内訳も返す */
const VIEW={
 milk:[{nm:'유선',f:s=>.3+.45*s.brs/100+.35*s.hp},{nm:'착유약',f:s=>s.drug?.9:1},{nm:'감염',f:s=>s.sick?.7:1}],
 meat:[]};
function viewX(S,u,k,s){s=s||sheet(S,u);const L=(VIEW[k]||[]).map(r=>[r.nm,r.f(s)]).filter(x=>x[1]!==1);return{x:L.reduce((a,x)=>a*x[1],1),L,s}}
const MSTG=[[50,'멀쩡'],[35,'흔들림'],[20,'맛이 감'],[5,'붕괴'],[0,'텅 빔']],MIND={jail:0,pen:0,milk:0,drug:0,lab:0,sick:0,birth:5,cap:49,hold:.15,holdTo:40,holdD:10,mk:[.85,1,1.1,1,.8]};
function mindStage(u){const v=u&&typeof u.int==='number'?u.int:100;let i=MSTG.findIndex(x=>v>=x[0]);if(i<0)i=MSTG.length-1;return{i,nm:MSTG[i][1],v:Math.round(v)}}
function mindRate(S,u){if(S.dorm.includes(u))return{d:(u.empty?0:-.5),why:['숙소 +0.5'],cap:(u.mindLo!=null&&u.mindLo<20)?MIND.cap:100};
 if(S.intKeep>=S.day)return{d:0,why:['멍약 — 멈춤'],cap:100};if(u.mindHold>=S.day)return{d:0,why:['버팀 — '+(u.mindHold-S.day+1)+'일'],cap:100};
 const b=u.btl&&u.btl.body,d=Math.max(0,Math.round(-(u.bDi||0)*10)/10);return{d,why:b?[b.phase,'무력 '+Math.round(b.H*100),'부담 '+Math.round(b.AL*100)]:[],cap:100}}
function mindDay(S,R){const fell=[],keep=S.intKeep>=S.day;const one=u=>{if(!u||typeof u.int!=='number')return;const a=mindStage(u).i,r=mindRate(S,u),dd=0;/* 지능の増減は bodyDay（体）が済ませている */u.mind0=u.mind0==null?a:u.mind0;
  if(u.mindHold>=S.day)return;if(dd>0)u.int=Math.max(0,Math.round((u.int-dd)*10)/10);u.mindLo=Math.min(u.mindLo==null?u.int:u.mindLo,u.int);
  if(u.int<20&&!u.mindHeld&&u.t!=='o'){u.mindHeld=1;if(hh01((u.u||1)*3.3,7.1)<MIND.hold*((u.tr||[]).includes('꿋꿋')?2:1)){u.int=MIND.holdTo;u.mindHold=S.day+MIND.holdD;u.mind0=mindStage(u).i;addLog(S,'제정신 — '+u.nm+': 버텼다');if(R&&R.notes)R.notes.push('제정신 — '+u.nm+': 버텼다');return}}
  const b=mindStage(u).i;if(b>=2)u.obe=Math.min(100,(u.obe||0)+(b>=3?1:.5));if(b>=3)u.fear=Math.max(0,(u.fear||0)-1);
  if(b>u.mind0&&u.t!=='o')fell.push(u.nm+' — '+MSTG[b][1]);u.mind0=b};
 S.jail.forEach(one);S.pen.forEach(one);(S.lab||[]).forEach(m=>one(m.u));
 S.dorm.forEach(u=>{if(typeof u.int!=='number')return;u.mindLo=Math.min(u.mindLo==null?u.int:u.mindLo,u.int);if(u.mindLo<20&&u.int>MIND.cap)u.int=MIND.cap});
 if(fell.length){addLog(S,'제정신 — '+fell.join(' · '));if(R&&R.notes)R.notes.push('제정신 — '+fell.join(' · '))}}
function ogFit(u){if(!u||!u.og)return 1;const v=k=>{const x=ogVal(u,k);return x==null?0:x},s=v('hrt')*.35+v('lng')*.35+v('brn')*.15+v('bm')*.15;return s>=90?1:Math.max(.6,.6+.4*s/90)}
/* 依頼の臓器が取れるか：side＝状態の良い方 */
function ogSlot(u,hk){const H=HARV[hk];if(!H)return{ok:0,why:'없음'};const L=ogOf(u)[H.og]||[],live=L.map((s,i)=>s?i:-1).filter(i=>i>=0);
 if(!live.length)return{ok:0,why:'적출됨'};if(u.sick)return{ok:0,why:'감염'};if(H.both&&live.length<L.length)return{ok:0,why:'한쪽 없음'};
 const idx=live.reduce((a,i)=>L[i].h>L[a].h?i:a,live[0]),h=H.both?Math.min(...live.map(i=>L[i].h)):L[idx].h;return{ok:1,idx,h,last:live.length===1}}
function ogGrade(u,hk,h){if(u&&u.sick)return 0;let g=h>=90?3:h>=75?2:h>=60?1:0;if(HARV[hk]&&HARV[hk].og==='liv'&&u.bd){const B=bodyOf(u);if(B.fMax>0&&u.bd.f>B.fMax*.5)g=Math.max(0,g-1)}return g}
/* 依頼が無くても「もし出すなら」：臓器ごとの品質（画面用） */
function ogSheet(u){const O=ogOf(u);return Object.keys(ORGANS).map(k=>{const L=O[k]||[],c=(u.ogc||{})[k]||{},top=Object.entries(c).filter(([s])=>OGX[s]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([s,v])=>[OGX[s].nm,v]);
 return{k,nm:ORGANS[k].nm,tx:!!ORGANS[k].tx,side:L.map(s=>s?{h:Math.round(s.h),m:Math.round(s.m)}:null),v:ogVal(u,k),top,cut:!!c['적출']}})}

/* ── 12/18 9 の段（企画_臓器_健康.md §9）：戦いの傷・의무실（치료・이식）・보관고・出荷の値・検査・번식 기록 ── */
const OGKEEP=OGD.OGKEEP||{},OGVIS=OGD.OGVIS||[];
/* 9-1 별동대で쓰러진子：敵将の技＋共通の一撃（子ごとに固定の揺れ） */
function ogWar(S,uids){const t=Math.min(S.title||0,4),out=[];(uids||[]).forEach(uid=>{const u=S.dorm.find(x=>x.u===uid);if(!u)return;const b='tb_'+t,g=hh01(u.u||1,(S.day||1)+.7)<.5?'t_cut':'t_blunt';ogHit(u,b);ogHit(u,g);u.ogInj={d:S.day,b:OGX[b]&&OGX[b].nm,g:OGX[g]&&OGX[g].nm};out.push({nm:u.nm,u:u.u,id:u.id,b:u.ogInj.b,g:u.ogInj.g,fit:Math.round(ogFit(u)*100)})});return out}
/* 9-2 치료：状態を上限まで（上限は戻らない） */
function ogCureCost(u){const O=ogOf(u);let d=0;for(const k in O)O[k].forEach(s=>{if(s)d+=Math.max(0,s.m-s.h)});return Math.round(d*5)+(u.sick?SICKG:0)}
function ogCure(S,uid){const u=ogFind(S,uid);if(!u)return{ok:0,msg:'없음'};const g=ogCureCost(u);if(g<=0)return{ok:0,msg:'고칠 곳이 없습니다'};if(S.gold<g)return{ok:0,msg:'자금이 부족합니다'};S.gold-=g;const O=ogOf(u);for(const k in O)O[k].forEach(s=>{if(s)s.h=s.m});if(u.sick)delete u.sick;addLog(S,`${u.nm} 치료 −${g}G`);return{ok:1,g,nm:u.nm}}
/* 9-3 보관고：期限（ゲーム内の分）切れは捨てる */
function ogBankOf(S){const n=now(S),L=(S.ogBank||[]);const gone=L.filter(o=>o.exp<=n);if(gone.length)addLog(S,`보관고 — ${gone.map(o=>HARV[o.hk]?HARV[o.hk].nm:o.og).join(' · ')} 폐기 (보존 한계)`);S.ogBank=L.filter(o=>o.exp>n);return S.ogBank}
function ogTake(S,uid,hk){const inD=S.dorm.find(x=>x.u===uid),u=find(S,uid)||inD,H=HARV[hk];if(!u||!H)return{ok:0,msg:'없음'};const sl=ogSlot(u,hk);if(!sl.ok)return{ok:0,msg:`${H.nm} — ${sl.why}`};if(H.min&&sl.h<H.min)return{ok:0,msg:`${H.nm} — 상태 ${Math.round(sl.h)}`};
 const kill=!!(H.kill||(H.side&&sl.last&&ORGANS[H.og].vit)),out=()=>{if(inD)S.dorm.splice(S.dorm.indexOf(u),1);else take(S,uid)};
 const it={i:(S.ogBankN=(S.ogBankN||0)+1),hk,og:H.og,h:Math.round(sl.h),abo:aboOf(u),t:u.t,from:u.nm,id:u.id,n:H.both?2:1,exp:now(S)+(OGKEEP[H.og]||12)*60};ogBankOf(S).push(it);dexAdd(S,u.id,'organ');bump(S,'organ');
 if(kill){const meat=price(S,u,'meat');out();S.gold+=meat;addLog(S,`${u.nm} ${H.nm} 적출 → 보관고 · 고기 +${meat}G`);return{ok:1,kill:1,meat,it,nm:u.nm,id:u.id}}
 if(ogCut(S,u,H,sl)){corpseAdd(S,u,'수술');out();addLog(S,`${u.nm} ${H.nm} 적출 → 보관고 — 수술 중에 죽었다 · 시체 보관소`,'r');return{ok:1,dead:1,it,nm:u.nm,id:u.id}}
 addLog(S,`${u.nm} ${H.nm} 적출 → 보관고 · 살아 있다`);return{ok:1,live:1,it,nm:u.nm,id:u.id}}
/* 12/18 장기 시세（등급별）と 암시장：同じ臓器を売り続けると値が落ち、日ごとに戻る */
const OGCV=()=>OGD.OGCURVE||{body:{o:.4,r1:1,r2:2.6,r3:5.6,b:26,g:137}},OGM=()=>OGD.OGMKT||{per:.3,all:.06,decay:.88,min:.2,bm:.7,O:1.1};
function ogMktX(S,og){const M=OGM(),s=(S.ogSat||{}),all=Object.values(s).reduce((a,b)=>a+b,0);return Math.max(M.min,1/(1+M.per*(s[og]||0)+M.all*all))}
function ogSatAdd(S,og,n){S.ogSat=S.ogSat||{};S.ogSat[og]=(S.ogSat[og]||0)+(n||1)}
function ogSatDay(S){const M=OGM(),s=S.ogSat;if(!s)return;for(const k in s){s[k]*=M.decay;if(s[k]<.05)delete s[k]}}
/* hk の値：범용 일반・표준＝p、등급は曲線、상태の등급（OGQ）、今の相場 */
function ogPrice(S,hk,t,gr,raw){const H=HARV[hk];if(!H)return 0;const cv=(OGCV()[H.cv||'body']||OGCV().body),tx=cv[t]!=null?cv[t]:1,p=H.p||Math.round(640*(H.x||1));return ogNice(p*tx*(OGQ[gr==null?2:gr]||OGQ[2]).x*(raw?1:ogMktX(S,H.og)))}
const ogNice=v=>{v=Math.max(0,v);const s=v<100?5:v<1000?10:v<10000?50:v<100000?500:1000;return Math.round(v/s)*s};
/* 시세표：行＝取り方、列＝등급（표준・今の相場込み）＋相場の倍率 */
function ogPriceTable(S){const T=['o','r1','r2','r3','b','g'];return Object.keys(HARV).map(hk=>({hk,nm:HARV[hk].nm,kill:!!HARV[hk].kill,cv:HARV[hk].cv||'body',mx:ogMktX(S,HARV[hk].og),row:T.map(t=>ogPrice(S,hk,t,2))}))}
/* 암시장：의뢰なしで보관고の臓器を売る（値×.7、血液型 O は ×1.1、ABO 不問） */
function ogSellQuote(S,i){const it=ogBankOf(S).find(o=>o.i===i);if(!it)return null;const M=OGM(),gr=it.h>=90?3:it.h>=75?2:it.h>=60?1:0;if(!gr)return{ok:0,why:'상태 '+it.h,g:0};
 const g=Math.max(1,ogNice(ogPrice(S,it.hk,it.t,gr)*M.bm*(it.abo==='O'?M.O:1)));return{ok:1,g,gr,grn:OGQ[gr].nm,mx:ogMktX(S,it.og)}}
function ogSell(S,i){if(!aOpen(S,'organ'))return aMsg(S,'organ');const Q=ogSellQuote(S,i);if(!Q)return{ok:0,msg:'없음'};if(!Q.ok)return{ok:0,msg:Q.why};const k=S.ogBank.findIndex(o=>o.i===i),it=S.ogBank.splice(k,1)[0];
 ogSatAdd(S,it.og);S.gold+=Q.g;gmv(S,'karma',(CFG.exits.organ.karma),'장기 출하');addLog(S,`암시장 — ${HARV[it.hk]?HARV[it.hk].nm:it.og} (${it.from}) +${Q.g}G`);return{ok:1,g:Q.g,nm:HARV[it.hk]?HARV[it.hk].nm:it.og,from:it.from,id:it.id,mx:ogMktX(S,it.og)}}
/* ── 12/21 ユーザー「각막 내장 적출 후 고기화도 시킬 수 있지」「그냥 죽으면 폐기 비료화도 시키고 가격 떨어지는 것도 반영해」「각막 등 적출하고 도축해도 가격 떨어지고」 ──
   해체＝取れる臓器を全部 보관고へ → 残りは 지육で도축장。臓器を抜いた体は고기の値が落ちる。
   ただ死んだ子は 시체 보관소へ：時間の限り（医学どおり）だけ臓器が取れ、腐れば비료だけ。비료も出しすぎると値が落ちる。 */
const OGSTRIP=[['kid',1],['liv'],['hrt'],['lng2'],['pan'],['int'],['eye',1],['ute'],['bm'],['skn']];
/* 体から取れる形を全部並べる（左右は別々・상태が 불가 なら捨てる） */
function ogStripPlan(u,hrs){const O=ogOf(u),out=[];OGSTRIP.forEach(([hk,side])=>{const H=HARV[hk];if(!H)return;const L=(O[H.og]||[]);
  if(side){L.forEach((s,i)=>{if(s)out.push({hk,h:Math.round(s.h),n:1,side:i})});return}
  const xs=L.filter(Boolean);if(!xs.length)return;const k2=(hk==='lng2'&&xs.length<2)?'lng':hk;out.push({hk:k2,h:Math.round(Math.min.apply(null,xs.map(s=>s.h))),n:k2==='lng2'?2:1})});
 return out.map(x=>{const H=HARV[x.hk],lim=hrs==null?null:(OGDEAD[H.og]==null?0:OGDEAD[H.og]);
  const late=lim!=null&&hrs>lim,gr=late?0:ogGrade(u,x.hk,x.h);return Object.assign(x,{nm:H.nm,og:H.og,gr,late,lim})})}
function ogStripQuote(S,uid){const u=find(S,uid);if(!u)return null;const M=OGM(),P=ogStripPlan(u),keep=P.filter(x=>x.gr>0),mq=meatQuote(S,u,'carcass'),ab=aboOf(u);
 const est=keep.reduce((a,x)=>a+ogNice(ogPrice(S,x.hk,u.t,x.gr)*M.bm*(ab==='O'?M.O:1)),0);
 return{ok:1,plan:P,keep:keep.length,waste:P.length-keep.length,est,meat:mq.g,kg:mq.kg,tx:txQuote(S,u,{cut:1})}}
/* 보관고に入れる 1 つ分 */
function ogBankPut(S,u,x,hrs){const H=HARV[x.hk],dec=hrs?Math.max(.55,1-hrs/(((OGDEAD[H.og]||1))*4)):1;
 const it={i:(S.ogBankN=(S.ogBankN||0)+1),hk:x.hk,og:H.og,h:Math.max(1,Math.round(x.h*dec)),abo:aboOf(u),t:u.t,from:u.nm,id:u.id,n:x.n,exp:now(S)+(OGKEEP[H.og]||12)*60};
 ogBankOf(S).push(it);return it}
function ogStrip(S,uid,body){if(!aOpen(S,'organ'))return aMsg(S,'organ');const u=find(S,uid);if(!u)return{ok:0,msg:S.dorm.some(x=>x.u===uid)?'숙소 아이는 감옥으로 옮긴 뒤':'없음'};
 const Q=ogStripQuote(S,uid),its=[],nm=u.nm,id=u.id,tx=body==='tx'&&Q.tx.ok&&S.gold>=Q.tx.cost,P=Q.plan.filter(x=>x.gr>0&&!(tx&&x.og==='skn'));P.forEach(x=>its.push(ogBankPut(S,u,x)));
 P.forEach(x=>{const L=ogOf(u)[x.og];if(x.side!=null)L[x.side]=null;else L.forEach((s,i)=>{L[i]=null})});const txr=tx?txMake(S,u,{cut:1}):null;
 dexAdd(S,u.id,'organ');bump(S,'organ');addLog(S,`${nm} 해체 — 장기 ${its.length}개 → 보관고${Q.waste?` · 못 쓰는 것 ${Q.waste}개 폐기`:''}`,'r');
 const m=sendMeat(S,uid,'carcass');return{ok:1,its,waste:Q.waste,meat:m.ok?m.g:0,kg:m.kg||0,nm,id,est:Q.est,tx:txr&&txr.ok?txr:null}}
/* 臓器を抜いた体は고기が減る・値も落ちる（지육は内臓をもとから外すので、効くのは가죽と骨） */
const OGMASS={hrt:.3,lng:.5,liv:1.5,kid:.15,pan:.1,int:1.8,ute:.08,eye:.01,skn:3.5,bm:.3,stm:.3},OGMASSC={skn:3.5,bm:.3};
function ogMeatX(S,u){if(!u||!u.og)return{x:1,lost:0,lostC:0,cuts:0};const O=ogOf(u);let lost=0,lostC=0,cuts=0;
 for(const k in ORGANS){const L=O[k];if(!L)continue;const n=L.length;L.forEach(s=>{if(s)return;cuts++;lost+=(OGMASS[k]||0)/n;lostC+=(OGMASSC[k]||0)/n})}
 const sk=ogVal(u,'skn'),x=Math.max(.5,1-.05*cuts)*(sk!=null&&sk<70?.9:1)*(u.sick?.7:1);
 return{x:Math.round(x*100)/100,lost:Math.round(lost*10)/10,lostC:Math.round(lostC*10)/10,cuts}}
/* ===== 박제（12/22 ユーザー「박제는 장기 판매등을 하고 던전에서 제작 판매하는 방식으로 가자」「장기매매 이후 가죽 벗겨서 하면 되니 가격 정책 정하고」）=====
   貸し出しではない。臓器を売った後の体から 가죽 を剥ぎ、던전 の 작업대 で作って、VVIP の収集家へ売る。残った体は そのまま 고기 に出せる（1 体から 장기 → 가죽 → 고기）。
   入口は 3 つ：장기 의뢰 で死ぬ子（orgGive の body='tx'）／해체（ogStrip の body='tx'）／시체 보관소（corpseStuff・死後 24 時間まで＝皮膚の限り OGDEAD.skn）。
   値の決まり【案】：박제가＝等級の基準値（CFG.tier.base）× TX.k
        × 가죽（皮膚の状態：우량 1.2・표준 1・한계 0.6・불가 0.25。매질・화상・보름밤 で落ちる＝臓器の表と同じ段）
        × 흉（臓器を抜いた体は 腹を縫った跡が残る ×0.8。手を付けていない体は ×1）
        × 외모（looksOf）× 명성（소모품 0.5＝VIP しか買わない・범용 1・네임드 1.5・초월 2＝헌터증 の名札が値）
        × 신선（死後 6 時間まで 1、24 時間で 0.6。過ぎれば 가죽 が傷んで作れない）
        × 수요（収集家は少ない：1 つ出すごとに 1/(1+0.5×n)。日ごとに戻る ×0.95＝確 L678「月1」を禁止ではなく値で）× 協会の倍率
   제작비 TX.cost（定額）・TX.days 日・작업대 TX.seat 台（物の数）。値は 作り始めに決まり、出来上がった日に入る。
   桁の根拠：臓器の表（피부 표준＝소모품 65・범용 일반 130・네임드 1,550・초월 6,500）より上、숙소 の 박제용 출하（가꾼 산 몸＝値打ち × 2.5〜5）の半分ほど。
   狙い：소모품 は 赤字（確：庶民は買わない＝禁止ではなく 値で）。범용 일반 は 가죽 が良くて本전。중급から 儲け。네임드・초월 は 1 体が大金（だから 수요 を安い体で潰さない） */
const TX={k:1.2,days:5,cost:60,seat:1,skin:[.25,.6,1,1.2],scar:.8,fame:{o:.5,r1:1,r2:1,r3:1,b:1.5,g:2},fresh:6,late:24,lateX:.6,sat:.5,decay:.95,min:.3,meatX:.9,karma:.5};
const TXINN=['hrt','lng','liv','kid','pan','int','ute','stm'],txOf=S=>(S.txq=S.txq||[]),txX=S=>Math.max(TX.min,1/(1+TX.sat*(S.txSat||0)));
function txQuote(S,u,o){o=o||{};const hrs=o.hrs||0,O=ogOf(u),h=ogVal(u,'skn'),gr=h==null?0:h>=90?3:h>=75?2:h>=60?1:0,opened=!!o.cut||TXINN.some(k=>(O[k]||[]).some(x=>!x)),
  late=hrs>TX.late,fr=hrs<=TX.fresh?1:Math.max(TX.lateX,1-(1-TX.lateX)*(hrs-TX.fresh)/(TX.late-TX.fresh)),n=txOf(S).length,full=n>=TX.seat,lk=looksOf(u),fm=TX.fame[u.t]||1,dem=txX(S);
 const g=h==null||late?0:Math.max(1,Math.round(CFG.tier[u.t].base*TX.k*TX.skin[gr]*(opened?TX.scar:1)*lk*fm*fr*dem*aMult(S,u))),lock=aLock(S,'organ');
 const why=lock?lock:h==null?'가죽 없음':late?'가죽이 상했다':full?'작업대 가득':'';
 return{ok:!why,why,g,cost:TX.cost,net:g-TX.cost,days:TX.days,gr,grn:OGQ[gr].nm,h:h==null?0:Math.round(h),skinX:TX.skin[gr],scar:opened?TX.scar:1,looks:Math.round(lk*100)/100,fame:fm,fresh:Math.round(fr*100)/100,dem:Math.round(dem*100)/100,n,cap:TX.seat,full:full?1:0}}
function txMake(S,u,o){const Q=txQuote(S,u,o);if(!Q.ok)return{ok:0,msg:Q.why};if(S.gold<Q.cost)return{ok:0,msg:'자금이 부족합니다'};S.gold-=Q.cost;const L=ogOf(u).skn;if(L)L.forEach((x,i)=>{L[i]=null});
 S.txSat=(S.txSat||0)+1;txOf(S).push({i:(S.txN=(S.txN||0)+1),id:u.id,nm:u.nm,t:u.t,uu:u.u,g:Q.g,gr:Q.gr,day:S.day,done:S.day+TX.days});bump(S,'tx');
 addLog(S,`${u.nm} 가죽 → 작업대 · 박제 ${TX.days}일 · −${Q.cost}G`);return{ok:1,g:Q.g,cost:Q.cost,net:Q.net,days:TX.days,nm:u.nm,id:u.id,gr:Q.gr,grn:Q.grn}}
function txDay(S,R){if(S.txSat){S.txSat*=TX.decay;if(S.txSat<.05)delete S.txSat}const L=txOf(S);if(!L.length)return;
 S.txq=L.filter(j=>{if(j.done>S.day)return true;S.gold+=j.g;gmv(S,'karma',TX.karma,'박제');dexAdd(S,j.id,'tx');tagAdd(S,{id:j.id,nm:j.nm,t:j.t,u:j.uu},'박제 · VVIP 수집가');bump(S,'txSold');
  if(R){(R.tx=R.tx||[]).push({id:j.id,nm:j.nm,t:j.t,g:j.g});R.notes.push(`${j.nm} 박제 완성 — VVIP 수집가 · +${j.g} G`)}addLog(S,`${j.nm} 박제 완성 — VVIP 수집가 · +${j.g} G`);return false})}
/* ── 시체 보관소：ただ死んだ子 ──
   死んでから取れるまでの時間（医学どおり・心と肺は心臓が止まった時点でもう使えない） */
const OGDEAD={hrt:0,lng:0,liv:.5,pan:.5,int:.5,stm:0,kid:1,ute:1,vag:1,ana:1,thr:1,brn:0,eye:24,skn:24,bm:24},CORPSEMAX=12,CORPSEROT=72;
function corpseOf(S){const n=now(S),L=(S.body||[]);L.forEach(c=>{c.hrs=Math.round((n-c.at)/60*10)/10});return S.body=L}
function corpseAdd(S,u,cause){const L=corpseOf(S);ogOf(u);L.push({i:(S.bodyN=(S.bodyN||0)+1),u,at:now(S),cause:cause||'죽음',hrs:0});
 while(L.length>CORPSEMAX){const c=L.shift();const m=corpseFertG(S,c);S.fert=(S.fert||0)+m;addLog(S,`${c.u.nm} — 자리가 없어 비료밭으로 보냈다`,'r')}return L[L.length-1]}
const corpseFind=(S,i)=>corpseOf(S).find(c=>c.i===i),corpseDrop=(S,i)=>{const L=corpseOf(S),k=L.findIndex(c=>c.i===i);return k<0?null:L.splice(k,1)[0]};
const corpseFertG=(S,c)=>Math.max(1,Math.round((BULKMANA[c.u.t]||CFG.tier[c.u.t].trib*3||27)*(1-.3*Math.min(1,c.hrs/CORPSEROT))));
/* 시체から取れる物（時間が過ぎた物は灰色） */
function corpseQuote(S,i){const c=corpseFind(S,i);if(!c)return null;const M=OGM(),P=ogStripPlan(c.u,c.hrs),keep=P.filter(x=>x.gr>0),ab=aboOf(c.u);
 const est=keep.reduce((a,x)=>a+ogNice(ogPrice(S,x.hk,c.u.t,x.gr)*M.bm*(ab==='O'?M.O:1)),0);
 const MX=ogMeatX(S,c.u),w=weigh(c.u),rot=Math.max(0,1-c.hrs/48),kg=Math.max(.1,Math.round((w.carcass-MX.lostC)*10)/10);
 const meat=c.hrs>=24?0:Math.max(1,Math.round(price(S,{...c.u,int:MEATINT},'meat')*kg/w.kg0*1.36*MX.x*rot));
 const sk=keep.find(x=>x.og==='skn'),skg=sk?ogNice(ogPrice(S,sk.hk,c.u.t,sk.gr)*M.bm*(ab==='O'?M.O:1)):0;
 return{c,plan:P,keep:keep.length,est,meat,kg,rot:Math.round(rot*100),hrs:c.hrs,mx:MX,fert:corpseFertG(S,c),mana:corpseFertG(S,c),tx:txQuote(S,c.u,{hrs:c.hrs}),skin:sk?{h:sk.h,gr:sk.gr,g:skg}:null,keepIn:keep.length-(sk?1:0),estIn:est-skg}}
function corpseTake(S,i,o){if(!aOpen(S,'organ'))return aMsg(S,'organ');const Q=corpseQuote(S,i);if(!Q)return{ok:0,msg:'없음'};const c=Q.c,its=[],noSkin=o&&o.skin===0,only=o&&o.only;
 Q.plan.filter(x=>x.gr>0&&!(noSkin&&x.og==='skn')&&(!only||x.og===only)).forEach(x=>{its.push(ogBankPut(S,c.u,x,c.hrs));const L=ogOf(c.u)[x.og];if(x.side!=null)L[x.side]=null;else L.forEach((s,k)=>{L[k]=null})});
 if(!its.length)return{ok:0,msg:'쓸 수 있는 장기가 없습니다'};dexAdd(S,c.u.id,'organ');bump(S,'organ');
 addLog(S,`${c.u.nm} 시체 — 장기 ${its.length}개 → 보관고 (죽은 지 ${c.hrs}시간)`);return{ok:1,its,nm:c.u.nm,id:c.u.id,est:only==='skn'?(Q.skin?Q.skin.g:0):noSkin?Q.estIn:Q.est}}
/* 시체 の 가죽 を 작업대 へ（박제）。体は 보관소 に残る＝そのあと 도축장 にも出せる */
function corpseStuff(S,i){const c=corpseFind(S,i);if(!c)return{ok:0,msg:'없음'};return txMake(S,c.u,{hrs:c.hrs})}
function corpseMeat(S,i){const Q=corpseQuote(S,i);if(!Q)return{ok:0,msg:'없음'};if(!Q.meat)return{ok:0,msg:'너무 오래됐다 — 도축장이 받지 않는다'};
 const c=corpseDrop(S,i);S.gold+=Q.meat;S.market.meat=Math.max(CFG.marketMin,(S.market.meat||0)-CFG.exits.meat.drop);dexAdd(S,c.u.id,'meat');
 addLog(S,`${c.u.nm} 시체 → 도축장 지육 ${Q.kg}kg · +${Q.meat}G${Q.mx.cuts?` (적출 흔적 ×${Q.mx.x})`:''}`);return{ok:1,g:Q.meat,kg:Q.kg,nm:c.u.nm,id:c.u.id,mx:Q.mx}}
/* 폐기·비료화：마력を비료밭へ。出しすぎると実りの値が落ちる（日ごとに戻る） */
const fertX=S=>Math.max(.25,1/(1+.05*(S.fertSat||0))),fertSatAdd=(S,n)=>{S.fertSat=(S.fertSat||0)+(n||1)},fertSatDay=S=>{if(S.fertSat){S.fertSat*=.9;if(S.fertSat<.05)delete S.fertSat}};
function fertPay(S,mana){S.fert=(S.fert||0)+mana;let crop=0,n=0;while(S.fert>=FERT.need){S.fert-=FERT.need;S.fertN=(S.fertN||0)+1;const p=ogNice(FERT.pay*fertX(S));S.gold+=p;crop+=p;n++;fertSatAdd(S,1)}return{crop,n}}
function corpseFert(S,i){const Q=corpseQuote(S,i);if(!Q)return{ok:0,msg:'없음'};const c=corpseDrop(S,i),m=Q.fert,r=fertPay(S,m);fertSatAdd(S,.5);
 addLog(S,`${c.u.nm} 시체 → 비료밭 폐기 · 마력 +${m}${r.crop?` · 수확 +${r.crop}G`:''}`);return{ok:1,mana:m,crop:r.crop,nm:c.u.nm,id:c.u.id,fx:fertX(S)}}
/* 보관고の臓器で依頼に応える */
const ogFits=(rk,ik)=>rk===ik||(rk==='livp'&&ik==='liv')||(rk==='lng'&&ik==='lng2');
function orgQuoteBank(S,i){const q=S.orgReq,it=ogBankOf(S).find(o=>o.i===i);if(!q||!it)return null;const H=HARV[q.org]||HARV.hrt,O=ORGANS[H.og]||{},low=TRANK.indexOf(it.t)<TRANK.indexOf(q.need),gr=it.h>=90?3:it.h>=75?2:it.h>=60?1:0;
 let why=!ogFits(q.org,it.hk)?'다른 장기':'';if(!why&&gr===0)why='상태 '+it.h;if(!why&&O.abo&&!aboOk(it.abo,q.abo))why='혈액형 '+it.abo;
 const fee=why?0:Math.max(1,Math.round(ogPrice(S,q.org,low?it.t:q.need,gr)*(low?ORGLOW:1)));return{ok:!why,why,fee,g:fee,meat:0,low,rel:low?ORGREL.low:ORGREL.ok,gr,grn:OGQ[gr].nm,abo:it.abo,h:it.h,hk:q.org,hnm:H.nm,left:Math.max(0,it.exp-now(S))}}
function orgGiveBank(S,i){if(!aOpen(S,'organ'))return aMsg(S,'organ');const Q=orgQuoteBank(S,i);if(!Q)return{ok:0,msg:'없음'};if(!Q.ok)return{ok:0,msg:`${Q.hnm} — ${Q.why}`};const k=S.ogBank.findIndex(o=>o.i===i),it=S.ogBank.splice(k,1)[0];
 ogSatAdd(S,it.og);S.gold+=Q.fee;gmv(S,'karma',(CFG.exits.organ.karma),'장기 출하');S.rel=Math.max(0,Math.min(100,(S.rel||0)+Q.rel));S.orgReq=null;addLog(S,`보관고 ${Q.hnm} (${it.from}) +${Q.fee}G`);return{ok:1,g:Q.fee,fee:Q.fee,meat:0,rel:Q.rel,low:Q.low,nm:it.from,id:it.id,hk:Q.hk,hnm:Q.hnm,bank:1}}
/* 9-2 이식：入れた臓器は新品の値（上限ごと）。ABO・手術代・内耐 −20%・7 日の拒絶 */
function ogGraftQuote(S,uid,i){const u=ogFind(S,uid),it=ogBankOf(S).find(o=>o.i===i);if(!u||!it)return null;const L=ogOf(u)[it.og]||[],g=Math.round(300*((HARV[it.hk]||{}).x||1));
 let idx=L.findIndex(s=>!s);if(idx<0)idx=L.reduce((a,s,j)=>s&&L[a]&&s.h<L[a].h?j:a,0);const cur=L[idx]?Math.round(L[idx].h):null;
 const why=(ORGANS[it.og].abo&&!aboOk(it.abo,aboOf(u)))?'혈액형 '+it.abo:it.h<=(cur==null?-1:cur)?'지금이 더 좋음':S.gold<g?'자금 '+g+' G':'';return{ok:!why,why,g,idx,cur,h:it.h,og:it.og}}
function ogGraft(S,uid,i){const q=ogGraftQuote(S,uid,i);if(!q||!q.ok)return{ok:0,msg:q?q.why:'없음'};const u=ogFind(S,uid),k=S.ogBank.findIndex(o=>o.i===i),it=S.ogBank.splice(k,1)[0],L=ogOf(u)[it.og];S.gold-=q.g;
 const tg=it.n===2&&L.length===2?[0,1]:[q.idx];tg.forEach(j=>{const was=L[j];L[j]={h:it.h,m:it.h};if(was)return;
  if(it.og==='lng'){u.st.vit=Math.round(u.st.vit/.8);u.durMax=Math.round(u.durMax/.85)}if(it.og==='kid')u.durMax=Math.round(u.durMax/.95);if(it.og==='ute')u.ogSterile=0;
  if(it.og==='eye'){const other=L.filter((s,x)=>x!==j&&s).length;u.st.agi=Math.round(u.st.agi*(other?1/.85:.85/.5))}});
 u.dur=Math.max(1,Math.round(u.dur-u.durMax*.2));(u.ogRej=u.ogRej||[]).push({og:it.og,j:tg,until:S.day+7});u.ogc=u.ogc||{};(u.ogc[it.og]=u.ogc[it.og]||{})['이식']=1;
 addLog(S,`${u.nm} ${HARV[it.hk]?HARV[it.hk].nm:it.og} 이식 (${it.from}) −${q.g}G`);return{ok:1,g:q.g,nm:u.nm,id:u.id,from:it.from,hnm:HARV[it.hk]?HARV[it.hk].nm:it.og}}
function ogRejDay(S,R){for(const u of ogAll(S)){if(!u.ogRej||!u.ogRej.length)continue;u.ogRej=u.ogRej.filter(r=>r.until>=S.day);u.ogRej.forEach(r=>{if(rng(S)<.02){const L=ogOf(u)[r.og];r.j.forEach(j=>{if(L[j]){L[j].h=Math.min(L[j].h,30);L[j].m=Math.min(L[j].m,30)}});r.until=-1;addLog(S,`${u.nm} — 이식한 ${ORGANS[r.og].nm} 거부반응`,'r');if(R&&R.notes)R.notes.push(`${u.nm} — ${ORGANS[r.og].nm} 거부반응`)}})}}
/* 9-4 出荷・仕上げの値：平均 85 未満は比例して下がる（最低 ×0.4）。불임は씨받이に出せない */
const OGSHIP={stuffed:['skn'],courtesan:['vag','ana','thr'],pet:['vag','ana','thr'],broodmare:['ute','vag'],choke:['thr'],gladiator:['hrt','lng']};
for(const k in OGSHIP){const X=SHIP[k];if(!X)continue;const f0=X.f,ok0=X.ok,ks=OGSHIP[k];
 X.f=(S,u)=>{const L=f0(S,u),base=L.reduce((a,x)=>a+(x[1]||0),0),av=ks.reduce((a,o)=>a+(ogVal(u,o)||0),0)/ks.length,fc=av>=85?1:Math.max(.4,av/85);if(fc<1)L.push([`장기 (${ks.map(o=>ORGANS[o].nm.split(' ')[0]).join(' · ')} ${Math.round(av)})`,-Math.round(base*(1-fc))]);return L};
 if(k==='broodmare')X.ok=(S,u)=>ok0(S,u)&&!u.ogSterile}
/* 9-5 検査：牢・囲いの子は신체검사まで内臓が分からない（의사の画面・숙소は見える） */
const ogSeen=(S,u,k)=>!!(u.insp||S.dorm.includes(u)||OGVIS.includes(k));

/* 傷の出どころをつなぐ（元の関数はそのまま・成功したら臓器に傷） */
cond=(f=>function(S,uid,k){const u=ogFind(S,uid),r=f.apply(this,arguments);if(r&&r.ok&&!r.cancel&&u)ogHit(u,'c_'+k);return r})(cond);
useHer=(f=>function(S,uid,k){const u=ogFind(S,uid),r=f.apply(this,arguments);if(r&&r.ok&&!r.dead&&u){(k==='all'?['mouth','breast','vag','anal']:[k]).forEach(p=>ogHit(u,'u_'+p));if(r.virgin)ogHit(u,'u_virgin')}return r})(useHer);
bodyAct=(f=>function(S,uid,k){const u=ogFind(S,uid),r=f.apply(this,arguments);if(r&&r.ok&&u)ogHit(u,'b_'+k);return r})(bodyAct);
lend=(f=>function(S,uid,w){const u=ogFind(S,uid),r=f.apply(this,arguments);if(r&&r.ok&&u)ogHit(u,'l_'+(w||'banquet'));return r})(lend);
useDrug=(f=>function(S,uid){const u=ogFind(S,uid),r=f.apply(this,arguments);if(r&&r.ok&&u)ogHit(u,'drug');return r})(useDrug);
warApply=(f=>function(S,X){const ko=((X&&X.ko)||[]).slice(),r=f.apply(this,arguments);if(r&&r.ok){r.inj=ogWar(S,ko);if(r.inj.length&&Array.isArray(r.lines))r.inj.forEach(x=>r.lines.push(`부상 — ${x.nm} · ${x.b} · ${x.g}`))}return r})(warApply);
moonGive=(f=>function(S,uid){const u=ogFind(S,uid),r=f.apply(this,arguments);if(r&&r.ok&&!r.dead&&!r.demon&&u)ogHit(u,'moon');return r})(moonGive);
/* ── 몸 엔진（body/engine.js・data.js・timeline.js）とのつなぎ【12/21】──
   今は「影の運転」：ゲームの値（내구・지능・젖）はまだ古い決まりで動き、体は横で同じ状況を受けて進む。
   読みは bodyRead(S,u)。古い決まりを体の読みに一つずつ替えていく（企画_共通エンジン §17）。 */
const BTL=(typeof window!=='undefined'&&window.BODYTL)||require('./body/timeline.js'),BENG=(typeof window!=='undefined'&&window.BODY)||require('./body/engine.js');
const BODYON=1,BPLACE={jail:'감옥',pen:'우리',dorm:'숙소',lab:'교배기'},BFEED=['급식_적게','급식_보통','급식_넉넉'];
function bodyTL(S,u){if(!u.btl){let kg=52,cm=158;try{const w=weigh0(u);kg=w.kg;cm=w.cm||cm}catch(e){}u.btl=BTL.create({kg,cm,tier:u.t||'r1',traits:u.tr||[],seed:((u.u||1)*7919+(S.seed||0))>>>0});u.btl.d0=S.day;u.btl.dtH=2}return u.btl}
/* ゲームの今の置かれ方 → 掛け方の層の名前（ここが「状況データ」への翻訳。式は無い）*/
/* ── 달력と난로【確 12/21 ユーザー「던전 겨울이면 소모품 하나를 감옥에서 불태워서 온도 유지」「난로 … 소모품 처리방식중 하나 추가하자」】──
   1 年＝360 日、1 日目＝3 月 1 日。冬＝12〜2 月（271〜360 日目）。冬は 감옥・우리が 14〜16℃：震えて熱量を食う。痩せた子から低体温。
   난로＝소모품を薪にする処理。1 人で何日もつかは体の脂（살집ほど長く燃える）。燃える日は 감옥・우리の子が見る（恐怖）。 */
const YEAR=360,WINTER=[270,360],STOVE={kcalDay:29000,o:5,max:30,wood:30,sale:.4,per:6};   /* 画面の md() と同じ：1 日目＝3 月 1 日（春に始まる）。冬＝12・1・2 月＝271〜360 日目 */
const yday=S=>(S.day-1)%YEAR,winterDay=d=>d>=WINTER[0]&&d<WINTER[1],isWinter=S=>winterDay(yday(S)),calOf=S=>{const d=yday(S),w=winterDay(d);return{m:(Math.floor(d/30)+2)%12+1+'월',d:d%30+1,winter:w,toWinter:w?0:WINTER[0]-d,left:w?WINTER[1]-d:0}};
/* 確（12/21）ユーザー「감옥도 계속 증설되고 6마리에 난로 5일 하나씩」：감옥・우리の 6 人ごとに炉 1 基。1 基は소모品 1 人で 5 日。燃料 S.stoveFuel の単位＝「炉 1 基 × 1 日」 */
const stoveNeed=S=>Math.max(1,Math.ceil((S.jail.length+S.pen.length)/STOVE.per)),stoveOn=S=>S.stoveLit===S.day||(S.stoveFuel||0)>=stoveNeed(S),stoveLeft=S=>Math.floor((S.stoveFuel||0)/stoveNeed(S));
function stoveDay(S){if(!isWinter(S)||S.stoveLit===S.day)return;const n=stoveNeed(S);if((S.stoveFuel||0)>=n){S.stoveFuel-=n;S.stoveLit=S.day}}
const burnKcal=(kg,fat)=>Math.round(fat*9400+(kg-fat)*.21*5650+(kg-fat)*.01*4100-(kg-fat)*.73*620);   /* 完全に熱へ：脂 9,400・蛋白 5,650 kcal/kg、体の水を飛ばす分（620 kcal/kg）を引く */
function stoveDays(S,u){if(u&&u.btl){const b=u.btl.body,kg=BENG.weight(b);return Math.max(1,Math.round(burnKcal(kg,b.F)/STOVE.kcalDay))}if(u){let kg=50;try{kg=weigh0(u).kg}catch(e){}const ff=.25+((u.tr||[]).includes('살집')?.07:(u.tr||[]).includes('가녀림')?-.06:0);return Math.max(1,Math.round(burnKcal(kg,kg*ff)/STOVE.kcalDay))}return STOVE.o}
/* 난로에 넣는다：uid＝감옥・우리の소모品（個別）／uid 無し＝가축 우리の束から n 人 */
function stoveBurn(S,uid,n){if(S.over)return{ok:0};let days=0,nm='';if(uid!=null){const u0=find(S,uid);if(!u0)return{ok:0,msg:'감옥 · 우리 아이만 넣을 수 있습니다'};if(u0.t!=='o')return{ok:0,msg:'마법난로에는 소모품만 넣습니다'};days=stoveDays(S,u0);const u=take(S,uid);delete u.mkOn;nm=u.nm;n=1}
 else{const B=bulkOf(S);n=Math.max(1,Math.min(B.o||0,n==null?1:n|0));if(!(B.o>0))return{ok:0,msg:'가축 우리에 묶어 둔 소모품이 없습니다'};B.o-=n;days=STOVE.o*n;nm='소모품 '+n+'명'}
 S.stoveFuel=(S.stoveFuel||0)+days;S.stoveShow=S.day;S.stoveN=(S.stoveN||0)+n;addLog(S,`마법난로 — ${nm}을(를) 땔감으로 넣었다 · 난로 ${stoveNeed(S)}기 · 남은 불 ${stoveLeft(S)}일`);return{ok:1,nm,days,left:stoveLeft(S),n,need:stoveNeed(S)}}
/* 장작を買って焚く：1 日 STOVE.wood G。소모품（まとめて潰して 10 G）より高い＝だから소모품を焚く */
function stoveWood(S,days){if(S.over)return{ok:0};days=Math.max(1,days|0);const nd=stoveNeed(S),g=days*nd*STOVE.wood;if(S.gold<g)return{ok:0,msg:`골드가 부족합니다 (${g} G)`};S.gold-=g;S.stoveFuel=(S.stoveFuel||0)+days*nd;addLog(S,`마법난로 — 장작 ${days}일분 · 난로 ${nd}기 (−${g} G)`);return{ok:1,days,g,left:stoveLeft(S)}}
function bodyWant(S,u){const s=sheet(S,u),w=[];if(!BPLACE[s.place])return null;const cold=isWinter(S)&&!stoveOn(S);w.push(cold&&s.place==='jail'?'겨울감옥':cold&&s.place==='pen'?'겨울우리':BPLACE[s.place]);if(S.stoveShow===S.day&&(s.place==='jail'||s.place==='pen'))w.push('난로구경');
 let kind=null;try{const fw=s.place==='pen'?'pen':'jail',K=(s.place==='dorm'||s.place==='lab')?null:feedKind(S,fw);kind=K&&K.meal}catch(e){}
 w.push(s.place==='dorm'?'급식_숙소':kind==='meal_dung'?'급식_오물':BFEED[s.feed]||BFEED[1]);if(s.milk)w.push('착유기');if(s.juice)w.push('채취기');if(s.drug)w.push('착유약');return w}
const bodySan=b=>Math.max(0,Math.min(1,1-.6*b.H-.5*b.AL)),BSAN=90,BCAUSE={탈수:'탈수',굶주림:'굶주림',실혈:'실혈',패혈증:'패혈증',교살:'교살',질식:'질식',심부전:'심부전','호흡 부전':'폐렴',신부전:'신부전',마력열:'마력열',간부전:'간부전',쇠약:'쇠약'};
/* 毎日：体を 24 時間進め、ゲームの値（내구・지능・젖）へ「昨日からの変わり幅」で映す。死は体が決める */
function bodyDay(S,R){stoveDay(S);if(!BODYON)return;const die=[],keep=S.intKeep>=S.day,lab=(S.lab||[]).map(m=>m.u);
 [S.jail,S.pen,S.dorm,lab].forEach(A=>(A||[]).slice().forEach(u=>{if(!u||typeof u!=='object'||!u.t)return;const tl=bodyTL(S,u),b=tl.body,t=b.t,want=bodyWant(S,u);if(!want||!b.alive)return;
  const have=Object.values(tl.lay).map(l=>l.id);have.filter(id=>!want.includes(id)).forEach(id=>BTL.off(tl,t,id));want.filter(id=>!have.includes(id)).forEach(id=>BTL.put(tl,t,id));
  if(!!u.lac!==!!b.lac.on)BTL.lactate(tl,t,u.lac?1:0);
  const r0=u.bR||{res:BENG.read(b).health/100,san:bodySan(b)},m0=b.tot.milk,mm0=b.tot.milkM,j0=b.tot.juice||0,jm0=b.tot.juiceM||0;BTL.at(tl,t+24);if(tl.log.length>400)tl.log=tl.log.slice(-200);if(b.ev.length>60)b.ev=b.ev.slice(-40);
  const res=BENG.read(b).health/100,san=bodySan(b),dM=b.tot.milk-m0;u.bR={res,san};u.bDh=Math.round((res-r0.res)*1000)/10;
  if(u.durMax)u.dur=Math.max(0,Math.min(u.durMax,Math.round((u.dur+u.durMax*(res-r0.res))*10)/10));
  if(typeof u.int==='number'&&!keep&&!(u.mindHold>=S.day)){const di=Math.round((san-r0.san)*BSAN*10)/10;u.bDi=di;u.int=Math.max(0,Math.min(100,Math.round((u.int+di)*10)/10))}else u.bDi=0;
  u.mindT=BENG.mind(b).type;u.bMilk=dM;u.bMilkD=S.day;if(dM>.01)u.bConc=(b.tot.milkM-mm0)/dM/b.M.core;{const dJ=(b.tot.juice||0)-j0;u.bJc=Math.round(dJ*10000)/10;u.bJcD=S.day;if(dJ>.0005)u.bJcC=Math.round(((b.tot.juiceM||0)-jm0)/dJ/b.M.core*100)/100}
  if(u.lac&&!b.lac.on&&b.flags.dry){delete u.lac;delete u.mkOn;delete b.flags.dry;addLog(S,`${u.nm} — 젖이 말랐다`)}
  if(!b.alive&&A!==lab)die.push([u,BCAUSE[b.cause]||b.cause||'쇠약'])}));
 die.forEach(([u,why])=>{[S.jail,S.pen,S.dorm].forEach(A=>{const i=A.indexOf(u);if(i>=0)A.splice(i,1)});delete u.mkOn;corpseAdd(S,u,why);addLog(S,`${u.nm} — 폐사 (${why}) · 시체 보관소`,'r')});
 if(die.length&&R&&R.notes)R.notes.push('폐사 — '+die.map(x=>x[0].nm+' ('+x[1]+')').join(' · '))}
function bodyRead(S,u){return u&&u.btl?BENG.read(u.btl.body):null}
const BGOODS=(typeof window!=='undefined'&&window.BODYGOODS)||require('./body/goods.js');
/* 物品の状態：この子から今 何が・どれだけ・どんな状態で取れるか（値段は付けない）*/
function bodyGoods(S,u){return u?BGOODS.goods(bodyTL(S,u).body):[]}
function bodyEv(S,u){return u&&u.btl?u.btl.body.ev:[]}
function bodyForecast(S,u,days){if(!u||!u.btl)return null;return BTL.forecast(u.btl,24*(days||30),[24*7,24*(days||30)])}
/* ===== 12/22 쇼장・연회（人間の世界で自分の判を開く）。企画_ショー場.md。数は全部 案 =====
   ユーザー：「그 간수가 인간세계에 쇼장을 만들어서 운영」「협회와 협의하여 돈벌이 수단으로」「협회 의뢰 뿐 아니라 직접 운영하는 것도 오픈되게 사자제의 받은후」
   「쇼장도 점점 업그레이드 가능하게, 협회와 관계에 따라 더 수입이 많아지고」「쇼도 다양하게 올릴수 있게하고 유저가 선택해서」「너무 쇼도 자주하면 수입이 떨어지게」
   「쇼 처음 할때도 비용들고 그 비용 대비 수익률 나오고 연회는 더 많은 돈이들고 대신 더 많은 돈을 벌수도 있게」
   「쇼도 쇼에 출품하면 돈이 안들고 연회도 그냥 출장 보내주면 돈 안들고 우리가 연회 개최 하면 돈들고」「연회는 우리가 기획하는거고」
   「쇼는 협회와 관계가 좋아질수록 좋은거지 그리고 초대장도 발송하고, 협회 간부별로 좋아하는 스타일이 있게 하고」
   「거기서 갑자기 협회 간부가 저 히로인 사고 싶다거나 그냥 한번 죽는거 보고싶다 이러면서 돈을 뿌리기도 하는 시스템으로」
   「많은사람이 와야 성공이 아니라 초대한 간부들이 만족을 하면 성공인거지」「이런 히로인을 준비했으니 이 간부들을 부르면 성공적으로 연회를 해서 돈이 들어오겠지 이런 부분도 고민하는 맛」
   「거기에 맞춰서 숙소 낮은 레벨 애들 훈련시키던가 우리에 있는애들 훈련시켜서 보내는거고」
   ＝ 人の判に出す（출품・출장）は 비용 無し／自分で開く（쇼장 の 쇼・연회 개최）は 비용 が掛かる。
     金を落とすのは 협회 간부。간부 ごとに 취향（종목＋스타일）が有り、それに合う子を 연습 させて出すと 만족 して 금일봉 を置く。手も出す（매입／요구）。 */
const HALLAT=0,HALLCUT=.3;      /* 使者が話を持ってくる関係（12/22：密約そのものが引き金なので 0）／協会の取り分（客席の수입 から） */
const HALL=[{nm:'천막 무대',seat:40,g:2000,rel:0},{nm:'소극장',seat:80,g:6000,rel:50},{nm:'극장',seat:150,g:15000,rel:60},{nm:'대극장',seat:300,g:35000,rel:75},{nm:'VVIP 전용관',seat:500,g:80000,rel:90}];
/* 종목（연회 の 부품）：kind＝종류（여흥・처형・요리・거래）／min＝掛かる分／hp＝솜씨 は 건강（稽古の要らない 종목）／glv＝연회 で要る舞台の段（無ければ lv）／gone＝居なくなるが死なない（경매）／gala＝연회 だけ
   lv＝要る舞台の段／die＝出た子は戻らない（처분）／m＝値打ちに掛ける倍（客席の수입）／c・cv＝준비비（舞台の分・その子の値打ちの分）／dur＝내구の減り／ls＝稽古（lesson）／br＝교배 훈련／cg＝絵のコード（この順）／gen＝絵のジャンル */
const HSHOW={
 mast:{nm:'자위 쇼',kind:'여흥',min:30,lv:1,die:0,m:.18,c:1,cv:.04,dur:20,ls:'mast',cg:['SL2_walk','SL2_walkLine','SL2_dispMast','SL2_market'],gen:['auction']},
 beast:{nm:'이종 교배 쇼',kind:'여흥',min:45,lv:2,die:0,m:.3,c:2,cv:.07,dur:35,br:1,gen:['breeding'],
  cg:['SEQ_HH_01_drag','SEQ_HH_p_chain','SEQ_HH_v_lick','SEQ_HH_03xy','SEQ_HH_v_knot','SEQ_HH_v_cumback','SEQ_HH_p_bench','SEQ_HH_b05_prone','SEQ_HH_b06_anal','SEQ_HH_b11_fella'],
  cg2:['SEQ_ZS_01_drag','SEQ_ZS_b01_strap','SEQ_ZS_p_chain','SEQ_ZS_b02_lick','SEQ_ZS_b04_in','SEQ_ZS_b05_prone','SEQ_ZS_b06_anal','SEQ_ZS_b08_spit','SEQ_ZS_b07_legsup','SEQ_ZS_b10_after']},
 choke:{nm:'교살 쇼',kind:'처형',min:30,lv:3,die:1,m:2.2,c:3,cv:.35,ls:'choke',gen:['strangle'],
  cg:['ST_d0a_wait_glass','ST_d0f_present_glass','ST_d0g_tease_glass','ST_p2_deep_glass','ST_p5_grope_glass','ST_d1_tight','ST_d1b_struggle','ST_d2_fade','ST_d3_dead','ST_d4_finale']},
 feast:{nm:'만찬 쇼',dish:'주요리',kind:'요리',min:90,hp:1,lv:4,glv:1,die:1,m:2.8,c:4,cv:.45,cg:['SL1_wash','SL2_prep','SL2_cookA','SL2_ovenS1','SL2_ovenS2','SL2_ovenS3','SL2_ovenS4','SL2_ovenS5','SL2_prepCooked','SL2_tableR'],gen:['auction']},
 /* 연회 だけの 종목（gala:1）。絵は今ある分：개복＝organ（人の手のメス）／초벌구이＝roast（火の上に吊る）／경매＝auction の行進と市 */
 cut:{nm:'개복',gala:1,kind:'처형',min:40,hp:1,lv:3,die:1,m:2.2,c:3,cv:.35,gen:['organ'],cg:['SK_org1_teary','SK_org2_photo','SK_org3_what','SK_org4_scream','SK_org5_dead']},
 grill:{nm:'초벌구이',gala:1,kind:'요리',min:60,hp:1,lv:1,die:1,m:2.4,c:3,cv:.4,gen:['roast','spit_series'],cg:['RR0_raw','RR1_roast','RR2_board1111','SR6_served']},
 sale:{nm:'경매',gala:1,kind:'거래',min:20,hp:1,lv:1,die:0,gone:1,m:1,c:1,cv:.05,gen:['auction'],cg:['SL2_walk','SL2_walkLine','SL2_market']}};
const HWANT={o:20,r1:30,r2:50,r3:80,b:200,g:500};   /* その級を売り切るのに要る客席 */
/* 준비비：上げる時に先に払う。舞台の段の分（HRUN×c）＋その子の値打ちの分（value×cv＝衣装・警護）。수익률＝(入る金−비용)÷비용 */
const HRUN=[20,30,40,60,80];
const hallCost=(S,u,k)=>{const h=S.hall,X=HSHOW[k];return h&&h.lv&&X?Math.round(HRUN[h.lv-1]*X.c+value(u)*X.cv):0};
const roiOf=(g,c)=>c>0?Math.round((g-c)/c*1000)/1000:0;
/* 열기（客席の熱）：最近 HEATD 日の 쇼 1 回ごとに −0.1、同じ 종목 ならもう −0.1、同じ日にもう 1 回は −0.3。下限 HEATMIN。休めば戻る。止めはしない */
const HEATD=7,HEATMIN=.2;
const hallLog=S=>((S.hall||{}).log||[]).filter(x=>S.day-x[0]<HEATD);
const hallHeat=(S,k)=>{const L=hallLog(S),same=k?L.filter(x=>x[1]===k).length:0,td=L.filter(x=>x[0]===S.day).length;return Math.max(HEATMIN,Math.round((1-.1*(L.length+same)-.3*td)*100)/100)};
function hallOf(S){const h=S.hall;if(!h)return null;return{lv:h.lv,L:h.lv>0?HALL[h.lv-1]:null,nx:HALL[h.lv]||null,n:h.n||0,gn:h.gn||0,tn:h.tn||0,sum:h.sum||0,today:hallLog(S).filter(x=>x[0]===S.day).length,last:h.last||null,heat:hallHeat(S),wk:hallLog(S).length,cap:h.lv>0?INVCAP[h.lv-1]:0}}
/* 使者の申し出：密約を結んだ次の日に 1 回だけ（帰した使者が協会の返事を持って戻る）。受けると 쇼장の札が開く（建てるのは別）。
   12/22 ユーザー「쇼와 연회는 사자와 밀약을 맺고 그래서 진행되는거」→ 前の「関係 40 で申し出」はやめた。천막 무대 も関係 0 で建つ（育つのは関係しだい） */
function hallNews(S){if(!S.pact||S.hall||(S.rel||0)<HALLAT||S.day<=(S.pactDay||0)||S.day<(S.envAt||0))return null;S.hall={lv:0,d:S.day,n:0,sum:0};addLog(S,'협회의 사자 — 지상에 쇼장을 내자고 제의했다');return{who:'협회의 사자',v:envV(S)}}
function hallUp(S){const h=S.hall;if(!h)return{ok:0,msg:'협회의 제의가 아직 없습니다'};const nx=HALL[h.lv];if(!nx)return{ok:0,msg:'더 넓힐 수 없습니다'};if((S.rel||0)<nx.rel)return{ok:0,msg:`협회 관계 ${nx.rel} 필요`};if(S.gold<nx.g)return{ok:0,msg:`자금이 부족합니다 (필요: ${nx.g} G)`};S.gold-=nx.g;h.lv++;if(h.lv===1)h.tripAt=S.day+2;addLog(S,`쇼장 — ${nx.nm} ${h.lv===1?'개장':'증축'} · −${nx.g} G`);return{ok:1,lv:h.lv,nm:nx.nm,g:nx.g}}
const hallPrac=(u,X)=>X.ls?Math.min(8,lsN(u,X.ls)):X.br?Math.min(8,Math.floor(Object.values(u.breed||{}).reduce((a,b)=>a+b,0)/2)):0;
/* 客席の수입 の元：値打ち×종목×顔×인기×관계×稽古×얀데레 */
const showVal=(S,u,X)=>{const pr=hallPrac(u,X),react=(X.ls||X.br?(pr?1+.1*pr:.6):1)*(u.yan?2:1);return value(u)*X.m*looksOf(u)*(1+.2*(u.pop||0))*(1+(S.rel||0)/100)*react};
/* ===== 협회 간부（金を落とす客）=====
   12/22 ユーザー「의사가 어케 간부가 되누… 좀 간부면 간부답게 가자」→ 의사・브로커・사자 を幹部に充てるのをやめ、協会の役員にした：
   재무이사（金庫番。売れる物を見る目＝자위 쇼・매입）／사무총장（協会の宴を仕切る美食家＝주요리・개복）／감찰국장（懲戒と処分＝교살 쇼・교살）／협회장（頂点＝이종 교배 쇼・매입）。
   顔は 협회장（N02）だけ有る。残り 3 人は 素材リクエスト.md に依頼（N06_assoc_finance・N07_assoc_secretary・N08_assoc_inspector）。届いたら img に名前を入れるだけ。無い間は頭文字の丸。
   rel＝この関係で半分の確率で来る（関係が上がるほど来る。+30 で必ず）／pay＝만족 した時に置く 금일봉 の元（초대장 の値はその INVC＝4 割。쇼 は 연회 の 2 割の商い）
   pk＝好きな 종목／like＝好きな 스타일（特性。1 つでも合えば合う）／act＝手を出す時にする事（buy＝매입・cut＝개복・choke＝교살）
   만족（0〜100）＝스타일 30 ＋（好きな 종목 なら 30＋솜씨 40／他の 종목 なら 솜씨 20）。솜씨＝연습 5 回で満点（자위・교살＝숙소 の稽古／교배＝우리 の 교배 훈련 10 回）、주요리 は 건강（50% 以下は 0）。
   70 以上＝만족（금일봉 ×1）・90 以上＝대만족（×1.6）・40 以上＝보통（×0.2＝초대장 の元が取れない）・それ未満＝불만（0）。
   → 「この 간부 を呼ぶなら、こういう子を こう仕込んで出す」が主人公の考え所。等級は少ししか効かない（GRADEM）＝숙소 の低い子・우리 の子を仕込んで出せる。
   w＝종목 ごとの好み（3＝大好き・2＝好き・1＝どうでもいい・0＝嫌い。재무이사 は「商品を殺すのは惜しい」＝처형 が嫌い）／pat＝인내（分。これを過ぎると 기분 が下がり、やがて帰る）
   点（その出し物 1 つの受け。0〜100）＝스타일 30 ＋ 종목 10×好み ＋ 솜씨 40×SW[好み]（SW＝0・.5・.75・1）。大好きな 종목 は今までの式と同じ。50 点が「可もなく不可もなく」。
   hand＝体のエンジン（body/out.js CLIENT）の客の型。今は決め打ち、外出エンジンに繋ぐ時の対応 ===== */
const EXEC={
 fin:{nm:'재무이사',img:null,rel:10,pay:1500,pat:150,w:{mast:3,beast:2,choke:0,cut:0,feast:2,grill:1,sale:3},act:'buy',pk:'mast',like:['거유','유명인'],host:'재무이사의 별장',hand:'협회간부'},
 sec:{nm:'사무총장',img:null,rel:30,pay:2500,pat:240,w:{mast:2,beast:1,choke:2,cut:2,feast:3,grill:3,sale:1},act:'cut',pk:'feast',like:['살집','튼튼'],host:'사무총장의 만찬회',hand:'베는손'},
 insp:{nm:'감찰국장',img:null,rel:45,pay:2500,pat:150,w:{mast:1,beast:2,choke:3,cut:3,feast:1,grill:2,sale:1},act:'choke',pk:'choke',like:['반항','꿋꿋'],host:'감찰국장의 야회',hand:'조르는손'},
 chair:{nm:'협회장',img:'N02_assoc_chairman',rel:65,pay:6000,pat:120,w:{mast:2,beast:3,choke:1,cut:1,feast:2,grill:1,sale:2},act:'buy',pk:'beast',like:['가녀림','순종'],host:'협회장의 저택',hand:'다정한손'}},
 EXK=Object.keys(EXEC),EXDROP=.15,ACTP=[.02,.2],INVCAP=[1,2,3,4,4],HALLP=[1,1.3,1.7,2.2,3],PLACE={show:.2,gala:1,trip:.5},TRIPP=1.5,INVC=.4,GRADEM={o:.5,r1:.85,r2:1,r3:1.2,b:1.6,g:2},EXD=7,
 SATW={prog:30,style:30,skill:40},SATN=10,SATL=[{nm:'불만',at:0,m:0},{nm:'보통',at:40,m:.2},{nm:'만족',at:70,m:1},{nm:'대만족',at:90,m:1.6}],HEVBUYM=2.5,HEVKILLM=1.5,HEVK={cut:{nm:'개복'},choke:{nm:'교살'}};
const r3=v=>Math.round(v*1000)/1000,c01=v=>Math.max(0,Math.min(1,v));
const exAtt=(S,e)=>Math.max(.05,Math.min(1,Math.round(((S.rel||0)-EXEC[e].rel+30)/60*100)/100));
const exLike=(e,u)=>{const T=traits(u);return EXEC[e].like.some(t=>T.includes(t))?1:0};
/* 간부 の飽き：うちの 쇼・연회 に来てから EXD 日は 来にくい（来た日 0 → EXD 日で元どおり）。초대장 は出せる（止めない）が、来なければ値は戻らない＝同じ人を続けて呼ぶと損
   12/22：金を細らせる形（下限 40%）だと 대만족 の子を並べて同じ日に何度も開くのが得になった → 참석 を下げる形に直した */
const exHeat=(S,e)=>{const x=((S.hall||{}).exd||{})[e],d=x==null?99:S.day-x;return d>=EXD?1:Math.round(d/EXD*100)/100};
const exCome=(S,e,on)=>on?Math.max(.05,r3(exAtt(S,e)*exHeat(S,e))):r3(exAtt(S,e)*EXDROP*exHeat(S,e));
const skillOf=(u,k)=>HSHOW[k].hp?c01((u.dur/u.durMax-.5)*2):Math.min(1,hallPrac(u,HSHOW[k])/5);
const SW=[0,.5,.75,1],exW=(e,k)=>{const w=(EXEC[e].w||{})[k];return w!=null?w:EXEC[e].pk===k?3:1};
const exSat=(e,u,k)=>{const w=exW(e,k);return Math.max(0,Math.min(100,Math.round((exLike(e,u)?SATW.style:0)+SATW.prog*w/3+SATW.skill*SW[w]*skillOf(u,k))))};
const satLv=s=>s>=SATL[3].at?3:s>=SATL[2].at?2:s>=SATL[1].at?1:0;
/* その日の機嫌で 만족 は ±SATN 振れる。P＝4 段それぞれの確率 */
const satP=s=>{const lo=s-SATN,hi=s+SATN,B=[-1e9,SATL[1].at,SATL[2].at,SATL[3].at,1e9];return SATL.map((_,i)=>r3(Math.max(0,Math.min(hi,B[i+1])-Math.max(lo,B[i]))/(2*SATN)))};
const satM=s=>satP(s).reduce((a,p,i)=>a+p*SATL[i].m,0);
/* ===== 간부 が 차림 を順に見る（12/22 ユーザー「연회 과정도 좀 리얼하게 해서 다 부품화 한다음 조립 가능하고 몇시간인지」「유동적으로 고객들이 반응하게도 로직으로 짜봐」）=====
   차림＝종목（부품）を順に並べた物。간부 は 1 つ見るたびに 기분（0〜100）が動き、その場で金を撒き（즉석 の 금일봉）、気に入らなければ席を立つ。終わりの 기분 が 만족 の段になり、마무리 の 금일봉 を置く。
   연회：기분 は MOOD0（50＝普通）から始まり、出し物ごとに (点−50)×UPK（50 点以上）／×DNK（50 点未満＝退屈は軽い）だけ動く。同じ 종목 の 2 回目からは効きが落ちる（REP）。
     その人の 인내（居られる分。舞台が良いほど長く居る COMF）を過ぎて終わる出し物は見ずに先に帰る（귀가。そこまでの 기분 で払う）。
     기분 が LEAVE 未満になったら怒って席を立つ（퇴장＝불만）。2 つ以上見た時、最後に見た物が 70 点以上なら 여운 ＋ENDB、40 点未満なら −ENDB。
     ＝ 満点の出し物で ＋15・嫌いな物で −10。1 皿では 보통 止まり、好きな物を 2 つで 만족、3 つで 대만족。嫌いな物・退屈な物が続くと下がる。早く帰る人の好物は前に置く。
   쇼・출장（出し物 1 つ）：만족＝その出し物の点＝前の式のまま。
   金：즉석＝財布 × TH × (点−50)/50 × REP ×（처분 の出し物は KILLT）／마무리＝財布 × FIN[段]（一番気に入った出し物の子の等級で）。財布＝pay × 場 × 舞台の格 × (1＋関係/100)。
   その子の等級：戻る出し物は GRADEM（少ししか効かない＝숙소 の低い子・우리 の子を仕込んで出せる）／처분 の出し物は GRADEK（네임드 3・초월 8＝使い切る値）。요리 は顔（体重）を見ない。 */
const GALAH=[100,200,400,800,1600],GALAN=6,GAP=10,REP=[1,.6,.4,.3],COMF=[1,1.1,1.2,1.35,1.5],MOOD0=50,UPK=.3,DNK=.2,LEAVE=25,ENDB=5,DENYP=15,
 TH=.25,KILLT=1.5,FIN=[0,.1,.6,1.2],SALEM=[0,1.5,2.2,3,3.5],SALEAT=60,RIVM=.25,GRADEK={o:.5,r1:.85,r2:1,r3:1.3,b:3,g:8},NSN=20;
const exScale=(S,e,place)=>EXEC[e].pay*PLACE[place]*(place==='trip'?TRIPP:HALLP[((S.hall||{}).lv||1)-1])*(1+(S.rel||0)/100);
const girlM=(u,X)=>(X&&X.die?GRADEK:GRADEM)[u.t]*(X&&X.kind==='요리'?1:looksOf(u))*(u.yan?2:1);
const mktOf=(S,u)=>value(u)*(1+(S.rel||0)/100)*looksOf(u)*(u.yan?2:1);   /* 시세＝値打ち × 関係 × 顔 × 얀데레。경매・매입・요구 の元 */
const exPay=(S,e,u,place,k)=>Math.round(exScale(S,e,place)*girlM(u,k?HSHOW[k]:null));
const patOf=(S,e,place)=>Math.round(EXEC[e].pat*(place==='gala'?COMF[((S.hall||{}).lv||1)-1]:1));
const invG=(S,e,place)=>Math.round(EXEC[e].pay*PLACE[place]*INVC*HALLP[((S.hall||{}).lv||1)-1]);
const invOf=(inv,cap)=>[...new Set((inv||[]).filter(e=>EXEC[e]))].slice(0,cap);
/* 간부 1 人が items＝[{u,k}] を順に見る。n＝その日の機嫌（−SATN〜＋SATN）。x＝金の倍（지명 など）
   戻り＝{steps:[出し物ごと {s 点,rep,mood その後の 기분,d 動き,thr 즉석 の金,left 1＝怒って帰る,t 終わりの分}｜null＝もう居ない],mood,lv,top 一番気に入った出し物,left 0｜1 怒って｜2 黙って,thr,fs 마무리 の元,fin,tip} */
function guestWalk(S,e,items,place,n,x){const sc=exScale(S,e,place)*(x||1),gala=place==='gala',pat=patOf(S,e,place),cnt={},steps=[];n=n||0;
 let t=0,m=gala?MOOD0+n:0,left=0,thr=0,top=-1,ts=-1,seen=0,ls=50;
 items.forEach((it,i)=>{const X=HSHOW[it.k],c=cnt[it.k]||0,rep=REP[Math.min(REP.length-1,c)];cnt[it.k]=c+1;t+=(X.min||30)+(i?GAP:0);
  if(left){steps.push(null);return}
  if(gala&&seen&&t>pat){left=2;steps.push(null);return}
  const s0=exSat(e,it.u,it.k),s=gala?s0:Math.max(0,Math.min(100,Math.round(s0+n))),m2=gala?Math.max(0,Math.min(100,m+(s>=50?UPK:DNK)*(s-50)*rep)):s,
   g=X.gone?0:Math.round(sc*TH*Math.max(0,(s-50)/50)*rep*(X.die?KILLT:1)*girlM(it.u,X)),lf=gala&&Math.round(m2)<LEAVE?1:0;
  steps.push({s,rep,mood:Math.round(m2),d:Math.round(m2)-Math.round(m),thr:g,left:lf,t});thr+=g;m=m2;seen++;ls=s;if(s>ts){ts=s;top=i}if(lf)left=1});
 if(gala&&left!==1&&seen>1)m=Math.max(0,Math.min(100,m+(ls>=70?ENDB:ls<40?-ENDB:0)));
 const mood=Math.round(m),lv=left===1?0:satLv(mood),fs=top>=0?sc*girlM(items[top].u,HSHOW[items[top].k]):0,fin=Math.round(fs*FIN[lv]);return{steps,mood,lv,top,left,thr,fs,fin,tip:thr+fin}}
/* 見立て：간부 1 人 × 차림。att＝居る確率／sat・lv＝機嫌が普通の日の 만족／P＝4 段それぞれの確率／pay＝마무리 の元／exp＝金の期待値（機嫌の振れを NSN 点で均す） */
function exRow(S,e,items,place,att,inv,x){const E=EXEC[e];if(!items.length)return{e,nm:E.nm,inv:inv?1:0,att,x:x||1,top:-1,sat:0,lv:0,P:[1,0,0,0],pay:0,exp:0,steps:[],thr:0,fin:0,left:0};
 const w=guestWalk(S,e,items,place,0,x),P=[0,0,0,0];let m=0;for(let k=0;k<NSN;k++){const a=guestWalk(S,e,items,place,(-1+(2*k+1)/NSN)*SATN,x);P[a.lv]+=1/NSN;m+=a.tip/NSN}
 return{e,nm:E.nm,inv:inv?1:0,att,x:x||1,top:w.top,sat:w.mood,lv:w.lv,P:place==='gala'?P.map(r3):satP(w.mood),pay:Math.round(w.fs),exp:Math.round(att*m),steps:w.steps,thr:w.thr,fin:w.fin,left:w.left}}
/* 귀환 %＝その子に どの 간부 も手を出さない確率。스타일 が合う子ほど、機嫌が良い 간부 ほど手を出す（×(0.5＋기분/100)）。x＝人の屋敷では大胆 */
const actP=(e,u,x,mood)=>Math.min(.6,ACTP[exLike(e,u)]*(x||1)*(mood==null?1:.5+mood/100));
function exRisk(rows,u,x,i){let stay=1,buy=0,kill=0;rows.forEach(r=>{const st=r.steps&&i!=null?r.steps[i]:null;if(i!=null&&r.steps&&r.steps.length&&!st)return;const p=r.att*actP(r.e,u,x,st?st.mood:null);if(EXEC[r.e].act==='buy')buy+=stay*p;else kill+=stay*p;stay*=1-p});return{back:r3(stay),buy:r3(buy),kill:r3(kill)}}
const evPay=(S,e,u,place,m)=>Math.round(value(u)*(1+(S.rel||0)/100)*(u.yan?2:1)*m+exPay(S,e,u,place)*.5);
/* 1 回振る。戻り＝{G:[간부ごと{came,sat,lv,tip,thr,fin,steps,left}],tips,evs:[出し物ごと ev|null]}
   ev＝매입・요구（その子は居なくなる）／낙찰・유찰（경매）／거절（opt.deny＝手を出されても断る。その 간부 の 기분 −DENYP）。同じ子を欲しがる人がもう居れば値が競り上がる（×(1＋RIVM×人数)）。
   opt.force＝検査・見本用：'none'＝呼んだ人は来て見立てどおり・誰も手を出さない／'buy'・'cut'・'choke'＝その事をする 간부 が最初の子に必ずする */
function exPlay(S,rows,items,place,x,opt){const f=opt&&opt.force,deny=opt&&opt.deny,G=[],evs=items.map(()=>null);
 rows.forEach(r=>{const g={e:r.e,nm:r.nm,inv:r.inv,came:0,sat:0,lv:0,tip:0,thr:0,fin:0,fs:0,top:r.top,steps:[],left:0};G.push(g);g.came=f?(r.inv||r.att>=1||EXEC[r.e].act===f?1:0):rng(S)<r.att?1:0;if(!g.came||!items.length)return;
  const w=guestWalk(S,r.e,items,place,f?0:(rng(S)*2-1)*SATN,r.x),k=f?1:.8+.4*rng(S);g.sat=w.mood;g.lv=w.lv;g.top=w.top;g.left=w.left;g.fs=w.fs*k;g.steps=w.steps.map(s=>s?Object.assign({},s,{thr:Math.round(s.thr*k)}):null);
  g.thr=g.steps.reduce((a,s)=>a+(s?s.thr:0),0);g.fin=Math.round(g.fs*FIN[g.lv]);g.tip=g.thr+g.fin});
 let done=0;items.forEach((it,i)=>{const X=HSHOW[it.k],here=G.filter(g=>g.came&&g.steps[i]);
  if(X.gone){const B=here.filter(g=>g.steps[i].s>=SALEAT).sort((a,b)=>b.steps[i].s-a.steps[i].s||EXEC[b.e].pay-EXEC[a.e].pay);
   evs[i]=B.length?{t:'sale',nm:'낙찰',by:B[0].e,who:B[0].nm,riv:B.length-1,g:Math.round(mktOf(S,it.u)*SALEM[Math.min(4,B.length)])}:{t:'pass',nm:'유찰',g:0};if(B.length)B[0].act=1;return}
  if(X.die||it.u.dur<=X.dur)return;   /* 처분 の出し物・倒れる子には手を出さない */
  for(const g of here){const E=EXEC[g.e],hit=f?(f===E.act&&!done):rng(S)<actP(g.e,it.u,x,g.steps[i].mood);if(!hit)continue;done=1;
   if(deny){g.deny=(g.deny||0)+1;g.sat=Math.max(0,g.sat-DENYP);g.lv=g.left===1?0:satLv(g.sat);g.fin=Math.round(g.fs*FIN[g.lv]);g.tip=g.thr+g.fin;evs[i]={t:'deny',nm:'거절',by:g.e,who:E.nm,g:0};break}
   const riv=here.filter(o=>o!==g&&exLike(o.e,it.u)).length,m=1+RIVM*riv;g.act=1;
   evs[i]=E.act==='buy'?{t:'buy',nm:'매입',by:g.e,who:E.nm,riv,g:Math.round(evPay(S,g.e,it.u,place,HEVBUYM)*m)}:{t:'kill',k:E.act,nm:HEVK[E.act].nm,by:g.e,who:E.nm,riv,g:Math.round(evPay(S,g.e,it.u,place,HEVKILLM)*m)};break}});
 const h=S.hall;if(place!=='trip'){h.exd=h.exd||{};G.forEach(g=>{if(g.came)h.exd[g.e]=S.day})}
 return{G,tips:G.reduce((a,g)=>a+g.tip,0),evs}}
const hallRows=(S,u,k,inv)=>EXK.map(e=>{const on=inv.includes(e);return exRow(S,e,[{u,k}],'show',exCome(S,e,on),on)});
function hallRisk(S,u,k,inv){const X=HSHOW[k],H=hallOf(S);if(!X||!H||!H.L)return null;if(X.die)return{back:0,buy:0,kill:0};if(u.dur!=null&&u.dur<=X.dur)return{back:0,buy:0,kill:0,worn:1};   /* 내구 が足りない子も上げられる。倒れて戻らない（止めない・先に 귀환 0% を見せる） */
 return exRisk(hallRows(S,u,k,invOf(inv,H.cap)),u,1,0)}
/* 쇼장 の 쇼：客席の수입（자리 の値 × 埋まり × 열기 − 協会の取り分）＋ 간부 の 금일봉（期待値）。수익률＝(수입＋금일봉 − 비용)÷비용 */
function hallQuote(S,u,k,inv){const X=HSHOW[k],H=hallOf(S);if(!X||!H||!H.L)return null;inv=invOf(inv,H.cap);const pop=u.pop||0,pr=hallPrac(u,X),want=Math.round(HWANT[u.t]*(1+.15*pop)),fill=Math.min(1,H.L.seat/want),heat=hallHeat(S,k),
  gross=Math.round(showVal(S,u,X)*fill*heat),cut=Math.round(gross*HALLCUT),ex=hallRows(S,u,k,inv),tip=ex.reduce((a,r)=>a+r.exp,0),R=hallRisk(S,u,k,inv),cost=hallCost(S,u,k)+inv.reduce((a,e)=>a+invG(S,e,'show'),0);
 return{ok:H.lv>=X.lv,k,inv,ex,seat:H.L.seat,want,aud:Math.round(Math.min(H.L.seat,want)*heat),fill,pr,skill:skillOf(u,k),heat,yan:!!u.yan,gross,cut,g:gross-cut,cost,tip,net:gross-cut+tip-cost,roi:roiOf(gross-cut+tip,cost),back:R.back,worn:R.worn||0,pBuy:R.buy,pKill:R.kill}}
const hallCand=S=>{const R=reserved(S);return[...S.dorm,...S.jail,...S.pen].filter(u=>!R.has(u.u))};
const hallGone=(S,u)=>{const i=S.dorm.indexOf(u);if(i>=0)S.dorm.splice(i,1);else take(S,u.u)};
/* 出た後：처분 の 종목・내구 切れ・간부 の 매입／요구・경매 の 낙찰 なら居なくなる。そうでなければ 내구・수치・인기 が動いて戻る。金は呼び手が足す */
function hallAfter(S,u,X,ev,place){const h=S.hall,worn=!X.die&&!X.gone&&u.dur<=X.dur;
 if(X.die){hallGone(S,u);tagAdd(S,u,`${place} · ${X.dish&&place!=='쇼'?X.dish:X.nm}`);return null}
 if(X.gone){if(ev&&ev.t==='sale'){hallGone(S,u);tagAdd(S,u,`${place} 경매 · ${ev.who} 낙찰`)}else u.busyT=now(S)+DUR.night;return ev||null}
 if(worn){hallGone(S,u);tagAdd(S,u,`${place} 도중 쓰러졌다`);return{t:'worn',nm:'과로',g:0}}
 if(ev&&ev.t!=='deny'){h.ev=(h.ev||0)+1;hallGone(S,u);gmv(S,'karma',ev.t==='kill'?1.5:.5,'쇼장');tagAdd(S,u,ev.t==='kill'?`${place} 도중 ${ev.who} 요구 · ${ev.nm}`:`${place} 도중 ${ev.who} 매입`);return ev}
 u.dur=Math.max(1,u.dur-X.dur);u.shame=Math.max(0,(u.shame||0)-10);u.pop=Math.min(5,(u.pop||0)+1);u.busyT=now(S)+DUR.night;return ev||null}
const evLog=ev=>!ev?'':ev.t==='worn'?' · 과로':ev.t==='kill'?` · ${ev.who} 요구(${ev.nm})`:ev.t==='sale'?` · ${ev.who} 낙찰`:ev.t==='pass'?' · 유찰':ev.t==='deny'?` · ${ev.who} 요구 거절`:` · ${ev.who} 매입`;
/* opt.inv＝초대장 を出す 간부（舞台の段で人数の上限）／opt.deny＝手を出されても断る／opt.force＝検査用 */
function hallShow(S,uid,k,opt){opt=opt||{};const h=S.hall,X=HSHOW[k];if(!h||!h.lv)return{ok:0,msg:'쇼장 개장 전입니다'};if(!X||X.gala)return{ok:0};if(h.lv<X.lv)return{ok:0,msg:`${HALL[X.lv-1].nm}부터 가능합니다`};
 const u=hallCand(S).find(x=>x.u===uid);if(!u)return{ok:0,msg:'올릴 히로인이 없습니다'};if((u.busyT||0)>now(S))return{ok:0,msg:`다른 일을 하는 중입니다 (${left(S,u.busyT)} 남음)`};
 const q=hallQuote(S,u,k,opt.inv);if(S.gold<q.cost)return{ok:0,msg:`자금이 부족합니다 (필요: ${q.cost} G)`};
 h.day=S.day;h.log=hallLog(S);h.log.push([S.day,k]);h.n=(h.n||0)+1;h.last={d:S.day,k,nm:u.nm,id:u.id,g:q.g};gmv(S,'karma',X.die?2:.5,'쇼장');dexAdd(S,u.id,'show');bump(S,'show');
 const A=exPlay(S,q.ex,[{u,k}],'show',1,opt);relUp(S,1);const ev=hallAfter(S,u,X,A.evs[0],'쇼'),gain=q.g+A.tips+(ev?ev.g:0);S.gold+=gain-q.cost;h.sum=(h.sum||0)+gain-q.cost;
 addLog(S,`쇼장 — ${u.nm} · ${X.nm} · 관객 ${q.aud}${X.die?' · 처분':''}${A.tips?` · 금일봉 ${A.tips}`:''}${evLog(ev)} · +${gain} G · 비용 ${q.cost} G`);
 return{ok:1,k,nm:u.nm,id:u.id,t:u.t,die:X.die,g:q.g,gross:q.gross,cut:q.cut,aud:q.aud,seat:q.seat,heat:q.heat,yan:q.yan,pn:X.nm,ev,guests:A.G,tips:A.tips,gain,cost:q.cost,roi:roiOf(gain,q.cost)}}
/* ===== 연회 출장（간부 の屋敷の宴へ 1 匹出すだけ）。비용 無し。의뢰 は 쇼장 を開いた後、前の 의뢰 が片付いてから (7−段) 日ごと。知り合いの 간부（참석 30% 以上）から来る。使者が伝えに来る。
   主人が欲しがるのは自分の好きな 종목（사무총장 は 주요리＝처분）。誰を送るかが主人公の選び：만족 すれば 금일봉、스타일 が合う子は 手も出されやすい（人の屋敷なので ×TRIPRISK）。
   지명＝名指しの子を送れば 금일봉 ×TRIPNAME。불만 なら関係が下がる ===== */
const TRIPRISK=1.5,TRIPDUE=3,TRIPNAME=1.5;
const tripGap=S=>Math.max(2,7-((S.hall||{}).lv||1));
function tripOf(S){const h=S.hall;if(!h||!h.lv)return null;const t=h.trip;return t&&!t.done&&S.day<=t.due?t:null}
function tripDay(S){const h=S.hall;if(!h||!h.lv)return;const t=h.trip;
 if(t&&(t.done||S.day>t.due)){if(!t.done)addLog(S,`연회 출장 — ${EXEC[t.host].host}의 의뢰가 지나갔다`);h.tripAt=S.day+tripGap(S);h.trip=null}
 if(!h.trip&&S.day>=(h.tripAt||0)&&S.day>=(S.envAt||0)){const H=EXK.filter(e=>exAtt(S,e)>=.3),host=H.length?H[ri(S,0,H.length-1)]:EXK[0],st=hallCand(S).filter(u=>(u.pop||0)>=2),nm=st.length&&rng(S)<.3?st[ri(S,0,st.length-1)]:null;
  h.trip={d:S.day,due:S.day+TRIPDUE,host,k:EXEC[host].pk,name:nm?nm.u:null,nameNm:nm?nm.nm:null,isNew:1};h.tripN=(h.tripN||0)+1;addLog(S,`연회 출장 — ${EXEC[host].host}에서 의뢰가 왔다`)}}
function tripQuote(S,u){const t=tripOf(S);if(!t||!u)return null;const X=HSHOW[t.k],named=t.name===u.u?1:0,row=exRow(S,t.host,[{u,k:t.k}],'trip',1,1,named?TRIPNAME:1),worn=!X.die&&u.dur<=X.dur?1:0,R=X.die||worn?{back:0,buy:0,kill:0}:exRisk([row],u,TRIPRISK,0);
 return{k:t.k,host:t.host,ex:[row],sat:row.sat,lv:row.lv,pay:row.pay,tip:row.exp,g:row.exp,named,pr:hallPrac(u,X),skill:skillOf(u,t.k),die:X.die,back:R.back,worn,pBuy:R.buy,pKill:R.kill}}
function tripGo(S,uid,opt){opt=opt||{};const h=S.hall,t=tripOf(S);if(!t)return{ok:0,msg:'의뢰가 없습니다'};const u=hallCand(S).find(x=>x.u===uid);if(!u)return{ok:0,msg:'보낼 히로인이 없습니다'};
 if((u.busyT||0)>now(S))return{ok:0,msg:`다른 일을 하는 중입니다 (${left(S,u.busyT)} 남음)`};
 const X=HSHOW[t.k],q=tripQuote(S,u),E=EXEC[t.host],A=exPlay(S,q.ex,[{u,k:t.k}],'trip',TRIPRISK,opt),g0=A.G[0];t.done=1;h.tn=(h.tn||0)+1;gmv(S,'karma',X.die?2:.5,'연회 출장');bump(S,'trip');dexAdd(S,u.id,'show');
 if(g0.lv>=2)relUp(S,2);else if(g0.lv===1)relUp(S,1);else S.rel=Math.max(0,(S.rel||0)-1);
 const ev=hallAfter(S,u,X,A.evs[0],'연회'),gain=A.tips+(ev?ev.g:0);S.gold+=gain;h.sum=(h.sum||0)+gain;
 addLog(S,`연회 출장 — ${E.host} · ${X.dish||X.nm} ${u.nm} · ${SATL[g0.lv].nm}${evLog(ev)} · +${gain} G`);
 return{ok:1,k:t.k,pn:X.dish||X.nm,host:E.host,hostK:t.host,hostNm:E.nm,img:E.img,u:u.u,id:u.id,nm:u.nm,die:X.die,named:q.named,sat:g0.sat,lv:g0.lv,lvNm:SATL[g0.lv].nm,tips:A.tips,gain,ev,guests:A.G}}
/* ===== 使者を断って粉砕機へ（12/22 ユーザー「거절하고 사자 갈아버리는 것도 추가하고」）=====
   密約の後の使者（窓口）が持って来た話（쇼장 の申し出・출장 の 의뢰）を断り、その場で粉砕機に掛ける。止めない。
   値【案】：協会関係 −ENVGR.rel／カルマ ＋2（既定「협회 사절이 죽었다」）／ゴブリン ＋4（既定：使者の処分）。もう 1 人の顔の使者が ENVGR.d 日後に窓口を継ぐ。その間 의뢰 は来ない。
   쇼장 の申し出を断った時は、次の使者がまた申し出る（何度でも）。密約は切れない */
const ENVGR={rel:10,d:3,karma:2,gob:4};
function envGrind(S,what){if(!S.pact)return{ok:0};const v=envV(S),h=S.hall;if(what==='hall'){if(!h||h.lv)return{ok:0};S.hall=null}else if(what==='trip'){if(!h||!tripOf(S))return{ok:0};h.trip=null;h.tripAt=S.day+Math.max(ENVGR.d,tripGap(S))}else return{ok:0};
 S.troops.gob=(S.troops.gob||0)+ENVGR.gob;gmv(S,'karma',ENVGR.karma,'협회 사절이 죽었다');S.rel=Math.max(0,(S.rel||0)-ENVGR.rel);S.pactV=v===2?3:2;S.envN=(S.envN||0)+1;S.envAt=S.day+ENVGR.d;bump(S,'envGrind');
 addLog(S,`협회의 사자 — ${what==='hall'?'쇼장 제의':'출장 의뢰'}를 거절하고 분쇄기로 보냈다 · 관계 −${ENVGR.rel} · 고블린 +${ENVGR.gob}`,'r');return{ok:1,what,v,next:S.pactV,rel:-ENVGR.rel,gob:ENVGR.gob,karma:ENVGR.karma,d:ENVGR.d}}
/* ===== 연회 개최（こちらが宴を企画して開く）。場所＝自分の 쇼장。초대장 を出す 간부 と 차림（종목 を順に GALAN 個まで）を主人公が組む。
   客席は関係ない。入る金＝来た 간부 の 금일봉（즉석＋마무리）＋ 경매 の 낙찰 ＋ 매입・요구 の値。
   비용＝개최비（GALAH／時間 × 宴の長さ。最低 1 時間）＋ 초대장（接待込み＝財布の元の 4 割）＋ 出し物ごとの 준비비。時間＝종목 の分の合計＋幕間 GAP 分。
   結果：来た 간부 が全員 만족 以上＝성공（全員 대만족＝대성공）／誰か 불만＝실패（関係が下がる）。止めない ===== */
const GALAR=[{nm:'불참',rel:0},{nm:'실패',rel:-2},{nm:'무난',rel:1},{nm:'성공',rel:3},{nm:'대성공',rel:5}];
const galaLv=X=>X.glv||X.lv;
const galaMin=items=>items.reduce((a,it,i)=>a+(HSHOW[it.k].min||30)+(i?GAP:0),0);
/* P＝{items:[{u:uid,k}…順番どおり],inv:[간부…],deny:0|1}。k＝HSHOW の鍵（여흥 mast・beast／처형 choke・cut／요리 feast・grill／거래 sale） */
function galaItems(S,P){const h=S.hall,L=hallCand(S),used=new Set(),out=[];((P||{}).items||[]).forEach(x=>{if(!x||out.length>=GALAN)return;const u=L.find(y=>y.u===x.u),X=HSHOW[x.k];if(!u||!X||used.has(u.u)||h.lv<galaLv(X))return;used.add(u.u);out.push({u,k:x.k})});return out}
/* 경매 の見立て：入札しそうな人（その子の点が SALEAT 以上）が居る確率から */
function saleExp(S,it,i,ex){const B=ex.filter(r=>r.steps[i]&&r.steps[i].s>=SALEAT),n=B.length;let e=0;for(let m=1;m<1<<n;m++){let p=1,c=0;B.forEach((r,j)=>{if(m>>j&1){p*=r.att;c++}else p*=1-r.att});e+=p*SALEM[Math.min(4,c)]}return{g:Math.round(mktOf(S,it.u)*e),n,p:r3(1-B.reduce((a,r)=>a*(1-r.att),1))}}
function galaQuote(S,P){const h=S.hall;if(!h||!h.lv)return null;P=P||{};const items=galaItems(S,P),inv=invOf(P.inv,INVCAP[h.lv-1]),ex=inv.map(e=>exRow(S,e,items,'gala',exCome(S,e,1),1)),min=galaMin(items),
  base=Math.round(GALAH[h.lv-1]*Math.max(60,min)/60),prep=items.reduce((a,it)=>a+hallCost(S,it.u,it.k),0),invS=inv.reduce((a,e)=>a+invG(S,e,'gala'),0),cost=base+invS+prep;let sale=0;
  const rows=items.map((it,i)=>{const X=HSHOW[it.k],worn=!X.die&&!X.gone&&it.u.dur<=X.dur?1:0,R=X.die||worn||X.gone?{back:0,buy:0,kill:0}:exRisk(ex,it.u,1,i),sg=X.gone?saleExp(S,it,i,ex):null;if(sg)sale+=sg.g;
   return{u:it.u.u,id:it.u.id,nm:it.u.nm,t:it.u.t,k:it.k,pn:X.dish||X.nm,kind:X.kind,min:X.min||30,die:X.die,gone:X.gone?1:0,worn,back:sg?r3(1-sg.p):R.back,pBuy:R.buy,pKill:R.kill,skill:skillOf(it.u,it.k),sale:sg?sg.g:0,bid:sg?sg.n:0,
    exp:Math.round(ex.reduce((a,r)=>a+(r.steps[i]?r.att*r.steps[i].thr:0),0)+(sg?sg.g:0)),
    re:ex.map(r=>r.steps[i]?{e:r.e,s:r.steps[i].s,d:r.steps[i].d,mood:r.steps[i].mood,thr:r.steps[i].thr,left:r.steps[i].left}:null)}}),
  tip=ex.reduce((a,r)=>a+r.exp,0)+sale,dead=rows.filter(r=>r.die||r.worn).length,
  pOk=ex.length&&items.length?r3(ex.reduce((a,r)=>a*(1-r.att+r.att*(r.P[2]+r.P[3])),1)-ex.reduce((a,r)=>a*(1-r.att),1)):0;   /* 성공 の確率＝来た人が全員 만족 以上（誰も来ないのは除く） */
 return{inv,items:rows,n:rows.length,ex,min,base,invG:invS,prep,cost,tip,sale,dead,pOk,net:tip-cost,roi:roiOf(tip,cost)}}
function galaGo(S,P,opt){opt=Object.assign({},opt||{});if((P||{}).deny)opt.deny=1;const h=S.hall;if(!h||!h.lv)return{ok:0,msg:'쇼장 개장 전입니다'};const items=galaItems(S,P),q=galaQuote(S,P);if(!items.length)return{ok:0,msg:'차림이 비었습니다'};if(!q.inv.length)return{ok:0,msg:'초대장을 보내지 않았습니다'};
 for(const it of items)if((it.u.busyT||0)>now(S))return{ok:0,msg:`다른 일을 하는 중입니다 (${left(S,it.u.busyT)} 남음)`};
 if(S.gold<q.cost)return{ok:0,msg:`자금이 부족합니다 (필요: ${q.cost} G)`};
 const A=exPlay(S,q.ex,items,'gala',1,opt),came=A.G.filter(g=>g.came),res=!came.length?0:came.some(g=>g.lv===0)?1:came.every(g=>g.lv===3)?4:came.every(g=>g.lv>=2)?3:2,RS=GALAR[res];
 h.gd=S.day;h.gn=(h.gn||0)+1;bump(S,'gala');if(RS.rel>0)relUp(S,RS.rel);else if(RS.rel<0)S.rel=Math.max(0,(S.rel||0)+RS.rel);
 let evG=0;const out=items.map((it,i)=>{const X=HSHOW[it.k],o={u:it.u.u,id:it.u.id,nm:it.u.nm,t:it.u.t,k:it.k,pn:X.dish||X.nm,kind:X.kind,min:X.min||30,die:X.die,ev:null,gone:0,
   re:came.map(g=>g.steps[i]?{e:g.e,nm:g.nm,s:g.steps[i].s,d:g.steps[i].d,mood:g.steps[i].mood,thr:g.steps[i].thr,left:g.steps[i].left}:{e:g.e,nm:g.nm,out:1})};
  dexAdd(S,it.u.id,'show');gmv(S,'karma',X.die?2:.5,'연회');o.ev=hallAfter(S,it.u,X,A.evs[i],'연회');if(X.die||(o.ev&&o.ev.t!=='deny'&&o.ev.t!=='pass'))o.gone=1;if(o.ev)evG+=o.ev.g||0;return o});
 const gain=A.tips+evG,dead=out.filter(o=>o.die||(o.ev&&(o.ev.t==='kill'||o.ev.t==='worn'))).length;S.gold+=gain-q.cost;h.sum=(h.sum||0)+gain-q.cost;
 addLog(S,`연회 개최 — ${RS.nm} · ${A.G.map(g=>g.came?`${g.nm} ${SATL[g.lv].nm}`:`${g.nm} 불참`).join(' · ')}${out.map(o=>evLog(o.ev)).join('')} · +${gain} G · 비용 ${q.cost} G`);
 return{ok:1,res,resNm:RS.nm,rel:RS.rel,guests:A.G,tips:A.tips,evG,gain,cost:q.cost,roi:roiOf(gain,q.cost),rows:out,inv:q.inv,min:q.min,dead}}
/* ===== 12/23 夜 생산：술 창고・채취（企画_生産.md）。数は全部 案 =====
   ユーザー「술담그는 곳이 없네」「농장 만들고 히로인들 착유하는거 감옥에 있는 애들은 애액 채취하는것 등도 다 구현해」
   술 창고＝주방 の中（既定 ① 厨房・酒蔵）。히로인 1 ＋ 밑술 → 독 で 숙성（7・14・30 日＝長いほど高い）→ 개봉 で 술（아이템）。
   채취＝감옥 の子を 채취기 に。量と濃さは体（body/engine.js の 愛液）が決める。병 に溜まり、조제（조련약）か 납품。
   착유 の決まりは 12/21 のまま（milkSet・milkDay）。場を 농장 の窓に作っただけ。 */
const BREWV={base:60,max:6,bot:{o:2,r1:3,r2:4,r3:6,b:10,g:16},age:[[176,'묵은 술',400],[86,'익은 술',200],[16,'햇술',60],[0,'풋술',30]],   /* 日数は 基準の体（50 kg・脂 25%・속 비움）の値＝古い 독 の控え。実際は 독 ごとに brewSci で出す */
 /* 12/23 夜「과학적으로 술을 맛있게 담그려면 얼마나 걸릴지」：熟成の日数＝体へ酒が染みて味が出る速さ（拡散）。日数は表ではなく その子の体（무게・지방・속）から出す。
    part＝[키, 名, 質量の割合, 基準の体(50 kg・脂 25%・속 비움)での時定数(日), 脂の殻が占める割合, 속 を空けていない時の倍]。half＝햇술（침출 50%）／ripe＝익은 술（침출 90%）／old＝そこから 숙성 90 日で 묵은 술 */
 sci:{kg:50,ff:.25,part:[['gut','내장',.13,4,0,4],['limb','팔·종아리',.28,16,.5,1],['wall','몸통',.295,23,0,2],['thigh','허벅지',.295,73,.77,1]],half:.5,ripe:.9,old:90},
 /* 12/23 夜「실패홛률도 넣어」：술 が 상함＝酒が芯まで届く前に 中（내장）から腐る競争（企画_酒の熟成.md §11）。
    A0＝밑술 の度数／jar＝독 の中の L／c＝その場の度数がこれ以上なら腐らない／w＝除脂肪の水の割合／b＝部位が菌に触れる度合い（part と同じ順）／lam＝1 日の率／lv＝주방 Lv 1〜5 の倍 */
 rot:{A0:35,jar:150,c:20,w:.732,rho:1.03,b:[1,.05,.5,.05],lam:.0032,lv:[1.3,1.15,1,.85,.7]}};
const BULKNM={o:'소모품',r1:'범용 일반',r2:'범용 중급',r3:'범용 고급'},vnm=V=>V.bulk?BULKNM[V.t]||V.nm:V.nm;
const brewOf=S=>(S.brew=S.brew||[]),brewCap=S=>Math.min(BREWV.max,1+facLv(S,'cook')),brewTop=S=>{const lv=facLv(S,'cook');return lv>=5?3:lv>=3?2:1};
const brewRow=k=>BREWV.age[3-k],brewTh0=()=>[BREWV.age[2][0],BREWV.age[1][0],BREWV.age[0][0]];
/* 時定数：長さは 体重^(1/3)、時間は 厚み^2 ＝ 体重^(2/3)。脂の殻は 脂の割合に比例して厚い。속 を空けていなければ 内側の道（내장・몸통）が塞がる */
function brewTau(kg,ff,empty){const Z=BREWV.sci,s=Math.pow(Math.max(20,kg)/Z.kg,2/3),fr=Math.max(.4,ff/Z.ff);return Z.part.map(p=>p[3]*s*((1-p[4])+p[4]*fr)*(empty?1:p[5]))}
const brewEx=(tau,d)=>BREWV.sci.part.reduce((a,p,i)=>a+p[2]*(1-Math.exp(-Math.max(0,d)/tau[i])),0);
function brewDay(tau,q){let lo=0,hi=3000;for(let i=0;i<44;i++){const m=(lo+hi)/2;if(brewEx(tau,m)<q)lo=m;else hi=m}return Math.max(1,Math.ceil(hi-1e-6))}
function brewSci(S,V){let kg=BULKB.kg,ff=BULKB.ff,empty=0;if(V&&!V.bulk&&V.u){const u=V.u,w=weigh(u);kg=w.kg;ff=Math.round(fatKg(S,u)/w.kg*100)/100;empty=(u.bd&&u.bd.dung<=.2&&u.bd.stom<=.2)?1:0}
 const rk=brewRotK(S),mk=e=>{const tau=brewTau(kg,ff,e),t50=brewDay(tau,BREWV.sci.half),t90=Math.max(t50+1,brewDay(tau,BREWV.sci.ripe)),ts=brewSafe(tau,kg,ff);return{tau,ts,th:[t50,t90,t90+BREWV.sci.old],risk:Math.round(brewRisk(ts,rk,0)*1000)/1000}},A=mk(empty),indiv=!!(V&&!V.bulk&&V.u),E=indiv&&!empty?mk(1):null;
 return{kg,ff,empty,indiv,tau:A.tau.map(x=>Math.round(x*10)/10),th:A.th,thE:E?E.th:null,aeq:Math.round(brewAeq(kg,ff)*10)/10,ts:A.ts.map(x=>Math.round(x*10)/10),rk,risk:A.risk,riskE:E?E.risk:null,safe:Math.ceil(Math.max(...A.ts))}}
const brewAeq=(kg,ff)=>{const Z=BREWV.rot,vl=Math.max(20,Z.jar-kg/Z.rho),w=Z.w*kg*(1-ff);return Z.A0*vl/(vl+w)};
const brewSafe=(tau,kg,ff)=>{const f=Math.log(1/(1-Math.min(.98,BREWV.rot.c/brewAeq(kg,ff))));return tau.map(t=>t*f)};
const brewRotK=S=>{const Z=BREWV.rot;return Z.lam*Z.lv[Math.max(0,Math.min(Z.lv.length-1,facLv(S,'cook')-1))]};
const brewH=(ts,k,d)=>ts.reduce((a,t,i)=>a+k*BREWV.rot.b[i]*Math.min(Math.max(0,d),t),0);
const brewRisk=(ts,k,d)=>1-Math.exp(-(brewH(ts,k,1e9)-brewH(ts,k,d||0)));
/* 腐る日（0＝腐らない）。u は 0〜1。分布は brewH のとおり */
function brewRotDay(ts,k,u){const need=-Math.log(Math.max(1e-9,1-u)),tot=brewH(ts,k,1e9);if(need>=tot)return 0;let lo=0,hi=Math.max(...ts);for(let i=0;i<44;i++){const m=(lo+hi)/2;if(brewH(ts,k,m)<need)lo=m;else hi=m}return Math.max(1,Math.ceil(hi-1e-6))}
/* 本編の乱数（rng）は使わない＝他の結果を変えない */
const brewU=(S,i)=>{let x=(Math.imul((S.seed||1)>>>0,2654435761)^Math.imul((i||0)+1,40503)^Math.imul((S.day||0)+7,2246822519))>>>0;x=Math.imul(x^(x>>>15),2246822507)>>>0;x=Math.imul(x^(x>>>13),3266489909)>>>0;return((x^(x>>>16))>>>0)/4294967296};
const brewK=(S,d,th)=>{let k=0;for(let i=0;i<3;i++)if(d>=th[i])k=i+1;return Math.min(k,brewTop(S))};
/* 名のある子：体の 마력 の染み（steep）で 병 の数が変わる（長く置いて 마력 が染みた子ほど多い）×0.85〜1.45 */
function brewBody(S,u){try{const b=bodyTL(S,u).body;return Math.round((.7+.3*Math.max(0,Math.min(2.5,b.M.t)))*100)/100}catch(e){return 1}}
function brewQuote(S,v){const V=vesselOf(S,v);if(!V)return null;const x=V.bulk?1:brewBody(S,V.u),b0=BREWV.bot[V.t]||BREWV.bot.r1,bot=Math.max(1,Math.round(b0*x));
 const sci=brewSci(S,V),th=sci.th,top=brewTop(S),rows=[0,1,2,3].map(k=>{const a=brewRow(k);return{k,d:k?th[k-1]:0,nm:a[1],g:a[2],sum:a[2]*bot,on:k<=top}}),tp=rows[top];
 return{V,x,b0,bot,free:brewCap(S)-brewOf(S).length,cap:brewCap(S),cost:BREWV.base,top,topD:tp.d,topNm:tp.nm,topG:tp.g,sci,th,rows,risk:sci.risk,riskE:sci.riskE}}
function brewStart(S,v,face){if(S.over)return{ok:0};const q=brewQuote(S,v);if(!q)return{ok:0,msg:'없음'};if(q.free<=0)return{ok:0,msg:`독 없음 (${brewOf(S).length} / ${q.cap})`};if(S.gold<q.cost)return{ok:0,msg:`자금 부족 (${S.gold} / ${q.cost})`};
 const V=q.V;S.gold-=q.cost;if(V.bulk)bulkOf(S)[V.t]-=1;else{take(S,V.u.u);dexAdd(S,V.id,'liq')}
 const j={i:S.uid++,d0:S.day,t:V.t,nm:vnm(V),id:V.id||null,face:V.id||face||null,bot:q.bot,bulk:V.bulk?1:0,th:q.th,tau:q.sci.tau,kg:q.sci.kg,ff:q.sci.ff,em:q.sci.empty,ts:q.sci.ts,rk:q.sci.rk};j.rot=brewRotDay(j.ts,j.rk,brewU(S,j.i));brewOf(S).push(j);bump(S,'brew');coopAdd(S,'cook',1);
 addLog(S,`술 창고 — ${vnm(V)}: 독에 담갔다 · 밑술 −${q.cost}G · 햇술 ${q.th[0]}일 · 익은 술 ${q.th[1]}일 · 묵은 술 ${q.th[2]}일 · 실패 ${Math.round(q.risk*100)}%`);
 return{ok:1,j,nm:vnm(V),id:V.id||null,bulk:V.bulk?V.t:'',cost:q.cost,bot:q.bot,top:q.top,topD:q.topD,topNm:q.topNm,th:q.th,sci:q.sci,risk:q.risk}}
function brewInfo(S,j){const d=Math.max(0,S.day-j.d0),th=j.th||brewTh0(),top=brewTop(S),k=brewK(S,d,th),a=brewRow(k),nk=k<top?k+1:0,nx=nk?th[nk-1]:0,d0=k?th[k-1]:0,tau=j.tau||brewTau(BREWV.sci.kg,BREWV.sci.ff,1);
 return{d,k,nm:a[1],g:a[2],bot:j.bot,sum:a[2]*j.bot,next:nx,left:nx?nx-d:0,nextNm:nk?brewRow(nk)[1]:'',top,capped:k>=top,th,e:Math.round(brewEx(tau,d)*100)/100,p:nx?Math.max(0,Math.min(1,(d-d0)/Math.max(1,nx-d0))):1,kg:j.kg||0,ff:j.ff||0,em:j.em?1:0,risk:j.ts&&!j.bad?Math.round(brewRisk(j.ts,j.rk||0,d)*1000)/1000:0,safe:j.ts?Math.ceil(Math.max(...j.ts)):0,
  ...(j.bad?{bad:1,badD:j.badD||0,k:0,nm:'상한 술',g:0,bot:0,sum:0,next:0,left:0,nextNm:'',capped:false}:{bad:0})}}
/* 日の変わり目：腐る日が来た 독 を 상함 にする（乱数は使わない＝담그기 の時に決まっている）。古い 독（rot が無い）は腐らない */
function brewRotTick(S,R){brewOf(S).forEach(j=>{if(j.bad||!j.rot||S.day-j.d0<j.rot)return;j.bad=1;j.badD=S.day;addLog(S,`술 창고 — ${j.nm}: 독이 상했다 (${S.day-j.d0}일)`,'r');if(R&&R.notes)R.notes.push(`술 창고 — ${j.nm} 독 상함`)})}
function brewOpen(S,i){if(S.over)return{ok:0};const L=brewOf(S),k=L.findIndex(j=>j.i===+i);if(k<0)return{ok:0};const j=L[k],f=brewInfo(S,j);L.splice(k,1);if(f.bad){addLog(S,`술 창고 — ${j.nm}: 상한 독을 비웠다 (${f.d}일)`);return{ok:1,bad:1,nm:j.nm,id:j.id,t:j.t,bulk:j.bulk,gr:f.nm,g:0,bot:0,sum:0,d:f.d}}for(let n=0;n<f.bot;n++)S.items.push({i:S.uid++,k:'liq',nm:f.nm,g:f.g});bump(S,'liq',f.bot);
 addLog(S,`술 창고 — ${j.nm}: ${f.nm} ${f.bot}병 (${f.d}일)`);return{ok:1,nm:j.nm,id:j.id,t:j.t,bulk:j.bulk,gr:f.nm,g:f.g,bot:f.bot,sum:f.sum,d:f.d}}
/* 채취 */
const JUICEV={ml:10,p:{o:2,r1:4,r2:9,r3:18,b:70,g:320},mix:20,mixN:3,max:8};
const jcCap=S=>Math.min(JUICEV.max,2+(S.title||0)),jcList=S=>S.jail.filter(u=>u.jcOn);
function jcSet(S,uid,on){const u=S.jail.find(x=>x.u===+uid);if(!u)return{ok:0,msg:'감옥 아이만 걸 수 있습니다'};if(!on){delete u.jcOn;return{ok:1,nm:u.nm,id:u.id,on:0}}
 if(u.jcOn)return{ok:1,nm:u.nm,id:u.id,on:1};if(jcList(S).length>=jcCap(S))return{ok:0,msg:`채취기 없음 (${jcList(S).length} / ${jcCap(S)})`};u.jcOn=1;bump(S,'jc');dexAdd(S,u.id,'jc');return{ok:1,nm:u.nm,id:u.id,on:1}}
/* 予想＝体の写しに 채취기 を掛けて 1 日進めるだけ（式を別に持たない）。その日の間は覚えておく */
const JCG=new Map();
function jcGuess(S,u){if(!u||!BODYON)return 0;const key=(u.u||0)+'|'+S.day+'|'+(S.seed||0);if(JCG.has(key))return JCG.get(key);let v=0;
 try{const tl=bodyTL(S,u),f=JSON.parse(JSON.stringify(tl)),t=f.body.t,want=(bodyWant(S,u)||[]).filter(id=>id!=='채취기').concat(['채취기']),have=Object.values(f.lay).map(l=>l.id);
  want.filter(id=>!have.includes(id)).forEach(id=>BTL.put(f,t,id));const j0=f.body.tot.juice||0;BTL.at(f,t+24);v=Math.round(((f.body.tot.juice||0)-j0)*10000)/10}catch(e){v=0}
 if(JCG.size>600)JCG.clear();JCG.set(key,v);return v}
/* 젖 の予想も同じ：体の写しに 착유기 を掛けて 1 日進める（掛けていない子の「掛けたらいくら」） */
const MKG=new Map();
function milkEst(S,u){if(!u||!u.lac||!BODYON)return{L:0,g:0};if(u.mkOn){return{L:milkYield(S,u),g:milkG(S,u)}}const key=(u.u||0)+'|'+S.day+'|'+(S.seed||0);let L=MKG.get(key);
 if(L==null){L=0;try{const tl=bodyTL(S,u),f=JSON.parse(JSON.stringify(tl));if(!f.body.lac.on&&f.body.alive)BTL.lactate(f,f.body.t,1);const t=f.body.t,have=Object.values(f.lay).map(l=>l.id);if(!have.includes('착유기'))BTL.put(f,t,'착유기');const m0=f.body.tot.milk;BTL.at(f,t+24);L=Math.round((f.body.tot.milk-m0)*100)/100}catch(e){L=0}if(MKG.size>600)MKG.clear();MKG.set(key,L)}
 return{L,g:Math.round(L*(MILKP[u.t]||8)*milkX(S)*milkQ(S,u).q)}}
const jcYield=(S,u)=>!u?0:(u.jcOn&&u.bJcD===S.day?(u.bJc||0):jcGuess(S,u));
function jcQ(S,u){let ute=1;try{ute=(BENG.read(bodyTL(S,u).body).organs.ute||0)/100}catch(e){}const conc=u.bJcC==null?1:u.bJcC,q=Math.max(.3,Math.min(1.1,Math.round((.3+.35*ute+.4*Math.min(1.2,conc))*100)/100));
 return{q,nm:(MILKGR.find(x=>q>=x[0])||MILKGR[4])[1],ute:Math.round(ute*100),conc}}
const jcBot=(S,u)=>Math.round(jcYield(S,u)/JUICEV.ml*10)/10,jcG=(S,u)=>Math.round(jcYield(S,u)/JUICEV.ml*(JUICEV.p[u.t]||4)*jcQ(S,u).q*10)/10;
function jcDay(S,R){let ml=0,g=0,n=0;S.jail.forEach(u=>{if(!u.jcOn||u.bJcD!==S.day)return;const y=u.bJc||0;if(!(y>0))return;g+=y/JUICEV.ml*(JUICEV.p[u.t]||4)*jcQ(S,u).q;ml+=y;n++;u.jcTot=Math.round(((u.jcTot||0)+y)*10)/10});
 [...S.pen,...S.dorm].forEach(u=>{if(u.jcOn)delete u.jcOn});
 if(n){const X=resOf(S),b=Math.round(ml/JUICEV.ml*10)/10;X.juice=Math.round(((X.juice||0)+b)*10)/10;X.juiceG=Math.round(((X.juiceG||0)+g)*10)/10;S.jcLast={d:S.day,b,g:Math.round(g),n};addLog(S,`채취기 ${n}대 — 애액 ${b}병`);if(R&&R.notes)R.notes.push(`채취기 — 애액 ${b}병`)}}
function jcSell(S){if(S.over)return{ok:0};const X=resOf(S),n=X.juice||0;if(n<1)return{ok:0,msg:`애액 없음 (${Math.floor(n)} / 1)`};const g=Math.round(X.juiceG||0);S.gold+=g;X.juice=0;X.juiceG=0;addLog(S,`애액 납품 — ${Math.floor(n)}병 · +${g}G`);return{ok:1,n:Math.floor(n),g}}
function jcMix(S){if(S.over)return{ok:0};const X=resOf(S),n=X.juice||0;if(n<JUICEV.mix)return{ok:0,msg:`애액 부족 (${Math.floor(n)} / ${JUICEV.mix})`};const k=JUICEV.mix/n;X.juiceG=Math.round((X.juiceG||0)*(1-k)*10)/10;X.juice=Math.round((n-JUICEV.mix)*10)/10;S.condBuff=(S.condBuff||0)+JUICEV.mixN;bump(S,'mix');
 addLog(S,`조제 — 애액 ${JUICEV.mix}병 → 조련약 (조련 ${JUICEV.mixN}번)`);return{ok:1,n:JUICEV.mixN,left:X.juice,buff:S.condBuff}}
/* ===== 12/23 夜 생산 의뢰：客が 생산 の品（모유・애액・술）を注文する。ユーザー「의뢰도 모유 같은거 추가하고」。数は全部 案 =====
   週に 2 件（女を納める 3 件の 납품 주문 とは別の枠。乱数は使わない＝週と seed から決まる）。量は 작위 で増える。
   모유＝溜めない決まりなので「수락 すると その週に搾った分が そのまま客へ回る」（値は 시세 の x 倍・시세 を下げない）。満たすと 사례금。
   애액＝持ちから 병 で納める。술＝等級が足りる 술 を安い順に納める。協会の客（assoc）は 밀약 が要る（今ある 납품 주문 と同じ決まり）。 */
const PORD={
 milk:{nm:'모유 납품',who:'마족 귀족의 저택',kind:'milk',q:[3,6,10],x:2.5,bonus:120,unit:'L'},
 milkQ:{nm:'상급 모유',who:'야회 주방',kind:'milk',q:[2,4,6],minQ:.8,x:4,bonus:220,unit:'L',cond:'상급 이상'},
 milkN:{nm:'네임드의 모유',who:'협회 VVIP',kind:'milk',q:[1,2,3],named:1,assoc:1,x:2,bonus:600,unit:'L',cond:'네임드 이상'},
 juice:{nm:'애액 납품',who:'암시장 약재상',kind:'juice',q:[10,20,30],x:2,bonus:100,unit:'병'},
 juiceV:{nm:'향수 원액',who:'협회 VVIP',kind:'juice',assoc:1,q:[15,30,45],x:3,bonus:260,unit:'병'},
 liq:{nm:'술 납품',who:'마족 귀족의 야회',kind:'liq',q:[3,5,8],minG:60,x:1.8,bonus:150,unit:'병',cond:'햇술 이상'},
 liqA:{nm:'익은 술',who:'협회 연회',kind:'liq',assoc:1,q:[2,4,6],minG:200,x:2,bonus:320,unit:'병',cond:'익은 술 이상'},
 dishG:{nm:'구이 납품',who:'마족 귀족의 야회',kind:'dish',ways:['grill','spit'],q:[1,2,3],min:[80,250,800],x:1.4,bonus:[100,300,900],unit:'접시',cond:'초벌구이 · 꼬치구이'},
 dishO:{nm:'연회 주요리',who:'협회 연회',kind:'dish',assoc:1,ways:['oven'],q:[1,1,2],min:[120,400,1500],x:1.5,bonus:[200,600,2000],unit:'접시',cond:'통구이'},
 dishF:{nm:'귀족의 식탁',who:'마족 귀족의 저택',kind:'dish',ways:['fine'],q:[1,1,2],min:[150,500,2000],x:1.4,bonus:[250,700,2400],unit:'접시',cond:'고급 요리'},
 dishS:{nm:'보양탕',who:'늙은 마족 귀족',kind:'dish',ways:['stew'],q:[1,2,3],min:[60,200,600],x:1.5,bonus:[80,240,700],unit:'접시',cond:'탕'},
 potC:{nm:'진정제 납품',who:'암시장 약재상',kind:'pot',mat:'calm',q:[1,2,3],x:1.5,bonus:80,unit:'병'},
 potL:{nm:'미약 납품',who:'협회 VVIP',kind:'pot',mat:'love',assoc:1,q:[1,2,3],x:1.8,bonus:150,unit:'병'}};
const PORDN=3,pordTi=S=>Math.min(2,Math.floor((S.title||0)/2)),pordBonus=(S,O)=>Array.isArray(O.bonus)?O.bonus[pordTi(S)]:O.bonus,pordMin=(S,O)=>O.min?O.min[pordTi(S)]:0,
 pordCond=(S,O)=>O.kind==='dish'?`${O.cond} · ${pordMin(S,O)} G 이상`:O.kind==='pot'?MATV[O.mat].nm:O.cond||'',
 pordDish=(S,O)=>{const m=pordMin(S,O);return S.items.filter(x=>x.k==='dish'&&x.way&&O.ways.includes(x.way)&&(x.g||0)>=m).sort((p,q)=>(p.g||0)-(q.g||0))};   /* 방식 が合い、값 が下限以上の 접시。安い順 */
const PKEYS=Object.keys(PORD);
function pordBoard(S){const w=Math.floor((S.day-1)/7);if(S.pord&&S.pord.w===w)return S.pord;const sd=((S.seed||7)%997)+.37,n=PKEYS.length,ti=Math.min(2,Math.floor((S.title||0)/2)),I=[];
 for(let k=0;I.length<PORDN&&k<PORDN*4;k++){let i=Math.floor(hh01(w+1.3+k*6.4,sd)*n)%n;while(I.includes(i))i=(i+1)%n;I.push(i)}
 S.pord={w,L:I.map(i=>({k:PKEYS[i],q:PORD[PKEYS[i]].q[ti],got:0,on:0,done:0,g:0}))};return S.pord}
const pordLiq=(S,O)=>{const used=Object.values(liqOf(S));return S.items.filter(x=>x.k==='liq'&&(x.g||0)>=O.minG&&!used.includes(x.i)).sort((p,q)=>(p.g||0)-(q.g||0))};   /* 부대 に配った 술 は取らない */
/* 見積り：have＝今 納められる量・est＝全部納めた時の金（사례금 込み）・rate＝今の 착유기 で 1 日に回る量（모유） */
function pordQuote(S,i){const B=pordBoard(S),o=B.L[i];if(!o)return null;const O=PORD[o.k],left=7-(S.day-1)%7,lock=O.assoc&&!aOpen(S,'order')?aLock(S,'order'):'';let have=0,est=0,rate=0;
 if(O.kind==='juice'){const X=resOf(S),n=X.juice||0,unit=n>0?(X.juiceG||0)/n:JUICEV.p.r1;have=Math.floor(n);est=Math.round(o.q*unit*O.x)+O.bonus}
 else if(O.kind==='liq'){const L=pordLiq(S,O);have=L.length;est=Math.round((L.length>=o.q?L.slice(0,o.q).reduce((a,x)=>a+(x.g||0),0):o.q*O.minG)*O.x)+O.bonus}
 else if(O.kind==='dish'){const L=pordDish(S,O);have=L.length;est=Math.round((L.length>=o.q?L.slice(0,o.q).reduce((a,x)=>a+(x.g||0),0):o.q*pordMin(S,O))*O.x)+pordBonus(S,O)}
 else if(O.kind==='pot'){have=Math.floor(matN(S,O.mat));est=Math.round(o.q*MATV[O.mat].v*O.x)+O.bonus}
 else{have=o.got;let g=0;milkList(S).forEach(u=>{if(S.dorm.includes(u))return;const q=milkQ(S,u).q;if(O.minQ&&q<O.minQ)return;if(O.named&&!isNamed(u))return;const y=milkYield(S,u);rate+=y;g+=y*(MILKP[u.t]||8)*q*O.x});
  rate=Math.round(rate*100)/100;est=Math.round(o.g+(rate>0?g/rate:(MILKP.r1*O.x))*Math.max(0,o.q-o.got))+(o.done?0:O.bonus)}
 return{o,O,i,have,need:o.q,ok:O.kind==='milk'?!!o.done:have>=o.q,est,rate,left,lock,cond:pordCond(S,O),bonus:pordBonus(S,O),min:pordMin(S,O)}}
/* 수락（모유）／납품（애액・술） */
function pordFill(S,i){if(S.over)return{ok:0};const Q=pordQuote(S,i);if(!Q)return{ok:0};const o=Q.o,O=Q.O;if(o.done)return{ok:0,msg:'끝난 의뢰입니다'};if(Q.lock)return aMsg(S,'order');
 if(O.kind==='milk'){if(o.on){o.on=0;return{ok:1,k:o.k,off:1,nm:O.nm}}o.on=1;addLog(S,`의뢰 수락 — ${O.nm} ${o.q} L (${O.who}) · ${Q.left}일`);return{ok:1,k:o.k,on:1,nm:O.nm,q:o.q,left:Q.left}}
 if(Q.have<o.q)return{ok:0,msg:`${O.kind==='juice'?'애액':O.kind==='dish'?O.cond:(Q.cond||'술')} 부족 (${Q.have} / ${o.q})`};
 let g=0;if(O.kind==='juice'){const X=resOf(S),n=X.juice||0,k=o.q/n,v=(X.juiceG||0)*k;X.juiceG=Math.round(((X.juiceG||0)-v)*10)/10;X.juice=Math.round((n-o.q)*10)/10;g=Math.round(v*O.x)+O.bonus}
 else if(O.kind==='pot'){matAdd(S,O.mat,-o.q);g=Math.round(o.q*MATV[O.mat].v*O.x)+O.bonus}
 else{const L=(O.kind==='dish'?pordDish(S,O):pordLiq(S,O)).slice(0,o.q);L.forEach(x=>{const k=S.items.indexOf(x);if(k>=0)S.items.splice(k,1)});g=Math.round(L.reduce((a,x)=>a+(x.g||0),0)*O.x)+pordBonus(S,O)}
 S.gold+=g;o.done=1;o.got=o.q;o.g=g;if(O.assoc){relUp(S,1);gmv(S,'karma',1,'협회 납품')}bump(S,'pord');addLog(S,`의뢰 — ${O.nm} ${o.q}${O.unit} (${O.who}) · +${g} G`);return{ok:1,k:o.k,nm:O.nm,g,q:o.q,unit:O.unit,who:O.who}}
/* 착유 の 1 日から呼ぶ：수락 した 모유 의뢰 に その子の젖を回す。返り＝回した量と金 */
function pordMilk(S,u,y){const B=S.pord;if(!B||B.w!==Math.floor((S.day-1)/7)||!(y>0))return{L:0,g:0};let L=0,g=0;const q=milkQ(S,u).q;
 B.L.forEach(o=>{const O=PORD[o.k];if(O.kind!=='milk'||!o.on||o.done)return;if(O.minQ&&q<O.minQ)return;if(O.named&&!isNamed(u))return;const t=Math.min(y-L,o.q-o.got);if(!(t>0))return;const pay=t*(MILKP[u.t]||8)*q*O.x;o.got=Math.round((o.got+t)*100)/100;o.g+=pay;L+=t;g+=pay;
  if(o.got>=o.q-1e-6){o.done=1;o.got=o.q;o.g=Math.round(o.g+O.bonus);g+=O.bonus;if(O.assoc){relUp(S,1);gmv(S,'karma',1,'협회 납품')}bump(S,'pord');addLog(S,`의뢰 — ${O.nm} ${o.q} L (${O.who}) · 사례금 +${O.bonus} G`)}});
 return{L,g:Math.round(g)}}
/* ===== 12/23 夜 가공：재료・요리（방식 × 간 × 속）・조제（물약）・용광로（마석 × 물약 × 섞기）。企画_加工.md。数は全部 案 =====
   ユーザー「뮤슨 마석 그리고 무슨 물약을 먹일가냐 그리고 어떻게 섞을거냐 이렇개 가」「재화도 좀 다원화 하고 재료」
   「단순하게 히로인을 파는것 보다 이렇게 저합해서 하면 더 비싸게 팔릴수도 있는걸로」「도축도 해서 요리 방식에 따라 다르게 보상받는 … 원자재보다 가공품이 더 비싸게」。
   決まりは 1 つ：가공＝그릇（히로인）に 먹이고（위）・채우고（속）・방식 で仕上げる。주방＝간・속・굽는 법／용광로＝물약・마석・섞는 법／술 창고＝인삼・술・독（今のまま）。
   できない組み合わせは作らない。合わなければ値が削れ、足りなければ入った分だけ効く（見積りに先に出る）。
   体から来る数：간 の量＝위 の容量、속 の量＝장 の容量、기름＝体の脂、뼈・피＝体の重さの内訳、공포 の濃さ＝体のエンジンの X・H（乳・愛液と同じ式）。 */
const MATV={
 spice:{nm:'향신료',u:'개',v:45,buy:90,src:'전리품 · 영지',use:'간 · 조제'},
 herb:{nm:'약초',u:'단',v:30,buy:60,src:'전리품 · 영지',use:'속 · 조제'},
 bld:{nm:'피',u:'L',v:16,src:'도축',use:'조제'},
 fat:{nm:'기름',u:'kg',v:12,src:'도축 · 요리',use:'조제'},
 bone:{nm:'뼈',u:'kg',v:4,src:'도축 · 요리',use:'정련'},
 shard:{nm:'조각',u:'개',v:36,st:1,src:'쪼개기 · 정제',use:'강화'},
 pure:{nm:'정석',u:'개',v:300,st:1,src:'정련 · 정제 · 영지',use:'강화'},
 calm:{nm:'진정제',u:'병',v:150,pot:1,use:'강화'},
 wake:{nm:'각성제',u:'병',v:110,pot:1,use:'강화'},
 relax:{nm:'이완제',u:'병',v:80,pot:1,use:'강화'},
 love:{nm:'미약',u:'병',v:130,pot:1,use:'의뢰'}};
const MATSEAT={herb:[0,6,10,16,24,34],spice:[0,3,5,8,12,18],pure:[0,0,0,0,2,4]},MATWIN={herb:2,spice:1};
const matOf=S=>{const R=resOf(S);return(R.mat=R.mat||{})},matN=(S,k)=>Math.round((matOf(S)[k]||0)*10)/10;
function matAdd(S,k,n){if(!MATV[k]||!n)return 0;const M=matOf(S);M[k]=Math.max(0,Math.round(((M[k]||0)+n)*10)/10);return n}
function matSell(S,k,n){if(S.over)return{ok:0};const V=MATV[k];if(!V)return{ok:0};const have=Math.floor(matN(S,k));n=n==null?have:Math.min(n,have);if(n<1)return{ok:0,msg:`${V.nm} 없음 (${matN(S,k)} / 1)`};const g=Math.round(n*V.v);matAdd(S,k,-n);S.gold+=g;bump(S,'matsell');addLog(S,`판매 — ${V.nm} ${n}${V.u} · +${g} G`);return{ok:1,k,nm:V.nm,n,g,u:V.u}}
function matBuy(S,k,n){if(S.over)return{ok:0};const V=MATV[k];if(!V||!V.buy)return{ok:0};n=Math.max(1,n||1);const g=V.buy*n;if(S.gold<g)return{ok:0,msg:`자금 부족 (${S.gold} / ${g})`};S.gold-=g;matAdd(S,k,n);addLog(S,`구입 — ${V.nm} ${n}${V.u} · −${g} G`);return{ok:1,k,nm:V.nm,n,g,u:V.u}}
const liqFree=S=>{const used=Object.values(liqOf(S));return S.items.filter(x=>x.k==='liq'&&!used.includes(x.i)).sort((p,q)=>(p.g||0)-(q.g||0))};   /* 부대 に配った 술 は取らない・安い順 */
/* 부산물：体の内訳から。도축＝피（放血の分）・뼈・기름 3 割／요리＝방식 ごとに 뼈 と 落ちた 기름。群れの 1 頭は 平均の体 */
const fatKg=(S,u)=>{let F=0;try{F=bodyTL(S,u).body.F}catch(e){}if(!(F>0))F=weigh(u).kg*.25;return Math.max(1,Math.round((F+((u.bd&&u.bd.f)||0)*.67)*10)/10)};
function byOf(S,V,kind,way){const r1=x=>Math.round(x*10)/10,W=COOKV.way[way]||{fat:0,bone:0};let fat=11,bone=5.5,bld=1.5;if(!V.bulk){const w=weigh(V.u);fat=fatKg(S,V.u);bone=w.bone;bld=w.bleed}
 return kind==='meat'?{bld:r1(bld),bone:r1(bone),fat:r1(fat*.3)}:{bone:r1(bone*W.bone),fat:r1(fat*W.fat)}}
const byAdd=(S,o,n)=>{for(const k in(o||{}))if(o[k]>0)matAdd(S,k,o[k]*(n||1));return o};
/* ── 조제：재료 を合わせて 물약。出来た物は 재료 の値の合計より高い（가공품 > 원자재） ── */
const MIXV={calm:{herb:3},wake:{bld:2,spice:1},relax:{fat:2,herb:1},love:{juice:10,liq:1}};   /* 世界の 재료 だけ（진정제）／混ぜる（각성제・이완제）／体の物だけ（미약） */
function mixQuote(S,k){const R=MIXV[k];if(!R)return null;const X=resOf(S),LQ=liqFree(S),jn=X.juice||0,
  need=Object.keys(R).map(m=>({k:m,nm:m==='liq'?'술':m==='juice'?'애액':MATV[m].nm,n:R[m],have:m==='liq'?LQ.length:m==='juice'?Math.floor(jn):Math.floor(matN(S,m)),
   v:m==='liq'?(LQ[0]?LQ[0].g:BREWV.age[2][2]):m==='juice'?(jn>0?(X.juiceG||0)/jn:JUICEV.p.o):MATV[m].v})),cost=Math.round(need.reduce((a,x)=>a+x.n*x.v,0));
 return{k,nm:MATV[k].nm,v:MATV[k].v,use:MATV[k].use,need,ok:need.every(x=>x.have>=x.n),cost,gain:MATV[k].v-cost,have:Math.floor(matN(S,k))}}
function mixMake(S,k){if(S.over)return{ok:0};const q=mixQuote(S,k);if(!q)return{ok:0};const l=q.need.find(x=>x.have<x.n);if(l)return{ok:0,msg:`${l.nm} 부족 (${l.have} / ${l.n})`};
 q.need.forEach(x=>{if(x.k==='liq')liqFree(S).slice(0,x.n).forEach(it=>{const i=S.items.indexOf(it);if(i>=0)S.items.splice(i,1)});
  else if(x.k==='juice'){const X=resOf(S),n=X.juice||0,r=x.n/n;X.juiceG=Math.round((X.juiceG||0)*(1-r)*10)/10;X.juice=Math.round((n-x.n)*10)/10}else matAdd(S,x.k,-x.n)});
 matAdd(S,k,1);bump(S,'mix');bump(S,'mix_'+k);addLog(S,`조제 — ${q.nm}`);return{ok:1,k,nm:q.nm,v:q.v,have:Math.floor(matN(S,k))}}
/* ── 요리：방식 × 간 × 속 ──
   값＝体の分（SALE × 値打ち × 방식 × 体との相性 × 손질 × 공포 の濃さ × 시세 × 요리장）×（1＋궁합）＋ 入れた 재료 の値 × K。
   K＝その 방식 に合う 재료 1.5／どちらでもない 1.2／合わない 0.8（＝入れた分だけ損）。조합 が揃うと 両方に ＋0.2（最大 1.7）。
   買える 재료（향신료 90・약초 60・술 110・마석 90）は どれも「買値 ＞ 値 × 1.7」＝買って入れるだけでは儲からない。儲けは 自分で得た 재료（전리품・영지・부산물・술 창고）と、体の分に掛かる 궁합 から。
   마석 は 속 では 1 個 50 G と数える（詰め物としては割に合わず、조합「마석 요리」の ＋30% のために入れる＝高い体ほど得）。
   体から来る数：脂の割合（エンジンの F ＋ 살찌움 の 0.67〔未確認・過食の体重増の約 2/3 が脂〕）→ 통구이、重さ → 꼬치구이・탕、공포 の濃さ（X・H）→ 全部。
   간・속 の量は 体の容量で決まる（足りなければ 入った分だけ）。조합（決まった 3 つの組）は 全部入った時だけ付く。 */
const COOKV={K:[.8,1.2,1.5],Kc:.2,concN:.84,conc:[.9,1.3],stone:50,fatGain:.67,
 way:{grill:{nm:'초벌구이',d:1,x:1.1,fat:.1,bone:1},spit:{nm:'꼬치구이',d:2,x:1.25,fat:.15,bone:1},oven:{nm:'통구이',d:2,x:1.35,fat:.25,bone:1},stew:{nm:'탕',d:1,x:.95,fat:0,bone:0},fine:{nm:'고급 요리',d:3,x:1.75,fat:.1,bone:1,coop:2}},
 feed:{salt:{nm:'소금물'},liq:{nm:'술',per:.75},spice:{nm:'향신료',per:1,mat:'spice'}},
 fill:{grain:{nm:'곡물',g:4},herb:{nm:'약초',per:1,mat:'herb'},stone:{nm:'마석',per:1}},
 fit:{grill:{liq:.1},spit:{liq:.1,stone:-.1},oven:{spice:.1,herb:.1},stew:{herb:.1,spice:-.1,stone:-.1},fine:{spice:.1,stone:.1}},
 combo:[['spit','liq','grain','취한 꼬치',.15],['oven','spice','herb','약초 통구이',.15],['fine','liq','stone','마석 요리',.2],['stew','salt','herb','보양탕',.15],['grill','spice','grain','양념 초벌',.1]]};
const BULKB={kg:46,stom:2.1,gut:1.8,ff:.25};
function cookBody(S,V){if(V.bulk){const t=V.t,cf=penCf(S,t),L=[];if(t==='r2'||t==='r3')L.push(['보기 좋다(중급 이상)',.2]);if(cf>=.9)L.push(['싱싱하다(우리 상태 80 이상)',.2]);
  return{kg:BULKB.kg,stomCap:BULKB.stom,gutCap:BULKB.gut,ff:BULKB.ff,value:Math.round(CFG.tier[t].base*cf),prep:1+L.reduce((a,x)=>a+x[1],0),prepL:L,fresh:cf>=.9?1:0,conc:1,X:null,H:null}}
 const u=V.u,w=weigh(u),P=prepOf(S,u,'cook');let conc=1,X=0,H=0;try{const b=bodyTL(S,u).body;X=b.X;H=b.H;conc=Math.max(COOKV.conc[0],Math.min(COOKV.conc[1],Math.round((.6+.8*X)*(1-.5*H)/COOKV.concN*100)/100))}catch(e){}
 return{kg:w.kg,stomCap:w.stomCap,gutCap:w.gutCap,ff:Math.round(fatKg(S,u)/w.kg*100)/100,value:value(u),prep:P.m,prepL:P.L,fresh:u.dur>=u.durMax*.8?1:0,conc,X:Math.round(X*100)/100,H:Math.round(H*100)/100}}
/* 体との相性（体の数だけで決まる・同じ式を全員に）：꼬치구이＝軽い体ほど（45 kg で ×1.1、60 kg で ×0.9）／통구이＝脂の割合（25% で ×1.0、19% で ×0.88、32% で ×1.15）／탕＝重い体ほど／고급 요리＝주방 の腕（Lv） */
function cookFit(S,way,B){const r2=x=>Math.round(x*100)/100;if(way==='spit')return r2(1.1-.2*Math.max(0,Math.min(1,(B.kg-45)/15)));
 if(way==='oven')return r2(Math.max(.88,Math.min(1.3,1+(B.ff-.25)*2.2)));if(way==='fine')return r2(1+.05*Math.min(4,facLv(S,'cook')-1));
 if(way==='stew')return r2(Math.max(.9,Math.min(1.25,1+(B.kg-46)/100)));return 1}
function cookQuote(S,v,way,feed,fill){const V=vesselOf(S,v);if(!V)return null;way=COOKV.way[way]?way:'grill';feed=COOKV.feed[feed]?feed:'salt';fill=COOKV.fill[fill]?fill:'grain';
 const W=COOKV.way[way],F=COOKV.feed[feed],L=COOKV.fill[fill],B=cookBody(S,V),LQ=feed==='liq'?liqFree(S):[];
 const fN=F.per?Math.max(1,Math.ceil(B.stomCap/F.per-1e-9)):0,fH=feed==='liq'?LQ.length:F.mat?Math.floor(matN(S,F.mat)):0,fU=Math.min(fN,fH),fV=feed==='liq'?LQ.slice(0,fU).reduce((a,x)=>a+(x.g||0),0):F.mat?fU*MATV[F.mat].v:0,fR=fN?fU/fN:1;
 const lN=L.per?Math.max(1,Math.ceil(B.gutCap/L.per-1e-9)):0,lH=fill==='stone'?stoneN(S):L.mat?Math.floor(matN(S,L.mat)):0,lU=Math.min(lN,lH),lV=fill==='stone'?lU*COOKV.stone:L.mat?lU*MATV[L.mat].v:0,lR=lN?lU/lN:1,cost=L.g?Math.round(L.g*B.gutCap):0;
 const fit=COOKV.fit[way]||{},cb=COOKV.combo.find(c=>c[0]===way&&c[1]===feed&&c[2]===fill),full=fR>=1&&lR>=1,pct=Math.round(((fit[feed]||0)*fR+(fit[fill]||0)*lR+(cb&&full?cb[4]:0))*100)/100,
  fitB=cookFit(S,way,B),prep=Math.round((B.prep+(way==='stew'&&!B.fresh?.2:0))*100)/100,mk=1+(S.market.cook||0)/100,cp=coopMult(coopOf(S,'cook')),
  kOf=f=>COOKV.K[f>0?2:f<0?0:1]+(cb&&full?COOKV.Kc:0),fK=kOf(fit[feed]||0),lK=kOf(fit[fill]||0),
  base=SALE*B.value*W.x*fitB*prep*B.conc*mk*cp,g=Math.max(1,Math.round((base*(1+pct)+fV*fK+lV*lK)*(1+.06*rbL(S,'sale')))),
  sell=V.bulk?bulkQuote(S,V.t,'kill',1).g:bmSellQuote(S,V.u),meat=V.bulk?sell:price(S,V.u,'meat'),mats=Math.round(fV+(fill==='stone'?lU*CFG.stonePrice:lV)+cost),cap=slotsOf(S,'cook');
 return{V,way,feed,fill,W,d:W.d,body:B,fitB,prep,conc:B.conc,mk:Math.round(mk*100)/100,cp,
  f:{k:feed,nm:F.nm,need:fN,have:fH,use:fU,val:Math.round(fV),pct:fit[feed]||0,K:fK,out:Math.round(fV*fK)},l:{k:fill,nm:L.nm,need:lN,have:lH,use:lU,val:Math.round(lV),pct:fit[fill]||0,K:lK,out:Math.round(lV*lK),cost},
  combo:cb?{nm:cb[3],b:cb[4],on:full?1:0}:null,pct,base:Math.round(base),g,mats,sell,meat,gain:g-mats-sell,cap,free:cap-slotsUsed(S,'cook'),by:byOf(S,V,'cook',way)}}
function cookStart(S,v,way,feed,fill,face){if(S.over)return{ok:0};const q=cookQuote(S,v,way,feed,fill);if(!q)return{ok:0,need:'v',msg:'그릇 없음'};if(q.free<=0)return{ok:0,msg:`조리대 없음 (${q.cap-q.free} / ${q.cap})`};if(S.gold<q.l.cost)return{ok:0,msg:`자금 부족 (${S.gold} / ${q.l.cost})`};
 const V=q.V,W=q.W,F=COOKV.feed[q.feed],L=COOKV.fill[q.fill];S.gold-=q.l.cost;
 if(q.feed==='liq')liqFree(S).slice(0,q.f.use).forEach(it=>{const i=S.items.indexOf(it);if(i>=0)S.items.splice(i,1)});else if(F.mat)matAdd(S,F.mat,-q.f.use);
 if(q.fill==='stone')stoneAdd(S,-q.l.use);else if(L.mat)matAdd(S,L.mat,-q.l.use);
 let u;if(V.bulk){bulkOf(S)[V.t]-=1;u={u:S.uid++,id:face||'generic',nm:BULKNM[V.t]||CFG.tier[V.t].nm,t:V.t,st:{str:1,vit:1,mag:1,agi:1,spi:1},dur:1,durMax:1,int:50,tr:[],part:{mouth:0,breast:0,vag:0,anal:0},bulk:1}}else{u=V.u;take(S,u.u);dexAdd(S,V.id,'cook')}
 const j={u,ex:'cook',way:q.way,feed:q.feed,fill:q.fill,d0:S.day,done:S.day+W.d,end:now(S)+W.d*1440,g:q.g,combo:q.combo&&q.combo.on?q.combo.nm:'',by:q.by,face:V.id||face||null};
 S.jobs.push(j);S.market.cook=Math.max(CFG.marketMin,(S.market.cook||0)-CFG.exits.cook.drop);bump(S,'cook');bump(S,'cook_'+q.way);if(j.combo)bump(S,'combo');coopAdd(S,'cook',W.coop||1);addLog(S,`주방 — ${u.nm}: ${W.nm}${j.combo?' · '+j.combo:''} · ${W.d}일`);
 return{ok:1,j,nm:u.nm,id:V.id||null,bulk:V.bulk?V.t:'',way:q.way,wnm:W.nm,d:W.d,g:q.g,combo:j.combo,cost:q.l.cost,f:q.f,l:q.l}}
function dishMake(S,j){const u=j.u,W=COOKV.way[j.way],top=u.bulk?['vit',10]:topStat(u),hi=CFG.tier[u.t].base>=900?1.5:1;
 return{i:S.uid++,k:'dish',nm:`${u.nm} ${W.nm}`,from:u.nm,t:u.t,st:top[0],gain:Math.max(1,Math.round(top[1]*.08*hi)),g:j.g,way:j.way,combo:j.combo||'',id:u.id,face:j.face||null}}
/* ── 용광로 の 배합：무슨 마석・무슨 물약・어떻게 섞나。既定（마석・없음・센불）は 今までと同じ数 ──
   마석：load＝1 個の 부담（그릇 の 용량 と比べる）／gx＝上がり幅。물약：fx＝실패 に掛ける・fa＝실패 に足す・hx＝용량 に掛ける。섞기：ox＝광석 に掛ける・hp＝건강 がこれ未満なら 실패 に足す。 */
const FORGEV={st:{shard:{nm:'조각',load:.5,gx:.7},stone:{nm:'마석',load:1,gx:1},pure:{nm:'정석',load:1.5,gx:1.5}},
 po:{calm:{nm:'진정제',fx:.5,gx:.9},wake:{nm:'각성제',fa:.1,gx:1.25},relax:{nm:'이완제',hx:1.5}},
 mx:{fast:{nm:'센불'},circ:{nm:'순환',gx:1.2,fx:1.5,hp:60},slow:{nm:'약불',gx:1.35,ox:2}},
 split:2,refine:{stone:3,bone:5},pure:{o:[0,1],r1:[0,2],r2:[1,0],r3:[1,1],b:[3,0],g:[8,0]}};
const rcOf=rc=>{rc=rc||{};return{st:FORGEV.st[rc.st]?rc.st:'stone',po:FORGEV.po[rc.po]?rc.po:'',mx:FORGEV.mx[rc.mx]?rc.mx:'fast'}};
const stHave=(S,k)=>k==='stone'?stoneN(S):Math.floor(matN(S,k)),stTake=(S,k,n)=>k==='stone'?stoneAdd(S,-n):matAdd(S,k,-n);
function stoneSplit(S,n){if(S.over)return{ok:0};n=Math.max(1,n||1);if(stoneN(S)<n)return{ok:0,msg:`마석 부족 (${stoneN(S)} / ${n})`};stoneAdd(S,-n);matAdd(S,'shard',n*FORGEV.split);bump(S,'split');return{ok:1,n,shard:n*FORGEV.split,have:Math.floor(matN(S,'shard'))}}
function stoneRefine(S){if(S.over)return{ok:0};const R=FORGEV.refine;if(stoneN(S)<R.stone)return{ok:0,msg:`마석 부족 (${stoneN(S)} / ${R.stone})`};if(matN(S,'bone')<R.bone)return{ok:0,msg:`뼈 부족 (${Math.floor(matN(S,'bone'))} / ${R.bone})`};
 stoneAdd(S,-R.stone);matAdd(S,'bone',-R.bone);matAdd(S,'pure',1);bump(S,'refine');addLog(S,`정련 — 마석 ${R.stone} · 뼈 ${R.bone} kg → 정석`);return{ok:1,have:Math.floor(matN(S,'pure'))}}
const API={MATV,MIXV,COOKV,FORGEV,matN,matAdd,matSell,matBuy,liqFree,byOf,mixQuote,mixMake,cookBody,cookFit,cookQuote,cookStart,stoneSplit,stoneRefine,rcOf,PORD,pordBoard,pordQuote,pordFill,pordMilk,milkEst,BREWV,JUICEV,jobsDue,brewOf,brewCap,brewTop,brewSci,brewTau,brewEx,brewAeq,brewSafe,brewRisk,brewRotDay,brewRotTick,brewQuote,brewStart,brewInfo,brewOpen,jcCap,jcList,jcSet,jcGuess,jcYield,jcQ,jcBot,jcG,jcDay,jcSell,jcMix,RESV,ENHV,resOf,relicOf,relicAdd,meatAll,stoneN,stoneAdd,craft,vesselOf,vesselList,enhCap,enhNeed,enhFail,enhQuote,enhance,resQuote,resMonth,resRows,AUTOV,REWV,LEVYV,gradeOf,streakOf,rewardQuote,warDone,autoQuote,autoWar,levyQuote,levyMonth,PWV,ASSOCV,LORDV,powerOf,assocPower,lordPower,duelOn,duelStart,duelQuote,duelFight,check,oddsBand,OWN,campSet,CAMPV,campAgain,campT,campSt,campTh,campBase,campLead,campTarget,campPw,campRoute,campRoad,campQuote,campFight,campCastles,campRows,SEAT,zari,zariT,zariK,jailCap,penCap,sortieScale,sortieBase,fiefId,dunLoot,LABROOM,labRoom,labHerdOf,labHerdN,labHerdOn,labHerdQuote,labHerdPut,labHerdDay,summonCost,summonKinds,summonQuote,summon,LAND,landOf,landMonth,landSeat,vaultNow,vaultTake,fiefDay,DUN,DUNST,DUNV,dunSt,dunOpen,dunShut,dunBackOf,BMSRC,bmSrc,teachQuote,teachSeats,TEACHUSE,TEACHBUY,TEACHV,TEACHCOMP,TEACHCAP,TX,txOf,txX,txQuote,txMake,txDay,corpseStuff,envV,envGrind,ENVGR,EXEC,EXK,INVCAP,EXDROP,ACTP,HALLP,PLACE,GRADEM,GRADEK,SATL,SATN,SATW,EXD,GALAH,GAP,REP,COMF,TH,KILLT,FIN,SALEM,SALEAT,LEAVE,DENYP,MOOD0,UPK,DNK,ENDB,SW,exW,exScale,patOf,mktOf,girlM,guestWalk,galaMin,galaLv,actP,evPay,INVC,invG,GALAN,GALAR,TRIPRISK,TRIPNAME,exAtt,exCome,exLike,exHeat,exSat,exPay,exRow,exRisk,satP,satM,satLv,skillOf,hallPrac,showVal,galaItems,galaQuote,galaGo,hallCost,tripOf,tripDay,tripQuote,tripGo,tripGap,HALL,HSHOW,HALLAT,HALLCUT,hallOf,hallNews,hallUp,hallQuote,hallCand,hallShow,hallHeat,hallRisk,HEVK,stoveNeed,stoveDay,stoveWood,burnKcal,YEAR,WINTER,STOVE,isWinter,calOf,stoveOn,stoveLeft,stoveDays,stoveBurn,bodyGoods,bodyTL,bodyWant,bodyDay,bodyRead,bodyEv,bodyForecast,sheet,RULES,VIEW,ruleSum,viewX,vitalDay,milkQ,milkWear,milkLeft,MILKW,MILKGR,MSTG,MIND,mindStage,mindRate,mindDay,MILKP,MILKDRUG,milkCap,milkX,milkList,lacOn,milkYield,milkG,milkSet,milkDrug,milkDay,sickDay,SICK,dungX,coldDays,ogStripPlan,ogStripQuote,ogStrip,ogMeatX,corpseOf,corpseAdd,corpseQuote,corpseTake,corpseMeat,corpseFert,fertX,fertSatDay,OGDEAD,ogPrice,ogPriceTable,ogMktX,ogSatAdd,ogSatDay,ogSellQuote,ogSell,ogFit,ogWar,ogCureCost,ogCure,ogBankOf,ogTake,orgQuoteBank,orgGiveBank,ogGraftQuote,ogGraft,ogRejDay,ogSeen,OGSHIP,OGKEEP,OGVIS,ogCut,bulkArmyTo,ORGANS,HARV,OGX,OGQ,FEEDKIND,feedKind,setFeedKind,aboOf,aboOk,ogOf,ogVal,ogHit,ogRegen,ogFail,ogDay,ogSlot,ogGrade,ogSheet,DLV,dLv,dLvOf,rtOpen,rtNeed,dormLvUp,dLine,DMR,ROUT,NSTG,nStage,obeNm,dmList,dmScan,dmWatch,visit,routine,nightServe,trainWar,warTips,RB_ON,soulMax,soulThr,soulOk,soulList,rbReq,RBB,aimG,RB,rbL,rbCost,rbGain,rbOpen,rbBuy,rebirth,ngPlus,condPrev,DIFF,DF,setDiff,isNight,AIM,aimOk,aimFree,owM,TT,titleScan,ACTS,TRAITS,trFx,finV,finNm,finReq,finGrant,tgrp,BRN,trMul,vetGain,meatBy,CUTOFF,eraOf,TREAS,DOMG,wardenPw,warNeed,warYield,KPW,heroPw,NOBGEN,NOBARMY,warReal,warFoe,warOurs,warOdds,warApply,orgOf,orgNew,orgIn,orgQuote,orgGive,orgRefuse,orgDay,ORGCYC,ORGDUE,ORGX,ORGLOW,ORGREL,ORGWHO,ONAX,ONAXT,ONADEV,holeAvg,aMult,envOf,AGATE,ASTEP,aNeed,aOpen,aLock,relNews,relUp,ARELUP,BULKT,BULKKG,BULKMANA,FERT,PENROT,PENDIE,bulkOf,bulkStart,bulkIn,bulkPull,bulkPut,penOut,penRot,bulkWants,bulkHeads,bulkKg,bulkMana,bulkQuote,bulkMass,penN,penAll,penCond,penAdd,penDay,flyTick,penMix,facStress,lendRisk,LENDDIE,forceOf,moonPlan,moonBulk,moonPenCap,LABKIND,LABCYC,labLitter,labSlots,tqAdd,coopRoom,slotsOf,facRoom,KEEPG,keepOf,labOf,labQuote,labPut,labDay,tqOf,captEat,captFree,STORYONLY,bmStage,BMDAY,BMPOW,BMP,HERD,herdOf,tameOf,herdTrain,PREQ,preqOf,preqHave,preqTick,preqFill,slavePay,pool,wageOf,eatRisk,feedPut,fullAt,feedAt,dispOut,WORK,apt,duelOk,TRIBX,GOAL,goalNm,setGoal,goalCheck,sellOrKeep,ledger,looksOf,topNm,shipNm,boostCost,boost,paths,wornOf,grownOf,NOWEAR,prepOf,SHIP,shipQuote,ship:(S,u,k)=>{const r=ship(S,u,k);if(r.ok&&SHIP[k]&&SHIP[k].assoc)relUp(S,3);return r},warChest,ORDER,orderBoard,orderPick,orderFill:(S,i)=>{const o=orderBoard(S).L[i],r=orderFill(S,i);if(r.ok&&o&&ORDER[o.k]&&ORDER[o.k].assoc)relUp(S,3);return r},CPOOL,contestList,contestOn,contestDone,CONTEST,contestNow,contestScore,contestBar,contestEnter:(S,u,k)=>{const kk=k||contestNow(S),r=contestEnter(S,u,k);if(r.ok&&CONTEST[kk]&&CONTEST[kk].assoc)relUp(S,2);return r},conqCap,PAIR,mateAlive,pairMult,GUILD,comboOf,ARRIVE,REGYEAR,regOpen,tagAdd,BARTER,barter,showPaper,fiefSet,LORD,extend,appoint,ransomPay,trainCost,orderDie,conq,conqNm,useEat,inspect,alienUse,USE,usePrev,useHer,BMCAT,useDrug,bmOf,bmBuy,bmSellQuote,bmSell,useHeal,SKILL,sk,skPt,skUp,BLOOD,rankOf,HILEND,hiQuote,hiLend,facLv,facCost,facUp,dispCap,DISP,dispOf,dispYield,dispatch,recall,verdictQuote,verdict:(S,u)=>{const r=verdict(S,u);if(r.ok)relUp(S,2);return r},alienCap,gateQuote,gateRaid,alienTame,alienSend,castleQuote,castle,nobleGift,SEATS,seatOn,MONTH,monthEv,DEXK,FEAST,feastOn,SPECIAL,specialHave,special,mateOf,yanRate,twoOne,fdef,fdefDay,guildOf,GUILDS,REGG,alertOf,alertAdd,coalOf,coalMult,WORKX,workAt,workJob,fortOf,fortCut,fortTerr,rationOf,rationCap,rationUse,nurseCut,gangOf,gangSet,dormCap,MEST,meOf,meSpend,sortieCap,HEADS,coopOf,coopAdd,coopStage,coopMult,giftScore,gift,bribe,bribeCost,allyPower,moonOn,moonOf,moonNm,moonCap,moonGive,TRUTH,setTv,ENVOY,envoy,REGION,sortiePlan,sortieQuote,sortie,GSLOT,smelt,equip,unequip,reforge,gearOf,worth,MEATFORM,favOf,FEEDLV,feedLv,setFeedLv,feedCost,BODYACT,bodyAct,bodyOf,bodyTick,meatQuote,sendMeat,tierOf,now,clock,left,DUR,tick,quests,questCheck,QDEF,KILLCG,KILL,PREF,prefM,larderOf,daily,VETM,SPECP,HEROB,VETCAP,heroesOf,heroPct,specOf,spawnSpec,feedSpec,weigh,BODY,autoOf,setAuto,headNeed,vetOf,fullOf,troopCost,upkeep,dormUpOf,dormUpSum,makeUnit,eatNow,stockCap,stockN,eatPlan,PARTS,DIET,dietPct,dietNm,parts,body,MANA,meat,meatNeed,meatHave,EAT,liqOf,setLiq,buyLiquor,FOODPCT,foodOf,foodBonus,feedTroop,reserved,CARRY,setCarry,carryOf,setLead,TROOP,MAPS,BOSS,SYN,warInfo,enemies,canPlace,place,lanes,buyTroop,deckOf,setSlot,synergy,startBattle,order,turn,endBattle,night,bestow,seat,loyStage,fighter,traits,condCalc,condCost,condLine,temper,STAGE,LEND,sellItem,buyStone,item,SNM,condBlock,TRAIN,COND,train,trainPrev,cond,talk,feed,power,lend,lendPrice,CFG,newGame,endDay,send,tribute,eat,toDorm,toJail,setEntry,value,price,best,forecast,idleLoss,quotaNeed,slotsUsed,need,tierOf};
Object.keys(API).forEach(k=>{const f=API[k];if(typeof f!=='function')return;API[k]=function(S){const g=S&&typeof S==='object'&&typeof S.gold==='number'&&S.jail?S.gold:null,r=f.apply(this,arguments);if(g!==null&&S.gold!==g)ledNote(S,k,arguments,S.gold-g);return r}});
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Core=API;
})(typeof window!=='undefined'?window:globalThis);
