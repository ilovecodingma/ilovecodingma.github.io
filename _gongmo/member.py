"""회원 전용 분석 자료(2026-12-31 사용자: 개론은 그대로 보이고 객관적 분석 자료는 로그인하면 볼 수 있게).
member_sections.json = {글 주소: [소제목…]}. 소제목과 한 문장 답은 공개하고, 표·목록·설명은 D1 member_data 에 넣어 로그인한 사람에게만 준다.
D1 에 올리지 못하면 그 칸은 숨기지 않고 그대로 공개한다(빈 칸이 생기지 않게)."""
import hashlib
import html
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
LIST_F, STATE_F = os.path.join(HERE, 'member_sections.json'), os.path.join(HERE, 'member_state.json')
VER = '1'
_L = json.load(open(LIST_F, encoding='utf-8')) if os.path.exists(LIST_F) else {}
_S = json.load(open(STATE_F, encoding='utf-8')) if os.path.exists(STATE_F) else {}
_down = False
used = []


def _put(k, h, body):
    global _down
    if _down or '--push' not in sys.argv:
        return False
    try:
        import inflow_report as R
        R.query('CREATE TABLE IF NOT EXISTS member_data (k TEXT PRIMARY KEY, body TEXT NOT NULL)', []) if not _S else None
        R.query('INSERT OR REPLACE INTO member_data (k, body) VALUES (?, ?)', [k, body])
        _S[k] = h
        with open(STATE_F + '.tmp', 'w', encoding='utf-8') as f:
            json.dump(_S, f, ensure_ascii=False, indent=1)
        os.replace(STATE_F + '.tmp', STATE_F)
        return True
    except Exception as e:
        print('회원 자료 올리기 실패(그 칸은 공개로 둠)', k, repr(e)[:100])
        _down = True
        return False


def gate(slug, sec, inner):
    """숨길 칸이면 안내 상자를, 아니면 inner 를 그대로 돌려준다."""
    head = (sec.get('h') or '').strip()
    if head not in _L.get(slug, []) or not sec.get('table'):
        return inner
    k = slug + ':' + hashlib.md5(head.encode('utf-8')).hexdigest()[:8]
    h = hashlib.md5(inner.encode('utf-8')).hexdigest()
    if _S.get(k) != h and not _put(k, h, inner):
        return inner
    used.append(k)
    t = sec['table']
    cols = ' · '.join(html.escape(str(c)) for c in t[0] if str(c).strip())
    return (f'<div class="mem" data-k="{k}"><p class="mem-t"><b>회원에게 공개하는 분석 자료</b></p><p>표 {len(t) - 1}줄: {cols}</p>'
            '<button type="button" class="mem-b">로그인하고 보기</button><p class="mem-s">가입은 무료입니다.</p></div>')


def assets(slug):
    if not any(k.startswith(slug + ':') for k in used):
        return ''
    return f'<link rel="stylesheet" href="/assets/mem/mem.css?v={VER}"><script defer src="/assets/mem/mem.js?v={VER}"></script>'
