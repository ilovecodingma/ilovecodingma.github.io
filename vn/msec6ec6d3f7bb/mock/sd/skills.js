/* 12/21 히로인 직업 클래스 + 스킬 3개 (사용자「스킬마다 CG」「히로인별 직업 클래스」)
   구성 = 기본 공격(CG 없음, 계속) + 스킬1(UA1, 쿨 약 8초) + 스킬2(UA2, 쿨 약 14초) + 필살기(UL1, 게이지 100, kit.js·rtb.js SKEF)
   클래스마다 comp 에 세 칸(기본 공격·스킬1·스킬2)의 성격을 정해 두고 히로인 스킬은 그 틀을 따른다(사용자 12/21: 간호사=마총 공격·회복·회복, 성녀=공격 마법·회복·회복, 마법사=공격·보조·범위)
   CG 코드: UA1_skill / UA2_skill (장비 멀쩡), UA1_torn / UA2_torn (장비 파손 뒤 같은 기술). 필살기는 UL1_skill / UL2_torn.
   효과(ef) 약속: hit 단일 배율 · aoe 범위(배율, r) · heal 회복(all 전원 / one 가장 다친 한 명) · buf 공격↑ · grd 받는 피해↓ · taunt 도발
                 stun 기절(초) · dot 지속 피해(출혈·화상) · mark 받는 피해↑ · slow 느리게 · dash 돌진 · cl 기절·지속피해 풀기 · pet 짐승 */
