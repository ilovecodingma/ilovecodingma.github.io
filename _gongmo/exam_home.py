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


def _blocked():
    here = os.path.dirname(os.path.abspath(__file__))
    out = set()
    for f in ('googlebot_noindex_1221.txt', 'noindex_guides_1215.txt'):
        p = os.path.join(here, f)
        if os.path.exists(p):
            out |= {l.strip() for l in open(p, encoding='utf-8') if l.strip()}
    return out


BLOCKED = _blocked()   # 2026-12-29 검색에서 뺀 글은 첫 화면에 걸지 않는다


def _exists(u):
    if u in BLOCKED:
        return False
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


def hero(ic):   # 2026-12-29 사용자 「전반적 컨셉도 점잖게」: 흐르는 띠·3D 배경·「헬조선 살아남기」 제거
    return ('<div class="ct"><section class="ct-hero" aria-labelledby="h2-t"><div>'
            '<h1 id="h2-t">공무원 봉급표와 시험 일정, 문제은행</h1>'
            '<form class="h2-s" role="search" action="/wiki/"><div class="row"><label class="sr" for="hs">검색 범위</label><select id="hs"><option value="">전체</option><option value="w">제도 가이드</option><option value="a">지원금</option><option value="c">공모전</option></select>'
            '<label class="sr" for="hq">검색어</label><input id="hq" type="search" placeholder="9급 봉급표, 경찰 채용, 연말정산" autocomplete="off" enterkeyhint="search"><button type="submit" class="go">검색</button></div>'
            '<div class="res" id="hr" aria-live="polite"></div></form></div></section>')


WEIRD = {}   # 2026-12-15 애드센스 품질: 조롱조 소제목(「니가 뭘 따야 하는지도 모르지?」 등) 제거


def _hd(t, more):
    w = WEIRD.get(t)
    h = f'{E(w)} <small>{t}</small>' if w else t
    return f'<div class="ct-hd"><h2>{h}</h2><a href="{more[0]}">{more[1]} →</a></div>'


GUIDE_GROUPS = [   # 2026-12-23 사용자 승인(「ㄱ」): 첫 화면을 실제 내용(생활 가이드)에 맞춘다. 없는 글은 자동으로 빠짐
    ('2027 기준표', ['insurance-rates-2027-table', 'civil-servant-pay-2027-salary-table-all-occupations', 'teacher-pay-2027-salary-table', 'minimum-wage-2027-monthly-salary-table', 'income-tax-rate-2027-table', 'corporate-tax-rate-2027-table', 'capital-gains-tax-rate-2027-table', 'median-income-2027-table']),
    ('4대보험·급여', ['employment-insurance-rate-2027-business-size-table', 'nps-health-insurance-rate-2027-table-guide', 'industrial-accident-insurance-rate-2027', 'health-insurance-premium-calc', 'salary-take-home-2027-table', 'unemployment-benefit-cap-floor-2027', 'nps-pension-increase-2027', 'basic-pension-2027-increase-announce']),
    ('사업장 노무·산재', ['industrial-accident-claim', 'commute-accident-industrial-insurance-criteria-2027', 'dismissal-written-notice-effect-article-27', 'work-rules-change-consent-article-94', 'ordinary-wage-hourly-calculation-2024-supreme-court', 'payslip-issuance-obligation-check', 'four-insurance-loss-report-late-cancel', 'risk-assessment-fine-50-workers-2027']),
    ('공무원·군인 급여', ['civil-servant-allowance-2027', 'civil-servant-overtime-pay-formula-2027-guide', 'civil-servant-pay-day-prorated-absence-deduction-2027-guide', 'police-fire-pay-2027-salary-table', 'public-security-pay-2027-salary-table', 'military-officer-pay-2027-salary-table', 'military-officer-rank-pay-sowi-daeryeong-2026-table', 'military-nco-pay-ha-jung-sang-wonsa-2026-table']),
    ('보훈·복지', ['veterans-benefit-increase-2027', 'veteran-honor-allowance-2027', 'long-term-care-grade-apply', 'long-term-care-grade-benefits-monthly-limit', 'emergency-welfare-udeurim-300k-2027', 'minsaeng-support-fund-2027-latest-status', 'welfare-application-reform-six-laws-2027', 'youth-monthly-rent-apply-period-2027']),
    ('연말정산', ['year-end-tax-simplified-data-supply-schedule', 'wolse-tax-credit', 'credit-card-income-deduction-rate-limit-year-end-2026', 'education-expense-tax-credit-year-end-2026', 'long-term-mortgage-interest-deduction-year-end', 'hometown-donation', 'year-end-tax-refund-check-payment-date', 'youth-future-savings-2027-contribution-15-percent']),
    ('다가오는 일정', ['year-end-tax-simplified-data-supply-schedule', 'jeongsi-2027-competition-rate-how-to-check-guide', 'sunrise-time-2027-new-year-by-region', 'bosingak-new-year-bell-2026-time-guide', 'korean-history-test-2027-schedule', 'car-tax-annual-prepay-january-2027-discount', 'civil-servant-exam-2027-schedule', '2027-system-changes-confirmed-so-far']),
]
# 2026-12-30 구글: 첫 화면에서 분야 모음으로 바로 잇는다(구글이 분야 모음 다섯 곳을 아예 모르고 있었음)
GROUP_HUB = {'2027 기준표': ('/money/guide/hub/2027/', '2027 표 전체'), '4대보험·급여': ('/money/guide/t/insurance/', '보험 글 전체'), '사업장 노무·산재': ('/money/guide/t/work/', '노무 글 전체'),
             '공무원·군인 급여': ('/money/guide/t/public/', '공무원·군인 글 전체'), '보훈·복지': ('/money/guide/t/welfare/', '복지 글 전체'), '연말정산': ('/money/guide/t/tax/', '세금 글 전체')}
