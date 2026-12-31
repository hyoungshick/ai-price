import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Quote, sortItems, clean, ability, NEAR } from '../web/engine.js'; import { TASKS, taskById, match, amount, digits, EXAMPLES } from '../web/tasks.js'; import { TEXT } from '../web/i18n.js'; import { Search, START } from '../web/state.js'; import { Disk, Records } from '../web/store.js'; import { Locale, readNumber } from '../web/locale.js';
const cat = JSON.parse(readFileSync(new URL('../web/catalog.json', import.meta.url))), { plans } = JSON.parse(readFileSync(new URL('../web/plans.json', import.meta.url)));
const M = Object.fromEntries(cat.models.map(m => [m.id, m]));
const q = (id, o = {}) => new Quote({ models: cat.models, plans, tpl: id, steps: taskById[id].steps, qty: taskById[id].qty, ...o });
test('비용을 손으로 셈한 값과 맞춘다', () => {
  const m = { id: 'x', svc: 'x', i: 4, o: 20, c: .2, batch: .5, long: null, ctx: 1e6, cap: { text: 9 } }, a = new Quote({ models: [m], plans: [], tpl: 'survey', steps: taskById.survey.steps, qty: 100 });
  assert.ok(Math.abs(a.parts(taskById.survey.steps[0], m).cost - 100 * (2e4 * 4 + 1500 * 20) / 1e6) < 1e-9);
  const L = { ...m, i: .1, o: .5, long: [1e5, 5, 5] }; assert.ok(Math.abs(new Quote({ models: [L], plans: [], tpl: 'x', steps: [], qty: 1 }).parts({ ...taskById.survey.steps[0], n: [1, 0], in: [2e5, 0] }, L).cost - (2e5 * .5 + 1500 * 2.5) / 1e6) < 1e-9);
  const c = new Quote({ models: [m], plans: [], tpl: 'app', steps: [], qty: 5 }), p = c.parts(taskById.app.steps[1], m); assert.ok(Math.abs(p.inputCost - 150 * 6e4 * .15 * 4 / 1e6) < 1e-9); assert.ok(Math.abs(p.cachedCost - 150 * 6e4 * .85 * .2 / 1e6) < 1e-9);
});
test('모든 작업에 추천, 최저가, 고품질이 있고 앞뒤가 맞는다', () => { for (const t of TASKS) { const l = q(t.id).list(), f = b => l.find(x => x.badges.includes(b)); for (const b of ['rec', 'low', 'top']) assert.ok(f(b), t.id + b); assert.ok(f('low').c <= f('rec').c && f('rec').c <= f('top').c && f('top').p >= f('rec').p); assert.ok(sortItems(l, 'rec')[0].badges.includes('rec')); } });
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
const rec = (o, bad, pick) => clean({ id: 'a', task: '논문 서베이 초안', tpl: 'survey', qty: 100, outcome: o, bad, cost: 4, est: 2, steps: taskById.survey.steps.map((s, i) => ({ ...s, key: i, model: pick[i], ver: M[pick[i]].ver })) }, new Set(TASKS.map(t => t.id)));
test('실패 기록은 그 단계의 모델을 밀어내고 완수 기록은 끌어올린다', () => {
  const r = q('survey').list().find(x => x.badges.includes('rec')), st = taskById.survey.steps[2], m = M[r.pick[2]], p = log => q('survey', { log }).success(st, m), n = (o, b) => Array(5).fill(rec(o, b, r.pick));
  assert.ok(p(n('fail', 2)) < p([]) && p(n('done', -1)) > p([])); assert.ok(q('survey', { log: n('done', -1) }).calib.k > 1.5);
  const cell = s => q('survey', { shared: { cells: [['survey', 'write', 7, m.id, m.ver, 20, s]], calib: [] } }).success(st, m); assert.ok(cell(0) < p([]) && cell(20) > p([]));
});
test('구독 중인 모델은 추가 비용이 없다', () => { const a = q('survey', { qty: 100, opt: { own: ['cpro'] } }); assert.equal(a.option(a.steps[1], M.opus).c, 0); assert.ok(a.option(a.steps[0], M.opus).c > 0); });
test('한국어와 영어 검색', () => {
  for (const [text, id, n] of [['논문 100편 요약해서 서베이 초안', 'survey', 100], ['웹서비스 기능 5개 개발', 'app', 5], ['문서 20쪽 번역', 'trans', 20], ['댓글 1만 건 분류', 'label', 10000], ['시험문제 20문항 출제', 'quiz', 20], ['코드 리뷰 30건', 'review', 30], ['회의록 2시간 정리', 'minutes', 2], ['논문 리뷰 3편', 'paper', 3], ['계약서 검토', 'law', 0], ['저녁 메뉴 고르기', 'general', 0], ['코드 취약점 점검 파일 200개', 'sec', 200],
    ['Survey draft from 100 papers', 'survey', 100], ['Build a web app with 5 features', 'app', 5], ['Translate 20 pages', 'trans', 20], ['Classify 10k comments', 'label', 10000], ['Write 20 exam questions', 'quiz', 20], ['fix 3 bugs', 'bug', 3], ['review 12 pull requests', 'review', 12], ['summarize 50 documents', 'docsum', 50], ['15-slide presentation', 'slides', 15], ['Audit 200 files for security vulnerabilities', 'sec', 200], ['choose dinner', 'general', 0]]) { const t = match(text).task; assert.equal(t.id, id, text); assert.equal(amount(text, t.unit), n, text); }
  assert.ok(match('논문 서베이 초안 50편', [rec('done', -1, ['opus', 'opus', 'opus', 'opus'])]).past); assert.ok(!match('논문 서베이 초안 50편', [rec('fail', 2, ['opus', 'opus', 'opus', 'opus'])]).past);
});
test('두 언어의 문구가 빠짐없이 짝을 이룬다', () => { assert.deepEqual(Object.keys(TEXT.ko).sort(), Object.keys(TEXT.en).sort()); for (const [k, v] of Object.entries(TEXT.en)) { assert.ok(k === 'other' || !/[가-힣]/.test(v), k); assert.deepEqual((v.match(/\{\w+\}/g) || []).sort(), (TEXT.ko[k].match(/\{\w+\}/g) || []).sort(), k); } for (const t of TASKS) for (const x of [t.name, ...t.steps.map(s => s.label)]) assert.ok(x[0] && x[1] && !/[가-힣]/.test(x[1])); assert.equal(EXAMPLES[0].length, EXAMPLES[1].length); });
test('목록 자료가 온전하다', () => { for (const m of cat.models) { assert.ok(m.i > 0 && m.o > 0 && m.c >= 0 && m.c <= m.i && m.batch > 0 && m.batch <= 1, m.id); for (const k of ['write', 'code']) { const a = ability(m, k); assert.ok(a > 0 && a <= 10.5, m.id); } } for (const p of plans) for (const id of p.models) assert.ok(M[id], p.id + id); assert.ok(cat.rate > 500 && cat.rate < 3000); });

