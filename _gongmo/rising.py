# 최근 2일 vs 그 전 5일 검색 유입 비교 — 뜨는 글(형제 글·보강 후보) 찾기
import inflow_report as R, datetime as dt, collections, sys
d=dt.date.today(); a=(d-dt.timedelta(days=1)).isoformat(); b=(d-dt.timedelta(days=7)).isoformat(); c=(d-dt.timedelta(days=2)).isoformat()
rows=R.query("SELECT day,path,SUM(v) v FROM hit_daily WHERE day>=? AND ch LIKE '%검색%' AND path LIKE '/money/guide/%' GROUP BY day,path",[b])
rec=collections.Counter(); old=collections.Counter()
for r in rows:
    (rec if r['day']>=c else old)[r['path']]+=r['v']
out=[]
for p in set(rec)|set(old):
    r2=rec[p]/2; o5=old[p]/5
    if rec[p]>=4 and r2>=o5*1.8: out.append((round(r2-o5,1),p.split('/')[3],rec[p],old[p]))
out.sort(reverse=True)
print('뜨는 글(최근2일 합, 이전5일 합):')
for x in out[:int(sys.argv[1]) if len(sys.argv)>1 else 20]: print(f'  +{x[0]}/일  {x[1]}  ({x[2]} vs {x[3]})')
