import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Quote, sortItems, clean, ability, curve, floor, take, isMedia, sound, EDIT, FIT, NEAR, WORTH, BADGES, MEDIA, FORMULA } from '../web/engine.js'; import { TASKS, CORE, PRESETS, minutesOf, taskById, match, amount, digits, EXAMPLES, familyOf } from '../web/tasks.js'; import { Judge, pieces } from '../web/classify.js'; import { MODEL } from '../web/model.js'; import { TEXT } from '../web/i18n.js'; import { ALSO, SAYS } from '../web/presets.js'; import { Search, START } from '../web/state.js'; import { Disk, Records } from '../web/store.js'; import { Locale, readNumber } from '../web/locale.js';
const cat = JSON.parse(readFileSync(new URL('../web/catalog.json', import.meta.url))), { plans } = JSON.parse(readFileSync(new URL('../web/plans.json', import.meta.url)));
const M = Object.fromEntries(cat.models.map(m => [m.id, m]));
const q = (id, o = {}) => new Quote({ models: cat.models, plans, tpl: id, steps: taskById[id].steps, qty: taskById[id].qty, minutes: minutesOf(taskById[id], o.qty || taskById[id].qty), each: taskById[id].each, ...o });
test('비용을 손으로 셈한 값과 맞춘다', () => {
  const m = { id: 'x', svc: 'x', i: 4, o: 20, c: .2, batch: .5, long: null, ctx: 1e6, cap: { text: 9 } }, a = new Quote({ models: [m], plans: [], tpl: 'survey', steps: taskById.survey.steps, qty: 100 });
  assert.ok(Math.abs(a.parts(taskById.survey.steps[0], m).cost - 100 * (2e4 * 4 + 1500 * 20) / 1e6) < 1e-9);
  const L = { ...m, i: .1, o: .5, long: [1e5, 5, 5] }; assert.ok(Math.abs(new Quote({ models: [L], plans: [], tpl: 'x', steps: [], qty: 1 }).parts({ ...taskById.survey.steps[0], n: [1, 0], in: [2e5, 0] }, L).cost - (2e5 * .5 + 1500 * 2.5) / 1e6) < 1e-9);
  const c = new Quote({ models: [m], plans: [], tpl: 'app', steps: [], qty: 5 }), p = c.parts(taskById.app.steps[1], m, true); assert.ok(Math.abs(p.inputCost - 150 * 6e4 * .03 * 4 / 1e6) < 1e-9); assert.ok(Math.abs(p.cachedCost - 150 * 6e4 * .97 * .2 / 1e6) < 1e-9);
  // 이어지는 코딩 단계: 호출 150번이면 캐시로 읽는 몫이 한도 97%까지 오르고 추론은 1/sqrt(150)로 준다. 호출 10번이면 적어 둔 85% 그대로다. 대화나 따로 읽는 단계는 그대로 둔다.
  assert.ok(Math.abs(p.reasoning - 150 * taskById.app.steps[1].out * 3 / Math.sqrt(150)) < 1e-6);
  const b = new Quote({ models: [m], plans: [], tpl: 'bug', steps: [], qty: 1 }), f = b.parts(taskById.bug.steps[0], m, true); assert.ok(Math.abs(f.cached / (f.cached + f.input) - .85) < 1e-9); assert.ok(Math.abs(f.reasoning - 10 * 800 * 3 / Math.sqrt(10)) < 1e-6);
  const e = b.parts(taskById.explain.steps[0], m); assert.ok(Math.abs(e.cached / (e.cached + e.input) - taskById.explain.steps[0].cache) < 1e-9); assert.equal(b.loop(taskById.research.steps[0], 30), 1);
});
test('모든 작업에 추천, 품질 우선, 가성비가 있고 추천이 맨 앞에 온다', () => { for (const t of CORE) { const l = q(t.id).list(), f = b => l.find(x => x.badges.includes(b)); for (const b of BADGES) assert.ok(f(b), t.id + b); assert.ok(sortItems(l, 'rec')[0].badges.includes('rec')); } });
test('고른 조합보다 싸고 나은 조합이 없다', () => { const a = q('sec', { opt: { max: 0 } }); let F = [{ c: 0, p: 1 }]; for (const st of a.steps) F = F.flatMap(f => a.models.map(m => { const o = a.option(st, m); return { c: f.c + o.c, p: f.p * o.p }; })); for (const x of a.list().filter(x => x.badges.length)) assert.ok(!F.some(f => f.c < x.c - 1e-9 && f.p >= x.p)); });
test('고른 서비스만 쓰고, 모두 쓰기도 지킨다', () => {
  const svcs = ['claude', 'deepseek'], set = x => new Set(x.pick.map(id => M[id].svc)); for (const x of q('survey', { opt: { svcs } }).list()) for (const s of set(x)) assert.ok(svcs.includes(s));
  const all = q('survey', { opt: { svcs, all: true } }).list(); assert.ok(all.length); for (const x of all) assert.equal(set(x).size, 2);
  assert.equal(q('blog', { opt: { svcs: ['claude', 'deepseek', 'glm'], all: true } }).list().length, 0);
});
test('서비스 수 한도 안에서 가장 나은 조합을 고른다', () => {
  for (const max of [1, 2]) { const a = q('sec', { opt: { max } }); let F = [{ c: 0, p: 1, s: [] }]; for (const st of a.steps) F = F.flatMap(f => a.models.map(m => { const o = a.option(st, m); return { c: f.c + o.c, p: f.p * o.p, s: [...new Set([...f.s, m.svc])] }; }).filter(x => x.s.length <= max)); for (const x of a.list()) { assert.ok(new Set(x.pick.map(id => M[id].svc)).size <= max); if (x.badges.length) assert.ok(!F.some(f => f.c < x.c - 1e-9 && f.p >= x.p)); } }
  const t0 = Date.now(); q('app').list(); assert.ok(Date.now() - t0 < 400);
});
const rec = (o, bad, pick) => clean({ id: 'a', task: '논문 서베이 초안', tpl: 'survey', qty: 100, outcome: o, bad, cost: 4, est: 2, v: FORMULA, steps: taskById.survey.steps.map((s, i) => ({ ...s, key: i, model: pick[i], ver: M[pick[i]].ver })) }, new Set(TASKS.map(t => t.id)));
test('실패 기록은 그 단계의 모델을 밀어내고 완수 기록은 끌어올린다', () => {
  const r = q('survey').list().find(x => x.badges.includes('rec')), st = taskById.survey.steps[2], m = M[r.pick[2]], p = log => q('survey', { log }).success(st, m), n = (o, b) => Array(5).fill(rec(o, b, r.pick));
  assert.ok(p(n('fail', 2)) < p([]) && p(n('done', -1)) > p([])); assert.ok(q('survey', { log: n('done', -1) }).calib.k > 1.5);
  const cell = s => q('survey', { shared: { cells: [['survey', 'write', 7, m.id, m.ver, 20, s]], calib: [] } }).success(st, m); assert.ok(cell(0) < p([]) && cell(20) > p([]));
});
test('구독 중인 모델은 추가 비용이 없다', () => { const a = q('survey', { qty: 100, opt: { own: ['cpro'] } }); assert.equal(a.option(a.steps[1], M.opus).c, 0); assert.ok(a.option(a.steps[0], M.opus).c > 0); });
test('한국어와 영어 검색', () => {
  for (const [text, id, n] of [['논문 100편 요약해서 서베이 초안', 'survey', 100], ['웹서비스 기능 5개 개발', 'app', 5], ['문서 20쪽 번역', 'trans', 20], ['댓글 1만 건 분류', 'label', 10000], ['시험문제 20문항 출제', 'quiz', 20], ['코드 리뷰 30건', 'review', 30], ['회의록 2시간 정리', 'minutes', 2], ['논문 리뷰 3편', 'paper', 3], ['계약서 검토', 'law', 0], ['저녁 메뉴 고르기', 'recipe', 0], ['코드 취약점 점검 파일 200개', 'sec', 200],
    ['Survey draft from 100 papers', 'survey', 100], ['Build a web app with 5 features', 'app', 5], ['Translate 20 pages', 'trans', 20], ['Classify 10k comments', 'label', 10000], ['Write 20 exam questions', 'quiz', 20], ['fix 3 bugs', 'bug', 3], ['review 12 pull requests', 'review', 12], ['summarize 50 documents', 'docsum', 50], ['15-slide presentation', 'slides', 15], ['Audit 200 files for security vulnerabilities', 'sec', 200], ['choose dinner', 'recipe', 0]]) { const t = match(text).task; assert.equal(t.id, id, text); assert.equal(amount(text, t.unit), n, text); }
  assert.ok(match('논문 서베이 초안 50편', [rec('done', -1, ['opus', 'opus', 'opus', 'opus'])]).past); assert.ok(!match('논문 서베이 초안 50편', [rec('fail', 2, ['opus', 'opus', 'opus', 'opus'])]).past);
});
test('두 언어의 문구가 빠짐없이 짝을 이룬다', () => { assert.deepEqual(Object.keys(TEXT.ko).sort(), Object.keys(TEXT.en).sort()); for (const [k, v] of Object.entries(TEXT.en)) { assert.ok(k === 'other' || !/[가-힣]/.test(v), k); assert.deepEqual((v.match(/\{\w+\}/g) || []).sort(), (TEXT.ko[k].match(/\{\w+\}/g) || []).sort(), k); } for (const t of TASKS) for (const x of [t.name, ...t.steps.map(s => s.label)]) assert.ok(x[0] && x[1] && !/[가-힣]/.test(x[1])); assert.equal(EXAMPLES[0].length, EXAMPLES[1].length); });
test('목록 자료가 온전하다', () => { assert.ok(sound(cat)); assert.ok(!sound({ ...cat, models: cat.models.map(m => (m.media ? { ...m, u: 0 } : m)) })); assert.ok(!sound({ ...cat, models: cat.models.filter(m => m.media) })); for (const m of cat.models.filter(m => m.media)) { assert.ok(MEDIA.includes(m.media) && m.u > 0 && m.u < 5, m.id); assert.ok(take(m, m.media) > .05 && take(m, m.media) <= .95, m.id); } for (const k of MEDIA) assert.ok(cat.models.filter(m => m.media === k).length >= 2, k); for (const m of cat.models.filter(m => !m.media)) { assert.ok(m.i > 0 && m.o > 0 && m.c >= 0 && m.c <= m.i && m.batch > 0 && m.batch <= 1, m.id); for (const k of ['write', 'code']) { const a = ability(m, k); assert.ok(a > 0 && a <= 10.5, m.id); } } for (const p of plans) for (const id of p.models) assert.ok(M[id], p.id + id); assert.ok(cat.rate > 500 && cat.rate < 3000); });

