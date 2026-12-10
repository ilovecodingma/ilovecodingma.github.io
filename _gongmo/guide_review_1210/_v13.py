import json,sys
F='r13.json'
def load():return json.load(open(F,encoding='utf8'))
def save(d):json.dump(d,open(F,'w',encoding='utf8'),ensure_ascii=False,indent=1)
def show(g):
    print('#####',g['slug']);print(g['title']);print(g['desc']);print(g['lead'])
    for s in g['sections']:
        print('##',s['h'])
        for k,v in s.items():
            if k=='h':continue
            if k=='table':
                for r in v:print(' | '.join(r))
            elif isinstance(v,list):
                for x in v:print('-',x)
            else:print(v)
    for q in g['faq']:print('Q',q[0],'A',q[1])
    print(g['sources'],g['contact'])
