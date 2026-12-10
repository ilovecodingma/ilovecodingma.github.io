import json,re,sys
d=json.load(open('r14.json',encoding='utf-8'))
c={x['slug'] for x in json.load(open('c14.json',encoding='utf-8'))}
ex={l.split(' | ')[0].strip() for l in open('_existing.txt',encoding='utf-8')}
for g in d:
  p=[]
  if g['slug'] not in c:p.append('slug!c14')
  if len(g['desc'])>150:p.append('desc')
  for sec in g['sections']:
    t=sec.get('table')
    if t and len({len(r) for r in t})>1:p.append('tbl:'+sec['h'])
  s=json.dumps(g,ensure_ascii=False)
  for m in re.findall(r'<[^>]*>',s):
    if m not in('<b>','</b>'):p.append('tag'+m)
  for r in g['related']:
    sl=r[0].rstrip('/').split('/')[-1]
    if sl not in ex:p.append('rel:'+r[0])
  print(g['slug'],p)
