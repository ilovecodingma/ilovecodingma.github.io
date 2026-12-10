import sys,re,html
f=sys.argv[1]; arts=sys.argv[2:]
t=open('C:/Users/k/Desktop/adsense_sites/root/_gongmo/guide_review_1210/w10/law/'+f+'.txt',encoding='utf8').read()
t=html.unescape(t)
lines=t.split('\n')
for a in arts:
    on=False
    for l in lines:
        s=l.strip()
        if re.match(r'^제'+a+r'조(의\d+)?\(',s) and (a not in s[:0]):
            on=True; print(s[:1500]); continue
        if on:
            if re.match(r'^제\d+조(의\d+)?\(',s) or re.match(r'^제\d+장',s): on=False; print('---'); break
            print(s[:800])
