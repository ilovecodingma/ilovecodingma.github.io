"""연말정산 모음 쪽(/money/guide/hub/year-end/) 본문. 2026-12-29: 설 선물 글까지 섞이던 주소 규칙 목록을 상황별 순서로 바꿈.
날짜는 각 글(year-end-tax-2026-company-submission-calendar 등)과 같은 값."""
import html
E = html.escape
TITLE = '2027 연말정산 모음 — 1월 15일 간소화부터 환급까지, 날짜 순서와 공제별 안내'
DESC = '2027년 1월 연말정산을 날짜 순서로 정리했습니다. 간소화 자료 조회, 일괄제공 동의, 부양가족·카드·의료비·월세 공제, 환급금 지급일과 추가 납부 분납까지 상황에 맞는 글을 골라 볼 수 있습니다.'
LEAD = '2027년 초에 하는 연말정산은 2026년 한 해 동안 벌고 쓴 돈을 정산합니다. 1월 15일에 간소화 자료가 열리고, 회사가 일괄제공을 쓰면 1월 19일까지 동의합니다. 공제신고서는 2월분 급여를 받기 전에 회사가 정한 날까지 내고, 결과는 2월 급여명세서에서 확인합니다.'
DATES = [('1월 15일(금)', '간소화 자료 조회 시작'), ('1월 19일(화)', '일괄제공 동의와 부양가족 자료제공 동의 마감'), ('1월 20일(수)', '추가로 낸 자료까지 다시 확인'),
         ('2월분 급여 전', '공제신고서와 증빙을 회사에 제출'), ('3월 10일(수)', '회사가 지급명세서 제출'), ('5월 1일~31일', '빠뜨린 공제는 종합소득세 신고 때 반영')]
GROUPS = [
 ('먼저 볼 글', '처음이라면 일정표와 간소화 이용 방법부터 봅니다.', [
  ('year-end-tax-2026-company-submission-calendar', '회사원이 언제 무엇을 내야 하는지'), ('year-end-tax-simplified-data-supply-schedule', '간소화 자료를 언제 받아야 다 나오는지'),
  ('year-end-simplified-data-dependent-consent', '부모님과 자녀 자료를 받는 동의 방법'), ('year-end-tax-2027-changes', '이번 정산에서 바뀐 공제'), ('year-end-tax-preview-service-hometax-guide', '환급액을 미리 보는 방법')]),
 ('공제 항목별로 확인하기', '금액이 큰 항목부터 요건을 맞춰 봅니다.', [
  ('year-end-dependents-deduction-criteria', '부양가족의 나이와 소득 기준'), ('additional-personal-deduction-senior-disabled-single-parent', '경로우대·장애인·한부모 추가공제'), ('child-tax-credit', '자녀 나이별 세액공제'),
  ('credit-card-income-deduction-rate-limit-year-end-2026', '카드는 총급여 25%를 넘긴 금액부터'), ('medical-expense-tax-deduction-year-end', '총급여 3%를 넘긴 병원비부터'), ('medical-expense-couple-who-claims', '맞벌이 부부의 의료비는 누가 받나'),
  ('wolse-tax-credit', '소득과 집 크기 조건, 돌려받는 비율'), ('pension-savings-credit', '연금저축과 IRP의 한도'), ('year-end-donation-deduction-guide', '기부금 종류별 비율과 한도'), ('k-pass-refund-vs-year-end-transit-deduction-overlap-guide', 'K-패스 환급과 대중교통 공제')]),
 ('돌려받거나 더 낼 때', '결과는 결정세액과 이미 뗀 세금의 차이입니다.', [
  ('year-end-tax-refund-check-payment-date', '환급금이 들어오는 날과 조회'), ('year-end-settlement-calculation-order-decision-tax-2026', '환급액이 정해지는 순서'), ('earned-income-deduction-table-2026-year-end-guide', '총급여별 근로소득공제 표'),
  ('year-end-additional-tax-installment-feb-april-2027', '추가로 낼 세금을 나눠 내는 조건'), ('salary-withholding-tax-rate-adjust-80-120-percent-2027', '매달 떼는 세금을 줄이거나 늘리기')]),
 ('회사를 옮겼거나 사정이 다를 때', '퇴사, 이직, 부업, 외국인 근로자는 처리하는 순서가 다릅니다.', [
  ('mid-year-resign-job-change-year-end-settlement', '중간에 퇴사하거나 이직한 사람'), ('salaried-worker-may-income-tax-filing-exceptions-2027', '5월에 다시 신고해야 하는 직장인'),
  ('insurance-agent-business-income-year-end-settlement-feb-2027', '보험설계사와 방문판매원'), ('foreign-worker-flat-tax-19-percent-year-end-2026', '외국인 근로자의 19% 단일세율')])]
CALC = '/money/tools/year-end-tax-settlement-calculator-2026/'
def slugs(): return [s for _h, _d, l in GROUPS for s, _t in l]
def body(names):
    """names: 있는 글 {주소: 이름}. 없는 글은 뺀다."""
    n = sum(s in names for s in slugs())
    b = (f'<p class="bc"><a href="/">홈</a> › <a href="/money/guide/">제도 가이드</a> › 연말정산</p><h1>2027 연말정산 모음</h1><p>{E(LEAD)}</p>'
         '<h2>날짜 순서</h2><div class="tblw"><table class="xb"><thead><tr><th>날짜</th><th>할 일</th></tr></thead><tbody>'
         + ''.join(f'<tr><td>{E(a)}</td><td>{E(c)}</td></tr>' for a, c in DATES) + '</tbody></table></div>'
         f'<p class="g-calc"><span>총급여와 쓴 돈을 넣으면 돌려받을지 미리 볼 수 있습니다.</span><a href="{CALC}">내 연말정산 계산하기</a></p>')
    for h, d, l in GROUPS:
        li = ''.join(f'<li><a href="/money/guide/{s}/"><b>{E(names[s])}</b></a><br>{E(t)}</li>' for s, t in l if s in names)
        if li: b += f'<h2>{E(h)}</h2><p>{E(d)}</p><ul class="gm-l">{li}</ul>'
    import json, os
    for x in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hub_yearend_blocks.json'), encoding='utf-8')):
        b += f'<h2>{E(x["h"])}</h2>' + (f'<p>{E(x["p"])}</p>' if x.get('p') else '')
        if x.get('table'):
            t = x['table']; b += '<div class="tblw"><table class="xb"><thead><tr>' + ''.join(f'<th>{E(c)}</th>' for c in t[0]) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{E(c)}</td>' for c in r) + '</tr>' for r in t[1:]) + '</tbody></table></div>'
        if x.get('ul'): b += '<ul>' + ''.join(f'<li>{E(c)}</li>' for c in x['ul']) + '</ul>'
    return b, n
if __name__ == '__main__':
    import json, os
    G = {g['slug']: g['name'] for g in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kin_guides.json'), encoding='utf-8'))['guides']}
    print('없는 글', [s for s in slugs() if s not in G]); print(body(G)[1], '편'); print([G.get(s) for s in slugs()])
