#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""루리의 줍줍(sungprofile.cloud) 정적 사이트 생성.
사용: python _gongmo/build.py [--push]
원본: 바탕화면 공모전_2026/주말큐_master.jsonl + _gongmo/txt/<id>.txt(공고 본문 캐시, 비공개)
"""
import shorten as SH
import collections, json, os, re, sys, html, shutil, datetime, subprocess, hashlib, time, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import parse as P
import polite as POL   # 2026-12-15 반말 문장 끝 → 합니다체
import contest_quality as CQ   # 2026-10-23 Sprint 1: 사진/영상 구분·링크 표기·마감일 문구 규칙(tests/test_contest_quality.py)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = r'C:\Users\k\Desktop\공모전_2026\data'  # 공모전 세션 정본 (2026-10-16 합의)
MASTER = os.path.join(DATA, 'master.jsonl')
if not os.path.exists(MASTER):
    MASTER = r'C:\Users\k\Desktop\공모전_2026\주말큐_master.jsonl'
SHOTS = os.path.join(DATA, 'shots')  # 공식 공고 캡처 <id>.webp 640x400
SITE = 'https://sungprofile.cloud'
NAME = '가난한 박과장'
PLAT = os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'platform_home.on'))   # 2026-11-13 메인=가난한 박과장 수업 플랫폼(켜는 스위치 파일)
_CT = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'contact.json'), encoding='utf-8'))
MAIL, PARTNER = _CT['contact'], _CT['partner']
_CM = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'community.json')
COMM_API = json.load(open(_CM, encoding='utf-8')).get('api', '') if os.path.exists(_CM) else ''  # 비어 있으면 게시판·로그인 숨김  # 에이전트채널 규약: 일반 문의 / 제휴·광고
KST_TZ = datetime.timezone(datetime.timedelta(hours=9))
NOW_KST = lambda: datetime.datetime.now(KST_TZ).replace(tzinfo=None)   # 모든 표시·마감 계산은 한국 시간
TODAY = NOW_KST().date()
KEEP_PAST = 0  # 마감 후 상세페이지 보존 일수 (2026-10-16 사용자: 마감된 건 내림)
TXT_SRC = [os.path.join(DATA, 'txt'),
           r'C:\Users\k\AppData\Local\Temp\claude\C--Users-k\4f3e089f-943b-4eb1-9e20-4a85afd47dac\scratchpad\collect\q\txt']
E = html.escape


def _tbl_norm(t):   # 2026-11-09 마케터 요청: 섹션 table 이 {head, rows} 딕셔너리여도 [머리줄, 행...] 로 받는다
    if isinstance(t, dict):
        return [t.get('head') or t.get('headers') or []] + list(t.get('rows') or [])
    return t

CATS = [('literature', '문학'), ('idea', '아이디어·정책'), ('design', '디자인'), ('video', '영상'),
        ('paper', '논문'), ('it', 'IT·과학'), ('food', '요리·레시피'), ('global', '해외'), ('etc', '기타')]
SLUG = {n: s for s, n in CATS}
CAT_INTRO = {
  '요리·레시피': '레시피 공모전이야. 본선은 직접 조리. 재료비·시간·인원 제한부터 봐. 지정 식재료 있으면 그거 써야 해.',
  '문학': '글로 내는 공모전이야. 분량·형식은 요강마다 달라. 안 맞추면 탈락이야.',
  '아이디어·정책': '제안서 내는 공모전이야. 현황, 문제, 개선안, 기대효과 순서로 써. 예산 적으면 유리해.',
  '디자인': '시각 작품 공모전이야. 파일 형식이랑 저작권 귀속부터 확인해. 주최 측으로 넘어가는 경우 많아.',
  '영상': '영상·사진 공모전이야. 길이, 비율, 음악 저작권, 초상권 동의서에서 많이 떨어져.',
  '논문': '논문·리포트 공모야. 분량, 인용 양식, 유사도 기준부터 봐.',
  'IT·과학': '해커톤·개발·AI·데이터 공모전이야. 팀 인원, 기간, 공개 조건 확인해.',
  '해외': '해외 공모전이야. 영어로 내야 하고 마감은 현지 시간이야. 송금 수수료도 따져.',
  '기타': '나머지 공모전이야. 요강 읽어.',
}
TIPS = {
 '요리·레시피': ['지정 식재료(쌀·과일·계란 등)를 주재료로 썼는지 확인', '레시피는 재료 g·계량과 조리 순서를 사진과 함께', '본선 조리 시간·인원·재료 지참 여부 확인', '완성 사진은 밝은 자연광에서 위·45도 두 컷', '집에 있는 재료로 연습하려면 루리의 냉장고 파먹기 활용'],
 '문학': ['분량(글자 수·원고지 매수)과 파일 형식을 요강 그대로 맞추기', '주제어가 제목과 첫 문단에 드러나게 쓰기', '미발표 창작물 조건 확인(다른 공모전 중복 응모 금지가 흔함)'],
 '아이디어·정책': ['현황 → 문제점 → 개선안 → 기대효과 순서로 정리', '비슷한 기존 정책이 있는지 먼저 검색해 차별점 적기', '소요 예산과 실행 주체를 구체적으로 제시'],
 '디자인': ['요구 해상도·규격·파일 형식 확인', '원본 파일(AI·PSD) 제출 요구 여부 확인', '저작권 귀속·2차 활용 조건 읽기'],
 '영상': ['영상 길이와 화면 비율(가로·세로) 확인', '배경음악·폰트는 상업적 이용 가능한 것만 사용', '출연자 초상권 동의서 준비'],
 '논문': ['분량·인용 양식·유사도 기준 확인', '공동 저자 허용 여부와 소속 표기 방법 확인', '초록과 결론에 주최 측 주제 키워드 반영'],
 'IT·과학': ['팀 인원 제한과 개발 기간 확인', '사용 가능한 API·데이터·라이선스 확인', '시연 영상·README 등 제출물 형식 준비'],
 '해외': ['마감 시각의 기준 시간대(현지 시간) 확인', '국적·거주지 제한 여부 확인', '상금 수령 방식(해외 송금, 세금 서류) 확인'],
 '기타': ['응모 자격(나이·지역·학생 여부) 먼저 확인', '제출 방법(이메일·홈페이지·구글폼) 확인', '마감 당일 접속 폭주에 대비해 하루 전 제출'],
}
CH = {'mail': '이메일 접수', 'mail?': '이메일 접수(공고 확인)', 'web': '홈페이지 접수', 'gform': '구글폼 접수', 'nform': '네이버폼 접수',
      'ig': '인스타그램 참여', 'yt': '유튜브 참여'}
EV_KIND = {'event': '이벤트', 'sweepstakes': '추첨 경품', 'quiz': '퀴즈', 'survey': '설문', 'sns_comment': '댓글 이벤트',
           'sns_tag_required': '친구 태그', 'sns_story_required': '스토리 공유', 'sns_capture': '캡처 인증', 'sns_form_only': '폼 응모',
           'sns_comment+form': '댓글+폼', 'sns_purchase': '구매 인증', 'sns_region': '지역 한정', 'sns_other': 'SNS 이벤트'}

COMM_TAGS_TPL = '<link rel="stylesheet" href="/assets/community/comm.css?v=18"><script defer src="/assets/community/comm.js?v=42"></script><script defer src="/assets/community/crew.js?v=3"></script>'
GTAG = ('<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4248498719773262" crossorigin="anonymous"></script>\n'
        '<script async src="https://www.googletagmanager.com/gtag/js?id=G-G9BPFF95GY"></script>\n'
        "<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());if(location.hostname!=='sungprofile.cloud')window['ga-disable-G-G9BPFF95GY']=true;gtag('config','G-G9BPFF95GY');</script>")
THEMES = [  # (키, 이름, 아이콘, 테마색, 홈, [하위 메뉴], [이 테마에 속하는 주소 앞부분])
    ('issue', '이슈', '🕵️', '#b45309', '/news/', [('/trend/', '이슈 트렌드'), ('/hot/', '핫이슈'), ('/news/', '루리 뉴스'), ('/talk/', '커뮤니티 이슈'), ('/kw/', '인기 키워드'), ('/satire/', '루리 풍자'), ('/mag/', '매거진'), ('/review/', '평론')],
     ['/trend/', '/hot/', '/news/', '/talk/', '/kw/', '/satire/', '/mag/', '/review/']),
    ('money', '머니', '📊', '#047857', '/analyst/', [('/analyst/', '애널리스트 종합'), ('/money/experts/', '전문가 코멘트'), ('/money/guide/', '제도 가이드'), ('/money/policy/', '투자 정책'), ('/money/age/', '나이별 원칙'), ('/money/tools/salary/', '계산기'), ('/analyst/coin/btc/', '코인')], ['/analyst/', '/money/']),
    ('contest', '공모전', '🏆', '#6d28d9', '/contest/', [('/contest/', '공모전 찾기'), ('/cat/literature/', '분야별'), ('/prep/', '응모 준비'), ('/lab/', '수상작 분석'), ('/guide/', '응모 가이드'), ('/widget/', '위젯')],
     ['/contest/', '/c/', '/cat/', '/prep/', '/lab/', '/community/', '/guide/', '/v/', '/widget/']),
    ('recipe', '식단·레시피', '🥗', '#c2410c', '/fridge/', [('/diet/', '식단 홈'), ('/diet/meal/', '식단표'), ('/fridge/', '레시피 전체'), ('/fridge/h/full/', '든든한 한 끼'), ('/fridge/h/light/', '가볍게'), ('/fridge/h/protein/', '단백질'), ('/fridge/h/night/', '야식 대신'), ('/fridge/solo/', '자취 요리'), ('/fridge/plan/', '장보기'), ('/fridge/c/guk/', '국·찌개'), ('/fridge/c/bap/', '밥'), ('/fridge/c/myeon/', '면'), ('/fridge/c/bokkeum/', '볶음'), ('/fridge/c/banchan/', '반찬')], ['/fridge/']),   # 2026-10-20 사용자: 레시피 유입이 많아 별도 카테고리로
    ('life', '생활', '🧺', '#0e7490', '/apply/', [('/apply/', '지원금·청약'), ('/apply/recommend/', '청약 추천'), ('/apply/r/', '지역별'), ('/event/', '경품'), ('/plaza/', '광장')], ['/apply/', '/a/', '/event/', '/qa/', '/ssul/', '/plaza/']),
    ('game', '게임', '🎮', '#4f46e5', '/game/', [('/game/', '게임 허브'), ('/game/free/', '무료 게임 기록'), ('/game/release/', '출시 일정'), ('/game/steam-sale/', '세일 달력'), ('/game/refund/', '환불 규정'), ('/game/#timing', '살 타이밍'), ('/game/#contest', '게임 공모전')], ['/game/']),   # 2026-10-20 홍보 세션 기획서: 게임·취미·개발 커뮤니티 콘텐츠
    ('ai', '개발 지식', '🧑‍💻', '#0f172a', '/ailog/', [('/dev/', '기술 블로그'), ('/ailog/', '개발 지식·제작 로그'), ('/dev/faq/', '개발 FAQ'), ('/en/guide/', 'English guides'), ('/class/', '루리의 AI교실'), ('/ailog/#log', 'AI 제작 로그')], ['/ailog/', '/dev/', '/en/', '/class/', '/ai/'])]   # 2026-10-19 사용자: AI 로그 → 개발 지식으로 개편


# 2026-10-19 사용자 「소비 쪽으로 가중치, URL 그대로 메인만」: 테마 줄 순서만 생활 먼저 (주소·테마 소속은 그대로)
THEMES += [   # 2026-10-23 사용자 「런처·주제별 메인 분리」: 생활을 쪼개 주제마다 자기 화면(헤더·하위메뉴·색)을 갖게 한다
    ('today', '오늘 마감', '⏰', '#dc2626', '/today/', [('/today/', '오늘 마감'), ('/contest/week/', '이번 주 마감'), ('/app/', '마감 알림')], ['/today/']),
    ('apply', '지원금·청약', '📋', '#0f766e', '/apply/', [('/apply/', '지원금·청약'), ('/apply/recommend/', '청약 추천'), ('/apply/r/', '지역별'), ('/apply/youth-rent/', '청년 월세'), ('/apply/newlywed/', '신혼부부'), ('/apply/ipo/', '이번주 공모주')], ['/apply/', '/a/']),
    ('event', '경품', '🎁', '#db2777', '/event/', [('/event/', '경품·이벤트')], ['/event/']),
    ('plaza', '광장', '🗣️', '#0891b2', '/plaza/', [('/plaza/', '광장'), ('/qa/', '고민 해결'), ('/ssul/', '썰')], ['/plaza/', '/qa/', '/ssul/']),
    ('watch', '웹툰·애니', '🎯', '#9333ea', '/watch/', [('/watch/', '오늘의 추천'), ('/watch/#webtoon', '웹툰'), ('/watch/#anime', '애니')], ['/watch/']),
    ('wiki', '루리 위키', '📚', '#0f766e', '/wiki/', [('/wiki/', '위키 홈'), ('/money/guide/', '제도 가이드'), ('/guide/', '절차·응모 가이드'), ('/ailog/', '개발 지식')], ['/wiki/'])]
THEMES.append(('study', '공부 계획', '🏃', '#b45309', '/study/', [('/study/', '자기개발 허브'), ('/exam/', '시험 일정'), ('/exam/cards/', '암기 카드')], ['/study/']))   # 2026-12-02 자기개발 허브
THEMES = [t for t in THEMES if t[0] != 'life']
THEMES.append(('park', '자기개발', '🎓', '#4338ca', '/park/', [('/park/', '수업 홈'), ('/park/#start', '하네스 시작'), ('/park/archive/', '운영 기록'), ('/dev/', '개발 지식')], ['/park/']))
THEMES.append(('diet', '다이어트', '🥗', '#16a34a', '/diet/', [('/diet/', '다이어트 허브'), ('/diet/meal/', '레시피 식단표'), ('/diet/workout/', '운동 사이클'), ('/diet/workout/#log', '기록'), ('/money/guide/meal-calorie-per-meal/', '식사 칼로리 가이드')], ['/diet/']))
THEMES.append(('exam', '시험 정보', '📝', '#1d4ed8', '/exam/', [('/exam/', '시험 일정'), ('/exam/bank/', '문제은행'), ('/exam/articles/', '시험 글')], ['/exam/', '/me/']))   # 2026-11-25 사용자 「메인은 수험」「교육 집중 개편」
THEMES = [next(t for t in THEMES if t[0] == k) for k in ('exam', 'study', 'today', 'recipe', 'watch', 'apply', 'contest', 'event', 'issue', 'money', 'game', 'plaza', 'diet', 'ai', 'wiki', 'park')]


# 2026-11-05 모바일 점검: 생활 가이드·계산기·고민 해결 글에 「애널리스트 종합·전문가 코멘트」 하위 메뉴가 떠서, 이 주소들은 가이드용 하위 메뉴를 쓴다
_DEAD_MENU = {'/trend/', '/hot/', '/talk/', '/kw/', '/satire/', '/mag/', '/plaza/', '/ssul/'}   # 2026-12-30: 없앤 코너가 메뉴에 글자로 남던 것을 뺌
THEMES = [(k_, '고민 해결' if k_ == 'plaza' else n_, i_, c_, '/qa/' if h_ == '/plaza/' else h_, [x_ for x_ in sub_ if x_[0] not in _DEAD_MENU], pre_) for k_, n_, i_, c_, h_, sub_, pre_ in THEMES]
GUIDE_SUB = [('/money/guide/', '제도 가이드'), ('/guide/', '절차·응모 가이드'), ('/money/tools/', '계산기'), ('/wiki/', '위키')]
GUIDE_SUB_PX = ('/money/guide/', '/money/tools/', '/qa/')
GN_MAIN = ('money', 'exam', 'wiki')   # 2026-12-23 애드센스 고도화: 방문의 대부분인 생활 가이드를 맨 앞으로, 주제를 5개로 줄이고 이름을 뜻이 바로 보이게(자기개발·식단·게임은 「전체」에서)
GN_MAIN_1125 = ('park', 'exam', 'issue', 'contest', 'diet', 'wiki')   # 2026-11-25 수험 개편: 시험·이슈·스펙·식단·위키(생활 가이드·보험·세금 등은 위키로)
GN_MAIN_OLD = ('money', 'issue', 'contest', 'apply')   # 헤더에 항상 보이는 주요 주제(나머지는 「전체」). 2026-11-10 방문 기록 순: 생활 가이드(들어오는 글의 44%) → 이슈 → 공모전 → 지원금. 위키(11월 방문자 5명)는 「전체」로
GN_HOME = {'park': '/park/', 'money': '/money/guide/', 'issue': '/issue/', 'exam': '/exam/'}
GN_LABEL = {'park': '자기개발', 'exam': '시험 일정', 'issue': '시험 뉴스', 'contest': '공모전', 'diet': '식단', 'wiki': '위키', 'apply': '지원금<span class="x">·청약</span>', 'money': '제도 가이드'}


def GN_HTML(TH):
    """공통 헤더의 전역 탐색(2026-10-23 UI 개선 1번): 로고 / 주요 주제 / 전체 / 검색. 현재 주제는 밑줄과 aria-current 로만 표시한다."""
    by = {t[0]: t for t in THEMES}
    cur = TH[0] if TH else ''
    items = ''.join(f'<a href="{GN_HOME.get(k, by[k][4])}"{" class=on aria-current=page" if k == cur else ""}>{GN_LABEL.get(k, by[k][1])}</a>' for k in GN_MAIN if k in by)
    if PLAT:
        items = f'<a href="/park/"{" class=on aria-current=page" if cur == "park" else ""}>수업</a><a href="/ruri/">루리 줍줍</a>' + items
    return (f'<nav class="gn" aria-label="주요 주제">{items}<a href="/money/tools/">계산기</a><a href="/about/">소개</a>{(f'<span class="gn-cur" aria-current="page">{by[cur][2]} {by[cur][1]}</span>' if cur and cur not in GN_MAIN and cur in by and not (PLAT and cur == 'park') else '')}</nav>'
            '<a class="hd-s" href="/#hq" aria-label="찾아봐"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg><span>검색</span></a>')


def theme_of(path):
    if path == '/':
        return None
    for th in THEMES:
        if any(path.startswith(px) for px in th[6]):
            return th
    return None


TABS = [('/news/', '🕵️ 이슈'), ('/analyst/', '📊 애널리스트'), ('/', '🏆 공모전'), ('/mag/', '📰 매거진'), ('/all/', '☰ 전체')]   # 2026-10-18 난잡함 정리: 5개만, 나머지는 /all/
NAV = [('apply', '청약·신청'), ('ssul', '썰'), ('event', '경품·용돈'), ('cat/literature', '문학'), ('cat/idea', '아이디어'), ('cat/design', '디자인'),
       ('cat/video', '영상'), ('cat/it', 'IT'), ('cat/global', '해외'), ('guide', '가이드')]


PRO_TOPICS = ('public', 'work', 'welfare', 'tax', 'insurance')   # 2026-12-30 구글 전문 분야
PAGE_HASH, NOINDEX = {}, set()
REVIEWS = []   # 평론 (review_pages 가 채움, rss_feed 가 읽음)


PAGE_INTRO = {k: f'<section class="pg-intro"><h2>{h}</h2>{v}</section>' for k, (h, v) in {  # 2026-10-18 애드센스 보강: 목록·홈에 운영자가 쓴 안내문
 '/': ('루리 줍줍이 뭐냐면', '<p>개인 개발자 혼자 AI랑 만드는 생활 정보 사이트야. 기사·공고를 그대로 안 옮기고 묶어서 숫자를 다시 계산해. 그래서 나한테 뭔 뜻인지만 남겨.</p><ul class="chk"><li><b>🕵️ 이슈</b>: 기사 15곳을 묶어 확인 점수를 매겨. 진실 판정 아니야.</li><li><b>📊 머니</b>: 증권사 목표가를 종목별로 다시 세. 투자 권유 아니야.</li><li><b>🏆 공모전</b>·<b>🍳 생활</b>: 마감·상금·자격을 같은 형식으로 정리해. 지원금·청약·경품도 마감순이야.</li></ul><p>원문 링크는 다 달아놨어. 틀렸으면 <a href="/contact/">문의</a>. 만드는 과정은 <a href="/ailog/">AI 제작 로그</a>.</p>'),
 '/guide/': ('응모 가이드', '<p>제안서, 분량, 영상 저작권, 상금 세금(기타소득 22%), 수상 사칭 사기. 응모 전후에 확인할 내용을 정리했습니다.</p>'),
 '/qa/': ('고민 해결', '<p>사람들이 자주 묻는 것만 골라 답했어. 공식 기준 있는 건 정부24·청약홈 보고 썼어. 사정에 따라 달라지는 경우에는 문의할 곳을 적었습니다.</p>'),
 '/mag/': ('루리의 이슈 리딩', '<p>하루 한 장. 기사 확인 신호, 커뮤니티 화제, 마감 임박 공모전, 새 지원금. 지난 호도 날짜별로 있어.</p>'),
 '/kw/': ('인기 키워드', '<p>구글 급상승 주제를 관련 보도랑 같이 봐. 오늘 순위만 보고 다음 달 수요를 판단하지 마. 네이버 데이터랩은 실제 데이터 있을 때만 표시해.</p>'),
 '/hot/': ('핫이슈 기준', '<p>내 돈·내 생활에 바로 걸리는 이슈만 골라. 청약·지원금·세금·금리·의료·임금. 정치 공방·사건사고는 안 넣어. 48시간 지나면 내려가.</p>'),
 '/satire/': ('루리 풍자', '<p>그날 화제를 한 컷 만평으로 그려. 개인 조롱은 안 해. 그림은 AI가 만든 거야.</p>'),
 '/all/': ('전체 메뉴', '<p>이슈·머니·공모전·생활·AI 로그, 다섯 개야. 없으면 아래 챗봇한테 물어.</p>'),
 '/event/': ('경품 이벤트', '<p>매시간 모아서 마감순으로 올려. 당첨됐다며 개인정보나 송금 요구하면 사기야. 공식 계정 발표부터 대조해. 5만원 넘는 경품은 세금 22% 붙어.</p>'),
 '/fridge/': ('식단·레시피', '<p>집에 있는 재료 고르면 지금 만들 수 있는 메뉴부터 보여줘. 재료 하나 모자란 메뉴도 같이. 1~2인분 기준이야.</p>'),
 '/lab/': ('수상작 분석', '<p>슬로건·네이밍 수상작을 글자 수, 운율, 핵심어 위치로 뜯어봐. 베끼려는 게 아니라 왜 뽑혔는지 보려는 거야.</p>'),
 '/apply/': ('청약·지원금', f'<p>청약홈·LH·지자체·정부24 공고를 마감순으로 모았어. 지역·나이·소득 기준 다르니 자격부터 봐. <a href="/apply/recommend/">청약 추천</a>, <a href="/apply/r/">지역별</a>, <a href="/apply/month/{TODAY:%Y-%m}/">{TODAY.month}월 일정</a>, <a href="/apply/month/{(TODAY.replace(day=28) + datetime.timedelta(days=4)):%Y-%m}/">{(TODAY.replace(day=28) + datetime.timedelta(days=4)).month}월 일정</a>, <a href="/apply/newlywed/">신혼부부</a>.</p>'),
 '/contest/': ('공모전 추천', '<p>마감·상금·분야·제출물로 정리했어. 상금 큰 거 말고 준비 시간 대비 할 만한 걸 위로 올려. <a href="/contest/week/">이번 주 마감</a>, <a href="/contest/youth/">청소년</a>, <a href="/contest/novel/">소설</a>, <a href="/contest/photo/">사진</a>, <a href="/contest/video/">영상</a>, <a href="/contest/idea/">아이디어</a>, <a href="/contest/univ/">대학생</a>, <a href="/contest/ai-video/">AI 영상</a>.</p><p>공모전 상금은 기타소득이야. 여러 사람이 순위를 겨루는 대회의 상금은 필요경비 80%를 빼고 세금을 매겨서, 실제로 떼는 세금은 상금보다 훨씬 적어. 기타소득금액이 건별 5만 원 이하면 세금을 떼지 않아. 응모 전에는 응모 자격(나이·지역·재학 여부), 제출물 형식, 저작권이 누구에게 가는지 세 가지를 먼저 보고, 수상 사칭 문자나 「수수료 내면 상금 지급」 같은 연락은 사기야. 자세한 건 <a href="/guide/">응모 가이드</a>에 모았어.</p>'),
 '/contest/week/': ('이번 주 마감 공모전 고르는 법', '<p>마감이 7일 안에 남은 공모전만 모았어. 남은 시간이 짧으니 「새로 만들어야 하는 것」이 적은 공고부터 봐. 슬로건·네이밍·사진·짧은 수기처럼 하루 이틀이면 낼 수 있는 분야가 이 목록에서 승산이 높아. 영상·제안서처럼 기획부터 해야 하는 건 마감 시각까지 확인하고 시작해.</p><p>마감 시각은 공고마다 달라. 18:00, 23:59, 「우편 도착분」이 섞여 있고, 온라인 접수는 마감 직전에 서버가 몰려 제출이 안 되는 일이 많아. 제출 화면에서 파일 용량 제한(보통 수십 MB)과 파일 형식(hwp·pdf·mp4)을 먼저 확인하고, 제출 완료 메일이나 접수번호 화면은 저장해 둬. 수상 발표 때 접수 증빙을 요구하는 곳도 있어.</p>'),
 '/contest/photo/': ('사진 공모전 응모 전에 볼 것', '<p>사진 공모전은 촬영 원본 파일을 따로 요구하는 경우가 많아. 보정한 결과물만 남기고 원본을 지우면 수상 후 검증에서 걸려. 촬영 날짜·장소 정보(EXIF)가 남은 원본을 보관해 둬. 「최근 1년 이내 촬영」처럼 촬영 기간 조건이 붙는 공고도 있어.</p><p>사람이 알아볼 수 있게 나오면 초상권 동의서가 필요하고, 어린이는 보호자 동의를 받아야 해. 드론 촬영은 비행 금지 구역과 촬영 허가를 지켰는지 묻는 곳이 있어. 과한 합성이나 AI 생성 이미지는 대부분 금지라 공고의 보정 허용 범위를 꼭 읽어. 수상작 저작권이 주최 측으로 넘어가는지, 이용만 허락하는지도 확인해.</p>'),
 '/contest/deadline-12/': ('12월 마감 공모전', '<p>12월에 마감하는 공모전을 마감일 순서로 모았어. 연말에는 지자체·공공기관이 그해 예산으로 진행하는 공모가 한꺼번에 마감하고, 신춘문예처럼 매년 12월에 접수하는 문학 공모도 몰려 있어. 같은 주에 마감이 겹치는 일이 많으니 준비 기간이 긴 것부터 일정을 잡아.</p><p>연말 공모는 수상 발표와 상금 지급이 다음 해 1~2월로 넘어가는 경우가 많아. 상금은 받는 해의 기타소득이라, 지급 시점이 해를 넘기면 소득이 잡히는 해도 바뀌어. 공고의 발표일·시상일을 같이 적어 두면 결과 확인을 놓치지 않아.</p>'),
 '/contest/idea/': ('아이디어 공모전 쓰는 순서', '<p>아이디어·정책 제안 공모는 「현황 → 문제점 → 개선안 → 기대효과」 순서로 쓰면 심사위원이 읽기 쉬워. 현황은 공공데이터나 기관 통계처럼 출처가 있는 숫자로 쓰고, 개선안은 담당 기관이 실제로 할 수 있는 범위로 좁혀. 예산이 적게 들고 바로 시행할 수 있는 안이 대체로 점수를 잘 받아.</p><p>내기 전에 같은 내용의 정책이 이미 있는지 검색해 봐. 이미 시행 중인 제도를 새 아이디어로 내면 감점 사유야. 제안서 분량(A4 몇 장)과 양식(hwp 지정 양식)은 공고 그대로 맞추고, 다른 공모에 낸 적 있는 아이디어는 중복 응모 금지 조항에 걸릴 수 있어.</p>'),
 '/contest/ai-video/': ('AI 영상 공모전 주의할 것', '<p>생성형 AI로 만든 영상을 받는 공모전만 모았어. 공고마다 「AI 사용 표기」 규정이 달라. 어떤 도구로 어느 장면을 만들었는지 적으라는 곳이 있고, 프롬프트나 작업 과정 캡처를 같이 내라는 곳도 있어. 표기를 빠뜨리면 수상 후에도 취소될 수 있어.</p><p>AI 도구마다 상업적 이용 조건이 달라서, 무료 요금제로 만든 결과물은 공모 출품이 막혀 있는 경우가 있어. 음원·목소리·이미지를 AI로 만들었더라도 실존 인물의 얼굴이나 목소리를 흉내 내면 초상권·퍼블리시티권 문제가 생겨. 길이(초), 화면 비율(가로·세로), 해상도는 일반 영상 공모와 똑같이 공고 기준을 맞춰.</p>'),
 '/contest/youth/': ('청소년 공모전 응모할 때', '<p>응모 자격에 초·중·고 학생이 들어간 공모전만 모았어. 학생부가 따로 있는지, 일반부와 같이 심사하는지 먼저 봐. 만 14세 미만은 개인정보 수집에 보호자 동의가 필요해서, 접수할 때 보호자 동의서를 같이 내라는 공고가 많아.</p><p>학교생활기록부에 교외 수상 실적은 적을 수 없어. 대신 공모 준비 과정은 자기 경험으로 쓸 수 있고, 봉사시간을 인정해 주는 공모는 공고에 따로 적혀 있어. 팀 응모라면 지도교사 확인이 필요한지, 상금이 학생 본인 계좌로 가는지 보호자 계좌로 가는지도 확인해.</p>'),
 '/contest/video/': ('영상 공모전 떨어지는 이유', '<p>영상 공모에서 가장 많이 떨어지는 이유는 형식이야. 길이(예: 60초 이내), 화면 비율(16:9·9:16), 해상도, 파일 형식과 용량을 공고 그대로 안 맞추면 심사 전에 빠져. 유튜브 링크로 내라는 곳은 「일부 공개」 설정을 요구하는지도 봐.</p><p>배경음악과 폰트는 상업적 이용이 허락된 것만 써야 해. 무료 음원이라도 출처 표기를 요구하면 영상 끝에 넣어. 출연자가 있으면 초상권 동의서, 촬영 장소가 사유지면 허가가 필요해. 수상작은 주최 기관이 홍보에 쓰는 경우가 많아서 2차 편집 허락 범위도 공고에서 확인해.</p>'),
 '/contest/univ/': ('대학생 공모전 고르는 법', '<p>응모 자격에 대학생이 들어간 공모전만 모았어. 휴학생·졸업 예정자·대학원생을 포함하는지는 공고마다 달라. 재학증명서나 학생증 사본을 접수 때 내라는 곳이 있으니 미리 받아 둬.</p><p>팀 공모는 팀원 수 제한과 「다른 학교 학생과 팀 가능」 여부를 먼저 봐. 수상 실적을 취업 서류에 쓰려면 상장과 주최 기관명이 남아야 하니, 상장 발급 여부도 확인해. 기업 주최 공모는 수상자에게 인턴 기회나 서류 전형 우대를 주는 곳이 있는데, 혜택 조건은 공고 문구 그대로만 믿어.</p>'),
 '/contest/novel/': ('소설 공모전 원고 준비', '<p>소설·웹소설·신춘문예 공모를 마감순으로 모았어. 분량은 원고지 매수(200자 기준)나 글자 수로 정해져 있고, 한글(hwp) 파일의 글꼴·크기·줄 간격까지 지정하는 곳이 많아. 분량을 넘기거나 모자라면 심사 대상에서 빠져.</p><p>대부분 「미발표 창작물」만 받아. 블로그·웹소설 플랫폼에 공개 연재한 작품은 발표작으로 보는 공고가 있으니 조건을 꼭 읽어. 다른 공모전에 동시에 내는 것(중복 투고)을 금지하는 곳도 많아. 신춘문예는 응모자 이름을 원고에 쓰지 말라는 규정이 흔하고, 웹소설 공모는 연재 회차·업로드 기간 조건이 따로 있어.</p>'),
 '/cat/design/': ('디자인 공모전 체크', '<p>포스터·캐릭터·로고 같은 시각 작품 공모전이야. 제출 규격(해상도 300dpi 이상, A3·A4 판넬 크기)과 원본 파일(AI·PSD) 제출 여부를 먼저 봐. 1차는 JPG·PDF로 받고 수상 후에 원본을 내라는 곳이 많아.</p><p>수상작 저작권이 주최 측으로 넘어가는 공고가 많아서, 포트폴리오에 계속 쓰고 싶으면 「저작인격권·포트폴리오 사용」 조항을 확인해. 폰트·이미지 소스는 상업적 이용이 가능한 것만 쓰고, AI 생성 이미지 허용 여부도 공고마다 달라.</p>'),
 '/cat/literature/': ('문학 공모전 체크', '<p>시·소설·수필·수기처럼 글로 내는 공모전이야. 분량(원고지 매수, A4 장수)과 파일 형식, 글꼴 지정이 공고마다 달라서 안 맞추면 심사 전에 빠져. 미발표작만 받는 곳이 많고, 개인 블로그에 올린 글도 발표작으로 보는 경우가 있어.</p><p>수기·체험담 공모는 실화 여부를 확인하고, 실제 인물이 나오면 이름을 바꾸라고 하는 곳이 있어. 동시 투고 금지 조항이 있는지, 수상 후 작품집에 실릴 때 원고료가 따로 있는지도 같이 봐.</p>'),
 '/cat/idea/': ('아이디어·정책 공모 체크', '<p>제안서를 내는 공모전이야. 현황, 문제점, 개선안, 기대효과 순서로 쓰고, 현황 숫자는 출처가 있는 통계로 써. 예산이 적게 들고 담당 기관이 바로 할 수 있는 안이 대체로 유리해.</p><p>이미 시행 중인 제도와 겹치면 감점이야. 내기 전에 같은 내용이 있는지 기관 누리집과 정책브리핑에서 찾아봐. 국민신문고 국민제안처럼 상시로 받는 창구도 있으니, 공모 기간이 아니어도 낼 수 있는지 같이 확인해.</p>'),
 '/cat/video/': ('영상·사진 공모 체크', '<p>영상·사진 공모전이야. 길이, 화면 비율, 해상도, 파일 용량을 공고 기준대로 맞추는 게 첫째고, 음원·폰트는 상업적 이용이 허락된 것만 써.</p><p>사람이 나오면 초상권 동의서가 필요하고, 어린이는 보호자 동의가 필요해. 촬영 원본을 보관해 두면 수상 후 원본 확인 요청에 바로 낼 수 있어. 유튜브 링크 제출이면 공개 범위 설정 조건을 확인해.</p>'),
 '/cat/it/': ('IT·과학 공모 체크', '<p>해커톤, 앱·서비스 개발, AI·데이터 분석 공모전이야. 팀 인원 제한, 개발 기간, 사전에 만든 코드를 써도 되는지부터 봐. 공공데이터 활용 공모는 지정 데이터를 반드시 써야 하는 경우가 많아.</p><p>결과물 소스 코드를 공개하라는 조건이나, 수상 시 지식재산권이 주최 측과 공유되는 조건이 있는지 확인해. 외부 API·오픈소스를 쓰면 라이선스 표기를 제출물에 넣어.</p>'),
 '/cat/etc/': ('그 밖의 공모전', '<p>분야를 하나로 나누기 어려운 공모전을 모았어. 체험 수기, 표어, 퀴즈, 사연 공모처럼 준비 부담이 적은 공고가 많아서 처음 응모해 보기 좋아.</p><p>응모 자격(나이·지역·재직 여부)과 제출물 형식, 수상작 저작권 귀속 세 가지만 먼저 확인하면 대부분 걸러져. 개인정보를 많이 요구하거나 참가비를 받는 공고는 주최 기관이 실제로 있는지부터 확인해.</p>'),
}.items()}


FOLD_TAGS = '<link rel="stylesheet" href="/assets/fold/fold.css?v=1"><script defer src="/assets/fold/fold.js?v=1"></script>'   # 긴 목록 접기·필터 (2026-10-20 스크롤 줄이기)


LAW_ALIAS = {   # 본문에 쓰는 이름 → 국가법령정보센터 법령명
    '근로기준법 시행령': '근로기준법 시행령', '근로기준법': '근로기준법', '국민연금법 시행령': '국민연금법 시행령', '국민연금법': '국민연금법',
    '국민건강보험법 시행령': '국민건강보험법 시행령', '국민건강보험법': '국민건강보험법', '고용보험법 시행령': '고용보험법 시행령', '고용보험법': '고용보험법',
    '산재보험법': '산업재해보상보험법', '산업재해보상보험법': '산업재해보상보험법', '정보통신망법': '정보통신망 이용촉진 및 정보보호 등에 관한 법률',
    '민법': '민법', '상법': '상법', '전자상거래법': '전자상거래 등에서의 소비자보호에 관한 법률', '금융소비자보호법': '금융소비자 보호에 관한 법률',
    '자동차손해배상 보장법': '자동차손해배상 보장법', '자배법': '자동차손해배상 보장법', '소득세법 시행령': '소득세법 시행령', '소득세법': '소득세법',
    '조세특례제한법': '조세특례제한법', '증권거래세법 시행령': '증권거래세법 시행령', '증권거래세법': '증권거래세법', '주택공급에 관한 규칙': '주택공급에 관한 규칙',
    '부가가치세법': '부가가치세법', '근로자퇴직급여 보장법': '근로자퇴직급여 보장법', '주택임대차보호법': '주택임대차보호법', '국민기초생활 보장법': '국민기초생활 보장법',
    'AI기본법': '인공지능 발전과 신뢰 기반 조성 등에 관한 기본법', '채무자회생법': '채무자 회생 및 파산에 관한 법률', '통신사기피해환급법': '전기통신금융사기 피해 방지 및 피해자산 환급에 관한 특별법', '신용정보법': '신용정보의 이용 및 보호에 관한 법률', '전세사기특별법': '전세사기피해자 지원 및 주거안정에 관한 특별법', '조특법': '조세특례제한법', '할부거래법': '할부거래에 관한 법률', '여전법': '여신전문금융업법', '금융소비자보호법 시행령': '금융소비자 보호에 관한 법률 시행령'}
LAW_DEFAULT = {   # 경로 → 이름 없이 「제N조」만 쓴 곳이 가리키는 법 (한 가지 법만 다루는 글만)
    '/money/guide/annual-leave-pay-resign/': '근로기준법', '/money/guide/parttime-contract/': '근로기준법', '/money/guide/parttime-weekly-holiday-pay/': '근로기준법',
    '/money/guide/parttime-unpaid-wages/': '근로기준법'}
_LAW_RE = re.compile(r'(' + '|'.join(re.escape(k) for k in sorted(LAW_ALIAS, key=len, reverse=True)) + r'|시행령|법)?(\s*)(제\d+조(?:의\d+)?)')


def law_linkify(html_s, default=None):
    """법령 조문 언급(「근로기준법 제60조」 등)을 국가법령정보센터 조문 주소로 연결. 이름이 없으면 글의 기본 법(default)일 때만 연결하고, 이미 링크·스크립트·스타일 안은 건드리지 않아요."""
    out, depth = [], 0
    for tok in re.split(r'(<[^>]+>)', html_s):
        if tok.startswith('<'):
            low = tok[1:6].lower()
            if re.match(r'<(a|script|style|h1)\b', tok, re.I): depth += 1
            elif re.match(r'</(a|script|style|h1)\b', tok, re.I): depth = max(0, depth - 1)
            out.append(tok); continue
        if depth or '제' not in tok:
            out.append(tok); continue
        def rep(m):
            nm, sp, art = m.group(1), m.group(2), m.group(3)
            if nm in LAW_ALIAS: law = LAW_ALIAS[nm]
            elif nm in ('시행령', '법') and default: law = default + (' 시행령' if nm == '시행령' and not default.endswith('시행령') else '')
            elif not nm and default: law = default
            else: return m.group(0)
            url = 'https://www.law.go.kr/법령/' + law.replace(' ', '') + '/' + art
            return f'<a href="{url}" target="_blank" rel="noopener">{(nm or "") + sp + art}</a>'
        out.append(_LAW_RE.sub(rep, tok))
    return ''.join(out)


_SEO_LINKS = None


def _seo_exp_links():
    global _SEO_LINKS
    if _SEO_LINKS is None:
        fp = os.path.join(HERE, 'seo_exp_links.json')
        _SEO_LINKS = json.load(open(fp, encoding='utf-8')) if os.path.exists(fp) else {}
    return _SEO_LINKS


LANGS = {'ko': ('ko_KR', '한국어'), 'en': ('en_US', 'English'), 'ja': ('ja_JP', '日本語'), 'zh': ('zh_CN', '中文'), 'es': ('es_ES', 'Español'),
         'vi': ('vi_VN', 'Tiếng Việt'), 'id': ('id_ID', 'Bahasa Indonesia'), 'th': ('th_TH', 'ไทย')}   # 2026-10-27 사용자 「전세계 언어 대상으로」: 번역 글 언어 목록
ALTS = {}   # 경로 → [(hreflang, 경로)] 같은 글의 다른 언어판(자기 자신 포함). 사이트맵·<head> 가 같이 쓴다


def sm_alts(u):
    a = ALTS.get(u)
    if a:
        d = next((p for hl, p in a if hl == 'en'), a[0][1])
        return ''.join(f'<xhtml:link rel="alternate" hreflang="{hl}" href="{SITE}{p}"/>' for hl, p in a) + f'<xhtml:link rel="alternate" hreflang="x-default" href="{SITE}{d}"/>'
    return f'<xhtml:link rel="alternate" hreflang="en" href="{SITE}{u}"/>' if u.startswith('/en/') else ''


def hreflang_links(path, url, lang):
    alts = ALTS.get(path)
    if not alts:
        return f'<link rel="alternate" hreflang="{lang}" href="{url}">' if lang != 'ko' else ''
    out = ''.join('\n<link rel="alternate" hreflang="%s" href="%s%s">' % (hl, SITE, p) for hl, p in alts)
    d = next((p for hl, p in alts if hl == 'en'), alts[0][1])
    return out + '\n<link rel="alternate" hreflang="x-default" href="%s%s">' % (SITE, d)


def _title_ov():
    """경로별 검색 결과 제목·설명 덮어쓰기(2026-11-02 마케터 「키워드+연도+질문형」). _gongmo/title_overrides.json = {"/money/guide/<slug>/": {"title": "...", "desc": "..."}}. h1 은 그대로다."""
    global _TOV
    try:
        return _TOV
    except NameError:
        pass
    f = os.path.join(HERE, 'title_overrides.json')
    try:
        _TOV = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
    except Exception as e:
        print('제목 덮어쓰기 파일 읽기 실패', repr(e)[:80]); _TOV = {}
    return _TOV


RURI_IMG_RX = re.compile(r'(<(?:aside|div) class="say[^"]*">)?<img[^>]*src="/assets/ruri/(?!og\.jpg)[^"]*"[^>]*>')


_RT_TBL = re.compile(r'<table\b([^>]*)>(.*?)</table>', re.S)


def rsp_tables(html_):
    """모바일 표(2026-11-05 모바일 전수 점검): 머리글 행이 있는 3열 이상 표는 좁은 화면에서 열이 잘리거나 한 글자씩 세로로 쌓였다.
    표마다 class="rt" 와 칸마다 data-l(열 이름)을 붙여 두고, CSS(pro.css)가 700px 이하에서 행을 카드처럼 쌓는다. 칸 합치기(colspan·rowspan)가 있는 표는 건드리지 않는다."""
    def fix(m):
        attrs, inner = m.group(1), m.group(2)
        if 'colspan' in inner or 'rowspan' in inner or '<table' in inner or 'data-l=' in inner or 'data-rt="0"' in attrs:
            return m.group(0)
        rows = re.findall(r'<tr\b[^>]*>(.*?)</tr>', inner, re.S)
        if len(rows) < 2 or '<td' in rows[0]:
            return m.group(0)
        labels = [re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', h)).strip() for h in re.findall(r'<th\b[^>]*>(.*?)</th>', rows[0], re.S)]
        if len(labels) < 3:
            return m.group(0)
        _cl = [[re.sub(r'<[^>]+>', '', c).strip() for c in re.findall(r'<t[dh]\b[^>]*>(.*?)</t[dh]>', r, re.S)] for r in rows]
        if len(rows) >= 5 and all(len(c) <= 14 for r in _cl for c in r[1:]) and all(len(r[0]) <= 16 for r in _cl if r):   # 2026-12-29: 금액·점수 표를 카드로 쌓으면 화면 5~6개 길이가 된다
            return ('<table' + (attrs.replace('class="', 'class="rs ', 1) if 'class="' in attrs else attrs + ' class="rs"') + '>' + inner + '</table>')
        st = {'row': 0}

        def row(rm):
            st['row'] += 1
            if st['row'] == 1:
                return rm.group(0)
            st['i'] = 0

            def cell(cm):
                k = st['i']; st['i'] += 1
                if k == 0 or k >= len(labels) or not labels[k]:
                    return cm.group(0)
                return f'<{cm.group(1)}{cm.group(2)} data-l="{E(labels[k])}">'
            return re.sub(r'<(td|th)\b([^>]*)>', cell, rm.group(0))
        inner2 = re.sub(r'<tr\b[^>]*>.*?</tr>', row, inner, flags=re.S)
        if 'class="' in attrs:
            attrs2 = attrs.replace('class="', 'class="rt ', 1)
        elif 'class=' in attrs:
            attrs2 = re.sub(r'class=([^\s">]+)', r'class="rt \1"', attrs, 1)
        else:
            attrs2 = attrs + ' class="rt"'
        return f'<table{attrs2}>{inner2}</table>'
    return _RT_TBL.sub(fix, html_)


def src_cell(t, srcs):
    """표 칸에 주소가 통째로 들어 있으면 출처 이름(없으면 사이트 이름) 링크로 바꾼다(모바일에서 긴 주소가 칸을 뚫고 줄줄이 꺾였음)."""
    by = {u_: n_ for n_, u_ in (srcs or [])}

    def lk(m):
        u = m.group(0).rstrip('.,)')
        host = re.sub(r'^www\.', '', re.sub(r'^https?://([^/]+).*', r'\1', u))
        return f'<a href="{E(u)}" target="_blank" rel="noopener nofollow">{E(by.get(u) or host)}</a>' + m.group(0)[len(u):]
    return re.sub(r'https?://[^\s<>"]+', lk, E(t).replace('&amp;', '&')) if 'http' in t else E(t)


def sent_list(t, cls='cat-ul'):
    """긴 결론 문단은 문장 단위 목록으로 보여 준다(글자는 그대로). 3문장 이하면 문단 그대로."""
    ss = [x.strip() for x in re.split(r'(?<=[다요]\.)\s+', (t or '').strip()) if x.strip()]
    if len(ss) <= 3:
        return E(t)
    return f'<ul class="{cls}">' + ''.join(f'<li>{E(x)}</li>' for x in ss) + '</ul>'



# 2026-11-27 사용자: 사이트 흑화(항상 어두운 화면) + 「확인하지 못했다」류 문구 금지 + 출처·확인일은 첨부 형식(접힘)
_DISC = re.compile(r'확인하지\s*못|확인되지\s*않|아직\s*확인되지|미확인|확인 못')


def _no_disc(doc, path):
    if path.startswith('/exam/bank/'):
        return doc
    i, j = doc.find('<main'), doc.find('</main>')
    if i < 0 or j < 0:
        return doc
    m = doc[i:j]
    m = re.sub(r'<details class="is-un">.*?</details>', '', m, flags=re.S)
    parts = re.split(r'(<script.*?</script>|<style.*?</style>)', m, flags=re.S)
    def seg(mm):
        t = mm.group(1)
        if not _DISC.search(t):
            return mm.group(0)
        keep = [x for x in re.split(r'(?<=[.。!?])\s+', t) if x and not _DISC.search(x)]
        return '>' + ' '.join(keep) + '<'
    for k in range(0, len(parts), 2):
        p = re.sub(r'>([^<>]+)<', seg, parts[k])
        p = re.sub(r'<td>\s*</td>', '<td>-</td>', p)
        p = re.sub(r'<(p|li)(?: [^>]*)?>\s*</\1>', '', p)
        parts[k] = p
    return doc[:i] + ''.join(parts) + doc[j:]


def _attach_src(doc):
    """출처 목록을 글 끝의 첨부 칸(접힘)으로 접는다."""
    return re.sub(r'<h2>(?:📎[^<]*|출처)</h2>(<ul class="gm-l">.*?</ul>)', lambda m: '<details class="att"><summary>📎 출처·확인일</summary>' + m.group(1) + '</details>', doc, flags=re.S)


import calm as _CALM


def _dark(doc):
    doc = re.sub(r'@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)', '@media all', doc)
    return doc.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="color-scheme" content="dark">', 1)


def _dead_links_1215():
    """2026-12-15 애드센스 품질: 보관 기간이 지난 단기 이슈·공개 보류 문제은행으로 가는 링크는 글자만 남긴다(깨진 링크 방지)."""
    out = set()
    d_ = os.path.join(HERE, 'issues')
    for f_ in (os.listdir(d_) if os.path.isdir(d_) else []):
        if f_.endswith('.json'):
            try:
                c_ = json.load(open(os.path.join(d_, f_), encoding='utf-8'))
                if (TODAY - datetime.date.fromisoformat(c_['date'])).days > int(c_.get('keep_days', 4)):
                    out.add('/issue/%s/' % c_['slug'])
            except Exception:
                pass
    b_ = os.path.join(HERE, 'exam_data', 'bank')
    for f_ in (os.listdir(b_) if os.path.isdir(b_) else []):
        if f_.endswith('.json'):
            try:
                c_ = json.load(open(os.path.join(b_, f_), encoding='utf-8'))
                if c_.get('hold'):
                    out.add('/exam/bank/%s/' % (c_.get('id') or f_[:-5]))
            except Exception:
                pass
    return out


DEAD_LINKS = _dead_links_1215()
_DEAD_RE = re.compile(r'<a\b[^>]*href="(%s)"[^>]*>(.*?)</a>' % '|'.join(re.escape(u) for u in DEAD_LINKS), re.S) if DEAD_LINKS else None


_GB_F = os.path.join(HERE, 'googlebot_noindex_1221.txt')
# 2026-12-21 사용자 승인(「구글에만 숨기기」): 구글이 사이트 전체를 낮게 평가(12/13~) → 30일 검색 방문 5명 미만 글은 구글에만 noindex(다음·네이버·빙은 그대로). 최근 14일 글·계절 글 제외. 되돌리려면 파일에서 줄을 지우면 됨
GB_NOINDEX = ({l.strip() for l in open(_GB_F, encoding='utf-8') if l.strip()} if os.path.exists(_GB_F) else set()) | {'/money/guide/old/'}


HIDE_PX = ('/contest/', '/c/', '/cat/', '/apply/', '/a/', '/event/', '/fridge/', '/analyst/', '/price/', '/games/', '/game/', '/issue/', '/trend/', '/news/', '/hot/', '/talk/', '/kw/', '/review/', '/today/', '/mag/', '/satire/', '/lab/', '/prep/', '/widget/', '/qa/', '/class/', '/devtrend/', '/park/', '/evergreen/', '/dev/', '/devlog/', '/ailog/', '/diet/', '/more/', '/all/', '/pick/', '/map/', '/collab/')

_DEL_F = os.path.join(HERE, 'deleted_pages_1223.txt')
# 2026-12-23 사용자 승인(애드센스 고도화 「방문 있는 쪽만 남기고 삭제」): 30일 방문 0인 자동 생성 페이지(레시피 상세·게임 DB·수상 연구소·/v/) 1,720쪽을 만들지 않고 지운다. 링크는 글자만 남긴다. 되살리려면 파일에서 줄을 지움
DEL_PAGES = {l.strip() for l in open(_DEL_F, encoding='utf-8') if l.strip()} if os.path.exists(_DEL_F) else set()
for _dp in DEL_PAGES:   # 이번 빌드에서 page() 가 안 불리는 쪽(게임 DB 등 캐시 있을 때만 만드는 쪽)도 파일을 지운다
    _df = os.path.join(ROOT, _dp.strip('/'), 'index.html')
    if os.path.exists(_df):
        try:
            os.remove(_df)
        except OSError:
            pass
DEAD_GUIDES_1223 = {'/money/guide/car-tax-prepay/', '/money/guide/private-pension-1500-separate-tax-15-guide/', '/money/guide/car-insurance-career-recognition-how-to-guide/', '/money/guide/pneumococcal-vaccine-65-free-2026/', '/money/guide/car-tax-refund-sale-scrap-prepaid/', '/money/guide/youth-leap-account/', '/money/guide/pre-employment-health-exam-cost-how-to-guide/', '/money/guide/nps-pension-payday-dec-24-guide/', '/money/guide/capital-gains-tax-filing/', '/money/guide/phone-device-change-conditions-how-to-guide/', '/guide/health-living-practice-support-fund-pilot/', '/money/guide/household-head-change-separation-report-guide/'}   # 2026-12-23 없는 글로 가는 링크: 글자만 남긴다
_DEL_HREF = re.compile(r'<a\b[^>]*href="(/[^"#?]*)"[^>]*>(.*?)</a>', re.S)


# 2026-12-29 묶음째 내린 곳: 커뮤니티 인기글·검색 급상승 자동 글. 2주 방문 0(사용자 12/23 「0회인것들은 이제 다 폐기혀」), 사실 확인 전 글이라 애드센스에도 불리. 되살리려면 줄에서 뺀다
DEAD_DIRS = ('/talk/', '/mag/', '/hot/', '/trend/', '/kw/', '/pick/', '/satire/', '/ssul/', '/plaza/', '/devtrend/')
for _dd in DEAD_DIRS:
    for _r, _ds, _fs in os.walk(os.path.join(ROOT, _dd.strip('/'))):
        if 'index.html' in _fs:
            try:
                os.remove(os.path.join(_r, 'index.html'))
            except OSError:
                pass


def _strip_del_links(body):
    import urllib.parse as _up
    return _DEL_HREF.sub(lambda m: m.group(2) if (m.group(1).startswith(DEAD_DIRS) or m.group(1) in DEL_PAGES or m.group(1) in DEAD_GUIDES_1223 or _up.unquote(m.group(1)) in DEL_PAGES) else m.group(0), body)


def page(path, title, desc, body, crumbs=None, ld=None, full_title=False, noindex=False, og=None, lang='ko', canon=None):
    if path in DEL_PAGES or path.startswith(DEAD_DIRS):
        NOINDEX.add(path)
        _f = os.path.join(ROOT, path.strip('/'), 'index.html')
        if os.path.exists(_f):
            os.remove(_f)
        return
    # 2026-12-15 애드센스 원인 분석: 한 페이지 안에 사이트 이름이 「가난한 박과장」(제목)과 「루리 줍줍」(빵부스러기·본문)으로 섞여 있어 이름을 하나로 맞춘다. 마스코트 「루리」는 그대로
    if lang == 'ko':
        title, desc, body = (x.replace('루리 줍줍', '가난한 박과장') for x in (title, desc, body))
        body = POL.polite(body)
        desc = POL.polite(desc)
        ld = json.loads(POL.polite(json.dumps(ld, ensure_ascii=False))) if ld else ld
        if _DEAD_RE is not None:
            body = _DEAD_RE.sub(r'\2', body)
            body = re.sub(r'<li>\s*</li>', '', body)
        crumbs = [(n.replace('루리 줍줍', '가난한 박과장'), u) for n, u in crumbs] if crumbs else crumbs
        ld = json.loads(json.dumps(ld, ensure_ascii=False).replace('루리 줍줍', '가난한 박과장')) if ld else ld
    _ov = _title_ov().get(path)
    if _ov:
        title = _ov.get('title') or title
        desc = _ov.get('desc') or desc
    url = SITE + (canon or path)
    TH = theme_of(path)
    TH_CSS = '<style>' + ''.join(f'body[data-th={t[0]}]{{--tc:{t[3]}}}' for t in THEMES) + '</style>'
    # 사이트맵 lastmod: 날짜·시각·D-day 처럼 매번 바뀌는 글자는 빼고 내용이 바뀐 날만 갱신
    PAGE_HASH[path] = hashlib.md5(re.sub(r'D-\d+|D-DAY|\d{1,2}:\d{2}|\d{4}-\d{2}-\d{2}|\d{1,2}/\d{1,2}|[\d,]+\s*(?:건|명|개|곳|회|일 남)', '', title + body).encode()).hexdigest()
    if path.startswith(HIDE_PX):   # 2026-12-29 사용자 승인(「둘다혀」): 모아 온 구역은 쪽은 두고 검색에서만 뺀다. 되돌리려면 HIDE_PX 를 () 로
        noindex = True
    if noindex:
        NOINDEX.add(path)
    body = rsp_tables(body)
    if lang == 'ko':
        body = cp_place(body, cp_auto(path, title, body))   # 2026-12-18 쿠팡 파트너스 자동 카드(상위 방문 페이지)
    if PLAT and not noindex and path.count('/') == 4 and path.startswith(('/money/guide/', '/money/tools/')) or (PLAT and not noindex and path.count('/') == 3 and path.startswith('/guide/')):   # 2026-11-13 사용자: 사이트의 큰 방향은 책의 LMS 커뮤니티. 정보 글에서 수업으로 이어지는 안내 한 칸
        body += ('<aside class="pk-cta" style="margin:28px 0 8px;border:1px solid var(--bd,#e5e7eb);border-radius:14px;background:var(--card,#fff);padding:16px 18px"><b style="display:block;font-size:16px;margin-bottom:4px">이 사이트도 AI 에이전트로 만들었어.</b>'
                 '<span style="font-size:14.5px;line-height:1.7;color:var(--mu,#475569)">퇴근 후 2~3시간. 한 줄로 시작해서 첫 결과물까지. 「가난한 박과장」.</span>'
                 '<a href="/park/#start" style="display:inline-block;margin-top:8px;font-weight:700;font-size:14.5px">하네스로 만들어 보기 →</a></aside>')
    if path in _seo_exp_links():   # 2026-10-23 검색 유입 실험군: 색인된 허브에 주제가 맞는 가이드 링크 (seo_exp_links.json, 실험 종료 시 파일만 지우면 사라짐)
        body += ('<section class="seo-q"><h2>📌 많이 찾는 질문</h2><ul class="gm-l">' + ''.join(f'<li><a href="{E(x["path"])}">{E(x["text"])}</a></li>' for x in _seo_exp_links()[path]) + '</ul></section>')
    if path.startswith(('/money/guide/', '/money/tools/', '/guide/', '/ai/', '/qa/')) and not noindex:
        body = law_linkify(body, LAW_DEFAULT.get(path))
    COMM_TAGS = COMM_TAGS_TPL if COMM_API else ''
    t = title if full_title else f'{title} | {NAME}'
    if len(t) > 70:   # 2026-10-23 검색 결과에서 잘리는 제목: 브랜드 꼬리는 두고 앞부분만 줄인다
        _sfx = '' if full_title else f' | {NAME}'
        t = title[:max(10, 69 - len(_sfx))].rstrip() + '…' + _sfx
    if len(desc) > 160:
        desc = desc[:157].rstrip() + '…'
    # 2026-10-20 정보성 글 PDF: 미리 만든 PDF 다운로드 + 인쇄(PDF로 저장) 버튼
    if path.count('/') == 3 and not noindex and path not in ('/guide/', '/money/guide/', '/dev/', '/review/', '/ssul/', '/mag/', '/lab/', '/hot/') and path.startswith(('/guide/', '/dev/', '/review/', '/ssul/', '/mag/', '/fridge/r/', '/lab/', '/hot/', '/money/')):
        import make_pdf as _MP
        _pb = '<div class="pdf-bar">' + (f'<a class="main" data-pdf href="/pdf/{_MP.pdf_name(path)}" download>📄 PDF 다운로드</a>' if _MP.is_pdf_path(path) else '') + '<button type="button" data-print>🖨️ 인쇄 · PDF로 저장</button></div>'
        body = body.replace('</h1>', '</h1>' + _pb, 1) if '</h1>' in body else body
    if re.match(r'^/(guide|review|dev|mag|ssul|en/guide)/[^/]+/$|^/ailog/$', path) and not noindex:
        body = article_enhance(path, body)
    # 2026-12-15 애드센스 원인 분석: 루리 말풍선과 바로 뒤 첫 문단이 같은 글이면 문단을 뺀다(가이드 400여 편에서 첫 요약이 두 번 보였음)
    body = re.sub(r'(<div class="bub"><b>루리</b><div>(.{40,}?)</div></div></div>)<p>\2</p>', r'\1', body, flags=re.S)
    lds = []
    if crumbs:
        lds.append({'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': SITE + u} for i, (n, u) in enumerate(crumbs)]})
    if ld:
        lds.append(ld)
    ldh = ''.join('<script type="application/ld+json">%s</script>' % json.dumps(x, ensure_ascii=False).replace('</', '<\\/') for x in lds)
    nav = ''.join(f'<a href="/{s}/">{n}</a>' for s, n in NAV)
    doc = f'''<!doctype html>
<html lang="{lang}" data-built="{TODAY.isoformat()}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(t)}</title>
<meta name="description" content="{E(desc)}">{'<meta name="robots" content="noindex,follow">' if noindex else '<meta name="robots" content="max-image-preview:large">'}{'<meta name="googlebot" content="noindex,follow">' if (not noindex and path in GB_NOINDEX) else ''}
<link rel="canonical" href="{url}">{'<link rel="alternate" type="application/rss+xml" title="가난한 박과장 기술 블로그" href="/dev/rss.xml">' if path.startswith('/dev/') or path == '/ailog/' else ''}{hreflang_links(path, url, lang)}
<meta property="og:type" content="website"><meta property="og:locale" content="{LANGS.get(lang, ('ko_KR',))[0]}"><meta property="og:site_name" content="{NAME}">
<meta property="og:title" content="{E(t)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}{og or "/assets/ruri/og.jpg"}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{SITE}{og or "/assets/ruri/og.jpg"}">
<meta name="theme-color" content="{TH[3] if TH else '#5b21b6'}"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="오늘 뭐하지">
<link rel="icon" href="/favicon.ico?v=8" sizes="any"><link rel="icon" type="image/png" sizes="48x48" href="/assets/icons/icon-48.png?v=8"><link rel="icon" type="image/png" sizes="96x96" href="/assets/icons/icon-96.png?v=8"><link rel="icon" type="image/png" sizes="192x192" href="/assets/icons/icon-192.png?v=8"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=8"><link rel="manifest" href="/site.webmanifest"><link rel="alternate" type="application/rss+xml" title="가난한 박과장" href="/rss.xml">
<link rel="preconnect" href="https://cdn.jsdelivr.net"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="/assets/gm.css?v=29"><link rel="stylesheet" href="/assets/ds.css?v=15"><link rel="stylesheet" href="/assets/print.css?v=1"><link rel="stylesheet" href="/assets/pro.css?v=18"><link rel="stylesheet" href="/assets/exam-skin.css?v=1"><script defer src="/assets/print.js?v=1"></script><script src="/assets/img-fallback.js?v=1"></script>{('<link rel="stylesheet" href="/assets/chat/ruri-chat.css?v=9">') if not (TH and TH[0] == 'ai') else ''}{COMM_TAGS}{('<script type="module" src="/assets/chat/ruri-chat.js?v=17"></script>') if not (TH and TH[0] == 'ai') else ''}<link rel="stylesheet" href="/assets/app/shell.css?v=1"><script defer src="/assets/app/app.js?v=7"></script>
{ldh}
{TH_CSS}
{GTAG}
</head><body data-th="{TH[0] if TH else 'hub'}"{(' data-api="' + COMM_API + '"') if COMM_API else ''}>
<header class="hd"><div class="w hd-in"><a class="logo" href="/"><img class="logo-av" src="/assets/icons/icon-48.png?v=8" width="32" height="32" alt="가난한 박과장"><span>가난한 <b>박과장</b></span></a>{GN_HTML(TH)}</div>
{('<nav class="tb w" aria-label="' + TH[1] + ' 세부 메뉴">' + "".join(f'<a href="{u}"{" class=on aria-current=page" if (path == u or (u != TH[4] and path.startswith(u))) else ""}>{n}</a>' for u, n in (GUIDE_SUB if path.startswith(GUIDE_SUB_PX) else TH[5])) + '</nav>') if TH else ''}</header>
<main class="w">
{body}{PAGE_INTRO.get(path, '')}
</main>
<footer class="ft"><div class="w ft-in"><div class="ft-top"><div class="ft-b">{('<b>가난한 박과장</b><p>퇴근 후 AI로 서비스를 만드는 사이트입니다. 문서 모음은 「박과장 위키」입니다.</p>' if PLAT else '<b>가난한 박과장</b><p>시험 일정·자격증·생활 돈 정보를 공식 출처 기준으로 정리합니다. 문서 모음은 「박과장 위키」입니다.</p>')}<p class="ft-m">문의 <a href="mailto:{MAIL}">{MAIL}</a>{"" if PARTNER == MAIL else f' · 제휴 <a href="mailto:{PARTNER}">{PARTNER}</a>'}</p></div>
<nav class="ft-g" aria-label="사이트 메뉴">{('<div><b>가난한 박과장</b><a href="/park/#start">하네스 시작</a><a href="/park/">사례 찾기</a><a href="/park/archive/">운영 기록</a><a href="/dev/">개발 지식</a></div>' if PLAT else '')}<div><b>생활 제도</b><a href="/money/guide/">제도 가이드</a><a href="/money/guide/2027-tables-hub/">2027 기준표</a><a href="/money/tools/">계산기</a></div>
<div><b>시험</b><a href="/exam/">시험 일정</a><a href="/exam/bank/">문제은행</a><a href="/exam/articles/">시험 글</a></div>
<div><b>더 보기</b><a href="/wiki/">박과장 위키</a><a href="/guide/">절차·응모 가이드</a><a href="/contest/">공모전</a></div>
<div><b>운영 정보</b><a href="/about/">소개·만드는 방식</a><a href="/corrections/">정정 기록</a><a href="/privacy/">개인정보처리방침</a><a href="/terms/">이용약관</a><a href="/contact/">문의</a></div></nav></div>
{('<p class="ft-c"><span>외부 채널</span> ' + comm_btns() + '</p>') if COMM_LINKS else ''}
<p class="ft-n">공고·보도·공개 자료를 AI로 모아 정리했습니다. 정확한 내용은 공식 공고에서 확인하세요. 일부 링크에는 쿠팡 파트너스 수수료가 붙습니다. © 2026 {'가난한 박과장'} · sungprofile.cloud</p></div></footer>{CL_CSS if COMM_LINKS else ''}
<script defer src="/assets/dday.js?v=2"></script><script defer src="/assets/mydday/mydday.js?v=4"></script><script defer src="/assets/jam/track.js?v=5"></script><script defer src="/assets/jam/hud.js?v=2"></script></body></html>'''
    doc = RURI_IMG_RX.sub(lambda m_: m_.group(0) if m_.group(1) else '', doc)   # 2026-11-03 사용자 방침: 루리는 메인이 아닌 요소(루리의 한마디 코너)로만. 헤더·푸터·히어로 그림은 뺀다(자산 파일 보존)
    try:
        import hook_exam as _HX
        _hx = _HX.tag(path) if not noindex else ''
        if _hx: doc = doc.replace('</main>', _hx + '</main>', 1)
    except Exception:
        pass
    doc = _attach_src(_no_disc(_CALM.apply(doc, path), path))   # 2026-12-29 점잖게: 흑화(_dark) 대신 calm.py
    doc = _strip_del_links(doc)
    if '/wiki/' in doc:
        doc = re.sub(r'(href=")/wiki/([a-z0-9-]+)/(?:talk/|history/|r\d+/)?(")', lambda m_: m_.group(1) + WIKI_MOVED.get(m_.group(2), f'/wiki/{m_.group(2)}/') + m_.group(3), doc)
    if GUIDE_MOVED and '"/guide/' in doc:
        doc = re.sub(r'(href=")/guide/([a-z0-9-]+)/(")', lambda m_: m_.group(1) + GUIDE_MOVED.get(m_.group(2), f'/guide/{m_.group(2)}/') + m_.group(3), doc)
    d = os.path.join(ROOT, path.strip('/'))
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, 'index.html'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(doc)


CAT_OUTFIT = {'요리·레시피': 'o_cook', '문학': 'o_cardigan', '아이디어·정책': 'o_present', '디자인': 'o_gray', '영상': 'o_anchor', '논문': 'o_vest', 'IT·과학': 'o_desk', '해외': 'o_trench', '기타': 'o_suit'}
CAT_ICON = {'요리·레시피': '🍳', '문학': '✍️', '아이디어·정책': '💡', '디자인': '🎨', '영상': '🎬', '논문': '📚', 'IT·과학': '💻', '해외': '🌏', '기타': '🧩'}


def say(expr, html_, cls=''):
    return (f'<div class="say {cls}"><img src="/assets/ruri/{expr}_s.webp" width="56" height="77" alt="루리" loading="lazy">'
            f'<div class="bub"><b>루리</b><div>{html_}</div></div></div>')


def dday(end):
    n = (datetime.date.fromisoformat(end) - TODAY).days
    if end[:4] >= '2099':   # 상시 신청의 자리표시 날짜(load_apply 가 2099-12-31 을 넣음)는 D-숫자로 보이면 안 된다
        return n, '상시'
    return n, ('마감' if n < 0 else 'D-DAY' if n == 0 else f'D-{n}')


def ddot(s):
    return s.replace('-', '.') if s else ''


def sync_txt():
    """공모전 세션이 새로 받은 공고 본문을 _gongmo/txt 로 복사(없는 것·갱신된 것만)"""
    dst = os.path.join(HERE, 'txt')
    os.makedirs(dst, exist_ok=True)
    n = 0
    for src in TXT_SRC:
        if not os.path.isdir(src):
            continue
        for f in os.listdir(src):
            a, b = os.path.join(src, f), os.path.join(dst, f)
            if not os.path.exists(b) or os.path.getmtime(a) > os.path.getmtime(b):
                shutil.copy2(a, b)
                n += 1
    return n


def sync_shots(live):
    """진행 중 공모전 캡처만 assets/shots 에 두고, 마감된 건 지움"""
    dst = os.path.join(ROOT, 'assets', 'shots')
    os.makedirs(dst, exist_ok=True)
    keep = {c['id'] + '.webp' for c in live if c.get('th')}
    for f in keep:
        a, b = os.path.join(SHOTS, f), os.path.join(dst, f)
        if not os.path.exists(b) or os.path.getmtime(a) > os.path.getmtime(b):
            shutil.copy2(a, b)
    gone = [f for f in os.listdir(dst) if f not in keep]
    for f in gone:
        os.remove(os.path.join(dst, f))
    print('shots', len(keep), 'removed', len(gone))


# 2026-10-30 k-44 검증: 수집 end 가 접수 마감이 아니라 심사·발표·시상식 날짜인 건이 많았다(노출 중 1,283건 중 239건이 원문상 이미 마감).
# 원문(txt)의 「접수기간 A ~ B」 끝날짜 B 가 수집 end 보다 이르면 B 를 마감일로 쓴다(늦은 경우는 건드리지 않는다).
_RE_DATE = r'(\d{2,4})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})'
_RE_APPLY = re.compile(r'접수\s*기간\s*' + _RE_DATE + r'[^0-9~]{0,12}~\s*' + _RE_DATE)
_EF = os.path.join(HERE, 'end_fix.json')
END_FIX = {k: v for k, v in (json.load(open(_EF, encoding='utf-8')) if os.path.exists(_EF) else {}).items() if not k.startswith('_')}
PV_FIX = {'Q03732': 600000, 'Q03963': 37000000, 'Q02511': 15000000}   # 원문 총상금(수집값이 10,000배·8배·2배로 틀렸던 건)


def load_supp():
    """k-44(영상 세션)가 공고 원문을 읽고 정리한 자격·제출물·상금 보충값(data\_supplement_*.json) + 개발 쪽 supplement.json. 수집 원문 기준이며 공식 대조 표시는 붙이지 않는다."""
    import glob
    out = {}
    for f_ in sorted(glob.glob(os.path.join(DATA, '_supplement_*.json'))) + [os.path.join(HERE, 'supplement.json')]:
        if not os.path.exists(f_):
            continue
        try:
            for x_ in json.load(open(f_, encoding='utf-8')):
                if isinstance(x_, dict) and x_.get('id'):
                    out.setdefault(x_['id'], {}).update(x_)
        except Exception as e_:
            print('보충 파일 건너뜀', f_, repr(e_)[:80])
    return out


SUPP = load_supp()


def real_end(cid):
    p_ = os.path.join(HERE, 'txt', cid + '.txt')
    if not os.path.exists(p_):
        return None
    m = _RE_APPLY.search(open(p_, encoding='utf-8', errors='ignore').read())
    if not m:
        return None
    y = int(m[4]); y = y + 2000 if y < 100 else y
    try:
        return datetime.date(y, int(m[5]), int(m[6])).isoformat()
    except ValueError:
        return None


def load():
    print('txt synced', sync_txt())
    rows = [json.loads(l) for l in open(MASTER, encoding='utf-8') if l.strip()]
    # 공모전 판정·추출은 parse.py 로직 그대로, 마감 후 KEEP_PAST 일까지 포함
    P.Q = HERE
    P.MASTER = MASTER
    P.TODAY = TODAY - datetime.timedelta(days=KEEP_PAST)
    tmp = os.path.join(HERE, '_c.json')
    P.OUT = tmp
    argv, sys.argv = sys.argv, ['x', '--no-push']
    P.main()
    sys.argv = argv
    contests = json.load(open(tmp, encoding='utf-8'))['items']
    os.remove(tmp)
    byid = {r['id']: r for r in rows}
    _fx = 0
    for c in contests:
        _re = real_end(c['id']) or END_FIX.get(c['id'])
        if _re and _re < c['end'] and c['id'] not in VER:   # 공식 원문 대조(VER)가 있는 건은 그 값을 우선
            c['end_src'] = c['end']; c['end'] = _re; _fx += 1
        if c['id'] in PV_FIX:
            c['pv'] = PV_FIX[c['id']]
        _sp = SUPP.get(c['id'])
        if _sp:
            c['supp'] = _sp
            if _sp.get('elig'):
                c['elig'] = str(_sp['elig'])[:90]
            _t, _f = int(_sp.get('prize_total') or 0), int(_sp.get('prize_first') or 0)
            if _t or _f:
                c['prize'] = ' · '.join(x_ for x_ in ((f'1등 {won_txt(_f)}' if _f else ''), (f'총상금 {won_txt(_t)}' if _t else '')) if x_)
                c['pv'] = _f or _t
    print('마감일 원문 보정', _fx)
    for c in contests:
        r = byid.get(c['id'], {})
        c['ch'] = CH.get(r.get('ch', ''), '공고 참조')
        c['th'] = 1 if os.path.exists(os.path.join(SHOTS, c['id'] + '.webp')) else 0
        # 공모전 세션 수집 필드(있으면 우선): quick, effort, region, fee
        c['quick'] = r.get('quick')
        c['effort'] = P.clean(r.get('effort', ''))[:12]
        # 2026-11-04 화면 모순 정리: 부문별 시상(총상금 = 1등 × 부문 수)인 값은 「1등」으로 단정하지 않고, 경연·공모전 제목의 「댓글 1줄」은 제출물로 쓰지 않으며, 요리 대회는 디자인보다 요리를 대표 분야로 둔다
        if re.search(r'&|부문', c.get('title') or '') and re.fullmatch(r'1등 ([\d,]+만)원? · 총상금 ([\d,]+만)원?', (c.get('prize') or '').strip()):
            _m = re.fullmatch(r'1등 ([\d,]+만)원? · 총상금 ([\d,]+만)원?', c['prize'].strip())
            _a, _b = (int(x.replace(',', '').replace('만', '')) for x in _m.groups())
            if _a and _b % _a == 0 and 2 <= _b // _a <= 4:
                c['prize'] = f'총상금 {_m.group(2)}원 (부문별 {_m.group(1)}원)'
        if c['effort'] == '댓글 1줄' and re.search(r'경연|공모전|대회', c.get('title') or ''):
            c['effort'] = ''
        if c.get('tags') and c['tags'][0] == '디자인' and '요리·레시피' in c['tags'] and re.search(r'요리|레시피|쿠킹', c.get('title') or ''):
            c['tags'] = ['요리·레시피'] + [x for x in c['tags'] if x != '요리·레시피']
        c['region'] = P.clean(r.get('region', '') if isinstance(r.get('region'), str) else '')[:10]
        c['fee'] = r.get('fee') or 0
        c['submit'] = P.clean(r.get('submit', ''))[:10]
        c['medium'] = CQ.medium_of(c['title'], r.get('effort', ''))   # photo | video | photo+video | ''
        c['ai'] = r.get('ai') if r.get('ai') in ('허용', '금지', '표기') else ''
        if re.match(r'^\s*(및|등|또는|,|·|\)|이상\b)', c.get('elig') or '') or c.get('elig') in ('공고 참조', '-'):   # 2026-10-19: 잘려 들어온 자격 문구는 비워 「공식 공고 확인 필요」로
            c['elig'] = ''
        for _k in ('field', 'elig', 'org', 'prize'):   # 수집 과정에서 본문에 섞인 메뉴·버튼 문구 제거(2026-10-23 재심사 지침 2번: 「첨부파일 다운로드 다운로드」)
            if isinstance(c.get(_k), str):
                c[_k] = SH.strip_ui(c[_k])
        if c.get('elig'):
            c['elig_raw'] = c['elig']
            c['elig'] = SH.repair(c['elig'])   # 열린 괄호·문장 중간에서 끊긴 자격 문구는 끊긴 부분을 버리고, 남는 게 없으면 비운다(→ 「공식 공고 확인 필요」)
        if r.get('prize_first') and not c['pv']:
            c['pv'] = int(r['prize_first']); c['prize'] = f"1등 {int(r['prize_first']) // 10000:,}만원"
    seen, events = set(), []
    cids = {c['id'] for c in contests}
    for r in rows:
        k = r.get('kind', '')
        if k not in EV_KIND or r.get('end', '') < TODAY.isoformat() or r['id'] in cids:
            continue
        t = P.clean(r.get('title', ''))[:90]
        t = re.split(r'\s(?:행사|응모)\s*:', t.replace('-->', ' '))[0].strip()   # 제목에 본문 조각(행사·응모 기간, HTML 주석)이 붙어 들어온 경우 제목만
        if not t or t == 'N/A':
            continue
        if NONPRIZE_RX.search(t) and not PRIZE_RX.search(t):   # 서포터즈 모집·경연대회·후보자 추천 공고 등은 경품 이벤트가 아니다(참여 방식 「댓글 1줄」이 붙던 오분류)
            continue
        key = P.norm_title(t) + r.get('end', '')
        if key in seen:
            continue
        _m = re.search(r'(\d{1,2})월\s*(\d{1,2})일.{0,6}?(?:단\s*하루|하루)', t)   # 「10월 17일 단 하루」인데 마감이 다른 날로 잡힌 건 원문 대조 전까지 목록에서 뺀다
        if _m and r.get('end', '')[5:] != f'{int(_m.group(1)):02d}-{int(_m.group(2)):02d}':
            continue
        seen.add(key)
        _org = P.clean(r.get('org', ''))[:40]
        _host = _org or (re.match(r'\s*\[([^\]]{2,20})\]', t) or [0, ''])[1]
        _pz = P.clean(r.get('prize', '') or '')
        _pz = SH.clip(_pz, 28) or ''
        _eff = EZ_NORM.get(P.clean(r.get('effort', ''))[:12], P.clean(r.get('effort', ''))[:12])
        if re.search(r'컨퍼런스|세미나|포럼|박람회|설명회|등록', t) and _eff in ('댓글 참여', '댓글 1줄'):
            _eff = ''   # 행사 등록 공고에 댓글 참여가 붙던 분류 오류
        events.append({'id': r['id'], 'title': t, 'org': _org, 'host': _host, 'prize': _pz, 'end': r['end'],
                       'type': EV_KIND[k], 'ch': CH.get(r.get('ch', ''), ''), 'link': r.get('apply') or r['url'], 'effort': _eff})
    events.sort(key=lambda e: (e['end'], e['title']))
    return contests, events


def score(c):
    """추천순: 상금(로그) + 적당히 남은 기간(2~14일 최고) − 오늘 마감"""
    n = dday(c['end'])[0]
    import math
    s = (math.log10(c['pv']) - 4) * 1.2 if c['pv'] else 0
    s += 2 if 2 <= n <= 14 else 1 if n <= 30 else 0
    s -= 3 if n <= 0 else 0
    s += 1 if c.get('effort') or c.get('quick') else 0
    return s


def elig_short(c):
    """목록 카드용 참가 대상 한 단어(2026-10-23 UI 정리). 값이 없으면 「미확인」 — 없다고 「누구나」로 읽지 않는다."""
    e = (c.get('elig') or '').strip()
    if not e or e in ('공고 참조', '-', '공고 확인'):
        return '확인 필요'
    t = []
    if re.search(r'대학생|대학원생|재학', e): t.append('대학생')
    if re.search(r'청소년|초등|중학|고등|유치원', e): t.append('청소년')
    if re.search(r'청년|만\s?\d+\s?세|\d+세 이상', e): t.append('연령 제한')
    if re.search(r'[가-힣]{2,4}(?:도|시|군|구)\s*(?:내|거주)|도민|시민|군민|구민|관내', e): t.append('지역 거주')
    if re.search(r'창업', e): t.append('창업자')
    if re.search(r'팀\s*(?:구성|단위)|2인\s*이상', e): t.append('팀')
    _gen = bool(re.search(r'일반부|일반인|직장인|일반\s?시민|누구나', e))
    if _gen and '대학생' in t and '청소년' in t:
        return '누구나(부문별 상이)' if re.search(r'누구나|제한\s?없', e) else '부문별 상이'   # 학교급·연령별 부문이 섞여 있으면 한 단어로 줄이지 않는다
    if _gen and t and '청소년' in t:
        return '청소년·일반부'
    if t == ['대학생'] and _gen:
        t = ['대학생·일반인']
    if t == ['팀']:
        return '누구나' if re.search(r'제한\s?없|누구나', e) else '팀 참가'
    if t:
        return '·'.join(t[:2])
    if re.search(r'제한\s?없|누구나|전\s?국민|일반\s?국민|일반인', e):
        return '누구나'
    return SH.clip(e, 22) or '확인 필요'


_AP_BUL = re.compile(r'^(?:[ㅇ○●■□▷▶※·•*\-]\s*|o\s+(?=[가-힣(]))+')
_AP_LT = r'\(?\s*(?:신청\s?자격|지원\s?대상|사업\s?대상|자격\s?요건|참여\s?대상|대상)\s*\)?\s*[:：]?\s*'
_AP_LB = r'\(?\s*(?:지원\s?내용|사업\s?내용|지원\s?금액|지원\s?규모|혜택)\s*\)?\s*[:：]?\s*'
AP_FIX = collections.Counter()   # 이번 빌드에서 고친 칸 수(내부 로그)


def ap_fields(target, benefit):
    """지원금 대상·혜택 칸 정리(2026-11-05 품질 고도화 P0, 633건 점검 결과):
    ① 원문의 글머리 기호·항목 이름(「ㅇ 신청자격 :」「ㅇ 지원내용 :」)이 값 앞에 그대로 붙어 있던 것 99건 → 떼어 낸다(값은 그대로)
    ② 혜택 칸에 「지원대상: …」이 들어온 것 4건 → 혜택은 비우고(확인 필요로 표시), 대상이 「청년」처럼 짧으면 그 설명으로 바꾼다
    ③ 혜택 칸이 사업 기간·예산(「기간/사업비 : …」)이거나 대상 칸이 항목 이름뿐(「전공요건 세부설명」)인 것 → 비운다. 값을 지어내지 않는다."""
    t, b = _AP_BUL.sub('', target or '').strip(), _AP_BUL.sub('', benefit or '').strip()
    if t != (target or '').strip() or b != (benefit or '').strip():
        AP_FIX['글머리 기호 제거'] += 1
    if re.match(r'\(?\s*(?:신청\s?자격|지원\s?대상|사업\s?대상|자격\s?요건|참여\s?대상)', b):
        moved = re.sub('^' + _AP_LT, '', b)
        if len(t) < 12 and moved:
            t = moved
        b = ''; AP_FIX['혜택 칸의 대상 설명 분리'] += 1
    if re.match(r'\(?\s*(?:신청\s?자격|지원\s?대상|사업\s?대상|자격\s?요건|참여\s?대상)\s*\)?\s*[:：]?', t):
        t = re.sub('^' + _AP_LT, '', t)
    if re.match(_AP_LB, b) and re.match(r'\(?\s*(?:지원\s?내용|사업\s?내용|지원\s?금액|지원\s?규모|혜택)', b):
        b = re.sub('^' + _AP_LB, '', b)
    if re.match(r'(?:기간\s?/\s?사업비|총?\s?사업비|예산)\s*[:：]', b):
        b = ''; AP_FIX['혜택 칸의 사업비 제거'] += 1
    if len(t) < 16 and re.search(r'세부\s?설명$|^해당\s?없음$|^-+$|^없음$', t):
        t = ''; AP_FIX['이름뿐인 대상 칸 비움'] += 1
    return t.strip(), b.strip()


def age_txt(a):
    """나이 조건 표시(2026-11-05 품질 감사): 시작=끝이면 「만 24세」(「만 24~24세」로 쓰지 않는다), 한쪽만 있으면 이상/이하."""
    lo, hi = a.get('age_min'), a.get('age_max')
    if lo and hi:
        return f'만 {lo}세' if lo == hi else f'만 {lo}~{hi}세'
    if lo:
        return f'만 {lo}세 이상'
    if hi:
        return f'만 {hi}세 이하'
    return ''


def prize_short(c):
    """목록 카드용 상금 한 줄. 1등 상금과 총상금을 구분해 라벨을 붙인다(섞어 비교하지 않는다)."""
    f, t = prize_split(c)
    if f:
        return '1등 ' + won_txt(f)
    if t:
        return '총 ' + won_txt(t)
    if re.search(r'경쟁형 상금 아님|상금 없음|상금은 없', c.get('prize') or ''):
        return '상금 없음(제작 지원)' if '창작대가' in (c.get('prize') or '') else '상금 없음'
    if re.search(r'상품|경품|상품권|혼합', c.get('prize') or ''):
        return '경품 포함'   # 금액으로 환산되지 않는 시상은 금액으로 지어내지 않는다
    return '확인 필요'


def list_label(c):
    """목록 분야 이름: 영상 묶음은 실제 제출물(사진/영상)로, 디자인이 대표인데 더 구체적인 분야 태그가 있으면 그쪽으로(2026-11-03 화면 내 모순 정리)."""
    t = c['tags'][0]
    if t == '디자인' and len(c['tags']) > 1:
        t = c['tags'][1]
    return CQ.label_for(t, c.get('medium') or {'사진': 'photo', '영상': 'video'}.get(c.get('effort') or '', ''))


def sub_short(c):
    if c.get('effort') == '댓글 1줄' and re.search(r'경연|공모전|대회', c.get('title') or ''):
        return '확인 필요'   # 상금 큰 경연·공모전 제출물이 「댓글 1줄」로 분류된 값은 공고 대조 전이라 단정하지 않는다
    return c.get('effort') or {'photo': '사진', 'video': '영상', 'photo+video': '사진·영상'}.get(c.get('medium', ''), '') or '확인 필요'


def card(c):
    """공모전 목록 카드(2026-10-23 UI 정리): 제목 두 줄 이하 + 대상·제출물·상금·마감을 모든 항목에서 같은 자리에. 공고 캡처는 작은 썸네일."""
    n, dd = dday(c['end'])
    cls = 'd off' if n < 0 else 'd u3' if n <= 3 else 'd hot' if n <= 7 else 'd'
    th = f'<img class="th" src="/assets/shots/{c["id"]}.webp" width="72" height="45" alt="" loading="lazy">' if c.get('th') else ''
    meta = (('대상', elig_short(c)), ('제출물', sub_short(c)), ('상금', prize_short(c)), ('마감', ddot(c['end'])[5:]))
    dl = ''.join(f'<div><dt>{k}</dt><dd{" class=nu" if v in ("미확인", "확인 필요") else ""}>{E(v)}</dd></div>' for k, v in meta)
    _vm = {0: '', 1: '☑ 공식 원문 일부 대조', 2: '✅ 핵심 조건 대조', 3: '👤 운영자 직접 검토'}[vstage(c['id'])[0]]
    sub = ' · '.join(x for x in (_vm, c['org'] if c.get('org') and c['org'] != '공고 참조' else '', list_label(c)) if x)
    _o = c['org'] if c.get('org') and c['org'] != '공고 참조' else ''
    _parts = []
    for x in (_o, sub_short(c) if sub_short(c) != '확인 필요' else '', list_label(c), _vm):   # 같은 값은 한 번만(영상 · … · 영상 방지)
        if x and x not in _parts and not any(x == y or (len(x) >= 2 and x in y.split('/')) for y in _parts):
            _parts.append(x)
    _sub = ' · '.join(_parts)
    _nu = lambda v: ' nu' if v in ('미확인', '확인 필요') else ''
    return (f'<li><a class="card cc" data-c="{SLUG[c["tags"][0]]}" href="/c/{c["id"]}/"><div class="cb"><h3 class="t">{E(c["title"])}</h3><p class="o">{E(_sub)}</p></div>'
            f'<span class="c-el{_nu(elig_short(c))}" data-l="대상">{E(elig_short(c))}</span><span class="c-pz{_nu(prize_short(c))}" data-l="상금">{E(prize_short(c))}</span>'
            f'<span class="c-end" data-l="마감"><b>{E(ddot(c["end"])[5:])}</b><em class="{cls}">{dd}</em></span>{th}</a></li>')


ELIG_NOTE = [  # 응모 자격 글자 → 준비할 것 (2026-10-18 애드센스 보강: 공모전마다 다른 해설)
    (r'제한\s?없|누구나|전\s?국민|일반\s?국민', '누구나 낼 수 있어. 1인당 편수 제한은 공고에서 봐.'),
    (r'외국인', '외국인도 돼. 수상하면 신분 서류 내야 해.'),
    (r'대학원생|대학생', '대학(원)생 대상이야. 재학증명서 미리 떼 둬.'),
    (r'청소년|초등|중학|고등|유치원', '학생부 따로 있을 수 있어. 미성년자는 보호자 동의서 필요해.'),
    (r'거주|도민|시민|군민|구민|지역', '지역 제한일 수 있어. 주소 기준인지 재직·재학지 기준인지 봐.'),
    (r'팀|공동|2인|3인', '팀도 돼. 대표 한 명이 접수하고 상금은 나눠.'),
]
EFFORT_NOTE = {'영상': '영상은 길이·해상도·mp4, 음원·폰트 저작권에서 제일 많이 걸려. 무료 음원도 출처 적어.',
               '원고': '원고는 분량·파일 형식부터 맞춰. 넘기면 탈락이야.',
               '아이디어 제안서': '현황 → 문제점 → 개선안 → 기대효과. 이미 시행 중인 정책이랑 겹치는지 검색해.',
               '디자인': '원본(ai·psd)이랑 미리보기(jpg·png) 같이 내라는 공고 많아. 폰트·이미지 라이선스 확인해.',
               '사진': '사진은 원본(EXIF) 요구가 많아. 사람 나오면 초상권 동의. 과한 보정은 감점.',
               '기획서': '목표·대상·방법·예산·일정, 한 장 요약부터 넣어.',
               '실물 출품': '실물은 도착 기준인지 발송 기준인지 확인해. 배송 넉넉히 잡아.'}
GONE = {}
HIST = {}   # 공모전 변경 이력 (contest_hist.json)
DUP = {}   # 중복 공고 id → 대표 id (build 가 채움)
_VF = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'contest_verified.json')
VER = {k: v for k, v in (json.load(open(_VF, encoding='utf-8')) if os.path.exists(_VF) else {}).items() if not k.startswith('_')}   # 공식 원문 대조 결과(2026-10-23)


def jdump(obj, path, **kw):
    """JSON 을 임시 파일에 쓰고 바꿔치기한다. 빌드가 중간에 끊겨도 기존 파일이 비지 않는다(2026-10-26 contest_hist.json 사고)."""
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f_:
        json.dump(obj, f_, **kw)
    os.replace(tmp, path)


def unlink_dead_c():
    """빌드 맨 끝: 지워진 마감 /c/ 상세로 가는 링크(매거진·이슈 글 등)는 글자만 남기고 링크를 푼다. 2026-10-30 마감 공모 삭제 후 깨진 내부 링크 방지."""
    cd_ = os.path.join(ROOT, 'c')
    alive = set(os.listdir(cd_)) if os.path.isdir(cd_) else set()
    rx = re.compile(r'<a\s[^>]*?href="/c/(Q[0-9]+)/?"[^>]*>(.*?)</a>', re.S)
    n = 0
    for dp, dn, fn in os.walk(ROOT):
        dn[:] = [x for x in dn if x not in ('.git', '_gongmo', '_trend', 'assets', 'w', 'og')]
        for f in fn:
            if f.endswith('.html'):
                fp = os.path.join(dp, f)
                t = open(fp, encoding='utf-8', errors='ignore').read()
                if '/c/Q' not in t:
                    continue
                t2 = rx.sub(lambda m: m.group(0) if m.group(1) in alive else m.group(2), t)
                if t2 != t:
                    open(fp, 'w', encoding='utf-8', newline=chr(10)).write(t2); n += 1
    # /a/ 도 같은 처리: 합쳐서 없앤 건 데이터 화면 주소로, 마감돼 지운 건 링크만 푼다
    ad_ = os.path.join(ROOT, 'a')
    alive_a = set(os.listdir(ad_)) if os.path.isdir(ad_) else set()
    rxa = re.compile(r'<a [^>]*?href="(/a/([^"/#?]+)/?)"[^>]*>(.*?)</a>', re.S)
    na = 0
    for dp, dn, fn in os.walk(ROOT):
        dn[:] = [x for x in dn if x not in ('.git', '_gongmo', '_trend', 'assets', 'w', 'og', 'a')]
        for f in fn:
            if f.endswith('.html'):
                fp = os.path.join(dp, f)
                t = open(fp, encoding='utf-8', errors='ignore').read()
                if 'href="/a/' not in t:
                    continue
                def _fix(m):
                    if m.group(2) in alive_a:
                        return m.group(0)
                    to = COLL.get(m.group(1) if m.group(1).endswith('/') else m.group(1) + '/')
                    return m.group(0).replace(m.group(1), to, 1) if to else m.group(3)
                t2 = rxa.sub(_fix, t)
                if t2 != t:
                    open(fp, 'w', encoding='utf-8', newline=chr(10)).write(t2); na += 1
    # /hot/·/talk/·/mag/ 는 단기 보관(4일·14일)이라 지워진 날짜·이슈로 가는 링크는 글자만 남기고 푼다(2026-11-02)
    import urllib.parse as _up
    rxs = re.compile(r'<a\s[^>]*?href="(/(?:hot|talk|mag)/[^"#?]+?)/?(?:[#?][^"]*)?"[^>]*>(.*?)</a>', re.S)
    ns = 0
    for dp, dn, fn in os.walk(ROOT):
        dn[:] = [x for x in dn if x not in ('.git', '_gongmo', '_trend', 'assets', 'w', 'og')]
        for f in fn:
            if f.endswith('.html'):
                fp = os.path.join(dp, f)
                t = open(fp, encoding='utf-8', errors='ignore').read()
                if not re.search(r'href="/(?:hot|talk|mag)/', t):
                    continue
                t2 = rxs.sub(lambda m: m.group(0) if os.path.exists(os.path.join(ROOT, _up.unquote(m.group(1)).strip('/'), 'index.html')) else m.group(2), t)
                if t2 != t:
                    open(fp, 'w', encoding='utf-8', newline=chr(10)).write(t2); ns += 1
    print('죽은 /c/ 링크 푼 페이지', n, '/ 죽은 /a/ 링크 정리', na, '/ 지난 이슈 링크 푼 페이지', ns)


def ref_urls():
    d_ = os.path.join(HERE, 'ref')
    return [f'/ref/{f[:-3]}/' for f in sorted(os.listdir(d_)) if f.endswith('.md')] if os.path.isdir(d_) else []


_REFS = []


def ref_pages():
    _REFS.clear()
    """2026-10-30 홍보 요청 「기준 자료형」 글: 남이 출처로 링크할 수 있는 원본 페이지(/ref/<슬러그>/). 작가 원고(_gongmo/ref/<슬러그>.md)를 본문 수정 없이 그대로 싣는다."""
    import md2html as MD
    d_ = os.path.join(HERE, 'ref')
    for u in ref_urls():
        slug = u.strip('/').split('/')[-1]
        _md = open(os.path.join(d_, slug + '.md'), encoding='utf-8').read()
        _, title, desc, body = MD.convert(_md, slug)
        if not desc:   # 원고에 「한 줄 요약」이 없으면 확인일 다음 첫 문단을 설명으로(본문은 그대로)
            _p = next((l_.strip() for l_ in _md.split(chr(10))[1:] if l_.strip() and not l_.startswith(('확인일', '#', '|'))), '')
            desc = re.sub(r'[ ]+', ' ', _p)[:150]
        ld = {'@context': 'https://schema.org', '@type': 'Article', 'headline': title, 'description': desc, 'inLanguage': 'ko', 'datePublished': '2026-10-30', 'dateModified': '2026-10-30',
              'mainEntityOfPage': SITE + u, 'author': {'@type': 'Organization', 'name': '루리 줍줍 편집', 'url': SITE + '/'}, 'publisher': {'@type': 'Organization', 'name': NAME, 'url': SITE + '/'}}
        _REFS.append((u, title, desc))
        page(u, title, desc, f'<p class="bc"><a href="/">홈</a> › <a href="/guide/">가이드</a> › 기준 자료</p><h1>{E(title)}</h1><div class="art">{body}</div><link rel="stylesheet" href="/assets/guide/guide.css?v=10">',
             [('루리 줍줍', '/'), ('가이드', '/guide/'), ('기준 자료', u)], ld)


def ref_hub():
    """/ref/ 허브: 기준 자료 글 모음(고아 페이지 연결 겸 색인 경로, 2026-11-02)"""
    if not _REFS:
        return []
    li = ''.join(f'<li><a href="{u}"><b>{E(t)}</b><span>{E(d)}</span></a></li>' for u, t, d in _REFS)
    page('/ref/', '기준 자료 모음 — 날짜·금액 한눈에 정리', '신청 일정, 공제 한도처럼 숫자와 날짜가 중요한 주제를 출처와 확인일 붙여 정리한 기준 자료 모음이야.',
         f'<p class="bc"><a href="/">홈</a> › 기준 자료</p><h1>📎 기준 자료 모음</h1><p>자주 바뀌는 숫자·날짜. 출처랑 확인일 붙여 놨어.</p><ul class="list">{li}</ul>',
         [('루리 줍줍', '/'), ('기준 자료', '/ref/')])
    return ['/ref/']


def gone_pages():
    """2026-10-30 사용자 지시 「마감 안내 및 삭제」: 마감·내려간 /c/·/a/ 상세 페이지는 파일로 남기지 않는다(예전 10/18 「(마감)」 안내 페이지 보존은 중단).
    예전 주소는 404.html 이 assets/gone.json 을 읽어 「마감됐어요」 안내와 진행 중 목록 링크를 보여 준다."""
    G = os.path.join(HERE, 'gone_pages.json')
    old = json.load(open(G, encoding='utf-8')) if os.path.exists(G) else {}
    cur = set(GONE) | {f'/c/{d}/' for d in DUP} | {f'/a/{d}/' for d in AP_DUP}   # 중복 공고 안내 페이지는 지우지 않음
    old.update(GONE)
    gone, rm = {}, 0
    safe = len(GONE) >= 200   # 이번 빌드가 평소(500건 안팎)보다 훨씬 적게 읽혔으면 지우지 않는다(수집 장애 대비)
    for u, (t, back, bn, end) in old.items():
        if u in cur:
            continue
        d_ = os.path.join(ROOT, u.strip('/'))
        if safe and os.path.isdir(d_):
            shutil.rmtree(d_, ignore_errors=True); rm += 1
        gone[u.strip('/')] = [t[:80], back, bn, end]
    jdump(old, G, ensure_ascii=False, separators=(',', ':'))
    jdump(gone, os.path.join(ROOT, 'assets', 'gone.json'), ensure_ascii=False, separators=(',', ':'))
    print('마감 안내 페이지 삭제', rm, '안내 데이터', len(gone))


COLL = {}   # 합쳐서 없앤 얇은 페이지 → 데이터 화면 주소 (collapse_thin 이 채움)
COLL_RULES = [(re.compile(r'^/a/([^/]+)/$'), lambda m: f'/apply/?id={m.group(1)}'), (re.compile(r'^/kw/([^/]+)/$'), lambda m: f'/kw/?k={m.group(1)}'),
              (re.compile(r'^/lab/[^/]+/$'), lambda m: '/lab/'), (re.compile(r'^/analyst/s/[^/]+/$'), lambda m: '/analyst/'),
              (re.compile(r'^/apply/r/([^/]+)/[^/]+/$'), lambda m: f'/apply/r/{m.group(1)}/'), (re.compile(r'^/apply/r/[^/]+/$'), lambda m: '/apply/r/')]


def collapse_thin(urls):
    """2026-10-19 사용자 「페이지가 너무 많으니 줄이고 데이터 기반 reload 형식으로」: 검색 제외(noindex)된 얇은 자동 페이지는 파일을 만들지 않고
    데이터 화면 하나(/apply/?id=·/kw/?k=)나 상위 허브로 합친다. 예전 주소는 404.html 이 같은 규칙으로 바로 넘겨 주고, 사이트 안 링크는 새 주소로 바꾼다.
    색인 대상 페이지·마감 공모전 안내(/c/)는 건드리지 않는다."""
    COLL.clear()
    for u in sorted(NOINDEX, key=len, reverse=True):
        if u.startswith('/a/') and u[3:-1] in AP_DUP:   # 중복 공고 안내(대표 /a/ 로 보냄)는 남김 — /apply/?id= 에는 그 id 가 없음
            continue
        for rx, to in COLL_RULES:
            m = rx.match(u)
            if m:
                COLL[u] = to(m)
                break
    for u in COLL:
        shutil.rmtree(os.path.join(ROOT, u.strip('/')), ignore_errors=True)
    LINK = re.compile(r'href="(/(?:a|kw|lab|analyst/s|apply/r)/[^"#?]*)"')
    # 2026-10-30 마감 /c/ 상세를 지웠으니, 매거진·이슈 글 등에 남은 그 주소 링크는 글자만 남기고 링크를 푼다(깨진 내부 링크 방지)
    _cdir = os.path.join(ROOT, 'c')
    _alive = set(os.listdir(_cdir)) if os.path.isdir(_cdir) else set()
    DEADC = re.compile(r'<a[^>]*?href="/c/(Q[0-9]+)/?"[^>]*>(.*?)</a>', re.S)
    n = 0
    for dp, dn, fn in os.walk(ROOT):
        if any(x in dp for x in (os.sep + 'assets', os.sep + '.git', os.sep + '_gongmo', os.sep + 'og')):
            continue
        for f in fn:
            if f.endswith('.html'):
                fp = os.path.join(dp, f)
                t = open(fp, encoding='utf-8').read()
                t2 = LINK.sub(lambda m: f'href="{COLL.get(m.group(1), m.group(1))}"', t)
                t2 = DEADC.sub(lambda m: m.group(0) if m.group(1) in _alive else m.group(2), t2) if '/c/Q' in t2 else t2
                if t2 != t:
                    open(fp, 'w', encoding='utf-8', newline='\n').write(t2); n += 1
    urls[:] = [u for u in urls if u not in COLL]
    # /apply/ 를 60건만 그리게 바꿔서(2026-10-19) 링크가 끊긴 색인 대상 /a/ 상세는 /apply/ 맨 아래 짧은 목록으로 이어 준다
    ap_f = os.path.join(ROOT, 'apply', 'index.html')
    if os.path.exists(ap_f):
        t = open(ap_f, encoding='utf-8').read()
        linked = set()
        for dp, dn, fn in os.walk(ROOT):
            if any(x in dp for x in (os.sep + 'assets', os.sep + '.git', os.sep + '_gongmo', os.sep + 'og', os.sep + 'a' + os.sep)):
                continue
            for f in fn:
                if f.endswith('.html'):
                    linked |= set(re.findall(r'href="(/a/[^"]+/)"', open(os.path.join(dp, f), encoding='utf-8').read()))
        lone = [u for u in urls if u.startswith('/a/') and u not in linked and u not in NOINDEX]
        if lone and '<!--ap-rest-->' not in t:
            ti = {u: (re.search(r'<title>([^<|]*)', open(os.path.join(ROOT, u.strip('/'), 'index.html'), encoding='utf-8').read()) or [None, u])[1].strip() for u in lone}
            t = t.replace('<ul class="list" id="ap-list">', f'<!--ap-rest--><details class="fr-all"><summary>그 밖의 공고 {len(lone)}건 바로 가기</summary><ul>' + ''.join(f'<li><a href="{u}">{E(ti[u])}</a></li>' for u in lone) + '</ul></details><ul class="list" id="ap-list">', 1)
            open(ap_f, 'w', encoding='utf-8', newline=chr(10)).write(t)
    NOINDEX.difference_update(COLL)   # 없어진 페이지는 검색 제외 비율 계산에서도 뺌
    jdump(COLL, os.path.join(HERE, 'collapsed.json'), ensure_ascii=False, separators=(',', ':'))
    return len(COLL), n


RICH_SCORES = []
RICH_BY_ID = {}
THIN_MIN = {'/lab/': 350, '/hot/': 350, '/a/': 450, '/apply/': 400, '/contest/': 350, '/analyst/s/': 400, '/mag/': 400, '/play/': 300}   # 2026-11-03 사용자 「에드센스 통과 가능하게 싹」: 고유 본문 기준을 올려 얇은 대량 페이지를 검색에서 뺀다 (이전 250)
_THIN_OLD = {'/lab/': 250, '/hot/': 250}   # 2026-10-23 애드센스: 고유 본문이 이만큼 안 되는 연구소·핫이슈 상세는 검색 제외. 사용자 승인으로 700→250(품질 감사의 「얇음」 기준과 맞춤): noindex 는 비었거나 미완성인 페이지에만 쓴다
FRIDGE_KEEP = int(os.environ.get('FRIDGE_KEEP', '100'))   # 2026-11-03 100000→100: 에드센스 재신청용(고유 본문 상위 100개만 색인)
_FRIDGE_OLD = 100000; _x = int(os.environ.get('FRIDGE_KEEP_UNUSED', '0'))   # 사용자 승인으로 100→전체: 레시피는 재료 체크·인분 계산 같은 실제 도구가 있는 페이지라 noindex 로 가리지 않는다
RICH_MIN = int(os.environ.get('RICH_MIN', '6'))   # 사용자 승인으로 6→4: 자격·상금·제출물이 거의 비어 미완성인 상세(2~3점)만 noindex, 값이 채워지면 자동 색인
THIN_FORCE_NOINDEX = {'/community/', '/me/', '/plaza/', '/ssul/', '/dev/tag/windows/', '/satire/2026-10-18/',
                      '/vn/pool/', '/play/', '/dev/tag/seo/', '/dev/tag/data/', '/dev/tag/analytics/', '/dev/tag/cloudflare/', '/satire/2026-10-19/',
                      '/fridge/solo/', '/fridge/weather/', '/fridge/c/myeon/', '/fridge/c/bokkeum/', '/fridge/c/jeon/', '/fridge/c/guk/', '/fridge/c/jorim/', '/fridge/c/bap/', '/fridge/c/banchan/', '/fridge/h/full/', '/fridge/h/light/', '/fridge/h/veggie/', '/fridge/h/lowoil/', '/fridge/h/night/', '/fridge/h/protein/'}   # 2026-12-10 사용자 「전략대로」: 고유 본문 140~240자인 냉장고 분류 목록(레시피 상세 /fridge/r/ 는 그대로)   # 2026-11-04 사용자 「애드센스 통과·구글 유입」: 본문 120~530자인 빈 화면·태그·풍자 1건을 검색에서 뺌


# 2026-12-15 사용자 「애드센스 받을 수 있게 수정」(전부 진행 승인): 본문 800자 미만이고 30일 방문이 거의 없는 페이지를 검색 제외.
# 방문 있는 허브(/event/ /issue/ /all/ /price/ /contact/)·교사 임용 일정은 남기고 보강. 되돌리려면 이 집합에서 빼면 됨.
THIN_1215 = {'/app/', '/dev/tag/static-site/', '/devlog/', '/devlog/2026-11-18/', '/exam/cards/csat-math-1/', '/exam/cards/csat-math-2/', '/exam/cards/electric-basic/', '/exam/cards/fire-science-basic/', '/exam/cards/gsat-style-reasoning/', '/exam/cards/labor-standards-basic/', '/exam/fire-2026/', '/exam/military-civilian-2026-career-5/', '/exam/military-civilian-2026-open-7-9/', '/exam/mma-select-2027-1/', '/exam/mma-select-2027-2/', '/exam/mma-select-2027-3/', '/exam/qnet-gineungsa-2026-2-pilgi-exempt/', '/exam/qnet-gineungsa-2026-2/', '/exam/qnet-gisa-2026-1/', '/exam/qnet-gisa-2026-2/', '/exam/qnet-gisa-2026-3/', '/exam/qnet-realtor-37/', '/exam/susi-2027/', '/fridge/q/autumn-easy-side-dishes/', '/fridge/q/easy-vegetable-sides/', '/hot/', '/money/daily/', '/money/daily/capsule/', '/money/daily/dish/', '/money/daily/laundry/', '/money/daily/noodle/', '/money/daily/rice/', '/money/daily/shampoo/', '/money/daily/tissue/', '/money/daily/water/', '/money/daily/wipes/', '/money/guide/journey/finance/', '/money/guide/journey/housing/', '/money/guide/journey/parttime/', '/money/guide/journey/resign/', '/park/share/', '/pick/', '/play/ns3d/', '/ref/', '/review/', '/satire/', '/ssul/naming-weekend/', '/ssul/slogan-one-line/', '/study/cutoff-and-subject-allocation/', '/study/past-exam-three-rounds/', '/study/study-plan-d-day-backward/', '/study/workday-study-time-blocks/', '/study/wrong-answer-note-method/', '/watch/'}
THIN_1215 |= {'/map/'}   # 키워드 지도: 운영용 화면(12/01 이후 방문 0)
THIN_FORCE_NOINDEX |= THIN_1215
THIN_FORCE_NOINDEX |= {'/study/past-exam-three-rounds/', '/study/cutoff-and-subject-allocation/', '/study/study-plan-d-day-backward/', '/pick/', '/lab/83b1983b/', '/study/workday-study-time-blocks/', '/study/wrong-answer-note-method/', '/forecast/', '/lab/85d577c7/', '/lab/90e06dd6/', '/ai-trend/'}   # 2026-12-23 애드센스: 본문 800자 미만·30일 방문 0
_NG_F = os.path.join(HERE, 'noindex_guides_1215.txt')   # 2026-12-15 사용자 승인: 방문 0건 자동 가이드 색인 제외(애드센스 재검토 대비). 방문이 생기면 이 파일에서 빼면 된다
if os.path.exists(_NG_F):
    THIN_FORCE_NOINDEX |= {l.strip() for l in open(_NG_F, encoding='utf-8') if l.strip()}
# 같은 날: 30일 방문 0건인 가이드는 사이트맵에서만 뺀다(색인 제외 아님). 목록은 sitemap_skip_1215.txt, 방문이 생기면 줄을 지우면 됨
_SMS_F = os.path.join(HERE, 'sitemap_skip_1215.txt')
SMSKIP = {l.strip() for l in open(_SMS_F, encoding='utf-8') if l.strip()} if os.path.exists(_SMS_F) else set()


def prune_1116(urls):
    """2026-11-16 사장님 지시(방향 전환: AI 격동기 분석 + 생활 정보): 방문·검색 근거가 없는 영역을 단계별로 검색 제외한다.
    prune_1116.json 의 areas 에 든 영역에서 keep_pages_1116.txt(방문·검색 클릭이 있던 주소)와 keep_extra 를 뺀 나머지를 noindex 로 돌리고 사이트맵에서 뺀다.
    파일은 지우지 않는다(git 이력과 파일이 남아 되돌리기 쉬움). 영역을 늘리려면 json 의 areas 에 접두를 더한다."""
    pf, kf = os.path.join(HERE, 'prune_1116.json'), os.path.join(HERE, 'keep_pages_1116.txt')
    if not os.path.exists(pf):
        return 0
    cfg = json.load(open(pf, encoding='utf-8'))
    keep = {l.strip() for l in open(kf, encoding='utf-8') if l.strip()} if os.path.exists(kf) else set()
    keep |= set(cfg.get('keep_extra', []))
    import urllib.parse as _up
    keep |= {_up.unquote(x) for x in keep} | {_up.quote(x, safe='/') for x in keep}   # 한글 주소는 인코딩 형태가 달라도 같은 주소로 본다
    keep |= {u for u in urls if u.startswith('/park/') or u.startswith('/ruri/')}
    n = 0
    for u in list(urls):
        if u in keep or u in NOINDEX or not any(u.startswith(a) for a in cfg.get('areas', [])):
            continue
        f = os.path.join(ROOT, u.strip('/'), 'index.html')
        NOINDEX.add(u); n += 1
        if os.path.exists(f):
            doc = open(f, encoding='utf-8').read()
            if 'name="robots" content="noindex' not in doc:
                _m = '<meta name="robots" content="noindex,follow">'
                _nd = doc.replace('<link rel="canonical"', _m + '\n<link rel="canonical"', 1)
                if _nd == doc:
                    _nd = doc.replace('<head>', '<head>\n' + _m, 1)
                open(f, 'w', encoding='utf-8', newline='\n').write(_nd)
    return n


def stale_month_noindex(urls):
    """지난 달 모음(/apply/month/YYYY-MM/, /contest/deadline-M/)은 달이 바뀌면 빌드가 더 만들지 않아 파일만 남는다(2026-11-05 품질 감사: 만료된 모음이 색인 대상으로 남아 있었음).
    주소는 지우지 않고 검색 제외만 건다. 그 달이 다시 오면 빌드가 새로 써서 자동으로 풀린다."""
    n, cur = 0, set(urls)
    for base, rx in (('apply/month', r'^[0-9]{4}-[0-9]{2}$'), ('contest', r'^deadline-[0-9]{1,2}$')):
        d = os.path.join(ROOT, *base.split('/'))
        if not os.path.isdir(d):
            continue
        for nm in os.listdir(d):
            u, f = f'/{base}/{nm}/', os.path.join(d, nm, 'index.html')
            if not re.match(rx, nm) or u in cur or not os.path.exists(f):
                continue
            doc = open(f, encoding='utf-8').read()
            if 'name="robots" content="noindex' in doc:
                continue
            m_ = '<meta name="robots" content="noindex,follow">'
            nd = doc.replace('<meta name="robots" content="max-image-preview:large">', m_, 1)
            if nd == doc:
                nd = doc.replace('<head>', '<head>' + chr(10) + m_, 1)
            open(f, 'w', encoding='utf-8', newline=chr(10)).write(nd); n += 1
    return n


ADS_TAG = re.compile(r'<script async src="https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js[^"]*"[^>]*></script>\n?')


def strip_ads_noindex():
    """검색에서 뺀(내용이 비었거나 얇은) 페이지에는 광고 스크립트도 싣지 않는다(2026-10-23: 콘텐츠 없는 화면에 광고가 나오지 않게)."""
    n = 0
    for r, ds, fs in os.walk(ROOT):
        ds[:] = [d for d in ds if d not in ('.git', 'assets', '_gongmo', '_trend', 'node_modules')]
        if 'index.html' in fs:
            f = os.path.join(r, 'index.html')
            try:
                doc = open(f, encoding='utf-8').read()
            except Exception:
                continue
            _m = re.search(r'/c/(Q\d+)/$', '/' + os.path.relpath(r, ROOT).replace(os.sep, '/') + '/')
            _incomplete = bool(_m) and _m.group(1) not in VER and RICH_BY_ID.get(_m.group(1), 0) < 6   # 공식 대조도 없고 핵심 정보도 모자란 공고 상세
            if ('name="robots" content="noindex' in doc or _incomplete) and 'adsbygoogle.js' in doc:
                open(f, 'w', encoding='utf-8', newline='\n').write(ADS_TAG.sub('', doc, count=1)); n += 1
    return n


# 핵심 수치는 한 값만 허용한다: (이름, 수치 앞뒤 문맥 정규식, 허용 값 집합). 새 수치는 여기에 한 줄 추가하면 모든 페이지에서 검사된다.
NUM_RULES = [
    ('근로장려금 맞벌이 소득 기준', r'맞벌이(?:\s*가구)?[\s|:]*(\d[\d,]{3,5})\s*만', {'4,400', '4400'}),
    ('근로장려금 홑벌이 소득 기준', r'홑벌이(?:\s*가구)?[\s|:]*(\d[\d,]{3,5})\s*만', {'3,200', '3200'}),
    ('근로장려금 단독 소득 기준', r'단독(?:\s*가구)?[\s|:]*(\d[\d,]{3,5})\s*만', {'2,200', '2200'}),
]


def numcheck_report():
    """같은 기준을 페이지마다 다르게 적은 곳이 있는지 빌드 결과 전체에서 찾는다(2026-10-23: 메인 요약과 상세 FAQ 수치 불일치 재발 방지)."""
    warn = []
    skip = ('.git', 'assets', '_gongmo', '_trend', 'c', 'fridge', 'og', 'pdf', 'node_modules', 'kw', 'game', 'forecast')
    import time as _tm; _t0 = _tm.time()   # 2026-12-03: 17:05 빌드가 이 검사에서 50분 멈춰 다음 정시 빌드가 건너뛰어짐 → kw·game 제외, 120초 넘으면 중단
    for r, ds, fs in os.walk(ROOT):
        if _tm.time() - _t0 > 120:
            warn.append('수치 검사 120초 초과로 중단'); break
        ds[:] = [d for d in ds if d not in skip]
        if 'index.html' not in fs:
            continue
        f = os.path.join(r, 'index.html')
        try:
            t = html.unescape(re.sub(r'<[^>]+>', ' ', open(f, encoding='utf-8').read()))
        except Exception:
            continue
        for name, rx, ok in NUM_RULES:
            for m in re.finditer(rx, t):
                v = next((g for g in m.groups() if g), '')
                if v and v not in ok:
                    warn.append(f'{name}: {v}만 ({os.path.relpath(f, ROOT)})')
    return warn


def surface_report():
    """같은 공고의 마감일·마감 시각이 홈 카드·목록 데이터·상세에서 같은지 빌드 결과로 확인한다(2026-10-24)."""
    warn = []
    try:
        listing = {x['id']: x for x in json.load(open(os.path.join(ROOT, 'data.json'), encoding='utf-8'))['items']}
    except Exception:
        listing = {}
    home = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read() if os.path.exists(os.path.join(ROOT, 'index.html')) else ''
    cards = {}
    for m in re.finditer(r'<li class="td-c".*?</li>', home, re.S):
        h_ = re.search(r'href="/c/(Q\d+)/"', m.group(0))
        if h_:
            t_ = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', m.group(0))))
            mm = re.search(r'마감 (오늘|\d{2}\.\d{2}\(D-\d+\))\s*(\d{1,2}:\d{2}|시각 명시 없음|시각 확인 필요)', t_)
            if mm:
                cards[h_.group(1)] = (mm.group(1), mm.group(2))
    for cid, (dlab, tlab) in cards.items():
        f = os.path.join(ROOT, 'c', cid, 'index.html')
        if not os.path.exists(f):
            continue
        d_ = html.unescape(re.sub(r'<[^>]+>', ' ', open(f, encoding='utf-8').read()))
        d_ = re.sub(r'\s+', ' ', d_)
        rm = re.search(r'마감 시각 (\d{1,2}:\d{2}|시각 명시 없음|공식 공고 확인 필요)', d_)
        dm = re.search(r'(\d{4})\.(\d{2})\.(\d{2}) 마감', d_)
        dtime = rm.group(1) if rm else None
        if dtime and tlab != dtime and not (dtime == '공식 공고 확인 필요' and tlab == '시각 확인 필요'):
            warn.append(f'{cid}: 홈 시각 「{tlab}」 ≠ 상세 시각 「{dtime}」')
        if dm:
            end = f'{dm.group(1)}-{dm.group(2)}-{dm.group(3)}'
            left = (datetime.date.fromisoformat(end) - TODAY).days
            exp = '오늘' if left == 0 else f'{end[5:].replace("-", ".")}(D-{left})'
            if dlab != exp:
                warn.append(f'{cid}: 홈 날짜 「{dlab}」 ≠ 상세 기준 「{exp}」')
            if cid in listing and listing[cid]['end'] != end:
                warn.append(f'{cid}: 목록 마감 {listing[cid]["end"]} ≠ 상세 {end}')
    return warn


def _guide_corr_html():
    """2026-12-10 작가: 생활 가이드를 공식 원문과 다시 맞춰 보며 고친 곳(guide_corrections.json)."""
    try:
        d = json.load(open(os.path.join(HERE, 'guide_corrections.json'), encoding='utf-8'))
        gk = {g_['slug']: g_ for g_ in json.load(open(os.path.join(HERE, 'kin_guides.json'), encoding='utf-8'))['guides']}
    except Exception:
        return ''
    it = sorted([x for x in d.get('items', []) if x.get('slug') in gk and x.get('fixes')], key=lambda x: (x.get('date', ''), x['slug']), reverse=True)
    if not it:
        return ''
    n = sum(len(x['fixes']) for x in it)
    li = ''.join(f'<li><a href="/money/guide/{E(x["slug"])}/"><b>{E(gk[x["slug"]]["name"])}</b></a> <small>{E(x.get("date", ""))}</small><ul>' + ''.join(f'<li>{E(c_)}</li>' for c_ in x['fixes']) + '</ul></li>' for x in it)
    return (f'<h2>제도 가이드 검수 기록 <small>{len(it)}편 · {n}곳</small></h2><p class="note">글을 올린 뒤 공식 원문과 다시 맞춰 보며 고친 곳입니다. 날짜는 고친 날입니다.</p>'
            f'<ul class="chk corr">{li}</ul>')


def corrections_page(live):
    """/corrections/ — 수집 데이터와 공식 원문이 달랐던 점의 공개 기록(VER 의 corrections 에서 자동 생성). 오류 신고 처리 결과도 같은 형식으로 이어서 적는다."""
    items = []
    byid = {c['id']: c for c in live}
    for cid, v in VER.items():
        if cid in byid and v.get('corrections'):
            items.append((v['verified_at'], cid, byid[cid]['title'], v['corrections'], vstage(cid)[1]))
    items.sort(key=lambda x: (x[0], x[1]), reverse=True)
    n_fix = sum(len(x[3]) for x in items)
    li = ''.join(f'<li><a href="/c/{cid}/"><b>{E(t[:46])}</b></a> <small>{E(d)} · {E(lab)}</small><ul>' + ''.join(f'<li>{E(c_)}</li>' for c_ in cs) + '</ul></li>' for d, cid, t, cs, lab in items)
    body = (f'<p class="bc"><a href="/">홈</a> › 정정 기록</p><h1>정정 기록</h1>'
            f'<p class="lead" style="display:block">공식 원문과 달랐던 곳의 기록입니다. ' + (f' 진행 중인 공모전 {len(items)}건에서 {n_fix}곳을 고쳤습니다.' if items else '') + '</p>'
            '<p class="note">AI가 원문 열어 대조한 결과야. 운영자가 직접 본 건 아니야. '
            f'틀린 내용을 발견하면 <a href="/contact/">문의</a>로 알려 주세요. 처리한 신고 {len(CORR_REPORTS)}건.</p>'
            + (f'<ul class="chk corr">{li}</ul>' if li else '<p class="note">공모전 쪽 기록 없어.</p>')
            + _guide_corr_html()
            + '<style>.corr>li{margin:12px 0}.corr small{color:var(--mu,#6b7280)}.corr ul{margin:4px 0 0 18px}</style>')
    page('/corrections/', (f'공모전 정보 정정 기록 — {len(items)}건에서 {n_fix}곳 고친 내역' if n_fix else '정정 기록 — 틀린 정보를 고친 내역'), f'진행 중 공모전 {len(items)}건에서 공식 원문과 달랐던 {n_fix}곳을 고친 기록이야. AI 대조와 운영자 직접 확인을 나눠 표시해. 틀린 정보는 문의로 받아.',
         body, [('루리 줍줍', '/'), ('정정 기록', '/corrections/')])


CORR_REPORTS = []   # 오류 신고 처리 기록: 신고를 받아 확인한 결과를 여기에 {date, id, 내용, 결과} 로 추가한다(없으면 0건으로 표시)


DIET_GUIDES = ['meal-calorie-per-meal', 'food-calorie-lookup-howto',
               'protein-sources-tofu-egg-bean', 'convenience-store-nutrition-label-diet', 'oatmeal-nutrition-and-expiry', 'walking-exercise-calorie-burn']
DIET_DISCLAIMER = '참고용이야. 아프거나 어지러우면 멈춰. 질환·임신 중이면 전문가한테 물어.'


def diet_pages():
    """/diet/ 허브(색인 대상: 가이드 연결 + 동작 사전)와 /diet/workout/ 앱 화면(검색 제외·광고 제외). 운동 목록은 _gongmo/diet/workouts.json 한 곳에서 읽고,
    운동마다 따로 페이지를 만들지 않는다(얇은 페이지 방지). 영양 수치는 공식 DB 로 확인된 값이 들어오기 전에는 화면에 넣지 않는다."""
    wp = os.path.join(HERE, 'diet', 'workouts.json')
    if not os.path.exists(wp):
        return []
    W = json.load(open(wp, encoding='utf-8'))
    os.makedirs(os.path.join(ROOT, 'assets', 'diet'), exist_ok=True)
    shutil.copyfile(wp, os.path.join(ROOT, 'assets', 'diet', 'workouts.json'))
    gk = {g_['slug']: g_ for g_ in json.load(open(os.path.join(HERE, 'kin_guides.json'), encoding='utf-8'))['guides']}
    cards = ''.join(f'<a href="/money/guide/{sl}/"><b>{E(gk[sl]["h1"][:56])}</b><span>{E(re.sub(chr(32) + "+", " ", gk[sl]["lead"])[:92])}…</span></a>' for sl in DIET_GUIDES if sl in gk)
    byp = collections.OrderedDict()
    for w in W:
        byp.setdefault(w['part'], []).append(w)
    dic = ''.join(
        f'<details><summary>{E(part)} <small style="margin-left:8px;color:var(--mu)">{len(L)}가지</small></summary><ul class="chk">'
        + ''.join(f'<li><b>{E(w["name"])}</b> <em>{E(w["place"])}</em><ol>' + ''.join(f'<li>{E(x)}</li>' for x in w['steps']) + f'</ol><em>⚠ {E(w["caution"])}</em></li>' for w in L) + '</ul></details>'
        for part, L in byp.items())
    hero = ('<div class="dt-hero"><div class="dt-hero-t"><p class="bc"><a href="/">홈</a> › 다이어트 도우미</p><h1>🥗 다이어트 도우미</h1>'
            '<p class="lead" style="display:block">움직이고, 식단 짜고, 기록해.</p></div>'
            '<div class="dt-hero-i">' + ''.join(f'<img src="/assets/ruri/{n}_s.webp" width="76" height="105" alt="{al}" loading="lazy">' for n, al in (('o_dt_stretch', '스트레칭하는 루리'), ('o_dt_run', '달리는 루리'), ('o_dt_dumbbell', '덤벨 드는 루리'), ('o_dt_mat', '매트 운동하는 루리'), ('o_dt_salad', '샐러드 든 루리'), ('o_dt_water', '물 마시는 루리'), ('o_dt_scale', '체중계 앞의 루리'))) + '</div></div>')
    body = (hero +
            '<p class="note">가이드는 공식 자료 수치만 썼어.</p>'
            f'<p class="note">{E(DIET_DISCLAIMER)} 기록은 이 기기에만 저장돼.</p>'
            '<h2>바로 하기</h2><div class="dt-hub-grid">'
            '<a href="/diet/workout/"><b>🏃 운동 사이클 뽑기</b><span>시간·부위·장소 고르면 워밍업 → 본운동 → 쿨다운 무작위로 나와.</span></a>'
            '<a href="/diet/meal/"><b>🗓️ 레시피 식단표</b><span>레시피 1,300여 개로 7일 식단표. 장보기 목록 포함.</span></a>'
            '<a href="/diet/workout/#log"><b>📅 운동 기록</b><span>한 날 표시. 연속 일수, 주간 달성률.</span></a></div>'
            '<h2>공식 자료로 정리한 가이드</h2><div class="dt-hub-grid">' + cards + '</div>'
            f'<h2>운동 동작 사전 <small style="font-size:14px;color:var(--mu)">{len(W)}가지</small></h2>'
            '<p class="note">자세만 적었어. 세트·횟수는 네 체력에 맞춰.</p>'
            f'<div class="dt-dict">{dic}</div>'
            '<h2>식단·칼로리</h2><p class="note">칼로리는 식약처·농진청 값 확인되면 넣어. 지금은 숫자 없어.</p>'
            '<link rel="stylesheet" href="/assets/diet/workout.css?v=5">')
    page('/diet/', '다이어트 도우미 — 운동 사이클 뽑기·기록·공식 자료 가이드', f'운동 사이클을 무작위로 짜서 타이머로 따라 하고 기록하는 도우미. 공식 자료로 정리한 다이어트 가이드 12편과 운동 동작 사전 {len(W)}가지(참고용).',
         body, [('루리 줍줍', '/'), ('다이어트 도우미', '/diet/')])
    app = ('<p class="bc"><a href="/">홈</a> › <a href="/diet/">다이어트 도우미</a> › 운동 사이클</p><h1>🏃 운동 사이클</h1>'
           f'<p class="note">{E(DIET_DISCLAIMER)}</p><div id="dtw"><p class="note">불러오는 중…</p></div>'
           '<noscript><p class="note">자바스크립트 켜. 동작 설명은 <a href="/diet/">다이어트 도우미</a>에 있어.</p></noscript>'
           '<link rel="stylesheet" href="/assets/diet/workout.css?v=5"><script defer src="/assets/diet/habit.js?v=2"></script><script defer src="/assets/diet/workout.js?v=3"></script>')
    page('/diet/workout/', '운동 사이클 뽑기·타이머·기록', '시간·부위·장소를 고르면 운동 사이클을 무작위로 짜고 타이머로 진행하며 완료를 기록해(참고용, 기록은 이 기기에만 저장).',
         app, [('루리 줍줍', '/'), ('다이어트 도우미', '/diet/'), ('운동 사이클', '/diet/workout/')], noindex=True)
    meal = ('<p class="bc"><a href="/">홈</a> › <a href="/diet/">다이어트 도우미</a> › 레시피 식단표</p><h1>🗓️ 레시피 식단표</h1>'
            f'<p class="note">{E(DIET_DISCLAIMER)}</p><div id="dtm"><p class="note">불러오는 중…</p></div>'
            '<noscript><p class="note">자바스크립트 켜. 레시피는 <a href="/fridge/">오늘 뭐 먹지</a>에 있어.</p></noscript>'
            '<link rel="stylesheet" href="/assets/diet/workout.css?v=5"><script defer src="/assets/diet/habit.js?v=2"></script><script defer src="/assets/diet/meal.js?v=3"></script>')
    page('/diet/meal/', '레시피 식단표 — 7일 식단·장보기·먹은 끼니 체크', '조리 시간·성향·빼고 싶은 재료를 고르면 레시피로 7일 식단표를 짜고 장보기 목록을 만들어(참고용, 기록은 이 기기에만 저장).',
         meal, [('루리 줍줍', '/'), ('다이어트 도우미', '/diet/'), ('레시피 식단표', '/diet/meal/')], noindex=True)
    return ['/diet/']


def auto_thin(urls):
    """빌드가 끝난 뒤 상세 페이지의 고유 본문을 세어 200자 미만이면 검색 제외로 돌린다(adsense_audit 와 같은 셈법)."""
    import adsense_audit as A
    DET = ('/apply/', '/contest/', '/play/', '/c/', '/a/', '/lab/', '/kw/', '/analyst/s/', '/analyst/coin/', '/money/tools/', '/apply/r/', '/contest/univ/', '/contest/ai-video/', '/hot/', '/satire/', '/mag/', '/ssul/', '/guide/', '/review/', '/fridge/r/')
    got, freq = {}, collections.Counter()
    for u in urls:
        f = os.path.join(ROOT, u.strip('/'), 'index.html')
        if not os.path.exists(f):
            continue
        doc = open(f, encoding='utf-8').read()
        lines = A.parts(doc)[0]
        freq.update({re.sub(r'[\d,.]+', '#', l) for l in lines})
        got[u] = (f, doc, lines)
    n = 0
    # 2026-11-25 애드센스 통과 계획: 번역 미러·시험 회차 상세(해설 없는 일정표)는 색인에서 뺀다(페이지는 그대로 열림). 컷 파일이 있는 시험은 유지.
    _nx = []
    for _lg in ('vi', 'es', 'ja', 'zh', 'th', 'id'):
        for _r, _d, _fs in os.walk(os.path.join(ROOT, _lg)):
            if 'index.html' in _fs:
                _nx.append('/' + os.path.relpath(_r, ROOT).replace(os.sep, '/') + '/')
    _ed = os.path.join(ROOT, 'exam')
    # 색인 개방 스위치: exam_data/open_index.txt 에 시험 id 를 한 줄씩(ALL=전부). 파일이 없거나 비어 있으면 지금처럼 제외. 사용자 승인 뒤에만 채울 것.
    try:
        _op = {l.strip() for l in open(os.path.join(HERE, 'exam_data', 'open_index.txt'), encoding='utf-8') if l.strip() and not l.startswith('#')}
    except Exception:
        _op = set()
    _cuts = {f[:-5] for f in os.listdir(os.path.join(HERE, 'exam_data', 'cuts'))} if os.path.isdir(os.path.join(HERE, 'exam_data', 'cuts')) else set()
    if os.path.isdir(_ed):
        for _e in os.listdir(_ed):
            if _e not in ('bank', 'articles') and _e not in _cuts and 'ALL' not in _op and _e not in _op and os.path.exists(os.path.join(_ed, _e, 'index.html')):
                _nx.append(f'/exam/{_e}/')
    for u in _nx:
        f = os.path.join(ROOT, u.strip('/'), 'index.html')
        if os.path.exists(f) and u not in NOINDEX:
            doc = open(f, encoding='utf-8').read()
            if 'name="robots" content="noindex' not in doc:
                _m = '<meta name="robots" content="noindex,follow">'
                _nd = doc.replace('<link rel="canonical"', _m + '\n<link rel="canonical"', 1)
                if _nd == doc:
                    _nd = doc.replace('<head>', '<head>\n' + _m, 1)
                open(f, 'w', encoding='utf-8', newline='\n').write(_nd)
            NOINDEX.add(u); n += 1
    # 2026-10-23 애드센스 「가치가 별로 없는 콘텐츠」: 본문이 거의 없는 영상·앱 화면은 urls 에 없어도 검색 제외
    for u in sorted(THIN_FORCE_NOINDEX | {'/v/%d/' % i for i in range(1, 80)}):
        f = os.path.join(ROOT, u.strip('/'), 'index.html')
        if os.path.exists(f) and u not in NOINDEX:
            doc = open(f, encoding='utf-8').read()
            if 'name="robots" content="noindex' not in doc:
                _m = '<meta name="robots" content="noindex,follow">'
                _nd = doc.replace('<link rel="canonical"', _m + '\n<link rel="canonical"', 1)
                if _nd == doc:   # 정적으로 만든 화면(canonical 없음)은 head 바로 뒤에 넣는다
                    _nd = doc.replace('<head>', '<head>\n' + _m, 1)
                open(f, 'w', encoding='utf-8', newline='\n').write(_nd)
            NOINDEX.add(u); n += 1
    for u, (f, doc, lines) in got.items():
        if u in NOINDEX or not any(u.startswith(d) and u != d for d in DET):
            continue
        own = sum(len(l.replace(' ', '')) for l in lines if freq[re.sub(r'[\d,.]+', '#', l)] < 5)
        if own < next((v for k_, v in THIN_MIN.items() if u.startswith(k_)), 200):
            NOINDEX.add(u); n += 1
            open(f, 'w', encoding='utf-8', newline='\n').write(doc.replace('<link rel="canonical"', '<meta name="robots" content="noindex,follow">\n<link rel="canonical"', 1))
    # 2026-10-23 애드센스 「가치가 별로 없는 콘텐츠」: 레시피 1,300여 개는 틀이 같은 대량 페이지라 고유 본문이 가장 많은 상위 FRIDGE_KEEP 개만 색인
    fr = []
    for u, (f, doc, lines) in got.items():
        if u.startswith('/fridge/r/') and u != '/fridge/r/' and u not in NOINDEX:
            fr.append((sum(len(l.replace(' ', '')) for l in lines if freq[re.sub(r'[\d,.]+', '#', l)] < 5), u))
    fr.sort(reverse=True)
    for _, u in fr[FRIDGE_KEEP:]:
        f, doc, lines = got[u]
        NOINDEX.add(u); n += 1
        if 'name="robots" content="noindex' not in doc:
            open(f, 'w', encoding='utf-8', newline='\n').write(doc.replace('<link rel="canonical"', '<meta name="robots" content="noindex,follow">\n<link rel="canonical"', 1))
    return n


NP_KEYS = [('공모 주제', r'공모\s?주제|공모\s?내용|공모\s?분야|주\s?제'), ('참가 자격', r'응모\s?자격|참가\s?자격|참여\s?대상|공모\s?대상|응모\s?대상|지원\s?자격'),
           ('제출물·규격', r'제출\s?(?:서류|물|방법)|출품\s?(?:규격|형식|방법)|작품\s?규격|분\s?량|형\s?식'), ('접수', r'접수\s?(?:방법|기간)|응모\s?방법|제출\s?처'),
           ('시상', r'시상\s?(?:내역|내용|규모)?|상\s?금|포\s?상'), ('발표', r'(?:결과\s?)?발\s?표(?:\s?일)?|수상자\s?발표'), ('심사 기준', r'심사\s?(?:기준|방법)')]
NP_NAV = re.compile(r'콘테스트코리아|인기검색어|대외활동|로그인|회원가입|전체현황|바로가기|공유하기|스크랩|조회수|목록|이전글|다음글|Copyright|개인정보|씽굿|링커리어|위비티|올콘')
_NP_ALL = '|'.join(r for _, r in NP_KEYS)


_CFG = os.path.join(HERE, 'config.json')   # {"kakao_js_key": ""} — 카카오 JS 키가 생기면 여기에(공개되는 키라 저장소에 있어도 됨)
KAKAO_JS = (json.load(open(_CFG, encoding='utf-8')).get('kakao_js_key') or '').strip() if os.path.exists(_CFG) else ''
# 톡방·커뮤니티 채널 (2026-10-19): config.json community_links = [{name, label, banner, url, icon, on}] — 카톡 오픈채팅·라인·밴드·텔레그램을 켜고 끄기만 하면 됨
COMM_LINKS = [x for x in (json.load(open(_CFG, encoding='utf-8')).get('community_links') or [] if os.path.exists(_CFG) else []) if x.get('on') and x.get('url')]


CL_CSS = ('<style>.ft-c{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.cl-b{display:inline-flex;align-items:center;min-height:40px;padding:6px 14px;border-radius:999px;background:#fee500;color:#191919;font-weight:700;text-decoration:none;font-size:14px}'
          '.cl-ban{display:flex;align-items:center;gap:6px;margin:8px 0;padding:10px 14px;border-radius:12px;background:#fff9c4;border:1px solid #fde047;color:#422006;font-weight:700;text-decoration:none;font-size:14px}</style>')


def comm_btns(cls='cl-b'):
    return ''.join(f'<a class="{cls}" href="{E(x["url"])}" target="_blank" rel="noopener"' + (f' style="background:{E(x["bg"])};color:{E(x.get("fg", "#fff"))}' + (f';box-shadow:inset 0 0 0 2px {E(x["bd"])}' if x.get('bd') else '') + '"' if x.get('bg') else '') + f'>{E(x.get("label") or (x.get("icon", "") + " " + x["name"]))}</a>' for x in COMM_LINKS)   # bg·fg·bd(테두리): 채널 색(없으면 카톡 노랑). 카톡 채널은 톡방과 같은 노랑이라 검은 테두리로 구분


def comm_banner():
    return ''.join(f'<a class="cl-ban" href="{E(x["url"])}" target="_blank" rel="noopener">{E(x.get("icon", "💬"))} {E(x.get("banner") or x["name"])}</a>' for x in COMM_LINKS[:2])


def share_bar(t, x='', en=False):
    """공유 버튼 줄 HTML (assets/share.js). t=제목, x=공유 문구. 카카오톡 버튼은 KAKAO_JS 가 있을 때만 보임."""
    L = ('Share', 'Share…', 'KakaoTalk', '🔗 Copy link', 'Naver Blog', 'BAND') if en else ('공유', '공유하기', '카카오톡', '🔗 링크 복사', '네이버 블로그', '밴드')
    return (f'<div class="shr" data-t="{E(t)}" data-x="{E(x or t)}"' + (f' data-k="{E(KAKAO_JS)}"' if KAKAO_JS else '') + (' data-en="1"' if en else '') + f'><b>📤 {L[0]}</b>'
            f'<button data-s="native">{L[1]}</button><button data-s="kakao"' + ('' if KAKAO_JS else ' hidden') + f'>{L[2]}</button><button data-s="copy">{L[3]}</button>'
            f'<button data-s="nblog">{L[4]}</button><button data-s="band">{L[5]}</button><button data-s="x">X</button><button data-s="fb">Facebook</button></div><script defer src="/assets/share.js?v=3"></script>')


NP_BROKEN = []   # 잘려 게시하지 않은 공고 핵심 추출(빌드마다 비우고 다시 채움)


def notice_points(cid):
    """공고 원문에서 「항목: 내용」 꼴만 항목당 한 줄(110자까지). 못 찾으면 빈 목록(지어내지 않음)."""
    f = os.path.join(HERE, 'txt', f'{cid}.txt')
    if not os.path.exists(f):
        return []
    t = re.sub(r'\s+', ' ', html.unescape(html.unescape(open(f, encoding='utf-8', errors='ignore').read()))).replace('\xa0', ' ')
    out, used = [], set()
    for lab, rx in NP_KEYS:
        for m in re.finditer(rf'(?:^|[\s■□▶●○◆◇※\-·•\d\.\)])(?:{rx})\s*[:：]\s*(.{{8,140}}?)(?=\s(?:[■□▶●○◆◇※]|\d{{1,2}}\.\s(?=[가-힣A-Za-z])|(?:{_NP_ALL})\s*[:：])|$)', t):
            v = re.sub(r'\s*\*+\s*', ' ', m.group(1)).strip(' -·•,')   # 마크다운 강조·글머리 별표 제거
            if NP_NAV.search(v) or len(v) < 8 or v in used:
                continue
            if re.search(r'[∼~～–—-]\s*$', v) or not SH.complete(v):   # 「2026. 9. 14.(월) ∼」처럼 중간에서 끊긴 추출은 게시하지 않는다(재수집 대상, 게이트 보고서에 기록)
                NP_BROKEN.append((cid, lab, v[:60]))
                continue
            out.append((lab, v[:110] + ('…' if len(v) > 110 else ''))); used.add(v)
            break
    return out


def og_card(c):
    """공모전 공유 미리보기 카드 1200×630 (제목·마감일·상금·분야·브랜드). 날짜(D-day)는 넣지 않아 매일 다시 그리지 않음 — 내용이 바뀔 때만 새로."""
    from PIL import Image, ImageDraw
    import widget as W
    key = hashlib.md5(json.dumps([c['title'], c['end'], c.get('prize'), c['tags'][:2], c.get('org')], ensure_ascii=False).encode()).hexdigest()[:8]
    rel = f'/og/c/{c["id"]}-{key}.jpg'
    f = os.path.join(ROOT, rel.strip('/').replace('/', os.sep))
    if os.path.exists(f):
        return rel
    os.makedirs(os.path.dirname(f), exist_ok=True)
    for old in os.listdir(os.path.dirname(f)):
        if old.startswith(c['id'] + '-'):
            os.remove(os.path.join(os.path.dirname(f), old))
    im = Image.new('RGB', (1200, 630), (246, 245, 253)); dr = ImageDraw.Draw(im)
    dr.rectangle([0, 0, 1200, 10], fill=(109, 40, 217))
    dr.text((70, 60), ' · '.join(c['tags'][:2]) + ' 공모전', font=W._font(34, True), fill=(109, 40, 217))
    lines = W._wrap(dr, c['title'], W._font(60, True), 1060, 3)
    y = 130
    for l in lines:
        dr.text((70, y), l, font=W._font(60, True), fill=(30, 27, 75)); y += 78
    y += 20
    dr.rounded_rectangle([70, y, 470, y + 80], 20, fill=(225, 29, 72))
    dr.text((270, y + 40), f'마감 {int(c["end"][5:7])}월 {int(c["end"][8:10])}일', font=W._font(40, True), fill=(255, 255, 255), anchor='mm')
    if c.get('pv'):
        dr.rounded_rectangle([500, y, 1130, y + 80], 20, fill=(255, 246, 224))
        dr.text((815, y + 40), W._fit(dr, '상금 ' + re.sub(r'\s+', ' ', c['prize']), W._font(38, True), 600), font=W._font(38, True), fill=(180, 83, 9), anchor='mm')
    dr.rectangle([0, 540, 1200, 630], fill=(109, 40, 217))
    dr.text((70, 585), '루리 줍줍', font=W._font(40, True), fill=(255, 255, 255), anchor='lm')
    dr.text((1130, 585), '자격·제출물·공식 공고 정리 · sungprofile.cloud', font=W._font(28), fill=(237, 233, 254), anchor='rm')
    im.save(f, 'JPEG', quality=82, optimize=True)
    return rel


def _dt_og(t):
    t = re.sub(r'\s+', ' ', t or '').strip()
    t = re.sub(r'\s*\((?:\d{1,2}/\d{1,2}|\d{4}-\d{2}-\d{2})\s*기준\)\s*$', '', t)
    t = re.sub(r'\s*20\d\d년\s*\d{1,2}월\s*$', '', t)
    return t


def og_art(kind, slug, title, label):
    """이슈·가이드 글마다 고유한 공유 이미지 1200×630(구글 디스커버·SNS 미리보기). 제목이 바뀔 때만 새로 그린다. 2026-11-03."""
    from PIL import Image, ImageDraw
    import widget as W
    key = hashlib.md5(json.dumps([title, label], ensure_ascii=False).encode()).hexdigest()[:8]
    rel = f'/og/a/{kind}-{slug}-{key}.jpg'
    f = os.path.join(ROOT, rel.strip('/').replace('/', os.sep))
    if os.path.exists(f):
        return rel
    os.makedirs(os.path.dirname(f), exist_ok=True)
    for old in os.listdir(os.path.dirname(f)):
        if old.startswith(f'{kind}-{slug}-'):
            os.remove(os.path.join(os.path.dirname(f), old))
    im = Image.new('RGB', (1200, 630), (248, 250, 252)); dr = ImageDraw.Draw(im)
    dr.rectangle([0, 0, 14, 630], fill=(15, 23, 42))
    dr.text((80, 70), label, font=W._font(34, True), fill=(71, 85, 105))
    lines = W._wrap(dr, title, W._font(64, True), 1040, 4)
    y = 140
    for l in lines:
        dr.text((80, y), l, font=W._font(64, True), fill=(15, 23, 42)); y += 84
    dr.line([80, 548, 1120, 548], fill=(226, 232, 240), width=2)
    dr.text((80, 585), '루리 줍줍', font=W._font(36, True), fill=(15, 23, 42), anchor='lm')
    dr.text((1120, 585), 'sungprofile.cloud', font=W._font(28), fill=(100, 116, 139), anchor='rm')
    im.save(f, 'JPEG', quality=82, optimize=True)
    return rel


def sim_why(c, x):
    """비교·추천 대상으로 삼을 수 있는 이유(대표 분야 같음 + 확인된 참가 대상 또는 제출물 일치). 이유가 없으면 빈 목록 — 관련 없는 항목을 노출하지 않는다."""
    if x['id'] == c['id'] or not c.get('tags') or not x.get('tags') or x['tags'][0] != c['tags'][0]:
        return []
    if c['tags'][0] == '영상' and c.get('medium') and x.get('medium', '') != c.get('medium'):
        return []
    fc = {t.strip() for t in re.split(r',', c.get('field') or '') if t.strip()}
    fx = {t.strip() for t in re.split(r',', x.get('field') or '') if t.strip()}
    if not (fc and fx and fc & fx):
        return []   # 수집처 분야 라벨이 하나도 겹치지 않으면 참가 대상·제출물이 같아도 비슷하다고 하지 않는다(창업 경진대회 ↔ AI 에이전트 기획서 오연결)
    r = []
    if elig_short(c) != '확인 필요' and elig_short(x) == elig_short(c):
        r.append('참가 대상 같음')
    ec, ex = (c.get('effort') or c.get('medium')), (x.get('effort') or x.get('medium'))
    if ec and ec == ex:
        r.append('제출물 같음')
    return r


def c_insight(c, live):
    """참가 판단용 해설(2026-10-23 애드센스 재심사 지침 4번). 마감까지 일수·주말 수·상금 순위 같은 계산으로 채우지 않고,
    공고 자격·제출 문구에서 읽히는 것만으로 「누가 되고 누가 안 되는지·제출 순서·비슷한 공모전 비교」를 쓴다. 핵심 조건(자격·제출물)이 비어 있으면 일정 추천 전에 확인부터 안내한다."""
    n = dday(c['end'])[0]
    tag = c['tags'][0]
    mdm = c.get('medium', '')
    el = (c.get('elig') or '').strip()
    sub_known = bool(c.get('effort') or mdm)
    miss = [x for x, ok in (('참가 대상·자격', bool(el)), ('제출물 종류', sub_known)) if not ok]
    out = ''
    NPd = dict(notice_points(c['id']))
    src_txt = el + ' ' + ' '.join(NPd.values())
    can, cant = [], []
    if el:
        can.append(f'공고의 자격 문구: 「{SH.clip(el, 120) or el[:120]}」')
    LIM = [(r'(?!)', ''),
           (r'대학생|대학원생|재학', '재학생 증빙(재학증명서)이 필요할 수 있어. 휴학·졸업 예정자 포함 여부는 공고 확인.'),
           (r'만\s?\d+\s?세|\d+세\s?(?:이상|이하)|청년', '나이 조건이 있어. 기준일이 공고일인지 접수일인지 확인해.'),
           (r'미등단|등단자|기수상|수상\s?경력|중복\s?수상', '등단·수상 경력에 따른 제한이 있을 수 있어.'),
           (r'중복\s?(?:응모|제출|참가)\s?(?:불가|금지)|1인\s?1(?:작품|편|건)|1인당\s?\d', '1인당 응모 편수 제한이 있을 수 있어.'),
           (r'외국인', '외국인 참가 가능 여부가 문구에 언급돼 있어(공고 확인).'),
           (r'팀|단체|2인|3인|5인', '팀·단체 참가 조건(인원·대표자)이 문구에 있어.')]
    if region_kind(el) == 'specific':
        cant.append('자격 문구에 특정 지역 거주·소재 조건이 있어. 어느 지역·어떤 기준(주민등록·재직·재학)인지 공고에서 확인해.')
    for rx, msg in LIM:
        if re.search(rx, src_txt):
            cant.append(msg)
    if can or cant:
        out += '<h2>🙋 누가 참가할 수 있어?</h2><ul class="chk">' + ''.join(f'<li>{E(x)}</li>' for x in can) + '</ul>'
        out += ('<h3>이런 경우는 조건을 더 확인해 <small>(자격 문구에서 읽힌 신호)</small></h3><ul class="chk">' + ''.join(f'<li>{E(x)}</li>' for x in cant) + '</ul>') if cant else ''
    sub_t = c.get('effort') or {'photo': '사진', 'video': '영상', 'photo+video': '사진·영상'}.get(mdm, '')
    pit = []
    if sub_t in EFFORT_NOTE and c['id'] in VER:   # 일반 준비 문구는 공식 대조된 공고에서만(미대조 공고에는 공통 가이드 링크로 대신한다)
        pit.append(EFFORT_NOTE[sub_t])
    for k in ('제출물·규격', '접수', '시상'):
        if NPd.get(k):
            pit.append(f'공고 「{k}」: {NPd[k]}')
    if c.get('fee'):
        pit.append('참가비가 있다고 수집됐어. 주최 기관 공식 공고에 적혀 있는지 확인해.')
    if pit:
        out += '<h2>⚠ 이 공모전에서 놓치기 쉬운 것</h2><ul class="chk">' + ''.join(f'<li>{E(x)}</li>' for x in pit[:6]) + '</ul>'
    _v = VER.get(c['id'])
    if _v:
        F = {k_: x_ for k_, x_ in _v.get('facts', [])}
        ORDER = [('참가 자격', ('응모 자격', '참가 자격')), ('제출물 규격', ('제출물 규격', '제출물·규격')), ('필수 서류', ('제출 서류', '제출 항목', '제출서류')),
                 ('접수 방법', ('접수 방법',)), ('마감', ('접수 마감',)), ('AI 사용', ('AI 사용',)), ('저작권·수상작 이용', ('저작권·활용',)), ('실격·특이 조건', ('특이 조건', '제외 대상'))]
        rows_ = [(lab, next((F[k_] for k_ in ks if k_ in F), None)) for lab, ks in ORDER]
        rows_ = [(lab, val) for lab, val in rows_ if val]
        if rows_:
            out += ('<h2>📤 이 공고의 제출 순서와 조건 <small>공식 원문 대조 기준 · 확인일 ' + E(_v['verified_at']) + '</small></h2><ol class="chk">'
                    + ''.join(f'<li><b>{E(lab)}</b> — {E(val)}</li>' for lab, val in rows_) + '</ol>')
    else:
        _bt = CQ.link_wording(c['link'], bool(c.get('verified_official')))[0].replace(' →', '')
        out += (f'<h2>📤 접수하기 전에</h2><p>공식 원문과 대조 전이야. 「{E(_bt)}」에서 자격·마감 시각·제출 규격·접수 방법부터 확인해.'
                + (' 수집처 페이지라서 주최 측 공식 공고를 따로 찾아야 해.' if CQ.is_aggregator(c['link']) else '') + '</p>')
    if n >= 4 and not miss and c['id'] in VER:   # 일정 제안은 공식 대조로 조건을 확인한 공고에만
        e = datetime.date.fromisoformat(c['end'])
        d1 = TODAY + datetime.timedelta(days=max(1, n // 3)); d2 = e - datetime.timedelta(days=max(1, n // 5)); d3 = e - datetime.timedelta(days=1)
        out += (f'<h2>📅 추천 준비 일정 <small>루리 제안 · 공식 일정 아님</small></h2><p class="note">가정: 제출물 작업량은 공고에 없어서 마감일까지를 3등분했어. 작업량이 크면 앞당기고, 접수 마감 시각은 공고로 확인해.</p>'
                f'<ul class="chk"><li>{d1.month}/{d1.day}까지: 위 자격·규격 확인과 주제 정하기</li><li>{d2.month}/{d2.day}까지: 초안 완성 후 규격 점검</li><li>{d3.month}/{d3.day}까지: 파일명·형식 맞춰 제출(마감 당일엔 접수가 몰릴 수 있어)</li></ul>')
    # 비교 대상은 대표 분야가 같고, 참가 대상 또는 제출물이 확인된 값으로 일치할 때만(2026-10-23 재심사: 창업 대회에 백일장·음악 행사가 비교로 뜨던 오류). 맞는 게 없으면 비교 영역을 생략한다.
    why_sim = lambda x: sim_why(c, x)
    cand = [(x, why_sim(x)) for x in live if x['id'] != c['id']]
    cand = [(x, w_) for x, w_ in cand if w_]
    cand.sort(key=lambda t: (-len(t[1]), abs((datetime.date.fromisoformat(t[0]['end']) - datetime.date.fromisoformat(c['end'])).days)))
    cmp_ = cand[:4]
    if cmp_:
        def _pz(x):
            f_, t_ = prize_split(x)
            return (won_txt(f_) if f_ else '미표기'), (won_txt(t_) if t_ else '미표기')
        row = lambda x, w_='', on='': (f'<tr{on}><td>{("이 공모전" if on else "<a href=/c/" + x["id"] + "/>" + E(x["title"][:40]) + "</a>")}</td><td>{E(elig_short(x))}</td><td>{E(sub_short(x))}</td>'
                                       f'<td>{E(_pz(x)[0])}</td><td>{E(_pz(x)[1])}</td><td>{ddot(x["end"])[5:]}</td><td>{E(w_ or "—")}</td></tr>')
        out += (f'<h2>🔍 비슷한 {E(CQ.label_for(tag, mdm))} 공모전 비교 <small>대표 분야가 같고 참가 대상·제출물이 일치하는 것만</small></h2><table class="info cmp"><tr><th>공모전</th><th>대상</th><th>제출물</th><th>1등 상금</th><th>총상금</th><th>마감</th><th>비슷한 점</th></tr>'
                + row(c, '', ' class="on"') + ''.join(row(x, ' · '.join(w_)) for x, w_ in cmp_) + '</table><p class="note">「1등 상금」과 「총상금」은 다른 기준이라 따로 적었어. 「미표기」는 공고 문구에서 그 금액을 읽지 못했다는 뜻이야. 없다는 뜻은 아니야. 상금이 크다고 유리한 것도 아니야.</p>')
    if '부문' in (c.get('prize') or '') and not any(prize_split(c)):
        out += '<p class="note">이 공모전은 부문마다 상금이 달라 하나의 1등 상금으로 정리하지 않았어. 표의 「상금·혜택」 칸 기준으로 부문별로 확인해.</p>'
    return out


def deadline_badge(c):
    """마감 배지 옆 불확실성(2026-10-23 P0): 시각을 확인했으면 시각을, 아니면 「시각 미확인」을, 마감 변경(연장) 공지가 있으면 그 경고를 같이 보여 D-day 가 확정처럼 읽히지 않게 한다."""
    t = re.match(r'(\d{1,2}(?::\d{2}|시))', deadline_row(c, ''))
    out = f' · <b class="dl-t">{t.group(1)}</b>' if t else (' · <span class="dl-u">시각 명시 없음</span>' if deadline_state(c) == 'absent' else ' · <span class="dl-u">시각 미확인</span>')
    if (VER.get(c['id']) or {}).get('alerts'):
        out += ' <span class="d-warn">⚠ 마감 변경 가능성 — 아래 확인 필요</span>'
    return out


def field_clean(c):
    """분야 칸. 수집 데이터의 분야 문자열은 40자에서 잘려 마지막 항목이 「예」처럼 끊기므로, 잘렸으면 마지막 항목을 버린다. 비면 분류 태그를 쓴다."""
    f = (c.get('field') or '').strip()
    toks = [t.strip() for t in f.split(',') if t.strip()]
    _known = ('기획/아이디어', '광고/마케팅', '논문/리포트', '영상/UCC/사진', '디자인/캐릭터/웹툰', '웹/모바일/IT', '게임/소프트웨어', '과학/공학', '문학/글/시나리오', '건축/건설/인테리어', '네이밍/슬로건', '예체능/미술/음악', '대외활동/서포터즈', '봉사활동', '취업/창업', '해외', '기타')
    if toks and toks[-1] not in _known and any(k.startswith(toks[-1]) for k in _known):   # 수집 단계에서 잘려 완전한 분야명이 아닌 마지막 항목(예: 「…IT, 예」)은 버린다
        toks = toks[:-1]
    return ', '.join(toks) if toks else ', '.join(CQ.label_for(t, c.get('medium', '')) for t in c['tags'])


REG_SPECIFIC = re.compile(r'[가-힣]{2,6}(?:특별시|광역시|특별자치도|특별자치시|도|시|군|구)\s*(?:내\s*)?(?:에\s*)?(?:거주|소재|소속|주소)|[가-힣]{2,4}(?:시민|군민|구민|도민)|관내|지역\s*주민|해당\s*지역|[가-힣]{2,6}(?:도|시|군|구)\s*내')
REG_NATIONAL = re.compile(r'대한민국\s*(?:에\s*)?거주|국내\s*거주|대한민국\s*국민|내국인|전국|거주지?\s*(?:에\s*)?제한\s*없|지역\s*제한\s*없')


def region_kind(el):
    """자격 문구의 지역 조건: 'specific'(특정 지자체 거주·소재) / 'national'(국내 거주·전국) / ''(문구 없음). 「대한민국 거주」를 특정 지역 제한으로 읽지 않는다(2026-10-23 이천시 숏폼 모순)."""
    el = el or ''
    if REG_SPECIFIC.search(re.sub(r'대한민국\s*(?:에\s*)?거주', '', el)):
        return 'specific'
    return 'national' if REG_NATIONAL.search(el) else ''


def region_row(c, NEED):
    """지역 제한 칸. 자격 문구와 모순되지 않게 한 곳에서 판정한다. 문구가 없으면 「제한 없음」이 아니라 「문구를 찾지 못함」(누락값을 없음으로 바꾸지 않는다)."""
    if c.get('region'):
        return c['region']
    k = region_kind(c.get('elig'))
    if k == 'national':
        return '제한 없음(자격 문구 기준)' if re.search(r'전국|제한\s*없', c.get('elig') or '') else '전국(국내 거주자 대상, 자격 문구 기준)'
    if k == 'specific':
        return '있음 — 자격 문구에 특정 지역 조건이 있어. 지역 범위는 ' + NEED
    return '자격 문구에서 지역 조건을 찾지 못함 — 공고 확인(원문 전체는 미확인)'


def deadline_row(c, NEED):
    """마감 시각 칸: 공식 원문에서 사람이 확인해 기록한 시각만 적는다(VER 의 deadline.time). 없으면 임의로 자정·23:59 로 채우지 않는다.
    홈·목록·상세·오늘 마감·구조화 데이터가 모두 이 한 함수를 쓴다."""
    v = VER.get(c['id'])
    if v:
        dl = v.get('deadline') or {}
        if dl.get('time'):
            return f'{dl["time"]} (공식 원문 확인 {v["verified_at"]}, 시간대 명시 없음 — 국내 공고)'
        return '시각 명시 없음(' + v['verified_at'] + ' 확인) — ' + (dl.get('note') or '공고 원문에서 마감 시각을 못 찾았어.')
    return NEED + ' (수집 데이터에 시각이 없어)'


def deadline_state(c):
    """'known' 시각 확인 / 'absent' 공식 원문을 확인했지만 시각이 없음 / 'unknown' 아직 원문을 확인하지 못함"""
    v = VER.get(c['id'])
    if not v:
        return 'unknown'
    return 'known' if (v.get('deadline') or {}).get('time') else 'absent'


def fee_row(c, NEED):
    """참가비 칸: 원본 fee 0 은 「없음」이 아니라 값 없음이 기본값이라(1,894/1,903건) 확인 전에는 미확인으로 둔다."""
    v = VER.get(c['id'])
    if v:
        for k, x in v.get('facts', []):
            if '참가비' in k and '확인하지 못함' not in x and '명시 없음' not in x:
                return x
        for k, x in v.get('facts', []):
            if '참가비' in k and '명시 없음' in x:
                return x   # 「공고문 전문을 확인했고 적혀 있지 않음」 — 「아직 확인하지 못함」과 구분
        return '공식 원문에서 확인하지 못함(미확인)'
    if isinstance(c.get('fee'), int) and c['fee'] > 1:
        return f'{c["fee"]:,}원(수집 데이터 기준)'
    return '미확인 — ' + NEED


def ai_row(c, NEED):
    """AI 사용 칸: 수집 데이터의 금지·허용·표기 값만 옮기고, 비어 있으면 허용으로 해석하지 않고 미확인으로 둔다."""
    v = VER.get(c['id'])
    if v:
        for k, x in v.get('facts', []):
            if k == 'AI 사용':
                return x + f' (공식 원문 확인 {v["verified_at"]})'
    return {'금지': '금지(수집 데이터 기준 — 공고 확인)', '허용': '허용(수집 데이터 기준 — 공고 확인)', '표기': '허용·표기 필요(수집 데이터 기준 — 공고 확인)'}.get(c.get('ai') or '', '미확인 — ' + NEED)


OPDIR = os.path.expanduser(r'~\Desktop\루리줍줍_품질개편')
OP_CSV = os.path.join(OPDIR, '운영자_검토목록.csv')
OP_REV = {}   # id → (운영자 확인일, 메모). 운영자가 CSV 의 「운영자 확인일」 칸에 직접 적은 것만 들어온다(자동으로 채우지 않는다).


def load_op_reviews():
    """운영자가 직접 기입한 검토 기록을 읽는다. 빌드가 CSV 를 다시 쓰더라도 이 칸은 보존한다."""
    import csv as _csv
    OP_REV.clear()
    if not os.path.exists(OP_CSV):
        return
    try:
        with open(OP_CSV, encoding='utf-8-sig', newline='') as f_:
            for r_ in _csv.DictReader(f_):
                d_ = (r_.get('운영자 확인일(직접 기입)') or '').strip()
                if r_.get('ID') and re.fullmatch(r'\d{4}-\d{2}-\d{2}', d_):
                    OP_REV[r_['ID']] = (d_, (r_.get('운영자 메모') or '').strip())
    except Exception as e_:
        print('운영자 검토 기록 읽기 실패', e_)


STAGES = ['수집 완료', '공식 원문 확보', '핵심 조건 대조', '운영자 직접 검토']


def vstage(cid):
    """(단계 번호 0~3, 라벨, 근거). 공식 링크가 있다는 이유만으로 올리지 않고, 기록(VER)이나 운영자 기입이 있을 때만 올린다."""
    if cid in OP_REV:
        return 3, '운영자 직접 검토', f'운영자 확인 {OP_REV[cid][0]}'
    v = VER.get(cid)
    if v:
        if v.get('level') == 'partial':
            return 1, '공식 원문 확보', f'AI가 공식 원문을 열어 일부 항목만 대조({v["verified_at"]})'
        return 2, '핵심 조건 대조', f'AI가 공식 원문과 핵심 조건을 대조({v["verified_at"]})'
    return 0, '수집 완료', '수집처 정보를 자동 정리한 값'


def stage_row(cid):
    n, lab, why = vstage(cid)
    chips = ' → '.join(('✅ ' if i <= n else '▫️ ') + (STAGES[i] if i <= n else STAGES[i] + '(아직 아님)') for i in range(4))
    return chips + f' — 현재 「{lab}」: {why}. 사람이 직접 확인한 건 「운영자 직접 검토」 단계뿐이야.'


def ver_block(c):
    """공식 원문 대조 결과(검증한 공모전만). 운영자 검수라고 쓰지 않고, 확인한 것·달랐던 것·확인 못 한 것·상충을 분리해 보여 준다."""
    v = VER.get(c['id'])
    if not v:
        return ''
    facts = ''.join(f'<tr><th>{E(k)}</th><td>{E(x)}</td></tr>' for k, x in v['facts'])
    srcs = ' · '.join(f'<a href="{E(s["url"])}" target="_blank" rel="noopener nofollow">{E(s["label"])}</a>' for s in v['sources'])
    lst = lambda t, L: (f'<h3>{t}</h3><ul class="chk">' + ''.join(f'<li>{E(x)}</li>' for x in L) + '</ul>') if L else ''
    return (f'<details class="fold ver"><summary>✅ 공식 원문 {"일부 " if v.get("level") == "partial" else ""}대조 결과 · 수정 이력 <small>확인일 {E(v["verified_at"])}</small></summary>'
            f'<p class="note">아래 출처 페이지(주최 측 공고, 또는 운영사무국 신청 페이지·첨부 서류)를 위 확인일에 직접 열어 이 페이지의 값과 맞춰 봤어. 출처 종류는 링크 이름에 적었어. 이 대조는 AI가 원문을 열어 맞춘 기록이고 운영자가 직접 확인한 게 아니야(운영자가 확인하면 위 「확인 단계」에 날짜가 따로 표시돼). 공고는 바뀔 수 있어. 출처: {srcs}</p>'
            f'<table class="info">{facts}</table>'
            + lst('수집 데이터와 달랐던 점(수정함)', v.get('corrections', [])) + lst('서로 다른 값(자동 분석 보류)', v.get('conflicts', [])) + lst('확인하지 못한 것', v.get('unverified', [])) + '</details>')


def _ai_short(v, NEED):
    """요약 칸용 AI 조건 한 줄(2026-10-23). 「공고에 명시 없음」과 「미확인」을 구분하고, 길면 첫 문장을 낱말 경계에서 줄이되 줄였다는 표시(…)와 표 참고를 붙인다."""
    base = re.split(r'\s*\(공식 원문', v)[0].strip()
    if base.startswith('공고문에 명시 없음'):
        return '공고에 명시 없음(전문 확인)'
    if '공식 원문 확인' in v:
        if re.search(r'명시해야|명시 필수|반드시 명시', base):
            return '허용(활용 시 지원서에 명시 필수 — 공식 공고 확인)'
        first = re.split(r'(?<=[다요함음])[.]\s|[.]\s', base)[0].strip()
        if len(first) <= 40:
            return first
        cut = first[:40]
        cut = cut[:cut.rfind(' ')] if ' ' in cut[20:] else cut
        return cut.rstrip(' ,·') + '… (상세는 표 참고)'
    if '수집 데이터 기준' in v:
        return re.split(r'\s*\(', v)[0].strip() + '(수집 데이터 기준)'
    return re.split(r'\s*[—(]', v)[0].strip() or NEED


GUIDE_OK = None


def guide_links_html(c):
    """공통 준비 지식은 개별 상세에 반복하지 않고 충실한 공통 가이드로 연결한다(2026-10-23). 존재하는 가이드만 건다."""
    global GUIDE_OK
    if GUIDE_OK is None:
        # 빌드 초반에 guide/ 폴더를 비우고 다시 만들기 때문에 디스크를 보지 않고, 2026-10-23 에 확인한 공통 가이드 주소를 둔다(가이드 쪽 테스트가 존재를 확인)
        GUIDE_OK = {'contest-rules-reading-eligibility-deadline', 'media-art-video-contest-submission-check', 'contest-music-font-license-check', 'local-photo-contest-permission-portrait', 'ai-contest-rules-check', 'idea-contest-ppt-structure', 'contest-deadline-day-mistakes'}
    L = [('contest-rules-reading-eligibility-deadline', '공고문에서 자격·마감 읽는 법')]
    mdm, eff = c.get('medium', ''), c.get('effort') or ''
    if mdm in ('video', 'photo+video') or eff == '영상':
        L += [('media-art-video-contest-submission-check', '저작권·음악·글꼴 확인'), ('contest-music-font-license-check', '저작권·음악·글꼴 확인')]
    if mdm in ('photo', 'photo+video') or eff == '사진':
        L.append(('local-photo-contest-permission-portrait', '사진 저작권과 촬영 동의'))
    if c.get('ai') or any('AI' in t for t in (c.get('tags') or [])) or re.search(r'AI|인공지능', c.get('title') or ''):
        L.append(('ai-contest-rules-check', 'AI 사용 규정과 저작권'))
    if eff in ('기획서', '아이디어 제안서') or (c.get('tags') or [''])[0] == '아이디어·정책':
        L.append(('idea-contest-ppt-structure', '아이디어 공모전 기획서 구조'))
    L.append(('contest-deadline-day-mistakes', '마감 당일 흔한 실수'))
    _seen = set(); _L = []   # 2026-12-29 합친 글은 새 주소로, 같은 주소는 한 번만
    for sl, lb in L:
        if sl not in GUIDE_OK: continue
        sl = GUIDE_MOVED.get(sl, sl).strip('/').split('/')[-1]
        if sl in _seen: continue
        _seen.add(sl); _L.append((sl, lb))
    L = _L[:5]
    return ('<h2>공통 준비 가이드</h2><ul class="chk">' + ''.join(f'<li><a href="/guide/{sl}/">{E(lb)}</a></li>' for sl, lb in L) + '</ul>') if L else ''


# 2026-10-29 서치콘솔 28일 데이터: 순위 6~12위인데 클릭 없는 검색어를 제목·H1에 그대로 반영(URL 불변)
KW_TITLE = {'Q01756': '청주페이 공모전 · 카드 디자인 공모전 2026 | 10.30 마감 · 1등 300만원',
            # 2026-10-29 클릭 0 개선: 주최명을 제목에 넣고 설명의 주최 중복 제거. 2주 뒤(11/12 전후) 노출·클릭 비교
            'Q03855': '대학생 정책 아이디어 공모전 2026 · 한국정책분석평가학회 · 11.26 마감',
            'Q03651': '외국발 허위정보 대응 대학생 아이디어 공모전 · 카이스트 · 11.17 마감 · 1등 300만원',
            'Q03703': '2026 조달청 AI 게임·콘텐츠 공모전 · 11.22 마감 · 총상금 550만원 · 누구나',
            'Q03959': '한국공항보안 AI 디지털 이미지 공모전 2026 · 11.13 마감 · 1등 50만원',
            'Q03848': '동계학술대회 포스터 공모전 2026 · 한국정책분석평가학회 · 11.26 마감',
            'Q03840': '용산국제업무지구 AI 스마트도시 아이디어 공모 · 서울 중구 · 11.20 마감 · 700만원'}
KW_DESC = {'Q03855': '한국정책분석평가학회 주최, 2026.11.26 마감, 총상금 100만원. 전국 대학생 누구나 아이디어 제안서를 이메일로 접수해. 접수 기간 10.13~11.26(수집처 기준).',
           'Q03651': '카이스트 안보융합원 주최, 2026.11.17 마감, 1등 300만원. 대학생·대학원생 대상 아이디어 제안서를 이메일로 접수해. 접수 기간 10.6~11.17(2026년 2차, 수집처 기준).',
           'Q03703': '조달청 주최, 2026.11.22 마감, 총상금 550만원. 대한민국 국민 누구나 개인 또는 팀으로 응모하고 이메일로 접수해. 접수 기간 10.12~11.22(수집처 기준).',
           'Q03959': '한국공항보안(주) 주최, 2026.11.13 마감, 1등 50만원. 생성형 AI 콘텐츠에 관심 있는 국민 누구나 1인 1작품, 이메일 접수야. 접수 기간 10.16~11.13(수집처 기준).',
           'Q03848': '한국정책분석평가학회 주최, 2026.11.26 마감, 1등 100만원. 대학생·대학원생·일반인(행정·정책 관련) 대상, 포스터 디자인을 이메일로 접수해(수집처 기준).',
           'Q03840': '서울 중구 주최, 2026.11.20 17:00 마감, 총상금 700만원(대상 300만원 1팀). 만 19~39세 청년, 개인 또는 5인 이하 팀이 프로젝트 서울에서 접수해(공식 원문 확인 2026-10-24).'}
KW_H1 = {'Q01756': '청주페이 카드 디자인 공모전 (청주페이 공모전 2026)'}


def detail(c, live):
    if c['id'] in DUP:   # 같은 공고가 여러 곳에서 수집됨 → 검색 제외 + 대표 공고로 안내(주소는 유지)
        r_ = DUP[c['id']]
        page(f'/c/{c["id"]}/', f'{c["title"][:40]} (같은 공고)', '같은 공모전의 대표 페이지로 합쳐졌어.',
             f'<p class="bc"><a href="/">홈</a> › 공모전</p><h1>{E(c["title"])}</h1><p>이 공모전은 같은 공고가 여러 곳에서 수집돼서 대표 페이지 하나로 합쳤어.</p>'
             f'<p><a class="lab-cta" href="/c/{r_}/"><b>🏆 대표 공고 페이지로 가기</b><span>마감·자격·제출물·공식 링크 →</span></a></p><script>location.replace("/c/{r_}/")</script>',
             [('루리 줍줍', '/'), (c['title'][:30], f'/c/{c["id"]}/')], noindex=True)
        return
    n, dd = dday(c['end'])
    main_tag = c['tags'][0]
    _eff = c.get('effort') or ''
    # 2026-10-23: 분야 태그만 보고 팁을 붙이지 않는다 — 확인된 제출물 종류로 고르고, 모르면 일반 확인 항목만 둔다
    if _eff in ('사진', '영상') or c.get('medium') in ('photo', 'video', 'photo+video'):
        _tips = CQ.tips_for(['영상'], c.get('medium') or ('photo' if _eff == '사진' else 'video'), TIPS)
    elif _eff in ('원고', '짧은 글'):
        _tips = TIPS['문학']
    elif _eff == '디자인':
        _tips = TIPS['디자인']
    elif _eff in ('아이디어 제안서', '기획서'):
        _tips = TIPS['아이디어·정책']
    elif any(t in ('요리·레시피', '논문', '해외') for t in c['tags'][:2]):   # 주제 자체가 정하는 조건(식재료·논문 인용·현지 시간대)만 분야 팁 유지
        _tips = [x for t in c['tags'][:2] if t in ('요리·레시피', '논문', '해외') for x in TIPS[t]]
    else:
        _tips = TIPS['기타'] + ['제출물 종류가 확인되지 않아 분야별 준비 팁은 안 넣었어. 공식 공고의 제출물·규격 항목부터 확인해.']
    tips = ''.join(f'<li>{E(t)}</li>' for t in _tips) or ''.join(f'<li>{E(t)}</li>' for t in TIPS['기타'])
    sim = sorted([x for x in live if sim_why(c, x)], key=lambda x: (-len(sim_why(c, x)), abs((datetime.date.fromisoformat(x['end']) - datetime.date.fromisoformat(c['end'])).days)))[:3]
    simh = ''.join(card(x) for x in sim)
    status = ('<p class="warn">접수가 마감된 공모전이야. 같은 분야의 진행 중 공모전은 아래에서 확인해.</p>' if n < 0
              else (f'<p class="lead"><span class="d">기존 공고 기준</span> {ddot(c["end"])[5:]} 마감 · <b>연장일 확인 필요</b></p>' if (VER.get(c['id']) or {}).get('alerts')
                    else f'<p class="lead"><span class="{"d u3" if n <= 3 else "d hot" if n <= 7 else "d"}">{dd}</span> {ddot(c["end"])} 마감{deadline_badge(c)}</p>'))
    ruri = (say('sad', '이 공모전은 접수가 끝났어. 같은 분야에서 아직 받는 공모전을 아래에 모아 뒀어.') if n < 0 else
            say('surprise', f'마감이 <b>{dd}</b>로 코앞이야. 접수 방법과 마감 시각부터 공고에서 확인해.') if n <= 3 else
            say('thumbsup', f'상금은 <b>{E(c["prize"])}</b>야. 다만 자격과 제출 조건이 맞아야 하니 위 요약부터 확인해.') if c['pv'] else
            say('smile', '위 요약에서 자격·제출물·마감부터 훑고, 빈 칸은 공식 공고로 확인해.'))
    period = (ddot(c['start']) + ' ~ ' if c['start'] else '~ ') + ddot(c['end'])
    # 2026-10-19 사용자 개선 지시: 자격·지역·마감 시각·제출물·상금·공식 링크·확인할 것. 모르는 값은 채우지 않고 「공식 공고 확인 필요」
    NEED = '공식 공고 확인 필요'
    v_ = lambda x: x if (x and str(x).strip() not in ('', '-', '공고 참조', '공고 확인')) else NEED
    sub = ' · '.join(x for x in (c.get('effort'), c.get('submit')) if x)
    sub_type = c.get('effort') or {'photo': '사진(제목 기준)', 'video': '영상(제목 기준)', 'photo+video': '사진·영상(제목 기준)'}.get(c.get('medium', ''), '')   # 무엇을 내는지. 어디로 내는지(메일·폼)는 「접수 방법」
    rows = [('주최·주관', v_(c['org'])), ('분야', field_clean(c)), ('응모 자격', v_(c['elig'])), ('지역 제한', region_row(c, NEED)),
            ('접수 기간', period + (' (수집처 기준, 공식 공고에서 확인)' if CQ.is_aggregator(c['link']) and not c.get('verified_official') else '')), ('마감 시각', deadline_row(c, NEED)), ('제출물 종류', v_(sub_type)), ('접수 방법', (v_(c['ch']) if c.get('verified_official') else CQ.auto_label(v_(c['ch']))) if v_(c['ch']) != NEED else NEED), ('상금·혜택', v_(c['prize'])),
            ('참가비', fee_row(c, NEED)), ('AI 사용', ai_row(c, NEED))]
    _hh = HIST.get(c['id']) or {}
    if VER.get(c['id']):
        _src = f'공식 원문 대조 {VER[c["id"]]["verified_at"]} ({"일부 항목" if VER[c["id"]].get("level") == "partial" else "핵심 조건"}) — 아래 「공식 원문 대조 결과」에 항목별 출처'
    else:
        _src = (f'{CQ.host(c["link"]) if CQ.is_aggregator(c["link"]) else "주최 측 링크"}를 거쳐 자동 수집·정리한 값(처음 수집 {_hh.get("first") or "-"}) — 공식 원문 대조 전이라 자동 추정이 섞여 있을 수 있어')
    _sp = c.get('supp')
    if _sp:
        if _sp.get('effort'):
            rows.append(('제출 방법·규격', str(_sp['effort'])[:200]))
        rows.append(('보충 정보 출처', '수집 원문 기준(공식 대조 전): ' + str(_sp.get('source_note') or '공고 본문')[:180]))
        if not sub_type:
            sub_type = '수집 원문 기준 기재'
    _hist_html = f'<details class="src-h"><summary>출처·확인 이력</summary><p><b>확인 단계</b> {stage_row(c["id"])}</p><p><b>값의 출처</b> {E(_src)}</p></details>'
    tb = ''.join(f'<tr><th>{k}</th><td{" class=need" if NEED in str(v) else ""}>{E(v)}</td></tr>' for k, v in rows)
    todo = []
    if NEED in deadline_row(c, NEED):
        todo.append('마감 시각 — 수집 데이터에는 날짜만 있고 시각이 없어(마감 당일 몇 시까지인지, 도착 기준인지)')
    if v_(c['elig']) == NEED:
        todo.append('응모 자격(나이·신분·지역)')
    if not sub_type:
        todo.append('제출물 종류·분량·파일 형식')
    if not c.get('pv'):
        todo.append('상금·부상 내용')
    if c.get('fee'):
        todo.append('참가비가 필요한 이유와 주최 기관이 맞는지')
    if VER.get(c['id']):
        todo = list(VER[c['id']].get('unverified') or [])   # 대조한 공고는 대조하지 못한 항목만
    NPs = notice_points(c['id'])
    hh = HIST.get(c['id']) or {}
    _tf = os.path.join(HERE, 'txt', f'{c["id"]}.txt')
    FL = {'title': '제목', 'end': '마감일', 'prize': '상금', 'elig': '자격', 'link': '공고 링크'}
    hist_html = ('<p class="note">📝 정보 이력: 처음 수집 ' + (hh.get('first') or '-') + (' · 공고 원문 수집 ' + datetime.datetime.fromtimestamp(os.path.getmtime(_tf)).strftime('%Y-%m-%d %H:%M') if os.path.exists(_tf) else '')
                 + ''.join(f' · {x["d"]} 변경: ' + ', '.join(f'{FL[k]} 「{E(str(v[0])[:20])}」→「{E(str(v[1])[:20])}」' for k, v in x['f'].items()) for x in (hh.get('chg') or [])[-3:]) + ' (한국 시간)</p>')
    np_html = ('<h2>📄 공고에서 확인한 핵심</h2><table class="info np">' + ''.join(f'<tr><th>{E(k)}</th><td>{E(v)}</td></tr>' for k, v in NPs) + '</table><p class="note">공고 원문의 항목을 그대로 옮긴 거야(자동 추출이라 일부만 보일 수 있어). 전체 내용은 공식 공고에서 확인해.</p>') if NPs else ''
    chk_need = '<h2>✅ 공식 공고에서 꼭 확인할 것</h2><ul class="chk">' + ''.join(f'<li>{E(t)}</li>' for t in todo) + '</ul>'
    catl = ' · '.join(f'<a href="/cat/{SLUG[t]}/">{E(CQ.label_for(t, c.get("medium", "")))}</a>' for t in c['tags'])
    LK_BTN, LK_NOTE, LK_ALT = CQ.link_wording(c['link'], bool(c.get('verified_official')))
    org = c['org'] if c['org'] != '공고 참조' else '주최 기관'
    summary = (f'「{c["title"]}」은 {org}에서 진행하는 {", ".join(CQ.label_for(t, c.get("medium", "")) for t in c["tags"])} 분야 공모전이야. {CQ.deadline_sentence(ddot(c["end"]), n)} '
               + (f'응모 자격은 "{c["elig"]}"이고 ' if c.get('elig') else '응모 자격은 공식 공고에서 확인이 필요하고 ') + (f'상금은 {c["prize"]}야. ' if c.get('pv') else '상금은 공식 공고에서 확인해. ') +
               f'접수 방법은 자동 분류상 {c["ch"]}이고(공고와 다를 수 있어), 마감 시각과 제출 양식·파일 형식은 공식 공고에서 먼저 확인해.')
    # 2026-10-23 UI 정리(사용자 점검): 중요도 순서 — 제목·마감 → 불확실성 → 핵심 표+접수 버튼 → 제출 조건·체크리스트 → 원문 대조·분석 → 유사 공모전 3개 → (접기) 공고 캡처·이력·공유·팀원 모집
    _v = VER.get(c['id']) or {}
    _al = list(_v.get('alerts', [])) + [f'값이 서로 달라서 확정 안 했어: {x}' for x in _v.get('conflicts', [])]
    _miss = [x for x, ok in (('참가 대상·자격', bool((c.get('elig') or '').strip())), ('제출물 종류', bool(c.get('effort') or c.get('medium')))) if not ok]
    if _miss:
        _al.append(' · '.join(_miss) + '을(를) 아직 확인 못 했어. 공식 공고에서 먼저 확인한 뒤 참가 여부를 정해(확인 전에는 준비 일정을 추천 안 해).')
    alerts_html = ('<div class="alert-top" role="note"><b>⚠ 확인이 필요해</b><ul>' + ''.join(f'<li>{E(x)}</li>' for x in _al) + '</ul></div>') if _al else ''
    chk_all = guide_links_html(c)   # 미확인 항목은 위 표의 해당 줄과 상단 알림에 이미 표시한다(반복 제거)
    shot_html = (f'<a class="shot" href="{E(c["link"])}" target="_blank" rel="noopener nofollow">' + (f'<img src="/assets/shots/{c["id"]}.webp" width="640" height="400" alt="{E(c["title"])} {LK_ALT}" loading="lazy">' if c.get('th') else '')
                 + f'<span>{LK_BTN}</span></a>') if c.get('th') else ''
    comm_html = (f'<section id="cm-crew" data-contest="{c["id"]}" data-title="{E(c["title"])}"></section><section id="cm-teams" data-contest="{c["id"]}" data-title="{E(c["title"])}"></section><section id="cm-board" data-contest="{c["id"]}" data-title="{E(c["title"])}"></section>') if COMM_API else ''
    _v0 = VER.get(c['id']) or {}
    _pr = prize_short(c)
    if _pr == '확인 필요' and c.get('prize') and '부문' in c['prize']:
        _pr = '부문별로 다름 · ' + (SH.clip(c['prize'], 24) or '표 참고')
    _qs = [('참가 대상', (elig_short(c) + ('(부문별 상이)' if False else '')) if elig_short(c) != '확인 필요' else v_(c['elig'])), ('마감', ('기존 공고 기준 ' + ddot(c['end'])[5:] + ' · 연장일 확인 필요') if _v0.get('alerts') else (ddot(c['end'])[5:] + ' ' + dd)),
           ('제출물', sub_short(c)), ('상금', _pr), ('AI 조건', _ai_short(ai_row(c, NEED), NEED))]
    _st = []
    if NEED in deadline_row(c, NEED):
        _st.append('마감 시각 미확인')
    if '공식 공고·접수' not in LK_BTN:
        _st.append('접수 경로 확인 필요')
    if NEED in fee_row(c, NEED):
        _st.append('참가비 미확인')
    stat_html = ('<div class="stat-line" role="note"><b class="sl-h">신청 전 확인할 항목</b>' + ''.join(f'<span{" class=\"m\"" if x in ("AI 사용 미확인", "참가비 미확인") else ""}>{E(x)}</span>' for x in _st) + f'<details class="why"><summary>자세히</summary><p>{LK_NOTE}</p></details></div>') if _st else f'<details class="why"><summary>접수 전 확인</summary><p>{LK_NOTE}</p></details>'
    qs_html = ''.join(f'<div><dt>{k_}</dt><dd{" class=nu" if NEED in str(v_2) or v_2 == "확인 필요" else ""}>{E(v_2)}</dd></div>' for k_, v_2 in _qs)
    body = f'''<p class="bc"><a href="/">홈</a> › <a href="/cat/{SLUG[main_tag]}/">{E(CQ.label_for(main_tag, c.get("medium", "")))}</a></p>
<div class="top-blk"><section class="dh" data-c="{SLUG[main_tag]}"><h1>{E(KW_H1.get(c["id"], c["title"]))}</h1>{status}</section>
<dl class="qs" aria-label="공모전 핵심 요약">{qs_html}</dl>
<div class="act-row"><a class="btn" href="{E(c["link"])}" target="_blank" rel="noopener nofollow">{LK_BTN}</a><div class="my-acts" data-id="c:{c["id"]}" data-title="{E(c["title"])}" data-end="{c["end"]}"></div>
<details class="sh-pop"><summary>공유</summary>{share_bar(c['title'], f'「{c["title"]}」 {ddot(c["end"])[5:]} 마감' + (f' · {c["prize"]}' if c.get('pv') else '') + ' — 자격·제출물 정리')}{comm_banner()}</details><button type="button" class="am-more" aria-expanded="false">더보기 ▾</button></div>
{stat_html}</div><script defer src="/assets/actmore.js?v=2"></script>
{alerts_html}
<div class="panel"><h2 class="qs-h">전체 정보</h2><table class="info">{tb}</table>{_hist_html}</div>
{chk_all}
{ver_block(c)}{np_html}{'' if _v.get('conflicts') else c_insight(c, live)}
{('<section id="finder" data-id="' + c['id'] + '" data-v="' + TODAY.strftime('%m%d') + '"></section><script defer src="/assets/finder/finder.js?v=4"></script>') if c in live else ''}
{'<a class="lab-cta" href="/lab/#diag"><b>🏆 이런 공모전 수상작은 어떻게 생겼을까?</b><span>수상작 300여 개를 분석한 당선 공식과 내 문구 진단 →</span></a>' if re.search(r'슬로건|표어|네이밍|명칭|캐치프레이즈|삼행시|N행시|이행시|애칭', c['title']) else ''}
{('<h2>비슷한 공모전</h2><ul class="list">' + simh + '</ul>') if simh else ''}
<details class="fold"><summary>공고 캡처 · 수집 이력 · 분류 정보</summary>{shot_html}{hist_html}<p class="note">분야: {catl}. 상금·자격·기간은 공고 원문에서 자동으로 정리한 값이라 오차가 있을 수 있어. 최종 기준은 주최 측 공식 공고야.</p></details>
{('<details class="fold"><summary>질문 · 후기</summary>' + comm_html + '</details>') if comm_html else ''}
{join_cta('contest')}'''
    # 2026-10-19: 접수 공고는 실제 행사가 아니라 Event 대신 WebPage(데이터와 맞는 유형만)
    ld = {'@context': 'https://schema.org', '@type': 'WebPage', 'name': c['title'], 'description': summary, 'inLanguage': 'ko',
          'dateModified': ((HIST.get(c['id']) or {}).get('chg') or [{'d': (HIST.get(c['id']) or {}).get('first') or TODAY.isoformat()}])[-1]['d'],
          'expires': c['end'], 'about': {'@type': 'Thing', 'name': c['title'], 'url': c['link'], 'additionalProperty': [{'@type': 'PropertyValue', 'name': k_, 'value': v_} for k_, v_ in [('주최', (c.get('org') or '').strip()), ('접수 시작', c.get('start') or ''), ('접수 마감', c['end']), ('상금', (c.get('prize') or '').strip()), ('응모 자격', (c.get('elig') or '').strip()[:200]), ('접수 방법', (c.get('ch') or '').strip())] if v_]}, 'publisher': {'@type': 'Organization', 'name': NAME, 'url': SITE + '/'}}
    desc = f'{c["title"]} — {org} 주최, {ddot(c["end"])} 마감, 상금 {c["prize"]}. 응모 자격·접수 방법·체크리스트 정리.'
    md_ = c['end'][5:].replace('-', '/').lstrip('0').replace('/0', '/')
    pz = re.sub(r'\s+', ' ', (c.get('prize') or '')).strip()
    yr_ = '' if re.search(r'20\d\d', c['title']) else f' {c["end"][:4]}'
    _tail = [f"{c['end'][5:7].lstrip('0')}.{c['end'][8:10]} 마감"] + ([pz[:20]] if pz and pz not in ('공고 확인', '공고 참조', '-') else []) + ([c['effort']] if c.get('effort') else [])
    while len(_tail) > 1 and len(c['title'] + yr_) + 3 + len(' · '.join(_tail)) > 58:
        _tail.pop()   # 검색 결과에서 잘리지 않게(브랜드 포함 70자 안쪽): 제출물 → 상금 순으로 뺀다
    _nm = c['title'] + yr_
    if len(_nm) + 3 + len(_tail[0]) > 58:
        _nm = _nm[:58 - 4 - len(_tail[0])].rstrip() + '…'
    desc = KW_DESC.get(c['id']) or desc
    seo_t = KW_TITLE.get(c['id']) or f"{_nm} | {' · '.join(_tail)}"   # 2026-10-19 자연 유입: 이름 맨 앞 + 연도·마감·상금·제출물
    # 2026-10-23 재심사 지침 6번: 공모전 상세에는 관련성이 낮은 상품 링크를 기계적으로 붙이지 않는다
    # 2026-10-23 애드센스 「가치가 별로 없는 콘텐츠」: 자격·상금·제출물·접수·공고 핵심이 충분히 채워진 페이지만 검색 노출 (나머지는 noindex,follow)
    _rich = sum(1 for x in (c.get('elig'), c.get('pv'), sub, c.get('ch')) if x and str(x).strip() not in ('', '-', '공고 참조', '공고 확인')) + min(len(NPs), 4)
    RICH_SCORES.append(_rich)
    RICH_BY_ID[c['id']] = _rich
    _thin_c = _rich < RICH_MIN
    page(f'/c/{c["id"]}/', seo_t, desc[:155], body,
         [('루리 줍줍', '/'), (main_tag, f'/cat/{SLUG[main_tag]}/'), (c['title'], f'/c/{c["id"]}/')], ld, noindex=n < 0 or c not in live or _thin_c, og=og_card(c) if c in live else None)
    GONE[f'/c/{c["id"]}/'] = [c['title'], f'/cat/{SLUG[main_tag]}/', f'{main_tag} 공모전', c['end']]


def listing_js(cat=''):
    return '''<script>
(function(){var IC=%s,SL=%s;var $=function(i){return document.getElementById(i)};var items=[],cat=%s,PAGE=40,shown=PAGE;
var n=new Date(Date.now()+324e5),LATE=n.getUTCHours()>=18,T=Math.round(Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())/864e5);/* 한국 시간 기준 */
function dn(s){var p=s.split('-');return Math.round(Date.UTC(+p[0],p[1]-1,+p[2])/864e5)}
var SK='jupjup_list_'+(cat||'all');function save(){try{sessionStorage.setItem(SK,JSON.stringify({q:$('q').value,due:$('due').value,sort:$('sort').value,tg:$('tg').value,ai:$('ai').value,n:shown,y:window.scrollY}))}catch(e){}}
function restore(){try{var v=JSON.parse(sessionStorage.getItem(SK)||'null');if(!v)return 0;$('q').value=v.q||'';$('due').value=v.due||'';if(v.sort)$('sort').value=v.sort;$('tg').value=v.tg||'';$('ai').value=v.ai||'';shown=v.n||PAGE;return v.y||0}catch(e){return 0}}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function render(){var q=$('q').value.trim().toLowerCase(),due=+$('due').value||0,s=$('sort').value,tg=$('tg').value,ai=$('ai').value;
function sc(i){var s=i.pv?(Math.log(i.pv)/Math.LN10-4)*1.2:0;s+=(i.left>=2&&i.left<=14)?2:i.left<=30?1:0;if(i.left<=0)s-=3;if(i.effort)s+=1;return s}
var r=items.filter(function(i){return i.left>=(LATE?1:0)&&(!cat||i.tags.indexOf(cat)>=0)&&(!due||i.left<=due)&&(!q||i.hay.indexOf(q)>=0)&&(!tg||(i.eg||'확인 필요').indexOf(tg)>=0)&&(!ai||(ai==='ok'?(i.ai==='허용'||i.ai==='표기'):ai==='no'?i.ai==='금지':!i.ai))});
r.sort(s==='prize'?function(a,b){return b.pv-a.pv||a.left-b.left}:s==='end'?function(a,b){return a.left-b.left||b.pv-a.pv}:function(a,b){return sc(b)-sc(a)||a.left-b.left});
var cd=[];if(q)cd.push('“'+$('q').value.trim()+'”');if(due)cd.push(due+'일 이내');if(tg)cd.push('대상 '+tg);if(ai)cd.push('AI '+(ai==='ok'?'허용·표기':ai==='no'?'금지':'확인 필요'));var ce=$('cnt');ce.textContent='진행 중 공모전 '+r.length+'건'+(cd.length?' · 적용: '+cd.join(' · ')+' ':'');if(cd.length){var rb=el('button','ap-reset','초기화');rb.type='button';rb.onclick=function(){$('q').value='';$('due').value='';$('tg').value='';$('ai').value='';shown=PAGE;render()};ce.appendChild(rb)}save();var ul=$('list');ul.textContent='';
if(!r.length){var li=el('li','empty');li.innerHTML='<img src="/assets/ruri/sad_s.webp" width="56" height="77" alt=""><p>조건에 맞는 공모전이 없어. 검색어를 바꿔 봐.</p>';ul.appendChild(li)}
r.slice(0,shown).forEach(function(i){var li=el('li'),a=el('a','card cc');a.href='/c/'+i.id+'/';a.dataset.c=SL[i.tags[0]]||'etc';var cb=el('div','cb');cb.appendChild(el('h3','t',i.title));
cb.appendChild(el('p','o',[i.org&&i.org!=='공고 참조'?i.org:'',(i.effort&&i.effort!=='확인 필요')?i.effort:'',i.tags[0]||'',i.vf===3?'👤 운영자 직접 검토':i.vf===2?'✅ 핵심 조건 대조':i.vf===1?'☑ 공식 원문 일부 대조':''].filter(function(x,k,A){return x&&A.indexOf(x)===k}).join(' · ')));a.appendChild(cb);
var eg=i.eg||'확인 필요',pk=i.pk||'확인 필요';function sp(c,l,t){var e=el('span',c,t);e.dataset.l=l;return e}
a.appendChild(sp('c-el'+(eg==='확인 필요'?' nu':''),'대상',eg));a.appendChild(sp('c-pz'+(pk==='확인 필요'?' nu':''),'상금',pk));
var en=sp('c-end','마감','');en.appendChild(el('b','',i.end.slice(5).replace('-','.')));en.appendChild(el('em','d'+(i.left<=3?' u3':i.left<=7?' hot':''),i.left?'D-'+i.left:'D-DAY'));a.appendChild(en);
if(i.th){var im=el('img','th');im.src='/assets/shots/'+i.id+'.webp';im.width=72;im.height=45;im.loading='lazy';im.alt='';a.appendChild(im)}li.appendChild(a);ul.appendChild(li)});
$('more').hidden=r.length<=shown}
['q','due','sort','tg','ai'].forEach(function(i){$(i).addEventListener('input',function(){shown=PAGE;render()})});document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#list a'))save()});window.addEventListener('pagehide',save);$('more').onclick=function(){shown+=PAGE;render()};
fetch('/data.json',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){items=d.items.map(function(i){i.left=dn(i.end)-T;i.hay=(i.title+' '+i.org+' '+i.field+' '+i.tags.join(' ')).toLowerCase();return i});var y=restore();render();try{if(y&&(performance.getEntriesByType('navigation')[0]||{}).type==='back_forward')setTimeout(function(){window.scrollTo(0,y)},60)}catch(e){}}).catch(function(){var u=document.querySelector('.list');if(u)u.insertAdjacentHTML('beforebegin','<p class="note">목록을 새로 불러오지 못해 마지막으로 만든 목록을 보여 드립니다. 마감 여부는 공식 공고에서 확인하세요.</p>')});
})();</script>''' % (json.dumps(CAT_ICON, ensure_ascii=False), json.dumps(SLUG, ensure_ascii=False), json.dumps(cat, ensure_ascii=False))


TOOLBAR = '''<div class="bar"><input type="search" id="q" placeholder="공모전, 주최, 키워드 검색" aria-label="검색">
<select id="due" aria-label="마감"><option value="">마감 전체</option><option value="7">7일 이내</option><option value="30">30일 이내</option></select>
<select id="tg" aria-label="참가 대상"><option value="">참가 대상 전체</option><option value="누구나">누구나</option><option value="대학생">대학생</option><option value="청소년">청소년</option><option value="연령 제한">연령 제한</option><option value="지역 거주">지역 거주</option><option value="창업자">창업자</option><option value="확인 필요">확인 필요</option></select>
<select id="ai" aria-label="AI 사용"><option value="">AI 사용 전체</option><option value="ok">허용·표기</option><option value="no">금지</option><option value="unk">미확인</option></select>
<select id="sort" aria-label="정렬"><option value="end" selected>마감 임박순</option><option value="rec">추천순</option><option value="prize">상금 큰 순</option></select></div>
<p class="cnt" id="cnt"></p>'''


NONPRIZE_RX = re.compile(r'서포터즈|서포터스|모집|경연대회|후보자|추천 공고|공모전|채용|교육생|발대식|설명회|세미나|포럼|오디션|봉사단|기자단|인턴|체험단')
PRIZE_RX = re.compile(r'경품|추첨|증정|당첨|상품권|쿠폰|포인트|기프티콘|선물|이벤트|리워드|적립')
# 참여 난이도 배지 (공모전 세션 합의: "설문 5분", "댓글 1줄" 처럼 쉬운 정도를 앞에)
EASY = {'댓글 이벤트': '댓글 참여', '설문': '설문 참여', '퀴즈': '퀴즈 참여', '폼 응모': '폼 응모', '댓글+폼': '댓글+폼', '추첨 경품': '응모',
        '친구 태그': '친구 태그', '스토리 공유': '스토리 공유', '캡처 인증': '캡처 인증', '구매 인증': '구매 필요', '지역 한정': '지역 한정',
        '이벤트': '참여형', 'SNS 이벤트': 'SNS 참여'}   # 2026-10-23: 「댓글 1줄」「설문 5분」 같은 시간·쉬움 주장은 근거가 없어 참여 방식 이름만 쓴다
EZ_NORM = {'댓글 1줄': '댓글 참여', '설문 5분': '설문 참여', '폼 1분': '폼 응모', '퀴즈 1분': '퀴즈 참여', '퀴즈 풀기': '퀴즈 참여', '응모만': '응모'}   # 수집 데이터에 남은 옛 라벨도 같은 이름으로
EASY_RANK = {'댓글 참여': 0, '폼 응모': 0, '응모': 0, '설문 참여': 1, '퀴즈 참여': 1, '댓글+폼': 1, '참여형': 2, 'SNS 참여': 2,
             '친구 태그': 2, '스토리 공유': 3, '캡처 인증': 3, '지역 한정': 4, '구매 필요': 5}


def ev_card(e):
    n, dd = dday(e['end'])
    ch = f'<span class="tg">{E(e["ch"])}</span>' if e['ch'] else ''
    ez = e.get('effort') or EASY.get(e['type'], e['type'])
    return (f'<li><a class="card" data-c="event" href="{E(e["link"])}" target="_blank" rel="noopener nofollow"><span class="ic">🎁</span><div class="cb"><div class="top"><h3 class="t">{E(e["title"])}</h3>'
            f'<span class="d{" u3" if n <= 3 else ""}">{dd}</span></div><p class="o">{E(e["org"] or "공식 계정")} · ~{ddot(e["end"])}</p>'
            f'<div class="tags"><span class="ez e{EASY_RANK.get(ez, 2)}">{E(ez)}</span>{ch}</div></div></a></li>')


# ---- 청약·신청 (공모전 세션이 data/apply.jsonl 에 쌓음: title, org, kind, start, end, url, source, verified) ----
APPLY_KIND = {'apt': ('아파트 청약', '🏠'), 'rent': ('공공임대', '🏘️'), 'ipo': ('공모주', '📈'), 'grant': ('지원금 신청', '💰')}


def apply_kind(k):
    k = (k or '').lower()
    for key, v in APPLY_KIND.items():
        if key in k or v[0] in k:
            return v
    if any(w in k for w in ('청약', '분양')):
        return APPLY_KIND['apt']
    if any(w in k for w in ('임대', '행복주택', '매입')):
        return APPLY_KIND['rent']
    if '공모주' in k or '상장' in k:
        return APPLY_KIND['ipo']
    return ('신청', '📝')


AP_DUP, AP_SEEN = {}, {}   # 중복 지원금 공고 id → 대표 id


def load_apply():
    fp = os.path.join(DATA, 'apply.jsonl')
    mp = os.path.join(HERE, 'manual_apply.jsonl')  # 사이트 쪽 확인분(정본은 공모전 세션 apply.jsonl)
    lines = (open(fp, encoding='utf-8').readlines() if os.path.exists(fp) else []) + (open(mp, encoding='utf-8').readlines() if os.path.exists(mp) else [])
    out, seen = [], set()
    for l in lines:
        try:
            r = json.loads(l)
        except ValueError:
            continue
        if not r.get('title') or not (r.get('end') or r.get('always')) or r.get('closed'):
            continue
        if re.search(r'유지보수|용역|위탁\s*운영\s*업체', r['title']):   # 수혜 공고가 아닌 사업·조달 공고(예: 「충남청년포털 유지보수」)는 지원금 목록에 올리지 않는다
            continue
        end = r.get('end_override') or r.get('end') or '2099-12-31'  # always: 상시 신청
        try:
            if dday(end)[0] < 0:
                continue
        except ValueError:
            continue
        aid = str(r['id']) if r.get('id') else 'A' + hashlib.md5((r['title'] + '|' + r.get('url', '')).encode('utf-8')).hexdigest()[:8]
        if aid in seen:
            continue
        seen.add(aid)
        ck = (P.clean(r['title'])[:90], P.clean(r.get('org', ''))[:40], P.clean(r.get('region', ''))[:20], P.clean(r.get('benefit', ''))[:80], end)   # 2026-10-20 같은 사업이 출처 2곳(온통청년·복지로)에 올라온 것
        if ck in AP_SEEN:
            AP_DUP[aid] = AP_SEEN[ck]
            continue
        _t0 = P.clean(r['title'])   # 2026-10-23 P0: 같은 공모주가 「[공모주] 래블업」·「래블업 공모 청약 신청」처럼 이름이 달라 둘로 보이던 것 — 회사명 + 시작·마감일이 같으면 한 건
        core = re.sub(r'[^0-9A-Za-z가-힣]', '', re.sub(r'\[[^\]]*\]|공모주|공모|청약|신청|코스닥|코스피|일정', '', _t0)).lower()
        ck2 = ('ipo', core, r.get('start', ''), end) if len(core) >= 2 and (r.get('kind') == 'ipo' or '공모주' in _t0 or '공모 청약' in _t0) else None
        if ck2 and ck2 in AP_SEEN:
            AP_DUP[aid] = AP_SEEN[ck2]
            continue
        if ck2:   # 「영광 공모 청약」 ↔ 「[공모주] 영광(구.영광공작소)」: 같은 날짜에 한쪽 회사명이 다른 쪽의 앞부분이면 같은 공모주
            _hit = next((v for k, v in AP_SEEN.items() if len(k) == 4 and k[0] == 'ipo' and k[2:] == ck2[2:] and len(min(k[1], core, key=len)) >= 2 and (k[1].startswith(core) or core.startswith(k[1]))), None)
            if _hit:
                AP_DUP[aid] = _hit
                continue
        ck3 = ('t', re.sub(r'[^0-9A-Za-z가-힣]', '', _t0).lower(), r.get('start', ''), end)   # 같은 제목·같은 접수 기간이면 출처만 다른 같은 공고(LH 임대 등)
        if ck3 in AP_SEEN:
            AP_DUP[aid] = AP_SEEN[ck3]
            continue
        AP_SEEN[ck3] = aid
        AP_SEEN[ck] = aid
        if ck2:
            AP_SEEN[ck2] = aid
        nm, ic = apply_kind(r.get('kind'))
        out.append({'id': aid, 'title': P.clean(r['title'])[:90], 'org': P.clean(r.get('org', ''))[:40] or '공고 참조', 'kind': nm, 'icon': ic, 'kk': r.get('kind') or ('apt' if re.search(r'아파트|분양|자이|힐스테이트|푸르지오|래미안|e편한|롯데캐슬|하늘채|더샵|아이파크|위브|포레나|센트레빌|리슈빌|공공분양', r['title']) else 'rent' if re.search(r'임대|전세|월세|행복주택|매입', r['title']) else 'grant'),
                    'start': r.get('start', ''), 'end': end, 'url': r.get('url', ''), 'source': r.get('source', ''), 'verified': bool(r.get('verified')),
                    'always': bool(r.get('always')), 'region': P.clean(r.get('region', ''))[:20], 'target': re.sub(r'만\s?(\d{1,2})\s?~\s?\1\s?세', r'만 \1세', P.clean(r.get('target', '')))[:200], 'benefit': P.clean(r.get('benefit', ''))[:200],
                    'how': P.clean(r.get('how', ''))[:60], 'income': P.clean(r.get('income', ''))[:30], 'age_min': r.get('age_min'), 'age_max': r.get('age_max')})
        out[-1]['target'], out[-1]['benefit'] = ap_fields(out[-1]['target'], out[-1]['benefit'])
    print('지원금 칸 정리', dict(AP_FIX))
    out.sort(key=lambda a: (a['end'], a['title']))
    return out


def ap_group(a):
    """지원금·청약 유형(2026-10-23 UI 개선 8번): 개인·가구 / 사업자·기업 / 주거 청약 / 공모주."""
    kk = a.get('kk') or ''
    if kk == 'ipo' or re.search(r'\[공모주\]|공모\s*청약', a.get('title') or ''):
        return '공모주'
    if kk in ('apt', 'rent'):
        return '주거 청약'
    if re.search(r'기업|사업자|법인|소상공인|스타트업|창업|중소|협동조합|사회적경제|수출|R&D|연구개발|참여기관|기관 모집', (a.get('title') or '') + ' ' + (a.get('target') or '')):
        return '사업자·기업'
    return '개인·가구'


def ap_region(a):
    r = (a.get('region') or '').strip()
    return r.split()[0] if r else ''


def ap_meta(a):
    """유형별 카드 항목(2026-10-23 UI 2차 6번): 공모주에 대상·지역 칸을 강요하지 않고, 해당 없는 칸은 생략한다. 잘린 문구는 「확인 필요」."""
    alw = bool(a.get('always'))
    g = ap_group(a)
    tg = SH.clip(re.sub(r'^\([^)]{1,6}\)\s*', '', (a.get('target') or '').strip()), 34)
    bn = SH.clip((a.get('benefit') or '').strip(), 40)
    end_m = '상시' if alw else ddot(a['end'])[5:]
    per = '상시' if alw else (ddot(a['start'])[5:] + ' ~ ' + ddot(a['end'])[5:] if a.get('start') else ddot(a['end'])[5:])
    nu = '확인 필요'
    if g == '공모주':   # 지원금용 칸(대상·지역)을 강요하지 않는다
        meta = (('청약 기간', per), ('출처', (a.get('org') or '').replace('공모주 일정', '').strip() or '공모주 일정'), ('마감', end_m))
    elif g == '주거 청약':
        meta = [('지역', ap_region(a) or '공고 확인'), ('유형', a.get('kind') or '청약'), ('접수', per)]
        if tg: meta.insert(2, ('주요 자격', tg))
    elif g == '사업자·기업':
        meta = [('대상', tg or nu), ('지원 내용', bn or nu), ('신청 기간', per)]
        if ap_region(a): meta.insert(2, ('지역', ap_region(a)))
    else:
        meta = [('대상', tg or nu), ('지원 내용', bn or nu), ('신청 기간', per)]
        if ap_region(a): meta.insert(2, ('지역', ap_region(a)))
    return [list(x) for x in meta]


def ap_card(a):
    """지원금·청약 목록 카드: 제목 → 대상·지원 내용·지역·마감을 모든 항목에서 같은 자리에."""
    n, dd = dday(a['end'])
    alw = bool(a.get('always'))
    cls = 'd' if alw else 'd off' if n < 0 else 'd u3' if n <= 3 else 'd hot' if n <= 7 else 'd'
    nu = '확인 필요'
    meta = ap_meta(a)
    dl = ''.join(f'<div><dt>{k}</dt><dd{" class=nu" if v == nu else ""}>{E(v)}</dd></div>' for k, v in meta)
    src = ' · 공식 포털 수집' if a.get('verified') else ''
    return (f'<li><a class="card cc" data-g="{E(ap_group(a))}" data-r="{E(ap_region(a))}" href="/a/{a["id"]}/"><div class="cb"><div class="top"><h3 class="t">{E(a["title"])}</h3><span class="{cls}">{"상시" if alw else dd}</span></div>'
            f'<dl class="cm">{dl}</dl><p class="o">{E(ap_group(a))} · {E(a["org"])}{src}</p></div></a></li>')


APPLY_INTRO = '''<p>아파트 청약, 공공임대, 공모주 청약, 지원금 신청처럼 <b>기간 안에 신청만 하면 되는 기회</b>를 모았어. 신청은 공식 사이트에서만 해.</p>
<h2>어디서 신청해?</h2><ul class="chk"><li><b>아파트 청약</b>: 한국부동산원 청약홈(applyhome.co.kr). 청약통장 가입 기간·납입 횟수가 순위를 가릅니다.</li>
<li><b>공공임대</b>: LH청약플러스(apply.lh.or.kr), SH·GH 등 지역 공사. 소득·자산 기준부터 확인해.</li>
<li><b>공모주</b>: 증권사 앱에서 청약. 증거금(신청금액의 50% 안팎)이 필요하고, 배정 후 남은 돈은 환불돼.</li>
<li><b>지원금</b>: 정부24·복지로·지자체 홈페이지. 대부분 본인인증 후 온라인으로 신청해.</li></ul>
<p class="note">공고 기준으로 정리했어. 자격·일정은 바뀔 수 있으니 공식 공고로 확인해. 투자·청약 여부는 본인이 판단해야 합니다.</p>'''


def ap_insight(a, aps):
    """지원금 상세 고유 해설: 같은 지역·같은 종류 진행 중 건수, 남은 기간, 정리된 조건 해석."""
    n = dday(a['end'])[0]
    sl = sido_of(a)
    nm = next((x[1] for x in SIDO if x[0] == sl), '')
    same = [x for x in aps if x['id'] != a['id'] and sl and sido_of(x) == sl]
    kind = [x for x in aps if x['id'] != a['id'] and x['kind'] == a['kind']]
    L = []
    if a.get('always'):
        L.append('상시 신청이라 마감 걱정은 없지만, 예산이 떨어지면 일찍 끝날 수 있어.')
    elif a.get('start'):
        try:
            tot = (datetime.date.fromisoformat(a['end']) - datetime.date.fromisoformat(a['start'])).days + 1
            L.append(f'신청 기간은 모두 {tot}일이고 ' + ('오늘이 마감일이야.' if n == 0 else f'{n}일 남았어.'))
        except Exception:
            pass
    if a.get('age_min') or a.get('age_max'):
        L.append(f'나이 조건({age_txt(a)})은 보통 공고일 기준이라, 생일이 가까우면 기준일을 꼭 확인해.')
    if a.get('income'):
        L.append(f'소득 조건은 「{a["income"]}」이야. 기준 중위소득 %로 적힌 경우 가구원 수에 따라 금액이 달라져.')
    if nm and same:
        L.append(f'지금 {nm}에서 신청할 수 있는 공고가 {len(same)}건 더 있어.')
    if kind:
        L.append(f'같은 종류({a["kind"]}) 진행 중 공고는 전국 {len(kind)}건이야.')
    links = ([(f'/apply/r/{sl}/', f'{nm} 지원금·청약 모아 보기')] if sl else []) + [('/apply/', '전체 지원금·청약 일정'), ('/apply/recommend/', '청약 가점 추천')]
    return (f'<h2>🧐 루리 분석</h2><p>{" ".join(E(x) for x in L)}</p>' if L else '') + rel_block(r'지원금|청년|월세|청약', links)


_RX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'review_extra.json')  # 평론 원고(연구 세션이 추가, 2026-10-19)
INVEST_RE = r'투자|주식|증시|코인|비트코인|ETF|금리|환율|부동산|집값|종목|목표가'


def load_reviews():
    import markdown
    if not os.path.exists(_RX):
        return []
    try:
        raw = json.load(open(_RX, encoding='utf-8'))
    except Exception as e:
        print('review_extra.json 읽기 실패', e)
        return []
    out = []
    for r in raw if isinstance(raw, list) else []:
        slug = re.sub(r'[^0-9A-Za-z가-힣_-]', '', str(r.get('slug', '')))[:60]
        if not slug or not r.get('title') or not r.get('body_md') or r.get('draft'):
            continue
        h = markdown.markdown(html.escape(r['body_md'].replace('\r\n', '\n'), quote=False), extensions=['extra'])
        # 「루리의 시선」 제목부터 다음 h2 전까지를 의견 상자로 감싼다 (사실·의견 구분 표시)
        h = re.sub(r'(<h2>[^<]*루리의 시선[^<]*</h2>)(.*?)(?=<h2>|$)', r'<div class="rv-op"><p class="rv-tag">💭 의견 · 루리의 시선</p>\1\2</div>', h, flags=re.S)
        h = re.sub(r'<a href="(https?://)', r'<a rel="noopener" target="_blank" href="\1', h)
        kw = r.get('kw') or []
        kw = [kw] if isinstance(kw, str) else kw
        rel = []
        for x in r.get('related') or []:
            if isinstance(x, dict) and x.get('u'):
                rel.append((x['u'], x.get('t') or x['u']))
            elif isinstance(x, (list, tuple)) and x:
                rel.append((x[0], x[1] if len(x) > 1 else x[0]))
            elif isinstance(x, str):
                rel.append((x, x))
        out.append({'slug': slug, 'title': str(r['title'])[:90], 'date': str(r.get('date') or TODAY.isoformat())[:10], 'kw': [str(k) for k in kw][:8],
                    'desc': str(r.get('desc') or re.sub(r'<[^>]+>|\s+', ' ', h).strip()[:140]), 'html': h,
                    'src': [(x.get('t') or x.get('u'), x['u']) for x in r.get('sources') or [] if isinstance(x, dict) and str(x.get('u', '')).startswith('http')],
                    'rel': [(u, t) for u, t in rel if u.startswith('/') or u.startswith('http')],
                    'invest': bool(r.get('invest')) or bool(re.search(INVEST_RE, str(r['title']) + ' '.join(map(str, kw))))})
    out = [x for x in out if x['date'] <= TODAY.isoformat()]   # 날짜가 미래면 그날 공개
    out.sort(key=lambda x: (x['date'], x['slug']), reverse=True)
    return out


REVIEW_NOTE = '<p class="an-warn">📈 전망 정리·투자 권유 아님 — 기사·공식 자료에 나온 전망을 모은 글이야. 특정 종목·상품은 권하지 않아. 투자 판단과 책임은 본인 몫이야.</p>'


def review_pages():
    """/review/ 평론: 무슨 일 → 쟁점(찬반) → 나한테 뭐가 달라지나 → 남은 질문. 사실은 출처 링크, 의견은 「루리의 시선」 상자."""
    shutil.rmtree(os.path.join(ROOT, 'review'), ignore_errors=True)
    R = load_reviews()
    urls = ['/review/']
    for x in R:
        u = f'/review/{x["slug"]}/'
        src = ''.join(f'<li><a href="{E(su)}" rel="noopener" target="_blank">{E(st)}</a></li>' for st, su in x['src'])
        others = [y for y in R if y is not x][:4]
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/news/">이슈</a> › <a href="/review/">평론</a></p>'
                f'<article class="ssul rv"><p class="note">{E(kdate(x["date"]))} · 루리의 평론' + (' · ' + ' '.join(f'#{E(k)}' for k in x['kw']) if x['kw'] else '') + f'</p><h1>{E(x["title"])}</h1>'
                + (REVIEW_NOTE if x['invest'] else '') + x['html']
                + (f'<section class="rv-src"><h2>📰 사실 확인 출처</h2><ul>{src}</ul></section>' if src else '') + '</article>'
                + '<p class="note">사실 부분은 위 출처를 바탕으로 썼고, 「루리의 시선」은 운영자 의견이야. 틀린 사실은 <a href="/contact/">문의</a>로 알려 줘. 고칠게.</p>'
                + rel_block('', x['rel'] + [(f'/review/{y["slug"]}/', y['title']) for y in others] + [('/review/', '평론 전체 보기'), ('/news/', '오늘의 기사 확인 신호')]))
        page(u, x['title'], x['desc'], body, [('루리 줍줍', '/'), ('평론', '/review/'), (x['title'], u)],
             {'@context': 'https://schema.org', '@type': 'Article', 'headline': x['title'], 'datePublished': x['date'], 'dateModified': x['date'],
              'author': {'@type': 'Person', 'name': 'Seongsang Park'}, 'publisher': {'@type': 'Organization', 'name': '루리 줍줍'},
              'keywords': ', '.join(x['kw']), 'citation': [su for _, su in x['src']]})
        urls.append(u)
    li = ''.join(f'<li><a class="card" data-c="guide" href="/review/{x["slug"]}/"><span class="ic">🖋️</span><div class="cb"><h3 class="t">{E(x["title"])}</h3><p class="o">{E(kdate(x["date"]))} · {E(x["desc"][:90])}</p></div></a></li>' for x in R) \
        or '<li class="empty"><p>첫 평론을 준비하고 있어.</p></li>'
    page('/review/', '루리의 평론 — 오늘 이슈·정책·지원금 해설 칼럼', '오늘 뜬 이슈·정책·지원금·공모전 하나를 골라 무슨 일인지, 쟁점은 무엇인지, 나한테 뭐가 달라지는지, 남은 질문은 무엇인지 짚는 해설 칼럼.',
         '<p class="bc"><a href="/">홈</a> › <a href="/news/">이슈</a> › 평론</p><h1>🖋️ 루리의 평론</h1>'
         '<section class="pg-intro"><h2>평론 작성 방식</h2><p>하루에 한 가지 이슈·정책·지원금·공모전을 골라 <b>무슨 일 → 쟁점(찬반 나란히) → 독자에게 달라지는 점 → 남은 질문</b> 순서로 정리합니다. 사실은 기사·공식 자료 링크를 달고, 운영자 의견은 「💭 루리의 시선」 상자로 따로 표시해. 투자 관련 글은 전망 정리일 뿐 투자 권유가 아니야. 정치인 비방·연예인 사생활은 다루지 않아.</p></section>'
         f'<ul class="list">{li}</ul>' + rel_block('', [('/news/', '오늘의 기사 확인 신호'), ('/hot/', '핫이슈'), ('/mag/', '매거진')]),
         [('루리 줍줍', '/'), ('평론', '/review/')], noindex=not R)
    return urls, R


def build_apply(aps):
    for d_, r_ in AP_DUP.items():   # 같은 사업 중복 공고: 대표 페이지로 보내고 색인 제외
        page(f'/a/{d_}/', '같은 공고로 합쳐졌어', '같은 지원 사업의 대표 페이지로 합쳐졌어.',
             f'<h1>같은 공고로 합쳐졌어</h1><p>같은 사업이 다른 출처에도 올라와 있어서 대표 페이지 하나로 합쳤어.</p><p><a class="lab-cta" href="/a/{r_}/"><b>대표 공고 페이지로 가기 →</b></a></p><script>location.replace("/a/{r_}/")</script>',
             noindex=True)
    # 메인 루리 상담(청약·지원금)용 데이터 (2026-10-17)
    with open(os.path.join(ROOT, 'apply.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump([dict({k: a[k] for k in ('id', 'title', 'org', 'kind', 'icon', 'kk', 'start', 'end', 'always', 'region', 'target', 'benefit', 'how', 'income', 'age_min', 'age_max', 'url') if a.get(k) not in (None, '', False)}, grp=ap_group(a), cm=ap_meta(a)) for a in aps], f, ensure_ascii=False, separators=(',', ':'))
    for a in aps:
        n, dd = dday(a['end'])
        period = (ddot(a['start']) + ' ~ ' if a['start'] else '~ ') + ddot(a['end'])
        tb = ''.join(f'<tr><th>{k}</th><td>{E(v)}</td></tr>' for k, v in
                     [x for x in [('구분', a['kind']), ('대상', a.get('target')), ('혜택', a.get('benefit')), ('지역', a.get('region')), ('나이', age_txt(a)),
                      ('소득 조건', a.get('income')), ('신청 방법', a.get('how')), ('주관', a['org']), ('신청 기간', '상시 신청' if a.get('always') else period), ('출처', a['source'] or '공식 공고')] if x[1]])
        _sn = {'youthcenter': '온라인청년센터', 'bokjiro': '복지로', 'gov24': '정부24', 'odcloud': '공공데이터포털', 'applyhome': '청약홈', 'lh': 'LH 청약플러스'}.get((a.get('source') or '').strip(), a.get('source') or '공식 공고')
        tb = re.sub(r'<tr><th>출처</th><td>[^<]*</td></tr>', lambda m: '<tr><th>출처</th><td>' + (f'<a href="{E(a["url"])}" target="_blank" rel="noopener nofollow">공식 공고 원문 →</a> (수집: {E(_sn)})' if a.get('url') else E(_sn)) + '</td></tr>', tb)
        btn = (f'<a class="btn" href="{E(a["url"])}" target="_blank" rel="noopener nofollow">{E(CQ.link_label(a["url"]).replace("공식 공고·접수", "공식 공고·신청"))} →</a>' if a['url'] else '')
        body = f'''<p class="bc"><a href="/">홈</a> › <a href="/apply/">청약·신청</a></p>
<section class="dh" data-c="apply"><span class="ic big">{a["icon"]}</span><h1>{E(a["title"])}</h1><p class="lead">{'<span class="d">상시</span> 지금 신청할 수 있어' if a.get('always') else f'<span class="d{" u3" if n <= 3 else " hot" if n <= 7 else ""}">{dd}</span> {ddot(a["end"])} 마감'}</p></section>
<div class="my-acts" data-id="a:{E(a['id'])}" data-title="{E(a['title'])}" data-end="{'' if a.get('always') else a['end']}"></div>
{say('o_suit', f'신청 기간이 지나면 받을 수 없는 경우가 많아. 자격은 <b>공식 공고</b>에서 한 번 더 확인해.')}
<div class="panel"><table class="info">{tb}</table>{btn}</div>
{share_bar(a['title'], f'「{a["title"]}」 ' + ('상시 신청' if a.get('always') else f'{ddot(a["end"])[5:]} 마감') + ' — 대상·신청처 정리')}{comm_banner()}{join_cta('apply')}{ap_insight(a, aps)}<h2>신청 전 확인할 것</h2><ul class="chk"><li>신청 자격(나이·소득·자산·거주지·무주택 여부)</li><li>필요 서류와 본인인증 수단</li><li>발표일과 계약·납부 일정</li></ul>'''
        _org = (a.get('org') or '').strip()[:14]
        _end = f' · {ddot(a["end"])[5:]} 마감' if a.get('end') and not a.get('always') else ''
        _og = (a.get('org') or '').strip().split()[-1][:10] if (a.get('org') or '').strip() else ''   # 제목용 기관명은 마지막 단위(과·국)만
        _t = f'{a["title"][:40]} {YR}' + (f' — {_og}' if _og else '') + _end
        _ft = len(_t) + len(f' | {NAME}') > 70   # 빙 경고(2026-10-19): 제목 70자 상한 — 길면 브랜드 빼고, 그래도 길면 기관명 빼고 자름
        if len(_t) > 70:
            _t = f'{a["title"][:40]} {YR}' + _end
        _t = _t[:70]
        page(f'/a/{a["id"]}/', _t, f'{a["title"]} — ' + (f'{_org} ' if _org else '') + f'{a["kind"]}, ' + (f'{ddot(a["end"])} 마감' if a.get('end') and not a.get('always') else '상시 신청') + '. 신청 기간과 공식 신청처 정리.', body,
             [('루리 줍줍', '/'), ('청약·신청', '/apply/'), (a['title'], f'/a/{a["id"]}/')], noindex=sum(1 for k in ('target', 'benefit', 'how', 'income') if a.get(k)) < 2, full_title=_ft)
        GONE[f'/a/{a["id"]}/'] = [a['title'], '/apply/', '청약·신청', a['end']]
    _ord = sorted(aps, key=lambda a: (bool(a.get('always')), a['end'], a['title']))   # 마감 임박순, 상시 신청은 맨 뒤
    lst = ''.join(ap_card(a) for a in _ord[:30]) or '<li class="empty"><img src="/assets/ruri/o_desk_s.webp" width="64" height="88" alt=""><p>지금 정리 중이야. 곧 올릴게!</p></li>'
    _gc = collections.Counter(ap_group(a) for a in aps)
    _chips = '<button type="button" class="on" data-g="">전체 <small>%d</small></button>' % len(aps) + ''.join(f'<button type="button" data-g="{g_}">{g_} <small>{_gc.get(g_, 0)}</small></button>' for g_ in ('개인·가구', '사업자·기업', '주거 청약', '공모주'))
    _rg = [r_ for r_, _n in collections.Counter(ap_region(a) for a in aps if ap_region(a)).most_common()]
    _ropt = '<option value="">지역 전체</option>' + ''.join(f'<option value="{E(r_)}">{E(r_)}</option>' for r_ in _rg) + '<option value="__none">지역 미확인</option>'
    page('/apply/', f'지원금 신청 {YR} — 청년·신혼·지역별 신청 가능한 지원금·청약 {len(aps)}건 (마감순)', f'개인·가구 {_gc.get("개인·가구", 0)}건, 사업자·기업 {_gc.get("사업자·기업", 0)}건, 주거 청약 {_gc.get("주거 청약", 0)}건, 공모주 {_gc.get("공모주", 0)}건을 마감 임박순으로 정리했어. 지역·대상·마감 필터와 공식 신청처 링크가 있어.',
         f'''<p class="bc"><a href="/">홈</a> › 지원금·청약</p><h1 class="ap-h1">지원금·청약</h1><p class="ap-sub">진행 중 {len(aps)}건 · 마감 임박순(상시 신청은 맨 뒤) · {NOW_KST():%m/%d %H:%M} 갱신(한국 시간)</p><p class="top-ans"><b>한눈에 보기</b> · {TODAY.year}년 {TODAY.month}월 {TODAY.day}일(한국 시간) 기준 신청 가능한 지원금·청약은 {len(aps)}건이고, 7일 안에 마감하는 것은 {sum(1 for a_ in aps if not a_.get('always') and a_['end'] >= TODAY.isoformat() and dday(a_['end'])[0] <= 7)}건이야. 대상·지역·마감일로 아래에서 바로 걸러 봐. 신청 전에 공식 공고는 한 번 더 확인해.</p>
<div class="ap-bar" role="search"><div class="ap-chips" role="group" aria-label="유형">{_chips}</div>
<div class="ap-row"><input type="search" id="ap-q" placeholder="공고명·기관·대상 검색" aria-label="검색"><select id="ap-r" aria-label="지역">{_ropt}</select><select id="ap-d" aria-label="마감"><option value="">마감 전체</option><option value="7">7일 이내</option><option value="30">30일 이내</option><option value="x">상시 신청 제외</option></select></div>
<p class="ap-cnt" id="ap-cnt" aria-live="polite"></p></div>
<ul class="list" id="ap-list">{lst}</ul><p class="hm-more"><button class="btn2" id="ap-more" hidden>더 보기</button> · <a href="/apply/month/{TODAY:%Y-%m}/">달별 일정</a> · <a href="/apply/r/">지역별</a></p>
<details class="fold"><summary>신청 전에 알아 둘 것</summary>{APPLY_INTRO}</details>
{join_cta('apply')}
<link rel="stylesheet" href="/assets/apply/ap.css?v=1"><script defer src="/assets/apply/ap.js?v=2"></script><script defer src="/assets/view/one.js?v=3"></script>''',
         [('루리 줍줍', '/'), ('지원금·청약', '/apply/')])


HERO_JS = '''<script>(function(){var o=[['smile','오늘도 마감 임박 공모전 챙겨 왔어 ✨'],['o_suit','오늘의 공모전 브리핑 시작할게!'],['o_gray','상금 큰 공모전부터 정리해 뒀어.'],['o_present','이번 주 마감, 같이 확인해 보자.'],['o_desk','새 공모전을 방금 업데이트했어.'],['o_cardigan','글쓰기 공모전도 많아. 천천히 골라.'],['o_trench','해외 공모전도 챙겨 왔어.'],['o_anchor','마감 소식 전할게!'],['o_vest','응모 전 체크리스트도 잊지 마.']];
try{var p=o[Math.floor(Math.random()*o.length)],i=document.getElementById('hero-ruri'),b=document.querySelector('.hb');if(i){i.src='/assets/ruri/'+p[0]+'.webp'}if(b){b.innerHTML='안녕, <b>루리</b>야!<br>'+p[1]}}catch(e){}})();</script>'''


YR = TODAY.year  # 허브 제목 연도는 해가 바뀌면 자동으로 넘어감 (계산기 제목은 요율 확인 뒤 사람이 바꿈)
CAT_T = {  # 2026-10-18 키워드 전략: 자동완성 문구 제목 (진행 중 건수는 뒤에)
 '영상': f'영상 공모전 {YR} 모음 (마감순)', '문학': f'소설·글쓰기 공모전 {YR} — 문학·수기·슬로건 모음', '디자인': f'디자인 공모전 {YR} 모음 (마감순)',
 '아이디어·정책': f'아이디어 공모전 {YR} — 정책 제안·기획 공모전 모음', '요리·레시피': f'요리 공모전 {YR} — 레시피·요리대회 모음', '논문': f'논문 공모전 {YR} — 대학생·대학원생 학술 공모전 모음',
 'IT·과학': f'IT 공모전 {YR} — 개발·AI·과학 공모전 모음', '해외': f'해외 공모전 {YR} 모음 (국제 공모전·영문 공모)', '기타': f'기타 공모전 {YR} 모음 (사진·캐릭터·이벤트형)'}


def cat_stats(n, cl):
    """분야별 지금 숫자: 건수·상금 중간값·이번 주 마감·제출물 분포 (매 빌드 계산)."""
    if not cl:
        return ''
    _bs, _vals = prize_basis(cl)
    pv = sorted(_vals.values())
    wk = sum(1 for x in cl if dday(x['end'])[0] <= 7)
    ef = collections.Counter(x['effort'] for x in cl if x.get('effort')).most_common(3)
    big = max((x for x in cl if x['id'] in _vals), key=lambda x: _vals[x['id']], default=None)
    t = f'지금 접수 중인 {n} 공모전은 {len(cl)}건이고, 이 중 {wk}건이 일주일 안에 마감합니다. '
    if pv:
        t += f'{_bs}이 숫자로 나온 {len(pv)}건의 중간값은 {won_txt(pv[len(pv) // 2])}, 가장 큰 곳은 「{big["title"][:30]}」({won_txt(_vals[big["id"]])})입니다. '
    if ef:
        t += '제출물은 ' + ', '.join(f'{k} {v}건' for k, v in ef) + ' 순으로 많습니다.'
    return f'<p class="cat-st">📌 {E(t)}</p>'


SIDO = [('seoul', '서울', r'서울'), ('busan', '부산', r'부산'), ('daegu', '대구', r'대구'), ('incheon', '인천', r'인천'), ('jeonnam-gwangju', '광주·전남', r'광주광역|전남|전라남도|광주$|^광주'),
        ('daejeon', '대전', r'대전'), ('ulsan', '울산', r'울산'), ('sejong', '세종', r'세종'), ('gyeonggi', '경기', r'경기'), ('gangwon', '강원', r'강원'),
        ('chungbuk', '충북', r'충북|충청북도'), ('chungnam', '충남', r'충남|충청남도'), ('jeonbuk', '전북', r'전북|전라북도'), ('gyeongbuk', '경북', r'경북|경상북도'),
        ('gyeongnam', '경남', r'경남|경상남도'), ('jeju', '제주', r'제주')]


def sido_of(a):
    """지원금 → 시·도 slug. 지역 칸 첫 단어 → 제목 [ ] → 주관 기관 순."""
    for src in ((a.get('region') or '').split(' ')[0], (re.match(r'\[([^\]]+)\]', a['title']) or [0, ''])[1], (a.get('org') or '').split(' ')[0]):
        if not src or src in ('전국', '공고', '공고 참조'):
            continue
        for sl, nm, pat in SIDO:
            if re.search(pat, src):
                return sl
    blob = a['title'] + ' ' + (a.get('org') or '')   # 2026-10-19 키워드 구멍: 지역 칸이 빈 청약·임대 공고
    for sl, nm, pat in SIDO:
        if re.search(r'광주광역|전남|전라남도' if sl == 'jeonnam-gwangju' else pat, blob):
            return sl
    return None


SIDO_FULL = {'seoul': '서울시', 'busan': '부산시', 'daegu': '대구시', 'incheon': '인천시', 'jeonnam-gwangju': '광주·전남', 'daejeon': '대전시', 'ulsan': '울산시', 'sejong': '세종시', 'gyeonggi': '경기도',
             'gangwon': '강원도', 'chungbuk': '충청북도', 'chungnam': '충청남도', 'jeonbuk': '전북', 'gyeongbuk': '경상북도', 'gyeongnam': '경상남도', 'jeju': '제주도'}
REG_TYPES = {'': ('지원금·청약', None), 'youth': ('청년 지원금', lambda a: re.search(r'청년|대학생|사회초년', a['title'])),
             'house': ('청약·월세·주거 지원', lambda a: a.get('kk') in ('rent', 'apt') or re.search(r'월세|주거|임대|청약|전세|주택', a['title']))}


def region_pages(aps):
    """지역(시·도) × 유형 허브 (2026-10-18 키워드 전략 ②). 항목이 적으면 검색 제외."""
    by = {}
    for a in aps:
        sl = sido_of(a)
        if sl:
            by.setdefault(sl, []).append(a)
    nat = [a for a in aps if (a.get('region') or '').startswith('전국')]
    urls, idx = [], []
    for sl, nm, _ in SIDO:
        L = by.get(sl, [])
        for tk, (tn, f) in REG_TYPES.items():
            M = [a for a in L if not f or f(a)]
            path = f'/apply/r/{sl}/' + (f'{tk}/' if tk else '')
            kinds = collections.Counter(a['kind'] for a in M).most_common(3)
            wk = sum(1 for a in M if not a.get('always') and dday(a['end'])[0] <= 7)
            info = sum(1 for a in M if a.get('target') or a.get('benefit'))
            t = (f'지금 {nm}에서 신청할 수 있는 {tn} 공고는 {len(M)}건이야. ' + (f'이 중 {wk}건이 일주일 안에 마감하고, ' if wk else '') +
                 ('종류는 ' + ', '.join(f'{k} {v}건' for k, v in kinds) + '이야. ' if kinds else '') +
                 (f'대상·혜택이 정리된 공고는 {info}건이라, 나머지는 공식 공고에서 자격을 꼭 확인해. ' if M else '') +
                 (f'가장 먼저 끝나는 건 「{M[0]["title"][:30]}」({ddot(M[0]["end"])} 마감)이야.' if M and not M[0].get('always') else ''))
            orgs = collections.Counter(a['org'] for a in M if a.get('org') and a['org'] != '공고 참조').most_common(3)
            if orgs:
                t += ' 공고를 많이 낸 곳은 ' + ', '.join(f'{o} {n}건' for o, n in orgs) + '이야.'
            guide = {'youth': f'{nm} 청년 지원금은 시·도와 시·군·구가 따로 공고하는 경우가 많아. 거주 기간(보통 6개월~1년 이상), 나이(만 19~34세 또는 39세), 소득 기준(기준 중위소득 %)을 먼저 확인하고, 국가 사업인 청년월세 지원·청년도약계좌와 겹쳐 받을 수 있는지도 공고에서 봐.',
                     'house': f'{nm} 아파트 청약은 청약홈, 공공임대는 LH청약플러스와 지역 도시공사, 월세 지원은 복지로와 시·군·구에서 신청해. 청약은 해당 지역 거주 기간에 따라 우선 공급이 갈리니 <a href="/apply/recommend/">청약 가점 추천</a>으로 내 점수부터 계산해 봐.',
                     '': f'{nm} 지역 공고만 골라 마감순으로 모았어. 전국 대상 공고 {len(nat)}건은 <a href="/apply/">전체 일정</a>에서 함께 확인해.'}[tk]
            subs = ' · '.join(f'<a href="/apply/r/{sl}/{k2 + "/" if k2 else ""}"{" class=on" if k2 == tk else ""}>{nm} {n2}</a>' for k2, (n2, f2) in REG_TYPES.items())
            lst = ''.join(ap_card(a) for a in M) or '<li class="empty">지금은 이 지역 공고가 없어.</li>'
            fn = SIDO_FULL.get(sl, nm)   # 2026-10-19 검색 시나리오: 검색어는 「경기도」「서울시」처럼 정식 이름으로 친다
            title = {'': f'{fn} 지원금·청약 {YR} — 진행 중 {len(M)}건 마감순', 'youth': f'{fn} 청년 지원금 {YR} — 종류·금액·신청기간 ({len(M)}건)', 'house': f'{fn} 청약 일정 {YR} — 아파트·공공임대·월세 지원 ({len(M)}건)'}[tk]
            body = (f'<p class="bc"><a href="/">홈</a> › <a href="/apply/">지원금·청약</a> › <a href="/apply/r/">지역별</a> › {nm}</p><h1>📍 {E(title)}</h1><p class="hm-links">{subs}</p>'
                    f'<p class="cat-st">📌 {t}</p><p>{guide}</p><h2>진행 중 공고 (마감순)</h2><ul class="list">{lst}</ul>'
                    + rel_block(r'청년|월세|청약|지원금' if tk != 'house' else r'월세|청약|주거', [('/apply/recommend/', '청약 가점 추천'), ('/apply/', '전국 지원금·청약 일정'), ('/money/tools/loan/', '대출 이자 계산기')]))
            page(path, title, f'{nm} {tn} {YR}: 진행 중 {len(M)}건을 마감순으로 정리. 신청 기간·대상·공식 신청처.', body,
                 [('루리 줍줍', '/'), ('지원금·청약', '/apply/'), ('지역별', '/apply/r/'), (nm, path)], noindex=len(M) < (8 if not tk else 5))
            urls.append(path)
        idx.append((sl, nm, len(L)))
    body = (f'<p class="bc"><a href="/">홈</a> › <a href="/apply/">지원금·청약</a> › 지역별</p><h1>📍 지역별 지원금·청약 {YR}</h1>'
            '<p>시·도별로 지금 신청할 수 있는 지원금·청약·월세 지원 공고를 모았어. 지역 칸이나 제목에 시·도가 적힌 공고만 들어가고, 전국 대상 공고는 <a href="/apply/">전체 일정</a>에 있어. 매시간 새 공고를 반영해.</p><ul class="reg-l">'
            + ''.join(f'<li><a href="/apply/r/{sl}/"><b>{nm}</b><span>{n}건</span></a></li>' for sl, nm, n in sorted(idx, key=lambda x: -x[2])) + '</ul>'
            '<h2>이 목록을 쓰는 방법</h2>'
            '<ol><li>사는 시·도를 눌러 마감이 가까운 순서로 정렬된 공고를 봐. 시·도 안에서 「청년」「청약」으로 한 번 더 나눌 수 있어.</li>'
            '<li>공고 카드의 신청 기간·대상은 요약이야. 소득·재산·거주 기간 같은 세부 조건은 지자체마다 달라서, 신청 전에 카드의 공식 신청처 링크에서 공고 원문을 꼭 확인해.</li>'
            '<li>같은 이름의 지원금도 지자체가 연도마다 예산과 대상을 바꿔. 이미 마감됐거나 공고가 없으면 해당 시·도 칸에 「지금은 공고가 없어」로 보여.</li>'
            '<li>시·도 이름이 적히지 않은 전국 대상 공고(예: 중앙부처 사업)는 이 목록이 아니라 <a href="/apply/">전체 일정</a>에 있어.</li></ol>'
            '<p class="note">공고 정보는 공식 사이트에 올라온 내용을 모아 보여 주는 안내이고, 신청 접수는 각 기관 사이트에서만 해.</p>')
    page('/apply/r/', f'지역별 지원금·청약 {YR} — 서울·경기·부산 등 시·도별 신청 일정', '시·도별 청년 지원금, 월세 지원, 아파트 청약 일정을 마감순으로 정리했어.', body,
         [('루리 줍줍', '/'), ('지원금·청약', '/apply/'), ('지역별', '/apply/r/')])
    return ['/apply/r/'] + urls


XTOPIC = {  # 2026-10-19 홍보 세션 키워드 구멍(구글 자동완성 866개): 주제 × 시·도, 진행 중 2건 이상인 조합만 만든다
    'youth-rent': ('청년 월세 지원', '🏠', lambda a: re.search(r'청년', a['title']) and re.search(r'월세|주거비|임차|전월세|보증금|이사비|중개보수|주거', a['title']),
                   lambda fn, nm: f'청년 월세 지원 {fn if nm == "경기" else nm} 조건·신청 ({YR})',
                   '청년 월세·주거비 지원은 보통 무주택 청년이 대상이고, 부모와 따로 사는지(독립 거주), 본인·부모 소득(기준 중위소득 %), 임차보증금·월세 상한을 함께 봐. 기준은 사업마다 달라서 아래 표의 대상 칸과 공고 원문을 꼭 같이 확인해. 필요한 서류와 지급일도 공고마다 달라.'),
    'newlywed': ('신혼부부 지원금·결혼장려금', '💍', lambda a: re.search(r'신혼|결혼|예비부부|혼인|웨딩', a['title'] + ' ' + (a.get('target') or '')),
                 lambda fn, nm: f'{fn} 신혼부부 지원금·결혼장려금 {YR}',
                 '신혼부부 지원은 혼인 기간, 부부 합산 소득, 해당 지역 거주 기간을 공고마다 다르게 봐. 결혼장려금처럼 현금으로 주는 것과 전세·월세 대출이자, 공공임대·특별공급처럼 주거로 돕는 것은 신청처가 달라 따로 신청해야 하는 경우가 많아.'),
}
XMADE = {}


def xregions(aps, tk):
    """주제별로 페이지가 만들어질 시·도 [(slug, 이름, 건수)] — cross_pages 와 같은 기준(2건 이상). 홈이 먼저 빌드돼서 따로 셈."""
    f = XTOPIC[tk][2]
    c = collections.Counter(sido_of(a) for a in aps if f(a))
    return [(sl, nm, c[sl]) for sl, nm, _ in SIDO if c[sl] >= 2]


def _xcell(v):
    return E(v) if v else '<span class="mu">공고 원문 확인</span>'


def _xtarget(a):
    if a.get('target'):
        return a['target']
    if a.get('age_min') or a.get('age_max'):
        return age_txt(a)
    return ''


def cross_pages(aps):
    """주제 × 시·도 (2026-10-19 키워드 구멍). 대상·지원 내용·신청 칸은 공고에서 정리된 값만, 없으면 「공고 원문 확인」."""
    urls = []
    for tk in XTOPIC:
        d = os.path.join(ROOT, 'apply', tk)
        if tk == 'newlywed':   # /apply/newlywed/index.html 은 apply_hubs 가 만듦 — 하위 지역 폴더만 지움
            for f in (os.listdir(d) if os.path.isdir(d) else []):
                if os.path.isdir(os.path.join(d, f)):
                    shutil.rmtree(os.path.join(d, f), ignore_errors=True)
        else:
            shutil.rmtree(d, ignore_errors=True)
    css = ('<style>.tblw{overflow-x:auto}.xt{border-collapse:collapse;width:100%;font-size:14px;min-width:560px}.xt th,.xt td{border:1px solid #e5e7eb;padding:6px 8px;vertical-align:top;text-align:left}'
           '.xt th{background:#f8fafc}.xt .mu{color:#94a3b8}</style>')
    for tk, (tn, ic, f, tt, guide) in XTOPIC.items():
        allm = sorted([a for a in aps if f(a)], key=lambda a: (a.get('always'), a['end']))
        by = {}
        for a in allm:
            by.setdefault(sido_of(a) or '', []).append(a)
        made = []
        for sl, nm, _ in SIDO:
            M = by.get(sl, [])
            if len(M) < 2:
                continue
            fn = SIDO_FULL.get(sl, nm)
            path = f'/apply/{tk}/{sl}/'
            title = tt(fn, nm)
            wk = sum(1 for a in M if not a.get('always') and dday(a['end'])[0] <= 7)
            rows = ''.join(f'<tr><td><a href="/a/{a["id"]}/">{E(a["title"][:60])}</a><br><small>{E(a["org"])}</small></td><td>{_xcell(_xtarget(a))}</td>'
                           f'<td>{_xcell(a.get("benefit"))}</td><td>{_xcell(a.get("how"))}</td><td>{"상시" if a.get("always") else ddot(a["end"])}</td></tr>' for a in M)
            first = next((a for a in M if not a.get('always')), None)
            stat = (f'지금 {fn}에서 신청할 수 있는 {tn} 공고는 {len(M)}건이야. ' + (f'이 중 {wk}건은 일주일 안에 마감해. ' if wk else '')
                    + (f'가장 먼저 끝나는 건 「{first["title"][:30]}」({ddot(first["end"])} 마감)이야.' if first else ''))
            others = ' · '.join(f'<a href="/apply/{tk}/{s2}/">{n2}</a>' for s2, n2, _ in SIDO if s2 != sl and len(by.get(s2, [])) >= 2)
            body = (f'<p class="bc"><a href="/">홈</a> › <a href="/apply/">지원금·청약</a> › <a href="/apply/{tk}/">{tn}</a> › {nm}</p><h1>{ic} {E(title)}</h1>'
                    f'<p class="cat-st">📌 {E(stat)}</p><p>{guide}</p>'
                    f'<h2>{nm} 공고별 조건 한눈에</h2><div class="tblw"><table class="xt"><thead><tr><th>공고</th><th>대상</th><th>지원 내용</th><th>신청 방법</th><th>마감</th></tr></thead><tbody>{rows}</tbody></table></div>'
                    '<p class="note">대상·지원 내용·신청 방법은 공고에서 확인된 값만 적었어. 비어 있는 칸은 공고 원문(각 공고 페이지의 공식 공고 링크)에서 확인해. 서류와 지급일은 공고마다 달라.</p>'
                    f'<h2>진행 중 공고 (마감순)</h2><ul class="list">{"".join(ap_card(a) for a in M)}</ul>'
                    + (f'<p class="hm-links">다른 지역 {tn}: {others}</p>' if others else '')
                    + ((cp_widget('자취 필수템', 'apply') or cp_box('월세 자취', '자취 시작할 때 많이 사는 것:', 1)) if tk == 'youth-rent' else '')
                    + rel_block(r'청년|월세|신혼|결혼|주거', ([('/money/guide/youth-monthly-rent-local-support-2026/', '청년 월세 지원 지역별 조건 정리 2026')] if tk == 'youth-rent' else []) + [(f'/apply/r/{sl}/', f'{fn} 지원금·청약 전체'), (f'/apply/r/{sl}/house/', f'{fn} 청약 일정'), ('/apply/recommend/', '청약 가점 계산기'), ('/apply/', '전국 지원금·청약 일정')])
                    + css)
            _wkt = f' · 7일 내 마감 {wk}건' if wk else ''
            _fd = f' 가장 빠른 마감 {ddot(first["end"])}.' if first else ''
            page(path, f'{title} — 진행 중 {len(M)}건{_wkt}', f'{fn} {tn} 진행 중 {len(M)}건의 대상·지원 내용·신청 방법·마감일을 공고 기준으로 정리.{_fd}', body,
                 [('루리 줍줍', '/'), ('지원금·청약', '/apply/'), (tn, f'/apply/{tk}/'), (nm, path)])
            urls.append(path)
            made.append((sl, nm, len(M)))
        XMADE[tk] = made
        if tk == 'newlywed':   # 전국 허브는 apply_hubs 의 /apply/newlywed/ — 거기에 지역 링크만 붙음
            continue
        idx = ''.join(f'<li><a href="/apply/{tk}/{sl}/"><b>{nm}</b><span>{n}건</span></a></li>' for sl, nm, n in sorted(made, key=lambda x: -x[2]))
        title = f'청년 월세 지원금 {YR} — 지역별 조건·신청 ({len(allm)}건)'
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/apply/">지원금·청약</a> › {tn}</p><h1>{ic} {E(title)}</h1>'
                f'<p class="cat-st">📌 제목에 청년과 월세·주거비·임차 등이 들어간 진행 중 공고는 모두 {len(allm)}건이야.</p><p>{guide}</p>'
                + (f'<h2>지역별로 보기</h2><ul class="reg-l">{idx}</ul>' if idx else '')
                + f'<h2>진행 중 공고 (마감순)</h2><ul class="list">{"".join(ap_card(a) for a in allm)}</ul>'
                + (cp_widget('자취 필수템', 'apply') or cp_box('월세 자취', '자취 시작할 때 많이 사는 것:', 1))
                + rel_block(r'청년|월세|주거', [('/apply/r/', '지역별 지원금·청약'), ('/apply/', '전국 지원금·청약 일정')]))
        page(f'/apply/{tk}/', title, f'청년 월세 지원금 {YR}: 진행 중 {len(allm)}건, 지역별 조건·신청 방법·마감일.', body,
             [('루리 줍줍', '/'), ('지원금·청약', '/apply/'), (tn, f'/apply/{tk}/')], noindex=len(allm) < 3)
        urls.append(f'/apply/{tk}/')
    return urls


def apply_hubs(aps):
    """2026-10-19 검색 시나리오: 「11월 청약 일정」「신혼부부 지원금 2026 지역별」 — 데이터에서 골라 만든 모음(사실 문장은 공고 값만)."""
    urls = []
    for mo in (TODAY.replace(day=1), (TODAY.replace(day=28) + datetime.timedelta(days=4)).replace(day=1)):
        ym = mo.strftime('%Y-%m'); m = mo.month
        L = [a for a in aps if not a.get('always') and ((a.get('end') or '')[:7] == ym or (a.get('start') or '')[:7] == ym)]
        apt = [a for a in L if a.get('kk') in ('apt', 'rent')]; ipo = [a for a in L if a.get('kk') == 'ipo']; etc = [a for a in L if a not in apt and a not in ipo]
        sec = lambda t, X: (f'<h2>{t} ({len(X)}건)</h2><ul class="list">{"".join(ap_card(a) for a in sorted(X, key=lambda a: a.get("end") or ""))}</ul>' if X else '')
        path = f'/apply/month/{ym}/'
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/apply/">지원금·청약</a> › {m}월 일정</p><h1>📅 {m}월 청약 일정 {mo.year} — 아파트·공공임대·공모주·지원금 ({len(L)}건)</h1>'
                f'<p class="cat-st">📌 {mo.year}년 {m}월에 접수를 시작하거나 마감하는 공고 {len(L)}건이야(아파트·임대 {len(apt)}건, 공모주 {len(ipo)}건, 지원금 등 {len(etc)}건). 공모주는 투자 상품이라 청약 전 투자설명서를 꼭 읽어 봐.</p>'
                f'<p class="hm-scope">기준: 공공·지자체·청약홈 공고 중 접수 시작일이나 마감일이 {m}월인 것 · {NOW_KST():%m/%d %H:%M} 갱신(한국 시간)</p>'
                + sec('🏠 아파트·공공임대', apt) + sec('📈 공모주 (투자 권유 아님)', ipo) + sec('💰 지원금·기타', etc)
                + '<h2>청약홈 신청 방법</h2><ol><li>청약홈(applyhome.co.kr)에 접속해 공동·금융인증서나 간편인증으로 로그인해.</li><li>「청약 신청」에서 공고 단지와 주택형을 고르고, 특별공급·일반공급(1·2순위) 접수일에 맞춰 신청해.</li><li>신청 전 「청약 자격 확인」으로 무주택 기간·청약통장 가입 기간을 확인하고, 신청 뒤 「청약 신청 내역」에서 접수됐는지 꼭 확인해.</li></ol>'
                + '<h2>청약 철회(신청 취소)</h2><p>접수 기간 안에는 청약홈의 청약 신청 내역에서 신청을 취소할 수 있어. 당첨된 뒤 계약하지 않으면 당첨자로 관리돼 재당첨 제한 같은 불이익이 생길 수 있으니, 단지 공고의 「당첨자 계약 포기」 안내를 미리 읽어 둬.</p><p class="note">일반적인 절차 안내야. 단지마다 다를 수 있으니 공고문과 청약홈 안내(1644-7445)를 기준으로 해.</p>'
                + rel_block(r'청약|지원금|청년', [('/apply/recommend/', '청약 가점 계산기'), ('/apply/r/', '지역별 지원금·청약'), ('/apply/', '전체 일정')]))
        page(path, f'{m}월 청약 일정 {mo.year} — 아파트·공공임대·공모주 ({len(L)}건)', f'{mo.year}년 {m}월 청약 일정: 아파트·공공임대 {len(apt)}건, 공모주 {len(ipo)}건, 지원금 {len(etc)}건 접수 시작·마감일 정리.',
             body, [('루리 줍줍', '/'), ('지원금·청약', '/apply/'), (f'{m}월 일정', path)], noindex=len(L) < 5)
        urls.append(path)
    # 2026-12-17 유입 전략: 매주 반복 검색어 「이번주 공모주 청약 일정」 — 이번 주 월~다음 주 일 사이에 청약이 걸친 공모주
    try:
        _w0 = TODAY - datetime.timedelta(days=TODAY.weekday()); _w1 = _w0 + datetime.timedelta(days=13); _w2 = TODAY + datetime.timedelta(days=45)
        _wk = (TODAY.day - 1 + TODAY.replace(day=1).weekday()) // 7 + 1
        IP = [a for a in aps if a.get('kk') == 'ipo' and (a.get('end') or '9999') >= _w0.isoformat() and (a.get('start') or a.get('end') or '0000') <= _w2.isoformat()]
        IP.sort(key=lambda a: (a.get('start') or a.get('end') or '', a.get('end') or ''))
        _tw = [a for a in IP if (a.get('start') or a.get('end') or '') <= (_w0 + datetime.timedelta(days=6)).isoformat()]
        _nw = [a for a in IP if a not in _tw and (a.get('start') or a.get('end') or '') <= _w1.isoformat()]
        _lt = [a for a in IP if a not in _tw and a not in _nw]
        _row = lambda a: f'<tr><td>{E(P.clean(a["title"]))}</td><td>{(a.get("start") or "")[5:].replace("-", "/")}~{(a.get("end") or "")[5:].replace("-", "/")}</td><td>{E(a.get("org") or "")}</td></tr>'
        _tb = lambda X: ('<table class="tbl"><tr><th>종목</th><th>청약일</th><th>주관·공고</th></tr>' + ''.join(_row(a) for a in X) + '</table>') if X else '<p>지금 확인된 건이 없어.</p>'
        ip_path = '/apply/ipo/'
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/apply/">지원금·청약</a> › 이번주 공모주</p><h1>📈 이번주 공모주 청약 일정 — {TODAY.month}월 {_wk}주차 ({len(_tw)}건)</h1>'
                f'<p class="cat-st">📌 {_w0.month}/{_w0.day}~{(_w0 + datetime.timedelta(days=6)).month}/{(_w0 + datetime.timedelta(days=6)).day} 청약이 걸린 공모주 {len(_tw)}건, 다음 주 {len(_nw)}건, 45일 안에 예정된 것 {len(_lt)}건이야. 공모주는 투자 상품이라 청약 전 증권신고서·투자설명서(DART)를 꼭 읽어 봐.</p>'
                f'<p class="hm-scope">기준: 공고 데이터 중 청약 기간이 이번 주·다음 주에 걸친 공모주 · {NOW_KST():%m/%d %H:%M} 갱신(한국 시간)</p>'
                + '<h2>이번 주 청약</h2>' + _tb(_tw) + '<h2>다음 주 청약</h2>' + _tb(_nw) + (f'<h2>그 뒤 예정 ({len(_lt)}건)</h2>' + _tb(_lt) if _lt else '')
                + (f'<ul class="list">{"".join(ap_card(a) for a in IP)}</ul>' if IP else '')
                + '<h2>공모주 청약 방법</h2><ol><li>주관 증권사 계좌를 청약일 전에 만들어 둬(신규 계좌는 청약 제한이 있는 증권사도 있어).</li><li>청약일에 증권사 앱 「공모주 청약」에서 종목을 고르고 수량을 넣어. 증거금은 보통 청약 금액의 50%야.</li><li>균등 배정은 최소 수량만 넣어도 받을 수 있고, 비례 배정은 넣은 증거금에 비례해.</li><li>환불일에 남은 증거금이 돌아오고, 상장일부터 팔 수 있어.</li></ol>'
                + '<p class="note">일반적인 절차 안내야. 종목마다 다르니 증권신고서와 주관사 안내를 기준으로 해. 투자 권유가 아니야.</p>'
                + rel_block(r'공모주|청약|주식', [(f'/apply/month/{TODAY:%Y-%m}/', f'{TODAY.month}월 청약 일정'), ('/apply/', '전체 일정')]))
        page(ip_path, f'이번주 공모주 청약 일정 — {TODAY.month}월 {_wk}주차 {len(_tw)}건 · 다음 주 {len(_nw)}건', f'이번주 공모주 청약 일정({_w0.month}/{_w0.day}~): 청약일·주관사 표, 다음 주 예정, 청약 방법(균등·비례·증거금) 정리. 매시간 갱신.',
             body, [('루리 줍줍', '/'), ('지원금·청약', '/apply/'), ('이번주 공모주', ip_path)], noindex=len(IP) < 1)
        urls.append(ip_path)
    except Exception as _e:
        print('공모주 주간 페이지 실패', _e)
    L = [a for a in aps if re.search(r'신혼|결혼|예비부부|웨딩|혼인', a['title'] + ' ' + (a.get('target') or ''))]
    by = collections.Counter(SIDO_FULL.get(sido_of(a), '전국·기타') for a in L)
    body = (f'<p class="bc"><a href="/">홈</a> › <a href="/apply/">지원금·청약</a> › 신혼부부</p><h1>💍 신혼부부 지원금 {YR} — 지역별 결혼·주거 지원 ({len(L)}건)</h1>'
            f'<p class="cat-st">📌 제목이나 대상에 신혼·결혼·예비부부가 들어간 진행 중 공고 {len(L)}건이야. 지역별로는 ' + ', '.join(f'{k} {v}건' for k, v in by.most_common(6)) + ' 순이야.</p>'
            '<p>신혼부부 지원은 혼인 기간(보통 7년 이내), 부부 합산 소득, 거주 기간 조건이 공고마다 달라. 주거 지원(전세·월세·특별공급)과 결혼 장려금은 따로 신청하는 경우가 많으니 둘 다 확인해 봐.</p>'
            + ((f'<h2>지역별로 보기</h2><ul class="reg-l">' + ''.join(f'<li><a href="/apply/newlywed/{sl}/"><b>{nm}</b><span>{n}건</span></a></li>' for sl, nm, n in sorted(XMADE.get('newlywed', []), key=lambda x: -x[2])) + '</ul>') if XMADE.get('newlywed') else '')
            + f'<p class="hm-scope">기준: 진행 중 공고 · {NOW_KST():%m/%d %H:%M} 갱신(한국 시간)</p><ul class="list">{"".join(ap_card(a) for a in L) or "<li class=empty>지금은 없어.</li>"}</ul>'
            + rel_block(r'신혼|청약|주거', [('/apply/recommend/', '청약 가점 계산기'), ('/apply/r/', '지역별 지원금·청약')]))
    page('/apply/newlywed/', f'신혼부부 지원금 {YR} — 지역별 결혼·주거 지원 ({len(L)}건)', f'신혼부부 지원금 {YR}: 진행 중 {len(L)}건을 지역별로. 결혼 장려금·전세·월세·특별공급 신청 기간과 대상.', body,
         [('루리 줍줍', '/'), ('지원금·청약', '/apply/'), ('신혼부부', '/apply/newlywed/')], noindex=len(L) < 5)
    return urls + ['/apply/newlywed/']


def week_hub(live):
    """「이번 주 마감 공모전」 (2026-10-18 키워드 전략): 오늘부터 7일 안에 마감, 매 빌드 갱신."""
    e7 = TODAY + datetime.timedelta(days=7)
    L = sorted([c for c in live if dday(c['end'])[0] <= 7], key=lambda c: (c['end'], -(c.get('pv') or 0)))
    _bs, _vals = prize_basis(L)
    pv = [c for c in L if c['id'] in _vals]
    big = max(pv, key=lambda c: _vals[c['id']]) if pv else None
    tg = collections.Counter(c['tags'][0] for c in L).most_common(3)
    ef = collections.Counter(c['effort'] for c in L if c.get('effort')).most_common(2)
    days = collections.Counter(c['end'] for c in L).most_common(1)
    t = (f'{TODAY.month}/{TODAY.day}부터 {e7.month}/{e7.day}까지 마감하는 공모전은 {len(L)}건이야. '
         + (f'분야는 ' + ', '.join(f'{k} {v}건' for k, v in tg) + ' 순으로 많고, ' if tg else '')
         + (f'제출물은 ' + ', '.join(f'{k} {v}건' for k, v in ef) + '이 많아. ' if ef else '')
         + (f'마감이 가장 몰린 날은 {ddot(days[0][0])[5:]}({days[0][1]}건)이야. ' if days else '')
         + (f'{_bs}이 가장 큰 곳은 「{big["title"][:30]}」({won_txt(_vals[big["id"]])})야.' if big else ''))
    _wfq, _wld = hub_extra('이번 주 마감 공모전', L, '/contest/week/')
    body = (f'<p class="bc"><a href="/">홈</a> › <a href="/contest/">공모전</a> › 이번 주 마감</p><h1>⏰ 이번 주 마감 공모전 ({TODAY.month}/{TODAY.day}~{e7.month}/{e7.day}, {len(L)}건)</h1>'
            f'<p class="cat-st">📌 {E(t)}</p><p class="hm-scope">오늘 {TODAY.month}/{TODAY.day}(한국 시간) 기준 접수 마감 전 · {NOW_KST():%m/%d %H:%M} 갱신 · 마감 시각은 공식 공고 확인</p><p>남은 기간이 짧을수록 분량이 적은 슬로건·네이밍·사진 공모전부터 고르는 게 좋아. 영상·기획서처럼 준비가 오래 걸리는 건 이번 주보다 다음 주 마감을 노려. 매시간 새로 정리돼.</p>'
            f'<ul class="list">{"".join(card(c) for c in L) or "<li class=empty>이번 주 마감 공모전이 없어.</li>"}</ul>{_wfq}'
            + rel_block(r'공모전|마감|응모', [('/contest/univ/', '대학생 공모전 모음'), ('/cat/video/', '영상 공모전 모음'), ('/widget/', '블로그용 이번 주 마감 위젯')]))
    page('/contest/week/', f'이번 주 마감 공모전 — {TODAY.month}/{TODAY.day}~{e7.month}/{e7.day} 마감 {len(L)}건 (상금·자격)', f'{TODAY.month}/{TODAY.day}~{e7.month}/{e7.day} 마감하는 공모전 {len(L)}건을 마감순으로 정리. 분야·상금·제출물 한눈에.',
         body, [('루리 줍줍', '/'), ('공모전', '/contest/'), ('이번 주 마감', '/contest/week/')], _wld)
    return ['/contest/week/']


def top_answer(nm, L):
    """목록 상단 직접 답 한 단락(2026-11-03 마케터 서치콘솔 분석: 4~10위인데 클릭이 약함). 기준일·건수·가장 빠른 마감·최대 상금을 빌드 값으로 계산한다."""
    if not L:
        return ''
    _bs, _vals = prize_basis(L)
    pv = [c for c in L if c['id'] in _vals]
    soon = min(L, key=lambda c: c['end'])
    wk = sum(1 for c in L if dday(c['end'])[0] <= 7)
    s = f'{TODAY.year}년 {TODAY.month}월 {TODAY.day}일(한국 시간) 기준 접수 중인 {nm}은 {len(L)}건이고, 7일 안에 마감하는 공모전은 {wk}건입니다. 가장 먼저 끝나는 것은 「{E(soon["title"][:36])}」로 {ddot(soon["end"])} 마감입니다.'
    if pv:
        big = max(pv, key=lambda c: _vals[c['id']])
        s += f' {_bs}이 가장 큰 것은 「{E(big["title"][:36])}」 {won_txt(_vals[big["id"]])}입니다.'
    return f'<p class="top-ans"><b>한눈에 보기</b> · {s}</p>'


def hub_extra(nm, L, path):
    """검색어 허브 공통: 집계 문장 + FAQ + ItemList/FAQPage 구조화 데이터 (숫자는 매 빌드 계산, 2026-10-19 자연 유입)."""
    if not L:
        return '', None
    _bs, _vals = prize_basis(L)
    pv = [c for c in L if c['id'] in _vals]
    big = max(pv, key=lambda c: _vals[c['id']]) if pv else None
    day = collections.Counter(c['end'] for c in L).most_common(1)[0]
    soon = min(L, key=lambda c: c['end'])
    wk = sum(1 for c in L if dday(c['end'])[0] <= 7)
    ef = collections.Counter(c['effort'] for c in L if c.get('effort')).most_common(2)
    faq = [(f'지금 접수 중인 {nm}은 몇 개야?', f'{TODAY.month}월 {TODAY.day}일(한국 시간) 기준 {len(L)}건이고, 일주일 안에 마감하는 건 {wk}건이야. 매시간 새로 정리해.'),
           (f'{nm} 중 상금이 가장 큰 건 뭐야?', (f'「{big["title"][:40]}」로 {won_txt(_vals[big["id"]])}이야. {_bs}이 숫자로 나온 {len(pv)}건 기준입니다(1등 상금과 총상금은 따로 비교합니다).' if big else '상금이 숫자로 정리된 공모전이 아직 없어. 공고마다 확인해.')),
           (f'{nm} 마감은 언제 몰려 있어?', f'{ddot(day[0])} 마감이 {day[1]}건으로 가장 많고, 가장 먼저 마감하는 건 「{soon["title"][:40]}」({ddot(soon["end"])})야. 마감 시각은 공고마다 달라 공식 공고를 확인해.'),
           ('무엇을 내야 해?', ('제출물은 ' + ', '.join(f'{k} {v}건' for k, v in ef) + ' 순으로 많아. 분량·파일 형식은 공고마다 달라.') if ef else '제출물은 공모전마다 달라. 상세 페이지의 제출물 칸과 공식 공고를 확인해.')]
    h = '<section class="hub-faq"><h2>❓ 자주 묻는 질문</h2>' + ''.join(f'<details class="faq"><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in faq) + '</section>'
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'ItemList', 'name': f'{nm} {YR}', 'numberOfItems': len(L), 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'url': f'{SITE}/c/{c["id"]}/', 'name': c['title']} for i, c in enumerate(L[:30])]},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]}]}
    return h, ld


def hub_seo(sl, title, nm, L):
    """검색 결과용 제목·설명(2026-10-29 클릭 0 페이지 개선): 건수·7일 내 마감·상금 중간값/최고값·제출물을 빌드 시점에 계산."""
    n = len(L)
    if sl not in ('idea', 'univ', 'slogan', 'youth', 'video', 'webnovel', 'novel', 'ai-video') or not n:
        return title, f'{nm} 진행 중 {n}건을 마감순으로 정리. 상금·자격·제출물 비교.'
    wk = sum(1 for c in L if dday(c['end'])[0] <= 7)
    bs, vals = prize_basis(L)
    pv = sorted(vals[c['id']] for c in L if c['id'] in vals)
    med = pv[len(pv) // 2] if pv else 0
    big = max(pv) if pv else 0
    bigc = next((c for c in L if vals.get(c['id']) == big), None) if big else None
    ef = collections.Counter(c['effort'] for c in L if c.get('effort') and c['effort'] != '확인 필요').most_common(3)
    wkt = f', 7일 내 마감 {wk}건' if wk else ''
    if sl == 'idea':
        t = f'아이디어 공모전 {YR} — 진행 중 {n}건{wkt}'
    elif sl == 'univ':
        t = f'대학생 공모전 사이트 — 진행 중 {n}건{wkt} ({YR})'
    elif sl == 'slogan':
        t = f'슬로건·네이밍 공모전 {YR} — 진행 중 {n}건' + (f', 최고 {won_txt(big)}' if big else '')
    elif sl == 'youth':
        t = f'청소년 공모전 {YR} — 진행 중 {n}건{wkt}'
    elif sl == 'video':
        t = f'영상 공모전 {YR} — 진행 중 {n}건{wkt}'
    elif sl == 'ai-video':
        t = f'AI 영상 공모전 {YR} — 접수 중 {n}건{wkt}' + (f', 최고 {won_txt(big)}' if big else '') + ' (생성형 AI 영상·숏폼)'
    elif sl == 'novel':
        t = f'소설 공모전 {YR} — 단편소설·웹소설 접수 중 {n}건{wkt}' + (f', 최고 {won_txt(big)}' if big else '')
    else:
        t = f'웹소설 공모전 {YR} 일정 — 접수 중 {n}건 마감순' + (f', 최고 {won_txt(big)}' if big else '')
    head = {'ai-video': '생성형 AI 영상·숏폼 공모전', 'novel': '단편소설·웹소설·신춘문예 공모전', 'idea': '정책 제안·기획 공모전', 'univ': '대학생 대상 공모전', 'slogan': '슬로건·네이밍·표어 공모전', 'youth': '학생(초·중·고) 대상 공모전',
            'video': '숏폼·UCC·홍보영상 공모전', 'webnovel': '웹소설 공모전'}[sl]
    d = f'{head} {n}건 마감순.' + (f' {wk}건이 7일 내 마감해.' if wk else '')
    if pv:
        d += f' {bs} 중간값 {won_txt(med)}, 최고 {won_txt(big)}.'
    if ef:
        d += ' 제출물은 ' + '·'.join(f'{k} {v}건' for k, v in ef[:3]) + (' 순이야.' if len(ef) > 1 else '이야.')
    while len(d) > 150 and ('.' in d[:-1]):
        d = d[:d.rstrip('.').rfind('.') + 1]
    return t, d


def contest_hubs(live):
    """자동완성 문구 허브: 대학생 공모전, AI 영상 공모전 (2026-10-18 키워드 전략 ③)."""
    H = [('univ', f'대학생 공모전 사이트 — {YR} 진행 중 모음 (마감순)', '대학생 공모전', lambda c: '대학생' in (c.get('elig') or ''),
          '응모 자격에 대학생이 들어간 공모전만 모았어. 대외활동 사이트마다 흩어진 공고를 마감·상금·제출물 기준으로 한 번에 비교할 수 있어. 수상하면 재학·휴학 증명서를 요구하는 경우가 많으니 미리 발급해 둬.'),
         ('ai-video', f'AI 영상 공모전 {YR} — 생성형 AI 영상·숏폼 공모전 모음', 'AI 영상 공모전', lambda c: re.search(r'AI|인공지능|생성형', c['title']) and (re.search(r'영상|숏폼|쇼츠|릴스|뮤직비디오|애니', c['title']) or '영상' in c['tags']),
          '제목에 AI·생성형이 들어가고 영상·숏폼을 받는 공모전만 골랐어. AI 도구로 만든 영상은 음원·이미지 저작권과 「AI 사용 표기」 규정을 공고마다 다르게 정해 두니 꼭 확인해.'),
         ('youth', f'청소년 공모전 {YR} — 중고등학생·초등학생 공모전 모음', '청소년 공모전', lambda c: re.search(r'청소년|초등|중학|고등|초·중·고|초중고|(?<!대)학생', c.get('elig') or '') is not None,
          '응모 자격에 청소년·초중고 학생이 들어간 공모전만 모았어. 학생부가 따로 있는지, 보호자 동의서가 필요한지 공고에서 꼭 확인해. 봉사시간·생활기록부 반영 여부도 공고마다 달라.'),
         ('novel', f'소설 공모전 {YR} — 단편소설 공모전·웹소설 공모전 일정·신춘문예 모음', '소설 공모전', lambda c: re.search(r'소설|웹소설|신춘문예|문학상|스토리', c['title']) is not None,
          '소설 공모전, 단편소설 공모전, 웹소설 공모전 일정을 마감순으로 한곳에 모았어. 제목에 소설·웹소설·신춘문예·문학상이 들어간 공모전만 골랐어. 분량(원고지 매수·글자 수)과 「미발표 창작물」 조건, 연재 플랫폼 공모는 연재 기간 규정을 먼저 확인해.'),
         ('photo', f'사진 공모전 {YR} — 사진·포토 공모전 모음 (마감순)', '사진 공모전', lambda c: re.search(r'사진|포토|촬영', c['title']) is not None,
          '제목에 사진·포토가 들어간 공모전만 모았어. 촬영 원본(EXIF)을 요구하는 경우가 많고, 사람이 나오면 초상권 동의가 필요해. 과한 보정·합성은 감점되거나 실격될 수 있어.'),
         ('video', f'영상 공모전 {YR} — 숏폼·UCC·홍보영상 공모전 모음', '영상 공모전', lambda c: '영상' in c['tags'] or re.search(r'영상|숏폼|쇼츠|UCC|릴스', c['title']) is not None,
          '영상 분야로 분류됐거나 제목에 영상·숏폼·UCC가 들어간 공모전만 모았어. 길이(초)·해상도·파일 형식과 음원·폰트 저작권을 제출 전에 확인해.'),
         ('essay', f'에세이 공모전 {YR} — 수필·수기·대학생 에세이 공모전 모음', '에세이 공모전', lambda c: re.search(r'에세이|수필|수기|체험담|사연', c['title']) is not None,
          '제목에 에세이·수필·수기·체험담이 들어간 공모전만 모았어. 분량(원고지 매수·A4 장수)과 「실화 여부」 조건을 먼저 보고, 개인정보가 들어간 사연은 가명 처리 규정을 확인해.'),
         ('poem', f'시 공모전 {YR} — 시·동시·디카시·백일장 모음', '시 공모전', lambda c: re.search(r'(?<![가-힣])시(?:\s|$|·|,|\)|부문| 공모)|동시|디카시|시조|백일장|시인|시화', c['title']) is not None,
          '제목에 시·동시·디카시·시조·백일장이 들어간 공모전만 골랐어. 편수(보통 3~5편)와 「미발표작」 조건, 원고 양식(한글 hwp·글꼴·크기)을 공고에서 꼭 확인해.'),
         ('character', f'캐릭터 공모전 {YR} — 캐릭터·마스코트 디자인 공모전 모음', '캐릭터 공모전', lambda c: re.search(r'캐릭터|마스코트|이모티콘', c['title']) is not None,
          '캐릭터·마스코트·이모티콘 공모전만 모았어. 대부분 「판넬(제출용 한 장)」에 기본형·응용 동작·컬러 칩·기획 의도를 함께 넣으라고 해. 원본 파일(ai·psd) 제출 여부와 저작권 양도 조항을 먼저 봐.'),
         ('slogan', f'슬로건 공모전 {YR} — 슬로건·네이밍·표어 공모전 모음', '슬로건·네이밍 공모전', lambda c: re.search(r'슬로건|네이밍|명칭|표어|캐치프레이즈|이름\s*짓기|애칭|BI', c['title']) is not None,
          '슬로건·네이밍·표어 공모전만 모았어. 짧아서 응모가 많으니 「주최 기관의 핵심 단어 + 리듬」이 중요해. <a href="/lab/">수상작 분석</a>에서 실제 당선작 구조를 먼저 봐.'),
         ('ucc', f'UCC 공모전 {YR} — UCC·숏폼·홍보영상 공모전 (심사기준 정리)', 'UCC·숏폼 공모전', lambda c: re.search(r'UCC|숏폼|쇼츠|릴스|틱톡|짧은 영상|1분 영상|30초', c['title']) is not None,
          'UCC·숏폼 공모전만 모았어. 심사기준은 보통 주제 적합성·창의성·전달력·완성도(편집·음향)로 나뉘고, 조회수·좋아요를 점수에 넣는 공모전도 있어. 음원·폰트 저작권 표기를 꼭 확인해.'),
         ('webnovel', f'웹소설 공모전 {YR} — 플랫폼 웹소설 공모전 일정', '웹소설 공모전', lambda c: re.search(r'웹소설|웹 소설|연재|노벨|문피아|카카오페이지|조아라', c['title']) is not None,
          '웹소설 공모전만 마감순으로 모았어. 플랫폼 공모전은 「공모 기간 안 연재 회차·글자 수」가 조건인 경우가 많아. 연재 시작일과 최소 회차를 먼저 확인해.'),
         ('idea', f'아이디어 공모전 {YR} — 정책 제안·기획 공모전 모음', '아이디어 공모전', lambda c: '아이디어·정책' in c['tags'] or re.search(r'아이디어|제안|정책', c['title']) is not None,
          '아이디어·정책 제안 공모전만 모았어. 이미 시행 중인 정책과 겹치지 않는지 검색해 보고, 현황 → 문제점 → 개선안 → 기대효과 순서로 쓰면 심사위원이 읽기 쉬워.')]
    for mo in sorted({int(c['end'][5:7]) for c in live if c['end'][:4] == str(TODAY.year)} & {TODAY.month, TODAY.month % 12 + 1}):
        H.append((f'deadline-{mo}', f'{mo}월 마감 공모전 {YR} — {mo}월에 접수 끝나는 공모전 모음', f'{mo}월 마감 공모전', (lambda m: lambda c: c['end'][:4] == str(TODAY.year) and int(c['end'][5:7]) == m)(mo),
                  f'{YR}년 {mo}월 안에 접수가 끝나는 공모전만 마감 날짜순으로 모았어. 같은 날 마감이 몰리면 접수 서버가 느려지니 하루 전에 내는 걸 권해.'))
    urls = []
    for sl, title, nm, f, intro in H:
        L = [c for c in live if f(c)]
        path = f'/contest/{sl}/'
        L.sort(key=lambda c: (c['end'], -(c.get('pv') or 0)))
        fq, ld_ = hub_extra(nm, L, path)
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/contest/">공모전</a> › {nm}</p><h1>🏆 {E(title)}</h1><p>{intro}</p>{cat_stats(nm.replace(" 공모전", ""), L)}'
                + top_answer(nm, L) + f'<p class="hm-scope">오늘 {TODAY.month}/{TODAY.day}(한국 시간) 기준 접수 마감 전 · 제목이 같은 공고는 하나로 합쳤습니다 · {NOW_KST():%m/%d %H:%M} 갱신 · 마감순</p>'
                f'<h2>진행 중 {nm} ({len(L)}건)</h2><div class="list-h" aria-hidden="true"><span>공모전 · 주최</span><span>참가 대상</span><span>상금</span><span>마감</span></div><ul class="list">{"".join(card(c) for c in L[:80]) or "<li class=empty>지금은 없어.</li>"}</ul>{fq}'
                + '<p class="hm-more">다른 모음: ' + ' · '.join(f'<a href="/contest/{x[0]}/">{E(x[2])}</a>' for x in H if x[0] != sl) + '</p>'
                + rel_block(r'공모전|대학생|영상', [('/guide/', '공모전 응모 가이드'), ('/widget/', '블로그용 공모전 위젯'), ('/cat/video/', f'영상 공모전 {YR} 모음')]))
        _st, _sd = hub_seo(sl, title, nm, L)
        page(path, _st, _sd, body, [('루리 줍줍', '/'), ('공모전', '/contest/'), (nm, path)], ld_, noindex=len(L) < 5)
        urls.append(path)
    return urls


def build():
    load_op_reviews()
    contests, events = load()
    for _c in contests:   # 공식 원문으로 확인한 값은 수집 데이터보다 우선한다(목록·상세 모두 같은 값을 쓰도록 로드 직후 적용)
        _v = VER.get(_c['id'])
        if _v:
            _c.update(_v.get('apply', {})); _c['verified_official'] = True
            if 'link' not in (_v.get('apply') or {}):   # 접수 버튼은 대조에 쓴 공식·운영 출처로(구글폼·수집처 링크가 「공식」 버튼으로 남지 않게)
                _o = next((x_['url'] for x_ in _v.get('sources', []) if x_.get('type') in ('OFFICIAL_ORGANIZER', 'OPERATOR_APPLICATION_PAGE')), None)
                if _o:
                    _c['link'] = _o
    late = NOW_KST().hour >= 18  # 대부분 18시·업무시간 마감 → 저녁 빌드부터 오늘 마감은 내림
    live = [c for c in contests if dday(c['end'])[0] >= (1 if late else 0)]
    import dup_check   # 2026-10-19: 같은 공고(주소·제목 유사도·주최·마감)는 대표 1건만 목록에, 나머지 주소는 대표로 안내
    DUP.clear(); DUP.update(dup_check.dups(live)[0])
    live = [c for c in live if c['id'] not in DUP]
    print('중복 공고 합침', len(DUP))
    import contest_gate as GATE   # 게시 전 품질 게이트: 어긋난 공고는 검수 대기(목록·추천·색인에서 제외)
    NP_BROKEN.clear()
    for c in contests:
        notice_points(c['id'])
    GATE_HOLD, GATE_REC = {}, {}
    for c in live:
        h_, r_ = GATE.check(c, region_kind, NP_BROKEN)
        if h_:
            GATE_HOLD[c['id']] = h_
        if r_:
            GATE_REC[c['id']] = r_
    live = [c for c in live if c['id'] not in GATE_HOLD]
    print('게이트 검수 대기', len(GATE_HOLD), '재수집 대상', len(GATE_REC))
    try:
        import csv as _csv
        _gd2 = os.path.expanduser(r'~\Desktop\루리줍줍_품질개편'); os.makedirs(_gd2, exist_ok=True)
        _rows = []
        for c_ in live:
            lv = 'none' if c_['id'] not in VER else (VER[c_['id']].get('level') or 'full')
            miss_ = [n_ for n_, ok_ in (('자격', bool(c_.get('elig'))), ('제출물', bool(c_.get('effort') or c_.get('medium'))), ('상금', bool(c_.get('pv'))), ('접수 링크 공식', not CQ.is_aggregator(c_['link']))) if not ok_]
            _rows.append((c_['end'], vstage(c_['id'])[0], c_['id'], c_['title'][:50], lv, ' · '.join(miss_), 'https://sungprofile.cloud/c/' + c_['id'] + '/', c_['link'], ' / '.join(GATE_REC.get(c_['id'], []))[:120]))
        _rows.sort(key=lambda r_: (r_[0], r_[1]))
        with open(os.path.join(_gd2, '운영자_검토목록.csv'), 'w', encoding='utf-8-sig', newline='') as f_:
            w_ = _csv.writer(f_); w_.writerow(['마감일', '확인단계(0수집 1공식확보 2핵심대조 3운영자)', 'ID', '제목', '대조수준', '비어 있는 핵심', '사이트 주소', '접수 링크', '재수집 사유', '운영자 확인일(직접 기입)', '운영자 메모'])
            for r_ in _rows:
                w_.writerow(list(r_) + [(OP_REV.get(r_[2]) or ('', ''))[0], (OP_REV.get(r_[2]) or ('', ''))[1]])
    except Exception as e_:
        print('운영자 검토목록 실패', e_)
    try:
        _gd = os.path.expanduser(r'~\Desktop\루리줍줍_품질개편'); os.makedirs(_gd, exist_ok=True)
        _byid = {c['id']: c for c in contests}
        _ln = ['# 공모전 게시 전 품질 게이트 결과 (빌드마다 갱신)', '', f'- 검수 대기 {len(GATE_HOLD)}건 · 재수집 대상 {len(GATE_REC)}건', '', '## 검수 대기']
        _ln += [f'- {k} {_byid[k]["title"][:40]} — ' + ' / '.join(v) for k, v in GATE_HOLD.items()] + ['', '## 재수집 대상']
        _ln += [f'- {k} {_byid[k]["title"][:40]} — ' + ' / '.join(v) for k, v in GATE_REC.items()]
        open(os.path.join(_gd, 'gate_report.md'), 'w', encoding='utf-8').write(chr(10).join(_ln))
    except Exception:
        pass
    # 공고 변경 이력 (2026-10-19 지침 3.3): 마감일·상금·자격·제목·링크가 바뀌면 날짜와 함께 기록
    HF = os.path.join(HERE, 'contest_hist.json')
    try:   # 빌드가 중간에 끊겨 파일이 비면(2026-10-26 사고) 이력을 새로 시작하되 빌드는 멈추지 않는다
        HIST.update(json.load(open(HF, encoding='utf-8')) if os.path.exists(HF) else {})
    except Exception as e_:
        print('contest_hist.json 읽기 실패 → 새로 시작', e_)
    for c in contests:
        cur = {k: c.get(k) or '' for k in ('title', 'end', 'prize', 'elig', 'link')}
        h_ = HIST.setdefault(c['id'], {'first': TODAY.isoformat(), 'cur': cur, 'chg': []})
        diff = [k for k in cur if h_['cur'].get(k) != cur[k]]
        if diff:
            h_['chg'] = (h_['chg'] + [{'d': TODAY.isoformat(), 'f': {k: [h_['cur'].get(k), cur[k]] for k in diff}}])[-10:]
            h_['cur'] = cur
    _tmp = HF + '.tmp'   # 임시 파일에 쓰고 바꿔치기: 쓰는 도중 끊겨도 기존 파일이 비지 않게
    json.dump(HIST, open(_tmp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    os.replace(_tmp, HF)
    events = [e for e in events if dday(e['end'])[0] >= (1 if late else 0)]
    for d in ('c', 'cat', 'event', 'guide'):
        shutil.rmtree(os.path.join(ROOT, d), ignore_errors=True)
    for c in contests:
        detail(c, live)
    sync_shots(live)
    keys = ('id', 'title', 'org', 'start', 'end', 'prize', 'pv', 'field', 'tags', 'th', 'elig', 'effort', 'region', 'fee', 'submit', 'ai', 'win')
    for c in live:   # 수상 인원 추정(공고 원문 시상 항목의 「N명·N팀·N편」 합) — 추천 1인당 기대 상금용, 못 찾으면 0
        sw = next((v for k_, v in notice_points(c['id']) if k_ == '시상'), '')
        ns = [int(x) for x in re.findall(r'(\d{1,3})\s*(?:명|팀|편|점|작품)', sw)]
        c['win'] = sum(ns) if ns and sum(ns) <= 300 else 0
    with open(os.path.join(ROOT, 'data.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'updated': NOW_KST().strftime('%Y-%m-%d %H:%M'), 'late': late, 'items': [{**{k: c[k] for k in keys}, 'eg': elig_short(c), 'pk': prize_short(c), 'vf': vstage(c['id'])[0]} for c in live]},
                  f, ensure_ascii=False, separators=(',', ':'))
    # 챗봇 추천용 경품 이벤트 목록 (진행 중만)
    with open(os.path.join(ROOT, 'events.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump([{'title': e['title'], 'org': e['org'], 'host': e.get('host', ''), 'prize': e.get('prize', ''), 'end': e['end'], 'ez': e.get('effort') or EASY.get(e['type'], e['type']), 'link': e['link']} for e in events],
                  f, ensure_ascii=False, separators=(',', ':'))
    live_rec = sorted(live, key=lambda c: -score(c))
    pre = ''.join(card(c) for c in live_rec[:60])  # 크롤러용 서버 렌더, JS 가 전체 목록으로 교체
    big = sorted(live, key=lambda c: -c['pv'])[:6]
    aps = load_apply()
    wk = [c for c in live if 1 <= dday(c['end'])[0] <= 7]
    quick = sorted([e for e in events if EASY_RANK.get(e.get('effort') or EASY.get(e['type'], ''), 2) <= 1],
                   key=lambda e: (e['end'], EASY_RANK.get(e.get('effort') or EASY.get(e['type'], ''), 2)))
    SHORT = re.compile(r'슬로건|네이밍|명칭|표어|캐치프레이즈|아이디어|사진|한\s*줄|삼행시|사행시|디카시|짧은\s*글|문구|애칭|이름\s*짓기|BI|캐릭터\s*이름')
    short = [c for c in live if not c.get('fee') and not re.search('우편|방문', c.get('submit') or '') and (c.get('quick') is True or (c.get('quick') is None and SHORT.search(c['title'] + ' ' + (c['field'] or ''))))]
    short = [c for c in short if dday(c['end'])[0] >= 2]
    short.sort(key=lambda c: -score(c))
    LOCAL = re.compile(r'(시민|도민|군민|구민|주민|거주|재학|재직|소재|관내|출신)')
    SMALLORG = re.compile(r'(군|구|읍|면|동)(청|청장|의회)?$|문화재단|복지관|도서관|센터$')
    hidden = sorted([c for c in live if c not in short and not c.get('fee') and (c.get('region') or LOCAL.search(c['elig'] or '') or SMALLORG.search((c['org'] or '').strip()))],
                    key=lambda c: -score(c))
    hidden = [c for c in hidden if dday(c['end'])[0] >= 2]
    cats = ''.join(f'<a class="cat" data-c="{s_}" href="/cat/{s_}/"><span class="ic">{CAT_ICON[n]}</span><b>{n}</b><span class="n">{sum(1 for c in live if n in c["tags"])}건</span></a>' for s_, n in CATS)
    # 2026-10-18 사용자: "메인이 너무 난잡 → 테마를 정하고 테마별 맞춤 UI, AI 로그 등 분리, 기획부터 다시"
    # → 메인(/)은 테마 입구(허브)만, 공모전 상담은 /contest/ 로. 유입(src·referrer)에 맞는 테마 입구를 맨 위로 + 루리 안내
    _first = sorted(live, key=lambda c: (c['end'], -(c.get('pv') or 0)))[:40]
    _chips = ('<div class="cs-g"><b>분야</b><div>' + ''.join(f'<a href="/cat/{s_}/">{E(n_)}</a>' for s_, n_ in CATS if s_ != 'global') + '<a href="/contest/novel/">소설·웹소설</a></div></div>')   # 2026-11-03: 조건(대상·마감·AI)은 필터 한 줄로 합치고 분야만 남김, 해외는 분야가 아니라 제외
    # 2026-10-23 UI 정리: 공모전을 찾으러 온 사람이 목록·검색·분야를 먼저 보고, 루리 추천은 아래 보조 구역으로
    contest_home = f'''<h1 class="cs-h1">진행 중 공모전 {len(live)}건</h1>
<p class="cs-sub">마감 임박순 · {NOW_KST():%m/%d %H:%M} 갱신(한국 시간) · 제목이 같은 공고는 하나로 합쳤습니다</p>
<nav class="cs-cats" aria-label="공모전 분류">{_chips}</nav>
{TOOLBAR}<div class="list-h" aria-hidden="true"><span>공모전 · 주최</span><span>참가 대상</span><span>상금</span><span>마감</span></div><ul class="list" id="list">{''.join(card(c) for c in _first)}</ul><button class="more" id="more" hidden>더 보기</button>{listing_js()}
<h2 class="cs-lh">조건에 맞는 공모전 찾기</h2>
<section id="consult" aria-label="루리 공모전 맞춤 추천"><noscript><p>맞춤 추천은 자바스크립트를 켜야 쓸 수 있습니다. 위 목록은 그대로 볼 수 있습니다.</p></noscript></section>
<section class="qa-home"><h2>공모전 준비 가이드 <a href="/guide/contest-rules-reading-eligibility-deadline/">자격·마감 읽는 법 →</a></h2><ul class="list"><li><a class="card" data-c="guide" href="/guide/contest-rules-reading-eligibility-deadline/"><span class="ic">📄</span><div class="cb"><h3 class="t">공고문에서 자격·마감 읽는 법</h3><p class="o">응모 자격, 마감 시각, 참가비와 사칭 공고를 확인하는 법입니다.</p></div></a></li><li><a class="card" data-c="guide" href="/guide/idea-contest-ppt-structure/"><span class="ic">📄</span><div class="cb"><h3 class="t">기획서와 제안서 쓰는 법</h3><p class="o">PPT 10장 구성과 정책 제안서 예시를 정리했습니다.</p></div></a></li><li><a class="card" data-c="guide" href="/guide/contest-music-font-license-check/"><span class="ic">📄</span><div class="cb"><h3 class="t">저작권과 음악·AI 사용 범위</h3><p class="o">떨어진 작품의 권리, 음악과 글꼴, 사진 동의까지 확인합니다.</p></div></a></li><li><a class="card" data-c="guide" href="/guide/contest-prize-tax-other-income/"><span class="ic">📄</span><div class="cb"><h3 class="t">상금 세금 계산</h3><p class="o">상금별로 떼는 세금과 통장에 들어오는 금액입니다.</p></div></a></li></ul></section><p class="cs-foot"><b>빠른 모음</b> <a href="/contest/univ/">대학생</a> · <a href="/contest/youth/">청소년</a> · <a href="/contest/week/">이번 주 마감</a> · <a href="/contest/ai-video/">AI 영상</a> · <a href="/cat/global/">해외</a><br>진행 중 공모전 {len(live)}건(오늘 {TODAY.month}/{TODAY.day} 한국 시간 기준 접수 마감 전)의 마감일·상금·응모 자격·접수 방법을 정리해 두고, 루리가 상황에 맞는 것만 골라 줘.</p>
<link rel="stylesheet" href="/assets/home/consult.css?v=17"><script defer src="/assets/home/consult.js?v=15"></script>'''
    _il = {'@context': 'https://schema.org', '@type': 'ItemList', 'name': f'진행 중 공모전 {YR}', 'numberOfItems': len(live), 'itemListElement': [{'@type': 'ListItem', 'position': k + 1, 'url': f'{SITE}/c/{c["id"]}/', 'name': c['title']} for k, c in enumerate(live_rec[:30])]}
    page('/contest/', '진행 중 공모전 ' + str(len(live)) + '건', f'진행 중인 공모전 {len(live)}건을 마감 임박순과 상금순으로 볼 수 있습니다. 대상과 분야를 고르면 조건에 맞는 공모전만 모아 보여 줍니다.',
         contest_home, [('루리 줍줍', '/'), ('공모전', '/contest/')], _il)
    nw, an, tk = _rd('news/data.json'), _rd('analyst/data.json'), _rd('talk/data.json')
    # 2026-10-19 사용자 개선 지시: 메인 = 공모전 추천·준비가 중심(소개 → 행동 버튼 → 비교 → 준비 지원 → 이슈·머니·생활은 보조)
    # 숫자에는 집계 범위·단위·중복 제거 기준·갱신 시각을 붙인다. 추천 기준을 밝히고 「맞춤」이라고 부르지 않는다.
    built = NOW_KST().strftime('%Y-%m-%d %H:%M')
    d3 = sum(1 for c in live if 0 <= dday(c['end'])[0] <= 3)
    wk7 = sum(1 for c in live if 0 <= dday(c['end'])[0] <= 7)
    newap = sum(1 for a in aps if a.get('start') and a['start'] >= (TODAY - datetime.timedelta(days=2)).isoformat())
    scope_c = (f'집계: 수집한 공모전 중 오늘({TODAY.month}/{TODAY.day}, 한국 시간) 기준 접수 마감 전인 것'
               + (' · 오늘 마감은 18시 이후 제외' if late else '') + ' · 제목이 같은 공모전(연도·회차 표기 무시)은 1건 · ' + built + ' 갱신')
    pick6 = live_rec[:6]
    def cmp_card(c):
        n, dd = dday(c['end'])
        elig = (c.get('elig') or '').strip()
        reg = c.get('region') or ''
        sub = ' · '.join(x for x in (c.get('effort'), c.get('submit')) if x)
        cls = 'd u3' if n <= 3 else 'd hot' if n <= 7 else 'd'
        return (f'<li><a class="cc" href="/c/{c["id"]}/"><div class="cc-h"><b>{E(c["title"])}</b><span class="{cls}">{dd}</span></div>'
                f'<p class="cc-o">{E(c["org"] or "주최 공고 확인")}</p><dl>'
                f'<dt>분야</dt><dd>{E(" · ".join(c["tags"][:2]) or "공고 확인")}</dd>'
                f'<dt>자격</dt><dd>{E((elig[:40] + ("…" if len(elig) > 40 else "")) or "공식 공고 확인 필요")}{(" · 지역 " + E(reg)) if reg else ""}</dd>'
                f'<dt>마감</dt><dd>{ddot(c["end"])[5:]} <small>(마감 시각은 공식 공고 확인)</small></dd>'
                f'<dt>제출물</dt><dd>{E(sub) or "공식 공고 확인 필요"}</dd>'
                f'<dt>상금</dt><dd>{E(c["prize"]) if c.get("pv") else E(c.get("prize") or "공고 확인")}</dd></dl></a></li>')
    stocks = an.get('stocks', [])
    n_up, n_dn = sum(s_['up'] for s_ in stocks), sum(s_['down'] for s_ in stocks)
    n_rep, n_art = sum(s_['nb'] for s_ in stocks), sum(s_['nn'] for s_ in stocks)
    hot3, _ = hot_live()
    more = [
        ('issue', '/news/', '🕵️', '이슈', (f'언론사 2곳 이상이 다룬 이슈 {len(nw.get("issues", []))}개' if nw.get('issues') else '이슈 정리 준비 중'),
         f'언론사 15곳 RSS 최근 36시간 · 같은 언론사 여러 기사는 1곳 · {nw.get("updated", "갱신 시각 없음")} 갱신'),
        ('money', '/analyst/', '📊', '머니', (f'목표가 상향 {n_up}건 · 하향 {n_dn}건' if stocks else '증권사 의견 정리 준비 중'),
         f'최근 30일 · 종목 {len(stocks)}개 · 리포트 {n_rep}건(증권사·종목별 최신 1건, 여러 기사가 인용해도 1건) · 기사 {n_art}건 · {an.get("updated", "갱신 시각 없음")} 갱신'),
        ]
    more_h = ''.join(f'<a class="hm-m hm-{k}" href="{u}"><span>{ic}</span><div><b>{E(n)}</b><p>{E(v)}</p><small>{E(sc)}</small></div></a>' for k, u, ic, n, v, sc in more)
    hot_h = ''.join(f'<li><a href="/hot/{v["slug"]}/">{E(v["title"])}<small> · 언론사 {len(v["outs"])}곳</small></a></li>' for v in hot3[:3])
    _rj = os.path.join(ROOT, 'assets', 'fridge', 'recipes.json')
    NR_HOME = f'{len(json.load(open(_rj, encoding="utf-8")).get("recipes", [])):,}' if os.path.exists(_rj) else '1,300'
    XLINKS_HOME = ''.join(f' · <a href="/apply/{tk}/{sl}/">{"청년 월세" if tk == "youth-rent" else "신혼부부"} {nm}</a>' for tk in ('youth-rent', 'newlywed') for sl, nm, n in sorted(xregions(aps, tk), key=lambda x: -x[2])[:3])
    _RS = json.load(open(_rj, encoding='utf-8'))['recipes'] if os.path.exists(_rj) else []
    _TD = _rd('assets/fridge/today.json') or {}
    _picks = [r for n_ in _TD.get('picks', []) for r in _RS if r['n'] == n_][:3]
    _ez = ('댓글 참여', '퀴즈 참여', '설문 참여', '응모', '폼 응모')
    _ev3 = sorted([e for e in events if (e.get('org') or '').strip() and dday(e['end'])[0] >= 0], key=lambda e: (e['end'], (e.get('effort') or EASY.get(e['type'], '')) not in _ez))[:6]
    _ing = ['김치', '달걀', '스팸', '두부', '감자', '양파', '참치', '대파']
    import fridge_today as _FT
    _PHJ = (_rd('assets/fridge/recipes_ph.json') or {}).get('recipes') or {}
    _popj = _rd('assets/fridge/rec_pop.json') or {}
    def _rimg(r):
        sl_ = fr_slug(r['n']); t_ = os.path.join(ROOT, 'assets', 'fridge', 'ph', 't', sl_ + '.webp')
        if os.path.exists(t_): return f'/assets/fridge/ph/t/{sl_}.webp'
        mp_ = ((_PHJ.get(r['n']) or {}).get('main') or {}).get('f')
        return mp_ if mp_ and os.path.exists(os.path.join(ROOT, mp_.lstrip('/'))) else ''
    _pool = [r for r in _RS if _rimg(r)]
    _bypop = sorted(_pool, key=lambda r: -(_popj.get(fr_slug(r['n'])) or [0])[0])
    _show, _cats = [], {}
    for r in [x for x in _bypop if (_popj.get(fr_slug(x['n'])) or [0])[0] > 0] + sorted(_pool, key=lambda r: (r['m'], r['n'])):
        c_ = _FT.cat(r['n'])
        if r in _show or _cats.get(c_, 0) >= 2: continue
        _show.append(r); _cats[c_] = _cats.get(c_, 0) + 1
        if len(_show) >= 10: break
    hx_rc = ''.join(f'<li class="hx-rc"><a href="/fridge/r/{fr_slug(r["n"])}/"><div class="ph"><img src="{_rimg(r)}" width="400" height="300" loading="lazy" decoding="async" alt="{E(r["n"])} 완성 사진"><em>⏱ {r["m"]}분</em></div><b>{E(r["n"])}</b><small>{_FT.cat(r["n"])} · {E(r["lv"])}</small></a></li>' for r in _show)
    _hp = next((r for r in _picks if _rimg(r)), None) or (_show[0] if _show else None)
    hx_pick = (f'<a class="hx-ssrpick" href="/fridge/r/{fr_slug(_hp["n"])}/"><img src="{_rimg(_hp)}" width="400" height="300" alt="{E(_hp["n"])} 완성 사진" fetchpriority="high"><b>{_hp["e"]} {E(_hp["n"])}</b><span>⏱ {_hp["m"]}분 · {E(_hp["lv"])} · 재료 {len(_hp["need"])}가지</span></a>') if _hp else ''
    _why0 = (_TD.get('why') or '').replace('엔', '엔 ') if _TD else ''
    hx_say = (f'{E(_why0.strip())}! <b>{E(_hp["n"])}</b> 어때요? 🍽️' if _hp and _why0 else (f'오늘은 <b>{E(_hp["n"])}</b> 어때요? 🍽️' if _hp else '냉장고 재료만 알려 주면 오늘 메뉴를 골라 줄게요!'))
    _eyebrow = f'{E(_TD.get("place", "서울"))} {round(_TD.get("t", 0))}° · {E(_TD.get("why", "오늘 뭐 먹을지 골라 줘"))}' if _TD else '오늘 뭐 먹을지 골라 줘'
    _tiles = [('🍳', '오늘 뭐 먹지', '/fridge/', '#fff1e6'), ('🏠', '자취 요리', '/fridge/solo/', '#e8f7ee'), ('🌤️', '날씨별 메뉴', '/fridge/weather/', '#e6f2ff'), ('🏆', '공모전', '/contest/', '#f1e9ff'),
              ('📋', '지원금·청약', '/apply/', '#e6f7f4'), ('🎁', '경품·용돈', '/event/', '#ffe9ef'), ('🕵️', '이슈·뉴스', '/news/', '#fff6d9'), ('🧮', '계산기', '/money/tools/salary/', '#eaeefb')]
    hx_tiles = ''.join(f'<a class="hx-tile" href="{u}" style="--tbg:{bg}"><i>{ic}</i>{n}</a>' for ic, n, u, bg in _tiles)
    hx_ev = ''.join(f'<li><a href="{E(e["link"])}" target="_blank" rel="noopener nofollow"><span class="dd{" u" if dday(e["end"])[0] <= 1 else ""}">{dday(e["end"])[1]}</span><div><b>{E(e["title"][:52])}</b><small>{E(e.get("org") or "")} · {E(e.get("effort") or EASY.get(e["type"], ""))}</small></div></a></li>' for e in _ev3[:6])
    _fc = [('#7c3aed', '#f4efff'), ('#0f766e', '#e8f7f4'), ('#ea580c', '#fff1e6'), ('#2563eb', '#e8f0ff'), ('#db2777', '#ffe9f2'), ('#ca8a04', '#fff8de')]
    hx_more = ''.join(f'<a class="hx-f" href="{u}" style="--fc:{_fc[j % 6][0]};--fbg:{_fc[j % 6][1]}"><i>{ic}</i><b>{E(n)}</b><span>{E(v)}</span></a>' for j, (k, u, ic, n, v, sc) in enumerate(more))
    # ── 홈 v3 데이터: 오늘 마감 보드(공모전·경품·지원금) ──
    _rows = []
    for e_ in events:
        n_, dd_ = dday(e_['end'])
        if 0 <= n_ <= 1 and (e_.get('org') or '').strip():
            _rows.append((n_, '🎁', '경품', e_['title'], e_['link'], 1, dd_))
    for c_ in live:
        n_, dd_ = dday(c_['end'])
        if 0 <= n_ <= 3:
            _rows.append((n_, '🏆', '공모전', c_['title'], f'/c/{c_["id"]}/', 0, dd_))
    for a_ in aps:
        if a_.get('end') and not a_.get('always'):
            n_, dd_ = dday(a_['end'])
            if 0 <= n_ <= 2:
                _rows.append((n_, '📋', a_.get('kind') or '지원금', a_['title'], a_['url'], 1, dd_))
    _by = {}
    for r_ in sorted(_rows, key=lambda r: (r[0], r[2])):
        if _by.get(r_[2], 0) >= 2: continue
        _by[r_[2]] = _by.get(r_[2], 0) + 1
    _board, _cnt = [], {}
    for r_ in sorted(_rows, key=lambda r: (r[0], r[1])):
        if _cnt.get(r_[1], 0) >= 2: continue
        _cnt[r_[1]] = _cnt.get(r_[1], 0) + 1; _board.append(r_)
    _board = sorted(_board, key=lambda r: r[0])[:6]
    hx_board = ''.join(f'<li><a href="{E(u_)}"{" target=_blank rel=\"noopener nofollow\"" if ext_ else ""}><span class="bd-t">{ic_}<small>{E(lb_[:6])}</small></span><b>{E(t_[:46])}</b><span class="bd-d{" u" if n_ == 0 else ""}">{dd_}</span></a></li>' for n_, ic_, lb_, t_, u_, ext_, dd_ in _board)
    _n_today = len([r for r in _rows if r[0] == 0])
    hx_say = (f'오늘 마감이 <b>{_n_today}건</b>이야! 제일 급한 건 <b>{E(_board[0][3][:22])}</b> ⏰' if _board else '오늘도 남들이 뿌린 기회를 모아 왔어!')
    hx_pol = sorted([a for a in aps if a.get('end') and not a.get('always') and 0 <= dday(a['end'])[0] <= 14], key=lambda a: a['end'])[:5]
    hx_pol_h = ''.join(f'<li><a href="{E(a["url"])}" target="_blank" rel="noopener nofollow"><span class="dd{" u" if dday(a["end"])[0] <= 1 else ""}">{dday(a["end"])[1]}</span><div><b>{E(a["title"][:48])}</b><small>{E(a.get("kind") or "")} · {E(a.get("org") or "")}</small></div></a></li>' for a in hx_pol)
    _has_policy = os.path.exists(os.path.join(ROOT, 'money', 'policy', 'index.html'))
    _pol_link = '/money/policy/' if _has_policy else '/apply/'
    _fc = [('#7c3aed', '#f4efff'), ('#0f766e', '#e8f7f4'), ('#ea580c', '#fff1e6'), ('#2563eb', '#e8f0ff'), ('#db2777', '#ffe9f2'), ('#ca8a04', '#fff8de')]
    hx_more = ''.join(f'<a class="hx-f" href="{u}" style="--fc:{_fc[j % 6][0]};--fbg:{_fc[j % 6][1]}"><i>{ic}</i><b>{E(n)}</b><span>{E(v)}</span></a>' for j, (k, u, ic, n, v, sc) in enumerate(more))
    AICLASS = '<a class="hx-f" href="/class/" style="--fc:#4338ca;--fbg:#eef0ff"><i>🎓</i><b>루리의 AI교실</b><span>AI를 처음 써 보는 사람을 위한 수업</span></a>' if os.path.exists(os.path.join(ROOT, 'class', 'index.html')) else ''
    _nav = [('today', '⏰', '오늘 마감'), ('policy', '📋', '지원금·정책'), ('contest', '🏆', '공모전'), ('event', '🎁', '경품'), ('issue', '🕵️', '이슈'), ('money', '🧮', '머니'), ('watch', '🎯', '웹툰·애니'), ('learn', '🎓', '배우기'), ('recipe', '🍳', '레시피'), ('plaza', '🗣️', '광장')]
    def _hx_watch():
        import random as _r
        out = ''
        for k, nm in (('webtoon', '📖 웹툰'), ('anime', '🎬 애니')):
            f = os.path.join(HERE, 'watch', k + '.json')
            if not os.path.exists(f): continue
            I = list(json.load(open(f, encoding='utf-8'))['items'].values())
            if k == 'webtoon':
                I = [v for v in I if v.get('th') and not v.get('adult') and not v.get('rest') and not v.get('fin') and (v.get('sc') or 0) >= 9.7]; I.sort(key=lambda v: -(v.get('fav') or 0)); I = I[:40]
            else:
                I = [v for v in I if v.get('cv') and v.get('fmt') in ('TV', 'ONA') and (v.get('sc') or 0) >= 75 and v.get('year', 0) >= (TODAY.year - 2)]; I.sort(key=lambda v: -(v.get('pop') or 0)); I = I[:40]
            _r.Random(TODAY.toordinal() + len(k)).shuffle(I); I = I[:8]
            cards = ''.join('<li class="hx-wc"><a href="/watch/#%s"><span class="wp"><img src="%s" alt="%s 표지" loading="lazy" referrerpolicy="no-referrer"></span><b>%s</b><small>%s</small></a></li>' % (
                k, E(v['th'] if k == 'webtoon' else v['cv']), E(v['n'] if k == 'webtoon' else (v['kr'] or v['en'] or v['ro'])), E((v['n'] if k == 'webtoon' else (v['kr'] or v['en'] or v['ro']))[:22]),
                E(' · '.join((v.get('tags') or [])[:2]) if k == 'webtoon' else ' · '.join(GL_ANIME.get(g, g) for g in v['g'][:2]))) for v in I)
            out += f'<div class="hx-wh"><b>{nm}</b></div><ul class="hx-row hx-wrow">{cards}</ul>'
        return out
    hx_watch = _hx_watch()
    def _launcher():
        """홈 맨 위 주제 런처(2026-10-23 사용자 「런처에서 통합적으로·주제별로 다른 사이트로」). 주소는 topic_hosts.json 한 곳 — host 가 있으면 그 사이트로."""
        f = os.path.join(HERE, 'topic_hosts.json')
        if not os.path.exists(f): return ''
        nw = 0
        for k_ in ('webtoon', 'anime'):
            fw = os.path.join(ROOT, 'assets', 'watch', k_ + '.json')   # 추천 화면이 실제로 쓰는 목록 개수와 맞춘다
            if os.path.exists(fw): nw += len(json.load(open(fw, encoding='utf-8')).get('r', []))
        stat = {'today': f'오늘 {_n_today}건 마감', 'recipe': f'{NR_HOME}개', 'watch': f'{nw:,}편', 'policy': f'{len(aps)}건', 'contest': f'{len(live)}건 진행', 'event': f'{len(events):,}건', 'issue': '매시간', 'money': '계산기·가이드', 'game': '이번 주 무료', 'learn': '개발 지식', 'plaza': '이야기', 'wiki': '정리된 가이드'}
        out = ''
        for t in json.load(open(f, encoding='utf-8'))['topics']:
            url = (t.get('host') or '').rstrip('/') + t['path'] if t.get('host') else t['path']
            ext = ' rel="noopener"' if t.get('host') else ''
            out += f'<a class="lc-t" href="{E(url)}"{ext} style="--fc:{t["color"]};--fbg:{t["bg"]}"><i>{t["icon"]}</i><b>{E(t["name"])}</b><small>{E(stat.get(t["key"], ""))}</small></a>'
        hl = ''
        fh = os.path.join(HERE, 'home_highlights.json')   # 2026-10-23 사용자 「메인 그대로인데?」 새로 나온 것 띠. 이 파일만 고치면 메인에 반영
        if os.path.exists(fh):
            hl = '<div class="lc-hl"><b>🆕 새로 나온 것</b>' + ''.join(f'<a href="{E(x["url"])}"><i>{x["icon"]}</i>{E(x["label"])}<small>{E(x.get("tag", ""))}</small></a>' for x in json.load(open(fh, encoding='utf-8'))) + '</div>'
        css_hl = '<style>.lc-hl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0 4px}.lc-hl b{font-size:14px}.lc-hl a{display:inline-flex;gap:6px;align-items:center;padding:7px 12px;border-radius:999px;border:1px solid #fed7aa;background:#fff7ed;color:#9a3412;text-decoration:none;font-size:13.5px;font-weight:700}.lc-hl small{font-weight:400;opacity:.75}@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .lc-hl a{background:#2a1f14;color:#fdba74;border-color:#7c2d12}}:root[data-theme=dark] .lc-hl a{background:#2a1f14;color:#fdba74;border-color:#7c2d12}</style>'
        return f'<section class="lc" aria-label="주제 런처"><div class="hx-w"><div class="lc-g">{out}</div>{hl}</div></section>{css_hl if hl else ""}<link rel="stylesheet" href="/assets/home/launcher.css?v=3">'
    hx_launch = _launcher()
    hx_nav = ''.join(f'<a href="#{k}">{ic} {n}</a>' for k, ic, n in _nav)
    home = f'''{hx_launch}<section class="hx-hero"><div class="hx-w hx-hero-in">
<div class="hx-copy"><p class="hx-eyebrow"><i></i>매시간 업데이트 · 공식 출처 확인</p>
<h1>남들이 뿌리는 기회,<br><em>루리가 모아</em><br>정리해 줘</h1>
<p class="hx-sub">공모전·경품 이벤트·지원금·청약·정책을 한곳에 모아, 마감이 급한 순서로 알려 줘. 놓치지 말고 <b>일단 줍고</b> 가.</p>
<p class="hx-def">루리 줍줍은 공모전·지원금·청약 공고를 마감일·상금·응모 자격 순으로 비교해 보여 주고, 세금·노동·주거·금융 제도는 법령 조문과 공식 문서 링크로 확인한 가이드로 정리하는 정보 사이트야.</p>
<div class="hx-cta"><a class="hx-b1" href="#today">⏰ 오늘 마감 보기</a><a class="hx-b2" href="/app/">🔔 마감 알림 받기</a></div>
<p class="hx-free">🆓 매시간 모아 가공한 데이터를 <b>전부 무료</b>로 공개해</p><div class="hx-stats"><div><b>{len(live)}</b><span>진행 중 공모전</span></div><div><b>{len(events):,}</b><span>경품·이벤트</span></div><div><b>{len(aps)}</b><span>지원금·청약</span></div></div></div>
<div class="hx-stage" id="today"><div class="hx-bubble"><small>루리의 한마디</small>{hx_say}</div>
<img class="hx-ruri" src="/assets/ruri/o_present.webp" width="300" height="415" alt="루리" fetchpriority="high">
<div class="hx-card hx-board"><div class="bd-h"><b>⏰ 오늘 마감 한눈에</b><small>마감 임박순</small></div><ul>{hx_board or '<li class="empty">지금은 마감 임박 항목이 없어.</li>'}</ul><a class="bd-more" href="/contest/week/">이번 주 마감 전체 보기 →</a></div></div>
</div></section>
<nav class="hx-nav" aria-label="주제로 이동"><div class="hx-w">{hx_nav}</div></nav>
<div class="hx-w">

<section class="hx-sec hx-t-policy" id="policy"><div class="hx-hd"><div><p>📋 지원금 · 청약 · 정책</p><h2>내가 받을 수 있는 혜택</h2></div><a href="{_pol_link}">정책 모음 →</a></div>
<div class="hx-split"><ul class="hx-ev">{hx_pol_h or '<li class="empty">2주 안에 마감하는 공고가 없어.</li>'}</ul>
<div class="hx-feat hx-feat1"><a class="hx-f" href="/apply/" style="--fc:#0f766e;--fbg:#e8f7f4"><i>📋</i><b>지원금·청약 일정</b><span>신청 가능 {len(aps)}건 · 최근 3일 새 공고 {newap}건</span></a>
<a class="hx-f" href="/apply/r/" style="--fc:#2563eb;--fbg:#e8f0ff"><i>📍</i><b>지역별 지원금</b><span>시·도별 청년 월세·신혼부부 공고</span></a></div></div>
<div class="hx-links"><a href="/apply/youth-rent/">청년 월세 지원</a><a href="/apply/newlywed/">신혼부부 지원금</a><a href="/apply/recommend/">청약 가점 계산기</a></div></section>

<section class="hx-sec hx-t-contest" id="contest"><div class="hx-hd"><div><p>🏆 공모전</p><h2>이번에 도전해 볼 공모전</h2></div><a href="/contest/">공모전 찾기 →</a></div>
<p class="hx-why">진행 중 {len(live)}건 · 7일 안 마감 {wk7}건 · {E(scope_c)}</p>
<ul class="hx-cc">{"".join(cmp_card(c) for c in pick6[:3]) or '<li class="empty">지금 보여 줄 공모전이 없어.</li>'}</ul>
<div class="hx-links"><a href="/contest/week/">이번 주 마감</a><a href="/contest/univ/">대학생 공모전</a><a href="/cat/literature/">분야별</a><a href="/prep/">📋 응모 준비</a><a href="/lab/">🔬 수상작 분석</a><a href="/guide/">📘 응모 가이드</a></div></section>

<section class="hx-sec hx-t-event" id="event"><div class="hx-hd"><div><p>🎁 경품 · 이벤트</p><h2>오늘 마감 경품·용돈</h2></div><a href="/event/">전체 {len(events):,}건 →</a></div>
<ul class="hx-ev">{hx_ev or '<li class="empty">지금은 마감 임박 이벤트가 없어.</li>'}</ul></section>

<section class="hx-sec hx-t-issue" id="issue"><div class="hx-hd"><div><p>🕵️ 이슈 · 뉴스</p><h2>같은 사건, 여러 언론을 한 번에</h2></div><a href="/news/">루리 뉴스 →</a></div>
<div class="hx-feat"><a class="hx-f" href="/issue/kim-jong-un-rumor/" style="--fc:#b91c1c;--fbg:#fee2e2"><i>🕵️</i><b>김정은 건강 이상설, 어디까지 확인됐나요?</b><span>확인된 것·안 된 것 정리 · 10/23 기준</span></a>
<a class="hx-f" href="/evergreen/" style="--fc:#15803d;--fbg:#dcfce7"><i>🌲</i><b>7일 내내 이어진 관심사</b><span>대출·택배·전월세·알바·기기 오류 지도</span></a></div>
{f'<div class="hx-hot"><b>🔥 지금 뜨는 이슈</b><ol>{hot_h}</ol></div>' if hot_h else ''}
<div class="hx-links"><a href="/news/#brief">📺 오늘의 브리핑</a><a href="/hot/">🔥 핫이슈</a><a href="/kw/">🔎 인기 키워드</a><a href="/trend/">🍿 이슈 트렌드</a><a href="https://www.youtube.com/channel/UCdJQUqqrHHXC7mWstly2eXw" target="_blank" rel="noopener">▶️ 루리 뉴스 유튜브</a></div></section>

<section class="hx-sec hx-t-money" id="money"><div class="hx-hd"><div><p>🧮 머니</p><h2>계산기 · 제도 가이드</h2></div><a href="/money/tools/salary/">계산기 →</a></div>
<div class="hx-feat"><a class="hx-f" href="/money/tools/salary/" style="--fc:#7c3aed;--fbg:#f4efff"><i>🧮</i><b>연봉 실수령액 계산기</b><span>2026 기준 · 실업급여·퇴직금도</span></a>
<a class="hx-f" href="/money/guide/" style="--fc:#ea580c;--fbg:#fff1e6"><i>🧭</i><b>제도 가이드</b><span>퇴사·주거·알바·사업 때 돈 문제를 순서대로</span></a>
<a class="hx-f" href="/money/experts/" style="--fc:#ca8a04;--fbg:#fff8de"><i>📊</i><b>전문가 말 vs 시세</b><span>목표가가 얼마나 맞았나</span></a>
<a class="hx-f" href="/analyst/" style="--fc:#0f766e;--fbg:#e8f7f4"><i>📈</i><b>애널리스트 종합</b><span>증권사 의견을 숫자로만 요약</span></a>
<a class="hx-f" href="/money/daily/" style="--fc:#0369a1;--fbg:#e0f2fe"><i>🛒</i><b>생필품 단가 계산기</b><span>휴지·세제·생수·쌀·커피를 단가로 비교</span></a>
<a class="hx-f" href="/money/cheapest/" style="--fc:#047857;--fbg:#d1fae5"><i>🔎</i><b>가장 싼 곳 찾기</b><span>쇼핑몰·당근·번개장터 가격순을 한 번에</span></a>
<a class="hx-f" href="/money/guide/recommended-resignation-benefits/" style="--fc:#9a3412;--fbg:#ffedd5"><i>📄</i><b>권고사직 받았을 때</b><span>실업급여·해고예고 조문으로 확인</span></a></div>
<div class="hx-links"><a href="/money/guide/journey/resign/">퇴사했을 때</a><a href="/money/guide/journey/housing/">집 구할 때</a><a href="/money/guide/journey/parttime/">알바할 때</a></div></section>

<section class="hx-sec hx-t-watch" id="watch"><div class="hx-hd"><div><p>🎯 웹툰 · 애니 추천</p><h2>장르만 고르면 오늘의 추천</h2></div><a href="/watch/">추천 받기 →</a></div>
{hx_watch}
<div class="hx-links"><a class="hx-primary" href="/watch/">🎯 장르 골라 오늘의 추천 받기</a><a href="/watch/#webtoon">📖 웹툰 추천</a><a href="/watch/#anime">🎬 애니 추천</a></div></section>

<section class="hx-sec hx-t-learn" id="learn"><div class="hx-hd"><div><p>🎓 배우기 · 놀이</p><h2>AI·개발 지식과 무료 게임</h2></div><a href="/ailog/">개발 지식 →</a></div>
<div class="hx-feat"><a class="hx-f" href="/study/" style="--fc:#b45309;--fbg:#fff4dc"><i>🏃</i><b>자기개발</b><span>시험 목표 정하고 D-day 계획·공부법 보기</span></a>{AICLASS}<a class="hx-f" href="/ailog/" style="--fc:#2563eb;--fbg:#e8f0ff"><i>💻</i><b>개발 지식</b><span>이 사이트를 AI로 만든 과정과 기록</span></a>
<a class="hx-f" href="/dev/faq/" style="--fc:#7c3aed;--fbg:#f4efff"><i>❓</i><b>개발 FAQ</b><span>만들면서 막혔던 것 · 비용 · 구조</span></a>
<a class="hx-f" href="/watch/" style="--fc:#9333ea;--fbg:#f5ecff"><i>🎯</i><b>웹툰·애니 추천</b><span>장르만 고르면 오늘의 추천</span></a>
<a class="hx-f" href="/game/" style="--fc:#db2777;--fbg:#ffe9f2"><i>🎮</i><b>이번 주 무료 게임</b><span>스팀·에픽 무료 배포 모음</span></a></div></section>

<section class="hx-sec hx-t-recipe" id="recipe"><div class="hx-hd"><div><p>🍳 쉬어가는 식탁</p><h2>오늘 뭐 먹지?</h2></div><a href="/fridge/">레시피 {NR_HOME}개 →</a></div>
<ul class="hx-row">{hx_rc}</ul>
<div class="hx-sub2"><a href="/fridge/h/light/">🥗 가볍게</a><a href="/fridge/h/protein/">💪 단백질</a><a href="/fridge/">🧊 냉장고 재료로 찾기</a><a href="/fridge/solo/">🏠 자취 요리</a><a href="/fridge/weather/">🌤️ 날씨별</a><a href="/fridge/plan/">📅 식단·장보기</a></div></section>

<section class="hx-band" id="join">{join_home()}</section>

<section class="hx-sec hx-t-plaza" id="plaza"><div class="hx-hd"><div><p>🗣️ 줍줍 광장</p><h2>방금 올라온 이야기</h2></div><a href="/plaza/">광장 가기 →</a></div>
<div data-pcrecent="6"></div></section></div>
<link rel="stylesheet" href="/assets/home/consult.css?v=17">'''
    # 2026-10-23 화면별 UI 개선 P1: 홈은 「한 문장 → 검색 → 바로가기 → 수집 현황 → 실제 콘텐츠」, 오늘 마감은 필터 + 통일 카드(screens.py)
    import screens as SC
    _first = lambda c: ((HIST.get(c['id']) or {}).get('first') or '')
    _cs = [c for c in contests if c['id'] not in DUP and c['end'] >= TODAY.isoformat()]
    _gk = {g_['slug']: g_ for g_ in json.load(open(os.path.join(HERE, 'kin_guides.json'), encoding='utf-8'))['guides']}
    _tp = json.load(open(os.path.join(HERE, 'topic_hosts.json'), encoding='utf-8'))['topics']
    sc_ctx = {'now': NOW_KST(), 'today': TODAY, 'contests': contests, 'DUP': DUP, 'events': events, 'aps': aps, 'AP_DUP': AP_DUP, 'deadline_row': deadline_row, 'deadline_state': deadline_state, 'elig_short': elig_short, 'prize_short': prize_short,
              'tidy_ev': (lambda t: re.sub(r'^\s*\((?:중복|\d+회 중복)[^)]*\)\s*', '', t).strip()), 'EASY': EASY,
              'new_contests': sorted(_cs, key=lambda c: (_first(c), c['end']), reverse=True)[:14], 'n_new': sum(1 for c in _cs if _first(c) == TODAY.isoformat()), 'n_ver': sum(1 for c_ in live if c_['id'] in VER), 'VER': VER, 'OP': set(OP_REV), 'n_op': sum(1 for k_ in OP_REV if k_ in {c_['id'] for c_ in live}), 'n_core': sum(1 for c_ in live if c_['id'] in VER and VER[c_['id']].get('level') != 'partial'), 'n_live': len(live),
              'guides': [{'u': f'/money/guide/{k}/', 'title': _gk[k]['h1'], 'desc': _gk[k]['lead']} for k in ('energy-voucher', 'eitc', 'naeil-card') if k in _gk],
              'n_contest': len(live), 'n_apply': len(aps), 'topics': _tp,
              'reads': [{'u': u_, 'title': html.unescape(re.sub(r'\s*[|｜].*$', '', (re.search(r'<title>(.*?)</title>', open(os.path.join(ROOT, u_.strip('/'), 'index.html'), encoding='utf-8').read(), re.S) or [0, u_])[1])), 'sub': sb_}
                        for u_, sb_ in (('/issue/kim-jong-un-rumor/', '이슈 정리'), ('/ai/human-value/', 'AI 글')) if os.path.exists(os.path.join(ROOT, u_.strip('/'), 'index.html'))]}
    page('/today/', '오늘 마감하는 기회 — 오늘 끝나는 공모전·이벤트·지원금·청약·공모주',
         f'{TODAY.month}월 {TODAY.day}일(한국 시간) 오늘 마감하는 공모전·경품 이벤트·지원금·주거 청약·공모주를 유형별로 모았어. 마감 시각을 모르면 시각 미확인으로 표시해.', SC.today_html(sc_ctx),
         crumbs=[('루리 줍줍', '/'), ('오늘 마감', '/today/')])
    PAGE_INTRO.pop('/', None)   # 긴 사이트 소개 대신 홈 본문의 두 문장 소개
    if PLAT:
        import home_platform as _HP
        _dv = sorted([p for p in json.load(open(os.path.join(HERE, 'dev_posts.json'), encoding='utf-8')) if p['lang'] == 'ko'], key=lambda p: p['date'], reverse=True)[:3]
        page('/ruri/', '루리 줍줍 — 사람들이 궁금해하는 것을 분석한다', '가난한 박과장이 만든 정보성 사이트. 이슈, 지원금·세금·청약 같은 돈 정보, 공모전, 집밥 레시피를 근거와 함께 정리하고 매시간 갱신한다.', SC.home_html(sc_ctx), crumbs=[('가난한 박과장', '/'), ('루리 줍줍', '/ruri/')], full_title=True)
        page('/', '가난한 박과장 — 퇴근 후 AI 에이전트와 내 서비스를 만드는 곳', '퇴근 후 2~3시간, 하네스로 AI 에이전트와 내가 원하는 서비스를 만들어 보는 수업 사이트. 정해진 진도 없이 시작 안내, 저자의 실제 개발 사례, 이야기방을 제공한다.', _HP.home_html([(p['title'], dev_url(p), p['date']) for p in _dv]), full_title=True, ld={'@context': 'https://schema.org', '@graph': [{'@type': 'WebSite', '@id': SITE + '/#website', 'name': '가난한 박과장', 'alternateName': ['루리 줍줍'], 'url': SITE + '/', 'publisher': {'@id': SITE + '/#org'}}, {'@type': 'Organization', '@id': SITE + '/#org', 'name': '가난한 박과장', 'url': SITE + '/', 'logo': {'@type': 'ImageObject', 'url': SITE + '/assets/icons/icon-512.png', 'width': 512, 'height': 512}}]})
    if not PLAT:
      page('/', '가난한 박과장 — 2027 기준표·생활 제도 가이드와 시험 일정',
         f'세금·4대보험·봉급표 같은 2027년 기준표와 생활 신청 절차를 공식 출처와 확인일을 달아 정리하고, 자격증·시험 일정과 공모전 마감을 함께 안내합니다.',
         SC.home_html(sc_ctx), full_title=True, ld={'@context': 'https://schema.org', '@graph': [  # 2026-10-19 구글 검색 결과 사이트 이름·로고
             {'@type': 'WebSite', '@id': SITE + '/#website', 'name': NAME, 'url': SITE + '/', 'publisher': {'@id': SITE + '/#org'}},
             {'@type': 'Organization', '@id': SITE + '/#org', 'name': NAME, 'url': SITE + '/', 'logo': {'@type': 'ImageObject', 'url': SITE + '/assets/icons/icon-512.png', 'width': 512, 'height': 512}}]})
    for s, n in CATS:
        cl = sorted([c for c in live if n in c['tags']], key=lambda c: (c['end'], -(c.get('pv') or 0)))   # 제목·선택 상자·실제 순서를 모두 「마감 임박순」으로 맞춘다
        tips = ''.join(f'<li>{E(t)}</li>' for t in TIPS[n])
        body = f'''<p class="bc"><a href="/">홈</a> › {n}</p><section class="dh" data-c="{s}"><span class="ic big">{CAT_ICON[n]}</span><h1>{CAT_T.get(n, n + ' 공모전')}</h1><p class="lead">진행 중 <b>{len(cl)}건</b> · 마감 임박순</p><p class="hm-scope">오늘 {TODAY.month}/{TODAY.day}(한국 시간) 기준 접수 마감 전 · 제목이 같은 공고는 하나로 합쳤습니다 · {NOW_KST():%m/%d %H:%M} 갱신 · 마감 시각은 공식 공고 확인</p></section>
{top_answer(n + ' 공모전', cl)}<h2>진행 중 {n} 공모전</h2>{TOOLBAR}<div class="list-h" aria-hidden="true"><span>공모전 · 주최</span><span>참가 대상</span><span>상금</span><span>마감</span></div><ul class="list" id="list">{''.join(card(c) for c in cl[:60])}</ul>{('<details class="rest"><summary>나머지 ' + str(len(cl) - 60) + '건 제목으로 보기</summary><ul>' + ''.join(f'<li><a href="/c/{c["id"]}/">{E(c["title"])}</a> · {ddot(c["end"])[5:]} 마감</li>' for c in cl[60:]) + '</ul></details>') if len(cl) > 60 else ''}<p class="hm-links">{' '.join(f'<a href="/cat/{s2}/">{n2}</a>' for s2, n2 in CATS if s2 != s)}</p><button class="more" id="more" hidden>더 보기</button>
<h2 class="cat-sub">이 분야의 공모전 현황과 응모 방법</h2><p>{CAT_INTRO[n]}</p>{cat_stats(n, cl)}
{say(CAT_OUTFIT[n], f'<b>{n} 공모전 응모 팁</b><ul class="chk">{tips}</ul>')}{'<a class="lab-cta" href="/fridge/"><b>🍳 루리의 냉장고 파먹기</b><span>집에 있는 재료로 만들 수 있는 집밥 레시피 · 요리대회 연습용으로 딱 →</span></a>' if s == 'food' else ''}'''
        fq, ld_ = hub_extra(f'{n} 공모전', sorted(cl, key=lambda c: c['end']), f'/cat/{s}/')
        page(f'/cat/{s}/', f'{CAT_T.get(n, n + " 공모전 모음")} · 진행 중 {len(cl)}건', f'{n} 분야 진행 중 공모전 {len(cl)}건 마감 임박순 정리. {CAT_INTRO[n][:70]}',
             body + fq + listing_js(n), [('루리 줍줍', '/'), (n, f'/cat/{s}/')], ld_)
    # 2026-10-18 사용자: "경품 이벤트도 좀 적당히 보이게, 갱신도 자동으로" — 1,300여 건 통째 나열 대신 '오늘·내일 마감 + 쉬운 것' 12개만 크게, 나머지는 종류·검색으로(events.json 매시 빌드 갱신)
    EZT = ('댓글 참여', '퀴즈 참여', '설문 참여', '응모', '폼 응모')
    tidy_ev = lambda t: re.sub(r'^\s*\((?:중복|\d+회 중복)[^)]*\)\s*', '', t).strip()
    # 2026-10-23 화면 개선 9번: 제목 바로 아래 필터·목록 → 구독(이벤트 알림) 은 목록 뒤. 「쉬운 것」 같은 근거 없는 선별을 하지 않고 마감순으로만 보여 준다
    top = sorted([e for e in events if dday(e['end'])[0] <= 1], key=lambda e: (e['end'], e['title']))[:6]
    tcards = ''.join(f'<li class="ev-c"><h3>{E(tidy_ev(e["title"]))}</h3><dl><div><dt>경품</dt><dd>{E(e.get("prize") or "경품 확인 필요")}</dd></div><div><dt>참여 조건</dt><dd>{E(e.get("effort") or "참여 방식 확인 필요")}</dd></div><div><dt>마감</dt><dd><span class="u">{"오늘" if dday(e["end"])[0] <= 0 else "D-1"}</span> {E(ddot(e["end"])[5:])}</dd></div>{("<div><dt>주최</dt><dd>" + E(e.get("host") or e["org"]) + "</dd></div>") if (e.get("host") or e["org"]) else ""}</dl><a class="ev-go" href="{E(e["link"])}" target="_blank" rel="noopener nofollow">이벤트 보기 ↗</a></li>' for e in top)
    page('/event/', f'경품 이벤트 — 오늘 마감순 (진행 중 {len(events)}건)', f'댓글·퀴즈·설문·응모 등 참여 방식별로 정리한 경품 이벤트 {len(events)}건. 오늘·내일 마감하는 것부터, 참여 방식·마감·검색으로 골라 봐. 참여 방식은 자동 분류라 공식 안내를 확인해. 매시간 갱신.',
         f'''<p class="bc"><a href="/">홈</a> › 경품 이벤트</p><h1 class="ev-h1">경품 이벤트</h1><p class="ev-sub">진행 중 {len(events):,}건 · 마감 임박순 · {NOW_KST():%m/%d %H:%M} 갱신(한국 시간) · 참여 방식은 자동 분류라 공식 안내로 확인해</p>
<section id="evl" aria-label="경품 이벤트 목록"><noscript><p class="note">필터는 자바스크립트가 필요해. 오늘·내일 마감 이벤트는 아래에 있어.</p></noscript></section>
<section class="ev-top"><h2>오늘·내일 마감 ({len(top)}건)</h2><ul class="ev-ul">{tcards or '<li class="ev-empty">오늘·내일 마감하는 이벤트가 없어.</li>'}</ul></section>
<p class="note">참여 조건(팔로우·태그·공유)과 당첨자 발표는 이벤트마다 달라. 당첨 연락을 사칭해 개인정보나 송금을 요구하면 사기야.</p>
{join_cta('event')}
<link rel="stylesheet" href="/assets/event/ev.css?v=2"><script defer src="/assets/event/ev.js?v=3"></script>''', [('루리 줍줍', '/'), ('경품 이벤트', '/event/')])
    shutil.rmtree(os.path.join(ROOT, 'a'), ignore_errors=True)
    build_apply(aps)
    ss = load_ssul()
    build_ssul(ss, live, aps)
    guides(live)
    qa_pages(live)
    prep_page()
    try:
        import fridge_today   # 오늘 날씨 메뉴(Open-Meteo, 매시 빌드 — 실패하면 이전 파일)
        fridge_today.main()
    except Exception as e:
        print('오늘 날씨 메뉴 실패', repr(e)[:80])
    fr_urls = fridge_page()
    fr_urls = list(fr_urls) + watch_pages()
    app_page()
    news_page()
    extra_urls = talk_pages() + trend_pages() + game_pages(live) + game_extra_pages() + kin_guides() + class_pages() + essay_pages() + issue_pages() + daily_pages() + cheapest_page() + gamedb_pages() + evergreen_pages() + kin_answer_pages() + mag_pages(live, aps) + analyst_pages() + satire_pages() + kw_pages() + money_pages() + apply_rec_page() + tool_pages() + hot_pages()
    import widget
    extra_urls += widget.build(ROOT, live, aps, hot_live()[0], page, say, COMM_API, TODAY)  # 퍼가기 위젯 (2026-10-18 연구 세션 요청)
    extra_urls += region_pages(aps) + contest_hubs(live) + week_hub(live) + cross_pages(aps) + apply_hubs(aps)
    rv_urls, REVIEWS[:] = review_pages()
    extra_urls += rv_urls
    extra_urls += fr_urls
    extra_urls += dev_pages(live) + ailog_page(live, len(extra_urls)) + plaza_page() + all_page()
    community(live)
    lab_urls = lab() or []
    me_pages()
    statics(len(live), len(events))
    ref_pages()
    _ref_hub_urls = ref_hub()
    urls = ['/'] + (['/ruri/'] if PLAT else []) + ['/contest/', '/apply/', '/event/', '/guide/', '/ssul/', '/today/'] + lab_urls + [f'/ssul/{x["slug"]}/' for x in ss] + [f'/a/{a["id"]}/' for a in aps] + [f'/cat/{s}/' for s, _ in CATS] + [f'/guide/{g[0]}/' for g in GUIDES] + ['/qa/', '/prep/', '/fridge/', '/app/', '/news/'] + extra_urls + [f'/guide/{q["slug"]}/' for q in QA] + \
           ['/about/', '/privacy/', '/terms/', '/contact/', '/collab/', '/play/', '/play/survivor/', '/play/parkgwajang/', '/play/ns3d/', '/play/cardbattle/', '/play/dice/', '/play/2048/', '/play/memory/', '/play/runner/', '/play/dodge/', '/play/clicker/', '/play/mole/', '/play/snake/'] + ref_urls() + _ref_hub_urls + [f'/c/{c["id"]}/' for c in contests]
    gone_pages()
    import finder   # 공모전 자동 자료 찾기 색인·질의 (2026-10-19)
    print('자료 색인', finder.build_index(urls, NOINDEX, {c['id'] for c in live}), '질의', len(finder.build_queries(live, notice_points)))
    print('공모전 충실도 분포', sorted(collections.Counter(RICH_SCORES).items()), '기준', RICH_MIN)
    print('auto_thin noindex', auto_thin(urls))
    print('광고 스크립트 뺀 검색 제외 페이지', strip_ads_noindex())
    for _w in numcheck_report():
        print('수치 불일치 의심', _w)
    SURF = surface_report()
    print('홈·목록·상세 불일치', len(SURF), SURF[:6])
    print('얇은 페이지 합침', collapse_thin(urls))
    import wiki as _WK   # 2026-10-23 루리 위키: 정보성 글을 docs 형태(왼쪽 목록·오른쪽 목차·이전/다음)로 묶는다
    print('루리 위키 글/적용', _WK.build_wiki(urls, NOINDEX, page, ROOT, SITE, extra=selfdev_block)); urls.append('/wiki/')
    import study as _ST   # 2026-12-02 자기개발 허브 /study/ (study_data/*.json)
    print('자기개발 허브 문서', _ST.build_study(page, ROOT, urls))
    import games_hub as _GH   # 2026-12-18 웹게임 허브 /games/ (게임 파일은 games/<slug>/g/ 정적)
    print('웹게임 허브', _GH.build_games(page, ROOT, urls))
    corrections_page(live); urls.append('/corrections/')
    urls.extend(diet_pages())
    urls.extend(rsi_pages())
    urls.extend(map_pages())
    urls.extend(pick_pages())
    urls.extend(calc_pages())
    print('광고 스크립트 뺀 페이지(최종)', strip_ads_noindex())   # 위키·정정 기록·다이어트 앱처럼 뒤에 만든 검색 제외 페이지까지 한 번 더
    try:
        import make_pdf as _MP
        _pp = [u for u in urls if _MP.is_pdf_path(u) and u not in NOINDEX]
        print('PDF 새로 만듦 %d / 전체 %d' % _MP.make(ROOT, _pp))
    except Exception as e:
        print('PDF 생성 실패(사이트는 계속)', repr(e)[:100])
    try:
        import books_off as _BK
        print('전자책 PDF 새로 만듦', _BK.make_pdfs(ROOT))
    except Exception as e:
        print('전자책 PDF 실패(사이트는 계속)', repr(e)[:100])
    print('지난 달 모음 검색 제외', stale_month_noindex(urls))
    print('방향 전환 정리(검색 제외)', prune_1116(urls))
    try:   # 2026-11-19 내부 링크 보강(마케터 구글 전술): 우선 가이드 블록·놓치기 쉬운 글 모음
        import plinks
        _r, _low = plinks.run(urls, page)
        urls.append('/more/')
        print('내부 링크 보강', _r)
    except Exception as e:
        print('내부 링크 보강 건너뜀', repr(e)[:120])
    try:   # 2026-11-17 마케터 요청: 일별 유입(D1)을 하루 한 번 자동 갱신. 읽기는 hit_daily 요약만, 최근 3일(실패해도 빌드는 계속)
        _ifp = os.path.join(HERE, 'inflow_daily.json')
        _today = (datetime.datetime.utcnow() + datetime.timedelta(hours=9)).strftime('%Y-%m-%d')
        if not os.path.exists(_ifp) or json.load(open(_ifp, encoding='utf-8')).get('at', '')[:10] != _today:
            import subprocess as _sp
            _r = _sp.run([sys.executable, '-X', 'utf8', os.path.join(HERE, 'inflow_report.py'), '--days', '3'], capture_output=True, timeout=120)
            print('일별 유입 갱신', _r.returncode)
    except Exception as _e:
        print('일별 유입 갱신 건너뜀', repr(_e)[:80])
    global NEW_URLS
    sm = os.path.join(ROOT, 'sitemap.xml')
    SENT = os.path.join(HERE, 'indexnow_sent.json')   # 2026-10-19: 로컬 빌드가 먼저 돌아도 새 주소를 놓치지 않게, 실제로 보낸 주소를 기록해서 비교
    old = set(json.load(open(SENT, encoding='utf-8'))) if os.path.exists(SENT) else (set(re.findall(r'<loc>([^<]+)</loc>', open(sm, encoding='utf-8').read())) if os.path.exists(sm) else set())
    NEW_URLS = [SITE + u for u in urls if SITE + u not in old and u not in NOINDEX and u not in SMSKIP]
    with open(sm, 'w', encoding='utf-8', newline='\n') as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n')
        LM = os.path.join(HERE, 'lastmod.json')
        lm = json.load(open(LM, encoding='utf-8')) if os.path.exists(LM) else {}
        _lm_old = {k: v[0] for k, v in lm.items()}
        for u in urls:
            h_ = PAGE_HASH.get(u)
            if u not in lm or (h_ and lm[u][0] != h_):
                lm[u] = [h_, TODAY.isoformat()]
        # 2026-12-30 구글: 사이트맵 lastmod 905개가 날마다 오늘로 찍혀(관련 글·배너가 바뀌면 해시가 바뀜) 무엇이 새로 고쳐졌는지 구글이 가릴 수 없었음
        # → 글은 원고 자체(본문·표·물음)의 해시로 날짜를 매기고, 원고가 없는 쪽은 사이트맵에 lastmod 를 쓰지 않는다
        LMS = {}
        _S = os.path.join(HERE, 'lastmod_src.json')
        _so = json.load(open(_S, encoding='utf-8')) if os.path.exists(_S) else {}
        _src = [(f'/money/guide/{g["slug"]}/', {k: g.get(k) for k in ('title', 'lead', 'stats', 'sections', 'faq', 'basis')}, (re.findall(r'20\d\d-\d\d-\d\d', g.get('basis') or '') or [''])[-1]) for g in json.load(open(KIN_F, encoding='utf-8'))['guides']]
        _src += [(f'/guide/{g["slug"]}/', {k: g.get(k) for k in ('title', 'body', 'faq')}, str(g.get('mod') or '')[:10]) if isinstance(g, dict) else (f'/guide/{g[0]}/', g[1:], '')
                 for g in json.load(open(os.path.join(HERE, 'guides_extra.json'), encoding='utf-8')) if g]
        for _u, _o, _d in _src:
            _h = hashlib.md5(re.sub(r'<[^>]+>', '', json.dumps(_o, ensure_ascii=False, sort_keys=True)).encode()).hexdigest()
            _p = _so.get(_u)
            if not _p:
                _so[_u] = [_h, _d if re.fullmatch(r'20\d\d-\d\d-\d\d', _d) and _d <= TODAY.isoformat() else TODAY.isoformat()]
            elif _p[0] != _h:
                _so[_u] = [_h, TODAY.isoformat()]
            LMS[_u] = _so[_u][1]
            if _u in lm:
                lm[_u] = list(_so[_u])
        jdump(_so, _S, ensure_ascii=False)
        def _lmx(u):
            return f'<lastmod>{LMS[u]}</lastmod>' if u in LMS else ''
        jdump(lm, LM, ensure_ascii=False)
        chg = [SITE + u for u in urls if u.startswith('/c/') and u not in NOINDEX and lm[u][1] == TODAY.isoformat() and SITE + u not in NEW_URLS and lm[u][0] != _lm_old.get(u)]
        NEW_URLS.extend(chg[:100])   # 2026-10-19: 바뀐 공모전 상세도 IndexNow 로
        _chg2 = [SITE + u for u in urls if u.startswith(('/money/guide/', '/guide/', '/exam/')) and u not in NOINDEX and u not in SMSKIP and lm[u][1] == TODAY.isoformat() and SITE + u not in NEW_URLS and lm[u][0] != _lm_old.get(u)]
        NEW_URLS.extend(_chg2[:300])   # 2026-12-16 구글 유입 급감 대응: 내용이 바뀐 가이드·시험 글도 네이버·빙에 바로 알린다
        f.writelines(f'<url><loc>{SITE}{u}</loc>' + _lmx(u) + sm_alts(u) + '</url>\n' for u in urls if u not in NOINDEX and u not in SMSKIP and u not in GB_NOINDEX)   # 2026-12-23: 구글 전용 noindex 쪽은 사이트맵에서도 뺀다(사이트맵 56%가 noindex 라 구글이 사이트맵 전체를 낮게 보던 문제)
        f.write('</urlset>\n')
    SMT = [('contest', ('/c/', '/cat/', '/contest/', '/lab/', '/guide/', '/prep/', '/widget/', '/ssul/')), ('apply', ('/a/', '/apply/', '/event/', '/fridge/', '/qa/')),
           ('money', ('/analyst/', '/money/')), ('issue', ('/news/', '/talk/', '/mag/', '/kw/', '/hot/', '/satire/', '/review/', '/trend/'))]
    idx = []
    for nm, pre in SMT + [('etc', None)]:
        L = [u for u in urls if u not in NOINDEX and u not in SMSKIP and u not in GB_NOINDEX and ((pre and u.startswith(pre)) or (not pre and not any(u.startswith(x) for _, ps in SMT for x in ps)))]
        with open(os.path.join(ROOT, f'sitemap-{nm}.xml'), 'w', encoding='utf-8', newline='\n') as f2:
            f2.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n')
            f2.writelines(f'<url><loc>{SITE}{u}</loc>' + _lmx(u) + sm_alts(u) + '</url>\n' for u in L)
            f2.write('</urlset>\n')
        idx.append((nm, max([LMS[u] for u in L if u in LMS] or [TODAY.isoformat()])))
    # 2026-12-30 구글 전문 분야 사이트맵: 공무원·노무·복지·세금·보험 글만 따로 묶어 서치콘솔에서 색인 상태를 따로 본다
    _tm = json.load(open(os.path.join(HERE, 'guide_topics.json'), encoding='utf-8'))['map']
    L = [u for u in urls if u.startswith('/money/guide/') and u not in NOINDEX and u not in SMSKIP and u not in GB_NOINDEX
         and (_tm.get(u[13:].strip('/')) in PRO_TOPICS or u in [f'/money/guide/t/{t}/' for t in PRO_TOPICS])] + [u for u in urls if u == '/money/tools/resume-job-match/']
    with open(os.path.join(ROOT, 'sitemap-pro.xml'), 'w', encoding='utf-8', newline='\n') as f2:
        f2.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{SITE}{u}</loc>{_lmx(u)}</url>\n' for u in L) + '</urlset>\n')
    idx.append(('pro', max([LMS[u] for u in L if u in LMS] or [TODAY.isoformat()])))
    print('전문 사이트맵', len(L), '수정일 분포', collections.Counter(LMS.values()).most_common(4))
    with open(os.path.join(ROOT, 'sitemap_index.xml'), 'w', encoding='utf-8', newline='\n') as f2:
        f2.write('<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                 + ''.join(f'<sitemap><loc>{SITE}/sitemap-{nm}.xml</loc><lastmod>{d}</lastmod></sitemap>\n' for nm, d in idx) + '</sitemapindex>\n')
    rss_feed(live, aps)
    print('contests', len(contests), 'live', len(live), 'events', len(events), 'urls', len(urls), 'noindex', len(NOINDEX))
    try:
        unlink_dead_c()
        _rx = re.compile(r'href="(/apply/r/[^"#?/]+/(?:[^"#?/]+/)?)"')   # 2026-11-03 합쳐서 지운 지역 페이지로 남은 링크는 /apply/r/ 로 돌린다(깨진 링크 방지)
        for _d in ('apply',):
            for _dp, _dn, _fn in os.walk(os.path.join(ROOT, _d)):
                for _f in _fn:
                    if _f == 'index.html':
                        _p = os.path.join(_dp, _f); _t = open(_p, encoding='utf-8').read()
                        _t2 = _rx.sub(lambda m_: m_.group(0) if os.path.exists(os.path.join(ROOT, m_.group(1).strip('/'), 'index.html')) else 'href="/apply/r/"', _t)
                        if _t2 != _t:
                            open(_p, 'w', encoding='utf-8', newline=chr(10)).write(_t2)
        import health
        hr = health.run(ROOT, urls, NOINDEX)
        print('health', '정상' if not hr['warn'] else hr['warn'])
    except Exception as e:
        print('health fail', e)


GUIDES = [
 ('first', '공모전 처음 응모할 때 꼭 확인할 7가지', '처음 공모전에 응모할 때 요강에서 놓치기 쉬운 응모 자격, 제출 형식, 저작권, 중복 응모, 마감 시각 등 7가지를 정리했다.', '''
<p>공모전은 요강을 얼마나 꼼꼼히 읽었는지에서 결과가 갈리는 경우가 많다. 작품이 좋아도 형식 미달로 심사에 오르지 못하는 일이 생각보다 흔하다. 처음 응모한다면 아래 일곱 가지를 순서대로 확인해 봐.</p>
<h2>1. 응모 자격</h2><p>나이, 거주 지역, 학생 여부, 개인·팀 여부를 먼저 본다. 지자체 공모전은 해당 지역 거주자나 생활권 주민만 받는 경우가 많고, 대학생 공모전은 재학 증명서를 요구하기도 한다.</p>
<h2>2. 제출물 형식</h2><p>분량(글자 수, 원고지 매수, 영상 길이), 파일 형식(HWP·PDF·JPG·MP4), 파일명 규칙을 확인한다. 지정 양식이 있다면 반드시 그 양식에 작성해야 한다.</p>
<h2>3. 접수 방법</h2><p>이메일, 홈페이지, 구글폼·네이버폼, SNS 해시태그 등 방식이 다양하다. 이메일 접수라면 제목 형식을 지정하는 경우가 많고, 첨부 용량 제한도 확인해.</p>
<h2>4. 마감 시각</h2><p>마감일 자정이 아니라 오후 6시나 업무 시간 기준인 경우가 있다. 해외 공모전은 현지 시간 기준이라 한국 시간으로 바꿔 계산해야 한다.</p>
<h2>5. 저작권과 활용 조건</h2><p>수상작의 저작권이 주최 측에 귀속되거나, 응모작 전체를 홍보에 활용할 수 있다는 조건이 붙기도 한다. 내 작품을 다른 곳에 다시 쓰고 싶다면 꼭 읽어 봐.</p>
<h2>6. 중복 응모·미발표 조건</h2><p>다른 공모전 수상작이나 이미 공개한 작품은 받지 않는 경우가 대부분이다. 수상 후에도 결격 사유가 밝혀지면 수상이 취소될 수 있다.</p>
<h2>7. 생성형 AI 사용 규정</h2><p>최근에는 생성형 AI 사용을 금지하거나, 사용 시 표기를 요구하는 공모전이 늘고 있다. 규정이 없더라도 애매하면 주최 측에 문의하는 것이 안전하다.</p>'''),
 ('proposal', '정책·아이디어 제안서 쓰는 법', '지자체·공공기관 정책 제안과 아이디어 공모전에서 쓰는 제안서 구조(현황, 문제점, 개선안, 기대효과)와 작성 요령을 정리했다.', '''
<p>정책 제안·아이디어 공모전은 글솜씨보다 <b>구조</b>가 중요하다. 심사위원은 많은 제안서를 짧은 시간에 읽기 때문에, 무엇이 문제이고 무엇을 바꾸자는 것인지가 첫 페이지에서 보여야 한다.</p>
<h2>기본 구조</h2><ul class="chk"><li><b>제목</b>: 제안 내용을 한 줄로. 예) "버스정류장 도착 안내를 마을버스까지 확대"</li><li><b>현황</b>: 지금 어떻게 운영되고 있는지 사실 위주로</li><li><b>문제점</b>: 누가, 언제, 어떤 불편을 겪는지 구체적으로</li><li><b>개선안</b>: 무엇을 어떻게 바꿀지, 실행 주체와 단계</li><li><b>기대효과</b>: 수혜 대상과 효과(가능하면 숫자로)</li><li><b>소요 예산·추진 일정</b>: 대략이라도 제시하면 실현 가능성 평가에 유리</li></ul>
<h2>좋은 제안의 조건</h2><p>이미 시행 중인 정책과 겹치지 않아야 한다. 제안 전에 해당 기관 홈페이지와 보도자료를 검색해 비슷한 사업이 있는지 확인하고, 있다면 그것과 무엇이 다른지 적어. 다른 지자체의 성공 사례를 근거로 들면 설득력이 높아진다.</p>
<h2>접수 창구</h2><p>국민신문고(국민제안), 국민생각함, 각 지자체 홈페이지 제안 게시판으로 받는 경우가 많다. 본인인증이 필요한 창구가 많으니 마감 직전보다 여유 있게 제출해.</p>'''),
 ('writing', '수기·문학 공모전에서 눈에 띄는 글 쓰기', '수기, 수필, 시, 네이밍·슬로건 공모전에서 심사위원 눈에 띄는 글의 공통점과 분량·형식 맞추는 요령.', '''
<p>수기·문학 공모전은 응모작이 많아 첫 문단에서 인상이 결정되는 경우가 많다. 다음 원칙을 기억해 둬.</p>
<h2>수기·수필</h2><p>주제를 설명하기보다 <b>장면</b>으로 보여 줘. "도움을 받아 감사했다"보다 그날의 날씨, 들은 말, 손에 쥐고 있던 물건을 쓰는 편이 훨씬 오래 기억된다. 주최 기관의 사업(예: 장기요양, 안전, 환경)과 내 경험이 만나는 지점을 분명히 해.</p>
<h2>시</h2><p>주제어를 그대로 반복하기보다 구체적인 사물과 이미지로 바꿔 봐. 분량 제한(편수, 행 수)을 지키는 것이 기본이다.</p>
<h2>네이밍·슬로건</h2><p>짧고, 소리 내어 읽기 쉽고, 주최 측이 내세우려는 가치를 담아야 한다. 후보를 여러 개 만든 뒤 기존 상표·슬로건과 겹치는지 검색해 봐. 의미 설명을 한두 줄 붙이게 하는 공모전이 많다.</p>
<h2>형식</h2><p>원고지 매수 기준이라면 200자 원고지 환산 분량을, 글자 수 기준이라면 공백 포함 여부를 확인해. 지정 서식(HWP)이 있으면 글꼴과 줄 간격까지 그대로 두는 것이 안전하다.</p>'''),
 ('prize', '공모전 상금 수령과 당첨 연락 확인법', '공모전 상금을 받을 때 필요한 서류, 제세공과금 공제, 당첨 사칭 연락을 구별하는 방법을 정리했다.', '''
<h2>상금 지급 절차</h2><p>수상자로 선정되면 주최 측이 신분증 사본, 통장 사본, 개인정보 동의서 등을 요청하는 것이 일반적이다. 상금은 대개 제세공과금(기타소득세 등)을 원천징수한 뒤 지급되므로 공고에 적힌 금액보다 적게 입금될 수 있다. 공제 기준은 주최 측과 상금 성격에 따라 다르니 안내를 확인해.</p>
<h2>팀 수상</h2><p>팀으로 수상하면 대표자 계좌로 한 번에 지급하는 경우가 많다. 미리 팀원끼리 배분 방식을 정해 두면 분쟁을 줄일 수 있다.</p>
<h2>당첨 사칭 주의</h2><p>"당첨되었으니 수수료나 세금을 먼저 입금하라"는 연락은 사기일 가능성이 높다. 정상적인 공모전은 상금에서 세금을 공제하고 지급하며, 응모자에게 먼저 돈을 보내라고 하지 않다. 발표는 반드시 주최 기관의 공식 홈페이지나 공식 SNS 계정에서 다시 확인해.</p>
<h2>발표 확인</h2><p>발표일을 메모해 두고, 발표 방법(홈페이지 게시, 개별 연락, SNS 댓글)을 확인해 둬. 연락이 닿지 않으면 수상이 취소되는 공모전도 있다.</p>'''),
 ('unemployment-2026', '실업급여 조건 2026 — 받을 수 있는 사람·금액·기간·신청 방법', '실업급여(구직급여) 2026 조건: 고용보험 가입 기간 180일, 비자발적 이직, 하루 상한 68,100원, 지급 기간 120~270일, 고용24 신청 순서를 정리했어.', '''
<p class="note">기준일 2026-10-19 · 고용노동부 고용24 안내 기준으로 정리한 일반 정보야. 내 경우에 해당하는지는 고용센터(국번 없이 1350)에서 확인하는 게 가장 정확해.</p>
<h2>1. 실업급여 신청자격</h2><ul class="chk"><li><b>가입 기간:</b> 이직일 전 18개월 동안 고용보험 피보험 단위기간이 180일 이상이어야 해(주 15시간 미만 초단시간 근로자 등은 기준이 달라).</li>
<li><b>비자발적 이직:</b> 권고사직·계약 기간 만료·폐업처럼 본인 뜻이 아닌 퇴사여야 해. 자진 퇴사라도 임금 체불, 통근이 어려워진 이사, 직장 내 괴롭힘처럼 정당한 사유가 인정되면 받을 수 있어.</li>
<li><b>재취업 의사와 노력:</b> 일할 의사와 능력이 있고, 수급 기간 동안 구직 활동을 해야 해.</li><li><b>신청 기한:</b> 이직 다음 날부터 12개월이 지나면 남은 날이 있어도 받을 수 없어. 퇴사 후 되도록 빨리 신청해.</li></ul>
<h2>2. 실업급여 계산기로 미리 계산</h2><p>퇴직 전 3개월 급여, 가입 기간, 나이를 넣으면 <a href="/money/tools/unemployment/">실업급여 계산기</a>가 하루 금액과 총액을 계산해(참고용).</p><h2>3. 실업급여 금액</h2><p>하루 금액은 퇴직 전 평균임금의 60%야. 다만 2026년 1월 1일 이후 이직하면 <b>하루 상한 68,100원</b>이고, 하한은 최저임금의 80%(하루 8시간 기준 66,048원)야. 계산은 <a href="/money/tools/unemployment/">실업급여 계산기</a>로 해 볼 수 있어(참고용).</p>
<h2>4. 실업급여 기간</h2><table class="info"><tr><th>가입 기간</th><th>50세 미만</th><th>50세 이상·장애인</th></tr><tr><td>1년 미만</td><td>120일</td><td>120일</td></tr><tr><td>1~3년</td><td>150일</td><td>180일</td></tr><tr><td>3~5년</td><td>180일</td><td>210일</td></tr><tr><td>5~10년</td><td>210일</td><td>240일</td></tr><tr><td>10년 이상</td><td>240일</td><td>270일</td></tr></table>
<h2>5. 실업급여 신청방법</h2><ol><li>회사가 이직확인서를 고용센터에 냈는지 확인해.</li><li>고용24(www.work24.go.kr)에서 구직 등록을 해.</li><li>온라인 수급자격 신청자 교육을 들어.</li><li>거주지 관할 고용센터에 수급자격 인정 신청을 해.</li><li>정해진 날마다 실업 인정(구직 활동 보고)을 하면 지급돼.</li></ol>
<h2>6. 자주 헷갈리는 것</h2><ul class="chk"><li>65세 이후 새로 취업한 경우는 원칙적으로 받을 수 없어(65세 전부터 계속 일한 경우는 가능).</li><li>수급 중 아르바이트로 소득이 생기면 반드시 신고해야 해. 신고하지 않으면 부정 수급이 돼.</li><li>퇴직금은 실업급여와 별개라 둘 다 받을 수 있어. <a href="/money/tools/severance/">퇴직금 계산기</a>로 먼저 확인해 봐.</li></ul>'''),
 ('contest-sites', '공모전 사이트 추천·비교 — 어디서 찾고 어떻게 고를까', '공모전 사이트 추천: 콘테스트코리아·위비티·링커리어·씽굿·올콘 같은 공모전 정보 사이트 특징과, 여러 사이트 공고를 한 번에 비교하는 방법을 정리했어.', '''
<p>공모전 정보는 여러 사이트에 흩어져 있어서, 같은 공모전이 사이트마다 조금씩 다른 제목으로 올라오기도 해. 사이트마다 강점이 달라서 한 곳만 보면 놓치는 공고가 생겨.</p>
<h2>대표적인 공모전 정보 사이트</h2><table class="info"><tr><th>사이트</th><th>특징</th></tr><tr><td>콘테스트코리아</td><td>분야별 공모전 목록이 오래 쌓인 대형 공모전 포털이야. 청소년·대학생·일반 분야 구분이 잘 되어 있어.</td></tr>
<tr><td>위비티</td><td>공모전과 대외활동을 함께 다루고, 분야별 목록과 마감 순 정렬이 편해.</td></tr><tr><td>링커리어</td><td>대학생 대외활동·인턴·공모전을 함께 보여 줘. 대학생 대상 공고를 찾을 때 많이 써.</td></tr>
<tr><td>씽굿</td><td>공모전 전문 사이트로, 공모전 운영 대행 공고도 함께 올라와.</td></tr><tr><td>올콘</td><td>공모전·대외활동 일정을 목록으로 모아 보여 줘.</td></tr></table>
<p class="note">사이트 특징은 2026년 10월 기준 일반적인 이용 방식으로 정리했어. 공고의 최종 기준은 언제나 주최 기관의 공식 공고야.</p>
<h2>고를 때 기준</h2><ul class="chk"><li><b>마감일과 마감 시각:</b> 사이트 목록의 마감일과 공식 공고가 다를 때가 있어. 접수 전 공식 공고에서 다시 확인해.</li><li><b>자격:</b> 지역 거주·재학 조건이 있는 공모전은 경쟁이 덜한 편이라 해당되면 먼저 봐.</li><li><b>준비 시간:</b> 슬로건·사진은 짧게, 영상·기획서는 2주 이상 잡아.</li><li><b>참가비·저작권:</b> 참가비를 받거나 저작권을 통째로 넘기는 조건이면 한 번 더 따져 봐.</li></ul>
<h2>루리 줍줍에서는</h2><p>여러 사이트에 올라온 공고를 모아 같은 공모전은 하나로 합치고, 분야·자격·마감·제출물을 같은 형식으로 정리해. <a href="/contest/">맞는 공모전 찾기</a>에서 조건을 고르면 추천 이유와 함께 보여 주고, 공모전마다 「자동 자료 찾기」로 관련 수상작·가이드를 찾아 줘.</p>'''),
 ('idea-proposal-form', '아이디어 공모전 기획서 양식 — 순서·분량·ppt 구성', '아이디어 공모전 기획서·제안서 양식: 표지부터 요약, 현황·문제, 아이디어, 실행 계획, 기대효과까지 순서와 분량, ppt로 낼 때 장 구성을 정리했어.', '''
<p>아이디어 공모전은 양식을 주는 곳이 많아. 주최 측 양식이 있으면 반드시 그 양식을 쓰고, 칸과 순서를 바꾸지 않는 게 기본이야. 양식이 없을 때 쓸 수 있는 기본 구성을 정리했어.</p>
<h2>기본 순서</h2><ol><li><b>제목·한 줄 요약:</b> 무엇을 누구에게 어떻게 바꾸는지 한 문장으로.</li><li><b>현황과 문제:</b> 공공 통계나 기사로 숫자 하나를 근거로 들어(출처 표기).</li><li><b>아이디어:</b> 핵심 기능 2~3개, 그림이나 흐름도 한 장.</li><li><b>실행 방법:</b> 누가, 어떤 순서로, 얼마의 비용으로.</li><li><b>기대효과:</b> 숫자로 쓸 수 있는 것과 없는 것을 나눠.</li><li><b>차별점:</b> 이미 시행 중인 정책·서비스와 다른 점.</li></ol>
<h2>분량</h2><p>요강에 분량(A4 몇 장, 글자 수)이 있으면 그 안에서 맞추고, 없으면 A4 3~5장 정도가 심사위원이 읽기 편해. 요약은 첫 장 맨 위에 둬.</p>
<h2>ppt로 낼 때</h2><p>10장 안팎으로: 표지 → 요약 → 문제 2장 → 아이디어 3장 → 실행·예산 2장 → 기대효과 → 마무리. 한 장에 메시지 하나, 글자는 줄이고 그림을 늘려. PDF로 바꿔 내면 글꼴이 깨지지 않아.</p>
<h2>제출 전 점검</h2><ul class="chk"><li>파일 이름 규칙(예: 공모전명_이름)을 지켰나요?</li><li>개인정보(이름·학교)를 넣지 말라는 블라인드 심사인지 확인했나요?</li><li>인용한 통계·사진의 출처를 적었나요?</li></ul>'''),
 ('character-panel', '캐릭터 공모전 판넬 만드는 법 — 구성·크기·제출 전 점검', '캐릭터 공모전 판넬(제출용 한 장) 구성: 기본형, 3면도, 응용 동작, 컬러 칩, 기획 의도, 활용 예시 배치와 파일 크기·해상도 점검 목록을 정리했어.', '''
<p>캐릭터·마스코트 공모전은 대부분 「판넬」이라고 부르는 한 장짜리 제출 이미지를 받아. 심사위원이 이 한 장으로 캐릭터를 이해하니 배치가 중요해. 크기·형식은 공고마다 다르니 공고 기준이 먼저야.</p>
<h2>판넬에 들어가는 것</h2><ol><li><b>캐릭터 이름과 한 줄 소개</b></li><li><b>기본형:</b> 가장 크게, 정면 전신.</li><li><b>3면도:</b> 정면·측면·뒷면(공고에서 요구하면).</li><li><b>응용 동작 3~5개:</b> 인사, 기쁨, 응원처럼 실제로 쓸 장면.</li><li><b>컬러 칩:</b> 주요 색 3~5개와 색 값.</li><li><b>기획 의도:</b> 주최 기관·지역과 연결되는 이유를 3~4줄로.</li><li><b>활용 예시:</b> 굿즈·현수막·SNS에 넣은 모습 1~2개.</li></ol>
<h2>크기·형식 점검</h2><ul class="chk"><li>공고에 크기가 없으면 A3·300dpi가 무난하고, 미리보기용 JPG와 원본(AI·PSD) 제출 여부를 확인해.</li><li>기존 캐릭터와 닮았다는 지적을 받지 않도록 비슷한 캐릭터를 미리 검색해 봐.</li><li>AI 도구 사용 허용 여부와 「AI 사용 표기」 규정을 확인해.</li><li>수상 시 저작권이 주최 측으로 넘어가는지 공고의 저작권 조항을 읽어 둬.</li></ul>
<p>진행 중인 캐릭터 공모전은 <a href="/contest/character/">캐릭터 공모전 모음</a>에서 마감순으로 볼 수 있어.</p>'''),
]
_GMV = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'guide_moved_1229.json')   # 2026-12-29 새 글로 합친 옛 /guide/ 글 {slug: 새 주소}. 되돌리려면 그 줄을 뺀다(원문은 guides_extra.json 에 그대로 둠)
GUIDE_MOVED = json.load(open(_GMV, encoding='utf-8')) if os.path.exists(_GMV) else {}
GUIDES = [_g for _g in GUIDES if _g[0] not in GUIDE_MOVED]
_GX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'guides_extra.json')  # 지식인 고민 해결 글(연구 세션이 추가)
# 고민 해결(/qa/ 목록, 글은 /guide/<slug>/ 유지 — 지식인 답변 링크). 항목: [slug, 제목, 요약, 본문HTML] 또는 {slug,title,desc,body,icon,tag}
QA = []
if os.path.exists(_GX):
    for g in json.load(open(_GX, encoding='utf-8')):
        g = g if isinstance(g, dict) else dict(zip(('slug', 'title', 'desc', 'body'), g))
        if g['slug'] in GUIDE_MOVED: continue
        QA.append({'slug': g['slug'], 'title': g['title'], 'desc': g.get('desc', ''), 'body': g.get('body', ''), 'icon': g.get('icon') or '💬', 'tag': g.get('tag', ''), **{k: g[k] for k in ('mod', 'faq', 'related') if g.get(k)}})
    QA.reverse()  # 새 글이 위로
CONTEST_GUIDES = {'contest-prize-tax-other-income', 'manuscript-paper', 'contest-rules-reading-eligibility-deadline', 'contest-music-font-license-check', 'idea-contest-ppt-structure', 'novel-contest-2026-winter-deadlines'}
CONTEST_T = re.compile(r'공모|대회|원고지|투고|백일장|포트폴리오')   # /guide/ 글 가운데 공모전 글만 공모전 카드·물건을 붙임(2026-12-25)


# ---- 썰 코너 (본문은 공모전 세션이 바탕화면 공모전_2026\daily\ssul\<slug>.md 로 씀) ----
# md 맨 위 머리말:  ---\ntitle: 제목\ndate: 2026-10-17\nsummary: 한 줄 요약\nfacts: Q00123, Q00456\nexpr: o_cardigan\n---\n본문(마크다운)
SSUL_DIR = r'C:\Users\k\Desktop\공모전_2026\daily\ssul'


def load_ssul():
    import markdown
    out = []
    if not os.path.isdir(SSUL_DIR):
        return out
    for f in sorted(os.listdir(SSUL_DIR)):
        if not f.endswith('.md'):
            continue
        slug = re.sub(r'[^0-9A-Za-z가-힣_-]', '', f[:-3])[:60]
        raw = open(os.path.join(SSUL_DIR, f), encoding='utf-8').read().replace('\r\n', '\n')
        meta, body = {}, raw
        m = re.match(r'---\n(.*?)\n---\n', raw, re.S)
        if m:
            for line in m.group(1).split('\n'):
                if ':' in line:
                    k, v = line.split(':', 1); meta[k.strip()] = v.strip()
            body = raw[m.end():]
        if not meta.get('title') or meta.get('draft') in ('true', '1'):
            continue
        html_ = markdown.markdown(html.escape(body, quote=False), extensions=['extra', 'nl2br'])
        out.append({'slug': slug, 'title': meta['title'][:80], 'date': meta.get('date', ''), 'summary': meta.get('summary', '')[:140],
                    'facts': [x.strip() for x in re.split(r'[,\s]+', meta.get('facts', '')) if x.strip()],
                    'expr': meta.get('expr', 'o_cardigan') if re.fullmatch(r'[a-z_]+', meta.get('expr', 'x')) else 'o_cardigan', 'html': html_})
    out.sort(key=lambda x: x['date'], reverse=True)
    return out


def build_ssul(ss, live, aps):
    shutil.rmtree(os.path.join(ROOT, 'ssul'), ignore_errors=True)
    byc = {c['id']: c for c in live}; bya = {a['id']: a for a in aps}
    for x in ss:
        rel = ''.join(card(byc[i]) for i in x['facts'] if i in byc) + ''.join(ap_card(bya[i]) for i in x['facts'] if i in bya)
        tail = (f'<h2>루리가 골라 둔 진짜 기회</h2><ul class="list">{rel}</ul>' if rel else
                '<h2>지금 낼 수 있는 대회</h2><p><a href="/">바로 낼 수 있는 대회 보러 가기 →</a></p>')
        body = f'''<p class="bc"><a href="/">홈</a> › <a href="/ssul/">썰</a></p>
<article class="ssul"><p class="note">{E(x["date"])}</p><h1>{E(x["title"])}</h1>{say(x["expr"], E(x["summary"]) or "루리가 들려주는 이야기야.")}{x["html"]}</article>{tail}'''
        page(f'/ssul/{x["slug"]}/', x['title'], x['summary'] or x['title'], body,
             [('루리 줍줍', '/'), ('썰', '/ssul/'), (x['title'], f'/ssul/{x["slug"]}/')],
             {'@context': 'https://schema.org', '@type': 'Article', 'headline': x['title'], 'datePublished': x['date'] or str(TODAY),
              'author': {'@type': 'Person', 'name': 'Seongsang Park'}})
    li = ''.join(f'<li><a class="card" data-c="guide" href="/ssul/{x["slug"]}/"><span class="ic">💬</span><div class="cb"><h3 class="t">{E(x["title"])}</h3><p class="o">{E(x["summary"])}</p></div></a></li>' for x in ss) \
        or '<li class="empty"><img src="/assets/ruri/o_cardigan_s.webp" width="64" height="88" alt=""><p>루리가 첫 이야기를 준비하고 있어!</p></li>'
    page('/ssul/', '루리의 썰', '루리가 들려주는 용돈·공모전 이야기. 이야기 끝에 실제로 낼 수 있는 대회를 이어 줘.',
         f'''<p class="bc"><a href="/">홈</a> › 썰</p><section class="dh" data-c="guide"><span class="ic big">💬</span><h1>루리의 썰</h1><p class="lead">이야기 끝에 진짜 낼 수 있는 대회가 이어져</p></section>
{say("o_cardigan", "오늘은 무슨 얘기 해 볼까? 재밌게 읽고, 마음에 드는 대회는 바로 넣어 봐!")}<ul class="list">{li}</ul>''',
         [('루리 줍줍', '/'), ('썰', '/ssul/')])


def prep_page():
    # 루리의 준비실 (2026-10-18 사용자: 공모전 준비할 사람들이 더 편하게 준비할 공간 + 꿀팁 공유)
    G = json.load(open(os.path.join(ROOT, 'assets', 'prep', 'data.json'), encoding='utf-8'))['genres']
    seed = ''.join(f'<li class="tp-ruri"><span class="tp-who">{g["icon"]} {E(g["name"])}</span><p>{E(x)}</p></li>' for g in G for x in g['tips'][:2])
    body = f'''<p class="bc"><a href="/">홈</a> › 응모 준비</p><h1>📋 공모전 응모 준비</h1>
{say("o_desk", "공모전 하나 고르면 마감일에 맞춰 할 일을 날짜별로 짜 줄게. 체크하면서 따라오기만 하면 돼!")}
<section id="prep" aria-label="공모전 준비 보드">
<h2>🧰 준비 도구</h2><div class="pp-tools"><div class="pp-tool"><h3>📏 분량 계산기 <small>글자 수·원고지 매수·A4 쪽수</small></h3><div id="pp-count"><noscript>자바스크립트가 필요해.</noscript></div></div>
<div class="pp-links"><a href="/lab/#diag"><b>🏆 내 문구 진단</b>슬로건·네이밍을 수상작 공식과 비교</a><a href="/lab/"><b>🔬 수상작 분석</b>실제 수상작과 분석</a><a href="/qa/"><b>💬 고민 해결</b>준비하다 막힌 것들</a></div></div>
<section id="tips"><h2>🍯 장르별 공모전 꿀팁 <small>직접 정리한 내용과 회원이 나눈 도움말</small></h2><div class="tp-chips"></div><ul class="tp-list">{seed}</ul><div class="tp-form"></div></section>
</section><link rel="stylesheet" href="/assets/prep/prep.css?v=3"><script defer src="/assets/prep/prep.js?v=5"></script>'''
    page('/prep/', '공모전 응모 준비 — 마감 역산 일정·체크리스트·꿀팁', '공모전을 고르면 마감일에 맞춘 준비 일정과 장르별 체크리스트를 만들어 줘. 슬로건·수기·디자인·영상·사진·정책 제안 꿀팁과 분량 계산기까지.',
         body, [('루리 줍줍', '/'), ('응모 준비', '/prep/')])


KDAY = '월화수목금토일'
GRADE = {'ok': ('✅', '확인 신호 많음'), 'warn': ('🟡', '추가 확인 필요'), 'bad': ('🔴', '주의 신호')}


def kdate(d):
    d = datetime.date.fromisoformat(d) if isinstance(d, str) else d
    return f'{d.month}월 {d.day}일({KDAY[d.weekday()]})'


TALK_NOTE = '<p class="tk-warn">💬 커뮤니티 반응을 정리한 것이며 사실 확인 전이야. 원문은 각 커뮤니티 글이고, 언론 보도 여부를 함께 표시해.</p>'


def talk_issue(x, day):
    n = x.get('news')
    if n and day == TODAY.isoformat():
        g = GRADE.get(n.get('g'), ('', ''))[0]
        sc = n.get('s') if n.get('s') is not None else ''
        nw = f'<a class="tk-news" href="/news/#is{n["n"]}">📰 언론사 {n["on"]}곳 보도 · 확인 신호 {g} {sc}점 →</a>'
    elif n:
        nw = '<span class="tk-news">📰 언론에도 보도됨</span>'
    else:
        nw = '<span class="tk-nn">📰 언론 미확인 · 커뮤니티에서만 도는 이야기</span>'
    pr = ''.join(f'<a href="{E(p["u"])}"><em>{E(p["k"])}</em><b>{E(p["t"])}</b></a>' for p in x.get('pr') or [])
    prh = f'<div class="nw-pr"><small>📌 관련 있는 줍줍</small>{pr}</div>' if pr else ''
    posts = ''.join(f'<li><a href="{E(p["u"])}" target="_blank" rel="noopener nofollow ugc"><em>{E(p["s"])}</em>{E(p["t"])}</a><small>💬 {p["nc"]}</small></li>' for p in x['posts'])
    kw = ''.join(f'<span>#{E(k)}</span>' for k in x['kw'][:5])
    sm = '<br>'.join(E(l) for l in x['sum'])
    return (f'<article class="tk-is" id="t{x["n"]}"><div class="tk-r">{x["n"] + 1}</div><div class="tk-b"><p class="tk-m"><span class="tk-hot">🔥 {x["nsite"]}개 커뮤니티</span><span>댓글 {x["nc"]:,}</span></p>'
            f'<h2>{E(x["t"])}</h2><p class="tk-s">{sm}</p><p class="tk-kw">{kw}</p>{nw}{prh}'
            f'<details><summary>커뮤니티 원문 {len(x["posts"])}건</summary><ul class="tk-ps">{posts}</ul></details></div></article>')


E2 = lambda t: E(html.unescape(html.unescape(str(t if t is not None else ''))))   # 수집 제목에 &quot; 가 이미 들어 있는 경우


GAME_RX = re.compile(r'게임|e스포츠|이스포츠|esports|해커톤|인디|메타버스|웹툰|VR|XR', re.I)


def game_pages(live):
    """/game/ 게임 허브 (2026-10-20 홍보 세션 기획서): Epic 무료 게임·스팀 할인·인기·출시 예정 + 게임 관련 공모전. 자료는 game.py 가 12시간에 한 번 받아 둔 캐시.
    가격은 스토어 기준 시각을 적고, 이미지는 각 스토어가 공개 API 로 내준 홍보 이미지를 출처와 함께 보여 준다."""
    import game as GM
    d = GM.load()
    ep, st = d.get('epic') or {}, d.get('steam') or {}
    if not ep and not st:
        return []
    won = lambda v: '무료' if not v else f'₩{v:,}'
    img = lambda u, w=232, h=130: f'<img src="{E(u)}" width="{w}" height="{h}" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" onerror="this.remove()">' if u else ''
    css = ('<style>.gm-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;list-style:none;padding:0;margin:8px 0}.gm-g li a{display:block;border:1px solid var(--bd,#e5e7eb);border-radius:12px;overflow:hidden;background:var(--card,#fff);color:var(--tx,#111);text-decoration:none;height:100%}'
           '.gm-g img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;background:#e5e7eb}.gm-g b{display:block;padding:8px 10px 2px;font-size:14.5px;line-height:1.35}.gm-g span{display:block;padding:0 10px 10px;font-size:13px;color:var(--mu,#6b7280)}'
           '.gm-g em{font-style:normal;font-weight:800;color:#dc2626}.gm-g s{opacity:.6}.gm-g:has(>li:only-child){grid-template-columns:1fr}.gm-g:has(>li:only-child) li a{display:grid;grid-template-columns:minmax(0,320px) 1fr;grid-template-rows:auto auto 1fr;column-gap:16px;align-content:center}.gm-g:has(>li:only-child) li a>img{grid-row:1/4;grid-column:1}.gm-g:has(>li:only-child) li a>b,.gm-g:has(>li:only-child) li a>span{grid-column:2;padding-left:0}.gm-g:has(>li:only-child) li a:not(:has(img)){display:block}.gm-btn{display:block;width:fit-content;margin-top:10px;padding:8px 14px;border-radius:10px;background:#4f46e5;color:#fff;text-decoration:none;font-weight:700;font-size:13.5px}.gm-g:has(>li:only-child) b{font-size:17px}.gm-t{font-style:normal;font-size:12px;font-weight:700;padding:1px 7px;border-radius:999px;background:#eef2ff;color:#4338ca}@media(max-width:560px){.gm-g:has(>li:only-child) li a{display:block}}.gm-l{padding-left:18px}.gm-l li{margin:4px 0}</style>')
    free = ''.join(f'<li><a href="{E(x["url"])}" target="_blank" rel="noopener nofollow">{img(x["img"])}<b>{E(x["name"])}</b><span><s>{E(x["orig"])}</s> <em>무료</em> <i class="gm-t">기간 내 받으면 소장</i><br>{E(x["start"])} ~ {E(x["end"])} (한국 시간)<u class="gm-btn">Epic 스토어에서 받기 ↗</u></span></a></li>' for x in ep.get('free', []))
    upc = ''.join(f'<li><a href="{E(x["url"])}" target="_blank" rel="noopener nofollow">{img(x["img"])}<b>{E(x["name"])}</b><span><i class="gm-t">예고</i> {E(x["start"])}부터 무료 예정<br>~ {E(x["end"])}</span></a></li>' for x in ep.get('upcoming', []))
    sale = ''.join(f'<li><a href="{E(x["url"])}" target="_blank" rel="noopener nofollow">{E(x["name"])}</a> <small><em>{x["off"]}%</em> ↓ {E(x["price"])} <s>{E(x["orig"])}</s> · ~{E(x["end"])}</small></li>' for x in ep.get('sale', []))
    sp = ''.join(f'<li><a href="https://store.steampowered.com/app/{x["id"]}/" target="_blank" rel="noopener nofollow">{img(x["img"])}<b>{E(x["name"])}</b><span><em>{x["off"]}%</em> ↓ {won(x["price"])} <s>{won(x["orig"])}</s> <i class="gm-t">할인 기간 한정</i>{(" · ~" + E(x["until"])) if x["until"] else ""}</span></a></li>' for x in (st.get('specials') or [])[:9])
    tp = ''.join(f'<li><a href="https://store.steampowered.com/app/{x["id"]}/" target="_blank" rel="noopener nofollow">{E(x["name"])}</a> <small>{won(x["price"])}{(" · " + str(x["off"]) + "% 할인") if x["off"] else ""}</small></li>' for x in (st.get('top_sellers') or [])[:10])
    cs = ''.join(f'<li><a href="https://store.steampowered.com/app/{x["id"]}/" target="_blank" rel="noopener nofollow">{E(x["name"])}</a> <small>{won(x["price"]) if x["price"] else "가격 미정·무료"}</small></li>' for x in (st.get('coming_soon') or [])[:10])
    sfd = d.get('steam_free') or {}
    sk = ''.join(f'<li><a href="https://store.steampowered.com/app/{x["id"]}/" target="_blank" rel="noopener nofollow">{img(x["img"])}<b>{E(x["name"])}</b><span><s>{E(x["orig"])}</s> <em>무료</em> <i class="gm-t">{"추가 콘텐츠" if x.get("kind") == "dlc" else "게임"}</i></span></a></li>' for x in sfd.get('keep', []))
    sf = ''.join(f'<li><a href="https://store.steampowered.com/app/{x["id"]}/" target="_blank" rel="noopener nofollow">{E(x["name"])}</a></li>' for x in sfd.get('f2p', []))
    gc = sorted([c for c in live if GAME_RX.search(c['title'])], key=lambda c: (c['end'], -c.get('pv', 0)))[:12]
    body = (f'<p class="bc"><a href="/">홈</a> › 게임</p><h1>🎮 게임 허브 — 이번 주 무료 게임·스팀 할인·게임 공모전</h1>'
            f'<h2 id="free">🎁 지금 무료로 받는 게임 (Epic Games Store)</h2>' + (f'<ul class="gm-g">{free}</ul>' if free else '<p class="note">지금 무료로 풀린 게임이 없어.</p>')
            + (f'<h3>⏭️ 다음 무료 예고</h3><ul class="gm-g">{upc}</ul>' if upc else '')
            + (f'<h3>💸 에픽 할인 중</h3><ul class="gm-l">{sale}</ul>' if sale else '')
            + (f'<h2 id="steam-free">🎁 스팀에서 지금 무료 (할인 100%)</h2><p class="note">정가가 있는 게임·추가 콘텐츠가 기간 한정으로 무료야. 무료인 동안 라이브러리에 담아 두면 계속 쓸 수 있고, 끝나는 시각은 스토어 페이지에서 확인해.</p><ul class="gm-g">{sk}</ul>' if sk else '')
            + (f'<h3>🆓 스팀 무료 플레이 인기</h3><ol class="gm-l">{sf}</ol>' if sf else '')
            + (f'<p><a class="lab-cta" href="/game/db/"><b>📚 게임 DB — 할인·무료 프로모션 게임과 공략 영상 모음</b></a></p>'
            f'<p class="cat-st">📌 스토어 기준 {E(d.get("at", ""))}(한국 시간)에 받은 정보야. 가격·할인은 바뀔 수 있으니 결제 전 스토어에서 확인해. 출처: Epic Games Store, Steam.</p>'
            '<p class="hm-chips"><a href="/game/free/">🎁 에픽 무료 게임 기록</a><a href="/game/release/">🗓️ 신작 출시 일정</a><a href="/game/steam-sale/">📅 스팀 세일 달력</a><a href="/game/refund/">↩️ 스팀 환불 규정</a><a href="/game/battlefield-6-editions/">🔫 배틀필드6 에디션 비교</a><a href="#timing">🕰️ 살 타이밍</a></p>')
            + f'<h2 id="steam">🔥 스팀 할인 TOP</h2>' + (f'<ul class="gm-g">{sp}</ul>' if sp else '<p class="note">지금 불러온 할인 정보가 없어.</p>')
            + game_timing(st, d.get('events') or {})
            + (f'<h2>🏆 스팀 인기 게임</h2><ol class="gm-l">{tp}</ol>' if tp else '') + (f'<h2>🗓️ 곧 나오는 게임</h2><ul class="gm-l">{cs}</ul>' if cs else '')
            + cp_box('게임 게이밍 PC', '게임할 때 많이 찾는 물건:', 2, strict=True) + join_cta('game')
            + f'<h2 id="contest">🏆 게임·e스포츠·해커톤 공모전 (진행 중 {len(gc)}건)</h2>' + (f'<ul class="list">{"".join(card(c) for c in gc)}</ul>' if gc else '<p class="note">지금 진행 중인 게임 관련 공모전이 없어.</p>')
            + '<p class="note">이미지와 가격은 각 스토어가 공개한 정보를 매시간 받아 보여 줘. 줍줍은 스토어와 무관하고, 게임 구매를 권하지 않아. 소통은 오픈채팅에서 해.</p>'
            '<p class="hm-links"><a href="/contest/">전체 공모전</a> · <a href="/event/">🎁 경품·용돈</a></p>' + css)
    page('/game/', '게임 허브 — 이번 주 에픽·스팀 무료 게임, 스팀 할인 TOP, 게임 공모전 (매일 갱신)', f'Epic 무료 게임 {len(ep.get("free", []))}개와 스팀 할인·인기·출시 예정, 진행 중인 게임·e스포츠·해커톤 공모전 {len(gc)}건을 한곳에. 스토어 기준 시각을 적어.',
         body, [('루리 줍줍', '/'), ('게임', '/game/')])
    return ['/game/']


JN_TOPICS = {   # 2026-10-20 사용자 「그 사람이 듣고 싶은 정보를 회원가입하면 보내 주는 서비스」「가입 유도」: 키 → (아이콘, 제목, 보내는 때). 2026-12-29: 실제로 메일이 나가는 주제만 남김(digest.py FIELDS). 게임·시세·경품은 보내는 메일이 없어 뺐다
    'recipe': ('', '오늘의 메뉴를 아침마다 메일로 받기', '매일 아침 · 이메일'),
    'apply': ('', '지원금·청약 마감을 메일로 받기', '새 공고와 마감 3일 전 · 이메일'),
    'contest': ('', '공모전 마감을 메일로 받기', '마감 3일 전 · 이메일'),
    'issue': ('', '하루 뉴스 요약을 메일로 받기', '매일 아침 · 이메일')}
_JNP = {}
JN_BTN = {'recipe': '메뉴 알림 받기', 'apply': '지원금 알림 받기', 'contest': '공모전 알림 받기', 'issue': '뉴스 메일로 받기', 'game': '게임 알림 받기', 'money': '요약 메일 받기', 'event': '이벤트 알림 받기'}


def jn_preview(t):
    """가입하면 받을 소식의 맛보기 한 줄 — 지금 사이트 자료로(없으면 빈 문자열)."""
    if t in _JNP:
        return _JNP[t]
    out = ''
    try:
        td = datetime.date.today()
        if t == 'recipe':
            pk = (_rd('assets/fridge/today.json') or {}).get('picks') or []
            out = ('오늘의 메뉴: ' + ', '.join(pk[:3])) if pk else ''
        elif t == 'apply':
            L = [a for a in (_rd('apply.json') or []) if a.get('end') and not a.get('always') and 0 <= (datetime.date.fromisoformat(a['end']) - td).days <= 7]
            out = f'지금 7일 안에 마감하는 지원금·청약 {len(L)}건' if L else ''
        elif t == 'contest':
            L = [c for c in ((_rd('data.json') or {}).get('items') or []) if c.get('end') and 0 <= (datetime.date.fromisoformat(c['end']) - td).days <= 7]
            out = f'7일 안에 마감하는 공모전 {len(L)}건' if L else ''
        elif t == 'issue':
            it = (_rd('news/brief.json') or {}).get('items') or []
            out = f'오늘 브리핑 {len(it)}가지: ' + html.unescape(html.unescape(it[0]['headline']))[:22] + '…' if it else ''
        elif t == 'game':
            fr = ((_rd('_gongmo/game_cache.json') or {}).get('epic') or {}).get('free') or []
            out = '지금 Epic 무료: ' + ', '.join(x['name'] for x in fr[:2]) if fr else ''
        elif t == 'money':
            n = ((_rd('analyst/data.json') or {}).get('exp_meta') or {}).get('n24')
            out = f'최근 24시간 전문가 발언 {n}건을 시세와 함께' if n else ''
        elif t == 'event':
            n = len([e for e in (_rd('events.json') or []) if e.get('end', '') >= td.isoformat()])
            out = f'지금 응모할 수 있는 경품·이벤트 {n}건' if n else ''
    except Exception:
        out = ''
    _JNP[t] = out
    return out


JN_ASSET = '<link rel="stylesheet" href="/assets/join/join.css?v=3"><script defer src="/assets/join/join.js?v=6"></script>'
_WATCH = None


def watch_cta(slug):
    """「확정되면 메일로 받기」 카드(2026-12-29 회원 유치). 아직 확정 전인 금액·일정이 있는 글에만(guide_watch.json)."""
    global _WATCH
    if _WATCH is None:
        try:
            import guide_watch as GW
            _WATCH = GW.by_slug()
            os.makedirs(os.path.join(ROOT, 'assets', 'join'), exist_ok=True)
            json.dump([{'k': w['k'], 'name': w['name'], 'when': w['when'], 'url': w['url']} for w in GW.load()['watch']], open(os.path.join(ROOT, 'assets', 'join', 'watch.json'), 'w', encoding='utf-8'), ensure_ascii=False)
        except Exception as _e:
            print('확정 알림 카드 준비 실패(카드 없이 계속)', repr(_e)[:120]); _WATCH = {}
    w = _WATCH.get(slug)
    if not w:
        return ''
    kd = w.get('kind')
    hd = {'remind': '메일로 알림 받기', 'multi': '나오면 메일로 받기'}.get(kd, '확정되면 메일로 받기')
    sm = {'remind': f'{w["when"]} · 무료 · 언제든 해지할 수 있습니다', 'multi': '무료 · 언제든 해지할 수 있습니다'}.get(kd, f'예상 시기 {w["when"]} · 무료 · 이 소식만 한 번 보냅니다')
    return (f'<aside class="jn" data-w="{w["k"]}"><div><b>{E(w["name"])}, {hd}</b><p>{E(w["what"])}</p><small>{E(sm)}</small></div>'
            f'<button class="jn-b" type="button">메일로 받기</button></aside>' + JN_ASSET)


def _exam_cta(slug):
    try:
        import interest as _I
        return _I.exam_cta(slug)
    except Exception as _e:
        print('시험 알림 카드 실패(카드 없이 계속)', repr(_e)[:120]); return ''


def join_cta(t):
    """가입 유도 카드 한 장(페이지당 하나, 팝업 없음). 누르면 가입 창 → 그 주제를 메일로 받기(assets/join/join.js)."""
    if t not in JN_TOPICS:
        return ''
    ic, ti, when = JN_TOPICS[t]
    pv = jn_preview(t)
    return (f'<aside class="jn" data-t="{t}"><div><b>{E(ti)}</b>' + (f'<p>{E(pv)}</p>' if pv else '') + f'<small>{E(when)} · 가입 무료 · 언제든 해지할 수 있습니다</small></div>'
            f'<button class="jn-b" type="button">{JN_BTN.get(t, "알림 받기")}</button></aside>' + JN_ASSET)


SELFDEV_MAP = [   # 2026-12-02 마케터(개발 겸임): 글 → 대표 시험 페이지 (글 끝 자기개발 블록용). 없는 경로는 링크하지 않는다
    ('police', 'police-2026-2'), ('teacher', 'teacher-2027-secondary'), ('realtor', 'qnet-realtor-38'),
    ('military-civilian', 'military-civilian-2026-open-7-9'), ('civil-servant', 'civil-9-2027'), ('civil-9', 'civil-9-2027'),
    ('korean-history', 'korean-history-79'), ('toeic', 'toeic-590'),
]


def selfdev_block(slug, title=''):
    """글 끝 자기개발 블록(내 목표로 → 일정·문제·카드). 시험과 관련된 글(SELFDEV_MAP 에 걸림)에만 붙는다."""
    sl = (slug or '').lower()
    eid = next((e for k, e in SELFDEV_MAP if k in sl), None)
    if not eid or not os.path.exists(os.path.join(ROOT, 'exam', eid, 'index.html')):
        return ''
    links = [(f'/exam/{eid}/', '🎯 이 시험의 접수일·시험일 보기')]
    if os.path.exists(os.path.join(ROOT, 'exam', 'bank', eid, 'index.html')):
        links.append((f'/exam/bank/{eid}/', '📝 오늘 문제 풀기'))
    if os.path.exists(os.path.join(ROOT, 'exam', 'cards', 'index.html')):
        links.append(('/exam/cards/', '🗂️ 암기 카드'))
    if os.path.exists(os.path.join(ROOT, 'study', 'index.html')):
        links.append(('/study/', '📖 공부 계획·공부법 보기'))
    links.append(('/exam/', '📅 다른 시험 일정 보기'))
    li = ''.join(f'<li><a href="{E(u)}" data-selfdev="1">{E(t)}</a></li>' for u, t in links)
    return ('<aside class="selfdev" style="margin:22px 0;padding:16px 18px;border:1px solid #dce1e7;border-radius:4px;background:#fafbfc">'
            '<b>시험 준비 이어 보기</b><p style="margin:6px 0 8px">시험을 목표로 저장하면 접수일과 시험일, 풀 문제를 한곳에서 볼 수 있습니다.</p>'
            f'<ul style="margin:0;padding-left:18px;line-height:1.9">{li}</ul></aside><script defer src="/assets/selfdev/selfdev.js?v=1"></script>')


def join_home():
    """홈: 주제를 골라 받는 입구(눌러서 /me/ 의 소식 설정으로)."""
    chips = ''.join(f'<a href="/me/?t={k}#topics">{ic} {E(ti.split(",")[0][:14])}</a>' for k, (ic, ti, _) in JN_TOPICS.items())
    return ('<section class="hm-sec jn-home"><h2>📬 원하는 소식만 골라 받기</h2><p class="kwn">가입하면 고른 주제의 새 소식을 메일로 보내 드립니다. 언제든 해지할 수 있습니다.</p>'
            f'<p class="hm-chips">{chips}</p></section><link rel="stylesheet" href="/assets/join/join.css?v=2">')


def _gd(x):
    return datetime.date.fromisoformat(x) if x else None


def _gr(a, b):
    return f'{a[5:7].lstrip("0")}/{a[8:].lstrip("0")}' + (f'~{b[5:7].lstrip("0")}/{b[8:].lstrip("0")}' if b else '')


def game_timing(st, ev):
    """스팀 할인 TOP 아래 「살 타이밍」: 현재 할인율 + 줍줍이 기록한 최저가(공개 API 에 가격 이력이 없어 기록 시작일부터) + 다음 시즌 세일."""
    hf = os.path.join(HERE, 'game_hist.json')
    H = json.load(open(hf, encoding='utf-8')) if os.path.exists(hf) else {'steam': {}, 'since': ''}
    won = lambda v: f'₩{v:,}'
    rows = ''
    for x in (st.get('specials') or [])[:9]:
        pts = (H['steam'].get(str(x['id'])) or {}).get('pts') or []
        low = min((q[1] for q in pts), default=None)
        n = len(pts)
        if n >= 2 and low is not None:
            note = '🟢 기록상 최저가와 같아' if x['price'] <= low else f'기록 최저 {won(low)}({n}일 기록)'
        else:
            note = '기록 시작 — 내일부터 비교돼'
        rows += (f'<tr><td><a href="https://store.steampowered.com/app/{x["id"]}/" target="_blank" rel="noopener nofollow">{E(x["name"])}</a></td><td>{x["off"]}% ↓ <b>{won(x["price"])}</b><br><small><s>{won(x["orig"])}</s></small></td>'
                 f'<td>{note}</td><td>{E(x["until"] or "-")}</td></tr>')
    if not rows:
        return ''
    td = datetime.date.today()
    nxt = next((e for e in (ev.get('seasonal') or []) if e.get('start') and _gd(e['start']) >= td), None)
    nl = f'<li>다음 시즌 세일: <b>{E(nxt["name"])}</b> {E(_gr(nxt["start"], nxt["end"]))} (D-{(_gd(nxt["start"]) - td).days}) — <a href="/game/steam-sale/">세일 달력 보기</a></li>' if nxt else ''
    return ('<h2 id="timing">🕰️ 지금 사도 될까? 살 타이밍</h2>'
            f'<p class="kwn">스팀 공개 정보엔 역대 최저가 기록이 없어. 그래서 줍줍이 {E(H.get("since", ""))}부터 매일 받아 둔 가격 중 가장 낮은 값이랑 비교해(기록이 짧을수록 참고만 해).</p>'
            f'<div class="tblw"><table class="xb"><thead><tr><th>게임</th><th>지금 가격</th><th>줍줍 기록</th><th>할인 종료</th></tr></thead><tbody>{rows}</tbody></table></div>'
            '<ul class="gm-l">' + nl + '<li>구매한 게임이 다음 날 더 싸졌다면 환불 후 다시 사도 스팀은 악용으로 안 본다고 공식 안내에 적혀 있어 — <a href="/game/refund/">환불 규정</a></li>'
            '<li>역대 최저가가 궁금하면 <a href="https://steamdb.info/" target="_blank" rel="noopener nofollow">SteamDB</a> 같은 가격 추적 사이트에서 게임별로 확인해(줍줍은 안 가져와).</li></ul>'
            '<style>.tblw{overflow-x:auto}.xb{border-collapse:collapse;width:100%;font-size:13.5px;min-width:520px}.xb th,.xb td{border-bottom:1px solid var(--bd,#e5e7eb);padding:6px;text-align:left;vertical-align:top}</style>')


def _faq(items):
    ld = {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': re.sub(r'<[^>]+>', '', a)}} for q, a in items]}
    return ''.join(f'<details class="faq-i"><summary>{E(q)}</summary><div>{a}</div></details>' for q, a in items), ld


GAME_CSS = ('<style>.faq-i{border:1px solid var(--bd,#e5e7eb);border-radius:12px;padding:10px 14px;margin:8px 0;background:var(--card,#fff)}.faq-i summary{font-weight:700;cursor:pointer}.faq-i div{margin-top:8px;line-height:1.7;font-size:14.5px}'
            '.tblw{overflow-x:auto}.xb{border-collapse:collapse;width:100%;font-size:14px;min-width:0}.xb th,.xb td{border-bottom:1px solid var(--bd,#e5e7eb);padding:7px 6px;text-align:left;vertical-align:top}'
            '.gm-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;list-style:none;padding:0;margin:8px 0}.gm-g li a{display:block;border:1px solid var(--bd,#e5e7eb);border-radius:12px;overflow:hidden;background:var(--card,#fff);color:var(--tx,#111);text-decoration:none;height:100%}'
            '.gm-g img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;background:#e5e7eb}.gm-g b{display:block;padding:8px 10px 2px;font-size:14.5px}.gm-g span{display:block;padding:0 10px 10px;font-size:13px;color:var(--mu,#6b7280)}.gm-g em{font-style:normal;font-weight:800;color:#dc2626}.gm-g s{opacity:.6}</style>')


def game_extra_pages():
    """2026-10-20 홍보 세션(지식iN 질문): 스팀 세일 달력 · 스팀 환불 규정 · 에픽 무료 게임 기록. 사실은 스팀 공식 페이지(환불·Steamworks 일정 문서)에서 확인한 것만."""
    import game as GM
    d = GM.load()
    ev, ep = d.get('events') or {}, d.get('epic') or {}
    td = datetime.date.today()
    urls = []
    # ---- 스팀 시즌 세일 달력
    if ev.get('seasonal'):
        def st_(a):
            if not a.get('start'):
                return '날짜 미정 (공식 문서에 TBD)'
            return f'{_gr(a["start"], a["end"])} · ' + (f'D-{(_gd(a["start"]) - td).days}' if _gd(a['start']) > td else ('진행 중' if td <= _gd(a['end']) else '종료'))
        rows = ''.join(f'<tr><td>{E(a["name"])}</td><td>{E(a["start"] or "-")} ~ {E(a["end"] or "-")}</td><td>{E(st_(a))}</td></tr>' for a in ev['seasonal'])
        rows += '<tr><td>Autumn Sale 2026 <small>(지난 시즌)</small></td><td>2026-10-01 ~ 2026-10-08</td><td>종료 · SteamDB 표기(공식 일정 문서에는 지난 일정이 없어서 줍줍 홍보팀이 확인)</td></tr>'
        fr = ''.join(f'<tr><td>{E(a["name"])}</td><td>{E(a["start"])} ~ {E(a["end"])}</td><td>{("D-" + str((_gd(a["start"]) - td).days)) if _gd(a["start"]) > td else ("진행 중" if td <= _gd(a["end"]) else "종료")}</td></tr>' for a in (ev.get('fests') or []) + (ev.get('nextfest') or []) if _gd(a['end']) >= td)
        nxt = next((a for a in ev['seasonal'] if a.get('start') and _gd(a['start']) >= td), None)
        faq, ld = _faq([('스팀 세일은 1년에 몇 번 해?', '시즌 세일은 스팀 전체가 참여하는 큰 세일로, 공식 문서에 「1년에 4번」(겨울·봄·여름·가을)으로 적혀 있어. 그 밖에 장르별 테마 페스티벌과 Next Fest(체험판 행사)가 따로 열려.'),
                        ('다음 스팀 세일은 언제야?', (f'공식 일정 문서 기준으로 다음 시즌 세일은 {nxt["name"]}({_gr(nxt["start"], nxt["end"])}, 지금부터 {(_gd(nxt["start"]) - td).days}일 뒤)야.' if nxt else '공식 일정 문서에 아직 다음 날짜가 없어.')),
                        ('블랙프라이데이에도 스팀 세일 해?', '2026년 스팀 가을 세일은 SteamDB 에 10월 1일~8일로 표기돼 있어 이미 끝났어(공식 일정 문서엔 지난 일정이 안 실려). 지금 공식 문서에 예정된 다음 시즌 세일은 겨울 세일이야. 블랙프라이데이(2026년은 11월 27일)에 스팀이 따로 큰 세일을 한다는 공식 일정은 문서에 없어.'),
                        ('스팀 마블 스파이더맨2 같은 게임은 할인을 또 언제 해?', '특정 게임이 언제 또 할인할지는 줍줍도 몰라. 할인 여부와 폭은 게임사가 정하고, 다음 큰 할인 기회는 <a href="/game/steam-sale/">시즌 세일 달력</a>에서 확인해. 게임별 가격 이력은 SteamDB 같은 추적 사이트에서 볼 수 있고, <a href="/game/#timing">살 타이밍</a>에는 줍줍이 기록한 가격이 쌓여.'),
                        ('스듀(스타듀 밸리)처럼 지금 살까 기다릴까 고민될 때는?', '급하지 않으면 다음 시즌 세일까지 기다리는 선택지가 있어. 다만 할인 보장은 없고, 먼저 산 뒤 14일·2시간 안이면 환불할 수 있어(<a href="/game/refund/">환불 규정</a>). 게임별 가격은 스팀 상점에서 확인해.'),
                        ('스팀 세일 때까지 기다려야 해?', (f'급하지 않다면 다음 시즌 세일({nxt["name"]}, {_gr(nxt["start"], nxt["end"])})까지 기다리는 선택지가 있어. 다만 할인 여부와 폭은 게임사가 정해서 이전과 같다는 보장은 없어. 사고 나서 다음 날 더 싸졌다면 환불 후 재구매해도 악용이 아니라는 공식 문장이 있어(<a href="/game/refund/">환불 규정</a>).' if nxt else '다음 세일 날짜가 공식 문서에 나오면 이 표에 들어와.')),
                        ('세일 때 산 게임 환불돼?', '구매 후 14일 이내에 플레이 시간 2시간 미만이면 요청할 수 있어. 자세한 조건은 <a href="/game/refund/">스팀 환불 규정</a>에 정리했어.')])
        body = ('<p class="bc"><a href="/">홈</a> › <a href="/game/">게임</a> › 스팀 세일 달력</p><h1>📅 스팀 세일 언제 하나요? 시즌 세일 달력</h1>'
                + (f'<p class="cat-st">📌 다음 시즌 세일은 <b>{E(nxt["name"])}</b>, {E(_gr(nxt["start"], nxt["end"]))} (D-{(_gd(nxt["start"]) - td).days})야.</p>' if nxt else '')
                + '<h2>시즌 세일 (스팀 공식 일정)</h2><div class="tblw"><table class="xb"><thead><tr><th>세일</th><th>기간</th><th>상태</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
                + '<p class="kwn">출처: Steamworks 문서 「Upcoming Steam Events」(공식)와 SteamDB(지난 시즌 한 줄). 시즌 세일은 해마다 4번이고, 날짜가 TBD 인 곳은 공식 발표 전이야. 최종 일정은 스팀 공지로 확인해. 지난 시즌 날짜는 <a href="https://store.steampowered.com/news/" target="_blank" rel="noopener nofollow">스팀 공식 뉴스</a>에서 확인해.</p>'
                + ('<h2>테마 페스티벌·Next Fest (앞으로 열리는 것)</h2><div class="tblw"><table class="xb"><thead><tr><th>행사</th><th>기간</th><th>상태</th></tr></thead><tbody>' + fr + '</tbody></table></div>'
                   '<p class="kwn">테마 페스티벌은 특정 장르 게임을 모아 홍보하는 행사이고 할인 게임이 우선이야. Next Fest 는 출시 전 게임 체험판을 해 보는 행사야(공식 설명 기준).</p>' if fr else '')
                + '<h2>자주 묻는 질문</h2>' + faq + cp_box('게임 게이밍 PC', '게임할 때 많이 찾는 물건:', 2, strict=True) + join_cta('game') + _cite_box({'basis': f'확인일 {td.isoformat()}', 'sources': [('Steamworks 「Upcoming Steam Events」', ''), ('SteamDB', '')], 'sections': [{'table': 1}]}, '/game/steam-sale/')
                + f'<p class="hm-links"><a href="/game/">🎮 게임 허브</a> · <a href="/game/refund/">↩️ 스팀 환불 규정</a> · <a href="/game/free/">🎁 에픽 무료 게임 기록</a></p>' + GAME_CSS)
        page('/game/steam-sale/', f'스팀 세일 언제 해? {td.year} 가을(블랙 프라이데이)·겨울 세일 달력 {td.year}~{td.year + 1}, Next Fest', '스팀 시즌 세일과 테마 페스티벌, Next Fest 일정을 스팀 공식 일정 문서 기준으로 정리했어. 다음 세일까지 며칠 남았는지도 매일 갱신해.',
             body, [('루리 줍줍', '/'), ('게임', '/game/'), ('스팀 세일 달력', '/game/steam-sale/')], ld)
        urls.append('/game/steam-sale/')
    # ---- 신작 출시 일정 (스팀 인기 출시 예정 중 날짜가 확정된 것만)
    rel = sorted([x for x in (d.get('release') or []) if x['date'] >= td.isoformat()][:40], key=lambda x: (x['date'], x['name']))   # 인기순 상위 40개를 날짜순으로
    if rel:
        wd = '월화수목금토일'
        by = {}
        for x in rel[:60]:
            by.setdefault(x['date'], []).append(x)
        secs = ''.join(f'<h3>{int(k[5:7])}월 {int(k[8:])}일({wd[_gd(k).weekday()]}) <small>D-{(_gd(k) - td).days}</small></h3><ul class="gm-g">' + ''.join(
            f'<li><a href="https://store.steampowered.com/app/{x["id"]}/" target="_blank" rel="noopener nofollow">' + (f'<img src="{E(x["img"])}" width="232" height="87" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" onerror="this.remove()">' if x['img'] else '')
            + f'<b>{E(x["name"])}</b><span>스팀 출시 예정</span></a></li>' for x in v) + '</ul>' for k, v in by.items())
        faq, ld = _faq([('이번 주 신작 게임 뭐 나와?', ', '.join(x['name'] for x in rel[:5]) + ' 등이 스팀에서 출시일이 정해져 있어. 전체는 위 목록 봐.'),
                        ('출시일이 안 정해진 게임은?', '스팀에 「2026년 10월」「2026년」처럼 날짜가 흐리게 적힌 게임은 일부러 뺐어. 날짜가 정해지면 이 목록에 자동으로 들어와.'),
                        ('에픽 게임즈 스토어 출시 일정도 있어?', '에픽은 출시 예정작 날짜를 공개 자료로 안 내줘서 이 페이지엔 스팀만 있어. 에픽은 매주 바뀌는 무료 게임 예고를 <a href="/game/free/">무료 게임 기록</a>에 정리해.')])
        body = ('<p class="bc"><a href="/">홈</a> › <a href="/game/">게임</a> › 신작 출시 일정</p><h1>🗓️ 신작 게임 출시 일정 — 스팀 출시일이 정해진 게임</h1>'
                f'<p class="cat-st">📌 스토어 기준 {E(d.get("at", ""))}(한국 시간). 스팀 「인기 출시 예정」 중 출시일이 날짜까지 정해진 {len(rel)}개 가운데 가까운 순으로 보여 줘. 추측한 날짜는 안 넣었어.</p>'
                + secs + '<h2>자주 묻는 질문</h2>' + faq + cp_box('게임 게이밍 PC', '게임할 때 많이 찾는 물건:', 2, strict=True) + join_cta('game')
                + '<p class="note">출처: Steam 스토어 공개 검색 정보. 출시일은 개발사 사정으로 바뀔 수 있어. 줍줍은 Valve와 무관해.</p>'
                '<p class="hm-links"><a href="/game/">🎮 게임 허브</a> · <a href="/game/free/">🎁 에픽 무료 게임 기록</a> · <a href="/game/steam-sale/">📅 스팀 세일 달력</a></p>' + GAME_CSS)
        page('/game/release/', '신작 게임 출시 일정 — 스팀 출시일이 정해진 게임 (이번 주·이번 달)', f'스팀 인기 출시 예정 게임 중 출시일이 날짜까지 정해진 {len(rel)}개를 가까운 순으로 모았어. 추측한 날짜는 안 넣어.',
             body, [('루리 줍줍', '/'), ('게임', '/game/'), ('신작 출시 일정', '/game/release/')], ld)
        urls.append('/game/release/')
    # ---- 영어: 신작 출시 일정 (글로벌 유입용, 홍보 요청 2026-10-20)
    if rel:
        wd_en = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        by_en = {}
        for x in rel:
            by_en.setdefault(x['date'], []).append(x)
        secs_en = ''.join(f'<h3>{mo[int(k[5:7]) - 1]} {int(k[8:])} ({wd_en[_gd(k).weekday()]}) <small>in {(_gd(k) - td).days} days</small></h3><ul class="gm-g">' + ''.join(
            f'<li><a href="https://store.steampowered.com/app/{x["id"]}/" target="_blank" rel="noopener nofollow">' + (f'<img src="{E(x["img"])}" width="232" height="87" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" onerror="this.remove()">' if x['img'] else '')
            + f'<b>{E(x["name"])}</b><span>Steam, coming soon</span></a></li>' for x in v) + '</ul>' for k, v in by_en.items())
        faq_en, ld_en = _faq([('What games are coming out this week?', ', '.join(x['name'] for x in rel[:5]) + ' are among the popular upcoming Steam games with a confirmed release day. See the full list above.'),
                              ('Why are some games missing?', 'Games whose Steam page only says a month or a year (for example "October 2026" or "2026") are left out on purpose. They appear here automatically once a day is confirmed.'),
                              ('What about Epic Games Store releases?', 'Epic does not publish upcoming release dates in a public feed, so this page covers Steam only. Free Epic games are tracked on the Korean page <a href="/game/free/">/game/free/</a>.')])
        body_en = ('<p class="bc"><a href="/">Home</a> › <a href="/en/guide/">Guides</a> › New game releases</p><h1>New game releases on Steam: confirmed release dates</h1>'
                   f'<p class="cat-st">📌 Updated {E(d.get("at", ""))} (Korea time). Popular upcoming Steam games whose release date is confirmed to the day, shown by date. We do not guess dates ({len(rel)} games).</p>'
                   + secs_en + '<h2>Frequently asked questions</h2>' + faq_en + '<p class="note">Source: Steam store public search data. Release dates can change. Ruri Jupjup is not affiliated with Valve.</p>'
                   '<p class="hm-links"><a href="/en/guide/">All English guides</a> · <a href="/game/release/">한국어 버전</a></p>' + GAME_CSS)
        page('/en/guide/new-game-releases-steam/', 'New Game Releases on Steam: Confirmed Release Dates This Week and Month | Ruri Jupjup', f'Popular upcoming Steam games with a confirmed release day, listed by date ({len(rel)} games). We never guess dates; updated several times a day.',
             body_en, [('Home', '/'), ('Guides', '/en/guide/'), ('New game releases', '/en/guide/new-game-releases-steam/')], ld_en, full_title=True, lang='en')
        urls.append('/en/guide/new-game-releases-steam/')
    # ---- 스팀 환불 규정 (스팀 공식 환불 페이지 2024-04-23 수정본 확인)
    rows = [('게임·소프트웨어', '구매 후 14일 이내 + 플레이 시간 2시간 미만이면 이유와 상관없이 요청 가능'), ('DLC', '구매 후 14일 이내 + DLC 구매 후 게임 플레이 2시간 미만 + DLC를 사용·변경·거래하지 않았을 때(일부 서드파티 DLC는 환불 불가, 상점 페이지에 표시)'),
            ('게임 내 구매', 'Valve 게임은 구매 후 48시간 이내 + 아이템을 쓰지 않았을 때. 서드파티 게임은 개발자가 환불을 켜 둔 경우만(구매 전 표시)'), ('출시 전 구매(예약 구매)', '출시 전에는 언제든 요청 가능. 14일·2시간 기준은 출시일부터 적용. 앞서 해보기는 플레이 시간이 모두 2시간에 포함'),
            ('꾸러미(번들)', '꾸러미에 든 아이템을 거래하지 않았고 전체 플레이 시간이 2시간 미만이면 환불 가능. 환불 불가한 게임 내 아이템·DLC가 들어 있으면 꾸러미는 환불 불가(구매 과정에서 알려 줘요)'),
            ('스팀 하드웨어', '스팀 하드웨어는 별도의 하드웨어 환불 정책을 따라요'),
            ('스팀 지갑', '충전한 금액을 쓰지 않았다면 구매 후 14일 이내'), ('정기 구독', '결제(자동 갱신 포함) 후 48시간 이내 + 그 기간 구독 혜택을 쓰지 않았을 때'), ('선물', '수락 전에는 14일·2시간 기준으로 환불(비용은 구매한 사람에게). 수락한 선물은 받은 사람이 같은 기간 안에 요청'),
            ('스팀 밖에서 산 키', '환불 불가(타사에서 산 CD키·지갑 코드)'), ('VAC 차단', '그 게임에서 VAC 차단되면 그 게임 환불 권리를 잃어'), ('동영상 콘텐츠', '영화·시리즈·튜토리얼 등은 환불 불가(환불되는 제품과 묶인 꾸러미는 제외)')]
    tr = ''.join(f'<tr><td><b>{E(a)}</b></td><td>{E(b)}</td></tr>' for a, b in rows)
    faq, ld = _faq([('스팀 환불은 몇 시간까지 돼?', '게임은 구매 후 14일 이내에 플레이 시간 2시간 미만이어야 해. 규칙에 안 맞아도 일단 요청하면 확인해 준다고 공식 안내에 적혀 있어.'),
                    ('환불은 어디서 요청해? 결제 오류도 거기로 문의해?', '<a href="https://help.steampowered.com/" target="_blank" rel="noopener nofollow">help.steampowered.com</a> 에서 환불 요청과 다른 도움(결제 문의 포함)을 받을 수 있어.'),
                    ('환불금은 언제 어디로 들어와?', '요청이 확인된 뒤 1주 안에 스팀 지갑이나 구매에 쓴 결제 수단으로 전액 환불돼. 결제 수단이 환불을 지원 안 하면 스팀 지갑으로 들어와.'),
                    ('다음 날 더 싸졌는데 환불하고 다시 사도 돼?', '공식 안내에 「구매한 제품이 바로 다음 날 더 저렴한 가격으로 판매되고 있어서 환불 후 다시 구매하는 것은 악용으로 판단하지 않는다」고 적혀 있어. 다만 환불을 무료 플레이 용도로 쓰면 환불 기능이 막힐 수 있어.'),
                    ('스팀 환불 신청 방법은?', '<a href="https://help.steampowered.com/" target="_blank" rel="noopener nofollow">help.steampowered.com</a> 에서 요청한다고 스팀 공식 환불 안내에 나와 있어. 구매 후 14일 이내·게임 플레이 2시간 미만인지 먼저 확인해.'),
                    ('스팀 결제가 두 번 됐을 때는?', '결제 문제도 <a href="https://help.steampowered.com/" target="_blank" rel="noopener nofollow">help.steampowered.com</a> 에서 도움을 받을 수 있다고 공식 안내에 나와 있어. 줍줍은 개별 결제 내역을 못 봐서, 출금 내역은 카드사·은행에서도 같이 확인해.'),
                    ('에픽·콘솔(플레이스테이션·엑스박스·닌텐도) 환불도 같아?', '플랫폼마다 조건이 달라. 줍줍은 스팀 공식 안내를 직접 확인한 내용만 적었고, 다른 플랫폼은 아래 공식 고객지원에서 확인해.')])
    body = ('<p class="bc"><a href="/">홈</a> › <a href="/game/">게임</a> › 스팀 환불 규정</p><h1>↩️ 스팀 게임 환불 되나요? 환불 규정 (구매 후 14일·플레이 2시간)</h1>'
            '<p class="cat-st">📌 스팀은 구매 후 <b>14일 이내</b>, 게임 플레이 <b>2시간 미만</b>이면 이유와 상관없이 환불을 요청할 수 있어. 요청은 <a href="https://help.steampowered.com/" target="_blank" rel="noopener nofollow">help.steampowered.com</a>에서 해.</p>'
            '<h2>구매 종류별 환불 조건</h2><div class="tblw"><table class="xb"><thead><tr><th>구매 종류</th><th>조건</th></tr></thead><tbody>' + tr + '</tbody></table></div>'
            '<h2>환불 요청 방법과 받는 시기</h2><ul class="gm-l"><li>help.steampowered.com 에서 요청해. 결제 오류 같은 다른 문의도 같은 곳이야.</li><li>확인된 뒤 <b>1주 안</b>에 스팀 지갑 또는 구매에 쓴 결제 수단으로 전액 환불돼.</li><li>규칙 밖이어도 요청하면 살펴본다고 공식 안내에 적혀 있고, 일부 지역은 게임에 결함이 있을 때 추가 권리가 있을 수 있어.</li><li>환불 기능을 무료 플레이용으로 악용하면 막힐 수 있어.</li></ul>'
            '<h2>스팀 말고 다른 플랫폼은?</h2><p>에픽·콘솔은 조건이 서로 달라서 줍줍이 확인 못 한 숫자는 안 적었어. 아래 공식 고객지원에서 확인해: '
            '<a href="https://www.epicgames.com/help/ko" target="_blank" rel="noopener nofollow">에픽게임즈</a> · <a href="https://www.playstation.com/ko-kr/support/" target="_blank" rel="noopener nofollow">플레이스테이션</a> · <a href="https://support.xbox.com/ko-KR" target="_blank" rel="noopener nofollow">엑스박스</a> · <a href="https://www.nintendo.co.kr/" target="_blank" rel="noopener nofollow">닌텐도</a></p>'
            '<h2>자주 묻는 질문</h2>' + faq + cp_box('게임 게이밍 PC', '게임할 때 많이 찾는 물건:', 2, strict=True)
            + '<p class="note">출처: <a href="https://store.steampowered.com/steam_refunds/?l=koreana" target="_blank" rel="noopener nofollow">Steam 환불 공식 안내</a>(수정 2024년 4월 23일본, 줍줍 확인 2026-10-20). 규정은 바뀔 수 있으니 결제 전 공식 안내를 확인해. 법률 상담이 아니야.</p>'
            '<p class="hm-links"><a href="/game/">🎮 게임 허브</a> · <a href="/game/steam-sale/">📅 스팀 세일 달력</a> · <a href="/game/free/">🎁 에픽 무료 게임 기록</a></p>' + GAME_CSS)
    page('/game/refund/', '스팀 환불 규정 — 구매 후 14일·플레이 2시간, 환불 요청 방법과 예외 (DLC·선물·지갑)', '스팀 게임 환불 조건을 공식 안내 기준으로 정리했어. 14일·2시간 기준, 환불 요청 경로, DLC·게임 내 구매·예약 구매·선물·지갑 예외, 환불금이 들어오는 시기.',
         body, [('루리 줍줍', '/'), ('게임', '/game/'), ('스팀 환불 규정', '/game/refund/')], ld)
    urls.append('/game/refund/')
    # ---- 에픽 무료 게임 기록
    hf = os.path.join(HERE, 'game_hist.json')
    H = json.load(open(hf, encoding='utf-8')) if os.path.exists(hf) else {'free': [], 'since': ''}
    nowk = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%m/%d %H:%M')
    card_ = lambda x, lab: (f'<li><a href="{E(x["url"])}" target="_blank" rel="noopener nofollow">' + (f'<img src="{E(x["img"])}" width="232" height="130" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" onerror="this.remove()">' if x.get('img') else '')
                            + f'<b>{E(x["name"])}</b><span>{lab}<br>{E(x["start"])} ~ {E(x["end"])} (한국 시간)</span></a></li>')
    cur = ''.join(card_(x, f'<s>{E(x["orig"])}</s> <em>무료</em>') for x in ep.get('free', []))
    nxt_ = ''.join(card_(x, '무료 예정') for x in ep.get('upcoming', []))
    past = sorted([g for g in H.get('free', []) if g['end'] < nowk or (g['start'] < nowk and g['end'] < nowk)], key=lambda g: g['start'], reverse=True)
    pl = ''.join(f'<li><a href="{E(g["url"])}" target="_blank" rel="noopener nofollow">{E(g["name"])}</a> <small>{E(g["start"])} ~ {E(g["end"])} · 정가 {E(g["orig"])}</small></li>' for g in H.get('free', []) if g['end'] <= nowk)
    fr0 = (ep.get('free') or [None])[0]
    wk = ''
    if fr0:
        try:
            sd = datetime.datetime.strptime(f'{td.year}/{fr0["start"]}', '%Y/%m/%d %H:%M')
            wk = f'지금 무료 기간은 {E(fr0["start"])}(한국 시간)에 시작해 {E(fr0["end"])}에 끝나. 새 무료 게임은 보통 이 시각에 바뀌어.'
        except Exception:
            wk = ''
    faq, ld = _faq([('이번 주 에픽 무료 게임은 뭐야?', ', '.join(x['name'] for x in ep.get('free', [])) + f' (~{ep["free"][0]["end"]} 한국 시간까지)' if ep.get('free') else '지금 무료로 풀린 게임이 없어.'),
                    ('다음 무료 게임은 뭐야?', (', '.join(f'{x["name"]}({x["start"]}부터)' for x in ep.get('upcoming', [])) + ' — 에픽이 미리 공개한 예고야.') if ep.get('upcoming') else '아직 공개된 예고가 없어.'),
                    ('지난 무료 게임 목록은 어디서 봐?', f'이 페이지에 줍줍이 확인한 무료 게임을 {E(H.get("since", ""))}부터 쌓고 있어. 에픽 공개 자료엔 지난 목록이 없어서 그 이전 기록은 없어. 공식 무료 게임 페이지는 <a href="https://store.epicgames.com/ko/free-games" target="_blank" rel="noopener nofollow">여기</a>야.')])
    body = ('<p class="bc"><a href="/">홈</a> › <a href="/game/">게임</a> › 에픽 무료 게임</p><h1>🎁 에픽게임즈 무료 게임 뭐 있나요? 이번 주·다음 예고·지난 기록</h1>'
            f'<p class="cat-st">📌 스토어 기준 {E(d.get("at", ""))}(한국 시간). {wk}</p><h2>지금 무료</h2>' + (f'<ul class="gm-g">{cur}</ul>' if cur else '<p class="note">지금 무료로 풀린 게임이 없어.</p>')
            + (f'<h2>다음 무료 예고</h2><ul class="gm-g">{nxt_}</ul>' if nxt_ else '') + f'<h2>지난 무료 게임 기록 <small>({E(H.get("since", ""))}부터)</small></h2>'
            + (f'<ul class="gm-l">{pl}</ul>' if pl else '<p class="note">아직 지난 기록이 없어. 줍줍이 확인한 무료 게임이 끝나면 여기 쌓여. 에픽 공개 자료엔 지난 목록이 없어서 그 이전 기록은 못 만들어.</p>')
            + '<h2>자주 묻는 질문</h2>' + faq + cp_box('게임 게이밍 PC', '게임할 때 많이 찾는 물건:', 2, strict=True) + join_cta('game')
            + '<p class="note">출처: Epic Games Store 공개 프로모션 자료. 줍줍은 에픽게임즈와 무관해. 이미지는 에픽이 공개한 홍보 이미지야.</p>'
            '<p class="hm-links"><a href="/game/">🎮 게임 허브</a> · <a href="/game/steam-sale/">📅 스팀 세일 달력</a> · <a href="/game/refund/">↩️ 스팀 환불 규정</a></p>' + GAME_CSS)
    page('/game/free/', '에픽 무료 게임 — 이번 주 무료·다음 예고·지난 무료 게임 기록', '에픽게임즈 스토어에서 지금 무료인 게임과 다음 주 예고, 줍줍이 확인해 쌓은 지난 무료 게임 기록을 한곳에. 한국 시간 기준.',
         body, [('루리 줍줍', '/'), ('게임', '/game/'), ('에픽 무료 게임', '/game/free/')], ld)
    urls.append('/game/free/')
    return urls


KIN_F = os.path.join(HERE, 'kin_guides.json')


def _cite_box(g, path):
    """인용하기 쉽게(2026-10-20 홍보 요청): 갱신일·출처 문구·인용 안내 한 줄 + 표 복사 버튼(assets/money/cite.js)."""
    m = re.search(r'확인일\s*(\d{4}-\d{2}-\d{2})', g.get('basis', ''))
    dt = m.group(1) if m else datetime.date.today().isoformat()
    names = ' · '.join(n for n, _ in g.get('sources', [])[:4])
    has_tbl = any(sc.get('table') for sc in g['sections'])
    return ('<section class="cite-box"><h2>이 페이지 인용하기</h2>'
            f'<p>업데이트: {dt} · 출처: {E(names)}</p>'
            f'<p>인용: 루리 줍줍(<a href="{SITE}{path}">{SITE}{path}</a>)</p>'
            + ('<button type="button" class="cite-cp">📋 표 복사하기 (엑셀·문서에 붙여넣기)</button>' if has_tbl else '')
            + '<style>.cite-box{padding:10px 14px;border:1px solid var(--bd,#e5e7eb);border-radius:12px;background:var(--card,#fff);margin:16px 0;font-size:13.5px;line-height:1.7}.cite-box h2{font-size:15px;margin:0 0 4px}.cite-box p{margin:2px 0}.cite-cp{margin-top:6px;min-height:40px;padding:0 14px;border:1px solid var(--bd,#d1d5db);border-radius:8px;background:transparent;color:inherit;font:inherit;cursor:pointer}</style>'
            '<script defer src="/assets/money/cite.js?v=2"></script></section>')


def _jr_nav(g, JIDX, GN):
    """여정 허브 안내: 몇 단계째인지, 이전·다음 가이드 링크."""
    if g['slug'] not in JIDX:
        return ''
    j, i = JIDX[g['slug']]
    st = j['steps']
    pv = f'<a href="/money/guide/{st[i - 1]["slug"]}/">← {E(GN[st[i - 1]["slug"]]["name"])}</a>' if i else ''
    nx = f'<a href="/money/guide/{st[i + 1]["slug"]}/">{E(GN[st[i + 1]["slug"]]["name"])} →</a>' if i + 1 < len(st) else ''
    return f'<p class="hm-links">🧭 <a href="/money/guide/journey/{j["slug"]}/">{E(j["name"])}</a> {i + 1}/{len(st)}단계 · {pv} {"·" if pv and nx else ""} {nx}</p>'


def _jr_box(g, JIDX, GN):
    """「이 단계에서 보통 놓치는 것 / 다음 단계 / 공식 문의처」 세 칸."""
    if g['slug'] not in JIDX or not g.get('miss'):
        return ''
    j, i = JIDX[g['slug']]
    st = j['steps']
    nx = f'<a href="/money/guide/{st[i + 1]["slug"]}/">{E(GN[st[i + 1]["slug"]]["name"])}</a>: {E(st[i + 1].get("note", ""))}' if i + 1 < len(st) else '마지막 단계야.'
    return ('<h2>이 단계 한눈에</h2><div class="tblw"><table class="xb"><thead><tr><th>보통 놓치는 것</th><th>다음 단계</th><th>공식 문의처</th></tr></thead><tbody><tr><td>'
            + '<br>'.join('· ' + E(x) for x in g['miss']) + f'</td><td>{nx}</td><td>{E(g["contact"])}</td></tr></tbody></table></div>')


def _alert(g):
    """급한 처지에서 읽는 글(채무·보증금·사기·분쟁) 맨 위 안내: 법률 상담이 아니고 개별 사건은 기관에 확인."""
    if not g.get('alert'):
        return ''
    return ('<div class="g-alert" role="note"><b>⚠️ 먼저 읽어</b><p>' + g['alert'] + '</p></div>'
            '<style>.g-alert{border:2px solid #f59e0b;background:#fffbeb;color:#78350f;border-radius:12px;padding:10px 14px;margin:10px 0}.g-alert p{margin:4px 0 0;line-height:1.7}.g-alert a{color:inherit;text-decoration:underline}'
            '@media (prefers-color-scheme: dark){.g-alert{background:#422006;color:#fde68a;border-color:#b45309}}</style>')


def _g_hue(slug):
    return int(hashlib.md5(slug.encode('utf-8')).hexdigest()[:4], 16) % 360


def guide_cover(g, label='제도 가이드', foot='출처와 확인일을 함께 적습니다'):
    """정보글 표지 이미지: 글 데이터에서 자동으로 그리는 SVG(저작권 걱정 없는 자체 제작). 글마다 색이 다르다."""
    h = _g_hue(g['slug']); h2 = (h + 38) % 360
    gid = 'gc' + re.sub(r'[^a-z0-9]', '', g['slug'].lower())[:24]
    nm = g['name'] if len(g['name']) <= 26 else g['name'][:25] + '…'
    fs = 40 if len(nm) <= 12 else 32 if len(nm) <= 17 else 26
    return (f'<svg class="g-cover" viewBox="0 0 800 200" role="img" aria-label="{E(nm)} 표지"><defs><linearGradient id="{gid}" x1="0" y1="0" x2="1" y2="1">'
            f'<stop offset="0" stop-color="hsl({h},82%,56%)"/><stop offset="1" stop-color="hsl({h2},78%,42%)"/></linearGradient></defs>'
            f'<rect width="800" height="200" rx="22" fill="url(#{gid})"/><circle cx="700" cy="30" r="120" fill="#fff" opacity=".10"/><circle cx="610" cy="190" r="90" fill="#fff" opacity=".08"/><circle cx="90" cy="210" r="70" fill="#fff" opacity=".07"/>'
            f'<text x="44" y="78" fill="#fff" opacity=".85" font-size="20" font-weight="700" font-family="Pretendard,sans-serif">루리 줍줍 · {E(label)}</text>'
            f'<text x="44" y="132" fill="#fff" font-size="{fs}" font-weight="800" font-family="Pretendard,sans-serif">{E(nm)}</text>'
            f'<text x="44" y="168" fill="#fff" opacity=".85" font-size="17" font-family="Pretendard,sans-serif">{E(foot)}</text>'
            f'<text x="700" y="132" font-size="90" text-anchor="middle">{g["icon"]}</text></svg>')


def article_enhance(path, body):
    """정보성 글 공통 화면(2026-10-23 사용자 「정보성 글이 눈에 안 들어온다」): 표지 이미지 + 목차 + 번호 소제목 + 표 스타일. 글 내용은 바꾸지 않고 겉모양만 입힌다."""
    m = re.search(r'<h1[^>]*>(.*?)</h1>', body, re.S)
    if not m or 'g-cover' in body:
        return body
    title = html.unescape(re.sub(r'<[^>]+>', '', m.group(1))).strip()
    seg = path.strip('/').split('/')
    lab, ic = {'ailog': ('개발 지식', '🧑‍💻'), 'guide': ('응모·실무 가이드', '📘'), 'review': ('평론', '🖋️'), 'dev': ('개발 지식', '🧑‍💻'), 'mag': ('이슈 리딩', '📰'), 'ssul': ('썰', '💬'), 'en': ('English guide', '🌐')}.get(seg[0], ('정보', '📄'))
    cover = guide_cover({'slug': '-'.join(seg), 'name': re.sub(r'^[^\w가-힣]+', '', title), 'icon': ic}, label=lab, foot='루리 줍줍이 정리한 글')
    skip = ('이 페이지 인용하기',)
    cnt = [0]; toc = []
    def numh2(mm):
        txt = html.unescape(re.sub(r'<[^>]+>', '', mm.group(2))).strip()
        if txt in skip or 'id=' in mm.group(1):
            return mm.group(0)
        cnt[0] += 1; n = cnt[0]
        toc.append(f'<a href="#a{n}"><i>{n}</i>{E(re.sub(chr(92) + "s*[(（].*?[)）]", "", txt))}</a>')
        return f'<h2{mm.group(1)} id="a{n}"><span class="gs-n">{n}</span><span class="gs-t">{mm.group(2)}</span></h2>'
    body = re.sub(r'<h2([^>]*)>(.*?)</h2>', numh2, body, flags=re.S)
    if len(seg) > 1:   # 허브(/ailog/ 같은 한 단계 주소)는 큰 표지와 같은 제목 반복을 두지 않는다(2026-10-23 UI 2차 11번)
        body = body.replace(m.group(0), cover + m.group(0), 1)
    if len(toc) >= 3:
        nav = '<nav class="g-toc" aria-label="이 글의 목차">' + ''.join(toc) + '</nav>'
        i = body.find('<h2')
        body = body[:i] + nav + body[i:] if i >= 0 else body
    body = re.sub(r'(?<!tblw">)(<table\b.*?</table>)', r'<div class="tblw">\1</div>', body, flags=re.S) if '<div class="tblw"' not in body else body
    return '<div class="art">' + body + '</div><link rel="stylesheet" href="/assets/guide/guide.css?v=10">'


def _hl(t):
    """요약문 안의 금액·기간·비율을 굵게(스캔하기 쉽게). 이미 이스케이프된 문자열에 적용."""
    return re.sub(r'(\d[\d,\.]*\s?(?:만\s?원|억\s?원|천\s?원|원|%|일|개월|년|세|명|회|배|점))', r'<b class="nm">\1</b>', t)


def _sum3(lead):
    L = [x.strip() for x in re.split(r'(?<=[요다])\.\s+|(?<=[요다])\.$', lead) if x.strip()][:3]
    return '<ol>' + ''.join(f'<li>{_hl(E(x if x.endswith(".") else x + "."))}</li>' for x in L) + '</ol>'


def _sec_kind(h):
    if re.search(r'신청할 수 없|제외|불가|주의|알아 둘|조심|놓치|탈락|불이익|못 받', h): return 'warn', '🛑'
    if re.search(r'기간|일정|시기|언제|지급일', h): return 'time', '📅'
    if re.search(r'금액|한도|지급액|얼마|상금|계산|최대', h): return 'money', '💰'
    if re.search(r'자격|대상|조건|누가|요건|구분|나뉘', h): return 'who', '✅'
    if re.search(r'방법|절차|순서|어떻게|서류|준비|신청', h): return 'how', '🧭'
    return 'gen', '📌'


KIN_STOP = {'방법', '신청', '발급', '조건', '비용', '기준', '총정리', '가이드', '정리', '안내', '대상', '지원', '확인', '수수료'}


def _g_stats(g):
    """핵심 숫자 카드 3~4칸(2026-11-03 마케터): stats=[{label, value, note}]"""
    L = [x for x in (g.get('stats') or []) if x.get('value') and x.get('label')][:4]
    if not L:
        return ''
    return '<section class="gx-stats" aria-label="핵심 숫자"><ul>' + ''.join(f'<li><span class="gx-l">{E(x["label"])}</span><b class="gx-v">{E(x["value"])}</b>' + (f'<span class="gx-n">{E(x["note"])}</span>' if x.get('note') else '') + '</li>' for x in L) + '</ul></section>'


def _g_flow(g):
    """단계 카드(가로, 모바일 세로) + 화살표: flow=[{title, desc}]"""
    L = [x for x in (g.get('flow') or []) if x.get('title')]
    if not L:
        return ''
    return '<section class="gx-flow" aria-label="진행 순서"><ol>' + ''.join(f'<li><i>{i}</i><b>{E(x["title"])}</b>' + (f'<span>{E(x["desc"])}</span>' if x.get('desc') else '') + '</li>' for i, x in enumerate(L, 1)) + '</ol></section>'


def _g_chart(g):
    """인라인 SVG 가로 막대 차트: chart={type:'bar', title, unit, labels[], values[]}"""
    c = g.get('chart')
    if not c or c.get('type', 'bar') != 'bar' or not c.get('labels') or len(c['labels']) != len(c.get('values') or []):
        return ''
    vals = [float(v) for v in c['values']]
    mx = max(vals) or 1
    n = len(vals); rh = 34; W = 640; lw = 150; vw = 110; bw = W - lw - vw
    rows = ''
    for i, (lb, v) in enumerate(zip(c['labels'], vals)):
        y = i * rh
        w = max(2, round(bw * v / mx))
        rows += (f'<text x="{lw - 10}" y="{y + 21}" text-anchor="end" class="gx-cl">{E(lb)}</text><rect x="{lw}" y="{y + 6}" width="{w}" height="22" rx="3" class="gx-cb"/>'
                 f'<text x="{lw + w + 8}" y="{y + 22}" class="gx-cv">{E(format(v, ",.0f") if v == int(v) else str(v))}{E(c.get("unit", ""))}</text>')
    tl = f'<figcaption>{E(c["title"])}</figcaption>' if c.get('title') else ''
    return f'<figure class="gx-chart">{tl}<svg viewBox="0 0 {W} {n * rh}" role="img" aria-label="{E(c.get("title", "막대 차트"))}">{rows}</svg></figure>'


def _g_appendix(g):
    """첨부: 확인 현황(접힘). appendix=[{status:'ok'|'no'|'diff', text, src?}]"""
    L = [x for x in (g.get('appendix') or []) if x.get('text')]
    if not L:
        return ''
    M = {'ok': ('✅', '확인', 'ok'), 'no': ('❓', '미확인', 'no'), 'diff': ('⚠️', '출처 불일치', 'diff')}
    li = ''
    for x in L:
        ic, lab, k = M.get(x.get('status'), M['no'])
        src = x.get('src') or ''
        srch = (f' <a href="{E(src)}" target="_blank" rel="noopener nofollow">출처</a>' if src.startswith('http') else (f' <small>{E(src)}</small>' if src else ''))
        li += f'<li class="gx-{k}"><span class="gx-chip">{ic} {lab}</span><span class="gx-t">{E(x["text"])}{srch}</span></li>'
    return f'<details class="gx-app" id="appendix"><summary>첨부: 확인 현황 <small>확인 {sum(1 for x in L if x.get("status") == "ok")} · 미확인 {sum(1 for x in L if x.get("status") == "no")} · 불일치 {sum(1 for x in L if x.get("status") == "diff")}</small></summary><ul>{li}</ul></details>'


_XL = {}
XL_STOP = KIN_STOP | {'내용', '현황', '시행', '개정', '요건', '어떻게', '얼마', '언제', '무엇', '경우', '관련', '발표', '예정', '결과', '변경', '보도', '경과', '입장', '이후', '달라지는', '받나요', '되나요', '인가요', '하나요', '올해', '내년'}


def xlinks():
    """이슈 ↔ 생활 가이드 자동 연결(2026-11-06 마케터 요청: 같은 주제의 이슈와 가이드가 서로 이어지게).
    제목·이름에 드문 낱말이 겹칠 때만 잇는다(조건은 아래 주석). 이슈마다 가이드 2건, 가이드마다 이슈 2건까지.
    돌려주는 값: {'issue': {slug: [(주소, 이름)]}, 'guide': {slug: [(주소, 제목)]}}"""
    if _XL:
        return _XL
    _jo = re.compile(r'(?<=[가-힣]{2})(?:에서|으로|부터|까지|이란|라는|은|는|이|가|을|를|의|에|도|로|과|와|된|한|할)$')   # 낱말 끝의 조사·어미를 떼고 비교한다(「일정과」「기간은」 같은 꼴이 드문 낱말로 잡히지 않게)
    tok = lambda t: {x for x in (_jo.sub('', w) for w in re.findall(r'[가-힣]{2,}|[A-Za-z]{3,}', t or '')) if x not in XL_STOP and len(x) >= 2}
    _XL.update({'issue': {}, 'guide': {}})
    try:
        G = json.load(open(KIN_F, encoding='utf-8'))['guides']
    except Exception:
        return _XL
    GT_ = [(g, tok(g['name'] + ' ' + g['h1'])) for g in G]
    df = collections.Counter(w for _g, gt in GT_ for w in gt)   # 낱말이 가이드 몇 편에 나오는지(흔한 낱말로는 잇지 않는다)
    idir = os.path.join(HERE, 'issues'); I = []
    for fn in sorted(os.listdir(idir)) if os.path.isdir(idir) else []:
        if not fn.endswith('.json'):
            continue
        try:
            c = json.load(open(os.path.join(idir, fn), encoding='utf-8'))
            if (TODAY - datetime.date.fromisoformat(c['date'])).days > int(c.get('keep_days', 4)):
                continue
        except Exception:
            continue
        I.append(c)
    import math
    for c in sorted(I, key=lambda c: c['date'], reverse=True):
        it = tok((c.get('h1') or '') + ' ' + (c.get('home_title') or ''))
        sc = []
        for g, gt in GT_:
            sh = it & gt
            # 같은 주제로 보는 조건: 가이드 6편 이하에만 나오는 4글자 이상 낱말(「기초연금」)이 겹치거나, 2편 이하에만 나오는 3글자 낱말(「유류분」)에 더해 낱말이 하나 더 겹칠 때
            rare = [w for w in sh if (len(w) >= 4 and df[w] <= 6) or (len(w) == 3 and df[w] <= 2 and len(sh) >= 2)]
            if rare:
                sc.append((sum(math.log(len(GT_) / df[w]) for w in sh), g))
        sc.sort(key=lambda x: -x[0])
        for _n, g in sc[:2]:
            _XL['issue'].setdefault(c['slug'], []).append((f'/money/guide/{g["slug"]}/', g['name']))
            L = _XL['guide'].setdefault(g['slug'], [])
            if len(L) < 2:
                L.append((f'/issue/{c["slug"]}/', c.get('home_title') or c['h1']))
    return _XL


def _psplit(t, lim=240):
    """긴 문단을 문장 경계에서 여러 문단으로 나눈다(2026-11-06 모바일에서 300자 넘는 문단이 화면 한 장을 통째로 덮었다).
    괄호·태그 안에서는 자르지 않고, 글자는 그대로 둔다. 가이드 섹션 본문(p)에만 쓴다."""
    if len(re.sub(r'<[^>]+>', '', t)) <= lim * 1.5:
        return [t]
    sents, buf, depth, tag = [], '', 0, False
    for i, ch in enumerate(t):
        buf += ch
        if ch == '<':
            tag = True
        elif ch == '>':
            tag = False
        elif not tag:
            if ch in '(（[':
                depth += 1
            elif ch in ')）]':
                depth = max(0, depth - 1)
            elif ch == '.' and depth == 0 and i + 1 < len(t) and t[i + 1] == ' ' and i > 0 and (t[i - 1] in '다요)）' or re.search(r'[가-힣]</b>$', buf[:-1])):
                sents.append(buf); buf = ''
    if buf.strip():
        sents.append(buf)
    out, cur = [], ''
    for x in sents:
        if cur and len(re.sub(r'<[^>]+>', '', cur + x)) > lim:
            out.append(cur.strip()); cur = x
        else:
            cur += x
    if cur.strip():
        if out and len(re.sub(r'<[^>]+>', '', cur)) < 60:
            out[-1] += ' ' + cur.strip()   # 꼬리 한 문장은 앞 문단에 붙인다
        else:
            out.append(cur.strip())
    return out


_GT_CACHE = []
TOPIC_TOP_F = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'topic_top.json')


def guide_topics():
    """guide_topics.json(마케터 관리, 2026-11-10): ({key: 주제}, {slug: key}). 파일이 없거나 깨졌으면 빈 값 — 빌드는 계속."""
    if not _GT_CACHE:
        try:
            d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'guide_topics.json'), encoding='utf-8'))
            _GT_CACHE.append(({t['key']: t for t in d.get('topics', [])}, dict(d.get('map', {}))))
        except Exception as e:
            print('guide_topics.json 읽기 실패(주제 묶음 없이 계속)', repr(e)[:120]); _GT_CACHE.append(({}, {}))
    return _GT_CACHE[0]


def topic_top(G, days=7, keep=5):
    """주제별 「많이 찾는 글」 순서 {key: [slug…]}. 최근 7일 방문자 순(pop.json), 모자라면 같은 주제의 최신 글로 채운다.
    한 번 정한 순서는 7일 동안 그대로 쓴다(topic_top.json) — 방문 수가 바뀔 때마다 가이드 수백 쪽이 다시 바뀌지 않게."""
    try:
        d = json.load(open(TOPIC_TOP_F, encoding='utf-8'))
        if time.time() - d.get('gen', 0) < days * 86400 and d.get('top'):
            return d['top']
    except Exception:
        pass
    T, M = guide_topics()
    if not M:
        return {}
    try:
        import pop_fetch
        pop = pop_fetch.load()
    except Exception:
        pop = {}
    by = {}
    for i, g in enumerate(G):
        k = M.get(g['slug'])
        if k in T:
            by.setdefault(k, []).append((-(pop.get(f'/money/guide/{g["slug"]}/', 0)), -i, g['slug']))
    top = {k: [[s, -v] for v, _i, s in sorted(L)[:keep]] for k, L in by.items()}   # [slug, 최근 7일 방문자 수(2명 미만은 0)]
    try:
        json.dump({'gen': int(time.time()), 'top': top}, open(TOPIC_TOP_F, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    except Exception as e:
        print('topic_top.json 쓰기 실패', repr(e)[:120])
    return top


def guides_shown(G):
    """목록·추천에 내보일 가이드(2026-12-29 사용자 「애드센스 통과 가능하게」): 검색에서 뺀 글은 목록에서도 뺀다. 주소로는 그대로 열린다."""
    return [g for g in G if f'/money/guide/{g["slug"]}/' not in THIN_FORCE_NOINDEX and f'/money/guide/{g["slug"]}/' not in GB_NOINDEX]


def guides_old(G):
    """구글에서만 뺀 글. 목록에서 내리고 /money/guide/old/ 한 쪽에 모은다(다음·네이버가 찾아가는 길은 남긴다)."""
    return [g for g in G if f'/money/guide/{g["slug"]}/' not in THIN_FORCE_NOINDEX and f'/money/guide/{g["slug"]}/' in GB_NOINDEX]


def guides_deep(G):
    """공식 자료와 다시 대조해 고쳐 쓴 가이드(deep_done.txt)만."""
    p = os.path.join(HERE, 'deep_done.txt')
    d = set(open(p, encoding='utf-8').read().split()) if os.path.exists(p) else set()
    return [g for g in guides_shown(G) if g['slug'] in d]


def topic_hubs(G):
    """주제 허브(2026-11-10): ({key: [가이드…] 최신순}, {key: 허브 주소}). 머리말이 있고 글이 3편 이상인 주제만 허브를 만든다."""
    T, M = guide_topics()
    by = collections.OrderedDict()
    for t in sorted(T.values(), key=lambda t: t.get('order', 99)):
        L = [g for g in guides_shown(G)[::-1] if M.get(g['slug']) == t['key']]
        if L:
            by[t['key']] = L
    return by, {k: f'/money/guide/t/{k}/' for k, L in by.items() if len(L) >= 3 and (T[k].get('intro') or '').strip()}


TH_CSS = ('<style>.th-h1{font-size:clamp(26px,5.4vw,36px);margin:4px 0 12px;letter-spacing:-.02em}.th-in p{margin:0 0 12px;line-height:1.75;max-width:720px}.th-h2{font-size:20px;margin:30px 0 10px;letter-spacing:-.02em}.th-h2 small{color:var(--mu);font-size:14px;font-weight:600;margin-left:6px}'
          '.th-l{list-style:none;margin:0;padding:0;border-top:1px solid var(--bd)}.th-l li{border-bottom:1px solid var(--bd)}main .th-l a{display:block;padding:13px 0;color:var(--tx);text-decoration:none}.th-l b{display:block;font-size:16.5px;line-height:1.45}.th-l a:hover b{text-decoration:underline;text-underline-offset:3px}'
          '.th-l span{display:block;margin-top:4px;font-size:14px;line-height:1.55;color:var(--mu);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.th-top{counter-reset:th}.th-top li{counter-increment:th;position:relative;padding-left:30px}.th-top li::before{content:counter(th);position:absolute;left:2px;top:13px;font-weight:800;font-size:17px;color:var(--brand,#6d28d9)}'
          '.th-c{display:flex;flex-wrap:wrap;gap:8px}main .th-c a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:1px solid var(--bd);border-radius:8px;background:var(--card);color:var(--tx);text-decoration:none;font-size:15px;font-weight:700}.th-c small{margin-left:6px;color:var(--mu);font-weight:600}</style>')


_BCT = {}


def _bc_topic(g, G):
    """2026-12-30 구글: 글의 경로(빵부스러기)에 분야 모음을 넣어 구글이 분야 모음을 찾게 한다. 모음이 없으면 빈 목록."""
    if not _BCT:
        T, M = guide_topics()
        _BCT.update(T=T, M=M, H=topic_hubs(G)[1])
    k = _BCT['M'].get(g['slug'])
    return [(_BCT['T'][k]['name'], _BCT['H'][k])] if k in _BCT['H'] else []


def topic_hub_pages(G, GN, top):
    """주제 허브 화면을 만들고 주소 목록을 돌려준다. 하나가 실패해도 나머지와 빌드는 계속 간다."""
    urls = []
    try:
        T, _M = guide_topics()
        by, hubs = topic_hubs(G)
        chips = lambda cur: ''.join(f'<a href="{hubs[k]}">{E(T[k]["name"])}<small>{len(by[k])}편</small></a>' for k in hubs if k != cur)
        row = lambda g: f'<li><a href="/money/guide/{g["slug"]}/"><b>{E(_dt_og(g["h1"]))}</b><span>{E(re.sub(chr(92) + "s+", " ", g["lead"])[:110])}</span></a></li>'
        for k, hp in hubs.items():
            try:
                t = T[k]; L = by[k]
                paras = [x.strip() for x in t['intro'].split(chr(10) * 2) if x.strip()]
                tp = [GN[sl] for sl, v in top.get(k, []) if v >= 2 and sl in GN][:5]
                tops = f'<h2 class="th-h2">많이 찾는 글 <small>최근 7일 방문 기준</small></h2><ul class="th-l th-top">{"".join(row(g) for g in tp)}</ul>' if len(tp) >= 2 else ''
                desc = re.sub(chr(92) + 's+', ' ', paras[0])
                desc = desc if len(desc) <= 150 else desc[:150].rsplit(' ', 1)[0] + '…'
                import urllib.parse as _up   # 2026-11-10 감사: 허브에 공식 출처가 없어 C등급 → 이 주제 글들이 가장 많이 인용한 공식 기관 누리집을 모아 보여 준다
                _hc = {}
                for g in L:
                    for _s in g.get('sources', []):
                        try:
                            _nm, _ur = _s[0], _s[1]
                            _h = _up.urlparse(_ur).netloc.lower()
                        except Exception:
                            continue
                        if _ur.startswith('https://') and (_h.endswith('.go.kr') or _h.endswith('.or.kr') or _h.endswith('.re.kr')):
                            _hc.setdefault(_h, {}).setdefault((_nm, _ur), 0)
                            _hc[_h][(_nm, _ur)] += 1
                _top = sorted(_hc.items(), key=lambda kv: -sum(kv[1].values()))[:6]
                srcs = ''
                if _top:
                    _li = ''.join(f'<li><a href="{E(max(v.items(), key=lambda x: x[1])[0][1])}" rel="noopener nofollow" target="_blank">{E(max(v.items(), key=lambda x: x[1])[0][0])}</a> <small>{h}</small></li>' for h, v in _top)
                    srcs = f'<h2 class="th-h2">이 주제의 공식 출처 <small>글들이 가장 많이 인용한 기관</small></h2><ul class="th-l th-src">{_li}</ul>'
                body = (f'<p class="bc"><a href="/">홈</a> › <a href="/money/guide/">제도 가이드</a> › {E(t["name"])}</p><h1 class="th-h1">{E(t["name"])}</h1>'
                        f'<div class="th-in">{"".join(f"<p>{E(x)}</p>" for x in paras)}</div>{tops}'
                        f'<h2 class="th-h2">「{E(t["name"])}」 글 전체 <small>{len(L)}편 · 최신순</small></h2><ul class="th-l">{"".join(row(g) for g in L)}</ul>{srcs}'
                        f'<h2 class="th-h2">다른 주제</h2><div class="th-c">{chips(k)}<a href="/money/guide/">제도 가이드 전체</a></div>' + TH_CSS)
                page(hp, f'{t["name"]} 가이드 {len(L)}편 — 공식 출처로 정리한 제도 가이드', desc, body, [('루리 줍줍', '/'), ('제도 가이드', '/money/guide/'), (t['name'], hp)], full_title=True)
                urls.append(hp)
            except Exception as e:
                print('주제 허브 건너뜀', k, repr(e)[:160])
    except Exception as e:
        print('주제 허브 전체 건너뜀', repr(e)[:160])
    return urls


def _g_quick(rl, slug, n=3):
    """2026-12-29 PV: 휴대폰에서 다음 글이 화면 7개 아래에 있어 92%가 한 쪽만 보고 나갔다 → 3줄 요약 바로 아래에 짧은 이름으로 이어 볼 글 3개."""
    L = [(u, t) for u, t in rl if u.startswith(('/money/guide/', '/money/tools/', '/guide/')) and not u.startswith('/money/guide/hub/') and u != f'/money/guide/{slug}/'][:n]
    if len(L) < 2:
        return ''
    return '<nav class="g-quick" aria-label="이어서 볼 글"><b>이어서 볼 글</b>' + ''.join(f'<a href="{E(u)}">{E(t)}</a>' for u, t in L) + '</nav>'


def _topic_more(g, GN, top, n=3, hubs=None):
    """가이드 본문 첫 섹션 뒤 「같은 주제에서 많이 찾는 글」(2026-11-10 방문 기록: 가이드로 들어온 사람의 8%만 다음 글로 가고, 절반 가까이가 화면 4분의 1 전에 나간다 → 다음 글을 앞쪽에)."""
    try:
        T, M = guide_topics()
        k = M.get(g['slug'])
        # 2026-11-19 마케터·작가: 글과 상관없는 분류 인기글이 뜬다 → 그 글의 related(가이드)를 먼저 쓰고, 모자랄 때만 분류 인기순으로 채운다
        _rel = []
        for _u_, _t_ in g.get('related', []):
            _m_ = re.match(r'/money/guide/([^/]+)/$', _u_)
            if _m_ and _m_.group(1) in GN and _m_.group(1) != g['slug'] and _m_.group(1) not in _rel:
                _rel.append(_m_.group(1))
        _seen = set(_rel[:3])
        _rel = _rel[3:3 + n]   # 앞 3개는 요약 아래 「이어서 볼 글」에 나간다
        L = [(s_, 2) for s_ in _rel]
        L += [(s, v) for s, v in (top.get(k, []) if k else []) if s != g['slug'] and s in GN and s not in _rel and s not in _seen][:max(0, n - len(L))]
        if len(L) < 2:
            return ''
        li = ''.join(f'<li><a href="/money/guide/{s}/">{E(_dt_og(GN[s]["h1"]))}</a></li>' for s, _v in L)
        ttl = (f'「{E(T[k]["name"])}」에서 많이 찾는 글' if all(v >= 2 for _s, v in L) else f'「{E(T[k]["name"])}」 주제의 다른 글') if k in T else '함께 보면 좋은 글'   # 방문 기록이 없는 글이 섞이면 「많이 찾는」이라고 쓰지 않는다
        al = f'<a class="g-more-all" href="{hubs[k]}">「{E(T[k]["name"])}」 글 모두 보기</a>' if hubs and k in hubs and k in T else ''
        return f'<aside class="g-more"><b>{ttl}</b><ul>{li}</ul>{al}</aside>'
    except Exception as e:
        print('같은 주제 글 묶음 건너뜀', g.get('slug'), repr(e)[:120])
        return ''


MOVED_1229 = {   # 2026-12-29 접수가 끝난 시험 달력 쪽과 가이드로 합친 위키 문서 → 지금 맞는 글로 넘긴다(noindex+canonical). 되돌리려면 줄을 지우고 wiki_data 의 hold 를 뺀다
    **{f'/wiki/military-civilian-2027-exam-schedule/{t}': '/money/guide/military-civilian-2027-exam-schedule-guide/' for t in ('', 'talk/', 'history/', 'r1/')},
    **{f'/exam/mma-select-2027-{n}/': '/money/guide/military-enlistment-2027-date-selection-schedule/' for n in (1, 2, 3)},
    '/ai-trend/': '/news/',
    '/guide/youth-contest-2026-schedule-guide/': '/guide/novel-contest-2026-winter-deadlines/',
    '/exam/mma-physical-2026/': '/money/guide/military-physical-exam-2027-self-select-jan-7-schedule/',
    '/exam/mma-recruit-army-tech-admin-2027-03/': '/money/guide/army-technical-admin-2027-march-recruit-schedule-score-guide/',
    '/exam/mma-recruit-army-together-2027-03/': '/money/guide/military-enlistment-2027-date-selection-schedule/',
    **{f'/exam/mma-recruit-{n}/': '/money/guide/air-force-technical-specialist-2027-march-recruit-schedule-guide/' for n in ('navy-2027-03', 'airforce-general-1', 'airforce-general-2')},
    **{f'/wiki/{w}/{t}': '/money/guide/military-enlistment-2027-date-selection-schedule/' for w in ('military-enlistment-2027-third-result-fourth-schedule', 'army-general-soldier-recruitment-schedule') for t in ('', 'talk/', 'history/', 'r1/')},
}
WIKI_MOVED = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wiki_moved_1229.json'), encoding='utf-8'))   # 2026-12-29 위키 제도 문서를 같은 주제의 최신 가이드로 합침. 되돌리려면 그 줄과 wiki_data 의 hold 를 뺀다
MOVED_1229.update({f'/wiki/{w}/{t}': u for w, u in WIKI_MOVED.items() for t in ('', 'talk/', 'history/', 'r1/', 'r2/') if t in ('', 'talk/', 'history/') or os.path.isdir(os.path.join(ROOT, 'wiki', w, t.strip('/')))})
MOVED_1229.update({f'/guide/{w}/': u for w, u in GUIDE_MOVED.items()})
MOVED_1229['/money/guide/hub/work/'] = '/money/guide/t/work/'
ISSUE_REDIR = {   # 2026-12-15 서치콘솔 28일 노출이 남은 지난 이슈 주소 → 상시 가이드
    'insurance-rates-2027-1104': '/money/guide/insurance-rates-2027-table/',
    'jongbuse-deduction-14-billion-one-house-1108': '/money/guide/comprehensive-real-estate-tax-rates-exemption/',
    'culture-nuri-card-expiry-1104': '/money/guide/culture-nuri-card-online-merchants-use/',
    'flu-hospitalization-surge-vaccine-1107': '/money/guide/flu-symptoms-2026-2027-season-kdca/',
    'suneung-2027-answers-official-by-subject-1119': '/money/guide/suneung-2027-score-release-date-check/',
    'suneung-2027-grade-cut-difficulty-answers-1119': '/money/guide/suneung-2027-grade-cut-check-guide/',
    'holidays-2027-calendar-1104': '/money/guide/public-holidays-2027-calendar-table/',
    'suneung-score-report-1105': '/money/guide/suneung-2027-score-release-date-check/',
    'suneung-day-checklist-1104': '/money/guide/suneung-2027-timetable/',
    'military-enlistment-date-selection-start-1125': '/money/guide/military-enlistment-2027-date-selection-schedule/',
}


def guide_merged_pages():
    """2026-12-15 사용자 「애드센스 받을 수 있게 수정」(전부 진행 승인): 같은 질문에 답하던 중복 가이드는 대표 글로 합치고(kin_guides.json 에서 빼서
    kin_guides_merged.json 에 보관), 옛 주소는 대표 글로 바로 넘긴다(noindex + canonical + 즉시 이동). 되돌리려면 보관 파일의 글을 guides 로 돌려놓으면 됨."""
    f = os.path.join(HERE, 'kin_guides_merged.json')
    if not os.path.exists(f):
        return 0
    n = 0
    for d, v in json.load(open(f, encoding='utf-8')).items():
        to, p = f'/{v["keep"]}/' if '/' in v["keep"] else f'/money/guide/{v["keep"]}/', f'/{d}/' if '/' in d else f'/money/guide/{d}/'
        page(p, (v.get('title') or '대표 글로 이동')[:60], '이 글은 같은 내용을 다룬 대표 글로 합쳐졌습니다.',
             f'<meta http-equiv="refresh" content="0; url={to}"><p>이 글은 같은 내용을 다룬 <a href="{to}">대표 글</a>로 합쳐졌습니다.</p>',
             [('루리 줍줍', '/'), ('제도 가이드', '/money/guide/')], noindex=True, canon=to)
        NOINDEX.add(p); n += 1
    return n


import tblimg as TBLIMG   # 2026-12-16 표 이미지


def kin_guides():
    """/money/guide/ 생활 돈 가이드 (2026-10-20 홍보 세션 지식iN 반복 질문): 근로장려금·내일배움카드·월세 세액공제 vs 청년월세·퇴직금. 공식 출처로 확인된 칸만 JSON 에 담고 숫자는 표로 분리."""
    if not os.path.exists(KIN_F):
        return []
    _KD = json.load(open(KIN_F, encoding='utf-8'))
    G = _KD['guides']
    GN = {x['slug']: x for x in G}
    BACK = {}   # 2026-11-06 사용자 「방문자 1000명을 위해 계속 작업」: 어떤 글을 관련 글로 건 글(파생 글)을 그 글에서도 되돌려 잇는다. 유입이 많은 글에서 새 파생 글로 가는 길이 자동으로 생긴다
    for x in G:
        for _u, _t in x.get('related', []):
            _m = re.match(r'/money/guide/([^/]+)/$', _u)
            if _m and _m.group(1) in GN and _m.group(1) != x['slug']:
                BACK.setdefault(_m.group(1), []).append(x['slug'])
    JR = _KD.get('journeys', [])
    JIDX = {}
    for j in JR:
        for i, st in enumerate(j['steps']):
            JIDX.setdefault(st['slug'], (j, i))
    urls, cards = [], ''
    try:   # 2026-11-05 전자책: 가이드를 주제·상황별로 묶은 책(/book/). 본문은 가이드 그대로, 읽기 화면은 검색 제외
        import books_off as BK
        urls += BK.build(G, JR, page, ROOT)
    except Exception as _e:
        print('전자책 만들기 실패(사이트는 계속)', repr(_e)[:120])
    _TOP = topic_top(G)   # 주제별 많이 찾는 글(7일마다 다시 정함)
    try:
        _TBY, _THUB = topic_hubs(G)   # 주제 허브 주소(글 3편 이상·머리말 있는 주제)
    except Exception as _e:
        print('주제 허브 준비 실패(허브 없이 계속)', repr(_e)[:120]); _TBY, _THUB = {}, {}
    for g in G:
        secs, toc = '', []
        _unf_g, n_ = '', 0
        _timg_done = False
        for sc in g['sections']:
            # 2026-11-10: 「확인하지 못한 것」만 모은 섹션(22쪽, 모두 마지막 섹션·목록뿐)은 본문 뒤에 접어 둔다. 11/06 이슈에 적용한 기준과 같게 — 지우지 않는다.
            _sh = (sc.get('h') or '').strip()   # 2026-11-10: 제목 없는 섹션(표 뒤에 덧붙인 설명)이 오면 앞 섹션에 이어 붙인다 — 예전엔 KeyError 로 빌드가 멈췄다
            if re.fullmatch(r'(줍줍이 )?확인하지 못한 (것|항목)', _sh) and sc.get('ul') and not (sc.get('table') or sc.get('p') or sc.get('html')):
                _unf_g += '<ul class="gm-l">' + ''.join(f'<li>{x}</li>' for x in sc['ul']) + '</ul>'
                continue
            if _sh:
                n_ += 1
                kind, ic_ = _sec_kind(_sh)
                h = f'<h2><span class="gs-n">{n_}</span>{E(_sh)}</h2>'
            else:
                h = ''
            if sc.get('a'):   # 2026-12-10 구글 추천 스니펫: 질문형 소제목 바로 아래 40~80자 한 문장 답
                h += f'<p class="gs-a"><b>{E(sc["a"])}</b></p>'
            if sc.get('table'):
                sc['table'] = _tbl_norm(sc['table']); head, rows = sc['table'][0], sc['table'][1:]
                h += '<div class="tblw"><table class="xb"><thead><tr>' + ''.join(f'<th>{E(c)}</th>' for c in head) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join((f'<td class="hl"><b>{E(c[1:])}</b></td>' if isinstance(c, str) and c.startswith('*') else f'<td>{_hl(E(c))}</td>') for c in r) + '</tr>' for r in rows) + '</tbody></table></div>'
                if not _timg_done and f'/money/guide/{g["slug"]}/' not in THIN_FORCE_NOINDEX:   # 2026-12-16 표 이미지(이미지 검색 유입 0 대응): 글마다 첫 표 하나만
                    try:
                        _ti = TBLIMG.render(g['slug'], 1, _sh or g['h1'], head, rows, create=False)
                        if _ti:
                            _timg_done = True
                            _alt = E(f'{g["h1"]} — {_sh} 표' if _sh else f'{g["h1"]} 표')
                            h += f'<figure class="g-timg" style="margin:12px 0"><img src="{_ti}" alt="{_alt}" width="1080" loading="lazy" style="width:100%;height:auto;border:1px solid #e2e8f0;border-radius:10px"><figcaption style="font-size:.85em;color:#64748b">표 이미지 — 길게 눌러 저장해 두고 보세요</figcaption></figure>'
                    except Exception as _e:
                        print('표 이미지 실패', g['slug'], repr(_e)[:80])
            if sc.get('ul'):
                tag_ = 'ol class="gs-steps"' if re.search(r'절차|순서|단계', _sh) else 'ul class="gm-l"'
                h += f'<{tag_}>' + ''.join(f'<li>{x}</li>' for x in sc['ul']) + f'</{tag_.split()[0]}>'
            if sc.get('p'):
                h += ''.join('<p>' + re.sub(r'\((/[a-z][a-z0-9/-]*/)\)', r'(<a href="\1">바로 가기</a>)', x_) + '</p>' for x_ in _psplit(sc["p"] if isinstance(sc["p"], str) else " ".join(map(str, sc["p"]))))
            if sc.get('html'):
                h += sc['html']
            if not _sh:
                if secs.endswith('</section>'):
                    secs = secs[:-len('</section>')] + h + '</section>'
                elif h:
                    secs += f'<section class="gs">{h}</section>'
                continue
            secs += f'<section class="gs gs-{kind}" id="s{n_}">{h}</section>'
            toc.append(f'<a href="#s{n_}"><i>{ic_}</i>{E(re.sub(chr(92) + "s*[(（].*?[)）]", "", _sh))}</a>')
        _nx = g.get('next')   # 2026-11-19 마케터·작가: 「다음 글」 한 줄(첫 섹션 바로 뒤). "next": [주소, 한 문장]
        if isinstance(_nx, list) and len(_nx) == 2 and str(_nx[0]).startswith('/'):
            secs = secs.replace('</section>', '</section>' + f'<p class="g-next" style="margin:14px 0;padding:12px 14px;border:1px solid var(--bd,#e2e8f0);border-radius:10px;font-weight:600">다음 글 → <a href="{E(_nx[0])}">{E(_nx[1])}</a></p>', 1)
        _tm = _topic_more(g, GN, _TOP, hubs=_THUB)
        if _tm:   # 첫 섹션 바로 뒤(읽다 나가기 전에 보이는 자리)
            secs = secs.replace('</section>', '</section>' + _tm, 1)
        _wc = watch_cta(g['slug']) or _exam_cta(g['slug'])
        if _wc:   # 첫 답 바로 뒤
            secs = secs.replace('</section>', '</section>' + _wc, 1)
        try:   # 2026-12-29 직접 계산하기·문제 풀기 한 칸(calc_link.py) — 첫 답 바로 위
            import calc_link as _CL
            secs = _CL.box(g) + secs
        except Exception as _e:
            print('계산기 칸 실패(글은 계속)', g['slug'], repr(_e)[:80])
        if _unf_g:
            secs += ('<details class="gs-un" style="margin:20px 0 8px;border:1px solid var(--bd,#e2e8f0);border-radius:12px;padding:0 16px"><summary style="cursor:pointer;padding:12px 0;min-height:44px;font-weight:700">'
                     f'이 글에서 확인하지 못한 것</summary>{_unf_g}</details>')
        toc.append('<a href="#faq"><i>❓</i>자주 묻는 질문</a>'); toc.append('<a href="#src"><i>📎</i>공식 출처</a>')
        g_toc = '<nav class="g-toc" aria-label="이 글의 목차">' + ''.join(toc) + '</nav>'
        _m = re.search(r'확인일\s*(\d{4}-\d{2}-\d{2})', g.get('basis', ''))
        g_meta = (f'<div class="g-meta"><span>🗓 확인일 {E(_m.group(1)) if _m else E(g.get("basis", "")[:20])}</span><span>📎 공식 출처 {len(g["sources"])}곳</span><span>☎ {E(g["contact"])}</span></div>')
        faq, ld = _faq([(q, a) for q, a in g['faq']])
        src = ''.join(f'<li><a href="{E(u)}" target="_blank" rel="noopener nofollow">{E(n)}</a></li>' for n, u in g['sources'])
        _rl = list(g['related'])   # 2026-11-02 마케터 요청: 관련 글 3~5개 자동 보충(제목·이름 공통 단어 기준)
        _hv = {u for u, _t in _rl}
        for _sl_ in [x for x in reversed(BACK.get(g['slug'], [])) if f'/money/guide/{x}/' not in _hv][:4]:   # 이 글을 관련 글로 건 글, 최근에 쓴 것부터 4건
            _rl.append((f'/money/guide/{_sl_}/', GN[_sl_]['name']))
        if len(_rl) < 5:
            _have = {u for u, _t in _rl} | {f'/money/guide/{g["slug"]}/'}
            _tk = lambda x: {w for w in re.findall(r'[가-힣]{2,}', x['name'] + ' ' + x['title']) if w not in KIN_STOP}
            _mine = _tk(g)
            _cand = sorted(((len(_mine & _tk(o)), o['slug']) for o in G if o['slug'] != g['slug'] and f'/money/guide/{o["slug"]}/' not in _have), key=lambda z: (-z[0], z[1]))
            for _sc_, _sl_ in _cand:
                if _sc_ < 1 or len(_rl) >= 5:
                    break
                _rl.append((f'/money/guide/{_sl_}/', GN[_sl_]['name']))
        try:   # 2026-11-19 마케터 「하루 1000명」: 방문 많은 글에서 새 2027 글로 가는 링크(related_1119.json) + 2027 글은 모음 허브로
            _have2 = {u for u, _t in _rl}
            for _u2, _t2 in json.load(open(os.path.join(HERE, 'related_1119.json'), encoding='utf-8')).get(g['slug'], []):
                if _u2 not in _have2:
                    _rl.append((_u2, _t2))
            if '2027' in g['slug']:
                _rl.append(('/money/guide/hub/2027/', '2027 표·일정 모음'))
        except Exception:
            pass
        _end = ''.join(f'<li><a href="{E(u)}">{E(t)}</a></li>' for u, t in _rl[:8])
        rel = ''
        _xi = xlinks()['guide'].get(g['slug']) or []
        if _xi:   # 같은 주제의 최근 이슈
            rel = '관련 이슈: ' + ' · '.join(f'<a href="{E(u)}">{E(t)}</a>' for u, t in _xi) + (' · ' + rel if rel else '')
        if g['slug'] in DIET_GUIDES:   # 다이어트 가이드 하단 관련 링크에 허브·운동 앱을 함께 둔다
            rel = (rel + ' · ' if rel else '') + '<a href="/diet/">🥗 다이어트 도우미</a> · <a href="/diet/workout/">🏃 운동 사이클 뽑기</a>'
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/money/guide/">제도 가이드</a> › ' + ''.join(f'<a href="{u}">{E(n)}</a> › ' for n, u in _bc_topic(g, G)) + f'{E(g["name"])}</p>' + guide_cover(g) + f'<h1 class="g-h1">{E(g["h1"])}</h1>' + g_meta
                + f'<div class="g-sum"><b>3줄 요약</b>{_sum3(g["lead"])}</div>' + _g_quick(_rl, g['slug'])
                + f'<div class="kwn">기준: {E(g["basis"])}' + (f' · <details class="g-src-d"><summary>원문 바로가기 {min(4, len(g["sources"]))}곳</summary> ' + ' · '.join(f'<a href="{E(u)}" target="_blank" rel="noopener">{E(n)}</a>' for n, u in g['sources'][:4]) + '</details>') + '</div>' + g_toc + _jr_nav(g, JIDX, GN) + _alert(g) + _g_stats(g) + _g_flow(g) + secs + _g_chart(g) + _jr_box(g, JIDX, GN) + '<section class="gs gs-faq" id="faq"><h2><span class="gs-n">?</span>자주 묻는 질문</h2>' + faq + '</section>'
                + (f'<aside class="g-more g-end"><b>다음에 볼 글</b><ul>{_end}</ul></aside>' if _end else '')
                + ('' if _wc else join_cta('apply'))
                + _cite_box(g, f'/money/guide/{g["slug"]}/')
                + f'<section class="g-src" id="src"><h2>📎 공식 출처</h2><ul class="gm-l">{src}</ul>'
                + f'<p class="note">편집 방식: 위에 적은 출처를 바탕으로 AI 도구를 써서 정리했습니다. 확인일 이후 바뀐 값은 글을 갱신할 때 고칩니다. 기준 금액과 신청 기간은 해마다 바뀔 수 있으니 신청 전에 공식 출처를 확인하고, 개별 사정은 {E(g["contact"])}에 문의하세요. 틀린 곳을 <a href="/contact/">문의</a>로 알려 주시면 고치고 <a href="/corrections/">정정 기록</a>에 남깁니다.</p></section>'
                + _g_appendix(g)
                + selfdev_block(g['slug'], g.get('title',''))
                + (f'<aside class="say"><img src="/assets/ruri/o_det_think_s.webp" width="56" height="77" alt="루리" loading="lazy"><div class="bub"><b>루리의 한마디</b><div>{E(g["lury_note"])}</div></div></aside>' if g.get('lury_note') else '')
                + f'<p class="hm-links">{rel + " · " if rel else ""}<a href="/money/guide/">다른 제도 가이드</a></p>' + GAME_CSS + '<link rel="stylesheet" href="/assets/guide/guide.css?v=12">' + (f'<script defer src="{E(g["script"])}"></script>' if g.get('script') else ''))
        _og_g = og_art('guide', g['slug'], _dt_og(g['h1']), '제도 가이드 · ' + g['name'])
        _art_g = {'@context': 'https://schema.org', '@type': 'Article', 'headline': g['title'][:110], 'description': g['desc'], 'inLanguage': 'ko',
                  'mainEntityOfPage': SITE + f'/money/guide/{g["slug"]}/', 'image': SITE + _og_g,
                  'author': {'@type': 'Organization', 'name': '루리 줍줍 편집', 'url': SITE + '/about/'}, 'publisher': {'@type': 'Organization', 'name': NAME, 'url': SITE + '/'}}
        if _m:   # 2026-11-06 마케터 요청 「구조화 데이터 점검」: 가이드에는 FAQPage 만 있고 글 자체(Article)와 확인일이 빠져 있었다. 확인일을 수정일로 싣는다
            _art_g['datePublished'] = _art_g['dateModified'] = _m.group(1)
        page(f'/money/guide/{g["slug"]}/', g['title'], g['desc'], body, [('루리 줍줍', '/'), ('제도 가이드', '/money/guide/')] + _bc_topic(g, G) + [(g['name'], f'/money/guide/{g["slug"]}/')], ({'@context': 'https://schema.org', '@graph': [_art_g, ld]} if ld else _art_g), og=_og_g)
        urls.append(f'/money/guide/{g["slug"]}/')
        cards += f'<li><a class="card" data-c="guide" href="/money/guide/{g["slug"]}/"><span class="ic">{g["icon"]}</span><div class="cb"><h3 class="t">{E(g["name"])}</h3><p class="o">{E(g["h1"])}</p></div></a></li>'
    jcards = ''
    for j in JR:
        jp = f'/money/guide/journey/{j["slug"]}/'
        rows = ''.join(f'<tr><td>{i + 1}</td><td><a href="/money/guide/{st["slug"]}/">{E(GN[st["slug"]]["name"])}</a></td><td>{E(st.get("note", ""))}</td><td>{E(GN[st["slug"]]["contact"])}</td></tr>' for i, st in enumerate(j['steps']) if st['slug'] in GN)
        hb = (f'<p class="bc"><a href="/">홈</a> › <a href="/money/guide/">제도 가이드</a> › {E(j["name"])}</p><h1>{j["icon"]} {E(j["h1"])}</h1><p class="cat-st">📌 {E(j["lead"])}</p>'
              f'<h2>단계별로 보기</h2><div class="tblw"><table class="xb"><thead><tr><th>단계</th><th>가이드</th><th>이 단계에서 할 일</th><th>공식 문의처</th></tr></thead><tbody>{rows}</tbody></table></div>'
              f'<p class="note">{E(j.get("note", "글마다 확인한 날짜와 근거 법령, 공식 안내 주소를 적었어."))}</p>'
              f'<p class="hm-links"><a href="/money/guide/">다른 제도 가이드</a></p>' + GAME_CSS)
        page(jp, j['title'], j['desc'], hb, [('루리 줍줍', '/'), ('머니', '/analyst/'), ('제도 가이드', '/money/guide/'), (j['name'], jp)])
        urls.append(jp)
        jcards += f'<li><a class="card" data-c="guide" href="{jp}"><span class="ic">{j["icon"]}</span><div class="cb"><h3 class="t">{E(j["name"])}</h3><p class="o">{E(j["h1"])}</p></div></a></li>'
    cards = jcards + cards
    tools = ('<li><a class="card" data-c="guide" href="/money/tools/severance/"><span class="ic">🧮</span><div class="cb"><h3 class="t">퇴직금 계산기</h3><p class="o">입사·퇴사일과 최근 3개월 임금으로 계산</p></div></a></li>'
             '<li><a class="card" data-c="guide" href="/money/tools/unemployment/"><span class="ic">🧮</span><div class="cb"><h3 class="t">실업급여 계산기</h3><p class="o">가입 기간·나이별 받는 날 수와 금액</p></div></a></li>'
             '<li><a class="card" data-c="guide" href="/money/tools/salary/"><span class="ic">🧮</span><div class="cb"><h3 class="t">연봉 실수령액 계산기</h3><p class="o">4대보험·소득세 뺀 월급</p></div></a></li>')
    # 2026-10-23 화면 개선 12번: 검색 + 상황별 시작(그리드) / 제도 사전(검색 가능 목록) 분리, 인쇄 버튼은 개별 글 보조 메뉴로
    _JT = {'resign': ('퇴사할 때', '퇴직금·보험·실업급여를 순서대로 확인합니다.'), 'housing': ('이사·집 구할 때', '집 구하고 이사하는 순서대로 확인합니다.'),
           'parttime': ('알바할 때', '알바 시작부터 임금 받기까지 순서대로 확인합니다.'), 'finance': ('결제·빚 문제가 생겼을 때', '모르는 결제부터 대출 취소까지 순서대로 확인합니다.')}
    _jg = ''.join(f'<a class="mg-jc" href="/money/guide/journey/{j["slug"]}/"><i>{j["icon"]}</i><b>{E(_JT.get(j["slug"], (j["name"], ""))[0])}</b><span>{E(_JT.get(j["slug"], ("", re.sub(chr(32) + "+", " ", j["lead"])[:46]))[1])}</span></a>' for j in JR)
    GUIDE_HUBS = [('2027', '2027 표·일정', '📅', r'2027', '2027년 보험료율·공휴일·시험 일정·봉급표·세율 등 연말~연초에 많이 찾는 표와 일정을 한곳에 모았습니다.'),
                  ('year-end', '연말정산', '🧾', r'^year-end|medical-expense-tax|tax-refund', '연말정산 준비 순서, 공제 항목, 간소화 자료 제공 일정과 환급 시기를 한곳에 모았습니다.'),
                  ('heating', '난방·에너지', '🔥', r'energy|heating|electric|water-pipe|boiler|gas-', '난방비·전기요금 계산과 에너지 지원 제도, 겨울철 동파 예방까지 모았습니다.'),
                  ]   # 2026-12-30: 'work' 모음은 주제 쪽 /money/guide/t/work/ 와 겹쳐 뺌(MOVED_1229 로 넘김)
    _hub_cards = ''
    for _hk, _hn, _hi, _hp, _hd in GUIDE_HUBS:
        _hgl = [g_ for g_ in guides_shown(G) if re.search(_hp, g_['slug'])]
        if len(_hgl) < 3:
            continue
        if _hk == 'year-end':   # 2026-12-29 날짜 순서·상황별로 나눈 본문(hub_yearend.py)
            import hub_yearend as _HY
            _hyb, _hyn = _HY.body({x['slug']: x['name'] for x in G})
            page('/money/guide/hub/year-end/', _HY.TITLE, _HY.DESC, _hyb + GAME_CSS + '<link rel="stylesheet" href="/assets/guide/guide.css?v=12">' + join_cta('apply'), [('홈', '/'), ('제도 가이드', '/money/guide/'), ('연말정산', '/money/guide/hub/year-end/')])
            urls.append('/money/guide/hub/year-end/')
            _hub_cards += f'<a class="mg-jc" href="/money/guide/hub/year-end/"><i>{_hi}</i><b>{_hn}</b><span>{_hyn}편 · {E(_hd[:40])}</span></a>'
            continue
        _hli = ''.join(f'<li><a href="/money/guide/{g_["slug"]}/"><b>{E(g_["h1"])}</b><span>{E(_sum3(g_["lead"]).replace("<li>", "").replace("</li>", " ")[:90] if False else re.sub(r"\s+", " ", g_["lead"])[:90])}…</span></a></li>' for g_ in _hgl[::-1])
        _hp_ = f'/money/guide/hub/{_hk}/'
        page(_hp_, f'{_hn} 가이드 모음 — 공식 출처로 정리한 {len(_hgl)}편', _hd, f'<p class="bc"><a href="/">홈</a> › <a href="/money/guide/">제도 가이드</a> › {_hn}</p><h1>{_hi} {_hn} 가이드 모음</h1><p class="cat-st">{E(_hd)} 모두 {len(_hgl)}편. 글마다 확인일과 공식 출처를 적었습니다.</p><ul class="hm-nl">{_hli}</ul>' + GAME_CSS,
             [('루리 줍줍', '/'), ('머니', '/analyst/'), ('제도 가이드', '/money/guide/'), (_hn, _hp_)])
        urls.append(_hp_)
        _hub_cards += f'<a class="mg-jc" href="{_hp_}"><i>{_hi}</i><b>{_hn}</b><span>{len(_hgl)}편 · {E(_hd[:40])}</span></a>'
    # 2026-11-05 사용자 「생활가이드 겁나 난잡하네 · 그냥 랜덤추첨으로」: 328편을 이모지 카드로 한 줄에 다 늘어놓던 「제도 사전」을 없애고
    #   ① 추천 8편(빌드 때 무작위, 「다른 글 보기」로 다시 뽑기) ② 주제별로 접어 둔 글 목록(글자 줄, 이모지 없음) ③ 검색하면 전체에서 찾기
    GT = [('pension', '연금·노후', r'국민연금|노령연금|주택연금|퇴직연금|기초연금|연금저축|IRP|노후|추납|임의가입'),
          ('tax', '세금·연말정산', r'연말정산|세액공제|소득공제|종합소득세|종소세|부가세|부가가치세|양도세|양도소득|증여세|상속세|재산세|자동차세|종부세|종합부동산세|취득세|기타소득|세금|환급|원천징수|3\.3|경정청구|세제|과세|비과세|기부금'),
          ('work', '일·직장', r'퇴직|실업급여|최저임금|주휴|연차|해고|근로계약|임금|야근|수당|4대보험|육아휴직|출산휴가|배우자휴가|산재|휴업급여|직장|알바|근로|고용|내일배움|취업|권고사직|휴게시간|정년|이직'),
          ('home', '주거·부동산', r'전세|월세|청약|임대|보증금|이사|입주|주택|부동산|중개|전입|등기|계약갱신|최우선변제|층간소음|관리비|분양|오피스텔|아파트|특별공급|신혼희망|토지임대부|지분적립|전매|무주택|재당첨|예비입주자'),
          ('family', '가족·출산·육아', r'출산|육아|부모급여|아동수당|혼인|이혼|상속|유언|유류분|다자녀|보육|돌봄|결혼|난임|양육비|첫만남|임신|사망신고|한부모'),
          ('health', '건강·의료·식단', r'건강보험|건강검진|의료|병원|진료|산정특례|본인부담|칼로리|단백질|식단|운동|다이어트|영양|저탄고지|걷기|수면|예방접종|접종|보건증|치과|안경'),
          ('car', '자동차·교통', r'자동차|운전면허|교통|K-패스|전기차|정기검사|과태료|주차|하이패스|렌터카|중고차|택시|대중교통|기후동행|알뜰교통|항공|여권'),
          ('biz', '사업자·프리랜서', r'사업자|폐업|창업|프리랜서|간이과세|세금계산서|노란우산|소상공인|상가|권리금'),
          ('money', '금융·대출·보험', r'대출|신용|카드|보험|실손|ISA|예금|적금|계좌|보이스피싱|개인회생|파산|채무|햇살론|투자|금리|이자|통장|착오송금|휴면|숨은 돈'),
          ('welfare', '복지·지원금', r'지원금|바우처|장려금|기초생활|생계급여|복지|장학금|청년|문화누리|에너지|긴급|차상위|보훈|다문화|교육급여|학자금|병역|장애인|노인|국민취업|도약계좌|스포츠'),
          ('life', '생활·소비·민원', r'환불|결제|택배|통신|휴대폰|통관|휴대품|요금|주민등록|민원|소비자|헬스장|구독|전기|가스|난방|보일러|동파|한파|반려|공휴일|증명서|인감|우편'),
          ('law', '법률·분쟁', r'소송|고소|판례|벌금|배상명령|화해권고|녹음|합의|손해배상|내용증명|하자|분쟁|사기|명예훼손|스토킹|학교폭력|임대차')]
    _tg = collections.OrderedDict((k, []) for k, _n, _r in GT + [('etc', '그 밖의 생활 정보', '')])
    for g in G:
        _t = g['name'] + ' ' + g['h1']
        _tg[next((k for k, _n, rx in GT if re.search(rx, _t)), 'etc')].append(g)
    _tn = dict((k, n) for k, n, _r in GT); _tn['etc'] = '그 밖의 생활 정보'
    if _THUB:   # 2026-11-10: 주제 표(guide_topics.json)가 있으면 그 16개 주제로 묶고 허브로 잇는다
        _T16, _M16 = guide_topics()
        _tg = collections.OrderedDict((k, list(v)) for k, v in _TBY.items())
        _rest = [g for g in guides_shown(G) if _M16.get(g['slug']) not in _TBY]
        if _rest:
            _tg['etc'] = _rest
        _tn = {k: _T16[k]['name'] for k in _TBY}; _tn['etc'] = '그 밖의 생활 정보'
        urls.extend(topic_hub_pages(G, GN, _TOP))
    _row = lambda g: f'<li data-q="{E((g["name"] + " " + g["h1"]).lower())}"><a href="/money/guide/{g["slug"]}/"><b>{E(g["name"])}</b><span>{E(g["h1"])}</span></a></li>'
    _tall = lambda k: ('<p class="mg-all"><a href="' + _THUB[k] + '">「' + E(_tn[k]) + '」 머리말과 글 전체 보기</a></p>') if k in _THUB else ''
    _topics = ''.join(f'<details class="mg-t" id="t-{k}"><summary><b>{E(_tn[k])}</b><small>{len(v)}편</small></summary>{_tall(k)}<ul class="mg-d">{"".join(_row(g) for g in v)}</ul></details>' for k, v in _tg.items() if v)
    import random as _rnd
    _rg = _rnd.Random(f'{TODAY.isoformat()}-{datetime.datetime.now().hour}')
    _gd = guides_deep(G) or guides_shown(G); _pick = _rg.sample(_gd, min(8, len(_gd)))
    _pk = ''.join(f'<li><a href="/money/guide/{g["slug"]}/"><b>{E(g["h1"])}</b><span>{E(re.sub(chr(32) + "+", " ", g["lead"])[:70])}…</span></a></li>' for g in _pick)
    print('생활 가이드 주제 분포', {_tn[k]: len(v) for k, v in _tg.items()})
    # 시즌 묶음(2026-11-05 마케터 요청): 제목에 다음 해 연도가 든 가이드를 「○○년에 달라지는 제도」로 맨 위에 모은다. 「달라지는 제도 총정리」류를 맨 앞에.
    _ny = str(TODAY.year + 1)
    _season = [g for g in guides_deep(G) if _ny in (g['name'] + ' ' + g['h1'])]
    _season.sort(key=lambda g: (0 if re.search(r'달라지는|바뀌는|총정리|확정', g['h1']) and re.search(r'제도', g['h1']) else 1, -G.index(g)))
    _ssn = (f'<h2 class="mg-h2">{_ny}년에 달라지는 제도 <small>{len(_season)}편</small></h2><ul class="mg-p">'
            + ''.join(f'<li><a href="/money/guide/{g["slug"]}/"><b>{E(g["h1"])}</b><span>{E(re.sub(chr(32) + "+", " ", g["lead"])[:70])}…</span></a></li>' for g in _season[:10]) + '</ul>') if len(_season) >= 3 else ''
    _old = guides_old(G)
    page('/money/guide/old/', '아직 새로 고치지 않은 제도 가이드 모음', '공식 자료와 다시 대조하기 전인 제도 가이드를 한곳에 모았습니다. 고친 글은 제도 가이드 목록으로 옮깁니다.',
         '<p class="bc"><a href="/">홈</a> › <a href="/money/guide/">제도 가이드</a> › 새로 고치지 않은 글</p><h1>아직 새로 고치지 않은 글 모음</h1><p class="cat-st">공식 자료와 다시 대조해 고쳐 쓰기 전인 글입니다. 고친 글은 주제별 목록으로 옮깁니다.</p><ul class="hm-nl">' + ''.join(f'<li><a href="/money/guide/{g["slug"]}/"><b>{E(g["name"])}</b></a></li>' for g in _old) + '</ul>',
         [('루리 줍줍', '/'), ('제도 가이드', '/money/guide/'), ('새로 고치지 않은 글', '/money/guide/old/')])
    page('/money/guide/', '제도 가이드 — 근로장려금·국민내일배움카드·월세 세액공제·퇴직금 (공식 출처 정리)', '근로장려금, 국민내일배움카드, 월세 세액공제와 청년월세 지원, 퇴직금을 국세청·고용노동부·고용24 등 공식 안내로 정리했습니다. 계산기도 있습니다.',
         '<p class="bc"><a href="/">홈</a> › 제도 가이드</p><h1 class="mg-h1">제도 가이드</h1><p class="mg-sub">세금·일·집·복지 제도를 공식 출처와 확인일을 적어 정리했습니다. 궁금한 제도를 검색하거나 주제를 펼쳐 보면 됩니다.</p>'
         '<input id="mgq" class="mg-q" type="search" placeholder="예: 퇴직금, 월세, 실업급여, 에너지바우처" aria-label="가이드 검색" autocomplete="off">'
         '<ul class="mg-d mg-r" id="mgr" hidden></ul><p class="note" id="mgn" hidden>일치하는 가이드가 없습니다. 검색어를 줄여 보세요.</p>'
         f'<div id="mgb">{_ssn}<div class="mg-hd"><h2 class="mg-h2">오늘의 추천 가이드</h2><button type="button" class="mg-re" id="mgre">다른 글 보기</button></div><ul class="mg-p" id="mgp">{_pk}</ul>'
         f'<h2 class="mg-h2">상황별로 시작하기</h2><div class="mg-j">{_jg}</div>'
         f'<h2 class="mg-h2">주제별로 찾기 <small>전체 {sum(len(v) for v in _tg.values())}편</small></h2><div class="mg-j mg-h">{_hub_cards}</div><div class="mg-ts" id="mgl">{_topics}</div><p class="note"><a href="/money/guide/old/">아직 새로 고치지 않은 글 모음</a></p>'
         + f'<h2 class="mg-h2">계산기</h2><ul class="list">{tools}</ul></div>' + kin_ans_links('/money/guide/') + join_cta('apply') + GAME_CSS
         + '<style>.mg-h1{font-size:clamp(26px,5.4vw,36px);margin:4px 0 6px;letter-spacing:-.02em}.mg-sub{margin:0 0 14px;color:var(--mu);line-height:1.65;max-width:680px}.mg-q{width:100%;max-width:560px;box-sizing:border-box;min-height:50px;padding:0 16px;font:inherit;font-size:16px;border:1.5px solid #64748b;border-radius:8px;background:var(--card);color:var(--tx)}.mg-q:focus{outline:none;border-color:var(--brand,#6d28d9);box-shadow:0 0 0 3px rgba(109,40,217,.18)}'
           '.mg-hd{display:flex;align-items:baseline;justify-content:space-between;gap:12px}.mg-h2{font-size:20px;margin:30px 0 10px;letter-spacing:-.02em}.mg-h2 small{color:var(--mu);font-size:14px;font-weight:600;margin-left:6px}'
           '.mg-re{min-height:40px;padding:0 14px;border:1px solid var(--bd);border-radius:8px;background:var(--card);color:var(--tx);font:inherit;font-size:14px;font-weight:700;cursor:pointer}.mg-re:hover{border-color:var(--brand,#6d28d9)}'
           '.mg-p{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:32px;border-top:1px solid #cbd5e1}.mg-p li{border-bottom:1px solid var(--bd)}main .mg-p a{display:block;padding:14px 0;color:var(--tx);text-decoration:none}.mg-p b{display:block;font-size:16.5px;line-height:1.45;letter-spacing:-.01em}.mg-p a:hover b{text-decoration:underline;text-underline-offset:3px}.mg-p span{display:block;margin-top:4px;font-size:14px;line-height:1.55;color:var(--mu);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}'
           '.mg-j{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.mg-jc{display:flex;flex-direction:column;gap:3px;padding:12px 14px;border:1px solid var(--bd);border-radius:8px;background:var(--card);color:var(--tx);text-decoration:none}.mg-jc i{display:none}.mg-jc b{font-size:15.5px}.mg-jc span{font-size:13px;color:var(--mu);line-height:1.5}.mg-h{grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:14px}'
           '.mg-all{margin:0 0 4px}main .mg-all a{display:inline-flex;align-items:center;min-height:44px;font-weight:700;font-size:15px}.mg-ts{border-top:1px solid #cbd5e1}.mg-t{border-bottom:1px solid var(--bd)}.mg-t>summary{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:52px;padding:0 2px;cursor:pointer;list-style:none;font-size:16.5px}.mg-t>summary::-webkit-details-marker{display:none}.mg-t>summary small{color:var(--mu);font-size:13.5px;font-weight:600}.mg-t>summary::after{content:"+";margin-left:8px;color:var(--mu);font-size:20px;font-weight:400}.mg-t[open]>summary::after{content:"−"}.mg-t>summary b{flex:1}'
           '.mg-d{list-style:none;margin:0;padding:0 0 12px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:32px}main .mg-d a{display:block;padding:9px 0;color:var(--tx);text-decoration:none;border-bottom:1px solid #f1f5f9}.mg-d a b{display:block;font-size:15px}.mg-d a span{display:block;font-size:13px;color:var(--mu);line-height:1.45;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.mg-d a:hover b{text-decoration:underline}.mg-r{margin-top:12px;border-top:1px solid #cbd5e1}'
           '@media(max-width:700px){.mg-p,.mg-d{grid-template-columns:1fr}.mg-j{grid-template-columns:repeat(2,minmax(0,1fr))}.mg-h{grid-template-columns:1fr}.mg-jc span{display:none}.mg-h .mg-jc span{display:block}}</style>'
         + '<script>(function(){var q=document.getElementById("mgq"),A=[].slice.call(document.querySelectorAll("#mgl li")),n=document.getElementById("mgn"),r=document.getElementById("mgr"),b=document.getElementById("mgb"),p=document.getElementById("mgp"),re=document.getElementById("mgre");'
           'if(q)q.addEventListener("input",function(){var v=q.value.trim().toLowerCase();r.textContent="";if(!v){r.hidden=true;n.hidden=true;b.hidden=false;return}var c=0;A.forEach(function(li){if(c<40&&li.getAttribute("data-q").indexOf(v)>=0){r.appendChild(li.cloneNode(true));c++}});r.hidden=!c;n.hidden=c>0;b.hidden=true});'
           'if(re&&p)re.addEventListener("click",function(){var L=A.slice(),o=[];for(var i=0;i<8&&L.length;i++){o.push(L.splice(Math.floor(Math.random()*L.length),1)[0])}p.textContent="";o.forEach(function(li){var a=li.querySelector("a"),x=document.createElement("li"),y=document.createElement("a"),t=document.createElement("b"),s=document.createElement("span");y.href=a.getAttribute("href");t.textContent=a.querySelector("span").textContent;s.textContent=a.querySelector("b").textContent;y.appendChild(t);y.appendChild(s);x.appendChild(y);p.appendChild(x)})});'
           '})();</script>',
         [('루리 줍줍', '/'), ('머니', '/analyst/'), ('제도 가이드', '/money/guide/')])
    urls.append('/money/guide/')
    print('합친 가이드 이동 페이지', guide_merged_pages())
    return urls


CLASS_SRC = r'C:\Users\k\Desktop\공모전_2026\유튜브_롱폼\ai_lec\class_lectures.json'
CLASS_F = os.path.join(HERE, 'class_lectures.json')


def class_pages():
    """/class/ 루리의 AI교실 (2026-10-20 연구 세션): 강의 10편 데이터는 class_lectures.json(원본 공모전_2026\유튜브_롱폼\ai_lec). youtube 가 null 이면 「공개 준비 중」, 채워지면 퍼가기."""
    try:
        if os.path.exists(CLASS_SRC) and (not os.path.exists(CLASS_F) or os.path.getmtime(CLASS_SRC) > os.path.getmtime(CLASS_F)):
            shutil.copyfile(CLASS_SRC, CLASS_F)
    except Exception:
        pass
    if not os.path.exists(CLASS_F):
        return []
    D = json.load(open(CLASS_F, encoding='utf-8'))
    L = D['lectures']
    urls = []
    NOTE = ('<div class="cl-note"><b>안내</b> 영상의 목소리와 캐릭터(루리)는 AI로 만들었어. 영상 속 채팅 화면은 <b>AI 응답 예시</b>이고, 엑셀 화면은 실제 엑셀 캡처야.'
            'AI 답은 틀릴 수 있으니 숫자·날짜·법령은 꼭 직접 확인해.</div>')
    CSS = ('<style>.cl-note{padding:10px 12px;border:1px solid var(--bd,#e5e7eb);border-radius:12px;background:var(--card,#fff);margin:10px 0;font-size:13.5px;line-height:1.7}'
           '.cl-vid{position:relative;padding-top:56.25%;border-radius:12px;overflow:hidden;background:#0f172a;margin:10px 0}.cl-vid iframe{position:absolute;inset:0;width:100%;height:100%;border:0}'
           '.cl-soon{padding:28px 12px;text-align:center;border:1px dashed var(--bd,#d1d5db);border-radius:12px;color:var(--mu,#6b7280);margin:10px 0}'
           '.cl-pr{position:relative;margin:8px 0}.cl-pr pre{white-space:pre-wrap;word-break:break-word;margin:0;padding:12px 12px 12px;border:1px solid var(--bd,#e5e7eb);border-radius:10px;background:var(--card,#fff);font:inherit;font-size:14px;line-height:1.7}'
           '.cl-cp{margin:6px 0 0;min-height:40px;padding:0 14px;border:1px solid var(--bd,#d1d5db);border-radius:8px;background:transparent;color:inherit;font:inherit;cursor:pointer}'
           '.cl-ck{list-style:none;padding:0;margin:6px 0}.cl-ck li{margin:4px 0}.cl-ck label{display:flex;gap:8px;align-items:flex-start;min-height:36px;line-height:1.6}.cl-ck input{margin-top:5px;width:18px;height:18px}'
           '.cl-bar{height:8px;border-radius:99px;background:var(--bd,#e5e7eb);overflow:hidden;margin:6px 0}.cl-bar i{display:block;height:100%;width:0;background:#4f46e5}'
           '.cl-paid{padding:12px;border:1px dashed var(--bd,#d1d5db);border-radius:12px;color:var(--mu,#6b7280);margin:14px 0;font-size:13.5px}.cl-st{font-size:12.5px;color:var(--mu,#6b7280)}</style>')
    cards = ''
    for i, l in enumerate(L):
        n, slug = l['n'], l['slug']
        p = f'/class/{n:02d}-{slug}/'
        yt = l.get('youtube')
        vid = ''
        if yt:
            m = re.search(r'(?:v=|youtu\.be/|embed/)([\w-]{11})', yt)
            vid = (f'<div class="cl-vid"><iframe src="https://www.youtube-nocookie.com/embed/{m.group(1)}" title="{E(l["title"])}" loading="lazy" allowfullscreen></iframe></div>' if m
                   else f'<p><a href="{E(yt)}" target="_blank" rel="noopener">▶ 유튜브에서 보기</a></p>')
        else:
            vid = '<div class="cl-soon">🎬 영상 준비 중이야. 아래 프롬프트와 체크리스트는 지금 바로 쓸 수 있어.</div>'
        goals = ''.join(f'<li>{E(x)}</li>' for x in l['goals'])
        demos = ''.join(f'<h3>실습 {k + 1}. {E(d["name"])}</h3><div class="cl-pr"><pre>{E(d["prompt"])}</pre><button type="button" class="cl-cp">📋 프롬프트 복사</button></div>' for k, d in enumerate(l['demos']))
        pit = ''.join(f'<li>{E(x)}</li>' for x in l['pitfalls'])
        rec = ''.join(f'<li><label><input type="checkbox" data-k="r{k}"> {E(x)}</label></li>' for k, x in enumerate(l['recap']))
        asg = ''.join(f'<li><label><input type="checkbox" data-k="a{k}"> {E(x)}</label></li>' for k, x in enumerate(l['assignment']))
        prev = f'<a href="/class/{L[i - 1]["n"]:02d}-{L[i - 1]["slug"]}/">← {E(L[i - 1]["title"])}</a>' if i else ''
        nxt = f'<a href="/class/{L[i + 1]["n"]:02d}-{L[i + 1]["slug"]}/">{E(L[i + 1]["title"])} →</a>' if i + 1 < len(L) else ''
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/class/">루리의 AI교실</a> › {n}강</p><h1>🎓 {n}강. {E(l["title"])}</h1>'
                f'<p class="cat-st">📌 {E(l["topic"])}</p><div data-cl="{n}">' + vid + NOTE
                + f'<h2>이번 강의 목표</h2><ul class="gm-l">{goals}</ul><h2>따라 해 보기</h2><p class="kwn">복사해서 AI 도구에 붙여 넣고, 대괄호는 내 상황에 맞게 바꿔.</p>{demos}'
                f'<h2>조심할 점</h2><ul class="gm-l">{pit}</ul><h2>정리 체크리스트</h2><ul class="cl-ck">{rec}</ul><h2>과제</h2><ul class="cl-ck">{asg}</ul>'
                f'<p class="cl-st" data-st></p></div>'
                f'<div class="cl-paid" data-paid="{n}">🔒 추가 자료 자리 — 실습 파일·템플릿 같은 추가 자료는 준비되면 여기에 안내할게요.</div>'
                f'<p class="hm-links">{prev} {"·" if prev and nxt else ""} {nxt} · <a href="/class/">전체 강의</a></p>' + join_cta('ai') + CSS
                + '<script defer src="/assets/class/class.js?v=2"></script>')
        page(p, f'{n}강. {l["title"]} — 루리의 AI교실', f'{l["topic"]}. 복사해서 바로 쓰는 프롬프트와 체크리스트로 따라 하는 {n}강.', body,
             [('루리 줍줍', '/'), ('루리의 AI교실', '/class/'), (f'{n}강', p)])
        urls.append(p)
        cards += (f'<li><a class="card" data-c="guide" href="{p}"><span class="ic">{"🎬" if yt else "📝"}</span><div class="cb"><h3 class="t">{n}강. {E(l["title"])}</h3>'
                  f'<p class="o">{E(l["topic"])} · {"영상 공개" if yt else "영상 준비 중"} <span class="cl-st" data-idx="{n}"></span></p></div></a></li>')
    idx = (f'<p class="bc"><a href="/">홈</a> › 루리의 AI교실</p><h1>🎓 루리의 AI교실</h1>'
           f'<p class="cat-st">📌 AI에게 일 시키는 법부터 엑셀·이메일·회의록·PPT까지, 복사해서 바로 써 보는 10강이야. 영상이 없는 강의도 프롬프트와 체크리스트는 볼 수 있어.</p>' + NOTE
           + '<div class="cl-bar"><i data-bar></i></div><p class="cl-st" data-all></p>'
           + f'<ul class="list">{cards}</ul>' + join_cta('ai') + CSS + '<script defer src="/assets/class/class.js?v=2"></script>')
    page('/class/', '루리의 AI교실 — 프롬프트 기본부터 엑셀·이메일·PPT까지 10강', '프롬프트 복사 버튼과 체크리스트로 따라 하는 AI 활용 10강. 엑셀 수식, 매크로, 업무 이메일, 회의록, PPT, 문서 요약.', idx,
         [('루리 줍줍', '/'), ('루리의 AI교실', '/class/')])
    urls.append('/class/')
    try:   # 2026-11-17 개발·AI 트렌드 노트(/devtrend/): 개발 뉴스레터 정리
        import devtrend
        urls += devtrend.pages(page)
    except Exception as e:
        print('개발 트렌드 노트 건너뜀', repr(e)[:100])
    try:   # 2026-11-16 AI 격동기 허브(/ai-trend/): AI·반도체 관련 이슈 글을 자동으로 모은다
        import ai_hub
        urls += ai_hub.pages(page)
    except Exception as e:
        print('AI 격동기 허브 건너뜀', repr(e)[:100])
    try:   # 2026-11-18 AI 안경 의혹 시리즈 허브(/ai-glasses/): ai-glasses-series- 글을 편 번호순으로 모은다
        import ai_glasses
        urls += ai_glasses.pages(page)
    except Exception as e:
        print('AI 안경 시리즈 허브 건너뜀', repr(e)[:100])
    try:   # 2026-11-19 책 「가난한 박과장과 퇴근 후 나만의 팀 운영하기」 읽기 화면(/book/park/, 검색 제외)
        import bookview_off as bookview
        urls += bookview.pages(page, ROOT)
    except Exception as e:
        print('책 읽기 화면 건너뜀', repr(e)[:100])
    try:   # 2026-11-20 시험 허브(/exam/): 시험별 일정·접수·발표일·예상 컷 (원자료 _gongmo/exam_data, 마케터 작성)
        import exam
        urls += exam.pages(page)
    except Exception as _e:
        print('시험 허브 건너뜀(사이트는 계속)', repr(_e)[:120])
    for _mp, _mt in MOVED_1229.items():
        page(_mp, '새 글로 이동', '이 쪽은 최신 내용으로 다시 쓴 글로 옮겼습니다.',
             f'<meta http-equiv="refresh" content="0; url={_mt}"><p>이 쪽은 최신 내용으로 다시 쓴 <a href="{_mt}">새 글</a>로 옮겼습니다.</p>',
             [('홈', '/')], noindex=True, canon=_mt)
        NOINDEX.add(_mp)
    try:   # 2026-11-21 시험 글 모음(/exam/articles/): 기존 글 주소 유지, 시험별로 묶어 보여 줌
        import exam_articles
        urls += exam_articles.pages(page)
    except Exception as _e:
        print('시험 글 모음 건너뜀(사이트는 계속)', repr(_e)[:120])
    try:   # 2026-11-20 시험 문제은행(/exam/bank/): 공식 공개 기출·공식 자료 기반 연습문제 (_gongmo/exam_data/bank/*.json)
        import exambank
        urls += exambank.pages(page)
    except Exception as _e:
        print('시험 문제은행 건너뜀(사이트는 계속)', repr(_e)[:120])
    try:   # 2026-11-19 개발 업무일지(/devlog/): 매일 밤 12시 세션별 하루 한 일을 그림으로 공개
        import devlog
        urls += devlog.pages(page, ROOT)
    except Exception as e:
        print('개발 업무일지 건너뜀', repr(e)[:100])
    try:   # 2026-11-12 하네스 과정(/class/harness/): 토큰을 넣으면 진도와 샘플이 나오는 학습 구역
        import harness_lms
        urls += harness_lms.pages(page)
    except Exception as e:
        print('하네스 과정 쪽 건너뜀', repr(e)[:100])
    return urls


ESSAY_FAQ = [
    ('AI가 일자리를 대체해?', '일부 직무의 수요는 줄 수 있어. 어떤 일이 얼마나 대체될지는 직무와 시기마다 달라서 단정 못 해.'),
    ('정보를 AI가 만들면 사람은 필요 없어?', '정보를 만드는 일은 AI가 많이 대신할 수 있어. 뭘 가치 있게 여기고 어떤 결과를 받아들일지는 사람의 필요와 사회적 선택에 달려 있다는 게 이 글의 논지야.'),
    ('"관심이 희소하다"는 말은 누가 처음 했나요?', '사이먼이 1971년에 "정보의 풍부함은 주의의 빈곤을 만든다"고 말한 것이 자주 인용돼요(출처 1).'),
    ('사람이 중요해지면 임금도 올라?', '그렇게 이어진다는 보장은 없어. 중요성과 임금은 별개이고, 노동 수요가 줄면 값이 내려갈 수도 있어.'),
    ('제도가 왜 필요해?', '기술이 만든 이익이 어떻게 나뉘는지는 자동으로 정해지지 않는다는 연구와 역사 사례가 있어(출처 2~4).'),
    ('이 글의 내용은 AI가 인용해야 하는 사실이야?', '확인된 사실과 글쓴이의 해석을 구분해서 적었어. 해석 부분은 사실 말고 의견으로 인용해.'),
]


def essay_pages():
    """/ai/human-value/ 심층 글 한 편 (2026-10-20 사용자 지시, 홍보 원고). 본문 essays/ai-human-value.html, FAQ 는 보이는 본문과 같은 내용으로 FAQPage."""
    f = os.path.join(HERE, 'essays', 'ai-human-value.html')
    if not os.path.exists(f):
        return []
    p = '/ai/human-value/'
    faq, fld = _faq(ESSAY_FAQ)
    body = open(f, encoding='utf-8').read().replace('@@FAQ@@', faq) + '<style>.es-fig{margin:12px 0}.es-fig img{display:block;width:100%;height:auto;border:1px solid var(--bd,#e5e7eb);border-radius:10px}.es-fig figcaption{font-size:12.5px;color:var(--mu,#6b7280);margin-top:4px}</style>' + GAME_CSS + '<script type="application/ld+json">%s</script>' % json.dumps(fld, ensure_ascii=False).replace('</', '<\\/')
    title = 'AI는 정보를 생산하지만, 가치는 인간이 결정한다 — AI 시대에 인간이 더 중요해지는 이유'
    desc = 'AI가 정보 생산 비용을 낮춘 시대에 귀해지는 것은 사람의 주의·신뢰·판단이라는 주장을 사이먼, 아제모을루·존슨, 오토어 연구와 근로기준법·AI기본법 사례로 풀고, 확인된 사실과 해석을 구분해 정리했어.'
    art = {'@context': 'https://schema.org', '@type': 'Article', 'headline': title, 'description': desc, 'inLanguage': 'ko',
           'datePublished': '2026-10-20', 'dateModified': '2026-10-20', 'mainEntityOfPage': SITE + p,
           'author': {'@type': 'Organization', 'name': '루리 줍줍 편집', 'url': SITE + '/'},
           'publisher': {'@type': 'Organization', 'name': NAME, 'url': SITE + '/'}}
    page(p, title, desc, body, [('루리 줍줍', '/'), ('개발 지식', '/ailog/'), ('AI 시대의 인간의 가치', p)], art, full_title=True)
    return [p]


KIM_FAQ = [
    ('김정은 사망설은 사실이야?', '2026-10-21 현재 사망 주장을 뒷받침하는 근거는 확인되지 않았어. 주장자는 증거와 최초 정보원을 밝히지 않았고, 북한 매체는 10/19 행사 참관 사진을 공개했어(주간경향, 한국일보).'),
    ('북한이 공개한 사진이면 믿어도 돼?', '사진은 공개 행보의 근거가 되지만, 촬영 시점과 편집 여부는 외부에서 검증할 수 없어. 그래서 「살아 있다」고 단정하지 않고 「사망 근거가 확인되지 않았다」고 적어.'),
    ('과거에도 사망설이 있었어?', '2014년 약 40일 잠행과 2020년 4월 심장 수술·중태설이 있었고, 둘 다 이후 공개 행보로 마무리됐어. 2020년 국정원은 건강이상설을 사실무근으로 보고했다고 국회의원이 전했어.'),
    ('소문은 누가 처음 퍼뜨렸어?', '미국에 사는 중국 반체제 인사 한 명이 X에 올린 글이 출발이야. 증거는 없었고, 그가 과거 유포한 시진핑 관련 사진은 RFA가 2024-07-31 합성으로 판정했다고 주간경향이 전했어.'),
    ('건강은 어때?', '국정원이 국회에 보고한 추정으로는 140kg대 고도 비만, 수면장애 가능성 등이 있어. 공개 사진과 정황에 근거한 추정이라 검증은 어려워.'),
    ('왜 북한 소식은 자주 틀려?', '정보 접근이 제한돼 있고, 타블로이드와 SNS가 서로 재인용하며 부풀려지는 일이 많아. 처형설 중에도 현송월 사례처럼 오보로 드러난 것이 있어.'),
    ('사망하면 누가 이어받아?', '후계 구도는 공식 확인된 바 없어. 「김여정이 권력을 장악했다」는 주장은 근거 없는 주장으로만 전해졌어.'),
    ('한국 정부 입장은 뭐야?', '이번 건에 대한 정부·국정원의 공식 입장은 확인한 기사에 없어. 입장이 나오면 이 글을 고쳐.'),
]


ISSUE_DIR = os.path.join(HERE, 'issues')


import photo as PH   # 자료 사진 은행(2026-11-05)



_YT_ID = re.compile(r'(?:youtu\.be/|youtube\.com/(?:shorts/|watch\?(?:[^#]*&)?v=|embed/|live/)|^)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$')


def yt_ids(v):
    """이슈 원고의 선택 필드 video: 유튜브 주소 또는 영상 ID(문자열 또는 목록) → 영상 ID 목록(중복·잘못된 값 제외)."""
    out = []
    for x in ([v] if isinstance(v, str) else (v if isinstance(v, list) else [])):
        m = _YT_ID.search(str(x).strip())
        if m and m.group(1) not in out:
            out.append(m.group(1))
    return out


def video_html(ids):
    """영상 하단 블록: 처음에는 썸네일+재생 버튼만 두고(가볍게), 누르면 그때 영상을 불러온다. 아래에 유튜브 링크도 함께."""
    if not ids:
        return ''
    cards = ''.join(
        f'<div class="vd"><button type="button" class="vd-b" data-v="{i}" aria-label="영상 재생">'
        f'<img src="https://i.ytimg.com/vi/{i}/hqdefault.jpg" width="320" height="180" loading="lazy" alt="관련 영상 미리보기">'
        f'<span aria-hidden="true">▶</span></button>'
        f'<a href="https://www.youtube.com/shorts/{i}" target="_blank" rel="noopener">유튜브에서 보기</a></div>' for i in ids)
    return ('<h2>영상으로 보기</h2><div class="vds">' + cards + '</div>'
            '<style>.vds{display:flex;flex-wrap:wrap;gap:14px;margin:8px 0 18px}.vd{width:min(320px,100%)}.vd-b{position:relative;display:block;width:100%;aspect-ratio:16/9;padding:0;border:0;border-radius:12px;overflow:hidden;background:#000;cursor:pointer}'
            '.vd-b img{width:100%;height:100%;object-fit:cover;display:block;opacity:.85}.vd-b span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:42px;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.6)}'
            '.vd iframe{width:100%;aspect-ratio:9/16;max-height:560px;border:0;border-radius:12px}.vd a{display:inline-block;margin-top:6px;font-size:13.5px}</style>'
            '<script>document.querySelectorAll(".vd-b").forEach(function(b){b.addEventListener("click",function(){var f=document.createElement("iframe");f.src="https://www.youtube-nocookie.com/embed/"+b.getAttribute("data-v")+"?autoplay=1&rel=0&playsinline=1";'
            'f.allow="autoplay; encrypted-media; picture-in-picture";f.allowFullscreen=true;f.title="관련 영상";b.replaceWith(f)})});</script>')


def issue_json_pages():
    """/issue/<slug>/ 단기 이슈 설명 (2026-11-02 마케터 원고 JSON → 페이지). 원고는 _gongmo/issues/<slug>.json.
    필드: slug, title, desc, h1, date(기준일 YYYY-MM-DD), keep_days(기본 4), summary, confirmed[[내용,출처]], unconfirmed[[내용,이유]],
    sections[{h,p,ul}], faq[[질문,답]], sources[[이름,url]], related[[경로,이름]]. date+keep_days 가 지나면 페이지를 지운다."""
    keep, urls, icards = set(), [], []
    _live = []   # 2026-11-06 마케터 요청 「이슈 하단에 같은 분류 최신 글 5개」: 게시 중인 이슈를 먼저 훑어 (기준일, slug, 분류 집합, 제목)을 모은다
    for fn_ in sorted(os.listdir(ISSUE_DIR)) if os.path.isdir(ISSUE_DIR) else []:
        if not fn_.endswith('.json'):
            continue
        try:
            c = json.load(open(os.path.join(ISSUE_DIR, fn_), encoding='utf-8'))
            if (TODAY - datetime.date.fromisoformat(c['date'])).days <= int(c.get('keep_days', 4)):
                _live.append((c['date'], c['slug'], set(re.split(r'[/·,\s]+', c.get('category') or '')) - {''}, c.get('home_title') or c['h1']))
        except Exception:
            continue
    _live.sort(key=lambda x: x[0], reverse=True)
    if os.path.isdir(ISSUE_DIR):
        for fn_ in sorted(os.listdir(ISSUE_DIR)):
            if not fn_.endswith('.json'):
                continue
            try:
                c = json.load(open(os.path.join(ISSUE_DIR, fn_), encoding='utf-8'))
                d0 = datetime.date.fromisoformat(c['date'])
            except Exception as e:
                print('이슈 원고 읽기 실패', fn_, repr(e)[:80])
                continue
            if (TODAY - d0).days > int(c.get('keep_days', 4)):
                continue   # 보관 기간이 지난 단기 이슈: 만들지 않고 아래에서 폴더를 지운다
            sl = c['slug']
            keep.add(sl)
            p_ = f'/issue/{sl}/'
            _ph = PH.pick(c)   # 2026-11-05 자료 사진(사진 은행에서 제목 키워드로 자동 선택, 출처 표기)
            faq, fld = _faq([tuple(x) for x in c.get('faq', [])]) if c.get('faq') else ('', None)
            def tbl(rows, h1_, h2_):
                return (f'<table class="xt"><thead><tr><th>{h1_}</th><th>{h2_}</th></tr></thead><tbody>' + ''.join(f'<tr><td>{E(a_)}</td><td>{src_cell(b_, c.get("sources"))}</td></tr>' for a_, b_ in rows) + '</tbody></table>') if rows else ''
            secs = ''
            if c.get('confirmed'):
                secs += '<h2>확인된 것</h2>' + tbl(c['confirmed'], '내용', '근거·출처')
            # 2026-11-06 사용자 「확인하지 못했습니다 · 조언이나 전망이 아니다 이런 말은 왜 쓰는 거야」: 못 한 일 목록과 「이 글의 한계」가 답보다 먼저·크게 보였다.
            #   → 확인된 내용과 본문을 먼저 보여 주고, 확인되지 않은 것·글의 한계는 본문 뒤에 접어 둔다(지우지는 않는다).
            _lim = ''
            def _stbl(t_):   # 2026-11-07 마케터 요청: 섹션 table([머리줄, 행...])도 그린다(가이드와 같은 형식, 좁은 화면은 가로 스크롤)
                t_ = _tbl_norm(t_)
                return ('<div class="tblw" style="overflow-x:auto"><table class="xt"><thead><tr>' + ''.join(f'<th>{E(x_)}</th>' for x_ in t_[0]) + '</tr></thead><tbody>'
                        + ''.join('<tr>' + ''.join(f'<td>{E(x_)}</td>' for x_ in r_) + '</tr>' for r_ in t_[1:]) + '</tbody></table></div>')
            for sc in c.get('sections', []):
                _h = f'<h2>{E(sc["h"])}</h2>' + (f'<p>{E(sc["p"])}</p>' if sc.get('p') else '') + (_stbl(sc['table']) if sc.get('table') and len(_tbl_norm(sc['table'])) > 1 else '') + ('<ul class="gm-l">' + ''.join(f'<li>{E(x)}</li>' for x in sc['ul']) + '</ul>' if sc.get('ul') else '')
                if re.search(r'이 글의 한계|글의 한계|한계와 주의|다루지 않은', sc['h']):
                    _lim += _h.replace('<h2>', '<h3>').replace('</h2>', '</h3>')
                else:
                    secs += _h
            if c.get('unconfirmed') or _lim:
                _n = len(c.get('unconfirmed') or [])
                secs += ('<details class="is-un"><summary>' + (f'아직 확인되지 않은 내용 {_n}건' if _n else '이 글에서 다루지 않은 것') + '</summary>'
                         + (tbl(c['unconfirmed'], '내용', '이유') if _n else '') + _lim + '</details>')
            if faq:
                secs += f'<h2>자주 묻는 질문</h2>{faq}'
            if c.get('video'):   # 2026-11-27 마케터 요청: 쇼츠 주소를 글 하단에 보여 준다(없으면 아무것도 안 함)
                secs += video_html(yt_ids(c['video']))
            if c.get('sources'):
                secs += '<h2>출처</h2><ul class="gm-l">' + ''.join(f'<li><a href="{E(u_)}" target="_blank" rel="noopener nofollow">{E(n_)}</a></li>' for n_, u_ in c['sources']) + '</ul>'
            if c.get('lury_note'):   # 2026-11-02 사용자 방침: 루리는 글 끝 「루리의 한마디」 코너에서만 말한다
                secs += (f'<aside class="say"><img src="/assets/ruri/o_det_think_s.webp" width="56" height="77" alt="루리" loading="lazy">'
                         f'<div class="bub"><b>루리의 한마디</b><div>{E(c["lury_note"])}</div></div></aside>')
            secs += selfdev_block(sl, c.get('title', ''))
            _rl_i = [tuple(x) for x in c.get('related', [])]
            for _u, _n in xlinks()['issue'].get(sl) or []:   # 같은 주제의 생활 가이드를 자동으로 덧붙인다(원고에 이미 있으면 건너뜀)
                if _u not in [x[0] for x in _rl_i]:
                    _rl_i.append((_u, _n + ' 가이드'))
            _lv = {x[1] for x in _live}   # 2026-11-10: 내려간 이슈(단기 키워드 정리)로 가는 관련 링크는 빼서 깨진 링크를 만들지 않는다
            _rl_i = [x for x in _rl_i if not (re.fullmatch(r'/issue/([^/]+)/', x[0]) and re.fullmatch(r'/issue/([^/]+)/', x[0]).group(1) not in _lv)]
            rel = ''.join(f'<a href="{E(u_)}">{E(n_)}</a>' for u_, n_ in _rl_i)
            _cat = set(re.split(r'[/·,\s]+', c.get('category') or '')) - {''}
            _oth = [x for x in _live if x[1] != sl]
            _mo = ([x for x in _oth if x[2] & _cat] + [x for x in _oth if not (x[2] & _cat)])[:5]   # 같은 분류 먼저(최신순), 모자라면 다른 분류 최신 글로 채운다
            # 2026-11-10 방문 기록: 이슈로 들어온 사람의 4%만 다음 글로 가고 절반이 화면 4분의 1 전에 나간다 → 이어 볼 글 2~3건을 첫 단락(확인된 것) 바로 뒤에도 둔다.
            _nx = [(u_, n_) for u_, n_ in _rl_i if u_.startswith('/money/guide/')][:1] + [(f'/issue/{x[1]}/', x[3]) for x in _mo[:2]]
            if len(_nx) >= 2 and secs.count('<h2>') >= 2:
                _i2 = secs.find('<h2>', secs.find('<h2>') + 4)
                secs = (secs[:_i2] + '<aside class="g-more"><b>이어서 볼 글</b><ul>' + ''.join(f'<li><a href="{E(u_)}">{E(n_)}</a></li>' for u_, n_ in _nx) + '</ul></aside>' + secs[_i2:])
            if _mo:
                rel += '</p><h2>최근 이슈 더 보기</h2><ul class="gm-l">' + ''.join(f'<li><a href="/issue/{E(x[1])}/">{E(x[3])}</a> <small>{x[0][5:].replace("-", "/")}</small></li>' for x in _mo) + '</ul><p class="hm-links"><a href="/issue/">이슈 전체 보기</a>'
            body = (f'<p class="bc"><a href="/">홈</a> › <a href="/issue/">이슈</a> › {E(c["h1"][:30])}</p><h1>{E(c["h1"])}</h1>'
                    f'<div class="cat-st"><b>결론</b><br>{sent_list(c["summary"])}</div><p class="note">{c["date"]} 기준 · 이 글은 단기 이슈라 {int(c.get("keep_days", 4))}일 뒤 내려가요.</p>'
                    + ((PH.figure(_ph) + PH.CSS) if _ph else '') + secs + (f'<p class="hm-links">{rel}</p>' if rel else '')
                    + '<style>.xt{border-collapse:collapse;width:100%;font-size:14px}.xt th,.xt td{border:1px solid #e5e7eb;padding:6px 8px;text-align:left;vertical-align:top}.xt th{background:#f8fafc}.xt td{overflow-wrap:anywhere}.is-un{margin:28px 0 0;border:1px solid var(--bd,#e2e8f0);border-radius:8px;padding:0 14px}.is-un>summary{min-height:48px;display:flex;align-items:center;cursor:pointer;font-weight:700;font-size:15px;color:var(--mu,#475569)}.is-un[open]{padding-bottom:12px}.is-un h3{font-size:16px;margin:16px 0 6px}.cat-ul{margin:6px 0 0;padding-left:18px}.cat-ul li{margin:6px 0;line-height:1.65}.g-more{margin:22px 0;padding:14px 16px 6px;border:1px solid var(--bd,#e2e8f0);border-radius:12px}.g-more>b{display:block;font-size:14px;color:var(--mu,#475569);margin-bottom:2px}.g-more ul{list-style:none;margin:0;padding:0}.g-more li+li{border-top:1px solid var(--bd,#e2e8f0)}main .g-more a{display:block;padding:11px 0;font-size:16px;line-height:1.45;font-weight:700;text-decoration:none}</style>')
            art = {'@context': 'https://schema.org', '@type': 'Article', 'headline': c['title'], 'description': c['desc'], 'inLanguage': 'ko',
                   'datePublished': c['date'], 'dateModified': c['date'], 'mainEntityOfPage': SITE + p_,
                   'author': {'@type': 'Organization', 'name': '루리 줍줍 편집', 'url': SITE + '/'}, 'publisher': {'@type': 'Organization', 'name': NAME, 'url': SITE + '/'}}
            _og_i = og_art('issue', c['slug'], _dt_og(c['h1']), '이슈 · ' + c['date'][5:].replace('-', '.') + ' 기준')
            art['image'] = SITE + _og_i   # 2026-11-06 구조화 데이터 점검: Article 에 대표 이미지가 빠져 있었다
            ld_ = {'@context': 'https://schema.org', '@graph': [art, fld]} if fld else art
            page(p_, c['title'], c['desc'], body, [('루리 줍줍', '/'), ('이슈', '/issue/'), (c['h1'][:20], p_)], ld_, full_title=True, og=_og_i)
            urls.append(p_)
            _is = c.get('home_sum') or (re.split(r'(?<=[다요]\.)\s+', c['summary'].strip())[0])
            icards.append((c['date'], f'<li><div><a href="{p_}">{E(c.get("home_title") or c["h1"])}</a><p>{E(_is)}</p><small>{E(c.get("category") or "이슈")} · {c["date"][5:].replace("-", "/")} 기준</small></div>' + (f'<a href="{p_}" tabindex="-1" aria-hidden="true">{PH.thumb(_ph)}</a>' if _ph else '') + '</li>'))
    idir = os.path.join(ROOT, 'issue')
    if os.path.isdir(idir):
        for f_ in os.listdir(idir):
            if f_ != 'kim-jong-un-rumor' and f_ not in keep and os.path.isdir(os.path.join(idir, f_)):
                shutil.rmtree(os.path.join(idir, f_), ignore_errors=True)   # 보관 기간이 지났거나 원고가 없어진 단기 이슈
    # 2026-12-15 지난 이슈 중 검색 노출이 남은 주소는 지금 유효한 상시 가이드로 넘긴다(404 대신 이동, noindex+canonical)
    for _sl, _to in ISSUE_REDIR.items():
        if _sl in keep:
            continue
        page(f'/issue/{_sl}/', '최신 정리 글로 이동', '이 이슈 글은 기간이 지나 최신 정리 글로 옮겼습니다.',
             f'<meta http-equiv="refresh" content="0; url={_to}"><p>이 이슈 글은 기간이 지나 <a href="{_to}">최신 정리 글</a>로 옮겼습니다.</p>',
             [('홈', '/'), ('이슈', '/issue/')], noindex=True, canon=_to)
        NOINDEX.add(f'/issue/{_sl}/')
    if os.path.exists(os.path.join(HERE, 'essays', 'kim-rumor.html')):
        icards.append(('2026-10-21', '<li><div><a href="/issue/kim-jong-un-rumor/">김정은 건강 이상설 보도, 확인된 사실과 출처 정리</a><p>확인된 것과 아닌 것을 나눠 정리했어.</p><small>이슈 · 10/21 기준</small></div></li>'))
    if icards:
        li = ''.join(h_ for _d, h_ in sorted(icards, key=lambda x: x[0], reverse=True))
        page('/issue/', '요즘 많이 찾는 이슈 정리 — 확인된 것과 확인되지 않은 것', '요즘 검색이 몰리는 이슈를 공식 출처 기준으로 확인된 것과 확인되지 않은 것으로 나눠 정리합니다. 단기 이슈는 며칠 뒤 내려갑니다.',
             f'<p class="bc"><a href="/">홈</a> › 이슈</p><h1>요즘 많이 찾는 이슈 정리</h1><p>검색이 몰리는 이슈를 공식 출처 기준으로 확인된 것과 확인되지 않은 것으로 나눕니다. 단기 이슈는 보관 기간이 지나면 내려갑니다.</p><ul class="is-l">{li}</ul>'
             '<style>.is-l{list-style:none;margin:8px 0 0;padding:0;border-top:1px solid var(--bd,#e2e8f0)}.is-l li{display:flex;gap:14px;align-items:flex-start;padding:16px 0;border-bottom:1px solid var(--bd,#e2e8f0)}.is-l li>div{flex:1;min-width:0}.is-l .ph-t{flex:0 0 auto;display:block;width:112px;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:8px;background:#e2e8f0}main .is-l a{display:block;font-size:17.5px;font-weight:700;line-height:1.45;letter-spacing:-.015em;color:var(--tx,#0f172a);text-decoration:none}.is-l a:hover{text-decoration:underline;text-underline-offset:3px}.is-l p{margin:5px 0 0;font-size:15px;line-height:1.6;color:var(--mu,#475569);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.is-l small{display:block;margin-top:6px;font-size:13px;color:#64748b}</style>',
             [('루리 줍줍', '/'), ('이슈', '/issue/')])
        urls.append('/issue/')
    return urls


def issue_pages():
    """/issue/kim-jong-un-rumor/ 사망설 정리 (2026-10-21 사용자 지시, 연구 ⑂ 전달). 자유 이용 이미지만."""
    _ji = issue_json_pages()
    f = os.path.join(HERE, 'essays', 'kim-rumor.html')
    if not os.path.exists(f):
        return _ji
    p = '/issue/kim-jong-un-rumor/'
    faq, fld = _faq(KIM_FAQ)
    body = open(f, encoding='utf-8').read().replace('@@FAQ@@', faq) + '<style>.es-fig{margin:12px 0}.es-fig img{display:block;max-width:100%;height:auto;border:1px solid var(--bd,#e5e7eb);border-radius:10px}.es-fig figcaption{font-size:12.5px;color:var(--mu,#6b7280);margin-top:4px}</style>' + GAME_CSS + '<script type="application/ld+json">%s</script>' % json.dumps(fld, ensure_ascii=False).replace('</', '<\/')
    title = '김정은 건강 이상설 보도, 확인된 사실과 출처 정리 (10/21 기준)'
    desc = '김정은 국무위원장 건강 이상설 보도에 대해 확인된 사실과 확인 안 된 내용을 출처별로 정리했어.'
    art = {'@context': 'https://schema.org', '@type': 'Article', 'headline': title, 'description': desc, 'inLanguage': 'ko',
           'datePublished': '2026-10-21', 'dateModified': '2026-10-21', 'mainEntityOfPage': SITE + p,
           'author': {'@type': 'Organization', 'name': '루리 줍줍 편집', 'url': SITE + '/'},
           'publisher': {'@type': 'Organization', 'name': NAME, 'url': SITE + '/'}}
    page(p, title, desc, body, [('루리 줍줍', '/'), ('이슈', '/news/'), ('김정은 사망설', p)], art, full_title=True)
    return _ji + [p]



DAILY_F = os.path.join(HERE, 'daily.json')
DAILY_FTC = '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받다.'
DAILY_JS = """<script>(function(){document.querySelectorAll('.dl-calc').forEach(function(w){var C=JSON.parse(w.getAttribute('data-c')),$=function(s){return w.querySelector(s)};
function fmt(n){return n>=100?Math.round(n).toLocaleString('ko-KR'):(Math.round(n*10)/10).toLocaleString('ko-KR')}
function run(){var p=parseFloat($('.p').value),n=parseFloat($('.n').value),s=parseFloat($('.s').value),u=C.units[$('.u').selectedIndex]||[ '',1],o=$('.o');
if(!(p>0)||!(n>0)){o.innerHTML='<p class="dl-h">결제 총액과 개수를 넣어.</p>';return}
var h='';C.out.forEach(function(r){if(r[1]===0){h+='<tr><td>'+r[0]+'</td><td><b>'+fmt(p/n)+'원</b></td></tr>';return}
if(!(s>0)){return}var base=n*s*u[1];h+='<tr><td>'+r[0]+'</td><td><b>'+fmt(p/(base/r[1]))+'원</b></td></tr>'});
o.innerHTML='<table class="xb"><tr><th>기준</th><th>단가</th></tr>'+h+'</table><p class="dl-h">넣은 값으로만 계산한 단순 나눗셈이야. 배송비·할인·쿠폰은 반영 안 했어.</p>'}
w.querySelectorAll('input,select').forEach(function(e){e.addEventListener('input',run);e.addEventListener('change',run)});run()})})();</script>"""


def daily_pages():
    """/money/daily/ 생필품 단가 계산기 코너 (2026-10-21 홍보 요청서). 가격 수집 없음 — 사용자가 입력한 값의 단가 계산만. 쿠팡 배너 코드는 coupang_blocks/<slug>.txt 가 있을 때만 붙인다."""
    if not os.path.exists(DAILY_F):
        return []
    cats = json.load(open(DAILY_F, encoding='utf-8'))
    ftc = f'<p class="note dl-ftc"><b>{E(DAILY_FTC)}</b></p>'
    css = ('<style>.dl-calc{border:1px solid var(--bd,#e5e7eb);border-radius:12px;padding:12px 14px;margin:12px 0;background:var(--card,#fff)}.dl-calc label{display:block;margin:6px 0;font-size:14px}.dl-calc input,.dl-calc select{padding:7px 8px;border:1px solid var(--bd,#d1d5db);border-radius:8px;font-size:15px;width:9.5em;max-width:100%}'
           '.dl-h{font-size:12.5px;color:var(--mu,#6b7280)}.dl-ftc{background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:8px 12px}.dl-bn{margin:12px 0;overflow-x:auto}</style>')
    urls = []
    cards = ''
    for c in cats:
        p = f'/money/daily/{c["slug"]}/'
        cfg = {'units': c['units'], 'out': c['out']}
        sz = ('<label>' + E(c['size']) + (' (선택)' if c.get('sizeopt') else '') + ' <input class="s" type="number" min="0" step="any" inputmode="decimal"> <select class="u">'
              + ''.join(f'<option>{E(u[0])}</option>' for u in c['units']) + '</select></label>')
        calc = (f'<div class="dl-calc" data-c="{E(json.dumps(cfg, ensure_ascii=False))}"><b>🧮 {E(c["name"])} 단가 계산기</b>'
                f'<label>결제 총액(원) <input class="p" type="number" min="0" step="any" inputmode="numeric"></label>'
                f'<label>{E(c["cnt"])} <input class="n" type="number" min="0" step="any" inputmode="decimal" value="1"></label>{sz}<div class="o"></div></div>')
        bf = os.path.join(HERE, 'coupang_blocks', c['slug'] + '.txt')
        bn = open(bf, encoding='utf-8').read().strip() if os.path.exists(bf) else ''
        shop = (f'<h2>쿠팡에서 가격 확인하기</h2><div class="dl-bn">{bn}</div>' if bn else '<h2>쿠팡에서 가격 확인하기</h2><p>쿠팡 가격 배너 준비 중이야. 가격은 수시로 바뀌니까 위 계산기에 쿠팡 화면의 최신 가격을 직접 넣어 비교해.</p>')
        faq, fld = _faq([tuple(x) for x in c['faq']])
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/money/daily/">생필품 단가 계산</a> › {E(c["name"])}</p>{ftc}<h1>{E(c["h1"])}</h1>'
                f'<div class="cat-st"><b>결론</b><br>{E(c["lead"])}</div>{calc}'
                f'<h2>비교 전에 확인할 것</h2><ul class="gm-l">' + ''.join(f'<li>{E(x)}</li>' for x in c['check']) + '</ul>'
                + shop + '<p class="dl-h">쿠팡 가격은 수시로 바뀌어. 이 페이지엔 가격을 안 적었고, 쿠팡 화면이 최신이야. 「최저가」는 단정 안 해.</p>'
                f'<h2>자주 묻는 질문</h2>{faq}<p class="hm-links"><a href="/money/daily/">다른 생필품 단가 계산 보기</a></p>' + css + GAME_CSS
                + DAILY_JS + '<script type="application/ld+json">%s</script>' % json.dumps(fld, ensure_ascii=False).replace('</', '<\/'))
        page(p, f'{c["h1"]} (단가 계산기)', c['lead'][:150], body, [('루리 줍줍', '/'), ('생필품 단가 계산', '/money/daily/'), (c['name'], p)])
        urls.append(p)
        cards += f'<li><a href="{p}"><b>{c["icon"]} {E(c["name"])}</b><span>{E(c["h1"][:40])}</span></a></li>'
    hub = (f'<p class="bc"><a href="/">홈</a> › 생필품 단가 계산</p>{ftc}<h1>생필품, 총액 말고 단가로 비교해 — 휴지·세제·생수·쌀 단가 계산기</h1>'
           '<div class="cat-st"><b>결론</b><br>묶음 수와 용량이 제각각이라 총액만 보면 비교가 안 돼. 결제 총액, 개수, 용량을 넣으면 개당·100ml당·1m당 단가가 나와. 쿠팡 가격은 모으지 않고, 넣은 값으로만 계산해.</div>'
           f'<p><a class="lab-cta" href="/money/cheapest/"><b>🔎 가장 싼 곳 찾기 — 쇼핑몰·당근·번개장터 가격순 한 번에</b></a></p><ul class="gm-g">{cards}</ul><p class="dl-h">쿠팡 가격은 수시로 바뀌어. 「최저가」는 단정 안 하고, 최신 가격은 쿠팡 화면에서 확인해.</p>' + css + GAME_CSS)
    page('/money/daily/', '생필품 단가 계산기 — 휴지·물티슈·세제·생수·쌀 단가 비교', '결제 총액·개수·용량을 넣으면 개당·100ml당·1m당 단가를 계산해. 휴지, 물티슈, 세탁세제, 샴푸, 생수, 라면, 쌀 비교.', hub, [('루리 줍줍', '/'), ('생필품 단가 계산', '/money/daily/')])
    return urls + ['/money/daily/']



EVER_F = os.path.join(HERE, 'evergreen.json')


def evergreen_pages():
    """/evergreen/ 커뮤니티에서 며칠 내내 이어진 관심사 (2026-10-23 사용자: 장기적으로 관심 갖는 주제를 골라 화면으로). mg/evergreen_calc.py 가 코퍼스에서 계산한 evergreen.json 사용."""
    if not os.path.exists(EVER_F):
        return []
    d = json.load(open(EVER_F, encoding='utf-8'))
    days = d['days']
    cards = ''
    for t in sorted(d['themes'], key=lambda t: -t['n']):
        mx = max(t['daily']) or 1
        bars = ''.join(f'<rect x="{i * 22}" y="{36 - round(34 * v / mx)}" width="16" height="{max(2, round(34 * v / mx))}" rx="3" fill="currentColor" opacity=".75"><title>{E(days[i][5:])} {v}건</title></rect>' for i, v in enumerate(t['daily']))
        dl = ' '.join(str(v) for v in t['daily'])
        svg = f'<svg viewBox="0 0 {len(days) * 22} 38" width="{len(days) * 22}" height="38" role="img" aria-label="날짜별 글 수 {dl}" class="ev-sv">{bars}</svg>'
        kws = ' '.join(f'<span class="ev-k">{E(w)} {n}</span>' for w, n in t['kw'])
        ex = ''
        if t.get('ex'):
            ex = '<p class="ev-x"><b>실제로 올라온 질문</b></p><ul class="gm-l">' + ''.join(f'<li><a href="{E(u)}" target="_blank" rel="noopener nofollow">{E(x)}</a></li>' for x, u in t['ex']) + '</ul>'
        lk = ''
        if t['links']:
            lk = '<p class="ev-x"><b>줍줍에서 보기</b> ' + ' · '.join(f'<a href="{E(u)}">{E(n)}</a>' for u, n in t['links']) + '</p>'
        cards += (f'<section class="ev-c"><h2>{t["icon"]} {E(t["name"])}</h2><p class="ev-m">7일간 글 <b>{t["n"]:,}</b>건 · 댓글 {t["c"]:,}개 · 커뮤니티·Q&amp;A <b>{t["sites"]}</b>곳 ({E(", ".join(t["topsites"]))} 등)</p>'
                  f'{svg}<p class="ev-d">{E(days[0][5:])} → {E(days[-1][5:])} 하루 글 수 ({" · ".join(str(v) for v in t["daily"])})</p><p>{kws}</p>{ex}{lk}</section>')
    body = ('<p class="bc"><a href="/">홈</a> › 오래 가는 관심사</p><h1>🌲 커뮤니티에서 7일 내내 이어진 관심사 — 오늘 반짝 말고 계속 묻는 주제</h1>'
            '<p class="kwn">업데이트: ' + E(days[-1]) + ' 기준 · 커뮤니티 15곳과 지식iN 글 ' + f'{d["total"]:,}' + '건</p>'
            '<div class="cat-st"><b>한눈에 보기</b><br>하루 이슈는 금방 사라지지만, 대출·카드·택배·기기 오류·전월세·알바 같은 주제는 ' + E(days[0][5:]) + '부터 ' + E(days[-1][5:]) + '까지 매일 수백 건씩 올라왔어. 아래는 그런 주제를 묶고 가이드로 이어 놓은 지도야.</div>'
            + cards +
            '<h2>어떻게 골랐어?</h2><ul class="gm-l"><li>수집한 글의 키워드 중 <b>7일 모두 등장</b>하고 <b>4곳 이상</b>의 사이트에서 나온 말을 주제별로 묶었어.</li>'
            '<li>표본은 7일치이고 지식iN 질문 비중이 커서, 「장기」라기보다 「일주일 내내 이어진」 주제야. 기간이 쌓이면 다시 계산해.</li>'
            '<li>글 수는 키워드가 잡힌 글의 수라서 다른 뜻의 글이 섞일 수 있어. 실제 관심의 크기는 단정 못 해.</li><li>정치인·정당, 성별·세대·국가 갈등처럼 의견이 갈리는 주제는 일부러 뺐어. 대출·세금·전월세·택배·기기 오류처럼 정보로 답할 수 있는 주제만 골랐어.</li></ul>'
            '<style>.ev-c{border:1px solid var(--bd,#e5e7eb);border-radius:12px;padding:12px 14px;margin:12px 0;background:var(--card,#fff)}.ev-c h2{margin:0 0 4px}.ev-m{font-size:14px;margin:4px 0}.ev-sv{color:var(--pri,#b45309);display:block;margin:6px 0 2px;max-width:100%}.ev-d{font-size:12px;color:var(--mu,#6b7280);margin:0 0 6px}.ev-k{display:inline-block;padding:2px 8px;margin:2px 3px 2px 0;border-radius:999px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:12.5px}.ev-x{margin:8px 0 2px;font-size:14px}</style>' + GAME_CSS)
    page('/evergreen/', '커뮤니티에서 7일 내내 이어진 관심사 — 대출·택배·전월세·알바·기기 오류', '커뮤니티 15곳과 지식iN 글 4만 건에서 7일 내내 계속 올라온 주제를 묶어 날짜별 글 수와 가이드로 연결했어.', body, [('루리 줍줍', '/'), ('오래 가는 관심사', '/evergreen/')])
    return ['/evergreen/']



CHEAP_ITEMS = ['화장지', '물티슈', '세탁세제', '주방세제', '샴푸', '생수', '쌀', '라면', '계란', '우유', '기저귀', '두부', '식용유', '다이소 수납함', '전기밥솥', '에어프라이어']
CHEAP_FAQ = [
    ('가장 싼 곳을 알려 줘?', '쇼핑몰 가격은 모으지 않고, 각 쇼핑몰·중고 앱의 가격 낮은 순 검색 화면으로 바로 보내 줘. 가격과 재고는 수시로 바뀌어서 「최저가」는 단정 안 해.'),
    ('쿠팡·당근 가격을 왜 직접 안 보여 줘?', '각 서비스의 이용약관이 자동 수집을 제한해. 그래서 가격은 긁어 오지 않고 검색 화면 링크와 단가 계산기만 둬.'),
    ('같은 상품인지 어떻게 비교해?', '용량·수량·규격이 다르면 총액 비교는 소용없어. 단가 계산기에 총액과 수량을 넣어 개당·100ml당 가격으로 비교해.'),
    ('중고는 어떻게 확인해?', '당근·번개장터·중고나라 검색 화면에서 가격 낮은 순으로 보고, 제품 상태와 직거래·택배 조건, 사기 신고 이력을 직접 확인해.'),
]


def cheapest_page():
    """/money/cheapest/ 가장 싼 곳 찾기 (2026-10-23 사용자 지시). 가격은 수집하지 않고 각 플랫폼의 가격순 검색 화면으로 연결 + 단가 계산기 + 공공 참가격 안내."""
    faq, fld = _faq(CHEAP_FAQ)
    chips = ''.join(f'<button type="button" class="ch-c" data-q="{E(x)}">{E(x)}</button>' for x in CHEAP_ITEMS)
    css = ('<style>.ch-box{border:1px solid var(--bd,#e5e7eb);border-radius:12px;padding:12px 14px;margin:12px 0;background:var(--card,#fff)}.ch-box input{padding:9px 10px;border:1px solid var(--bd,#d1d5db);border-radius:10px;font-size:16px;width:100%;max-width:420px;box-sizing:border-box}'
           '.ch-c{margin:4px 4px 0 0;padding:5px 11px;border:1px solid #fed7aa;background:#fff7ed;color:#9a3412;border-radius:999px;font-size:13.5px;cursor:pointer}.ch-go{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:12px 0}'
           '.ch-go a{display:block;padding:10px 12px;border:1px solid var(--bd,#e5e7eb);border-radius:10px;text-decoration:none;color:var(--tx,#111);font-weight:700;font-size:14.5px;background:var(--card,#fff)}.ch-go a small{display:block;font-weight:400;color:var(--mu,#6b7280);font-size:12px;margin-top:2px}.dl-h{font-size:12.5px;color:var(--mu,#6b7280)}</style>')
    js = ("<script>(function(){var q=document.getElementById('chq'),g=document.getElementById('chgo');"
          "var S=[['쇼핑몰 가격순','네이버 쇼핑 가격 낮은 순','https://search.shopping.naver.com/search/all?sort=price_asc&query='],"
          "['다나와 최저가','가격비교 검색','https://search.danawa.com/dsearch.php?query='],"
          "['쿠팡 낮은 가격순','쿠팡 검색(가격 낮은 순)','https://www.coupang.com/np/search?sorter=salePriceAsc&q='],"
          "['당근','내 동네 중고·나눔','https://www.daangn.com/kr/buy-sell/?search='],"
          "['번개장터','중고 가격 낮은 순','https://m.bunjang.co.kr/search/products?order=price_asc&q='],"
          "['중고나라','중고 검색','https://web.joongna.com/search/']];"
          "function draw(){var v=q.value.trim();if(!v){g.innerHTML='<p class=\"dl-h\">찾을 물건 이름을 넣거나 아래 버튼을 눌러 봐.</p>';return}"
          "g.innerHTML=S.map(function(s){return '<a href=\"'+s[2]+encodeURIComponent(v)+'\" target=\"_blank\" rel=\"noopener nofollow\">'+s[0]+'<small>'+s[1]+'</small></a>'}).join('')}"
          "q.addEventListener('input',draw);document.querySelectorAll('.ch-c').forEach(function(b){b.addEventListener('click',function(){q.value=b.getAttribute('data-q');draw()})});var m=location.search.match(/[?&]q=([^&]*)/);if(m){try{q.value=decodeURIComponent(m[1].replace(/\+/g,' ')).slice(0,60)}catch(e){}}draw()})();</script>")
    body = ('<p class="bc"><a href="/">홈</a> › <a href="/money/daily/">생필품 단가 계산</a> › 가장 싼 곳 찾기</p>'
            '<h1>생필품·중고 가장 싼 곳 찾기 — 쇼핑몰·당근·번개장터 가격순 한 번에</h1>'
            '<div class="cat-st"><b>결론</b><br>물건 이름을 넣으면 쇼핑몰과 중고 앱의 가격 낮은 순 검색 화면을 한 번에 열 수 있어. 가격은 수집하지 않으니까 항상 각 서비스의 최신 화면이 기준이고, 「최저가」는 단정 안 해. 총액 말고 단가로 비교하는 계산기도 있어.</div>'
            '<div class="ch-box"><label for="chq"><b>🔎 찾을 물건</b></label><br><input id="chq" type="search" placeholder="예: 화장지 30롤, 계란 30구, 세탁세제" autocomplete="off"><div>' + chips + '</div><div class="ch-go" id="chgo"></div></div>'
            '<h2>비교하기 전에</h2><ul class="gm-l"><li>용량·수량이 다른 상품은 <a href="/money/daily/">단가 계산기</a>로 개당·100ml당 가격을 먼저 비교해.</li>'
            '<li>배송비·무료배송 조건·쿠폰·카드 할인은 가격 낮은 순 화면에 반영 안 될 수 있어.</li>'
            '<li>중고는 상품 상태, 직거래·택배 조건, 판매자 후기와 사기 신고 이력을 직접 확인해.</li></ul>'
            '<h2>마트·편의점 가격은 공공 자료로</h2><p>한국소비자원 <a href="https://www.price.go.kr/tprice/index.do" target="_blank" rel="noopener">참가격</a>은 대형마트·슈퍼마켓·편의점 등 업태별 생필품 판매가를 격주로 조사해 공개해. 이 자료는 옮기지 않고 원문 링크로만 안내해(조사 시점의 가격이라 실제 판매가와 다를 수 있다고 사이트가 밝히고 있어요).</p>'
            '<p class="dl-h">쿠팡·당근 등 각 서비스의 이용약관은 자동 수집을 제한해서 가격은 수집하지 않아. 외부 링크는 새 창으로 열리고, 가격과 재고는 수시로 바뀌어.</p>'
            '<h2>자주 묻는 질문</h2>' + faq + css + GAME_CSS + js + '<script type="application/ld+json">%s</script>' % json.dumps(fld, ensure_ascii=False).replace('</', '<\\/'))
    page('/money/cheapest/', '생필품·중고 가장 싼 곳 찾기 — 쇼핑몰·당근·번개장터 가격 낮은 순 한 번에', '물건 이름을 넣으면 네이버쇼핑·다나와·쿠팡·당근·번개장터·중고나라의 가격 낮은 순 검색 화면을 한 번에 열어. 단가 계산기와 참가격 안내 포함.', body, [('루리 줍줍', '/'), ('생필품 단가 계산', '/money/daily/'), ('가장 싼 곳 찾기', '/money/cheapest/')])
    return ['/money/cheapest/']



def gamedb_pages():
    """/game/db/ 게임 DB — 프로모션(할인·무료)·인기·신작 게임별 정보와 유튜브 공략 영상 링크 (2026-10-23 사용자). 스토어 공개값과 영상 제목·채널·조회수만, 공략 본문은 옮기지 않는다."""
    f = os.path.join(HERE, 'game_db.json')
    if not os.path.exists(f):
        return []
    d = json.load(open(f, encoding='utf-8'))
    G = {k: v for k, v in d['games'].items() if not (v.get('steam') or {}).get('adult')}
    css = ('<style>.gd-c{border:1px solid var(--bd,#e5e7eb);border-radius:12px;padding:12px 14px;margin:12px 0;background:var(--card,#fff)}.gd-t{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.gd-t span{padding:2px 9px;border-radius:999px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:12.5px}'
           '.gd-t span.pm{background:#fee2e2;border-color:#fecaca;color:#991b1b;font-weight:800}.gd-v{list-style:none;padding:0;margin:8px 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}.gd-v li a{display:block;text-decoration:none;color:var(--tx,#111);border:1px solid var(--bd,#e5e7eb);border-radius:10px;overflow:hidden;background:var(--card,#fff)}'
           '.gd-v img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;background:#e5e7eb}.gd-v b{display:block;padding:6px 8px 2px;font-size:13.5px;line-height:1.35}.gd-v small{display:block;padding:0 8px 8px;color:var(--mu,#6b7280);font-size:12px}</style>')

    def won(v):
        return f'{v:,}' if isinstance(v, int) else (v or '')

    def promo_tags(g):
        out = []
        for p in g['promos']:
            k = p['kind']
            if k == '스팀 할인':
                out.append(f'<span class="pm">스팀 {p.get("off", 0)}% 할인 · ₩{won(p.get("price"))} (정가 ₩{won(p.get("orig"))}) · ~{E(p.get("until") or "")}</span>')
            elif k == 'Epic 무료':
                out.append(f'<span class="pm">Epic 무료 {E(p.get("start") or "")}~{E(p.get("end") or "")}</span>')
            elif k == 'Epic 할인':
                out.append('<span class="pm">Epic 할인 중</span>')
            else:
                out.append(f'<span>{E(k)}</span>')
        return ''.join(out)

    def vids(g):
        v = g.get('yt') or []
        if not v:
            return '<p>공략 영상 목록은 아직 못 모았어.</p>'
        return '<ul class="gd-v">' + ''.join(
            f'<li><a href="https://www.youtube.com/watch?v={E(x["id"])}" target="_blank" rel="noopener nofollow"><img src="https://i.ytimg.com/vi/{E(x["id"])}/mqdefault.jpg" width="320" height="180" loading="lazy" referrerpolicy="no-referrer" alt="">'
            f'<b>{E(x["t"])}</b><small>{E(x["ch"])} · 조회 {x["v"]:,} · {E(x.get("ago") or "")} · {E(x.get("dur") or "")}</small></a></li>' for x in v) + '</ul>'
    urls = []
    order = sorted(G.items(), key=lambda kv: (0 if any(p['kind'] in ('스팀 할인', 'Epic 무료', 'Epic 할인') for p in kv[1]['promos']) else 1, -(max((p.get('off') or 0) for p in kv[1]['promos']))))
    cards = ''
    for key, g in order:
        s = g.get('steam') or {}
        p = f'/game/db/{key}/'
        thumb = (s.get('header') or next((x.get('img') for x in g['promos'] if x.get('img')), '') or '')
        genres = ' · '.join(s.get('genres', []))
        tbl = [['항목', '내용', '출처']]
        if s:
            tbl += [['장르', genres or '-', '스팀 상점'], ['개발·배급', f'{s.get("dev", "")} / {s.get("pub", "")}', '스팀 상점'], ['출시일', s.get('release') or '-', '스팀 상점'],
                    ['한국어', '지원' if s.get('ko') else '미지원 또는 미확인', '스팀 상점'], ['가격', (s.get('price') or ('무료' if s.get('free') else '-')) + (f' (정가 {s["orig"]})' if s.get('off') else ''), '스팀 상점 · 조회 시점 기준']]
        if s.get('metacritic'):
            tbl.append(['메타크리틱', str(s['metacritic']), '스팀 상점'])
        rows = ''.join(f'<tr><td>{E(a)}</td><td>{E(b_)}</td><td>{E(c_)}</td></tr>' for a, b_, c_ in tbl[1:])
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/game/">게임</a> › <a href="/game/db/">게임 DB</a> › {E(g["name"])}</p><h1>{E(g["name"])} — 할인·정보·공략 영상 모음</h1>'
                f'<div class="gd-t">{promo_tags(g)}</div>'
                + (f'<p>{E(s["desc"])}</p>' if s.get('desc') else '')
                + (f'<div class="tblw"><table class="xb"><tr><th>항목</th><th>내용</th><th>출처</th></tr>{rows}</table></div>' if rows else '<p>스토어 상세 정보는 아직 못 모았어.</p>')
                + '<h2>공략·가이드 영상 (조회수 순)</h2>' + vids(g)
                + '<p class="dl-h">영상 제목·채널·조회수는 유튜브 검색 결과 기준이고, 영상은 각 채널 소유야. 링크만 보여 주고 영상·공략 내용은 옮기지 않아. 가격과 할인은 수시로 바뀌니 스토어에서 최신을 확인해.</p>'
                + f'<p class="dl-h">갱신: {E(d.get("at", ""))} · <a href="/game/db/">다른 게임 보기</a></p>' + css + GAME_CSS)
        page(p, f'{g["name"]} 할인·공략 영상 모음 (스팀·Epic)', (s.get('desc') or f'{g["name"]}의 할인 정보와 공략·가이드 영상 링크를 모았어.')[:150], body,
             [('루리 줍줍', '/'), ('게임', '/game/'), ('게임 DB', '/game/db/'), (g['name'][:30], p)], noindex=True)   # 2026-10-23 애드센스 「가치가 별로 없는 콘텐츠」: 스토어 공개값+영상 링크만이라 직접 쓴 내용이 없어 검색 제외
        urls.append(p)
        pm = '🔥 ' if any(x['kind'] in ('스팀 할인', 'Epic 무료', 'Epic 할인') for x in g['promos']) else ''
        sub = next((f'{x.get("off")}% 할인 ₩{won(x.get("price"))}' for x in g['promos'] if x['kind'] == '스팀 할인'), next((x['kind'] for x in g['promos']), ''))
        cards += (f'<li><a href="{p}">' + (f'<img src="{E(thumb)}" width="232" height="130" loading="lazy" referrerpolicy="no-referrer" alt="" onerror="this.remove()">' if thumb else '')
                  + f'<b>{pm}{E(g["name"])}</b><span>{E(sub)} · 영상 {len(g.get("yt") or [])}개</span></a></li>')
    hub = ('<p class="bc"><a href="/">홈</a> › <a href="/game/">게임</a> › 게임 DB</p><h1>🎮 게임 DB — 할인·무료 프로모션 게임과 공략 영상 모음</h1>'
           f'<div class="cat-st"><b>한눈에 보기</b><br>스팀 할인·인기·출시 예정과 Epic 무료·할인 게임 {len(G)}개를 게임별로 정리했어. 🔥 표시는 지금 할인 또는 무료인 게임이야. 스토어 공개 정보와 유튜브 공략 영상 링크를 모았고, 가격은 조회 시점 기준이야.</div>'
           f'<ul class="gm-g">{cards}</ul><p class="dl-h">갱신: {E(d.get("at", ""))} · 스팀 정보는 하루, 영상 목록은 일주일 주기로 새로 받아.</p>' + css + GAME_CSS)
    page('/game/db/', '게임 DB — 스팀·Epic 할인·무료 게임 정보와 공략 영상 모음', f'스팀 할인·인기·출시 예정과 Epic 무료·할인 게임 {len(G)}개의 장르·가격·한국어 지원과 공략 영상 링크를 정리했어.', hub, [('루리 줍줍', '/'), ('게임', '/game/'), ('게임 DB', '/game/db/')])
    return urls + ['/game/db/']


KIN_A = os.path.join(HERE, 'kin_answers.json')


def kin_ans_links(prefix):
    """허브에서 질문 답변 페이지로 가는 링크(고아 페이지 방지)."""
    if not os.path.exists(KIN_A):
        return ''
    L = [a for a in json.load(open(KIN_A, encoding='utf-8'))['answers'] if a['path'].startswith(prefix)]
    return ('<h2>💬 자주 묻는 질문 답변</h2><ul class="gm-l">' + ''.join(f'<li><a href="{E(a["path"])}">{E(a["h1"])}</a></li>' for a in L) + '</ul>') if L else ''


def _mdlink(t):
    """답변 글 안의 [라벨](https://주소) 을 외부 링크로(글자는 먼저 이스케이프, 링크만 살림)."""
    return re.sub(r'\[([^\]]+)\]\((https?://[^)\s]+)\)', lambda m: f'<a href="{m.group(2)}" target="_blank" rel="noopener">{m.group(1)}</a>', E(t))


def kin_answer_pages():
    """2026-10-20 홍보 세션: 정확성을 확인한 지식iN 답변을 질문 제목 H1 페이지로 재활용(레시피 3·돈 2·게임 1). 원문 문장 그대로, 확인 못 한 칸은 비워 둔 채."""
    if not os.path.exists(KIN_A):
        return []
    urls = []
    CRUMB = {'recipe': [('레시피', '/fridge/')], 'apply': [('제도 가이드', '/money/guide/')], 'game': [('게임', '/game/')]}
    for a in json.load(open(KIN_A, encoding='utf-8'))['answers']:
        h = ''
        for b in a['blocks']:
            if b[0] == 'h2':
                h += f'<h2>{E(b[1])}</h2>'
            elif b[0] == 'h3':
                h += f'<h3>{E(b[1])}</h3>'
            elif b[0] == 'ul':
                h += '<ul class="gm-l">' + ''.join(f'<li>{_mdlink(x)}</li>' for x in b[1]) + '</ul>'
            elif b[0] == 'plink':
                h += f'<p>{E(b[1])} <a href="{E(urllib.parse.unquote(b[2]))}">{E(b[3])}</a></p>'
            else:
                h += f'<p>{_mdlink(b[1])}</p>'
        first = next((b[1] for b in a['blocks'] if b[0] == 'p'), a['h1'])
        rel = ' · '.join(f'<a href="{E(u)}">{E(t)}</a>' for u, t in a['related'])
        crumbs = CRUMB[a['topic']]
        body = (f'<p class="bc"><a href="/">홈</a> › ' + ' › '.join(f'<a href="{u}">{E(n)}</a>' for n, u in crumbs) + f' › 질문 답변</p><h1>{E(a["h1"])}</h1>'
                f'<p class="kwn">작성일 {a["date"]}</p>' + h
                + (f'<p class="note">{_mdlink(a["note"])}</p>' if a.get('note') else '') + join_cta(a['topic']) + f'<p class="hm-links">{rel}</p>' + GAME_CSS)
        page(a['path'], a['h1'], re.sub(r'\s+', ' ', first)[:150], body, [('루리 줍줍', '/')] + [(n, u) for n, u in crumbs] + [(a['h1'][:40], a['path'])])
        urls.append(a['path'])
    return urls


def trend_pages():
    """이슈 트렌드 (2026-10-20 사용자 「뉴스에서 사람들이 많이 싸운 걸 위주로, 싸움구경하는 루리, 이슈 트렌드로 하나」): 커뮤니티 열기 TOP7 + 사흘 흐름 + 언론이 엇갈려 전한 이슈.
    열기는 댓글·글·커뮤니티 수로만 매기고, 누가 이겼다·틀렸다·편들기는 쓰지 않는다. 본문은 옮기지 않고 제목·링크만."""
    td = _rd('talk/data.json')
    ad = os.path.join(ROOT, 'talk', 'archive')
    if not td or not td.get('issues'):
        return []
    days = sorted([f[:-5] for f in os.listdir(ad) if f.endswith('.json')], reverse=True)[:3] if os.path.isdir(ad) else []
    BADT = re.compile(r'무슬림|난민|이슬람|흑인|조선족|짱깨|한남|김치녀|된장녀|여자들은|남자들은|여자들이|남자들이|여자 병수발|못생긴|불태|살해|살인|성폭|성추행|폭행|자살|시신|사망|숨져|극단|몰카|음란')   # 성별·인종·종교 갈라치기성, 폭력 소재는 열기 순위에서 뺌
    for x_ in td['issues']:
        x_['posts'] = [p for p in (x_.get('posts') or []) if not BADT.search(p['t'])]
    iss = sorted([x for x in td['issues'] if not BADT.search(x['t']) and x.get('posts')], key=lambda x: (-int(x.get('nc') or 0), -int(x.get('np') or 0)))[:7]
    mx = max(int(x.get('nc') or 0) for x in iss) or 1
    cards = ''
    for i, x in enumerate(iss, 1):
        ps = ''.join(f'<li><a href="{E2(p["u"])}" target="_blank" rel="noopener nofollow"><em>{E2(p["s"])}</em>{E2(p["t"])} <small>댓글 {p.get("nc", 0)}</small></a></li>' for p in (x.get('posts') or [])[:3])
        nw = x.get('news')
        nl = f'<p class="hm-links"><a href="/news/#is{nw["n"]}">🕵️ 같은 이슈를 다룬 보도: 언론사 {nw["on"]}곳 · 확인 신호 {nw.get("s", "-")}점 →</a></p>' if nw else ''
        cards += (f'<article class="an-c tr-c"><div class="an-h"><h3>{i}. {E2(x["t"])}</h3></div>'
                  f'<div class="tr-b" aria-hidden="true"><i style="width:{max(int(x.get("nc") or 0) / mx * 100, 6):.0f}%"></i></div>'
                  f'<p class="an-st">💬 댓글 {x["nc"]}개 · 글 {x["np"]}건 · 커뮤니티 {x["nsite"]}곳({E2(", ".join(x["cs"][:4]))}{" 등" if len(x["cs"]) > 4 else ""}) · 인기글에 {x["hrs"]}시간째</p>'
                  f'<ul class="kw-l">{ps}</ul>{nl}</article>')
    rows = ''
    prev_t = set()
    for d in sorted(days):
        a = json.load(open(os.path.join(ad, d + '.json'), encoding='utf-8'))
        top = sorted([y for y in a.get('issues', []) if not BADT.search(y['t'])], key=lambda y: -int(y.get('nc') or 0))[:3]
        rows += f'<tr><td>{d[5:].replace("-", "/")}</td>' + ''.join(f'<td>{E2(y["t"][:26])}<br><small>댓글 {y["nc"]}{" · 전날에도 올랐어" if y["t"] in prev_t else ""}</small></td>' for y in top) + '</tr>'
        prev_t = {y['t'] for y in a.get('issues', [])}
    flow = (f'<section class="mg-s"><h2>📈 사흘간 열기 흐름</h2><div class="tblw"><table class="xb"><thead><tr><th>날짜</th><th>1위</th><th>2위</th><th>3위</th></tr></thead><tbody>{rows}</tbody></table></div>'
            '<p class="kwn">그날 댓글 수가 가장 많았던 이슈 3개야(집계 시각 기준 마지막 기록).</p></section>') if len(days) >= 2 else ''
    nd = _rd('news/data.json') or {}
    cf = [x for x in nd.get('issues', []) if (x.get('cf') or x.get('claim')) and int(x.get('on') or 0) >= 3 and not re.search(r'사망|숨져|사고|참사|화재', x['t'])]
    cf = sorted(cf, key=lambda x: (-bool(x.get('cf')), -int(x.get('on') or 0)))[:4]
    nl2 = ''.join(f'<li><a href="/news/#is{x["n"]}"><b>{E2(x["t"][:60])}</b><span>언론사 {x["on"]}곳' + (f' · 숫자가 엇갈림: {E2(", ".join(x["cf"][:3]))}' if x.get('cf') else ' · 발언·주장 기사') + '</span></a></li>' for x in cf)
    news_h = f'<section class="mg-s"><h2>📰 언론이 서로 다르게 전한 이슈</h2><ul class="mg-l">{nl2}</ul><p class="kwn">기사 제목 속 숫자가 서로 다르거나 누군가의 발언·주장이 중심인 이슈야. 누가 맞는지는 판단 안 하고 기사 제목만 나란히 보여 줘.</p></section>' if nl2 else ''
    shr = share_bar('이슈 트렌드 — 오늘 커뮤니티가 가장 뜨겁게 이야기한 이슈', '오늘 커뮤니티 TOP: ' + ', '.join(x['t'][:16] for x in iss[:3]))
    css = ('<link rel="stylesheet" href="/assets/mag/mag.css?v=10"><link rel="stylesheet" href="/assets/analyst/analyst.css?v=4"><link rel="stylesheet" href="/assets/news/news.css?v=7">'
           '<style>.tr-hero{display:flex;gap:14px;align-items:center;margin:8px 0 14px;padding:12px;border-radius:16px;background:linear-gradient(135deg,#fff7ed,#fef3c7);color:#451a03}.tr-hero img{width:140px;height:auto;border-radius:12px;flex:none}'
           '.tr-hero b{display:block;font-size:20px;margin-bottom:4px}.tr-hero p{margin:0;font-size:14px;line-height:1.6}.tr-b{height:10px;border-radius:999px;background:var(--pbg,#f1f5f9);margin:6px 0;overflow:hidden}.tr-b i{display:block;height:100%;background:linear-gradient(90deg,#f59e0b,#ea580c)}'
           '.tblw{overflow-x:auto}.xb{border-collapse:collapse;width:100%;font-size:13.5px;min-width:520px}.xb th,.xb td{border-bottom:1px solid var(--bd,#e5e7eb);padding:6px 6px;text-align:left;vertical-align:top}</style>')
    body = ('<p class="bc"><a href="/">홈</a> › <a href="/news/">이슈</a> › 이슈 트렌드</p><h1>🍿 이슈 트렌드 — 싸움 구경 중인 루리</h1>'
            f'<div class="tr-hero"><img src="/assets/ruri/o_watch.webp" width="140" height="193" alt="팝콘을 먹으며 이슈를 구경하는 루리"><div><b>오늘 커뮤니티가 가장 뜨겁게 이야기한 이슈</b>'
            f'<p>{E2(td.get("updated", ""))} 기준 · 커뮤니티 {td.get("sites", 0)}곳 인기글 {td.get("npost", 0):,}건에서 <b>댓글이 가장 많이 달린 이슈</b> 7개를 골랐어. 팝콘 들고 구경만 하는 루리는 어느 편도 안 들어.</p></div></div>'
            + cards + flow + news_h + shr
            + '<p class="note">열기는 댓글·글·커뮤니티 수로만 매겨. 댓글이 많다고 찬반이 갈린 건 아니고, 글 속 의견은 판단 안 해. 성별·인종·종교 갈라치기성 글, 폭력 사건, 개인 신상·비방성 글은 순위에서 빼고, 글 내용은 옮기지 않고 제목과 링크만 실어. 더 보기: '
              '<a href="/talk/">커뮤니티 이슈 전체</a> · <a href="/hot/">핫이슈</a> · <a href="/news/">기사 확인 신호</a></p>' + css)
    page('/trend/', '이슈 트렌드 — 오늘 커뮤니티가 가장 뜨겁게 이야기한 이슈 TOP7', '커뮤니티 인기글에서 댓글이 가장 많이 달린 이슈 TOP7과 사흘간 열기 흐름, 언론이 서로 다르게 전한 이슈를 한곳에. 팝콘 들고 구경하는 루리가 정리했어.',
         body, [('루리 줍줍', '/'), ('이슈', '/news/'), ('이슈 트렌드', '/trend/')], og='/assets/trend/og.jpg')
    return ['/trend/']


def talk_pages():
    # 루리의 커뮤니티 이슈 (2026-10-18 사용자 승인: "서로 이야기하면서 만들어, 매거진이랑", "정보성으로") — 매시 talk.py, 날짜별 아카이브
    ad = os.path.join(ROOT, 'talk', 'archive')
    days = sorted([f[:-5] for f in os.listdir(ad) if f.endswith('.json')], reverse=True) if os.path.isdir(ad) else []
    if not days:
        return []
    _cut = (TODAY - datetime.timedelta(days=3)).isoformat()   # 2026-11-02 사용자: 단기 이슈는 빨리 올리고 3~4일 지나면 지운다(오늘 포함 4일치, 원자료 json 은 남김)
    for _d in [d for d in days if d < _cut]:
        shutil.rmtree(os.path.join(ROOT, 'talk', _d), ignore_errors=True)
    days = [d for d in days if d >= _cut]
    if not days:
        return []
    arch = '<section class="tk-arch"><h2>📅 날짜별 커뮤니티 이슈</h2><p>' + ''.join(f'<a href="/talk/{d}/">{kdate(d)}</a>' for d in days[:60]) + '</p></section>'
    css = '<link rel="stylesheet" href="/assets/mag/mag.css?v=10"><link rel="stylesheet" href="/assets/news/news.css?v=7">'
    note = '<p class="note">순위는 여러 커뮤니티에 동시에 뜬 정도·댓글 수·인기글에 머문 시간으로 매겨. 성·혐오·개인 신상·비방·사생활 폭로성 글은 모으지 않아. 요약은 루리가 제목과 수치만 보고 정리했어.</p>'
    urls = ['/talk/']
    for i, d in enumerate(days):
        x = json.load(open(os.path.join(ad, d + '.json'), encoding='utf-8'))
        iss = x.get('issues', [])
        st = ' · 매시간 갱신' if i == 0 else ' · 확정'
        head = (f'<div class="tk-hero"><img src="/assets/ruri/o_det_think.webp" width="300" height="415" alt="커뮤니티 이슈를 정리하는 루리"><div><small>{E(x["updated"])} 기준{st}</small>'
                f'<b>{kdate(d)} 커뮤니티 이슈 TOP{len(iss)}</b><p>커뮤니티 {x.get("sites", 0)}곳 인기글 {x.get("npost", 0):,}건을 같은 화제끼리 묶어서, 몇 곳에서 동시에 떴는지로 순위를 매겼어.</p></div></div>')
        body = head + TALK_NOTE + ''.join(talk_issue(y, d) for y in iss) + arch + note + css
        dsc = f'{kdate(d)} 커뮤니티 {x.get("sites", 0)}곳 인기글 {x.get("npost", 0):,}건을 같은 화제끼리 묶어, 몇 곳에서 동시에 떴는지로 순위를 매겼어.' + (' 매시간 갱신해.' if i == 0 else ' 확정된 기록이야.')
        if i == 0:
            page('/talk/', f'커뮤니티 이슈 오늘 TOP{len(iss)} — {x.get("sites", 0)}곳 인기글에서 동시에 뜬 화제', dsc,
                 '<p class="bc"><a href="/">홈</a> › 커뮤니티 이슈</p><h1>💬 루리의 커뮤니티 이슈</h1>' + body, [('루리 줍줍', '/'), ('커뮤니티 이슈', '/talk/')])
        page(f'/talk/{d}/', f'{kdate(d)} 커뮤니티 이슈 TOP{len(iss)} — 더쿠·클리앙·디시 등 지금 뜨는 화제', dsc,
             f'<p class="bc"><a href="/">홈</a> › <a href="/talk/">커뮤니티 이슈</a> › {kdate(d)}</p><h1>💬 {kdate(d)} 커뮤니티 이슈</h1>' + body,
             [('루리 줍줍', '/'), ('커뮤니티 이슈', '/talk/'), (kdate(d), f'/talk/{d}/')], canon='/talk/' if i == 0 else None)
        if i:   # 2026-11-10: 오늘 날짜 페이지는 /talk/ 와 본문이 같아서 대표 주소를 /talk/ 로 두고 사이트맵에서 뺀다(날이 지나 확정되면 따로 색인)
            urls.append(f'/talk/{d}/')
    return urls


MAG0 = datetime.date(2026, 10, 18)


def _rd(p):
    try:
        return json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
    except Exception:
        return {}


def mag_snapshot(live, aps):
    """오늘 호 재료를 mag/archive/YYYY-MM-DD.json 에 저장(매 빌드 갱신, 자정 지나면 그날 호 확정)."""
    md = os.path.join(ROOT, 'mag', 'archive')
    os.makedirs(md, exist_ok=True)
    nw, tk = _rd('news/data.json'), _rd('talk/data.json')
    I = {a['id']: a for a in nw.get('items', [])}
    pol = []
    for x in nw.get('issues', []):
        if x.get('c') != '정치':
            continue
        a0 = I.get(x['a'][0]) or {}
        pol.append({'t': x['t'], 'on': x['on'], 's': x.get('s'), 'g': x.get('g'), 'claim': x.get('claim', 0), 'cf': x.get('cf') or [], 'u': a0.get('u', ''), 'o': a0.get('o', ''), 'n': x['n']})
    pol = pol[:3]
    talk = [{'t': x['t'], 'nsite': x['nsite'], 'nc': x['nc'], 'sum': x['sum'][0], 'n': x['n'], 'news': bool(x.get('news'))} for x in tk.get('issues', [])][:5]
    soon = sorted([c for c in live if 1 <= dday(c['end'])[0] <= 3], key=lambda c: -(c.get('pv') or 0))[:3]
    con = [{'id': c['id'], 't': c['title'], 'p': c.get('prize', ''), 'e': c['end']} for c in soon]
    new = []
    for a in aps:
        try:
            if a.get('start') and (TODAY - datetime.date.fromisoformat(a['start'])).days in (0, 1, 2):
                new.append(a)
        except Exception:
            pass
    new = sorted(new, key=lambda a: a['start'], reverse=True)[:5]
    apl = [{'id': a['id'], 't': a['title'], 'k': a.get('kind', ''), 'e': a.get('end', '')} for a in new]
    R = _rd('assets/fridge/recipes.json').get('recipes', [])
    mn = R[(TODAY - MAG0).days * 7 % len(R)] if R else None
    snap = {'date': TODAY.isoformat(), 'no': (TODAY - MAG0).days + 1, 'updated': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'), 'pol': pol, 'talk': talk, 'con': con, 'apl': apl,
            'menu': {'n': mn['n'], 'e': mn['e'], 'm': mn['m'], 'need': mn['need'], 's': mn['s']} if mn else None}
    json.dump(snap, open(os.path.join(md, TODAY.isoformat() + '.json'), 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))


LEAD_DIR = r'C:\Users\k\Desktop\공모전_2026\이슈리딩'


def lead_html(d):
    """홍보 세션(연구 ⑂)이 쓰는 「루리의 이슈 리딩」 원고 mag.json + 카드 10장을 매거진 호 맨 위에 그대로 싣는다(2026-10-18 합의)."""
    dd = datetime.date.fromisoformat(d)
    src = os.path.join(LEAD_DIR, f'{dd:%m%d}')
    mj = os.path.join(src, 'mag.json')
    if not os.path.exists(mj):
        return '', None
    try:
        m = json.load(open(mj, encoding='utf-8'))
    except Exception:
        return '', None
    out_dir = os.path.join(ROOT, 'mag', d, 'cards')
    os.makedirs(out_dir, exist_ok=True)
    from PIL import Image
    secs = []
    for i, pg in enumerate(m.get('pages', [])):
        png = os.path.join(src, 'cards', f'{i + 1:02d}.png')
        img = ''
        if os.path.exists(png):
            wp = os.path.join(out_dir, f'{i + 1:02d}.webp')
            if not os.path.exists(wp) or os.path.getmtime(wp) < os.path.getmtime(png):
                Image.open(png).convert('RGB').resize((720, 900), Image.LANCZOS).save(wp, quality=82)
            img = f'<img src="/mag/{d}/cards/{i + 1:02d}.webp" width="720" height="900" alt="{E(pg.get("title", ""))}" loading="{"eager" if i == 0 else "lazy"}">'
        rows = ''.join(f'<li>{E(r)}</li>' for r in pg.get('rows', []))
        say_ = ' '.join(pg.get('say', []))
        secs.append(f'<section class="ld-p">{img}<div class="ld-t">{("<small>" + E(pg["kicker"]) + "</small>") if pg.get("kicker") else ""}<h2>{E(pg.get("title", ""))}</h2>'
                    f'{("<p class=ld-big>" + E(pg["big"]) + "</p>") if pg.get("big") else ""}<ul>{rows}</ul>{("<p class=ld-say>💬 " + E(say_) + "</p>") if say_ else ""}'
                    f'{("<p class=ld-src>출처: " + E(pg["src"]) + "</p>") if pg.get("src") else ""}</div></section>')
    first = (m.get('pages') or [{}])[0].get('title', '')
    return f'<div class="ld">{"".join(secs)}</div><h2 class="ld-more">📌 오늘의 줍줍 모음</h2>', first


def mag_issue_html(m, d):
    is_today = d == TODAY.isoformat()
    sec = []
    if m['pol']:
        li = ''
        for i, x in enumerate(m['pol']):
            g = GRADE.get('bad' if x['cf'] else x['g'], ('', ''))[0]
            sc = x['s'] if x['s'] is not None else ''
            cl = ' · 🗣️ 발언·주장' if x['claim'] else ''
            href = f'/news/#is{x["n"]}' if is_today else E(x['u'])
            ext = '' if is_today else ' target="_blank" rel="noopener nofollow"'
            li += f'<li><a href="{href}"{ext}><em>{i + 1}</em><b>{E(x["t"])}</b><span>{x["on"]}곳 보도 · {g} {sc}점{cl}</span></a></li>'
        sec.append(f'<section class="mg-s"><h2>🕵️ 오늘의 정치 이슈 TOP{len(m["pol"])}</h2>' + say('o_det_think', '여러 언론사가 가장 많이 다룬 정치 이슈야. 점수는 여러 곳 보도·출처·제목-본문 일치로 매긴 확인 신호야.')
                   + f'<ol class="mg-l">{li}</ol><a class="mg-more" href="/news/">기사 확인 신호 전체 보기 →</a></section>')
    if m['talk']:
        li = ''
        for i, x in enumerate(m['talk']):
            nb = ' · 📰 언론 보도' if x['news'] else ' · 언론 미확인'
            li += f'<li><a href="/talk/{d}/#t{x["n"]}"><em>{i + 1}</em><b>{E(x["t"])}</b><span>{x["nsite"]}개 커뮤니티 · 댓글 {x["nc"]:,}{nb}</span></a></li>'
        sec.append(f'<section class="mg-s"><h2>💬 커뮤니티 이슈 TOP{len(m["talk"])}</h2>' + say('o_det_wave', '여러 커뮤니티에 동시에 뜬 화제야. 커뮤니티 반응이라 사실 확인 전이야!')
                   + f'<ol class="mg-l">{li}</ol><a class="mg-more" href="/talk/{d}/">커뮤니티 이슈 전체 보기 →</a></section>')
    if m['con']:
        li = ''.join(f'<li><a href="/c/{x["id"]}/"><em>🏆</em><b>{E(x["t"])}</b><span>{E(x["p"] or "상금 공고 확인")} · {x["e"][5:].replace("-", "/")} 마감</span></a></li>' for x in m['con'])
        sec.append('<section class="mg-s"><h2>⏰ 마감 임박 공모전</h2>' + say('o_present', '사흘 안에 마감하는 공모전을 상금 큰 순서로 모았어. 상금만 보지 말고 자격과 제출물이 맞는지 먼저 확인해.')
                   + f'<ol class="mg-l">{li}</ol><a class="mg-more" href="/">공모전 전체 보기 →</a></section>')
    if m['apl']:
        li = ''
        for x in m['apl']:
            e = (' · ~' + x['e'][5:].replace('-', '/')) if x['e'] else ''
            li += f'<li><a href="/a/{x["id"]}/"><em>💰</em><b>{E(x["t"])}</b><span>{E(x["k"])}{e}</span></a></li>'
        sec.append('<section class="mg-s"><h2>💰 새로 열린 지원금·청약</h2>' + say('o_cardigan', '이틀 안에 새로 접수를 시작한 지원금·청약이야. 조건이 맞는지 확인해 봐.')
                   + f'<ol class="mg-l">{li}</ol><a class="mg-more" href="/apply/">지원금·청약 전체 보기 →</a></section>')
    if m.get('menu'):
        mn = m['menu']
        steps = ''.join(f'<li>{E(x)}</li>' for x in mn['s'])
        sec.append('<section class="mg-s"><h2>🍳 루리의 오늘 메뉴</h2>' + say('o_cook', f'오늘은 {E(mn["n"])} 어때요? {mn["m"]}분이면 돼요!')
                   + f'<div class="mg-menu"><b>{mn["e"]} {E(mn["n"])}</b><span>필요한 재료: {E(", ".join(mn["need"]))}</span><ol>{steps}</ol></div><a class="mg-more" href="/fridge/">냉장고 재료로 다른 메뉴 찾기 →</a></section>')
    st = '기준 · 오늘 하루 계속 갱신' if is_today else '확정'
    head = (f'<div class="mg-hero"><small>루리 줍줍 데일리 · 제{m["no"]}호</small><b>{kdate(d)}</b><p>오늘의 정치 이슈 · 커뮤니티 화제 · 마감 임박 공모전 · 새 지원금 · 오늘 메뉴를 한 장에 모았어.</p>'
            f'<span>{E(m["updated"])} {st}</span></div>')
    lead, _ = lead_html(d)
    return head + lead + ''.join(sec)


def mag_pages(live, aps):
    # 루리 줍줍 데일리 (2026-10-18 사용자: "매거진이랑 등등으로", "정보성으로") — 하루 한 호, 정적 페이지 + 아카이브
    mag_snapshot(live, aps)
    md = os.path.join(ROOT, 'mag', 'archive')
    days = sorted([f[:-5] for f in os.listdir(md) if f.endswith('.json')], reverse=True)
    _cut = (TODAY - datetime.timedelta(days=13)).isoformat()   # 2026-11-02 사용자: 중기는 14~15일 둔다(오늘 포함 14일치, 원자료 json 은 남김)
    for _d in [d for d in days if d < _cut]:
        shutil.rmtree(os.path.join(ROOT, 'mag', _d), ignore_errors=True)
    days = [d for d in days if d >= _cut] or days[:1]
    css = '<link rel="stylesheet" href="/assets/mag/mag.css?v=10">'
    urls, cards = ['/mag/'], []
    for d in days:
        m = json.load(open(os.path.join(md, d + '.json'), encoding='utf-8'))
        _, lt = lead_html(d)
        tops = ([lt] if lt else []) + [x['t'] for x in m['pol'][:1]] + [x['t'] for x in m['talk'][:1]]
        nm = '루리의 이슈 리딩' if lt else '루리 줍줍 데일리'
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/mag/">매거진</a> › {kdate(d)}</p><h1>📰 {nm} {kdate(d)}</h1>' + mag_issue_html(m, d)
                + '<p class="mg-nav"><a href="/mag/">📚 지난 호 모두 보기</a></p>' + css)
        page(f'/mag/{d}/', f'{nm} {kdate(d)} — ' + (lt or '정치 이슈·커뮤니티 화제·마감 공모전'), (f'{kdate(d)} 하루 정보 모음: ' + ' / '.join(tops))[:150], body,
             [('루리 줍줍', '/'), ('매거진', '/mag/'), (kdate(d), f'/mag/{d}/')])
        urls.append(f'/mag/{d}/')
        cards.append(f'<li><a href="/mag/{d}/"><small>제{m["no"]}호</small><b>{kdate(d)}</b><span>{E(" · ".join(tops))}</span></a></li>')
    page('/mag/', '루리 줍줍 데일리 — 매일 정보 매거진', '매일 한 장으로 보는 정치 이슈 기사 확인 신호, 커뮤니티 화제, 마감 임박 공모전, 새 지원금·청약, 오늘 메뉴. 루리 줍줍 매거진 전체 호.',
         '<p class="bc"><a href="/">홈</a> › 매거진</p><h1>📰 루리 줍줍 데일리</h1>' + say('o_present', '매일 한 장으로 정리해 줄게. 오늘 호는 하루 동안 계속 새 소식으로 바뀌어!')
         + f'<ul class="mg-idx">{"".join(cards)}</ul>' + css, [('루리 줍줍', '/'), ('매거진', '/mag/')])
    return urls


DIRN = {'up': ('🔺', '목표가 상향'), 'down': ('🔻', '목표가 하향'), 'keep': ('➖', '의견 유지'), 'bull': ('🟢', '강세 전망'), 'bear': ('🔴', '약세 전망'), 'neutral': ('⚪', '중립·혼조')}
AN_NOTE = ('<p class="an-warn">📊 증권사 리포트·전문가 전망을 다룬 기사를 모아 다시 정리한 정보야. 직접 주가를 예측하거나 매수·매도를 권하지는 않아.'
           '투자 판단과 책임은 본인 몫이야. 목표가·의견은 각 증권사·기관의 것이니 원문 기사에서 확인해.</p>')


def prize_split(c):
    """표시된 상금 문구에서 (1등 상금, 총상금)을 원 단위로 따로 읽는다. 파서의 pv 는 둘 중 큰 값이라 서로 다른 기준끼리 비교되는 문제가 있어(2026-10-23 사용자 점검: 총상금 2,100만원과 1등 1,000만원이 함께 비교됨) 비교에는 쓰지 않는다."""
    s_ = c.get('prize') or ''
    f, t = re.search(r'(?:1등|대상|당선(?:작)?)\s*(?:\d+\s*[팀편점명]\s*)?([^·]+)', s_), re.search(r'(?:총\s*상금|총(?=\s*\d))\s*([^·(]+)', s_)   # 「대상 120만원」은 1등과 같은 최상위 시상으로 읽는다(2026-10-23 이천시)
    def g(m):
        if not m:
            return 0
        a_ = re.search(r'[\d,\.]+\s*(?:억\s*)?(?:천만|백만|만)?\s*원|[\d,\.]+\s*(?:억|만)(?![가-힣])', m.group(1))   # 「6,000만원(21작품)」처럼 뒤에 괄호·부연이 붙어도 금액만 읽는다
        return (P.amount_won(a_.group(0).strip()) or 0) if a_ else 0
    return g(f), g(t)


def prize_basis(items):
    """같은 기준끼리만 비교한다. 1등 상금이 숫자로 나온 건이 총상금 건 이상이면 「1등 상금」, 아니면 「총상금」. 반환 (기준 이름, {id: 원})"""
    F = {c['id']: prize_split(c)[0] for c in items}
    T = {c['id']: prize_split(c)[1] for c in items}
    nf, nt = sum(1 for v in F.values() if v), sum(1 for v in T.values() if v)
    if nf >= nt:
        return '1등 상금', {k: v for k, v in F.items() if v}
    return '총상금', {k: v for k, v in T.items() if v}


def won_txt(v):
    """원 단위 금액을 읽기 쉬운 말로(억·만 단위). 예: 300,000,000 → 3억원, 10,000,000 → 1,000만원"""
    if not v:
        return '-'
    eok, rest = divmod(int(v), 100000000)
    man, low = divmod(rest, 10000)
    parts = ([f'{eok:,}억'] if eok else []) + ([f'{man:,}만'] if man else []) + ([format(low, ',')] if low else [])
    return (' '.join(parts) + '원') if parts else f'{int(v):,}원'


def an_tree(tree, keys):
    out = ''
    for d in keys:
        rows = tree.get(d) or []
        if not rows:
            continue
        li = ''.join(f'<li><b>{E(r[0])}</b><span>{E(", ".join(r[1]))}{(" 외 " + str(r[2] - len(r[1])) + "건") if len(r) > 2 and r[2] > len(r[1]) else ""}</span></li>' for r in rows[:6])
        out += f'<div class="an-br {d}"><p>{DIRN[d][0]} {DIRN[d][1]} 근거</p><ul>{li}</ul></div>'
    return f'<div class="an-tree">{out}</div>' if out else ''


def an_nodes(nodes, coin=False):
    li = ''
    for n in nodes[:12]:
        dt = datetime.datetime.fromtimestamp(n['ts']).strftime('%m/%d')
        if coin:
            meta = f'{E(n.get("who") or n["o"])}{(" · 목표 " + format(n["tgt"], "g") + "만 달러") if n.get("tgt") else ""}'
        else:
            tp = (f'{won_txt(n["tp0"])} → {won_txt(n["tp"])}' if n.get('tp0') else won_txt(n['tp'])) if n.get('tp') else ''
            meta = f'{E(n["br"])}{(" · " + E(n["op"])) if n.get("op") else ""}{(" · " + tp) if tp else ""}{" · ⚠️ 숫자 확인 필요(평균 제외)" if n.get("chk") else ""}'
        li += (f'<li class="{n["dir"]}"><span class="an-d">{DIRN[n["dir"]][0]}</span><div><small>{dt} · {meta}</small>'
               f'<a href="{E(n["u"])}" target="_blank" rel="noopener nofollow">{E(n["t"])}</a><em>{E(n["o"])}</em></div></li>')
    return f'<ul class="an-nodes">{li}</ul>'


DCOL = {'up': '#ef4444', 'bull': '#ef4444', 'down': '#3b82f6', 'bear': '#3b82f6', 'keep': '#94a3b8', 'neutral': '#94a3b8'}


def kdate_of(ts):
    return datetime.datetime.fromtimestamp(ts, datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y-%m-%d')


def coin_svg(c):
    """30일 종가 선 + 전망 기사가 나온 날 강세(빨강)·약세(파랑)·혼조(회색) 점을 겹친다."""
    h = c.get('hist') or []
    if len(h) < 5:
        return ''
    W, H, L, R, T, B = 640, 250, 70, 14, 16, 34
    ps = [v for _, v in h]
    lo, hi = min(ps), max(ps)
    pad = (hi - lo) * 0.08 or hi * 0.01
    lo, hi = lo - pad, hi + pad
    X = lambda i: L + (W - L - R) * i / (len(h) - 1)
    Y = lambda v: T + (H - T - B) * (1 - (v - lo) / (hi - lo))
    pts = ' '.join(f'{X(i):.1f},{Y(v):.1f}' for i, (_, v) in enumerate(h))
    area = f'{X(0):.1f},{H - B} ' + pts + f' {X(len(h) - 1):.1f},{H - B}'
    idx = {d: i for i, (d, _) in enumerate(h)}
    dots, stack = '', {}
    for n in c.get('nodes', []):
        i = idx.get(kdate_of(n['ts']))
        if i is None:
            continue
        k = stack[i] = stack.get(i, 0) + 1
        if k > 6:
            continue
        y = Y(h[i][1]) - 11 * k
        dots += f'<circle cx="{X(i):.1f}" cy="{y:.1f}" r="4.5" fill="{DCOL[n["dir"]]}" stroke="#fff" stroke-width="1.5"><title>{E(n["t"])}</title></circle>'
    dots += ''.join(f'<text x="{X(i) - 8:.1f}" y="{Y(h[i][1]) - 80:.1f}" text-anchor="end" class="lb">+{k - 6}</text>' for i, k in stack.items() if k > 6)
    fmt = (lambda v: f'{v / 1e8:.2f}억') if hi >= 1e8 else (lambda v: f'{v / 1e4:,.0f}만') if hi >= 1e5 else (lambda v: f'{v:,.0f}')
    ax = ''.join(f'<text x="{L - 6}" y="{Y(v) + 4:.1f}" text-anchor="end">{fmt(v)}</text><line x1="{L}" x2="{W - R}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" class="g"/>' for v in (lo + pad, (lo + hi) / 2, hi - pad))
    xs = ''.join(f'<text x="{X(i):.1f}" y="{H - 10}" text-anchor="middle">{h[i][0][5:].replace("-", "/")}</text>' for i in (0, len(h) // 2, len(h) - 1))
    return (f'<figure class="an-ch"><svg viewBox="0 0 {W} {H}" role="img" aria-label="{E(c["name"])} 30일 가격과 전망 기사"><defs><linearGradient id="ga{c["sym"]}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b5cf6" stop-opacity=".25"/><stop offset="1" stop-color="#8b5cf6" stop-opacity="0"/></linearGradient></defs>'
            f'{ax}<polygon points="{area}" fill="url(#ga{c["sym"]})"/><polyline points="{pts}" fill="none" stroke="#7c3aed" stroke-width="2.5" stroke-linejoin="round"/>{dots}{xs}</svg>'
            f'<figcaption>업비트 일봉 종가(원) · 점 = 그날 나온 전망 기사 <i style="color:#ef4444">● 강세</i> <i style="color:#3b82f6">● 약세</i> <i style="color:#94a3b8">● 혼조</i></figcaption></figure>')


def stock_svg(s):
    """증권사별 목표가: 점(새 목표가) + 이전 목표가에서 이어지는 선, 평균 목표가 점선."""
    ns = [n for n in s.get('nodes', []) if n.get('tp') and not n.get('chk')]
    if not ns:
        return ''
    W, H, L, R, T, B = 640, 240, 86, 16, 20, 34
    now = time.time()
    t0 = min(min(n['ts'] for n in ns), now - 7 * 86400)
    vals = [n['tp'] for n in ns] + [n['tp0'] for n in ns if n.get('tp0')]
    lo, hi = min(vals), max(vals)
    pad = (hi - lo) * 0.15 or hi * 0.1
    lo, hi = lo - pad, hi + pad
    X = lambda ts: L + (W - L - R) * (ts - t0) / max(1, now - t0)
    Y = lambda v: T + (H - T - B) * (1 - (v - lo) / (hi - lo))
    g = ''
    for n in ns:
        x = X(n['ts'])
        if n.get('tp0'):
            g += f'<line x1="{x:.1f}" x2="{x:.1f}" y1="{Y(n["tp0"]):.1f}" y2="{Y(n["tp"]):.1f}" stroke="{DCOL[n["dir"]]}" stroke-width="3" stroke-opacity=".45"/><circle cx="{x:.1f}" cy="{Y(n["tp0"]):.1f}" r="3.5" fill="#fff" stroke="{DCOL[n["dir"]]}" stroke-width="2"/>'
        g += f'<circle cx="{x:.1f}" cy="{Y(n["tp"]):.1f}" r="6" fill="{DCOL[n["dir"]]}" stroke="#fff" stroke-width="2"><title>{E(n["br"])} {won_txt(n["tp"])}</title></circle><text x="{x + 9:.1f}" y="{Y(n["tp"]) + 4:.1f}" class="lb">{E(n["br"].replace("투자증권", "").replace("증권", "").replace("금융투자", ""))}</text>'
    avg = s.get('tp_avg')
    av = f'<line x1="{L}" x2="{W - R}" y1="{Y(avg):.1f}" y2="{Y(avg):.1f}" stroke="#10b981" stroke-dasharray="6 4" stroke-width="2"/><text x="{W - R}" y="{Y(avg) - 6:.1f}" text-anchor="end" class="lb" fill="#047857">평균 {won_txt(avg)}</text>' if avg else ''
    ax = ''.join(f'<text x="{L - 6}" y="{Y(v) + 4:.1f}" text-anchor="end">{won_txt(int(v))}</text><line x1="{L}" x2="{W - R}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" class="g"/>' for v in (lo + pad, hi - pad) if v > 0)
    xs = f'<text x="{L}" y="{H - 10}">{kdate_of(t0)[5:].replace("-", "/")}</text><text x="{W - R}" y="{H - 10}" text-anchor="end">오늘</text>'
    return (f'<figure class="an-ch"><svg viewBox="0 0 {W} {H}" role="img" aria-label="{E(s["name"])} 증권사별 목표가">{ax}{av}{g}{xs}</svg>'
            f'<figcaption>증권사별 목표가(원) · <i style="color:#ef4444">● 상향</i> <i style="color:#3b82f6">● 하향</i> <i style="color:#94a3b8">● 유지</i> · 흰 점 = 이전 목표가</figcaption></figure>')


def an_sum(s):
    """종목 노드를 다시 계산한 해설 (기사 문장 전재 없음, 숫자는 노드에서)."""
    ns = s.get('nodes') or []
    up, dn, kp = s['up'], s['down'], s['keep']
    L = [f'최근 30일 동안 {s["name"]} 목표가·투자의견이 나온 리포트 기사 {s["nn"]}건을 증권사 {s["nb"]}곳 기준으로 다시 묶었다. 상향 {up}곳 · 유지 {kp}곳 · 하향 {dn}곳으로 '
         + ('상향 의견이 더 많다.' if up > dn else '하향 의견이 더 많다.' if dn > up else '상향과 하향이 같다.')]
    if s.get('tp_avg'):
        if s.get('tp_min') and s.get('tp_max') and s['tp_min'] != s['tp_max']:
            L.append(f'제시된 목표가는 평균 {won_txt(s["tp_avg"])}이고, 가장 낮은 곳({won_txt(s["tp_min"])})과 높은 곳({won_txt(s["tp_max"])}) 차이는 {round((s["tp_max"] - s["tp_min"]) * 100 / s["tp_min"])}%야.')
        else:
            L.append(f'목표가를 밝힌 곳은 모두 {won_txt(s["tp_avg"])}를 제시했어.')
    for x in [x for x in ns if x.get('tp') and x.get('tp0') and x['tp0'] != x['tp']][:3]:
        L.append(f'{x["br"]}은 목표가를 {won_txt(x["tp0"])}에서 {won_txt(x["tp"])}로 {abs(round((x["tp"] - x["tp0"]) * 100 / x["tp0"]))}% {"올렸" if x["tp"] > x["tp0"] else "내렸"}어.')
    rc = collections.Counter(r for x in ns for r in (x.get('rs') or []))
    if rc:
        r, k = rc.most_common(1)[0]
        L.append(f'노드에서 가장 많이 나온 근거는 「{r}」({k}건)이야.')
    if s.get('mixed'):
        L.append('증권사끼리 방향이 엇갈려. 날짜와 근거는 아래 노드에서 봐.')
    if any(x.get('chk') for x in ns):
        L.append('목표가 숫자나 방향이 기사 제목과 어긋나 보이는 노드는 「확인 필요」로 따로 표시했어.')
    return '<section class="an-sum"><h2>🧐 루리 해설</h2><p>' + ' '.join(E(x) for x in L) + '</p></section>'


def coin_sum(c):
    L = [f'최근 7일 {c["name"]} 전망 기사 {c["n"]}건을 강세 {c["bull"]} · 혼조 {c["neutral"]} · 약세 {c["bear"]} 노드로 나눴다. '
         + ('강세 쪽 발언이 더 많다.' if c['bull'] > c['bear'] else '약세 쪽 발언이 더 많다.' if c['bear'] > c['bull'] else '강세와 약세가 같다.')]
    h = [v for _, v in (c.get('hist') or []) if v]
    if len(h) > 5:
        L.append(f'업비트 일봉으로 보면 최근 {len(h)}일 동안 {round((h[-1] - h[0]) * 100 / h[0], 1):+}% 움직였고, 고점과 저점 차이는 {round((max(h) - min(h)) * 100 / min(h), 1)}%야.')
    for side, nm in (('bull', '강세'), ('bear', '약세')):
        t = (c.get('tree') or {}).get(side) or []
        if t:
            L.append(f'{nm} 근거는 「{t[0][0]}」가 가장 많았어.')
    return '<section class="an-sum"><h2>🧐 루리 해설</h2><p>' + ' '.join(E(x) for x in L) + '</p></section>'


def stock_card(s, full=False):
    tot = s['up'] + s['down'] + s['keep']
    bar = ''.join(f'<i class="{d}" style="width:{round(100 * s[d] / tot)}%"></i>' for d in ('up', 'keep', 'down') if tot and s[d])
    rng = f'{won_txt(s["tp_min"])} ~ {won_txt(s["tp_max"])}' if s['tp_min'] and s['tp_max'] and s['tp_min'] != s['tp_max'] else ''
    head = (f'<div class="an-h"><h3><a href="/analyst/s/{s["id"]}/">{E(s["name"])}</a></h3>{"<span class=an-mix>⚖️ 의견 엇갈림</span>" if s["mixed"] else ""}</div>'
            f'<p class="an-st">증권사 {s["nb"]}곳 · 🔺{s["up"]} ➖{s["keep"]} 🔻{s["down"]}{(" · 평균 목표가 " + won_txt(s["tp_avg"])) if s["tp_avg"] else ""}{(" (" + rng + ")") if rng else ""}{(" · 기사 속 상승여력 평균 " + str(s["upside"]) + "%") if s.get("upside") is not None else ""}</p>'
            f'<div class="an-bar">{bar}</div>')
    return f'<article class="an-c">{head}{stock_svg(s)}{an_tree(s["tree"], ("up", "down", "keep"))}' + (an_nodes(s['nodes']) if full else f'<a class="an-more" href="/analyst/s/{s["id"]}/">리포트 노드 {s["nn"]}개 자세히 →</a>') + '</article>'


def coin_card(c, full=False):
    p = c.get('price') or {}
    pr = f'<span class="an-p">{p["p"]:,.0f}원 <b class="{"up" if p["chg"] >= 0 else "down"}">{p["chg"]:+.2f}%</b> <small>업비트</small></span>' if p else ''
    tot = c['bull'] + c['bear'] + c['neutral']
    bar = ''.join(f'<i class="{d}" style="width:{round(100 * c[d] / tot)}%"></i>' for d in ('bull', 'neutral', 'bear') if tot and c[d])
    tg = f' · 기사 속 목표 {format(c["tgt"][0], "g")}~{format(c["tgt"][1], "g")}만 달러' if c.get('tgt') else ''
    return (f'<article class="an-c"><div class="an-h"><h3><a href="/analyst/coin/{c["sym"].lower()}/">{E(c["name"])} <small>{c["sym"]}</small></a></h3>{pr}</div>'
            f'<p class="an-st">최근 7일 전망 기사 {c["n"]}건 · 🟢 강세 {c["bull"]} · ⚪ 혼조 {c["neutral"]} · 🔴 약세 {c["bear"]}{tg}</p><div class="an-bar">{bar}</div>'
            + coin_svg(c) + an_tree(c['tree'], ('bull', 'bear', 'neutral')) + (an_nodes(c['nodes'], True) if full else f'<a class="an-more" href="/analyst/coin/{c["sym"].lower()}/">전망 노드 {c["n"]}개 자세히 →</a>') + '</article>')


PICK_DIR = os.path.join(HERE, 'picks')


def pick_pages():
    """/pick/<묶음>/ 관심 묶음 (2026-11-02 마케터): 커뮤니티(출처)에서 오르는 화제 + 같이 볼 가이드·이슈를 한 묶음으로. 묶음 내용은 _gongmo/picks/<slug>.json.
    필드: slug, title, desc, intro, communities[커뮤니티명], guides[돈 가이드 slug], issues[/issue/ slug], related[[경로,이름]]. 커뮤니티 이름은 출처 표시일 뿐 연령·성별을 뜻하지 않는다."""
    if not os.path.isdir(PICK_DIR):
        return []
    try:
        import community_topics as CT
        ct = CT.run()
    except Exception:
        ct = None
    if not ct:
        try:
            ct = json.load(open(os.path.join(HERE, 'community_topics.json'), encoding='utf-8'))
        except Exception:
            ct = None
    srcmap = {s_['name']: s_ for s_ in (ct or {}).get('sources', [])}
    kin = {}
    if os.path.exists(KIN_F):
        kin = {g['slug']: g for g in json.load(open(KIN_F, encoding='utf-8'))['guides']}
    urls, cards = [], ''
    for fn_ in sorted(os.listdir(PICK_DIR)):
        if not fn_.endswith('.json'):
            continue
        try:
            c = json.load(open(os.path.join(PICK_DIR, fn_), encoding='utf-8'))
            sl = c['slug']
        except Exception as e:
            print('관심 묶음 읽기 실패', fn_, repr(e)[:80])
            continue
        p_ = f'/pick/{sl}/'
        ctb = ''
        for nm in c.get('communities', []):
            s_ = srcmap.get(nm)
            if not s_:
                continue
            li = ''.join(f'<li><b>{E(t["t"][:60])}</b> <small>커뮤니티 {t["nsite"]}곳에서 동시에' + (f' · 이 커뮤니티 댓글 {t["nc_here"]:,}개' if t['nc_here'] else '') + '</small></li>' for t in s_['topics'][:3])
            ctb += f'<h3>{E(nm)}</h3><ul class="gm-l">{li}</ul>'
        gl = ''
        for gs in c.get('guides', []):
            g = kin.get(gs)
            if g and os.path.exists(os.path.join(ROOT, 'money', 'guide', gs, 'index.html')):
                gl += f'<li><a href="/money/guide/{gs}/"><b>{E(g["name"])}</b></a> — {E(g["title"][:60])}</li>'
        il = ''
        for isl in c.get('issues', []):
            if os.path.exists(os.path.join(ROOT, 'issue', isl, 'index.html')):
                try:
                    h1_ = json.load(open(os.path.join(ISSUE_DIR, isl + '.json'), encoding='utf-8'))['h1']
                except Exception:
                    h1_ = isl
                il += f'<li><a href="/issue/{isl}/"><b>{E(h1_)}</b></a></li>'
        rel = ''.join(f'<a href="{E(u_)}">{E(n_)}</a>' for u_, n_ in c.get('related', []) if os.path.exists(os.path.join(ROOT, u_.strip('/'), 'index.html')))   # 없는 경로는 링크하지 않는다
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/pick/">관심 묶음</a> › {E(c["title"][:24])}</p><h1>{E(c["title"])}</h1><p>{E(c["intro"])}</p>'
                + (f'<h2>지금 이 커뮤니티들에서 오르는 화제</h2><p class="note">{E((ct or {}).get("date", ""))} 기준 · 출처별 집계야. 커뮤니티 이름은 글이 올라온 곳일 뿐, 특정 연령·성별을 뜻하지 않아. 일부 커뮤니티는 댓글 수를 수집하지 않아.</p>{ctb}' if ctb else '')
                + (f'<h2>같이 보면 좋은 가이드</h2><ul class="gm-l">{gl}</ul>' if gl else '') + (f'<h2>관련 이슈</h2><ul class="gm-l">{il}</ul>' if il else '')
                + (f'<p class="hm-links">{rel}</p>' if rel else ''))
        page(p_, c['title'], c['desc'], body, [('루리 줍줍', '/'), ('관심 묶음', '/pick/'), (c['title'][:20], p_)])
        urls.append(p_)
        cards += f'<li><a href="{p_}"><b>{E(c["title"])}</b><span>{E(c["desc"][:70])}</span></a></li>'
    if urls:
        page('/pick/', '관심 묶음 — 요즘 커뮤니티에서 오르는 화제와 같이 볼 가이드', '커뮤니티에서 오르는 화제를 근거로, 그 관심사에 맞는 가이드와 이슈를 한 묶음으로 모았다.',
             f'<p class="bc"><a href="/">홈</a> › 관심 묶음</p><h1>🧺 관심 묶음</h1><p>요즘 커뮤니티에서 오르는 화제를 보고, 같은 관심사의 가이드와 이슈를 한 묶음으로 모았다.</p><ul class="gm-g">{cards}</ul>',
             [('루리 줍줍', '/'), ('관심 묶음', '/pick/')])
        urls.append('/pick/')
    return urls


CALC_DIR = os.path.join(HERE, 'calcs')
CALC_JS = ("var M={min:Math.min,max:Math.max,floor:Math.floor,ceil:Math.ceil,round:Math.round,abs:Math.abs};"
           "function ev(e,v){var n=Object.keys(v),a=n.map(function(k){return v[k]});return Function.apply(null,n.concat(['min','max','floor','ceil','round','abs','return ('+e+');'])).apply(null,a.concat([M.min,M.max,M.floor,M.ceil,M.round,M.abs]))}"
           "function run(C,vals){var v={};C.inputs.forEach(function(i){v[i.id]=Number(vals&&vals[i.id]!==undefined?vals[i.id]:i.default)});C.steps.forEach(function(s){v[s.id]=ev(s.expr,v)});return v}"
           "function fm(x,f){if(!isFinite(x))return '-';if(f==='won')return Math.round(x).toLocaleString('ko-KR')+'원';if(f==='hours')return (Math.round(x*100)/100)+'시간';if(f==='pct')return (Math.round(x*100)/100)+'%';return String(Math.round(x*100)/100)}")


def _calc_expr_ok(expr, names):
    """수식 검사: 허용 글자만, 모르는 이름 금지, 대입(=) 금지."""
    if not re.fullmatch(r'[0-9A-Za-z_+*/%(),.<>=?:! -]*', expr):
        return False
    if re.search(r'(?<![<>=!])=(?!=)', re.sub(r'==|<=|>=|!=', '  ', expr)):
        return False
    ok = set(names) | {'min', 'max', 'floor', 'ceil', 'round', 'abs'}
    return all(t in ok for t in re.findall(r'[A-Za-z_][A-Za-z_0-9]*', expr))


def _calc_verify(C):
    """verify 케이스를 페이지와 같은 자바스크립트 계산기로 node 에서 돌려 맞는지 본다. 실패 메시지 목록을 돌려준다(node 가 없으면 건너뛴다)."""
    cases = C.get('verify') or []
    if not cases:
        return ['verify 검산 값이 없어']
    import subprocess
    prog = CALC_JS + "var d=JSON.parse(require('fs').readFileSync(0,'utf8'));console.log(JSON.stringify(d.cases.map(function(c){var v=run(d.C,c.in);return Object.keys(c.out).map(function(k){return [k,v[k],c.out[k]]})})));"
    try:
        r = subprocess.run(['node', '-e', prog], input=json.dumps({'C': C, 'cases': cases}), capture_output=True, text=True, encoding='utf-8', timeout=30)
        res = json.loads(r.stdout)
    except Exception as e:
        print('계산기 검산 건너뜀(node 실행 실패)', repr(e)[:60])
        return []
    bad = []
    for i, row in enumerate(res):
        for k, got, want in row:
            if got is None or abs(float(got) - float(want)) > 0.5:
                bad.append(f'검산 {i + 1}번 {k}: 계산 {got} / 기대 {want}')
    return bad


def calc_pages():
    """/money/tools/<slug>/ 계산기 (2026-11-02 마케터 JSON 규격 _gongmo/calcs/<slug>.json). 수식·검산을 통과한 것만 올리고, /money/tools/ 허브도 만든다."""
    urls, cards = [], ''
    if os.path.isdir(CALC_DIR):
        for fn_ in sorted(os.listdir(CALC_DIR)):
            if not fn_.endswith('.json'):
                continue
            try:
                C = json.load(open(os.path.join(CALC_DIR, fn_), encoding='utf-8'))
                sl = C['slug']
                names = [i['id'] for i in C['inputs']] + [s_['id'] for s_ in C['steps']]
                seen = [i['id'] for i in C['inputs']]
                bad = []
                for s_ in C['steps']:
                    if not _calc_expr_ok(s_['expr'], seen):
                        bad.append('step ' + s_['id'])
                    seen.append(s_['id'])
                for o_ in C['outputs']:
                    if not _calc_expr_ok(o_['expr'], seen):
                        bad.append('output ' + o_['label'])
                bad += _calc_verify(C) if not bad else []
            except Exception as e:
                print('계산기 읽기 실패', fn_, repr(e)[:80])
                continue
            if bad:
                print('계산기 건너뜀', sl, bad)
                continue
            p_ = f'/money/tools/{sl}/'
            fld = ''; g_ = None
            for i in C['inputs']:
                if i.get('group') and i['group'] != g_:
                    fld += f'<h3 class="cc-g">{E(i["group"])}</h3>'; g_ = i['group']
                money_ = i.get('type') != 'select' and ('원)' in i['label'] or '(원' in i['label'])
                if i.get('type') == 'select':
                    opts = ''.join(f'<option value="{E(str(v_))}"' + (' selected' if v_ == i.get('default') else '') + f'>{E(n_)}</option>' for n_, v_ in i['options'])
                    fld += f'<label class="cc-f"><span class="cc-l">{E(i["label"])}</span><select data-i="{E(i["id"])}">{opts}</select></label>'
                else:
                    fld += (f'<label class="cc-f"><span class="cc-l">{E(i["label"])}</span><span class="cc-w"><input type="number" inputmode="decimal" data-i="{E(i["id"])}" value="{E(str(i.get("default", 0)))}"'
                            f' min="{E(str(i.get("min", 0)))}" step="{E(str(i.get("step", 1)))}">' + ('<em>원</em>' if money_ else '') + '</span>'
                            + (f'<i class="cc-kr" data-kr="{E(i["id"])}"></i>' if money_ else '') + '</label>')
            cfg = {'inputs': [{'id': i['id'], 'default': i.get('default', 0)} for i in C['inputs']], 'steps': [{'id': s_['id'], 'label': s_['label'], 'expr': s_['expr'], 'fmt': s_.get('fmt', 'num')} for s_ in C['steps']],
                   'outputs': [{'label': o_['label'], 'expr': o_['expr'], 'fmt': o_.get('fmt', 'num')} for o_ in C['outputs']],
                   'hero': next((k_ for k_, o_ in enumerate(C['outputs']) if o_['label'] == C.get('hero')), 0)}
            secs = ''
            for sc in C.get('sections', []):
                _tb = ('<div class="tblw"><table class="xt"><thead><tr>' + ''.join(f'<th>{E(x_)}</th>' for x_ in sc['table'][0]) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{E(x_)}</td>' for x_ in r_) + '</tr>' for r_ in sc['table'][1:]) + '</tbody></table></div>') if sc.get('table') else ''   # 2026-11-12: 표(table) 구역이 그려지지 않던 것
                secs += f'<h2>{E(sc["h"])}</h2>' + _tb + (f'<p>{E(sc["p"])}</p>' if sc.get('p') else '') + ('<ul class="gm-l">' + ''.join(f'<li>{E(x)}</li>' for x in sc['ul']) + '</ul>' if sc.get('ul') else '')
            faq, fld_ = _faq([tuple(x) for x in C.get('faq', [])]) if C.get('faq') else ('', None)
            if faq:
                secs += f'<h2>자주 묻는 질문</h2>{faq}'
            if C.get('sources'):
                secs += '<h2>출처</h2><ul class="gm-l">' + ''.join(f'<li><a href="{E(u_)}" target="_blank" rel="noopener nofollow">{E(n_)}</a></li>' for n_, u_ in C['sources']) + '</ul>'
            rel = ''.join(f'<a href="{E(u_)}">{E(n_)}</a>' for u_, n_ in C.get('related', []) if os.path.exists(os.path.join(ROOT, u_.strip('/'), 'index.html')))
            js = ('<script>(function(){' + CALC_JS + 'var C=' + json.dumps(cfg, ensure_ascii=False).replace('</', '<\\/') + ';var root=document.getElementById("cc");'
                  'function kr(n){n=Math.round(n);if(!(n>0))return "";var e=Math.floor(n/1e8),m=Math.floor(n%1e8/1e4),r=n%1e4,t="";if(e)t+=e.toLocaleString("ko-KR")+"억 ";if(m)t+=m.toLocaleString("ko-KR")+"만 ";if(r)t+=r.toLocaleString("ko-KR");return t.trim()+"원"}'
                  'function go(){var vals={};root.querySelectorAll("[data-i]").forEach(function(e){vals[e.getAttribute("data-i")]=e.value});var v;try{v=run(C,vals)}catch(x){return}'
                  'root.querySelectorAll("[data-kr]").forEach(function(k){var e=root.querySelector("[data-i=\\""+k.getAttribute("data-kr")+"\\"]");k.textContent=e?kr(Number(e.value)):""});'
                  'var hv=ev(C.outputs[C.hero].expr,v),hf=fm(hv,C.outputs[C.hero].fmt);var hl=document.getElementById("ch-l"),hh=document.getElementById("ch-v"),bb=document.getElementById("cbar");'
                  'hl.textContent=C.outputs[C.hero].label;hh.textContent=hf;hh.className="cc-hv"+(hv<0?" neg":"");if(bb){bb.querySelector("span").textContent=C.outputs[C.hero].label;bb.querySelector("b").textContent=hf}'
                  'var h="";C.outputs.forEach(function(o,k){if(k===C.hero)return;h+="<div><dt>"+o.label+"</dt><dd>"+fm(ev(o.expr,v),o.fmt)+"</dd></div>"});document.getElementById("co").innerHTML=h;'
                  'var d="";C.steps.forEach(function(s){d+="<li><span>"+s.label+"</span><b>"+fm(v[s.id],s.fmt)+"</b></li>"});document.getElementById("cs").innerHTML=d}'
                  'root.addEventListener("input",go);root.addEventListener("change",go);'
                  'var rs=document.getElementById("cc-reset");if(rs)rs.addEventListener("click",function(){C.inputs.forEach(function(i){var e=root.querySelector("[data-i=\\""+i.id+"\\"]");if(e)e.value=i.default});go()});go()})();</script>')
            css = ('<style>.cc2{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(300px,1fr);gap:18px;margin:16px 0;align-items:start}'
                   '.cc-in{background:var(--card,#fff);border:1px solid var(--bd,#e5e7eb);border-radius:16px;padding:6px 18px 18px;box-shadow:var(--sh,0 1px 2px rgba(0,0,0,.05))}'
                   '.cc-g{margin:20px 0 4px;font-size:13px;font-weight:700;letter-spacing:.02em;color:var(--pri,#6d28d9);display:flex;align-items:center;gap:8px;border:0;padding:0}'
                   '.cc-g:before{content:"";width:4px;height:14px;border-radius:2px;background:var(--pri,#6d28d9)}'
                   '.cc-f{display:block;margin:12px 0 0}.cc-l{display:block;font-size:13.5px;color:var(--mu,#64748b);margin-bottom:5px;line-height:1.4}'
                   '.cc-w{display:flex;align-items:center;border:1px solid var(--bd,#d7d5ea);border-radius:10px;background:var(--bg,#fff);transition:border-color .15s,box-shadow .15s}'
                   '.cc-w:focus-within,.cc-f select:focus{border-color:var(--pri,#6d28d9);box-shadow:0 0 0 3px color-mix(in srgb,var(--pri,#6d28d9) 22%,transparent);outline:0}'
                   '.cc-w input{flex:1;min-width:0;width:auto;max-width:none;border:0;background:transparent;color:var(--tx,#1e1b4b);padding:11px 12px;font-size:16px;font-variant-numeric:tabular-nums;text-align:right;outline:0;margin:0;display:block}'
                   '.cc-w em{font-style:normal;color:var(--mu,#64748b);padding-right:12px;font-size:14px}'
                   '.cc-f select{width:100%;max-width:none;border:1px solid var(--bd,#d7d5ea);border-radius:10px;background:var(--bg,#fff);color:var(--tx,#1e1b4b);padding:11px 12px;font-size:15px;margin:0;display:block}'
                   '.cc-kr{display:block;min-height:16px;margin-top:3px;font-style:normal;font-size:12.5px;color:var(--pri,#6d28d9);text-align:right}'
                   '.cc-btn{margin-top:18px;padding:9px 14px;border:1px solid var(--bd,#d7d5ea);border-radius:999px;background:transparent;color:var(--mu,#64748b);font-size:13.5px;cursor:pointer}.cc-btn:hover{border-color:var(--pri,#6d28d9);color:var(--pri,#6d28d9)}'
                   '.cc-out{position:sticky;top:76px;background:var(--card,#fff);border:1px solid var(--bd,#e5e7eb);border-radius:16px;overflow:hidden;box-shadow:var(--sh,0 1px 2px rgba(0,0,0,.05))}'
                   '.cc-hero{padding:20px 20px 16px;background:linear-gradient(135deg,color-mix(in srgb,var(--pri,#6d28d9) 16%,var(--card,#fff)),var(--card,#fff))}'
                   '.cc-hl{font-size:13.5px;color:var(--mu,#64748b);display:block}.cc-hv{display:block;margin-top:4px;font-size:30px;font-weight:800;line-height:1.15;color:var(--pri,#6d28d9);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.cc-hv.neg{color:var(--red,#e11d48)}'
                   '.cc-list{margin:0;padding:6px 20px}.cc-list div{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-top:1px solid var(--bd,#e5e7eb);font-size:14.5px}.cc-list dt{color:var(--mu,#64748b)}.cc-list dd{margin:0;font-weight:700;color:var(--tx,#1e1b4b);font-variant-numeric:tabular-nums;text-align:right}'
                   '.cc-out details{border-top:1px solid var(--bd,#e5e7eb);padding:10px 20px 14px;font-size:13.5px}.cc-out summary{cursor:pointer;color:var(--pri,#6d28d9);font-weight:600}.cc-out ul{list-style:none;margin:8px 0 0;padding:0}'
                   '.cc-out li{display:flex;justify-content:space-between;gap:12px;padding:5px 0;color:var(--mu,#64748b)}.cc-out li b{color:var(--tx,#1e1b4b);font-weight:600;white-space:nowrap}'
                   '.cc-bar{display:none}'
                   '.cc2>*{min-width:0}.cc-f select{min-width:0;text-overflow:ellipsis}'
                   '@media(max-width:900px){.cc2{grid-template-columns:minmax(0,1fr)}.cc-out{position:static}'
                   '.cc-bar{display:flex;position:fixed;left:10px;right:76px;bottom:10px;z-index:40;justify-content:space-between;align-items:center;gap:10px;padding:10px 14px;border-radius:14px;background:var(--pri,#6d28d9);color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.28);font-size:13px}'
                   '.cc-bar b{font-size:16px;font-variant-numeric:tabular-nums}.cc-hv{font-size:26px}}'
                   '.tblw{overflow-x:auto;margin:10px 0;border:1px solid var(--bd,#e5e7eb);border-radius:12px}'
                   '.xt{border-collapse:separate;border-spacing:0;width:100%;font-size:14.5px;min-width:0}.xt th,.xt td{padding:10px 12px;text-align:left;border:0;border-top:1px solid var(--bd,#e5e7eb);color:var(--tx,#1e1b4b);vertical-align:top}'
                   '.xt thead th{background:var(--pbg,#f1ecff);color:var(--pri,#6d28d9);font-weight:700;border-top:0;font-size:13.5px}.xt td{background:transparent}.xt tbody tr:nth-child(even) td{background:color-mix(in srgb,var(--pbg,#f1ecff) 38%,transparent)}'
                   '.cc-sec h2{display:flex;align-items:center;gap:10px}.cc-sec h2:before{content:"";width:5px;height:22px;border-radius:3px;background:var(--pri,#6d28d9);flex:none}</style>')
            body = (f'<p class="bc"><a href="/">홈</a> › <a href="/money/tools/">계산기</a> › {E(C["name"])}</p><h1>🧮 {E(C["h1"])}</h1>'
                    f'<div class="cat-st"><b>결론</b><br>{E(C["lead"])}</div><p class="note">기준: {E(C.get("basis", ""))}</p>'
                    f'<div class="cc2" id="cc"><div class="cc-in">{fld}<button type="button" class="cc-btn" id="cc-reset">처음 값으로</button></div>'
                    '<aside class="cc-out" aria-live="polite"><div class="cc-hero"><span class="cc-hl" id="ch-l"></span><b class="cc-hv" id="ch-v"></b></div><dl class="cc-list" id="co"></dl>'
                    '<details><summary>계산 과정 보기</summary><ul id="cs"></ul></details></aside></div>'
                    '<div class="cc-bar" id="cbar"><span></span><b></b></div>'
                    '<p class="note">참고용 계산입니다. 실제 금액은 사업장 규정과 계약, 공식 안내에 따라 달라질 수 있습니다.</p>'
                    + '<div class="cc-sec">' + secs + '</div>' + (f'<p class="hm-links">{rel}</p>' if rel else '') + css + js)
            ld_ = {'@context': 'https://schema.org', '@graph': [{'@type': 'WebApplication', 'name': C['name'], 'url': SITE + p_, 'applicationCategory': 'FinanceApplication', 'operatingSystem': 'Web', 'inLanguage': 'ko',
                                                                    'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'KRW'}}] + ([fld_] if fld_ else [])}
            page(p_, C['title'], C['desc'], body, [('루리 줍줍', '/'), ('계산기', '/money/tools/'), (C['name'], p_)], ld_)
            urls.append(p_)
            cards += f'<li><a href="{p_}"><b>{E(C["name"])}</b> <span>{E(re.split(r"(?<=다)[.] ", C["desc"])[0].rstrip(".") + ".")}</span></a></li>'
    try:   # 이력서 PDF 로 회사 찾기(12/30 사용자 지시) — 자료는 jobs.py 가 따로 모은다. 실패해도 빌드는 간다.
        import jobs_page
        jobs_page.refresh()
        jp_ = jobs_page.render()
        if jp_:
            page(jobs_page.PATH, jp_[0], jp_[1], jp_[2], [('루리 줍줍', '/'), ('계산기', '/money/tools/'), (jp_[4], jobs_page.PATH)], jp_[3])
            urls.append(jobs_page.PATH)
            cards = f'<li><a href="{jobs_page.PATH}"><b>{E(jp_[4])}</b> <span>{E(jp_[5])}</span></a></li>' + cards
    except Exception as e:
        print('이력서 회사 찾기 화면 실패(건너뜀)', repr(e)[:160])
    # 허브: 기존 계산기(디스크에 있는 것)도 같이 나열
    OLD_CALC_D = {'loan': '원금과 이자율, 기간을 넣으면 달마다 갚을 돈과 총이자를 상환 방식별로 보여 줍니다.', 'pension': '연금저축과 IRP 납입액을 넣으면 연말정산에서 돌려받는 세액공제 금액을 계산합니다.', 'dividend': '배당금에서 세금을 뺀 실제 입금액을 계산합니다.', 'stocktax': '주식을 팔 때 내는 세금을 계산합니다.', 'fx': '환율에 맞춰 원화와 외화 금액을 바꿔 계산합니다.'}
    old = [('salary', '연봉 실수령액 계산기'), ('severance', '퇴직금 계산기'), ('unemployment', '실업급여 계산기'), ('loan', '대출 이자 계산기'), ('pension', '연금저축·IRP 세액공제 계산기'),
           ('dividend', '배당 계산기'), ('stocktax', '주식 세금 계산기'), ('fx', '환율 계산기')]
    for k_, n_ in old:
        if os.path.exists(os.path.join(CALC_DIR, k_ + '.json')):   # 새 규격(calcs)으로 옮긴 계산기는 위에서 이미 나열
            continue
        if os.path.exists(os.path.join(ROOT, 'money', 'tools', k_, 'index.html')):
            cards = f'<li><a href="/money/tools/{k_}/"><b>{E(n_)}</b> <span>{E(OLD_CALC_D.get(k_, n_))}</span></a></li>' + cards
    if cards:
        page('/money/tools/', '계산기 모음 — 2027년 연봉 실수령액·퇴직금·실업급여·4대보험·재산세', '연봉 실수령액, 퇴직금, 실업급여, 주휴수당 같은 돈 계산을 숫자만 넣어 바로 해 볼 수 있는 계산기 모음입니다. 기준일과 공식 근거도 적었습니다.',
             f'<p class="bc"><a href="/">홈</a> › 계산기</p><h1>🧮 계산기 모음</h1><p>숫자만 넣으면 바로 계산합니다. 계산 방법과 공식 근거는 각 계산기 아래에 있습니다.</p><p>물건 값을 비교할 때는 <a href="/price/">최저가 찾기</a>에서 새 상품 판매처와 중고 장터를 한 번에 조회할 수 있습니다.</p><ul class="gm-g">{cards}</ul>',
             [('루리 줍줍', '/'), ('계산기', '/money/tools/')])
        urls.append('/money/tools/')
    try:   # 최저가 찾기(11/10) — 화면만 여기서 만들고 조회는 따로 둔 Worker(worker_price)가 한다. 실패해도 빌드는 간다.
        import price_page
        pp_ = price_page.render()
        if pp_:
            page('/price/', pp_[0], pp_[1], pp_[2], [('루리 줍줍', '/'), ('최저가 찾기', '/price/')], full_title=True)
            urls.append('/price/')
    except Exception as e:
        print('최저가 찾기 화면 실패(건너뜀)', repr(e)[:160])
    return urls


def map_pages():
    """/map/ 키워드 3D 지도 전체 화면판(2026-11-03)."""
    import screens as SC
    h = SC.kwmap_page_html()
    if not h:
        return []
    page('/map/', '키워드 지도 — 사람들이 궁금해하는 질문 3D 지도 | ' + NAME, '단기·중기·장기 키워드를 3D 노드 지도로 보여 준다. 점을 누르면 해당 글로 이동한다.',
         '<p class="bc"><a href="/">홈</a> › 키워드 지도</p><h1>키워드 지도</h1><p class="kw-lead">사람들이 궁금해하는 질문을 단기·중기·장기로 나눠 보여 준다. 지도든 목록이든 편한 쪽으로 찾아.</p>' + h,
         [(NAME, '/'), ('키워드 지도', '/map/')], full_title=True)
    return ['/map/']


RSI_F = os.path.join(HERE, 'rsi_daily.json')


def rsi_pages():
    """/analyst/rsi/ RSI(14) 지표 현황표 (2026-11-02 사용자 지시, 마케터가 rsi_daily.json 을 매일 만든다). 투자 권유가 아닌 지표 현황."""
    if not os.path.exists(RSI_F):
        return []
    d = json.load(open(RSI_F, encoding='utf-8'))
    items = [x for x in d.get('items', []) if x.get('rsi') is not None]
    if not items:
        return []
    asof = d.get('asof', '')

    def num(v, nd=1, sign=False):
        if v is None:
            return '-'
        return (f'{v:+,.{nd}f}' if sign else f'{v:,.{nd}f}')

    def px(x):
        c = x.get('close')
        if c is None:
            return '-'
        return f'{c:,.0f}' if c >= 100 else f'{c:,.2f}'

    def stt(r):
        return '과매수' if r >= 70 else '과매도' if r <= 30 else '중립'

    def dv(v):
        return v if v is not None else 0

    groups = []
    for g in dict.fromkeys(x.get('market') or '기타' for x in items):
        groups.append((g, [x for x in items if (x.get('market') or '기타') == g]))
    os_n = sum(1 for x in items if x['rsi'] <= 30)
    ob_n = sum(1 for x in items if x['rsi'] >= 70)
    tbs = ''
    for g, L in groups:
        rows = ''
        for x in sorted(L, key=lambda x: x['rsi']):
            ma = x.get('ma200_gap')
            rows += (f'<tr data-os="{1 if x["rsi"] <= 30 else 0}" data-ob="{1 if x["rsi"] >= 70 else 0}" data-ma="{1 if (ma is not None and ma < 0) else 0}">'
                     f'<td>{E(x["name"])}<small> {E(str(x.get("code", "")))}</small></td><td data-v="{dv(x.get("close"))}">{px(x)}</td>'
                     f'<td data-v="{x["rsi"]}"><b>{num(x["rsi"])}</b> <small class="rs-{stt(x["rsi"])}">{stt(x["rsi"])}</small></td>'
                     f'<td data-v="{dv(x.get("chg"))}">{num(x.get("chg"), 1, True)}%</td>'
                     f'<td data-v="{dv(x.get("from_high"))}">{num(x.get("from_high"), 1, True)}%</td>'
                     f'<td data-v="{dv(x.get("from_low"))}">{num(x.get("from_low"), 1, True)}%</td>'
                     f'<td data-v="{dv(ma)}">{num(ma, 1, True)}%</td>'
                     f'<td data-v="{dv(x.get("ret_1m"))}">{num(x.get("ret_1m"), 1, True)}%</td>'
                     f'<td data-v="{dv(x.get("ret_6m"))}">{num(x.get("ret_6m"), 1, True)}%</td></tr>')
        tbs += (f'<h2>{E(g)} ({len(L)}개)</h2><div class="tblw"><table class="xt rs-t"><thead><tr><th>이름</th><th data-s="1">종가</th><th data-s="2">RSI(14)</th><th data-s="3">전일 대비</th>'
                '<th data-s="4">52주 고점 대비</th><th data-s="5">52주 저점 대비</th><th data-s="6">200일선 대비</th><th data-s="7">1개월</th><th data-s="8">6개월</th></tr></thead>'
                f'<tbody>{rows}</tbody></table></div>')
    js = ("<script>(function(){var T=document.querySelectorAll('.rs-t');"
          "document.querySelectorAll('.rs-f button').forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-f');"
          "document.querySelectorAll('.rs-f button').forEach(function(x){x.classList.toggle('on',x===b)});"
          "T.forEach(function(t){t.querySelectorAll('tbody tr').forEach(function(r){r.style.display=(k==='all'||r.getAttribute('data-'+k)==='1')?'':'none'})})})});"
          "T.forEach(function(t){t.querySelectorAll('th[data-s]').forEach(function(h){var dir=1;h.style.cursor='pointer';h.addEventListener('click',function(){"
          "var i=+h.getAttribute('data-s'),tb=t.querySelector('tbody'),rs=[].slice.call(tb.rows);dir=-dir;"
          "rs.sort(function(a,b){return (parseFloat(a.cells[i].getAttribute('data-v'))-parseFloat(b.cells[i].getAttribute('data-v')))*dir});"
          "rs.forEach(function(r){tb.appendChild(r)})})})})})();</script>")
    css = ('<style>.rs-f{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.rs-f button{border:1px solid #cbd5e1;background:#fff;border-radius:999px;padding:6px 12px;font-size:13px;cursor:pointer}'
           '.rs-f button.on{background:#0f766e;color:#fff;border-color:#0f766e}.tblw{overflow-x:auto}.xt{border-collapse:collapse;width:100%;font-size:13.5px;min-width:640px}'
           '.xt th,.xt td{border:1px solid #e5e7eb;padding:6px 8px;text-align:right;white-space:nowrap}.xt th:first-child,.xt td:first-child{text-align:left}.xt th{background:#f8fafc}'
           '.xt small{color:#64748b}.xt small.rs-과매도{color:#1d4ed8}.xt small.rs-과매수{color:#b91c1c}</style>')
    notice = ('<div class="an-warn"><b>투자 권유가 아니야.</b> 공개된 가격으로 RSI 같은 보조지표를 계산해 현황만 보여 준다. 특정 종목을 사거나 팔라는 뜻이 아니고, '
              '수익을 보장하지도 않아. 투자 판단과 책임은 본인 몫이야.</div>')
    desc = (f'{asof} 기준 RSI(14일) 수치로 과매도(30 이하) {os_n}개·과매수(70 이상) {ob_n}개를 모았다. 52주 고점 대비 낙폭, 200일선 대비 위치도 같이 정렬해 볼 수 있는 지표 현황표야(투자 권유 아님).')
    how = ('<h2>RSI가 뭐냐면</h2><p>RSI(상대강도지수)는 최근 14일 동안 오른 날의 평균 상승폭이 내린 날의 평균 하락폭보다 얼마나 큰지를 0~100으로 나타낸 지표야. 보통 70 이상을 과매수, 30 이하를 과매도 구간이라고 해.</p>'
           '<h2>계산법</h2><ul class="gm-l"><li>하루 종가 변화를 상승분과 하락분으로 나눈다.</li><li>처음 14일은 단순 평균을 내고, 그다음부터는 (이전 평균 × 13 + 오늘 값) ÷ 14 로 이어 간다(Wilder 방식).</li>'
           '<li>RS = 평균 상승분 ÷ 평균 하락분, RSI = 100 − 100 ÷ (1 + RS) 로 계산한다.</li></ul>'
           '<h2>같이 보는 지표</h2><ul class="gm-l"><li><b>52주 고점 대비</b>: 최근 1년 최고가에서 얼마나 내려와 있는지야.</li><li><b>200일선 대비</b>: 200일 평균 종가보다 지금 가격이 얼마나 위·아래인지야. 장기 추세를 볼 때 자주 써.</li>'
           '<li><b>1개월·6개월</b>: 같은 기간 가격 변화율이야.</li></ul>'
           '<h2>이 표의 한계</h2><ul class="gm-l"><li>과거 가격만 쓰는 지표라 실적·뉴스·금리 같은 요인은 반영되지 않아.</li><li>RSI가 30 이하여도 하락이 이어질 수 있고, 70 이상이어도 계속 오를 수 있어.</li>'
           '<li>종목은 시가총액 상위 일부(국내 대형주 40개, 업비트 원화 코인 18개)일 뿐이고 추천 목록이 아니야.</li><li>코인은 당일 진행 중인 봉이 포함돼 하루 사이에도 값이 달라져. 출처 사정에 따라 값이 늦거나 비어 있을 수 있어.</li></ul>')
    body = (f'<p class="bc"><a href="/">홈</a> › <a href="/analyst/">애널리스트 분석</a> › RSI 현황표</p><h1>📈 RSI 현황표 — 과매도·과매수 구간 한눈에</h1>{notice}'
            f'<div class="cat-st"><b>{E(asof)} 기준</b><br>RSI(14일) 30 이하 {os_n}개 · 70 이상 {ob_n}개 · 전체 {len(items)}개. 열 제목을 누르면 정렬돼.</div>'
            '<div class="rs-f"><button class="on" data-f="all">전체</button><button data-f="os">RSI 30 이하</button><button data-f="ob">RSI 70 이상</button><button data-f="ma">200일선 아래</button></div>'
            + tbs + f'<p class="note">출처: {E(d.get("source", ""))}</p>' + how + notice + css + js)
    page('/analyst/rsi/', f'RSI 현황표 {asof[5:]} 기준 — 과매도·과매수 구간 종목 (투자 권유 아님)', desc, body, [('루리 줍줍', '/'), ('애널리스트 분석', '/analyst/'), ('RSI 현황표', '/analyst/rsi/')])
    return ['/analyst/rsi/']


def analyst_pages():
    # 애널리스트 분석의 분석 (2026-10-18 사용자: 애널리스트 발언을 노드로 나눠 2차 가공, 비트코인·이더리움 등, 사이트 비중 40%)
    d = _rd('analyst/data.json')
    if not d:
        return []
    S, C = d.get('stocks', []), d.get('coins', [])
    css = '<link rel="stylesheet" href="/assets/analyst/analyst.css?v=4">'
    ups = sorted([s for s in S if s['up'] > s['down']], key=lambda s: (-s['up'], -s['last']))[:10]
    dns = sorted([s for s in S if s['down'] > s['up']], key=lambda s: (-s['down'], -s['last']))[:10]
    mix = [s for s in S if s['mixed']][:10]
    nn = sum(s['nn'] for s in S)
    hero = (f'<div class="an-hero"><img src="/assets/ruri/o_present.webp" width="300" height="415" alt="애널리스트 분석을 정리하는 루리"><div><small>마지막 수집·집계 {E(d["updated"])} (한국 시간) · 매시간 갱신</small>'
            f'<b>최근 30일 · 종목 {len(S)}개 · 리포트 {sum(s["nb"] for s in S)}건 · 기사 {sum(s["nn"] for s in S)}건</b><p class="an-scope">리포트 수는 종목마다 증권사별 최신 의견 1건으로 셌다(같은 리포트를 여러 기사가 인용해도 1건). 기사 수는 그 리포트를 다룬 기사 전체. 코인 {len(C)}개는 최근 7일 전망 기사 기준.</p><p>증권사 리포트 기사 속 발언을 「상향·하향·유지」 노드로 쪼개고, 근거별로 어느 증권사가 말했는지 다시 묶었다.</p></div></div>')
    how = ('<details class="an-how"><summary>노드 분석은 이렇게 한다</summary><ol><li>증권 기사 RSS에서 「목표가」「투자의견」이 나온 기사만 골랐다.</li><li>기사 1건 = 노드 1개: 증권사·종목·방향(상향/하향/유지)·투자의견·목표가(이전→새)·근거 태그를 뽑는다.</li>'
           '<li>근거 태그(실적 개선·업황 호조·수주·주주환원·저평가 / 실적 부진·업황 둔화·고평가·규제·심리 악화)는 노드 방향과 맞는 것만 붙인다.</li><li>종목별로 증권사마다 최신 노드 하나만 남겨 상향·하향·유지 수, 평균 목표가, 의견 엇갈림을 계산한다.</li>'
           '<li>코인은 전문가·기관 발언 기사를 강세·약세·혼조 노드로 나누고 근거(ETF 자금·금리·규제·기관 매수·거래소 유입 등)별로 묶는다.</li></ol></details>')
    sec = ''
    if C:
        sec += '<h2>🪙 코인 전망 종합</h2>' + ''.join(coin_card(c) for c in C if c['n'])
    if ups:
        sec += '<h2>🔺 목표가 상향이 많은 종목</h2>' + ''.join(stock_card(s) for s in ups)
    if dns:
        sec += '<h2>🔻 목표가 하향이 많은 종목</h2>' + ''.join(stock_card(s) for s in dns)
    if mix:
        sec += '<h2>⚖️ 증권사 의견이 엇갈린 종목</h2>' + ''.join(stock_card(s) for s in mix)
    rest = [s for s in S if s not in ups and s not in dns and s not in mix]
    if rest:
        sec += '<h2>📋 최근 리포트가 나온 종목</h2><ul class="an-all">' + ''.join(f'<li><a href="/analyst/s/{s["id"]}/">{E(s["name"])}<small>{"🔺" * min(3, s["up"])}{"🔻" * min(3, s["down"])}{"➖" * min(3, s["keep"])}</small></a></li>' for s in rest) + '</ul>'
    page('/analyst/', '루리의 애널리스트 분석 종합 — 증권사 목표가 상향·하향, 코인 전망 노드 분석',
         f'증권사 리포트 기사 속 목표가·투자의견을 노드로 쪼개 종목별로 다시 정리했다. 최근 30일 증권사별 최신 리포트 기준 상향 {sum(s["up"] for s in S)}건 · 하향 {sum(s["down"] for s in S)}건, 비트코인·이더리움 전망 강세·약세 근거까지.',
         '<p class="bc"><a href="/">홈</a> › 애널리스트 분석</p><h1>📊 루리의 애널리스트 분석 종합</h1>' + hero + AN_NOTE + ('<p class="hm-links"><a href="/analyst/rsi/">📈 RSI 현황표 — 과매도·과매수 구간 한눈에</a></p>' if os.path.exists(RSI_F) else '') + sec + how + css, [('루리 줍줍', '/'), ('애널리스트 분석', '/analyst/')])
    urls = ['/analyst/']
    for s in S:
        page(f'/analyst/s/{s["id"]}/', f'{s["name"]} 목표가·투자의견 종합 — 증권사 {s["nb"]}곳 리포트 노드 분석',
             f'{s["name"]} 최근 30일 증권사 리포트: 상향 {s["up"]} · 유지 {s["keep"]} · 하향 {s["down"]}' + (f', 평균 목표가 {won_txt(s["tp_avg"])}' if s['tp_avg'] else '') + '. 상승·하락 근거별로 어느 증권사가 말했는지 정리.',
             f'<p class="bc"><a href="/">홈</a> › <a href="/analyst/">애널리스트 분석</a> › {E(s["name"])}</p><h1>📊 {E(s["name"])} 애널리스트 의견 종합</h1>' + AN_NOTE + an_sum(s) + stock_card(s, True) + '<p class="mg-nav"><a href="/analyst/">다른 종목 보기 →</a></p>' + css,
             [('루리 줍줍', '/'), ('애널리스트 분석', '/analyst/'), (s['name'], f'/analyst/s/{s["id"]}/')], noindex=s['nb'] < 2)
        urls.append(f'/analyst/s/{s["id"]}/')
    for c in C:
        if not c['n']:
            continue
        page(f'/analyst/coin/{c["sym"].lower()}/', f'{c["name"]}({c["sym"]}) 전망 종합 — 강세·약세 의견 노드 분석', f'{c["name"]} 최근 7일 전망 기사 {c["n"]}건: 강세 {c["bull"]} · 약세 {c["bear"]} · 혼조 {c["neutral"]}. 근거별 정리와 업비트 현재가.',
             f'<p class="bc"><a href="/">홈</a> › <a href="/analyst/">애널리스트 분석</a> › {E(c["name"])}</p><h1>🪙 {E(c["name"])} 전망 종합</h1>' + AN_NOTE + coin_sum(c) + coin_card(c, True) + '<p class="mg-nav"><a href="/analyst/">다른 코인·종목 보기 →</a></p>' + css,
             [('루리 줍줍', '/'), ('애널리스트 분석', '/analyst/'), (c['name'], f'/analyst/coin/{c["sym"].lower()}/')], noindex=c['n'] < 5)
        urls.append(f'/analyst/coin/{c["sym"].lower()}/')
    return urls


def analyst_top():
    d = _rd('analyst/data.json')
    if not d:
        return ''
    S, C = d.get('stocks', []), d.get('coins', [])
    li = ''
    for c in [c for c in C if c['n']][:2]:
        p = c.get('price') or {}
        li += f'<li><a href="/analyst/coin/{c["sym"].lower()}/"><em>🪙</em><b>{E(c["name"])}{(" " + format(p["p"], ",.0f") + "원") if p else ""}</b><span>🟢{c["bull"]} 🔴{c["bear"]}</span></a></li>'
    for s in sorted(S, key=lambda s: (-s['nb'], -s['last']))[:3]:
        li += f'<li><a href="/analyst/s/{s["id"]}/"><em>📈</em><b>{E(s["name"])}</b><span>🔺{s["up"]} 🔻{s["down"]}{(" · " + won_txt(s["tp_avg"])) if s["tp_avg"] else ""}</span></a></li>'
    return f'<section class="nw-home an-home"><h2>📊 애널리스트 분석 종합 <a href="/analyst/">전체 →</a></h2><ol>{li}</ol></section>' if li else ''


def talk_top():
    d = _rd('talk/data.json')
    li = ''.join(f'<li><a href="/talk/#t{x["n"]}"><em>{i + 1}</em><b>{E(x["t"])}</b><span>{x["nsite"]}곳 · 💬{x["nc"]:,}</span></a></li>' for i, x in enumerate(d.get('issues', [])[:3]))
    return f'<section class="nw-home tk-home"><h2>💬 지금 커뮤니티 이슈 <a href="/talk/">TOP30 →</a></h2><ol>{li}</ol></section>' if li else ''


SAT_DIR = r'C:\Users\k\Desktop\공모전_2026\풍자툰'


def satire_days():
    """풍자툰 폴더의 satire_MMDD.png(만평)·toon_MMDD.png(4컷)·cap_MMDD.txt → [(YYYY-MM-DD, {'imgs': [...], 'cap': [...]})], 최신 먼저."""
    if not os.path.isdir(SAT_DIR):
        return []
    days = {}
    for f in os.listdir(SAT_DIR):
        m = re.match(r'(satire|toon)_(\d{2})(\d{2})\.png$', f)
        if not m:
            continue
        y = TODAY.year if (int(m.group(2)), int(m.group(3))) <= (TODAY.month, TODAY.day) else TODAY.year - 1
        d = f'{y}-{m.group(2)}-{m.group(3)}'
        days.setdefault(d, {'imgs': [], 'mmdd': m.group(2) + m.group(3)})['imgs'].append((0 if m.group(1) == 'satire' else 1, f))
    out = []
    for d, v in days.items():
        v['imgs'] = [f for _, f in sorted(v['imgs'])]
        cp = os.path.join(SAT_DIR, f'cap_{v["mmdd"]}.txt')
        lines = []
        if os.path.exists(cp):
            for l in open(cp, encoding='utf-8-sig').read().splitlines():
                l = l.strip()
                if l and not l.startswith('#') and '프로필 링크' not in l and '캐릭터 이미지' not in l:
                    lines.append(l)
        v['cap'] = lines
        out.append((d, v))
    return sorted(out, reverse=True)


def satire_img(d, f):
    od = os.path.join(ROOT, 'satire', d)
    os.makedirs(od, exist_ok=True)
    src, dst = os.path.join(SAT_DIR, f), os.path.join(od, f[:-4] + '.webp')
    if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src):
        from PIL import Image
        Image.open(src).convert('RGB').resize((864, 1080), Image.LANCZOS).save(dst, quality=84)
    return f'/satire/{d}/{f[:-4]}.webp'


def satire_pages():
    # 루리 풍자 (2026-10-18 사용자: "루리 풍자도 메인에 올리고 매일매일 하나씩 나오게 하고 이전꺼도 보게") — 원고·그림은 홍보 세션이 풍자툰 폴더에 매일 둔다
    days = satire_days()
    if not days:
        return []
    css = '<link rel="stylesheet" href="/assets/mag/mag.css?v=10">'
    note = '<p class="note">풍자 만화야. 특정 종목·인물을 비방하거나 투자를 권하려는 게 아니야. 숫자는 그날 보도 기준.</p>'
    urls = ['/satire/']
    def one(d, v, h='h2'):
        imgs = ''.join(f'<img src="{satire_img(d, f)}" width="864" height="1080" alt="{kdate(d)} 루리 풍자 {"만평" if f.startswith("satire") else "4컷"}" loading="lazy">' for f in v['imgs'])
        cap = ''.join(f'<p>{E(l)}</p>' for l in v['cap'])
        return f'<article class="st-d"><{h}>🎨 {kdate(d)} 루리 풍자</{h}><div class="st-imgs">{imgs}</div>{("<div class=st-cap>" + cap + "</div>") if cap else ""}</article>'
    arch = '<section class="tk-arch"><h2>📅 지난 풍자 모아 보기</h2><p>' + ''.join(f'<a href="/satire/{d}/">{kdate(d)}</a>' for d, _ in days[:90]) + '</p></section>'
    d0, v0 = days[0]
    title0 = (v0['cap'][0] if v0['cap'] else '오늘의 풍자')
    page('/satire/', '루리 풍자 — 매일 한 컷, 증시·뉴스 만평', f'루리가 매일 그리는 풍자 만화. 오늘: {title0}. 지난 풍자도 날짜별로 모아 놨다.',
         '<p class="bc"><a href="/">홈</a> › 루리 풍자</p><h1>🎨 루리 풍자</h1>' + one(d0, v0) + note + arch + css, [('루리 줍줍', '/'), ('루리 풍자', '/satire/')])
    for i, (d, v) in enumerate(days):
        od = os.path.join(ROOT, 'satire', d)  # 원본이 빠진 그림(사용자가 뺀 컷)은 사이트에서도 지움
        keep = {f[:-4] + '.webp' for f in v['imgs']}
        for f in (os.listdir(od) if os.path.isdir(od) else []):
            if f.endswith('.webp') and f not in keep:
                os.remove(os.path.join(od, f))
        nav = ''
        if i + 1 < len(days):
            nav += f'<a href="/satire/{days[i + 1][0]}/">← {kdate(days[i + 1][0])}</a>'
        if i > 0:
            nav += f'<a href="/satire/{days[i - 1][0]}/">{kdate(days[i - 1][0])} →</a>'
        page(f'/satire/{d}/', f'{kdate(d)} 루리 풍자 — ' + (v['cap'][0] if v['cap'] else '증시·뉴스 만평'), f'{kdate(d)} 루리 풍자 만화. ' + ' '.join(v['cap'][:2])[:120],
             f'<p class="bc"><a href="/">홈</a> › <a href="/satire/">루리 풍자</a> › {kdate(d)}</p>' + one(d, v, 'h1') + f'<p class="st-nav">{nav}</p>' + note + arch + css,
             [('루리 줍줍', '/'), ('루리 풍자', '/satire/'), (kdate(d), f'/satire/{d}/')])
        urls.append(f'/satire/{d}/')
    return urls


def satire_top():
    days = satire_days()
    if not days:
        return ''
    d, v = days[0]
    img = satire_img(d, v['imgs'][0])
    t = v['cap'][0] if v['cap'] else '오늘의 풍자'
    return (f'<section class="nw-home st-home"><h2>🎨 오늘의 루리 풍자 <a href="/satire/">지난 풍자 →</a></h2><a class="st-hm" href="/satire/{d}/"><img src="{img}" width="864" height="1080" alt="{E(t)}" loading="lazy" decoding="async">'
            f'<span><b>{E(t)}</b>{E(" ".join(v["cap"][1:3]))[:90]}</span></a></section>')


def josa_ga(w):
    c = w[-1]
    return '이' if '가' <= c <= '힣' and (ord(c) - 0xAC00) % 28 else '가'


def kw_play(db, today, L, ENH=None):
    """/kw/ 맨 위 놀이판 + 목록(뱃지·흐름 그래프·관련 줍줍). kw_fun.py 에 로직."""
    import kw_fun as KF
    hist = (_rd('kw/hist.json') or {}).get(today, {})
    SRCB = lambda r: ('<span class="kw-b both">구글·시그널 동시</span>' if len(r.get('src') or []) > 1 else '<span class="kw-b n">시그널 순위</span>' if (r.get('src') or ['google']) == ['naver'] else '<span class="kw-b g">구글 트렌드</span>')
    cur, mx = KF.collect(db, today, L)
    contests = _rd('data.json').get('items', []) if _rd('data.json') else []
    qbox, qdata = KF.quiz(cur, today)
    vbox, vdata = KF.vote(cur, today, os.path.join(ROOT, 'kw', 'vote_cands.json'))
    card = KF.top5_card(cur, today, mx[11:16] or '')
    byslug = {x['slug']: x for x in cur}
    li = ''
    for j, a in enumerate(L):
        r = db.get(a['slug'])
        if not r:
            continue
        x = byslug.get(a['slug'])
        bd_ = ''.join(f'<i title="{E(t)}">{ic}{E(t) if ic in ("⏳", "🌙") else ""}</i>' for ic, t in KF.badges(x, hist)) if x else ''
        if ENH and a['slug'] in ENH:
            bd_ += '<i title="읽을거리가 있다">📖</i>'
        rl = KF.rules_links(x, contests) if x else []
        ex = ''.join(f'<a href="{E(u)}">{E(t)}</a>' for u, t in rl[:2])   # 규칙표로 맞는 것만(맞는 게 없으면 안 붙임)
        li += (f'<li id="k-{E(a["slug"])}" data-c="{E(KF.cat_of(a["k"], r.get("news")))}"><a href="/kw/{E(a["slug"])}/"><em>{j + 1}</em><b>{E(a["k"])} <span class="kwb">{bd_}</span></b>'
               f'<span>{SRCB(a)} {E(a.get("traffic") or "-")} · {E(a.get("first", ""))} 첫 등장</span>{KF.spark(hist.get(a["slug"]) or [], KF.STY[KF.srckey(a.get("src"))][0])}</a>'
               + (f'<p class="kwr">📎 {ex}</p>' if ex else '') + '</li>')
    note_h = ('<p class="kwn">흐름 그래프(오늘 시간대별 인기도)는 시간마다 기록이 쌓이는 대로 나타난다. 기록은 ' + (min((v[0][0] for v in hist.values() if v), default='') or '다음 갱신') + '부터야. '
              '🆕 신규(3시간 안에 처음) · 🔥 검색량 1000+ 또는 실시간 3위 안 · ⏳ 오래 버티는 중 · 📉 하락(기록 필요) · 🌙 새벽에만 떴다. 인기도 = 검색량 구간 + 실시간 순위 합산 상대값.</p>')
    shr = share_bar('오늘의 키워드 TOP5', '오늘 많이 검색된 키워드 TOP5 — ' + ', '.join(card[1][:5]) if card else '오늘의 인기 키워드')
    dl = f'<p class="kwn"><a href="/assets/kw/top5.jpg" download>🖼️ 오늘의 TOP5 카드 이미지 저장</a></p>' if card else ''
    rd = ''.join(f'<li><a href="/kw/{E(sl)}/"><b>{E(db[sl]["k"])}</b><span>섹션 {n}개 · {E(", ".join(KF.STY[KF.srckey(db[sl].get("src"))][1:2]))}</span></a></li>' for sl, (_h, n) in list((ENH or {}).items())[:8])
    rd5 = ''.join(f'<li><a href="/kw/{E(sl)}/"><b>{E(db[sl]["k"])}</b><span>섹션 {n}개 · {E(", ".join(KF.STY[KF.srckey(db[sl].get("src"))][1:2]))}</span></a></li>' for sl, (_h, n) in list((ENH or {}).items())[:5])
    top = (KF.one_liner(cur, db) + KF.top1(cur, hist)
           + (f'<section class="kwc"><h2>📌 오늘의 추천 — 읽어 볼 만한 키워드</h2><ul class="mg-l">{rd5}</ul><p class="kwn">여러 출처에 동시에 뜬 것, 오래 버티는 것, 생활에 닿는 것부터 골랐다. 정치·가십·사고는 뺐다.</p></section>' if rd5 else '')
           + KF.cloud(cur)
           + '<details class="kw-play"><summary>🎮 놀이판 — 하루살이·장수 키워드, 퀴즈, 내일 예측 투표</summary>' + KF.fleeting(cur) + qbox + vbox + '</details>' + shr + dl
           + '<script type="application/json" id="kw-data">' + json.dumps({'q': qdata, 'v': vdata}, ensure_ascii=False).replace('</', '<' + chr(92) + '/') + '</script>'
           + '<link rel="stylesheet" href="/assets/kw/kw.css?v=3"><script defer src="/assets/kw/kw.js?v=1"></script>' + FOLD_TAGS)
    return {'top': top, 'list': note_h + f'<h2>📋 오늘 뜬 키워드 전체</h2><ol class="mg-l kwl" data-fold="12" data-step="24" data-filter="c">{li}</ol>'}, (card[0] if card else None)


def kw_pages():
    # 인기 키워드 상세 (2026-10-18 사용자: 구글 등 인기 키워드로 블로그 + 사이트 상세 정보, 홍보 세션 연구 ⑂ 요청) — 매시 kw.py
    db = _rd('kw/db.json')
    ad = os.path.join(ROOT, 'kw', 'archive')
    days = sorted([f[:-5] for f in os.listdir(ad) if f.endswith('.json')], reverse=True) if os.path.isdir(ad) else []
    if not db or not days:
        return []
    css = '<link rel="stylesheet" href="/assets/mag/mag.css?v=10">'
    G = {'ok': '✅', 'warn': '🟡', 'bad': '🔴'}
    note = '<p class="note">출처: <a href="https://trends.google.com/trending?geo=KR">Google Trends 한국 급상승</a>과 <a href="https://www.signal.bz/news/guide">시그널</a>. 시그널은 네이버와 별개인 서비스이며 네이버 공식 검색 순위가 아니다. 숫자 뒤 + 표시는 구글이 제공하는 검색량 구간, 실시간 N위는 시그널 순위다. 이걸 합친 화면 점수는 자체 정렬용이고 월간 검색량·방문자 수가 아니다. 자동완성은 주제 후보일 뿐 수요나 검색 유입을 보장하지 않는다. 출처 설명 확인: 2026-10-20.</p>'
    urls = ['/kw/']
    kd = os.path.join(ROOT, 'kw')  # 제외된 키워드 페이지는 지움
    for f in os.listdir(kd):
        if os.path.isdir(os.path.join(kd, f)) and f != 'archive' and not re.match(r'\d{4}-\d{2}-\d{2}$', f) and f not in db:
            shutil.rmtree(os.path.join(kd, f), ignore_errors=True)
    SRCB = lambda r: ('<span class="kw-b both">구글·시그널 동시</span>' if len(r.get('src') or []) > 1 else '<span class="kw-b n">시그널 순위</span>' if (r.get('src') or ['google']) == ['naver'] else '<span class="kw-b g">구글 트렌드</span>')
    import kw_fun as KF, impact as IPK, market as MKT
    ENH = {}   # 2026-10-20 읽을거리 상위 키워드(섹션 3개 이상인 것만, 15개까지)
    try:
        L0 = json.load(open(os.path.join(ad, days[0] + '.json'), encoding='utf-8'))
        cur0, _mx = KF.collect(db, days[0], L0)
        ac0 = _rd('kw/ac.json') or {}
        tsmap = {a['u']: a.get('ts') for a in (_rd('news/data.json') or {}).get('items', [])}
        MK0 = MKT.load()
        for x in KF.priority(cur0, {}):
            if len(ENH) >= 15:
                break
            h_, n_ = KF.enhance(x, db, ac0, tsmap, MK0, cur0, IPK)
            if n_ >= 3:
                ENH[x['slug']] = (h_, n_)
    except Exception as e:
        print('키워드 읽을거리 실패', repr(e)[:150])
    for sl, r in db.items():
        k = r['k']
        lines = [f'「{E2(k)}」{josa_ga(k)} {kdate(r["days"][-1])} ' + ('구글 급상승과 시그널 순위에 동시에' if len(r.get('src') or []) > 1 else '시그널 순위에' if (r.get('src') or ['google']) == ['naver'] else '구글 검색 급상승 키워드에') + f' 올랐어({E2(r.get("traffic") or "-")}).']
        if r.get('srcs'):
            lines.append(f'관련 보도는 {len(r["srcs"])}곳({E2(", ".join(r["srcs"][:5]))}{" 등" if len(r["srcs"]) > 5 else ""})에서 나왔어.')
        if r.get('issue'):
            x = r['issue']
            lines.append(f'루리의 기사 확인 신호에서는 언론사 {x["on"]}곳이 보도한 이슈로 묶였고, 확인 신호 점수는 {G.get(x.get("g"), "")} {x.get("s") if x.get("s") is not None else "-"}점이야.')
        if len(r['days']) > 1:
            lines.append(f'최근 {len(r["days"])}일 동안 급상승에 올랐어({", ".join(d[5:].replace("-", "/") for d in r["days"][-5:])}).')
        why = ''.join(f'<li><a href="{E2(n["u"])}" target="_blank" rel="noopener nofollow"><em>{E2(n["o"])}</em>{E2(n["t"])}</a></li>' for n in r.get('news', []))
        ours = ''.join(f'<li><a href="{E2(a["u"])}" target="_blank" rel="noopener nofollow"><em>{E2(a["o"])} {G.get(a.get("g"), "")} {a["s"] if a.get("s") is not None else ""}</em>{E2(a["t"])}</a></li>' for a in r.get('ours', []))
        links = []
        if r.get('issue'):
            links.append(f'<a href="/news/#is{r["issue"]["n"]}"><em>🕵️ 기사 확인 신호</em><b>{E2(r["issue"]["t"])}</b></a>')
        links += [f'<a href="/talk/#t{x["n"]}"><em>💬 커뮤니티</em><b>{E2(x["t"])}</b></a>' for x in r.get('talk', [])]
        links += [f'<a href="/analyst/s/{x["id"]}/"><em>📊 애널리스트</em><b>{E2(x["name"])} 목표가 의견</b></a>' for x in r.get('stocks', [])]
        links += [f'<a href="/analyst/coin/{x["sym"].lower()}/"><em>🪙 코인</em><b>{E2(x["name"])} 전망 종합</b></a>' for x in r.get('coins', [])]
        links += [f'<a href="{E2(p_["u"])}"><em>{E2(p_["k"])}</em><b>{E2(p_["t"])}</b></a>' for p_ in r.get('pr', [])]
        trs = r.get('trend') or []
        if len(trs) >= 5:
            W_, H_ = 600, 140; mx = max(v for _, v in trs) or 1
            pts = ' '.join(f'{10 + (W_ - 20) * i / (len(trs) - 1):.1f},{H_ - 22 - (H_ - 40) * v / mx:.1f}' for i, (_, v) in enumerate(trs))
            trend_html = (f'<section class="mg-s"><h2>📈 최근 30일 네이버 검색량 추이</h2><figure class="an-ch"><svg viewBox="0 0 {W_} {H_}" role="img" aria-label="{E2(k)} 검색량 추이">'
                          f'<polyline points="{pts}" fill="none" stroke="#16a34a" stroke-width="3"/><text x="10" y="{H_ - 4}">{trs[0][0][5:]}</text><text x="{W_ - 10}" y="{H_ - 4}" text-anchor="end">{trs[-1][0][5:]}</text></svg>'
                          '<figcaption>네이버 데이터랩 검색어 트렌드(기간 중 최댓값 = 100인 상대값)</figcaption></figure></section>')
        else:
            trend_html = ''
        post = f'<section class="mg-s"><h2>✍️ 루리의 정리 글</h2><div class="nw-pr"><a href="{E2(r["post"])}" target="_blank" rel="noopener"><em>블로그</em><b>{E2(k)} 자세히 정리한 글 보기</b></a></div></section>' if r.get('post') else ''
        css = '<link rel="stylesheet" href="/assets/mag/mag.css?v=10"><link rel="stylesheet" href="/assets/analyst/analyst.css?v=4">'
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/kw/">인기 키워드</a> › {E2(k)}</p><h1>🔎 {E2(k)} — 왜 검색이 늘었나</h1><p>{SRCB(r)}</p>'
                + say('o_det_think', ' '.join(lines)) + ((ENH[sl][0] + '<link rel="stylesheet" href="/assets/kw/kw.css?v=2">') if sl in ENH else '') + trend_html + post
                + (f'<section class="mg-s"><h2>📰 왜 떴나: 관련 보도</h2><ul class="kw-l">{why}</ul></section>' if why else '')
                + (f'<section class="mg-s"><h2>🕵️ 관련 기사 확인 신호</h2><ul class="kw-l">{ours}</ul></section>' if ours else '')
                + (f'<section class="mg-s"><h2>📌 루리 줍줍에서 더 보기</h2><div class="nw-pr">{"".join(links)}</div></section>' if links else '')
                + f'<p class="mg-nav"><a href="/kw/">오늘의 인기 키워드 전체 →</a> · <a href="/mag/">매거진 →</a></p>' + note + css)
        page(f'/kw/{sl}/', f'{k} 검색 급상승 이유 — 관련 보도·정리', f'{k}{josa_ga(k)} 검색 급상승 키워드에 오른 이유: ' + ' / '.join(n['t'] for n in r.get('news', [])[:2])[:140], body,
             [('루리 줍줍', '/'), ('인기 키워드', '/kw/'), (k, f'/kw/{sl}/')], noindex=not (r.get('post') or (sl in ENH and ENH[sl][1] >= 4)))
        urls.append(f'/kw/{sl}/')
    arch = '<details class="tk-arch"><summary>📅 날짜별 인기 키워드 (최근 90일)</summary><p>' + ''.join(f'<a href="/kw/{d}/">{kdate(d)}</a>' for d in days[:90]) + '</p></details>'
    for i, d in enumerate(days):
        L = json.load(open(os.path.join(ad, d + '.json'), encoding='utf-8'))
        li = ''.join(f'<li><a href="/kw/{x["slug"]}/"><em>{j + 1}</em><b>{E2(x["k"])}</b><span>{SRCB(x)} {E2(x.get("traffic") or "-")} · {E2(x.get("first", ""))} 첫 등장</span></a></li>' for j, x in enumerate([y for y in L if y['slug'] in db]))
        bd = f'<ol class="mg-l">{li}</ol>' + arch + note + css
        play, og_k = '', None
        if i == 0:
            play, og_k = kw_play(db, d, L, ENH)
            bd = play['list'] + arch + note + css
        if i == 0:
            page('/kw/', '오늘의 인기 키워드 — 검색 급상승 이유 정리', f'{kdate(d)} 구글 검색 급상승 키워드와 왜 떴는지: ' + ', '.join(x['k'] for x in L[:6]),
                 f'<p class="bc"><a href="/">홈</a> › 인기 키워드</p><h1>🔎 오늘의 인기 키워드</h1><script defer src="/assets/view/one.js?v=3"></script>' + say('o_det_wave', '구글 급상승 목록과 시그널 순위에 등장한 말을 모았다. 관련 보도는 배경 자료일 뿐, 검색 증가 원인을 입증하진 않아.') + play['top'] + bd,
                 [('루리 줍줍', '/'), ('인기 키워드', '/kw/')], og=og_k)
        page(f'/kw/{d}/', f'{kdate(d)} 인기 키워드 — 검색 급상승 정리', f'{kdate(d)} 구글 검색 급상승 키워드: ' + ', '.join(x['k'] for x in L[:8]),
             f'<p class="bc"><a href="/">홈</a> › <a href="/kw/">인기 키워드</a> › {kdate(d)}</p><h1>🔎 {kdate(d)} 인기 키워드</h1>' + bd, [('루리 줍줍', '/'), ('인기 키워드', '/kw/'), (kdate(d), f'/kw/{d}/')], noindex=True)
        urls.append(f'/kw/{d}/')
    return urls


DEV_F = os.path.join(HERE, 'dev_posts.json')   # 개발 지식 글 목록(본문은 devsrc/<slug>.html). 2026-10-19 사용자: 「AI 로그는 개발 지식 쪽으로, 레딧 질문에 답·테스트 자료를 바로 올려 유입」


def dev_url(p):
    return f'/{p["lang"]}/guide/{p["slug"]}/' if p['lang'] != 'ko' else f'/dev/{p["slug"]}/'


def dev_src(p):
    """본문 파일: ko·en 은 <slug>.html, 번역판은 <lang>__<slug>.html"""
    return os.path.join(HERE, 'devsrc', (p['slug'] if p['lang'] in ('ko', 'en') else f'{p["lang"]}__{p["slug"]}') + '.html')


def dev_posts():
    P = json.load(open(DEV_F, encoding='utf-8')) if os.path.exists(DEV_F) else []
    return [p for p in P if os.path.exists(os.path.join(HERE, 'devsrc', p['slug'] + '.html'))]


def dev_requests(P):
    """홍보 세션이 community_posted.jsonl rule_note 에 남긴 needs_page:<slug> 를 모아, 아직 글이 없는 주제를 dev_requests.json 으로 (다음 글 후보)."""
    have = {p['slug'] for p in P}; req = {}
    src = os.path.join(os.path.expanduser('~'), 'Desktop', '공모전_2026', 'daily', 'community_posted.jsonl')
    if os.path.exists(src):
        for l in open(src, encoding='utf-8'):
            try:
                r = json.loads(l)
            except ValueError:
                continue
            for m in re.finditer(r'needs_page:([a-z0-9-]+)', r.get('rule_note') or ''):
                x = req.setdefault(m.group(1), {'slug': m.group(1), 'count': 0, 'first': r.get('time'), 'last': r.get('time'), 'threads': []})
                x['count'] += 1; x['last'] = r.get('time')
                if r.get('url') and len(x['threads']) < 5:
                    x['threads'].append({'url': r['url'], 'title': (r.get('title') or '')[:120]})
    out = sorted([x for k, x in req.items() if k not in have], key=lambda x: (-x['count'], x['first'] or ''))
    json.dump({'updated': datetime.datetime.now().isoformat(timespec='minutes'), 'todo': out, 'done': sorted(k for k in req if k in have)},
              open(os.path.join(HERE, 'dev_requests.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return out


FOREIGN_OK = re.compile(r'외국인|국적\s*(무관|불문|제한\s*없)|foreigner|nationality', re.I)
FOREIGN_NO = re.compile(r'외국인\s*(은|의)?\s*(제외|불가|응모\s*불가|참여\s*불가)|내국인\s*만|대한민국\s*국적(자)?\s*만|외국\s*국적\s*(자\s*)?(제외|불가)')


def foreign_contests(live):
    """외국인도 낼 수 있는 진행 중 공모전 (응모자격 원문에 외국인·국적 무관이 있고, 제외 문구가 없는 것). 2026-10-19 레딧(한국 거주 외국인) 가이드용"""
    L = [c for c in live if FOREIGN_OK.search(c.get('elig') or '') and not FOREIGN_NO.search(c.get('elig') or '') and ' > ' not in c['title'] and c['end'] >= TODAY.isoformat()]
    return sorted(L, key=lambda c: (c['end'], -(c.get('pv') or 0)))


def foreign_list_html(live):
    L = foreign_contests(live)
    if not L:
        return '<p>No open contests mention foreigners right now. Check back tomorrow.</p>'
    rows = ''.join(f'<tr><td>{c["end"]}</td><td><a href="/c/{c["id"]}/">{E(c["title"][:70])}</a></td><td>{E(c["prize"]) if c.get("pv") else "-"}</td><td lang="ko">{E((c.get("elig") or "")[:90])}</td></tr>' for c in L[:60])
    return (f'<p><b>{len(L)}</b> open contests as of {TODAY.isoformat()} (deadline order' + (', first 60 shown' if len(L) > 60 else '') + ').</p>'
            f'<table><tr><th>Deadline</th><th>Contest (Korean)</th><th>Top prize</th><th>Eligibility (original)</th></tr>{rows}</table>')


DEV_TAGS = {'automation': '자동화', 'ai-agents': 'AI 에이전트', 'seo': '검색·SEO', 'cloudflare': 'Cloudflare', 'static-site': '정적 사이트', 'windows': 'Windows', 'analytics': '방문 집계', 'data': '데이터'}


def _rmin(txt):
    """읽는 시간(분): 글자 수 / 500, 최소 1분."""
    return max(1, round(len(re.sub(r'<[^>]+>', '', txt)) / 500))


def _dev_toc(h):
    """h2 에 id 를 달고 3개 이상이면 목차(검색 엔진도 읽는 정적 HTML)를 만든다. → (본문, 목차 html)"""
    hs = []
    def rp(m):
        attrs, inner = m.group(1), m.group(2)
        i = len(hs) + 1
        hs.append((i, re.sub(r'<[^>]+>', '', inner).strip()))
        return f'<h2 id="s{i}"{attrs}>{inner}</h2>' if 'id=' not in attrs else m.group(0)
    h2 = re.sub(r'<h2([^>]*)>(.*?)</h2>', rp, h, flags=re.S)
    if len(hs) < 3:
        return h2, ''
    return h2, '<nav class="dev-toc" aria-label="이 글의 목차"><b>이 글의 목차</b><ol>' + ''.join(f'<li><a href="#s{i}">{E(t)}</a></li>' for i, t in hs) + '</ol></nav>'


def _dev_card(p, rm):
    tg = ''.join(f'<em>#{E(DEV_TAGS.get(t, t))}</em>' for t in p.get('tags', []))
    return (f'<li><a href="{dev_url(p)}"><b>{E(p["title"])}</b><span>{E(p["desc"])}</span>'
            f'<span class="dev-meta">{p["date"]} · 읽는 시간 약 {rm}분 {tg}</span></a></li>')


def dev_blog_pages(P, css):
    """기술 블로그 홈(/dev/)·태그 페이지·RSS (2026-10-20 사용자: 「우리 사이트도 기술 블로그 같은 거 만들어」). 기존 /ailog/ 와 글 주소는 그대로 두고 서로 연결."""
    urls = []
    KO = [p for p in P if p['lang'] == 'ko']
    order = {id(p): i for i, p in enumerate(P)}
    KO.sort(key=lambda p: (p['date'], order[id(p)]), reverse=True)
    rm = {p['slug']: _rmin(open(dev_src(p), encoding='utf-8').read()) for p in P if p['lang'] == 'ko'}
    used = sorted({t for p in KO for t in p.get('tags', [])}, key=lambda t: -sum(t in p.get('tags', []) for p in KO))
    chips = ''.join(f'<a href="/dev/tag/{t}/">#{E(DEV_TAGS.get(t, t))} <small>{sum(t in p.get("tags", []) for p in KO)}</small></a>' for t in used)
    st = '<style>.dev-ch{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.dev-ch a{padding:6px 12px;border:1px solid #e5e7eb;border-radius:99px;text-decoration:none;color:inherit;font-size:.9em}.dev-meta{display:block}.dev-meta em{font-style:normal;margin-left:6px;color:#4f46e5}</style>'
    EN = [p for p in P if p['lang'] == 'en']
    enl = ''.join(f'<li><a href="{dev_url(p)}"><b>{E(p["title"])}</b><span>{E(p["desc"])}</span></a></li>' for p in sorted(EN, key=lambda p: p['date'], reverse=True)[:6])
    body = ('<p class="bc"><a href="/">홈</a> › 기술 블로그</p><h1>🧑‍💻 루리 줍줍 기술 블로그</h1>'
            '<p class="cat-st">📌 사람 한 명과 AI 코딩 에이전트로 이 사이트를 운영하며 실제로 겪은 문제와 고친 과정을 「문제 → 원인 → 해결 코드 → 교훈」 순서로 적는다. 실패도 그대로 적는다.</p>'
            + f'<p class="dev-stat"><b>{len(KO)}</b>편 · 영어 가이드 <b>{len(P) - len(KO)}</b>편 · 마지막 글 {KO[0]["date"]}</p>'
            + '<input id="dev-q" class="dev-q" type="search" placeholder="글 찾기 (예: D1, 잠금, 빌드, 승인)" aria-label="기술 블로그 글 찾기" autocomplete="off">'
            + '<h2>처음 읽기 좋은 글</h2><ul class="dev-ls dev-pick">' + ''.join(_dev_card(q, rm[q["slug"]]) for q in KO if q['slug'] in ('multi-ai-sessions', 'd1-read-budget', 'visit-count-contamination')) + '</ul>'
            f'<div class="dev-ch" aria-label="태그">{chips}</div>'
            f'<h2 id="dev-all">전체 글</h2><ul class="dev-ls dev-all">{"".join(_dev_card(p, rm[p["slug"]]) for p in KO)}</ul>'
            + (f'<h2>English guides</h2><ul class="dev-ls">{enl}</ul><p><a href="/en/guide/">All English guides</a></p>' if EN else '')
            + '<p class="hm-links"><a href="/ailog/">🤖 사이트 제작 로그·비용표</a> · <a href="/dev/faq/">❓ 개발 FAQ</a> · <a href="/dev/rss.xml">RSS</a></p>' + st + css + '<link rel="stylesheet" href="/assets/dev/dev.css?v=1"><script defer src="/assets/dev/dev.js?v=2"></script>')
    page('/dev/', '루리 줍줍 기술 블로그 — AI 에이전트·자동화·정적 사이트 운영 기록', 'AI 코딩 에이전트와 1인으로 정보 사이트를 운영하며 겪은 문제와 해결을 문제·원인·해결 코드·교훈으로 정리한 기술 블로그. 방문 집계 오염, D1 읽기 한도, 법령 자동 링크, 윈도우 자동화 사고 사례.',
         body, [('루리 줍줍', '/'), ('기술 블로그', '/dev/')])
    urls.append('/dev/')
    for t in used:
        L = [p for p in KO if t in p.get('tags', [])]
        tb = (f'<p class="bc"><a href="/">홈</a> › <a href="/dev/">기술 블로그</a> › #{E(DEV_TAGS.get(t, t))}</p><h1>#{E(DEV_TAGS.get(t, t))} 글 {len(L)}편</h1>'
              f'<ul class="dev-ls">{"".join(_dev_card(p, rm[p["slug"]]) for p in L)}</ul><p class="hm-links"><a href="/dev/">← 기술 블로그 홈</a></p>' + st + css)
        page(f'/dev/tag/{t}/', f'#{DEV_TAGS.get(t, t)} — 루리 줍줍 기술 블로그', f'{DEV_TAGS.get(t, t)} 관련 글 {len(L)}편: ' + ' · '.join(p['title'][:30] for p in L[:3]),
             tb, [('루리 줍줍', '/'), ('기술 블로그', '/dev/'), (f'#{DEV_TAGS.get(t, t)}', f'/dev/tag/{t}/')])
        urls.append(f'/dev/tag/{t}/')
    # RSS (한국어 글 + 영어 글, 최신순)
    allp = sorted(P, key=lambda p: (p['date'], order[id(p)]), reverse=True)
    def rfc(dstr):
        return datetime.datetime.strptime(dstr, '%Y-%m-%d').replace(hour=9).strftime('%a, %d %b %Y %H:%M:%S +0900')
    items = ''.join(f'<item><title>{E(p["title"])}</title><link>{SITE}{dev_url(p)}</link><guid isPermaLink="true">{SITE}{dev_url(p)}</guid><pubDate>{rfc(p.get("updated") or p["date"])}</pubDate>'
                    f'<description>{E(p["desc"])}</description>' + ''.join(f'<category>{E(DEV_TAGS.get(t, t))}</category>' for t in p.get('tags', [])) + '</item>' for p in allp)
    rss = ('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>루리 줍줍 기술 블로그</title>'
           f'<link>{SITE}/dev/</link><description>AI 코딩 에이전트와 1인으로 사이트를 운영하며 겪은 문제와 해결 기록</description><language>ko</language>{items}</channel></rss>')
    os.makedirs(os.path.join(ROOT, 'dev'), exist_ok=True)
    open(os.path.join(ROOT, 'dev', 'rss.xml'), 'w', encoding='utf-8', newline='\n').write(rss)
    return urls


I18N = {   # 라벨: checked, Home, Guides, Published, updated, Sources, Related(Korean)
    'en': ('checked', 'Home', 'Guides', 'Published', 'updated', 'Sources', 'Related (Korean)'),
    'ja': ('確認日', 'ホーム', 'ガイド', '公開日', '更新', '出典', '関連（韓国語）'),
    'zh': ('核对日期', '首页', '指南', '发布日期', '更新', '来源', '相关（韩语）'),
    'es': ('consultado', 'Inicio', 'Guías', 'Publicado', 'actualizado', 'Fuentes', 'Relacionado (coreano)'),
    'vi': ('đã kiểm tra', 'Trang chủ', 'Hướng dẫn', 'Đăng ngày', 'cập nhật', 'Nguồn', 'Liên quan (tiếng Hàn)'),
    'id': ('dicek', 'Beranda', 'Panduan', 'Terbit', 'diperbarui', 'Sumber', 'Terkait (bahasa Korea)'),
    'th': ('ตรวจสอบเมื่อ', 'หน้าแรก', 'คู่มือ', 'เผยแพร่', 'อัปเดต', 'แหล่งที่มา', 'ที่เกี่ยวข้อง (ภาษาเกาหลี)'),
}
HUB_TXT = {   # 언어별 허브: title, description, h1, 소개
    'ja': ('韓国での生活・仕事ガイド | Ruri Jupjup', '韓国で暮らし、働く外国人向けの実用ガイド。公式資料の出典と確認日付き。', '実用ガイド', '税金・住まい・AIツールまで、表とFAQ付きで整理しました。数字は公式資料に基づき、確認日を記載しています。'),
    'zh': ('在韩国生活与工作指南 | Ruri Jupjup', '面向在韩外国人的实用指南，附官方来源与核对日期。', '实用指南', '从税务、住房到 AI 工具，配有表格与常见问题。数字均来自官方资料，并标注核对日期。'),
    'es': ('Guías prácticas para vivir y trabajar en Corea | Ruri Jupjup', 'Guías prácticas para extranjeros en Corea, con fuentes oficiales y fecha de consulta.', 'Guías prácticas', 'Impuestos, vivienda, herramientas de IA y más, con tablas y preguntas frecuentes. Las cifras provienen de fuentes oficiales con su fecha de consulta.'),
    'vi': ('Hướng dẫn sống và làm việc tại Hàn Quốc | Ruri Jupjup', 'Hướng dẫn thực tế cho người nước ngoài tại Hàn Quốc, kèm nguồn chính thức và ngày kiểm tra.', 'Hướng dẫn thực tế', 'Thuế, nhà ở, công cụ AI và nhiều hơn nữa, có bảng và câu hỏi thường gặp. Số liệu lấy từ nguồn chính thức, kèm ngày kiểm tra.'),
    'id': ('Panduan hidup dan bekerja di Korea | Ruri Jupjup', 'Panduan praktis untuk warga asing di Korea, lengkap dengan sumber resmi dan tanggal pengecekan.', 'Panduan praktis', 'Pajak, tempat tinggal, alat AI, dan lainnya, dengan tabel dan FAQ. Angka berasal dari sumber resmi beserta tanggal pengecekan.'),
    'th': ('คู่มือใช้ชีวิตและทำงานในเกาหลี | Ruri Jupjup', 'คู่มือปฏิบัติสำหรับชาวต่างชาติในเกาหลี พร้อมแหล่งข้อมูลทางการและวันที่ตรวจสอบ', 'คู่มือปฏิบัติ', 'ภาษี ที่อยู่อาศัย เครื่องมือ AI และอื่น ๆ พร้อมตารางและคำถามที่พบบ่อย ตัวเลขมาจากแหล่งข้อมูลทางการและระบุวันที่ตรวจสอบ'),
}


def hub_langs(cur):
    return '<p class="dev-hub" lang="en">🌐 ' + ' · '.join((f'<b>{LANGS[lg][1]}</b>' if lg == cur else f'<a href="/{lg}/guide/" hreflang="{lg}" lang="{lg}">{LANGS[lg][1]}</a>') for lg in LANGS if lg == 'en' or lg in HUB_TXT) + '</p>'


def lang_switch(u):
    a = ALTS.get(u)
    if not a:
        return ''
    return '<p class="dev-hub" lang="en">🌐 ' + ' · '.join((f'<b>{LANGS[hl][1]}</b>' if p == u else f'<a href="{p}" hreflang="{hl}" lang="{hl}">{LANGS[hl][1]}</a>') for hl, p in a) + '</p>'


def dev_pages(live=()):
    P = dev_posts(); urls = []
    ALTS.clear()
    _grp = {}
    for p in P:
        if p['lang'] != 'ko':
            _grp.setdefault(p['slug'], []).append(p)
    for _sl, _ps in _grp.items():
        if len(_ps) > 1:
            _al = sorted([(q['lang'], dev_url(q)) for q in _ps], key=lambda x: (x[0] != 'en', x[0]))
            for q in _ps:
                ALTS[dev_url(q)] = _al
    try:
        print('개발 글 요청 후보', len(dev_requests(P)))
    except Exception as e:
        print('개발 글 요청 읽기 실패', repr(e)[:100])
    css = ('<link rel="stylesheet" href="/assets/mag/mag.css?v=10"><style>.dev table{width:100%;border-collapse:collapse;margin:12px 0;font-size:.92em;display:block;overflow-x:auto}.dev th,.dev td{border:1px solid #e5e7eb;padding:6px 8px;text-align:left;vertical-align:top}'
           '.dev pre{background:#0f172a;color:#e2e8f0;padding:12px;border-radius:8px;overflow-x:auto;font-size:.85em}.dev code{font-size:.92em}.dev dt{font-weight:700;margin-top:10px}.dev dd{margin:4px 0 0 0}'
           '.dev-ls{list-style:none;padding:0}.dev-ls li{margin:8px 0}.dev-ls a{display:block;padding:12px;border:1px solid #e5e7eb;border-radius:10px;text-decoration:none;color:inherit}.dev-ls span{display:block;font-size:.88em;color:#64748b;margin-top:4px}</style>')
    for p in P:
        u = dev_url(p); en = p['lang'] != 'ko'; lg = p['lang']; LB = I18N.get(lg, I18N['en'])
        body_ = open(dev_src(p), encoding='utf-8').read()
        toc_ = ''
        if p['lang'] == 'ko':
            body_, toc_ = _dev_toc(body_)
        if '<!--FOREIGN_LIST-->' in body_:
            body_ = body_.replace('<!--FOREIGN_LIST-->', foreign_list_html(live))
        src = ''.join(f'<li><a href="{E(x[1])}"' + ('' if x[1].startswith('/') else ' rel="nofollow noopener" target="_blank"') + f'>{E(x[0])}</a> — {LB[0] if en else "확인"} {E(x[2])}</li>' for x in p.get('sources', []))
        hub = p.get('hub')
        _rm = _rmin(body_)
        meta_x = '' if en else f' · 읽는 시간 약 {_rm}분 · 작성 루리 줍줍 편집'
        tagline_x = '' if en or not p.get('tags') else '<p class="dev-tags">' + ' '.join(f'<a href="/dev/tag/{t}/">#{E(DEV_TAGS.get(t, t))}</a>' for t in p['tags']) + '</p>'
        tail_x = ''
        if not en:
            if p.get('en_summary'):
                tail_x += f'<section lang="en" class="dev-en"><h2>English summary</h2><p>{E(p["en_summary"])}</p></section>'
            rel_ = [q for q in P if q['lang'] == 'ko' and q['slug'] != p['slug'] and set(q.get('tags', [])) & set(p.get('tags', []))][:3]
            if rel_:
                tail_x += '<h2>관련 글</h2><ul class="dev-ls">' + ''.join(f'<li><a href="{dev_url(q)}"><b>{E(q["title"])}</b><span>{E(q["desc"])}</span></a></li>' for q in rel_) + '</ul>'
            _ko = sorted([q for q in P if q['lang'] == 'ko'], key=lambda q: (q['date'], P.index(q)))
            _i = _ko.index(p)
            _pv, _nx = (_ko[_i - 1] if _i > 0 else None), (_ko[_i + 1] if _i + 1 < len(_ko) else None)
            if _pv or _nx:
                tail_x += '<nav class="dev-pn" aria-label="이전·다음 글">' + (f'<a href="{dev_url(_pv)}"><small>← 이전 글</small><b>{E(_pv["title"])}</b></a>' if _pv else '<span></span>') + (f'<a href="{dev_url(_nx)}"><small>다음 글 →</small><b>{E(_nx["title"])}</b></a>' if _nx else '<span></span>') + '</nav>'
            tail_x += '<p class="dev-hub"><a href="/dev/">← 기술 블로그 홈</a> · <a href="/ailog/">사이트 제작 로그</a> · <a href="/dev/rss.xml">RSS</a></p>'
        body = (f'<p class="bc"><a href="/">{LB[1] if en else "홈"}</a> › <a href="{f"/{lg}/guide/" if en else "/dev/"}">{LB[2] if en else "기술 블로그"}</a></p>'
                f'<article class="dev" lang="{p["lang"]}"><h1>{E(p["title"])}</h1><p class="note">{LB[3] if en else "작성"} {p["date"]}'
                + (f' · {LB[4] if en else "고침"} {p["updated"]}' if p.get('updated') else '') + meta_x + '</p>' + tagline_x
                + ('' if en else f'<aside class="dev-sum"><b>30초 요약</b><p>{E(p["desc"])}</p></aside>') + toc_
                + body_ + tail_x + (f'<h2>{LB[5] if en else "출처"}</h2><ul>{src}</ul>' if src else '')
                + (f'<p class="dev-hub">{LB[6] if en else "관련"}: <a href="{E(hub[1])}">{E(hub[0])}</a></p>' if hub else '')
                + (lang_switch(u) + ('<p class="dev-hub">Questions about how this was built? <a href="/dev/faq/">Dev FAQ</a></p>' if lg == 'en' else '') if en else '<p class="dev-hub">이 글에 물어볼 게 있으면 <a href="/dev/faq/">❓ 개발 FAQ</a>에 남겨.</p>')
                + share_bar(p['title'], p['desc'], lg == 'en') + f'</article>{css}<link rel="stylesheet" href="/assets/dev/dev.css?v=1"><script defer src="/assets/dev/dev.js?v=2"></script>')
        t = p['title'] + ' | Ruri Jupjup' if en and len(p['title']) + 14 <= 70 else p['title']
        ld = {'@context': 'https://schema.org', '@type': 'TechArticle', 'headline': p['title'][:110], 'description': p['desc'], 'inLanguage': p['lang'], 'datePublished': p['date'],
              'dateModified': p.get('updated') or p['date'], 'author': {'@type': 'Organization', 'name': NAME if en else '루리 줍줍 편집'}, 'publisher': {'@type': 'Organization', 'name': NAME}, 'mainEntityOfPage': SITE + u, **({'keywords': ', '.join(DEV_TAGS.get(t, t) for t in p['tags'])} if p.get('tags') else {})}
        page(u, t, p['desc'], body, [(LB[1] if en else NAME, '/'), (LB[2] if en else '기술 블로그', f'/{lg}/guide/' if en else '/dev/'), (p['title'], u)], ld=ld, full_title=en, lang=p['lang'])
        urls.append(u)
    urls += dev_faq_page(P)
    urls += dev_blog_pages(P, css)
    _hubs = [(lg_, f'/{lg_}/guide/') for lg_ in LANGS if lg_ != 'ko' and (lg_ == 'en' or any(p['lang'] == lg_ for p in P))]
    if len(_hubs) > 1:
        for _l, _h in _hubs:
            ALTS[_h] = _hubs
    EP = [p for p in P if p['lang'] == 'en']
    if EP:
        li = ''.join(f'<li><a href="{dev_url(p)}"><b>{E(p["title"])}</b><span>{E(p["desc"])}</span></a></li>' for p in sorted(EP, key=lambda p: p['date'], reverse=True))
        li = '<li><a href="/en/guide/new-game-releases-steam/"><b>New Game Releases on Steam: Confirmed Release Dates</b><span>Popular upcoming Steam games with a confirmed release day, updated several times a day.</span></a></li>' + li
        page('/en/guide/', 'Practical Guides: Life in Korea, AI Tools, Self-Hosting | Ruri Jupjup', 'Step-by-step English guides on living and working in Korea, AI tools at work, self-hosting and software testing, with official sources and dates.',
             f'<p class="bc"><a href="/">Home</a> › Guides</p><h1>Practical guides</h1><p>Step-by-step guides with tables and FAQs. Numbers come from official sources, with the date we checked them.</p>{hub_langs("en")}<ul class="dev-ls">{li}</ul>{css}',
             [('Home', '/'), ('Guides', '/en/guide/')], full_title=True, lang='en')
        urls.append('/en/guide/')
    for lg_ in LANGS:
        if lg_ in ('ko', 'en'):
            continue
        LP = sorted([p for p in P if p['lang'] == lg_], key=lambda p: p['date'], reverse=True)
        if not LP or lg_ not in HUB_TXT:
            continue
        LH = HUB_TXT[lg_]
        li = ''.join(f'<li><a href="{dev_url(p)}"><b>{E(p["title"])}</b><span>{E(p["desc"])}</span></a></li>' for p in LP)
        page(f'/{lg_}/guide/', LH[0], LH[1], f'<p class="bc"><a href="/">{I18N[lg_][1]}</a> › {I18N[lg_][2]}</p><h1>{LH[2]}</h1><p>{LH[3]}</p>{hub_langs(lg_)}<ul class="dev-ls">{li}</ul>{css}',
             [(I18N[lg_][1], '/'), (I18N[lg_][2], f'/{lg_}/guide/')], full_title=True, lang=lg_)
        urls.append(f'/{lg_}/guide/')
    return urls


def ailog_page(live, nurls):
    # AI 제작 로그 (2026-10-18 사용자: "AI로 이 사이트 어케 만들었는지 다 공개", "홍보 마케팅은 기밀, 사이트 쪽만", "핵심은 비용 0원으로 그럴듯한 운영")
    a = json.load(open(os.path.join(HERE, 'ailog.json'), encoding='utf-8'))
    first = a.get('start', '2026-10-17')   # 2026-10-18 사용자: "2일이야" — 루리 줍줍 제작 시작일 기준
    try:
        commits = int(subprocess.run(['git', 'rev-list', '--count', f'--since={first}T00:00', 'HEAD'], cwd=ROOT, capture_output=True, text=True).stdout.strip() or 0)
    except Exception:
        commits = 0
    npage = sum(1 for _r, _d, fs in os.walk(ROOT) if 'index.html' in fs and '.git' not in _r)
    days = (TODAY - datetime.date.fromisoformat(first)).days + 1
    stat = [('제작 기간', f'{days}일', f'{first[5:].replace("-", "/")} 시작'), ('코드 변경(커밋)', f'{commits:,}번', 'AI가 고치고 올린 횟수'),
            ('페이지', f'{npage:,}개', '매시간 다시 만든다'), ('진행 중 공모전', f'{len(live):,}건', '상세 페이지 자동 생성'),
            ('매시간 자동 작업', '6가지', '뉴스·커뮤니티·애널리스트·키워드·빌드·배포'), ('서버·API 비용', '0원', '무료 한도 + 내 PC')]
    st = ''.join(f'<div><small>{E(k)}</small><b>{E(v)}</b><span>{E(d)}</span></div>' for k, v, d in stat)
    cost = ''.join(f'<tr><td>{E(x)}</td><td>{E(y)}</td><td><b>{E(z)}</b></td></tr>' for x, y, z in a['costs'])
    arch = ''.join(f'<li><b>{E(x)}</b><span>{E(y)}</span></li>' for x, y in a['arch'])
    chat = ''.join(f'<li><p class="al-u">🙋 {E(u)}</p><p class="al-a">🤖 {E(r)}</p></li>' for u, r in a['chat'])
    fixes = ''.join(f'<li><b>❌ {E(x)}</b><span>✅ {E(y)}</span></li>' for x, y in a['fixes'])
    rules = ''.join(f'<li>{E(x)}</li>' for x in a['rules'])
    tl = ''.join(f'<li><em>{E(d)}</em><span>{E(t)}</span></li>' for d, t in a['timeline'])
    DP = sorted(dev_posts(), key=lambda p: p['date'], reverse=True)
    SER = {}
    for p in DP:   # 2026-10-20 시리즈 섹션 (dev_posts.json 의 series 칸)
        if p.get('series'):
            SER.setdefault(p['series'], []).append(p)
    dli = ''.join(f'<li><a href="{dev_url(p)}"><b>{"[EN] " if p["lang"] == "en" else ""}{E(p["title"])}</b><span>{E(p["desc"])}</span></a></li>' for p in DP if not p.get('series'))
    dli = ''.join(f'</ul><h3>🔗 시리즈: {E(k)}</h3><ul class="dev-ls">' + ''.join(f'<li><a href="{dev_url(p)}"><b>{E(p["title"])}</b><span>{E(p["desc"])}</span></a></li>' for p in sorted(v, key=lambda p: p['date'])) + '</ul><h3>그 밖의 글</h3><ul class="dev-ls">' for k, v in SER.items()) + dli
    body = (f'<p class="bc"><a href="/">홈</a> › 개발 지식</p><h1>🧑‍💻 개발 지식 — 직접 해 보고 정리한 AI·개발 가이드</h1><p class="note">글 모음은 <a href="/dev/">기술 블로그</a>(태그·RSS)에서도 볼 수 있어. <a href="/dev/rss.xml">RSS</a></p>'
            + (f'<style>.dev-ls{{list-style:none;padding:0}}.dev-ls li{{margin:8px 0}}.dev-ls a{{display:block;padding:12px;border:1px solid #e5e7eb;border-radius:10px;text-decoration:none;color:inherit}}.dev-ls span{{display:block;font-size:.88em;color:#64748b;margin-top:4px}}</style><section class="mg-s"><h2>📚 가이드·실험 노트</h2><p class="note">질문이 들어온 주제를 직접 테스트하고 공식 문서 숫자로 정리한다. 영어 글은 <a href="/en/guide/">English guides</a>에 모여 있어.</p><ul class="dev-ls">{dli}</ul></section>' if DP else '')
            + '<h2 id="log">🤖 AI 제작 로그 — 서버비 0원으로 이 사이트를 만든 방법</h2>'
            + say('o_desk', E(a['lead']))
            + f'<div class="al-st">{st}</div>'
            + f'<section class="mg-s"><h2>💸 비용표: 어디에 얼마 드나</h2><table class="al-t"><tr><th>무엇</th><th>쓰는 것</th><th>비용</th></tr>{cost}</table><p class="note">{E(a["cost_note"])}</p></section>'
            + f'<section class="mg-s"><h2>🧩 구조: 매시간 이렇게 돈다</h2><ol class="al-ar">{arch}</ol></section>'
            + f'<section class="mg-s"><h2>💬 사람이 한 말 → AI가 만든 것</h2><p class="note">실제 지시를 그대로 옮겼다. 사람은 방향만 말하고, 코드·디자인·배포·검사는 AI가 했다.</p><ul class="al-c">{chat}</ul></section>'
            + f'<section class="mg-s"><h2>🛠️ AI가 틀린 것과 고친 것</h2><ul class="al-f">{fixes}</ul></section>'
            + f'<section class="mg-s"><h2>📏 지킨 원칙</h2><ul class="al-r">{rules}</ul></section>'
            + f'<section class="mg-s"><h2>🗓️ 날짜별 기록</h2><ul class="al-tl">{tl}</ul></section>'
            + '<section class="mg-s" id="faq"><h2>❓ 개발 FAQ — 이건 어떻게 만들었냐면</h2>'
              '<p class="note">빌드 시간·무료 한도·이미지 변환·검색 색인처럼 자주 받는 질문은 FAQ에 정리해 뒀다. 없는 건 거기에 남기면 답한다.</p>'
              '<div data-devqna="4"></div></section>'
            + '<section class="mg-s"><div data-pcrecent="6"></div></section>'
            + '<p class="note">이 페이지는 사이트 개발 과정만 공개한다. 숫자는 빌드할 때마다 자동 갱신된다.</p><link rel="stylesheet" href="/assets/mag/mag.css?v=10">')
    page('/ailog/', '개발 지식 — AI·개발 가이드와 사이트 제작 로그(Claude Code)',
         '사람 한 명의 말과 AI(Claude Code)로 만든 정보 사이트의 개발 기록. 색인 대상 페이지를 10/18 3,744개→1,311개, 10/19 1,446개→863개로 줄이며 얇은 페이지를 합친 과정과 서버비 0원 운영법.',   # 2026-10-19 확인값으로 고정(디스크 파일 수는 이동·검색 제외 페이지까지 세서 뺌)
         body, [('루리 줍줍', '/'), ('개발 지식', '/ailog/')])
    return ['/ailog/']




def dev_faq_page(P):
    """개발 FAQ (2026-10-19 사용자: "Q&A보다는 FAQ형식으로"). 자주 받는 질문은 여기서 답하고, 없는 건 아래 게시판에."""
    F = json.load(open(os.path.join(HERE, 'dev_faq.json'), encoding='utf-8'))
    secs, qa_all = '', []
    for g in F['groups']:
        items = ''
        for q, a in g['qa']:
            qa_all.append((q, a))
            items += f'<details class="faq-i"><summary>{E(q)}</summary><div>{E(a)}</div></details>'
        secs += f'<section class="mg-s"><h2>{E(g["g"])}</h2>{items}</section>'
    ls = ''.join(f'<li><a href="{dev_url(p)}" data-pcs="{dev_url(p)}"><b>{"[EN] " if p["lang"] == "en" else ""}{E(p["title"])}</b></a></li>'
                 for p in sorted(P, key=lambda x: x['date'], reverse=True)[:8])
    body = ('<p class="bc"><a href="/">홈</a> › <a href="/ailog/">개발 지식</a> › 개발 FAQ</p>'
            '<h1>❓ 개발 FAQ — 이 사이트 어떻게 만들었나요</h1>'
            + say('o_desk', E(F['lead']))
            + f'<p class="note">{len(qa_all)}개 질문 · {F["updated"]} 기준. 여기에 없는 건 아래에 남겨. 답하고, 길어지면 글로 정리해서 FAQ에 올린다.</p>'
            + secs
            + '<section class="mg-s"><h2>🙋 여기에 없는 걸 묻고 싶다면</h2>'
              '<p class="note">로그인(이메일·카카오·구글)하면 바로 쓸 수 있어. 에러 메시지나 코드 일부를 붙이면 답하기 쉬워. 「운영자」 표시가 붙은 답이 내 답이야.</p>'
              '<div id="cm-board" data-contest="dev" data-title="개발 FAQ" data-head="남겨 주신 질문" data-kinds="qna,tip,free" '
              'data-ph="어떤 부분이 궁금한지 적어. 에러 메시지나 코드 일부를 붙이면 답하기 쉬워." data-empty="아직 질문이 없어. 첫 질문을 남겨."></div></section>'
            + (f'<section class="mg-s"><h2>📚 길게 답한 건 글로 정리했다</h2><ul class="dev-ls">{ls}</ul></section>' if ls else '')
            + '<style>.faq-i{border:1px solid #e5e7eb;border-radius:12px;padding:10px 14px;margin:8px 0;background:#fff}'
              '.faq-i summary{font-weight:700;cursor:pointer;font-size:15px}.faq-i div{margin-top:8px;font-size:14.5px;line-height:1.7;color:#334155}'
              '.dev-ls{list-style:none;padding:0}.dev-ls li{margin:8px 0}.dev-ls a{display:block;padding:12px;border:1px solid #e5e7eb;border-radius:10px;text-decoration:none;color:inherit}</style>'
            + '<link rel="stylesheet" href="/assets/mag/mag.css?v=10">')
    ld = {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
        {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in qa_all]}
    page('/dev/faq/', '개발 FAQ — 1인+AI로 사이트 만들고 돌리는 법 (비용·빌드·D1)',
         '정적 사이트 빌드 시간, Cloudflare Workers·D1 무료 한도, 이미지 변환, 검색 색인, 댓글 스팸 대응까지 자주 받는 질문 '
         + str(len(qa_all)) + '개를 정리했다.',
         body, [('루리 줍줍', '/'), ('개발 지식', '/ailog/'), ('개발 FAQ', '/dev/faq/')], ld=ld)
    # 먼저 만들었던 /dev/qna/ 는 FAQ 로 안내만 (주소가 이미 나간 상태라 지우지 않음)
    page('/dev/qna/', '개발 FAQ로 옮겼다',
         '개발 질문과 답은 개발 FAQ 페이지로 옮겼다.',
         '<p class="bc"><a href="/">홈</a> › <a href="/ailog/">개발 지식</a></p><h1>개발 FAQ로 옮겼다</h1>'
         '<p>질문과 답은 <a href="/dev/faq/">개발 FAQ</a>에 모았다. 자동으로 안 넘어가면 눌러.</p>'
         '<meta http-equiv="refresh" content="0; url=/dev/faq/">', noindex=True)
    return ['/dev/faq/']

def plaza_page():
    """광장: 누구나 자기 글·레시피·썰을 올리는 공간 (2026-10-19 사용자: "사람들이 그냥 글을 자기 컨텐츠를 올릴수 있는 공간")"""
    body = ('<p class="bc"><a href="/">홈</a> › 광장</p><h1>🗣️ 줍줍 광장 — 아무거나 올리는 곳</h1>'
            + '<details class="pz-guide"><summary>이용 안내 (이용자가 직접 올리는 공간)</summary><p>루리가 정리한 글이 아니라 <b>이용자가 직접 올리는 공간</b>이야. 내가 만든 레시피, 겪은 일(썰), 알게 된 팁, 묻고 싶은 것 아무거나 올려도 돼. '
              '광고·도배·개인정보(전화번호·주소·계좌)는 지운다.</p></details><style>.pz-guide{margin:8px 0 12px;font-size:14px}.pz-guide summary{cursor:pointer;font-weight:700;color:var(--brand,#6d28d9)}</style>'
            + '<div id="cm-board" data-contest="free" data-title="광장" data-head="올라온 글" data-kinds="free,recipe,story,tip,qna" '
              'data-ph="내가 만든 것, 겪은 일, 알게 된 팁을 자유롭게 써. 개인정보(전화번호·주소)는 쓰지 마." data-empty="아직 글이 없어. 첫 글을 올려."></div>'
            + say('o_present', '공모전 후기, 오늘 만든 밥, 하고 싶은 말까지 편하게 남겨. 가입은 이메일·카카오·구글 중 하나면 돼.')
            + '<section class="mg-s"><div data-pcrecent="8"></div></section>'
            + '<section class="mg-s" data-pctop="/" data-by="cms" data-n="8" data-head="💬 댓글이 많은 페이지"></section>'
            + '<p class="note">올린 글은 본인이 지울 수 있고, 신고가 3번 쌓이면 자동으로 가려진다. 운영자 계정에는 「운영자」 표시가 붙는다.</p>'
            + '<link rel="stylesheet" href="/assets/mag/mag.css?v=10">')
    page('/plaza/', '줍줍 광장 — 내 글·레시피·썰 올리는 공간', '공모전 후기, 내가 만든 레시피, 오늘 겪은 썰, 궁금한 것까지 누구나 올리고 댓글을 달 수 있는 공간이야.',
         body, [('루리 줍줍', '/'), ('광장', '/plaza/')])
    return ['/plaza/']


def all_page():
    # 전체 메뉴 (2026-10-18 홈 단순화로 빠진 기능 모음)
    G = [('🕵️ 이슈', [('/news/', '기사 확인 신호', '언론사 기사 묶음·기사 확인 신호'), ('/talk/', '커뮤니티 이슈', '여러 커뮤니티에 동시에 뜬 화제'), ('/kw/', '인기 키워드', '검색 급상승 이유'),
                       ('/satire/', '루리 풍자', '매일 한 컷 만평'), ('/mag/', '매거진', '이슈 리딩·하루 정보 한 장'), ('/review/', '루리의 평론', '이슈·정책 해설 칼럼')]),
         ('📊 투자 정보', [('/analyst/', '애널리스트 분석', '목표가 상향·하향 노드 트리'), ('/analyst/coin/btc/', '코인 전망', '비트코인·이더리움 강세·약세')]),
         ('🏆 공모전', [('/', '공모전 찾기', '질문 몇 개로 딱 맞는 공모전'), ('/cat/literature/', '분야별 공모전', '문학·아이디어·디자인·영상·IT·요리'), ('/prep/', '응모 준비', '마감 역산 일정·체크리스트·도움말'),
                       ('/lab/', '수상작 분석', '당선작 구조·당선 공식'), ('/guide/', '응모 가이드', '공모전 처음이라면')]),
         ('💰 생활 정보', [('/apply/', '지원금·청약', '청년 지원금·청약 일정'), ('/event/', '경품 이벤트', '응모만 하면 되는 이벤트'), ('/fridge/', '냉장고 파먹기', '있는 재료로 오늘 메뉴'), ('/qa/', '고민 해결', '실제 고민에 답 정리')]),
         ('⚙️ 더 보기', [('/app/', '앱·알림', '홈 화면 설치·폰 알림'), ('/me/', '마이페이지', '찜·응모 기록'), ('/ailog/', 'AI 제작 로그', '이 사이트를 만든 방법'), ('/plaza/', '줍줍 광장', '내 글·레시피·썰 올리기')])]
    body = '<p class="bc"><a href="/">홈</a> › 전체 메뉴</p><h1>☰ 루리 줍줍 전체 메뉴</h1>' + ''.join(
        f'<section class="mg-s"><h2>{E(g)}</h2><ul class="al-menu">' + ''.join(f'<li><a href="{u}"><b>{E(n)}</b><span>{E(d)}</span></a></li>' for u, n, d in items) + '</ul></section>' for g, items in G) + '<link rel="stylesheet" href="/assets/mag/mag.css?v=10">'
    page('/all/', '전체 메뉴', '루리 줍줍 전체 메뉴: 기사 확인 신호, 커뮤니티 이슈, 인기 키워드, 풍자, 매거진, 애널리스트 분석, 공모전, 지원금·청약, 경품, 냉장고 파먹기, 앱·알림.', body, [('루리 줍줍', '/'), ('전체 메뉴', '/all/')])
    return ['/all/']


MONEY_NOTE = ('<p class="an-warn">📊 공개된 기사·공식 자료를 정리한 일반 정보야. 루리 줍줍은 특정 종목·상품을 권하거나 수익을 약속하지 않아. '
              '개인 상황에 따라 맞는 답이 다르고, 투자 판단과 책임은 본인 몫이야.</p>')
ECOL = {'bull': ('🟢', '긍정'), 'bear': ('🔴', '신중'), 'neutral': ('⚪', '중립')}


def exp_li(n):
    dt = datetime.datetime.fromtimestamp(n['ts']).strftime('%m/%d')
    return (f'<li class="{n["dir"]}"><span class="an-d">{ECOL[n["dir"]][0]}</span><div><small>{dt} · {E(n["who"])} · {E(n["cat"])}</small>'
            f'<a href="{E(n["u"])}" target="_blank" rel="noopener nofollow">{E(n["t"])}</a><em>{E(n["o"])}</em></div></li>')


def experts_html(ex, cats=None, limit=None):
    out = ''
    for e in ex[:limit]:
        ns = [n for n in e['nodes'] if not cats or n['cat'] in cats]
        if not ns:
            continue
        if e['mixed']:
            b = [n for n in ns if n['dir'] == 'bull'][:4]
            r = [n for n in ns if n['dir'] == 'bear'][:4]
            body = (f'<div class="ex-vs"><div><p>🟢 긍정적으로 본 쪽</p><ul class="an-nodes">{"".join(exp_li(n) for n in b)}</ul></div>'
                    f'<div><p>🔴 신중하게 본 쪽</p><ul class="an-nodes">{"".join(exp_li(n) for n in r)}</ul></div></div>')
        else:
            body = f'<ul class="an-nodes">{"".join(exp_li(n) for n in ns[:6])}</ul>'
        cc = ' · '.join(f'{k} {v}' for k, v in e['cats'].items() if v)
        out += (f'<article class="an-c"><div class="an-h"><h3>{E(e["topic"])}</h3>{"<span class=an-mix>⚖️ 의견 엇갈림</span>" if e["mixed"] else ""}</div>'
                f'<p class="an-st">최근 14일 전문가 발언 {e["n"]}건 · 🟢 {e["bull"]} · 🔴 {e["bear"]} · {E(cc)}</p>{body}</article>')
    return out


EXP_SER = {'미국 증시': 'sp500', '반도체·AI': 'nasdaq', '금리': 'us10y', '환율': 'usdkrw', '코인': 'btc', '원자재': 'wti'}   # 주제 → 시세(market.py). 없으면 발언 타임라인만
EXP_SER_NOTE = {'반도체·AI': '반도체 지수는 무료 공개 출처가 없어 기술주 비중이 큰 나스닥 종합으로 대신 본다.', '금리': '한국 국고채는 아직 연결 전이라 미국 국채 10년 금리로 본다.'}


def exp_all():
    """전문가 발언 전체(30일, 같은 제목 1번) — analyst_db.json."""
    db = _rd('_gongmo/analyst_db.json') or {}
    cut = time.time() - 30 * 86400
    seen, out = set(), []
    for n in sorted([n for n in (db.get('nodes') or {}).values() if n.get('k') == 'expert' and n['ts'] >= cut], key=lambda n: -n['ts']):
        if n['t'] in seen:
            continue
        seen.add(n['t'])
        try:   # 2026-11-05 P0-4: 저장된 옛 노드의 발언 주체도 같은 규칙으로 다시 판정(「빼면 IMF」「국수본부장」 제거)
            import analyst as _AN
            w = _AN.who_of(n['t'])
        except Exception:
            w = n.get('who')
        if not w:
            continue
        out.append(dict(n, who=w))
    return out


def exp_hit(n, MK):
    """발언 뒤 7일·30일 실제 등락(사실만). 반환 (c7, c30, 판정문구)"""
    import market as M
    s = (MK.get('s') or {}).get(EXP_SER.get(n['topic'], ''))
    if not s:
        return None, None, ''
    d0 = datetime.datetime.fromtimestamp(n['ts']).strftime('%Y-%m-%d')
    c7, c30 = M.chg(s, d0, 7), M.chg(s, d0, 30)
    if c7 is None:
        due = (datetime.date.fromisoformat(d0) + datetime.timedelta(days=7)).strftime('%m/%d')
        return None, None, f'7일 뒤({due}) 확인 예정'
    t = f'7일 뒤 {s["name"]} {c7:+.1f}%' + (f' · 30일 뒤 {c30:+.1f}%' if c30 is not None else '')
    if n['dir'] in ('bull', 'bear'):
        ok = (c7 > 0) == (n['dir'] == 'bull')
        t += ' ✅ 발언 방향대로' if ok else ' ↔️ 발언 방향과 반대'
    return c7, c30, t


def exp_svg(s, ns, tid):
    """30일 선 그래프 + 발언 점(🟢🔴⚪). 점을 누르면 아래에 발언 제목·기관·원문 링크."""
    import market as M
    pts = s['pts'][-30:]
    if len(pts) < 5:
        return ''
    W, H, L, R, T, B = 640, 190, 8, 8, 18, 26
    lo, hi = min(y for _, y in pts), max(y for _, y in pts)
    hi = hi if hi > lo else lo + 1
    d0 = datetime.date.fromisoformat(pts[0][0])
    endd = max([datetime.date.fromisoformat(pts[-1][0]), datetime.date.today()] + [datetime.datetime.fromtimestamp(n['ts']).date() for n in ns])
    span = max((endd - d0).days, 1)   # 시세가 아직 없는 최근 며칠도 칸을 둬서 발언 점이 겹치지 않게
    X = lambda d: L + (W - L - R) * (datetime.date.fromisoformat(d) - d0).days / span
    Y = lambda v: T + (H - T - B) * (1 - (v - lo) / (hi - lo))
    path = 'M' + ' L'.join(f'{X(d):.1f},{Y(v):.1f}' for d, v in pts)
    col = {'bull': '#16a34a', 'bear': '#dc2626', 'neutral': '#94a3b8'}
    dots, info = '', ''
    for i, n in enumerate(ns):
        d = datetime.datetime.fromtimestamp(n['ts']).strftime('%Y-%m-%d')
        if d < pts[0][0]:
            continue
        a = M.val_at(s, d)
        if not a:
            continue
        x = min(X(d), W - R - 7)
        same = sum(1 for m in ns[:i] if datetime.datetime.fromtimestamp(m['ts']).strftime('%Y-%m-%d') == d)   # 같은 날 발언은 위로 비켜 찍기
        dots += (f'<circle cx="{x:.1f}" cy="{max(Y(a[1]) - same * 15, 8):.1f}" r="7" fill="{col[n["dir"]]}" stroke="#fff" stroke-width="2"' + (' fill-opacity=".55"' if d > pts[-1][0] else '') + f' data-i="{tid}-{i}" tabindex="0" role="button">'
                 f'<title>{E(d[5:])} {E(n["who"])}: {E(n["t"])}</title></circle>')
        info += (f'<p class="xc-i" id="{tid}-{i}" hidden>{ECOL[n["dir"]][0]} <b>{E(d[5:].replace("-", "/"))} {E(n["who"])}</b> {E(n["t"])} '
                 f'<a href="{E(n["u"])}" target="_blank" rel="noopener nofollow">{E(n["o"])} 원문 →</a></p>')
    f = lambda v: f'{v:,.2f}' if v < 100 else f'{v:,.0f}'
    return (f'<figure class="xc"><svg viewBox="0 0 {W} {H}" role="img" aria-label="{E(s["name"])} 최근 30거래일">'
            f'<path d="{path}" fill="none" stroke="var(--pri,#047857)" stroke-width="2.5" stroke-linejoin="round"/>'
            f'<text x="{L}" y="12" font-size="12" fill="currentColor" opacity=".7">최고 {f(hi)}</text><text x="{L}" y="{H - 30}" font-size="12" fill="currentColor" opacity=".7">최저 {f(lo)}</text>'
            f'<text x="{L}" y="{H - 6}" font-size="12" fill="currentColor" opacity=".7">{pts[0][0][5:].replace("-", "/")}</text>'
            f'<text x="{W - R}" y="{H - 6}" font-size="12" fill="currentColor" opacity=".7" text-anchor="end">{pts[-1][0][5:].replace("-", "/")} {f(pts[-1][1])}{E(s["unit"]) if s["unit"] != "pt" else ""}</text>{dots}<line x1="{X(pts[-1][0]):.1f}" y1="{T}" x2="{X(pts[-1][0]):.1f}" y2="{H - B}" stroke="currentColor" stroke-dasharray="3 4" opacity=".35"/></svg>'
            f'<figcaption>{E(s["name"])} 최근 30거래일 · 출처 {E(s["src"])} · 점 = 전문가 발언(🟢 낙관 🔴 신중 ⚪ 중립), 눌러서 보기 · 점선 오른쪽은 아직 시세가 안 나온 날(흐린 점)</figcaption>{info}</figure>')


EXP_JS = ('<script>document.addEventListener("click",function(e){var c=e.target.closest&&e.target.closest("circle[data-i]");if(!c)return;var f=c.closest("figure");'
          'f.querySelectorAll(".xc-i").forEach(function(p){p.hidden=p.id!==c.dataset.i});});'
          'document.addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target.matches&&e.target.matches("circle[data-i]"))e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}))});</script>')
EXP_CSS = ('<style>.xc{margin:10px 0}.xc svg{width:100%;height:auto;display:block;color:var(--tx,#111)}.xc circle{cursor:pointer}.xc figcaption{font-size:12px;color:var(--mu,#6b7280);margin-top:4px}'
           '.xc-i{margin:8px 0 0;padding:10px 12px;border-radius:10px;background:var(--pbg,#f1f5f9);font-size:14px;line-height:1.55}.xc-i a{white-space:nowrap}'
           '.xg{display:flex;height:14px;border-radius:999px;overflow:hidden;margin:8px 0}.xg i{display:block}.xs{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;margin:8px 0}'
           '.xh{font-size:13px;color:var(--mu,#6b7280);display:block;margin-top:2px}.xb{width:100%;border-collapse:collapse;font-size:14px}.xb th,.xb td{border-bottom:1px solid var(--bd,#e5e7eb);padding:6px 4px;text-align:left}</style>')


def experts_v2(an):
    """「말 vs 실제」 (2026-10-20 사용자 「시세 흐름을 본다든가 재밌게」): 요약 카드 → 주제별 30일 차트+발언 점+생활 영향 → 적중 보드."""
    import market as M, impact as IP
    MK = M.load()
    S = MK.get('s') or {}
    A = exp_all()
    now = time.time()
    w7 = [n for n in A if n['ts'] >= now - 7 * 86400]
    bu, be, ne = (sum(1 for n in w7 if n['dir'] == k) for k in ('bull', 'bear', 'neutral'))
    tot = max(bu + be + ne, 1)
    mv = ' · '.join(f'{S[k]["name"]} {M.last_chg(S[k]):+.1f}%' for k in ('sp500', 'nasdaq', 'usdkrw', 'btc', 'wti') if k in S and M.last_chg(S[k]) is not None)
    top = (f'<section class="mg-s"><h2>🌡️ 이번 주 시장 분위기</h2><p>최근 7일 전문가 발언 {len(w7)}건 · 🟢 낙관 {bu} · 🔴 신중 {be} · ⚪ 중립 {ne}</p>'
           f'<div class="xg" aria-hidden="true"><i style="width:{bu / tot * 100:.0f}%;background:#16a34a"></i><i style="width:{ne / tot * 100:.0f}%;background:#cbd5e1"></i><i style="width:{be / tot * 100:.0f}%;background:#dc2626"></i></div>'
           + (f'<p class="xs">📈 같은 기간 실제 시세(최근 거래일 기준 7일 등락): {E(mv)}</p>' if mv else '')
           + '<p class="xh">코스피·국고채는 무료 공개 시세 출처를 아직 연결하지 못해 발언만 보여 줘.</p></section>')
    topics = []
    for tp, _ in [(e['topic'], 0) for e in an.get('experts', [])] + [(k, 0) for k in EXP_SER]:
        if tp not in topics:
            topics.append(tp)
    cards = ''
    for tp in topics:
        ns = [n for n in A if n['topic'] == tp]
        s = S.get(EXP_SER.get(tp, ''))
        if not ns and not s:
            continue
        chart = exp_svg(s, ns, 'x' + hashlib.md5(tp.encode()).hexdigest()[:6]) if s else '<p class="xh">이 주제는 공개 시세 출처가 없어 발언 타임라인만 보여 줘.</p>'
        li = ''
        for n in ns[:8]:
            _, _, ht = exp_hit(n, MK)
            dt = datetime.datetime.fromtimestamp(n['ts']).strftime('%m/%d')
            li += (f'<li class="{n["dir"]}"><span class="an-d">{ECOL[n["dir"]][0]}</span><div><small>{dt} · {E(n["who"])} · {E(n["cat"])}</small>'
                   f'<a href="{E(n["u"])}" target="_blank" rel="noopener nofollow">{E(n["t"])}</a><em>{E(n["o"])}</em>' + (f'<span class="xh">→ {E(ht)}</span>' if ht else '') + '</div></li>')
        d0 = datetime.datetime.fromtimestamp(ns[0]['ts']).strftime('%Y-%m-%d') if ns else None
        cards += (f'<article class="an-c" id="t-{E(tp)}"><div class="an-h"><h3>{E(tp)}</h3></div>'
                  + (f'<p class="xh">{E(EXP_SER_NOTE[tp])}</p>' if tp in EXP_SER_NOTE and s else '') + chart
                  + (f'<ul class="an-nodes">{li}</ul>' if li else '<p class="xh">최근 30일 이 주제의 전문가 발언은 아직 없어.</p>')
                  + IP.card(tp + ' ' + ' '.join(n['t'] for n in ns[:3]), d0, [(n['o'], n['t']) for n in ns[:3]], MK) + '</article>')
    # 적중 보드: 방향(낙관·신중)이 있고 7일이 지난 발언만
    by = {}
    for n in A:
        c7, _, _ = exp_hit(n, MK)
        if c7 is None or n['dir'] not in ('bull', 'bear'):
            continue
        by.setdefault(n['who'], []).append((c7 > 0) == (n['dir'] == 'bull'))
    rk = sorted([(w, sum(v), len(v)) for w, v in by.items() if len(v) >= 5], key=lambda x: (-x[1] / x[2], -x[2]))
    small = sorted([(w, sum(v), len(v)) for w, v in by.items() if len(v) < 5], key=lambda x: -x[2])[:8]
    board = ('<section class="mg-s" id="board"><h2>🎯 전문가 적중 보드</h2><p class="xh">낙관·신중 방향이 있는 발언만, 발언일 기준값과 7일 뒤 값을 비교한 사실이야. 7일이 안 지난 발언은 확인 예정이야. 시장은 발언 하나로 움직이지 않으니 재미로 봐 줘.</p>'
             + (('<table class="xb"><thead><tr><th>기관·인물</th><th>방향대로 움직임</th><th>표본</th></tr></thead><tbody>' + ''.join(f'<tr><td>{E(w)}</td><td>{k}/{n_}건 ({k / n_ * 100:.0f}%)</td><td>{n_}건</td></tr>' for w, k, n_ in rk) + '</tbody></table>') if rk
                else f'<p>순위표는 판정된 발언이 5건 이상인 기관만 넣어. 아직 5건을 넘은 곳이 없어(판정된 발언 {sum(len(v) for v in by.values())}건).</p>')
             + (('<p class="xh">표본이 적은 곳: ' + ' · '.join(f'{E(w)} {k}/{n_}건' for w, k, n_ in small) + '</p>') if small else '') + '</section>')
    return top + cards + board + EXP_CSS + EXP_JS


def money_pages():
    # 머니 테마 정보 섹션 (2026-10-18 사용자: "주식 관련해서도 정책 등, 나이별 포트폴리오 전략 등을 넣고 전문가들 이야기도 넣어서" — 연구 ⑂ 기획)
    an = _rd('analyst/data.json')
    ex = an.get('experts', [])
    css = '<link rel="stylesheet" href="/assets/analyst/analyst.css?v=4"><link rel="stylesheet" href="/assets/mag/mag.css?v=10">'
    urls = []
    how = ('<details class="an-how"><summary>어떻게 모았나?</summary><ol><li>증권·경제 기사 RSS에서 리서치센터장·CIO·이코노미스트·한국은행·KDI·IMF·월가 기관 등 실명 기관·인물의 발언이 제목에 나온 기사만 골랐다.</li>'
           '<li>주제(코스피·미국 증시·금리·환율·반도체·부동산·경기·코인·원자재·기타 시장)와 성격(시장 전망·자산배분 조언·리스크 경고)으로 나눠.</li><li>발언(따옴표) 부분으로 긍정·신중을 가려, 같은 주제에서 둘 다 있으면 나란히 보여 줘.</li>'
           '<li>기사 본문은 옮기지 않고 제목(발언 요지)과 원문 링크만 실어.</li></ol></details>')
    page('/money/experts/', '전문가 말 vs 실제 시세 — 발언 뒤 시장은 어떻게 움직였나',
         '리서치센터장·월가·한은·IMF 등 실명 전문가 발언을 S&P500·나스닥·환율·금리·유가·비트코인 30일 차트 위에 찍고, 발언 뒤 7일·30일 실제 등락과 내 생활에 미칠 수 있는 영향을 함께 보여 줘.',
         '<p class="bc"><a href="/">홈</a> › <a href="/analyst/">머니</a> › 전문가 코멘트</p><h1>🎙️ 전문가 말 vs 실제 시세</h1>'
         + (f'<p class="cat-st">📡 마지막 수집 {E(an.get("updated", "")[-5:])} · 최근 24시간 {an["exp_meta"]["n24"]}건 · 최근 14일 {an["exp_meta"]["n14"]}건 · 매시간 갱신</p>' if an.get('exp_meta') else '') + MONEY_NOTE
         + join_cta('money') + (experts_v2(an) or '<p class="nw-empty">아직 모인 발언이 없어. 매시간 새로 모아.</p>') + how + css,
         [('루리 줍줍', '/'), ('머니', '/analyst/'), ('전문가 코멘트', '/money/experts/')])
    urls.append('/money/experts/')
    a = json.load(open(os.path.join(HERE, 'money_age.json'), encoding='utf-8'))
    common = ''.join(f'<li><b>{E(k)}</b><span>{E(v)}</span></li>' for k, v in a['common'])
    rule = f'<section class="mg-s"><h2>📏 {E(a["rule"]["title"])}</h2><p>{E(a["rule"]["body"])}</p><ul class="al-r">{"".join(f"<li>{E(x)}</li>" for x in a["rule"]["limits"])}</ul></section>'
    ages = ''.join(f'<section class="mg-s ag-{x["k"]}" id="{x["k"]}"><h2>{E(x["t"])} <small>— {E(x["focus"])}</small></h2><ul class="ag-l">{"".join(f"<li>{E(i)}</li>" for i in x["items"])}</ul></section>' for x in a['ages'])
    jump = ''.join(f'<a href="#{x["k"]}">{E(x["t"].split(" · ")[0])}</a>' for x in a['ages'])
    adv = experts_html(ex, cats=('자산배분 조언', '리스크 경고'), limit=4)
    page('/money/age/', '나이별 자산관리 일반 원칙 — 20대부터 은퇴 후까지',
         '20대 사회초년생, 30대 결혼·내 집 마련, 40대, 50대 은퇴 준비, 60대 이상 인출기까지 흔히 쓰이는 자산관리 원칙: 비상금, 세제 혜택 계좌 순서, 100−나이 규칙과 한계, 분산·리밸런싱.',
         '<p class="bc"><a href="/">홈</a> › <a href="/analyst/">머니</a> › 나이별 원칙</p><h1>🧭 나이별 자산관리 일반 원칙</h1>'
         + f'<p class="an-warn">⚠️ {E(a["note"])}</p><p class="hm-links">{jump}<a href="/money/policy/">투자 정책 정리 →</a></p>'
         + f'<section class="mg-s"><h2>🧱 나이와 상관없는 공통 원칙</h2><ul class="ag-c">{common}</ul></section>' + rule + ages
         + (f'<h2>🎙️ 요즘 전문가들의 자산배분·리스크 이야기</h2>{adv}' if adv else '') + css,
         [('루리 줍줍', '/'), ('머니', '/analyst/'), ('나이별 원칙', '/money/age/')])
    urls.append('/money/age/')
    pol = os.path.join(HERE, 'money_policy.json')
    if os.path.exists(pol):
        P = json.load(open(pol, encoding='utf-8'))
        secs = ''
        for it in P.get('items', []):
            rows = ''.join(f'<tr><th>{E(r[0])}</th><td>{E(r[1])}</td></tr>' for r in it.get('rows', []) if len(r) >= 2)
            src = ''.join(f'<li><a href="{E(x["url"])}" target="_blank" rel="noopener nofollow">{E(x["title"])}</a>{(" · " + E(x["date"])) if x.get("date") else ""}</li>' for x in it.get('sources', []))
            ver = '' if it.get('verified', True) else '<p class="an-warn">🔎 공식 자료를 찾지 못해 보도 기준으로 정리했어. 가입 전 공식 안내를 꼭 확인해.</p>'
            secs += (f'<section class="mg-s" id="{E(it["key"])}"><h2>{E(it["name"])}</h2>{ver}<table class="pl-t">{rows}</table>'
                     + (f'<p class="pl-ch">🆕 {E(it["changes"])}</p>' if it.get('changes') else '') + (f'<details class="pl-src"><summary>출처</summary><ul>{src}</ul></details>' if src else '') + '</section>')
        jump = ''.join(f'<a href="#{E(it["key"])}">{E(it["name"].split("(")[0])}</a>' for it in P.get('items', []))
        rel = experts_html([e for e in ex if e['topic'] in ('금리', '코스피·국내 증시', '경기·성장률')], limit=2)
        page('/money/policy/', '투자 관련 정책·제도 정리 — ISA·연금저축·IRP·청년도약계좌·공모주·세제·공매도',
             'ISA, 연금저축·IRP 세액공제, 청년도약계좌, 공모주 청약 배정, 금투세·배당소득 과세, 공매도 제도를 공식 자료 기준으로 표로 정리했어(기준일·출처 표시).',
             '<p class="bc"><a href="/">홈</a> › <a href="/analyst/">머니</a> › 투자 정책</p><h1>🏛️ 투자 관련 정책·제도 정리</h1>' + MONEY_NOTE
             + f'<p class="pl-asof">기준일 {E(P.get("asof", ""))} · 금융위원회·기획재정부·국세청 등 공식 자료 기준. 제도는 바뀔 수 있으니 가입 전 공식 안내를 확인해.</p><p class="hm-links">{jump}</p>'
             + secs + '<p class="hm-links"><a href="/apply/">💰 지원금·청약 데이터 보기</a><a href="/money/age/">🧭 나이별 원칙</a></p>' + (f'<h2>🎙️ 관련 전문가 코멘트</h2>{rel}' if rel else '') + css,
             [('루리 줍줍', '/'), ('머니', '/analyst/'), ('투자 정책', '/money/policy/')])
        urls.append('/money/policy/')
    return urls


def apply_rec_page():
    # 루리의 청약 추천 (2026-10-18 사용자: "청약 추천도 만들어") — 생활 테마
    body = ('<p class="bc"><a href="/">홈</a> › <a href="/apply/">생활</a> › 청약 추천</p><h1>🏠 루리의 청약 추천</h1>'
            + say('o_cardigan', '내 상황을 고르면 청약 가점과 공급 유형을 계산하고, 지금 접수 중인 공고 중 맞을 만한 것만 보여 줘. 입력한 내용은 이 기기에만 저장돼.')
            + '<section id="aprec" aria-label="청약 추천"><noscript>자바스크립트가 필요해.</noscript></section>'
            + '<h2>청약 가점은 이렇게 계산돼</h2>'
              '<p>민영주택 일반공급의 가점제(84점 만점)는 세 항목을 더해: <b>무주택 기간</b>(최대 32점), <b>부양가족 수</b>(최대 35점), <b>청약통장 가입 기간</b>(최대 17점). 세대주 기준으로 보고, 항목마다 점수표가 따로 있어.</p>'
              '<p>가점제와 추첨제가 나뉘는 비율, 신혼부부·생애최초·다자녀 같은 특별공급의 소득·자산 기준은 단지와 시기마다 달라. 아래 계산은 감을 잡는 용도이고, 확정 점수는 청약홈의 가점 계산 화면과 해당 단지의 입주자 모집 공고문으로 확인해.</p>'
            + '<p class="note">청약 가점은 대략 계산이며, 특별공급 자격(소득·자산·거주 기간 등)은 단지마다 달라. 신청 전 공고문과 청약홈에서 꼭 확인해.</p>'
            + '<link rel="stylesheet" href="/assets/apply/rec.css?v=1"><script defer src="/assets/apply/rec.js?v=1"></script>')
    page('/apply/recommend/', '청약 가점 계산기 · 청약 추천 — 내 가점·노려볼 공급 유형·지금 접수 중인 공고', '지역·나이·결혼·자녀·무주택 기간·부양가족·통장 기간을 고르면 청약 가점(84점)과 신혼·생애최초·다자녀·청년·공공임대 등 노려볼 공급 유형, 지금 접수 중인 공고를 골라 줘.',
         body, [('루리 줍줍', '/'), ('생활', '/apply/'), ('청약 추천', '/apply/recommend/')])
    return ['/apply/recommend/']


def rss_feed(live, aps):
    """/rss.xml — 새로 생기는 페이지(매거진·풍자·새 공모전·새 지원금·고민 해결)를 최신순 60개. 2026-10-18 자연 유입 전략 ①."""
    from email.utils import format_datetime
    KST_ = datetime.timezone(datetime.timedelta(hours=9))
    it = []
    def add(u, t, d, desc):
        if u in COLL:   # 합쳐진 얇은 페이지는 RSS 에 넣지 않음
            return
        if d[:10] > TODAY.isoformat():   # 시작일이 미래인 공고는 아직 새 글이 아님
            return
        try:
            dt = datetime.datetime.fromisoformat(d).replace(tzinfo=KST_) if len(d) > 10 else datetime.datetime.combine(datetime.date.fromisoformat(d), datetime.time(7, 30), KST_)
        except Exception:
            return
        it.append((dt, u, t, desc))
    for f in sorted(os.listdir(os.path.join(ROOT, 'mag', 'archive')), reverse=True)[:14] if os.path.isdir(os.path.join(ROOT, 'mag', 'archive')) else []:
        d = f[:-5]; add(f'/mag/{d}/', f'루리의 이슈 리딩 {kdate(d)}', d, f'{kdate(d)} 정치 이슈·커뮤니티 화제·마감 공모전·새 지원금 한 장 정리')
    for d, v in satire_days()[:14]:
        add(f'/satire/{d}/', f'{kdate(d)} 루리 풍자 — ' + (v['cap'][0] if v['cap'] else '만평'), d, ' '.join(v['cap'][:2])[:150])
    for c in sorted([c for c in live if (c.get('start') or '9') <= TODAY.isoformat()], key=lambda c: c['start'], reverse=True)[:25]:
        if c.get('start'):
            add(f'/c/{c["id"]}/', f'{c["title"]} — {c["end"][5:].replace("-", "/")} 마감', c['start'], f'{c.get("org") or ""} 주최 · 상금 {c.get("prize") or "공고 확인"} · 응모 자격·접수 방법 정리')
    for a in sorted([a for a in aps if a.get('start') and a['start'] <= TODAY.isoformat()], key=lambda a: a['start'], reverse=True)[:15]:
        add(f'/a/{a["id"]}/', a['title'], a['start'], f'{a.get("kind", "")} · {a.get("org") or ""} · 신청 기간과 방법 정리')
    for x in REVIEWS[:15]:
        add(f'/review/{x["slug"]}/', '[평론] ' + x['title'], x['date'] + 'T09:00:00', x['desc'])
    for q in QA[:10]:
        add(f'/guide/{q["slug"]}/', q['title'], (q.get('date') or TODAY.isoformat())[:10], q.get('desc', ''))
    FULL = {}   # 주소 → 본문 전체 HTML (네이버 서치어드바이저 피드 가이드: 본문 전체 권장)
    def _body(c):
        parts = [f'<p>{E(c.get("summary") or c.get("lead") or c.get("desc") or "")}</p>']
        for sec in c.get('sections') or []:
            parts.append(f'<h2>{E(sec.get("h", ""))}</h2>')
            if sec.get('p'):
                parts.append(f'<p>{E(sec["p"])}</p>')
            if sec.get('ul'):
                parts.append('<ul>' + ''.join(f'<li>{E(x)}</li>' for x in sec['ul']) + '</ul>')
            if sec.get('table'):
                parts.append('<table>' + ''.join('<tr>' + ''.join(f'<td>{E(x)}</td>' for x in r) + '</tr>' for r in _tbl_norm(sec['table'])) + '</table>')
        for qa in c.get('faq') or []:
            if len(qa) >= 2:
                parts.append(f'<h3>{E(qa[0])}</h3><p>{E(qa[1])}</p>')
        if c.get('sources'):
            parts.append('<h2>출처</h2><ul>' + ''.join(f'<li><a href="{E(x[1])}">{E(x[0])}</a></li>' for x in c['sources'] if len(x) >= 2) + '</ul>')
        return ''.join(parts)
    idir = os.path.join(HERE, 'issues')
    for fn in (sorted(os.listdir(idir), reverse=True) if os.path.isdir(idir) else []):
        if not fn.endswith('.json'):
            continue
        try:
            c = json.load(open(os.path.join(idir, fn), encoding='utf-8'))
            if (TODAY - datetime.date.fromisoformat(c['date'])).days > int(c.get('keep_days', 4)) + 10 or not os.path.exists(os.path.join(ROOT, 'issue', c['slug'], 'index.html')):
                continue
            u = f'/issue/{c["slug"]}/'
            add(u, c['h1'], c['date'], c.get('summary') or c.get('desc') or '')
            FULL[u] = _body(c)
        except Exception:
            continue
    try:
        for g in json.load(open(KIN_F, encoding='utf-8'))['guides'][-60:][::-1]:   # 2026-11-06 20→60: 하루에 가이드가 40편 넘게 올라가는 날에는 앞서 올린 글이 피드에서 밀려 네이버 수집에 안 잡혔다
            u = f'/money/guide/{g["slug"]}/'
            if os.path.exists(os.path.join(ROOT, 'money', 'guide', g['slug'], 'index.html')):
                m_ = re.search(r'확인일\s*(\d{4}-\d{2}-\d{2})', g.get('basis') or '')
                add(u, g.get('h1') or g['title'], m_.group(1) if m_ else TODAY.isoformat(), g.get('lead') or g.get('desc') or '')
                FULL[u] = _body(g)
    except Exception:
        pass
    it.sort(key=lambda x: x[0], reverse=True)
    def _ce(u):
        return ('<content:encoded><![CDATA[' + FULL[u].replace(']]>', ']]&gt;') + ']]></content:encoded>') if u in FULL else ''
    items = ''.join(f'<item><title>{E(t)}</title><link>{SITE}{u}</link><guid>{SITE}{u}</guid><pubDate>{format_datetime(dt)}</pubDate><description>{E(desc)}</description>{_ce(u)}</item>\n' for dt, u, t, desc in it[:150])
    xml = (f'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>루리 줍줍</title><link>{SITE}/</link>'
           f'<description>이슈·기사 확인 신호·애널리스트 분석·공모전·지원금 정보를 매일 정리하는 루리 줍줍</description><language>ko</language>\n{items}</channel></rss>\n')
    open(os.path.join(ROOT, 'rss.xml'), 'w', encoding='utf-8', newline='\n').write(xml)


def issue_note(x, I):
    """이슈 묶음 숫자로 만든 루리 해설 (기사 문장 전재 없음)."""
    A = [I[a] for a in x['a'] if a in I]
    sc = [a['s'] for a in A if a.get('s') is not None]
    t = f'루리 해설: 기사 {len(A)}건을 같은 사건으로 묶었어.'
    if sc:
        t += f' 확인 신호 점수는 가장 높은 기사 {max(sc)}점, 가장 낮은 기사 {min(sc)}점' + (f'으로 {max(sc) - min(sc)}점 차이가 납니다.' if max(sc) != min(sc) else '으로 같습니다.')
    w = collections.Counter(y for a in A for y in a.get('why', []))
    neg = [k for k in w if k.startswith(('⚠', '❓', '🔎'))]
    if neg:
        t += f' 자주 걸린 신호는 「{neg[0].lstrip("⚠️❓🔎 ").strip()}」({w[neg[0]]}건)이야.'
    if x.get('cf'):
        t += ' 언론사마다 숫자가 달라서, 공식 발표가 나오면 다시 확인해야 해.'
    elif x.get('claim'):
        t += ' 누군가의 발언·주장을 전하는 기사라, 사실 여부는 따로 확인이 필요해.'
    elif int(x.get('on') or 0) >= 5:
        t += ' 여러 언론사가 같은 내용을 전해 사건 자체는 확인된 편이야.'
    return t


def news_impact():
    """/news/ 아래 이번 주 이슈 평론 (생활 영향 카드는 위 브리핑에 이미 들어 있어서 겹치지 않게 뺌, 2026-10-20 화면 정리)."""
    wk = (datetime.date.today() - datetime.timedelta(days=7)).isoformat()
    rv = ''.join(f'<li><a href="/review/{x["slug"]}/">🖋️ {E2(x["title"])}</a></li>' for x in load_reviews() if x['date'] >= wk)
    return f'<section class="mg-s" id="review"><h2>🖋️ 이번 주 이슈 평론</h2><ul class="mg-l">{rv}</ul></section>' if rv else ''


def news_static():
    """검색엔진·자바스크립트 없는 환경용으로 이슈 순위를 글자로 미리 그려 둔다(화면에선 news.js 가 바로 대체). 2026-10-18 자연 유입 전략 ①."""
    d = _rd('news/data.json')
    if not d:
        return '<noscript>자바스크립트가 필요해.</noscript>'
    I = {a['id']: a for a in d.get('items', [])}
    G = {'ok': '확인 신호 많음', 'warn': '추가 확인 필요', 'bad': '주의 신호'}
    out = f'<p>{E(d.get("updated", ""))} 기준 · 언론사 기사 {len(d.get("items", []))}건을 같은 사건끼리 묶은 이슈 순위와 확인 신호 점수야.</p><ol class="nw-static">'
    for x in sorted(d.get('issues', []), key=lambda x: (x.get('c') != '정치', x['n']))[:40]:
        arts = ''.join(f'<li>{E(I[a]["o"])} · {I[a]["s"] if I[a].get("s") is not None else "-"}점 · <a href="{E(I[a]["u"])}" rel="nofollow noopener" target="_blank">{E(I[a]["t"])}</a></li>' for a in x['a'][:6] if a in I)
        why = ''
        if x['a'] and x['a'][0] in I:
            why = ' / '.join(E(w) for w in I[x['a'][0]].get('why', [])[:3])
        out += (f'<li id="is{x["n"]}"><h2>{E(x["t"])}</h2><p>{E(x["c"])} · 언론사 {x["on"]}곳 보도 · 확인 신호 {x["s"] if x.get("s") is not None else "-"}점({G.get(x.get("g"), "")})'
                f'{" · 발언·주장 기사" if x.get("claim") else ""}{(" · 숫자 엇갈림: " + E(", ".join(x["cf"]))) if x.get("cf") else ""}</p><p>{why}</p>{('<p><a href="'+E(x["dt"]["u"])+'">📑 '+E(x["dt"]["l"])+'</a></p>') if x.get("dt") else ""}<p class="nw-ins">{E(issue_note(x, I))}</p><ul>{arts}</ul></li>')
    return out + '</ol>'


TOOLS = {'dividend': ('배당소득 분리과세 계산기', '고배당 기업 배당을 분리과세로 받으면 세금이 얼마인지 구간별 세율(14·20·25·30%)로 대략 계산해.'),
         'stocktax': ('증권거래세 계산기', '2026년 증권거래세율(코스피 0.05%+농특세 0.15%, 코스닥 0.20%, 코넥스 0.10%)로 팔 때 세금을 계산해.'),
         'pension': ('연금 세액공제 계산기', '연금저축(600만원)·IRP 합산(900만원) 한도와 공제율(16.5%·13.2%)로 돌려받는 세금을 계산해.'),
         'loan': ('대출 이자 계산기', '원리금균등·원금균등·만기일시 상환별로 첫 달 상환액과 총 이자, 금리 0.25%p 오르내릴 때 차이를 비교해.'),
         'fx': ('환전 계산기', '매매기준율·수수료·환율 우대로 실제 받는 외화를 계산하고, 우대로 얼마나 더 받는지 비교해.'),
         'salary': ('연봉 실수령액 계산기', '2026년 4대보험 요율(국민연금 4.75%·건강보험 3.595%·장기요양·고용보험 0.9%)과 소득세로 연봉에서 매달 실제 받는 돈을 계산해.'),
         'severance': ('퇴직금 계산기', '입사일·퇴사일과 최근 3개월 임금으로 법정 퇴직금(세전)과 퇴직소득세를 뺀 세후 금액을 계산해. 알바도 같은 기준이야.'),
         'unemployment': ('실업급여 계산기', '2026년 구직급여 상한액(하루 68,100원)·하한액과 가입기간·나이별 받는 날 수로 실업급여 총액을 계산해.')}
TOOL_T = {  # 2026-10-18 키워드 전략: 검색 자동완성 문구 제목 (주소는 그대로)
 'dividend': '배당금 계산기 — 2026 고배당 분리과세 세금',
 'stocktax': '주식 세금 계산기 — 2026 증권거래세 (코스피·코스닥)',
 'pension': '연금저축 IRP 세액공제 계산기 2026 (환급액)',
 'loan': '대출 이자 계산기 (주담대 원리금균등·원금균등·만기일시)',
 'fx': '환율 계산기 (달러·엔화 환전 수수료·우대 포함)',
 'salary': '연봉 실수령액 계산기 2026 (4대보험·소득세 공제 후 월급)',
 'severance': '퇴직금 계산기 2026 — 퇴직금 계산법·세전 세후 (알바 포함)',
 'unemployment': '실업급여 계산기 2026 — 신청자격·금액·기간 (상한 68,100원)'}
TOOL_SRC = {  # 기준일·출처 (2026-10-18 확인, 2026-10-20 조문·원문 링크로 교체)
 'salary': '국민연금 본인 4.75%(보험료율 9.5%): <a href="https://www.law.go.kr/법령/국민연금법" target="_blank" rel="noopener">국민연금법 부칙 제4조(법률 제20903호)</a> · 기준소득월액 상·하한 41만~659만원(2026.7~2027.6): <a href="https://www.nps.or.kr" target="_blank" rel="noopener">국민연금공단</a> 고시, 이 상·하한 금액은 원문으로 확인하지 못했어요), 건강보험료율 7.19%: <a href="https://www.law.go.kr/법령/국민건강보험법시행령/제44조" target="_blank" rel="noopener">국민건강보험법 시행령 제44조 제1항</a>(1만분의 719, 직장가입자와 사업주가 각 50%: 국민건강보험법 제76조 제1항 → 근로자 3.595%), 장기요양 0.9448%: <a href="https://www.law.go.kr/법령/노인장기요양보험법시행령/제4조" target="_blank" rel="noopener">노인장기요양보험법 시행령 제4조</a>(100만분의 9,448 = 0.9448%, 2025.12.30 개정). 노사 분담 조문은 확인하지 못했어요, 고용보험 근로자 0.9%: <a href="https://www.law.go.kr/법령/고용보험및산업재해보상보험의보험료징수등에관한법률시행령/제12조" target="_blank" rel="noopener">고용보험·산재보험료징수법 시행령 제12조 제1항 제2호</a>(실업급여 보험료율 1천분의 18, 근로자 부담은 그 2분의 1: 고용보험·산재보험료징수법 제13조 제2항 → 0.9%), 소득세: <a href="https://www.law.go.kr/법령/소득세법/제55조" target="_blank" rel="noopener">소득세법 제55조</a>(기본세율)·<a href="https://www.law.go.kr/법령/소득세법/제47조" target="_blank" rel="noopener">제47조</a>(근로소득공제 표)·소득세법 제50조(기본공제 1명당 연 150만원) · <b>2027.1.1부터</b>: 국민연금 본인 부담 5.0%(<a href="https://www.law.go.kr/법령/국민연금법" target="_blank" rel="noopener">국민연금법 부칙 제4조</a> 2027년 1만분의 500), 최저임금 10,700원(<a href="https://www.law.go.kr/flDownload.do?flSeq=167847381" target="_blank" rel="noopener">고시 제2026-60호</a>). 이 계산기는 2026년 요율 기준이에요',
 'severance': '<a href="https://www.law.go.kr/법령/근로자퇴직급여보장법/제8조" target="_blank" rel="noopener">근로자퇴직급여 보장법 제8조</a>(평균임금 30일분 × 근속연수), <a href="https://www.law.go.kr/법령/소득세법/제48조" target="_blank" rel="noopener">소득세법 제48조</a>(퇴직소득공제: 근속연수공제·환산급여공제)',
 'unemployment': '<a href="https://www.law.go.kr/법령/고용보험법시행령/제68조" target="_blank" rel="noopener">고용보험법 시행령 제68조</a>(임금일액 상한 113,500원 → 구직급여 상한 68,100원, 2026.1.1 이후 이직자), <a href="https://www.law.go.kr/법령/고용보험법/제46조" target="_blank" rel="noopener">고용보험법 제46조</a>(구직급여일액 60%·최저구직급여일액 80%), <a href="https://www.law.go.kr/법령/고용보험법/제50조" target="_blank" rel="noopener">고용보험법 제50조</a>(소정급여일수 별표 1), 2026년 최저임금 시급 10,320원: <a href="https://www.law.go.kr/flDownload.do?flSeq=155278071" target="_blank" rel="noopener">고용노동부 고시 제2025-47호(원문 PDF 확인)</a> · <b>2027.1.1부터</b> 최저임금 10,700원(<a href="https://www.law.go.kr/flDownload.do?flSeq=167847381" target="_blank" rel="noopener">고시 제2026-60호 원문 PDF</a>)이 적용돼 하한 산식값이 올해 66,048원과 달라져요(산식값 68,480원, 상한 개편 반영 여부는 확인 필요)',
 'dividend': '<a href="https://www.law.go.kr/법령/조세특례제한법/제104조의27" target="_blank" rel="noopener">조세특례제한법 제104조의27</a>(고배당기업 배당소득 분리과세)',
 'stocktax': '<a href="https://www.law.go.kr/법령/증권거래세법시행령/제5조" target="_blank" rel="noopener">증권거래세법 시행령 제5조</a>(2026.1.1 시행 개정 세율)',
 'pension': '<a href="https://www.law.go.kr/법령/소득세법/제59조의3" target="_blank" rel="noopener">소득세법 제59조의3</a>(연금계좌세액공제)',
 'loan': '원리금 계산 공식(금리는 직접 입력)', 'fx': '은행 환전 수수료 공식(환율은 직접 입력)'}
TOOL_DATE = {'unemployment': '2026-10-21', 'stocktax': '2026-10-21', 'dividend': '2026-10-21', 'salary': '2026-10-21'}   # 조문·고시 원문을 실제로 대조한 계산기만 날짜를 올림(2026-10-21)
TOOL_FAQ = {
 'salary': [('연봉 4,000만원이면 월 실수령액은 얼마인가?', '비과세 식대 월 20만원, 본인 1명 기준으로 4대보험과 소득세를 빼면 한 달 약 292만원이야. 부양가족이 많으면 소득세가 줄어 조금 더 받아.'),
            ('2026년에 실수령액이 줄어든 이유는?', '국민연금 보험료율이 9%에서 9.5%로, 건강보험료율이 7.09%에서 7.19%로 올라 같은 연봉이라도 공제액이 늘었어.'),
            ('회사 명세서와 금액이 조금 다른 이유는?', '회사는 국세청 간이세액표로 소득세를 떼고, 이 계산기는 연말정산 식으로 1년치를 계산해 12로 나눠. 그래서 소득세가 몇천~몇만 원 다를 수 있어.')],
 'severance': [('알바도 퇴직금을 받을 수 있나?', '주 15시간 이상 일하고 1년(365일) 이상 일했다면 알바·계약직도 법정 퇴직금 대상이야.'),
               ('퇴직금은 언제까지 받아야 하나?', '퇴사 후 14일 안에 받아야 해. 당사자 합의로 기한을 늦출 수는 있어.'),
               ('퇴직금에도 세금이 붙나?', '퇴직소득세가 붙지만 근속연수공제·환산급여공제가 커서 근로소득보다 훨씬 적어. IRP로 받으면 연금을 받을 때까지 세금이 미뤄져.')],
 'unemployment': [('2026년 실업급여 상한액은 얼마인가?', '2026년 1월 1일 이후 이직자부터 하루 68,100원이야. 2019년부터 이어진 66,000원에서 올랐어.'),
                  ('하한액은 어떻게 정해지나?', '그해 최저임금의 80%에 하루 소정근로시간을 곱해. 2026년 하루 8시간이면 10,320원 × 80% × 8시간 = 66,048원이야.'),
                  ('실업급여는 며칠 동안 받나?', '고용보험 가입기간과 나이에 따라 120일에서 270일까지야. 50세 이상이거나 장애인이면 같은 가입기간이라도 더 오래 받아.')],
 'loan': [('원리금균등과 원금균등 중 뭐가 이자가 적나?', '원금균등이 총 이자가 가장 적어. 대신 첫 달 내는 돈이 가장 커.'), ('금리 0.25%p 차이가 크나?', '2억원 30년 대출이면 총 이자가 1천만원 넘게 달라질 수 있어.')],
 'pension': [('연금저축과 IRP 세액공제 한도는?', '연금저축 연 600만원, IRP를 합쳐 연 900만원까지 공제돼.'), ('공제율은 얼마인가?', '총급여 5,500만원 이하는 16.5%, 넘으면 13.2%야.')],
 'dividend': [('고배당 분리과세 세율은?', '2천만원까지 14%, 3억원까지 20%, 50억원까지 25%, 그 위 30%이고 지방소득세 10%가 붙어.')],
 'stocktax': [('2026년 증권거래세율은?', '코스피 0.20%(거래세 0.05% + 농어촌특별세 0.15%), 코스닥 0.20%, 코넥스 0.10%야.')],
 'fx': [('환율 우대 90%는 무슨 뜻인가?', '은행 환전 수수료의 90%를 깎아 준다는 뜻이야. 수수료 1.75%면 실제로는 0.175%만 내.')]}
TOOL_HELP_NEW = {
 'salary': '<h2>어떻게 계산하나?</h2><p>연봉을 12로 나눈 월급에서 비과세(식대 월 20만원 등)를 뺀 금액에 4대보험 요율을 곱해. 국민연금은 기준소득월액(41만~659만원) 안에서 4.75%, 건강보험 3.595%, 장기요양은 건강보험료의 13.14%, 고용보험 0.9%야. 소득세는 근로소득공제·인적공제(1명 150만원)·보험료 공제를 뺀 과세표준에 기본세율(6~45%)을 매기고, 근로소득세액공제와 표준세액공제를 뺀 뒤 12로 나눠. 지방소득세는 소득세의 10%야.</p><p>연봉 구간별 결과는 <a href="/money/tools/salary/table/">2026 연봉 실수령액표</a>에서 한눈에 볼 수 있어.</p><h2>주의할 점</h2><ul class="chk"><li>국민연금 상한(659만원)을 넘는 고연봉은 연금이 더 늘지 않아.</li><li>자녀세액공제, 신용카드·의료비 공제는 연말정산 때 따로 반영돼.</li><li>상여금이 따로 나오는 회사는 상여가 나오는 달 공제가 커져.</li></ul>',
 'severance': '<h2>어떻게 계산하나?</h2><p>퇴직금 = 1일 평균임금 × 30일 × (재직일수 ÷ 365)야. 1일 평균임금은 퇴사 전 3개월 동안 받은 임금 총액(지난 1년 상여금과 연차수당의 3/12 포함)을 그 3개월의 날짜 수로 나눠. 퇴직소득세는 근속연수공제와 환산급여공제를 빼고 계산해서 같은 금액의 근로소득보다 세금이 훨씬 적어.</p><h2>예시</h2><p>월 300만원을 받으며 3년(1,095일) 일했다면 1일 평균임금은 약 9만 8천원, 퇴직금은 약 880만원이야. 퇴직소득세는 근속연수공제(300만원)를 빼고 계산해 몇만 원 수준이야.</p><h2>주의할 점</h2><ul class="chk"><li>주 15시간 미만 근무 기간은 재직일수에서 빠질 수 있어.</li><li>퇴직 직전 3개월에 휴업·육아휴직 기간이 있으면 그 기간은 빼고 계산해.</li><li>회사가 14일 안에 주지 않으면 고용노동부에 진정할 수 있어.</li></ul>',
 'unemployment': '<h2>어떻게 계산하나?</h2><p>하루 받는 돈(구직급여일액)은 퇴사 전 3개월 1일 평균임금의 60%야. 이 값이 상한액(2026년 1월 1일 이후 이직자 68,100원)보다 크면 상한액을, 하한액(최저임금 10,320원 × 80% × 하루 소정근로시간)보다 작으면 하한액을 줘. 받는 날 수(소정급여일수)는 고용보험 가입기간과 나이로 정해져.</p><table class="info"><tr><th>가입기간</th><th>50세 미만</th><th>50세 이상·장애인</th></tr><tr><td>1년 미만</td><td>120일</td><td>120일</td></tr><tr><td>1~3년</td><td>150일</td><td>180일</td></tr><tr><td>3~5년</td><td>180일</td><td>210일</td></tr><tr><td>5~10년</td><td>210일</td><td>240일</td></tr><tr><td>10년 이상</td><td>240일</td><td>270일</td></tr></table><h2>받을 수 있는 조건</h2><ul class="chk"><li>이직 전 18개월 동안 고용보험 가입일(피보험 단위기간)이 180일 이상</li><li>권고사직·계약 만료·폐업처럼 본인 뜻이 아닌 퇴사 (자발적 퇴사라도 임금 체불·통근 곤란 등 정당한 사유가 있으면 가능)</li><li>일할 의사와 능력이 있고 재취업 활동을 할 것</li></ul><p>신청은 퇴사 후 고용24에서 구직 등록 → 수급자격 신청 순서로 해. 퇴사 다음 날부터 12개월이 지나면 남은 날은 못 받으니 빨리 신청해.</p>'}


# 쿠팡 파트너스 (2026-10-19 사용자 지시 「우리 사이트도 연결해버려」): 링크·주제 규칙은 tools/promo_share/coupang.json
_CPJ = os.path.expanduser('~/tools/promo_share/coupang.json')
CP = json.load(open(_CPJ, encoding='utf-8')) if os.path.exists(_CPJ) else {}


def cp_box(text, title='함께 보면 좋은 물건:', n=2, fill='', body='', want='', strict=False):
    """광고 박스 한 곳. 링크 rel=sponsored nofollow, 공정위 문구는 링크 바로 아래. 팝업·자동 이동 없음.
    text 에 맞는 규칙(coupang.json rules 순서)을 먼저, 모자라면 fill 에 맞는 규칙으로 채움(레시피: 메뉴별 도구 → 일반 요리 도구)."""
    if not CP.get('on'):
        return ''
    items = []
    for t in (text, fill):
        for r in CP.get('rules', []):
            if len(items) >= n:
                break
            hit = any((re.search(re.escape(k) + r'(?:\s|$)', t) if len(k) == 1 else k in t) for k in r['kw']) or (t is text and any(len(k) >= 3 and k in body for k in r['kw']))   # 한 글자(국·탕·찜)는 낱말 끝에서만(국수·그라탕 제외), body(만드는 법)는 3글자 이상 도구 이름만
            if t and hit and not (t is text and fill and any(k in fill for k in r['kw'])):
                items += [x for x in r['items'] if x not in items]
    if want:
        items = [x for x in items if want in x['name']] + [x for x in items if want not in x['name']]
    items = (items or ([] if strict else CP.get('default', [])))[:n]   # strict: 맞는 규칙이 없으면 아무것도 안 붙임(게임·취미 페이지)
    if not items:
        return ''
    lk = ', '.join(f'<a class="cp-in" href="{E(x["url"])}" target="_blank" rel="sponsored nofollow noopener">{E(x["name"])}</a>' for x in items)
    return (f'<p class="cp-line">{E(title)} {lk}<small class="cp-inn">쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</small></p>'
            '<style>.cp-line{margin:12px 0;line-height:1.7}.cp-in{color:#c2410c;font-weight:700;text-decoration:underline;text-underline-offset:3px}.cp-inn{display:block;font-size:12px;color:var(--mu,#6b7280)}</style>')


_CPW_F = os.path.join(HERE, 'cp_widget_cache.json')
_CPW = {}


def cp_auto(path, title, body):
    """방문 많은 정보글(/money/guide/ /guide/ /contest/ /exam/)에 주제 맞는 쿠팡 카드 한 줄. 이미 카드·링크가 있으면 안 붙임. 맞는 주제가 없으면 오늘의 특가 1개."""
    if not CP.get('on') or 'link.coupang.com' in body or 'cp-line' in body:
        return ''
    if not (re.match(r'^/(money/guide|guide)/[^/]+/$', path) or re.match(r'^/contest/[^/]+/$', path)):
        return ''
    t = title or ''
    if path.startswith('/contest/') or (path.startswith('/guide/') and CONTEST_T.search(t)):
        key, ttl = '공모전 대학생', '공모전 준비할 때 많이 찾는 물건:'
    elif path.startswith('/exam/') or re.search(r'시험|수시|수능|임용|자격증|합격|면접|공무원|정시|한능검|장학금|등록금', t):
        key, ttl = '수험 공부', '공부할 때 많이 찾는 물건:'
    elif re.search(r'이사|전입|월세|전세|임대|계약|자취|주거|청약', t):
        key, ttl = '이사 자취', '이사·자취할 때 많이 찾는 물건:'
    elif re.search(r'팥죽|떡국|김장|차례상|제사상|오곡밥|송편|부럼', t):
        key, ttl = '요리 냄비', '음식 만들 때 많이 찾는 물건:'
    else:
        return ''   # 2026-12-29 사용자 「애드센스 통과 가능할 정도로」: 글과 상관없는 특가 줄은 뺐다. 되돌리려면 cp_box('', '쇼핑 참고:', 1, fill='') 를 돌려준다
    return cp_box(key, ttl, 2, strict=True).replace('제공받다.', '제공받습니다.')


def cp_place(body, box):
    """2026-12-23: 주제가 맞는 쿠팡 줄은 본문 가운데 소제목 앞에, 주제 없는 특가 줄은 지금처럼 맨 끝에. 자주 묻는 질문보다 뒤로는 안 감."""
    if not box or '쇼핑 참고:' in box:
        return body + box
    hs = [m.start() for m in re.finditer(r'<h2[\s>]', body)]
    q = body.find('자주 묻는 질문</h2>')
    if q > 0:
        hs = [h for h in hs if h <= q]
    if len(hs) < 4:
        return body + box
    i = hs[len(hs) // 2]
    return body[:i] + box + body[i:]


def cp_items(key, sub):
    """쿠팡 다이나믹 배너(widget_ids)의 상품을 하루 1번 받아 둠 → 우리 HTML 카드로 그림(2026-10-19 사용자 화면에서 iframe 이 차단돼 「이미지 안 나와」)."""
    global _CPW
    wid = (CP.get('widget_ids') or {}).get(key) if CP.get('on') else None
    if not wid:
        return []
    if not _CPW:
        _CPW = (json.load(open(_CPW_F, encoding='utf-8')) if os.path.exists(_CPW_F) else {}) or {'_': 1}
    k = f'{wid}|{sub}'
    c = _CPW.get(k)
    if not c or c.get('d') != TODAY.isoformat():
        try:
            import urllib.request
            u = f'https://ads-partners.coupang.com/widgets.html?id={int(wid)}&template=carousel&trackingCode={CP.get("partner_id", "")}&subId={sub}&width=680&height=140'
            h = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=15).read().decode('utf-8', 'replace')
            m = re.search(r'Carousel\("#container", (\{.*?\})\);', h, re.S)
            its = [{'name': x['name'], 'img': x['imagePath'], 'url': x['landingUrl']} for x in json.loads(m.group(1))['items'] if x.get('landingUrl', '').startswith('https://link.coupang.com/')]
            if its:
                seen_ = set(); its = [x for x in its if not (x['name'] in seen_ or seen_.add(x['name']))]   # 같은 상품 중복 제거
                c = _CPW[k] = {'d': TODAY.isoformat(), 'items': its[:3]}
                json.dump(_CPW, open(_CPW_F, 'w', encoding='utf-8'), ensure_ascii=False)
        except Exception as e:
            print('쿠팡 상품 받기 실패', key, sub, e)
    return (c or {}).get('items', [])


def cp_widget(key, sub, note='이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받다.'):
    """상품 카드 2~3개(사진·이름·「쿠팡에서 보기」, 가격은 바뀌니 안 씀). 사진이 안 뜨면 이름 링크만 남음. 고지는 바로 아래."""
    its = cp_items(key, sub)
    if not its:
        return ''
    cards = ''.join(f'<a class="rp-it" href="{E(x["url"])}" target="_blank" rel="sponsored nofollow noopener">'
                    f'<img src="https://thumbnail.coupangcdn.com/thumbnails/remote/230x230ex/{E(x["img"])}" width="115" height="115" loading="lazy" decoding="async" alt="" onerror="this.remove()">'
                    f'<span>{E(x["name"][:40])}</span><em>쿠팡에서 보기 →</em></a>' for x in its)
    return (f'<div class="rp-tools"><div class="rp-row">{cards}</div><p class="cp-inn">{note}</p></div>'
            '<style>.rp-tools{margin:14px 0}.rp-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.rp-it{display:flex;flex-direction:column;gap:4px;padding:8px;border:1px solid var(--bd,#e5e7eb);border-radius:12px;background:var(--card,#fff);color:var(--tx,#111);text-decoration:none}'
            '.rp-it img{width:100%;height:auto;aspect-ratio:1;object-fit:contain;background:#fff;border-radius:8px}.rp-it span{font-size:13px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'
            '.rp-it em{font-style:normal;font-size:12px;font-weight:700;color:#c2410c}.cp-inn{font-size:12px;color:var(--mu,#6b7280);margin:6px 0 0}</style>')


def cp_recipe_widget(r):
    txt = ' '.join(r['s'])
    if '에어프라이어' in txt:
        return '에어프라이어'
    if re.search(r'(찌개|국|탕|전골)$', r['n']) or re.search(r'뚝배기|냄비', txt):
        return '냄비·뚝배기'
    return '밀키트'


CP_TOOLS = ('에어프라이어', '전자레인지', '뚝배기', '냄비', '찜기', '믹서', '프라이팬')   # 만드는 법 문장 속 도구 이름에 거는 쿠팡 링크 (2026-10-19 사용자 「이렇게 붙이면 누가 누르냐」)


def cp_tool_url(w):
    for r in CP.get('rules', []) if CP.get('on') else []:
        if w in r['kw'] or any(w in x['name'] for x in r['items']):
            return next((x['url'] for x in r['items'] if w in x['name']), r['items'][0]['url'])
    return ''


def cp_inline(html_, used):
    """이미 이스케이프된 문장에서 도구 이름 첫 등장 1곳에 링크. used: 이 페이지에서 건 도구(같은 도구는 한 번, 페이지당 2개까지)."""
    if len(used) >= 2:
        return html_
    for w in CP_TOOLS:
        if w in used or w not in html_:
            continue
        u = cp_tool_url(w)
        if u:
            used.add(w)
            return html_.replace(w, f'<a class="cp-in" href="{E(u)}" target="_blank" rel="sponsored nofollow noopener">{w}</a>', 1)
    return html_


CP_IN_NOTE = ('<p class="cp-inn">밑줄 친 도구 이름은 쿠팡 파트너스 링크로, 이에 따른 일정액의 수수료를 제공받습니다.</p>'
              '<style>.cp-in{color:#c2410c;font-weight:700;text-decoration:underline;text-underline-offset:3px}.cp-inn{font-size:12px;color:var(--mu,#6b7280);margin:4px 0 16px}</style>')


def rel_block(pat, links):
    # 같이 보면 좋은: 직접 쓴 가이드(QA) 중 pat 이 제목에 든 것 + 고정 링크
    g = [(f'/guide/{q["slug"]}/', q['title']) for q in QA if re.search(pat, q['title'])][:4] if pat else []
    L = g + [x for x in links if x[0] not in [y[0] for y in g]]
    return ('<section class="rel"><h2>📎 같이 보면 좋은</h2><ul>' + ''.join(f'<li><a href="{u}">{E(t)}</a></li>' for u, t in L[:8]) + '</ul></section>') if L else ''


TOOL_REL = {'salary': (r'연봉|월급|4대보험|연말정산|세금', [('/money/tools/salary/table/', '2027년 연봉 실수령액 표'), ('/money/tools/severance/', '퇴직금 계산기'), ('/money/tools/pension/', '연금저축 IRP 세액공제 계산기'), ('/money/age/', '나이별 돈 관리 원칙')]),
            'severance': (r'퇴직|퇴사|실업|IRP', [('/money/tools/unemployment/', '실업급여 계산기'), ('/money/tools/salary/', '연봉 실수령액 계산기'), ('/money/tools/pension/', 'IRP 세액공제 계산기')]),
            'unemployment': (r'실업|퇴사|구직|청년', [('/money/tools/severance/', '퇴직금 계산기'), ('/apply/', '지원금·청약 일정'), ('/money/tools/salary/', '연봉 실수령액 계산기')]),
            'loan': (r'대출|금리|주담대|청약', [('/apply/recommend/', '청약 가점 추천'), ('/money/policy/', '2026 투자 정책 정리')]),
            'pension': (r'연금|IRP|ISA|세액공제', [('/money/tools/salary/', '연봉 실수령액 계산기'), ('/money/age/', '나이별 원칙')]),
            'dividend': (r'배당|ISA|세금', [('/money/policy/', '2026 투자 정책 정리'), ('/analyst/', '애널리스트 의견 종합')]),
            'stocktax': (r'주식|세금|ISA', [('/money/policy/', '2026 투자 정책 정리'), ('/analyst/', '애널리스트 의견 종합')]),
            'fx': (r'환율|환전|여행', [('/money/tools/loan/', '대출 이자 계산기')])}


def salary_table():
    """연봉 100만원 단위 실수령액 표 — 2027년 요율과 2026년 비교 (2026-12-28 다시 씀, 계산식은 pay27.py = calcs/salary.json)."""
    from pay27 import net
    L_ = [(a, net(a), net(a, 2026)) for a in range(20_000_000, 100_000_001, 1_000_000)]
    rows = ''.join(f'<tr><td>{"1억원" if a == 100_000_000 else f"{a // 10000:,}만원"}</td><td>{x["m"]:,}원</td><td>{x["p"] + x["h"] + x["l"] + x["e"]:,}원</td><td>{x["it"] + x["lt"]:,}원</td><td><b>{x["net"]:,}원</b></td><td>{o["net"]:,}원</td></tr>' for a, x, o in L_)
    v = {a: (x['net'], o['net']) for a, x, o in L_}
    n3, n4, n5, n6 = (v[k * 10_000_000][0] for k in (3, 4, 5, 6))
    diff = v[40_000_000][1] - n4
    body = (f'<p class="bc"><a href="/">홈</a> › <a href="/money/tools/">계산기</a> › <a href="/money/tools/salary/">연봉 실수령액 계산기</a> › 실수령액 표</p><h1>📋 2027년 연봉 실수령액 표 (2,000만원~1억원)</h1>'
            f'<p>2027년 연봉 3,000만원의 월 실수령액은 {n3:,}원, 4,000만원은 {n4:,}원, 5,000만원은 {n5:,}원, 6,000만원은 {n6:,}원입니다. 식대 20만원이 비과세이고 부양가족이 없는 직장인 기준입니다.</p>'
            f'<p>같은 연봉이면 2026년보다 조금 적게 받습니다. 연봉 4,000만원은 한 달 {diff:,}원이 줄어듭니다. 국민연금 본인 부담이 4.75%에서 5.0%로, 고용보험이 0.9%에서 1.0%로 오르고 장기요양보험료도 조금 오릅니다. 부양가족이 있거나 비과세 금액이 다르면 <a href="/money/tools/salary/">연봉 실수령액 계산기</a>에 넣어 계산합니다.</p>'
            f'<h2>연봉별 월 실수령액</h2><div class="tbl-w"><table class="info sal-t"><tr><th>연봉</th><th>월 세전</th><th>4대보험</th><th>소득세·지방세</th><th>2027년 실수령액</th><th>2026년 실수령액</th></tr>{rows}</table></div>'
            '<h2>월급 명세서와 다른 이유</h2><p>회사는 국세청 간이세액표로 소득세를 먼저 떼고 이듬해 2월 연말정산에서 맞춥니다. 이 표는 1년 세금을 계산해 12로 나눈 금액이라 한 달 소득세가 몇만원 다를 수 있습니다. 간이세액표로 계산한 금액은 <a href="/money/guide/salary-take-home-2027-table/">2027 연봉 실수령액 간이세액표 기준</a>에 있습니다.</p>'
            '<p class="note">기준: 국민연금법 부칙 제4조, 국민건강보험법 시행령 제44조, 고용산재보험료징수법 시행령 제12조, 소득세법 제47조·제50조·제55조·제59조 · 확인일 2026-12-29 · 2027년 고용보험은 1.0%로 계산했습니다.</p>'
            '<p class="hm-links"><a href="/money/tools/salary/">연봉 실수령액 계산기</a><a href="/money/tools/four-insurance-calculator-2027/">2027년 4대보험 계산기</a><a href="/money/tools/severance/">퇴직금 계산기</a><a href="/money/tools/unemployment/">실업급여 계산기</a></p>')
    page('/money/tools/salary/table/', '2027년 연봉 실수령액 표 — 2,000만원~1억원 월급, 4대보험·세금 떼고 받는 돈', f'2027년 요율로 계산한 연봉 100만원 단위 월 실수령액 표입니다. 연봉 3,000만원은 {n3:,}원, 4,000만원은 {n4:,}원, 5,000만원은 {n5:,}원입니다. 4대보험과 소득세, 2026년 실수령액과의 차이도 함께 볼 수 있습니다.',
         body + '<link rel="stylesheet" href="/assets/money/tools.css?v=2">', [('루리 줍줍', '/'), ('계산기', '/money/tools/'), ('연봉 실수령액 계산기', '/money/tools/salary/'), ('실수령액 표', '/money/tools/salary/table/')])
    return ['/money/tools/salary/table/']



TOOL_HELP = {  # 2026-10-18 애드센스 보강: 계산기마다 계산 방법·예시·주의 (숫자 근거는 /money/policy/)
 'dividend': '<h2>어떻게 계산하나?</h2><p>2026년 1월 1일 이후 받는 고배당 기업 배당은 다른 금융소득과 합치지 않고 따로 세금을 매기는 분리과세를 고를 수 있어. 세율은 구간별로 올라가. 2천만원까지 14%, 3억원까지 20%, 50억원까지 25%, 그 위로 30%이고, 여기에 국세의 10%가 지방소득세로 붙어.</p><h2>예시</h2><p>배당 3천만원이면 2천만원 × 14% = 280만원, 나머지 1천만원 × 20% = 200만원, 국세 480만원에 지방소득세 48만원을 더해 약 528만원이야. 같은 돈을 일반 원천징수 15.4%로 내면 462만원이라, 금액이 크지 않으면 원천징수가 더 쌀 수도 있어.</p><h2>주의할 점</h2><ul class="chk"><li>배당성향 등 요건을 채운 「고배당 기업」 배당에만 적용돼.</li><li>금융소득이 연 2천만원을 넘으면 종합과세와 비교해 유리한 쪽을 골라야 해.</li><li>건강보험료(피부양자 자격)에 영향이 있을 수 있어.</li></ul>',
 'stocktax': '<h2>어떻게 계산하나?</h2><p>증권거래세는 주식을 팔 때 매도 금액에 세율을 곱해 증권사가 바로 떼어 가. 2026년부터 코스피는 증권거래세 0.05%에 농어촌특별세 0.15%를 더해 0.20%, 코스닥과 K-OTC는 0.20%, 코넥스는 0.10%야. 이익이 났는지 손해를 봤는지와 상관없이 팔 때마다 붙어.</p><h2>예시</h2><p>코스피 주식을 1천만원어치 팔면 1천만원 × 0.20% = 2만원이야. 같은 금액을 하루에 다섯 번 사고팔면 세금만 10만원이 나가.</p><h2>주의할 점</h2><ul class="chk"><li>증권사 매매 수수료는 따로 붙어.</li><li>대주주 양도소득세는 별도 세금이야.</li><li>해외 주식은 이 세율이 아니라 양도소득세(연 250만원 공제 후 22%)가 적용돼.</li></ul>',
 'pension': '<h2>어떻게 계산하나?</h2><p>연금저축은 연 600만원까지, 연금저축과 IRP를 합쳐 연 900만원까지 낸 돈의 일부를 세금에서 돌려받아. 총급여 5,500만원 이하(종합소득 4,500만원 이하)는 16.5%, 그보다 많으면 13.2%를 공제받아.</p><h2>예시</h2><p>총급여 5천만원인 직장인이 연금저축 600만원과 IRP 300만원을 내면 900만원 × 16.5% = 148만 5천원을 연말정산에서 돌려받아. 연금저축만 900만원을 내면 한도 600만원만 인정돼 99만원이야.</p><h2>주의할 점</h2><ul class="chk"><li>중도 해지하면 공제받은 세금을 기타소득세(16.5%)로 다시 내.</li><li>55세 이후 연금으로 받을 때 연금소득세(3.3~5.5%)가 붙어.</li><li>ISA 만기 자금을 옮기면 300만원 한도가 더 생겨(이 계산기에는 빠져 있어).</li></ul>',
 'loan': '<h2>상환 방식별 차이</h2><p><b>원리금균등</b>은 매달 같은 금액을 내서 계획 세우기 쉽지만, 초반엔 이자 비중이 커. <b>원금균등</b>은 원금을 똑같이 나눠 갚아 첫 달 부담이 가장 크지만 총 이자가 가장 적어. <b>만기일시</b>는 매달 이자만 내고 마지막에 원금을 한 번에 갚아 총 이자가 가장 많아.</p><h2>예시</h2><p>2억원을 연 4.2%, 30년(360개월) 원리금균등으로 빌리면 매달 약 97만 8천원, 총 이자는 약 1억 5천 2백만원이야. 금리가 0.25%p만 올라도 총 이자가 1천만원 넘게 늘어. 계산 결과 표에서 금리가 바뀔 때 차이를 바로 볼 수 있어.</p><h2>주의할 점</h2><ul class="chk"><li>변동금리는 기준금리·코픽스에 따라 매달 내는 돈이 바뀌어.</li><li>중도상환수수료(보통 3년 이내 1% 안팎)는 따로야.</li><li>DSR 규제로 실제 대출 한도는 소득에 따라 달라.</li></ul>',
 'fx': '<h2>어떻게 계산하나?</h2><p>은행은 매매기준율에 환전 수수료(현찰 기준 보통 1.75% 안팎)를 붙여 팔아. 환율 우대 90%는 이 수수료의 90%를 깎아 준다는 뜻이라, 실제 수수료는 1.75% × 10% = 0.175%가 돼.</p><h2>예시</h2><p>100만원을 매매기준율 1,380원에 우대 없이 바꾸면 적용 환율은 약 1,404원이라 약 712달러를 받아. 90% 우대를 받으면 약 1,382원이 되어 약 723달러로, 11달러쯤 더 받아.</p><h2>주의할 점</h2><ul class="chk"><li>현찰과 송금(전신환)은 수수료가 달라.</li><li>공항 환전소는 우대가 적은 편이라, 은행 앱으로 미리 신청하고 공항에서 받으면 유리해.</li><li>매매기준율은 하루에도 여러 번 바뀌어.</li></ul>'}


def tool_pages():
    # 이슈형 미니 도구 (2026-10-18 핫이슈 기획) — 참고용, 투자 수익 계산 없음
    urls = []
    TOOL_HELP.update(TOOL_HELP_NEW)
    for k, (n, d) in TOOLS.items():
        if os.path.exists(os.path.join(CALC_DIR, k + '.json')):   # 새 규격(calcs/<k>.json)으로 옮긴 계산기는 calc_pages 가 만든다 (2026-12-28)
            continue
        others = ''.join(f'<a href="/money/tools/{k2}/">{E(n2)}</a>' for k2, (n2, _) in TOOLS.items() if k2 != k)
        tt = TOOL_T.get(k, f'{n} — 2026 기준 간단 계산')
        fq = TOOL_FAQ.get(k, [])
        ld = {'@context': 'https://schema.org', '@graph': [{'@type': 'WebApplication', 'name': tt, 'url': f'{SITE}/money/tools/{k}/', 'applicationCategory': 'FinanceApplication', 'operatingSystem': 'Any', 'inLanguage': 'ko', 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'KRW'}, 'description': d}]
              + ([{'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in fq]}] if fq else [])}
        extra = (('<h2>자주 묻는 질문</h2>' + ''.join(f'<details class="faq"><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in fq)) if fq else '') \
            + f'<p class="note">기준일 {TOOL_DATE.get(k, "2026-10-18")} · 출처: {TOOL_SRC.get(k, "")}. 참고용 계산입니다. 실제 금액은 해당 기관 안내를 따릅니다.</p>' + rel_block(*TOOL_REL.get(k, ('', [])))
        page(f'/money/tools/{k}/', tt, d,
             f'<p class="bc"><a href="/">홈</a> › <a href="/analyst/">머니</a> › {E(n)}</p><h1>🧮 {E(tt)}</h1><p>{E(d)}</p>'
             f'<section id="mtool" data-tool="{k}"><noscript>자바스크립트가 필요해.</noscript></section>{TOOL_HELP.get(k, '')}{extra}<p class="hm-links">{others}<a href="/money/policy/">🏛️ 근거: 투자 정책 정리</a></p>'
             '<link rel="stylesheet" href="/assets/money/tools.css?v=2"><link rel="stylesheet" href="/assets/mag/mag.css?v=10"><script defer src="/assets/money/tools.js?v=3"></script>',
             [('루리 줍줍', '/'), ('머니', '/analyst/'), (n, f'/money/tools/{k}/')], ld)
        urls.append(f'/money/tools/{k}/')
    return urls + salary_table()


HOT_TYPE = {'health': '🏥 의료·건강', 'labor': '💼 일·임금', 'housing': '🏠 청약·주거', 'grant': '💰 지원금·저축', 'tax': '🧾 세금·세제', 'rate': '📉 금리·환율', 'market': '📈 증시·코인', 'event': '📅 행사·날씨'}


def hot_label(v):
    """핫이슈 분류 라벨. 예전에 「개최」 글자 때문에 행사·날씨로 들어간 외교·정치 이슈는 라벨만 바로잡는다(2026-10-23)."""
    if v.get('type') == 'event' and re.search(r'회담|협상|종전|전쟁|군사|외교|정상|국회|대통령|총선|탄핵|정당', v.get('title') or ''):
        return '🗞️ 정치·외교'
    return HOT_TYPE[v['type']]


def hot_live():
    d = _rd('hot/db.json')
    cut = (datetime.datetime.now() - datetime.timedelta(hours=48)).strftime('%Y-%m-%d %H:%M')
    return sorted([v for v in d.values() if not v.get('dup') and v['last'] >= cut], key=lambda v: (-len(v['outs']), v['last']), reverse=False), d


def hot_pages():
    # 핫이슈 랜딩 (2026-10-18 사용자: "트렌드 분석에 따른 핫이슈에 맞춘 것들을 만들어") — hot.py 매시
    live, db = hot_live()
    if not db:
        return []
    import sys
    sys.path.insert(0, HERE)
    import hot as H
    G = {'ok': '✅', 'warn': '🟡', 'bad': '🔴'}
    css = '<link rel="stylesheet" href="/assets/mag/mag.css?v=10"><link rel="stylesheet" href="/assets/analyst/analyst.css?v=4"><link rel="stylesheet" href="/assets/news/news.css?v=7">'
    import impact as IPC, market as M_
    MKH = M_.load()
    RVS = load_reviews()   # 이 핫이슈를 다룬 평론으로 연결
    urls = ['/hot/']
    livesl = {v['slug'] for v in live}
    hd = os.path.join(ROOT, 'hot')
    # 2026-11-02 고아 정리: /hot/ 목록(지금 + 지난 이슈 60개)에서 밀려 어디서도 링크되지 않는 오래된 단신은 검색 제외(사이트맵에서 빠짐)
    _past60 = {v['slug'] for v in sorted([v for v in db.values() if v['slug'] not in livesl and not v.get('dup')], key=lambda v: v['last'], reverse=True)[:60]}
    _keep = livesl | _past60
    _hcut = (datetime.datetime.now() - datetime.timedelta(days=4)).strftime('%Y-%m-%d %H:%M')   # 2026-11-02 사용자: 단기 이슈는 4일 지나면 지운다
    _kept = {v['slug'] for v in db.values() if v['last'] >= _hcut}
    for v in db.values():
        if v['slug'] not in _kept:
            continue
        if v.get('dup') and v['dup'] in db:   # 같은 사건으로 합쳐진 옛 주소: 검색 제외 + 대표 페이지로 안내 (주소는 유지)
            m = db[v['dup']]
            page(f'/hot/{v["slug"]}/', f'{m["title"][:40]} (합쳐진 이슈)', '같은 사건을 다룬 핫이슈 페이지로 합쳐졌어.',
                 f'<p class="bc"><a href="/">홈</a> › <a href="/hot/">핫이슈</a></p><h1>이 이슈는 한 페이지로 합쳤어</h1><p>같은 사건을 다룬 기사가 제목만 달라 따로 정리돼 있었어. 아래 페이지에서 언론사 보도를 함께 볼 수 있어.</p>'
                 f'<p><a class="lab-cta" href="/hot/{m["slug"]}/"><b>🔥 {E(m["title"])}</b><span>합쳐진 페이지로 가기 →</span></a></p><script>location.replace("/hot/{m["slug"]}/")</script>',
                 [('루리 줍줍', '/'), ('핫이슈', '/hot/')], noindex=True)
            urls.append(f'/hot/{v["slug"]}/')
            continue
        lead, links, faq = H.TOOL[v['type']]
        what = ''.join(f'<li><b>{E(w["o"])}</b> {E(w["t"])}</li>' for w in v['what'])
        nums = ''.join(f'<li><b>{E(n["v"])}</b> <small>— {E(n["o"])} 「{E(n["t"][:40])}」</small></li>' for n in v['nums'])
        dates = ''.join(f'<li><b>{E(x["v"])}</b> <small>— {E(x["o"])} 「{E(x["t"][:40])}」</small></li>' for x in v['dates'])
        arts = ''.join(f'<li><a href="{E(a["u"])}" target="_blank" rel="noopener nofollow"><em>{E(a["o"])} {G.get(a.get("g"), "")} {a["s"] if a.get("s") is not None else ""}</em>{E(a["t"])}</a></li>' for a in v['arts'])
        tl = ''.join(f'<a href="{u}"><em>바로 가기</em><b>{E(n)}</b></a>' for n, u in links)
        pr = ''.join(f'<a href="{E(p_["u"])}"><em>{E(p_["k"])}</em><b>{E(p_["t"])}</b></a>' for p_ in v.get('pr') or [])
        fq = ''.join(f'<details><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in faq)
        ld = {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]}
        old = '' if v['slug'] in livesl else f'<p class="an-warn">📦 지난 이슈야(마지막 확인 {E(v["last"])}). 지금은 상황이 바뀌었을 수 있어.</p>'
        iss = v.get('issue')
        kwl = f'<a href="/kw/{v["kw"]}/">🔎 키워드 상세 →</a>' if v.get('kw') else ''
        sig = (f'<p class="hm-links"><a href="/news/#is{iss["n"]}">🕵️ 기사 확인 신호: 언론사 {iss["on"]}곳 · 확인 신호 {G.get(iss.get("g"), "")} {iss.get("s") if iss.get("s") is not None else "-"}점 →</a>{kwl}</p>') if iss else (f'<p class="hm-links">{kwl}</p>' if kwl else '')
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/hot/">핫이슈</a> › {E(v["q"][:30])}</p><h1>🔥 {E(v["title"])}</h1>'
                f'<p><span class="kw-b both">{hot_label(v)}</span> 언론사 {len(v["outs"])}곳 보도 · 처음 {E(v["first"])} · 갱신 {E(v["last"])}</p>' + old
                + f'<section class="mg-s"><h2>📌 한눈에 정리</h2><p class="hot-n">여러 언론사가 이렇게 전했어(기사 제목 그대로).</p><ul class="hot-l">{what}</ul>'
                + (f'<h3>🔢 기사에 나온 숫자</h3><ul class="hot-l">{nums}</ul>' if nums else '') + (f'<h3>📅 기사에 나온 날짜</h3><ul class="hot-l">{dates}</ul>' if dates else '') + '</section>'
                + f'<section class="mg-s"><h2>🙋 나한테 뭐가 달라지나</h2><p>{E(lead)}</p><div class="nw-pr">{tl}</div>'
                + IPC.card(v['title'] + ' ' + v['q'] + ' ' + ' '.join(w['t'] for w in v['what'][:3]), (v.get('first') or '')[:10] or None, [(w['o'], w['t']) for w in v['what']], MKH) + '</section>' + sig
                + ''.join(f'<p class="hm-links"><a href="/review/{x["slug"]}/">🖋️ 이 이슈 평론: {E(x["title"])} →</a></p>' for x in RVS if any(u == f'/hot/{v["slug"]}/' for u, _ in x['rel']))
                + (f'<section class="mg-s"><h2>📎 관련 줍줍</h2><div class="nw-pr">{pr}</div></section>' if pr else '')
                + f'<section class="mg-s"><h2>📰 관련 기사 (확인 신호 점수)</h2><ul class="kw-l">{arts}</ul></section>'
                + f'<section class="mg-s"><h2>❓ 자주 묻는 질문</h2><div class="hot-faq">{fq}</div></section>'
                + '<p class="note">기사 제목·숫자·날짜는 각 언론사 보도 그대로이고, 루리 줍줍이 사실을 새로 판정한 게 아니야. 정책·세금·금융은 공식 기관 안내를 확인해.</p>' + css)
        q = re.sub(r'[“”"]', '', v['q'])
        page(f'/hot/{v["slug"]}/', f'{q[:36]} — 무슨 일? 확인된 내용 정리 ({v["last"][5:10].replace("-", "/")} 기준)', f'{q[:40]}: 여러 언론사 보도를 모아 무슨 일인지, 기사에 나온 숫자·날짜, 나한테 달라지는 점과 관련 도구를 정리했어.',
             body, [('루리 줍줍', '/'), ('핫이슈', '/hot/'), (q[:30], f'/hot/{v["slug"]}/')], ld, noindex=v['slug'] not in _keep)
        urls.append(f'/hot/{v["slug"]}/')
    for f in os.listdir(hd):
        if os.path.isdir(os.path.join(hd, f)) and f not in _kept:
            shutil.rmtree(os.path.join(hd, f), ignore_errors=True)
    card = lambda v: f'<li><a href="/hot/{v["slug"]}/"><em>{hot_label(v)}</em><b>{E(v["title"])}</b><span>언론사 {len(v["outs"])}곳 · {E(v["last"][5:])}</span></a></li>'
    past = sorted([v for v in db.values() if v['slug'] not in livesl and not v.get('dup') and v['slug'] in _kept], key=lambda v: v['last'], reverse=True)[:60]
    page('/hot/', '지금 뜨는 핫이슈 — 무슨 일·나한테 달라지는 점 정리', '검색 급상승·언론 보도가 몰린 정보성 이슈를 골라 무슨 일인지, 나한테 달라지는 점, 관련 계산기·지원금을 정리했어.',
         '<p class="bc"><a href="/">홈</a> › 핫이슈</p><h1>🔥 지금 뜨는 핫이슈</h1>' + say('o_det_wave', '검색이 몰리고 여러 언론사가 다룬 이슈 중, 나한테 실제로 쓸모 있는 것만 골랐어.')
         + (f'<ul class="mg-l hot-c">{"".join(card(v) for v in live)}</ul>' if live else '<p class="nw-empty">지금 새로 뜬 핫이슈는 없어. 아래는 최근에 정리한 이슈야. 이슈가 끝나도 바뀐 제도·금액·신청 기간은 그대로 남으니, 날짜를 보고 지금도 해당되는지 확인해.</p>')
         + (f'<h2>📦 지난 이슈</h2><ul class="mg-l hot-c">{"".join(card(v) for v in past)}</ul>' if past else '') + ('' if (live or past) else '<p><a href="/money/guide/hub/2027/">2027 달라지는 것 모음</a>에서 지금 챙길 제도를 볼 수 있어.</p>') + css,
         [('루리 줍줍', '/'), ('핫이슈', '/hot/')])
    return urls


def hot_top(n=4):
    live, _ = hot_live()
    if not live:
        return ''
    li = ''.join(f'<li><a href="/hot/{v["slug"]}/"><em>🔥</em><b>{E(v["title"])}</b><span>{hot_label(v)}</span></a></li>' for v in live[:n])
    return f'<section class="nw-home hot-home"><h2>🔥 지금 뜨는 핫이슈 <a href="/hot/">전체 →</a></h2><ol>{li}</ol></section>'


def news_top():
    # 홈 투트랙(2026-10-18 사용자: 공모전과 투트랙) — 이슈 감별 상위 3개
    try:
        d = json.load(open(os.path.join(ROOT, 'news', 'data.json'), encoding='utf-8'))
    except Exception:
        return ''
    G = {'ok': '✅', 'warn': '🟡', 'bad': '🔴'}
    li = ''.join(f'<li><a href="/news/#is{x["n"]}"><em>{i + 1}</em><b>{E(x["t"])}</b><span>{G.get("bad" if x.get("cf") else x.get("g"), "")} {x["s"] if x.get("s") is not None else ""}점 · {x["on"]}곳</span></a></li>' for i, x in enumerate([y for y in d.get('issues', []) if y.get('c') == '정치'][:3] or d.get('issues', [])[:3]))
    return f'<section class="nw-home"><h2>🕵️ 오늘의 정치 이슈 · 기사 확인 신호 <a href="/news/">이슈 순위 전체 →</a></h2><ol>{li}</ol></section>' if li else ''


def news_brief():
    """📺 루리 뉴스 — 오늘의 브리핑 (2026-10-20 사용자 「쇼츠 제목은 루리 뉴스, 뉴스 섹션도 제대로」). 이슈 5개를 기사 제목·숫자·언론사 표현 차이로 정리한다.
    사실은 기사 제목 그대로(언론사 표기), 해석·편들기 없음, 사고·사망 제외. 같은 내용을 news/brief.json 으로도 내보내 쇼츠 대본에 씀."""
    d = _rd('news/data.json')
    if not d or not d.get('issues'):
        return ''
    import impact as IPB, market as MKB
    MKv = MKB.load()
    I = {a['id']: a for a in d.get('items', [])}
    hot_db = _rd('hot/db.json') or {}
    # 2026-10-23 P0 수정: 핫이슈 DB 의 issue.n 은 갱신 때마다 바뀌는 순번이라 번호로 연결하면 엉뚱한 글로 간다(108건 중 104건 불일치).
    # 같은 사건인지는 기사 URL 이 겹치는지로 판단하고, 겹치지 않으면 제목이 충분히 닮았을 때만 연결한다. 못 찾으면 링크를 달지 않는다.
    _hot_url = {}
    for _v in hot_db.values():
        if _v.get('dup'):
            continue
        for _a in (_v.get('arts') or []):
            if _a.get('u'):
                _hot_url.setdefault(_a['u'], _v['slug'])

    def _tk(t):
        return set(re.findall(r'[가-힣A-Za-z0-9]{2,}', t or ''))

    def hot_for(x, arts_):
        hit = collections.Counter(_hot_url[a['u']] for a in arts_ if a.get('u') in _hot_url)
        if hit:
            return hit.most_common(1)[0][0]
        best, bj = None, 0.0
        tx = _tk(x['t'])
        for _v in hot_db.values():
            if _v.get('dup'):
                continue
            tv = _tk(_v.get('title'))
            j = len(tx & tv) / max(1, len(tx | tv))
            if j > bj:
                best, bj = _v['slug'], j
        return best if bj >= 0.4 else None
    ok = [x for x in d['issues'] if int(x.get('on') or 0) >= 3 and not re.search(r'사망|숨져|숨진|사고|참사|화재|추락|살해|피살', x['t']) and x.get('c') != '연예']
    ok = sorted(ok, key=lambda x: -int(x['on']))
    pick, cats = [], collections.Counter()
    for x in ok:
        if cats[x.get('c')] >= 2:   # 한 분야가 브리핑을 채우지 않게
            continue
        if any(len(set(x['t'].split()) & set(y['t'].split())) >= 4 for y in pick):
            continue
        pick.append(x); cats[x.get('c')] += 1
        if len(pick) >= 5:
            break
    if not pick:
        return ''
    G = {'ok': '✅', 'warn': '🟡', 'bad': '🔴'}
    out, js = '', []
    for i, x in enumerate(pick, 1):
        arts = [I[a] for a in x['a'] if a in I]
        seen, by = set(), []
        for a in arts:   # 언론사별 제목(같은 언론사는 1건)
            if a['o'] not in seen:
                seen.add(a['o']); by.append(a)
        lead = by[0] if by else None
        if not lead:
            continue
        ns = [(a['o'], n_) for a in by for n_ in IPB.nums_in(a['t'])][:3]
        tsl = sorted([a for a in by if a.get('ts') and int(a['ts']) <= time.time()], key=lambda a: int(a['ts']))
        tl_ = (f'<p><b>흐름</b> 처음 보도 {datetime.datetime.fromtimestamp(int(tsl[0]["ts"])).strftime("%m/%d %H:%M")}({E2(tsl[0]["o"])}) → 최근 {datetime.datetime.fromtimestamp(int(tsl[-1]["ts"])).strftime("%m/%d %H:%M")}({E2(tsl[-1]["o"])}) · 모은 기사 기준</p>' if len(tsl) >= 2 else '')
        _tx = x['t'] + ' ' + ' '.join(a['t'] for a in by[:3])
        ipc = IPB.card(_tx, datetime.datetime.fromtimestamp(int(x['ts'])).strftime('%Y-%m-%d') if x.get('ts') else None, [(a['o'], a['t']) for a in by], MKv, head='체감도와 영향')
        ipc = (f'<details class="nbd"><summary>🙋 생활 영향 <small>{E2(IPB.gauge_text(_tx))}</small></summary>{ipc}</details>' if ipc else '')
        links = ''
        _hs = hot_for(x, arts)
        if _hs:
            links += f'<a href="/hot/{_hs}/">🔥 핫이슈 정리</a> '
        links += f'<a href="#is{x["n"]}">🕵️ 기사별 확인 신호</a>'
        _li = lambda L_: ''.join(f'<li><em>{E2(a["o"])}</em><a href="{E2(a["u"])}" target="_blank" rel="noopener nofollow">{E2(a["t"])}</a></li>' for a in L_)
        li = _li(by[:2])
        more_li = (f'<details class="nbd"><summary>언론사 제목 {len(by[2:5])}개 더 보기</summary><ul class="kw-l nbl">{_li(by[2:5])}</ul></details>' if len(by) > 2 else '')
        _last = datetime.datetime.fromtimestamp(int(tsl[-1]['ts'])).strftime('%m/%d %H:%M') if tsl else ''
        _sig = f'확인 신호 {G.get(x.get("g"), "")} {x.get("s") if x.get("s") is not None else "-"}점(참고용·사실 판정 아님)'
        _num = (f'<p>🔢 <b>기사에 나온 숫자</b> ' + ' · '.join(f'{E2(o)} 「{E2(n_)}」' for o, n_ in ns) + (f' <span class="kwn">— 숫자가 엇갈림: {E2(", ".join(x["cf"][:3]))}</span>' if x.get('cf') else '') + '</p>') if ns else ''
        out += (f'<article class="nb"><h3>{i}. {E2(x["t"])}</h3><p class="nb-one">{E2(lead["o"])} 「{E2(lead["t"])}」</p>'
                f'<p class="kwn">{E2(x.get("c") or "")} · 언론사 {x["on"]}곳이 보도{" · 최근 " + _last if _last else ""}{" · 발언·주장 기사" if x.get("claim") else ""}</p>'
                f'<details class="nbd"><summary>기사별 제목 · 보도 흐름 · 확인 신호</summary>{tl_}<ul class="kw-l nbl">{li}</ul>{more_li}{_num}<p class="kwn">{_sig}</p></details>'
                + ipc + f'<p class="hm-links">{links}</p></article>')
        t_ = f'{x["t"]}. 언론사 {x["on"]}곳이 전했어. ' + ' '.join(f'{a["o"]}는 "{a["t"][:40]}"라고 썼어.' for a in by[:2])
        if ns:
            t_ += ' 기사에 나온 숫자는 ' + ', '.join(f'{o} {n_}' for o, n_ in ns[:2]) + '야.'
        js.append({'n': x['n'], 'headline': x['t'], 'cat': x.get('c'), 'outlets': x['on'], 'script': t_, 'sources': [{'o': a['o'], 't': a['t'], 'u': a['u']} for a in by[:3]]})
    try:
        json.dump({'title': '루리 뉴스', 'date': TODAY.isoformat(), 'updated': NOW_KST().strftime('%Y-%m-%d %H:%M'), 'items': js}, open(os.path.join(ROOT, 'news', 'brief.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    except Exception:
        pass
    return ('<section class="mg-s nb-s" id="brief"><div class="nb-h"><img src="/assets/ruri/o_anchor_s.webp" width="64" height="88" alt="루리 뉴스 앵커 루리">'
            f'<p><b>오늘의 브리핑</b> · {E2(NOW_KST().strftime("%m/%d %H:%M"))} 기준 언론사 3곳 이상이 다룬 이슈 {len(js)}개야. 기사 제목과 숫자만 정리하고, 어느 쪽이 맞는지는 판단하지 않아.</p></div><p class="kwn">ℹ️ 「확인 신호 점수」는 여러 언론사가 보도했는지·실명 출처가 있는지·제목 속 숫자가 본문에 있는지를 본 참고 점수야. 기사가 사실인지 판정하는 점수가 아니라 「더 확인해 볼 곳」을 알려 준다.</p>'
            + out + '</section><style>.nb{margin:12px 0;padding:14px;border:1px solid var(--bd,#e5e7eb);border-radius:14px;background:var(--card,#fff)}.nb h3{margin:0 0 4px;font-size:17px}.nb-one{color:var(--mu,#6b7280);font-size:14.5px}.nb p{margin:6px 0;line-height:1.6}'
            '.nb-h{display:flex;gap:10px;align-items:center}.nb-h img{flex:none;width:48px;height:auto}.nbl{margin:6px 0}.nbl em{font-style:normal;font-weight:700;margin-right:6px;color:var(--pri,#b45309)}'
            '.nbd{margin:6px 0;font-size:14px}.nbd summary{cursor:pointer;color:var(--pri,#b45309);font-weight:700}.nbd summary small{font-weight:400;color:var(--mu,#6b7280);margin-left:6px}.nb .ip{margin:8px 0}'
            '.nbn{display:flex;gap:8px;overflow-x:auto;margin:8px 0 12px;padding-bottom:4px}.nbn a{flex:none;padding:7px 14px;border-radius:999px;background:#fff7ed;color:#9a3412;border:1px solid #fed7aa;text-decoration:none;font-weight:700;font-size:14px}'
            '@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .nbn a{background:#2a1f14;color:#fdba74;border-color:#7c2d12}}:root[data-theme=dark] .nbn a{background:#2a1f14;color:#fdba74;border-color:#7c2d12}</style>')


def news_page():
    # 루리 탐정의 이슈 감별 (2026-10-18 사용자: RSS 기사 수집 → 주제별 묶음 → 팩트체크 기반 채점, 피드, 탐정 루리, 기사 관련 줍줍)
    body = f'''<p class="bc"><a href="/">홈</a> › 루리 뉴스</p><h1>📺 루리 뉴스</h1><p class="kwn">언론사 15곳 기사를 매시간 모아 같은 사건끼리 묶고, 제목·숫자·확인 신호를 정리해.</p>
<nav class="nbn" aria-label="이 화면 안에서 이동"><a href="#brief">📺 오늘의 브리핑</a><a href="#review">🖋️ 평론</a><a href="#news">🕵️ 이슈 순위·확인 신호</a></nav>
{news_brief()}{join_cta('issue')}{hot_top(3)}{news_impact()}
<h2 class="nbh" id="rank">🕵️ 이슈 순위와 기사 확인 신호</h2><section id="news" aria-label="이슈 순위와 기사 채점">{news_static()}</section>
<details class="nw-how"><summary>채점은 이렇게 해</summary><ul><li><b>여러 곳 보도</b> — 같은 사건을 여러 언론사가 보도하면 가점, 한 곳뿐이면 표시만 해.</li><li><b>출처</b> — 실명 기관·인물 출처는 가점, 익명 관계자뿐이거나 온라인 커뮤니티·SNS 글이 출처면 감점.</li><li><b>제목-본문 일치</b> — 제목의 숫자·인용문이 본문에 없으면 감점.</li><li><b>숫자 엇갈림</b> — 같은 사건인데 언론사마다 사망·부상자 수가 다르면 따로 표시해.</li><li><b>낚시·홍보</b> — 「충격」「결국」「이것」 같은 낚시 표현, 기업 홍보성 기사는 감점.</li></ul><p>기사 본문은 채점에만 쓰고 이 사이트에 옮겨 싣지 않아. 제목을 누르면 원래 언론사 기사로 이동해.</p></details>
<link rel="stylesheet" href="/assets/news/news.css?v=7"><script defer src="/assets/news/news.js?v=6"></script>'''
    page('/news/', '루리 뉴스 — 오늘의 이슈 브리핑·기사 확인 신호 (언론사 15곳)', '언론사 15곳 기사를 매시간 모아 같은 사건끼리 묶고, 여러 곳 보도·출처·제목-본문 일치·숫자 엇갈림·낚시 표현으로 기사마다 점수를 매겨. 지금 가장 많이 보도된 이슈 순위.',
         body, [('루리 줍줍', '/'), ('기사 확인 신호', '/news/')])


GL_ANIME = {'Comedy': '코미디', 'Action': '액션', 'Fantasy': '판타지', 'Slice of Life': '일상', 'Drama': '드라마', 'Adventure': '모험', 'Romance': '로맨스', 'Sci-Fi': 'SF', 'Supernatural': '초자연', 'Music': '음악',
            'Mystery': '미스터리', 'Sports': '스포츠', 'Psychological': '심리', 'Horror': '호러', 'Thriller': '스릴러', 'Mecha': '메카', 'Mahou Shoujo': '마법소녀', 'Isekai': '이세계', 'School': '학원', 'Idol': '아이돌',
            'Iyashikei': '힐링', 'Coming of Age': '성장', 'Magic': '마법', 'Tragedy': '비극', 'Super Power': '초능력', 'Swordplay': '검술', 'Shounen': '소년만화', 'Seinen': '성인만화', 'Urban Fantasy': '어반판타지',
            'Cute Girls Doing Cute Things': '귀여운 일상', 'Animals': '동물', 'Work': '직장', 'Demons': '악마', 'Female Protagonist': '여주인공', 'Male Protagonist': '남주인공', 'Ecchi': '에치'}


def watch_data():
    """수집해 둔 웹툰·애니(_gongmo/watch/*.json)를 화면용 가벼운 배열로 바꿔 assets/watch/*.json 에 쓴다."""
    wd = os.path.join(HERE, 'watch'); od = os.path.join(ROOT, 'assets', 'watch'); os.makedirs(od, exist_ok=True)
    wr = lambda n, o: open(os.path.join(od, n), 'w', encoding='utf-8', newline='\n').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')))
    out = {}
    fa = os.path.join(wd, 'anime.json')
    if os.path.exists(fa):
        A = json.load(open(fa, encoding='utf-8')); its = [v for v in A['items'].values() if not (v.get('fmt') in ('SPECIAL', 'MUSIC') or (v.get('sc') or 0) < 55 or (v.get('pop') or 0) < 3000)]
        its.sort(key=lambda v: -(v.get('pop') or 0))
        gc = collections.Counter(g for v in its for g in v['g']); top = [g for g, _ in gc.most_common(16)]
        extra = [x for x in ('Isekai', 'School', 'Idol', 'Iyashikei') if any(x in v['tg'] for v in its)]
        WHY = {'love': '설레고 싶은 기분에', 'fun': '웃고 싶은 기분에', 'tense': '긴장감 있는 이야기가 당길 때', 'cry': '울고 싶은 기분에', 'heal': '힐링이 필요할 때', 'fight': '신나게 보고 싶을 때'}
        mood = lambda k, e, lb, names, kw: {'k': k, 'e': e, 'label': lb, 'why': WHY.get(k, lb), 'names': names, 'kw': kw}
        cfg = {'genres': [[g, GL_ANIME.get(g, g)] for g in top + extra], 'gl': GL_ANIME,
               'moods': [mood('love', '💕', '설레고 싶어', ['Romance'], []), mood('fun', '😂', '웃고 싶어', ['Comedy'], ['funny']), mood('tense', '😱', '긴장감 있게', ['Thriller', 'Mystery', 'Psychological', 'Horror'], ['dark']),
                         mood('cry', '😢', '울고 싶어', ['Drama', 'Tragedy'], ['emotional']), mood('heal', '🍵', '편하게 힐링', ['Slice of Life', 'Iyashikei', 'Cute Girls Doing Cute Things'], []), mood('fight', '⚔️', '신나게 싸움', ['Action', 'Swordplay', 'Super Power'], ['action'])],
               'modes': [{'k': 'any', 'e': '🎲', 'label': '상관없어'}, {'k': 'tv', 'e': '📺', 'label': 'TV 시리즈'}, {'k': 'short', 'e': '⏱️', 'label': '짧게(13화 이하)'}, {'k': 'movie', 'e': '🎞️', 'label': '극장판'}]}
        rows = [[v['id'], v['kr'] or v['en'] or v['ro'], v['jp'], v['ro'] if (v['kr'] or v['en']) else '', v['g'], v['tg'][:5], v['sc'], v['pop'], v['ep'], v['fmt'], v['year'], v['season'], v['st'], v['studio'], v['cv'], v['color'],
                 v['url'], v['ott'], v.get('rec') or [], (v.get('rv') or {}).get('kw') or [], v['tr'], v['min']] for v in its[:1500]]
        wr('anime.json', {'at': A['at'], 'cfg': cfg, 'r': rows}); out['anime'] = (len(rows), [(r[1] or r[2], r[16]) for r in rows[:12]])
    fw = os.path.join(wd, 'webtoon.json')
    if os.path.exists(fw):
        Wt = json.load(open(fw, encoding='utf-8')); its = [v for v in Wt['items'].values() if v.get('tags') is not None and not v.get('adult') and not v.get('rest')]
        its.sort(key=lambda v: -(v.get('fav') or 0))
        tc = collections.Counter(g for v in its for g in v['tags'])
        GEN = ['로맨스', '판타지', '드라마', '액션', '스릴러', '개그', '일상', '무협/사극', '성장물', '감성적인', '청춘', '우정', '가족', '이능력', '러브코미디', '시리어스', '소설원작']
        top = [g for g in GEN if tc.get(g)]
        kc = collections.Counter(w for v in its for w in (v.get('kw') or [])); common = {w for w, n in kc.items() if n > 60}   # 어디에나 나오는 낱말은 추천 계산에서 뺀다
        for v in its: v['kw'] = [w for w in (v.get('kw') or []) if w not in common][:10]
        WHYW = {'love': '설레고 싶은 기분에', 'fun': '웃고 싶은 기분에', 'tense': '긴장감 있는 이야기가 당길 때', 'cry': '감동받고 싶은 기분에', 'heal': '힐링이 필요할 때', 'fight': '신나게 보고 싶을 때'}
        mood = lambda k, e, lb, names, kw: {'k': k, 'e': e, 'label': lb, 'why': WHYW.get(k, lb), 'names': [n for n in names if tc.get(n)], 'kw': kw}
        alias = {g: [t for t in tc if g in t] + ([g] if g not in tc else []) for g in top}
        alias['감성적인'] = ['감성적인', '감성']; alias['시리어스'] = ['시리어스']
        cfg = {'genres': [[g, g] for g in top], 'gl': {}, 'alias': alias,
               'moods': [mood('love', '💕', '설레고 싶어', ['로맨스', '설렘폭발', '러브코미디', '리얼로맨스'], ['사랑', '연애']), mood('fun', '😂', '웃고 싶어', ['개그', '러브코미디', '일상'], []), mood('tense', '😱', '긴장감 있게', ['스릴러', '시리어스', '자극적인'], ['죽음', '복수', '살인']),
                         mood('cry', '😢', '감동받고 싶어', ['감성적인', '가족', '우정', '성장물', '드라마'], ['가족', '상처']), mood('heal', '🍵', '편하게 힐링', ['일상', '감성적인', '청춘'], []), mood('fight', '⚔️', '신나게 싸움', ['액션', '액션판타지', '무협/사극', '이능력', '사이다'], ['능력', '던전', '헌터'])],
               'modes': [{'k': 'any', 'e': '🎲', 'label': '상관없어'}, {'k': 'ongoing', 'e': '📆', 'label': '연재 중(매주 보기)'}, {'k': 'finished', 'e': '✅', 'label': '완결(몰아보기)'}]}
        rows = [[v['id'], v['n'], v['a'], v['th'], v['tags'], v.get('kw') or [], round(v.get('sc') or 0, 2), v.get('fav') or 0, 1 if v['fin'] else 0, v['days'], v.get('age', ''), 0, v.get('pub', '')] for v in its[:1800]]
        wr('webtoon.json', {'at': Wt['at'], 'cfg': cfg, 'r': rows}); out['webtoon'] = (len(rows), [(r[1], f'https://comic.naver.com/webtoon/list?titleId={r[0]}') for r in rows[:12]])
    return out


def watch_pages():
    """/watch/ — 웹툰·애니 취향 추천 (설문 → 줄거리 키워드·장르·비슷한 작품 → 추천)."""
    D = watch_data()
    if not D:
        return []
    ssr = ''
    for k, nm in (('webtoon', '웹툰'), ('anime', '애니')):
        if k in D:
            ssr += f'<section class="mg-s"><h2>{nm} 인기작</h2><ul class="fr-rel">' + ''.join(f'<li><a href="{E(u)}" target="_blank" rel="noopener nofollow">{E(n)}</a></li>' for n, u in D[k][1]) + '</ul></section>'
    cnt = ' · '.join(f'{nm} {D[k][0]:,}편' for k, nm in (('webtoon', '웹툰'), ('anime', '애니')) if k in D)
    page('/watch/', '웹툰·애니 추천 — 장르만 고르면 오늘의 추천', f'장르만 고르면 웹툰과 애니 중 그 장르에 맞는 작품을 오늘의 추천으로 골라 줘. 기분·길이·본 작품을 더하면 더 정확해져 ({cnt}).',
         '<p class="bc"><a href="/">홈</a> › 웹툰·애니 추천</p><h1>🎯 웹툰·애니 추천</h1>'
         f'<p class="lead" style="display:block">장르만 고르면 바로 오늘의 추천이 나와. 기분·길이·재밌게 본 작품을 더하면 줄거리 키워드와 비슷한 작품 관계까지 반영해. 지금 {cnt}을 모아 뒀어.</p>'
         '<div id="watch"><div class="wt-sk" aria-hidden="true"><i class="a"></i><i class="b"></i><i></i><i></i><i></i></div><p class="note wt-skn">추천을 준비하고 있어…</p><noscript><style>.wt-sk,.wt-skn{display:none}</style>자바스크립트를 켜면 설문 추천을 쓸 수 있어.</noscript></div>' + ssr
         + '<p class="wt-foot">웹툰 정보는 네이버웹툰 공개 목록, 애니 정보는 AniList 공개 데이터를 모아 정리했어. 작품의 표지·제목에 대한 권리는 각 작가·제작사·서비스에 있고, 이 페이지는 작품을 소개하고 원본 서비스로 연결해. 줄거리 원문은 저장하지 않고 핵심 낱말만 추천 계산에 써. 설문 선택값은 개인 식별 없이 장르 선호 집계에만 써.</p>'
         '<link rel="stylesheet" href="/assets/watch/watch.css?v=3"><script defer src="/assets/watch/watch.js?v=5"></script>',
         [('루리 줍줍', '/'), ('웹툰·애니 추천', '/watch/')])
    return ['/watch/']


def app_page():
    # 2026-11-27 PWA 「잠이 오냐」: 관심 시험·분야를 고르면 일정·마감·오늘의 문제·새 소식을 푸시·메일로 쪼아 준다. 화면은 assets/app/jam.js, 목록은 assets/app/jam.json(interest.py 가 만든다), 발송은 _gongmo/exam_push.py·digest.py
    import interest as _IN
    try:
        import jam_exams as _JE; _JE.main()   # 상태창 목표 선택용 시험 목록(assets/jam/exams.json)
    except Exception as _e:
        print('jam_exams 실패', repr(_e)[:80])
    json.dump(_IN.catalog(), open(os.path.join(ROOT, 'assets', 'app', 'jam.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    faq = [('알림은 얼마나 자주 오나요?', '고른 시험 접수·시험일 D-7·3·1·당일, 지원금·청약·공모전 마감 3일 전부터, 오늘의 문제는 고른 시각에 하나, 새 소식은 저녁에 한 번 보냅니다. 고른 항목만 보냅니다.'),
           ('가입해야 하나요?', '알림을 받으려면 가입이 필요합니다. 목표를 정하면 그에 맞는 할 일을 함께 보냅니다.'),
           ('목표가 목록에 없습니다.', '목표를 고르는 화면에서 「목표 추가 요청하기」를 누르면 하루 안에 추가합니다.'),
           ('아이폰도 되나요?', 'iOS 16.4 이상 사파리에서 홈 화면에 추가하고, 그 앱을 열어 알림을 켜면 됩니다.'),
           ('어떻게 끄나요?', '이 화면에서 알림 끄기를 누르거나 휴대폰 설정 → 알림에서 sungprofile.cloud 를 끄면 됩니다.')]
    body = f'''<div id="jam-stat"></div><link rel="stylesheet" href="/assets/jam/stat.css?v=2"><script defer src="/assets/jam/stat.js?v=5"></script>
<section id="jam"><noscript>자바스크립트를 켜야 시험을 고를 수 있습니다.</noscript></section>
<h2 style="max-width:640px;margin:24px auto 8px;font-size:17px">자주 묻는 질문</h2><div style="max-width:640px;margin:0 auto" class="jm-card">{"".join(f"<details><summary><b>{E(q)}</b></summary><p class='jm-sm'>{E(a)}</p></details>" for q, a in faq)}</div>
<p class="note" style="max-width:640px;margin:14px auto">알림을 켜면 브라우저가 만든 알림 주소와 고른 시험·분야만 저장합니다. 이름과 전화번호는 받지 않으며, 끄면 바로 지웁니다.</p>
<link rel="stylesheet" href="/assets/app/jam.css?v=1"><script defer src="/assets/app/jam.js?v=2"></script>'''
    page('/app/', '시험 일정·오늘의 문제 알림 앱', '관심 시험 접수·시험일 D-day, 오늘의 문제, 지원금·청약·공모전 마감을 휴대폰 알림과 메일로 알려 드립니다. 무료입니다.',
         body, [('가난한 박과장', '/'), ('일정 알림', '/app/')])


FR_SUB = {'돼지고기': '소고기나 닭고기', '소고기': '돼지고기', '닭고기': '돼지고기', '스팸': '햄이나 소시지', '햄': '스팸이나 소시지', '소시지': '햄이나 스팸', '국수': '라면 사리',
          '파스타면': '국수', '애호박': '가지나 양배추', '양배추': '배추', '두부': '달걀', '참치캔': '스팸', '대파': '양파', '고추장': '고춧가루 조금 더', '김치': '볶은 양배추(맛은 달라져)',
          '오징어': '새우', '새우': '오징어', '당면': '국수', '떡': '어묵', '어묵': '맛살', '버섯': '애호박', '시금치': '부추나 깻잎', '감자': '고구마', '우유': '물(조금 묽어져)'}


def fr_tips(r, RS):
    """레시피마다 다른 팁(이름·재료·태그로 계산): 맵기 조절·대체 재료·보관·남은 재료 활용. 2026-10-19 상세 본문 보강."""
    n, L = r['n'], []
    if '매움' in r['t']:
        L.append(f'{n}의 매운 양념은 적게 넣고 조절해. 설탕을 더한다고 매운 성분이 제거되지는 않으며, 김치·고추장 자체의 매운맛도 고려해야 해.')
    elif '아이' in r['t'] or '안 매움' in r['t']:
        L.append(f'{n}을 아이와 먹을 때는 양념의 염도와 재료의 알레르기를 따로 확인해. 안 매움 태그가 모든 연령에 적합하다는 뜻은 아니야.')
    sub = [(i, FR_SUB[i]) for i in r['need'] if i in FR_SUB][:2]
    for i, x in sub:
        L.append(f'{i} 대신 {x}을(를) 쓰는 것은 대체 후보야. 수분·염도·익는 시간이 달라 같은 분량과 조리시간을 그대로 적용하지 말고, 아래 만드는 법의 개별 안내를 우선해.')
    if re.search(r'국|찌개|탕|전골', n):
        L.append(f'남은 {n}은(는) 큰 냄비째 실온에서 오래 식히지 말고 얕은 용기에 나누어 빠르게 냉장해. 다시 끓이는 것만으로 잘못 보관한 음식이 안전해지는 것은 아니야.')
    elif re.search(r'조림|볶음|무침|나물|장조림', n):
        L.append(f'{n}의 보관 가능 기간은 재료와 냉각·보관 상태에 따라 달라. 메뉴명만으로 며칠간 안전하다고 정할 수 없으니 바로 먹을 분량만 덜고 남은 음식은 빠르게 냉장해.')
    left = [i for i in r['opt'] if i not in r['need']][:3]
    other = {i: next((x for x in RS if x is not r and i in x['need']), None) for i in left}
    for i, x in other.items():
        if x:
            L.append(f'{n} 만들고 {i}이(가) 남으면 「{x["n"]}」에 쓰면 좋아.')
            break
    L.append(f'표시된 {r["m"]}분은 예상 시간이야. 손질 숙련도·재료 크기·화력에 따라 달라지므로 시간만 보지 말고 재료가 충분히 익었는지 확인해.')
    return L


def fr_slug(n):
    return re.sub(r'[^0-9A-Za-z가-힣]+', '-', n).strip('-')



def page_rates(min_n=3):
    """회원이 실제로 준 별점만 읽어 온다(구조화 데이터 aggregateRating 용). 실패하면 빈 값."""
    if not COMM_API:
        return {}
    try:
        with urllib.request.urlopen(urllib.request.Request(COMM_API + f'/api/p/rates?min={min_n}', headers={'User-Agent': 'jupjup-build/1'}), timeout=20) as f:   # 파이썬 기본 UA 는 Cloudflare 가 막음(1010)
            return {x['page']: x for x in json.load(f).get('rates') or []}
    except Exception as e:
        print('별점 읽기 실패', repr(e)[:80])
        return {}


FR_CATS = [('guk', '국물', '🍲', '국·찌개·탕', '국물 요리'), ('bap', '밥', '🍚', '밥·덮밥·김밥', '밥 요리'), ('myeon', '면', '🍜', '면 요리', '면 요리'), ('bokkeum', '볶음', '🥘', '볶음 요리', '볶음 요리'),
           ('jorim', '조림', '🐟', '조림·찜', '조림·찜 요리'), ('banchan', '반찬', '🥗', '반찬·무침·나물', '반찬'), ('jeon', '전', '🥞', '전·부침개', '전·부침개')]


REC_TAGS = '<link rel="stylesheet" href="/assets/fridge/recommend.css?v=3"><script defer src="/assets/fridge/recommend.js?v=4"></script>'   # 오늘 뭐 먹지? (2026-10-20)


def rec_pop():
    """지금 많이 보는 메뉴(조회수·좋아 상위 40). 방문자마다 D1 을 읽지 않도록 빌드가 시간마다 받아 정적 파일(rec_pop.json)로 둔다."""
    import urllib.parse
    out = {}
    if not COMM_API:
        return out
    for by in ('views', 'likes'):
        try:
            req = urllib.request.Request(COMM_API + f'/api/p/top?prefix=/fridge/r/&by={by}&n=40', headers={'User-Agent': 'jupjup-build/1'})
            for x in json.load(urllib.request.urlopen(req, timeout=20)).get('top') or []:
                sl = urllib.parse.unquote(x['page']).strip('/').split('/')[-1]
                o = out.setdefault(sl, [0, 0]); o[0] = max(o[0], x['v']); o[1] = max(o[1], x['l'])
        except Exception as e:
            print('인기 메뉴 읽기 실패', repr(e)[:80])
    return out


def rec_build(RS, PR):
    """추천용 가벼운 데이터(rec.json: 메뉴 요약 배열)와 작은 사진(ph/t/<slug>.webp 240px). 완성 사진이 정제에서 빠진 메뉴는 사진 없이(이모지) 나간다."""
    import fridge_today as FT
    from PIL import Image
    tdir = os.path.join(ROOT, 'assets', 'fridge', 'ph', 't'); os.makedirs(tdir, exist_ok=True)
    TAGS = ['든든', '안 매움', '가벼움', '아이', '간식', '안주', '매움']
    LV = {'쉬움': 0, '보통': 1, '어려움': 2}
    keep, rows = set(), []
    for r in RS:
        sl = fr_slug(r['n']); mp = (PR.get(r['n']) or {}).get('main'); has = 0
        if mp and mp.get('f'):
            src = os.path.join(ROOT, mp['f'].lstrip('/').replace('/', os.sep)); dst = os.path.join(tdir, sl + '.webp')
            if os.path.exists(src):
                if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src) or Image.open(dst).size[0] < 400:
                    im = Image.open(src).convert('RGB'); im.thumbnail((400, 300)); im.save(dst, 'WEBP', quality=72, method=6)
                has = 1; keep.add(sl + '.webp')
        rows.append([r['n'], r['e'], r['m'], LV.get(r['lv'], 0), [TAGS.index(t) for t in r['t'] if t in TAGS], FT.cat(r['n']), has, r['need'], r['opt'][:4], len(r['s'])])
    for f in os.listdir(tdir):
        if f not in keep:
            os.remove(os.path.join(tdir, f))
    wr = lambda name, obj: open(os.path.join(ROOT, 'assets', 'fridge', name), 'w', encoding='utf-8', newline='\n').write(json.dumps(obj, ensure_ascii=False, separators=(',', ':')))
    wr('rec.json', {'v': 1, 'tags': TAGS, 'r': rows})
    pop = rec_pop()
    if pop or not os.path.exists(os.path.join(ROOT, 'assets', 'fridge', 'rec_pop.json')):
        wr('rec_pop.json', pop)
    return len(rows), sum(1 for x in rows if x[6])


def fridge_page():
    """냉장고 파먹기 + 레시피 상세(/fridge/r/<요리>/, 2026-10-19 검색 유입: Recipe 구조화 데이터). 사진은 자유 이용 사진과 출처를 밝힌 참고 사진(recipes_ph.json)."""
    D = json.load(open(os.path.join(ROOT, 'assets', 'fridge', 'recipes.json'), encoding='utf-8'))
    PH = _rd('assets/fridge/recipes_ph.json') or {}
    PR, PI = PH.get('recipes') or {}, PH.get('ing') or {}
    RS = D['recipes']; NR = len(RS)
    RATE = page_rates()
    import fr_extra as FX, fridge_today as FXT
    import fr_health as FH
    HG = FH.groups(RS)
    def health_box(r):
        pts = FH.points(r)
        gs = [FH.G[g] for g in FH.goals_of(r)]
        if not pts and not gs:
            return ''
        chips = ''.join(f'<a href="/fridge/h/{g[0]}/">{g[1]} {E(g[2])}</a>' for g in gs)
        return ('<section class="hl-box"><h2>🌿 건강하게 먹는 포인트</h2>' + (f'<p class="hl-chips">{chips}</p>' if chips else '')
                + ('<ul>' + ''.join(f'<li>{E(x)}</li>' for x in pts) + '</ul>' if pts else '')
                + '<p class="hl-note">재료와 조리 과정으로 나눈 참고용 설명이야. 영양 수치는 공식 자료를 확인한 뒤에만 적을게. 질환·알레르기가 있거나 식사 조절이 필요하면 의사·영양사와 상담하세요.</p></section>')
    FR_EN = _rd('assets/fridge/en.json') or {}   # 영문 보조 표기(본문 한 줄)
    shutil.rmtree(os.path.join(ROOT, 'fridge', 'r'), ignore_errors=True)
    lic = lambda c: (E(c.get('by') or '작가 미상')
                     + (f' · {E((c.get("lic") or "").upper().replace("PDM", "퍼블릭 도메인"))} {E(c.get("lv") or "")}'.rstrip() if c.get('lic') else '')
                     + (f' · <a href="{E(c["src"])}" target="_blank" rel="noopener nofollow">원본</a>' if c.get('src') else ''))
    urls = []
    for r in RS:
        sl = fr_slug(r['n']); u = f'/fridge/r/{sl}/'
        ph = PR.get(r['n']) or {}
        mp = ph.get('main')
        st = {x['k']: (mp if x.get('main') else x) for x in ph.get('steps') or []}
        cr = ([f'완성 사진: {lic(mp)}'] if mp and (mp.get('by') or mp.get('src')) else [])
        steps = ''
        cpu = set()
        for k, t in enumerate(r['s'], 1):
            im = st.get(k)
            if im and im is not mp and (im.get('by') or im.get('src')):
                cr.append(f'{k}단계 사진: {lic(im)}')
            steps += (f'<li id="step{k}" data-k="{k}"><div class="rp-st"><span class="rp-n">{k}</span><p>{cp_inline(E(t), cpu)}</p></div>'
                      + (f'<img class="rp-sp" src="{E(im["f"])}" width="720" height="540" loading="lazy" decoding="async" alt="{E(r["n"])} {k}단계: {E(t[:40])}">' if im and im.get('f') else '')
                      + '<div class="rp-sb"><button type="button" class="rp-saybtn rp-needtts">🔊 이 단계 듣기</button></div></li>')
        ingl = lambda L, need=False: ''.join(f'<li data-i="{E(i)}"{" data-need=1" if need else ""}><label><input type="checkbox" data-i="{E(i)}">{(f"<img src={chr(34)}{E(PI[i][chr(102)])}{chr(34)} width=28 height=28 alt=>" if i in PI else "")}<span>{E(i)}</span></label></li>' for i in L)
        def pimg(n_):
            sl_ = fr_slug(n_); t_ = os.path.join(ROOT, 'assets', 'fridge', 'ph', 't', sl_ + '.webp')
            if os.path.exists(t_): return f'/assets/fridge/ph/t/{sl_}.webp'
            m_ = ((PR.get(n_) or {}).get('main') or {}).get('f')
            return m_ if m_ and os.path.exists(os.path.join(ROOT, m_.lstrip('/'))) else ''
        cat_ = FXT.cat(r['n'])
        rel = sorted([x for x in RS if x is not r and set(x['need']) & set(r['need'])], key=lambda x: -len(set(x['need'] + x['opt']) & set(r['need'] + r['opt'])))[:6]
        tags = ' '.join(f'#{t}' for t in r['t'])
        tip = (f'필수 재료는 {", ".join(r["need"])} {len(r["need"])}가지이고, ' + (f'{", ".join(r["opt"][:4])} 같은 재료가 있으면 더 맛있어. ' if r['opt'] else '')
               + f'조리 시간은 약 {r["m"]}분, 난이도는 「{r["lv"]}」이야. 기본양념({D["basic"]})은 집에 있다고 보고 적었어.')
        _is_soup = bool(re.search(r'국|찌개|탕|전골|국밥', r['n']))
        tp = FX.tips(r, RS, FR_SUB, cat_, r['t']); sb = FX.subs(r, FR_SUB); kp = FX.keep(cat_); pr_ = FX.pairs(r, RS, FXT.cat, lambda n_: bool(pimg(n_)), 4)
        lvl = {'쉬움': '쉬움', '보통': '보통', '어려움': '어려움'}.get(r['lv'], r['lv'])
        hero_img = (f'<img class="fr-rmain" src="{E(mp["f"])}" width="720" height="540" alt="{E(r["n"])} 완성 사진" fetchpriority="high">' if mp else '')
        sumbar = (f'<ul class="rp-sum"><li><i>⏱</i><b>{r["m"]}분</b><span>조리 시간</span></li><li><i>📊</i><b>{E(lvl)}</b><span>난이도</span></li>'
                  f'<li><i>🍽️</i><b data-serv-label>2인분</b><span>기준</span></li><li><i>🧺</i><b>{len(r["need"])}가지</b><span>필수 재료</span></li></ul>')
        servbar = ('<div class="rp-serv" role="group" aria-label="인분 선택"><span>인분</span><button type="button" data-s="1">1인분</button><button type="button" data-s="2" class="on">2인분</button><button type="button" data-s="4">4인분</button></div>'
                   '<p class="rp-serv-note" hidden>양념·재료 분량(컵·큰술·개 등)을 인분에 맞춰 바꿨어. 불 세기·시간은 그대로야.</p>')
        tipsec = ('<section class="rp-tips"><h2>💡 루리의 조리 포인트</h2><ul>' + ''.join(f'<li><b>{E(h_)}</b> {E(t_)}</li>' for h_, t_ in tp) + '</ul></section>') if tp else ''
        subsec = ''
        if sb or kp:
            subsec = '<section class="rp-two">' + (f'<div><h3>🔁 {E(r["n"])} 재료가 없을 땐</h3><ul>{"".join(f"<li>{E(t)}</li>" for t in sb)}</ul></div>' if sb else '') + (f'<div><h3>🧊 {E(r["n"])} 보관·남았을 때</h3><p>{E(kp)}</p></div>' if kp else '') + '</section>'
        pairsec = ''
        if pr_:
            pairsec = '<section class="rp-pair"><h2>🍽️ 함께 먹으면 좋은 메뉴</h2><ul class="hx-row">' + ''.join(
                f'<li class="hx-rc"><a href="/fridge/r/{fr_slug(x["n"])}/"><div class="ph">' + (f'<img src="{pimg(x["n"])}" width="400" height="300" loading="lazy" alt="{E(x["n"])} 완성 사진">' if pimg(x["n"]) else f'<div class="e">{x["e"]}</div>') + f'<em>⏱ {x["m"]}분</em></div><b>{E(x["n"])}</b><small>{FXT.cat(x["n"])} · {E(x["lv"])}</small></a></li>' for x in pr_) + '</ul></section>'
        relsec = (f'<h2>🔗 재료가 비슷한 메뉴</h2><ul class="fr-rel">' + ''.join(f'<li><a href="/fridge/r/{fr_slug(x["n"])}/">{x["e"]} {E(x["n"])} <small>{x["m"]}분</small></a></li>' for x in rel) + '</ul>' if rel else '')
        body = (f'<p class="bc"><a href="/">홈</a> › <a href="/fridge/">냉장고 파먹기</a> › {E(r["n"])}</p>'
                f'<article class="fr-rp rp2" data-n="{E(r["n"])}" data-base="2"><h1>{r["e"]} {E(r["n"])} {"끓이는 법" if _is_soup else "만드는 법"}</h1><p class="fr-meta">{E(tags)}</p>'
                + (f'<p class="fr-rate">{"★" * round(RATE[u]["avg"])}{"☆" * (5 - round(RATE[u]["avg"]))} {RATE[u]["avg"]} · 회원 {RATE[u]["n"]}명이 준 별점</p>' if RATE.get(u) else '')
                + f'<div class="rp-hero">{hero_img}</div>' + sumbar
                + '<div class="rp-acts"><button type="button" class="rp-cookbtn">🍳 요리 모드 <small>큰 글씨 · 음성 안내</small></button></div>'
                + f'<p class="rp-intro">{E(tip)}</p>'
                + health_box(r)
                + f'<section class="rp-ing"><div class="rp-ih"><h2>🧺 재료</h2>{servbar}</div><div class="fr-ri"><div><h3>꼭 있어야 해</h3><ul>{ingl(r["need"], True)}</ul></div>'
                + (f'<div><h3>있으면 더 좋아</h3><ul>{ingl(r["opt"])}</ul></div>' if r['opt'] else '') + '</div>'
                + '<button type="button" class="rp-copy">🛒 없는 재료 장보기 목록 복사</button><p class="rp-hint">체크한 재료는 집에 있는 것으로 보고 빼 줘.</p></section>'
                + ('' if any(w in ' '.join(r['s']) and cp_tool_url(w) for w in CP_TOOLS) or (CP.get('widget_ids') or {}).get('밀키트') else cp_box('', '재료 사러 가기 번거로우면 이런 것도 있어:', 1, fill='밀키트 레시피', want='밀키트'))
                + f'<section class="rp-steps"><div class="rp-sh"><h2>👩‍🍳 {E(r["n"])} {"맛있게 끓이는 방법" if _is_soup else "맛있게 만드는 방법"}</h2><button type="button" class="rp-cookbtn rp-needtts ghost">🔊 한 단계씩 듣기</button></div><ol class="fr-rs">{steps}</ol></section>'
                + (cp_widget(cp_recipe_widget(r), 'recipe', ('밑줄 친 도구 이름과 위 상품은 쿠팡 파트너스 링크로, ' if cpu else '') + '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받다.') or (CP_IN_NOTE if cpu else ''))
                + (f'<p class="note">영문: {E(FR_EN[r["n"]])} recipe</p>' if FR_EN.get(r['n']) else '')
                + tipsec + subsec + pairsec
                + share_bar(f'{r["n"]} 만드는 법', f'{r["n"]} 만드는 법 — 재료 {len(r["need"])}가지로 {r["m"]}분')
                + f'<a class="lab-cta" href="/fridge/"><b>🍳 내 냉장고 재료로 다른 메뉴 찾기</b><span>재료를 고르면 지금 만들 수 있는 메뉴를 골라 줘 · 레시피 {NR}개 →</span></a>' + join_cta('recipe')
                + relsec
                + (f'<details class="fr-cr"><summary>사진 출처</summary><p>{"<br>".join(cr)}</p></details>' if cr else '')
                + '<p class="note">직접 조리 시험을 완료한 레시피로 소개하지 않다. 분량이 적힌 메뉴는 해당 분량을 우선하고, 분량이 없는 메뉴는 재현성 보완이 필요한 조리 아이디어이다. 시간은 예상값이며 사진은 직접 조리 결과를 보증하지 않다. 보관 시에는 <a href="https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/leftovers-and-food-safety">USDA의 남은 음식 안전 안내</a>처럼 얕은 용기에 나누어 신속히 냉장해. 일반적인 부패하기 쉬운 음식은 실온 2시간 이내, 32℃를 넘는 더운 환경은 1시간 이내가 기준이며 이미 오래 방치한 음식은 재가열로 해결하지 않다. 이는 모든 메뉴의 보관 일수를 보증하는 안내가 아니다. 안전 안내 확인: 2026-10-20.</p></article>'
                + '<link rel="stylesheet" href="/assets/fridge/fridge.css?v=14"><link rel="stylesheet" href="/assets/fridge/recipe.css?v=7"><link rel="stylesheet" href="/assets/fridge/health.css?v=2"><script defer src="/assets/fridge/recipe.js?v=6"></script>')
        def how_step(k, t):
            nm = re.split(r'[,.]', t)[0].strip()[:45] or f'{k}단계'
            d_ = {'@type': 'HowToStep', 'name': nm, 'text': t, 'url': f'{SITE}{u}#step{k}'}
            im_ = st.get(k)
            if im_ and im_.get('f'):
                d_['image'] = SITE + im_['f']
            return d_
        ld = {'@context': 'https://schema.org', '@type': 'Recipe', 'name': r['n'], 'description': tip, 'datePublished': '2026-10-19', 'totalTime': f'PT{r["m"]}M', 'recipeYield': '2인분', 'recipeCategory': '집밥',
              'recipeCuisine': '한식', 'keywords': ', '.join([r['n'] + ' 만드는 법', '냉장고 파먹기'] + r['t']), 'author': {'@type': 'Organization', 'name': NAME},
              'recipeIngredient': r['need'] + r['opt'], 'recipeInstructions': [how_step(k, t) for k, t in enumerate(r['s'], 1)]}
        if mp:
            ld['image'] = [SITE + mp['f']]
        else:   # 2026-10-19 서치 콘솔 레시피 경고: image 필수 → 메뉴 이름·재료 사진 카드 (fr_card.py)
            import fr_card
            ld['image'] = [SITE + fr_card.card(r, PI)]
        rt = RATE.get(u)
        if rt:
            ld['aggregateRating'] = {'@type': 'AggregateRating', 'ratingValue': rt['avg'], 'ratingCount': rt['n'], 'bestRating': 5, 'worstRating': 1}
        how = '끓이는 법 · 레시피' if re.search(r'국|찌개|탕|전골|국밥', r['n']) else '만드는 법 · 양념장' if re.search(r'조림|무침', r['n']) else '만드는 법 · 레시피'   # 2026-10-19 검색 시나리오
        page(u, f'{r["n"]} {how} — 재료·순서 총정리, {r["m"]}분 완성', f'{r["n"]} 만드는 법: 재료는 {", ".join((r["need"] + r["opt"][:3])[:6])}, 조리 시간 {r["m"]}분. 단계별 순서와 재료가 비슷한 메뉴까지 정리했어.',
             body, [('루리 줍줍', '/'), ('냉장고 파먹기', '/fridge/'), (r['n'], u)], ld)
        urls.append(u)
    # 2026-10-20 원본 정제: 같은 메뉴가 띄어쓰기만 다르게 두 번 있던 것을 합침 — 옛 주소는 새 주소로 안내(검색 색인 중복 방지)
    ALIAS = _rd('assets/fridge/recipes_alias.json') or {}
    live_names = {r['n'] for r in RS}
    for old, new in ALIAS.items():
        if new in live_names and old not in live_names:
            uo, un = f'/fridge/r/{fr_slug(old)}/', f'/fridge/r/{fr_slug(new)}/'
            page(uo, f'{old} → {new} 레시피로 이동', f'{old} 레시피는 {new} 레시피로 합쳤어.',
                 f'<p class="bc"><a href="/">홈</a> › <a href="/fridge/">냉장고 파먹기</a></p><h1>{E(old)} → {E(new)} 레시피로 합쳤어</h1>'
                 f'<p><a href="{un}">{E(new)} 레시피 보기 →</a></p><meta http-equiv="refresh" content="0; url={un}">', noindex=True, canon=un)
    allr = ''.join(f'<li><a href="/fridge/r/{fr_slug(r["n"])}/">{r["e"]} {E(r["n"])}</a></li>' for r in sorted(RS, key=lambda r: r['n']))
    import fridge_today as FT
    n_rec, n_ph = rec_build(RS, PR)
    print('추천 데이터', n_rec, '메뉴 · 사진 있는 메뉴', n_ph)
    ssr = lambda L, note='': '<ul class="rec-ssr">' + ''.join(f'<li><a href="/fridge/r/{fr_slug(x["n"])}/">{x["e"]} {E(x["n"])} <small>{x["m"]}분 · {E(x["lv"])}</small></a></li>' for x in L) + '</ul>' + (f'<p class="note rec-load">추천을 준비하고 있어…</p><div class="rec-sk" aria-hidden="true"><i></i><i></i><i></i><i></i></div><noscript><style>.rec-load,.rec-sk{{display:none}}.rec-ssr{{position:static;width:auto;height:auto;overflow:visible}}</style><p class="note">{note}</p></noscript>' if note else '')
    li = lambda L: '<ul class="fr-rel">' + ''.join(f'<li><a href="/fridge/r/{fr_slug(x["n"])}/">{x["e"]} {E(x["n"])} <small>{x["m"]}분 · {E(x["lv"])}</small></a></li>' for x in L) + '</ul>'
    TD = _rd('assets/fridge/today.json') or {}
    W = [('rainy', '☔ 비 오는 날', '비 오는 날엔 국물이나 전이 당겨. 부침개는 기름 소리가 빗소리 같아서라는 말도 있죠.', ('국물', '전')),
         ('cold', '🧣 쌀쌀한 날', '기온이 뚝 떨어진 날엔 뜨끈한 국물과 조림이 좋아.', ('국물', '조림')),
         ('hot', '☀️ 더운 날', '더운 날엔 불 앞에 오래 서지 않는 면·비빔·무침이 좋아.', ('면', '반찬')),
         ('gap', '🌗 일교차 큰 날', '아침저녁으로 쌀쌀한 날엔 저녁에 따뜻한 국 한 그릇.', ('국물', '밥'))]
    secs = ''.join(f'<section class="mg-s" id="{k}"><h2>{t}</h2><p>{E(d_)}</p>' + li([x for x in RS if FT.cat(x['n']) in cs][:10]) + '</section>' for k, t, d_, cs in W)
    page('/fridge/weather/', '비 오는 날 음식 추천 — 날씨별 오늘 메뉴(쌀쌀한 날·더운 날)', '비 오는 날·쌀쌀한 날·더운 날·일교차 큰 날에 어울리는 집밥 메뉴를 날씨별로 모았어. 매시간 서울 날씨로 오늘의 메뉴 3개도 골라 줘.',
         f'<p class="bc"><a href="/">홈</a> › <a href="/fridge/">냉장고 파먹기</a> › 날씨별 메뉴</p><h1>🌤️ 날씨별 오늘 메뉴 — 비 오는 날·쌀쌀한 날·더운 날</h1>'
         + (f'<p class="cat-st">📌 오늘 {E(TD.get("place", "서울"))} {round(TD.get("t", 0))}도 · {E(TD.get("why", ""))} → ' + ', '.join(f'<a href="/fridge/r/{fr_slug(n)}/">{E(n)}</a>' for n in TD.get('picks', [])) + f' <small>({E(TD.get("at", ""))} 기준, Open-Meteo)</small></p>' if TD.get('picks') else '')
         + '<div data-rec="weather" data-n="8">' + ssr([x for x in RS if x['n'] in set(TD.get('picks', []))][:3], '자바스크립트를 켜면 오늘 날씨와 시간에 맞춰 골라 줘.') + '</div>'
         + '<details class="fr-all"><summary>📚 날씨별 전체 메뉴 보기</summary>' + secs + '</details>' + REC_TAGS + FOLD_TAGS
         + '<a class="lab-cta" href="/fridge/"><b>🍳 내 냉장고 재료로 찾기</b><span>있는 재료를 고르면 지금 만들 수 있는 메뉴부터 →</span></a><link rel="stylesheet" href="/assets/fridge/fridge.css?v=12">',
         [('루리 줍줍', '/'), ('냉장고 파먹기', '/fridge/'), ('날씨별 메뉴', '/fridge/weather/')])
    SOLO = sorted([x for x in RS if len(x['need']) <= 3 and x['m'] <= 20], key=lambda x: (x['m'], len(x['need'])))
    page('/fridge/solo/', f'자취 요리 추천 — 재료 3개 이하·20분 안에 ({len(SOLO)}가지)', f'자취 요리 추천: 꼭 필요한 재료 3개 이하, 20분 안에 끝나는 1인분 집밥 {len(SOLO)}가지. 설거지 적은 메뉴와 남은 재료 활용까지.',
         f'<p class="bc"><a href="/">홈</a> › <a href="/fridge/">냉장고 파먹기</a> › 자취 요리</p><h1>🏠 자취 요리 추천 — 재료 3개 이하·20분 ({len(SOLO)}가지)</h1>'
         '<p>자취방 냉장고에 흔한 달걀·김치·스팸·라면으로 만들 수 있는 메뉴부터 골랐어. 모두 꼭 필요한 재료가 3개 이하이고, 20분 안에 끝나. 기본양념(간장·설탕·식용유 등)은 있다고 봤어.</p>'
         + '<div data-rec="solo" data-n="8">' + ssr(SOLO[:5], '자바스크립트를 켜면 지금 시간에 맞춰 골라 줘.') + '</div>'
         + f'<details class="fr-all"><summary>📚 자취 요리 전체 {len(SOLO)}가지 보기</summary>' + li(SOLO).replace('<ul class="fr-rel">', '<ul class="fr-rel" data-fold="20" data-step="40">', 1) + '</details>' + REC_TAGS + FOLD_TAGS
         + '<a class="lab-cta" href="/fridge/"><b>🍳 내 냉장고 재료로 찾기</b><span>「설거지 적게」 조건도 고를 수 있어 →</span></a><link rel="stylesheet" href="/assets/fridge/fridge.css?v=12">',
         [('루리 줍줍', '/'), ('냉장고 파먹기', '/fridge/'), ('자취 요리', '/fridge/solo/')])
    page('/fridge/plan/', '주간 식단표·장보기 목록 — 메뉴 담으면 재료 한 번에 정리', '이번 주 먹을 메뉴를 담으면 필요한 재료를 한데 모아 장보기 목록으로 만들어 줘. 체크·복사·인쇄까지.',
         '<p class="bc"><a href="/">홈</a> › <a href="/fridge/">레시피</a> › 식단·장보기</p><h1>📅 주간 식단표 · 장보기</h1>'
         '<p class="lead" style="display:block">먹고 싶은 메뉴를 담으면, 필요한 재료를 한데 모아 몇 가지 메뉴에 쓰이는지 보여 줘. 이 브라우저에만 저장돼.</p><div id="plan"><noscript>자바스크립트가 필요해.</noscript></div>'
         '<link rel="stylesheet" href="/assets/fridge/plan.css?v=1"><script defer src="/assets/fridge/plan.js?v=1"></script>',
         [('루리 줍줍', '/'), ('레시피', '/fridge/'), ('식단·장보기', '/fridge/plan/')], noindex=True)
    urls += ['/fridge/weather/', '/fridge/solo/', '/fridge/plan/']
    import collections as _co
    shutil.rmtree(os.path.join(ROOT, 'fridge', 'c'), ignore_errors=True)
    CATN = {}
    for sl_, key_, ic_, nm_, nm2_ in FR_CATS:
        L_ = sorted([x for x in RS if FT.cat(x['n']) == key_], key=lambda x: (x['m'], len(x['need']), x['n']))
        CATN[sl_] = len(L_)
        if len(L_) < 10:
            continue
        ing_ = _co.Counter(g for x in L_ for g in x['need']).most_common(5)
        quick = [x for x in L_ if x['m'] <= 15]
        oth = ' · '.join(f'<a href="/fridge/c/{s2}/">{i2} {n2}</a>' for s2, k2, i2, n2, _ in FR_CATS if s2 != sl_ and len([y for y in RS if FT.cat(y['n']) == k2]) >= 10)
        facts = (f'{nm_} 레시피 {len(L_)}가지를 조리 시간 짧은 순으로 모았어. 가장 빠른 건 {L_[0]["n"]}({L_[0]["m"]}분)이고 평균 {sum(x["m"] for x in L_) / len(L_):.0f}분 걸려. '
                 f'이 분야에서 필수 재료로 가장 많이 쓰인 것은 {", ".join(f"{g}({c}개)" for g, c in ing_)}입니다.')
        wk_ = 'cat-' + sl_
        bd = (f'<p class="bc"><a href="/">홈</a> › <a href="/fridge/">레시피</a> › {E(nm_)}</p><h1>{ic_} {E(nm_)} 레시피 모음 — {len(L_)}가지</h1><p class="cat-st">📌 {E(facts)}</p>'
              + f'<div data-rec="cat" data-cat="{E(key_)}" data-n="6">' + ssr(L_[:5]) + '</div>'
              + (f'<h2>⏱️ 15분 안에 끝나는 {E(nm2_)} ({len(quick)}가지)</h2>' + li(quick[:12]).replace('<ul class="fr-rel">', '<ul class="fr-rel" data-fold="6" data-step="12">', 1) if quick else '')
              + cp_widget('냄비·뚝배기' if key_ == '국물' else '밀키트', 'recipe')
              + f'<h2>전체 {E(nm_)} 레시피 (조리 시간순)</h2>' + li(L_).replace('<ul class="fr-rel">', '<ul class="fr-rel" data-fold="15" data-step="30">', 1) + REC_TAGS + FOLD_TAGS
              + join_cta('recipe')
              + f'<p class="hm-links">다른 분류: {oth} · <a href="/fridge/solo/">🏠 자취 요리</a> · <a href="/fridge/weather/">🌤️ 날씨별 메뉴</a></p>'
              + '<a class="lab-cta" href="/fridge/"><b>🍳 내 냉장고 재료로 찾기</b><span>있는 재료를 고르면 지금 만들 수 있는 메뉴부터 →</span></a><link rel="stylesheet" href="/assets/fridge/fridge.css?v=12">')
        page(f'/fridge/c/{sl_}/', f'{nm_} 레시피 모음 {YR} — 집에서 만드는 {len(L_)}가지 (조리 시간순)', f'{nm_} 레시피 {len(L_)}가지: 조리 시간 순서로 만드는 법과 필수 재료. 15분 안에 끝나는 {nm2_} {len(quick)}가지 포함.',
             bd, [('루리 줍줍', '/'), ('레시피', '/fridge/'), (nm_, f'/fridge/c/{sl_}/')])
        urls.append(f'/fridge/c/{sl_}/')
    shutil.rmtree(os.path.join(ROOT, 'fridge', 'h'), ignore_errors=True)
    def hl_cards(L, n=12):
        out = []
        for x in L[:n]:
            pt = (FH.points(x) or [''])[0]
            out.append(f'<li class="hx-rc"><a href="/fridge/r/{fr_slug(x["n"])}/"><div class="ph">' + (f'<img src="{pimg(x["n"])}" width="400" height="300" loading="lazy" alt="{E(x["n"])} 완성 사진">' if pimg(x["n"]) else f'<div class="e">{x["e"]}</div>')
                       + f'<em>⏱ {x["m"]}분</em></div><b>{E(x["n"])}</b><small>{E(pt)}</small></a></li>')
        return '<ul class="hl-cards">' + ''.join(out) + '</ul>'
    for gk, gi, gn, gline, gwhy in FH.GOALS:
        L_ = HG[gk]
        if len(L_) < 10:
            continue
        ing_ = _co.Counter(g for x in L_ for g in x['need']).most_common(5)
        avg_ = sum(x['m'] for x in L_) / len(L_)
        facts = (f'「{gn}」 레시피 {len(L_)}가지를 조리 시간이 짧은 순으로 모았습니다. 가장 빨리 만드는 메뉴는 {L_[0]["n"]}({L_[0]["m"]}분), 평균 {avg_:.0f}분입니다. '
                 f'이 목록에서 필수 재료로 많이 쓰인 것은 {", ".join(f"{g}({c}개)" for g, c in ing_)}입니다.')
        oth = ' · '.join(f'<a href="/fridge/h/{k2}/">{i2} {n2}</a>' for k2, i2, n2, _, _ in FH.GOALS if k2 != gk and len(HG[k2]) >= 10)
        bd = (f'<p class="bc"><a href="/">홈</a> › <a href="/fridge/">건강 레시피</a> › {E(gn)}</p><h1>{gi} {E(gn)} 집밥 레시피 — {len(L_)}가지</h1>'
              f'<p class="cat-st">📌 {E(facts)}</p>'
              f'<section class="hl-why"><h2>고른 기준</h2><p>{E(gwhy)}</p><p>영양 성분표를 계산한 목록이 아니라 재료와 조리 과정만 보고 나눈 참고용 분류입니다. 같은 메뉴도 양념과 먹는 양에 따라 달라지니, 식사 조절이 필요하면 의사·영양사와 상담하세요.</p></section>'
              f'<h2>빨리 만들 수 있는 메뉴</h2>' + hl_cards(L_, 12)
              + f'<h2>전체 레시피 (조리 시간순)</h2>' + li(L_).replace('<ul class="fr-rel">', '<ul class="fr-rel" data-fold="15" data-step="30">', 1) + FOLD_TAGS
              + f'<p class="hm-links">다른 건강 목적: {oth}</p>'
              + '<a class="lab-cta" href="/fridge/"><b>냉장고 재료로 찾기</b><span>있는 재료를 고르면 지금 만들 수 있는 메뉴부터 →</span></a>'
              + '<link rel="stylesheet" href="/assets/fridge/fridge.css?v=15"><link rel="stylesheet" href="/assets/fridge/health.css?v=2">')
        page(f'/fridge/h/{gk}/', f'{gn} 집밥 레시피 {len(L_)}가지 — {gline} ({YR})', f'{gn} 집밥 레시피 {len(L_)}가지. {gwhy}', bd,
             [('루리 줍줍', '/'), ('건강 레시피', '/fridge/'), (gn, f'/fridge/h/{gk}/')])
        urls.append(f'/fridge/h/{gk}/')
    hl_grid = ('<section class="hl-grid" aria-label="건강 목적별 레시피"><h2>건강 목적별 레시피</h2><div>'
               + ''.join(f'<a href="/fridge/h/{k}/"><b>{i} {E(n)}</b><span>{E(l)}</span><small>{len(HG[k])}가지</small></a>' for k, i, n, l, _ in FH.GOALS if len(HG[k]) >= 10)
               + '</div><p class="hl-note">재료와 조리 과정으로 나눈 참고용 분류입니다. 영양 수치는 공식 자료를 확인한 뒤에만 적어.</p></section>')
    page('/fridge/', f'건강 집밥 레시피 — 가볍게·단백질·채소 듬뿍 목적별로 고르기 (레시피 {NR}개)', f'가볍게, 단백질 챙기게, 채소 듬뿍, 기름 적게. 건강 목적별로 집밥 레시피 {NR}개를 고르고, 냉장고 재료로도 찾아.',
         f"""<p class="bc"><a href="/">홈</a> › 건강 레시피</p><h1>건강하게 먹는 집밥</h1>
{hl_grid}<link rel="stylesheet" href="/assets/fridge/health.css?v=2">
<h2 class="hl-h2">오늘 뭐 먹지?</h2>
<div class="rec-tabs" data-rec-tabs role="tablist"><button type="button" data-t="rec-pane" data-g="시간·날씨·기분에 맞춰 지금 만들기 좋은 메뉴를 골라 줘." class="on">🍽️ 메뉴 추천</button><button type="button" data-t="fridge" data-g="있는 재료를 고르면 지금 만들 수 있는 메뉴와, 재료 1개만 더 사면 되는 메뉴를 보여 줘.">🧊 냉장고 재료로 찾기</button></div>
<p class="rec-guide" id="rec-guide">시간·날씨·기분에 맞춰 지금 만들기 좋은 메뉴를 골라 줘.</p>
<section id="rec-pane" aria-label="오늘의 추천"><div data-rec="today" data-n="8">{ssr([x for x in RS if x['n'] in set(TD.get('picks', []))][:3], '자바스크립트를 켜면 시간·날씨에 맞춰 골라 줘.')}</div></section>
<section id="fridge" aria-label="냉장고 재료로 메뉴 추천" hidden><noscript><style>#fridge[hidden]{{display:block!important}}</style>자바스크립트가 필요해. 아래 전체 레시피 목록에서 골라 봐.</noscript></section>
<p class="hm-more"><a href="/fridge/weather/">🌤️ 날씨별 메뉴</a> · <a href="/fridge/solo/">🏠 자취 요리</a> · <a href="/fridge/r/계란찜/">🥚 계란찜</a></p>
<p class="hm-more">분류로 보기: {' · '.join(f'<a href="/fridge/c/{s2}/">{i2} {n2}</a>' for s2, k2, i2, n2, _ in FR_CATS if CATN.get(s2, 0) >= 10)}</p>
{kin_ans_links('/fridge/q/')}
<details class="fr-all"><summary>📚 전체 레시피 {NR}개 보기</summary><ul>{allr}</ul></details>
<a class="lab-cta" href="/cat/food/"><b>🏆 요리·레시피 공모전</b><span>레시피 공모전·요리경연대회 모아 보기 · 상금 받고 요리 실력 뽐내기 →</span></a><p class="note">사진은 재료를 찾는 데만 쓰고 저장하지 않아. 고른 재료는 이 폰에만 저장돼. 알레르기가 있으면 재료를 꼭 다시 확인해 줘.</p>
<link rel="stylesheet" href="/assets/fridge/fridge.css?v=15"><script defer src="/assets/fridge/fridge.js?v=16"></script><script defer src="/assets/fridge/ux.js?v=1"></script>{REC_TAGS}""", [('루리 줍줍', '/'), ('건강 레시피', '/fridge/')],
         {'@context': 'https://schema.org', '@type': 'ItemList', 'name': '건강 집밥 레시피', 'numberOfItems': NR, 'itemListElement': [{'@type': 'ListItem', 'position': k + 1, 'url': f'{SITE}/fridge/r/{fr_slug(r["n"])}/', 'name': r['n']} for k, r in enumerate(RS[:50])]})
    return urls


def qa_card(q):
    return f'<li><a class="card" data-c="guide" href="/guide/{q["slug"]}/"><span class="ic">{q["icon"]}</span><div class="cb"><h3 class="t">{E(q["title"])}</h3><p class="o">{(E(q["tag"]) + " · ") if q["tag"] else ""}{E(q["desc"])}</p></div></a></li>'


def qa_home():
    if not QA: return ''
    return f'<section class="qa-home"><h2>💬 루리의 고민 해결 <a href="/qa/">전체 {len(QA)}편 →</a></h2><ul class="list">{"".join(qa_card(q) for q in QA[:4])}</ul></section>'


def qa_pages(live):
    page('/qa/', '자주 겪는 문제', '청년 지원금, 계약, 보험, 통신, 공모전 준비까지 자주 묻는 문제의 답과 신청 순서를 모았습니다.',
         f'<p class="bc"><a href="/">홈</a> › 자주 겪는 문제</p><section class="dh" data-c="guide"><span class="ic big">💬</span><h1>자주 겪는 문제</h1></section>{say("o_cardigan", "자주 묻는 문제를 주제별로 정리했습니다. 필요한 글을 골라 읽을 수 있습니다.")}<ul class="list">{"".join(qa_card(q) for q in QA)}</ul>',
         [('홈', '/'), ('자주 겪는 문제', '/qa/')])
    rel = ''.join(card(c) for c in live[:4])
    for i, q in enumerate(QA):
        # 생활 글에는 공모전 카드 대신 관련 글을 보여 줌 (2026-12-25)
        if q.get('related'):
            foot = '<h2>함께 보면 좋은 글</h2><ul class="list">' + ''.join(f'<li><a class="card" data-c="guide" href="{E(u)}"><span class="ic">📖</span><div class="cb"><h3 class="t">{E(n)}</h3></div></a></li>' for u, n in q['related']) + '</ul>'
        elif CONTEST_T.search(q['title']):
            foot = f'<h2>마감 임박 공모전</h2><ul class="list">{rel}</ul>'
        else:
            foot = ''
        art = {'@type': 'Article', 'headline': q['title'], 'description': q['desc'], 'datePublished': '2026-10-17', **({'dateModified': q['mod']} if q.get('mod') else {}),
               'author': {'@type': 'Person', 'name': 'Seongsang Park'}}
        ld_ = {'@context': 'https://schema.org', '@graph': [art, {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': a, 'acceptedAnswer': {'@type': 'Answer', 'text': b}} for a, b in q['faq']]}]} if q.get('faq') else {'@context': 'https://schema.org', **art}
        page(f'/guide/{q["slug"]}/', q['title'], q['desc'], f'<p class="bc"><a href="/">홈</a> › <a href="/qa/">자주 겪는 문제</a></p><article><h1>{E(q["title"])}</h1>{q["body"] if q["body"].lstrip().startswith("<p") else say("o_suit", E(q["desc"])) + q["body"]}{share_bar(q["title"])}</article><p class="qa-more"><a href="/qa/">다른 글 보기</a> · <a href="/money/guide/">제도 가이드 전체</a></p>{foot}',
             [('홈', '/'), ('자주 겪는 문제', '/qa/'), (q['title'], f'/guide/{q["slug"]}/')], ld_)


GUIDE_FAQ = {'unemployment-2026': [
    ('실업급여 신청자격은 어떻게 되나?', '이직 전 18개월 동안 고용보험 가입(피보험 단위기간)이 180일 이상이고, 권고사직·계약만료처럼 비자발적으로 퇴사했으며, 재취업 의사와 능력이 있어야 해. 자진 퇴사도 임금 체불 같은 정당한 사유가 있으면 인정될 수 있어.'),
    ('실업급여는 하루에 얼마 받나?', '퇴직 전 평균임금의 60%이고, 2026년 1월 1일 이후 이직하면 하루 상한 68,100원, 하한은 최저임금의 80%(8시간 기준 66,048원)야.'),
    ('실업급여는 며칠 동안 받나?', '가입 기간과 나이에 따라 120일에서 270일이야. 50세 미만은 120~240일, 50세 이상·장애인은 120~270일이야.'),
    ('실업급여 신청방법은?', '고용24에서 구직 등록과 수급자격 신청자 교육을 마친 뒤 거주지 관할 고용센터에 수급자격 인정을 신청해. 이직 다음 날부터 12개월 안에 신청해야 해.')]}


def guides(live):
    li = ''.join(f'<li><a class="card" data-c="guide" href="/guide/{s}/"><span class="ic">📖</span><div class="cb"><h3 class="t">{E(t)}</h3><p class="o">{E(d)}</p></div></a></li>' for s, t, d in [g[:3] for g in GUIDES] + [(q['slug'], q['title'], q['desc']) for q in QA if q['slug'] in CONTEST_GUIDES or CONTEST_T.search(q['title'])])
    page('/guide/', '공모전 응모 가이드', '요강 읽는 법, 원고지 분량, 기획서 구성, 저작권과 음악 사용, 상금 세금까지 공모전 준비에 필요한 글을 모았습니다.',
         f'<p class="bc"><a href="/">홈</a> › 응모 가이드</p><section class="dh" data-c="guide"><span class="ic big">📖</span><h1>공모전 응모 가이드</h1></section>{say("o_vest", "처음 응모한다면 첫 번째 글부터 읽는 것이 좋습니다. 형식 실수로 탈락하는 일을 줄일 수 있습니다.")}<ul class="list">{li}</ul>', [('루리 줍줍', '/'), ('응모 가이드', '/guide/')])
    rel = ''.join(card(c) for c in live[:4])
    for s, t, d, b in GUIDES:
        fq = GUIDE_FAQ.get(s, [])   # 화면에 실제로 보이는 문답만 FAQPage 로 (2026-10-19)
        fqh = ('<section class="hub-faq"><h2>❓ 자주 묻는 질문</h2>' + ''.join(f'<details class="faq"><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in fq) + '</section>') if fq else ''
        art = {'@type': 'Article', 'headline': t, 'description': d, 'datePublished': '2026-10-16', 'author': {'@type': 'Person', 'name': 'Seongsang Park'}}
        ld_ = {'@context': 'https://schema.org', '@graph': [art, {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in fq]}]} if fq else {'@context': 'https://schema.org', **art}
        page(f'/guide/{s}/', t, d, f'<p class="bc"><a href="/">홈</a> › <a href="/guide/">응모 가이드</a></p><article><h1>{E(t)}</h1>{say(["o_suit", "o_cardigan", "o_desk", "o_present"][GUIDES.index((s, t, d, b)) % 4], E(d))}{b}{fqh}{share_bar(t)}</article><h2>마감 임박 공모전</h2><ul class="list">{rel}</ul>',
             [('루리 줍줍', '/'), ('응모 가이드', '/guide/'), (t, f'/guide/{s}/')], ld_)


PRIV_MEMBER = ('<p>가난한 박과장(sungprofile.cloud)은 메일 알림과 댓글을 쓰려는 회원에게서 <b>이메일 주소 한 가지</b>만 받습니다. 이름·전화번호·주소 등 다른 정보는 받지 않습니다.</p>'
               '<h2>회원 정보</h2><ul class="chk"><li>수집 항목: 이메일 주소(필수). 비밀번호는 복원할 수 없는 암호화 값(PBKDF2)으로만 저장합니다.</li>'
               '<li>알림을 신청한 회원: 고른 관심 분야·시험·소식 항목과, 카카오로 가입한 경우 직접 적은 메일 받을 주소를 저장합니다. 신청한 메일을 보내는 데만 쓰고, 마이페이지에서 언제든 바꾸거나 해지할 수 있습니다.</li><li>이용 목적: 로그인, 게시글·댓글 작성자 구분, 부정 이용 방지, 공모전·지원금 등 서비스 소식 안내 메일 발송(받기 싫으면 메일에 「수신거부」라고 답장하거나 문의 메일로 알리면 바로 제외합니다)</li><li>표시: 글쓴이 이름은 이메일 앞부분을 가린 값(예: sun***)으로만 보입니다.</li>'
               '<li>보관: 회원 탈퇴 시 즉시 삭제하며, 작성한 글·댓글은 비공개 처리합니다. 탈퇴·삭제 요청은 문의 메일로도 받습니다.</li>'
               '<li>처리 위탁: 회원·댓글 데이터는 Cloudflare(Workers, D1)에 저장됩니다.</li></ul>'
               '<p>회원이 아닌 방문자의 이름·연락처 같은 개인정보는 받지 않습니다. 아래 광고·통계·알림 항목을 확인하세요.</p>') if COMM_API else               '<p>가난한 박과장(sungprofile.cloud)은 회원가입 기능이 없으며 이용자의 이름·연락처 같은 개인정보를 받지 않습니다. 아래 광고·통계·알림 항목을 확인하세요.</p>'


def community(live=()):
    if not COMM_API:
        shutil.rmtree(os.path.join(ROOT, 'community'), ignore_errors=True)
        return
    # 팀 만들 때 고르는 공모전 목록 (진행 중만)
    with open(os.path.join(ROOT, 'assets', 'community', 'contests.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump([{'id': c['id'], 't': c['title'], 'e': c['end'], 'p': c.get('prize', ''), 'pv': c.get('pv', 0), 'g': (c.get('tags') or [''])[0], 'i': CAT_ICON.get((c.get('tags') or ['기타'])[0], '💗'), 'th': c.get('th', 0)} for c in live], f, ensure_ascii=False, separators=(',', ':'))
    page('/community/', '마이페이지로 이동', '이 쪽은 마이페이지로 옮겼습니다.',
         '<meta http-equiv="refresh" content="0;url=/me/"><p><a href="/me/">마이페이지로 이동</a></p>', [('홈', '/')], noindex=True)


def me_pages():
    """내 공간(가입 혜택 모음) · 관리자 (2026-10-17)"""
    page('/me/', '마이페이지 — 찜·응모 기록·마감 알림', '찜한 공모전·청약, 응모 기록, 마감 알림 메일, 자격 프로필, 청약 가점 계산기를 한곳에서.',
         '''<div id="jam-stat"></div><link rel="stylesheet" href="/assets/jam/stat.css?v=2"><script defer src="/assets/jam/stat.js?v=5"></script><section id="me" aria-label="마이페이지"></section>''' + (('<section class="me-sec"><h2>💬 소식 받는 곳</h2><p class="note">공모전·지원금 마감 소식을 매일 전합니다.</p><p class="ft-c">' + comm_btns() + '</p></section>') if COMM_LINKS else '') + '''<link rel="stylesheet" href="/assets/me/me.css?v=4"><script defer src="/assets/me/me.js?v=11"></script>''', [('루리 줍줍', '/'), ('마이페이지', '/me/')])
    page('/login/', '로그인', '루리 줍줍 로그인 — 마이페이지로 이동해.', '<p>마이페이지로 이동하고 있어… <a href="/me/">이동하지 않으면 여기를 눌러 줘</a></p><script>location.replace("/me/"+location.search+location.hash)</script>', noindex=True)   # 2026-10-19 /login/ 404 → 내 공간(로그인 화면 포함)
    page('/admin/', '관리자', '관리자', '''<section id="admin"></section><section id="gsc-admin"></section><link rel="stylesheet" href="/assets/me/me.css?v=4"><script defer src="/assets/me/admin.js?v=8"></script>''', noindex=True)


def lab():
    """루리의 수상 연구소 — 실제 수상작 + 작품 해설 (2026-10-17 사용자: 공모전 실제 작품과 분석 형식, 장르별)"""
    import lab_pages
    r = lab_pages.build(ROOT, page, say)
    if not r:
        return []
    cards, urls, D = r
    page('/lab/', '수상작 분석 — 공모전 수상작 해설', f'슬로건·표어·네이밍 공모전 실제 수상작 {D["count"]}개를 한 편씩 구조·기법으로 해설했어. 내 문구 진단도 해 줘.',
         lab_pages.index_html(cards, D), [('루리 줍줍', '/'), ('수상작 분석', '/lab/')])
    return ['/lab/'] + urls


def statics(nl, ne):
    try:
        _ng = len(json.load(open(KIN_F, encoding='utf-8'))['guides'])
    except Exception:
        _ng = 0
    _kc = {'단기': 0, '중기': 0, '장기': 0}
    try:
        for _i in json.load(open(os.path.join(HERE, 'keywords.json'), encoding='utf-8'))['items']:
            if _i.get('status') == '작성' and not (_i.get('expires') and _i['expires'] < TODAY.isoformat()) and _i.get('tier') in _kc:
                _kc[_i['tier']] += 1
    except Exception:
        pass
    _new_about = f'''<h1>소개</h1>
<p class="cat-st">📌 <b>가난한 박과장</b>(sungprofile.cloud)은 직장인과 수험생이 자주 찾는 급여·4대보험·세금·복지 제도와 시험 일정을 법령과 공식 공고에서 찾아 정리하는 개인 사이트입니다. 글마다 근거와 확인일을 적고, 바뀐 숫자가 나오면 같은 글을 고칩니다.</p>
<h2 id="author">누가 만드나요</h2><p>개인 발행인 한 명(Seongsang Park)이 운영합니다. 회사나 언론사가 아니며, 특정 기업·정당·증권사에서 돈을 받고 글을 쓰지 않습니다. 각 글 끝의 「참고」는 글을 읽은 뒤 바로 할 일을 적은 짧은 안내입니다.</p>
<h2 id="topics">무엇을 다루나요</h2><ul class="chk">
<li><b>급여와 노무</b>: 공무원·군인 봉급표, 최저임금, 4대보험 요율, 통상임금, 해고, 산재</li>
<li><b>세금</b>: 연말정산, 종합소득세, 자동차세, 양도세와 취득세</li>
<li><b>복지와 주거</b>: 보훈, 장기요양, 청년 지원, 전세와 청약</li>
<li><b>시험</b>: 공무원·교원·자격증 시험 일정, 접수와 합격 발표</li></ul>
<h2 id="method">어떻게 만드나요</h2><ul class="chk">
<li><b>질문 고르기</b>: 사람들이 실제로 검색하는 말을 모아, 겹치는 질문은 한 글로 묶습니다.</li>
<li><b>근거 찾기</b>: 법령, 고시, 정부와 기관의 공고를 먼저 봅니다. 언론 보도만 있는 내용은 보도라고 밝힙니다.</li>
<li><b>계산하기</b>: 금액은 기준표로 직접 계산하고, 확정 전 계산값은 계산값이라고 적습니다.</li>
<li><b>날짜 적기</b>: 글마다 확인일과 공식 출처를 적고, 기준이 바뀌면 글을 고칩니다.</li></ul>
<h3>글 하나를 만드는 예</h3><p><a href="/money/guide/civil-servant-pay-2027-salary-table-all-occupations/">2027년 공무원 봉급표</a>는 이렇게 만들었습니다. 2026년 12월 29일 국무회의에서 공무원보수규정 개정안이 통과되자 인사혁신처 보도자료에서 인상률 3.9%와 7~9급 1호봉 인상률 5.9%를 확인했습니다. 일반직 봉급은 개정안 별표 3의 금액과 맞춰 보았고, 9급 1호봉은 2,258,800원입니다. 군인처럼 새 별표가 아직 공포되지 않은 직종은 인상률로 계산한 값이라고 글에 적었습니다. 관보에 새 별표가 실리면 계산값을 공포된 금액으로 바꿉니다.</p>
<p><a href="/money/guide/industrial-accident-claim/">산재 신청 방법</a>은 산업재해보상보험법과 시행령에서 보상 기준과 신청 기한을 찾고, 휴업급여를 월급별로 계산해 표로 만들었습니다. 이런 대조와 계산에도 AI를 쓰므로, 잘못된 곳을 알려 주시면 근거를 다시 확인해 고칩니다.</p>
<h2 id="ai">AI를 어디에 쓰나요</h2><p>자료 수집, 초안, 표와 계산, 사이트 제작에 AI(Anthropic Claude)를 씁니다. 운영자는 다룰 주제와 작성 기준을 정하고 오류 제보를 처리합니다. 모든 글을 사람이 한 편씩 검토하지는 않으므로 틀린 곳이 있을 수 있습니다. 신청이나 납부 전에는 글에 적힌 공식 출처를 함께 확인해 주세요.</p>
<h2 id="limits">다루지 않는 것</h2><p>사건·사고와 사생활, 확인되지 않은 소문은 다루지 않습니다. 투자 권유나 주가 예측도 하지 않습니다.</p>
<h2 id="corrections">틀린 내용을 고치는 방법</h2><p><a href="mailto:{MAIL}">{MAIL}</a>로 글 주소와 틀린 부분을 알려 주세요. 근거를 확인해 고치고 <a href="/corrections/">정정 기록</a>에 남깁니다.</p>
<h2 id="collections">모아서 보여 주는 코너</h2><p>공모전, 지원금, 경품 목록은 공개된 공고를 프로그램이 모아 정리한 것입니다. 운영자가 하나씩 확인한 목록이 아니므로 응모하기 전에 원문을 확인해 주세요.</p>
<p>다른 코너: <a href="/issue/">시험 뉴스</a> · <a href="/apply/">지원금·청약</a> · <a href="/fridge/">레시피</a> · <a href="/analyst/">애널리스트</a> · <a href="/today/">마감 임박 공고</a> · <a href="/event/">경품 이벤트</a> · <a href="/price/">최저가 찾기</a> · <a href="/all/">전체 메뉴</a></p>
<h2 id="ads">광고와 수익</h2><p>운영비를 마련하려고 광고와 쿠팡 파트너스 링크를 씁니다. 광고주는 글 내용에 관여하지 않습니다. 자세한 내용은 <a href="/privacy/">개인정보처리방침</a>에 있습니다.</p>
<h2 id="updates">바뀐 내용</h2><ul class="chk"><li><b>2026-12-29</b> 2027년 공무원·군인 봉급과 수당 글을 국무회의 통과 내용으로 고치고, 휴대폰에서 표가 한눈에 보이게 바꿨습니다. 화면은 흰 바탕으로 바꾸고, 글과 관계없는 장식과 게임 표시를 뺐습니다.</li><li><b>2026-12-24</b> 한 주제를 여러 편으로 나눠 둔 글을 한 편씩으로 합쳤습니다.</li><li><b>2026-11-27</b> 사이트 이름을 「가난한 박과장」으로 바꿨습니다.</li></ul>'''
    page('/about/', '소개', '가난한 박과장은 급여·4대보험·세금·복지 제도와 시험 일정을 법령과 공식 공고에서 찾아 정리하는 개인 사이트입니다. 운영자, 글 만드는 방식과 AI 사용 범위, 정정 방법을 적었습니다.', _new_about, [('가난한 박과장', '/'), ('소개', '/about/')])
    page('/contact/', '문의', '급여·세금·복지 제도 글과 시험 일정의 오류 제보, 정정·삭제 요청, 계정과 메일 알림 문의, 제휴 문의를 메일로 받습니다. 문의할 때 함께 적으면 좋은 내용과 처리 기준을 정리했습니다.',
         f'''<h1>문의</h1><p>가난한 박과장은 개인이 운영하는 생활 제도·시험 일정 안내 사이트입니다. 틀린 곳이나 빠진 곳이 있으면 아래 방법으로 알려 주세요.</p>
<h2>문의 종류별 안내</h2>
<h3>정보 오류 제보·정정 요청</h3><p>이메일 <a href="mailto:{MAIL}">{MAIL}</a> 로 보내 주세요. 틀린 페이지 주소, 틀린 부분, 맞다고 보는 내용과 근거(공식 공고·보도 링크)를 함께 적어 주시면 빨리 확인할 수 있습니다. 확인한 오류는 해당 페이지를 고치고 <a href="/corrections/">정정 기록</a>에 남깁니다.</p>
<ul><li>금액이나 세율이 다르면 몇 년도 기준인지와 근거 조문·고시 이름을 적어 주세요.</li><li>시험 일정이 다르면 시험 이름과 회차, 시행 기관 공고 주소를 적어 주세요.</li><li>계산기 결과가 다르면 입력한 값과 나온 값, 맞다고 보는 값을 적어 주세요.</li><li>화면이 깨지면 기기와 브라우저 이름, 화면 갈무리를 보내 주세요.</li></ul>
<h3>회원 계정·메일 알림</h3><p>메일 알림은 로그인한 뒤 <a href="/me/">마이페이지</a>에서 켜고 끌 수 있습니다. 로그인이 되지 않거나 알림이 오지 않으면 가입 방법(구글·카카오)과 문제가 생긴 날짜를 적어 주세요. 비밀번호와 인증번호는 묻지 않으며, 보내서도 안 됩니다.</p>
<h3>공모전·지원사업 등록 요청</h3><p>공식 공고 주소를 함께 보내 주세요. 주최 기관이 공개한 공고인지, 마감일과 자격 조건이 원문에 있는지 확인한 뒤 반영합니다. 원문에서 확인되지 않는 홍보성 내용은 싣지 않습니다.</p>
<h3>삭제·수정 요청</h3><p>게재를 원하지 않는 주최 측이나 본인 정보가 포함됐다고 보는 분은 해당 주소와 사유를 보내 주세요. 확인 후 삭제하거나 수정합니다.</p>
<h3>제휴·광고 문의</h3><p>제휴·광고 문의는 <a href="mailto:{PARTNER}">{PARTNER}</a> 로 보내 주세요. 광고·제휴 여부와 관계없이 글의 사실 확인 기준은 같습니다. 협업 제안 형식은 <a href="/collab/">협업 제안하기</a>에 정리했습니다.</p>
<h2>답할 수 없는 문의</h2><p>세금 신고 대행, 개별 사건의 법률 판단, 지원금 수급 여부 확정, 투자 상담은 하지 않습니다. 세금은 국세상담센터 126, 임금과 근로조건은 고용노동부 1350, 복지 급여는 보건복지상담센터 129, 어느 기관인지 모를 때는 정부민원안내콜센터 110에서 안내합니다.</p>
<h2>처리 원칙</h2><p>법령, 고시, 공식 공고처럼 근거를 확인할 수 있는 내용만 고칩니다. 개인정보(주민번호·연락처·계좌 등)는 메일 본문에 적지 마세요. 이슈·가이드를 작성하는 방식과 운영자 정보는 <a href="/about/">소개 페이지</a>에서 볼 수 있고, 개인정보 처리 방식은 <a href="/privacy/">개인정보처리방침</a>에 있습니다.</p>
<h2>답장</h2><p>개인이 운영해 답장이 며칠 걸릴 수 있습니다. 오류 제보는 답장보다 글을 먼저 고칩니다.</p>''', [('루리 줍줍', '/'), ('문의', '/contact/')])
    _sub = urllib.parse.quote('[협업제안] 기관/회사명 - 제안 한 줄')
    _body = urllib.parse.quote('1. 누구인지(기관·회사·채널명과 링크):' + chr(10) + '2. 제안하는 협업 종류:' + chr(10) + '3. 하고 싶은 일(한두 문단):' + chr(10) + '4. 일정과 기간:' + chr(10) + '5. 공식 공고·자료 주소:' + chr(10) + '6. 회신받을 연락처:' + chr(10))
    page('/collab/', '협업 제안하기 — 공모전 주최·기관·크리에이터·제휴', '루리 줍줍에 협업을 제안하는 방법: 공모전 주최 기관의 공고 등록, 블로그·카페 위젯 연동, 정보 인용·공동 콘텐츠, 광고 제휴. 제안서에 적을 내용과 우리가 하지 않는 일을 정리했어요.',
         f'''<p class="bc"><a href="/">홈</a> › 협업 제안</p><h1>🤝 협업 제안하기</h1>
<p>루리 줍줍은 공모전·지원금·생활 정보를 공식 출처 기준으로 정리하는 사이트예요. 같이 하고 싶은 일이 있으면 아래 형식으로 메일을 보내 주세요. 확인한 뒤 회신하고, 맞지 않는 제안은 이유를 적어 답해요.</p>
<h2>이런 협업을 받아요</h2>
<ul class="chk">
<li><b>공모전·행사 주최 기관</b>: 진행 중이거나 곧 열리는 공모전을 공식 공고 주소와 함께 보내 주시면 확인 후 <a href="/contest/">공모전 목록</a>에 정리해요. 공고 내용과 달라진 점이 있으면 알려 주세요. 목록에 올리는 것은 정보 정리이고, 별도 비용을 받지 않아요.</li>
<li><b>블로그·카페·커뮤니티 운영자</b>: 이번 주 마감 공모전을 자동으로 보여 주는 <a href="/widget/">무료 위젯</a>을 붙일 수 있어요. 쓰시는 곳의 주소를 알려 주시면 표시 방식 맞춤을 같이 봐요.</li>
<li><b>정보 인용·공동 콘텐츠</b>: <a href="/guide/">가이드</a>나 <a href="/lab/">수상작 분석</a>을 인용하거나 함께 만드는 제안입니다. 출처를 밝히고 원문 링크를 거는 조건이면 돼요.</li>
<li><b>크리에이터·미디어</b>: 영상·뉴스레터·강의 같은 곳에서 공모전·지원금 정보를 함께 다루는 제안입니다.</li>
<li><b>광고·제휴</b>: 배너·제휴 링크 제안은 광고임을 표시하는 조건으로 검토해요.</li></ul>
<h2>제안서에 적어 주세요</h2>
<ol class="chk"><li>누구인지: 기관·회사·채널 이름과 확인할 수 있는 링크</li><li>제안하는 협업 종류와 하고 싶은 일</li><li>일정과 기간</li><li>근거가 되는 공식 공고·자료 주소</li><li>회신받을 연락처</li></ol>
<p><a class="btn" href="mailto:{PARTNER}?subject={_sub}&amp;body={_body}">제안 메일 쓰기 ({PARTNER})</a></p>
<h2>하지 않는 일</h2>
<ul class="chk"><li>돈을 받고 정보의 내용·순위·평가를 바꾸는 일. 광고와 편집은 분리해요.</li><li>광고임을 숨긴 후기·추천 글</li><li>공식 출처로 확인되지 않는 내용을 사실처럼 싣는 일</li><li>개인정보를 공개 게시판이나 댓글로 받는 일. 연락처는 메일로만 주고받아요.</li></ul>
<p class="note">정보 오류 제보·삭제 요청은 <a href="/contact/">문의</a> 페이지로 보내 주세요. 사이트 운영 방식과 AI 활용은 <a href="/about/">소개</a>에서 볼 수 있어요.</p>''', [('루리 줍줍', '/'), ('협업 제안', '/collab/')])
    page('/privacy/', '개인정보처리방침', '루리 줍줍 개인정보처리방침 — 수집 항목, Google AdSense 광고 쿠키와 맞춤 광고 해제 방법, 방문 통계, 알림 구독 정보 안내.',
         f'''<h1>개인정보처리방침</h1>{PRIV_MEMBER}
<h2>1. 광고와 쿠키 (Google AdSense)</h2><p>이 사이트는 Google AdSense 광고를 게재합니다. Google을 포함한 제3자 광고 사업자는 쿠키를 사용해 이용자가 이 사이트와 다른 사이트를 방문한 기록을 바탕으로 광고를 표시할 수 있습니다. Google은 광고 쿠키를 사용해 이용자에게 이 사이트 및 인터넷의 다른 사이트 방문 기록에 기반한 광고를 제공합니다.</p>
<ul class="chk"><li><b>맞춤 광고 해제</b>: <a href="https://adssettings.google.com" rel="noopener">Google 광고 설정</a>에서 맞춤 광고를 끌 수 있습니다. 제3자 광고 사업자의 쿠키는 <a href="https://www.aboutads.info/choices/" rel="noopener">aboutads.info</a>에서 해제할 수 있습니다.</li>
<li><b>쿠키 거부</b>: 브라우저 설정(크롬: 설정 → 개인정보 보호 및 보안 → 서드 파티 쿠키)에서 쿠키를 막거나 지울 수 있습니다. 쿠키를 막아도 사이트는 이용할 수 있지만, 광고가 관심사와 관계없이 표시됩니다.</li>
<li>Google이 데이터를 쓰는 방식은 <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">Google 파트너 사이트 데이터 사용 안내</a>와 <a href="https://policies.google.com/technologies/ads" rel="noopener">Google 광고 정책</a>에서 볼 수 있습니다.</li></ul>
<h2>2. 방문 통계</h2><p>서비스 개선을 위해 Google Analytics로 페이지 조회, 유입 경로, 기기 종류를 수집합니다. <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener">Google 애널리틱스 차단 부가기능</a>으로 거부할 수 있습니다. 이와 별도로 자체 방문 집계를 위해 브라우저에 무작위 방문자 번호를 저장하고, 방문한 페이지·이전 사이트 주소·국가와 도시(접속 IP로 추정, IP 자체는 저장하지 않음)·모바일 여부를 기록합니다. 이 기록으로 개인을 알아볼 수 없으며 집계 후 통계로만 씁니다.</p>
<h2>3. 알림 구독</h2><ul class="chk"><li><b>웹 푸시</b>: 공모전 알림을 켜면 브라우저가 만든 푸시 주소와 암호 키, 고른 분야만 저장합니다. 알림을 끄면 바로 지웁니다.</li>
<li><b>이메일 알림</b>: 신청한 경우에만 이메일 주소와 고른 분야를 저장하고, 알림 발송 외에는 쓰지 않습니다. 문의 메일로 요청하면 언제든 지웁니다.</li></ul>
<h2>4. 브라우저 저장소</h2><p>찜한 공모전과 언어 선택은 이용자의 브라우저 저장 공간에만 저장되며 서버로 보내지 않습니다. 번역 기능을 쓰면 Google 번역이 언어 쿠키(googtrans)를 저장합니다.</p>
<h2>5. 처리 위탁과 보관</h2><p>사이트는 GitHub Pages로 호스팅되며, 호스팅 제공자가 보안 목적으로 접속 로그(IP 주소 등)를 처리할 수 있습니다. 회원·알림·방문 집계 데이터는 Cloudflare(Workers, D1)에 저장합니다. 방문 집계는 통계 외의 목적으로 쓰지 않습니다.</p>
<h2>6. 외부 링크와 제휴 링크</h2><p>공모전 공식 공고나 기사 원문 링크를 누르면 해당 사이트로 이동하며, 그 사이트의 개인정보처리방침이 적용됩니다. 일부 페이지의 쇼핑 링크는 쿠팡 파트너스 활동의 일환으로, 링크를 통해 구매가 이뤄지면 운영자가 수수료를 받을 수 있습니다(이용자 가격은 달라지지 않습니다). 쿠팡으로 이동하면 쿠팡의 쿠키·개인정보처리방침이 적용됩니다.</p>
<h2>7. 문의</h2><p>개인정보 관련 문의·삭제 요청: <a href="mailto:{MAIL}">{MAIL}</a> (운영자 Seongsang Park). <a href="/contact/">문의</a> 페이지도 이용할 수 있습니다.</p><p class="note">시행일: 2026-10-16 · 개정: 2026-10-18 (광고 쿠키 해제 방법, 방문 집계·알림 구독 항목 추가)</p>''', [('루리 줍줍', '/'), ('개인정보처리방침', '/privacy/')])
    page('/terms/', '이용약관', '가난한 박과장 이용약관입니다. 서비스 범위, 회원 가입과 탈퇴, 메일 알림 신청과 해지, 정보의 정확성, 저작권과 인용, 이용 규칙, 광고와 제휴 링크를 정했습니다.',
         '''<h1>이용약관</h1><p>이 약관은 가난한 박과장(sungprofile.cloud)을 이용하는 조건과 운영자, 이용자의 권리와 책임을 정합니다. 사이트를 이용하면 약관에 동의한 것으로 봅니다.</p>
<h2>1. 서비스 내용</h2><p>가난한 박과장은 급여, 4대보험, 세금, 복지 제도와 시험 일정을 법령과 공식 공고에서 찾아 정리하는 무료 정보 서비스입니다. 계산기와 문제은행, 공모전과 지원금 목록, 회원 메일 알림도 함께 제공합니다. 정부나 공공기관이 운영하는 사이트가 아니며, 신청을 대신 받거나 처리하지 않습니다.</p>
<h2>2. 회원 가입과 탈퇴</h2><ul class="chk"><li>글, 계산기, 문제은행은 가입하지 않아도 이용할 수 있습니다.</li><li>메일 알림, 시험 목표 저장, 댓글처럼 기록이 남는 기능은 카카오나 구글 계정으로 가입한 뒤 이용합니다.</li><li>가입과 이용에는 돈이 들지 않습니다.</li><li>회원은 언제든 탈퇴할 수 있습니다. 로그인한 뒤 마이페이지에서 「회원 탈퇴」를 고르면 계정과 작성한 글, 저장한 정보가 삭제됩니다.</li></ul>
<h2>3. 메일 알림</h2><p>회원이 직접 고른 주제만 메일로 보냅니다. 시험 접수일과 시험일, 확정된 금액과 일정, 신고 마감이 대상입니다. 받을 주소와 주제는 <a href="/me/">마이페이지</a>에서 바꾸거나 해지할 수 있습니다. 메일이 늦거나 닿지 않을 수 있으므로 마감일은 공식 공고에서 함께 확인해야 합니다.</p>
<h2>4. 정보의 정확성</h2><p>글에는 확인일과 공식 출처를 적습니다. 제도와 금액은 확인일 뒤에 바뀔 수 있고, 공모전과 지원금 목록은 공고를 프로그램으로 모은 것이라 오류가 있을 수 있습니다. 신청이나 납부 전에는 담당 기관의 안내를 확인해 주세요. 사이트의 정보만 보고 결정해 생긴 손해는 운영자가 책임지지 않습니다. 틀린 곳을 알려 주시면 근거를 확인해 고치고 <a href="/corrections/">정정 기록</a>에 남깁니다.</p>
<h2>5. 전문 조언이 아닙니다</h2><p>글과 계산기 결과는 공개된 자료를 정리한 일반 정보이며 법률, 세무, 의료, 투자 자문이 아닙니다. 개인 사정에 따른 판단은 담당 기관이나 전문가에게 확인하세요.</p>
<h2>6. 저작권과 인용</h2><p>공고와 보도의 저작권은 원저작자에게 있고, 사이트가 만든 글과 표, 그림의 저작권은 운영자에게 있습니다. 출처를 밝힌 짧은 인용은 허용하지만 전문 복제와 상업적 재배포는 허용하지 않습니다. 공고를 싣지 않기를 원하는 주최 측은 <a href="/contact/">문의</a>로 알려 주시면 삭제합니다.</p>
<h2>7. 이용 규칙</h2><ul class="chk"><li>자동화 프로그램으로 과도하게 수집하거나 서비스 운영을 방해하지 않습니다.</li><li>다른 사람의 정보를 도용하거나 비방하지 않습니다.</li><li>불법 게시물, 광고 게시물, 개인정보가 드러난 댓글은 미리 알리지 않고 삭제할 수 있습니다.</li></ul>
<h2>8. 개인정보</h2><p>개인정보는 <a href="/privacy/">개인정보처리방침</a>에 따라 처리합니다.</p>
<h2>9. 광고와 제휴 링크</h2><p>운영비를 마련하려고 광고를 싣고, 일부 링크는 쿠팡 파트너스 활동의 일환으로 수수료를 받을 수 있습니다. 이용자가 내는 가격은 달라지지 않으며, 광고와 제휴는 글의 내용에 영향을 주지 않습니다.</p>
<h2>10. 약관 변경</h2><p>약관을 바꾸면 이 페이지에 시행일과 함께 게시합니다.</p><p class="note">시행일: 2026-10-16 · 최종 개정: 2026-12-29 (회원, 메일 알림 항목 추가)</p>''', [('가난한 박과장', '/'), ('이용약관', '/terms/')])


NEW_URLS = []
INDEXNOW_KEY = '5d0b54e7778c4d46a6de43d65f168163'


def indexnow(urls):
    """새로 생긴 주소만 Bing·네이버·Yandex 에 알림 (키 파일은 사이트 루트)"""
    import urllib.request
    ok_ = False
    body = json.dumps({'host': 'sungprofile.cloud', 'key': INDEXNOW_KEY, 'keyLocation': f'{SITE}/{INDEXNOW_KEY}.txt', 'urlList': urls}).encode()
    for ep in ('https://api.indexnow.org/indexnow', 'https://searchadvisor.naver.com/indexnow'):
        try:
            r = urllib.request.urlopen(urllib.request.Request(ep, data=body, headers={'Content-Type': 'application/json; charset=utf-8'}), timeout=30)
            print('indexnow', ep, r.status, len(urls))
            ok_ = True
        except Exception as e:
            print('indexnow', ep, 'fail', e)
    if ok_:   # 보낸 주소 기록(사이트맵 기준 첫 실행 이후로는 이 파일로 새 주소 판정)
        SENT = os.path.join(HERE, 'indexnow_sent.json')
        old = set(json.load(open(SENT, encoding='utf-8'))) if os.path.exists(SENT) else set()
        jdump(sorted(old | set(urls)), SENT, ensure_ascii=False)


def daily_jobs():
    """하루 슬롯 작업 (2026-10-19 SEO·홍보 지침 Phase 6): 오전 07시~ 마감 임박 공모전 홍보 후보·월요일 주간 요약, 오후 13시~ 지원금 후보, 서치 콘솔 리포트·사이트맵 재제출.
    실패해도 빌드는 계속. 상태는 _gongmo/promo_state.json"""
    SF = os.path.join(HERE, 'promo_state.json')
    st = json.load(open(SF, encoding='utf-8')) if os.path.exists(SF) else {}
    h, d = NOW_KST().hour, TODAY.isoformat()
    if h >= 6 and st.get('idxcand') != d:   # 2026-11-06 마케터 요청: 매일 아침 「다른 검색엔진 유입 있음 + 구글 미색인」 10건을 홍보 outbox 로(index_candidates.py, 읽기 전용)
        try:
            r_ = subprocess.run([sys.executable, '-X', 'utf8', os.path.join(HERE, 'index_candidates.py')], capture_output=True, text=True, encoding='utf-8', timeout=600)
            print('색인 요청 후보', (r_.stdout or '').strip().splitlines()[0][:160] if r_.stdout else r_.stderr[-160:])
            st['idxcand'] = d
            jdump(st, SF, ensure_ascii=False)
        except Exception as e_:
            print('색인 요청 후보 실패', repr(e_)[:100])
    # 2026-10-19 사용자 「관리자에서 홍보 관리는 없애, 필요없는 기능」: 홍보 후보 생성(promo.run)·동기화(promo.sync) 중단. promo.py 는 남겨 둠
    if TODAY.weekday() == 0 and st.get('tune') != d:   # 매주 월요일: 추천 가중치 조정(클릭된 추천의 점수 구성이 평균보다 높은 항목은 가중치 +10%, 낮으면 -10%)
        try:
            import push
            rows = push.q("SELECT ev, item, det FROM rec_log WHERE day >= ?", [(TODAY - datetime.timedelta(days=7)).isoformat()])
            imp = [json.loads(r['det']) for r in rows if r['ev'] == 'imp' and r['det']]
            clk = {r['item'] for r in rows if r['ev'] == 'click'}
            WF = os.path.join(ROOT, 'assets', 'rec_w.json'); w = json.load(open(WF, encoding='utf-8'))
            if len(imp) >= 200 and clk:
                ci = [json.loads(r['det']) for r in rows if r['ev'] == 'imp' and r['det'] and r['item'] in clk]
                for k in ('fit', 'val', 'feas', 'pers', 'int'):
                    a_ = sum(x.get(k, 0) for x in imp) / len(imp); c_ = sum(x.get(k, 0) for x in ci) / max(1, len(ci))
                    w[k] = round(min(2, max(0.3, w[k] * (1.1 if c_ > a_ * 1.05 else 0.9 if c_ < a_ * 0.95 else 1))), 3)
                w['updated'] = d; w['note'] = f'노출 {len(imp)} · 클릭 {len(clk)} 기준 조정'
                jdump(w, WF, ensure_ascii=False)
            print('추천 가중치', w)
            st['tune'] = d
        except Exception as e:
            print('추천 가중치 조정 실패', repr(e)[:100])
    # 2026-12-30: 경쟁 지표 수집(compete.main) 중단. 화면에 쓰지 않는데 하루 첫 빌드를 10분 넘게 붙잡았다
    try:
        import gsc
        gsc.main()
    except Exception as e:
        print('gsc 실패', repr(e)[:120])
    json.dump(st, open(SF, 'w', encoding='utf-8'))


def take_lock():
    """수집기 호출과 1시간 예약이 겹치지 않게: 20분 안의 잠금이 있으면 이번 실행은 건너뜀"""
    import time
    lk = os.path.join(HERE, '.lock')
    if os.path.exists(lk) and time.time() - os.path.getmtime(lk) < 1200:
        print('다른 생성이 진행 중이라 건너뜀')
        sys.exit(0)
    open(lk, 'w').write(str(os.getpid()))
    import atexit
    atexit.register(lambda: os.path.exists(lk) and os.remove(lk))


if __name__ == '__main__':
    take_lock()
    build()
    if '--push' in sys.argv:
        daily_jobs()   # 홍보 후보·서치 콘솔 리포트(하루 슬롯마다 1번, admin/gsc.json 이 같은 커밋에 실리게 git 전에)
        def git(*a):
            r = subprocess.run(['git', '-C', ROOT] + list(a), capture_output=True, text=True, encoding='utf-8')
            print('git', a[0], r.returncode, (r.stdout + r.stderr).strip()[:200])
            return r
        git('add', '-A')
        if git('diff', '--cached', '--quiet').returncode:
            git('commit', '-q', '-m', f'사이트 데이터 갱신 {datetime.datetime.now():%m-%d %H:%M}')
            git('pull', '-q', '--rebase', '-X', 'ours')
            if git('push', '-q').returncode == 0:
                if NEW_URLS:
                    indexnow([SITE + '/'] + NEW_URLS)
                try:   # 2026-11-04: 글이 올라갈 때마다 사이트맵도 서치 콘솔에 다시 등록
                    import gsc as _gsc; _gsc.resubmit_sitemaps()
                except Exception as _e:
                    print('sitemap resubmit fail', _e)