const svcs = [...new Set(cat.models.map(m => m.svc))], ids = Object.keys(M), TPLS = new Set(TASKS.map(t => t.id));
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
test('안내문의 성공률 숫자가 계산과 같다', () => { const p = gap => { const m = { id: 'x', svc: 'x', i: 1, o: 1, c: 1, batch: 1, ver: '1', cap: { text: 5 + gap, webdev: 5 + gap, agent: 5 + gap } }; return Math.round(new Quote({ models: [m], plans: [], tpl: 'x', steps: [], qty: 1 }).success({ kind: 'write', d: 5 }, m) * 100); }; assert.deepEqual([p(0), p(1), p(2)], [49, 75, 90]); });
test('때와 돈을 두 언어로 적는다', () => { const ko = new Locale('ko', 1300), en = new Locale('en', 1300); assert.equal(ko.money(2), '2,600원'); assert.equal(en.money(2), '$2.00'); assert.equal(ko.ago('2026-12-31T00:00:00Z', Date.parse('2026-12-31T03:10:00Z')), '3시간 전'); assert.equal(en.short(2740000), '2.7M'); assert.equal(ko.short(2740000), '274만'); });
test('링크로 열어도 호출 수와 비용이 같다', async () => { const { calls } = await import('../web/engine.js'); for (const want of [1, 7, 77, 1001, 99999]) for (const qty of [3, 30, 77, 1000]) { const a = new Search(); a.text = 'x'; a.setTask('review', qty); a.steps[0].n = a.steps[0].n.map(v => v * want / qty); a.own = true; assert.equal(calls(a.steps[0], qty), want); const b = new Search(); b.fromHash('#' + a.toHash('list'), cat.models); assert.equal(calls(b.steps[0], b.qty), want); } });
test('분량을 자연스럽게 적는다', () => { const ko = new Locale('ko', 1300), en = new Locale('en', 1300), u = id => taskById[id].unit; assert.equal(ko.count(30, u('review')), '30건'); assert.equal(ko.count(5, u('app')), '기능 5개'); assert.equal(en.count(1, u('app')), '1 feature'); assert.equal(en.count(5, u('app')), '5 features'); });

