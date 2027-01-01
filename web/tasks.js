import { GROUPS, GENERIC, ALSO, SAYS } from './presets.js';
import { Finder } from './find.js'; import { generalize } from './names.js'; import { Judge } from './classify.js'; import { MODEL } from './model.js'; import { isMedia } from './engine.js';
// 작업 템플릿과, 적은 말에서 작업과 분량을 알아내는 규칙.
const s = (ko, en, kind, d, n, i, out, cache = 0, live = 0) => ({ label: [ko, en], kind, d, n, in: i, out, cache, live });
const U = { week: ['주', 'weeks', 'week', '주차?', '-?weeks?', '주차'], day: ['일', 'days', 'day', '일', '-?days?'], paper: ['편', 'papers', 'paper', '편', 'papers?|articles?'], page: ['쪽', 'pages', 'page', '쪽|페이지|장', '-?pages?|pp'], doc: ['개', 'documents', 'document', '개|건|부|편', 'documents?|docs?|files?|reports?|videos?|articles?', '문서'], hour: ['시간', 'hours', 'hour', '시간', '-?hours?|hrs?|h'], slide: ['장', 'slides', 'slide', '장|쪽|페이지', '-?slides?|pages?'], mail: ['통', 'emails', 'email', '통|건|개', 'e-?mails?|replies'], screen: ['개', 'screens', 'screen', '화면|페이지|개', 'screens?|pages?', '화면'], feat: ['개', 'features', 'feature', '기능', 'features?', '기능'], item: ['건', 'items', 'item', '건|개|줄|장|부|통|명', '(?:items?|e-?mails?|comments?|records?|rows?|receipts?|invoices?|bugs?|issues?|prs?|pull requests?|contracts?|reviews?|tasks?)'], file: ['개', 'files', 'file', '파일', 'files?', '파일'], set: ['개', 'datasets', 'dataset', '개|건', 'datasets?|files?|csvs?', '데이터'], talk: ['건', 'chats', 'chat', '대화|건|명', 'chats?|conversations?|customers?', '대화'], ask: ['개', 'questions', 'question', '질문|건|개', 'questions?|queries', '질문'], topic: ['개', 'topics', 'topic', '주제|개', 'topics?|markets?', '주제'], post: ['편', 'posts', 'post', '편|개', 'posts?|articles?'], quiz: ['문항', 'questions', 'question', '문항|문제|개', 'questions?|problems?'], ep: ['화', 'chapters', 'chapter', '화|편|장', 'chapters?|episodes?'],
  image: ['장', 'images', 'image', '장|컷|종|매|개', 'images?|pictures?|photos?|illustrations?|panels?|icons?|logos?|thumbnails?|posters?'], sec: ['초', 'seconds', 'second', '초', '-?sec(?:ond)?s?'], min: ['분', 'minutes', 'minute', '분', '-?min(?:ute)?s?'], char: ['자', 'characters', 'character', '자|글자', 'char(?:acter)?s?'], track: ['곡', 'tracks', 'track', '곡|개', 'tracks?|songs?'] };
