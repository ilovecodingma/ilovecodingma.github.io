import json,sys
d=json.load(open('_w/'+sys.argv[1]+'.json',encoding='utf8'))
for k in ['title','desc','basis','lead']: print(k,':',d[k])
for s in d['sections']:
    print('##',s['h'])
    for r in s.get('table',[]): print(' |',' | '.join(r))
    for r in s.get('ul',[]): print(' -',r)
    if 'p' in s: print(' ',s['p'])
for q in d['faq']: print('Q',q[0],'\n A',q[1])
print('SRC',d['sources']);print('contact',d.get('contact'));print('rel',d['related'])
