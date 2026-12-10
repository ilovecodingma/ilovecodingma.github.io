import json,sys
d=json.load(open('_w22.json',encoding='utf8'))
import os
if os.path.exists('_r22work.json'):
    d.update(json.load(open('_r22work.json',encoding='utf8')))
def show(s):
    g=d[s]
    print('=====',s);print('T:',g['title']);print('H1:',g['h1']);print('D:',g['desc']);print('B:',g['basis']);print('L:',g['lead'])
    for sec in g['sections']:
        print('##',sec['h'])
        for r in sec.get('table',[]):print('  |'+' | '.join(r))
        for u in sec.get('ul',[]):print('  -',u)
        if sec.get('p'):print('  P:',sec['p'])
    for q,a in g['faq']:print('Q:',q,'A:',a)
    print('S:',g['sources']);print('C:',g.get('contact'));print('R:',g['related'])
if __name__=='__main__':
    for s in sys.argv[1:]: show(s)
