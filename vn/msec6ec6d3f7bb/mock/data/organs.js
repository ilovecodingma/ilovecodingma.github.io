/* 臓器の台帳（12/18 企画_臓器_健康.md）
   臓器を 1 つ足す＝ORGANS に 1 行。傷の出どころを足す＝OGX に 1 行。出自＝OGBG。依頼で取れる形＝HARV。
   n＝左右の数／tx＝移植できる（売れる）／abo＝血液型の一致が要る／rg＝再生率（1 日）／sc＝瘢痕率（戻らない割合）／x＝値の比／vit＝尽きると死ぬ
   pos＝体の図の位置（viewBox 0 0 120 260） */
(function(root){
const ORGANS={
 brn:{nm:'뇌',tx:0,rg:.005,sc:.9,vit:1,pos:[[60,16,13]],why:'저산소 · 두부 외상 · 약 — 신경세포는 돌아오지 않는다'},
 eye:{nm:'각막',n:2,tx:1,abo:0,rg:.1,sc:.7,x:.25,isch:'보관 14일',pos:[[54,22,3],[66,22,3]],why:'혈관이 없어 혈액형이 안 맞아도 이식된다'},
 thr:{nm:'목 · 기도',tx:0,rg:.08,sc:.3,pos:[[60,44,5]],why:'교살 · 강제 구강 — 후두 · 기관 · 설골 손상'},
 lng:{nm:'폐',n:2,tx:1,abo:1,rg:.03,sc:.5,x:1.4,isch:'6–8시간',vit:1,pos:[[48,74,10],[72,74,10]],why:'연기 · 분진은 COPD · 진폐 — 되돌릴 수 없다'},
 hrt:{nm:'심장',tx:1,abo:1,rg:.01,sc:.8,x:2.5,isch:'4–6시간',vit:1,pos:[[63,82,6]],why:'심근은 재생하지 않는다 · 보관이 가장 짧다'},
 liv:{nm:'간',tx:1,abo:1,rg:.04,sc:.15,x:1.5,isch:'12시간',vit:1,pos:[[50,102,10]],why:'잘라도 6–8주면 부피가 돌아온다 · 술 · 약 · 오물(간염)'},
 stm:{nm:'위',tx:0,rg:.2,sc:.1,pos:[[69,104,7]],why:'점막은 며칠이면 돌아온다'},
 pan:{nm:'췌장',tx:1,abo:1,rg:.02,sc:.4,x:1.3,isch:'12–18시간',pos:[[63,116,5]],why:'술이 췌장염의 첫째 원인'},
 kid:{nm:'신장',n:2,tx:1,abo:1,rg:.03,sc:.6,x:1,isch:'24–36시간',vit:1,pos:[[46,122,5],[74,122,5]],why:'네프론은 재생하지 않는다 · 한쪽만으로 산다'},
 int:{nm:'소장',tx:1,abo:1,rg:.3,sc:.1,x:1.4,isch:'6–12시간',pos:[[60,140,11]],why:'점막은 3–5일마다 바뀐다 · 오물은 장염 · 기생충'},
 ute:{nm:'자궁',tx:1,abo:1,rg:.05,sc:.4,x:1,isch:'6–8시간',pos:[[60,160,6]],why:'자궁 이식(생체 기증 있음) · 반복 임신은 손상 · 탈출'},
 vag:{nm:'질 · 경부',tx:0,rg:.07,sc:.35,pos:[[56,176,4]],why:'열상은 6주면 막히지만 흉터 · 누공은 남는다'},
 brs:{nm:'유방 · 유선',tx:0,n:2,rg:.08,sc:.25,pos:[],why:'유선염은 낫지만 고름집 · 섬유화는 남는다'},
 ana:{nm:'항문 · 직장',tx:0,rg:.06,sc:.4,pos:[[65,178,4]],why:'괄약근 파열 · 직장 탈출은 돌아오지 않는다'},
 bm:{nm:'골수',tx:1,abo:0,rg:.05,sc:.05,x:.4,pos:[[50,210,4],[70,210,4]],why:'4–6주면 돌아온다 · HLA만 맞으면 혈액형 무관'},
 skn:{nm:'피부',tx:1,abo:0,rg:.12,sc:.3,x:.2,pos:[],why:'채피부는 2–3주면 아문다'}
};
/* 依頼で取る形：side＝片方／part＝一部（h を下げて再生）／kill＝死ぬ／min＝取れる状態 */
const HARV={
 kid:{nm:'신장 1개',og:'kid',side:1,x:1,p:640,cv:'body'},
 livp:{nm:'간 일부',og:'liv',part:45,x:1.1,min:70,p:700,cv:'body'},
 liv:{nm:'간 전체',og:'liv',kill:1,x:1.5,p:960,cv:'body'},
 hrt:{nm:'심장',og:'hrt',kill:1,x:2.5,p:1600,cv:'mana'},
 lng:{nm:'폐 한쪽',og:'lng',side:1,x:1.4,p:900,cv:'mana'},
 lng2:{nm:'폐 양쪽',og:'lng',both:1,kill:1,x:2.6,p:1660,cv:'mana'},
 pan:{nm:'췌장',og:'pan',kill:1,x:1.3,p:830,cv:'body'},
 int:{nm:'소장',og:'int',kill:1,x:1.4,p:900,cv:'body'},
 eye:{nm:'각막 1장',og:'eye',side:1,x:.25,p:190,cv:'surf'},
 ute:{nm:'자궁',og:'ute',x:1,p:640,cv:'body'},
 bm:{nm:'골수',og:'bm',part:35,x:.4,p:260,cv:'mana'},
 skn:{nm:'피부',og:'skn',part:30,x:.2,p:130,cv:'surf'}
};
/* 12/18 ユーザー「장기 가격도 책정해・등급별」：p＝범용 일반・표준の値（G）。cv＝등급の曲線
   mana＝마력が回る臓器（心・肺・骨髄）は上の등급ほど跳ねる／body＝普通／surf＝角膜・皮膚は등급でほとんど変わらない
   実際の闇値の比（腎 1 : 肝 1.5 : 心 1.7 : 肺 1.9 : 角膜 .3）に、殺して取る物は命の分を上乗せ */
const OGCURVE={mana:{o:.4,r1:1,r2:2.8,r3:6.5,b:32,g:180},body:{o:.4,r1:1,r2:2.6,r3:5.6,b:26,g:137},surf:{o:.5,r1:1,r2:2,r3:3.5,b:12,g:50}};
/* 12/18 ユーザー「너무 많이 하면 가격 떨어지게 하고」：売るたび同じ臓器 +1・全体 +1。毎日 ×decay で戻る。値＝1/(1+per×同じ+all×全体)、下限 min */
const OGMKT={per:.3,all:.06,decay:.88,min:.2,bm:.7,O:1.1};
/* 依頼主ごとの欲しい臓器（重み） */
const OGWANT={civ:[['kid',50],['eye',20],['livp',15],['skn',10],['ute',5]],low:[['livp',30],['kid',25],['lng',20],['eye',15],['bm',10]],high:[['hrt',35],['lng2',20],['liv',20],['pan',15],['int',10]]};
/* 傷の出どころ（1 回 or 1 日の量）。nm は原因の表示 */
const OGX={
 meal_slop:{nm:'잔반',d:{int:-.3,stm:-.3}},
 meal_dung:{nm:'오물 급식',d:{int:-1.2,stm:-.8,liv:-.5}},
 starve:{nm:'굶김',d:{hrt:-.4,bm:-.6,liv:-.3,int:-.3}},
 over:{nm:'과식 · 지방간',d:{liv:-.35,pan:-.1}},
 p_pen:{nm:'가축 우리 습기 · 암모니아',d:{lng:-.25,int:-.2,skn:-.1}},
 p_jail:{nm:'감옥 습기',d:{lng:-.1,skn:-.1}},
 w_cook:{nm:'주방 연기',d:{lng:-1,eye:-.3}},
 w_smith:{nm:'제철소 분진 · 화상',d:{lng:-1.4,skn:-.5,eye:-.4}},
 w_lich:{nm:'정제소 용제',d:{lng:-.8,liv:-.8,kid:-.8}},
 w_troll:{nm:'마물 둥지 교배',d:{vag:-3,ute:-2,ana:-1.5,bm:-.6,kid:-.3}},
 w_queen:{nm:'산란상',d:{ute:-2.5,vag:-2,bm:-.8,int:-.4}},
 w_herd:{nm:'가축 우리 분뇨',d:{int:-.5,liv:-.3,lng:-.3}},
 w_butcher:{nm:'도축장 감염',d:{skn:-.3,liv:-.2}},
 w_fort:{nm:'진지 공사',d:{skn:-.4}},
 w_supply:{nm:'병참',d:{skn:-.2}},
 l_banquet:{nm:'연회 술 · 담배',d:{liv:-6,pan:-3,lng:-3,vag:-4,ana:-3,thr:-2}},
 l_assoc:{nm:'접대 술',d:{liv:-4,vag:-3,thr:-2}},
 l_tbook:{nm:'교보재 실습',d:{vag:-2,ana:-2,skn:-1}},
 c_choke:{nm:'교살 연습',d:{thr:-6,brn:-3,hrt:-1}},
 c_pain:{nm:'매질',d:{skn:-6,kid:-2.5}},
 c_breedA:{nm:'교배 — 짐승',d:{vag:-6,ute:-4,ana:-1,bm:-1}},
 c_breedB:{nm:'교배 — 병사',d:{vag:-4,ute:-3,bm:-1}},
 c_breedC:{nm:'교배 — 이형',d:{vag:-8,ute:-6,ana:-3,bm:-1.5}},
 c_fear:{nm:'공포',d:{hrt:-1}},
 c_erase:{nm:'인격 지우기',d:{brn:-4}},
 c_depend:{nm:'의존 약',d:{liv:-3,kid:-1}},
 c_drill:{nm:'체벌',d:{skn:-2}},
 c_serve:{nm:'봉사',d:{thr:-1}},
 u_mouth:{nm:'시식 — 입',d:{thr:-2.5}},
 u_breast:{nm:'시식 — 가슴',d:{skn:-1}},
 u_vag:{nm:'시식 — 질',d:{vag:-4}},
 u_anal:{nm:'시식 — 항문',d:{ana:-5}},
 u_virgin:{nm:'처녀 상실',d:{vag:-4}},
 b_water:{nm:'물 먹이기',d:{stm:-1}},
 b_waterg:{nm:'장에 물',d:{ana:-2,int:-1}},
 b_max:{nm:'한계까지 물',d:{int:-8,ana:-5,stm:-3}},
 b_enema:{nm:'관장',d:{ana:-1.5}},
 moon:{nm:'보름밤',d:{vag:-15,ana:-14,thr:-8,skn:-10,kid:-4,brn:-2,hrt:-2}},
 drug:{nm:'조교 약',d:{liv:-5,kid:-2}},
 /* 12/18 9-1 戦いの傷：敵将の技（作位 0〜4）と共通の一撃 */
 tb_0:{nm:'매혹',d:{brn:-6,hrt:-4}},
 tb_1:{nm:'조이기 — 압박 질식 · 압궤',d:{lng:-14,kid:-10,liv:-6}},
 tb_2:{nm:'석화 — 피부 괴사 · 각막 혼탁',d:{skn:-16,eye:-12}},
 tb_3:{nm:'흡혈 — 대량 실혈',d:{bm:-18,skn:-6}},
 tb_4:{nm:'불숨 — 화상 · 기도 화상',d:{skn:-20,lng:-12,eye:-6}},
 sick_gut:{nm:'장염 — 감염성 설사 · 탈수',d:{int:-3,stm:-2,kid:-1.5}},
 sick_lng:{nm:'폐렴',d:{lng:-4,hrt:-1}},
 w_milk:{nm:'착유기 — 유두 균열 · 유선염',d:{brs:-1.2,bm:-.3}},w_juice:{nm:'채취기 — 점막 짓무름',d:{vag:-1,ute:-.3}},d_milk:{nm:'착유약 — 간 · 신장 부담',d:{liv:-.5,kid:-.3,hrt:-.2}},sick_mast:{nm:'유선염',d:{brs:-3,bm:-.3}},weak:{nm:'쇠약 — 온몸',d:{hrt:-.4,liv:-.4,kid:-.4,lng:-.3,pan:-.3,int:-.3,stm:-.3,bm:-.4,skn:-.3}},
 t_cut:{nm:'베기 — 흉부 자상 · 기흉',d:{skn:-10,lng:-10}},
 t_blunt:{nm:'타격 — 좌상 · 뇌진탕',d:{kid:-10,liv:-8,brn:-5}}
};
/* 12/18 9-3 보관고：保存の限界（ゲーム内の時間） */
const OGKEEP={hrt:6,lng:8,ute:8,liv:12,pan:12,int:12,kid:36,eye:336,skn:1440,bm:1440};
/* 9-5 検査なしで見える所 */
const OGVIS=['skn','eye','thr','vag','ana','brs'];
/* 出自：種類 id → [臓器, 下限, 上限]。kid1＝腎を片方もう売った確率。brd＝번식 개체の確率 */
const OGBG={
 cleaner:{r:[['int',70,90],['liv',70,90]],why:'오물 청소 — 분구 감염'},
 sweeper:{r:[['int',70,90],['liv',70,90]],why:'오물 처리 — 분구 감염'},
 washer:{r:[['int',75,90],['liv',72,90]],why:'장비 세척 — 분구 감염'},
 digger:{r:[['lng',50,75],['eye',75,92]],why:'마석 채굴 — 진폐'},
 lamp:{r:[['lng',65,85],['eye',70,90]],why:'횃불 연기'},
 cook:{r:[['lng',65,85],['eye',70,90],['skn',75,90]],why:'취사 연기 · 화상'},
 subject:{r:[['liv',55,80],['kid',60,85]],why:'치험약'},
 debtor:{r:[['liv',65,85]],kid1:.4,why:'빚 — 신장을 팔았다'},
 gambler:{r:[['liv',60,85]],kid1:.4,why:'빚 · 술 — 신장을 팔았다'},
 carver:{r:[['liv',75,90],['skn',72,90]],why:'해체 — 감염 · 베임'},
 sorter:{r:[['liv',75,90],['skn',75,90]],why:'시체 분류 — 감염'},
 tamer:{r:[['int',75,90],['skn',65,85]],why:'마물 먹이 — 교상 · 인수공통감염'},
 tank_f:{r:[['skn',55,80],['kid',70,90],['brn',80,95]],why:'몸빵 — 구타 · 뇌진탕'},
 trapper:{r:[['skn',55,80],['eye',70,95]],why:'함정 — 열상'},
 bait:{r:[['skn',60,85]],why:'미끼 — 교상'},
 medic:{r:[['liv',75,90]],why:'바늘 찔림 — B · C형 간염'},
 nurse:{r:[['liv',78,92]],why:'바늘 찔림'},
 doctor:{r:[['liv',78,92]],why:'바늘 찔림'},
 toy_s:{r:[['vag',30,60],['ana',35,65],['thr',55,80]],why:'휴게실 비품'},
 toy_s2:{r:[['vag',35,65],['ana',40,70],['thr',60,85]],why:'레이드 동행'},
 runaway_h:{r:[['skn',70,90]],why:'무등록 헌터'},
 indie:{r:[['skn',72,92]],why:'무소속 헌터'}
};
/* 번식 개체：繁殖場あがり（上限ごと下がっている） */
const OGBRD={r:[['vag',15,45],['ute',25,55],['ana',45,75],['bm',55,75],['kid',70,90],['hrt',80,95],['skn',65,85]],why:'번식장 출신 — 반복 임신 · 출산'};
const OGBRDP={o:.25,r1:.15,r2:.12,r3:.1};
/* 血液型（韓国の分布） */
const ABO=[['A',34],['O',28],['B',27],['AB',11]];
const OG={ORGANS,HARV,OGWANT,OGX,OGBG,OGBRD,OGBRDP,ABO,OGKEEP,OGVIS,OGCURVE,OGMKT};
root.OG=OG;if(typeof module!=='undefined')module.exports=OG;
})(typeof window!=='undefined'?window:globalThis);
