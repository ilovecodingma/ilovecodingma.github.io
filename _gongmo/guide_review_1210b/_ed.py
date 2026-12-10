import json,sys
def load(s): return json.load(open(f'_w/{s}.json',encoding='utf8'))
def save(d): json.dump(d,open(f'_o/{d["slug"]}.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
def sec(d,h):
    return next(s for s in d['sections'] if s['h']==h)