const svcs = [...new Set(cat.models.filter(m => !m.media).map(m => m.svc))], ids = Object.keys(M), TPLS = new Set(TASKS.map(t => t.id));
test('주소에 담은 상태가 그대로 돌아온다', () => {
  const a = new Search(); a.ask('논문 40편 요약해서 "서베이" & 초안?', []); a.freq = 3; a.look = { tab: 'plan', sort: 'top', unit: 'tokens' }; a.filter = { models: ['opus', 'haiku', 'dspro'], mix: 'every', minP: 70, maxC: 12.5 }; a.steps[0].name = '내 <단계>'; a.steps[0].in = [1234.5, 7]; a.own = true; a.pick = ['opus', 'dsflash', 'sonnet', 'haiku'];
  const b = new Search(); assert.equal(b.fromHash('#' + a.toHash('detail'), cat.models), 'detail'); for (const k of ['text', 'tpl', 'qty', 'freq', 'pick', 'filter', 'look']) assert.deepEqual(b[k], a[k], k); assert.deepEqual(b.steps.map(s => [s.name, s.kind, s.d, s.n, s.in, s.out]), a.steps.map(s => [s.name, s.kind, s.d, s.n, s.in, s.out])); assert.equal(b.toHash('detail'), a.toHash('detail'));
  for (const bad of ['#list?t=nope', '#detail', '#list?t=survey&n=abc&e=[[&m=opus&k=x.constructor&max=9&p=33', '#list?t=survey&e=[null]', '#zzz', '#list?t=__proto__', '#detail?t=survey&n=-5&m=constructor.a.b.c']) { const c = new Search(); c.fromHash(bad, cat.models); assert.ok(c.qty >= 1 && c.steps.length && c.filter.models === null, bad); }
});
const area = (m = new Map(), full = false) => ({ m, getItem: k => m.get(k) ?? null, setItem: (k, v) => { if (area.full) throw new Error('full'); m.set(k, v); } }), one = id => ({ ...rec('done', -1, ['opus', 'opus', 'opus', 'opus']), id, at: Date.now() });
test('두 탭이 번갈아 저장해도 기록을 잃지 않는다', async () => { const m = new Map(), a = new Records(new Disk(area(m)), TPLS, ''), b = new Records(new Disk(area(m)), TPLS, ''); await a.add(one('a')); await b.add(one('b')); await a.add(one('c')); assert.equal(new Records(new Disk(area(m)), TPLS, '').mine.length, 3); });
test('저장에 실패하면 실패했다고 알린다', async () => { const r = new Records(new Disk(null), TPLS, ''); assert.deepEqual(await r.add(one('a')), { local: false, sent: false }); await assert.rejects(r.remove('a')); });
test('통계 서버가 끊겨도 기록은 브라우저에 남는다', async () => { const r = new Records(new Disk(area()), TPLS, 'https://x/', async () => { throw new Error('off'); }); await r.load(); assert.deepEqual(await r.add(one('a')), { local: true, sent: false }); assert.equal(r.mine.length, 1); });
test('가져온 기록은 한 번만 더하고 이상한 파일은 거절한다', () => { const r = new Records(new Disk(area()), TPLS, ''); assert.equal(r.merge([one('a'), one('a'), one('b'), { x: 1 }]), 2); assert.equal(r.merge([one('a')]), 0); assert.equal(r.merge('x'), -1); assert.equal(r.merge([{}]), -1); });
test('안내문의 숫자가 계산과 같다', () => {
  const at7h = half => Math.round(100 / (1 + (420 / half) ** (FIT.slope / Math.LN2))), n = START.minP;
  for (const T of [TEXT.ko, TEXT.en]) { assert.ok(T.gFact4.includes(at7h(103) + '%') && T.gFact4.includes(at7h(396) + '%')); assert.ok(T.gPick2.includes(n + '%')); }
});
test('때와 돈을 두 언어로 적는다', () => { const ko = new Locale('ko', 1300), en = new Locale('en', 1300); assert.equal(ko.money(2), '2,600원'); assert.equal(en.money(2), '$2.00'); assert.equal(ko.ago('2026-12-31T00:00:00Z', Date.parse('2026-12-31T03:10:00Z')), '3시간 전'); assert.equal(en.short(2740000), '2.7M'); assert.equal(ko.short(2740000), '274만'); });
test('링크로 열어도 호출 수와 비용이 같다', async () => { const { calls } = await import('../web/engine.js'); for (const want of [1, 7, 77, 1001, 99999]) for (const qty of [3, 30, 77, 1000]) { const a = new Search(); a.text = 'x'; a.setTask('review', qty); a.steps[0].n = a.steps[0].n.map(v => v * want / qty); a.own = true; assert.equal(calls(a.steps[0], qty), want); const b = new Search(); b.fromHash('#' + a.toHash('list'), cat.models); assert.equal(calls(b.steps[0], b.qty), want); } });
test('분량을 자연스럽게 적는다', () => { const ko = new Locale('ko', 1300), en = new Locale('en', 1300), u = id => taskById[id].unit; assert.equal(ko.count(30, u('review')), '30건'); assert.equal(ko.count(5, u('app')), '기능 5개'); assert.equal(en.count(1, u('app')), '1 feature'); assert.equal(en.count(5, u('app')), '5 features'); });

