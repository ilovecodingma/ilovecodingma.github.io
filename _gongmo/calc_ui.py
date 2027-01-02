"""계산기 화면 (2026-12-30 고도화). 계산 규격은 calcs/<slug>.json, 화면 동작은 /assets/calc/calc.js, 모양은 calc.css.
규격에 더한 것: inputs[].type=date|show|hint|unit|pair, steps[].map|hide, outputs[].map|when, neg[양수 이름,음수 이름], say[[조건식,문장]], live[{h,over,values|delta,head,cols}]"""
import os, re, json, html
E = html.escape
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
JS = os.path.join(ROOT, 'assets', 'calc', 'calc.js')
FUNCS = {'min', 'max', 'floor', 'ceil', 'round', 'abs', 'pow', 'dmon', 'mfull'}
FMTS = {'won', 'num', 'hours', 'pct', 'days', 'year', 'years', 'months', 'date'}
VER = '3'

def core():
    s = open(JS, encoding='utf-8').read()
    return s[s.index('/*core*/') + 8:s.index('/*end*/')]

def extra_ok(C, ok):
    """새로 더한 칸의 식 검사. 틀린 자리 이름을 돌려준다"""
    n = [i['id'] for i in C['inputs']] + [s['id'] for s in C['steps']]; bad = []
    for i in C['inputs']:
        if i.get('show') and not ok(i['show'], n): bad.append('show ' + i['id'])
    for o in C['outputs']:
        if o.get('when') and not ok(o['when'], n): bad.append('when ' + o['label'])
        if o.get('fmt', 'num') not in FMTS: bad.append('fmt ' + o['label'])
    for c, t in C.get('say', []):
        for x in [c] + [m.split('|')[0] for m in re.findall(r'\{([^{}]+)\}', t)]:
            if not ok(x, n): bad.append('say ' + x)
    for L in C.get('live', []):
        if L['over'] not in n: bad.append('live ' + L['over'])
        for c in L['cols']:
            if not ok(c[1], n): bad.append('live ' + c[0])
    if C.get('hero') and C['hero'] not in [o['label'] for o in C['outputs']]: bad.append('hero 이름')
    return bad

def _chips(i):
    d = i.get('chips')
    if d is None:
        m = max(float(i.get('default') or 0), 0)
        d = [10**7, 10**8] if m >= 10**8 else [10**6, 10**7] if m >= 10**7 else [10**5, 10**6] if m >= 10**6 else [10**4, 10**5] if m >= 10**5 else []
    if not d: return ''
    nm = lambda n: f'+{n // 10**8}억' if n >= 10**8 else f'+{n // 10**4:,}만'
    a = E(i['id'])
    return '<span class="cc-ch">' + ''.join(f'<button type="button" data-for="{a}" data-add="{n}">{nm(n)}</button>' for n in d) + f'<button type="button" data-for="{a}" data-add="0">지우기</button></span>'

def fields(C):
    out, g = '', None
    for i in C['inputs']:
        if i.get('group') and i['group'] != g:
            g = i['group']; out += f'<h3 class="cc-g">{E(g)}</h3>'
        lab, a, d = i['label'], E(i['id']), str(i.get('default', 0))
        won = i.get('type') not in ('select', 'date') and (i.get('unit') == '원' or bool(re.search(r'원\)|\(원', lab)))
        unit = '원' if won else i.get('unit', '')
        if won: lab = re.sub(r'\s*\(원\)', '', re.sub(r',\s*원\)', ')', re.sub(r'\(원,\s*', '(', lab)))
        sh = f' data-show="{E(i["show"])}"' if i.get('show') else ''
        hint = f'<span class="cc-h">{E(i["hint"])}</span>' if i.get('hint') else ''
        if i.get('type') == 'select':
            op = ''.join(f'<option value="{E(str(v))}"' + (' selected' if v == i.get('default') else '') + f'>{E(n)}</option>' for n, v in i['options'])
            pair = ' data-pair' if len(i['options']) > 45 else ''
            out += f'<div class="cc-f"{sh}><label class="cc-l" for="i-{a}">{E(lab)}</label><select id="i-{a}" data-i="{a}"{pair}>{op}</select>{hint}</div>'
        elif i.get('type') == 'date':
            out += f'<div class="cc-f"{sh}><label class="cc-l" for="i-{a}">{E(lab)}</label><span class="cc-w"><input id="i-{a}" type="date" data-i="{a}" value="{E(d)}" min="1960-01-01" max="2099-12-31"></span>{hint}</div>'
        elif won:
            out += (f'<div class="cc-f"{sh}><label class="cc-l" for="i-{a}">{E(lab)}</label><span class="cc-w"><input id="i-{a}" type="text" inputmode="numeric" autocomplete="off" data-won data-i="{a}" value="{int(float(d)):,}"><em>원</em></span>'
                    f'<span class="cc-m"><i class="cc-kr" data-kr="{a}"></i>{_chips(i)}</span>{hint}</div>')
        else:
            out += (f'<div class="cc-f"{sh}><label class="cc-l" for="i-{a}">{E(lab)}</label><span class="cc-w"><input id="i-{a}" type="number" inputmode="decimal" data-i="{a}" value="{E(d)}" min="{E(str(i.get("min", 0)))}"'
                    + (f' max="{E(str(i["max"]))}"' if i.get('max') is not None else '') + f' step="any">' + (f'<em>{E(unit)}</em>' if unit else '') + f'</span>{hint}</div>')
    return out

