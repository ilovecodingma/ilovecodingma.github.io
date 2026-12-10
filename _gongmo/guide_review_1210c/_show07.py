import json,sys
a=json.load(open('%02d.json'%int(sys.argv[1]),encoding='utf-8'))
print(a['title'],'|',a['h1']);print(a['desc']);print(a['basis']);print('LEAD',a['lead'])
for s in a['sections']:
    print('##',s['h'])
    if 'p' in s:print(s['p'])
    if 'ul' in s:
        for u in s['ul']:print(' -',u)
    if 'table' in s:
        for r in s['table']:print(' |'.join(r))
for q in a['faq']:print('Q',q[0],'\nA',q[1])
print('CONTACT',a.get('contact'));print('REL',a['related'])
print('SRC',[s[0] for s in a['sources']])
