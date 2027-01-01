// 사전에 없는 일을 적었을 때 비용이 얼마나 어긋나는지 잰다. node scripts/unknown.mjs
// test/queries.txt 의 말마다 알맞은 작업을 사전에서 뺀 셈 치고 찾게 한 뒤, 나온 비용을 그 작업의 비용과 견준다.
// 이 말들은 분류기를 학습하는 데도 쓰였으므로 '사전에 있는 일'은 실제보다 좋게 나온다. 학습에 안 쓴 문장으로 잰 값은 scripts/learn/check.mjs 가 낸다.
// 기준 비용도 이 프로그램의 추정이므로, 실제 비용과의 차이가 아니라 '작업을 잘못 짚어서 생기는 차이'만 보여 준다.
import { readFileSync } from 'node:fs';
import { Quote } from '../web/engine.js'; import { TASKS, taskById, match, minutesOf } from '../web/tasks.js'; import { Search } from '../web/state.js';
const read = f => JSON.parse(readFileSync(new URL('../web/' + f, import.meta.url))), cat = read('catalog.json'), { plans } = read('plans.json');
const cost = s => { const q = new Quote({ models: cat.models, plans, tpl: s.tpl, steps: s.steps, qty: s.qty, minutes: s.minutes, each: s.task.each, edits: s.edits }), l = q.near({ minP: .7 }).items; return (l.find(x => x.badges.includes('rec')) || l[0]).done.c; };
const memo = new Map(), of = (id, mins = 0) => { const k = id + '|' + mins; if (!memo.has(k)) { const s = new Search(); s.setTask(id); if (mins) s.setMins(mins); memo.set(k, cost(s)); } return memo.get(k); };
const list = readFileSync(new URL('../test/queries.txt', import.meta.url), 'utf8').trim().split('\n').filter(x => x[0] !== '#' && x.includes('|')).map(x => x.split('|')).map(([q, ids]) => [q, ids.split(',')]).filter(([, ids]) => taskById[ids[0]]);
const show = (name, errs) => { const a = errs.map(Math.abs).sort((x, y) => x - y), at = p => (2 ** a[Math.floor(p * (a.length - 1))]).toFixed(1), within = k => Math.round(a.filter(x => x <= Math.log2(k) + 1e-9).length / a.length * 100); console.log(`${name.padEnd(34)} ${String(a.length).padStart(4)}건  중앙 ${at(.5).padStart(5)}배  열에 여덟 ${at(.8).padStart(6)}배 열에 아홉 ${at(.9).padStart(6)}배 안  2배 안 ${within(2)}%  3배 안 ${within(3)}%  10배 안 ${within(10)}%`); };
const all = TASKS.filter(t => !t.generic && t.id !== 'general').map(t => of(t.id)).sort((a, b) => a - b), middle = all[all.length >> 1];
const found = [], gone = [], timed = [], same = [], guess = [], guessT = [];
for (const [q, ids] of list) {
  const truth = taskById[ids[0]], ref = of(truth.id), err = c => Math.log2(c / ref);
  const hit = match(q); same.push(err(middle)); found.push(err(of(hit.task.id, hit.mins || 0)));
  const m = match(q, [], ids); gone.push(err(of(m.task.id, m.mins || 0)));
  // 사용자가 '사람이 하면' 칸에 맞는 시간을 골랐을 때
  timed.push(err(of(m.task.id, minutesOf(truth, truth.qty))));
  if (m.none) { guess.push(err(of(m.task.id))); guessT.push(err(of(m.task.id, minutesOf(truth, truth.qty)))); }
}
show('사전에 있는 일', found); show('사전에 없는 일', gone); show('견줄 값: 늘 가운데 비용을 냄', same); show('사전에 없는 일, 시간을 맞게 고름', timed);
// 예상 범위의 폭(web/engine.js 의 GUESS)은 아래 두 줄의 '열에 여덟'이다.
show('없는 일 가운데 어림이라고 알린 것', guess); show('그것, 시간을 맞게 고름', guessT);
