import json,re,os,sys
exec(open('_l22.py',encoding='utf8').read().split('def done')[0])
W='_w24/'
def L(s): return json.load(open(W+s+'.json',encoding='utf8'))
OUT='_r24work.json'
def S(x):
    r=json.load(open(OUT,encoding='utf8')) if os.path.exists(OUT) else {}
    r[x['slug']]=x; json.dump(r,open(OUT,'w',encoding='utf8'),ensure_ascii=False,indent=1)
    print(x['slug'],tl(x),check(x))
def rep(x,old,new):
    t=json.dumps(x,ensure_ascii=False); o=json.dumps(old,ensure_ascii=False)[1:-1]; n=json.dumps(new,ensure_ascii=False)[1:-1]
    assert o in t,('missing',old[:50]); return json.loads(t.replace(o,n,1))
def ins(x,i,sec): x['sections'].insert(i,sec)
def faq(x,q,a): x['faq'].append([q,a])
def src(x,n,u): x['sources'].append([n,u])
