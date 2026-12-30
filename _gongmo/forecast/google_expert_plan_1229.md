# 구글 유입 기획 — 전문 분야 (2026-12-29, 사용자 지시)
사용자: 「구글쪽은 전문적인 부분을 많이 서치하니 한번 해당부분으로 유입도 기획해서 작업해」

## 근거 (서치콘솔 10/1~12/12, 수능·스포츠 제외)
- 공무원·군경 보수와 채용: 검색어 314, 노출 3,194, 클릭 109, 평균 7.2위
- 노무·4대보험 실무: 검색어 243, 노출 1,140, 클릭 23, 평균 14.4위 (산재요율 5위, 상실신고 9위, 배치전검진 5위)
- 보훈·기초수급 제도: 검색어 80, 노출 510, 클릭 4, 평균 18.4위 (취업지원대상자 9위, 조건부수급자 8위)
- 세무 신고(28위)·민원 절차(27위)는 약함 → 새로 늘리지 않음

## 글 쓰는 기준
1. 법률이 아니라 시행령·시행규칙·별표·고시 원문까지 내려가서 실제 금액과 서식을 적는다 (예: 과태료 상한이 아니라 별표의 1명당 금액)
2. 근거 조문을 표 한 칸으로 넣고, 원문 주소를 출처에 건다
3. 담당자용 확인 목록과 당사자용 순서를 한 글에 같이 둔다
4. 같은 분야 글끼리 서로 건다. 새 글보다 기존 글을 다시 쓰고 겹치는 글은 합친다
5. 막아 둔(noindex) 글은 다시 쓴 뒤에만 푼다 (draft.py 가 풀어 줌)

## 순서
### 1축 사업장 노무·산재·4대보험
- [x] four-insurance-loss-report-late-cancel (상실신고)
- [x] risk-assessment-fine-50-workers-2027 (위험성평가, 1/1 시행)
- [x] industrial-insurance-prevention-rate-risk-assessment-discount (산재예방요율, 막힘)
- [x] (12/29) payslip-issuance-obligation-check (임금명세서 과태료 별표, 막힘)
- [x] (12/29) ordinary-wage-hourly-calculation-2024-supreme-court (통상임금, 막힘)
- [x] (12/29) work-rules-change-consent-article-94 (취업규칙, 막힘)
- [x] (12/29) dismissal-written-notice-effect-article-27 + dismissal-written-notice-without-document-invalid (해고 서면통지, 합치기)
- [x] (12/29) industrial-accident-claim + industrial-accident-benefits (산재 신청, 합치기, 막힘)
- [x] (12/29) commute-accident-industrial-insurance-criteria-2027 + icy-road… + company-dinner… (출퇴근재해, 합치기)
- [ ] employer-industrial-insurance-report-deadline-calendar-2027 (산재 신고 기한, 막힘)
- [ ] employment-industrial-wage-total-report-march-15-2027 + wage-total-report-2027… (보수총액, 합치기, 2월 안에)
- [x] recommended-resignation-employer-disadvantage (이직확인서 코드)
- [x] family-member-four-insurance-obligation (12/29)
### 2축 공무원·군경
- [x] 봉급표·수당 확정 반영 (국무회의 뒤) → 봉급표 묶음 서로 걸기
- [ ] civil-servant-initial-step-career-recognition-2027-guide (초임호봉 획정)
- [ ] civil-servant-regular-step-increase-rules-2027-guide (승급)
- [ ] civil-servant-discipline-pay-cut-salary-2027-guide (징계 감액)
- [ ] civil-servant-annual-leave-compensation-pay-2027-guide (연가보상비)
- [ ] military-civilian-2027-exam-schedule-guide (군무원)
### 3축 보훈·기초수급
- [ ] veterans-compensation-apply (보훈 신청, 막힘)
- [ ] livelihood-benefit-separate-payment-young-20s (분리지급, 막힘, 6위였음)
- [ ] basic-livelihood-car-asset-criteria-2027 (자동차 기준)

## 재는 법
서치콘솔 노출·클릭을 축별로 매주 월요일에 본다. 첫 신호는 「크롤링됨 - 색인 안 됨」이 풀리는지다.

## 12/30 점검 (사용자 「사이트 전문성 글들도 구글 SEO 구축으로 작업 들어가고」)
- URL 검사 276편(공무원·노무·복지·세금 가운데 다시 쓴 글): 색인 7, 크롤링됨-색인 안 됨 165(이 가운데 129편은 12/13 전에 읽어 간 뒤 다시 안 옴), 구글이 모름 101, noindex 로 기억 3
- 분야 모음 t/work·t/tax·t/welfare·t/exam 도 구글이 모름
- 원인 하나: 사이트맵 lastmod 905개가 날마다 오늘 날짜 → 고침(lastmod_src.json, 원고 해시 기준). 원고 없는 쪽은 lastmod 를 쓰지 않음
- 전문 사이트맵 sitemap-pro.xml(331) 새로 만들어 제출. 첫 화면·글 경로에서 분야 모음으로 연결
- 색인 요청: 분야 모음 5곳 완료(12/30). 남은 5건은 11:11 회차
- 다시 재기: `python -X utf8 C:/Users/k/tools/guide_merge/gexp.py <결과.json>` — 월요일(1/4)마다. 볼 숫자: 색인 7 → ?, 모름 101 → ?, 12/13 전 크롤링 129 → ?
