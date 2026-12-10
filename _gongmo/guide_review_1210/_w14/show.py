import json,sys
for i in sys.argv[1:]:
    g=json.load(open('_w14/%s.json'%i,encoding='utf8'))
    print('=====',i,g['slug'])
    for k in ('title','h1','desc','basis','lead'): print(k,':',g[k])
    for s in g['sections']:
        print('## ',s['h'])
        for r in s.get('table',[]): print('  |',' | '.join(r))
        for u in s.get('ul',[]): print('  -',u)
        if s.get('p'): print('  p:',s['p'])
    for q in g['faq']: print('Q',q[0],'\n  A',q[1])
    print('SRC',g['sources']); print('CONTACT',g.get('contact')); print('REL',g.get('related'))
    print({k:v for k,v in g.items() if k not in ('title','h1','desc','basis','lead','sections','faq','sources','contact','related','slug')})