test('기록은 저절로 지워지지 않고 가져온 수가 맞는다', async () => { const r = new Records(new Disk(area()), TPLS, ''), many = (n, k) => Array.from({ length: n }, (_, i) => one(k + i)); assert.equal(r.merge(many(600, 'a')), 600); assert.equal(r.merge(many(100, 'b')), 100); await r.add(one('c')); assert.equal(r.mine.length, 701); });
test('답을 못 받은 기록도 지울 때 서버에 알린다', async () => { const calls = []; let mode = 'lost'; const r = new Records(new Disk(area()), TPLS, 'https://x/', async (u, o = {}) => { calls.push(o.method || 'GET'); if (o.method === 'POST') { if (mode === 'lost') throw new Error('timeout'); return new Response('{}', { status: 409 }); } return new Response('{"cells":[],"calib":[]}'); }); await r.add(one('a')); await r.remove('a'); assert.ok(calls.includes('DELETE')); mode = 'no'; calls.length = 0; await r.add(one('b')); await r.remove('b'); assert.ok(!calls.includes('DELETE')); });
test('사라진 모델 자리만 비우고 나머지는 지킨다', () => { const s = new Search(); s.fromHash('#detail?q=x&t=survey&n=10&m=opus.gone.sonnet.haiku', cat.models); assert.deepEqual(s.pick, ['opus', null, 'sonnet', 'haiku']); });

test('사람들이 흔히 적는 말에서 작업과 분량을 바르게 찾는다', () => {
  const N = 0; for (const [text, id, n] of [['3만 건 리뷰 감성분석', 'reviewmine', 30000], ['상품 리뷰 분석', 'reviewmine', 0], ['리뷰 1만 5천 건 분류', 'label', 15000], ['댓글 1만5천건 분류', 'label', 15000], ['1.5만 건 댓글 분류', 'label', 15000], ['고객 리뷰 요약', 'reviewmine', 0], ['네이버 리뷰 답글', 'reviewreply', 0], ['영화 리뷰 써줘', 'bookreview', 0], ['PPT 만들기', 'slides', N], ['PPT 20장 만들기', 'slides', 20], ['챗봇 만들기', 'chat', N], ['퀴즈 만들기', 'quiz', N], ['엑셀 함수 만들기', 'macro', 0], ['엑셀 정리', 'excelwork', 0],
    ['이력서 첨삭', 'resume', 0], ['이력서 써줘', 'resume', 0], ['자기소개서 써줘', 'essay', N], ['독후감', 'bookreview', 0], ['논문 번역 10쪽', 'papertrans', 10], ['논문 교정 10쪽', 'polishpaper', 10], ['웹사이트 번역', 'webtrans', N], ['특허 명세서 작성', 'patent', 0], ['이메일 100통 분류', 'inbox', 100], ['보고서 다듬기', 'proof', N], ['시장 조사 보고서 10쪽', 'research', 0], ['영수증 200장 정리', 'extract', 200], ['계약서 5부 검토', 'law', 5], ['회의록 90분', 'minutes', 2], ['회의 녹음 30분 정리', 'minutes', 1], ['책 한 권 번역', 'noveltrans', 250], ['영상 자막 번역 30분', 'subtitle', 1], ['이메일 하나 써줘', 'mail', 1], ['30만 자 소설', 'story', 55], ['PDF 50장 번역', 'trans', 50], ['유튜브 영상 요약 10개', 'ytsum', 10], ['블로그 글 3개', 'blog', 3], ['논문 5편 요약', 'papersum', 5], ['논문 리뷰', 'paper', N], ['자기소개서 첨삭', 'essay', 0], ['논문 50편 정리', 'survey', 50], ['게시판 기능 3개', 'app', 3], ['쇼핑몰 만들기', 'shop', 0], ['여행 계획', 'trip', N], ['코딩 도와줘', 'app', N], ['보안 제안서 20쪽', 'report', 20], ['PDF 60장 요약', 'docsum', 4],
    ['write a research paper', 'manuscript', 0], ['summarize a 300 page book', 'booksum', 0], ['sentiment analysis of 30,000 reviews', 'label', 30000], ['make a powerpoint', 'slides', N], ['write my resume', 'resume', 0], ['clean up a spreadsheet', 'excelwork', 0], ['help me code', 'app', N], ['reply to 40 emails', 'mail', 40], ['plan a trip to Japan', 'tripabroad', 0]]) { const m = match(text), t = m.task; assert.equal(t.id, id, text); assert.ok(!m.none, text); assert.equal(amount(text, t.unit), n, text + ' 분량'); }
  for (const [x, id, n] of [['그림 그려줘', 'image', 0], ['로고 디자인', 'logo', 0], ['로고 시안 3개', 'logo', 3], ['노래 만들기', 'song', 0], ['유튜브 영상 만들기', 'shorts', 0], ['음성 파일 3시간 받아쓰기', 'transcribe', 180], ['사진 보정', 'photoedit', 0], ['애니메이션 제작', 'animation', 0], ['1분 애니메이션 만들기', 'animation', 60], ['draw a logo', 'logo', 0], ['make a song', 'song', 0], ['transcribe audio', 'transcribe', 0]]) { const m = match(x); assert.equal(m.task.id, id, x); assert.ok(!m.none, x); assert.equal(amount(x, m.task.unit), n, x + ' 분량'); } for (const x of ['ㅁㄴㅇㄹ', 'qwerty zxcv']) assert.ok(match(x).none, x);
});
test('숫자 칸은 3만, 1,200원, 2.5k 를 알아듣는다', () => { for (const [a, b] of [['3만', 30000], ['1만5천', 15000], ['1,200원', 1200], ['$2.5', 2.5], ['2.5k', 2500], ['30,000', 30000], ['x', null], ['', null]]) assert.equal(readNumber(a), b, a); assert.equal(digits('3 months'), '3 months'); const ko = new Locale('ko', 1000); assert.equal(ko.toUsd(500), .5); assert.equal(ko.fromUsd(.5), 500); });
test('분량이 많은 단계는 구독으로 권하지 않는다', () => { const a = q('label', { opt: { own: ['cpro'] } }); assert.ok(!a.steps.some(s => a.chatable(s))); const b = q('paper'); assert.ok(b.steps.every(s => b.chatable(s, 100)) && !b.steps.every(s => b.chatable(s, 5000))); });

