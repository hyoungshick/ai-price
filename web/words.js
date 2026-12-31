// 작업마다 함께 나올 만한 낱말. AI 가 가진 상식을 미리 적어 둔 것으로, 처음 보는 말을 가까운 작업에 잇는 데 쓴다.
export const WORDS = `
congrats 생일 결혼 졸업 합격 승진 출산 돌 환갑 칠순 팔순 축하 새해 명절 인사 birthday graduation promotion anniversary congratulate newborn
speech 축사 연설 주례 건배 취임 퇴임 개회 폐회 추모사 송사 답사 식사 읽을 낭독 하객 toast eulogy commencement speech ceremony 칠순 환갑 팔순 잔치 한마디 사회자 멘트 mc 송별회 환송 farewell
condolence 부고 조문 장례 위로 추모 별세 조의 고인 돌아가신 funeral grief condolence loss passed
apology 사과 죄송 미안 잘못 지각 늦은 실수 반성 용서 apologize apology sorry mistake late forgive
thanks 감사 은사 스승 고마운 도움 thank grateful appreciation
decline 거절 못간다 불참 취소 사양 거부 refuse decline cancel reject
complaint 민원 항의 소음 환불 불만 신고 구청 불친절 배상 피해 주차 complaint refund noise dispute ticket unfair 분실 파손 배송 업체 고객센터 교환 지연 lost package broken delivery landlord
msgtone 말투 존댓말 반말 공손 부드럽게 정중 카톡 문자 답장 tone polite formal casual text
paraphrase 바꿔 다르게 표현 표절 유의어 rephrase reword plagiarism
humanize 티 자연스럽게 기계 번역투 어색 natural robotic
shorten 줄이기 줄여 글자 분량 압축 짧게 shorter condense limit
headline 제목 문구 슬로건 간판 현수막 카피 title slogan tagline headline 한마디 졸업앨범 급훈 좌우명 caption
naming 이름 작명 상호 브랜드 닉네임 개명 태명 name brand nickname 고양이 강아지 cat dog
column 칼럼 기고 사설 신문 잡지 오피니언 논평 column opinion magazine
interview 인터뷰 대담 취재 녹취 interviewed
news 기사 보도 취재 기자 article reporter
bookreview 독후감 서평 감상문 영화 책 리뷰 감상 book film movie review
memoir 자서전 회고 인생 부모님 할머니 할아버지 memoir autobiography
ebook 책 원고 출간 출판 전자책 챕터 집필 book publish chapter
faq 질문 답 문답 자주 faq
invite 초대 안내 공지 모임 동창회 돌잔치 청첩장 알림 가정통신문 단체 invitation notice announcement reunion 회비 걷는 총무 wedding
weekly 주간 일일 보고 팀장 진행 현황 업무일지 status weekly progress
bizplan 사업계획서 창업 예비창업 정부지원 스타트업 심사 startup business plan
pitch 투자 투자자 피치 회사소개서 시리즈 investor pitch deck funding ir 덱 스타트업
rfp 입찰 용역 나라장터 제안요청 수주 조달 bid tender procurement
rfpwrite 과업 발주 과업지시서 statement scope
manual 매뉴얼 지침 인수인계 후임 사용설명서 절차서 가이드 manual handover guide procedure 안전 수칙 사용법 설명서 작업자 절차 instructions
training 신입 교육 온보딩 직무 연수 직원 onboarding training employees staff
policy 규정 내규 취업규칙 인사 재택 휴가 policy rules handbook 안전 수칙 규칙 작업자 공장 지침 safety
jd 채용 구인 공고 모집 개발자 알바 hiring vacancy job posting
hire 지원자 이력서 서류 면접 선발 합격자 candidates applicants screening shortlist
interviewq 면접관 문항 면접 interviewer
appraisal 인사평가 자기평가 성과 고과 업적 연봉 appraisal performance self 부하 직원 평가 의견 동료평가 다면평가 employee feedback
okr 목표 지표 분기 매출 성과지표 kpi okr objectives targets quarterly
agenda 안건 회의 주제 다룰 의제 준비 agenda topics discuss
swot 강점 약점 경쟁력 기회 위협 포지셔닝 strengths weaknesses competitor
strategy 전략 신사업 진출 성장 중장기 비전 strategy growth roadmap expansion
process 절차 효율 개선 프로세스 낭비 workflow process efficiency
projplan 프로젝트 일정 마일스톤 간트 추진 project timeline milestone gantt
risk 위험 리스크 비상 안전 risk contingency hazard
negotiate 협상 깎아 인하 인상 연봉 월세 단가 흥정 negotiate raise discount haggle
expense 정산 영수증 출장비 회의비 법인카드 경비 연구비 지출 receipt expense reimbursement
quote 견적 견적서 청구서 거래명세서 세금계산서 invoice quote estimate billing 단가 업체 비교
schedule 근무표 시간표 당번 배정 편성 세션 순번 교대 roster shift timetable schedule rota 휴가 겹치지 조율 vacation shifts
event 행사 세미나 워크숍 파티 체육대회 송년회 축제 개최 기념식 event party seminar conference celebration surprise
survey-q 설문 문항 만족도 조사지 구글폼 questionnaire survey form
minutes-s 통화 카톡 메신저 슬랙 대화 단톡방 채팅 call chat messages thread slack
inbox 메일함 밀린 안읽은 받은편지함 inbox unread emails
translatebiz 공문 계약서 영문 국문 번역 official business
officialdoc 공문 협조 기안 기관 식약처 구청 시청 시행문 official ministry agency
explain 개념 원리 뜻 차이 의미 왜 쉽게 이해 설명 양자 상대성 블랙홀 인플레이션 explain meaning concept difference why quantum theory 상대성이론 비유 풀어줘 양자역학 블록체인 beginner simple recursion
homework 숙제 문제 풀이 방정식 미적분 적분 함수 확률 기하 물리 화학 답 solve equation homework calculus algebra physics chemistry 분수 초등학생 수학 딸 아들 fractions
tutor 과외 수능 선생님 개념 tutor teacher
langtalk 회화 대화 말하기 원어민 프리토킹 발음 speaking conversation pronunciation fluent
langlearn 단어 문법 토익 토플 오픽 관사 한자 독일어 프랑스어 스페인어 중국어 일본어 어휘 외우 grammar vocabulary toeic toefl ielts german french spanish japanese verbs 성조 발음 회화 불어 헷갈려 chinese pronunciation 미드 대본 쉐도잉
studyplan 공부 계획 합격 자격증 기사 수험 시험 스케줄 점수 독학 study exam pass certificate score 개월 남았어 공인중개사 공무원 토익 수능 months learn
notes 필기 교과서 단원 정리 암기 시험범위 notes textbook chapter
flashcard 암기 카드 단어 외우기 anki flashcards memorize
essaycheck 첨삭 논술 피드백 essay feedback
reporthw 과제 레포트 리포트 대학 기말 교양 assignment coursework paper
lessonplan 지도안 교안 수업 초등 중등 차시 lesson classroom teaching grade
syllabus 강의계획서 커리큘럼 교육과정 학점 syllabus curriculum
worksheet 학습지 연습문제 받아쓰기 worksheet exercises
grading 채점 답안 점수 과제 루브릭 grade grading marks papers students
recommend 추천서 제자 대학원 교수 recommendation reference letter
studentmsg 생기부 세특 학부모 상담 알림장 담임 성적 문의 parents teacher student
debate 토론 찬성 반대 논거 쟁점 debate argument pros
kidsq 아이 아들 딸 물어봐 왜 공룡 하늘 child asks dinosaur
present 발표 대본 스크립트 예상질문 청중 presentation script speech audience 원고 대사 온라인강의 talk
idea 주제 아이디어 연구 문제 박사 석사 새로운 research topic idea phd
gap 동향 한계 비교표 분류체계 기존연구 taxonomy trends limitations
proposal 연구계획서 과제 신청서 연구재단 제안서 국책 연구비 grant proposal funding fellowship
manuscript 논문 초안 저널 학회 투고 학위논문 졸업논문 manuscript journal thesis dissertation
abstract 초록 abstract
introsec 서론 결론 방법론 절 관련연구 introduction conclusion section
polishpaper 교정 윤문 영어논문 문장 다듬기 academic english editing
rebuttal 리버털 리뷰어 코멘트 답변 심사평 반박 rebuttal reviewer reviewers response 심사위원 지적 재투고
revision 리비전 수정 재투고 메이저 마이너 지적 고쳐서 심사위원 revision resubmit major minor
shortenpaper 쪽 페이지 초과 줄이기 분량 page limit cut
cameraready 카메라레디 최종본 양식 camera ready final
refs 참고문헌 인용 서지 출처 references citations bibliography bibtex
latex 레이텍 라텍 오버리프 조판 수식 latex overleaf tex 표
expdesign 실험 조건 비교군 대조군 변수 설계 평가 experiment control variables ablation baseline
userstudy 참가자 인터뷰 사용성 설문 심의 participants usability irb
coding-q 서술형 주관식 응답 질적 코딩 코드북 인터뷰 qualitative coding themes transcripts
stats 통계 유의 검정 상관 회귀 분산 spss 표본 statistics correlation regression significance 뭐써야 anova
repro 재현 구현 논문코드 결과 똑같이 베이스라인 깃허브 reproduce replicate results
proofcheck 증명 정리 보조정리 수식 유도 proof theorem lemma derivation
figure 그림 그래프 플롯 matplotlib 색 plot figure 색깔 논문그림 도식 다이어그램 예쁘게 colors diagram
reviewpaper 심사 심사평 학회 프로그램위원 저자 익명 referee review conference
readpaper 논문 이해 해설 읽기 understand paper
patent 특허 청구항 발명 출원 명세서 patent claims invention
priorart 선행기술 선행특허 prior art 침해 특허 회피 infringement 발명 이미 있는지
labreport 실험보고서 결과 화학실험 물리실험 lab report
expertop 감정 진술서 의견서 법원 재판 유사도 expert witness court opinion
script 자동 반복 일괄 파일 폴더 이름 배치 script automate rename files batch folder 연동 파일명 리사이즈 발송 resize python
macro 엑셀 매크로 함수 수식 vba 시트 excel macro formula vlookup
crawler 크롤링 긁어 수집 모으기 사이트 매물 scrape crawl scraper website prices
regex 정규식 함수 패턴 한줄 regex snippet function
sql 쿼리 디비 조인 테이블 행 sql query join rows
explaincode 코드 함수 해석 의미 무슨일 소스 code understand 옛날 파악 뭐하는 자바 legacy
refactor 리팩터링 레거시 지저분 구조 오래된 중복 refactor legacy cleanup messy
optimize 느려 느린 속도 성능 최적화 빠르게 메모리 로딩 slow speed optimize performance faster loop latency
tests 테스트 단위 커버리지 검증 unit tests testing coverage
port 변환 포팅 버전 업그레이드 옮기기 코틀린 러스트 convert port upgrade rewrite jquery react typescript kotlin migrate
api 서버 백엔드 회원가입 로그인 엔드포인트 인증 backend api login signup server 연동 캘린더 노션 슬랙 결제 자동발송 webhook 통합 integrate sync
frontend 화면 버튼 프론트엔드 리액트 반응형 색 메뉴 메인화면 button react css component screen 휴대폰 레이아웃 responsive layout mobile view
landing 랜딩 소개페이지 한페이지 landing page
homepage 홈페이지 연구실 개인 포트폴리오 lab personal website
web 웹사이트 웹페이지 사이트 홈페이지 회사 병원 학원 website webpage
shop 쇼핑몰 온라인몰 결제 장바구니 주문 스토어 store shop checkout cart ecommerce payment
mobile 안드로이드 아이폰 앱 모바일 스마트폰 android ios iphone mobile 리액트 네이티브 만보기 플러터 푸시 react native flutter
desktop 윈도우 맥 프로그램 메모장 편집기 설치형 windows desktop
app 앱 어플 서비스 예약 가계부 일정 할일 게시판 플랫폼 app booking calendar todo platform 배달 주문 웹앱
extension 크롬 브라우저 확장 광고차단 chrome browser extension ads
bot 디스코드 텔레그램 슬랙 봇 알림 출석 discord telegram bot
agent 에이전트 비서 자율 llm agent assistant autonomous
dashboard 대시보드 현황판 관리자 모니터링 dashboard admin monitoring
dbdesign 데이터베이스 스키마 테이블 erd 설계 병원 database schema tables
sysdesign 아키텍처 구조 설계 확장성 트래픽 마이크로서비스 architecture scalable microservices
spec 요구사항 기획서 기능명세 화면설계 requirements spec prd
devdoc 문서화 리드미 주석 api문서 readme documentation docs
deploy 배포 도커 도메인 호스팅 클라우드 깃허브액션 deploy docker kubernetes hosting ci 리눅스 서버 방화벽 세팅 ssl nginx linux firewall server setup
servermove 이전 이관 서버 옮기기 aws 클라우드 migrate migration move
gitfix 깃 충돌 설치 환경 패키지 머지 git merge conflict install dependency 버전 pip 꼬였어
bug 버그 오류 에러 안돼 안됨 고쳐 예외 bug error exception fix broken 깨져 설치했는데 pip 켜지지 튕겨 멈춰 작동 install failed
crash 죽어 멈춰 누수 새는 간헐적 장애 메모리 원인 crash leak freeze hang intermittent 튕김 종료 startup closes 꺼짐 켜지자마자 꺼져
embedded 아두이노 라즈베리파이 센서 펌웨어 모터 로봇 드론 arduino raspberry sensor motor robot
iot 스마트홈 조명 온도조절 홈어시스턴트 smart home lights thermostat
tradebot 자동매매 백테스트 코인 비트코인 매수 매도 trading backtest bitcoin
install-help 설치 설정 윈도우 와이파이 공유기 프린터 컴퓨터 안켜져 wifi printer router setup computer laptop
minigame 테트리스 뱀 지뢰찾기 피하기 스크래치 간단한 벽돌깨기 퍼즐 오목 tetris snake simple puzzle scratch
game 게임 rpg 액션 로그라이크 방치형 포켓몬 모험 수집형 전투 캐릭터 game roguelike idle adventure monster 농장 도트 타이쿤 던전 고도 유니티 farming pixel dungeon godot unity simulation 방탈출 escape
game3d 3d 언리얼 유니티 총 레이싱 오픈월드 배틀로얄 fps unreal unity shooter racing 좀비 서바이벌 3인칭 1인칭 슈팅 survival zombie
rtsgame 전략 디펜스 턴제 시뮬레이션 바둑 체스 건설 경영 strategy defense chess simulation tycoon
platformer 횡스크롤 플랫포머 마리오 메이플 점프 platformer mario jump scroller
multigame 온라인 멀티 대전 친구 실시간 서버 multiplayer online versus friends 온라인게임
gamedesign 기획 세계관 스테이지 레벨 규칙 design levels mechanics
gameguide 공략 보스 빌드 깨는법 엔딩 walkthrough boss build
dataclean 전처리 중복 결측 지저분 형식 정제 clean duplicates missing messy
excelwork 엑셀 표 성적표 재고 피벗 명단 spreadsheet table inventory 비교 다른부분 두파일 vlookup 함수 합치기 formula pivot
data 데이터 분석 매출 판매 통계 설문 csv data analyze sales trends 이탈 원인 고객 churn
viz 그래프 차트 시각화 인포그래픽 막대 chart graph visualize
forecast 예측 예상 수요 다음달 내년 추세 forecast predict demand 노쇼 앞으로 전망 no-show
mltrain 학습 딥러닝 파인튜닝 신경망 분류기 이미지분류 train training neural fine-tune model
mleval 벤치마크 비교실험 성능평가 정확도 benchmark evaluate accuracy
dataset 데이터셋 합성 학습용 라벨 dataset synthetic 학습시킬 질문답 말뭉치 파인튜닝용 training examples pairs
prompt 프롬프트 지시문 챗gpt 시킬 prompt instructions chatgpt
localllm 로컬 라마 올라마 내컴퓨터 오프라인 ollama llama local offline
abtest 전환율 실험 퍼널 클릭률 conversion funnel variant
reviewmine 후기 댓글 고객의견 불만 만족 주관식 응답 feedback reviews comments opinions
logs 로그 접속기록 서버로그 logs
malware 악성코드 exe 실행파일 리버싱 바이러스 수상한 샘플 malware reverse binary trojan suspicious
threat 위협모델 공격 설계검토 stride threat attack 침투 위협 시나리오
vulnreport 취약점 제보 버그바운티 cve bounty disclosure 리포트
incident 해킹 침해 랜섬웨어 유출 털렸 뚫렸 원인조사 포렌식 hacked breach ransomware incident compromised 해킹당한 원인 신고 랜섬
sec 취약점 보안점검 모의해킹 시큐어코딩 vulnerabilities audit pentest secure 침투 사내망 해킹 점검 penetration
secpolicy isms 인증 개인정보처리방침 보안정책 compliance gdpr iso
detectrule 탐지 룰 규칙 스플렁크 시그마 스노트 siem 관제 detection rule splunk snort sigma
phish 피싱 스미싱 사기 보이스피싱 택배문자 의심 scam phishing fraud spam 사기당했어 중고거래
cti 위협정보 공격그룹 해커조직 apt threat intelligence
privacy 개인정보 가명 익명화 유출 pii anonymize privacy 처리방침 동의서
sns 인스타 페이스북 스레드 해시태그 게시글 트위터 플레이스 instagram facebook tweet caption hashtag
adcopy 광고 배너 문구 클릭 검색광고 ad ads banner 이벤트 문자 단골 할인 쿠폰 손님 식당 promo coupon sms
detailpage 상세페이지 상품 스마트스토어 쿠팡 제품설명 product listing amazon 당근마켓 중고 파는글 판매글 자전거 sell marketplace
press 보도자료 언론 출시 발표 기자 press release launch media
newsletter 뉴스레터 소식지 구독자 newsletter subscribers
mktplan 마케팅 홍보 할인 프로모션 블랙프라이데이 캠페인 이벤트 marketing campaign promotion discount 식당 단골 손님 가게 빵집 bakery cafe customers 유튜브 구독자 늘리는 조회수 팔로워 subscribers followers grow
seo 검색 노출 키워드 상위 플레이스 seo keyword ranking
ytscript 유튜브 대본 쇼츠 스크립트 릴스 youtube shorts video script
persona 타깃 고객층 페르소나 여정 persona audience
salesmail 영업 제휴 콜드메일 거래처 outreach sales partnership
reviewreply 답글 별점 배민 배달 리뷰 rating reply stars
csreply 문의 고객 응대 환불 답변 inquiry support customer
storeplan 카페 식당 가게 창업 개업 상권 무인점포 치킨집 cafe restaurant shop open bakery 사업자등록
menu 메뉴 가격 신메뉴 책정 요금 pricing menu price
contractdraft 계약서 작성 근로계약 동업 용역 임대차 만들기 contract nda agreement draft freelance 쓰기
law 계약서 봐줘 독소조항 검토 약관 임대차 조항 확인 contract review clauses lease 상가 hidden fees check
legalq 법률 소송 고소 이혼 상속 합의금 교통사고 불법 벌금 과태료 판결 legal sue lawyer divorce inheritance fine lawsuit illegal 재산분할 사기당했어 위자료 신고 임금체불 fraud deposit rent increase 월급 못받았어 임금 체불 퇴직금 해고 wages unpaid fired
demand 내용증명 보증금 떼인돈 미지급 반환 임금체불 deposit owed unpaid demand 월급 떼인 못받
petition 탄원서 진술서 고소장 경위서 소장 statement petition affidavit appeal 신고 진정서 사기당했어
tax 세금 종합소득세 부가가치세 부가세 연말정산 양도세 증여세 환급 신고 홈택스 tax vat refund deduction filing 프리랜서 종소세 3.3 돌려받기 freelancer
yearend 지원금 보조금 청년 복지 바우처 수당 혜택 subsidy benefits welfare
form 신청서 서류 비자 여권 발급 양식 작성 form visa passport application 급여신청 육아휴직 신청 사업자등록 신고
insurance 보험 실비 보험금 보장 청구 insurance coverage claim premium 특약
lawsummary 판례 법령 조문 시행령 규제 case statute regulation
immigration 이민 유학 이주 영주권 워홀 해외취업 abroad immigration emigrate green
budget 가계부 생활비 월급 저축 지출 돈모으기 budget savings salary spending 절약 신용카드 카드 혜택
stock 주식 종목 주가 재무제표 삼성전자 배당 실적 상장 stock shares earnings dividend
invest 투자 etf 적금 예금 펀드 연금 isa 채권 금 invest fund savings bonds pension 연금저축 irp 주식 stocks 퇴직금 목돈 여윳돈 넣어둘까 굴리
loan 대출 금리 이자 주담대 전세대출 상환 고정 변동 mortgage loan interest fixed variable refinance
house 전세 월세 아파트 매매 청약 자취방 원룸 부동산 집구하기 apartment rent housing 가점 분양 확인할것
car 중고차 신차 전기차 리스 suv 자동차 연비 car vehicle ev hybrid
buy 노트북 핸드폰 이어폰 청소기 냉장고 카메라 모니터 의자 추천 살만한 비교 laptop phone headphones vacuum camera best buy 고르기 신용카드 혜택 가전 vs credit card which
accounting 장부 회계 결산 손익 재무 원가 bookkeeping accounting ledger profit
recipe 요리 레시피 간식 에어프라이어 두부 김치 파스타 반찬 재료 냉장고 저녁 점심 끓이 굽기 찌개 dinner cook recipe pasta soup ingredients vegetarian bake
mealplan 식단 일주일 장보기 도시락 영양 끼니 meals weekly grocery diet
workout 운동 헬스 스트레칭 홈트 근육 러닝 마라톤 스쿼트 요가 필라테스 exercise stretch gym muscle running yoga squat 허리 무릎 관절 beginners stretching
health 증상 약 혈압 두통 허리 통증 검진 영양제 병원 부작용 당뇨 감기 열 먹어도 symptoms medicine pain headache blood pressure vitamin pill side 열이 38도 응급실 아파 배가 무릎 다쳤 fever emergency doctor
interior 인테리어 거실 가구 배치 벽지 조명 소파 신혼집 커튼 furniture living room decor sofa layout
moving 이사 이삿짐 입주 전입 짐 moving boxes
cleaning 청소 정리 곰팡이 옷장 빨래 얼룩 declutter cleaning stain laundry 제거 냄새 정리정돈 mold smell bathroom
repair 고장 막혀 변기 세탁기 보일러 에어컨 수도 전등 새 수리 문고리 toilet clogged leak washing machine fix faucet 물새 막힘
wedding 결혼 준비 예식장 스드메 상견례 혼수 wedding venue bride
baby 아기 이유식 수면 기저귀 떼쓰 훈육 육아 분유 baby toddler sleep parenting feeding 돌 아이가 밥을 안먹어 잠 신생아
kidsplay 아이 놀이 주말 나들이 체험 키즈 kids activities play weekend 유치원생 비오는날 아이랑 rainy
pet 강아지 고양이 짖어 사료 산책 배변 훈련 중성화 dog cat puppy kitten train bark sit
garden 화분 식물 상추 텃밭 베란다 키우기 물주기 분갈이 다육이 토마토 plant garden tomato lettuce grow herbs 물러졌어 시들 wilting
gift 선물 집들이 어버이날 크리스마스 기념일 gift present christmas
fashion 옷 코디 입지 하객룩 소개팅 정장 신발 outfit wear dress clothes suit 복장 출근 하객 면접복장
hobby 취미 기타 피아노 배우는데 낚시 뜨개질 사진 그림 처음 hobby guitar piano knitting beginner
counsel 고민 힘들 외로 우울 헤어진 이별 연애 친구 싸웠 스트레스 짝사랑 불안 breakup lonely sad stress anxious relationship friend 속상해 상사 무시 힘들어 stressed
decide 결정 할까 말까 장단점 선택 고민 어느쪽 pros cons decide choice should 헤어질까 갈까
fortune 사주 타로 운세 mbti 심심 궁합 꿈해몽 tarot horoscope bored joke
tripabroad 유럽 일본 파리 스위스 미국 베트남 태국 오사카 도쿄 로마 해외 신혼여행 paris europe tokyo osaka rome italy london abroad 오키나와 다낭 아이슬란드 iceland japan 비자 honeymoon visa
trip 여행 제주 부산 강릉 경주 여수 국내 일정 동선 렌터카 1박 2박 trip itinerary weekend travel
biztrip 출장 학회 비즈니스 숙박 business conference trip
flight 항공권 비행기 호텔 숙소 에어비앤비 예약 flight hotel airbnb ticket 항공 신주쿠 stay
localfood 맛집 카페 데이트 놀러 갈곳 가볼 핫플 restaurant cafe places visit eat date
route 길 가는법 지하철 버스 드라이브 소요시간 directions bus subway drive 공항 빠른 교통 환승 airport fastest
essay 자소서 자기소개서 지원동기 대기업 합격 에세이 cover letter essay
resume 이력서 경력기술서 cv 학력 resume cv
interviewprep 면접 예상질문 모의면접 임원면접 interview prepare
portfolio 포트폴리오 작업물 portfolio
careerplan 이직 진로 전공 퇴사할까 커리어 적성 대학원 career major switch
linkedin 프로필 약력 자기소개 bio profile 영어로 post job news announcement
resign 퇴사 사직서 그만둔다 퇴직 resign quit notice 통보 사직
award 포상 수상 공적조서 추천 award nomination 표창
statement 학업계획서 유학 에세이 sop 대학원지원 statement purpose phd admission college 임용 지원서 연구계획
subtitle 자막 영화 드라마 영상 subtitles captions 애니
trans 번역 영어로 영문 한국어로 국문 바꾸기 translate english korean 5개국어 자막 메뉴 다국어 menu multilingual
webtrans 현지화 로컬라이징 다국어 문구 localize localization 5개국어 설명서 languages
noveltrans 소설 책 문학 번역 novel literary 웹소설 영어로
quicktrans 뭐라고 뜻 일본어로 영어로 중국어로 say mean phrase 라틴어 해석 문구 한문
poem 시 가사 삼행시 랩 헌시 poem lyrics verse rhyme 노랫말 작사 아내
shortstory 단편 괴담 콩트 좀비 귀신 short story horror
webnovel 웹소설 연재 회귀 무협 판타지 로맨스 주인공 화 serial fantasy chapter
kidsbook 동화 그림책 잠자리 딸 아들 공주 용 bedtime dragon princess fairy
screenplay 대본 드라마 영화 연극 시나리오 단편영화 뮤지컬 screenplay play film
webtoon 웹툰 만화 콘티 네컷 comic manga
story 소설 장편 이야기 줄거리 novel fiction plot
character 캐릭터 인물 설정 세계관 종족 character lore 능력 마법사 이름 직업 wizard abilities
roleplay 역할극 상황극 롤플레이 roleplay pretend
imgprompt 미드저니 그림프롬프트 midjourney
vidplan 촬영 콘티 영상기획 스토리보드 storyboard shoot
booksum 책 한권 줄거리 결말 book plot ending 읽을 가치 내용
ytsum 영상 유튜브 강연 팟캐스트 podcast video lecture episode 요점 요약 분짜리 영상내용
newssum 뉴스 소식 기사 이슈 오늘 업계 news today headlines
factcheck 사실 진짜 가짜뉴스 루머 소문 true fact rumor
quickq 몇 언제 누가 어디 how many when who where
deepsearch 심층 자료조사 해외사례 배경 background research depth
research 시장 업계 동향 산업 경쟁사 트렌드 반도체 규모 market industry trend competitors 전망 여행업 코로나 outlook
comparetech 프레임워크 솔루션 도구 도입 비교 framework tool vendor versus
pdf2md 스캔 글자로 워드로 변환 한글파일 마크다운 pdf ocr scan convert markdown word 스캔한 책 텍스트로
table 표 목록 정리 table list
checklist 체크리스트 준비물 할일 챙길 checklist
brainstorm 아이디어 소재 기획 brainstorm ideas
mindmap 목차 개요 생각정리 outline structure
history 역사 조선 고려 위인 유래 전쟁 왕 history war king empire biography 세종대왕 업적 이순신 누구 임진왜란 일어났어 원인
docsum 문서 보고서 자료 요약 핵심 document report summary
report 보고서 제안서 기획서 report proposal
slides 발표자료 ppt 피피티 슬라이드 파워포인트 slides powerpoint deck
course 학기 주차 강의자료 강좌 semester lectures course
minutes 회의록 녹취록 회의 결정사항 meeting minutes transcript
survey 서베이 문헌 선행연구 관련논문 훑어서 편 literature survey papers
papersum 논문 요약 paper summary
paper 논문 원고 검토 투고전 피드백 paper draft feedback 재투고 심사위원 지적 투고
proof 맞춤법 오타 교정 띄어쓰기 비문 proofread typos grammar spelling
mail 메일 이메일 답장 회신 email reply 편집장 커버레터 교수님 문의 요청 연장 professor extension editor inquiry asking
blog 블로그 포스팅 티스토리 후기글 blog post
quiz 시험문제 출제 퀴즈 문항 객관식 quiz questions exam
review 코드리뷰 풀리퀘스트 변경 pull request code
extract 추출 명함 영수증 항목 뽑아 extract invoices fields
label 분류 라벨 태그 감성 스팸 classify label tag sentiment
chat 챗봇 상담봇 자동응답 고객센터 chatbot support
rag 사내문서 지식베이스 문서검색 knowledge base
gamebalance 밸런스 타이쿤 난이도 재화 수치 economy tycoon
gamestory 퀘스트 세계관 대사`;
