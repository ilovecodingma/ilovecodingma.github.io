import json,sys
d=json.load(open('_src11.json',encoding='utf-8'))
for i in range(len(d)):
    x=d[i];o=open(f'_s/{i}.txt','w',encoding='utf-8')
    p=lambda *a:print(*a,file=o)
    p('#####',i,x['slug'])
    for k in ['title','h1','desc','basis','lead']:p(k,':',x[k])
    for s in x['sections']:
        p('##',s['h'])
        for r in s.get('table',[]):p(' | '.join(r))
        for u in s.get('ul',[]):p('-',u)
        if 'p' in s:p(s['p'])
    for q in x['faq']:p('Q',q[0],'=>',q[1])
    p('SRC',x['sources']);p('CONTACT',x.get('contact'));p('REL',x.get('related'))
    p([k for k in x if k not in('slug','icon','name','title','h1','desc','basis','lead','sections','faq','sources','contact','related')])
