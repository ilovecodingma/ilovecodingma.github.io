/* 계산기 공통 엔진 (2026-12-30). core 구간은 빌드 검산(node)에서도 그대로 쓴다 */
/*core*/
var F={min:Math.min,max:Math.max,floor:Math.floor,ceil:Math.ceil,round:Math.round,abs:Math.abs,pow:Math.pow,
dmon:function(d,n){var t=new Date(d*864e5),y=t.getUTCFullYear(),m=t.getUTCMonth()+n,l=new Date(Date.UTC(y,m+1,0)).getUTCDate();return Date.UTC(y,m,Math.min(t.getUTCDate(),l))/864e5},
mfull:function(a,b){if(!(b>=a))return 0;var n=Math.floor((b-a)/32);while(F.dmon(a,n+1)<=b)n++;return n}};
var FN=Object.keys(F),FC={};
function ev(e,v){var n=Object.keys(v),k=e+'|'+n.length,f=FC[k];if(!f)f=FC[k]=Function.apply(null,n.concat(FN,['return ('+e+');']));return f.apply(null,n.map(function(x){return v[x]}).concat(FN.map(function(x){return F[x]})))}
function cv(x){x=String(x);if(/^\d{4}-\d\d-\d\d$/.test(x))return Date.UTC(+x.slice(0,4),+x.slice(5,7)-1,+x.slice(8))/864e5;return Number(x.replace(/,/g,''))}
function run(C,vals){var v={};C.inputs.forEach(function(i){v[i.id]=cv(vals&&vals[i.id]!==undefined?vals[i.id]:i.default)});C.steps.forEach(function(s){v[s.id]=ev(s.expr,v)});return v}
function fm(x,f,map){if(map){var t=map[String(Math.round(x*100)/100)];return t===undefined?'-':t}if(!isFinite(x))return '-';var r=Math.round(x*100)/100;
if(f==='won')return Math.round(x).toLocaleString('ko-KR')+'원';if(f==='hours')return r.toLocaleString('ko-KR')+'시간';if(f==='pct')return r.toLocaleString('ko-KR')+'%';if(f==='days')return r.toLocaleString('ko-KR')+'일';if(f==='year')return r+'년';if(f==='months')return r+'개월';if(f==='years')return r+'년';
if(f==='date'){var d=new Date(x*864e5);return d.getUTCFullYear()+'년 '+(d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일'}return r.toLocaleString('ko-KR')}
/*end*/
(function(){
var root=document.getElementById('cc'),cf=document.getElementById('cc-cfg');if(!root||!cf)return;
var C=JSON.parse(cf.textContent),$=function(i){return document.getElementById(i)},used=0;
if(!$('ch-s')){var ps=document.createElement('span');ps.id='ch-s';ps.className='cc-hs';$('ch-v').after(ps)}
function box(id){return root.querySelector('[data-i="'+id+'"]')}
function esc(s){return String(s).replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})}
function kr(n){n=Math.round(n);if(!(n>=10000))return '';var e=Math.floor(n/1e8),m=Math.floor(n%1e8/1e4),r=n%1e4,t='';if(e)t+=e.toLocaleString('ko-KR')+'억 ';if(m)t+=m.toLocaleString('ko-KR')+'만 ';if(r)t+=r.toLocaleString('ko-KR');return t.trim()+'원'}
function comma(e){var o=e.value,p=o.length-(e.selectionStart||0),d=o.replace(/[^\d]/g,'').replace(/^0+(?=\d)/,'').slice(0,13);e.value=d?Number(d).toLocaleString('ko-KR'):'';if(document.activeElement===e){var q=Math.max(0,e.value.length-p);try{e.setSelectionRange(q,q)}catch(x){}}}
function vals(){var o={};root.querySelectorAll('[data-i]').forEach(function(e){o[e.getAttribute('data-i')]=e.value===''?'0':e.value});return o}
function put(o){C.inputs.forEach(function(i){var e=box(i.id);if(!e||o[i.id]===undefined)return;e.value=o[i.id];if(e.hasAttribute('data-won'))comma(e);if(e._sync)e._sync()})}
function txt(t,v){return t.replace(/\{([^{}|]+)(?:\|(\w+))?\}/g,function(_,x,f){return fm(ev(x,v),f||'won')})}
/* 직급·호봉처럼 긴 목록은 두 칸으로 나눈다 */
root.querySelectorAll('select[data-pair]').forEach(function(s){var g=[],m={};[].forEach.call(s.options,function(o){var k=o.text.match(/^(.*\S)\s+(\d+호봉.*)$/);if(!k)return;if(!m[k[1]]){m[k[1]]=[];g.push(k[1])}m[k[1]].push([k[2],o])});if(g.length<2)return;
var w=document.createElement('span'),a=document.createElement('select'),b=document.createElement('select');w.className='cc-two';a.setAttribute('aria-label','직급');b.setAttribute('aria-label','호봉');g.forEach(function(x){a.add(new Option(x,x))});
function fill(sel){b.length=0;m[a.value].forEach(function(x,i){b.add(new Option(x[0],i))});if(sel)b.value=sel;if(b.selectedIndex<0)b.selectedIndex=b.length-1}
function set(){m[a.value][b.selectedIndex][1].selected=true}
s._sync=function(){var o=s.options[s.selectedIndex];g.forEach(function(x){m[x].forEach(function(y,i){if(y[1]===o){a.value=x;fill(String(i))}})})};
a.onchange=function(){var i=b.selectedIndex;fill(String(Math.min(i,m[a.value].length-1)));set()};b.onchange=set;w.appendChild(a);w.appendChild(b);s.hidden=true;s.parentNode.insertBefore(w,s);s._sync()});
function go(){var o=vals(),v;try{v=run(C,o)}catch(x){return}
root.querySelectorAll('[data-show]').forEach(function(e){e.hidden=!ev(e.getAttribute('data-show'),v)});
root.querySelectorAll('[data-kr]').forEach(function(k){var e=box(k.getAttribute('data-kr'));k.textContent=e?kr(cv(e.value)):''});
var H=C.outputs[C.hero],hv=ev(H.expr,v),neg=C.neg&&hv<0,hl=C.neg?C.neg[neg?1:0]:H.label,ht=fm(neg?-hv:hv,H.fmt,H.map);
$('ch-l').textContent=hl;$('ch-v').textContent=ht;$('ch-v').className='cc-hv'+(hv<0&&!H.map?' neg':'');
var s='';(C.say||[]).some(function(x){if(ev(x[0],v)){s=txt(x[1],v);return true}});$('ch-s').textContent=s;$('ch-s').hidden=!s;
var b=$('cbar');b.querySelector('span').textContent=hl;b.querySelector('b').textContent=ht;
$('co').innerHTML=C.outputs.map(function(x,k){if(k===C.hero||x.when&&!ev(x.when,v))return '';return '<div><dt>'+esc(x.label)+'</dt><dd>'+esc(fm(ev(x.expr,v),x.fmt,x.map))+'</dd></div>'}).join('');
$('cs').innerHTML=C.steps.map(function(x){return x.hide?'':'<li><span>'+esc(x.label)+'</span><b>'+esc(fm(v[x.id],x.fmt,x.map))+'</b></li>'}).join('');
(C.live||[]).forEach(function(L,k){var t=$('cl-'+k);if(!t)return;var cur=v[L.over],rows=L.delta?L.delta.map(function(d){var n=Math.round((cur+d)*1e4)/1e4;return n>0?[fm(n,L.fmt),n]:0}).filter(Boolean):L.values.map(function(x){return Array.isArray(x)?x:[fm(x,L.fmt),x]});
t.innerHTML='<table class="xt"><thead><tr><th>'+esc(L.head)+'</th>'+L.cols.map(function(c){return '<th>'+esc(c[0])+'</th>'}).join('')+'</tr></thead><tbody>'+rows.map(function(r){var q={};for(var i in o)q[i]=o[i];q[L.over]=r[1];for(i in L.set||{})q[i]=L.set[i];var w=run(C,q);return '<tr'+(Number(r[1])===cur?' class="on"':'')+'><td>'+esc(r[0])+'</td>'+L.cols.map(function(c){return '<td>'+esc(fm(ev(c[1],w),c[2]||'won',c[3]))+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table>'})}
root.addEventListener('input',function(e){if(e.target.hasAttribute&&e.target.hasAttribute('data-won'))comma(e.target);go();if(!used++)try{window.gtag&&gtag('event','tool_calc',{tool:C.slug})}catch(x){}});
root.addEventListener('change',go);
root.addEventListener('focusin',function(e){if(e.target.tagName==='INPUT'&&e.target.type!=='date')setTimeout(function(){try{e.target.select()}catch(x){}},0)});
root.addEventListener('click',function(e){var c=e.target.closest('[data-add]');if(!c)return;var i=box(c.getAttribute('data-for')),a=Number(c.getAttribute('data-add'));i.value=a?String(cv(i.value||'0')+a):'0';comma(i);go()});
$('cc-reset').onclick=function(){var o={};C.inputs.forEach(function(i){o[i.id]=i.default});put(o);go();history.replaceState(null,'',location.pathname)};
$('cc-share').onclick=function(){var o=vals(),q=C.inputs.map(function(i){return i.id+'='+encodeURIComponent(o[i.id].replace(/,/g,''))}).join('&'),u=location.origin+location.pathname+'#'+q,b=this;history.replaceState(null,'','#'+q);function ok(t){b.textContent=t;setTimeout(function(){b.textContent='결과 주소 복사'},1800)}
if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){ok('복사했습니다')},function(){ok('주소창에서 복사할 수 있습니다')});else ok('주소창에서 복사할 수 있습니다')};
var q={};location.hash.slice(1).split('&').forEach(function(p){var k=p.split('=');if(k[1]!==undefined)try{q[k[0]]=decodeURIComponent(k[1])}catch(x){}});put(q);
go();
if('IntersectionObserver' in window)new IntersectionObserver(function(x){$('cbar').classList.toggle('off',x[0].isIntersecting)}).observe($('ch-v'));
})();
