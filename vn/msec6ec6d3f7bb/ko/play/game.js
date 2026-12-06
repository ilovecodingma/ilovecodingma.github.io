'use strict';
// 고블린 간수의 납품 장부 — 설정159 기준 (수치는 잠정)
const $=s=>document.querySelector(s), app=$('#app'), ov=$('#ov');
const G=['E','D','C','B','A','S','SS'];
const NAMES={hina:'히나',sena:'세나',nana:'나나',kana:'카나',sakura:'사쿠라'};
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1)), cl=(v,a=0,b=100)=>Math.max(a,Math.min(b,v)), P=p=>Math.random()<p;
let CG={}, S=null, tab='cell', cur=null;
// ---------- 히로인 데이터 (설정159 §11) ----------
const HD={
 hina:{born:0,hp:85,mind:85,int:75,reb:25,sta:35,mana:30,weight:62,flesh:62,virgin:true,tags:['육감','고칼로리','다정함'],
  watch:'흠…… 먹을 데가 많겠군.',first:'저, 저를 보면서 왜 입맛을 다시는 거예요……?',body:'가슴 큼 · 살집 있고 잘록한 허리',
  shy:['……저, 정말 벗어야 하나요……?','부, 부끄러워요…… 보지 마세요……','얼굴이 뜨거워서…… 눈을 못 뜨겠어요……']},
 sena:{born:2,hp:75,mind:80,int:90,reb:60,sta:30,mana:55,weight:50,flesh:45,virgin:true,tags:['미모','도도함','커리어우먼'],
  watch:'호오, 얼굴이 반반하군. 흠집 내지 마라, 값 떨어진다.',first:'……만지지 마. 내가 누군지 알고 하는 짓이야?',body:'가슴 작음 · 늘씬한 장신',
  shy:['……눈 돌려. 보지 말라고 했잖아.','이, 이런 취급…… 절대 용서 안 해……','……입술을 깨물고 시선을 피한다.']},
 nana:{born:1,hp:80,mind:70,int:50,reb:40,sta:25,mana:35,weight:38,flesh:55,virgin:true,tags:['작은 체구','앳됨','다이어트식품'],
  watch:'쳇, 작군…… 취향 독특한 놈들한테는 비싸게 팔리겠어.',first:'시, 싫어어…… 집에 보내 줘……',body:'가슴 평평 · 작고 가냘픔(성인)',
  shy:['으으…… 부끄러워…… 하지 마……','귀까지 새빨개져서 몸을 웅크린다.','그, 그렇게 보지 마아……']},
 kana:{born:3,hp:60,mind:60,int:70,reb:50,sta:30,mana:60,weight:44,flesh:40,virgin:false,tags:['퇴폐미','닳고 닳음'],
  watch:'닳고 닳은 눈이군. 부서질 때 좋은 소리로 울겠어.',first:'……하. 그래서? 마음대로 하든가.',body:'가슴 중간 · 야윈 뼈대, 퇴폐적인 가늘음',
  shy:['……흥. 빤히 쳐다보기는.','뺨이 살짝 붉어졌지만 비웃듯 입꼬리를 올린다.','……이런 걸로 내가 흔들릴 줄 알고?']},
 sakura:{born:1,hp:80,mind:85,int:70,reb:8,sta:35,mana:45,weight:52,flesh:55,virgin:true,tags:['균형형','순종적','만능'],
  watch:'고분고분하군. 손이 안 가서 조교하기 좋겠어.',first:'……네. 무엇을, 하면 되나요……?',body:'가슴 중간 · 표준, 부드러운 둥글림',
  shy:['……네. ……부끄럽지만, 시키시는 대로……','볼을 붉히며 조용히 고개를 숙인다.','……저, 괜찮아요. 계속하세요……']}
};
const MOBN=['은지','하나','소라','리코','유나','미소','다은','채원','보라','세아','지아','나리'];
const STEPS=[['겉옷(재킷·후드)',70],['상의(블라우스·셔츠)',45],['하의(스커트·바지)',55],['스타킹·양말',20],['팬티',40],['브래지어',45]];
const BUST={hina:96,sena:80,nana:70,kana:82,sakura:84};
const dl=t=>(t||'').replace(/（[^）]*）/g,'').trim();
const hl=(h,n)=>h.mob?['……부끄러워요……','……싫어……','시선을 피한다.','','','','……보지 마세요……','……이제 아무것도 없어요.','체중은 재지 마세요…….','으읍……','아파요……','……확인하시는 거죠……','제 옷이 팔리는 건가요……?'][n-1]:dl(L160.her[h.key][n]);
const jl=n=>dl(L160.jail[n]).split('（')[0];
// ---------- 상태 ----------
function newGame(){return S={day:1,gold:900,fails:0,cap:15,lv:1,maxR:1,gear:0,gearEver:0,nursery:0,
 own:{rope:1},inv:{med:0,heal:3,drug:4,f1:3,f2:0,f3:0,l1:1,l2:0,l3:0,herb:0,hgear:0},
 rel:{orc:45,hunter:10,organ:10,dun:10,lord:10},hs:[],orders:[],seen:{},nid:1,mobN:0,ended:null,log:[]};}
const save=()=>{try{localStorage.setItem('gk_save2',JSON.stringify(S))}catch(e){}};
const load=()=>{try{const s=localStorage.getItem('gk_save2');if(s){S=JSON.parse(s);return true}}catch(e){}return false};
function mk(key){const d=HD[key];return{id:S.nid++,key,name:NAMES[key],mob:false,born:d.born,hp:d.hp,mind:d.mind,int:d.int,reb:d.reb,sta:d.sta,mana:d.mana,weight:d.weight,flesh:d.flesh,
 train:0,wear:0,virgin:d.virgin,strip:0,exam:false,eq:{},state:'cell',rentN:0,rest:0,tags:d.tags.slice(),tort:0,mut:[],preg:false,breast:0}}
function mkMob(){const n=MOBN[S.mobN++%MOBN.length];return{id:S.nid++,key:null,name:'일반인 '+n,mob:true,born:R(0,1),hp:R(55,85),mind:R(55,80),int:R(45,70),reb:R(20,50),sta:R(15,30),mana:R(10,25),weight:R(42,60),flesh:R(40,60),
 train:0,wear:0,virgin:P(.4),strip:6,exam:true,restr:0,state:'cell',rentN:0,rest:0,tags:['일반인'],tort:0,mut:[],preg:false,breast:0}}
const grade=h=>Math.min(6,h.born+Math.floor(h.train/25));
const gtag=h=>`<span class="gr g${G[grade(h)]}">${G[grade(h)]}</span>`;
const bar=(v,c,max=100)=>`<div class="bar ${c}"><i style="width:${cl(v/max*100)}%"></i><b>${Math.round(v)}</b></div>`;
const mult=k=>1+S.rel[k]/150;
const tier=()=>Math.min(3,Math.floor((S.rel.hunter+S.rel.organ+S.rel.dun+S.rel.lord)/70));
const inCell=()=>S.hs.filter(h=>h.state==='cell');
const stepsOf=h=>STEPS;
// ---------- CG ----------
function rc(h,c){if(!h||h.mob||!CG[h.key])return null;if(CG[h.key].includes(c))return c;const m=/^kd(\d+)$/.exec(c);if(m){const n=+m[1],fb=n<=2?['arrive']:n<=5?['casual']:n<=7?['under','casual']:['nude'];for(const f of fb.concat(['nude','cell']))if(CG[h.key].includes(f))return f}return null}
const hasCg=(h,k)=>h&&!h.mob&&h.key&&CG[h.key]&&CG[h.key].includes(k);
function artOf(h){
 if(h.onahole)return hasCg(h,'doll')?'doll':'nude'; // 감옥 안은 항상 전라 (설정159). 입하 직후(검품 전)만 끌려온 모습
 if(h.mob)return null;
 if(h.mind<20&&hasCg(h,'confess'))return 'confess';
 if(h.tort===S.day&&hasCg(h,'pillory'))return 'pillory';
 if(h.strip<STEPS.length)return hasCg(h,'kd2')?'kd2':'arrive';
 return h.eq&&h.eq.hook&&hasCg(h,'kd14')?'kd14':'nude'}
function artUrl(h,k){if(!h||h.mob||!k)return null;const fb={nude:'cell',confess:'nude',pillory:'nude',casual:'arrive'};
 for(const c of [k,fb[k],'cell'])if(c&&hasCg(h,c))return `img/${h.key}_${c}.webp`;return null}
