# -*- coding: utf-8 -*-
"""웹게임 허브 /games/ 와 게임별 플레이 페이지 /games/<slug>/ 생성 (2026-12-18).
게임 파일은 games/<slug>/g/ 에 정적으로 들어 있고(외부 광고 SDK 없음, platform.js 기본 모드), 이 모듈은 사이트 공통 틀(page)로 감싼 안내 페이지만 만든다.
build.py 에서 build_games(page, ROOT, urls) 한 줄로 호출. 게임 폴더는 지우거나 고치지 않는다."""
import html, json, os

E = html.escape

# slug, 이름, 이모지, 장르, 한 줄 소개, 조작법 목록, 화면 비율(p=세로, w=가로), 자세한 소개
GAMES = [
    dict(slug='lemon-stand-tycoon', name='레모네이드 노점 타이쿤', en='Lemon Stand Tycoon', em='🍋', genre='방치형 · 타이쿤',
         one='느긋한 카피바라 점장과 레몬 노점 하나를 달 로켓까지 가는 레몬 제국으로 키우는 방치형 타이쿤.',
         how=['큼직한 레몬을 탭하면 즙이 짜여 주전자에 모이고, 가득 차면 코인이 쏟아져요.', '코인으로 건물과 직원을 사서 자동 수입을 늘려요.', '창을 닫아 둬도 수입이 쌓이고, 기록은 이 기기에 자동 저장돼요.'], fmt='p',
         more='연속으로 탭할수록 소리 음계가 올라가는 「쭈욱 짜기」 손맛이 핵심이에요. 노점에서 시작해 공장, 로켓까지 단계마다 건물이 바뀌는 모습을 보는 재미가 있어요.'),
    dict(slug='pocket-farm', name='포켓 팜', en='Pocket Farm', em='🌾', genre='방치형 · 농장',
         one='누더기 허수아비 패치의 조각보 농장에서 손가락으로 쓱 훑어 심고 뽑는 방치형 농장.',
         how=['밭 위로 손가락(마우스)을 쭉 끌면 지나간 칸마다 작물이 심어져요.', '익은 작물을 쓱 훑으면 뽑혀 올라 돈이 돼요. 연속으로 뽑으면 콤보가 올라가요.', '번 돈으로 8가지 작물과 도우미를 늘려요.'], fmt='p',
         more='작물이 자라는 시간 동안 다른 일을 해도 돼요. 가볍게 켜 두고 틈틈이 수확하기 좋은 게임이에요.'),
    dict(slug='plastic-swarm', name='플라스틱 스웜', en='Plastic Swarm', em='🧸', genre='슈팅 · 서바이벌',
         one='네온 장난감 병정이 되어 장난감 상자 안으로 몰려드는 플라스틱 몹 떼를 쏘며 10분을 버티는 1인칭 서바이버 슈터.',
         how=['PC: WASD 로 이동, 마우스로 조준하고 클릭으로 사격해요. 화면을 한 번 클릭하면 마우스가 고정돼요.', '모바일: 왼쪽 화면은 이동, 오른쪽 화면은 시점 조작이에요. 가로 화면이 편해요.', '쓰러뜨린 몹에게서 나온 경험치로 무기를 고르며 10분을 버텨요.'], fmt='w',
         more='장난감 방을 배경으로 한 3D 서바이버 게임이에요. 사양이 낮은 기기에서는 화질이 자동으로 낮아져요.'),
    dict(slug='snack-heist-defense', name='간식 도둑 디펜스', en='Snack Heist Defense', em='🍕', genre='머지 · 디펜스',
         one='복면 쓴 간식 친구들을 합쳐 타워로 키워, 간식 창고를 노리는 개미·비둘기·쥐 떼를 막는 머지 디펜스.',
         how=['코인으로 간식 타워를 소환해 3x5 칸에 놓아요.', '같은 간식을 같은 레벨끼리 끌어다 합치면 한 단계 강해져요.', '5웨이브마다 보스가 나와요. 웨이브 사이에 카드를 골라 강해져요.'], fmt='p',
         more='피자는 광역, 타코는 연사, 도넛은 감속처럼 간식마다 역할이 달라요. 어떤 조합을 만들지 고민하는 재미가 있어요.'),
    dict(slug='popcorn-panic', name='팝콘 패닉', en='Popcorn Panic', em='🍿', genre='방치형 · 클리커',
         one='톡톡 눌러 팝콘을 터뜨리고 업그레이드를 사서 솥이 넘칠 때까지 키우는 가벼운 클리커.',
         how=['화면을 탭해서 팝콘을 터뜨려요.', '모은 팝콘으로 자동 터뜨리기와 큰 터뜨리기를 업그레이드해요.', '가끔 나오는 황금 팝콘을 잡으면 보너스를 받아요.'], fmt='p',
         more='한 판이 짧아서 잠깐 시간 날 때 하기 좋아요. 테마 색을 바꾸는 꾸미기도 있어요.'),
    dict(slug='magnet-mayhem', name='마그넷 메이헴', en='Magnet Mayhem', em='🧲', genre='아케이드 · 수집',
         one='자석을 끌고 다니며 고철 처리장의 잡동사니를 전부 빨아들이는 아케이드 게임.',
         how=['손가락(마우스)을 끌어 자석을 움직여요.', '가까이 가면 고철이 딸려 와요. 많이 모을수록 점수가 올라가요.', '모은 점수로 자석 성능을 업그레이드해요.'], fmt='p',
         more='끌어당기는 소리와 쌓이는 숫자가 시원한 게임이에요.'),
    dict(slug='peg-party', name='페그 파티', en='Peg Party', em='🎱', genre='방치형 · 핀볼',
         one='공을 떨어뜨려 핀에 튕기며 점수 칸에 넣는 파친코풍 캐주얼 게임.',
         how=['화면을 탭해서 위에서 공을 떨어뜨려요.', '공이 핀에 튕겨 아래 칸에 들어가면 코인을 받아요.', '코인으로 공을 늘리고 점수 배율을 올려요.'], fmt='p',
         more='어디로 떨어질지 모르는 두근거림이 있어요. 업그레이드를 사면 한 번에 쏟아지는 공이 늘어요.'),
    dict(slug='sinkhole-sweep', name='싱크홀 스윕', en='Sinkhole Sweep', em='🕳️', genre='아케이드 · 성장',
         one='장난감 상자 같은 도시에서 커다란 눈이 달린 구멍을 끌고 다니며 작은 것부터 삼켜 키우는 게임.',
         how=['손가락(마우스)을 끌어 구멍을 움직여요.', '구멍보다 작은 물건만 삼킬 수 있어요. 삼킬수록 구멍이 커져요.', '제한 시간 안에 가장 크게 키워요.'], fmt='p',
         more='꽃과 콘으로 시작해 자동차, 나무, 버스까지 삼키게 되는 성장 과정이 재밌어요.'),
    dict(slug='shelf-pop', name='선반 정리 팝', en='Shelf Pop', em='🧺', genre='퍼즐 · 정리',
         one='선반 위 물건을 옮겨 같은 것 세 개씩 모아 없애는 정리 퍼즐.',
         how=['물건을 탭한 다음 빈 자리를 탭하면 옮겨져요.', '같은 물건 3개를 한 줄에 모으면 사라져요.', '선반을 모두 비우면 클리어예요. 단계가 갈수록 선반이 복잡해져요.'], fmt='p',
         more='차분하게 생각하며 푸는 퍼즐이에요. 막히면 다시 시작해도 돼요.'),
    dict(slug='sway-away', name='스웨이 어웨이', en='Sway Away', em='🪢', genre='아케이드 · 원탭',
         one='누르고 있다가 놓는 타이밍 하나로 그네처럼 흔들려 멀리 날아가는 원탭 어드벤처.',
         how=['화면을 누르고 있으면 붙잡고, 놓으면 날아가요.', '흔들리는 방향이 앞쪽일 때 놓으면 멀리 가요.', '떨어지지 않고 최대한 멀리 가면 고득점이에요.'], fmt='p',
         more='손가락 하나로 되는 게임이라 지하철에서도 하기 좋아요.'),
    dict(slug='gumdrop-jam', name='검드롭 잼', en='Gumdrop Jam', em='🍬', genre='퍼즐 · 색 맞추기',
         one='병에 섞인 젤리 색을 한 병에 한 색씩 모이게 옮겨 담는 색 정렬 퍼즐.',
         how=['병을 탭하고, 부을 다른 병을 탭해요.', '같은 색 위에만 부을 수 있고 병이 가득 차면 못 부어요.', '모든 병이 한 색으로 모이면 클리어예요.'], fmt='p',
         more='단계가 올라갈수록 색이 늘어나요. 한 수 앞을 미리 생각해야 풀려요.'),
    dict(slug='burrow-and-bling', name='두더지 광산', en='Burrow & Bling', em='⛏️', genre='방치형 · 광산',
         one='두더지가 바위를 캐서 보석을 모으는 방치형 광산 게임.',
         how=['바위를 계속 탭하면 캐져요. 탭 힘을 올리면 더 빨리 캐요.', '모은 보석으로 도우미를 고용하면 자동으로 캐 줘요.', '깊이 내려갈수록 비싼 보석이 나와요.'], fmt='p',
         more='꺼 둬도 쌓이는 방치형이라 가끔 들어와 업그레이드만 눌러도 돼요.'),
]

