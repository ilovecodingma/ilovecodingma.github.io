# -*- coding: utf-8 -*-
"""/money/tools/resume-job-match/ 이력서 PDF 로 맞는 회사 찾기 — 화면과 공고 자료(assets/jobs/data.json, vec.bin)."""
import base64, collections, datetime, html, json, os, re
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
AD = os.path.join(ROOT, 'assets', 'jobs'); PATH = '/money/tools/resume-job-match/'
E = lambda s: html.escape(str(s), quote=True)
ED = [('무관', 0), ('중졸', 0), ('고졸', 1), ('대졸(2', 2), ('대졸(4', 3), ('석사', 4), ('박사', 5)]
# 이름: (찾을 말 정규식, 표준직무 번호)
NCS = ['사업관리', '경영.회계.사무', '금융.보험', '교육.자연.사회과학', '법률.경찰.소방.교도.국방', '보건.의료', '사회복지.종교', '문화.예술.디자인.방송', '운전.운송', '영업판매', '경비.청소', '이용.숙박.여행.오락.스포츠', '음식서비스', '건설', '기계', '재료', '화학', '섬유.의복', '전기.전자', '정보통신', '식품가공', '인쇄.목재.가구.공예', '환경.에너지.안전', '농림어업', '연구']
SK = {
 '회계': ('회계|재무제표|결산|전산회계|재경관리사|AT자격|FAT', 1), '세무': ('세무|부가세|원천세', 1), '인사·노무': ('인사관리|인사팀|노무|채용담당|급여관리|4대보험', 1), '총무': ('총무|비품관리|자산관리', 1), '구매·계약': ('구매|조달|계약업무|입찰', 1), '기획': ('사업기획|경영기획|기획팀|전략기획', 0), '문서작성·행정': ('행정|문서작성|사무보조|비서|한글문서', 1), '컴퓨터활용능력': ('컴퓨터활용능력|컴활|ITQ|워드프로세서|MOS', 1), '엑셀': ('엑셀|Excel|피벗', 1), '민원·상담': ('민원|고객상담|콜센터|고객응대|전화상담', 1),
 '홍보·마케팅': ('마케팅|홍보|브랜딩|SNS운영|콘텐츠기획', 0), '사업관리': ('사업관리|프로젝트관리|PMP|과제관리', 0),
 '금융': ('금융|여신|수신|대출심사|투자자산|펀드|은행', 2), '보험': ('보험심사|손해사정|보험계리|보상업무', 2), '교육·강의': ('강의|강사|교사|교육과정|교육운영|평생교육사', 3),
 '법무': ('법무|변호사|소송|법학|로스쿨', 4), '보안·경비': ('경비원|경비지도사|시설경비|특수경비|청원경찰', 10), '소방': ('소방', 4),
 '간호사': ('간호사|간호학|병동', 5), '간호조무사': ('간호조무사', 5), '의사': ('전문의|전공의|의사면허|의학과', 5), '약사': ('(?<![가-힣])약사(?![가-힣])|약사 ?면허|약학', 5), '임상병리사': ('임상병리', 5), '방사선사': ('방사선사|영상의학', 5), '물리치료사': ('물리치료', 5), '작업치료사': ('작업치료', 5), '치위생사': ('치위생|치과위생', 5), '보건의료정보': ('의무기록|보건의료정보|보험심사간호', 5), '영양사': ('영양사|위생사', 12), '조리': ('조리사|조리기능사|조리실|취사', 12),
 '사회복지사': ('사회복지사|사회복지|사례관리', 6), '요양·돌봄': ('요양보호사|돌봄|장애인활동', 6), '상담': ('상담심리|청소년상담|직업상담', 6), '보육': ('보육교사|어린이집|유치원', 6),
 '디자인': ('디자인|포토샵|Photoshop|일러스트|Figma|피그마|인디자인', 7), '영상편집': ('영상편집|프리미어|Premiere|촬영|애프터이펙트', 7), '전시·문화': ('학예|큐레이터|전시기획|문화예술|공연기획', 7),
 '운전': ('운전원|운전기사|1종 ?보통|1종 ?대형|대형면허|버스운전|화물운송', 8), '물류': ('물류|재고관리|지게차|입출고', 8), '영업·판매': ('영업|판매|매장관리|세일즈', 9), '청소·미화': ('미화|청소|환경미화', 10), '관광·호텔': ('관광|호텔|여행사|컨벤션', 11), '체육': ('체육|생활스포츠지도사|수영|안전요원|인명구조', 11),
 '토목': ('토목', 13), '건축': ('건축', 13), '조경': ('조경', 13), '측량·지적': ('측량|지적기사|공간정보', 13), '시공·공무': ('시공관리|현장소장|공무담당|감리', 13), 'CAD': ('캐드|CAD|Revit|레빗|BIM', 13), '기계': ('기계설비|일반기계|기계설계|공조냉동|정비사|기계직', 14), '용접': ('용접|배관', 15), '화학': ('화학공학|화공|화학분석', 16), '전기': ('전기기사|전기산업기사|전기공사|전기안전|전기직|전기설비', 18), '전자': ('전자공학|전자기사|회로설계|임베디드', 18), '시설관리': ('시설관리|건물관리|시설물', 14),
 '정보처리': ('정보처리|전산직|전산실|컴퓨터공학', 19), '파이썬': ('파이썬|Python', 19), '자바': ('자바(?!스크립트)|Java(?!Script)|Spring|스프링', 19), '웹 프런트엔드': ('JavaScript|자바스크립트|TypeScript|React|리액트|Vue|HTML', 19), '데이터베이스': ('SQL|오라클|Oracle|데이터베이스', 19), '데이터 분석': ('데이터 ?분석|빅데이터|ADsP|통계분석|머신러닝', 19), '인공지능': ('인공지능|딥러닝|머신러닝|LLM|PyTorch', 19), '서버·클라우드': ('AWS|Azure|리눅스|Linux|쿠버네티스|Docker|클라우드', 19), '네트워크': ('네트워크|CCNA|정보통신기사', 19), '정보보안': ('정보보안|보안관제|정보보호', 19),
 '환경': ('환경기사|환경공학|수질|대기환경|폐기물', 22), '산업안전': ('산업안전|안전관리자|건설안전|안전보건', 22), '에너지': ('에너지관리|신재생|원자력|가스기사', 22), '산림·농업': ('산림|농업|임업|식물보호|수목|축산|수산', 23), '연구': ('연구원|연구보조|박사후|논문|연구과제|학위논문', 24), '실험': ('실험실|세포배양|PCR|HPLC|생명공학|생물학', 24), '통계·조사': ('통계|설문조사|SPSS|조사원', 24),
 '영어': ('토익|TOEIC|영어능통|OPIc|오픽|TOEFL', 1), '중국어': ('중국어|HSK', 1), '일본어': ('일본어|JLPT|JPT', 1), '한국사': ('한국사능력', 1),
}

