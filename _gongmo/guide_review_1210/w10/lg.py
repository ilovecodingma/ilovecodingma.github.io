import sys,re,urllib.request,urllib.parse,time
H={'User-Agent':'Mozilla/5.0'}
def get(u,data=None,ref=None):
    h=dict(H); 
    if ref:h['Referer']=ref
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,data=data,headers=h),timeout=40).read().decode('utf8','replace')
        except Exception as e: last=e; time.sleep(2+i)
    raise last
seq,ef,out=sys.argv[1:4]
u2='https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq='+seq
get(u2)
b=get('https://www.law.go.kr/LSW/lsInfoR.do',('lsiSeq=%s&chrClsCd=010202&urlMode=lsInfoP&efYd=%s&ancYnChk=0'%(seq,ef)).encode(),u2)
t=re.sub(r'<[^>]+>','',b);t=re.sub(r'[ \t\r]+',' ',t);t=re.sub(r'\n\s*\n+','\n',t)
open(out,'w',encoding='utf8').write(t);print(len(t))