// ---------- UI 도우미 ----------
function scene(o){
 return new Promise(res=>{let i=0;const lines=o.lines,cuts=o.cuts||[];const draw=()=>{
  let u=null;if(o.h&&!o.h.mob&&cuts.length){const c=rc(o.h,cuts[Math.min(i,cuts.length-1)]);if(c){u=`img/${o.h.key}_${c}.webp`;S.seen[o.h.key+'_'+c]=1}}
  ov.className='on';ov.innerHTML=`<div class="scene"><div class="im" style="${u?`background-image:url('${u}')`:''}">${u?'':(o.emoji||'🕯')}</div><div class="tt">${o.title||''}</div><div class="tx">${lines[i]}<small>${i+1}/${lines.length} ▶ 탭</small></div></div>`};
  draw();ov.onclick=()=>{i++;if(i>=lines.length){ov.className='';ov.innerHTML='';ov.onclick=null;res()}else draw()}});
}
function choose(title,opts,note){
 return new Promise(res=>{ov.className='on';ov.onclick=null;
  ov.innerHTML=`<div class="dlg"><h3>${title}</h3>${note?`<div class="small" style="margin-bottom:8px">${note}</div>`:''}${opts.map((o,i)=>`<div class="btn ${o.dis?'dis ':''}${o.c||'bDark'} opt" data-i="${i}">${o.t}${o.s?`<small>${o.s}</small>`:''}</div>`).join('')}<div class="btn bDark opt" data-i="-1">닫기</div></div>`;
  ov.querySelectorAll('[data-i]').forEach(e=>e.onclick=ev=>{ev.stopPropagation();const i=+e.dataset.i;ov.className='';ov.innerHTML='';res(i<0?null:opts[i].v)})});
}
const msg=(title,lines)=>new Promise(res=>{ov.className='on';ov.onclick=null;ov.innerHTML=`<div class="dlg"><h3>${title}</h3><div style="font-size:14px;line-height:1.7;margin-bottom:10px">${[].concat(lines).join('<br>')}</div><div class="btn bGold" id="okb">확인</div></div>`;$('#okb').onclick=()=>{ov.className='';ov.innerHTML='';res()}});
// ---------- 가격/품질 ----------
const entryVal=h=>Math.round(300*Math.pow(grade(h)+1,1.5)*(.4+h.hp/166)*(.4+h.int/166)*(1+h.train/200));
const kg=h=>Math.round(h.weight*.55*(h.onahole?.55:1)*10)/10;
const meatQ=h=>(h.flesh/50)*(h.hp/100);
const orderMatch=(o,r)=>{
 if(o.type==='entry')return r.kind==='entry'&&r.grade>=o.g&&(!o.virgin||r.virgin)&&r.train>=(o.tr||0);
 if(o.type==='liquor')return r.kind==='liquor'&&r.q>=o.q;
 if(o.type==='proc')return ['smoke','roast','top','dismantle'].includes(r.kind)&&r.q>=o.q&&r.kg>=o.kg;
 if(o.type==='meat')return ['meat','smoke','roast','top','dismantle'].includes(r.kind)&&r.kg>=o.kg;
 return false};
const orderTxt=o=>o.type==='entry'?`${G[o.g]}급 이상 엔트리${o.virgin?' · 처녀':''}${o.tr?` · 조교치 ${o.tr}+`:''}`:o.type==='liquor'?`품질 ${o.q.toFixed(1)} 이상의 명주 (술 담금)`:o.type==='proc'?`가공육(훈제·구이·부위·조리소재) 품질 ${o.q.toFixed(1)}+ · ${o.kg}kg+`:`고기 ${o.kg}kg 이상 (육질 불문)`;
function genOrder(first){
 const t=tier(),types=['entry','entry','liquor','proc','meat'];const ty=first?'meat':types[R(0,types.length-1)];
 const o={id:S.nid++,type:ty,due:S.day+R(6,10)+(first?2:0),client:['마왕군 보급부','귀족 마족','헌터 협회(밀거래)','타 던전 사자','마왕 직속 부관'][R(0,4)]};
 if(ty==='entry'){o.g=Math.min(5,R(0,2)+t);o.virgin=P(.4);o.tr=o.g>=2?o.g*8:0;o.rw=Math.round(260*Math.pow(o.g+1,1.5)*1.5*(1+t*.25));o.top=o.g>=3}
 if(ty==='liquor'){o.q=+(.9+R(0,6)/5+t*.4).toFixed(1);o.rw=Math.round(520*o.q*(1+t*.25))}
 if(ty==='proc'){o.q=+(.6+R(0,4)/8+t*.2).toFixed(1);o.kg=R(15,28);o.rw=Math.round(o.kg*26*o.q*(1+t*.3))}
 if(ty==='meat'){o.kg=first?15:R(14,30);o.rw=Math.round(o.kg*14*(1+t*.2))}
 if(t>=2)o.top=true;S.orders.push(o);return o}
