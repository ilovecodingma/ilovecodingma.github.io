import json,sys,re
def L(g):
    t=g['lead']
    for s in g['sections']:
        t+=s['h']
        for r in s.get('table',[]): t+=''.join(r)
        t+=''.join(s.get('ul',[]))+s.get('p','')
    for q in g['faq']: t+=q[0]+q[1]
    return len(t)
def L2(g):
    t=g['lead']
    for s in g['sections']:
        t+=s['h']
        for r in s.get('table',[]): t+=' '.join(r)
        t+=' '.join(s.get('ul',[]))+s.get('p','')
    return len(re.sub(r'<[^>]+>','',t))
if __name__=='__main__':
  for i in sys.argv[1:]:
    g=json.load(open('_w14/%s.json'%i,encoding='utf8')); print(i,L(g),L2(g))
