// 미리 만들어 둔 작업 사전. 실행 중에 AI 를 부르지 않도록, 무엇을 맡기는지에 대한 지식을 여기에 적어 둔다.
// 한 줄: id|단계 틀|사람이 하나에 걸리는 분|단위|기본 분량|한국어 이름|영어 이름|다르게 부르는 말(;로 나눔, 한국어와 영어)
export const GROUPS = [
['글과 메시지', 'Writing and messages', `
congrats|W1|20|||축하 메시지 쓰기|Congratulations message|축하 문자;생일 축하 편지;결혼 축하 인사말;happy birthday message;wedding wishes
speech|W|60|||축사와 연설문 쓰기|Speech or toast|결혼식 축사;연설문;환영사;개회사;건배사;주례사;졸업식 답사;wedding speech;toast;opening remarks;keynote speech text
sermon|W|240|||설교문과 기도문 쓰기|Sermon or prayer|설교 준비;기도문;성경 공부 교안;법문;큐티 나눔;sermon;prayer;Bible study
condolence|W1|15|||위로와 조문 메시지|Condolence message|조의 문자;부고 답례;위로 편지;condolence note;sympathy card
apology|W1|20|||사과문 쓰기|Apology letter|사과 편지;사과 메일;반성문;apology message;say sorry
loveletter|W1|20|||연애편지와 고백 글|Love letter|여자친구 편지;남자친구 편지;고백 멘트;고백 문자;사랑 편지;기념일 편지;love letter;letter to my girlfriend;confess my feelings
thanks|W1|15|||감사 편지 쓰기|Thank-you note|감사 인사;스승의 날 편지;감사패 문구;thank you letter;appreciation note
decline|W1|10|||정중하게 거절하기|Polite refusal|거절 문자;부탁 거절 메일;제안 거절;decline an invitation;say no politely
complaint|W1|30|||항의와 민원 글 쓰기|Complaint letter|민원 넣기;환불 요구;층간소음 민원;국민신문고;complaint email;refund request
msgtone|W1|5|||문장 말투 바꾸기|Change the tone of a text|공손하게 바꿔 줘;존댓말로 바꾸기;부드럽게 고치기;카톡 답장 추천;make it polite;rewrite formally;soften this message
paraphrase|W1|15|page|1|바꿔 쓰기|Paraphrasing|다른 표현으로 바꾸기;패러프레이즈;문장 다시 쓰기;rewrite;rephrase
humanize|W1|20|page|2|AI 티 나는 글 다듬기|Make AI text sound natural|AI 말투 없애기;자연스럽게 고치기;사람이 쓴 것처럼;humanize text;remove AI tone
shorten|W1|10|page|1|글 줄이기|Shorten a text|분량 줄이기;글자 수 맞추기;짧게 압축;cut word count;make it shorter
expand|W1|20|page|1|글 늘리기|Expand a text|분량 늘리기;내용 덧붙이기;자세하게 풀어 쓰기;make it longer;elaborate
headline|W1|15|||제목과 문구 짓기|Titles and taglines|제목 추천;헤드라인;슬로건;캐치프레이즈;표어;title ideas;headline;slogan;tagline
naming|P|60|||이름 짓기|Naming|서비스 이름;회사 이름;브랜드 네이밍;아기 이름;상호;닉네임 추천;product name;brand name;company name;baby name
column|W|180|||칼럼과 기고문 쓰기|Column or op-ed|신문 칼럼;기고글;사설;오피니언;특집 원고;op-ed;opinion piece;magazine article
interview|W|120|||인터뷰 글 정리|Write up an interview|인터뷰 기사;대담 정리;인터뷰 녹취 글로;interview article;Q&A article
news|W|90|||기사 쓰기|News article|뉴스 작성;보도 기사;취재 글;news story;write an article
bookreview|W|120|||독후감과 서평 쓰기|Book review|책 감상문;독서록;서평;영화 감상문;영화 리뷰 쓰기;book report;movie review
diary|W1|20|||일기와 회고 쓰기|Journal entry|하루 정리;회고록 문장;그림일기;주간 회고;diary;reflection
memoir|W|480|ep|1|자서전과 회고록|Memoir|부모님 자서전;인생 이야기 책;회고록 집필;autobiography;life story
ebook|W|600|ep|5|책과 전자책 쓰기|Book or e-book|책 원고;전자책 집필;단행본;챕터 쓰기;write a book;ebook chapter;nonfiction book
wiki|W|60|||백과와 위키 문서 쓰기|Encyclopedia-style article|위키 문서;용어 설명 글;나무위키;wiki page;encyclopedia entry
faq|W|60|||자주 묻는 질문 만들기|FAQ|질문과 답 목록;FAQ 작성;help center questions;frequently asked questions
invite|W1|15|||초대장과 안내문 쓰기|Invitation or notice|모임 공지;행사 안내문;돌잔치 초대;공지사항;가정통신문;invitation;announcement;event notice
`],
['회사 업무', 'Office work', `
weekly|W1|40|||주간 업무 보고|Weekly status report|주간보고;업무 일지;일일 보고;진행 상황 정리;status update;weekly report;daily report
bizplan|A|960|||사업계획서 쓰기|Business plan|창업 계획서;예비창업패키지;정부지원사업 신청서;사업 계획;startup plan;grant application for startup
pitch|W|480|||투자 유치 자료|Investor pitch|IR 자료;피치덱;투자 제안서;pitch deck;investor deck;fundraising
rfp|A|600|||입찰 제안서 쓰기|Bid proposal|제안요청서 대응;RFP 답변;나라장터 입찰;용역 제안서;tender;RFP response
rfpwrite|W|360|||제안요청서와 과업지시서 쓰기|Write an RFP|과업지시서;발주 문서;RFP 작성;statement of work;request for proposal
onepager|W|90|||한 장 요약 보고|One-page brief|원페이저;임원 보고;요약 보고서;executive summary;briefing note
manual|W|300|||업무 매뉴얼 만들기|Work manual|업무 지침서;SOP;인수인계서;표준 절차;handover document;standard operating procedure;playbook
training|W|480|||사내 교육 자료|Staff training material|신입사원 교육;온보딩 자료;직원 교육 자료;onboarding guide;employee training
policy|A|360|||사내 규정 만들기|Company policy|취업규칙;내규;인사 규정;재택근무 규정;workplace policy;HR policy
jd|W1|45|||채용 공고 쓰기|Job posting|구인 공고;직무 기술서;job description;hiring ad
hire|R|20|item|10|지원서와 이력서 심사|Screen applicants|서류 심사;이력서 검토;지원자 평가;resume screening;candidate review
interviewq|W|60|||면접 질문 만들기|Interview questions to ask|면접관 질문;채용 면접 문항;interviewer questions
appraisal|W|60|||인사 평가 글 쓰기|Performance review|성과 평가;자기 평가서;인사고과;업적 기술서;self-assessment;annual review
okr|P|90|||목표와 성과지표 세우기|Goals and KPIs|KPI 설정;OKR 작성;성과 지표;goal setting;objectives
agenda|P|20|||회의 안건 준비|Meeting agenda|회의 준비;안건 정리;meeting prep;discussion topics
swot|A|120|||경쟁력 분석|SWOT and positioning|SWOT 분석;강점 약점;경쟁사 비교 분석;competitive analysis;positioning
strategy|A|480|||사업 전략 세우기|Business strategy|신사업 전략;성장 전략;시장 진입 전략;중장기 계획;go-to-market;growth strategy;roadmap
process|A|240|||업무 절차 개선|Process improvement|업무 효율화;프로세스 개선;업무 자동화 방안;workflow improvement;streamline operations
projplan|P|180|||프로젝트 일정 짜기|Project plan|WBS;간트 차트;추진 일정;마일스톤;project schedule;gantt;timeline
risk|A|180|||위험 요소 분석|Risk assessment|리스크 분석;위험성 평가;비상 계획;risk register;contingency plan
negotiate|P|60|||협상 준비|Negotiation prep|연봉 협상;가격 협상 전략;단가 인상 요청;salary negotiation;negotiate price
expense|E|5|item|20|지출과 영수증 정산|Expense report|연구비 정산;회의비 정산;법인카드 정산;출장비 정산;정산 서류;expense claim;reimbursement;settlement paperwork
quote|W1|30|||견적서와 청구서 만들기|Quote or invoice|견적서;거래명세서;세금계산서 내용;estimate document;create an invoice
schedule|P|120|||일정표와 근무표 짜기|Timetable or shift schedule|시간표;근무표;당번표;학회 프로그램 편성;세션 배정;발표 순서;shift roster;conference program;session scheduling
event|P|300|||행사 기획|Event planning|세미나 준비;워크숍 기획;학회 준비;체육대회;송년회;돌잔치 준비;organize an event;workshop planning;party planning
survey-q|W|90|||설문지 만들기|Questionnaire design|설문 문항;만족도 조사지;구글폼 설문;survey questions;feedback form
minutes-s|S|15|||통화와 대화 내용 정리|Summarize a call or chat|통화 요약;카톡 대화 정리;슬랙 정리;call summary;chat summary
inbox|L|2|mail|50|메일함 정리|Inbox triage|밀린 메일 정리;이메일 분류;중요한 메일 고르기;sort my inbox;triage emails
translatebiz|T|30|page|3|계약서와 공문 번역|Business document translation|공문 번역;계약서 번역;영문 계약서;translate a contract;official document translation
`],
['공부와 교육', 'Study and teaching', `
explain|Q|20|||개념 쉽게 설명 듣기|Explain a concept|이해하기 쉽게 설명;원리 설명;초등학생도 알게;뭐야;차이가 뭐야;explain like I'm five;how does it work;teach me about
homework|Q|20|quiz|5|문제 풀이 설명|Solve and explain problems|수학 문제 풀이;숙제 도와줘;과학 문제;풀이 과정;math homework;solve this problem;step by step solution
tutor|Q|60|||과외 받기|Tutoring|과외 선생님;수능 공부;모르는 것 질문하며 배우기;private tutor;study with me
langtalk|Q|30|||외국어 회화 연습|Language conversation practice|영어 회화;프리토킹;일본어 회화 연습;말하기 상대;speaking practice;english conversation;roleplay a conversation
langlearn|Q|45|||외국어 문법과 단어 공부|Grammar and vocabulary study|단어장;문법 설명;토익 공부;오픽 준비;영작 첨삭 받기;learn vocabulary;TOEIC;grammar lesson
wordmean|Q|3|||낱말과 표현의 뜻|Meaning of a word or phrase|무슨 뜻이야;단어 뜻;이 표현 자연스러워;문법적으로 맞나요;뉘앙스 차이;비슷한 말;meaning of a word;is this sentence correct;another word for;what does it mean
litanalysis|B|120|||문학과 영화 작품 분석|Literary and film analysis|작품 해석;시 해석;소설 분석;영화 해석;등장인물 분석;literary analysis;theme analysis;character analysis of a novel
studyplan|P|45|||공부 계획 짜기|Study plan|시험 공부 계획;자격증 공부 순서;수험 일정;학습 로드맵;study schedule;learning roadmap
notes|S|40|||강의와 교과서 정리|Study notes|필기 정리;수업 내용 요약;교과서 요약;암기 노트;lecture notes;textbook summary;cheat sheet
flashcard|E|40|||암기 카드 만들기|Flashcards|암기 카드;안키 카드;단어 카드;anki;memory cards
essaycheck|R|25|item|1|에세이 첨삭 받기|Essay feedback|글 첨삭;논술 첨삭;과제 피드백;essay grading;feedback on my essay
reporthw|W|240|page|5|과제 리포트 쓰기|Coursework report|대학교 과제;레포트 작성;기말 과제;term paper;assignment report
lessonplan|W|90|||수업 지도안 짜기|Lesson plan|교안;수업 계획;학습 활동 만들기;lesson plan;classroom activity
syllabus|W|180|||강의계획서 만들기|Course syllabus|강의 계획서;커리큘럼 설계;교육과정 개편;syllabus;curriculum design
worksheet|W|45|||학습지 만들기|Worksheet|연습 문제지;받아쓰기 문제;초등 학습지;practice sheet;exercise sheet
grading|R|10|item|30|과제와 답안 채점|Grading|시험 채점;과제 평가;채점 기준표;grade assignments;mark exams;rubric
recommend|W|60|||추천서 쓰기|Recommendation letter|학생 추천서;대학원 추천서;교수 추천서;reference letter;letter of recommendation
studentmsg|W1|20|||학생과 학부모 상담 글|Message to students or parents|생활기록부;세특;학부모 상담;학생 면담 답변;알림장;parent email;school record comment
debate|A|90|||토론 준비|Debate prep|찬반 논거;토론 대본;논쟁 근거;arguments for and against;debate case
kidsq|Q|15|||아이 질문에 답하기|Answer a child's question|아이가 물어봐;아기 상식;why is the sky blue;kid asks
present|P|60|||발표 대본과 연습|Presentation script|발표 스크립트;발표 대본;예상 질문;speaker notes;talk script;presentation practice
`],
['연구', 'Research', `
idea|A|240|||연구 주제 찾기|Research ideas|연구 아이디어;논문 주제;새로운 연구 문제;research topic;brainstorm research questions
gap|A|480|||연구 공백 분석|Research gap analysis|기존 연구 한계;비교표 만들기;연구 동향 분석;gap in the literature;taxonomy
proposal|A|1440|||연구계획서 쓰기|Research proposal|연구 제안서;과제 제안서;연구과제 신청서;연구재단 신청;연구년 계획서;grant proposal;research plan;fellowship application
manuscript|W|2400|||논문 쓰기|Write a research paper|논문 작성;논문 초안;학회 논문;저널 논문;학위논문;write a paper;paper draft;thesis;dissertation
abstract|W1|60|||초록 쓰기|Abstract|논문 초록;요약문;abstract writing;paper abstract
introsec|W|240|||논문 한 절 쓰기|Paper section|서론 쓰기;관련 연구 절;방법론 절;결론 쓰기;introduction section;related work section;discussion section
polishpaper|W|30|page|10|논문 영어 교정|Polish an academic paper|영어 논문 교정;논문 다듬기;논문 문장 개선;논문 윤문;academic editing;proofread my paper;improve my manuscript
rebuttal|A|360|||논문 리버털 쓰기|Author rebuttal|리뷰 답변서;리버털;리뷰어 코멘트 대응;심사 답변;author response;respond to reviewers
revision|A|960|||논문 수정과 답변서|Paper revision|메이저 리비전;수정 논문;리비전 레터;리젝 논문 개선;major revision;response letter;revise and resubmit
shortenpaper|W|180|||논문 분량 줄이기|Cut a paper to the page limit|쪽수 맞추기;논문 분량 감량;페이지 제한;카메라레디 분량;page limit;trim my paper
cameraready|W|300|||논문 최종본 준비|Camera-ready version|카메라레디;최종본 점검;학회 양식 맞추기;camera ready;final version
refs|E|3|item|40|참고문헌 정리와 확인|Check references|참고문헌 확인;인용 정리;bibtex;서지 정보;없는 논문 찾기;citations;bibliography;verify references
latex|F|60|||레이텍 문서 고치기|Fix a LaTeX document|LaTeX 오류;라텍 양식;레이텍 표;논문 조판;overleaf;latex error;latex table
expdesign|A|300|||실험 설계|Experiment design|실험 계획;평가 방법 설계;ablation;변수 통제;evaluation plan;study design
userstudy|A|480|||사용자 연구 설계|User study design|사용자 스터디;인터뷰 질문지;설문 설계;IRB 신청서;IRB application;interview protocol;usability study
coding-q|L|10|item|30|인터뷰와 서술형 응답 코딩|Qualitative coding|질적 분석;오픈 코딩;주제 분석;인터뷰 분석;thematic analysis;open coding;codebook
stats|D|180|||통계 분석과 검정|Statistical analysis|유의성 검정;회귀 분석;SPSS;t검정;분산 분석;hypothesis test;regression;p-value;anova
repro|C|1440|||논문 코드 재현|Reproduce a paper|논문 구현;베이스라인 재현;재현 실험;reimplement a paper;baseline reproduction
proofcheck|R|300|||수식과 증명 검토|Check a proof|증명 검증;수식 전개 확인;수학 증명;정리 증명;verify a proof;derivation;theorem
figure|D|90|||논문 그림과 그래프|Plots for a paper|그래프 그리기;실험 결과 그래프;차트 코드;matplotlib;plot results;figure script
reviewpaper|R|240|paper|1|학회 논문 심사|Conference peer review|논문 심사평;심사 의견서;리뷰어로서 평가;review for a conference;referee report
readpaper|S|60|paper|1|논문 읽고 이해하기|Read a paper|논문 설명;논문 이해;핵심이 뭐야;논문 해설;explain this paper;understand a paper
patent|A|960|||특허 명세서 쓰기|Patent application|특허 출원;발명 신고서;청구항;명세서 작성;patent draft;claims;invention disclosure
priorart|B|360|||선행 기술 조사|Prior art search|특허 조사;선행 특허;기술 조사;patent search;prior art
labreport|W|120|||실험 보고서 쓰기|Lab report|실험 레포트;실험 결과 정리;lab write-up;experiment report
expertop|A|600|||전문가 의견서와 감정서|Expert opinion|감정 의견서;전문가 진술서;자문 의견서;검토 의견서;expert witness report;technical opinion
`],
['프로그램 개발', 'Programming', `
script|C1|60|||작은 자동화 스크립트|Small automation script|파이썬 스크립트;파일 이름 일괄 변경;반복 작업 자동화;배치 파일;shell script;automate a task;rename files
macro|C1|90|||엑셀 매크로와 수식|Excel macro or formula|VBA;엑셀 수식;구글 시트 함수;엑셀 자동화;매크로 만들기;spreadsheet formula;google sheets script;vlookup
crawler|C1|180|||웹 크롤러 만들기|Web scraper|크롤링;데이터 수집 프로그램;스크래핑;scraping;crawl a website
regex|C1|20|||정규식과 짧은 코드|Regex or snippet|정규표현식;함수 하나;코드 한 줄;SQL 쿼리 하나;write a function;code snippet;regular expression
sql|C1|40|||SQL 쿼리 쓰기|SQL query|쿼리 작성;디비 조회;조인;쿼리 튜닝;database query;slow query
explaincode|S|30|||코드 설명 듣기|Explain code|이 코드 뭐야;코드 해석;소스 분석;understand this code;what does this code do
refactor|C|480|||오래된 코드 정리|Refactor code|리팩터링;리팩토링;레거시 코드;코드 구조 개선;중복 코드 제거;clean up code;legacy code;code cleanup
optimize|C|480|||성능 최적화|Performance optimization|속도 개선;느린 프로그램 빠르게;메모리 줄이기;라이브러리 최적화;알고리즘 최적화;make it faster;speed up;optimize a library
tests|C1|180|||테스트 코드 쓰기|Write tests|단위 테스트;유닛 테스트;테스트 자동화;커버리지;unit tests;test suite;e2e test
port|C|960|||다른 언어나 플랫폼으로 옮기기|Port to another language or platform|코드 변환;언어 바꾸기;마이그레이션;버전 업그레이드;파이썬을 러스트로;convert code;migrate;upgrade framework
api|C|480|||API 서버 만들기|API backend|백엔드 개발;REST API;서버 개발;로그인 기능;backend;server side;authentication
frontend|C|300|screen|3|화면 만들기|Frontend screens|프론트엔드;리액트 화면;UI 구현;반응형;react component;frontend;user interface
landing|C|360|||랜딩 페이지 만들기|Landing page|소개 페이지;제품 페이지;홍보 페이지;one-page site;product page
homepage|C|480|||개인과 연구실 홈페이지|Personal or lab website|연구실 홈페이지;포트폴리오 사이트;개인 홈페이지;portfolio website;lab website;personal site
shop|C|2400|||쇼핑몰 만들기|Online store|온라인 스토어;결제 붙이기;커머스 사이트;ecommerce;shopping site;payment integration
mobile|C|480|feat|8|휴대폰 앱 만들기|Mobile app|안드로이드 앱;아이폰 앱;모바일 앱 개발;플러터;android app;ios app;flutter
desktop|C|480|feat|8|PC 프로그램 만들기|Desktop program|윈도우 프로그램;맥 앱;데스크톱 앱;일렉트론;편집기 만들기;windows program;desktop app;electron;editor
extension|C|960|||브라우저 확장 만들기|Browser extension|크롬 확장;크롬 확장 프로그램;엣지 확장;chrome extension;browser plugin
bot|C|480|||메신저 봇 만들기|Chat platform bot|디스코드 봇;텔레그램 봇;슬랙 봇;카카오톡 봇;discord bot;telegram bot;slack bot
agent|C|1440|||AI 에이전트 만들기|AI agent|에이전트 개발;LLM 앱;MCP 서버;자동화 에이전트;RAG 시스템 구축;build an agent;llm app;mcp server;rag pipeline
dashboard|C|720|||대시보드 만들기|Dashboard|현황판;관리자 페이지;모니터링 화면;admin panel;monitoring dashboard;admin page
dbdesign|A|300|||데이터베이스 설계|Database design|DB 스키마;ERD;테이블 설계;데이터 모델;schema design;data model
sysdesign|A|480|||시스템 구조 설계|System architecture|아키텍처 설계;소프트웨어 설계서;클라우드 구조;system design;architecture document;technical design
spec|W|360|||요구사항 정의서 쓰기|Requirements document|기능 명세;PRD;요구사항 정리;화면 기획서;product requirements;functional spec
devdoc|W|180|||기술 문서와 README|Technical documentation|리드미;API 문서;개발 문서;설치 안내;readme;api docs;developer guide
deploy|C1|240|||서버 배포와 설정|Deployment and server setup|서버 설치;도커;배포 자동화;깃허브 액션;클라우드 설정;docker;ci/cd;kubernetes;set up a server
servermove|C|960|||서버 이전|Server migration|서버 옮기기;호스팅 이전;클라우드 전환;DB 이전;server move;cloud migration
gitfix|F|30|||깃과 개발 환경 문제|Git or dev environment problem|git 충돌;설치 오류;환경 설정;패키지 충돌;merge conflict;install error;dependency problem
crash|F|180|||원인 모를 장애 찾기|Hard-to-find failure|가끔 죽는 프로그램;메모리 누수;서비스 장애;간헐적 오류;memory leak;race condition;outage;intermittent crash
embedded|C|960|||임베디드와 펌웨어 개발|Embedded firmware|아두이노;라즈베리파이;펌웨어;마이크로컨트롤러;arduino;raspberry pi;microcontroller;firmware
circuit|F|180|||회로 분석과 전자 설계|Circuit analysis|회로 해석;논리 회로;아두이노 회로;PCB 설계;저항값 계산;circuit analysis;schematic review;logic gates
model3d|C1|180|||3D 모델링과 3D 프린팅|3D modeling and printing|3D 프린터 도면;캐드 도면;오픈스캐드;부품 모델링;CAD model;3D print design;OpenSCAD
iot|C|480|||스마트홈 자동화|Smart home automation|홈 어시스턴트;IoT 연동;스마트싱스;home assistant;smart home
blockchain|C|960|||스마트 계약 개발|Smart contract|블록체인;솔리디티;토큰 발행;solidity;blockchain;web3
crypto|C|1440|||암호 라이브러리 구현|Cryptography implementation|동형암호;암호 알고리즘 구현;영지식 증명;homomorphic encryption;zero-knowledge;encryption library
tradebot|C|960|||자동매매 프로그램|Trading bot|주식 자동매매;백테스트;코인 봇;algorithmic trading;backtest
feature|C|240|||기존 코드에 기능 추가|Add a feature to existing code|기존 코드 수정;기능 하나 추가;기능 추가해줘;기능 넣어줘;기존 프로젝트에 기능 추가;코드에 기능 넣기;add a feature;implement a feature;new feature in existing codebase;feature request;extend existing code
opensrc|C|360|||오픈소스 기여|Open-source contribution|풀 리퀘스트 올리기;깃허브 이슈 해결;fix a github issue;contribute to open source
install-help|Q|30|||프로그램 설치와 사용법|Software setup help|프로그램 사용법;설정 방법;컴퓨터 문제;윈도우 오류;공유기 설정;how to install;computer problem;tech support
`],
['게임', 'Games', `
minigame|C|300|||간단한 게임 만들기|Simple game|미니 게임;테트리스;뱀 게임;브라우저 게임;퍼즐 게임;small game;tetris;snake;puzzle game;browser game
game3d|C|600|feat|25|3D 게임 만들기|3D game|3D 레이싱;3D 액션;유니티 게임;언리얼;오픈월드;레이싱 게임;unity game;unreal;racing game;first-person shooter
rtsgame|C|540|feat|20|전략 시뮬레이션 게임|Strategy game|실시간 전략;턴제 전략;타워 디펜스;바둑 게임;보드게임 앱;real-time strategy;tower defense;turn-based;simulation game
platformer|C|420|feat|15|횡스크롤과 플랫폼 게임|Side-scroller or platformer|플랫포머;벨트스크롤;횡스크롤 액션;슈팅 게임;side scroller;platformer;beat em up;shooter
multigame|C|720|feat|20|온라인 멀티플레이 게임|Online multiplayer game|온라인 게임;대전 게임;멀티플레이;서버 게임;multiplayer;online game;pvp
gamedesign|A|960|||게임 기획서|Game design document|게임 기획;세계관 설정;레벨 디자인;GDD;game concept;level design;world building
gamebalance|A|300|||게임 밸런스 조정|Game balancing|난이도 조정;수치 밸런스;경제 시스템;balance tuning;difficulty curve
gamestory|W|480|ep|3|게임 시나리오와 대사|Game story and dialogue|게임 스토리;퀘스트 대사;캐릭터 설정;quest dialogue;character backstory;branching story
gamemod|C|480|||게임 모드 만들기|Game mod|마인크래프트 모드;로블록스;게임 플러그인;minecraft mod;roblox;game plugin
gameguide|B|60|||게임 공략 찾기|Game walkthrough|공략;빌드 추천;보스 잡는 법;walkthrough;boss strategy;best build
boardgame|A|480|||보드게임과 놀이 만들기|Tabletop game design|카드 게임 규칙;방탈출 문제;보드게임 규칙;레크리에이션 게임;card game rules;escape room;party game
`],
['데이터와 AI', 'Data and AI', `
dataclean|D|180|||데이터 정리와 전처리|Data cleaning|전처리;결측치;엑셀 데이터 정리;중복 제거;data preprocessing;messy spreadsheet;deduplicate
excelwork|D|90|||엑셀 표 만들기|Spreadsheet work|엑셀 정리;피벗 테이블;가계부 엑셀;표 만들기;재고표;excel table;pivot table;budget spreadsheet
viz|D|120|||차트와 시각화|Charts and visualization|그래프 만들기;인포그래픽 자료;시각화;visualize data;chart from data;infographic data
forecast|D|480|||수요와 매출 예측|Forecasting|매출 예측;시계열 예측;수요 예측;time series;sales forecast;demand prediction
mltrain|C|1440|||머신러닝 모델 학습|Train a machine learning model|딥러닝 모델;분류 모델 학습;파인튜닝;모델 개발;fine-tune;deep learning;train a classifier
mleval|D|480|||모델 성능 평가|Evaluate a model|벤치마크;모델 비교 실험;성능 평가;LLM 평가;benchmark models;llm evaluation
dataset|E|3|item|100|학습 데이터 만들기|Create a dataset|데이터셋 구축;합성 데이터;질문 답변 쌍;synthetic data;training data;instruction pairs
prompt|P|45|||프롬프트 만들기|Prompt writing|프롬프트 작성;시스템 프롬프트;AI에게 시킬 말;prompt engineering;system prompt;improve my prompt
localllm|C1|180|||로컬 AI 설치|Set up a local model|로컬 LLM;올라마;내 컴퓨터에 AI;llama.cpp;run a model locally;ollama
abtest|D|180|||실험 결과 분석|A/B test analysis|AB 테스트;전환율 분석;퍼널 분석;conversion analysis;funnel;experiment results
reviewmine|L|1|item|200|고객 의견 분석|Customer feedback analysis|리뷰 분석;고객 불만 분류;설문 응답 분석;voice of customer;analyze reviews;survey responses
logs|D|180|||로그 분석|Log analysis|서버 로그;접속 기록 분석;에러 로그;server logs;access logs
geo|D|240|||지도와 위치 데이터 분석|Map and location analysis|상권 분석 지도;GIS;위치 데이터;gis;location data;map data
`],
['보안', 'Security', `
malware|R|480|||악성코드 분석|Malware analysis|악성코드;바이러스 분석;의심 파일 분석;리버싱;reverse engineering;analyze a suspicious file
threat|A|480|||위협 모델링|Threat modeling|위협 분석;보안 설계 검토;공격 시나리오 분석;threat model;security design review
vulnreport|W|120|||취약점 보고서 쓰기|Vulnerability report|버그바운티 보고서;취약점 제보;CVE 신고;bug bounty report;security disclosure
vulnfix|C|240|||취약점 찾아 고치기|Find and fix a vulnerability|보안 취약점 수정;취약점 패치;퍼징으로 버그 찾기;크래시 재현;patch a vulnerability;security bug fix;fuzzing crash;proof of concept
incident|A|480|||침해 사고 대응|Incident response|해킹 사고;랜섬웨어 대응;사고 원인 조사;breach investigation;ransomware;forensics
secpolicy|W|360|||보안 정책과 인증 준비|Security policy and compliance|ISMS;정보보호 규정;개인정보 처리방침;보안 가이드;ISO 27001;privacy policy;compliance checklist
detectrule|C1|180|||탐지 규칙 만들기|Detection rules|SIEM 룰;스노트 룰;시그마 룰;yara;snort rule;sigma rule;detection engineering
phish|L|5|item|10|스팸과 피싱 확인|Check for scams|보이스피싱 문자;사기 문자인지;수상한 링크;is this a scam;phishing check;suspicious message
sectrain|W|180|||보안 교육 자료|Security awareness material|보안 교육;모의 훈련 안내;security training;awareness
cti|B|300|||위협 정보 정리|Threat intelligence report|위협 인텔리전스;공격 그룹 조사;보안 동향;threat intel;attack trends
privacy|R|240|||개인정보 점검|Privacy review|개인정보 영향평가;가명 처리;개인정보 유출 점검;gdpr;privacy impact;anonymize data
`],
['마케팅과 판매', 'Marketing and sales', `
sns|W1|20|post|3|SNS 게시글 쓰기|Social media posts|인스타 글;페이스북 게시물;스레드 글;링크드인 글;해시태그;instagram caption;linkedin post;tweet
adcopy|W1|30|post|5|광고 문구 만들기|Ad copy|광고 카피;배너 문구;검색 광고;ad copy;google ads;banner text
detailpage|W|180|||상품 상세 페이지 글|Product page copy|상세페이지;상품 설명;스마트스토어 상품 등록;product description;amazon listing
press|W|120|||보도자료 쓰기|Press release|언론 보도;보도 자료;신제품 발표문;press release;media announcement
newsletter|W|120|||뉴스레터 쓰기|Newsletter|뉴스레터;구독 메일;소식지;newsletter;email campaign
mktplan|A|360|||마케팅 계획 세우기|Marketing plan|홍보 전략;콘텐츠 일정;마케팅 전략;프로모션 기획;content calendar;campaign plan;promotion
seo|A|180|||검색 노출 개선|SEO|검색 최적화;키워드 분석;블로그 상위 노출;keyword research;search ranking
ytscript|W|120|||유튜브 대본 쓰기|Video script|영상 대본;쇼츠 대본;유튜브 스크립트;홍보 영상 시나리오;video script;youtube script;shorts script
persona|A|120|||고객 분석|Customer persona|타깃 고객;페르소나;고객 여정;target audience;customer journey
salesmail|W1|20|mail|10|영업 메일 쓰기|Sales outreach|콜드 메일;제휴 제안 메일;영업 제안;cold email;partnership email;sales pitch
reviewreply|W1|3|item|20|고객 리뷰에 답글 달기|Reply to customer reviews|배달앱 리뷰 답글;후기 답변;악성 리뷰 대응;respond to reviews;review reply
csreply|W1|8|item|10|고객 문의 답변 쓰기|Customer inquiry replies|문의 답변;CS 답변;고객 응대 문구;스토어 문의;support reply;customer inquiry
storeplan|A|480|||가게 창업 준비|Open a small business|카페 창업;음식점 개업;무인 점포;상권 분석;open a cafe;start a restaurant;small business
inventory|B|120|||재고와 주문 관리|Inventory and order tracking|재고 관리;발주 수량 정하기;재고표 만들기;주문 현황 정리;stock tracking;reorder quantities;inventory sheet
leadlist|B|180|||영업 대상 목록 만들기|Sales lead list|잠재 고객 목록;거래처 목록;고객사 연락처 모으기;lead list;prospect list;find potential clients
menu|P|90|||메뉴와 가격 정하기|Menu and pricing|메뉴판 구성;가격 책정;요금제 설계;pricing strategy;menu design
applisting|W|60|||앱 스토어 소개글|App store listing|앱 설명;스토어 등록 문구;출시 노트;app description;release notes
`],
['법, 세금, 행정', 'Legal, tax and admin', `
contractdraft|W|180|||계약서 초안 만들기|Draft a contract|계약서 작성;근로계약서;임대차 계약서;동업 계약;비밀유지계약;draft an agreement;nda;lease agreement
tos|W|180|||이용약관과 처리방침 만들기|Terms of service|이용약관;약관 작성;terms of service;user agreement
legalq|B|60|||법률 문제 알아보기|Look up a legal question|법률 상담;전세 사기;이혼 절차;상속;교통사고 합의;legal question;what are my rights;tenant rights
demand|W|60|||내용증명 쓰기|Demand letter|내용증명;돈 돌려받기;보증금 반환;demand letter;unpaid debt letter
petition|W|120|||탄원서와 진술서 쓰기|Petition or statement|탄원서;진술서;고소장;소장;경위서;written statement;petition;legal complaint
tax|B|120|||세금 신고 준비|Tax filing|종합소득세;연말정산;부가세 신고;절세;tax return;deductions;income tax
taxres|BL|240|||세무 쟁점 조사|Tax research|세법 해석;법인세 쟁점;예규 찾기;세무 검토 의견;tax research;corporate tax question;tax treatment memo
yearend|S|60|||지원금과 혜택 찾기|Find benefits and subsidies|정부 지원금;청년 정책;보조금;복지 혜택;government benefits;subsidy;grants for me
form|W1|40|||신청서와 서식 채우기|Fill in a form|신청서 작성;공공기관 서류;비자 신청;서류 준비;application form;visa application;paperwork
officialdoc|W|60|||공문 쓰기|Official letter|공문서;협조 요청 공문;기안문;official correspondence;formal letter
insurance|R|60|||보험 약관 살펴보기|Review an insurance policy|보험 비교;보험금 청구;실비 보험;insurance claim;compare insurance
lawsummary|S|90|||판례와 법령 정리|Summarize laws and cases|판례 요약;법령 해석;규제 정리;case law;regulation summary
legalres|BL|240|||법률 쟁점 조사|Legal research|판례 조사;법령 조사;법률 검토 의견;쟁점별 판례 찾기;legal research;case law research;find precedents;legal memo
immigration|B|180|||이민과 유학 절차 조사|Moving or studying abroad|유학 준비;해외 이주;영주권;study abroad;relocate;moving to another country
`],
['돈과 소비', 'Money and shopping', `
budget|P|60|||가계부와 예산 세우기|Personal budget|가계부;생활비 줄이기;저축 계획;월급 관리;monthly budget;savings plan;manage money
stock|BL|180|||기업과 종목 조사|Company and stock research|주식 분석;종목 분석;재무제표;배당주;stock analysis;financial statements;company research;공시 자료 분석;사업보고서 분석;재무 분석 질문;실적 발표 분석;SEC filings;10-K analysis;earnings report analysis;financial analyst question
invest|B|120|||투자 상품 비교|Compare investments|ETF 비교;연금 저축;ISA;펀드;etf;retirement account;compare funds
loan|B|60|||대출과 금리 비교|Compare loans|주택담보대출;전세 대출;이자 계산;mortgage;interest rate;refinance
house|B|300|||집 구하기|Find a home|전셋집;아파트 매매;월세 구하기;청약;house hunting;rent an apartment;buy a house
car|B|180|||자동차 고르기|Choose a car|중고차;신차 비교;전기차 추천;리스 비교;buy a car;used car;ev comparison
buy|B|60|||제품 비교와 추천|Product comparison|노트북 추천;가전 비교;뭐 살까;선물 추천;살 만한;which laptop;best product;gift ideas;what should I buy
pcbuild|B|60|||컴퓨터 부품 견적|PC build and hardware|조립 컴퓨터;그래픽카드 고르기;게이밍 컴퓨터;업그레이드 추천;PC build;which graphics card;upgrade my computer
accounting|D|240|||장부와 회계 정리|Bookkeeping|회계 장부;손익계산서;결산;분개;balance sheet;profit and loss;bookkeeping
finmodel|D|480|||재무 모델과 사업성 계산|Financial model|손익분기점;현금 흐름표;투자 수익률 계산;재무 추정;원가 계산;financial model;break-even analysis;cash flow projection;valuation;엑셀 재무 모델;재무 모델 만들기;excel financial model;three statement model
subscription|S|20|||구독과 고정비 정리|Review subscriptions|구독 서비스 정리;통신비 줄이기;고정비;cancel subscriptions;phone plan
`],
['생활', 'Daily life', `
recipe|P|15|||요리법 추천|Recipe|레시피;저녁 메뉴;냉장고 재료로;반찬 만들기;what to cook;dinner idea;recipe with ingredients
mealplan|P|45|||식단 짜기|Meal plan|일주일 식단;도시락 메뉴;장보기 목록;건강 식단;weekly meals;grocery list;healthy meals
workout|P|45|||운동 계획 짜기|Workout plan|헬스 루틴;홈트;러닝 계획;마라톤 준비;exercise routine;gym plan;running plan
health|B|45|||건강 정보 알아보기|Health information|증상 알아보기;검진 결과 설명;약 정보;영양제;symptoms;medical results explained;medication information
skincare|Q|20|||피부와 화장품 상담|Skincare advice|피부 관리;화장품 추천;여드름;선크림 고르기;탈모 관리;헤어 관리;skincare routine;acne;moisturizer;hair care
interior|P|180|||집 꾸미기 계획|Home decorating plan|인테리어;가구 배치;방 꾸미기;리모델링 계획;interior design;room layout;renovation plan
moving|P|60|||이사 준비|Moving checklist|이사 체크리스트;이삿짐;입주 준비;moving house;packing list
cleaning|P|30|||청소와 정리 계획|Cleaning and organizing|집 정리;옷장 정리;미니멀 라이프;declutter;organize my room;cleaning schedule
repair|Q|45|||집과 가전 고치는 법|Home and appliance repair|세탁기 고장;변기 막힘;보일러;수리 방법;fix my washing machine;leaky faucet;diy repair
wedding|P|600|||결혼 준비|Wedding planning|결혼식 준비;웨딩 플랜;신혼여행 준비;예식장;wedding checklist;honeymoon
baby|Q|30|||육아 고민 풀기|Parenting advice|아기 재우기;이유식;훈육;육아 상담;parenting;baby sleep;toddler
kidsplay|P|30|||아이 놀이와 활동 찾기|Activities for kids|아이와 놀기;주말 나들이;생일 파티 놀이;things to do with kids;weekend activities
pet|Q|30|||반려동물 돌보기|Pet care|강아지 훈련;고양이 행동;사료 추천;dog training;cat behavior;pet food
garden|P|30|||식물과 텃밭 가꾸기|Gardening|화분 키우기;텃밭;식물이 시들어;houseplant;vegetable garden
gift|P|20|||선물 고르기|Pick a gift|생일 선물;부모님 선물;집들이 선물;birthday present;gift for mom
fashion|P|20|||옷차림 추천|Outfit advice|코디 추천;면접 복장;결혼식 하객룩;what to wear;outfit ideas
hobby|P|45|||취미 시작하기|Start a hobby|취미 추천;기타 배우기;사진 배우기;낚시 입문;learn guitar;new hobby
counsel|Q|40|||고민 상담|Talk through a problem|고민 들어줘;인간관계;연애 상담;직장 스트레스;relationship advice;talk about my day;feeling stressed
decide|A|45|||결정 도와주기|Help me decide|둘 중 뭐가 나을까;선택 장애;장단점 비교;pros and cons;which option;should I
fortune|Q|15|||운세와 재미로 묻기|Just for fun|사주;타로;MBTI;심심풀이;밸런스 게임;tarot;horoscope;tell me a joke
`],
['여행과 외출', 'Travel', `
tripabroad|P|240|day|5|해외여행 계획|Trip abroad|유럽 여행;일본 여행 일정;신혼여행 일정;배낭여행;europe itinerary;japan trip;backpacking
biztrip|P|60|day|3|출장 준비|Business trip|출장 일정;학회 출장;출장 계획서;conference travel;business travel
flight|B|45|||항공권과 숙소 비교|Flights and hotels|비행기표;호텔 추천;숙소 비교;cheap flights;hotel comparison;where to stay
localfood|B|20|||맛집과 갈 곳 찾기|Find places to go|맛집 추천;데이트 코스;카페 추천;주말에 갈 곳;restaurants nearby;date ideas;things to see
route|P|20|||길 찾기와 이동 계획|Routes and transport|가는 법;드라이브 코스;대중교통;how to get there;road trip route
`],
['취업과 경력', 'Career', `
resume|W|120|||이력서 쓰기|Resume|이력서;경력 기술서;영문 이력서;CV 업데이트;resume;curriculum vitae
interviewprep|Q|90|||면접 준비|Job interview practice|모의 면접;면접 예상 질문;면접 연습;interview prep;mock interview
portfolio|W|360|||포트폴리오 정리|Portfolio|포트폴리오;작업물 소개;프로젝트 경험 정리;portfolio write-up;case study
careerplan|A|90|||진로와 이직 고민|Career planning|이직 고민;진로 상담;대학원 갈까;퇴사;change careers;career advice;grad school decision
jobhunt|B|120|||채용 공고 찾기|Job search|일자리 찾기;구직;나에게 맞는 회사 찾기;연봉 시세;알바 구하기;find jobs;job openings;salary range
linkedin|W1|40|||프로필 소개글 쓰기|Profile bio|자기 소개;약력;링크드인 프로필;소개 문구;bio;about me;linkedin profile
resign|W1|20|||퇴사와 이직 관련 글|Resignation letter|사직서;퇴사 메일;인수 인사;resignation;farewell email
award|W|180|||수상과 업적 추천서|Award nomination|포상 추천;공적 조서;실적 정리;업적 보고서;award application;achievements summary
statement|W|240|||학업계획서와 지원 동기|Personal statement|학업 계획서;대학원 지원서;유학 에세이;지원 동기;statement of purpose;college essay;motivation letter
`],
['그림, 영상, 소리', 'Images, video and audio', `
image|I|10|image|1|그림 만들기|Generate an image|그림 그려줘;이미지 생성;일러스트;삽화;풍경화;초상화;사진 만들어줘;draw a picture;generate an image;create an illustration;paint
logo|I|20|image|4|로고 만들기|Logo design|로고 디자인;로고 제작;로고 시안;심볼 마크;엠블럼;create a logo;logo design;brand mark
thumbnail|I|10|image|2|썸네일과 배너 만들기|Thumbnail or banner|유튜브 썸네일;배너 이미지;대표 이미지;커버 이미지;앨범 커버;thumbnail image;banner image;album cover
poster|I|20|image|2|포스터와 전단지 만들기|Poster or flyer|광고 이미지;인스타 광고 이미지;배너 이미지;행사 포스터;포스터 디자인;전단지 이미지;명함 디자인;초대장 이미지;make a poster;flyer design
charart|I|20|image|4|캐릭터 그림과 시트|Character art|그림책 삽화;삽화 그리기;캐릭터 일러스트;캐릭터 그림;캐릭터 시트;3D 캐릭터 이미지;프로필 사진;character sheet;character illustration;profile picture
comicart|I|15|image|8|웹툰과 만화 컷 그리기|Comic panels|웹툰 그리기;웹툰 그림;만화 그리기;네컷 만화;색칠 공부 그림;draw a comic;comic strip;manga page
prodphoto|I|10|image|4|상품 사진 만들기|Product photos|상품 이미지 제작;제품 사진;상세페이지 이미지;목업 이미지;product image;product shot;mockup
photoedit|I|10|image|1|사진 보정과 합성|Photo editing|사진 보정;배경 지우기;배경 제거;화질 개선;증명사진 합성;사진 합성;색 보정;photo retouching;remove the background;edit this photo;anime style photo
icon|I|10|image|8|아이콘과 이모티콘 만들기|Icons and stickers|앱 아이콘;아이콘 그리기;이모티콘 제작;스티커;밈 이미지;app icon;emoji;sticker;meme image
video|V|1|sec|10|영상 만들기|Generate a video clip|영상 생성;동영상 제작;영상 만들어줘;짧은 영상;generate a video;video clip;make a video
shorts|N|1|sec|30|쇼츠와 릴스 만들기|Short-form video|쇼츠 영상 만들기;릴스 만들기;틱톡 영상;유튜브 영상 만들기;make a youtube video;shorts;reels;tiktok video
advideo|N|2|sec|30|광고와 홍보 영상 만들기|Ad or promo video|홍보 영상 제작;광고 영상;제품 소개 영상;회사 소개 영상;promo video;video ad;commercial
animation|AN|2|sec|60|애니메이션 만들기|Animated short|애니메이션 제작;애니 만들기;단편 애니메이션;만화 영화;make an animation;animated short;cartoon
musicvideo|MV|1|sec|60|뮤직비디오 만들기|Music video|뮤직비디오 제작;뮤비 만들기;가사 영상;create a music video;lyric video
videoedit|V|1|sec|30|영상 편집과 효과 넣기|Video editing and effects|영상 편집;쇼츠 영상 편집;컷 편집;자막 입히기;영상 효과;edit my video;video editing;video effects
narration|SP|.01|char|1000|내레이션과 음성 읽기|Narration (text to speech)|음성 합성;음성으로 읽어줘;목소리로 녹음;내 목소리로 읽어주기;오디오북 녹음;낭독;TTS;text to speech;read this aloud;voice over;voice recording;audiobook
dubbing|DUB|2|min|5|더빙과 음성 번역|Dubbing|더빙해줘;영상 더빙;음성 번역;외국어 더빙;dub this video;dub a lecture;dubbing;voice translation
transcribe|LI|.5|min|30|녹음 받아쓰기|Transcribe audio|받아쓰기;녹음 파일 받아쓰기;음성 파일 글로;녹취 풀기;통화 녹음 받아쓰기;인터뷰 받아쓰기;transcribe audio;transcribe this recording;speech to text
captions|LC|1|min|10|영상 자막 만들기|Create subtitles|자막 만들기;자막 생성;자막 달기;영상 자막 뽑기;create subtitles;subtitle a podcast;add subtitles;generate captions;auto captions
bgm|MU|15|track|1|배경음악 만들기|Background music|배경음악 작곡;BGM 만들기;30초 음악;효과음;연주곡 만들기;자장가;background music;compose bgm;instrumental track
song|SG|30|track|1|노래 만들기|Make a song|노래 작곡;작곡해줘;노래 만들어줘;AI 커버 노래;생일 축하 노래;make a song;compose a song;sing a song`],
['번역', 'Translation', `
subtitle|T|30|hour|1|자막 번역|Subtitle translation|영상 자막;영화 자막;유튜브 자막;srt;subtitles;captions
papertrans|T|45|page|10|논문 번역|Translate a paper|논문 한글로;영어 논문 번역;논문 영문으로;translate a research paper
webtrans|T|20|page|5|웹페이지와 앱 문구 번역|Localize an app or site|앱 현지화;홈페이지 영문;UI 문구 번역;localization;translate app strings
noveltrans|T|60|page|20|책과 소설 번역|Literary translation|소설 번역;웹소설 번역;책 번역;translate a novel;book translation
quicktrans|T1|3|||짧은 문장 번역|Translate a sentence|이거 영어로;무슨 뜻이야;한 문장 번역;how do you say;translate this sentence;what does this mean
`],
['창작', 'Creative', `
poem|W1|40|||시와 가사 쓰기|Poem or lyrics|시 쓰기;짧은 시;노래 가사;랩 가사;삼행시;poem;song lyrics;rap;haiku
shortstory|W|300|||짧은 이야기 쓰기|Short story|단편 소설;콩트;괴담;짧은 소설;short story;flash fiction;scary story
webnovel|W|300|ep|5|웹소설 연재|Web novel|웹소설;판타지 소설;로맨스 소설;연재 소설;web novel;fantasy novel;serial fiction
kidsbook|W|180|||동화책 이야기 쓰기|Children's story|동화;그림책 이야기;잠자리 동화;bedtime story;picture book;fairy tale
screenplay|W|600|||드라마와 영화 대본|Screenplay|드라마 대본;영화 시나리오;단편 영화;연극 대본;screenplay;film script;stage play
webtoon|W|240|ep|3|웹툰과 만화 스토리|Comic script|웹툰 스토리;만화 콘티;네 컷 만화;comic script;manga story;storyboard
character|A|90|||인물과 세계관 만들기|Characters and worlds|캐릭터 설정;세계관;등장인물;character sheet;fictional world;lore
roleplay|Q|45|||역할극과 이야기 놀이|Role-play|롤플레잉;상황극;TRPG;던전 마스터;role play;dungeon master;interactive story
imgprompt|W1|15|||그림 그리는 AI에 줄 말 쓰기|Image prompt|이미지 프롬프트;미드저니;그림 프롬프트;midjourney;image prompt;stable diffusion
vidplan|P|180|||영상 기획과 콘티|Video plan|영상 콘티;촬영 계획;스토리보드;홍보 영상 기획;shot list;video concept
`],
['정리와 조사', 'Reading and lookup', `
booksum|S|240|||책 요약|Book summary|책 내용 정리;독서 요약;한 권 요약;summarize a book;book notes
ytsum|S|20|||영상 내용 요약|Video summary|유튜브 요약;강연 정리;영상 요약;summarize a video;talk summary
newssum|S|20|||뉴스와 기사 정리|News digest|오늘 뉴스;기사 요약;이슈 정리;news summary;daily briefing;article summary
factcheck|B|40|||사실 확인|Fact check|진짜야;팩트 체크;출처 찾기;소문 확인;is it true;verify a claim;find a source
quickq|Q|3|||간단한 질문하기|Quick question|궁금한 것;상식 질문;몇 시간 걸려;누가 만들었어;simple question;who invented;what is
smalltalk|Q|10|||잡담과 말동무|Casual chat|심심해;나랑 대화하자;끝말잇기;오늘 기분이 별로야;just chatting;talk to me;I'm bored
media|Q|10|||영화와 책, 노래 추천|Movie, book, and music picks|볼만한 영화;넷플릭스 추천;읽을 책 추천;드라마 추천;노래 추천;movie recommendations;what to watch;book recommendations;songs like this
deepsearch|B|480|||자료 깊이 조사|In-depth research|심층 조사;자료 조사 보고서;해외 사례 조사;deep research;background research;case studies
comparetech|B|240|||기술과 도구 비교|Compare tools or technologies|프레임워크 비교;솔루션 비교;도입 검토;compare frameworks;tool evaluation;vendor comparison
table|E|20|||자료를 표로 정리|Turn text into a table|표로 정리;비교표;목록 정리;make a table;organize into a table
pdf2md|E|5|page|20|문서 형식 바꾸기|Convert a document|PDF를 워드로;마크다운으로;스캔 문서 글자로;hwp 변환;pdf to word;convert to markdown;ocr
checklist|P|20|||확인 목록 만들기|Checklist|체크리스트;할 일 목록;준비물;to-do list;checklist
brainstorm|P|30|||아이디어 내기|Brainstorming|아이디어 추천;창의적인 생각;브레인스토밍;기획 아이디어;brainstorm;ideas for;creative ideas
mindmap|P|30|||생각과 구조 정리|Structure my thoughts|생각 정리;마인드맵;개요 짜기;목차 잡기;outline;mind map;organize my thoughts
history|B|60|||역사와 인물 조사|History and people|역사 인물;조선 시대;위인;유래;history of;biography;origin of
`]
];
// 사전에 없는 일을 어림할 때 쓰는 작업. 시간은 같은 갈래 작업들의 가운데 값이다(시험이 확인한다).
export const GENERIC = `
g-write|W|120|||글쓰기(일반)|General writing|
g-code|C|480|||코드 작업(일반)|General coding|
g-plan|P|60|||계획 세우기(일반)|General planning|
g-analyze|A|480|||분석과 검토(일반)|General analysis|
g-read|S|30|||읽고 정리하기(일반)|General reading and summary|
g-look|B|180|||찾아보고 비교하기(일반)|General lookup|
g-ask|Q|30|||묻고 배우기(일반)|General question or learning|`;
// 원래 있던 작업을 다르게 부르는 말
export const ALSO = { survey: '문헌 조사;서베이 논문;관련 연구 정리;literature review;state of the art', papersum: '논문 요약해 줘;summarize this paper', paper: '논문 원고 검토;투고 전 점검;내 논문 봐줘;논문 피드백;review my paper;paper feedback', proof: '맞춤법 검사;오타 찾기;문장 교정;글 봐줘;spell check;fix grammar', trans: '번역해 줘;영어로 바꾸기;한국어로 옮기기;translate a document', docsum: 'PDF 요약;문서 요약;보고서 요약;자료 요약;summarize a document;tldr', minutes: '회의록;회의 내용 정리;녹취록;meeting notes', slides: '발표 자료;PPT 만들기;파워포인트;슬라이드;make a presentation;powerpoint', report: '보고서 작성;제안서;기획서;결과 보고서;write a report;write a proposal', essay: '자기소개서;자소서;cover letter;essay', mail: '메일 답장;이메일 작성;비즈니스 메일;reply to email;write an email', trip: '여행 일정;국내 여행;제주도;가족 여행;travel itinerary;weekend trip', web: '웹사이트;홈페이지 제작;회사 홈페이지;company website;build a website', app: '게시판;기능 추가;코딩 도와줘;앱 개발;웹 서비스;소프트웨어 개발;프로그램 만들기;일정 관리 앱;todo app;web app;saas', game: 'RPG;액션 게임;게임 개발;어드벤처 게임;로그라이크;action rpg;roguelike;adventure game', course: '한 학기 강의자료;강의 자료 제작;수업 자료;lecture slides;course material', bug: '버그 고치기;오류 해결;에러 수정;코드가 안 돼;fix a bug;error message;not working code', review: '코드 리뷰;코드 검토;pull request review', sec: '취약점 점검;보안 점검;모의 해킹;시큐어 코딩 점검;security audit;pentest;vulnerability scan', data: '데이터 분석;엑셀 데이터 분석;매출 분석;csv 분석;analyze data', extract: '정보 추출;명함 정리;영수증 읽기;extract data;parse invoices', label: '분류하기;라벨링;태그 달기;감성 분석;classify;tagging', chat: '고객 상담 챗봇;상담 자동화;customer support chatbot', rag: '사내 문서 질문;문서 검색;knowledge base questions', research: '시장 조사;기술 동향;산업 분석;경쟁사 조사;market research;industry trends', blog: '블로그 글;홍보 글;포스팅;blog post', quiz: '시험 문제;퀴즈 만들기;기말고사 출제;exam questions;quiz', story: '소설 쓰기;장편 소설;시나리오;novel;fiction', law: '계약서 검토;독소 조항;약관 확인;review a contract' };
// 뜻이 같거나 가까운 말. 한 줄이 한 뜻이다. 앞에 * 가 붙은 줄은 '무엇을 하는지'이고, *! 는 그 말이 없는 작업을 뒤로 미룰 만큼 뚜렷한 말이다.
export const SAME = `
* 쓰기 써줘 써 작성 작성해 적어 집필 write draft writing compose
* 만들기 만들어 만들 제작 생성 create make build
* 개발 구현 코딩 코드 프로그래밍 프로그램 소프트웨어 자동화 스크립트 라이브러리 서버 앱 어플 배포 code coding implement develop program software script library server deploy
* 고치기 고쳐 수정 해결 개선 고침 fix repair improve solve
* 계획 계획서 짜기 짜줘 세우기 일정 준비 플랜 기획 루틴 추천 plan schedule prepare organize recommend routine
* 분석 검토 평가 점검 심사 진단 검증 최적화 설계 봐줘 analyze analysis review evaluate assess check design optimize
*! 요약 간추려 summarize summary
* 정리 정리해 읽기 digest read
* 조사 비교 찾기 찾아 알아보기 검색 리서치 research compare find search look
* 설명 알려줘 가르쳐 배우기 공부 연습 도와줘 상담 질문 궁금 explain teach learn practice help question
*! 번역 영작 translate translation
자동차 차 차량 승용차 car vehicle
집 주택 아파트 방 원룸 house home apartment
아이 아기 자녀 어린이 애들 유아 kid child baby children toddler
학생 제자 student students
회사 직장 기업 사내 company corporate business
고객 손님 소비자 customer client
이메일 메일 email mail
논문 원고 paper manuscript
리버털 리뷰답변 rebuttal
강의 수업 강좌 lecture class course lesson
시험 고사 수능 exam test
세금 세무 소득세 절세 부가세 tax taxes
주식 종목 증시 stock stocks shares
요리 레시피 음식 반찬 recipe cook cooking dish
식단 끼니 meal meals diet
운동 헬스 러닝 근력 workout exercise gym fitness
여행 관광 travel trip vacation tour
강아지 개 반려견 고양이 반려동물 dog cat pet puppy
노래 가사 lyrics song
소설 단편 이야기 스토리 novel story fiction
영상 동영상 비디오 유튜브 video youtube
이력서 경력 resume cv
면접 인터뷰 interview
계약서 계약 contract agreement
보안 해킹 security hacking
취약점 vulnerability vulnerabilities exploit
악성코드 바이러스 랜섬웨어 malware virus ransomware
오류 에러 버그 고장 error bug broken crash
빠르게 속도 성능 최적화 느린 fast faster speed performance optimize slow
리팩터링 리팩토링 레거시 refactor refactoring legacy
이전 이관 옮기기 마이그레이션 migrate migration move
데이터 자료 data dataset
엑셀 스프레드시트 시트 excel spreadsheet sheets
그래프 차트 시각화 graph chart plot visualization
표 테이블 table
설문 설문지 questionnaire survey
발표 프레젠테이션 피티 ppt presentation talk
홈페이지 웹사이트 사이트 웹페이지 website site webpage homepage
게임 game games
모델 머신러닝 딥러닝 인공지능 model machine deep ai
선물 gift present
결혼 웨딩 예식 wedding marriage
이사 입주 moving
인테리어 꾸미기 리모델링 가구 interior decorate renovation furniture
보험 insurance
대출 융자 이자 금리 loan mortgage interest
투자 재테크 펀드 invest investment fund
병원 증상 건강 의학 health medical symptom
사과 미안 apology sorry
감사 고마움 thank thanks gratitude
축하 congratulations celebrate
추천서 recommendation reference
정산 영수증 경비 지출 expense receipt reimbursement
공고 채용 구인 hiring recruit job
마케팅 홍보 광고 프로모션 marketing promotion advertising
창업 스타트업 개업 startup
지원금 보조금 복지 혜택 subsidy benefit grant
법률 법 소송 변호사 legal law lawsuit lawyer
특허 patent
행사 이벤트 세미나 워크숍 학회 컨퍼런스 event seminar workshop conference
시간표 근무표 편성 배정 timetable roster shift
암호 암호화 동형암호 cryptography encryption
펌웨어 임베디드 아두이노 firmware embedded arduino
확장 플러그인 애드온 extension plugin addon
봇 챗봇 bot chatbot
영어 english
수학 산수 math mathematics algebra calculus
과제 숙제 homework assignment
책 도서 book
뉴스 기사 신문 news article`;
// 평소 말투로 부르는 표현. 이름과 많이 다른 것을 모았다.
export const SAYS = {
  route: '가장 빠른 길',
  cleaning: '곰팡이 제거;얼룩 지우기;remove mold',
  privacy: '개인정보 처리방침;privacy policy',
  script: '파일 이름 한꺼번에 바꾸기;폴더 정리 프로그램;매일 하는 작업 자동으로;batch rename files;automate boring stuff', crawler: '사이트에서 정보 긁어오기;가격 모으기;자동으로 자료 수집;collect data from a site', hire: '지원자 중에 뽑기;면접 볼 사람 고르기;합격자 선별;shortlist candidates', okr: '목표 잡기;분기 목표;올해 목표;quarterly targets',
  langtalk: '영어로 대화하기;원어민과 대화 연습;프리토킹 상대;talk to me in English', localllm: '내 노트북에 AI 모델 설치;라마 설치;오프라인 AI;install llama', storeplan: '카페 차리기;가게 열기;장사 시작;자영업;start a cafe;open a shop', counsel: '너무 힘들다;우울해;외로워;회사 다니기 싫다;친구랑 싸웠어;위로해 줘;I feel down;I am lonely', factcheck: '사실이야;진짜인지 확인;가짜 뉴스;맞는 말이야;is this true;fake news',
  rebuttal: '리뷰어에게 답하기;심사위원 지적에 답변;reply to reviewers;reviewer comments response', explain: '쉽게 알려줘;뜻이 뭐야;왜 그런 거야;원리가 궁금해;explain simply;what is the difference between;why does', servermove: '다른 서버로 옮기기;AWS로 옮기기;migrate server;move to the cloud;migrate to aws', tripabroad: '신혼여행;해외 일정;7박 8일;가고 싶은 나라;스위스;미국 여행;동남아;trip to Japan;trip to Italy;two weeks in Europe', trip: '부산 여행;강릉 1박 2일;당일치기;서울 구경;캠핑;local getaway;day trip',
  app: '앱 만들기;프로그램 하나 만들어 줘;할 일 앱;가계부 앱;예약 앱;calendar app;build an app;app with features;booking app;help me code', mobile: '스마트폰 앱;안드로이드용;아이폰용;앱스토어에 올릴 앱', desktop: '윈도우용 프로그램;PC용 프로그램;메모장 만들기', web: '웹사이트 만들어 줘;소개 사이트;website for my business', homepage: '내 홈페이지;연구실 웹사이트;블로그 사이트 만들기', api: '회원가입 기능;데이터베이스 연결;서버 프로그램;signup and login',
  refactor: '코드가 너무 지저분해;스파게티 코드;코드 구조 바꾸기;messy code', optimize: '너무 느려;로딩이 오래 걸려;메모리를 많이 써;too slow;takes too long', bug: '코드가 안 돌아가;왜 안 되지;에러 메시지;프로그램이 이상해;why is my code not working', crash: '가끔 멈춰;원인을 모르겠어;서버가 자꾸 죽어;keeps crashing', gitfix: '깃 충돌;설치가 안 돼;버전이 안 맞아;cannot install;version conflict', deploy: '서버에 올리기;도메인 연결;인터넷에 공개하기;put my app online;host my site',
  embedded: '센서 연결;로봇 제어;드론;자동 물주기;sensor;robot', minigame: '간단한 게임;지뢰찾기;슈팅 미니게임;가위바위보;벽돌 깨기;flappy bird;pong;2048', game3d: '오픈월드 게임;3차원 게임;자동차 게임', platformer: '마리오 같은 게임;메트로이드;옆으로 가는 게임;mario-like;metroidvania', gamedesign: '게임 아이디어;스테이지 구성;던전 구성;게임 규칙',
  weekly: '이번 주 한 일;팀장님께 보고;오늘 한 일 정리;what I did this week', apology: '늦어서 죄송;납기 지연 사과;고객에게 사과;sorry for the delay', decline: '못 간다고 말하기;싫다고 말하기;돌려 말하기;turn down an offer', msgtone: '부드럽게 바꿔줘;딱딱하지 않게;예의 바르게;sound more polite;less formal', shorten: '이내로 줄이기;너무 길어;핵심만 남기기;too long;trim', humanize: 'AI가 쓴 티;챗GPT 티;번역투 고치기;sounds like ChatGPT', headline: '유튜브 제목;글 제목;가게 문구;현수막;video title', speech: '결혼식에서 읽을 글;인사말;취임사;송별사;축하 연설', complaint: '층간소음;너무 시끄러워;신고하고 싶어;불친절;noise complaint',
  expense: '영수증 처리;법카;회의비;출장 정산;정산하기', schedule: '세션 짜기;발표장 배정;순서 정하기;당직표;who works when', event: '세미나 개최;컨퍼런스 준비;생일 파티;모임 준비;organize a seminar', inbox: '메일이 너무 많아;안 읽은 메일;too many emails', manual: '후임자에게;인수인계;사용 설명서;user manual;how-to guide', training: '신입 교육;직무 교육', pitch: '투자자에게 보여 줄 자료;회사 소개서;company profile', negotiate: '깎아 달라고;연봉 올려 달라고;ask for a raise',
  homework: '숙제 풀기;방정식;적분;물리 문제;화학 문제;문제 좀 풀어 줘;calculus problem;physics problem', studyplan: '한 달 안에 합격;시험까지 공부;공부 스케줄;독학 순서;pass the exam;how to learn', notes: '단원 정리;핵심만 정리;시험 범위;exam notes', studentmsg: '생기부;학생에게 답장;성적 문의 답변;세부능력;reply to a student', grading: '답안지 채점;점수 매기기;과제 채점', recommend: '제자 추천서;recommendation for my student',
  proposal: '과제 신청서;연구비 신청;공모 과제;NSF 제안서', manuscript: '논문 한 편 쓰기;학회에 낼 논문;졸업 논문;conference paper', introsec: '서론만;결론만;관련 연구만;write the introduction', polishpaper: '논문 영어 자연스럽게;논문 문장 고치기;native-like academic English', shortenpaper: '쪽으로 줄이기;페이지 초과;over the page limit', refs: '인용이 맞는지;실제로 있는 논문인지;가짜 참고문헌;fake citations', stats: '차이가 유의미한지;p값;설문 통계;is the difference significant', proofcheck: '정리와 보조정리;증명이 맞는지;is this proof correct', reviewpaper: '심사평;리뷰어로서;프로그램 위원', readpaper: '이 논문 무슨 내용이야;논문 쉽게 설명', expertop: '법원 감정서;소프트웨어 유사도 감정;전문가 소견', userstudy: '참가자 실험;사용성 평가',
  forecast: '다음 달 예상;앞으로 얼마나 팔릴지;predict next month', mltrain: '이미지 분류 모델;딥러닝 학습;인공지능 학습시키기;train a neural network', mleval: 'LLM 비교 실험;어느 모델이 좋은지;compare models', dataclean: '데이터가 지저분해;형식 맞추기', excelwork: '엑셀로 만들어 줘;엑셀 정리;성적표;clean up a spreadsheet', macro: '엑셀 함수;엑셀에서 자동으로;IF 함수;excel function', reviewmine: '리뷰 모아서 분석;리뷰 요약;고객이 뭘 싫어하는지',
  phish: '이 문자 사기야;택배 문자;모르는 링크;스미싱;suspicious text', incident: '해킹당했어;랜섬웨어 걸렸을 때;계정이 털렸어;I got hacked', secpolicy: '보안 인증;개인정보 보호 문서', sns: '인스타에 올릴 글;가게 홍보 글;트위터', detailpage: '쇼핑몰 상품 글;제품 설명', press: '언론사에 보낼 글;기자에게', ytscript: '쇼츠 대본;영상에서 할 말', reviewreply: '별점 낮은 리뷰;배달 리뷰;리뷰에 답글;bad review', csreply: '고객에게 답장;환불 문의 답변;customer email reply', salesmail: '거래처에 제안;처음 연락하는 메일',
  contractdraft: '용역 계약;프리랜서 계약;계약서 만들기;freelance contract', legalq: '이거 불법이야;고소할 수 있어;손해배상;is it legal;can I sue', demand: '돈을 안 갚아;보증금 못 받고 있어;they owe me money', tax: '세금 얼마나;연말정산;환급;how much tax', yearend: '받을 수 있는 지원;청년 지원;출산 지원금', form: '서류 쓰는 법;신청서 채우기;how to fill out', immigration: '유학 가는 법;워킹홀리데이;해외 취업', budget: '생활비;돈 모으기;월급으로 살기;how to save money', stock: '이 회사 어때;주가 전망;삼성전자;is this stock good', house: '전세 구하기;이사 갈 집;월세;자취방;apartment for rent', car: '차 추천;첫 차;무슨 차 살까;which car', buy: '뭐가 좋아;추천 좀;노트북;핸드폰 바꾸기;이어폰;청소기;which phone;best headphones;laptop for college',
  recipe: '뭐 먹지;오늘 저녁;저녁 메뉴 고르기;남은 재료;파스타 만드는 법;what should I eat;choose dinner;how to cook', mealplan: '일주일 저녁;장보기;도시락;반찬 계획;meals for the week', workout: '살 빼는 운동;근육 키우기;달리기 연습;12주 훈련;5k;build muscle', health: '머리가 아파;검사 결과;이 약 먹어도 돼;건강검진 결과;test results mean;is it safe to take', interior: '거실 꾸미기;원룸 배치;가구 고르기;living room', repair: '물이 새;고장 났어;에어컨이 안 시원해;전등 갈기;leaking;broken appliance', baby: '아기가 안 자;아기가 울어;몇 개월 아기;baby won\'t sleep', pet: '강아지가 짖어;고양이가 안 먹어;dog barking;cat not eating', gift: '환갑 선물;졸업 선물;남자친구 선물;present ideas', decide: '할지 말지;뭐가 나아;고민이야;A냐 B냐;should I choose', careerplan: '이직할까;회사 그만둘까;전공 선택;should I quit', fashion: '뭐 입지;하객룩;what should I wear',
  flight: '비행기 싸게;호텔 예약;항공권;cheap hotel', localfood: '맛집;카페;놀러 갈 곳;where to eat', resume: 'resume for a job;career change resume;경력기술서;이력서 첨삭;이력서 써 줘;영문 CV;write my resume', interviewprep: '면접에서 뭐 물어봐;면접 답변;interview questions and answers', statement: '유학 지원 에세이;자기 진술서;SOP', subtitle: '영상 자막 한글로;자막 만들기', papertrans: '논문 한국어로 옮기기', quicktrans: '일본어로 뭐라고 해;영어로 뭐야;중국어로;in Spanish', poem: '시 한 편;생신 축하 시;랩;write a rap', shortstory: '짧은 소설;무서운 이야기;좀비', kidsbook: '잠자리 이야기;딸에게 들려줄 이야기;story for my kid', webnovel: '연재할 판타지;무협;회귀물', booksum: '책 한 권 요약;summarize a 300 page book', ytsum: '강연 영상 정리;긴 영상 요약', newssum: '기사 요약해 줘;요즘 이슈', pdf2md: 'PDF를 글자로;워드로 바꾸기;convert this file', table: '표로 만들어 줘;보기 좋게 정리;put this in a table', brainstorm: '아이디어 좀;뭐 만들지;소재 추천;give me ideas', sql: '중복된 행 찾기;테이블 합치기;find duplicate rows', port: '파이썬 3으로;자바를 코틀린으로;버전 올리기;convert Python to Rust', extension: '브라우저에 붙이는 기능;광고 차단', bot: '출석 체크 봇;알림 봇', agent: '알아서 일하는 AI;AI 비서 만들기'
};
