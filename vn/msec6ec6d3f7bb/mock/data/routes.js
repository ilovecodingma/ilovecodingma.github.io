/* 行き先の台帳（12/17）。
   ジャンルが増えたら routes か uses に1行足すだけで、牢の個人記録の札・部屋・送った時の場面に出る。
   codes＝場面コード。genres.json にまだ無いコードも、ここに書けば tools/build_assets.py が拾ってくる（データ上は 'x' という入れ物に入る）。
   数（値段・日数・耐久）は core.js の CFG.exits[ex] にあり、ここは「どこへ・何という方式で・どの絵で」だけを持つ。
   src＝根拠（README の行／日付）。確＝ユーザー確定、案＝作家の割り振り（未確認）。
   tools/check_routes.js が「どこにも登録されていないジャンル」を出す。 */
(function(root){
const ROUTES={
 /* 牢の個人記録のタブ */
 groups:[{k:'meat',nm:'고기 · 가공'},{k:'lend',nm:'대여 · 노동'},{k:'sell',nm:'팔기 · 상납'},{k:'raise',nm:'키우기'}],
 /* 場所。hk＝施設長（core HEADS の鍵）。札の絵が無い時はその顔を出す */
 places:{
  butcher:{nm:'도축장',hk:'butcher'},cook:{nm:'주방',hk:'cook'},lich:{nm:'정제소',hk:'lich'},smith:{nm:'제철소',hk:'smith'},army:{nm:'병영'},
  farm:{nm:'농장',who:'벌레 여왕',hk:'queen'},lake:{nm:'지하 호수',who:'트롤 대장',hk:'troll'},work:{nm:'일터'},
  assoc:{nm:'협회'},bm:{nm:'암시장'},castle:{nm:'마왕성'},dorm:{nm:'숙소'}},
 /* 1匹ずつ送る行き先。ex＝core の出口（同じ ex の行は同じ決まりで動き、方式＝場所と場面だけが違う）。
    codes＝場面コードの頭（先に探す）、genres＝ジャンル。no＝送れない等級 */
 routes:[
  {id:'meat',grp:'meat',place:'butcher',nm:'도축장',ex:'meat',genres:['butcher','prep','slaughter'],src:'確 L584⑦'},
  {id:'cook',grp:'meat',place:'cook',nm:'주방',ex:'cook',genres:['goblin_cook','cook_misc','roast','skewer','spit_series','gk'],src:'確 L584②'},
  {id:'ext',grp:'meat',place:'lich',nm:'정제소',ex:'ext',genres:['liquor','juice'],src:'確 L584⑤・絵は仮（エキスの場面は未企画）'},
  {id:'smelt',grp:'meat',place:'smith',nm:'제철소',ex:'smelt',codes:['FX2_in','FX2_before'],genres:['smelting'],src:'確 L584④'},
  {id:'unit',grp:'meat',place:'army',nm:'병영',ex:'unit',genres:['monster_feed'],src:'確 L584③ 魔物の餌'},

  /* 貸し出し：確 L584⑥「苗床・農場（虫・産卵・害虫・肥料・水槽・便所＝貸し出し）＝蟲の女王」、確 L629「数日出て戻る・戻る時に代金・耐久−25」。
     方式ごとの差（日数・戻らない方式・産出）は未確定＝いまは全部同じ決まり */
  {id:'bug',grp:'lend',place:'farm',nm:'벌레 · 산란',ex:'rent',m:1,genres:['bug_service','bugs'],src:'確 L584⑥'},
  {id:'egg',grp:'lend',place:'farm',nm:'달걀',ex:'rent',m:1,genres:['egg'],src:'確 L584⑥'},
  {id:'pest',grp:'lend',place:'farm',nm:'농장 해충 처리',ex:'rent',m:1,genres:['farm_pest'],src:'確 L584⑥'},
  {id:'fert',grp:'lend',place:'farm',nm:'생체비료',ex:'rent',m:1,genres:['fertilizer'],src:'確 L584⑥'},
  {id:'tank',grp:'lend',place:'farm',nm:'물통',ex:'rent',m:1,genres:['water_tank'],src:'確 L584⑥'},
  {id:'latr',grp:'lend',place:'farm',nm:'변소',ex:'rent',m:1,genres:['latrine'],src:'確 L584⑥'},
  {id:'plant',grp:'lend',place:'farm',nm:'식물 대여',ex:'rent',m:1,genres:['plant_rent'],need:1,src:'案・絵がまだ無い'},
  {id:'fish',grp:'lend',place:'lake',nm:'낚시',ex:'rent',m:1,genres:['fishing'],src:'案（L584③ 魔物の巣・地底湖。貸し出しかどうか未確認）'},
  /* 協会への貸し出し＝方式 6 つ（12/22 ユーザー「저 대여 종류도 많이 만들자 그 보면 강아지 신부 사진도 있을건데 그것도 하고」「협회대여도 많이해서 기획해봐」）。
     use＝core TEACHUSE の鍵（数はそこ）。絵は 出来ている物だけ：교재・변기＝開発の正本ジャンル／전시・애완・신부・목장＝LD の系列（確 12/14：生体展示・VVIP の屋敷・反려동물 신부・번식 농장。対象は 범용 일반・소모품）。
     codes は 場面の順。신부 の LD38_* は 물려 죽는 場面（戻らなかった時だけ見せる） */
  {id:'teach',grp:'lend',place:'assoc',nm:'교재',ex:'teach',use:'class',genres:['textbook'],src:'確 L974 関係0・12/22 ユーザー「VVIP 아들성교육 수업」'},
  {id:'toilet',grp:'lend',place:'assoc',nm:'변기',ex:'teach',use:'toilet',genres:['assoc_toilet'],src:'確 L974・12/22 ユーザー「변기로도 가고」'},
  {id:'ldshow',grp:'lend',place:'assoc',nm:'전시',ex:'teach',use:'show',codes:['LD1b_showroom_v2','LD34_row','LD34_check','LD34_case','LD34_buyer','LD34_sold'],genres:[],src:'確 12/14 生体展示（ショールームのガラスケース→SOLD）・貸し出しの方式にしたのは 案 12/22'},
  {id:'ldpet',grp:'lend',place:'assoc',nm:'애완',ex:'teach',use:'pet',codes:['LD3_house_slave','LD13_kennel_tied','LD13_kennel_treat','LD13_kennel_scraps','LD13_kennel_poop','LD13_kennel_favorite'],genres:[],src:'確 12/14 屋敷の普段＝犬小屋（LD13）・案 12/22'},
  {id:'ldbride',grp:'lend',place:'assoc',nm:'신부',ex:'teach',use:'bride',codes:['LD12_walk','LD8_bride_altar_v2','LD8_bride_pose_v2','LD12_bowl','LD12_shock','LD14_bride_mount_rottweiler','LD8_bride_night_v2','LD38_post','LD38_cross','LD38_floor','LD38_drag'],genres:[],src:'確 12/14 反려동물 신부（LD8/12/14/38）・12/22 ユーザー「강아지 신부 사진도 있을건데 그것도 하고」'},
  {id:'ldfarm',grp:'lend',place:'assoc',nm:'목장',ex:'teach',use:'farm',codes:['LD9_farm_bull_v2','LD9_farm_pig_v2','LD9_farm_horse_v2','LD9_farm_stud_v2','LD4_breeding'],genres:[],src:'確 12/14 VVIP 번식 농장（LD9）・案 12/22'},
  {id:'disp',grp:'lend',place:'work',nm:'노동',ex:'disp',genres:[],src:'案 企画_労働'},

  /* 闇市：売る時に「そのまま梱包／オナホに加工して」を選ぶ（確 12/10・12/17）。梱包＝SK_trunk0a〜2、加工＝SK_trunkX0〜X2 */
  {id:'bm',grp:'sell',place:'bm',nm:'암시장',ex:'bm',codes:['SK_trunk2_zip','SK_trunk1_stuff','SL2_market','SK_trunk0a_hole','SK_trunk0b_mouth','SK_trunk0c_eye','SK_trunk0e_hose','SK_trunkX0_cut','SK_trunkX1_stuff','SK_trunkX2_zip'],genres:['trunk_sale','onahole'],src:'確 12/10・12/17'},
  {id:'auction',grp:'sell',place:'assoc',nm:'경매',ex:'auction',genres:['auction'],src:'確 L974 関係30・絵は競売のものだけ（12/17）'},
  /* 臓器：依頼が来ている時だけ（確 12/10・12/17）。涙ぐむ→証拠写真→え？→絶叫→死亡 */
  {id:'organ',grp:'sell',place:'assoc',nm:'장기 의뢰',ex:'organ',codes:['SK_org1_teary','SK_org2_photo','SK_org3_what','SK_org4_scream','SK_org5_dead'],genres:['organ'],src:'確 L974 関係20・依頼制 12/17'},
  {id:'verdict',grp:'sell',place:'assoc',nm:'판결 전시회',ex:'verdict',codes:['SL2_dispMast','SL2_market'],genres:[],src:'確 L974 関係70'},
  /* 上納：確 12/17 廃棄ではない・生きたまま・きれいに飾った檻・汎用一般以上（消耗品は不可） */
  {id:'trib',grp:'sell',place:'castle',nm:'마왕성',ex:'trib',no:['o'],codes:['TR_cage'],genres:['gift'],src:'確 12/17'},
  /* 研究所：確 L793「自分の兵＝研究所で生産した兵」、L216 種付け交換（回収不可・魔物馬とヘルハウンド）、L974 関係40 */
  {id:'lab',grp:'sell',place:'assoc',nm:'연구소',ex:'lab',genres:['breeding'],src:'確 L793・L216'},

  {id:'dorm',grp:'raise',place:'dorm',nm:'숙소',ex:'dorm',genres:[],src:'確'}],

 /* 行き先ではない使い道（場面を出す場所）。点検のために全部ここに書く */
 uses:[
  {id:'btl',nm:'별동대전 · 전투 자세 4단계 (장비 → 파손 → 찢김 → 쓰러짐)',genres:[],codes:['BT0_gear','BT1_broken','BT2_torn','BT3_down','UL1_skill','UL2_torn','UA1_skill','UA2_skill','UA1_torn','UA2_torn'],src:'確 12/17 ユーザー「体力が減ると装備が壊れ服が破れる」'},
  {id:'sqcap',nm:'부대전 · 포로가 된 장수 (부대 안)',genres:[],codes:['GR1_hum','GR2_hum','GR3_hum','GR1_gob','GR2_gob','GR3_gob','GR1_orc','GR2_orc','GR3_orc','GR1_trl','GR2_trl','GR3_trl'],src:'確 12/17 ユーザー「負けたヒロインは部隊の中で輪姦される場面」'},
  {id:'btitem',nm:'전투 중 소모품 (미끼)',genres:[],codes:['UI_bait','UI_shield2','RS1_rescued2'],src:'案 12/17'},
  {id:'labor',nm:'강제 노역 (일터 9곳)',genres:[],codes:['LB_kitchen','LB_nest','LB_smelter','LB_seedbed','LB_butchery','LB_pen','LB_camp','LB_supply','LB_delivery'],src:'確 12/17 ユーザー「労役を入れて」'},
  {id:'in',nm:'입고 · 신체검사',genres:['intake','capture'],codes:['KD']},
  {id:'jail',nm:'감옥에 있는 모습 (밥 먹이기)',genres:['feeding'],codes:['ML1','ML1_face','ML2','ML3'],src:'確 12/17'},
  {id:'body',nm:'물 · 관장',genres:['water_feed','enema']},
  {id:'moon',nm:'보름밤 (25단계 전부)',genres:['fullmoon'],codes:['WM1_vag_pov','WM1b_vag_blood','WM1c_breast_crush','WM2_anal_pov','WM2b_anal_prolapse','WM2c_anal_prolapse','WM2d_prolapse_fuck','WM3_throat','WM3b_throat_choke','WM3x_dt_close','WM6_bite','WM7_goblin_drag','WM8_ds','WM8_m','WM8_m2','WM8_p','WM8b_hang_dry','WM9_back_choke','WM11_punch','WM11b_claw','WM12_slam','WM13_creampie'],src:'訂正 12/17 開発経由ユーザー「なぜ3カットなのか」＝genres.json fullmoon の25段階ぜんぶ'},
  {id:'gift',nm:'선물',genres:['gift']},
  /* 12/23 夜 생산（企画_生産.md）：술 창고＝주방 の中・채취＝감옥。ext の行にある liquor／juice は 정제소 の仮の絵のまま（エキスの場面が出たら外す） */
  {id:'brew',nm:'술 창고 · 담그기 6단계 (인삼 → 입 → 붓기 → 깔때기 → 봉인 → 독)',genres:['liquor'],src:'確 12/23 ユーザー「술담그는 곳이 없네」・段の順は 12/14 の正本'},
  {id:'juice',nm:'채취 · 감옥의 채취기',genres:['juice'],codes:['JC3_front','JC3_machine'],src:'確 12/23 ユーザー「감옥에 있는 애들은 애액 채취하는것 등도 다 구현해」・絵は 試案（開発 12/23「使ってよい・差し替え予定なし」）'},
  {id:'revive',nm:'소생 (거대 뱀 — 제물을 삼키고 엑기스를 토한다)',genres:['revive'],src:'確 네임드 소생＝거대 뱀・4 段階。絵は開発がまだ出していない（12/22 時点 0 匹）'},
  /* 12/18：gk＝ゴブリンの調理（주방へ）・tx＝剥製・pet／pet_after＝愛玩の売却とその後＝出荷の絵。調教の絵ではない（企画_行為の台帳 §7）。調教の専用の絵は data/acts.js の want */
  {id:'train',nm:'조교',genres:['torture','bug_service','bugs','egg','breeding']},
  {id:'shipout',nm:'출하 · 박제 · 애완',genres:['tx','pet','pet_after'],codes:['TX2_taxidermy','TX4b_taxidermy_vvip','TX5_taxidermy_vip'],src:'案 12/18・12/22 박제＝장기 의뢰 の後の体を 던전 で作って売る（ユーザー）。絵は 범용＝TX2・TX4b_vvip／소모품＝TX5_vip（確 12/14）'},
  {id:'dorm',nm:'숙소',genres:['romance','profile']},
  {id:'end',nm:'폐기 · 처형',genres:['disposal','execution','misc']},
  {id:'show',nm:'교살 쇼 · 납품 주문(VVIP · 명기) · 대회 · 판결 전시회',genres:['strangle'],src:'確 L974 関係80。競売の札からは外した（12/17：競売は競売の絵だけ）'},
  {id:'bmlist',nm:'암시장 매물 (두건 · 우리 바닥 · 가격표)',genres:[],codes:['BM2_cageM'],src:'確 12/17 開発経由'},
  {id:'lab',nm:'연구소 (분만대 고정 · 출산 · 모체가 버티지 못함)',genres:['breeding'],codes:['SEQ_HH_07_todeliv','SEQ_ZS_07_todeliv','SEQ_HH_08_birth1','SEQ_ZS_08_birth1','SEQ_HH_b7_faint','SEQ_ZS_b7_faint'],src:'12/17 開発：HH＝ヘルハウンド・ZS＝魔物の馬。場所は交配場の背景（研究所専用の絵は無い）'}],

 /* 囲いからまとめて出す行き先（数で動く）。img＝_bg の絵、fb＝その絵がまだ無い時の代わり。決まりは core.bulkMass／herdTrain／preqFill */
 mass:[
  {id:'army',sec:'out',nm:'병영',img:'GBR_mass',src:'確 L632'},
  {id:'fert',sec:'out',nm:'비료밭',img:'MASS_bury',src:'確 12/17'},
  {id:'banq',sec:'out',nm:'협회 연회',npc:'N02_assoc_chairman',codes:['ED_banquet'],src:'確 12/17・L935'},
  {id:'slave',sec:'out',nm:'노예 묶음',npc:'N04_broker',src:'確 L453'},
  {id:'trib',sec:'out',nm:'마왕성',npc:'N01a_demon_lord',no:['o'],codes:['TR_cage'],src:'確 12/17'},
  {id:'herd',sec:'do',nm:'조교',img:'MASS_pen',src:'確 12/17'},
  {id:'grind',sec:'do',nm:'분쇄기',img:'MASS_grind',fb:'ev:t6grind_1_calf',only:['o'],codes:['GR_1_calf','GR_2_faint','GR_3_dead'],src:'確 12/17・L433'},
  {id:'kill',sec:'do',nm:'집단 도축',img:'MASS_gas',src:'確 L632'},
  {id:'pen',sec:'view',nm:'가축 우리',img:'MASS_pen',src:'確 12/17'},
  {id:'bundle',sec:'view',nm:'소모품 묶음 (암시장)',img:'MASS_bundle',fb:'MASS_pen',src:'確 12/17'}]
};
root.ROUTES=ROUTES;if(typeof module!=='undefined'&&module.exports)module.exports=ROUTES;
})(typeof window!=='undefined'?window:globalThis);