// 다른 단위로 적은 분량을 바꾸는 비율. 90분은 2시간, 책 한 권은 250쪽쯤으로 본다.
U.hour[6] = [['분|min(?:ute)?s?', 1 / 60]]; U.doc[6] = [['쪽|페이지|장|-?pages?', 1 / 15], ['권|books?', 17]];
U.sec[6] = [['분|min(?:ute)?s?', 60], ['시간|hours?|hrs?', 3600]]; U.min[6] = [['시간|hours?|hrs?', 60]]; U.char[6] = [['쪽|페이지|-?pages?', 1000], ['단어|words?', 6], ['분|min(?:ute)?s?', 300]];
U.page[6] = [['권|books?', 250], ['분|min(?:ute)?s?', .5], ['자|char(?:acter)?s?', 1 / 1000], ['단어|words?', 1 / 300]]; U.ep[6] = [['자|char(?:acter)?s?', 1 / 5500], ['words?', 1 / 2000]];
// 숙련된 사람이 할 때 걸리는 시간(분). [기본, 분량 하나마다]. 분량이 서로 따로인 일은 하나만 셈하고, 성공률도 하나마다의 값이다.
const TIME = { survey: [120, 40], papersum: [0, 45], paper: [0, 180], proof: [0, 10], trans: [0, 60], docsum: [0, 30], minutes: [0, 90], slides: [60, 20], report: [120, 60], essay: [60, 60], mail: [0, 10], trip: [60, 30], web: [240, 240], app: [0, 480], bug: [0, 60], review: [0, 40], sec: [120, 20], data: [0, 240], extract: [0, 3], label: [0, .3], chat: [0, 8], rag: [0, 5], research: [0, 480], blog: [0, 120], quiz: [0, 20], course: [0, 480], game: [0, 480], story: [0, 480], law: [0, 120], general: [0, 120] };
const EACH = new Set(['app', 'game', 'course', 'papersum', 'paper', 'docsum', 'mail', 'bug', 'review', 'data', 'extract', 'label', 'chat', 'rag', 'research', 'blog', 'story', 'law', 'general']);
export const minutesOf = (t, qty) => t.time[0] + t.time[1] * (t.each ? 1 : qty);
const T = (id, ko, en, unit, qty, steps) => ({ id, name: [ko, en], unit: U[unit], qty, steps, time: TIME[id], each: EACH.has(id) });
export const CORE = [
  T('survey', '논문 서베이', 'Literature survey', 'paper', 30, [s('논문별 요약', 'Summarize each paper', 'extract', 3, [0, 1], [2e4, 0], 1000), s('주제 분류', 'Group by topic', 'analyze', 5, [1, 0], [2000, 1000], 5000), s('초안 작성', 'Write the draft', 'write', 6.5, [6, 0], [1e4, 300], 4000), s('사실 확인과 검토', 'Check facts and review', 'review', 6.5, [2, 0], [3e4, 300], 3000)]),
  T('papersum', '논문 요약', 'Paper summary', 'paper', 1, [s('요약', 'Summarize', 'extract', 4, [0, 1], [25e3, 0], 1500)]),
  T('paper', '논문 리뷰', 'Paper review', 'paper', 1, [s('내용 파악', 'Read and extract', 'extract', 4, [0, 1], [25e3, 0], 2000), s('장단점 검토', 'Critical review', 'review', 7, [0, 1], [27e3, 0], 3000)]),
  T('proof', '글 다듬기', 'Proofreading', 'page', 3, [s('교정', 'Edit', 'write', 4.5, [0, 1], [1500, 0], 1200), s('앞뒤 표현 맞추기', 'Check consistency', 'review', 5.5, [1, 0], [1000, 1000], 1500)]),
  T('trans', '번역', 'Translation', 'page', 5, [s('용어 정리', 'Build glossary', 'extract', 3, [1, 0], [1000, 800], 1000), s('번역', 'Translate', 'translate', 4, [0, 1], [2500, 0], 1500), s('검수', 'Check quality', 'review', 5, [0, .5], [4000, 0], 800)]),
  T('docsum', '문서 요약', 'Document summary', 'doc', 1, [s('요약', 'Summarize', 'extract', 3, [0, 1], [1e4, 0], 900)]),
  T('minutes', '회의록 작성', 'Meeting minutes', 'hour', 1, [s('발언 정리', 'Clean up transcript', 'extract', 3, [0, 2], [8000, 0], 1500), s('결정과 할 일 정리', 'List decisions and tasks', 'write', 4.5, [1, 0], [500, 3000], 1200)]),
  T('slides', '발표자료 작성', 'Slide deck', 'slide', 10, [s('구성 잡기', 'Outline', 'analyze', 6, [1, 0], [15e3, 0], 2000), s('슬라이드 작성', 'Write slides', 'write', 5, [0, 1], [4000, 0], 900), s('검토', 'Review', 'review', 5.5, [1, 0], [2000, 900], 1500)]),
  T('report', '보고서와 제안서', 'Report or proposal', 'page', 5, [s('자료 정리', 'Gather material', 'extract', 3.5, [5, 0], [15e3, 0], 1500), s('목차와 논리 구성', 'Structure the argument', 'analyze', 6.5, [1, 0], [1e4, 0], 2000), s('본문 작성', 'Write', 'write', 5.5, [0, 1], [1e4, 0], 1200), s('검토', 'Review', 'review', 6, [1, 0], [3000, 1200], 2000)]),
  T('essay', '자기소개서와 글쓰기', 'Essay or resume', 'page', 2, [s('구상', 'Plan', 'analyze', 5, [1, 0], [3000, 0], 800), s('글쓰기', 'Write', 'write', 5, [0, 1], [3000, 0], 1200), s('다듬기', 'Polish', 'review', 5, [1, 0], [1000, 1000], 1200)]),
  T('mail', '이메일 쓰기', 'Email', 'mail', 1, [s('메일 쓰기', 'Write the email', 'write', 3.5, [0, 1], [1500, 0], 350)]),
  T('trip', '여행 계획', 'Trip planning', 'day', 3, [s('일정 짜기', 'Plan the days', 'analyze', 4.5, [1, 0], [2000, 300], 2500)]),
  T('web', '웹사이트 제작', 'Website', 'screen', 5, [s('구성과 디자인', 'Plan and design', 'analyze', 6.5, [1, 0], [5000, 0], 4000), s('화면 구현', 'Build pages', 'code', 5.5, [0, 8], [3e4, 0], 800, .8, 1), s('확인과 수정', 'Test and fix', 'code', 5.5, [0, 4], [35e3, 0], 600, .8, 1)]),
  T('app', '앱과 웹 서비스 개발', 'App development', 'feat', 8, [s('설계', 'Design', 'analyze', 7, [3, 0], [2e4, 0], 5000), s('구현', 'Implement', 'code', 6.5, [0, 30], [6e4, 0], 800, .85, 1), s('테스트 작성과 실행', 'Write and run tests', 'code', 5, [0, 10], [5e4, 0], 600, .85, 1), s('코드 검토', 'Review code', 'review', 7, [0, 1], [4e4, 0], 3000)]),
  T('game', '게임 개발', 'Game development', 'feat', 20, [s('기획과 설계', 'Game and system design', 'analyze', 6.5, [2, .3], [3e4, 0], 5000), s('구현', 'Implement', 'code', 6.5, [0, 40], [8e4, 0], 800, .9, 1), s('해 보며 고치기', 'Playtest and fix', 'code', 6, [0, 25], [8e4, 0], 600, .9, 1), s('코드 정리와 검토', 'Refactor and review', 'review', 6, [0, 1], [6e4, 0], 3000)]),
  T('course', '강의자료 제작', 'Course materials', 'week', 15, [s('주차별 구성', 'Plan the weeks', 'analyze', 6, [1, .2], [2e4, 0], 3000), s('슬라이드 작성', 'Write slides', 'write', 5.5, [0, 30], [6000, 0], 900), s('예제와 실습 만들기', 'Create examples and exercises', 'write', 6, [0, 4], [1e4, 0], 2000), s('내용 검토', 'Check content', 'review', 6, [0, 2], [3e4, 0], 2000)]),
  T('bug', '버그 수정', 'Bug fixing', 'item', 1, [s('원인 찾기', 'Find the cause', 'code', 6.5, [0, 10], [4e4, 0], 800, .85, 1), s('수정', 'Fix', 'code', 5.5, [0, 6], [45e3, 0], 1000, .85, 1), s('고친 뒤 다시 확인', 'Check the fix', 'code', 4, [0, 3], [4e4, 0], 600, .85, 1)]),
  T('review', '코드 리뷰', 'Code review', 'item', 1, [s('변경 요약', 'Summarize changes', 'extract', 3, [0, 1], [8000, 0], 500), s('문제 찾기', 'Find problems', 'review', 6.5, [0, 1], [25e3, 0], 1500)]),
  T('sec', '코드 취약점 점검', 'Code security audit', 'file', 20, [s('의심 파일 고르기', 'Pick suspicious files', 'classify', 4, [0, 1], [5000, 0], 200), s('정밀 분석', 'Analyze in depth', 'review', 7.5, [0, .2], [2e4, 0], 2500), s('보고서 작성', 'Write report', 'write', 5, [1, 0], [3000, 300], 3000)]),
  T('data', '데이터 분석', 'Data analysis', 'set', 1, [s('자료 이해와 계획', 'Understand and plan', 'analyze', 6, [0, 1], [15e3, 0], 2000), s('분석 코드 작성과 실행', 'Write and run code', 'code', 5.5, [0, 12], [25e3, 0], 800, .8, 1), s('해석', 'Interpret', 'write', 6, [0, 1], [15e3, 0], 2000)]),
  T('extract', '문서에서 정보 추출', 'Data extraction', 'item', 50, [s('항목 추출', 'Extract fields', 'extract', 2.5, [0, 1], [3000, 0], 300), s('일부만 골라 확인', 'Check samples', 'review', 4.5, [0, .05], [3500, 0], 300)]),
  T('label', '분류와 라벨링', 'Classification and labeling', 'item', 500, [s('1차 분류', 'First pass', 'classify', 2, [0, 1], [600, 0], 20), s('애매한 것 다시 분류', 'Recheck unclear ones', 'classify', 5, [0, .1], [900, 0], 150)]),
  T('chat', '고객 상담 챗봇', 'Customer support chatbot', 'talk', 1000, [s('질문 종류 파악', 'Detect intent', 'classify', 1.5, [0, 1], [600, 0], 30, 0, 1), s('답변', 'Answer', 'write', 4, [0, 5], [4000, 0], 250, .7, 1)]),
  T('rag', '사내 문서 질의응답', 'Q&A over documents', 'ask', 1000, [s('질문 다듬기', 'Rewrite question', 'classify', 1.5, [0, 1], [300, 0], 60, 0, 1), s('답변 생성', 'Generate answer', 'write', 4.5, [0, 1], [6000, 0], 400, 0, 1)]),
  T('research', '시장과 기술 조사', 'Market or tech research', 'topic', 1, [s('자료 읽고 뽑아내기', 'Read and extract', 'extract', 3, [0, 30], [1e4, 0], 600), s('비교와 분석', 'Compare and analyze', 'analyze', 6.5, [0, 2], [25e3, 0], 3000), s('보고서 작성', 'Write report', 'write', 5.5, [0, 1], [2e4, 0], 4000)]),
  T('blog', '블로그와 홍보글', 'Blog and marketing copy', 'post', 1, [s('구상', 'Plan', 'analyze', 4.5, [0, 1], [2000, 0], 600), s('글쓰기', 'Write', 'write', 4.5, [0, 1], [3000, 0], 1500)]),
  T('quiz', '시험문제 출제', 'Exam questions', 'quiz', 10, [s('문제 출제', 'Write questions', 'write', 6, [0, 1], [3000, 0], 500), s('풀어 보고 정답 확인', 'Verify answers', 'review', 6.5, [0, 1], [1000, 0], 700)]),
  T('story', '소설과 시나리오', 'Fiction and scripts', 'ep', 1, [s('줄거리 설계', 'Plot', 'analyze', 6.5, [1, 0], [5000, 0], 3000), s('본문 쓰기', 'Write', 'write', 6, [0, 3], [12e3, 0], 2500), s('앞뒤가 맞는지 확인', 'Check continuity', 'review', 6, [0, 1], [2e4, 0], 1000)]),
  T('law', '계약서 검토', 'Contract review', 'item', 1, [s('조항 정리', 'List clauses', 'extract', 3.5, [0, 1], [15e3, 0], 2000), s('위험 조항 검토', 'Review risks', 'review', 7.5, [0, 1], [18e3, 0], 3000)]),
  T('general', '일반 작업', 'General task', 'item', 1, [s('계획', 'Plan', 'analyze', 5.5, [1, 0], [3000, 0], 800), s('실행', 'Do', 'write', 5, [0, 3], [5000, 0], 1500), s('검토', 'Review', 'review', 5.5, [0, 1], [6000, 0], 800)])
];
// 작업 사전의 단계 틀. 작은 글 하나, 긴 글, 분석, 비평, 요약, 추출, 분류, 번역, 코드, 고치기, 데이터, 계획, 묻고 답하기, 조사.
// [기준 시간(분), 단계들]. 단계의 난이도는 가장 어려운 단계와의 차이로 적고, 실제 값은 걸리는 시간으로 정한다. once 는 분량이 늘어도 한 번 하는 단계다.
const L = { plan: ['구상', 'Plan'], write: ['쓰기', 'Write'], check: ['다듬고 확인', 'Polish and check'], read: ['내용 파악', 'Read and understand'], think: ['분석', 'Analyze'], sum: ['결과 정리', 'Write it up'], judge: ['검토', 'Review'], short: ['요약', 'Summarize'], pull: ['추출', 'Extract'], look: ['일부만 골라 확인', 'Check samples'], sort: ['분류', 'Sort'], tr: ['번역', 'Translate'], design: ['설계', 'Design'], code: ['구현', 'Implement'], test: ['해 보며 고치기', 'Test and fix'], find: ['원인 찾기', 'Find the cause'], fix: ['수정', 'Fix'], run: ['계산과 분석', 'Compute and analyze'], talk: ['묻고 답하기', 'Questions and answers'], search: ['자료 모으기', 'Gather material'],
  prompt: ['만들 것을 글로 적기', 'Write the prompt'], script: ['대본과 장면 구성', 'Script and shot list'], draw: ['그림 만들기', 'Generate images'], shoot: ['영상 만들기', 'Generate video'], voice: ['음성으로 읽기', 'Generate speech'], hear: ['받아쓰기', 'Transcribe'], tidy: ['받아쓴 글 다듬기', 'Clean up the transcript'], compose: ['음악 만들기', 'Generate music'] };
