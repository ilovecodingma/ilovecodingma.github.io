/* 12/21 SD 전투 — 캐릭터별 무기·필살기 표 (정본: D:\majo_data\named_roster_1215.md, genre/heroines.json 복장·소지품, 물語_全ヒロイン.md, cg/x_battle 전투 그림)
   한 줄 = id:[이름, 형(str 힘·agi 속·mag 마=원거리), 오른손 무기, 왼손 무기, 필살기 이름, 색, (연출 갈래 따로 정할 때), (테이머 짐승: cow·wolf), (사거리 따로)]
   무기 종류는 sd.js wMesh() 에, 필살기 연출 갈래(베기·회전·내려치기·화살비·사격·마법)는 무기에서 정해진다(ULTC). */
export const KIT={
 // 네임드
 sakura:['사쿠라','str','sword','','벚꽃 베기',0xf2a6c8],        // BT 그림: 장검
 sena:['세나','agi','rapier','','빙화 난무',0x9fd4ff],            // 氷室: 얼음
 hina:['히나','str','hammer','','젖소 돌진',0xffc94a,'beast','cow'], // 테이머(사용자 12/21). _battle: 큰 망치 + 소
 nana:['나나','agi','dagger','dagger','정령 난무',0x8fe8d4],      // 정령사, _battle: 쌍단검
 shizuku:['시즈쿠','mag','staff','','물의 장막',0x5aa8ff],        // 水無月: 물
 saint:['성녀','mag','cross','','성광',0xffe28a],                 // 은 십자가
 priest:['사제','mag','rosary','','기도의 빛',0xffc4dc,'heal'],  // 기도 → 전원 22% + 기절 풀기          // 나무 묵주
 slayer:['슬레이어','str','sword','','대검 돌격',0x5aa0ff],      // UL1: 푸른 대검 돌진      // 검술 도장
 onmyo:['음양사','mag','talis','','식신 소환',0xff5a4a],          // 式札
 koharu:['코하루','mag','wand','','봄바람',0xffd2a0],
 lieutenant:['클레어','agi','pistol','','일제 사격',0xe8c070],    // 군복 부관
 rin:['검성 린','str','katana','','검신 일섬',0x6aa8ff],          // 剣神
 ninja:['쿠노이치','agi','kunai','kunai','그림자 난무',0xb07aff],
 miko2:['무녀','mag','','bow','파마의 화살비',0xff6a6a],          // 활(유미)과 화살통
 knight:['방패 기사','str','sword','shield','방패 돌진',0xc8d4e0],
 sling:['새총 소녀','agi','sling','','연속 사격',0xff8a3a],
 berserker:['광전사','str','axe2','','광폭 회전',0xff3a3a],       // 양날 전투 도끼
 hero:['국민 용사','str','holy','','성검 해방',0xffe07a],         // 빛나는 성검
 sniper:['저격수 시온','mag','rifle','','헤드샷',0xc9a0ff,'','',640], // 9번째 칸=사거리(기본 원거리 190, 전장 폭 1000)       // 라이플
 misaki:['교관 미사키','str','baton','','특훈 지도',0xf0f0f0],    // 교관, 호루라기
 ayame:['零式 아야메','str','','','파쇄권',0xd070ff,'smash'],      // UL1: 맨주먹 타격·바닥 깨짐(육체파, 마법 없음)               // 맨손 초능력
 mecha_y:['킨조 아이리','mag','cannon','','레일건',0xffd23a],
 mecha_r:['모미지 카렌','str','mblade','','플라즈마 블레이드',0xff3a3a],
 mecha_b:['아오이 시온','agi','mblade','mblade','쌍검 돌격',0x3a8aff],
 mecha_o:['타치바나 미카','mag','cannon','','미사일 일제사격',0xff9a2a],
 // 범용
 generic:['범용 일반 1','agi','dagger','','연속 찌르기',0xd8e0ea],
 generic_b:['범용 일반 2','agi','dagger','','연속 찌르기',0xd8e0ea],
 generic_c:['범용 일반 3','str','sword','','내려 베기',0xd8e0ea],
 generic_h:['범용 일반 4','str','sword','','내려 베기',0xd8e0ea],
 generic_m:['범용 중급 1','str','club','','내려치기',0xe0c090],
 generic_m2:['범용 중급 2','str','club','','내려치기',0xe0c090],
 generic_m3:['범용 중급 3','mag','wand','','마력탄',0xa0c8ff],
 generic_s:['범용 고급 1','mag','staff','','마력 폭발',0xb0a0ff],
 generic_s2:['범용 고급 2','mag','staff','','마력 폭발',0xb0a0ff],
 generic_s3:['범용 고급 3','mag','staff','','마력 폭발',0xb0a0ff],
 nurse:['간호사','mag','pistol','','회복진',0x7aff9a,'heal'],     // UL1: 두 팔 올려 초록 회복진 → 아군 전원 30% 회복
 researcher:['연구원','mag','board','','분석 폭발',0x7ae0ff],
 doctor:['의사','mag','scalpel','','재생 시술',0xb070ff,'heal'], // UL1: 손바닥 보라 섬광 → 가장 다친 아군 60% + 전원 10%
 // 프리(하청·알바)
 cleaner:['던전 청소부','str','mop','','대청소',0xb070ff],     // UL1: 보라 밀대
 errand:['심부름꾼','agi','knife','','배달 완료',0xe0e0e0],
 bait:['미끼꾼','agi','knife','','도발',0xffb0a0],
 porter:['짐꾼','str','club','','짐 내던지기',0xc8a070],
 carver:['해체사','agi','cleaver','knife','해체',0xff6a5a],
 subject:['치험 알바','str','','','약물 폭주',0xc0e0ff],
 intern:['인턴','mag','book','','교본 낭독',0x8ab4ff],
 scout:['정찰','str','pole','','장대 휘두르기',0xc8b080],
 streamer:['스트리머','agi','stick','','생방송 플래시',0xff6ad0],
 reporter:['기자','mag','camera','','특종 플래시',0xffffff],
 debtor:['채무자','str','','','빚더미 몸빵',0xd0d0d0],
 indie:['무소속 헌터','agi','sword','','속도 베기',0xd8e4f0],
 looter:['전리품 줍기','str','club','','자루 휘두르기',0xb8a070],
 medic:['응급 하청','mag','pistol','','응급 처치',0xffe060,'heal'], // UL1: 무릎 꿇고 바닥 짚어 노란 빛기둥 → 전원 20% + 기절 풀기
 mapper:['지도 작성','mag','board','','측량',0xe0d090],
 trapper:['함정 밟기','agi','knife','','함정 발동',0xd0a060],
 cook:['취사 일당','str','ladle','pot','국자 강타',0xffd040],   // UL1: 노란 국자
 sweeper:['오물 처리','str','shovel','','삽질',0xc8b040],
 tamer:['먹이 견습','agi','whip','','사역마 돌격',0xd07050,'beast','wolf'], // 魔物使い見習い
 runner:['게이트 전령','agi','','','질주 차기',0xff5a5a],
 healer_f:['F급 힐러','mag','staff','','싸구려 축복',0xfff0b0,'heal'], // 플라스틱 지팡이 → 전원 12%
 archer_f:['F급 궁수','mag','','bow','마지막 세 발',0x9ad080],
 tank_f:['F급 몸빵','str','club','shield','몸통 박치기',0xc0a080],
 washer:['장비 세척','str','brush','','박박 문지르기',0x80c8ff],
 digger:['채굴 일용직','str','pick','','곡괭이질',0xd0a060],
 sorter:['시체 분류','mag','board','','분류 완료',0xc0c0c0],
 lamp:['조명 들기','mag','lantern','','섬광',0xfff4a0],
 runaway_h:['무등록 헌터','agi','knife','','막찌르기',0xc0c0c0],
 gambler:['빚쟁이','mag','cards','','올인',0xffd040],
 trainee_f:['낙제생','str','bokken','','연습 베기',0xe0c890],
 toy_s:['휴게실 비품','mag','','','응원 파티',0xffc0d0],
 toy_s2:['레이드 알바','agi','pistol','','조명탄 일제사격',0xffc0d0],
 gymnast:['체조선수','agi','','','회전 차기',0xff9ad0,'spin'],
 warden:['간수장','str','','','',0xffd040]
};
