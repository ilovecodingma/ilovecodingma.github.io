import json,sys
c=json.load(open('c21.json',encoding='utf8'))
g={x['slug']:x for x in json.load(open('../kin_guides.json',encoding='utf8'))['guides']}
for i in range(int(sys.argv[1]),int(sys.argv[2])):
    x=g[c[i]['slug']]
    print('#####',i,x['slug']);
    for k in ['title','h1','desc','basis','lead']:print(k,':',x[k])
    for s in x['sections']:
        print('## ',s['h'])
        for r in s.get('table',[]):print('  |'+'|'.join(r))
        for u in s.get('ul',[]):print('  - '+u)
        if 'p' in s:print('  P:',s['p'])
    for q in x['faq']:print('Q',q[0],'=>',q[1])
    print('SRC',x['sources']);print('CT',x['contact']);print('REL',[r[0].split('/')[-2] for r in x['related']]);print('LN',x.get('lury_note'))
