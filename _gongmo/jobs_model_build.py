# -*- coding: utf-8 -*-
"""한 번만 쓰는 도구: multilingual-e5-small → 한국어·영어 어휘만 남기고 int8 로 줄여 assets/jobs/model/ 에 쓴다."""
import json, os, re, sys, collections
import numpy as np
from safetensors.numpy import load_file
S = 'C:/Users/k/Desktop/bsp/BSP_런처/sllm/_cache/hub/models--intfloat--multilingual-e5-small/snapshots/614241f622f53c4eeff9890bdc4f31cfecc418b3/'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'jobs', 'model'); os.makedirs(OUT, exist_ok=True)
W = load_file(S + 'model.safetensors'); cfg = json.load(open(S + 'config.json')); T = json.load(open(S + 'tokenizer.json', encoding='utf-8'))
voc = T['model']['vocab']; print(len(voc), voc[:5], cfg)
from tokenizers import Tokenizer
tk = Tokenizer.from_file(S + 'tokenizer.json')
used = collections.Counter()
txt = open(os.path.join(os.path.dirname(OUT), '..', '..', '_gongmo', 'kin_guides.json'), encoding='utf-8').read()
for f in ('jobs_cache.json',):
    if os.path.exists(f): txt += open(f, encoding='utf-8').read()
for i in range(0, len(txt), 4000): used.update(tk.encode(txt[i:i + 4000], add_special_tokens=False).ids)
EX = 'passage query Python Java Spring Boot React Vue Angular JavaScript TypeScript HTML CSS Node Docker Kubernetes Linux AWS Azure Google Cloud Oracle MySQL PostgreSQL MongoDB Redis Git GitHub Jenkins Android Kotlin Swift Unity Unreal Photoshop Illustrator Figma Premiere After Effects InDesign AutoCAD Revit BIM CAD SolidWorks CATIA MATLAB SPSS SAS Excel PowerPoint Word Access Tableau Power Hadoop Spark TensorFlow PyTorch Machine Learning Deep Data Analyst Engineer Developer Manager Marketing Sales Design Designer Research Researcher TOEIC TOEFL OPIc JLPT HSK SAP ERP CRM QA QC ISO PLC PCR HPLC GMP CPA CFA PMP CCNA Network Security Server Backend Frontend Project Assistant University College Bachelor Master Doctor Intern Career Resume Education Experience Skill License Certificate English Chinese Japanese Korean Fellow'.split()
for w_ in EX:
    for f_ in (w_, w_.lower(), w_.upper()):
        for i in tk.encode(f_, add_special_tokens=False).ids: used[i] += 3
ha = re.compile(r'^▁?[가-힣ㄱ-ㅎㅏ-ㅣ]+$'); lat = re.compile(r'^▁?[A-Za-z]+$'); one = re.compile(r'^▁?[\x20-\x7e·ㆍ•■□○●◎▶▷※…「」『』~～–—‘’“”₩％]$'); num = re.compile(r'^▁?[0-9.,/:\-+#%()]+$')
keep = [0, 1, 2, 3]; nl = 0
for i, (p, sc) in enumerate(voc):
    if i < 4 or p == '<mask>': continue
    ok = ha.match(p) or one.match(p) or p == '▁' or used[i] >= 3
    if not ok and num.match(p) and i < 60000: ok = True
    if not ok and lat.match(p) and nl < 16000: ok = True; nl += 1
    if ok: keep.append(i)
print('어휘', len(keep))
json.dump([[voc[i][0], round(voc[i][1], 4)] for i in keep], open(os.path.join(OUT, 'vocab.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
pre = '' if 'embeddings.word_embeddings.weight' in W else 'bert.'
R = [('emb', W[pre + 'embeddings.word_embeddings.weight'][keep], 1), ('pos', W[pre + 'embeddings.position_embeddings.weight'], 0), ('type', W[pre + 'embeddings.token_type_embeddings.weight'], 0)]
R += [('eln.' + x, W[pre + 'embeddings.LayerNorm.' + x], 0) for x in ('weight', 'bias')]
for l in range(cfg['num_hidden_layers']):
    b = f'{pre}encoder.layer.{l}.'
    for a, n in (('q', 'attention.self.query'), ('k', 'attention.self.key'), ('v', 'attention.self.value'), ('o', 'attention.output.dense'), ('ln1', 'attention.output.LayerNorm'), ('i', 'intermediate.dense'), ('p', 'output.dense'), ('ln2', 'output.LayerNorm')):
        R += [(f'{l}.{a}.weight', W[b + n + '.weight'], 0 if 'ln' in a else 1), (f'{l}.{a}.bias', W[b + n + '.bias'], 0)]
buf = bytearray(); ts = []
def pad():
    while len(buf) % 4: buf.append(0)
for n, a, q in R:
    a = a.astype(np.float32); pad(); t = {'name': n, 'shape': list(a.shape), 'q': q}
    if q:
        s = np.maximum(np.abs(a).max(1), 1e-9) / 127
        t['soff'] = len(buf); buf += s.astype('<f4').tobytes(); t['off'] = len(buf); buf += np.clip(np.round(a / s[:, None]), -127, 127).astype(np.int8).tobytes()
    else:
        t['off'] = len(buf); buf += a.astype('<f4').tobytes()
    ts.append(t)
pad(); files = []; C = 8 * 1024 * 1024
for f in os.listdir(OUT):
    if f.endswith('.bin'): os.remove(os.path.join(OUT, f))
for k in range(0, len(buf), C):
    f = f'w{k // C}.bin'; open(os.path.join(OUT, f), 'wb').write(buf[k:k + C]); files.append(f)
json.dump({'model': 'intfloat/multilingual-e5-small', 'license': 'MIT', 'layers': cfg['num_hidden_layers'], 'heads': cfg['num_attention_heads'], 'dim': cfg['hidden_size'], 'bytes': len(buf), 'files': files, 'tensors': ts}, open(os.path.join(OUT, 'config.json'), 'w', encoding='utf-8'), separators=(',', ':'))
print('MB', len(buf) / 1048576, files)
