/* 魔装戦姫 モック v2 — 画面。規則は core.js */
(function(){
const C=Core,CFG=C.CFG,GD=window.GD,KEY='majo_mock_v2';
/* 12/25 엔진판 안에서 열릴 때(?emb=1 · index.html 이 MAJO_EMB 를 세운다)：판(S)은 엔진판의 것을 그대로 쓰고 따로 저장하지 않는다 */const EMB=!!window.MAJO_EMB;
let S;try{S=EMB?window.parent.__S:JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){S=null}
/* 12/18 フレーム検査用：?new=1＝保存を無視して新しく始める（保存もしない） */const NEW1=/[?&]new=1/.test(location.search),FL1=/[?&]fl=1/.test(location.search);if(NEW1||FL1)S=null;
if(!S||S.v!==2)S=C.newGame(GD,FL1?777:(Date.now()>>>0)%100000);/* 体験フロー（flow.html）から開く時：序章を飛ばし、保存しない */if(FL1)S.pro=3;
const save=()=>{if(EMB){try{window.parent.MK.saved()}catch(e){}return}if(q.get('t')||q.get('w')||q.get('tut')||NEW1||FL1)return;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const q=new URLSearchParams(location.search);if(q.get('t')||q.get('w')){S=C.newGame(GD,7);S.pact=1}
let spd=1,jstep='file',dp=null,wres=false,pop=null,usel=null,hpick=0,asel=null,cut=null,fsel='sq',bsel=null,sc=null,cur=q.get('s')||'hub',jsel=null,dsel=null,modal=q.get('m')||null,toast='';
const P=id=>`cg/${id}/x_portrait.webp`;
const bar=(v,m,c,mk)=>`<div class="bar ${c||''}"><i style="width:${Math.max(0,Math.min(100,v/m*100))}%"></i>${mk||''}</div>`;
const N=x=>Math.round(x).toLocaleString(),sg=x=>(x>0?'+':'')+N(x);
const T=u=>CFG.tier[u.t];let dtab='grow',ctab=0,jsort='v',dsort='room';const JFEED={'굶기기':['ML1','ML2','ML3'],'보통':['ML2','ML3','ML1'],'많이 먹이기':['ML3','ML2','ML1']};
const jimg=u=>codeCG(u.id,JFEED[(S&&C.feedLv(S,'jail')||{}).nm]||JFEED['보통'])||anyCG(u.id,['feeding'])||codeCG(u.id,['KD0f_kneel','KD5','KD8','KD10'])||anyCG(u.id,['intake'])||P(u.id);const hpw=(u,b,bg,close,img)=>`<div class="mdl" ${bg}><div class="mbox hp"><div class="hpL"><img src="${img}" alt=""><div class="hpN"><i class="gr ${T(u).cl}"></i>${u.nm}<small>${T(u).nm}${u.ty?' · '+u.ty:''}</small></div></div><div class="hpR">${b}<div class="pacts"><button class="btn" ${close}>닫기</button></div></div></div></div>`;const arow=(attr,nm,desc,val,cl)=>`<button class="arow" ${attr}><b class="${cl||''}">${nm}</b><small>${desc||''}</small><span class="n">${val||''}</span></button>`;const TORD={g:0,b:1,r3:2,r2:3,r1:4,o:5};
const TABS=[['hub','던전',1],['jail','감옥',1],['dorm','숙소',1],['army','부대',1],['deck','전쟁',1]],SUB={bm:'hub',trade:'hub',items:'hub',log:'hub',room:'hub',train:'dorm',cond:'dorm',field:'deck',war:'deck'};
const steps=()=>`<div class="steps">${[['deck','1 별동대'],['corps','2 본대'],['war','3 출격']].map(([k,t])=>`<button class="${cur===k?'on':''}" data-go="${k}">${t}${k==='war'&&typeof todo3==='function'?dot3(todo3().deck):''}</button>`).join('<i>→</i>')}</div>`;
const md=d=>{const m=(Math.floor((d-1)/30)+2)%12+1,dd=(d-1)%30+1;return `${m}월 ${dd}일`};

function top(){const f=C.forecast(S),nd=C.quotaNeed(S),foe=CFG.foes[Math.min(S.title,4)];
 return `<div><span class="lb">${S.day}일째</span><span class="v n">${md(S.day)}${C.isWinter(S)?(C.stoveOn(S)?' · 겨울(마법난로)':' · <b style="color:#8cf">겨울</b>'):''} <b id="clk">${C.clock(S)}</b><span class="d" style="display:none">· 보름 ${S.moonD>0?'D-'+S.moonD:'중'}</span></span></div>
 <div><span class="lb">시간</span><span class="spd">${[[0,'멈춤'],[1,'×1'],[4,'×4'],[16,'×16']].map(([v,t])=>`<button class="${spd===v?'on':''}" data-spd="${v}">${t}</button>`).join('')}</span></div><div><span class="lb">자금</span><span class="v n">${N(S.gold)} G</span></div>
 <div class="hidem"><span class="lb">${S.stage===1?'침공 가능':'다음 습격 · '+foe[0]}</span><span class="v n">${S.stage===1?foe[1]:'D-'+S.raidD}</span></div><div><button class="btn" data-go="log" style="height:26px;font-size:11px">기록</button> <button class="btn" data-go="items" style="height:26px;font-size:11px">아이템</button></div>
 <div class="end"><button class="endbtn ${S.pending||S.B?'alert':''}" id="endday">${S.B?'싸우는 중':S.pending?'습격 발생 — 방어전 시작':(q=>`의뢰 ${q.filter(x=>x.done).length} / ${q.length}`)(C.quests(S))}</button></div>`}

/* ── 던전 지도 ── */
const slots=(us,n)=>`<div class="slots">${us.slice(0,6).map(u=>`<img src="${P(u.id)}" alt="">`).join('')}${'<s></s>'.repeat(Math.max(0,Math.min(6-Math.min(6,us.length),n-us.length)))}<em>${us.length}/${n}</em></div>`;
let carry=null;const DROP=u=>({G1:C.aOpen(S,'rent')?['data-ex="rent"',N(C.price(S,u,'rent'))+' G']:['',C.aLock(S,'rent'),1],G2:C.aOpen(S,'lab')?['data-ex="lab"','병력']:['',C.aLock(S,'lab'),1],G3:['data-bmsell="1"',N(C.bmSellQuote(S,u))+' G'],'02':['data-do="dorm"',S.dorm.length+' / '+C.dormCap(S)],'06':['data-js="unit"','먹이'],'11':['data-ex="cook"',N(C.price(S,u,'cook'))+' G'],'12':['data-js="meat"',N(C.price(S,u,'meat'))+' G'],'14':['data-ex="ext"',N(C.price(S,u,'ext'))+' G'],'13':['data-smelt="1"','장비'],'22':['data-jdisp="1"','일당'],'99':['data-do="trib"','상납']});const cu=()=>carry&&jsel===carry&&[...S.jail,...S.pen].find(x=>x.u===carry);
const room=o=>{const u=cu();if(u){const d=DROP(u)[o.no];return d&&!d[2]?`<button class="room drop" ${d[0]}><div class="t"><span class="no">${o.no}</span><b>${o.nm}</b></div><div class="dv n">${d[1]}</div></button>`:`<button class="room dim"><div class="t"><span class="no">${o.no}</span><b>${o.nm}</b></div>${d?`<div class="dv n">${d[1]}</div>`:''}</button>`}return room0(o)},room0=o=>`<button class="room ${o.cls||''}" ${o.pp?`data-pp="${o.pp}"`:o.go?`data-go="${o.go}"`:''}><div class="t"><span class="no">${o.no}</span><b>${o.nm}</b><span class="dn">${o.dn||''}</span></div>${o.who?`<div class="who">${o.who}</div>`:''}${o.sl?slots(o.sl[0],o.sl[1]):''}${o.pg!=null?bar(o.pg,100,o.pc||''):''}${o.out?`<div class="out">${o.out}</div>`:''}${o.al?`<span class="al stamp ${o.ac||''}">${o.al}</span>`:''}</button>`;
function hub(){const L=(lv,rooms)=>`<div class="depth"><div class="lv">${lv}</div><div class="rooms">${rooms.map(room).join('')}</div></div>`,f=C.forecast(S),nd=C.quotaNeed(S),
 job=ex=>S.jobs.filter(j=>j.ex===ex),later='<i>준비 중</i>',foe=CFG.foes[Math.min(S.title,4)];
 const al=[];if(S.jail.length)al.push([`감옥 방치 ${S.jail.length}마리`,'−'+N(f.idle)+'G','jail',0]);
 Object.keys(C.TROOP).forEach(k=>{if(S.troops[k]>0&&!(C.foodOf(S)[k]||[]).length&&C.fullOf(S,k)<=1)al.push([`${C.TROOP[k].nm} 병영이 비었다 — 소모품을 넣는다`,C.troopCost(S,k)?'−'+C.troopCost(S,k)+'G/일':'','army',1])});C.specOf(S).filter(h=>!h.hero).forEach(h=>al.push([`${h.nm}가 떨어져 나왔다 — 히로인을 골라 먹인다`,'','army',1]));
 if(S.jail.length>=C.jailCap(S))al.push(['감옥 가득 참','','jail',0]);
 if(S.quota.done<nd)al.push([`상납 ${S.quota.done}/${nd} — 월말까지 ${30-(S.day-1)%30}일`,'','trade',(30-(S.day-1)%30)>7]);
 if(S.raidD<=7)al.push([`${foe[0]} 습격 D-${S.raidD}`,'','',0]);if(C.moonOn(S)){const M=C.moonOf(S);if(M.got<M.need)al.push([`보름밤 — 상대를 대 준다 ${M.got}/${M.need}`,'','pp:moon',0])}else if(S.me.lv>=5&&S.moonD<=3&&S.moonD>0)al.push([`보름 D-${S.moonD}`,'','',1]);if(S.karma>=60)al.push(['카르마 60 이상 — 협회가 움직이기 시작합니다','','trade',0]);if(S.aggr>=70)al.push(['마왕의 공격성 70 이상 — 상납을 줄여야 합니다','','trade',0]);
 return `<div class="hub"><section class="map">${(u=>u?`<div class="cbar"><img src="${jimg(u)}" alt=""><b><i class="gr ${T(u).cl}"></i>${u.nm}</b>${[['auction','data-ex="auction"','경매 '+N(C.price(S,u,'auction'))+' G'],['verdict','data-verdict="1"','판결 전시회']].map(([k,at,n])=>C.aOpen(S,k)?`<button class="btn drop" ${at}>${n}</button>`:`<button class="btn off" disabled>${n.split(' ')[0]} · ${C.aLock(S,k)}</button>`).join('')}<button class="btn drop" data-jgift="1">선물</button><button class="btn x" data-carryx="1">취소</button></div>`:'')(cu())}${al.length&&!cu()?`<div class="todo"><span class="lb">지금 할 일 <span class="n r">${al.length}</span></span>${al.slice(0,4).map(a=>`<button class="tdo ${a[3]?'info':''}" ${a[2]?(a[2].startsWith('pp:')?`data-pp="${a[2].slice(3)}"`:`data-go="${a[2]}"`):''}><b>${a[0]}</b><span class="n r">${a[1]||''}</span></button>`).join('')}</div>`:''}<div class="hd"><h1>던전 단면도</h1><span class="d">방을 누르면 해당 화면으로 이동합니다</span><span class="form lb">양식 M-00</span></div>
 ${L('지상',[{no:'G1',nm:'헌터 협회',pp:'rm::G1',out:`<span>관계 <b class="n">${S.rel}</b>${S.pact?(n=>n?` <span class="dd">→ ${n.at} ${n.open}</span>`:'')(C.ASTEP.find(x=>x.at>S.rel)):' <span class="r">밀약 전</span>'}</span>`},
  {no:'G2',nm:'협회 연구소',pp:'rm::G2',sl:[job('lab').map(j=>j.u),CFG.exits.lab.slots]},
  {no:'G3',nm:'암시장',go:'bm',out:`<span>새 물건까지 <b class="n">${5-(S.day-1)%5}</b>일</span>`},{no:'G5',nm:'대회',pp:'con',cls:C.contestOn(S)?'warn':'',out:`<span>${C.contestList(S).map(x=>C.CONTEST[x].nm).join(' · ')} · <b class="n">${C.contestOn(S)?'오늘':(10-S.day%10)+'일 뒤'}</b></span>`},{no:'G6',nm:'납품 주문',pp:'ord',out:`<span>${C.orderBoard(S).L.map(o=>C.ORDER[o.k].nm+(o.done?' ✓':'')).join(' · ')}</span>`},{no:'G4',nm:'습격',pp:'sor',out:`<span>${(S.sortieT||0)>C.now(S)?'출격 중 · '+C.left(S,S.sortieT)+' 후 복귀':'출격 가능'}</span>`}])}
 ${L('B1<br>감옥<br>구역',[{no:'01',nm:'감옥',go:'jail',cls:'mine '+(S.jail.length?'warn':''),sl:[S.jail,C.jailCap(S)],al:S.jail.length?'배정 필요':''},
  {no:'02',nm:'숙소',go:'dorm',cls:'mine',sl:[S.dorm,C.dormCap(S)]},
  {no:'05',nm:'간수실',go:'room',cls:'mine',out:`<span>간수장 Lv <b class="n">${S.me.lv}</b> · 마족 ${(S.demons||[]).length}</span>`},
  {no:'06',nm:'병영',go:'army',cls:'mine',out:`<span>병력 <b class="n">${N(Object.values(S.troops).reduce((a,b)=>a+b,0))}</b></span>`}])}
 ${L('B2<br>시설',[{no:'11',nm:'주방',pp:'rm::11',sl:[job('cook').map(j=>j.u),CFG.exits.cook.slots]},
  {no:'12',nm:'도축장',pp:'rm::12',out:`<span>고기 시세 <b class="n ${S.market.meat<0?'r':'k'}">${sg(S.market.meat)}%</b></span>`},
  {no:'14',nm:'엑기스 정제소',pp:'rm::14',sl:[job('ext').map(j=>j.u),CFG.exits.ext.slots]},
  {no:'16',nm:'마물 둥지',pp:'rm::16',sl:[S.out.map(o=>o.u),6]},
  {no:'17',nm:'가축 우리',pp:'rm::17',sl:[S.pen,C.penCap(S)]},{no:'13',nm:'제철소',pp:'rm::13',out:`<span>장비 <b class="n">${S.items.filter(x=>x.k==='gear').length}</b></span>`},{no:'18',nm:'시설장',pp:'heads',out:`<span>원군 <b class="n">+${C.allyPower(S)}</b></span>`}])}
 ${L('B3<br>게이트',[{no:'21',nm:'게이트',pp:'gate',out:`<span>포로 <b class="n">${(S.alien||[]).length}/${C.alienCap(S)}</b></span>`},{no:'22',nm:'노동',pp:'heads',out:`<span>나가 있다 <b class="n">${(S.disp||[]).length}</b></span>`}])}
 ${L('B4<br>귀족령',[{no:'31',pp:'rm::31',nm:`${foe[1].split(' ')[0]}령`,cls:S.raidD<=7?'warn':'',dn:S.stage===1?'':'D-'+S.raidD,al:S.pending?'습격':S.stage===1?'침공 가능':S.raidD<=7?'습격 예고':''}])}
 ${L('최심부',[{no:'99',nm:'마왕성',pp:'trib',pg:S.quota.done/nd*100,dn:'월말 D-'+(30-(S.day-1)%30)},{no:'98',nm:'마왕성 문',pp:'castle',cls:S.title>=5?'warn':'',out:`<span>${S.title>=5?(S.castle||0)+' / 5층':'공작을 꺾으면 열립니다'}</span>`}])}
 </section><aside class="side">
 <section><div class="ladder" style="margin-bottom:10px">${CFG.titles.map((t,i)=>`<span class="${i<S.title?'done':i===S.title?'now':''}">${t}</span>`).join('')}</div><div class="mt">카르마<div class="bar"><i style="width:${S.karma}%"></i></div><span class="n">${Math.floor(S.karma)}<span class="dd">/100 끝</span></span></div><div class="mt">공격성<div class="bar r"><i style="width:${S.aggr}%"></i></div><span class="n r">${Math.round(S.aggr)}<span class="dd">/100 끝</span></span></div><div class="mt">귀족 적의<div class="bar r"><i style="width:${S.host||0}%"></i></div><span class="n">${S.host||0}</span></div></section>
 <section><h2>의뢰 <span class="dd">· 주 의뢰를 모두 마치면 다음 시나리오로 넘어갑니다</span></h2>${C.quests(S).filter(q=>!q.done).map(q=>`<div class="al-row info" data-pp="q::${q.id}" style="cursor:pointer"><i></i><span>${q.main?'<b>주</b> ':''}${q.nm}</span><span class="n">${q.have} / ${q.need}</span></div>`).join('')||'<div class="dd">완료</div>'}</section>
 
 <section><button class="btn" id="reset" style="width:100%">새 게임 시작</button></section></aside></div>`}

/* ── 감옥 대장 ── */
const EX=['rent','cook','ext','meat','auction'];
function jail(){const list=[...[...S.jail].sort((a,b)=>C.value(b)-C.value(a)),...S.pen],u=list.find(x=>x.u===jsel);if(!u)jsel=null;
 return `<div class="led" style="grid-template-columns:1fr"><section class="sheet"><div class="hd"><h1>감옥</h1><span class="n d">감옥 ${S.jail.length} / ${C.jailCap(S)}마리 · 가축 우리 ${S.pen.length} / ${C.penCap(S)}</span><span class="sortb">${[['v','값'],['t','등급'],['i','지능 낮은']].map(([k,n])=>`<button class="btn ${jsort===k?'m':''}" data-jsort="${k}">${n} 순</button>`).join('')}</span><button class="btn" data-pp="jc">채취 ${C.jcList(S).length} / ${C.jcCap(S)}</button><button class="btn" data-pp="flv">먹이 — 감옥 ${C.feedLv(S,'jail').nm} · 우리 ${C.feedLv(S,'pen').nm}</button></div>
 ${list.length?`<div class="hgrid">${[...list].sort((a,b)=>jsort==='t'?(TORD[a.t]??9)-(TORD[b.t]??9)||C.value(b)-C.value(a):jsort==='i'?a.int-b.int:C.value(b)-C.value(a)).map(r=>`<button class="hc" data-j="${r.u}"><img src="${jimg(r)}" alt="" loading="lazy">${r.jcOn?'<em class="hcg">채취</em>':r.mkOn?'<em class="hcg">착유</em>':''}<div class="hb"><b><i class="gr ${T(r).cl}"></i>${r.nm}</b><small>${r.pen?'우리 · ':''}${T(r).nm}</small><div class="hs"><span>값 <span class="n">${N(C.value(r))}</span></span><span>지능 <span class="n">${r.int}</span>${r.pen?'':'<span class="r">▾</span>'}</span></div></div></button>`).join('')}</div>`:'<p class="d" style="margin-top:20px">감옥에 수감된 히로인이 없습니다.</p>'}
 ${S.out.length+S.jobs.length?`<div class="hd" style="margin-top:26px"><h1 style="font-size:16px">외부에 나가 있는 히로인</h1></div><table><tbody>${S.out.map(o=>`<tr class="off"><td class="l" style="width:34px"><img class="th" src="${P(o.u.id)}" alt=""></td><td class="l">${o.u.nm}</td><td class="l d">대여 · 내일 돌아옴</td></tr>`).join('')}${S.jobs.map(j=>`<tr class="off"><td class="l" style="width:34px"><img class="th" src="${P(j.u.id)}" alt=""></td><td class="l">${j.u.nm}</td><td class="l d">${CFG.exits[j.ex].to} · ${C.left(S,j.end!=null?j.end:(j.done-1)*1440)}</td></tr>`).join('')}</tbody></table>`:''}</section></div>${u?jpop(u):''}`}
const USECG={mouth:['ST_p2_deep','ST_p1_fella','TM4_oral','L0b_mouth'],breast:['ST_p4_paizuri','ST_p5_grope','GK02_oil_breast'],vag:['TM2_vag','SEQ_HH_02x','WM1_vag_pov','WM0_setup'],anal:['TM3_anal','SEQ_HH_b06_anal','KP4_enema'],all:['WM8','WM7b','ST_p8_spent','SEQ_HH_v_cumback','TM7_after']};
function useBox(u,backAttr){if(typeof useCards==='function')return useCards(u,backAttr);return `<div class="hd"><h1>${u.nm} — 시식</h1><span class="d">횟수 제한은 없지만 할수록 내구와 지능이 떨어집니다</span><span class="d">내구 ${Math.round(u.dur)} · 지능 ${Math.round(u.int)}</span><span class="n d">${u.useN||0}번</span></div><table style="margin-top:8px"><thead><tr><th class="l">부위</th><th>개발</th><th class="l">변화</th><th></th></tr></thead><tbody>${Object.entries(C.USE).map(([k,U])=>{const p=C.usePrev(S,u,k);return `<tr><td class="l">${U.nm}</td><td class="n">${k==='all'?'전부':Math.round(u.part[k])} <span class="k">+${U.d}</span></td><td class="l dd">내구 −${p.dur} · 지능 −${p.int} · 공포 +${p.fear}${p.virgin?' <span class="r">· 처녀 상실</span>':''}${p.die?' <span class="r">· 사망</span>':''}</td><td class="l"><button class="btn ${k==='all'?'m':''}" data-use="${k}">시식</button></td></tr>`}).join('')}</tbody></table><div class="pacts">${[...S.jail,...S.pen].includes(u)?'<button class="btn r" data-useeat="1">시식 후 그대로 먹기</button>':''}<button class="btn" ${backAttr}>뒤로</button></div>`}
const trShow=u=>{const L=C.traits(u);if(u.insp||S.dorm.includes(u)||L.length<2)return L.join(' · ');return L.slice(0,Math.ceil(L.length/2)).join(' · ')+' · <span class="dd">? (신체검사를 하면 공개됩니다)</span>'};
const FACE={cook:'F01_goblin_chef',troll:'F02_troll_captain',smith:'F03_ogre_smith',lich:'F04_lich_alchemist',queen:'F05_insect_queen',butcher:'F06_orc_butcher',herd:'F07_goblin_stablehand'},npc=(n,w)=>`<img src="cg/x_npc/${n}.webp" alt="" onerror="this.style.display='none'" style="width:${w||96}px;height:${Math.round((w||96)*1.3)}px;object-fit:cover;object-position:top;border:1px solid var(--ln2);flex:none">`,EVIMG=['EV_look_1','EV_look_2','EV_look_3a'];
function jpop0(u){const w=C.weigh(u),own=Object.keys(C.TROOP).filter(k=>S.troops[k]>0);let b;
 if(jstep==='send')b=`<div class="hd"><h1>${u.nm} — 보낼 곳 선택</h1><span class="d">항목을 누르면 바로 보냅니다</span><button class="btn" data-js="use" data-last="1" style="margin-left:auto">보내기 전에 시식</button></div>${(R=>{const g=(t,x)=>`<div class="cgp"><span class="lb">${t}</span>${x}</div>`;return g('대여 · 노동',R('rent')+`<button class="vl act" data-jdisp="1"><span>노동</span><span class="dd">시설에 맡겨 일을 시킵니다. 매일 일당이 들어오고 감옥 자리가 빕니다</span><span class="n">매일 일당</span></button>`)+g('가공',R('cook')+R('ext')+`<button class="vl act" data-smelt="1"><span>제련</span><span class="dd">제철소 용광로에 넣어 장비로 만듭니다. 돌아오지 않습니다</span><span class="n">장비 획득</span></button>`+R('lab'))+g('판매',R('meat')+R('auction')+`<button class="vl act" data-bmsell="1"><span>암시장</span><span class="dd">다른 던전에 팝니다. 카르마는 오르지 않지만 그 던전이 강해집니다</span><span class="n">${N(C.bmSellQuote(S,u))} G</span></button>${(q=>`<button class="vl act" data-verdict="1"><span>판결 전시회</span><span class="dd">손님 투표로 생사를 정합니다 — 「죽음」 ${Math.round(q.p*100)}% +${N(q.die)} G / 「삶」 +${N(q.live)} G (살면 감옥에 남습니다)</span><span class="n">사망 ${Math.round(q.p*100)}%</span></button>`)(C.verdictQuote(S,u))}`)+g('선물',`<button class="vl act" data-jgift="1"><span>선물</span><span class="dd">시설장에게 선물합니다. 합격점을 넘으면 협력도가 오릅니다</span><span class="n">협력도 상승</span></button>`)})(k=>{const E=CFG.exits[k],full=E.slots&&C.slotsUsed(S,k)>=E.slots;return `<button class="vl act ${k===C.best(S,u)?'b':''} ${full?'full':''}" ${k==='meat'?'data-js="meat"':`data-ex="${k}"`}><span>${E.nm}</span><span class="dd">${full?'빈자리 없음':k==='meat'?'무게로 값을 매깁니다. 저울에 달기 전에 손질을 고를 수 있습니다':E.note}${(p=>p.L.length?` <span class="k">· 손질 보너스 ×${p.m.toFixed(1)} (${p.L.map(x=>x[0]).join(' · ')})</span>`:(k==='cook'||k==='ext')?' <span class="dd">· 손질 안 됨 (속 비우기, 높은 내구, 신체검사로 값이 오릅니다)</span>':'')(C.prepOf(S,u,k))}</span><span class="n">${k==='lab'?'병력 획득':k==='cook'&&C.cookQuote?N((C.cookQuote(S,u.u,'grill','salt','grain')||{g:C.price(S,u,k)}).g)+' G~':N(C.price(S,u,k))+' G'}</span></button>`})}<div class="pacts"><button class="btn" data-js="file">뒤로</button></div>`;
 else if(jstep==='meat'||jstep==='body'){const q=C.meatQuote(S,u),sell=jstep==='meat';b=`<div class="hd"><h1>${u.nm} — ${sell?'고기로 판매':'몸 상태'}</h1><span class="d">${sell?'도축장은 저울에 단 무게로 값을 매깁니다':'무게는 시간이 지나면 변합니다'}</span></div>
  <div class="kv n" style="margin:12px 0"><span class="d">지금 무게</span><span style="font-size:18px">${w.kg} kg <span class="${q.add>0?'k':q.add<0?'r':'dd'}" style="font-size:12px">${Math.abs(q.add)>=.3?'평소보다 '+sg(q.add):''}</span></span><span class="d">살</span><span>${w.flesh} kg ${w.fd?`<span class="${w.fd>0?'k':'r'}">${sg(w.fd)}</span>`:''}</span><span class="d">배설물</span><span>${w.dung} kg</span><span class="d">위 · 오줌</span><span>${w.stom} · ${w.urine} kg</span><span class="d">넣은 물</span><span class="${w.water?'k':'dd'}">${w.water} kg / 한계 ${w.wmax}</span>${sell?`<span class="d">도축장 호감</span><span class="${C.favOf(S,'butcher')<0?'r':'k'}">${sg(C.favOf(S,'butcher'))}</span>`:''}</div>
  ${u.burst?'<div class="r">사망 — 고기값 ×0.3</div>':`<div class="pacts">${Object.entries(C.BODYACT).map(([k,A])=>`<button class="btn" data-ba="${k}" title="${A.note}">${A.nm}</button>`).join('')}</div>`}
  <div class="pacts"><button class="btn" data-js="${sell?'send':'file'}">뒤로</button></div>${sell?meatCards(u):''}`}
 else if(jstep==='use')b=useBox(u,'data-js="file"');
 else if(jstep==='unit')b=unitBox(u);
 else b=`<div class="ph"><img src="${P(u.id)}" alt=""><div><span class="lb">개인 기록 No. ${String(u.u).padStart(4,'0')}</span><div class="nm">${u.nm}</div><div class="fld"><span>등급</span><span><i class="gr ${T(u).cl}"></i>${T(u).nm} · ${u.ty}</span><span>몸</span><span class="n">${w.cm} cm · ${w.kg} kg</span><span>특성</span><span>${trShow(u)}</span><span>값어치</span><span class="n">${N(C.value(u))} G</span></div></div></div>${(p=>`<table class="how" style="margin-top:10px"><thead><tr><th class="l">예상 수입</th><th class="l">설명</th><th></th></tr></thead><tbody><tr><td class="l">지금 도축</td><td class="l dd">지금 바로 고기로 팝니다. 수입이 가장 적습니다</td><td class="n r">${N(p.meat)} G</td></tr><tr><td class="l">대여 후 도축</td><td class="l dd">${p.rent.n}번 빌려준 뒤(${N(p.rent.g)}) 남은 몸은 도축(${N(p.rent.after)}). 빌려줄수록 값이 떨어집니다</td><td class="n">${N(p.rent.total)} G</td></tr><tr><td class="l">손질 후 요리</td><td class="l dd">속을 비우고 내구가 높을 때 주방으로 보냅니다</td><td class="n">${N(p.cook)} G~</td></tr><tr><td class="l">육성 후 출하</td><td class="l dd">${p.ship?`숙소에서 약 ${p.ship.days}일 · ${p.ship.nm} · 드는 돈 약 ${N(p.ship.cost)} G`:'이 아이는 받아 주는 곳이 없다'}</td><td class="n k">${p.ship?N(p.ship.g)+' G':'—'}</td></tr></tbody></table>`)(C.paths(S,u))}
  <details class="more" style="margin-top:12px"><summary>자세히 — 능력 · 몸 · 신체검사</summary><div class="pg"><span class="lb">조사</span><div class="pacts">${u.insp?'':'<button class="btn" data-insp="1">신체검사</button>'}<button class="btn" data-js="body">몸</button>${(u.truth||0)<3?'<button class="btn" data-paper="1">순직 기사 보여 주기</button>':''}</div></div>${[['근력','str'],['체력','vit'],['마력','mag'],['민첩','agi'],['정신','spi']].map(([k,i])=>`<div class="st">${k}${bar(u.st[i],100)}<span class="n">${u.st[i]}</span></div>`).join('')}<div class="st">내구${bar(u.dur,u.durMax,'k')}<span class="n">${u.dur}</span></div><div class="st">지능${bar(u.int,100)}<span class="n">${u.int}</span></div><div class="kv n" style="font-size:12px;margin-top:8px"><span class="d">살</span><span>${w.flesh} kg</span><span class="d">내장</span><span>${w.gut} kg</span><span class="d">뼈</span><span>${w.bone} kg</span><span class="d">피</span><span>${w.blood} kg (${w.bloodL} L) · 방혈로 빠지는 양 ${w.bleed} kg</span><span class="d">가죽 등</span><span>${w.rest} kg</span><span class="d">배설물</span><span>${w.dung} kg · 위 ${w.stom} · 오줌 ${w.urine} · 넣은 물 ${w.water}</span><span class="d">물 한계</span><span>위 ${w.stomCap} L · 장 ${w.gutCap} L · 끝까지 +${w.wmax} kg (${w.limKg} kg)</span><span class="d">손질 단계별 무게</span><span>관장 ${w.emptyKg} → 방혈 ${w.bledKg} → 지육 ${w.carcass} → 정육 ${w.lean} kg</span></div></details>
  <div class="cgp" style="margin-top:10px"><span class="lb">할 일</span></div>${arow('data-tomap="1"','보내기','대여, 가공, 판매, 선물 중에서 고릅니다',(k=>k&&CFG.exits[k]?'최고가: '+CFG.exits[k].nm+' '+N(C.price(S,u,k))+' G':'')(C.best(S,u)))+arow('data-js="use"','시식','횟수 제한은 없지만 할수록 내구와 지능이 떨어집니다',(u.useN||0)+'번')+arow('data-do="dorm"','숙소로 올리기','숙소로 옮겨 훈련과 조련을 시작합니다',S.dorm.length+' / '+C.dormCap(S))+arow('data-js="unit"','병영 먹이로 넣기','부대의 먹이로 넣습니다. 돌아오지 않습니다','')+(C.moonOn(S)?arow('data-jmoon="1"','보름밤 상대로','오늘 밤 보름밤 상대로 세웁니다','') :'')+arow('data-do="trib"','마왕에게 상납','마왕에게 바칩니다. 마왕의 공격성이 오릅니다','')+arow('data-do="eat"','간수장이 먹기','간수장이 직접 먹습니다. 돌아오지 않습니다','','r')}`;
 return hpw(u,b,'data-jbg="1"','data-js=""',jimg(u))}

/* ── 숙소 ── */
function dorm(){const now=C.now(S);
 return `<div class="led" style="grid-template-columns:1fr"><section class="sheet"><div class="hd"><h1>숙소</h1><span class="n d">${S.dorm.length} / ${C.dormCap(S)} · 엔트리 ${S.dorm.filter(x=>x.entry).length} / 5</span><span class="sortb">${[['room','방'],['p','전투력'],['o','복종']].map(([k,n])=>`<button class="btn ${dsort===k?'m':''}" data-dsort="${k}">${n} 순</button>`).join('')}</span><button class="btn" data-tv="1">TV ${(S.tv==null?1:S.tv)?'켜짐':'꺼짐'}</button></div>${(S.tv==null?1:S.tv)&&S.news?`<div class="dd" style="margin:6px 0 2px">TV — ${S.news}</div>`:''}${(S.ransom||[]).map((r,i)=>`<div class="vl" style="grid-template-columns:1fr auto auto"><span class="r">끌려감 — ${r.u.nm}</span><span class="n dd">${r.d-S.day+1}일 남음</span><button class="btn" data-ransom="${i}">몸값 ${N(r.g)} G</button></div>`).join('')}
 ${S.dorm.length?`<div class="hgrid">${S.dorm.map((r,i)=>[r,i]).sort((a,b)=>dsort==='p'?C.power(b[0])-C.power(a[0]):dsort==='o'?b[0].obe-a[0].obe:a[1]-b[1]).map(([r,i])=>`<button class="hc" data-dp="${r.u}"><img src="${P(r.id)}" alt="" loading="lazy">${r.entry?'<span class="stamp g tg">엔트리</span>':''}<div class="hb"><b><i class="gr ${T(r).cl}"></i>${r.nm}</b><small>${Math.floor(i/2)+1}호 · ${T(r).nm} · ${r.ty}</small><div class="hs"><span>복종 <span class="n">${Math.round(r.obe)}</span></span><span>호감 <span class="n">${Math.round(r.aff)}</span></span><span>전투 <span class="n">${C.power(r)}</span></span></div><div class="hst ${r.broken?'r':(r.busyT||0)>now?'d':'k'}">${r.broken?'정신 붕괴':(r.busyT||0)>now?C.left(S,r.busyT)+' 후 완료':'대기 중'}</div></div></button>`).join('')}</div>`:'<p class="d" style="margin-top:20px">숙소에 히로인이 없습니다. 감옥에서 키울 히로인을 올려 주세요.</p>'}</section></div>`}
function dpop(u){const now=C.now(S),busy=(u.busyT||0)>now,back=`<div class="pacts"><button class="btn" data-pp="d:file">뒤로</button></div>`;
 const s=dp.s;
 if(s==='train')return `<div class="hd"><h1>${u.nm} — 훈련</h1><span class="d">1회 4시간 소요${busy?' · 진행 중 ('+C.left(S,u.busyT)+' 남음)':''}</span></div>${(w=>w&&w.dep?`<div class="tw3">미편성 · 편성 시 별동대 +${w.dep}% <button class="b3i" data-go="deck">편성</button></div>`:'')(C.trainWar(S,u,'str'))}<table style="margin-top:8px"><tbody>${['str','vit','agi','mag'].map(k=>{const t=C.TRAIN[k],p=C.trainPrev(u,k),v=u.st[t.st];return `<tr><td class="l">${t.nm}</td><td class="n">${v} <span class="k">→ ${Math.min(150,v+p.gain)}</span></td><td class="l dd">${[C.trainCost(u,k)+' G',p.durUp?'내구 +'+p.durUp:'',p.stone?'마석 1개':''].filter(Boolean).join(' · ')}</td>${(w=>w&&w.pc>0?`<td class="l k" title="다음 작위전의 별동대 전력">별동대 +${w.pc}%${w.band!==w.now?` → ${w.band}`:''}</td>`:'<td></td>')(C.trainWar(S,u,k))}<td class="l"><button class="btn" data-tr="${k}">훈련 시작</button>${t.pt&&['vag','anal'].includes(t.pt)&&u.part[t.pt]>=100&&!(u.ext||{})[t.pt]?`<button class="btn" data-ext="${t.pt}">확장 (상한 150)</button>`:''}</td></tr>`}).join('')}</tbody></table>${back}`;
 if(s==='cond'&&typeof condRoom==='function')return condRoom(u,back);
 if(s==='cond'){const G=[['바탕',['drill','edu','depend','fear','shame','truth','name','loyal','erase']],['몸',['serve','mast','deny','pain','leash']],['교배',['breedA','breedB','breedC']],['팔 물건으로',['choke','groom','pose']]],seen=new Set(G.flatMap(g=>g[1])),rest=Object.keys(C.COND).filter(k=>!seen.has(k));if(rest.length)G.push(['그 밖',rest]);const row=k=>{const c=C.COND[k];if(!c)return'';const no=C.condBlock(S,u,k)||(busy?`다른 일 진행 중 (${C.left(S,u.busyT)} 남음)`:'');return `<div class="cr ${no?'off':''}"><div><b class="${c.danger?'r':''}">${c.nm}</b><small>${no||c.sub||''}</small></div><span class="n">${C.condCost(S,u,k)} G</span>${no?'<span></span>':`<button class="btn" data-sc="${k}">시작</button>`}</div>`},grp=g=>`<div class="cgp"><span class="lb">${g[0]}</span>${g[1].map(row).join('')}</div>`;return `<div class="hd"><h1>${u.nm} — 조련</h1><span class="d">과정을 고르면 조련 장면이 시작됩니다 (3시간 소요)</span></div><div class="tabs3" style="grid-template-columns:repeat(${G.length},1fr);margin-top:8px">${G.map((g,i)=>`<button class="${ctab===i?'on':''}" data-ctab="${i}">${g[0]} <span class="dd">${g[1].length}</span></button>`).join('')}</div>${(G[ctab]||G[0])[1].map(row).join('')}${back}`}
 if(s==='feed'){const L=S.items.filter(x=>x.st).sort((a,b)=>b.gain-a.gain);return `<div class="hd"><h1>${u.nm} — 먹이기</h1><span class="d">${u.fed===S.day?'오늘은 이미 먹였습니다':'하루에 한 번 먹일 수 있습니다'}</span></div><div style="height:8px"></div>${u.fed===S.day?'':L.map(it=>`<div class="vl" style="grid-template-columns:1fr auto auto auto"><span><i class="gr ${CFG.tier[it.t].cl}"></i>${it.nm}</span><span class="n k">${SN[it.st]} +${it.gain}</span>${it.k==='dish'?`<button class="btn" data-feed="${it.i}" data-tell="0">몰래 먹이기</button><button class="btn" data-feed="${it.i}" data-tell="1">알리고 먹이기</button>`:`<button class="btn" data-feed="${it.i}" data-tell="0">먹이기</button><span></span>`}</div>`).join('')||'<div class="dd">먹일 음식이 없습니다. 감옥의 히로인을 주방이나 정제소로 보내면 생깁니다</div>'}${S.items.filter(x=>x.k==='heal').map(it=>`<div class="vl" style="grid-template-columns:1fr auto auto"><span>${it.nm}</span><span class="n k">내구 +30 (${u.dur}/${u.durMax})</span><button class="btn" data-heal="${it.i}">먹이기</button></div>`).join('')}${S.items.filter(x=>x.k==='tdrug').map(it=>`<div class="vl" style="grid-template-columns:1fr auto auto"><span>${it.nm}</span><span class="n k">특성 「${it.tr}」</span><button class="btn" data-tdrug="${it.i}">먹이기</button></div>`).join('')}${back}`}
 if(s==='use')return useBox(u,'data-pp="d:file"');
 if(s==='ship')return `<div class="hd"><h1>${u.nm} — 출하</h1><span class="d">육성을 마친 히로인을 판매합니다. 판매한 히로인은 돌아오지 않습니다</span><span class="n d">도축하면 ${N(C.price(S,u,'meat'))} G</span></div><table style="margin-top:8px"><thead><tr><th class="l">판매 용도</th><th class="l">판매처</th><th class="l">값 계산</th><th>값</th><th></th></tr></thead><tbody>${Object.entries(C.SHIP).map(([k,X])=>[k,X,C.shipQuote(S,u,k)]).sort((a,b)=>(b[2].ok?1:0)-(a[2].ok?1:0)).map(([k,X,q])=>{return `<tr class="${q.ok?'':'off'}"><td class="l">${C.shipNm(u,k)}</td><td class="l dd">${X.to}</td><td class="l dd">${q.ok?q.L.map(([n,v])=>n+' '+N(v)).join(' · '):'조건: '+X.need}</td><td class="n ${q.ok?'k':'dd'}">${N(q.g)} G</td><td class="l"><button class="btn ${q.ok?'m':'x'}" data-ship="${k}">판매</button></td></tr>`}).join('')}</tbody></table><div class="pacts"><button class="btn" data-pp="d:file">뒤로</button></div>`;
 if(s==='gear'){const G=u.gear||{},L=S.items.filter(x=>x.k==='gear').sort((a,b)=>b.v-a.v);return `<div class="hd"><h1>${u.nm} — 장비</h1><span class="n d">전투력 ${C.power(u)}</span></div><table style="margin-top:8px"><tbody>${Object.entries(C.GSLOT).map(([k,n])=>`<tr><td class="l d">${n}</td><td class="l">${G[k]?G[k].nm:'<span class="dd">비어 있음</span>'}</td><td class="n k">${G[k]?'+'+G[k].v:''}</td><td class="l">${G[k]?`<button class="btn" data-uneq="${k}">해제</button>`:''}</td></tr>`).join('')}</tbody></table><div class="hd" style="margin-top:12px"><h1 style="font-size:15px">보유 장비</h1></div>${L.length?`<table><tbody>${L.map(it=>`<tr><td class="l d">${C.GSLOT[it.sl]}</td><td class="l">${it.nm}</td><td class="n k">+${it.v}</td><td class="l"><button class="btn" data-eq="${it.i}">장착</button></td></tr>`).join('')}</tbody></table>`:'<div class="dd">보유 장비가 없습니다. 감옥의 히로인을 제철소로 보내면 생깁니다</div>'}${back}`}
 if(s==='lend')return `<div class="hd"><h1>${u.nm} — 연회 · 접대</h1></div><div style="height:8px"></div>${u.t==='o'?'<div class="dd">주황 등급은 연회와 접대에 보낼 수 없습니다</div>':`<button class="vl act" data-lend="banquet"><span>마족 연회</span><span class="dd">다음 날 복귀</span><span class="n">+${N(C.lendPrice(S,u,'banquet'))}</span></button><button class="vl act" data-lend="assoc"><span>협회 접대</span><span class="dd ${u.hate>=40||(u.truth||0)?'r':''}">${u.hate>=40?'사고 발생 확정':(u.truth||0)?'사고 확률 '+[0,10,25,40][u.truth]+'%':'다음 날 복귀'}</span><span class="n">+${N(C.lendPrice(S,u,'assoc'))}</span></button><button class="vl act ${u.obe<50?'off':''}" data-lend="tbook"><span>협회 교보재</span><span class="dd ${u.obe<50?'r':''}">${u.obe<50?'복종 50 필요':'양성소 실습 · 다음 날 복귀'}</span><span class="n">+${N(C.lendPrice(S,u,'tbook'))}</span></button>${Object.entries(C.HILEND).map(([k,H])=>`<button class="vl act ${H.once&&u.deb?'full':''}" data-hl="${k}"><span>${H.nm}</span><span class="dd">${H.days}일 · 내구 −${H.wear}${H.daily?'/일':''}${H.once?' · 한 번뿐':''}</span><span class="n">+${N(C.hiQuote(S,u,k))}${H.daily?'/일':''}</span></button>`).join('')}<div class="dd" style="margin-top:8px">${C.rankOf(S,u)==='예기'?'예기 — 값을 전액 받습니다':'창기 — 지능 70, 복종 50에 못 미쳐 값이 0.4배입니다'}</div>`}${back}`;
 return `<div class="ph"><img src="${P(u.id)}" alt=""><div><span class="lb">숙소</span><div class="nm">${u.nm}</div><div class="fld"><span>등급</span><span><i class="gr ${T(u).cl}"></i>${T(u).nm} · ${u.ty}</span><span>복종</span><span class="n">${Math.round(u.obe)} · ${stageOf(u)}</span><span>호감</span><span class="n">${Math.round(u.aff)}</span><span>현재 상태</span><span>${u.broken?'정신 붕괴':busy?C.left(S,u.busyT)+' 후 완료':'대기 중'}</span><span>정신 정복</span><span class="${C.conq(u)>=80?'k':''}">${C.conq(u)} <span class="dd">· ${C.conqNm(C.conq(u))} · 상한 = 지능 ${Math.round(u.int)}</span></span><span>목표</span><span>${Object.keys(C.GOAL).map(k=>`<button class="btn ${u.goal===k?'m':''}" style="padding:1px 6px;margin:0 3px 2px 0" data-goal="${k}">${C.goalNm(u,k)}</button>`).join('')}</span>${(g=>g?`<span>부족한 조건</span><span>${g.L.map(x=>`<span class="${x.ok?'k':'r'}">${x.n} ${x.c}/${x.t}</span>`).join(' · ')} <span class="dd">· ${g.done?'조건 달성':'약 '+g.days+'일 소요'}${g.k!=='entry'?' · 지금 팔면 '+N(g.g)+' G':''}</span></span>`:'')(C.goalCheck(S,u))}</div></div></div>${(W=>`<div class="kv n" style="margin-top:10px;grid-template-columns:repeat(4,1fr);text-align:center"><span><span class="dd">전투력</span><br>${W.power}</span><span><span class="dd">연회 수입</span><br>${N(W.lend)} G</span><span><span class="dd">마족에게 하사 시</span><br>충성 +${W.bestow}</span><span><span class="dd">마왕에게 상납 시</span><br>공격성 +${W.trib}</span></div>`)(C.worth(S,u))}
 <details class="more" style="margin-top:12px"><summary>자세히 — 몸 · 부위 · 마음 · 팔 곳</summary><div class="fld" style="margin:8px 0 10px">${(k=>`<span>판매 / 보유 비교</span><span><span class="k">${k.sell?k.sell.nm+' '+N(k.sell.g)+' G':'판매처 없음'}</span> <span class="dd">/</span> 마왕성 전력 ${N(k.keep)} <span class="dd">(정복 ×${k.m}) · 다음 층 군자금 ${N(k.chest)} G</span></span>`)(C.sellOrKeep(S,u))}<span>계급</span><span>${C.rankOf(S,u)}${u.pop?` <span class="dd">· 인기 ${u.pop}</span>`:''}</span><span>협회</span><span class="${(u.truth||0)?'r':'dd'}">${C.TRUTH[u.truth||0]}${u.erased?' · 세상이 잊었다':u.erase?` · 영웅 지우기 ${u.erase}/7`:''}</span></div>${Object.keys(SN).map(k=>`<div class="st">${SN[k]}${bar(u.st[k],120)}<span class="n">${u.st[k]}</span></div>`).join('')}<div class="st">내구${bar(u.dur,u.durMax,'k')}<span class="n">${u.dur}</span></div>${Object.keys(PN).map(k=>`<div class="st">${PN[k]}${bar(u.part[k],100,'w')}<span class="n">${u.part[k]}</span></div>`).join('')}${MN.map(([n,k,c])=>`<div class="st" style="grid-template-columns:62px 1fr 34px">${n}${bar(u[k],100,c)}<span class="n">${Math.round(u[k])}</span></div>`).join('')}<div class="dd" style="font-size:11px;margin-top:6px">${C.traits(u).join(' · ')}</div></details>
 <div class="tabs3">${[['use','이용'],['grow','육성'],['out','출하 · 처분']].map(([k,n])=>`<button class="${dtab===k?'on':''}" data-dtab="${k}">${n}</button>`).join('')}</div>${dtab==='use'?arow('data-pp="d:use"','시식','횟수 제한은 없지만 할수록 내구와 지능이 떨어집니다',(u.useN||0)+'번')+(m=>m?arow('data-two="1"','둘이 함께 부르기',m.nm+'와(과) 한방에 부릅니다'+(C.yanRate(S,u)?` · <span class="r">위험 ${Math.round(C.yanRate(S,u)*100)}%</span>`:''),''):'')(C.mateOf(S,u))+(u.t==='o'?'':arow('data-pp="d:lend"','연회 · 접대','연회나 접대에 빌려줍니다. 다음 날 돌아옵니다','+'+N(C.lendPrice(S,u,'banquet'))+' G'))+arow('data-do="entry"',u.entry?'엔트리 해제':'엔트리 등록','작위전에 데려갈 별동대로 등록합니다','전투력 '+C.power(u)):dtab==='out'?(k=>arow('data-pp="d:ship"','출하 (판매)',k.sell?k.sell.nm+' — 지금 가장 비싸게 팔 수 있습니다. 돌아오지 않습니다':'조건을 채운 판매처가 아직 없습니다',k.sell?N(k.sell.g)+' G':''))(C.sellOrKeep(S,u))+arow('data-ngift="1"','귀족에게 선물','귀족에게 선물로 보냅니다. 돌아오지 않습니다','')+arow('data-do="down"','감옥으로 내리기','감옥으로 내려보냅니다. 숙소 자리가 하나 빕니다','','r')+(u.obe>=80?arow('data-die="1"','「죽어」','죽으라고 명령합니다 (복종 80 이상)','','r'):''):arow('data-pp="d:train"','훈련','4시간 동안 전투 능력을 올립니다'+(busy?' (진행 중 · '+C.left(S,u.busyT)+' 남음)':''),'전투력 '+C.power(u))+arow('data-pp="d:cond"','조련','3시간 동안 복종과 마음 수치를 바꿉니다','복종 '+Math.round(u.obe))+arow('data-pp="d:feed"','먹인다','하루에 한 번, 요리나 엑기스를 먹여 능력을 올립니다',u.fed===S.day?'오늘은 이미 먹임':'')+arow('data-pp="d:gear"','장비','장비를 장착하면 전투력이 오릅니다',Object.keys(u.gear||{}).length+' / 3')+arow('data-boost="1"','특훈','높은 능력 두 가지가 5씩 오릅니다 (지금까지 '+(u.boost||0)+'회)',N(C.boostCost(u))+' G')}`}
/* 팝업 한 곳에서 그린다 */
function dpv0(){let b='',w=860;const t=dp.t;
 if(t==='d'){const u=S.dorm.find(x=>x.u===dsel);if(!u){dp=null;return ''}b=dpop(u)}
 else if(t==='led'){const L=C.ledger(S),T=(x,ttl)=>x?`<div style="flex:1"><div class="lb">${ttl} (${x.m+1}번째 달)</div><table><tbody>${x.i.map(([n,v])=>`<tr><td class="l">${n}</td><td class="n k">+${N(v)}</td></tr>`).join('')}${x.o.map(([n,v])=>`<tr><td class="l dd">${n}</td><td class="n r">−${N(v)}</td></tr>`).join('')}<tr><td class="l">남은 것</td><td class="n">${x.net>=0?'+':'−'}${N(Math.abs(x.net))} G</td></tr></tbody></table></div>`:`<div style="flex:1" class="dd">${ttl} — 기록이 없습니다</div>`;b=`<div class="hd"><h1>결산</h1><span class="d">이번 달과 지난달의 수입 · 지출 내역</span><span class="n">마왕성 군자금까지 ${N(Math.max(0,L.need-L.gold))} G 부족</span></div><div style="display:flex;gap:16px;margin-top:8px">${T(L.now,'이번 달')}${T(L.prev,'지난달')}</div>`}
 else if(t==='trib'){const nd=C.quotaNeed(S),left=30-(S.day-1)%30,foe=CFG.foes[Math.min(S.title,4)];b=`<div class="hd"><h1>마왕 상납</h1><span class="d">월말까지 ${left}일</span></div><div class="st" style="grid-template-columns:54px 1fr 70px;margin-top:12px">할당${bar(S.quota.done,nd)}<span class="n">${S.quota.done} / ${nd}</span></div><div class="st" style="grid-template-columns:54px 1fr 70px">공격성${bar(S.aggr,100,'r')}<span class="n r">${S.aggr}</span></div><div class="kv" style="margin-top:8px"><span class="d">상납할 때마다</span><span>마왕의 공격성이 오릅니다 (100이 되면 게임 오버). 히로인 값의 20%가 간수장 경험치로 들어옵니다</span><span class="d">할당을 채우면</span><span class="k">귀족 적의 −10, 결투 허가 획득 (작위전에서 이기면 상대의 재산을 물려받습니다)</span><span class="d">연속</span><span>${S.quota.streak||0}달 연속 달성 · 3달마다 마왕이 병력을 하사합니다</span><span class="d">결투 허가</span><span class="${C.duelOk(S)?'k':'r'}">${C.duelOk(S)?'보유':'없음 — 작위전에서 이겨도 재산을 물려받지 못하고 귀족 적의가 15 오릅니다'}</span><span class="d">할당을 못 채우면</span><span class="r">${foe[0]}의 습격이 ${CFG.quotaLatePenalty}일 앞당겨집니다</span><span class="d">상납 방법</span><span>감옥에서 히로인을 누른 뒤 「마왕에게 상납」을 선택합니다</span></div>`}
 else if(t==='shop')b=`<div class="hd"><h1>구매</h1><span class="n d">자금 ${N(S.gold)} G</span></div><div class="vl" style="grid-template-columns:1fr auto auto;margin-top:10px"><span>마석 <span class="dd">· 마력 훈련 1회</span></span><span class="n">${CFG.stonePrice} G</span><button class="btn" data-buy="stone">구매</button></div><div class="vl" style="grid-template-columns:1fr auto auto"><span>술 <span class="dd">· 부대에 실어 전투에서 사용</span></span><span class="n">120 G</span><button class="btn" data-buyliq="1">구매</button></div>`;
 else if(t==='carry'){const cr=C.carryOf(S);b=`<div class="hd"><h1>데려가는 소모품</h1><span class="d">전장에 데려가 전투 중에 사용하는 히로인입니다</span></div><table style="margin-top:8px"><tbody>${Object.entries(C.CARRY).map(([k,c])=>{const cur=cr[k],u=cur&&[...S.jail,...S.pen].find(x=>x.u===cur);return `<tr><td class="l" style="width:84px">${c.nm}</td><td class="l">${u?`<i class="gr ${T(u).cl}"></i>${u.nm}`:'<span class="dd">없음</span>'}</td><td class="l">${u?`<button class="btn" data-carry="${k}" data-u="${u.u}">해제</button>`:`<button class="btn" data-pp="cpick::${k}">선택</button>`}</td></tr><tr><td></td><td class="l dd" colspan="2" style="font-size:11px;border-top:0;padding-top:0">${c.note}</td></tr>`}).join('')}</tbody></table>`}
 else if(t==='cpick'){const used=Object.values(C.carryOf(S)),L=[...S.pen,...S.jail].filter(x=>!used.includes(x.u)).sort((a,b)=>C.value(a)-C.value(b)).slice(0,10);b=`<div class="hd"><h1>${C.CARRY[dp.a].nm} — 데려갈 히로인 선택</h1><span class="d">감옥과 가축 우리에 있는 히로인</span></div><div style="height:8px"></div>${L.map(x=>`<button class="seat rost" data-carry="${dp.a}" data-u="${x.u}" style="grid-template-columns:1fr auto;width:100%"><span><i class="gr ${T(x).cl}"></i>${x.nm}</span><span class="n dd">${N(C.value(x))} G</span></button>`).join('')||'<div class="dd">감옥에 수감된 히로인이 없습니다</div>'}<div class="pacts"><button class="btn" data-pp="carry">뒤로</button></div>`}
 else if(t==='foe'){const w=C.warInfo(S),B=C.BOSS[Math.min(S.title,4)],D=C.deckOf(S),syn=C.synergy([...D.f,...D.b].map(id=>S.dorm.find(u=>u.u===id)));b=`<div class="hd"><h1>상대 · ${w.foe}</h1><span class="d">${w.def?'방어 — 감옥 구역':'공격 — 영지'}</span></div><div class="fld" style="margin:10px 0 14px"><span>유형</span><span>${B.ty}</span><span>약점</span><span class="k">${B.weak}</span><span>특기</span><span>${B.sp}</span></div><h2 style="font-size:13px;margin:12px 0 4px">시너지 <span class="dd">· 같은 유형이 2마리 이상일 때 발동</span></h2>${Object.entries(C.SYN).map(([k,v])=>`<div class="vl" style="grid-template-columns:44px 1fr auto"><span class="${syn[k]>=2?'k':''}">${k}</span><span class="dd">${v}</span><span class="n ${syn[k]>=2?'k':'dd'}">${syn[k]||0} / 2</span></div>`).join('')}`}
 else if(t==='dm'){const d=(S.demons||[]).find(x=>x.id===dp.a);if(!d){dp=null;return ''}
  if(dp.s==='give')b=`<div class="hd"><h1>${d.nm}에게 하사</h1><span class="d">호감이 높은 히로인일수록 충성이 크게 오릅니다</span></div><div style="height:8px"></div>${S.dorm.map(r=>`<button class="seat rost" data-bestow="${d.id}" data-u="${r.u}" style="grid-template-columns:1fr auto;width:100%"><span><i class="gr ${T(r).cl}"></i>${r.nm}${r.entry?' · 엔트리':''}</span><span class="dd">${T(r).nm}</span></button>`).join('')||'<div class="dd">숙소에 히로인이 없습니다</div>'}<div class="pacts"><button class="btn" data-pp="dm::${d.id}">뒤로</button></div>`;
  else b=`<div class="hd"><h1>${d.nm}</h1><span class="d">${d.noble?'전 귀족 · 직속':'포로'}</span></div><div class="fld" style="margin:10px 0"><span>충성</span><span class="n">${d.loy} · <span class="g">${C.loyStage(d.loy)}</span></span><span>밤</span><span class="dd">${d.loy<50?'저쪽이 주도하려 든다':d.loy<80?'엇비슷해졌다':'간수장이 위다'}</span><span>전선 배치 시</span><span class="n">본대 ×${(1+d.loy/200).toFixed(2)}</span><span>하사한 아이</span><span class="n">${d.gift||0}</span></div><div class="pacts"><button class="btn m" data-night="${d.id}">밤 보내기</button><button class="btn" data-pp="dm:give:${d.id}">하사</button><button class="btn ${d.fief?'m':''}" data-fief="${d.id}">${d.fief?'영지 관리 중':'영지 맡기기'}</button>${d.head?`<span class="dd" style="align-self:center">${C.HEADS[d.head].nm} 자리</span>`:''}</div><table style="margin-top:8px"><tbody>${Object.entries(C.SEATS).map(([k,[n,e]])=>`<tr><td class="l">${n}</td><td class="l dd">${e}</td><td class="l"><button class="btn" data-seat2="${d.id}:${k}" ${d.seat===k?'style="background:var(--tx);color:#000"':''}>${d.seat===k?'임명됨':'임명'}</button></td></tr>`).join('')}</tbody></table>`}
 else if(t==='rm'){const jb=ex=>S.jobs.filter(j=>j.ex===ex),tl=j=>C.left(S,j.end!=null?j.end:(j.done-1)*1440),row=(u,x)=>`<div class="vl" style="grid-template-columns:34px 1fr auto"><img class="th" src="${P(u.id)}" alt=""><span><i class="gr ${T(u).cl}"></i>${u.nm}</span><span class="n dd">${x}</span></div>`,emp='<div class="dd" style="margin:10px 0">배치된 히로인 없음</div>',
   RM={G1:['헌터 협회','히로인이 들어오고 경매로 나가는 곳',`<div class="kv" style="margin:10px 0"><span class="d">관계</span><span class="n">${S.rel}</span><span class="d">카르마</span><span class="n">${Math.floor(S.karma)} / 100</span><span class="d">입하</span><span>매일 자정</span></div>`,[['시세 확인','trade']]],
   G2:['협회 연구소','넘긴 히로인은 돌아오지 않습니다 · 7일 뒤 헬하운드 생산',jb('lab').map(j=>row(j.u,tl(j))).join('')||emp,[['감옥에서 히로인을 보낼 수 있습니다','jail']]],
   11:['주방','고블린 요리장 · 3일 뒤 요리 한 접시',(jb('cook').map(j=>row(j.u,tl(j))).join('')||emp)+`<div class="kv"><span class="d">요리 재고</span><span class="n">${S.items.filter(x=>x.k==='dish').length}</span></div>`,[['감옥에서 히로인을 보낼 수 있습니다','jail'],['아이템','items']]],
   12:['도축장','오크 도축장 · 고기로 바로 판매',`<div class="kv" style="margin:10px 0"><span class="d">고기 시세</span><span class="n ${S.market.meat<0?'r':'k'}">${sg(S.market.meat)}%</span><span class="d">도축장 호감</span><span class="n">${sg(C.favOf(S,'butcher'))} <span class="dd">· 값 ${sg(C.favOf(S,'butcher')/2)}%</span></span></div>`,[['감옥에서 히로인을 보낼 수 있습니다','jail'],['부대','army']]],
   13:['제철소','오우거 대장장 · 용광로에 넣으면 장비 제작',(S.items.filter(x=>x.k==='gear').slice(0,8).map(it=>`<div class="vl" style="grid-template-columns:1fr auto auto"><span>${it.nm}</span><span class="dd">${C.GSLOT[it.sl]}</span><span class="n k">+${it.v}</span></div>`).join('')||emp),[['감옥에서 히로인을 보낼 수 있습니다','jail'],['아이템','items']]],
   14:['엑기스 정제소','리치 연금술사 · 2일 뒤 엑기스 한 병',(jb('ext').map(j=>row(j.u,tl(j))).join('')||emp)+`<div class="kv"><span class="d">엑기스 재고</span><span class="n">${S.items.filter(x=>x.k==='ext').length}</span></div>`,[['감옥에서 히로인을 보낼 수 있습니다','jail'],['아이템','items']]],
   16:['마물 둥지','트롤 대장 · 대여 (다음 날 복귀)',S.out.map(o=>row(o.u,'내구 '+o.u.dur+' → '+(o.u.dur-25))).join('')||emp,[['감옥에서 히로인을 보낼 수 있습니다','jail']]],
   17:['가축 우리','고블린 가축지기 · 주황 등급이 들어오는 곳',(S.pen.slice(0,8).map(u=>row(u,C.weigh(u).kg+' kg')).join('')||emp)+(S.pen.length>8?`<div class="dd">외 ${S.pen.length-8}마리</div>`:''),[['감옥 목록','jail'],['부대 먹이로','army']]],
   31:(()=>{const w=C.warInfo(S),f=CFG.foes[Math.min(S.title,4)];return [`${f[1].split(' ')[0]}령`,`${f[1]} · 선봉 ${f[0]}`,`<div class="kv" style="margin:10px 0"><span class="d">현재 상태</span><span class="${S.pending?'r':''}">${S.pending?'선봉장이 쳐들어왔습니다':S.stage===1?'선봉장을 사로잡았습니다. 귀족 영지를 침공할 수 있습니다':'늦어도 '+S.raidD+'일 뒤에 선봉장이 쳐들어옵니다'}</span><span class="d">승리 시</span><span>${w.def?'선봉장을 사로잡습니다':'작위가 오릅니다'}</span><span class="d">패배 시</span><span class="r">간수장이 쓰러지면 게임 오버</span></div>`,[['편성으로','deck']]]})()}[dp.a];
  b=`<div class="hd"><h1>${RM[0]}</h1><span class="d">${RM[1]}</span></div>${RM[2]}<div class="pacts">${RM[3].map(([n,g],i)=>`<button class="btn ${i?'':'m'}" data-go="${g}">${n}</button>`).join('')}</div>`}
 else if(t==='sor'){const away=(S.sortieT||0)>C.now(S),pl=C.sortiePlan(S);b=`<div class="hd"><h1>약탈</h1><span class="d">${away?'부대가 '+C.left(S,S.sortieT)+' 후 복귀합니다':'지역을 누르면 바로 출격합니다 (6시간 소요)'}</span><span class="n d">보내는 병력 ${N(pl.n)} / ${pl.cap}</span></div><table style="margin-top:8px"><thead><tr><th class="l">지역</th><th class="l">길드 · 잡은 수</th><th>상대</th><th>우리</th><th>잡는 수</th><th>잃는 병력</th><th>카르마</th></tr></thead><tbody>${Object.entries(C.REGION).map(([k,R])=>{const x=C.sortieQuote(S,k);return `<tr ${away?'class="off"':`data-sor="${k}" style="cursor:pointer"`}><td class="l">${R.nm}</td><td class="l d">${R.g}${C.guildOf(S,R.g)?' · '+C.guildOf(S,R.g):''}${C.regOpen(S,k)?'':` <span class="r">· ${C.REGYEAR[k]}년째부터 상대가 약해집니다 (지금은 상대 전력 ×2.5)</span>`}</td><td class="n">${N(x.foe)}</td><td class="n ${x.r>=1?'k':'r'}">${N(x.pw)}</td><td class="n">${x.cap0}</td><td class="n r">${Math.round(x.loss*100)}%</td><td class="n">+${R.k}</td></tr>`}).join('')}</tbody></table>`;w=720}
 else if(t==='heads'){b=`<div class="hd"><h1>시설장</h1><span class="d">협력도가 높으면 물건값을 잘 쳐 주고, 감옥이 공격받을 때 지원군을 보내 줍니다</span></div><table style="margin-top:8px"><thead><tr><th class="l" colspan="2">누구</th><th class="l">어디</th><th class="l">협력</th><th class="l">거래</th></tr></thead><tbody>${Object.entries(C.HEADS).map(([k,H])=>{const c=C.coopOf(S,k);return `<tr data-pp="hd::${k}" style="cursor:pointer"><td class="l" style="width:40px">${npc(FACE[k],34)}</td><td class="l">${H.nm}</td><td class="l d">${H.at}</td><td class="l"><span class="n">${c}</span> <span class="${c>=60?'k':c<20?'r':'dd'}">${C.coopStage(c)}</span></td><td class="n ${C.coopMult(c)>1?'k':C.coopMult(c)<1?'r':'dd'}">${C.coopMult(c)===1?'—':sg(Math.round((C.coopMult(c)-1)*100))+'%'}</td></tr>`}).join('')}</tbody></table><div class="kv" style="margin-top:10px"><span class="d">원군</span><span class="n">전력 +${C.allyPower(S)}</span></div>`}
 else if(t==='hd'){const H=C.HEADS[dp.a],c=C.coopOf(S,dp.a),u=dp.s&&[...S.jail,...S.pen].find(x=>x.u===+dp.s);
  if(u){const q=C.giftScore(S,u,dp.a);b=`<div class="hd"><h1>${H.nm}에게 — ${u.nm}</h1><span class="n ${q.ok?'k':'r'}">${q.score} / 합격 ${q.pass}</span></div><div class="kv n" style="margin:12px 0">${q.L.map(([n,v])=>`<span class="d">${n}</span><span class="${v<0?'r':''}">${sg(v)}</span>`).join('')}</div><p class="${q.ok?'k':'r'}">${q.ok?'합격 — 협력도가 오릅니다':'불합격 — 그 자리에서 먹히고 협력도가 떨어집니다'}</p><div class="pacts"><button class="btn m" data-gift="${dp.a}:${u.u}">선물 보내기</button><button class="btn" data-barter="${dp.a}:${u.u}">넘기고 ${C.BARTER[dp.a].nm}을(를) 받는다</button><button class="btn" data-pp="hd::${dp.a}">뒤로</button></div>`}
  else{const L=[...S.jail,...S.pen].filter(x=>x.t!=='b'&&x.t!=='g').map(x=>[x,C.giftScore(S,x,dp.a)]).sort((a,b)=>b[1].score-a[1].score).slice(0,8);b=`<div style="display:flex;gap:14px;align-items:flex-end">${npc(FACE[dp.a],84)}<div class="hd" style="flex:1"><h1>${H.nm}</h1><span class="d">${H.at}</span><span class="n ${c>=60?'k':c<20?'r':'d'}">협력 ${c} · ${C.coopStage(c)}</span></div></div><div class="st" style="grid-template-columns:54px 1fr 40px;margin-top:12px">협력${bar(c,100,'k')}<span class="n">${c}</span></div><div class="kv n" style="margin-top:8px"><span class="d">시설</span><span>Lv ${C.facLv(S,dp.a)} · 노동 ${C.dispOf(S,dp.a).length}/${C.dispCap(S,dp.a)}</span><span class="d">축일</span><span class="${C.feastOn(S,dp.a)?'k':''}">매달 ${C.FEAST[dp.a]}일${C.feastOn(S,dp.a)?' — 오늘이다 (합격점 +10 · 협력 2배)':''}</span><span class="d">특별 공물</span><span>${(S.spDone||{})[dp.a]?'<span class="dd">바쳤다</span>':`${C.SPECIAL[dp.a].nm} <span class="dd">${C.specialHave(S,dp.a).length}/${C.SPECIAL[dp.a].n} · 협력 +${C.SPECIAL[dp.a].d}</span>`}</span></div>${C.dispOf(S,dp.a).map(d=>`<div class="vl" style="grid-template-columns:34px 1fr auto auto"><img class="th" src="${P(d.u.id)}" alt=""><span><i class="gr ${T(d.u).cl}"></i>${d.u.nm} <span class="dd">내구 ${d.u.dur}</span></span><span class="n k">${C.dispOut(S,d.u,dp.a)} · 일당 ${C.wageOf(S,d.u,dp.a)} G</span><button class="btn" data-recall="${d.u.u}">복귀</button></div>`).join('')}${(S.demons||[]).filter(d=>d.loy>=80||d.head===dp.a).map(d=>`<div class="vl" style="grid-template-columns:1fr auto auto"><span>${d.nm}</span><span class="n dd">충성 ${d.loy}</span><button class="btn ${d.head===dp.a?'m':''}" data-appoint="${dp.a}:${d.id}">${d.head===dp.a?'시설장 해임':'시설장으로 임명'}</button></div>`).join('')}<div class="pacts"><button class="btn" data-bribe="${dp.a}">뇌물 ${N(C.bribeCost(S,dp.a))} G · 협력 +5</button><button class="btn" data-facup="${dp.a}">확장 ${N(C.facCost(S,dp.a))} G</button>${(S.spDone||{})[dp.a]?'':`<button class="btn" data-special="${dp.a}">특별 공물</button>`}<button class="btn" data-pp="heads">목록</button></div><div class="hd" style="margin-top:14px"><h1 style="font-size:15px">선물 보내기</h1><span class="d">주황 · 빨강 등급만 보낼 수 있습니다</span></div>${L.length?`<table><tbody>${L.map(([x,q])=>`<tr data-pp="hd:${x.u}:${dp.a}" style="cursor:pointer"><td class="l" style="width:34px"><img class="th" src="${P(x.id)}" alt=""></td><td class="l"><i class="gr ${T(x).cl}"></i>${x.nm}</td><td class="l dd">${C.traits(x).slice(0,3).join(' · ')}</td><td class="n ${q.ok?'k':'r'}">${q.score} / ${q.pass}</td></tr>`).join('')}</tbody></table>`:'<div class="dd">보낼 수 있는 히로인이 없습니다</div>'}`}}
 else if(t==='gh'){const u=[...S.jail,...S.pen].find(x=>x.u===+dp.a);if(!u){dp=null;return ''}b=`<div class="hd"><h1>${u.nm} — 선물할 시설장 선택</h1><span class="d">${u.t==='b'||u.t==='g'?'파랑 · 금 등급은 시설장에게 선물할 수 없습니다':'점수가 합격점을 넘어야 받아 줍니다'}</span></div><table style="margin-top:8px"><thead><tr><th class="l">시설장</th><th class="l">협력</th><th>점수</th><th>합격점</th></tr></thead><tbody>${Object.entries(C.HEADS).map(([k,H])=>{const q=C.giftScore(S,u,k);return `<tr data-pp="hd:${u.u}:${k}" style="cursor:pointer"><td class="l">${H.nm}</td><td class="l d">${C.coopOf(S,k)} · ${C.coopStage(C.coopOf(S,k))}</td><td class="n ${q.ok?'k':'r'}">${q.score}</td><td class="n">${q.pass}</td></tr>`}).join('')}</tbody></table>`}
 else if(t==='moon'){const M=C.moonOf(S),done=M.got>=M.need,D=(S.demons||[]).filter(d=>!M.who.includes(d.nm)),L=[...S.dorm.map(u=>[u,'숙소']),...S.jail.map(u=>[u,'감옥']),...S.pen.map(u=>[u,'우리'])].sort((a,b)=>C.moonCap(b[0])-C.moonCap(a[0])).slice(0,10);
  b=`<div class="hd"><h1>보름밤</h1><span class="d">${C.moonNm(M.k)} · 앞으로 ${S.moonD+3}밤</span><span class="n ${done?'k':'r'}">${M.got} / ${M.need}</span></div><div class="st" style="grid-template-columns:54px 1fr 90px;margin-top:12px">채움${bar(M.got,M.need,done?'k':'r')}<span class="n">${M.got} / ${M.need}</span></div>${done?'<p class="k" style="margin-top:10px">오늘 밤 필요한 양을 모두 채웠습니다.</p>':`<p class="r" style="margin:10px 0">자정까지 채우지 못하면 간수장이 폭주해 감옥의 히로인이 죽습니다.</p><table><thead><tr><th class="l" colspan="2">상대</th><th class="l">어디</th><th>받아내는 양</th><th class="l">뒤</th></tr></thead><tbody>${D.map(d=>`<tr data-moon="${d.id}" style="cursor:pointer"><td class="l" colspan="2">${d.nm}</td><td class="l d">간수실</td><td class="n">${Math.round(M.need*.6)}</td><td class="l k">사망하지 않음 · 충성 +12</td></tr>`).join('')}${L.map(([u,w])=>{const c=C.moonCap(u),die=c<=M.need-M.got;return `<tr data-moon="${u.u}" style="cursor:pointer"><td class="l" style="width:34px"><img class="th" src="${P(u.id)}" alt=""></td><td class="l"><i class="gr ${T(u).cl}"></i>${u.nm}</td><td class="l d">${w}</td><td class="n">${c}</td><td class="l ${die?'r':'k'}">${die?'사망 예상':w==='숙소'?'생존 예상 · 호감 +15':'생존 예상'}</td></tr>`}).join('')}</tbody></table>`}`;w=680}
 else if(t==='con'){const KS=C.contestList(S),k=KS.includes(dp.s)?dp.s:KS[0],X=C.CONTEST[k],on=C.contestOn(S),done=C.contestDone(S,k),bar=C.contestBar(S),L=[...S.dorm,...S.jail,...S.pen].map(x=>[x,C.contestScore(S,x,k)]).sort((a,b)=>b[1].score-a[1].score).slice(0,10),sel=dp.a&&L.find(x=>x[0].u===+dp.a);
  b=`<div class="hd"><h1>대회</h1><span class="d">10일마다 세 종목이 열리며, 종목마다 1마리씩 출전시킬 수 있습니다</span><span class="n ${on?'k':'d'}">${on?'오늘 열린다':(10-S.day%10)+'일 뒤'}</span></div><div class="pacts">${KS.map(x=>`<button class="btn ${x===k?'m':''}" data-pp="con:${x}:">${C.CONTEST[x].nm}${C.contestDone(S,x)?' ✓':''}</button>`).join('')}</div><div class="kv n" style="margin:10px 0"><span class="d">어디</span><span>${X.at}</span><span class="d">상금</span><span>1등 ${N(X.prize[0])} · 2등 ${N(X.prize[1])} · 3등 ${N(X.prize[2])} · 등외 ${X.prize[3]} G</span><span class="d">출전 시 예상</span><span class="${X.gone?'r':''}">${X.note}</span><span class="d">다른 던전의 출품작</span><span>대략 ${bar-16} ~ ${bar+22}점</span><span class="d">우승</span><span>${Object.entries(S.conWin||{}).map(([a,n])=>C.CONTEST[a].nm+' '+n).join(' · ')||'—'}</span></div>
  ${sel?`<div class="hd"><h1>${sel[0].nm}</h1><span class="n k">${sel[1].score}점</span></div><div class="kv n" style="margin:8px 0">${sel[1].L.map(([n,v])=>`<span class="d">${n}</span><span class="${v<0?'r':''}">${sg(v)}</span>`).join('')}</div><div class="pacts"><button class="btn ${on&&!done?'m':'x'}" data-con="${k}:${sel[0].u}">${done?'출전 완료':on?'이 히로인 출전':'대회 당일에 출전 가능'}</button><button class="btn" data-pp="con:${k}:">뒤로</button></div>`:`<table><thead><tr><th class="l" colspan="2">누구</th><th class="l">어디</th><th>점수</th></tr></thead><tbody>${L.map(([x,q])=>`<tr data-pp="con:${k}:${x.u}" style="cursor:pointer"><td class="l" style="width:34px"><img class="th" src="${P(x.id)}" alt=""></td><td class="l"><i class="gr ${T(x).cl}"></i>${x.nm}</td><td class="l dd">${S.dorm.includes(x)?'숙소':'감옥'}</td><td class="n ${q.score>=bar?'k':''}">${q.score}</td></tr>`).join('')}</tbody></table>`}<div class="dd" style="margin-top:8px">다음 번: ${[0,1,2].map(i=>C.CONTEST[C.CPOOL[((Math.floor((S.day-1)/10)+1)*3+i)%C.CPOOL.length]].nm).join(' · ')}</div>`;w=680}
 else if(t==='ord'){const B=C.orderBoard(S);b=`<div class="hd"><h1>납품 주문</h1><span class="d">7일마다 주문 3건이 들어옵니다. 조건에 맞는 히로인 중 값이 싼 순서로 납품합니다</span><span class="n d">새 주문까지 ${7-(S.day-1)%7}일</span></div>${B.L.map((o,i)=>{const O=C.ORDER[o.k],p=C.orderPick(S,o.k),g=p.ok?O.pay(S,p.L):0;return `<div class="sec" style="margin-top:12px"><div class="hd"><h1 style="font-size:16px">${O.nm}</h1><span class="d">${O.who} · ${O.n}마리</span><span class="n ${p.ok?'k':'r'}">${o.done?'납품 완료':p.ok?'+'+N(g)+' G':'맞는 아이 '+p.have+' / '+O.n}</span></div><div class="dd" style="margin:4px 0">${O.note}${O.assoc?' · 카르마 +'+2*O.n:''}</div>${p.ok&&!o.done?`<div style="display:flex;gap:6px;align-items:center;margin:6px 0">${p.L.map(x=>`<img class="th" src="${P(x.id)}" alt=""><span class="dd">${x.nm}</span>`).join('')}</div><div class="pacts"><button class="btn m" data-ordfill="${i}">납품</button></div>`:''}</div>`}).join('')}${typeof poAll==='function'?poAll():''}`;w=640}
 else if(t==='tags'){const L=S.tags||[];b=`<div class="hd"><h1>헌터증 서랍</h1><span class="n d">${L.length}장</span></div><div style="max-height:64vh;overflow:auto;margin-top:8px"><table><tbody>${L.map(x=>`<tr><td class="l" style="width:34px"><img class="th" src="${P(x.id)}" alt=""></td><td class="l"><i class="gr ${CFG.tier[x.t].cl}"></i>${x.nm}</td><td class="l dd">${md(x.d)} · ${x.how}</td><td class="l d">${x.w}</td></tr>`).join('')||'<tr><td class="l dd">아직 모은 헌터증이 없습니다</td></tr>'}</tbody></table></div>`;w=760}
 else if(t==='cap'){const L=(dp.L||[]).map(i=>[...S.jail,...S.pen].find(u=>u.u===i)).filter(Boolean);b=`<div class="hd"><h1>잡아 온 것 — ${L.length}마리</h1><span class="d">감옥으로 보내기 전에 현장에서 바로 시식할 수 있습니다</span></div><table style="margin-top:8px"><tbody>${L.map(u=>`<tr><td class="l" style="width:34px"><img class="th" src="${P(u.id)}" alt=""></td><td class="l"><i class="gr ${T(u).cl}"></i>${u.nm}</td><td class="l dd">${T(u).nm}${C.traits(u).includes('처녀')?' · 처녀':''}</td><td class="l">${u.useN?`<span class="dd">${u.useN}번</span>`:`<button class="btn m" data-capuse="${u.u}">현장 시식</button>`}</td></tr>`).join('')}</tbody></table><div class="pacts"><button class="btn" data-go="jail">감옥으로 보내기</button></div>`}
 else if(t==='rec'){const h=GD.heroines.find(x=>x.id===dp.a),F=Object.keys((S.seen||{})[dp.a]||{});b=`<div class="hd"><h1>${h?h.name:''} — 회상</h1><span class="n d">${F.length}장</span></div><div style="display:flex;flex-wrap:wrap;gap:6px;max-height:64vh;overflow:auto;margin-top:10px">${F.map(f=>`<img src="cg/${dp.a}/${f}" data-rec="cg/${dp.a}/${f}" alt="" style="width:120px;height:170px;object-fit:cover;border:1px solid var(--ln2);cursor:pointer">`).join('')||'<div class="dd">아직 본 장면이 없습니다</div>'}</div><div class="pacts"><button class="btn" data-pp="dex">도감</button></div>`;w=720}
 else if(t==='dsp'){const u=[...S.jail,...S.pen].find(x=>x.u===+dp.a);if(!u){dp=null;return ''}b=`<div class="hd"><h1>${u.nm} — 노동 보낼 시설 선택</h1><span class="d">일하는 동안 시설에서 산출물이 나옵니다. 마물에게 먹히면 시설이 고기값의 절반을 보상합니다${S.title<1?' · 작위를 얻으면 먹이를 넣어 둘 수 있다':''}</span></div><table style="margin-top:8px"><thead><tr><th class="l">시설</th><th class="l">일</th><th>하루</th><th>먹힘</th><th>포만도</th><th>내구</th><th>칸</th><th></th></tr></thead><tbody>${Object.entries(C.DISP).map(([k,D])=>{const full=C.dispOf(S,k).length>=C.dispCap(S,k);return `<tr ${full?'class="off"':`data-disp="${k}:${u.u}" style="cursor:pointer"`}><td class="l">${C.HEADS[k].at} <span class="dd n">Lv ${C.facLv(S,k)}</span></td><td class="l d">${D[0]}</td><td class="n k">${C.dispOut(S,u,k)} <span class="dd">적성 ×${C.apt(u,k).toFixed(1)} · 일당 ${C.wageOf(S,u,k)} G</span></td><td class="n r">${Math.round(C.eatRisk(S,k)*100)}%/일</td><td class="n">${S.title<1?'—':C.fullAt(S,k)+' · 먹이 '+C.feedAt(S,k).length+'/3'}</td><td class="n r">−${D[2]}</td><td class="n">${C.dispOf(S,k).length}/${C.dispCap(S,k)}</td><td>${S.title>=1?`<button class="btn" data-feedh="${k}:${u.u}">먹이로 넣기</button>`:''}</td></tr>`}).join('')}</tbody></table>`}
 else if(t==='gate'){const q=C.gateQuote(S),AL=S.alien||[],used=S.gateD===S.day;b=`<div class="hd"><h1>던전 약탈</h1><span class="d">게이트를 넘어 다른 던전을 텁니다 (하루 1회)</span><span class="n d">넘은 횟수 ${S.gateN||0}</span></div><div class="kv n" style="margin:12px 0"><span class="d">상대 전력</span><span>${N(q.pw)}</span><span class="d">보내는 전력</span><span class="${q.win?'k':'r'}">${N(q.mine)} <span class="dd">· 병력의 절반</span></span><span class="d">승리 시</span><span>+${N(q.loot)} G · 이종족 포로 하나</span></div><div class="pacts"><button class="btn m" ${used?'disabled':''} data-gate="1">${used?'오늘은 이용 불가':'출격'}</button></div><div class="hd" style="margin-top:14px"><h1 style="font-size:15px">포로방</h1><span class="n d">${AL.length} / ${C.alienCap(S)}</span><span class="d">이종족 포로는 팔거나 먹을 수 없습니다. 조련하거나 마왕 전속으로 보낼 수 있습니다</span></div>${AL.length?`<table><tbody>${AL.map(a=>`<tr><td class="l">${a.nm}</td><td class="l"><span class="n">${a.obe}</span> <span class="dd">복종</span></td><td class="l"><button class="btn m" data-ause="${a.i}">시식${a.n?' ('+a.n+'회)':''}</button><button class="btn" data-atame="${a.i}">조련</button><button class="btn" data-asend="${a.i}">마왕 전속으로 · 공격성 −${5+Math.round(a.obe*.15)}</button></td></tr>`).join('')}</tbody></table>`:'<div class="dd">비어 있음</div>'}`;w=680}
 else if(t==='castle'){const q=C.castleQuote(S);b=`<div class="hd"><h1>마왕성 — ${q.f+1}층</h1><span class="d">패배하면 게임 오버입니다. 구매한 병사는 마왕 소속이라 이 전투에 쓸 수 없습니다</span></div><div class="kv n" style="margin:12px 0"><span class="d">연구소에서 낸 병사 · 늑대인간</span><span>${N(q.own)}</span><span class="d">엔트리 <span class="dd">마음까지 ×2 · 말 들음 ×1 · 몸뿐 ×${q.f>=2?0:.5}</span></span><span>${N(q.deck)}</span>${C.comboOf(S).L.map(x=>`<span class="d k">${x}</span><span></span>`).join('')}<span class="d">간수장</span><span>${N(q.me)}</span><span class="d">공범 시설장 · 충성 80 마족</span><span>${N(q.ally+q.dem)}</span><span class="d">군자금</span><span class="${S.gold>=C.warChest(q.f)?'':'r'}">${N(C.warChest(q.f))} G</span><span class="d">우리</span><span class="${q.mine>=q.pw?'k':'r'}" style="font-size:18px">${N(q.mine)}</span><span class="d">이 층${q.won?` <span class="k">마음까지 떨어진 아이 ${q.won}마리 −${Math.min(5,q.won)*6}%</span>`:''}</span><span style="font-size:18px">${N(q.pw)}</span></div><table style="margin-bottom:10px"><tbody>${S.dorm.filter(u=>u.entry).map(u=>{const c=C.conq(u);return `<tr><td class="l">${u.nm}</td><td class="n">정신 정복 ${c}</td><td class="l ${c>=80?'k':c>=50?'':'r'}">${C.conqNm(c)}</td></tr>`}).join('')||'<tr><td class="l dd">등록된 엔트리가 없습니다. 숙소에서 정신까지 정복한 히로인을 등록해 주세요</td></tr>'}</tbody></table><div class="pacts"><button class="btn ${q.mine>=q.pw?'m':'x'}" data-castle="1">${S.title<5?'공작을 꺾어야 열립니다':'도전'}</button></div>`}
 else if(t==='dex'){const D=S.dex||{},H=GD.heroines.filter(h=>D[h.id]&&h.name&&h.portrait);b=`<div class="hd"><h1>도감</h1><span class="n d">${H.length} / ${GD.heroines.filter(h=>h.name&&h.portrait).length}</span></div><div style="max-height:62vh;overflow:auto;margin-top:8px"><table><tbody>${H.map(h=>`<tr data-pp="rec::${h.id}" style="cursor:pointer"><td class="l" style="width:34px"><img class="th" src="${P(h.id)}" alt=""></td><td class="l">${h.name} <span class="dd n">${Object.keys((S.seen||{})[h.id]||{}).length}장</span></td><td class="l dd">${Object.entries(D[h.id]).filter(([k])=>k!=='in').map(([k,n])=>(C.DEXK[k]||k)+(n>1?' '+n:'')).join(' · ')||'—'}</td><td class="n">${D[h.id].in||0}</td></tr>`).join('')}</tbody></table></div>`;w=680}
 else if(t==='ev'&&S.event.t==='month'){const M=C.MONTH[S.event.i];b=`<div class="hd"><h1>${M.nm}</h1><span class="d">${md(S.day)}</span></div><p style="margin:16px 0;font-size:15px;line-height:1.8">${M.t}</p><div class="pacts"><button class="btn m" data-mev="yes">${M.yes}</button><button class="btn" data-mev="no">${M.no}</button></div>`}
 else if(t==='ev'&&S.event.t==='fdef'){const e=S.event,H=C.HEADS[e.hk];b=`<div class="hd"><h1>${H.at} — 습격받았다</h1><span class="d">${H.nm} · 협력 ${C.coopOf(S,e.hk)}</span>${(e.by||[]).length?`<span class="gal sm">${e.by.map(g=>crest(g)).join('')}${e.by.length>1?'<em class="n">연합</em>':''}</span>`:''}</div><div class="kv n" style="margin:14px 0"><span class="d">상대 전력</span><span>${N(e.pw)}</span><span class="d">보낼 수 있는 전력</span><span>${N(Math.round(Object.keys(C.TROOP).reduce((a,k)=>a+(S.troops[k]||0)*C.TROOP[k].p,0)*.3))} <span class="dd">· 병력의 30%</span></span></div><div class="pacts"><button class="btn m" data-fdef="send">지원군 보내기</button><button class="btn x" data-fdef="no">보내지 않기</button></div>`}
 else if(t==='ev'){const e=S.event,E=C.envOf(e.i);b=`<div class="hd"><h1>${E.nm}</h1><span class="d">${md(S.day)}</span></div><div style="display:flex;gap:16px;margin:16px 0"><img src="cg/x_envoy/${EVIMG[e.i]||'EV_look_1'}.webp" alt="" onerror="this.style.display='none'" style="width:180px;height:250px;object-fit:cover;border:1px solid var(--ln2)"><p style="font-size:15px;line-height:1.8">${E.t}</p></div><div class="pacts">${E.fix?'<button class="btn m" data-ev="ok">확인</button>':'<button class="btn m" data-ev="hear">거래 제안 듣기</button><button class="btn x" data-ev="kill">고문 후 처형</button>'}</div>`}
 else if(t==='q'){const q=C.quests(S).find(x=>x.id===dp.a),W={q1:['jail','감옥에서 주방으로 보내거나 부대 병영에 넣기'],q2:['jail','감옥 → 아이 → 보낸다 → 대여'],q3:['dorm','숙소 → 아이 → 조련'],q4:['jail','감옥 → 아이 → 보낸다 → 고기'],q5:['army','부대 화면 → 병영에 넣기 또는 지금 먹이기']}[q.id]||['hub',''];
  b=`<div class="hd"><h1>${q.main?'주 의뢰':'의뢰'}</h1><span class="d">${q.from||''}</span></div><p style="margin:14px 0 10px;font-size:15px">${q.nm}</p><div class="st" style="grid-template-columns:54px 1fr 70px">진행${bar(q.have,q.need,'k')}<span class="n">${q.have} / ${q.need}</span></div><div class="kv" style="margin-top:8px"><span class="d">보수</span><span>${q.rw||'—'}</span><span class="d">진행 장소</span><span>${W[1]}</span></div><div class="pacts"><button class="btn m" data-go="${W[0]}">바로 가기</button></div>`}
 else if(t==='in'){const L=(dp.L||[]).filter(x=>[...S.jail,...S.pen].some(y=>y.u===x.u)&&!x.sorted);const u=L[0];if(!u){dp=null;return ''}if(!u.insp)C.inspect(S,u.u);const img=codeCG(u.id,['UH4_check','KD0f_kneel','KD5','KD8','KD10'])||anyCG(u.id,['intake'])||P(u.id),full=S.dorm.length>=C.dormCap(S);w=720;b=`<div class="hd"><h1>신체검사</h1><span class="d">협회에서 새로 들어온 히로인입니다 · 남은 ${L.length}마리</span></div><div style="display:flex;gap:16px;margin:12px 0"><img src="${img}" alt="" style="width:300px;height:400px;object-fit:cover;border:1px solid var(--ln2)"><div style="flex:1"><div style="font-size:18px"><i class="gr ${T(u).cl}"></i>${u.nm}</div><div class="d" style="margin:4px 0 10px">${T(u).nm}</div><div class="kv"><span class="d">특성</span><span>${C.traits(u).join(' · ')||'—'}</span></div><div class="kv"><span class="d">값</span><span class="n">${N(C.value(u))} G</span></div><div class="kv"><span class="d">내구 · 지능</span><span class="n">${Math.round(u.dur)} · ${Math.round(u.int)}</span></div><div class="kv"><span class="d">지금 도축하면</span><span class="n">${N(C.price(S,u,'meat'))} G</span></div></div></div><div class="pacts"><button class="btn m" data-in3="dorm:${u.u}" ${full?'disabled':''}>숙소로 보내기 (${S.dorm.length}/${C.dormCap(S)})</button><button class="btn m" data-in3="jail:${u.u}">감옥으로 보내기</button><button class="btn r" data-in3="meat:${u.u}">도축</button><button class="btn x" data-in3="all:0">남은 히로인 전부 감옥으로</button></div>`}
 else if(t==='flv'){const on='style="background:var(--tx);color:#000"';b=`<div class="hd"><h1>급식</h1><span class="n d">하루 ${C.feedCost(S)} G</span></div><table style="margin-top:8px"><tbody>${[['jail','감옥',S.jail.length],['pen','가축 우리',S.pen.length]].map(([w,n,c])=>`<tr><td class="l">${n} <span class="dd n">${c}마리</span></td><td class="l">${C.FEEDLV.map((L,i)=>`<button class="btn" data-flv="${w}:${i}" ${C.feedLv(S,w)===L?on:''}>${L.nm}</button>`).join('')}</td><td class="l">${C.FEEDKIND.map((K,i)=>`<button class="btn" data-fk="${w}:${i}" ${C.feedKind(S,w)===K?on:''} title="${K.meal?Object.entries(C.OGX[K.meal].d).map(([k,v])=>C.ORGANS[k].nm+' '+v).join(' · ')+' (끼니마다)':''}">${K.nm}</button>`).join('')}</td><td class="n ${C.feedLv(S,w).day[w]<0?'r':'k'}">살 ${(x=>(x>0?'+':'−')+Math.abs(x).toFixed(2))(C.feedLv(S,w).day[w])} kg/일</td></tr>`).join('')}</tbody></table>`}
 else if(t==='blog'){b=`<div class="hd"><h1>싸움 기록</h1></div><div style="max-height:60vh;overflow:auto;margin-top:8px">${S.B?[...S.B.log].reverse().slice(0,40).map(x=>`<p class="d" style="font-size:12px;margin:4px 0">${x}</p>`).join(''):''}</div>`}
 else if(t==='ord'){const B=S.B;b=`<div class="hd"><h1>명령</h1><span class="d">${B.orders} / 3</span></div><div style="height:8px"></div>${[['swap','교대','선택한 예비 인원을 전열에 올립니다'],['focus','집중','전원 공격 +20%'],['liquor','술','2턴 공격 +15% · 사기 +10'],['ration','비상식량',B.carry.ration?'데려온 히로인을 병사에게 먹입니다 · 3턴간 엄호 공격':'데려온 아이 없음'],['shield','방패로 쓰기','선택한 히로인이 이번 턴 공격을 대신 맞습니다'],['retreat','퇴각','후퇴']].map(o=>`<button class="vl act" data-ord="${o[0]}"><span class="${o[0]==='retreat'?'r':''}">${o[1]}</span><span class="dd">${o[2]}</span><span></span></button>`).join('')}`}
 if(t==='d'){const u=S.dorm.find(x=>x.u===dsel);if(u)return hpw(u,b,'data-ppbg="1"','data-pp=""',P(u.id))}return `<div class="mdl" data-ppbg="1"><div class="mbox" style="width:min(${w}px,100%)">${b}<div class="pacts"><button class="btn" data-pp="">닫기</button></div></div></div>`}

/* ── 거래 ── */
function trade(){const nd=C.quotaNeed(S);
 return `<div class="led" style="grid-template-columns:1fr"><section class="sheet"><div class="hd"><h1>시세</h1><span class="d">많이 판 품목은 시세가 내려가고, 한동안 팔지 않으면 다시 오릅니다</span><button class="btn" data-pp="trib" style="margin-left:auto">상납 ${S.quota.done} / ${nd}</button></div>
 <table><thead><tr><th class="l">출하처</th><th class="l">상대</th><th>시세</th><th class="l"></th><th class="l">부가 효과</th></tr></thead><tbody>${Object.entries(CFG.exits).map(([k,E])=>`<tr><td class="l">${E.nm}</td><td class="l d">${E.to}</td><td class="n ${S.market[k]<0?'r':S.market[k]>0?'k':'d'}">${sg(S.market[k])}%</td><td class="l" style="width:160px">${bar(50+S.market[k]*.8,100,S.market[k]<0?'r':'k','<u style="left:50%"></u>')}</td><td class="l d">${E.note}</td></tr>`).join('')}</tbody></table></section></div>`}

/* ── 훈련실 · 조련실 ── */
const SN={str:'근력',vit:'체력',mag:'마력',agi:'민첩',spi:'정신'},PN={mouth:'입',breast:'가슴',vag:'질',anal:'항문'};
function pick(title,form,sub){if(!S.dorm.find(u=>u.u===dsel))dsel=S.dorm[0]?S.dorm[0].u:null;
 return `<div class="hd"><h1>${title}</h1><span class="n d">${C.clock(S)}</span><span class="d">${sub}</span><span class="form lb">${form}</span></div>
 ${S.dorm.length?`<div class="pick">${S.dorm.map(r=>`<button class="${r.u===dsel?'on':''} ${r.busy?'busy':''}" data-d="${r.u}"><img src="${P(r.id)}" alt=""><span>${r.nm}</span><small>${r.busy?'오늘 끝':r.broken?'정신 붕괴':'전투력 '+C.power(r)}</small></button>`).join('')}</div>`:'<p class="d" style="margin-top:20px">숙소에 히로인이 없습니다. 감옥에서 키울 히로인을 올려 주세요.</p>'}`}
function ufile(u){return `<aside class="file"><div class="ph"><img src="${P(u.id)}" alt=""><div><span class="lb">숙소</span><div class="nm">${u.nm}</div><div class="fld"><span>등급</span><span><i class="gr ${T(u).cl}"></i>${T(u).nm} · ${u.ty}</span><span>전투력</span><span class="n">${C.power(u)}</span><span>연회 · 접대</span><span class="n">${u.t==='o'?'불가':N(C.lendPrice(S,u))+' G'}</span><span>훈련 한계</span><span class="n">${CFG.cap[u.t]}</span><span>복종 단계</span><span>${stageOf(u)}</span><span>특성</span><span>${C.traits(u).join(' · ')}</span></div><div style="margin-top:10px">${u.broken?'<span class="stamp">정신 붕괴</span>':u.entry?'<span class="stamp g">엔트리 · 결전용</span>':'<span class="stamp d">소모품</span>'}</div></div></div>
 <div class="sec"><h2>몸</h2>${Object.keys(SN).map(k=>`<div class="st">${SN[k]}${bar(u.st[k],120)}<span class="n">${u.st[k]}</span></div>`).join('')}<div class="st">내구${bar(u.dur,u.durMax,'k')}<span class="n">${u.dur}</span></div></div>
 <div class="sec"><h2>부위</h2>${Object.keys(PN).map(k=>`<div class="st">${PN[k]}${bar(u.part[k],100,'w')}<span class="n">${u.part[k]}</span></div>`).join('')}</div>
 <div class="sec"><h2>마음</h2>${[['복종','obe','c'],['수치심','shame',''],['공포','fear','r'],['협회 증오','hate',''],['호감','aff','g'],['지능','int','']].map(([n,k,c])=>`<div class="st" style="grid-template-columns:62px 1fr 34px">${n}${bar(u[k],100,c)}<span class="n">${Math.round(u[k])}</span></div>`).join('')}</div></aside>`}
const trow=u=>k=>{const t=C.TRAIN[k],p=C.trainPrev(u,k),v=t.st?u.st[t.st]:u.part[t.pt],mx=t.st?150:100;return `<tr><td class="l">${t.nm}</td><td class="l" style="width:220px">${bar(v,mx,t.st?'':'w',`<b style="left:${v/mx*100}%;width:${p.gain/mx*100}%"></b>`)}</td><td class="n">${v} <span class="k">→ ${Math.min(mx,v+p.gain)}</span></td><td class="n k">+${p.gain}</td><td class="n ${p.durUp?'k':'dd'}">${p.durUp?'내구 +'+p.durUp:'—'}</td><td class="n ${p.stone?'r':'dd'}">${p.stone?'마석 1개':'—'}</td><td class="l d">${p.shame?'수치심 −3 · 연회 · 접대 값 ↑':''}</td><td class="l"><button class="btn" data-tr="${k}">훈련 시작</button>${t.pt&&['vag','anal'].includes(t.pt)&&u.part[t.pt]>=100&&!(u.ext||{})[t.pt]?`<button class="btn" data-ext="${t.pt}">확장 (상한 150)</button>`:''}</td></tr>`};
function train(){return dorm();const head=pick('훈련실','양식 T-03','전투 훈련 · 히로인 1마리당 하루 1회 · 체력 훈련은 내구(상한 200)도 올립니다'),u=S.dorm.find(x=>x.u===dsel);if(!u)return `<div class="led" style="grid-template-columns:1fr"><section class="sheet">${head}</section></div>`;
 return `<div class="led"><section class="sheet">${head}
 <table style="margin-top:18px"><thead><tr><th class="l">전투 훈련</th><th class="l"></th><th>지금 → 뒤</th><th>오름</th><th>값</th><th>비용</th><th class="l"></th><th class="l"></th></tr></thead><tbody>${['str','vit','agi','mag'].map(trow(u)).join('')}</tbody>
</table>
 <p class="dd" style="margin-top:16px;font-size:12px">값이 높을수록 덜 오른다. 등급마다 한계가 있다 (주황 45 · 범용 60/75/90 · 네임드 120 · 초월 150) — 훈련은 네임드와 초월에 쓰는 것이다. 정신은 훈련으로 안 오른다 — 조련실(무기 손질)과 호감으로만. 마력 훈련은 마석 1개를 쓴다 (가진 마석 ${C.stoneN(S)}개).</p></section>${ufile(u)}</div>`}
const MN=[['복종','obe','c'],['수치심','shame',''],['공포','fear','r'],['협회 증오','hate',''],['호감','aff','g'],['지능','int','']];
const stageOf=u=>u.obe>=80?'절대':u.obe>=50?'순종':u.obe>=20?'복종':'미조련';
function cond(){if(sc){const u=S.dorm.find(x=>x.u===sc.u);if(!u){sc=null}else return scene(u)}cur='dorm';return dorm();
 const head=pick('조련실','양식 C-04','과정을 고르면 조련 장면이 시작되고, 장면이 끝날 때 결과가 적용됩니다'),u=S.dorm.find(x=>x.u===dsel);if(!u)return `<div class="led" style="grid-template-columns:1fr"><section class="sheet">${head}</section></div>`;
 return `<div class="led"><section class="sheet">${head}
 <table style="margin-top:18px"><thead><tr><th class="l">과정</th><th class="l">내용</th><th>비용</th><th class="l">선택지</th><th class="l"></th></tr></thead><tbody>
 ${Object.entries(C.COND).map(([k,c])=>{const no=C.condBlock(S,u,k)||((u.busyT||0)>C.now(S)?`아직 ${C.left(S,u.busyT)} 남았다`:'');return `<tr class="${no?'off':''}"><td class="l" style="white-space:nowrap">${c.danger?'<span class="r">':''}${c.nm}${c.danger?'</span>':''}</td><td class="l d">${c.sub}</td><td class="n">${C.condCost(S,u,k)} G</td><td class="l dd">${c.ch.map(x=>x.tone).join(' / ')}</td><td class="l">${no?`<span class="dd">${no}</span>`:`<button class="btn" data-sc="${k}">시작</button>`}</td></tr>`}).join('')}</tbody></table>
 <table style="margin-top:22px"><thead><tr><th class="l">복종 단계</th><th class="l">쓸 수 있는 곳</th></tr></thead><tbody>${[['미조련','0–19','방패 · 비상식량 · 미끼만'],['복종','20–49','전투 보조'],['순종','50–79','전투 (덱에 넣는다) · 전투력 +10%'],['절대','80–100','명령 한마디로 처분 · 전투력 +25% · 충성 마무리']].map(r=>`<tr class="${stageOf(u)===r[0]?'sel':''}"><td class="l">${r[0]} <span class="dd n">${r[1]}</span></td><td class="l d">${r[2]}</td></tr>`).join('')}</tbody></table>
 <p class="dd" style="margin-top:16px;font-size:12px">절대복종에 이르는 방법은 두 가지입니다. 「인격 지우기」는 빠르고 싸지만 텅 빈 물건이 됩니다. 「훈육 + 의존 심기 + 충성 마무리」는 느리고 비싸지만 마음이 남습니다. 전투 덱에는 뒤쪽 방법으로 키운 히로인만 넣을 수 있습니다.</p></section>${ufile(u)}</div>`}
/* 場面の絵：その子のダンジョン内のCG（入荷・給食・贈り物・教材）。無ければダンジョンの背景 */
function sceneCG(u,k){const h=GD.heroines.find(x=>x.id===u.id),ks=Object.keys(C.COND),c=C.COND[k];for(const g of c.cg){const L=h&&h.cg&&h.cg[g];if(L&&L.length)return `cg/${u.id}/${L[g==='intake'?ks.indexOf(k)%L.length:0]}.webp`}return 'cg/x_bg/BG40.webp'}
function scene(u){const c=C.COND[sc.k],R=sc.R,n=c.scene.length;let body,side='';
 if(!R&&sc.step<n)body=`<div class="who">${c.nm}<span class="dd"> · ${u.nm} · ${stageOf(u)}</span></div><p>${c.scene[sc.step]}</p><div class="ctl"><button class="btn" data-next="1">다음</button></div>`;
 else if(!R){body=`<div class="who">${c.nm}<span class="dd"> · 어떻게 할까</span></div><p class="d">${c.scene[n-1]}</p>`;side=`<div class="ch">${c.ch.map((x,i)=>`<button data-pick="${i}"><span class="n dd">${i+1}</span>${x.t}<small>${x.tone}</small>${typeof fxPick==='function'?fxPick(u,sc.k,i):''}</button>`).join('')}</div>`}
 else if(R.cancel){sc=null;return cond()}
 else{const ch=c.ch[R.ci];body=`<div class="who">${u.nm}<span class="dd"> · ${C.temper(u)}</span></div><p>${ch.erase?'문이 닫힌다. 며칠 뒤, 문을 열었을 때 그 아이는 눈을 뜬 채 아무것도 보고 있지 않았다.':C.condLine(u,sc.k,R.ci)}</p>${R.stage?`<p class="g">${R.stage.line}</p>`:''}${R.novel?`<p class="g">${R.novel}</p>`:''}`;
  side=`<div class="res"><h2>결과 <span class="dd">· ${c.nm} — ${ch.t}</span></h2>${MN.map(([nm,k,cl])=>{const a=R.before[k],b=R.after[k],d=Math.round(b-a);return `<div class="st" style="grid-template-columns:62px 1fr 78px">${nm}${bar(Math.min(a,b),100,cl,d?`<b class="${d<0?'neg':''}" style="left:${Math.min(a,b)}%;width:${Math.abs(d)}%"></b>`:'')}<span class="n">${Math.round(b)} ${d?`<span class="${d>0?'k':'r'}">${sg(d)}</span>`:''}</span></div>`}).join('')}
  ${R.stage?`<div class="al-row info"><i></i><span>복종 단계 상승 → <b>${R.stage.nm}</b></span><span></span></div>`:''}${R.notes.map(t=>`<div class="al-row"><i></i><span>${t}</span><span></span></div>`).join('')}
  <div class="kv" style="margin-top:8px"><span class="d">비용</span><span class="n">−${R.cost} G</span><span class="d">전투력</span><span class="n">${C.power(u)}</span></div><button class="btn m" data-scend="1" style="width:100%;margin-top:12px">돌아가기</button></div>`}
 return `<div class="vn"><img class="bgb" src="${sceneCG(u,sc.k)}" onerror="this.src='cg/x_bg/BG40.webp'" alt=""><img class="bgi" src="${sceneCG(u,sc.k)}" onerror="this.src='cg/x_bg/BG40.webp'" alt=""><div class="shade"></div><div class="love"><span class="lb">${u.nm}</span><span class="n">복종 ${Math.round(u.obe)}</span><span class="n g">호감 ${Math.round(u.aff)}</span><span class="dd">${C.traits(u).join(' · ')}</span></div>${side}<div class="box">${body}</div>${typeof ovl3==='function'?ovl3(u,R):''}</div>`}
function items(){const IT=S.items,grp={dish:'요리',ext:'엑기스',stone:'마석',gear:'장비',heal:'약',tdrug:'약'};
 return `<div class="led" style="grid-template-columns:1fr"><section class="sheet"><div class="hd"><h1>아이템</h1><span class="n d">${IT.length}</span><button class="btn" data-pp="shop" style="margin-left:auto">구매</button></div>
 ${IT.length?`<table><thead><tr><th class="l">품목</th><th class="l">종류</th><th class="l">사용 효과</th><th>판매가</th><th class="l"></th></tr></thead><tbody>${IT.map(it=>`<tr><td class="l">${it.t?`<i class="gr ${CFG.tier[it.t].cl}"></i>`:''}${it.nm}</td><td class="l d">${grp[it.k]||'술'}</td><td class="l ${it.st?'k':'dd'} n">${it.k==='gear'?C.GSLOT[it.sl]+' +'+it.v+(it.up?' (벼림 '+it.up+')':''):it.st?SN[it.st]+' +'+it.gain:it.k==='stone'?'마력 훈련 1회':'—'}</td><td class="n">${N(it.g)}</td><td class="l">${it.k==='gear'?`<button class="btn" data-rf="${it.i}">강화 ${N(1000*(it.up+1))} G</button>`:''}<button class="btn" data-sell="${it.i}">판매</button></td></tr>`).join('')}</tbody></table>`:'<p class="d" style="margin-top:20px">보유한 아이템이 없습니다. 감옥의 히로인을 주방이나 정제소로 보내면 여기에 들어옵니다.</p>'}</section></div>`}

/* ── 암시장 ── */
let bmc='girl';
function bmv(){const B=C.bmOf(S,GD),cats={...C.BMCAT,sell:'판다'},L=B.L.filter(o=>o.c===bmc),J=[...S.jail,...S.pen];
 return `<div class="led" style="grid-template-columns:190px 1fr"><aside class="side" style="border-right:1px solid var(--ln);border-left:0"><section><h2>암시장</h2>${Object.entries(cats).map(([k,n])=>`<button class="vl act" data-bmc="${k}" style="grid-template-columns:1fr auto;width:100%;${bmc===k?'background:var(--tx);color:#000':''}"><span>${n}</span><span class="n">${k==='sell'?J.length:B.L.filter(o=>o.c===k).length}</span></button>`).join('')}</section><section><div class="kv n"><span class="d">자금</span><span>${N(S.gold)} G</span><span class="d">새 물건</span><span>${5-(S.day-1)%5}일 뒤</span><span class="d">조련약</span><span>${S.condBuff||0}번</span><span class="d">멍약</span><span>${S.intKeep>=S.day?S.intKeep-S.day+1+'일':'—'}</span><span class="d">다른 던전</span><span class="${S.gateSold?'r':''}">+${Math.round((S.gateSold||0)/60*100)}%</span></div></section></aside>
 <section class="sheet"><img src="cg/x_bg/BM_market.webp" alt="" onerror="this.style.display='none'" style="width:100%;height:220px;object-fit:cover;border:1px solid var(--ln2);margin-bottom:14px;display:block"><div class="hd"><h1>${cats[bmc]}</h1><span class="d">${bmc==='sell'?'값의 절반을 받습니다. 카르마는 오르지 않지만 판 만큼 다른 던전이 강해집니다':bmc==='girl'&&S.title<2?'네임드는 백작부터 제값':''}</span></div>
 ${bmc==='sell'?(J.length?`<table><thead><tr><th class="l" colspan="2">이름</th><th class="l">등급</th><th>값어치</th><th>암시장 값</th><th></th></tr></thead><tbody>${J.map(u=>`<tr><td class="l" style="width:34px"><img class="th" src="${P(u.id)}" alt=""></td><td class="l"><i class="gr ${T(u).cl}"></i>${u.nm}</td><td class="l d">${T(u).nm}</td><td class="n dd">${N(C.value(u))}</td><td class="n">${N(C.bmSellQuote(S,u))} G</td><td class="l"><button class="btn" data-bmsell2="${u.u}">판매</button></td></tr>`).join('')}</tbody></table>`:'<p class="d" style="margin-top:20px">판매할 히로인이 없습니다.</p>')
 :L.length?`<table><thead><tr><th class="l" colspan="2">물건</th><th class="l">쓰임</th><th>값</th><th></th></tr></thead><tbody>${L.map(o=>`<tr class="${S.gold<o.g?'off':''}"><td class="l" style="width:34px">${o.k==='girl'?`<img class="th" src="${P(o.id)}" alt="">`:''}</td><td class="l">${o.k==='girl'?`<i class="gr ${CFG.tier[o.t].cl}"></i>`:''}${o.nm}</td><td class="l dd">${o.note}</td><td class="n">${N(o.g)} G</td><td class="l"><button class="btn" data-bmbuy="${o.i}">구매</button></td></tr>`).join('')}</tbody></table>`:'<p class="d" style="margin-top:20px">모두 팔렸습니다. 새 물건이 들어올 때까지 기다려 주세요.</p>'}</section></div>`}
/* ── 간수실 ── */
function wroom(){const me=S.me,D=S.demons||[];
 return `<div class="led" style="grid-template-columns:1fr"><section class="sheet"><div class="hd"><h1>간수실</h1><span class="n g">간수장 Lv ${me.lv}</span><span class="d">${CFG.titles[S.title]}</span></div>
 <div class="st" style="grid-template-columns:54px 1fr 110px;max-width:560px;margin-top:14px">경험치${bar(me.exp,C.need(me.lv),'g')}<span class="n">${N(me.exp)} / ${N(C.need(me.lv))}</span></div>
 ${(m=>`<div class="hd" style="margin-top:22px"><h1 style="font-size:16px">능력</h1><span class="n ${m.pt?'k':'d'}">남은 점수 ${m.pt}</span><span class="d">약탈 병력 ${C.sortieCap(S)}</span></div><table style="max-width:560px"><tbody>${Object.entries(C.MEST).map(([k,n])=>`<tr><td class="l">${n}</td><td class="n">${m.st[k]}</td><td class="l dd">${{lead:'약탈 병력 +5',talk:'협회 쪽 값 +0.2%',spi:'보름밤에 필요한 양 −',vit:'체력',str:'공격',agi:'선공',mag:'먹어서 얻는 양'}[k]}</td><td class="l">${m.pt?`<button class="btn" data-mest="${k}">+1</button>`:''}</td></tr>`).join('')}</tbody></table>`)(C.meOf(S))}
 <div class="hd" style="margin-top:22px"><h1 style="font-size:16px">스킬</h1><span class="n ${C.skPt(S)?'k':'d'}">남은 점수 ${C.skPt(S)}</span>${(S.me.blood||[]).length?`<span class="d">피의 기억 — ${S.me.blood.join(' · ')}</span>`:''}</div><table><tbody>${Object.entries(C.SKILL).map(([k,[g,n,e]])=>`<tr><td class="l d" style="width:60px">${g}</td><td class="l">${n}</td><td class="n">${C.sk(S,k)} / 3</td><td class="l dd">${e}</td><td class="l">${C.skPt(S)&&C.sk(S,k)<3?`<button class="btn" data-sk="${k}">+1</button>`:''}</td></tr>`).join('')}</tbody></table>
 <div class="hd" style="margin-top:26px"><h1 style="font-size:16px">곁에 둔 마족</h1><span class="n d">${D.length}</span></div>
 ${D.length?`<table><thead><tr><th class="l">이름</th><th class="l">신분</th><th class="l">충성</th><th class="l">자리</th></tr></thead><tbody>${D.map(d=>`<tr data-pp="dm::${d.id}" style="cursor:pointer"><td class="l">${d.nm}</td><td class="l d">${d.noble?'전 귀족':'포로'}</td><td class="l"><span class="n">${d.loy}</span> <span class="g">${C.loyStage(d.loy)}</span></td><td class="l ${d.seat?'k':'dd'}">${d.seat?C.SEATS[d.seat][0]:'—'}</td></tr>`).join('')}</tbody></table>`:'<p class="d" style="margin-top:14px">아직 사로잡은 마족이 없습니다. 쳐들어온 선봉장을 꺾으면 이곳에 들어옵니다.</p>'}</section></div>`}
const SLOT={f:'앞줄',b:'뒷줄',r:'예비'};
/* ── 편성 ── */
function deck(){const D=C.deckOf(S),where=id=>['f','b','r'].find(k=>D[k].includes(id)),w=C.warInfo(S),cr=C.carryOf(S),weak=C.BOSS[Math.min(S.title,4)].weak,on='style="background:var(--tx);color:#000"';
 return `<div class="led" style="grid-template-columns:1fr"><section class="sheet">${steps()}<div class="hd"><h1>편성</h1><span class="n d">앞 ${D.f.length}/2 · 뒤 ${D.b.length}/3 · 예비 ${D.r.length}/5</span><span style="margin-left:auto;display:flex"><button class="btn" data-pp="foe">상대 정보</button><button class="btn" data-pp="carry">소모품 ${Object.values(cr).filter(Boolean).length} / 3</button><button class="btn m" data-go="field">배치 단계로 →</button></span></div>
 <table><thead><tr><th class="l" colspan="2">이름</th><th class="l">유형</th><th>체력</th><th>공격</th><th>복종</th><th class="l">자리</th></tr></thead><tbody><tr class="sel"><td class="l" style="width:34px"><div class="th" style="display:grid;place-items:center;background:#231214;color:var(--gold);width:28px;height:36px">狼</div></td><td class="l">간수장</td><td class="l d">늑대</td><td class="n">${160+S.me.lv*40}</td><td class="n">${14+S.me.lv*6}</td><td class="n dd">—</td><td class="l"><button class="btn" data-lead="f" ${D.lead!=='b'?on:''}>앞</button><button class="btn" data-lead="b" ${D.lead==='b'?on:''}>뒤</button></td></tr>${S.dorm.map(u=>{const f=C.fighter(u,''),s=where(u.u);return `<tr class="${s?'sel':''}"><td class="l" style="width:34px"><img class="th" src="${P(u.id)}" alt=""></td><td class="l"><i class="gr ${T(u).cl}"></i>${u.nm}</td><td class="l ${u.ty===weak?'k':'d'}">${u.ty}</td><td class="n">${f.max}</td><td class="n">${f.atk}</td><td class="n ${u.obe<50?'r':''}">${Math.round(u.obe)}</td><td class="l">${[['f','앞'],['b','뒤'],['r','예비']].map(([k,n])=>`<button class="btn" data-slot="${k}" data-u="${u.u}" ${s===k?on:''}>${n}</button>`).join('')}${s?`<button class="btn" data-slot="" data-u="${u.u}">해제</button>`:''}</td></tr>`}).join('')}</tbody></table>
 ${S.dorm.length?'':'<p class="d" style="margin-top:14px">숙소에 히로인이 없어 간수장 혼자 출전합니다.</p>'}</section></div>`}

/* ── 전장 배치 ── */
function fieldv(){const w=C.warInfo(S),M=C.MAPS[w.map],pl=S.place||{},en=C.enemies(S),L=C.lanes(S),keys=[...Object.keys(C.TROOP).filter(k=>S.troops[k]>0),'sq'];if(!keys.includes(fsel))fsel=keys.find(k=>!pl[k])||'sq';
 const nm=k=>k==='sq'?'별동대':C.TROOP[k].nm,cnt=k=>k==='sq'?'5마리':S.troops[k],LQ=C.liqOf(S),CR=C.carryOf(S),cn=id=>{const u=[...S.jail,...S.pen].find(x=>x.u===id);return u?u.nm:''};let g='';
 for(let y=0;y<6;y++)for(let x=0;x<10;x++){const t=M.ter[x+','+y]||'',mu=keys.filter(k=>pl[k]&&pl[k][0]===x&&pl[k][1]===y),e=en.find(e=>e.x===x&&e.y===y),boss=M.boss[0]===x&&M.boss[1]===y,first=t&&M.ter[(x-1)+','+y]!==t&&M.ter[x+','+(y-1)]!==t;
  g+=`<button class="cell ${C.canPlace(S,x,y)?'zone':''} t-${t} ${y===2?'mid':''}" data-x="${x}" data-y="${y}">${first?`<span class="tn">${t}</span>`:''}${mu.map(k=>`<span class="tk ${k==='sq'?'sq':''} ${fsel===k?'on':''}"><b>${nm(k)}${LQ[k]?' 酒':''}${k!=='sq'&&(C.foodOf(S)[k]||[]).length?' 餌'+C.foodOf(S)[k].length:''}</b><i class="n">${cnt(k)}</i></span>`).join('')}${e?`<span class="tk en"><b>${e.nm}</b><i class="n">${e.n}</i></span>`:''}${boss?`<span class="tk en boss"><b>${w.foe}</b><i class="n">장수</i></span>`:''}</button>`}
 const sq=pl.sq?(pl.sq[1]<=2?0:1):null,vc=v=>v==='완승'||v==='우세'?'k':'r';
 return `<div class="led" style="grid-template-columns:1fr 340px"><section class="sheet">${steps()}<div class="hd"><h1>전장 배치 — ${M.nm}</h1><span class="d">${w.def?"방어":"공격"}</span><span class="form lb">양식 F-07</span></div>
 <div class="fieldwrap"><div class="grid10">${g}</div><div class="lanes">${[0,1].map(i=>`<div class="ln"><span class="lb">${M.lanes[i]}</span><b class="${vc(L[i].v)}">${L[i].v}</b><span class="n d">${N(L[i].mine)} : ${N(L[i].enemy)}</span>${L[i].r<1&&M.lose[i]!=='—'?`<span class="r" style="font-size:11px">뚫리면 ${M.lose[i]}</span>`:''}</div>`).join('')}</div></div>
 <p class="dd" style="margin-top:12px;font-size:12px">${M.legend}</p></section>
 <aside class="file"><h2>내 병력 <span class="dd">· 부대를 고른 뒤 배치할 칸을 누르세요</span></h2><div style="height:8px"></div>${keys.map(k=>`<button class="seat rost ${fsel===k?'on':''}" data-r="${k}" style="grid-template-columns:1fr auto auto;width:100%"><span>${nm(k)} <span class="dd">· ${k==='sq'?'헌터':C.TROOP[k].ty}</span></span><span class="n">${cnt(k)}${k!=='sq'?` <span class="k" style="font-size:11px">×${((1+C.foodBonus(S,k)/100)*(LQ[k]?1.1:1)*(1+C.vetOf(S,k)/100)*(1+C.heroPct(S,k)/100)).toFixed(2)}</span>`:''}</span><span class="${pl[k]?'dd':'r'}" style="font-size:11px;min-width:52px;text-align:right">${pl[k]?'배치됨':'대기'}</span></button>`).join('')}<div style="height:12px"></div>
 <button class="btn m" data-fight="1" style="width:100%;margin-top:12px">${S.pending||S.stage===1?'이 배치로 전투 시작':'진행 중인 전투 없음'}</button><button class="btn" data-go="deck" style="width:100%;margin-top:-1px">편성 단계로</button></aside></div>`}
/* ── 작위전 ── */
function fcard(z,B,sel){if(z.lead)return `<div class="fc lead"><div class="cr">狼</div><b>간수장</b><small>늑대인간 · 쓰러지면 게임 오버</small>${bar(z.hp,z.max,z.hp/z.max<.35?'r':'g')}<span class="n">${z.hp}/${z.max}</span><span class="dd">공격 ${z.atk}</span></div>`;return `<button class="fc ${z.ko?'ko':''} ${B&&B.guard===z.u?'gd':''} ${sel===z.u?'on':''}" data-f="${z.u}"><img src="${P(z.id)}" alt=""><b>${z.nm}</b><small>${z.ty}${z.entry?' · 엔트리':''}</small>${bar(z.hp,z.max,z.hp/z.max<.35?'r':'k')}<span class="n">${z.hp}/${z.max}</span>${bar(z.mor,100,'g')}<span class="dd">사기 ${z.mor}</span></button>`}
function war(){const B=S.B,w=C.warInfo(S);
 if(!B)return `<div class="led" style="grid-template-columns:1fr"><section class="sheet">${steps()}<div class="hd"><h1>작위전</h1><span class="d">${S.pending?`${w.foe}이(가) 감옥으로 쳐들어왔다`:S.stage===1?`${w.foe}의 영지로 쳐들어갈 수 있다`:`다음 습격 · ${w.foe} · D-${S.raidD}`}</span></div>
  <div class="kv" style="max-width:560px;margin-top:16px"><span class="d">순서</span><span>편성 (별동대 · 병력) → 전장 배치 → 싸움</span><span class="d">패배 시</span><span class="r">간수장이 쓰러지면 게임 오버입니다. 후퇴하면 감옥의 히로인을 빼앗깁니다</span><span class="d">승리 시</span><span>${w.def?'선봉장을 사로잡아 간수실에 가둡니다':'귀족이 직속 부하가 되고 작위가 오릅니다'}</span></div>
  <div style="display:flex;margin-top:18px;max-width:560px"><button class="btn" data-go="deck" style="flex:1">편성</button><button class="btn m" data-go="field" style="flex:1">전장 배치</button></div></section></div>`;
 const bo=B.boss,R=B.result;
 return `<div class="war2" style="grid-template-columns:1fr"><section class="bt"><div class="hd"><h1>${B.foe}</h1><span class="d">${bo.ty} · 약점 <span class="k">${bo.weak}</span> · ${B.turn}턴째</span><span class="form lb">본대 ${B.adv} · 적 예비 ${bo.res}</span></div>
 <div class="bossrow"><div class="bossbox"><div class="cr">${B.foe.split(' ').pop()[0]}</div><div><div class="st" style="grid-template-columns:44px 1fr 90px">체력${bar(bo.hp,bo.max,'r')}<span class="n">${bo.hp} / ${bo.max}</span></div><div class="st" style="grid-template-columns:44px 1fr 90px">방어${bar(bo.shield,3,'')}<span class="n">${bo.brk?'무너짐':'약점 '+bo.shield+'번 더'}</span></div><div class="intent"><span class="lb">다음 행동</span><b class="r">${B.intent.t}</b></div></div></div>
  <div class="leadbox"><span class="lb">본대</span><b class="${B.adv==='완승'||B.adv==='우세'?'k':'r'}" style="font:400 20px/1.1 var(--serif)">${B.adv}</b><span class="dd">적 예비 ${bo.res}</span></div></div>
 <div class="rowhd">앞줄</div><div class="frow">${[...(B.lead.row==='f'?[B.lead]:[]),...B.f].map(z=>fcard(z,B,bsel)).join('')||'<span class="dd">앞줄이 비어 있어 적이 뒷줄을 공격합니다</span>'}</div>
 <div class="rowhd">뒷줄</div><div class="frow">${[...(B.lead.row==='b'?[B.lead]:[]),...B.b].map(z=>fcard(z,B,bsel)).join('')}</div>
 <div class="rowhd">예비 ${B.r.length} <button class="btn" data-wres="1" style="height:22px;font-size:11px;margin-left:8px">${wres?'결과 접기':'결과 보기'}</button></div>${wres?`<div class="frow sm">${B.r.map(z=>fcard(z,B,bsel)).join('')||'<span class="dd">없음</span>'}</div>`:''}
 ${B.over?`<div class="resbox"><h2>${({win:'승리',dead:'패배',retreat:'후퇴'})[B.over]}</h2>${R.lines.map(t=>`<p>${t}</p>`).join('')}${R.dead.length?`<p class="r">죽음: ${R.dead.join(', ')}</p>`:''}${R.back.length?`<p class="d">퇴장했지만 살아 돌아옴 (내구 −10): ${R.back.join(', ')}</p>`:''}<button class="btn m" data-bend="1" style="width:100%;margin-top:10px">확인</button></div>`:
 `<div class="pacts"><button class="btn" data-pp="ord">명령 ${B.orders} / 3</button><button class="btn" data-pp="blog">기록</button><button class="btn m" data-turn="1" style="margin-left:auto;min-width:200px">턴 진행</button></div>`}</section></div>`}
/* ── 부대 ── 목록만 보여 주고, 나머지는 팝업으로 한 단계씩 */
function army(){const ks=Object.keys(C.TROOP),own=ks.filter(k=>S.troops[k]>0),sp=C.specOf(S);
 return `<div class="led" style="grid-template-columns:1fr"><section class="sheet"><div class="hd"><h1>부대</h1><span class="n d">유지비 ${C.upkeep(S)} G/일</span><span class="d">부대를 누르면 병영 관리 화면이 열립니다</span><span class="form lb">양식 A-03</span></div>
 <table><thead><tr><th class="l">부대</th><th>수</th><th class="l" style="width:220px">병영 고기</th><th>소모품</th><th>단련</th><th>영웅</th></tr></thead><tbody>${own.map(x=>{const f=C.fullOf(S,x),n=(C.foodOf(S)[x]||[]).length;return `<tr data-us="${x}"><td class="l">${C.TROOP[x].nm}</td><td class="n">${S.troops[x]}</td><td class="l">${bar(Math.min(f,7),7,f?'k':'r')}<span class="${f?'dd':'r'}" style="font-size:11px">${f?f+'일치':'비었다'}</span></td><td class="n ${n?'':'r'}">${n} / ${C.stockCap(S,x)}</td><td class="n ${C.vetOf(S,x)?'k':'dd'}">+${C.vetOf(S,x)}%</td><td class="n ${C.heroPct(S,x)?'g':'dd'}">+${C.heroPct(S,x)}%</td></tr>`}).join('')}</tbody></table>
 ${sp.length?`<div class="hd" style="margin-top:26px"><h1 style="font-size:16px">부대에서 떨어져 나온 개체</h1></div><table><tbody>${sp.map(h=>`<tr ${h.hero?'':`data-hp="${h.i}"`}><td class="l" style="width:190px">${h.hero?'<span class="stamp g" style="margin-right:6px">영웅</span>':'<span class="stamp" style="margin-right:6px">특수</span>'}${h.nm}</td><td class="l d">${C.TROOP[h.k].nm} · ${h.why}</td><td class="l">${h.hero?`<span class="g">${h.from}을(를) 먹음 · +${h.p}%</span>`:'<span class="r">히로인 먹이기 ›</span>'}</td></tr>`).join('')}</tbody></table>`:''}
 <div style="margin-top:22px"><button class="btn" data-pop="buy">병력 충원</button></div></section></div>${pop?popv():''}`}
function popv(){const free=[...S.pen,...S.jail].filter(u=>!C.reserved(S).has(u.u)).sort((a,b)=>C.value(a)-C.value(b)),k=pop.k,t=k&&C.TROOP[k],L=k?(C.foodOf(S)[k]||[]):[],row=(u,attr,right)=>`<button class="seat rost" ${attr} style="grid-template-columns:1fr auto;width:100%"><span><i class="gr ${T(u).cl}"></i>${u.nm} <span class="dd">· ${T(u).nm} · ${C.weigh(u).kg}kg</span></span><span class="n">${right}</span></button>`;let b='';
 if(pop.s==='unit')b=`<div class="hd"><h1>${t.nm}</h1><span class="n d">${S.troops[k]}</span></div>
  <div class="fld" style="margin:12px 0"><span>먹는 부위</span><span>${C.dietNm(k)}</span><span>좋아함</span><span class="k">${C.KILL[C.PREF[k].like].nm}</span><span>싫어함</span><span class="r">${C.KILL[C.PREF[k].hate].nm}</span><span>병영 고기</span><span class="n">${C.larderOf(S,k)} kg · ${C.fullOf(S,k)}일분 <span class="dd">(하루 ${Math.round(C.meatNeed(S,k)/7*10)/10}kg)</span></span><span>술</span><span>${C.liqOf(S)[k]?'1병 실음':'없음'}</span></div>
  <span class="lb">병영 안 소모품 ${L.length} / ${C.stockCap(S,k)}</span><div class="chips">${L.map(u=>`<span class="chip"><i class="gr ${T(u).cl}"></i>${u.nm} <span class="n">${C.meat(u,k)}kg</span></span>`).join('')||'<span class="dd">병영에 고기가 없습니다. 고기가 떨어지면 유지비가 나갑니다</span>'}</div>
  ${(()=>{const B=C.bulkOf(S),ts=C.BULKT.filter(t=>B[t]>0);if(!ts.length)return'';const x=C.bulkWants(S).army.units.find(y=>y.k===k),lack=x?x.lack:0;return `<span class="lb">가축 우리</span><div class="bulkrow">${ts.map(t=>{const per=C.bulkKg(S,t),need=Math.max(1,Math.min(B[t],Math.ceil(lack/per)));return `<button class="btn m bulkb" data-barmy="${k}:${t}:${lack>0?need:1}">${t==='o'?'소모품':CFG.tier[t].nm} ×${B[t]} · ${lack>0?need:1}마리 넣기 <b class="n">+${Math.round((lack>0?need:1)*per)}kg</b></button>`}).join('')}</div>`})()}<div class="pacts"><button class="btn m" data-pop="put">한 명씩 넣기</button><button class="btn ${L.length?'':'off'}" data-pop="kill">지금 먹이기</button><button class="btn" data-liq="${k}">${C.liqOf(S)[k]?'술 빼기':'술 싣기'}</button>${L.length?`<button class="btn" data-unfood="${k}">1마리 빼기</button>`:''}</div>`;
 else if(pop.s==='put')b=`<div class="hd"><h1>${t.nm} 병영에 넣을 히로인 선택</h1><span class="d">${L.length} / ${C.stockCap(S,k)} · 히로인을 누르면 병영에 들어갑니다</span></div><div style="height:10px"></div>${free.slice(0,10).map(u=>row(u,`data-put="${u.u}"`,C.meat(u,k)+' kg')).join('')||'<p class="dd">넣을 수 있는 히로인이 없습니다.</p>'}<div class="pacts"><button class="btn" data-pop="unit">뒤로</button></div>`;
 else if(pop.s==='kill')b=`<div class="hd"><h1>지금 먹이기 — 도축 방법 선택</h1><span class="d">${t.nm} · 병영에서 값싼 아이부터</span></div><div style="height:10px"></div>${Object.entries(C.KILL).map(([m,K])=>`<button class="seat rost" data-eatnow="${k}" data-m="${m}" style="grid-template-columns:120px 1fr auto;width:100%"><span>${K.nm}</span><span class="dd" style="font-size:12px">${K.note}</span><span class="${C.PREF[k].like===m?'k':C.PREF[k].hate===m?'r':'dd'}">${C.PREF[k].like===m?'좋아함 ×1.2':C.PREF[k].hate===m?'싫어함 ×0.8':'보통'}</span></button>`).join('')}<div class="pacts"><button class="btn" data-pop="unit">뒤로</button></div>`;
 else if(pop.s==='hero'){const h=C.specOf(S).find(x=>x.i===pop.h);b=`<div class="hd"><h1>${h.nm}</h1><span class="d">${C.TROOP[h.k].nm} · ${h.why}</span></div><p class="d" style="margin:10px 0">먹일 히로인을 고르세요. 범용 이상을 먹으면 영웅 개체가 됩니다.</p>${free.filter(u=>u.t!=='o').concat(free.filter(u=>u.t==='o')).slice(0,10).map(u=>row(u,`data-spec="${h.i}" data-u="${u.u}"`,u.t==='o'?'<span class="dd">먹이기만 하기</span>':'<span class="g">영웅 +'+C.HEROB[u.t]+'%</span>')).join('')||'<p class="dd">감옥에 수감된 히로인이 없습니다.</p>'}`}
 else if(pop.s==='buy')b=`<div class="hd"><h1>병력 충원</h1><span class="n d">${N(S.gold)} G</span></div><table><tbody>${Object.keys(C.TROOP).map(x=>{const T2=C.TROOP[x];return `<tr><td class="l">${T2.nm}</td><td class="l d">${T2.ty}</td><td class="n">${S.troops[x]||0}</td><td class="l">${T2.g?`<button class="btn" data-troop="${x}">+50 (${T2.g*50}G)</button>`:'<span class="dd">연구소 생산</span>'}</td></tr>`}).join('')}</tbody></table>`;
 return `<div class="mdl" data-popbg="1"><div class="mbox" style="width:min(760px,100%)">${b}<div class="pacts"><button class="btn" data-pop="">닫기</button></div></div></div>`}
const cutCG=(id,m)=>{const h=GD.heroines.find(x=>x.id===id);for(const g of C.KILLCG[m]||[]){const L=h&&h.cg&&h.cg[g];if(L&&L.length)return `cg/${id}/${L[0]}.webp`}return ''};
const SENDCG={rent:['bug_service','bugs','egg','farm_pest','fertilizer','water_tank','latrine','fishing'],cook:['goblin_cook','cook_misc','roast','skewer'],ext:['water_tank','liquor'],meat:['butcher','prep'],auction:['auction','trunk_sale','onahole','strangle'],organ:['organ'],lab:['breeding'],trib:['gift','trunk_sale','auction'],eat:['roast','skewer','cook_misc'],ration:['monster_feed','bugs','feeding']};
const seqCG=(id,L,salt)=>{const h=GD.heroines.find(x=>x.id===id),A=(L||[]).filter(g=>h&&h.cg&&h.cg[g]&&h.cg[g].length);if(!A.length)return[];const g=A[(salt||0)%A.length],seen={},o=[];h.cg[g].forEach(c=>{const k=c.replace(/_\d+$/,'').replace(/_[b-d]$/,'');if(!seen[k]){seen[k]=1;o.push(`cg/${id}/${c}.webp`)}});return o.slice(0,10)},codeCG=(id,P)=>{const h=GD.heroines.find(x=>x.id===id),A=h&&h.cg?[...new Set(Object.values(h.cg).flat())]:[];for(const p of P){const c=A.find(x=>x===p)||A.find(x=>x.startsWith(p));if(c)return `cg/${id}/${c}.webp`}return ''},anyCG=(id,L)=>{const h=GD.heroines.find(x=>x.id===id);for(const g of L||[]){const A=h&&h.cg&&h.cg[g];if(A&&A.length)return `cg/${id}/${A[0]}.webp`}return ''};
function cutv(){const Q=cut.seq&&cut.seq.length>1?cut.seq:null;if(Q){cut.i=cut.i||0;cut.img=Q[cut.i]}return `<div class="mdl" data-cut="1"><div class="cutbox ${cut.img?'has':''}"><img src="${cut.img||'cg/x_bg/BG40.webp'}" alt=""><div class="ct"><span class="lb">${cut.lb}</span><h2>${cut.t}</h2>${cut.l.map(x=>`<p>${x}</p>`).join('')}<span class="dd">${cut.img?'':'이 히로인의 그림은 아직 준비되지 않았습니다 · '}${Q&&cut.i<Q.length-1?`${cut.i+1} / ${Q.length} · 누르면 다음`:(Q?`${Q.length} / ${Q.length} · `:'')+'화면을 누르면 닫힙니다'}</span></div></div></div>`}
function logv(){return `<div class="led" style="grid-template-columns:1fr"><section class="sheet"><div class="hd"><h1>기록</h1><span class="n d">${S.log.length}</span><button class="btn" data-pp="led" style="margin-left:auto">결산</button><button class="btn" data-pp="tags">헌터증 서랍 ${(S.tags||[]).length}</button><button class="btn" data-pp="dex">도감</button></div><table><tbody>${S.log.map(l=>`<tr><td class="l n d" style="width:90px">${md(l.d)}</td><td class="l ${l.c}">${l.t}</td></tr>`).join('')}</tbody></table></section></div>`}
const later=n=>()=>`<div class="led" style="grid-template-columns:1fr"><section class="sheet"><div class="hd"><h1>${n}</h1><span class="d">준비 중인 화면입니다</span></div></section></div>`;
function title(){const has=!!localStorage.getItem('majo_mock_v2');return `<div class="ttl"><img src="cg/x_bg/BG40.webp" alt=""><div class="tin"><span class="lb">던전 감옥 구역 · 간수장 업무 일지</span><h1>魔装戦姫</h1><div class="tb">${has?'<button class="btn m" data-go="hub">이어하기</button>':''}<button class="btn ${has?'':'m'}" id="reset">새 게임</button></div></div></div>`}
const SCR={bm:bmv,title,hub,jail,dorm,trade,items,log:logv,train,cond,room:wroom,army,deck,field:fieldv,war};

function overv(){return `<div class="mdl"><div class="cutbox"><img src="cg/x_bg/BG42.webp" alt=""><div class="ct"><span class="lb">${S.won?'진엔딩':'끝'}</span><h2>${S.won?'새 마왕':md(S.day)+' · '+CFG.titles[S.title]}</h2><p>${S.over}</p><p class="dd">${S.day}일 생존 · 사로잡은 마족 ${(S.demons||[]).length} · 자금 ${N(S.gold)} G</p><button class="btn m" id="mclose" style="margin-top:12px;min-width:200px">새 게임 시작</button>${typeof chBtn==='function'?chBtn():''}${typeof ngBtn==='function'?ngBtn():''}</div></div></div>`}
function settle(){const R=S.last;if(!R)return'';return `<div class="mdl"><div class="mbox"><div class="hd"><h1>${md(R.day)} 정산</h1><span class="form lb">양식 S-01</span></div>
 <div class="kv" style="margin:14px 0"><span class="d">자금</span><span class="n ${R.gold<0?'r':'k'}">${sg(R.gold)} G</span><span class="d">숙소 유지</span><span class="n r">−${N(R.upkeep)}</span><span class="d">감옥에 남아 지능이 깎인 재고</span><span class="n ${R.idle?'r':''}">${R.idle}마리</span><span class="d">대여에서 돌아옴</span><span class="n">${R.back.length}마리</span>${R.dead.length?`<span class="d">대여 중 소진</span><span class="r">${R.dead.map(u=>u.nm).join(', ')}</span>`:''}</div>
 ${R.done.map(t=>`<div class="al-row info"><i></i><span>${t}</span><span></span></div>`).join('')}${R.notes.map(t=>`<div class="al-row"><i></i><span>${t}</span><span></span></div>`).join('')}
 <h2 style="margin-top:14px">오늘 입하 <span class="n">${R.in.length}</span></h2><div class="slots" style="margin-top:8px">${R.in.map(u=>`<img src="${P(u.id)}" alt="" title="${u.nm}" style="width:44px;height:56px">`).join('')||'<span class="dd">없음 (감옥이 찼다)</span>'}</div>
 <div class="dd" style="font-size:12px;margin-top:8px">${R.in.map(u=>`<i class="gr ${T(u).cl}"></i>${u.nm}`).join(' · ')}</div>
 ${S.over?`<p class="r" style="margin-top:16px;font-size:15px">${S.over}</p>`:''}
 <button class="btn m" id="mclose" style="width:100%;margin-top:18px">${S.over?'처음부터 다시':'확인'}</button>${typeof chBtn==='function'?chBtn():''}${typeof ngBtn==='function'?ngBtn():''}</div></div>`}

/* 장소별 배경 — 은은하게 깔고, 장소가 바뀌면 천천히 바뀐다. PL_<장소>.webp 가 있으면 그것을 먼저 쓴다 */
const PLBG={hub:'BG40',jail:'BG40',dorm:'BG41',room:'BG41',army:'BG31',deck:'BG39',field:'BG39',war:'BG39',trade:'BG35',bm:'BG33',items:'OVEN',log:'BG42',title:'BG42',train:'BG41',cond:'BG41'},POPBG={sor:'BG30',gate:'BG38',castle:'BG42',trib:'BG42',heads:'BG31',hd:'BG31',moon:'BG41',bm:'BG33'};
let bgNow='';const PLHAS=['dorm','jail','room'];function setBg(){const k=(dp&&POPBG[dp.t])?'p_'+dp.t:cur,f=(dp&&POPBG[dp.t])||PLBG[cur]||'BG40';if(k===bgNow)return;bgNow=k;let a=document.getElementById('bgA'),b=document.getElementById('bgB');if(!a){for(const id of['bgA','bgB']){const e=document.createElement('div');e.id=id;e.className='plbg';document.body.prepend(e)}a=document.getElementById('bgA');b=document.getElementById('bgB')}
 const on=a.classList.contains('on')?b:a,off=on===a?b:a,pl=`cg/x_bg/PL_${cur}.webp`,src=`cg/x_bg/${f}.webp`;on.style.backgroundImage=`url(${src})`;/* 12/25 그 자리의 그림(PL_)은 있는 것만 찾는다(없는 것을 찾으면 404 가 쌓인다). 그림을 더 받으면 PLHAS 에 적는다 */if(PLHAS.includes(cur)){const im=new Image();im.onload=()=>{on.style.backgroundImage=`url(${pl})`};im.src=pl}on.classList.add('on');off.classList.remove('on')}
let lastUse=0;
function draw(){if(S&&!S.bulkOn)C.bulkStart(S);if(typeof ttlTick==='function')ttlTick();if(typeof fateTick==='function')fateTick();if(typeof g1Tick==='function')g1Tick();if(S)document.body.classList.toggle('night',C.isNight(S));if(S&&typeof regSeen==="function")regSeen();/* 12/18 難易度を序章の前に */if(S&&S.pro===1&&!S.diff&&cur!=='title'&&!dp){dp={t:'diff'}}if(typeof chSnap==='function')chSnap();if(S&&S.pro===1&&S.diff&&cur!=='title'){S.pro=2;cut={img:'cg/x_bg/BG42.webp',lb:'서장',t:'실의 성의 간수',l:C.LORD.pro}}/* 12/18 骨組み §10 ②選ぶ：序章のあと、最初の在庫も 신체검사 を通す（入荷の瞬間に 1 回） *//* 12/18【確】序章のすぐあとに必ず勝つ戦い（v3-t） */if(S&&S.pro===2&&!S.tut&&!cut&&!dp&&S.day===1&&cur!=='title'&&(!location.search||NEW1||q.get('tut'))){dp={t:'tut'}}if(S&&S.pro===2&&S.tut&&!cut&&!dp&&S.day===1&&cur!=='title'&&(!location.search||NEW1||q.get('tut'))&&S.jail.length){S.pro=3;dp={t:'in',L:[...S.jail]}}/* 12/18 2 戦目＝必ず負ける → 初めての환생（환생 保留中は止める） */if(C.RB_ON&&S&&S.pro===3&&S.tut===1&&!S.rb&&!cut&&!dp&&!modal&&!S.over&&S.day===1&&cur!=='title'&&(!location.search||NEW1||q.get('tut'))){dp={t:'tut2'}}if(S.event&&!dp&&!cut&&!S.over){dp={t:'ev',s:'',a:''};envIntro()}if(!cut&&!dp&&!S.over&&cur!=='title'){const st=C.relNews(S);if(st){cut={img:'cg/x_npc/'+st.img+'.webp',lb:'헌터 협회 · 관계 '+st.at,t:st.who,l:[st.open+' 개방']};save()}}if(typeof hallIntro==='function')hallIntro();if(typeof duelIntro==='function')duelIntro();setBg();if(cut&&cut.img&&cut.img.startsWith('cg/')&&!cut.img.includes('/_')){const m=cut.img.split('/');S.seen=S.seen||{};(S.seen[m[1]]=S.seen[m[1]]||{})[m[2]]=1}setH(document.getElementById('top'),top());
 setH(document.getElementById('tabs'),tabs3());
 const m=document.getElementById('main');setH(m,(typeof lnk3==='function'?lnk3():'')+'<!--k:s-'+cur+'-->'+SCR[cur]()+bus3()+(S.over?overv():modal==='settle'?settle():'')+(dp?'<!--k:p-'+dp.t+'-->'+dpv():'')+(typeof drep!=='undefined'&&drep&&!cut?drepv():'')+(typeof raid!=='undefined'&&raid?raidv():'')+(cut?'<!--k:c-'+cutKey()+'-->'+cutv():'')+(toast?`<div class="toast">${toast}</div>`:''));toast='';
 const on=(sel,fn)=>document.querySelectorAll(sel).forEach(b=>b.onclick=e=>fn(b,e));
 document.querySelectorAll('.arow,.cr,.vl.act').forEach(e=>{const t=e.querySelector('small,.dd');if(t&&!e.title)e.title=t.textContent.trim()});document.querySelectorAll('.hd').forEach(e=>{const t=e.querySelector('.d:not(.n)');if(t)e.title=t.textContent.trim()});
 on('[data-tomap]',()=>{carry=jsel;cur='hub';draw()});on('[data-carryx]',()=>{carry=null;cur='jail';draw()});
 on('#tabs button',b=>{cur=b.dataset.s;sc=null;carry=null;draw()});on('[data-go]',b=>{cur=b.dataset.go;dp=null;draw()});
 on('[data-pp]',b=>{const v=b.dataset.pp;if(!v)dp=null;else{const[t,st,a]=v.split(':');dp={t,s:st||'',a:a||''}}draw()});on('[data-ppbg]',(b,e)=>{if(e.target===b){dp=null;draw()}});on('[data-dp]',b=>{dsel=+b.dataset.dp;dp={t:'d',s:'file'};draw()});on('[data-flv]',b=>{const[w,n]=b.dataset.flv.split(':');C.setFeedLv(S,w,+n);save();draw()});on('[data-wres]',()=>{wres=!wres;draw()});on('[data-j]',b=>{jsel=+b.dataset.j;draw()});on('[data-dtab]',b=>{dtab=b.dataset.dtab;draw()});on('[data-ctab]',b=>{ctab=+b.dataset.ctab;draw()});on('[data-jsort]',b=>{jsort=b.dataset.jsort;draw()});on('[data-dsort]',b=>{dsort=b.dataset.dsort;draw()});on('tr[data-d]',b=>{dsel=+b.dataset.d;draw()});
 const res=r=>{if(r&&!r.ok&&r.msg)toast=r.msg;save();draw()};
 on('[data-ex]',b=>{const k=b.dataset.ex,u=[...S.jail,...S.pen].find(x=>x.u===jsel),g0=S.gold,r=C.send(S,jsel,k);if(r.ok){const E=CFG.exits[k],d=S.gold-g0;cut={seq:seqCG(u.id,SENDCG[k],u.u),img:anyCG(u.id,SENDCG[k]),lb:E.nm,t:`${u.nm} → ${E.to}`,l:[E.note,...(d?[`자금 ${sg(d)} G`]:[])]};if(k!=='rent')cut.l.push(`<span class="dd">${C.tagAdd(S,u,E.nm)}</span>`);jsel=null;jstep='file'}res(r)});
 on('[data-do]',b=>{const d=b.dataset.do;const jr=d==='dorm'||d==='trib'||d==='eat',ju=jr&&[...S.jail,...S.pen].find(x=>x.u===jsel);const rr=(d==='dorm'?C.toDorm(S,jsel):d==='trib'?C.tribute(S,jsel):d==='eat'?C.eat(S,jsel):d==='entry'?C.setEntry(S,dsel):C.toJail(S,dsel));if(jr&&rr&&rr.ok){if(d!=='dorm'&&ju)cut={seq:seqCG(ju.id,SENDCG[d],ju.u),img:anyCG(ju.id,SENDCG[d]),lb:d==='trib'?'마왕에게 상납':'간수장이 직접 먹습니다. 돌아오지 않습니다',t:d==='trib'?`${ju.nm} → 마왕성`:`${ju.nm}`,l:d==='trib'?[C.LORD.trib[ju.u%3],'돌아오지 않습니다 · 마왕의 공격성이 오릅니다',`<span class="dd">${C.tagAdd(S,ju,'상납')}</span>`]:['손이 멈춘다. 이름을 한 번 본다.',`<span class="dd">${C.tagAdd(S,ju,'먹었다')}</span>`,`경험치 +${rr.x} · ${C.MEST[rr.tk]} +${rr.tg}`,'헌터증을 서랍에 넣는다.']};jsel=null;jstep='file'}res(rr)});on('[data-lend]',b=>{const w=b.dataset.lend,u0=S.dorm.find(x=>x.u===dsel),r=C.lend(S,dsel,w);if(r.ok)dp=null;if(r.ok&&w==='tbook'&&u0){const sq=seqCG(u0.id,['textbook'],3);cut={img:anyCG(u0.id,['textbook']),seq:sq&&sq.length>1?sq:undefined,lb:'협회 교보재',t:u0.nm,l:['헌터 양성소 실습실. 칠판 앞에 묶여, 오늘의 교재가 된다.',`+${N(r.g)} G · 내일 돌아온다`]}}res(r)});
 on('[data-tr]',b=>{const r=C.train(S,dsel,b.dataset.tr);if(r.ok){dp=null;toast='훈련 시작 — 4시간 뒤 완료'}res(r)});on('[data-sc]',b=>{sc={u:dsel,k:b.dataset.sc,step:0};dp=null;cur='cond';draw()});on('[data-next]',()=>{sc.step++;draw()});on('[data-pick]',b=>{const r=C.cond(S,sc.u,sc.k,+b.dataset.pick);if(!r.ok){toast=r.msg;sc=null}else sc.R=r;save();draw()});on('[data-scend]',()=>{sc=null;cur='dorm';draw()});on('[data-sell]',b=>res(C.sellItem(S,+b.dataset.sell)));on('[data-buy]',b=>res(C.buyStone(S)));on('[data-feed]',b=>res(C.feed(S,dsel,+b.dataset.feed,+b.dataset.tell)));on('.pick button',b=>{dsel=+b.dataset.d;draw()});
 on('#endday',()=>{if(S.over){modal='settle';draw();return}if(S.B){cur='war';draw();return}cur='war';dp=null;draw()});on('[data-spd]',b=>{spd=+b.dataset.spd;draw()});
 on('[data-night]',b=>{const d=(S.demons||[]).find(x=>x.id===b.dataset.night),r=C.night(S,b.dataset.night);if(r.ok){dp=null;cut={img:'',lb:'밤',t:d.nm,l:[d.loy<50?'올라타서 주도하려 든다. 꺾일 때까지 범했다.':d.loy<80?'버티다가 먼저 허리를 든다.':'부르기 전에 무릎을 꿇고 기다린다.',`충성 +${r.g} (${d.loy})`,'8시간']}}res(r)});on('[data-bestow]',b=>{const r=C.bestow(S,b.dataset.bestow,+b.dataset.u||dsel);if(r.ok&&dp)dp.s='';res(r)});on('[data-seat]',b=>res(C.seat(S,b.dataset.seat,'front')));
 on('[data-spec]',b=>{const h=C.specOf(S).find(x=>x.i===+b.dataset.spec),u=[...S.jail,...S.pen].find(x=>x.u===+b.dataset.u);if(!u){toast='먹일 히로인을 먼저 골라 주세요';draw();return}const nm=u.nm,r=C.feedSpec(S,h.i,u.u);if(r.ok){asel=null;pop=null;cut={img:cutCG(r.id,'hero'),lb:r.hero?'영웅':'특수 개체',t:r.hero?`${h.nm} — ${nm}을(를) 먹고 영웅이 됐다`:`${h.nm} ← ${nm}`,l:r.hero?[`개목줄째 던져진 ${nm}을(를) 혼자서 다 먹었다.`,`${C.TROOP[h.k].nm} 전력 +${r.p}%`]:[`${nm}을(를) 먹었지만 달라지지 않았다.`,r.msg]}}res(r)});on('[data-auto]',b=>res(C.setAuto(S,b.dataset.auto)));on('[data-eatnow]',b=>{const k=b.dataset.eatnow,r=C.eatNow(S,k,0,b.dataset.m);if(r.ok&&pop)pop.s='unit';if(r.ok)cut={img:cutCG(r.id,r.m),lb:C.KILL[r.m].nm,t:`${r.nm} → ${C.TROOP[k].nm}`,l:[`개목줄에 끌려 나온 ${r.nm} — ${C.KILL[r.m].note}.`,...(r.now?[`${C.TROOP[k].nm}: ${r.now}.`]:[]),`${C.TROOP[k].nm}${r.pm>1?'이(가) 좋아하는 방식입니다':r.pm<1?'이(가) 싫어하는 방식입니다':''} · 고기 ${r.kg}kg · 병영 고기 ${C.larderOf(S,k)}kg (${C.fullOf(S,k)}일치) · 단련 +${r.g}%`,...(r.give.length?['남은 부위: '+r.give.join(' · ')]:[]),...(r.waste?[`버린 것 ${r.waste}kg`]:[])]};res(r)});on('[data-liq]',b=>res(C.setLiq(S,b.dataset.liq)));on('[data-buyliq]',()=>res(C.buyLiquor(S)));on('[data-food]',b=>{const r=C.feedTroop(S,b.dataset.food,cur==='army'&&asel?asel:0);if(r.ok)asel=null;res(r)});on('[data-js]',b=>{const v=b.dataset.js;lastUse=b.dataset.last?1:0;if(carry){carry=null;cur='jail'}if(!v)jsel=null;jstep=v||'file';draw()});on('[data-jbg]',(b,e)=>{if(e.target===b){jsel=null;jstep='file';draw()}});on('[data-ba]',b=>{const k=b.dataset.ba,r=C.bodyAct(S,jsel,k);if(r.ok){const G={water:['water_feed','water_tank'],waterg:['enema','water_feed'],max:['water_feed','water_tank'],enema:['enema','prep']}[k];const X={water:['WT1_water','WT1','KP1_check','KP3_vomit'],waterg:['KP4_enema','EN0_enema'],max:['KP4_enema','WT1_water'],enema:['KP5_release','EN1_bucket','EN0_enema']}[k];cut={img:(r.burst&&codeCG(r.id,['WT3','KP4x_burst','KP2x_burst']))||codeCG(r.id,X)||anyCG(r.id,G),lb:C.BODYACT[k].nm,t:r.nm,l:r.burst?['물을 넣다가 숨이 끊겼다.','고기로는 값 ×0.3']:[C.BODYACT[k].note,`지금 ${r.kg} kg`]}}res(r)});on('[data-mp]',b=>{const r=C.sendMeat(S,jsel,b.dataset.mp);if(r.ok){cut={img:codeCG(r.id,r.st==='burst'?['WT3','KP4x_burst','KP2x_burst','BC5_pale2']:r.st==='caught'?['WT2b_vomit','KP3_vomit','KP1_check']:{live:['WT2_weigh','EN2_weigh','BC1_drag'],bled:['BC4_drain2','BC3x_hook','BC1_drag'],carcass:['BC5_pale2','BC3x_hook','BC1_drag'],lean:['BC5_pale2','BC3x_hook','BC1_drag']}[r.form]||[])||anyCG(r.id,r.water>.5?['water_feed','butcher']:['butcher','prep']),lb:'고기',t:`${r.nm} → 도축장`,l:[r.st==='burst'?'터진 고기 — 값 ×0.3':r.st==='caught'?'도축장이 물 먹인 것을 알아챘다 — 값 ×0.7':`${C.MEATFORM[r.form].nm} · ${r.kg} kg (평소 ${r.kg0} kg)`,`자금 +${N(r.g)} G`]};jsel=null;jstep='file'}res(r)});on('[data-jput]',b=>{const r=C.feedTroop(S,b.dataset.jput,jsel);if(r.ok){toast=`${r.nm} → ${C.TROOP[b.dataset.jput].nm} 병영`;jsel=null;jstep='file'}res(r)});on('[data-us]',b=>{pop={s:'unit',k:b.dataset.us};draw()});on('[data-hp]',b=>{pop={s:'hero',h:+b.dataset.hp};draw()});on('[data-pop]',b=>{const v=b.dataset.pop;if(b.classList.contains('off'))return;pop=v?{...(pop||{}),s:v}:null;draw()});on('[data-popbg]',(b,e)=>{if(e&&e.target===b){pop=null;draw()}});on('[data-put]',b=>res(C.feedTroop(S,pop.k,+b.dataset.put)));on('[data-barmy]',b=>{const[k,t,n]=b.dataset.barmy.split(':'),r=C.bulkArmyTo(S,t,k,+n);if(r.ok)toast=`${r.nm} → ${C.TROOP[k].nm} 병영 · 고기 +${r.kg}kg`;res(r)});on('[data-a]',b=>{asel=asel===+b.dataset.a?null:+b.dataset.a;draw()});on('[data-cut]',()=>{if(cut&&cut.seq&&cut.seq.length>1&&(cut.i||0)<cut.seq.length-1)cut.i=(cut.i||0)+1;else cut=null;draw()});on('[data-unfood]',b=>res(C.feedTroop(S,b.dataset.unfood,null)));on('[data-carry]',b=>{if(dp&&dp.t==='cpick')dp={t:'carry',s:'',a:''};(res(C.setCarry(S,b.dataset.carry,+b.dataset.u)))});on('[data-lead]',b=>res(C.setLead(S,b.dataset.lead)));on('[data-slot]',b=>res(C.setSlot(S,+b.dataset.u,b.dataset.slot)));on('[data-troop]',b=>res(C.buyTroop(S,b.dataset.troop,50)));on('[data-r]',b=>{fsel=b.dataset.r;draw()});on('.cell',b=>res(C.place(S,fsel,+b.dataset.x,+b.dataset.y)));
 on('[data-fight]',()=>{if(!(S.pending||S.stage===1)){toast='지금은 싸움이 없다';draw();return}const r=C.startBattle(S);if(r.ok)cur='war';res(r)});on('[data-f]',b=>{bsel=+b.dataset.f;draw()});on('[data-ord]',b=>{dp=null;const o=b.dataset.ord,cu=o==='ration'&&S.B&&S.B.carry&&S.B.carry.ration,u=cu&&[...S.jail,...S.pen].find(x=>x.u===cu),sh=o==='shield'&&S.dorm.find(x=>x.u===bsel),r=C.order(S,o,bsel);if(r.ok&&sh&&codeCG(sh.id,['SH_shield','WB2_shield']))cut={img:codeCG(sh.id,['SH_shield','WB2_shield']),lb:'방패로 쓰기',t:sh.nm,l:['대신 맞는다.']};if(r.ok&&cu){cut={img:u?anyCG(u.id,SENDCG.ration):'',lb:'비상식량',t:(u?u.nm+' → ':'')+'병사들',l:['개목줄째 병사들 앞에 던져졌다.','병사의 엄호 공격 3턴 · 적 예비 −1']}}res(r)});on('[data-turn]',()=>res(C.turn(S)));on('[data-bend]',()=>{C.endBattle(S);bsel=null;cur=S.over?'hub':'room';if(S.over)modal='settle';save();draw()});
 on('[data-sor]',b=>{const r=C.sortie(S,GD,b.dataset.sor,typeof sorAim!=='undefined'&&sorAim.k?sorAim:null);if(r.ok){dp=null;const g=r.got;cut={img:g.length?codeCG(g[0].id,['UH6_field','KD10','KD11','KD12','KD5'])||anyCG(g[0].id,['intake']):'cg/x_bg/BG40.webp',lb:'약탈',t:`${r.nm} — ${g.length}마리 잡았다`,l:[g.slice(0,5).map(u=>u.nm).join(' · ')+(g.length>5?' …':''),`병력 −${r.lost}`,'부대는 6시간 뒤 돌아온다']};if(g.length)dp={t:'cap',s:'',a:'',L:g.map(u=>u.u)}}res(r)});
 on('[data-gift]',b=>{const[hk,uid]=b.dataset.gift.split(':'),r=C.gift(S,+uid,hk);if(r.ok){dp={t:'hd',s:'',a:hk};cut={img:anyCG(r.id,r.pass?['gift']:['goblin_cook','roast','monster_feed']),lb:r.pass?'선물 — 합격':'선물 — 불합격',t:`${r.nm} → ${C.HEADS[hk].nm}`,l:[`${r.score} / 합격 ${r.need}`,r.pass?`협력 +${r.d}`:`그 자리에서 먹혔다 · 협력 ${r.d}`,...(r.back?[`답례 — ${r.back}`]:[])]}}res(r)});
 on('[data-bribe]',b=>res(C.bribe(S,b.dataset.bribe)));
 on('[data-moon]',b=>{const v=b.dataset.moon,r=C.moonGive(S,isNaN(+v)?v:+v);if(r.ok){const M=C.moonOf(S);cut={img:r.demon?'cg/x_bg/BG42.webp':anyCG(r.id,['fullmoon']),lb:'보름밤',t:r.nm,l:[r.demon?'죽지 않는다 · 충성 +12':r.dead?'버티지 못했다':`받아냈다 (${r.use})`,`오늘 밤 ${M.got} / ${M.need}`]}}res(r)});
 on('[data-ev]',b=>{const e=S.event,E=e&&e.t==='envoy'&&C.envOf(e.i),k=b.dataset.ev,r=C.envoy(S,k);dp=null;if(r.ok){toast=r.line;if(E){const F={ok:['t6grind_1_calf','t6grind_2_faint','t6grind_3_dead'],kill:['t0strip_1','t1gang_1','t1gang_2','t3dung_1','t4fill_1','t6hang_2','t6hang_3'],hear:['t2talk_1','t2talk_2','t2talk_3']}[k]||[];if(F.length)cut={seq:F.map(f=>`cg/x_envoy/EV_${f}.webp`),img:'',lb:k==='hear'?'거래':k==='kill'?'고문하고 매달았다':'분쇄기',t:E.nm,l:[r.line||'']}}}res(r)});
 on('[data-fdef]',b=>{const r=C.fdef(S,b.dataset.fdef);dp=null;if(r.ok)toast=r.line;res(r)});on('[data-two]',()=>{const r=C.twoOne(S,dsel);if(r.ok){if(r.kill){dp=null;cut={img:'cg/x_bg/BG40.webp',lb:'숙소',t:`${r.by}이(가) ${r.nm}을(를) 죽였다`,l:['같은 방에서 둘을 함께 불렀다.','돌아오지 않는다 · '+r.by+'의 호감이 끝까지 찼다']}}else toast=`${r.nm} · ${r.by} — 호감 +6`}res(r)});
 on('[data-use]',b=>{const k=b.dataset.use,inJ=!!jsel,u0=[...S.jail,...S.pen,...S.dorm].find(x=>x.u===(inJ?jsel:dsel));if(u0)useB4={fear:u0.fear,obe:u0.obe,k:k==='all'?null:k,part:k==='all'?0:u0.part[k]};const r=C.useHer(S,inJ?jsel:dsel,k);if(r.ok){r.u=[...S.jail,...S.pen,...S.dorm].find(x=>x.id===r.id&&x.nm===r.nm);const dU=S.dorm.find(x=>x.id===r.id),kk=k==='all'?'after':k,pre=(r.virgin?['UH3_first']:[]).concat(inJ?['UH1_'+kk]:['UH2_'+kk+'_'+(dU&&dU.obe>=50?'hi':'lo'),'UH2_'+kk,'UH1_'+kk]);cut={img:codeCG(r.id,pre)||codeCG(r.id,USECG[k])||anyCG(r.id,['textbook','strangle','breeding','fullmoon']),seq:(()=>{/* 12/18 体験フロー②：選んだ部位の場面から順に（部位の絵が 2 枚未満の時だけ 今までの束） */if(r.dead)return seqCG(r.id,['strangle','disposal'],r.n);const A=[...new Set([...pre,...(USECG[k]||[])].map(x=>codeCG(r.id,[x])).filter(Boolean))];return A.length>=2?A:seqCG(r.id,['breeding','textbook','strangle','fullmoon','goblin_cook'],r.n)})(),lb:(lastUse?'마지막으로 — ':'간수장 — ')+C.USE[k].nm,t:r.nm,l:[...(r.virgin?['처녀를 가졌다.']:[]),r.dead?`${r.n}번째에 숨이 끊겼다.`:`${r.n}번째 · 내구 ${Math.round(r.dur)} · 지능 ${Math.round(r.int)}`,...(r.made.length?[`특성 「${r.made.join(' · ')}」`]:[])],res:typeof useRes==='function'?useRes(r):undefined};if(r.dead){jsel=null;jstep='file';if(dp&&dp.t==='d')dp=null}}res(r)});
 on('[data-con]',b=>{const[ck,cu]=b.dataset.con.split(':');const r=C.contestEnter(S,+cu,ck);if(r.ok){dp=null;jsel=null;const G={cook:['goblin_cook','roast','skewer','cook_misc'],ona:['onahole','trunk_sale','textbook'],serve:['strangle','textbook','breeding'],show:['auction','strangle'],meiki:['textbook','strangle','breeding'],milk:['breeding','feeding','farm_pest'],endure:['monster_feed','breeding','bug_service'],breed:['egg','bugs','bug_service'],pig:['goblin_cook','prep','cooking'],doll:['trunk_sale','onahole','strangle']}[r.k];cut={seq:seqCG(r.id,G,r.score),img:anyCG(r.id,G),lb:C.CONTEST[r.k].nm,t:`${r.nm} — ${r.rank<3?(r.rank+1)+'등':'등외'}`,l:[`${r.score}점 · 다른 출품작 ${r.R.join(' / ')}점`,`상금 +${N(r.g)} G`,...(r.w?[`<span class="dd">${r.w}</span>`]:[])]}}res(r)});
 on('[data-goal]',b=>{const r=C.setGoal(S,dsel,b.dataset.goal);if(r&&r.fin)toast=`「${r.fin.nm}」 — 이미 다 만들어져 있다`;save();draw()});
 on('[data-boost]',()=>{const r=C.boost(S,dsel);if(r.ok)toast=`${r.nm} 특훈 — ${r.ks.map(k=>C.MEST[k]).join(' · ')} +5`;res(r)});
 on('[data-ship]',b=>{const r=C.ship(S,dsel,b.dataset.ship);if(r.ok){dp=null;const G={courtesan:['breeding','strangle','auction'],pet:['gift','auction'],gladiator:['intake','auction'],broodmare:['breeding','egg'],cheap:['trunk_sale','auction']}[r.k];cut={seq:seqCG(r.id,G,S.day),img:anyCG(r.id,G),lb:'출하 — '+r.pn,t:`${r.nm} → ${C.SHIP[r.k].to}`,l:[...(r.pn==='VIP 개 마운트 인형'?['VIP의 개가 올라타는 인형으로 쓰이고, 끝나면 그대로 먹힌다.']:[]),`+${N(r.g)} G`,`<span class="dd">${r.w}</span>`]}}res(r)});
 on('[data-ordfill]',b=>{const r=C.orderFill(S,+b.dataset.ordfill);if(r.ok){const G={vvip:['strangle','auction'],geiki:['gift','auction'],virgin:['auction','intake'],meiki:['textbook','strangle'],slave:['trunk_sale','auction','intake'],mine:['smelting','intake'],test:['textbook','organ'],fat:['butcher','goblin_cook'],toilet:['assoc_toilet','latrine'],broken:['feeding','farm_pest','disposal']}[r.k],f=r.L[0];cut={seq:seqCG(f.id,G,S.day),img:anyCG(f.id,G),lb:'납품 — '+C.ORDER[r.k].nm,t:r.L.map(x=>x.nm).join(' · '),l:[C.ORDER[r.k].who+'에게 넘겼다 — 돌아오지 않는다',`+${N(r.g)} G`]}}res(r)});
 on('[data-barter]',b=>{const[k,id]=b.dataset.barter.split(':');const r=C.barter(S,k,+id);if(r.ok){dp={t:'hd',s:'',a:k};cut={img:anyCG(r.id,['gift','butcher','goblin_cook']),lb:'교환',t:`${r.nm} → ${C.HEADS[k].nm}`,l:[r.got,`<span class="dd">${r.w}</span>`]}}res(r)});on('[data-fief]',b=>{const r=C.fiefSet(S,b.dataset.fief);if(r.ok)toast=r.nm+' — 영지';res(r)});on('[data-paper]',()=>{const r=C.showPaper(S,jsel);if(r.ok)cut={img:P(r.id),lb:'신문',t:r.nm,l:['자기 이름이 「순직」으로 실린 신문을 창살 사이로 넣어 줬다.',`협회: ${r.tr} · 협회 증오 +12`]};res(r)});
 on('[data-appoint]',b=>{const[k,id]=b.dataset.appoint.split(':');const r=C.appoint(S,k,id);if(r.ok)toast=`${r.nm} — ${C.HEADS[k].nm} 자리`;res(r)});on('[data-die]',()=>{const r=C.orderDie(S,dsel);if(r.ok){dp=null;cut={img:codeCG(r.id,['DS1_dead','ST_d3_dead'])||anyCG(r.id,['disposal']),lb:'명령',t:r.nm,l:['「죽어.」','「네.」 망설이지 않았다.']}}res(r)});on('[data-ransom]',b=>{const r=C.ransomPay(S,+b.dataset.ransom);if(r.ok)toast=`${r.nm} 돌아왔다`;res(r)});
 on('[data-ext]',b=>{const r=C.extend(S,dsel,b.dataset.ext);if(r.ok)toast=`${r.nm} — 상한 150`;res(r)});
 on('[data-useeat]',()=>{const r=C.useEat(S,jsel);if(r.ok){cut={img:codeCG(r.id,['UH7_eat','WM8','ST_d3_dead','DS1_dead'])||anyCG(r.id,['fullmoon','disposal']),lb:'시식하다가 먹었다',t:r.nm,l:[...(r.virgin?['처녀를 가졌다.']:[]),'끝나기 전에 목덜미부터 물었다.',`경험치 +${r.x}`+(r.up?` · 레벨 +${r.up}`:'')]};jsel=null;jstep='file'}res(r)});
 on('[data-in3]',b=>{const[k,id]=b.dataset.in3.split(':'),L=(dp&&dp.L)||[],x=L.find(y=>y.u===+id);if(k==='all'){L.forEach(y=>y.sorted=1);dp=null}else{if(x)x.sorted=1;if(k==='dorm')toast=(C.toDorm(S,+id).msg)||'숙소로 올렸다';else if(k==='meat'){const r=C.send(S,+id,'meat');toast=r.ok?`도축 +${N(r.g)} G`:(r.msg||'')}}save();draw()});on('[data-insp]',()=>{const r=C.inspect(S,jsel);if(r.ok)cut={img:codeCG(r.id,['UH4_check','KD0f_kneel','KD5','KD8','KD10'])||anyCG(r.id,['intake']),lb:'신체검사',t:r.nm,l:[r.tr.join(' · '),'수치 −10 · 공포 +3']};res(r)});on('[data-capuse]',b=>{const u=[...S.jail,...S.pen].find(x=>x.u===+b.dataset.capuse),r=C.useHer(S,+b.dataset.capuse,'all');if(r.ok)cut={img:codeCG(r.id,['UH6_field','UH1_after','WM7b','TM2_vag'])||anyCG(r.id,['intake','fullmoon','textbook']),lb:'습격 현장',t:r.nm,l:[...(r.virgin?['처녀를 가졌다.']:[]),'잡자마자 그 자리에서 범했다.']};res(r)});on('[data-ause]',b=>{const r=C.alienUse(S,+b.dataset.ause);if(r.ok)cut={img:'',lb:'포로방',t:r.nm,l:[`${r.n}번째 — 묶어 둔 채로 범했다.`,`복종 ${r.obe}`]};res(r)});on('[data-rec]',b=>{cut={img:b.dataset.rec,lb:'회상',t:'',l:[]};draw()});
 on('[data-bmc]',b=>{bmc=b.dataset.bmc;draw()});on('[data-bmsell2]',b=>{bmsOpen(+b.dataset.bmsell2);draw()});on('[data-tdrug]',b=>{const r=C.useDrug(S,dsel,+b.dataset.tdrug);if(r.ok)toast=`특성 「${r.tr}」이 붙었다`;res(r)});
 on('[data-bmbuy]',b=>{const r=C.bmBuy(S,GD,+b.dataset.bmbuy);if(r.ok)toast=`${r.o.nm} — 샀다`;res(r)});on('[data-bmsell]',()=>{if(jsel==null)return;bmsOpen(jsel);jsel=null;jstep='file';hfile=0;draw()});on('[data-heal]',b=>{const r=C.useHeal(S,dsel,+b.dataset.heal);if(r.ok)toast=`내구 ${r.dur}`;res(r)});
 on('[data-sk]',b=>res(C.skUp(S,b.dataset.sk)));
 on('[data-hl]',b=>{const r=C.hiLend(S,dsel,b.dataset.hl);if(r.ok){dp=null;cut={img:anyCG(r.id,['auction','gift','misc']),lb:C.HILEND[b.dataset.hl].nm,t:r.nm,l:[r.daily?`${r.days}일 동안 하루 +${N(r.g)} G`:`+${N(r.g)} G`,`${r.days}일 뒤 돌아온다`]}}res(r)});
 on('[data-ngift]',()=>{const r=C.nobleGift(S,dsel);if(r.ok){dp=null;cut={img:anyCG(r.id,r.pass?['gift']:['disposal','execution']),lb:r.pass?'귀족 선물 — 받아들였다':'귀족 선물 — 퇴짜',t:r.nm,l:[`${r.sc} / ${r.need}`,r.pass?'적의 −20 · 습격 +5일':'그 자리에서 버려졌다 · 적의 +5']}}res(r)});
 on('[data-jdisp]',()=>{dp={t:'dsp',s:'',a:String(jsel)};jsel=null;jstep='file';draw()});on('[data-feedh]',(b,e)=>{e.stopPropagation();const[hk,uid]=b.dataset.feedh.split(':'),r=C.feedPut(S,+uid,hk);toast=r.ok?`${r.nm} — 먹이로 넣어 두었다`:(r.msg||'');if(r.ok)dp=null;save();draw()});on('[data-disp]',(b,e)=>{if(e.target.closest('[data-feedh]'))return;const[hk,uid]=b.dataset.disp.split(':'),r=C.dispatch(S,+uid,hk);if(r.ok){dp=null;cut={img:anyCG(r.id,{cook:['goblin_cook','cook_misc'],troll:['monster_feed','feeding'],smith:['smelting'],lich:['water_tank','liquor'],queen:['egg','breeding','bug_service'],butcher:['butcher','prep'],herd:['latrine','fertilizer','farm_pest']}[hk]),lb:'노동',t:`${r.nm} → ${C.HEADS[hk].at}`,l:[C.DISP[hk][0],'복귀시킬 때까지 매일 일당이 들어옵니다']}}res(r)});on('[data-recall]',b=>res(C.recall(S,+b.dataset.recall)));
 on('[data-verdict]',()=>{const r=C.verdict(S,jsel);if(r.ok){cut={img:(codeCG(r.id,r.die?['ST_d3_dead','DP_hang','DS1_dead']:['SL2_dispMast','SL2_market'])||anyCG(r.id,r.die?['execution','strangle','disposal']:['auction'])),lb:'판결 전시회',t:`${r.nm} — 「${r.die?'죽음':'삶'}」`,l:[`+${N(r.g)} G`,r.die?'그 자리에서 처형됐다':'남았다 — 다음 전시회에 또 선다']};jsel=null;jstep='file'}res(r)});
 on('[data-facup]',b=>res(C.facUp(S,b.dataset.facup)));on('[data-special]',b=>{const r=C.special(S,b.dataset.special);if(r.ok)toast=`특별 공물 ${r.n}마리 · 협력 +${r.d}`;res(r)});
 on('[data-gate]',b=>{const r=C.gateRaid(S,b.dataset.gate);if(r.ok){dnSel='';cut={img:(typeof WART!=='undefined'&&WART[r.id])||'cg/x_bg/BG41.webp',lb:'던전 약탈 · '+C.DUN[r.id].nm,t:r.win?'이겼다':'밀려났다',l:r.win?[`+${N(r.loot)} G · 병력 −${r.lost}`,r.cap?`${josa(r.cap.nm,'을','를')} 사로잡았다 — 포로방으로`:'포로방에 빈자리가 없어 데려오지 못했습니다',...(r.back||[])]:[`병력 −${r.lost}`]}}res(r)});on('[data-atame]',b=>{const r=C.alienTame(S,+b.dataset.atame);if(r.ok)toast=`${r.nm} 복종 ${r.obe}`;res(r)});on('[data-asend]',b=>{const r=C.alienSend(S,+b.dataset.asend);if(r.ok)toast=`${r.nm} → 마왕 전속 · 공격성 −${r.d}`;res(r)});
 on('[data-castle]',()=>{const r=C.castle(S);if(r.ok){dp=null;if(r.win&&!S.over)toast=`마왕성 ${r.f}층을 넘었다`}res(r)});
 on('[data-seat2]',b=>{const[id,k]=b.dataset.seat2.split(':');res(C.seat(S,id,k))});
 on('[data-mev]',b=>{const r=C.monthEv(S,GD,b.dataset.mev);dp=null;if(r.ok)toast=r.line;res(r)});
 on('[data-mest]',b=>res(C.meSpend(S,b.dataset.mest)));
 on('[data-smelt]',()=>{const u=[...S.jail,...S.pen].find(x=>x.u===jsel),r=C.smelt(S,jsel);if(r.ok){cut={img:codeCG(r.id,['FX2_in','FX2_before'])||anyCG(r.id,['smelting']),lb:'제련',t:`${r.nm} → 제철소`,l:[`${r.it.nm} +${r.it.v}`,'아이템에 추가되었습니다. 숙소 히로인에게 장착할 수 있습니다',`<span class="dd">${C.tagAdd(S,u,'제련')}</span>`]};jsel=null;jstep='file'}res(r)});
 on('[data-eq]',b=>res(C.equip(S,dsel,+b.dataset.eq)));on('[data-uneq]',b=>res(C.unequip(S,dsel,b.dataset.uneq)));on('[data-rf]',b=>{const r=C.reforge(S,+b.dataset.rf);if(r.ok)toast=`벼렸다 +${r.d} · −${N(r.c)} G`;res(r)});
 on('[data-jgift]',()=>{dp={t:'gh',s:'',a:String(jsel)};jsel=null;jstep='file';draw()});on('[data-jmoon]',()=>{const r=C.moonGive(S,jsel);if(r.ok){const M=C.moonOf(S);cut={img:anyCG(r.id,['fullmoon']),lb:'보름밤',t:r.nm,l:[r.dead?'버티지 못했다':`받아냈다 (${r.use})`,`오늘 밤 ${M.got} / ${M.need}`]};jsel=null;jstep='file'}res(r)});
 on('[data-tv]',()=>res(C.setTv(S,!(S.tv==null?1:S.tv))));
 on('#mclose',()=>{modal=null;if(S.over){S=C.newGame(GD,(Date.now()>>>0)%100000);save()}draw()});
 on('#reset',()=>{S=C.newGame(GD,(Date.now()>>>0)%100000);save();cur='hub';draw()});bind3(on,res);if(typeof bind3l==='function')bind3l(on,res);bind3b(on,res);bind3c(on,res);bind3e(on,res);bind3f(on,res);bind3g(on,res);bind3h(on,res);bind3k(on,res);if(typeof bind3z2==='function')bind3z2(on,res);if(typeof bind3z3==='function')bind3z3(on,res);if(typeof bind3zm==='function')bind3zm(on,res);if(typeof bind3zn==='function')bind3zn(on,res);if(typeof bind3zt==='function')bind3zt(on,res);if(typeof bind3zu==='function')bind3zu(on,res);if(typeof bind3zv==='function')bind3zv(on,res);if(typeof bind3zw==='function')bind3zw(on,res);if(typeof bind3zx==='function')bind3zx(on,res);if(typeof bind3zy==='function')bind3zy(on,res);if(typeof bind3zz==='function')bind3zz(on,res);if(typeof bind3zzb==='function')bind3zzb(on,res)}

/* ===== v3 ===== */

/* ===== v3（12/17）絵が主役の作り直し：枠・上の帯・左の列・場面・ホーム（牢の廊下＋ダンジョン断面図）=====
   既定：ホーム画面＝牢獄（廊下に並ぶ子）／ダンジョン全体の地図／施設地図からもカードからも同じ行動（README 12/11・12/16）。
   説明文は置かない。押せば分かる形にする（12/17）。 */
const IC={
 map:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
 bed:'<path d="M3 19v-9M3 15h18v4M21 15a4 4 0 0 0-4-4H9v4"/><circle cx="6" cy="12" r="1.5"/>',
 army:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
 war:'<path d="M5 4l12 12M19 4L7 16M4 13l4 4M16 17l4-4M6 20l-2-2M18 20l2-2"/>',
 assoc:'<path d="M4 21V9l8-6 8 6v12M9 21v-6h6v6M4 13h16"/>',
 coin:'<circle cx="12" cy="12" r="8"/><path d="M9.5 9.5h5M9.5 14.5h5M12 7v10"/>',
 log:'<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3"/>',
 bag:'<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
 lock:'<rect x="5" y="11" width="14" height="10"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 skull:'<path d="M6 14a7 7 0 1 1 12 0v3h-3v3H9v-3H6z"/><circle cx="9.5" cy="11" r="1.2"/><circle cx="14.5" cy="11" r="1.2"/>',
 flame:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 next:'<path d="M8 5l8 7-8 7z"/>',
 file:'<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/>',
 heart:'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z"/>',
 gift:'<path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0"/>',
 fang:'<path d="M5 5c2 2 12 2 14 0-1 6-3 9-4 14-1-3-2-5-3-5s-2 2-3 5C8 14 6 11 5 5z"/>',
 gate:'<path d="M5 21V9a7 7 0 0 1 14 0v12M5 21h14M12 3v18"/>',
 crown:'<path d="M4 18h16l1-10-5 4-4-7-4 7-5-4z"/>',
 pick:'<path d="M4 6c5-3 11-3 16 0M12 5v15"/>',
 feed:'<path d="M6 3v7a2 2 0 0 0 4 0V3M8 10v11M16 3c-2 2-2 7 0 9v9"/>',
 list:'<path d="M5 6h14M5 12h14M5 18h14"/>'};
const ic=(k,s)=>`<svg class="ic" viewBox="0 0 24 24" width="${s||18}" height="${s||18}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${IC[k]||''}</svg>`;
const NPCI=k=>`cg/x_npc/${k}.webp`,BGI=k=>`cg/x_bg/${k}.webp`;
const HEADIMG={cook:'F01_goblin_chef',troll:'F02_troll_captain',smith:'F03_ogre_smith',lich:'F04_lich_alchemist',queen:'F05_insect_queen',butcher:'F06_orc_butcher',herd:'F07_goblin_stablehand'};
const jlist=()=>[...[...S.jail].sort((a,b)=>C.value(b)-C.value(a)),...S.pen];
const jfind=id=>[...S.jail,...S.pen].find(x=>x.u===id);
let hfile=0; /* ホームで個人記録を開いているか */

/* ── 上の帯：爵位・日付と時計・金・二つの計器・次の襲来 ── */
function top(){const foe=CFG.foes[Math.min(S.title,4)];
 const g=(k,lb,v)=>`<div class="tg ${v>=80?'hot':v>=60?'warm':''}" title="${lb} ${Math.round(v)} / 100">${ic(k,15)}<span>${lb}</span><div class="tb"><i style="width:${Math.min(100,v)}%"></i></div><b class="n">${Math.round(v)}</b></div>`;
 const DQ=S.duel?C.duelQuote(S):null,DN=DQ&&(DQ.k==='lord'?'마왕':'총공격'),dB=!!DQ&&!S.B&&(DQ.on||!S.pending);/* 12/23：결전 が決まっていれば ここは 결전 の札 */
 const raid=S.B?['싸우는 중','alert']:dB?[DQ.on?DN+' — 결전':DN+' D-'+DQ.d,'alert']:S.pending?['습격 — 방어전','alert']:S.stage===1?[foe[1]+' · 침공 가능','go']:[foe[0]+' D-'+S.raidD,S.raidD<=7?'soon':''];
 return `<div class="t3 rank" title="${CFG.titles.join(' → ')}"><b>${CFG.titles[S.title]}</b>${typeof ttlChip==='function'?ttlChip():''}<span class="dots">${CFG.titles.map((t,i)=>`<i class="${i<S.title?'d':i===S.title?'n':''}"></i>`).join('')}</span></div>
 <div class="t3 date"><b class="n">${md(S.day)}</b><span class="n" id="clk">${C.clock(S)}</span><span class="spd">${[[0,'Ⅱ'],[1,'1'],[4,'4'],[16,'16']].map(([v,t])=>`<button class="${spd===v?'on':''}" data-spd="${v}">${t}</button>`).join('')}</span></div>
 <div class="t3 gold">${ic('coin',17)}<b class="n">${N(S.gold)}</b><small>G</small></div>
 <button class="t3 gs" data-pp="fate3" title="운명의 저울">${g('skull','카르마',S.karma)}${g('flame','공격성',S.aggr)}</button>
 <i class="t3 sp"></i>
 <button class="t3 raid ${raid[1]}" ${dB?'data-pp="duel"':'id="endday"'}>${ic('war',15)}<span>${raid[0]}</span>${dB?`<em class="bd3 ${BANDC[DQ.band]}">${DQ.band}</em>`:S.title<5&&!S.B?(()=>{const O=C.warOdds(S),A=C.autoQuote(S);return A&&A.over?`<em class="bd3 k ov">압도</em>`:`<em class="bd3 ${BANDC[O.band]}">${O.band}</em>`})():''}</button>
 <div class="t3 tools"><button data-go="items" title="아이템">${ic('bag')}</button><button data-go="log" title="기록">${ic('log')}</button></div>`}

/* ── 左の列（スマホは下） ── */
TABS.length=0;TABS.push(['hub','던전',1],['dorm','숙소',1],['army','부대',1],['deck','전쟁',1],['assoc','협회',1]);SUB.jail='hub';
const TABIC={hub:'map',dorm:'bed',army:'army',deck:'war',assoc:'assoc'};
function tabs3(){const T=todo3(),bd={hub:T.hub||'',dorm:T.dorm||'',army:T.army||'',deck:T.deck,assoc:T.env?'!':T.assoc||''};
 return TABS.map(([k,n])=>`<button class="${k===cur||SUB[cur]===k?'on':''}" data-s="${k}">${ic(TABIC[k],22)}<span>${n}</span>${bd[k]?`<em class="${bd[k]==='!'||k==='hub'||k==='army'?'r':''}">${bd[k]}</em>`:''}</button>`).join('')}

/* ── 場面（絵の一枚）：絵は切らずに全部見せ、文は横の帯に ── */
function cutv(){const Q=cut.seq&&cut.seq.length>1?cut.seq:null;if(Q){cut.i=cut.i||0;cut.img=Q[cut.i]}const img=cut.img||BGI('BG40'),last=!Q||cut.i>=Q.length-1;
 return `<div class="cut3 ${cut.img?'':'noimg'}" data-cut="1"><i class="cb" style="background-image:url(${img})"></i><div class="ci"><img src="${img}" alt="">${cut.faces&&cut.faces.length?`<div class="cf3">${cut.faces.map(f=>`<img src="${f}" alt="">`).join('')}<b class="n">×${N(cut.fn)}</b></div>`:''}</div>
 <div class="cx"><span class="lb">${cut.lb||''}</span>${last&&cut.stamp?`<b class="cst3 g${cut.stamp}">${cut.stamp}</b>`:''}<h2>${(!last&&Q&&cut.tt&&cut.tt[cut.i])||cut.t||''}</h2>${(last||!Q?cut.l:cut.ll&&cut.ll[cut.i]!=null?[cut.ll[cut.i]]:cut.l.slice(0,1)).map(x=>`<p>${x}</p>`).join('')}${last&&cut.res&&cut.res.length?`<div class="res3">${cut.res.map(([a,b,c])=>`<span><small>${a}</small><b class="n ${c||''}">${b}</b></span>`).join('')}</div>`:''}${last&&cut.acts?`<div class="cact3">${cut.acts.map(([a,b,at])=>`<button class="btn ${at&&at!=='disabled'?'m':''}" ${at||''}><b>${a}</b><small>${b}</small></button>`).join('')}</div>`:''}
 ${Q?(Q.length>14?`<div class="dots num n">${cut.i+1} / ${Q.length}</div>`:`<div class="dots">${Q.map((_,i)=>`<i class="${i<=cut.i?'on':''}"></i>`).join('')}</div>`):''}${Q&&Q.length>6&&!last?`<button class="sk3" data-cutskip="1" aria-label="skip">${ic('next',14)}${ic('next',14)}</button>`:''}<span class="nx">${last?ic('x',16):ic('next',16)}</span></div></div>`}

/* ── ホーム：地上／牢の廊下／牢獄区画／施設／深部 ── */
const faces=(us,cap)=>{const L=us.slice(0,5);return `${L.map(u=>`<img src="${P(u.id)}" alt="">`).join('')}${us.length>5?`<b class="n">+${us.length-5}</b>`:''}${cap?`<b class="n cap">${us.length}/${cap}</b>`:''}`};
const pips=c=>{const n=c>=80?5:c>=60?4:c>=40?3:c>=20?2:1;return `<span class="rp" title="${C.coopStage(c)} ${c}">${[1,2,3,4,5].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</span>`};
function tile(o,u){/* o＝部屋、u＝選んでいる子（いれば送り先として光る） */
 let cls=o.cls||'',attr=o.pp?`data-pp="${o.pp}"`:o.go?`data-go="${o.go}"`:'',val='';
 if(u){const d=o.drop&&o.drop(u);if(d&&!d.lock){cls+=' drop';attr=d.attr;val=d.val}else{cls+=' dim';attr='disabled';val=d&&d.lock?`${ic('lock',13)} ${d.lock}`:''}}
 return `<button class="rt ${cls} ${o.img?'art':''}" ${attr}>${o.img?`<i class="ri" style="background-image:url(${o.img})${o.pos?';background-position:'+o.pos:''}"></i>`:o.ic?`<i class="rg">${ic(o.ic,54)}</i>`:''}
 <span class="rn">${o.nm}</span>${!u&&!o.lock&&o.go&&TILEDOT[o.go]?dot3(TILEDOT[o.go](todo3()),'할 일'):''}${u?`<span class="rv n">${val}</span>`:`<span class="rs">${o.st||''}</span>`}${!u&&o.tag?`<em class="rtag ${o.tc||''}">${o.tag}</em>`:''}${!u&&o.pg!=null?`<i class="rpg"><i style="width:${Math.min(100,o.pg)}%"></i></i>`:''}${wkDots(o)}</button>`}
function hub(){const u=jfind(jsel);if(!u){jsel=null;hfile=0;jstep='file'}
 const job=ex=>S.jobs.filter(j=>j.ex===ex).map(j=>j.u),foe=CFG.foes[Math.min(S.title,4)],nd=C.quotaNeed(S),f=C.forecast(S),now=C.now(S),G=k=>k==='cook'&&C.cookQuote?N((C.cookQuote(S,u.u,'grill','salt','grain')||{g:C.price(S,u,k)}).g)+' G~':N(C.price(S,u,k))+' G',
  full=ex=>C.slotsUsed(S,ex)>=C.slotsOf(S,ex),hungry=Object.keys(C.TROOP).filter(k=>S.troops[k]>0&&!(C.foodOf(S)[k]||[]).length&&C.fullOf(S,k)<=1).length,spec=C.specOf(S).filter(h=>!h.hero).length,mleft=30-(S.day-1)%30;
 const F={
  top:[{nm:'헌터 협회',go:'assoc',img:BGI('BG35'),pos:'50% 30%',st:`주문 <b class="n">${(L=>L.filter(o=>o.done).length+' / '+L.length)(C.orderBoard(S).L)}</b> · 대회 ${C.contestOn(S)?'<b class="r">오늘</b>':(10-S.day%10)+'일 뒤'}${S.pact?` · 관계 <b class="n">${S.rel}</b>`:''}`,tag:S.event&&S.event.t==='envoy'?'사자':C.orgOf(S)&&C.aOpen(S,'organ')?'장기 D-'+Math.max(0,C.orgOf(S).until-S.day):'',tc:'r',drop:x=>S.pact?{attr:'data-go="assoc"',val:'협회로'}:{lock:'밀약'}},
   {nm:'암시장',go:'bm',img:BGI('BM_market'),pos:'30% 40%',st:`새 물건 <b class="n">${5-(S.day-1)%5}</b>일`,drop:x=>({attr:'data-bmsell="1"',val:N(C.bmSellQuote(S,x))+' G'})},
   {nm:'지상 약탈',pp:'sor',img:BGI('BG36'),pos:'50% 25%',st:(S.sortieT||0)>now?'출격 중 '+C.left(S,S.sortieT):'출격 가능',tag:typeof newReg==='function'&&newReg().length?'새 약탈지 '+newReg().length:C.coalOf(S).on?'연합 '+C.coalOf(S).n:'',tc:'r'}],
  b1:[{nm:'숙소',go:'dorm',img:S.dorm[0]?P(S.dorm[0].id):BGI('BG41'),pos:S.dorm[0]?'50% 15%':'50% 60%',cls:'mine',st:faces(S.dorm,C.dormCap(S)),drop:x=>S.dorm.length>=C.dormCap(S)?{lock:'가득'}:{attr:'data-do="dorm"',val:S.dorm.length+' / '+C.dormCap(S)}},
   {nm:'간수실',go:'room',img:BGI('PL_jail'),pos:'50% 50%',cls:'mine',st:`Lv <b class="n">${S.me.lv}</b>${(S.demons||[]).length?` · 마족 <b class="n">${S.demons.length}</b>`:''}`,tag:S.me.lv>=5&&!C.moonOn(S)&&S.moonD<=3?'보름 D-'+S.moonD:'',tc:''},
   ...(C.moonOn(S)?[{nm:'보름밤',pp:'moon::',img:mnHome(),pos:'50% 12%',cls:'mine moonT',st:(M=>`<b class="n ${M.got>=M.need?'k':'r'}">${N(M.got)}</b> / ${N(M.need)}`)(C.moonOf(S)),tag:(1-S.moonD)+' / 3',tc:'r'}]:[]),
   {nm:'병영',go:'army',img:BGI('BM_troop'),pos:'50% 30%',cls:'mine',st:`병력 <b class="n">${N(Object.values(S.troops).reduce((a,b)=>a+b,0))}</b>`,tag:hungry?'먹이 없음':spec?'특수 개체':'',tc:'r',drop:x=>({attr:'data-js="unit"',val:'먹이'})}],
  b2:[{nm:'주방',pp:'rm::11',img:NPCI(HEADIMG.cook),coop:C.coopOf(S,'cook'),st:faces(job('cook'),C.slotsOf(S,'cook')),tag:(J=>J.length?(b=>b?'상함 '+b:(n=>n?'개봉 '+n:'독 '+J.length+' / '+C.brewCap(S))(J.filter(j=>C.brewInfo(S,j).capped).length))(J.filter(j=>j.bad).length):'')(C.brewOf(S)),tc:'',drop:x=>full('cook')?{lock:'가득'}:{attr:'data-ex="cook"',val:G('cook')}},
   {nm:'도축장',pp:'rm::12',img:NPCI(HEADIMG.butcher),coop:C.coopOf(S,'butcher'),st:`시세 <b class="n ${S.market.meat<0?'r':'k'}">${sg(S.market.meat)}%</b>`,drop:x=>({attr:'data-js="meat"',val:G('meat')})},
   {nm:'정제소',pp:'rm::14',img:NPCI(HEADIMG.lich),coop:C.coopOf(S,'lich'),st:faces(job('ext'),C.slotsOf(S,'ext')),drop:x=>full('ext')?{lock:'가득'}:{attr:'data-ex="ext"',val:G('ext')}},
   {nm:'농장',pp:'rm::16',img:NPCI(HEADIMG.queen),coop:C.coopOf(S,'queen'),tag:C.milkList(S).length?'착유 '+C.milkList(S).length:'',tc:'',st:faces(S.out.filter(o=>!o.dorm&&o.ex!=='teach').map(o=>o.u),0)||'비어 있음',drop:x=>({attr:'data-lendtab="1"',val:G('rent')})},
   {nm:'제철소',pp:'rm::13',img:NPCI(HEADIMG.smith),coop:C.coopOf(S,'smith'),st:`장비 <b class="n">${S.items.filter(x=>x.k==='gear').length}</b>`,drop:x=>({attr:'data-smelt="1"',val:'장비'})},
   {nm:'노역',pp:'dsp',img:wkPic('smith'),pos:'50% 16%',st:faces((S.disp||[]).map(d=>d.u),0)||'비어 있음',tag:C.fortOf(S)?'진지 '+C.fortOf(S):'',drop:x=>({attr:'data-jdisp="1"',val:'노역'})}],
  deep:[{nm:'던전 약탈',pp:'gate',img:BGI('BG38'),pos:'50% 55%',st:`포로 <b class="n">${(S.alien||[]).length}/${C.alienCap(S)}</b>`},
   {nm:foe[1].split(' ')[0]+'령',pp:'rm::31',img:BGI('BG39'),pos:'50% 22%',cls:S.pending||S.raidD<=7?'warn':'',st:foe[S.stage===1?1:0],tag:S.pending?'습격':S.stage===1?'침공 가능':'D-'+S.raidD,tc:S.pending||S.raidD<=7?'r':''},
   {nm:'마왕성',pp:'trib',img:NPCI('N01a_demon_lord'),st:`상납 <b class="n">${S.quota.done}</b> / ${nd}`,tag:'D-'+mleft,tc:mleft<=7&&S.quota.done<nd?'r':'',pg:S.quota.done/nd*100,drop:x=>({attr:'data-do="trib"',val:'상납'})},
   ...(S.title>=5?[{nm:'마왕성 문',pp:'castle',img:BGI('BG42'),cls:'warn',st:`${S.castle||0} / 5층`}]:[])]};
 /* 12/18 クライアントの流れ②：記録の窓に「送る先」の一覧（部屋を押す方式と同じ行き先・同じ値段） */
 const dests=x=>[...F.b1,...F.b2,...F.top,...F.deep].filter(o=>o.drop).map(o=>({o,d:o.drop(x)}));
 const row=(nm,L)=>`<div class="fl"><span class="fn">${nm}</span><div class="fr">${L.map(o=>tile(o,u)).join('')}</div></div>`;
 const list=[...S.jail].sort((a,b)=>C.value(b)-C.value(a)),cap=Math.max(8,Math.min(C.jailCap(S),S.jail.length+2));
 const cells=list.map(r=>`<button class="cell ${r.u===jsel?'sel':''} ${r.in===S.day?'new':''}" data-hsel="${r.u}"><img src="${jimg(r)}" alt="" loading="lazy"><i class="ct ${T(r).cl}"></i>${r.in===S.day?'<em class="cnew">NEW</em>':''}${typeof owTag==='function'?owTag(r):''}${r.pen?'<em class="cpen">우리</em>':''}${typeof ogBadge==='function'?ogBadge(r):''}<span class="cn">${r.kind?`<small class="ck">${r.t==='o'?'소모품':r.kind.replace(/ \d+$/,'')}</small>`:''}${r.nm}</span><span class="cv n">${C.weigh(r).kg} kg</span><i class="cb3"><i class="k" style="width:${Math.min(100,100*r.dur/r.durMax)}%"></i><i class="m" style="width:${Math.min(100,r.st.spi)}%"></i></i></button>`).join('')+Array.from({length:Math.max(0,Math.min(cap-S.jail.length,list.length>7?2:8-list.length))},()=>'<i class="cell empty"></i>').join('');
 const Q=C.quests(S);
 const side=u?`<div class="sel3"><div class="si"><img src="${jimg(u)}" alt=""><button class="sx" data-hsel="${u.u}" title="선택 해제">${ic('x',16)}</button></div>
   <div class="sn"><i class="gr ${T(u).cl}"></i><b>${u.nm}</b><small>${T(u).nm}${u.ty?' · '+u.ty:''}</small></div>
   <div class="pth p4"><span>건강<b class="n">${Math.round(u.dur)}</b></span><span>정신<b class="n">${u.st.spi}</b></span><span>무게<b class="n">${C.weigh(u).kg}</b></span><span>체력<b class="n">${u.st.vit}</b></span></div>
   <div class="chips3">${C.traits(u).slice(0,u.insp?9:2).map(t=>`<span>${t}</span>`).join('')}</div>
   <div class="sb"><button class="b3" data-hfile="1">${ic('file',17)}<span>기록</span></button><button class="b3" data-js="use">${ic('heart',17)}<span>시식</span></button><button class="b3" data-jgift="1">${ic('gift',17)}<span>선물</span></button>${C.moonOn(S)?`<button class="b3" data-mnopen="${u.u}">${ic('crown',17)}<span>보름밤</span></button>`:''}<button class="b3 r" data-do="eat">${ic('fang',17)}<span>먹기</span></button></div>
   <div class="dst3"><h4>이송</h4>${dests(u).map(({o,d})=>d&&!d.lock?`<button class="dr" ${d.attr}><i style="background-image:url(${o.img||''})"></i><span>${o.nm}</span><b class="n">${d.val}</b></button>`:`<button class="dr off" disabled><i style="background-image:url(${o.img||''})"></i><span>${o.nm}</span><b>${ic('lock',12)} ${d&&d.lock||''}</b></button>`).join('')}</div></div>`
  :`${typeof goal3==='function'?goal3():''}${typeof dday3==='function'?dday3():''}${typeof colCard==='function'?colCard():''}<div class="q3"><h3>의뢰 <span class="n">${Q.filter(x=>x.done).length} / ${Q.length}</span></h3>${[...Q].sort((a,b)=>a.done-b.done||(b.main?1:0)-(a.main?1:0)).map(x=>`<button class="qr ${x.done?'done':''} ${x.main?'main':''}" data-pp="q::${x.id}" title="${x.from}"><small>${x.from.split(' · ').pop()}</small><b>${x.nm}</b><i class="qb"><i style="width:${x.have/x.need*100}%"></i></i><span class="n">${x.done?'완료':x.have+' / '+x.need}</span></button>`).join('')}</div>
   <div class="q3 news"><h3>소식</h3>${S.log.slice(0,5).map(l=>`<p class="${l.c||''}"><small class="n">${md(l.d)}</small>${l.t}</p>`).join('')}</div>`;
 const corH=`<div class="corh"><b>감옥</b><span class="n">${S.jail.length} / ${C.jailCap(S)}</span>${S.jail.length?`<span class="n r" title="하루 방치 손해">−${N(f.idle)} G/일</span>`:''}<i class="sp"></i>${typeof jbulkBtn==='function'?jbulkBtn():''}<button class="hb3" data-pp="flv" title="급식 — 굶기기 · 보통 · 많이 먹이기 (살이 빠지고 찐다)">${ic('feed',15)}급식 ${C.feedLv(S,'jail').nm}</button><button class="hb3" data-go="jail" title="명단">${ic('list',15)}명단</button></div>`;
 /* 12/23 조감도：部屋の表（F）・札・右の欄はそのまま渡す。?flat=1 で前の並びに戻る */
 const iso=typeof hubIso==='function'?hubIso({F,u,cells,side,corH,list}):'';if(iso)return iso+(u&&(hfile||jstep!=='file')?jpop(u):'');
 return `<div class="home ${u?'picking':''}"><section class="dmap">
  ${row('지상',F.top)}
  <div class="fl"><span class="fn">B1 감옥</span><div class="cor"><i class="cbg" style="background-image:url(${BGI('PL_jail')})"></i>
   ${corH}
   <div class="cells ${list.length>14?'many':''}">${cells}</div></div></div>
  ${yard3(u)}
  ${row('',F.b1)}${row('B2 시설',F.b2)}${row('심부',F.deep)}
 </section><aside class="hs3">${side}<button class="reset3" id="reset">새 게임</button></aside></div>${u&&(hfile||jstep!=='file')?jpop(u):''}`}

/* ── v3 の押し方 ── */
function bind3(on,res){
 on('#tabs button',b=>{cur=b.dataset.s;sc=null;carry=null;jsel=null;hfile=0;jstep='file';dp=null;draw()});
 on('[data-hsel]',b=>{const id=+b.dataset.hsel;jsel=jsel===id?null:id;hfile=0;jstep='file';draw()});
 on('[data-hfile]',()=>{hfile=1;jstep='file';draw()});
 on('.home [data-go]',b=>{cur=b.dataset.go;hfile=0;if(cur!=='assoc')jsel=null;dp=null;draw()});
}



/* 長い場面の列を最後まで飛ばす（結果の札は最後の1枚に出る）。先に i を最後の手前へ → 元の「次へ」の処理が最後へ進める */
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('click',e=>{const t=e.target&&e.target.closest?e.target.closest('[data-cutskip]'):null;if(t&&cut&&cut.seq)cut.i=cut.seq.length-2},true);

/* ===== v3-b：個人記録（牢）・部屋の画面・送った結果の札 ===== */
const V3P={};                       /* v3 のポップアップ。無ければ旧 dpv0 */
function dpv(){const f=V3P[dp.t];const h=f&&f();if(!dp){setTimeout(draw,0);return ""}return h||dpv0()}
const box3=(inner,cls,bg)=>`<div class="mdl m3" ${bg||'data-ppbg="1"'}><div class="bx3 ${cls||''}">${inner}</div></div>`;
const xbtn=attr=>`<button class="x3" ${attr} title="닫기">${ic('x',18)}</button>`;
const gauge=(n,v,m,c)=>`<div class="g3"><span>${n}</span>${bar(v,m,c)}<b class="n">${Math.round(v)}</b></div>`;
/* 送り先：絵（その子のその場面／無ければ相手の顔）・名前・値 */
const thumbOf=(u,k)=>({cook:anyCG(u.id,SENDCG.cook)||NPCI(HEADIMG.cook),meat:anyCG(u.id,SENDCG.meat)||NPCI(HEADIMG.butcher),ext:anyCG(u.id,SENDCG.ext)||NPCI(HEADIMG.lich),rent:anyCG(u.id,SENDCG.rent)||NPCI(HEADIMG.queen),
 smelt:codeCG(u.id,['FX2_in','FX2_before'])||anyCG(u.id,['smelting'])||NPCI(HEADIMG.smith),unit:anyCG(u.id,SENDCG.ration)||BGI('BM_troop'),trib:anyCG(u.id,SENDCG.trib)||NPCI('N01a_demon_lord'),
 teach:anyCG(u.id,['textbook','assoc_toilet'])||'cg/generic/TM1_lecture.webp',bm:codeCG(u.id,['SK_trunk2_zip','SK_trunk1_stuff','SL2_market'])||anyCG(u.id,['trunk_sale'])||BGI('BM_girl'),auction:anyCG(u.id,SENDCG.auction)||NPCI('N04_broker'),organ:codeCG(u.id,['SK_org1_teary'])||anyCG(u.id,SENDCG.organ)||NPCI('N05_doctor'),
 lab:anyCG(u.id,SENDCG.lab)||BGI('BG35'),verdict:codeCG(u.id,['SL2_dispMast','SL2_market'])||NPCI('N02_assoc_chairman'),dorm:P(u.id),disp:''})[k]||'';
function dests(u){const G=k=>N(C.price(S,u,k))+' G',full=ex=>C.slotsUsed(S,ex)>=C.slotsOf(S,ex),A=(k,nm,attr,val)=>({k,nm,attr,val,lock:C.aLock(S,k)});
 return {dg:[{k:'dorm',nm:'숙소',attr:'data-do="dorm"',val:S.dorm.length+' / '+C.dormCap(S),lock:S.dorm.length>=C.dormCap(S)?'가득':''},
   {k:'cook',nm:'주방',attr:'data-ex="cook"',val:G('cook'),lock:full('cook')?'가득':''},{k:'meat',nm:'도축장',attr:'data-js="meat"',val:G('meat')},
   {k:'ext',nm:'정제소',attr:'data-ex="ext"',val:G('ext'),lock:full('ext')?'가득':''},{k:'rent',nm:'대여',attr:'data-ex="rent"',val:G('rent')},
   {k:'smelt',nm:'제철소',attr:'data-smelt="1"',val:'장비'},{k:'unit',nm:'병영',attr:'data-js="unit"',val:'먹이'},{k:'disp',nm:'노동',attr:'data-jdisp="1"',val:'일당'},
   {k:'trib',nm:'마왕성',attr:'data-do="trib"',val:'상납'},{k:'bm',nm:'암시장',attr:'data-bmsell="1"',val:(a=>a[0]===a[1]?a[0]+' G':a[0]+'~'+a[1]+' G')([N(C.bmSellQuote(S,u)),N(C.bmSellQuote(S,u,'ona'))])}],
  as:[A('teach','협회 대여',`data-teachopen="${u.u}"`,N(teachBest(u).g)+' G'),A('auction','경매','data-ex="auction"',G('auction')),(q=>({k:'organ',nm:'장기 의뢰',attr:`data-orggo="${u.u}"`,val:q?'+'+N(C.orgQuote(S,u).g)+' G':'',lock:C.aLock(S,'organ')||(q?'':'D-'+C.orgIn(S))}))(C.orgOf(S)),A('lab','연구소',`data-labopen="${u.u}"`,(q=>`+${q.n} · ×${q.q}`)(C.labQuote(S,u))),A('verdict','판결 전시회','data-verdict="1"','')]}}
const dtile=(u,d)=>{const im=thumbOf(u,d.k);return `<button class="dt ${d.lock?'lock':''}" ${d.lock?'disabled':d.attr}>${im?`<img src="${im}" alt="" loading="lazy">`:`<i class="dti">${ic('pick',30)}</i>`}<b>${d.nm}</b><span class="n">${d.lock?ic('lock',12)+' '+d.lock:d.val}</span></button>`};
let ftab='go';
function jfile3(u){const w=C.weigh(u),p=C.paths(S,u),D=dests(u),seen=Object.keys((S.seen||{})[u.id]||{});
 const tabs=[['go','보낼 곳'],['body','몸'],['rec','회상 '+seen.length]];
 const pane=ftab==='body'?`<div class="kv3">${[['키 · 몸무게',`${w.cm} cm · ${w.kg} kg`],['살',w.flesh+' kg'],['내장',w.gut+' kg'],['뼈',w.bone+' kg'],['피',`${w.blood} kg`],['배설물',`${w.dung} kg`],['넣은 물',`${w.water} kg`],['관장 → 방혈 → 지육 → 정육',`${w.emptyKg} → ${w.bledKg} → ${w.carcass} → ${w.lean} kg`]].map(([a,b])=>`<span>${a}</span><b class="n">${b}</b>`).join('')}</div>
   <div class="row3">${u.insp?'':`<button class="btn" data-insp="1">신체검사</button>`}<button class="btn" data-js="body">물 · 관장</button>${(u.truth||0)<3?'<button class="btn" data-paper="1">순직 기사</button>':''}</div>`
  :ftab==='rec'?`<div class="rec3">${seen.map(f=>`<img src="cg/${u.id}/${f}" data-rec="cg/${u.id}/${f}" alt="" loading="lazy">`).join('')||'<i class="none3">—</i>'}</div>`
  :`<div class="dgrid">${D.dg.map(d=>dtile(u,d)).join('')}</div><h4 class="h4">협회${S.pact?` <span class="n">관계 ${S.rel}</span>`:''}</h4><div class="dgrid">${D.as.map(d=>dtile(u,d)).join('')}</div>`;
 return box3(`<div class="f3L"><img src="${jimg(u)}" alt=""></div>
 <div class="f3R">${xbtn('data-js=""')}
  <div class="f3h"><i class="gr ${T(u).cl}"></i><h1>${u.nm}</h1><small>${T(u).nm}${u.ty?' · '+u.ty:''}</small><b class="n f3v">${N(C.value(u))}<small> G</small></b></div>
  <div class="chips3 flat">${(u.insp?C.traits(u):C.traits(u).slice(0,2).concat(C.traits(u).length>2?['?']:[])).map(t=>`<span>${t}</span>`).join('')}</div>
  <div class="f3g"><div>${gauge('내구',u.dur,u.durMax,'k')}${gauge('지능',u.int,100,'')}${gauge('복종',u.obe,100,'g')}${gauge('수치',u.shame,100,'c')}${gauge('공포',u.fear,100,'r')}</div>
   <div>${[['근력','str'],['체력','vit'],['마력','mag'],['민첩','agi'],['정신','spi']].map(([k,i])=>gauge(k,u.st[i],100,'')).join('')}</div></div>
  <div class="tabs3 t3b">${tabs.map(([k,n])=>`<button class="${ftab===k?'on':''}" data-ftab="${k}">${n}</button>`).join('')}<i class="sp"></i><button class="b3i" data-js="use">${ic('heart',15)}시식</button><button class="b3i" data-jgift="1">${ic('gift',15)}선물</button><button class="b3i r" data-do="eat">${ic('fang',15)}먹기</button></div>
  <div class="f3p">${pane}</div></div>`,'file3','data-jbg="1"')}
function jpop(u){return jstep==='file'?jfile3(u):jpop0(u)}

/* 部屋の画面：相手の顔・協力・中にいる子・牢から入れる */
const ROOM3={11:{hk:'cook',ex:'cook',nm:'주방',who:'고블린 요리장',stock:['dish','요리']},12:{hk:'butcher',ex:'meat',nm:'도축장',who:'오크 도축장'},13:{hk:'smith',ex:'smelt',nm:'제철소',who:'오우거 대장장'},
 14:{hk:'lich',ex:'ext',nm:'엑기스 정제소',who:'리치 연금술사',stock:['ext','엑기스']},16:{hk:'queen',ex:'rent',nm:'농장',who:'벌레 여왕'},17:{hk:'herd',ex:'',nm:'가축 우리',who:'고블린 가축지기'}};
V3P.rm=()=>{const R=ROOM3[dp.a];if(!R)return'';const c=C.coopOf(S,R.hk),now=C.now(S),E=CFG.exits[R.ex],
  inside=R.ex==='rent'?S.out.filter(o=>!o.dorm&&o.ex!=='teach').map(o=>[o.u,(RT[o.m]?RT[o.m].nm+' · ':'')+backIn(o)]):R.ex&&E&&E.slots?S.jobs.filter(j=>j.ex===R.ex).map(j=>[j.u,C.left(S,j.end!=null?j.end:(j.done-1)*1440)]):[],
  cap=E&&E.slots&&C.slotsOf(S,R.ex),fullR=cap&&inside.length>=cap,cand=R.ex?[...S.jail].sort((a,b)=>C.value(b)-C.value(a)):[],
  WF=C.SPECIAL[R.hk]&&C.SPECIAL[R.hk].f,gq=u=>{const s=u.st,hi=Object.keys(s).sort((a,b)=>s[b]-s[a])[0];return({str:'무기',agi:'무기',mag:'장신구'}[hi]||'방어구')+' +'+Math.round((s.str+s.vit+s.mag+s.agi+s.spi)/5)},val=u=>R.ex==='smelt'?gq(u):(R.ex==='rent'?'건강 '+Math.round(u.dur):R.ex==='ext'?'마력 '+u.st.mag:C.weigh(u).flesh+' kg')+'</span><span class="cg n">'+N(C.price(S,u,R.ex))+' G';
 const card=(u,sub,attr)=>`<button class="mc ${attr?'':'still'}" ${attr||'disabled'}><img src="${attr?(R.ex==='rent'&&rown(u,RT[rmeth])||jimg(u)):P(u.id)}" alt="" loading="lazy"><i class="ct ${T(u).cl}"></i>${attr&&WF&&WF(u)?'<em class="wok">✓</em>':''}<span class="cn">${u.nm}</span><span class="cv n">${sub}</span></button>`;
 return box3(`<div class="r3L"><img src="${NPCI(HEADIMG[R.hk])}" alt=""><div class="r3n"><small>${R.who}</small><b>${R.nm}</b><div class="r3c">${pips(c)}<span>${C.coopStage(c)}</span><b class="n">${c}</b></div>${R.ex==='rent'?`<div class="rst3">${gauge('포만감',Math.round(C.fullAt(S,R.hk)),100,'')}${gauge('스트레스',C.facStress(S,R.hk),100,'r')}</div>`:''}${C.SPECIAL[R.hk]?`<div class="want3"><small>원하는 것</small><b>${C.SPECIAL[R.hk].nm}</b><span class="n">${C.specialHave(S,R.hk).length} / ${C.SPECIAL[R.hk].n}</span></div>`:''}
   <div class="row3"><button class="btn" data-pp="hd::${R.hk}">${ic('gift',14)} 선물 · 교환</button></div></div></div>
  <div class="r3R">${xbtn('data-pp=""')}
   ${R.hk==='herd'?`<h4 class="h4">우리 <span class="n">${S.pen.length} / ${C.penCap(S)}</span></h4><div class="mcs">${S.pen.map(u=>card(u,C.weigh(u).kg+' kg',`data-rpick="${u.u}"`)).join('')||'<i class="none3">—</i>'}</div>`
   :`${R.ex==='meat'?`<div class="pth"><span>고기 시세<b class="n ${S.market.meat<0?'r':'k'}">${sg(S.market.meat)}%</b></span><span>도축장 호감<b class="n">${sg(C.favOf(S,'butcher'))}</b></span></div>`:''}
    ${R.ex!=='meat'&&R.ex!=='smelt'?`<h4 class="h4">안에 있음 <span class="n">${inside.length}${cap?' / '+cap:''}</span>${R.stock?`<span class="n st3">${R.stock[1]} ${S.items.filter(x=>x.k===R.stock[0]).length}</span>`:''}</h4><div class="mcs">${inside.map(([u,t])=>card(u,t,'')).join('')}${cap?Array.from({length:Math.max(0,cap-inside.length)},()=>'<i class="mc empty"></i>').join(''):inside.length?'':'<i class="none3">—</i>'}</div>`:''}
    ${R.ex==='smelt'?`<h4 class="h4">만든 장비 <span class="n">${S.items.filter(x=>x.k==='gear').length}</span></h4><div class="gear3">${S.items.filter(x=>x.k==='gear').slice(0,6).map(it=>`<span>${it.nm}<b class="n k">+${it.v}</b></span>`).join('')||'<i class="none3">—</i>'}</div>`:''}
    <h4 class="h4">감옥에서 넣기${R.ex==='rent'?`<span class="bq rmm">${ROUTES.routes.filter(r=>r.place==='farm'&&r.ex==='rent'&&(!r.need||gimg(r))).map(r=>`<button class="${rmeth===r.id?'on':''}" data-rmm="${r.id}">${r.nm}</button>`).join('')}</span>`:''}</h4><div class="mcs ${fullR?'off':''}">${cand.map(u=>card(u,val(u),`data-rsend="${R.ex}:${u.u}"`)).join('')||'<i class="none3">—</i>'}</div>`}
  </div>`,'room3')};

/* 送った直後の一枚：説明文ではなく結果の札 */
function sendEx3(k,rt){const u=jfind(jsel);if(!u)return{ok:0};const g0=S.gold,k0=S.karma,r=C.send(S,jsel,k,rt&&rt.m?rt.id:undefined,rt&&ROUTES.places[rt.place].hk),CGL=rt&&rt.genres.length?rt.genres:SENDCG[k];
 if(r.ok){const E=CFG.exits[k],d=S.gold-g0,dk=S.karma-k0;cut={seq:seqCG(u.id,CGL,u.u),img:anyCG(u.id,CGL),lb:rt&&rt.m?E.nm+' · '+rt.nm:E.nm,t:`${u.nm}`,l:[],
   res:[...(d?[['자금',sg(d)+' G',d>0?'k':'r']]:[]),...(d>0&&typeof gTo==='function'?[['= 병사',gTo(d),'']]:[]),...(!E.keep&&!E.days?[['','돌아오지 않음','r']]:[]),...(E.days?[['완성',E.days+'일 뒤','']]:[]),...(E.keep?[['복귀',(E.back||1)>1?E.back+'일 뒤':'내일',''],['내구','−'+E.wear,'r']]:[]),...(C.ARELUP[k]&&S.pact?[['관계','+'+C.ARELUP[k],'k']]:[]),...(dk>0?[['카르마','+'+(Math.round(dk*10)/10),'r']]:[])]};
  if(!E.keep)C.tagAdd(S,u,E.nm);jsel=null;jstep='file';hfile=0;dp=null}return r}
const BUS3=['data-smelt="1"','data-bmsell="1"','data-jdisp="1"','data-verdict="1"','data-jgift="1"','data-do="dorm"','data-do="trib"'];
const bus3=()=>`<div id="bus3" hidden>${BUS3.map(a=>`<button ${a}></button>`).join('')}</div>`;
function bind3b(on,res){
 on('[data-ex]',b=>res(sendEx3(b.dataset.ex)));
 on('[data-ftab]',b=>{ftab=b.dataset.ftab;draw()});
 on('[data-rpick]',b=>{jsel=+b.dataset.rpick;dp=null;hfile=0;jstep='file';cur='hub';draw()});
 on('[data-rsend]',b=>{const[k,id]=b.dataset.rsend.split(':');jsel=+id;hfile=0;
  if(k==='meat'){dp=null;jstep='meat';cur='hub';draw();return}
  if(k==='smelt'){dp=null;const e=document.querySelector('#bus3 [data-smelt]');if(e)e.click();return}
  res(sendEx3(k,k==='rent'?RT[rmeth]:null))});
 on('[data-rmm]',b=>{rmeth=b.dataset.rmm;draw()});
}

/* ===== v3-c：協会（面会室）・関係のはしご・使者（確：月1回、1人目は固定、2人目から三択＋拷問で交渉）===== */
SENDCG.teach=['textbook','assoc_toilet'];SENDCG.lab=['assoc_toilet','textbook'];
const EVI=f=>`cg/x_envoy/EV_${f}.webp`;
/* 協会の使者の絵：大きい所は その人の登場の絵（EV_look_*）、小さい印は 顔の切り抜き（tools/build_envoy_face.py）。黒い背広の男（N03_envoy）は使わない（12/22 ユーザー） */
/* 12/24 束 M：来た時の絵は 던전 の入口（② ＝ look_2d）。① は 縁なし眼鏡・高慢な顔が抜けた絵だったので 今の絵のまま（頼み直し中）。③ は そのまま */
const ENVLK=['look_1','look_2d','look_3a'];
const ENVI=()=>EVI(ENVLK[C.envV(S)-1]),ENVF=()=>NPCI(['N03a_envoy1','N03b_envoy2','N03c_envoy3'][C.envV(S)-1]);
/* はしご：関係で開く順（確 12/17）。顔は協会側の人物 */
/* 12/22 ユーザー「교재 대여에는 왜 사자가 나옴?」→ 교재 대여 の相手は 協会教育院（企画_行き先の整理.md）。使者ではない。札と はしごの小さい絵は 教育院の講義の絵（textbook・TM1_lecture）にした。
   元は黒い背広の男（N03）の絵が入っていた所を、使者の顔に機械的に差し替えたのが間違い。大きい左の絵（今の窓口）だけ 密約の使者のまま */
const TEACHG=['textbook','assoc_toilet'],TEACHI='cg/generic/TM1_lecture.webp';
const LADDER=[{at:0,k:'teach',nm:'협회 대여',env:1,th:TEACHI},{at:20,k:'organ',nm:'장기 의뢰',npc:'N05_doctor'},{at:30,k:'auction',nm:'VVIP 경매',npc:'N04_broker'},{at:40,k:'lab',nm:'접대 · 연구소',env:1},
 {at:60,k:'show',nm:'품평회',npc:'N04_broker'},{at:70,k:'verdict',nm:'판결 전시회',npc:'N02_assoc_chairman'},{at:80,k:'ship',nm:'교살 쇼 · 전속',npc:'N02_assoc_chairman'}];
const envNext=()=>{const E=C.envOf(S.env||0);return Math.max(0,E.d-S.day)};
function ladder3(){const r=S.pact?S.rel:-1;return `<div class="lad">${LADDER.map(L=>{const open=r>=L.at,next=!open&&LADDER.find(x=>x.at>r)===L;
  return `<div class="ls ${open?'on':''} ${next?'nx':''}"><img src="${L.th||(L.env?ENVF():NPCI(L.npc))}" alt=""><b class="n">${L.at}</b><span>${L.nm}</span>${open?'':ic('lock',12)}</div>`}).join('')}</div>`}
/* 12/18 協会の空き画面：밀약 전でも「협회 의뢰」と「밀약 후 열리는 거래」を出す（企画_クライアントの流れ ③） */
function asq3(){const Q=C.quests(S).filter(q=>q.from==='협회');return `<div class="asq3"><h4 class="h4">협회 의뢰</h4>${Q.map(q=>`<div class="aq ${q.done?'ok':''}"><b>${q.nm}</b>${bar(q.have,q.need,q.done?'k':'')}<span class="n">${q.have} / ${q.need}</span><em>${q.rw}</em></div>`).join('')||'<i class="none3">의뢰 없음</i>'}
 <h4 class="h4">관계</h4><div class="aq"><b>${S.pact?'밀약':'밀약 전'}</b><span class="n">${S.pact?S.rel+' / 100':'거래 잠김 · 밀약 필요'}</span></div></div>`}
/* 12/22 整頓（ユーザー「너무 UI가 난잡한데?」）：札を 2 つの束に分ける。거래＝女を出して金にする所／행사＝開く・出す催し。牢の子を選んだ時は 送れる所だけを 1 列に出す（束は隠す） */
let atab='trade';const ATAB=[['trade','거래'],['event','행사']],ATABK={teach:'trade',organ:'trade',auction:'trade',lab:'trade',order:'trade',lendAssoc:'trade',banq:'event',contest:'event',show:'event',verdict:'event',ship:'event',hall:'event'};
function assoc3(){
 /* 密約前：空の面会室。使者が来ていれば会う */
 const u=jfind(jsel),r=S.rel,nx=LADDER.find(x=>x.at>r),cur0=[...LADDER].reverse().find(x=>x.at<=r)||LADDER[0],
  G=k=>N(C.price(S,u,k))+' G',vq=u&&C.verdictQuote(S,u),
  R=[{k:'teach',nm:'대여',img:u&&teachOwn(u,teachBest(u).use)||TEACHI,attr:u?`data-teachopen="${u.u}"`:'',pp:'teach',val:()=>'+'+N(teachBest(u).g)+' G',st:(q=>`자리 ${Object.values(q).reduce((a,x)=>a+x.n,0)} / ${Object.values(q).reduce((a,x)=>a+x.cap,0)}`)(C.teachSeats(S))},
   {k:'banq',nm:'연회 · 소모품',img:BGI('MASS_pen'),pp:'bulk::o',st:(q=>q?`${C.HERD.o[q.lv].nm} ${C.preqHave(S,'banq')} / ${q.n} · D-${Math.max(0,q.due-S.day)}`:'요청 없음')(C.preqOf(S).banq),nosel:1},
   (q=>({k:'organ',nm:'장기 의뢰',img:u&&q&&(codeCG(u.id,['SK_org1_teary'])||anyCG(u.id,SENDCG.organ))||NPCI('N05_doctor'),attr:u?`data-orggo="${u.u}"`:'',pp:'org',val:()=>'+'+N(C.orgQuote(S,u).g)+' G',full:!q,req:!!q,
     tag:q?'D-'+Math.max(0,q.until-S.day):'',st:q?`<i class="gr ${CFG.tier[q.need].cl}"></i>${CFG.tier[q.need].nm} <b class="n">+${N(q.g)}</b>`:C.orgIn(S)!=null?`다음 의뢰 <b class="n">D-${C.orgIn(S)}</b>`:'매수된 의사'}))(C.orgOf(S)),
   {k:'auction',nm:'VVIP 경매',img:u&&anyCG(u.id,['auction'])||NPCI('N04_broker'),attr:'data-ex="auction"',val:()=>G('auction'),st:'브로커'},
   {k:'lab',nm:'연구소',img:u&&anyCG(u.id,SENDCG.lab)||BGI('BG35'),attr:u?`data-labopen="${u.u}"`:'',pp:'lab',val:()=>(q=>`+${q.n} · ×${q.q}`)(C.labQuote(S,u)),st:`${C.labOf(S).length} / ${C.labSlots(S)}`},
   {k:'lendAssoc',nm:'접대',img:ENVF(),go:'dorm',st:'지능 70 · 증오 40 미만 · 처녀 · 명기',nosel:1},
   {k:'contest',nm:'대회',img:BGI('BG33'),pp:'con',free:1,nosel:1,tag:C.contestOn(S)?'오늘':'',st:C.contestList(S).map(x=>C.CONTEST[x].nm).join(' · ')},
   {k:'order',nm:'납품 주문',img:NPCI('N04_broker'),pp:'ord',free:1,st:(()=>{const B=C.orderBoard(S);return B.L.filter(o=>o.done).length+' / '+B.L.length})(),nosel:1},
   {k:'show',nm:'품평회',img:BGI('BM_girl'),pp:'con',st:C.contestOn(S)?'열림':'',nosel:1},
   {k:'verdict',nm:'판결 전시회',img:u&&codeCG(u.id,['SL2_dispMast','SL2_market'])||NPCI('N02_assoc_chairman'),attr:'data-verdict="1"',val:()=>N(vq.live)+' ~ '+N(vq.die)+' G',st:S.showD===S.day?'내일':'유명인 · 네임드'},
   {k:'ship',nm:'교살 쇼 · 전속',img:NPCI('N02_assoc_chairman'),go:'dorm',st:'숙소에서',nosel:1},...(typeof hallTile==='function'?hallTile():[])];
 const rt=o=>{const lock=o.free?'':C.aLock(S,o.k);let cls='at',attr='',val='';
   if(o.req&&!lock)cls+=' req';
   if(lock){cls+=' lock';attr='disabled'}
   else if(u&&!o.nosel&&!o.full){cls+=' drop';attr=o.attr;val=o.val()}
   else if(u){cls+=' dim';attr='disabled'}
   else attr=o.pp?`data-pp="${o.pp}"`:o.go?`data-go="${o.go}"`:'';
   const T3=todo3(),dn=lock||u?0:o.k==='order'?T3.ordOk:o.k==='contest'?T3.con:0;
   return `<button class="${cls}" ${attr}><i class="ai" style="background-image:url(${o.img})"></i><span class="an">${o.nm}</span>${dot3(dn)}${o.tag&&!lock?`<em class="atag n">${o.tag}</em>`:''}${lock?`<span class="alk">${ic('lock',13)} ${lock}</span>`:val?`<span class="av n">${val}</span>`:`<span class="as">${o.st||''}</span>`}</button>`};
 if(!S.pact){const ev=S.event&&S.event.t==='envoy';return `<div class="as3 pre" style="background-image:url(${BGI('BG41')})"><div class="asv"></div>
   <div class="asw"><small>헌터 협회 · 면회실</small>${ev?`<button class="asgo" data-pp="ev">${ic('assoc',20)} 사자가 기다린다</button>`:`<b class="n">D-${envNext()}</b><span>다음 사자</span>`}</div>${asq3()}<div class="ats pre3">${R.filter(o=>o.free).map(rt).join('')}</div>${ladder3()}</div>`}
 const J=[...S.jail].sort((a,b)=>C.value(b)-C.value(a));
 return `<div class="as3" style="background-image:url(${BGI('BG41')})"><div class="asv"></div>
  <div class="asL"><img class="asp" src="${cur0.env?ENVI():NPCI(cur0.npc)}" alt=""><div class="asr"><small>헌터 협회</small><b class="n">${r}</b>${nx?`<i class="asb"><i style="width:${Math.min(100,(r-cur0.at)/(nx.at-cur0.at)*100)}%"></i></i><span class="n">${nx.at} · ${nx.nm}</span>`:''}${S.terms?`<em class="n">값 +${S.terms}%</em>`:''}</div></div>
  <div class="asM">${ladder3()}${u?`<div class="atb sel"><i class="gr ${T(u).cl}"></i><b>${u.nm}</b><button class="atx" data-hsel="${u.u}" aria-label="닫기">${ic('x',13)}</button></div><div class="ats">${R.filter(o=>!o.nosel).map(rt).join('')}</div>`
    :`<div class="atb">${ATAB.map(([k,n])=>{const L=R.filter(o=>(ATABK[o.k]||'event')===k),hot=L.some(o=>!(o.free?'':C.aLock(S,o.k))&&(o.tag||o.req));return `<button class="${atab===k?'on':''}" data-atab="${k}">${n}<small class="n">${L.filter(o=>!(o.free?'':C.aLock(S,o.k))).length} / ${L.length}</small>${hot&&atab!==k?'<i></i>':''}</button>`}).join('')}</div><div class="ats">${R.filter(o=>(ATABK[o.k]||'event')===atab).map(rt).join('')}</div>`}
   <div class="asj"><h4 class="h4">감옥 <span class="n">${J.length}</span></h4><div class="mcs">${J.map(x=>`<button class="mc ${jsel===x.u?'sel':''}" data-hsel="${x.u}"><img src="${jimg(x)}" alt="" loading="lazy"><i class="ct ${T(x).cl}"></i><span class="cn">${x.nm}</span><span class="cv n">복종 ${Math.round(x.obe||0)}</span></button>`).join('')||'<i class="none3">—</i>'}</div></div></div></div>`}
SCR.assoc=assoc3;

/* 使者：到着の場面→交渉の画面。選択は絵で */
const envV=()=>{const e=S.event;return e&&e.t==='envoy'?C.envOf(e.i):null};
function envScene(){const e=S.event,E=envV(),v=E.v;if(e.sta==null){e.sta=100;e.terms=0;e.n=0}const dots=n=>[1,2,3,4].map(i=>`<i class="${i<=n?'on':''}"></i>`).join(''),
  canLez=v===3&&S.jail.some(u=>u.t!=='b'&&u.t!=='g');
 const act=(k,nm,img,a,b,cls)=>`<button class="ea ${cls||''}" data-env="${k}"><img src="${EVI(img)}" alt=""><b>${nm}</b><span class="n">${a||''}</span>${b?`<span class="n eb">${b}</span>`:''}</button>`;
 return `<div class="mdl m3"><div class="bx3 env3"><div class="f3L"><img src="${EVI(e.last||(v===3?'look_3c':ENVLK[v-1]))}" alt=""></div>
  <div class="f3R"><div class="f3h"><h1>${E.nm}</h1><small>${md(S.day)}</small></div>
   <div class="eg"><div class="g3"><span>체력</span>${bar(e.sta,100,e.sta<=25?'r':'k')}<b class="n">${e.sta}</b></div>
    <div class="et"><small>조건</small><b class="n ${e.terms?'k':''}">+${e.terms}%</b><span class="ed">${dots(e.n)}</span>${e.sec?`<em>${ic('file',13)} 협회의 비밀</em>`:''}</div></div>
   <div class="eas">${act('torture','고문','t1gang_'+v,'체력 −25','조건 +7%',e.sta<=25?'danger':'')}${v===3?act('lez','범용과 붙인다','t7lez_3a','체력 −10','조건 +4%',canLez?(e.sta<=10?'danger':''):'off'):''}
    ${act('release','풀어 준다','t2talk_'+v,'밀약',e.terms?`협회 값 +${e.terms}%`:'','ok')}${act('kill','처분','t6hang_'+v,'고블린 +4','','x')}</div></div></div></div>`}
V3P.ev=()=>envV()?envScene():'';
function envIntro(){const e=S.event,E=envV();if(!E||e.intro)return 0;e.intro=1;
 if(E.fix){C.envoy(S);cut={seq:['look_1','t0strip_1','t1gang_1','t2beg_1','t6grind_1_calf','t6grind_2_faint','t6grind_3_dead'].map(EVI),img:'',lb:'헌터 협회',t:E.nm,l:[],res:[['고블린','+4','k'],['다음 사자','D-'+envNext(),'']]};dp=null;save();return 1}
 if(E.v===3){cut={seq:['look_3a','look_3b1','look_3b2','look_3b3','look_3b4','look_3c'].map(EVI),img:'',lb:'헌터 협회',t:E.nm,l:[]};return 1}
 cut={img:EVI(ENVLK[E.v-1]),lb:'헌터 협회',t:E.nm,l:[]};return 1}
function bind3c(on,res){
 on('[data-atab]',b=>{atab=b.dataset.atab;draw()});
 on('[data-env]',b=>{const e=S.event,E=envV(),k=b.dataset.env;if(!E)return;const v=E.v,n0=e.n,r=C.envoy(S,k);if(!r.ok){res(r);return}
  if(r.end==='pact'){dp=null;cur='assoc';cut={img:EVI('t2talk_'+v),lb:'밀약',t:E.nm,l:[],res:[['협회','열림','k'],...(r.terms?[['협회 값','+'+r.terms+'%','k']]:[])]}}
  else if(r.end==='kill'){dp=null;cut={img:EVI('t6hang_'+v),lb:'처분',t:E.nm,l:[],res:[['고블린','+4','k'],['다음 사자','D-'+envNext(),'']]}}
  else if(r.end==='dead'){dp=null;cut={seq:[EVI('t5again_'+v),EVI('t6hang_'+v)],img:'',lb:'사망',t:E.nm,l:[],res:[['조건','사라짐','r'],['카르마','+2','r'],['다음 사자','D-'+envNext(),'']]}}
  else if(k==='lez'){e.last='t7lez_3c';cut={seq:['t7lez_3a','t7lez_3b','t7lez_3c'].map(EVI),img:'',lb:'감옥 바닥',t:E.nm,l:[],res:[['체력','−10','r'],['조건','+'+r.terms+'%','k']]}}
  else{const F=[['t1gang_'+v,'t2talk_'+v],['t3dung_'+v,'t5again_'+v,'t2talk_'+v],['t4fill_'+v,'t5again_'+v,'t2talk_'+v]][Math.min(2,n0)];e.last='t2talk_'+v;
   cut={seq:F.map(EVI),img:'',lb:'고문 '+r.n,t:E.nm,l:[],res:[['체력',String(r.sta),r.sta<=25?'r':''],['조건','+'+r.terms+'%','k'],...(r.sec?[['협회의 비밀','1','k']]:[])]}}
  save();draw()});
 on('.as3 [data-hsel]',b=>{const id=+b.dataset.hsel;jsel=jsel===id?null:id;draw()});
}

/* ===== v3-d：宿舎（2匹部屋）・宿舎の個人記録 ===== */
const dstate=(r,now)=>r.broken?['정신 붕괴','r']:(r.busyT||0)>now?[C.left(S,r.busyT),'d']:['대기','k'];
function dorm3(){const now=C.now(S),cap=C.dormCap(S),rooms=Math.ceil(cap/2),tv=(S.tv==null?1:S.tv);
 /* 12/18 クライアントの流れ③：空き席＝「배정」（文言はゲームの用語で：ユーザー「다음에 할 일 같은 말 제대로 바꿔라」） */if(!IC.plus)IC.plus='<path d="M12 5v14M5 12h14"/>';const EMP=`<button class="dc empty go" data-pp="pick">${ic('plus',26)}<b>빈 침상</b><small>${S.jail.length?'배정':'대기 인원 없음'}</small></button>`;
 const card=r=>{const st=dstate(r,now);return `<button class="dc" data-dp="${r.u}"><img src="${P(r.id)}" alt="" loading="lazy"><i class="ct ${T(r).cl}"></i>${r.entry?'<em class="de">엔트리</em>':''}${typeof owTag==='function'?owTag(r):''}
   <em class="dpw n">${C.power(r)}</em><span class="dnm">${r.nm}</span><span class="dst n">${[['str','근'],['vit','체'],['mag','마'],['agi','민']].map(([k,l])=>`<i>${l}<b>${r.st[k]}</b></i>`).join('')}</span><span class="dg">${bar(r.dur,r.durMax,'k')}<b class="n">${Math.round(r.dur)}</b></span><span class="ds ${st[1]}">${st[0]}</span></button>`};
 return `<div class="dm3"><div class="dmh"><h1>숙소</h1><span class="n">${S.dorm.length} / ${cap}</span><span class="n dme">엔트리 ${S.dorm.filter(x=>x.entry).length} / 5</span><span class="n dme">전투력 합 ${N(S.dorm.reduce((a,x)=>a+C.power(x),0))}</span><span class="n dme r">유지비 −${N(C.dormUpSum(S))} G/일</span><i class="sp"></i>
   ${(S.ransom||[]).map((r,i)=>`<button class="b3i r" data-ransom="${i}">${r.u.nm} 몸값 ${N(r.g)} G · ${r.d-S.day+1}일</button>`).join('')}<button class="b3i ${tv?'on':''}" data-tv="1">TV</button></div>
  ${tv&&S.news?`<div class="tv3">${S.news}</div>`:''}
  <div class="rooms3">${Array.from({length:rooms},(_,i)=>{const a=S.dorm[i*2],b=S.dorm[i*2+1];return `<div class="rm3 ${a||b?'':'vac'}"><b class="rno n">${i+1}</b>${a?card(a):EMP}${b?card(b):EMP}${a&&b?'<i class="pair" title="한방">×1.5</i>':''}</div>`}).join('')}</div></div>`}
SCR.dorm=dorm3;
const dimg=(u,k)=>({use:codeCG(u.id,[...USECG.vag,...USECG.all,...USECG.mouth]),lend:anyCG(u.id,['auction','assoc_toilet'])||NPCI('N01b_demon_beast'),cond:codeCG(u.id,['KD0f_kneel','KD5','KD8','KD10'])||anyCG(u.id,['torture','enema']),
 feed:anyCG(u.id,['feeding','water_feed']),gear:NPCI('F03_ogre_smith'),ship:anyCG(u.id,['auction','trunk_sale'])||NPCI('N04_broker'),ngift:NPCI('N01b_demon_beast'),down:jimg(u),die:anyCG(u.id,['execution','strangle','disposal']),entry:BGI('BG36'),train:BGI('BM_troop'),boost:BGI('BG39')})[k]||'';
const atile=(u,k,nm,attr,val,cls,img)=>{const im=img||dimg(u,k);return `<button class="dt ${cls||''}" ${attr}>${im?`<img src="${im}" alt="" loading="lazy">`:`<i class="dti">${ic('pick',30)}</i>`}<b>${nm}</b><span class="n">${val||''}</span></button>`};
function dfile3(u){const now=C.now(S),busy=(u.busyT||0)>now,W=C.worth(S,u),k=C.sellOrKeep(S,u),m=C.mateOf(S,u),g=C.goalCheck(S,u),st=dstate(u,now);
 const pane=dtab==='use'?atile(u,'use','시식','data-pp="d:use"',(u.useN||0)+'번')+(m?atile(u,'two','둘이 함께','data-two="1"',m.nm,'',P(m.id)):'')+(u.t==='o'?'':atile(u,'lend','연회 · 접대','data-pp="d:lend"','+'+N(C.lendPrice(S,u,'banquet'))+' G'))+atile(u,'entry',u.entry?'엔트리 해제':'엔트리','data-do="entry"','전투력 '+C.power(u))
  :dtab==='out'?atile(u,'ship','출하','data-pp="d:ship"',k.sell?N(k.sell.g)+' G':'—')+atile(u,'ngift','귀족에게 선물','data-ngift="1"','')+atile(u,'down','감옥으로','data-do="down"','')+(u.obe>=80?atile(u,'die','「죽어」','data-die="1"','','red'):'')
  :atile(u,'cond','조련','data-pp="d:cond"','복종 '+Math.round(u.obe))+atile(u,'train','훈련','data-pp="d:train"','전투력 '+C.power(u))+atile(u,'room','개인 방',`data-room="${u.u}"`,u.rtD===S.day?'일과 끝':'일과 · 밤 시중','',typeof dWear==='function'?dWear(u):'')/* 12/18 숙소 v2：먹인다（食べ物が無いと空）→ 개인 방の식사へ */+atile(u,'gear','장비','data-pp="d:gear"',Object.keys(u.gear||{}).length+' / 3')+atile(u,'boost','특훈','data-boost="1"',N(C.boostCost(u))+' G');
 return `<div class="f3h"><i class="gr ${T(u).cl}"></i><h1>${u.nm}</h1><small>${T(u).nm}${u.ty?' · '+u.ty:''} · ${stageOf(u)}</small><b class="f3s ${st[1]}">${st[0]}</b></div>
  <div class="chips3 flat goal3">${Object.keys(C.GOAL).map(x=>`<button class="${u.goal===x?'on':''}" data-goal="${x}">${C.goalNm(u,x)}</button>`).join('')}${g?g.L.map(x=>`<span class="${x.ok?'k':'r'}">${x.n} ${x.c}/${x.t}</span>`).join(''):''}</div>
  <div class="f3g"><div>${gauge('복종',u.obe,100,'g')}${gauge('호감',u.aff,100,'g')}${gauge('정복',C.conq(u),100,'k')}${gauge('내구',u.dur,u.durMax,'k')}${gauge('지능',u.int,100,'')}${gauge('수치',u.shame,100,'c')}${gauge('공포',u.fear,100,'r')}</div>
   <div>${Object.keys(PN).map(x=>gauge(PN[x],u.part[x],100,'w')).join('')}${['str','vit','mag'].map(x=>gauge(SN[x],u.st[x],120,'')).join('')}</div></div>
  <div class="tabs3 t3b">${[['grow','육성'],['use','이용'],['out','출하 · 처분']].map(([x,n])=>`<button class="${dtab===x?'on':''}" data-dtab="${x}">${n}</button>`).join('')}</div>
  <div class="f3p"><div class="dgrid">${pane}</div></div>`}
V3P.d=()=>{const u=S.dorm.find(x=>x.u===dsel);if(!u){dp=null;return ''}const sub=dp.s&&dp.s!=='file';
 return box3(`<div class="f3L"><img src="${P(u.id)}" alt=""></div><div class="f3R ${sub?'leg':''}">${xbtn('data-pp=""')}${sub?dpop(u):dfile3(u)}</div>`,'file3')};

/* 12/18 宿舎の空き席 → 牢の子を選んで そのまま 宿舎へ（data-jsel で jsel を先に決めてから data-do=dorm） */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-jsel]');if(b)jsel=+b.dataset.jsel},true);
V3P.pick=()=>{const L=[...S.jail].sort((a,b)=>C.value(b)-C.value(a)),full=S.dorm.length>=C.dormCap(S);
 return box3(`${xbtn('data-pp=""')}<div class="pk3"><h2>숙소 배정 <small>${S.dorm.length} / ${C.dormCap(S)}</small></h2>
  ${L.length?`<div class="pkg">${L.map(r=>`<button class="pkc" data-jsel="${r.u}" data-do="dorm" ${full?'disabled':''}><img src="${jimg(r)}" alt="" loading="lazy"><i class="ct ${T(r).cl}"></i><b>${r.nm}</b><small>${T(r).nm} · 복종 ${Math.round(r.obe||0)}</small></button>`).join('')}</div>`:`<p class="pke">배정할 인원이 없습니다. 다음 입하 08:00</p>`}</div>`,'pick3')};

/* 12/18 ユーザー「숙소가 없구나 아직」→【確】공용 방 + 개인 방（企画_宿舎_v2.md）。
   공용 방＝숙소の部屋に住む子たち（지급 평상복の一枚）。押すと 개인 방：인사・일과（1 日 1 回）・밤 시중（夜だけ）・숙소 장면。
   ここで上げた 호감・복종 は 전투력 に入る（개인 방に内訳を出す）。前の席の一覧は「목록」で残す */
const dorm0=SCR.dorm;if(!IC.plus)IC.plus='<path d="M12 5v14M5 12h14"/>';if(!IC.lock)IC.lock='<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>';
const dmImg=(id,c)=>`cg/${id}/${c}.webp`;
const dWear=u=>{const L=C.DMR[u.id]||[],w=L.find(s=>s.k==='d_wear'&&s.i)||L.find(s=>s.k==='d_sleep'&&s.i);return w?dmImg(u.id,w.c):P(u.id)};
let rmMsg=null;
/* 숙소 단계の背景（仮）。'cg/x_bg/' は字のまま書く（配備でフォルダ名が置き換わる） */
const dBg=S=>'cg/x_bg/'+C.dLvOf(S).bg;
function dormRoom(){if(S.dview==='list')return dorm0().replace('<i class="sp"></i>','<i class="sp"></i><button class="b3i" data-dview="room">방</button>');
 const cap=C.dormCap(S),night=C.isNight(S),D=C.deckOf(S),inDeck=u=>['f','b','r'].some(k=>D[k].includes(u.u));
 const todo=S.dorm.filter(u=>u.rtD!==S.day).length,nOk=u=>night&&u.nsD!==S.day&&C.nStage(u)>0,nN=S.dorm.filter(nOk).length;
 const fig=(u,i)=>{const L=C.dmList(S,u.id),op=L.filter(s=>s.open).length;
  return `<button class="drp" data-room="${u.u}" style="--d:${i*.05}s"><i class="bub">${u.vD===S.day?C.obeNm(u):'…'}</i><img src="${dWear(u)}" alt="" loading="lazy">
   <span class="pl"><b>${u.nm}</b><small>${C.obeNm(u)} · 호감 ${Math.round(u.aff)}${L.length?` · 장면 ${op}/${L.length}`:''}</small></span>
   <span class="bd">${inDeck(u)?'<em class="dk">별동대</em>':''}${u.entry?'<em class="en">엔트리</em>':''}${u.eve?'<em class="ev">결전 전날</em>':''}${u.rtD!==S.day?'<em class="td">일과</em>':''}${nOk(u)?'<em class="nt">밤</em>':''}</span></button>`};
 const back=S.dorm.slice(5),front=S.dorm.slice(0,5);
 const emp=Math.max(0,cap-S.dorm.length);
 return `<div class="dr3 ${night?'night':''}"><div class="drbg" style="background-image:url(${dBg(S)})"></div>
  <div class="drh"><h1>숙소</h1><button class="dlv3" data-pp="dlv"><small>Lv ${C.dLv(S)}</small><b>${C.dLvOf(S).nm}</b>${(()=>{const n=C.DLV[C.dLv(S)];return n&&S.title>=n.t?`<i class="up">확장</i>`:""})()}</button><span class="n">${S.dorm.length} / ${cap}</span><span class="n dme">일과 ${todo}</span>${night?`<span class="n dme nt">밤 시중 ${nN}</span>`:''}<span class="n dme r">유지비 −${N(C.dormUpSum(S))} G/일</span><i class="sp"></i>
   <button class="b3i" data-dview="list">목록</button><button class="b3i" data-pp="pick">${ic('plus',14)}배정 ${emp?`<b class="n">${emp}</b>`:''}</button></div>
  <div class="drf">${back.length?`<div class="drw b">${back.map((u,i)=>fig(u,i+5)).join('')}</div>`:''}<div class="drw f">${front.map(fig).join('')||'<p class="dd">숙소가 비어 있다 — 감옥의 아이를 배정</p>'}</div></div></div>`}
SCR.dorm=dormRoom;
/* 개인 방 */
V3P.room=()=>{const u=S.dorm.find(x=>x.u===+dp.s)||S.dorm[0];if(!u){dp=null;return ''}dp.s=u.u;
 const L=C.dmList(S,u.id),op=L.filter(s=>s.open),night=C.isNight(S),done=u.rtD===S.day;
 const pick=op.find(s=>s.c===dp.a&&s.i)||[...op].reverse().find(s=>s.i&&!s.nude)||null,img=pick?dmImg(u.id,pick.c):dWear(u);
 const ob=u.obe>=80?25:u.obe>=50?10:0,pw=C.power(u);
 const DL=C.dLvOf(S),rt=Object.entries(C.ROUT).map(([k,R])=>{if(!C.rtOpen(S,k))return `<span class="rmt lk"><b>${R.nm}</b><small>${ic('lock',11)} 숙소 ${C.rtNeed(k).nm}</small></span>`;
  const fx=['호감 +'+(R.aff+(DL.aff||0)),R.spi?'정신 +'+R.spi:'',R.dur?'내구 +'+(R.dur+(DL.dur||0)):'',R.stat?'능력 +1':''].filter(Boolean).join(' · ');
  return `<button class="rmt ${done?'off':''} ${S.gold<R.g?'off':''}" data-rtn="${k}"><b>${R.nm}</b><small>${fx}</small><i class="n">${R.g?N(R.g)+' G':'무료'}</i></button>`}).join('');
 const st=C.nStage(u),ns=!night?'밤에만':u.nsD===S.day?'오늘 밤 끝':!st?'복종 30 필요':'';
 const nsx=st?C.NSTG[st-1][1]:'밤 시중',eve=S.raidD<=1;
 const thumbs=L.map(s=>s.open?(s.i?`<button class="rms ${pick&&pick.c===s.c?'on':''}" data-dmv="${s.c}"><img src="${dmImg(u.id,s.c)}" alt="" loading="lazy"><small>${s.ko}</small></button>`:`<span class="rms wait"><small>${s.ko}</small><i>그림 대기</i></span>`)
  :`<span class="rms lock">${ic('lock',14)}<small>${s.req}</small></span>`).join('');
 const i=S.dorm.indexOf(u),nx=S.dorm[(i+1)%S.dorm.length],pv=S.dorm[(i-1+S.dorm.length)%S.dorm.length];
 return box3(`<div class="rmL" style="background-image:url(${dBg(S)})"><img src="${img}" alt="">${pick?`<em class="rmc">${pick.ko}</em>`:''}
   ${S.dorm.length>1?`<button class="rmn p" data-room="${pv.u}" title="${pv.nm}">‹</button><button class="rmn n" data-room="${nx.u}" title="${nx.nm}">›</button>`:''}</div>
  <div class="rmR">${xbtn('data-pp=""')}
   <div class="rmh"><h1>${u.nm}</h1><span class="tg ${T(u).cl}">${T(u).nm}</span><span class="tg">${C.obeNm(u)}</span></div>
   <p class="rml">${rmMsg||C.dLine(S,u)}</p>
   <div class="rmb"><div><small>호감</small>${bar(u.aff,100,'k')}<b class="n">${Math.round(u.aff)}</b></div><div><small>복종</small>${bar(u.obe,100,'r')}<b class="n">${Math.round(u.obe)}</b></div>
    <div class="rmp"><small>전투력</small><b class="n">${N(pw)}</b><span>호감 +${Math.round(u.aff)}% · 복종 +${ob}%${u.eve?` · 결전 전날 +${Math.round(Math.min(.15,u.eve)*100)}%`:''}</span></div></div>
   <h3>일과 <small>${done?'오늘 끝':'하루 1번'}</small></h3><div class="rmts">${rt}</div>
   <h3>밤 시중 <small>${night?'밤':'낮'}</small></h3>
   <button class="rmt ns ${ns?'off':''}" data-ns="1"><b>${nsx}</b><small>${ns||`복종 +${[0,3,2,1][st]} · 호감 +${[0,2,3,4][st]+(DL.ns||0)}`}${!ns&&eve?` · <em>결전 전날 밤 — 전투력 +${Math.round((DL.eve||.1)*100)}%</em>`:''}</small></button>
   ${L.length?`<h3>숙소 장면 <small>${op.length} / ${L.length}</small></h3><div class="rmss">${thumbs}</div>`:''}
   <div class="rmf"><button class="b3i" data-dp2="cond">조련</button><button class="b3i" data-dp2="train">훈련</button><button class="b3i" data-dp2="lend">대여</button><button class="b3i" data-dp2="gear">장비</button><button class="b3i" data-dp2="file">파일</button></div>
  </div>`,'room4')};
/* 숙소 단계の窓 */
V3P.dlv=()=>{const l=C.dLv(S);
 const card=(L,i)=>{const lv=i+1,cur=lv===l,got=lv<=l,nx=lv===l+1,tOk=S.title>=L.t,fx=[`자리 ${L.seat}`,L.aff?`일과 호감 +${L.aff}`:'',L.dur?`휴식 내구 +${L.dur}`:'',L.ns?`밤 시중 호감 +${L.ns}`:'',L.eve?`결전 전날 +${Math.round(L.eve*100)}%`:''].filter(Boolean);
  const op=(L.open||[]).map(k=>C.ROUT[k].nm);
  return `<div class="dlc ${cur?'cur':''} ${got?'got':''} ${!got&&!tOk?'lk':''}"><div class="dli" style="background-image:url(${'cg/x_bg/'+L.bg})"><small>Lv ${lv}</small><b>${L.nm}</b>${L.tmp?'<i class="tmp">그림 요청</i>':''}</div>
   <ul>${fx.map(x=>`<li>${x}</li>`).join('')}${op.length?`<li class="op">개방 · ${op.join(' · ')}</li>`:''}</ul>
   ${cur?'<em class="st">현재</em>':got?'<em class="st">완료</em>':nx?(tOk?`<button class="b3 r" data-dlvup="1" ${S.gold<L.g?'disabled':''}>확장 ${N(L.g)} G</button>`:`<em class="st lk">${C.CFG.titles[L.t]} 필요</em>`):`<em class="st lk">${C.CFG.titles[L.t]} · ${N(L.g)} G</em>`}</div>`};
 return box3(`${xbtn('data-pp=""')}<div class="wkh"><h1>숙소 단계</h1><span class="n">유지비 ×${(1+.15*(l-1)).toFixed(2)}</span></div><div class="dlcs">${C.DLV.map(card).join('')}</div>`,'dlv3w')};
function rmOpenTxt(r){const o=(r.open||[]).map(s=>s.ko);return o.length?` <em class="rmo">장면 개방 — ${o.join(' · ')}</em>`:''}
function bind3dr(on){
 on('[data-dview]',b=>{S.dview=b.dataset.dview==='list'?'list':'room';save();draw()});
 on('[data-room]',b=>{const id=+b.dataset.room,r=C.visit(S,id);dp={t:'room',s:id,a:''};rmMsg=(r.novel?r.novel:r.line)+rmOpenTxt(r);save();draw()});
 on('[data-rtn]',b=>{const r=C.routine(S,+dp.s,b.dataset.rtn);if(!r.ok){toast=r.msg;draw();return}rmMsg=`<b>${r.nm}</b> — ${r.fx}${r.novel?'<br>'+r.novel:''}${rmOpenTxt(r)}`;save();draw()});
 on('[data-ns]',b=>{const r=C.nightServe(S,+dp.s);if(!r.ok){toast=r.msg;draw();return}rmMsg=`<b>${r.nm}</b> — ${r.fx}${r.eve?' · 결전 전날 밤':''}${r.novel?'<br>'+r.novel:''}${rmOpenTxt(r)}`;const n=(r.open||[]).find(s=>s.i);if(n)dp.a=n.c;save();draw()});
 on('[data-dmv]',b=>{dp.a=b.dataset.dmv;draw()});
 on('[data-dlvup]',()=>{const r=C.dormLvUp(S);if(!r.ok){toast=r.msg;draw();return}toast=`숙소 확장 — ${r.nm}`;dp=null;save();draw()});
 on('[data-dp2]',b=>{const k=b.dataset.dp2;dsel=+dp.s;rmMsg=null;dp={t:'d',s:k==='file'?'file':k};draw()});
}

/* ===== v3-e：編成（盤に並べる）・部隊（札）===== */
let dksel=null;
function deck3(){const D=C.deckOf(S),where=id=>['f','b','r'].find(k=>D[k].includes(id)),cr=C.carryOf(S),weak=C.BOSS[Math.min(S.title,4)].weak,CAP={f:2,b:3,r:4},NM={f:'앞',b:'뒤',r:'예비'};
 if(dksel&&!S.dorm.find(u=>u.u===dksel))dksel=null;
 const fc=(u,attr)=>{const f=C.fighter(u,'');return `<button class="fk3 ${dksel===u.u?'sel':''}" ${attr}><img src="${P(u.id)}" alt="" loading="lazy"><i class="ct ${T(u).cl}"></i><em class="fty ${u.ty===weak?'k':''}">${u.ty}</em><span class="cn">${u.nm}</span><span class="fs n"><b>${ic('heart',11)}${f.max}</b><b>${ic('war',11)}${f.atk}</b>${u.obe<50?`<b class="r">복종 ${Math.round(u.obe)}</b>`:''}</span></button>`};
 const me=k=>`<button class="fk3 me" data-lead="${k==='f'?'b':'f'}"><i class="wolf">狼</i><span class="cn">간수장</span><span class="fs n"><b>${ic('heart',11)}${160+S.me.lv*40}</b><b>${ic('war',11)}${14+S.me.lv*6}</b></span></button>`;
 const row=k=>{const L=D[k].map(id=>S.dorm.find(u=>u.u===id)).filter(Boolean),lead=D.lead==='b'?'b':'f';
  return `<div class="fr3 ${dksel&&L.length<CAP[k]?'open':''}"><b class="frl">${NM[k]}<small class="n">${L.length} / ${CAP[k]}</small></b><div class="fsl">${k===lead?me(k):''}${L.map(u=>fc(u,`data-slot="" data-u="${u.u}"`)).join('')}${Array.from({length:Math.max(0,CAP[k]-L.length)},()=>`<button class="fk3 empty" ${dksel?`data-slot="${k}" data-u="${dksel}"`:'disabled'}></button>`).join('')}</div></div>`};
 const rest=S.dorm.filter(u=>!where(u.u));
 /* 12/21 確：덱は소속で組む・超越は 1 덱に 1 人が推奨（企画_関係の組み合わせ §8）。段の計算は戦闘側 sd/skills.js の SKL.facStage を読むだけ */
 const dkInfo=(()=>{const K=window.SKL;if(!K||!K.facStage)return'';const ids=['f','b','r'].flatMap(k=>D[k]).map(id=>(S.dorm.find(u=>u.u===id)||{}).id).filter(Boolean),all=S.dorm.map(u=>u.id),FL={rin:'검성덱',hero:'용사덱',ayame:'零式덱'},dn=f=>(f.k==='silver'&&FL[f.flag])||(/메카/.test(f.nm)?'메카덱':f.nm+'덱');
  const now=K.facStage(ids).filter(f=>f.stage>0).sort((x,y)=>y.stage-x.stage||y.n-x.n),can=K.facStage(all).filter(f=>f.n>0).sort((x,y)=>y.n/y.max-x.n/x.max),tr=ids.filter(i=>(K.TR||[]).includes(i)).length;
  return `<div class="dkf3"><b>${now.length?now.map(f=>`${dn(f)} <small class="n">${f.nm} ${f.full?'완성':f.stage+'단'}</small>`).join(' · '):'소속 조합 없음'}</b>${tr>=2?`<em class="r">초월급은 한 덱에 1명을 권장합니다 — 초월급끼리는 조합이 붙지 않습니다</em>`:''}${can.length?`<span class="n">짤 수 있는 덱: ${can.map(f=>`${dn(f)} ${f.n}/${f.max}명`).join(' · ')}</span>`:''}</div>`})();
 return `<div class="dm3 dk3">${steps()}<div class="dmh"><h1>별동대</h1><span class="n">${['f','b','r'].reduce((a,k)=>a+D[k].length,0)+1} / 10</span><i class="sp"></i><button class="b3i" data-pp="foe">상대</button><button class="b3i" data-pp="carry">비상식량 ${Object.values(cr).filter(Boolean).length} / 3</button><button class="b3i on" data-go="corps">본대 ${ic('next',12)}</button></div>
  ${dkInfo}
  <div class="fboard">${row('f')}${row('b')}${row('r')}</div>
  <h4 class="h4">숙소 <span class="n">${rest.length}</span></h4><div class="mcs">${rest.map(u=>fc(u,`data-dks="${u.u}"`)).join('')||(S.dorm.length?'<i class="none3">전원 편성됨</i>':`<div class="emp3"><b>숙소가 비어 있음</b><button class="btn m" data-pp="pick">숙소 배정</button></div>`)}</div></div>`}
SCR.deck=deck3;
/* 兵種の絵＝cg/x_troop/<兵種の鍵>.webp（tools/build_assets.py）。まだ絵の無い兵種は近い絵。※配備で "cg/x_" を書き換えるので、道は必ず cg/x_ から書く */
const TRFB={},
 trImg=k=>`<img class="tbg" src="cg/x_troop/${k}.webp" alt="" loading="lazy" onerror="this.onerror=null;this.src='${TRFB[k]||'cg/x_bg/BM_troop.webp'}'">`;
function army3(){const ks=Object.keys(C.TROOP),own=ks.filter(k=>S.troops[k]>0),sp=C.specOf(S);
 return `<div class="dm3 ar3"><div class="dmh"><h1>부대</h1><span class="n">병종 ${own.length} / ${ks.length}</span><span class="n">병력 ${N(own.reduce((a,k)=>a+S.troops[k],0))}</span><span class="n r">유지비 −${C.upkeep(S)} G/일</span><i class="sp"></i>${(()=>{const hA=Math.min(C.bulkHeads(S,'o','army'),C.bulkOf(S).o||0);return hA>0?`<button class="b3i on" data-trall="1">${ic('feed',14)} 병영 채우기 · 소모품 ${hA}마리</button>`:''})()}<button class="b3i on" data-pop="buy">충원</button></div>
  <div class="tcs">${own.map(x=>{const f=C.fullOf(S,x),L=C.foodOf(S)[x]||[],cap=C.stockCap(S,x),v=C.vetOf(S,x),h=C.heroPct(S,x);
   return `<button class="tc ${f?'':'hungry'}" data-pp="trp:${x}">${trImg(x)}${f<=1&&!L.length?dot3(1,'먹이 없음'):''}<span class="tnm">${C.TROOP[x].nm}</span><b class="tq n">${N(S.troops[x])}</b>
    <span class="tm">${ic('feed',13)}${bar(Math.min(f,7),7,f?'k':'r')}<b class="n ${f?'':'r'}">${Math.round(C.larderOf(S,x))} / ${C.meatNeed(S,x)}kg${f?` · ${f}일`:' · 굶주림'}</b></span>
    <span class="tl">${L.slice(0,6).map(u=>`<img src="${P(u.id)}" alt="">`).join('')}${Array.from({length:Math.max(0,Math.min(6,cap)-L.length)},()=>'<i></i>').join('')}<b class="n">${L.length} / ${cap}</b></span>
    <span class="tbn n">${C.tqOf(S,x)!==1?`<em class="${C.tqOf(S,x)>1?'g':'r'}">품질 ×${C.tqOf(S,x)}</em>`:''}<em class="${v?'k':''}">단련 +${v}%</em><em class="${h?'g':''}">영웅 +${h}%</em></span></button>`}).join('')}${ks.filter(x=>!(S.troops[x]>0)).map(x=>{const T2=C.TROOP[x],how=T2.lv?['직속','간수장 Lv'+Math.max(2,S.me.lv+1)]:!T2.g?['생산','협회 연구소']:T2.modern&&S.title<1?['제작','남작 · 제철소']:['충원',N(T2.g*10)+' G / 10'];
   return `<button class="tc lock3" ${how[0]==='충원'?'data-pop="buy"':'disabled'}>${trImg(x)}<span class="tnm">${T2.nm}</span><span class="tw">${T2.ty} · 전력 ${T2.p}</span><span class="tac"><b>${how[0]}</b>${how[1]}</span></button>`}).join('')}</div>
  ${sp.length?`<h4 class="h4">떨어져 나온 개체 <span class="n">${sp.length}</span></h4><div class="tcs sp3">${sp.map(h=>`<button class="tc ${h.hero?'hero':'spec'}" ${h.hero?'disabled':`data-hp="${h.i}"`}>${trImg(h.k)}<span class="tnm">${h.nm}</span><span class="tw">${C.TROOP[h.k].nm} · ${h.why}</span><span class="tbn n">${h.hero?`<em class="g">${h.from} · +${h.p}%</em>`:`<em class="r">${ic('fang',13)} 히로인을 먹인다</em>`}</span></button>`).join('')}</div>`:''}
 </div>${pop?popv():''}`}
SCR.army=army3;
function bind3e(on,res){
 on('[data-dks]',b=>{const id=+b.dataset.dks;dksel=dksel===id?null:id;draw()});
 on('.dk3 [data-slot]',b=>{const r=C.setSlot(S,+b.dataset.u,b.dataset.slot);dksel=null;res(r)});
 on('.cor .cell.empty',()=>{});
}
/* 入荷→身体検査（絵）→三択（宿舎／牢／すぐ屠る）（確 12/16）*/
V3P.in=()=>{const L=(dp.L||[]).filter(x=>[...S.jail,...S.pen].some(y=>y.u===x.u)&&!x.sorted),u=L[0];if(!u){dp=null;return ''}if(!u.insp)C.inspect(S,u.u);
 const img=codeCG(u.id,['UH4_check','KD0f_kneel','KD5','KD8','KD10'])||anyCG(u.id,['intake'])||P(u.id),full=S.dorm.length>=C.dormCap(S),w=C.weigh(u);
 const ch=(k,nm,im,val,cls,dis)=>`<button class="ea ${cls||''} ${dis?'off':''}" data-in3="${k}:${u.u}"><img src="${im}" alt=""><b>${nm}</b><span class="n">${val}</span></button>`;
 return box3(`<div class="f3L"><img src="${img}" alt=""></div><div class="f3R"><div class="f3h"><i class="gr ${T(u).cl}"></i><h1>${u.nm}</h1><small>${T(u).nm}${u.ty?' · '+u.ty:''} · ${w.cm} cm · ${w.kg} kg</small><b class="n f3v">${N(C.value(u))}<small> G</small></b></div>
  <div class="inq">${L.map((x,i)=>`<img class="${i?'':'on'}" src="${P(x.id)}" alt="">`).join('')}<span class="n">${L.length}</span></div>
  <div class="chips3 flat">${C.traits(u).map(t=>`<span>${t}</span>`).join('')}</div>
  <div class="f3g"><div>${gauge('내구',u.dur,u.durMax,'k')}${gauge('지능',u.int,100,'')}${gauge('복종',u.obe,100,'g')}${gauge('수치',u.shame,100,'c')}</div><div>${[['근력','str'],['체력','vit'],['마력','mag'],['민첩','agi']].map(([n,i])=>gauge(n,u.st[i],100,'')).join('')}</div></div>
  <div class="eas">${ch('dorm','숙소',P(u.id),S.dorm.length+' / '+C.dormCap(S),'ok',full)}${ch('jail','감옥',jimg(u),S.jail.length+' / '+C.jailCap(S))}${ch('meat','도축',anyCG(u.id,SENDCG.meat)||NPCI('F06_orc_butcher'),'+'+N(C.price(S,u,'meat'))+' G','x')}</div>
  ${L.length>1?`<div class="row3"><button class="btn" data-in3="all:0">나머지 ${L.length-1}마리 전부 감옥</button></div>`:''}</div>`,'env3 in3','')};
/* 闇市：店の絵の帯＋棚（絵の札）。売り・買いとも札で */
const BMBG={girl:'BM_girl',gear:'BM_gear',drug:'BM_drug',food:'BM_food',troop:'BM_troop',sell:'BM_market'};
function bm3(){const B=C.bmOf(S,GD),cats={...C.BMCAT,sell:'판다'},L=B.L.filter(o=>o.c===bmc),J=[...S.jail,...S.pen].sort((a,b)=>C.value(b)-C.value(a));
 const gc=(img,cl,nm,val,attr,off)=>`<button class="mc bmc ${off?'off':''}" ${attr}><img src="${img}" alt="" loading="lazy"><i class="ct ${cl}"></i><span class="cn">${nm}</span><span class="cv n">${val}</span></button>`;
 return `<div class="bm3"><div class="bmh" style="background-image:url(${BGI(BMBG[bmc]||'BM_market')})"><div class="bmt"><h1>암시장</h1><span class="bmst" title="">${'◆'.repeat((B.st||0)+1)}${'◇'.repeat(4-(B.st||0))}</span><span class="n">새 물건 D-${5-(S.day-1)%5}</span>${S.gateSold?`<span class="n r">다른 던전 +${Math.round((S.gateSold||0)/60*100)}%</span>`:''}</div>
   <div class="bmtabs">${Object.entries(cats).map(([k,n])=>`<button class="${bmc===k?'on':''}" data-bmc="${k}">${n}<b class="n">${k==='sell'?J.length:B.L.filter(o=>o.c===k).length}</b></button>`).join('')}</div></div>
  <div class="bmb">${bmc==='sell'?`<div class="mcs">${J.map(u=>gc(jimg(u),T(u).cl,u.nm,N(C.bmSellQuote(S,u))+' G',`data-bmsell2="${u.u}"`)).join('')||'<i class="none3">—</i>'}</div>`
   :bmc==='girl'?`<div class="mcs big">${L.map(o=>{const c=gc(o.k==='pack'?mimg('bundle'):codeCG(o.id,['BM2_cageM'])||P(o.id),CFG.tier[o.t].cl,o.nm,N(o.g)+' G',`data-bmbuy="${o.i}"`,S.gold<o.g);return o.k==='pack'?c.replace(' alt=""',' alt=""'+mfb('bundle')):c}).join('')||'<i class="none3">—</i>'}</div>`
   :`<div class="shelf">${L.map(o=>`<button class="sh ${S.gold<o.g?'off':''}" data-bmbuy="${o.i}" title="${(o.note||'').replace(/"/g,'')}"><b>${o.nm}</b><small>${o.note||''}</small><span class="n">${N(o.g)} G</span></button>`).join('')||'<i class="none3">—</i>'}</div>`}</div></div>`}
SCR.bm=bm3;

/* ===== v3-f：自動戦闘（12/17 ユーザー「カードデッキ戦でなくてよい、自動戦闘でもよい」）=====
   決めるのは戦う前（編成・配置）。始めたら勝手に進む。見るだけ／速める／結果へ飛ぶ。 */
let wauto=1,wspd=1,wtm=null,wprev=null,wseen=0;
const MOB=()=>window.matchMedia('(max-width:860px)').matches;
function wsnap(B){const o={boss:B.boss.hp};[B.lead,...B.f,...B.b].forEach(z=>o[z.u]=z.hp);return o}
function war3(){const B=S.B,w=C.warInfo(S);
 if(!B)return prep3();
 const bo=B.boss,R=B.result,d=wprev||{},dl=(k,hp)=>{const v=d[k]!=null?hp-d[k]:0;return v?`<em class="dmg ${v>0?'up':''}">${v>0?'+':''}${v}</em>`:''};
 const card=z=>`<div class="wc ${z.ko?'ko':''} ${z.lead?'me':''} ${d[z.u]!=null&&z.hp<d[z.u]?'hit':''}">${z.lead?'<i class="wolf">狼</i>':`<img src="${P(z.id)}" alt="">`}${dl(z.u,z.hp)}<span class="cn">${z.nm}</span><span class="whp">${bar(z.hp,z.max,z.hp/z.max<.35?'r':'k')}<b class="n">${z.hp}</b></span></div>`;
 const F=[...(B.lead.row==='f'?[B.lead]:[]),...B.f],K=[...(B.lead.row==='b'?[B.lead]:[]),...B.b],news=B.log.slice(Math.max(wseen,B.log.length-5));
 return `<div class="wr3" style="background-image:url(${BGI(B.def?'BG40':'BG39')})"><div class="asv"></div>
  <div class="wboss ${d.boss!=null&&bo.hp<d.boss?'hit':''}"><div class="wbn"><small>${bo.ty} · ${B.turn}턴</small><b>${B.foe}</b></div><div class="wbh">${bar(bo.hp,bo.max,'r')}<b class="n">${N(bo.hp)} / ${N(bo.max)}</b>${dl('boss',bo.hp)}</div><span class="wsh">${[1,2,3].map(i=>`<i class="${bo.brk||i>bo.shield?'':'on'}"></i>`).join('')}</span><span class="wadv ${B.adv==='완승'||B.adv==='우세'?'k':'r'}">본대 ${B.adv}</span></div>
  <div class="wrows"><div class="wrow">${F.map(card).join('')||'<i class="none3">—</i>'}</div><div class="wrow back">${K.map(card).join('')}</div>${B.r.length?`<div class="wres3">${B.r.map(z=>`<img src="${P(z.id)}" alt="">`).join('')}<span class="n">예비 ${B.r.length}</span></div>`:''}</div>
  <div class="wfeed">${news.map(t=>`<p>${t}</p>`).join('')}</div>
  ${B.over?`<div class="wend ${B.over}"><h2>${({win:'승리',dead:'패배',retreat:'후퇴'})[B.over]}</h2>${R.lines.map(t=>`<p>${t}</p>`).join('')}${R.dead.length?`<p class="r">${R.dead.join(' · ')}</p>`:''}<button class="btn m" data-bend="1">확인</button></div>`
  :`<div class="wctl"><button class="b3i ${wauto?'on':''}" data-wauto="1">${wauto?'Ⅱ':ic('next',13)}</button>${[1,3].map(v=>`<button class="b3i ${wspd===v?'on':''}" data-wspd="${v}">×${v}</button>`).join('')}<button class="b3i" data-wskip="1">결과로</button><i class="sp"></i><button class="b3i" data-pp="blog">${ic('log',14)}</button><button class="b3i" data-pp="ord">명령 ${B.orders} / 3</button></div>`}</div>`}
SCR.war=war3;
function wtick(){clearTimeout(wtm);wtm=null;const B=S.B;if(!B||B.over||!wauto||cur!=='war'||dp||cut||modal)return;
 wtm=setTimeout(()=>{wtm=null;const B=S.B;if(!B||B.over||!wauto||cur!=='war'||dp||cut)return;wprev=wsnap(B);wseen=B.log.length;C.turn(S);save();draw()},Math.round(1100/wspd))}
function bind3f(on,res){
 on('[data-wauto]',()=>{wauto=wauto?0:1;draw()});on('[data-wspd]',b=>{wspd=+b.dataset.wspd;wauto=1;draw()});
 on('[data-wskip]',()=>{const B=S.B;let n=0;while(B&&!B.over&&n++<300)C.turn(S);wprev=null;save();draw()});
 on('.cor [data-hsel]',b=>{const id=+b.dataset.hsel;if(MOB()){jsel=id;hfile=1;jstep='file';ftab='go'}else{jsel=jsel===id?null:id;hfile=0;jstep='file'}draw()});
 if(S.B&&!S.B.over)wtick();else{clearTimeout(wtm);wtm=null;if(!S.B){wprev=null;wseen=0}}
}

/* ===== v3-g：在庫（数で持つ子）・使い道ごとの値・欲しい数値 =====
   12/17 ユーザー：オレンジ・汎用は数百・数千になり得る資源／使い道ごとに見せる値を変える／使う側が欲しい数値を示す／戦闘力＝能力＋装備 */
let bqty=10,btier='o';const POOL3=C.pool(GD),YN={o:'소모품',r1:'범용 일반',r2:'범용 중급',r3:'범용 고급'},GENT=['r1','r2','r3'];
/* 畜舎（12/17 ユーザー）：消耗品は分類しない＝捕まえて来る一枚だけ → 牢ではなく畜舎に縛っておく → 欲しい所へ納品。汎用も（牢からも）入れられ、ネームドは人物のまま繋げる。
   頭数が多いほど健康が速く落ちる。調教は群れごとで、消耗品用と汎用用は別（使い道が違う） */
const ybar=(v,m,c)=>`<i class="yb ${c||''}"><i style="width:${m?Math.min(100,v/m*100):0}%"></i></i>`;
const ywant=(nm,v,m,un)=>`<span class="yw"><small>${nm}</small>${ybar(v,m)}<b class="n">${N(Math.round(v))} / ${N(m)}${un}</b></span>`;
const hcl=c=>c<C.PENDIE?'r':c<70?'w':'k',tsum=t=>{const T=C.tameOf(S,t);return T[1]+T[2]};
function yard3(u){const B=C.bulkOf(S),W=C.bulkWants(S),add=S.last&&S.last.bulk,gen=GENT.reduce((a,t)=>a+C.penN(S,t),0),Q=C.preqOf(S),can=!!u&&!S.pen.includes(u),co=C.penCond(S,'o'),rot=C.penRot(S);
 return `<div class="fl fly"><span class="fn">우리</span><button class="yd3 ${u?(can?'drop':'dim'):''}" ${u?(can?`data-bput="${u.u}"`:'disabled'):'data-pp="bulk::o"'}>
  <i class="ydi" style="background-image:url(${BGI('MASS_pen')})"></i><span class="ydn"><b>가축 우리</b>${pips(C.coopOf(S,'herd'))}</span>
  <span class="ydc"><small>소모품</small><b class="n">×${N(C.penN(S,'o'))}</b>${add&&add.o?`<em class="n">+${add.o}</em>`:''}</span>
  ${gen?`<span class="ydc"><small>범용</small><b class="n">×${N(gen)}</b>${add&&add.r1+add.r2+add.r3?`<em class="n">+${add.r1+add.r2+add.r3}</em>`:''}</span>`:''}${S.pen.length?`<span class="ydc"><small>네임드</small><b class="n">×${S.pen.length}</b></span>`:''}
  <span class="ydc yh"><small>건강 <i class="n r">−${rot}/일</i></small><b class="n ${hcl(co)}">${Math.round(co)}</b>${ybar(co,100,hcl(co))}</span><i class="sp"></i>
  ${u?`<span class="rv n">${can?'묶어 둔다':''}</span>`:`<span class="ydw">${ywant('병영 고기',W.army.need-W.army.lack,W.army.need,' kg')}${ywant('비료밭 마력',W.fert.have,W.fert.need,'')}${Q.banq?ywant('협회 연회',C.preqHave(S,'banq'),Q.banq.n,''):''}${Q.slave?ywant('노예 묶음',C.preqHave(S,'slave'),Q.slave.n,''):''}</span>`}</button></div>`}
/* 捕まえて来た一枚（専用の絵が来るまで：ゲートの絵＋顔の列） */
/* 入荷の経緯（12/18 ユーザー「消耗品がどうやって入ってきたかも書け」）：オレンジ＝事故でしか入らない（README 12/11 入荷ルート）、赤＝協会の指定地の定期略奪 */
const ARRW={o:[
 ['허가 없이 게이트에 들어온 팀이 첫 갈림길에서 고블린 그물에 걸렸다.','장비는 싸구려, 마력도 바닥. 그대로 우리로 보냈다.'],
 ['조회수를 노린 스트리머들 — 촬영하며 걸어 들어오다 함정 구덩이에 빠졌다.','카메라는 부쉈다. 사람은 우리로.'],
 ['빚을 갚으라고 떠밀려 들어온 채무자들. 데려온 사람들은 입구에서 달아났다.','협회 명부에 없는 몸이다. 찾는 사람도 없다.'],
 ['게이트 정리 일을 하던 인부들이 무너진 통로에 갇혀 있었다.','구조대는 오지 않는다. 오렌지 증이니까.'],
 ['같이 들어온 파티가 미끼로 두고 달아났다.','사람 쪽에서도 버리는 패 — 여기서도 쓰다 버린다.']],
 r:[['협회가 지정한 구역에서 끌고 온 헌터들 — 이번 주 정기 약탈분.','고블린 사냥조가 밧줄로 엮어 던전 입구로 끌고 들어왔다.'],
 ['지정 구역의 순찰조를 통째로 덮쳤다.','무기는 거두고, 사람은 감옥과 우리로 나눈다.']]};
function arrive3(n,g,bk){const L=(n?POOL3.o:[...(POOL3.r1||[]),...(POOL3.r2||[]),...(POOL3.r3||[])])||[],o=(S.day+(S.hm||0))%Math.max(1,L.length),d=!n&&S.last&&S.last.pen&&S.last.pen.dead;const W3=n?ARRW.o:ARRW.r,w=W3[(S.day+(S.hm||0))%W3.length];cut={img:BGI(n?'MASS_bundle':'BG40'),lb:n?'사고 입하':'정기 약탈',t:n?`소모품 ${N(n)}마리`:`범용 ${N(g)}마리`,l:w,res:[['가축 우리','×'+N(C.penAll(S)),'k'],...(d?[['우리에서 죽음','−'+N(d),'r']]:[])],faces:[...L.slice(o),...L.slice(0,o)].slice(0,Math.min(n||g,7)).map(h=>P(h.id)),fn:n||g};if(!n&&bk&&!d)cut.acts=bkActs(bk)}
/* 12/18 骨組み §11 ②選ぶ：범용が群れで入った瞬間に 1 回。既定は 우리（何もしない）、ほかは 병영 먹이（본대）／집단 도축（돈→병사） */
function bkActs(bk){const T=['r1','r2','r3'].filter(t=>bk[t]>0),kg=T.reduce((a,t)=>a+(C.bulkQuote(S,t,'army',bk[t]).kg||0),0),g=T.reduce((a,t)=>a+(C.bulkQuote(S,t,'kill',bk[t]).g||0),0),need=C.bulkWants(S).army.lack;
 return[['우리에 둔다','나중에 정함',''],['병영 먹이로',`고기 +${N(kg)}kg${need?'':' · 병영이 가득'}`,need?`data-bka="army:${T.map(t=>t+'.'+bk[t]).join(',')}"`:'disabled'],['집단 도축',`+${N(g)} G = ${gTo(g)}`,`data-bka="kill:${T.map(t=>t+'.'+bk[t]).join(',')}"`]]}
V3P.bulk=()=>{const B=C.bulkOf(S),W=C.bulkWants(S),Q=C.preqOf(S);let t=btier;if(!C.BULKKG[t]||(t!=='o'&&!C.penN(S,t)))t=btier='o';
 const Tm=C.tameOf(S,t),H=C.herdOf(t),have=B[t],all=C.penN(S,t),n=Math.min(bqty,have),co=C.penCond(S,t),rot=C.penRot(S),qk=C.bulkQuote(S,t,'kill',n),hA=Math.min(C.bulkHeads(S,t,'army'),have),hF=Math.min(C.bulkHeads(S,t,'fert'),have);
 const tl=(attr,img,nm,L,cls,cnt)=>`<button class="ea ${cls||''}" ${attr}><img src="${img}" alt=""${img===mimg('grind')?mfb('grind'):''}>${cnt?`<em class="eq n">${cnt}</em>`:''}<b>${nm}</b>${L.filter(Boolean).join('')}</button>`,ln=x=>`<span class="n">${x}</span>`;
 const army=tl(hA?'data-bdel="army"':'disabled',BGI('GBR_mass'),'병영',[ln(`고기 ${N(W.army.need-W.army.lack)} / ${N(W.army.need)} kg`),ybar(W.army.need-W.army.lack,W.army.need),...W.army.units.filter(x=>x.lack>0).slice(0,2).map(x=>ln(`${C.TROOP[x.k].nm} ${x.have} / ${x.need}`))],hA?'':'off',hA?N(hA)+'마리':'');
 const fert=tl(hF?'data-bdel="fert"':'disabled',BGI('MASS_bury'),'비료밭',[ln(`마력 ${N(W.fert.have)} / ${N(W.fert.need)}`),ybar(W.fert.have,W.fert.need),ln(`수확 +${N(C.FERT.pay)} G`)],hF?'':'off',hF?N(hF)+'마리':'');
 const rk=t==='o'?'banq':'slave',q=Q[rk],rh=C.preqHave(S,rk),rimg=NPCI(t==='o'?'N02_assoc_chairman':'N04_broker'),rnm=C.PREQ[rk].nm;
 const req=rk==='banq'&&!S.pact?tl('disabled',rimg,rnm,[ln(`${ic('lock',12)} 밀약`)],'off'):!q?tl('disabled',rimg,rnm,[ln('요청 없음')],'off')
  :tl(rh>=q.n?`data-bpreq="${rk}"`:'disabled',rimg,rnm,[ln(`${H[q.lv].nm} ${N(rh)} / ${q.n}`),ybar(rh,q.n),ln(`${rk==='banq'?'+'+N(q.n*q.pay)+' G':'마리당 '+N(C.slavePay(S,t,q.lv))+' G'} · D-${Math.max(0,q.due-S.day)}`)],rh>=q.n?'ok':'off',q.n+'마리');
 const qn=C.quotaNeed(S),qd=S.quota.done,hT=Math.min(C.bulkHeads(S,t,'trib'),have),trib=t==='o'?'':tl(hT?'data-bdel="trib"':'disabled',(mscene('trib',t)||[])[0]||NPCI('N01a_demon_lord'),'마왕성',[ln(`상납 ${N(qd)} / ${N(qn)}`),ybar(qd,qn),ln(`공격성 +${CFG.tier[t].trib} / 마리`)],hT?'':'off',hT?N(hT)+'마리':'');
 const n1=Math.min(bqty,B[t]),n2=Math.min(bqty,Tm[1]),timg=t==='o'?BGI('MASS_pen'):(POOL3[t]&&POOL3[t][0]?jimg({id:POOL3[t][0].id}):BGI('MASS_pen'));
 const herd=tl(n1?'data-bherd="1"':'disabled',timg,H[1].nm,[ln(`익힌 ×${N(Tm[1])}`)],(n1?'':'off')+(t==='o'?'':' gz'),n1?N(n1)+'마리':'')+tl(n2?'data-bherd="2"':'disabled',timg,H[2].nm,[ln(`익힌 ×${N(Tm[2])}`)],(n2?'':'off')+(t==='o'?' p2':' gz'),n2?N(n2)+'마리':'');
 const grind=t!=='o'?'':tl(n?'data-bmass="grind"':'disabled',mimg('grind'),'분쇄기',[ln(`고블린 +${N(n*3)}`)],(n?'':'off')+' x',n?N(n)+'마리':'');
 const kill=tl(n?'data-bmass="kill"':'disabled',BGI('MASS_gas'),'집단 도축',[ln(`+${N(qk.g)} G`),qk.gob?ln(`고블린 +${N(qk.gob)}`):''],(n?'':'off')+' x',n?N(n)+'마리':'');
 const cal=C.calOf(S),sl=C.stoveLeft(S),stove=t!=='o'?'':tl(n?'data-bstove="1"':'disabled',BGI('MASS_bury'),'마법난로',[ln(cal.winter?(sl?`불 ${sl}일 남음`:'불 꺼짐 · 감옥이 춥다'):`겨울까지 ${cal.toWinter}일`+(sl?` · 불 ${sl}일`:'')),ln(`난로 ${C.stoveNeed(S)}기 (6마리에 1기)`),ln(`1기에 한 명 ${C.STOVE.o}일 · 장작 ${N(C.STOVE.o*C.STOVE.wood)} G`)],(n?'':'off')+' x'+(cal.winter&&!sl?' ok':''),n?N(n)+'마리':'');
 const tabs=C.BULKT.filter(x=>x==='o'||C.penN(S,x));
 const MX=bpeek?C.penMix(S,GD,t):{},ids=Object.keys(MX).sort((a,b)=>MX[b]-MX[a]),hn=id=>(GD.heroines.find(h=>h.id===id)||{}).name||id;if(bpeek&&!MX[pksel])pksel=ids[0]||null;
 const inside=!bpeek?'':`<h4 class="h4">수용<span class="bq ymt"><span class="n">1마리 고기 ${all?Math.round(C.bulkKg(S,t)/Math.max(1,have)):0} kg · 마력 ${all?Math.round(C.bulkMana(S,t)/Math.max(1,have)):0}</span><span class="n">조교 전 ×${N(B[t])}</span><span class="n">${H[1].nm} ×${N(Tm[1])}</span><span class="n">${H[2].nm} ×${N(Tm[2])}</span></span></h4>
  <div class="ymx">${ids.map(id=>`<button class="mc ${pksel===id?'sel':''}" data-bsel="${id}"><img src="${P(id)}" alt="" loading="lazy"><i class="ct ${CFG.tier[t].cl}"></i><span class="cn">${hn(id)}</span><span class="cv n">×${N(MX[id])}</span></button>`).join('')||'<i class="none3">—</i>'}${S.pen.map(x=>`<button class="mc" data-rpick="${x.u}"><img src="${P(x.id)}" alt="" loading="lazy"><i class="ct ${T(x).cl}"></i><span class="cn">${x.nm}</span></button>`).join('')}</div>
  <div class="row3"><button class="btn" data-bpull="${t}" data-id="${pksel||''}" ${B[t]&&pksel?'':'disabled'}>${pksel?hn(pksel)+' ':''}감옥 이송</button><button class="btn m" data-bdorm="${t}" data-id="${pksel||''}" ${B[t]&&pksel&&S.dorm.length<C.dormCap(S)?'':'disabled'}>숙소 배정 <span class="n">${S.dorm.length} / ${C.dormCap(S)}</span></button></div>`;
 return box3(`<div class="f3L"><img src="${bpeek&&pksel?P(pksel):BGI('MASS_pen')}" alt=""></div><div class="f3R">${xbtn('data-pp=""')}
  <div class="f3h"><i class="gr ${CFG.tier[t].cl}"></i><h1>가축 우리</h1><small>${YN[t]}</small><b class="n f3v">×${N(all)}</b></div>
  <div class="yhp"><small>건강</small>${ybar(co,100,hcl(co))}<b class="n ${hcl(co)}">${Math.round(co)}</b><span class="n r">−${rot} / 일</span><span class="n">살 ${C.bulkKg(S,t)} kg · 마력 ${C.bulkMana(S,t)}</span></div>
  <div class="tabs3 t3b yv3"><button class="${bpeek?'':'on'}" data-bview="0">운용</button><button class="${bpeek?'on':''}" data-bview="1">명단 <span class="n">${N(all+S.pen.length)}</span></button>${typeof herdNavX==='function'?herdNavX(''):''}</div>
  ${tabs.length>1?`<div class="tabs3 t3b">${tabs.map(x=>`<button class="${t===x?'on':''}" data-btier="${x}">${YN[x]} <span class="n">${N(C.penN(S,x))}</span></button>`).join('')}</div>`:''}
  ${bpeek?inside:`<h4 class="h4">납품</h4><div class="eas ey ${t==='o'?'':'e4'}">${army}${fert}${req}${trib}</div>
  <h4 class="h4">조교 · 처분<span class="bq">${[1,10,50,100].map(v=>`<button class="${bqty===v?'on':''}" data-bqty="${v}">${v}</button>`).join('')}<button class="${bqty>=1e8?'on':''}" data-bqty="all">전부</button></span></h4><div class="eas ey ${t==='o'?'e4':''}">${herd}${grind}${stove}${kill}</div>
  <div class="row3"><button class="btn" data-bpull="${t}">감옥 이송</button><button class="btn" data-bview="1">명단</button>${S.pen.slice(0,10).map(x=>`<button class="ypk" data-rpick="${x.u}" title="${x.nm}"><img src="${P(x.id)}" alt=""><i class="ct ${T(x).cl}"></i>${ybar(x.dur,x.durMax,hcl(100*x.dur/x.durMax))}</button>`).join('')}</div>`}</div>`,'env3 bulk3')};
/* 入荷の分類（確 12/16：身体検査→宿舎／牢／すぐ屠る）。汎用だけ「畜舎に縛っておく」を足す（案）。消耗品はここを通らない */
V3P.in=()=>{const L=(dp.L||[]).filter(x=>[...S.jail,...S.pen].some(y=>y.u===x.u)&&!x.sorted),u=L[0];if(!u){dp=null;return ''}if(!u.insp)C.inspect(S,u.u);
 const img=codeCG(u.id,['UH4_check','KD0f_kneel','KD5','KD8','KD10'])||anyCG(u.id,['intake'])||P(u.id),full=S.dorm.length>=C.dormCap(S),w=C.weigh(u),inPen=S.pen.includes(u),jfull=inPen&&S.jail.length>=C.jailCap(S),rest=L.slice(1);
 const VS={dorm:'키우기 → 별동대',jail:'보류 · 나중에 정함',yard:'먹이 · 비상식량',meat:'돈 → 병사'},ch=(k,nm,im,val,cls,dis)=>`<button class="ea ${cls||''} ${dis?'off':''}" data-in3="${k}:${u.u}"><img src="${im}" alt=""><b>${nm}</b><small class="ev3">${VS[k]||''}</small><span class="n">${val}</span></button>`;
 return box3(`<div class="f3L"><img src="${img}" alt=""></div><div class="f3R"><div class="f3h"><i class="gr ${T(u).cl}"></i><h1>${u.nm}</h1><small>${T(u).nm}${u.ty?' · '+u.ty:''} · ${w.cm} cm · ${w.kg} kg</small>${S.dex&&S.dex[u.id]&&S.dex[u.id].in===1&&u.in===S.day?'<em class="dxnew">도감 등록</em>':''}<span class="dxc1 n">장면 ${(c=>c.seen+' / '+c.n)(comp(u.id))}</span></div>
  <div class="inq">${L.map((x,i)=>`<img class="${i?'':'on'}" src="${P(x.id)}" alt="">`).join('')}<span class="n">${L.length}</span><i class="sp"></i>${u.useN?'':`<button class="b3i" data-capuse="${u.u}">${ic('heart',15)}시식</button>`}</div>
  <div class="chips3 flat">${C.traits(u).map(t=>`<span>${t}</span>`).join('')}</div>
  ${pwline(u)}<div class="f3g"><div>${gauge('건강',u.dur,u.durMax,'k')}${gauge('체력',u.st.vit,100,'')}${gauge('정신',u.st.spi,100,'c')}</div><div>${[['근력','str'],['마력','mag'],['민첩','agi']].map(([n,i])=>gauge(n,u.st[i],100,'')).join('')}</div></div>
  ${goalLn('dw',u)}<div class="eas">${ch('dorm','숙소',P(u.id),S.dorm.length+' / '+C.dormCap(S),'ok',full)}${ch('jail','감옥',jimg(u),S.jail.length+' / '+C.jailCap(S),'',jfull)}${ch('yard','우리',BGI('MASS_pen'),'×'+N(C.penAll(S)))}${ch('meat','도축',anyCG(u.id,SENDCG.meat)||NPCI('F06_orc_butcher'),'+'+N(C.price(S,u,'meat'))+' G','x')}</div>
  ${rest.length?`<div class="row3"><button class="btn" data-in3="all:0">나머지 ${rest.length}마리 → 감옥</button><button class="btn" data-in3="ally:0">전부 → 우리</button></div>`:''}</div>`,'env3 in3','')};
/* 牢の個人記録：使い道ごとに値と送り先を分ける */
/* ── 場所ごとに見せる値（12/17 ユーザー：全部を見せない。その子を使おうとしている場所に合わせる。企画_場所ごとの表示.md）──
   牢＝置いておく場所：健康・精神・重さ・体力だけ／宿舎＝戦闘に連れて行く：能力5つ・装備・戦闘力＋そのタブの用事の値／分類＝置き場を決める：戦闘力と体 */
/* 行き先は data/routes.js の台帳から描く（ジャンルが増えたら台帳に1行）。絵はコード→ジャンル→施設長の顔の順 */
const RT={};ROUTES.routes.forEach(r=>RT[r.id]=r);
(()=>{const by={};ROUTES.routes.forEach(r=>{if(r.genres.length)(by[r.ex]=by[r.ex]||[]).push(...r.genres)});for(const k in by)if(SENDCG[k])SENDCG[k]=[...new Set(by[k])]})();
let rmeth='bug',bpeek=0,pksel=null;
const backIn=o=>o.back-S.day<=1?'내일':(o.back-S.day)+'일 뒤';
const rown=(u,r)=>codeCG(u.id,r.codes||[])||anyCG(u.id,r.genres||[]),rimg=(u,r)=>rown(u,r)||(ROUTES.places[r.place].hk?NPCI(HEADIMG[ROUTES.places[r.place].hk]):thumbOf(u,r.ex))||'';
/* その子の絵がまだ無い方式は、その方式の絵（ほかの子）を暗くして札に出す＝何の方式かは分かる */
const GIMG={},gimg=r=>{if(GIMG[r.id]==null){const h=r.m&&GD.heroines.find(x=>anyCG(x.id,r.genres));GIMG[r.id]=h?anyCG(h.id,r.genres):''}return GIMG[r.id]};
function rtile(u,r,all){const d=all.find(x=>x.k===r.ex);if(!d||(r.no&&r.no.includes(u.t))||(r.need&&!gimg(r)))return'';
 /* 12/22 협회 대여 の方式（r.use）：札ごとに その方式の絵と 대여료。押すと その方式を選んだ窓が開く。絵が無い子は 見本を暗く */
 if(r.use&&typeof teachOwn==='function'){const q=C.teachQuote(S,u,r.use),o2=teachOwn(u,r.use);return `<button class="dt ${d.lock?'lock':''}" ${d.lock?'disabled':`data-teachopen="${u.u}" data-teachuse="${r.use}"`}><img src="${o2||TEACHGEN[r.use]}" class="${o2?'':'gen'}" alt="" loading="lazy"><b>${r.nm}</b><span class="n">${d.lock?ic('lock',12)+' '+d.lock:q.full?'가득':'+'+N(q.g)+' G'}</span></button>`}
 const own=rown(u,r),im=own||gimg(r)||rimg(u,r);
 return `<button class="dt ${d.lock?'lock':''}" ${d.lock?'disabled':r.m?`data-rt="${r.id}"`:d.attr}>${im?`<img src="${im}" class="${own||!gimg(r)?'':'gen'}" alt="" loading="lazy">`:`<i class="dti">${ic('pick',30)}</i>`}<b>${r.nm}</b><span class="n">${d.lock?ic('lock',12)+' '+d.lock:d.val}</span></button>`}
function rpane(u,g){const D=dests(u),all=[...D.dg,...D.as],R=ROUTES.routes.filter(r=>r.grp===g&&!(g==='lend'&&r.ex==='disp')),by={};R.forEach(r=>(by[r.place]=by[r.place]||[]).push(r));
 const multi=Object.keys(by).filter(p=>by[p].length>1),one=R.filter(r=>by[r.place].length===1).map(r=>rtile(u,r,all)).join('');
 return multi.map(p=>{const P0=ROUTES.places[p],t=by[p].map(r=>rtile(u,r,all)).join('');return t?`<h4 class="h4">${P0.nm}${P0.who?` <span>${P0.who}</span>`:''}${p==='assoc'&&S.pact?` <span class="n">관계 ${S.rel}</span>`:''}</h4><div class="dgrid d6">${t}</div>`:''}).join('')+(one?`<div class="dgrid d6 ${multi.length?'dsp':''}">${one}</div>`:'')}
/* 囲いの絵。まだ届いていない絵は fb に落ちる */
const MS={};ROUTES.mass.forEach(m=>MS[m.id]=m);
const mimg=id=>{const m=MS[id];return m.npc?NPCI(m.npc):BGI(m.img)},mfb=id=>{const f=MS[id].fb;return f?` onerror="this.onerror=null;this.src='${f.startsWith('ev:')?EVI(f.slice(3)):BGI(f)}'"`:''};
/* 囲いからまとめて出す時の場面：台帳の codes があれば、囲いにいる種類の中から その絵を全部持つ子を選ぶ（多い順・日で回す）。無ければ null＝今までの絵 */
const mscene=(id,t)=>{const m=MS[id];if(!m||!m.codes)return null;const MX=C.penMix(S,GD,t),ids=Object.keys(MX).filter(k=>MX[k]>0).sort((a,b)=>MX[b]-MX[a]),o=ids.length?S.day%ids.length:0;
 for(const h of [...ids.slice(o),...ids.slice(0,o)]){const L=m.codes.map(c=>codeCG(h,[c])).filter(Boolean);if(L.length===m.codes.length)return L}return null};
const pwline=u=>{const s=u.st,sum=s.str+s.vit+s.mag+s.agi+s.spi,g=C.gearOf(u);return `<div class="pth ${S.dorm.includes(u)?'p4':'p3'}"><span>능력 합<b class="n">${sum}</b></span><span>장비<b class="n">+${g}</b></span><span>전투력<b class="n k">${C.power(u)}</b></span>${S.dorm.includes(u)?`<span>유지비<b class="n r">−${C.dormUpOf(u)}<small> G/일</small></b></span>`:''}</div>`};
const xv3=L=>`<div class="xv3">${L.map(([n,v,c])=>`<span>${n}<b class="n ${c||''}">${v}</b></span>`).join('')}</div>`,R0=v=>Math.round(v||0);
const jvals=u=>{const w=C.weigh(u);return `<div class="pth"><span>몸무게<b class="n">${w.kg} kg</b></span><span>살<b class="n k">${w.flesh} kg</b></span><span>지육<b class="n">${w.carcass} kg</b></span><span>정육<b class="n">${w.lean} kg</b></span></div>
  <div class="f3g"><div>${gauge('건강',u.dur,u.durMax,'k')}${gauge('체력',u.st.vit,100,'')}</div><div>${gauge('정신',u.st.spi,100,'c')}${u.broken?'<span class="brk">정신 붕괴</span>':''}</div></div>`};
/* 12/18 骨組み §10：牢の個人記録のタブ＝③使う の動詞 3 つ（行き先は消さない・§3 扉合わせ）。各タブの頭に「それが章の目標のどこを動かすか」 */
const VERB3=[['raise','키우기'],['feed','먹이기'],['money','돈']];
function goalLn(k,u){if(S.title>=5)return '';const O=C.warOdds(S),f=O.f,W=C.warNeed(S);
 const t=k==='dw'?`별동대 <b class="n">${O.o.dw}</b> / 적 <b class="n">${f.dw}</b><i class="bd3 ${BANDC[O.bandD]}">${O.bandD}</i>${u?'<span>숙소에 들이면 별동대 후보</span>':''}`
  :k==='pw'?`본대 <b class="n">${N(O.o.pw)}</b> / 적 <b class="n">${N(f.pw)}</b><i class="bd3 ${BANDC[O.bandT]}">${O.bandT}</i>`
  :`돈은 병사와 특훈으로<span>${W.n>0?`본대 우세까지 ${C.TROOP[W.k].nm} ${N(W.n)} · <b class="n">${N(W.g)} G</b>`:'본대는 우세'}</span>`;
 return `<p class="vgl"><small>${f.nm}</small>${t}</p>`}
function vpane(u,v){const D=dests(u),all=[...D.dg,...D.as],T=id=>{const r=ROUTES.routes.find(x=>x.id===id);return r?rtile(u,r,all):''},G=L=>{const t=L.map(T).join('');return t?`<div class="dgrid d6">${t}</div>`:''};
 if(v==='raise')return goalLn('dw',u)+G(['dorm','cook','smelt']);
 if(v==='feed')return goalLn('pw')+G(['unit','ext','lab']);
 return goalLn('g')+`<h4 class="h4">팔기</h4>${G(['meat','bm','auction','organ','verdict','trib'])}<h4 class="h4">빌려주기</h4>${rpane(u,'lend')}<h4 class="h4">강제 노역</h4>${workPane(u)}`}
function jfile3(u){if(!VERB3.some(x=>x[0]===ftab)&&ftab!=='rec'&&ftab!=='body')ftab='feed';const seen=Object.keys((S.seen||{})[u.id]||{}),inPen=S.pen.includes(u);
 const pane=ftab==='rec'?recList(u.id):ftab==='body'?ogPanel(u)+ogActs(u)
  :`${vpane(u,ftab)}${ftab!=='rec'?`<div class="row3">${u.insp?'':`<button class="btn" data-insp="1">신체검사</button>`}<button class="btn" data-js="body">물 · 관장</button>${inPen?`<button class="btn" data-pout="${u.u}">감옥으로</button>`:`<button class="btn" data-bput="${u.u}">우리에 묶어 둔다</button>`}${ftab==='money'&&(u.truth||0)<3?'<button class="btn" data-paper="1">순직 기사</button>':''}</div>`:''}`;
 return box3(`<div class="f3L"><img src="${jimg(u)}" alt=""></div>
 <div class="f3R">${xbtn('data-js=""')}
  <div class="f3h"><i class="gr ${T(u).cl}"></i><h1>${u.nm}</h1><small>${T(u).nm}${u.ty?' · '+u.ty:''}${inPen?' · 가축 우리':''}</small></div>
  <div class="chips3 flat">${(u.insp?C.traits(u):C.traits(u).slice(0,2).concat(C.traits(u).length>2?['?']:[])).map(t=>`<span>${t}</span>`).join('')}</div>
  ${jvals(u)}
  <div class="tabs3 t3b">${[...VERB3,['body','몸'],['rec','회상 '+(c=>c.seen+' / '+c.n)(comp(u.id))]].map(([k,n])=>`<button class="${ftab===k?'on':''}" data-ftab="${k}">${n}</button>`).join('')}<i class="sp"></i><button class="b3i" data-js="use">${ic('heart',15)}시식</button><button class="b3i" data-jgift="1">${ic('gift',15)}선물</button><button class="b3i r" data-do="eat">${ic('fang',15)}먹기</button></div>
  <div class="f3p">${pane}</div></div>`,'file3','data-jbg="1"')}
/* 宿舎の個人記録：能力と戦闘力はいつも、あとはそのタブの用事の値だけ */
function dfile3(u){const now=C.now(S),k=C.sellOrKeep(S,u),m=C.mateOf(S,u),g=C.goalCheck(S,u),st=dstate(u,now),pt=Object.keys(PN).map(x=>[PN[x],R0(u.part[x])]);
 const extra=dtab==='use'?xv3([...pt,['호감',R0(u.aff),'g'],['쓴 횟수',u.useN||0]])
  :dtab==='out'?xv3([['복종',R0(u.obe),'g'],['수치',R0(u.shame)],...pt])
  :xv3([['복종',R0(u.obe),'g'],['정복',R0(C.conq(u)),'k'],['공포',R0(u.fear),'r'],['훈련',(u.trainN||0)+'번']]);
 /* 12/18 体験フロー③：숙소の記録も 감옥と同じ動詞の並び（키우기／쓰기／돈／회상）。시식 はタブの横にいつも */
 const pane=dtab==='rec'?'':dtab==='use'?atile(u,'use','시식','data-pp="d:use"',(u.useN||0)+'번')+(m?atile(u,'two','둘이 함께','data-two="1"',m.nm,'',P(m.id)):'')+atile(u,'entry',u.entry?'엔트리 해제':'엔트리','data-do="entry"','전투력 '+C.power(u))
  :dtab==='out'?(u.t==='o'?'':atile(u,'lend','연회 · 접대','data-pp="d:lend"','+'+N(C.lendPrice(S,u,'banquet'))+' G · 돌아옴'))+atile(u,'ship','출하','data-pp="d:ship"',k.sell?N(k.sell.g)+' G':'—')+atile(u,'ngift','귀족에게 선물','data-ngift="1"','')+atile(u,'down','감옥으로','data-do="down"','')+(u.obe>=80?atile(u,'die','「죽어」','data-die="1"','','red'):'')
  :atile(u,'cond','조련','data-pp="d:cond"','복종 '+Math.round(u.obe))+atile(u,'train','훈련','data-pp="d:train"','전투력 '+C.power(u))+atile(u,'room','개인 방',`data-room="${u.u}"`,u.rtD===S.day?'일과 끝':'일과 · 밤 시중','',typeof dWear==='function'?dWear(u):'')/* 12/18 숙소 v2：먹인다 → 개인 방 */+atile(u,'gear','장비','data-pp="d:gear"',Object.keys(u.gear||{}).length+' / 3')+atile(u,'boost','특훈','data-boost="1"',N(C.boostCost(u))+' G');
 return `<div class="f3h"><i class="gr ${T(u).cl}"></i><h1>${u.nm}</h1><small>${T(u).nm}${u.ty?' · '+u.ty:''} · ${stageOf(u)}</small><b class="f3s ${st[1]}">${st[0]}</b></div>
  <div class="chips3 flat goal3"><button class="on" data-pp="d:cond">${u.goal&&C.GOAL[u.goal]?'마무리 · '+(typeof finNm3==='function'?finNm3(u,u.goal):C.goalNm(u,u.goal)):'무엇으로 만들까 — 정하기'}</button>${g?g.L.map(x=>`<span class="${x.ok?'k':'r'}">${x.n} ${x.c}/${x.t}</span>`).join(''):''}${(u.fins&&Object.keys(u.fins).length)?`<span class="k">완성: ${Object.keys(u.fins).map(k=>typeof finNm3==='function'?finNm3(u,k):k).join(' · ')}</span>`:''}</div>
  ${pwline(u)}<div class="f3g"><div>${gauge('근력',u.st.str,120,'')}${gauge('체력',u.st.vit,120,'')}${gauge('마력',u.st.mag,120,'')}</div><div>${gauge('민첩',u.st.agi,120,'')}${gauge('정신',u.st.spi,120,'')}${gauge('건강',u.dur,u.durMax,'k')}</div></div>
  <div class="tabs3 t3b">${[['grow','키우기'],['use','쓰기'],['out','돈'],['body','몸'],['rec','회상 '+(c=>c.seen+' / '+c.n)(comp(u.id))]].map(([x,n])=>`<button class="${dtab===x?'on':''}" data-dtab="${x}">${n}</button>`).join('')}<i class="sp"></i><button class="b3i" data-pp="d:use">${ic('heart',15)}시식</button></div>
  ${dtab==='rec'?recList(u.id):dtab==='body'?ogBodyTab(u):`${dtab==='grow'?goalLn('dw'):dtab==='out'?goalLn('g'):''}${extra}<div class="f3p"><div class="dgrid">${pane}</div></div>`}`}
/* ── 満月（主人公の発情期）──
   確 L903・設定§7-2：看守長Lv5から・30日に1回・満月の3夜・毎晩の必要量は月の強さで変わる・牢／囲い／宿舎の子か女魔族をあてがう・
   受けられる量＝耐久×(1＋開発/400)・牢の子は量を超えると潰れる・宿舎の子は生き残れば好感＋15／服従＋10・女魔族は死なず忠誠＋12・足りないと暴走して在庫が死ぬ。
   画面（案）：左＝選んだ子の「満月の窓の下」の絵・月の名前・何夜目・必要量。右＝選んだ順の列／場所ごとの候補。何匹でも選んでから まとめて あてがう */
let mnsel=[],mntab='jail';
/* 訂正 12/17（開発経由ユーザー「なぜ3カットなのか」）：満月の夜の場面は3枚ではなく genres.json fullmoon の25段階。持っている段を順に全部見せる。
   夜の段（窓の下 → 膣 → 肛門・脱肛 → 喉 → 噛む → 絞める → 殴る・引っ掻く → 叩きつける → 中出し）＋終わり（潰れた子＝ゴブリンが引きずり出す／生き残った子＝朝の物干し）。
   終わり（開発のプロンプト基準の事実 12/17）：【訂正 12/17 開発・ユーザー確認】生きている＝WM8（事後、外に縛られたまま）／死んだ＝WM7_goblin_drag（ゴブリンが引きずる）→ WM7b（逆さにされ脱腸で死ぬ・白目の死に顔）→ 物干しに吊るされた姿 1枚（WM8b_hang_dry・_ds・_m・_m2・_p は同じ場面で脱腸の大きさだけ違う＝持っている物を1枚）。どの終わりを使うかはユーザー未確定【案】 */
const MNACT=['WM0_setup','WM1_vag_pov','WM1b_vag_blood','WM1c_breast_crush','WM2_anal_pov','WM2b_anal_prolapse','WM2c_anal_prolapse','WM2d_prolapse_fuck','WM3_throat','WM3b_throat_choke','WM3x_dt_close','WM6_bite','WM9_back_choke','WM11_punch','WM11b_claw','WM12_slam','WM13_creampie'],
 /* 再訂正 12/17 開発：終わりは一本道（生き残りの絵は無い）。WM8 も物干しに吊られた脱腸の姿 */MNEND=[[],['WM7_goblin_drag','WM7b']],MNHANG=['WM8','WM8b_hang_dry','WM8_ds','WM8_m','WM8_m2','WM8_p'];
const mnHas=(id,c)=>{const h=GD.heroines.find(x=>x.id===id);return h&&h.cg&&Object.values(h.cg).some(L=>L.includes(c))?`cg/${id}/${c}.webp`:null},
 mnSeq=(id,dead)=>{const L=[...MNACT,...MNEND[dead?1:0]].map(c=>mnHas(id,c)).filter(Boolean);if(dead){const h=MNHANG.map(c=>mnHas(id,c)).find(Boolean);if(h)L.push(h)}return L};
const MNT=[['jail','감옥'],['pen','우리'],['dorm','숙소'],['demon','마족']],mnKey=p=>p.k==='p'?'p'+p.t+p.id:p.k+(p.u||p.id),
 mnImg=id=>codeCG(id,['WM0_setup'])||jimg({id}),mnHome=()=>{const u=[...S.jail,...S.dorm].find(x=>codeCG(x.id,['WM0_setup']));return u?codeCG(u.id,['WM0_setup']):BGI('PL_jail')};
function mnOpen(uid){mnsel=uid!=null&&[...S.jail,...S.pen,...S.dorm].some(x=>x.u===uid)?[{k:'u',u:uid}]:[];mntab=uid!=null&&S.dorm.some(x=>x.u===uid)?'dorm':'jail';carry=null;dp={t:'moon',s:'',a:''}}
V3P.moon=()=>{if(!C.moonOn(S)){const d=S.moonD;return box3(`<div class="r3L"><img src="${mnHome()}" alt="" class="mnoff"></div><div class="r3R">${xbtn('data-pp=""')}<div class="mnh"><h1>보름밤</h1><span class="n">${S.me.lv<5?ic('lock',13)+' Lv 5':'D-'+d}</span></div><ul class="mnoffl"><li>개방 <b>간수장 Lv 5</b>${S.me.lv<5?` <small>(지금 Lv ${S.me.lv})</small>`:''}</li><li>보름달 밤 · 발정한 마물에게 아이를 내어 준다</li><li>다음 보름달 <b class="n">D-${d}</b></li></ul></div>`,'room3 moon3')}
 const M=C.moonOf(S),night=1-S.moonD,U=u=>[...S.jail,...S.pen,...S.dorm].find(x=>x.u===u),D=id=>(S.demons||[]).find(x=>x.id===id),B=C.bulkOf(S);
 mnsel=mnsel.filter(p=>p.k==='u'?U(p.u):p.k==='d'?D(p.id)&&!M.who.includes(D(p.id).nm):B[p.t]>0);mnsel.forEach(p=>{if(p.k==='p')p.n=Math.min(p.n,B[p.t])});
 const PL=C.moonPlan(S,mnsel),has=k=>mnsel.some(p=>mnKey(p)===k),last=mnsel[mnsel.length-1],lid=last?(last.k==='u'?U(last.u).id:last.k==='p'?last.id:null):null,
  done=M.got>=M.need,full=PL.got>=M.need,pc=v=>Math.max(0,Math.min(100,v/M.need*100)),hn=id=>(GD.heroines.find(h=>h.id===id)||{}).name||id;
 const card=(k,img,cl,nm,val,attr,die,cnt)=>`<button class="mc mnc ${has(k)?'sel':''} ${die?'die':''}" ${attr}><img src="${img}" alt="" loading="lazy"><i class="ct ${cl}"></i>${cnt?`<em class="eq n">${cnt}</em>`:''}<span class="cn">${nm}</span><span class="cv n">${val}</span></button>`;
 const lack0=Math.max(0,M.need-PL.got),ucard=u=>{const cap=C.moonCap(u);return card('u'+u.u,mnImg(u.id),T(u).cl,u.nm,N(cap),`data-mnu="${u.u}"`,cap<=lack0&&!has('u'+u.u))};
 const pens=C.BULKT.filter(t=>B[t]>0).flatMap(t=>{const MX=C.penMix(S,GD,t),cap=C.moonPenCap(S,t);return Object.keys(MX).sort((a,b)=>MX[b]-MX[a]).slice(0,8).map(id=>{const p=mnsel.find(x=>mnKey(x)==='p'+t+id);return card('p'+t+id,mnImg(id),CFG.tier[t].cl,hn(id),N(cap),`data-mnp="${t}:${id}"`,1,p?'×'+p.n:'')})}),
  L={jail:S.jail.slice().sort((a,b)=>C.moonCap(b)-C.moonCap(a)).map(ucard),pen:[...S.pen.map(ucard),...pens],dorm:S.dorm.slice().sort((a,b)=>C.moonCap(b)-C.moonCap(a)).map(ucard),
   demon:(S.demons||[]).filter(d=>!M.who.includes(d.nm)).map(d=>card('d'+d.id,BGI('BG42'),'Lg',d.nm,'충성 '+Math.round(d.loy),`data-mnd="${d.id}"`,0))},
  cnt={jail:S.jail.length,pen:S.pen.length+C.BULKT.reduce((a,t)=>a+B[t],0),dorm:S.dorm.length,demon:(S.demons||[]).length};
 const picks=mnsel.map((p,i)=>{const e=PL.L[i],id=p.k==='u'?U(p.u).id:p.k==='p'?p.id:null,nm=p.k==='u'?U(p.u).nm:p.k==='p'?hn(p.id)+' ×'+p.n:D(p.id).nm;
  return `<button class="mnp ${e.dead?'die':e.use?'ok':'idle'}" data-mnx="${i}"><img src="${id?P(id):BGI('BG42')}" alt=""><em class="n">${i+1}</em><b>${nm}</b><span class="n">${e.use?'+'+N(e.use):'—'}</span>${e.dead?`<i class="r">${ic('fang',12)}${e.dead>1?' '+e.dead:''}</i>`:e.left!=null&&e.use?`<i class="k n">건강 ${e.left}</i>`:''}</button>`}).join('');
 return box3(`<div class="r3L mnL"><img src="${lid&&codeCG(lid,['WM0_setup'])||mnHome()}" alt="" class="${lid&&codeCG(lid,['WM0_setup'])?'':'mnoff'}"><div class="r3n"><small>${C.moonNm(M.k)}</small><b>보름밤</b><div class="mnn">${[1,2,3].map(i=>`<i class="${i<night?'past':i===night?'now':''}"></i>`).join('')}<span class="n">${night} / 3</span></div></div></div>
  <div class="r3R">${xbtn('data-pp=""')}
   <div class="mnh"><h1>오늘 밤</h1><span class="n ${full?'k':'r'}">${N(PL.got)} / ${N(M.need)}</span>${!full&&mnsel.length?`<span class="n r">−${N(M.need-PL.got)}</span>`:''}</div>
   <div class="mnb"><i class="g" style="width:${pc(M.got)}%"></i><i class="p" style="width:${pc(PL.got-M.got)}%"></i></div>
   <div class="mnps">${picks||'<i class="none3">—</i>'}</div>
   <div class="tabs3 t3b">${MNT.map(([k,n])=>`<button class="${mntab===k?'on':''}" data-mntab="${k}">${n}<b class="n">${N(cnt[k])}</b></button>`).join('')}</div>
   <div class="mcs mnl">${done?'':L[mntab].join('')||'<i class="none3">—</i>'}</div>
   <div class="row3 mng"><button class="btn m" data-mngo="1" ${mnsel.length&&!done?'':'disabled'}>${ic('crown',15)} ${done?'채웠다':'보낸다'}${mnsel.length&&!done?` <b class="n">${mnsel.reduce((a,p)=>a+(p.n||1),0)}</b>`:''}</button></div></div>`,'room3 moon3')};
function bind3g(on,res){
 on('[data-mnopen]',b=>{mnOpen(+b.dataset.mnopen);jsel=null;jstep='file';draw()});on('[data-mntab]',b=>{mntab=b.dataset.mntab;draw()});
 const mtog=p=>{const k=mnKey(p),i=mnsel.findIndex(x=>mnKey(x)===k);if(i>=0)mnsel.splice(i,1);else mnsel.push(p);draw()};
 on('[data-mnu]',b=>mtog({k:'u',u:+b.dataset.mnu}));on('[data-mnd]',b=>mtog({k:'d',id:b.dataset.mnd}));
 on('[data-mnp]',b=>{const[t,id]=b.dataset.mnp.split(':'),p=mnsel.find(x=>mnKey(x)==='p'+t+id),mx=Math.min(C.bulkOf(S)[t],(C.penMix(S,GD,t)[id]||0));if(p){if(p.n<mx)p.n++;else mnsel.splice(mnsel.indexOf(p),1)}else if(mx>0)mnsel.push({k:'p',t,id,n:1});draw()});
 on('[data-mnx]',b=>{mnsel.splice(+b.dataset.mnx,1);draw()});
 on('[data-mngo]',()=>{const M0=C.moonOf(S),night=1-S.moonD,nm=C.moonNm(M0.k),seq=[],tt=[];let dead=0,alive=0,aff=0,loy=0,n=0;
  mnsel.forEach(p=>{const inD=p.k==='u'&&S.dorm.some(x=>x.u===p.u),r=p.k==='p'?C.moonBulk(S,GD,p.t,p.id,p.n):C.moonGive(S,p.k==='d'?p.id:p.u);if(!r.ok)return;n+=r.n||1;
   if(r.demon){loy++;seq.push(BGI('BG42'));tt.push(r.nm||'');return}const d=p.k==='p'?r.dead:r.dead?1:0,a=(r.n||1)-d;dead+=d;alive+=a;if(inD&&!r.dead)aff++;
   if(r.id){const L=mnSeq(r.id,d),who=(r.nm||(GD.heroines.find(h=>h.id===r.id)||{}).name||'')+(p.k==='p'&&p.n>1?' ×'+p.n:'');(L.length?L:[jimg({id:r.id})]).forEach(x=>{seq.push(x);tt.push(who)})}});
  if(!n){draw();return}const M=C.moonOf(S);mnsel=[];dp=null;
  cut={img:seq[0]||mnHome(),...(seq.length>1?{seq,tt}:{}),lb:'보름밤',t:`${nm} · ${night} / 3`,l:[],res:[['오늘 밤',`${N(M.got)} / ${N(M.need)}`,M.got>=M.need?'k':'r'],...(alive?[['받아냄',N(alive),'k']]:[]),...(dead?[['버티지 못함',N(dead),'r']]:[]),...(aff?[['호감','+15','k'],['복종','+10','k']]:[]),...(loy?[['충성','+12','k']]:[])]};save();draw()});

 const done=(img,lb,t,chips,seq)=>{cut={img,lb,t,l:[],res:chips,...(seq&&seq.length>1?{seq}:{})};save();draw()};
 on('[data-bqty]',b=>{bqty=b.dataset.bqty==='all'?1e9:+b.dataset.bqty;draw()});on('[data-btier]',b=>{btier=b.dataset.btier;draw()});
 on('[data-bstove]',()=>{const r=C.stoveBurn(S,null,bqty>=1e8?C.bulkOf(S).o:bqty);toast=r.ok?`마법난로에 ${r.n}명 · 난로 ${r.need}기 · 남은 불 ${r.left}일`:(r.msg||'');if(typeof save==='function')save();draw()});
 on('[data-bmass]',b=>{const k=b.dataset.bmass,sc=mscene(k,btier),r=C.bulkMass(S,btier,k,bqty);if(!r.ok){res(r);return}
  k==='grind'?done(sc?sc[0]:mimg('grind'),'분쇄기',`${YN[btier]} ${N(r.n)}마리`,[['고블린','+'+N(r.gob),'k']],sc):done(BGI('MASS_gas'),'집단 도축',`${YN[btier]} ${N(r.n)}마리`,[['자금','+'+N(r.g)+' G','k'],...(r.gob?[['고블린','+'+N(r.gob),'k']]:[])])});
 on('[data-bdel]',b=>{const k=b.dataset.bdel,sc=mscene(k,btier),r=C.bulkMass(S,btier,k);if(!r.ok){res(r);return}
  k==='trib'?done(sc?sc[0]:NPCI('N01a_demon_lord'),'상납 — 마왕성',`${YN[btier]} ${N(r.n)}마리`,[['상납','+'+N(r.n),'k'],['공격성','+'+N(r.a),'r'],['남은 마나','+'+N(r.mx),'k']]):k==='army'?done(BGI('GBR_mass'),'납품 — 병영',`${YN[btier]} ${N(r.n)}마리`,[['병영 고기','+'+N(r.kg)+' kg','k']]):done(BGI('MASS_bury'),'납품 — 비료밭',`${YN[btier]} ${N(r.n)}마리`,[['마력','+'+N(r.mana),'k'],...(r.crop?[['수확','+'+N(r.crop)+' G','k']]:[])])});
 on('[data-bherd]',b=>{const r=C.herdTrain(S,btier,+b.dataset.bherd,bqty);if(!r.ok){res(r);return}done(BGI('MASS_pen'),'조교 — 가축 우리',`${r.nm} · ${YN[btier]} ${N(r.n)}마리`,[['익힌','+'+N(r.n-r.lost),'k'],...(r.lost?[['못 쓰게 됨','−'+r.lost,'r']]:[])])});
 on('[data-bpreq]',b=>{const k=b.dataset.bpreq,sc=mscene(k,'o'),r=C.preqFill(S,k);if(!r.ok){res(r);return}done(k==='banq'?(sc?sc[0]:BGI('MASS_pen')):BGI('BM_girl'),'납품 — '+C.PREQ[k].nm,`${k==='banq'?'소모품':'범용'} ${r.n}마리`,[['자금','+'+N(r.g)+' G','k'],...(r.rel?[['관계','+'+r.rel,'k']]:[])])});
 on('[data-bpull]',b=>{const r=C.bulkPull(S,GD,b.dataset.bpull,b.dataset.id||undefined);if(r.ok)toast=r.u.nm+' → 감옥';res(r)});
 on('[data-bpeek]',()=>{bpeek=bpeek?0:1;draw()});on('[data-bview]',b=>{bpeek=+b.dataset.bview;draw()});
/* 12/18 ユーザー「우리에서 바로 숙소로 보낼 수 있고, 우리에 누가 있는지 보는 기능」：명단 탭＋숙소 배정（1마리를 꺼내 바로 숙소로） */
on('[data-bdorm]',b=>{if(S.dorm.length>=C.dormCap(S)){toast='숙소 만석';draw();return}const r=C.bulkPull(S,GD,b.dataset.bdorm,b.dataset.id||undefined);if(r.ok){const d=C.toDorm(S,r.u.u);toast=r.u.nm+(d&&d.ok?' → 숙소':' → 감옥')}res(r)});on('[data-bsel]',b=>{pksel=b.dataset.bsel;draw()});
 on('[data-rt]',b=>{const r=RT[b.dataset.rt];res(sendEx3(r.ex,r))});
 on('[data-lendtab]',()=>{carry=null;ftab='money';hfile=1;jstep='file';draw()});
 on('[data-bput]',b=>{const r=C.bulkPut(S,+b.dataset.bput);if(r.ok){jsel=null;hfile=0;jstep='file';toast='우리에 묶어 뒀다'}res(r)});
 on('[data-pout]',b=>{const r=C.penOut(S,+b.dataset.pout);if(r.ok)toast='감옥으로 옮겼다';res(r)});
 on('[data-in3]',b=>{const[k,id]=b.dataset.in3.split(':'),L=(dp&&dp.L)||[],x=L.find(y=>y.u===+id),toJail=y=>{if(S.pen.some(z=>z.u===y.u))C.penOut(S,y.u)};
  if(k==='all'){L.filter(y=>!y.sorted).forEach(y=>{toJail(y);y.sorted=1});dp=null}
  else if(k==='ally'){L.filter(y=>!y.sorted).forEach(y=>{if(C.bulkPut(S,y.u).ok)y.sorted=1});dp=null}
  else{if(x)x.sorted=1;if(k==='dorm')toast=(C.toDorm(S,+id).msg)||'숙소로 올렸다';else if(k==='jail'){if(x)toJail(x)}else if(k==='meat'){const r=C.send(S,+id,'meat');toast=r.ok?`도축 +${N(r.g)} G`:(r.msg||'')}else if(k==='yard'){const r=C.bulkPut(S,+id);toast=r.ok?'우리에 묶어 뒀다':(r.msg||'')}}save();draw()});
 on('[data-sor]',b=>{const rk=b.dataset.sor,r=C.sortie(S,GD,rk,typeof sorAim!=='undefined'&&sorAim.k?sorAim:null);if(r.ok){if(typeof sorAim!=='undefined')sorAim={k:'',hid:null};dp=null;const g=r.got;raidStart(rk,r,()=>{cut={img:BGI('BG37'),lb:r.sn||'약탈',t:r.nm,l:[],res:[['소모품','+'+N(r.bulk-r.gen),'k'],['범용','+'+N(r.gen),'k'],['네임드','+'+g.length,'k'],['병력','−'+N(r.lost),'r'],...(r.used?[['방패 · 미끼','−'+r.used,'r']]:[]),...(r.rat?[['비상식량','−1','']]:[]),...(r.cnew||C.coalMult(S,b.dataset.sor)>1?[['길드 연합','×'+C.coalOf(S).m,'r']]:[])],faces:r.bulk?(POOL3.o||[]).slice(0,Math.min(r.bulk,9)).map(h=>P(h.id)):null,fn:r.bulk};if(g.length)dp={t:'in',L:g}});return}res(r)});
}

/* ===== v3-h：研究所（兵力の生産）=====
   確：協会側の施設・関係40で開く・母体は引き渡す（戻らない）・14日ごとに産む・1回の頭数は関係で最大10・汎用は2回目でたいてい死ぬ・ネームドは長く持ち質が高い・聖女と司祭は無制限。
   確 12/17：産ませる兵は自分で選ぶ（兵種はこれからも増える＝core LABKIND に1行）／消耗品も母体にできるが弱い母体からは低品質の兵／関係が良いほど台が増える／兵には維持費。
   画面（案）：左＝選んだ母体の絵。右＝台（埋まり方）→ 産ませる兵 → 母体の候補（頭数と質が札に出る）→ 見積もりの札 →「넘긴다」。 */
let labu=null,labk='dog';
const LABIMG={dog:'MS_dog',hrs:'MS_hrs'},LABCG={dog:'HH',hrs:'ZS'},labCG=(id,k,s)=>codeCG(id,[`SEQ_${LABCG[k]||'HH'}_${s}`])||codeCG(id,[`SEQ_HH_${s}`])||codeCG(id,[`SEQ_ZS_${s}`]),labPic=u=>labCG(u.id,labk,'07_todeliv')||anyCG(u.id,SENDCG.lab)||jimg(u),labQc=q=>q>=1.2?'g':q<.9?'r':'k';
function labOpen(uid){labu=uid!=null&&[...S.jail,...S.pen].some(x=>x.u===uid)?uid:null;carry=null;dp={t:'lab',s:'',a:''}}
V3P.lab=()=>{const lock=C.aLock(S,'lab'),L=C.labOf(S),cap=C.labSlots(S),full=L.length>=cap,KS=Object.keys(C.LABKIND);if(!KS.includes(labk))labk=KS[0];
 const cand=[...S.jail,...S.pen].filter(x=>!C.reserved(S).has(x.u)).sort((a,b)=>{const A=C.labQuote(S,a),B=C.labQuote(S,b);return B.q*B.n*(B.max||9)-A.q*A.n*(A.max||9)}),u=cand.find(x=>x.u===labu)||null;if(!u)labu=null;
 const q=u&&C.labQuote(S,u),keep=q?Math.round(q.n*C.keepOf(labk)*10)/10:0;
 const beds=Array.from({length:cap},(_,i)=>{const m=L[i];return m?`<span class="lbd on"><img src="${P(m.u.id)}" alt=""><i class="ct ${T0(m.u)}"></i><b>${C.LABKIND[m.kind].nm}</b><span class="n">D-${Math.max(0,m.next-S.day)}</span><em class="n">${(x=>x.max?`${m.n} / ${x.max}`:`${m.n} · ∞`)(C.labQuote(S,m.u))}</em></span>`:'<span class="lbd"></span>'}).join('');
 const kinds=KS.map(k=>{const K=C.TROOP[k];return `<button class="lbk ${labk===k?'on':''}" data-labk="${k}"><b>${C.LABKIND[k].nm}</b><span class="n">${ic('war',12)}${K.p}${C.tqOf(S,k)!==1?` ×${C.tqOf(S,k)}`:''}</span><span class="n">${ic('coin',12)}${C.keepOf(k)} G</span><em class="n">${N(S.troops[k]||0)}</em></button>`}).join('');
 const cards=cand.map(x=>{const y=C.labQuote(S,x);return `<button class="mc lbc ${labu===x.u?'sel':''}" data-labu="${x.u}"><img src="${jimg(x)}" alt="" loading="lazy"><i class="ct ${T(x).cl}"></i><em class="eq n">+${y.n}${y.max?' ×'+y.max:' ∞'}</em><span class="cn">${x.nm}</span><span class="cv n ${labQc(y.q)}">×${y.q}</span></button>`}).join('');
 return box3(`<div class="r3L"><img src="${u?labPic(u):BGI('BG35')}" alt="" class="${u?'':'mnoff'}"><div class="r3n"><small>헌터 협회</small><b>연구소</b><div class="r3c"><span>관계</span><b class="n">${S.rel||0}</b></div></div></div>
  <div class="r3R">${xbtn('data-pp=""')}
   <div class="mnh"><h1>분만대</h1><span class="n ${full?'r':''}">${L.length} / ${cap}</span>${lock?`<span class="n r">${ic('lock',13)} ${lock}</span>`:''}</div>
   <div class="lbds">${beds}</div>
   <div class="lbks">${kinds}</div>
   <div class="mcs mnl">${lock?'':cards||'<i class="none3">—</i>'}</div>
   <div class="row3 mng">${q?`<span class="lbq"><b class="n k">+${q.n}</b><small>14일마다</small></span><span class="lbq"><b class="n">${q.max||'∞'}</b><small>회</small></span><span class="lbq"><b class="n ${labQc(q.q)}">×${q.q}</b><small>품질</small></span><span class="lbq"><b class="n r">+${keep} G</b><small>유지비 / 일</small></span>${q.hero?`<span class="lbq"><b class="n g">${Math.round(q.hero*100)}%</b><small>영웅</small></span>`:''}`:''}<i class="sp"></i>
    <button class="btn m" data-labgo="1" ${u&&!full&&!lock?'':'disabled'}>${ic('next',15)} ${full?'가득':'넘긴다'}</button></div></div>`,'room3 moon3 lab3')};
const T0=u=>T(u).cl;
function bind3h(on,res){
 on('[data-labopen]',b=>{labOpen(+b.dataset.labopen);jsel=null;jstep='file';draw()});
 on('[data-labk]',b=>{labk=b.dataset.labk;draw()});
 on('[data-labu]',b=>{const id=+b.dataset.labu;labu=labu===id?null:id;draw()});
 on('[data-orgopen]',b=>{orgOpen(+b.dataset.orgopen||null);jsel=null;jstep='file';draw()});
 on('[data-orgu]',b=>{const id=+b.dataset.orgu;orgu=orgu===id?null:id;orgbk=null;draw()});
 on('[data-orgtx]',()=>{orgtx=orgtx?0:1;draw()});
 on('[data-orggo]',b=>{if(orgbk&&!+b.dataset.orggo){const r=C.orgGiveBank(S,orgbk);if(r.ok){orgbk=null;dp=null;cut={img:P(r.id),lb:'장기 의뢰 · '+r.hnm,t:r.nm+' (보관고)',l:[],res:[['장기','+'+N(r.fee)+' G',r.low?'r':'k'],['관계',sg(r.rel),r.rel>0?'k':'r']]}}res(r);return}res(orgDo(+b.dataset.orggo||orgu))});
 on('[data-orgno]',()=>{const r=C.orgRefuse(S);if(r.ok){dp=null;orgu=null;toast=`장기 의뢰 거절 · 협회 관계 ${r.rel}`}res(r)});
 on('[data-bmdo]',b=>res(bmDo(+dp.a,b.dataset.bmdo)));
 on('[data-labgo]',()=>{const u=[...S.jail,...S.pen].find(x=>x.u===labu);if(!u)return;const im=labPic(u),sq=labCG(u.id,labk,'07_todeliv')?null:seqCG(u.id,SENDCG.lab,u.u),r=C.labPut(S,labu,labk);if(!r.ok){res(r);return}
  C.tagAdd(S,u,'연구소');labu=null;dp=null;
  cut={img:im,...(sq&&sq.length>1?{seq:sq}:{}),lb:'연구소 · '+C.LABKIND[r.kind].nm,t:r.nm,l:[],res:[[C.LABKIND[r.kind].nm,`+${r.q.n} / 14일`,'k'],['출산',r.q.max?r.q.max+'회':'∞',''],['품질','×'+r.q.q,labQc(r.q.q)],...(C.ARELUP.lab&&S.pact?[['관계','+'+C.ARELUP.lab,'k']]:[])]};save();draw()})}

/* 出産の知らせ：日が替わった時に1場面（産んだ兵種の絵。母体が持たなかった時は倒れた絵） */
function labNews(){const L=S.last&&S.last.lab;if(!L||!L.length)return null;const b=L.find(x=>x.dead)||L[0],im=b.dead&&labCG(b.id,b.kind,'b7_faint')||labCG(b.id,b.kind,'08_birth1');if(!im)return null;
 return{img:im,lb:'연구소 · '+C.LABKIND[b.kind].nm,t:b.nm,l:[],res:[[C.LABKIND[b.kind].nm,'+'+L.filter(x=>x.kind===b.kind).reduce((a,x)=>a+x.n,0),'k'],['품질','×'+b.q,labQc(b.q)],b.dead?['모체','버티지 못함','r']:['출산',b.i+(b.max?' / '+b.max:''),''],...(b.hero?[['영웅 개체','+1','g']]:[])]}}

/* ===== 臓器の依頼・闇市の売り方 =====
   確 12/10・12/17：臓器は協会の依頼が来ている時だけ（依頼主の格で要る等級が変わる・断ると関係が下がる・摘出後の体は肉として別に精算）。
   確 12/10・12/17：闇市で売る時は「そのまま梱包／オナホに加工して」を選ぶ（加工＝梱包の2倍＋穴の開発で加算。数は案＝core ONAX・ONADEV）。
   売って戻らない出口は同じ型：押す → 場面が順に流れる → 最後の1枚に結果（cutv は結果の札を最後の1枚にだけ出す）。 */
let orgu=null,orgbk=null;let orgtx=0;
const ORGSEQ=['SK_org1_teary','SK_org2_photo','SK_org3_what','SK_org4_scream','SK_org5_dead'],PACKSEQ=['SK_trunk0a_hole','SK_trunk0b_mouth','SK_trunk0c_eye','SK_trunk0e_hose','SK_trunk1_stuff','SK_trunk2_zip'],ONASEQ=['SK_trunkX0_cut','SK_trunkX1_stuff','SK_trunkX2_zip'];
const codeSeq=(id,L)=>L.map(c=>codeCG(id,[c])).filter(Boolean),
 soldCut=(seq,fb,lb,t,res,l)=>({img:seq[0]||fb,...(seq.length>1?{seq}:{}),lb,t,l:l||[],res}),
 /* その子の絵がまだ無い時に、何の売り方かだけ分かるように ほかの子の同じ場面を暗くして出す */
 GENC={},genOf=code=>{if(GENC[code]==null){const h=GD.heroines.find(x=>codeCG(x.id,[code]));GENC[code]=h?codeCG(h.id,[code]):''}return GENC[code]},
 orgPic=u=>codeCG(u.id,['SK_org1_teary'])||anyCG(u.id,['organ'])||jimg(u),TRK=['o','r1','r2','r3','b','g'];
function orgOpen(uid){orgu=uid!=null&&[...S.jail,...S.pen,...S.dorm].some(x=>x.u===uid)?uid:null;carry=null;dp={t:'org',s:'',a:''}}
V3P.org=()=>{const lock=C.aLock(S,'organ'),q=!lock&&C.orgOf(S),TR=q&&CFG.tier[q.need],rk=x=>TRK.indexOf(x.t)<TRK.indexOf(q.need)?2:x.t===q.need?0:1;
 const okq=x=>C.orgQuote(S,x).ok?0:1,cand=q?[...S.jail,...S.pen,...S.dorm].filter(x=>!C.reserved(S).has(x.u)).sort((a,b)=>okq(a)-okq(b)||S.dorm.includes(a)-S.dorm.includes(b)||rk(a)-rk(b)||C.value(a)-C.value(b)):[],u=cand.find(x=>x.u===orgu)||null;if(!u)orgu=null;
 const bank=q?C.ogBankOf(S).map(o=>({o,y:C.orgQuoteBank(S,o.i)})).filter(x=>x.y&&x.y.ok):[],bsel=bank.find(x=>x.o.i===orgbk)||null;if(!bsel)orgbk=null;
 const Q=bsel?bsel.y:u&&C.orgQuote(S,u);
 const HV=q&&C.HARV[q.org]||{nm:'장기',og:''},cards=cand.map(x=>{const y=C.orgQuote(S,x),dm=S.dorm.includes(x);return `<button class="mc lbc ${orgu===x.u?'sel':''} ${y.low?'low':''} ${y.ok?'':'no'}" data-orgu="${x.u}"><img src="${dm?P(x.id):jimg(x)}" alt="" loading="lazy"><i class="ct ${T(x).cl}"></i><span class="cn">${dm?'<i class="dmk">숙소</i>':''}${x.nm}<i class="abk">${y.abo}</i></span><span class="cv n ${y.ok?(y.low?'r':'k'):'r'}">${y.ok?`${y.grn} +${N(y.g)}`:y.why}</span></button>`}).join(''),bcards=bank.map(({o,y})=>`<button class="mc lbc bank ${orgbk===o.i?'sel':''}" data-orgb="${o.i}"><img src="${P(o.id)}" alt="" loading="lazy"><i class="dmk bkt">보관고 · ${ogLeft(o.exp-C.now(S))}</i><span class="cn">${o.from}<i class="abk">${o.abo}</i></span><span class="cv n k">${y.grn} +${N(y.g)}</span></button>`).join('');
 return box3(`<div class="r3L"><img src="${u?orgPic(u):NPCI('N05_doctor')}" alt=""><div class="r3n"><small>헌터 협회 · 매수된 의사</small><b>장기 의뢰</b><div class="r3c"><span>관계</span><b class="n">${S.rel||0}</b></div></div></div>
  <div class="r3R">${xbtn('data-pp=""')}
   ${q?`<div class="mnh"><h1>${q.who}</h1><span class="n r">D-${Math.max(0,q.until-S.day)}</span><i class="sp"></i><button class="btn" data-pp="ogpr">시세표</button><button class="btn" data-pp="clinic">의무실 · 보관고 ${C.ogBankOf(S).length}</button></div>
   <div class="orq"><span class="lbq og"><b>${HV.nm}</b><small>장기</small></span><span class="lbq"><b class="n">${q.abo||'—'}형</b><small>받는 사람</small></span><span class="lbq"><b><i class="gr ${TR.cl}"></i>${TR.nm}</b><small>요구 등급</small></span><span class="lbq"><b class="n k">+${N(q.g)} G</b><small>표준</small></span><span class="lbq"><b class="n k">+${C.ORGREL.ok}</b><small>관계</small></span></div>
   <div class="mcs mnl">${(bcards+cards)||'<i class="none3">—</i>'}</div>${bsel?'':u?ogPanel(u,HV.og,1,1):''}
   <div class="row3 mng">${Q?(Q.ok?`<span class="lbq"><b class="n ${Q.low?'r':'k'}">+${N(Q.fee)} G</b><small>${Q.grn} · ${Q.h}</small></span>${bsel?`<span class="lbq"><b class="k">보관고</b><small>${bsel.o.from} · ${ogLeft(bsel.o.exp-C.now(S))} 남음</small></span>`:Q.kill?(X=>`<span class="lbq"><b class="n k">+${N(orgtx&&X.ok?Math.round(Q.meat*C.TX.meatX):Q.meat)} G</b><small>고기</small></span><button class="lbq lbt ${orgtx&&X.ok?'on':''}" data-orgtx="1"><b class="n ${X.ok?'k':'r'}">${X.ok?'+'+N(X.g)+' G':X.why}</b><small>박제 ${X.days}일 · −${X.cost} G</small></button><span class="lbq"><b class="r">죽는다</b><small>적출 후</small></span>`)(C.txQuote(S,u,{cut:1})):`<span class="lbq"><b class="k">산다</b><small>내구 −25%</small></span>`}<span class="lbq"><b class="n ${Q.rel>0?'k':'r'}">${sg(Q.rel)}</b><small>관계</small></span>`:`<span class="lbq"><b class="r">${Q.why}</b><small>넘길 수 없음</small></span>`):''}<i class="sp"></i>
    <button class="btn" data-orgno="1">거절 <b class="n r">${C.ORGREL.no}</b></button><button class="btn m" data-orggo="0" ${(u||bsel)&&Q&&Q.ok?'':'disabled'}>${ic('next',15)} 넘긴다</button></div>`
   :`<div class="mnh"><h1>장기 의뢰</h1></div><div class="orw">${lock?`${ic('lock',26)}<b>${lock}</b>`:`<b class="n">D-${C.orgIn(S)}</b><span>다음 의뢰</span>`}</div>`}</div>`,'room3 moon3 lab3 org3')};
function orgDo(uid){const u=[...S.jail,...S.pen,...S.dorm].find(x=>x.u===uid);if(!u)return{ok:0};const sq=codeSeq(u.id,ORGSEQ),fb=anyCG(u.id,['organ'])||jimg(u),k0=S.karma,r=C.orgGive(S,uid,orgtx?'tx':undefined);if(!r.ok)return r;
 C.tagAdd(S,u,'장기');orgu=null;dp=null;jsel=null;jstep='file';hfile=0;const dk=Math.round((S.karma-k0)*10)/10;
 cut=soldCut(sq,fb,'장기 의뢰 · '+(r.hnm||''),r.nm,[['장기','+'+N(r.fee)+' G',r.low?'r':'k'],...(r.tx?[['박제','+'+N(r.tx.g)+' G · D-'+r.tx.days,'k'],['제작비','−'+N(r.tx.cost)+' G','r']]:[]),r.kill?['고기','+'+N(r.meat)+' G','k']:[r.dead?'수술 중 사망':'산다',r.dead?'—':'내구 −25%',r.dead?'r':'k'],['관계',sg(r.rel),r.rel>0?'k':'r'],...(dk>0?[['카르마','+'+dk,'r']]:[])]);return r}
/* 闇市：売り方を選ぶ */
function bmsOpen(uid){carry=null;dp={t:'bms',s:'',a:String(uid)}}
V3P.bms=()=>{const u=[...S.jail,...S.pen].find(x=>x.u===+dp.a);if(!u)return'';
 const dev=Math.round(C.holeAvg(u)),own={pack:codeCG(u.id,['SK_trunk2_zip','SK_trunk1_stuff'])||anyCG(u.id,['trunk_sale']),ona:codeCG(u.id,['SK_trunkX0_cut','SK_trunkX1_stuff'])||anyCG(u.id,['onahole'])},
  im={pack:own.pack||genOf('SK_trunk2_zip')||BGI('BM_girl'),ona:own.ona||genOf('SK_trunkX0_cut')||BGI('BM_girl')},
  o=(m,nm,ex)=>`<button class="bmo ${m}" data-bmdo="${m}"><i class="bmi ${own[m]?'':'gen'}" style="background-image:url(${im[m]})"></i><b>${nm}</b><span class="bmv n">+${N(C.bmSellQuote(S,u,m==='ona'?'ona':undefined))} G</span>${ex||''}</button>`;
 return box3(`<div class="r3L"><img src="${jimg(u)}" alt=""><div class="r3n"><small>암시장</small><b>${u.nm}</b><div class="r3c"><span>${T(u).nm}</span><b class="n">${N(C.value(u))} G</b></div></div></div>
  <div class="r3R">${xbtn('data-pp=""')}<div class="mnh"><h1>판다</h1>${S.gateSold?`<span class="n r">다른 던전 +${Math.round((S.gateSold||0)/60*100)}%</span>`:''}</div>
   <div class="bmos">${o('pack','그대로 포장')}${o('ona','가공해서',`<span class="bmd"><small>개발</small><i class="bmg"><i style="width:${dev}%"></i></i><em class="n">${dev}</em></span>`)}</div></div>`,'room3 moon3 lab3 bms3')};
function bmDo(uid,mode){const u=[...S.jail,...S.pen].find(x=>x.u===uid);if(!u)return{ok:0};const ona=mode==='ona',sq=codeSeq(u.id,ona?ONASEQ:PACKSEQ),fb=(ona?anyCG(u.id,['onahole','trunk_sale']):codeCG(u.id,['SL2_market'])||anyCG(u.id,['trunk_sale']))||jimg(u),g0=S.gateSold||0,r=C.bmSell(S,uid,ona?'ona':undefined);if(!r.ok)return r;
 C.tagAdd(S,u,ona?'오나홀 가공':'암시장');dp=null;jsel=null;jstep='file';hfile=0;
 cut=soldCut(sq,fb,ona?'암시장 · 오나홀 가공':'암시장 · 포장',r.nm,[['자금','+'+N(r.g)+' G','k'],['다른 던전','+'+Math.round(((S.gateSold||0)-g0)/60*100)+'%','r']],['돌아오지 않는다']);return r}

/* ── 実時間の本隊戦（試作「모의전」）。計算は rtb.js、ここは描く・押すだけ。企画_リアルタイム戦闘.md ──
   画面は draw() のたびに作り直されるので、canvas は毎コマ id で探す。押す・引くは document に1回だけ掛ける。 */
let rt=null,rtPh='dep',rtSel=null,rtSpd=1,rtSc='A',rtForm='line',rtDrag=null,rtRAF=0,rtLast=0,rtRes=null,rtV={s:1,rot:0},rtSpd0=null;
const RTIM={},rtImg=k=>{if(RTB.KIND[k].hum)return null;if(!RTIM[k]){const i=new Image();i.src=`cg/x_troop/${k}.webp`;RTIM[k]=i}return RTIM[k]};
const rtNm=k=>RTB.KIND[k].nm||(C.TROOP[k]||{}).nm||k;
/* 将＝部隊に付けたヒロイン（確 12/17）。試作では 自分＝牢と宿舎のネームド3人、相手＝戦う姿の絵があるネームド。4人目は奥の指揮官 */
const RTBT={doctor:1,generic_s3:1,hina:1,knight:1,koharu:1,lieutenant:1,miko2:1,nana:1,ninja:1,onmyo:1,priest:1,saint:1,sakura:1,sena:1,slayer:1,sling:1};
let rtEvI=0,rtFl=[];const RTFC={},rtFace=id=>{if(!RTFC[id]){const i=new Image();i.src=`cg/${id}/x_portrait.webp`;RTFC[id]=i}return RTFC[id]};
function rtLdrs(){const mine=[...S.dorm,...S.jail].filter(u=>u.t==='b'||u.t==='g').slice(0,3).map(u=>({id:u.id,nm:u.nm})),has={};mine.forEach(x=>has[x.id]=1);
 const foe=GD.heroines.filter(h=>h.tier==='ネームド'&&h.portrait&&!has[h.id]&&RTBT[h.id]).slice(0,4).map(h=>({id:h.id,nm:h.name}));return{mine,foe}}
function rtNew(sc,form){rtSc=sc||rtSc;rtForm=form||rtForm;const D=RTB.DEMO,L=rtLdrs(),own=D.own.map(o=>({...o})),foe=D.foe[rtSc].L.map(o=>({...o}));
 [1,2,0].forEach((si,i)=>{if(L.mine[i]&&own[si])own[si].ldr=L.mine[i]});[0,1,2].forEach((si,i)=>{if(L.foe[i]&&foe[si])foe[si].ldr=L.foe[i]});if(own[6])own[6].hero=1;
 rt=RTB.make({own,foe,terr:D.terr,form:rtForm,feed:2});rtPh='dep';rtSel=null;rtRes=null;rtSpd=1;rtLast=0;rtEvI=0;rtFl=[]}
/* 戦闘中の CG：将が捕まった時（確 12/17「負けたヒロインは部隊の中で輪姦される場面が出る」）。絵は開発待ち＝今は近い場面で代用 */
function rtCaptCut(e){const c=e.cap,by=rt.U.find(u=>u.id===e.by)||{},mine=by.side===0,codes=mine?(by.k==='hrs'?['SEQ_ZS_b0','SEQ_ZS_b']:by.k==='bug'?['SV6b_swarm','SV6c_belly','SV6d_anal']:['SEQ_HH_b05_prone','SEQ_HH_b06_anal','SEQ_HH_b11_fella']):['TM2_vag','TM3_anal','TM4_oral'];
 const real=[1,2,3].map(i=>codeCG(c.id,['GR'+i+'_'+(mine?by.k:'hum')])).filter(Boolean),seq=real.length?real:codes.map(x=>codeCG(c.id,[x])).filter(Boolean);
 cut={seq:seq.length>1?seq:null,img:seq[0]||codeCG(c.id,['KD10'])||codeCG(c.id,['KD8'])||P(c.id),lb:mine?'포획':'포로',t:c.nm,l:[`${rtNm(by.k)} 부대`]}}
function rtEv(){for(;rtEvI<rt.ev.length;rtEvI++){const e=rt.ev[rtEvI];rtFl.push({x:e.x,y:e.y,t:rt.t,txt:(e.k==='capt'?(e.cap.side?'포획 ':'포로 '):'구출 ')+e.cap.nm,good:e.k==='capt'?e.cap.side===1:e.cap.side===0});if(e.k==='capt'){rtCaptCut(e);rtEvI++;rtLast=0;draw();return true}}return false}
function rtResV(){const R=rtRes,row=(u,foe)=>`<div class="rtr ${u.dead?'dead':u.fled?'fled':''}">${rtImg(u.k)?`<img src="cg/x_troop/${u.k}.webp" alt="">`:`<i class="rtg">${RTB.GLY[RTB.KIND[u.k].cls]}</i>`}<b>${rtNm(u.k)}</b><span class="n">${u.n0} → ${u.n}</span><i class="rtbar ${foe?'f':''}"><i style="width:${Math.round(u.n/u.n0*100)}%"></i></i></div>`;
 return `<div class="rtres"><h1 class="${R.win?'win':'lose'}">${R.win?'승리':'패배'}</h1><div class="rtrc"><div>${R.own.map(u=>row(u)).join('')}</div><div>${R.foe.map(u=>row(u,1)).join('')}</div></div>
  ${R.caps.length?`<div class="rtld">${R.caps.map(c=>{const s=c.side?(c.st==='lost'?['포획','ok']:c.st==='resc'?['알몸으로 후퇴','']:['후퇴','']):(c.st==='lost'?['끌려갔다','no']:c.st==='pris'?['포로 · 대장 곁','no']:c.st==='resc'?['구출 · 알몸','ok']:[Math.round(c.hp*100)+'%','']);return `<div class="rtl ${c.side?'f':''} ${s[1]}"><img src="${P(c.id)}" alt=""><b>${c.nm}</b><small>${s[0]}</small><i class="rtpip g${c.stage}"><i></i><i></i><i></i></i></div>`}).join('')}</div>`:''}
  <div class="rtrf"><span class="n">${Math.floor(R.t/60)}:${String(R.t%60).padStart(2,'0')}</span>${R.cap?`<span class="n rtcap">포획 ${R.cap}</span>`:''}<span class="rtgap"></span><button class="btn" data-rt="new">다시</button>${R.win&&SKSHOW?`<button class="btn m" data-rt="sq">지휘관에게</button>`:R.win?'':`<button class="btn" data-go="army">닫기</button>`}</div></div>`}
function rtb3(){if(!rt)rtNew('A');if(spd){rtSpd0=spd;spd=0}const D=RTB.DEMO;setTimeout(rtKick,0);setTimeout(rtSelDraw,0);
 const seg=(L,on,a)=>L.map(([k,n])=>`<button class="${on===k?'on':''}" data-rt="${a}:${k}">${n}</button>`).join('');
 return `<div class="rtb"><div class="rth"><h1>모의전</h1>${SKSHOW?`<div class="rtseg md"><button class="on">부대전</button><button data-rt="sq0">별동대전</button></div>`:''}<div class="rtseg sc">${seg(Object.entries(D.foe).map(([k,v])=>[k,v.nm]),rtSc,'sc')}</div><span class="rtgap"></span>
   ${rtPh==='dep'?`<div class="rtseg">${seg([['line','일자'],['wedge','쐐기'],['wings','양익']],rtForm,'fm')}</div><button class="btn m" data-rt="go">개전</button>`:`<div class="rtseg spd">${seg([[0,'Ⅱ'],[1,'×1'],[2,'×2'],[4,'×4']],rtSpd,'sp')}</div><button class="btn" data-rt="skip">결과로</button>`}
   <button class="btn" data-rt="new">다시</button></div>
  <div class="rtw"><canvas id="rtc"></canvas><div id="rtsel" class="rtsel"></div>${rtPh==='end'&&rtRes?rtResV():''}</div></div>`}
SCR.rtb=rtb3;
function rtSelDraw(){const e=document.getElementById('rtsel');if(!e)return;const u=rt&&rt.U.find(x=>x.id===rtSel);if(!u||!RTB.alive(u)||rtPh==='end'){e.innerHTML='';e.className='rtsel';return}
 const g=c=>`<i class="rtg">${RTB.GLY[c]}</i>`;e.className='rtsel on '+(u.side?'foe':'');
 e.innerHTML=`<b>${rtNm(u.k)}</b><span class="rtcl">${RTB.CLS[u.cls]}</span><span class="rtst ok">${RTB.STRONG[u.cls].map(g).join('')}</span><span class="rtst no">${RTB.WEAK[u.cls].map(g).join('')}</span>${u.side===0?`<button class="${u.hold?'on':''}" data-rt="hold">${u.hold?'사수':'진격'}</button>${rtPh==='run'?`<button class="fd${rt.feed>0?'':' off'}" data-rt="feed">${ic('feed')}<b>${rt.feed}</b></button>`:''}`:''}`}
/* 確 12/17「戦闘中に非常食を食べさせることもできる」：餌にされる絵（monster_feed G1x_<魔物>）を出す。食わせる子＝家畜の檻・牢の子、いなければ使い捨ての誰か */
function rtFeedCut(u,line){const code={gob:'G1x_goblin',orc:'G1x_orc',trl:'G1x_orc',min:'G1x_minotaur'}[u.k]||'G1x_',pool=[...(S.pen||[]),...S.jail].filter(z=>z&&z.id).map(z=>({id:z.id,nm:z.nm})).concat(GD.heroines.filter(h=>h.tier==='フリー').map(h=>({id:h.id,nm:h.name})));
 for(const z of pool){const img=codeCG(z.id,[code])||codeCG(z.id,['G1x_']);if(img){cut={img,lb:'비상식량',t:z.nm,l:[line||`${rtNm(u.k)} 부대 · 사기 +40`]};return true}}return false}
function rtKick(){if(!rtRAF)rtRAF=requestAnimationFrame(rtLoop)}
function rtLoop(ts){rtRAF=0;const c=document.getElementById('rtc');if(!c||cur!=='rtb'||!rt){if(rtSpd0!=null&&cur!=='rtb'){spd=rtSpd0;rtSpd0=null}return}
 const dt=Math.min(.05,(ts-(rtLast||ts))/1000);rtLast=ts;
 if(rtPh==='run'&&!cut){for(let n=rtSpd;n>0&&!rt.over;n--)RTB.step(rt,dt);if(rtEv())return;if(rt.over){rtPh='end';rtRes=RTB.result(rt);rtSel=null;draw();return}
  if(rtSel!=null){const u=rt.U.find(x=>x.id===rtSel);if(!u||!RTB.active(u)){rtSel=null;rtSelDraw()}}}
 rtPaint(c,ts);rtRAF=requestAnimationFrame(rtLoop)}
function rtPaint(c,ts){const box=c.parentElement,cw=box.clientWidth,ah=Math.max(240,window.innerHeight-box.getBoundingClientRect().top-12),L=RTB.W,Hh=RTB.H,rot=cw<620?1:0;
 const s=rot?Math.min(cw/Hh,ah/L):Math.min(cw/L,ah/Hh),w=Math.round((rot?Hh:L)*s),h=Math.round((rot?L:Hh)*s),dpr=Math.min(2,window.devicePixelRatio||1);
 if(c.width!==w*dpr||c.height!==h*dpr){c.width=w*dpr;c.height=h*dpr;c.style.width=w+'px';c.style.height=h+'px'}
 rtV={s,rot};const g=c.getContext('2d'),k=s*dpr,world=()=>rot?g.setTransform(0,-k,k,0,0,L*k):g.setTransform(k,0,0,k,0,0),scr=()=>g.setTransform(dpr,0,0,dpr,0,0),P=(x,y)=>rot?[y*s,(L-x)*s]:[x*s,y*s];
 const U=rt.U,sel=U.find(x=>x.id===rtSel),live=rtPh==='run'&&rtSpd>0;
 /* 地面と地形 */
 world();const gr=g.createLinearGradient(0,0,L,0);gr.addColorStop(0,'#2b2416');gr.addColorStop(.5,'#2c2b1b');gr.addColorStop(1,'#1e252c');g.fillStyle=gr;g.fillRect(0,0,L,Hh);
 for(let i=0;i<170;i++){const x=(i*397.3)%L,y=(i*211.7+i*i*.37)%Hh;g.fillStyle=i%3?'rgba(120,130,70,.10)':'rgba(230,210,150,.06)';g.fillRect(x,y,i%5?3:9,i%4?2:1)}
 const vg=g.createRadialGradient(L/2,Hh/2,Hh*.35,L/2,Hh/2,L*.62);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=vg;g.fillRect(0,0,L,Hh);
 g.strokeStyle='rgba(255,240,200,.035)';g.lineWidth=1;for(let x=100;x<L;x+=100){g.beginPath();g.moveTo(x,0);g.lineTo(x,Hh);g.stroke()}for(let y=100;y<Hh;y+=100){g.beginPath();g.moveTo(0,y);g.lineTo(L,y);g.stroke()}
 rt.terr.forEach((f,fi)=>{if(f.t==='f'){g.fillStyle='rgba(28,52,30,.75)';g.beginPath();g.arc(f.x,f.y,f.r,0,7);g.fill();for(let i=0;i<26;i++){const a=i*2.4+fi,rr=f.r*(.15+.8*((i*37%100)/100));g.fillStyle=i%3?'#2f5a34':'#3d6e40';g.beginPath();g.arc(f.x+Math.cos(a)*rr,f.y+Math.sin(a)*rr,7+(i%4),0,7);g.fill()}}
  else{for(let i=0;i<4;i++){g.fillStyle=`rgba(150,120,70,${.1+i*.05})`;g.beginPath();g.ellipse(f.x,f.y,f.r*(1-i*.22),f.r*(1-i*.22)*.86,0,0,7);g.fill();g.strokeStyle='rgba(220,190,130,.16)';g.stroke()}}});
 if(rtPh==='dep'){g.fillStyle='rgba(216,181,108,.07)';g.fillRect(0,0,340,Hh);g.strokeStyle='rgba(216,181,108,.5)';g.setLineDash([8,7]);g.beginPath();g.moveTo(340,0);g.lineTo(340,Hh);g.stroke();g.setLineDash([])}
 /* 命令の矢印 */
 const arrow=(x1,y1,x2,y2,col)=>{const a=Math.atan2(y2-y1,x2-x1);g.strokeStyle=col;g.fillStyle=col;g.lineWidth=3;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.beginPath();g.moveTo(x2,y2);g.lineTo(x2-13*Math.cos(a-.42),y2-13*Math.sin(a-.42));g.lineTo(x2-13*Math.cos(a+.42),y2-13*Math.sin(a+.42));g.fill()};
 U.forEach(u=>{if(u.side||!RTB.active(u))return;if(u.ord&&u.ord.x!=null)arrow(u.x,u.y,u.ord.x,u.ord.y,'rgba(240,210,140,.45)');else if(u.ord&&u.ord.t!=null){const t=U.find(x=>x.id===u.ord.t);if(t)arrow(u.x,u.y,t.x,t.y,'rgba(240,120,90,.5)')}});
 if(rtDrag&&rtPh==='run'&&rtDrag.mv>14){const u=U.find(x=>x.id===rtDrag.id);if(u)arrow(u.x,u.y,rtDrag.x,rtDrag.y,'rgba(255,230,160,.9)')}
 /* 部隊 */
 U.forEach(u=>{if(!RTB.alive(u))return;const r=RTB.rad(u),own=!u.side,col=own?'#e6c47a':'#8db6ee',d=r*1.15,wd=r*2.05,fight=u.st==='fight'&&live;
  g.save();g.translate(u.x,u.y);g.rotate(u.fa);g.globalAlpha=u.st==='rout'?.45:1;
  if(u.chT>0){g.strokeStyle='rgba(255,240,200,.55)';g.lineWidth=2;for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(-d/2-4,i*wd/3);g.lineTo(-d/2-26,i*wd/3);g.stroke()}}
  g.fillStyle=own?'rgba(200,150,60,.26)':'rgba(70,115,200,.26)';g.strokeStyle=col;g.lineWidth=1.2;g.beginPath();g.rect(-d/2,-wd/2,d,wd);g.fill();g.stroke();
  const per=Math.max(1,u.n0/40),nd=Math.min(40,Math.ceil(u.n/per)),cols=Math.max(2,Math.round(Math.sqrt(nd*d/wd))),rows=Math.ceil(nd/cols),dr=Math.min(2.7,d/cols/2.7);g.fillStyle=own?'#f6dea6':'#d3e3fc';
  for(let i=0;i<nd;i++){const cx=d/2-(Math.floor(i/rows)+.5)*d/cols,cy=-wd/2+(i%rows+.5)*wd/rows;g.beginPath();g.arc(cx+(fight?(Math.random()-.5)*1.6:0),cy+(fight?(Math.random()-.5)*1.6:0),dr,0,7);g.fill()}
  g.strokeStyle=col;g.lineWidth=3;g.beginPath();g.moveTo(d/2,-wd/2);g.lineTo(d/2,wd/2);g.stroke();g.fillStyle=col;g.beginPath();g.moveTo(d/2+9,0);g.lineTo(d/2+2,-5);g.lineTo(d/2+2,5);g.fill();
  g.restore();
  if(fight&&u.inC&&u.tgt!=null){const t=U.find(x=>x.id===u.tgt);if(t){const mx=(u.x*RTB.rad(t)+t.x*r)/(r+RTB.rad(t)),my=(u.y*RTB.rad(t)+t.y*r)/(r+RTB.rad(t));g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=1.4;for(let i=0;i<2;i++){const a=Math.random()*7,l=4+Math.random()*7,ox=(Math.random()-.5)*r,oy=(Math.random()-.5)*r;g.beginPath();g.moveTo(mx+ox,my+oy);g.lineTo(mx+ox+Math.cos(a)*l,my+oy+Math.sin(a)*l);g.stroke()}}}});
 /* 選んだ部隊：金の輪／強い相手に緑・弱い相手に赤 */
 if(sel&&RTB.alive(sel)){g.strokeStyle=sel.side?'#8db6ee':'#f3d58a';g.lineWidth=2.4;g.setLineDash([7,6]);g.lineDashOffset=-(ts||0)/40;g.beginPath();g.arc(sel.x,sel.y,RTB.rad(sel)*1.25+8,0,7);g.stroke();g.setLineDash([]);
  if(!sel.side)U.forEach(e=>{if(!e.side||!RTB.active(e))return;const m=RTB.mult(sel.cls,e.cls);if(m===1)return;g.strokeStyle=m>1?'rgba(110,220,140,.9)':'rgba(235,90,70,.9)';g.lineWidth=2.2;g.beginPath();g.arc(e.x,e.y,RTB.rad(e)*1.25+6,0,7);g.stroke()})}
 /* 射撃 */
 rt.fx.forEach(f=>{const p=Math.min(1,(rt.t-f.t)/.3),q0=Math.max(0,p-.28),lx=a=>f.x1+(f.x2-f.x1)*a,ly=a=>f.y1+(f.y2-f.y1)*a;g.strokeStyle=f.side?'rgba(200,225,255,.9)':'rgba(255,220,140,.9)';g.lineWidth=f.big?2.6:1.3;g.beginPath();g.moveTo(lx(q0),ly(q0));g.lineTo(lx(p),ly(p));g.stroke();if(f.big&&p>=1){g.fillStyle='rgba(255,200,120,.35)';g.beginPath();g.arc(f.x2,f.y2,16,0,7);g.fill()}});
 /* 旗・頭数・士気（画面の向きのまま）。将がいる部隊は将の顔、捕虜を抱えた部隊は横に小さい顔 */
 scr();g.textAlign='center';g.textBaseline='middle';
 const face=(im,x,y,R)=>{if(im&&im.complete&&im.naturalWidth){const w=im.naturalWidth,sw=w*.42;g.drawImage(im,w*.29,im.naturalHeight*.02,sw,sw,x-R,y-R,R*2,R*2);return 1}return 0};
 U.forEach(u=>{if(!RTB.alive(u))return;const[px,py]=P(u.x,u.y),r=RTB.rad(u)*s,own=!u.side,col=own?'#e6c47a':'#8db6ee',rout=u.st==='rout',ld=u.ldr&&u.ldr.st==='ok'?u.ldr:null,R=ld?17:13,by=Math.max(R+5,py-r*1.05-R-2),im=rtImg(u.k);
  g.globalAlpha=rout?.5:1;g.save();g.beginPath();g.arc(px,by,R,0,7);g.closePath();g.fillStyle=own?'#2a1d10':'#14233a';g.fill();g.clip();
  if(ld&&face(rtFace(ld.id),px,by,R)){}else if(im&&im.complete&&im.naturalWidth){const sw=im.naturalWidth*.62;g.drawImage(im,im.naturalWidth*.19,im.naturalHeight*.1,sw,sw,px-R,by-R,R*2,R*2)}else{g.fillStyle=col;g.font='700 13px Pretendard,sans-serif';g.fillText(rout?'✕':RTB.GLY[u.cls],px,by+1)}
  g.restore();g.strokeStyle=rout?'#ddd':col;g.lineWidth=2;g.beginPath();g.arc(px,by,R,0,7);g.stroke();
  if(ld){g.strokeStyle=own?'#fff0c0':'#e4efff';g.lineWidth=1;g.beginPath();g.arc(px,by,R+3,0,7);g.stroke();const gs=RTB.gear(u.n/u.n0);for(let i=0;i<3;i++){g.fillStyle=i<3-gs?(own?'#f5e2ab':'#cfe0fb'):'rgba(0,0,0,.6)';g.save();g.translate(px-9+i*9,by+R+13);g.rotate(Math.PI/4);g.fillRect(-2.6,-2.6,5.2,5.2);g.restore()}}
  if(u.hero){g.fillStyle='#ffd35c';g.font='700 12px Pretendard,sans-serif';g.fillText('★',px-R-7,by-R+2)}
  u.pris.forEach((p,i)=>{const x=px-R-12-i*18,y=by+6;g.save();g.beginPath();g.arc(x,y,9,0,7);g.closePath();g.fillStyle='#200';g.fill();g.clip();face(rtFace(p.id),x,y,9);g.restore();g.strokeStyle='#e2553f';g.lineWidth=2;g.beginPath();g.arc(x,y,9,0,7);g.stroke()});
  if(!rout){g.fillStyle='rgba(0,0,0,.65)';g.fillRect(px-15,by+R+3,30,4);const m=Math.max(0,Math.min(1,u.mor/100));g.fillStyle=m>.6?'#7fd08a':m>.3?'#e6c35c':'#e2553f';g.fillRect(px-15,by+R+3,30*m,4)}
  g.font='700 12px Pretendard,sans-serif';g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.75)';g.strokeText(u.n,px+R+13,by);g.fillStyle=rout?'#ddd':'#fff3d6';g.fillText(u.n,px+R+13,by);g.globalAlpha=1});
 rtFl=rtFl.filter(f=>rt.t-f.t<3);rtFl.forEach(f=>{const[px,py]=P(f.x,f.y),a=(rt.t-f.t)/3;g.globalAlpha=1-a*a;g.font='700 15px Hahmlet,serif';g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.85)';g.strokeText(f.txt,px,py-30-a*26);g.fillStyle=f.good?'#a5ebb7':'#f3a99c';g.fillText(f.txt,px,py-30-a*26);g.globalAlpha=1});
 /* 上の帯：両軍の力の比と時間 */
 const pw=sd=>U.filter(u=>u.side===sd&&RTB.active(u)).reduce((a,u)=>a+RTB.power(u),0),p0=pw(0),p1=pw(1),cw2=rot?Hh*s:L*s,bw=Math.min(300,cw2*.5),bx=(cw2-bw)/2;
 g.fillStyle='rgba(0,0,0,.6)';g.fillRect(bx-2,8,bw+4,12);g.fillStyle='#d8b56c';g.fillRect(bx,10,bw*p0/(p0+p1||1),8);g.fillStyle='#7ea6e0';g.fillRect(bx+bw*p0/(p0+p1||1),10,bw*p1/(p0+p1||1),8);
 if(rtPh!=='dep'){const t=Math.floor(rt.t);g.font='700 13px Pretendard,sans-serif';g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.8)';const tx=`${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;g.strokeText(tx,cw2/2,32);g.fillStyle='#fff3d6';g.fillText(tx,cw2/2,32)}}
/* 押す・引く */
const rtXY=e=>{const c=document.getElementById('rtc'),b=c.getBoundingClientRect(),px=e.clientX-b.left,py=e.clientY-b.top,{s,rot}=rtV;return rot?{x:RTB.W-py/s,y:px/s}:{x:px/s,y:py/s}};
const rtAt=(p,side)=>{let b=null,bd=1e9;for(const u of rt.U){if(!RTB.alive(u)||u.side!==side)continue;const d=Math.hypot(u.x-p.x,u.y-p.y)-RTB.rad(u);if(d<12&&d<bd){bd=d;b=u}}return b};
const rtPlace=(u,x,y)=>{u.x=Math.max(30,Math.min(325,x));u.y=Math.max(30,Math.min(RTB.H-30,y))};
if(typeof document!=='undefined'&&document.addEventListener){
 document.addEventListener('pointerdown',e=>{if(!e.target||e.target.id!=='rtc'||!rt||rtPh==='end')return;e.preventDefault();const p=rtXY(e),u=rtAt(p,0),en=rtAt(p,1),s=rt.U.find(x=>x.id===rtSel&&x.side===0&&RTB.active(x));
  if(u&&RTB.active(u)){rtSel=u.id;rtDrag={id:u.id,x:p.x,y:p.y,x0:p.x,y0:p.y,ox:u.x-p.x,oy:u.y-p.y,mv:0};rtSelDraw();return}
  if(rtPh==='run'&&s){RTB.order(rt,s.id,en&&RTB.active(en)?{t:en.id}:{x:p.x,y:p.y});return}
  if(en){rtSel=en.id;rtSelDraw();return}
  if(rtPh==='dep'&&s){rtPlace(s,p.x,p.y);return}
  rtSel=null;rtSelDraw()});
 document.addEventListener('pointermove',e=>{if(!rtDrag||!rt||!document.getElementById('rtc'))return;const p=rtXY(e);rtDrag.x=p.x;rtDrag.y=p.y;rtDrag.mv=Math.max(rtDrag.mv,Math.hypot(p.x-rtDrag.x0,p.y-rtDrag.y0));if(rtPh==='dep'){const u=rt.U.find(x=>x.id===rtDrag.id);if(u)rtPlace(u,p.x+rtDrag.ox,p.y+rtDrag.oy)}});
 document.addEventListener('pointerup',()=>{if(!rtDrag||!rt)return;const d=rtDrag;rtDrag=null;if(rtPh==='run'&&d.mv>14){const p={x:d.x,y:d.y},en=rtAt(p,1);RTB.order(rt,d.id,en&&RTB.active(en)?{t:en.id}:p)}});
 document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-rt]');if(!b||!rt)return;const[a,v]=b.dataset.rt.split(':');
  if(a==='feed'){const u=rt.U.find(x=>x.id===rtSel);if(u&&RTB.feed(rt,u.id)){rtFl.push({x:u.x,y:u.y,t:rt.t,txt:'먹이',good:true});rtFeedCut(u);rtLast=0;draw()}return}
  if(a==='hold'){const u=rt.U.find(x=>x.id===rtSel);if(u){RTB.order(rt,u.id,{hold:!u.hold});rtSelDraw()}return}
  if(a==='sq'){sqNew(rtRes);cur='sqb';sqPreCut()}else if(a==='sq0'){sqNew();cur='sqb'}else if(a==='sc')rtNew(v);else if(a==='fm'){if(rtPh==='dep')rtNew(rtSc,v)}else if(a==='new')rtNew(rtSc);else if(a==='go'){rtPh='run';rtLast=0}else if(a==='sp')rtSpd=+v;else if(a==='skip'){RTB.run(rt);rtPh='end';rtRes=RTB.result(rt);rtSel=null}
  draw()});
 /* 検査用：?rt=1&rts=B&rtf=wedge&rtgo=1&rtt=20&rtsel=3 */
 if(q.get('rt')||q.get('sq'))setTimeout(()=>{cut=null;dp=null;if(S.pro===1)S.pro=2;cur='rtb';rtNew(q.get('rts')||'A',q.get('rtf')||'line');if(q.get('rtgo')){rtPh='run';const T=+(q.get('rtt')||0);while(rt.t<T&&!rt.over)RTB.step(rt,.05);if(q.get('rtend')){RTB.run(rt);rtPh='end';rtRes=RTB.result(rt)}}if(q.get('rtsel'))rtSel=rt.U[+q.get('rtsel')].id;if(q.get('rtuntil')){const id=q.get('rtuntil');let n=0;while(!rt.over&&rt.t<240){RTB.step(rt,.05);const k=rt.ev.findIndex((e,i)=>i>=n&&e.k==='capt'&&e.cap.id===id);n=rt.ev.length;if(k>=0){rtEvI=k;break}}}if(q.get('rtfeed')){const u=rt.U.find(x=>x.id===rtSel)||rt.U[1];if(RTB.feed(rt,u.id))rtFeedCut(u)}if(q.get('sq')){sqNew(q.get('rtend')?rtRes:null,q.get('sks'));cur='sqb';if(q.get('sqpre'))sqPreCut();else sqTest()}draw()},30)}

/* ── 別働隊戦＝名のある者どうしの戦闘（N対M・片側 最大10）── 12/17 ユーザー「もっとリアルな感じの戦闘」「1対5・5対5・2:5・3:2 もある」「とりあえず10人まで」
   部隊戦と同じ戦場の上で、顔の駒が自分で動いて戦う。両脇に立ち絵の札（体力で BT0→BT3 に替わる）。
   押すのは 駒を引く＝動かす・狙わせる／光った札＝奥義／非常食。赤い範囲＝大技の予告。一騎打ち案・札を並べる案は不採用 */
/* 12/17 ユーザー「中途半端にやるなら やらない方がいい。やるなら最初から SD の3Dモデル、本当のブルアカのように。ゆっくりでいい」＝この盤の見せ方は下ろす。入口を隠すだけ（?sq=1 の検査では開く） */
const SKSHOW=!!q.get('sq');
let sq=null,sqEvI=0,sqRAF=0,sqLast=0,sqEnd=0,sqFz=false,skSc='n',skSel=null,skDrag=null,skV={s:1,rot:0},skFl=[],skCutT=0,skCut0=null;
const SKSC={n:['귀족전',5,1],a:['5:5',5,5],b:['2:5',2,5],c:['3:2',3,2],d:['10:10',10,10]},SKULT={str:'일섬',agi:'난무',mag:'폭렬'},SKTC={str:'#d2513a',agi:'#3fa866',mag:'#4f86dc'};
const SQTYP={sakura:'str',knight:'str',lieutenant:'str',hina:'str',koharu:'str',berserker:'str',rin:'str',nana:'agi',ninja:'agi',slayer:'agi',sling:'agi',sena:'agi',priest:'mag',saint:'mag',onmyo:'mag',miko2:'mag',doctor:'mag',shizuku:'mag'};
const SQTY={str:'힘',agi:'속',mag:'마'},SQBRK=['','장비 파손','옷이 찢어졌다','쓰러졌다'];
function sqPic(f,stage){if(f.mon)return `cg/x_troop/hero_${f.k}.webp`;const id=f.hid,bt=RTBT[id]?`cg/x_battle/${id}.webp`:P(id),real=codeCG(id,['BT'+stage+'_']);if(real)return real;
 return stage>=3?(codeCG(id,['KD8'])||codeCG(id,['KD10'])||bt):stage===2?(codeCG(id,['KD5'])||bt):bt}
const sqFace=f=>f.mon?`cg/x_troop/hero_${f.k}.webp`:P(f.hid);
function sqF(id,nm,o){const u=[...S.dorm,...S.jail].find(x=>x.id===id),i=[...id].reduce((a,ch)=>a+ch.charCodeAt(0),0),st=u&&u.st&&u.st.str!=null?u.st:{str:50+i%37,vit:45+i*7%35,mag:45+i*3%41,agi:45+i*5%39};
 const ty=SQTYP[id]||['str','agi','mag'][i%3];return{id,nm,ty,hp0:Math.round(420+st.vit*8),atk:Math.round(24+Math.max(st.str,st.agi,st.mag)*.55),iv:Math.max(.95,Math.min(1.4,1.55-st.agi/200)),...o}}
function sqNew(R,sc){if(sc&&SKSC[sc])skSc=sc;const by={};GD.heroines.forEach(h=>by[h.id]=h);const L=rtLdrs(),seen={},C2=R&&R.caps;
 const pool=[{id:'sakura'},...L.mine,...Object.keys(RTBT).map(id=>({id})),...GD.heroines.filter(h=>h.portrait)].filter(x=>by[x.id]&&!seen[x.id]&&(seen[x.id]=1)).map(x=>sqF(x.id,by[x.id].name,{}));
 const orc={id:'hero_orc',nm:'오크 영웅',mon:1,k:'orc',ty:'str',hp0:1300,atk:60,iv:1.5};let own,foe;
 if(C2){const pick=s=>C2.filter(c=>c.side===s&&c.st!=='lost'&&c.st!=='pris').map(c=>sqF(c.id,c.nm,{hpf:c.hp,st0:c.stage})),b=L.foe[3]||L.foe[0];
  own=[...pick(0),orc];foe=[{...sqF(b.id,b.nm,{}),boss:1,ty:'str',hp0:3600,atk:70,iv:1.4},...pick(1).filter(f=>f.id!==b.id)]}
 else{const a=SKSC[skSc][1],b=SKSC[skSc][2];if(skSc==='n'){own=[...pool.slice(0,a-1),orc];foe=[{id:'baron',nm:'남작',boss:1,mon:1,k:'min',ty:'str',hp0:8500,atk:85,iv:1.5}]}else{own=pool.slice(0,a);foe=pool.slice(a,a+b)}}
 sq=RTB.skMake(own,foe,{feed:1});sq.pris=C2?C2.filter(c=>c.side===0&&c.st==='pris'):[];sqEvI=0;sqLast=0;sqEnd=0;skSel=null;skDrag=null;skFl=[];skCut0=null;
 if(typeof Image!=='undefined')sq.U.forEach(f=>[0,1,2,3].forEach(s=>{if(!f.mon||!s){const i=new Image();i.src=sqPic(f,s)}}))}
function sqPreCut(){const P2=(sq&&sq.pris)||[];if(!P2.length)return;const seq=[],tt=[];
 P2.forEach(c=>{const real=[1,2,3].map(i=>codeCG(c.id,['GR'+i+'_hum'])).filter(Boolean),L=real.length?real:['TM2_vag','TM3_anal','TM4_oral'].map(x=>codeCG(c.id,[x])).filter(Boolean);(L.length?L:[P(c.id)]).forEach(x=>{seq.push(x);tt.push(c.nm+' · 포로')})});
 cut={seq:seq.length>1?seq:null,img:seq[0],tt,lb:'포로',t:P2.map(c=>c.nm).join(' · '),l:['적 영웅 부대 · 대장 곁','별동대전에서 되찾는다']}}
function sqResV(){const win=sq.over.win===0,row=s=>sq.U.filter(f=>f.side===s).map(f=>`<div class="rtl ${s?'f':''} ${f.down?(s?'ok':'no'):''}"><img src="${sqFace(f)}" alt=""><b>${f.nm}</b><small>${s?(f.down?(f.mon?'격파':'포획'):'도주'):(f.down?(win?'쓰러짐':'끌려갔다'):Math.round(f.hp/f.hp0*100)+'%')}</small></div>`).join('');
 return `<div class="rtres skres"><h1 class="${win?'win':'lose'}">${win?'승리':'패배'}</h1><div class="rtld">${row(0)}</div><div class="rtld">${row(1)}</div>
  <div class="rtrf"><span class="n">${Math.round(sq.t)}초</span><span class="rtgap"></span><button class="btn m" data-sk="new">다시</button><button class="btn" data-go="rtb">부대전</button></div></div>`}
function sqb3(){if(!sq)sqNew();if(spd){rtSpd0=spd;spd=0}setTimeout(sqKick,0);
 const card=u=>{const src=sqPic(u,u.stage);return `<button class="skcd t${u.ty}" id="skk${u.id}" data-sk="c:${u.id}" data-src="${src}"><img class="skim" src="${src}" alt=""><img class="skpf" id="skp${u.id}" src="${sqFace(u)}" alt=""><i class="skty">${SQTY[u.ty]}</i><b class="sknm">${u.nm}</b><i class="skhp"><i></i></i><i class="skg"><i></i></i>${u.side?'':'<em class="skrdy">오의</em>'}</button>`},
  col=s=>{const L=sq.U.filter(u=>u.side===s);return `<div class="skcol ${s?'foe':'own'}${L.length>5?' n6':''}" id="skl${s}">${L.map(card).join('')}${!s&&L.some(u=>u.mon)?`<button class="skfd" id="skfd" data-sk="feed">${ic('feed')}<b></b></button>`:''}</div>`},c0=skCut0;
 return `<div class="sk${sqFz?' fz':''}"><div class="rth"><h1>모의전</h1><div class="rtseg md"><button data-go="rtb">부대전</button><button class="on">별동대전</button></div><div class="rtseg skch">${Object.keys(SKSC).map(k=>`<button class="${k===skSc?'on':''}" data-sk="sc:${k}">${SKSC[k][0]}</button>`).join('')}</div><span class="rtgap"></span><button class="btn" data-sk="new">다시</button></div>
  <div class="skw">${col(0)}<div class="skf"><canvas id="skc"></canvas><div class="skcut${c0?' on '+c0.c:''}" id="skcut"><img${c0?` src="${c0.src}"`:''} alt=""><b>${c0?c0.nm:''}</b><em>${c0?c0.t:''}</em></div>${sq.over&&sqEnd<0?sqResV():''}</div>${col(1)}</div></div>`}
SCR.sqb=sqb3;
function sqKick(){if(!sqRAF)sqRAF=requestAnimationFrame(sqLoop)}
function sqLoop(ts){sqRAF=0;const c=document.getElementById('skc');if(cur!=='sqb'||!sq||!c){if(rtSpd0!=null&&cur!=='sqb'&&cur!=='rtb'){spd=rtSpd0;rtSpd0=null}return}
 const dt=Math.min(.05,(ts-(sqLast||ts))/1000);sqLast=ts;
 if(!sq.over&&!cut&&!sqFz)RTB.skStep(sq,dt);
 if(skSel!=null){const u=sq.U.find(x=>x.id===skSel);if(!u||u.down)skSel=null}
 skFx();skSync();skPaint(c,ts);
 if(sq.over&&sqEnd>=0&&!sqFz){if(!sqEnd)sqEnd=ts+1300;else if(ts>=sqEnd){sqEnd=-1;draw();return}}
 sqRAF=requestAnimationFrame(sqLoop)}
function skSync(){const $=id=>document.getElementById(id);sq.U.forEach(u=>{const c=$('skk'+u.id);if(!c)return;const src=sqPic(u,u.stage),hp=u.hp/u.hp0;if(c.dataset.src!==src){c.dataset.src=src;c.querySelector('.skim').src=src}
  c.className=`skcd t${u.ty}${u.mon?' mon':''}${u.boss?' boss':''} s${u.mon?(hp<.34?2:hp<.67?1:0):u.stage}${u.down?' down':''}${!u.side&&u.g>=100&&!u.down&&!sq.over?' rdy':''}${skSel===u.id?' sel':''}${u.cast?' cast':''}`;
  c.querySelector('.skhp>i').style.width=hp*100+'%';c.querySelector('.skg>i').style.width=u.g+'%'});
 const fd=$('skfd');if(fd){fd.querySelector('b').textContent=sq.feed;fd.classList.toggle('used',!(sq.feed>0)||!sq.U.some(f=>!f.side&&f.mon&&!f.down))}}
function skCutIn(u,stage,t,c){const el=document.getElementById('skcut');if(!el)return;el.querySelector('img').src=sqPic(u,stage);el.querySelector('b').textContent=u.nm;el.querySelector('em').textContent=t;el.className=`skcut ${u.side?'foe':'own'} ${c} on`;clearTimeout(skCutT);skCutT=setTimeout(()=>el.classList.remove('on'),1500)}
function skFx(){for(;sqEvI<sq.ev.length;sqEvI++){const e=sq.ev[sqEvI],u=sq.U.find(x=>x.id===e.f);if(!u)continue;const fl=(txt,good)=>skFl.push({x:u.x,y:u.y,t:sq.t,txt,good});
  if(e.k==='brk'){if(!u.mon)skCutIn(u,e.stage,SQBRK[e.stage],'brk')}
  else if(e.k==='down'){if(u.mon)fl('쓰러졌다');else skCutIn(u,3,'쓰러졌다','end')}
  else if(e.k==='capt'){if(u.mon)fl('격파',1);else skCutIn(u,3,'포획','capt')}
  else if(e.k==='cut')fl('끊었다',1);
  else if(e.k==='ult')fl(u.mon?'포효':SKULT[u.ty],1)}}
function skPaint(c,ts){const box=c.parentElement,rot=window.innerWidth<620?1:0,L=RTB.W,Hh=RTB.H,l0=document.getElementById('skl0'),l1=document.getElementById('skl1'),cw=box.clientWidth,ah=Math.max(220,window.innerHeight-box.getBoundingClientRect().top-12-(rot?l0.offsetHeight+8+66:0));
 const s=rot?Math.min(cw/Hh,ah/L):Math.min(cw/L,ah/Hh),w=Math.round((rot?Hh:L)*s),h=Math.round((rot?L:Hh)*s),dpr=Math.min(2,window.devicePixelRatio||1);
 if(c.width!==w*dpr||c.height!==h*dpr){c.width=w*dpr;c.height=h*dpr;c.style.width=w+'px';c.style.height=h+'px'}
 const ch=rot?'':h+'px';if(l0.style.height!==ch){l0.style.height=ch;l1.style.height=ch}
 skV={s,rot};const g=c.getContext('2d'),k=s*dpr,PI=Math.PI,world=()=>rot?g.setTransform(0,-k,k,0,0,L*k):g.setTransform(k,0,0,k,0,0),scr=()=>g.setTransform(dpr,0,0,dpr,0,0),P=(x,y)=>rot?[y*s,(L-x)*s]:[x*s,y*s],U=sq.U,T=sq.t,ang=a=>rot?a-PI/2:a;
 /* 床と結界 */
 world();const gr=g.createLinearGradient(0,0,L,0);gr.addColorStop(0,'#261d14');gr.addColorStop(.55,'#201a1b');gr.addColorStop(1,'#1a1628');g.fillStyle=gr;g.fillRect(0,0,L,Hh);
 g.strokeStyle='rgba(255,240,200,.04)';g.lineWidth=1;for(let x=50;x<L;x+=50){g.beginPath();g.moveTo(x,0);g.lineTo(x,Hh);g.stroke()}for(let y=50;y<Hh;y+=50){g.beginPath();g.moveTo(0,y);g.lineTo(L,y);g.stroke()}
 const vg=g.createRadialGradient(L/2,Hh/2,Hh*.3,L/2,Hh/2,L*.62);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=vg;g.fillRect(0,0,L,Hh);
 g.strokeStyle='rgba(175,125,255,.55)';g.lineWidth=3;g.setLineDash([14,10]);g.lineDashOffset=-(ts||0)/60;g.strokeRect(5,5,L-10,Hh-10);g.setLineDash([]);
 /* 大技の予告（赤い範囲が内側から満ちる）・落ちた跡 */
 const sh=(kd,t,f)=>{g.beginPath();if(kd==='circ')g.arc(t.x,t.y,t.r*f,0,7);else if(kd==='cone'){g.moveTo(t.x,t.y);g.arc(t.x,t.y,t.r*f,t.a-t.w,t.a+t.w);g.closePath()}else{const ca=Math.cos(t.a),sa=Math.sin(t.a),l=t.len*f,wd=t.w;g.moveTo(t.x+sa*wd,t.y-ca*wd);g.lineTo(t.x+ca*l+sa*wd,t.y+sa*l-ca*wd);g.lineTo(t.x+ca*l-sa*wd,t.y+sa*l+ca*wd);g.lineTo(t.x-sa*wd,t.y+ca*wd);g.closePath()}};
 sq.tele.forEach(t=>{const p=Math.min(1,t.t/t.dur);g.fillStyle='rgba(226,60,45,.2)';g.strokeStyle='rgba(255,95,75,.95)';g.lineWidth=2.5;sh(t.k,t,1);g.fill();g.stroke();g.fillStyle='rgba(245,70,50,.45)';sh(t.k,t,p);g.fill()});
 sq.fx.forEach(f=>{const a=T-f.t;
  if(f.k==='land'){const al=1-a/.35;if(al<=0)return;g.fillStyle=`rgba(255,150,100,${.6*al})`;sh(f.tk,f,1);g.fill()}
  else if(f.k==='boom'){const p=Math.min(1,a/.4);if(p>=1)return;g.beginPath();g.arc(f.x,f.y,f.r*(.3+.7*p),0,7);g.fillStyle=f.side?`rgba(120,170,255,${.3*(1-p)})`:`rgba(255,200,110,${.3*(1-p)})`;g.fill();g.strokeStyle=f.side?`rgba(170,205,255,${1-p})`:`rgba(255,225,150,${1-p})`;g.lineWidth=4;g.stroke()}
  else if(f.k==='bolt'){if(a>.26)return;const p=Math.min(1,a/.2),q0=Math.max(0,p-.45),lx=v=>f.x1+(f.x2-f.x1)*v,ly=v=>f.y1+(f.y2-f.y1)*v;g.strokeStyle=f.side?'rgba(190,220,255,.95)':'rgba(255,225,150,.95)';g.lineWidth=f.big?4:2.2;g.beginPath();g.moveTo(lx(q0),ly(q0));g.lineTo(lx(p),ly(p));g.stroke()}
  else if(f.k==='slash'){if(a>.22)return;const p=a/.22,R=f.big?34:19;g.strokeStyle=f.side?`rgba(195,222,255,${1-p})`:`rgba(255,238,180,${1-p})`;g.lineWidth=f.big?6:3.2;g.beginPath();g.arc(f.x-Math.cos(f.a)*R*.7,f.y-Math.sin(f.a)*R*.7,R,f.a-1.1+p*.5,f.a+1.1-p*.2);g.stroke()}});
 /* 命令の矢印 */
 const arrow=(x1,y1,x2,y2,col)=>{const a=Math.atan2(y2-y1,x2-x1);g.strokeStyle=col;g.fillStyle=col;g.lineWidth=3;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.beginPath();g.moveTo(x2,y2);g.lineTo(x2-13*Math.cos(a-.42),y2-13*Math.sin(a-.42));g.lineTo(x2-13*Math.cos(a+.42),y2-13*Math.sin(a+.42));g.fill()};
 U.forEach(u=>{if(u.side||u.down||!u.ord)return;if(u.ord.x!=null)arrow(u.x,u.y,u.ord.x,u.ord.y,'rgba(240,210,140,.5)');else{const t=U.find(x=>x.id===u.ord.t);if(t&&!t.down)arrow(u.x,u.y,t.x,t.y,'rgba(240,120,90,.45)')}});
 if(skDrag&&skDrag.mv>14){const u=U.find(x=>x.id===skDrag.id);if(u)arrow(u.x,u.y,skDrag.x,skDrag.y,'rgba(255,230,160,.95)')}
 /* 駒（顔・体力の輪・奥義の輪・型の点） */
 scr();g.textAlign='center';g.textBaseline='middle';const sel=U.find(x=>x.id===skSel&&!x.down);
 U.forEach(u=>{const xy=P(u.x,u.y),px=xy[0],py=xy[1],R=Math.max(11,u.r*s*1.1),own=!u.side,col=own?'#e6c47a':'#8db6ee';
  if(u.down){g.globalAlpha=.45;g.fillStyle='#000';g.beginPath();g.arc(px,py,R*.8,0,7);g.fill();const c2=own?'#e2553f':'#7fd08a';g.strokeStyle=c2;g.lineWidth=2;g.stroke();g.fillStyle=c2;g.font=`700 ${Math.round(R)}px Pretendard,sans-serif`;g.fillText('✕',px,py+1);g.globalAlpha=1;return}
  const fa=ang(u.fa);g.fillStyle=col;g.beginPath();g.moveTo(px+Math.cos(fa)*(R+11),py+Math.sin(fa)*(R+11));g.lineTo(px+Math.cos(fa-.45)*(R+3),py+Math.sin(fa-.45)*(R+3));g.lineTo(px+Math.cos(fa+.45)*(R+3),py+Math.sin(fa+.45)*(R+3));g.fill();
  g.save();g.beginPath();g.arc(px,py,R,0,7);g.closePath();g.fillStyle=own?'#2a1d10':'#14233a';g.fill();g.clip();const im=document.getElementById('skp'+u.id);
  if(im&&im.complete&&im.naturalWidth){const iw=im.naturalWidth,ih=im.naturalHeight;if(u.mon){const sw=Math.min(iw,ih)*.62;g.drawImage(im,(iw-sw)/2,ih*.05,sw,sw,px-R,py-R,R*2,R*2)}else{const sw=iw*.42;g.drawImage(im,iw*.29,ih*.02,sw,sw,px-R,py-R,R*2,R*2)}}
  else{g.fillStyle=col;g.font='700 12px Pretendard,sans-serif';g.fillText(SQTY[u.ty],px,py+1)}
  if(u.hitT>0){g.fillStyle='rgba(255,255,255,.55)';g.fillRect(px-R,py-R,R*2,R*2)}g.restore();
  g.strokeStyle=u.cast?'#ff5a46':col;g.lineWidth=u.boss?3:2;g.beginPath();g.arc(px,py,R,0,7);g.stroke();
  const hp=u.hp/u.hp0;g.strokeStyle='rgba(0,0,0,.75)';g.lineWidth=4.5;g.beginPath();g.arc(px,py,R+4,0,7);g.stroke();g.strokeStyle=hp>.66?'#7fd08a':hp>.33?'#e6c35c':'#e2553f';g.lineWidth=3.5;g.beginPath();g.arc(px,py,R+4,-PI/2,-PI/2+PI*2*hp);g.stroke();
  if(u.g>0&&!u.boss){g.strokeStyle=u.g>=100?(Math.sin((ts||0)/110)>0?'#ffffff':'#9fd8ff'):'#5fa8d8';g.lineWidth=2;g.beginPath();g.arc(px,py,R+8,-PI/2,-PI/2+PI*2*u.g/100);g.stroke()}
  g.fillStyle=SKTC[u.ty];g.beginPath();g.arc(px+R*.78,py+R*.78,7,0,7);g.fill();g.fillStyle='#fff';g.font='700 9px Pretendard,sans-serif';g.fillText(SQTY[u.ty],px+R*.78,py+R*.78+.5);
  if(u.stun>0){g.fillStyle='#ffe27a';g.font='700 14px Pretendard,sans-serif';g.fillText('✦',px,py-R-13)}
  if(u.grd>0){g.strokeStyle='rgba(255,230,150,.8)';g.lineWidth=2;g.beginPath();g.arc(px,py,R+12,0,7);g.stroke()}
  if(sel&&sel.id===u.id){g.strokeStyle='#f3d58a';g.lineWidth=2.2;g.setLineDash([6,5]);g.lineDashOffset=-(ts||0)/40;g.beginPath();g.arc(px,py,R+13,0,7);g.stroke();g.setLineDash([])}
  else if(sel&&u.side){const m=RTB.dMult(sel.ty,u.ty);if(m!==1){g.strokeStyle=m>1?'rgba(110,220,140,.9)':'rgba(235,90,70,.9)';g.lineWidth=2;g.beginPath();g.arc(px,py,R+12,0,7);g.stroke()}}});
 /* 数字・ひと言 */
 sq.fx.forEach(f=>{if(f.k!=='num')return;const a=(T-f.t)/.9;if(a>1)return;const xy=P(f.x,f.y),y=xy[1]-18-a*22,tx=(f.eff>0?'▲':'')+f.v;g.globalAlpha=1-a*a;g.font=`700 ${f.big?19:14}px Pretendard,sans-serif`;g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.85)';g.strokeText(tx,xy[0],y);g.fillStyle=f.heal?'#a5ebb7':f.side?(f.eff>0?'#ffe27a':'#ffffff'):'#ff9a8a';g.fillText(tx,xy[0],y);g.globalAlpha=1});
 skFl=skFl.filter(f=>T-f.t<1.6);skFl.forEach(f=>{const xy=P(f.x,f.y),a=(T-f.t)/1.6;g.globalAlpha=1-a*a;g.font='700 16px Hahmlet,serif';g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.85)';g.strokeText(f.txt,xy[0],xy[1]-40-a*20);g.fillStyle=f.good?'#ffe9a8':'#f3a99c';g.fillText(f.txt,xy[0],xy[1]-40-a*20);g.globalAlpha=1});
 const n0=U.filter(u=>!u.side&&!u.down).length,n1=U.filter(u=>u.side&&!u.down).length,t=Math.floor(T),tx=`${n0} : ${n1}`;g.font='700 18px Hahmlet,serif';g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.8)';g.strokeText(tx,w/2,20);g.fillStyle='#fff3d6';g.fillText(tx,w/2,20);
 g.font='600 12px Pretendard,sans-serif';const tm=`${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;g.strokeText(tm,w/2,40);g.fillStyle='#cdbf9f';g.fillText(tm,w/2,40)}
const skXY=e=>{const c=document.getElementById('skc'),b=c.getBoundingClientRect(),px=e.clientX-b.left,py=e.clientY-b.top,s=skV.s;return skV.rot?{x:RTB.W-py/s,y:px/s}:{x:px/s,y:py/s}};
const skAt=(p,side)=>{let b=null,bd=1e9;for(const u of sq.U){if(u.down||u.side!==side)continue;const d=Math.hypot(u.x-p.x,u.y-p.y)-u.r;if(d<14/skV.s&&d<bd){bd=d;b=u}}return b};
function sqTest(){const T=+(q.get('sqt')||0),ev=(q.get('sqev')||'').split(':'),pol=q.get('sqpol');let hit=-1;
 while(!sq.over&&(ev[0]?hit<0:sq.t<T)&&sq.t<300){const n=sq.ev.length;if(pol)RTB.skAI(sq);RTB.skStep(sq,.05);if(ev[0])for(let i=n;i<sq.ev.length;i++){const e=sq.ev[i],u=sq.U.find(x=>x.id===e.f);if(u&&e.k===ev[0]&&(!ev[1]||String(u.side)===ev[1])&&(!ev[2]||u.hid===ev[2])&&!u.mon&&hit<0)hit=i}}
 sqFz=!!q.get('sqfz');if(sq.over&&hit<0)sqEnd=-1;if(q.get('sksel'))skSel=+q.get('sksel');sqEvI=sq.ev.length;
 if(hit>=0){const e=sq.ev[hit],u=sq.U.find(x=>x.id===e.f),st=e.k==='brk'?e.stage:3;skCut0={src:sqPic(u,st),nm:u.nm,t:e.k==='brk'?SQBRK[e.stage]:e.k==='capt'?'포획':'쓰러졌다',c:(u.side?'foe ':'own ')+(e.k==='brk'?'brk':e.k==='capt'?'capt':'end')}}}
if(typeof document!=='undefined'&&document.addEventListener){
 document.addEventListener('pointerdown',e=>{if(!e.target||e.target.id!=='skc'||!sq||sq.over)return;e.preventDefault();const p=skXY(e),u=skAt(p,0),en=skAt(p,1),s=sq.U.find(x=>x.id===skSel&&!x.side&&!x.down);
  if(u){skSel=u.id;skDrag={id:u.id,x:p.x,y:p.y,x0:p.x,y0:p.y,mv:0};return}
  if(s){RTB.skOrder(sq,s.id,en?{t:en.id}:{x:p.x,y:p.y});return}
  skSel=null});
 document.addEventListener('pointermove',e=>{if(!skDrag||!sq||!document.getElementById('skc'))return;const p=skXY(e);skDrag.x=p.x;skDrag.y=p.y;skDrag.mv=Math.max(skDrag.mv,Math.hypot(p.x-skDrag.x0,p.y-skDrag.y0))});
 document.addEventListener('pointerup',()=>{if(!skDrag||!sq)return;const d=skDrag;skDrag=null;if(d.mv>14){const p={x:d.x,y:d.y},en=skAt(p,1);RTB.skOrder(sq,d.id,en?{t:en.id}:p)}});
 document.addEventListener('click',e=>{const t=e.target&&e.target.closest?e.target.closest('[data-sk]'):null;if(!t||!sq||cur!=='sqb')return;const p=t.dataset.sk.split(':'),a=p[0],v=p[1];
  if(a==='c'){const u=sq.U.find(x=>x.id===+v);if(!u||u.down||sq.over)return;if(u.side){const s=sq.U.find(x=>x.id===skSel&&!x.side&&!x.down);if(s)RTB.skOrder(sq,s.id,{t:u.id})}else if(u.g>=100)RTB.skUlt(sq,u.id);else skSel=u.id}
  else if(a==='feed'){if(RTB.skFeed(sq)&&rtFeedCut({k:'orc'},'오크 영웅 · 회복'))draw()}
  else if(a==='sc'){sqNew(null,v);draw()}
  else if(a==='new'){sqNew();draw()}})}

/* ===== v3-k：強制労役（仕事場の板・送り先の三つの枝）と ギルドの連合（地上襲撃の板）=====
   確 12/17：労役は「入れて」（新しい仕事場＝陣地工事・兵站・分娩台の補助）／「あちこち襲撃するほどギルド同士で来る」。
   画面（案）：説明文を置かない。仕事場＝絵の札（働いている子の顔・1日の産出・空き）。送り先は 資源化／貸し出し・販売／強制労役 の三つの枝。
   絵：開発のサクラ労役6枚（LB_*）。他のヒロインの絵が来たら codeCG がその子の絵を先に拾う。新しい3か所は近い背景で仮置き。
   仕事場を足す＝core の DISP か WORKX に1行＋ここの WKS に鍵を1つ。ギルドを足す＝core の GUILDS・REGG に1行＋ここの GCOL に色を1つ。 */
const WKS=['cook','troll','smith','queen','butcher','herd','fort','supply','nurse'];
const WKCODE={cook:'LB_kitchen',troll:'LB_nest',smith:'LB_smelter',queen:'LB_seedbed',butcher:'LB_butchery',herd:'LB_pen',fort:'LB_camp',supply:'LB_supply',nurse:'LB_delivery'};
const WKST={str:'근력',vit:'체력',mag:'마력',agi:'민첩',spi:'정신',dur:'내구'};
let wkSel=null;
const wkSt=hk=>(C.WORK[hk]||C.WORKX[hk]).st,wkWear=hk=>C.WORKX[hk]?C.WORKX[hk].wear:C.DISP[hk][2];
function wkPic(hk,u){const c=WKCODE[hk];if(c)return(u&&codeCG(u.id,[c]))||`cg/sakura/${c}.webp`;
 return hk==='fort'?'cg/x_bg/BG41.webp':hk==='supply'?'cg/x_troop/orc.webp':codeCG('sakura',['SEQ_HH_07_todeliv'])||'cg/x_bg/BG35.webp'}
/* ホームの部屋の札：そこで働いている頭数の点 */
const wkDots=o=>{const m=/^rm::(\d+)/.exec(o.pp||''),R=m&&ROOM3[m[1]],n=R&&C.DISP[R.hk]?C.dispOf(S,R.hk).length:0;return n?`<i class="rwk" title="노역 ${n}">${'<i></i>'.repeat(Math.min(n,6))}</i>`:''};
const wkOut=(u,hk)=>hk==='cook'?'조리 −1일':hk==='butcher'?'복종 +':C.dispOut(S,u,hk);
const wkPips=a=>{const n=Math.max(1,Math.min(4,Math.round(a*2)));return `<i class="wka">${[1,2,3,4].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</i>`};
/* 仕事場が今 出している物（札の右上）。数は core の決まりをそのまま足しただけ */
function wkSum(hk){const L=C.dispOf(S,hk),y=L.reduce((a,d)=>a+C.dispYield(S,d.u,hk),0);
 if(hk==='fort')return `<small>진지</small><i class="wkg"><i style="width:${C.fortOf(S)}%"></i></i><b class="n">${C.fortOf(S)}</b>`;
 if(hk==='supply')return `<small>비상식량</small><b class="n">${C.rationOf(S)} / ${C.rationCap(S)}</b>`;
 if(!L.length)return '';
 if(hk==='nurse')return `<b class="n k">모체 소모 −${Math.round(C.nurseCut(S)*100)}%</b>`;
 if(hk==='troll'||hk==='herd')return `<b class="n k">−${N(y)} G</b>`;
 if(hk==='smith')return `<i class="wkg"><i style="width:${Math.min(100,(S.ore||0)/3)}%"></i></i><b class="n k">광석 +${N(y)}</b>`;
 if(hk==='queen')return `<b class="n k">벌레 +${L.reduce((a,d)=>a+Math.max(1,Math.round(C.dispYield(S,d.u,hk)/2)),0)}</b>`;
 return `<b class="n k">${hk==='cook'?'조리 −1일':'복종 +'}</b>`}
function wkCard(hk,u){const L=C.dispOf(S,hk),cap=C.dispCap(S,hk),full=L.length>=cap,risk=Math.round(C.eatRisk(S,hk)*100),G=hk==='fort'?C.gangOf(S).fort:0,B=C.bulkOf(S).o;
 const faces=L.map(d=>`<button class="wkf" data-recall="${d.u.u}" title="${d.u.nm} — 불러들이기"><img src="${P(d.u.id)}" alt=""><i class="wkd"><i style="width:${Math.max(0,Math.min(100,100*d.u.dur/d.u.durMax))}%"></i></i></button>`).join('')+Array.from({length:Math.max(0,cap-L.length)},()=>'<i class="wkf empty"></i>').join('');
 return `<div class="wk ${full?'full':''} ${wkSel===hk&&!u?'sel':''}"><button class="wkb" ${full?'disabled':`data-wk="${hk}"`}><img src="${wkPic(hk,L[0]&&L[0].u)}" alt="" loading="lazy">
  <span class="wki"><span class="wkt"><b>${C.workAt(hk)}</b><small>${WKST[wkSt(hk)]}</small>${risk?`<em class="wkr n" title="일하다 먹힐 확률">${ic('fang',12)}${risk}%</em>`:''}</span>
  <span class="wko">${wkSum(hk)}</span>${u?`<span class="wky">${wkPips(C.apt(u,hk))}<b class="n">${full?ic('lock',12)+' 가득':wkOut(u,hk)}</b></span>`:''}</span></button>
  <div class="wkfs">${faces}${hk==='fort'?`<span class="wkgang" title="소모품을 마리 수로 넣는다"><button data-gang="-5" ${G?'':'disabled'}>−</button><b class="n"><small>소모품</small>${G}</b><button data-gang="5" ${B?'':'disabled'}>+</button></span>`:''}</div></div>`}
/* 仕事場の板。牢の子を選んで来た時（dp.a）はその子の向き不向きが札に出て、押すと入る。選ばずに来た時は札を押すと牢の候補が下に並ぶ */
V3P.dsp=()=>{const u=jfind(+dp.a)||null,n=(S.disp||[]).length;if(wkSel&&!WKS.includes(wkSel))wkSel=null;
 const cand=!u&&wkSel?[...S.jail,...S.pen].filter(x=>!C.reserved(S).has(x.u)).sort((a,b)=>C.apt(b,wkSel)-C.apt(a,wkSel)||C.value(a)-C.value(b)):[];
 return box3(`<div class="wkR">${xbtn('data-pp=""')}
  <div class="wkh">${u?`<img src="${P(u.id)}" alt=""><h1>${u.nm}</h1>`:`<h1>강제 노역</h1>`}<span class="n"><small>노역</small>${n}</span><span class="n"><small>진지</small>${C.fortOf(S)}</span><span class="n"><small>비상식량</small>${C.rationOf(S)}</span><i class="sp"></i><button class="btn" data-pp="heads">시설장</button></div>
  ${!u&&wkSel?`<h4 class="h4">${C.workAt(wkSel)} <span class="n">${C.dispOf(S,wkSel).length} / ${C.dispCap(S,wkSel)}</span></h4><div class="mcs wkc">${cand.map(x=>`<button class="mc" data-wkput="${wkSel}:${x.u}"><img src="${jimg(x)}" alt="" loading="lazy"><i class="ct ${T(x).cl}"></i>${wkPips(C.apt(x,wkSel))}<span class="cn">${x.nm}</span><span class="cv n">${wkOut(x,wkSel)}</span></button>`).join('')||'<i class="none3">—</i>'}</div>`:''}
  <div class="wks">${WKS.map(hk=>wkCard(hk,u)).join('')}</div></div>`,'wk3')};
function wkPut(hk,uid,quiet){const u=jfind(uid);if(!u)return{ok:0};const out=wkOut(u,hk),risk=Math.round(C.eatRisk(S,hk)*100),r=C.dispatch(S,uid,hk);
 if(r.ok){if(quiet)toast=`${r.nm} → ${C.workAt(hk)}`;else{cut={img:wkPic(hk,u),lb:'강제 노역',t:r.nm,l:[C.workAt(hk)],res:[['날마다',out,'k'],['내구','−'+wkWear(hk),'r'],...(risk?[['먹힘',risk+'%','r']]:[])]};jsel=null;jstep='file';hfile=0;dp=null}}return r}
/* 個人記録の枝：資源化／貸し出し／強制労役（確 12/17 ユーザー「資源化だけでなく強制労役も、貸し出しと違ってただの労役」）。
   枝の正本は台帳 data/routes.js の groups。台帳に work の枝がまだ無い間だけ ここで足す（台帳に入ったら台帳が先） */
const GRP3=()=>ROUTES.groups.some(g=>g.k==='work')?ROUTES.groups:ROUTES.groups.flatMap(g=>g.k==='meat'?[{k:'meat',nm:'자원화'}]:g.k==='lend'?[{k:'lend',nm:'대여'},{k:'work',nm:'강제 노역'}]:[g]);
function workPane(u){return `<div class="dgrid d6 wkd3">${WKS.map(hk=>{const full=C.dispOf(S,hk).length>=C.dispCap(S,hk);return `<button class="dt ${full?'lock':''}" ${full?'disabled':`data-wkput="${hk}:${u.u}"`}><img src="${wkPic(hk,u)}" alt="" loading="lazy">${wkPips(C.apt(u,hk))}<b>${C.workAt(hk)}</b><span class="n">${full?ic('lock',12)+' 가득':wkOut(u,hk)}</span></button>`}).join('')}</div><div class="row3"><button class="btn" data-jdisp="1">일터 보기</button></div>`}

/* ── ギルドの連合（地上襲撃の板）── 輪＝警戒（30で出動）。出動が2つ以上で鎖につながる＝連合。地域の札の薄い輪＝この襲撃で上がる分 */
const GCOL={fang:'#d2553f',gold:'#e0b04a',crow:'#8c7ae0',silver:'#c3d0de',holy:'#f2e9bd',assoc:'#62a4e0'},RGBG={port:'BG30',plant:'BG31',univ:'BG32',night:'BG33',office:'BG34',branch:'BG35'};
const crest=(g,add)=>{const a=C.alertOf(S,g),G=C.GUILDS[g];return `<span class="gcr ${a>=30?'on':''}" style="--gc:${GCOL[g]||'#bbb'};--ga:${a};--gn:${Math.min(100,a+(add||0))}" title="${G.nm} · 경계 ${a}"><i>${G.g}</i></span>`};
V3P.sor=()=>{const away=(S.sortieT||0)>C.now(S),ZT=C.zariT(S),sc=S.rscale==null?null:Math.min(ZT,S.rscale),pl=C.sortiePlan(S,sc==null?undefined:sc),co=C.coalOf(S),
  /* 12/23 規模：今の座までの規模から選ぶ（자동＝一番多くさらえる規模）。1 行＝core の SEAT */
  scl=`<div class="rsc"><small>규모</small>${ZT>0?`<button class="${sc==null?'on':''}" data-rscale="">자동</button>`:''}${C.SEAT.slice(0,ZT+1).map(z=>`<button class="${sc===z.t||(!ZT)?'on':''}" data-rscale="${z.t}"><b>${z.rs}</b><span class="n">${N(C.sortieCap(S,z.t))}</span></button>`).join('')}</div>`,rest=Object.keys(C.GUILDS).filter(g=>!co.on||!co.L.includes(g)).sort((a,b)=>C.alertOf(S,b)-C.alertOf(S,a));
 const g1=g=>`<span class="gc1 ${C.alertOf(S,g)>=30?'on':''}">${crest(g)}<small>${C.GUILDS[g].nm}</small><b class="n">${C.alertOf(S,g)}</b></span>`;
 const top=`<div class="gal">${co.on?`<span class="gco">${co.L.map(g1).join('<i class="gch"></i>')}<em class="n">연합 ×${co.m}</em></span>`:''}${rest.map(g1).join('')}</div>`;
 const cards=Object.entries(C.REGION).map(([k,R])=>{const x=C.sortieQuote(S,k),open=C.regOpen(S,k),f=x.pw/Math.max(1,x.pw+x.foe)*100;
  return `<button class="rg ${away?'off':''} ${x.r>=1?'':'hard'}" ${away?'disabled':`data-sor="${k}"`}><i class="rgi" style="background-image:url(${BGI(RGBG[k])})"></i>
   <span class="rgg">${C.REGG[k].map((g,i)=>crest(g,i?10:20)).join('')}</span>${x.coal>1?`<em class="rgt r n">연합 ×${x.coal}</em>`:open?'':`<em class="rgt n">×2.5</em>`}
   <b class="rgn">${R.nm}</b>${ZT>0&&sc==null?`<em class="rgz">${x.sn}</em>`:''}<span class="rgv"><b class="n ${x.r>=1?'k':'r'}">${N(x.pw)}</b><i class="rgb"><i style="width:${f}%"></i></i><b class="n">${N(x.foe)}</b></span>
   <span class="rgs"><span><small>포획</small><b class="n k">${x.cap0}</b></span><span><small>손실</small><b class="n r">${Math.round(x.loss*100)}%</b></span><span><small>카르마</small><b class="n">+${R.k}</b></span></span></button>`}).join('');
 return box3(`<div class="sorR">${xbtn('data-pp=""')}<div class="wkh"><h1>지상 약탈</h1><span class="n" title="보내는 병력"><small>병력</small>${N(pl.n)} / ${pl.cap}</span>${C.rationOf(S)?`<span class="n k" title="비상식량 — 손실 −25%"><small>비상식량</small>${C.rationOf(S)}</span>`:''}${away?`<span class="n r">${C.left(S,S.sortieT)}</span>`:''}</div>${top}${scl}${typeof aimRow==='function'?aimRow():''}<div class="rgG">${cards}</div></div>`,'sor3')};
function bind3k(on,res){
 on('[data-wk]',b=>{const hk=b.dataset.wk,u=jfind(+dp.a);if(u)res(wkPut(hk,u.u));else{wkSel=wkSel===hk?null:hk;draw()}});
 on('[data-wkput]',b=>{const[hk,id]=b.dataset.wkput.split(':');res(wkPut(hk,+id,!!(dp&&dp.t==='dsp')))});
 on('[data-gang]',b=>res(C.gangSet(S,'fort',+b.dataset.gang)))}

/* ===== v3-l：일일 결산（12/18 クライアントの流れ④）=====
   日が変わったら 1 枚のモーダルで「その日の結果」：収支・入荷・戻り・出来上がり・知らせ。時計は止めない：日替わりに右下の帯（7 秒）だけ出し、押すと窓（企画_全体の流れ §時間「精算の窓は出さず記録に残す」）。
   月末の精算もこの形を広げて使う（企画_クライアントの流れ.md §3-4）。 */
let drep=null;
const drIn=R=>(R.in||[]).length+(R.bulk?(R.bulk.r1||0)+(R.bulk.r2||0)+(R.bulk.r3||0)+(R.bulk.o||0):0);
/* その日の収支の内訳：月の帳簿（S.led）を日替わりごとに写しておき、差を取る */
function dayFlow(){const L=S.led||{m:-1,i:{},o:{}},P=S.ledSnap&&S.ledSnap.m===L.m?S.ledSnap:{i:{},o:{}},d=(a,b)=>Object.entries(a).map(([k,v])=>[k,v-(b[k]||0)]).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1]);
 const r={i:d(L.i,P.i),o:d(L.o,P.o)};S.ledSnap={m:L.m,i:{...L.i},o:{...L.o}};return r}
/* 月末（30 日ごと）は同じ窓に「월 결산」を足す（月の帳簿 C.ledger） */
const drMon=R=>{if(R.day%30)return null;const mE=Math.floor((R.day-1)/30),L=C.ledger(S);return L.now&&L.now.m===mE?L.now:L.prev&&L.prev.m===mE?L.prev:null};
function drepv(){const R=drep,inc=(R.done||[]).length,g=R.gold||0,MO=drMon(R);
 const fl=(n,lb,v,cls)=>`<div class="dr4 ${cls||''}"><small>${lb}</small><b class="n">${v}</b></div>`;
 const faces=L=>L.slice(0,8).map(u=>`<img src="${P(u.id)}" alt="" title="${u.nm}">`).join('')+(L.length>8?`<i class="n">+${L.length-8}</i>`:'');
 return `<div class="mdl m3" data-drepbg="1"><div class="bx3 drep3">${xbtn('data-drep="1"')}
  <div class="drh"><small>${md(R.day)}</small><h1>${MO?'월말 결산':'일일 결산'}</h1></div>
  ${MO?`<div class="drm"><div class="dr4 ${MO.net>=0?'k':'r'}"><small>이번 달 수지</small><b class="n">${MO.net>=0?'+':''}${N(MO.net)} G</b></div><div class="drw"><div><h4 class="h4">수입 ${N(MO.si)}</h4>${MO.i.slice(0,4).map(([k,v])=>`<p><span>${k}</span><b class="n k">+${N(v)}</b></p>`).join('')||'<p class="nn">—</p>'}</div><div><h4 class="h4">지출 ${N(MO.so)}</h4>${MO.o.slice(0,4).map(([k,v])=>`<p><span>${k}</span><b class="n r">−${N(v)}</b></p>`).join('')||'<p class="nn">—</p>'}</div></div></div><h4 class="h4">오늘</h4>`:''}
  <div class="drn">${fl(0,'수지',(g>0?'+':'')+N(g)+' G',g>0?'k':g<0?'r':'')}${fl(0,'숙소 유지비',R.upkeep?'−'+N(R.upkeep)+' G':'0 G',R.upkeep?'r':'')}${fl(0,'입하',N(drIn(R))+'마리','')}${fl(0,'귀환',N((R.back||[]).length)+'마리','')}</div>
  ${R.flow&&(R.flow.i.length||R.flow.o.length)?`<div class="drw"><div><h4 class="h4">수입</h4>${R.flow.i.map(([k,v])=>`<p><span>${k}</span><b class="n k">+${N(v)}</b></p>`).join('')||'<p class="nn">—</p>'}</div><div><h4 class="h4">지출</h4>${R.flow.o.map(([k,v])=>`<p><span>${k}</span><b class="n r">−${N(v)}</b></p>`).join('')||'<p class="nn">—</p>'}</div></div>`:''}
  ${(R.in||[]).length?`<h4 class="h4">입하</h4><div class="drf">${faces(R.in)}</div>`:''}
  ${(R.back||[]).length?`<h4 class="h4">대여 귀환</h4><div class="drf">${faces(R.back)}</div>`:''}
  ${(R.sold||[]).length?`<h4 class="h4">매입 <span class="n k">+${N(R.sold.reduce((a,x)=>a+x.g,0))} G</span></h4><div class="drf">${faces(R.sold.map(x=>x.u))}</div>`:''}
  ${(R.comp||[]).length?`<h4 class="h4">배상 <span class="n k">+${N(R.comp.reduce((a,x)=>a+x.g,0))} G</span></h4><div class="drf">${faces(R.comp.map(x=>x.u))}</div>`:''}
  ${(R.tx||[]).length?`<h4 class="h4">박제 <span class="n k">+${N(R.tx.reduce((a,x)=>a+x.g,0))} G</span></h4><div class="drf">${faces(R.tx.map(x=>({id:x.id,nm:x.nm,t:x.t})))}</div>`:''}
  ${(R.milk||[]).length?`<h4 class="h4">출산</h4><div class="drf">${faces(R.milk)}</div>`:''}
  ${(R.dead||[]).length?`<h4 class="h4 r">소진</h4><div class="drf">${faces(R.dead)}</div>`:''}
  ${inc||(R.notes||[]).length||R.idle?`<h4 class="h4">보고</h4><div class="drl">${(R.done||[]).map(t=>`<p class="k">${t}</p>`).join('')}${(R.notes||[]).map(t=>`<p>${t}</p>`).join('')}${R.idle?`<p class="r">감옥 방치 ${R.idle}마리 — 지능 하락</p>`:''}</div>`:''}
  <div class="row3 drb"><span class="drk">기록에도 남습니다</span><button class="btn m" data-drep="1">확인</button></div></div></div>`}
/* 日替わりの帯：時計は止めない。7 秒で消える。押すと 일일 결산 の窓 */
function drepBan(R){let e=document.getElementById('drban');if(!e){e=document.createElement('button');e.id='drban';document.body.appendChild(e)}
 const g=R.gold||0;const mo=!(R.day%30);e.innerHTML=`<small>${mo?'월말 결산':md(R.day)+' 결산'}</small><b class="${g>0?'k':g<0?'r':''}">${g>0?'+':''}${N(g)} G</b><span>입하 ${drIn(R)} · 귀환 ${(R.back||[]).length}${(R.notes||[]).length?` · 보고 ${R.notes.length}`:''}</span>`;
 e.className='on';e.onclick=()=>{drep=R;cut=null;e.className='';draw()};clearTimeout(e._t);e._t=setTimeout(()=>{e.className=''},mo?14000:7000)}
function bind3l(on,res){if(typeof bind3r==='function')bind3r(on,res);if(typeof bind3q==='function')bind3q(on,res);if(typeof bind3m==='function')bind3m(on,res);if(typeof bind3n==='function')bind3n(on,res);if(typeof bind3o==='function')bind3o(on,res);
 on('[data-drep]',()=>{drep=null;save();draw()});
 on('[data-drepbg]',(b,e)=>{if(e.target===b){drep=null;draw()}});
}

/* ===== v3-m：지상 습격の見せ方（12/18 ユーザー「略奪は SD ではなく別の見せ方を」）=====
   人間側（現代の街）の目＝協会の監視カメラ 4 画面と 상황실 무전、上に 협회 경보。押した後 9 秒ほど流れて結果の場面へ。
   消耗品を盾・囮に使った時（r.used）は CAM-03 に「화살받이」の場面（_bg/SH33＝消耗品を矢よけに使う絵）。
   計算は今の sortie() のまま（結果を先に出し、見せ方だけ時間で並べる）。押し引き（더 깊이／철수）は【案】で次。 */
let raid=null;
const RCAM={port:['BG30','BG36'],plant:['BG31','BG37'],univ:['BG32','BG36'],night:['BG33','BG37'],office:['BG34','BG36'],branch:['BG35','BG37']};
function raidStart(rk,r,res){const R=C.REGION[rk]||{};raid={rk,r,res,t0:Date.now(),T:9.5,nm:r.nm||R.nm||'',g:R.g||'협회'};clearTimeout(raidStart._t);raidStart._t=setTimeout(raidEnd,raid.T*1000);draw()}
function raidEnd(){if(!raid)return;const x=raid;raid=null;x.res();draw()}
function raidv(){const x=raid,r=x.r,el=(Date.now()-x.t0)/1000,D=t=>`animation-delay:${(t-el).toFixed(2)}s`,cams=RCAM[x.rk]||RCAM.port;
 const tm=n=>{const m=(S.hm||0)+n;return `${md(S.day)} ${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`};
 const got=r.got||[],faces=(got.length?got.map(u=>P(u.id)):(POOL3.o||[]).slice(0,6).map(h=>P(h.id))).slice(0,6),nCap=(r.bulk||0)+got.length;
 const cam=(i,img,lb,extra)=>`<div class="cam c${i}"><img src="${BGI(img)}" alt=""><i class="scan"></i><span class="cl">CAM-0${i+1} · ${lb}</span><span class="rec">● REC</span><span class="ts">${tm(i*3)}</span>${extra||''}</div>`;
 const caps=faces.map((f,i)=>`<img class="capf rv" src="${f}" alt="" style="${D(4.2+i*.55)}"><b class="stamp rv" style="${D(4.35+i*.55)}">포획</b>`).join('');
 const L=[[0,'상황실',`${x.nm} 일대 감시 카메라 정상`],[1,'상황실',`CAM-01 이상 신호 — 하수구 쪽 움직임`],[2.2,'무전',`${x.g} 순찰조, 마물과 교전 중 · 지원 요청`],[3,'상황실','CAM-02 신호 끊김'],...(r.used?[[3.3,'무전','놈들이 붙잡은 사람을 앞세웠다 — 사수조, 그대로 쏴'],[3.5,'CAM-03',`앞세운 소모품 ${r.used}마리 쓰러짐`]]:[]),[3.6,'무전',`아군 피해 ${N(r.lost||0)} · 교전 지속 불가`],[4.4,'무전','민간인·헌터 끌려가는 중 — 추적 불가'],...faces.slice(0,3).map((f,i)=>[4.8+i*.6,'CAM-04',`포획 ${i+1}`]),[7,'상황실','토벌대 출동 — 도착까지 20분'],[8.2,'무전','놈들 철수한다 — 하수구로 빠졌다']];
 const feed=L.map(([t,w,s])=>`<p class="rv" style="${D(t)}"><small>${tm(Math.round(t*2))}</small><span><b>${w}</b> ${s}</span></p>`).join('');
 return `<div class="raid3"><div class="rdh"><div><small>${r.sn||'약탈'}</small><h1>${x.nm}</h1></div>
  <div class="rdal"><small>협회 경보</small><div class="bar"><i style="${D(0)}"></i></div></div>
  <div class="rdn"><span><small>포획</small><b class="n">${N(nCap)}</b></span><span><small>병력</small><b class="n r">−${N(r.lost||0)}</b></span></div>
  <button class="btn" data-raidskip="1">스킵 ▶▶</button></div>
  <div class="rdb"><div class="cams">${cam(0,cams[0],'외곽')}${cam(1,cams[1],'대로',`<div class="lost rv" style="${D(3)}">NO SIGNAL</div>`)}${r.used?`<div class="cam c2"><img src="${BGI('PL_jail')}" alt=""><img class="capf rv" src="${BGI('SH33')}" alt="" style="object-position:50% 42%;${D(3.2)}"><i class="scan"></i><span class="cl">CAM-03 · 하수구 입구</span><span class="rec">● REC</span><b class="stamp sh rv" style="${D(3.5)}">화살받이 ${r.used}</b></div>`:cam(2,'PL_jail','하수구')}<div class="cam c3"><img src="${BGI(cams[0])}" alt=""><i class="scan"></i><span class="cl">CAM-04 · 뒷골목</span><span class="rec">● REC</span>${caps}</div></div>
  <div class="feed"><h4>상황실 무전</h4>${feed}</div></div></div>`}
function bind3m(on,res){on('[data-raidskip]',()=>{clearTimeout(raidStart._t);raidEnd()})}

/* ===== v3-n：전쟁 탭 = 1 별동대 → 2 본대 → 3 출격（12/18）=====
   企画_リアルタイム戦闘 §7「道ごとの判定・自動の戦闘 → 本隊戦（SD 部隊戦）／カード戦 → 別働隊戦」に合わせ、
   2 段目を「格子に置く（道ごとの判定）」から「本隊：部隊ごとに 지휘 히로인 を付ける」に替えた。
   지휘 히로인＝별동대の子（部隊戦で部隊を率い、体力をそのまま別働隊戦へ持ち込む・部隊が全滅すると捕虜）。
   출격＝sd/troop.html（部隊戦）→ 勝てば sd/index.html（別働隊戦 10 対 10）。本編の勝ち負けへの反映はまだ（모의전）。 */
const detOf=()=>{const D=C.deckOf(S);return['f','b','r'].flatMap(k=>D[k]).map(id=>S.dorm.find(u=>u.u===id)).filter(Boolean)};
const ldrOf=()=>{const L=S.ldr=S.ldr||{},det=detOf();for(const k in L)if(!det.find(u=>u.u===L[k])||!(S.troops[k]>0))delete L[k];return L};
function sortieUrl(){const ks=Object.keys(C.TROOP).filter(k=>S.troops[k]>0),L=ldrOf(),det=detOf(),cr=C.carryOf(S);
 const ld=ks.map(k=>{const u=L[k]&&S.dorm.find(x=>x.u===L[k]);return u?`${u.id}~${encodeURIComponent(u.nm)}`:''}).join('|');
 return `sd/troop.html?army=${ks.map(k=>k+':'+S.troops[k]).join(',')}&ld=${ld}&food=${Object.values(cr).filter(Boolean).length}&det=${det.map(u=>u.id).join(',')}&dnm=${encodeURIComponent(det.map(u=>u.nm).join(','))}&ret=1`}
function corps3(){const ks=Object.keys(C.TROOP).filter(k=>S.troops[k]>0),L=ldrOf(),det=detOf(),cr=C.carryOf(S),nf=Object.values(cr).filter(Boolean).length;
 const free=det.filter(u=>!Object.values(L).includes(u.u));
 const row=k=>{const u=L[k]&&S.dorm.find(x=>x.u===L[k]);return `<div class="cp3"><div class="cpt">${trImg(k)}<span class="tnm">${C.TROOP[k].nm}</span><b class="tq n">${N(S.troops[k])}</b></div>
  <button class="cpl ${u?'on':''}" data-pp="ldr:${k}">${u?`<img src="${P(u.id)}" alt=""><span><small>지휘</small><b>${u.nm}</b></span>`:`${ic('plus',18)}<span><small>지휘</small><b>${free.length?'지정':'없음'}</b></span>`}</button></div>`};
 return `<div class="dm3 cps3">${steps()}<div class="dmh"><h1>본대</h1><span class="n">부대 ${ks.length}</span><span class="n">병력 ${N(ks.reduce((a,k)=>a+S.troops[k],0))}</span><span class="n">지휘 ${Object.keys(L).length} / ${Math.min(ks.length,det.length)}</span><i class="sp"></i><button class="b3i" data-pp="carry">비상식량 ${nf} / 3</button><button class="b3i on" data-go="war">출격 ${ic('next',12)}</button></div>
  ${det.length?'':`<div class="emp3"><b>별동대가 비어 있음</b><button class="btn m" data-go="deck">별동대 편성</button></div>`}
  <div class="cpl3">${ks.map(row).join('')||`<div class="emp3"><b>부대 없음</b><button class="btn m" data-pop="buy">충원</button></div>`}</div></div>`}
SCR.corps=corps3;
V3P.ldr=()=>{const k=dp.s,L=ldrOf(),det=detOf(),cur0=L[k];
 return box3(`${xbtn('data-pp=""')}<div class="wkh"><h1>${C.TROOP[k].nm} · 지휘</h1><span class="n">별동대 ${det.length}</span></div>
  <div class="pkg">${det.map(u=>{const on=L[k]===u.u,busy=!on&&Object.entries(L).find(([kk,v])=>v===u.u);const f=C.fighter(u,'');
   return `<button class="pkc ${on?'on':''}" data-ldset="${k}:${u.u}"><img src="${P(u.id)}" alt=""><b>${u.nm}</b><span class="n">${ic('heart',11)}${f.max} ${ic('war',11)}${f.atk}</span>${busy?`<small>${C.TROOP[busy[0]].nm}</small>`:''}</button>`}).join('')||'<i class="none3">—</i>'}</div>
  ${cur0?`<div class="row3" style="margin-top:12px"><button class="btn" data-ldset="${k}:0">지휘 해제</button></div>`:''}`,'pick3')};
function bind3n(on,res){
 on('[data-ldset]',b=>{const[k,v]=b.dataset.ldset.split(':'),L=ldrOf();for(const kk in L)if(L[kk]===+v)delete L[kk];if(+v)L[k]=+v;else delete L[k];dp=null;save();draw()});
 on('[data-sortie3]',()=>warGo());
}
PLBG.corps='BG39';if(typeof SUB!=='undefined')SUB.corps='deck';

/* ===== v3-o：章の戦いを本編につなぐ（12/18 企画_全体の骨組み §7）=====
   家の上の帯＝次の敵・あと何日・こちら対敵（우세/호각/열세）。押すと 3 출격（準備の点検）。
   準備の点検＝敵の軍の顔ぶれ＋こちらの 4 つ（본대 병력・지휘・비상식량・별동대）。期日前は 모의전、습격・침공 때만 출격。
   출격＝sd/troop.html（부대전）→ 이기면 sd/index.html（별동대전）→ 결과를 sessionStorage で持ち帰り C.warApply。負けても終わらない。 */
const BANDC={우세:'k',호각:'y',열세:'r'};
function vsBar(o,f){const t=o+f||1;return `<div class="vs3"><i class="o" style="width:${Math.round(o/t*100)}%"></i><i class="f"></i></div>`}
function prep3(){const O=C.warOdds(S),f=O.f,o=O.o,real=C.warReal(S),w=C.warInfo(S);
 const st=S.pending?'습격 — 방어전':S.stage===1?'침공 가능':`D-${S.raidD}`;
 const row=(ic0,lb,v,cap,note,act)=>`<div class="pr3"><span class="pri">${ic(ic0,16)}</span><span class="prl"><b>${lb}</b><small>${note}</small></span><b class="n prv">${v}${cap!=null?`<small> / ${cap}</small>`:''}</b>${act}</div>`;
 return `<div class="wr3 pre" style="background-image:url(${BGI(S.pending?'BG40':'BG39')})"><div class="asv"></div>${steps()}
 <div class="pk3"><div class="pkh"><small>${w.def?'방어전':'침공'} · ${st}</small><h1>${f.nm}</h1><span class="bd3 ${BANDC[O.band]}">${O.band}</span>${typeof ovChip3==='function'?ovChip3():''}</div>
  <div class="pkv"><span><small>본대</small><b class="n">${N(o.pw)}</b></span>${vsBar(o.pw,f.pw)}<span class="r"><small>적 군세</small><b class="n">${N(f.pw)}</b></span><span class="bd3 ${BANDC[O.bandT]}">${O.bandT}</span></div>
  <div class="pkv"><span><small>별동대</small><b class="n">${o.dw}</b></span>${vsBar(o.dw,f.dw)}<span class="r"><small>${f.nm.split(' ').pop()} + 장수 ${f.gen}</small><b class="n">${f.dw}</b></span><span class="bd3 ${BANDC[O.bandD]}">${O.bandD}</span></div>
  <div class="pkf"><small>적 군세</small>${f.L.map(x=>`<span class="fo3">${trImg(x.k)}<b>${C.TROOP[x.k].nm}</b><em class="n">${N(x.n)}</em></span>`).join('')}</div>
  <div class="prs">${row('army','본대 병력',N(o.n),null,(W=>W.n>0?`우세까지 ${C.TROOP[W.k].nm} ${N(W.n)} · ${N(W.g)} G`:'우세')(C.warNeed(S)),`<button class="b3i" data-pop="buy">충원</button>`)}
   ${row('crown','지휘',o.nl,o.nm,'부대당 +8%',`<button class="b3i" data-go="corps">본대</button>`)}
   ${row('feed','비상식량',o.nf,3,'1개당 +3% · 전투 중 회복',`<button class="b3i" data-pp="carry">지정</button>`)}
   ${row('heart','별동대',o.nd+1,10,'부대전 승리 후 별동대전',`<button class="b3i" data-go="deck">편성</button>`)}</div>
  ${typeof rewRow3==='function'?rewRow3():''}
  <div class="row3">${S.pending?`<button class="btn" data-wyield="1">물러나기<small class="n r">${C.carryOf(S).bait?'미끼 −1마리':'감옥 −'+Math.min(S.jail.length,3+S.title*2)+'마리'} · 습격 D-10</small></button>`:''}${typeof autoBtn3==='function'?autoBtn3():''}<button class="btn m" data-sortie3="1">${real?'출격':'모의전'}</button></div></div></div>`}
/* 出撃 URL：본편の数（兵の質 tq・指揮・비상식량）と章の敵（貴族の軍・敵将の名・強さ）を渡す */
function warUrl(){const f=C.warFoe(S),det=detOf(),fx=f.fx,pw=det.map(u=>C.heroPw(u));
 return sortieUrl().replace(/army=([^&]*)/,(m,a)=>'army='+a.split(',').map(s=>s+':'+(Math.round(C.tqOf(S,s.split(':')[0])*100)/100)).join(','))
  +`&foe=${f.L.map(x=>x.k+':'+x.n).join(',')}&bnm=${encodeURIComponent(f.nm)}&fx=${fx}&gen=${f.gen}&mep=${C.wardenPw(S)}&pw=${pw.join(',')}${C.warReal(S)?'&real=1':''}`}
function warGo(){if(C.warReal(S)){const L=ldrOf();try{sessionStorage.setItem('majo_war',JSON.stringify({day:S.day,title:S.title,stage:S.stage,det:detOf().map(u=>({u:u.u,id:u.id})),ldr:L}));['majo_war_tr','majo_war_det'].forEach(k=>sessionStorage.removeItem(k))}catch(e){}}
 save();location.href=warUrl()}
/* 持ち帰った結果を本編へ */
let wrep=null;
(function(){if(!q.get('wres'))return;let M=null,T=null,D=null;try{M=JSON.parse(sessionStorage.getItem('majo_war')||'null');T=JSON.parse(sessionStorage.getItem('majo_war_tr')||'null');D=JSON.parse(sessionStorage.getItem('majo_war_det')||'null')}catch(e){}
 try{['majo_war','majo_war_tr','majo_war_det'].forEach(k=>sessionStorage.removeItem(k));history.replaceState(null,'',location.pathname)}catch(e){}
 if(M&&M.tut){if(M.tut===2)tut2Done(T);else tutDone(T);save();return}
 if(!M||!T||M.day!==S.day||M.title!==S.title||M.stage!==S.stage||!C.warReal(S))return;
 const ko=new Set(),w=!!(T.w&&D&&D.w),resc=new Set((D&&D.pris||[]).filter(p=>p.st==='resc').map(p=>p.id));
 (T.caps||[]).forEach(c=>{const uid=M.ldr&&M.ldr[c.k];if(uid==null)return;if(c.st==='lost'||(c.st==='pris'&&!resc.has(c.id)))ko.add(uid)});
 if(D){const left=M.det.filter(x=>!ko.has(x.u));(D.own||[]).forEach(o=>{const i=left.findIndex(x=>x.id===o.id);if(i<0)return;const x=left.splice(i,1)[0];if(o.down)ko.add(x.u)})}
 const R=C.warDone(S,{w,loss:T.loss||{},fed:T.fed||0,ko:[...ko]},0);/* 12/23：전공・보상 を付ける入口 */if(R.ok){wrep=R;cur='war';dp={t:'wres'};save()}})();
/* 運命の文と絵（12/18 ユーザー「끌려가서 먹혔다 등等」「옆에 CG 보기」）。絵：먹힘＝FB4_eaten／식료고＝FB1_hook／돌려짐＝GR */
const FATE={back:['끌려가 마물들에게 돌려지고, 팔다리를 뜯어먹힌 채 몸통만 버려졌다',['SK_trunkX0_cut','SK_trunkX1_stuff','GR3_orc','GR2_orc','GR1_orc','GR1_gob','GR1_trl','FB3_bite','FB3']],ransom:['끌려가 식료고에 매달렸다',['FB1_hook','FB1_pole','FB2_gag']],
 eaten:['끌려가서 먹혔다',['FB4_eaten','FB3_bite','FB3']],dead:['그 자리에서 산 채로 먹혔다',['FB4_eaten','FB3_bite','FB3']],downEaten:['쓰러진 채 끌려가서 먹혔다',['FB4_eaten','FB3_bite','FB3']],down:['쓰러졌다 · 데려왔다',[]]};
const fateCG=f=>{const L=(FATE[f.k]||[,[]])[1];return L.length?codeCG(f.id,L):null};
V3P.wres=()=>{const R=wrep;if(!R)return '';const lost=R.loss.reduce((a,x)=>a+x[1],0),fn=new Set((R.fate||[]).map(f=>f.nm+' — '));
 return box3(`<div class="wrs3 ${R.win?'win':'lose'}"><div class="wrh"><small>${R.def?'방어전':'침공'}</small><h1>${R.win?'승리':'패배'}</h1><b>${R.foe}</b></div>${typeof rewBlock3==='function'?rewBlock3(R):''}
  <div class="wrt">${R.loss.map(([k,d])=>`<span>${trImg(k)}<b>${C.TROOP[k].nm}</b><em class="n">−${N(d)}</em></span>`).join('')||'<i class="none3">병력 손실 없음</i>'}</div>
  ${R.eaten.length?`<div class="wrr"><small>비상식량</small><p>${R.eaten.join(' · ')}</p></div>`:''}
  ${(R.fate||[]).length?`<div class="wf3">${R.fate.map((f,i)=>{const cg=fateCG(f);return `<div class="wfr ${f.k}"><img src="${P(f.id)}" alt=""><span class="wft"><b>${f.nm}</b><small>${FATE[f.k][0]}${f.k==='ransom'?` · 이레 안에 몸값 ${N(f.g||0)} G`:''}</small>${f.chg.length?`<i class="wfc">${f.chg.map(x=>`<em class="${/−|상실/.test(x)?'r':''}">${x}</em>`).join('')}</i>`:''}</span>${cg?`<button class="b3i" data-wcg="${i}">CG 보기</button>`:''}</div>`}).join('')}</div>`:''}
  ${(R.inj||[]).length?`<div class="wf3 inj3"><small class="injh">부상</small>${R.inj.map(x=>`<div class="wfr"><img src="${P(x.id)}" alt=""><span class="wft"><b>${x.nm}</b><small>${x.b} · ${x.g}</small><i class="wfc"><em class="${x.fit<100?'r':''}">전투력 ×${(x.fit/100).toFixed(2)}</em></i></span><button class="b3i" data-pp="clinic:${x.u}">의무실</button></div>`).join('')}</div>`:''}
  ${R.up?`<div class="wup3"><small>승급</small><h2>${R.up.nm}</h2><div class="wupl"><span><small>보물고</small><b class="n k">+${N(R.up.treas)} G</b></span><span><small>직할령 수입</small><b class="n k">매달 +${N(R.up.dom)} G</b></span><span><small>약탈 부대</small><b class="n">+${R.up.tcap}</b></span>${R.up.reg.length?`<span><small>새 약탈지</small><b>${R.up.reg.join(' · ')}</b></span>`:''}</div>${R.up.next?`<p class="wupn">다음 — ${R.up.next}</p>`:''}</div>`:''}
  <div class="wrl">${R.lines.filter(t=>!t.startsWith('부상 — ')&&![...fn].some(p=>t.startsWith(p))&&!(R.up&&(t.startsWith('작위:')||t.includes('보물고')||t.startsWith('약탈지가')))).map(t=>`<p>${t}</p>`).join('')}</div>
  <div class="row3"><span class="n d">병력 −${N(lost)}</span><i class="sp"></i><button class="btn m" data-wrok="1">확인</button></div></div>`,'wrb3','data-keep="1"')};
SUB.war='deck';
function bind3o(on){on('[data-wcg]',b=>{const f=wrep&&wrep.fate&&wrep.fate[+b.dataset.wcg];const img=f&&fateCG(f);if(!img)return;cut={img,lb:wrep.foe,t:f.nm,l:[FATE[f.k][0],...f.chg.map(x=>x)].slice(0,3)};draw()});on('[data-wyield]',()=>{const R=C.warYield(S);if(R.ok){wrep=R;dp={t:'wres'};save();draw()}});on('[data-wrok]',()=>{wrep=null;dp=null;cur=S.stage===1||S.pending?'war':'hub';draw()})}

/* 家の右の列のいちばん上＝この章の目標（骨組み §4「家の画面のいちばん上＝この章の目標」）。押すと 3 출격 */
/* 12/18 骨組み §4「③でした事は全部この棒を動かす」：棒が動いたら その場で ±% を出す（2.5 秒） */
let gPrev=null,gDel=null;
function goalDelta(O){const r={pw:O.f.pw?O.o.pw/O.f.pw:0,dw:O.f.dw?O.o.dw/O.f.dw:0,t:S.title,day:S.day},now=performance.now();
 if(gPrev&&gPrev.t===r.t){const a=Math.round((r.pw-gPrev.pw)*100),b=Math.round((r.dw-gPrev.dw)*100);if(a||b)gDel={pw:a,dw:b,at:now}}gPrev=r;
 const age=gDel?now-gDel.at:1e9;if(age>2500)return{pw:'',dw:''};
 const em=v=>v?`<em class="gdl ${v>0?'k':'r'}" style="animation-delay:-${Math.round(age)}ms">${v>0?'+':''}${v}%</em>`:'';return{pw:em(gDel.pw),dw:em(gDel.dw)}}
function goal3(){if(S.title>=5)return '';const O=C.warOdds(S),f=O.f,real=C.warReal(S),GD3=goalDelta(O),TP=C.warTips(S).slice(0,3);
 return `<div class="gl3w"><button class="gl3 ${real?'now':''}" data-go="war"><span class="glh"><small>${CFG.titles[S.title]} → ${CFG.titles[S.title+1]}</small><b>${f.nm}</b><em class="n">${S.pending?'습격 중':S.stage===1?'침공 가능':'D-'+S.raidD}</em></span><span class="glp ${S.pending||S.stage===1||S.raidD<=10?'w':''}">${S.pending?'맞서거나 물러나기 — 전쟁 탭':S.stage===1?'침공 준비 — 준비되면 출격':S.raidD>10?'준비기 — 키우기 · 벌기':'전쟁 준비 — 지휘관 · 비상식량 · 별동대'}</span>
  <span class="glr"><small>본대</small>${vsBar(O.o.pw,f.pw)}<i class="bd3 ${BANDC[O.bandT]}">${O.bandT}</i>${GD3.pw}</span><span class="glr"><small>별동대</small>${vsBar(O.o.dw,f.dw)}<i class="bd3 ${BANDC[O.bandD]}">${O.bandD}</i>${GD3.dw}</span>${TP.length&&O.band!=='우세'?'':(W=>W.n>0?`<small class="gln">우세까지 ${C.TROOP[W.k].nm} ${N(W.n)} · ${N(W.g)} G</small>`:'')(C.warNeed(S))}</button>${TP.length&&O.band!=='우세'?`<div class="gtp3"><small>전력 보강</small>${TP.map(t=>`<button class="gtp ${t.lack?'lack':''}" data-go="${t.go}"><i class="${t.side}">${t.side==='t'?'본대':'별동대'}</i><span>${t.nm}</span>${t.nb?`<b class="${BANDC[t.nb]||''}">→ ${t.nb}</b>`:''}</button>`).join('')}</div>`:''}</div>`}

/* ── 臓器の健康（12/18 企画_臓器_健康.md）：体の図・臓器の表・의무실・보관고 ──
   色＝状態（90 우량／75 표준／60 한계／それ未満 불가）。灰色の × ＝摘出済み。「?」＝신체검사 前（§9-5）。hl＝依頼の臓器 */
const ogCl=v=>v==null?'ogx':v>=90?'og3':v>=75?'og2':v>=60?'og1':'og0';
const ogSn=(u,doc)=>k=>!!doc||C.ogSeen(S,u,k);
/* 12/18 ユーザー「인체 해부 그림으로 하지 그냥 간단하게」：丸 → 臓器の形（正面の解剖図・viewBox 200×430）。左右の臓器は [見て左, 見て右] */
const OGSH={
 brn:['M100,12C86,12 78,22 79,34C80,46 90,52 100,52C110,52 120,46 121,34C122,22 114,12 100,12Z'],
 eye:['M84,58C87,55 93,55 96,58C93,61 87,61 84,58Z','M104,58C107,55 113,55 116,58C113,61 107,61 104,58Z'],
 thr:['M96,74L104,74L104,114L96,114Z'],
 lng:['M95,114C80,108 68,118 66,140C64,165 66,184 70,196C80,201 92,197 96,189Z','M105,114C120,108 132,118 134,140C136,165 134,184 130,196C120,200 112,198 108,192C114,182 114,170 106,164Z'],
 hrt:['M104,152C97,143 86,149 89,161C91,170 100,178 108,186C116,177 123,169 121,159C119,148 109,146 104,152Z'],
 liv:['M64,196C72,189 100,191 118,198C112,210 96,219 80,223C69,223 63,214 64,196Z'],
 pan:['M90,228C100,223 116,229 128,233C121,239 104,239 92,237Z'],
 stm:['M113,199C126,193 139,200 137,214C135,229 124,237 112,235C105,233 104,226 110,224C118,222 122,214 116,208Z'],
 int:['M78,252C76,240 124,240 122,252C127,263 127,282 117,289C104,295 92,295 82,289C72,281 72,263 78,252Z'],
 kid:['M74,230C65,232 65,252 74,254C80,254 81,247 78,242C81,238 81,230 74,230Z','M126,230C135,232 135,252 126,254C120,254 119,247 122,242C119,238 119,230 126,230Z'],
 ute:['M92,296C92,289 108,289 108,296C108,306 104,313 100,319C96,313 92,306 92,296Z'],
 vag:['M97,319L103,319L103,334L97,334Z'],
 ana:['M100,338A4,4 0 1 1 99.9,338Z'],
 brs:['M69,176A8,8 0 1 1 68.9,176Z','M131,176A8,8 0 1 1 130.9,176Z'],
 bm:['M78,286C74,282 76,277 80,279L84,279C88,277 90,282 86,286L85,354C89,358 87,363 83,361L79,361C75,363 73,358 77,354Z','M114,286C110,282 112,277 116,279L120,279C124,277 126,282 122,286L123,354C127,358 125,363 121,361L117,361C113,363 111,358 115,354Z']};
/* 12/18 ユーザー「여자몸으로 좀 이쁘게」：女の正面（長い髪・くびれ・腰・長い脚）。臓器は体に合わせて縮めて置く（OGTF） */
const OGTF={brn:'matrix(.44 0 0 .44 56 14.7)',eye:'matrix(.9 0 0 .9 10 -10.2)',bm:'matrix(1.13 0 0 1.15 -13 -84.3)',_:'matrix(.64 0 0 .7 36 14.4)'};
const OGDECO={brn:'M100,14L100,50M86,26C90,30 90,36 86,40M114,26C110,30 110,36 114,40',_:'M98,82H102M98,90H102M98,98H102M98,106H102M80,262C88,256 96,268 104,260C112,252 118,266 120,272M80,278C90,272 98,284 108,276C114,272 118,280 118,284M92,296C86,290 81,292 79,297M108,296C114,290 119,292 121,297'};
const OGBODY='M105,56C105,62 105,66 106,70C112,75 122,77 129,81C135,84 138,90 138,99C141,125 144,150 145,168C147,190 151,208 153,224C156,232 158,242 155,250C152,254 148,250 147,242C146,234 145,229 144,226C141,206 139,188 137,170C135,150 133,128 127,110C130,118 132,128 131,138C130,146 127,152 125,156C125,166 124,174 124,182C124,196 140,214 142,236C143,256 139,284 134,304C130,322 127,336 127,348C127,360 131,376 129,394C127,412 118,428 116,440C118,447 114,452 108,452C105,452 104,447 105,440C104,422 103,402 104,386C105,372 104,360 103,348C102,330 103,304 102,284C101,272 100.5,264 100,260C99.5,264 99,272 98,284C97,304 98,330 97,348C96,360 95,372 96,386C97,402 96,422 95,440C96,447 95,452 92,452C86,452 82,447 84,440C82,428 73,412 71,394C69,376 73,360 73,348C73,336 70,322 66,304C61,284 57,256 58,236C60,214 76,196 76,182C76,174 75,166 75,156C73,152 70,146 69,138C68,128 70,118 73,110C67,128 65,150 63,170C61,188 59,206 56,226C55,229 54,234 53,242C52,250 48,254 45,250C42,242 44,232 47,224C49,208 53,190 55,168C56,150 59,125 62,99C62,90 65,84 71,81C78,77 88,75 94,70C95,66 95,62 95,56Z',OGHEAD='M100,12C112,12 119,22 119,34C119,46 112,56 100,59C88,56 81,46 81,34C81,22 88,12 100,12Z',OGBANG='M100,11C88,10 79,18 79,34C79,44 81,52 83,60C84,46 84,32 88,22C91,16 96,13 100,12C104,13 109,16 112,22C116,32 116,46 117,60C119,52 121,44 121,34C121,18 112,10 100,11Z';
const OGHAIR='M100,9C124,9 132,28 130,52C129,80 134,110 140,146C131,152 121,150 114,142C116,110 114,84 112,62C108,64 104,66 100,66C96,66 92,64 88,62C86,84 84,110 86,142C79,150 69,152 60,146C66,110 71,80 70,52C68,28 76,9 100,9Z',OGLOCK='M117,30C122,46 121,66 125,88C121,86 117,80 116,72C115,58 115,44 117,30ZM83,30C78,46 79,66 75,88C79,86 83,80 84,72C85,58 85,44 83,30Z',OGLINE='M104,76C112,80 121,80 128,83M96,76C88,80 79,80 72,83',OGBUST='M127,136C123,151 110,154 104,146M73,136C77,151 90,154 96,146',OGFACE='M97,52Q100,54 103,52';
function ogBody(u,hl,sn){sn=sn||(()=>true);const O=C.ogOf(u),sk=sn('skn')?C.ogVal(u,'skn'):-1,skc=`${sk<0?'ogq':ogCl(sk)} ${hl==='skn'?'hl':''}`;
 const grp=k=>{const D=C.ORGANS[k];if(!D)return'';const see=sn(k);return OGSH[k].map((d,i)=>{const s=(O[k]||[])[i]===undefined?(O[k]||[])[0]:(O[k]||[])[i],v=s?Math.round(s.h):null;
  return `<path class="ogp ${see?ogCl(v):'ogq'} ${hl===k?'hl':''}" d="${d}" vector-effect="non-scaling-stroke"><title>${D.nm}${D.n?(i?' 오른쪽':' 왼쪽'):''} ${!see?'? (신체검사)':v==null?'적출':v}</title></path>`}).join('')};
 const body=Object.keys(OGSH).filter(k=>!['brn','eye','bm'].includes(k)).map(grp).join('');
 return `<svg class="ogb an" viewBox="0 0 200 460"><defs><linearGradient id="ogskg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d4a41"/><stop offset="1" stop-color="#30251f"/></linearGradient></defs><path class="oghr" d="${OGHAIR}"/><path class="ogsk ${skc}" d="${OGBODY}"/><path class="ogsk ${skc}" d="${OGHEAD}"/><path class="ogbr" d="${OGLINE}"/><g transform="${OGTF.bm}">${grp('bm')}</g><g transform="${OGTF._}">${body}<path class="ogdc" d="${OGDECO._}" vector-effect="non-scaling-stroke"/></g><g transform="${OGTF.eye}">${grp('eye')}</g><path class="ogbr" d="${OGFACE}"/><path class="ogbu" d="${OGBUST}"/><path class="oghr fr" d="${OGBANG}"/><g transform="${OGTF.brn}">${grp('brn')}<path class="ogdc" d="${OGDECO.brn}" vector-effect="non-scaling-stroke"/></g></svg>`}
function ogList(u,hl,mini,sn){sn=sn||(()=>true);const L=C.ogSheet(u);
 const row=r=>{if(!sn(r.k))return `<div class="ogr ogq ${hl===r.k?'hl':''}"><b>${r.nm}</b><span class="ogsd"><i class="ogbar ogq"><em>신체검사</em></i></span><span class="n">?</span>${mini?'':'<small class="ogg"></small><small class="ogc"></small>'}</div>`;
  const sd=r.side.map((s,i)=>s?`<i class="ogbar ${ogCl(s.h)}" title="${r.side.length>1?(i?'오른쪽':'왼쪽'):''} ${s.h} / 상한 ${s.m}"><i style="width:${s.h}%"></i><s style="left:${s.m}%"></s></i>`:`<i class="ogbar ogx" title="적출"><em>적출</em></i>`).join('');
  const gr=r.tx&&r.v!=null?(v=>v>=90?'우량':v>=75?'표준':v>=60?'한계':'불가')(Math.max(...r.side.filter(Boolean).map(s=>s.h))):'';
  return `<div class="ogr ${hl===r.k?'hl':''} ${r.tx?'tx':''}"><b>${r.nm}</b><span class="ogsd">${sd}</span><span class="n ${ogCl(r.v)}">${r.v==null?'—':r.v}</span>${mini?'':`<small class="ogg">${gr}</small><small class="ogc">${r.top.map(([n,v])=>`${n} −${Math.round(v)}`).join(' · ')}</small>`}</div>`};
 const tx=L.filter(r=>r.tx),st=L.filter(r=>!r.tx);
 return `<div class="ogl ${mini?'mini':''}"><h4 class="h4">이식 장기</h4>${tx.map(row).join('')}<h4 class="h4">몸 상태</h4>${st.map(row).join('')}</div>`}
function ogTags(u){C.ogOf(u);const f=C.ogFail(u);return `<div class="ogt"><span class="abo">${C.aboOf(u)}형</span>${typeof u.int==='number'&&C.mindStage?(()=>{const m=C.mindStage(u),r=C.mindRate(S,u);return `<span class="mnd m${m.i}" title="${r.why.join(' · ')}">${m.nm}${r.d>0?` · −${r.d}/일`:''}${r.cap<100?' · 회복 한도':''}</span>`})():''}${u.ogBrd?`<span class="r">번식 개체 · 출산 ${u.ogBirth||'?'}회</span>`:u.ogBirth?`<span class="r">출산 ${u.ogBirth}회</span>`:''}${u.ogKid1?'<span class="r">신장 1개 (빚)</span>':''}${u.ogBg?`<span>${u.ogBg}</span>`:''}${u.ogSterile?'<span class="r">불임</span>':''}${u.lac?`<span class="${u.mkOn?'k':''}">젖 ${C.milkYield(S,u)}L/일${u.mkOn?` · ${C.milkQ(S,u).nm} +${C.milkG(S,u)}G · 건강 −${C.milkWear(S,u)}%/일`:` · ${Math.max(0,7-(S.day-u.lac.last))}일 뒤 마름`}</span>`:''}${u.sick?`<span class="r b">감염 · ${C.SICK[u.sick.k].nm} ${S.day-u.sick.d+1}일째</span>`:''}${u.ogInj&&u.ogInj.d>=S.day-3?`<span class="r">부상 · ${u.ogInj.b}</span>`:''}${(u.ogRej||[]).some(r=>r.until>=S.day)?'<span>이식 · 거부반응 관찰</span>':''}${f?`<span class="r b">장기 부전 · ${f}</span>`:''}</div>`}
function ogPanel(u,hl,mini,doc){const sn=ogSn(u,doc);return `<div class="ogw ${mini?'mini':''}">${ogBody(u,hl,sn)}<div class="ogwr">${ogTags(u)}${ogList(u,hl,mini,sn)}</div></div>`}
/* 몸 タブの下：적출 → 보관고（依頼の形ごと・死ぬ物は赤）と의무실 */
function ogActs(u){const rows=Object.entries(C.HARV).map(([hk,H])=>{const sl=C.ogSlot(u,hk),ok=sl.ok&&!(H.min&&sl.h<H.min)&&sl.h>=60,kill=!!(H.kill||(H.side&&sl.last&&C.ORGANS[H.og].vit));return `<button class="ogh ${kill?'kill':''}" data-ogtake="${u.u}:${hk}" ${ok?'':'disabled'}>${H.nm}${kill?'<em>죽음</em>':''}</button>`}).join('');
 const sq=!S.dorm.includes(u)&&C.ogStripQuote(S,u.u);
 return `<div class="ogact"><span>적출 → 보관고</span>${rows}${sq?`<button class="ogh kill strip" data-ogstrip="${u.u}">해체<em>장기 ${sq.keep} · 지육 ${sq.kg}kg</em></button>${sq.tx.ok?`<button class="ogh kill strip" data-ogstrip="${u.u}" data-tx="1">해체 · 박제<em>+${N(sq.tx.g)} G · ${sq.tx.days}일 · −${sq.tx.cost}</em></button>`:''}`:''}${S.dorm.includes(u)?'':u.lac?`<button class="ogh ${u.mkOn?'mkon':''}" data-mk="${u.u}:${u.mkOn?0:1}">${u.mkOn?'착유기 풀기':'착유기 걸기'}<em>${C.milkList(S).length}/${C.milkCap(S)}</em></button>`:`<button class="ogh" data-mkdrug="${u.u}">착유약<em>−${C.MILKDRUG} G</em></button>`}${S.jail.includes(u)?`<button class="ogh ${u.jcOn?'mkon':''}" data-jc="${u.u}:${u.jcOn?0:1}">${u.jcOn?'채취기 풀기':'채취기 걸기'}<em>${C.jcList(S).length}/${C.jcCap(S)}</em></button>`:''}<i class="sp"></i><button class="b3i on" data-pp="clinic:${u.u}">${ic('heart',14)}의무실</button></div>`}
function ogBodyTab(u){return `<div class="f3p">${ogPanel(u)}${ogActs(u)}</div>`}
/* 감옥の札：見えている中で一番悪い臓器（75 未満）・부전・번식 */
function ogBadge(u){C.ogOf(u);const f=C.ogFail(u);if(u.sick)return `<em class="cog r">${C.SICK[u.sick.k].nm}</em>`;if(u.mkOn)return `<em class="cog b">착유</em>`;if(u.jcOn)return `<em class="cog b">채취</em>`;if(f&&C.ogSeen(S,u,'hrt'))return `<em class="cog r">${f} 부전</em>`;let w=null;for(const k in C.ORGANS){if(!C.ogSeen(S,u,k))continue;const v=C.ogVal(u,k);if(v!=null&&(!w||v<w[1]))w=[k,v]}const brd=u.ogBrd?'<em class="cog b">번식</em>':'';return w&&w[1]<75?`<em class="cog ${w[1]<60?'r':''}">${C.ORGANS[w[0]].nm.split(' ')[0]} ${w[1]}</em>`+brd:brd}
/* ── 의무실（§9-2・9-3）：患者を選ぶ → 치료／보관고の臓器を이식 ── */
let clu=null;
const ogLeft=ms=>ms>=1440?Math.floor(ms/1440)+'일':Math.max(1,Math.round(ms/60))+'시간';
V3P.clinic=()=>{const pts=[...S.dorm,...S.jail,...S.pen];if(dp.s)clu=+dp.s;let u=pts.find(x=>x.u===clu)||pts[0];if(!u)return'';clu=u.u;
 const bank=C.ogBankOf(S),cost=C.ogCureCost(u),nw=C.now(S);
 const pc=pts.slice(0,14).map(x=>`<button class="mc lbc ${x.u===u.u?'sel':''}" data-clp="${x.u}"><img src="${S.dorm.includes(x)?P(x.id):jimg(x)}" alt="" loading="lazy"><i class="ct ${T(x).cl}"></i><span class="cn">${S.dorm.includes(x)?'<i class="dmk">숙소</i>':''}${x.nm}<i class="abk">${C.aboOf(x)}</i></span>${C.ogCureCost(x)>0?`<span class="cv n r">−${C.ogCureCost(x)}</span>`:''}</button>`).join('');
 const bk=bank.map(o=>{const H=C.HARV[o.hk]||{nm:o.og},q=C.ogGraftQuote(S,u.u,o.i),gr=o.h>=90?'우량':o.h>=75?'표준':o.h>=60?'한계':'불가';
  return `<div class="bki"><img src="${P(o.id)}" alt=""><span class="bkn"><b>${H.nm}</b><small>${o.from} · ${o.abo}형</small></span><span class="bkv"><b class="n ${o.h>=75?'k':'r'}">${gr} ${o.h}</b><small>${ogLeft(o.exp-nw)} 남음</small></span><button class="btn m" data-ograft="${u.u}:${o.i}" ${q&&q.ok?'':'disabled'}>${q&&q.ok?`이식 −${N(q.g)} G`:(q?q.why:'—')}</button>${(sq=>`<button class="btn" data-ogsell="${o.i}" ${sq&&sq.ok?'':'disabled'}>${sq&&sq.ok?`팔기 +${N(sq.g)}`:'팔기'}</button>`)(C.ogSellQuote(S,o.i))}</div>`}).join('');
 return box3(`<div class="r3L"><img src="${NPCI('N05_doctor')}" alt=""><div class="r3n"><small>헌터 협회 · 매수된 의사</small><b>의무실</b><div class="r3c"><span>보관고</span><b class="n">${bank.length}</b></div></div></div>
  <div class="r3R">${xbtn('data-pp=""')}
   <div class="mnh"><h1>${u.nm}</h1><span class="n">${C.aboOf(u)}형</span><i class="sp"></i>${(n=>n?`<button class="btn r" data-pp="body">시체 ${n}</button>`:'')(C.corpseOf(S).length)}<button class="btn" data-pp="ogpr">시세표</button><button class="btn" data-pp="org">장기 의뢰</button></div>
   <div class="mcs mnl">${pc}</div>
   ${ogPanel(u,'',1,1)}
   <div class="row3 mng"><span class="lbq"><b class="n ${cost?'r':'k'}">${cost?'−'+N(cost)+' G':'—'}</b><small>치료 · 상한까지</small></span><i class="sp"></i><button class="btn m" data-ogcure="${u.u}" ${cost&&S.gold>=cost?'':'disabled'}>치료</button></div>
   <h4 class="h4">보관고 <span class="n">${bank.length}</span><small>보존 한계 지나면 폐기</small></h4>
   <div class="bks">${bk||'<i class="none3">비어 있음 — 아이 파일 「몸」에서 적출</i>'}</div>
  </div>`,'room3 moon3 org3 clin3')};
/* 12/18 장기 시세표（등급별・今の相場込み）。売りすぎると落ちる → 列の右に相場 */
const OGTN=['소모품','일반','중급','고급','네임드','초월'],OGTK=['o','r1','r2','r3','b','g'];
V3P.ogpr=()=>{const T=C.ogPriceTable(S),q=C.orgOf&&C.orgOf(S),qc=q?OGTK.indexOf(q.need):-1;
 const rows=T.map(r=>`<tr class="${q&&q.org===r.hk?'on':''}"><th>${r.nm}${r.kill?'<em>죽음</em>':''}<small>${r.cv==='mana'?'마력':r.cv==='surf'?'겉':''}</small></th>${r.row.map((v,i)=>`<td class="n ${i===qc?'on':''}">${N(v)}</td>`).join('')}<td class="n mk ${r.mx<.95?'r':''}">${r.mx<.95?'▼ '+Math.round((1-r.mx)*100)+'%':'—'}</td></tr>`).join('');
 return box3(`<div class="r3L"><img src="${NPCI('N05_doctor')}" alt=""><div class="r3n"><small>헌터 협회 · 매수된 의사</small><b>장기 시세</b><div class="r3c"><span>관계</span><b class="n">${S.rel||0}</b></div></div></div>
  <div class="r3R">${xbtn('data-pp=""')}<div class="mnh"><h1>시세표</h1><span class="n">표준 · G</span><i class="sp"></i><button class="btn" data-pp="clinic">의무실</button>${(n=>n?`<button class="btn r" data-pp="body">시체 ${n}</button>`:'')(C.corpseOf(S).length)}<button class="btn" data-pp="org">장기 의뢰</button></div>
   <table class="ogpt"><thead><tr><th></th>${OGTN.map((n,i)=>`<th class="${i===qc?'on':''}">${n}</th>`).join('')}<th>시세</th></tr></thead><tbody>${rows}</tbody></table>
   <div class="ogpl"><span>우량 <b class="n k">×1.2</b></span><span>한계 <b class="n r">×0.6</b></span><span>낮은 등급 대체 <b class="n r">×0.6</b></span><span>암시장 <b class="n r">×0.7</b></span><span>O형 <b class="n k">×1.1</b></span><span>같은 장기 연달아 팔면 <b class="n r">▼</b> · 날마다 회복</span><span>젖 값 <b class="n ${C.milkX(S)<.95?'r':'k'}">×${C.milkX(S).toFixed(2)}</b></span><span>비료밭 수확 <b class="n ${C.fertX(S)<.95?'r':'k'}">×${C.fertX(S).toFixed(2)}</b></span></div>
  </div>`,'room3 moon3 org3 ogpr3')};
/* ── 12/21 시체 보관소：ただ死んだ子。時間の限りだけ臓器が取れ、腐れば비료だけ ── */
const ogHrs=h=>h<1?Math.max(1,Math.round(h*60))+'분':h<24?Math.round(h)+'시간':Math.floor(h/24)+'일 '+Math.round(h%24)+'시간';
let cbsel=null;
V3P.body=()=>{const L=C.corpseOf(S);if(dp.s)cbsel=+dp.s;let c=L.find(x=>x.i===cbsel)||L[0];
 if(!c)return box3(`<div class="r3L"><img src="${NPCI('N05_doctor')}" alt=""><div class="r3n"><small>헌터 협회 · 매수된 의사</small><b>시체 보관소</b></div></div><div class="r3R">${xbtn('data-pp=""')}<div class="mnh"><h1>비어 있음</h1></div><i class="none3">죽은 아이가 여기로 온다</i></div>`,'room3 moon3 org3 clin3');
 cbsel=c.i;const Q=C.corpseQuote(S,c.i),keep=Q.plan.filter(x=>x.gr>0),gone=Q.plan.filter(x=>!x.gr);
 const strip=L.slice(0,14).map(x=>`<button class="mc lbc ${x.i===c.i?'sel':''}" data-cbsel="${x.i}"><img src="${P(x.u.id)}" alt="" loading="lazy"><i class="ct ${T(x.u).cl}"></i><span class="cn">${x.u.nm}<i class="abk">${C.aboOf(x.u)}</i></span><span class="cv n ${x.hrs>=24?'r':''}">${ogHrs(x.hrs)}</span></button>`).join('');
 return box3(`<div class="r3L">${(g=>`<img class="${g?'':'dead'}" src="${g||P(c.u.id)}" alt="">`)(anyCG(c.u.id,['execution','strangle']))}<div class="r3n"><small>${c.cause} · 죽은 지 ${ogHrs(c.hrs)}</small><b>${c.u.nm}</b><div class="r3c"><span>시체</span><b class="n">${L.length} / 12</b></div></div></div>
  <div class="r3R">${xbtn('data-pp=""')}
   <div class="mnh"><h1>시체 보관소</h1><span class="n">${T(c.u).nm} · ${C.aboOf(c.u)}형</span><span class="n ${Q.tx.full?'r':''}">작업대 ${Q.tx.n} / ${Q.tx.cap}${(j=>j?` · D-${Math.max(0,j.done-S.day)}`:'')(C.txOf(S)[0])}</span><i class="sp"></i><button class="btn" data-pp="clinic">의무실</button><button class="btn" data-pp="ogpr">시세표</button></div>
   <div class="mcs mnl">${strip}</div>
   <div class="bdw"><div class="bdg"><h4 class="h4">아직 쓸 수 있다</h4>${keep.length?`<div class="bdt">${keep.map(x=>`<em class="ok">${x.nm} ${x.h}</em>`).join('')}</div>`:'<i class="none3">없다</i>'}
     <h4 class="h4">늦었다</h4><div class="bdt">${gone.map(x=>`<em>${x.nm}<small>${x.lim?ogHrs(x.lim)+' 안':'즉시'}</small></em>`).join('')||'—'}</div></div>
    ${ogPanel(c.u,'',1,1)}</div>
   <div class="bdr">
    <div class="bdc"><b>적출 → 보관고</b><small>${Q.keepIn}개 · 암시장 약 ${N(Q.estIn)} G</small><button class="btn m" data-bdtake="${c.i}" ${Q.keepIn?'':'disabled'}>적출</button></div>
    ${(X=>`<div class="bdc bdx"><b>가죽${X.h?` <i class="n ${X.gr>=2?'k':'r'}">${X.grn} ${X.h}</i>`:''}</b><small>${X.h?`박제 ${X.days}일 · 제작비 −${X.cost} G${X.scar<1?' · 흉 ×'+X.scar:''}${X.fresh<1?' · 신선 ×'+X.fresh:''}${X.dem<1?' · 수요 ×'+X.dem:''}`:'없음'}</small><span class="bdb"><button class="btn m" data-bdtx="${c.i}" ${X.ok?'':'disabled'}>${X.full&&X.h?'작업대 가득':'박제 +'+N(X.g)+' G'}</button><button class="btn" data-bdskin="${c.i}" ${Q.skin?'':'disabled'}>피부 ${Q.skin?'약 '+N(Q.skin.g)+' G':'—'}</button></span></div>`)(Q.tx)}
    <div class="bdc"><b>도축장</b><small>${Q.meat?`지육 ${Q.kg}kg${Q.mx.cuts?` · 적출 흔적 ×${Q.mx.x}`:''} · 신선도 ${Q.rot}%`:'너무 오래됐다'}</small><button class="btn m" data-bdmeat="${c.i}" ${Q.meat?'':'disabled'}>+${N(Q.meat)} G</button></div>
    <div class="bdc"><b>폐기 · 비료밭</b><small>마력 +${Q.fert} · 밭 ${S.fert||0}/300${C.fertX(S)<.95?` · 수확값 ▼${Math.round((1-C.fertX(S))*100)}%`:''}</small><button class="btn" data-bdfert="${c.i}">비료화</button></div>
   </div>
  </div>`,'room3 moon3 org3 clin3 body3')};
function bind3bd(on){
 on('[data-cbsel]',b=>{cbsel=+b.dataset.cbsel;dp={t:'body',s:'',a:''};draw()});
 /* 12/22 가죽：박제（작업대 へ・体は残る）／피부（보관고 へ）。적출 は 内臓だけ（가죽 は残す） */
 on('[data-bdtx]',b=>{const i=+b.dataset.bdtx,c=C.corpseOf(S).find(x=>x.i===i),r=C.corpseStuff(S,i);if(!r.ok){toast=r.msg||'';draw();return}
  cut={img:c?(codeCG(c.u.id,TXCG)||P(c.u.id)):'',lb:'가죽 → 작업대',t:r.nm,l:[],res:[['박제','+'+N(r.g)+' G','k'],['제작비','−'+N(r.cost)+' G','r'],['가죽',r.grn,''],['완성','D-'+r.days,'']]};if(typeof save==='function')save();draw()});
 on('[data-bdskin]',b=>{const i=+b.dataset.bdskin,r=C.corpseTake(S,i,{only:'skn'});toast=r.ok?`${r.nm} — 피부 → 보관고 · 약 ${N(r.est)} G`:(r.msg||'');if(typeof save==='function')save();draw()});
 on('[data-bdtake]',b=>{const i=+b.dataset.bdtake,c=C.corpseOf(S).find(x=>x.i===i),r=C.corpseTake(S,i,{skin:0});if(!r.ok){toast=r.msg||'';draw();return}
  cut={img:c?(anyCG(c.u.id,['organ','butcher','disposal'])||P(c.u.id)):'',lb:'시체 적출 — 보관고',t:r.nm,l:[],res:[['장기',r.its.length+'개','k'],['암시장 시세','약 '+N(r.est)+' G',''],['','남은 몸은 도축장이나 비료밭으로','']]};if(typeof save==='function')save();draw()});
 on('[data-bdmeat]',b=>{const i=+b.dataset.bdmeat,c=C.corpseOf(S).find(x=>x.i===i),r=C.corpseMeat(S,i);if(!r.ok){toast=r.msg||'';draw();return}
  cut={img:c?(anyCG(c.u.id,['butcher','disposal'])||P(c.u.id)):'',lb:'시체 → 도축장',t:r.nm,l:[],res:[['지육',r.kg+'kg','k'],...(r.mx.cuts?[['적출 흔적','×'+r.mx.x,'r']]:[]),['값','+'+N(r.g)+' G','k']]};if(typeof save==='function')save();draw()});
 on('[data-bdfert]',b=>{const i=+b.dataset.bdfert,c=C.corpseOf(S).find(x=>x.i===i),img=c&&anyCG(c.u.id,['fertilizer','disposal']),r=C.corpseFert(S,i);if(r.ok&&img)cut={img,lb:'폐기 — 비료밭',t:r.nm,l:[],res:[['마력','+'+r.mana,'k'],...(r.crop?[['수확','+'+N(r.crop)+' G','k']]:[])]};else toast=r.ok?`${r.nm} — 비료밭 · 마력 +${r.mana}${r.crop?` · 수확 +${N(r.crop)} G`:''}`:(r.msg||'');if(typeof save==='function')save();draw()});
}

function bind3og(on){
 on('[data-ogstrip]',b=>{const uid=+b.dataset.ogstrip,x=[...S.jail,...S.pen].find(y=>y.u===uid),img=x?(anyCG(x.id,['organ','butcher'])||jimg(x)):'',r=C.ogStrip(S,uid,b.dataset.tx?'tx':undefined);if(!r.ok){toast=r.msg||'';draw();return}
  jsel=null;if(dp&&dp.t==='d')dp=null;cut={img,lb:'해체 — 보관고 · 도축장',t:r.nm,l:[],res:[['장기',r.its.length+'개 → 보관고','k'],...(r.waste?[['폐기',r.waste+'개','r']]:[]),['암시장 시세','약 '+N(r.est)+' G',''],['지육',r.kg+'kg · +'+N(r.meat)+' G','k'],...(r.tx?[['박제','+'+N(r.tx.g)+' G · D-'+r.tx.days,'k'],['제작비','−'+N(r.tx.cost)+' G','r']]:[]),['','심장 6시간 · 폐 8시간 안에 처리','r']]};if(typeof save==='function')save();draw()});
 on('[data-mk]',b=>{const[i,on]=b.dataset.mk.split(':'),r=C.milkSet(S,+i,+on);toast=r.ok?`${r.nm} — 착유기 ${r.on?'걸었다':'풀었다'}`:(r.msg||'');if(typeof save==='function')save();draw()});
 on('[data-mkdrug]',b=>{const r=C.milkDrug(S,+b.dataset.mkdrug);toast=r.ok?`${r.nm} — 착유약 −${N(r.g)} G`:(r.msg||'');if(typeof save==='function')save();draw()});
 on('[data-ogsell]',b=>{const r=C.ogSell(S,+b.dataset.ogsell);toast=r.ok?`암시장 — ${r.nm} +${N(r.g)} G${r.mx<.95?` · 시세 ▼${Math.round((1-r.mx)*100)}%`:''}`:(r.msg||'');if(typeof save==='function')save();draw()});
 on('[data-fk]',b=>{const[w,n]=b.dataset.fk.split(':');C.setFeedKind(S,w,+n);if(typeof save==='function')save();draw()});
 on('[data-clp]',b=>{clu=+b.dataset.clp;dp={t:'clinic',s:'',a:''};draw()});
 on('[data-ogcure]',b=>{const r=C.ogCure(S,+b.dataset.ogcure);toast=r.ok?`${r.nm} 치료 −${N(r.g)} G`:(r.msg||'');if(typeof save==='function')save();draw()});
 on('[data-ograft]',b=>{const[u,i]=b.dataset.ograft.split(':'),x=[...S.dorm,...S.jail,...S.pen].find(y=>y.u===+u),r=C.ogGraft(S,+u,+i);if(!r.ok){toast=r.msg||'';draw();return}
  cut={img:x?(anyCG(x.id,['organ'])||P(x.id)):NPCI('N05_doctor'),lb:'이식 — 의무실',t:`${r.nm} ← ${r.hnm} (${r.from})`,l:[],res:[['수술비','−'+N(r.g)+' G','r'],['내구','−20%','r'],['거부반응','7일 관찰','']]};if(typeof save==='function')save();draw()});
 on('[data-ogtake]',b=>{const[u,hk]=b.dataset.ogtake.split(':'),x=[...S.dorm,...S.jail,...S.pen].find(y=>y.u===+u),img=x?(codeCG(x.id,['SK_org1_teary'])||anyCG(x.id,['organ'])||jimg(x)):'',r=C.ogTake(S,+u,hk);if(!r.ok){toast=r.msg||'';draw();return}
  if(r.kill||r.dead){jsel=null;if(dp&&dp.t==='d')dp=null}
  cut={img,lb:'적출 — 보관고',t:`${r.nm} · ${C.HARV[hk].nm}`,l:[],res:[['보관',`${C.HARV[hk].nm} ${r.it.h}`,'k'],['보존',ogLeft(r.it.exp-C.now(S)),''],...(r.kill?[['고기','+'+N(r.meat)+' G','k'],['','죽었다','r']]:r.dead?[['','수술 중 사망','r']]:[['','살아 있다','k']])]};if(typeof save==='function')save();draw()});
 on('[data-orgb]',b=>{const i=+b.dataset.orgb;orgbk=orgbk===i?null:i;orgu=null;draw()});
}

/* ── 할 일 점（12/18 클라이언트 흐름 ⑤・블루 아카이브식）：탭 → 홈 타일 → 안쪽 카드까지 같은 점이 이어진다.
   숫자는 「지금 손댈 수 있는 일」만 센다（감옥 총원처럼 늘 있는 수는 안 띄움）. ── */
function todo3(){const now=C.now(S);
 const B=C.orderBoard(S),ordOk=B.L.filter(o=>!o.done&&(!(C.ORDER[o.k]||{}).assoc||C.aOpen(S,'order'))&&C.orderPick(S,o.k).ok).length+C.pordBoard(S).L.map((o,i)=>C.pordQuote(S,i)).filter(Q=>!Q.o.done&&!Q.lock&&Q.O.kind!=='milk'&&Q.ok).length,
  con=C.contestOn(S)&&C.contestList(S).some(k=>!C.contestDone(S,k))?1:0,env=S.event&&S.event.t==='envoy'?1:0,
  idle=S.dorm.filter(u=>(u.busyT||0)<=now&&!u.broken&&!u.limbless).length,
  hungry=Object.keys(C.TROOP).filter(k=>S.troops[k]>0&&!(C.foodOf(S)[k]||[]).length&&C.fullOf(S,k)<=1).length,
  fresh=S.jail.filter(r=>r.in===S.day).length,war=S.pending||(S.stage===1&&S.title<5)?'!':'',
  bmNew=(S.day-1)%5===0?1:0,raid=(S.sortieT||0)<=now&&Object.values(S.troops).some(n=>n>0)?1:0;
 return{hub:fresh,dorm:idle,army:hungry,deck:war,assoc:ordOk+con+env,ordOk,con,env,bmNew,raid}}
const dot3=(n,lbl)=>n?`<i class="dot3${n==='!'?' x':''}" title="${lbl||''}">${n===1||n===true?'':n}</i>`:'';
/* 홈 타일 → 그 타일이 여는 화면의 할 일 */
const TILEDOT={assoc:t=>t.assoc,dorm:t=>t.dorm,army:t=>t.army,bm:t=>t.bmNew,deck:t=>t.deck};

/* ===== v3-q：扉を骨組みに合わせる（12/18 骨組み §11）=====
   どの扉も、押した先で「章の目標のどこに返るか」を同じ形で見せる：
   돈 → 병사（今いちばん得な兵種で何匹）／본대 +x%（단련・고기）／별동대／돌아옴 D-n・내구／안 돌아옴 */
function gBest(){const L=Object.keys(C.TROOP).filter(k=>C.TROOP[k].g&&!C.TROOP[k].lv&&!(C.TROOP[k].modern&&S.title<1)&&C.KPW[k]);return L.sort((a,b)=>C.KPW[b]*C.trMul(S,b)/C.TROOP[b].g-C.KPW[a]*C.trMul(S,a)/C.TROOP[a].g)[0]||'gob'}
const gTo=g=>{const k=gBest();return `${C.TROOP[k].nm} ${N(Math.floor(Math.max(0,g)/C.TROOP[k].g))}`};
/* 仮に fn を当てた時の 본대／별동대 の比の動き（%포인트） */
function goalIf(fn){if(S.title>=5)return null;const T=JSON.parse(JSON.stringify(S)),O0=C.warOdds(S);try{fn(T)}catch(e){return null}const O1=C.warOdds(T);
 return{pw:Math.round((O1.r-O0.r)*100),dw:Math.round((O1.rd-O0.rd)*100)}}
const gpct=(v,lb)=>v?`<em class="gp3 ${v>0?'k':'r'}">${lb} ${v>0?'+':''}${v}%</em>`:'';
/* 병영：부대ごとに 먹으면 단련 +x% → 본대 +y% */
function unitBox(u){const own=Object.keys(C.TROOP).filter(k=>S.troops[k]>0);
 return `<div class="hd"><h1>${u.nm} — 병영 먹이</h1><span class="d">먹은 만큼 그 부대가 단련됩니다 (최대 +30%) · 본대 전력에 그대로 들어갑니다</span></div>
 <div class="ub3">${own.map(k=>{const g=C.vetGain(S,k,u),q=goalIf(T=>{T.vet=T.vet||{};T.vet[k]=(T.vet[k]||0)+g}),L=(C.foodOf(S)[k]||[]).length,cap=C.stockCap(S,k),full=L>=cap;
  return `<button class="ub3r ${full?'off':''}" ${full?'disabled':`data-jput="${k}"`}>${trImg(k)}<span class="ubn"><b>${C.TROOP[k].nm}</b><small>${C.dietNm(k)} · 먹이 ${L} / ${cap}</small></span><span class="ubv"><small>단련</small><b class="n">${C.vetOf(S,k)}% → ${Math.round((C.vetOf(S,k)+g)*10)/10}%</b></span>${q?gpct(q.pw,'본대'):''}</button>`}).join('')||'<i class="none3">부대가 없습니다</i>'}</div>
 <div class="pacts"><button class="btn" data-js="file">뒤로</button></div>`}
/* 도축장：売り方 4 枚。売った分＝돈→병사、切り落とした部位＝병영 고기 */
function meatCards(u){return `<div class="mc3">${Object.entries(C.MEATFORM).map(([k,F])=>{const x=C.meatQuote(S,u,k),by=C.meatBy(S,u,k),q=Object.keys(by).length?goalIf(T=>{T.larder=T.larder||{};Object.entries(by).forEach(([t,kg])=>T.larder[t]=(T.larder[t]||0)+kg)}):null;
  return `<button class="mc3c" data-mp="${k}"><b>${F.nm}</b><small>${F.note}</small><span class="mcv"><i class="n">${x.kg} kg</i><b class="n k">+${N(x.g)} G</b></span><span class="mcg">= ${gTo(x.g)}</span>${Object.keys(by).length?`<span class="mcb">병영 고기 ${Object.entries(by).map(([t,kg])=>`${C.TROOP[t].nm} +${kg}kg`).join(' · ')}${q?gpct(q.pw,'본대'):''}</span>`:'<span class="mcb dd">부산물 없음</span>'}${x.ocut?`<em class="mcd r">적출 ${x.ocut}곳 · −${x.olost}kg · ×${x.ox}</em>`:''}${x.det?`<em class="mcd r">적발 ${x.det}%</em>`:''}</button>`}).join('')}</div>`}
function bind3q(on,res){on('[data-bka]',b=>{const[k,L]=b.dataset.bka.split(':');let g=0,kg=0,n=0;L.split(',').forEach(x=>{const[t,m]=x.split('.');const r=C.bulkMass(S,t,k,+m);if(r&&r.ok!==0){n+=+m}});toast=k==='kill'?`범용 ${n}마리 집단 도축`:`범용 ${n}마리 → 병영 먹이`;save()})}

/* ===== v3-r：⑦ 集めきる（12/18 企画_プレイヤー体験フロー §3⑦・§6）=====
   プレイヤーの動機「この子の絵、全部見たい」。家で一目（収集率・いちばん近い子）→ 図鑑（立ち絵の並び・コンプ率）→ ヒロインの回想（場所ごとに 見た／まだ）→「보러 가기」でその場面が出る行き先へ。
   数え方：同じ場面の別の種（_1・_b など）は 1 つ。場所の名前は台帳 routes.js の routes／uses の genres から引く。 */
const GAT=(()=>{const G={};ROUTES.routes.forEach(r=>(r.genres||[]).forEach(g=>G[g]=G[g]||{k:'r',id:r.id,nm:r.nm}));ROUTES.uses.forEach(u=>(u.genres||[]).forEach(g=>G[g]=G[g]||{k:'u',id:u.id,nm:u.nm.split(' (')[0].split(' · ')[0]}));return G})();
const cgBase=c=>c.replace(/\.webp$/,'').replace(/_\d+$/,'').replace(/_[b-d]$/,'');
const HCG={};
function hcg(id){if(HCG[id])return HCG[id];const h=GD.heroines.find(x=>x.id===id),by={};
 Object.entries((h&&h.cg)||{}).forEach(([g,L])=>{const at=GAT[g]||{k:'x',id:'x',nm:'그 밖'},B=by[at.nm]=by[at.nm]||{nm:at.nm,at,codes:{}};L.forEach(c=>{const b=cgBase(c);if(!B.codes[b])B.codes[b]=c})});
 return HCG[id]=Object.values(by)}
function comp(id){const s=new Set(Object.keys((S.seen||{})[id]||{}).map(cgBase)),G=hcg(id).map(B=>{const K=Object.keys(B.codes);return{...B,K,n:K.length,seen:K.filter(k=>s.has(k)).length,s}}).sort((a,b)=>(a.at.k==='x')-(b.at.k==='x')||(a.seen/a.n)-(b.seen/b.n)||b.n-a.n);
 return{G,n:G.reduce((a,x)=>a+x.n,0),seen:G.reduce((a,x)=>a+x.seen,0)}}
const NAMED=()=>GD.heroines.filter(h=>h.name&&h.portrait);
const held=id=>[...S.dorm,...S.jail,...S.pen].find(u=>u.id===id),met=id=>!!((S.dex&&S.dex[id])||held(id));
/* 行き先 → 個人記録のどのタブで見られるか */
const VOF={dorm:'raise',cook:'raise',smelt:'raise',unit:'feed',ext:'feed',lab:'feed'};
const goAt=(id,at)=>{const u=held(id);if(!u||at.k==='x')return '';if(at.k==='r')return `data-hgo="${id}:${VOF[at.id]||'money'}"`;if(at.id==='use'||at.id==='body')return `data-hgo="${id}:${at.id}"`;if(at.id==='train')return `data-hgo="${id}:train"`;if(at.id==='moon')return C.moonOn(S)?`data-mnopen="${u.u}"`:'';return ''};
const pbar=(a,b)=>`<i class="cpb"><i style="width:${b?Math.round(a/b*100):0}%"></i></i>`;
/* 家の右列：장면 수집 */
function colCard(){const MET=NAMED().filter(h=>met(h.id)),A=MET.map(h=>({h,c:comp(h.id)})),n=A.reduce((a,x)=>a+x.c.n,0),s=A.reduce((a,x)=>a+x.c.seen,0);
 const near=A.filter(x=>held(x.h.id)&&x.c.seen<x.c.n).sort((a,b)=>b.c.seen/b.c.n-a.c.seen/a.c.n)[0];
 return `<div class="col3"><button class="colh" data-pp="dex"><small>장면 수집</small><b class="n">${N(s)} <i>/ ${N(n)}</i></b><span class="n">${n?Math.round(s/n*100):0}%</span>${pbar(s,n)}<em>도감 ${MET.length} / ${NAMED().length}</em></button><button class="colt" data-pp="rec3"><small>기록 · 칭호</small><b class="n">${Object.keys(S.ttls||{}).length} <i>/ ${C.TT.TITLES.length}</i></b></button>
  </div>`}/* 12/18 ユーザー「CG 미시청인거면 그런건 빼고」：未視聴の札を外した */
/* 도감：立ち絵の並び */
V3P.dex=()=>{const L=NAMED().map(h=>({h,m:met(h.id),c:comp(h.id)})).sort((a,b)=>b.m-a.m||b.c.seen-a.c.seen);
 return box3(`<div class="dex3">${xbtn('data-pp=""')}<div class="wkh"><h1>도감</h1><span class="n">${L.filter(x=>x.m).length} / ${L.length}</span><span class="n">장면 ${N(L.reduce((a,x)=>a+x.c.seen,0))} / ${N(L.reduce((a,x)=>a+x.c.n,0))}</span><button class="b3i" data-pp="aim3">표적 약탈</button></div>
  <div class="dxg">${L.map(({h,m,c})=>`<button class="dxc ${m?'':'unk'} ${c.seen>=c.n&&c.n?'done':''}" ${m?`data-pp="hrec::${h.id}"`:'disabled'}><img src="${P(h.id)}" alt="" loading="lazy"><b>${m?h.name:'？？？'}</b>${pbar(c.seen,c.n)}<i class="n">${m?c.seen+' / '+c.n:''}</i>${held(h.id)?'<em>보유</em>':''}</button>`).join('')}</div></div>`,'env3 dexb')};
/* ヒロインの回想：場所ごとに 見た／まだ、見た絵、「보러 가기」 */
function recList(id){const c=comp(id);return `<div class="rcl">${c.G.map(B=>{const go=B.seen<B.n?goAt(id,B.at):'',sv=B.K.filter(k=>B.s.has(k)).slice(0,6);
  return `<div class="rcr ${B.seen>=B.n?'done':''}"><span class="rcn"><b>${B.nm}</b><i class="n">${B.seen} / ${B.n}</i>${pbar(B.seen,B.n)}</span><span class="rct">${sv.map(k=>`<img src="cg/${id}/${B.codes[k]}.webp" data-rec="cg/${id}/${B.codes[k]}.webp" alt="" loading="lazy">`).join('')}${B.n>sv.length?`<i class="rcu">${ic('lock',14)}<b class="n">${B.n-B.seen}</b></i>`:''}</span>${go?`<button class="b3i" ${go}>이동</button>`:'<span></span>'}</div>`}).join('')}</div>`}
V3P.hrec=()=>{const id=dp.a,h=GD.heroines.find(x=>x.id===id);if(!h)return '';const c=comp(id);
 return box3(`<div class="f3L"><img src="${P(id)}" alt=""></div><div class="f3R">${xbtn('data-pp="dex"')}<div class="f3h"><h1>${h.name}</h1><small>${({b:'네임드',g:'초월'})[C.tierOf(h)]||'범용'} · 장면 ${c.seen} / ${c.n}</small></div>${pbar(c.seen,c.n)}${recList(id)}</div>`,'file3 hrec3')};
function bind3r(on,res){bind3r2(on,res);if(typeof bind3og==='function')bind3bd(on);bind3og(on);if(typeof bind3tr==='function')bind3tr(on);if(typeof bind3s==='function')bind3s(on);if(typeof bind3t==='function')bind3t(on);if(typeof bind3u==='function')bind3u(on);if(typeof bind3x==='function')bind3x(on);if(typeof bind3w==='function')bind3w(on);if(typeof bind3y==='function')bind3y(on);if(typeof bind3t2==='function')bind3t2(on);if(typeof bind3dr==='function')bind3dr(on);if(typeof g1Hi==='function')g1Hi();on('[data-hgo]',b=>{const[id,v]=b.dataset.hgo.split(':'),u=held(id);if(!u)return;dp=null;
 if(S.dorm.includes(u)){dsel=u.u;cur='dorm';dp={t:'d',s:v==='train'?'cond':'',a:''};draw();return}
 cur='hub';jsel=u.u;hfile=1;jstep=v==='use'?'use':v==='body'?'body':'file';if(['raise','feed','money'].includes(v))ftab=v;draw()})}
/* ===== ② 味見（12/18 体験フロー §3②）：시식 を絵の札で選ぶ（まだ見ていない場面に印）→ 場面の最後に「何が変わったか」の札 ===== */
const seenHas=(id,f)=>!!((S.seen||{})[id]||{})[f.split('/').pop()];
function useCards(u,backAttr){const inJ=[...S.jail,...S.pen].includes(u);
 return `<div class="hd"><h1>${u.nm} — 시식</h1><span class="n d">${u.useN||0}번째까지</span></div>${typeof owLine==='function'?owLine(u):''}
 <div class="uc3">${Object.entries(C.USE).map(([k,U])=>{const p=C.usePrev(S,u,k),kk=k==='all'?'after':k,img=codeCG(u.id,['UH1_'+kk,...(USECG[k]||[])])||P(u.id),nw=img.startsWith('cg/')&&!img.includes('_portrait')&&!seenHas(u.id,img);
  return `<button class="ucc ${k==='all'?'all':''}" data-use="${k}"><img src="${img}" alt="" loading="lazy">${nw?'<em class="ucn">새 장면</em>':''}<span class="uct"><b>${U.nm}</b><small>${k==='all'?'전부':'개발 '+Math.round(u.part[k])} <i class="k">+${U.d}</i></small><small class="r">${p.virgin?'처녀 상실 · ':''}${p.die?'사망 · ':''}공포 +${p.fear} · 내구 −${p.dur}</small></span></button>`}).join('')}</div>
 <div class="pacts">${inJ?'<button class="btn r" data-useeat="1">시식 후 그대로 먹기</button>':''}<button class="btn" ${backAttr}>뒤로</button></div>`}
/* 場面の最後の札：前の値を覚えておき、結果と比べる */
let useB4=null;
function useRes(r){const b=useB4||{};useB4=null;const L=[];if(r.virgin)L.push(['처녀','상실','r']);
 if(b.fear!=null&&r.u){const u=r.u;[['공포',u.fear-b.fear],['복종',u.obe-b.obe],['개발',b.k&&u.part[b.k]!=null?u.part[b.k]-b.part:0]].forEach(([n,d])=>{d=Math.round(d);if(d)L.push([n,(d>0?'+':'')+d,n==='공포'?'r':'k'])})}
 L.push(['내구',String(Math.round(r.dur)),''],['지능',String(Math.round(r.int)),'']);if(r.made&&r.made.length)L.push(['특성',r.made.join(' · '),'k']);return L}
/* ===== ④ 使い潰す（12/18 体験フロー §3④）：범용 は 감옥から 같은 등급 전부 を一度に 우리へ → 그 자리에서 병영 먹이·집단 도축 ===== */
function jbulkBtn(){const R=new Set([...(C.reserved?C.reserved(S):[])]),c={};S.jail.forEach(u=>{if(C.BULKKG[u.t]&&!R.has(u.u))c[u.t]=(c[u.t]||0)+1});
 const t=Object.keys(c).filter(k=>c[k]>=2).sort((a,b)=>c[b]-c[a])[0];return t?`<button class="hb3 jb3" data-jbulk="${t}" title="같은 등급을 한꺼번에 우리로 → 병영 먹이 · 집단 도축">${ic('fang',15)}${CFG.tier[t].nm} ${c[t]} → 우리</button>`:''}
function bind3r2(on,res){on('[data-jbulk]',b=>{const t=b.dataset.jbulk,L=S.jail.filter(u=>u.t===t).map(u=>u.u);let n=0;L.forEach(id=>{const r=C.bulkPut(S,id);if(r.ok)n++});if(n){jsel=null;hfile=0;toast=`${CFG.tier[t].nm} ${n}마리 — 우리에 묶었다`;btier=t;dp={t:"bulk",s:"",a:t}}res({ok:n?1:0,msg:'옮길 수 있는 아이가 없습니다'})})}
/* ⑥ 帝国が広がる：승급で開いた 습격지 を まだ見ていない間は 家の 지상 습격 札に「새 약탈지 n」。습격の窓を開けば消える */
const newReg=()=>Object.keys(C.REGYEAR).filter(k=>C.regOpen(S,k)&&C.REGYEAR[k]>1&&!(S.regSeen||{})[k]);
function regSeen(){if(dp&&dp.t==='sor'){S.regSeen=S.regSeen||{};Object.keys(C.REGYEAR).forEach(k=>{if(C.regOpen(S,k))S.regSeen[k]=1})}}

/* ===== v3-s：調教室＝「何にするか」が先（12/18 企画_行為の台帳_調教・特性 §6）=====
   仕上げの札（台帳 ACTS.finish）→ その下に科目の札（台帳 ACTS.cond、層ごと）。選んだ仕上げに効く科目が光る。
   段階が上がった時・仕上がった時は結果の前に大きな一枚（ovl3）。 */
const DN=['복종','수치','공포','증오','호감','지능'];
const finPr=(u,k)=>{const L=C.GOAL[k].need(u),p=L.reduce((a,[n,c,t])=>a+Math.min(1,t?c/t:1),0)/L.length;return{L,p,done:L.every(([n,c,t])=>c>=t)}};
const finNm3=(u,k)=>k==='courtesan'&&u.t!=='b'&&u.t!=='g'?'개 마운트 인형':C.ACTS.finish[k].nm;
const fxLine=d=>d.map((v,i)=>[v,i]).filter(([v])=>v).sort((a,b)=>Math.abs(b[0])-Math.abs(a[0])).slice(0,2).map(([v,i])=>`<i class="${(i===1?-v:v)>0?'up':'dn'}">${DN[i]} ${v>0?'▲':'▼'}</i>`).join('');
/* 12/18 案：押す前の結果（数で）。札＝選び方ごとの幅、選ぶ所＝その選び方の数。복종が上限なら「이미 끝」 */
const sgP=v=>(v>0?'+':'')+v;
function fxPrev(u,k){const c=C.COND[k],L=c.ch.map((x,i)=>C.condPrev(S,u,k,i)).filter(Boolean);if(!L.length)return '';
 const rg=i=>{const a=L.map(d=>d[i]),lo=Math.min(...a),hi=Math.max(...a);return lo===hi?sgP(lo):`${sgP(lo)}~${hi>0?hi:sgP(hi)}`},mx=i=>Math.max(...L.map(d=>Math.abs(d[i])));
 const ix=[0,1,2,3,4,5].filter(i=>mx(i)>0).sort((a,b)=>(a===0?-1:b===0?1:mx(b)-mx(a))).slice(0,3);
 return ix.map(i=>{const v=L.map(d=>d[i]).reduce((a,b)=>a+b,0);return `<i class="${(i===1?-v:v)>0?'up':'dn'}">${DN[i]} ${rg(i)}</i>`}).join('')}
function fxPick(u,k,i){const d=C.condPrev(S,u,k,i);if(!d)return '';const t=d.map((v,j)=>[v,j]).filter(([v])=>v).map(([v,j])=>`<i class="${(j===1?-v:v)>0?'up':'dn'}">${DN[j]} ${sgP(v)}</i>`).join('');const o=u.obe+d[0]>=100&&d[0]>0?'<i class="dd">복종 상한</i>':'';return `<em class="pk3">${t}${o}</em>`}
const trBadge=id=>`<b class="trb3" title="${C.trFx(id)||''}">${id}</b>`;
function condRoom(u,back){const F=C.ACTS.finish,cur=u.goal&&F[u.goal]?u.goal:'',busy=u.busyT>C.now(S),T=C.temper(u),fins=u.fins||{};
 const fc=Object.keys(F).map(k=>{const f=F[k],r=finPr(u,k);return `<button class="fn3c ${cur===k?'on':''} ${fins[k]?'done':''}" data-goal="${k}" title="${f.fx}"><b>${finNm3(u,k)}</b>${fins[k]?'<em>완성</em>':''}<i class="cpb"><i style="width:${Math.round(r.p*100)}%"></i></i><small class="n">${Math.round(r.p*100)}%</small></button>`}).join('');
 let gl='';if(cur){const f=F[cur],r=finPr(u,cur),q=C.goalCheck(S,u);gl=`<div class="fn3l"><span class="fnn">${finNm3(u,cur)}</span>${r.L.map(([n,c,t])=>`<span class="${c>=t?'k':''}">${n} <b class="n">${Math.round(c)}</b> / ${t}</span>`).join('')}<i class="sp"></i><span class="dd">${f.fx}</span>${q&&q.g?`<b class="n k">출하 ${N(q.g)} G</b>`:''}</div>`}
 const hot=new Set(cur?F[cur].acts:[]),card=k=>{const c=C.COND[k];if(!c)return'';const no=C.condBlock(S,u,k)||(busy?`다른 일 진행 중 (${C.left(S,u.busyT)})`:''),d=(c.ch[1]||c.ch[0]).d;
  return `<button class="cc3 ${hot.has(k)?'hot':''} ${no?'off':''} ${c.danger?'red':''}" ${no?'disabled':`data-sc="${k}"`}><img src="${sceneCG(u,k)}" alt="" loading="lazy"><span><b>${c.nm}</b><small>${no||c.sub}</small><span class="fx3">${fxPrev(u,k)||fxLine(d)}</span></span><i class="n">${C.condCost(S,u,k)} G</i></button>`};
 const K=Object.keys(C.COND),lay=l=>K.filter(k=>(C.COND[k].lay||'skill')===l).sort((a,b)=>hot.has(b)-hot.has(a));
 return `<div class="hd"><h1>${u.nm} — 조련</h1><span class="d">${stageOf(u)} · 복종 ${Math.round(u.obe)} · ${T}</span><span class="trs3">${C.traits(u).map(trBadge).join('')}</span><span class="nt3 ${C.isNight(S)?'on':''}">${C.isNight(S)?'밤 — 복종 효과 ×1.2':'밤(20시~6시)에 하면 복종 ×1.2'}</span></div>${typeof owLine==='function'?owLine(u):''}${typeof stLad==='function'?stLad(u):''}
 <div class="fn3"><span class="lb">무엇으로 만들까</span><div class="fng3">${fc}</div>${gl}</div>
 <div class="cl3"><span class="lb">마음의 토대 <i class="dd">복종 단계를 올린다</i></span><div class="ccg3">${lay('base').map(card).join('')}</div>
 <span class="lb">길들이기 <i class="dd">쓰임새의 기술 · 마무리의 재료</i></span><div class="ccg3">${lay('skill').map(card).join('')}</div></div>${back}`}
/* 結果の前の大きな一枚：段階が上がった／仕上がった */
function ovl3(u,R){if(!R||sc.ov||!(R.stage||R.fin))return '';const f=R.fin;
 return `<div class="ov3" data-ovok="1"><img class="ovp" src="${P(u.id)}" alt=""><div class="ovt">${R.stage?`<small>복종 단계 상승</small><h2>${R.stage.nm}</h2><p>${R.stage.line}</p>${typeof stOpen==='function'?stOpen(R.stage.nm):''}`:''}${f?`<small>${R.stage?'그리고 — ':''}다 만들었다</small><h2>「${finNm3(u,f.k)}」</h2><p>${trBadge(f.tr)} ${f.fx}${f.g?` · 출하하면 <b class="n k">${N(f.g)} G</b>`:''}</p>`:''}<button class="b3i">확인</button></div></div>`}
function bind3s(on){on('[data-ovok]',()=>{if(sc){sc.ov=1;draw()}})}

/* ===== v3-t：始まってすぐの戦い（12/18 ユーザー【確】「最初の戦闘は開始直後に、必ず勝たせて、それでゲームのやり方を覚えさせる」）=====
   序章 → この戦い → 勝つ → 敵が連れていた協会のハンター（最初の在庫）を奪う → 身体検査 → 家（D-30 の本当の戦い）。
   戦いは本編と同じ 2 段（sd/troop.html 部隊戦 → sd/index.html 別働隊戦）。敵はとても弱く、負けても勝ちとして扱う。
   味方の別働隊＝간수장＋魔王城が付けてくれた「충견」の쿠노이치（調教しきった子の見本。戦いのあと城へ戻る）。 */
function tutFoe(){return(CFG.foes[0]||['선봉장','남작'])[1]}
function tutUrl(){return `sd/troop.html?army=gob:${S.troops.gob||300}:1&foe=gob:40&foex=0.5&food=0&det=ninja&dnm=${encodeURIComponent('쿠노이치')}&ld=&bnm=${encodeURIComponent(tutFoe().split(' ').pop()+'의 정찰대장')}&gen=0&fx=0.3&mep=3&pw=3&real=1&ret=1`}
V3P.tut=()=>box3(`<div class="tut3" style="background-image:url(${BGI('BG40')})"><div class="tsh"></div><div class="tb3">
 <small>부임 첫날 밤 · 방어전</small><h1>정찰대가 쳐들어왔다</h1>
 <p>${tutFoe()}이(가) 새 간수장을 떠보려고 정찰대를 보냈다. 협회에서 잡아 온 헌터 셋을 끌고 왔다.</p>
 <div class="tvs"><span><small>우리</small><b>고블린 ${N(S.troops.gob||300)}</b><em>간수장 · 쿠노이치</em></span><i>VS</i><span class="r"><small>적</small><b>고블린 40</b><em>정찰대장</em></span></div>
 <ol class="tst"><li><b>부대전</b> 진형을 고르고 「개전」. 본대끼리 부딪친다</li><li><b>별동대전</b> 히로인과 간수장이 적장과 싸운다</li><li><b>이기면</b> 적이 끌고 온 것을 빼앗는다</li></ol>
 <p class="tsub">쿠노이치는 마왕성이 붙여 준 「충견」 — 끝까지 길들인 아이다. 오늘 밤만 함께 싸운다.</p>
 <div class="row3"><button class="b3i tsk" data-tutskip="1">건너뛰기</button><button class="btn m" data-tutgo="1">맞서 싸운다</button></div></div></div>`,'tutb',' ');
/* 勝ちの結果（戻ってきた時・飛ばした時） */
function tutDone(T){S.tut=1;S.cnt=S.cnt||{};S.cnt.win=(S.cnt.win||0)+1;S.cntA=S.cntA||{};S.cntA.win=(S.cntA.win||0)+1;const L=S.jail.map(u=>u.nm),lost=Math.min(12,Math.round(((T&&T.loss&&T.loss.gob)||6)));
 wrep={ok:1,win:1,def:1,tut:1,foe:tutFoe().split(' ').pop()+'의 정찰대',loss:[['gob',lost]],eaten:[],fate:[],
  lines:['정찰대를 물리쳤다 — 첫 싸움 승리',`빼앗은 포로 ${L.length}마리: ${L.join(' · ')} → 신체검사로`,'쿠노이치는 마왕성으로 돌아갔다 — 다음 싸움은 네가 길들인 아이들로',`진짜 싸움: ${tutFoe()} 의 군세 — D-${S.raidD}`]};
 cur='hub';dp={t:'wres'}}
function bind3t(on){on('[data-tutgo]',()=>{try{sessionStorage.setItem('majo_war',JSON.stringify({tut:1,day:S.day}));['majo_war_tr','majo_war_det'].forEach(k=>sessionStorage.removeItem(k))}catch(e){}save();location.href=tutUrl()});
 on('[data-tutskip]',()=>{tutDone(null);save();draw()})}
/* ===== 12/18 ユーザー【確】「最初のチュートリアルは勝って、2 番目は死にながら始める」=====
   身体検査のあと、네필라 本人が軍勢を連れて来る → 必ず負ける → 끝の窓 → 初めての환생 → 本編（부임 과제 はここから）。 */
function tut2Url(){return `sd/troop.html?army=gob:${S.troops.gob||300}:1&foe=gob:2600&foex=2.4&food=0&det=&dnm=&ld=&bnm=${encodeURIComponent(tutFoe())}&gen=1&fx=4&mep=3&pw=3&real=1&ret=1`}
V3P.tut2=()=>box3(`<div class="tut3 t2" style="background-image:url(${BGI('BG42')})"><div class="tsh"></div><div class="tb3">
 <small>부임 이틀째 새벽 · 방어전</small><h1>본대가 왔다</h1>
 <p>정찰대가 돌아오지 않자 ${tutFoe()}이(가) 직접 군세를 끌고 왔다. 감옥 문 앞까지 횃불이 늘어섰다.</p>
 <div class="tvs"><span><small>우리</small><b>고블린 ${N(S.troops.gob||300)}</b><em>간수장 혼자</em></span><i>VS</i><span class="r"><small>적</small><b>고블린 2,600</b><em>${tutFoe()} · 기사단</em></span></div>
 <p class="tsub">쿠노이치는 이미 마왕성으로 돌아갔다. 도망칠 곳은 없다.</p>
 <div class="row3"><button class="b3i tsk" data-tut2skip="1">건너뛰기</button><button class="btn m" data-tut2go="1">끝까지 싸운다</button></div></div></div>`,'tutb',' ');
function tut2Done(T){S.tut=2;S.over=`${tutFoe()}의 본대에 짓밟혔다. 감옥은 불탔고, 간수장의 목은 성문에 걸렸다. ……그런데, 눈을 떴다. 부임 첫날 아침이다.`;addLog(S,S.over,'r');dp=null;cut=null;modal='settle'}
function bind3t2(on){on('[data-tut2go]',()=>{try{sessionStorage.setItem('majo_war',JSON.stringify({tut:2,day:S.day}));['majo_war_tr','majo_war_det'].forEach(k=>sessionStorage.removeItem(k))}catch(e){}save();location.href=tut2Url()});
 on('[data-tut2skip]',()=>{tut2Done(null);save();draw()})}

/* ── 부대の窓（12/18 自己点検：旧い字の箱 → v3 の絵の窓）──
   고기＝毎日減る（7일분が満タン）・고기がある間は維持費 0。비상 먹이＝고기が尽きたら生きたまま食われる子（n / 칸）。
   가축 우리の소모품はここから直接 고기に。一人ずつは下の札から。 */
function trpCut(k,r,t){cut={img:BGI('GBR_mass'),lb:'납품 — 병영',t:`${t==='o'?'소모품':CFG.tier[t].nm} ${N(r.n)}마리 → ${C.TROOP[k]?C.TROOP[k].nm:'전 부대'}`,l:[],res:[['병영 고기','+'+N(r.kg)+' kg','k'],['유지비','0 G','k']]}}
V3P.trp=()=>{const k=dp.s,T0=C.TROOP[k];if(!T0||!(S.troops[k]>0))return'';
 const kg=Math.round(C.larderOf(S,k)),wk=C.meatNeed(S,k),dy=Math.round(wk/7*10)/10,f=C.fullOf(S,k),L=C.foodOf(S)[k]||[],cap=C.stockCap(S,k),B=C.bulkOf(S),ts=C.BULKT.filter(t=>B[t]>0),lack=Math.max(0,wk-kg),v=C.vetOf(S,k),h=C.heroPct(S,k),liq=C.liqOf(S)[k];
 const free=[...S.jail,...S.pen].filter(u=>!C.reserved(S).has(u.u)).sort((a,b)=>C.value(a)-C.value(b));
 const bulk=ts.map(t=>{const per=C.bulkKg(S,t),n=Math.max(1,Math.min(B[t],Math.ceil((lack||per)/per))),add=Math.round(n*per),day=Math.floor((kg+add)/Math.max(.1,dy));
  return `<button class="trb" data-trbulk="${k}:${t}:${n}"><img src="${BGI('MASS_pen')}" alt=""><span class="trbn"><small>가축 우리</small><b>${t==='o'?'소모품':CFG.tier[t].nm} <span class="n">×${N(B[t])}</span></b></span><span class="trbv"><b class="n k">${n}마리 → +${N(add)} kg</b><small>${day}일분</small></span></button>`}).join('');
 const slots=L.map(u=>`<span class="trs"><img src="${P(u.id)}" alt=""><b>${u.nm}</b><small class="n">${C.meat(u,k)}kg</small></span>`).join('')+Array.from({length:Math.max(0,cap-L.length)},()=>'<i class="trs e"></i>').join('');
 const kills=L.length?Object.entries(C.KILL).map(([m,K])=>{const lk=C.PREF[k].like===m,ht=C.PREF[k].hate===m;return `<button class="trk ${lk?'k':ht?'r':''}" data-eatnow="${k}" data-m="${m}">${K.nm}${lk?' ×1.2':ht?' ×0.8':''}</button>`}).join(''):'';
 const cards=free.slice(0,12).map(u=>`<button class="mc lbc" data-trput="${k}:${u.u}" ${L.length>=cap?'disabled':''}><img src="${jimg(u)}" alt="" loading="lazy"><i class="ct ${T(u).cl}"></i><span class="cn">${u.nm}</span><span class="cv n k">${C.meat(u,k)}kg</span></button>`).join('');
 return box3(`<div class="r3L"><img src="cg/x_troop/${k}.webp" alt="" onerror="this.onerror=null;this.src='cg/x_bg/BM_troop.webp'"><div class="r3n"><small>${T0.ty||''} · 전력 ${T0.p}</small><b>${T0.nm}</b><div class="r3c"><span>병력</span><b class="n">${N(S.troops[k])}</b></div><div class="r3c"><span>단련</span><b class="n ${v?'k':''}">+${v}%</b><span>영웅</span><b class="n ${h?'g':''}">+${h}%</b></div></div></div>
  <div class="r3R">${xbtn('data-pp=""')}
   <div class="mnh"><h1>병영</h1><span class="n ${f?'k':'r'}">${f?`${f}일분`:'굶주림'}</span></div>
   <div class="trm"><div class="trmh"><span>고기</span><b class="n">${N(kg)} <small>/ ${N(wk)} kg</small></b><span class="trmd">하루 ${dy} kg</span><span class="trmu ${f?'k':'r'}">유지비 ${f?'0':'−'+N(C.troopCost(S,k))} G/일</span></div>${ybar(Math.min(kg,wk),wk)}</div>
   ${bulk?`<div class="trbs">${bulk}</div>`:`<div class="trbs none"><span>가축 우리 소모품 없음</span></div>`}
   <h4 class="h4">비상 먹이 <span class="n">${L.length} / ${cap}</span><small>고기 바닥 → 산 채로</small></h4>
   <div class="trsl">${slots}</div>
   ${kills?`<div class="trks"><span>지금 먹이기</span>${kills}${`<button class="trk" data-unfood="${k}">1마리 빼기</button>`}</div>`:''}
   <h4 class="h4">넣기 <span class="n">${free.length}</span><i class="sp"></i><button class="b3i ${liq?'on':''}" data-liq="${k}">술 ${liq?'실음':'없음'}</button></h4>
   <div class="mcs mnl trc">${cards||'<i class="none3">감옥 · 우리 비어 있음</i>'}</div>
  </div>`,'room3 trp3')};
function bind3tr(on){
 on('[data-trbulk]',b=>{const[k,t,n]=b.dataset.trbulk.split(':'),r=C.bulkArmyTo(S,t,k,+n);if(!r.ok){toast=r.msg||'';draw();return}trpCut(k,r,t);if(typeof save==='function')save();draw()});
 on('[data-trput]',b=>{const[k,u]=b.dataset.trput.split(':'),r=C.feedTroop(S,k,+u);toast=r.ok?`${r.nm} → ${C.TROOP[k].nm} 비상 먹이`:(r.msg||'');if(typeof save==='function')save();draw()});
 on('[data-trall]',()=>{const t='o',r=C.bulkMass(S,t,'army');if(!r.ok){toast=r.msg||'';draw();return}trpCut('',r,t);if(typeof save==='function')save();draw()});
}

/* ===== v3-u：간수장의 기록・칭호（12/18 案。台帳＝data/titles.js。参考：Karryn's Prison の記録と称号）=====
   頭の札（작위の横）＝付けている칭호。押すと 기록 창。取った瞬間は上に金の帯。 */
const TT3=()=>C.TT,ttlOf=id=>(TT3().TITLES.find(t=>t.id===id)||{}).nm||'';
function ttlChip(){const a=(S&&S.ng?`<i class="ng3">${C.RB_ON?'환생 '+S.ng:(S.ng+1)+'회차'}</i>`:''),b=(S&&S.ttl?`<button class="ttl3" data-pp="rec3" title="칭호 · 기록">「${ttlOf(S.ttl)}」</button>`:'');return a?`<span class="tl3w">${a}${b}</span>`:b}
/* 上の帯は 1 つの列に積む（重ならない） */
function tnPush(html,cls,ms){let q=document.getElementById('tn3q');if(!q){q=document.createElement('div');q.id='tn3q';document.body.appendChild(q)}const d=document.createElement('div');d.className='tn3 '+(cls||'');d.innerHTML=html;q.appendChild(d);setTimeout(()=>d.remove(),ms||4200)}
function ttlBanner(L){L.forEach(t=>tnPush(`<small>칭호 획득</small><b>「${t.nm}」</b><em>${t.desc}</em>`))}
function ttlTick(){if(!S||S.over)return;const nw=C.titleScan(S);if(nw.length){ttlBanner(nw);save()}}
V3P.rec3=()=>{const T=TT3(),R=T.REC,got=S.ttls||{},G={};Object.entries(R).forEach(([k,r])=>(G[r.grp]=G[r.grp]||[]).push([k,r]));
 const n=T.TITLES.filter(t=>got[t.id]).length;
 return box3(`<div class="rc3">${xbtn('data-pp=""')}<div class="wkh"><h1>간수장의 기록</h1><span class="n">칭호 ${n} / ${T.TITLES.length}</span></div>
 <div class="rc3b"><div class="rc3l">${Object.entries(G).map(([g,L])=>`<div class="rcg"><small>${g}</small>${L.map(([k,r])=>`<p><span>${r.nm}</span><b class="n">${N(r.get(S))}</b></p>`).join('')}</div>`).join('')}</div>
 <div class="rc3r">${T.TITLES.map(t=>{const r=R[t.need[0]],v=r?r.get(S):0,ok=!!got[t.id];
  return `<button class="tt3 ${ok?'ok':''} ${S.ttl===t.id?'on':''}" ${ok?`data-ttl="${t.id}"`:'disabled'}><b>${ok||v>0?t.nm:'？？？'}</b><em>${t.desc}</em>${ok?`<small>${S.ttl===t.id?'달고 있음':'달기'}</small>`:`<small class="n">${r?r.nm:''} ${N(Math.min(v,t.need[1]))} / ${N(t.need[1])}</small>${pbar(Math.min(v,t.need[1]),t.need[1])}`}</button>`}).join('')}</div></div></div>`,'rcb3')};
function bind3u(on){on('[data-ttl]',b=>{S.ttl=b.dataset.ttl;save();draw()})}

/* ===== v3-v：운명의 저울（12/18 案。参考：姫狩りの LAW/CHAOS・ランスの幸／不幸の札）=====
   結末は確定どおり（真エンド＋ゲームオーバー 3。ヒロイン個別の結末はない【確 12/11・12/15】）。新しい結末は作らない。
   ここは「今どちらへ傾いているか」を見せるだけ：카르마（協会の目）／작위の階段（真エンド）／공격성（魔王）。
   増減は core の gmv が理由つきで S.gl に残す。50・80 を越えた瞬間は赤い帯。 */
const FATE3={
 karma:{nm:'카르마',sub:'협회의 눈',ic:'skull',end:'협회의 총공격 — 마왕이 직접 나서 전부 죽이고 지상을 지배한다',up:['협회에 팔기 (경매 · VVIP · 장기 · 납품)','대여 · 대회 · 판결 전시회','약탈'],dn:['하루가 지날 때마다 −1'],w50:'협회가 던전을 의심하기 시작했다',w80:'협회 토벌대가 움직인다 — 협회 쪽 출구를 잠시 끊어라'},
 aggr:{nm:'공격성',sub:'마왕',ic:'flame',end:'마왕이 인간계로 나간다 — 인류는 가축이 되고, 간수장은 그냥 간수로 남는다',up:['공물을 바칠 때','집단 처분'],dn:['사흘마다 −1','여마족을 마왕 전속으로 보내기'],w50:'마왕이 지루해하기 시작했다',w80:'마왕이 옥좌에서 일어서려 한다 — 공물을 줄여라'}};
function fBar(v){return `<div class="fb3"><i style="width:${Math.min(100,v)}%" class="${v>=80?'r':v>=50?'y':''}"></i><s style="left:50%"></s><s style="left:80%"></s></div>`}
V3P.fate3=()=>{const T=CFG.titles,gl=(S.gl||[]).slice(-12).reverse(),col=k=>{const F=FATE3[k],v=S[k]||0;
  return `<div class="fc3 ${v>=80?'hot':''}"><small>${F.sub}</small><h2>${ic(F.ic,18)} ${F.nm} <b class="n">${Math.round(v)}</b><i>/ 100</i></h2>${fBar(v)}
   <div class="fe3"><small>100이 되면</small><p>${F.end}</p></div>
   <div class="fu3"><small>오르는 일</small>${F.up.map(t=>`<p>▲ ${t}</p>`).join('')}<small>내리는 일</small>${F.dn.map(t=>`<p>▼ ${t}</p>`).join('')}</div></div>`};
 return box3(`<div class="ft3">${xbtn('data-pp=""')}<div class="wkh"><h1>운명의 저울</h1><span class="n">어느 쪽으로도 넘치지 않게 — 작위를 끝까지 올려 마왕을 쓰러뜨린다</span></div>
 <div class="fg3">${col('karma')}
  <div class="fm3" style="background-image:url(${BGI('BG42')})"><div class="fms"></div><small>진짜 결말</small><h2>마왕을 쓰러뜨린다</h2><p>간수장이 던전의 주인이 된다. 협회의 사자가 다시 찾아와 고개를 숙인다.</p>
   <ol class="fst">${T.map((t,i)=>`<li class="${i<S.title?'d':i===S.title?'n':''}">${t}</li>`).join('')}</ol>
   <p class="fnx">지금 <b>${T[S.title]}</b>${S.title<T.length-1?` — 다음 <b>${T[S.title+1]}</b>`:''}</p></div>
  ${col('aggr')}</div>
 <div class="fl3"><small>최근 변화</small>${gl.length?gl.map(([d,k,n,w])=>`<p><span class="n">${md(d)}</span><b class="${n>0?'up':'dn'}">${FATE3[k].nm} ${n>0?'+':''}${n}</b><em>${w}</em></p>`).join(''):'<p><em>아직 없음</em></p>'}</div></div>`,'ftb3')};
/* 50・80 を越えた瞬間の知らせ（下がって戻った時はもう一度出す） */
function fateTick(){if(!S||S.over)return;S.gw=S.gw||{karma:0,aggr:0};let ch=0;['karma','aggr'].forEach(k=>{const v=S[k]||0,b=v>=80?2:v>=50?1:0;if(b>S.gw[k]){const F=FATE3[k];tnPush(`<small>${F.nm} ${b===2?80:50} 돌파</small><b>${b===2?F.w80:F.w50}</b><em>운명의 저울</em>`,'warn',5200)}if(b!==S.gw[k]){S.gw[k]=b;ch=1}});if(ch)save()}

/* ===== v3-w：혹사の見える所（12/18 案。core の owDay／owM）=====
   쓴 날が続くと札：지침（2 日）→ 혹사 n일（3 日〜。정신 −2/日・대여 수입 −n%）。쉬면 내려간다（숙소なら 내구 회복）。 */
function owTag(u){const o=(u&&u.ow)||0;if(o<2)return '';const m=Math.round((1-C.owM(u))*100);return o>=3?`<em class="ow3 r" title="정신 −2/일 · 대여 수입 −${m}% · 휴식 시 감소">혹사 ${o}일</em>`:`<em class="ow3" title="내일도 쓰면 혹사 — 정신이 깎이고 대여 값이 내려간다">지침</em>`}
function owLine(u){const o=(u&&u.ow)||0;if(o<2)return '';const m=Math.round((1-C.owM(u))*100);return `<div class="owl3 ${o>=3?'r':''}">${o>=3?`<b>혹사 ${o}일째</b> 정신 −2/일 · 대여 수입 −${m}%`:'<b>지침</b> 혹사 임박'} · 휴식 시 회복${S.dorm.includes(u)?' (숙소에서 쉬면 내구 회복)':''}</div>`}
/* 12/18 案：복종の段ごとに開く物（data/acts.js の stage）。조련室の階段・段が上がった時の見せ場 */
function stLad(u){const L=C.ACTS.stage||[],o=Math.round(u.obe||0),nxs=L.find(s=>s.open.some(x=>x.at>o)),nx=nxs?nxs.open.filter(x=>x.at>o):[];
 return `<div class="sl3">${L.map(s=>{const k=s.open.filter(x=>o>=x.at).length;return `<span class="slc ${k===s.open.length?'on':k?'cur':''}" title="${s.open.map(x=>(o>=x.at?'✓ ':x.at+' ')+x.t).join('\n')}"><b>${s.nm}</b><i class="n">${k}/${s.open.length}</i></span>`}).join('<em class="sla">›</em>')}
 <span class="sln">${nx.length?`다음 <b class="n">${nx[0].at}</b> — ${nx.slice(0,2).map(x=>x.t).join(' · ')}${nx.length>2?` 외 ${nx.length-2}`:''}`:'전부 열렸다'}</span></div>`}
function stOpen(nm){const s=(C.ACTS.stage||[]).find(x=>x.nm===nm);return s?`<ul class="so3">${s.open.map(x=>`<li>${x.t}</li>`).join('')}</ul>`:''}
/* 12/18 案：일정（参考：監獄戦艦＝期限の中で仕上げる）。期限は既にある物（작위전・상납・대회・보름달・암시장・매복）を 1 列に並べるだけ */
function dday3(){const foe=CFG.foes[Math.min(S.title,4)],mleft=30-(S.day-1)%30,cd=C.contestOn(S)?0:10-S.day%10,L=[];
 L.push(S.pending?{d:0,t:'습격 — 방어전',r:1,a:'data-go="war"'}:S.stage===1?{d:0,t:foe[1]+' 침공 가능',a:'data-go="war"'}:{d:S.raidD,t:foe[0]+' 작위전',r:S.raidD<=7,a:'data-go="war"'});
 if(S.duel){const dq=C.duelQuote(S);L.push({d:dq.d,t:dq.k==='lord'?'마왕 등판':'협회 총공격',r:1,a:'data-pp="duel"'})}
 L.push({d:mleft,t:`마왕 상납 ${C.quotaNeed(S)}마리`,r:mleft<=5});{const lv=C.levyQuote(S);if(lv.n)L.push({d:mleft,t:`공출 ${lv.n}마리`,a:'data-go="world"'})}
 L.push({d:cd,t:'협회 대회',a:'data-go="assoc"'});
 if(S.me&&S.me.lv>=5)L.push({d:Math.max(0,S.moonD),t:'보름달'});
 L.push({d:5-(S.day-1)%5,t:'암시장 새 물건',a:'data-go="bm"'});
 return `<div class="dd3"><small>일정</small>${L.sort((a,b)=>a.d-b.d).map(x=>`<button class="ddr ${x.r?'r':''}" ${x.a||'disabled'}><b class="n">${x.d?'D-'+x.d:'오늘'}</b><span>${x.t}</span></button>`).join('')}</div>`}
/* 12/18 案：난이도（【確】쉬움／중급／고급）を序章の前に選ぶ。core の DIFF／setDiff */
V3P.diff=()=>{const D=C.DIFF,base=C.DIFF[S.diff||'normal'];
 const row=(lb,v)=>`<p><span>${lb}</span><b class="n">${v}</b></p>`;
 return box3(`<div class="df3"><div class="wkh"><h1>난이도</h1><span class="n">변경 불가</span></div><div class="dfg">${Object.entries(D).map(([k,d])=>`<button class="dfc ${k}" data-diff="${k}"><b>${d.nm}</b><em>${d.note}</em>
  ${row('시작 자금',N(Math.round(S.gold/base.gold*d.gold))+' G')}${row('첫 작위전까지',Math.round(30*d.raid)+'일')}${row('적 군세','×'+d.foe)}${row('마왕 상납','×'+d.quota)}${row('카르마 · 공격성 오름','×'+d.gauge)}</button>`).join('')}</div></div>`,'dfb3',' ')};
/* 章の始まりを自動で残す（승급ごと）。ゲームオーバーで「이 장 처음부터」 */
const CHK=()=>KEY+'_ch';
function chSnap(){if(!S||S.over||!S.diff||(S.pro||0)<3||S.chT===S.title)return;if(EMB||q.get('t')||q.get('w')||q.get('tut')||NEW1||FL1)return;S.chT=S.title;S.chD=S.day;try{localStorage.setItem(CHK(),JSON.stringify(S))}catch(e){}}
function chGet(){try{return JSON.parse(localStorage.getItem(CHK())||'null')}catch(e){return null}}
function chBtn(){const c=chGet();return c&&S&&S.over&&(!C.RB_ON||S.diff==='easy')?`<button class="btn" id="mretry" style="margin-top:8px;min-width:200px">장 재시작 — ${CFG.titles[c.title]} · ${md(c.day)}</button>`:''}
/* 12/18 ユーザー「존나 어렵게 해서 환생도」：끝の窓（죽음・엔딩）に「환생」。장 처음부터は 쉬움 だけ */
function ngBtn(){if(!C.RB_ON)return S&&S.won?`<button class="btn m" id="mng" style="margin-top:8px;min-width:200px">${(S.ng||0)+2}회차 시작</button><p class="dd" style="font-size:12px;margin-top:6px">계승: 도감 · 회상 · 칭호 · 간수장 Lv 절반 / 초기화: 히로인 · 작위 / 적 군세 +20%</p>`:'';if(!S||!S.over)return '';const g=C.rbGain(S),t=S.rbGot?S.rbGot.t:g.t;return `<button class="btn m rb3b" data-pp="rb3" style="margin-top:8px;min-width:200px">환생 — 혼 +${t}</button>`}
/* 영혼이 묶인 아이（복종 ≥ 閾値の 네임드）から、함께 환생する子を選ぶ。心はそのまま・体は新しい */
function soulPick(){const L=C.soulList(S),mx=C.soulMax(S),thr=C.soulThr(S);if(!S.rbKeep)S.rbKeep=[...L].sort((a,b)=>b.obe-a.obe).slice(0,mx).map(u=>u.u);const K=new Set(S.rbKeep);
 return `<div class="sp3"><div class="sph"><small>함께 환생하는 아이</small><b class="n">${K.size} / ${mx}</b></div>${L.length?`<div class="spl">${L.map(u=>`<button class="spc ${K.has(u.u)?'on':''}" data-rbkeep="${u.u}"><img src="${P(u.id)}" alt=""><b>${u.nm}</b><i class="n">복종 ${u.obe}</i></button>`).join('')}</div>`:`<p class="dd" style="font-size:12px">영혼이 묶인 아이가 없다 — 네임드를 복종 ${thr}(${thr>=80?'절대':'순종'})까지 길들이면 영혼이 묶인다</p>`}
  <p class="dd" style="font-size:11px">마음은 그대로 (복종 · 호감 · 전투 능력 · 성격) · 몸은 새것 (개발 0 · 처녀도 돌아온다)</p></div>`}
V3P.rb3=()=>{if(!S||!S.over)return '';const g=C.rbOpen(S),R=S.rb;save();
 return box3(`<div class="rb3"><div class="rbl"><small>이번 생</small><h1>${S.won?'마왕이 되었다':'여기서 끝났다'}</h1><p class="dd">${CFG.titles[S.title]} · ${S.day}일 · ${C.DIFF[S.diff]?C.DIFF[S.diff].nm:'기본'}</p>
  ${g.L.map(([a,b])=>`<p class="rbr"><span>${a}</span><b class="n">+${b}</b></p>`).join('')}${g.m!==1?`<p class="rbr"><span>난이도</span><b class="n">×${g.m}</b></p>`:''}<p class="rbr t"><span>얻은 혼</span><b class="n">+${g.t}</b></p>
  ${soulPick()}<p class="dd" style="margin-top:auto;font-size:11.5px">가지고 가는 것 — 도감 · 회상 · 칭호 · 기록 · 혼의 강화 · 영혼이 묶인 아이. 그 밖의 히로인 · 작위 · 돈 · 부대는 처음부터.</p></div>
  <div class="rbm"><div class="wkh"><h1>계승 트리</h1><span class="dd" style="font-size:12px">앞의 강화를 올리면 다음이 열린다</span><b class="n rbp">혼 ${R.pts}</b></div><div class="rbt">${Object.entries(C.RBB).map(([br,bn])=>{const K=Object.entries(C.RB).filter(([k,x])=>x.br===br),T=[...new Set(K.map(([k,x])=>x.t))].sort();
   return `<div class="rbcol"><h3>${bn}</h3>${T.map(t=>`<div class="rbtier">${K.filter(([k,x])=>x.t===t).map(([k,x])=>{const L=C.rbL(S,k),mx=L>=x.max,ok=C.rbReq(S,k),c=C.rbCost(S,k),lk=!ok;
    return `<button class="rbc ${mx?'mx':''} ${lk?'lk':''} ${!mx&&ok&&R.pts<c?'off':''} ${L?'has':''}" ${mx||lk?'disabled':`data-rbbuy="${k}"`} title="${x.fx}"><b>${x.nm}</b><em>${lk?`🔒 ${C.RB[x.req[0]].nm} Lv ${x.req[1]}`:x.fx}</em><span class="rbd">${'◆'.repeat(L)}${'◇'.repeat(x.max-L)}</span><i class="n">${mx?'최대':lk?'':c+' 혼'}</i></button>`}).join('')}</div>`).join('<i class="rbln"></i>')}</div>`}).join('')}</div>
  <button class="btn m" data-rbgo="1" style="margin-top:12px">환생한다 — ${(R.n||0)+1}번째</button></div></div>`,'rbx3',' ')};
function bind3w(on){on('#mng',()=>{S=C.ngPlus(GD,S);modal=null;dp=null;cut=null;save();draw()});on('[data-rbkeep]',b=>{const id=+b.dataset.rbkeep,K=S.rbKeep||[];if(K.includes(id))S.rbKeep=K.filter(x=>x!==id);else if(K.length<C.soulMax(S))S.rbKeep=[...K,id];else toast='영혼 그릇이 가득 찼다';save();draw()});on('[data-rbbuy]',b=>{const r=C.rbBuy(S,b.dataset.rbbuy);if(!r.ok&&r.msg)toast=r.msg;save();draw()});on('[data-rbgo]',()=>{S=C.rebirth(GD,S);modal=null;dp=null;cut=null;save();draw()});on('[data-diff]',b=>{C.setDiff(S,b.dataset.diff);dp=null;save();draw()});on('#mretry',()=>{const c=chGet();if(!c)return;S=c;modal=null;dp=null;cut=null;save();draw()})}

/* ===== v3-x：지상 습격の「표적」（12/18 ユーザー「습격에 합치기」。core の AIM／aimOk）=====
   お金を足すと、捕まえる中の 1 匹の等級を約束。지목＝図鑑の影から選んだ 네임드。待ち時間は無い（放置型ではない【確 12/18】）。
   入口：지상 습격の窓の帯・図鑑の頭（지목）。 */
let sorAim={k:'',hid:null};
function aimRow(){const A=C.AIM,F=C.aimFree(S,GD),h=sorAim.hid&&GD.heroines.find(x=>x.id===sorAim.hid);
 const chip=(k,lb,g)=>{const no=k&&S.gold<g?'off':'';return `<button class="aic ${sorAim.k===k?'on':''} ${no}" data-aim="${k}">${lb}${g?`<i class="n">+${N(g)} G</i>`:''}</button>`};
 return `<div class="ai3"><small>표적</small>${chip('','무작위',0)}${chip('r3','범용 고급 이상',C.aimG(S,'r3'))}${F.length?chip('b','네임드',C.aimG(S,'b')):''}${F.length?`<button class="aic ${sorAim.k==='pin'?'on':''} ${S.gold<C.aimG(S,'pin')?'off':''}" data-pp="aim3">${h?`<img src="${P(h.id)}" alt="">${h.name}`:'지목…'}<i class="n">+${N(C.aimG(S,'pin'))} G</i></button>`:''}
  <em>${sorAim.k?`확정 포획 <b>${sorAim.k==='pin'&&h?h.name:A[sorAim.k].nm}</b> · 약탈지 선택`:'등급 무작위'}</em></div>`}
V3P.aim3=()=>{const F=C.aimFree(S,GD).slice().sort((a,b)=>!!(S.dex||{})[a.id]-!!(S.dex||{})[b.id]);
 return box3(`<div class="am3">${xbtn('data-pp="sor"')}<div class="wkh"><h1>지목 — 표적 네임드</h1><span class="n">약탈 시 확정 포획 · +${N(C.aimG(S,'pin'))} G</span><button class="b3i" data-pp="sor">약탈로</button></div>
  <div class="apg">${F.map(h=>{const m=!!(S.dex||{})[h.id];return `<button class="apn ${m?'':'unk'} ${sorAim.hid===h.id?'on':''}" data-aimpin="${h.id}"><img src="${P(h.id)}" alt="" loading="lazy"><b>${h.name}</b>${m?'':'<em>못 만남</em>'}</button>`}).join('')||'<em>남은 네임드가 없다</em>'}</div></div>`,'amb3b')};
function bind3x(on){on('[data-aim]',b=>{sorAim={k:b.dataset.aim,hid:null};draw()});on('[data-aimpin]',b=>{sorAim={k:'pin',hid:b.dataset.aimpin};dp={t:'sor',s:'',a:''};draw()})}

/* ===== v3-y：부임 과제（12/18 案・ユーザー「最初の戦いで遊び方を覚えさせる」の続き。企画_クライアント版の進め方「最初の 1 時間を一本に」）=====
   始まりの戦いのあと、家の右列のいちばん上に 1 枚。楽しみの順：맛보기 → 숙소 → 길들이기 → 쓰기 → 하루 → 작위전。
   今の段の「가기」でその画面を開き、押す所を光らせる。状態を見て自動で ✓、小さなご褒美。全部終われば消える。台帳＝G1（1 行足せば増える） */
const G1=[
 {id:'use',nm:'첫 시식',why:'처녀 상실 · 회상 개방',done:S=>(S.cntA||{}).use>0,rw:200,
  go:()=>{const u=S.jail.find(x=>!x.useN)||S.jail[0];if(!u)return;cur='hub';dp=null;jsel=u.u;hfile=0;jstep='use'},hi:'[data-use]'},
 {id:'dorm',nm:'숙소 배정',why:'숙소 → 조련 · 별동대',done:S=>S.dorm.length>0,rw:200,
  go:()=>{const u=S.jail.find(x=>x.t==='b'||x.t==='g')||S.jail[0];if(!u)return;cur='hub';dp=null;jsel=u.u;hfile=0;jstep='file'},hi:'[data-do="dorm"]'},
 {id:'cond',nm:'첫 조련',why:'마무리 선택 · 복종 상승',done:S=>(S.cntA||{}).cond>0,rw:200,
  go:()=>{const u=S.dorm[0];if(!u)return;cur='dorm';dsel=u.u;dp={t:'d',s:'cond',a:''}},hi:'.cc3:not(.off)'},
 {id:'use2',nm:'첫 출하',why:'범용 → 고기 · 마물 먹이',done:S=>['meat','eaten','ship','organ','mass','cook'].some(k=>C.TT.REC[k].get(S)>0),rw:300,
  go:()=>{const u=S.jail.find(x=>x.t!=='b'&&x.t!=='g')||S.jail[0];if(!u)return;cur='hub';dp=null;jsel=u.u;hfile=0;jstep='meat'},hi:'[data-mp]'},
 {id:'day',nm:'하루 경과',why:'×16 · 입하 · 결산',done:S=>S.day>=2,rw:0,
  go:()=>{cur='hub';dp=null;spd=16;toast='시계 ×16'},hi:'[data-spd="16"]'},
 {id:'war',nm:'작위전 정찰',why:'적 군세 확인 · D-30',done:S=>!!(S.g1||{}).war,rw:0,
  go:()=>{cur='deck';dp=null},hi:'[data-s="deck"]'}];
function g1Tick(){if(!S||S.over||(S.pro||0)<3||!S.tut||(C.RB_ON&&!S.rb))return;S.g1=S.g1||{};if(cur==='war'||cur==='deck')S.g1.war=1;if(S.g1.end)return;let ch=0;
 G1.forEach(g=>{if(!S.g1['d_'+g.id]&&g.done(S)){S.g1['d_'+g.id]=1;ch=1;if(g.rw)S.gold+=g.rw;if(g.id==='day')spd=1;if(typeof tnPush==='function')tnPush(`<small>부임 과제</small><b>${g.nm} ✓</b><em>${g.rw?'+'+N(g.rw)+' G':''}</em>`)}});
 if(G1.every(g=>S.g1['d_'+g.id])){S.g1.end=1;ch=1;if(typeof tnPush==='function')tnPush('<small>부임 과제</small><b>완료</b><em>의뢰 · 작위전 · 도감</em>','',5200)}
 if(ch)save()}
function guide3(){if(!S||!S.tut||(C.RB_ON&&!S.rb)||(S.pro||0)<3||(S.g1||{}).end)return '';const d=g=>!!(S.g1||{})['d_'+g.id],cu=G1.find(g=>!d(g)),n=G1.filter(d).length;if(!cu)return '';
 return `<div class="gd3"><div class="gdh"><small>부임 과제</small><b class="n">${n} / ${G1.length}</b></div>
  <div class="gdc"><b>${cu.nm}</b><em>${cu.why}</em><button class="btn m" data-g1go="${cu.id}">이동</button></div>
  <div class="gdl">${G1.map(g=>`<i class="${d(g)?'ok':g===cu?'cu':''}" title="${g.nm}">${d(g)?'✓':''}</i>`).join('')}</div></div>`}
/* どの画面でも右下に浮かべる（家の列だけだと、段を終えて別の画面にいる時に次が見えない）。押す所を光らせる（描いたあと） */
function g1Hi(){let f=document.getElementById('gd3f');const h=(cut||modal||(typeof sc!=='undefined'&&sc))?'':guide3();if(!h){if(f)f.remove();return}
 if(!f){f=document.createElement('div');f.id='gd3f';document.body.appendChild(f)}f.innerHTML=h;const b=f.querySelector('[data-g1go]');if(b)b.onclick=()=>{const g=G1.find(x=>x.id===b.dataset.g1go);if(g){g.go();draw()}};
 if(!S||!S.g1||S.g1.end)return;const cu=G1.find(g=>!S.g1['d_'+g.id]);if(!cu)return;setTimeout(()=>{document.querySelectorAll('.gd-hi').forEach(e=>e.classList.remove('gd-hi'));const e=document.querySelector(cu.hi);if(e)e.classList.add('gd-hi')},30)}
function bind3y(on){on('[data-g1go]',b=>{const g=G1.find(x=>x.id===b.dataset.g1go);if(g){g.go();draw()}})}

/* 12/21 つながりの帯（企画_画面の組み直し_1221 §1）：재고 ▶ 난로 ▶ 숙소 ▶ 덱 ▶ 다음 전투。物→人→덱→戦い をいつも見せる。足りない所だけ赤。 */
function lnk3(){if(!S||cur==='title'||S.B||S.over)return'';try{
 const o=C.penN(S,'o'),gen=(typeof GENT!=='undefined'?GENT:['r1','r2','r3']).reduce((a,t)=>a+C.penN(S,t),0);
 const w=C.isWinter(S),left=C.stoveLeft?C.stoveLeft(S):0,yd=((S.day-1)%360)+1,toW=271-yd;
 const stove=w?[`겨울 · 연료 <b>${left}일분</b>`,left<=0]:toW<=30?[`겨울까지 <b>${toW}일</b> · 연료 <b>${left}일분</b>`,left<=0]:null;
 const seat=C.dLvOf?C.dLvOf(S).seat:0,top=S.dorm.filter(u=>C.conq&&C.conq(u)>=80).length;
 const D=C.deckOf(S),ids=['f','b','r'].flatMap(k=>D[k]).map(id=>(S.dorm.find(u=>u.u===id)||{}).id).filter(Boolean);
 let dk=`별동대 <b>${ids.length}명</b>`;const K=window.SKL;if(K&&K.facStage&&ids.length){const f=K.facStage(ids).filter(x=>x.n>=2).sort((a,b)=>b.n-a.n)[0];if(f)dk=`${f.nm} <b>${f.n} / ${f.max}</b>`}
 const P=[['jail',`재고 <b>소모품 ${N(o)} · 범용 ${N(gen)}</b> · 감옥 <b>${S.jail.length}</b>`,0],stove&&['jail',stove[0],stove[1]],['dorm',`숙소 <b>${S.dorm.length}${seat?' / '+seat:''}</b>${top?` · 마음까지 <b>${top}</b>`:''}`,0],['deck',dk,!ids.length],['war',S.stage===1?'<b>침공 가능</b>':`다음 전투 <b>D-${S.raidD}</b>`,S.raidD<=3&&S.stage!==1]].filter(Boolean);
 return `<div class="lnk3">${P.map(([g,t,h])=>`<button data-go="${g}" class="${h?'hot':''}${cur===g?' on':''}">${t}</button>`).join('<i>▶</i>')}</div>`}catch(e){return''}}

/* ===== v3-z2：쇼장・연회（12/22）。規則は core.js HALL／HSHOW／EXEC／hall*・trip*・gala*。企画_ショー場.md
   ユーザー「간수가 인간세계에 쇼장을 만들어서 운영」「초대장도 발송하고, 협회 간부별로 좋아하는 스타일이 있게」「초대한 간부들이 만족을 하면 성공」
   窓は 3 枚：쇼（客席＋간부）／연회（こちらが開く。간부 の 만족 で決まる）／출장（간부 の屋敷へ 1 匹。비용 無し） ===== */
let hsk='mast',hsu=null,htab='show',hinv=[],gk='mast',gitems=[],gsel=null,gdeny=0,ginv=[],tsu=null;
const PKS={mast:'자위',beast:'교배',choke:'교살',feast:'주요리',cut:'개복',grill:'초벌구이',sale:'경매'},GKS=['mast','beast','choke','cut','feast','grill','sale'],EXFAV={},SATC=['r','','k','g'];Object.keys(C.EXEC).forEach(e=>{EXFAV[C.EXEC[e].pk]=e});
const EXLIKES=[...new Set(Object.values(C.EXEC).flatMap(E=>E.like))],hpc=x=>{const v=Math.round(x*100);return (v>0?'+':v<0?'−':'')+N(Math.abs(v))+'%'},hq=(v,l,c)=>`<span class="lbq"><b class="n ${c||''}">${v}</b><small>${l}</small></span>`;
/* その子・その演目の絵の並び（無ければ空） */
function hallSeq(u,k){const X=C.HSHOW[k],h=GD.heroines.find(x=>x.id===u.id),cg=(h&&h.cg)||{};let L=[];
 const A=[...new Set(X.gen.flatMap(g=>cg[g]||[]))],pick=W=>(W||[]).filter(c=>A.includes(c));
 if(X.cg2){const b=u.breed||{},zs=(b.hrs||0)>(b.dog||0),a1=pick(zs?X.cg2:X.cg);L=a1.length?a1:pick(zs?X.cg:X.cg2)}   /* 말과 더 많이 붙인 子는 말 쪽 */
 else L=pick(X.cg);
 return L.map(c=>`cg/${u.id}/${c}.webp`)}
const hallPic=(u,k)=>hallSeq(u,k)[0]||anyCG(u.id,C.HSHOW[k].gen)||P(u.id);
const pick3=L=>L.length<=3?L:[L[0],L[Math.floor(L.length/2)],L[L.length-1]];
/* 간부 が手を出す時の絵・台詞。絵は今ある分だけ（organ＝腹を割く／strangle／auction の市） */
const HEVCG={cut:['SK_org3_what','SK_org4_scream','SK_org5_dead'],choke:['ST_d1_tight','ST_d1b_struggle','ST_d2_fade','ST_d3_dead'],buy:['SL2_market']},
 HEVSAY={fin:'「저 아이, 내가 사겠네. 값은 넉넉히 쳐 주지.」',chair:'「저 아이를 사고 싶군. 얼마면 되겠나.」',sec:'「저년, 배 한번 갈라 봐라. 속이 실한지 보자.」',insp:'「저년, 목 한번 졸라 봐라. 죽는 걸 보고 싶군.」'},
 HEVEND={cut:'그 자리에서 배를 갈랐다.',choke:'그 자리에서 숨이 끊겼다.',buy:'끝나기 전에 팔려 갔다.',worn:'도중에 쓰러져 일어나지 못했다.'},
 TRIPSAY={fin:'「재무이사께서 별장에 손님을 모으셨습니다. 볼 만한 아이를 하나 보내 달라고 하십니다.」',sec:'「사무총장께서 만찬회를 여십니다. 상에 올릴 것을 하나 보내 달라고 하십니다.」',insp:'「감찰국장께서 야회를 여십니다. 목을 조를 아이를 하나 보내 달라고 하십니다.」',chair:'「협회장께서 저택에서 연회를 여십니다. 짐승과 붙일 아이를 하나 보내라고 하십니다.」'};
/* 간부 の顔：絵が有る人だけ（無い間は頭文字の丸・場面では顔の 1 枚を飛ばす） */
const exFace=e=>C.EXEC[e].img?NPCI(C.EXEC[e].img):'';
function hevSeq(u,kind){const h=GD.heroines.find(x=>x.id===u.id),A=Object.values((h&&h.cg)||{}).flat();return (HEVCG[kind]||[]).filter(c=>A.includes(c)).map(c=>`cg/${u.id}/${c}.webp`)}
let hevForce=null;   /* 検査用：?hev=buy|cut|choke|none */
/* 手を出された時の場面の続き：간부 の顔 → その絵。戻り＝{seq,tt,line,chip} */
function hevCut(u,ev){if(!ev)return null;if(ev.t==='worn')return{seq:[],tt:[],line:HEVEND.worn,chip:['과로','처분','r']};if(ev.t==='pass')return{seq:[],tt:[],line:'경매는 유찰됐다.',chip:['경매','유찰','r']};if(ev.t==='deny')return{seq:[],tt:[],line:`${ev.who}의 요구를 거절했다.`,chip:[`${ev.who} 요구`,'거절','r']};if(ev.t==='sale')return{seq:[],tt:[],line:`${ev.who}에게 낙찰됐다.`,chip:[`${ev.who} 낙찰${ev.riv?' · 경합':''}`,'+'+N(ev.g)+' G','g']};const kind=ev.t==='buy'?'buy':ev.k,say=`${ev.who} ${HEVSAY[ev.by]}`,fc=exFace(ev.by),seq=[...(fc?[fc]:[]),...hevSeq(u,kind)];
 return{seq,tt:seq.map(()=>say),say,line:HEVEND[kind],chip:[`${ev.who} ${ev.t==='buy'?'매입':'요구 · '+ev.nm}`,'+'+N(ev.g)+' G','g']}}
/* 協会の画面の札（使者の申し出の後だけ出る） */
function hallTile(){const H=C.hallOf(S);if(!H)return[];return[{k:'hall',nm:'쇼장',img:BGI('BG38'),pp:'hall',free:1,nosel:1,tag:C.tripOf(S)?'의뢰':'',st:H.L?`${H.L.nm} · 쇼 ${H.n} · 연회 ${H.gn}`:'개장 전'}]}
/* 使者の申し出（関係 40・1 回だけ）／출장 の 의뢰 が来た時 */
/* 使者を断って粉砕機へ（12/22 ユーザー「거절하고 사자 갈아버리는 것도 추가하고」）。申し出・의뢰 の場面に 수락／거절、쇼장 の窓（개장 前）と 출장 の窓にも 거절。規則は core.js envGrind。
   분쇄기 の絵は ① の分だけ有る（t6grind）。密約の後の窓口は ②・③ なので 今は顔の 1 枚（絵は 素材リクエスト.md に依頼。届いたら ENVGRCG に名前を入れるだけ） */
const ENVGRCG={1:['t6grind_1_calf','t6grind_2_faint','t6grind_3_dead'],2:[],3:[]},ENVLOOK=['look_1','look_2d','look_3a'];
const envNoAct=what=>[['수락',what==='hall'?'쇼장':'출장','data-cutok="1"'],['거절',`분쇄기 · 관계 −${C.ENVGR.rel}`,`data-envno="${what}"`]];
const envNoBtn=what=>`<button class="btn eno" data-envno="${what}"><b>거절</b><small class="n">분쇄기 · 관계 −${C.ENVGR.rel}</small></button>`;
function envNo(what){const r=C.envGrind(S,what);if(!r.ok)return r;const seq=[ENVLOOK[r.v-1],...(ENVGRCG[r.v]||[])].map(EVI);dp=null;
 cut={img:seq[0],lb:'헌터 협회 · 분쇄기',t:'협회의 사자',l:[what==='hall'?'쇼장 제의를 거절하고 분쇄기로 보냈다.':'출장 의뢰를 거절하고 분쇄기로 보냈다.'],res:[['관계','−'+C.ENVGR.rel,'r'],['고블린','+'+r.gob,'k'],['카르마','+'+r.karma,'r'],['다음 사자','D-'+r.d,'']]};if(seq.length>1)cut.seq=seq;return r}
function hallIntro(){if(!S||cut||dp||S.over||cur==='title')return;const n=C.hallNews(S);if(!n){tripIntro();return}
 cut={img:ENVI(),lb:'헌터 협회 · 지상',t:n.who,l:['「협회의 답을 가져왔습니다. 납품만 받기엔 아깝다고, 지상에 무대를 하나 내 드리겠다고 하십니다.」','「장소는 협회가 댑니다. 누구를 부르고 무엇을 올릴지는 이쪽에서 정하시면 됩니다.」','「객석 수입의 3할은 협회 몫입니다.」'],res:[['쇼장','열림','k']],acts:envNoAct('hall')};save()}
function tripIntro(){const t=C.tripOf(S);if(!t||!t.isNew)return;t.isNew=0;const E=C.EXEC[t.host],X=C.HSHOW[t.k];
 cut={img:ENVI(),lb:'헌터 협회 · 연회 출장',t:'협회의 사자',l:[TRIPSAY[t.host]],res:[['주최',E.nm,'g'],['의뢰',X.dish||X.nm,'k'],['취향',E.like.join(' · '),''],['기한',(t.due-S.day+1)+'일',''],...(t.nameNm?[['지명',t.nameNm,'g']]:[])],acts:envNoAct('trip')};save()}
const hallLad=H=>`<div class="hlad">${C.HALL.map((L,i)=>`<span class="${i<H.lv?'on':i===H.lv?'nx':''}"><b>${L.nm}</b><small class="n">객석 ${L.seat} · 초대 ${C.INVCAP[i]}</small><em class="n">${i<H.lv?'':N(L.g)+' G'}${i>=H.lv&&(S.rel||0)<L.rel?` · 관계 ${L.rel}`:''}</em></span>`).join('')}</div>`;
/* 간부 の札：顔・이름・취향（종목・스타일）・참석・초대장 の値・（出し物が有れば）만족 */
const exChip=(r,attr,cost,on,pat)=>{const E=C.EXEC[r.e];return `<button class="exc ${on?'on':''}" ${attr}="${r.e}">${E.img?`<img src="${NPCI(E.img)}" alt="">`:`<i class="exf">${E.nm[0]}</i>`}<b>${E.nm}</b>${cost==null?'':`<u class="n">${N(cost)} G</u>`}<span class="tz">${PKS[E.pk]} · ${E.like.join(' · ')}</span><span class="n ac">${cost==null?'':`<i>참석 ${Math.round(r.att*100)}%</i>`}${pat?`<i>체류 ${gmin(pat)}</i>`:''}${r.top!=null&&r.top>=0?`<em class="${SATC[r.lv]}">${C.SATL[r.lv].nm} ${r.sat}</em>`:''}</span></button>`};
/* 札に出す 스타일（간부 の 취향 に掛かる特性だけ） */
const htw=u=>{const T=C.traits(u).filter(t=>EXLIKES.includes(t));return T.length?`<em class="eq tw">${T.join(' · ')}</em>`:''};
const hcard=(x,attr,sel,val,cls,extra)=>`<button class="mc lbc ${sel?'sel':''}" ${attr}="${x.u}"><img src="${P(x.id)}" alt="" loading="lazy"><i class="ct ${T(x).cl}"></i>${htw(x)}${x.yan?'<em class="eq n hy">얀데레</em>':''}${extra||''}<span class="cn">${x.nm}</span><span class="cv n ${cls||''}">${val}</span></button>`;
const htabs=()=>`<div class="htab">${[['show','쇼'],['gala','연회'],['trip','출장']].map(([k,n])=>`<button class="${htab===k?'on':''}" data-htab="${k}">${n}${k==='trip'&&C.tripOf(S)?'<i></i>':''}</button>`).join('')}</div>`;
const hhead=H=>`${xbtn('data-pp=""')}<div class="mnh"><h1>쇼장</h1>${htabs()}<i class="sp"></i>${H.nx?`<button class="btn hup" data-hallup="1"><b>증축 · ${H.nx.nm}</b><small class="n ${S.gold<H.nx.g||(S.rel||0)<H.nx.rel?'r':''}">${N(H.nx.g)} G${(S.rel||0)<H.nx.rel?` · 관계 ${H.nx.rel}`:''}</small></button>`:''}</div>`;
const hleft=(img,sm,ttl,rows)=>`<div class="r3L"><img src="${img}" alt=""><div class="r3n"><small>${sm}</small><b>${ttl}</b>${rows.filter(Boolean).map(([a,b,c])=>`<div class="r3c"><span>${a}</span><b class="n ${c||''}">${b}</b></div>`).join('')}</div></div>`;
const hprac=(u,k)=>C.HSHOW[k].hp?['건강',Math.round(u.dur/u.durMax*100)+'%',u.dur<u.durMax*.75?'r':'']:['연습',C.hallPrac(u,C.HSHOW[k])+' / 5',C.hallPrac(u,C.HSHOW[k])?'':'r'];
/* ── 쇼：종목 と 1 匹、초대장。客席の수입＋간부 の 금일봉 ── */
function hallShowTab(H){const KS=Object.keys(C.HSHOW).filter(k=>!C.HSHOW[k].gala);if(!KS.includes(hsk))hsk=KS[0];const X=C.HSHOW[hsk],lockK=H.lv<X.lv;hinv=hinv.filter(e=>C.EXEC[e]).slice(-H.cap);
 const cand=C.hallCand(S).map(u=>[u,C.hallQuote(S,u,hsk,hinv)]).sort((a,b)=>(b[1].g+b[1].tip)-(a[1].g+a[1].tip)),sel=cand.find(x=>x[0].u===hsu)||null;if(!sel)hsu=null;const u=sel&&sel[0],q=sel&&sel[1];
 const rows=q?q.ex:C.EXK.map(e=>{const on=hinv.includes(e);return C.exRow(S,e,[],'show',C.exCome(S,e,on),on)});
 const progs=KS.map(k=>{const Pg=C.HSHOW[k],lk=H.lv<Pg.lv,ht=C.hallHeat(S,k);return `<button class="lbk hpk ${hsk===k?'on':''} ${lk?'lk':''}" data-hallk="${k}"><b>${Pg.nm}</b><span>${C.EXEC[EXFAV[k]].nm}</span>${lk?`<em>${ic('lock',12)}</em><span>${C.HALL[Pg.lv-1].nm}</span>`:`<span class="hht ${ht<1?'r':''}">열기 <i class="n">${Math.round(ht*100)}%</i></span>`}${Pg.die?'<span class="r">처분</span>':''}</button>`}).join('');
 const cards=cand.map(([x,y])=>hcard(x,'data-hallu',hsu===x.u,'+'+N(y.g+y.tip))).join('');
 return box3(`${hleft(u?hallPic(u,hsk):BGI('BG38'),'헌터 협회 · 지상',H.L.nm,[['관계',S.rel||0],['객석',H.L.seat],q&&['관객',`${q.aud} / ${q.seat}`,q.heat<1?'r':''],u&&hprac(u,hsk)])}
  <div class="r3R">${hhead(H)}
   <div class="lbks hpks">${progs}</div>
   <div class="exr">${rows.map(r=>exChip(r,'data-hinv',C.invG(S,r.e,'show'),hinv.includes(r.e))).join('')}</div>
   <div class="mcs mnl">${cards||'<i class="none3">—</i>'}</div>
   <div class="row3 mng">${q?`${hq('+'+N(q.g),'수입','k')}${q.tip?hq('≈+'+N(q.tip),'금일봉','g'):''}${hq('−'+N(q.cost),'비용','r')}${hq(hpc(q.roi),'수익률',q.roi>=0?'k':'r')}${X.die||q.worn?hq('처분',q.worn?'과로':'귀환','r'):hq(Math.round(q.back*100)+'%','귀환',q.back<.9?'r':'k')}`:''}<i class="sp"></i><button class="btn m" ${u&&!lockK?`data-hallgo="${u.u}"`:'disabled'}><b>올린다</b>${q?`<small class="n">−${N(q.cost)} G</small>`:''}</button></div></div>`,'hall3')}
/* ── 연회：誰を呼び（초대장）、何を どの順に出すか（차림＝부품 を GALAN 個まで）。간부 は 1 つ見るたびに 기분 が動き、金を撒き、帰る。金は 간부 の 만족 から ──
   12/22 ユーザー「연회 과정도 좀 리얼하게 해서 다 부품화 한다음 조립 가능하고 몇시간인지」「연회등을 기획하는것도 재미요소고 거기에 유동적으로 고객들이 반응하게」
   차림 の札＝順番・分・부품・子・간부 ごとの 반응 の印（金＝70 点以上／白＝50 点以上／赤＝50 点未満／赤く塗り＝怒って 퇴장／薄い＝もう 귀가）。
   부품 を選んで子を押すと 後ろに付く。차림 の札を押すと その札を直す（부품・子の入れ替え／前へ・後ろへ・外す）。子の札の数字＝その子を そこに置いた時に 増える 순익 */
const gname=k=>C.HSHOW[k].dish||C.HSHOW[k].nm,gmin=m=>`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;
const galaP=L=>({items:(L||gitems).map(x=>({u:x.u,k:x.k})),inv:ginv,deny:gdeny});
const gmark=(e,re)=>`<i class="gm ${!re?'o':re.left?'x':re.s>=70?'g':re.s>=50?'':'r'}">${C.EXEC[e].nm[0]}</i>`;
function galaClean(H){const L=C.hallCand(S),seen=new Set();gitems=gitems.filter(x=>{const u=L.find(y=>y.u===x.u),X=C.HSHOW[x.k];if(!u||!X||seen.has(x.u)||H.lv<C.galaLv(X))return false;seen.add(x.u);return true}).slice(0,C.GALAN);if(gsel!=null&&gsel>=gitems.length)gsel=null;return L}
function hallGalaTab(H){if(!GKS.includes(gk))gk='mast';ginv=ginv.filter(e=>C.EXEC[e]).slice(-H.cap);const L=galaClean(H),q=C.galaQuote(S,galaP()),items=C.galaItems(S,galaP()),X=C.HSHOW[gk],lockK=H.lv<C.galaLv(X);
 const base=gsel!=null?gitems.filter((_,i)=>i!==gsel):gitems,at=gsel!=null?gsel:base.length,q0=gsel!=null?C.galaQuote(S,galaP(base)):q,full=gsel==null&&gitems.length>=C.GALAN,used=new Set(base.map(x=>x.u)),cu=gsel!=null?gitems[gsel]:gitems[gitems.length-1],pu=cu&&L.find(x=>x.u===cu.u);
 const cand=lockK?[]:L.filter(u=>!used.has(u.u)).map(u=>{if(full)return[u,null];const pl=base.slice();pl.splice(at,0,{u:u.u,k:gk});return[u,C.galaQuote(S,galaP(pl)).net-q0.net]}).sort((a,b)=>(b[1]||0)-(a[1]||0)||C.GRADEM[a[0].t]-C.GRADEM[b[0].t]);
 const chips=C.EXK.map(e=>{const on=ginv.includes(e);return exChip(C.exRow(S,e,items,'gala',C.exCome(S,e,1),on),'data-ginv',C.invG(S,e,'gala'),on,C.patOf(S,e,'gala'))}).join('');
 const slots=Array.from({length:C.GALAN},(_,i)=>{const it=q.items[i];if(!it)return `<span class="gsl em"><small class="n">${i+1}</small></span>`;const on=gsel===i;
  return `<span class="gsw"><button class="gsl ${on?'on':''}" data-gsel="${i}"><small class="n"><span>${i+1}<i> · ${it.min}분</i></span>${it.exp?`<u>+${N(it.exp)}</u>`:''}</small><b>${it.pn}</b><span class="gn">${it.nm}</span><span class="gre">${q.ex.map((r,j)=>gmark(r.e,it.re[j])).join('')}${it.die||it.worn?'<em>처분</em>':''}</span></button>${on?`<span class="gsm"><button data-gmv="-1" aria-label="앞으로">${ic('next',12)}</button><button data-gmv="1" aria-label="뒤로">${ic('next',12)}</button><button data-gdel="1" aria-label="뺀다">${ic('x',12)}</button></span>`:''}</span>`}).join('');
 const parts=GKS.map(k=>{const Pg=C.HSHOW[k],lk=H.lv<C.galaLv(Pg);return `<button class="gpk ${gk===k?'on':''} ${lk?'lk':''}" data-gk="${k}"><b>${gname(k)}</b><span class="n">${Pg.kind} · ${Pg.min}분</span>${lk?`<span class="gfan">${ic('lock',11)} ${C.HALL[C.galaLv(Pg)-1].nm}</span>`:`<span class="gfan">${C.EXK.filter(e=>C.exW(e,k)===3).map(e=>`<i class="gm g">${C.EXEC[e].nm[0]}</i>`).join('')}${C.EXK.filter(e=>C.exW(e,k)===0).map(e=>`<i class="gm r">${C.EXEC[e].nm[0]}</i>`).join('')}${Pg.die?'<em>처분</em>':''}</span>`}</button>`}).join('');
 const cards=cand.map(([x,d])=>hcard(x,'data-gu',!!(gsel!=null&&gitems[gsel]&&gitems[gsel].u===x.u),d==null?'가득':(d>=0?'+':'−')+N(Math.abs(Math.round(d))),d==null?'':d>=0?'k':'r')).join(''),has=q.inv.length&&q.n;
 return box3(`${hleft(pu?hallPic(pu,cu.k):BGI('BG38'),'헌터 협회 · 지상','연회',[['관계',S.rel||0],['초대',`${q.inv.length} / ${H.cap}`],['차림',`${q.n} / ${C.GALAN}`],['개최비',N(q.base)+' G'],pu&&gsel!=null&&hprac(pu,cu.k)])}
  <div class="r3R">${hhead(H)}
   <div class="exr">${chips}</div>
   <div class="gtl">${slots}</div>
   <div class="gpks">${parts}</div>
   <div class="mcs mnl">${cards||'<i class="none3">—</i>'}</div>
   <div class="row3 mng">${hq(gmin(q.min),'시간')}${hq('−'+N(q.cost),'비용','r')}${has?`${hq('≈+'+N(q.tip),q.sale?'수입':'금일봉','g')}${hq(hpc(q.roi),'수익률',q.roi>=0?'k':'r')}${hq(Math.round(q.pOk*100)+'%','성공',q.pOk>=.5?'k':'r')}`:''}${q.dead?hq(q.dead,'희생','r'):''}<button class="lbq lbt ${gdeny?'on':''}" data-gdeny="1"><b class="n ${gdeny?'r':''}">${gdeny?'거절':'수락'}</b><small>요구</small></button><i class="sp"></i><button class="btn m" data-galago="1"><b>개최</b><small class="n">−${N(q.cost)} G</small></button></div></div>`,'hall3')}
/* ── 출장：간부 の屋敷の宴へ 1 匹。비용 無し ── */
function hallTripTab(H){const t=C.tripOf(S),h=S.hall;
 if(!t)return box3(`${hleft(BGI('BG38'),'헌터 협회 · 지상','연회 출장',[['관계',S.rel||0],['출장',(H.tn||0)+'회']])}<div class="r3R">${hhead(H)}<div class="hl0"><p>의뢰 없음</p></div><div class="mcs mnl"></div><div class="row3 mng">${h.tripAt!=null&&!h.trip?hq(Math.max(1,h.tripAt-S.day)+'일','다음 의뢰'):''}<i class="sp"></i></div></div>`,'hall3');
 const E=C.EXEC[t.host],X=C.HSHOW[t.k],cand=C.hallCand(S).map(u=>[u,C.tripQuote(S,u)]).sort((a,b)=>b[1].sat-a[1].sat||C.GRADEM[a[0].t]-C.GRADEM[b[0].t]),sel=cand.find(x=>x[0].u===tsu)||null;if(!sel)tsu=null;const u=sel&&sel[0],q=sel&&sel[1];
 const cards=cand.map(([x,y])=>hcard(x,'data-tu',tsu===x.u,'만족 '+y.sat,SATC[y.lv],y.named?'<em class="eq n hy">지명</em>':'')).join('');
 return box3(`${hleft(u?hallPic(u,t.k):(exFace(t.host)||BGI('BG38')),'헌터 협회 · 연회 출장',E.host,[['의뢰',X.dish||X.nm,X.die?'r':''],['취향',E.like.join(' · ')],['기한',(t.due-S.day+1)+'일'],t.nameNm&&['지명',t.nameNm],u&&hprac(u,t.k)])}
  <div class="r3R">${hhead(H)}
   <div class="exr one">${exChip(q?q.ex[0]:C.exRow(S,t.host,[],'trip',1,1),'data-noop',null,true)}</div>
   <div class="mcs mnl">${cards||'<i class="none3">—</i>'}</div>
   <div class="row3 mng">${q?`${hq(C.SATL[q.lv].nm,'만족',SATC[q.lv])}${hq('≈+'+N(q.g),'금일봉','g')}${q.die||q.worn?hq('처분',q.worn?'과로':'귀환','r'):hq(Math.round(q.back*100)+'%','귀환',q.back<.9?'r':'k')}`:''}<i class="sp"></i>${envNoBtn('trip')}<button class="btn m" ${u?`data-tripgo="${u.u}"`:'disabled'}><b>보낸다</b>${q?`<small class="n">≈+${N(q.g)} G</small>`:''}</button></div></div>`,'hall3')}
V3P.hall=()=>{const H=C.hallOf(S);if(!H){dp=null;return ''}
 if(!H.L)return box3(`<div class="r3L"><img src="${ENVI()}" alt=""><div class="r3n"><small>헌터 협회 · 지상</small><b>쇼장</b><div class="r3c"><span>관계</span><b class="n">${S.rel||0}</b></div></div></div>
  <div class="r3R">${xbtn('data-pp=""')}<div class="mnh"><h1>쇼장</h1><span class="n">개장 전</span></div>
   <div class="hl0"><p>「장소는 협회가 댑니다.」</p><p>「객석 수입의 3할은 협회 몫입니다.」</p></div>${hallLad(H)}
   <div class="row3 mng">${envNoBtn('hall')}<i class="sp"></i><button class="btn m" data-hallup="1"><b>${H.nx.nm} 개장</b><small class="n">${N(H.nx.g)} G</small></button></div></div>`,'hall3');
 return htab==='gala'?hallGalaTab(H):htab==='trip'?hallTripTab(H):hallShowTab(H)};
/* 간부 の結果の札 */
const hguest=G=>G.filter(g=>g.came||g.inv).map(g=>g.came?[g.nm,`${g.left===1?'퇴장':C.SATL[g.lv].nm}${g.tip?' +'+N(g.tip)+' G':''}`,SATC[g.lv]]:[g.nm,'불참','r']);
function bind3z2(on,res){
 on('[data-htab]',b=>{htab=b.dataset.htab;draw()});
 on('[data-hallk]',b=>{hsk=b.dataset.hallk;draw()});
 on('[data-hallu]',b=>{const id=+b.dataset.hallu;hsu=hsu===id?null:id;draw()});
 on('[data-hinv]',b=>{const e=b.dataset.hinv,H=C.hallOf(S);hinv=hinv.includes(e)?hinv.filter(x=>x!==e):[...hinv,e].slice(-H.cap);draw()});
 on('[data-ginv]',b=>{const e=b.dataset.ginv,H=C.hallOf(S);ginv=ginv.includes(e)?ginv.filter(x=>x!==e):[...ginv,e].slice(-H.cap);draw()});
 on('[data-gk]',b=>{gk=b.dataset.gk;const H=C.hallOf(S);if(gsel!=null&&gitems[gsel]&&H.lv>=C.galaLv(C.HSHOW[gk]))gitems[gsel].k=gk;draw()});
 on('[data-gu]',b=>{const id=+b.dataset.gu;if(gsel!=null&&gitems[gsel]){if(gitems[gsel].u===id){gitems.splice(gsel,1);gsel=null}else gitems[gsel]={u:id,k:gk}}else if(gitems.length>=C.GALAN)toast='차림 가득';else gitems.push({u:id,k:gk});draw()});
 on('[data-gsel]',b=>{const i=+b.dataset.gsel;gsel=gsel===i?null:i;if(gsel!=null&&gitems[i])gk=gitems[i].k;draw()});
 on('[data-gmv]',b=>{const j=gsel+(+b.dataset.gmv);if(gsel==null||j<0||j>=gitems.length)return;const t=gitems[gsel];gitems[gsel]=gitems[j];gitems[j]=t;gsel=j;draw()});
 on('[data-gdel]',()=>{if(gsel==null)return;gitems.splice(gsel,1);gsel=null;draw()});
 on('[data-gdeny]',()=>{gdeny=gdeny?0:1;draw()});
 on('[data-tu]',b=>{const id=+b.dataset.tu;tsu=tsu===id?null:id;draw()});
 on('[data-envno]',(b,e)=>{if(e&&e.stopPropagation)e.stopPropagation();const r=envNo(b.dataset.envno);if(!r.ok){res(r);return}save();draw()});
 on('[data-hallup]',()=>{const r=C.hallUp(S);if(r.ok){toast=`쇼장 — ${r.nm} · −${N(r.g)} G`;save();draw()}else res(r)});
 on('[data-hallgo]',b=>{const u=C.hallCand(S).find(x=>x.u===+b.dataset.hallgo);if(!u)return;let seq=hallSeq(u,hsk);const one=hallPic(u,hsk),r=C.hallShow(S,u.u,hsk,{inv:hinv,force:hevForce});if(!r.ok){res(r);return}
  const R=[['관객',`${r.aud} / ${r.seat}`,''],['수입','+'+N(r.g)+' G','k'],...hguest(r.guests)],E=hevCut(u,r.ev);let L=[''],tt=null;
  if(E){const head=(seq.length?seq:[one]).slice(0,2);seq=[...head,...E.seq];tt=[...head.map(()=>null),...E.tt];L=['',...(E.say?[E.say]:[]),E.line];R.push(E.chip)}
  R.push(['비용','−'+N(r.cost)+' G','r'],['수익률',hpc(r.roi),r.roi>=0?'k':'r']);
  dp=null;hsu=null;cut={img:seq[0]||one,lb:'쇼장 · '+r.pn,t:r.nm,l:L,res:R};if(tt)cut.tt=tt;if(seq.length>1)cut.seq=seq;save();draw()});
 on('[data-galago]',()=>{galaClean(C.hallOf(S));const Pq=galaP(),pre=C.galaItems(S,Pq).map(it=>({u:it.u,k:it.k,seq:hallSeq(it.u,it.k),one:hallPic(it.u,it.k)})),r=C.galaGo(S,Pq,{force:hevForce});if(!r.ok){res(r);return}
  const seq=[],tt=[],ll=[],L=[''],R=[['결과',r.resNm,r.res>=3?'g':r.res<=1?'r':''],...hguest(r.guests)];
  pre.forEach((p,i)=>{const o=r.rows[i],all=p.seq.length?p.seq:[p.one],fr=pre.length<=2?pick3(all):all.length<=2?all:[all[0],all[all.length-1]],E=hevCut(p.u,o.ev),
    line=o.re.map(g=>g.out?`${g.nm} 귀가`:`${g.nm} ${g.left?'퇴장':(g.d>=0?'▲':'▼')+Math.abs(g.d)}${g.thr?` +${N(g.thr)} G`:''}`).join(' · ');
   fr.forEach(f=>{seq.push(f);tt.push(`${i+1} · ${o.pn} · ${o.nm}`);ll.push(line)});
   if(E){E.seq.forEach((f,j)=>{seq.push(f);tt.push(E.tt[j]);ll.push(E.line)});L.push(`${o.nm} — ${E.line}`);R.push(E.chip)}});
  R.push(['비용','−'+N(r.cost)+' G','r'],['수익률',hpc(r.roi),r.roi>=0?'k':'r'],...(r.rel?[['관계',(r.rel>0?'+':'−')+Math.abs(r.rel),r.rel>0?'k':'r']]:[]));
  dp=null;gitems=[];gsel=null;cut={img:seq[0],lb:`쇼장 · 연회 · ${gmin(r.min)}`,t:r.resNm,l:L,ll,res:R,tt};if(seq.length>1)cut.seq=seq;save();draw()});
 on('[data-tripgo]',b=>{const u=C.hallCand(S).find(x=>x.u===+b.dataset.tripgo),t=C.tripOf(S);if(!u||!t)return;const k=t.k,ps=hallSeq(u,k),one=hallPic(u,k),r=C.tripGo(S,u.u,{force:hevForce});if(!r.ok){res(r);return}
  const fr=pick3(ps.length?ps:[one]),E=hevCut(u,r.ev),fc=exFace(r.hostK),seq=[...(fc?[fc]:[]),...fr,...(E?E.seq:[])],tt=[...(fc?[r.hostNm]:[]),...fr.map(()=>`${r.pn} · ${r.nm}`),...(E?E.tt:[])],R=[...hguest(r.guests),...(E?[E.chip]:[]),...(r.die?[['처분',r.pn,'r']]:[])];
  dp=null;tsu=null;cut={img:seq[0],lb:'연회 출장 · '+r.host,t:r.nm,l:['',...(E&&E.say?[E.say]:[]),...(E?[E.line]:[])],res:R,tt};if(seq.length>1)cut.seq=seq;save();draw()})}

/* ===== v3-z3：협회 대여（協会へ貸す・方式 6 つ）＋ 戻る日の知らせ ＋ 박제 の出来上がり =====
   12/22 ユーザー「그 VVIP 아들성교육 수업일건데? 그리고 변기로도 가고」「대여했다가 팔릴수도 있는걸로 가격도 책정하고」「저 대여 종류도 많이 만들자 그 보면 강아지 신부 사진도 있을건데 그것도 하고」
   方式＝絵の系統（data/routes.js の ex:'teach' の行。use＝core TEACHUSE の鍵）：교재・변기・전시・애완・신부・목장。
   画面は 연구소 と同じ形：左＝選んだ子の その方式の絵（無い子は 見本を暗く）。右＝その方式の席 → 方式 6 つ → 候補の札 → 見積もりの札 →「보낸다」。
   送る前に 대여료・내구・관계・매입（％と値）・폐사（％と 배상）を見せる。席は物の数（埋まれば「가득」）。 */
let tcu=null,tck='class';
const TEACHRT={};ROUTES.routes.filter(r=>r.ex==='teach'&&r.use).forEach(r=>TEACHRT[r.use]=r);
/* 方式の顔になる絵・見本（その子に絵が無い時に暗くして出す）・戻る日の結果でだけ見せる絵 */
const TEACHREP={class:'TM1_lecture',toilet:'RT1d_lieL',show:'LD34_case',pet:'LD13_kennel_tied',bride:'LD8_bride_altar',farm:'LD9_farm_pig'},
 TEACHGEN={class:'cg/generic/TM1_lecture.webp',toilet:'cg/generic/RT1d_lieL.webp',show:'cg/generic/LD34_case.webp',pet:'cg/generic/LD13_kennel_tied.webp',bride:'cg/generic/LD8_bride_altar_v2.webp',farm:'cg/generic/LD9_farm_pig_v2.webp'},
 TEACHEND=['LD34_sold','LD38_','TM7_after'],
 /* 場面の名（コードの頭で引く） */
 TEACHNM={TM1_lecture:'강의',TM2_vag:'실습 · 질',TM3_anal:'실습 · 항문',TM4_oral:'실습 · 구강',TM5_magic:'임신 마법',TM6_birth:'출산',TM7_after:'종강',RT1d_lie:'설치',RT2b_scat:'대변',RT2_pee:'소변',
  LD1b_showroom:'쇼룸',LD34_row:'진열',LD34_check:'검품',LD34_case:'유리장',LD34_buyer:'손님',LD34_sold:'매입',
  LD3_house_slave:'저택',LD13_kennel_tied:'개집',LD13_kennel_treat:'간식',LD13_kennel_scraps:'잔반',LD13_kennel_poop:'개똥',LD13_kennel_favorite:'총애',
  LD12_walk:'입장',LD8_bride_altar:'예식',LD8_bride_pose:'서약',LD12_bowl:'피로연',LD12_shock:'전기 목줄',LD14_bride_mount:'첫날밤',LD8_bride_night:'첫날밤',LD38_post:'기둥',LD38_cross:'십자',LD38_floor:'바닥',LD38_drag:'사냥',
  LD9_farm_bull:'황소',LD9_farm_pig:'돼지',LD9_farm_horse:'말',LD9_farm_stud:'종마',LD4_breeding:'임신'},
 TEACHLN={TM1_lecture:'교관이 지시봉으로 짚어 가며 설명한다. 흰 제복의 자제들이 받아 적는다.',TM2_vag:'첫 실습. 자제들이 차례로 실습대에 오른다.',TM3_anal:'둘째 실습.',TM4_oral:'셋째 실습. 머리를 실습대 밖으로 젖혀 놓는다.',TM5_magic:'교관이 배 위에 마법진을 그린다. 배가 불러 오고 젖이 돈다.',TM6_birth:'출산 시연. 자제들이 둘러서서 본다.',
  RT1d_lie:'간부 전용 화장실. 칸 안에 사슬로 고정하고 개구기를 물린다.',RT2_pee:'간부가 다녀간다.',RT2b_scat:'간부가 다녀간다.',
  LD1b_showroom:'협회 쇼룸. 헌터증을 몸에 집어 놓고 유리장에 넣는다.',LD34_row:'유리장이 줄지어 선다.',LD34_check:'흰 장갑이 몸을 훑는다.',LD34_case:'방석 하나. 닷새 동안 여기 있는다.',LD34_buyer:'손님이 유리 앞에 선다.',
  LD3_house_slave:'VVIP 저택. 목줄을 채워 바닥에 둔다.',LD13_kennel_tied:'개집에 사슬로 묶는다. 주인은 사냥개다.',LD13_kennel_treat:'개가 남긴 것을 먹는다.',LD13_kennel_scraps:'잔반이 그릇에 담긴다.',LD13_kennel_poop:'개가 흥미를 잃으면 그릇에 다른 것이 담긴다.',LD13_kennel_favorite:'개가 마음에 들어 하면 사료가 나온다.',
  LD12_walk:'면사포를 쓰고 목줄에 끌려 입장한다. 손님들이 웃는다.',LD8_bride_altar:'신랑은 사냥개다.',LD8_bride_pose:'서약 대신 엎드린다.',LD12_bowl:'피로연. 신부의 접시는 개밥그릇이다.',LD12_shock:'손님이 리모컨을 누른다. 목줄에 전기가 흐른다.',LD14_bride_mount:'첫날밤. 손님들이 둘러서서 본다.',LD8_bride_night:'밤이 길다.',
  LD9_farm_bull:'VVIP 목장. 틀에 묶어 놓는다.',LD9_farm_pig:'우리마다 돌아가며 넣는다.',LD9_farm_horse:'열흘이 길다.',LD9_farm_stud:'종마 차례.',LD4_breeding:'번호표를 달고 배가 불러 온다.'};
/* 使わずに置いておく絵（確 12/06：나나 の性的な絵が幼く見えたら使わず捨て、作り直す。素材リクエスト.md に依頼済み） */
const TEACHSKIP={nana:['TM1_lecture']},tskip=(u,c)=>(TEACHSKIP[u.id]||[]).some(p=>c.startsWith(p));
const teachKey=c=>Object.keys(TEACHNM).filter(k=>c.startsWith(k)).sort((a,b)=>b.length-a.length)[0]||'',
 teachAll=(u,k)=>{const h=GD.heroines.find(x=>x.id===u.id),r=TEACHRT[k]||{},all=h&&h.cg?[...new Set(Object.values(h.cg).flat())]:[],seen={},o=[];
  [...(r.genres||[]).flatMap(g=>(h&&h.cg&&h.cg[g])||[]),...(r.codes||[]).map(p=>all.find(x=>x===p)||all.find(x=>x.startsWith(p))).filter(Boolean)].forEach(c=>{if(tskip(u,c))return;const b=c.replace(/_\d+$/,'').replace(/_[b-d]$/,'');if(!seen[b]){seen[b]=1;o.push(c)}});return o},
 teachSeq=(u,k)=>teachAll(u,k).filter(c=>!TEACHEND.some(e=>c.startsWith(e))),teachEnd=(u,k,pre)=>teachAll(u,k).filter(c=>c.startsWith(pre)).map(c=>`cg/${u.id}/${c}.webp`),
 teachOwn=(u,k)=>(!tskip(u,TEACHREP[k])&&codeCG(u.id,[TEACHREP[k]]))||(c=>c?`cg/${u.id}/${c}.webp`:'')(teachSeq(u,k)[0]),teachPic=(u,k)=>teachOwn(u,k)||TEACHGEN[k],
 teachCand=()=>[...S.jail,...S.pen].filter(x=>!C.reserved(S).has(x.u)),
 teachBest=u=>Object.keys(C.TEACHUSE).map(k=>C.teachQuote(S,u,k)).sort((a,b)=>a.full-b.full||b.ev-a.ev)[0];
function teachOpen(uid,use){const u=uid!=null&&teachCand().find(x=>x.u===uid);tcu=u?u.u:null;if(use&&C.TEACHUSE[use])tck=use;else if(u)tck=teachBest(u).use;carry=null;dp={t:'teach',s:'',a:''}}
V3P.teach=()=>{const lock=C.aLock(S,'teach'),SE=C.teachSeats(S),KS=Object.keys(C.TEACHUSE);if(!KS.includes(tck))tck='class';
 const cand=teachCand().map(x=>[x,C.teachQuote(S,x,tck)]).sort((a,b)=>b[1].ev-a[1].ev||b[1].rel-a[1].rel),u=(cand.find(x=>x[0].u===tcu)||[])[0]||null;if(!u)tcu=null;
 const q=u&&C.teachQuote(S,u,tck),full=SE[tck].n>=SE[tck].cap,U=C.TEACHUSE[tck],own=u&&teachOwn(u,tck);
 const beds=Array.from({length:SE[tck].cap},(_,i)=>{const o=SE[tck].L[i];return o?`<span class="lbd on"><img src="${P(o.u.id)}" alt=""><i class="ct ${T(o.u).cl}"></i><b>${o.u.nm}</b><span class="n">D-${Math.max(0,o.back-S.day)}</span></span>`:'<span class="lbd"></span>'}).join('');
 const kinds=KS.map(k=>{const y=u&&C.teachQuote(S,u,k),K=C.TEACHUSE[k];return `<button class="lbk ${tck===k?'on':''} ${SE[k].n>=SE[k].cap?'ful':''}" data-teachk="${k}"><b>${K.nm}</b><span class="n">${y?'+'+N(y.g)+' G':K.days+'일'}</span><em class="n">${SE[k].n}/${SE[k].cap}</em></button>`}).join('');
 const mark=y=>y.p?`<em class="eq n">${Math.round(y.p*100)}%</em>`:y.d?`<em class="eq n r">${Math.round(y.d*100)}%</em>`:y.milk?'<em class="eq">젖</em>':`<em class="eq n">+${y.rel}</em>`;
 const cards=cand.map(([x,y])=>`<button class="mc lbc ${tcu===x.u?'sel':''}" data-teachu="${x.u}"><img src="${jimg(x)}" alt="" loading="lazy"><i class="ct ${T(x).cl}"></i>${mark(y)}<span class="cn">${x.nm}</span><span class="cv n ${y.dead?'r':'k'}">+${N(y.g)} G</span></button>`).join('');
 const chip=(v,lb,c)=>`<span class="lbq"><b class="n ${c||''}">${v}</b><small>${lb}</small></span>`;
 return box3(`<div class="r3L"><img src="${u?teachPic(u,tck):TEACHGEN[tck]}" alt="" class="${own?'':'mnoff'}"><div class="r3n"><small>헌터 협회 · ${U.at}</small><b>협회 대여</b><div class="r3c"><span>관계</span><b class="n">${S.rel||0}</b></div></div></div>
  <div class="r3R">${xbtn('data-pp=""')}
   <div class="mnh"><h1>${U.nm}</h1><span class="n">${U.at} · ${U.days}일</span><span class="n ${full?'r':''}">${SE[tck].n} / ${SE[tck].cap}</span>${lock?`<span class="n r">${ic('lock',13)} ${lock}</span>`:''}<i class="sp"></i><div class="lbds tsd">${beds}</div></div>
   <div class="lbks tks">${kinds}</div>
   <div class="mcs mnl">${lock?'':cards||'<i class="none3">—</i>'}</div>
   <div class="row3 mng">${q?chip('+'+N(q.g)+' G','대여료','k')+chip(q.dead?'소진':'−'+q.wear,'내구',q.dead?'r':'')+(q.rel?chip('+'+q.rel,'관계','k'):'')+(q.p?chip(Math.round(q.p*100)+'%','매입 +'+N(q.buy)+' G','g'):'')+(q.d?chip(Math.round(q.d*100)+'%','폐사 · 배상 +'+N(q.comp)+' G','r'):'')+(q.virgin?chip('상실','처녀','r'):'')+(q.milk?chip('출산','젖','k'):''):''}<i class="sp"></i>
    <button class="btn m" data-teachgo="1" ${u&&!full&&!lock?'':'disabled'}>${ic('next',15)} ${full?'가득':'보낸다'}</button></div></div>`,'room3 moon3 lab3 teach3')};
/* 送った場面：その方式の絵を順に。最後の枚に 대여료・관계・내구・매입・폐사 の札 */
function teachCut(u,k,q){const U=C.TEACHUSE[k],cs=teachSeq(u,k),seq=cs.map(c=>`cg/${u.id}/${c}.webp`),Q=seq.length>1;
 cut={seq:Q?seq:[],img:seq[0]||teachPic(u,k),lb:'협회 대여 · '+U.nm,t:`${u.nm} → ${U.at}`,tt:Q?cs.map(c=>TEACHNM[teachKey(c)]||U.nm):null,ll:Q?cs.map(c=>TEACHLN[teachKey(c)]||''):null,l:[],
  res:[['대여료','+'+N(q.g)+' G','k'],...(q.rel?[['관계','+'+q.rel,'k']]:[]),['내구',q.dead?'소진':'−'+q.wear,'r'],...(q.p?[['매입 '+Math.round(q.p*100)+'%','+'+N(q.buy)+' G','g']]:[]),...(q.d?[['폐사 '+Math.round(q.d*100)+'%','배상 +'+N(q.comp)+' G','r']]:[]),...(q.milk?[['출산','젖','k']]:[]),['귀환','D-'+q.days,'']]}}
/* 戻る日の知らせ（1 日 1 つ：폐사 → 매입 → 출산）。R.comp／R.sold／R.milk は core の日送りが入れる */
function teachNews(){const R=S.last;if(!R)return null;const c=R.comp&&R.comp[0],s=R.sold&&R.sold[0],m=R.milk&&R.milk[0];
 if(c){const U=C.TEACHUSE[c.use]||{nm:'대여',at:''},sq=c.use==='bride'?teachEnd(c.u,'bride','LD38_'):[],Q=sq.length>1;
  return{seq:Q?sq:[],img:sq[0]||jimg(c.u),lb:'협회 대여 · '+U.nm,t:`${c.u.nm} — 폐사`,tt:Q?sq.map(x=>TEACHNM[teachKey(x.split('/').pop().replace('.webp',''))]||'폐사'):null,l:[c.use==='bride'?'피 냄새에 사냥개들이 달려들었다.':'개가 흥미를 잃었다.'],res:[['배상','+'+N(c.g)+' G','k'],['귀환','없음','r']]}}
 if(s){const U=C.TEACHUSE[s.use]||{nm:'교재',at:''},im=(s.use==='show'&&teachEnd(s.u,'show','LD34_sold')[0])||teachOwn(s.u,s.use||'class')||jimg(s.u);
  return{img:im,lb:'협회 대여 · '+U.nm,t:`${s.u.nm} — 매입`,l:[],res:[['매입가','+'+N(s.g)+' G','k'],['귀환','없음','r']]}}
 if(m){const im=codeCG(m.id,['LD4_breeding']);return im?{img:im,lb:'협회 대여 · 목장',t:`${m.nm} — 출산`,l:[],res:[['젖','돈다','k']]}:null}
 return null}
/* 박제 の出来上がり（R.tx）。絵は その子の TX、無ければ 知らせだけ（일 결산 の行に出る） */
const TXCG=['TX4b_taxidermy_vvip','TX5_taxidermy_vip','TX2_taxidermy','TX_2','TX_3'];
function txNews(){const L=S.last&&S.last.tx;if(!L||!L.length)return null;const b=L.slice().sort((a,b)=>b.g-a.g)[0],im=codeCG(b.id,TXCG);if(!im)return null;
 return{img:im,lb:'박제 · VVIP 수집가',t:b.nm,l:['헌터증을 명판으로 달고 유리장에 들어갔다.'],res:[['박제','+'+N(L.reduce((a,x)=>a+x.g,0))+' G','k'],...(L.length>1?[['수',L.length+'점','']]:[])]}}
function bind3z3(on,res){
 on('[data-teachopen]',b=>{teachOpen(+b.dataset.teachopen,b.dataset.teachuse);jsel=null;jstep='file';draw()});
 on('[data-teachk]',b=>{tck=b.dataset.teachk;draw()});
 on('[data-teachu]',b=>{const id=+b.dataset.teachu;tcu=tcu===id?null:id;draw()});
 on('[data-teachgo]',()=>{const u=teachCand().find(x=>x.u===tcu);if(!u)return;const k=tck,q=C.teachQuote(S,u,k),r=C.send(S,u.u,'teach',k);if(r.ok){teachCut(u,k,q);tcu=null;dp=null}res(r)});
}

/* ===== 12/22 殻を PC と携帯で揃える【案】（企画_画面の整理_1222.md）
   主メニュー 6 つ（암시장 を足す）・메뉴 の窓・表紙から始める。規則と数は触らない（画面だけ）。 ===== */
Object.assign(IC,{
 shop:'<path d="M4 10l1.5-5h13L20 10M4 10a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5.5 12.5V20h13v-7.5M10 20v-4.5h4V20"/>',
 gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M5.5 18.5l2.1-2.1M16.4 7.6l2.1-2.1"/>',
 full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
 door:'<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6"/>',
 back:'<path d="M15 5l-7 7 7 7"/>'});
TABS.length=0;TABS.push(['hub','던전',1],['dorm','숙소',1],['army','부대',1],['deck','전쟁',1],['assoc','협회',1],['bm','암시장',1]);delete SUB.bm;TABIC.bm='shop';
let bmSeen=null,mnew=0,tnew=0;
/* 암시장 の印＝新しい品が入った日（5 日ごと）に、開くまで点 */
function tabs3(){const T=todo3(),bk=Math.floor((S.day-1)/5);if(cur==='bm')bmSeen=bk;
 const bd={hub:T.hub||'',dorm:T.dorm||'',army:T.army||'',deck:T.deck,assoc:T.env?'!':T.assoc||'',bm:(S.day-1)%5===0&&bmSeen!==bk?'·':''};
 return TABS.map(([k,n])=>`<button class="${k===cur||SUB[cur]===k?'on':''}" data-s="${k}">${ic(TABIC[k],22)}<span>${n}</span>${bd[k]?`<em class="${bd[k]==='·'?'dot':bd[k]==='!'||k==='hub'||k==='army'?'r':''}">${bd[k]==='·'?'':bd[k]}</em>`:''}</button>`).join('')}
/* 上の帯：道具の列に 메뉴。表紙では帯と主メニューを隠す */
const top0zm=top;top=function(){document.body.classList.toggle('ttl0',cur==='title');if(!dp||dp.t!=='menu')mnew=0;if(cur!=='title')tnew=0;if(window.BGM)window.BGM.set(bgmPick());
 return top0zm().replace(/<\/div>\s*$/,`<button data-pp="menu" title="메뉴">${ic('gear')}</button></div>`)};
/* 表紙：続き（작위・日・金）／새 게임（保存がある時は 2 度押し）／전체 화면 */
const VERZ=(()=>{try{const s=document.querySelector('script[src*="ui.js"]');return s?'v'+(s.getAttribute('src').split('v=')[1]||''):''}catch(e){return''}})();
SCR.title=()=>{const has=!!localStorage.getItem(KEY);
 return `<div class="tt0"><img class="ttb" src="cg/x_bg/BG40.webp" alt=""><div class="ttin"><small>던전 감옥 구역 · 간수장 업무 일지</small><h1>魔装戦姫</h1>
  <div class="ttbs">${has?`<button class="btn m" data-go="hub"><b>이어하기</b><span class="n">${CFG.titles[S.title]} · ${md(S.day)} · ${N(S.gold)} G</span></button>`:''}
   <button class="btn ${has?(tnew?'eno':''):'m'}" data-tnew="1"><b>새 게임</b>${has&&tnew?'<span>확인</span>':''}</button>
   <button class="btn" data-mfull="1"><b>전체 화면</b>${document.fullscreenElement?'<span>켬</span>':''}</button>${window.BGM&&window.BGM.ok?`<button class="btn" data-mbgm="1"><b>BGM</b><span>${window.BGM.on()?'켬':'끔'}</span></button>`:''}</div></div><i class="ttv n">${VERZ}</i></div>`};
/* 메뉴：아이템・기록・전체 화면・타이틀・새 게임 */
V3P.menu=()=>{const D=C.DIFF[S.diff||'normal']||{nm:''};
 const b=(attr,icn,nm,v,cls)=>`<button class="mb3 ${cls||''}" ${attr}>${ic(icn,24)}<b>${nm}</b>${v!==''&&v!=null?`<span class="n">${v}</span>`:''}</button>`;
 return box3(`<div class="mn3"><button class="x3" data-pp="">${ic('x',16)}</button><div class="wkh"><h1>메뉴</h1><span class="n">${CFG.titles[S.title]} · ${md(S.day)} · ${D.nm}</span></div>
  <div class="mng3">${b('data-go="items"','bag','아이템',S.items.length||'')}${b('data-go="log"','log','기록','')}${b('data-go="room"','crown','간수실','Lv '+S.me.lv)}${b('data-mfull="1"','full','전체 화면',document.fullscreenElement?'켬':'')}${b('data-go="title"','door','타이틀','')}${b('data-mnew="1"','x','새 게임',mnew?'확인':'',mnew?'r':'')}</div><div class="mno3">${window.LIVE&&Object.keys(window.LIVE).length&&typeof window.liveOn==='function'?`<button class="mo3 ${window.liveOn()?'on':''}" data-mlive="1"><span>움짤</span><b>${window.liveOn()?'켬':'끔'}</b></button>`:''}${window.BGM&&window.BGM.ok?`<button class="mo3 ${window.BGM.on()?'on':''}" data-mbgm="1"><span>BGM</span><b>${window.BGM.on()?'켬':'끔'}</b></button><button class="mo3 ${window.BGM.on()?'on':''}" data-mvol="1"><span>음량</span><b>${['작게','보통','크게'][window.BGM.vol()]}</b></button>`:''}</div></div>`,'mnb3','')};
function newGameZm(){S=C.newGame(GD,(Date.now()>>>0)%100000);save();dp=null;cut=null;modal=null;jsel=null;mnew=0;tnew=0;cur='hub';draw()}
function bind3zm(on,res){
 on('[data-mfull]',()=>{const d=document;try{if(d.fullscreenElement)d.exitFullscreen();else d.documentElement.requestFullscreen()}catch(e){}if(dp&&dp.t==='menu')dp=null;setTimeout(draw,180)});
 on('[data-mnew]',()=>{if(!mnew){mnew=1;draw();return}newGameZm()});
 on('[data-mlive]',()=>{if(window.liveSet)window.liveSet(!window.liveOn());draw()});
 on('[data-mbgm]',()=>{if(window.BGM)window.BGM.toggle();draw()});on('[data-mvol]',()=>{if(window.BGM)window.BGM.setVol((window.BGM.vol()+1)%3);draw()});
 on('[data-tnew]',()=>{if(localStorage.getItem(KEY)&&!tnew){tnew=1;draw();return}newGameZm()});
}
/* ふつうに開いた時（試験の引数なし）は表紙から */
if(!location.search)cur='title';

/* ===== 12/22 옛 표 화면 셋(아이템·기록·간수실)을 금테 판으로 다시 짠다【案】 — 규칙·버튼의 data-* 는 그대로, 모양만 ===== */
let itab='all';
const IKZ={dish:['요리','feed'],ext:['엑기스','flame'],stone:['마석','pick'],gear:['장비','army'],heal:['약','heart'],tdrug:['약','heart']},ikz=it=>IKZ[it.k]||['술','gift'];
SCR.items=()=>{const IT=S.items,M=new Map();
 IT.forEach(it=>{const key=it.k==='gear'?'g'+it.i:[it.k,it.nm,it.t||'',it.st||'',it.gain||'',it.g].join('|'),e=M.get(key);if(e)e.n++;else M.set(key,{it,n:1})});
 const A=[...M.values()],kinds=[...new Set(A.map(x=>ikz(x.it)[0]))];if(itab!=='all'&&!kinds.includes(itab))itab='all';
 const L=A.filter(x=>itab==='all'||ikz(x.it)[0]===itab),cnt=k=>A.filter(x=>ikz(x.it)[0]===k).reduce((a,x)=>a+x.n,0);
 const ef=it=>it.k==='gear'?C.GSLOT[it.sl]+' +'+it.v+(it.up?' · 강화 +'+it.up:''):it.st?SN[it.st]+' +'+it.gain:it.k==='stone'?'마력 훈련 1회':'';
 return `<div class="zs3"><div class="zsp"><div class="wkh"><h1>아이템</h1><span class="n">${N(IT.length)}</span><span class="sp"></span><button class="b3i" data-pp="res3">재화</button><button class="b3i" data-craft="1">제작 · 광석 ${N(C.RESV.craft)}</button><button class="b3i" data-pp="shop">구매</button></div>
  ${kinds.length>1?`<div class="ztb"><button class="${itab==='all'?'on':''}" data-itab="all">전체<i class="n">${N(IT.length)}</i></button>${kinds.map(k=>`<button class="${itab===k?'on':''}" data-itab="${k}">${k}<i class="n">${N(cnt(k))}</i></button>`).join('')}</div>`:''}
  ${L.length?`<div class="zig">${L.map(({it,n})=>`<div class="zi"><span class="zic">${ic(ikz(it)[1],22)}</span><div class="zin"><b>${it.t?`<i class="gr ${CFG.tier[it.t].cl}"></i>`:''}${it.nm}${n>1?`<em class="n">×${N(n)}</em>`:''}</b><small>${ikz(it)[0]}${ef(it)?` · <u class="n">${ef(it)}</u>`:''}</small></div><b class="zig0 n">${N(it.g)} G</b><div class="zia">${it.k==='gear'?`<button class="b3i" data-pp="enh:${it.i}">${(it.up||0)>=C.ENHV.max?'강화 +'+C.ENHV.max:((it.up||0)%5===4?'담금':'강화')+' +'+((it.up||0)+1)}</button>`:''}<button class="b3i" data-sell="${it.i}">판매</button></div></div>`).join('')}</div>`:'<p class="zemp">비어 있음</p>'}</div></div>`};
SCR.log=()=>{const G=[];S.log.slice(0,400).forEach(l=>{const g=G[G.length-1];if(g&&g.d===l.d)g.L.push(l);else G.push({d:l.d,L:[l]})});
 return `<div class="zs3"><div class="zsp"><div class="wkh"><h1>기록</h1><span class="n">${N(S.log.length)}</span><span class="sp"></span><button class="b3i" data-pp="led">결산</button><button class="b3i" data-pp="tags">헌터증 서랍 ${(S.tags||[]).length}</button><button class="b3i" data-pp="dex">도감</button></div>
  <div class="lg3">${G.map(g=>`<div class="lgd"><b class="n">${md(g.d)}</b><ul>${g.L.map(l=>`<li class="${l.c||''}">${l.t}</li>`).join('')}</ul></div>`).join('')||'<p class="zemp">비어 있음</p>'}</div></div></div>`};
SCR.room=()=>{const me=S.me,D=S.demons||[],m=C.meOf(S),sp=C.skPt(S),EF={lead:'약탈 병력 +5',talk:'협회 쪽 값 +0.2%',spi:'보름밤에 필요한 양 −',vit:'체력',str:'공격',agi:'선공',mag:'먹어서 얻는 양'};
 return `<div class="zs3"><div class="zsp"><div class="wkh"><h1>간수실</h1><span class="n">간수장 Lv ${me.lv}</span><span class="n">${CFG.titles[S.title]}</span></div>
  <div class="zxp"><small>경험치</small>${bar(me.exp,C.need(me.lv),'g')}<b class="n">${N(me.exp)} / ${N(C.need(me.lv))}</b></div>
  <div class="zcol"><section><h3>능력<span class="n ${m.pt?'k':''}">남은 점수 ${m.pt}</span><span class="n">약탈 병력 ${C.sortieCap(S)}</span></h3>
    <div class="zrs">${Object.entries(C.MEST).map(([k,n])=>`<div class="zr"><b>${n}</b><i class="n">${m.st[k]}</i><small>${EF[k]||''}</small>${m.pt?`<button class="b3i" data-mest="${k}">+1</button>`:'<span></span>'}</div>`).join('')}</div></section>
   <section><h3>스킬<span class="n ${sp?'k':''}">남은 점수 ${sp}</span>${(me.blood||[]).length?`<span class="n">피의 기억 ${me.blood.join(' · ')}</span>`:''}</h3>
    <div class="zrs">${Object.entries(C.SKILL).map(([k,[g,n,e]])=>`<div class="zr sk"><b><em>${g}</em>${n}</b><i class="n">${C.sk(S,k)} / 3</i><small>${e}</small>${sp&&C.sk(S,k)<3?`<button class="b3i" data-sk="${k}">+1</button>`:'<span></span>'}</div>`).join('')}</div></section></div>
  <section><h3>곁에 둔 마족<span class="n">${D.length}</span></h3>${D.length?`<div class="zdm">${D.map(d=>`<button class="zd" data-pp="dm::${d.id}"><b>${d.nm}</b><small>${d.noble?'전 귀족':'포로'}</small><i class="n">${d.loy}</i><span>${C.loyStage(d.loy)}</span><em class="${d.seat?'k':''}">${d.seat?C.SEATS[d.seat][0]:'—'}</em></button>`).join('')}</div>`:'<p class="zemp">비어 있음</p>'}</section></div></div>`};
const bind3zm0=bind3zm;bind3zm=function(on,res){bind3zm0(on,res);on('[data-itab]',b=>{itab=b.dataset.itab;draw()})};

/* ===== 12/22 BGM 고르기【案】(「BGM도 넣고」): 소리는 data/bgm.js, 여기는 어느 화면·상황에 어느 곡인지만 =====
   타이틀=title / 전투 중=battle / 긴 장면(그림 4장 이상)·보름밤·운명의 저울=scene(숙소 장면은 숙소 곡 그대로) / 그 밖은 화면별 */
const BGMSCR={hub:'dungeon',jail:'dungeon',items:'dungeon',log:'dungeon',room:'dungeon',dorm:'dorm',train:'dorm',cond:'dorm',army:'war',deck:'war',field:'war',war:'war',assoc:'assoc',trade:'assoc',bm:'market'};
function bgmPick(){if(cur==='title')return 'title';if(S&&S.B&&!S.B.over)return 'battle';
 if(cut&&cut.seq&&cut.seq.length>=4)return cur==='dorm'||/\/DM_/.test(cut.img||cut.seq[0]||'')?'dorm':'scene';
 if(dp&&(dp.t==='moon'||dp.t==='fate3'))return 'scene';return BGMSCR[cur]||'dungeon'}

/* ═══ 12/23 「목업이 아니라 실제 게임같이」 — 土台 2 つ
   ① setH：画面を「全部書き直し」から「違う所だけ直す」へ。押すたびに窓が出直す・スクロールが戻る・움짤が頭から、を止める。
      動き（出る・消える・数字が変わる）を付けられる土台にもなる。戦闘の画面（rtb・sqb・war・field）は今まで通り全部書き直す（戦闘は担当外）。
   ② 音の演出：画面の状態の「変わり目」を見て効果音・환경음・징글を鳴らす（押した・開いた・閉じた・金が動いた・日が変わった・送った…）。
      鳴らす道具は data/sfx.js（window.SFX・window.BGM）。 */
const TPLA=new WeakMap(),MKEY=['data-k','data-hsel','data-u','data-j','data-id'],MRAW={rtb:1,sqb:1,war:1,field:1},MREPLAY=/(^|\s)(toast|fxin)(\s|$)/;
function tAttr(n){const o={};for(const a of n.attributes)o[a.name]=a.value;return o}
function tRec(n){if(n.nodeType!==1)return;TPLA.set(n,tAttr(n));for(let c=n.firstElementChild;c;c=c.nextElementSibling)tRec(c)}
const tOld=a=>TPLA.get(a)||tAttr(a),tC1=s=>(s||'').trim().split(/\s+/)[0]||'';
function msame(a,b){
 if(a.nodeType!==b.nodeType)return false;if(a.nodeType!==1)return true;if(a.tagName!==b.tagName)return false;
 const o=tOld(a);if((o.id||'')!==(b.id||''))return false;
 for(const k of MKEY)if((o[k]||'')!==(b.getAttribute(k)||''))return false;
 const bc=b.getAttribute('class')||'';if(tC1(o.class)!==tC1(bc))return false;
 if(a.tagName==='IMG'&&(o.src||'')!==(b.getAttribute('src')||''))return false;
 if(a.hasAttribute('data-lv')&&(o.style||'')!==(b.getAttribute('style')||''))return false;
 if(MREPLAY.test(bc))return false;return true}
function mnode(a,b){
 if(a.nodeType!==1){if(a.data!==b.data)a.data=b.data;return}
 const o=tOld(a),n=tAttr(b);
 for(const k in n){if(k==='class'){if(a.getAttribute('class')!==n[k])a.setAttribute('class',n[k])}else if(o[k]!==n[k]){a.setAttribute(k,n[k]);if(k==='value'&&'value' in a)a.value=n[k]}}
 for(const k in o)if(!(k in n))a.removeAttribute(k);
 TPLA.set(a,n);a.onclick=null;
 if(n['data-keep']!=null&&o['data-keep']===n['data-keep'])return;
 if(a.tagName==='CANVAS')return;mkids(a,b)}
function mkids(par,tp){
 let a=par.firstChild,b=tp.firstChild;
 while(b){const bn=b.nextSibling;
  if(!a){tRec(b);par.appendChild(b);b=bn;continue}
  if(msame(a,b)){mnode(a,b);a=a.nextSibling;b=bn;continue}
  let x=a.nextSibling,i=0,hit=null;while(x&&i<12){if(msame(x,b)){hit=x;break}x=x.nextSibling;i++}
  if(hit){while(a!==hit){const n=a.nextSibling;par.removeChild(a);a=n}mnode(a,b);a=a.nextSibling;b=bn;continue}
  let y=bn,j=0,ins=false;while(y&&j<12){if(msame(a,y)){ins=true;break}y=y.nextSibling;j++}
  if(ins){tRec(b);par.insertBefore(b,a);b=bn;continue}
  const n=a.nextSibling;tRec(b);par.replaceChild(b,a);a=n;b=bn}
 while(a){const n=a.nextSibling;par.removeChild(a);a=n}}
let mTpl=null,mOff=/[?&]raw=1/.test(location.search);
function setH(el,html){
 if(mOff||MRAW[cur]){el.innerHTML=html;return}
 try{mTpl=mTpl||document.createElement('template');mTpl.innerHTML=html;const f=mTpl.content;
  for(const c of [...f.childNodes])if(c.nodeType===8&&c.data.slice(0,2)==='k:'){const e=c.nextElementSibling;if(e)e.setAttribute('data-k',c.data.slice(2));f.removeChild(c)}
  mkids(el,f);if(mChk)mcheck(el,html)}catch(e){console.error('setH',e);el.innerHTML=html}}
/* 検査（?mck=1）：直した結果が「全部書き直した時」と同じ形かを毎回くらべる */
const mChk=/[?&]mck=1/.test(location.search);let mBad=0;window.__mbad=()=>mBad;
function mcheck(el,html){const t=document.createElement('template');t.innerHTML=html;const f=t.content;
 for(const c of [...f.childNodes])if(c.nodeType===8&&c.data.slice(0,2)==='k:'){const e=c.nextElementSibling;if(e)e.setAttribute('data-k',c.data.slice(2));f.removeChild(c)}
 const path=n=>{const a=[];for(let e=n;e&&e!==el;e=e.parentNode)a.unshift(e.nodeType===1?e.tagName.toLowerCase()+(e.className&&e.className.split?'.'+e.className.split(' ')[0]:''):'#t');return a.join('>')};
 const cmp=(a,b)=>{let x=a.firstChild,y=b.firstChild;while(x||y){if(!x||!y||x.nodeType!==y.nodeType||(x.nodeType===1&&x.tagName!==y.tagName)){mBad++;console.error('MORPH 구조 다름',el.id,x?path(x):'(없음)',y&&y.nodeType===1?y.outerHTML.slice(0,90):(y?'#t '+y.data.slice(0,40):'(없음)'));return}
   if(x.nodeType!==1){if(x.data!==y.data){mBad++;console.error('MORPH 글 다름',el.id,path(x),JSON.stringify(x.data.slice(0,40)),JSON.stringify(y.data.slice(0,40)))}}
   else{const o=TPLA.get(x)||{},n=tAttr(y);for(const k in n)if(o[k]!==n[k]){mBad++;console.error('MORPH 속성 다름',el.id,path(x),k,String(o[k]).slice(0,60),'≠',n[k].slice(0,60))}for(const k in o)if(!(k in n)){mBad++;console.error('MORPH 남은 속성',el.id,path(x),k)}
    if(x.getAttribute('class')!==y.getAttribute('class')){mBad++;console.error('MORPH class 다름',el.id,path(x))}
    if(!(n['data-keep']!=null)&&x.tagName!=='CANVAS')cmp(x,y)}
   x=x.nextSibling;y=y.nextSibling}};cmp(el,f)}
let cutObj=null,cutN=0;function cutKey(){if(cut!==cutObj){cutObj=cut;cutN++}return cutN}

/* ═══ 音の演出 */
const SND=()=>window.SFX&&window.SFX.ok?window.SFX:null;
const SCRSND={hub:['step'],jail:['step'],dorm:['door'],train:['door'],cond:['door'],army:['armor'],deck:['sword'],corps:['armor'],assoc:['paper'],trade:['paper'],bm:['pay',['cloth',.12]],room:['creak'],items:['bag'],log:['paper']};
const SCRAMB={hub:'dungeon',jail:'dungeon',items:'dungeon',log:'dungeon',room:'dungeon',dorm:'dorm',train:'dorm',cond:'dorm',army:'war',deck:'war',corps:'war',assoc:'city',trade:'city',bm:'market'};
const RMSND={11:['pot'],12:['chop'],13:['anvil'],14:['bubble'],16:['slime'],31:['growl']};
const POPSND={in:['winch',['chain',.5],['gate',.9]],sor:['sword'],gate:['stone'],trib:['gong'],castle:['gong'],moon:['moon'],fate3:['sting'],dsp:['mine'],org:['knife'],lab:['bottle'],clinic:['bottle'],bms:['pay'],ogpr:['coin'],
 teach:['paper'],tut:['paper'],tut2:['paper'],dex:['paper'],hall:['paper'],rec3:['paper'],hrec:['paper'],aim3:['paper'],d:['pick'],pick:['pick'],body:['cloth'],trp:['armor'],ldr:['armor'],rb3:['rare'],ev:['notice'],dlv:['bag'],bulk:['bag'],room:['creak'],menu:['open'],diff:['open']};
const CUTSND=[[/보름밤/,['moon']],[/상납|마왕/,['gong']],[/경매/,['gavel',['coins',.55]]],[/요리|주방/,['knife',['pot',.4]]],[/고기|도축|토막/,['chop',['flesh',.3]]],[/엑기스|정제/,['bubble',['bottle',.45]]],
 [/장기|이식|의무실/,['knife',['flesh',.35]]],[/협회 대여|교재/,['stamp',['paper',.3]]],[/연구소/,['bottle',['bubble',.35]]],[/농장|대여/,['slime',['creak',.3]]],[/약탈/,['sword',['hit',.3]]],[/제련|제철/,['anvil',['anvil',.4]]],
 [/노역/,['mine',['chain',.35]]],[/연회|쇼장/,['clap']],[/포획|포로/,['chain',['gate',.3]]],[/불합격|퇴짜/,['shock']],[/합격|받아들였다/,['spark']],[/영웅|특수 개체/,['rare']],[/출하/,['winch',['doorc',.6]]],
 [/방혈/,['knife',['drip',.4]]],[/교살|목 매달기/,['creak',['thud',.5]]],[/산 채로/,['growl']],[/명령/,['thud']],[/방패/,['hit']],[/감옥 바닥/,['chain']],[/숙소/,['door']],[/회상|장면 보기/,['paper']]];
const DENY=/부족|모자라|없다|없습니다|없음|불가|못 |못한|가득|이미|안 된다|아직|잠겨|먼저/;
let sP=null,sAt=0,sHov=null,sDrawAt=0,sGold=null;
function sSnap(){return{cur,dpt:dp?dp.t:'',dpa:dp?String(dp.a==null?'':dp.a):'',cutN:cut?cutKey():0,ci:cut?(cut.i||0):-1,gold:S?S.gold:0,day:S?S.day:0,title:S?S.title:0,over:S&&S.over?1:0,B:S&&S.B?1:0,jsel:(typeof jsel!=='undefined'&&jsel)||0,modal:modal||'',raid:(typeof raid!=='undefined'&&raid)?1:0,drep:(typeof drep!=='undefined'&&drep)?1:0,mdl:document.querySelectorAll('#main>.mdl').length}}
function sGo(list){const X=SND();if(!X||!list)return false;if(X.seq(list)){sAt=performance.now();return true}return false}
/* 変わり目 → 主の音 1 つ（上から先に当たったもの） */
function sCue(n,p,tz){
 if(n.over&&!p.over)return['over'];
 if(n.title>p.title&&p.day>0)return['fanfare'];
 if(n.B&&!p.B)return['horn',['drum',.5]];
 if(n.cutN&&n.cutN!==p.cutN){for(const[re,l]of CUTSND)if(re.test(cut&&cut.lb||''))return l;return['next']}
 if(n.cutN&&n.ci!==p.ci)return['next'];
 if(n.raid&&!p.raid)return['shock',['bell',.2]];
 if(n.dpt!==p.dpt||(n.dpt==='rm'&&n.dpa!==p.dpa)){
  if(!n.dpt)return n.cutN||n.cur!==p.cur?null:['close'];
  if(n.dpt==='wres')return[typeof wrep!=='undefined'&&wrep&&wrep.win?'win':'lose'];
  if(n.dpt==='rm')return RMSND[n.dpa]||['open'];
  return POPSND[n.dpt]||['open']}
 if(n.cur!==p.cur)return n.cur==='hub'&&p.cur==='title'?['start']:(SCRSND[n.cur]||['tab']);
 if(n.modal!==p.modal&&n.modal)return[n.day%30?'day':'month'];
 if(n.day!==p.day&&p.day>0)return n.drep?[n.day%30?'day':'month',['bell',.1,{vol:.6}]]:['bell'];
 if(tz)return[DENY.test(tz)?'deny':'notice'];
 if(n.mdl>p.mdl)return['open'];if(n.mdl<p.mdl&&!n.cutN)return['close'];
 if(n.jsel&&n.jsel!==p.jsel)return['chain'];
 return null}
function director(tz){
 const X=SND();sDrawAt=performance.now();if(!X)return;const n=sSnap(),p=sP;sP=n;
 X.amb(cur==='title'||n.B?null:(SCRAMB[cur]||'dungeon'));
 if(!p||sGold==null||n.day<p.day||cur==='title'){sGold=n.gold;if(!p)return}
 const cue=sCue(n,p,tz),big=cue&&/^(over|fanfare|horn|win|lose|start|moon|sting|shock|rare|month)$/.test(cue[0]);
 if(cue)sGo(cue);
 /* 金の動きは場面が終わってから鳴らす（場面の途中では溜めておく） */
 if(!n.cutN&&n.gold!==sGold){const d=n.gold-sGold;sGold=n.gold;if(!big)sGo([[d>0?(d>=Math.max(800,(n.gold-d)*.25)?'coins':'coin'):'pay',cue?.22:0]])}}
if(typeof document!=='undefined'&&document.addEventListener){
 const hot=t=>{for(let e=t;e&&e!==document.body;e=e.parentNode){if(e.onclick||e.tagName==='BUTTON'||(e.dataset&&(e.dataset.go||e.dataset.pp!=null||e.dataset.cut!=null)))return e}return null};
 document.addEventListener('click',e=>{const X=SND();if(!X)return;const h=hot(e.target);if(!h)return;const t0=performance.now();
  setTimeout(()=>{if(sAt>=t0-4)return;X.play(h.classList&&h.classList.contains('m')&&h.classList.contains('btn')?'confirm':'tap')},0)},true);
 if(window.matchMedia&&matchMedia('(hover:hover)').matches)document.addEventListener('pointerover',e=>{const X=SND();if(!X||e.pointerType==='touch')return;const h=hot(e.target);if(h===sHov)return;sHov=h;if(h&&performance.now()-sDrawAt>140)X.play('hover',{vol:.7})},true)}
const draw0zn=draw;draw=function(){const tz=toast;draw0zn();try{director(tz)}catch(e){console.error('director',e)}};

/* ═══ 메뉴：소리（BGM · 효과음 を 0〜10 で）＋ 크레딧 */
const CREDIT=[['곡',[['Age of Dark Kings · 暗黒の古代洞窟 · 記憶のオルゴール · The Conquest of Honor · 闇に蠢く異形 · 死獄','音楽：ユーフルカ　https://youfulca.com/'],['密売商','音楽：魔王魂'],
  ['Night on the Docks - Sax','Kevin MacLeod (incompetech.com) · Licensed under Creative Commons: By Attribution 4.0 · https://creativecommons.org/licenses/by/4.0/ · 반복용 편집']]],
 ['효과음',[['','効果音：OtoLogic(https://otologic.jp) CC BY 4.0 · 일부 편집'],['','Kenney (kenney.nl) · CC0'],['','OpenGameArt.org · CC0']]],
 ['악기',[['징글','GeneralUser GS — S. Christian Collins']]]];
V3P.credit=()=>box3(`<div class="mn3 zcr"><button class="x3" data-pp="menu">${ic('x',16)}</button><div class="wkh"><h1>크레딧</h1></div>
 ${CREDIT.map(([h,L])=>`<div class="zcs"><h4 class="h4">${h}</h4>${L.map(([a,b])=>`<p>${a?`<b>${a}</b>`:''}<span>${b}</span></p>`).join('')}</div>`).join('')}</div>`,'mnb3 zcrb','');
V3P.menu=()=>{const D=C.DIFF[S.diff||'normal']||{nm:''},B=window.BGM,X=window.SFX;
 const b=(attr,icn,nm,v,cls)=>`<button class="mb3 ${cls||''}" ${attr}>${ic(icn,24)}<b>${nm}</b>${v!==''&&v!=null?`<span class="n">${v}</span>`:''}</button>`;
 const row=(nm,on,lv,tg,sl)=>`<div class="zvr ${on?'on':''}"><button class="mo3 ${on?'on':''}" ${tg}="1"><span>${nm}</span><b>${on?'켬':'끔'}</b></button><input type="range" min="0" max="10" step="1" value="${on?lv:0}" ${sl}="1" aria-label="${nm}"><i class="n">${on?lv:0}</i></div>`;
 return box3(`<div class="mn3"><button class="x3" data-pp="">${ic('x',16)}</button><div class="wkh"><h1>메뉴</h1><span class="n">${CFG.titles[S.title]} · ${md(S.day)} · ${D.nm}</span></div>
  <div class="mng3">${b('data-go="items"','bag','아이템',S.items.length||'')}${b('data-go="log"','log','기록','')}${b('data-go="room"','crown','간수실','Lv '+S.me.lv)}${b('data-mfull="1"','full','전체 화면',document.fullscreenElement?'켬':'')}${b('data-go="title"','door','타이틀','')}${b('data-mnew="1"','x','새 게임',mnew?'확인':'',mnew?'r':'')}</div>
  ${B&&B.ok?`<div class="zvs">${row('BGM',B.on(),B.level(),'data-mbgm','data-vbgm')}${X&&X.ok?row('효과음',X.on(),X.level(),'data-msfx','data-vsfx'):''}</div>`:''}
  <div class="mno3">${window.LIVE&&Object.keys(window.LIVE).length&&typeof window.liveOn==='function'?`<button class="mo3 ${window.liveOn()?'on':''}" data-mlive="1"><span>움짤</span><b>${window.liveOn()?'켬':'끔'}</b></button>`:''}<button class="mo3" data-pp="credit"><span>크레딧</span></button></div></div>`,'mnb3','')};
function bind3zn(on,res){
 on('[data-msfx]',()=>{if(window.SFX){const v=window.SFX.toggle();if(v)window.SFX.play('confirm')}draw()});
 const sl=(sel,fn)=>document.querySelectorAll(sel).forEach(e=>{e.oninput=()=>{fn(+e.value);const i=e.parentNode.querySelector('i');if(i)i.textContent=e.value;e.parentNode.classList.toggle('on',+e.value>0);const b=e.parentNode.querySelector('b');if(b)b.textContent=+e.value>0?'켬':'끔'};e.onchange=()=>draw()});
 sl('[data-vbgm]',v=>{const B=window.BGM;if(!B)return;if(v<=0){if(B.on())B.toggle()}else B.setLevel(v)});
 sl('[data-vsfx]',v=>{const X=window.SFX;if(!X)return;if(v<=0){if(X.on())X.toggle()}else{X.setLevel(v);X.play('coin',{gap:120})}})}

/* ═══ 12/23 던전을 2.5D 조감도로 — ユーザー「난 저런 2.5D 로 던전 보이면 좋을거 같음 조감도로 작위올라가먄 바뀌거」
   · 絵は全部ここで描く（SVG）。新しい画像は要らない。部屋は斜め格子の升（1 升＝5 マス）に置き、手前ほど深い（지상 → B1 → B2 → 심부）。
   · 部屋の中身は状態で変わる：감옥の人数、우리の頭数、숙소の人数、병영の兵、仕事中の火、습격の赤。
   · 작위（S.title 0〜6）で材質と飾りが変わる：岩肌 → 石積み → 絨毯・火鉢 → 大理石・像 → 金の縁 → 黒曜石・溶岩 → 紫の炎・結晶。決まりは変えない（見た目だけ）。
   · 押す所は今までの部屋札（tile）と同じ属性を持つボタン＝今までの押し方がそのまま効く。 */
const IH=32,IV=16,IZ=30,IA=5;
const ip=(x,y,z)=>[(x-y)*IH,(x+y)*IV-(z||0)*IZ];
const f1=n=>Math.round(n*10)/10;
function ihx(c){c=c.replace('#','');return[parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)]}
function imul(c,f){const q=v=>Math.max(0,Math.min(255,Math.round(v*f))).toString(16).padStart(2,'0');const[r,g,b]=ihx(c);return '#'+q(r)+q(g)+q(b)}
const ipts=a=>a.map(p=>f1(p[0])+','+f1(p[1])).join(' ');
const ipoly=(a,fill,x)=>`<polygon points="${ipts(a)}" fill="${fill}"${x?' '+x:''}/>`;
/* 箱：上・左手前（+y 面）・右手前（+x 面） */
function ibox(x,y,z,w,d,h,c,o){o=o||{};const t=c,l=o.l||imul(c,.68),r=o.r||imul(c,.46),A=ip(x,y,z+h),B=ip(x+w,y,z+h),Cc=ip(x+w,y+d,z+h),D=ip(x,y+d,z+h),b=ip(x+w,y,z),cc=ip(x+w,y+d,z),dd=ip(x,y+d,z);
 return ipoly([D,Cc,cc,dd],l)+ipoly([B,Cc,cc,b],r)+ipoly([A,B,Cc,D],o.t||t)}
/* 面に貼る：床・x 沿いの壁（+y 向き）・y 沿いの壁（+x 向き）。中は 1＝1 マスの座標 */
const ifl=(x,y,z,inner)=>{const[a,b]=ip(x,y,z);return `<g transform="matrix(${IH},${IV},${-IH},${IV},${f1(a)},${f1(b)})">${inner}</g>`};
const iwx=(x,y,z,inner)=>{const[a,b]=ip(x,y,z);return `<g transform="matrix(${IH},${IV},0,${-IZ},${f1(a)},${f1(b)})">${inner}</g>`};
const iwy=(x,y,z,inner)=>{const[a,b]=ip(x,y,z);return `<g transform="matrix(${-IH},${IV},0,${-IZ},${f1(a)},${f1(b)})">${inner}</g>`};
const irc=(x,y,w,h,fill,x2)=>`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}"${x2?' '+x2:''}/>`;
/* 円柱（樽・釜・柱） */
function icyl(x,y,z,r,h,c,top){const[cx,cy]=ip(x,y,z),rx=r*45.2,ry=r*22.6,hh=h*IZ;
 return `<path d="M${f1(cx-rx)} ${f1(cy-hh)}V${f1(cy)}A${f1(rx)} ${f1(ry)} 0 0 0 ${f1(cx+rx)} ${f1(cy)}V${f1(cy-hh)}Z" fill="url(#icy)" style="color:${c}"/><path d="M${f1(cx-rx)} ${f1(cy-hh)}V${f1(cy)}A${f1(rx)} ${f1(ry)} 0 0 0 ${f1(cx+rx)} ${f1(cy)}V${f1(cy-hh)}Z" fill="${c}" opacity=".55"/><ellipse cx="${f1(cx)}" cy="${f1(cy-hh)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${top||imul(c,1.25)}"/>`}
/* 四角錐（天幕・尖塔） */
function ipyr(x,y,z,w,d,h,c){const P=ip(x+w/2,y+d/2,z+h),B=ip(x+w,y,z),Cc=ip(x+w,y+d,z),D=ip(x,y+d,z);return ipoly([D,Cc,P],imul(c,.8))+ipoly([B,Cc,P],imul(c,.5))}
/* 人：立ち（看守・魔物・商人）と、縛られて寝かされた子 */
/* 사람（看守・兵・子）は izFig が有る時は別に集める：塗った絵（cg/x_iso）に差し替えた部屋では、絵の上に人だけ載せる */
let izFig=null;const ifg=s=>izFig?(izFig.push(s),''):s;
function ifig(x,y,z,c,s,head){if(IZBARE)return '';s=(s||1)*1.45;const[px,py]=ip(x,y,z);return ifg(`<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="${f1(5*s)}" ry="${f1(2.4*s)}" fill="#000" opacity=".45"/><rect x="${f1(px-2.8*s)}" y="${f1(py-12*s)}" width="${f1(5.6*s)}" height="${f1(11.5*s)}" rx="${f1(2.8*s)}" fill="${c}"/><circle cx="${f1(px)}" cy="${f1(py-14.2*s)}" r="${f1(3.2*s)}" fill="${head||imul(c,1.25)}"/>`)}
const IHAIR=['#e9d38a','#5b3a29','#c94f4f','#3d4f8a','#dfe3ea','#8a5fb0','#2f2a2a','#d98f5a'];
/* 子：髪の色で見分けが付く小さな人。寝かされた子（감옥）と、立っている子（우리・노역・숙소） */
function ilie(x,y,z,k){if(IZBARE)return '';const[px,py]=ip(x,y,z),h=IHAIR[k%IHAIR.length],fl=k%2?1:-1,hx=px+fl*8.2,hy=py-5.6;
 return ifg(`<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="11" ry="4.2" fill="#000" opacity=".42"/><ellipse cx="${f1(hx+fl*2.6)}" cy="${f1(hy+1.6)}" rx="3.6" ry="2.6" fill="${h}"/><rect x="${f1(px-7)}" y="${f1(py-7)}" width="14" height="6.4" rx="3.2" fill="#ecc3a6"/><circle cx="${f1(px-fl*6.2)}" cy="${f1(py-8.6)}" r="2.5" fill="#ecc3a6"/><path d="M${f1(px-fl*4.2)} ${f1(py-9.4)}L${f1(px+fl*1.5)} ${f1(py-6.2)}M${f1(px-fl*1.6)} ${f1(py-7.2)}v6.6M${f1(px+fl*2.4)} ${f1(py-7.2)}v6.6" stroke="#7a5a34" stroke-width="1.1" fill="none"/><circle cx="${f1(hx)}" cy="${f1(hy)}" r="3.7" fill="#f4d6c0"/><path d="M${f1(hx-3.8)} ${f1(hy+.4)}a3.8 3.8 0 0 1 7.6 0z" fill="${h}"/>`)}
const ifig0=(c,s,head)=>{s=(s||1)*1.45;return `<ellipse cx="0" cy="0" rx="${f1(5*s)}" ry="${f1(2.4*s)}" fill="#000" opacity=".45"/><rect x="${f1(-2.8*s)}" y="${f1(-12*s)}" width="${f1(5.6*s)}" height="${f1(11.5*s)}" rx="${f1(2.8*s)}" fill="${c}"/><circle cx="0" cy="${f1(-14.2*s)}" r="${f1(3.2*s)}" fill="${head||imul(c,1.25)}"/>`};
function iwalk(G,a,b,c,head,s,dur){const A=ip(a[0],a[1],a[2]),B=ip(b[0],b[1],b[2]);G.walk.push({x:A[0],y:A[1],dx:B[0]-A[0],dy:B[1]-A[1],c,head,s:s||1,dur:dur||8});return ''}
const iember=(G,x,y,z,c)=>{const p=ip(x,y,z);G.ember.push([p[0],p[1],c]);return ''};
/* 연기（sm）・거품（bb）：불티 と同じ層に種類だけ変えて乗せる */
const ismoke=(G,x,y,z,c)=>{const p=ip(x,y,z);G.ember.push([p[0],p[1],c||'#b9b2a8',null,'sm']);return ''},ibub=(G,x,y,z,c)=>{const p=ip(x,y,z);G.ember.push([p[0],p[1],c,null,'bb']);return ''};
const irnd=k=>{const v=Math.sin(k*127.1+311.7)*43758.5453;return v-Math.floor(v)};
function irock(x,y,z,w,d,h,c,k){const a=.12+irnd(k)*.2,b=.1+irnd(k+1)*.22,e=.14+irnd(k+2)*.2,g=.1+irnd(k+3)*.2,A=ip(x+w*a,y+d*b,z+h),B=ip(x+w*(1-e),y+d*g,z+h*(.8+irnd(k+4)*.2)),Cc=ip(x+w*(1-g),y+d*(1-a),z+h*(.72+irnd(k+5)*.2)),D=ip(x+w*b,y+d*(1-e),z+h*(.85+irnd(k+6)*.15)),b0=ip(x+w,y,z),c0=ip(x+w,y+d,z),d0=ip(x,y+d,z);
 return ipoly([D,Cc,c0,d0],imul(c,.74))+ipoly([B,Cc,c0,b0],imul(c,.48))+ipoly([A,B,Cc,D],imul(c,1.12))}
const istd=(x,y,z,k)=>{if(IZBARE)return '';const[px,py]=ip(x,y,z),h=IHAIR[k%IHAIR.length];return ifg(`<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="5.6" ry="2.6" fill="#000" opacity=".45"/><rect x="${f1(px-4.2)}" y="${f1(py-18.6)}" width="8.4" height="11" rx="3.6" fill="${h}"/><rect x="${f1(px-3)}" y="${f1(py-13.4)}" width="6" height="12.8" rx="3" fill="#ecc3a6"/><circle cx="${f1(px)}" cy="${f1(py-16.4)}" r="3.8" fill="#f4d6c0"/><path d="M${f1(px-3.9)} ${f1(py-16)}a3.9 3.9 0 0 1 7.8 0z" fill="${h}"/>`)};
/* 鉄格子（x 沿い・y 沿い） */
const ibarx=(x,y,z,w,h)=>iwx(x,y,z,`<path d="${Array.from({length:Math.round(w/.22)+1},(_,i)=>`M${f1(i*.22)} 0V${h}`).join('')}M0 ${h}H${w}M0 ${f1(h*.5)}H${w}" stroke="#15171a" stroke-width=".06" fill="none"/><path d="${Array.from({length:Math.round(w/.22)+1},(_,i)=>`M${f1(i*.22+.02)} 0V${h}`).join('')}" stroke="#6f7780" stroke-width=".02" fill="none" opacity=".6"/>`);
const ibary=(x,y,z,d,h)=>iwy(x,y,z,`<path d="${Array.from({length:Math.round(d/.22)+1},(_,i)=>`M${f1(i*.22)} 0V${h}`).join('')}M0 ${h}H${d}M0 ${f1(h*.5)}H${d}" stroke="#101214" stroke-width=".06" fill="none"/>`);

/* 작위ごとの材質と飾り */
const ITH=[
 {rock:'#3a322b',cor:'#4b4138',wall:'#6a5a4b',flr:'#55493e',trim:'#5a4630',pat:'rock',fire:'#ff9a3c',ban:'',carpet:'',cap:'#57483b'},
 {rock:'#39332f',cor:'#4c4844',wall:'#77726c',flr:'#5a5550',trim:'#6e5a3a',pat:'brick',fire:'#ff9a3c',ban:'#8a2420',carpet:'',cap:'#8a847c'},
 {rock:'#38322f',cor:'#4d4945',wall:'#7d7770',flr:'#5d5852',trim:'#9a7b3f',pat:'brick',fire:'#ffa23f',ban:'#96231f',carpet:'#7a1f1c',cap:'#948d84'},
 {rock:'#2f2d33',cor:'#3f3d46',wall:'#6d6a78',flr:'#4a4853',trim:'#b08d4a',pat:'slab',fire:'#ffb04a',ban:'#8c1f2b',carpet:'#6e1a26',cap:'#8f8c9c',chk:1,statue:1},
 {rock:'#2e2a28',cor:'#403832',wall:'#76695a',flr:'#4e443a',trim:'#d8b56c',pat:'slab',fire:'#ffc057',ban:'#7c1d28',carpet:'#74202a',cap:'#d8b56c',chk:1,statue:1,gold:1},
 {rock:'#1f1b22',cor:'#2b2630',wall:'#4a4250',flr:'#322c38',trim:'#c9a24e',pat:'slab',fire:'#ff5a2a',ban:'#a51d2d',carpet:'#8f1826',cap:'#b23a2c',chk:1,statue:1,gold:1,lava:1},
 {rock:'#1c1828',cor:'#2a2440',wall:'#4a4068',flr:'#2f2850',trim:'#e2c27a',pat:'slab',fire:'#b77bff',ban:'#5a2a9a',carpet:'#4a1f7a',cap:'#c9a2ff',chk:1,statue:1,gold:1,lava:1,cry:1}];
/* 升の置き方：[行 r, 列 c, 高さ z]。同じ行は画面で横一列、行が増えるほど手前。PC は横長の帯、휴대폰は縦の坑 */
const ILD={assoc:[0,0,1.8],bm:[0,-2,1.8],sor:[0,2,1.8],room:[1,-1,0],pen:[1,1,0],moon:[1,-3,0],dorm:[2,-2,0],army:[2,2,0],jail:[2,0,0],rm11:[3,-3,-1.4],rm13:[3,3,-1.4],rm16:[4,-4,-1.4],rm12:[4,-2,-1.4],rm14:[4,2,-1.4],dsp:[4,4,-1.4],gate:[5,-3,-2.8],trib:[5,-1,-2.8],rm31:[5,1,-2.8],castle:[5,3,-2.8]};
/* 12/23 ユーザー「작위마다 확장되게」：작위が上がるたびに升が増える（PC）。[出る작위, 行, 列, 高さ, 種類]。押す部屋（上の ILD）は最初から全部ある＝決まりは変えない */
const ILDX=[[1,1,-3,0,'store','store'],[1,1,3,0,'vault','vault'],[2,0,-4,1.8,'city','cityL'],[2,0,4,1.8,'city','cityR'],[3,2,-4,0,'tower','towerL'],[3,2,4,0,'tower','towerR'],[4,3,-5,-1.4,'ice','ice'],[4,3,5,-1.4,'yard','yard'],[5,5,-5,-2.8,'pit','pitL'],[5,5,3,-2.8,'pit','pitR'],[6,1,-5,0,'spire','spireL'],[6,1,5,0,'spire','spireR'],[6,5,5,-2.8,'throne','throne']];
/* 12/23 열리는 공간：6 番目＝升の id。開く鍵・名前・行き先は ui_v3_zs.js の台帳 IZSPOT（無い id＝景色。その 작위 で建つ） */
const IZLOT={};ILDX.forEach(e=>IZLOT[e[5]]={kind:e[4],t:e[0]});
/* 携帯：縦坑。上から順に並べ、1 升の行（偶数行・列 0）と 2 升の行（奇数行・列 ±1）を交互に置く。続いてしまう所は通路の升で埋める。작위で行が増える＝深くなる */
function izMob(R,has){const Q=[],op=id=>izSpotOpen(id,R,IZLOT[id].t),T=id=>op(id)?'_'+id:null,pair=(a,b,z)=>{const A=T(a),B=T(b);if(A&&B)Q.push(['D',A,B,z]);else if(A||B)Q.push(['S',A||B,z])};
 pair('cityL','cityR',1.8);Q.push(['S','assoc',1.8],['D','bm','sor',1.8],['J','jail',0],['D','room','pen',0],['S','dorm',0],['D',has('moon')?'moon':T('store'),'army',0]);
 if(has('moon')&&op('store'))Q.push(['S','_store',0]);if(op('vault'))Q.push(['S','_vault',0]);pair('towerL','towerR',0);pair('spireL','spireR',0);
 Q.push(['S','rm11',-1.4],['D','rm12','rm14',-1.4],['S','rm16',-1.4],['D','rm13','dsp',-1.4]);pair('ice','yard',-1.4);
 Q.push(['S','gate',-2.8],['D','trib','rm31',-2.8]);if(has('castle'))Q.push(['S','castle',-2.8]);else if(op('pitR'))Q.push(['S','_pitR',-2.8]);pair('pitL','throne',-2.8);
 {const nx=typeof izSpotNext==='function'&&izLockOn?izSpotNext(R):[];if(nx.length===2)Q.push(['D','_~'+nx[0],'_~'+nx[1],-2.8]);else if(nx.length)Q.push(['S','_~'+nx[0],-2.8])}
 const L={},X=[],put=(k,r,c,z)=>{if(!k)return;if(k[0]==='_'){const lk=k[1]==='~',id=k.slice(lk?2:1);X.push([r,c,z,IZLOT[id].kind,lk,IZLOT[id].t,id])}else L[k]=[r,c,z]};let r=Q[0][0]==='D'?1:0;
 Q.forEach(q=>{const t=q[0],z=q[q.length-1];if(t==='D'){if(r%2===0){X.push([r,0,z,'cor']);r++}put(q[1],r,-1,z);put(q[2],r,1,z);r++}
  else{if(r%2){X.push([r,-1,z,'cor'],[r,1,z,'cor']);r++}put(q[1],r,0,z);r+=t==='J'?3:1}});
 return{L,X}}
const icell=(r,c)=>[(r+c)/2*IA,(r-c)/2*IA];

/* 部屋の殻：床・奥の壁 2 枚・手前の低い縁。x0,y0 は升の角、n は升の数（감옥は 2） */
function ishell(G,T,x0,y0,z,n,o){o=o||{};const m=.5,w=IA*n-2*m,x=x0+m,y=y0+m,H=o.h||1.5,th=.22,wall=o.wall||T.wall,flr=o.flr||T.flr,pat=o.pat||T.pat;let s='';
 s+=ipoly([ip(x,y,z),ip(x+w,y,z),ip(x+w,y+w,z),ip(x,y+w,z)],flr)+ifl(x,y,z,irc(0,0,w,w,`url(#if-${o.fp||(T.chk?'chk':'flag')})`)+irc(0,0,w,w,'url(#iao)'));
 if(!o.open){s+=ibox(x,y,z,w,th,H,imul(wall,.86),{l:wall,t:T.cap})+iwx(x,y+th,z,irc(0,0,w,H,`url(#iw-${pat})`)+irc(0,0,w,H,'url(#ish)'));
  s+=ibox(x,y,z,th,w,H,imul(wall,.86),{r:imul(wall,.74),t:T.cap})+iwy(x+th,y,z,irc(0,0,w,H,`url(#iw-${pat})`)+irc(0,0,w,H,'url(#ish)'));
  if(T.gold)s+=iwx(x,y+th,z,irc(0,H-.14,w,.07,T.trim))+iwy(x+th,y,z,irc(0,H-.14,w,.07,imul(T.trim,.8)));
  const R=T.r|0,mc={l:imul(T.cap,.8),r:imul(T.cap,.55)};
  if(R>=3)s+=ifl(x,y,z,`<rect x=".55" y=".55" width="${f1(w-1.1)}" height="${f1(w-1.1)}" fill="none" stroke="${T.trim}" stroke-width=".07" opacity=".55"/>`);
  if(R>=1){for(let i=0;i<Math.floor((w-.5)/.9);i++)s+=ibox(x+.5+i*.9,y,z+H,.42,th,.17,T.cap,mc)+ibox(x,y+.5+i*.9,z+H,th,.42,.17,T.cap,mc);
   if(!o.noban)s+=iban(x+w*.6,y+th+.02,z+H-.1,T.ban,1)+(R>=2?iban(x+th+.02,y+w*.6,z+H-.1,T.ban,0):'')}
  if(R>=2){const pc=imul(wall,1.1),ph=H+.55;s+=ibox(x-.1,y-.1,z,.46,.46,ph,pc,{t:T.cap})+(R>=4?ibox(x-.17,y-.17,z+ph,.6,.6,.1,T.trim)+ipyr(x-.1,y-.1,z+ph+.1,.46,.46,.5,T.trim):ipyr(x-.1,y-.1,z+ph,.46,.46,.36,T.cap));
   if(R>=3)s+=ibox(x+w-.34,y-.06,z,.38,.38,H+.28,pc,{t:T.cap})+ibox(x-.06,y+w-.34,z,.38,.38,H+.28,pc,{t:T.cap})+(R>=4?ibox(x+w-.38,y-.1,z+H+.28,.46,.46,.08,T.trim)+ibox(x-.1,y+w-.38,z+H+.28,.46,.46,.08,T.trim):'');
   if(T.cry){s+=ipyr(x-.02,y-.02,z+ph+.55,.3,.3,.75,'#d9b8ff');const q=ip(x+.13,y+.13,z+ph+.95);G.glow.push([q[0],q[1],56,'#b77bff','pu'])}}}
 return s}
/* 手前の縁（部屋の中身を描いた後に重ねる） */
function irim(T,x0,y0,z,n,o){o=o||{};const m=.5,w=IA*n-2*m,x=x0+m,y=y0+m,h=o.rim==null?.16:o.rim,c=o.wall||T.wall;if(o.open||!h)return '';
 return ibox(x,y+w-.14,z,w,.14,h,imul(c,.9),{t:T.cap})+ibox(x+w-.14,y,z,.14,w,h,imul(c,.9),{t:T.cap})}
function itorch(G,x,y,z,T,wallx){const[px,py]=ip(x,y,z+1.05);G.glow.push([px,py-4,74,T.fire,'fl']);
 return `<path d="M${f1(px)} ${f1(py+7)}v-7" stroke="#3a2a1a" stroke-width="2"/><path d="M${f1(px-2.6)} ${f1(py)}q2.6 -9 2.6 -9q2.6 9 2.6 9a2.6 2.6 0 0 1 -5.2 0" fill="${T.fire}"/><circle cx="${f1(px)}" cy="${f1(py-1)}" r="1.5" fill="#fff3c4"/>`}
function iban(x,y,z,c,onx){if(!c)return '';const body=`<path d="M0 0H.5V.95L.25 .75L0 .95Z" fill="${c}"/><path d="M.06 0V.78M.44 0V.78" stroke="#d8b56c" stroke-width=".035" opacity=".8"/><rect x="-.04" y="-.03" width=".58" height=".07" fill="#d8b56c"/>`;
 const[a,b]=ip(x,y,z);return `<g transform="matrix(${onx?IH:-IH},${IV},0,${IZ},${f1(a)},${f1(b)})">${body}</g>`}

/* ── 部屋ごとの中身。L＝升の角から .5 入った部屋の角（x,y）、w＝部屋の幅（4 か 9）、z＝床 */
const IROOM={
 assoc(G,T,x,y,z,St){const H=2.9+St.rank*.2,c='#2c3440';let s=ifl(x-.5,y-.5,z,irc(0,0,5,5,'#2b2d31')+`<path d="M0 4.2H5M4.2 0V5" stroke="#e8d27a" stroke-width=".05" stroke-dasharray=".3 .25" opacity=".55"/>`);
  s+=ibox(x+.5,y+.4,z,3,2.6,H,c,{l:'#28303b',r:'#1b212a',t:'#3a4350'});
  const win=(w,h)=>{let o='';for(let i=0;i<Math.floor(w/.42);i++)for(let j=0;j<Math.floor((h-.6)/.42);j++){const lit=(i*7+j*13+St.rank*3)%5;o+=irc(.14+i*.42,.55+j*.42,.28,.26,lit<2?'#ffd98a':lit<3?'#9fd3ff':'#141a22')}return o};
  s+=iwx(x+.5,y+3,z,win(3,H)+irc(1.1,0,.8,.5,'#0b0e12')+irc(.9,.5,1.2,.08,'#d8b56c'))+iwy(x+3.5,y+.4,z,`<g opacity=".7">${win(2.6,H)}</g>`);
  s+=ibox(x+1.2,y+1,z+H,.7,.6,.25,'#465160')+ibox(x+2.5,y+1.6,z+H,.5,.5,.18,'#465160');const[ax,ay]=ip(x+1.5,y+1.3,z+H+.25);s+=`<path d="M${f1(ax)} ${f1(ay)}v-26" stroke="#8a94a2" stroke-width="1.2"/><circle cx="${f1(ax)}" cy="${f1(ay-26)}" r="1.6" fill="#ff4b3a"/>`;G.glow.push([ax,ay-26,20,'#ff4b3a','bl']);
  s+=ibox(x+.2,y+3.5,z,.9,.45,.3,'#16181c')+ibox(x+.3,y+3.55,z+.3,.6,.35,.18,'#22262c');const[lx,ly]=ip(x+3.9,y+3.9,z+1.5);s+=`<path d="M${f1(lx)} ${f1(ly+45)}V${f1(ly)}" stroke="#555d68" stroke-width="1.6"/><circle cx="${f1(lx)}" cy="${f1(ly)}" r="2.4" fill="#fff0c0"/>`;G.glow.push([lx,ly+6,52,'#ffe2a0','']);
  s+=ifig(x+2.2,y+3.6,z,'#2a2f3a',.9,'#e6c3a8')+ifig(x+2.7,y+3.75,z,'#4a2228',.9,'#e6c3a8');return s},
 bm(G,T,x,y,z,St){let s=ifl(x-.5,y-.5,z,irc(0,0,5,5,'#2e2a27')+irc(0,0,5,5,'url(#if-flag)'));
  s+=ibox(x,y,z,4,.3,2.2,'#3a3430',{l:'#4a423c',t:'#2a2522'})+iwx(x,y+.3,z,irc(0,0,4,2.2,'url(#iw-brick)')+irc(.4,1.1,.5,.6,'#ffd27a','opacity=".8"')+irc(2.6,1.3,.45,.5,'#141210')+irc(1.5,0,.7,1.3,'#0c0a09'));
  s+=ibox(x,y,z,.3,4,1.6,'#3a3430',{r:'#2c2724',t:'#2a2522'});
  [['#6a2a7a',.7,1.1],['#8a2420',2.2,1.1],['#2a5a4a',1.4,2.6]].slice(0,St.rank>=2?3:2).forEach(([c,a,b],i)=>{s+=ibox(x+a,y+b,z,1.15,.7,.42,'#5b4630');s+=ibox(x+a-.08,y+b-.08,z+.95,1.31,.86,.07,c,{l:imul(c,.8),r:imul(c,.55)});const p=ip(x+a+.1,y+b+.7,z),q=ip(x+a+1.05,y+b+.7,z);s+=`<path d="M${f1(p[0])} ${f1(p[1])}v-29M${f1(q[0])} ${f1(q[1])}v-29" stroke="#3a2a1a" stroke-width="1.3"/>`;
   s+=ibox(x+a+.15,y+b+.12,z+.42,.25,.2,.14,['#d8b56c','#b9c7d6','#c95a5a'][i])+ibox(x+a+.6,y+b+.2,z+.42,.3,.25,.1,['#7ec9a0','#e2c27a','#9a7bd0'][i]);const[lx,ly]=ip(x+a+.55,y+b+.35,z+.9);G.glow.push([lx,ly,34,'#ffb45a','fl']);s+=`<circle cx="${f1(lx)}" cy="${f1(ly)}" r="1.8" fill="#ffd98a"/>`});
  s+=ibox(x+3.1,y+2.9,z,.6,.6,.5,'#5b4630')+ibox(x+3.2,y+3,z+.5,.4,.4,.35,'#6a5238')+ifig(x+1.3,y+2,z,'#3a2f4a',.95,'#d9b89e')+ifig(x+2.9,y+1.95,z,'#2f2a26',.95,'#d9b89e')+iwalk(G,[x+.7,y+3.55,z],[x+3.5,y+3.55,z],'#4b3a2a','#e0c0a6',.9,9);return s},
 sor(G,T,x,y,z,St){let s=ifl(x-.5,y-.5,z,irc(0,0,5,5,'#35302b')+irc(1.7,0,1.6,5,'#3f3932')+irc(0,0,5,5,'url(#if-flag)'));
  s+=ibox(x,y,z,1.3,.5,2.6,'#5d564e',{t:'#6e665c'})+ibox(x+2.7,y,z,1.3,.5,2.6,'#5d564e',{t:'#6e665c'})+ibox(x,y,z+2.6,4,.5,.5,'#6a6258',{t:'#7b7267'});
  s+=iwx(x+1.3,y+.5,z,irc(0,0,1.4,2.6,'#07080a')+`<path d="${[0,.28,.56,.84,1.12,1.4].map(v=>`M${v} 2.6V.9`).join('')}M0 1.5H1.4M0 2.1H1.4" stroke="#4b5058" stroke-width=".07"/>`)+iwx(x,y+.5,z,irc(0,0,1.3,2.6,'url(#iw-brick)')+irc(2.7,0,1.3,2.6,'url(#iw-brick)'));
  s+=iban(x+.4,y+.52,z+2.3,'#8a2420',1)+iban(x+3.1,y+.52,z+2.3,'#8a2420',1)+itorch(G,x+.2,y+.7,z,T)+itorch(G,x+3.8,y+.7,z,T);
  s+=ibox(x+.3,y+2.4,z,.9,.25,.8,'#4b3a2a')+ifig(x+1.9,y+2.2,z,'#3f5a36',1,'#6f8f4a')+ifig(x+2.5,y+2.7,z,'#35502f',1,'#6f8f4a')+ifig(x+3.2,y+2,z,'#5a3a2a',1.25,'#7a8a52');return s},
 jail(G,T,x,y,z,St){const n=St.jail,cw=1.55,dv=(cx,yy,d)=>ibox(cx-.11,yy,z,.1,d,.3,imul(T.wall,.9),{t:T.cap})+ibary(cx-.06,yy,z+.3,d,.95);let s='';
  s+=ifl(x,y,z,irc(.3,2.6,8.4,3.7,'#ffffff','opacity=".05"'));if(T.carpet)s+=ifl(x,y,z,irc(.3,3.9,8.4,1.2,T.carpet)+irc(.3,3.98,8.4,.07,T.trim)+irc(.3,4.95,8.4,.07,T.trim));
  for(let i=0;i<5;i++){const cx=x+.5+i*1.66,k=i;s+=ifl(cx,y+.25,z,irc(0,0,cw,2.1,'#0005')+irc(.15,.25,1.25,.5,'#6b5a34')+irc(.15,.25,1.25,.5,'url(#if-straw)'));if(i)s+=dv(cx,y+.25,2.1);if(k<n)s+=ilie(cx+.78,y+1.35,z,k);if(k+10<n)s+=ilie(cx+.7,y+.6,z,k+3);s+=ibarx(cx,y+2.35,z,cw,1.25)}
  s+=itorch(G,x+1.3,y+2.5,z,T)+itorch(G,x+4.6,y+2.5,z,T)+itorch(G,x+7.9,y+2.5,z,T)+iwalk(G,[x+1.9,y+4.45,z],[x+7.3,y+4.45,z],'#3f5a36','#6f8f4a',1.05,11);
  if(n>12)s+=ifig(x+7.2,y+4.6,z,'#35502f',1,'#6f8f4a');
  const[bx,by]=ip(x+1.2,y+4.5,z);s+=icyl(x+1.2,y+4.5,z,.24,.45,'#3a3a40','#ff8a2a');G.glow.push([bx,by-18,110,T.fire,'fl']);const[mx,my]=ip(x+4.5,y+4.5,z);G.glow.push([mx,my,250,'#ffcf9a','']);
  for(let i=0;i<5;i++){const cx=x+.5+i*1.66,k=i+5;s+=ifl(cx,y+6.5,z,irc(0,0,cw,2.2,'#0005')+irc(.15,1.4,1.25,.5,'#6b5a34')+irc(.15,1.4,1.25,.5,'url(#if-straw)'))+ibarx(cx,y+6.5,z,cw,1.25);if(i)s+=dv(cx,y+6.5,2.2);if(k<n)s+=ilie(cx+.78,y+7.5,z,k);if(k+10<n)s+=ilie(cx+.7,y+8.25,z,k+2)}
  s+=ibox(x+7.9,y+3.6,z,.7,.5,.5,'#4b3a2a')+iban(x+.24,y+4.2,z+1.45,T.ban,0);if(T.statue)s+=ibox(x+8.2,y+5.3,z,.5,.5,.3,'#8f8c9c')+ifig(x+8.45,y+5.55,z+.3,'#a9a6b6',1.15,'#bcb9c9');return s},
 pen(G,T,x,y,z,St){let s=ifl(x,y,z,irc(.2,.2,3.6,3.6,'#6b5a34')+irc(.2,.2,3.6,3.6,'url(#if-straw)'));const post=(a,b)=>ibox(x+a,y+b,z,.12,.12,.8,'#5b4630');
  for(let i=0;i<=4;i++)s+=post(.15+i*.9,.15)+post(.15,.15+i*.9);s+=iwx(x+.15,y+.21,z,`<path d="M0 .35H3.7M0 .68H3.7" stroke="#6a5238" stroke-width=".08"/>`)+iwy(x+.21,y+.15,z,`<path d="M0 .35H3.7M0 .68H3.7" stroke="#523f2a" stroke-width=".08"/>`);
  const n=St.pen;for(let k=0;k<n;k++){const a=.6+((k*37)%29)/10,b=.6+((k*53)%31)/10.5;s+=k%3?istd(x+a,y+b,z,k):ilie(x+a,y+b,z,k)}
  s+=ibox(x+2.3,y+.5,z,1.2,.35,.22,'#4b3a2a',{t:'#7a6a3a'});for(let i=0;i<=4;i++)s+=post(.15+i*.9,3.75)+post(3.75,.15+i*.9);
  s+=iwx(x+.15,y+3.81,z,`<path d="M0 .35H3.7M0 .68H3.7" stroke="#6a5238" stroke-width=".08"/>`)+iwy(x+3.81,y+.15,z,`<path d="M0 .35H3.7M0 .68H3.7" stroke="#523f2a" stroke-width=".08"/>`);return s},
 dorm(G,T,x,y,z,St){let s=ifl(x,y,z,irc(1.1,1.1,2.4,2.2,'#7a2f3a')+irc(1.2,1.2,2.2,2,'#8f3b47')+irc(1.2,1.2,2.2,2,'url(#if-rug)'));const cap=Math.min(6,St.dormCap),n=St.dorm;
  for(let k=0;k<cap;k++){const onx=k<3,a=onx?.45+k*1.2:.35,b=onx?.4:1.9+(k-3)*.7;if(k>=5)break;s+=onx?ibox(x+a,y+b,z,.85,1.25,.28,'#5b4630')+ibox(x+a+.04,y+b+.3,z+.28,.77,.92,.1,'#b8404a')+ibox(x+a+.1,y+b+.05,z+.28,.65,.26,.12,'#f1e8dc'):ibox(x+a,y+b,z,1.2,.6,.28,'#5b4630')+ibox(x+a+.28,y+b+.04,z+.28,.9,.52,.1,'#b8404a')+ibox(x+a+.04,y+b+.08,z+.28,.24,.44,.12,'#f1e8dc')}
  for(let k=0;k<Math.min(n,5);k++)s+=istd(x+1.5+(k%3)*.75,y+1.7+Math.floor(k/3)*.8+(k%2)*.2,z,k+2);
  s+=ibox(x+3.2,y+.35,z,.6,.4,.9,'#6a4a2f')+ibox(x+3.3,y+.4,z+.9,.4,.3,.5,'#3a2a1c',{t:'#c9d6e2'});const[lx,ly]=ip(x+3.6,y+3.4,z+.9);s+=icyl(x+3.6,y+3.4,z,.07,.9,'#8a6a3a')+`<path d="M${f1(lx-6)} ${f1(ly)}h12l-3 -8h-6z" fill="#ffd9a0"/>`;G.glow.push([lx,ly+2,70,'#ffcf8a','']);return s},
 room(G,T,x,y,z,St){let s=ifl(x,y,z,irc(1,1.2,2.2,1.9,'#3d2a22')+irc(1.1,1.3,2,1.7,'#5a3328'));
  s+=ibox(x+.4,y+.35,z,1.6,.4,1.25,'#4b3626')+iwx(x+.4,y+.75,z,[0,1,2].map(r=>irc(.06,.12+r*.38,1.48,.28,'#241a12')+[0,1,2,3,4,5].map(i=>irc(.1+i*.24,.14+r*.38,.16,.24,['#7a2a2a','#2a4a6a','#6a5a2a','#3a5a3a','#5a3a6a','#8a6a3a'][(i+r)%6])).join('')).join(''));
  s+=ibox(x+1.5,y+1.7,z,1.5,.8,.5,'#6a4a2f',{t:'#7d5a3a'})+ifl(x+1.7,y+1.85,z+.5,irc(0,0,.5,.36,'#efe6d2')+irc(.6,.05,.3,.4,'#d8ccb0'))+ibox(x+2,y+2.7,z,.4,.4,.35,'#4b3626');const[lx,ly]=ip(x+2.8,y+1.9,z+.5);s+=`<path d="M${f1(lx)} ${f1(ly)}v-6" stroke="#f1e8dc" stroke-width="1.6"/><circle cx="${f1(lx)}" cy="${f1(ly-8)}" r="1.5" fill="#ffd27a"/>`;G.glow.push([lx,ly-8,54,'#ffc46a','fl']);
  s+=ibox(x+.35,y+2.6,z,.6,1.1,.3,'#5b4630')+ibox(x+.37,y+2.9,z+.3,.56,.78,.1,'#3a3f5a')+iwy(x+.24,y+1.2,z,irc(0,.7,.9,.5,'#3a2a1c')+[0,1,2,3].map(i=>`<circle cx="${.15+i*.2}" cy=".95" r=".06" fill="#d8b56c"/>`).join(''))+ifig(x+2.4,y+2.45,z,'#2a2630',1.1,'#d9b89e')+iban(x+2.9,y+.26,z+1.4,T.ban,1);return s},
 army(G,T,x,y,z,St){let s='';const tent=(a,b,c)=>ibox(x+a,y+b,z,1.3,1.3,.25,imul(c,.8))+ipyr(x+a-.05,y+b-.05,z+.25,1.4,1.4,1.05,c)+`<path d="M${ip(x+a+.65,y+b+1.3,z).map(f1).join(' ')}l-5 -16l10 0z" fill="#0b0908"/>`;
  /* 천막は 병력 상한（작위ごとに +TCAP）に合わせて増える */
  const nt=2+(St.rank>=2?1:0)+(St.rank>=4?1:0),TS=[[.4,.4,'#6a5a3a'],[2.1,.35,'#5a4a34'],[3,1.6,'#64543a'],[.35,2.05,'#5e4e36']].slice(0,nt).sort((a,b)=>a[0]+a[1]-b[0]-b[1]);
  s+=TS.map(t=>tent(t[0],t[1],t[2])).join('')+(nt<4?ibox(x+.3,y+2.2,z,.25,1.2,.9,'#4b3a2a')+iwy(x+.56,y+2.2,z,`<path d="M.2 0V.95M.5 0V1.05M.8 0V.9M1.05 0V1" stroke="#aab2bc" stroke-width=".05"/>`):'');
  const[fx,fy]=ip(x+2.5,y+2.6,z);s+=`<ellipse cx="${f1(fx)}" cy="${f1(fy)}" rx="9" ry="4.5" fill="#2a2420"/><path d="M${f1(fx-4)} ${f1(fy)}q4 -15 4 -15q4 15 4 15a4 4 0 0 1 -8 0" fill="${T.fire}"/><path d="M${f1(fx-2)} ${f1(fy)}q2 -8 2 -8q2 8 2 8a2 2 0 0 1 -4 0" fill="#ffe9a8"/>`;G.glow.push([fx,fy-8,78,T.fire,'fl']);iember(G,x+2.5,y+2.6,z+.5,'#ffd27a');ismoke(G,x+2.5,y+2.6,z+.9,'#8a8580');
  const n=St.army,cs=['#3f5a36','#35502f','#5a4a34','#4a3a5a'];for(let k=0;k<n;k++){const a=1.3+((k*41)%23)/10,b=2.2+((k*29)%15)/10;s+=ifig(x+a,y+b,z,cs[k%4],k%4===2?1.25:1,k%4===3?'#8a7ab0':'#6f8f4a')}
  s+=iban(x+3.3,y+.26,z+1.45,T.ban||'#5a4a34',1)+iwalk(G,[x+.9,y+3.75,z],[x+3.6,y+3.75,z],'#4a3a5a','#8a7ab0',1.1,7);return s},
 moon(G,T,x,y,z,St){const[cx,cy]=ip(x+2,y+2,z);let s=`<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="62" ry="31" fill="#1a1030"/><ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="54" ry="27" fill="none" stroke="#c9a2ff" stroke-width="1.4"/><ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="38" ry="19" fill="none" stroke="#e9dcff" stroke-width=".9" stroke-dasharray="4 3"/>`;
  s+=ibox(x+1.5,y+1.6,z,1,.8,.4,'#4a4068',{t:'#6a5a9a'})+ilie(x+2,y+2,z+.4,3);for(let k=0;k<6;k++){const a=k/6*6.283,p=ip(x+2+Math.cos(a)*1.5,y+2+Math.sin(a)*1.5,z);s+=`<path d="M${f1(p[0])} ${f1(p[1])}v-5" stroke="#f1e8dc" stroke-width="1.4"/><circle cx="${f1(p[0])}" cy="${f1(p[1]-6)}" r="1.2" fill="#e9dcff"/>`}
  G.glow.push([cx,cy-30,120,'#c9a2ff','pu']);s+=`<circle cx="${f1(cx+10)}" cy="${f1(cy-92)}" r="13" fill="#f4efff"/>`;G.glow.push([cx+10,cy-92,60,'#efe6ff','']);return s},
 rm11(G,T,x,y,z,St){let s=ibox(x+.35,y+.35,z,1.5,.8,.95,'#6a4638',{t:'#4a322a'})+iwx(x+.35,y+1.15,z,irc(.3,.12,.9,.55,'#120a06','rx=".2"')+irc(.42,.16,.66,.42,St.cook?'#ff8a2a':'#5a2a14','rx=".15"'));const[ox,oy]=ip(x+1.1,y+1.2,z+.35);if(St.cook)G.glow.push([ox,oy,62,'#ff8a2a','fl']);
  ismoke(G,x+.68,y+.62,z+2.45,St.cook?'#d8d2c8':'#8a8580');if(St.cook)ibub(G,x+2.7,y+1.2,z+.72,'#e8efe0');
  s+=ibox(x+.5,y+.45,z+.95,.35,.35,1.5,'#4a322a')+icyl(x+2.7,y+1.2,z+.18,.48,.5,'#2e2e33','#6f8a3a')+icyl(x+2.7,y+1.2,z,.3,.18,'#3a2a1c','#ff7a2a');const[kx,ky]=ip(x+2.7,y+1.2,z+.7);G.glow.push([kx,ky+14,44,'#ff7a2a','fl']);G.glow.push([kx,ky-22,40,'#e8efe0','st']);
  s+=ibox(x+.5,y+2.6,z,1.7,.7,.5,'#6a4a2f',{t:'#8a6a48'})+ifl(x+.7,y+2.7,z+.5,irc(0,0,.5,.4,'#c9b08a')+irc(.7,.1,.35,.08,'#c9d0d8')+irc(.62,.08,.1,.12,'#3a2a1c'))+iwy(x+.24,y+1.5,z,[0,1,2].map(i=>`<circle cx="${.3+i*.42}" cy="1" r=".16" fill="#2e2e33"/><path d="M${.3+i*.42} 1.16V1.4" stroke="#2e2e33" stroke-width=".05"/>`).join(''));
  s+=ifig(x+2,y+2.2,z,'#3f5a36',.95,'#6f8f4a')+ibox(x+3.2,y+2.9,z,.5,.5,.4,'#5b4630')+ibox(x+3.25,y+3.4,z,.4,.4,.3,'#5b4630');return s},
 rm12(G,T,x,y,z,St){let s=ifl(x,y,z,`<ellipse cx="2.2" cy="2.3" rx=".9" ry=".7" fill="#4a0f12" opacity=".7"/><ellipse cx="1.3" cy="1.4" rx=".5" ry=".35" fill="#4a0f12" opacity=".5"/><circle cx="2.2" cy="2.3" r=".16" fill="#0b0908"/>`);
  const a=ip(x+.4,y+1,z+1.55),b=ip(x+3.8,y+1,z+1.55);s+=`<path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}" stroke="#3a3f46" stroke-width="2.4"/><path d="M${f1(a[0])} ${f1(a[1]+47)}V${f1(a[1])}M${f1(b[0])} ${f1(b[1]+47)}V${f1(b[1])}" stroke="#3a3f46" stroke-width="2"/>`;
  [.9,1.7,2.5,3.3].forEach((t,i)=>{const p=ip(x+t,y+1,z+1.5);s+=`<path d="M${f1(p[0])} ${f1(p[1])}v6" stroke="#9aa3ad" stroke-width="1"/><rect x="${f1(p[0]-3.6)}" y="${f1(p[1]+6)}" width="7.2" height="${i%2?21:17}" rx="3.4" fill="${i%2?'#b4474a':'#c96a62'}"/><path d="M${f1(p[0]-1.2)} ${f1(p[1]+9)}v${i%2?14:10}" stroke="#f0d9c8" stroke-width="1" opacity=".7"/>`});
  s+=ibox(x+.6,y+2.5,z,1.2,.8,.55,'#6a4a2f',{t:'#8a3a34'})+ifl(x+.8,y+2.7,z+.55,irc(.5,.05,.3,.1,'#c9d0d8')+irc(.42,.03,.1,.14,'#3a2a1c'))+icyl(x+3.3,y+2.9,z,.3,.55,'#5b4630','#5a1518')+ifig(x+2.5,y+2.9,z,'#5a3a2a',1.25,'#7a8a52');return s},
 rm14(G,T,x,y,z,St){let s='';[[.9,.9,'#3fe0a0'],[2.1,.8,'#59c8ff'],[3.2,1.1,'#b77bff']].forEach(([a,b,c],i)=>{s+=icyl(x+a,y+b,z,.42,.2,'#3a3a44')+icyl(x+a,y+b,z+.2,.36,.55+(St.ext?.25:0),imul(c,.55),c);const[px,py]=ip(x+a,y+b,z+.2),rx=.38*45.2;s+=`<path d="M${f1(px-rx)} ${f1(py-48)}V${f1(py)}M${f1(px+rx)} ${f1(py-48)}V${f1(py)}" stroke="#cfe9ff" stroke-width="1" opacity=".5"/><ellipse cx="${f1(px)}" cy="${f1(py-48)}" rx="${f1(rx)}" ry="${f1(rx/2)}" fill="#cfe9ff" opacity=".18" stroke="#cfe9ff" stroke-width=".8"/>`;G.glow.push([px,py-22,56,c,'pu']);if(St.ext)ibub(G,x+a,y+b,z+.5,c)});
  s+=ibox(x+.5,y+2.6,z,1.8,.7,.5,'#3a3344',{t:'#4a4258'})+[0,1,2,3].map(i=>ibox(x+.65+i*.4,y+2.8,z+.5,.16,.16,.26,['#3fe0a0','#ff6a6a','#59c8ff','#ffd27a'][i])).join('')+ifig(x+2.9,y+2.7,z,'#4a2a6a',1.1,'#d8d0c0');
  const p=ip(x+.9,y+.9,z+1.1),q=ip(x+3.2,y+1.1,z+1.1);s+=`<path d="M${f1(p[0])} ${f1(p[1])}Q${f1((p[0]+q[0])/2)} ${f1(p[1]-26)} ${f1(q[0])} ${f1(q[1])}" stroke="#6a6f7a" stroke-width="1.6" fill="none"/>`;return s},
 rm16(G,T,x,y,z,St){let s=ifl(x,y,z,`<ellipse cx="2.1" cy="2.2" rx="1.7" ry="1.4" fill="#3a4a1a" opacity=".55"/><ellipse cx="2.9" cy="3" rx=".7" ry=".5" fill="#8aa03a" opacity=".4"/>`);
  const pod=(a,b,k)=>{const[px,py]=ip(x+a,y+b,z);G.glow.push([px,py-10,34,'#c8e05a','pu']);return `<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="9" ry="4" fill="#000" opacity=".4"/><ellipse cx="${f1(px)}" cy="${f1(py-10)}" rx="${k?8:6.5}" ry="${k?12:10}" fill="#8a9a3a"/><ellipse cx="${f1(px-2)}" cy="${f1(py-13)}" rx="${k?4:3}" ry="${k?7:6}" fill="#c8d86a" opacity=".75"/><ellipse cx="${f1(px+1)}" cy="${f1(py-8)}" rx="2.2" ry="4" fill="#e9c5ab" opacity="${k?'.8':'0'}"/>`};
  /* 고치は 작위ごとに 1 つ増える（착유 の枠 2＋작위 と同じ伸び方） */
  const PD=[[.8,.9],[1.8,.7],[2.9,.9],[.9,2.1],[3.3,2.1],[1.4,3.1],[2.7,3.3],[3.7,3.2],[.5,3.4],[3.7,1.1]].slice(0,4+St.rank).map((q,i)=>[q[0],q[1],St.farm>i]).sort((a,b)=>a[0]+a[1]-b[0]-b[1]),bk=PD.filter(q=>q[0]+q[1]<4.2),fr=PD.filter(q=>q[0]+q[1]>=4.2);
  s+=iwx(x,y+.22,z,`<path d="M.3 1.5L1.2 .4M1.2 1.5L.5 .6M2.4 1.5L3.4 .5M3.5 1.5L2.6 .7M1.6 1.5V.7" stroke="#d8e0c8" stroke-width=".03" opacity=".5"/>`)+bk.map(q=>pod(q[0],q[1],q[2])).join('');
  const[qx,qy]=ip(x+2.2,y+2,z);s+=`<ellipse cx="${f1(qx)}" cy="${f1(qy-4)}" rx="17" ry="9" fill="#5a3a5a"/><ellipse cx="${f1(qx-3)}" cy="${f1(qy-7)}" rx="9" ry="4.5" fill="#7a5a7a" opacity=".8"/><circle cx="${f1(qx+15)}" cy="${f1(qy-12)}" r="5.5" fill="#4a2a4a"/><path d="M${f1(qx+17)} ${f1(qy-17)}l4 -8M${f1(qx+13)} ${f1(qy-17)}l-2 -8" stroke="#4a2a4a" stroke-width="1.2"/>`+fr.map(q=>pod(q[0],q[1],q[2])).join('');return s},
 rm13(G,T,x,y,z,St){let s=ibox(x+.35,y+.35,z,1.6,1,1.1,'#5a4a44',{t:'#3a3230'})+iwx(x+.35,y+1.35,z,irc(.35,.1,.9,.7,'#120a06','rx=".35"')+irc(.48,.14,.64,.5,'#ff6a1a','rx=".25"'))+ibox(x+.6,y+.5,z+1.1,.5,.5,1.7,'#4a3e3a');const[fx,fy]=ip(x+1.15,y+1.4,z+.4);G.glow.push([fx,fy,110,'#ff6a1a','fl']);iember(G,x+.85,y+.75,z+2.8,'#ffb04a');iember(G,x+2.4,y+2.2,z+.7,'#ffd27a');ismoke(G,x+.85,y+.75,z+2.9,'#a8a098');
  s+=icyl(x+2.4,y+2.2,z,.22,.4,'#5b4630')+ibox(x+2.05,y+2,z+.4,.7,.36,.2,'#2e3036',{t:'#4a4e58'})+ifig(x+2.9,y+2.5,z,'#5a3a2a',1.2,'#7a8a52');const[ax,ay]=ip(x+2.4,y+2.2,z+.6);G.glow.push([ax,ay-4,26,'#ffd27a','sp']);
  s+=icyl(x+3.3,y+1,z,.3,.55,'#5b4630','#2a4a6a')+[0,1,2].map(i=>ibox(x+.6+i*.38,y+2.9,z,.3,.6,.14,'#9aa3ad')).join('')+ibox(x+.78,y+2.95,z+.14,.3,.6,.14,'#aab2bc')+iwy(x+.24,y+2,z,`<path d="M.3 .3V1.1M.6 .3V1.2M.9 .3V1" stroke="#aab2bc" stroke-width=".06"/>`);return s},
 dsp(G,T,x,y,z,St){/* 갱도は 작위で増える（일터の枠 2＋작위 と同じ伸び方） */
  const ns=1+(St.rank>=2?1:0)+(St.rank>=4?1:0),E=ns===1?[[1.2,1.6]]:ns===2?[[.45,1.25],[2.3,1.25]]:[[.15,1.1],[1.45,1.1],[2.75,1.1]];
  let s=iwx(x,y+.22,z,E.map(([a,w])=>irc(a,0,w,1.3,'#050506')+`<path d="M${f1(a-.1)} 0V1.4H${f1(a+w+.1)}V0" stroke="#6a4a2f" stroke-width=".16" fill="none"/>`).join(''))+ifl(x,y,z,E.map(([a,w])=>{const m=a+w/2;return `<path d="M${f1(m-.3)} .3V3.9M${f1(m+.3)} .3V3.9" stroke="#5a5f68" stroke-width=".06"/><path d="${[.6,1.1,1.6,2.1,2.6,3.1,3.6].map(v=>`M${f1(m-.45)} ${v}H${f1(m+.45)}`).join('')}" stroke="#4b3a2a" stroke-width=".09"/>`}).join(''));
  s+=ibox(x+1.6,y+2.1,z+.12,.8,1,.42,'#4a4038',{t:'#2a2420'})+ifl(x+1.7,y+2.2,z+.54,`<circle cx=".2" cy=".2" r=".13" fill="#d8b56c"/><circle cx=".45" cy=".5" r=".12" fill="#b9c7d6"/><circle cx=".25" cy=".65" r=".1" fill="#d8b56c"/>`);
  [[.5,2.9,.5],[.8,3.3,.3],[3.2,1.2,.45],[3.5,1.7,.28]].forEach(([a,b,h])=>{s+=ibox(x+a,y+b,z,.45,.4,h,'#4a443e')});
  const n=Math.max(2,Math.min(4,St.work+1));for(let k=0;k<n;k++)s+=istd(x+.7+k*.75,y+1.5+(k%2)*.5,z,k+5);s+=ifig(x+3.3,y+3,z,'#5a3a2a',1.2,'#7a8a52')+itorch(G,x+.6,y+.3,z,T)+itorch(G,x+3.4,y+.3,z,T);return s},
 gate(G,T,x,y,z,St){const[cx,cy]=ip(x+2,y+1.6,z);let s=ibox(x+.9,y+1.2,z,2.2,1,.25,'#4a4a56',{t:'#5a5a68'})+ibox(x+1.2,y+2.2,z,1.6,.4,.12,'#4a4a56',{t:'#5a5a68'});
  s+=`<ellipse cx="${f1(cx)}" cy="${f1(cy-52)}" rx="34" ry="50" fill="url(#igate)"/><ellipse cx="${f1(cx)}" cy="${f1(cy-52)}" rx="34" ry="50" fill="none" stroke="#3a3a48" stroke-width="9"/><ellipse cx="${f1(cx)}" cy="${f1(cy-52)}" rx="34" ry="50" fill="none" stroke="#7fd0ff" stroke-width="1.4" stroke-dasharray="3 9"/>`;G.glow.push([cx,cy-52,130,'#59b8ff','pu']);
  [[.5,.6],[3.5,.7],[.5,3.2],[3.5,3.3]].forEach(([a,b])=>{s+=ibox(x+a-.15,y+b-.15,z,.3,.3,.7,'#4a4a56',{t:'#8fe0ff'})});
  /* 포로 우리は 枠（2→4→6）の半分の数。中の人は本当の数 */
  [[3.15,1.5],[3.2,2.6],[.3,2.5]].slice(0,Math.max(1,Math.round(St.acap/2))).forEach(([a,b],i)=>{s+=ibox(x+a,y+b,z,.75,.75,.07,'#2a2a30')+(St.alien>i*2?istd(x+a+.38,y+b+.42,z+.07,i+3):'')+(St.alien>i*2+1?istd(x+a+.2,y+b+.25,z+.07,i+6):'')+ibarx(x+a,y+b+.75,z+.07,.75,.85)+ibary(x+a+.75,y+b,z+.07,.75,.85)+ibox(x+a,y+b,z+.92,.75,.75,.05,'#4a4a56')});
  s+=[0,1,2].map(i=>ibox(x+.9+i*.8,y+3.4,z,.55,.12,.38,i%2?'#1c1c1c':'#e8c22a')).join('')+ifig(x+1.5,y+3,z,'#2a2f3a',.95,'#e6c3a8');return s},
 rm31(G,T,x,y,z,St){let s='';for(let i=0;i<9;i++)s+=ibox(x+.3+i*.4,y+.4,z,.22,.22,1.1,'#4a3626')+ipyr(x+.27+i*.4,y+.37,z+1.1,.28,.28,.4,'#5a4230');for(let i=0;i<4;i++)s+=ibox(x+.3,y+.8+i*.4,z,.22,.22,1.1,'#4a3626')+ipyr(x+.27,y+.77+i*.4,z+1.1,.28,.28,.4,'#5a4230');
  s+=iban(x+1.1,y+.66,z+1.5,'#b3271f',1)+iban(x+2.6,y+.66,z+1.5,'#b3271f',1);const[fx,fy]=ip(x+2.1,y+2.3,z);s+=`<ellipse cx="${f1(fx)}" cy="${f1(fy)}" rx="9" ry="4.5" fill="#2a2420"/><path d="M${f1(fx-4)} ${f1(fy)}q4 -15 4 -15q4 15 4 15a4 4 0 0 1 -8 0" fill="#ff5a2a"/>`;G.glow.push([fx,fy-8,St.warn?130:70,St.warn?'#ff2a1a':'#ff5a2a',St.warn?'al':'fl']);
  [[1.1,2.9],[3.2,1.6],[3.1,3.1]].forEach(([a,b],i)=>{s+=ifig(x+a,y+b,z,['#6a2a2a','#5a2020','#7a3a2a'][i],1.1,'#c9a08a')});const p=ip(x+.9,y+2,z);s+=`<path d="M${f1(p[0])} ${f1(p[1])}v-30" stroke="#6a5238" stroke-width="1.4"/><circle cx="${f1(p[0])}" cy="${f1(p[1]-32)}" r="3" fill="#e8e0d0"/>`;return s},
 trib(G,T,x,y,z,St){const c='#2a2434';let s=ibox(x+.9,y+.4,z,2.2,1.5,2.5,c,{t:'#3a3248'})+ibox(x+.3,y+.5,z,.8,.8,3.1,c,{t:'#3a3248'})+ipyr(x+.2,y+.4,z+3.1,1,1,1.3,'#4a3a6a')+ibox(x+2.9,y+.5,z,.8,.8,3.1,c,{t:'#3a3248'})+ipyr(x+2.8,y+.4,z+3.1,1,1,1.3,'#4a3a6a')+ipyr(x+1.3,y+.6,z+2.5,1.4,1.1,1.5,'#4a3a6a');
  s+=iwx(x+.9,y+1.9,z,irc(.65,0,.9,1.5,'#0a0612','rx=".45"')+irc(.78,0,.64,1.32,'#8a4aff','rx=".32" opacity=".85"')+irc(.2,1.7,.3,.45,'#c9a2ff','rx=".15"')+irc(1.7,1.7,.3,.45,'#c9a2ff','rx=".15"'));const[dx,dy]=ip(x+2,y+1.95,z+.7);G.glow.push([dx,dy,120,'#9a5aff','pu']);
  s+=ibox(x+1.5,y+2.1,z,1,.5,.14,'#3a3248')+ibox(x+1.6,y+2.6,z,.8,.4,.08,'#3a3248')+ibox(x+1.7,y+3.2,z,.6,.45,.3,'#6a4a2f',{t:'#d8b56c'});[[.9,2.6],[3.1,2.6]].forEach(([a,b])=>{s+=icyl(x+a,y+b,z,.16,.5,'#3a3248','#b77bff');const p=ip(x+a,y+b,z+.6);G.glow.push([p[0],p[1],40,'#b77bff','fl'])});
  s+=iban(x+.45,y+1.32,z+2.6,'#5a2a9a',1)+iban(x+3.05,y+1.32,z+2.6,'#5a2a9a',1);return s},
 castle(G,T,x,y,z,St){let s=ibox(x+.3,y+.3,z,3.4,.6,3,'#1c1826',{t:'#2a2438'})+iwx(x+.3,y+.9,z,irc(.7,0,2,2.6,'#06040c','rx=".9"')+irc(.85,0,.82,2.4,'#2a2040')+irc(1.73,0,.82,2.4,'#2a2040')+`<path d="M1.7 0V2.5" stroke="#ff4bd0" stroke-width=".07"/><path d="M.85 .9H2.55M.85 1.7H2.55" stroke="#d8b56c" stroke-width=".06"/>`);
  const[dx,dy]=ip(x+2,y+.95,z+1.2);G.glow.push([dx,dy,150,'#ff4bd0','pu']);s+=ipyr(x+.2,y+.2,z+3,.9,.8,1.1,'#3a2a5a')+ipyr(x+2.9,y+.2,z+3,.9,.8,1.1,'#3a2a5a')+ibox(x+1.2,y+1.6,z,1.6,.5,.15,'#2a2438')+ibox(x+1.3,y+2.1,z,1.4,.4,.08,'#2a2438');return s}};
/* 部屋の無い升：街並み・倉・岩・穴 */
const IDECO={
 city(G,T,x,y,z,St,k){let s=ifl(x,y,z,irc(0,0,5,5,'#26282c'));[[.6,.8,1.8,1.6,2.6],[2.8,.5,1.5,1.8,3.6],[1.2,3,2,1.3,1.7]].forEach(([a,b,w,d,h],i)=>{s+=ibox(x+a,y+b,z,w,d,h,'#262d38',{l:'#222a34',r:'#171c24',t:'#323a46'});let o='';for(let u=0;u<Math.floor(w/.4);u++)for(let v=0;v<Math.floor(h/.42);v++)o+=irc(.1+u*.4,.12+v*.42,.24,.24,(u*5+v*3+i+k)%4<1?'#ffd98a':(u+v+i)%5<1?'#9fd3ff':'#10151c');s+=iwx(x+a,y+b+d,z,o)});return s},
 store(G,T,x,y,z,St,k){let s='';/* 창고（남작〜）：箱は 소지품 の数で増える */
  [[1,1,0],[1.7,1.1,0],[1.2,1.8,0],[3,2.6,1],[3.4,3.2,1],[2.2,.8,0],[.8,2.9,1],[2.6,3.6,0],[3.6,1.4,0]].slice(0,3+St.item).sort((a,b)=>a[0]+a[1]-b[0]-b[1]).forEach(([a,b,cy])=>{s+=cy?icyl(x+a,y+b,z,.28,.6,'#5b4630','#3a2a1c'):ibox(x+a,y+b,z,.6,.6,.55,'#5b4630',{t:'#6e563a'})});
  s+=ibox(x+1.2,y+1.2,z+.55,.55,.55,.5,'#6a5238')+itorch(G,x+2.5,y+1.2,z-.3,T);if(T.r>=2){s+=icyl(x+3.9,y+1.4,z,.2,.55,'#3a3a40',T.fire);const q=ip(x+3.9,y+1.4,z+.7);G.glow.push([q[0],q[1],80,T.fire,'fl'])}
  if(T.statue)s+=ibox(x+2.6,y+3.3,z,.6,.6,.35,T.cap)+ifig(x+2.9,y+3.6,z+.35,'#a9a6b6',1.3,'#bcb9c9');return s},
 vault(G,T,x,y,z,St,k){/* 보물고（남작〜）：金の山は 가진 돈 の桁で増える */
  let s=ishell(G,T,x,y,z,1,{flr:'#3a3026',noban:1});const X=x+.5,Y=y+.5;
  s+=ibox(X+.5,Y+.45,z,1.2,.7,.55,'#5b4630',{t:'#3a2a1c'})+ibox(X+.56,Y+.5,z+.55,1.08,.6,.14,'#e2bb55',{l:'#b8923f',r:'#8f6f2c',t:'#f5dc8a'})+iwx(X+.5,Y+1.15,z,irc(.5,.14,.2,.24,'#d8b56c'));
  [[2.4,.9],[1.5,2],[3,2.1],[.8,3],[2.3,3.1],[3.3,1],[3.4,3.2]].slice(0,St.gold+1).sort((a,b)=>a[0]+a[1]-b[0]-b[1]).forEach(([a,b],i)=>{s+=ipyr(X+a-.5,Y+b-.5,z,1,1,.42+(i%3)*.14,'#e2bb55');const p=ip(X+a,Y+b,z+.3);G.glow.push([p[0],p[1],48,'#ffd76a','pu'])});
  s+=icyl(X+3.4,Y+.6,z,.2,.5,'#5b4630','#e2bb55')+itorch(G,X+2,Y+.3,z,T)+irim(T,x,y,z,1,{});return s},
 tower(G,T,x,y,z,St,k){/* 망루（백작〜） */
  const tc=imul(T.wall,1.05),bn=T.ban||'#7c1d28',fc=`url(#iw-${T.pat})`;let s=ibox(x+1.4,y+1.4,z,2.2,2.2,.35,imul(T.wall,.9),{t:T.cap})+ibox(x+1.75,y+1.75,z+.35,1.5,1.5,3.1,tc,{t:T.cap});
  s+=iwx(x+1.75,y+3.25,z+.35,irc(0,0,1.5,3.1,fc)+irc(0,0,1.5,3.1,'url(#ish)')+irc(.5,0,.5,.8,'#0b0908')+irc(.55,1.7,.4,.7,'#0b0908','rx=".2"')+irc(.61,1.76,.28,.52,T.fire,'rx=".14" opacity=".9"'))+iwy(x+3.25,y+1.75,z+.35,irc(0,0,1.5,3.1,fc)+irc(0,0,1.5,3.1,'url(#ish)')+irc(.55,1.7,.4,.7,'#0b0908','rx=".2"'));
  s+=ibox(x+1.6,y+1.6,z+3.45,1.8,1.8,.14,T.cap);for(let i=0;i<2;i++)for(let j=0;j<2;j++)s+=ibox(x+1.6+i*1.4,y+1.6+j*1.4,z+3.59,.4,.4,.26,T.cap,{l:imul(T.cap,.8),r:imul(T.cap,.55)});
  s+=ipyr(x+1.95,y+1.95,z+3.59,1.1,1.1,1.5,bn)+iban(x+2.3,y+3.27,z+1.55,T.ban,1);const q=ip(x+2.5,y+3.25,z+2.4);G.glow.push([q[0],q[1],70,T.fire,'fl']);
  if(T.cry){s+=ipyr(x+2.3,y+2.3,z+5.05,.4,.4,1,'#d9b8ff');const q2=ip(x+2.5,y+2.5,z+5.6);G.glow.push([q2[0],q2[1],90,'#b77bff','pu'])}
  s+=irock(x+.4,y+3.3,z,1,.9,.6,imul(T.rock,1.45),k+9)+irock(x+3.7,y+.6,z,.9,1,.8,imul(T.rock,1.45),k+12)+ifig(x+2.5,y+4.1,z,'#3f5a36',1,'#6f8f4a');return s},
 ice(G,T,x,y,z,St,k){/* 빙고（후작〜）：氷と吊るした肉 */
  let s=ishell(G,T,x,y,z,1,{flr:'#2a3a48',wall:'#5a7084',noban:1});const X=x+.5,Y=y+.5,ic={l:'#7fb4d0',r:'#5a8eaa',t:'#e4f5fd'};
  [[.5,.5,1,.8,.7],[1.7,.4,.8,.8,1],[2.9,.6,.9,.7,.6],[.5,1.8,.7,.7,.5]].forEach(([a,b,w,d,h])=>{s+=ibox(X+a,Y+b,z,w,d,h,'#a9d4ea',ic)});
  const a=ip(X+1.3,Y+2.5,z+1.45),b=ip(X+3.7,Y+2.5,z+1.45);s+=`<path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}" stroke="#3a3f46" stroke-width="2.2"/><path d="M${f1(a[0])} ${f1(a[1]+44)}V${f1(a[1])}M${f1(b[0])} ${f1(b[1]+44)}V${f1(b[1])}" stroke="#3a3f46" stroke-width="1.8"/>`;
  [1.8,2.5,3.2].forEach((t,i)=>{const p=ip(X+t,Y+2.5,z+1.4);s+=`<path d="M${f1(p[0])} ${f1(p[1])}v5" stroke="#9aa3ad" stroke-width="1"/><rect x="${f1(p[0]-3.6)}" y="${f1(p[1]+5)}" width="7.2" height="${i%2?20:16}" rx="3.4" fill="${i%2?'#c9828a':'#d79aa0'}"/><rect x="${f1(p[0]-3.6)}" y="${f1(p[1]+5)}" width="7.2" height="${i%2?20:16}" rx="3.4" fill="#cfeeff" opacity=".35"/>`});
  s+=ibox(X+2.9,Y+3,z,.8,.7,.6,'#a9d4ea',ic);const q=ip(X+2,Y+2,z+.5);G.glow.push([q[0],q[1],160,'#7fd0ff','pu']);G.glow.push([q[0]+20,q[1]-30,60,'#e8f6ff','st']);s+=irim(T,x,y,z,1,{});return s},
 yard(G,T,x,y,z,St,k){/* 연병장（후작〜） */
  let s=ifl(x,y,z,irc(.5,.5,4,4,'#6a5a3e')+irc(.5,.5,4,4,'url(#if-straw)')+`<ellipse cx="2.6" cy="2.7" rx="1.35" ry="1.15" fill="none" stroke="#e8d8b0" stroke-width=".06" opacity=".5"/>`);const post=(a,b)=>ibox(x+a,y+b,z,.14,.14,.9,'#5b4630');
  for(let i=0;i<=4;i++)s+=post(.5+i*.96,.5)+post(.5,.5+i*.96);s+=iwx(x+.5,y+.57,z,`<path d="M0 .4H3.9M0 .75H3.9" stroke="#6a5238" stroke-width=".08"/>`)+iwy(x+.57,y+.5,z,`<path d="M0 .4H3.9M0 .75H3.9" stroke="#523f2a" stroke-width=".08"/>`);
  [[1.4,1.3],[2.7,1.2],[3.8,1.8]].forEach(([a,b])=>{const p=ip(x+a,y+b,z);s+=`<ellipse cx="${f1(p[0])}" cy="${f1(p[1])}" rx="6" ry="3" fill="#000" opacity=".4"/><path d="M${f1(p[0])} ${f1(p[1])}v-24M${f1(p[0]-8)} ${f1(p[1]-17)}h16" stroke="#6a5238" stroke-width="2.6"/><circle cx="${f1(p[0])}" cy="${f1(p[1]-27)}" r="4.2" fill="#c9b08a"/>`});
  s+=ibox(x+.9,y+2.9,z,.25,1.2,.9,'#4b3a2a')+iwy(x+1.16,y+2.9,z,`<path d="M.2 0V1.05M.5 0V1.15M.8 0V1M1.05 0V1.1" stroke="#aab2bc" stroke-width=".05"/>`)+iban(x+2.5,y+.6,z+1.55,T.ban||'#7c1d28',1);
  s+=ifig(x+2.1,y+2.4,z,'#35502f',1,'#6f8f4a')+ifig(x+3.2,y+2.9,z,'#5a4a34',1.25,'#7a8a52')+iwalk(G,[x+1.5,y+4.1,z],[x+4.2,y+4.1,z],'#3f5a36','#6f8f4a',1,6);return s},
 spire(G,T,x,y,z,St,k){/* 첨탑（마왕성） */
  const c=imul(T.wall,.95),fc=`url(#iw-${T.pat})`;let s=ibox(x+1.5,y+1.5,z,2,2,.4,imul(T.wall,.85),{t:T.cap})+ibox(x+1.9,y+1.9,z+.4,1.2,1.2,4.6,c,{t:T.cap});
  s+=iwx(x+1.9,y+3.1,z+.4,irc(0,0,1.2,4.6,fc)+irc(0,0,1.2,4.6,'url(#ish)')+[1.1,2.3,3.5].map(v=>irc(.42,v,.36,.6,'#0b0908','rx=".18"')+irc(.47,v+.06,.26,.46,'#b77bff','rx=".13" opacity=".9"')).join(''))+iwy(x+3.1,y+1.9,z+.4,irc(0,0,1.2,4.6,fc)+irc(0,0,1.2,4.6,'url(#ish)'));
  s+=ibox(x+1.75,y+1.75,z+5,1.5,1.5,.14,T.trim)+ipyr(x+1.95,y+1.95,z+5.14,1.1,1.1,2.1,'#3a2a5a')+ipyr(x+2.33,y+2.33,z+7.1,.34,.34,.8,'#d9b8ff');const q=ip(x+2.5,y+2.5,z+7.5);G.glow.push([q[0],q[1],110,'#b77bff','pu']);
  const q2=ip(x+2.5,y+3.1,z+2.6);G.glow.push([q2[0],q2[1],90,'#9a5aff','fl']);s+=irock(x+.5,y+3.4,z,.9,.8,.5,imul(T.rock,1.5),k+3)+ipyr(x+3.7,y+.9,z,.4,.4,1.2,'#c9a2ff');return s},
 throne(G,T,x,y,z,St,k){/* 옥좌（마왕성） */
  let s=ifl(x,y,z,irc(.5,.5,4,4,'#241a3a')+irc(.5,.5,4,4,'url(#if-chk)')+irc(1.9,.5,1.2,4,T.carpet||'#4a1f7a')+irc(1.9,.5,.07,4,T.trim)+irc(3.03,.5,.07,4,T.trim));
  s+=ibox(x+1.2,y+.8,z,2.6,1.7,.3,'#3a3248',{t:'#4a4068'})+ibox(x+1.5,y+1,z+.3,2,1.3,.25,'#4a4068',{t:'#5a5080'})+ibox(x+2,y+1.1,z+.55,1,.3,2,'#2a2040',{t:T.trim})+ipyr(x+2.3,y+1.05,z+2.55,.4,.4,.7,'#d9b8ff');
  s+=ibox(x+2,y+1.4,z+.55,1,.6,.45,'#6a1f8a',{t:'#8a3ab0'})+ibox(x+1.88,y+1.35,z+.55,.14,.7,.85,T.trim)+ibox(x+2.98,y+1.35,z+.55,.14,.7,.85,T.trim);
  [[1,3],[4,3]].forEach(([a,b])=>{s+=icyl(x+a,y+b,z,.2,.7,'#3a3248','#b77bff');const p=ip(x+a,y+b,z+.9);G.glow.push([p[0],p[1],74,'#b77bff','fl'])});
  const q=ip(x+2.5,y+1.6,z+1.4);G.glow.push([q[0],q[1],170,'#9a5aff','pu']);s+=iban(x+.9,y+.62,z+2,'#5a2a9a',1)+iban(x+3.7,y+.62,z+2,'#5a2a9a',1);return s},
 cor(G,T,x,y,z,St,k){/* 通路（携帯の並びのすき間） */
  let s='';if(T.carpet)s+=ifl(x,y,z,irc(2,0,1,5,T.carpet,'opacity=".85"'));s+=ibox(x+.8,y+.9,z,.6,.6,.55,'#5b4630',{t:'#6e563a'})+ibox(x+1.45,y+1,z,.5,.5,.4,'#6a5238')+icyl(x+3.9,y+3.6,z,.26,.55,'#5b4630','#3a2a1c')+itorch(G,x+1.2,y+3.8,z-.3,T)+(T.statue?ibox(x+3.6,y+1,z,.6,.6,.35,T.cap)+ifig(x+3.9,y+1.3,z+.35,'#a9a6b6',1.3,'#bcb9c9'):'');return s},
 rock(G,T,x,y,z,St,k){let s='';const c=imul(T.rock,1.45);
  [[.7,.9,1.6,1.4,1.5],[2.7,.6,1.5,1.7,2.3],[1.5,2.8,1.8,1.4,1],[3.5,3,1,1,1.4],[.5,3.3,.8,.8,.6]].forEach(([a,b,w,d,h],i)=>{s+=irock(x+a,y+b,z,w,d,h,c,k*7+i*5)});
  if(T.cry)[[1.5,1.6],[3,2.3]].forEach(([a,b])=>{s+=ipyr(x+a,y+b,z+1,.4,.4,1.5,'#c9a2ff');const p=ip(x+a+.2,y+b+.2,z+1.8);G.glow.push([p[0],p[1],50,'#b77bff','pu'])});return s},
 pit(G,T,x,y,z,St,k){const hot=T.lava,c=hot?(T.cry?'#8a4aff':'#ff5a1f'):'#16303a';let s=ifl(x,y,z,irc(.4,.4,4.2,4.2,'#0a0808')+`<path d="M.8 1.2Q2 .4 3.6 1Q4.6 2.4 3.8 3.8Q2.4 4.6 1.1 3.9Q.2 2.6 .8 1.2Z" fill="${c}"/><path d="M1.4 1.8Q2.2 1.3 3.1 1.7Q3.6 2.5 3.1 3.2Q2.3 3.7 1.6 3.2Q1.1 2.5 1.4 1.8Z" fill="${hot?(T.cry?'#d9b8ff':'#ffc04a'):'#2a5a6a'}" opacity=".8"/>`);
  const p=ip(x+2.5,y+2.5,z);G.glow.push([p[0],p[1],hot?170:90,hot?c:'#2a7a8a','pu']);if(hot){iember(G,x+1.8,y+2,z+.1,T.cry?'#d9b8ff':'#ffc04a');iember(G,x+3,y+2.9,z+.1,T.cry?'#b78aff':'#ff8a3a')}else ibub(G,x+2.4,y+2.5,z+.05,'#7fd0e0');[[.4,.4,.9],[3.8,.6,.7],[.5,3.8,.6],[3.9,3.9,.5]].forEach(([a,b,h],i)=>{s+=irock(x+a,y+b,z,.75,.75,h,imul(T.rock,1.5),k*3+i)});return s}};

/* 場面を組む：状態（St）が同じなら前に組んだ物をそのまま返す。返り値 {svg, glow[], hot[], W, H, minX, minY, rb, sig} */
const IZQ=new URLSearchParams(location.search),izOff=IZQ.get('flat')==='1',IZBARE=IZQ.get('bare')==='1',IZZB=IZQ.get('zb')!=null?+IZQ.get('zb'):null;let izRankOv=IZQ.get('rank')!=null?+IZQ.get('rank'):null;
/* 試験：?rankup=1 ＝ 開いて 2.4 秒後に 작위 を 1 つ上げた見た目にする（上がった瞬間の演出を見る・保存しない） */
if(IZQ.get('rankup'))setTimeout(()=>{izRankOv=Math.min(6,(izRankOv!=null?izRankOv:S.title|0)+1);draw()},2400);
let izB=null;
/* 塗った絵の名簿（data/iso_art.js・無ければ空）。?art=0 でコードの絵に戻す。絵の場所は字のまま 'cg/x_iso/'（配備で置き換わる） */
const IZART=window.ISOART||{},izArtOn=IZQ.get('art')!=='0'&&!IZBARE,izArtSrc=f=>'cg/x_iso/'+f+'.webp',izArtOk={};
/* 絵は読めてから使う：無い・遅い時はコードの絵のまま、読めたら描き直す */
let izArtPend=0;
/* 絵はまとめて読む：全部そろってから 1 回だけ描き直す（部屋が 1 つずつ箱から絵に変わるのを見せない） */
function izArtNeed(f){if(izArtOk[f]!=null)return izArtOk[f]===true;izArtOk[f]=false;izArtPend++;const im=new Image(),done=ok=>{izArtOk[f]=ok;if(--izArtPend<=0){izArtPend=0;izB=null;if(typeof cur!=='undefined'&&cur==='hub')draw()}};im.onload=()=>done(true);im.onerror=()=>done(0);im.src=izArtSrc(f);return false}
/* その작위の絵が無い部屋は、いちばん近い작위（下を先）の絵を使う */
function izArtPick(rank){const U=IZART.unit||{},d=r=>r<=rank?rank-r:100+r-rank,o={};Object.keys(U).map(k=>+k.slice(1)).sort((a,b)=>d(b)-d(a)).forEach(r=>Object.assign(o,U['r'+r]));return o}
const izLockOn=izArtOn&&IZQ.get('lock')!=='0';
const izBgOf=mob=>izArtOn&&IZART.bg&&IZART.bg[mob?'m':'pc']||null;
if(izArtOn)try{Object.values(IZART.unit||{}).forEach(o=>Object.values(o).forEach(a=>izArtNeed(a.f)));const b0=izBgOf(MOB());if(b0)izArtNeed(b0.f)}catch(e){}
function isoBuild(F,mob){
 const rank=Math.max(0,Math.min(6,izRankOv!=null?izRankOv:S.title|0)),T=ITH[rank],G={glow:[],walk:[],ember:[]};T.r=rank;
 const rooms={};[...F.top,...F.b1,...F.b2,...F.deep].forEach(o=>{rooms[(o.go||o.pp||'').replace(/:+/g,'')]=o});
 const job=ex=>S.jobs.filter(j=>j.ex===ex).length,troops=Object.values(S.troops).reduce((a,b)=>a+b,0),penN=C.penN(S,'o')+GENT.reduce((a,t)=>a+C.penN(S,t),0)+S.pen.length;
 const St={rank,jail:S.jail.length,pen:penN?Math.min(14,3+Math.round(Math.log10(penN+1)*3.2)):0,dorm:S.dorm.length,dormCap:C.dormCap(S),army:troops?Math.min(9,2+Math.round(Math.log10(troops+1)*1.7)):0,cook:job('cook'),ext:job('ext'),farm:S.out.filter(o=>!o.dorm&&o.ex!=='teach').length,work:(S.disp||[]).length,warn:!!(S.pending||S.raidD<=7),
  gold:Math.max(0,Math.min(6,Math.floor(Math.log10((S.gold||0)+1))-2)),item:Math.min(6,Math.ceil((S.items||[]).length/2)),alien:(S.alien||[]).length,acap:izRankOv!=null?(rank>=3?6:rank>=1?4:2):C.alienCap(S)};
 const AK=(mob?'m':'pc')+'_r'+rank,BA0=izArtOn&&IZART.board&&IZART.board[AK]||null,BA=BA0&&izArtNeed(BA0.f)?BA0:null,UA0=izArtOn&&IZART.unit?izArtPick(rank):null,UA={};
 if(UA0)Object.keys(UA0).forEach(k=>{if(izArtNeed(UA0[k].f))UA[k]=UA0[k]});
 const sig=JSON.stringify([mob?1:0,St,Object.keys(rooms).sort(),BA?BA.f:0,Object.keys(UA).join(),izLockOn?1:0,izSpotSig(rank)]);
 if(izB&&izB.sig===sig){izB.rooms=rooms;izB.hot.forEach(h=>h.o=h.sp?izSpotO(h.sp):rooms[h.k]);return izB}
 const units=[],artU={};/* {key 行, cells[[r,c]], z, draw()} */
 const has=k=>k==='jail'||k==='pen'||!!rooms[k];let L,X;if(mob){const M=izMob(rank,has);L=M.L;X=M.X}else{L=ILD;X=ILDX.map(e=>{const op=izSpotOpen(e[5],rank,e[0]);return op||(IZSPOT[e[5]]&&izLockOn)?[e[1],e[2],e[3],e[4],!op,e[0],e[5]]:null}).filter(Boolean)}
 Object.keys(L).forEach(k=>{if(!has(k))return;const[r,c,z]=L[k];units.push(k==='jail'?{k,r:r+1.5,cells:[[r,c],[r+1,c-1],[r+1,c+1],[r+2,c]],z,n:2,rc:[r,c]}:{k,r,cells:[[r,c]],z,n:1,rc:[r,c]})});
 const used=new Set();units.forEach(U=>U.cells.forEach(([r,c])=>used.add(r+','+c)));
 X.forEach(([r,c,z,kind,lock,need,sp],i)=>{if(used.has(r+','+c))return;if(lock&&!UA['_'+kind])return;used.add(r+','+c);units.push({k:'_'+kind+'_'+r+'_'+c+(lock?'~':''),deco:kind,lock:!!lock,need,sp,r,cells:[[r,c]],z,n:1,rc:[r,c],i})});
 units.sort((a,b)=>a.r-b.r||a.rc[1]-b.rc[1]);
 let svg='',minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9,bx0=1e9,bx1=-1e9,by0=1e9,by1=-1e9;const hot=[],org={};
 let figs='';const lks=[],foot=[];
 let extLk=false;/* 建った所だけの枠（bx…）＝画面合わせの基準。まだ暗い区画（lock）は外へはみ出してよい */
 const ext=(p)=>{minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1]);if(!extLk){bx0=Math.min(bx0,p[0]);bx1=Math.max(bx1,p[0]);by0=Math.min(by0,p[1]);by1=Math.max(by1,p[1])}};
 units.forEach(U=>{const sky=U.z>1,g0=G.glow.length,w0=G.walk.length,e0=G.ember.length,ZB=IZZB!=null?U.z-IZZB:-6.4;let s='';extLk=!!U.lock;
  const inB=!!(BA&&BA.has.indexOf(U.k)>=0),ua=!inB&&UA[U.deco?'_'+U.deco:U.k]||null;/* 飾りの区画は種類（_store 等）で引く */izFig=inB||ua?[]:null;
  U.cells.forEach(([r,c])=>{const[x0,y0]=icell(r,c),base=sky?'#3a3d42':T.cor,rock=sky?'#2c2a2a':T.rock;
   s+=ibox(x0,y0,ZB,IA,IA,U.z-ZB,base,{l:imul(rock,.92),r:imul(rock,.6),t:base});
   s+=iwx(x0,y0+IA,ZB,irc(0,0,IA,U.z-ZB,'url(#iw-strata)')+irc(0,0,IA,U.z-ZB,'url(#icl)'))+iwy(x0+IA,y0,ZB,irc(0,0,IA,U.z-ZB,'url(#iw-strata)')+irc(0,0,IA,U.z-ZB,'url(#icl)'));
   if(!sky)s+=ifl(x0,y0,U.z,irc(0,0,IA,IA,'url(#if-flag)'));
   if(T.lava&&!sky&&U.z<0)s+=iwx(x0,y0+IA,U.z-.5,irc(0,0,IA,.09,T.cry?'#b77bff':'#ff6a1f','opacity=".8"'));
   ext(ip(x0,y0,U.z+(U.deco==='spire'?8.6:U.deco==='tower'?5.8:U.k==='assoc'?4.9+rank*.2:4.6)));ext(ip(x0+IA,y0,U.z));ext(ip(x0,y0+IA,U.z));ext(ip(x0+IA,y0+IA,U.z-2.6))});
  const[r,c]=U.rc,[x0,y0]=icell(r,c),x=x0+.5,y=y0+.5,sCol=s;org[U.k]=ip(x0,y0,U.z);
  if(U.lock){izFig=null;const o=org[U.k],pc=ip(x0+IA/2,y0+IA/2,U.z),pl=ip(x0,y0+IA,U.z),pr=ip(x0+IA,y0,U.z),pt=ip(x0,y0,U.z),pb=ip(x0+IA,y0+IA,U.z);lks.push({k:U.k,need:U.need,sp:U.sp,x:pc[0],y:pc[1],l:pl[0],r:pr[0],t:pt[1],b:pb[1]});svg+=`<g class="iu lk ${izSpotNext(rank).indexOf(U.sp)>=0?'nx':''}" data-u="${U.k}">${sCol}<image href="${izArtSrc(ua.f)}" x="${f1(o[0]+ua.dx)}" y="${f1(o[1]+ua.dy)}" width="${f1(ua.w)}" height="${f1(ua.h)}" preserveAspectRatio="none"/></g>`;return}
  {const w=IA*U.n,pl=ip(x0,y0+w,U.z),pr=ip(x0+w,y0,U.z),pt=ip(x0,y0,U.z),pb=ip(x0+w,y0+w,U.z);foot.push({l:pl[0],r:pr[0],t:pt[1],b:pb[1]})}
  if(U.deco){s+=IDECO[U.deco](G,T,x0,y0,U.z,St,U.i);if(U.sp&&IZSPOT[U.sp]){const w=IA,pc=ip(x0+w/2,y0+w/2,U.z),pl=ip(x0,y0+w,U.z),pr=ip(x0+w,y0,U.z),pt=ip(x0,y0,U.z),pb=ip(x0+w,y0+w,U.z);hot.push({k:U.k,sp:U.sp,o:izSpotO(U.sp),cx:pc[0],cy:pc[1],l:pl[0],r:pr[0],t:pt[1],b:pb[1],n:1,z:U.z})}}
  else{const open=U.k==='assoc'||U.k==='bm'||U.k==='sor'||U.k==='pen'||U.k==='moon'||U.k==='gate'||U.k==='rm31'||U.k==='trib'||U.k==='castle'||U.k==='army';
   const o={open,wall:U.k==='dorm'?'#8a6a5a':U.k==='rm12'?imul(T.wall,.92):U.k==='rm16'?'#5a5a3a':T.wall,flr:U.k==='dorm'?'#6a4a34':U.k==='rm12'?'#4a3a38':U.k==='rm16'?'#3a3a26':U.k==='rm13'?'#3a3432':T.flr,fp:U.k==='dorm'?'plank':U.k==='jail'&&T.chk?'chk':U.k==='jail'?'flag':null,pat:U.k==='dorm'?'paper':null};
   if(!open)s+=ishell(G,T,x0,y0,U.z,U.n,o);
   if(!open&&U.k!=='jail'&&U.k!=='dorm')s+=itorch(G,x+3.2,y+.3,U.z,T);
   s+=(IROOM[U.k]||(()=>''))(G,T,x,y,U.z,St)+irim(T,x0,y0,U.z,U.n,o);
   /* 押す所：升のひし形。札は部屋の手前側 */
   const w=IA*U.n,pc=ip(x0+w/2,y0+w/2,U.z),pl=ip(x0,y0+w,U.z),pr=ip(x0+w,y0,U.z),pt=ip(x0,y0,U.z),pb=ip(x0+w,y0+w,U.z);
   hot.push({k:U.k,o:rooms[U.k],cx:pc[0],cy:pc[1],l:pl[0],r:pr[0],t:pt[1],b:pb[1],n:U.n,z:U.z})}
  for(let i=g0;i<G.glow.length;i++)G.glow[i][5]=U.k;for(let i=w0;i<G.walk.length;i++)G.walk[i].k=U.k;for(let i=e0;i<G.ember.length;i++)G.ember[i][3]=U.k;
  const fg=izFig?izFig.join(''):'';izFig=null;
  /* 盤の絵に入っている部屋：人だけ（絵の上の層へ）／部屋の絵が有る：下の岩＋絵＋人／無い：今までどおり */
  if(inB){figs+=`<g class="iu" data-u="${U.k}">${fg}</g>`;return}
  if(ua){const o=org[U.k];s=sCol+`<image href="${izArtSrc(ua.f)}" x="${f1(o[0]+ua.dx)}" y="${f1(o[1]+ua.dy)}" width="${f1(ua.w)}" height="${f1(ua.h)}" preserveAspectRatio="none"/>`;artU[U.k]=1;
   /* 明かりは絵の中の本当の場所（tools/build_iso_art.py lights が絵から拾った）に置く。コードで見当を付けた分は捨てる */
   G.glow.length=g0;G.ember.length=e0;(ua.l||[]).forEach(L=>{const lx=o[0]+ua.dx+L[0]*ua.w,ly=o[1]+ua.dy+L[1]*ua.h;G.glow.push([lx,ly,L[2]*ua.w,L[3],L[4],U.k]);if(L[4]==='fl')G.ember.push([lx,ly-4,L[3],U.k,''])})}
  svg+=`<g class="iu" data-u="${U.k}">${s}</g>`});
 if(BA)svg=`<image class="izbd" href="${izArtSrc(BA.f)}" x="${BA.box[0]}" y="${BA.box[1]}" width="${BA.box[2]}" height="${BA.box[3]}" preserveAspectRatio="none"/>`+svg+figs;
 G.walk=G.walk.filter(w=>!artU[w.k]);
 const pad=26;minX-=pad;maxX+=pad;minY-=pad;maxY+=mob?(lks.length?78:10):pad;/* 携帯：一番下の閉じた공간 の札（名前と鍵）が盆に隠れない分 */bx0-=pad;bx1+=pad;by0-=pad;by1+=mob?10:pad;const bW=bx1-bx0,bH=by1-by0;
 return izB={org,lk:lks,foot,art:BA?AK:Object.keys(UA).length?'unit':'',svg,glow:G.glow,walk:G.walk,ember:G.ember,hot,minX,minY,W:maxX-minX,H:maxY-minY,T,rank,St,sig,rooms,fit:{x:(bx0-minX)/(maxX-minX),y:(by0-minY)/(maxY-minY),w:bW/(maxX-minX),h:bH/(maxY-minY),ar:bW/bH},rb:(Math.max(...hot.map(h=>h.b))+34-by0)/bH}}
const IDEFS=T=>`<defs>
 <linearGradient id="icy" x1="0" x2="1"><stop offset="0" stop-color="currentColor"/><stop offset=".35" stop-color="currentColor"/><stop offset="1" stop-color="#000"/></linearGradient>
 <linearGradient id="ish" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>
 <linearGradient id="icl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".55" stop-color="#050404" stop-opacity=".55"/><stop offset="1" stop-color="#050404" stop-opacity=".97"/></linearGradient>
 <radialGradient id="iao" cx=".5" cy=".5" r=".75"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
 <radialGradient id="igate" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#eaf6ff"/><stop offset=".35" stop-color="#6fc3ff"/><stop offset=".8" stop-color="#3a2a8a"/><stop offset="1" stop-color="#120a2a"/></radialGradient>
 <pattern id="iw-brick" width="1" height=".5" patternUnits="userSpaceOnUse"><path d="M0 .01H1M0 .26H1M.5 0V.25M.02 .25V.5M1 .25V.5" stroke="#000" stroke-width=".035" opacity=".42" fill="none"/><path d="M0 .04H1M0 .29H1" stroke="#fff" stroke-width=".02" opacity=".08"/></pattern>
 <pattern id="iw-slab" width="1.25" height=".75" patternUnits="userSpaceOnUse"><path d="M0 .01H1.25M.62 0V.75M0 .38H.62" stroke="#000" stroke-width=".03" opacity=".4" fill="none"/><path d="M.1 .2l.3 .1M.8 .5l.25 -.12" stroke="#fff" stroke-width=".015" opacity=".12"/></pattern>
 <pattern id="iw-rock" width="1.3" height=".9" patternUnits="userSpaceOnUse"><path d="M0 .3Q.3 .15 .6 .35T1.3 .3M.2 .7Q.5 .55 .9 .75T1.3 .65M.45 .35L.4 .7M.95 .3L1.05 .72" stroke="#000" stroke-width=".035" opacity=".38" fill="none"/></pattern>
 <pattern id="iw-paper" width=".5" height="1.5" patternUnits="userSpaceOnUse"><path d="M.25 0V1.5" stroke="#000" stroke-width=".03" opacity=".25"/><path d="M0 .3H.5" stroke="#d8b56c" stroke-width=".04" opacity=".5"/><circle cx=".12" cy=".8" r=".04" fill="#d8b56c" opacity=".4"/><circle cx=".38" cy="1.1" r=".04" fill="#d8b56c" opacity=".4"/></pattern>
 <pattern id="iw-strata" width="2.2" height="1.1" patternUnits="userSpaceOnUse"><path d="M0 .2Q.6 .05 1.1 .22T2.2 .2M0 .62Q.5 .5 1.2 .66T2.2 .6M0 .95Q.8 .85 1.5 1T2.2 .95M.7 .22L.62 .62M1.6 .64L1.7 .98" stroke="#000" stroke-width=".04" opacity=".35" fill="none"/></pattern>
 <pattern id="if-flag" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M0 .01H1M.01 0V.5M.5 .5V1M0 .5H1" stroke="#000" stroke-width=".03" opacity=".3" fill="none"/></pattern>
 <pattern id="if-chk" width="1" height="1" patternUnits="userSpaceOnUse"><rect width=".5" height=".5" fill="#000" opacity=".22"/><rect x=".5" y=".5" width=".5" height=".5" fill="#000" opacity=".22"/><rect x=".5" width=".5" height=".5" fill="#fff" opacity=".05"/><rect y=".5" width=".5" height=".5" fill="#fff" opacity=".05"/></pattern>
 <pattern id="if-plank" width="2" height=".4" patternUnits="userSpaceOnUse"><path d="M0 .01H2M.7 0V.4M1.6 0V.4" stroke="#000" stroke-width=".03" opacity=".35" fill="none"/></pattern>
 <pattern id="if-straw" width=".6" height=".6" patternUnits="userSpaceOnUse"><path d="M.05 .1L.3 .2M.35 .05L.55 .3M.1 .45L.4 .38M.3 .55L.58 .5" stroke="#d8c27a" stroke-width=".03" opacity=".45"/></pattern>
 <pattern id="if-rug" width=".5" height=".5" patternUnits="userSpaceOnUse"><path d="M.25 .05L.45 .25L.25 .45L.05 .25Z" fill="none" stroke="#d8b56c" stroke-width=".03" opacity=".45"/></pattern>
</defs>`;

/* ── 人の印（말）：部屋の主・감옥の一人ひとり・숙소の一人ひとり。描いた点（駒）をやめて、実物の顔を丸い印にして床に立てる ──
   [絵, 顔の中心 x%, y%, 切り取る幅%]。実在のゲームの「顔の駒」（Battle Brothers 等）と同じ読ませ方 */
const IZKP={rm11:['F01_goblin_chef',42,30,56],rm12:['F06_orc_butcher',55,22,52],rm13:['F03_ogre_smith',55,24,52],rm14:['F04_lich_alchemist',50,22,50],rm16:['F05_insect_queen',50,20,50],
 pen:['F07_goblin_stablehand',42,27,60],army:['F02_troll_captain',50,30,62],trib:['N01a_demon_lord',50,33,50],castle:['N01b_demon_beast',50,36,50],assoc:['N02_assoc_chairman',47,33,60],bm:['N04_broker',56,30,55]};
/* 감옥の床の置き場：升目の点を「今ある点から一番遠い所」の順に並べる＝何人でも床いっぱいに散る。奥の角（隣の名札）と手前の角（감옥の名札）は空ける */
const IZJG=(()=>{const P=[];for(let j=0;j<5;j++)for(let i=0;i<5;i++){const a=.2+i*.15,b=.2+j*.15;if(a+b>.62&&a+b<1.5)P.push([a,b])}
 const O=[[.5,.5]],d=(p,q)=>Math.hypot(p[0]-q[0],(p[1]-q[1]));let R=P.filter(p=>d(p,O[0])>.01);
 while(R.length){let bi=0,bd=-1;R.forEach((p,i)=>{const m=Math.min(...O.map(q=>d(p,q)));if(m>bd+1e-9){bd=m;bi=i}});O.push(R[bi]);R.splice(bi,1)}return O})();
const izTkBg=(src,fx,fy,fr,ar)=>{const s=100/fr,sy=s*(ar||1.46);return `url(${src}) ${((.5-fx/100*s)/(1-s)*100).toFixed(1)}% ${((.5-fy/100*sy)/(1-sy)*100).toFixed(1)}%/${(s*100).toFixed(0)}% auto`};
function izToks(B,u,list,px,py){if(!B.art)return '';const H={},mob=MOB();/* 携帯：部屋の主の印は部屋の中ほどへ（奥の角は後ろの部屋の名札と重なる） */B.hot.forEach(h=>H[h.k]=h);const out=[],at=(h,a,b)=>[h.cx+(a-b)*(h.r-h.l)/2,h.t+(a+b)*(h.b-h.t)/2];
 const put=(k,cls,bg,xy,attr,i,nm)=>out.push([xy[1],`<${attr?'button':'i'} class="itk ${cls}" data-k="tk-${k}" ${attr||''} style="left:${px(xy[0])}%;top:${py(xy[1])}%;background:${bg};--d:-${(i*.83%3.2).toFixed(2)}s">${nm?`<em>${nm}</em>`:''}</${attr?'button':'i'}>`]);
 Object.keys(IZKP).forEach((k,i)=>{const h=H[k],K=IZKP[k];if(!h||(typeof izSprHas==='function'&&izSprHas(B,k)))return;/* 体が立つ部屋は顔の印を出さない（体が主） */put('kp-'+k,'kp',izTkBg('cg/x_npc/'+K[0]+'.webp',K[1],K[2],K[3]),at(h,k==='pen'?.2:mob?.36:.3,k==='pen'?.62:mob?.62:.34),'',i)});
 const jh=H.jail;if(jh){const G=IZJG;
  list.filter(r=>!r.pen).slice(0,G.length).forEach((r,i)=>{const g=G[i];put('pr-'+r.u,'pr '+(u&&u.u===r.u?'sel':''),izTkBg(P(r.id),50,17,50),at(jh,g[0],g[1]),`data-hsel="${r.u}" aria-label="${r.nm}"`,i,r.nm)})}
 const dh=H.dorm;if(dh){const G=[[.26,.3],[.5,.24],[.24,.56],[.52,.5],[.74,.3],[.3,.8],[.72,.56],[.56,.76]];S.dorm.slice(0,G.length).forEach((r,i)=>put('dm-'+r.u,'dm',izTkBg(P(r.id),50,17,50),at(dh,G[i][0],G[i][1]),'',i+3,r.nm))}
 return out.sort((a,b)=>a[0]-b[0]).map(o=>o[1]).join('')}

/* ── 던전 화면に付ける：上＝조감도（部屋を押す）、下＝감옥の札の列（手札）、右＝今までの欄 ── */
function hubIso(X){if(izOff)return '';const{F,u,cells,side,corH,list}=X,mob=MOB(),B=isoBuild(F,mob),px=v=>f1((v-B.minX)/B.W*100),py=v=>f1((v-B.minY)/B.H*100);
 const co=C.penCond(S,'o'),penN=C.penN(S,'o')+GENT.reduce((a,t)=>a+C.penN(S,t),0)+S.pen.length;
 const SP={jail:{nm:'감옥',go:'jail',st:`<b class="n">${S.jail.length}</b> / ${C.jailCap(S)}`,tag:C.jcList(S).length?'채취 '+C.jcList(S).length:'',tc:''},
  pen:{nm:'우리',pp:'bulk::o',st:`<b class="n">×${N(penN)}</b> · 건강 <b class="n ${hcl(co)}">${Math.round(co)}</b>`,drop:x=>S.pen.includes(x)?null:{attr:`data-bput="${x.u}"`,val:'묶어 둔다'}}};
 const hs=B.hot.map(h=>{const o=SP[h.k]||h.o;if(!o)return '';let cls=o.cls||'',attr=o.pp?`data-pp="${o.pp}"`:o.go?`data-go="${o.go}"`:'',val='';
  if(u){if(h.k==='jail'){attr='';cls+=' here'}else{const d=o.drop&&o.drop(u);if(d&&!d.lock){cls+=' drop';attr=d.attr;val=d.val}else{cls+=' dim';attr='disabled';val=d&&d.lock?`${ic('lock',12)} ${d.lock}`:''}}}
  return `<button class="ih ${cls}" data-k="ih-${h.k}" ${attr}${h.sp?` data-sp="${h.sp}"`:''} aria-label="${o.nm}" style="left:${px(h.l)}%;top:${py(h.t)}%;width:${f1((h.r-h.l)/B.W*100)}%;height:${f1((h.b-h.t)/B.H*100)}%"><svg viewBox="0 0 100 50" preserveAspectRatio="none"><polygon points="50,1.4 98.6,25 50,48.6 1.4,25"/></svg></button><span class="il ${cls} ${h.n>1?'big':''}" data-k="il-${h.k}" style="left:${px(h.cx)}%;top:${py(h.b-(h.n>1?(mob?52:20):10))}%"><b>${o.nm}</b>${u?(val?`<i class="iv n">${val}</i>`:''):`<i class="is">${o.st||''}</i>`}${!u&&o.tag?`<em class="it ${o.tc||''}">${o.tag}</em>`:''}${!u&&o.pg!=null?`<i class="ipg"><i style="width:${Math.min(100,o.pg)}%"></i></i>`:''}${!u&&!h.sp&&o.go&&typeof TILEDOT!=='undefined'&&TILEDOT[o.go]?dot3(TILEDOT[o.go](todo3()),'할 일'):''}</span>`}).join('');
 const fl='',bg0=izBgOf(mob),bgOn=!!(bg0&&izArtNeed(bg0.f));
 return `<div class="home izo ${u?'picking':''} r${B.rank}"><section class="dmap"><div class="izv ${bgOn?'hasbg':''} ${B.art?'art':''} ${typeof izCamCls==='function'?izCamCls():''} ${typeof izWideCls==='function'?izWideCls(B,u):''}" style="${typeof izCamCss==='function'?izCamCss():''}">${bgOn?`<i class="izbg" style="background-image:url(${izArtSrc(bg0.f)})"></i><i class="izfg"></i>`:''}<div class="izw ${izArtPend>0?'wait':''}" style="--ar:${Math.round(B.fit.ar*1000)/1000};--arf:${Math.round(B.W/B.H*1000)/1000};--rb:${Math.round(B.rb*1000)/1000};--fx:${B.fit.x.toFixed(4)};--fy:${B.fit.y.toFixed(4)};--fw:${B.fit.w.toFixed(4)};--fh:${B.fit.h.toFixed(4)};--u:${(100/B.W).toFixed(4)}cqw"><div class="izs" data-keep="iso"></div><div class="izh">${fl}${izLkHtml(B,px,py)}${hs}${izToks(B,u,list,px,py)}</div></div><button class="izrz" data-izr aria-label="전체"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
  <div class="cor izd">${corH}<div class="cells one ${list.length>14?'many':''}">${cells}</div></div>
 </section><aside class="hs3">${side}<button class="reset3" id="reset">새 게임</button></aside></div>`}
/* 絵は自分で入れ替える（毎回の描き直しに乗せない）。状態が変わった時だけ SVG を作り直す */
let izSeen=null;
function isoSync(){const el=document.querySelector('.izs'),B=izB;if(!el||!B)return;
 if(el._sig!==B.sig){const up=!!izSeen&&B.rank>izSeen.rank;
  const X=v=>f1((v-B.minX)/B.W*100),Y=v=>f1((v-B.minY)/B.H*100),P=v=>Math.round(v/B.W*10000)/100,sm=MOB();/* 携帯：小さい明かりは揺らさない（層を減らす） */
  el.innerHTML=`<svg viewBox="${f1(B.minX)} ${f1(B.minY)} ${f1(B.W)} ${f1(B.H)}" preserveAspectRatio="xMidYMin meet" aria-hidden="true">${IDEFS(B.T)}${B.svg}</svg>
   <div class="iza">${B.walk.map((w,i)=>`<i class="iw" data-u="${w.k}" style="left:${X(w.x)}%;top:${Y(w.y)}%;width:${P(24*w.s)}%;--dx:${P(w.dx)};--dy:${P(w.dy)};--t:${w.dur}s;--d:-${(i*2.3%w.dur).toFixed(1)}s"><i><svg viewBox="-12 -32 24 36">${ifig0(w.c,w.s,w.head)}</svg></i></i>`).join('')}${B.ember.map(([x,y,c,k,kd],i)=>[0,1,2].map(j=>`<i class="ie ${kd||''}" data-u="${k}" style="left:${X(x+(j-1)*(kd==='sm'?2:5))}%;top:${Y(y)}%;--c:${c};animation-delay:-${(kd==='sm'?(i*.9+j*1.75)%5.2:kd==='bb'?(i*.5+j*.63)%1.9:(i+j)*.83%2.4).toFixed(2)}s"></i>`).join('')).join('')}</div>
   <div class="izg">${B.glow.map(([x,y,r,c,k,u],i)=>`<i class="ig ${sm&&r<60?'':k||''}" data-u="${u||''}" style="left:${X(x)}%;top:${Y(y)}%;width:${f1(r*2/B.W*100)}%;--c:${c};animation-delay:-${(i*.37%3).toFixed(2)}s"></i>`).join('')}</div>
   <div class="izp">${(()=>{const sn={};return B.glow.filter(g=>g[5]&&!sn[g[5]]&&(sn[g[5]]=1)).map(([x,y,r,c,k,u],i)=>{const pr=Math.max(74,Math.min(150,r*5));return `<i class="ipl ${k==='pu'?'pu':''}" data-u="${u}" style="left:${X(x)}%;top:${Y(y+5)}%;width:${f1(pr*2/B.W*100)}%;--c:${c};animation-delay:-${(i*.53%3.3).toFixed(2)}s"></i>`}).join('')})()}</div>`;
  /* 前に見せた盤（izSeen）は画面を出入りしても覚えておく：작위 は戦の画面で上がるので、던전 に戻った時に新しい区画がせり上がる */
  const pv=izSeen&&izSeen.mob===sm?izSeen.units:null,nw={};let nNew=0;el.querySelectorAll('.iu').forEach(g=>{nw[g.dataset.u]=1;if(pv&&!pv[g.dataset.u]){g.classList.add('new');nNew++}});
  const nsp=pv?B.hot.filter(h=>h.sp&&!pv[h.k]):[];izSeen={units:nw,rank:B.rank,mob:sm};el._sig=B.sig;
  if(up){const w=el.parentNode;w.classList.remove('up');void w.offsetWidth;w.classList.add('up')}
  if((up||nsp.length)&&nNew){const X=window.SFX;if(X&&X.ok){try{X.play(X.has('quake')?'quake':X.has('stone')?'stone':'gate',{vol:.7})}catch(e){}}}
  if(nsp.length)izSpotNew(el,B,nsp,X,Y)}
 const dim={};document.querySelectorAll('.izh .ih.dim').forEach(b=>dim[b.dataset.k.slice(3)]=1);
 el.querySelectorAll('.iu,.ig,.iw,.ie,.ipl').forEach(g=>g.classList.toggle('dim',!!dim[g.dataset.u]))}
if(IZBARE)window.__iz=()=>izB&&{org:izB.org,box:[izB.minX,izB.minY,izB.W,izB.H],keys:Object.keys(izB.org)};
const draw0zo=draw;draw=function(){draw0zo();try{isoSync()}catch(e){console.error('iso',e)}};

/* ═══ 12/23 殻の仕上げ【案】（ユーザー「목업수준이 아니라 실제 게임같이」「소리도 그렇고 게임전체」）
   ① 題の画面：最初は題と「눌러서 시작」だけ。押すと音が鳴り始めて（ブラウザは押すまで音を出せない）ボタンが出る。題の 4 字は専用の書体（fonts/logo.woff2＝Zen Old Mincho Black から 4 字だけ・OFL）
   ② 画面が替わる時にふわっと入る（setH が根を入れ替えた時だけ＝CSS）  ③ 金額は数え上げる  ④ クレジットに書体 */
CREDIT.push(['글꼴',[['Pretendard','Kil Hyung-jin · SIL OFL 1.1'],['Hahmlet','The Hahmlet Project Authors · SIL OFL 1.1'],['Cinzel','The Cinzel Project Authors · SIL OFL 1.1'],['Zen Old Mincho','The Zen Old Mincho Project Authors · SIL OFL 1.1 · 제목 네 글자']]]);
let tboot=cur==='title'&&!/[?&]w=1/.test(location.search)?1:0;
SCR.title=()=>{const has=!!localStorage.getItem(KEY);
 return `<div class="tt0 ttz ${tboot?'boot':'open'}"${tboot?' data-tboot="1"':''}><img class="ttb" src="cg/x_bg/BG40.webp" alt=""><i class="ttray"></i><i class="ttem">${Array.from({length:16},(_,i)=>`<i style="left:${(i*37+11)%100}%;animation-delay:-${(i*1.7%9).toFixed(1)}s;animation-duration:${(7+i%5*1.3).toFixed(1)}s"></i>`).join('')}</i>
  <div class="ttin"><small>던전 감옥 구역 · 간수장 업무 일지</small><h1 class="ttlg"><span>魔装戦姫</span></h1><i class="ttor"></i>
  ${tboot?`<em class="ttps">눌러서 시작</em>`:`<div class="ttbs">${has?`<button class="btn m" data-go="hub"><b>이어하기</b><span class="n">${CFG.titles[S.title]} · ${md(S.day)} · ${N(S.gold)} G</span></button>`:''}
   <button class="btn ${has?(tnew?'eno':''):'m'}" data-tnew="1"><b>새 게임</b>${has&&tnew?'<span>확인</span>':''}</button>
   <button class="btn" data-mfull="1"><b>전체 화면</b>${document.fullscreenElement?'<span>켬</span>':''}</button>${window.BGM&&window.BGM.ok?`<button class="btn" data-mbgm="1"><b>BGM</b><span>${window.BGM.on()?'켬':'끔'}</span></button>`:''}</div>`}</div><i class="ttv n">${VERZ}</i></div>`};
/* 金額の数え上げ：描き直しの後、前に見せた額から今の額へ */
let cuShown=null,cuRaf=0;
function goldTick(){const el=document.querySelector('#top .t3.gold b');if(!el)return;const to=S.gold;if(cuShown==null||cur==='title'){cuShown=to;return}
 if(to===cuShown)return;const from=cuShown,t0=performance.now(),dur=Math.min(900,280+Math.abs(to-from)/30);cuShown=to;cancelAnimationFrame(cuRaf);
 const step=t=>{const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3),b=document.querySelector('#top .t3.gold b');if(b)b.textContent=N(Math.round(from+(to-from)*e));if(k<1)cuRaf=requestAnimationFrame(step)};
 el.textContent=N(from);cuRaf=requestAnimationFrame(step);const p=el.parentNode;p.classList.remove('cu-up','cu-dn');void p.offsetWidth;p.classList.add(to>from?'cu-up':'cu-dn')}
/* 最初の一押し：どこを押しても（鍵盤でも）門の音がしてボタンが出る。音の機械はこの一押しで目を覚ます（data/sfx.js の unlock） */
function tbootGo(){if(!tboot||cur!=='title')return;tboot=0;const X=window.SFX;if(X&&X.ok){try{X.play(X.has('gate')?'gate':'confirm',{vol:.8})}catch(e){}}draw()}
document.addEventListener('keydown',e=>{if(tboot&&cur==='title'&&!e.metaKey&&!e.ctrlKey&&!e.altKey)tbootGo()});
/* 読み込み中の幕（index.html の #boot0）は最初の描画で消す */
const draw0zp=draw;draw=function(){draw0zp();try{if(window.boot0off){window.boot0off();window.boot0off=null}document.querySelectorAll('[data-tboot]').forEach(b=>b.onclick=tbootGo);goldTick()}catch(e){console.error('zp',e)}};

/* ═══ 12/23 던전：世界を画面いっぱいに、HUD はその上に浮かせる ═══
   ユーザー「실재 게임들 수준으로 평가하며 만들어」→ 実在のゲーム（Against the Storm・Dungeons 4）と並べて見た一番の差は
   「世界が画面の半分の箱に入っていて、周りが字の欄」だったこと。던전 の時だけ body.fb を付け、絵を画面全体に敷く。 */
const draw0zq=draw;draw=function(){draw0zq();try{document.body.classList.toggle('fb',cur==='hub'&&!!document.querySelector('.home.izo'));if(typeof izWideFix==='function')izWideFix();izCamFix();
 /* 감옥の印（말）を押す＝下の札を押すのと同じ（携帯はそのまま記録の窓） */
 document.querySelectorAll('.izh .itk[data-hsel]').forEach(b=>b.onclick=()=>{const id=+b.dataset.hsel;if(MOB()){jsel=id;hfile=1;jstep='file';ftab='go'}else{jsel=jsel===id?null:id;hfile=0;jstep='file'}draw()})}catch(e){}};

/* ── 見る位置（PC）：輪で寄る・つかんで動かす。s=1 が「建った所が全部入る」大きさ ── */
const izCam={s:1,x:0,y:0},IZS_MAX=2.2;let izDragAt=-1e9;
function izCamCss(){return `--zs:${izCam.s.toFixed(4)};--zx:${izCam.x.toFixed(1)}px;--zy:${izCam.y.toFixed(1)}px;--ils:${(1/Math.pow(izCam.s,.72)).toFixed(4)};--tks:${(1/Math.pow(izCam.s,.42)).toFixed(4)}`}
function izCamCls(){return izCam.s>1.01?'zoomed':''}
function izCamPut(){const v=document.querySelector('.izv');if(!v)return;v.style.cssText=izCamCss();v.classList.toggle('zoomed',izCam.s>1.01)}
/* 盤の「置かれた位置」（変形の前）を画面の座標で */
function izBase(v,w){const r=v.getBoundingClientRect();return[r.left+v.clientLeft+w.offsetLeft,r.top+v.clientTop+w.offsetTop]}
/* 建った所の真ん中が、空いている枠（HUD の内側）から出ないように止める */
function izCamFix(){const v=document.querySelector('.izv'),w=v&&v.querySelector('.izw');if(!w||MOB())return;
 if(izCam.s<=1.01){if(izCam.s!==1||izCam.x||izCam.y){izCam.s=1;izCam.x=izCam.y=0;izCamPut()}return}
 const cs=getComputedStyle(v),vr=v.getBoundingClientRect(),g=k=>parseFloat(cs.getPropertyValue(k))||0,ws=getComputedStyle(w),f=k=>parseFloat(ws.getPropertyValue(k))||0;
 const F={l:vr.left+g('padding-left'),t:vr.top+g('padding-top'),r:vr.right-g('padding-right'),b:vr.bottom-(parseFloat(cs.getPropertyValue('--tray'))||0)};
 izCamPut();const R=w.getBoundingClientRect(),cx=R.left+(f('--fx')+f('--fw')/2)*R.width,cy=R.top+(f('--fy')+(f('--fh')||1)/2)*R.height;
 let dx=0,dy=0;if(cx<F.l)dx=F.l-cx;else if(cx>F.r)dx=F.r-cx;if(cy<F.t)dy=F.t-cy;else if(cy>F.b)dy=F.b-cy;
 if(dx||dy){izCam.x+=dx;izCam.y+=dy;izCamPut()}}
function izZoomAt(cx,cy,s1){const v=document.querySelector('.izv'),w=v&&v.querySelector('.izw');if(!w)return;s1=Math.max(1,Math.min(IZS_MAX,s1));
 const[bx,by]=izBase(v,w),s0=izCam.s,qx=(cx-bx-izCam.x)/s0,qy=(cy-by-izCam.y)/s0;izCam.s=s1;izCam.x=cx-bx-qx*s1;izCam.y=cy-by-qy*s1;izCamFix();if(izCam.s>1.01)izCamPut()}
const izCamOk=e=>!MOB()&&document.body.classList.contains('fb')&&e.target&&e.target.closest&&e.target.closest('.izv');
document.addEventListener('wheel',e=>{if(!izCamOk(e))return;e.preventDefault();izZoomAt(e.clientX,e.clientY,izCam.s*Math.exp(-e.deltaY*.0016))},{passive:false});
document.addEventListener('dblclick',e=>{if(!izCamOk(e)||e.target.closest('.ih'))return;izZoomAt(e.clientX,e.clientY,izCam.s>1.3?1:1.9)});
let izDrag=null;
document.addEventListener('pointerdown',e=>{if(e.button||!izCamOk(e)||izCam.s<=1.01||e.target.closest('.izrz'))return;izDrag={x:e.clientX,y:e.clientY,cx:izCam.x,cy:izCam.y,on:false}});
document.addEventListener('pointermove',e=>{const d=izDrag;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.on&&Math.hypot(dx,dy)<5)return;
 if(!d.on){d.on=true;const v=document.querySelector('.izv');v&&v.classList.add('grab')}izCam.x=d.cx+dx;izCam.y=d.cy+dy;izCamPut()});
const izDragEnd=()=>{const d=izDrag;izDrag=null;if(d&&d.on){izDragAt=performance.now();const v=document.querySelector('.izv');v&&v.classList.remove('grab');izCamFix()}};
document.addEventListener('pointerup',izDragEnd);document.addEventListener('pointercancel',izDragEnd);
/* 動かした直後の「押した」は部屋に渡さない。全体に戻すボタン */
document.addEventListener('click',e=>{if(performance.now()-izDragAt<260&&e.target.closest&&e.target.closest('.izv')){e.stopPropagation();e.preventDefault();return}
 if(e.target.closest&&e.target.closest('[data-izr]')){e.stopPropagation();izCam.s=1;izCam.x=izCam.y=0;izCamPut()}},true);
window.addEventListener('resize',()=>{try{if(typeof izWideFix==='function')izWideFix();izCamFix()}catch(e){}});

/* ═══ 12/23 実在のゲームと並べた評価・2 回目：道具立ての印を「塗った部屋の絵を丸く切った札」に（PC） ═══
   線の印は 3 点（評価者）。塗った印の一式は 開発 に依頼済み（素材リクエスト E）— 来るまでは今ある部屋の絵から切る。
   [絵, 横の中心%, 縦の中心%, 切る幅%, 縦横比]。携帯の下の道具立ては線の印のまま（評価者：今のままでよい）。 */
const NAVPIC={hub:['u0_sor',71,30,34,.898],dorm:['u0_dorm',50,37,40,.758],army:['u0_army',52,32,40,.672],deck:['u0_rm31',56,29,38,.711],assoc:['u0_assoc',53,38,44,.852],bm:['u0_bm',50,40.6,46,.82]};
const navPic=k=>{const p=NAVPIC[k];return p?`<i class="nvp"><i style="background:${izTkBg('cg/x_iso/'+p[0]+'.webp',p[1],p[2],p[3],p[4])}"></i></i>`:''};
function tabs3(){const T=todo3(),bk=Math.floor((S.day-1)/5);if(cur==='bm')bmSeen=bk;
 const bd={hub:T.hub||'',dorm:T.dorm||'',army:T.army||'',deck:T.deck,assoc:T.env?'!':T.assoc||'',bm:(S.day-1)%5===0&&bmSeen!==bk?'·':''};
 return TABS.map(([k,n])=>`<button class="${k===cur||SUB[cur]===k?'on':''}" data-s="${k}">${navPic(k)}${ic(TABIC[k],22)}<span>${n}</span>${bd[k]?`<em class="${bd[k]==='·'?'dot':bd[k]==='!'||k==='hub'||k==='army'?'r':''}">${bd[k]==='·'?'':bd[k]}</em>`:''}</button>`).join('')}

/* ── 盤を大きく（PC）：右の札の列は右上の角だけを使う。建った区画がその下に入らない時は、盤を札の列の幅まで広げて合わせる（wide）。
   작위 0〜1 は右上が空いているので 1 割ほど大きくなる。入る時（작위 2〜：右上に街・塔が建つ）は今までどおり札の列の手前で止める。 ── */
let izWideKey='',izWide=false;
function izWideCls(B,u){return izWide&&!u&&!MOB()?'wide':''}
function izWideFix(){const v=document.querySelector('.izv'),w=v&&v.querySelector('.izw'),h=document.querySelector('.home.izo'),st=h&&h.querySelector('.hs3'),B=izB;if(!v||!w||!st||!B||!B.foot||MOB())return;
 const pick=h.classList.contains('picking'),key=[innerWidth,innerHeight,B.sig,pick?1:0,st.offsetHeight].join('|');
 if(key===izWideKey){v.classList.toggle('wide',izWide&&!pick);return}
 izWideKey=key;izWide=false;v.classList.remove('wide');if(pick)return;
 v.classList.add('wide');
 const[bx,by]=izBase(v,w),W=w.offsetWidth,H=w.offsetHeight,f=B.fit,tx=(.5-f.x-f.w/2)*W,ty=-f.y*H,k=W/B.W,X=x=>bx+tx+(x-B.minX)*k,Y=y=>by+ty+(y-B.minY)*k;
 const R=st.getBoundingClientRect(),rl=R.left-12,rb=R.bottom+14;
 /* ひし形の中で「x が札の左端より右」の一番上の点が、札の下端より上なら重なる。壁・塔の高さぶん上に見込む */
 const hit=B.foot.some(d=>{const l=X(d.l),r=X(d.r),t=Y(d.t)-56*k,b=Y(d.b),cx=(l+r)/2,cy=(Y(d.t)+b)/2,hw=(r-l)/2,hh=(b-Y(d.t))/2;if(r<rl)return false;const top=cx>=rl?t:cy-hh*(1-(rl-cx)/hw)-56*k;return top<rb});
 izWide=!hit;v.classList.toggle('wide',izWide)}

/* ── 塗った印（開発 E・2 回目の束から使える物だけ）：上の帯の 아이템・기록・카르마・공격성・돈。線の印を差し替える。
   메뉴（歯車）は使える絵が無いので線のまま（開発 に頼み直す）。絵は tools/build_hud_art.py icons が切る ── */
const hudPic=k=>`<i class="hpi" style="background-image:url(${'cg/x_iso/ic_'+k+'.webp'})"></i>`;
const top0zr=top;top=function(){const SV='<svg[\\s\\S]*?<\\/svg>',R=(h,pre,k)=>h.replace(new RegExp('('+pre+')'+SV),(m,a)=>a+hudPic(k));let h=top0zr();
 h=R(h,'<div class="tg[^>]*title="카르마[^>]*>','karma');h=R(h,'<div class="tg[^>]*title="공격성[^>]*>','aggr');h=R(h,'<div class="t3 gold">','gold');
 h=R(h,'data-go="items" title="아이템">','item');h=R(h,'data-go="log" title="기록">','log');return h};

/* ── 部屋に立つ小人（開発 F・2 回目の束）：評価で一番大きかった「部屋に立つ人がいない」。顔の印＝名のある主、小人＝働き手。
   [絵, 高さ（盤の単位）, 床の位置 a, b, 歩く幅 da, db, 周期 秒]。絵の縦横比は build_hud_art.py sprites が出す ── */
const IZSPR={cook:.762,butcher:.902,butcher2:.734,soldier:.613,jailer:.793,porter:1.075,lich:.379};
const IZSP={rm11:[['cook',74,.6,.72,-.12,.08,13]],rm12:[['butcher2',86,.62,.56,-.1,.12,15]],rm13:[['butcher',92,.46,.7,.12,.06,17]],rm14:[['lich',86,.66,.74,-.12,.04,16]],
 army:[['soldier',76,.36,.72,0,0,0],['soldier',76,.62,.86,0,0,0],['soldier',76,.84,.6,0,0,0]],jail:[['jailer',70,.9,.62,0,.2,18]],pen:[['porter',60,.68,.44,-.18,.14,12]]};
/* 4 回目の評価「立つ者が指ほどの大きさ・影が無い」→ 1.45 倍に。体が立つ部屋は顔の印を出さない（izToks が聞く） */
function izSprHas(B,k){return !!IZSP[k]&&k!=='jail'&&(k!=='army'||B.St.army>0)}
function izSprs(B,u,px,py){if(!B.art)return '';const H={};B.hot.forEach(h=>H[h.k]=h);const out=[];
 Object.keys(IZSP).forEach((k,ri)=>{const h=H[k];if(!h)return;let L=IZSP[k];if(k==='army'){const n=B.St.army>=6?3:B.St.army>=3?2:B.St.army>0?1:0;L=L.slice(0,n)}
  const w=(h.r-h.l)/2,g=(h.b-h.t)/2;
  L.forEach(([nm,hu,a,b,da,db,t],i)=>{const x=h.cx+(a-b)*w,y=h.t+(a+b)*g,ar=IZSPR[nm]||.7;
   out.push([y,`<i class="isp ${t?'':'st'}" data-k="sp-${k}-${i}" style="left:${px(x)}%;top:${py(y)}%;--w:${f1(hu*ar)};--ar:${ar};--dx:${f1((da-db)*w)};--dy:${f1((da+db)*g)};--t:${t||9}s;--d:-${((ri*3.7+i*2.3)%9).toFixed(1)}s"><i style="background-image:url(${'cg/x_iso/sp_'+nm+'.webp'})"></i></i>`])})});
 return out.sort((p,q)=>p[0]-q[0]).map(o=>o[1]).join('')}
const izToks0zr=izToks;izToks=function(B,u,list,px,py){return izToks0zr(B,u,list,px,py)+izSprs(B,u,px,py)};

/* ═══ 12/23 열리는 공간（ユーザー「저 공간도 작위나 레벨이 오르면 오픈되는 공간도 만들어」「디자인도 신경쓰고」）═══
   企画：企画_画面の整理_1222.md §11／言葉：企画_用語集.md「열리는 공간」。
   台帳 IZSPOT：1 行＝1 공간。key＝開く鍵（['lv',간수장 Lv] か ['t',작위]）。go／pp＝行き先（今ある画面・ポップだけ。新しい決まりは足していない）。st＝乗せた時に出る数。
   升の場所は zo の ILDX の 6 番目（id）で結ぶ。台帳に無い id（pitL・pitR・spireR）＝景色で、その 작위 で建つだけ。
   左＝간수장 の持ち物（레벨）／右＝領地（작위）。今ある行動は 1 つも閉じない＝できないことは作らない。
   試し：?lv=5（레벨だけ見た目を変える）／?lvup=1（2.4 秒後に 1 つ上げる）／?rank=3 と合わせられる
   12/23 ユーザー「뒷골목은 뭘로 기획한거야?」→ 地図に既に部屋が有る行き先（뒷골목→암시장・번화가→약탈・연병장→부대）は「扉がもう 1 つ」になるだけなので外した。
   残り 7 つ＝今まで部屋が無かった窓に場所を与える物だけ。cityL・cityR・yard は景色に戻る（その 작위 で建つ） */
let izLvOv=IZQ.get('lv')!=null?Math.max(1,+IZQ.get('lv')||1):null;
const izLvNow=()=>izLvOv!=null?izLvOv:Math.max(1,(S&&S.me&&S.me.lv)||1);
if(IZQ.get('lvup'))setTimeout(()=>{izLvOv=izLvNow()+1;draw()},2400);
const IZSPOT={
 store:{nm:'창고',key:['lv',2],go:'items',st:()=>`소지품 <b class="n">${(S.items||[]).length}</b>`},
 towerL:{nm:'망루',key:['lv',4],pp:'aim3'},
 ice:{nm:'보관고',key:['lv',5],pp:'clinic'},
 spireL:{nm:'첨탑',key:['lv',7],pp:'fate3',st:()=>`카르마 <b class="n">${Math.round(S.karma)}</b>`},
 vault:{nm:'보물고',key:['t',1],pp:'led',st:()=>`직할령 <b class="n">+${N(2000*Math.max(1,S.title))}</b>`},
 towerR:{nm:'봉화대',key:['t',3],pp:'foe',st:()=>`습격 <b class="n">D-${S.raidD}</b>`},
 throne:{nm:'옥좌',key:['t',6],pp:'rec3'}};
const izKeyNm=k=>k[0]==='lv'?'Lv '+k[1]:CFG.titles[k[1]]||'';
function izSpotOpen(id,rank,dflt){const sp=IZSPOT[id];if(!sp)return rank>=dflt;return sp.key[0]==='lv'?izLvNow()>=sp.key[1]:rank>=sp.key[1]}
function izSpotSig(rank){return Object.keys(IZSPOT).map(id=>izSpotOpen(id,rank,0)?1:0).join('')}
/* 次に開く 2 つ（레벨の 1 つ・작위の 1 つ）：鍵の小さい順 */
function izSpotNext(rank){const L=Object.keys(IZSPOT).filter(id=>!izSpotOpen(id,rank,0)),pick=t=>L.filter(id=>IZSPOT[id].key[0]===t).sort((a,b)=>IZSPOT[a].key[1]-IZSPOT[b].key[1])[0];return [pick('lv'),pick('t')].filter(Boolean)}
/* 開いた공간 を「部屋」と同じ形で渡す（名札・押す所は hubIso がそのまま描く）。まだ 1 度も押していない間は NEW */
function izSpotO(id){const sp=IZSPOT[id];let st='';try{st=sp.st?sp.st():''}catch(e){}return{nm:sp.nm,go:sp.go,pp:sp.pp,st,tag:S.spv&&S.spv[id]?'':'NEW',tc:'nw'}}
/* 閉じている공간：床の点線（封印）＋霧＋錠の札。札の形で鍵を分ける（레벨＝青い盾／작위＝冠の付いた金の丸。評価「字だけでは 2 種の区別が付かない」）。
   次に開く所は脈打ち・火の粉が上がり、레벨 の升は札の下に経験値の棒 */
const IZBADGE={lv:`<svg class="ilbg" viewBox="0 0 48 54" aria-hidden="true"><path d="M24 3 43 10V27C43 38.5 34.4 46.2 24 50.6 13.6 46.2 5 38.5 5 27V10Z" fill="#131b2b" stroke="#04060a" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 7.2 39.4 12.9V27C39.4 36.3 32.5 42.6 24 46.4 15.5 42.6 8.600 36.3 8.600 27V12.9Z" fill="none" stroke="#86abe6" stroke-width="1.7" stroke-linejoin="round"/><path d="M24 7.2 39.4 12.9V20H8.600V12.9Z" fill="#86abe6" opacity=".13"/><g transform="translate(15 17.5)" color="#e3eeff">LOCK</g></svg>`,
 t:`<svg class="ilbg" viewBox="0 0 48 54" aria-hidden="true"><path d="M10.500 18 12.6 6 19.4 12.6 24 3.4 28.6 12.6 35.4 6 37.5 18Z" fill="#dcb85e" stroke="#120c04" stroke-width="1.8" stroke-linejoin="round"/><circle cx="24" cy="33.5" r="18.6" fill="#1d150b" stroke="#04060a" stroke-width="2.4"/><circle cx="24" cy="33.5" r="15.4" fill="none" stroke="#d2a94f" stroke-width="1.7"/><path d="M9.300 30A15.4 15.4 0 0 1 38.7 30Z" fill="#d2a94f" opacity=".12"/><g transform="translate(15 24.5)" color="#f6e2a8">LOCK</g></svg>`};
function izLkHtml(B,px,py){const L=B.lk||[];if(!L.length)return '';const lv=izLvNow(),me=S.me||{lv:1,exp:0},nx=izSpotNext(B.rank),frac=Math.max(0,Math.min(1,(me.exp||0)/C.need(me.lv||1))),lock=ic('lock',18);
 return L.map(K=>{const sp=IZSPOT[K.sp];if(!sp)return '';const[kt,kn]=sp.key,isN=nx.indexOf(K.sp)>=0,far=!isN&&(kt==='lv'?kn>lv+3:kn>B.rank+2),pv=Math.max(1,...Object.values(IZSPOT).filter(x=>x.key[0]==='lv'&&x.key[1]<=lv).map(x=>x.key[1])),pg=kt==='lv'&&isN?Math.max(0,Math.min(1,(lv-pv+frac)/Math.max(1,kn-pv))):0;
  return `<i class="isl ${kt} ${isN?'nx':''}" data-k="sl-${K.sp}" style="left:${px(K.l)}%;top:${py(K.t)}%;width:${f1((K.r-K.l)/B.W*100)}%;height:${f1((K.b-K.t)/B.H*100)}%"><i class="ism"></i><svg viewBox="0 0 100 50" preserveAspectRatio="none"><polygon points="50,1.5 98.5,25 50,48.5 1.5,25"/></svg>${isN?'<i class="isk"><b></b><b></b><b></b></i>':''}</i><button class="ilk ${kt} ${isN?'nx':''} ${far?'far':''}" data-k="lk-${K.sp}" data-u="${K.k}" aria-label="${sp.nm} ${izKeyNm(sp.key)}" style="left:${px(K.x)}%;top:${py(K.y)}%"><em>${sp.nm}</em><i class="ilr">${IZBADGE[kt].replace('LOCK',lock)}</i><b>${izKeyNm(sp.key)}</b>${kt==='lv'&&isN?`<i class="ilp"><i style="width:${Math.round(pg*100)}%"></i></i>`:''}</button>`}).join('')}
/* 開いた瞬間：升の影が晴れる（spn）＋光の輪 2 つ・柱・火花（絵の層＝data-keep なので描き直しで消えない）＋上の帯「새 공간 · 창고」＋錠の外れる音 */
function izSpotNew(el,B,nsp,X,Y){try{
 nsp.forEach(h=>{const g=[...el.querySelectorAll('.iu')].find(x=>x.dataset.u===h.k);if(g)g.classList.add('spn')});
 el.insertAdjacentHTML('beforeend',nsp.map(h=>`<i class="isb ${IZSPOT[h.sp].key[0]}" style="left:${X(h.cx)}%;top:${Y(h.cy)}%"><i class="isr"></i>${[0,1,2,3,4,5,6,7,8,9].map(j=>`<b style="--a:${j*36+(j%2?9:-6)}deg;--d:${(j%3)*.07}s;--r:${j%2?1:.72}"></b>`).join('')}</i>`).join(''));setTimeout(()=>el.querySelectorAll('.isb').forEach(x=>x.remove()),3000);
 document.querySelectorAll('.spb3').forEach(x=>x.remove());const kt=IZSPOT[nsp[0].sp].key[0];
 document.body.insertAdjacentHTML('beforeend',`<div class="spb3 ${kt}"><small>새 공간</small><b>${nsp.map(h=>IZSPOT[h.sp].nm).join(' · ')}</b><i>${nsp.map(h=>izKeyNm(IZSPOT[h.sp].key)).filter((v,i,a)=>a.indexOf(v)===i).join(' · ')}</i></div>`);
 const n=document.querySelector('.spb3');setTimeout(()=>{if(n&&n.parentNode)n.remove();document.querySelectorAll('.spl3').forEach(x=>x.remove())},3600);
 /* 帯の下から開いた升へ光の筋：どこが開いたかを結ぶ（評価「帯と升がつながっていない」） */
 document.querySelectorAll('.spl3').forEach(x=>x.remove());requestAnimationFrame(()=>{try{if(!n||!n.parentNode)return;const nr=n.getBoundingClientRect(),x0=nr.left+nr.width/2,y0=nr.bottom-6;
  el.querySelectorAll('.isb').forEach(b=>{const r=b.getBoundingClientRect(),dx=r.left-x0,dy=r.top-y0,len=Math.hypot(dx,dy);if(len<30)return;
   document.body.insertAdjacentHTML('beforeend',`<i class="spl3 ${b.classList.contains('lv')?'lv':''}" style="left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${len.toFixed(1)}px;transform:rotate(${(Math.atan2(dy,dx)*180/Math.PI).toFixed(2)}deg)"></i>`)})}catch(e){}});
 const SX=window.SFX;if(SX&&SX.ok&&SX.has&&SX.has('unlock')){try{SX.play('unlock',{vol:.8})}catch(e){}}}catch(e){console.error('spot',e)}}
/* 押した공간 は NEW を外す（保存に乗る S.spv）。錠の札に乗せたら、その升の影を少し明るく（中がのぞける） */
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('.ih[data-sp]');if(b&&S){S.spv=S.spv||{};S.spv[b.dataset.sp]=1}},true);
let izPk='';document.addEventListener('mouseover',e=>{const b=e.target&&e.target.closest&&e.target.closest('.ilk[data-u]'),k=b?b.dataset.u:'';if(k===izPk)return;izPk=k;
 document.querySelectorAll('.izs .iu.lk').forEach(g=>g.classList.toggle('pk',!!k&&g.dataset.u===k))});

/* 간수실：경험치 の帯の横に「다음 공간」（레벨で開く次の 1 つと、작위で開く次の 1 つ）。레벨と공간 がつながっている事をここでも見せる */
const room0zs=SCR.room;SCR.room=()=>{const h=room0zs(),nx=izSpotNext(S.title|0);if(!nx.length)return h;
 return h.replace('<div class="zxp">',`<div class="zsn3"><small>다음 공간</small>${nx.map(id=>{const sp=IZSPOT[id];return `<span class="${sp.key[0]}"><b>${sp.nm}</b><i class="n">${izKeyNm(sp.key)}</i></span>`}).join('')}</div><div class="zxp">`)};

/* ── 12/23 確定：변방 던전 6（企画_他ダンジョンと勢力_全体地図.md §3〜§5）
   ① 던전 약탈＝던전 の表（지상 약탈 の 약탈지 の表と同じ形）：던전주・立場・전력・전리품・포로・뒤탈。押す＝その 던전 へ出る（1 日 1 回は共通）
   ② 암시장＝他の 던전 の品を売る所：棚（좌판）＝던전。門がまだ無い 던전 の品は「행상」。門が開くと棚が立つ（品 1 枠増・거래 で値引き）
   絵：cg/x_world/dun_<id>.webp が来たら WART に 1 行足す（開発 束 I-1）。それまでは ゲートの絵（BG38）に色を掛けた仮の絵。
   台帳は core の DUN・DUNST・DUNV・BMSRC。던전 を足す時は core に 1 行＋ここ（DUNHUE・BMSTALL）に 1 行。 */
const WART={fang:'cg/x_world/dun_fang.webp',wood:'cg/x_world/dun_wood.webp',lamp:'cg/x_world/dun_lamp.webp',ash:'cg/x_world/dun_ash.webp',sea:'cg/x_world/dun_sea.webp',crown:'cg/x_world/dun_crown.webp',
 baron:'cg/x_world/land_baron.webp',visc:'cg/x_world/land_visc.webp'};   /* 12/23 開発 束 I-1・I-2（tools/build_world_art.py で入れる） */
const DUNHUE={fang:'-135deg',wood:'-65deg',lamp:'165deg',ash:'-172deg',sea:'8deg',crown:'92deg'};   /* 仮の絵の色：협곡＝琥珀・숲＝緑・붉은 등＝紅・대장간＝橙・물밑＝青緑・왕관＝紫 */
const DUNSTC={free:'f',trib:'t',coll:'c',amb:'a'};
const DUNPOS={fang:'50% 80%',ash:'50% 34%',crown:'50% 30%'};   /* 札の上半分に主役が入る位置（無ければ 50% 26%） */
const dunSty=id=>`background-image:url(${dunImg(id)});--hue:${DUNHUE[id]||'0deg'}${WART[id]?`;background-position:${DUNPOS[id]||'50% 26%'}`:''}`;
/* 을／를：名前の最後の字に받침 があるかで付ける */
const josa=(w,a,b)=>{const c=w.charCodeAt(w.length-1);return w+(c>=0xAC00&&c<=0xD7A3?((c-0xAC00)%28?a:b):a+'('+b+')')};
const dunImg=id=>WART[id]||BGI('BG38');
const dunKey=`<svg class="dnkb" viewBox="0 0 48 54" aria-hidden="true"><circle cx="24" cy="30" r="19" fill="#2a1c0c" stroke="#ecc668" stroke-width="2.5"/><path d="M12 13 16 5 20 11 24 3 28 11 32 5 36 13z" fill="#ecc668" stroke="#3a2608" stroke-width="1"/><rect x="17.5" y="28" width="13" height="10" rx="1.5" fill="#fbe9b6"/><path d="M20 28v-3.5a4 4 0 0 1 8 0V28" fill="none" stroke="#fbe9b6" stroke-width="2.4"/></svg>`;
/* 던전 약탈：札を押す＝選ぶ（もう一度押すと外す）→ 下の帯の「출격」で出る。1 日 1 回の取り返しのつかない行動なので 2 手にする（12/23 外の評価：押した瞬間に出るのは危ない） */
let dnSel='';
const GOLDI='<img class="gi" src="cg/x_iso/ic_gold.webp" alt="">';
const dunVd=q=>q.win?(q.mine>=q.pw*2?['압도','v3']:['우세','v2']):['열세','v0'];   /* 勝ち負けは決まっている（こちら ≧ 相手）。2 倍以上＝압도 */
V3P.gate=()=>{const used=S.gateD===S.day,AL=S.alien||[],cap=C.alienCap(S),ids=Object.keys(C.DUN),open=ids.filter(id=>C.dunOpen(S,id)),nx=ids.find(id=>!C.dunOpen(S,id)),q0=C.gateQuote(S,open[0]);
 if(!open.includes(dnSel))dnSel='';
 const back=B=>B.length?B.map(x=>`<b>${x.t}</b>`).join(''):'<b>없음</b>';
 const card=id=>{const D=C.DUN[id],q=C.gateQuote(S,id),d=C.dunSt(S,id),B=C.dunBackOf(S,id),f=q.mine/Math.max(1,q.mine+q.pw)*100,v=dunVd(q);
  return `<button class="rg dn ${used?'off':''} ${q.win?'':'hard'} ${dnSel===id?'sel':''}" data-dsel="${id}" aria-label="${D.nm}" aria-pressed="${dnSel===id}"><i class="rgi ${WART[id]?'':'tint'}" style="${dunSty(id)}"></i>
   <span class="dng"><b class="dgr n">${D.gr}</b><em class="dst ${DUNSTC[D.st]}">${C.DUNST[D.st]}</em></span>${d.n?`<em class="rgt n">${d.n}회</em>`:''}
   <b class="rgn">${D.nm}</b><small class="dnl">${D.lord} · ${D.sp}</small>
   <span class="rgv"><em class="vd ${v[1]}">${v[0]}</em><i class="rgb"><i style="width:${f}%"></i></i><span class="dnp"><small>전력</small><b class="n">${N(q.pw)}</b></span></span>
   <span class="rgs"><span><small>전리품</small>${GOLDI}<b class="n k">+${N(q.loot)}</b></span><span><small>포로</small><b class="sp">${D.sp}</b></span></span>
   <span class="dnb ${B.length?'bad':'no'}"><small>뒤탈</small>${back(B)}</span></button>`};
 const next=id=>{const D=C.DUN[id];return `<div class="rg dn nx" aria-label="${D.nm} ${CFG.titles[D.t]}"><i class="rgi ${WART[id]?'':'tint'}" style="${dunSty(id)}"></i>
   <span class="dng"><b class="dgr n">${D.gr}</b><em class="dst ${DUNSTC[D.st]}">${C.DUNST[D.st]}</em></span>
   <span class="dnk">${dunKey}<b>${CFG.titles[D.t]}</b></span><b class="rgn">${D.nm}</b><small class="dnl">${D.lord} · ${D.sp}</small>
   <span class="rgs"><span><small>전리품</small>${GOLDI}<b class="n">+${N(D.loot)}</b></span><span><small>암시장</small><b class="sp">${D.goods}</b></span></span></div>`};
 const act=(()=>{if(!dnSel)return '';const D=C.DUN[dnSel],q=C.gateQuote(S,dnSel),B=C.dunBackOf(S,dnSel),v=dunVd(q);
  return `<div class="dnA ${used?'used':''}"><span class="dnAn"><b>${D.nm}</b><em class="vd ${v[1]}">${v[0]}</em></span>
   <span class="dnAs"><span><small>병력</small><b class="n r">−${N(q.lost)}</b></span>${q.win?`<span><small>전리품</small>${GOLDI}<b class="n k">+${N(q.loot)}</b></span><span><small>포로</small><b class="${AL.length<cap?'':'r'}">${AL.length<cap?D.sp:'자리 없음'}</b></span><span class="bk ${B.length?'bad':'no'}"><small>뒤탈</small>${back(B)}</span>`:''}</span>
   <button class="btn m dnGo" data-gate="${dnSel}">${ic('war',17)}출격</button></div>`})();
 const al=AL.map(a=>`<div class="alr"><b>${a.nm}</b><span class="alg" title="복종"><i style="width:${a.obe}%"></i></span><span class="n alo">${a.obe}</span><span class="ala"><button class="btn m" data-ause="${a.i}">시식${a.n?' '+a.n:''}</button><button class="btn" data-atame="${a.i}">조련</button><button class="btn" data-asend="${a.i}">전속<small>공격성</small><b class="n">−${5+Math.round(a.obe*.15)}</b></button></span></div>`).join('')
  +(AL.length<cap?`<div class="alE">${'<i></i>'.repeat(cap-AL.length)}</div>`:'');
 return box3(`<div class="sorR dnR">${xbtn('data-pp=""')}<div class="wkh"><h1>던전 약탈</h1><span class="n" title="병력의 절반을 보냅니다"><small>전력</small>${N(q0.mine)}</span><span class="n"><small>문</small>${open.length} / ${ids.length}</span>${used?'<span class="n r">오늘 출격함</span>':''}</div>
  <div class="rgG dnG ${(n=>n<=2||n===4?'c2':'')(open.length+(nx?1:0))}">${open.map(card).join('')}${nx?next(nx):''}</div>${act}
  <div class="wkh alh"><h2>포로방</h2><span class="n">${AL.length} / ${cap}</span></div><div class="alL">${al}</div></div>`,'sor3 dn3')};
/* 암시장：棚＝던전。棚の絵は今ある店の絵（BM_*）を産地に割り振る */
const BMSTALL={bk:{nm:'브로커',gd:'아이',bg:'BM_girl'},fang:{bg:'BM_troop'},wood:{bg:'BM_drug'},lamp:{bg:'BM_food'},ash:{bg:'BM_gear'},sea:{bg:'BM_girl'},crown:{bg:'BM_girl'},sell:{nm:'판다',bg:'BM_girl'}};
/* 品の絵（束 J・12/23 受け取り）。品 → 絵の名は BMIT の 1 行。絵が無い品だけ下の線の印（BMGL）に落ちる。絵の作り直しは tools/build_item_art.py */
const BMIT=o=>({heal:'it_heal',condbuff:'it_tame',intkeep:'it_daze',reset:'it_reset',dish:'it_dish',ext:'it_extract',liq:'it_liquor',stone:'it_stone',gun:'it_gun'})[o.k]||(o.k==='tdrug'?(o.tr==='거유'?'it_milk':'it_fert'):o.k==='gear'?({w:'it_weapon',a:'it_armor',c:'it_acc'})[o.sl]||'':o.k==='troop'?(o.tk==='gun'?'it_gun':'it_merc'):''),
 BMART=o=>{const n=BMIT(o);return n?'cg/x_item/'+n+'.webp':''};
const BMGL={heal:'potion',condbuff:'potion',intkeep:'potion',reset:'potion',tdrug:'potion',ext:'potion',liq:'bottle',dish:'dish',gun:'blade',gear:'blade',stone:'gem',troop:'helm'};
Object.assign(IC,{potion:'<path d="M10 3h4M10.5 3v5.2L6.4 16a3.2 3.2 0 0 0 2.9 4.9h5.4a3.2 3.2 0 0 0 2.9-4.9L13.5 8.2V3"/><path d="M8 14.5h8"/>',bottle:'<path d="M10 2.5h4v3.2c0 1 .5 1.6 1.2 2.4.8.9 1.3 1.8 1.3 3.2V20a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 7.5 20v-8.7c0-1.4.5-2.3 1.3-3.2.7-.8 1.2-1.4 1.2-2.4z"/><path d="M7.5 13h9M7.5 17h9"/>',dish:'<path d="M2.5 18.5h19M4.5 18.5a7.5 7.5 0 0 1 15 0M12 8.5V7"/><circle cx="12" cy="5.8" r="1.2"/>',blade:'<path d="M19.5 4.5 9 15M19.5 4.5h-4.2L6.8 13M19.5 4.5v4.2L11 17.2M5.5 13.5l5 5M4 20l3.3-3.3"/>',gem:'<path d="M7 4h10l4 5.5-9 11-9-11z"/><path d="M3 9.5h18M9.5 4 8 9.5l4 11 4-11L14.5 4"/>',helm:'<path d="M5 13a7 7 0 0 1 14 0v5.5h-4.5V13h-5v5.5H5z"/><path d="M12 6V3.5"/>'});
const BMPOS={BM_girl:'50% 66%',BM_food:'50% 46%',BM_troop:'50% 30%',BM_gear:'50% 34%',BM_drug:'50% 52%'};   /* 帯に切る時に主役が入る位置 */
function bm3t(){const B=C.bmOf(S,GD),J=[...S.jail,...S.pen].sort((a,b)=>C.value(b)-C.value(a)),src=o=>o.d||C.bmSrc(o),cnt=id=>B.L.filter(o=>src(o)===id).length;
 const ids=['bk',...Object.keys(C.DUN)].filter(id=>id==='bk'||C.dunOpen(S,id)||cnt(id));if(bmc!=='sell'&&!ids.includes(bmc))bmc='bk';
 const st=id=>id==='bk'||id==='sell'?'':C.dunShut(S,id)?'x':C.dunOpen(S,id)?'o':'h',nm=id=>(BMSTALL[id]||{}).nm||C.DUN[id].nm,gd=id=>(BMSTALL[id]||{}).gd||(C.DUN[id]||{}).goods||'';
 const tab=id=>{const s=st(id);return `<button class="${bmc===id?'on':''} ${s?'q'+s:''}" data-bmc="${id}"><span class="btn2"><b>${nm(id)}</b><small>${gd(id)}${s==='h'?'<em>행상</em>':s==='x'?'<em class="x">닫힘</em>':''}</small></span><b class="n">${id==='sell'?J.length:cnt(id)}</b></button>`};
 const gc=(img,cl,nm,val,attr,off)=>`<button class="mc bmc ${off?'off':''}" ${attr}><img src="${img}" alt="" loading="lazy"><i class="ct ${cl}"></i><span class="cn">${nm}</span><span class="cv n">${val}</span></button>`;
 const L=B.L.filter(o=>src(o)===bmc),G=L.filter(o=>o.k==='girl'||o.k==='pack'),X=L.filter(o=>o.k!=='girl'&&o.k!=='pack'),D=C.DUN[bmc],d=D&&C.dunSt(S,bmc),s=st(bmc);
 const rel=!D?'':s==='o'?`<span class="bmrel" title="거래"><small>거래</small><i><i style="width:${d.rel||0}%"></i></i><b class="n">${d.rel||0}</b>${d.rel?`<em class="n">−${Math.round((d.rel||0)*C.DUNV.off/100)}%</em>`:''}</span>`:s==='x'?`<span class="bmrel x"><b class="n">닫힘 D-${(d.shut||0)-S.day}</b></span>`:`<span class="bmrel h"><b>행상</b><small>${CFG.titles[D.t]}</small></span>`;
 const who=D?`<b>${D.lord}</b><small>${D.sp} · <em class="dst ${DUNSTC[D.st]}">${C.DUNST[D.st]}</em></small>`:`<b>인간 브로커</b>${bmc==='bk'?'<small>지상에서 흘러온 아이</small>':''}`;
 const info=D?`<div class="bmsi ${s?'q'+s:''}">${who}${rel}</div>`:'';   /* 휴대폰：札の下・品の上に 1 行（던전 の 좌판 だけ） */
 const pn=(BMSTALL[bmc]||{}).bg||'BM_girl',pic=`background-image:url(${BGI(pn)});background-position:${BMPOS[pn]||'50% 40%'}`,land=D&&WART[bmc];
 /* 右の絵：その 좌판 の絵をまるごと 1 枚（PC）。휴대폰 は上の帯に同じ絵 */
 const panel=`<aside class="bmp"><i class="bmpi" style="${pic}"></i><div class="bmpn ${s?'q'+s:''} ${land?'':'nl'}">${land?`<i class="bmpl" style="background-image:url(${land})"></i>`:''}<span class="bmpw">${D?`<em>${D.nm}</em>`:''}${who}</span>${rel}</div></aside>`;
 const girls=G.length?`<div class="mcs big">${G.map(o=>{const c=gc(o.k==='pack'?mimg('bundle'):codeCG(o.id,['BM2_cageM'])||P(o.id),CFG.tier[o.t].cl,o.nm,N(o.g)+' G',`data-bmbuy="${o.i}"`,S.gold<o.g);return o.k==='pack'?c.replace(' alt=""',' alt=""'+mfb('bundle')):c}).join('')}</div>`:'';
 const XG=[];X.forEach(o=>{const k=o.nm+'|'+o.g+'|'+(o.note||''),g=XG.find(x=>x.k===k);g?g.n++:XG.push({k,o,n:1})});   /* 同じ品・同じ値はまとめて ×n */
 const goods=XG.length?`<div class="shelf sh2">${XG.map(({o,n})=>`<button class="sh ${S.gold<o.g?'off':''}" data-bmbuy="${o.i}" title="${(o.note||'').replace(/"/g,'')}">${BMART(o)?`<i class="shi pic" style="background-image:url(${BMART(o)})"></i>`:`<i class="shi g-${BMGL[o.k]||'bag'}">${ic(BMGL[o.k]||'bag',30)}</i>`}${n>1?`<em class="shn n">×${n}</em>`:''}<b>${o.nm}</b><small>${o.note||''}</small><span class="n">${GOLDI}${N(o.g)}${o.g0?` <s>${N(o.g0)}</s>`:''}</span></button>`).join('')}</div>`:'';
 return `<div class="bm3 bm3t"><div class="bmh" style="${pic}"><div class="bmt"><h1>암시장</h1><span class="bmst" title="">${'◆'.repeat((B.st||0)+1)}${'◇'.repeat(4-(B.st||0))}</span><span class="n">새 물건 D-${5-(S.day-1)%5}</span>${S.gateSold?`<span class="n r">다른 던전 +${Math.round((S.gateSold||0)/60*100)}%</span>`:''}</div>
   <div class="bmtabs">${[...ids,'sell'].map(tab).join('')}</div></div>
  <div class="bmw"><div class="bmb">${info}${bmc==='sell'?`<div class="mcs">${J.map(u=>gc(jimg(u),T(u).cl,u.nm,N(C.bmSellQuote(S,u))+' G',`data-bmsell2="${u.u}"`)).join('')||'<i class="none3">—</i>'}</div>`:(girls+goods)||'<i class="none3">—</i>'}</div>${panel}</div></div>`}
SCR.bm=bm3t;
/* 場所の背景：암시장 の絵は「복면 쓴 여자가 우리에 묶여 있는」絵（BM_girl）。12/23 ユーザー：BM_market（3 人が座っている市）より前の絵が良い。환락가 の絵（BG33）は使わない */PLBG.bm='BM_girl';POPBG.bm='BM_girl';
function bind3zt(on,res){
 on('[data-dsel]',b=>{const id=b.dataset.dsel;dnSel=dnSel===id?'':id;draw()});
}

/* ── 12/23 통합맵（企画_他ダンジョンと勢力_全体地図.md §6・【確】形／【案】置き方・数）
   世界 1 枚：필드（入れる所＝감옥・勝った 귀족령）・出撃先（지상・변방 던전）・店（암시장）・上納先（마왕성）を札で置き、道でつなぐ。
   形＝段々に深くなる（左上＝地上、右下＝마왕성）。변방 던전 は その門が有る 필드 の下にぶら下がる（門は 작위 ごとに 1 つ）。
   札を押す＝選ぶ → 下の帯に その場所の様子と押し物（던전 약탈 と同じ文法）。휴대폰 は縦（下へ送る＝深く）。
   台帳：core の LAND（귀족령 の 필드。足す時は 1 行）＋ DUN。絵は WART（cg/x_world/）。勝った領地は「진입」で その 필드（下の SCR.land）へ。 */
Object.assign(WART,{jail:BGI('PL_jail'),count:'cg/x_world/land_count.webp',marq:'cg/x_world/land_marq.webp',duke:'cg/x_world/land_duke.webp',map:'cg/x_world/map_base.webp'});
/* 置き方（単位＝舞台の幅の 1/100）。列 c＝深さ（0 감옥 … 5 공작령・6 마왕성）、段 r＝0 上（지상・암시장）／1 필드／2 변방 던전 */
const WMG={W:11.8,TH:6.64,H:9.3,X:c=>1.2+14.2*c,Y:(r,c)=>r===0?1.2:r===1?15.4+2.2*c:27.6+2.2*c};
let wmSel=null;
const wmPay=()=>30-S.day%30;
function wmNodes(){const L=[],T=S.title,vn=C.vaultNow(S),co=C.coalOf(S),away=(S.sortieT||0)>C.now(S),trL=30-(S.day-1)%30,
  hot=!S.B&&T<5&&(S.pending||(S.stage===0&&S.raidD<=7));
 L.push({id:'sky',c:0,r:0,nm:'지상',img:BGI('BG30'),pos:'50% 32%',sub:away?'출격 중':co.on?'연합':'약탈지',chip:co.on?'연합':'',cc:'r'});
 L.push({id:'bm',c:1,r:0,nm:'암시장',img:BGI('BM_girl'),pos:'50% 62%',sub:'새 물건 D-'+(5-(S.day-1)%5)});
 /* 12/23 夕「거기로 올라간다」：今の 작위 の領地＝본거지（座）。前の座（감옥 も）＝위임／공석。札 home＝감옥 の領地（LAND の t:0） */
 C.LAND.forEach(w=>{const n=w.t,i=n-1,o=C.landOf(S,w.id),own=o.own,nx=!own&&T===i,foe=CFG.foes[i]||[],nw=own&&n>0&&(S.landNew||0)===n;
  L.push({id:n?w.id:'home',land:w.id,c:n,r:1,nm:w.nm,img:WART[w.id],pos:n?'50% 42%':'50% 45%',cls:own?'own'+(o.seat?' seat':''):nx?'foe'+(hot?' hot':''):'far',
   badge:own?(o.seat?'본거지':o.gov?'위임':'공석'):'',bc:own?(o.seat?'own':o.gov?'gov':'emp'):'',
   sub:own?(o.seat?CFG.titles[Math.min(T,6)]:o.gov?o.gov.nm:n?CFG.titles[n]+'령':'옛 본거지'):foe[1],
   chip:nw?'NEW':own?(o.seat&&vn>0?'+'+N(vn):''):nx?(S.pending?'습격':S.stage===1?'침공':'D-'+S.raidD):CFG.titles[n],cc:nw?'nw':own?'g':nx?(S.pending||S.stage===1||S.raidD<=7?'r':''):'key'})});
 L.push({id:'throne',c:6,r:1,nm:'마왕성',img:BGI('BG42'),pos:'50% 40%',cls:T>=6?'own':'thr',sub:'상납 '+S.quota.done+' / '+C.quotaNeed(S),chip:'D-'+trL,cc:trL<=5&&S.quota.done<C.quotaNeed(S)?'r':''});
 Object.keys(C.DUN).forEach(id=>{const D=C.DUN[id],op=C.dunOpen(S,id),sh=op&&C.dunShut(S,id);
  L.push({id,c:D.t,r:2,nm:D.nm,img:WART[id]||BGI('BG38'),pos:(typeof DUNPOS!=='undefined'&&DUNPOS[id])||'50% 30%',cls:op?'dun':'far dun',gr:D.gr,st:D.st,sub:D.sp,chip:sh?'닫힘':op?'':CFG.titles[D.t],cc:sh?'r':'key'})});
 return L}
function wmInfo(n){const T=S.title,tr=Object.values(S.troops||{}).reduce((a,b)=>a+(b||0),0);
 if(n.id==='sky'){const co=C.coalOf(S),al=Math.max(0,...Object.keys(C.GUILDS).map(g=>C.alertOf(S,g))),away=(S.sortieT||0)>C.now(S);
  return{nm:'지상',tags:away?[['출격 중','wtg go']]:[],st:[['길드',Object.keys(C.GUILDS).length],['경계',al,al>=30?'r':''],['연합',co.on?co.L.length+'길드':'—',co.on?'r':'']],acts:[['지상 약탈','data-pp="sor"',1]]}}
 if(n.id==='bm'){const ids=Object.keys(C.DUN),op=ids.filter(id=>C.dunOpen(S,id)&&!C.dunShut(S,id)).length;
  return{nm:'암시장',tags:[['중립 지대','wtg']],st:[['새 물건','D-'+(5-(S.day-1)%5)],['좌판',(op+1)+' / '+(ids.length+1)]],acts:[['암시장','data-go="bm"',1]]}}
 if(n.id==='throne'){const nd=C.quotaNeed(S),left=30-(S.day-1)%30;
  return{nm:'마왕성',tags:[],st:[['상납',S.quota.done+' / '+nd,S.quota.done>=nd?'k':''],['기한','D-'+left,left<=5&&S.quota.done<nd?'r':''],['공격성',Math.round(S.aggr),S.aggr>=60?'r':'']],acts:[['상납','data-pp="trib"',1]]}}
 const w=n.land&&C.LAND.find(x=>x.id===n.land);
 if(w){const k=w.t,wi=k-1,foe=CFG.foes[wi]||[],o=C.landOf(S,w.id),D=C.DUN[w.dun],vn=C.vaultNow(S),Z=C.SEAT[k];
  if(o.own&&o.seat)return{nm:w.nm,tags:[['본거지','wtg own']],
    st:[['작위',CFG.titles[Math.min(T,6)]],['규모',Z.rs],['감옥',S.jail.length+' / '+C.jailCap(S)],['소모품',N(C.penN(S,'o'))],['병력',N(tr)],...(o.inc?[['수입','+'+N(o.inc)+' G','k']]:[]),...(vn?[['공물',N(vn)+' G','y']]:[])],
    acts:[['진입','data-go="hub"',1],...(vn>0?[['수금','data-vault="1"',0]]:[])]};
  if(o.own)return{nm:w.nm,tags:[[o.gov?'위임':'공석','wtg '+(o.gov?'gov':'emp')]],
    st:[['영주',o.gov?o.gov.nm:'—'],...(o.gov?[['충성',o.gov.loy,o.gov.loy<80?'r':'']]:[]),['수입',(o.inc?'+':'')+N(o.inc)+' G',o.inc?'k':''],['수입일','D-'+wmPay()],...(D?[['던전 게이트',D.nm]]:[])],
    acts:[['진입',`data-land="${w.id}"`,1]]};
  if(T===wi){const O=C.warOdds(S);
   return{nm:w.nm,tags:[['적','wtg foe']],st:[['영주',foe[1]],['선봉',foe[0]],[S.stage===1?'침공':'습격',S.pending?'방어전':S.stage===1?'가능':'D-'+S.raidD,S.pending||S.raidD<=7?'r':''],['승산',O.band,BANDC[O.band]||'']],acts:[['전쟁','data-go="deck"',1]]}}
  return{nm:w.nm,key:CFG.titles[k],tags:[['적','wtg foe']],st:[['영주',foe[1]],['선봉',foe[0]],['규모',Z.rs]],acts:[]}}
 const D=C.DUN[n.id];
 if(D){const op=C.dunOpen(S,n.id),d=C.dunSt(S,n.id),tags=[[D.gr,'dgr n'],[C.DUNST[D.st],'dst '+DUNSTC[D.st]]];
  if(!op)return{nm:D.nm,key:CFG.titles[D.t],tags,st:[['던전주',D.lord],['종족',D.sp],['전리품','+'+N(D.loot)+' G']],acts:[]};
  const q=C.gateQuote(S,n.id),v=dunVd(q),sh=C.dunShut(S,n.id);
  return{nm:D.nm,tags,st:[['던전주',D.lord],['종족',D.sp],['전력',N(q.pw)],['승산',v[0],v[1]==='v0'?'r':'k'],['전리품','+'+N(q.loot)+' G'],sh?['좌판','닫힘 D-'+((d.shut||0)-S.day),'r']:['거래',d.rel||0],['약탈',(d.n||0)+'회']],acts:[['던전 약탈',`data-wgate="${n.id}"`,1],['좌판',`data-wbm="${n.id}"`,0]]}}
 return{nm:n.nm,tags:[],st:[],acts:[]}}
SCR.world=()=>{const ids=Object.keys(C.DUN),open=ids.filter(id=>C.dunOpen(S,id)).length,T=S.title,L=wmNodes(),G=WMG,f=v=>(+v).toFixed(2);
 const sel=L.find(n=>n.id===wmSel)||L.find(n=>/\bseat\b/.test(n.cls||''))||L.find(n=>n.id==='home');wmSel=sel.id;
 const node=n=>`<button class="wn r${n.r} c${n.c} ${n.cls||''} ${wmSel===n.id?'sel':''}" data-wsel="${n.id}" style="--x:${f(G.X(n.c))};--y:${f(G.Y(n.r,n.c))};--c:${n.c}" aria-label="${n.nm}" aria-pressed="${wmSel===n.id}"><i class="wni" style="background-image:url(${n.img});background-position:${n.pos||'50% 40%'}"></i>${/\bfar\b/.test(n.cls||'')?`<i class="wnk">${dunKey}</i>`:''}${n.gr?`<span class="wng"><b class="dgr n">${n.gr}</b><em class="dst ${DUNSTC[n.st]}">${C.DUNST[n.st]}</em></span>`:''}${n.badge?`<em class="wnb ${n.bc||''}">${n.badge}</em>`:''}${n.chip?`<em class="wnc ${n.cc||''}">${n.chip}</em>`:''}<span class="wnp"><b>${n.nm}</b>${n.sub?`<small>${n.sub}</small>`:''}</span></button>`;
 /* 道：鎖（감옥→귀족령→마왕성）・門（필드→その 변방 던전）・地上・암시장。こちらの物＝金、次の相手＝赤（期日が近いと動く）、まだ先＝暗い */
 const P=[],seg=(x1,y1,x2,y2,c)=>P.push(`<path class="b" d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}"/><path class="l ${c}" d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}"/>`),
  hot=!S.B&&T<5&&(S.pending||(S.stage===0&&S.raidD<=7));
 for(let c=0;c<6;c++)seg(G.X(c)+G.W,G.Y(1,c)+G.TH/2,G.X(c+1),G.Y(1,c+1)+G.TH/2,c<T?'own':c===T?(hot?'foe hot':'foe'):'far');
 ids.forEach(id=>{const c=C.DUN[id].t;seg(G.X(c)+G.W/2,G.Y(1,c)+G.H,G.X(c)+G.W/2,G.Y(2,c),C.dunOpen(S,id)?(C.dunShut(S,id)?'shut':'own'):'far')});
 seg(G.X(0)+G.W/2,G.Y(0,0)+G.H,G.X(0)+G.W/2,G.Y(1,0),'own');seg(G.X(1)+1.6,G.Y(0,1)+G.H,G.X(0)+G.W-1.6,G.Y(1,0),'own');
 const I=wmInfo(sel),far=/\bfar\b/.test(sel.cls||''),
  tg=I.tags.map(([t,c])=>`<em class="${c}">${t}</em>`).join(''),
  st=I.st.map(([l,v,c])=>`<span><small>${l}</small><b class="${c||''}">${v}</b></span>`).join(''),
  ac=I.acts.map(([l,a,p])=>`<button class="btn ${p?'m':''}" ${a}>${l}</button>`).join('');
 const det=`<div class="wmD ${far?'far':''}"><i class="wmDi" style="background-image:url(${sel.img});background-position:${sel.pos||'50% 40%'}"></i>${far?`<span class="wmDk">${dunKey}<b>${I.key||''}</b></span>`:''}<div class="wmDb"><div class="wmDn"><b>${I.nm}</b>${tg}</div><div class="wmDs">${st}</div><div class="wmDa">${ac}</div></div></div>`;
 const bar=`<div class="wmA"><span class="wmAn"><b>${I.nm}</b>${tg}</span><span class="wmAs">${st}</span><span class="wmAb">${ac}</span></div>`;
 return `<div class="wm3" style="background-image:url(${WART.map})"><div class="wmh"><h1>통합맵</h1><span class="n"><small>작위</small>${CFG.titles[Math.min(T,6)]}</span><span class="n"><small>본거지</small>${C.zari(S).nm}</span><span class="n"><small>영지</small>${Math.min(5,T)} / 5</span><span class="n"><small>문</small>${open} / ${ids.length}</span></div>
  <div class="wmV"><div class="wmS"><i class="wmO" style="width:${f(Math.min(100,G.X(Math.min(T,6))+G.W+3.4))}cqw"></i><i class="wmF" style="left:${f(Math.min(96,G.X(Math.min(T+1,6))+G.W+1))}cqw"></i><svg class="wml" viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true">${P.join('')}</svg>${L.map(node).join('')}${det}</div></div>${bar}</div>`};
SUB.world='hub';PLBG.world='BG40';if(typeof BGMSCR!=='undefined')BGMSCR.world=BGMSCR.hub;

/* ═══ 12/23 영지 필드（ユーザー「남작령 이기면 이게 또 맵이 있어야해」「영지 가지게 하라는 거」）═══
   勝った 귀족령 ＝自分の領地。통합맵 から入ると、감옥 と同じ 조감도 で その領地の部屋が並ぶ。
   部屋の台帳 LFR：1 行＝1 部屋（k・名前・升 PC／휴대폰・絵）。絵は 감옥 の 조감도 と同じ絵の束（cg/x_iso）を使う。
   その土地だけの部屋（고치 창고・덫의 회랑 …）は絵が来たら行を足す（素材リクエスト 束 K）。
   どの部屋も今ある決まりへつながる：영주관＝任せる・通う／공물 창고＝수금／주둔지＝부대／던전 게이트＝던전 약탈／관문＝次の相手・次の領地 */
const LFR=[
 {k:'lord',nm:'영주관',rc:[0,0],m:[0,0],art:'room'},
 {k:'trib',nm:'공물 창고',rc:[1,-1],m:[1,-1],art:'_vault'},
 {k:'garr',nm:'주둔지',rc:[1,1],m:[1,1],art:'army'},
 {k:'dgate',nm:'던전 게이트',rc:[2,-2],m:[3,-1],art:'gate'},
 {k:'yard',nm:'',rc:[2,0],m:[2,0],art:'_cor'},
 {k:'pass',nm:'관문',rc:[2,2],m:[3,1],art:'sor'}];
let landCur=(typeof IZQ!=='undefined'&&IZQ.get('land'))||'baron';
function landIso(mob){const rank=Math.max(0,Math.min(6,S.title|0)),T=ITH[rank],UA=(typeof izArtPick==='function'&&izArtPick(rank))||{},ZB=-4.6;let svg='',minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;const hot=[],gl=[];
 const ext=p=>{minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1])};
 LFR.map(R=>({R,rc:mob?R.m:R.rc})).sort((a,b)=>a.rc[0]-b.rc[0]||a.rc[1]-b.rc[1]).forEach(({R,rc})=>{const[r,c]=rc,[x0,y0]=icell(r,c),z=0,ua=UA[R.art],o=ip(x0,y0,z);
  let g=ibox(x0,y0,ZB,IA,IA,z-ZB,T.cor,{l:imul(T.rock,.92),r:imul(T.rock,.6),t:T.cor})+iwx(x0,y0+IA,ZB,irc(0,0,IA,z-ZB,'url(#iw-strata)')+irc(0,0,IA,z-ZB,'url(#icl)'))+iwy(x0+IA,y0,ZB,irc(0,0,IA,z-ZB,'url(#iw-strata)')+irc(0,0,IA,z-ZB,'url(#icl)'))+ifl(x0,y0,z,irc(0,0,IA,IA,'url(#if-flag)'));
  if(ua){g+=`<image href="${izArtSrc(ua.f)}" x="${f1(o[0]+ua.dx)}" y="${f1(o[1]+ua.dy)}" width="${f1(ua.w)}" height="${f1(ua.h)}" preserveAspectRatio="none"/>`;(ua.l||[]).forEach(L=>gl.push([o[0]+ua.dx+L[0]*ua.w,o[1]+ua.dy+L[1]*ua.h,L[2]*ua.w,L[3]]))}
  svg+=`<g class="iu" data-u="${R.k}">${g}</g>`;
  ext([o[0],o[1]+(ua?ua.dy:-60)]);ext(ip(x0+IA,y0,z));ext(ip(x0,y0+IA,z));ext(ip(x0+IA,y0+IA,z-3.4));
  const pl=ip(x0,y0+IA,z),pr=ip(x0+IA,y0,z),pt=ip(x0,y0,z),pb=ip(x0+IA,y0+IA,z);hot.push({R,l:pl[0],r:pr[0],t:pt[1],b:pb[1]})});
 const pad=22;minX-=pad;maxX+=pad;minY-=pad+(mob?70:34);maxY+=4;const W=maxX-minX,H=maxY-minY;
 return{svg:`<svg class="lfs" viewBox="${f1(minX)} ${f1(minY)} ${f1(W)} ${f1(H)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${IDEFS(T)}${svg}</svg>`,hot,gl,minX,minY,W,H}}
/* 部屋の札：名前＋今の数（押す前に分かる）。a＝押した時の属性 */
function landRoom(o,k){const L=o.L,T=S.title,D=C.DUN[L.dun],nxL=C.LAND.find(x=>x.t===L.t+1);
 if(k==='lord')return{a:`data-pp="fief:${L.id}"`,st:o.seat?'직할':o.gov?`${o.gov.nm} <b class="n ${o.gov.loy<80?'r':''}">${o.gov.loy}</b>`:'공석',c:o.seat?'own':o.gov?'gov':'emp'};
 if(k==='trib'){const v=C.vaultNow(S);return{a:'data-pp="vault"',st:v>0?`${GOLDI}<b class="n">+${N(v)}</b>`:`D-${wmPay()}`,c:v>0?'gold':''}}
 if(k==='garr'){const tr=Object.values(S.troops||{}).reduce((a,b)=>a+(b||0),0);return{a:'data-go="army"',st:`병력 <b class="n">${N(tr)}</b>`}}
 if(k==='dgate'){if(!D||!C.dunOpen(S,L.dun))return null;const q=C.gateQuote(S,L.dun),v=dunVd(q),sh=C.dunShut(S,L.dun);return{a:`data-wgate="${L.dun}"`,st:`${D.nm} <em class="vd ${v[1]}">${v[0]}</em>`,c:sh?'':''}}
 if(k==='pass'){if(o.seat&&T<5){const foe=CFG.foes[T],hot=S.pending||S.stage===1||S.raidD<=7;return{a:'data-go="deck"',st:`${foe[1]} <b class="n ${hot?'r':''}">${S.pending?'습격':S.stage===1?'침공':'D-'+S.raidD}</b>`,c:hot?'red':''}}
  if(nxL&&T===nxL.t)return{a:'data-go="hub"',st:`${nxL.nm} <b class="n">본거지</b>`,c:'own'};
  if(nxL&&T>nxL.t)return{a:`data-land="${nxL.id}"`,st:nxL.nm};
  return{a:'data-pp="trib"',st:'마왕성'}}
 return null}
SCR.land=()=>{let o=C.landOf(S,landCur);if(!o||!o.own||o.seat){const f=C.LAND.filter(x=>S.title>x.t).pop();if(!f){cur='world';return SCR.world()}landCur=f.id;o=C.landOf(S,landCur)}
 const L=o.L,mob=MOB(),B=landIso(mob),px=v=>f1((v-B.minX)/B.W*100),py=v=>f1((v-B.minY)/B.H*100),D=C.DUN[L.dun];
 if((S.landNew||0)===L.t)S.landNew=0;
 const rooms=B.hot.map(h=>{const R=h.R,x=R.nm?landRoom(o,R.k):null;if(!x)return '';const w=h.r-h.l,hh=h.b-h.t;
  return `<button class="lfh" ${x.a} aria-label="${R.nm}" style="left:${px(h.l)}%;top:${py(h.t-hh*.7)}%;width:${f1(w/B.W*100)}%;height:${f1(hh*1.7/B.H*100)}%"><svg viewBox="0 0 100 85" preserveAspectRatio="none" aria-hidden="true"><polygon points="50,36 99,60 50,84 1,60"/></svg></button><button class="lfp ${x.c||''}" ${x.a} style="left:${px((h.l+h.r)/2)}%;top:${py(mob?h.t-hh*.3:h.b+hh*.2)}%"><b>${R.nm}</b><small>${x.st}</small></button>${mob?'':x.c==='gold'?`<button class="lfc" ${x.a} aria-label="수금" style="left:${px((h.l+h.r)/2)}%;top:${py(h.t+hh*.1)}%"><img src="cg/x_iso/ic_gold.webp" alt=""></button>`:x.c==='emp'?`<button class="lfc ex" ${x.a} aria-label="공석" style="left:${px((h.l+h.r)/2)}%;top:${py(h.t-hh*.5)}%"><b>!</b></button>`:''}`}).join('');
 const glow=B.gl.map(g=>`<i class="lfg" style="left:${px(g[0])}%;top:${py(g[1])}%;width:${f1(g[2]*2.6/B.W*100)}%;--c:${g[3]}"></i>`).join('');
 const prev=C.LAND.find(x=>x.t===L.t-1),next=C.LAND.find(x=>x.t===L.t+1&&S.title>x.t),seatL=C.LAND.find(x=>x.t===C.landSeat(S)),tnm=x=>x.t?CFG.titles[x.t]+'령':'옛 본거지';
 return `<div class="lf3 ${mob?'mob':''}"><i class="lfbg" style="background-image:url(${WART[L.id]})"></i>
  <div class="lfT"><button class="wmB in" data-go="world" aria-label="통합맵"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/></svg><span>지도</span></button>
   <span class="lfN"><small>${tnm(L)}</small><b>${L.nm}</b><em class="wtg ${o.gov?'gov':'emp'}">${o.gov?'위임':'공석'}</em></span>
   <span class="lfC"><span class="n"><small>영주</small>${o.gov?o.gov.nm:'—'}</span><span class="n ${o.inc?'k':''}"><small>수입</small>${o.inc?'+':''}${N(o.inc)} G</span><span class="n"><small>수입일</small>D-${wmPay()}</span></span>
</div>
  ${prev?`<button class="lfX l" data-land="${prev.id}">${ic('next',14)}<span><small>${tnm(prev)}</small><b>${prev.nm}</b></span></button>`:''}${next?`<button class="lfX r" data-land="${next.id}"><span><small>${tnm(next)}</small><b>${next.nm}</b></span>${ic('next',14)}</button>`:`<button class="lfX r" data-go="hub"><span><small>본거지</small><b>${seatL.nm}</b></span>${ic('next',14)}</button>`}
  <div class="lfV2"><div class="lfw" style="--ar:${f1(B.W/B.H*1000)/1000}">${B.svg}${glow}${rooms}</div></div></div>`};
SUB.land='hub';PLBG.land='BG40';if(typeof BGMSCR!=='undefined')BGMSCR.land=BGMSCR.hub;

/* 영주관：その領地を誰が治めるか。직할＝간수장 本人／前の領地＝忠誠 80 以上の女魔族に 위임。名前を押す＝その女魔族の窓（밤・하사）＝通う */
V3P.fief=()=>{const o=C.landOf(S,dp.s)||C.landOf(S,landCur),L=o.L,D=(S.demons||[]).slice().sort((a,b)=>(C.fiefId(b)===L.id)-(C.fiefId(a)===L.id)||b.loy-a.loy),pv=C.SEAT[L.t].gov,lname=d=>{const x=C.LAND.find(l=>l.id===C.fiefId(d));return x?x.nm:''};
 const row=d=>{const here=C.fiefId(d)===L.id,oth=d.fief&&!here;return `<div class="alr fr ${here?'on':''}"><button class="alN" data-pp="dm::${d.id}"><em class="wtg ${d.noble?'own':''}">${d.noble?'귀족':'선봉'}</em><b>${d.nm}</b>${ic('next',12)}</button><span class="alg ly ${d.loy>=80?'ok':''}" title="충성"><i style="width:${Math.max(0,Math.min(100,d.loy))}%"></i><u></u></span><span class="n alo ${d.loy<80?'r':''}">${d.loy}</span><span class="ala">${oth?`<em class="wtg gov">${lname(d)}</em>`:''}${o.seat&&!d.fief?'':`<button class="btn ${d.fief||d.loy<80?'':'m'}" data-fiefset="${d.id}:${L.id}">${d.fief?'회수':d.loy<80?`위임<small class="n ky">충성 80</small>`:`위임<small class="n">+${N(pv)} G</small>`}</button>`}</span></div>`};
 return box3(`<div class="sorR dnR">${xbtn('data-pp=""')}<div class="wkh"><h1>영주관</h1><span class="n"><small>${L.t?CFG.titles[L.t]+'령':'옛 본거지'}</small>${L.nm}</span><em class="wtg ${o.seat?'own':o.gov?'gov':'emp'}">${o.seat?'직할':o.gov?'위임':'공석'}</em><span class="n ${o.inc?'k':''}"><small>수입</small>${o.inc?'+':''}${N(o.inc)} G</span></div>
  <div class="lfL"><i class="lfLi" style="background-image:url(${WART[L.id]})"></i><span><small>영주</small><b>${o.seat?'간수장':o.gov?o.gov.nm:'—'}</b></span>${o.gov?`<span><small>충성</small><b class="n ${o.gov.loy<80?'r':''}">${o.gov.loy}</b></span>`:''}<span><small>수입일</small><b class="n">D-${wmPay()}</b></span></div>
  <div class="alL">${D.length?D.map(row).join(''):'<div class="alE"><i></i><i></i></div>'}</div></div>`,'sor3 dn3 fief3')};
POPBG.fief='BG42';
/* 공물 창고：領地の上がりが日割りで積もる。수금＝今たまっている分を受け取る（取らなくても 수입일 に残りが入る） */
V3P.vault=()=>{const M=C.landMonth(S),v=C.vaultNow(S),KN={seat:'본거지',gov:'위임',trib:'조공'},KC={seat:'own',gov:'gov',trib:'t'};
 return box3(`<div class="sorR dnR">${xbtn('data-pp=""')}<div class="wkh"><h1>공물 창고</h1><span class="n"><small>수입일</small>D-${wmPay()}</span><span class="n k"><small>한 달</small>+${N(M.sum)} G</span></div>
  <div class="vtB"><i class="vtI" style="background-image:url(cg/x_iso/u1_vault.webp)"></i><span class="vtN"><small>공물</small><b class="n">${GOLDI}${N(v)}<small class="n">/ ${N(M.sum)}</small></b><i class="vtG"><i style="width:${Math.round((S.day%30)/30*100)}%"></i></i></span><button class="btn m vtGo" data-vault="1">수금</button></div>
  <div class="alL">${M.rows.map(r=>`<div class="alr vr"><b>${r.nm}</b><span class="vrW">${r.k==='trib'?`<em class="dst t">조공</em>`:`<em class="wtg ${KC[r.k]}">${KN[r.k]}</em>`}${r.who?`<small>${r.who}</small>`:''}</span><span class="n vrG">+${N(r.g)} G</span></div>`).join('')||'<div class="alE"><i></i><i></i></div>'}</div></div>`,'sor3 dn3 vault3')};
POPBG.vault='BG42';
/* 領地を手に入れた時：1 度だけ専用の場面（작위 が上がった次の描き直し）。絵が奥からゆっくり寄り、題・得た物 3 つ・「진입」。
   閉じても その領地に立っている。통합맵 の札と「지도」に NEW、初めて入ると消える。戦闘の結果の流れは触らない（작위 の変化を見るだけ） */
V3P.landnew=()=>{const L=C.LAND.find(x=>x.id===dp.s)||C.LAND[0],D=C.DUN[L.dun],nx=C.LAND.find(x=>x.t===L.t+1),inc=C.DOMG*Math.max(1,S.title);
 const gain=[[`<img class="gi" src="cg/x_iso/ic_gold.webp" alt="">`,'수입',`+${N(inc)} G`,'달마다'],...(D?[[ic('war',20),'던전 게이트',D.nm,`${D.gr} · ${C.DUNST[D.st]}`]]:[]),[ic('next',20),'관문',nx?nx.nm:'마왕성',nx?CFG.titles[nx.t]+'령':'']];
 return `<div class="mdl m3 lnwM"><div class="lnw"><i class="lnwI" style="background-image:url(${WART[L.id]})"></i><i class="lnwV"></i>
  <div class="lnwT"><small>영지 획득</small><em>${CFG.titles[L.t]}령</em><h1>${L.nm}</h1><i class="lnwL"></i></div>
  <div class="lnwG">${gain.map(([icn,l,v,x],k)=>`<span style="--d:${.55+k*.14}s"><i>${icn}</i><small>${l}</small><b>${v}</b>${x?`<em>${x}</em>`:''}</span>`).join('')}</div>
  <div class="lnwA"><button class="btn m" data-land="${L.id}">진입</button></div></div></div>`};
let landT=null;
/* 試し：?dm=90（その 작위 までに捕まえたはずの女魔族を 忠誠 90 で置く）／?tup=1（2.4 秒後に 작위 を 1 つ上げる＝領地を手に入れる所を見る） */
function landTest(){const v=IZQ.get('dm');if(v&&!(S.demons||[]).length){S.demons=[];for(let t=1;t<=Math.min(S.title,5);t++){S.demons.push({id:'d'+(t-1)+'a',nm:CFG.foes[t-1][0],loy:Math.max(0,+v-30),seat:null},{id:'d'+(t-1)+'b',nm:CFG.foes[t-1][1],loy:+v,seat:null,noble:1})}}
 if(IZQ.get('tup'))setTimeout(()=>{S.title=Math.min(6,S.title+1);draw()},2400)}
const draw0zu=draw;draw=function(){try{if(landT==null){landT=S.title;landTest()}else if(S.title<landT){landT=S.title /* 새 게임・되돌리기：작위 が下がったら数え直す */}else if(S.title>landT&&!cut&&!dp&&!S.B&&cur!=='title'){const L=C.LAND.find(x=>x.t===Math.min(S.title,5));landT=S.title;if(L&&S.title<=5){S.landNew=L.t;landCur=(C.LAND.find(x=>x.t===L.t-1)||L).id;wmSel=L.id;cur='hub';dp={t:'landnew',s:L.id,a:''};const X=typeof SND==='function'&&SND();if(X&&X.has&&X.has('unlock'))try{X.play('unlock',{vol:.9})}catch(e){}}}}catch(e){console.error('land',e)}draw0zu()};
/* 던전 画面（조감도）の隅に「지도」：引くと 통합맵（街の画面 ↔ 世界地図 の切り替えと同じ置き方） */
const WMBTN=()=>`<button class="wmB ${S.landNew?'nw':''}" data-go="world" aria-label="통합맵"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/></svg><span>지도</span>${S.landNew?'<em>NEW</em>':''}</button>`;
if(typeof hubIso==='function'){const hubIso0=hubIso;hubIso=function(X){const h=hubIso0(X);return h&&h.indexOf('<button class="izrz"')>=0?h.replace('<button class="izrz"',WMBTN()+'<button class="izrz"'):h}}
function bind3zu(on,res){
 on('[data-wsel]',b=>{wmSel=b.dataset.wsel;draw()});
 on('[data-wgate]',b=>{dnSel=b.dataset.wgate;dp={t:'gate',a:null,s:''};draw()});
 on('[data-wbm]',b=>{bmc=b.dataset.wbm;cur='bm';dp=null;draw()});
 on('[data-land]',b=>{landCur=b.dataset.land;wmSel=landCur==='jail'?'home':landCur;cur='land';dp=null;draw()});
 on('[data-vault]',()=>{const r=C.vaultTake(S);if(r.ok){toast=`수금 +${N(r.g)} G`;const X=typeof SND==='function'&&SND();if(X)try{X.play('coin')}catch(e){}}res(r)});
 on('[data-fiefset]',b=>{const[id,t]=b.dataset.fiefset.split(':'),r=C.fiefSet(S,id,t||'');if(r.ok)toast=`${r.nm} — ${r.off?'회수':'위임'}`;res(r)});
}

/* ═══ 12/23 夜 연출＋規模の画面（ユーザー「게임에 좀 애니메이션등등도 넣어서 좀 게임같은 연출도 넣고」「기존 간수가 초라하고 점점 거대해 지고」）【案】
   参考にした型（分析だけ。絵・音・配置は借りない）：
    ・資源が入る時＝粒が押した所から上の残高へ飛び、残高が弾む（経営・収集ものの共通の型）
    ・押した所に波紋／大きな区切り（日が替わる・位が上がる・軍を呼ぶ）は幕や帯で一拍止めて見せる
    ・結果は 1 枚ずつ遅れて出し、数字は前の値から数え上げる／地図は「物が流れている」事を動く点で見せる
   土台：#fxl（body 直下の重ね層。draw の描き直しに触られない）。動きは CSS と Web Animations だけ。
   메뉴「연출」＝끔 で粒・帯・幕を出さない（prefers-reduced-motion・?nofx=1 も同じ）。
   ① 道具（粒・浮き数字・波紋・帯・閃き・数え上げ）② 見張り（金・日・兵）③ 입성 の場面 ④ 소환・연구소（群れ）の窓 ⑤ 지도 の動き */
const FXK='majo_fx_off';
let fxOff=(()=>{try{return localStorage.getItem(FXK)==='1'}catch(e){return false}})(),fxSkipT=0;
const fxOn=()=>!fxOff&&!(typeof IZQ!=='undefined'&&IZQ.get('nofx'))&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
let fxPt={x:innerWidth/2,y:innerHeight/2,t:-1e9};
function fxL(){let l=document.getElementById('fxl');if(!l){l=document.createElement('div');l.id='fxl';l.setAttribute('aria-hidden','true');document.body.appendChild(l)}return l}
function fxEl(cls,html,ms){const e=document.createElement('div');e.className=cls;if(html)e.innerHTML=html;fxL().appendChild(e);if(ms)setTimeout(()=>e.remove(),ms);return e}
/* 波紋：押せる物を押した所に 1 つ */
document.addEventListener('pointerdown',e=>{fxPt={x:e.clientX,y:e.clientY,t:performance.now()};if(!fxOn())return;const b=e.target&&e.target.closest&&e.target.closest('button,.btn,[data-pp],[data-go]');if(!b||b.disabled)return;const r=fxEl('fxr','',520);r.style.left=e.clientX+'px';r.style.top=e.clientY+'px'},true);
/* 浮き数字 */
function fxFloat(txt,x,y,cls){if(!fxOn())return;const e=fxEl('fxf n '+(cls||''),txt,1500);e.style.left=Math.max(40,Math.min(innerWidth-40,x))+'px';e.style.top=Math.max(30,y)+'px'}
/* 金の粒：(x,y) から上の残高へ。着いたら残高が弾む */
function fxHud(){const t=document.querySelector('#top .t3.gold');if(!t)return;t.classList.remove('fxhit');void t.offsetWidth;t.classList.add('fxhit')}
function fxCoins(n,x,y){const t=document.querySelector('#top .t3.gold');if(!t||!fxOn()||!document.body.animate)return;const r=t.getBoundingClientRect(),tx=r.left+Math.min(16,r.width/2),ty=r.top+r.height/2;n=Math.max(4,Math.min(18,n|0));
 for(let i=0;i<n;i++){const e=fxEl('fxc','<img src="cg/x_iso/ic_gold.webp" alt="">'),a=Math.random()*Math.PI*2,d=24+Math.random()*52,mx=Math.cos(a)*d,my=Math.sin(a)*d*.7-20,dl=i*36,du=540+Math.random()*260;
  e.style.left=x+'px';e.style.top=y+'px';
  const an=e.animate([{transform:'translate(-50%,-50%) scale(.2)',opacity:0},{transform:`translate(calc(-50% + ${mx.toFixed(0)}px),calc(-50% + ${my.toFixed(0)}px)) scale(1)`,opacity:1,offset:.3},{transform:`translate(calc(-50% + ${(tx-x).toFixed(0)}px),calc(-50% + ${(ty-y).toFixed(0)}px)) scale(.5)`,opacity:.95}],{duration:du,delay:dl,easing:'cubic-bezier(.45,0,.3,1)',fill:'both'});
  an.onfinish=()=>{e.remove();if(i===0||i===n-1||i===(n>>1))fxHud()}}}
/* 帯：区切りを一拍止めて見せる。o＝{tag,t,sub,cls,ms} */
function fxBanner(o){if(!fxOn())return null;document.querySelectorAll('#fxl .fxb').forEach(x=>x.remove());return fxEl('fxb '+(o.cls||''),`<i class="fxbs"></i><div class="fxbi">${o.tag?`<small>${o.tag}</small>`:''}<b>${o.t}</b>${o.sub?`<em>${o.sub}</em>`:''}</div>`,o.ms||2000)}
function fxFlash(c){if(!fxOn())return;fxEl('fxfl '+(c||''),'',620)}
function fxShake(sel){if(!fxOn())return;const m=document.querySelector(sel);if(!m)return;m.classList.remove('fxsk');void m.offsetWidth;m.classList.add('fxsk');setTimeout(()=>m.classList.remove('fxsk'),460)}
/* 数え上げ：<b data-cu="前:後" data-keep="…" data-cud="遅れ(秒)" data-cup="頭" data-cus="尻">。data-keep を付けると描き直しが中身に触らない */
function fxCount(){document.querySelectorAll('[data-cu]').forEach(el=>{if(el._cu===el.dataset.cu)return;el._cu=el.dataset.cu;const[a,b]=el.dataset.cu.split(':').map(Number),pre=el.dataset.cup||'',suf=el.dataset.cus||'';if(!fxOn()||a===b){el.textContent=pre+N(b)+suf;return}
  el.textContent=pre+N(a)+suf;const born=performance.now(),t0=born+(+el.dataset.cud||0)*1000,du=Math.min(1200,460+Math.sqrt(Math.abs(b-a))*16);
  const st=t=>{if(!el.isConnected)return;const k=fxSkipT>born?1:Math.max(0,Math.min(1,(t-t0)/du)),e=1-Math.pow(1-k,3);el.textContent=pre+N(Math.round(a+(b-a)*e))+suf;if(k<1)requestAnimationFrame(st);else el.classList.add('cud')};requestAnimationFrame(st)})}
/* ② 見張り：描き直しのたびに前と比べる（金＝粒と浮き数字／日＝帯／兵＝浮き数字） */
let fxG=null,fxD=null,fxTr=null;
const fxTroops=()=>Object.values((S&&S.troops)||{}).reduce((a,b)=>a+(b||0),0);
function fxWatch(){if(!S||cur==='title'){fxG=null;fxD=null;fxTr=null;return}
 const g=S.gold,d=S.day,tr=fxTroops(),fresh=performance.now()-fxPt.t<1600,x=fresh?fxPt.x:innerWidth/2,y=fresh?fxPt.y:innerHeight*.42;
 if(fxG!=null&&d===fxD&&g!==fxG&&!S.B){const dv=g-fxG,hud=document.querySelector('#top .t3.gold');
  if(dv>0){fxCoins(Math.round(3+Math.log10(dv+1)*3.2),x,y);fxFloat('+'+N(dv)+' G',x,y-18,'g')}
  else if(hud){const r=hud.getBoundingClientRect();fxFloat('−'+N(-dv)+' G',r.left+r.width/2,r.bottom+16,'r dn')}}
 if(fxTr!=null&&d===fxD&&tr>fxTr&&!S.B&&!(typeof raid!=='undefined'&&raid))fxFloat('병력 +'+N(tr-fxTr),x,y+(g!==fxG?18:-18),'t');
 if(fxD!=null&&d>fxD&&!S.B&&!S.over)fxBanner({cls:'day',tag:CFG.titles[Math.min(S.title,6)]+' · '+C.zari(S).nm,t:md(d),ms:1900});
 fxG=g;fxD=d;fxTr=tr}

/* ③ 입성：작위 が上がって新しい座へ移る場面（前の「영지 획득」を置き換え）。
   前の座の絵が退く → 梯子の段が 1 つ進む → 新しい座の絵が寄る・光 → 題 → 大きくなった物が 1 枚ずつ（前→今 を数え上げ）→「입성」。
   どこを押しても先へ飛ばせる。台帳＝core の SEAT（1 行＝1 座） */
const ENSROW=[['약탈','rs',z=>Math.round(C.sortieBase(S)*z.rc),'','','병력'],['우리','',z=>z.k,'×','',''],['감옥','',z=>z.jail,'','',''],['연구소','',z=>C.LABROOM*z.k,'','',''],['수입','',z=>z.inc,'+',' G','달마다','g'],['상납','',z=>z.q,'','','달마다','w']];
V3P.landnew=()=>{const L=C.LAND.find(x=>x.id===dp.s)||C.LAND[1],k=L.t,Z=C.SEAT[k],Z0=C.SEAT[Math.max(0,k-1)],P0=C.LAND.find(x=>x.t===k-1)||C.LAND[0],D=C.DUN[L.dun],T0=2.55,
  cu=(a,b,d,pre,suf)=>`<b class="n" data-cu="${a}:${b}" data-keep="cu${k}-${a}-${b}" data-cud="${d}"${pre?` data-cup="${pre}"`:''}${suf?` data-cus="${suf}"`:''}>${pre||''}${N(b)}${suf||''}</b>`;
 return `<div class="mdl m3 lnwM ensM"><div class="ens" data-ens="1">
  <i class="ensO" style="background-image:url(${WART[P0.id]})"></i><i class="ensI" style="background-image:url(${WART[L.id]})"></i><i class="ensR"></i><i class="ensV"></i><i class="ensF"></i>
  <div class="ensL">${C.SEAT.map(z=>`<i class="${z.t<k?'dn':z.t===k?'now':''}"><small>${CFG.titles[z.t]}</small><b>${z.nm}</b></i>`).join('<u></u>')}</div>
  <div class="ensT"><small>입성</small><em>${CFG.titles[k]}</em><h1>${L.nm}</h1><i class="ensLn"></i><span class="ensC"><em class="wtg emp">${P0.nm} 공석</em>${D?`<em class="wtg">${D.nm}</em>`:''}</span></div>
  <div class="ensG">${ENSROW.map(([l,nk,f,pre,suf,sub,c],i)=>{const a=f(Z0),b=f(Z);return `<span class="${c||''}" style="--d:${(T0+i*.13).toFixed(2)}s"><small>${l}${sub?`<i>${sub}</i>`:''}</small>${nk?`<strong>${Z[nk]}</strong>`:''}<span class="ensN">${a?`<s class="n">${pre}${N(a)}${suf}</s><u></u>`:''}${cu(a,b,(T0+.2+i*.13).toFixed(2),pre,suf)}</span></span>`}).join('')}</div>
  <div class="ensA"><button class="btn m" data-ensgo="1">입성</button></div></div></div>`};

/* ④ 소환（金を使わず、囲いの群れを生贄に兵を呼ぶ）・연구소（群れごと放り込む）。入口＝가축 우리 の「병력」の札 2 枚。
   数と等級は 우리 の窓と同じもの（bqty・btier）を使う＝覚える物を増やさない */
let smk='gob',smFx=null,lhk='dog',lhFx=0;
const QTY=()=>`<span class="bq">${[1,10,50,100].map(v=>`<button class="${bqty===v?'on':''}" data-bqty="${v}">${v}</button>`).join('')}<button class="${bqty>=1e8?'on':''}" data-bqty="all">전부</button></span>`;
function herdTier(){const B=C.bulkOf(S);if(!C.BULKKG[btier]||!B[btier])btier=C.BULKT.find(x=>B[x]>0)||'o';return btier}
const herdTabs=t=>{const B=C.bulkOf(S),L=C.BULKT.filter(x=>B[x]>0||x===t);return L.length>1?`<div class="tabs3 t3b">${L.map(x=>`<button class="${t===x?'on':''}" data-btier="${x}">${YN[x]} <span class="n">${N(B[x]||0)}</span></button>`).join('')}</div>`:''};
V3P.summon=()=>{const B=C.bulkOf(S),t=herdTier(),KS=C.summonKinds();if(!KS.includes(smk))smk=KS[0];
 const n=Math.min(bqty,B[t]||0),q=C.summonQuote(S,t,smk,n),K=C.TROOP[smk],fx=smFx&&Date.now()-smFx.at<2700?smFx:null;
 const kinds=KS.map(k=>{const T1=C.TROOP[k],g=C.summonQuote(S,t,k,n).got;return `<button class="smk ${smk===k?'on':''}" data-smk="${k}"><img src="cg/x_troop/${k}.webp" alt="" loading="lazy"><em class="n ${g?'k':''}">+${N(g)}</em><b>${T1.nm}</b><span class="n">${ic('war',12)}${T1.p}</span><span class="n">마력 ${T1.g}</span></button>`}).join('');
 const dots=Array.from({length:Math.min(30,Math.max(8,fx?fx.n:n))},(_,i)=>`<i style="--a:${(i*137.5%360).toFixed(0)}deg;--d:${(i*.04).toFixed(2)}s;--r:${40+i*17%13}"></i>`).join('');
 return box3(`<div class="f3L smL"><img src="${BGI('BG42')}" alt=""><div class="smC ${fx?'cast':''}" data-k="sm${fx?fx.at:0}"><i class="smR r1"></i><i class="smR r2"></i><i class="smR r3"></i><i class="smG"></i><span class="smD">${dots}</span><img class="smU" src="cg/x_troop/${fx?fx.k:smk}.webp" alt="">${fx?`<span class="smP"><small>${fx.nm}</small><b class="n" data-cu="0:${fx.got}" data-keep="sm${fx.at}" data-cud="1.2" data-cup="+">+${N(fx.got)}</b></span>`:''}</div></div>
  <div class="f3R">${xbtn('data-pp=""')}
   <div class="f3h"><i class="gr ${CFG.tier[t].cl}"></i><h1>소환</h1><small>${YN[t]}</small><b class="n f3v">×${N(B[t]||0)}</b></div>
   <div class="smS"><span><small>제물</small><b class="n r">${N(q.n)}</b></span><i></i><span><small>마력</small><b class="n">${N(q.mana)}</b></span><i></i><span class="res"><small>${K.nm}</small><b class="n k">+${N(q.got)}</b></span>${S.smana?`<em class="n">남은 마력 ${N(S.smana)}</em>`:''}</div>
   <div class="tabs3 t3b yv3"><button data-pp="bulk">운용</button>${herdNavX('summon')}</div>
   ${herdTabs(t)}<h4 class="h4">제물${QTY()}</h4>
   <div class="smks">${kinds}</div>
   <div class="row3"><i class="sp"></i><button class="btn m smGo" data-summon="1">소환<small class="n">+${N(q.got)}</small></button></div></div>`,'env3 bulk3 sm3')};
POPBG.summon='BG42';
V3P.labh=()=>{const B=C.bulkOf(S),t=herdTier(),KS=Object.keys(C.LABKIND);if(!KS.includes(lhk))lhk=KS[0];
 const n=Math.min(bqty,B[t]||0),q=C.labHerdQuote(S,t,lhk,n),L=C.labHerdOf(S),used=C.labHerdN(S),room=C.labRoom(S),on=C.labHerdOn(S),key=on?'':(S.pact?'관계 40':'밀약');
 const kinds=KS.map(k=>{const T1=C.TROOP[k];return `<button class="smk ${lhk===k?'on':''}" data-lhk="${k}"><img src="cg/x_troop/${k}.webp" alt="" loading="lazy"><em class="n ${q.once?'k':''}">+${N(q.once)}</em><b>${C.LABKIND[k].nm}</b><span class="n">${ic('war',12)}${T1.p}</span><span class="n">보유 ${N(S.troops[k]||0)}</span></button>`}).join('');
 const pods=L.map((b,i)=>`<div class="lhp ${lhFx&&i===L.length-1&&Date.now()-lhFx<1600?'new':''}"><i class="gr ${CFG.tier[b.t].cl}"></i><b>${YN[b.t]}</b><span class="n">×${N(b.n)}</span><em class="dst t">${C.LABKIND[b.kind].nm}</em><span class="n k">+${N(b.n*b.per)}</span><span class="lhB"><i style="width:${Math.round((1-Math.max(0,b.next-S.day)/C.LABCYC)*100)}%"></i></span><span class="n">D-${Math.max(0,b.next-S.day)}</span><span class="n">${b.i} / ${b.max}</span></div>`).join('');
 return box3(`<div class="f3L smL"><img src="${BGI('MASS_pen')}" alt=""><div class="lhT"><i style="height:${Math.min(100,Math.round(used/Math.max(1,room)*100))}%"></i><b class="n">${N(used)}<small>/ ${N(room)}</small></b></div></div>
  <div class="f3R">${xbtn('data-pp=""')}
   <div class="f3h"><i class="gr ${CFG.tier[t].cl}"></i><h1>연구소</h1><small>${YN[t]}</small><b class="n f3v">×${N(B[t]||0)}</b>${key?`<span class="lhK">${dunKey}<b>${key}</b><i>·</i><b>남작</b></span>`:''}</div>
   <div class="smS"><span><small>투입</small><b class="n r">${N(q.n)}</b></span><i></i><span><small>${C.LABCYC}일마다</small><b class="n k">+${N(q.once)}</b></span><i></i><span><small>횟수</small><b class="n">${q.max}</b></span><i></i><span class="res"><small>품질</small><b class="n">×${q.q}</b></span></div>
   <div class="tabs3 t3b yv3"><button data-pp="bulk">운용</button>${herdNavX('labh')}</div>
   ${herdTabs(t)}<h4 class="h4">투입${QTY()}</h4>
   <div class="smks two">${kinds}</div>
   <h4 class="h4">배양조<span class="n lhU">${N(used)} / ${N(room)}</span></h4><div class="lhL">${pods||'<div class="alE"><i></i><i></i></div>'}</div>
   <div class="row3"><button class="btn" data-pp="lab">분만대</button><i class="sp"></i><button class="btn m smGo" data-labh="1">투입<small class="n">${N(q.n)}</small></button></div></div>`,'env3 bulk3 sm3 lh3')};
POPBG.labh='BG42';
/* 가축 우리・소환・연구소 は 1 つの窓の札（운용／명단／소환／연구소）。ui_v3_g.js の V3P.bulk もこの帯を呼ぶ */
function herdNavX(on){const used=C.labHerdN(S);return `<button class="${on==='summon'?'on':''}" data-pp="summon">소환</button><button class="${on==='labh'?'on':''}" data-pp="labh">연구소${used?` <span class="n">${N(used)}</span>`:''}</button>`}
/* 본거지 の 조감도 に 座の名札（押すと 지도）：작위・座の名・약탈 の規模 */
if(typeof hubIso==='function'){const hubIso1=hubIso;hubIso=function(X){const h=hubIso1(X),Z=C.zari(S);return h&&h.indexOf('<button class="izrz"')>=0?h.replace('<button class="izrz"',`<button class="izSeat" data-go="world" aria-label="통합맵"><small>${CFG.titles[Math.min(S.title,6)]}</small><b>${Z.nm}</b><em>${Z.rs}</em></button><button class="izrz"`):h}}

/* ⑤ 지도 の動き：こちらの道を上がり（金の点）が本拠へ流れる・本拠の札に旗。入る時は その札へ寄ってから替わる */
function wmFlow(){const T=S.title,G=WMG,f=v=>(+v).toFixed(2),P=[];if(!fxOn())return '';
 for(let c=0;c<Math.min(T,5);c++){const o=C.landOf(S,C.LAND[c].id);if(!o||!o.inc)continue;let d=`M${f(G.X(c)+G.W)} ${f(G.Y(1,c)+G.TH/2)}`;for(let x=c+1;x<=Math.min(T,5);x++)d+=`L${f(G.X(x))} ${f(G.Y(1,x)+G.TH/2)}`+(x<Math.min(T,5)?`L${f(G.X(x)+G.W)} ${f(G.Y(1,x)+G.TH/2)}`:'');
  for(let i=0;i<3;i++)P.push(`<circle class="wfl" r=".42"><animateMotion dur="${(3.6+(Math.min(T,5)-c)*1.5).toFixed(1)}s" begin="-${(i*1.7+c*.6).toFixed(1)}s" repeatCount="indefinite" path="${d}"/></circle>`)}
 Object.keys(C.DUN).forEach(id=>{const D=C.DUN[id];if(D.st!=='trib'||T<D.sv||!C.dunOpen(S,id))return;const c=D.t,d=`M${f(G.X(c)+G.W/2)} ${f(G.Y(2,c))}L${f(G.X(c)+G.W/2)} ${f(G.Y(1,c)+G.H)}`;
  for(let i=0;i<2;i++)P.push(`<circle class="wfl t" r=".42"><animateMotion dur="2.6s" begin="-${(i*1.3).toFixed(1)}s" repeatCount="indefinite" path="${d}"/></circle>`)});
 return P.join('')}
if(typeof SCR.world==='function'){const world0=SCR.world;SCR.world=()=>{let h=world0();const fl=wmFlow();if(fl)h=h.replace('</svg>',fl+'</svg>');return h}}
function wmZoom(b,go){const st=document.querySelector('.wm3 .wmS'),nd=document.querySelector('.wm3 .wn.sel');if(!fxOn()||!st||!nd){go();return}
 const a=st.getBoundingClientRect(),r=nd.getBoundingClientRect();st.style.transformOrigin=`${((r.left+r.width/2-a.left)/a.width*100).toFixed(1)}% ${((r.top+r.height/2-a.top)/a.height*100).toFixed(1)}%`;st.classList.add('zin');const w=document.querySelector('.wm3');if(w)w.classList.add('zin');setTimeout(go,380)}

/* 메뉴 に「연출」の 켬／끔 */
if(typeof V3P.menu==='function'){const menu0=V3P.menu;V3P.menu=()=>menu0().replace('<button class="mo3" data-pp="credit">',`<button class="mo3 ${fxOff?'':'on'}" data-mfx="1"><span>연출</span><b>${fxOff?'끔':'켬'}</b></button><button class="mo3" data-pp="credit">`)}
const draw0zv=draw;draw=function(){draw0zv();try{fxWatch();fxCount()}catch(e){console.error('fx',e)}};
function bind3zv(on,res){
 on('[data-mfx]',()=>{fxOff=!fxOff;try{localStorage.setItem(FXK,fxOff?'1':'0')}catch(e){}draw()});
 on('[data-ens]',(b,e)=>{if(e&&e.target&&e.target.closest('button'))return;fxSkipT=performance.now();b.classList.add('fin')});
 on('[data-ensgo]',()=>{dp=null;cur='hub';draw()});
 on('[data-smk]',b=>{smk=b.dataset.smk;draw()});
 on('[data-lhk]',b=>{lhk=b.dataset.lhk;draw()});
 on('[data-summon]',()=>{const t=herdTier(),r=C.summon(S,t,smk,bqty);if(r.ok){smFx={k:r.k,nm:r.nm,got:r.got,n:r.n,at:Date.now()};clearTimeout(bind3zv._t);bind3zv._t=setTimeout(()=>{smFx=null;draw()},2750);const X=typeof SND==='function'&&SND();if(X)try{X.seq&&X.seq(['moon',['thud',.9],['rare',1.25]])}catch(e){}
   setTimeout(()=>{fxFlash('v');fxShake('.sm3 .smC')},1050);fxBanner({cls:'sum',tag:'소환',t:r.nm,sub:'+'+N(r.got),ms:2300})}res(r)});
 on('[data-labh]',()=>{const t=herdTier(),r=C.labHerdPut(S,t,lhk,bqty);if(r.ok){lhFx=Date.now();toast=`${YN[r.t]} ${N(r.n)}마리 — 연구소`;const X=typeof SND==='function'&&SND();if(X)try{X.seq&&X.seq(['bottle',['bubble',.35]])}catch(e){}}res(r)});
 on('[data-rscale]',b=>{C.sortieScale(S,b.dataset.rscale===''?null:+b.dataset.rscale);save();draw()});
 /* 지도 から入る時：札へ寄ってから替える */
 document.querySelectorAll('.wm3 .wmD [data-land],.wm3 .wmA [data-land],.wm3 .wmD [data-go="hub"],.wm3 .wmA [data-go="hub"]').forEach(b=>{const f=b.onclick;if(!f)return;b.onclick=e=>wmZoom(b,()=>f(e))});
}

/* ── 12/23 夜 통합맵＝本物の地図（企画_封建の世界と本編.md §3・§4）【確：方向（本物の地図・길목・여러 성・남작성의 간수 から・위로 갈수록 훨씬 크게）／案：置き方・数】
   地図の地＝cg/x_world/mapL0〜L5.webp（位ごとに 1 段。작위 が上がると 1 段引く）。上に重ねる物（領の色・霧・道・城・길목・押し物）は全部 data/world_map.js から描く
   ＝絵を差し替えても ずれない。地は 12/24 から 開発の清書（素材リクエスト 束 L。tools/build_world_art.py が _iso_paint/world から入れる）。下絵（tools/gen_world_map.py）は 形を決める元。
   공략 に勝った時の場面も 束 L-2（cg/x_world/camp_gate・camp_keep）。
   舞台＝今の 작위 の主君の領：主君の本城（작위전）・同輩の城と 길목（공략＝core の camp*）・こちらの城（진입）・지상／암시장／던전／마왕성。
   段の札（성・자작령…마왕령）で上も下も見られる。押せない物は作らない（上の段は見るだけ＝鍵の札に 작위 の名／遠い的は 手前の邪魔から 진격）。
   昔の札の画面（ui_v3_zu.js の SCR.world）は ここで置き換える。場所ごとの中身（wmInfo）と押し物（data-wgate・data-wbm・data-land・data-vault）は そのまま使う。 */
const WMX=(typeof WMAP!=='undefined'&&WMAP)||null;if(WMX)C.campSet(WMX);
let wmLv=null,wmLead='me',wmPullT=null,wmScr='',wm4Zoom=0,wmPx=[0,0];
/* 12/24 品評の直し：地図の今の大きさ（px）＝印が重なるかどうかを px で決める元。描いた後に測る（wm4After）。測る前は見積もり（휴대폰＝頭・行き先の列・帯・下の札を引いた残り） */
const wmMob=()=>typeof MOB==='function'&&MOB();
const wmSize=()=>{if(wmPx[0]>50)return wmPx;if(wmMob()){const h=Math.max(240,innerHeight-490)*(wm4Zoom?1.7:1);return[h*16/9,h]}const w=Math.max(600,Math.min(innerWidth-450,(innerHeight-210)*16/9));return[w,w*9/16]};
/* 端の札（地図の外の行き先）を 互いにも 手前の印にも 重ならない所へ送る。P＝[{v}]（縁に沿った位置 %）、ob＝避ける区間 [[a,b]] */
function wmSpread(P,ob,gap,lo,hi){P.sort((a,b)=>a.v-b.v);const bad=(v,p)=>ob.some(o=>v>o[0]&&v<o[1])||P.some(q=>q!==p&&q.ok&&Math.abs(q.v-v)<gap);
 for(const p of P){const v0=Math.min(hi,Math.max(lo,p.v));let v=v0,g=0;while(bad(v,p)&&v<hi&&g++<140)v+=1;if(bad(v,p)){v=v0;g=0;while(bad(v,p)&&v>lo&&g++<140)v-=1}p.v=v;p.ok=1}}
/* ほかの城の点：家の色を 羊皮紙の色へ半分寄せる（色とりどりの点で地図が騒がしくならないように）。こちらの物は金 */
const wMixC={},wMix=(c,k)=>{if(!/^#[0-9a-f]{6}$/i.test(c))return c;if(wMixC[c])return wMixC[c];const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),a=h(c),b=h('#c4b694');return wMixC[c]='#'+a.map((v,i)=>Math.round(v*(1-k)+b[i]*k).toString(16).padStart(2,'0')).join('')};
const wm4Test=typeof IZQ!=='undefined'&&!!IZQ.get('w')&&IZQ.get('camp')==null;   /* 昔の試験（w=1）は 관문 を問わない。?camp=1 で本番と同じ */
const WKIDS=(()=>{const K={};if(WMX)WMX.lords.forEach((l,i)=>{if(l.up>=0)(K[l.up]=K[l.up]||[]).push(i)});return K})();
const WLVN=i=>i===0?'성':i>=5?'마왕령':CFG.titles[i+1]+'령',WLVC=i=>i>=5?WMX.n:WMX.lords[WMX.chain[i]].n,WLVT=i=>i>=5?'마왕의 던전':WMX.lords[WMX.chain[i]].cs;
const wIga=s=>{const c=s.charCodeAt(s.length-1);return s+(c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?'이':'가')};
const wRank=L=>CFG.titles[L.r],wLand=t=>(C.LAND.find(x=>x.t===t)||{}).id;
/* 印（24×24 の影絵）。城＝位で塔が増える */
const wTw=(x,w,top,sp)=>{const m=w/5,f=v=>(+v).toFixed(2);return `M${f(x)} 21V${f(top+1.8)}h${f(-.3*m)}V${f(top)}h${f(1.2*m)}v1h${f(m)}V${f(top)}h${f(1.2*m)}v1h${f(m)}V${f(top)}h${f(1.2*m)}v1.8h${f(-.3*m)}V21z`+(sp?`M${f(x+w/2-1.5)} ${f(top)}L${f(x+w/2)} ${f(top-sp)}L${f(x+w/2+1.5)} ${f(top)}z`:'')};
const WG={c1:wTw(8.5,7,8),c2:wTw(2.6,5.6,13.5)+wTw(9,6,6.5)+wTw(15.8,5.6,13.5),c3:wTw(1.8,5.2,10)+wTw(9,6,5.5)+wTw(17,5.2,10)+'M7 21v-6.5h10V21z',
 c4:wTw(1.1,4.6,11.5)+wTw(6.5,4.8,8,2.8)+wTw(12.7,4.8,8,2.8)+wTw(18.3,4.6,11.5)+'M5.5 21v-6h13v6z',
 c5:wTw(.7,4.2,12.5)+wTw(5.3,4.2,9.4,3)+wTw(9.9,4.2,6.2,3.6)+wTw(14.5,4.2,9.4,3)+wTw(19.1,4.2,12.5)+'M4.5 21v-5.5h15V21z',
 gt:'M4 21V9.5l2-2.3 2 2.3V12h8V9.5l2-2.3 2 2.3V21h-4.2v-4.6a3.8 3.8 0 0 0-7.6 0V21z',br:'M1.5 9.5h21v3h-2v8.5H18v-4a6 6 0 0 0-12 0v4H3.5v-8.5h-2z',ps:'M1.5 21 8 6.5l3.2 6 1.6-2.6 1.8 3 2-3.4L22.5 21z',
 rp:'M2 8h3.2v13H2zM18.8 8H22v13h-3.2zM5.2 10.5q6.8 6 13.6 0v2.4q-6.8 6-13.6 0z',pl:'M3 21V10l1.6-2.2L6.2 10v11zM7.6 21V8.6l1.6-2.2 1.6 2.2V21zM12.2 21V10l1.6-2.2 1.6 2.2v11zM16.8 21V8.6l1.6-2.2L20 8.6V21z',
 sky:'M12 2.5 6.5 9H10v5h4V9h3.5zM4 16.5h16V19H4zM6.5 20.2h11v1.6h-11z',bm:'M9.2 2.5h5.6v2H9.2zM6.5 6.2h11l-1.2 11.3H7.7zM9.5 18.8h5v2.7h-5z',
 dun:'M2.5 21v-8.5a9.5 9.5 0 0 1 19 0V21h-5.2v-7.8a4.3 4.3 0 0 0-8.6 0V21z',thr:'M2.5 19 1.5 7l5.3 4.2L12 3.5l5.2 7.7L22.5 7l-1 12z',
 jail:'M3.5 4h17v17h-17zM7 6.5v12h1.6v-12zM11.2 6.5v12h1.6v-12zM15.4 6.5v12H17v-12z',twr:wTw(8.8,6.4,4.5,0)};
const WGK={길목:'gt',목책:'pl',다리:'br',고개:'ps',구름다리:'rp'};
const wGly=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${WG[k]||WG.c1}"/></svg>`;
const wm4View=lv=>{const v=WMX.views[lv];return{x:v[0],y:v[1],w:v[2],h:v[3],X:x=>(x-v[0])/v[2]*100,Y:y=>(y-v[1])/v[3]*100}};
/* その段に置く物。lv＝見ている段、T＝今の 작위（＝今の舞台の段） */
function wm4Nodes(lv){const W=WMX,T=C.campT(S),L=[],lo=i=>W.lords[i],ch=W.chain,th=W.th[lv],st=C.campSt(S),away=(S.sortieT||0)>C.now(S),
  hot=!S.B&&T<5&&(S.pending||(S.stage===0&&S.raidD<=7)),warC=S.pending?'습격':S.stage===1?'침공':'D-'+S.raidD,vn=C.vaultNow(S);
 const castle=(i,o)=>L.push(Object.assign({id:'c'+i,g:'c'+lo(i).r,r:lo(i).r,x:lo(i).x,y:lo(i).y,nm:lo(i).cs,sub:wRank(lo(i))+' '+lo(i).nm,c:lo(i).c,lord:i},o));
 const mine=(i,j)=>{const o=C.landOf(S,wLand(j+1));castle(i,{land:wLand(j+1),c:'#ecc668',cls:o.seat?'me':'old',sub:o.seat?'본거지':o.gov?o.gov.nm:'공석',chip:o.seat?(vn>0?'+'+N(vn):''):'',cc:'g'})};
 if(lv===0){const o=C.landOf(S,'jail'),p=W.l0;
  L.push({id:'jail',g:'jail',r:1,x:p.jail[0],y:p.jail[1],nm:'감옥',land:'jail',c:'#ecc668',cls:o.seat?'me':'old',sub:o.seat?'본거지':o.gov?o.gov.nm:'공석',chip:o.seat&&S.pending?'습격':o.seat&&vn>0?'+'+N(vn):'',cc:o.seat&&S.pending?'r':'g'});
  if(T===0){L.push({id:'keep',g:'c1',r:3,x:p.keep[0],y:p.keep[1],nm:lo(ch[0]).cs,land:'baron',lg:1,c:'#e5493d',cls:'lg'+(hot?' hot':''),sub:wRank(lo(ch[0]))+' '+lo(ch[0]).nm,chip:warC,cc:S.pending||S.stage===1||S.raidD<=7?'r':''});
   L.push({id:'tower',g:'twr',r:1,x:p.tower[0],y:p.tower[1],nm:'망루',land:'baron',lg:1,van:1,c:'#e5493d',cls:'lg',sub:CFG.foes[0][0]})}
  else{const o1=C.landOf(S,'baron');L.push({id:'keep',g:'c1',r:3,x:p.keep[0],y:p.keep[1],nm:lo(ch[0]).cs,land:'baron',c:'#ecc668',cls:o1.seat?'me':'old',sub:o1.seat?'본거지':o1.gov?o1.gov.nm:'공석'})}
  L.push({id:'gate0',g:'gt',r:1,x:p.gate[0],y:p.gate[1],nm:'성문',sub:WLVT(1),c:'#cbbd9c',cls:'gt0'});
  L.push({id:'vil',deco:1,x:p.village[0],y:p.village[1],nm:'고치 마을'})}
 else if(lv===T){for(let j=0;j<T;j++)mine(ch[j],j);
  if(th.liege>=0)castle(th.liege,{land:wLand(T+1),lg:1,c:'#e5493d',cls:'lg'+(hot?' hot':''),chip:warC,cc:S.pending||S.stage===1||S.raidD<=7?'r':''});
  th.peers.forEach(p=>castle(p,{camp:'c'+p,cls:'pr'+(st.c[p]?' tk':''),chip:st.c[p]?'휘하':'',cc:'g'}));
  th.gates.forEach(k=>{const g=W.gates[k],pass=!g.lat&&g.a===th.me&&g.b===th.liege,done=!!st.g[k];L.push({id:'g'+k,g:WGK[g.k]||'gt',r:0,x:g.x,y:g.y,nm:g.nm,sub:pass?'관문':g.k,camp:'g'+k,c:done?'#ecc668':pass?'#e5493d':'#d9c79a',cls:'gt'+(pass?' pass':'')+(done?' tk':''),chip:pass&&!done?'관문':'',cc:'r'})})}
 else if(lv<T){for(let j=0;j<=lv;j++)mine(ch[j],j);th.peers.forEach(p=>castle(p,{view:1,vas:1,c:'#ecc668',cls:'pr tk'}))}
 else{if(T>=1)castle(ch[T-1],{view:1,mine:1,c:'#ecc668',cls:'me',sub:'본거지'});const top=lv<5?ch[lv]:-1;
  if(top>=0)castle(top,{view:1,key:CFG.titles[lv],cls:'pr far'});(lv<5?[...th.peers,th.me]:W.dukes).forEach(p=>{if(L.some(n=>n.id==='c'+p))return;castle(p,{view:1,key:CFG.titles[lv],cls:'pr far'})})}
 /* 지상・암시장・마왕성・변방 던전（写っていなければ縁の札） */
 if(lv>0||1){L.push({id:'sky',g:'sky',k:'sky',r:1,x:W.l0.sky[0],y:W.l0.sky[1],nm:'지상',sub:away?'출격 중':'',c:'#8fc7ff',cls:'sv',svc:1});
  L.push({id:'bm',g:'bm',k:'bm',r:1,x:W.bm[0],y:W.bm[1],nm:'암시장',c:'#c9a0e8',cls:'sv',svc:1});
  L.push({id:'throne',g:'thr',k:'throne',r:4,x:W.throne[0],y:W.throne[1],nm:'마왕성',c:'#b68cff',cls:'sv thr',svc:1,key:T<5?CFG.titles[5]:''});
  Object.keys(C.DUN).forEach(id=>{const D=C.DUN[id],p=id==='fang'?W.l0.fang:W.cave[id],op=C.dunOpen(S,id);if(!p)return;L.push({id:'d_'+id,g:'dun',k:'dun',dun:id,r:1,x:p[0],y:p[1],nm:D.nm,sub:D.sp,c:op?'#e0a36a':'#8a7a66',cls:'sv dun'+(op?'':' far'),svc:1,far:!op,key:op?'':CFG.titles[D.t],chip:op&&C.dunShut(S,id)?'닫힘':'',cc:'r'})})}
 return L}
/* 選んだ場所の中身 */
function wm4CampX(q){if(!q||q.pw==null)return '';const dep=C.campLead(S,'dep'),me=C.campLead(S,'me'),nmOf=s=>s.t==='g'?WMX.gates[s.k].nm:WMX.lords[s.id].cs;
 return `<div class="cq">${q.rt.length>1?`<div class="cqr"><small>경로</small>${q.rt.map((s,i)=>`<em class="${i?'':'on'}">${nmOf(s)}</em>`).join('<u></u>')}</div>`:''}
  <div class="cql"><button class="${wmLead==='me'?'on':''}" data-clead="me" aria-pressed="${wmLead==='me'}"><b>직접</b><small class="n">×${me.m}</small>${me.n?`<em>연전 ${me.n}</em>`:''}</button><button class="${wmLead==='dep'?'on':''}" data-clead="dep" aria-pressed="${wmLead==='dep'}"><b>대리</b><small>${dep.nm} <i class="n">×${dep.m}</i></small>${dep.n?`<em>연전 ${dep.n}</em>`:''}</button></div>
  <div class="cqv"><span><small>본대</small><b class="n">${N(q.mine)}</b></span><div class="cqb"><i style="width:${Math.round(q.mine/Math.max(1,q.mine+q.pw)*100)}%"></i></div><span class="r"><small>${q.t.nm}</small><b class="n">${N(q.pw)}</b></span><em class="bd3 ${BANDC[q.band]||''}">${q.band}</em></div>
  <div class="cqg"><span><small>전리품</small><b class="n k">+${N(q.loot)} G</b></span>${q.cap?`<span><small>포로</small><b class="n">${N(q.cap)}</b></span><span><small>공물</small><b class="n k">+${N(q.trib)} G</b></span><span><small>성</small><b class="n">+${q.n}</b></span>`:''}<span><small>손실</small><b class="n r">−${N(q.lost)}</b></span></div></div>`}
const wm4Act=(tg,lb,p)=>S.pending||S.B?['방어전','data-go="war"',1]:[lb,`data-camp="${tg}"`,p==null?1:p];
function wm4Info(n,lv){const T=C.campT(S),W=WMX;
 if(n.k==='sky'){const I=wmInfo({id:'sky'});I.st=[...(I.st||[]),['협회',N(C.assocPower(S).total)]];I.acts=[...(I.acts||[]),['전투력','data-pp="duel:assoc"',0]];return I}
   if(n.k==='bm')return wmInfo({id:n.k});
 if(n.k==='throne'){if(T<5)return{nm:'마왕성',key:CFG.titles[5],tags:[['마왕','wtg foe']],st:[['공작',W.ndk],['성',N(W.n)],['공격성',Math.round(S.aggr),S.aggr>=60?'r':''],['마왕',N(C.lordPower(S).total)]],acts:[['전투력','data-pp="duel:lord"',0]]};const I=wmInfo({id:'throne'});I.st=[...(I.st||[]),['마왕',N(C.lordPower(S).total)]];I.acts=[['마왕성','data-pp="castle"',1],['상납','data-pp="trib"',0],['전투력','data-pp="duel:lord"',0]];return I}
 if(n.k==='dun')return wmInfo({id:n.dun});
 if(n.id==='gate0')return{nm:'성문',tags:[],st:[[WLVN(1),WLVT(1)],['성',WLVC(1)]],acts:[[WLVN(1),'data-wlv="1"',1]]};
 if(n.view){const L=W.lords[n.lord],K=WKIDS[n.lord]||[];return{nm:L.cs,key:n.key||'',tags:[[wRank(L),'wtg'],...(n.vas||n.mine?[[n.mine?'본거지':'휘하','wtg own']]:[])],st:n.mine?[['작위',CFG.titles[Math.min(S.title,6)]],['성',N(C.campCastles(S).n)],['휘하',C.campCastles(S).vas]]:[['영주',L.nm],['종족',L.sp],['성',N(L.n)],['휘하',K.length]],
   x:K.length&&!n.mine?`<div class="cqk">${K.map(k=>`<em style="--c:${W.lords[k].c}"><i></i>${wRank(W.lords[k])} ${W.lords[k].nm}<b class="n">${W.lords[k].n}</b></em>`).join('')}</div>`:'',acts:[]}}
 if(n.camp){const q=C.campQuote(S,n.camp,wmLead);if(!q)return{nm:n.nm,tags:[],st:[],acts:[]};const t=q.t0,nmL=i=>i>=0&&W.lords[i]?W.lords[i].cs:'';
  if(t.gate){const g=W.gates[t.k],tags=[[t.kn,'wtg '+(t.kind==='pass'?'foe':'')]];if(t.done)return{nm:t.nm,tags:[...tags,['개통','wtg own']],st:[['길',nmL(g.a)+' — '+nmL(g.b)]],acts:[]};
   return{nm:t.nm,tags,st:[['길',nmL(g.a)+' — '+nmL(g.b)],['수비',N(C.campPw(S,t))]],x:wm4CampX(q),acts:[wm4Act(n.camp,q.rt.length>1?'진격':'공략')]}}
  const tags=[[wRank(t.L),'wtg']];if(t.done)return{nm:t.nm,tags:[...tags,['휘하','wtg own']],st:[['영주',t.L.nm],['종족',t.L.sp],['성',N(t.L.n)],['공물','+'+N(Math.round(C.SEAT[t.L.r].gov*C.CAMPV.trib))+' G','k'],['수입일','D-'+wmPay()]],acts:[]};
  return{nm:t.nm,tags:[...tags,...(t.away?[['영주 부재','wtg emp']]:[])],st:[['영주',t.L.nm],['종족',t.L.sp],['성',N(t.L.n)],['수비',N(C.campPw(S,t))]],x:wm4CampX(q),acts:[wm4Act(n.camp,q.rt.length>1?'진격':'공략')]}}
 if(n.land){const I=wmInfo({land:n.land});
  if(n.lg&&T<5){const nd=C.quotaNeed(S),R=C.campRoad(S);if(n.van){I.nm='망루';I.tags=[['선봉','wtg foe']]}
   I.st.push(['상납',S.quota.done+' / '+nd,S.quota.done>=nd?'k':'']);I.acts.push(['상납','data-pp="trib"',0]);
   if(!R.open){const q=C.campQuote(S,'c'+WMX.th[T].liege,wmLead),go=S.pending||S.B?null:['진격',`data-camp="c${WMX.th[T].liege}"`,S.stage===1?1:0];I.x=wm4CampX(q);
    if(go){if(S.stage===1)I.acts=[go,...I.acts.filter(a=>a[0]!=='전쟁')];else I.acts.splice(1,0,go)}}}
  else if(n.land==='baron'&&T>=1&&lv>0)I.acts.push(['감옥','data-land="jail"',0]);
  return I}
 return{nm:n.nm,tags:[],st:[],acts:[]}}
function wm4Panel(n,I){const tg=(I.tags||[]).map(([t,c])=>`<em class="${c}">${t}</em>`).join(''),st=(I.st||[]).map(([l,v,c])=>`<span class="${(''+v).replace(/<[^>]*>/g,'').length>8?'w2':''}"><small>${l}</small><b class="${c||''}">${v}</b></span>`).join(''),
  ac=(I.acts||[]).map(([l,a,p])=>`<button class="btn ${p?'m':''}" ${a}>${l}</button>`).join('');
 return `<div class="wm4P ${I.key?'far':''}"><div class="wpH"><i class="wpI" style="--c:${n.c||'#b9a06a'}">${wGly(n.g)}</i><div class="wpN"><b>${I.nm}</b>${n.sub?`<small>${n.sub}</small>`:''}</div>${I.key?`<span class="wpK">${dunKey}<b>${I.key}</b></span>`:''}</div>${tg?`<div class="wpT">${tg}</div>`:''}${st?`<div class="wpS">${st}</div>`:''}${I.x||''}${ac?`<div class="wpA">${ac}</div>`:''}</div>`}
/* 重ねる絵（領の色・霧・道・ほかの城の点） */
function wm4Svg(lv,V,L){const W=WMX,T=C.campT(S),th=W.th[lv],st=C.campSt(S),ch=W.chain,f=v=>(+v).toFixed(1),P=[],has=new Set(L.filter(n=>n.lord!=null).map(n=>n.lord)),k=V.w/100;
 const held=new Set(Object.keys(st.c).map(Number));if(T>=1)held.add(ch[T-1]);const mineM={},isMine=i=>{if(i in mineM)return mineM[i];let j=i,g=0,r=0;while(j>=0&&W.lords[j]&&g++<8){if(held.has(j)){r=1;break}j=W.lords[j].up}return mineM[i]=r},ds=wmMob()&&!wm4Zoom?1.5:1;
 W.lords.forEach((l,i)=>{if(has.has(i)||l.x<V.x-4||l.x>V.x+V.w+4||l.y<V.y-4||l.y>V.y+V.h+4||lv===0)return;const m=isMine(i);P.push(`<circle class="cd ${m?'me':''}" cx="${f(l.x)}" cy="${f(l.y)}" r="${(k*(.15+.075*l.r)*ds).toFixed(2)}" fill="${m?'#ecc668':wMix(l.c,.55)}"/>`)});
 const box=`M${f(V.x-40)} ${f(V.y-40)}H${f(V.x+V.w+40)}V${f(V.y+V.h+40)}H${f(V.x-40)}Z`,reg=i=>W.reg[i]||'',top=lv<5?ch[lv]:-1;
 if(top>=0&&reg(top))P.push(`<path class="fog ${lv>T?'pv':''}" fill-rule="evenodd" d="${box}${reg(top)}"/>`);
 if(lv<T){P.push(`<path class="rg me" d="${reg(ch[lv])}"/>`)}
 else{if(top>=0)P.push(`<path class="rg ${lv===T?'lg':'far'}" d="${reg(top)}"/>`);
  if(lv===T)th.peers.forEach(p=>{if(reg(p))P.push(`<path class="rg pr ${st.c[p]?'tk':''}" style="--c:${W.lords[p].c}" d="${reg(p)}"/>`)});
  if(lv===5)W.dukes.forEach(d=>{if(d!==ch[4]&&reg(d))P.push(`<path class="rg pr ${lv===T&&st.c[d]?'tk':''}" style="--c:${W.lords[d].c}" d="${reg(d)}"/>`)});
  if(T>=1&&reg(ch[T-1]))P.push(`<path class="rg me" d="${reg(ch[T-1])}"/>`)}
 if(lv===T&&T>0)th.roads.forEach(r=>{const R=W.roads[r];if(!R)return;P.push(`<path class="rd b" d="${R.d}"/><path class="rd l ${st.g[r]?'op':''}" d="${R.d}"/>`)});
 if(lv===5)Object.keys(W.bridges).forEach(d=>P.push(`<path class="rd b" d="${W.bridges[d]}"/><path class="rd l ${T>=5&&+d===ch[4]?'op':''}" d="${W.bridges[d]}"/>`));
 return `<svg class="wmo" viewBox="${f(V.x)} ${f(V.y)} ${f(V.w)} ${f(V.h)}" preserveAspectRatio="none" aria-hidden="true">${P.join('')}</svg>`}
SCR.world=()=>{if(!WMX)return '<div class="wm4"></div>';const T=C.campT(S),lv=wmLv==null?T:Math.max(0,Math.min(5,wmLv)),V=wm4View(lv),L=wm4Nodes(lv),f=v=>(+v).toFixed(2),CC=C.campCastles(S),inV=n=>{const x=V.X(n.x),y=V.Y(n.y);return x>=3&&x<=97&&y>=5&&y<=95};
 const mob=wmMob(),[pw,ph]=wmSize(),tx=Math.max(5.2,5400/pw),ty=Math.max(9,5000/ph);   /* 印どうしが重なる幅（%）。PC は今まで通り 5.2×9、휴대폰 は地図が小さい分 広く取る */
 {const PR=n=>/\bme\b/.test(n.cls||'')?0:n.lg?1:n.camp&&n.r>0?2:n.camp?3:n.view?4:n.id==='gate0'?4:n.k==='throne'?(lv===5?1:5):/\bold\b/.test(n.cls||'')?6:n.k==='bm'?7:n.k==='sky'?8:9,put=[];
  [...L].filter(n=>!n.deco&&inV(n)).sort((a,b)=>PR(a)-PR(b)).forEach(n=>{const x=V.X(n.x),y=V.Y(n.y),hit=put.some(p=>Math.abs(p[0]-x)<tx&&Math.abs(p[1]-y)<ty);if(hit&&PR(n)>=5&&lv>0){if(n.far)n.hide=1;else n.mini=1}else{if(hit&&(PR(n)===3||PR(n)===2))n.tight=1;put.push([x,y])}})}
 /* 上の札（+공물・습격）が すぐ上の印の名前に掛かる時は 横へ出す */
 {const vis=L.filter(n=>!n.deco&&!n.hide&&inV(n));vis.forEach(n=>{if(!n.chip||n.mini)return;const x=V.X(n.x),y=V.Y(n.y),near=(a0,a1,b0,b1)=>vis.some(m=>{if(m===n)return false;const dx=V.X(m.x)-x,dy=V.Y(m.y)-y;return dx>a0&&dx<a1&&dy>b0&&dy<b1});
   if(!near(-tx*1.3,tx*1.3,-ty*1.25,0))return;   /* 上が空いている → 今まで通り 上 */
   n.cs=!near(0,tx*1.9,-ty*.9,ty*.5)?'r':!near(-tx*1.9,0,-ty*.9,ty*.5)?'l':mob?'in':''})}   /* 右 → 左 の順に 空いている側へ。どちらも塞がっていれば PC は上のまま、휴대폰 は 名前の行の中へ（12/24） */
 /* 휴대폰（12/24「모바일 너무 난잡함」）：名前のすぐ下に別の印がある時は 名前を印の上へ出す（上が空いていて、上に札が無い時だけ） */
 if(mob){const vis=L.filter(n=>!n.deco&&!n.hide&&inV(n));vis.forEach(n=>{if(n.mini||n.tight)return;const x=V.X(n.x),y=V.Y(n.y),near=(a0,a1,b0,b1)=>vis.some(m=>{if(m===n)return false;const dx=V.X(m.x)-x,dy=V.Y(m.y)-y;return dx>a0&&dx<a1&&dy>b0&&dy<b1});
   if(near(-tx*.9,tx*.9,0,ty*1.1)&&!near(-tx*.9,tx*.9,-ty*1.1,0)&&!(n.chip&&!n.cs))n.lu=1})}
 /* 地図の外の行き先：PC は縁の札（重ならない所へ送る）、휴대폰 は地図の下の 1 列 */
 const ED=L.filter(n=>!n.deco&&!n.hide&&!inV(n)&&n.svc&&!n.far).map(n=>{const dx=V.X(n.x)-50,dy=V.Y(n.y)-50,ax=46/Math.max(.01,Math.abs(dx)),ay=43/Math.max(.01,Math.abs(dy)),t=Math.min(ax,ay),sx=ax<=ay;
  return{n,side:sx?(dx<0?'L':'R'):(dy<0?'T':'B'),v:sx?50+dy*t:50+dx*t,rot:Math.round(Math.atan2(dy*9,dx*16)*180/Math.PI)}});
 if(!mob){const obs=L.filter(n=>!n.deco&&!n.hide&&inV(n)).map(n=>[V.X(n.x),V.Y(n.y),n.mini||n.tight?0:1]),rx=16600/pw;
  for(const sd of 'LRTB'){const P=ED.filter(e=>e.side===sd);if(!P.length)continue;
   if(sd==='L'||sd==='R')wmSpread(P,obs.filter(o=>sd==='L'?o[0]<rx:o[0]>100-rx).map(o=>[o[1]-3200/ph,o[1]+(o[2]?5800:3200)/ph]),Math.max(5,3300/ph),6,94);
   else wmSpread(P,obs.filter(o=>sd==='T'?o[1]<5000/ph:o[1]>100-7600/ph).map(o=>[o[0]-9800/pw,o[0]+9800/pw]),Math.max(10.5,12800/pw),6400/pw+1,99-6400/pw)}}
 const edge=e=>{const n=e.n,s=wmSel===n.id,pos=e.side==='L'?`left:6px;top:${f(e.v)}%`:e.side==='R'?`right:6px;top:${f(e.v)}%`:e.side==='T'?`left:${f(e.v)}%;top:6px`:`left:${f(e.v)}%;bottom:6px`;
  return `<button class="ed4 e${e.side} ${s?'sel':''}" data-wsel="${n.id}" style="${pos};--c:${n.c}" aria-label="${n.nm}" aria-pressed="${s}"><i class="eda" style="transform:rotate(${e.rot}deg)"></i><i class="mki">${wGly(n.g)}</i><b>${n.nm}</b>${n.chip?`<em class="${n.cc||''}">${n.chip}</em>`:''}</button>`};
 const sel=L.find(n=>n.id===wmSel&&!n.deco&&!n.hide&&(inV(n)||n.svc))||L.find(n=>/\bme\b/.test(n.cls||''))||L.find(n=>!n.deco&&!n.hide);wmSel=sel.id;
 const mk=n=>{const x=V.X(n.x),y=V.Y(n.y),s=wmSel===n.id;
  if(n.hide)return '';if(n.deco)return `<span class="mkd" style="left:${f(x)}%;top:${f(y)}%">${n.nm}</span>`;
  if(!inV(n))return '';
  return `<button class="mk r${n.r} ${n.cls||''} ${n.mini?'mini':''} ${n.tight?'tight':''} ${n.chip&&!n.mini?'mkh':''} ${n.lu?'lu':''} ${s?'sel':''}" data-wsel="${n.id}" style="left:${f(x)}%;top:${f(y)}%;--c:${n.c||'#b9a06a'}" aria-label="${n.nm}" aria-pressed="${s}"><i class="mki">${wGly(n.g)}</i>${n.key&&n.far?`<i class="mkk">${dunKey}</i>`:''}${n.chip&&n.cs!=='in'?`<em class="mkc ${n.cc||''}${n.cs==='r'?' sd':n.cs==='l'?' sdl':''}">${n.chip}</em>`:''}<span class="mkp"><b>${n.nm}${n.chip&&n.cs==='in'?`<em class="mkc in ${n.cc||''}">${n.chip}</em>`:''}</b>${n.sub?`<small>${n.sub}</small>`:''}</span></button>`};
 const I=wm4Info(sel,lv),lad=[0,1,2,3,4,5].map(i=>`<button class="${i===lv?'on':''} ${i===T?'cur':''} ${i>T?'up':''}" data-wlv="${i}" aria-pressed="${i===lv}"><small>${WLVN(i)}</small><b>${WLVT(i)}</b><em class="n">${N(WLVC(i))}</em></button>`).join('<i></i>');
 let pull='';if(wmPullT!=null&&wmPullT===T&&lv===T&&T>0&&fxOn()){const p=WMX.views[T-1],s=V.w/p[2],ox=(p[0]-V.x)/V.w*s/(s-1)*100,oy=(p[1]-V.y)/V.h*s/(s-1)*100;pull=`--ps:${s.toFixed(3)};transform-origin:${ox.toFixed(1)}% ${oy.toFixed(1)}%;`}
 const leg=mob?'':`<div class="wm4G"><span><i class="gk"></i>본거지</span><span><i class="gl"></i>주군</span><span><i class="gp"></i>이웃</span><span><i class="gv"></i>휘하</span><span><i class="gd"></i>성</span><span><i class="gg"></i>길목</span><span><i class="gr"></i>길</span></div>`;
 const zsv=`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.2 15.2 21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M7.8 10.5h5.4${wm4Zoom?'':'M10.5 7.8v5.4'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
 const out=mob?`<div class="wm4O"><div class="wmx">${ED.map(e=>{const n=e.n,s=wmSel===n.id;return `<button class="${s?'on':''}" data-wsel="${n.id}" style="--c:${n.c}" aria-pressed="${s}"><i class="mki">${wGly(n.g)}</i><b>${n.nm}</b>${n.chip?`<em class="${n.cc||''}">${n.chip}</em>`:''}</button>`}).join('')}</div><button class="wm4Z ${wm4Zoom?'on':''}" data-wzoom="1" aria-label="${wm4Zoom?'축소':'확대'}" aria-pressed="${!!wm4Zoom}">${zsv}</button></div>`:'';
 return `<div class="wm4 ${fxOn()?'':'nofx'}"><div class="wm4H"><h1>통합맵</h1><div class="wmC"><span class="n"><small>작위</small>${CFG.titles[Math.min(S.title,6)]}</span><span class="n"><small>본거지</small>${C.zari(S).nm}</span><span class="n"><small>성</small>${N(CC.n)} / ${N(CC.all)}</span>${CC.vas?`<span class="n"><small>휘하</small>${CC.vas}</span>`:''}${(v=>v.n?`<span class="n"><small>공출</small>월 +${N(v.n)}</span>`:'')(C.levyQuote(S))}</div><div class="wmL">${lad}</div></div>
  <div class="wm4B"><div class="wm4V"><div class="wm4M ${pull?'pull':''} l${lv} ${mob&&wm4Zoom?'zm':''}" data-k="wm4m${lv}" style="background-image:url(cg/x_world/mapL${lv}.webp);${pull}">${wm4Svg(lv,V,L)}${L.map(mk).join('')}${mob?'':ED.map(edge).join('')}</div>${leg}</div>${out}${wm4Panel(sel,I)}</div></div>`};
/* 描いた後：휴대폰 は選んだ印が見える所まで地図を送る／입성 の後に初めて開いた時は 1 段引く動きを 1 回 */
function wm4After(){if(cur!=='world')return;const v=document.querySelector('.wm4V'),m=v&&v.querySelector('.mk.sel');
 {const mm=v&&v.querySelector('.wm4M');if(mm){const w=mm.clientWidth,h=mm.clientHeight,o=wmSize();if(w>50&&(Math.abs(w-o[0])>w*.06||Math.abs(h-o[1])>h*.06)){wmPx=[w,h];if(!wm4After._re){wm4After._re=1;setTimeout(()=>{wm4After._re=0;if(cur==='world'&&!cut)draw()},0)}}else if(w>50)wmPx=[w,h]}}const key=(wmLv==null?'c':wmLv)+'|'+wmSel;
 if(v&&m&&wmScr!==key){wmScr=key;if(v.scrollWidth>v.clientWidth+4)v.scrollLeft=Math.max(0,m.offsetLeft-v.clientWidth/2);if(v.scrollHeight>v.clientHeight+4)v.scrollTop=Math.max(0,m.offsetTop-v.clientHeight/2)}
 if(wmPullT!=null&&wmPullT===C.campT(S)&&!wm4After._on){wm4After._on=1;setTimeout(()=>{wmPullT=null;wm4After._on=0;const e=document.querySelector('.wm4M.pull');if(e){e.classList.remove('pull');e.style.transformOrigin=''}},1900)}}
{const draw0zw=draw;let t0=null;draw=function(){try{if(S){const T=C.campT(S);if(t0!=null&&T>t0){wmPullT=T;wmLv=null;wmSel=null}t0=T;if(cur!=='world')wmScr=''}}catch(e){console.error('wm4',e)}draw0zw();try{wm4After()}catch(e){console.error('wm4',e)}}}
function bind3zw(on,res){
 on('[data-wlv]',b=>{const v=+b.dataset.wlv;wmLv=v===C.campT(S)?null:v;wmSel=null;draw()});
 on('[data-clead]',b=>{wmLead=b.dataset.clead==='dep'?'dep':'me';draw()});
 on('[data-wzoom]',()=>{wm4Zoom=wm4Zoom?0:1;wmScr='';draw()});
 on('[data-camp]',b=>{const tg=b.dataset.camp,r=C.campFight(S,tg,wmLead);if(r.war){cur='deck';dp=null;draw();return}
  if(r.ok){const t=r.t,X=typeof SND==='function'&&SND();wmSel=r.win&&r.more>0?tg:(t.gate?'g'+t.k:'c'+t.id);
   cut={img:r.win?'cg/x_world/camp_'+(t.gate?'gate':'keep')+'.webp':BGI(t.gate?'BG39':'BG40'),lb:'공략 · '+t.nm+(r.lead.k==='dep'?' · 대리 '+r.lead.nm:''),t:r.win?(t.gate?'돌파':'함락'):'밀려났다',l:r.win&&!t.gate?[`${wRank(t.L)} ${wIga(t.L.nm)} 무릎을 꿇었다.`]:[],
    stamp:r.win?r.grade:'',
    res:r.win?[['전리품','+'+N(r.loot)+' G','k'],...(t.gate?[]:[['포로',N(r.cap)],['공물','+'+N(r.trib)+' G','k'],['성','+'+N(t.L.n)]]),['손실','−'+N(r.lost),'r']]:[['손실','−'+N(r.lost),'r']]};
   if(X)try{X.play(r.win?'unlock':'thud')}catch(e){}}res(r)});
 /* 침공（主君の本城へ出る）は 관문 が開いてから：閉まっていれば 지도 の その 길목 へ */
 document.querySelectorAll('[data-sortie3],[data-fight]').forEach(b=>{const fn=b.onclick;if(!fn)return;b.onclick=e=>{if(WMX&&!wm4Test&&C.warReal(S)&&S.stage===1&&!S.pending){const R=C.campRoad(S);if(!R.open){wmLv=null;wmSel=R.first;cur='world';dp=null;toast='관문이 닫혀 있다';draw();return}}return fn(e)}});
}

/* ===== v3-zx：전투력・결전（협회 총공격／마왕 등판）・자동 전투・전공（보상）・공출（12/23 午後）=====
   企画_戦闘力と決戦.md／企画_自動戦闘と報酬と供出.md。数は core（PWV・ASSOCV・LORDV・AUTOV・REWV・LEVYV）。
   ユーザー「100찍으면 게임오버가 아니라 한판 붙은걸로」「전투력도 부대 전투력 부하 전투력 본인전투력등을 합산」「마왕도 그냥 본인이 등판해서 '재밌겠군' 하면서 싸우는」
   「자동 전투도 가능하게 하고 너무 우세하면」「보상시스템도 만들고」「영지가 늘어날수록 더 많은 히로인을 확보 가능하게」。
   画面の言葉は 用語集 の物だけ（전투력・부대／부하／본인・총공격・등판・결전・도전・격퇴・자동・압도・전공・보상・연승・공출）。 */
/* img＝顔（窓・저울 の札）。cut・win・lose＝場面の絵（12/24 束 N。tools/build_event_art.py が cg/x_duel に入れる） */
const DUELT={assoc:{nm:'협회 총공격',s:'총공격',foe:'협회',img:'cg/x_npc/N02_assoc_chairman.webp',cut:'cg/x_duel/DU_assoc_march.webp',win:'cg/x_duel/DU_assoc_repel.webp',lose:'cg/x_duel/DU_assoc_fall.webp'},
 lord:{nm:'마왕 등판',s:'마왕',foe:'마왕',img:'cg/x_npc/N01a_demon_lord.webp',cut:'cg/x_duel/DU_lord_descend.webp',win:'cg/x_duel/DU_lord_fall.webp',lose:'cg/x_duel/DU_lord_finger.webp'}};
const BANDX=b=>BANDC[b]||'k';
const duelK=()=>dp&&(dp.s==='lord'||dp.s==='assoc')?dp.s:S.duel?S.duel.k:'assoc';
/* ── 결전 の窓：両方の 전투력 の内訳 ── */
V3P.duel=()=>{const k=duelK(),q=C.duelQuote(S,k),T=DUELT[k],P=q.P,F=q.F,sure=dp.a==='sure';
 const st=q.on?'오늘':q.set?'D-'+q.d:k==='assoc'?`미리 보기 · 카르마 ${Math.round(S.karma)} / 100`:`미리 보기 · 공격성 ${Math.round(S.aggr)} / 100`;
 const odd=`×${q.r>=10?Math.round(q.r):q.r.toFixed(2)}${q.p>0&&q.p<1?` · 승산 ${Math.round(q.p*100)}%`:''}`;
 const mrow=(lb,v,sub,act)=>`<p><span>${lb}${sub?`<small>${sub}</small>`:''}</span><b class="n">${v}</b>${act||'<i></i>'}</p>`;
 const mx=Math.max(1,...F.rows.map(r=>r.v)),frow=r=>`<p><span>${r.nm}${r.cut?`<small>−${Math.round(r.cut*100)}%</small>`:''}</span><i class="dbr"><u style="width:${Math.round(r.v/mx*100)}%"></u></i><b class="n">${N(r.v)}</b></p>`;
 const grp=(g,lb)=>{const L=F.rows.filter(r=>r.g===g);return `<small class="dug">${lb}<b class="n">${N(L.reduce((a,r)=>a+r.v,0))}</b></small>${L.length>1?L.map(frow).join(''):''}`};
 const acts=q.on?`<button class="btn m" data-duel="fight">결전</button>`:k==='lord'&&!q.set?`<button class="btn ${sure?'m':''}" data-duel="${sure?'call':'ask'}">${sure?'도전 확정':'도전'}</button>`:`<button class="btn" data-pop="buy">충원</button><button class="btn" data-go="deck">편성</button>`;
 return box3(`<div class="du3 ${k} ${q.on?'on':''}">${xbtn('data-pp=""')}
  <div class="duh"><img src="${T.img}" alt=""><span><small>${st}</small><h1>${T.nm}</h1></span><em class="bd3 ${BANDX(q.band)}">${q.band}<b class="n">${odd}</b></em></div>
  <div class="duv"><span><small>우리</small><b class="n">${N(q.mine)}</b></span>${vsBar(q.mine,q.pw)}<span class="r"><small>${T.foe}</small><b class="n">${N(q.pw)}</b></span></div>
  <div class="dub"><div class="duc me"><small class="dug">우리<b class="n">${N(q.mine)}</b></small>
    ${mrow('부대',N(P.army),P.own?'자기 병력':'',`<button class="b3i" data-pop="buy">충원</button>`)}
    ${mrow('부하',N(P.subs),`히로인 ${P.nE} · 부관 ${P.nD}`,`<button class="b3i" data-go="deck">편성</button>`)}
    ${mrow('본인',N(P.me),'Lv '+(S.me.lv||1))}
    ${k==='assoc'?mrow('진지','×'+q.fb.toFixed(2),String(C.fortOf(S)),`<button class="b3i" data-go="hub">공사</button>`):''}
    <div class="dur2"><div class="w"><small>승리</small>${k==='assoc'?`<span>전리품<b class="n k">+${N(q.loot)} G</b></span><span>포로<b class="n">${N(q.cap)}</b></span><span>카르마<b class="n">${Math.round(S.karma)} → ${C.ASSOCV.karma}</b></span>`:`<b class="k">진엔딩</b>`}</div><div class="l"><small>패배</small><b class="r">끝</b></div></div></div>
   <div class="duc foe" ${k==='lord'?`style="background-image:linear-gradient(180deg,#0b0710f0 0%,#0b071066 34%,#0b0710cc 78%,#0b0710 100%),url(${T.img})"`:''}>${k==='lord'?`<small class="dug">마왕<b class="n">${N(q.pw)}</b></small><blockquote>「재밌겠군.」</blockquote>`:grp('chair','협회장')+grp('exec','간부')+grp('guild','길드')}
    ${k==='assoc'&&(F.dmg>0||F.n>0)?`<p class="dux">${F.dmg>0?`<em>타격 −${Math.round(F.dmg*100)}%</em>`:''}${F.n>0?`<em class="r">증원 +${Math.round((F.up-1)*100)}%</em>`:''}</p>`:''}</div></div>
  <div class="row3">${acts}</div></div>`,'dub3')};
/* ── 場面：予告と結果 ── */
function duelCut(k){const q=C.duelQuote(S,k),T=DUELT[k],bd=[['승산',q.band,q.band==='열세'?'r':'k']];
 return k==='lord'?{img:T.cut,lb:'마왕 · D-'+q.d,t:'마왕 등판',l:['마왕이 옥좌에서 일어섰다.','「재밌겠군.」','「얼마나 컸는지, 직접 보마.」'],res:[['마왕',N(q.pw)],['우리 · 자기 병력',N(q.mine)],...bd],acts:[['확인','결전 D-'+q.d,'data-cutok="1"']]}
  :{img:T.cut,lb:'헌터 협회 · D-'+q.d,t:'총공격 선언',l:['카르마가 가득 찼다.','「던전을 닫는다. 간수장의 목을 가져와라.」','협회장이 모든 길드를 불러 모았다.'],res:[['협회',N(q.pw)],['우리',N(q.mine)],...bd],acts:[['확인','결전 D-'+q.d,'data-cutok="1"']]}}
function duelResCut(r,q){if(r.k==='lord')return r.win?{img:DUELT.lord.win,lb:'마왕 등판',t:'마왕 격파',l:['「…재밌었다.」','마왕이 무릎을 꿇었다.'],res:[['마왕',N(q.pw)],['우리',N(q.mine),'k']],acts:[['확인','진엔딩','data-cutok="1"']]}
  :{img:DUELT.lord.lose,lb:'마왕 등판',t:'패배',l:['「재밌겠군.」','손가락 하나였다.'],res:[['마왕',N(q.pw)],['우리',N(q.mine),'r']],acts:[['확인','끝','data-cutok="1"']]};
 return r.win?{img:DUELT.assoc.win,lb:'협회 총공격',t:'격퇴',l:['협회장의 깃발이 꺾였다.'],stamp:r.grade,res:[['전리품','+'+N(r.loot)+' G','k'],['포로',N(r.cap)],['손실','−'+N(r.lost),'r'],['카르마','→ '+C.ASSOCV.karma],['마석','+'+N(C.RESV.stone.rep),'k'],...(r.streak>1?[['연승',r.streak]]:[])],acts:[['확인','','data-cutok="1"']]}
  :{img:DUELT.assoc.lose,lb:'협회 총공격',t:'패배',l:['던전이 무너졌다.'],res:[['협회',N(q.pw)],['우리',N(q.mine),'r']],acts:[['확인','끝','data-cutok="1"']]}}
/* 描くたびに 1 回だけ見る：予告の場面 → 当日は 결전 の窓 → 공출 の知らせ */
function duelIntro(){if(!S||S.over||cur==='title'||cut||dp||modal)return;const D=S.duel;
 if(D&&!D.c0){D.c0=1;cut=duelCut(D.k);save();return}
 if(D&&D.on&&!D.c1){D.c1=1;dp={t:'duel',s:D.k,a:''};save();return}
 if(S.levyLast&&S.levyLast.d===S.day&&S.levySeen!==S.day){S.levySeen=S.day;if(typeof tnPush==='function')tnPush(`<small>공출</small><b>성 ${N(S.levyLast.cas)}곳 · +${N(S.levyLast.n)}마리</b><em>가축 우리${S.levyLast.st?' · 마석 +'+N(S.levyLast.st):''}${S.levyLast.ore?' · 광석 +'+N(S.levyLast.ore):''}${S.levyLast.rel&&S.levyLast.rel.length?' · 영물 +'+S.levyLast.rel.reduce((a,x)=>a+x[1],0):''}</em>`,'',5200);save()}}
/* ── 운명의 저울：100 ＝ 결전。両方の 전투력 を見せる ── */
V3P.fate3=()=>{const T=CFG.titles,gl=(S.gl||[]).slice(-12).reverse(),col=(k,dk)=>{const F=FATE3[k],v=S[k]||0,q=C.duelQuote(S,dk),DT=DUELT[dk];
  return `<div class="fc3 ${v>=80?'hot':''}"><small>${F.sub}</small><h2>${ic(F.ic,18)} ${F.nm} <b class="n">${Math.round(v)}</b><i>/ 100</i></h2>${fBar(v)}
   <button class="fd3" data-pp="duel:${dk}"><small>100 — ${DT.nm}${q.set?` · ${q.on?'오늘':'D-'+q.d}`:''}</small><em class="bd3 ${BANDX(q.band)}">${q.band}</em>
    <span><i>${dk==='lord'?'우리 · 자기 병력':'우리'}</i><b class="n">${N(q.mine)}</b></span>${vsBar(q.mine,q.pw)}<span class="r"><i>${DT.foe}</i><b class="n">${N(q.pw)}</b></span></button>
   <div class="fu3"><small>오르는 일</small>${F.up.map(t=>`<p>▲ ${t}</p>`).join('')}<small>내리는 일</small>${F.dn.map(t=>`<p>▼ ${t}</p>`).join('')}</div></div>`};
 return box3(`<div class="ft3">${xbtn('data-pp=""')}<div class="wkh"><h1>운명의 저울</h1><span class="n">100 = 결전</span></div>
 <div class="fg3">${col('karma','assoc')}
  <div class="fm3" style="background-image:url(${BGI('BG42')})"><div class="fms"></div><small>진짜 결말</small><h2>마왕을 쓰러뜨린다</h2>
   <ol class="fst">${T.map((t,i)=>`<li class="${i<S.title?'d':i===S.title?'n':''}">${t}</li>`).join('')}</ol>
   <p class="fnx">지금 <b>${T[S.title]}</b>${S.title<T.length-1?` — 다음 <b>${T[S.title+1]}</b>`:''}</p></div>
  ${col('aggr','lord')}</div>
 <div class="fl3"><small>최근 변화</small>${gl.length?gl.map(([d,k,n,w])=>`<p><span class="n">${md(d)}</span><b class="${n>0?'up':'dn'}">${FATE3[k].nm} ${n>0?'+':''}${n}</b><em>${w}</em></p>`).join(''):'<p><em>아직 없음</em></p>'}</div></div>`,'ftb3')};
FATE3.karma.w80='협회가 군을 모으기 시작했다';FATE3.aggr.w80='마왕이 옥좌에서 일어서려 한다';
/* ── 전쟁 の準備：압도 の札・보상 の行・자동 の押し物 ── */
function ovChip3(){const A=C.autoQuote(S);return A&&A.over?`<span class="bd3 k ov">압도</span>`:''}
function rewRow3(){if(!C.warReal(S))return '';const r=C.rewardQuote(S,C.warInfo(S).def?'def':'atk',0);
 return `<div class="rw3"><small>보상</small><span>전리품<b class="n k">+${N(r.g)} G</b></span><span>포로<b class="n">${N(r.cap)}</b></span><span>전공 S<b class="n">×${C.REWV.grade[0][2]}</b></span>${r.streak?`<span>연승<b class="n">${r.streak}</b></span>`:''}<span>자동<b class="n">×${C.AUTOV.rew}</b></span></div>`}
function autoBtn3(){const A=C.autoQuote(S);if(!A)return '';const lb=A.over?'압도':A.p>=1?'우세':A.p<=0?'열세':'승산 '+Math.round(A.p*100)+'%';
 return `<button class="btn au3 ${A.over?'ov':A.p<=0?'bad':''}" data-wauto3="1">자동<small>${lb} · 손실 −${N(A.p>0?A.lostW:A.lostL)}</small></button>`}
function rewBlock3(R){const w=R.rew;if(!w)return R.auto?`<div class="wrw3 lose"><em>자동</em></div>`:'';
 return `<div class="wrw3"><b class="gr g${w.grade}">${w.grade}</b><span><small>전공</small><b class="n">×${w.m}</b></span><span><small>전리품</small><b class="n k">+${N(w.g)} G</b></span><span><small>포로</small><b class="n">${N(w.cap)}</b></span>${w.gear?`<span><small>장비</small><b>${w.gear}</b></span>`:''}${w.stone?`<span><small>마석</small><b class="n k">+${N(w.stone)}</b></span>`:''}${w.rel?`<span><small>영물</small><b>${w.rel} +1</b></span>`:''}${w.streak>1?`<span><small>연승</small><b class="n">${w.streak}</b></span>`:''}${R.auto?'<em>자동</em>':''}</div>`}
function bind3zx(on,res){
 on('[data-duel]',b=>{const a=b.dataset.duel;
  if(a==='ask'){dp={t:'duel',s:'lord',a:'sure'};draw();return}
  if(a==='call'){if(C.duelStart(S,'lord')){S.duel.c0=1;dp=null;cut=duelCut('lord');save()}draw();return}
  if(a==='fight'){const q0=C.duelQuote(S),r=C.duelFight(S);if(!r.ok){toast=r.msg;draw();return}dp=null;cut=duelResCut(r,q0);if(S.over)modal='settle';
   {const X=typeof SND==='function'&&SND();if(X)try{X.play(r.win?'unlock':'thud')}catch(e){}}save();draw()}});
 on('[data-wauto3]',()=>{if(typeof WMX!=='undefined'&&WMX&&!wm4Test&&C.warReal(S)&&S.stage===1&&!S.pending){const R=C.campRoad(S);if(!R.open){wmLv=null;wmSel=R.first;cur='world';dp=null;toast='관문이 닫혀 있다';draw();return}}
  const R=C.autoWar(S);if(R.ok){wrep=R;cur='war';dp={t:'wres'};save();draw()}else res(R)});
}

/* ── 12/23 v=1242a：재화・용광로（강화）。企画_資源と強化と建築.md ──
   ユーザー「이 게임에서 히로인은 재화인거, 다른 자원들 … 장비 강화 등등 건축 등」
   「재화들이 전부 히로인을 추출해서 하는거네,,,」「그 용광로가 장비 강화할떄 히로인의 몸에 마석과 재료를 넣어서 같이 녹여서 강화하는 설정임」「CG도 있고」「재화도 다양하게 하고」
   「그 준비시키는거랑 항문에 넣는거 있건데 그것도 보이게」。
   강화＝용광로：그릇（히로인 1 마리）の体に 마석 と 재료 を詰めて一緒に溶かす。絵は その子の 제련 CG 5 枚（약 → 채움 → 준비 → 투입 → 용광로）。
   5 枚は 窓の左に いつも並べる（段の列）。待っている間は 약〜투입 を順に見せ、투입 を押すと 5 枚を順に流して 結果を出す。
   窓：재화（V3P.res3・上の帯の 금화 を押す）／강화（V3P.enh・아이템 と 제철소 から）。건축 は次の版。
   できない事は作らない：押せない物を置かない。足りなければ押した時に「○○ 부족 (持ち / 要る)」。小さい 그릇 にも詰められる（失敗の率が先に見える）。
   絵：재화 の印は線の記号（仮）。素材リクエスト 束 O が届いたら hudPic 式に替える。 */
Object.assign(IC,{
 ore:'<path d="M4 15l3-7 5-3 6 4 2 7-4 4H8z"/><path d="M7 8l4 5 7-4M11 13l-3 7M11 13l5 7"/>',
 stone:'<path d="M12 3l5 8-5 10-5-10z"/><path d="M7 11h10M12 3v18"/>',
 meat:'<circle cx="14.6" cy="9.4" r="5.4"/><path d="M12 8.6c.5-1.4 1.7-2.3 3.1-2.5M10.8 13.2l-3.4 3.4"/><circle cx="5.7" cy="16.5" r="1.5"/><circle cx="7.5" cy="18.3" r="1.5"/>',
 relic:'<path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z"/>',
 hero:'<circle cx="12" cy="7.5" r="3.5"/><path d="M5 21c0-5 3-8 7-8s7 3 7 8"/>'});
if(typeof POPSND==='object'){POPSND.enh=['anvil'];POPSND.res3=['coin']}
let enFx=null,enV=null,enRot=0,enSt=1,enPin=0,enRc={st:'stone',po:'',mx:'fast'};
const gearAll=()=>[...S.items.filter(x=>x.k==='gear').map(it=>({it,who:''})),...S.dorm.flatMap(u=>Object.values(u.gear||{}).map(it=>({it,who:u.nm})))];
const relUse=k=>{const L=[];Object.entries(C.ENHV.slot).forEach(([sl,[a,b]])=>{const t=[a===k?'+5':'',b===k?'+10':''].filter(Boolean).join(' · ');if(t)L.push(C.GSLOT[sl]+' '+t)});return L.join(' / ')};
const rchip=([l,v,c])=>`<span>${l}${v!=null&&v!==''?`<b class="n ${c||''}">${v}</b>`:''}</span>`;
/* 제련 CG：その子の 5 枚。群れの 그릇 は その等級に居る子から 1 人。段の札＝약 → 채움（항문 に詰める）→ 준비 → 투입 → 용광로 */
const SMT=[['FX0p_potion','약'],['FX0h2_beads','채움'],['FX0b_sealed','준비'],['FX2_before','투입'],['FX2_in','용광로']];
const smSeq=id=>id?seqCG(id,['smelting'],0):[];
const smStages=id=>{const Q=smSeq(id);return SMT.map(([c,nm],i)=>({i,nm,p:Q.find(p=>p.indexOf(c)>=0)||''})).filter(x=>x.p)};
function smFace(V){if(!V)return'';if(!V.bulk)return V.id;const MX=C.penMix(S,GD,V.t),ids=Object.keys(MX).filter(k=>MX[k]>0&&smSeq(k).length).sort((a,b)=>MX[b]-MX[a]);return ids.length?ids[enRot%ids.length]:(smSeq('generic').length?'generic':'')}
const failC=p=>p<=0?'k':p<=.3?'y':'r',pct=p=>Math.round(p*100)+'%';
/* 재화 の窓：持ち・どこで増える・何に使う */
V3P.res3=()=>{const X=C.resRows(S),mN=k=>(X.mat.find(m=>m.k===k)||{n:0}).n,lv=C.levyQuote(S),cap=C.enhCap(S),q=C.resQuote(S),Z=C.zari(S),key=`<i class="rsky">${dunKey}${CFG.titles[1]}</i>`;
 const ART={stone:'it_stone',liq:'it_liquor',milk:'it_milk',dish:'it_dish'},row=(k,nm,sub,stock,ins,outs,go)=>`<div class="rsw">${ART[k]?`<span class="rsi pic">${itp(ART[k],40)}</span>`:`<span class="rsi">${ic(k,22)}</span>`}<span class="rsn"><b>${nm}</b><small>${sub}</small></span><b class="rsv n">${stock}</b><div class="rsc"><small>획득</small>${ins.map(rchip).join('')}</div><div class="rsc out"><small>사용</small>${outs.map(rchip).join('')}</div>${go?`<button class="b3i" ${go[1]}>${go[0]}</button>`:'<i></i>'}</div>`;
 const rows=[
  row('hero','히로인',`소모품 ${N(X.hero.o)} · 범용 ${N(X.hero.r)}`,N(X.hero.o+X.hero.r),[['약탈',Z.rs],['공출',lv.n?`월 +${N(lv.n)}`:key,'k'],['포로']],[['그릇'],['도축'],['소환']],['가축 우리','data-pp="bulk"']),
  row('stone','마석',`조각 ${N(Math.floor(mN('shard')))} · 정석 ${N(Math.floor(mN('pure')))}`,N(X.stone),[['광맥',X.month.stone?`월 +${N(X.month.stone)}`:key,'k'],['전리품'],['암시장',N(Math.round(CFG.stonePrice*.9))+' G']],[['강화'],['요리'],['마력 훈련']],['조제','data-pp="mix"']),
  row('ore','광석','노동 · 광산',N(X.ore),[['노동'],['광산',X.month.ore?`월 +${N(X.month.ore)}`:key,'k']],[['제작',N(C.RESV.craft)],['강화']],['제철소','data-pp="rm::13"']),
  row('meat','고기','병영 · 주방',N(X.meat)+' kg',[['도축',`+${C.BULKKG.o} kg`]],[['병영'],['요리']],['도축장','data-pp="rm::12"']),
  row('dish','접시',`조리대 ${X.cook.n} / ${X.cook.cap}`,N(X.dish.n)+'접시',[['요리','방식 '+Object.keys(C.COOKV.way).length]],[['판매',X.dish.g?N(X.dish.g)+' G':'','k'],...poUse('dish')],['주방','data-pp="rm:cook:11"']),
  row('liq','술',`독 ${X.brew.n} / ${X.brew.cap}`,N(X.liq.n)+'병',[['담그기',`${C.BREWV.bot.o}~${C.BREWV.bot.g}병`],['암시장']],[['부대','전력 ×1.1'],['판매',X.liq.g?N(X.liq.g)+' G':'','k'],...poUse('liq')],['술 창고','data-pp="rm:brew:11"']),
  row('milk','젖',`착유기 ${X.milk.n} / ${X.milk.cap}`,X.milk.L+' L',[['착유']],[['납품',X.milk.g?'+'+N(X.milk.g)+' G':'매일','k'],...poUse('milk')],['농장','data-pp="rm:milk:16"']),
  row('drop','애액',`채취기 ${X.juice.rig} / ${X.juice.cap}`,N(X.juice.n)+'병',[['채취',X.juice.last?'+'+X.juice.last+'병':'']],[['조제',C.JUICEV.mix+'병'],['판매',X.juice.g?'+'+N(X.juice.g)+' G':'','k'],...poUse('juice')],['채취','data-pp="jc"'])].join('');
 const rel=X.relic.map(r=>`<div class="rsl ${r.on||r.n>0?'':'off'}"><span class="rsi">${ic('relic',20)}</span><b>${r.nm}</b>${r.on?`<b class="rsv n">${N(r.n)}</b><em class="n k">월 +${r.m}</em>`:r.n>0?`<b class="rsv n">${N(r.n)}</b><em class="rsk2">${dunKey}${CFG.titles[r.t]}</em>`:`<span class="rsk">${dunKey}<b>${CFG.titles[r.t]}</b></span>`}<small>${r.at}</small><u>${relUse(r.k)}</u></div>`).join('');
 return box3(`<div class="rs3">${xbtn('data-pp=""')}<div class="wkh"><h1>재화</h1><span class="n">${ic('coin',14)} ${N(S.gold)} G</span><span class="sp"></span><button class="b3i" data-pp="enh">강화 · 상한 +${cap}</button></div>
  <div class="rsL">${rows}</div>
  ${resMat(X)}
  <h4 class="h4">영물<span class="n">${q.sum?`월 +${N(q.sum)}`:''}</span></h4><div class="rsR">${rel}</div></div>`,'dub3 rsb3')};
/* 강화 の窓（용광로）：左＝그릇 の 제련 CG（大きい 1 枚＋段の列 5 枚）と装備の段、右＝値（필요／보유）・그릇 の列・押し物。下に 持っている装備の列 */
function enPick(L,stone){/* 既定の 그릇：실패 0% で一番小さい物（同じなら 群れ）。無ければ 率の一番低い物。네임드・초월 は 自分では選ばない */
 const c=L.filter(x=>x.bulk||x.x===1),bf=(p,q)=>(q.bulk?1:0)-(p.bulk?1:0);if(!c.length)return L[0]?String(L[0].v):null;
 const a=c.filter(x=>x.hold>=stone).sort((p,q)=>p.hold-q.hold||bf(p,q))[0]||c.slice().sort((p,q)=>q.hold-p.hold||bf(p,q))[0];return String(a.v)}
V3P.enh=()=>{const G=gearAll();if(dp.s&&dp.s[0]==='#'){const g=G[+dp.s.slice(1)];dp.s=g?String(g.it.i):''}/* 検査用：enh:#2 ＝ 3 番目の装備 */
 let Q=dp.s?C.enhQuote(S,+dp.s,null):null;if(!Q&&G.length){dp.s=String(G[0].it.i);Q=C.enhQuote(S,+dp.s,null)}
 const lv=C.facLv(S,'smith'),X=C.resRows(S),cap0=C.enhCap(S),nc=C.ENHV.cap[Math.min(C.ENHV.cap.length-1,lv+1)],
  stock=`<div class="enS"><span>${ic('stone',15)}마석<b class="n">${N(X.stone)}</b></span><span>${ic('ore',15)}광석<b class="n">${N(X.ore)}</b></span></div>`,
  up3=cap0<C.ENHV.max?`<button class="btn" data-facup="smith">증축<small class="n">상한 +${nc} · ${N(C.facCost(S,'smith'))} G</small></button>`:'',
  mk=`<button class="btn" data-craft="1">제작<small class="n">광석 ${N(C.RESV.craft)}</small></button>`;
 if(!Q)return box3(`<div class="en3 none">${xbtn('data-pp=""')}<div class="enR"><div class="wkh"><h1>강화</h1><span class="n">제철소 Lv ${lv}</span><span class="n">상한 +${cap0}</span></div>${stock}
   <p class="zemp">장비 없음</p><div class="row3">${up3}<i class="sp"></i>${mk}</div></div></div>`,'dub3 enb3');
 const it=Q.it,up=it.up||0,cap=Q.cap,who=(G.find(g=>g.it.i===it.i)||{}).who,fx=enFx&&enFx.i===it.i&&Date.now()-enFx.at<9000?enFx:null,L=C.vesselList(S);
 if(!Q.max){const q1=C.enhQuote(S,it.i,null,enRc);if(enV==null||!C.vesselOf(S,enV))enV=enPick(L,q1.load);Q=C.enhQuote(S,it.i,enV,enRc)}
 const V=Q.V,face=fx?fx.face:smFace(V),ST=face?smStages(face):[],end=!!fx&&fx.k>=fx.seq.length-1,
  cur=fx?(ST.find(x=>x.i===fx.seq[fx.k])||ST[ST.length-1]):(ST.find(x=>x.i===enSt)||ST.find(x=>x.i===3)||ST[0]),pic=cur?cur.p:'';
 const pips=Array.from({length:C.ENHV.max},(_,i)=>`<i class="${i<up?'on':''}${i===4||i===9?' brk':''}${i===up&&!Q.max?' nx':''}${i>=cap?' ov':''}"></i>`).join('');
 const need=(k,nm,n,have,cls)=>`<p class="${have<n?'lack':''} ${cls||''}"><span>${ic(k,16)}${nm}</span><b class="n">${N(n)}</b><em class="n">${N(Math.floor(have))}</em></p>`;
 let body;
 if(Q.max)body=`<h4 class="h4">강화 <b class="n">+${C.ENHV.max}</b><em class="bd3 k">끝</em></h4><div class="enV"><small>${C.GSLOT[it.sl]}</small><b class="n k">+${it.v}</b></div><div class="row3">${up3}<i class="sp"></i>${mk}</div>`;
 else{const nm='강화',h=Q.have,FV=C.FORGEV,mN=k=>Math.floor((X.mat.find(m=>m.k===k)||{n:0}).n),
   fxT=o=>[o.load&&o.load!==1?`부담 ×${o.load}`:'',o.gx&&o.gx!==1?`상승 ×${o.gx}`:'',o.fx?`실패 ×${o.fx}`:'',o.fa?`실패 +${Math.round(o.fa*100)}%`:'',o.hx?`용량 ×${o.hx}`:'',o.ox?`광석 ×${o.ox}`:''].filter(Boolean).join(' · ')||'기준',
   rcB=(k,v,o,have)=>`<button class="${(Q.rc[k]||'')===v?'on':''}" data-enrc="${k}:${v}"><b>${o.nm}</b>${have!=null?`<i class="n ${have<1?'lack':''}">${N(have)}</i>`:''}<em class="n">${fxT(o)}</em></button>`,
   rcH=`<div class="enRc"><div><small>마석</small><span>${rcB('st','shard',FV.st.shard,mN('shard'))}${rcB('st','stone',FV.st.stone,X.stone)}${rcB('st','pure',FV.st.pure,mN('pure'))}</span></div>
    <div><small>물약</small><span>${rcB('po','',{nm:'없음'},null)}${['calm','wake','relax'].map(k=>rcB('po',k,FV.po[k],mN(k))).join('')}</span></div>
    <div><small>섞기</small><span>${['fast','circ','slow'].map(k=>rcB('mx',k,FV.mx[k],null)).join('')}</span></div></div>`;
  const vt=x=>{const p=(C.enhQuote(S,it.i,x.v,enRc)||{}).fail||0,on=String(x.v)===String(enV);return x.bulk
    ?`<button class="evt ${on?'on':''}" data-env="${x.v}"><i class="gr ${CFG.tier[x.t].cl}"></i><b>${YN[x.t]}</b><small class="n">×${N(x.n)}</small><span class="n">용량 ${x.hold}</span><em class="n ${failC(p)}"><u>실패</u>${pct(p)}</em></button>`
    :`<button class="evt u ${on?'on':''}" data-env="${x.v}"><img src="${P(x.id)}" alt="" loading="lazy"><i class="gr ${CFG.tier[x.t].cl}"></i><b>${x.nm}</b><span class="n">용량 ${x.hold}${x.x>1?`<i class="k">×${x.x}</i>`:''}</span><em class="n ${failC(p)}"><u>실패</u>${pct(p)}</em></button>`};
  body=`<h4 class="h4">${nm} <b class="n">+${Q.n}</b>${Q.brk?'<em class="bd3 y">담금질</em>':''}${Q.over?`<em class="bd3 r">무리 ×${Q.x}</em>`:''}${Q.free?'<em class="bd3 k">무료</em>':''}</h4>
   <div class="enC"><p class="hd"><span></span><b>필요</b><em>보유</em></p>${V?need('hero','그릇 · '+(V.bulk?YN[V.t]:V.nm),1,V.n,'vic'):`<p class="lack vic"><span>${ic('hero',16)}그릇</span><b class="n">1</b><em class="n">0</em></p>`}${need(MIC[Q.rc.st]||'stone',Q.stNm,Q.stone,h.stone)}${Q.po?need('flask',Q.po.nm,1,Q.po.have):''}${need('ore','광석',Q.ore,h.ore)}${Q.rel?`<p class="${Q.rel.miss?'lack':''} rel"><span>${ic('relic',16)}${Q.rel.nm}${Q.rel.miss?`<u class="n">마석 +${Q.rel.alt}</u>`:''}</span><b class="n">${Q.rel.n}</b><em class="n">${N(Q.rel.have)}</em></p>`:''}</div>
   <h4 class="h4 sm">배합<span class="n">상승 ×${Q.gx}</span></h4>${rcH}
   <h4 class="h4 sm">그릇<span class="n">부담 ${Q.load}${V?' / 용량 '+Q.hold:''}</span></h4><div class="enVs">${L.map(vt).join('')||'<i class="none3">—</i>'}</div>
   <div class="enV"><small>${C.GSLOT[it.sl]}</small><b class="n">+${it.v}</b><i>→</i><b class="n k">+${Q.v1}</b><em class="n">+${Q.d}</em>${V?`<span class="enf ${failC(Q.fail)}"><small>실패</small><b class="n">${pct(Q.fail)}</b></span>`:''}</div>
   <div class="row3">${Q.over?up3:''}<i class="sp"></i><button class="btn m" data-enh="${it.i}">투입<small class="n">${nm} +${Q.n}${V?`<i class="enbf ${failC(Q.fail)}">실패 ${pct(Q.fail)}</i>`:''}</small></button></div>`}
 return box3(`<div class="en3 ${fx?'fx'+(end?' hit':'')+(fx.brk?' brk':'')+(fx.fail?' bad':''):''}" data-k="en${fx?fx.at:0}">${xbtn('data-pp=""')}
  <div class="enLw"><div class="enL ${pic?'cg':''}"><img class="s${cur?cur.i%2:0} p${cur?cur.i:9}" src="${pic||NPCI(HEADIMG.smith)}" alt="">${cur?`<span class="enT">${cur.nm}</span>`:''}${end?`<span class="enF n">${fx.fail?'실패':'+'+fx.d}</span>`:''}</div>
   <div class="enNb"><span class="enNm"><small>${C.GSLOT[it.sl]}${who?' · '+who:''}${it.by?' · '+it.by:''}</small><b>${it.nm}</b></span><span class="enU n">+${up}</span><div class="enPw"><div class="enP">${pips}</div><em class="n">상한 +${cap}</em></div></div>
   ${ST.length>1?`<div class="enSq">${ST.map(x=>`<button class="${cur&&x.i===cur.i?'on':''}" data-enst="${x.i}"><img src="${x.p}" alt=""><small>${x.nm}</small></button>`).join('')}</div>`:''}</div>
  <div class="enR"><div class="wkh"><h1>강화</h1><span class="n">제철소 Lv ${lv}</span><span class="sp"></span><button class="b3i" data-pp="mix">조제</button><button class="b3i" data-pp="res3">재화</button></div><div class="enG top">${G.map(g=>`<button class="${g.it.i===it.i?'on':''}" data-pp="enh:${g.it.i}"><small>${g.who?C.GSLOT[g.it.sl]+' · '+g.who:g.it.nm}</small><b class="n">+${g.it.v}</b><em class="n">+${g.it.up||0}</em></button>`).join('')}<button class="egm" data-craft="1"><small>제작</small><b class="n">${ic('ore',13)} ${N(C.RESV.craft)}</b></button></div>${stock}
   ${body}
   </div></div>`,'dub3 enb3')};
/* 上の帯の 금화 ＝ 재화 の窓の入口 */
{const top0zy=top;top=function(){return top0zy().replace(/<div class="t3 gold">([\s\S]*?)<\/div>/,(m,a)=>`<button class="t3 gold" data-pp="res3" title="재화">${a}</button><button class="t3 res2" data-pp="res3" title="재화"><span>${ic('stone',14)}<small>마석</small><b class="n">${N(C.stoneN(S))}</b></span><span>${ic('ore',14)}<small>광석</small><b class="n">${N(S.ore||0)}</b></span></button>`)}}
/* 제철소 の部屋：作った装備の列を 강화 の入口に。마석・광석 の持ちと 제작 */
if(typeof V3P.rm==='function'){const rm0zy=V3P.rm;V3P.rm=()=>{let h=rm0zy();const R=ROOM3[dp.a];if(!R||R.ex!=='smelt')return h;const G=gearAll(),X=C.resRows(S);
 return h.replace(/<h4 class="h4">만든 장비[\s\S]*?<\/div>/,`<h4 class="h4">장비 <span class="n">${G.length}</span><span class="n st3">상한 +${C.enhCap(S)}</span></h4><div class="gear3 gz3">${G.slice(0,8).map(g=>`<button data-pp="enh:${g.it.i}">${g.it.nm}<b class="n k">+${g.it.v}</b>${g.it.up?`<em class="n">+${g.it.up}</em>`:''}</button>`).join('')||'<i class="none3">—</i>'}</div><div class="fz3"><span>${ic('stone',15)}마석<b class="n">${N(X.stone)}</b></span><span>${ic('ore',15)}광석<b class="n">${N(X.ore)}</b></span><i class="sp"></i><button class="btn" data-pp="enh">강화</button><button class="btn" data-craft="1">제작<small class="n">광석 ${N(C.RESV.craft)}</small></button></div>`)}}
/* 투입 の流れ（群れの 그릇）：左の絵を 段の順に流し、最後の 1 枚で 音・閃き・数字。연출 を切っていれば 最後の 1 枚だけ */
function enPlay(fx){clearTimeout(bind3zy._t);const X=typeof SND==='function'&&SND(),snd=a=>{if(X)try{typeof a==='string'?X.play(a):X.seq&&X.seq(a)}catch(e){}},
  hit=()=>{snd(fx.fail?'thud':fx.brk?['thud',['thud',.2],['rare',.46]]:['thud',['thud',.2]]);if(typeof fxFlash==='function'){fxFlash(fx.fail?'':fx.brk?'v':'');setTimeout(()=>fxShake('.en3 .enL'),30)}},
  done=()=>{if(enFx===fx){enFx=null;draw()}};
 if(typeof fxOn==='function'&&!fxOn()||fx.seq.length<2){fx.k=fx.seq.length-1;hit();bind3zy._t=setTimeout(done,1500);return}
 const step=()=>{if(enFx!==fx)return;if(fx.k>=fx.seq.length-1)return done();fx.k++;const last=fx.k>=fx.seq.length-1;if(last)hit();draw();bind3zy._t=setTimeout(step,last?1500:fx.ms)};
 bind3zy._t=setTimeout(step,fx.ms)}
function bind3zy(on,res){
 on('[data-env]',b=>{enV=b.dataset.env;draw()});
 on('[data-enst]',b=>{enSt=+b.dataset.enst;enPin=1;draw()});
 on('[data-enh]',b=>{const i=+b.dataset.enh,q0=C.enhQuote(S,i,enV,enRc),face=q0&&q0.V?smFace(q0.V):'',r=C.enhance(S,i,enV,enRc);
  if(r.ok){enRot++;const ST=face?smStages(face):[],sq=r.fail?ST.filter(x=>x.i<2):ST,use=sq.length?sq:ST.slice(0,1);
   toast=r.fail?`실패 — ${r.who} · ${r.stNm} −${r.lost}`:`강화 — ${r.nm} +${r.n}${r.brk?' · 담금질':''}`;
   if(!r.bulk&&use.length){/* 감옥 の子（名のある 그릇）は その子の場面で見せる：押して進む */
    clearTimeout(bind3zy._t);enFx=null;enV=null;const X=typeof SND==='function'&&SND();if(X)try{X.play('thud')}catch(e){}
    cut={seq:use.map(x=>x.p),img:use[use.length-1].p,tt:use.map(x=>x.nm),lb:'용광로',t:r.fail?'실패':`${r.nm} +${r.n}`,l:[],stamp:'',
     res:r.fail?[['그릇',r.who,'r'],[r.stNm,'−'+N(r.lost),'r'],...(r.shard?[['조각','+'+N(r.shard),'k']]:[])]:[['강화','+'+r.n,'k'],...(r.brk?[['담금질','상승 ×2','k']]:[]),[C.GSLOT[q0.it.sl],`+${r.v0} → +${r.v1}`,'k'],['그릇',r.who,'r'],[r.stNm,'−'+N(r.stone)],...(r.po?[[r.po,'−1']]:[]),['광석','−'+N(r.ore)],...(r.rel?[[r.rel[0],'−'+r.rel[1]]]:[])]}}
   else{if(!r.bulk)enV=null;enFx={i,at:Date.now(),d:r.d,brk:r.brk,fail:r.fail,face,seq:use.length?use.map(x=>x.i):[-1],k:0,ms:430};enPlay(enFx)}}
  res(r)});
 on('[data-craft]',()=>{const r=C.craft(S);if(r.ok){toast=`제작 — ${r.it.nm} +${r.it.v}`;const X=typeof SND==='function'&&SND();if(X)try{X.play('thud')}catch(e){}if(dp&&dp.t==='enh')dp.s=String(r.it.i)}res(r)});
 /* 待っている間：약 → 채움 → 준비 → 투입 を順に見せる（段を押したら止まる）。연출 を切っていれば動かさない */
 if(!bind3zy._iv)bind3zy._iv=setInterval(()=>{if(enPin||enFx||cut||!dp||dp.t!=='enh'||document.hidden||(typeof fxOn==='function'&&!fxOn())||!document.querySelector('.en3 .enSq'))return;enSt=(enSt+1)%4;draw()},2600);
}

/* ── 12/23 夜 v=1243a：생산 — 술 창고・착유・채취。企画_生産.md ──
   ユーザー「술담그는 곳이 없네」「그리고 농장 만들고 히로인들 착유하는거 감옥에 있는 애들은 애액 채취하는것 등도 다 구현해」
   ・술 창고＝주방 の窓の 2 番目の札。左＝その子の 술 담그기 CG（大きい 1 枚＋段の列 6 枚：인삼 → 물림 → 붓기 → 깔때기 → 봉인 → 독）。
     右＝독（置いた日・今の等級・병 × 値・숙성 の棒 7／14／30 日）と 담그기（그릇 を選ぶ → 等級ごとの値が先に見える → 담그기）。
     담그기 を押すと 6 枚を順に流す（群れ＝左の絵で／감옥 の子＝切り場面）。개봉 は場面なし（酒は 독 で終わる＝正本）。
   ・착유＝농장 の窓の 1 番目の札（決まりは 12/21 のまま）。착유기 の枠・1 人ずつの L/일・품질・건강／지능・오늘 の 납품。絵は 束 O-1 待ち（今は 감옥 の絵）。
   ・채취＝감옥 の窓（V3P.jc）。左＝その子の 채취 CG（채취기／얼굴）。右＝채취기 の枠・애액 の持ち・조제（→ 조련약）・납품・걸기。量は体が出す（body の 愛液）。
   できない事は作らない：押せない物を置かない。足りなければ押した時に「○○ 부족 (持ち / 要る)」「○○ 없음 (使い / 全部)」。 */
Object.assign(IC,{
 jar:'<path d="M8.5 3h7M8 6h8M8.6 6C6.4 7.8 5 10.4 5 13.4 5 17.9 7.9 21 12 21s7-3.1 7-7.6c0-3-1.4-5.6-3.6-7.4"/><path d="M5.6 12.5c2.1-1.2 4.2 1.2 6.4 0s4.3-1.2 6.4 0"/>',
 drop:'<path d="M12 3c3.6 4.6 6 7.7 6 11a6 6 0 0 1-12 0c0-3.3 2.4-6.4 6-11z"/><path d="M9.3 14.6a2.8 2.8 0 0 0 2.7 2.6"/>',
 udder:'<path d="M9.5 2.5h5v3.3l2 3.4V20a1.5 1.5 0 0 1-1.5 1.5H9A1.5 1.5 0 0 1 7.5 20V9.2l2-3.4z"/><path d="M7.5 13.4c1.6-1.3 3-.2 4.5 0s2.9-1.3 4.5 0"/>'});
if(typeof POPSND==='object'){POPSND.jc=['chain']}
if(typeof CUTSND==='object'&&CUTSND.unshift)CUTSND.unshift([/술 창고/,['pot',['bubble',.4],['bottle',.9]]]);
const itp=(n,z)=>`<i class="itp" style="background-image:url(cg/x_item/${n}.webp);width:${z}px;height:${z}px"></i>`;
const pdSnd=a=>{const X=typeof SND==='function'&&SND();if(X)try{typeof a==='string'?X.play(a):X.seq&&X.seq(a)}catch(e){}};
let pdTab={11:'cook',16:'milk'},brV=null,brSt=0,brPin=0,brRot=0,brJf=null,brFx=null,jcSel=null,jcView=0;
/* 술 담그기 CG：その子の 6 枚。群れの 그릇 は その等級に居る子から 1 人 */
const LQT=[['L0a_anal','인삼'],['L0b_mouth','물림'],['L0c_fill','붓기'],['L0c2a','깔때기'],['L0s_sealed','봉인'],['L2_jarfin','독']];
const lqStages=id=>id?LQT.map(([c,nm],i)=>({i,nm,p:codeCG(id,[c])})).filter(x=>x.p):[];
function lqFace(V){if(!V)return'';if(!V.bulk)return lqStages(V.id).length?V.id:'';const MX=C.penMix(S,GD,V.t),ids=Object.keys(MX).filter(k=>MX[k]>0&&lqStages(k).length>=5).sort((a,b)=>MX[b]-MX[a]);return ids.length?ids[brRot%ids.length]:(lqStages('generic').length?'generic':'')}
/* 既定の 그릇：群れの一番下の等級。群れが無ければ 감옥 の一番安い子。네임드・초월 は自分では選ばない */
function brPick(L){const b=L.filter(x=>x.bulk)[0];if(b)return String(b.v);const u=L.filter(x=>!x.bulk&&x.t!=='b'&&x.t!=='g').sort((p,q)=>C.value(p.u)-C.value(q.u))[0];return u?String(u.v):null}
const pdTabs=(id,tab)=>{const J=C.brewOf(S),M=C.milkList(S),D=id===11?[['cook','요리',''],['brew','술 창고',`${J.length} / ${C.brewCap(S)}`]]:[['milk','착유',`${M.length} / ${C.milkCap(S)}`],['rent','대여','']];
 return `<div class="pdT">${D.map(([k,n,v])=>`<button class="${tab===k?'on':''}" data-pdt="${id}:${k}">${n}${v&&tab!==k?`<i class="n">${v}</i>`:''}</button>`).join('')}</div>`};
const pdWrap=(left,right)=>box3(`<div class="r3L pdL">${left}</div><div class="r3R pdR">${xbtn('data-pp=""')}${right}</div>`,'room3 pd3'+(pdSc?' sc':''));
const pdLeft=(pic,tag,sq,np,k,kind)=>`<div class="pdPic ${kind||''}" style="--pb:url('${pic}')"><img class="s${(k||0)%2} p${k||0}" src="${pic}" alt="">${tag?`<span class="enT">${tag}</span>`:''}</div>${sq||''}<div class="pdNp">${np}</div>`;
const gradeC=nm=>({'묵은 술':'g4','익은 술':'g3','햇술':'g2','풋술':'g1'})[nm]||'g1';
const qC=q=>q>=1?'q5':q>=.8?'q4':q>=.6?'q3':q>=.4?'q2':'q1';
/* 생산 의뢰（모유・애액・술）の札：作っている窓の中と 납품 주문 の窓の両方に出す。모유＝수락 すると その週の젖が回る／애액・술＝납품 で渡す */
const poIc=k=>k==='milk'?itp('it_milk',34):k==='liq'?itp('it_liquor',34):k==='dish'?itp('it_dish',34):`<i class="poI">${ic(k==='pot'?'flask':'drop',18)}</i>`;
function poCard(Q){const o=Q.o,O=Q.O,have=O.kind==='milk'?o.got:Math.min(Q.have,o.q),pc=Math.min(100,have/o.q*100),
  act=o.done?'<em class="bd3 k">완료</em>':Q.lock?`<span class="rsky">${dunKey}${Q.lock.replace(' 필요','')}</span>`:O.kind==='milk'?(o.on?`<em class="poOn">납품 중</em><button class="b3i q" data-pord="${Q.i}">중지</button>`:`<button class="b3i" data-pord="${Q.i}">수락</button>`):`<button class="b3i ${Q.have>=o.q?'go':''}" data-pord="${Q.i}">납품</button>`;
 return `<div class="po ${o.done?'done':''} ${o.on&&!o.done?'on':''}">${poIc(O.kind)}<span class="poN"><b>${O.nm}</b><small>${O.who}${(Q.cond||O.cond)?' · '+(Q.cond||O.cond):''}</small></span><span class="poQ n ${!o.done&&O.kind!=='milk'&&Q.have<o.q?'lack':''}"><b>${have}</b> / ${o.q}${O.unit==='L'?' L':O.unit}</span><span class="poG n">+${N(Q.est)} G</span><small class="poD n">${o.done?'':'D-'+Q.left}</small><span class="poA">${act}</span><i class="poB"><i style="width:${pc}%"></i></i></div>`}
const poList=kind=>C.pordBoard(S).L.map((o,i)=>C.pordQuote(S,i)).filter(Q=>!kind||Q.O.kind===kind);
const poStrip=kind=>{const L=poList(kind);return L.length?`<div class="poS n${L.length}">${L.map(poCard).join('')}</div>`:''};
/* 재화 の窓の「사용」に足す札：その品を求める 의뢰 が今週あれば 「의뢰 +N G」 */
const poUse=kind=>poList(kind).filter(Q=>!Q.o.done).slice(0,1).map(Q=>['의뢰','+'+N(Q.est)+' G','k']);
function poAll(){const L=poList();return L.length?`<div class="sec poSec" style="margin-top:14px"><div class="hd"><h1 style="font-size:16px">생산 의뢰</h1><span class="d">모유 · 애액 · 술 · 요리 · 물약</span><span class="n d">새 의뢰까지 ${L[0].left}일</span></div><div class="poS n1">${L.map(poCard).join('')}</div></div>`:''}
/* ── 술 창고 ── */
function brewWin(T){const R=ROOM3[11],lv=C.facLv(S,'cook'),J=C.brewOf(S),cap=C.brewCap(S),top=C.brewTop(S),L=C.vesselList(S),AGE=C.BREWV.age,
  topA=AGE[3-top]||AGE[2],liqN=S.items.filter(x=>x.k==='liq').length;
 if(brV==null||!C.vesselOf(S,brV))brV=brPick(L);
 if(brJf!=null&&!J.find(j=>j.i===brJf))brJf=null;
 const Q=brV!=null?C.brewQuote(S,brV):null,V=Q&&Q.V,fj=brJf!=null?J.find(j=>j.i===brJf):null,
  face=brFx?brFx.face:fj?(fj.face||''):lqFace(V),ST=lqStages(face),
  cur=brFx?(ST.find(x=>x.i===brFx.seq[brFx.k])||ST[ST.length-1]):fj?ST[ST.length-1]:(ST.find(x=>x.i===brSt)||ST[0]),
  pic=cur?cur.p:fj&&fj.id?P(fj.id):V&&!V.bulk?jimg(V.u):NPCI(HEADIMG.cook),
  sq=ST.length>1?`<div class="enSq pdSq c${ST.length}">${ST.map(x=>`<button class="${cur&&x.i===cur.i?'on':''}" data-brst="${x.i}"><img src="${x.p}" alt="" loading="lazy"><small>${x.nm}</small></button>`).join('')}</div>`:'',
  nx=lv<10?C.facLv(S,'cook')+1:0,nxT=nx>=5&&lv<5?'묵은 술':nx>=3&&lv<3?'익은 술':'',
  np=`<img src="${NPCI(HEADIMG.cook)}" alt=""><span class="pdNn"><small>${R.who}</small><b>주방<i class="n">Lv ${lv}</i></b></span>${nx?`<button class="b3i" data-facup="cook"><b>증축</b><small class="n">${nxT?nxT+' · ':''}${cap<C.BREWV.max?'독 +1 · ':''}${N(C.facCost(S,'cook'))} G</small></button>`:''}`;
 const rC=p=>p>=.2?'r':p>=.1?'y':'k',rP=p=>Math.round(p*100)+'%';
 const jar=j=>{const f=C.brewInfo(S,j),p=codeCG(j.face||'',['L2_jarfin'])||(j.id?P(j.id):'');
  if(f.bad)return `<div class="brj bad ${fj===j?'on':''}"><button class="brjP" data-brj="${j.i}">${p?`<img src="${p}" alt="" loading="lazy">`:ic('jar',26)}<i class="gr ${CFG.tier[j.t].cl}"></i></button>
   <div class="brjB"><p class="brjN"><b>${j.nm}</b><small class="n">${f.d}일</small><em class="brjX n"><i class="bd3 r">상함</i></em></p><p class="brjG"><strong>상한 술</strong><span class="n">0병</span><em class="n">0 G</em></p>
    <div class="brBar"><i style="width:${Math.min(100,f.d/f.th[2]*100)}%"></i></div></div>
   <button class="b3i" data-bropen="${j.i}">비우기</button></div>`;
  return `<div class="brj ${f.capped?'full':''} ${fj===j?'on':''}"><button class="brjP" data-brj="${j.i}">${p?`<img src="${p}" alt="" loading="lazy">`:ic('jar',26)}<i class="gr ${CFG.tier[j.t].cl}"></i></button>
   <div class="brjB"><p class="brjN"><b>${j.nm}</b><small class="n">${f.d}일</small>${f.risk>=.005?`<small class="n brjR ${rC(f.risk)}">실패 ${rP(f.risk)}</small>`:''}<em class="brjX n">${f.next?`${f.nextNm} D-${f.left}`:'<i class="bd3 k">완숙</i>'}</em></p><p class="brjG"><strong class="${gradeC(f.nm)}">${f.nm}</strong><span class="n">${f.bot}병</span><span class="n brjE">침출 ${Math.round(f.e*100)}%</span><em class="n">${N(f.sum)} G</em></p>
    <div class="brBar ${gradeC(f.nm)}"><i style="width:${Math.min(100,f.d/f.th[2]*100)}%"></i>${f.th.map((d,i)=>`<u class="${i<top?'':'off'}${f.d>=d&&i<top?' on':''}" style="left:${d/f.th[2]*100}%"></u>`).join('')}</div></div>
   <button class="b3i" data-bropen="${j.i}">개봉</button></div>`};
 const vt=x=>{const q=C.brewQuote(S,x.v),on=String(x.v)===String(brV)&&!fj,g=q.topG*q.bot;return x.bulk
   ?`<button class="evt ${on?'on':''}" data-brv="${x.v}"><i class="gr ${CFG.tier[x.t].cl}"></i><b>${YN[x.t]}<s class="n">×${N(x.n)}</s></b><small class="n brR ${rC(q.risk)}">실패 ${rP(q.risk)}</small><span class="n">${q.bot}병 · ${q.topD}일</span><em class="n k">${N(g)} G</em></button>`
   :`<button class="evt u ${on?'on':''}" data-brv="${x.v}"><img src="${P(x.id)}" alt="" loading="lazy"><i class="gr ${CFG.tier[x.t].cl}"></i><b>${x.nm}</b><small class="n brR ${rC(q.risk)}">실패 ${rP(q.risk)}</small><span class="n">${q.bot}병 · ${q.topD}일</span><em class="n k">${N(g)} G</em></button>`};
 const need=(k,nm,n,have)=>`<span class="pdn ${have<n?'lack':''}">${ic(k,15)}<small>${nm}</small><b class="n">${N(Math.floor(have))}</b><em class="n">/ ${N(n)}</em></span>`;
 const BRS=['담금','침출 50%','침출 90%','숙성 90일'],fI=fj?C.brewInfo(S,fj):null,
  LR=fI?[0,1,2,3].map(k=>{const a=AGE[3-k];return{k,d:k?fI.th[k-1]:0,nm:a[1],g:a[2],sum:fI.bad?0:a[2]*fj.bot,on:k<=top,hit:fI.d>=(k?fI.th[k-1]:0)}}):Q?Q.rows:null,
  RK=fI?(fI.bad?null:{p:fI.risk,e:null}):Q?{p:Q.risk,e:Q.riskE}:null,
  SC=fI?{kg:fI.kg,ff:fI.ff,empty:fI.em,indiv:!fj.bulk,thE:null,th:fI.th}:Q?Q.sci:null,
  sci=SC&&SC.kg?`<div class="brS"><span><small>무게</small><b class="n">${SC.kg} kg</b></span><span><small>지방</small><b class="n">${Math.round(SC.ff*100)}%</b></span><span class="${SC.empty?'ok':SC.indiv?'lack':''}"><small>속</small><b>${SC.empty?'비움':'그대로'}</b>${SC.thE?`<em class="n">+${SC.th[1]-SC.thE[1]}일</em>`:''}</span>${fI?`<span class="k"><small>침출</small><b class="n">${Math.round(fI.e*100)}%</b></span>`:''}${RK?`<span class="f${rC(RK.p)}"><small>실패</small><b class="n">${rP(RK.p)}</b>${RK.e!=null?`<em class="n">비움 ${rP(RK.e)}</em>`:''}</span>`:fI&&fI.bad?'<span class="fr"><small>독</small><b>상함</b></span>':''}</div>`:'',
  lad=LR?`${sci}<div class="brQ">${LR.map(r=>`<div class="${r.on?'':'off'}${r.k===top?' cap':''}${fI&&!fI.bad&&r.k===fI.k?' now':''}"><small class="n">${r.k?r.d+'일':'0일'}</small><b class="${gradeC(r.nm)}">${r.nm}</b><i class="n">${BRS[r.k]}</i>${r.on?`<span class="n">${N(r.sum)} G</span>`:`<span class="rsky">${dunKey}Lv ${r.k>=3?5:3}</span>`}</div>`).join('')}</div>`:'';
 return pdWrap(pdLeft(pic,cur?(fj?`${fI.bad?'상함':'독'} · ${fI.d}일`:cur.nm):'',sq,np,cur?cur.i:0,cur?'lq':''),
  `${T}<div class="pdH"><h1>술 창고</h1><span class="n">독 ${J.length} / ${cap}</span><span class="n">상한 ${topA[1]}</span><span class="sp"></span><span class="pdSt">${itp('it_liquor',30)}술<b class="n">${N(liqN)}</b></span></div>
   ${poStrip('liq')}
   <div class="brJ">${J.map(jar).join('')}${Array.from({length:Math.max(0,cap-J.length)},()=>`<div class="brj empty">${ic('jar',22)}<span>빈 독</span></div>`).join('')}</div>
   <h4 class="h4 pdh">담그기<span class="n">${Q?`${V.bulk?YN[V.t]:V.nm} · ${Q.bot}병`:''}</span></h4>
   <div class="enVs brVs">${L.map(vt).join('')||'<i class="none3">—</i>'}</div>
   ${lad}
   <div class="pdGo"><div class="pdNd">${need('hero',V?(V.bulk?YN[V.t]:V.nm):'그릇',1,V?V.n:0)}${need('coin','밑술',C.BREWV.base,S.gold)}${need('jar','빈 독',1,cap-J.length)}</div>
    <button class="btn m" data-brew="1">담그기<small class="n">${Q?`${Q.topNm} ${Q.bot}병 · D-${Q.topD} · 실패 ${rP(Q.risk)}`:''}</small></button></div>`)}
function brPlay(fx){clearTimeout(bind3zz._t);const done=()=>{if(brFx===fx){brFx=null;draw()}};
 if(typeof fxOn==='function'&&!fxOn()||fx.seq.length<2){fx.k=fx.seq.length-1;pdSnd('bottle');bind3zz._t=setTimeout(done,1300);return}
 const step=()=>{if(brFx!==fx)return;if(fx.k>=fx.seq.length-1)return done();fx.k++;const last=fx.k>=fx.seq.length-1;if(last)pdSnd(['bubble',['bottle',.3]]);draw();bind3zz._t=setTimeout(step,last?1500:fx.ms)};
 pdSnd('pot');bind3zz._t=setTimeout(step,fx.ms)}
/* ── 착유・채취 の枠（同じ形） ── */
const rigBar=(l,v,m,d,c)=>`<p><small>${l}</small><i class="pgb ${c||''} ${v/m<.3?'low':''}"><i style="width:${Math.max(0,Math.min(100,v/m*100))}%"></i></i><b class="n">${Math.round(v)}${Math.round(m)!==100?`<u>/${Math.round(m)}</u>`:''}</b>${d>0?`<em class="n r">▾${d}</em>`:'<em></em>'}</p>`;
const rigStall=(u,o)=>`<div class="pgs ${o.on?'on':''}"><button class="pgP" ${o.pick||''}><img src="${o.img}" alt="" loading="lazy"><i class="gr ${T(u).cl}"></i><em class="pgq ${qC(o.q.q)}">${o.q.nm}</em></button>
  <div class="pgB"><b>${u.nm}</b><p class="pgY"><strong class="n">${o.big}</strong><small>${o.unit}</small><span class="n k">${o.g}</span></p>
   ${rigBar('건강',u.dur,u.durMax||100,o.dh,'k')}${rigBar('지능',u.int,100,o.di,'m')}</div>
  <button class="b3i" ${o.off}>풀기</button></div>`;
const rigEmpty=(n,nm)=>Array.from({length:Math.max(0,n)},()=>`<div class="pgs empty"><span>${nm}</span></div>`).join('');
const g1=v=>v>=10?N(Math.round(v)):String(Math.round(v*10)/10);
const rigCand=(u,sub,g,attr,chip)=>`<button class="pgc" ${attr}><img src="${P(u.id)}" alt="" loading="lazy"><i class="gr ${T(u).cl}"></i><b>${u.nm}</b><span class="n">${sub}</span>${chip||`<em class="n k">${g}</em>`}</button>`;
const dly=(u,k)=>{const v=u&&u[k];return v!=null&&v<0?Math.round(-v*10)/10:0};
/* 착유：농장 の窓の右側だけ差し替える（左＝벌레 여왕 はそのまま） */
function milkPanel(T){const M=C.milkList(S),cap=C.milkCap(S),ml=S.milkLast&&S.milkLast.d===S.day?S.milkLast:null,x=Math.round(C.milkX(S)*100),
  all=[...S.jail,...S.pen].filter(u=>!u.mkOn),lacs=all.filter(u=>u.lac),dry=all.filter(u=>!u.lac).sort((a,b)=>C.value(a)-C.value(b)),
  sum=M.reduce((a,u)=>a+C.milkYield(S,u),0),sumG=M.reduce((a,u)=>a+C.milkG(S,u),0);
 return `${T}<div class="pdH"><h1>착유</h1><span class="n">착유기 ${M.length} / ${cap}</span><span class="n ${x<90?'r':''}">시세 ${x}%</span><span class="sp"></span><span class="pdSt">${itp('it_milk',30)}젖<b class="n">${Math.round(sum*10)/10} L</b><em class="n k">+${N(sumG)} G</em><small>하루</small></span></div>
  ${poStrip('milk')}
  <div class="pgS">${M.map(u=>rigStall(u,{img:jimg(u),q:C.milkQ(S,u),big:C.milkYield(S,u),unit:'L/일',g:'+'+N(C.milkG(S,u))+' G',dh:dly(u,'bDh'),di:dly(u,'bDi'),off:`data-mk="${u.u}:0"`})).join('')}${rigEmpty(cap-M.length,'빈 착유기')}</div>
  <h4 class="h4 pdh">걸기<span class="n">${ml?`오늘 납품 ${ml.L} L · +${N(ml.g)} G`:''}</span></h4>
  <div class="pgC">${lacs.map(u=>{const e=C.milkEst(S,u);return rigCand(u,e.L+' L','+'+N(e.g)+' G',`data-mk="${u.u}:1"`)}).join('')}${dry.map(u=>rigCand(u,'','',`data-mkdrug="${u.u}"`,`<em class="pgd n">${itp('it_milk',18)}착유약 ${N(C.MILKDRUG)} G</em>`)).join('')||(lacs.length?'':'<i class="none3">—</i>')}</div>`}
/* 채취：감옥 の窓 */
V3P.jc=()=>{const L=C.jcList(S),cap=C.jcCap(S),X=C.resOf(S),n=Math.floor(X.juice||0),g=Math.round(X.juiceG||0),JV=C.JUICEV,
  cand=S.jail.filter(u=>!u.jcOn).map(u=>[u,C.jcBot(S,u)]).sort((a,b)=>b[1]-a[1]||C.value(a[0])-C.value(b[0])),
  day=L.reduce((a,u)=>a+C.jcBot(S,u),0);
 if(dp.s){jcSel=+dp.s;dp.s=''}
 let u=S.jail.find(x=>x.u===jcSel);if(!u){u=L[0]||(cand[0]&&cand[0][0])||null;jcSel=u?u.u:null}
 const pm=u?codeCG(u.id,['JC3_machine']):'',pf=u?codeCG(u.id,['JC3_front']):'',V=[[pm,'채취기'],[pf,'얼굴']].filter(x=>x[0]),v=V[Math.min(jcView,V.length-1)],
  pic=v?v[0]:u?jimg(u):BGI('PL_jail'),
  sq=V.length>1?`<div class="enSq pdSq c2">${V.map((x,i)=>`<button class="${x===v?'on':''}" data-jcv="${i}"><img src="${x[0]}" alt="" loading="lazy"><small>${x[1]}</small></button>`).join('')}</div>`:'',
  np=u?`<img src="${P(u.id)}" alt=""><span class="pdNn"><small>${T(u).nm}${u.jcOn?' · 채취 중':''}</small><b>${u.nm}</b></span><span class="pdNv n">${C.jcBot(S,u)}<small>병/일</small></span>`:`<span class="pdNn"><small>감옥</small><b>채취</b></span>`;
 return pdWrap(pdLeft(pic,v?v[1]:'',sq,np,v?V.indexOf(v):0,v?(v[1]==='얼굴'?'jf':'jm'):''),
  `<div class="pdH px"><h1>채취</h1><span class="n">채취기 ${L.length} / ${cap}</span><span class="sp"></span><span class="pdSt">${ic('drop',20)}애액<b class="n">${N(n)}병</b>${day?`<em class="n k">+${Math.round(day*10)/10}</em><small>하루</small>`:''}</span></div>
   <div class="pgS">${L.map(x=>rigStall(x,{on:u===x,pick:`data-jcf="${x.u}"`,img:codeCG(x.id,['JC3_machine'])||jimg(x),q:C.jcQ(S,x),big:C.jcBot(S,x),unit:'병/일',g:'+'+g1(C.jcG(S,x))+' G',dh:dly(x,'bDh'),di:dly(x,'bDi'),off:`data-jc="${x.u}:0"`})).join('')}${rigEmpty(cap-L.length,'빈 채취기')}</div>
   <div class="jcU"><button class="jcu" data-jcmix="1">${itp('it_tame',46)}<span><b>조제</b><small>조련약 · 조련 ${JV.mixN}번</small></span><span class="jcn n ${n<JV.mix?'lack':''}"><b>${N(Math.min(n,JV.mix))}</b> / ${JV.mix}병</span><i class="jcb"><i style="width:${Math.min(100,n/JV.mix*100)}%"></i></i></button>
    <button class="jcu" data-jcsell="1"><i class="jci">${ic('coin',24)}</i><span><b>판매</b><small>애액 ${N(n)}병</small></span><span class="jcn n k"><b>+${N(g)}</b> G</span></button></div>
   ${poStrip('juice')}
   <h4 class="h4 pdh">걸기<span class="n">감옥 ${S.jail.length}</span></h4>
   <div class="pgC">${cand.map(([x,b])=>rigCand(x,b+'병','+'+g1(C.jcG(S,x))+' G',`data-jc="${x.u}:1"`)).join('')||'<i class="none3">—</i>'}</div>`)};
/* 주방・농장 の窓に札を付ける */
if(typeof V3P.rm==='function'){const rm0zz=V3P.rm;V3P.rm=()=>{const R=ROOM3[dp.a];if(!R||(R.hk!=='cook'&&R.hk!=='queen'))return rm0zz();
 const id=+dp.a;if(dp.s){pdTab[id]=dp.s;dp.s=''}const tab=pdTab[id]||(id===16?'milk':'cook'),Tb=pdTabs(id,tab);
 if(tab==='brew')return brewWin(Tb);
 const h=rm0zz();if(tab==='milk'){const i=h.indexOf('<div class="r3R">'),[,suf]=box3('@@','room3').split('@@');return i<0?h:h.slice(0,i).replace('bx3 room3','bx3 room3 pdm')+`<div class="r3R pdR">${xbtn('data-pp=""')}${milkPanel(Tb)}</div>`+suf}
 return h.replace('<div class="r3R">','<div class="r3R pdR0">'+Tb)}}
function bind3zz(on,res){
 on('[data-pdt]',b=>{const[id,t]=b.dataset.pdt.split(':');pdTab[+id]=t;draw()});
 on('[data-brv]',b=>{brV=b.dataset.brv;brJf=null;brPin=0;brSt=0;draw()});
 on('[data-brst]',b=>{brSt=+b.dataset.brst;brPin=1;brJf=null;draw()});
 on('[data-brj]',b=>{const i=+b.dataset.brj;brJf=brJf===i?null:i;draw()});
 on('[data-brew]',()=>{const q0=brV!=null?C.brewQuote(S,brV):null,face=q0?lqFace(q0.V):'',r=C.brewStart(S,brV,face);
  if(r.ok){brRot++;brJf=null;const ST=lqStages(r.j.face||'');toast=`담그기 — ${r.nm} · ${r.bot}병 · ${r.topNm} D-${r.topD}`;
   if(!r.bulk&&ST.length){brV=null;clearTimeout(bind3zz._t);brFx=null;cut={seq:ST.map(x=>x.p),img:ST[ST.length-1].p,tt:ST.map(x=>x.nm),lb:'술 창고',t:r.nm,l:[],stamp:'',
     res:[['그릇',r.nm,'r'],['밑술','−'+N(r.cost)+' G',''],['술',r.bot+'병','k'],...[['햇술',r.th[0]],['익은 술',r.th[1]],['묵은 술',r.th[2]]].slice(0,r.top).map(x=>[x[0],'D-'+x[1],'k']),['실패',Math.round(r.risk*100)+'%',r.risk>=.2?'r':''],['','돌아오지 않음','r']]}}
   else{if(!r.bulk)brV=null;brFx={face:r.j.face||'',seq:ST.length?ST.map(x=>x.i):[-1],k:0,ms:430};brPlay(brFx)}}
  res(r)});
 on('[data-bropen]',b=>{const r=C.brewOpen(S,+b.dataset.bropen);if(r.ok){toast=r.bad?`비우기 — ${r.nm} · 상한 술`:`개봉 — ${r.gr} ${r.bot}병 · ${N(r.sum)} G`;pdSnd(r.bad?'bottle':['bottle',['coin',.25]]);brJf=null}res(r)});
 on('[data-jc]',b=>{const[i,o]=b.dataset.jc.split(':'),r=C.jcSet(S,+i,+o);if(r.ok){toast=`${r.nm} — 채취기 ${r.on?'걸기':'풀기'}`;if(r.on)jcSel=+i;pdSnd('chain')}res(r)});
 on('[data-jcf]',b=>{jcSel=+b.dataset.jcf;draw()});
 on('[data-jcv]',b=>{jcView=+b.dataset.jcv;draw()});
 on('[data-jcmix]',()=>{const r=C.jcMix(S);if(r.ok){toast=`조제 — 조련약 · 조련 ${r.n}번`;pdSnd(['bubble',['bottle',.4]])}res(r)});
 on('[data-pord]',b=>{const r=C.pordFill(S,+b.dataset.pord);if(r.ok){toast=r.off?`취소 — ${r.nm}`:r.on?`수락 — ${r.nm} ${r.q} L · D-${r.left}`:`의뢰 — ${r.nm} ${r.q}${r.unit} · +${N(r.g)} G`;pdSnd(r.g?'coins':'paper')}res(r)});
 on('[data-jcsell]',()=>{const r=C.jcSell(S);if(r.ok){toast=`판매 — 애액 ${r.n}병 · +${N(r.g)} G`;pdSnd('coins')}res(r)});
 /* 待っている間：인삼 → … → 독 を順に見せる（段を押したら止まる）。연출 を切っていれば動かさない */
 if(!bind3zz._iv)bind3zz._iv=setInterval(()=>{if(brPin||brFx||brJf!=null||cut||!dp||dp.t!=='rm'||pdTab[+dp.a]!=='brew'||+dp.a!==11||document.hidden||(typeof fxOn==='function'&&!fxOn())||!document.querySelector('.pd3 .pdSq'))return;brSt=(brSt+1)%LQT.length;draw()},2600);
}

/* ── 12/23 夜 v=1244a：가공（요리＝방식×간×속・조제・재료）。企画_加工.md ──
   ユーザー「뮤슨 마석 그리고 무슨 물약을 먹일가냐 그리고 어떻게 섞을거냐 이렇개 가」「재화도 좀 다원화 하고 재료」
   「단순하게 히로인을 파는것 보다 이렇게 저합해서 하면 더 비싸게 팔릴수도 있는걸로 만들어보자」
   「그냥 도축도 해서 요리 방식에 따라 다르게 보상받는 등등으로 원자재보다 가공품이 더 비싸게」
   주방 の「요리」札＝술 창고 と同じ形（左：大きい絵＋その 방식 の段の列／右：조리대・접시・그릇・방식・간・속・값）。
   段の絵は 既定の順（손질 → 간 → 속 → その 방식 の段）。통구이＝아치형 돌가마、초벌구이＝불 위에 매달아、訓制は絵が無いので置かない。
   できない事は作らない：材料が足りなくても押せる（入った分だけ効く）。止まるのは 조리대 が無い時だけ＝押した時に「조리대 없음 (2 / 2)」。 */
Object.assign(IC,{
 leaf:'<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l8-8"/>',
 spice:'<path d="M8 4h8l-1 4H9z"/><path d="M9 8c-2 2-3 4-3 7a6 6 0 0 0 12 0c0-3-1-5-3-7"/><path d="M10 14h.01M14 14h.01M12 17h.01"/>',
 bone:'<path d="M7 5a2 2 0 0 0-2 3 2 2 0 0 0 3 2l6 6a2 2 0 0 0 2 3 2 2 0 0 0 3-2 2 2 0 0 0-3-2l-6-6a2 2 0 0 0-3-2z"/>',
 blood:'<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/><path d="M9 14a3 3 0 0 0 3 3"/>',
 fat:'<path d="M5 14c0-3 3-4 4-7 1 2 3 2 3 5 1-1 2-2 2-4 3 2 5 4 5 7a7 7 0 0 1-14-1z"/>',
 grain:'<path d="M12 21V8"/><path d="M12 8c-2-1-3-3-2-5 2 1 3 3 2 5zM12 12c-2 0-4-1-4-4 2 0 4 1 4 4zM12 12c2 0 4-1 4-4-2 0-4 1-4 4zM12 16c-2 0-4-1-4-4 2 0 4 1 4 4zM12 16c2 0 4-1 4-4-2 0-4 1-4 4z"/>',
 salt:'<path d="M9 3h6l1 4H8z"/><path d="M8 7v12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V7"/><path d="M11 11h.01M13 14h.01M11 17h.01"/>',
 shard:'<path d="M9 3l6 6-4 12-6-9z"/><path d="M9 3l2 9M5 12h6M15 9l-4 3"/>',
 flask:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 15h9"/>',
 pan:'<circle cx="10" cy="13" r="6"/><path d="M15.5 10.5L21 6"/>'});
if(typeof POPSND==='object'){POPSND.mix=['bottle']}
let ckV=null,ckWay='grill',ckFeed='salt',ckFill='grain',ckSt=0,ckPin=0,ckRot=0,ckFx=null,ckJf=null;
const MIC={spice:'spice',herb:'leaf',bld:'blood',fat:'fat',bone:'bone',shard:'shard',pure:'gem',calm:'flask',wake:'flask',relax:'flask',love:'flask',liq:'jar',juice:'drop',stone:'stone',grain:'grain',salt:'salt'};
/* 방식 ごとの段の絵（符号, 段の名）。前に 손질・간・속 を付ける。고급 요리 だけは 기름 → 말리기 の後に 속 */
const CKW={grill:[['RR0_raw','매달기'],['RR1_roast','굽기'],['RR2_board','완성']],
  spit:[['G_spit','꿰기'],['SR2_impale','세우기'],['SR3_onfire','굽기'],['SR4_half','절반'],['SR5_flip','뒤집기'],['SR6_served','완성']],
  oven:[['OV3_done','판'],['S_oven0','가마'],['S_oven1','넣기'],['OV4a_ahe','굽기'],['SL2_cookA','완성']],
  stew:[['BO0_pot','솥'],['BO1_boil','끓이기'],['BO2_done','완성']],
  fine:[['GK01_oil_armpit','기름'],['GK01b_dry_down','말리기'],['GK02_oil_breast','바르기'],['GK02b_oil_anus','마무리'],['SL2_tableR','완성']]},
 CKF={grain:['GK01d_anus_finger'],herb:['GK04a_herb_anus','GK01e_anal_fist'],stone:['FX0h2_beads']};
function ckStages(id,way,fill){if(!id)return[];const g=(c,nm,z)=>{const p=codeCG(id,Array.isArray(c)?c:[c]);return p?{nm,p,z:z||''}:null},WL=CKW[way]||CKW.grill,W=WL.map(([c,nm],i)=>g(c,nm,i===WL.length-1?'end':'')),
  pre=[g('KP4_enema','손질'),g('P0_pill','간'),g(CKF[fill]||CKF.grain,'속')],L=way==='fine'?[pre[0],pre[1],W[0],W[1],pre[2],...W.slice(2)]:[...pre,...W];
 return L.filter(Boolean).map((x,i)=>({...x,i}))}
/* 絵の顔：名のある子＝その子（3 枚に満たなければ 共通の絵）。群れ＝その等級に居る子のうち 段の絵が一番そろっている子 */
function ckFace(V,way,fill){if(!V)return'';const n=id=>ckStages(id,way,fill).length,gen=()=>n('generic')?'generic':'';if(!V.bulk)return n(V.id)>=3?V.id:(gen()||(n(V.id)?V.id:''));
 const MX=C.penMix(S,GD,V.t),ids=Object.keys(MX).filter(k=>MX[k]>0).map(k=>[k,n(k)]).filter(x=>x[1]>=3).sort((a,b)=>b[1]-a[1]||MX[b[0]]-MX[a[0]]);
 if(!ids.length)return gen();const top=ids.filter(x=>x[1]>=ids[0][1]-1);return top[ckRot%top.length][0]}
const ckFin=(id,way)=>{const st=id?ckStages(id,way||'grill','grain'):[],l=st[st.length-1];return l&&l.z==='end'?l.p:''};
const ckMid=(id,way,fill)=>{const st=id?ckStages(id,way||'grill',fill||'grain'):[],e=st.length&&st[st.length-1].z==='end'?st.length-2:st.length-1;return e>=0?st[e].p:''};
function cookWin(T){const R=ROOM3[11],lv=C.facLv(S,'cook'),L=C.vesselList(S),J=S.jobs.filter(j=>j.ex==='cook'),D=S.items.filter(x=>x.k==='dish'),cap=C.slotsOf(S,'cook'),used=C.slotsUsed(S,'cook'),CV=C.COOKV,co=C.coopOf(S,'cook');
 if(ckV==null||!C.vesselOf(S,ckV))ckV=brPick(L);
 const foc=ckJf?(ckJf[0]==='j'?J.find(j=>'j'+j.u.u===ckJf):D.find(x=>'d'+x.i===ckJf))||null:null;if(ckJf&&!foc)ckJf=null;
 const Q=ckV!=null?C.cookQuote(S,ckV,ckWay,ckFeed,ckFill):null,V=Q&&Q.V,B=Q&&Q.body,isD=foc&&foc.k==='dish',
  fWay=foc?(foc.way||'grill'):ckWay,fFill=foc?(foc.fill||'grain'):ckFill,
  face=ckFx?ckFx.face:foc?(foc.face||(foc.u?foc.u.id:foc.id)||''):ckFace(V,ckWay,ckFill),ST=ckStages(face,ckFx?ckFx.way:fWay,ckFx?ckFx.fill:fFill),
  endI=ST.length&&ST[ST.length-1].z==='end'?ST.length-1:-1,
  cur=ckFx?(ST.find(x=>x.i===ckFx.seq[ckFx.k])||ST[ST.length-1]):foc?(isD&&endI>=0?ST[endI]:ST[Math.max(0,(endI>=0?endI:ST.length)-1)]):(ST.find(x=>x.i===ckSt)||ST[0]),
  pic=cur?cur.p:V&&!V.bulk&&!foc?jimg(V.u):NPCI(HEADIMG.cook),n=ST.length,
  sq=n>1?`<div class="enSq pdSq ckSq${n>6?' two':''}" style="--n:${n>6?Math.ceil(n/2):n}">${ST.map(x=>`<button class="${cur&&x.i===cur.i?'on':''} ${x.z}" data-ckst="${x.i}"><img src="${x.p}" alt="" loading="lazy"><small>${x.nm}</small></button>`).join('')}</div>`:'',
  np=`<img src="${NPCI(HEADIMG.cook)}" alt=""><span class="pdNn"><small>${R.who} · ${C.coopStage(co)}</small><b>주방<i class="n">Lv ${lv}</i></b></span><button class="b3i q" data-pp="hd::cook"><b>선물</b><small class="n">협력 ${co}</small></button>${lv<10?`<button class="b3i" data-facup="cook"><b>증축</b><small class="n">${N(C.facCost(S,'cook'))} G</small></button>`:''}`;
 const tier=t=>CFG.tier[t]?CFG.tier[t].cl:'';
 const jobCard=j=>{const u=j.u,W=CV.way[j.way],p=ckMid(j.face||u.id,j.way,j.fill)||(u.bulk?'':P(u.id)),on=ckJf==='j'+u.u,tl=j.way?`D-${Math.max(0,j.done-S.day)}`:C.left(S,j.end!=null?j.end:(j.done-1)*1440);
   return `<div class="brj ckj ${on?'on':''}"><button class="brjP" data-ckj="j${u.u}">${p?`<img src="${p}" alt="" loading="lazy">`:ic('pan',26)}<i class="gr ${tier(u.t)}"></i></button>
    <div class="brjB"><p class="brjN"><b>${u.nm}</b><em class="brjX n">${tl}</em></p><p class="brjG"><strong class="ckn">${W?W.nm:'요리'}</strong>${j.combo?`<span class="ckcb">${j.combo}</span>`:''}${j.g?`<em class="n">${N(j.g)} G</em>`:''}</p></div></div>`};
 const dishCard=x=>{const W=CV.way[x.way],p=x.way?ckFin(x.face||x.id,x.way):'',on=ckJf==='d'+x.i;
   return `<div class="brj ckj full ${on?'on':''}"><button class="brjP" data-ckj="d${x.i}">${p?`<img src="${p}" alt="" loading="lazy">`:ic('dish',26)}<i class="gr ${tier(x.t)}"></i></button>
    <div class="brjB"><p class="brjN"><b>${x.from||x.nm}</b><em class="brjX"><i class="bd3 k">완성</i></em></p><p class="brjG"><strong class="ckn">${W?W.nm:'요리'}</strong>${x.combo?`<span class="ckcb">${x.combo}</span>`:''}<em class="n">${N(x.g)} G</em></p></div>
    <button class="b3i" data-dsell="${x.i}">판매</button></div>`};
 const vt=x=>{const q=C.cookQuote(S,x.v,ckWay,ckFeed,ckFill),on=String(x.v)===String(ckV)&&!foc,gc=q.gain>=0?'k':'r';return x.bulk
   ?`<button class="evt ${on?'on':''}" data-ckv="${x.v}"><i class="gr ${tier(x.t)}"></i><b>${YN[x.t]}</b><small class="n">×${N(x.n)}</small><span class="n">${N(q.g)} G</span><em class="n ${gc}"><u>손익</u>${sg(q.gain)}</em></button>`
   :`<button class="evt u ${on?'on':''}" data-ckv="${x.v}"><img src="${P(x.id)}" alt="" loading="lazy"><i class="gr ${tier(x.t)}"></i><b>${x.nm}</b><span class="n">${N(q.g)} G</span><em class="n ${gc}"><u>손익</u>${sg(q.gain)}</em></button>`};
 const wt=k=>{const W=CV.way[k],q=V?C.cookQuote(S,ckV,k,ckFeed,ckFill):null;
   return `<button class="ckw ${k===ckWay?'on':''}" data-ckw="${k}"><b>${W.nm}</b><small class="n">${W.d}일</small>${q?`<span class="n">${N(q.g)} G</span><em class="n ${q.fitB>1?'k':q.fitB<1?'r':''}">몸 ×${q.fitB}</em>`:''}</button>`};
 const pcT=pc=>pc?`<em class="n ${pc>0?'k':'r'}">궁합 ${pc>0?'+':'−'}${Math.abs(Math.round(pc*100))}%</em>`:'<em></em>',fitW=CV.fit[ckWay]||{};
 const ft=k=>{const F=CV.feed[k],f=V?C.cookQuote(S,ckV,ckWay,k,ckFill).f:null;
   return `<button class="ckf ${k===ckFeed?'on':''} ${f&&f.need&&f.have<f.need?'lack':''}" data-ckf="${k}">${ic(MIC[k]||'drop',16)}<b>${F.nm}</b><span class="n">${f&&f.need?`${f.have} / ${f.need}`:'무료'}</span>${pcT(fitW[k]||0)}</button>`};
 const lt=k=>{const F=CV.fill[k],l=V?C.cookQuote(S,ckV,ckWay,ckFeed,k).l:null;
   return `<button class="ckf ${k===ckFill?'on':''} ${l&&l.need&&l.have<l.need?'lack':''}" data-ckl="${k}">${ic(MIC[k]||'drop',16)}<b>${F.nm}</b><span class="n">${l&&l.need?`${l.have} / ${l.need}`:l&&l.cost?N(l.cost)+' G':'무료'}</span>${pcT(fitW[k]||0)}</button>`};
 const cbs=CV.combo.filter(c=>c[0]===ckWay),cb=Q&&Q.combo,
  cbLine=cb?`<div class="ckCb ${cb.on?'on':'half'}"><small>조합</small><b>${cb.nm}</b><em class="n">+${Math.round(cb.b*100)}%</em>${cb.on?'':'<i class="bd3 r">재료 부족</i>'}</div>`
   :cbs.length?`<div class="ckCb"><small>조합</small>${cbs.map(c=>`<button class="b3i q" data-ckcb="${c[1]}:${c[2]}">${c[3]}<i class="n">${CV.feed[c[1]].nm} + ${CV.fill[c[2]].nm} · +${Math.round(c[4]*100)}%</i></button>`).join('')}</div>`:'';
 const chips=Q?`<div class="brS"><span><small>무게</small><b class="n">${B.kg} kg</b></span><span><small>지방</small><b class="n">${Math.round(B.ff*100)}%</b></span><span class="${Q.prep>1?'ok':''}"><small>손질</small><b class="n">×${Q.prep}</b></span>${B.X!=null?`<span><small>공포</small><b class="n">×${Q.conc}</b></span>`:''}${Q.by&&(Q.by.bone||Q.by.fat)?`<span><small>부산물</small><b class="n">${[Q.by.bone?'뼈 '+Q.by.bone:'',Q.by.fat?'기름 '+Q.by.fat:''].filter(Boolean).join(' · ')}</b></span>`:''}</div>`:'';
 const sum=Q?`<div class="ckT"><span><small>값</small><b class="n">${N(Q.g)}</b></span><i>−</i><span><small>재료비</small><b class="n">${N(Q.mats)}</b></span><i>−</i><span><small>직판</small><b class="n">${N(Q.sell)}</b></span><i>=</i><span class="${Q.gain>=0?'k':'r'}"><small>손익</small><b class="n">${sg(Q.gain)} G</b></span></div>`:'';
 const need=(k,nm,n,have)=>`<span class="pdn ${have<n?'lack':''}">${ic(k,15)}<small>${nm}</small><b class="n">${N(Math.floor(have))}</b><em class="n">/ ${N(n)}</em></span>`;
 const mob=typeof MOB==='function'&&MOB();/* 携帯：選ぶ所（그릇・방식）を先に、의뢰 の札は 조합 の下 */
 return pdWrap(pdLeft(pic,cur?cur.nm:'',sq,np,cur?cur.i:0,cur?'lq':''),
  `${T}<div class="pdH"><h1>요리</h1><span class="n">조리대 ${used} / ${cap}</span><span class="n">시세 ${sg(S.market.cook||0)}%</span><span class="sp"></span><span class="pdSt">${itp('it_dish',30)}접시<b class="n">${N(D.length)}</b></span></div>
   ${mob?'':poStrip('dish')}
   <h4 class="h4 pdh">조리<span class="n">${Q?`${V.bulk?YN[V.t]:V.nm} · ${Q.W.nm} ${Q.d}일`:''}</span></h4>
   <div class="enVs brVs">${L.map(vt).join('')||'<i class="none3">—</i>'}</div>
   ${chips}
   <div class="ckW">${Object.keys(CV.way).map(wt).join('')}</div>
   <div class="ckR"><div><h4 class="h4 sm">간<span class="n">${B?'위 '+B.stomCap+' L · ':''}보유 / 필요</span></h4><div class="ckC">${Object.keys(CV.feed).map(ft).join('')}</div></div>
    <div><h4 class="h4 sm">속<span class="n">${B?'장 '+B.gutCap+' L · ':''}보유 / 필요</span></h4><div class="ckC">${Object.keys(CV.fill).map(lt).join('')}</div></div></div>
   ${cbLine}
   ${mob?poStrip('dish'):''}
   <h4 class="h4 pdh">조리대<span class="n">${used} / ${cap} · 접시 ${D.length}</span></h4>
   <div class="brJ">${J.map(jobCard).join('')}${Array.from({length:Math.max(0,cap-J.length)},()=>`<div class="brj empty">${ic('pan',22)}<span>빈 조리대</span></div>`).join('')}${D.map(dishCard).join('')}</div>
   <div class="pdGo">${sum}<div class="pdNd">${need('hero',V?(V.bulk?YN[V.t]:V.nm):'그릇',1,V?V.n:0)}${Q&&Q.f.need?need(MIC[Q.f.k]||'drop',Q.f.nm,Q.f.need,Q.f.have):''}${Q&&Q.l.need?need(MIC[Q.l.k]||'drop',Q.l.nm,Q.l.need,Q.l.have):Q&&Q.l.cost?need('coin','재료비',Q.l.cost,S.gold):''}${need('pan','조리대',1,cap-used)}</div>
    <button class="btn m" data-cook="1">조리<small class="n">${Q?`${Q.W.nm} ${Q.d}일 · ${N(Q.g)} G`:''}</small></button></div>`)}
/* 群れの 그릇：左の絵を 段の順に流す（완성 の 1 枚は 出来た時に 접시 の札で見せる） */
function ckPlay(fx){clearTimeout(bind3zzb._t);const done=()=>{if(ckFx===fx){ckFx=null;draw()}};
 if(typeof fxOn==='function'&&!fxOn()||fx.seq.length<2){fx.k=fx.seq.length-1;pdSnd(['knife',['pot',.4]]);bind3zzb._t=setTimeout(done,1200);return}
 const step=()=>{if(ckFx!==fx)return;if(fx.k>=fx.seq.length-1)return done();fx.k++;const last=fx.k>=fx.seq.length-1;if(last)pdSnd('pot');draw();bind3zzb._t=setTimeout(step,last?1300:fx.ms)};
 pdSnd('knife');bind3zzb._t=setTimeout(step,fx.ms)}
/* 주방 の窓：「요리」札を 新しい窓に（술 창고 は今まで通り） */
if(typeof V3P.rm==='function'){const rm0zzb=V3P.rm;V3P.rm=()=>{const R=ROOM3[dp.a];if(R&&R.hk==='cook'){const id=+dp.a;if(dp.s){pdTab[id]=dp.s;dp.s=''}if((pdTab[id]||'cook')==='cook')return cookWin(pdTabs(id,'cook'))}return rm0zzb()}}
/* ── 조제：재료 を合わせて 물약。마석 を 쪼개기／정련 ── */
const POC={calm:'c1',wake:'c2',relax:'c3',love:'c4'};
V3P.mix=()=>{const X=C.resRows(S),M=k=>X.mat.find(m=>m.k===k)||{n:0},FV=C.FORGEV,JV=C.JUICEV,jn=X.juice.n,
  chip=x=>`<span class="pdn ${x.have<x.n?'lack':''}">${ic(MIC[x.k]||'drop',14)}<small>${x.nm}</small><b class="n">${N(x.have)}</b><em class="n">/ ${N(x.n)}</em></span>`,
  eff={calm:[['실패','×0.5'],['상승','×0.9']],wake:[['상승','×1.25'],['실패','+10%']],relax:[['용량','×1.5']],love:[['납품','']]},
  row=k=>{const q=C.mixQuote(S,k);return `<div class="mxr ${q.ok?'':'lack'}"><span class="mxi ${POC[k]}">${ic('flask',22)}</span><span class="mxn"><b>${q.nm}</b><small>${eff[k].map(e=>`${e[0]}${e[1]?' '+e[1]:''}`).join(' · ')}</small></span><b class="mxh n"><u>보유</u>${N(q.have)}<small>병</small></b>
    <div class="mxc">${q.need.map(chip).join('')}</div><span class="mxg n"><small>재료비</small>${N(q.cost)}<i>→</i><b>${N(q.v)} G</b></span><button class="b3i" data-mix="${k}">조제</button></div>`},
  tame=`<div class="mxr ${jn>=JV.mix?'':'lack'}"><span class="mxi c5">${itp('it_tame',30)}</span><span class="mxn"><b>조련약</b><small>조련 ${JV.mixN}번</small></span><b class="mxh n"><u>보유</u>${N(S.condBuff||0)}<small>번</small></b>
    <div class="mxc">${chip({k:'juice',nm:'애액',n:JV.mix,have:jn})}</div><span class="mxg n"></span><button class="b3i" data-jcmix="1">조제</button></div>`,
  sn=C.stoneN(S),st=(k,nm,n,ex)=>`<span class="mxs"><i>${ic(k,18)}</i><small>${nm}</small><b class="n">${N(n)}</b>${ex||''}</span>`;
 return box3(`<div class="mx3">${xbtn('data-pp=""')}<div class="wkh"><h1>조제</h1><span class="n">${ic('coin',14)} ${N(S.gold)} G</span><span class="sp"></span><button class="b3i" data-pp="enh">강화</button><button class="b3i" data-pp="res3">재화</button></div>
  <div class="mxL">${['calm','wake','relax','love'].map(row).join('')}${tame}</div>
  <h4 class="h4">마석<span class="n">강화 배합</span></h4>
  <div class="mxS">${st('shard','조각',M('shard').n,`<em class="n">부담 ×${FV.st.shard.load} · 상승 ×${FV.st.shard.gx}</em>`)}${st('stone','마석',sn,'<em class="n">기준</em>')}${st('gem','정석',M('pure').n,`<em class="n">부담 ×${FV.st.pure.load} · 상승 ×${FV.st.pure.gx}</em>`)}</div>
  <div class="mxB"><button class="btn" data-split="1">쪼개기<small class="n">마석 1 → 조각 ${FV.split}</small></button><button class="btn" data-refine="1">정련<small class="n">마석 ${FV.refine.stone} · 뼈 ${FV.refine.bone} kg → 정석 1</small></button></div></div>`,'dub3 mxb3')};
/* 재화 の窓に足す：접시・재료・물약（ui_v3_zy.js の res3 から呼ぶ） */
function resMat(X){const M=X.mat,by=k=>M.find(m=>m.k===k),
  tile=m=>`<div class="rsm ${m.n>0?'':'zero'}"><span class="rsi ${POC[m.k]||''}">${ic(MIC[m.k]||'drop',20)}</span><b>${m.nm}</b><b class="rsv n">${N(Math.floor(m.n*10)/10)}<small>${m.u}</small></b><small>${m.src||m.use}${m.m?` · <i class="n k">월 +${m.m}</i>`:''}</small><u>${m.src?m.use:''}</u>
    <span class="rsb">${m.buy?`<button class="b3i q" data-mbuy="${m.k}">구입<i class="n">${N(m.buy)}</i></button>`:''}<button class="b3i q" data-msell="${m.k}" data-n="1">판매<i class="n">${N(m.v)}</i></button></span></div>`;
 return `<h4 class="h4">재료<span class="n">${[X.month.herb?`약초 월 +${X.month.herb}`:'',X.month.spice?`향신료 월 +${X.month.spice}`:''].filter(Boolean).join(' · ')}</span></h4><div class="rsM">${['spice','herb','bld','fat','bone'].map(k=>tile(by(k))).join('')}</div>
  <h4 class="h4">물약<span class="sp"></span><button class="b3i" data-pp="mix">조제</button></h4><div class="rsM">${['calm','wake','relax','love','shard','pure'].map(k=>tile(by(k))).join('')}</div>`}
let pdSc=0;
document.addEventListener('scroll',e=>{const t=e.target;if(!t||!t.classList||!t.classList.contains('pdR')||innerWidth>860)return;const bx=t.closest('.bx3.pd3');if(!bx)return;
 if(!pdSc&&t.scrollTop>36&&t.scrollHeight-t.clientHeight>260){pdSc=1;bx.classList.add('sc')}else if(pdSc&&t.scrollTop<6){pdSc=0;bx.classList.remove('sc')}},true);
function bind3zzb(on,res){{const pr=document.querySelector('.bx3.pd3 .pdR');if(!pr)pdSc=0;else if(pdSc&&pr.scrollTop<6){pdSc=0;pr.closest('.bx3').classList.remove('sc')}}
 on('[data-ckv]',b=>{ckV=b.dataset.ckv;ckJf=null;ckPin=0;ckSt=0;draw()});
 on('[data-ckw]',b=>{ckWay=b.dataset.ckw;ckJf=null;ckPin=0;ckSt=0;draw()});
 on('[data-ckf]',b=>{ckFeed=b.dataset.ckf;ckJf=null;draw()});
 on('[data-ckl]',b=>{ckFill=b.dataset.ckl;ckJf=null;draw()});
 on('[data-ckcb]',b=>{const[f,l]=b.dataset.ckcb.split(':');ckFeed=f;ckFill=l;ckJf=null;draw()});
 on('[data-ckst]',b=>{ckSt=+b.dataset.ckst;ckPin=1;ckJf=null;draw()});
 on('[data-ckj]',b=>{const k=b.dataset.ckj;ckJf=ckJf===k?null:k;draw()});
 on('[data-cook]',()=>{const q0=ckV!=null?C.cookQuote(S,ckV,ckWay,ckFeed,ckFill):null,face=q0?ckFace(q0.V,ckWay,ckFill):'',r=C.cookStart(S,ckV,ckWay,ckFeed,ckFill,face);
  if(r.ok){ckRot++;ckJf=null;const A=ckStages(face,r.way,ckFill),ST=A.filter(x=>x.z!=='end');toast=`조리 — ${r.nm} · ${r.wnm} ${r.d}일`;
   if(!r.bulk&&ST.length){ckV=null;clearTimeout(bind3zzb._t);ckFx=null;cut={seq:ST.map(x=>x.p),img:ST[ST.length-1].p,tt:ST.map(x=>x.nm),lb:'주방',t:`${r.nm} — ${r.wnm}`,l:[],stamp:'',
     res:[['그릇',r.nm,'r'],['방식',`${r.wnm} · ${r.d}일`,''],...(r.f.use?[['간',`${r.f.nm} ${r.f.use}`,'']]:[]),...(r.l.use?[['속',`${r.l.nm} ${r.l.use}`,'']]:r.l.cost?[['속',`${r.l.nm} −${N(r.l.cost)} G`,'']]:[]),...(r.combo?[['조합',r.combo,'k']]:[]),['값',N(r.g)+' G','k'],['','돌아오지 않음','r']]}}
   else{if(!r.bulk)ckV=null;ckFx={face,way:r.way,fill:ckFill,seq:ST.length?ST.map(x=>x.i):[-1],k:0,ms:430};ckPlay(ckFx)}}
  res(r)});
 on('[data-dsell]',b=>{const it=S.items.find(x=>x.i===+b.dataset.dsell),r=C.sellItem(S,+b.dataset.dsell);if(r.ok){toast=`판매 — ${it?it.nm:'접시'} · +${N(r.g)} G`;pdSnd('coins');ckJf=null}res(r)});
 on('[data-mix]',b=>{const r=C.mixMake(S,b.dataset.mix);if(r.ok){toast=`조제 — ${r.nm} · 보유 ${r.have}`;pdSnd(['bubble',['bottle',.4]])}res(r)});
 on('[data-msell]',b=>{const r=C.matSell(S,b.dataset.msell,+b.dataset.n||1);if(r.ok){toast=`판매 — ${r.nm} ${r.n}${r.u} · +${N(r.g)} G`;pdSnd('coins')}res(r)});
 on('[data-mbuy]',b=>{const r=C.matBuy(S,b.dataset.mbuy,1);if(r.ok){toast=`구입 — ${r.nm} ${r.n}${r.u} · −${N(r.g)} G`;pdSnd('coin')}res(r)});
 on('[data-split]',()=>{const r=C.stoneSplit(S,1);if(r.ok){toast=`쪼개기 — 조각 +${r.shard} · 보유 ${r.have}`;pdSnd('thud')}res(r)});
 on('[data-refine]',()=>{const r=C.stoneRefine(S);if(r.ok){toast=`정련 — 정석 · 보유 ${r.have}`;pdSnd(['thud',['rare',.3]])}res(r)});
 on('[data-enrc]',b=>{const[k,v]=b.dataset.enrc.split(':');enRc={...enRc,[k]:v};draw()});
 /* 감옥 の記録・조감도 の「주방」＝すぐ送らずに 주방 の窓を開き、その子を 그릇 に据える（방식・간・속 を選んでから） */
 on('[data-ex]',b=>{const k=b.dataset.ex;if(k==='cook'&&jsel!=null&&C.vesselOf(S,jsel)){ckV=String(jsel);ckJf=null;ckSt=0;ckPin=0;pdTab[11]='cook';jsel=null;jstep='file';dp={t:'rm',s:'',a:'11'};draw();return}res(sendEx3(k))});
 /* 待っている間：손질 → 간 → 속 → … を順に見せる（段を押したら止まる）。연출 を切っていれば動かさない */
 if(!bind3zzb._iv)bind3zzb._iv=setInterval(()=>{if(ckPin||ckFx||ckJf||cut||!dp||dp.t!=='rm'||+dp.a!==11||(pdTab[11]||'cook')!=='cook'||document.hidden||(typeof fxOn==='function'&&!fxOn()))return;const n=document.querySelectorAll('.pd3 .ckSq button:not(.end)').length;if(n<2)return;ckSt=(ckSt+1)%n;draw()},2600);
}

/* v3 zzc — 재화 の窓の作り直し（12/24 未明）
   ユーザー「뭐가 뭔지 하나도 모르겠다 그래서 내 재화가 얼마나 있는지 부터 그냥 짬뽕이됨 이쁜 짬뽕」
   前の窓（ui_v3_zy.js の res3 ＋ ui_v3_zzb.js の resMat）＝ 1 行に 持ち・획득 の札 3 枚・사용 の札 3 枚・行き先の押し物 が並ぶ帳簿が 8 行、
     その下に 재료 の札（구입・판매 つき）・물약・영물。単位もばらばら（145／42 kg／0접시／2병）で、「いくつ持っているか」が札の間に埋もれていた。휴대폰 は 1 行が 300px。
   直し＝「持っている数だけ先に」。
     ・持ち物は 1 つにつき升 1 枚（名前・数・単位だけ）。升は 5 組に分ける：기본（금화・히로인）／광물（마석・조각・정석・광석）／재료（体から・領地から）／가공품（作った物）／영물。
       （最初は 4 組で 마석・광석 が 기본、조각・정석 が 재료 に居た → 外の評価「境が曖昧」→ 마석 の仲間を 광물 に集めた）
     ・히로인 の数は つながりの帯（재고 소모품 N · 범용 N）と同じ数え方（C.penN＝길들인 物も入れる）。前は 帯と窓で数が違っていた。
     ・접시 は「요리 N 접시」と書く（「접시 2개」は 皿の数に読める）。
     ・細かい事（획득・사용・구입・판매・行き先）は 升を押した時だけ 出す：PC ＝右の欄、휴대폰 ＝下から出る欄。
     ・持っていない物は薄く。鍵の掛かった 영물 は鍵と 작위 だけ。
     ・휴대폰（12/24「모바일 너무 난잡함」の後）：升の箱と丸い印をやめて 罫線だけの 2 列の表（名前 … 数 単位）。下の欄は 頭の行に 数を入れて「보유」の箱を無くす。
   参考にしたのは構造だけ：資源の多い経営ゲームの倉庫画面（升の格子＋選んだ物の説明欄）、上の帯は主な通貨だけを名前つきで。
   規則（core.js）は触っていない。구입・판매 の押し物は 今までの data-mbuy／data-msell（bind3zzb）をそのまま使う。選んだ升は dp.s（data-pp="res3:<名前>"）。 */
Object.assign(IC,{milk:'<path d="M9.5 3h5v3.2l2 3.3V20a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V9.5l2-3.3z"/><path d="M7.5 13.5h9"/>'});
const RSG=[['base','기본'],['ore','광물'],['mat','재료'],['made','가공품'],['relic','영물']];
function rsItems(){const X=C.resRows(S),mv=k=>X.mat.find(m=>m.k===k)||{n:0,nm:k,u:''},lv=C.levyQuote(S),Z=C.zari(S),LM=C.landMonth(S),r1=n=>Math.floor(n*10)/10,
  key=`<i class="rsky">${dunKey}${CFG.titles[1]}</i>`,ho=C.penN(S,'o'),hr=(typeof GENT!=='undefined'?GENT:['r1','r2','r3']).reduce((a,t)=>a+C.penN(S,t),0),sp=s=>(s||'').split(' · ').filter(Boolean).map(x=>[x]),L=[];
 const mat=(k,go,ins,outs)=>{const m=mv(k);L.push({g:m.pot?'made':m.st?'ore':'mat',k,nm:m.nm,n:r1(m.n),u:m.u,m:m.m,ic:MIC[k]||'drop',cls:POC[k]||'',mat:1,buy:m.buy,sell:m.v,
   ins:ins||(m.pot?[['조제']]:sp(m.src).map((c,i)=>i===sp(m.src).length-1&&m.m?[c[0],'월 +'+m.m,'k']:c)),outs:outs||sp(m.use),go})};
 L.push({g:'base',k:'gold',nm:'금화',n:S.gold,u:'G',ic:'coin',ins:[['영지',LM.sum?'월 +'+N(LM.sum):key,'k'],['판매'],['의뢰'],['약탈']],outs:[['급식'],['구입'],['제작']]});
 L.push({g:'base',k:'hero',nm:'히로인',n:ho+hr,u:'마리',ic:'hero',sub:`소모품 ${N(ho)} · 범용 ${N(hr)} · 감옥 ${S.jail.length} · 숙소 ${S.dorm.length}`,m:lv.n,ins:[['약탈',Z.rs],['공출',lv.n?'월 +'+N(lv.n):key,'k'],['포로']],outs:[['그릇'],['도축'],['소환']],go:['가축 우리','data-pp="bulk"']});
 L.push({g:'ore',k:'stone',nm:'마석',n:X.stone,u:'개',ic:'stone',pic:'it_stone',m:X.month.stone,ins:[['광맥',X.month.stone?'월 +'+N(X.month.stone):key,'k'],['전리품'],['암시장',N(Math.round(CFG.stonePrice*.9))+' G']],outs:[['강화'],['요리'],['마력 훈련']],go:['조제','data-pp="mix"']});
 mat('shard',['강화','data-pp="enh"']);mat('pure',['강화','data-pp="enh"']);
 L.push({g:'ore',k:'ore',nm:'광석',n:X.ore,u:'개',ic:'ore',m:X.month.ore,ins:[['노동'],['광산',X.month.ore?'월 +'+N(X.month.ore):key,'k']],outs:[['제작',N(C.RESV.craft)],['강화']],go:['제철소','data-pp="rm::13"']});
 /* 재료：体から（고기・피・기름・뼈・젖・애액）→ 領地から（향신료・약초） */
 L.push({g:'mat',k:'meat',nm:'고기',n:X.meat,u:'kg',ic:'meat',ins:[['도축',`+${C.BULKKG.o} kg`]],outs:[['병영'],['요리']],go:['도축장','data-pp="rm::12"']});
 mat('bld',['도축장','data-pp="rm::12"']);mat('fat',['도축장','data-pp="rm::12"']);mat('bone',['도축장','data-pp="rm::12"']);
 L.push({g:'mat',k:'milk',nm:'젖',n:X.milk.L,u:'L',ic:'milk',pic:'it_milk',sub:`오늘 · 착유기 ${X.milk.n} / ${X.milk.cap}`,ins:[['착유']],outs:[['납품',X.milk.g?'+'+N(X.milk.g)+' G':'매일','k'],...poUse('milk')],go:['농장','data-pp="rm:milk:16"']});
 L.push({g:'mat',k:'juice',nm:'애액',n:X.juice.n,u:'병',ic:'drop',sub:`채취기 ${X.juice.rig} / ${X.juice.cap}`,ins:[['채취',X.juice.last?'+'+X.juice.last+'병':'']],outs:[['조제',C.JUICEV.mix+'병'],['판매',X.juice.g?'+'+N(X.juice.g)+' G':'','k'],...poUse('juice')],go:['채취','data-pp="jc"']});
 mat('spice',['조제','data-pp="mix"']);mat('herb',['조제','data-pp="mix"']);
 /* 가공품：作った物 */
 L.push({g:'made',k:'dish',nm:'요리',n:X.dish.n,u:'접시',ic:'dish',pic:'it_dish',sub:`조리대 ${X.cook.n} / ${X.cook.cap}`,ins:[['요리','방식 '+Object.keys(C.COOKV.way).length]],outs:[['판매',X.dish.g?N(X.dish.g)+' G':'','k'],...poUse('dish')],go:['주방','data-pp="rm:cook:11"']});
 L.push({g:'made',k:'liq',nm:'술',n:X.liq.n,u:'병',ic:'jar',pic:'it_liquor',sub:`독 ${X.brew.n} / ${X.brew.cap}`,ins:[['담그기',`${C.BREWV.bot.o}~${C.BREWV.bot.g}병`],['암시장']],outs:[['부대','전력 ×1.1'],['판매',X.liq.g?N(X.liq.g)+' G':'','k'],...poUse('liq')],go:['술 창고','data-pp="rm:brew:11"']});
 ['calm','wake','relax','love'].forEach(k=>mat(k,['조제','data-pp="mix"']));
 X.relic.forEach(r=>{const lock=!r.on&&!(r.n>0);L.push({g:'relic',k:'r_'+r.k,nm:r.nm,n:r.n,u:'개',ic:'relic',cls:'rl',m:r.on?r.m:0,lock,lt:CFG.titles[r.t],sub:r.at,ins:[[r.at,r.on?'월 +'+r.m:'','k']],outs:relUse(r.k).split(' / ').filter(Boolean).map(x=>[x]),go:['강화','data-pp="enh"']})});
 return L}
const rsMob=()=>typeof MOB==='function'&&MOB();
V3P.res3=()=>{const L=rsItems(),sel=L.find(x=>x.k===dp.s&&!x.lock)||(rsMob()?null:L[0]),
  tile=x=>`<button class="rst ${x.cls==='rl'?'rl':''} ${x.lock?'lock':x.n>0?'':'zero'} ${sel&&sel.k===x.k?'on':''}" ${x.lock?'disabled':`data-pp="res3:${sel&&sel.k===x.k&&rsMob()?'':x.k}"`} data-rk="${x.k}" ${x.mat?'data-mat="1"':''} aria-pressed="${!!(sel&&sel.k===x.k)}"><span class="rsi ${x.cls||''}">${ic(x.ic,17)}</span><b class="rtn">${x.nm}</b>${x.lock?`<span class="rsk">${dunKey}<b>${x.lt}</b></span>`:`<b class="rsv n">${N(x.n)}<small>${x.u}</small></b>${x.m?`<em class="n">월 +${N(x.m)}</em>`:''}`}</button>`,
  grp=([g,nm])=>{const A=L.filter(x=>x.g===g);return `<section class="rsG g-${g}"><h4 class="rsH">${nm}</h4><div class="rsT">${A.map(tile).join('')}</div></section>`},
  det=x=>`<aside class="rsD"><div class="rdH"><span class="rsi ${x.cls||''} ${x.pic?'pic':''}">${x.pic?itp(x.pic,52):ic(x.ic,26)}</span><div class="rdN"><b>${x.nm}</b><small>${x.sub||''}</small></div><div class="rdQ"><b class="n">${N(x.n)}</b><i>${x.u}</i>${x.m?`<em class="n">월 +${N(x.m)}</em>`:''}</div>${rsMob()?`<button class="rdX" data-pp="res3" aria-label="접기"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`:''}</div>
   <div class="rdB"><small>보유</small><b class="n">${N(x.n)}</b><i>${x.u}</i>${x.m?`<em class="n">월 +${N(x.m)}</em>`:''}</div>
   <div class="rdR"><small>획득</small><div class="rdL">${x.ins.map(rchip).join('')}</div></div>
   <div class="rdR out"><small>사용</small><div class="rdL">${x.outs.map(rchip).join('')}</div></div>
   <div class="rdA">${x.mat?`${x.buy?`<button class="b3i q" data-mbuy="${x.k}">구입<i class="n">${N(x.buy)} G</i></button>`:''}<button class="b3i q" data-msell="${x.k}" data-n="1">판매<i class="n">${N(x.sell)} G</i></button>`:''}${x.go?`<button class="b3i go" ${x.go[1]}>${x.go[0]}</button>`:''}</div></aside>`;
 return box3(`<div class="rs3 rs4 ${sel?'sel':''}">${xbtn('data-pp=""')}<div class="wkh"><h1>재화</h1></div>
  <div class="rsB"><div class="rsF">${RSG.map(grp).join('')}</div>${sel?det(sel):''}</div></div>`,'dub3 rsb3')};

/* v3 zzd — 휴대폰 の整理（12/24）
   ユーザー「모바일 너무 난잡함」。390×844 の最初の画面で数えたら 見えている物 124・押せる物 53・字 76。
   上の帯 3 段 → 2 段、つながりの帯 は携帯では出さない、主メニューの印は点 1 種類、盤の顔の印は出さない（下の札の列と同じ子）、
   名札の赤い札は点、下の札は 絵と名前だけ。見た目は style_v3_zzd.css、ここは 字を短くする所だけ。規則（core.js）は触らない。PC は そのまま。 */
/* 上の帯の「次の戦い」：携帯は 相手の名を抜いて 日数だけ（相手の名は 전쟁 の画面にある） */
const top0zzd=top;top=function(){const h=top0zzd();if(!S||cur==='title'||typeof MOB!=='function'||!MOB())return h;
 const DQ=S.duel?C.duelQuote(S):null,dB=!!DQ&&!S.B&&(DQ.on||!S.pending);
 const t=S.B?'':dB?(DQ.on?'결전':(DQ.k==='lord'?'마왕':'총공격')+' D-'+DQ.d):S.pending?'방어전':S.stage===1?'침공 가능':'D-'+S.raidD;
 return t?h.replace(/(<button class="t3 raid[^>]*>[\s\S]*?<span>)[^<]*(<\/span>)/,(m,a,b)=>a+t+b):h};
/* 숙소（휴대폰）：空いている席を 点線の札で見せる（押すと 배정）。札が下に寄って 中ほどが空いていたのを、上から 席の並びに。PC は 部屋に立つ絵のまま */
const dorm0zzd=SCR.dorm;SCR.dorm=function(){const h=dorm0zzd();if(typeof MOB!=='function'||!MOB()||S.dview==='list'||!S.dorm.length)return h;
 const n=S.dorm.length,emp=Math.max(0,C.dormCap(S)-n),k=Math.min(emp,Math.max(9-n,(3-n%3)%3+3)); /* 3 段（9 枚）までは 席を全部、それより多い時は 今の行の残り＋1 行 */
 return k?h.replace(/<\/div><\/div><\/div>$/,Array.from({length:k},()=>`<button class="drp dre" data-pp="pick" title="배정">${ic('plus',18)}</button>`).join('')+'</div></div></div>'):h};


/* ── 12/25 엔진판 안에서 열리는 방식(?emb=1) ── ユーザー「기존 목업 기능을 다 없애면 어카나」「목업 기능들을 너무 생략했는디 엔진화 하면서」
   엔진판(g/index.html)이 이 쪽을 틀(iframe)에 넣어 두고, 방을 누르면 MKI.open(<방>) 을 부른다.
   · 판(S)과 규칙(Core)은 엔진판의 것을 그대로 쓴다(같은 물건). 저장도 엔진판이 한다.
   · 시간은 이 화면이 떠 있는 동안만 여기서 흐른다(ui_tail 의 시계). 닫히면 엔진판의 시계가 다시 돈다.
   · 본거지는 엔진판이 그린다 → 아무 창도 없는 본거지로 돌아오면 스스로 닫힌다. 본거지 위의 창은 뒤가 비친다.
   · 포로를 고른 채 본거지로 가는 길(방에 놓기)은 여기의 본거지를 그대로 보여 준다. */
let embOn=false;
if(EMB){
 const PW=window.parent,HT=document.documentElement;HT.classList.add('emb');
 const sel=()=>!!(jsel||(typeof carry!=='undefined'&&carry));
 const plain=()=>cur==='hub'&&!dp&&!cut&&!modal&&!pop&&!drep&&!raid&&!sc&&!sel()&&!S.over&&!S.event;
 const flags=()=>{if((S.pro||0)<3)S.pro=3;if(!S.diff)S.diff='normal';if(!S.tut)S.tut=1};
 const sync=()=>{const S1=PW.__S;if(S1&&S1!==S){S=S1;jsel=null;dsel=null;usel=null;asel=null;bsel=null;sc=null;dp=null;cut=null;pop=null;modal=null;drep=null;raid=null;carry=null}flags()};
 const draw0=draw;
 draw=function(){
  if(!embOn)return;                                             /* 숨어 있는 동안에는 그리지 않는다 — 그리면 소식 컷·사건 창이 안 보이는 채 지나가 버린다 */
  if(cur==='title')cur='hub';                                   /* 제목은 엔진판의 것을 쓴다 */
  if(S!==PW.__S){flags();PW.__S=S;try{PW.GB.adopt();PW.MK.swap=1}catch(e){}}   /* 여기서 판이 바뀌었다(새 게임·이 장 처음부터 등) → 엔진판도 그 판으로 */
  draw0();
  HT.classList.toggle('embp',cur==='hub'&&!sel()&&!S.over);
  /* 틀의 자리: 0 본거지 위의 창(뒤가 비침) · 1 방 화면(엔진판의 위 띠·아래 메뉴는 그대로 보인다) · 2 화면 전부(컷·장면·종막·사건) */
  const mo=(cut||sc||S.over||(dp&&dp.t==='ev'))?2:(cur!=='hub'||sel())?1:0;
  HT.classList.toggle('embf',mo===1);
  try{PW.MK.mode(mo)}catch(e){}
  if(embOn&&plain()){embOn=false;try{PW.MK.closed()}catch(e){}}
  else if(embOn){clearTimeout(gT);gT=setTimeout(guard,450)}};
 /* 본거지 위에 아무것도 안 떠 있으면(그릴 것이 없는 사건 등) 닫는다 — 안 보이는 틀이 누르는 것을 다 먹으면 멈춘 것처럼 보인다.
    틀이 화면에 나온 뒤에 잰다(숨은 틀 안에서는 크기가 전부 0 으로 나온다). */
 let gT=0;const guard=()=>{if(!embOn||cur!=='hub'||sel()||S.over)return;let vis=0;try{vis=PW.MK.vis()}catch(e){}if(!vis||shown())return;
  if(S.event){try{PW.MK.noev=1}catch(e){}}reset();embOn=false;try{PW.MK.closed()}catch(e){}};
 const shown=()=>{const m=document.getElementById('main');if(!m)return false;for(const e of m.children){if(e.classList.contains('home')||e.classList.contains('lnk3'))continue;const r=e.getBoundingClientRect(),st=getComputedStyle(e);if(r.width>2&&r.height>2&&st.visibility!=='hidden'&&st.display!=='none'&&+st.opacity>0.05)return true}return false};
 const reset=()=>{cur='hub';dp=null;cut=null;pop=null;modal=null;jsel=null;sc=null;drep=null;raid=null;carry=null;toast=''};
 const mute=m=>{const X=window.SFX;if(!X||!X.play)return;if(m){if(!X._p){X._p=X.play;X.play=function(){}}}else if(X._p){X.play=X._p;X._p=null}};
 window.addEventListener('pagehide',()=>{try{if(embOn)PW.MK.mode(2)}catch(e){}});   /* 12/25 전투 쪽(sd/)으로 넘어갈 때는 틀이 화면 전부를 쓴다 */
 window.MKI={
  /* 방을 연다. 1 = 열렸다 · 0 = 이 방은 여기에 문이 없다(엔진판의 창을 쓴다) */
  open(key,o){o=o||{};sync();if(o.spd!=null)spd=+o.spd||0;mute(!!o.mute);reset();embOn=false;draw0();
   const b=document.querySelector('.ih[data-k="ih-'+key+'"]')||document.querySelector('.ih[data-sp="'+key+'"]');
   if(!b||b.disabled||!(b.dataset.pp||b.dataset.go||b.onclick)){if(cut||dp){embOn=true;HT.classList.toggle('embp',true);return 1}return 0}   /* 문이 없는 방인데 그리다가 소식이 떴으면 그 소식은 보여 준다 */
   embOn=true;b.click();
   if(plain()){embOn=false;return 0}
   HT.classList.toggle('embp',cur==='hub'&&!sel()&&!S.over);return 1},
  /* 화면 이름으로 연다(아이템·기록·간수실·통합맵 등) */
  go(scr,o){o=o||{};sync();if(o.spd!=null)spd=+o.spd||0;mute(!!o.mute);reset();if(!SCR[scr])return 0;cur=(scr==='hub'&&S.B)?'war':scr;embOn=true;draw();return embOn?1:0},
  /* 창 이름으로 연다(dp) */
  pp(v,o){o=o||{};sync();if(o.spd!=null)spd=+o.spd||0;mute(!!o.mute);reset();const[t,st,a]=String(v).split(':');dp={t,s:st||'',a:a||''};embOn=true;draw();return embOn?1:0},
  /* 12/25 엔진판의 개인 기록에서 깊은 창만 이쪽 것을 쓴다. v = '<포로 번호>:<cook 주방의 그릇 · lab 연구소 · organ 장기 의뢰 · clinic 의무실 · work 일터 보기 · rec 회상>' */
  file(v,o){o=o||{};sync();if(o.spd!=null)spd=+o.spd||0;mute(!!o.mute);reset();const[us,what]=String(v).split(':'),u=+us;
   if(![...S.jail,...S.pen,...S.dorm].some(x=>x.u===u))return 0;
   if(what==='cook'){ckV=String(u);ckJf=null;ckSt=0;ckPin=0;pdTab[11]='cook';jstep='file';dp={t:'rm',s:'',a:'11'}}
   else if(what==='lab')labOpen(u);else if(what==='organ')orgOpen(u);
   else if(what==='clinic')dp={t:'clinic',s:String(u),a:''};else if(what==='work')dp={t:'dsp',s:'',a:String(u)};
   else if(what==='rec'){jsel=u;jstep='file';ftab='rec'}else return 0;
   embOn=true;draw();return embOn?1:0},
  /* 12/25 엔진판의 전투 준비에서 「출격 · 모의전」: 전쟁 화면을 띄우고 그 화면의 출격 단추를 그대로 누른다(침공이면 목표 고르기, 방어전 · 모의전이면 전투 화면으로) */
  sortie(v,o){if(!this.go('war',o))return 0;const b=document.querySelector('[data-sortie3]');if(b)b.click();return embOn?1:0},
  close(){reset();embOn=false},
  setSpd(v){spd=+v||0;if(embOn)draw()},
  /* 전투 쪽(sd/)에 다녀온 뒤 다시 실렸다 — 창이 떠 있는 채이므로 이어서 돈다 */
  resume(){sync();embOn=true;draw()},
  on:()=>embOn,spd:()=>spd,
  keys:()=>{sync();const c0=cur,d0=dp;reset();draw0();const L=[...document.querySelectorAll('.ih')].map(b=>(b.dataset.k||'').replace(/^ih-/,'')+(b.dataset.sp?'/'+b.dataset.sp:'')+(b.disabled?'!':'')+'>'+(b.dataset.pp||b.dataset.go||''));cur=c0;dp=d0;return L},
  st:()=>({cur,dp:dp&&dp.t,cut:!!cut,modal,pop:!!pop,jsel,plain:plain(),on:embOn})
 };
 /* 엔진판에는 본거지 옆 칸(일정·의뢰·소식)과 지도·전쟁 준비·별동대·급식·도감·칭호 의 문이 없다 → 메뉴 창에 모은다(엔진판 아래 메뉴의 「메뉴」) */
 const menu0=V3P.menu;
 V3P.menu=()=>{let h=menu0();const b=(attr,icn,nm)=>`<button class="mb3" ${attr}>${ic(icn,24)}<b>${nm}</b></button>`;
  const more=b('data-go="world"','map','지도')+b('data-go="war"','war','전쟁')+b('data-go="deck"','heart','별동대')+b('data-pp="flv"','feed','급식')+b('data-pp="dex"','file','도감')+b('data-pp="rec3"','crown','칭호');
  const Q=C.quests(S);
  const side=`<div class="embs">${typeof dday3==='function'?dday3():''}<div class="q3"><h3>의뢰 <span class="n">${Q.filter(x=>x.done).length} / ${Q.length}</span></h3>${[...Q].sort((a,b)=>a.done-b.done||(b.main?1:0)-(a.main?1:0)).map(x=>`<button class="qr ${x.done?'done':''} ${x.main?'main':''}" data-pp="q::${x.id}" title="${x.from}"><small>${x.from.split(' · ').pop()}</small><b>${x.nm}</b><i class="qb"><i style="width:${x.have/x.need*100}%"></i></i><span class="n">${x.done?'완료':x.have+' / '+x.need}</span></button>`).join('')}</div>
   <div class="q3 news"><h3>소식</h3>${S.log.slice(0,5).map(l=>`<p class="${l.c||''}"><small class="n">${md(l.d)}</small>${l.t}</p>`).join('')}</div></div>`;
  h=h.replace('<div class="mng3">','<div class="mng3">'+more).replace('<div class="mno3">',side+'<div class="mno3">');return h};
 /* 방 화면의 돌아가기 줄(◀ 던전). 위 띠·아래 탭은 엔진판의 것을 쓰므로 여기 것은 감춘다.
    화면마다 오른쪽 위에 제 단추가 있어(숙소의 「배정」 등) 닫기를 구석에 띄우면 겹친다 → 맨 위에 한 줄을 따로 둔다 */
 {const h=document.createElement('div');h.id='embh';
  h.innerHTML='<button id="embx" aria-label="던전"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M9 2 4 7l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><b>던전</b></button>';
  document.body.appendChild(h);h.firstChild.onclick=()=>{reset();draw()}}
 addEventListener('keydown',e=>{if(e.key==='Escape'&&embOn&&cur==='hub'&&!dp&&!cut&&!modal&&!pop&&sel()){jsel=null;carry=null;draw()}});
 flags();
 setTimeout(()=>{try{PW.MK.ready()}catch(e){}},0);
}

if(q.get('t')&&!S.dorm.length){const A=()=>[...S.pen,...S.jail];C.send(S,A()[0].u,'cook');C.send(S,A()[0].u,'ext');for(let i=0;i<3;i++)C.endDay(S,GD);C.buyStone(S);const B=()=>[...S.jail].sort((a,b)=>C.value(b)-C.value(a));C.toDorm(S,B()[0].u);C.toDorm(S,B()[0].u)}
if(q.get('sc')&&S.dorm[0]){dsel=S.dorm[0].u;sc={u:dsel,k:q.get('sc'),step:+(q.get('st')||0)};if(q.get('ci'))sc.R=C.cond(S,dsel,sc.k,+q.get('ci'))}
if(q.get('w')||q.get('wt')){S.gold=50000;[...S.jail].forEach(u=>{if(S.dorm.length<8)C.toDorm(S,u.u)});S.dorm.forEach(u=>{u.obe=55});S.dorm.slice(0,2).forEach(u=>C.setSlot(S,u.u,'f'));S.dorm.slice(2,5).forEach(u=>C.setSlot(S,u.u,'b'));S.dorm.slice(5,8).forEach(u=>C.setSlot(S,u.u,'r'));S.raidD=0;S.pending=1;C.buyTroop(S,'orc',200);C.place(S,'gob',6,1);C.place(S,'orc',6,4);C.place(S,'sq',5,4);for(let i=0;i<4;i++)C.endDay0&&0;for(let i=0;i<3;i++)C.feedTroop(S,'orc',0);C.eatNow(S,'orc');for(let i=0;i<12;i++){const h=GD.heroines.filter(x=>x.name)[i*3];S.jail.push({...JSON.parse(JSON.stringify(S.dorm[0])),u:S.uid++,id:h.id,nm:h.name,t:C.tierOf?C.tierOf(h):'b',entry:0})}C.spawnSpec(S,'gob','오래 살아남음');C.spawnSpec(S,'orc','싸움에서 살아남음');{const j=S.jail.find(u=>u.t!=='o');if(j)C.feedSpec(S,S.specials[1].i,j.u)}C.feedTroop(S,'gob',0);C.feedTroop(S,'gob',0);if(q.get('a'))asel=S.jail.find(u=>u.t==='r1').u;C.buyLiquor(S);C.buyLiquor(S);C.setLiq(S,'gob');C.setLiq(S,'sq');if(q.get('w')>1){C.startBattle(S);C.order(S,'shield',S.B.f[0].u);C.turn(S);C.turn(S)}}
/* 検査用：?camp=2 ＝ 습격 を片付けた状態（공략 を試す） */if(q.get('camp')==='2'){S.pending=0;S.raidD=20}
/* 検査用：?duel=assoc|lord ＝ 予告を出した状態、&dd=0 ＝ 当日。?sqx=1 ＝ 별동대 を強く（압도 を試す）。?lv=1 ＝ 공출 が届いた日 */if(q.get('sqx')){while(S.dorm.length<9&&S.dorm.length)S.dorm.push({...JSON.parse(JSON.stringify(S.dorm[0])),u:S.uid++});S.dorm.forEach(u=>{Object.keys(u.st).forEach(k=>u.st[k]=200);u.obe=100;u.aff=100;u.fear=0;u.hate=0});S.deck={f:S.dorm.slice(0,3).map(u=>u.u),b:S.dorm.slice(3,6).map(u=>u.u),r:S.dorm.slice(6,9).map(u=>u.u),lead:'f'};S.me.lv=40}
if(q.get('duel')){const k=q.get('duel')==='lord'?'lord':'assoc';S.pending=0;S.raidD=20;if(k==='lord')S.aggr=100;else S.karma=100;C.check(S);if(q.get('dd')==='0'){S.duel.d=S.day;C.check(S)}if(q.get('dc')){S.duel.c0=1;S.duel.c1=1}}
/* 検査用：?res=1 ＝ 마석・광석・영물 と 装備を持った状態（용광로 を試す）。2 ＝ 영물 なし。3 ＝ 마석・광석 も少ない。&sm=N ＝ 제철소 Lv */if(q.get('res')){const rv=q.get('res');S.ore=rv==='3'?120:2400;C.stoneAdd(S,rv==='3'?2:60);if(rv==='1'){C.relicAdd(S,'venom',2);C.relicAdd(S,'silk',1);C.relicAdd(S,'scale',2)}if(q.get('sm')){S.flv=S.flv||{};S.flv.smith=+q.get('sm')}[['w',24,3],['a',31,4],['c',18,0],['w',52,9]].forEach(([sl,v,up])=>S.items.push({i:S.uid++,k:'gear',sl,v,nm:(up>=9?'전리품 ':'광석 ')+C.GSLOT[sl],g:v*12,up}))}
/* 検査用：?proc=1 ＝ 가공 を試す状態（재료・물약・술・마석 を持ち、무리 が居て、접시 2・조리 中 1）。proc=2 ＝ 物は有るが 조리 は無し。&ck=N ＝ 주방 Lv。&po=dishO,potC ＝ 今週の 의뢰 */if(q.get('proc')){S.flv=S.flv||{};if(q.get('ck'))S.flv.cook=+q.get('ck');C.penAdd(S,'o',20);C.penAdd(S,'r1',5);C.penAdd(S,'r2',3);S.gold+=600;
 [['spice',8],['herb',12],['bld',6],['fat',12],['bone',14],['shard',4],['pure',2],['calm',1],['wake',1],['relax',1]].forEach(([k,n])=>C.matAdd(S,k,n));C.stoneAdd(S,24);S.ore=(S.ore||0)+1500;for(let i=0;i<4;i++)S.items.push({i:S.uid++,k:'liq',nm:'햇술',g:60});
 if(q.get('proc')==='1'){[['o','oven','spice','herb'],['r1','spit','liq','grain']].forEach(([v,w,f,l])=>{const q0=C.cookQuote(S,v,w,f,l),r=C.cookStart(S,v,w,f,l,q0?ckFace(q0.V,w,l):'');ckRot++;if(r.ok)r.j.end=C.now(S)});C.jobsDue(S,[]);
  const q1=C.cookQuote(S,'o','grill','salt','grain');C.cookStart(S,'o','grill','salt','grain',q1?ckFace(q1.V,'grill','grain'):'')}
 if(q.get('po')&&!q.get('prod')){const B=C.pordBoard(S),ti=Math.min(2,Math.floor((S.title||0)/2));q.get('po').split(',').forEach((k,i)=>{if(C.PORD[k]&&B.L[i]){B.L[i].k=k;B.L[i].q=C.PORD[k].q[ti]}})}}
/* 検査用：?prod=1 ＝ 생산 の 3 か所に中身がある状態（착유기 2・채취기 2 を 5 日回した後、독 に 104 日・40 日・6 日前の物と 감옥 の子 1 人＝12 日前。12/23 夜：熟成の日数が 体から出るように変わったので 日を延ばした）。&ck=N ＝ 주방 Lv。prod=2 ＝ 何も置いていない最初の状態 */if(q.get('prod')){S.flv=S.flv||{};if(q.get('ck'))S.flv.cook=+q.get('ck');if(q.get('prod')==='1'){C.penAdd(S,'o',30);C.penAdd(S,'r1',6);C.penAdd(S,'r2',3);
 const J0=S.jail.filter(u=>u.t!=='b'&&u.t!=='g'),JJ=[...J0.filter(u=>codeCG(u.id,['JC3_machine'])),...J0.filter(u=>!codeCG(u.id,['JC3_machine']))];
 JJ.slice(0,C.jcCap(S)).forEach(u=>C.jcSet(S,u.u,1));const MM=J0.filter(u=>!u.jcOn).slice(0,3);MM.forEach((u,i)=>{C.lacOn(S,u,'출산');if(i<2)C.milkSet(S,u.u,1)});
 for(let i=0;i<5;i++){S.day++;const R0={notes:[]};C.bodyDay(S,R0);C.vitalDay(S,R0);C.milkDay(S,R0);C.jcDay(S,R0)}
 [['o',104],['r1',40],['o',6]].forEach(([v,d])=>{const q0=C.brewQuote(S,v);if(!q0||q0.free<=0)return;const r=C.brewStart(S,v,lqFace(q0.V));if(r.ok){r.j.d0=S.day-d;r.j.rot=0;brRot++}});
 const iu=S.jail.find(u=>u.t!=='b'&&u.t!=='g'&&!u.jcOn&&!u.mkOn&&lqStages(u.id).length>=5);if(iu&&C.brewQuote(S,iu.u).free>0){const r=C.brewStart(S,iu.u);if(r.ok){r.j.d0=S.day-12;r.j.rot=0}}S.gold+=240;
  /* &rot=N ＝ N 番目の 독 を 상함 にする（見本は 腐らない物として置く） */if(q.get('rot')){const j=C.brewOf(S)[+q.get('rot')-1];if(j){j.bad=1;j.badD=S.day}}}
 /* &po=milk,liq ＝ 今週の 생산 의뢰 をその 2 種にする。&poa=1 ＝ 모유 の物を 수락 して 2 日回す。&pol=N ＝ 햇술 を N 本持たせる */
 if(q.get('po')){const B=C.pordBoard(S),ti=Math.min(2,Math.floor((S.title||0)/2));q.get('po').split(',').forEach((k,i)=>{if(C.PORD[k]&&B.L[i]){B.L[i].k=k;B.L[i].q=C.PORD[k].q[ti]}});if(q.get('pol'))for(let i=0;i<+q.get('pol');i++)S.items.push({i:S.uid++,k:'liq',nm:'햇술',g:60});
  if(q.get('poa')){B.L.forEach((o,i)=>{if(C.PORD[o.k].kind==='milk')C.pordFill(S,i)});for(let i=0;i<2;i++){const R0={notes:[]};C.bodyDay(S,R0);C.vitalDay(S,R0);C.milkDay(S,R0);C.jcDay(S,R0)}}}}
if(q.get('lv'))setTimeout(()=>{const v=C.levyQuote(S);S.levyLast={d:S.day,n:v.n,cas:v.cas};S.levySeen=0;draw()},400);
if(modal==='settle'&&!S.last){C.send(S,S.jail[0].u,'rent');C.endDay(S,GD)}
if(q.get('c')){const k='orc',L=S.stock[k];L.length=0;const hh=GD.heroines.find(x=>x.name&&x.cg&&x.cg.butcher&&x.cg.butcher.length);L.push({...JSON.parse(JSON.stringify(S.dorm[0])),u:9999,id:hh.id,nm:hh.name,t:'r1'});const r=C.eatNow(S,k,0,'cut');cut={img:cutCG(r.id,r.m),lb:C.KILL[r.m].nm,t:`${r.nm} → ${C.TROOP[k].nm}`,l:[`개목줄에 끌려 나온 ${r.nm} — ${C.KILL[r.m].note}.`,`고기 ${r.kg}kg · 단련 +${r.g}%`,...(r.give.length?['남은 부위: '+r.give.join(' · ')]:[])]}}
if(q.get('j')){jsel=[...S.jail,...S.pen][0].u;jstep=q.get('j')==='1'?'file':q.get('j')}
if(q.get('mo')){S.me.lv=+q.get('mo');S.moonD=0}/* 検査用：?mo=5&mns=sakura&mni=6 ＝ 満月の夜にその子をあてがい、場面の mni 枚目を開く */if(q.get('mns'))setTimeout(()=>{const u=[...S.jail,...S.pen,...S.dorm].find(x=>x.id===q.get('mns'));if(!u)return;mnOpen(u.u);draw();const b=document.querySelector('[data-mngo]');if(b)b.click();if(cut&&cut.seq&&q.get('mni')){cut.i=Math.min(cut.seq.length-1,+q.get('mni'));draw()}},40);if(q.get('bms'))S.bmFix=+q.get('bms');if(q.get('lb')){const m=S.jail.find(u=>codeCG(u.id,['SEQ_HH_08_birth1']))||S.jail[0];C.labPut(S,m.u,'dog');S.lab[0].next=S.day+1;S.raidD=99;S.pending=0;C.endDay(S,GD);const ln=labNews();if(ln)cut=ln}if(q.get('og')){S.pact=1;S.rel=Math.max(S.rel||0,25);S.orgReq=null;C.orgNew(S,q.get('og'))}if(q.get('ti')){S.title=+q.get('ti');S.troops.dog=9000;S.me.lv=6}if(q.get('evn')==='m')S.event={t:'month',i:0};else if(q.get('evn')){S.event=q.get('evn')==='f'?{t:'fdef',hk:'cook',pw:150}:{t:'envoy',i:+q.get('evn')}}if(q.get('yan')){while(S.dorm.length<2&&S.jail.length)C.toDorm(S,S.jail[0].u);if(S.dorm[1]){S.dorm[1].truth=3;S.dorm[1].aff=80}}if(q.get('ge')){const a=[...S.jail,...S.pen];C.smelt(S,a[0].u);C.smelt(S,a[1].u);if(S.jail[0])C.toDorm(S,S.jail[0].u)}
if(q.get('bc'))bmc=q.get('bc');
if(q.get('w')){C.bulkStart(S);C.penAdd(S,'o',120);C.penAdd(S,'r1',14);S.pcond.o=58;C.tameOf(S,'o')[1]=8;C.tameOf(S,'o')[2]=2;C.tameOf(S,'r1')[1]=5;C.preqOf(S).banq={n:6,lv:1,pay:60,due:S.day+5};S.preq.slave={n:5,lv:1,due:S.day+7}}if(q.get('rel')){S.pact=1;S.rel=+q.get('rel');S.relSeen=S.rel}if(q.get('np')){S.pact=0;S.rel=0}
if(q.get('ov')){S.over=q.get('ov')==='2'?'작위전에서 간수장이 쓰러졌다.':'카르마가 가득 찼다 — 협회의 총공격. 마왕이 직접 나서 전부 죽이고 지상을 지배한다.'}
if(q.get('wk')){S.raidD=99;S.pending=0;C.penAdd(S,'o',30);const A=()=>[...S.jail].sort((a,b)=>C.value(a)-C.value(b));[['cook',1],['smith',2],['fort',1],['supply',2],['nurse',1],['herd',1]].forEach(([hk,n])=>{for(let i=0;i<n&&A().length>3;i++)C.dispatch(S,A()[0].u,hk)});C.gangSet(S,'fort',10);S.fort=46;S.ration=2.4;S.ore=140}
if(q.get('ga')){S.galert=q.get('ga')==='2'?{fang:64,gold:38,crow:44,silver:22,holy:11}:{fang:36,gold:12};if(S.event&&S.event.t==='fdef'){const c=C.coalOf(S);S.event.by=c.on?c.L:c.L.slice(0,1);S.event.pw=Math.round(S.event.pw*c.m)}}
if(q.get('gt')){const u0=[...S.jail].find(x=>x.id==='sakura')||S.jail[0];if(u0){jsel=u0.u;hfile=1;jstep='file';ftab=q.get('gt')}}
if(q.get('pp')){const[t,st,a]=q.get('pp').split(':');dp={t,s:st||'',a:a||''};if(t==='d'&&S.dorm[0])dsel=S.dorm[0].u;if(t==='in')dp.L=S.jail.slice(0,3);if(t==='dm'&&S.demons&&S.demons[0])dp.a=S.demons[0].id}
if(q.get('wku')){const u0=[...S.jail].sort((a,b)=>C.value(b)-C.value(a))[+q.get('wku')-1]||S.jail[0];if(u0)dp={t:'dsp',s:'',a:String(u0.u)}}if(q.get('wks'))wkSel=q.get('wks');
/* 検査用：?drm=29 ＝ その日数だけ進めて 결산 の窓を開く（30 で月末） */if(q.get('drm')){S.raidD=999;for(let i=0;i<+q.get('drm');i++){S.pending=0;S.event=null;C.endDay(S,GD)}S.last.flow=dayFlow();drep=S.last}
if(q.get('p')){const p=q.get('p');pop=p==='hero'?{s:'hero',h:S.specials.find(h=>!h.hero).i}:{s:p,k:'orc'}}
draw();
/* 12/18 試験：승급欄つきの結果の窓 */if(q.get('wup')){wrep={ok:1,win:1,def:0,foe:'남작 네필라',loss:[['gob',42],['orc',11]],eaten:[],fate:[],lines:['남작 네필라을(를) 꺾었다 — 직속으로 들어온다 (충성 50)','작위: 남작','남작 네필라의 보물고를 털었다 +5000 G · 직할령 매달 +2000 G','약탈지가 열렸다 — 대학가 · 환락가 · 업무 지구'],up:{t:1,nm:'남작',treas:5000,dom:2000,tcap:40,reg:['대학가','환락가','업무 지구'],next:'자작 나가라'}};dp={t:'wres'};draw()}
/* 12/18 試験：開始直後の戦いの案内（tut=1）／勝って戻った所（tut=2） */if(q.get('tut')==='1'){S=C.newGame(GD,777);S.pro=2;cut=null;dp={t:'tut'};draw()}else if(q.get('tut')==='2'){S=C.newGame(GD,777);S.pro=2;cut=null;tutDone({loss:{gob:3}});draw()}
/* 12/18 試験：운명의 저울（fate=1 → 카르마 55・공격성 83・最近の変化つき） */if(q.get('fate')){S.karma=55;S.aggr=83;S.title=1;S.gl=[[3,'karma',3,'VVIP 출하'],[4,'aggr',6,'공물'],[5,'karma',1,'대여'],[5,'karma',2.4,'약탈'],[6,'aggr',-3,'여마족을 마왕 전속으로 보냄'],[7,'karma',1,'경매']];dp={t:'fate3'};draw()}
/* 12/18 試験：혹사の札（ow=1 → 감옥・숙소の子に 혹사 4일／지침） */if(q.get('ow')){S.jail.forEach((u,i)=>u.ow=[4,2,0][i%3]);S.dorm.forEach((u,i)=>u.ow=[5,2,0][i%3]);draw()}
/* 12/18 試験：밤（night=1 → 21:40） */if(q.get('night')){S.hm=1300;draw()}
/* 12/18 試験：ゲームオーバーの窓（gov=1・保存された今の状態で。「이 장 처음부터」を見る） */if(q.get('gov')){S.over='카르마가 가득 찼다 — 협회의 총공격. (시험)';modal='settle';draw()}
/* 12/18 試験：エンディング（ngw=1＝新しい盤で魔王を倒した事にする・周回ボタンを見る） */if(q.get('dlv')){S.dlv=+q.get('dlv');S.title=Math.max(S.title,(+q.get('dlv'))-1)}/* 12/18 숙소 단계の確認用 */if(q.get('ogq')){S.pact=1;S.rel=Math.max(S.rel||0,50);S.orgReq=null;C.orgNew(S,null,q.get('ogq')==='1'?null:q.get('ogq'));const L=[...S.jail,...S.pen];const pick=L.find(x=>C.orgQuote(S,x).ok)||L[0];if(pick&&typeof orgOpen==='function')orgOpen(pick.u);if(L[1])C.ogHit(L[1],'meal_dung',30);if(L[2]){C.ogHit(L[2],'w_cook',25);C.ogHit(L[2],'c_breedC',4)}dp={t:'org',s:'',a:''};draw()}/* 12/18 臓器依頼の確認用 */if(q.get('ogdmg')){[S.dorm[0],S.jail[0]].forEach(u=>{if(!u)return;['l_banquet','l_banquet','c_breedC','c_breedC','c_pain','c_choke'].forEach(k=>C.ogHit(u,k));C.ogHit(u,'meal_dung',16);C.ogHit(u,'w_cook',14);for(let i=0;i<5;i++)C.ogRegen(u,1)})}if(q.get('dtab')){dtab=q.get('dtab');draw()}if(q.get('jf')&&S.jail[+(q.get('ji')||0)]){jsel=S.jail[+(q.get('ji')||0)].u;hfile=1;jstep='file';ftab=q.get('jf');draw()}if(q.get('ogbank')){const L=[...S.jail,...S.pen];if(L[3])C.ogTake(S,L[3].u,'kid');if(L[4])C.ogTake(S,L[4].u,'eye');if(L[5])C.ogTake(S,L[5].u,'bm');if(S.dorm[0]){C.ogTake(S,S.dorm[0].u,'eye');C.ogHit(S.dorm[0],'tb_4');C.ogHit(S.dorm[0],'t_cut')}dp={t:'clinic',s:S.dorm[0]?String(S.dorm[0].u):'',a:''};draw()}/* 12/18 §9 의무실の確認用 */if(q.get('milk')){const L=[...S.jail,...S.pen];[2,4].forEach(i=>{if(L[i]){C.lacOn(S,L[i],'출산');C.milkSet(S,L[i].u,1)}});if(L[3])C.lacOn(S,L[3],'출산');const u=L[2];if(u&&q.get('mind'))u.int=+q.get('mind');if(u){u.ogBirth=3;for(let i=0;i<8;i++)C.ogHit(u,'w_milk');jsel=u.u;hfile=1;jstep='file';ftab='body'}draw()}if(q.get('corpse')){const L=[...S.jail,...S.pen];[1,2,3].forEach(i=>{if(L[i]){L[i].dur=1;C.ogTake(S,L[i].u,'kid')}});const B=C.corpseOf(S);if(B[0])B[0].at-=60*5;if(B[1])B[1].at-=60*40;dp={t:'body',s:'',a:''};draw()}if(q.get('strip')){const u=[...S.jail,...S.pen][2];if(u){jsel=u.u;hfile=1;jstep='file';ftab='body'}draw()}if(q.get('ogsat')){C.ogSatAdd(S,'kid',4);C.ogSatAdd(S,'eye',2)}if(q.get('winj')&&S.dorm[0]){S.title=Math.max(S.title,4);const inj=C.ogWar(S,S.dorm.slice(0,2).map(u=>u.u));wrep={ok:1,win:1,def:0,foe:'공작 발바라',loss:[['gob',42]],eaten:[],fate:[],lines:['공작 발바라을(를) 꺾었다'],inj};cur='war';dp={t:'wres'};draw()}if(q.get('ngw')){S=C.newGame(GD,777);S.pro=3;S.diff='normal';S.tut=1;S.me.lv=8;S.ttls={first:1};S.ttl='first';S.cntA={win:7,use:12};S.seen={sakura:{TM4_oral:1}};S.won=1;S.title=5;S.over='마왕을 쓰러뜨렸다 — 이제 간수장이 마왕이다. (시험)';dp=null;cut=null;modal='settle';draw()}
/* 12/18 試験：段階が上がり仕上がる調教の一回（?ovl=1） */if(q.get('ovl')&&S.dorm[0]){const u=S.dorm[0];u.obe=46;u.lesson={choke:2};u.goal='choke';u.busyT=0;u.fins={};dsel=u.u;const R=C.cond(S,u.u,'choke',1);if(R.ok){sc={u:u.u,k:'choke',step:9,R};cur='cond';draw()}}
if(q.get('arr')){arrive3(+q.get('arr')>50?0:+q.get('arr'),3,q.get('arr')==='77'?{r1:3,r2:0,r3:0}:null);dp={t:'in',L:(q.get('arr')>50?S.jail.filter(u=>u.t==='b'):S.jail.filter(u=>u.t!=='o')).slice(-3)};draw()}
if(q.get('k'))for(const sel of q.get('k').split('|')){const e=sel[0]==='~'?[...document.querySelectorAll('button,[data-pp],[data-go]')].find(x=>x.textContent.includes(sel.slice(1))):document.querySelector(sel);if(!e){document.title='NOSEL '+sel;console.log('NOSEL',sel);break}e.click()}
if(!q.get('t')&&!q.get('w'))setInterval(()=>{if(EMB&&!embOn)return;/* 엔진판 안에서는 이 화면이 떠 있을 때만 여기서 시간이 흐른다 */if(cur==='title'||!spd||modal||cut||pop||dp||drep||raid||jsel||sc||S.B||S.pending||S.over||C.duelOn(S))return;const d0=S.day,f0=S.fly&&S.fly.d===S.day?S.fly.n:0,r=C.tick(S,GD,10*spd);document.body.classList.toggle('night',C.isNight(S));if(S.day!==d0&&S.last){S.last.flow=dayFlow();drepBan(S.last);const bk=S.last.bulk,g=bk?bk.r1+bk.r2+bk.r3:0;if(g)arrive3(0,g,bk);if(S.last.in&&S.last.in.length)dp={t:'in',L:S.last.in};{const ln=!cut&&((typeof txNews==='function'&&txNews())||(typeof teachNews==='function'&&teachNews())||labNews());if(ln)cut=ln}if(cut||dp){save();draw();return}}else if(S.fly&&S.fly.d===S.day&&S.fly.n>f0&&S.flyCut!==S.day){S.flyCut=S.day;arrive3(S.fly.n-f0,0);save();draw();return}const c=document.getElementById('clk');if(r.ev.length){toast=r.ev[r.ev.length-1];save();draw()}else if(c)c.textContent=C.clock(S);if(S.hm%60===0)save()},1000);
/* 検査用：?wt=1 ＝ ?w=1 と同じ準備＋保存あり（出撃→戦い→本編へ戻るまでを通す）。비상식량 2 */
if(q.get('wt')){const J=S.jail.slice(-2);if(J[0])C.setCarry(S,'ration',J[0].u);if(J[1])C.setCarry(S,'shield',J[1].u);save()}
/* 12/22 場面へ直行：?w=1&cgv=<id>:<ジャンル>:<始めのコード>（保存しない。動く絵の確認用） */
if(q.get('w')&&q.get('cgv')){const [id,g,st]=q.get('cgv').split(':'),SH=id==='bg',h=SH?{name:st||''}:GD.heroines.find(x=>x.id===id),L=SH?(g||'').split(','):h&&h.cg&&h.cg[g||'strangle']||[];if(L.length){const sq=L.map(c=>SH?`cg/x_bg/${c}.webp`:`cg/${id}/${c}.webp`),i=st&&!SH?Math.max(0,L.findIndex(c=>c.startsWith(st))):0;S.pro=3;S.diff=S.diff||'normal';S.tut=1;dp=null;cut={seq:sq,i,img:sq[i],lb:'장면 보기',t:h.name,l:['']};draw()}}
/* 12/22 検査用：?w=1&hall=<段 0〜5>&hrel=<関係> ＝ 쇼장の窓を開く（保存しない）。hall=x＝協会の画面だけ／hall=i＝使者の申し出の場面。hsk=<演目>&hsu=<何番目の子>&hallgo=1 でその場で 1 回上げる。hw=<最近の公演数>＝열기の確認。hev=buy|cut|choke|none＝간부 の 매입・요구 を決め打ち */
if(q.get('w')&&q.get('hall')!=null){S.pro=3;S.diff=S.diff||'normal';S.tut=1;S.raidD=99;for(let i=0;i<4;i++){S.pending=0;S.event=null;C.endDay(S,GD)}S.event=null;S.pact=1;S.pactV=+q.get('henv')===3?3:2;S.rel=+(q.get('hrel')||70);S.relSeen=S.rel;S.gold=50000;S.hall=q.get('hall')==='i'?null:{lv:+q.get('hall')||0,d:S.day,n:0,sum:0};
 const J=[...S.jail];if(J[0])J[0].lesson={mast:3,choke:3};if(J[1]){C.toDorm(S,J[1].u);const d=S.dorm[S.dorm.length-1];if(d){d.yan=1;d.lesson={choke:2,mast:1}}}
 if(S.hall&&q.get('hw'))S.hall.log=Array.from({length:+q.get('hw')},(_,i)=>[S.day-1-i,i%2?'choke':'mast']);
 cut=null;cur='assoc';dp=/^[xi]$/.test(q.get('hall'))?null:{t:'hall'};if(q.get('hsk'))hsk=q.get('hsk');if(q.get('hev'))hevForce=q.get('hev');if(q.get('hsu')){const c=C.hallCand(S)[+q.get('hsu')-1];if(c)hsu=c.u}
 /* 12/22：htab=show|gala|trip／hinv=・ginv=<간부,…>／gauto=<연습 の回数>＝간부 ごとに 스타일 の合う子を仕込んで 차림 に順に置く／gadd=<부품,…>＝続けて足す（cut・grill・sale）／gsel=<何番目の札を直すか>／gdeny=1／gk=<부품>／ttrip=<간부>＝その人の 의뢰 を作る／tsu=<何番目>／galago=1・tripgo=1・tripi=1（의뢰 が来た場面） */
 /* 検査の盤は同じ子の写しなので 스타일 が全員同じ → 見本用にばらす（本編の子は元から別々） */
 if(S.hall&&q.get('htr')!=='0'){const TR=[['거유','반항'],['살집','울보','처녀'],['가녀림','순종','처녀'],['장신','꿋꿋'],['거유','유명인'],['살집','튼튼','무지'],['소형','총명','처녀'],['장신','반항','처녀'],['가녀림','울보'],['소형','순종'],['거유','무지'],['살집','꿋꿋']];C.hallCand(S).forEach((u,i)=>{u.tr=TR[i%TR.length].slice()})}
 if(q.get('htab'))htab=q.get('htab');if(q.get('hinv'))hinv=q.get('hinv').split(',');if(q.get('ginv'))ginv=q.get('ginv').split(',');if(q.get('gk'))gk=q.get('gk');
 if(S.hall&&S.hall.lv&&q.get('gauto')!=null){const n=+q.get('gauto'),L=C.hallCand(S).slice();['mast','beast','choke','feast'].forEach(k=>{const e=Object.keys(C.EXEC).find(x=>C.EXEC[x].pk===k);if(k!=='feast'&&S.hall.lv<C.HSHOW[k].lv)return;const u=L.sort((a,b)=>C.exLike(e,b)-C.exLike(e,a)||C.GRADEM[a.t]-C.GRADEM[b.t])[0];if(!u)return;L.splice(L.indexOf(u),1);if(n){if(k==='beast')u.breed={dog:2*n};else if(k!=='feast'){u.lesson=u.lesson||{};u.lesson[k]=n}}gitems.push({u:u.u,k})});(q.get('gadd')||'').split(',').filter(k=>C.HSHOW[k]).forEach(k=>{const u=L.shift();if(u)gitems.push({u:u.u,k})});if(q.get('gsel')){gsel=+q.get('gsel')-1;if(gitems[gsel])gk=gitems[gsel].k}if(q.get('gdeny'))gdeny=1}
 if(S.hall&&S.hall.lv&&q.get('ttrip')){const e=q.get('ttrip');S.hall.trip={d:S.day,due:S.day+3,host:e,k:C.EXEC[e].pk,name:null,nameNm:null,isNew:q.get('tripi')?1:0};if(q.get('tripi'))dp=null}
 if(q.get('tsu')){const t=C.tripOf(S),c=t&&C.hallCand(S).map(u=>[u,C.tripQuote(S,u)]).sort((a,b)=>b[1].sat-a[1].sat||C.GRADEM[a[0].t]-C.GRADEM[b[0].t])[+q.get('tsu')-1];if(c)tsu=c[0].u}
 /* 12/22：teach=<牢の何番目>・tid=<ヒロインの id>（牢に居なければ足す）＝협회 대여 の窓／tuse=<方式>／tout=<先に貸しておく数>／tgo=1＝その場で送る／tnews=comp|sold|milk|tx＝戻る日の知らせ
           tbody=<id>＝その子を 시체 보관소 に置いて開く（tbh=<死後の時間>）／torg=<id>＝장기 의뢰（간）を作って その子を選ぶ（ttx=1＝박제 を選ぶ）／ttxq=1＝작업대 を埋めておく */
 const tAdd=id=>{const h=GD.heroines.find(z=>z.id===id);if(!h)return null;const nu=C.makeUnit(S,h);S.jail.push(nu);return nu};
 if(q.get('teach')||q.get('tid')){const L0=[...S.jail,...S.pen],KS=Object.keys(C.TEACHUSE),tu=q.get('tuse');for(let i=0;i<+(q.get('tout')||0);i++){const x=L0[L0.length-1-i];if(x)C.send(S,x.u,'teach',tu&&i<C.TEACHUSE[tu].seat?tu:KS[i%KS.length])}
  const pool=[...S.jail,...S.pen].filter(y=>y.id!=='nana'),x=q.get('tid')?(pool.find(y=>y.id===q.get('tid'))||tAdd(q.get('tid'))):pool[+q.get('teach')-1];
  if(q.get('tnews')&&x){const k=q.get('tnews'),use=tu||'bride';S.last=S.last||{};if(k==='comp')S.last.comp=[{u:x,g:C.teachQuote(S,x,use).comp,use}];if(k==='sold')S.last.sold=[{u:x,g:C.teachQuote(S,x,use).buy,use}];if(k==='milk')S.last.milk=[x];if(k==='tx')S.last.tx=[{id:x.id,nm:x.nm,t:x.t,g:C.txQuote(S,x,{cut:1}).g}];dp=null;cut=k==='tx'?txNews():teachNews()}
  else teachOpen(x?x.u:null,tu||undefined)}
 if(q.get('ttxq')){const z=tAdd('generic_m')||tAdd('generic');if(z){S.jail.splice(S.jail.indexOf(z),1);S.gold+=200;C.txMake(S,z,{cut:1})}}
 if(q.get('tbody')){const z=tAdd(q.get('tbody'));if(z){S.jail.splice(S.jail.indexOf(z),1);const c=C.corpseAdd(S,z,'수술');if(q.get('tbh'))c.at=C.now(S)-(+q.get('tbh'))*60;if(q.get('tbcut'))C.ogOf(z).liv=[null];dp={t:'body',s:'',a:''}}}
 if(q.get('torg')){const z=[...S.jail,...S.pen].find(y=>y.id===q.get('torg'))||tAdd(q.get('torg'));if(z){S.orgReq=null;C.orgNew(S,z.t,'liv',C.aboOf(z));orgu=z.u;orgtx=q.get('ttx')?1:0;dp={t:'org',s:'',a:''}}}
 draw();
 if(q.get('tgo')){const b=document.querySelector('[data-teachgo]');if(b)b.click();if(q.get('cuti')&&cut&&cut.seq){cut.i=Math.min(cut.seq.length-1,+q.get('cuti'));draw()}}
 /* 12/22：henvno=hall|trip＝使者を断った場面（hall は hall=0 と、trip は ttrip=<간부> と一緒に） */
 /* 12/22：atab=trade|event＝協会の画面の束／asel=<牢の何番目>＝その子を選んだ所 */
 if(q.get('atab')||q.get('asel')){if(q.get('atab'))atab=q.get('atab');if(q.get('asel')){const c=[...S.jail].sort((a,b)=>C.value(b)-C.value(a))[+q.get('asel')-1];if(c)jsel=c.u}draw()}
 if(q.get('henvno')){const r=envNo(q.get('henvno'));if(r&&r.ok)draw()}
 if(q.get('hallgo')||q.get('galago')||q.get('tripgo')){const b=document.querySelector(q.get('galago')?'[data-galago]':q.get('tripgo')?'[data-tripgo]':'[data-hallgo]');if(b)b.click();if(q.get('cuti')&&cut&&cut.seq){cut.i=Math.min(cut.seq.length-1,+q.get('cuti'));draw()}}}
})();

