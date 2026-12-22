/* 12/22 움짤 붙이기 v2 (「움짤들로 써」): data/live_index.js 의 window.LIVE={폴더:[code…]} 에 있는 장면이면
   정지 그림 대신 cg_live/<폴더>/<code>.webp (움직이는 webp) 를 건다.
   - 움직이는 자리: 장면(컷)·창의 왼쪽 큰 그림·감옥에서 고른 아이·숙소의 선 모습·암시장 매물, 그리고 폭 170 이상으로 보이는 그림.
   - 던전 화면의 감방 그림도 움직인다. 그 밖의 작은 명단 카드는 정지 그대로(큰 그림 말고는 한 화면에 MAXN 장까지).
   - 배경으로 그린 그림은 BGSEL(암시장 판매 창의 두 장)만.
   - 못 읽으면 정지 그림으로 돌아간다. 끄기: localStorage.majo_live='0' (메뉴 → 움짤) */
(function(){const L=window.LIVE||{},DIR=window.LIVEDIR||'cg_live/',RX=/(?:^|\/)cg\/([^\/]+)\/([^\/.?]+)\.webp(\?[^"')]*)?$/;
 const K=Object.keys(L);if(!K.length){window.liveOn=()=>false;window.liveSet=()=>{};window.liveN=()=>0;return}
 const SET={};K.forEach(k=>SET[k]=new Set(L[k]));
 const ALWAYS='.f3L>img,.r3L>img,.rmL>img,.ci>img,.si>img,.hpL>img,.drp>img,.mcs.big .mc>img',SMALL='.cells .cell>img',MIN=170,MAXN=12,OK=new Set(),BAD=new Set();
 const on=()=>localStorage.getItem('majo_live')!=='0';
 const cnt=()=>document.querySelectorAll('img[data-lv="2"]').length;
 function url(im){const src=im.getAttribute('src')||'';if(src.indexOf(DIR)===0||src.indexOf('/'+DIR)>=0)return null;const m=RX.exec(src);if(!m)return null;const s=SET[m[1]]||SET[m[1].replace(/^x_/,'_')];if(!s||!s.has(m[2]))return null;return DIR+m[1]+'/'+m[2]+'.webp'+(m[3]||'')}
 function swap(im,u,sm){if(im.dataset.lv)return;im.dataset.lv=sm?2:1;im.dataset.still=im.getAttribute('src');im.onerror=()=>{im.onerror=null;BAD.add(u);OK.delete(u);const s=im.dataset.still;delete im.dataset.lv;im.dataset.lvx=1;if(s)im.src=s};im.addEventListener('load',()=>{if(im.dataset.lv)OK.add(u)},{once:true});im.src=u}
 function fix(im){if(im.dataset.lv||im.dataset.lvx||!on())return;const u=url(im);if(!u||BAD.has(u))return;const al=im.matches(ALWAYS);
  if(OK.has(u)&&(al||im.matches(SMALL))){if(al)swap(im,u);else if(cnt()<MAXN)swap(im,u,1);return}   /* 이미 한 번 읽은 움짤은 다시 그릴 때 정지 그림을 거치지 않는다 */
  const go=()=>{if(im.dataset.lv||!im.isConnected||!on())return;if(al){swap(im,u);return}if(!im.matches(SMALL)){const w=im.getBoundingClientRect().width;if(!w||w<MIN)return}if(cnt()>=MAXN)return;swap(im,u,1)};
  im.complete&&im.naturalWidth?go():im.addEventListener('load',go,{once:true})}
 /* 배경으로 그린 큰 그림(암시장 판매 창의 두 장)도 움직인다 */
 const BGSEL='.bmi',BRX=/url\(["']?(?:[^"')]*\/)?cg\/([^\/]+)\/([^\/.?"')]+)\.webp(\?[^"')]*)?["']?\)/;
 function fixbg(el){if(el.dataset.lv||el.dataset.lvx||!on())return;const m=BRX.exec(el.style.backgroundImage||'');if(!m)return;const st=SET[m[1]]||SET[m[1].replace(/^x_/,'_')];if(!st||!st.has(m[2]))return;const u=DIR+m[1]+'/'+m[2]+'.webp'+(m[3]||'');if(BAD.has(u))return;
  const set=()=>{if(!el.isConnected||el.dataset.lv||!on())return;el.dataset.lv=1;el.dataset.still=el.style.backgroundImage;el.style.backgroundImage='url("'+u+'")'};
  if(OK.has(u)){set();return}const im=new Image();im.onload=()=>{OK.add(u);set()};im.onerror=()=>{BAD.add(u);el.dataset.lvx=1};im.src=u}
 const scan=r=>{if(r.tagName==='IMG')fix(r);else if(r.querySelectorAll){r.querySelectorAll('img').forEach(fix);if(r.matches&&r.matches(BGSEL))fixbg(r);r.querySelectorAll(BGSEL).forEach(fixbg)}};
 window.liveScan=()=>scan(document);window.liveOn=on;window.liveN=()=>document.querySelectorAll('img[data-lv]').length;
 window.liveSet=v=>{try{localStorage.setItem('majo_live',v?'1':'0')}catch(e){}if(v)scan(document);else{document.querySelectorAll('img[data-lv]').forEach(im=>{const s=im.dataset.still;im.onerror=null;delete im.dataset.lv;if(s)im.src=s});document.querySelectorAll(BGSEL+'[data-lv]').forEach(el=>{const s=el.dataset.still;delete el.dataset.lv;if(s)el.style.backgroundImage=s})}};
 new MutationObserver(ms=>ms.forEach(m=>{if(m.type==='attributes'){const t=m.target;if(t.tagName==='IMG'&&(t.getAttribute('src')||'').indexOf(DIR)<0){if(t.dataset.lv){delete t.dataset.lv;delete t.dataset.lvx}if(!t.dataset.lvx)fix(t)}}else m.addedNodes.forEach(n=>n.nodeType===1&&scan(n))})).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
 scan(document)})();