CSS = '''<style>
.gm-w{max-width:980px;margin:0 auto}
.gm-hero{margin:6px 0 16px}
.gm-hero h1{margin:0 0 6px;font-size:26px}
.gm-hero p{margin:0;color:var(--mu,#475569);line-height:1.65}
.gm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;margin:14px 0}
.gm-c{display:block;border:1px solid var(--bd,#e5e7eb);border-radius:14px;background:var(--card,#fff);padding:14px;text-decoration:none;color:inherit}
.gm-c:hover{border-color:var(--tc,#6d5dfc)}
.gm-c .em{font-size:32px;display:block;margin-bottom:6px}
.gm-c b{display:block;font-size:16px;margin-bottom:3px}
.gm-c span{display:block;font-size:13px;line-height:1.5;color:var(--mu,#475569)}
.gm-c i{display:inline-block;margin-top:8px;font-style:normal;font-size:12px;font-weight:700;color:var(--tc,#6d5dfc)}
.gm-stage{margin:10px auto 0;position:relative;background:#0e0b18;border-radius:14px;overflow:hidden}
.gm-stage.p{width:min(100%,440px);height:min(76vh,720px);min-height:420px}
.gm-stage.w{width:100%;aspect-ratio:16/10;max-height:78vh}
.gm-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
.gm-stage.fs{position:fixed;inset:0;z-index:99999;width:100%;height:100%;max-height:none;min-height:0;aspect-ratio:auto;border-radius:0}
.gm-bar{display:flex;gap:8px;justify-content:center;margin:10px 0}
.gm-btn{border:1px solid var(--bd,#d1d5db);background:var(--card,#fff);border-radius:10px;padding:9px 14px;font-size:14px;font-weight:700;cursor:pointer}
.gm-x{display:none;position:absolute;top:8px;right:8px;z-index:3;background:rgba(0,0,0,.65);color:#fff;border:0;border-radius:999px;padding:8px 14px;font-size:13px;font-weight:700}
.gm-stage.fs .gm-x{display:block}
.gm-how h2,.gm-more h2{font-size:18px;margin:20px 0 8px}
.gm-how ul{padding-left:20px;line-height:1.75}
</style>'''

