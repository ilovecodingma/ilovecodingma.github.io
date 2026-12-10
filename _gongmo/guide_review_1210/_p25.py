import json,sys
g={x['slug']:x for x in json.load(open('../kin_guides.json',encoding='utf8'))['guides']}
c=json.load(open('c25.json',encoding='utf8'))
def fl(v):
    if isinstance(v,str):return v
    if isinstance(v,list):return ' | '.join(fl(i) for i in v)
    if isinstance(v,dict):return ' ; '.join(k+': '+fl(i) for k,i in v.items())
    return str(v)
for x in c[int(sys.argv[1]):int(sys.argv[2])]:
    a=g[x['slug']]
    print('=====',a['slug']);print('T',a['title']);print('D',a['desc']);print('L',a['lead'])
    for s in a['sections']:print('S',fl(s))
    print('F',fl(a['faq']));print('R',fl(a['related']))