test('준비된 작업은 화면에서 고를 수 있는 어떤 조건에서도 0.1초보다 훨씬 빨리 찾고 계산한다', async () => {
  const { MIXES } = await import('../web/state.js'), { readFileSync } = await import('node:fs'), own = plans.map(p => p.id), some = cat.models.filter((_, i) => i % 3 === 0).map(m => m.id); let slow = 0, at = '';
  // 같은 기계에서 브라우저는 이보다 몇 배 느리고 휴대폰은 더 느리므로, 여기서는 한도를 0.1초의 4분의 1로 잡는다. 지금 가장 느린 것이 6ms 안팎이다.
  for (let pass = 0; pass < 2; pass++) for (const t of TASKS) { const s = new Search(); s.setTask(t.id); for (const mix of Object.keys(MIXES)) for (const o of [[], own]) for (const models of [null, some]) { s.filter.mix = mix; s.filter.models = models; const t0 = performance.now();
    new Quote({ models: cat.models, plans, tpl: s.tpl, steps: s.steps, qty: s.qty, minutes: s.minutes, each: s.task.each, edits: s.edits, opt: { ...s.rules(cat.models), own: o } }).near({ minP: .7 }); const d = performance.now() - t0; if (pass && d > slow) { slow = d; at = `${t.id} ${mix}`; } } }
  assert.ok(slow < 25, `${at} ${slow.toFixed(1)}ms`);
  const qs = readFileSync(new URL('./queries.txt', import.meta.url), 'utf8').trim().split('\n').filter(x => x[0] !== '#' && x.includes('|')).map(x => x.split('|')[0]); let find = 0;
  for (let pass = 0; pass < 2; pass++) for (const q of qs) { const t0 = performance.now(); match(q + (pass ? ' ' : '')); const d = performance.now() - t0; if (pass) find = Math.max(find, d); }
  assert.ok(find < 25, `찾기 ${find.toFixed(1)}ms`);
});
test('고유 명사를 일반 명사로 바꿔 읽고, 뜻이 여럿인 말은 건드리지 않는다', async () => {
  const { NAMES, mentions, generalize } = await import('../web/names.js'), { readFileSync } = await import('node:fs');
  assert.equal(generalize('삼성전자 주가 분석해줘'), '기업 주가 분석해줘'); assert.equal(generalize('해리 포터의 줄거리'), '작품의 줄거리'); assert.equal(generalize('Write a Harry Potter fanfic'), 'Write a fiction fanfic'); assert.equal(generalize('How do I install Node.js on Ubuntu?'), 'How do I install software on software?');
  for (const x of ['고양이 키우는 법', '세부 일정 짜줘', '대전 게임 만들기', '그와 달리 나는', 'react to the news', 'a medium sized dog', '브런치 메뉴 추천', '고객 페르소나 만들기', 'express my thanks', '원피스 코디 추천']) assert.equal(generalize(x), x, x);
  assert.equal(generalize('삼성전자 주가', n => n === '삼성전자'), '삼성전자 주가'); assert.deepEqual(mentions('c++랑 next.js 비교').map(m => m.name), ['c++', 'next.js']); assert.equal(generalize('유튜브에서 본 영상'), '유튜브에서 본 영상');
  const kinds = NAMES.trim().split('\n').map(l => l.split('|')), seen = new Set(); for (const [id, ko, en, names] of kinds) { assert.equal(!!ko, !!en, id); for (const n of names.split(';')) { assert.ok(n && n === n.toLowerCase().trim() && !seen.has(n), `${id} ${n}`); seen.add(n); } }
  for (const [x, id] of [['팔란티어 실적 조사', 'stock'], ['엔비디아 주가 분석', 'stock'], ['스타듀밸리 공략 알려줘', 'gameguide'], ['이순신에 대해 알려줘', 'history']]) assert.equal(match(x).task.id, id, x);
  // 일반 명사가 든 문장의 그 말을 같은 종류의 이름으로 바꿔도 같은 작업을 찾는다. 바꾸기 전에는 모두 맞던 문장들이고, 이름을 읽지 않던 때에는 63%였다.
  const base = readFileSync(new URL('./queries.txt', import.meta.url), 'utf8').trim().split('\n').filter(x => x[0] !== '#' && x.includes('|')).map(x => x.split('|')).map(([q, a]) => [q, a.split(',')]); for (const t of TASKS) if (!t.generic && !t.media) for (const p of [t.name[0], t.name[1], ...(t.more || [])]) base.push([p, [t.id]]);
  let seed = 7, n = 0, ok = 0; const rnd = k => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % k;
  for (const [q, ids] of base) for (const [, ko, en, names] of kinds) { if (!ko) continue; const han = /[가-힣]/.test(q), G = han ? ko : en, re = han ? new RegExp(`(^|\\s)${G}(?=[을를은는이가의에로와과도만]?(\\s|$))`) : new RegExp(`\\b${G}\\b`, 'i'); if (!re.test(q) || !ids.includes(match(q).task.id)) continue;
    const pool = names.split(';').filter(x => /[가-힣]/.test(x) === han); for (let i = 0; i < 3; i++) { const v = q.replace(re, (m, a) => (han ? a || '' : '') + pool[rnd(pool.length)]); n++; ok += ids.includes(match(v).task.id); } }
  assert.ok(n > 200 && ok / n >= .75, `${ok}/${n}`);
});
test('어떤 조건의 주소라도 금방 계산한다', () => { const steps = Array.from({ length: 12 }, (_, i) => ({ ...taskById.survey.steps[i % 4], kind: ['write', 'code', 'review'][i % 3], d: 4 + i % 4 })), t0 = Date.now(), l = new Quote({ models: cat.models, plans, tpl: 'general', steps, qty: 1, opt: { svcs, all: true } }).list(); assert.ok(l.length); for (const x of l) assert.equal(new Set(x.pick.map(id => M[id].svc)).size, svcs.length); assert.ok(Date.now() - t0 < 600, String(Date.now() - t0)); });
test('이상한 기록 파일이 화면을 망가뜨리지 않는다', () => { const r = new Records(new Disk(area()), TPLS, ''); for (const outcome of ['toString', 'constructor', '__proto__', null]) assert.equal(r.merge([{ ...one('a'), outcome }]), -1); assert.equal(q('survey').byId.constructor, undefined); assert.equal(taskById.constructor, undefined); });
test('모두의 통계는 정해진 무게를 넘지 못한다', () => { const st = taskById.survey.steps[2], m = M.sonnet, base = q('survey').success(st, m), cells = Array.from({ length: 200 }, (_, i) => ['survey', 'write', 6 + i % 2, 'sonnet', m.ver, 50, 0]); assert.ok(q('survey', { shared: { cells, calib: [] } }).success(st, m) > base * .3); });

