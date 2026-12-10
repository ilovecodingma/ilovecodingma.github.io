from _l22 import *
x=get('icl-debtor-report-december-2026')
x['faq'].append(['신고 화면은 어느 메뉴에서 찾나요?','재단 누리집은 학자금대출 → 학자금뱅킹 → 학자금상환지원 → 채무자신고, 모바일 앱은 학자금대출 → 채무자 신고하기, 우리WON뱅킹은 우리WON지갑 → 학자금대출 채무자신고, 웰로는 정책검색 → 학자금대출 채무자신고입니다.'])
done(x)
x=get('kosaf-startup-dormitory-2027-apply')
x['faq'].append(['서류 제출은 어디에 하나요?','재단 누리집의 창업기숙사 입주신청 화면이나 모바일 앱에서 온라인으로 냅니다.'])
done(x)
import json
out=[get(g['slug']) for g in json.load(open('c22.json'))]
json.dump(out,open('r22.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
