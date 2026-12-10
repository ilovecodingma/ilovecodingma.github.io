from _l17 import *
import copy
D='2026-12-10'
def base(s):
    x=copy.deepcopy(get(s))
    import re
    x['basis']=re.sub(r'확인일 \d{4}-\d\d-\d\d','확인일 '+D,x['basis']);return x
def finish(s,x):
    save(s,x);print(s,tl(x))