test('후보 모델을 고르면 그 모델만 쓴다', () => { const pick = ['opus', 'dsflash', 'kimiflash'], l = q('survey', { opt: { models: pick } }).list(); assert.ok(l.length); for (const x of l) for (const id of x.pick) assert.ok(pick.includes(id)); });
test('첫 화면의 예시는 모두 알맞은 작업과 분량으로 이어진다', () => { const want = [['mail', 1], ['minutes', 1], ['trip', 4], ['paper', 1], ['survey', 30], ['course', 15], ['app', 8], ['game', 20], ['advideo', 30]]; for (const list of EXAMPLES) list.forEach((x, i) => { const s = new Search(); s.ask(x, []); assert.deepEqual([s.tpl, s.qty], want[i], x); }); });

test('조합 방식마다 정한 만큼만 섞는다', () => { const s = new Search(); s.ask('논문 100편 요약해서 서베이 초안', []); s.filter.models = ['opus', 'sonnet', 'haiku', 'helium', 'dspro']; const run = mix => { s.filter.mix = mix; return new Quote({ models: cat.models, plans, tpl: s.tpl, steps: s.steps, qty: s.qty, opt: s.rules(cat.models) }).list(); }, svc = x => new Set(x.pick.map(id => M[id].svc)).size;
  const one = run('one'); assert.ok(one.length && one.every(x => x.one) && one.some(x => x.badges.includes('rec'))); assert.ok(run('svc').every(x => svc(x) === 1)); assert.ok(run('two').every(x => svc(x) <= 2)); assert.ok(run('every').every(x => svc(x) === 3)); assert.ok(run('any').length); assert.ok(s.mixes(cat.models).includes('every')); });

test('금액 기준은 값이 서로 다를 때만 고르게 한다', () => { const s = new Search(); s.ask('파이썬 코드 오류 고치기', []); s.look.unit = 'month'; assert.equal(s.unit, 'month'); assert.ok(s.freq > 1); s.ask('일정 관리 앱 개발', []); assert.ok(!s.units.includes('month')); assert.equal(s.unit, 'done'); });

test('구독 사용량은 같은 양을 API 로 썼을 때의 금액이다', () => { const pick = ['opus', 'haiku', 'sol', 'opus'], a = q('survey', { qty: 5, opt: { own: ['cpro'] } }), u = a.planUse([[pick, 1]]), api = q('survey', { qty: 5 }); assert.equal(u.length, 1); assert.equal(u[0].plan.id, 'cpro'); assert.ok(Math.abs(u[0].worth + a.total(pick).c - api.total(pick).c) < 1e-9); assert.ok(u[0].tokens > 0); assert.equal(api.planUse([[pick, 1]]).length, 0); });
test('단계가 하나면 조합 방식을 고르게 하지 않는다', () => { const s = new Search(); s.ask('영어 메일 답장 쓰기', []); assert.deepEqual(s.mixes(cat.models), []); s.ask('논문 리뷰', []); assert.deepEqual(s.mixes(cat.models), ['any', 'svc', 'one']); s.ask('논문 100편 요약해서 서베이 초안', []); assert.deepEqual(s.mixes(cat.models), ['any', 'two', 'svc', 'one']); s.filter.models = ['opus', 'haiku']; assert.deepEqual(s.mixes(cat.models), ['any', 'one']); });
test('구독으로 모두 추가 비용이 없어도 구독을 덜 쓰는 쪽을 앞세운다', () => {
  const own = plans.map(p => p.id); let split = 0;
  for (const t of CORE) { const a = q(t.id, { opt: { own } }), l = a.list(), f = b => l.find(x => x.badges.includes(b)); if (l.some(x => x.badges.length && x.c > 0)) continue; assert.ok(f('rec').done.u <= f('top').done.u && (!f('low') || f('low').u <= f('top').u), t.id); if (f('low') !== f('top')) split++; }
  assert.ok(split > 8);
});
test('구독이 없으면 순서를 정하는 값은 실제 비용과 같다', () => { for (const x of q('survey').list()) assert.equal(x.u, x.c); });

