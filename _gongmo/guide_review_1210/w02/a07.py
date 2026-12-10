from lib import *
a=basis(load(7))
a=R(a,'재직했던 회사 (공식 확인: 법령 조문)','재직했던 회사')
s=sec(a,'납세증명서·과세표준증명 발급')
s['table']=[r for r in s['table'] if r[0]!='유효기간'] + [['유효기간','발급일부터 30일. 고지된 국세가 있으면 30일보다 짧을 수 있어요','']] if False else [r for r in s['table'] if r[0]!='유효기간']
s['table'].append(['유효기간','발급일부터 30일. 고지된 국세가 있으면 30일보다 짧을 수 있어요','-'])
s=sec(a,'건강보험 자격득실확인서·납부확인서')
s['table']=[r for r in s['table'] if r[0]!='수수료']
s=sec(a,'소득이 없거나 신고 이력이 없는 경우')
s['ul']=[u for u in s['ul'] if '공식 확인' not in u]
a['appendix']=[]
chk(a);save(7,a)
