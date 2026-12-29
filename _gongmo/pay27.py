"""연봉 실수령액 계산(2026·2027년). calcs/salary.json 과 같은 식이다 — 고칠 때는 둘 다 고친다.
근거(2026-12-28 확인): 국민연금법 부칙 제4조(본인 4.75% → 5.0%), 건강보험 본인 3.595%, 장기요양 0.9448%/0.9994%(건강보험료의 13.14%/13.90%), 고용보험 본인 0.9% → 1.0%(2026-12-29 국무회의 의결),
소득세법 제47·50·55·59조, 제59조의4 제9항(표준세액공제 13만원은 건강·고용보험료 소득공제를 신청하지 않을 때만 → 둘 중 세금이 적은 쪽)."""
from paycalc import basic_tax, earn_ded, earn_credit


def net(annual, y=2027, nontax=200000, fam=1):
    m = annual // 12
    t = max(0, m - nontax)
    p = min(6590000, max(410000, t)) // 1000 * 1000 * (500 if y > 2026 else 475) // 10000 // 10 * 10
    h = t * 3595 // 100000 // 10 * 10
    l = h * (1390 if y > 2026 else 1314) // 10000 // 10 * 10
    e = t * (10 if y > 2026 else 9) // 1000 // 10 * 10
    g = t * 12
    x = max(0, g - earn_ded(g) - 1500000 * fam - p * 12)
    a, b = basic_tax(max(0, x - (h + l + e) * 12)), basic_tax(x)
    a, b = max(0, a - earn_credit(a, g)), max(0, b - earn_credit(b, g) - 130000)
    it = int(min(a, b) / 12 + 1e-6) // 10 * 10
    lt = it // 100 * 10
    return dict(m=m, p=p, h=h, l=l, e=e, it=it, lt=lt, net=m - p - h - l - e - it - lt)
