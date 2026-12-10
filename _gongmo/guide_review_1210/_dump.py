import sys; sys.path.insert(0,'.')
from _l28 import *
def dump(x):
    print('TITLE',x['title']);print('H1',x['h1']);print('DESC',x['desc']);print('BASIS',x['basis']);print('LEAD',x['lead'])
    for s in x['sections']:
        print('##',s['h'])
        for r in s.get('table',[]): print(' | '.join(r))
        for u in s.get('ul',[]): print('-',u)
        if 'p' in s: print(s['p'])
    for q,a in x['faq']: print('Q',q,'\nA',a)
    for n,u in x['sources']: print('SRC',n,u)
    print('REL',x['related']); print('NOTE',x.get('lury_note'))
for s in sys.argv[1:]: print('=====',s); dump(get(s))