PROC_PAGES = [('/guide/electricity-contract-change-name-move-settle/', '전기 명의변경·이사 정산'), ('/guide/bank-passbook-reissue-fee-period/', '통장 재발급 수수료·기간'), ('/money/guide/lease-contract-change-report-rent-renewal/', '임대차 변경신고'),
              ('/money/guide/car-registration-certificate-reissue-online-fee-guide/', '자동차등록증 재발급'), ('/money/guide/housing-bond-purchase-cost-registration/', '국민주택채권 매입 요율'), ('/guide/phone-device-change-condition-method/', '휴대폰 기기변경'),
              ('/money/guide/car-inspection/', '자동차 검사'), ('/money/guide/personal-customs-id-number-reissue-lookup/', '개인통관고유부호 재발급')]


import gphoto as GPH
HOME_PH = {'2027 기준표': 'sejong', '4대보험·급여': 'nhis', '사업장 노무·산재': 'office', '공무원·군인 급여': 'cityhall', '보훈·복지': 'senior', '연말정산': 'taxoffice'}


def _guide_blocks():
    here = os.path.dirname(os.path.abspath(__file__))
    try:
        G = {g['slug']: g for g in json.load(open(os.path.join(here, 'kin_guides.json'), encoding='utf-8'))['guides']}
    except Exception:
        return ''
    out = ''
    for nm, slugs in GUIDE_GROUPS:   # 2026-12-30 사용자 「TMI임 깔끔하게」「이미지도 넣고」: 사진 한 장 + 글 3개
        if nm == '다가오는 일정':
            continue
        L = [(f'/money/guide/{sl}/', re.split(r" — | \(|\? ", G[sl]["title"])[0][:34]) for sl in slugs if sl in G and _exists(f'/money/guide/{sl}/')][:3]
        if not L:
            continue
        hub, _ = GROUP_HUB.get(nm, ('/money/guide/', ''))
        out += f'<section class="ct-tp"><a class="im" href="{hub}">{GPH.thumb(HOME_PH.get(nm, ""))}<h2>{E(nm)}</h2></a><ul class="ct-list">' + ''.join(f'<li><a href="{u}">{E(t)}</a></li>' for u, t in L) + '</ul></section>'
    return f'<div class="ct-tps">{out}</div>' + GPH.credit(HOME_PH.values()) if out else ''


