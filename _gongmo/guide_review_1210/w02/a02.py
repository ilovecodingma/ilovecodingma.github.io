from lib import *
a=load(2)
a['basis']=a['basis'].replace('2026-10-23','2026-12-10')
s=sec(a,'환산보증금은 이렇게 계산해요')
s['ul'][3]='표의 기준은 2026-07-01 시행 시행령(대통령령 제36423호) 기준이며 국가법령정보센터에서 2026-12-10 현재 이 시행령이 현행입니다.'
s=sec(a,'소액 우선변제 조건')
s['ul']=s['ul'][:3]
s=sec(a,'보증금을 월세로 바꿀 때와 증액 한도')
s['table']=[r for r in s['table'] if r[0]!='현재 한국은행 기준금리']
a['lead']=a['lead'].replace('해요','합니다') if False else a['lead']
chk(a);save(2,a)
