/* 12/18 開始直後の戦い（本編 ui_v3_t.js）だけ出る手引き。本編が sessionStorage majo_war に {tut:1} を置いた時だけ動く。戦いの中身には触らない。 */
(function(){let M=null;try{M=JSON.parse(sessionStorage.getItem('majo_war')||'null')}catch(e){}if(!M||!M.tut)return;
 const troop=/troop\.html/.test(location.pathname),box=document.createElement('div');
 box.style.cssText='position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:50;max-width:560px;padding:10px 16px;background:#140e0ae6;border:1px solid #c9a24a;color:#f1e4c8;font:13px/1.6 "Malgun Gothic",sans-serif;text-align:center;pointer-events:none;box-shadow:0 6px 20px #0008';
 document.body.appendChild(box);const say=(t,s)=>{box.innerHTML=`<b style="color:#f5d98a;letter-spacing:.06em">${t}</b><br>${s}`};
 const $=s=>document.querySelector(s);
 if(troop){say('첫 싸움 ① 부대전','아래에서 <b>진형</b>을 고르고 <b>「개전」</b>. 고블린 본대가 정찰대와 부딪친다');
  let st=0;setInterval(()=>{const dep=$('#dep'),res=$('#res');
   if(st<1&&dep&&!dep.classList.contains('on')){st=1;say('싸우는 중','<b>내 부대</b>를 누르고 → <b>적이나 땅</b>을 누르면 그쪽으로 보낸다. 가만히 둬도 이긴다')}
   if(st<2&&res&&res.className){st=2;say('부대전 승리','이어서 <b>별동대전</b> — 간수장과 히로인이 적장과 싸운다')}},300)}
 else{say('첫 싸움 ② 별동대전','아래 <b>초상</b>을 누르면 <b>필살기</b>. 위의 막대 = 적장 체력. 0이 되면 이긴다');
  let st=0;setInterval(()=>{const res=$('#res');if(st<1&&res&&res.className){st=1;say('승리','<b>「던전으로」</b> — 정찰대가 끌고 온 헌터들을 빼앗아 <b>신체검사</b>한다')}},300)}
})();