# 2026-12-31 사용자 「ㄱ」: 사이트 중심을 공무원·시험으로 좁힌다. 첫 화면 = 봉급 조회 → 시험 일정 → 문제 풀기 → 직군별 글 → 생활 제도(글자 링크만)
GOV_EV = [   # (시험, 글 주소, [(날짜, 하는 일)]) 지난 날짜는 자동으로 다음 일정으로 넘어간다
    ('국가직 9급', 'civil-servant-exam-2027-schedule', [('2027-01-25', '원서접수 1월 25~29일'), ('2027-03-27', '필기시험'), ('2027-06-16', '최종 발표')]),
    ('국가직 7급', 'grade7-public-exam-2027-schedule-guide', [('2027-05-17', 'PSAT 접수 5월 17~21일'), ('2027-07-10', 'PSAT 시험'), ('2027-07-12', '원서접수 7월 12~16일')]),
    ('국가직 5급', 'grade5-public-exam-2027-schedule-guide', [('2027-01-18', 'PSAT 접수 1월 18~22일'), ('2027-02-27', 'PSAT 시험'), ('2027-03-04', '원서접수 3월 4~8일')]),
    ('경찰 순경', 'police-officer-2027-recruitment-exam-schedule', [('2027-02-05', '시험 공고'), ('2027-03-20', '필기시험'), ('2027-06-25', '최종 발표')]),
    ('소방공무원', 'firefighter-exam-2027-rules-and-staffing-guide', [('2027-02-01', '원서접수 2월 1~5일(안)')]),
    ('소방간부후보생', 'fire-officer-candidate-33rd-schedule-written-jan-16-final-mar-11-guide', [('2027-01-16', '필기시험'), ('2027-02-05', '필기 발표')]),
    ('초등·유치원 임용', 'teacher-exam-2027-first-round-result-second-round-schedule', [('2027-01-06', '2차 시험 시작'), ('2027-01-27', '최종 발표')]),
    ('중등 임용', 'teacher-exam-2027-first-round-result-second-round-schedule', [('2027-01-14', '2차 시험 시작'), ('2027-02-05', '최종 발표')]),
]
GOV_BANK = [('gov9-korean-basic', '국어'), ('gov9-english-basic', '영어'), ('admin-law-basic', '행정법'), ('public-administration-basic', '행정학'), ('civil-servant-law-basic', '국가공무원법'), ('gov9-public-admin-law-basic', '공무원법·청렴'), ('psat-basic', 'PSAT'), ('gov9-tax-law-basic', '세법개론'), ('gov9-local-tax-law', '지방세법'), ('gov9-accounting-basic', '회계학'), ('gov9-social-welfare-basic', '사회복지학'), ('gov9-education-basic', '교육학'), ('gov9-labor-law-basic', '노동법'), ('gov9-computer-basic', '컴퓨터일반'), ('gov9-corrections-basic', '교정학개론'), ('gov9-customs-law-basic', '관세법개론'), ('gov9-international-law', '국제법개론'), ('gov9-career-counseling-basic', '직업상담·심리학'), ('gov9-information-security-basic', '정보보호론'), ('criminal-law-basic', '형법총론'), ('police-criminal-law-basic', '형법각칙'), ('constitution-basic', '헌법'), ('korean-history-advanced', '한국사'), ('police-science-basic', '경찰학'), ('police-criminal-procedure-basic', '형사소송법'),
            ('fire-law-basic', '소방관계법규'), ('fire-science-basic', '소방학'), ('military-civilian-basic', '군무원인사법')]
