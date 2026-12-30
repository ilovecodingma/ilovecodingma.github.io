# 작년 같은 시기 구글 트렌드(한국)로 「언제·얼마나 찾을지」 예측
# 기준어 「동지 팥죽」(2025 최고 지수 65 → 2026-12-22 우리 동지 글 하루 약 200명)으로 환산: 지수 1 ≈ 하루 3명(강한 글이 있을 때)
import sys,time,json,datetime as dt
from pytrends.request import TrendReq
ANCHOR='동지 팥죽'; PER=3.0
kws=[l.strip() for l in open(sys.argv[1],encoding='utf8') if l.strip()]
start=sys.argv[2] if len(sys.argv)>2 else '2025-12-15'; end=sys.argv[3] if len(sys.argv)>3 else '2026-02-15'
start=min(start,'2025-12-15')   # 기준어(동지 12/22)가 기간에 들어가야 환산이 맞음 (12/30)
t=TrendReq(hl='ko-KR',tz=-540,timeout=(10,25))
res={}; anchor_max=None
for i in range(0,len(kws),4):
    grp=kws[i:i+4]
    for tr in range(3):
        try:
            t.build_payload([ANCHOR]+grp,geo='KR',timeframe=f'{start} {end}'); df=t.interest_over_time(); break
        except Exception as e:
            print('retry',grp,repr(e)[:80]); time.sleep(30*(tr+1)); df=None
    if df is None or df.empty: continue
    df=df.drop(columns=['isPartial'],errors='ignore'); am=df[ANCHOR].max() or 1
    for k in grp:
        s=df[k]; pk=s.idxmax(); rel=s.max()/am*65   # 동지 팥죽 65 기준으로 정규화
        top=s[s>=s.max()*0.5]
        res[k]={'peak_last_year':str(pk.date()),'peak_this_year':str((pk+dt.timedelta(days=364)).date()),'index':round(float(rel),1),'est_peak_day_visitors':round(float(rel)*PER),'hot_days':len(top),'avg_index':round(float(s.mean()/am*65),1)}
    time.sleep(8)
out=sorted(res.items(),key=lambda x:-x[1]['est_peak_day_visitors'])
json.dump(dict(out),open('forecast/forecast_%s.json'%dt.date.today().strftime('%m%d'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
print('키워드 | 올해 예상 최고일 | 지수 | 최고일 예상 방문(강한 글 기준) | 평균 지수 | 뜨거운 날 수')
for k,v in out: print(f"{k} | {v['peak_this_year']} | {v['index']} | {v['est_peak_day_visitors']} | {v['avg_index']} | {v['hot_days']}")
