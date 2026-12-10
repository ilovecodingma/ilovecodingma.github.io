import json,sys
for s in sys.argv[1:]:
    x=json.load(open('_w24/'+s+'.json',encoding='utf8'))
    print('=====',s)
    for k in ['title','desc','basis','lead']:print(k,':',x[k])
    for sec in x['sections']:
        print('##',sec['h'])
        for k in ('table','ul'):
            if k in sec:
                for r in sec[k]:print('  ',r)
        if 'p' in sec:print('  P:',sec['p'])
    for q in x['faq']:print('Q',q)
    print('SRC',x['sources']);print('CONTACT',x.get('contact'));print('REL',x['related'])
