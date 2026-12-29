# -*- coding: utf-8 -*-
"""가이드 「확정되면 메일로 받기」 (2026-12-29 회원 유치). 정의·확정 소식은 guide_watch.json.
회원 설정 user_prefs 의 gw = 신청한 k 목록(80자까지). 확정되면 updates 에 {"id","k","date","title","lines":[...],"url"} 를 하나 넣는다.
JupJup_Digest(08:10)가 digest.py 끝에서 mails() 를 불러 보낸다. 같은 회원에게 같은 id 는 한 번만."""
import os, re, json, html, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
F = os.path.join(HERE, 'guide_watch.json')
SENT = os.path.join(HERE, 'guide_watch_sent.jsonl')
UTM = 'utm_source=watch&utm_medium=email&utm_campaign=guide_watch'
E = html.escape


def load():
    return json.load(open(F, encoding='utf-8'))


def by_slug(day=None):
    """글 주소 → 아직 확정 전인 알림. 확정됐거나 기한이 지난 것은 카드를 내린다."""
    day = day or datetime.date.today().isoformat()
    D = load(); done = {u['k'] for u in D['updates']} - {w['k'] for w in D['watch'] if w.get('kind')}
    return {s: w for w in D['watch'] if w['until'] >= day and w['k'] not in done for s in w['slugs']}


def addr(u):
    """받을 주소. 카카오 가입자는 이메일이 없어 내 공간에 적은 주소(user_prefs 의 ml)를 쓴다."""
    if not u['email'].endswith('.login'):
        return u['email']
    m = str(json.loads(u['data'] or '{}').get('ml') or '').strip().lower()
    return m if re.fullmatch(r'[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+', m) and not m.endswith('.login') else u['email']


def sent():
    out = set()
    if os.path.exists(SENT):
        for l in open(SENT, encoding='utf-8'):
            try:
                out.add(tuple(json.loads(l)['k']))
            except Exception:
                pass
    return out


def mark(uid, i):
    with open(SENT, 'a', encoding='utf-8') as f:
        f.write(json.dumps({'k': [uid, i], 'd': datetime.date.today().isoformat()}) + '\n')


def mail(nick, u, site):
    li = ''.join(f'<li style="margin:6px 0">{E(x)}</li>' for x in u['lines'])
    body = ('<div style="font-family:sans-serif;max-width:560px;margin:auto;padding:20px;border:1px solid #dce1e7;background:#ffffff;color:#1b2530">'
            f'<p style="font-size:18px;font-weight:800;margin:0 0 8px">{E(u["title"])}</p><p style="margin:0 0 6px;font-size:14px">{E(nick)}님이 신청한 소식입니다.</p><ul style="padding-left:18px;margin:0">{li}</ul>'
            f'<p style="margin:18px 0 0"><a href="{site}{u["url"]}?{UTM}" style="background:#1f4b7a;color:#fff;padding:10px 16px;border-radius:4px;text-decoration:none;font-weight:700">전체 내용 보기</a></p>'
            f'<p style="font-size:12px;color:#56616e;margin-top:14px">가난한 박과장 · 신청한 소식만 보냅니다. <a href="{site}/me/#watch" style="color:#56616e">신청 확인·해지</a></p></div>')
    return f'[가난한 박과장] {u["title"]}', body


def mails(users, site, today=None):
    """users: [{id,email,nick,data}] → [(회원, 제목, 본문, 기록 표시)]. 14일 지난 소식은 보내지 않는다."""
    today = today or datetime.date.today()
    D = load()
    U = [u for u in D['updates'] if 0 <= (today - datetime.date.fromisoformat(u['date'])).days <= 14]
    U += [{**d, 'k': w['k']} for w in D['watch'] for d in w.get('dates', []) if d['date'] == today.isoformat()]   # 날짜 알림은 그날만
    done, out = sent(), []
    for m in users:
        ks = set(str((json.loads(m['data'] or '{}')).get('gw') or '').split(','))
        for u in U:
            if u['k'] in ks and (m['id'], u['id']) not in done:
                s, b = mail(m['nick'], u, site)
                out.append((m, s, b, u['id']))
    return out


if __name__ == '__main__':   # 자료 검사
    D = load(); ks = [w['k'] for w in D['watch']]
    assert len(set(ks)) == len(ks) and len(','.join(ks)) <= 80, len(','.join(ks))
    G = {g['slug'] for g in json.load(open(os.path.join(HERE, 'kin_guides.json'), encoding='utf-8'))['guides']}
    print('없는 글', [s for w in D['watch'] for s in w['slugs'] if s not in G] + [w['url'] for w in D['watch'] if w['url'].split('/')[3] not in G])
    print('카드 붙는 글', len(by_slug()), '알림', len(ks), '확정', len(D['updates']))
    t = datetime.date(2027, 1, 4)
    D['watch'] = []; D['updates'] = [{'id': 't', 'k': 'pay', 'date': '2027-01-03', 'title': '시험', 'lines': ['가 < 나'], 'url': '/x/'}]
    load = lambda: D
    r = mails([{'id': 1, 'email': '', 'nick': '가', 'data': '{"gw":"pay,ktx"}'}, {'id': 2, 'email': '', 'nick': '나', 'data': '{"gw":"ktx"}'}, {'id': 3, 'email': '', 'nick': '다', 'data': '{}'}], 'https://s', t)
    assert [x[0]['id'] for x in r] == [1] and '&lt;' in r[0][2]; print('검사 통과')
