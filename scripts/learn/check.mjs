// 학습에 쓰지 않은 문장으로 브라우저 코드 전체(match)를 잰다. node scripts/learn/check.mjs <작업 폴더>
// learn.py --folds 가 다섯 몫으로 나눠 만든 값을 쓴다. 문장마다 그 문장을 빼고 학습한 값으로 작업을 찾는다.
// 옛 규칙의 답은 자료 폴더의 cur.json(분류기를 넣기 전 판이 고른 작업)에서 온다.
import { readFileSync as r } from 'node:fs'; import { pathToFileURL } from 'node:url';
import { Quote } from '../../web/engine.js'; import { TASKS, taskById, match, familyOf, minutesOf, NEARBY } from '../../web/tasks.js'; import { Judge } from '../../web/classify.js'; import { Search } from '../../web/state.js';
const dir = process.argv[2] || '.', rows = JSON.parse(r(`${dir}/rows.json`)), folds = JSON.parse(r(`${dir}/folds.json`)), judges = [];
for (let k = 0; k < 5; k++) judges.push(new Judge((await import(pathToFileURL(`${dir}/fold${k}.js`))).MODEL, familyOf));
const go = (x, skip = []) => match(x.text, [], skip, judges[folds[x.text]]), idOf = m => (m.unsupported ? 'X' : m.task.id), hit = {}, old = {}, far = { n: 0, ok: 0, gen: 0, genOk: 0, none: 0 };
for (const x of rows) {
  if (!(x.text in folds)) continue; const m = go(x), ok = x.ids.includes(idOf(m)), h = hit[x.set] ||= [0, 0], o = old[x.set] ||= [0, 0]; h[0] += ok; h[1]++; if (x.cur !== undefined) { o[0] += x.ids.includes(x.cur); o[1]++; }
  if (!m.unsupported && !(x.sig.list[0]?.[0] === m.task.id && x.sig.list[0][1] >= NEARBY) && (x.sig.list.find(c => c[0] === m.task.id)?.[1] || 0) < NEARBY) { const g = m.task.generic || ['quickq', 'explain', 'general'].includes(m.task.id); far.n++; far.ok += ok; if (g) { far.gen++; far.genOk += ok; } far.none += !!m.none; }
}
const pct = ([a, b]) => (a / b * 100).toFixed(1), sum = (o, sets) => sets.reduce((a, s) => [a[0] + (o[s]?.[0] || 0), a[1] + (o[s]?.[1] || 0)], [0, 0]), MINE = ['syn', 'mix', 'xs'], REAL = ['kd', 'ed', 'vk', 'vn', 've'];
console.log('세트별 맞힌 비율(%)  새 방식 | 옛 규칙'); for (const s of Object.keys(hit)) console.log(' ', s.padEnd(4), String(hit[s][1]).padStart(4), pct(hit[s]).padStart(6), '|', old[s][1] === hit[s][1] ? pct(old[s]) : '-');
console.log('  지은 문장', pct(sum(hit, MINE)), '| 실제 문장', pct(sum(hit, REAL)), ' (옛 규칙: 지은', pct(sum(old, ['syn', 'mix'])), '실제', pct(sum(old, REAL)) + ')');
console.log(`사전에 가까운 작업이 없어도 고른 것 ${far.n}건 중 맞음 ${far.ok}. 그 가운데 일반 작업 ${far.gen}건 중 맞음 ${far.genOk}, 특정 작업 ${far.n - far.gen}건 중 맞음 ${far.ok - far.genOk}. 어림이라고 알린 것 ${far.none}건`);
// 사전에 없는 일을 적었을 때의 비용 오차: 정답 작업들을 사전에서 뺀 셈 치고 찾는다.
const read = f => JSON.parse(r(new URL('../../web/' + f, import.meta.url))), cat = read('catalog.json'), { plans } = read('plans.json');
const cost = s => { const q = new Quote({ models: cat.models, plans, tpl: s.tpl, steps: s.steps, qty: s.qty, minutes: s.minutes, each: s.task.each, edits: s.edits }), l = q.near({ minP: .7 }).items; return (l.find(x => x.badges.includes('rec')) || l[0]).done.c; };
const memo = new Map(), of = (id, mins = 0) => { const k = id + '|' + mins; if (!memo.has(k)) { const s = new Search(); s.setTask(id); if (mins) s.setMins(mins); memo.set(k, cost(s)); } return memo.get(k); };
const show = (name, errs) => { const a = errs.map(Math.abs).sort((x, y) => x - y), at = p => (2 ** a[Math.floor(p * (a.length - 1))]).toFixed(1), within = k => Math.round(a.filter(x => x <= Math.log2(k) + 1e-9).length / a.length * 100); console.log(`${name.padEnd(30)} ${String(a.length).padStart(4)}건  중앙 ${at(.5).padStart(5)}배  열에 아홉 ${at(.9).padStart(6)}배 안  2배 안 ${within(2)}%  3배 안 ${within(3)}%  10배 안 ${within(10)}%`); };
const found = [], gone = [], timed = [], all = TASKS.filter(t => !t.generic && t.id !== 'general').map(t => of(t.id)).sort((a, b) => a - b), middle = all[all.length >> 1], same = [];
for (const x of rows) { if (x.set !== 'syn' || !taskById[x.ids[0]]) continue; const ref = of(x.ids[0]), err = c => Math.log2(c / ref), a = go(x), b = go(x, x.ids); same.push(err(middle)); if (!a.unsupported) found.push(err(of(a.task.id))); if (!b.unsupported) { gone.push(err(of(b.task.id))); const t = taskById[x.ids[0]]; timed.push(err(of(b.task.id, minutesOf(t, t.qty)))); } }
show('사전에 있는 일', found); show('사전에 없는 일', gone); show('사전에 없는 일, 시간을 맞게 고름', timed); show('견줄 값: 늘 가운데 비용', same);
// 시험용 문장: 학습에도 값 고르기에도 쓰지 않은 실제 문장. 지금 web/model.js 로 잰다. --test 를 줄 때만 본다.
if (process.argv.includes('--test')) {
  const norm = t => t.toLowerCase().replace(/[^0-9a-z가-힣]/g, ''), grams = t => { const s = norm(t), g = new Set(); for (let i = 0; i + 3 <= s.length; i++) g.add(s.slice(i, i + 3)); return g; }, train = rows.filter(x => x.text in folds).map(x => grams(x.text));
  const dup = x => { const g = grams(x.text); if (!g.size) return true; return train.some(t => { let n = 0; for (const k of g) if (t.has(k)) n++; return n / (g.size + t.size - n) >= .6; }); };
  console.log('시험용 문장            건수  새 방식  옛 규칙');
  for (const [name, sets, only] of [['한국어', ['kt']], ['영어', ['et']], ['모두', ['kt', 'et']], ['모두(학습 문장과 닮은 것 빼고)', ['kt', 'et'], true]]) { const a = rows.filter(x => sets.includes(x.set) && !(only && dup(x))), n = a.filter(x => x.ids.includes(idOf(match(x.text)))).length, o = a.filter(x => x.ids.includes(x.cur)).length; console.log(' ', name.padEnd(18), String(a.length).padStart(4), pct([n, a.length]).padStart(7), pct([o, a.length]).padStart(8)); }
  // 둘이 갈린 문장에서 누가 맞았나(맥니마 검정)
  const a = rows.filter(x => ['kt', 'et'].includes(x.set)); let nw = 0, ow = 0; for (const x of a) { const n = x.ids.includes(idOf(match(x.text))), o = x.ids.includes(x.cur); if (n && !o) nw++; if (o && !n) ow++; }
  const k = Math.min(nw, ow), t = nw + ow; let p = 0, c = 1; for (let i = 0; i <= t; i++) { if (i <= k) p += c; c = c * (t - i) / (i + 1); } console.log(`  새 방식만 맞힌 것 ${nw}, 옛 규칙만 맞힌 것 ${ow}, 우연일 확률 ${(Math.min(1, 2 * p / 2 ** t)).toExponential(1)}`);
}