test('기록은 저절로 지워지지 않고 가져온 수가 맞는다', async () => { const r = new Records(new Disk(area()), TPLS, ''), many = (n, k) => Array.from({ length: n }, (_, i) => one(k + i)); assert.equal(r.merge(many(600, 'a')), 600); assert.equal(r.merge(many(100, 'b')), 100); await r.add(one('c')); assert.equal(r.mine.length, 701); });
test('답을 못 받은 기록도 지울 때 서버에 알린다', async () => { const calls = []; let mode = 'lost'; const r = new Records(new Disk(area()), TPLS, 'https://x/', async (u, o = {}) => { calls.push(o.method || 'GET'); if (o.method === 'POST') { if (mode === 'lost') throw new Error('timeout'); return new Response('{}', { status: 409 }); } return new Response('{"cells":[],"calib":[]}'); }); await r.add(one('a')); await r.remove('a'); assert.ok(calls.includes('DELETE')); mode = 'no'; calls.length = 0; await r.add(one('b')); await r.remove('b'); assert.ok(!calls.includes('DELETE')); });
test('사라진 모델 자리만 비우고 나머지는 지킨다', () => { const s = new Search(); s.fromHash('#detail?q=x&t=survey&n=10&m=opus.gone.sonnet.haiku', cat.models); assert.deepEqual(s.pick, ['opus', null, 'sonnet', 'haiku']); });

test('사람들이 흔히 적는 말에서 작업과 분량을 바르게 찾는다', () => {
  const N = 0; for (const [text, id, n] of [['3만 건 리뷰 감성분석', 'label', 30000], ['상품 리뷰 분석', 'label', N], ['리뷰 1만 5천 건 분류', 'label', 15000], ['댓글 1만5천건 분류', 'label', 15000], ['1.5만 건 댓글 분류', 'label', 15000], ['고객 리뷰 요약', 'docsum', N], ['네이버 리뷰 답글', 'mail', N], ['영화 리뷰 써줘', 'blog', N], ['PPT 만들기', 'slides', N], ['PPT 20장 만들기', 'slides', 20], ['챗봇 만들기', 'chat', N], ['퀴즈 만들기', 'quiz', N], ['엑셀 함수 만들기', 'data', N], ['엑셀 정리', 'data', N],
    ['이력서 첨삭', 'proof', N], ['이력서 써줘', 'essay', N], ['자기소개서 써줘', 'essay', N], ['독후감', 'essay', N], ['논문 번역 10쪽', 'trans', 10], ['논문 교정 10쪽', 'proof', 10], ['웹사이트 번역', 'trans', N], ['특허 명세서 작성', 'report', N], ['이메일 100통 분류', 'label', 100], ['보고서 다듬기', 'proof', N], ['시장 조사 보고서 10쪽', 'report', 10], ['영수증 200장 정리', 'extract', 200], ['계약서 5부 검토', 'law', 5], ['회의록 90분', 'minutes', 2], ['회의 녹음 30분 정리', 'minutes', 1], ['책 한 권 번역', 'trans', 250], ['영상 자막 번역 30분', 'trans', 15], ['이메일 하나 써줘', 'mail', 1], ['30만 자 소설', 'story', 55], ['PDF 50장 번역', 'trans', 50], ['유튜브 영상 요약 10개', 'docsum', 10], ['블로그 글 3개', 'blog', 3], ['논문 5편 요약', 'papersum', 5], ['논문 리뷰', 'paper', N], ['자기소개서 첨삭', 'proof', N], ['논문 50편 정리', 'survey', 50], ['게시판 기능 3개', 'app', 3], ['쇼핑몰 만들기', 'app', N], ['여행 계획', 'trip', N], ['코딩 도와줘', 'app', N], ['보안 제안서 20쪽', 'report', 20], ['PDF 60장 요약', 'docsum', 4],
    ['write a research paper', 'report', N], ['summarize a 300 page book', 'docsum', 20], ['sentiment analysis of 30,000 reviews', 'label', 30000], ['make a powerpoint', 'slides', N], ['write my resume', 'essay', N], ['clean up a spreadsheet', 'data', N], ['help me code', 'app', N], ['reply to 40 emails', 'mail', 40], ['plan a trip to Japan', 'trip', N]]) { const m = match(text), t = m.task; assert.equal(t.id, id, text); assert.ok(!m.none && !m.unsupported, text); assert.equal(amount(text, t.unit), n, text + ' 분량'); }
  for (const x of ['그림 그려줘', '로고 디자인', '노래 만들기', '유튜브 영상 만들기', '음성 파일 3시간 받아쓰기', '사진 보정', 'draw a logo', 'make a song', 'transcribe audio']) assert.ok(match(x).unsupported, x); for (const x of ['ㅁㄴㅇㄹ', '세금 계산']) assert.ok(match(x).none, x);
});
test('숫자 칸은 3만, 1,200원, 2.5k 를 알아듣는다', () => { for (const [a, b] of [['3만', 30000], ['1만5천', 15000], ['1,200원', 1200], ['$2.5', 2.5], ['2.5k', 2500], ['30,000', 30000], ['x', null], ['', null]]) assert.equal(readNumber(a), b, a); assert.equal(digits('3 months'), '3 months'); const ko = new Locale('ko', 1000); assert.equal(ko.toUsd(500), .5); assert.equal(ko.fromUsd(.5), 500); });
test('분량이 많은 단계는 구독으로 권하지 않는다', () => { const a = q('label', { opt: { own: ['cpro'] } }); assert.ok(!a.steps.some(s => a.chatable(s))); const b = q('paper'); assert.ok(b.steps.every(s => b.chatable(s, 100)) && !b.steps.every(s => b.chatable(s, 5000))); });