GOV_FAM = [('civil', '국가직', ('국가직 9급', '국가직 7급', '국가직 5급')), ('police', '경찰', ('경찰 순경',)), ('fire', '소방', ('소방공무원', '소방간부후보생')), ('milciv', '군무원', ()), ('teacher', '교원 임용', ('초등·유치원 임용', '중등 임용'))]
GOV_TP = [('일반직', 'sejong', 'civil-servant-pay-2027-salary-table-all-occupations', [('civil-servant-pay-2027-salary-table-all-occupations', '봉급표 1~9급'), ('civil-servant-allowance-2027', '수당 인상'), ('civil-servant-annual-pay-composition-grade9-grade7-2026-calc', '9급·7급 연봉'), ('civil-servant-initial-step-career-recognition-2027-guide', '초임호봉 계산')]),
          ('교사', 'school', 'teacher-pay-2027-salary-table', [('teacher-pay-2027-salary-table', '교사 호봉표'), ('teacher-salary-step-calculation-guide', '호봉 계산'), ('teacher-exam-2027-secondary-first-round-result-dec-29-guide', '중등 임용 1차 합격선'), ('teacher-exam-2027-schedule', '임용 최종 발표')]),
          ('경찰', 'police', 'police-officer-2027-recruitment-exam-schedule', [('police-officer-2027-recruitment-exam-schedule', '채용 일정과 인원'), ('police-fire-pay-2027-salary-table', '경찰 봉급표'), ('police-fire-rank-promotion-bonggeup-gap-2026', '승진하면 오르는 금액'), ('police-firefighter-recruit-physical-standard-vision-blood-pressure-guide', '신체검사 기준')]),
          ('소방', 'firestation', 'firefighter-exam-2027-rules-and-staffing-guide', [('firefighter-exam-2027-rules-and-staffing-guide', '채용 일정과 시험과목'), ('police-fire-pay-2027-salary-table', '소방 봉급표'), ('fire-officer-candidate-33rd-schedule-written-jan-16-final-mar-11-guide', '소방간부후보생')]),
          ('군인·군무원', 'recruit', 'military-officer-pay-2027-salary-table', [('military-officer-pay-2027-salary-table', '군인 봉급표'), ('military-nco-pay-ha-jung-sang-wonsa-2026-table', '부사관 실수령액'), ('military-civilian-pay-2027-salary-table', '군무원 봉급표'), ('military-civilian-2027-exam-schedule-guide', '군무원 시험일정')]),
          ('교정·보호·법원', 'cityhall', 'public-security-pay-2027-salary-table', [('public-security-pay-2027-salary-table', '공안직 봉급표'), ('civil-servant-field-worker-night-holiday-pay-2027-guide', '야간·휴일수당'), ('civil-servant-overtime-pay-formula-2027-guide', '시간외수당 단가')])]


