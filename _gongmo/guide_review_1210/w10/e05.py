from _lib import *
x=load('commercial-lease-renewal')
x['basis']=x['basis'].replace('2026-10-23','2026-12-10')
x['desc']="상가건물 임대차보호법 제10조 계약갱신 요구 기간(만료 6개월 전~1개월 전), 갱신 거절 사유 8가지, 전체 10년 한도, 제10조의8 차임 연체 해지, 제11조 차임 증액 한도 5%를 조문으로 정리했습니다."
for s in x['sections']:
    if 'table' in s:
        s['table']=[r for r in s['table'] if not (r[0] in('실제 거절의 적법 여부','연체 판단 기준 시점','내 상가가 어느 구간인지'))]
save(x);check(x)