test('어떤 조건의 주소라도 금방 계산한다', () => { const steps = Array.from({ length: 12 }, (_, i) => ({ ...taskById.survey.steps[i % 4], kind: ['write', 'code', 'review'][i % 3], d: 4 + i % 4 })), t0 = Date.now(), l = new Quote({ models: cat.models, plans, tpl: 'general', steps, qty: 1, opt: { svcs, all: true } }).list(); assert.ok(l.length); for (const x of l) assert.equal(new Set(x.pick.map(id => M[id].svc)).size, svcs.length); assert.ok(Date.now() - t0 < 1500, String(Date.now() - t0)); });
test('이상한 기록 파일이 화면을 망가뜨리지 않는다', () => { const r = new Records(new Disk(area()), TPLS, ''); for (const outcome of ['toString', 'constructor', '__proto__', null]) assert.equal(r.merge([{ ...one('a'), outcome }]), -1); assert.equal(q('survey').byId.constructor, undefined); assert.equal(taskById.constructor, undefined); });
test('모두의 통계는 정해진 무게를 넘지 못한다', () => { const st = taskById.survey.steps[2], m = M.sonnet, base = q('survey').success(st, m), cells = Array.from({ length: 200 }, (_, i) => ['survey', 'write', 6 + i % 2, 'sonnet', m.ver, 50, 0]); assert.ok(q('survey', { shared: { cells, calib: [] } }).success(st, m) > base * .3); });

test('후보 모델을 고르면 그 모델만 쓴다', () => { const pick = ['opus', 'dsflash', 'kimiflash'], l = q('survey', { opt: { models: pick } }).list(); assert.ok(l.length); for (const x of l) for (const id of x.pick) assert.ok(pick.includes(id)); });
test('첫 화면의 예시는 모두 알맞은 작업과 분량으로 이어진다', () => { const want = [['mail', 1], ['minutes', 1], ['papersum', 1], ['slides', 10], ['essay', 2], ['trip', 4], ['bug', 1]]; for (const list of EXAMPLES) list.forEach((x, i) => { const s = new Search(); s.ask(x, []); assert.deepEqual([s.tpl, s.qty], want[i], x); }); });

test('조합 방식마다 정한 만큼만 섞는다', () => { const s = new Search(); s.ask('논문 100편 요약해서 서베이 초안', []); s.filter.models = ['opus', 'sonnet', 'haiku', 'helium', 'dspro']; const run = mix => { s.filter.mix = mix; return new Quote({ models: cat.models, plans, tpl: s.tpl, steps: s.steps, qty: s.qty, opt: s.rules(cat.models) }).list(); }, svc = x => new Set(x.pick.map(id => M[id].svc)).size;
  const one = run('one'); assert.ok(one.length && one.every(x => x.one) && one.some(x => x.badges.includes('rec'))); assert.ok(run('svc').every(x => svc(x) === 1)); assert.ok(run('two').every(x => svc(x) <= 2)); assert.ok(run('every').every(x => svc(x) === 3)); assert.ok(run('any').length); assert.ok(s.mixes(cat.models).includes('every')); });

