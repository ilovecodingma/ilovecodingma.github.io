from _l25 import *
import json
def mod(s,fn):
    x=get(s); fn(x); save(x); print(s,tl(x),check(x))
def f(x):
    t=json.dumps(x,ensure_ascii=False).replace('이미 연 계좌가 있는지','이미 전용계좌가 있는지'); x.clear(); x.update(json.loads(t))
mod('retail-treasury-bond-separate-taxation-14-percent',f)
def k(x):
    x['faq']=[q for q in x['faq'] if not q[0].startswith('유아동반실 좌석은 따로')]
    x['faq'].append(['유아동반실 좌석 운임은 일반 좌석과 다른가요?','코레일 안내에서 유아동반실 전용 운임은 밝히지 않았습니다. 승차권 운임과 유아 운임은 코레일 누리집 운임 안내와 여객운송약관을 따릅니다.'])
    x['faq'].append(['유아동반실 소음이 걱정되면 어떻게 하나요?','일반 고객도 유아동반실을 이용할 수 있으므로, 소음이 부담스러우면 예매 때 해당 호차를 피해 좌석을 선택합니다.'])
mod('ktx-infant-companion-car-seat-guide',k)
mod('youth-long-term-fund-income-deduction-year-end-2026',lambda x:x['faq'].append(['2026년 납입을 12월에 몰아서 해도 되나요?','2026년 12월 31일까지 납입한 금액이 해당 연도 공제 대상이고, 연 600만원을 넘는 금액은 공제되지 않습니다.']))
mod('etf-tax-domestic-equity-vs-other-etf-distribution',lambda x:x['faq'].append(['ETF 보수는 세금에 어떻게 반영되나요?','과세 이익은 각종 보수·수수료를 뺀 금액으로 계산하므로, 분배금과 과세 대상 매매차익 모두 비용을 뺀 이익에 15.4%가 붙습니다.']))
mod('mortgage-cancellation-registration-self-cost',lambda x:x['faq'].append(['근저당 말소 후 확인은 어디서 하나요?','인터넷등기소에서 등기사항증명서를 열람해 을구의 근저당권에 말소 표시가 됐는지 확인합니다.']))
mod('debtor-default-list-registration-guide',lambda x:x['faq'].extend([['등재되면 금융거래에 영향이 있나요?','등재결정 법원은 명부 부본을 금융기관 등에 보내 신용정보로 활용하게 할 수 있습니다(민사집행법 제72조제3항).'],['등재 사실은 어디에 통지되나요?','명부 부본이 채무자 주소지 시·구·읍·면에 보내지고, 말소되면 부본을 받은 시·구·읍·면장과 금융기관 등에도 통지해 부본에서 말소합니다.']]))
