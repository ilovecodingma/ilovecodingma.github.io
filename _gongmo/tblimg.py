"""가이드 표를 이미지(webp)로 그린다 — 2026-12-16 이미지 검색 유입 0 대응(경쟁 글은 이미지 11~25장, 우리는 0장).
render(slug, idx, title, head, rows) -> '/img/gt/<slug>-<idx>-<hash>.webp' (내용 같으면 다시 안 그림)."""
import os, re, hashlib, html
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'img', 'gt')
FR = 'C:/Windows/Fonts/malgun.ttf'; FB = 'C:/Windows/Fonts/malgunbd.ttf'
W = 1080; PAD = 36
_f = {}


def F(sz, b=False):
    k = (sz, b)
    if k not in _f:
        _f[k] = ImageFont.truetype(FB if b else FR, sz)
    return _f[k]


def _clean(s):
    s = html.unescape(re.sub(r'<[^>]+>', '', str(s))).lstrip('*').strip()
    return re.sub(r'\s+', ' ', s)


def _wrap(d, text, font, width):
    out, line = [], ''
    for ch in text:
        if d.textlength(line + ch, font=font) > width and line:
            out.append(line); line = ch
        else:
            line += ch
    if line: out.append(line)
    return out[:4] or ['']


def render(slug, idx, title, head, rows, max_rows=10, create=True):
    head = [_clean(c) for c in head]; rows = [[_clean(c) for c in r] for r in rows[:max_rows]]
    if len(head) < 2 or not rows or len(head) > 6:
        return None
    key = hashlib.md5(repr((title, head, rows)).encode()).hexdigest()[:8]
    name = f'{slug[:80]}-t{idx}.webp'   # 글마다 한 장(빌드가 같은 글을 여러 번 그려도 파일 하나)
    url = f'/img/gt/{name}'; path = os.path.join(OUT, name)
    if os.path.exists(path):
        return url
    os.makedirs(OUT, exist_ok=True)
    if not create:   # 빌드 중엔 그리지 않고 할 일만 적는다(그리기는 tblimg.py --todo 가 따로)
        import json
        open(os.path.join(OUT, '_todo.jsonl'), 'a', encoding='utf-8').write(json.dumps([slug, idx, title, head, rows], ensure_ascii=False) + '\n')
        return None
    n = len(head); tw = W - PAD * 2
    probe = ImageDraw.Draw(Image.new('RGB', (10, 10)))
    # 열 너비: 내용 길이 비례(최소 12%)
    lens = [max([len(head[i])] + [len(r[i]) if i < len(r) else 0 for r in rows]) for i in range(n)]
    tot = sum(min(l, 40) for l in lens) or 1
    cw = [max(int(tw * 0.12), int(tw * min(l, 40) / tot)) for l in lens]
    cw[-1] += tw - sum(cw)
    fh, fb, ft = F(24, True), F(23), F(34, True)
    tl = _wrap(probe, title, ft, tw)
    def cells(r, font):
        return [_wrap(probe, r[i] if i < len(r) else '', font, cw[i] - 20) for i in range(n)]
    hc = cells(head, fh); rc = [cells(r, fb) for r in rows]
    lh = 34
    hh = max(len(c) for c in hc) * lh + 22
    rh = [max(len(c) for c in r) * lh + 20 for r in rc]
    H = PAD + len(tl) * 46 + 18 + hh + sum(rh) + 70
    im = Image.new('RGB', (W, H), '#ffffff'); d = ImageDraw.Draw(im)
    y = PAD
    for t in tl:
        d.text((PAD, y), t, font=ft, fill='#0f172a'); y += 46
    y += 18
    d.rectangle([PAD, y, W - PAD, y + hh], fill='#1e3a8a')
    x = PAD
    for i, c in enumerate(hc):
        for j, t in enumerate(c):
            d.text((x + 10, y + 11 + j * lh), t, font=fh, fill='#ffffff')
        x += cw[i]
    y += hh
    for k, r in enumerate(rc):
        d.rectangle([PAD, y, W - PAD, y + rh[k]], fill='#f1f5f9' if k % 2 else '#ffffff')
        x = PAD
        for i, c in enumerate(r):
            for j, t in enumerate(c):
                d.text((x + 10, y + 10 + j * lh), t, font=F(23, True) if i == 0 else fb, fill='#0f172a')
            x += cw[i]
        d.line([PAD, y + rh[k], W - PAD, y + rh[k]], fill='#e2e8f0', width=1)
        y += rh[k]
    d.text((PAD, y + 22), '가난한 박과장 · sungprofile.cloud', font=F(20), fill='#64748b')
    im = im.resize((720, int(H * 720 / W)), Image.LANCZOS)
    im.save(path, 'WEBP', quality=60, method=4)
    return url


if __name__ == '__main__':
    import json, sys
    if sys.argv[1:] == ['--todo']:
        tf = os.path.join(OUT, '_todo.jsonl')
        if not os.path.exists(tf): sys.exit()
        items = [json.loads(l) for l in open(tf, encoding='utf-8') if l.strip()]
        os.remove(tf); n = 0
        for it in items:
            try:
                if render(*it): n += 1
            except Exception as e:
                print('fail', it[0], repr(e)[:80])
        print('rendered', n, 'of', len(items)); sys.exit()
    g = {x['slug']: x for x in json.load(open(os.path.join(os.path.dirname(__file__), 'kin_guides.json'), encoding='utf-8'))['guides']}[sys.argv[1]]
    for sc in g['sections']:
        if sc.get('table'):
            print(render(g['slug'], 1, sc.get('h') or g['h1'], sc['table'][0], sc['table'][1:])); break
