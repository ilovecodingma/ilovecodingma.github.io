/* リアルタイム戦闘の計算（企画_リアルタイム戦闘.md）。画面なしでも回る（node の検査・「결과로」）。数は全部 案。
   兵種を足す＝KIND に1行（型 cls を選ぶだけ）。型どうしの相性は STRONG / WEAK だけが持つ。 */
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.RTB=f()})(typeof self!=='undefined'?self:this,function(){
const W=1000,H=600,PACE=.12,PI=Math.PI;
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
 if(side)L.forEach(o=>o.x=W-o.x);return L}
function make(cfg){const own=cfg.own.map(o=>({...o})),foe=cfg.foe.map(o=>({...o}));
 if(own.some(o=>o.x==null))formation(own,cfg.form||'line',0);if(foe.some(o=>o.x==null))formation(foe,cfg.fform||'line',1);
 return{t:0,U:[...own.map((o,i)=>mk(0,i,o)),...foe.map((o,i)=>mk(1,i,o))],terr:cfg.terr||[],over:null,fx:[],ev:[],W,H}}
const terrAt=(st,u,t)=>!KIND[u.k].fly&&st.terr.some(f=>f.t===t&&Math.hypot(u.x-f.x,u.y-f.y)<f.r);
function pick(st,u){let b=null,bs=1e9;const fast=u.cls==='cv'||u.cls==='bs'||u.cls==='fl';
 for(const e of st.U){if(e.side===u.side||!active(e))continue;const m=mult(u.cls,e.cls);let s=dist(u,e)*(m>1?.7:m<1?1.35:1);if(fast&&(e.cls==='rg'||e.cls==='mg'))s*=.6;if(s<bs){bs=s;b=e}}return b}
function order(st,id,o){const u=st.U.find(x=>x.id===id);if(!u||!active(u))return;if(o.hold!=null){u.hold=!!o.hold;return}u.ord=o.t!=null?{t:o.t}:{x:Math.max(20,Math.min(W-20,o.x)),y:Math.max(20,Math.min(H-20,o.y))};u.tgt=o.t!=null?o.t:null;u.hold=false}
/* 確 12/17：部隊が負けると将（ヒロイン）は捕虜になる。捕まえた側の部隊が崩れればその場で救出、部隊戦に勝てば全員救出 */
function broke(st,u){const U=st.U;if(u.pris.length){u.pris.forEach(p=>{p.st='resc';p.by=null;st.ev.push({k:'resc',cap:p,x:u.x,y:u.y,t:st.t})});u.pris=[]}
 if(u.ldr&&u.ldr.st==='ok'){let h=null,hd=1e9;for(const e of U)if(e.side!==u.side&&active(e)){const d=dist(e,u)-(e.tgt===u.id?400:0);if(d<hd){hd=d;h=e}}
  if(h){u.ldr.st='capt';u.ldr.by=h.id;h.pris.push(u.ldr);st.ev.push({k:'capt',cap:u.ldr,by:h.id,from:u.id,x:u.x,y:u.y,t:st.t})}}}
function step(st,dt){if(st.over)return;st.t+=dt;const U=st.U,by=id=>U.find(x=>x.id===id);
 for(const u of U){u.hitF=0;u.hitR=0;u.dmg=0}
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
   else if(!(u.ord&&u.ord.t!=null)){u.rp-=dt;if(!t||u.rp<=0){u.rp=1.5;const p=u.hold?null:pick(st,u);if(u.hold){const rg=K.rng?K.rng*(terrAt(st,u,'h')?1.3:1):0;t=near&&active(near)&&nd<=Math.max(3,rg)?near:null}else if(p&&!(t&&dist(u,t)-r-rad(t)<=3))t=p}}}
  u.tgt=t?t.id:null;let moved=0,aim=null;
  if(goal)aim=goal;
  else if(t){const d=dist(u,t)-r-rad(t),rg=K.rng&&!touch?K.rng*(terrAt(st,u,'h')?1.3:1):0;
   if(d>Math.max(2,rg)&&!u.hold){aim={x:t.x,y:t.y};
    /* 速い兵は、組み合っている相手の背へ回る */
    if((u.cls==='cv'||u.cls==='bs'||u.cls==='fl')&&t.inC&&t.tgt!==u.id&&d>70)aim={x:t.x-Math.cos(t.fa)*(rad(t)+r+14),y:Math.max(20,Math.min(H-20,t.y-Math.sin(t.fa)*(rad(t)+r+14)))}}
   else u.fa+=Math.max(-3*dt,Math.min(3*dt,adiff(Math.atan2(t.y-u.y,t.x-u.x),u.fa)))}
  if(aim){const dx=aim.x-u.x,dy=aim.y-u.y,l=Math.hypot(dx,dy)||1;let sp=K.spd;if(!K.fly){if(terrAt(st,u,'f')&&(u.cls==='cv'||u.cls==='gt'))sp*=.6;if(terrAt(st,u,'h'))sp*=.85}
   const tr=(u.cls==='gt'||u.cls==='hv'?1.6:2.6)*dt,da=adiff(Math.atan2(dy,dx),u.fa);u.fa+=Math.max(-tr,Math.min(tr,da));
   const mv=Math.min(l,sp*dt*(Math.abs(da)>1.2?.45:1));u.x+=dx/l*mv;u.y+=dy/l*mv;moved=mv;u.st='move'}else u.st=t?'fight':'idle';
  u.run=moved?u.run+moved:Math.max(0,u.run-60*dt);
  /* 接触した瞬間：突撃か、槍に止められるか */
  const c=t&&dist(u,t)-r-rad(t)<=3?1:0;
  if(c&&!u.inC&&K.chg&&u.run>110){const a=Math.abs(adiff(Math.atan2(u.y-t.y,u.x-t.x),t.fa));if(t.cls==='sp'&&a<1.05&&active(t)){u.brT=3;u.mor-=8}else{u.chT=3;t.mor-=a<1.05?10:18}u.run=0}
  u.inC=c;if(u.chT>0)u.chT-=dt;if(u.brT>0)u.brT-=dt}
 /* 味方どうしは重ならない（飛行は越える） */
 for(let i=0;i<U.length;i++)for(let j=i+1;j<U.length;j++){const a=U[i],b=U[j];if(!active(a)||!active(b)||KIND[a.k].fly||KIND[b.k].fly)continue;const need=(rad(a)+rad(b))*(a.side===b.side?.82:.97),d=dist(a,b);if(d<need&&d>.01){const p=(need-d)/2*(a.side===b.side?.5:1),nx=(a.x-b.x)/d,ny=(a.y-b.y)/d;a.x+=nx*p;a.y+=ny*p;b.x-=nx*p;b.y-=ny*p}}
 for(const u of U)if(alive(u)&&u.st!=='rout'){u.x=Math.max(14,Math.min(W-14,u.x));u.y=Math.max(14,Math.min(H-14,u.y))}
 /* 2) 被害 */
 for(const u of U){if(!active(u)||u.tgt==null)continue;const t=by(u.tgt);if(!t||!alive(t))continue;const K=KIND[u.k],Kt=KIND[t.k],d=dist(u,t)-rad(u)-rad(t),melee=d<=3,rg=K.rng?K.rng*(terrAt(st,u,'h')?1.3:1):0;
  if(!melee&&!(rg&&d<=rg))continue;let m=u.n*K.atk*u.q*mult(u.cls,t.cls)*PACE*(.75+.25*Math.max(0,u.mor)/100);
  if(melee){if(K.rng&&!K.fly)m*=.4;const a=Math.abs(adiff(Math.atan2(u.y-t.y,u.x-t.x),t.fa));if(a>2.2){m*=1.6;t.hitR=1}else if(a>1.05){m*=1.3;t.hitF=1}if(u.chT>0)m*=2.2;if(t.brT>0&&t.tgt===u.id)m*=1.5}
  else{if(terrAt(st,t,'f'))m*=.6;u.sc-=dt;if(u.sc<=0){u.sc=.22+Math.random()*.2;st.fx.push({x1:u.x,y1:u.y,x2:t.x+(Math.random()-.5)*rad(t),y2:t.y+(Math.random()-.5)*rad(t),t:st.t,side:u.side,big:K.aoe?1:0})}}
  if(terrAt(st,t,'h'))m*=.85;if(t.st==='rout')m*=1.5;
  const k=m*dt/(Kt.hp*t.q);t.dmg+=k;if(t.st==='rout')u.cap+=k*(K.chase?1:.5);
  if(K.aoe)for(const e of U)if(e!==t&&e.side===t.side&&alive(e)&&dist(e,t)<rad(t)+70)e.dmg+=m*.35*dt/(KIND[e.k].hp*e.q)}
 /* 3) 頭数・士気・敗走 */
 for(const u of U){if(!alive(u))continue;const K=KIND[u.k];
  if(u.dmg>0){const before=u.n;u.hpf+=u.dmg;const w=Math.floor(u.hpf);u.hpf-=w;u.n=Math.max(0,u.n-w);u.mor-=u.dmg/Math.max(4,before)*100*1.15}
  if(u.n<=0){u.st='dead';broke(st,u);continue}if(u.st==='rout')continue;
  if(u.hitF)u.mor-=3.5*dt;if(u.hitR)u.mor-=7*dt;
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
 const caps=st.U.filter(u=>u.ldr).map(u=>{const c=u.ldr,won=st.over&&st.over.win===u.side,f=u.st==='dead'?0:u.n/u.n0;let s=c.st;if(s==='capt')s=won?'resc':'lost';return{id:c.id,nm:c.nm,side:u.side,k:u.k,st:s,hp:s==='ok'?Math.max(.15,f):.3,stage:s==='ok'?gear(f):3}});
 return{win:st.over?st.over.win===0:false,t:Math.round(st.t),own:side(0),foe:side(1),caps,cap:Math.round(st.U.filter(u=>u.side===0).reduce((a,u)=>a+u.cap,0))}}
