/* 行為の台帳（12/18 企画_行為の台帳_調教・特性.md §2）
   行為を 1 つ足す＝ここに 1 行。調教室の札・仕上げの「次の一手」・ヒロインの記録・特性と出荷の条件（回数）・素材の注文（tools/check_acts.js）に自動で出る。
   cond の 1 行：nm・sub＝札／scene＝地の文／ch＝選び方（d＝[服従,羞恥,恐怖,憎しみ,好感,知能]・pt＝部位・n＝回数の鍵・breed＝種族・dur＝耐久）／need＝今は効かない理由（ロックではない）
     lay＝層（base 心の土台・skill 仕込み）／fin＝効く仕上げ／cg＝今ある絵（代用）／want＝専用の絵の注文（サクラ先行→全員）／src＝根拠
   finish（仕上げ＝何にするか）：req＝[値の鍵,目標]（core の FINV が読む）。reqBy＝等級の束ごとの条件（named＝b・g／gen＝r1〜r3／o）。ship＝開く出荷。tr＝付く特性
   数の式は core（condCalc など）、ここは「何を・どこで・何を変え・どの絵で・何に効くか」。 */
(function(root){
const ACTS={
 cond:{
 serve:{lay:'skill',fin:['courtesan'],want:[{c:'TRN_serve',ja:'宴の間で魔族の客に跪いて仕える。後ろ手'}],src:'確 12/16 奉仕',nm:'봉사',sub:'입 · 손 · 몸으로 모시는 법',cg:['gift','intake'],scene:['숙소 바닥에 무릎을 꿇린다. 손은 뒤로 묶여 있다.','"모시는 건 순서가 있다. 처음부터 외워."'],
  ch:[{t:'내가 직접 하나씩 가르친다',tone:'담담하게',d:[4,-5,0,0,2,0],pt:{mouth:3}},{t:'접대 순서를 통째로 외울 때까지 되풀이시킨다',tone:'엄하게',d:[5,-8,2,0,0,1],pt:{mouth:2,breast:2}},{t:'연회장에 내놓고 돌아가며 모시게 한다',tone:'가혹하게',d:[6,-14,5,0,-4,0],pt:{mouth:2,breast:2,vag:2,anal:2}}]},
 breedA:{lay:'skill',fin:['beast', 'courtesan', 'broodmare'],want:[{c:'TRN_breedA',ja:'囲いの低い台に伏せて縛られ、ヘルハウンドがのしかかる'}],src:'確 12/16 交配訓練（獣）',nm:'교배 훈련 — 짐승',sub:'개 마물 · 늑대 · 말 마물. 짐승은 무심하다. 올라타도 버티는 법을 익힌다',cg:['pet','breeding','monster_feed'],scene:['우리 한가운데 낮은 틀에 엎드려 묶는다.','짐승은 냄새만 맡고 할 일을 한다. 이쪽 얼굴은 보지도 않는다.'],
  ch:[{t:'헬하운드',tone:'개',d:[3,-10,4,0,-2,0],breed:'dog',pt:{vag:3,anal:2}},{t:'늑대',tone:'늑대',d:[3,-10,6,0,-2,0],breed:'wlf',pt:{vag:3,anal:3}},{t:'마물 말',tone:'말',d:[4,-12,8,0,-3,0],breed:'hrs',pt:{vag:5,anal:3},dur:8}]},
 breedB:{lay:'skill',fin:['beast', 'broodmare'],want:[{c:'TRN_breedB',ja:'兵営裏の倉庫の台。オーク・ゴブリンが列を作る'}],src:'確 12/16 交配訓練（兵）',nm:'교배 훈련 — 병사',sub:'고블린 · 오크 · 트롤. 병사들은 차례만 기다린다',cg:['breeding','monster_feed','feeding'],scene:['병영 뒤 창고에 틀을 놓는다. 줄이 선다.','병사들은 먹이통 순서를 기다리듯 서 있다.'],
  ch:[{t:'고블린 여럿',tone:'고블린',d:[3,-10,3,0,-2,0],breed:'gob',pt:{mouth:3,vag:3}},{t:'오크',tone:'오크',d:[4,-12,6,0,-3,0],breed:'orc',pt:{vag:4,anal:3},dur:5},{t:'트롤',tone:'트롤',d:[5,-14,10,0,-4,0],breed:'trl',pt:{vag:6,anal:4},dur:12}]},
 breedC:{lay:'skill',fin:['beast', 'broodmare'],want:[{c:'TRN_breedC',ja:'農場脇の湿った穴。蟲・ナーガが這い寄る'}],src:'確 12/16 交配訓練（異形）',nm:'교배 훈련 — 이형',sub:'벌레 · 뱀 · 소머리. 사람 모양이 아닌 것들',cg:['bug_service','bugs','egg','breeding'],scene:['농장 옆 구덩이로 내려보낸다. 벽이 젖어 있다.','무엇이 오는지는 어두워서 소리로만 안다.'],
  ch:[{t:'벌레 떼',tone:'벌레',d:[3,-12,8,0,-3,0],breed:'bug',pt:{vag:3,anal:3,breast:2}},{t:'나가',tone:'뱀',d:[4,-12,8,0,-3,0],breed:'nga',pt:{vag:4,anal:4,mouth:2},dur:5},{t:'미노타우로스',tone:'소머리',d:[5,-15,12,0,-5,0],breed:'min',pt:{vag:7,anal:5},dur:15}]},
 mast:{lay:'skill',fin:['courtesan', 'choke'],want:[{c:'TRN_mast',ja:'サロンの赤いソファで客に見せる自慰'}],src:'確 12/16 自慰を教える',nm:'자위 가르치기',sub:'보는 사람이 있다는 것을 잊지 않게. 예쁘게 하는 법',cg:['gift','intake','auction'],scene:['거울 앞에 앉힌다. 등 뒤에서 손목을 잡아 자리를 잡아 준다.','"얼굴은 들고. 소리는 삼키지 마."'],
  ch:[{t:'단둘이, 될 때까지 지켜봐 준다',tone:'사람 대우',d:[3,-6,0,0,3,0],pt:{vag:2,breast:2},n:'mast'},{t:'손님 눈높이에 맞춰 각도와 표정을 고친다',tone:'엄하게',d:[4,-10,1,0,0,1],pt:{vag:3,breast:2},n:'mast'},{t:'살롱의 붉은 소파에 올려 여럿 앞에서 시킨다',tone:'가혹하게',d:[5,-18,3,0,-3,0],pt:{vag:3,breast:3,anal:2},n:'mast',n2:1}]},
 choke:{lay:'skill',fin:['choke'],want:[{c:'TRN_choke',ja:'サロンで客の前、絹の縄で絞められる練習。手足の指まで美しく'}],src:'確 12/16 絞殺の練習',nm:'교살 연습',sub:'아름답게 목 졸려 죽는 법. 표정 · 손끝 · 발끝까지',cg:['strangle','execution','auction'],scene:['비단 끈을 목에 건다. 거울이 정면에 있다.','"버둥거리지 마. 끝까지 보이는 건 얼굴이다."'],
  ch:[{t:'숨이 막히기 전에 풀어 준다',tone:'담담하게',d:[3,-3,6,0,0,0],n:'choke'},{t:'눈이 풀릴 때까지 조였다가 깨운다',tone:'엄하게',d:[5,-5,12,0,-2,0],n:'choke',dur:5},{t:'손님들 앞에서 정신을 잃을 때까지',tone:'가혹하게',d:[6,-10,18,0,-5,-1],n:'choke',n2:1,dur:10}]},
 groom:{lay:'skill',fin:['stuffed'],want:[{c:'TRN_groom',ja:'ガラスケースの先客の前で肌に油を塗られる'}],src:'確 12/16 剥製用の手入れ',nm:'박제용 가꾸기',sub:'살결 · 머릿결 · 손톱. 흠 하나 없이 남기기 위해 가꾼다',cg:['gift','intake','auction'],scene:['향유를 푼 물에 담근다. 머리카락을 한 올씩 빗어 내린다.','"상처 내지 마. 네 몸은 오래 남을 거다."'],
  ch:[{t:'내 손으로 씻기고 기름을 발라 준다',tone:'사람 대우',d:[3,-3,0,0,4,0],n:'groom'},{t:'하루 종일 움직이지 못하게 하고 살결을 가꾼다',tone:'엄하게',d:[4,-5,2,0,0,0],n:'groom'},{t:'유리장 속 먼저 간 아이를 보여 주며 가꾼다',tone:'가혹하게',d:[5,-6,12,0,-4,0],n:'groom',n2:1}]},
 pose:{lay:'skill',fin:['stuffed', 'pet'],want:[{c:'TRN_pose',ja:'背中に茶器を載せた家具の姿勢で固まる。廊下に客'}],src:'確 12/16 姿勢固め',nm:'자세 굳히기',flag:'posed',sub:'가구 · 전시용 자세를 몸에 새긴다',cg:['intake','auction'],scene:['받침대 위에 올린다. 무릎과 팔꿈치의 자리를 분필로 그어 둔다.','"움직이면 처음부터."'],
  ch:[{t:'한 시간마다 쉬게 한다',tone:'담담하게',d:[3,-4,0,0,1,0]},{t:'등에 찻잔을 올려 둔다. 쏟으면 다시',tone:'엄하게',d:[5,-8,3,0,-1,0]},{t:'손님이 드나드는 복도에 밤새 세워 둔다',tone:'가혹하게',d:[6,-16,6,0,-4,0],dur:4}]},
 leash:{lay:'skill',fin:['pet'],want:[{c:'TRN_leash',ja:'四つ足で首輪の散歩。牢の通路、ヘルハウンドと並んで'}],src:'確 12/16 首輪散歩',nm:'목줄 산책',sub:'네 발로 걷는다. 말은 못 한다',cg:['pet','feeding','intake'],scene:['목줄을 채우고 손발에 덧신을 씌운다. 일어설 수 없다.','복도를 한 바퀴. 밥그릇은 바닥에 있다.'],
  ch:[{t:'내 곁에서만 걷게 한다',tone:'담담하게',d:[4,-6,0,0,2,-1]},{t:'짖는 것으로만 대답하게 한다',tone:'엄하게',d:[6,-12,2,0,-1,-2]},{t:'우리의 개들과 같이 묶어 둔다',tone:'가혹하게',d:[7,-18,6,0,-4,-3],breed:'dog',pt:{anal:2}}]},
 deny:{lay:'skill',fin:['pet'],want:[{c:'TRN_deny',ja:'拘束台で寸止め。涙と汗、許しを乞う顔'}],src:'確 12/16 我慢訓練',nm:'참기 훈련',sub:'허락 없이는 끝내지 못한다',cg:['intake','gift'],scene:['침대 기둥에 손목을 묶는다.','"내가 됐다고 할 때까지다."'],
  ch:[{t:'끝에는 허락해 준다',tone:'사람 대우',d:[4,-6,0,0,4,0],pt:{vag:3,breast:2}},{t:'허락 없이 밤을 넘긴다',tone:'엄하게',d:[6,-8,2,0,0,0],pt:{vag:4,breast:3}},{t:'사흘을 넘긴다. 빌어도 듣지 않는다',tone:'가혹하게',d:[8,-12,5,0,-3,-1],pt:{vag:6,breast:4,anal:3}}]},
 pain:{lay:'skill',fin:['gladiator', 'choke'],want:[{c:'TRN_pain',ja:'吊られて鞭。歯を食いしばって声を出さない'}],src:'確 12/16 鞭に耐える',nm:'매질 견디기',sub:'소리를 내지 않는 법',cg:['intake','execution'],scene:['기둥에 세워 묶는다. 입에는 아무것도 물리지 않는다.','"소리 내면 한 대 더."'],
  ch:[{t:'열 대. 세게 치지 않는다',tone:'담담하게',d:[3,0,4,0,0,0],dur:3},{t:'스무 대. 제 입으로 세게 한다',tone:'엄하게',d:[5,-3,8,0,-2,0],dur:6},{t:'쓰러질 때까지',tone:'가혹하게',d:[7,-5,14,0,-6,0],dur:14}]},
 edu:{lay:'base',fin:['courtesan'],want:[{c:'TRN_edu',ja:'宿舎の小さな机。作法の本と細い鞭。正座で読み上げる'}],src:'確 §1-4b B 教養',nm:'교양',sub:'읽기 · 예법 · 손님 다루기',cg:['intake']/* 12/18 ユーザー「저건 교보재 씬」：textbook（교보재）は 교양 ではない → 협회 교보재 대여へ。교양 専用 CG は未（依頼候補） */,scene:['숙소 책상 앞에 앉힌다. 붓과 종이, 찻잔이 놓여 있다.','연회와 접대에 내놓으려면 말씨와 손끝부터 고쳐야 한다.'],
  ch:[{t:'틀려도 끝까지 기다려 준다',tone:'사람 대우',d:[2,0,-2,0,3,4]},{t:'틀릴 때마다 처음부터 다시 시킨다',tone:'엄하게',d:[4,0,2,0,0,3]},{t:'손님 앞에 세워 놓고 실전으로 가르친다',tone:'가혹하게',d:[3,-6,4,0,-2,2]}]},
 drill:{lay:'base',fin:['courtesan', 'pet', 'entry'],want:[{c:'TRN_drill',ja:'牢の床で跪かせ、餌皿の前で「待て」。看守長の足と鎖が見える'}],src:'確 §1-4b B 躾',nm:'훈육',sub:'명령과 상 · 벌. 모든 것의 바탕',cg:['feeding','intake'],scene:['"꿇어." 숙소 바닥에 급식 그릇을 내려놓는다.','명령을 들을 때까지, 그릇에는 손을 못 댄다.'],
  ch:[{t:'할 때까지 말없이 기다린다',tone:'사람 대우',base:.7,d:[0,0,-1,0,2,0]},{t:'못 하면 오늘 급식은 없다',tone:'엄하게',base:1,d:[0,0,3,0,-1,0]},{t:'들을 때까지 마물에게 맡긴다',tone:'가혹하게',base:1.3,d:[0,-3,9,0,-4,0]}]},
 fear:{lay:'base',fin:['choke', 'gladiator'],want:[{c:'TRN_fear',ja:'鉄格子越しに見せしめの処分を見せられ、泣き叫ぶ顔。処分される側は手前でぼかす'}],src:'確 §1-4b B 恐怖付け',nm:'공포 심기',sub:'본보기. 눈앞에서 다른 아이를 처분한다',cg:['intake'],need:(u,S)=>S.pen.length+S.jail.length?'':'본보기로 쓸 히로인이 가축 우리에 없습니다',victim:1,scene:['가축 우리에서 한 마리를 끌고 온다. 문을 닫지 않는다.','"잘 봐 둬. 말을 안 들으면 다음은 너다."'],
  ch:[{t:'눈을 가려 주고 소리만 듣게 한다',tone:'덜 가혹하게',base:1,d:[0,0,8,0,1,0]},{t:'끝까지 눈을 뜨고 보게 한다',tone:'엄하게',base:1.5,d:[0,0,15,0,-3,0]},{t:'뒤처리를 제 손으로 돕게 한다',tone:'가혹하게',base:1.8,d:[0,-4,20,0,-6,-1]}]},
 shame:{lay:'base',fin:['courtesan', 'beast', 'choke'],want:[{c:'TRN_shame',ja:'裸で牢の通路を歩かされる。魔物の看守たちが並んで見る'}],src:'確 §1-4b B 羞恥剥ぎ',nm:'수치 벗기기',sub:'사람들 앞에 세운다',cg:['intake'],scene:['목줄만 채워 시설 복도로 데리고 나간다.','고블린들이 일손을 멈추고 쳐다본다.'],
  ch:[{t:'내 뒤에 바짝 붙어 걷게 한다',tone:'사람 대우',d:[2,-8,0,0,3,0]},{t:'혼자 한 바퀴 돌고 오게 한다',tone:'엄하게',d:[3,-15,3,0,-2,0]},{t:'연회장 한가운데 거울 앞에 세워 둔다',tone:'가혹하게',d:[4,-24,6,0,-5,0]}]},
 depend:{lay:'base',fin:['pet', 'entry'],want:[{c:'TRN_depend',ja:'宿舎で看守長と同じ卓で食べる。首輪のまま、少し安心した顔'}],src:'確 §1-4b B 依存付け',nm:'의존 심기',sub:'사람으로 대한다. 주변은 여전히 물건 취급',cg:['gift','intake'],scene:['숙소 문을 닫는다. 오늘은 사슬을 풀어 준다.','밖에서는 여전히 수레 끄는 소리와 우는 소리가 난다.'],
  ch:[{t:'이름을 불러 주고 같이 밥을 먹는다',tone:'사람 대우',d:[5,0,-6,0,8,1]},{t:'상처에 약을 발라 준다. 말은 하지 않는다',tone:'담담하게',d:[4,0,-4,0,6,0]},{t:'감옥 쪽 창을 열어 두고 머리를 쓰다듬는다',tone:'대비를 보여 준다',d:[7,0,3,0,7,0]}]},
 truth:{lay:'base',fin:['entry', 'gladiator'],want:[{c:'TRN_truth',ja:'牢の古いテレビ。自分の追悼式のニュースと協会のロゴ。呆然'}],src:'確 §1-4b B 真実を見せる',nm:'진실 보여 주기',sub:'뉴스 · 자기 추도식 · 팔려 온 기록',cg:['intake'],scene:['숙소의 화면을 켠다. 협회 회장이 검은 옷을 입고 서 있다.','"…던전에서 순직한 우리 헌터들을 기리며." 명단에 이 아이의 이름이 있다.'],
  ch:[{t:'끄고 싶으면 끄라고 리모컨을 쥐여 준다',tone:'사람 대우',d:[8,0,0,14,3,0]},{t:'끝까지 보게 한다',tone:'엄하게',d:[10,0,2,20,1,0]},{t:'팔려 온 계약서에 찍힌 협회 도장까지 보여 준다',tone:'가혹하게',d:[12,0,4,28,0,0]}]},
 name:{lay:'base',fin:['pet', 'beast'],want:[{c:'TRN_name',ja:'目の前で折られる自分のハンター証。首に番号札'}],src:'確 §1-4b B 名を奪う',nm:'이름 빼앗기',sub:'번호로 부른다 · 헌터증을 눈앞에서 꺾는다',cg:['intake'],need:u=>u.noname?'이미 이름을 빼앗았습니다':'',scene:['헌터증을 책상 위에 올려놓는다.','"오늘부터 너는 이름이 없다. 재고 번호로 부른다."'],flag:'noname',
  ch:[{t:'헌터증은 내가 맡아 두겠다고 한다',tone:'덜 가혹하게',base:.8,d:[0,-3,2,0,-1,0]},{t:'눈앞에서 꺾는다',tone:'엄하게',base:1.25,d:[0,-5,4,0,-4,0]},{t:'제 손으로 꺾게 한다',tone:'가혹하게',base:1.5,d:[0,-5,6,4,-6,0]}]},
 erase:{lay:'base',fin:['empty'],want:[{c:'TRN_erase',ja:'暗室。点滴と薬瓶。目を開けたまま何も見ていない'}],src:'確 §1-4b B 人格消し',nm:'인격 지우기',sub:'재우지 않는다 · 약 · 암실. 되돌릴 수 없다',cg:['intake'],cost:300,danger:1,scene:['암실 문을 연다. 약병 하나를 꺼낸다.','이 방에서 나올 때는 명령에만 반응하는 물건이 되어 있다. 되돌릴 수 없다.'],
  ch:[{t:'그만둔다',tone:'돌아간다',cancel:1,d:[0,0,0,0,0,0]},{t:'약을 먹이고 문을 잠근다',tone:'되돌릴 수 없다',erase:1,d:[0,0,0,0,0,0]}]},
 loyal:{lay:'base',fin:['entry'],want:[{c:'TRN_loyal',ja:'ゲートへの階段の前で首輪を外される。振り返って残る'}],src:'確 §1-4b B 忠誠の仕上げ',nm:'충성 마무리',sub:'목줄을 풀고, 달아날지 남을지 고르게 한다',cg:['gift','intake'],need:u=>u.loyal?'이미 완료했습니다':u.obe<80||u.aff<60?'복종 80 · 호감 60부터':'',scene:['게이트로 이어지는 계단 앞에서 목줄을 푼다.','"가도 된다. 쫓지 않는다."'],
  ch:[{t:'등을 돌리고 기다린다',tone:'사람 대우',loyal:1,d:[0,0,-10,0,10,0]},{t:'지켜본다',tone:'담담하게',loyal:1,d:[0,0,0,0,5,0]}]}},
 finish:{
  courtesan:{nm:'예기',ship:'courtesan',tr:'예기',acts:['edu','serve','mast','shame'],req:[['int',70],['obe',50],['pavg',80]],reqBy:{gen:[['obe',50],['breed:dog',3]],o:[['breed:dog',1]]},fx:'VVIP 출하 · 협회 접대 ×1.5 · 사고 없음',src:'確 12/16 SHIP courtesan'},
  pet:{nm:'애완',ship:'pet',tr:'애완',acts:['depend','leash','deny','pose'],req:[['aff',40],['obe',50],['conq',60]],fx:'마족 귀족에게 애완용 출하',src:'既 SHIP pet'},
  beast:{nm:'이종 교배 쇼',ship:'beast',tr:'신부',acts:['breedA','breedB','breedC','shame'],req:[['breedmax',3],['obe',40]],fx:'연회 · 흥행주에게 쇼용 출하',src:'確 12/16 SHIP beast'},
  choke:{nm:'교살 인형',ship:'choke',tr:'교살 인형',acts:['choke','mast','pain'],req:[['n:choke',3],['obe',50]],fx:'교살 쇼 — 협회가 비싸게 산다 · 돌아오지 않는다',src:'確 12/16 SHIP choke'},
  stuffed:{nm:'박제',ship:'stuffed',tr:'박제감',acts:['groom','pose'],req:[['n:groom',3],['durp',80]],fx:'귀족의 수집실 · 돌아오지 않는다',src:'確 12/16 SHIP stuffed'},
  broodmare:{nm:'씨받이',ship:'broodmare',tr:'다산',acts:['breedB','breedA','breedC'],train:['vit'],req:[['vit',50],['dur',100]],fx:'교배장 · 가축지기에게 출하',src:'既 SHIP broodmare'},
  gladiator:{nm:'투기 노예',ship:'gladiator',tr:'투사',acts:['pain','fear','truth'],train:['str','vit','agi'],req:[['power',200]],fx:'투기장 출하 · 별동대 전력',src:'既 SHIP gladiator'},
  entry:{nm:'엔트리',tr:'충견',acts:['loyal','depend','drill','truth'],train:['str','vit','agi','mag'],req:[['conq',80],['obe',80],['power',300]],fx:'별동대의 주력 · 지면 돌아온다 +15%',src:'既 GOAL entry'},
  empty:{nm:'텅 빈 것',tr:'텅 빔',acts:['erase'],req:[['empty',1]],fx:'가축지기 · 여왕에게 선물 · 명령 하나로 처분 · 싸우지 못한다',src:'確 §1-4b 人格消し'}},
 /* 12/18 案：복종の段ごとに開く物（参考：奴隷との生活・天下布魔＝段ごとに出来る事が開く）。core に既にある関門を並べただけ。
    1 行足せば 조련室の階段と段が上がった時の見せ場に出る。at＝その数から。src＝core のどこの関門か */
 stage:[
  {at:20,nm:'복종',open:[{at:30,t:'협회 지부 대회에 내보낼 수 있다',src:'core contestEnter'},{at:40,t:'이종 교배 쇼 납품 (한 종족 교배 3번)',src:'core orderFill'}]},
  {at:50,nm:'순종',open:[{at:50,t:'전투력 +10%',src:'core power'},{at:50,t:'지능 70이면 예기 — 고급 대여 값이 오른다',src:'core rankOf'},{at:50,t:'마족 귀족 대회 (지능 70)',src:'core contestEnter'},{at:50,t:'애완 · 교살 인형 · 개 마운트 납품',src:'core orderFill'},{at:50,t:'선물 점수 +5',src:'core giftScore'}]},
  {at:80,nm:'절대',open:[{at:80,t:'전투력 +25%',src:'core power'},{at:80,t:'죽으라는 명령도 따른다',src:'core orderDie'},{at:80,t:'예기 대회 (두 곳 개발 70)',src:'core contestEnter'},{at:80,t:'엔트리로 만들 수 있다 (정복 80 · 전투력 300)',src:'acts finish.entry'},{at:80,t:'선물 점수 +10',src:'core giftScore'},{at:80,t:'조련 효과가 반으로 — 다 길들었다',src:'core condCalc'}]}]
};
root.ACTS=ACTS;if(typeof module!=='undefined'&&module.exports)module.exports=ACTS;
})(typeof window!=='undefined'?window:globalThis);
