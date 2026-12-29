import re
# -*- coding: utf-8 -*-
"""홈(/) 시험 정보·평생교육 홈 — 짙은 남색 스킨(assets/home/ct.css), 레퍼런스 certoday 느낌 (2026-11-25).
구성: 히어로(큰 제목+검색+칩+루리) · 바로가기 · 12개 대분류 · 다가오는 시험 · 이어 보기(노드) · 문제은행 · 시험 글 · 공모전 · 식단 · 위키."""
import datetime
import html
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
E = html.escape

# 사용자 확정 12개 대분류(2026-11-25). (이름, 대표 시험, 데이터상 category 값들)
CATS12 = [
    ('대학 입시', '수능·모의고사·논술·편입', ('입시',)),
    ('대학원·전문대학원', 'LEET·GRE·GMAT', ()),
    ('공무원', '국가직·지방직·경찰·소방·군무원', ('공무원',)),
    ('전문직', '변호사·회계사·세무사·노무사·감정평가사', ()),
    ('국가기술자격', '기사·산업기사·기능사·기술사', ('국가자격',)),
    ('국가전문자격', '공인중개사·주택관리사·행정사·관세사', ('전문자격',)),
    ('어학', 'TOEIC·TOEFL·IELTS·JLPT·HSK', ('어학',)),
    ('금융·투자', '투자자산운용사·AFPK·CFA', ()),
    ('IT', '정보처리기사·SQLD·ADsP·AWS', ()),
    ('의료·보건', '의사·간호사·약사 국가시험', ()),
    ('취업', 'NCS·GSAT·SKCT·인적성', ()),
    ('기타', '검정고시·한국사능력검정·운전면허', ('기타',)),
    ('자기개발', '시험과 상관없이 배우는 AI·코딩·글쓰기·습관', ()),
]
CHIPS = [('수능', 'csat-2028'), ('한능검', 'korean-history-81'), ('토익', 'toeic-585'), ('컴활', 'korcham-computer-skills'),
         ('공인중개사', 'qnet-realtor-38'), ('9급 공무원', 'civil-9-2027')]


def _exists(u):
    return os.path.exists(os.path.join(ROOT, u.strip('/'), 'index.html'))


def _exams():
    try:
        import exam
        return exam._load()
    except Exception:
        return []


def _upcoming(ex, n=8):
    today = datetime.date.today()
    out, seen = [], set()
    for x in ex:
        d = (x.get('exam_date') or '')[:10]
        try:
            dd = datetime.date.fromisoformat(d)
        except ValueError:
            continue
        key = x['name'].split(' 제')[0].split('(')[0]
        if dd >= today and _exists(f'/exam/{x["id"]}/') and key not in seen:
            seen.add(key)       # 같은 시험의 여러 회차는 가장 가까운 1개만
            out.append(((dd - today).days, x))
    out.sort(key=lambda t: (t[0], t[1]['name']))
    return out[:n]


def _banks(n=4):
    d = os.path.join(HERE, 'exam_data', 'bank')
    out = []
    if os.path.isdir(d):
        for f in sorted(os.listdir(d)):
            if f.endswith('.json'):
                try:
                    b = json.load(open(os.path.join(d, f), encoding='utf-8'))
                except Exception:
                    continue
                u = f'/exam/bank/{b.get("id")}/'
                if _exists(u):
                    out.append((u, b.get('name', ''), len(b.get('questions', []))))
    return out[:n]


def _articles(n=6):
    try:
        import exam_articles
        return [(x['url'], x['title']) for x in exam_articles._items()[:n]]
    except Exception:
        return []


def _stats():
    ex = _exams()
    up = _upcoming(ex, 1)
    nq = 0
    for _u, _n, q in _banks(99):
        nq += q
    nxt = (f'D-{up[0][0]}' if up[0][0] else '오늘') if up else '-'
    return ('<ul class="ct-stats"><li><b>' + str(len(ex)) + '</b><span>널린 시험</span></li><li><b>' + nxt + '</b><span>코앞 시험</span></li>'
            '<li><b>' + str(nq) + '</b><span>안 푼 문제</span></li></ul>')