/* 試作「모의전」の筋書き（自分の軍・地形・相手3つ） */
const DEMO={"own":[{"k":"gob","n":120},{"k":"orc","n":80},{"k":"liz","n":70},{"k":"hrs","n":36},{"k":"hpy","n":40},{"k":"gun","n":50},{"k":"trl","n":12}],"terr":[{"t":"f","x":470,"y":120,"r":85},{"t":"h","x":570,"y":465,"r":95}],"foe":{"A":{"nm":"협회 토벌대","L":[{"k":"h_sw","n":60},{"k":"h_sw","n":60},{"k":"h_sp","n":55},{"k":"h_bw","n":50},{"k":"h_bw","n":40},{"k":"h_mg","n":20}]},"B":{"nm":"백은 기사단 · 성광 교회","L":[{"k":"h_sh","n":50},{"k":"h_sh","n":50},{"k":"h_sp","n":40},{"k":"h_cv","n":26},{"k":"h_cv","n":26},{"k":"h_bw","n":46},{"k":"h_pr","n":16}]},"C":{"nm":"금성 그룹 · 야타가라스","L":[{"k":"h_gn","n":36},{"k":"h_gn","n":36},{"k":"h_mc","n":6},{"k":"h_dr","n":32},{"k":"h_nj","n":28},{"k":"h_sw","n":50},{"k":"h_sh","n":26}]}}};
/* 装備の段：体力（＝部隊の残り）66%を切ると装備破損、33%を切ると服が破れる。捕虜・救出は裸（3） */
const gear=f=>f>.66?0:f>.33?1:2;
/* ── 別働隊戦（特殊戦闘）──
   敵の指揮官は後ろの結界の中。結界は名の無い兵を弾く＝入れるのは名のある者（ヒロイン・特殊個体）だけ。
   寄りの実時間：各自が自動で打ち、奥義は溜まったら押す（押せば ×1.25）。体力が減ると 装備破損 → 服が破れる → 倒れる（裸）。 */
