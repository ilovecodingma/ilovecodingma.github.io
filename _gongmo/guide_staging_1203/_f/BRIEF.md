# F 가이드 작성 공통 지침 (2026-12-03 기준)
형식 정본: C:\Users\k\tools\marketer\facts\_RULES.md (「가이드 JSON」 절, 글쓰기 기준, 문체 규칙 추가 2026-11-06, 가이드 갱신 시 확인일). 예시: C:\Users\k\Desktop\adsense_sites\root\_gongmo\guide_staging_1203\A.json, C.json (필드·구조를 똑같이).
필드: slug, icon, name, title, h1, desc(150자 이내), basis(「○○ 안내 기준 · 줍줍 확인일 2026-12-03」), lead(첫 문단=결론), sections[{h, table|ul|p}] (table 첫 줄 머리글, 모든 행 열 수 동일; 한 섹션에 table+p 같이 가능), faq [[질문,답]] 4~6개, sources [[이름, https URL]], contact(공식 문의처, 공식 페이지 본문에서 본 전화번호만), related [[/money/guide/<slug>/, 라벨]] — 반드시 C:\Users\k\Desktop\adsense_sites\root\_gongmo\kin_guides.json 의 guides[].slug 에 존재하는 것만(3~5개).
금지/규칙: 꺾쇠는 <b> 외 금지, & 금지(URL 제외), 합니다체, 루리 본문 언급 금지, 「확인하지 못했습니다」「이 글은 ~다루지 않습니다」「한계」「확인하지 못한 것」 섹션 금지. 모르는 것은 해당 문장에 「발표 전」「논의 중」으로 짧게. 제목은 검색어를 앞에. 표 적극 사용. 전망·권유·입장 금지, 투자·의료·세무 판단 단정 금지(「공식 안내 기준」). 번호 목록 「1. 」 쓰지 않음. 공식 원문을 WebFetch 로 직접 열어 본 값만 단정. 오늘 2026-12-03.
kin_guides.json 은 읽기만(수정 금지). 빌드·배포·메일 금지.
산출: 가이드 1편 JSON 객체(배열 아님) 를 지정 경로에 저장 (python -X utf8 json.dump ensure_ascii=False indent=1), 영상용 요약 3줄(각 줄 한 문장 문자열 3개)은 별도 파일 {slug: [3줄]} 로 저장 — 가이드 JSON 필드에는 넣지 말 것.
최종 보고(한국어, 짧게): 저장 경로, 열어 본 공식 URL 목록, 확인 못 한 항목, related 로 쓴 slug.