test('추천, 품질 우선, 가성비가 화면에 적은 기준 그대로다', () => {
  const pct = x => Math.round(x.p * 100), near = (x, y) => Math.abs(x - y) <= 1e-9 * Math.abs(y) + 1e-15;
  for (const t of CORE) for (const own of [[], ['cmax', 'gpro']]) for (const minP of [0, .7]) {
    const a = q(t.id, { opt: { own, max: 0 } }), l = a.list({ minP }), F = a.frontier().filter(x => pct(x) >= Math.round(minP * 100)), f = b => l.find(x => x.badges.includes(b)); if (!F.length) { assert.equal(l.length, 0); continue; }
    const top = f('top'), rec = f('rec'), worth = x => WORTH / 100 * Math.log10(Math.max(x.u, 1e-12)) - x.p, fair = F.filter(x => x.p >= floor(top));
    assert.equal(pct(top), Math.max(...F.map(pct)), t.id); assert.ok(near(rec.done.u, Math.min(...a.frontier().filter(x => x.p >= floor(top)).map(x => a.finish(x, top).u))), t.id); assert.ok(rec.done.u <= top.done.u + 1e-15, t.id);
    assert.ok(near(worth(f('low')), Math.min(...fair.map(worth))), t.id);
    const rest = sortItems(l, 'rec').filter(x => !x.badges.length), band = x => Math.max(0, Math.ceil((pct(top) - pct(x)) / NEAR) - 1); assert.ok(rest.every((x, i) => !i || band(rest[i - 1]) <= band(x)), t.id);
  }
});
test('한 모델이 다 하면 단계를 나누어도 일 전체의 성공률이 같다', () => { for (const t of CORE.filter(t => new Set(t.steps.map(s => s.kind === 'code')).size === 1)) for (const m of [M.opus, M.haiku]) { const a = q(t.id), same = t.steps.map(s => ({ ...s, kind: 'write' })), b = q(t.id, { steps: same }); assert.ok(Math.abs(b.total(same.map(() => m.id)).p - curve(minutesOf(t, t.qty), ability(m, 'write'), 'write')) < 1e-9, t.id); assert.ok(a.total(t.steps.map(() => m.id)).p > 0); } });
test('오래 걸리는 일일수록, 능력이 낮을수록 성공률이 낮다', () => { assert.ok(Math.abs(curve(FIT.half, FIT.skill, 'write') - .5) < 1e-9); assert.ok(curve(10, 6, 'write') > curve(100, 6, 'write') && curve(100, 8, 'code') > curve(100, 6, 'code')); });
test('완성까지 비용은 처음, 다시 하기, 고치기를 더한 값이다', () => {
  // 매체 단계는 그 단계만 다시 만든다. 그 값(retake)은 한 번 값에 (1/성공률 - 1)을 곱한 것이고, 성공률 조건은 글 단계만 본다.
  for (const id of ['logo', 'animation', 'transcribe', 'song']) { const a = q(id), l = a.near({ minP: .7 }); assert.ok(l.exact && l.items.length, id); for (const x of l.items) { const d = x.done, t = taskById[id]; assert.ok(d.retake > 0 && Math.abs(d.c - (d.first + d.retake + d.redo + d.edit)) < 1e-9 * d.c, id); assert.ok(x.q >= .7 && x.p < x.q, id); let r = 0; t.steps.forEach((st, i) => { if (isMedia(st.kind)) { const o = a.option(st, M[x.pick[i]]); assert.equal(M[x.pick[i]].media, st.kind, id); r += o.c * (1 / o.p - 1); } else assert.ok(!M[x.pick[i]].media, id); }); assert.ok(Math.abs(r - d.retake) < 1e-9 * d.c, id); } }
  assert.ok(q('song').list().every(x => !x.pick.includes('lyriaclip')) && q('bgm').list().some(x => x.pick.includes('lyriaclip')));
  for (const t of CORE) for (const edits of [0, 4]) { const a = q(t.id, { edits }), top = a.closer(); for (const x of a.list()) { const d = x.done; assert.ok(Math.abs(d.c - (d.first + d.redo + d.edit)) < 1e-9 * d.c + 1e-15, t.id); assert.equal(d.first, x.c); assert.ok(Math.abs(d.redo - (1 - x.p) / top.p * top.c) < 1e-9 * d.c + 1e-15, t.id); assert.ok(Math.abs(d.edit - (d.first + d.redo) * EDIT * edits) < 1e-9 * d.c + 1e-15, t.id); } }
  const a = q('app'), m = 10 * a.closer().c; for (const maxC of [m, m / 20, 1e-9]) for (const x of a.list({ maxC })) assert.ok(x.done.c <= maxC);
});
test('수정 요청은 일의 크기로 정하고, 고른 값은 0 도 지키며 주소에 남는다', () => { const s = new Search(), of = x => (s.ask(x, []), s.edits); assert.deepEqual([of('일정 관리 앱 개발'), of('계약서 검토'), of('영어 메일 답장 쓰기')], [4, 1, 0]); s.ask('일정 관리 앱 개발', []); s.turns = 0; const b = new Search(); b.fromHash('#' + s.toHash('list'), cat.models); assert.equal(b.edits, 0); });
test('따로 맡기는 큰 일은 하나씩 구독으로 할 수 있다고 본다', () => { const a = q('game', { opt: { own: ['cmax'] } }); assert.ok(a.steps.filter(s => s.kind === 'code').every(s => a.chatable(s))); });
test('시간을 직접 고르면 그 값으로 계산하고 주소에 남는다', () => { const s = new Search(); s.ask('계약서 검토', []); const auto = s.minutes; s.setMins(480); const b = new Search(); b.fromHash('#' + s.toHash('list'), cat.models); assert.equal(b.minutes, 480); assert.deepEqual(b.steps, s.steps); s.setTask('mail'); assert.equal(s.mins, 0); assert.ok(auto < 480); s.steps.push({ ...s.steps[0] }); s.own = true; assert.ok(Math.abs(s.minutes - 20) < 1e-9); });
test('사람이 걸리는 시간을 늘리면 시킬 양도 늘고, 되돌리면 처음과 같다', () => {
  const m = cat.models[0], cost = s => new Quote({ models: [m], plans: [], tpl: s.tpl, steps: s.steps, qty: s.qty, minutes: s.minutes, each: s.task.each }).total(s.steps.map(() => m.id)).c;
  for (const t of TASKS.filter(t => !t.media)) { const s = new Search(); s.setTask(t.id); const base = cost(s), first = JSON.stringify(s.steps), min = s.minutes; let last = 0; for (const k of [.25, .5, 1, 2, 4, 16]) { s.setMins(min * k); const c = cost(s); assert.ok(c >= last * .999, `${t.id} ${k}`); assert.equal(s.steps.length, t.steps.length); last = c; if (k === 1) assert.ok(Math.abs(c / base - 1) < 1e-9, t.id); } assert.ok(last > base * 2, t.id); s.setMins(0); assert.equal(JSON.stringify(s.steps), first); }
});
test('단계를 직접 고친 뒤에는 시간을 바꿔도 단계를 그대로 둔다', () => { const s = new Search(); s.setTask('report'); s.steps[0].out = 777; s.own = true; const was = JSON.stringify(s.steps); s.setMins(2400); s.setQty(50); assert.equal(JSON.stringify(s.steps), was); assert.equal(s.minutes, 2400); });
test('분량이 쌓이는 일은 고른 시간을 전체 시간으로 보고 분량이 바뀌면 다시 맞춘다', () => { const s = new Search(); s.setTask('trans'); const per = () => s.steps[1].in[0]; s.setMins(s.auto); const a = per(); s.setQty(s.qty * 8); assert.ok(per() < a); });
test('처음 조건은 조합 제한 없음, 성공률 70% 이상이다', () => { assert.equal(START.mix, 'any'); assert.equal(START.minP, 70); });
test('큰 일은 한 번, 작은 일은 하루 한 번으로 보고, 적은 횟수는 지킨다', () => { const s = new Search(); s.ask('2D 액션 RPG 게임 개발', []); assert.equal(s.freq, 1); s.ask('영어 메일 답장 쓰기', []); assert.equal(s.freq, 30); s.freq = 3; const b = new Search(); b.fromHash('#' + s.toHash('list'), cat.models); assert.equal(b.freq, 3); });

