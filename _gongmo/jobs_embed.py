# -*- coding: utf-8 -*-
"""이력서 맞춤 회사 찾기용 임베딩(multilingual-e5-small, MIT) — 브라우저(assets/jobs/match.js)와 같은 가중치·토크나이저로 공고 벡터를 만든다. numpy 만 쓴다."""
import json, os, re, unicodedata
for _k in ('OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS', 'OMP_NUM_THREADS'):
    os.environ.setdefault(_k, '4')   # 스레드가 많으면 작은 행렬에서 오히려 수십 배 느려진다
import numpy as np
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'jobs', 'model')

class E5:
    def __init__(s, d=D):
        s.c = json.load(open(os.path.join(d, 'config.json'), encoding='utf-8'))
        v = json.load(open(os.path.join(d, 'vocab.json'), encoding='utf-8'))
        s.v = {p: (i, sc) for i, (p, sc) in enumerate(v) if i > 3}
        s.unk = min(sc for p, sc in v[4:]) - 10
        s.ml = max(len(p) for p, _ in v[4:])
        buf = b''.join(open(os.path.join(d, f), 'rb').read() for f in s.c['files'])
        s.w = {}
        for t in s.c['tensors']:
            sh, o = t['shape'], t['off']; n = int(np.prod(sh))
            if t['q']:
                a = np.frombuffer(buf, np.int8, n, o).reshape(sh).astype(np.float32)
                s.w[t['name']] = a * np.frombuffer(buf, np.float32, sh[0], t['soff']).reshape(-1, 1)
            else:
                s.w[t['name']] = np.frombuffer(buf, np.float32, n, o).reshape(sh)

    def tok(s, text, mx=512):
        t = '▁' + re.sub(r'\s+', ' ', unicodedata.normalize('NFKC', text)).strip().replace(' ', '▁')
        n = len(t); best = [0.0] + [-1e18] * n; bk = [None] * (n + 1)
        for i in range(n):
            if best[i] < -1e17:
                continue
            hit1 = False
            for j in range(i + 1, min(n, i + s.ml) + 1):
                e = s.v.get(t[i:j])
                if e:
                    if j == i + 1: hit1 = True
                    if best[i] + e[1] > best[j]:
                        best[j] = best[i] + e[1]; bk[j] = (i, e[0])
            if not hit1 and best[i] + s.unk > best[i + 1]:
                best[i + 1] = best[i] + s.unk; bk[i + 1] = (i, 3)
        out = []; k = n
        while k > 0:
            i, d = bk[k]
            if not (d == 3 and out and out[-1] == 3): out.append(d)
            k = i
        return [0] + out[::-1][:mx - 2] + [2]

    def emb(s, text, mx=512):
        try:   # 있으면 torch 로 같은 계산을 한다(공고 수백 건일 때 훨씬 빠르다)
            import torch
            import torch.nn.functional as F
        except ImportError:
            return s.emb_np(text, mx)
        if not hasattr(s, 't'):
            s.t = {k: torch.from_numpy(np.array(v)) for k, v in s.w.items()}
        w = s.t; ids = s.tok(text, mx); L = len(ids); H = s.c['heads']
        with torch.no_grad():
            ln = lambda x, p: F.layer_norm(x, x.shape[-1:], w[p + '.weight'], w[p + '.bias'], 1e-12)
            fc = lambda x, p: F.linear(x, w[p + '.weight'], w[p + '.bias'])
            x = ln(w['emb'][ids] + w['pos'][:L] + w['type'][0], 'eln')
            for l in range(s.c['layers']):
                q, k, v = (fc(x, f'{l}.{n}').view(L, H, -1).transpose(0, 1) for n in 'qkv')
                a = torch.softmax(q @ k.transpose(1, 2) / (q.shape[-1] ** .5), -1)
                x = ln(x + fc((a @ v).transpose(0, 1).reshape(L, -1), f'{l}.o'), f'{l}.ln1')
                x = ln(x + fc(F.gelu(fc(x, f'{l}.i')), f'{l}.p'), f'{l}.ln2')
            return F.normalize(x.mean(0), dim=0).numpy()

    def emb_np(s, text, mx=512):
        w = s.w; ids = s.tok(text, mx); L = len(ids)
        def ln(x, p):
            m = x.mean(-1, keepdims=True); v = ((x - m) ** 2).mean(-1, keepdims=True)
            return (x - m) / np.sqrt(v + 1e-12) * w[p + '.weight'] + w[p + '.bias']
        def fc(x, p): return x @ w[p + '.weight'].T + w[p + '.bias']
        x = ln(w['emb'][ids] + w['pos'][:L] + w['type'][0], 'eln')
        H = s.c['heads']; dk = x.shape[-1] // H
        for l in range(s.c['layers']):
            q, k, v = (np.ascontiguousarray(fc(x, f'{l}.{n}').reshape(L, H, dk).transpose(1, 0, 2)) for n in 'qkv')
            a = q @ np.ascontiguousarray(k.transpose(0, 2, 1)) / np.float32(dk ** .5); a = np.exp(a - a.max(-1, keepdims=True)); a /= a.sum(-1, keepdims=True)
            x = ln(x + fc((a @ v).transpose(1, 0, 2).reshape(L, -1), f'{l}.o'), f'{l}.ln1')
            h = fc(x, f'{l}.i'); h = _gelu(h)
            x = ln(x + fc(h, f'{l}.p'), f'{l}.ln2')
        y = x.mean(0)
        return y / np.linalg.norm(y)

def _gelu(x):
    # erf 근사(Abramowitz-Stegun 7.1.26) — 브라우저 tf.erf 와 같은 식
    z = x / np.float32(2 ** .5); a = np.abs(z); t = 1 / (1 + 0.3275911 * a)
    e = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * np.exp(-a * a)
    return x * 0.5 * (1 + np.sign(z) * e)