def hero(ic):
    stats = _stats()
    chips = ''.join(f'<a href="/exam/{i}/">{E(n)}</a>' for n, i in CHIPS if _exists(f'/exam/{i}/'))
    return ('<div class="ct"><div class="ct-tick" aria-hidden="true"><div class="ct-tick-in"><span>이번 달 접수 일정부터 확인</span><span>오늘 한 문제만 풀어도 충분</span><span>시험 D-day를 한눈에</span><span>지원금·공모전 마감도 같이</span><span>퇴근 후 30분 공부 계획</span><span>자격증 하나씩 차근차근</span><span>이번 달 접수 일정부터 확인</span><span>오늘 한 문제만 풀어도 충분</span><span>시험 D-day를 한눈에</span><span>지원금·공모전 마감도 같이</span><span>퇴근 후 30분 공부 계획</span><span>자격증 하나씩 차근차근</span></div></div><canvas id="ct-bg" aria-hidden="true"></canvas><section class="ct-hero" aria-labelledby="h2-t"><div>'
            '<h1 id="h2-t">가난한 박과장과 <b>헬조선 <mark>살아남기</mark></b></h1>'
            '<p class="lead">세금·4대보험·봉급표 같은 2027년 기준표와 생활 신청 절차를 공식 출처와 확인일을 달아 정리합니다. 시험 일정과 공모전 마감도 함께 볼 수 있습니다.</p>'

            '<form class="h2-s" role="search" action="/wiki/"><div class="row"><label class="sr" for="hs">검색 범위</label><select id="hs"><option value="">전체</option><option value="c">공모전</option><option value="a">지원금</option><option value="w">가이드</option><option value="r">식단</option></select>'
            '<label class="sr" for="hq">검색어</label><input id="hq" type="search" placeholder="궁금한 제도·시험 검색 (4대보험, 봉급표, 한능검)" autocomplete="off" enterkeyhint="search"><button type="submit" class="go">검색</button></div>'
            '<div class="res" id="hr" aria-live="polite"></div></form>'
            f'<div class="ct-chips"><small>자주 찾는 시험</small>{chips}</div>{stats}</div>'
            '<div class="ct-ruri"><img src="/assets/ruri/o_sn_point.webp" width="260" height="360" alt="박과장의 전속 비서 루리"><span class="ct-stamp">오늘도<br>한 걸음</span></div></section>'
            '<div class="ct-paths"><a href="/money/guide/"><b>생활 가이드</b><span>세금·보험·급여·신청 절차</span></a>'
            '<a href="/exam/"><b>자격증·시험</b><span>접수·시험일·합격 발표</span></a></div>'

            '<nav class="ct-tabs" aria-label="바로가기"><a href="/money/guide/">생활 가이드</a><a href="/money/guide/2027-tables-hub/">2027 기준표</a><a href="/money/tools/salary/">계산기</a><a href="/exam/">전체 시험 일정</a><a href="/exam/bank/">문제은행</a><a href="/exam/articles/">시험 글</a>'
            '<a href="/wiki/">위키</a></nav>')


WEIRD = {}   # 2026-12-15 애드센스 품질: 조롱조 소제목(「니가 뭘 따야 하는지도 모르지?」 등) 제거


def _hd(t, more):
    w = WEIRD.get(t)
    h = f'{E(w)} <small>{t}</small>' if w else t
    return f'<div class="ct-hd"><h2>{h}</h2><a href="{more[0]}">{more[1]} →</a></div>'


