/* 特性の台帳（12/18 企画_行為の台帳_調教・特性.md §5・企画_特性.md §2〜§3）
   特性を 1 つ足す＝ここに 1 行。kind＝body 体／con 体質／temper 気質／bg 経歴／after 後付け／finish 仕上げ
   born＝入荷の時の抽選に入る／hide＝入荷の時は隠れる（身体検査で見える）／when＝後付けの条件（満たす間だけ付く）／fx＝効きの一行（札のホバー）
   効きの数式は core の各所（値段・伸び・戦闘）。ここは「何という札で・どう付き・何に効くと見せるか」。 */
(function(root){
const TRAITS=[
 {id:'살집',kind:'body',born:1,fx:'고기 · 요리 양 +20%',src:'既 特性§2'},
 {id:'가녀림',kind:'body',born:1,fx:'민첩 +5% · 고기 −10%',src:'既'},
 {id:'거유',kind:'body',born:1,fx:'가슴 개발 +25% · 연회 · 접대 +10%',src:'既'},
 {id:'소형',kind:'body',born:1,fx:'트렁크 포장 손쉬움 · 체력 상한 −10',src:'既'},
 {id:'장신',kind:'body',born:1,fx:'전열 피해 −5%',src:'既'},
 {id:'튼튼',kind:'con',born:1,hide:1,fx:'내구 소모 −20%',src:'既'},
 {id:'허약',kind:'con',born:1,hide:1,fx:'내구 소모 +20%',src:'既'},
 {id:'다산',kind:'con',born:1,hide:1,fx:'교배 · 묘상 결과 +',src:'既'},
 {id:'엄살',kind:'con',born:1,hide:1,fx:'복종 상승 +30% · 내구 소모 +10%',src:'既'},
 {id:'고마나',kind:'con',born:1,hide:1,fx:'마력 +20% · 엑기스 · 제련 +20%',src:'既'},
 {id:'순종',kind:'temper',hide:1,fx:'복종 상승 ×1.3',src:'既'},
 {id:'반항',kind:'temper',hide:1,fx:'복종 상승 ×0.7',src:'既'},
 {id:'울보',kind:'temper',hide:1,fx:'공포 상승 ×1.5',src:'既'},
 {id:'꿋꿋',kind:'temper',hide:1,fx:'공포 상승 ×0.5 · 수치 벗기기로 사라진다',src:'既'},
 {id:'무지',kind:'temper',hide:1,fx:'교양 ×0.5 · 협회 증오 절반',src:'既'},
 {id:'총명',kind:'temper',hide:1,fx:'교양 ×1.5 · 복종 50 미만에 지능 80 넘으면 탈주를 꾸민다',src:'既'},
 {id:'처녀',kind:'bg',fx:'경매 · 연회 · 접대 · 상납 + · 질 개발이나 대여로 사라진다',src:'既'},
 {id:'유명인',kind:'bg',fx:'경매 · 전시 +30% · 이름 빼앗기로 옅어진다',src:'既'},
 {id:'명기·입',kind:'after',when:u=>u.part.mouth>=100,fx:'연회 · 접대 ×1.5 · 마왕 +10',src:'既 部位100'},
 {id:'명기·가슴',kind:'after',when:u=>u.part.breast>=100,fx:'연회 · 접대 ×1.5 · 마왕 +10',src:'既'},
 {id:'명기·질',kind:'after',when:u=>u.part.vag>=100,fx:'연회 · 접대 ×1.5 · 마왕 +10',src:'既'},
 {id:'명기·항문',kind:'after',when:u=>u.part.anal>=100,fx:'연회 · 접대 ×1.5 · 마왕 +10',src:'既'},
 {id:'얀데레',kind:'after',when:u=>!!u.yan,fx:'쇼 수입 ×2 · 쇼용 출하 웃돈',src:'確 12/22（同室の子を殺した）'},
 {id:'텅 빔',kind:'after',when:u=>u.empty||u.int<=9,fx:'싸우지 못하고 말하지 않는다 · 가축지기 · 여왕은 반긴다',src:'既'},
 {id:'천치',kind:'after',when:u=>/^천치/.test(u.mindT||''),fx:'머리가 돌아오지 않는다 · 감정은 남아 있다 · 찾는 손님이 따로 있다',src:'案 12/21 체 엔진'},
 {id:'절대복종',kind:'after',when:u=>!(u.empty||u.int<=9)&&u.obe>=80,fx:'달아나지 않는다 · 명령 하나로 처분',src:'既'},
 {id:'충견',kind:'after',when:u=>u.loyal,fx:'방패 대신 · 지면 돌아온다 +15%',src:'既'},
 {id:'흠집',kind:'after',when:u=>u.dur<50,fx:'값 − · 체력 훈련으로 지워진다',src:'既'},
 {id:'물림',kind:'after',when:u=>u.used,fx:'마왕 −30 · 값은 부위 개발로 되찾는다',src:'既'},
 {id:'따름',kind:'after',when:u=>u.aff>=60,fx:'전투력 × · 귀환률 +',src:'既'},
 {id:'번호',kind:'after',when:u=>u.noname,fx:'이름을 빼앗겼다 · 호감 상승 절반',src:'既'},
 {id:'단련된 몸',kind:'after',fx:'근력 상한 +',src:'既'},
 {id:'귀환자',kind:'after',fx:'호감 + · 내구 −30 · 지능 −10',src:'既'},
 {id:'늑대의 냄새',kind:'after',fx:'마물 · 시설장이 손대지 않는다 · 선물 +10',src:'既'},
 {id:'예기',kind:'finish',fin:'courtesan',fx:'협회 접대 ×1.5 · 사고 없음',src:'案 12/18'},
 {id:'애완',kind:'finish',fin:'pet',fx:'마족 귀족이 원한다',src:'案 12/18'},
 {id:'신부',kind:'finish',fin:'beast',fx:'교배 쇼의 주인공',src:'案 12/18'},
 {id:'교살 인형',kind:'finish',fin:'choke',fx:'교살 쇼 — 협회가 비싸게 산다',src:'案 12/18'},
 {id:'박제감',kind:'finish',fin:'stuffed',fx:'흠 없는 몸 — 귀족의 수집실',src:'案 12/18'},
 {id:'투사',kind:'finish',fin:'gladiator',fx:'투기장 · 별동대 전력',src:'案 12/18'}
];
root.TRAITS=TRAITS;if(typeof module!=='undefined'&&module.exports)module.exports=TRAITS;
})(typeof window!=='undefined'?window:globalThis);