// ---------- 대여(§6) ----------
const RENT=[
 {id:'barracks',n:'오크 병영 (시식·핥기·가구·장난 구타·주방 밑손질)',d:1,fee:130,wear:10,hp:18,int:8,mind:6,death:.10,p:'orc',pd:10,cuts:['barracks','mop','cage'],note:'건강↓↓ 지능↓↓ / 사고사·잡아먹힘 / 오크 관계↑ (오크에게 그녀는 고기·가축·도구)',
  l:['병영 문이 열리고, 오크들이 고기를 고르듯 훑어본다.','시식 삼아 핥고 베어 물고, 가구와 샌드백 취급을 받으며 주방 밑손질까지 당한다.','돌아올 때쯤엔 걸을 힘도 남지 않는다.']},
 {id:'toilet',wear:8,n:'오크 변소 (변기·밑 닦개)',d:1,fee:100,hp:10,int:6,mind:10,death:.04,p:'orc',pd:8,cuts:['toilet1','toilet2','toilet3'],note:'건강↓ 지능↓ / 수치 붕괴 / 관계↑',
  l:['변소 바닥 청소부터 시작이다.','오크들이 줄지어 들어오고, 그녀는 변기로 쓰인다.','수치심에 이성이 갉아먹힌다.']},
 {id:'tool',wear:12,n:'도구로서 오크 부대에',d:1,fee:110,hp:12,int:8,mind:28,death:.10,p:'orc',pd:10,cuts:['vac','mop'],note:'건강↓ 지능↓ 정신 붕괴 / 사망 / 청소기=입으로 바닥 오물, 머리카락으로 걸레질',
  l:['오크 병영의 바닥 청소 도구로 대여된다. 청소기 대신 입으로 바닥을 훑어야 한다.','머리카락은 걸레가 되어 오물을 닦는다.']},
 {id:'tank',wear:8,n:'물통',d:2,fee:230,hp:12,int:12,mind:8,death:.04,p:'dun',pd:7,cuts:['tank1','tank2','tank3','tank4'],note:'건강↓ 지능↓ / 낮은 확률로 사망',
  l:['물통 속에 가두고 쓰는 용도로 팔려 나간다.','이틀 동안 물통에서 보낸다.','한계가 가까워진다.','……돌아온 눈에 초점이 없다.']},
 {id:'milk',wear:6,n:'미노타우로스 목장 착유',d:3,fee:300,hp:10,int:2,mind:4,death:.01,p:'dun',pd:7,cuts:['milk'],note:'건강↓ 가슴↑ / 젖 매상 절반 분배 · 의존',breast:1,
  l:['미노타우로스 목장의 착유대에 묶인다.','젖이 불어 오르고, 몸이 그 쾌감에 길들여진다.']},
 {id:'breed',wear:12,n:'번식장',d:7,fee:520,hp:26,int:10,mind:12,death:.04,p:'dun',pd:12,cuts:['egg','cage'],note:'건강↓↓ 지능↓ / 임신하여 귀환',preg:true,
  l:['번식장에서 7일을 보내게 된다.','돌아올 때는 배가 불러 있다.']},
 {id:'feast',wear:3,light:1,n:'마족 연회의 장식',d:1,fee:160,hp:4,int:2,mind:3,death:0,p:'lord',pd:5,cuts:['market'],note:'소 / "맛보기"로 육질↓',flesh:8,
  l:['연회장의 장식물로 놓인다.','누군가 "맛을 좀 보자"며 한 입 베어 간다.']},
 {id:'lab',wear:8,n:'마족 연구소의 실험체',d:3,fee:340,hp:8,int:22,mind:10,death:.04,p:'dun',pd:8,cuts:['tankmr','cell'],note:'지능↓↓ 능력 랜덤 변동 / 변이(뿔·꼬리)',lab:true,
  l:['연구소의 수조에서 3일간 실험을 받는다.','돌아온 몸에 이상한 변화가 생겼다.']},
 {id:'arena',wear:10,n:'투기장 샌드백',d:1,fee:150,hp:24,int:4,mind:6,death:.03,p:'lord',pd:5,cuts:['drag','pillory'],note:'건강↓↓ / 골절로 장기 휴양',fx:'fracture',
  l:['투기장의 샌드백으로 세워진다.','몇 시간이고 두들겨 맞는다.']},
 {id:'bait',wear:6,n:'함정의 미끼 (헌터 낚시)',d:2,fee:260,hp:12,int:2,mind:4,death:.04,p:'hunter',pd:10,cuts:['combat','cage'],note:'건강↓ 반항↑ / 헌터 장비 노획 · 구출되어 도주',fx:'bait',
  l:['함정 한복판에 미끼로 묶인다.','헌터들이 구하러 몰려오는데……']},
 {id:'pet',wear:4,light:1,n:'귀족 마족의 애완',d:3,fee:280,hp:5,int:9,mind:5,death:.01,p:'lord',pd:7,cuts:['cell','heal'],note:'지능↓ 순종↑ / 인수 제의 → 처분 분기',fx:'pet',
  l:['귀족 마족의 저택에서 애완으로 길러진다.','목줄이 익숙해지고 있다.']},
 {id:'lord',wear:5,n:'마왕에게 봉사 파견 (명령)',d:5,fee:900,hp:10,int:12,mind:10,death:.02,p:'lord',pd:12,cuts:['arrive','confess'],note:'지능↓ 조교치↑(가끔) / 최고액+평가',fx:'lord',
  l:['마왕의 명령으로 파견된다. 거절할 수는 없다.','5일 뒤, 조용히 돌아온다.']},
 {id:'logi',n:'협회 하청 심야 물류 창고 (알몸·목줄로 짐 나르기)',d:2,fee:200,hp:12,int:0,mind:2,death:0,wear:8,sta:6,p:'hunter',pd:4,cuts:['drag','cell'],note:'건강↓ 체력↑ 마모↑ / 수입 중 / 비치명',
  l:['목줄만 찬 알몸으로 협회 하청 물류 창고에 넘겨진다.','한밤중 내내 지게차 옆에서 짐을 나른다.']},
 {id:'rubble',n:'게이트 주변 잔해 철거 현장 (사슬 찬 작업원)',d:2,fee:190,hp:20,int:0,mind:2,death:0,wear:8,sta:6,p:'hunter',pd:3,cuts:['drag','cell'],note:'건강↓↓ 체력↑ / 수입 중 / 비치명',
  l:['게이트 붕괴 현장에 사슬을 찬 작업원으로 투입된다.','이틀 동안 잔해를 치우며 굴러다닌다.']},
 {id:'factory',n:'불법 공장 라인 (알몸 검수·포장)',d:1,fee:90,hp:8,int:8,mind:0,death:0,wear:4,light:1,p:'organ',pd:3,cuts:['drag','cell'],note:'건강↓ 지능↓ / 수입 소 / 비치명',
  l:['알몸으로 컨베이어 앞에 선다.','하루 종일 검수와 포장만 반복한다.']},
 {id:'servant',n:'던전 병영 알몸 급사·빨래',d:1,fee:80,hp:0,int:0,mind:6,death:0,wear:3,light:1,p:'orc',pd:8,cuts:['barracks','wash'],note:'정신↓ / 오크 관계↑ / 수입 소 / 비치명',
  l:['알몸으로 병영 식당에 선다.','빨래와 시중을 들며 오크들의 시선을 견딘다.']},
 {id:'hunterden',n:'헌터 협회 지하 위안 시설 (부패 루트·인간 헌터 상대)',d:3,fee:480,hp:6,int:0,mind:18,death:0,wear:18,train:6,p:'hunter',pd:12,cuts:['cage','combat','confess'],note:'정신↓↓ 조교치↑ 마모↑↑ / 협회 호감↑ / 수입 높음 / 비치명',
  l:['협회 본부 지하의 비밀 위안 시설로 넘겨진다.','인간 헌터들을 상대하며 사흘을 보낸다.','돌아온 눈에서 빛이 많이 사라졌다.']},
 {id:'brothel',n:'번화가 불법 업소 (뒷골목 가게·러브호텔 출장, 손님 지정 의상)',d:2,fee:380,hp:5,int:0,mind:8,death:0,wear:8,p:'organ',pd:6,cuts:['market','cage'],note:'정신↓ 마모↑ / 수입 높음 / 비치명',
  l:['손님이 지정한 의상으로 갈아입는다.','이틀 동안 러브호텔로 출장을 다닌다.']},
 {id:'latrine',n:'공중화장실 변녀 (지하철·공원 화장실 구속, 사용당 과금)',d:1,fee:200,hp:6,int:8,mind:14,death:0,wear:9,p:'organ',pd:4,cuts:['cage','pillory'],note:'정신↓↓ 지능↓ 마모↑ / 수입 중(횟수 비례) / 비치명',
  l:['심야 지하철역 화장실 칸에 구속되고 이용료 단말기가 걸린다.','사용될 때마다 요금이 한 건씩 쌓인다.']},
 {id:'club',n:'지하 클럽 쇼 · 불법 라이브 방송 (공개 조교·후원금)',d:1,fee:220,hp:3,int:0,mind:4,death:0,wear:4,light:1,train:4,p:'organ',pd:5,cuts:['market','pillory'],note:'수치↓ 조교치↑ / 수입 중(시청 수 비례) / 비치명',
  l:['지하 클럽 무대에 올라 카메라 앞에 선다.','공개 조교가 생중계되고 후원금이 쏟아진다.']},
 {id:'party',n:'재벌·정치인 비밀 파티 (여체 상차림·인간 가구)',d:1,fee:240,hp:3,int:0,mind:7,death:0,wear:5,light:1,p:'lord',pd:8,cuts:['market','arrive'],note:'정신↓ 호감↑ / 수입 중 / 비치명',
  l:['고층 펜트하우스의 비밀 파티에 들여보내진다.','여체 상차림 대 위에 눕거나 가구가 되어 밤새 움직이지 못한다.']},
 {id:'lab2',n:'제약회사 뒷연구소 · 마족 연구소 피험체 (약물·감도 개조)',d:3,fee:420,hp:5,int:14,mind:6,death:0,wear:10,tag:'감도↑',p:'dun',pd:8,cuts:['tankmr','cell'],note:'지능↓ 감도↑(특성 부여) / 수입 높음 / 비치명',
  l:['약물을 투여받고 감도 개조를 받는다.','돌아온 몸이 작은 자극에도 떨린다.']}
];
const inRentCount=()=>S.hs.filter(h=>h.state==='rent').length;
const LABOR=['logi','rubble','factory','servant'];
const SEXV=['brothel','latrine','party','club'];
const feeOf=(h,r)=>Math.round((h.onahole?(r.id==='hunterden'?3:SEXV.includes(r.id)?1.5:1):(r.id==='hunterden'?.5:1))*r.fee*(1+grade(h)*.12)*mult(r.p)*Math.pow(.95,h.rentN)*(h.hp/100*.5+.5));
async function doRent(h,r){
 if(inRentCount()>=S.lv+1){await msg('대여 불가',['동시 대여 수 한도입니다. (감옥 등급 Lv'+S.lv+' → '+(S.lv+1)+'건)']);return}
 if(r.p==='orc'&&S.rel.orc<25&&P(.5)){S.rel.orc=cl(S.rel.orc-3);h.hp=cl(h.hp-10);await msg('오크의 방해',['오크들이 "싫은데?" 하며 받아주지 않고, 돌려보내면서 한 대 쳤다.',`${h.name} 건강 -10 (오크 관계가 나쁘다)`]);go();return}
 const ok=await choose(`${h.name} → ${r.n}`,[{t:`보낸다 (${r.d}일, 대여료 약 ${feeOf(h,r)}G)`,s:r.note,v:1,c:'bRed'}],'회수 가능 · 건강/지능이 깎여서 돌아옵니다. 대여 중에는 수용 정원을 차지하지 않습니다.');if(!ok)return;
 await scene({h,title:r.n,cuts:r.cuts,lines:r.l});
 h.state='rent';h.rent={id:r.id,back:S.day+r.d};S.rel[r.p]=cl(S.rel[r.p]+r.pd);
 save();cur=null;go()}
function rentBack(h){
 const r=RENT.find(x=>x.id===h.rent.id);const out=[];h.state='cell';h.rentN++;
 const fee=feeOf(h,r);S.gold+=fee;out.push(`${h.name} 귀환 — 대여료 +${fee}G`);
 h.hp=cl(h.hp-r.hp*R(8,12)/10);h.int=cl(h.int-r.int*R(8,12)/10);h.mind=cl(h.mind-r.mind);h.wear=cl((h.wear||0)+(r.wear||0));if(r.sta)h.sta=cl(h.sta+r.sta);if(r.train)h.train+=Math.round(r.train*tmul(h));if(r.tag&&!h.tags.includes(r.tag))h.tags.push(r.tag);if(h.wear>=100)out.push(`${h.name}의 마모도가 100에 도달 — 더 이상 대여할 수 없다. 처분만 가능.`);else if(h.wear>=80)out.push(`${h.name}은(는) 거의 망가졌다 (마모도 ${Math.round(h.wear)}) — 대여처가 제한된다.`);else if(h.wear>=50&&(h.wear-(r.wear||0))<50)out.push(`${h.name}은(는) 쓰던 물건이 되었다 (마모도 ${Math.round(h.wear)}) — 판매가 -30%·상위 의뢰 불가.`);
 if(P(r.death)){out.push(`사고 — "${P(.5)?'어이쿠, 우연히 죽여 버렸네':'……그냥 먹어 버렸다'}" ${h.name}은(는) 돌아오지 못했다.`);h.hp=0}
 else{
  if(r.breast){h.breast++;h.tags.includes('가슴↑')||h.tags.push('가슴↑')}
  if(r.flesh)h.flesh=cl(h.flesh-r.flesh);
  if(r.preg){h.preg=true;h.tags.push('임신')}
  if(r.lab){const m=R(0,2);if(m===0){h.tags.push('변이:뿔')}else if(m===1){h.tags.push('변이:꼬리')}h.sta=cl(h.sta+R(-6,12));h.mana=cl(h.mana+R(-6,14));out.push('실험으로 능력이 변동되었다.')}
  if(r.fx==='fracture'){h.rest=3;h.tags.push('골절');out.push('골절! 3일간 휴양이 필요하다.')}
  if(r.fx==='bait'){h.reb=cl(h.reb+10);if(P(.6)){S.inv.hgear++;out.push('헌터 장비를 노획했다. (상점에서 매각 또는 숨김 선택)')}if(P(.12)){out.push(`${h.name}은(는) 구출되어 도주했다……`);h.state='gone'}}
  if(r.fx==='pet'){h.reb=cl(h.reb-15);h.pet=true;out.push('귀족 마족이 인수를 제의했다. (처분의 "노예 매각" +50%)')}
  if(r.id==='hunterden'&&!h.onahole&&P(.25)){S.rel.hunter=cl(S.rel.hunter-10);S.fails++;out.push(`${h.name}이(가) 협회 시설에서 탈주 소동·신고를 일으켰다. 협회 호감 -10 · 기한 초과 +1`)}
  if(r.fx==='lord'&&P(.3)){h.train+=6;out.push('조교치가 올랐다.')}
 }
 delete h.rent;return out}