(function(root,f){const m=f();if(typeof module==='object'&&module.exports)module.exports=m;else root.SKL=m})(typeof self!=='undefined'?self:this,function(){
const CLS={
 sword:{nm:'검사',ty:'str',comp:['근접 공격','강타','방어'],atk:'베기',role:'근접 단일 딜러',d:'정면에서 한 놈을 베어 넘긴다'},
 fist:{nm:'격투가',ty:'str',comp:['주먹·발','연타','강화'],atk:'주먹',role:'근접 연타·기절',d:'맨몸으로 파고들어 때려 눕힌다'},
 guard:{nm:'수호자',ty:'str',comp:['근접 공격','도발·기절','방어'],atk:'치기',role:'탱커·도발',d:'방패나 몸으로 적의 공격을 받아낸다'},
 crush:{nm:'파쇄자',ty:'str',comp:['근접 공격','강타','범위·약화'],atk:'휘두르기',role:'근접 범위 딜러',d:'무거운 도구를 휘둘러 주변을 쓸어버린다'},
 rogue:{nm:'암살자',ty:'agi',comp:['빠른 찌르기','출혈·강타','회피·약화'],atk:'찌르기',role:'배후 기습·출혈',d:'뒤로 돌아 급소를 찌른다'},
 gun:{nm:'사수',ty:'agi',comp:['원거리 사격','정밀 사격','범위·보조'],atk:'사격',role:'원거리 물리 딜러',d:'멀리서 쏘아 맞힌다'},
 mage:{nm:'마법사',ty:'mag',comp:['공격 마법','보조','범위'],atk:'마력탄',role:'원거리 범위 마법',d:'마법진으로 무리를 태운다'},
 heal:{nm:'치유사',ty:'mag',comp:['공격(마총·마법)','회복(한 명)','회복(전원)'],atk:'마력탄',role:'회복·해제',d:'다친 동료를 일으켜 세운다'},
 tamer:{nm:'테이머',ty:'str',comp:['근접 공격','공격','짐승 부르기'],atk:'치기',role:'짐승 동반',d:'길들인 짐승과 함께 싸운다'},
 support:{nm:'교란병',ty:'mag',comp:['공격','기절·약화','아군 강화'],atk:'던지기',role:'기절·약화·강화',d:'빛과 소리로 적을 흐트러뜨리고 아군을 돕는다'},
 mecha:{nm:'기갑병',ty:'mag',comp:['기체 사격','중화기','방어·기동'],atk:'기관포',role:'기체 화력',d:'파일럿 슈트로 중화기를 다룬다'},
};
/* id:[클래스, [기본 스킬 이름, 효과, CG 장면], [클래스 스킬 이름, 효과, CG 장면]] — 장면은 개발 요청용(무기·자세·색은 kit.js 와 같게) */
const SK={
 sakura:['sword',['벚꽃 찌르기','hit:1.6','장검을 앞으로 내지르는 찌르기, 분홍 꽃잎이 칼끝에서 흩날림'],['꽃보라 방어','grd:.5:4','장검을 세로로 세워 막는 자세, 분홍 꽃잎 소용돌이가 몸을 감쌈']],
 sena:['rogue',['얼음 찌르기','hit:1.4;slow:3','레이피어 한 손 찌르기, 칼끝에 하늘색 얼음 결정'],['빙결 스텝','dash;mark:1.3:4','얼음 바닥을 미끄러지듯 옆으로 돌며 레이피어를 겨눔, 발밑에 얼음 자국']],
 hina:['tamer',['망치 내려치기','hit:1.6;stun:.8','큰 나무 망치를 머리 위로 들어 내려침, 노란 충격파'],['젖소 부르기','pet:cow;taunt:3','손짓으로 젖소를 부르고 젖소가 앞으로 뛰쳐나옴, 노란 먼지']],
 nana:['rogue',['쌍단검 교차','hit:1.5;dot:3','쌍단검을 X자로 교차해 베기, 민트색 궤적'],['정령의 가호','buf:1.3:5;dash','손바닥 위에 작은 민트색 정령이 떠오름, 몸 주위에 바람 고리']],
 shizuku:['mage',['물의 베일','grd:.6:4','지팡이를 들고 푸른 물막이 아군을 감쌈'],['물의 감옥','aoe:1.2:110;slow:3','지팡이를 바닥에 꽂고 적 발밑에 푸른 물 소용돌이']],
 saint:['heal',['성스러운 빛','heal:one:.4','십자가 지팡이를 들고 한 사람에게 금빛 빛줄기'],['축복의 비','heal:all:.18','지팡이를 하늘로 들어 금빛 빛 알갱이가 비처럼 내림']],
 priest:['heal',['묵주 기도','heal:one:.35','두 손으로 나무 묵주를 쥐고 눈을 감은 기도, 분홍 빛'],['정화의 종','heal:all:.15;cl','묵주를 높이 들고 분홍 빛 고리가 퍼짐']],
 slayer:['sword',['대검 내려베기','hit:1.7','푸른 대검을 크게 내려베기, 푸른 궤적'],['칼날 폭풍','aoe:1.1:90','푸른 대검을 들고 제자리 회전 베기, 푸른 원형 궤적']],
 onmyo:['mage',['결계 부적','grd:.6:4','부적 네 장이 공중에 떠서 붉은 사각 결계'],['화염 부적진','aoe:1.1:110;dot:3','부적 여러 장이 적 무리 위에 원을 그리며 붉은 불꽃']],
 koharu:['mage',['봄의 축복','buf:1.25:5','마법봉을 흔들어 살구색 꽃잎이 아군에게 내려앉음'],['꽃가루 잠','aoe:.6:100;stun:1.2','마법봉 끝에서 살구색 꽃가루가 흩뿌려짐']],
 generic:['rogue',['급소 찌르기','hit:1.5','단검 역수 찌르기'],['연막 회피','dash;grd:.5:2','몸을 낮춰 옆으로 구르며 회피']],
 generic_b:['rogue',['급소 찌르기','hit:1.5','단검 역수 찌르기'],['연막 회피','dash;grd:.5:2','몸을 낮춰 옆으로 구르며 회피']],
 generic_c:['sword',['정면 베기','hit:1.5','장검 가로 베기'],['방어 자세','grd:.5:3','장검을 가로로 들어 막는 자세']],
 generic_h:['sword',['정면 베기','hit:1.5','장검 가로 베기'],['방어 자세','grd:.5:3','장검을 가로로 들어 막는 자세']],
 generic_m:['crush',['몽둥이 휘두르기','hit:1.5;stun:.6','곤봉을 옆으로 크게 휘두름'],['땅 두드리기','aoe:1:90','곤봉으로 땅을 내려쳐 흙먼지']],
 generic_m2:['crush',['몽둥이 휘두르기','hit:1.5;stun:.6','곤봉을 옆으로 크게 휘두름'],['땅 두드리기','aoe:1:90','곤봉으로 땅을 내려쳐 흙먼지']],
 generic_m3:['mage',['마력 방벽','grd:.6:3','마법봉을 앞으로 내밀어 하늘색 육각 방벽'],['마력 산탄','aoe:1:90','마법봉에서 하늘색 마력 화살 여러 개가 퍼짐']],
 generic_s:['mage',['마력 강화','buf:1.25:5','지팡이를 들어 보라 빛이 아군 무기에 깃듦'],['마력 폭풍','aoe:1.1:110','지팡이를 머리 위로 들고 보라 소용돌이']],
 generic_s2:['mage',['마력 강화','buf:1.25:5','지팡이를 들어 보라 빛이 아군 무기에 깃듦'],['마력 폭풍','aoe:1.1:110','지팡이를 머리 위로 들고 보라 소용돌이']],
 generic_s3:['mage',['마력 강화','buf:1.25:5','지팡이를 들어 보라 빛이 아군 무기에 깃듦'],['마력 폭풍','aoe:1.1:110','지팡이를 머리 위로 들고 보라 소용돌이']],
 lieutenant:['gun',['조준 사격','hit:1.6','권총을 두 손으로 겨눈 조준 사격, 총구 화염'],['돌격 명령','buf:1.3:5','한 손을 앞으로 뻗어 지휘하는 자세, 금빛 깃발 문양']],
 rin:['sword',['발도','hit:1.8','일본도를 칼집에서 뽑으며 베기, 푸른 섬광'],['간파','grd:.4:3;mark:1.3:3','칼을 칼집에 꽂은 채 눈을 감고 서 있는 자세, 푸른 기운']],
 ninja:['rogue',['쿠나이 투척','hit:1.3;dot:3','쿠나이 세 개를 부채꼴로 던짐, 보라 궤적'],['그림자 분신','dash;grd:.5:3','몸이 보라 그림자로 갈라지는 분신술']],
 miko2:['gun',['파마의 화살','hit:1.6','활을 당겨 붉은 빛 화살 한 발'],['정화의 방울','cl;buf:1.2:4','방울을 흔들며 춤추는 자세, 붉은 종이 끈']],
 knight:['guard',['방패 치기','hit:1.3;stun:1','방패로 앞을 밀쳐 침, 은빛 충격'],['철벽','taunt:4;grd:.4:4','방패를 땅에 세우고 몸을 숨김, 은빛 방벽']],
 sling:['gun',['새총 저격','hit:1.5','새총을 끝까지 당겨 조준, 주황 돌멩이'],['폭죽 탄','aoe:.9:80','새총으로 주황 불꽃 폭죽을 쏨']],
 cleaner:['crush',['밀대 쓸기','aoe:.9:80','밀대를 바닥에 대고 크게 쓸어냄, 보라 물보라'],['미끄러운 바닥','slow:4;mark:1.2:4','양동이 물을 바닥에 뿌림, 보라 물웅덩이']],
 errand:['rogue',['배달 칼질','hit:1.4','작은 칼로 빠르게 찌름'],['전력 질주','dash;grd:.6:2','몸을 숙이고 전력으로 달림, 흰 바람선']],
 bait:['guard',['도발','taunt:4','두 팔을 벌려 소리치며 적을 끌어들임'],['죽은 척','grd:.3:3','바닥에 웅크려 머리를 감싼 자세']],
 porter:['guard',['짐 던지기','hit:1.4;stun:.8','큰 짐 자루를 두 손으로 던짐'],['짐 방패','taunt:3;grd:.5:3','큰 배낭을 앞으로 들어 막음']],
 carver:['rogue',['해체 칼질','hit:1.4;dot:4','붉은 식칼로 내려 찍기, 붉은 궤적'],['급소 표시','mark:1.4:5','칼끝으로 적을 가리키는 자세, 붉은 표식']],
 subject:['fist',['시험약 주사','buf:1.5:5;grd:1.2:5','자기 팔에 하늘색 시험약을 꽂음, 핏줄에 하늘색 빛이 번짐'],['부작용 폭주','hit:1.8;stun:.8','눈이 하늘색으로 빛나며 맨주먹으로 내리침, 환자복이 펄럭임']],
 intern:['mage',['교본 방패','grd:.6:3','교본을 앞으로 들어 막음, 파란 방벽'],['낭독 폭발','aoe:1:90','교본을 펼쳐 읽자 파란 글자들이 적 무리 위에서 터짐']],
 scout:['crush',['장대 찌르기','hit:1.4','긴 장대로 앞을 찌름'],['정찰 보고','mark:1.3:5','손을 이마에 대고 먼 곳을 보는 자세']],
 streamer:['support',['플래시 터뜨리기','stun:1','셀카봉 끝 휴대폰 플래시가 번쩍'],['라이브 응원','buf:1.25:5','셀카봉을 들고 윙크, 분홍 하트 이펙트']],
 reporter:['support',['특종 셔터','stun:1;mark:1.2:3','DSLR을 눈에 대고 셔터, 흰 플래시'],['영웅 보도','buf:1.25:5','마이크를 아군 쪽으로 내밀며 중계, 흰 스포트라이트']],
 debtor:['guard',['빚 독촉장','taunt:4','구겨진 독촉장을 높이 흔들며 소리침, 적들이 몰려듦'],['맷집','grd:.4:5','이를 악물고 두 팔로 막는 자세, 회색 충격파']],
 indie:['sword',['속도 베기','hit:1.5','단검과 장검으로 빠른 베기'],['카운터','grd:.5:3','몸을 비틀어 피하며 반격 자세']],
 nurse:['heal',['응급 주사','heal:one:.4','주사기를 들고 동료 팔에 놓음, 초록 빛'],['소독 안개','heal:all:.15;cl','소독 스프레이를 높이 뿌림, 초록 안개가 아군을 덮음']],
 berserker:['crush',['도끼 내려찍기','hit:1.8','붉은 대도끼를 머리 위에서 내려찍음'],['광폭화','buf:1.5:5;grd:1.2:5','고개를 젖히고 포효, 붉은 기운이 몸을 감쌈']],
 researcher:['support',['분석','mark:1.4:5','태블릿을 들여다보며 화면을 두드림, 하늘색 홀로그램'],['강화 앰플','buf:1.3:5','하늘색 앰플을 아군에게 던져 줌']],
 doctor:['heal',['봉합','heal:one:.45','두 손을 동료 상처에 대고 보라 빛'],['집단 처치','heal:all:.15','가운을 휘날리며 두 팔을 벌림, 보라 빛 십자가 여러 개']],
 looter:['crush',['자루 휘두르기','hit:1.4','전리품 자루를 휘두름'],['줍기','buf:1.2:4','바닥에서 무언가를 주워 듦']],
 medic:['heal',['진통 주사','heal:one:.35','무릎 꿇고 주사기를 놓음, 노란 빛'],['응급 붕대','heal:all:.14;cl','붕대 뭉치를 흩뿌림, 노란 빛 붕대가 아군에게 감김']],
 mapper:['support',['측량','mark:1.3:5','측량 보드를 들고 손가락으로 가리킴'],['지름길','buf:1.2:4;dash','지도를 펼치고 앞을 가리킴']],
 trapper:['rogue',['칼 찌르기','hit:1.3','작은 칼로 찌름'],['덫 설치','slow:4;dot:3','쭈그려 앉아 바닥에 쇠덫을 놓음']],
 cook:['crush',['국자 강타','hit:1.5;stun:.6','노란 국자로 내려침'],['뜨거운 국물','aoe:.9:80;dot:3','냄비 국물을 앞으로 끼얹음, 노란 김']],
 sweeper:['crush',['삽질','hit:1.5','긴 삽으로 퍼올려 침'],['오물 뿌리기','slow:4;mark:1.2:4','삽으로 오물을 퍼서 뿌림']],
 tamer:['tamer',['채찍질','hit:1.3','채찍을 휘둘러 내려침'],['늑대 부르기','pet:wolf;mark:1.2:3','휘파람을 불고 늑대가 달려나옴']],
 runner:['fist',['질주 차기','hit:1.5;dash','달려가며 날아 차기, 빨간 바람선'],['전령 보고','buf:1.2:4','숨을 헐떡이며 손을 흔듦']],
 healer_f:['heal',['싸구려 치료','heal:one:.25','플라스틱 지팡이를 흔듦, 희미한 노란 빛'],['반짝이 가루','heal:all:.08','장난감 같은 반짝이 가루를 뿌림, 희미한 노란 빛']],
 archer_f:['gun',['조준 사격','hit:1.5','활을 당겨 초록 화살 한 발'],['연사','aoe:.8:80','활로 화살 세 발을 연달아 쏨']],
 tank_f:['guard',['몸통 박치기','hit:1.2;stun:.8','플라스틱 가슴 보호대로 몸을 던져 부딪힘'],['몸빵','taunt:4;grd:.5:4','방패를 들고 이를 악문 자세']],
 washer:['crush',['박박 문지르기','hit:1.4','솔로 세게 문지름, 파란 거품'],['물대포','slow:3;aoe:.7:80','호스로 물을 뿜음']],
 digger:['crush',['곡괭이질','hit:1.6','곡괭이를 머리 위에서 내려찍음'],['낙석','aoe:1:90;stun:.6','곡괭이로 벽을 쳐 돌이 쏟아짐']],
 sorter:['support',['분류 완료','mark:1.4:5','보드에 도장을 쾅 찍음'],['작업 지시','buf:1.2:5','보드를 들고 아군에게 손짓으로 지시']],
 lamp:['support',['섬광','stun:1.2','랜턴을 높이 들어 번쩍임, 노란 빛'],['길 밝히기','buf:1.2:5','랜턴으로 앞을 비춤, 노란 빛길']],
 runaway_h:['rogue',['막찌르기','hit:1.4','칼을 쥐고 마구 찌름'],['도망','dash;grd:.6:2','후드를 뒤집어쓰고 달아남']],
 gambler:['mage',['올인','buf:1.6:4;mark:1.3:4','카드를 바닥에 쫙 펼침, 금빛 동전'],['카드 폭풍','aoe:1:100','카드 수십 장이 소용돌이치며 적을 벰, 금빛']],
 trainee_f:['sword',['연습 베기','hit:1.3','목검을 크게 휘두름'],['기합','buf:1.2:4','목검을 세우고 기합을 지름']],
 toy_s:['support',['비품 던지기','stun:.8','휴게실 쿠션·컵을 마구 던짐'],['휴식 시간','buf:1.2:5;heal:all:.06','커다란 티셔츠 차림으로 아군에게 음료를 나눠 줌, 분홍 빛']],
 toy_s2:['gun',['조명탄','hit:1.3;mark:1.2:3','레이드용 조명탄 권총을 쏨, 분홍 불꽃'],['물자 투척','aoe:.8:80','보급 상자를 던져 터뜨림, 분홍 연기']],
 mecha_y:['mecha',['레일 샷','hit:1.7','어깨 위 노란 레일 캐논 한 발'],['전자 방벽','grd:.5:4','앞으로 내민 손에서 노란 육각 방벽']],
 mecha_r:['mecha',['플라즈마 베기','hit:1.7','붉은 플라즈마 블레이드 가로 베기'],['부스터 돌진','dash;stun:.8','등 부스터 분사로 돌진, 붉은 불꽃']],
 mecha_b:['mecha',['쌍검 연격','hit:1.6','파란 쌍검으로 연속 베기'],['광학 위장','grd:.5:3;dash','몸이 파랗게 일렁이며 반투명해짐']],
 mecha_o:['mecha',['캐논 포격','aoe:1:90','주황 캐논 포격, 폭발'],['조준 락온','mark:1.4:5','바이저에 주황 조준선']],
 hero:['sword',['성검 베기','hit:1.8','빛나는 성검 대각 베기, 금빛 궤적'],['용사의 맹세','buf:1.3:5;grd:.7:5','성검을 가슴 앞에 세워 맹세하는 자세, 금빛 오라']],
 sniper:['gun',['정밀 사격','hit:2','무릎 쏴 자세로 라이플 저격, 보라 탄도'],['위장','grd:.5:4','망토를 덮고 엎드린 자세']],
 misaki:['support',['호루라기','stun:.8','호루라기를 힘껏 붐, 흰 음파'],['특훈','buf:1.35:5','지휘봉으로 아군을 가리키며 호령']],
 ayame:['fist',['연타','hit:1.6','맨주먹 연속 펀치, 보라 잔상'],['초능력 폭주 전조','buf:1.4:4;grd:.7:4','머리카락이 떠오르며 보라 기운이 몸에서 새어나옴']],
 gymnast:['fist',['회전 차기','aoe:.9:70','한 발로 서서 회전 발차기'],['공중제비','dash;grd:.5:2','공중제비로 뛰어 피함']]
};
/* 기본 공격(CG 없음): 클래스 기본과 다른 히로인만 */
const ATK={nurse:'마총',medic:'마총',saint:'공격 마법(성광탄)',priest:'공격 마법(묵주 빛)',doctor:'메스 던지기',healer_f:'지팡이 마력탄',onmyo:'부적 불꽃',koharu:'바람 구슬',shizuku:'물방울 탄',sniper:'라이플',lieutenant:'권총',sling:'새총',miko2:'활',archer_f:'활',hina:'망치',tamer:'채찍',reporter:'카메라 플래시',streamer:'셀카봉',lamp:'랜턴',ayame:'맨주먹',gymnast:'발차기',runner:'발차기'};
/* 12/21 클래스 조합(사용자「클래스별 조합」): 출전 편성에 조건 클래스가 다 있으면 전투 시작부터 효과. 여러 개 겹친다.
   need: 필요한 클래스(같은 클래스 두 번 = 2명), to: 효과 받는 클래스('*'=전원), ef: atk 공격 배율 · grd 받는 피해 배율 · hp 체력 배율 · heal 회복량 배율 */
const SYN=[
 /* 12/21 v2(사용자「클래스 조합 고도화」): 상시 효과는 작게, 연계 조건이 맞을 때 크게(lk). 연계가 터지면 화면에 「연계」 표시 */
 {k:'wall',nm:'철벽 간호',need:['guard','heal'],to:['guard'],ef:{grd:.92},lk:'수호자가 도발 중이면 그 수호자가 받는 회복 ×1.5',d:'수호자가 버티고 치유사가 받친다'},
 {k:'twin',nm:'쌍검 협공',need:['sword','sword'],to:['sword'],ef:{atk:1.05},lk:'다른 검사가 1.5초 안에 벤 적을 베면 ×1.35',d:'검사 둘이 같은 적을 번갈아 벤다'},
 {k:'reso',nm:'마력 공명',need:['mage','support'],to:['mage'],ef:{atk:1.05},lk:'기절·느림에 걸린 적에게 마법사 피해 ×1.4',d:'교란병이 묶고 마법사가 태운다'},
 {k:'bait',nm:'미끼와 비수',need:['guard','rogue'],to:['rogue'],ef:{},lk:'수호자를 노리는 적에게 암살자 피해 ×1.45',d:'수호자가 끌어들이고 암살자가 등을 찌른다'},
 {k:'spot',nm:'조준 지원',need:['gun','support'],to:['gun'],ef:{},lk:'표식 찍힌 적에게 사수 피해 ×1.45',d:'교란병이 약점을 찍고 사수가 꿰뚫는다'},
 {k:'hunt',nm:'몰이사냥',need:['tamer','crush'],to:['tamer','crush'],ef:{atk:1.05},lk:'기절한 적에게 파쇄자·테이머 피해 ×1.35',d:'짐승이 쓰러뜨리고 파쇄자가 부순다'},
 {k:'ward',nm:'의료반',need:['heal','heal'],to:['*'],ef:{},heal:1.2,lk:'한 치유사가 회복하면 다른 치유사 스킬 대기 −2초',d:'치유사 둘이 번갈아 돌본다'},
 {k:'wing',nm:'편대',need:['mecha','mecha'],to:['mecha'],ef:{grd:.9},lk:'같은 적을 둘이 노리면 기갑병 피해 ×1.25',d:'기갑병이 편대를 짠다'},
 {k:'iron',nm:'무쇠 체력',need:['fist','heal'],to:['fist'],ef:{hp:1.08},lk:'격투가가 때린 피해의 10%만큼 체력 회복',d:'격투가가 맞아 가며 싸운다'},
 {k:'front',nm:'전열과 후열',need:['@melee','@ranged'],to:['@ranged'],ef:{},lk:'근접 아군이 싸우는 동안 원거리 아군 받는 피해 ×0.8',d:'앞에서 막고 뒤에서 쏜다'},
 {k:'mix',nm:'교란 사격',need:['support','gun'],to:['support'],ef:{},lk:'교란병의 기절·표식 지속 +2초',d:'교란병이 묶어 두는 시간이 길어진다'},
 /* 12/21 사용자「다양한 클래스 조합을 넣자」: 14개 추가 */
 {k:'shield',nm:'방패 뒤의 검',need:['sword','guard'],to:['sword'],ef:{},lk:'수호자를 노리는 적에게 검사 피해 ×1.3',d:'수호자가 붙잡은 적을 검사가 벤다'},
 {k:'brawl',nm:'난타',need:['fist','fist'],to:['fist'],ef:{atk:1.04},lk:'다른 격투가가 1.5초 안에 친 적을 치면 ×1.3',d:'격투가 둘이 번갈아 두들긴다'},
 {k:'amp',nm:'마력 증폭',need:['mage','mage'],to:['mage'],ef:{},lk:'마법사의 스킬·필살기 피해 ×1.3',d:'두 마법사의 마력이 서로를 키운다'},
 {k:'cross',nm:'십자 사격',need:['gun','gun'],to:['gun'],ef:{},lk:'다른 사수와 같은 적을 쏘면 ×1.25',d:'두 방향에서 한 적을 꿰뚫는다'},
 {k:'shade',nm:'그림자 교란',need:['rogue','support'],to:['rogue'],ef:{},lk:'기절·느림에 걸린 적에게 암살자 피해 ×1.5',d:'교란병이 발을 묶고 암살자가 숨통을 끊는다'},
 {k:'exec',nm:'암살조',need:['rogue','rogue'],to:['rogue'],ef:{},lk:'체력 30% 이하 적에게 암살자 피해 ×1.6',d:'약해진 적은 놓치지 않는다'},
 {k:'breach',nm:'돌파',need:['crush','guard'],to:['crush'],ef:{},lk:'체력 70% 이상 적에게 파쇄자 피해 ×1.35',d:'수호자가 길을 열고 파쇄자가 성한 적을 깨뜨린다'},
 {k:'quake',nm:'지진',need:['crush','crush'],to:['crush'],ef:{hp:1.05},lk:'파쇄자의 범위 공격 피해 ×1.3',d:'둘이 동시에 땅을 내리쳐 흔든다'},
 {k:'fire',nm:'화력 집중',need:['mecha','gun'],to:['mecha','gun'],ef:{},lk:'기갑병과 사수가 같은 적을 노리면 ×1.25',d:'포격과 사격을 한 점에 모은다'},
 {k:'herd',nm:'양치기',need:['tamer','guard'],to:['tamer'],ef:{},lk:'수호자 가까이 있는 테이머 받는 피해 ×0.75',d:'수호자 곁에서 짐승을 부린다'},
 {k:'chant',nm:'성마 합주',need:['mage','heal'],to:['mage'],ef:{},lk:'치유사가 회복한 뒤 3초 동안 마법사 피해 ×1.25',d:'회복의 빛에 공격 마법이 실린다'},
 {k:'hold',nm:'전선 유지',need:['sword','heal'],to:['sword'],ef:{},lk:'체력 50% 이하 검사 받는 피해 ×0.8',d:'다쳐도 물러서지 않는다'},
 {k:'counter',nm:'맞받아치기',need:['fist','guard'],to:['fist'],ef:{},lk:'맞은 지 1.5초 안에 격투가 피해 ×1.3',d:'수호자 옆에서 맞는 만큼 돌려준다'},
 {k:'pack',nm:'사냥개',need:['tamer','rogue'],to:['rogue'],ef:{},lk:'테이머가 3초 안에 때린 적에게 암살자 피해 ×1.35',d:'짐승이 몰고 암살자가 덮친다'},
 {k:'turret',nm:'포대 엄호',need:['mecha','guard'],to:['mecha'],ef:{grd:.95},lk:'수호자 가까이 있는 기갑병 피해 ×1.25',d:'수호자가 막는 동안 기갑병이 포격한다'},
 {k:'trio',nm:'단일 부대',need:['@same3'],to:['@same'],ef:{atk:1.12},lk:'',d:'같은 클래스 3명 이상 · 그 클래스 공격 +12%'},
 {k:'bal',nm:'균형 편성',need:['@4'],to:['*'],ef:{atk:1.04,grd:.96},lk:'',d:'서로 다른 클래스 4개 이상 · 전원 공격 +4%, 받는 피해 −4%'}
];
/* 초월급(game_data tier 超越) */
const TR=['rin','mecha_y','hero','ayame'];
const MELEE=['sword','fist','guard','crush','rogue','tamer'],RANGED=['gun','mage','heal','support','mecha'];
/* 12/21 합동 스킬(사용자「합동 스킬」): 두 히로인이 같이 출전해 둘 다 필살기 게이지가 차면 따로 쓰지 않고 합동으로. 게이지 둘 다 소모, 필살기보다 강함.
   CG: food_cg/x_joint/JT_<k>_<시드>.png → cg/x_joint/<k>.webp (두 사람이 한 장에) */
/* 12/21 사용자「합동 스킬은 하지 말자, CG 품질이 계속 떨어진다」→ 끔. 표는 남겨 둠 */
const JOINT_ON=false;
const JOINT=[
 {k:'sena_hina',m:['sena','hina'],nm:'빙원의 돌진',ef:'aoe:2.4:130;slow:4',sc:'세나가 레이피어로 땅을 얼려 얼음길을 내고, 그 위를 히나가 젖소와 함께 큰 망치를 들고 돌진. 하늘색 얼음과 노란 먼지. 연인이라 서로 눈을 맞춤'},
 {k:'sakura_rin',m:['sakura','rin'],nm:'벚꽃 검신',ef:'hit:5',sc:'사쿠라의 장검과 린의 일본도가 X자로 교차하며 한 적을 벰. 분홍 꽃잎과 푸른 섬광'},
 {k:'saint_priest',m:['saint','priest'],nm:'성모의 기도',ef:'heal:all:.5;cl',sc:'성녀가 십자가 지팡이를, 사제가 묵주를 함께 높이 들고 금빛·분홍 빛기둥이 아군 전체에 내림'},
 {k:'nurse_doctor',m:['nurse','doctor'],nm:'긴급 수술',ef:'heal:one:1;heal:all:.25',sc:'의사가 손을 대고 간호사가 마총을 겨눠 엄호, 쓰러진 동료 위로 초록·보라 십자가 빛'},
 {k:'nurse_medic',m:['nurse','medic'],nm:'야전 병원',ef:'heal:all:.35;cl',sc:'간호사와 응급 하청이 등을 맞대고 무릎 꿇어 바닥을 짚자 초록·노란 회복진이 겹쳐 퍼짐'},
 {k:'shizuku_koharu',m:['shizuku','koharu'],nm:'봄비',ef:'aoe:1.6:130;heal:all:.15',sc:'시즈쿠의 물방울과 코하루의 꽃잎이 섞인 비가 내림. 적에게는 물살, 아군에게는 꽃잎'},
 {k:'claire_sniper',m:['lieutenant','sniper'],nm:'십자 사격',ef:'hit:4.5;mark:1.4:5',sc:'클레어가 권총으로 견제 사격, 뒤에서 저격수가 무릎 쏴로 라이플 저격. 금빛 탄도와 보라 탄도가 한 점에서 교차'},
 {k:'onmyo_miko',m:['onmyo','miko2'],nm:'음양 파마진',ef:'aoe:2:140;dot:4',sc:'음양사의 부적들이 원을 그리고 그 중심으로 무녀가 하늘에서 붉은 화살비를 내림'},
 {k:'knight_berserker',m:['knight','berserker'],nm:'망치와 모루',ef:'hit:4;stun:2',sc:'방패 기사가 방패로 적을 붙잡아 두고 광전사가 붉은 대도끼로 내려찍음'},
 {k:'nana_ninja',m:['nana','ninja'],nm:'그림자 정령 난무',ef:'aoe:2:110;dot:4',sc:'나나의 민트색 정령과 쿠노이치의 보라 그림자 분신이 적 무리를 사방에서 벰'},
 {k:'mecha_ry',m:['mecha_r','mecha_y'],nm:'합체 포격',ef:'hit:4.5',sc:'카렌이 플라즈마 블레이드로 적을 띄우고 아이리가 레일건으로 관통. 붉은 빛과 노란 빛'},
 {k:'mecha_bo',m:['mecha_b','mecha_o'],nm:'편대 강습',ef:'aoe:2:140',sc:'시온의 쌍검 돌격 뒤로 미카의 미사일이 비처럼 쏟아짐. 파란 궤적과 주황 폭발'},
 {k:'hero_saint',m:['hero','saint'],nm:'성검 해방·가호',ef:'hit:4;heal:all:.2',sc:'성녀가 기도하자 용사의 성검에 금빛이 깃들고 용사가 크게 내려벰'},
 {k:'tamer_hina',m:['tamer','hina'],nm:'짐승 몰이',ef:'aoe:1.8:130;stun:1.2',sc:'먹이 견습의 늑대와 히나의 젖소가 나란히 적 무리에 돌진'},
 {k:'misaki_trainee',m:['misaki','trainee_f'],nm:'특훈의 성과',ef:'hit:3.5;buf:1.3:6',sc:'교관 미사키가 호루라기를 불고 낙제생이 목검으로 온 힘을 다해 내려침'},
 {k:'slayer_indie',m:['slayer','indie'],nm:'헌터 협공',ef:'hit:4',sc:'슬레이어의 푸른 대검과 무소속 헌터의 단검이 앞뒤에서 동시에 벰'},
 /* 12/21 기획 세션 企画_関係の組み合わせ.md §3 (관계·소속에서 나온 합동) */
 {k:'slayer_rin',m:['slayer','rin'],nm:'동문 이도류',ef:'hit:5.5',sc:'같은 도장의 선배와 후배. 슬레이어가 푸른 대검으로 먼저 베고, 린이 똑같은 궤도를 일본도로 더 빠르게 덧그린다. 두 줄의 푸른 섬광이 한 점에서 겹침. 선배는 이를 악물고, 후배는 무표정'},
 {k:'hero_rin',m:['hero','rin'],nm:'백은의 쌍벽',ef:'hit:5;buf:1.2:6',sc:'용사 아카리의 금빛 성검과 검성 린의 푸른 일본도. 등을 맞대고 반대 방향으로 한 번씩 크게 벰. 금빛과 푸른빛 초승달'},
 {k:'hero_knight',m:['hero','knight'],nm:'기사단의 맹세',ef:'hit:3.5;stun:1.5;heal:all:.15',sc:'방패 기사 레이가 큰 방패를 땅에 박고, 그 방패를 발판 삼아 용사가 뛰어올라 내려침. 은빛 방패와 금빛 검'},
 {k:'ninja_sniper',m:['ninja','sniper'],nm:'그림자 표적',ef:'hit:4;mark:1.5:6',sc:'쿠노이치가 적 등 뒤에 붙어 부적 표식을 찍고 사라지면, 멀리서 저격수의 보라 탄환이 그 표식을 꿰뚫음'},
 {k:'onmyo_ninja',m:['onmyo','ninja'],nm:'식신 그림자 묶기',ef:'aoe:1.6:130;stun:2',sc:'음양사의 붉은 부적이 바닥에 진을 그리고, 쿠노이치의 그림자가 그 진을 따라 번져 적들의 발을 묶음'},
 {k:'misaki_sling',m:['misaki','sling'],nm:'송곳니 사냥',ef:'hit:4.5;dot:4',sc:'히바리가 새총으로 적 눈을 맞혀 멈춰 세우고, 미사키가 붉은 대도끼를 옆으로 휘둘러 벰. 붉은 송곳니 문양'},
 {k:'misaki_claire',m:['misaki','lieutenant'],nm:'현장 지휘',ef:'buf:1.35:8;hit:3',sc:'클레어 중위가 권총을 들어 방향을 가리키고, 미사키가 그 방향으로 뛰어듦. 금빛 지휘선과 붉은 돌진'},
 {k:'mecha_yr',m:['mecha_y','mecha_b'],nm:'분대장 엄호',ef:'hit:4;slow:4',sc:'시온의 파란 쌍검이 적의 다리를 베어 멈추고, 아이리의 노란 레일건이 정면에서 관통'},
 {k:'doctor_researcher',m:['doctor','researcher'],nm:'임상 시험',ef:'heal:all:.3;buf:1.2:6',sc:'연구원이 주사기를 던지고 의사가 받아 동료에게 놓음. 초록 약액과 보라 마력'},
];
/* 12/21 소모품 히로인(사용자「원래 소모품은 비상식량·엑기스로 쓰는 것, 전투에 넣는 건 변태용」): 전투에 넣을 수는 있지만 공격·체력 60% */
const WEAK={subject:.6,debtor:.6,toy_s:.6,toy_s2:.6};
/* 12/21 관계 조합(기획 세션 企画_関係の組み合わせ.md §4, 사용자 확정: 짝이 같이 나갔을 때만·반응 있음·소속 효과 넣음) */
/* 동행：二人とも出ていて、二人とも立っている間 */
const REL=[
 {k:'sena_hina',m:['sena','hina'],nm:'이 아이는 건드리지 마',cover:['sena','hina',.25],ef:{sena:{atk:1.1}},d:'히나가 받는 피해의 25%를 세나가 대신 받는다 · 세나 공격 +10%'},
 {k:'saint_priest',m:['saint','priest'],nm:'대신 맞는 몸',cover:['priest','saint',.4],healTo:['priest','saint',1.3],d:'성녀가 받는 피해의 40%를 사제가 대신 받는다 · 사제의 회복이 성녀에게 +30%'},
 {k:'slayer_rin',m:['slayer','rin'],nm:'뒤처진 검',ef:{rin:{atk:1.05},slayer:{atk:1.15,gauge:.85}},d:'린 공격 +5% · 슬레이어 공격 +15%, 필살기 게이지 −15%'}
];
/* 반응：when = down（戦闘中に倒れた）だけ。who が変わる側、of が原因の側。相方が出ていない・もういない時は何も付かない（確 12/21） */
const REACT=[
 {k:'sena_rage',when:'down',of:'hina',who:'sena',nm:'얼어붙은 분노',ef:'buf:1.4:8;vuln:1.2',line:'……히나?'},
 {k:'hina_lost',when:'down',of:'sena',who:'hina',nm:'길 잃은 소',ef:'debuf:.75;aoe:1.5:110',line:'세나, 일어나…… 일어나아'},
 {k:'priest_zeal',when:'down',of:'saint',who:'priest',nm:'주인 잃은 기도',ef:'noheal;buf:1.5:12;after:hp:-.3',line:'성녀님……?'},
 {k:'saint_mine',when:'down',of:'priest',who:'saint',nm:'내 것에 손대지 마라',ef:'revive:priest:.25;heal:1.3:10',once:1,line:'……일어나렴, 미오. 허락한 적 없어'},
 {k:'rin_eye',when:'down',of:'slayer',who:'rin',nm:'검신의 눈',ef:'buf:1.35:999',line:'……선배의 검은, 내가 잇는다'},
 {k:'slayer_turn',when:'down',of:'rin',who:'slayer',nm:'이번엔 내가',ef:'guard:.6:10;buf:1.2:10',line:'린에게는…… 말하지 마'},
];
/* 소속：n 人以上 */
const FAC=[
 {k:'silver',nm:'백은 기사단',ids:['hero','rin','slayer','knight','ayame'],n:3,to:['*'],ef:{grd:.92},d:'기사단 3명 이상 · 전원 받는 피해 −8%'},
 {k:'church',nm:'성광교회',ids:['saint','priest'],n:2,to:['*'],ef:{},heal:1.15,d:'성녀와 사제 · 회복 +15%'},
 {k:'yata',nm:'야타가라스',ids:['onmyo','miko2','ninja','sniper'],n:3,to:['@self'],ef:{first:1.3},d:'야타가라스 3명 이상 · 첫 공격 +30%'},
 {k:'kinjo_m',nm:'긴조 메카 분대',ids:['mecha_y','mecha_r','mecha_b','mecha_o'],n:4,to:['@self'],ef:{gauge:1.15},d:'분대 4명 전원 · 필살기 게이지 +15%'},
 {k:'kinjo_c',nm:'긴조 계약조',ids:['sakura','sena','hina','nana','shizuku','koharu'],n:3,to:['@self'],ef:{hp:1.08},d:'계약조 3명 이상 · 체력 +8%'},
 {k:'fang',nm:'진홍 송곳니',ids:['misaki','sling','lieutenant'],n:3,to:['@self'],ef:{atk:1.1,grd:1.05},d:'송곳니 3명 · 공격 +10%, 받는 피해 +5%'},
 {k:'assoc',nm:'협회 직원',ids:['nurse','doctor','researcher'],n:3,to:['*'],ef:{},heal:1.1,revive:.15,d:'협회 직원 3명 · 회복 +10%, 쓰러진 동료를 한 번 체력 15%로 일으킴'}
];
/* 12/21 사용자「메카로 갈 거면 메카덱, 검성으로 갈 거면 백은 기사단덱」: 소속 덱 단계.
   셀 수: 초월급은 1명까지(깃발). 단계 1=2명 / 2=3명 / 3=4명 또는 3명+깃발. 완성=그 소속에서 셀 수 있는 최대 인원(덱 전체에 걸림).
   st: 단계마다 붙는 효과(단계 수만큼 곱해짐), full: 완성 효과. 깃발 없는 소속은 완성이 더 셈 */
const FAC2=[
 {k:'silver',nm:'백은 기사단',ids:['hero','rin','ayame','slayer','knight'],st:{grd:.95},full:{atk:1.1},d:'단계마다 받는 피해 −5% · 완성: 공격 +10%'},
 {k:'kinjo_m',nm:'긴조 메카 분대',ids:['mecha_y','mecha_r','mecha_b','mecha_o'],st:{gauge:1.08},full:{grd:.88},d:'단계마다 필살기 게이지 +8% · 완성: 받는 피해 −12%'},
 {k:'church',nm:'성광교회',ids:['saint','priest'],st:{heal:1.1},full:{heal:1.25,grd:.9},d:'회복 +10% · 완성(2명): 회복 +25%, 받는 피해 −10%'},
 {k:'yata',nm:'야타가라스',ids:['onmyo','miko2','ninja','sniper'],st:{first:1.15},full:{atk:1.12},d:'단계마다 첫 공격 +15% · 완성: 공격 +12%'},
 {k:'kinjo_c',nm:'긴조 계약조',ids:['sakura','sena','hina','nana','shizuku','koharu'],st:{hp:1.05},full:{atk:1.12,grd:.92},d:'단계마다 체력 +5% · 완성: 공격 +12%, 받는 피해 −8%'},
 {k:'fang',nm:'진홍 송곳니',ids:['misaki','sling','lieutenant'],st:{atk:1.06},full:{atk:1.12,grd:1.05},d:'단계마다 공격 +6% · 완성(3명): 공격 +12% 더, 받는 피해 +5%'},
 {k:'assoc',nm:'협회 직원',ids:['nurse','doctor','researcher'],st:{heal:1.08},full:{grd:.92,revive:.15},d:'단계마다 회복 +8% · 완성(3명): 받는 피해 −8%, 쓰러진 동료 한 번 체력 15%로 일으킴'}
];
const facStage=own=>FAC2.map(f=>{const m=own.filter(i=>f.ids.includes(i)),tr=m.filter(i=>TR.includes(i)),nt=m.length-tr.length,flag=tr.length?1:0,c=nt+flag;
  const ntAll=f.ids.filter(i=>!TR.includes(i)).length,max=ntAll+(f.ids.some(i=>TR.includes(i))?1:0);
  const s=c>=4||(c>=3&&flag)?3:c>=3?2:c>=2?1:0;return s?Object.assign({},f,{n:c,max,stage:s,flag:flag?tr[0]:null,full:c>=max?f.full:null}):null}).filter(Boolean);
const cls=id=>{const s=SK[id];return s?Object.assign({k:s[0]},CLS[s[0]]):null};
return{FAC2,facStage,TR,MELEE,RANGED,CLS,SK,ATK,SYN,JOINT,WEAK,REL,REACT,FAC,cls,rels:own=>REL.filter(r=>r.m.every(i=>own.includes(i))),facs:own=>FAC.filter(f=>f.ids.filter(i=>own.includes(i)).length>=f.n),syn:own=>{/* 12/21 사용자「초월끼리는 조합이 안 나오게」: 조합 하나에 초월급은 1명까지만 센다 */
  const n={},tr={};own.forEach(i=>{const c=SK[i]&&SK[i][0];if(!c)return;const o=TR.includes(i)?tr:n;o[c]=(o[c]||0)+1});
  const has=(c,k)=>(n[c]||0)+((tr[c]||0)?1:0)>=k;
  return SYN.filter(s=>{const q=s.need[0];
   if(q==='@4'){const A=Object.keys(n);return A.length+(Object.keys(tr).some(c=>!A.includes(c))?1:0)>=4}
   if(q==='@same3')return Object.keys(Object.assign({},n,tr)).some(c=>has(c,3));
   if(q==='@melee'){const nm=MELEE.some(c=>n[c]),nr=RANGED.some(c=>n[c]),am=MELEE.some(c=>n[c]||tr[c]),ar=RANGED.some(c=>n[c]||tr[c]);return(nm&&ar)||(am&&nr)}
   const m={};s.need.forEach(c=>m[c]=(m[c]||0)+1);let def=0,dc=null;for(const c in m){const d=Math.max(0,m[c]-(n[c]||0));def+=d;if(d)dc=c}
   return def===0||(def===1&&(tr[dc]||0)>=1)
  }).map(s=>s.k==='trio'?Object.assign({},s,{same:Object.keys(Object.assign({},n,tr)).filter(c=>has(c,3))}):s)},joints:own=>JOINT_ON?JOINT.filter(j=>j.m.every(i=>own.includes(i))):[]}});
