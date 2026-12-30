# -*- coding: utf-8 -*-
"""2026-12-29 사용자 「전반적 컨셉도 한번 수정하자 점잖게」: 검은 바탕·형광 분홍·게임 표시·그림글자를 걷어내고 흰 바탕+남색으로.
모든 쪽이 만들어질 때 마지막에 한 번 거친다(build.py page()). 되돌리려면 build.py 에서 _dark(doc) 로 바꾸면 된다."""
import re
import polite_tail as _P
import wording as _W

DARK_CSS = '<link rel="stylesheet" href="/assets/exam-skin.css?v=1">'
CALM_CSS = '<link rel="stylesheet" href="/assets/calm.css?v=3">'
HUD = '<script defer src="/assets/jam/hud.js?v=2"></script>'
# 2026-12-29 저녁 사용자 「점잖게 다 바꿔보자 전체를」: 게임 쪽만 빼고 모든 쪽에서 그림글자·캐릭터·루리 이름을 뺀다
GAMES = ('/games/', '/game/', '/play/')
_EMO = re.compile('[\U0001F000-\U0001FAFF\u2600-\u2604\u2607-\u2712\u2716-\u275F\u2764-\u2775\u2795-\u27BF\u231A\u231B\u23E9-\u23FA\u2B1B\u2B1C\u2B50\u2B55\uFE0F\u20E3\u200D]+ ?')
_SKIP = re.compile(r'(<script\b.*?</script>|<style\b.*?</style>)', re.S)
_COVER = re.compile(r'<svg class="g-cover".*?</svg>', re.S)
_SAY = re.compile(r'(<(?:aside|div) class="say[^"]*">)<img[^>]*>(<div class="bub">)<b>루리(?:의 한마디)?</b>')
_CHAT = re.compile(r'<link rel="stylesheet" href="/assets/chat/ruri-chat\.css\?v=\d+">|<script type="module" src="/assets/chat/ruri-chat\.js\?v=\d+"></script>')
_CH = {'루리 톡방 들어가기': '카카오톡 오픈채팅', '루리 밴드 함께하기': '네이버 밴드', '루리 채널 추가하기': '카카오톡 채널', '루리 뉴스 유튜브': '유튜브'}


_HOOK = re.compile(r'<div id="xhook"[^>]*></div><script defer src="/assets/hook/hook\.js\?v=\d+"></script>')   # 제도 글 끝의 시험 문제 권유는 글과 무관해 뺀다


_GN = r'(?!웹|나라| ?(?:런|서바이벌|두더지|짝 맞추기|의 주사위))'
_RURI = [(re.compile(a), b) for a, b in (
    (r'루리의 줍줍|루리 줍줍', '가난한 박과장'), (r'루리 뉴스 앵커 루리', '뉴스'), (r'루리의 한마디', '덧붙이는 말'), (r'루리 해설:', '해설:'), (r'루리 팁', '도움말'),
    (r'루리가 상황에 맞는 것만 골라 주세요', '조건에 맞는 것을 골라 볼 수 있습니다'), (r'질문 몇 개면 루리가 딱 맞는 공모전을 골라 주세요', '몇 가지 조건을 고르면 맞는 공모전을 찾아 드립니다'),
    (r'루리에게 맞춤 추천받기', '맞춤 추천'), (r'루리' + _GN + r'(?:의)? (?=[가-힣A-Z「])', ''),
    (r'루리' + _GN + r'가(?![가-힣])', '박과장이'), (r'루리' + _GN + r'를(?![가-힣])', '박과장을'), (r'루리' + _GN + r'는(?![가-힣])', '박과장은'), (r'루리' + _GN + r'(?=[와로])', '박과장'), (r'루리' + _GN, '박과장'))]
_BTN = re.compile(r'(<(?:button|a|span|b|i|em|label|summary)\b[^>]*>)((?:(?!<)[\s\S])*)(?=</(?:button|a|label|summary)>)')
_LD = re.compile(r'<script type="application/ld\+json">.*?</script>', re.S)


def name(t):
    for r, b in _RURI:
        t = r.sub(b, t)
    return t


def noemo(t):
    # 그림글자만 든 단추는 그대로 둔다(지우면 빈 단추가 됨)
    keep = []

    def k(m):
        if m.group(2).strip() and not _EMO.sub('', m.group(2)).strip():
            keep.append(m.group(2)); return m.group(1) + '\x01%d\x01' % (len(keep) - 1)
        return m.group(0)
    t = _EMO.sub('', _BTN.sub(k, t))
    return re.sub('\x01(\\d+)\x01', lambda m: keep[int(m.group(1))], t)


def _WF(t, path):
    return t if path.startswith(_W.SKIP) else _W.fix(t, path)


def plain(path):
    return not path.startswith(GAMES)


def apply(doc, path):
    doc = re.sub(r'@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)', '@media not all', doc)
    doc = re.sub(r'<html(?![^>]*data-theme)', '<html data-theme="light"', doc, count=1)
    doc = doc.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="color-scheme" content="light">', 1)
    doc = re.sub(r'<meta name="theme-color" content="[^"]*">', '<meta name="theme-color" content="#1f3f63">', doc, count=1)
    doc = doc.replace(DARK_CSS, CALM_CSS).replace(HUD, '')
    for a, b in _CH.items():
        doc = doc.replace(a, b)
    if not plain(path):
        return doc
    doc = _COVER.sub('', doc)
    doc = _CHAT.sub('', doc)
    if not path.startswith(('/exam/', '/study/')):
        doc = _HOOK.sub('', doc)
    doc = _SAY.sub(r'\1\2<b>덧붙이는 말</b>', doc)
    doc = doc.replace('data-theme="light"', 'data-theme="light" data-plain="1"', 1)
    parts = _SKIP.split(doc)
    for i, p in enumerate(parts):
        if i % 2:
            if p.startswith('<script type="application/ld+json"'):
                parts[i] = _WF(_EMO.sub('', name(p)), path)
            continue
        t = name(noemo(p)).replace('<i></i>', '')
        if not path.startswith(_P.SKIP):
            t = _P.fix(t)
        parts[i] = _WF(t.replace('생활 돈 가이드', '생활 가이드').replace('줍줍 확인일', '확인일').replace('언제든 끌 수 있어<', '언제든 해지할 수 있습니다<'), path)
    return ''.join(parts)