// ---------- 처분(§7) ----------
function procResult(h,kind,f){return{kind,q:meatQ(h)*(.75+.25*f),kg:kg(h),grade:grade(h),virgin:h.virgin,train:h.train}}
let curH=null;
const pickOrder=r=>{const m=S.orders.filter(o=>orderMatch(o,r)&&!(o.top&&curH&&(curH.wear||0)>=50));return m.length?m.sort((a,b)=>b.rw-a.rw)[0]:null};
async function dispose(h){
 curH=h;
 const e=entryVal(h),K=kg(h),mq=meatQ(h);
 const opts=h.onahole?[]:[
  {t:'엔트리 납품',s:`최고가 · 의뢰 일치 시 의뢰 보수, 아니면 약 ${Math.round(e*.5)}G`,v:'entry',c:'bGold'},
  {t:'술 담금 (항문·입으로 주입 → 항아리 봉인)',s:'마나 등급 × 술 종류 × 약재',v:'liquor',c:'bViolet'},
  {t:'훈제',s:`가공품 · ${K}kg · 입(과일·허브)과 항문(채움)의 등급으로 품질`,v:'smoke',c:'bViolet'},
  {t:'통구이 (素焼き)',s:'가공품 · 채움 등급이 품질을 좌우',v:'roast',c:'bViolet'},
  {t:'해체 (부위 판매)',s:'가공품 · 부위별 판매',v:'dismantle',c:'bViolet'},
  {t:'최상급 조리 소재',s:'가공품 · 마나가 높을수록 비쌈',v:'top',c:'bViolet'},
  {t:'암시장 — 헌터 협회',s:'중간~높음 · 발각 위험',v:'bm_hunter',c:'bRed'},
  {t:'암시장 — 장기 매매',s:'건강할수록 고가 (건강 70 미만은 감액)',v:'bm_organ',c:'bRed'},
  {t:'암시장 — 타 던전',s:'중간~높음 · 발각 위험',v:'bm_dun',c:'bRed'},
  {t:'다른 부대의 벌레 둥지로',s:`중간 · 약 ${Math.round((180+grade(h)*50)*(h.hp/100))}G`,v:'bug',c:'bRed'},
  {t:'노예로 판다',s:`저가 · 건강이 낮을수록 싸다 (약 ${Math.round(e*.25*Math.pow(h.hp/100,2)*(h.pet?1.5:1))}G)`,v:'slave',c:'bRed'},
  {t:'식육(kg) · 식당',s:`최저가 · 체중×품질×고기 나이 (약 ${Math.round(K*7*mq*(h.hp<40?.6:1))}G)${h.hp<40?' · 건강이 낮아 "스프용"':''}`,v:'meat',c:'bRed'},
  {t:'묘상원 (생체 비료)',s:'금액 적음 · 던전 강화(유지비↓) · 구출 불가 · 지능 0의 빈 껍데기',v:'nursery',c:'bDark'},
  {t:'엑기스 · 분쇄기의 비료',s:'소재로 변환 (조교 재료 +3, 40G)',v:'grind',c:'bDark'},
  {t:'오크에게 던져 준다',s:'수입 없음 · 오크 관계 +25',v:'orc',c:'bDark'}];
 if(h.onahole)opts.unshift({t:'암시장 — 오나홀 매입상',s:`오나홀 전용 · 고가 (약 ${Math.round(Math.max(450,e)*1.8*mult('organ')*((h.wear||0)>=50?.7:1))}G)`,v:'bm_onahole',c:'bGold'});
 const v=await choose(`${h.name}을(를) 처분 (회수 불가 · 즉시 정원이 빈다)`,opts);if(!v)return;
 const sure=await choose('정말 처분합니까?',[{t:'처분한다',v:1,c:'bRed'}],'되돌릴 수 없습니다.');if(!sure)return;
 let gold=0,lines=[],cuts=[],note='',party=null,pd=0,res=null;const done=o=>{S.orders=S.orders.filter(x=>x!==o);S.fails=0};
 if(v==='entry'){res={kind:'entry',grade:grade(h),virgin:h.virgin,train:h.train};const o=pickOrder(res);gold=o?o.rw:Math.round(e*.5);note=o?`의뢰 달성! 「${orderTxt(o)}」 +${o.rw}G`:'일치하는 의뢰가 없어 시중 시세로 납품.';if(o)done(o);party='lord';pd=8;cuts=['wash','sold'];lines=['몸을 씻기고 납품 준비를 한다.','마왕군 접수처에서 엔트리로 인수된다.']}
 else if(v==='liquor'){
  const t=await choose('술 종류',[{t:`싼 술 (보유 ${S.inv.l1})`,v:1,dis:S.inv.l1<1},{t:`명주 (보유 ${S.inv.l2})`,v:2,dis:S.inv.l2<1},{t:`선주 (보유 ${S.inv.l3})`,v:3,dis:S.inv.l3<1}],'상점에서 구입해 두어야 합니다.');if(!t)return;
  let hb=0;if(S.inv.herb>0){hb=await choose('약재를 넣을까요?',[{t:`넣는다 (보유 ${S.inv.herb})`,v:1},{t:'넣지 않는다',v:0}]);if(hb==null)return}
  S.inv['l'+t]--;if(hb)S.inv.herb--;const q=+((h.mana/60)*[0,1,1.6,2.4][t]*(1+.35*hb)*(.6+h.hp/250+h.train/600)).toFixed(2);
  res={kind:'liquor',q};const o=pickOrder(res);gold=o?o.rw:Math.round(480*q*(1+grade(h)*.2));note=`품질 ${q}${o?` — 의뢰 달성! +${o.rw}G`:' — 시장 매각'}`;if(o)done(o);
  cuts=['liq1','liq2','liq3','liq4','liq5'];lines=['항문에 술을 천천히 붓는다.','입으로도 술을 흘려 넣는다.','배가 술로 채워진다.','입구를 봉인한다.','항아리째 봉인되어 납품 창고로.'];party='dun';pd=6}
 else if(['smoke','roast','top','dismantle'].includes(v)){
  const f=await choose('채움 등급 (입: 과일·허브 / 항문: 채움)',[{t:`1등급 (보유 ${S.inv.f1})`,v:1,dis:S.inv.f1<1},{t:`2등급 (보유 ${S.inv.f2})`,v:2,dis:S.inv.f2<1},{t:`3등급 (보유 ${S.inv.f3})`,v:3,dis:S.inv.f3<1}],'상점에서 구입해 두어야 합니다.');if(!f)return;S.inv['f'+f]--;
  res=procResult(h,v,f);const pr={smoke:20,roast:16,dismantle:18,top:24+h.mana/6}[v];gold=Math.round(res.kg*pr*res.q*(h.hp<40?.4:1)*(1+.15*f));const o=pickOrder(res);
  if(o){gold=o.rw;note=`의뢰 달성! +${o.rw}G`;done(o)}else note=`품질 ${res.q.toFixed(2)} · ${res.kg}kg${h.hp<40?' (낮은 건강으로 감액)':''}`;
  const cm={smoke:[['hang','smoke','dish'],['고기걸이에 매단다.','연기가 천천히 몸을 감싼다.','훈제 완성.']],roast:[['hang','roast','meat'],['꼬챙이에 꿰어 불 위로.','통째로 노릇하게 굽는다.','도마에 올려 완성.']],dismantle:[['raw','jerky','meat'],['작업대에 눕힌다.','부위별로 해체한다.','부위별로 포장해 납품.']],top:[['oven','dish','meat'],['오븐에 넣고 허브로 맛을 낸다.','최상급 소재로 완성.','고급 식재로 납품한다.']]}[v];cuts=cm[0];lines=cm[1];party='lord';pd=4}
 else if(v==='bm_onahole'){gold=Math.round(Math.max(450,e)*1.8*mult('organ'));party='organ';pd=10;cuts=['doll'];lines=['오나홀 매입상이 상태를 확인한다.','고가에 인수된다.'];note='가공품 전용 시장.'}
 else if(v.startsWith('bm_')){
  const pk={bm_hunter:'hunter',bm_organ:'organ',bm_dun:'dun'}[v],mm={hunter:.7,organ:.9,dun:.8}[pk];let g=e*mm*mult(pk);if(pk==='organ'&&h.hp<70)g*=h.hp/100;gold=Math.round(g);
  if(P(Math.max(.05,.3-S.rel[pk]/300))){gold=Math.round(gold*.5);S.fails++;note='발각! 거래가 소문나 평가가 떨어졌다. (기한 초과 +1)'}else note='은밀히 거래 성립.';party=pk;pd=8;cuts=['market','sold'];lines=['어두운 거래소로 옮겨진다.','거래 성립. 대금을 받는다.']}
 else if(v==='bug'){gold=Math.round((180+grade(h)*50)*(h.hp/100));party='orc';pd=4;cuts=['bug'];lines=['다른 부대의 벌레 둥지로 보내진다.'];note='중간 가격.'}
 else if(v==='slave'){gold=Math.round(e*.25*Math.pow(h.hp/100,2)*(h.pet?1.5:1));cuts=['wash','market','wagon'];lines=['씻기고 목줄이 채워진다.','노예 시장에 세워진다.','마차에 실려 간다.'];note=h.hp<40?'건강이 낮아 헐값.':'';party='dun';pd=3}
 else if(v==='meat'){res={kind:'meat',kg:K,q:mq};gold=Math.round(K*7*mq*(h.hp<40?.6:1));const o=pickOrder(res);if(o){gold=o.rw;note=`의뢰 달성! +${o.rw}G`;done(o)}else note=h.hp<40?'"짐승 냄새가 나는군…… 스프용이다."':'';cuts=['raw','meat'];lines=['도살장으로 끌려간다.',`${K}kg의 식육이 되었다.`]}
 else if(v==='nursery'){gold=70;S.nursery++;cuts=['nur1','nur2','nur3','nur4','nur5'];lines=['묘상원으로 옮겨진다.','양분을 주입받는다.','뿌리가 박힌다.','뿌리가 몸 깊이 뻗는다.','지능이 사라진 채, 던전의 양분이 된다. (묘상원 Lv'+S.nursery+')'];note='던전이 강화되었다. 유지비 -4G/일.'}
 else if(v==='grind'){gold=40;S.inv.drug+=3;cuts=['grind'];lines=['분쇄기에 넣어 엑기스와 비료로 만든다.'];note='조교 재료 +3'}
 else if(v==='orc'){gold=0;S.rel.orc=cl(S.rel.orc+25);cuts=['mop'];lines=['"자, 먹이다." 오크들 앞에 고기처럼 던져 준다.'];note='오크 관계 +25'}
 if(h.onahole&&v!=='bm_onahole'&&gold>0){gold=Math.round(gold*.5);note+=' (오나홀 가공품은 전용 매입상 외에는 반값)'}
 if((h.wear||0)>=50&&gold>0&&!['nursery','grind','orc'].includes(v)&&!/의뢰 달성/.test(note)){gold=Math.round(gold*.7);note+=' (마모로 판매가 -30%)'}
 await scene({h,title:'처분',cuts,lines});
 if(party)S.rel[party]=cl(S.rel[party]+pd);S.gold+=gold;h.state='gone';S.hs=S.hs.filter(x=>x!==h);
 await msg('처분 완료',[`+${gold}G`,note]);save();cur=null;go()}
