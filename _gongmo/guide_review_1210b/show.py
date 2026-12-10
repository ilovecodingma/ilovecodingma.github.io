import json,sys
g=json.load(open(sys.argv[1],encoding='utf-8'))
print(g['slug']);print('T:',g['title']);print('H1:',g['h1']);print('D:',g['desc']);print('B:',g['basis']);print('L:',g['lead'])
for s in g['sections']:
    print('##',s['h'])
    if 'p' in s: print(s['p'])
    if 'ul' in s:
        for u in s['ul']: print(' -',u)
    if 'table' in s:
        for r in s['table']: print(' |',' | '.join(r))
print('FAQ')
for q,a in g['faq']: print(' Q',q,'\n  A',a)
print('SRC');[print(' ',a,b) for a,b in g['sources']]
print('C:',g['contact']);print('R:',g['related']);print('N:',g.get('lury_note'))
