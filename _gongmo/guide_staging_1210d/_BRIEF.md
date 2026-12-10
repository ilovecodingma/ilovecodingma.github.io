# 상위 30쪽 보강 지시 (2026-12-10, 클릭률·순위 올리기)
대상: tN.json 의 6편(slug, 현재 title·desc, 구글 7일 노출·클릭·평균순위, 실제 검색어 목록, 7일 방문).
원본 글: C:\Users\k\Desktop\adsense_sites\root\_gongmo\kin_guides.json 의 guides 중 같은 slug (읽기만, 수정 금지).
규칙: C:\Users\k\tools\marketer\facts\_RULES.md.

할 일(글마다):
1. 검색어 목록을 보고 사람들이 실제로 묻는 답(날짜·금액·표)을 확인한다. 공식 원문(WebSearch/WebFetch)으로 오늘(2026-12-10) 기준 최신 값을 다시 확인하고, 글 이후 새 공고·발표가 나왔으면 반영한다.
2. title: 가장 많이 노출된 검색어로 시작하고, 핵심 답(날짜·금액 등)을 제목 안에 넣는다. 60자 이내. 예: 「2027 순경 시험 일정 — 1차 필기 3월 ○일, 원서 ○월 ○일~」(실제 값만).
3. desc(150자 이하): 첫 문장에 답. lead: 첫 두 문장 안에 검색어의 답을 바로 준다.
4. 검색어 중 본문에 답이 없는 것이 있으면 섹션이나 FAQ 를 추가한다(공식 확인된 내용만). 기존 섹션은 사실이 틀렸을 때만 고친다.
5. basis 의 확인일을 2026-12-10 으로. slug 는 절대 바꾸지 않는다. 다른 필드 구조 그대로.
6. 산출: C:\Users\k\Desktop\adsense_sites\root\_gongmo\guide_staging_1210d\rN.json — 고친 글 객체 전체의 리스트(6개). 형식 제약: desc 150자 이하, 표 각 행 열 수 동일, 꺾쇠는 <b>만, & 는 URL 밖 금지, related 는 기존 slug 만.
7. 보고: slug 별로 새 title 과 바뀐 사실 한 줄.