test('작업 사전이 온전하다', () => {
  assert.ok(TASKS.length >= 290); assert.equal(new Set(TASKS.map(t => t.id)).size, TASKS.length); for (const i of [0, 1]) assert.equal(new Set(TASKS.map(t => t.name[i])).size, TASKS.length);
  for (const id of [...Object.keys(ALSO), ...Object.keys(SAYS)]) assert.ok(taskById[id], id);
  for (const t of PRESETS) { const a = q(t.id, { opt: { max: 0 } }), l = a.list(); assert.ok(minutesOf(t, t.qty) >= 1 && l.length && BADGES.every(b => l.some(x => x.badges.includes(b))), t.id); assert.ok(l.every(x => x.c > 0 && x.c < 2000 && x.p > 0 && x.p < 1), t.id); assert.ok(t.steps.every(s => s.d >= 1 && s.d <= 7.5 && s.out > 0), t.id); }
});
test('처음 보는 말도 가까운 작업으로 잇는다', () => {
  const list = readFileSync(new URL('./queries.txt', import.meta.url), 'utf8').trim().split('\n').filter(x => x[0] !== '#').map(x => x.split('|')); let one = 0, five = 0;
  for (const [text, want] of list) { const ok = want.split(','), m = match(text); assert.ok(ok.every(id => taskById[id]), want); if (ok.includes(m.task.id)) one++; if ([m.task.id, ...m.near].some(id => ok.includes(id))) five++; }
  assert.ok(one / list.length >= .9, `첫 번째 ${one}/${list.length}`); assert.ok(five / list.length >= .95, `다섯 안 ${five}/${list.length}`);
});
test('가까운 작업이 없으면 그 갈래의 일반 작업으로 어림하고 그렇다고 알린다', () => { for (const x of ['꿀벌 여왕벌 교체 계획', 'qwerty zxcv', '쿠르릉 뷁뷁', 'ㅁㄴㅇㄹ']) { const m = match(x); assert.ok(m.none && m.task.generic, x); } const s = new Search(); s.ask('qwerty zxcv', []); assert.ok(s.none); assert.equal(s.tpl, 'g-ask'); });
test('일반 작업의 시간은 같은 갈래 작업들의 가운데 값이다', () => { const mid = a => a.sort((x, y) => x - y)[a.length >> 1]; for (const g of TASKS.filter(t => t.generic)) assert.equal(minutesOf(g, g.qty), mid(TASKS.filter(t => !t.generic && t.id !== 'general' && familyOf(t.id) === familyOf(g.id)).map(t => minutesOf(t, t.qty))), g.id); });
test('그림, 영상, 소리 작업을 알아보고, 비슷해 보이는 글 작업과 가린다', () => { const list = readFileSync(new URL('./media.txt', import.meta.url), 'utf8').trim().split('\n').map(x => x.split('|')); let ok = 0; for (const [text, want] of list) { for (const id of want.split(',')) assert.ok(taskById[id], id); if (want.split(',').includes(match(text).task.id)) ok++; } assert.ok(ok / list.length >= .9, `${ok}/${list.length}`); });
test('배운 값은 작고, 모든 작업에 갈래가 있다', () => {
  assert.equal(MODEL.w.length, MODEL.n * MODEL.families.length); assert.ok(readFileSync(new URL('../web/model.js', import.meta.url)).length < 60000); assert.equal(MODEL.rank.length, 4 + 2 * MODEL.families.length + MODEL.generic.length + 7);
  for (const t of TASKS) if (t.id !== 'general') assert.ok(MODEL.families.includes(familyOf(t.id)), t.id); for (const id of MODEL.generic) assert.ok(taskById[id], id);
  const j = new Judge(MODEL, familyOf), top = x => { const p = j.families(x); assert.ok(Math.abs(p.reduce((a, b) => a + b, 0) - 1) < 1e-9); return MODEL.families[p.indexOf(Math.max(...p))]; }; for (const [x, f] of [['블로그 글 써줘', 'WR'], ['이 문장 영어로 번역해줘', 'TR'], ['세종대왕은 언제 태어났어?', 'ANS'], ['translate this into Korean', 'TR']]) assert.equal(top(x), f, x);
  assert.deepEqual(pieces('써 주세요').filter(x => pieces('써주세요').includes(x)).length > 3, true);
});
test('사전에 없는 말은 묻는 것이 뚜렷할 때만 간단한 질문으로 본다', () => { for (const x of ['세종대왕은 언제 태어났어?', 'what is the capital of Peru?']) { const m = match(x); assert.equal(m.task.id, 'quickq', x); assert.ok(!m.none, x); } });
test('Grok 구독은 Grok 만, 코딩 구독은 코딩 단계만 추가 비용 없이 쓴다', () => { const by = id => cat.models.find(m => m.id === id), one = (own, kind, id) => q('mail', { opt: { own: [own] } }).planFor({ ...taskById.mail.steps[0], kind }, by(id))?.id;
  for (const p of ['xplus', 'supergrok']) { assert.equal(one(p, 'write', 'grok'), p); assert.equal(one(p, 'code', 'grok'), p); assert.equal(one(p, 'write', 'opus'), undefined); }
  assert.equal(one('glmlite', 'write', 'glmflash'), undefined); assert.equal(one('glmlite', 'code', 'glmflash'), 'glmlite'); });
test('모든 구독의 모델과 서비스가 후보 모델 목록에 있다', () => { for (const p of plans) assert.ok(cat.models.some(m => m.svc === p.svc), p.id); for (const p of plans) for (const id of p.models) assert.ok(cat.models.some(m => m.id === id), p.id + ' ' + id); });
test('소재보다 만들 것을 먼저 본다', () => { const list = readFileSync(new URL('./mixed.txt', import.meta.url), 'utf8').trim().split('\n').filter(x => x[0] !== '#').map(x => x.split('|')), ok = list.filter(([q, ids]) => ids.split(',').includes(match(q).task.id)).length;
  assert.ok(ok / list.length >= .85, `${ok}/${list.length}`); for (const [q, no] of [['강아지 산책 대행 앱 소개 글 쓰기', ['pet', 'app']], ['요리 레시피 공유 앱 개발', ['recipe']], ['텃밭 가꾸기 블로그 글 써줘', ['garden']]]) assert.ok(!no.includes(match(q).task.id), q);
  for (const [q, id] of [['강아지가 자꾸 짖어요', 'pet'], ['김치찌개 레시피', 'recipe'], ['운동 프로그램 짜줘', 'workout']]) assert.equal(match(q).task.id, id, q); });
test('묻는 말은 만드는 일이 아니라 답을 듣는 일로 본다', () => { const cost = id => q(id).near({ minP: .7 }).items[0].done.c;
  for (const x of ['대한민국 수도는 어디야?', '키위와 사과의 성분이 뭐야', '이 코인을 파는 사이트 주소는?', 'how many people live in Seoul?', 'what is the capital of France']) { const id = match(x).task.id; assert.ok(cost(id) < .1, x + ' ' + id); }
  for (const [x, id] of [['볼만한 영화 추천', 'media'], ['설교문 써줘', 'sermon'], ['이 단어 무슨 뜻이야', 'wordmean'], ['여자친구에게 보낼 편지', 'loveletter'], ['카페 재고 관리', 'inventory'], ['손익분기점 계산', 'finmodel']]) assert.equal(match(x).task.id, id, x);
  for (const [x, id] of [['로그인 안 되는 버그 왜 생겨?', 'bug'], ['일정 관리 앱 만들어줘', 'app']]) assert.equal(match(x).task.id, id, x); });
test('대상과 할 일을 나누고, 뜻이 여럿인 말은 둘레를 보고 정한다', () => { const id = x => match(x).task.id;
  for (const x of ['키위 사과 성분 알려줘', '사과 깎는 법', '버전이 몇이야', '전쟁의 원인은?']) assert.ok(['quickq', 'explain', 'g-ask', 'history', 'recipe'].includes(id(x)), x + ' ' + id(x));
  for (const x of ['사과문 써줘', '친구에게 보낼 사과 편지', '늦어서 사과하는 메일']) assert.equal(id(x), 'apology', x);
  assert.notEqual(id('사과 농장 홍보글'), 'apology'); assert.equal(id('신혼여행 어디로 갈까'), 'tripabroad'); assert.ok(['survey', 'papersum'].includes(id('논문 40편 요약해서 서베이 초안?'))); });

