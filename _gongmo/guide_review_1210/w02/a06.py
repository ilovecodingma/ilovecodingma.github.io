from lib import *
a=basis(load(6))
s=sec(a,'어디서 내 가입·상실 내역을 보나요')
for r in s['table']:
    if r[0]=='건강보험 자격':
        r[1]='국민건강보험공단 누리집(nhis.or.kr)·건강보험25시 앱·고객센터 1577-1000·지사에서 자격득실확인서를 받을 수 있어요'
        r[2]='국민건강보험공단 안내, 국민건강보험법 제11조(자격 확인 청구)'
a['appendix']=[]
chk(a);save(6,a)
