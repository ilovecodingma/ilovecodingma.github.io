/* リアルタイム戦闘の計算（企画_リアルタイム戦闘.md）。画面なしでも回る（node の検査・「결과로」）。数は全部 案。
   兵種を足す＝KIND に1行（型 cls を選ぶだけ）。型どうしの相性は STRONG / WEAK だけが持つ。 */
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.RTB=f()})(typeof self!=='undefined'?self:this,function(){
let W=1000,H=600;const PACE=.12,PI=Math.PI;/* 12/21 部隊戦は戦場の大きさを cfg.W/H で（ユーザー「マップが小さすぎる」）。W/H は今の戦いの値 */
const CLS={ft:'보병',sp:'창병',hv:'중장',cv:'기병',bs:'짐승',gt:'거수',fl:'비행',rg:'사격',mg:'마법',sw:'무리'};
const GLY={ft:'검',sp:'창',hv:'방',cv:'기',bs:'수',gt:'거',fl:'비',rg:'사',mg:'마',sw:'충'};
/* 強い相手に ×1.5／弱い相手に ×0.6（与える被害） */
const STRONG={ft:['sp','sw'],sp:['cv','gt'],hv:['ft','bs'],cv:['rg','ft','mg'],bs:['rg','mg'],gt:['hv','ft'],fl:['ft','sp','hv'],rg:['fl','gt'],mg:['hv','sw'],sw:['gt','rg']};
const WEAK={ft:['cv','fl','hv'],sp:['ft','rg'],hv:['gt','mg'],cv:['sp','hv'],bs:['hv','sp'],gt:['sp','rg','sw'],fl:['rg','mg'],rg:['hv','cv','bs'],mg:['bs','cv'],sw:['mg','ft']};
const mult=(a,b)=>STRONG[a].includes(b)?1.5:WEAK[a].includes(b)?.6:1;
/* spd=速さ(px/秒) hp=1頭の体力 atk=1頭の攻め rng=射程(0=近接) chg=突撃 fly=飛行 aoe=範囲 heal=回復 nb=士気が折れない mor=始めの士気 */
const KIND={
 gob:{cls:'ft',spd:46,hp:10,atk:1,chase:1},orc:{cls:'hv',spd:36,hp:24,atk:1.8},dog:{cls:'bs',spd:78,hp:14,atk:2,chg:1,chase:1},bug:{cls:'sw',spd:50,hp:5,atk:.6},
 hrs:{cls:'cv',spd:92,hp:26,atk:2.6,chg:1,chase:1},trl:{cls:'gt',spd:30,hp:60,atk:4.5},hpy:{cls:'fl',spd:84,hp:16,atk:2.4,fly:1,chase:1},nga:{cls:'mg',spd:38,hp:30,atk:3.4,rng:120,aoe:1},
 liz:{cls:'sp',spd:42,hp:24,atk:2.6},min:{cls:'gt',spd:54,hp:80,atk:8,chg:1},wlf:{cls:'bs',spd:82,hp:44,atk:4.8,chg:1,chase:1},gun:{cls:'rg',spd:40,hp:12,atk:2.2,rng:210},can:{cls:'rg',spd:24,hp:30,atk:5,rng:300,aoe:1},
 /* 人間ハンター（ギルドの特殊兵種） */
 h_sw:{cls:'ft',nm:'검사',spd:44,hp:22,atk:2.3,hum:1},h_sp:{cls:'sp',nm:'창병',spd:40,hp:24,atk:2.4,hum:1},h_sh:{cls:'hv',nm:'방패기사',spd:32,hp:40,atk:2.2,hum:1,mor:120},h_cv:{cls:'cv',nm:'창기병',spd:96,hp:34,atk:3.2,chg:1,hum:1},
 h_bw:{cls:'rg',nm:'궁수',spd:42,hp:14,atk:2.3,rng:220,hum:1},h_mg:{cls:'mg',nm:'마법사',spd:36,hp:14,atk:4.2,rng:170,aoe:1,hum:1},h_pr:{cls:'mg',nm:'신관',spd:36,hp:16,atk:1.6,rng:150,heal:1,hum:1},
 h_nj:{cls:'bs',nm:'닌자',spd:88,hp:18,atk:3.4,chg:1,hum:1},h_gn:{cls:'rg',nm:'총병',spd:40,hp:14,atk:3,rng:250,hum:1},h_mc:{cls:'gt',nm:'기갑병',spd:34,hp:120,atk:9,hum:1,nb:1},h_dr:{cls:'fl',nm:'드론',spd:90,hp:10,atk:2.6,fly:1,rng:110,hum:1,nb:1},
 h_bk:{cls:'gt',nm:'광전사',spd:56,hp:46,atk:6,chg:1,hum:1,mor:80}};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rad=u=>Math.min(46,12+Math.sqrt(Math.max(1,u.n))*2.1);
const alive=u=>u.st!=='dead'&&u.st!=='gone',active=u=>alive(u)&&u.st!=='rout';
const adiff=(a,b)=>{let d=a-b;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;return d};
const power=u=>u.n*Math.sqrt(KIND[u.k].hp*KIND[u.k].atk)*u.q;
/* 将（ヒロイン）のいる部隊＝力 ×1.15・士気 +20。特殊個体のいる部隊＝力 ×1.1（案） */
function mk(side,i,o){const K=KIND[o.k];return{id:side*100+i,side,k:o.k,cls:K.cls,n:o.n,n0:o.n,q:(o.q||1)*(o.ldr?1.15:1)*(o.hero?1.1:1),ldr:o.ldr?{...o.ldr,st:'ok',by:null,side}:null,hero:o.hero||0,pris:[],x:o.x,y:o.y,fa:side?PI:0,mor:(K.mor||100)+(o.ldr?20:0),mor0:(K.mor||100)+(o.ldr?20:0),st:'idle',tgt:null,ord:null,hold:!!o.hold,run:0,chT:0,brT:0,hpf:0,cap:0,inC:0,rp:0,ral:0,sc:0,hitF:0,hitR:0}}
/* 型：line 横一列／wedge 楔／wings 両翼。前（歩・槍・重・巨・群）・後ろ（射・魔）・翼（騎・獣・飛）に分けて置く */
function formation(L,type,side){const role=o=>{const c=KIND[o.k].cls;return c==='rg'||c==='mg'?'b':c==='cv'||c==='bs'||c==='fl'?'w':'f'};
 const F=L.filter(o=>role(o)==='f'),B=L.filter(o=>role(o)==='b'),Wg=L.filter(o=>role(o)==='w');
 const col=(A,x,y0,y1,fx)=>A.forEach((o,i)=>{const t=A.length>1?i/(A.length-1):.5;o.y=y0+(y1-y0)*t;o.x=x+(fx?fx(t):0)});
 if(type==='wedge'){col(F,255,150,450,t=>70*(1-Math.abs(t-.5)*2));col(B,150,210,390);Wg.forEach((o,i)=>{o.x=190;o.y=i%2?525-(i>>1)*70:75+(i>>1)*70})}
 else if(type==='wings'){col(F,225,215,385);col(B,130,230,370);Wg.forEach((o,i)=>{o.x=300;o.y=i%2?540-(i>>1)*75:60+(i>>1)*75})}
 else{col(F,270,130,470);col(B,165,200,400);Wg.forEach((o,i)=>{o.x=225;o.y=i%2?540-(i>>1)*70:60+(i>>1)*70})}
 {const sx=Math.max(1,W/1000*.8),sy=H/600;L.forEach(o=>{o.x*=sx;o.y*=sy})}if(side)L.forEach(o=>o.x=W-o.x);return L}
function make(cfg){W=cfg.W||1000;H=cfg.H||600;const own=cfg.own.map(o=>({...o})),foe=cfg.foe.map(o=>({...o}));
 if(own.some(o=>o.x==null))formation(own,cfg.form||'line',0);if(foe.some(o=>o.x==null))formation(foe,cfg.fform||'line',1);
 return{t:0,U:[...own.map((o,i)=>mk(0,i,o)),...foe.map((o,i)=>mk(1,i,o))],terr:cfg.terr||[],over:null,fx:[],ev:[],feed:cfg.feed==null?2:cfg.feed,drink:cfg.drink||0,shield:cfg.shield==null?1:cfg.shield,decoy:cfg.decoy==null?1:cfg.decoy,drunk:0,W,H,dimW:W,dimH:H}}
/* 12/21 地形は表1つ（ユーザー「地形を追加できるように」「地形のペナルティも設計」）。新しい地形＝TERR に1行足すだけ。
   spd 移動×（cls 別は sc）／take 受ける被害×（全部）／takeR 受ける射撃×／atkR 中から撃つ射撃×／rng 射程×／mor 士気 毎秒±／noChg 中では突撃できず、中の相手にも突撃が効かない／hi 高所（下へ斬り込むと×1.15）／nat この種族は罰なし／over この地形があると打ち消す地形
   形：円 {x,y,r}・四角 {x,y,w,h}（中心）・帯 {pts:[[x,y]..],w}（川・道） */
const TERR={
 f:{nm:'숲',col:'#3f5e2e',spd:.85,sc:{cv:.6,gt:.6},takeR:.6,atkR:.8,noChg:1,note:'사격 피해 −40% · 기병·거수 느림 · 돌격 불가'},
 h:{nm:'언덕',col:'#958856',spd:.85,take:.85,rng:1.3,hi:1,note:'받는 피해 −15% · 사거리 +30% · 내려치면 +15%'},
 r:{nm:'여울',col:'#4f7fa8',spd:.45,take:1.3,atkR:.7,mor:-2,noChg:1,nat:['liz','nga'],note:'매우 느림 · 받는 피해 +30% · 사기 감소 · 돌격 불가 (리자드맨·나가는 무시)'},
 b:{nm:'다리',col:'#8a6a44',spd:1,take:1.1,over:['r'],note:'강을 건너는 길 · 좁아서 받는 피해 +10%'},
 s:{nm:'늪',col:'#55623a',spd:.55,sc:{cv:.35,gt:.4},take:1.15,noChg:1,mor:-1,nat:['liz','nga','bug'],note:'느림 · 받는 피해 +15% · 돌격 불가 (리자드맨·나가·벌레는 무시)'},
 v:{nm:'폐허 마을',col:'#8c7a62',spd:.8,sc:{cv:.6},take:.8,takeR:.5,noChg:1,mor:1,note:'받는 피해 −20% · 사격 피해 −50% · 사기 회복 · 돌격 불가'},
 k:{nm:'바위 지대',col:'#7c7a72',spd:.7,sc:{cv:.5,gt:.8},takeR:.75,note:'느림 · 사격 피해 −25%'},
 d:{nm:'길',col:'#a08a5e',spd:1.25,note:'빠름 +25%'}};
const segD=(px,py,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1;let k=((px-a[0])*dx+(py-a[1])*dy)/l;k=Math.max(0,Math.min(1,k));return Math.hypot(px-a[0]-k*dx,py-a[1]-k*dy)};
function inShape(f,x,y,pad=0){if(f.pts){const w=f.w/2+pad;for(let i=1;i<f.pts.length;i++)if(segD(x,y,f.pts[i-1],f.pts[i])<w)return true;return false}if(f.w!=null)return Math.abs(x-f.x)<f.w/2+pad&&Math.abs(y-f.y)<f.h/2+pad;return Math.hypot(x-f.x,y-f.y)<f.r+pad}
function scaleTerr(terr,sx,sy){const sr=Math.sqrt(sx*sy);return terr.map(f=>f.pts?{...f,pts:f.pts.map(([x,y])=>[x*sx,y*sy]),w:f.w*sr}:f.w!=null?{...f,x:f.x*sx,y:f.y*sy,w:f.w*sx,h:f.h*sy}:{...f,x:f.x*sx,y:f.y*sy,r:f.r*sr})}
function terrHere(terr,x,y){const s=new Set();for(const f of terr)if(TERR[f.t]&&inShape(f,x,y))s.add(f.t);for(const k of [...s])for(const o of TERR[k].over||[])s.delete(o);return[...s]}
function terrOf(st,u){if(KIND[u.k].fly)return[];if(u._tt!==st.t){u._tt=st.t;u._tr=terrHere(st.terr,u.x,u.y).filter(k=>!(TERR[k].nat||[]).includes(u.k))}return u._tr}
const terrAt=(st,u,t)=>terrOf(st,u).includes(t);
const tf=(st,u,key)=>terrOf(st,u).reduce((m,k)=>m*(TERR[k][key]==null?1:TERR[k][key]),1);
const tSpd=(st,u)=>terrOf(st,u).reduce((m,k)=>{const T=TERR[k];return m*((T.sc&&T.sc[u.cls])||T.spd||1)},1);
const tMor=(st,u)=>terrOf(st,u).reduce((m,k)=>m+(TERR[k].mor||0),0);
const tNoChg=(st,u)=>terrOf(st,u).some(k=>TERR[k].noChg);
const tHi=(st,u)=>terrOf(st,u).some(k=>TERR[k].hi);
function pick(st,u){let b=null,bs=1e9;const fast=u.cls==='cv'||u.cls==='bs'||u.cls==='fl';
 for(const e of st.U){if(e.side===u.side||!active(e))continue;const m=mult(u.cls,e.cls);let s=dist(u,e)*(m>1?.7:m<1?1.35:1);if(fast&&(e.cls==='rg'||e.cls==='mg'))s*=.6;if(s<bs){bs=s;b=e}}return b}
function order(st,id,o){W=st.dimW||1000;H=st.dimH||600;const u=st.U.find(x=>x.id===id);if(!u||!active(u))return;if(o.hold!=null){u.hold=!!o.hold;return}u.ord=o.t!=null?{t:o.t}:{x:Math.max(20,Math.min(W-20,o.x)),y:Math.max(20,Math.min(H-20,o.y))};u.tgt=o.t!=null?o.t:null;u.hold=false}
/* 確 12/17：部隊が負けると将（ヒロイン）は捕虜になる。捕まえた側の部隊が崩れればその場で救出、部隊戦に勝てば全員救出 */
function broke(st,u){const U=st.U;if(u.pris.length){u.pris.forEach(p=>{p.st='resc';p.by=null;st.ev.push({k:'resc',cap:p,x:u.x,y:u.y,t:st.t})});u.pris=[]}
 if(u.ldr&&u.ldr.st==='ok'){let h=null,hd=1e9;for(const e of U)if(e.side!==u.side&&active(e)){const d=dist(e,u)-(e.tgt===u.id?400:0);if(d<hd){hd=d;h=e}}
  if(h){u.ldr.st='capt';u.ldr.by=h.id;/* 12/18 確：우리 장수는 적 대장 곁으로 끌려간다 → 부대를 깨도 못 구하고 별동대전에서 되찾는다 */if(u.side!==0)h.pris.push(u.ldr);st.ev.push({k:'capt',cap:u.ldr,by:h.id,from:u.id,x:u.x,y:u.y,t:st.t})}}}
function step(st,dt){W=st.dimW||1000;H=st.dimH||600;if(st.over)return;st.t+=dt;const U=st.U,by=id=>U.find(x=>x.id===id);
 for(const u of U){u.hitF=0;u.hitR=0;u.dmg=0;if(u.fedT>0)u.fedT-=dt;if(u.shT>0)u.shT-=dt}
 /* 1) 目標と移動 */
 for(const u of U){if(!alive(u))continue;const K=KIND[u.k],r=rad(u);
  if(u.st==='rout'){let ne=null,nd=1e9;for(const e of U)if(e.side!==u.side&&active(e)){const d=dist(u,e);if(d<nd){nd=d;ne=e}}
   const ax=u.side?1:-1,ay=ne?Math.sign(u.y-ne.y)*.35:0,l=Math.hypot(ax,ay);u.x+=ax/l*K.spd*1.25*dt;u.y=Math.max(15,Math.min(H-15,u.y+ay/l*K.spd*1.25*dt));u.fa=Math.atan2(ay,ax);
   if(u.x<-30||u.x>W+30){u.st='gone';continue}
   if(nd>220&&!u.ral&&u.n>u.n0*.3&&!K.nb){u.mor+=8*dt;if(u.mor>=30){u.st='idle';u.ral=1;u.tgt=null}}continue}
  let near=null,nd=1e9;for(const e of U)if(e.side!==u.side&&alive(e)){const d=dist(u,e)-r-rad(e);if(d<nd&&(active(e)||d<6)){nd=d;near=e}}
  const touch=near&&nd<=3;let t=u.tgt!=null?by(u.tgt):null;if(t&&!alive(t))t=null;if(t&&t.st==='rout'&&!(dist(u,t)-r-rad(t)<=8))t=null;
  if(u.ord&&u.ord.t!=null&&!t)u.ord=null;
  let goal=null;
  if(u.ord&&u.ord.x!=null){if(touch&&active(near)){u.ord=null;t=near}else{goal=u.ord;t=null;if(Math.hypot(goal.x-u.x,goal.y-u.y)<8){u.ord=null;goal=null}}}
  if(!goal){if(touch&&active(near)&&!(t&&dist(u,t)-r-rad(t)<=3))t=near;
   else if(!(u.ord&&u.ord.t!=null)){u.rp-=dt;if(!t||u.rp<=0){u.rp=1.5;const p=u.hold?null:pick(st,u);if(u.hold){const rg=K.rng?K.rng*tf(st,u,'rng'):0;t=near&&active(near)&&nd<=Math.max(3,rg)?near:null}else if(p&&!(t&&dist(u,t)-r-rad(t)<=3))t=p}}}
  u.tgt=t?t.id:null;let moved=0,aim=null;
  if(goal)aim=goal;
  else if(t){const d=dist(u,t)-r-rad(t),rg=K.rng&&!touch?K.rng*tf(st,u,'rng'):0;
   if(d>Math.max(2,rg)&&!u.hold){aim={x:t.x,y:t.y};
    /* 速い兵は、組み合っている相手の背へ回る */
    if((u.cls==='cv'||u.cls==='bs'||u.cls==='fl')&&t.inC&&t.tgt!==u.id&&d>70)aim={x:t.x-Math.cos(t.fa)*(rad(t)+r+14),y:Math.max(20,Math.min(H-20,t.y-Math.sin(t.fa)*(rad(t)+r+14)))}}
   else u.fa+=Math.max(-3*dt,Math.min(3*dt,adiff(Math.atan2(t.y-u.y,t.x-u.x),u.fa)))}
  if(aim){const dx=aim.x-u.x,dy=aim.y-u.y,l=Math.hypot(dx,dy)||1;let sp=K.spd*tSpd(st,u);
   const tr=(u.cls==='gt'||u.cls==='hv'?1.6:2.6)*dt,da=adiff(Math.atan2(dy,dx),u.fa);u.fa+=Math.max(-tr,Math.min(tr,da));
   const mv=Math.min(l,sp*dt*(Math.abs(da)>1.2?.45:1));u.x+=dx/l*mv;u.y+=dy/l*mv;moved=mv;u.st='move'}else u.st=t?'fight':'idle';
  u.run=moved?u.run+moved:Math.max(0,u.run-60*dt);
  /* 接触した瞬間：突撃か、槍に止められるか */
  const c=t&&dist(u,t)-r-rad(t)<=3?1:0;
  if(c&&!u.inC&&K.chg&&u.run>110&&!tNoChg(st,u)&&!tNoChg(st,t)){const a=Math.abs(adiff(Math.atan2(u.y-t.y,u.x-t.x),t.fa));if(t.cls==='sp'&&a<1.05&&active(t)){u.brT=3;u.mor-=8}else{u.chT=3;t.mor-=a<1.05?10:18}u.run=0}
  u.inC=c;if(u.chT>0)u.chT-=dt;if(u.brT>0)u.brT-=dt}
 /* 味方どうしは重ならない（飛行は越える） */
 for(let i=0;i<U.length;i++)for(let j=i+1;j<U.length;j++){const a=U[i],b=U[j];if(!active(a)||!active(b)||KIND[a.k].fly||KIND[b.k].fly)continue;const need=(rad(a)+rad(b))*(a.side===b.side?.82:.97),d=dist(a,b);if(d<need&&d>.01){const p=(need-d)/2*(a.side===b.side?.5:1),nx=(a.x-b.x)/d,ny=(a.y-b.y)/d;a.x+=nx*p;a.y+=ny*p;b.x-=nx*p;b.y-=ny*p}}
 for(const u of U)if(alive(u)&&u.st!=='rout'){u.x=Math.max(14,Math.min(W-14,u.x));u.y=Math.max(14,Math.min(H-14,u.y))}
 /* 2) 被害 */
 for(const u of U){if(!active(u)||u.tgt==null)continue;const t=by(u.tgt);if(!t||!alive(t))continue;const K=KIND[u.k],Kt=KIND[t.k],d=dist(u,t)-rad(u)-rad(t),melee=d<=3,rg=K.rng?K.rng*tf(st,u,'rng'):0;
  if(!melee&&!(rg&&d<=rg))continue;let m=u.n*K.atk*u.q*(u.fedT>0?1.3:1)*(u.side===0&&st.drunk?1.1:1)*(t.shT>0?.4:1)*mult(u.cls,t.cls)*PACE*(.75+.25*Math.max(0,u.mor)/100);
  if(melee){if(K.rng&&!K.fly)m*=.4;const a=Math.abs(adiff(Math.atan2(u.y-t.y,u.x-t.x),t.fa));if(a>2.2){m*=1.6;t.hitR=1}else if(a>1.05){m*=1.3;t.hitF=1}if(u.chT>0)m*=2.2;if(tHi(st,u)&&!tHi(st,t))m*=1.15;if(t.brT>0&&t.tgt===u.id)m*=1.5}
  else{m*=tf(st,t,'takeR')*tf(st,u,'atkR');u.sc-=dt;if(u.sc<=0){u.sc=.22+Math.random()*.2;st.fx.push({x1:u.x,y1:u.y,x2:t.x+(Math.random()-.5)*rad(t),y2:t.y+(Math.random()-.5)*rad(t),t:st.t,side:u.side,big:K.aoe?1:0})}}
  m*=tf(st,t,'take');if(t.st==='rout')m*=1.5;
  const k=m*dt/(Kt.hp*t.q);t.dmg+=k;if(t.st==='rout')u.cap+=k*(K.chase?1:.5);
  if(K.aoe)for(const e of U)if(e!==t&&e.side===t.side&&alive(e)&&dist(e,t)<rad(t)+70)e.dmg+=m*.35*dt/(KIND[e.k].hp*e.q)}
 for(const u of U)if(u.ldr)ldrGauge(st,u,dt);
 /* 3) 頭数・士気・敗走 */
 for(const u of U){if(!alive(u))continue;const K=KIND[u.k];
  if(u.dmg>0){const before=u.n;u.hpf+=u.dmg;const w=Math.floor(u.hpf);u.hpf-=w;u.n=Math.max(0,u.n-w);u.mor-=u.dmg/Math.max(4,before)*100*1.15}
  if(u.ldr&&u.ldr.st==='ok'){u.ldr.hp=Math.max(.1,Math.min(1,u.n/Math.max(1,u.n0)))}/* 12/21 히로인 체력 = 부대 남은 비율(사용자「부대 체력 비례로 보스전」) → 영웅전으로 이어진다 */
  if(u.n<=0){u.st='dead';broke(st,u);continue}if(u.st==='rout')continue;
  {const tm=tMor(st,u);if(tm)u.mor=Math.min(u.mor0,u.mor+tm*dt)}if(u.hitF)u.mor-=3.5*dt;if(u.hitR)u.mor-=7*dt;
  if(!u.dmg){let nd=1e9;for(const e of U)if(e.side!==u.side&&active(e))nd=Math.min(nd,dist(u,e));if(nd>160)u.mor=Math.min(u.mor0,u.mor+3*dt)}
  if(K.heal)for(const a of U)if(a.side===u.side&&active(a)&&a!==u&&dist(a,u)<150){a.mor=Math.min(a.mor0,a.mor+4*dt);a.hpf-=a.n0*.004*dt;if(a.hpf<=-1&&a.n<a.n0){a.n++;a.hpf+=1}}
  if(K.nb)u.mor=Math.max(5,u.mor);
  if(u.mor<=0||(u.n<u.n0*.12&&!K.nb)){u.st='rout';u.tgt=null;u.ord=null;u.mor=0;broke(st,u);for(const a of U)if(a.side===u.side&&active(a)&&dist(a,u)<200)a.mor-=12}}
 st.fx=st.fx.filter(f=>st.t-f.t<.45);
 const a0=U.some(u=>u.side===0&&active(u)),a1=U.some(u=>u.side===1&&active(u));
 if(!a0||!a1)st.over={win:a0?0:a1?1:-1};
 else if(st.t>240){const p=s=>U.filter(u=>u.side===s&&active(u)).reduce((x,u)=>x+power(u),0)/U.filter(u=>u.side===s).reduce((x,u)=>x+u.n0*Math.sqrt(KIND[u.k].hp*KIND[u.k].atk)*u.q,0);st.over={win:p(0)>=p(1)?0:1,time:1}}}
/* 結果：敗走した頭数の7割は戻る（案） */
function result(st){const side=s=>st.U.filter(u=>u.side===s).map(u=>{const fled=u.st==='rout'||u.st==='gone',back=u.st==='dead'?0:fled?Math.round(u.n*.7):u.n;return{id:u.id,k:u.k,n0:u.n0,n:back,fled,dead:u.st==='dead'||back<=0}});
 const caps=st.U.filter(u=>u.ldr).map(u=>{const c=u.ldr,won=st.over&&st.over.win===u.side,f=u.st==='dead'?0:u.n/u.n0;let s=c.st;if(s==='capt')s=won?(u.side===0?'pris':'resc'):'lost';return{id:c.id,nm:c.nm,side:u.side,k:u.k,st:s,hp:s==='ok'?Math.max(.15,c.hp!=null?Math.min(c.hp,Math.max(f,c.hp*.9)):f):.3,stage:s==='ok'?gear(f):3}});
 return{win:st.over?st.over.win===0:false,t:Math.round(st.t),own:side(0),foe:side(1),caps,cap:Math.round(st.U.filter(u=>u.side===0).reduce((a,u)=>a+u.cap,0))}}
/* 試作「모의전」の筋書き（自分の軍・地形・相手3つ） */
const DEMO={"own":[{"k":"gob","n":120},{"k":"orc","n":80},{"k":"liz","n":70},{"k":"hrs","n":36},{"k":"hpy","n":40},{"k":"gun","n":50},{"k":"trl","n":12}],"terr":[{"t":"f","x":470,"y":120,"r":85},{"t":"h","x":570,"y":465,"r":95}],"foe":{"A":{"nm":"협회 토벌대","L":[{"k":"h_sw","n":60},{"k":"h_sw","n":60},{"k":"h_sp","n":55},{"k":"h_bw","n":50},{"k":"h_bw","n":40},{"k":"h_mg","n":20}]},"B":{"nm":"백은 기사단 · 성광 교회","L":[{"k":"h_sh","n":50},{"k":"h_sh","n":50},{"k":"h_sp","n":40},{"k":"h_cv","n":26},{"k":"h_cv","n":26},{"k":"h_bw","n":46},{"k":"h_pr","n":16}]},"C":{"nm":"금성 그룹 · 야타가라스","L":[{"k":"h_gn","n":36},{"k":"h_gn","n":36},{"k":"h_mc","n":6},{"k":"h_dr","n":32},{"k":"h_nj","n":28},{"k":"h_sw","n":50},{"k":"h_sh","n":26}]}}};

/* 12/21 戦場の地図（地形の組み合わせ）。DEMO.terr＝「숲과 언덕」。足す時はここに1つ */
const MAPS={
 forest:{nm:'숲과 언덕',terr:DEMO.terr},
 river:{nm:'강과 다리',terr:[{t:'r',pts:[[520,-20],[490,150],[540,300],[480,460],[510,620]],w:70},{t:'b',x:497,y:150,w:110,h:50},{t:'b',x:497,y:455,w:110,h:50},{t:'d',pts:[[0,150],[1000,150]],w:34},{t:'f',x:300,y:470,r:80},{t:'h',x:720,y:300,r:85},{t:'k',x:640,y:540,r:55}]},
 swamp:{nm:'늪지대',terr:[{t:'s',x:500,y:300,r:130},{t:'s',x:380,y:120,r:70},{t:'s',x:640,y:500,r:75},{t:'f',x:250,y:480,r:75},{t:'f',x:760,y:110,r:70},{t:'h',x:820,y:420,r:70},{t:'d',pts:[[0,560],[400,560],[600,40],[1000,40]],w:30}]},
 ruins:{nm:'폐허 마을',terr:[{t:'v',x:500,y:300,w:200,h:170},{t:'d',pts:[[0,300],[1000,300]],w:36},{t:'d',pts:[[500,0],[500,600]],w:30},{t:'k',x:330,y:120,r:60},{t:'k',x:680,y:490,r:60},{t:'f',x:300,y:470,r:70},{t:'h',x:700,y:120,r:70}]}};/* 装備の段：体力（＝部隊の残り）66%を切ると装備破損、33%を切ると服が破れる。捕虜・救出は裸（3） */
const gear=f=>f>.66?0:f>.33?1:2;
/* 確 12/17「戦闘中に非常食を食べさせることもできる」：部隊に餌（ヒロイン）を食わせる＝士気 +40・12秒 攻め ×1.3・敗走中なら立ち直る（案） */
/* 12/18 確：병력 쪼개기 — 절반을 떼어 새 부대로(장수는 원래 부대에 남는다). 10 명 미만은 못 쪼갠다 */
function split(st,id){W=st.dimW||1000;H=st.dimH||600;const u=st.U.find(x=>x.id===id);if(!u||st.over||!active(u)||u.n<10)return null;const h=Math.floor(u.n/2),k=Math.round(u.n0*h/u.n),ids=st.U.filter(x=>x.side===u.side).map(x=>x.id%100);
 const v={...u,id:u.side*100+Math.max(...ids)+1,n:h,n0:Math.max(h,k),ldr:null,pris:[],q:u.q/(u.ldr?1.15:1),tgt:null,ord:null,hold:false,chT:0,brT:0,hpf:0,cap:0,x:Math.max(20,Math.min(W-20,u.x+Math.sin(u.fa)*40)),y:Math.max(20,Math.min(H-20,u.y-Math.cos(u.fa)*40)),st:'idle',spl:1};
 u.n-=h;u.n0-=v.n0;u.x=Math.max(20,Math.min(W-20,u.x-Math.sin(u.fa)*30));u.y=Math.max(20,Math.min(H-20,u.y+Math.cos(u.fa)*30));st.U.push(v);st.ev.push({k:'split',id:u.id,nid:v.id,x:v.x,y:v.y,t:st.t});return v}
/* 12/21 持ち込み（企画_リアルタイム戦闘 §77-79・165、企画_体重と食糧 §42、企画_戦闘 §26）：酒＝全部隊 士気上限+20%・士気+20・その戦い攻め×1.1／盾（ヒロイン・オークとトロルだけ）＝受ける被害−60% 8秒／囮＝置いた所へ近くの敵1部隊を引き付ける */
function drink(st){if(st.over||!(st.drink>0)||st.drunk)return false;st.drink--;st.drunk=1;for(const u of st.U)if(u.side===0&&alive(u)){u.mor0*=1.2;u.mor=Math.min(u.mor0,Math.max(0,u.mor)+20);if(u.st==='rout'){u.st='idle';u.ral=1;u.tgt=null}}st.ev.push({k:'drink',t:st.t});return true}
function shieldOk(u){return u&&u.side===0&&active(u)&&(u.k==='orc'||u.k==='trl')}
function shieldUse(st,id){const u=st.U.find(x=>x.id===id);if(st.over||!(st.shield>0)||!shieldOk(u))return false;st.shield--;u.shT=8;st.ev.push({k:'shield',f:u.id,t:st.t});return true}
function decoy(st,x,y){if(st.over||!(st.decoy>0))return null;let b=null,bd=420;for(const e of st.U)if(e.side===1&&active(e)){const d=Math.hypot(e.x-x,e.y-y);if(d<bd){bd=d;b=e}}if(!b)return null;st.decoy--;order(st,b.id,{x,y});b.lureT=6;st.ev.push({k:'decoy',f:b.id,x,y,t:st.t});return b}
/* 12/21 部隊戦のヒロイン奥義（ユーザー「部隊員とヒロインを出す・戦闘中にスキルも」）：将のいる部隊はゲージが溜まる（交戦中 毎秒6、それ以外2.5 ≒ 交戦17秒）。満タンで狙っている敵（無ければ300以内の一番近い敵）に奥義＝最初の頭数の12%（最低3）を倒し士気−22、自分の部隊は士気＋10。st.autoSk が偽なら満タンで待つ（プレイヤーが押す） */
function ldrGauge(st,u,dt){const L=u.ldr;if(!L||L.st!=='ok'||!active(u))return;const eng=u.tgt!=null&&st.U.some(e=>e.id===u.tgt&&active(e)&&dist(u,e)-rad(u)-rad(e)<(KIND[u.k].rng||8)+6);L.g=Math.min(100,(L.g||0)+dt*(eng?11:5));/* 12/21 사용자「부대전에도 스킬을」: 싸우는 중 약 9초, 이동 중 20초 */if(L.g>=100&&(st.autoSk!==false||u.side===1))ldrSkill(st,u.id)}
function ldrSkill(st,id){const u=st.U.find(x=>x.id===id);if(!u||!u.ldr||u.ldr.st!=='ok'||!active(u)||(u.ldr.g||0)<100||st.over)return false;let t=u.tgt!=null&&st.U.find(e=>e.id===u.tgt&&active(e));if(!t){let bd=300;for(const e of st.U)if(e.side!==u.side&&active(e)){const d=dist(u,e);if(d<bd){bd=d;t=e}}}if(!t)return false;
 const E=SKEF[u.ldr.id];if(E&&E.k==='heal'){if(!st.U.some(o=>o.side===u.side&&active(o)&&dist(o,u)<260&&o.n<o.n0*.9))return false;/* 다친 아군이 없으면 아껴 둔다 */let tot=0;for(const o of st.U)if(o.side===u.side&&active(o)&&dist(o,u)<260){const h=Math.min(o.n0-o.n,Math.max(1,Math.round(o.n0*(E.all||.1)*.6)));o.n+=h;tot+=h;o.mor=Math.min(o.mor0,o.mor+12)}u.ldr.g=0;st.ev.push({k:'skill',f:u.id,to:u.id,n:tot,heal:1,x:u.x,y:u.y,t:st.t});return true}/* 12/21 회복 장수: 주변 아군 부대 병력·사기 회복 */
 if(E&&(E.k==='rain'||E.k==='flash')){for(const o of st.U)if(o.side!==u.side&&active(o)&&o!==t&&dist(o,t)<180){o.n-=Math.min(o.n,Math.max(1,Math.round(o.n0*.05)));o.mor-=E.k==='flash'?18:8}}
 const k=Math.min(t.n,Math.max(3,Math.round(t.n0*.12)));t.n-=k;t.mor-=22;u.mor=Math.min(u.mor0,u.mor+10);u.ldr.g=0;st.ev.push({k:'skill',f:u.id,to:t.id,n:k,x:t.x,y:t.y,t:st.t});return true}
function feed(st,id){const u=st.U.find(x=>x.id===id);if(!u||st.over||u.side!==0||!alive(u)||!(st.feed>0))return false;st.feed--;u.fedT=12;u.mor=Math.min(u.mor0,Math.max(0,u.mor)+40);/* 12/18 確：먹으면 버프(12초 공격 ×1.3)＋병력 회복(처음 수의 15%) */u.healN=Math.min(u.n0-u.n,Math.round(u.n0*.15));u.n+=u.healN;if(u.st==='rout'){u.st='idle';u.ral=1;u.tgt=null}return true}
/* ── 別働隊戦＝名のある者どうしの戦闘（N対M・片側 最大10）── 12/17 ユーザー「もう少しリアルな感じの戦闘」「1対5・5対5・2:5・3:2 もある」「とりあえず10人まで」
   部隊戦と同じ戦場の上で、ヒロイン・特殊個体が自分で動いて自動で戦う（総力戦型。一騎打ち案・札を並べる案は不採用）。
   押すのは 引いて動かす／相手に向ける／奥義／非常食。大技は地面に赤い範囲で予告（円・扇・直線）→ 引いて避ける、または溜めの間に奥義を当てて断つ。
   型の3すくみ（力 > 速 > 魔 > 力：×1.5／×0.7）、近接は背中から ×1.3。体力が減ると 装備破損 → 服が破れる → 倒れる（裸）。数は全部 案 */
const DBEAT={str:'agi',agi:'mag',mag:'str'},dMult=(a,b)=>DBEAT[a]===b?1.5:DBEAT[b]===a?.7:1,SKMAX=10;
function sqStage(f){if(f.mon||f.nostage)return 0;if(f.down)return 3;return Math.max(f.st0||0,gear(f.hp/f.hp0))}
const dRnd=st=>(st.seed=st.seed*16807%2147483647)/2147483647,clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
/* 12/21 스킬 효과(사용자「간호사는 회복, CG 에 맞춰 스킬을 짜」, 개발 UL1 장면 기준). 표에 없는 히로인은 형(힘·속·마)대로 공격.
   heal=아군 회복(all 전원·one 가장 다친 한 명), holy=공격+아군 회복, rain=넓은 범위 공격, flash=범위 기절, stun 풀기 cl */
const SKEF={nurse:{k:'heal',all:.3},doctor:{k:'heal',one:.6,all:.1},medic:{k:'heal',all:.2,cl:1},healer_f:{k:'heal',all:.12},priest:{k:'heal',all:.22,cl:1},
 saint:{k:'holy',all:.12},miko2:{k:'rain'},archer_f:{k:'rain'},mecha_o:{k:'rain'},lamp:{k:'flash'},reporter:{k:'flash'},streamer:{k:'flash'}};
/* 12/21 합동 스킬·클래스 조합: 표는 sd/skills.js (브라우저는 전역 SKL, node 는 require) */
function SKLget(){if(typeof SKL!=='undefined')return SKL;try{return typeof require==='function'?require('./sd/skills.js'):null}catch(e){return null}}
function skJointTry(st,u){const K=SKLget();if(!K||!st.joint||!st.joint.length||u.side||u.mon)return false;
 for(const k of st.joint){const j=K.JOINT.find(x=>x.k===k);if(!j||!j.m.includes(u.hid))continue;const P=j.m.map(h=>st.U.find(x=>!x.side&&x.hid===h));if(P.some(p=>!p||p.down)||(st.jUsed||(st.jUsed={}))[k]||!P.some(p=>p.hp/p.hp0<.35))continue;/* 12/21 사용자「합동은 한 번만」「한쪽이 위험할 때」: 짝 중 한 명 체력 35% 밑이면 게이지 상관없이, 한 전투 한 번 */st.jUsed[k]=1;
  const t=st.U.find(x=>x.id===u.tgt&&!x.down&&x.side)||skNear(st,u);if(!t)return false;P.forEach(p=>{p.tgt=t.id;p.ord=null;p.stun=0});
  st.ev.push({k:'joint',f:P[0].id,f2:P[1].id,j:j.k,nm:j.nm,to:t.id,t:st.t});st.pause=Math.max(st.pause,.6);const atk=(P[0].atk+P[1].atk)/2,al=st.U.filter(e=>!e.side&&!e.down);
  for(const part of j.ef.split(';')){const [e,a,b]=part.split(':');
   if(e==='hit'){skCut(st,t,u);skHit(st,u,t,atk*+a,{skill:1});st.fx.push({k:'slash',x:t.x,y:t.y,a:u.fa,t:st.t,side:0,big:1,f:u.id})}
   else if(e==='aoe'){const R=+b||120;st.fx.push({k:'boom',x:t.x,y:t.y,r:R,t:st.t,side:0,f:u.id});for(const x of st.U)if(x.side&&!x.down&&dist(x,t)<=R+x.r){skCut(st,x,u);skHit(st,u,x,atk*+a,{skill:1,aoe:1});if(st.over)break}}
   else if(e==='heal'){const H=(x,f)=>{const v=Math.min(x.hp0-x.hp,Math.round(x.hp0*f*(st.healM||1)));if(v>0){x.hp+=v;st.fx.push({k:'num',x:x.x,y:x.y-x.r,v,t:st.t,side:0,heal:1,big:1})}};if(a==='one'){const lo=al.slice().sort((p,q)=>p.hp/p.hp0-q.hp/q.hp0)[0];if(lo)H(lo,+b)}else al.forEach(x=>H(x,+b))}
   else if(e==='cl')al.forEach(x=>x.stun=0);
   else if(e==='stun'||e==='slow'){for(const x of st.U)if(x.side&&!x.down&&dist(x,t)<=140)x.stun=Math.max(x.stun,(+a||1)*(e==='slow'?.4:1)*(x.boss?.6:1))}
   else if(e==='buf')al.forEach(x=>{x.atk=Math.round(x.atk*Math.min(1.15,+a||1))});
   if(st.over)break}
  return true}
 return false}
/* 12/21 스킬1·스킬2(skills.js SK): 쿨이 돌면 알아서 씀. 효과 코드는 skills.js 머리말과 같다. 상태는 u.bf={atk,grd,mk:[배율,끝시각]}, 지속 피해 u.dot, 느림 u.slowT */
const SKCD=[0,8,14];
function bfv(st,u,k){const b=u.bf&&u.bf[k];return b&&b[1]>st.t?b[0]:1}
function skEfOk(st,u,t,ef){const al=st.U.filter(e=>e.side===u.side&&!e.down);if(/^heal:one/.test(ef))return al.some(e=>e.hp/e.hp0<.7);if(/^heal/.test(ef))return al.filter(e=>e.hp/e.hp0<.85).length>=Math.min(2,al.length);if(/^(hit|aoe|stun|mark|slow|dash|pet)/.test(ef))return t&&dist(u,t)<=u.r+t.r+Math.max(u.rng,40)+30;return t&&dist(u,t)<260}
function skEf(st,u,t,ef,atk){const al=st.U.filter(e=>e.side===u.side&&!e.down),foe=st.U.filter(e=>e.side!==u.side&&!e.down);
 for(const part of ef.split(';')){const [e,a,b]=part.split(':');
  if(e==='hit'&&t){skHit(st,u,t,atk*+a,{skill:1})}
  else if(e==='aoe'&&t){const R=+b||100;st.fx.push({k:'boom',x:t.x,y:t.y,r:R,t:st.t,side:u.side,f:u.id,sk:1});for(const x of foe)if(dist(x,t)<=R+x.r){skHit(st,u,x,atk*+a,{skill:1,aoe:1});if(st.over)return}}
  else if(e==='heal'){const H=(x,f)=>{st.healT=st.t;if(st.lk&&st.lk.wall&&x.cls==='guard'&&bfv(st,x,'grd')<1){f*=1.5;skLink(st,u,'wall')}const v=Math.min(x.hp0-x.hp,Math.round(x.hp0*f*(st.healM||1)));if(v>0){x.hp+=v;st.fx.push({k:'num',x:x.x,y:x.y-x.r,v,t:st.t,side:x.side,heal:1});const ns=sqStage(x);if(ns<x.stage&&!x.st0)x.stage=ns}};if(a==='one'){const lo=al.slice().sort((p,q)=>p.hp/p.hp0-q.hp/q.hp0)[0];if(lo)H(lo,+b)}else al.forEach(x=>H(x,+b))}
  else if(e==='buf'){al.forEach(x=>{x.bf=x.bf||{};x.bf.atk=[+a,st.t+(+b||5)]})}
  else if(e==='grd'){const who=/heal|support|mage/.test(u.cls||'')?al:[u];who.forEach(x=>{x.bf=x.bf||{};x.bf.grd=[+a,st.t+(+b||4)]})}
  else if(e==='taunt'){for(const x of foe)if(dist(x,u)<280&&!x.boss){x.tgt=u.id;x.ord=null}u.bf=u.bf||{};u.bf.grd=[Math.min(bfv(st,u,'grd'),.75),st.t+(+a||3)]}
  else if(e==='stun'){const tg=t&&/support/.test(u.cls||'')?foe.filter(x=>dist(x,t)<=90):t?[t]:[];const ex=st.lk&&st.lk.mix&&u.cls==='support'?2:0;if(ex)skLink(st,u,'mix');tg.forEach(x=>{x.stun=Math.max(x.stun,((+a||1)+ex*.5)*(x.boss?.5:1));skCut(st,x,u)})}
  else if(e==='mark'&&t){t.bf=t.bf||{};t.bf.mk=[+a,st.t+(+b||4)+(st.lk&&st.lk.mix&&u.cls==='support'?2:0)]}
  else if(e==='slow'&&t){foe.filter(x=>dist(x,t)<=90).forEach(x=>x.slowT=st.t+(+a||3))}
  else if(e==='dot'&&t){t.dot=[atk*.25,st.t+(+a||3),u.id];t.dotA=0}
  else if(e==='dash'&&t){const ba=t.fa+Math.PI,d=u.r+t.r+4;u.x=clampN(t.x+Math.cos(ba)*d,20,W-20);u.y=clampN(t.y+Math.sin(ba)*d,20,H-20);u.fa=Math.atan2(t.y-u.y,t.x-u.x)}
  else if(e==='pet'&&t){skHit(st,u,t,atk*1.4,{skill:1});t.stun=Math.max(t.stun,t.boss?.4:.8);st.fx.push({k:'boom',x:t.x,y:t.y,r:60,t:st.t,side:u.side,f:u.id,sk:1})}
  else if(e==='cl')al.forEach(x=>{x.stun=0;x.dot=null});
  if(st.over)return}}
/* 12/21 클래스 조합 연계(skills.js SYN 의 lk). 터지면 ev link(같은 이·같은 연계는 2.5초에 한 번 표시) */
const MEL_=['sword','fist','guard','crush','rogue','tamer'],RAN_=['gun','mage','heal','support','mecha'];
function skLink(st,a,k){st.lkT=st.lkT||{};const key=a.id+k;if(st.t-(st.lkT[key]==null?-9:st.lkT[key])<2.5)return;st.lkT[key]=st.t;st.ev.push({k:'link',f:a.id,lk:k,t:st.t})}
function skLinkM(st,a,d,o){o=o||{};let f=1;const L=st.lk,c=a.cls;
 if(!a.side&&!a.mon){
  if(L.twin&&c==='sword'){if(d.lsw&&d.lsw.by!==a.id&&st.t-d.lsw.t<1.5){f*=1.35;skLink(st,a,'twin')}d.lsw={by:a.id,t:st.t}}
  if(L.reso&&c==='mage'&&(d.stun>0||d.slowT>st.t)){f*=1.4;skLink(st,a,'reso')}
  if(L.bait&&c==='rogue'){const g=st.U.find(x=>x.id===d.tgt);if(g&&g.cls==='guard'){f*=1.45;skLink(st,a,'bait')}}
  if(L.spot&&c==='gun'&&bfv(st,d,'mk')>1){f*=1.45;skLink(st,a,'spot')}
  if(L.hunt&&(c==='crush'||c==='tamer')&&d.stun>0){f*=1.35;skLink(st,a,'hunt')}
  const gT=()=>{const g=st.U.find(x=>x.id===d.tgt);return g&&g.cls};const co=cs=>st.U.some(x=>x!==a&&!x.side&&!x.down&&cs.includes(x.cls)&&x.tgt===d.id);
  if(L.shield&&c==='sword'&&gT()==='guard'){f*=1.3;skLink(st,a,'shield')}
  if(L.brawl&&c==='fist'){if(d.lfi&&d.lfi.by!==a.id&&st.t-d.lfi.t<1.5){f*=1.3;skLink(st,a,'brawl')}d.lfi={by:a.id,t:st.t}}
  if(L.amp&&c==='mage'&&o.skill){f*=1.3;skLink(st,a,'amp')}
  if(L.cross&&c==='gun'&&co(['gun'])){f*=1.25;skLink(st,a,'cross')}
  if(L.shade&&c==='rogue'&&(d.stun>0||d.slowT>st.t)){f*=1.5;skLink(st,a,'shade')}
  if(L.exec&&c==='rogue'&&d.hp/d.hp0<=.3){f*=1.6;skLink(st,a,'exec')}
  if(L.breach&&c==='crush'&&d.hp/d.hp0>=.7){f*=1.35;skLink(st,a,'breach')}
  if(L.quake&&c==='crush'&&o.aoe){f*=1.3;skLink(st,a,'quake')}
  if(L.fire&&(c==='mecha'||c==='gun')&&co([c==='gun'?'mecha':'gun'])){f*=1.25;skLink(st,a,'fire')}
  if(L.chant&&c==='mage'&&st.healT&&st.t-st.healT<3){f*=1.25;skLink(st,a,'chant')}
  if(L.counter&&c==='fist'&&a.hitAt&&st.t-a.hitAt<1.5){f*=1.3;skLink(st,a,'counter')}
  if(L.pack&&c==='rogue'&&d.tmT&&st.t-d.tmT<3){f*=1.35;skLink(st,a,'pack')}
  if(L.turret&&c==='mecha'&&st.U.some(x=>!x.side&&!x.down&&x.cls==='guard'&&Math.hypot(x.x-a.x,x.y-a.y)<200)){f*=1.25;skLink(st,a,'turret')}
  if(L.wing&&c==='mecha'&&st.U.some(x=>x!==a&&!x.side&&!x.down&&x.cls==='mecha'&&x.tgt===d.id)){f*=1.25;skLink(st,a,'wing')}}
 if(!d.side&&!d.mon){if(L.herd&&d.cls==='tamer'&&st.U.some(x=>!x.side&&!x.down&&x.cls==='guard'&&Math.hypot(x.x-d.x,x.y-d.y)<170)){f*=.75;skLink(st,d,'herd')}if(L.hold&&d.cls==='sword'&&d.hp/d.hp0<=.5){f*=.8;skLink(st,d,'hold')}}
 if(L.front&&!d.side&&RAN_.includes(d.cls)&&st.U.some(x=>!x.side&&!x.down&&MEL_.includes(x.cls)&&x.tgt!=null))f*=.8;
 return f}
function skSkill(st,u,t,dt){if(!u.sk||u.side||u.mon)return false;u.s1=(u.s1==null?3+u.id*.7:u.s1)-dt;u.s2=(u.s2==null?7+u.id*.9:u.s2)-dt;
 for(const n of [2,1]){const S=u.sk[n];if(!S||u['s'+n]>0)continue;if(!skEfOk(st,u,t,S[1])){u['s'+n]=.6;continue}
  u['s'+n]=SKCD[n];if(st.lk&&st.lk.ward&&/^heal/.test(S[1])){let hit=0;st.U.forEach(x=>{if(x!==u&&!x.side&&!x.down&&x.cls==='heal'){x.s1=(x.s1||0)-2;x.s2=(x.s2||0)-2;hit=1}});if(hit)skLink(st,u,'ward')}st.ev.push({k:'sk',f:u.id,n,nm:S[0],ef:S[1],to:t?t.id:null,t:st.t});skEf(st,u,t,S[1],u.atk);return true}
 return false}
function skMake(own,foe,opt){W=1000;H=600;opt=opt||{};let n=0;
 const mk=(o,side,i,N)=>{const mag=o.ty==='mag'&&!o.boss,hp0=o.hp0||800,r=o.boss?56:o.mon?30:23,x=o.boss?700:side?(o.rng>300?880:mag?770:680):(o.rng>300?120:mag?230:320),y=o.boss?H/2:H*(i+1)/(N+1);
  const u={id:n++,side,hid:o.id,nm:o.nm,mon:o.mon||0,boss:o.boss||0,nostage:o.nostage||0,k:o.k,ty:o.ty||'str',hp0,hp:Math.max(1,Math.round(hp0*(o.hpf==null?1:o.hpf))),atk:o.atk||50,iv:o.iv||1.2,cd:.4+(i*.23)%1,
   spd:o.boss?32:o.mon?50:o.ty==='agi'?96:mag?54:64,rng:o.rng||(mag?190:o.boss?12:7)/*12/21 저격수 등은 o.rng 로 따로(사용자 「저격수는 사거리가 길어야」)*/,r,x,y,fa:side?PI:0,tgt:null,ord:null,holdT:0,g:0,gw:0,st0:o.st0||0,ef:o.boss||o.mon?null:SKEF[o.id]||null,down:false,stun:0,grd:0,hitT:0,cast:null,pt:o.boss?2.4:0,pi:0,mv:0};
  u.stage=sqStage(u);return u};
 const A=own.slice(0,SKMAX),B=foe.slice(0,SKMAX);
 const UU=[...A.map((o,i)=>mk(o,0,i,A.length)),...B.map((o,i)=>mk(o,1,i,B.length))],K=SKLget(),ids=A.map(o=>o.id);let syn=[],healM=1;
 /* 12/21 클래스 조합: 편성에 맞으면 시작부터 효과(skills.js SYN) */
 if(K)for(const u of UU){if(u.side||u.mon)continue;const s=K.SK[u.hid];if(s){u.sk=[null,s[1],s[2]];u.cls=s[0]}}
 if(K&&K.WEAK)for(const u of UU){const w=!u.side&&K.WEAK[u.hid];if(w){u.atk=Math.round(u.atk*w);u.hp0=Math.round(u.hp0*w);u.hp=Math.min(u.hp,u.hp0)}}/* 소모품 히로인은 약하게 */
 UU.forEach(u=>u.atkB=u.atk);
 if(K&&!opt.nosyn){syn=K.syn(ids);for(const s of syn){if(s.heal)healM*=s.heal;for(const u of UU){if(u.side||u.mon)continue;const c=K.SK[u.hid]&&K.SK[u.hid][0];if(!(s.to.includes('*')||s.to.includes(c)||(s.to.includes('@ranged')&&K.RANGED.includes(c))||(s.to.includes('@same')&&(s.same||[]).includes(c))))continue;if(s.ef.atk)u.atk=Math.round(u.atk*s.ef.atk);if(s.ef.grd)u.grdM=(u.grdM||1)*s.ef.grd;if(s.ef.hp){const f=u.hp/u.hp0;u.hp0=Math.round(u.hp0*s.ef.hp);u.hp=Math.max(1,Math.round(u.hp0*f))}}}}
 let fac=[];/* 12/21 소속 덱 단계(skills.js FAC2): 덱 전체에 걸림 */
 if(K&&K.facStage&&!opt.nosyn){fac=K.facStage(ids);for(const f of fac){const E={},mul=(k,v)=>{E[k]=(E[k]||1)*v};for(const k in f.st)for(let i=0;i<f.stage;i++)mul(k,f.st[k]);if(f.full)for(const k in f.full)if(k!=='revive')mul(k,f.full[k]);
  if(E.heal)healM*=E.heal;for(const u of UU){if(u.side||u.mon)continue;if(E.atk)u.atk=Math.round(u.atk*E.atk);if(E.grd)u.grdM=(u.grdM||1)*E.grd;if(E.hp){const q=u.hp/u.hp0;u.hp0=Math.round(u.hp0*E.hp);u.hp=Math.max(1,Math.round(u.hp0*q))}if(E.gauge)u.gM=(u.gM||1)*E.gauge;if(E.first)u.first=(u.first||1)*E.first}}}
 const facRev=(fac.find(f=>f.full&&f.full.revive)||{}).full;
 UU.forEach(u=>{if(u.side)return;u.atk=Math.min(u.atk,Math.round(u.atkB*1.3));if(u.grdM)u.grdM=Math.max(u.grdM,.8)});/* 12/21 조합 상한: 공격 x1.3, 받는 피해 x0.8 (기획 확정) */
 const lk={};syn.forEach(s=>{if(s.lk)lk[s.k]=1});
 return{fac:fac.map(f=>({k:f.k,nm:f.nm,n:f.n,max:f.max,stage:f.stage,flag:f.flag,full:!!f.full})),facRev:facRev?facRev.revive:0,lk,syn:syn.map(s=>s.k),healM,joint:K?K.joints(ids).map(j=>j.k):[],t:0,U:UU,tele:[],fx:[],ev:[],over:null,pause:0,auto:opt.auto!==false,feed:opt.feed==null?1:opt.feed,seed:opt.seed||7,W,H}}
/* 12/21 전투 결과(기획 세션 몸 엔진으로 넘김): 누가 쓰러졌고, 무엇에 몇 번 맞았나. 상처·사망 판정은 몸 엔진 */
function skResult(st){const T=st.t;return st.U.filter(u=>!u.side&&u.hid).map(u=>({id:u.hid,down:!!u.down,downT:u.downT!=null?+u.downT.toFixed(1):null,lyingFor:u.down&&u.downT!=null?+(T-u.downT).toFixed(1):0,hp:Math.max(0,Math.round(u.hp)),hp0:u.hp0,dmg:u.hd||0,hits:u.hl||{},last:u.lastBlow||null,revived:!!u.revived,stage:u.stage||0}))}
function skNear(st,u){let b=null,bd=1e9;for(const e of st.U){if(e.side===u.side||e.down)continue;const d=dist(u,e)-e.r;if(d<bd){bd=d;b=e}}return b}
function skHit(st,a,d,base,o){o=o||{};if(d.down)return 0;let m=dMult(a.ty,d.ty)*(d.grdM||1)*bfv(st,a,'atk')*bfv(st,d,'grd')*bfv(st,d,'mk');if(st.lk&&!o.dot&&!o.cov)m*=skLinkM(st,a,d,o);if(a.first&&!a.firstUsed&&!o.dot){m*=a.first;a.firstUsed=1}if(!o.aoe&&a.rng<50&&Math.abs(adiff(Math.atan2(a.y-d.y,a.x-d.x),d.fa))>2.2)m*=1.3;if(d.grd>0)m*=.5;
 const v=Math.max(1,Math.round(base*m*(.9+.2*dRnd(st))));d.hp-=v;d.hitAt=st.t;if(!d.side&&d.hid){const by=a.boss?'boss':a.mon?'mob':a.hid||a.nm,kd=o.tele?'ult':o.dot?'dot':o.skill?(o.aoe?'skill_aoe':'skill'):'atk',key=by+':'+kd;d.hl=d.hl||{};d.hl[key]=(d.hl[key]||0)+1;d.hd=(d.hd||0)+v;d.lastBlow={by,kd,v,t:st.t}}if(a.cls==='tamer')d.tmT=st.t;if(st.lk&&st.lk.iron&&a.cls==='fist'&&!a.side&&!a.down){a.hp=Math.min(a.hp0,a.hp+Math.round(v*.1));skLink(st,a,'iron')}d.hitT=.14;if(!o.skill&&!o.tele)a.g=Math.min(100,a.g+18*(a.gM||1));d.g=Math.min(100,d.g+8);
 st.fx.push({k:'num',x:d.x,y:d.y-d.r,v,t:st.t,side:d.side,big:o.skill||o.tele?1:0,eff:m>1.2?1:m<.8?-1:0});
 if(d.hp<=0&&!d.side&&st.facRev&&!st.facRevU){st.facRevU=1;d.hp=Math.round(d.hp0*st.facRev);d.revived=1;st.ev.push({k:'rev',f:d.id,t:st.t})}
 if(d.hp<=0){d.hp=0;d.down=true;if(!d.side)d.downT=st.t;d.g=0;d.cast=null;d.stage=sqStage(d);st.tele=st.tele.filter(t=>t.by!==d.id);st.ev.push({k:d.side?'capt':'down',f:d.id,t:st.t});if(!d.side||d.boss)st.pause=Math.max(st.pause,.5);
  const s0=st.U.some(u=>u.side===0&&!u.down),s1=st.U.some(u=>u.side===1&&!u.down);if(!s0||!s1)st.over={win:s0?0:1}}
 else{const ns=sqStage(d);if(ns>d.stage){d.stage=ns;st.ev.push({k:'brk',f:d.id,stage:ns,t:st.t});if(!d.side||d.boss)st.pause=Math.max(st.pause,.35)}}
 return v}
/* 断つ：溜めている相手に奥義を当てると、予告が消えて少し止まる */
function skCut(st,u,by){if(!u.cast)return false;u.cast=null;st.tele=st.tele.filter(t=>t.by!==u.id);u.stun=Math.max(u.stun,u.boss?1.6:1.2);if(u.boss)u.pt=3.4;else u.g=40;st.ev.push({k:'cut',f:u.id,by:by.id,t:st.t});return true}
/* 奥義：力＝一閃（単体 ×3・押し飛ばす）／速＝背後へ回って乱舞（×2.3＋背中）／魔＝爆裂（円の中 全員）／特殊個体＝咆哮（周りの狙いを引き受ける・4秒 被害半分） */
function skUlt(st,id,tid){const u=st.U.find(x=>x.id===id);if(!u||st.over||u.down||u.stun>0||u.g<100)return false;
 let t=tid!=null?st.U.find(x=>x.id===tid):null;if(!t||t.down||t.side===u.side)t=st.U.find(x=>x.id===u.tgt&&!x.down&&x.side!==u.side)||skNear(st,u);if(!t)return false;
 u.g=0;u.gw=0;u.tgt=t.id;u.ord=null;u.holdT=0;st.ev.push({k:'ult',f:u.id,t:st.t});
 const adj=back=>{const a=back?t.fa+PI:Math.atan2(u.y-t.y,u.x-t.x),d=u.r+t.r+4;u.x=clampN(t.x+Math.cos(a)*d,20,W-20);u.y=clampN(t.y+Math.sin(a)*d,20,H-20);u.fa=Math.atan2(t.y-u.y,t.x-u.x)};
 if(u.ef){const E=u.ef,al=st.U.filter(e=>e.side===u.side&&!e.down),heal=(e,f)=>{const v=Math.min(e.hp0-e.hp,Math.round(e.hp0*f*(st.healM||1)));if(v>0){e.hp+=v;st.fx.push({k:'num',x:e.x,y:e.y-e.r,v,t:st.t,side:e.side,heal:1,big:1})}if(E.cl)e.stun=0;const ns=sqStage(e);if(ns<e.stage&&!e.st0)e.stage=ns};
  if(E.k==='heal'){if(E.one){const lo=al.slice().sort((a,b)=>a.hp/a.hp0-b.hp/b.hp0)[0];if(lo)heal(lo,E.one)}if(E.all)al.forEach(e=>heal(e,E.all));st.fx.push({k:'boom',x:u.x,y:u.y,r:120,t:st.t,side:u.side,f:u.id,heal:1});return true}
  if(E.k==='holy'){al.forEach(e=>heal(e,E.all))}
  if(E.k==='rain'||E.k==='flash'){const R=E.k==='rain'?160:150;st.fx.push({k:'boom',x:t.x,y:t.y,r:R,t:st.t,side:u.side,f:u.id});for(const e of st.U)if(e.side!==u.side&&!e.down&&dist(e,t)<=R+e.r){if(E.k==='flash'){e.stun=Math.max(e.stun,e.boss?1:1.6);skCut(st,e,u)}skHit(st,u,e,u.atk*(E.k==='rain'?1.6:1.1),{skill:1,aoe:1});if(st.over)break}return true}}
 if(u.mon){u.grd=4;st.U.forEach(e=>{if(e.side!==u.side&&!e.down&&dist(e,u)<300)e.tgt=u.id});st.fx.push({k:'boom',x:u.x,y:u.y,r:130,t:st.t,side:u.side});adj(false);skCut(st,t,u);skHit(st,u,t,u.atk*1.8,{skill:1})}
 else if(u.ty==='mag'){const R=95;st.fx.push({k:'bolt',x1:u.x,y1:u.y,x2:t.x,y2:t.y,t:st.t,side:u.side,big:1,f:u.id},{k:'boom',x:t.x,y:t.y,r:R,t:st.t,side:u.side,f:u.id});for(const e of st.U)if(e.side!==u.side&&!e.down&&dist(e,t)<=R+e.r){skCut(st,e,u);skHit(st,u,e,u.atk*(e===t?2.2:1.7),{skill:1,aoe:1});if(st.over)break}}
 else if(u.ty==='agi'){adj(true);st.fx.push({k:'slash',x:t.x,y:t.y,a:u.fa,t:st.t,side:u.side,big:1,f:u.id});skCut(st,t,u);skHit(st,u,t,u.atk*2.3,{skill:1})}
 else{adj(false);st.fx.push({k:'slash',x:t.x,y:t.y,a:u.fa,t:st.t,side:u.side,big:1,f:u.id});skCut(st,t,u);skHit(st,u,t,u.atk*3,{skill:1});if(!t.boss&&!t.down){const a=Math.atan2(t.y-u.y,t.x-u.x);t.x=clampN(t.x+Math.cos(a)*34,20,W-20);t.y=clampN(t.y+Math.sin(a)*34,20,H-20);t.stun=Math.max(t.stun,.6)}}
 return true}
function skFeed(st){const m=st.U.find(u=>u.side===0&&u.mon&&!u.down);if(st.over||!m||!(st.feed>0))return false;st.feed--;const v=Math.round(m.hp0*.35);m.hp=Math.min(m.hp0,m.hp+v);m.g=100;st.fx.push({k:'num',x:m.x,y:m.y-m.r,v:'+'+v,t:st.t,side:0,heal:1});st.ev.push({k:'feed',f:m.id,v,t:st.t});return true}
function skOrder(st,id,o){const u=st.U.find(x=>x.id===id);if(!u||u.down||u.side!==0)return;if(o.t!=null){const t=st.U.find(x=>x.id===o.t);if(t&&!t.down&&t.side===1){u.ord={t:t.id};u.tgt=t.id;u.holdT=0}}else u.ord={x:clampN(o.x,20,W-20),y:clampN(o.y,20,H-20)}}
/* 予告の中にいるか（円・扇・直線） */
const skIn=(t,e)=>{const dx=e.x-t.x,dy=e.y-t.y;if(t.k==='circ')return Math.hypot(dx,dy)<=t.r+e.r*.4;if(t.k==='cone')return Math.hypot(dx,dy)<=t.r+e.r*.4&&Math.abs(adiff(Math.atan2(dy,dx),t.a))<=t.w;const f=dx*Math.cos(t.a)+dy*Math.sin(t.a),s=-dx*Math.sin(t.a)+dy*Math.cos(t.a);return f>=-10&&f<=t.len&&Math.abs(s)<=t.w+e.r*.4};
/* 貴族（1人で大勢を相手にする相手）の大技：円（体力半分から3つ同時）→ 扇 → 直線の突進 を順に */
function skBoss(st,b){const F=st.U.filter(e=>e.side!==b.side&&!e.down);if(!F.length)return;const rage=b.hp<b.hp0*.5,pick=()=>F[Math.floor(dRnd(st)*F.length)],T=o=>st.tele.push({by:b.id,side:b.side,t:0,...o}),k=b.pi++%3,t0=st.U.find(x=>x.id===b.tgt&&!x.down)||pick();
 if(k===0){const n=rage?Math.min(3,F.length):1,used=[];for(let i=0;i<n;i++){let p=pick(),c=0;while(used.includes(p)&&c++<8)p=pick();used.push(p);T({k:'circ',x:p.x,y:p.y,r:105,dur:1.5,mul:2.6})}b.cast={dur:1.5}}
 else if(k===1){const a=Math.atan2(t0.y-b.y,t0.x-b.x);b.fa=a;T({k:'cone',x:b.x,y:b.y,a,w:rage?1:.75,r:250,dur:1.3,mul:2.3});b.cast={dur:1.3}}
 else{let far=F[0];F.forEach(e=>{if(dist(e,b)>dist(far,b))far=e});const a=Math.atan2(far.y-b.y,far.x-b.x);b.fa=a;T({k:'line',x:b.x,y:b.y,a,len:560,w:62,dur:1.5,mul:2.8});b.cast={dur:1.5,dash:1}}
 st.ev.push({k:'warn',f:b.id,t:st.t})}
function skStep(st,dt){W=1000;H=600;if(st.over)return;st.t+=dt;st.fx=st.fx.filter(f=>st.t-f.t<.9);if(st.pause>0){st.pause-=dt;return}
 const U=st.U;for(const t of st.tele)t.t+=dt;
 const done=st.tele.filter(t=>t.t>=t.dur);st.tele=st.tele.filter(t=>t.t<t.dur);
 for(const t of done){const by=U.find(x=>x.id===t.by);if(!by||by.down)continue;st.fx.push({k:'land',tk:t.k,x:t.x,y:t.y,r:t.r,a:t.a,len:t.len,w:t.w,t:st.t,side:t.side});
  for(const e of U)if(e.side!==t.side&&!e.down&&skIn(t,e)){skHit(st,by,e,by.atk*t.mul,{tele:1,aoe:1});if(st.over)return}
  if(by.cast&&by.cast.dash){let L=t.len*.62;const ca=Math.cos(t.a),sa=Math.sin(t.a);by.x=clampN(by.x+ca*L,70,W-70);by.y=clampN(by.y+sa*L,70,H-70)}
  if(!st.tele.some(x=>x.by===by.id))by.cast=null}
 if(st.joint&&st.joint.length)for(const u of U){if(!u.side&&!u.down&&skJointTry(st,u)){if(st.over)return;break}}
 for(const u of U){if(u.down)continue;if(u.dot&&u.dot[1]>st.t){u.dotA+=dt;if(u.dotA>=1){u.dotA-=1;const sr=U.find(x=>x.id===u.dot[2])||u;skHit(st,sr,u,u.dot[0],{aoe:1,dot:1});if(st.over)return;if(u.down)continue}}if(u.hitT>0)u.hitT-=dt;if(u.grd>0)u.grd-=dt;u.mv=0;if(u.stun>0){u.stun-=dt;continue}if(u.cast)continue;
  let t=u.tgt!=null?U.find(x=>x.id===u.tgt):null;if(t&&(t.down||t.side===u.side))t=null;
  if(u.ord&&u.ord.t!=null){const o=U.find(x=>x.id===u.ord.t);if(o&&!o.down)t=o;else u.ord=null}
  if(!t)t=skNear(st,u);u.tgt=t?t.id:null;
  const moving=u.ord&&u.ord.x!=null,reach=t?u.r+t.r+u.rng:0;let gx=null,gy=null;
  if(moving){gx=u.ord.x;gy=u.ord.y;if(Math.hypot(gx-u.x,gy-u.y)<6){u.ord=null;u.holdT=1.4;gx=null}}
  else if(u.holdT>0)u.holdT-=dt;
  else if(t&&dist(u,t)>reach){gx=t.x;gy=t.y;if(u.ty==='agi'&&!u.mon&&!u.boss&&t.tgt!==u.id){gx=t.x-Math.cos(t.fa)*(t.r+u.r);gy=t.y-Math.sin(t.fa)*(t.r+u.r)}}
  if(gx!=null){const dx=gx-u.x,dy=gy-u.y,l=Math.hypot(dx,dy)||1,v=Math.min(l,u.spd*(u.slowT>st.t?.5:1)*dt);u.x+=dx/l*v;u.y+=dy/l*v;u.mv=1;if(moving||!t)u.fa=Math.atan2(dy,dx)}
  if(t&&!moving)u.fa=Math.atan2(t.y-u.y,t.x-u.x);
  if(!moving&&skSkill(st,u,t,dt)){if(st.over)return;continue}/* 12/21 스킬1·2 */
  u.cd-=dt;
  if(u.boss){u.pt-=dt;if(u.pt<=0&&t){u.pt=4.4;skBoss(st,u);continue}}
  if(moving||!t)continue;
  const inR=dist(u,t)<=reach+4;
  if(u.side===1&&!u.boss&&u.g>=100&&inR){u.g=0;u.cast={dur:1};st.tele.push({by:u.id,side:1,t:0,k:'circ',x:t.x,y:t.y,r:52,dur:1,mul:2.4});st.ev.push({k:'warn',f:u.id,t:st.t});continue}
  if(u.side===0&&u.g>=100){u.gw+=dt;if(st.auto&&u.gw>3){if(skJointTry(st,u))continue;skUlt(st,u.id);if(st.over)return;continue}}
  if(inR&&u.cd<=0){u.cd=u.iv;st.fx.push(u.rng>50?{k:'bolt',x1:u.x,y1:u.y,x2:t.x,y2:t.y,t:st.t,side:u.side,f:u.id}:{k:'slash',x:u.x+(t.x-u.x)*.7,y:u.y+(t.y-u.y)*.7,a:u.fa,t:st.t,side:u.side,big:u.boss?1:0,f:u.id});skHit(st,u,t,u.atk);if(st.over)return}}
 for(let i=0;i<U.length;i++)for(let j=i+1;j<U.length;j++){const a=U[i],b=U[j];if(a.down||b.down)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.01,m=a.r+b.r-d;if(m>0){const wa=a.boss||a.cast?0:b.boss||b.cast?1:.5,nx=dx/d,ny=dy/d;a.x-=nx*m*wa;a.y-=ny*m*wa;b.x+=nx*m*(1-wa);b.y+=ny*m*(1-wa)}}
 for(const u of U){u.x=clampN(u.x,u.r+4,W-u.r-4);u.y=clampN(u.y,u.r+4,H-u.r-4)}
 if(st.t>200){const f=s=>{const L=U.filter(u=>u.side===s);return L.reduce((a,u)=>a+u.hp,0)/L.reduce((a,u)=>a+u.hp0,0)};st.over={win:f(0)>=f(1)?0:1,time:1}}}
/* 検査用の「うまい手」：予告の外へ引く／溜めている相手に奥義を当てて断つ／特殊個体に非常食 */
function skEsc(t,u){const m=u.r+16;if(t.k==='circ'){const a=Math.atan2(u.y-t.y,u.x-t.x);return{x:t.x+Math.cos(a)*(t.r+m),y:t.y+Math.sin(a)*(t.r+m)}}
 const dx=u.x-t.x,dy=u.y-t.y;if(t.k==='cone'){const d=Math.hypot(dx,dy),df=adiff(Math.atan2(dy,dx),t.a),a=t.a+(df>=0?1:-1)*(t.w+.35+m/Math.max(40,d));return{x:t.x+Math.cos(a)*d,y:t.y+Math.sin(a)*d}}
 const s=-dx*Math.sin(t.a)+dy*Math.cos(t.a),k=(s>=0?1:-1)*(t.w+m)-s;return{x:u.x-Math.sin(t.a)*k,y:u.y+Math.cos(t.a)*k}}
function skAI(st){if(st.over||st.pause>0)return;st.auto=false;const U=st.U;
 for(const u of U){if(u.side||u.down)continue;
  if(!(u.ord&&u.ord.x!=null)){const T=st.tele.find(t=>t.side===1&&skIn(t,u));if(T){const p=skEsc(T,u);skOrder(st,u.id,p)}}
  if(u.g>=100&&u.stun<=0){const c=U.find(e=>e.side===1&&!e.down&&e.cast&&(u.ty!=='mag'||dist(u,e)<420));if(skJointTry(st,u)){}else if(c)skUlt(st,u.id,c.id);else{u.gw+=.05;if(u.gw>1.6&&!(u.ord&&u.ord.x!=null))skUlt(st,u.id)}if(st.over)return}}
 const m=U.find(u=>!u.side&&u.mon&&!u.down);if(m&&st.feed>0&&m.hp/m.hp0<.5)skFeed(st)}
function skRun(st,pol,max){while(!st.over&&st.t<(max||400)){if(pol==='smart')skAI(st);skStep(st,.05)}return st}
function run(st,max){while(!st.over&&st.t<(max||300))step(st,.05);return result(st)}
return{W,H,SKEF,skJointTry,skResult,ldrSkill,DEMO,MAPS,TERR,terrHere,scaleTerr,inShape,gear,feed,drink,shieldOk,shieldUse,decoy,split,sqStage,dMult,SKMAX,skMake,skStep,skUlt,skFeed,skOrder,skIn,skNear,skAI,skRun,CLS,GLY,STRONG,WEAK,KIND,mult,make,step,order,run,result,formation,rad,alive,active,power,dist}});