GUIDE_GROUPS = [   # 2026-12-23 사용자 승인(「ㄱ」): 첫 화면을 실제 내용(생활 가이드)에 맞춘다. 없는 글은 자동으로 빠짐
    ('2027 기준표', ['insurance-rates-2027-table', 'civil-servant-pay-2027-salary-table-all-occupations', 'teacher-pay-2027-salary-table', 'minimum-wage-2027-monthly-salary-table', 'income-tax-rate-2027-table', 'corporate-tax-rate-2027-table', 'capital-gains-tax-rate-2027-table', 'median-income-2027-table']),
    ('4대보험·급여', ['employment-insurance-rate-2027-business-size-table', 'nps-health-insurance-rate-2027-table-guide', 'industrial-accident-insurance-rate-2027', 'health-insurance-premium-calc', 'salary-take-home-2027-table', 'unemployment-benefit-cap-floor-2027', 'nps-pension-increase-2027', 'basic-pension-2027-increase-announce']),
    ('사업장 노무·산재', ['industrial-accident-claim', 'commute-accident-industrial-insurance-criteria-2027', 'dismissal-written-notice-effect-article-27', 'work-rules-change-consent-article-94', 'ordinary-wage-hourly-calculation-2024-supreme-court', 'payslip-issuance-obligation-check', 'four-insurance-loss-report-late-cancel', 'risk-assessment-fine-50-workers-2027']),
    ('공무원·군인 급여', ['grade9-8-7-step-annual-bonggeup-2026-table', 'civil-servant-allowance-2027', 'civil-servant-overtime-pay-formula-2027-guide', 'police-fire-pay-2027-salary-table', 'public-security-pay-2027-salary-table', 'military-officer-pay-2027-salary-table', 'military-nco-pay-ha-jung-sang-wonsa-2026-table', 'soldier-pay-2027']),
    ('보훈·복지', ['veterans-benefit-increase-2027', 'veteran-honor-allowance-2027', 'long-term-care-grade-apply', 'long-term-care-grade-benefits-monthly-limit', 'emergency-welfare-udeurim-300k-2027', 'minsaeng-support-fund-2027-latest-status', 'welfare-application-reform-six-laws-2027', 'youth-monthly-rent-apply-period-2027']),
    ('연말정산', ['year-end-tax-simplified-data-supply-schedule', 'wolse-tax-credit', 'credit-card-income-deduction-rate-limit-year-end-2026', 'education-expense-tax-credit-year-end-2026', 'long-term-mortgage-interest-deduction-year-end', 'hometown-donation', 'year-end-tax-refund-check-payment-date', 'youth-future-savings-2027-contribution-15-percent']),
    ('다가오는 일정', ['year-end-tax-simplified-data-supply-schedule', 'jeongsi-2027-competition-rate-how-to-check-guide', 'sunrise-time-2027-new-year-by-region', 'bosingak-new-year-bell-2026-time-guide', 'korean-history-test-2027-schedule', 'car-tax-annual-prepay-january-2027-discount', 'zodiac-2027-year-of-sheep-samjae', '2027-system-changes-confirmed-so-far']),
]
PROC_PAGES = [('/guide/electricity-contract-change-name-move-settle/', '전기 명의변경·이사 정산'), ('/guide/bank-passbook-reissue-fee-period/', '통장 재발급 수수료·기간'), ('/money/guide/lease-contract-change-report-rent-renewal/', '임대차 변경신고'),
              ('/money/guide/car-registration-certificate-reissue-online-fee-guide/', '자동차등록증 재발급'), ('/money/guide/housing-bond-purchase-cost-registration/', '국민주택채권 매입 요율'), ('/guide/phone-device-change-condition-method/', '휴대폰 기기변경'),
              ('/money/guide/car-inspection/', '자동차 검사'), ('/money/guide/personal-customs-id-number-reissue-lookup/', '개인통관고유부호 재발급')]


