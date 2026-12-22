/* 12/22 움짤 붙이기: data/live_index.js 의 window.LIVE={id:[code…]} 에 있는 장면만, 크게 보이는 그림을 정지본 대신 움직이는 webp 로 바꾼다.
   작은 썸네일(폭 260 미만)은 그대로 둔다. 끄기: localStorage.majo_live='0' */
(function(){const L=window.LIVE||{},RX=/(cg\/)([^\/]+)\/([^\/.?]+)\.webp(\?[^"')]*)?$/;if(!Object.keys(L).length)return;
 const on=()=>localStorage.getItem('majo_live')!=='0';
 function fix(im){if(im.dataset.lv||!on())return;const m=RX.exec(im.getAttribute('src')||'');if(!m)return;const a=L[m[2]];if(!a||a.indexOf(m[3])<0)return;
  const go=()=>{if(im.dataset.lv)return;const w=im.getBoundingClientRect().width;if(w&&w<260)return;im.dataset.lv=1;im.dataset.still=im.getAttribute('src');im.src=m[1]+m[2]+'/'+m[3]+'.live.webp'+(m[4]||'');im.onerror=()=>{im.onerror=null;im.src=im.dataset.still}};
  im.complete?go():im.addEventListener('load',go,{once:true})}
 const scan=r=>{(r.querySelectorAll?r.querySelectorAll('img'):[]).forEach(fix);if(r.tagName==='IMG')fix(r)};
 window.liveScan=()=>scan(document);
 new MutationObserver(ms=>ms.forEach(m=>{m.addedNodes.forEach(n=>n.nodeType===1&&scan(n));if(m.type==='attributes'&&m.target.tagName==='IMG'&&!/\.live\.webp/.test(m.target.getAttribute('src')||'')){delete m.target.dataset.lv;fix(m.target)}})).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
 scan(document)})();
