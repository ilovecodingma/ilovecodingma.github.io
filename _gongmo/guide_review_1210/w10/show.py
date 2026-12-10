import json,sys
x=json.load(open(sys.argv[1]+'.json',encoding='utf8'))
for k in ['title','desc','basis','lead']: print(k,':',x[k])
for s in x['sections']:
    print('##',s['h'])
    for r in s.get('table',[]): print(' | '.join(r))
    for r in s.get('ul',[]): print('-',r)
    if 'p' in s: print(s['p'])
for f in x['faq']: print('Q',f[0],'->',f[1])
print([a[0]+' '+a[1] for a in x['sources']]); print(x.get('contact'))