def rel(C):
    r, seen = '', set()
    for u, n in C.get('related', []):
        if u in seen or not os.path.exists(os.path.join(ROOT, u.strip('/'), 'index.html')): continue
        seen.add(u); r += f'<li><a href="{E(u)}">{E(n)}</a></li>'
    return f'<h2>이어서 볼 것</h2><ul class="cc-rel">{r}</ul>' if r else ''

def body(C, secs):
    pick = lambda d, ks: {k: d[k] for k in ks if k in d}
    cfg = {'slug': C['slug'], 'inputs': [{'id': i['id'], 'default': i.get('default', 0)} for i in C['inputs']],
           'steps': [dict({'fmt': 'num'}, **pick(s, ('id', 'label', 'expr', 'fmt', 'map', 'hide'))) for s in C['steps']],
           'outputs': [dict({'fmt': 'num'}, **pick(o, ('label', 'expr', 'fmt', 'map', 'when'))) for o in C['outputs']],
           'hero': next((k for k, o in enumerate(C['outputs']) if o['label'] == C.get('hero')), 0)}
    cfg.update(pick(C, ('neg', 'say'))); cfg['live'] = C.get('live', [])
    live = ''.join(f'<h2>{E(L["h"])}</h2><div class="tblw cc-live" id="cl-{k}"></div>' + (f'<p class="note">{E(L["note"])}</p>' if L.get('note') else '') for k, L in enumerate(cfg['live']))
    return (f'<link rel="stylesheet" href="/assets/calc/calc.css?v={VER}">'
            f'<p class="bc"><a href="/">홈</a> › <a href="/money/tools/">계산기</a> › {E(C["name"])}</p><h1>{E(C["h1"])}</h1>'
            f'<div class="cc2" id="cc"><div class="cc-in">{fields(C)}<div class="cc-b"><button type="button" class="cc-btn" id="cc-reset">처음 값으로</button><button type="button" class="cc-btn" id="cc-share">결과 주소 복사</button></div></div>'
            '<aside class="cc-out" aria-live="polite"><div class="cc-hero"><span class="cc-hl" id="ch-l"></span><b class="cc-hv" id="ch-v"></b><span class="cc-hs" id="ch-s" hidden>-</span></div><dl class="cc-list" id="co"></dl>'
            '<details><summary>계산 과정 보기</summary><ul id="cs"></ul></details></aside></div><div class="cc-bar" id="cbar"><span></span><b></b></div>'
            + live + f'<div class="cat-st"><b>요약</b><br>{E(C["lead"])}</div><p class="note">기준: {E(C.get("basis", ""))}</p>'
            + rel(C) + f'<div class="cc-sec">{secs}</div>'
            + '<script type="application/json" id="cc-cfg">' + json.dumps(cfg, ensure_ascii=False).replace('</', '<\\/') + f'</script><script defer src="/assets/calc/calc.js?v={VER}"></script>')