// ---------- 육성 ----------
// 구속 장비(쌓아서 장착 가능). 장착 수에 비례해 대기 중 조교치↑ · 건강↓ (잠정 수치)
const EQ=[['rope','밧줄',0,2,2],['shackle','족쇄(칸가)',300,2,2],['hogtie','호그타이',350,2,2],['hook','항문 갈고리',400,3,3],['blind','눈가리개',150,1,1],['gag','볼개그',200,2,2],['spec','개구·검경(벌림 기구)',500,3,3]]; // key,이름,가격,건강-/일,조교+/일
const eqOn=h=>EQ.filter(e=>h.eq&&h.eq[e[0]]);
const hpLoss=h=>eqOn(h).reduce((a,e)=>a+e[3],0), trGain=h=>eqOn(h).reduce((a,e)=>a+e[4],0);
const tmul=h=>1+h.train/150; // 조교치 보너스 배율
async function trainAct(h){
 const unl=S.lv>=2&&S.gearEver>0;
 if(h.onahole){await msg('육성 불가',['오나홀로 가공된 히로인은 조교·훈련을 할 수 없다. 혀가 없어 음식 섭취 불가 — 건강 회복 불가.'])}
 const k=await choose(`${h.name} 육성`,[
  {t:'조교',s:`조교 재료 1개 소모 (보유 ${S.inv.drug}) · 구속이 무거울수록 효율↑ · 반항이 높으면 안 오름`,v:'t',dis:S.inv.drug<1||h.onahole},
  {t:'훈련',s:unl?'체력·마나↑ (건강↓) · 복장 선택':'해금 조건: 장비 노획 + 감옥 등급 Lv2(C) 이상',v:'w',dis:!unl||h.onahole},
  {t:'급여 (회복식·약)',s:`건강은 급여로만 회복 · 회복식 +25 (보유 ${S.inv.heal}) / 고급 회복약 +60 (보유 ${S.inv.med||0})`,v:'h',dis:h.onahole||(S.inv.heal<1&&!(S.inv.med>0))},
  {t:'고문실',s:'반항↓↓ 건강↓ 정신↓ (벌의 방, 돈벌이가 아님)',v:'x',c:'bRed'}]);if(!k)return;
 if(k==='t'){S.inv.drug--;const eff=(0.6+0.3*eqOn(h).length)*tmul(h)*(h.reb>70?.4:1);const g=Math.round((6+R(0,6))*eff);h.train+=g;h.hp=cl(h.hp-4-hpLoss(h));
  await scene({h,title:'조교',cuts:['drag','cell'],lines:[`조교를 진행한다. (장비 ${eqOn(h).length}개 · 조교치 배율 ×${tmul(h).toFixed(2)})`,`조교치 +${g}${h.reb>70?' (반항이 높아 효율 저하)':''}`]})}
 if(k==='w'){const c=await choose('복장',[{t:'장비를 착용시킨다',v:'c'},{t:'전라로 한다',v:'n'}]);if(!c)return;const bm=tmul(h);h.sta=cl(h.sta+Math.round(5*bm));h.mana=cl(h.mana+Math.round(3*bm));h.hp=cl(h.hp-10);h.reb=cl(h.reb+(c==='c'?3:-2));
  await scene({h,title:'훈련',cuts:[c==='c'?'combat':'nude'],lines:['필사적으로 훈련하는 모습. 체력 +5, 마나 +3, 건강 -10']})}
 if(k==='h'){const f=await choose('급여',[{t:`회복식 +25 (보유 ${S.inv.heal})`,v:'heal',dis:S.inv.heal<1},{t:`고급 회복약 +60 (보유 ${S.inv.med||0})`,v:'med',dis:!(S.inv.med>0)}]);if(!f)return;S.inv[f]--;h.hp=cl(h.hp+(f==='med'?60:25));await msg('급여',[`${h.name}에게 먹였다. 건강 ${Math.round(h.hp)} (건강 0이면 죽고 회복 불가)`])}
 if(k==='x'){h.reb=cl(h.reb-35);h.hp=cl(h.hp-12);h.mind=cl(h.mind-12);h.tort=S.day;await scene({h,title:'고문실',cuts:['pillory'],lines:['고문실에서 벌을 받는다. 반항 -35, 건강 -12, 정신 -12']})}
 save();go()}
async function stripAct(h){
 const st=STEPS;if(h.strip>=st.length)return;const[nm,v]=st[h.strip];h.strip++;S.gold+=v;h.reb=cl(h.reb-4);const n=h.strip+2;
 const cg=hasCg(h,'kd'+n)?'kd'+n:(h.strip>=6?'nude':'kd2');
 await scene({h,title:`옷을 벗긴다 ${h.strip}/${st.length}`,cuts:[cg],lines:[`간수 「${jl(n)}」 <small style="position:static;color:#f2c15a">(${nm} 매각품 +${v}G)</small>`,`${h.name} 「${hl(h,n)}」`],emoji:'👗'});
 save();go()}
async function examAct(h){
 if(h.strip<STEPS.length||h.exam)return;h.exam=true;
 const bust=h.mob?78:BUST[h.key],total=STEPS.reduce((a,x)=>a+x[1],0);
 const c=n=>hasCg(h,'kd'+n)?'kd'+n:'nude';
 const ln=[];const push=(n,j)=>{ln.push([c(n),`간수 「${j}」`]);ln.push([c(n),`${h.name} 「${hl(h,n)}」`])};
 push(9,`체중 ${h.weight}kg, 가슴 ${bust}cm, 육질 ${h.flesh}……장부에 적어 둔다.`);
 push(10,jl(10));push(11,jl(11));
 push(12,h.virgin?'……처녀인가. 값이 확 뛰는군.':'쳇, 중고인가.');
 push(13,`옷 한 벌 ${total}G. 너는…… 아직 값을 매기는 중이다.`);

 for(let i=0;i<ln.length;i++){await scene({h,title:'검사실 · 건강 진단 '+Math.floor(i/2)+9+'/13',cuts:[ln[i][0]],lines:[ln[i][1]],emoji:'📏'})}
 if(h.virgin){S.gold+=60;await msg('검품 결과',['처녀 — 소변·애액도 상품이 된다. (+60G)'])}
 save();go()}
async function restrAct(h){S.own=S.own||{rope:1};h.eq=h.eq||{};
 const opts=EQ.map(e=>({t:`${h.eq[e[0]]?'해제':'장착'}: ${e[1]}`,s:S.own[e[0]]?`건강 -${e[3]}/일 · 조교치 +${e[4]}/일 · 반항 -1/일`:`상점에서 구입 필요 (${e[2]}G)`,v:e[0],dis:!S.own[e[0]],c:h.eq[e[0]]?'bGold':'bDark'}));
 const v=await choose('구속 · 장비 (겹쳐서 장착 가능)',opts,`현재 ${eqOn(h).length}개 → 하루 조교치 +${trGain(h)} · 건강 -${hpLoss(h)}. 건강은 급여로만 회복되고 0이 되면 죽습니다.`);if(v==null)return;
 if(h.eq[v]){h.eq[v]=false}else{h.eq[v]=true;
  if(v==='hook'&&!h.hookSeen&&!h.mob){h.hookSeen=true;await scene({h,title:'항문 갈고리 첫 장착',cuts:['kd14'],lines:[`간수 「${jl(14)}」`,`${h.name} 「${hl(h,14)}」`]})}
  if(v==='gag'&&!h.mob)await scene({h,title:'볼개그',cuts:['kd14'],lines:['간수 「입은 쓸 때만 열어 준다.」',`${h.name} 「으읍……！ 으, 으으읍……」`]})}
 save();go()}