JS = '''<script>(function(){var s=document.getElementById('gmst'),b=document.getElementById('gmfs'),x=document.getElementById('gmx');if(!s||!b)return;
function on(){return s.classList.contains('fs')||document.fullscreenElement===s}
function off(){if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen();s.classList.remove('fs');document.body.style.overflow=''}
function go(){if(s.requestFullscreen){s.requestFullscreen().then(function(){s.classList.add('fs')}).catch(function(){s.classList.add('fs');document.body.style.overflow='hidden'})}else{s.classList.add('fs');document.body.style.overflow='hidden'}}
b.onclick=function(){on()?off():go()};x.onclick=off;
document.addEventListener('fullscreenchange',function(){if(!document.fullscreenElement){s.classList.remove('fs');document.body.style.overflow=''}});
})();</script>'''


_PROV = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'games_provider.json')
AD_NOTE = '<p class="gm-ad" data-ad="1" style="text-align:center;font-size:12px;color:var(--mu,#64748b);margin:4px 0">이 게임은 게임 포털 플레이어를 거쳐 실행돼요. 시작할 때나 중간에 광고가 나올 수 있어요.</p>'


def provider_src(slug):
    """games_provider.json 기준 iframe 주소. 설정이 없거나 값이 비면 자체(광고 없는) 판. 교체 규칙은 조사\\사이트_게임_수익화.md"""
    own = f'/games/{slug}/g/'
    try:
        cfg = json.load(open(_PROV, encoding='utf-8'))
        g = cfg['games'][slug]
        pv = g.get('provider', 'default')
        if pv == 'gamepix' and g.get('gamepix_slug'):
            sid = cfg.get('_gamepix_sid', '')
            return f'https://play.gamepix.com/{g["gamepix_slug"]}/embed' + (f'?sid={sid}' if sid else ''), pv
        if pv == 'gamemonetize' and g.get('gamemonetize_id'):
            return cfg.get('_gamemonetize_base', 'https://html5.gamemonetize.com/') + g['gamemonetize_id'] + '/', pv
    except Exception:
        pass
    return own, 'default'