function sqStage(f){if(f.mon)return 0;if(f.down)return 3;const r=f.hp/f.hp0;return Math.max(f.st0||0,gear(r))}
function sqMake(own,foe){let n=0;const mk=(o,side)=>{const hp0=o.hp0||600,f={id:n++,side,hid:o.id,nm:o.nm,mon:o.mon||0,k:o.k,boss:o.boss||0,role:o.role||'str',row:o.row||0,hp0,hp:Math.max(1,Math.round(hp0*(o.hpf==null?1:o.hpf))),atk:o.atk||40,iv:o.iv||1.6,cd:.5+(n*.37)%1,g:0,gw:0,st0:o.st0||0,down:false,buf:0,grd:0,stun:0};f.stage=sqStage(f);return f};
 return{t:0,F:[...own.map(o=>mk(o,0)),...foe.map(o=>mk(o,1))],ev:[],over:null,auto:true,shield:0,items:{feed:1,shield:1,decoy:1},seed:7}}
const sqRnd=st=>(st.seed=st.seed*16807%2147483647)/2147483647;
function sqTarget(st,f){const E=st.F.filter(e=>e.side!==f.side&&!e.down);if(!E.length)return null;const fr=E.filter(e=>e.row===0),bk=E.filter(e=>e.row===1),P=f.role==='mag'?E:f.role==='agi'&&bk.length?bk:fr.length?fr:E;return P.reduce((a,b)=>b.hp/b.hp0<a.hp/a.hp0?b:a)}
function sqHit(st,a,b,v,ult){if(!b||b.down)return;if(st.F.some(x=>x.side===b.side&&!x.down&&x.grd>0))v*=.5;if(b.side===0&&st.shield>0)v*=.4;v=Math.max(1,Math.round(v));const s0=b.stage;b.hp=Math.max(0,b.hp-v);b.g=Math.min(100,b.g+12);st.ev.push({k:'hit',a:a.id,b:b.id,v,ult:ult||0});
 if(b.hp<=0){b.down=true;b.stage=sqStage(b);st.ev.push({k:'down',f:b.id})}else{b.stage=sqStage(b);if(b.stage>s0)st.ev.push({k:'brk',f:b.id,stage:b.stage})}}
