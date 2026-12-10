import json,sys
g=json.load(open('C:/Users/k/Desktop/adsense_sites/root/_gongmo/kin_guides.json',encoding='utf8'))['guides']
m={x['slug']:x for x in g}
x=m[sys.argv[1]]
print('TITLE',x['title']);print('DESC',x['desc']);print('BASIS',x['basis']);print('LEAD',x['lead'])
n=len(x['lead'])
for s in x['sections']:
    print('##',s['h'])
    if 'p' in s:print(s['p']);n+=len(str(s['p']))
    for r in s.get('ul',[]):print('-',r);n+=len(r)
    for r in s.get('table',[]):print(' | '.join(r));n+=sum(len(c) for c in r)
for q,a in x['faq']:print('Q',q,'\nA',a);n+=len(q)+len(a)
print('SRC',[b for a,b in x['sources']]);print('CONTACT',x.get('contact'));print('REL',x['related']);print('LEN',n)
