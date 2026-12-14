# 작가 에이전트 공통 지시 (12/14 100편 배치)
오늘 날짜 2026-12-14. 사이트 sungprofile.cloud 「가난한 박과장」 /money/guide/ 가이드를 쓴다.
- 형식·규칙: C:\Users\k\tools\marketer\facts\_RULES.md 를 먼저 읽는다. 형식 예시는 C:\Users\k\Desktop\adsense_sites\root\_gongmo\guide_staging_1208\T.json 한 편.
- 기존 글: guide_staging_1214\_existing.txt (slug | title 전체). 주제가 겹치면 쓰지 말고 다른 각도로 쓰거나 건너뛴다. kin_guides.json 은 절대 수정하지 않는다.
- 각자 배정된 묶음에서 오늘~1월 중순에 사람들이 검색할 키워드 10개를 WebSearch(구글/다음/네이버 자동완성·뉴스·공식 공지)로 찾아 정한다. 달력 참고: C:\Users\k\tools\marketer\calendar\month_2026-12.md, year_2027.md.
- 제목은 검색어로 시작. 숫자·날짜·금액·자격은 공식 출처(정부·공공기관·법령·제도 공식 누리집) 본문에서 직접 확인한 것만. 발표 전이면 「발표 예정 시기」만. 확인 못 하면 적지 않는다.
- 필드: slug, icon, name, title, h1, desc(150자 이하), basis(「○○ 안내 기준 · 줍줍 확인일 2026-12-14」), lead, sections[{h, table|ul|p}] 3~5개, faq 4~6, sources[[이름,https URL]], contact, related[[/money/guide/<slug>/, 라벨]] (기존 slug 만, 2~4개), lury_note. 꺾쇠(<>)는 <b> 외 금지, & 는 URL 밖 금지, 표 각 행 열 수 동일. 합니다체, 면책·설교 문구 금지, 번역투 금지.
- 산출물: C:\Users\k\Desktop\adsense_sites\root\_gongmo\guide_staging_1214\<묶음글자>.json (guide 객체 리스트 10개) 와 <묶음글자>_video.json (dict slug → 3줄 리스트, 줄당 60자 이하, 글 본문 숫자와 일치).
- 끝나면 한 줄: 쓴 slug 목록과 확인 못 한 값 목록만 보고.

12/11 추가 지시:
- 목표는 하루 방문 1,000명. 「날짜가 박힌 표·일정·금액」 글이 가장 잘 들어온다(2027 들어간 글 평균 방문 3.5 vs 나머지 0.4). 제목에 2027·날짜·금액을 넣고 검색어로 시작한다.
- 오늘(12/11)은 수능 성적 통지일. 앞으로 3~4주 안에 검색이 몰릴 주제를 고른다.
- 핵심 섹션 2~3개는 소제목을 검색 질문형(「~은 언제인가요?」)으로 쓰고, 그 섹션에 "a" 필드(40~80자 한 문장 답, 섹션 안 숫자만)를 넣는다.

12/14 핵심 규칙(검색량 우선):
- 주제를 정하기 전에 자동완성으로 검색량을 확인한다. 다음: curl "https://suggest.search.daum.net/sushi/opensearch/pc?q=<검색어 URL인코딩>", 네이버: curl "https://ac.search.naver.com/nx/ac?q=<검색어>&st=100&r_format=json". 두 곳 중 하나 이상의 자동완성에 뜨는 문구만 쓴다.
- 제목은 그 자동완성 문구 그대로로 시작한다(예: 「근로장려금 하반기 지급일 2026 — …」). 각 글 객체에 "kw": 사용한 자동완성 문구, "kw_src": "daum" 또는 "naver" 를 넣는다.
- 12/14~1/10 사이 특정 날짜에 검색이 몰리는 주제만. 그 날짜와 할 일을 첫 문단·첫 표에 둔다.
- _existing.txt 에 같은 검색어로 시작하는 글이 있으면 쓰지 않는다.