test('실측 보정값은 실측 자료에서 다시 셈한 것과 같고, 가격이 바뀌어도 달라지지 않는다', async () => {
  const { fileText } = await import('../scripts/measure.mjs'), { readFileSync } = await import('node:fs'), data = JSON.parse(readFileSync(new URL('./costs.json', import.meta.url)));
  // 실측을 옮겨 적은 날의 가격이 줄마다 적혀 있어, 지금 catalog 의 가격과 상관없이 같은 값이 나온다.
  assert.equal(fileText(data), readFileSync(new URL('../web/measured.js', import.meta.url), 'utf8'), 'node scripts/measure.mjs 를 다시 돌려야 한다');
  for (const set of data.sets) { assert.ok(taskById[set.tpl], set.tpl); for (const r of set.rows) assert.ok(r.i > 0 && r.o > 0 && r.cost > 0 && (!r.id || (r.c > 0 && 'ver' in r)), `${set.id} ${r.name}`); }
});
test('실측이 있는 작업과 모델은 실측 비용을 그대로 낸다', async () => {
  const { modelOf } = await import('../scripts/measure.mjs'), { MEASURED } = await import('../web/measured.js'), { readFileSync } = await import('node:fs'), sets = JSON.parse(readFileSync(new URL('./costs.json', import.meta.url))).sets.filter(s => !s.loose); let n = 0;
  for (const set of sets) { const t = taskById[set.tpl]; for (const r of set.rows.filter(r => r.id)) {
    const m = modelOf(r), Q = new Quote({ models: [m], plans: [], tpl: t.id, steps: t.steps, qty: t.qty, minutes: minutesOf(t, t.qty), each: t.each }), e = t.steps.reduce((a, st) => { const p = Q.parts(st, m); return [a[0] + p.cost, a[1] + p.tokens]; }, [0, 0]);
    assert.equal(Q.fit(m)[2], 'known'); assert.ok(Math.abs(e[0] / r.cost - 1) < .01, `${set.id} ${r.id} ${e[0]} ${r.cost}`); if (r.tokens) assert.ok(Math.abs(e[1] / r.tokens - 1) < .01, `${set.id} ${r.id} 토큰`); n++;
    // 판이 바뀐 모델은 잰 값이 아니므로 작업과 모델의 값으로 어림한다.
    const next = { ...m, ver: m.ver + '.1' }; assert.equal(new Quote({ models: [next], plans: [], tpl: t.id, steps: t.steps, qty: t.qty, each: t.each }).fit(next)[2], 'cell');
  } }
  assert.ok(n > 150, String(n)); assert.ok(Object.keys(MEASURED.cells).length >= 9);
});
test('실측이 있는 작업과 모델의 성공률은 잰 정답률과 같고, 다른 모델은 작업의 값만큼 옮긴다', async () => {
  const { modelOf, build } = await import('../scripts/measure.mjs'), { readFileSync } = await import('node:fs'), data = JSON.parse(readFileSync(new URL('./costs.json', import.meta.url))); let n = 0;
  for (const set of data.sets.filter(s => !s.loose)) { const t = taskById[set.tpl], mins = minutesOf(t, t.qty); for (const r of set.rows.filter(r => r.acc != null)) {
    const m = { ...modelOf(r), cap: r.cap }, Q = new Quote({ models: [m], plans: [], tpl: t.id, steps: t.steps, qty: t.qty, minutes: mins, each: t.each }), p = Q.total(t.steps.map(() => m.id)).p, want = Math.min(.99, Math.max(.02, r.acc));
    assert.ok(Math.abs(p - want) < .006, `${set.id} ${r.id} ${p} ${r.acc}`); n++;
    // 능력 점수가 나중에 바뀌어도 잰 값은 그대로다. 사람이 걸리는 시간을 늘리면 내려간다.
    const up = { ...m, cap: Object.fromEntries(Object.entries(m.cap).map(([k, v]) => [k, v + 2])) }; assert.ok(Math.abs(new Quote({ models: [up], plans: [], tpl: t.id, steps: t.steps, qty: t.qty, minutes: mins, each: t.each }).total(t.steps.map(() => m.id)).p - want) < .006);
    if (want < .98) assert.ok(new Quote({ models: [m], plans: [], tpl: t.id, steps: t.steps, qty: t.qty, minutes: mins * 4, each: t.each }).total(t.steps.map(() => m.id)).p < p);
  } }
  assert.ok(n > 140, String(n));
  // 잰 적 없는 모델: 계산식의 값에서 작업의 값만큼 옮긴다. 실측이 없는 작업은 계산식 그대로다.
  const x = { id: 'x', svc: 'x', i: 1, o: 5, c: .1, batch: 1, cap: { text: 7, webdev: 7, agent: 7 } }, of = (id, mins) => new Quote({ models: [x], plans: [], tpl: id, steps: taskById[id].steps, qty: taskById[id].qty, minutes: mins, each: taskById[id].each });
  assert.ok(of('taxres', 240).total(['x', 'x', 'x']).p < of('taxres', 240).whole(x) - .1); assert.ok(of('port', 960).lift(x) < 1); assert.equal(of('mail', 10).lift(x), 1); assert.equal(of('api', 480).lift(x), 1);
  // 다시 맞혀 본 오차: 계산식 그대로는 평균 15%p 를 넘고, 작업의 값을 쓰면 7%p 안이다. 다른 과제의 값을 옮겨 쓰는 것은 낫지 않아 쓰지 않는다.
  const B = build(data), mae = l => l.reduce((a, v) => a + Math.abs(v), 0) / l.length; assert.ok(mae(B.sraw) > .15); assert.ok(mae(B.sflat) < .07); assert.ok(mae(B.moved) > mae(B.asis) - .01);
});
test('꼭 맞는 작업이 없어 어림한 때는 예상 범위를 넓게 잡고, 시간을 고르면 줄인다', async () => {
  const { GUESS } = await import('../web/engine.js'), t = taskById['g-write'], pick = t.steps.map(() => 'sonnet'), w = guess => new Quote({ models: cat.models, plans, tpl: t.id, guess, steps: t.steps, qty: 1, minutes: 120 }).width(pick);
  assert.ok(Math.abs(w(1) - 21) < .01); assert.ok(Math.abs(w(2) - 2.7) < .01); assert.ok(w(0) < 2.5); assert.ok(GUESS[1] > GUESS[2]);
  const s = new Search(); s.ask('ㅁㄴㅇㄹ 뭔가 해줘', []); assert.ok(s.none);
});
test('실측이 없는 작업은 도구를 쓰며 이어 가는 틀일 때만 보정하고, 잰 시간 범위 밖으로 늘리지 않는다', async () => {
  const { build } = await import('../scripts/measure.mjs'), { MEASURED } = await import('../web/measured.js'), { readFileSync } = await import('node:fs'), B = build(JSON.parse(readFileSync(new URL('./costs.json', import.meta.url))));
  const m = cat.models.find(x => x.id === 'sonnet'), of = (id, minutes) => new Quote({ models: cat.models, plans, tpl: id, steps: taskById[id].steps, qty: 1, minutes }).fit(m);
  assert.equal(of('mail', 10)[2], 'none'); assert.deepEqual(of('mail', 10).slice(0, 2), [1, 1]); assert.equal(of('speech', 120)[2], 'none'); assert.equal(of('api', 480)[2], 'frame'); assert.equal(of('script', 60)[2], 'frame'); assert.equal(of('port', 960)[2], 'cell');
  assert.ok(of('api', 480)[0] > of('api', 240)[0]); assert.equal(of('api', 5000)[0], of('api', 960)[0]); assert.equal(of('api', 5)[0], of('api', 60)[0]);
  assert.equal(new Quote({ models: cat.models, plans, tpl: 'image', steps: taskById.image.steps, qty: 1 }).fit(cat.models.find(x => x.media))[2], 'none');
  // 다시 맞혀 본 오차: 실측이 있는 작업의 다른 모델은 열에 여덟이 2.5배 안, 실측이 없는 작업은 3배 안이고 보정하지 않을 때보다 낫다.
  const q80 = l => { const a = l.map(Math.abs).sort((x, y) => x - y); return Math.exp(a[Math.floor(.8 * a.length)]); };
  assert.ok(q80(B.one) < 2.5, String(q80(B.one))); assert.ok(q80(B.gone.map(g => g.e)) < 3, String(q80(B.gone.map(g => g.e)))); assert.ok(q80(B.gone.map(g => g.e)) < q80(B.plain.map(g => g.e)) / 2);
  assert.equal(MEASURED.spread.cell, +Math.log(q80(B.one)).toFixed(3));
  assert.equal(new Quote({ models: cat.models, plans, tpl: 'survey', steps: taskById.survey.steps, qty: 1 }).calib.k, 1);
});