const st = (l, kind, d, n, i, out, more = {}) => ({ l, kind, d, n, i, out, ...more }), CODE = { cache: .85, live: 1 };
const FRAMES = {
  W1: [20, [st('write', 'write', 0, 1, 1500, 500)]], T1: [3, [st('tr', 'translate', 0, 1, 300, 80)]], T: [60, [st('tr', 'translate', 0, 1, 2500, 1500), st('check', 'review', -.5, 1, 4000, 800)]],
  W: [120, [st('plan', 'analyze', -.5, 1, 3000, 900, { once: 1 }), st('write', 'write', 0, 1, 4000, 2000), st('check', 'review', 0, 1, 4000, 1200, { once: 1 })]],
  A: [300, [st('read', 'extract', -2.5, 2, 12e3, 1500), st('think', 'analyze', 0, 2, 12e3, 3000), st('sum', 'write', -1, 2, 1e4, 3000)]], B: [180, [st('search', 'extract', -2.5, 12, 8000, 500), st('think', 'analyze', 0, 1, 14e3, 2500), st('sum', 'write', -1, 1, 1e4, 2000)]],
  // 공시나 보고서처럼 긴 문서를 찾아 읽는 조사. 읽는 양은 재무 분석 에이전트의 실측(질문 하나에 토큰 약 100만 개)에 맞췄다.
  BL: [180, [st('search', 'extract', -2.5, 12, 6e4, 500), st('think', 'analyze', 0, 1, 14e3, 2500), st('sum', 'write', -1, 1, 1e4, 2000)]],
  R: [60, [st('read', 'extract', -2.5, 1, 8000, 800), st('judge', 'review', 0, 1, 1e4, 1500)]], S: [40, [st('short', 'extract', 0, 1, 12e3, 900)]], E: [5, [st('pull', 'extract', 0, 1, 3000, 400), st('look', 'review', 1, .05, 3500, 300)]], L: [3, [st('sort', 'classify', 0, 1, 900, 60)]],
  P: [60, [st('plan', 'analyze', 0, 1, 2500, 1800)]], Q: [30, [st('talk', 'write', 0, 8, 2500, 350, { cache: .6, live: 1 })]],
  C1: [120, [st('code', 'code', 0, 6, 12e3, 1200, CODE), st('test', 'code', -.5, 4, 14e3, 700, CODE)]], C: [480, [st('design', 'analyze', .5, 1, 2e4, 4000), st('code', 'code', 0, 30, 5e4, 800, CODE), st('test', 'code', -.5, 14, 5e4, 600, CODE), st('judge', 'review', 0, 1, 4e4, 2500)]],
  // 매체 작업. 매체 단계의 n 은 분량 하나마다 만드는 수이고 out 은 한 번에 만드는 양(그림은 장, 영상과 받아쓰기는 초, 읽기는 글자, 음악은 곡의 길이 초)이다. 시간은 글로 하는 단계의 것이다.
  I: [10, [st('prompt', 'write', 0, 1, 800, 300), st('draw', 'image', 0, 1, 0, 1)]],
  V: [1, [st('prompt', 'write', 0, 1, 1500, 600, { once: 1 }), st('shoot', 'video', 0, 1, 0, 1)]],
  N: [1, [st('script', 'write', 0, 1, 2500, 1500, { once: 1 }), st('shoot', 'video', 0, 1, 0, 1), st('voice', 'speech', 0, 1, 0, 5)]],
  AN: [2, [st('script', 'write', 0, 1, 4000, 2500, { once: 1 }), st('draw', 'image', 0, .2, 0, 1), st('shoot', 'video', 0, 1, 0, 1), st('voice', 'speech', 0, 1, 0, 5), st('compose', 'music', 0, 1, 0, 60, { once: 1 })]],
  MV: [1, [st('script', 'write', 0, 1, 2500, 1200, { once: 1 }), st('compose', 'music', 0, 1, 0, 180, { once: 1 }), st('shoot', 'video', 0, 1, 0, 1)]],
  SP: [.01, [st('voice', 'speech', 0, 1, 0, 1)]], LI: [.5, [st('hear', 'listen', 0, 1, 0, 60)]], LC: [1, [st('hear', 'listen', 0, 1, 0, 60), st('tidy', 'extract', 0, 1, 700, 500)]],
  DUB: [2, [st('hear', 'listen', 0, 1, 0, 60), st('tr', 'translate', 0, 1, 700, 500), st('voice', 'speech', 0, 1, 0, 300)]],
  MU: [15, [st('prompt', 'write', 0, 1, 800, 400), st('compose', 'music', 0, 1, 0, 30)]], SG: [30, [st('prompt', 'write', 0, 1, 1200, 800), st('compose', 'music', 0, 1, 0, 180)]],
  F: [60, [st('find', 'code', .5, 10, 35e3, 800, CODE), st('fix', 'code', 0, 6, 4e4, 1000, CODE)]], D: [240, [st('read', 'analyze', -.5, 1, 12e3, 1500), st('run', 'code', 0, 12, 25e3, 800, CODE), st('sum', 'write', -.5, 1, 12e3, 1800)]]
};
// 분량이 쌓여 하나의 결과물이 되는 단위. 나머지는 하나씩 따로 맡긴다.
const PILE = new Set(['page', 'day', 'quiz', 'sec', 'min', 'char']);
// 틀 하나를 사람이 mins 분 걸리는 일의 단계로 만든다. 한 번에 주고받는 양은 네 배까지만 늘리고, 그보다 긴 일은 나누어 여러 번 부른다.
const SIZE = r => Math.min(4, Math.max(.3, r ** .6)), TURNS = r => Math.max(1, Math.ceil(r ** .8 / 4 - .05)), LEVEL = d => Math.min(7.5, Math.max(1, +d.toFixed(1))), tens = x => Math.round(x / 10) * 10;
const frame = (key, mins, pile) => {
  const [base, steps] = FRAMES[key], k = mins / base, top = Math.min(7.5, Math.max(1.5, 3.4 + .63 * Math.log2(mins / 10))), size = x => tens(x * SIZE(k));
  return steps.map(x => { if (isMedia(x.kind)) return s(...L[x.l], x.kind, 4, pile && x.once ? [x.n, 0] : [0, x.n], [0, 0], x.out);
    const n = x.kind === 'code' || x.n > 1 ? Math.max(1, Math.round(x.n * k ** .8)) : x.n * TURNS(k), once = pile && x.once; return s(...L[x.l], x.kind, LEVEL(top + x.d), once ? [n, 0] : [0, n], once ? [x.i, 200] : [x.kind === 'code' ? x.i : size(x.i), 0], x.kind === 'code' ? x.out : size(x.out), x.cache, x.live); });
};
export const build = (row, group) => { const [id, key, min, unit, qty, ko, en, more = ''] = row.split('|'), u = unit || 'item', pile = PILE.has(u); const steps = frame(key, +min, pile); return { ...T(id, ko, en, u, +qty || 1, steps), time: [0, +min], each: !pile, group, more: more.split(';').filter(Boolean), frame: key, media: steps.some(x => isMedia(x.kind)) }; };
// 사람이 걸리는 시간을 mins 로 고쳤을 때의 단계. 일이 길어지면 성공률만 떨어지는 것이 아니라 시킬 양도 늘어난다.
// 틀로 만든 작업은 그 시간으로 다시 만들고, 단계를 손으로 적은 작업은 틀과 같은 비율로 늘리거나 줄인다.
export const resized = (t, qty, mins) => {
  const r = mins / minutesOf(t, qty); if (!(r > 0) || Math.abs(r - 1) < .01) return t.steps; if (t.frame) return frame(t.frame, t.time[1] * r, !t.each);
  return t.steps.map(x => { const code = x.kind === 'code', k = code ? r ** .8 : TURNS(r), size = v => (code ? v : tens(v * SIZE(r))); return { ...x, d: LEVEL(x.d + .63 * Math.log2(r)), n: x.n.map(v => v * k), in: x.in.map(size), out: size(x.out) }; });
};
const rows = t => t.trim().split('\n');
export const PRESETS = GROUPS.flatMap(([ko, en, t]) => rows(t).map(x => build(x, [ko, en]))), GENERICS = rows(GENERIC).map(x => ({ ...build(x, null), generic: true }));
export const TASKS = [...CORE, ...PRESETS, ...GENERICS];
// 자주 맡기는 일부터 여러 날 걸리는 큰 일까지, 서로 다른 작업으로 하나씩. 두 언어의 순서를 맞춘다.
export const EXAMPLES = [['영어 메일 답장 쓰기', '1시간 회의 녹취록 정리', '제주도 3박 4일 여행 계획', '투고 전 논문 원고 검토', '논문 30편 서베이 초안', '한 학기 강의자료 만들기', '일정 관리 앱 개발', '2D 액션 RPG 게임 개발', '30초 홍보 영상 만들기'], ['Reply to an email', 'Notes from a 1-hour meeting', 'Plan a 4-day trip to Tokyo', 'Review my paper before submission', 'Draft a survey of 30 papers', 'Make lecture slides for a semester', 'Build a calendar app', 'Build a 2D action RPG', 'Make a 30-second promo video']];
export const taskById = Object.assign(Object.create(null), Object.fromEntries(TASKS.map(t => [t.id, t])));
const squash = t => String(t).toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
const grams = t => { t = squash(t).replace(/\d/g, ''); const g = new Set(); for (let i = 0; i < t.length - 1; i++) g.add(t.slice(i, i + 2)); return g; };
export const similar = (a, b) => { a = grams(a); b = grams(b); let n = 0; a.forEach(x => b.has(x) && n++); return a.size + b.size ? 2 * n / (a.size + b.size) : 0; };