async function onaholeAct(h){
 if(h.onahole||h.mob)return;
 const ok=await choose(`${h.name} — 오나홀 가공`,[{t:'혀와 사지를 모두 절단한다 (되돌릴 수 없다)',s:'말도 도망도 불가 · 조교/훈련/엔트리/노동 대여/전투 불가 · 대사 이벤트 없음 · 반항 영구 0 · 헌터 협회 지하 위안 시설 ×3, 불법 업소·공중화장실·비밀 파티·클럽 ×1.5 · 전용 매입상에서만 고가 처분 · 마모는 계속 쌓임',v:1,c:'bRed'}],'비가역 가공입니다. 건강 -20. ⚠ 혀가 없어 음식을 먹을 수 없으므로 급여·회복 아이템으로 건강이 회복되지 않고, 방치하면 하루 -1.5씩 줄어 죽습니다(죽으면 가치 0). 식육으로 만들면 무게는 약 55%. 빨리 대여·처분으로 쓰세요.');if(!ok)return;
 const ok2=await choose('정말 가공합니까?',[{t:'가공한다',v:1,c:'bRed'}]);if(!ok2)return;
 await scene({h,title:'오나홀 가공',cuts:['doll'],lines:['혀를 뽑고 사지를 모두 자른다. 지혈과 붕대 처리까지 끝낸다.',`${h.name} 「……」 (말이 되지 않는 소리만 새어 나온다)`,'이제 말도, 도망도 못 한다. 상품 분류가 바뀌었다.']});
 h.onahole=true;h.hp=cl(h.hp-20);h.reb=0;h.eq={};if(!h.tags.includes('오나홀'))h.tags.push('오나홀');save();go()}
async function rentMenu(h){if(h.rest>0){await msg('대여 불가',['골절 휴양 중입니다.']);return}const w=h.wear||0;if(w>=100){await msg('대여 불가',['마모도 100 — 대여할 수 없습니다. 처분만 가능합니다.']);return}
 const v=await choose(`${h.name} 대여처`,RENT.map(r=>({t:`${r.n} (${r.d}일)`,s:`${w>=80&&!r.light?'마모 80 이상: 이 대여처는 받아주지 않는다 · ':''}${h.onahole?(r.id==='hunterden'?'오나홀 가공: 대여료 ×3 · ':SEXV.includes(r.id)?'오나홀 가공: 대여료 ×1.5 · ':''):(r.id==='hunterden'?'미가공: 대여료 ×0.5 · 탈주·신고 위험 · ':'')}${r.note} · 마모 +${r.wear||0} · 약 ${feeOf(h,r)}G`,v:r,dis:(w>=80&&!r.light)||(h.onahole&&(LABOR.includes(r.id)||['barracks','tool','arena','bait','lord','pet'].includes(r.id))),c:r.death?'bDark':'bTeal'})),`동시 대여 ${inRentCount()}/${S.lv+1} · 마모도 ${Math.round(w)} (50 사용감·80 위태·100 대여불가, 회복 아이템으로 안 돌아감)`);if(v)await doRent(h,v)}
// ---------- 하루 진행 ----------
const SCHED={3:['nana'],5:['kana'],7:['sakura']};
async function nextDay(){
 const out=[];S.day++;
 const cell=inCell();if(cell.length>S.cap){cell.forEach(h=>h.hp=cl(h.hp-8));out.push(`정원 초과(${cell.length}/${S.cap}) — 전원 건강 -8`)}
 for(const h of cell){h.eq=h.eq||{};const n=eqOn(h).length;if(h.onahole){h.reb=0;h.hp=cl(h.hp-1.5);continue}
  if(n===0){h.hp=cl(h.hp-.3);h.train+=.5;h.reb=cl(h.reb+(h.key==='sakura'?.8:3))}else{h.hp=cl(h.hp-hpLoss(h));h.train+=trGain(h);h.reb=cl(h.reb-n*(h.key==='sakura'?.3:1))}
  if(h.reb>=85){if(h.reb>=100&&P(.3)){h.state='gone';out.push(`${h.name}이(가) 반항 끝에 탈주했다……`)}else{h.hp=cl(h.hp-8);out.push(`반항 사건 — ${h.name}이(가) 날뛰어 건강 -8. 고문실이나 구속 장비로 반항을 낮추세요. (반항 ${Math.round(h.reb)})`)}}
  if(h.rest>0){h.rest--;if(!h.rest)h.tags=h.tags.filter(t=>t!=='골절')}}
 for(const h of S.hs.filter(x=>x.state==='rent'&&x.rent.back<=S.day))out.push(...rentBack(h));
 for(const h of S.hs){if(h.state!=='gone'&&h.hp<=0){h.state='gone';out.push(`${h.name}은(는) 목숨을 잃었다……`)}}
 S.hs=S.hs.filter(h=>h.state!=='gone');
 const up=Math.max(0,10+inCell().length*12-S.nursery*4);S.gold-=up;out.push(`감옥 유지비 -${up}G`);
 S.rel.orc=cl(S.rel.orc-2);['hunter','organ','dun','lord'].forEach(k=>S.rel[k]=cl(S.rel[k]-.5));
 if(S.rel.orc<25&&P(.3)){const c=inCell();if(c.length){const h=c[R(0,c.length-1)];h.hp=cl(h.hp-15);out.push(`오크의 행패 — ${h.name} 건강 -15`)}}
 if(S.gear>0&&P(.03*S.gear)){S.gear=0;S.fails++;out.push('숨겨 둔 헌터 장비가 발각되었다! 기한 초과 +1')}
 const arr=(SCHED[S.day]||[]).slice();if(P(.6)&&inCell().length<S.cap+2)arr.push('mob');
 for(const o of S.orders.slice())if(o.due<S.day){S.orders=S.orders.filter(x=>x!==o);S.fails++;out.push(`의뢰 기한 초과: ${orderTxt(o)} (기한 초과 ${S.fails}/3)`)}
 if((S.day%3===0||S.orders.length<2)&&S.orders.length<5)genOrder();
 await msg(`${S.day}일째 아침`,out);
 for(const a of arr)await arrive(a);
 if(S.fails>=3||S.gold<-800){await ending('fired');return}
 save();go()}
async function arrive(a){
 const h=a==='mob'?mkMob():mk(a);S.hs.push(h);const c1=hasCg(h,'kd1')?'kd1':'arrive',c2=hasCg(h,'kd2')?'kd2':'arrive';
 if(h.mob){await scene({h,title:'약탈 입하',emoji:'⛓',lines:[`간수 「${jl(1)}」`,`${h.name} 「${hl(h,1)}」`,`간수 「일반인이군. 처음부터 알몸인 채로 감방행이다.」`]});return}
 const d=HD[h.key];
 await scene({h,title:'약탈 입하 1',cuts:[c1],lines:[`간수 「${jl(1)}」`,`${h.name} 「${hl(h,1)}」`]});
 await scene({h,title:'약탈 입하 2',cuts:[c2],lines:[`간수 「${d.watch} ${jl(2)}」`,`${h.name} 「${d.first}」`]})}
async function ending(k){
 S.ended=k;try{localStorage.removeItem('gk_save2')}catch(e){}
 const h0=S.hs.find(x=>!x.mob)||{mob:true};
 if(k==='fired')await scene({h:h0,title:'배드 엔딩 — 파면',cuts:['cell','pillory'],lines:['기한을 지키지 못해 간수는 파면되었다.','자신이 관리하던 히로인들이 있는 감옥에 내던져진다.','——배드 엔딩: 파면']});
 if(k==='win')await scene({h:h0,title:'트루 엔딩',cuts:['combat','arrive'],lines:['숨겨 둔 헌터 장비를 입은 SS급 히로인들이 마왕에게 도전한다.','격전 끝에 마왕이 쓰러진다.','간수는 새로운 던전의 주인이 되었다. ——트루 엔딩']});
 if(k==='lose')await scene({h:h0,title:'결전 패배',cuts:['pillory','confess'],lines:['마왕에게 패배한 히로인들. 출격한 이들은 사지가 모두 잘려 나간다.','마왕의 옥좌 곁에 "살아 있는 조각상"으로 장식된다.','간수는 게임 오버. ——결전 패배']});
 app.innerHTML=`<div class="title"><h1><small>END</small>${{fired:'파면',win:'트루 엔딩',lose:'결전 패배'}[k]}</h1><div class="btn bGold" onclick="location.reload()">타이틀로</div></div>`}