def _pay_box():
    """첫 화면 봉급 조회: 계산기 파일의 값을 그대로 쓴다(표가 바뀌면 같이 바뀜). 2027년 금액이 없는 호봉은 뺀다."""
    D = {}
    for nm, f in (('일반직', 'civil-servant-pay-step-calculator'), ('교사', 'teacher-pay-step-calculator'), ('경찰·소방', 'police-fire-pay-step-calculator'), ('공안직', 'public-security-pay-step-calculator')):
        try:
            C = json.load(open(os.path.join(HERE, 'calcs', f + '.json'), encoding='utf-8'))
        except Exception:
            continue
        i = next((x for x in C['inputs'] if x['id'] in ('code', 'pay')), None)
        g = {}
        for t, v in (i or {}).get('options', []):
            if '공포 전' in t:
                continue
            m = re.match(r'(.*?)\s*(\d+)호봉', t)
            v = int(v)
            pay = v % 10 ** 8 if f.startswith('civil') else (v // 10 ** 7 if v > 10 ** 9 else v)
            if m and 10 ** 6 < pay < 10 ** 7:
                g.setdefault(m[1] or '호봉', []).append([int(m[2]), pay])
        if g:
            D[nm] = {'u': f'/money/tools/{f}/', 'g': g}
    if not D:
        return ''
    js = json.dumps(D, ensure_ascii=False, separators=(',', ':')).replace('</', '<' + chr(92) + '/')
    return ('<section class="gv-pay" aria-labelledby="gv-t"><h2 id="gv-t">2027년 내 봉급</h2><div class="r"><label><span>직군</span><select id="gv-a"></select></label><label id="gv-bl"><span>직급·계급</span><select id="gv-b"></select></label><label><span>호봉</span><select id="gv-c"></select></label></div>'
            '<p class="o" aria-live="polite"><span>월 봉급</span><b id="gv-o">2,258,800원</b><small>수당과 공제 전 금액</small></p><a class="m" id="gv-m" href="/money/tools/civil-servant-pay-step-calculator/">수당 더한 금액 보기</a>'
            '<script type="application/json" id="gv-d">' + js + '</script><script>(function(){var D=JSON.parse(document.getElementById("gv-d").textContent),$=function(i){return document.getElementById(i)},a=$("gv-a"),b=$("gv-b"),c=$("gv-c");'
            'function fill(s,L){s.innerHTML="";L.forEach(function(x){s.add(new Option(x[0],x[1]))})}'
            'function B(){var k=Object.keys(D[a.value].g);fill(b,k.map(function(x){return[x,x]}));$("gv-bl").hidden=k.length<2;$("gv-m").href=D[a.value].u;C()}'
            'function C(){var o=c.selectedOptions[0]&&c.selectedOptions[0].text;fill(c,D[a.value].g[b.value].map(function(x){return[x[0]+"호봉",x[1]]}));[].forEach.call(c.options,function(p){if(p.text===o)p.selected=true});O()}'
            'function O(){$("gv-o").textContent=(+c.value).toLocaleString()+"원"}'
            'fill(a,Object.keys(D).map(function(x){return[x,x]}));a.onchange=B;b.onchange=C;c.onchange=O;B()})()</script></section>')


def _gov_sections():
    today = datetime.date.today()
    ev = []
    for nm, sl, L in GOV_EV:
        u = f'/money/guide/{sl}/'
        n = next(((datetime.date.fromisoformat(d), t) for d, t in L if datetime.date.fromisoformat(d) >= today), None)
        if n and _exists(u):
            ev.append(((n[0] - today).days, nm, n[1], n[0], u))
    ev.sort()
    out = ''
    if ev:
        li = ''.join(f'<li><a class="ct-card" href="{u}"><span class="d">{"오늘" if not k else f"D-{k}"}</span><h3>{E(nm)}</h3><p>{E(t)}{"" if "월" in t else f" {d.month}월 {d.day}일"}</p></a></li>' for k, nm, t, d, u in ev[:8])
        out += '<section class="ct-sec">' + _hd('공무원 시험 일정', ('/exam/', '시험 일정 전체')) + f'<ul class="ct-grid">{li}</ul></section>'
    bk = ''.join(f'<li><a href="/exam/bank/{b}/">{E(t)}</a></li>' for b, t in GOV_BANK if os.path.exists(os.path.join(ROOT, 'exam', 'bank', b, 'index.html')))
    # 내 시험: 고른 시험을 이 브라우저에 기억하고, 다음 일정·하루 3문제·메일 신청을 그 시험으로 바꾼다
    import interest as IT
    now, cards, seen = {}, '', False
    for k, nm, evn in GOV_FAM:
        now[k] = [[f'{n} {t}' + ('' if '월' in t else f' {d.month}월 {d.day}일'), '오늘' if not dd else f'D-{dd}', u] for dd, n, t, d, u in ev if n in evn]
        c = IT.exam_card(k)
        if c:
            cards += c.replace('<aside class="jn"', '<aside hidden class="jn"').replace(IT.JOIN_ASSET, '')
            seen = True
    now['milciv'] = [['군무원 시험 일정과 최근 경쟁률', '', '/money/guide/military-civilian-2027-exam-schedule-guide/']]
    my = ('<section class="ct-sec" id="myex"><div class="ct-hd"><h2>내 시험</h2><a href="/exam/bank/">문제은행 전체 →</a></div><p class="ct-note">시험을 고르면 다음 일정과 그 과목 문제가 매일 여기에 나옵니다.</p>'
          '<div class="gv-ch" role="group" aria-label="시험 고르기">' + ''.join(f'<button type="button" data-f="{k}" aria-pressed="false">{E(nm)}</button>' for k, nm, _ in GOV_FAM) + '</div><ul class="ct-list gv-nx" hidden></ul><div id="d3" data-wait></div>'
          + cards + (IT.JOIN_ASSET if seen else '') + '<script defer src="/assets/daily/d3.js?v=3"></script><script type="application/json" id="myex-d">' + json.dumps(now, ensure_ascii=False, separators=(',', ':')) + '</script>'
          '<script>document.addEventListener("DOMContentLoaded",function(){var S=document.getElementById("myex"),N=JSON.parse(document.getElementById("myex-d").textContent),K="gv_exam",nx=S.querySelector(".gv-nx"),q=document.getElementById("d3");'
          'function set(f){S.querySelectorAll(".gv-ch button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.f===f)});S.querySelectorAll(".jn").forEach(function(c){c.hidden=c.dataset.e!==f});nx.innerHTML="";(N[f]||[]).forEach(function(x){var l=document.createElement("li"),a=document.createElement("a"),d=document.createElement("b");a.href=x[2];d.textContent=x[1];if(x[1])a.appendChild(d);a.appendChild(document.createTextNode(x[0]));l.appendChild(a);nx.appendChild(l)});nx.hidden=!nx.children.length;q.hidden=f==="teacher";if(window.D3load&&f!=="teacher")D3load(f)}'
          'S.querySelectorAll(".gv-ch button").forEach(function(b){b.onclick=function(){try{localStorage.setItem(K,b.dataset.f)}catch(e){}set(b.dataset.f)}});var f="";try{f=localStorage.getItem(K)||""}catch(e){}if(N[f])set(f);else if(window.D3load)D3load("civil")})</script></section>')
    out = my + out
    out += '<section class="ct-sec">' + _hd('과목별 문제', ('/exam/bank/', '문제은행 전체')) + f'<ul class="gv-bk">{bk}</ul></section>'
    tp, ph = '', []
    for nm, p, hub, L in GOV_TP:
        li = ''.join(f'<li><a href="/money/guide/{s}/">{E(t)}</a></li>' for s, t in L if _exists(f'/money/guide/{s}/'))
        if li:
            ph.append(p)
            tp += f'<section class="ct-tp"><a class="im" href="/money/guide/{hub}/">{GPH.thumb(p)}<h2>{E(nm)}</h2></a><ul class="ct-list">{li}</ul></section>'
    out += '<section class="ct-sec">' + _hd('봉급과 채용', ('/money/guide/t/public/', '공무원 글 전체')) + f'<div class="ct-tps">{tp}</div>{GPH.credit(ph)}</section>'
    out += ('<section class="ct-sec">' + _hd('생활 제도', ('/money/guide/', '제도 가이드 전체'))
            + '<ul class="gv-bk">' + ''.join(f'<li><a href="{u}">{E(n)}</a></li>' for n, (u, _) in GROUP_HUB.items() if n != '공무원·군인 급여') + '</ul></section>')
    return out


def sections(ctx, ic):
    ex = _exams()
    cnt = {}
    for x in ex:
        cnt[x.get('category')] = cnt.get(x.get('category'), 0) + 1
    out = hero(ic)
    out += _pay_box() + _gov_sections()
    join = ('<section class="ct-sec" id="join"><div class="ct-hd"><h2>회원 기능</h2></div><p class="ct-note">무료로 가입하면 시험 일정과 푼 문제를 저장해 어디서나 이어 볼 수 있습니다.</p>'
            '<p style="margin:14px 0"><button type="button" class="ct-join" onclick="if(window.JUP&&JUP.authModal){JUP.authModal(function(){location.href=&#39;/me/&#39;})}else{location.href=&#39;/me/&#39;}">가입하기</button></p></section><script>try{if(localStorage.getItem("jupjup_tok"))document.getElementById("join").hidden=true}catch(e){}</script>')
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
    up = _upcoming(ex, 6)
    up = [t for t in up if t[1].get('category') != '공무원']
    if up:
        li = ''
        for dday, x in up:
            tag = '오늘' if dday == 0 else f'D-{dday}'
            far = '' if dday <= 30 else ' far'
            li += (f'<li><a class="ct-card" href="/exam/{E(x["id"])}/"><span class="d{far}">{tag}</span>'
                   f'<h3>{E(x["name"])}</h3><p>{E(x.get("exam_date") or "")} · {E(x.get("category") or "")}' + (' · 접수 확인' if dday <= 14 else '') + '</p></a></li>')
        out += '<section class="ct-sec">' + _hd('자격증·어학 시험', ('/exam/', '시험 일정 전체')) + f'<ul class="ct-grid">{li}</ul></section>'
    bk = _banks()
    ar = _articles()
    n_c = ctx.get('n_contest')
    if False:   # 2026-12-29 애드센스 정리: 공모전 칸은 첫 화면에서 내리고 바닥글 링크만 남김
        out += ('<section class="ct-sec">' + _hd('공모전', ('/contest/', '공모전 찾기'))
            + '<div class="ct-ban"><img src="/assets/ruri/o_sn_point.webp" alt="" width="84" height="116"><div><b>학생·취준생이 낼 수 있는 공모전'
            + (f' {n_c}건' if n_c else '') + '</b><span>마감이 가까운 순서로 정리했습니다.</span></div></div></section>')
    out += join + '</div>'
    out += '<link rel="stylesheet" href="/assets/home/home2.css?v=11"><link rel="stylesheet" href="/assets/home/ct.css?v=15"><script defer src="/assets/home/home2.js?v=3"></script>'
    return out
