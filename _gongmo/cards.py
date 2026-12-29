# -*- coding: utf-8 -*-
"""암기 카드집: 문제은행 문항으로 카드(앞=문제, 뒤=정답+해설)를 만든다. /exam/cards/ 허브와 /exam/cards/<뱅크id>/ 카드 화면.
외운 카드·헷갈린 카드는 이 브라우저(localStorage)에 남긴다."""
import json, os
from html import escape as E

HERE = os.path.dirname(os.path.abspath(__file__))

CSS = '''<style>
.cd{max-width:760px;margin:0 auto}.cd h1{font-size:24px}.cd .nt{font-size:13px;opacity:.75}
.cd .bar{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.cd button{padding:10px 14px;border-radius:9px;border:1px solid rgba(255,255,255,.28);background:rgba(0,0,0,.2);color:inherit;font:inherit;cursor:pointer}
.cd button.p{border:0;background:linear-gradient(90deg,#6c7bff,#ff5c9a);color:#fff;font-weight:800}
.cd .card{min-height:230px;padding:22px;border:1px solid rgba(108,123,255,.5);border-radius:14px;background:linear-gradient(135deg,rgba(108,123,255,.14),rgba(255,92,154,.10));cursor:pointer}
.cd .card .t{font-size:12px;opacity:.65;margin-bottom:8px}.cd .card .q{font-size:17px;line-height:1.7}.cd .card ol{margin:10px 0 0;padding-left:20px;font-size:14px;opacity:.85}
.cd .card .a{font-size:17px;font-weight:800;color:#ff8fb8}.cd .card .e{margin-top:10px;font-size:14.5px;line-height:1.7;opacity:.92}
.cd .pg{font-size:13px;opacity:.7;margin:10px 0}.cd ul.hl{list-style:none;padding:0}.cd ul.hl li{margin:8px 0}
</style>'''

JS = '''<script>(function(){var el=document.getElementById("cd-data");if(!el)return;var D=JSON.parse(el.textContent),id=D.id,K="cd_"+id,box=document.getElementById("cd-box");
function ld(){try{return JSON.parse(localStorage.getItem(K)||"{}")||{}}catch(e){return{}}}function sv(o){try{localStorage.setItem(K,JSON.stringify(o))}catch(e){}}
var S=ld(),mode="all",order=[],pos=0,open=false;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function build(){var all=D.cards.map(function(_,i){return i});order=mode==="hard"?all.filter(function(i){return S[i]===2}):mode==="todo"?all.filter(function(i){return S[i]!==1}):all;pos=0;open=false;draw()}
function cnt(){var k=0,h=0;for(var i in S){if(S[i]===1)k++;else if(S[i]===2)h++}return"외운 "+k+" · 헷갈림 "+h+" · 전체 "+D.cards.length}
function draw(){document.getElementById("cd-st").textContent=cnt();if(!order.length){box.innerHTML='<div class="card"><div class="q">이 조건에 맞는 카드가 없다. 위에서 다른 걸 골라라.</div></div>';return}
var c=D.cards[order[pos]];var h='<div class="pg">'+(pos+1)+" / "+order.length+" (눌러서 뒤집기)</div><div class=\\"card\\" id=\\"cd-c\\">";
if(!open){h+='<div class="t">문제</div><div class="q">'+esc(c.q)+'</div><ol>'+c.c.map(function(x){return"<li>"+esc(x)+"</li>"}).join("")+"</ol>"}
else{h+='<div class="t">정답</div><div class="a">'+(c.a+1)+"번. "+esc(c.c[c.a])+'</div><div class="e">'+esc(c.e||"")+"</div>"}
h+='</div><div class="bar"><button id="cd-prev">이전</button><button id="cd-hard">헷갈림</button><button class="p" id="cd-ok">외웠다</button><button id="cd-next">다음</button></div>';box.innerHTML=h;
document.getElementById("cd-c").onclick=function(){open=!open;draw()};
document.getElementById("cd-prev").onclick=function(){pos=(pos+order.length-1)%order.length;open=false;draw()};
document.getElementById("cd-next").onclick=function(){pos=(pos+1)%order.length;open=false;draw()};
document.getElementById("cd-ok").onclick=function(){S[order[pos]]=1;sv(S);if(mode==="todo"){order.splice(pos,1);if(pos>=order.length)pos=0}else pos=(pos+1)%order.length;open=false;try{window.jamEv&&jamEv("quiz_graded","card_"+id)}catch(e){}draw()};
document.getElementById("cd-hard").onclick=function(){S[order[pos]]=2;sv(S);pos=(pos+1)%order.length;open=false;draw()}}
document.getElementById("cd-shuf").onclick=function(){for(var i=D.cards.length-1;i>0;i--){}order.sort(function(){return Math.random()-.5});pos=0;open=false;draw()};
[["all","cd-m-all"],["todo","cd-m-todo"],["hard","cd-m-hard"]].forEach(function(m){document.getElementById(m[1]).onclick=function(){mode=m[0];build()}});
build()})();</script>'''


