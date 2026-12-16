import re,urllib.request,urllib.parse,json,sys,time
UA={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'}
def web(q,p):
    u='https://search.daum.net/search?w=fusion&col=web&q=%s&p=%d'%(urllib.parse.quote(q),p)
    h=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=15).read().decode('utf-8','replace')
    L=[]
    for m in re.finditer(r'<c-title[^>]*data-href="(https?://[^"]+)"',h):
        if not L or L[-1]!=m.group(1): L.append(m.group(1))
    return L
res={}
for q in [l.strip() for l in open(sys.argv[1],encoding='utf-8') if l.strip()]:
    L=[]
    for p in (1,2,3):
        try: L+=web(q,p)
        except Exception as e: pass
        time.sleep(0.5)
    r=[i+1 for i,u in enumerate(L) if 'sungprofile' in u]
    res[q]={'rank':r[:1],'n':len(L),'top':L[:5]}
    print(q,'| 순위',r[:1],'/',len(L))
json.dump(res,open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False,indent=1)
