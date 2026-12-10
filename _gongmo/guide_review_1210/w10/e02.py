from _lib import *
D1='2026-12-10'
x=load('childcare-leave-procedure')
x['basis']="남녀고용평등법·시행령·시행규칙(2026.9.18. 시행) 안내 기준 · 줍줍 확인일 "+D1
x['sources'].append(['고용노동부 「남녀고용평등법 시행령·고용보험법 시행령 개정안 국무회의 의결」(2026-08-11)','https://www.moel.go.kr/news/enews/report/enewsView.do?news_seq=19768'])
save(x);check(x)
x=load('relief-coupon-eligibility')
x['basis']="행정안전부·정책브리핑 안내 기준 · 줍줍 확인일 "+D1
x['lead']=x['lead'].replace('2026년 10월 23일 현재','2026년 12월 10일 현재').replace('끝났어요','끝났습니다')
x['desc']="2025 민생회복 소비쿠폰과 2026 고유가 피해지원금의 대상·금액·신청기간·사용처와 종료 여부, 링크 문자 사칭 주의를 행정안전부·정책브리핑 기준으로 정리했습니다."
x['faq'][0][1]="2025년 민생회복 소비쿠폰은 신청이 끝났고 사용기한도 2025년 11월 30일에 지났습니다. 행정안전부 안내에 1·2차 외의 추가 지급 계획은 없습니다."
save(x);check(x)
