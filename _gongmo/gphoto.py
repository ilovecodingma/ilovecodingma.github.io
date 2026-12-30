# -*- coding: utf-8 -*-
"""제도 가이드·첫 화면 사진(2026-12-30 사용자 「좀 이미지도 넣고」). guide_photo.json: 눈으로 확인한 위키미디어 공용 자유 이용 사진.
글 이름·제목이 rx 에 맞는 첫 사진을 쓰고, 맞는 것이 없으면 사진 없이 둔다(엉뚱한 사진 금지). 추가는 gphoto_add.py."""
import html, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
E = lambda t: html.escape(str(t), quote=True)
try:
    BANK = json.load(open(os.path.join(HERE, 'guide_photo.json'), encoding='utf-8'))
except Exception:
    BANK = []
for _b in BANK:
    _b['_rx'] = re.compile(_b['rx']) if _b.get('rx') else None
FIX = json.loads('''{"modu-ai-launch-dec-15-train-booking-guide": null, "australian-open-2027-schedule-korea-time": null, "risk-assessment-fine-50-workers-2027": "office", "pet-registration-change-report-30days": "dog", "bangeo-yellowtail-price-season-2026": "market", "schd-dividend-schedule-2027-korea-tax": "krx", "emergency-passport-airport-fee-50000-guide": "passport", "pre-childcare-allowance-unmarried-pregnant-2027": "baby", "finance-withdrawal-rights": "bank", "additional-personal-deduction-senior-disabled-single-parent": "nts", "2027-tax-law-changes-passed-dec-2-dates": "nts", "traffic-law-changes-2027": "road", "year-end-dec31-deadline-checklist-leave-card-subscription-guide": null, "military-civilian-pay-2027-salary-table": "cityhall", "google-passkey-setup-delete-2step-guide": "phone", "free-calendar-2027-bank-post-office-guide": null}''')   # 규칙이 어긋난 글은 여기서 지정(null=사진 없음)
SKIP = re.compile(r'사망|유족|장례|자살|학대|성범죄|폭력')


def pick(g):
    if g.get('photo') is False:
        return None
    if g.get('slug') in FIX:
        return next((b for b in BANK if b['key'] == FIX[g['slug']]), None)
    if g.get('photo'):
        return next((b for b in BANK if b['key'] == g['photo']), None)
    for t in (g.get('name', ''), g.get('h1', '')):
        if SKIP.search(t):
            return None
        for b in BANK:
            if b['_rx'] and b['_rx'].search(t):
                return b
    return None


def figure(g):
    b = pick(g)
    if not b:
        return ''
    return (f'<figure class="gph"><img src="/assets/guide/img/{b["key"]}.webp" srcset="/assets/guide/img/{b["key"]}_s.webp 480w, /assets/guide/img/{b["key"]}.webp 1200w" sizes="(max-width:800px) 100vw, 760px" width="{b["w"]}" height="{b["h"]}" alt="{E(b["alt"])}" loading="lazy" decoding="async">'
            f'<figcaption>{E(b["alt"])} · 사진 {E(b["author"])}, {E(b["license"])}, <a href="{E(b["source"])}" target="_blank" rel="noopener nofollow">Wikimedia Commons</a></figcaption></figure>')


def thumb(key):
    b = next((b for b in BANK if b['key'] == key), None)
    if not b:
        return ''
    return f'<img src="/assets/guide/img/{b["key"]}_s.webp" width="480" height="270" alt="" title="{E(b["alt"])} · {E(b["author"])}, {E(b["license"])}" loading="lazy" decoding="async">'


def credit(keys):
    """첫 화면 사진 출처 한 줄."""
    L = [next((b for b in BANK if b['key'] == k), None) for k in keys]
    return '<p class="ct-cr">사진: ' + ' · '.join(f'<a href="{E(b["source"])}" target="_blank" rel="noopener nofollow">{E(b["alt"].split("(")[0])}</a> {E(b["author"])}({E(b["license"])})' for b in L if b) + '</p>'
