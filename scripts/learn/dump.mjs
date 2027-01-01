// 학습에 쓸 줄들을 만든다. 글마다 조각의 해시 값, 사전에서 읽은 신호, 정답 작업들, 갈래를 적는다.
// node scripts/learn/dump.mjs <자료 폴더> <나올 폴더>
// 자료 폴더에는 실제 사용 문장에 정답을 적은 파일이 있다(kd, ed, vk, vn, ve 는 학습용, kt, et 는 시험용. 줄마다 [글, 메모, 정답들]).
// 남이 쓴 대화 글이라 저장소에는 넣지 않는다. 직접 지은 문장(test/*.txt)은 저장소에 있다.
import { readFileSync as r, writeFileSync as wr, existsSync } from 'node:fs'; import { pieces } from '../../web/classify.js';
import { TASKS, taskById, signals, familyOf } from '../../web/tasks.js';
const [, , data = '.', out = '.'] = process.argv, old = existsSync(`${data}/cur.json`) ? JSON.parse(r(`${data}/cur.json`)) : {}, rows = [];
const add = (set, text, ids) => { const a = ids.filter(i => i === 'X' || taskById[i]), g = signals(text); if (a.length) rows.push({ set, text, ids: a, y: a[0] === 'X' ? 'X' : familyOf(a[0]), f: pieces(text), cur: old[text], sig: { rule: g.rule || '', list: g.list.map(c => [c.id, +c.s.toFixed(4)]), backrule: +g.backrule, explain: +g.explain } }); };
const mine = f => r(new URL('../../test/' + f, import.meta.url), 'utf8').trim().split('\n').filter(x => x[0] !== '#' && x.includes('|')).map(x => x.split('|'));
for (const [f, set] of [['queries.txt', 'syn'], ['mixed.txt', 'mix'], ['unsupported.txt', 'xs']]) for (const [q, a] of mine(f)) add(set, q, a.split(','));
for (const set of ['kd', 'ed', 'vk', 'vn', 've', 'kt', 'et']) if (existsSync(`${data}/${set}.json`)) for (const x of JSON.parse(r(`${data}/${set}.json`))) add(set, x[0], x[x.length - 1].split(','));
wr(`${out}/rows.json`, JSON.stringify(rows)); wr(`${out}/families.json`, JSON.stringify(Object.fromEntries(TASKS.map(t => [t.id, familyOf(t.id)]))));
const c = {}; for (const x of rows) c[x.set] = (c[x.set] || 0) + 1; console.log(JSON.stringify(c));