def _card(g):
    return (f'<a class="gm-c" href="/games/{g["slug"]}/"><span class="em">{g["em"]}</span><b>{E(g["name"])}</b>'
            f'<span>{E(g["one"])}</span><i>{E(g["genre"])} · 바로 플레이 →</i></a>')


def _next4(i):
    n = len(GAMES)
    return [GAMES[(i + k) % n] for k in (1, 2, 3, 4)]


def build_games(page_fn, root, urls):
    crumbs = [('홈', '/'), ('웹게임', '/games/')]
    cards = ''.join(_card(g) for g in GAMES)
    ld = {'@context': 'https://schema.org', '@type': 'ItemList', 'name': '무료 웹게임 모음',
          'itemListElement': [{'@type': 'ListItem', 'position': k + 1, 'url': f'https://sungprofile.cloud/games/{g["slug"]}/', 'name': g['name']} for k, g in enumerate(GAMES)]}
    body = (CSS + '<div class="gm-w"><p class="bc"><a href="/">홈</a> › 웹게임</p>'
            '<header class="gm-hero"><h1>🎮 무료 웹게임 모음</h1>'
            f'<p>설치도 가입도 없이, 이 페이지에서 바로 플레이하는 가벼운 게임 {len(GAMES)}개예요. 모바일과 PC 모두 되고, 진행 기록은 이 기기에 자동으로 저장돼요.</p></header>'
            f'<div class="gm-grid">{cards}</div>'
            '<section class="gm-more"><h2>이 게임들은요</h2><p>쉬는 시간에 한두 판 하기 좋은 방치형, 퍼즐, 아케이드 게임을 모았어요. 별도 앱 설치나 회원가입 없이 눌러서 바로 시작하고, 결제 요소는 없어요. 새 게임이 생기면 이 목록에 계속 추가돼요.</p></section></div>')
    page_fn('/games/', '무료 웹게임 모음 — 설치·가입 없이 바로 플레이', f'방치형, 퍼즐, 아케이드 무료 웹게임 {len(GAMES)}개를 한곳에 모았어요. 설치·가입 없이 모바일과 PC에서 바로 플레이하고 기록은 자동 저장돼요.', body, crumbs, ld=ld)
    urls.append('/games/')
    for i, g in enumerate(GAMES):
        u = f'/games/{g["slug"]}/'
        src, pv = provider_src(g['slug'])
        how = ''.join(f'<li>{E(t)}</li>' for t in g['how'])
        nx = ''.join(_card(h) for h in _next4(i))
        body = (CSS + f'<div class="gm-w"><p class="bc"><a href="/">홈</a> › <a href="/games/">웹게임</a> › {E(g["name"])}</p>'
                f'<header class="gm-hero"><h1>{g["em"]} {E(g["name"])} <small style="font-size:14px;color:var(--mu,#64748b);font-weight:600">{E(g["en"])}</small></h1><p>{E(g["one"])}</p></header>'
                f'<div class="gm-stage {g["fmt"]}" id="gmst"><button class="gm-x" id="gmx" type="button">닫기 ✕</button>'
                f'<iframe src="{src}" title="{E(g["name"])}" allow="fullscreen; autoplay" allowfullscreen loading="eager"></iframe></div>'
                '<div class="gm-bar"><button class="gm-btn" id="gmfs" type="button">⛶ 전체화면</button><a class="gm-btn" href="/games/" style="text-decoration:none;color:inherit">🎮 다른 게임</a></div>' + (AD_NOTE if pv != 'default' else '') +
                f'<section class="gm-how"><h2>조작법</h2><ul>{how}</ul></section>'
                f'<section class="gm-more"><h2>{E(g["name"])}는요</h2><p>{E(g["more"])} 장르는 {E(g["genre"])}이고, 설치나 가입 없이 무료로 할 수 있어요. 진행 기록은 이 브라우저에 저장되니 브라우저 데이터를 지우면 사라져요.</p></section>'
                f'<section class="gm-more"><h2>다음엔 이 게임 어때요?</h2><div class="gm-grid">{nx}</div></section></div>' + JS)
        page_fn(u, f'{g["name"]} — 무료 웹게임, 설치·가입 없이 바로 플레이', f'{g["one"]} 설치·가입 없이 모바일과 PC에서 바로 플레이.', body, crumbs + [(g['name'], u)])
        urls.append(u)
    return len(GAMES) + 1
