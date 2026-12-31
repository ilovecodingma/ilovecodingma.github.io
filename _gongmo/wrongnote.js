/* 오답 노트: 문항 글로 만든 열쇠로 기억한다(문항 순서가 바뀌어도 안전). 로그인하면 /api/wrong 으로 계정에 저장한다. */
(function(){var el=document.getElementById('bk-data');if(!el)return;var D=JSON.parse(el.textContent),Q=D.questions,API='https://jupjup-api.sung2011103.workers.dev';
var NK='bk_note_'+D.id,OK='bk_wrong_'+D.id,DAY=86400,GAP=3,NEXT=[0,1,3,7,14,30],N={},tk='',ready=false,timer=0,dirty=false;
function now(){return Math.floor(Date.now()/1000)}
function hash(s){var a=0xdeadbeef,b=0x41c6ce57;for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return (4294967296*(2097151&b)+(a>>>0)).toString(36)}
var seen={},KEY=Q.map(function(q){var h=hash(String(q.q).replace(/\s+/g,' ').trim());seen[h]=(seen[h]||0)+1;return seen[h]>1?h+'_'+seen[h]:h});
function read(){try{return JSON.parse(localStorage.getItem(NK)||'{}')||{}}catch(e){return{}}}
function write(){try{localStorage.setItem(NK,JSON.stringify(N))}catch(e){}}
function merge(o){var ch=false;Object.keys(o||{}).forEach(function(k){var a=N[k],b=o[k];if(b&&typeof b.t==='number'&&(!a||b.t>a.t)){N[k]=b;ch=true}});return ch}
try{tk=localStorage.getItem('jupjup_tok')||''}catch(e){}
var AK=NK,anon=null;if(tk)NK+='_'+hash(tk);   /* 한 기기를 여럿이 쓸 때 섞이지 않게 로그인마다 따로 둔다 */
N=read();if(tk){try{anon=JSON.parse(localStorage.getItem(AK)||'null')}catch(e){}if(anon){merge(anon);write()}}
/* 예전 기록(문항 번호 목록)을 한 번만 옮긴다. SQLD는 문항이 통째로 바뀌어 옮기지 않는다. */
try{var od=JSON.parse(localStorage.getItem(OK)||'null');if(od){if(D.id!=='sqld-basic')od.forEach(function(i){if(KEY[i]&&!N[KEY[i]])N[KEY[i]]={m:1,s:0,t:now(),d:0}});localStorage.removeItem(OK);write();dirty=od.length>0}}catch(e){}
function push(leave){clearTimeout(timer);if(!tk||!dirty||!ready)return;dirty=false;try{fetch(API+'/api/wrong',{method:'POST',keepalive:!!leave,headers:{'Content-Type':'application/json',Authorization:'Bearer '+tk},body:JSON.stringify({bank:D.id,data:N})}).then(function(r){if(!r.ok)dirty=true;else if(anon){anon=null;try{localStorage.removeItem(AK)}catch(e){}}}).catch(function(){dirty=true})}catch(e){dirty=true}}
function save(){write();dirty=true;clearTimeout(timer);timer=setTimeout(push,8000);draw()}
function ids(f){var r=[];KEY.forEach(function(k,i){if(N[k]&&(!f||f(N[k])))r.push(i)});return r}
var W=window.WN={list:function(){return ids()},due:function(){return ids(function(x){return x.d<=now()})},open:function(){return ids(function(x){return x.s<3})},logged:function(){return !!tk},
note:function(i,good){var k=KEY[i],x=N[k];if(!k)return;if(good){if(!x)return;x.s++;x.d=now()+NEXT[Math.min(x.s,5)]*DAY}else{x=N[k]=x||{m:0,s:0};x.m++;x.s=0;x.d=0}x.t=Math.max(now(),(x.t||0)+1);save()}};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var root=document.querySelector('.bk'),h1=root&&root.querySelector('h1');if(!h1)return;
var box=document.createElement('section');box.id='bk-note';box.hidden=true;h1.parentNode.insertBefore(box,h1.nextSibling);
var playing=false,queue=[],cnt=0,good=0;
function draw(){if(playing)return;var a=W.list(),d=W.due(),o=W.open();box.hidden=!a.length;if(!a.length)return;
box.innerHTML='<h2>내 오답 노트</h2><p>틀렸던 문제 '+a.length+'개 · 다시 볼 때가 된 문제 '+d.length+'개 · 세 번 이어 맞힌 문제 '+(a.length-o.length)+'개</p><div class="bar"><button type="button" class="go">틀린 문제 계속 풀기</button></div><p class="nt">'+(tk?'계정에 저장되어 다른 기기에서도 이어서 풀 수 있습니다.':'이 브라우저에만 저장됩니다. 가입하면 다른 기기에서도 이어서 풀 수 있습니다.')+'</p>';
box.querySelector('.go').onclick=start}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function start(){var d=W.due(),o=W.open().filter(function(i){return d.indexOf(i)<0}),r=W.list().filter(function(i){return d.indexOf(i)<0&&o.indexOf(i)<0});queue=shuffle(d).concat(shuffle(o),shuffle(r));if(!queue.length)return;playing=true;cnt=0;good=0;next()}
function stop(){playing=false;push();draw();box.scrollIntoView()}
function next(){var i=queue.shift(),q=Q[i],x=N[KEY[i]]||{m:0,s:0};
box.innerHTML='<div class="tapbar"><span>'+cnt+'문제 풀이 · 맞힘 '+good+'</span><button type="button">그만하기</button></div><div class="bk-all tap"><div class="q"><p>'+esc(q.q)+'</p>'+(q.fig?'<div class="fig">'+q.fig+'</div>':'')+'<ol class="c">'+q.choices.map(function(c){return '<li tabindex="0" role="button">'+esc(c)+'</li>'}).join('')+'</ol><p class="nt">지금까지 '+x.m+'번 틀림 · 이어서 '+x.s+'번 맞힘</p></div></div>';
box.querySelector('.tapbar button').onclick=stop;var ol=box.querySelector('ol'),L=[].slice.call(ol.children),fin=false;
function pick(v){if(fin)return;fin=true;var ok=v===q.answer;cnt++;if(ok)good++;W.note(i,ok);if(ok)queue.push(i);else queue.splice(Math.min(GAP,queue.length),0,i);
ol.classList.add('done');L.forEach(function(l,k){l.removeAttribute('tabindex');if(k===q.answer)l.classList.add('ans');else if(k===v)l.classList.add('wr')});
box.querySelector('.tapbar span').textContent=cnt+'문제 풀이 · 맞힘 '+good;
var c=box.querySelector('.q'),r=document.createElement('div');r.innerHTML='<p class="vd" role="status">'+(ok?'정답입니다':'오답입니다. 정답은 '+(q.answer+1)+'번입니다. 잠시 뒤에 다시 나옵니다.')+'</p><p class="exp">'+esc(q.explain||'')+'</p><div class="bar"><button type="button" class="nx">다음 문제</button></div>';c.appendChild(r);var b=r.querySelector('.nx');b.onclick=function(){next();box.scrollIntoView()};b.focus({preventScroll:true})}
L.forEach(function(l,k){l.onclick=function(){pick(k)};l.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(k)}}})}
window.addEventListener('pagehide',function(){push(true)});document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')push(true)});
draw();
if(tk){fetch(API+'/api/wrong?bank='+encodeURIComponent(D.id),{headers:{Authorization:'Bearer '+tk}}).then(function(r){if(r.status===401){tk='';draw();return null}return r.ok?r.json():null}).then(function(m){if(!m)return;ready=true;var sv=m.data||{},need=Object.keys(N).some(function(k){return !sv[k]||N[k].t>sv[k].t});if(merge(sv))write();if(need){dirty=true;push()}draw();if(location.hash==='#note')start()}).catch(function(){})}
else if(location.hash==='#note')start()})();