function sqUlt(st,id,tap){const f=st.F.find(x=>x.id===id);if(!f||f.down||f.g<100||st.over)return false;f.g=0;f.gw=0;const m=tap?1.25:1,E=()=>st.F.filter(e=>e.side!==f.side&&!e.down),A=st.F.filter(e=>e.side===f.side&&!e.down);st.ev.push({k:'ult',f:f.id,role:f.role});
 if(f.role==='mag')E().forEach(e=>sqHit(st,f,e,f.atk*1.3*m,1));else if(f.role==='vit')A.forEach(a=>a.grd=6*m);
 else if(f.role==='spi')A.forEach(a=>{const v=Math.round(a.hp0*.2*m);a.hp=Math.min(a.hp0,a.hp+v);st.ev.push({k:'heal',f:a.id,v})});
 else if(f.role==='agi')for(let i=0;i<4;i++){const e=E();if(e.length)sqHit(st,f,e[Math.floor(sqRnd(st)*e.length)],f.atk*.95*m,1)}
 else sqHit(st,f,sqTarget(st,f),f.atk*3.2*m,1);return true}
/* 持ち込み（確 12/16）：非常食＝味方の攻め +30%（12秒）と回復15%／盾＝受ける被害 −60%（8秒）／囮＝相手が4秒止まり奥義ゲージ −40 */
function sqItem(st,k){if(!st.items[k]||st.over)return false;st.items[k]=0;const A=st.F.filter(f=>f.side===0&&!f.down);st.ev.push({k:'item',i:k});
 if(k==='feed')A.forEach(a=>{a.buf=12;a.hp=Math.min(a.hp0,a.hp+Math.round(a.hp0*.15))});else if(k==='shield')st.shield=8;else st.F.forEach(f=>{if(f.side===1&&!f.down){f.stun=4;f.g=Math.max(0,f.g-40)}});return true}
function sqStep(st,dt){if(st.over)return;st.t+=dt;if(st.shield>0)st.shield-=dt;
 for(const f of st.F){if(f.down||st.over)continue;if(f.buf>0)f.buf-=dt;if(f.grd>0)f.grd-=dt;if(f.stun>0){f.stun-=dt;continue}
  if(f.g>=100){f.gw+=dt;if(f.side===1?f.gw>1.2:(st.auto&&f.gw>2.5))sqUlt(st,f.id,false)}
  f.cd-=dt;if(f.cd<=0){f.cd+=f.iv;const t=sqTarget(st,f);if(t){f.g=Math.min(100,f.g+24);sqHit(st,f,t,f.atk*(f.buf>0?1.3:1)*(.9+.2*sqRnd(st)))}}
  const a0=st.F.some(x=>x.side===0&&!x.down),a1=st.F.some(x=>x.side===1&&!x.down);if(!a0||!a1)st.over={win:a0?0:1}}}
function sqRun(st,max){while(!st.over&&st.t<(max||240))sqStep(st,.05);return st}
function run(st,max){while(!st.over&&st.t<(max||300))step(st,.05);return result(st)}
return{W,H,DEMO,gear,sqMake,sqStep,sqUlt,sqItem,sqRun,sqStage,CLS,GLY,STRONG,WEAK,KIND,mult,make,step,order,run,result,formation,rad,alive,active,power,dist}});