def pages(page, banks):
    urls = []
    hub = ''
    for d in banks:
        cs = [{'q': q['q'], 'c': q['choices'], 'a': q['answer'], 'e': q.get('explain', '')} for q in d['questions'] if not q.get('fig')]
        if len(cs) < 5:
            continue
        data = json.dumps({'id': d['id'], 'cards': cs}, ensure_ascii=False).replace('</', '<' + chr(92) + '/')
        body = (f'<div class="cd"><p class="bc"><a href="/">홈</a> › <a href="/exam/">시험 일정</a> › <a href="/exam/cards/">암기 카드</a> › {E(d["name"])}</p>'
                f'<h1>{E(d["name"])} 암기 카드</h1><p class="nt">문제 {len(cs)}장. 앞면에서 정답을 떠올리고 눌러서 뒤집어라. 외운 카드와 헷갈린 카드는 이 브라우저에만 저장됩니다.</p>'
                '<div class="bar"><button id="cd-m-all">전체</button><button id="cd-m-todo">안 외운 것만</button><button id="cd-m-hard">헷갈린 것만</button><button id="cd-shuf">섞기</button></div>'
                '<p class="nt" id="cd-st"></p><div id="cd-box"></div>'
                f'<p><a href="/exam/bank/{E(d["id"])}/">같은 문제를 시험처럼 풀기 →</a> · <a href="/me/">내 목표 정하기</a></p>'
                '<section class="cd-all"><h2>정답 한눈에 보기 <small>' + str(len(cs)) + '장</small></h2><p class="nt">카드 앞면 질문과 정답만 줄로 모았어. 시험 직전에 훑어보는 용도야.</p><ol class="cd-l">' + ''.join(f'<li><p>{E(c["q"])}</p><p><b>정답</b> {E(c["c"][c["a"]]) if isinstance(c["a"], int) and 0 <= c["a"] < len(c["c"]) else ""}</p></li>' for c in cs) + '</ol></section>'
                f'<script type="application/json" id="cd-data">{data}</script></div>' + CSS + JS)
        page(f'/exam/cards/{d["id"]}/', f'{d["name"]} 암기 카드 — 무료 카드 {len(cs)}장 — 가난한 박과장',
             f'{d["name"]} 문제를 카드로 넘기며 외운다. 외운 카드와 헷갈린 카드를 따로 모아 다시 본다.', body,
             [('홈', '/'), ('시험 일정', '/exam/'), ('암기 카드', '/exam/cards/'), (d['name'], f'/exam/cards/{d["id"]}/')])
        urls.append(f'/exam/cards/{d["id"]}/')
        hub += f'<li><a href="/exam/cards/{E(d["id"])}/"><b>{E(d["name"])}</b></a> <small>카드 {len(cs)}장</small></li>'
    if urls:
        hub = '<ul class="hl">' + hub + '</ul>'
        try:
            T = json.load(open(os.path.join(HERE, 'exam_data', 'taxonomy.json'), encoding='utf-8'))
        except Exception:
            T = []
        have = {d['id']: d for d in banks if f'/exam/cards/{d["id"]}/' in urls}
        li = {d['id']: x for d, x in zip([d for d in banks if d['id'] in have], [None] * len(have))}
        item = lambda b: f'<li><a href="/exam/cards/{E(b)}/"><b>{E(have[b]["name"])}</b></a> <small>카드 {len(have[b]["questions"])}장</small></li>'
        used = set(); grp = ''
        for top in T:
            sub = ''
            for ch in top.get('children', []):
                ids = [b for b in ch.get('bank_ids', []) if b in have and b not in used]
                if ids:
                    used.update(ids); sub += f'<h3>{E(ch["name"])}</h3><ul class="hl">' + ''.join(item(b) for b in ids) + '</ul>'
            if sub:
                grp += f'<h2>{E(top["name"])}</h2>' + sub
        rest = [b for b in have if b not in used]
        if rest:
            grp += '<h2>기타</h2><ul class="hl">' + ''.join(item(b) for b in rest) + '</ul>'
        if grp:
            hub = grp
        body = ('<div class="cd"><p class="bc"><a href="/">홈</a> › <a href="/exam/">시험 일정</a> › 암기 카드</p><h1>암기 카드</h1>'
                '<p class="nt">문제은행 문항을 카드로 넘깁니다. 앞면은 문제, 뒷면은 정답과 풀이. 가입 없이 쓰고, 외운 카드는 이 브라우저에 저장됩니다.</p>'
                f'{hub}</div>' + CSS)
        page('/exam/cards/', '암기 카드 — 시험 문제를 카드로 외우기 — 가난한 박과장', '문제은행 문항을 카드로 넘기며 외운다. 외운 카드·헷갈린 카드를 따로 모아 다시 본다.', body,
             [('홈', '/'), ('시험 일정', '/exam/'), ('암기 카드', '/exam/cards/')])
        urls.append('/exam/cards/')
    return urls