async function finalBattle(){
 const pool=inCell().filter(h=>!h.mob&&!h.onahole&&grade(h)>=3),ss=pool.filter(h=>grade(h)>=6);
 const v=await choose('마왕에게 도전',[{t:`출격 (SS급 ${ss.length}명 / B급 이상 ${pool.length}명)`,s:'숨겨 둔 헌터 장비가 출격 인원만큼 필요 · SS급 2명 이상 권장',v:1,c:'bRed'}],'승리하면 간수가 새 던전의 주인(트루 엔딩). 패배하면 출격 히로인은 살아 있는 조각상, 게임 오버.');if(!v)return;
 if(!pool.length){await msg('출격 불가',['B급 이상의 히로인이 없습니다.']);return}
 let pw=0;pool.forEach(h=>pw+=(h.train+h.sta+h.mana+(100-h.reb)/2)*(grade(h)>=6?1:.5));
 if(S.gear<pool.length)pw*=.6;
 await scene({h:pool[0],title:'결전',cuts:['combat'],lines:[`출격 ${pool.length}명. 총 전투력 ${Math.round(pw)} (필요 450)`,S.gear<pool.length?'장비가 부족해 약해졌다……':'숨겨 둔 헌터 장비를 입었다!']});
 await ending(pw>=450&&ss.length>=2?'win':'lose')}
// ---------- 화면 ----------
const topbar=()=>`<div class="top"><div class="pill"><small>소지금</small><span class="gold">${S.gold.toLocaleString()} G</span></div><div class="pill"><small>경과</small>${S.day}일째</div><div class="pill"><small>기한 초과</small><span style="color:${S.fails?'#ff9aa8':'#fff'}">${S.fails}/3</span></div><div class="pill" style="margin-left:auto"><small>정원</small>${inCell().length}/${S.cap}</div></div>`;
const NAV=[['cell','감옥','🔒'],['orders','의뢰','📜'],['shop','상점','🛒'],['rel','관계','🤝'],['gal','회상','🖼']];
const nav=()=>`<div class="nav">${NAV.map(([k,n,i])=>`<div data-tab="${k}" class="${tab===k&&!cur?'on':''}"><span>${i}</span>${n}</div>`).join('')}</div>`;
function thumb(h){if(h.mob)return `<div class="th">${h.state==='rent'?'🚚':'👤'}${gtag(h)}</div>`;const u=artUrl(h,h.state==='rent'?'cell':artOf(h));return `<div class="th" style="${u?`background-image:url('${u}')`:''}">${gtag(h)}</div>`}
function viewCell(){
 let h=`<div class="card"><b>🚚 약탈대</b>는 시간이 지나면 새 포로를 끌고 옵니다. 오크 부대 관계 <b>${Math.round(S.rel.orc)}</b></div><div class="grid2" style="margin-bottom:10px"><div class="btn bGold" data-act="next">☀ 다음 날<small>유지비·귀환·입하</small></div><div class="btn bDark" data-act="final">⚔ 마왕 도전<small>엔딩</small></div></div><h2>감옥</h2>`;
 if(!S.hs.length)h+='<div class="card">포로가 없습니다. 하루를 넘겨 다음 입하를 기다리세요.</div>';
 for(const x of S.hs){const low=x.hp<45?' low':'';
  h+=`<div class="cell" data-h="${x.id}">${thumb(x)}<div class="bd"><div class="nm">${x.name}<small>${x.state==='rent'?`대여 중 (${x.rent.back-S.day}일 후)`:`${G[x.born]}출신 → ${G[grade(x)]}${(x.wear||0)>=80?' · 위태':(x.wear||0)>=50?' · 사용감':''}`}</small></div><div class="row"><span>건강</span>${bar(x.hp,'hp'+low)}</div><div class="row"><span>정신</span>${bar(x.mind,'mp')}</div><div>${x.tags.map(t=>`<span class="chip${/임신|변이|골절/.test(t)?' warn':''}">${t}</span>`).join('')}</div></div></div>`}
 return h}
function viewDetail(h){
 const u=artUrl(h,h.state==='rent'?'cell':artOf(h));const st=stepsOf(h),done=h.strip>=st.length;
 const q=h.mob?'':h.onahole?'……(혀도 팔다리도 없다. 말은 새어 나오지 않는다)':(h.mind<20?'……(반응이 없다)':(h.eq&&h.eq.gag)?['으읍……','으, 으으읍……！','읍…… 읍……'][(h.id+S.day)%3]+' (볼개그)':h.reb<25?'……네…… 시키시는 대로…….':HD[h.key].first);
 let t=`<div class="btn bDark" data-act="back" style="margin-bottom:8px">‹ 감옥으로</div><div class="cg" style="${u?`background-image:url('${u}')`:''}">${u?'':'👤'}<div class="np"><b>${h.name}</b><div>${G[h.born]}출신 → 현재 ${gtag(h)} · ${h.mob?'일반인':HD[h.key].body}</div></div>${h.mob?'':`<div class="qt">${q}</div>`}</div>`;
 t+=`${h.onahole?'<div class="card hot" style="margin-top:8px"><b>⚠ 음식 섭취 불가 — 건강 회복 불가</b><br>혀가 없어 급여가 통하지 않습니다. 건강이 하루 -1.5씩 줄어 0이 되면 죽고 가치도 0입니다. 빨리 쓰고 처분하세요. (식육 무게 약 55%)</div>':''}<div class="card" style="margin-top:8px"><b>구속 장비 슬롯</b> (장착 ${eqOn(h).length}/${EQ.length}) — 하루 조교치 +${trGain(h)} · 건강 -${hpLoss(h)}<br>${EQ.map(e=>`<span class="chip${h.eq&&h.eq[e[0]]?' warn':''}">${e[1]}${h.eq&&h.eq[e[0]]?' ✔':(S.own&&S.own[e[0]]?'':' 🔒')}</span>`).join('')}<br><span class="small">장비 없음: 조교치 +0.5/일·건강 -0.3/일·반항 +3/일(85 이상이면 반항 사건, 100이면 탈주 위험). 장비를 끼우면 반항이 내려가는 대신 건강이 깎입니다. 건강=수명, 0이 되면 죽음(회복 불가). 회복은 급여 아이템뿐이고 판매가는 건강에 비례합니다.</span></div><div class="gauges"><div class="row"><span>건강</span>${bar(h.hp,'hp'+(h.hp<45?' low':''))}</div><div class="row"><span>정신</span>${bar(h.mind,'mp')}</div><div class="row"><span>지능</span>${bar(h.int,'iq')}</div><div class="row"><span>반항심</span>${bar(h.reb,'rb')}</div><div class="row"><span>조교치</span>${bar(h.train,'tr',150)}</div><div class="row"><span>체력</span>${bar(h.sta,'orc')}</div><div class="row"><span>마나</span>${bar(h.mana,'mp')}</div><div class="row"><span>육질</span>${bar(h.flesh,'hp')}</div><div class="row"><span>마모도</span>${bar(h.wear||0,'rb')}</div></div><div class="small" style="margin-bottom:8px">체중 ${h.weight}kg (식육 ${kg(h)}kg) · 대여 ${h.rentN}회 · 복장 전라(항상) · 엔트리 시세 ${entryVal(h)}G · 조교치 배율 ×${tmul(h).toFixed(2)}${h.virgin?' · 처녀':''}</div>`;
 if(h.state==='rent')return t+`<div class="card">대여 중입니다. ${h.rent.back-S.day}일 뒤 돌아옵니다.</div>`;
 if(!h.mob)t+=`<div class="grid2" style="margin-bottom:8px"><div class="btn bTeal ${done?'dis':''}" data-act="strip">${done?'모두 벗김':`한 장씩 벗긴다 (${h.strip}/${st.length})`}<small>${done?'':st[h.strip][0]+' · +'+st[h.strip][1]+'G'}</small></div><div class="btn bViolet ${(!done||h.exam)?'dis':''}" data-act="exam">${h.exam?'검사 완료':'건강 진단·검사'}<small>계측·입·항문·처녀 확인</small></div></div>`;
 t+=`<div class="grid3" style="margin-bottom:8px"><div class="btn bGold" data-act="train">육성<small>조교·훈련·건강·고문</small></div><div class="btn bTeal" data-act="rent">대여<small>회수 가능</small></div><div class="btn bRed" data-act="disp">처분<small>회수 불가</small></div></div><div class="btn bDark ${h.onahole||h.mob?'dis':''}" data-act="onahole" style="margin-bottom:8px">${h.onahole?'오나홀 가공 완료':'가공: 오나홀 (혀·사지 절단, 비가역)'}<small>전용 용도 · 확인 후 실행</small></div><div class="btn bDark" data-act="restr">구속·장비 장착<small>${eqOn(h).length}개 장착</small></div>`;
 return t}
function viewOrders(){let h=`<h2>의뢰 (조건만 제시 · 히로인을 지명하지 않음)</h2><div class="small" style="margin-bottom:6px">의뢰 단계 ${tier()} · 호감이 높을수록 고위 의뢰</div>`;
 if(!S.orders.length)h+='<div class="card">의뢰가 없습니다.</div>';
 for(const o of S.orders.slice().sort((a,b)=>a.due-b.due)){const d=o.due-S.day;h+=`<div class="card ${d<=2?'hot':''}"><span class="rw">${o.rw}G</span><b>${o.client}</b><br>${orderTxt(o)}<br><span class="small">기한 ${d}일 후 (${o.due}일째) · 처분에서 조건을 채우면 자동 납품</span></div>`}
 return h+`<div class="card">기한 초과가 쌓이면 파면 (${S.fails}/3). 납품에 성공하면 초과 횟수가 초기화됩니다.</div>`}
