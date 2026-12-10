import json,os,re
W='_w23.json';R='_r23work.json'
def load():
    o=json.load(open(W,encoding='utf8'));r=json.load(open(R,encoding='utf8')) if os.path.exists(R) else {}
    return o,r
def get(s):
    o,r=load();return json.loads(json.dumps(r.get(s) or o[s]))
def save(x):
    o,r=load();r[x['slug']]=x;json.dump(r,open(R,'w',encoding='utf8'),ensure_ascii=False,indent=1)
def tl(x):
    def w(v):
        if isinstance(v,str):return len(v)
        if isinstance(v,list):return sum(w(i) for i in v)
        if isinstance(v,dict):return sum(w(i) for i in v.values())
        return 0
    return w(x['lead'])+w(x['sections'])+w(x['faq'])
def rep(x,old,new):
    t=json.dumps(x,ensure_ascii=False);o=json.dumps(old,ensure_ascii=False)[1:-1];n=json.dumps(new,ensure_ascii=False)[1:-1]
    assert o in t,('missing',old[:40]);return json.loads(t.replace(o,n))
def sec(x,h,table=None,ul=None,p=None,at=None):
    d={'h':h}
    if table:d['table']=table
    if ul:d['ul']=ul
    if p:d['p']=p
    if at is None:x['sections'].append(d)
    else:x['sections'].insert(at,d)
def faq(x,q,a):x['faq'].append([q,a])
def src(x,n,u):x['sources'].append([n,u])
def check(x):
    p=[]
    if len(x['desc'])>150:p.append('desc%d'%len(x['desc']))
    for s in x['sections']:
        t=s.get('table')
        if t and len({len(r) for r in t})>1:p.append('cols '+s['h'])
    s=json.dumps({k:v for k,v in x.items() if k!='sources'},ensure_ascii=False)
    if '&' in s:p.append('amp')
    for t in re.findall(r'<[^>]*>',s):
        if t not in('<b>','</b>'):p.append('tag '+t)
    for bad in ('확인하지 못','열어 보지 못','않습니다.” '):
        if bad in s and bad!='않습니다.” ':p.append('bad '+bad)
    if tl(x)<1800:p.append('short%d'%tl(x))
    return p
def done(x):
    save(x);print(x['slug'],tl(x),check(x))
