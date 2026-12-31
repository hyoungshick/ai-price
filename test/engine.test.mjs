import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Quote, sortItems, clean, ability } from '../web/engine.js'; import { TASKS, taskById, match, amount, EXAMPLES } from '../web/tasks.js'; import { TEXT } from '../web/i18n.js';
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
test('구독 중인 모델은 추가 비용이 없다', () => { const a = q('survey', { opt: { own: ['cpro'] } }); assert.equal(a.option(a.steps[1], M.opus).c, 0); assert.ok(a.option(a.steps[0], M.opus).c > 0); });
test('한국어와 영어 검색', () => {
  for (const [text, id, n] of [['논문 100편 요약해서 서베이 초안', 'survey', 100], ['웹서비스 기능 5개 개발', 'app', 5], ['문서 20쪽 번역', 'trans', 20], ['댓글 1만 건 분류', 'label', 10000], ['시험문제 20문항 출제', 'quiz', 20], ['코드 리뷰 30건', 'review', 30], ['회의록 2시간 정리', 'minutes', 2], ['논문 리뷰 3편', 'paper', 3], ['계약서 검토', 'law', 0], ['저녁 메뉴 고르기', 'general', 0], ['코드 취약점 점검 파일 200개', 'sec', 200],
    ['Survey draft from 100 papers', 'survey', 100], ['Build a web app with 5 features', 'app', 5], ['Translate 20 pages', 'trans', 20], ['Classify 10k comments', 'label', 10000], ['Write 20 exam questions', 'quiz', 20], ['fix 3 bugs', 'bug', 3], ['review 12 pull requests', 'review', 12], ['summarize 50 documents', 'docsum', 50], ['15-slide presentation', 'slides', 15], ['Audit 200 files for security vulnerabilities', 'sec', 200], ['choose dinner', 'general', 0]]) { const t = match(text).task; assert.equal(t.id, id, text); assert.equal(amount(text, t.unit), n, text); }
  assert.ok(match('논문 서베이 초안 50편', [rec('done', -1, ['opus', 'opus', 'opus', 'opus'])]).past); assert.ok(!match('논문 서베이 초안 50편', [rec('fail', 2, ['opus', 'opus', 'opus', 'opus'])]).past);
});
test('두 언어의 문구가 빠짐없이 짝을 이룬다', () => { assert.deepEqual(Object.keys(TEXT.ko).sort(), Object.keys(TEXT.en).sort()); for (const [k, v] of Object.entries(TEXT.en)) { assert.ok(k === 'other' || !/[가-힣]/.test(v), k); assert.deepEqual((v.match(/\{\w+\}/g) || []).sort(), (TEXT.ko[k].match(/\{\w+\}/g) || []).sort(), k); } for (const t of TASKS) for (const x of [t.name, ...t.steps.map(s => s.label)]) assert.ok(x[0] && x[1] && !/[가-힣]/.test(x[1])); assert.equal(EXAMPLES[0].length, EXAMPLES[1].length); });
test('목록 자료가 온전하다', () => { for (const m of cat.models) { assert.ok(m.i > 0 && m.o > 0 && m.c >= 0 && m.c <= m.i && m.batch > 0 && m.batch <= 1, m.id); for (const k of ['write', 'code']) { const a = ability(m, k); assert.ok(a > 0 && a <= 10.5, m.id); } } for (const p of plans) for (const id of p.models) assert.ok(M[id], p.id + id); assert.ok(cat.rate > 500 && cat.rate < 3000); });