function viewShop(){
 const it=(n,s,cost,act)=>`<div class="card" style="display:flex;gap:8px;align-items:center"><div style="flex:1"><b>${n}</b><br><span class="small">${s}</span></div><div class="btn bGold" data-buy="${act}" style="width:92px">${cost}G</div></div>`;
 let h='<h2>상점</h2>'+it(`건강 유지 아이템 (보유 ${S.inv.heal})`,'건강 +25',40,'heal')+it(`조교 재료 (보유 ${S.inv.drug})`,'조교 1회분',25,'drug')
 +it(`채움 1등급 (${S.inv.f1})`,'과일·허브 등 기본',20,'f1')+it(`채움 2등급 (${S.inv.f2})`,'고급 허브',60,'f2')+it(`채움 3등급 (${S.inv.f3})`,'최고급',150,'f3')
 +it(`싼 술 (${S.inv.l1})`,'술 종류 ×1.0',40,'l1')+it(`명주 (${S.inv.l2})`,'술 종류 ×1.6',120,'l2')+it(`선주 (${S.inv.l3})`,'술 종류 ×2.4',300,'l3')+it(`약재 (${S.inv.herb})`,'술 품질 +35%',60,'herb');
 h+='<h2>구속 장비 (겹쳐 장착 · 조교치↑ 건강↓)</h2>'+EQ.filter(e=>e[2]>0).map(e=>it(`${e[1]} ${S.own&&S.own[e[0]]?'(구입함)':''}`,`장착 1개당 하루 건강 -${e[3]} · 조교치 +${e[4]}${e[0]==='hook'?' · 장착 시 독방 CG 변화':''}${e[0]==='gag'?' · 대사가 먹먹해짐':''}`,e[2],e[0])).join('')+it(`고급 회복약 (보유 ${S.inv.med||0})`,'건강 +60 (급여로만 회복 · 고가)',150,'med')+'<h2>설비 투자</h2>'
 +it(`정원 확장 (현재 ${S.cap})`,'+3명',800,'cap')+it(`감옥 등급 상승 (Lv${S.lv} = ${G[S.lv+1]}급)`,'동시 대여 수+1 · 훈련 해금 조건(Lv2 이상)',1500*S.lv,'lv');
 return h+`<h2>헌터 장비 (보유 ${S.inv.hgear} / 숨김 ${S.gear})</h2><div class="grid3"><div class="btn bDark ${S.inv.hgear?'':'dis'}" data-gear="sell">팔기 (+400G)</div><div class="btn bDark ${S.inv.hgear?'':'dis'}" data-gear="hide">숨기기<small>발각 위험</small></div><div class="btn bDark ${S.gear?'':'dis'}" data-gear="sellh">숨긴 것 팔기</div></div>`}
const PARTY=[['orc','오크 부대','🐗','orc'],['hunter','헌터 협회','🗡','fv'],['organ','장기 매매상','🫀','fv'],['dun','타 던전','🏰','fv'],['lord','마왕(던전의 주인)','👑','fv']];
function viewRel(){
 const rf=S.hs.find(x=>!x.mob)||null;const ph=k=>rf&&hasCg(rf,k)?`img/${rf.key}_${k}.webp`:'';
 const tips={orc:'올리는 법: 히로인을 던져 준다(+25) · 병영 봉사/변소/도구 대여(+8~10). 하루 -2. 25 미만이면 대여 거부·행패(건강 -15).',hunter:'암시장 거래·함정 미끼 대여로 상승. 높으면 매입가↑ 고위 의뢰.',organ:'암시장(장기) 거래로 상승. 건강한 상품일수록 고가.',dun:'노예·술·물통·목장·번식장·연구소 등으로 상승. 대여료↑.',lord:'엔트리 납품·가공품·마왕 봉사·연회·애완 등으로 상승. 최고가 의뢰.'};
 const pimg={orc:ph('barracks'),hunter:ph('combat'),organ:ph('market'),dun:ph('tankmr')||ph('milk'),lord:ph('arrive')};
 let h=`<h2>관계 (현재 의뢰 단계 ${tier()})</h2>`;
 for(const[k,n,ic,c]of PARTY){const v=S.rel[k];const eff=k==='orc'?(v<25?'<span style="color:#ff9aa8">⚠ 행패 중 — 대여 거부·건강 감소</span>':v>70?'우호적 — 대여 거부 없음':'보통'):`매입가·대여료 ×${mult(k).toFixed(2)}`;
  h+=`<div class="card" style="padding:0;overflow:hidden;position:relative"><div style="position:absolute;inset:0;background:${pimg[k]?`url('${pimg[k]}') center 25%/cover`:'#241a33'};opacity:.28"></div><div style="position:relative;padding:10px 12px"><b style="font-size:17px">${ic} ${n}</b><div class="row" style="margin:5px 0"><span>${k==='orc'?'관계':'호감'}</span>${bar(v,c)}</div><div>${eff}</div><div class="small" style="margin-top:3px">${tips[k]}</div></div></div>`}
 return h}
function viewGal(){const all=[];for(const k of Object.keys(CG))for(const c of CG[k])all.push([k,c]);const n=all.filter(([k,c])=>S.seen[k+'_'+c]).length;
 let h=`<h2>회상 (본 CG ${n}/${all.length})</h2><div class="grid3">`;for(const[k,c]of all)h+=S.seen[k+'_'+c]?`<div class="cell" data-view="${k}_${c}" style="height:140px;margin:0;background:url('img/${k}_${c}.webp') center 20%/cover"></div>`:`<div class="cell" style="height:140px;margin:0;justify-content:center;align-items:center;color:#6f5f85;font-size:26px">🔒</div>`;return h+'</div>'}
function go(){
 if(!S||S.ended)return;
 let hh=cur?S.hs.find(h=>h.id===cur):null;if(!hh)cur=null;
 const body=cur?viewDetail(hh):{cell:viewCell,orders:viewOrders,shop:viewShop,rel:viewRel,gal:viewGal}[tab]();
 app.innerHTML=topbar()+`<div class="main">${body}</div>`+nav()}
// ---------- 이벤트 ----------
let busy=false;
app.addEventListener('click',async e=>{
 const t=e.target.closest('[data-tab],[data-h],[data-act],[data-buy],[data-gear],[data-view],[data-new],[data-cont]');if(!t||busy)return;const d=t.dataset;busy=true;
 try{
 if(d.new!==undefined){newGame();genOrder(true);await intro();save();go();return}
 if(d.cont!==undefined){load();go();return}
 if(d.view){ov.className='on';ov.innerHTML=`<div class="scene" style="background:#000 url('img/${d.view}.webp') center/contain no-repeat"></div>`;ov.onclick=()=>{ov.className='';ov.innerHTML=''};return}
 if(d.tab){tab=d.tab;cur=null;go();return}
 if(d.h){cur=+d.h;go();return}
 const h=cur?S.hs.find(x=>x.id===cur):null;
 if(d.buy){const c={heal:40,drug:25,f1:20,f2:60,f3:150,l1:40,l2:120,l3:300,herb:60,shackle:300,hogtie:350,hook:400,blind:150,gag:200,spec:500,med:150,cap:800,lv:1500*S.lv}[d.buy];if(S.gold<c){await msg('돈 부족',['소지금이 부족합니다.']);return}S.gold-=c;
  if(EQ.some(e=>e[0]===d.buy)){S.own=S.own||{rope:1};S.own[d.buy]=1}else if(d.buy==='cap')S.cap+=3;else if(d.buy==='lv')S.lv++;else S.inv[d.buy]++;save();go();return}
 if(d.gear){if(d.gear==='sell'&&S.inv.hgear){S.inv.hgear--;S.gold+=400;S.gearEver++}if(d.gear==='hide'&&S.inv.hgear){S.inv.hgear--;S.gear++;S.gearEver++}if(d.gear==='sellh'&&S.gear){S.gear--;S.gold+=400}save();go();return}
 const a=d.act;
 if(a==='back'){cur=null;go()}else if(a==='next')await nextDay();else if(a==='final')await finalBattle();
 else if(h){if(a==='strip')await stripAct(h);if(a==='exam')await examAct(h);if(a==='train')await trainAct(h);if(a==='rent')await rentMenu(h);if(a==='disp')await dispose(h);if(a==='restr')await restrAct(h);if(a==='onahole')await onaholeAct(h);}
 }finally{busy=false}
});
async function intro(){await msg('고블린 간수의 납품 장부',['당신은 마왕군 던전의 감옥을 맡은 간수 고블린. 싸우지 않는다.','약탈로 끌려온 히로인의 옷을 한 장씩 벗겨 팔고, 육성·대여·처분으로 돈을 만들어 의뢰를 기한 안에 납품하라.','기한 초과가 3번 쌓이면 파면. 이 게임은 19세 이상 이용가의 픽션입니다.']);
 for(const k of ['hina','sena'])await arrive(k)}
function title(){
 const strips=Object.keys(NAMES).map(k=>CG[k]&&CG[k].includes('casual')?`<div style="background-image:url('img/${k}_casual.webp')"></div>`:'').join('');
 const has=!!localStorage.getItem('gk_save2');
 app.innerHTML=`<div class="title"><div class="strips">${strips}</div><h1><small>― 감옥 관리 · 납품 시뮬레이션 ―</small>고블린 간수의<br>납품 장부</h1><div class="small">19세 이상 · 허구의 성인 게임 (성기는 모자이크 처리)</div>${has?'<div class="btn bGold" data-cont>이어서 하기</div>':''}<div class="btn ${has?'bDark':'bGold'}" data-new>처음부터</div></div>`}
fetch('cg.json').then(r=>r.json()).then(j=>{CG=j;title()});
