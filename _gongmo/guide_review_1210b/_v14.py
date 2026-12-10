import json,re,datetime
d=json.load(open('r14.json',encoding='utf8'))
c={x['slug'] for x in json.load(open('c14.json',encoding='utf8'))}
ex=set(l.split(" ")[0] for l in open("_existing.txt",encoding="utf8"))
exr=open('_existing.txt',encoding='utf8').read()
orig={g['slug']:g for g in json.load(open('../kin_guides.json',encoding='utf8'))['guides']}
for g in d:
    s=g['slug'];print('==',s,s in c,len(g['desc']))
    for sec in g['sections']:
        t=sec.get('table')
        if t and len({len(r) for r in t})>1:print(' 열수불일치',sec['h'])
    t=json.dumps(g,ensure_ascii=False)
    # tags
    for m in set(re.findall(r'</?([a-zA-Z]+)',json.dumps([g['lead'],g['sections'],g['faq']],ensure_ascii=False))):
        if m!='b':print(' tag',m)
    for r in [y[0] if isinstance(y,list) else (y.get("slug") if isinstance(y,dict) else y) for y in g.get("related",[])]:
        if r not in ex:print(' related?',r)
    for m in re.finditer(r'(20\d\d)년 (\d+)월 (\d+)일\((.)\)',t):
        y,mo,da,w=m.groups()
        try:
            wd='월화수목금토일'[datetime.date(int(y),int(mo),int(da)).weekday()]
            if wd!=w:print(' 요일',m.group(0),wd)
        except Exception as e:print(' bad',m.group(0))
    o=orig.get(s)
    if o:
        import difflib
        a=json.dumps(o,ensure_ascii=False,indent=0).split('\n');b=json.dumps(g,ensure_ascii=False,indent=0).split('\n')
        print(' diff lines',sum(1 for l in difflib.unified_diff(a,b,lineterm='') if l[:1] in '+-'))