def _ncs(s):
    f = lambda x: re.sub(r'[^가-힣]', '', x)
    return [i for i, n in enumerate(NCS) if f(n) in f(s)]

def export(cache):
    items, txts = [], []
    for i, v in cache.items():
        d, r = v['d'], v['row']
        i0 = next((k for k, c in enumerate(r) if re.match(r'\d{4}\.\d\d\.\d\d', c)), None)
        m = re.search(r'~\s*(\d\d)\.(\d\d)\.(\d\d)', d.get('채용기간', ''))
        if not m:
            continue
        end = f'20{m[1]}-{m[2]}-{m[3]}'
        ttl, org = v['ttl'], v['org']
        t = f"{ttl} {d.get('_t', '')} {d.get('우대조건', '')}"
        sk = [n for n, (rx, _) in SK.items() if n not in ('영어', '한국사') and re.search(rx, ttl + ' ' + d.get('_t', '')[:2500])]
        edu = d.get('학력정보', '')
        lv = [b for a, b in ED if a in edu]
        nc = _ncs(d.get('표준직무(NCS)', ''))
        ff = d.get('_t', ''); k_ = ff.find('우대내용'); q1, q2 = (ff[:k_], ff[k_ + 4:]) if k_ >= 0 else (ff, '')
        q1 = q1.replace('응시자격', '', 1)
        ag = [int(a) - (u == '미만') for a, u in re.findall(r'만?\s*(\d\d)\s*세\s*(이하|미만)', ff)]
        ag = max(ag) if ag and max(ag) < 50 else 34 if '청년인턴' in d.get('고용형태', '') and '정규' not in d.get('고용형태', '') else 0
        yy = [int(a or b) for a, b in re.findall(r'(\d{1,2})\s*년\s*이상[^.○①-⑳]{0,18}(?:경력|근무)|경력[^.○①-⑳]{0,10}?(\d{1,2})\s*년\s*이상', q1)]
        items.append({'i': int(i), 'o': org, 't': ttl, 'n': nc, 'e': min(lv) if lv else 0, 'et': edu, 'c': d.get('채용구분', ''), 'w': d.get('고용형태', ''), 'r': d.get('근무지', ''), 'm': d.get('채용인원', ''), 'd': end, 's': sk[:12],
                      'a': ag, 'y': min(yy) if yy else 0, 'q': [n for n, (rx, _) in SK.items() if re.search(rx, ff)][:12]})
        # 공고는 담당 직무·자격요건·우대사항에 캡션을 붙여 따로 임베딩한다(이력서 구역과 짝지어 비교)
        cl = lambda x: re.sub(r'\s+', ' ', ' '.join(z for z in re.split(r'(?=[○ㅇ●■▶※①-⑳]|\s\d{1,2}\. |\s- )', x) if not re.search(r'결격|정년|병역|국가공무원법|취업지원|국가유공자|보훈|장애인|비위|부패방지|자립준비|북한이탈|외국인|비자', z))).strip()
        txts.append(f"passage: [담당 직무] {ttl}. {org}. {d.get('표준직무(NCS)', '')}. {d.get('근무분야', '')}. {', '.join(sk)}")
        for cap, x in (('자격요건', cl(q1)), ('우대사항', cl(q2))):
            txts.append(f'passage: [{cap}] {x[:420]}' if len(x) > 15 else '')
    VC = os.path.join(HERE, 'jobs_vec.json'); old = json.load(open(VC, encoding='utf-8')) if os.path.exists(VC) else {}
    import hashlib, jobs_embed
    M = None; new = {}
    for t in txts:
        if not t:
            continue
        k = hashlib.md5(t.encode()).hexdigest()
        if k not in old:
            M = M or jobs_embed.E5()
            old[k] = base64.b64encode(np.clip(np.round(M.emb(t, 192) * 400), -127, 127).astype(np.int8).tobytes()).decode()
        new[k] = old[k]
    json.dump(new, open(VC, 'w', encoding='utf-8'))
    os.makedirs(AD, exist_ok=True)
    now = datetime.datetime.now()
    vb = b''.join(base64.b64decode(new[hashlib.md5(t.encode()).hexdigest()]) if t else bytes(384) for t in txts)
    db = json.dumps({'at': now.strftime('%Y-%m-%d %H:%M'), 'v': hashlib.md5(vb).hexdigest()[:10], 'ncs': [n.replace('.', '·') for n in NCS], 'sk': {n: [rx, c] for n, (rx, c) in SK.items()}, 'jobs': items}, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    for fn, b in (('vec.bin', vb), ('data.json', db)):
        with open(os.path.join(AD, fn + '.new'), 'wb') as f:
            f.write(b)
    for fn in ('vec.bin', 'data.json'):
        os.replace(os.path.join(AD, fn + '.new'), os.path.join(AD, fn))
    print('내보냄', len(items), '벡터', os.path.getsize(os.path.join(AD, 'vec.bin')))

FAQ = [('이력서 파일이 서버에 저장되나요?', '저장되지 않습니다. PDF를 읽고 비교하는 일은 모두 이 브라우저 안에서 하며, 창을 닫으면 읽은 내용도 사라집니다.'),
       ('어떤 회사가 나오나요?', '공공기관 채용정보 시스템 잡알리오에 올라온 진행 중 공고입니다. 공기업, 준정부기관, 국립대병원, 정부 출연 연구기관 등이 들어 있습니다. 민간 회사는 이력서에서 찾은 단어로 채용 사이트를 검색하는 단추를 함께 보여 줍니다.'),
       ('스캔한 이력서도 되나요?', '됩니다. 글자가 들어 있지 않은 PDF나 사진은 브라우저 안에서 글자를 인식해 읽습니다. 흐린 사진은 잘못 읽을 수 있으니 한글이나 워드에서 저장한 PDF가 더 정확합니다.'),
       ('적합도가 높으면 합격할 가능성이 높은가요?', '합격 가능성이 아닙니다. 이력서와 공고의 내용이 얼마나 비슷한지, 직무·지역·경력 조건이 맞는지를 합친 순서입니다. 지원 자격은 공고 원문에서 확인합니다.'),
       ('처음 실행할 때 왜 오래 걸리나요?', '문장을 비교하는 모델을 처음 한 번 내려받기 때문입니다. 다음부터는 브라우저에 저장된 파일을 씁니다. 휴대전화에서는 와이파이 연결을 권합니다.')]

def refresh():
    """공고 자료가 9시간 넘게 묵었으면 따로 돌려 둔다. 결과는 다음 빌드에 실린다."""
    import subprocess, sys, time
    f, k = os.path.join(AD, 'data.json'), os.path.join(HERE, 'jobs_run.stamp')
    old = lambda p, h: not os.path.exists(p) or time.time() - os.path.getmtime(p) > h * 3600
    if old(f, 9) and old(k, 3):
        open(k, 'w').write('1')
        subprocess.Popen([sys.executable, '-X', 'utf8', os.path.join(HERE, 'jobs.py')], cwd=HERE, stdout=open(os.path.join(HERE, 'jobs_run.log'), 'w', encoding='utf-8'), stderr=subprocess.STDOUT, creationflags=0x08000000 if os.name == 'nt' else 0)

def render():
    """build.py calc_pages 에서 부른다. (제목, 설명, 본문, 구조화 자료, 카드 이름, 카드 설명)"""
    f = os.path.join(AD, 'data.json')
    if not (os.path.exists(f) and os.path.exists(os.path.join(AD, 'model', 'config.json'))):
        return None
    D = json.load(open(f, encoding='utf-8')); td = datetime.date.today().isoformat(); J = [j for j in D['jobs'] if j['d'] >= td]
    if len(J) < 20:
        return None
    mb = round(json.load(open(os.path.join(AD, 'model', 'config.json')))['bytes'] / 1048576)
    v = max(int(os.path.getmtime(os.path.join(AD, x))) for x in ('match.js', 'match.css'))
    c = collections.Counter(n for j in J for n in j['n']); r = collections.Counter(x.strip() for j in J for x in re.split(r'[,\s]+', j['r']) if re.fullmatch(r'[가-힣]{2,3}', x.strip()))
    soon = sorted(J, key=lambda j: j['d'])[:12]
    day = D['at'][:10]
    tb = lambda h, rows: '<div class="tblw"><table class="xt"><thead><tr>' + ''.join(f'<th>{E(x)}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{x}</td>' for x in w) + '</tr>' for w in rows) + '</tbody></table></div>'
    faq = ''.join(f'<details><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in FAQ)
    body = (f'<link rel="stylesheet" href="/assets/jobs/match.css?v={v}">'
      '<p class="bc"><a href="/">홈</a> › <a href="/money/tools/">계산기</a> › 이력서로 회사 찾기</p><h1>이력서 PDF로 나에게 맞는 회사 찾기</h1>'
      f'<p>이력서 PDF를 넣으면 경력, 자격증, 지역을 읽어 지금 접수 중인 공공기관 공고 {len(J)}건과 비교하고, 맞는 회사부터 보여 줍니다. 파일은 이 브라우저 안에서만 읽으며 서버로 보내지 않습니다. 회원가입 없이 무료로 씁니다.</p>'
      '<div class="rj" id="rj" data-v="' + str(v) + '">'
      '<label class="rj-drop" id="rj-drop"><input type="file" id="rj-file" accept="application/pdf,.pdf,image/png,image/jpeg,image/webp"><b>이력서 PDF 선택</b><span>스캔한 PDF나 사진도 됩니다 · 20MB까지</span></label>'
      f'<p class="rj-note">처음 한 번 비교 모델 약 {mb}MB를 내려받습니다.</p>'
      '<details class="rj-paste"><summary>PDF가 없으면 내용 붙여 넣기</summary><textarea id="rj-text" rows="6" placeholder="학력, 경력, 자격증, 할 수 있는 일을 붙여 넣으세요. 이름과 연락처는 빼도 됩니다."></textarea><button type="button" id="rj-go">이 내용으로 찾기</button></details>'
      '<div id="rj-st" class="rj-st" role="status" aria-live="polite"></div><div id="rj-me"></div><div id="rj-out"></div></div>'
      '<h2>어떤 기준으로 골라 주나요?</h2>'
      + tb(['기준', '비교하는 내용'], [['지역·나이·학력·경력', '이력서 항목에서 읽은 값과 공고 요건'], ['직무', '희망 직무, 자격증, 표준직무 분류'], ['경력기술서·담당 업무', '공고의 담당 직무·자격요건과 비슷한 정도'], ['보유 기술·자격', '공고의 자격요건·우대사항과 비슷한 정도'], ['자기소개서', '공고의 담당 직무와 비슷한 정도']])
      + '<p>학력이나 경력 조건이 맞지 않는 공고는 처음에는 숨깁니다. 이력서에서 잘못 읽은 항목은 결과 위에서 바로 고칠 수 있고, 고치면 순서도 바뀝니다. 먼저 낼 곳, 앞에 내세울 경력, 조건을 넓혔을 때 늘어나는 공고 수, 더 채울 자격을 지원 전략으로 정리하고 결과를 PDF로 저장할 수 있습니다.</p>'
      f'<h2>지금 접수 중인 공고가 많은 분야</h2><p>{E(day)}에 모은 공고 기준입니다. 한 공고가 여러 분야나 지역에 들어갈 수 있습니다.</p>'
      + tb(['분야', '공고 수'], [[E(D['ncs'][n]), f'{k}건'] for n, k in c.most_common(8)]) + (tb(['근무지', '공고 수'], [[E(n), f'{k}건'] for n, k in r.most_common(8)]) if r else '')
      + '<h2>마감이 가까운 공고</h2>' + tb(['기관', '공고', '마감'], [[E(j['o']), f'<a href="https://job.alio.go.kr/recruitview.do?idx={j["i"]}" target="_blank" rel="noopener nofollow">{E(j["t"])}</a>', E(j['d'][5:].replace('-', '월 ').lstrip('0') + '일')] for j in soon])
      + '<h2>지원하기 전에 확인할 것</h2><ul class="gm-l"><li>응시자격, 우대사항, 제출 서류는 공고 원문의 첨부 공고문이 기준입니다.</li><li>공공기관은 이력서에 사진, 나이, 학교 이름을 적지 않게 하는 곳이 많습니다. 기관 양식에 맞춰 다시 씁니다.</li><li>같은 날 필기시험을 보는 기관이 겹칠 수 있어 시험일을 먼저 확인합니다.</li></ul>'
      f'<h2>자주 묻는 질문</h2>{faq}'
      '<h2>출처</h2><ul class="gm-l"><li><a href="https://job.alio.go.kr/recruit.do" target="_blank" rel="noopener nofollow">잡알리오 공공기관 채용정보</a></li><li>비교 모델: <a href="https://huggingface.co/intfloat/multilingual-e5-small" target="_blank" rel="noopener nofollow">multilingual-e5-small</a>(MIT 라이선스)을 한국어·영어용으로 줄인 것</li></ul>'
      f'<script defer src="/assets/jobs/match.js?v={v}"></script>')
    name = '이력서로 회사 찾기'
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebApplication', 'name': '이력서 PDF로 맞는 회사 찾기', 'url': 'https://sungprofile.cloud' + PATH, 'applicationCategory': 'BusinessApplication', 'operatingSystem': 'Web', 'browserRequirements': 'WebGL', 'inLanguage': 'ko', 'dateModified': day, 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'KRW'}},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in FAQ]}]}
    return ('이력서 PDF로 맞는 회사 추천 — 공공기관 채용공고 자동 비교, 가입 없이 무료',
            f'이력서 PDF를 넣으면 경력·자격증·지역을 읽어 접수 중인 공공기관 채용공고 {len(J)}건 가운데 맞는 회사를 찾아 줍니다. 희망 지역과 직무를 고쳐 다시 볼 수 있고, 파일은 브라우저 안에서만 읽어 서버로 보내지 않습니다.',
            body, ld, name, 'PDF를 넣으면 접수 중인 공공기관 공고에서 맞는 회사를 찾아 줍니다.')
