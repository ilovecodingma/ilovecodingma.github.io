/* 간수장의 기록・칭호の台帳（12/18 案。参考：Karryn's Prison の記録と称号、天下布魔の図鑑と回想）。
   REC＝数える物（get は S を読むだけ）。TITLES＝칭호。1 行足せば 記録の窓・取った時の知らせ・頭の札 に自動で出る。
   need:[REC の鍵, 数]。fx は今は飾り（効果は 案）。 */
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.TITLES3=f()})(typeof self!=='undefined'?self:this,function(){
const dx=k=>S=>Object.values(S.dex||{}).reduce((a,d)=>a+(d[k]||0),0),cn=k=>S=>(S.cntA||{})[k]||0;
const REC={
 met:{nm:'만난 히로인',grp:'모으기',get:S=>Object.values(S.dex||{}).filter(d=>d.in).length},
 in:{nm:'들어온 수',grp:'모으기',get:dx('in')},
 use:{nm:'시식 횟수',grp:'맛보기',get:cn('use')},
 virgin:{nm:'처녀를 뺏은 수',grp:'맛보기',get:cn('virgin')},
 cond:{nm:'조교 횟수',grp:'길들이기',get:cn('cond')},
 fin:{nm:'다 만든 아이',grp:'길들이기',get:cn('fin')},
 meat:{nm:'도축',grp:'쓰기',get:dx('meat')},
 eaten:{nm:'먹이로 준 수',grp:'쓰기',get:dx('eaten')},
 ship:{nm:'출하',grp:'쓰기',get:dx('ship')},
 organ:{nm:'장기 출하',grp:'쓰기',get:dx('organ')},
 mass:{nm:'한꺼번에 처분',grp:'쓰기',get:cn('mass')},
 cook:{nm:'요리',grp:'쓰기',get:cn('cook')},
 win:{nm:'이긴 싸움',grp:'싸우기',get:cn('win')},
 rank:{nm:'작위',grp:'싸우기',get:S=>S.title||0},
};
const TITLES=[
 {id:'first',nm:'부임 첫 승',need:['win',1],desc:'정찰대를 물리쳤다'},
 {id:'war5',nm:'피에 굶주린 간수장',need:['win',5],desc:'싸움 다섯 번을 이겼다'},
 {id:'baron',nm:'남작 사냥꾼',need:['rank',1],desc:'첫 귀족을 꺾고 작위를 얻었다'},
 {id:'taste',nm:'첫 맛',need:['use',1],desc:'처음으로 시식했다'},
 {id:'night',nm:'밤의 간수장',need:['use',20],desc:'스무 번 시식했다'},
 {id:'beast',nm:'쉬지 않는 짐승',need:['use',100],desc:'백 번 시식했다'},
 {id:'vir3',nm:'처녀 사냥꾼',need:['virgin',3],desc:'처녀 셋을 뺏었다'},
 {id:'vir10',nm:'처녀 수집가',need:['virgin',10],desc:'처녀 열을 뺏었다'},
 {id:'cond10',nm:'조련사',need:['cond',10],desc:'조교 열 번'},
 {id:'fin1',nm:'첫 작품',need:['fin',1],desc:'한 아이를 끝까지 만들었다'},
 {id:'fin5',nm:'조련 명인',need:['fin',5],desc:'다섯 아이를 끝까지 만들었다'},
 {id:'meat10',nm:'정육점 주인',need:['meat',10],desc:'열 마리를 도축했다'},
 {id:'meat50',nm:'푸줏간 대가',need:['meat',50],desc:'쉰 마리를 도축했다'},
 {id:'eat10',nm:'마물의 밥 주인',need:['eaten',10],desc:'열 마리를 먹이로 줬다'},
 {id:'ship5',nm:'노예 상인',need:['ship',5],desc:'다섯 마리를 출하했다'},
 {id:'cook10',nm:'지하의 요리장',need:['cook',10],desc:'열 접시를 만들었다'},
 {id:'met10',nm:'수집가',need:['met',10],desc:'히로인 열 명을 만났다'},
 {id:'met30',nm:'도감의 주인',need:['met',30],desc:'히로인 서른 명을 만났다'},
];
return{REC,TITLES}});
