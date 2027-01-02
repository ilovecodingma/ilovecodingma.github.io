"""글의 답 바로 위에 붙는 「직접 계산하기·문제 풀기」 한 칸 (2026-12-29). 한 사람이 보는 쪽수를 늘리려는 것.
주소와 제목으로만 짝을 정하고, 짝이 분명하지 않으면 붙이지 않는다. 시험: python -X utf8 calc_link.py"""
import os, re, html
HERE = os.path.dirname(os.path.abspath(__file__))
T, B = '/money/tools/', '/exam/bank/'
# (주소·제목에 맞는 말, 있으면 빼는 말, 갈 곳, 설명, 단추 글)
RULES = [
 (r'^sinjeong-highway-toll', r'', '/money/guide/lunar-new-year-2027-holiday-guide/', '설날은 2월 7일, 대체공휴일은 2월 9일입니다.', '설 연휴 날짜와 연차 보기'),
 (r'^veteran-honor-allowance', r'', '/money/guide/veterans-benefit-increase-2027/', '상이등급별 보상금과 유족 금액을 표로 볼 수 있습니다.', '2027년 보훈급여 금액표 보기'),
 (r'^(eitc|child-tax-credit)', r'', T+'eitc-calculator-2027/', '가구와 총급여, 자녀 수를 넣으면 예상 장려금이 나옵니다.', '내 장려금 계산하기'),
 (r'^overseas-stock', r'', T+'overseas-stock-tax-calculator/', '이익과 손실을 넣으면 250만원 공제 뒤 낼 세금이 나옵니다.', '내 양도세 계산하기'),
 (r'^(soldier-(pay|savings)|military-(discharge|enlistment|physical)|army-technical|air-force-technical)', r'', T+'soldier-pay-savings-calculator-2027/', '군별 복무 기간과 적금 금액을 넣으면 전역할 때 받는 돈이 나옵니다.', '전역할 때 받는 돈 계산하기'),
 (r'^culture-nuri-card', r'', T+'median-income-2027-calculator/', '가구원 수와 소득을 넣으면 중위소득의 몇 %인지와 수급 기준이 나옵니다.', '우리 집 기준 확인하기'),
 (r'^(nps|civil-servant)-pension-increase|^nhis-dependent-registration', r'', T+'pension-increase-calculator-2027/', '지금 받는 연금을 넣으면 2027년 금액과 피부양자 기준 초과 여부가 나옵니다.', '오른 연금 계산하기'),
 (r'^teacher-exam-2027-(schedule|secondary|first)', r'', T+'teacher-pay-step-calculator/', '발령 뒤 받을 봉급을 호봉별로 볼 수 있습니다.', '첫 호봉 봉급 보기'),
 (r'^civil-servant-allowance-2027', r'', T+'civil-servant-overtime-pay-calculator-2027/', '직급과 야근한 날을 넣으면 한 달 수당이 나옵니다.', '내 시간외수당 계산하기'),
 (r'^(civil-servant-field-worker|police-officer-2026-second-final)', r'', T+'police-fire-pay-step-calculator/', '계급과 호봉을 고르면 2027년 봉급이 바로 나옵니다.', '내 계급 봉급 보기'),
 (r'^(military-civilian-pay|civil-servant-pay-day|civil-servant-annual-(leave|pay))', r'', T+'civil-servant-pay-step-calculator/', '직급과 호봉을 고르면 2027년 봉급과 수당이 바로 나옵니다.', '내 호봉 봉급 보기'),
 (r'^police-firefighter-recruit-physical', r'', B+'police-science-basic/', '경찰학 기본 문제를 바로 풀어 볼 수 있습니다.', '경찰학 문제 풀기'),
 (r'산업안전기사', r'', B+'industrial-safety-law-basic/', '산업안전보건법 기준을 문제로 바로 확인할 수 있습니다.', '산업안전 법규 문제 풀기'),
 (r'^civil-servant-(side-job|disciplin|employment-physical|leave)', r'', B+'civil-servant-law-basic/', '복무·휴직·징계 규정을 사례 문제로 바로 확인할 수 있습니다.', '국가공무원법 문제 풀기'),
 (r'^employment-contract-basics', r'', B+'labor-standards-basic/', '근로계약과 임금, 근로시간 규정을 문제로 바로 확인할 수 있습니다.', '근로기준법 문제 풀기'),
 (r'^bar-exam-2027', r'', B+'criminal-law-basic/', '형법 조문과 판례를 문제로 바로 확인할 수 있습니다.', '형법 문제 풀기'),
 (r'^suneung-2027-absolute-grade', r'', B+'csat-english-vocab/', '수능 영어 어휘를 문제로 바로 연습할 수 있습니다.', '수능 영어 어휘 풀기'),
 (r'^national-technical-qualification', r'', B+'engineer-info-processing-basic/', '정보처리기사 필기 개념을 문제로 바로 확인할 수 있습니다.', '정보처리기사 문제 풀기'),
 (r'civil-servant-overtime|공무원 시간외', r'', T+'civil-servant-overtime-pay-calculator-2027/', '직급과 야근한 날을 넣으면 한 달 수당이 나옵니다.', '내 시간외수당 계산하기'),
 (r'휴일근로수당|야간수당|연장수당|overtime-night', r'공무원|군인|경찰|소방', T+'overtime-night-holiday-pay-calculator/', '시급이나 월급과 일한 시간을 넣으면 수당이 나옵니다.', '내 수당 계산하기'),
 (r'보훈연금|보훈급여|veterans-benefit', r'시험|의료|기초연금', T+'veterans-benefit-calculator-2027/', '상이등급과 가족을 고르면 한 달 합계가 바로 나옵니다.', '내 보훈급여 계산하기'),
 (r'교사 호봉|교사 봉급|교원 봉급|teacher-(salary|pay)', r'임용|시험', T+'teacher-pay-step-calculator/', '호봉을 고르면 2027년 교사 봉급이 바로 나옵니다.', '내 호봉 봉급 보기'),
 (r'(경찰|소방)[^—]{0,12}(봉급|월급|호봉)', r'시험|채용|접수', T+'police-fire-pay-step-calculator/', '계급과 호봉을 고르면 2027년 봉급이 바로 나옵니다.', '내 계급 봉급 보기'),
 (r'(교정|공안)[^—]{0,12}(봉급|월급|호봉)', r'시험|채용|접수', T+'public-security-pay-step-calculator/', '계급과 호봉을 고르면 2027년 봉급이 바로 나옵니다.', '내 계급 봉급 보기'),
 (r'공무원[^—]{0,14}(봉급|월급|호봉|정근수당|실수령)|civil-servant-(pay|salary)', r'군인|시험|접수', T+'civil-servant-pay-step-calculator/', '직급과 호봉을 고르면 2027년 봉급과 수당이 바로 나옵니다.', '내 호봉 봉급 보기'),
 (r'퇴직금', r'중간정산|퇴직연금|IRP|체불|지연|세금|4대보험|알바 4대', T+'severance/', '입사일과 월급을 넣으면 받을 퇴직금이 나옵니다.', '내 퇴직금 계산하기'),
 (r'실업급여|구직급여', r'사업주|요율|외국인|자영업|65세|미가입', T+'unemployment/', '퇴사일, 나이, 월급을 넣으면 하루 금액과 받는 날수가 나옵니다.', '내 실업급여 계산하기'),
 (r'주휴수당', r'', T+'weekly-holiday-pay-calculator/', '시급과 일주일 근로시간을 넣으면 주휴수당이 나옵니다.', '내 주휴수당 계산하기'),
 (r'연차\s?수당|연차 미사용', r'공무원', T+'annual-leave-pay-calculator/', '월급과 남은 연차를 넣으면 수당이 나옵니다.', '내 연차수당 계산하기'),
 (r'장애인 ?고용부담금', None, T+'disability-employment-levy-calculator-2027/', '상시근로자와 장애인 근로자 수를 넣으면 1월에 신고할 금액이 나옵니다.', '부담금 계산하기'),
 (r'최저임금|최저시급', r'업종|산입|달라지는', T+'minimum-wage-calculator-2027/', '근로시간과 받는 돈을 넣으면 최저임금보다 적은지 확인할 수 있습니다.', '내 월급 확인하기'),
 (r'(사업주|사장|직원)[^—]{0,14}(4대보험|보험료)', r'65세|산재', T+'employer-four-insurance-calculator-2027/', '직원 월급을 넣으면 사업주 부담액이 나옵니다.', '사업주 부담액 계산하기'),
 (r'고용보험요율|고용보험료율|(산재|산업재해)[^—]{0,8}(요율|보험료율)|industrial-accident-(insurance-rate|premium)', r'예술인|노무제공|자영업|부과|신고', T+'employer-four-insurance-calculator-2027/', '직원 월급을 넣으면 사업주 부담액이 나옵니다.', '사업주 부담액 계산하기'),
 (r'실수령|연봉', r'공무원|군인|교사|경찰|소방|부사관|하사|대출|상한액', T+'salary/', '연봉을 넣으면 2027년 월 실수령액이 나옵니다.', '내 실수령액 계산하기'),
 (r'4대보험|건강보험료율|국민연금 (보험료|요율)|고용보험료율|insurance-rates-2027|nps-health-insurance-rate', r'산재|산업재해|미가입|상실|환급', T+'four-insurance-calculator-2027/', '월급을 넣으면 2027년에 떼는 4대보험료가 나옵니다.', '내 4대보험료 계산하기'),
 (r'중위소득|생계급여|의료급여|주거급여|교육급여', r'부양의무|자동차|의뢰서|임플란트|지급일|조기 지급|바우처|활동지원비|법률구조|예비양육', T+'median-income-2027-calculator/', '가구원 수를 넣으면 2027년 기준 금액이 나옵니다.', '우리 집 기준 금액 보기'),
 (r'자동차세', r'환급 계좌|체납|늦|폐차', T+'car-tax-prepay-discount-calculator/', '배기량과 차령을 넣으면 연납으로 줄어드는 금액이 나옵니다.', '내 자동차세 계산하기'),
 (r'고향사랑', r'', T+'hometown-donation-tax-credit-calculator/', '기부 금액을 넣으면 돌려받는 세금과 답례품 한도가 나옵니다.', '공제액 계산하기'),
 (r'재산세', r'종합부동산|취득세', T+'property-tax-calculator-2027/', '공시가격을 넣으면 재산세가 나옵니다.', '내 재산세 계산하기'),
 (r'양도세|양도소득세', r'주식|해외|분양권|입주권|상속|재개발|오피스텔|정책', T+'capital-gains-tax-calculator-2027/', '산 값과 판 값을 넣으면 양도세가 나옵니다.', '내 양도세 계산하기'),
 (r'증여세', r'', T+'gift-tax-calculator-2026/', '금액과 관계를 넣으면 증여세가 나옵니다.', '내 증여세 계산하기'),
 (r'종합소득세 ?(세율|계산)', r'퇴직', T+'income-tax-bracket-calculator/', '과세표준을 넣으면 세금과 구간이 나옵니다.', '내 소득세 계산하기'),
 (r'연말정산', r'퇴사|중소기업|사업자|보험모집|일정|간소화 서비스|외국인|경정|사업소득|종합소득세 신고|제공 동의', T+'year-end-tax-settlement-calculator-2026/', '총급여와 쓴 돈을 넣으면 돌려받을지 미리 볼 수 있습니다.', '내 연말정산 계산하기'),
 (r'삼재|띠별|무슨 띠|띠 |운세', r'안전띠', T+'zodiac-samjae-2027-calculator/', '태어난 해를 넣으면 띠와 2027년 삼재 여부가 나옵니다.', '내 띠 확인하기'),
 (r'순경 필기|경찰(공무원)? (채용|시험)', r'신체|체력', B+'police-science-basic/', '경찰학 기본 문제를 바로 풀어 볼 수 있습니다.', '경찰학 문제 풀기'),
 (r'한국사능력검정|한능검', r'순경|토익|가산점', B+'korean-history-advanced/', '심화 기본 개념을 문제로 바로 확인할 수 있습니다.', '한국사 문제 풀기'),
 (r'토익', r'스피킹', B+'toeic-grammar-basic/', '파트 5 문법을 문제로 바로 확인할 수 있습니다.', '토익 문법 문제 풀기'),
 (r'컴활|컴퓨터활용', r'', B+'korcham-computer-2/', '2급 필기 범위를 문제로 바로 확인할 수 있습니다.', '컴활 문제 풀기'),
 (r'정보처리기사|정처기', r'', B+'engineer-info-processing-basic/', '필기 기본 개념을 문제로 바로 확인할 수 있습니다.', '정보처리기사 문제 풀기'),
 (r'SQLD', r'', B+'sqld-basic/', '기본 개념을 문제로 바로 확인할 수 있습니다.', 'SQLD 문제 풀기'),
 (r'ADsP', r'', B+'adsp-basic/', '기본 개념을 문제로 바로 확인할 수 있습니다.', 'ADsP 문제 풀기'),
 (r'의사고시|의사 국가시험', r'', B+'doctor-law-basic/', '보건의약관계법규를 문제로 바로 확인할 수 있습니다.', '의사 법규 문제 풀기'),
 (r'공인노무사|노무사 시험', r'선임|상담', B+'labor-standards-basic/', '1차 노동법 가운데 근로기준법을 문제로 바로 확인할 수 있습니다.', '근로기준법 문제 풀기'),
 (r'^craftsman-2027-first', r'', B+'electric-basic/', '전기기능사 필기 세 과목을 문제로 바로 확인할 수 있습니다.', '전기기능사 문제 풀기'),
 (r'전기기사', r'', B+'electric-basic/', '전기 기초 이론을 문제로 바로 확인할 수 있습니다.', '전기 기초 문제 풀기'),
 (r'편입', r'학점|등록금', B+'transfer-english-basic/', '편입영어 기본 문제를 바로 풀어 볼 수 있습니다.', '편입영어 문제 풀기'),
 (r'외교관후보자|5급 공채|7급 공채', r'봉급|9급 공채', B+'psat-basic/', 'PSAT 언어논리·자료해석·상황판단을 문제로 바로 연습할 수 있습니다.', 'PSAT 문제 풀기'),
 (r'외교관후보자|5급 공채|소방간부후보생|경찰간부후보생', r'봉급', B+'constitution-basic/', '헌법 조문과 결정을 문제로 바로 확인할 수 있습니다.', '헌법 문제 풀기'),
 (r'간호사 국가시험|간호사 국시', r'', B+'nurse-law-basic/', '보건의료법규를 문제로 바로 확인할 수 있습니다.', '법규 문제 풀기'),
 (r'간호조무사', r'', B+'nursing-assistant-basic/', '필기와 실기 이론을 문제로 바로 확인할 수 있습니다.', '간호조무사 문제 풀기'),
 (r'요양보호사', r'급여|가족|보수', B+'caregiver-basic/', '필기 기본 내용을 문제로 바로 확인할 수 있습니다.', '요양보호사 문제 풀기'),
 (r'사회복지사 1급', r'', B+'social-worker-law-basic/', '사회복지법규를 문제로 바로 확인할 수 있습니다.', '법규 문제 풀기'),
 (r'공인중개사', r'중개보수|수수료', B+'realtor-law-basic/', '기본 법규를 문제로 바로 확인할 수 있습니다.', '공인중개사 문제 풀기'),
 (r'군무원', r'봉급|월급', B+'military-civilian-basic/', '기본 과목을 문제로 바로 확인할 수 있습니다.', '군무원 문제 풀기'),
 (r'소방(공무원|사)?[^—]{0,10}(시험|채용)', r'체력|안전관리|신체', B+'fire-law-basic/', '소방관계법규를 문제로 바로 확인할 수 있습니다.', '소방 문제 풀기'),
 (r'공무원 시험|(9급|국가직|지방직)[^—]{0,14}(시험|필기|과목|공채)', r'임용유예|신체검사|면접', B+'admin-law-basic/', '9급 행정법 기본 문제를 바로 풀어 볼 수 있습니다.', '9급 문제 풀기'),
 (r'운전면허 취소 후 다시|운전면허 시력 기준', None, B+'driver-license-written/', '면허시험을 준비한다면 학과시험 범위를 문제로 확인할 수 있습니다.', '학과시험 문제 풀기'),
 (r'운전면허[^—]{0,10}(필기|학과|시험)', r'갱신|적성|대기시간', B+'driver-license-written/', '학과시험 범위를 문제로 바로 확인할 수 있습니다.', '학과시험 문제 풀기'),
]
def _alive(u):
    """갈 곳이 실제로 있을 때만"""
    if u.startswith(T):
        return os.path.exists(os.path.join(HERE, 'calcs', u[len(T):-1] + '.json'))
    return os.path.exists(os.path.join(HERE, '..', *u.strip('/').split('/'), 'index.html'))
def pick(g):
    t = f"{g['slug']} {g.get('name','')} {g['title']}"
    for rx, no, u, d, b in RULES:
        if re.search(rx, t) and not (no and re.search(no, t)) and _alive(u):
            return u, d, b
def box(g):
    p = pick(g)
    if not p: return ''
    u, d, b = p
    return (f'<p class="g-calc"><span>{html.escape(d)}</span><a href="{u}" data-calc="1">{html.escape(b)}</a></p>')
if __name__ == '__main__':
    import json, collections
    G = json.load(open(os.path.join(HERE, 'kin_guides.json'), encoding='utf-8'))['guides']
    C = collections.defaultdict(list)
    for g in G:
        p = pick(g)
        if p: C[p[0]].append(g['title'][:44])
    for u, l in C.items():
        print('\n##', u, len(l)); print('\n'.join('  ' + x for x in l))
    print('붙는 글', sum(map(len, C.values())), '/', len(G)); print('없는 곳', [r[2] for r in RULES if not _alive(r[2])])
