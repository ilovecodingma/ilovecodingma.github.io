from _lib import *
x=load('academy-fee-refund')
x['basis']=x['basis'].replace('2026-10-23','2026-12-10')
x['desc']="학원법 제18조와 시행령 제18조·별표 4에 적힌 교습비등 반환 사유, 반환 기한(사유 발생일부터 5일 이내), 교습 시작 전 전액·총 교습시간 1/3·1/2 경과 기준 금액, 제15조 교습비 게시·고지 의무를 정리했습니다."
save(x);check(x)
