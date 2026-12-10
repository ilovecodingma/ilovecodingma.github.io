from lib import *
a=load(23)
a['basis']='행정안전부 보도자료(2026-10-30)·행정안전부 보도자료(2022-10-18) 기준 · 줍줍 확인일 2026-12-10'
a=R(a,' 점검 의뢰 기관의 구체적인 이름과 점검 비용은 해당 보도자료에 없어 확인하지 못함.','')
drop(a,'확인한 것과 확인하지 못한 것')
a['sources']=[["행정안전부 누리집 보도자료 추워지는 날씨, 보일러 가동 전 점검 철저로 화재와 일산화탄소 중독 예방! (2026-10-30)","https://www.mois.go.kr/frt/bbs/type010/commonSelectBoardArticle.do?bbsId=BBSMSTR_000000000008&nttId=130608"]]+a['sources']+[["행정안전부 누리집 보도자료 보일러·난로 사용 시 일산화탄소 중독에 주의하세요! (2022-10-18)","https://www.mois.go.kr/frt/bbs/type010/commonSelectBoardArticle.do?bbsId=BBSMSTR_000000000008&nttId=95684"]]
s=sec(a,'일산화탄소 중독이 의심될 때와 캠핑 난방용품')
s['ul'].append('행정안전부는 2022년 10월 18일 보도자료에서도 보일러 배기통 이탈·찌그러짐 점검과 텐트 안 난방용품 사용 주의를 안내했습니다.')
chk(a);save(23,a)