def _guide_blocks():
    here = os.path.dirname(os.path.abspath(__file__))
    try:
        G = {g['slug']: g for g in json.load(open(os.path.join(here, 'kin_guides.json'), encoding='utf-8'))['guides']}
    except Exception:
        return ''
    cols = []
    for nm, slugs in GUIDE_GROUPS:
        li = ''.join(f'<li><a href="/money/guide/{sl}/">{E(re.split(r" — | \(|\? ", G[sl]["title"])[0][:34])}</a></li>' for sl in slugs if sl in G and _exists(f'/money/guide/{sl}/'))
        if li:
            cols.append('<div>' + _hd(nm, ('/money/guide/', '가이드 전체')) + f'<ul class="ct-list">{li}</ul></div>')
    li = ''.join(f'<li><a href="{u}">{E(t)}</a></li>' for u, t in PROC_PAGES if _exists(u))
    if li:
        cols.append('<div>' + _hd('신청·재발급 절차', ('/guide/', '절차 글 전체')) + f'<ul class="ct-list">{li}</ul></div>')
    out = ''
    for i in range(0, len(cols), 2):
        out += '<section class="ct-sec"><div class="ct-two">' + ''.join(cols[i:i + 2]) + '</div></section>'
    return out


def sections(ctx, ic):
    ex = _exams()
    cnt = {}
    for x in ex:
        cnt[x.get('category')] = cnt.get(x.get('category'), 0) + 1
    out = hero(ic)
    out += _guide_blocks()
    join = ('<section class="ct-sec" id="join"><div class="ct-hd"><h2>가입하면 해주는 것 <small>전부 무료</small></h2></div><ul class="ct-grid">'
            '<li><a class="ct-card" href="/me/"><span class="d far">상태창</span><h3>나의 학습 상태</h3><p>능력치 6개와 레벨이 활동할 때마다 쌓입니다</p></a></li>'
            '<li><a class="ct-card" href="/me/"><span class="d far">플랜</span><h3>목표 · 기한 · 할 일</h3><p>시험·자격증·습관 중 고르면 계획을 짜 드립니다</p></a></li>'
            '<li><a class="ct-card" href="/app/"><span class="d far">퀘스트</span><h3>오늘의 퀘스트 알림</h3><p>앱을 설치하면 목표에 맞는 알림을 보내 드립니다</p></a></li>'
            '<li><a class="ct-card" href="/exam/bank/"><span class="d far">기록</span><h3>점수 · 틀린 문제 저장</h3><p>휴대폰과 PC 어디서든 이어서 풀 수 있습니다</p></a></li>'
            '<li><a class="ct-card" href="/me/"><span class="d far">업적</span><h3>목표 달성 업적</h3><p>목표를 이루면 업적이 기록됩니다</p></a></li>'
            '<li><a class="ct-card" href="/me/"><span class="d far">요청</span><h3>없는 목표 추가 요청</h3><p>요청하시면 하루 안에 계획을 추가합니다</p></a></li></ul>'
            '<p style="margin:14px 0"><button type="button" class="ct-join" onclick="if(window.JUP&&JUP.authModal){JUP.authModal(function(){location.href=&#39;/me/&#39;})}else{location.href=&#39;/me/&#39;}" style="padding:12px 26px;border:0;border-radius:12px;background:linear-gradient(90deg,#6c7bff,#ff5c9a);color:#fff;font-weight:800;font-size:16px;cursor:pointer">무료로 가입하기</button></p></section><script>try{if(localStorage.getItem("jupjup_tok"))document.getElementById("join").hidden=true}catch(e){}</script>')
    out += '<section class="ct-sec"><div id="d3"></div><script defer src="/assets/daily/d3.js?v=1"></script></section>'
    # 2026-11-27 사용자 「이거 메인에서 없애」: 자기개발(AI 에이전트 서비스·개발 지식·기술 블로그) 블록 제거 — 주소는 그대로
    tiles = ''
    for nm, sub, keys in CATS12:
        n = sum(cnt.get(k, 0) for k in keys)
        href = '/park/' if nm == '자기개발' else '/exam/'
        if nm == '자기개발':   # 2026-12-29 검색에서 뺀 구역이라 첫 화면에서 내림
            continue
        if not n:   # 2026-12-23 애드센스: 「준비 중」 빈 분야는 홈에 내보이지 않는다(공사 중 사이트로 보이는 원인)
            continue
        tiles += (f'<a class="ct-cat{"" if n else " off"}" href="{href}"><b>{E(nm)}</b><span>{E(sub)}</span>'
                  f'<em>{("AI·코딩·습관" if nm == "자기개발" else f"{n}개 시험 일정") if n else "준비 중"}</em></a>')
    out += '<section class="ct-sec">' + _hd('분야별로 찾기', ('/exam/', '전체 일정')) + f'<div class="ct-cats">{tiles}</div></section>'
    out += '<div class="ct-tape" aria-hidden="true"><span>일정 확인 · 문제 풀이 · 자격증 취득 · 일정 확인 · 문제 풀이 · 자격증 취득 · 일정 확인 · 문제 풀이 · 자격증 취득 · </span></div>'
    up = _upcoming(ex)
    if up:
        li = ''
        for dday, x in up:
            tag = '오늘' if dday == 0 else f'D-{dday}'
            far = '' if dday <= 30 else ' far'
            li += (f'<li><a class="ct-card" href="/exam/{E(x["id"])}/"><span class="d{far}">{tag}</span>'
                   f'<h3>{E(x["name"])}</h3><p>{E(x.get("exam_date") or "")} · {E(x.get("category") or "")}' + (' · 접수 확인' if dday <= 14 else '') + '</p></a></li>')
        out += '<section class="ct-sec">' + _hd('다가오는 시험', ('/exam/', '시험 일정 전체')) + f'<ul class="ct-grid">{li}</ul></section>'
    bk = _banks()
    ar = _articles()
    left = right = ''
    if bk:
        left = '<div>' + _hd('문제은행', ('/exam/bank/', '전체')) + '<ul class="ct-list">' + ''.join(
            f'<li><a href="{u}">{E(nm)} <small style="color:#9aa4c4">· 문제 {n}개</small></a></li>' for u, nm, n in bk) + '</ul></div>'
    if ar:
        right = '<div>' + _hd('시험 뉴스·글', ('/exam/articles/', '전체')) + '<ul class="ct-list">' + ''.join(
            f'<li><a href="{E(u)}">{E(t)}</a></li>' for u, t in ar) + '</ul></div>'
    if left or right:
        out += f'<section class="ct-sec"><div class="ct-two">{left}{right}</div></section>'
    try:
        _tp = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'home_top.json'), encoding='utf-8')).get('items', [])
        if _tp:
            out += '<section class="ct-sec">' + _hd('요즘 제일 많이 찾는 글', ('/money/guide/', '가이드 전체')) + '<ul class="ct-list">' + ''.join(f'<li><a href="{E(x["url"])}">{E(x["title"])}</a></li>' for x in _tp) + '</ul></section>'
    except Exception:
        pass
    n_c = ctx.get('n_contest')
    if False:   # 2026-12-29 애드센스 정리: 공모전 칸은 첫 화면에서 내리고 바닥글 링크만 남김
        out += ('<section class="ct-sec">' + _hd('공모전', ('/contest/', '공모전 찾기'))
            + '<div class="ct-ban"><img src="/assets/ruri/o_sn_point.webp" alt="" width="84" height="116"><div><b>학생·취준생이 낼 수 있는 공모전'
            + (f' {n_c}건' if n_c else '') + '</b><span>마감이 가까운 순서로 정리했습니다.</span></div></div></section>')
    out += ('<section class="ct-sec"><div class="ct-two"><a class="ct-ban" href="/money/tools/"><div><b>계산기</b><span>연봉 실수령액·4대보험·호봉을 계산합니다.</span></div></a>'
            '<a class="ct-ban" href="/wiki/"><div><b>위키 · 생활 정보</b><span>세금·보험·지원금 용어와 제도를 문서로 정리했습니다.</span></div></a></div></section>')
    out += join + '</div>'
    out += '<link rel="stylesheet" href="/assets/home/home2.css?v=11"><link rel="stylesheet" href="/assets/home/ct.css?v=8"><script defer src="/assets/home/ct-bg.js?v=4"></script><script defer src="/assets/home/ct-fx.js?v=9"></script><script defer src="/assets/home/home2.js?v=3"></script>'
    return out