HUB = [('월급·근로', [('salary', '세금과 4대보험을 뺀 한 달 실수령액'), ('minimum-wage-calculator-2027', '내 급여가 최저임금 이상인지 확인'), ('weekly-holiday-pay-calculator', '시급과 근무시간으로 주휴수당 계산'), ('overtime-night-holiday-pay-calculator', '공휴일·연장·야간 근무의 추가 금액'),
                 ('annual-leave-pay-calculator', '입사일로 연차 일수와 남은 연차수당 계산'), ('four-insurance-calculator-2027', '2027년 월급에서 공제하는 보험료'), ('four-insurance-calculator', '2026년 요율로 계산'), ('employer-four-insurance-calculator-2027', '직원 한 명당 사업주 부담액'), ('disability-employment-levy-calculator-2027', '근로자 수로 1월에 신고할 부담금')]),
       ('퇴사·구직', [('severance', '입사일과 퇴사일로 세전·세후 퇴직금 계산'), ('unemployment', '하루 금액, 받는 날수, 총액'), ('resume-job-match', '이력서 PDF를 공공기관 공고와 비교')]),
       ('공무원·군인 봉급', [('civil-servant-pay-step-calculator', '9급~4급 봉급과 수당을 더한 연봉'), ('civil-servant-overtime-pay-calculator-2027', '야근 일수와 시간으로 한 달 수당'), ('teacher-pay-step-calculator', '1~40호봉 월 봉급'), ('police-fire-pay-step-calculator', '계급·호봉별 봉급과 위험근무수당'), ('public-security-pay-step-calculator', '교정·보호·검찰 등 공안직 봉급'), ('soldier-pay-savings-calculator-2027', '복무 기간 월급과 전역할 때 받는 적금')]),
       ('세금', [('year-end-tax-settlement-calculator-2026', '돌려받을 세금과 더 낼 세금'), ('income-tax-bracket-calculator', '과세표준별 세율과 세액'), ('capital-gains-tax-calculator-2027', '집·분양권·땅을 팔 때 세금'), ('gift-tax-calculator-2026', '관계별 공제와 증여세'), ('property-tax-calculator-2027', '공시가격으로 7월·9월 납부액 계산'),
               ('car-tax-prepay-discount-calculator', '연납으로 줄어드는 자동차세'), ('hometown-donation-tax-credit-calculator', '세액공제액과 답례품 한도'), ('pension', '연금저축과 IRP로 돌려받는 세금'), ('dividend', '고배당 기업 배당의 분리과세 세금'), ('stocktax', '주식을 팔 때 내는 거래세'), ('overseas-stock-tax-calculator', '해외주식 이익과 손실을 합쳐 5월에 낼 세금')]),
       ('대출·환전', [('loan', '상환 방식과 금리별 월 상환액·총이자'), ('fx', '환율 우대를 반영해 받는 외화')]),
       ('복지·생활', [('eitc-calculator-2027', '가구와 총급여로 근로·자녀장려금 예상 금액'), ('pension-increase-calculator-2027', '국민·공무원·군인연금의 2027년 월액과 피부양자 기준'), ('median-income-2027-calculator', '가구원 수별 복지 급여 기준'), ('veterans-benefit-calculator-2027', '상이등급과 가족으로 한 달 보훈급여 합계'), ('zodiac-samjae-2027-calculator', '출생연도로 띠와 2027년 삼재 확인')])]

def hub(names):
    """names: {slug: 이름}. 묶음에 없는 새 계산기는 맨 끝에 붙인다"""
    done, out = set(), ''
    def card(k, d):
        done.add(k); return f'<li><a href="/money/tools/{k}/"><b>{E(names[k])}</b><span>{E(d)}</span></a></li>'
    for g, L in HUB:
        c = ''.join(card(k, d) for k, d in L if k in names)
        if g == '복지·생활': c += '<li><a href="/price/"><b>최저가 찾기</b><span>새 상품과 중고 가격을 한 번에 조회</span></a></li>' + ''.join(card(k, '') for k in names if k not in done)
        if c: out += f'<h2 class="ch-g">{E(g)}</h2><ul class="ch-l">{c}</ul>'
    return f'<link rel="stylesheet" href="/assets/calc/calc.css?v={VER}"><p class="bc"><a href="/">홈</a> › 계산기</p><h1>계산기 모음</h1><p>값을 넣으면 바로 계산됩니다. 계산식과 공식 근거는 각 계산기 아래에 있습니다.</p>' + out