// 1만 5천, 1.5만, 10k, 한 권을 보통 숫자로 바꾼다. 분량 칸에도 같은 규칙을 쓴다.
const MUL = { 만: 1e4, 천: 1e3, 백: 100, k: 1e3, thousand: 1e3, m: 1e6, million: 1e6 }, WORD = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 열: 10 };
export const digits = t => String(t).toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').replace(/(^|\s)(한|두|세|네|다섯|여섯|열)(?=\s*(?:개|건|편|권|통|장|부|쪽|시간|화|명)(?:$|[\s을를만의]))/g, (_, a, w) => a + WORD[w])
  .replace(/(\d+(?:\.\d+)?)\s*만\s*(\d+)\s*천/g, (_, a, b) => String(a * 1e4 + b * 1e3)).replace(/(\d+(?:\.\d+)?)\s*(만|천|백|thousand|million|[km](?![a-z가-힣]))/g, (_, a, u) => String(Math.round(a * MUL[u])));
export function amount(text, unit) {
  const single = /(^|\s)하나(\s|$)/.test(text); text = digits(text); const num = '(\\d+(?:\\.\\d+)?)', find = re => { const m = text.match(new RegExp(re)); return m ? parseFloat(m[1]) : 0; }, ko = u => find(`${num}\\s*(?:${u})`), en = u => find(`${num}\\s*(?:[a-z]+\\s+){0,2}?(?:${u})(?![a-z])`);
  let n = 0; for (const [u, k] of unit[6] || []) if (!n) n = Math.ceil(find(`${num}\\s*(?:${u})(?![a-z])`) * k - 1e-9);
  n ||= ko(unit[3]) || find(`(?:${unit[5] || unit[0]})\\s*${num}\\s*(?:개|건)`) || en(unit[4]) || find(`${num}\\s*(?:개|건)(?!월)`) || (single ? 1 : 0); return n ? Math.max(1, Math.round(n)) : 0;
}
// 위에서부터 처음 맞는 규칙을 쓴다. 무엇을 하려는지(번역, 분류)가 무엇에 대한 것인지(논문, 메일)보다 먼저다.
const RULES = [
  ['trans', /번역|영작|(영문|한글|영어|한국어|일본어|중국어)로|translat|locali[sz]/], ['label', /분류|라벨|태깅|태그|감성|감정 ?분석|스팸|classif|label|\btag|sentiment|spam/],
  ['chat', /챗봇|상담|문의 ?(응대|답변|처리)|chat ?bot|support bot|customer (support|service)/], ['rag', /질의 ?응답|문서 ?검색|사내.*(검색|질문|지식)|\brag\b|q&a|question answering|knowledge base/],
  ['course', t => /(한|\d) ?학기|주차|강좌|semester|\bcourse\b/.test(t) && /강의|수업|강좌|교안|자료|슬라이드|lecture|slides?|course|material/.test(t)],
  ['slides', /ppt|피피티|파워 ?포인트|발표|슬라이드|프레젠테이션|강의 ?자료|power ?point|\bslides?\b|-slide|\bdeck|presentation/], ['minutes', /회의|녹취|미팅|meeting|minutes of|transcript/],
  ['review', /코드 ?(리뷰|검토)|풀 ?리퀘|\bprs?\b|code review|pull requests?|review.*\bcode/], ['sec', /취약점|보안 ?(점검|진단|검사|감사)|시큐어|정적 ?분석|모의 ?해킹|vulnerab|security|\baudit|pen ?test/],
  ['bug', /버그|오류|에러|디버그|디버깅|\bbugs?\b|debug|\berrors?\b/], ['quiz', /시험|퀴즈|출제|문항|기출|\bexam|quiz|test questions/], ['essay', t => /자기 ?소개서|자소서|이력서|cover letter|resume|\bcv\b/.test(t) && !/교정|첨삭|다듬|퇴고|맞춤법|proofread|polish|\bedit\b/.test(t)], ['proof', /교정|윤문|맞춤법|첨삭|다듬|퇴고|문법|proofread|polish|grammar|\bedit\b/],
  ['extract', /추출|파싱|구조화|영수증|명함|송장|extract|\bparse|invoice|receipt|data entry/], ['survey', /서베이|문헌|관련 ?연구|선행 ?연구|\bsurvey|literature|related work|\bsok\b/], ['report', /보고서|제안서|계획서|기획서|신청서|명세서|논문 ?(쓰|써|작성|초안)|\breport|proposal|business plan|specification|(write|draft).*\bpaper/],
  ['survey', t => /논문|papers?\b/.test(t) && amount(t, U.paper) >= 20], ['paper', t => /논문|papers?\b|peer review/.test(t) && /리뷰|심사|비판|검토|평가|review|critique/.test(t)], ['papersum', /논문|papers?\b/],
  ['law', /계약|약관|법률|소송|특허|contracts?\b|\blegal|terms of|patent/], ['essay', /독후감|레포트|리포트|에세이|일기|편지|축사|\bessay/], ['data', /데이터|통계|엑셀|스프레드시트|시각화|그래프|\bcsv|excel|spreadsheet|statistic|\bdata\b|\bcharts?\b/],
  ['mail', /메일|답장|회신|답글|e-?mails?\b|\brepl(y|ies)|inbox/], ['blog', /블로그|홍보|마케팅|광고|카피|인스타|sns|뉴스레터|상품 ?설명|(리뷰|후기).*(써|쓰|작성)|\bblog|marketing|social media|\bads?\b|newsletter|product description/],
  ['docsum', /요약|summar|\btl;?dr/], ['label', /리뷰|댓글|후기|설문|reviews\b|comments\b/], ['trip', /여행|일정 ?짜|\btrip|travel|itinerary|vacation/], ['research', /조사|리서치|시장|경쟁사|트렌드|동향|비교|research|market|competitor|\btrends?\b|compare/],
  ['story', /소설|시나리오|스토리|대본|동화|웹툰|novel|\bstor(y|ies)|fiction|screenplay|\bscript/], ['web', /웹 ?사이트|홈페이지|랜딩|웹 ?페이지|website|landing|home ?page|web ?page/],
  ['game', t => /게임|플랫포머|로그라이크|\bgames?\b|\brpg\b|platformer|roguelike/.test(t) && !/리뷰|후기|추천|review/.test(t)],
  ['app', /앱|어플|웹 ?서비스|프로그램|게시판|쇼핑몰|개발|코딩|코드|구현|함수|\bapps?\b|software|program|develop|\bcod(e|ing)\b|\bapi\b/], ['docsum', /정리/]
];
const says = id => [ALSO[id], SAYS[id]].filter(Boolean).join(';').split(';').filter(Boolean);
const finder = new Finder([...CORE.filter(t => t.id !== 'general'), ...PRESETS].map(t => [t.id, [...t.name, ...(t.more || []), ...says(t.id)]]));
// 사전에 NEARBY 만큼 가까운 작업이 없고 갈래도 CLEAR 만큼 뚜렷하지 않으면, 일의 성격만으로 어림했다고 알린다. SURE 를 넘으면 다른 후보를 보여 주지 않는다.
// CLEAR: 아무 글자나 적었을 때 가장 큰 갈래 확률은 열에 아홉이 .85 아래이고, 사전에 없는 실제 질문은 열에 여덟이 그 위다.
export const NEARBY = .3, SURE = .62, CLEAR = .85;
// 반려동물, 요리, 여행처럼 소재가 곧 작업인 것들. 앱이나 글처럼 만들 것을 분명히 적었으면 소재로 쓰인 말이므로 뒤로 물린다. 글을 쓰는 일이면 앱이나 게임도 소재로 본다.
const TOPICAL = new Set([...GROUPS.filter(g => ['돈과 소비', '생활', '여행과 외출'].includes(g[0])).flatMap(g => g[2].trim().split('\n').map(l => l.split('|')[0])), 'trip', 'tax', 'yearend', 'insurance', 'immigration', 'legalq', 'storeplan']);
// 프로그램을 만들어 달라는 말과, 글이나 자료를 만들어 달라는 말
const BUILDS = [/(앱|어플|사이트|홈페이지|웹 ?페이지|프로그램|소프트웨어|시스템|서비스|쇼핑몰|챗봇|봇|게임|계산기)(을|를)? ?(만들|만드|제작|개발|구현)/, /(홈페이지|랜딩|웹 ?사이트|챗봇)/, /\b(build|develop|code|program|create|make|design)\b.*\b(app|website|site|software|chatbot|bot|system|game|calculator|shop)\b/, /\b(landing page|homepage|website|chatbot)\b/];
const WRITES = [/번역|영작|요약|블로그|이메일|메일|편지|문구|카피|대본|원고|초대장|초대 ?문자|안내문|공고|공문|보도자료|뉴스레터|사업 ?계획서|기획서|제안서|보고서|자기 ?소개서|자소서|발표|슬라이드|ppt|강의 ?(자료|안)|지도안|퀴즈|시험 ?문제|매뉴얼|데이터.*분석|(이름|제목) ?짓/, /(^|\s)글(을|\s|$)/, /\b(translat\w+|summar\w+|blog|e-?mail|letter|newsletter|slides?|presentation|quiz|essay|report|script|press release)\b|\banaly\w+\b.*\bdata\b|\bwrite an? (intro|article|post|description)/];
const BUILDERS = new Set(['app', 'web', 'game', 'mobile', 'desktop', 'frontend', 'homepage', 'shop', 'iot', 'chat']);
const YIELD = .55;
// 뜻이 여럿인 말은 둘레의 말을 보고 종류로 바꿔 놓는다.
const SENSES = [[/사과(?!문|드|하|해|의 ?(말|글|편지|메일))/g, /키위|바나나|포도|딸기|과일|과수|농장|농사|주스|파이|잼|성분|칼로리|당도|껍질|깎|먹|맛있|품종|apple/, '과일'], [/(^|\s)차(?=[를는가\s]|$)/g, /녹차|홍차|마시|우려|찻|티백|카페인/, '$1음료'], [/(^|\s)배(?=[를는가\s]|$)/g, /과일|과수|껍질|깎|즙/, '$1과일'], [/주식(?=[으은이를\s]|$)/g, /쌀|밥|빵|식단|먹|옥수수/, '곡물']];
const sense = text => SENSES.reduce((a, [w, near, kind]) => (near.test(a) ? a.replace(w, kind) : a), text);
const EXPLAIN = /설명(?!서|글|문)|개념|원리|이론|차이|비유|쉽게|이해|explain|difference|concept|theory/;
// 갈래: 분류기가 가려내는 일의 큰 종류. 작업은 저마다 한 갈래에 든다. 답을 듣는 일(ANS)과 말을 주고받는 일(TALK)은 작업을 짚어 정하고, 나머지는 작업의 틀을 따른다. 그림(IMG), 영상(VID), 소리(AUD)는 매체 작업이다.
const ANSWER = new Set('quickq explain g-ask wordmean smalltalk media kidsq install-help skincare repair baby pet counsel fortune homework langlearn health history legalq factcheck decide gameguide localfood'.split(' ')), TALKS = new Set(['roleplay', 'langtalk', 'interviewprep', 'tutor']);
const BY_FRAME = { I: 'IMG', V: 'VID', N: 'VID', AN: 'VID', MV: 'VID', SP: 'AUD', LI: 'AUD', LC: 'AUD', DUB: 'AUD', MU: 'AUD', SG: 'AUD', W1: 'WR', W: 'WR', P: 'PLAN', A: 'THINK', R: 'READ', E: 'READ', S: 'READ', L: 'READ', T: 'TR', T1: 'TR', Q: 'ANS', B: 'LOOK', BL: 'LOOK', F: 'CODE', D: 'DATA', C: 'CODE', C1: 'CODE' };
const BY_ID = { survey: 'WR', report: 'WR', papersum: 'READ', docsum: 'READ', 'g-read': 'READ', paper: 'READ', review: 'CODE', extract: 'READ', law: 'READ', proof: 'WR', quiz: 'WR', trans: 'TR', minutes: 'READ', slides: 'WR', essay: 'WR', story: 'WR', 'g-write': 'WR', mail: 'WR', trip: 'PLAN', 'g-plan': 'PLAN', web: 'CODE', app: 'CODE', game: 'CODE', 'g-code': 'CODE', course: 'WR', bug: 'CODE', sec: 'CODE', data: 'DATA', label: 'READ', chat: 'CODE', rag: 'CODE', research: 'LOOK', 'g-analyze': 'THINK', 'g-look': 'LOOK', blog: 'WR' };
export const familyOf = id => (ANSWER.has(id) ? 'ANS' : TALKS.has(id) ? 'TALK' : BY_ID[id] || BY_FRAME[taskById[id]?.frame] || '');
// 글에서 읽어 낸 신호들: 규칙에 걸린 작업과 사전에서 가까운 작업들. 무엇을 고를지는 배운 값(classify.js)이 정한다.
export function signals(text, skip = []) {
  text = sense(String(text)); const t = text.toLowerCase(), hit = RULES.find(([, r]) => (typeof r === 'function' ? r(t) : r.test(t)))?.[0], rule = skip.includes(hit) ? undefined : hit;
  const many = rule === 'survey' && amount(t, U.paper) >= 20, builds = BUILDS.some(m => m.test(t)), writes = WRITES.some(m => m.test(t));
  const back = id => ((builds || writes) && TOPICAL.has(id)) || (writes && !builds && BUILDERS.has(id)) || (id === 'papertrans' && !/논문|초록|학회|저널|paper|abstract|journal/.test(t));
  // 규칙에 걸린 작업은 조금 앞세운다.
  // 글자 수, 초, 곡처럼 분량을 적은 말은 작업을 찾는 데 쓰지 않는다. '2000자'의 '자'가 다른 낱말로 읽힌다.
  // 사전에 없는 고유 명사는 일반 명사로 바꿔 찾는다('삼성전자 주가' -> '기업 주가').
  const list = finder.find(generalize(text, n => finder.knows(n)).replace(/\d[\d,.]*\s*(?:자|글자|초|곡)(?=\s|$)/g, ' '), 16 + skip.length).filter(x => !skip.includes(x.id)).map(x => (back(x.id) ? { ...x, s: x.s * YIELD } : x)).map(x => (x.id === rule ? { ...x, s: x.s + (many ? .5 : rule === 'label' ? .15 : .04) } : x)).sort((a, b) => b.s - a.s).slice(0, 8);
  return { rule, list, backrule: !!rule && back(rule), explain: EXPLAIN.test(t) };
}
const judge = new Judge(MODEL, familyOf), ASKING = ['quickq', 'explain'], GENERAL = { ANS: 'g-ask', WR: 'g-write', READ: 'g-read', CODE: 'g-code', PLAN: 'g-plan', THINK: 'g-analyze', LOOK: 'g-look', IMG: 'image', VID: 'video' };
// 비슷한 지난 결과가 있으면 그 단계를 쓴다. 없으면 후보들에 점수를 매겨 가장 높은 작업을 고른다.
// skip: 사전에 없는 셈 칠 작업. by: 다른 값으로 만든 Judge. 둘 다 정확도를 재는 데만 쓴다(scripts/unknown.mjs, scripts/learn/check.mjs).
// 같은 글을 다시 물으면 앞의 답을 돌려준다. 화면을 그릴 때마다 가까운 작업을 다시 찾지 않게 한다.
const SEEN = new Map();
export function match(text, log = [], skip = [], by = judge) {
  if (log.length || skip.length || by !== judge) return find(text, log, skip, by); let m = SEEN.get(text); if (!m) { if (SEEN.size > 200) SEEN.clear(); SEEN.set(text, m = find(text, log, skip, by)); } return m;
}
function find(text, log, skip, by) {
  const past = log.filter(x => x.outcome !== 'fail').map(x => ({ x, s: similar(text, x.task) + (x.outcome === 'done' ? .05 : 0) })).filter(p => p.s >= .6).sort((a, b) => b.s - a.s)[0]; if (past) return { past: past.x, near: [] };
  const sig = signals(text, skip), [best] = by.rank(text, sig, skip), far = best.s < NEARBY;
  const near = id => ({ task: taskById[id], near: sig.list.map(x => x.id).filter(x => x !== id).slice(0, 4) });
  if (!far) return { ...near(best.id), sure: best.s >= SURE && sig.list[0].id === best.id };
  // 사전에 가까운 작업이 없을 때. 묻는 말이 뚜렷하면 간단한 질문(설명을 바라면 설명 듣기)으로 본다.
  const asking = ASKING.includes(best.id); if (asking && best.p >= CLEAR) return near(ASKING.filter(id => !skip.includes(id))[+sig.explain] || best.id);
  // 그 밖에는 갈래만 믿고 그 갈래의 일반 작업으로 어림한다. 잘못 짚은 작은 작업으로 계산하면 비용이 수백 배까지 어긋난다(scripts/learn/check.mjs).
  const wide = GENERAL[familyOf(best.id)]; const id = wide && !skip.includes(wide) ? wide : best.id; return { ...near(id), none: !taskById[id].media };
}