test('금액 기준은 값이 서로 다를 때만 고르게 한다', () => { const s = new Search(); s.ask('파이썬 코드 오류 고치기', []); s.look.unit = 'unit'; assert.ok(!s.units.includes('unit')); assert.equal(s.unit, 'run'); s.qty = 3; assert.equal(s.unit, 'unit'); assert.ok(s.freq > 1); });

test('구독 사용량은 같은 양을 API 로 썼을 때의 금액이다', () => { const pick = ['opus', 'haiku', 'sol', 'opus'], a = q('survey', { qty: 5, opt: { own: ['cpro'] } }), u = a.planUse(pick), api = q('survey', { qty: 5 }); assert.equal(u.length, 1); assert.equal(u[0].plan.id, 'cpro'); assert.ok(Math.abs(u[0].worth + a.total(pick).c - api.total(pick).c) < 1e-9); assert.ok(u[0].tokens > 0); assert.equal(api.planUse(pick).length, 0); });
test('단계가 하나면 조합 방식을 고르게 하지 않는다', () => { const s = new Search(); s.ask('영어 메일 답장 쓰기', []); assert.deepEqual(s.mixes(cat.models), []); s.ask('논문 리뷰', []); assert.deepEqual(s.mixes(cat.models), ['any', 'svc', 'one']); s.ask('논문 100편 요약해서 서베이 초안', []); assert.deepEqual(s.mixes(cat.models), ['any', 'two', 'svc', 'one']); s.filter.models = ['opus', 'haiku']; assert.deepEqual(s.mixes(cat.models), ['any', 'one']); });
test('구독으로 모두 추가 비용이 없어도 구독을 덜 쓰는 쪽을 앞세운다', () => {
  const own = plans.map(p => p.id), use = (a, x) => a.planUse(x.pick).reduce((s, u) => s + u.worth, 0); let split = 0;
  for (const t of TASKS) {
    const a = q(t.id, { opt: { own } }), l = a.list(), f = b => l.find(x => x.badges.includes(b)); if (!l.length || l.some(x => x.badges.length && x.c > 0)) continue;
    assert.ok(use(a, f('low')) <= use(a, f('rec')) + 1e-12 && use(a, f('rec')) <= use(a, f('top')) + 1e-12, t.id); if (f('low') !== f('top')) split++;
    // 표시가 붙은 조합보다 앞 순서이면서 성공률도 높은 모델이 없다.
    for (const b of ['rec', 'low', 'top']) assert.ok(!l.some(x => x.u < f(b).u - 1e-15 && x.p > f(b).p + 1e-9), t.id + b);
  }
  assert.ok(split > 10);
});
test('구독이 없으면 순서를 정하는 값은 실제 비용과 같다', () => { for (const x of q('survey').list()) assert.equal(x.u, x.c); });

test('추천, 품질 우선, 가성비가 화면에 적은 기준 그대로다', () => {
  const pct = x => Math.round(x.p * 100), v = x => x.u / x.p;
  for (const t of TASKS) for (const own of [[], ['cmax', 'gpro']]) for (const minP of [0, .8]) {
    const a = q(t.id, { opt: { own, max: 0 } }), l = a.list({ minP }), F = a.frontier().filter(x => x.p >= minP), f = b => l.find(x => x.badges.includes(b)), peak = Math.max(...F.map(pct)), low = l => Math.min(...l.map(v)), same = (x, y) => Math.abs(x - y) <= 1e-9 * Math.abs(y);
    assert.equal(pct(f('top')), peak, t.id); assert.ok(peak - pct(f('rec')) <= NEAR, t.id); assert.ok(same(v(f('rec')), low(F.filter(x => peak - pct(x) <= NEAR))), t.id); assert.ok(same(v(f('low')), low(F.filter(x => x.p >= .5))), t.id);
    const s = sortItems(l, 'rec'), rest = s.filter(x => !x.badges.length), band = x => Math.max(0, Math.ceil((peak - pct(x)) / NEAR) - 1); assert.ok(s[0].badges.includes('rec')); assert.ok(rest.every((x, i) => !i || band(rest[i - 1]) <= band(x)), t.id);
  }
});
test('처음 조건은 조합 제한 없음, 성공률 80% 이상이고 모든 작업에 결과가 있다', () => { assert.equal(START.mix, 'any'); assert.equal(START.minP, 80); for (const t of TASKS) assert.ok(q(t.id, { opt: { max: 0 } }).list({ minP: .8 }).length, t.id); });
