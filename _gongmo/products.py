# -*- coding: utf-8 -*-
"""제품·제작 의뢰 페이지 /products/ 와 가이드 안 제품 칸(2026-12-30). 자료는 products.json.
가이드에는 slots 에 적힌 글에만, slot_from 날짜부터 한 칸만 넣는다. 광고 표시는 제목 줄에 붙인다."""
import datetime, html, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
E = lambda t: html.escape(str(t), quote=True)
D = json.load(open(os.path.join(HERE, 'products.json'), encoding='utf-8'))
BY = {x['id']: x for x in D['items']}
CSS = '<link rel="stylesheet" href="/assets/prod/prod.css?v=1"><script defer src="/assets/prod/prod.js?v=1"></script>'


def _won(n):
    return f'{n:,}원부터'


def slot(slug):
    if datetime.date.today().isoformat() < os.environ.get('SLOT_FROM', D['slot_from']):
        return ''
    x = BY.get(D['slots'].get(slug))
    if not x or not x.get('slot'):
        return ''
    return (f'<aside class="pd-s" data-pd="{E(x["id"])}"><span class="pd-ad">광고 · 가난한 박과장 제작 의뢰</span><b>{E(x["slot"])}</b><p>{E(x["what"])}</p>'
            f'<a href="{E(x["url"])}" target="_blank" rel="sponsored noopener">{E(x["name"])} {_won(x["price"])}</a></aside>' + CSS)


TOOLS = [('calc', '/money/tools/', '급여·세금 계산기', '실수령액, 퇴직금, 4대보험, 연말정산 등 27종. 입력하면 바로 계산합니다.'),
         ('resume', '/money/tools/resume-job-match/', '이력서로 회사 찾기', '이력서 PDF를 넣으면 접수 중인 공공기관 채용 공고와 비교합니다.'),
         ('bank', '/exam/bank/', '시험 문제은행', '자격증·공무원 시험 연습문제를 풀고 해설을 봅니다.')]
GAMES = [('lemon', '/games/lemon-stand-tycoon/', '레모네이드 노점 타이쿤', '노점 하나를 키우는 방치형 게임'),
         ('snack', '/games/snack-heist-defense/', '간식 도둑 디펜스', '간식을 합쳐 창고를 지키는 디펜스'),
         ('farm', '/games/pocket-farm/', '포켓 팜', '밭을 훑어 심고 거두는 농장 게임')]


def _cards(L):
    return '<div class="pd-g">' + ''.join(f'<a class="pd-c" data-pd="{k}" href="{u}"><img src="/assets/prod/{k}.webp" width="640" height="360" alt="{E(n)} 화면" loading="lazy" decoding="async"><b>{E(n)}</b><span>{E(t)}</span></a>' for k, u, n, t in L) + '</div>'


def build(page, urls, mail):
    svc = ''.join(f'<li data-pd="{E(x["id"])}"><a href="{E(x["url"])}" target="_blank" rel="noopener"><b>{E(x["name"])}</b><span>{E(x["what"])}</span><em>{_won(x["price"])}</em></a></li>' for x in D['items'])
    body = ('<p class="bc"><a href="/">홈</a> › 제품</p><h1>제품과 제작 의뢰</h1><p class="pd-l">가난한 박과장이 직접 만들어 운영하는 도구와, 맡아서 만드는 일을 모았습니다.</p>'
            '<h2 id="order">제작 의뢰</h2><p>결제와 상담은 크몽에서 합니다. 가격은 가장 작은 작업 기준이며, 필요한 내용을 보내면 가능 여부와 일정을 먼저 답합니다. 작업에는 AI 도구를 함께 씁니다.</p>'
            f'<ul class="pd-o">{svc}</ul>'
            f'<h2 id="tools">무료 도구</h2>{_cards(TOOLS)}'
            f'<h2 id="games">웹게임</h2>{_cards(GAMES)}<p><a href="/games/">웹게임 12종 전체 보기</a></p>'
            f'<h2 id="ad">광고·제휴</h2><p>사이트에 제품을 소개하거나 계산기를 함께 쓰고 싶다면 <a href="/collab/">광고·제휴 안내</a>를 보고 메일을 보내 주세요.</p>' + CSS)
    page('/products/', '제품과 제작 의뢰 — 엑셀·업무 자동화·홈페이지 제작과 무료 계산기', '엑셀 매크로, 업무 자동화, 웹 자료 수집, 홈페이지, 알림봇 제작 의뢰와 가난한 박과장이 운영하는 무료 급여·세금 계산기, 이력서 회사 추천, 문제은행, 웹게임을 한곳에서 볼 수 있습니다.',
         body, [('가난한 박과장', '/'), ('제품', '/products/')])
    if '/products/' not in urls:
        urls.append('/products/')
