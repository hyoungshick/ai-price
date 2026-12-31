import test from 'node:test'; import assert from 'node:assert/strict';
import { Disk, Visits, VISITS } from '../web/store.js';
const area = () => { const m = new Map(); return { n: 0, getItem: k => m.get(k) ?? null, setItem(k, v) { this.n++; m.set(k, v); } }; };
const x = (task, at, more) => ({ task, hash: 'list?q=' + encodeURIComponent(task), at, ...more });
test('같은 일은 한 줄로 남고 다시 비교하면 맨 위로 온다', () => {
  const v = new Visits(new Disk(area())); v.add(x('메일 쓰기', 1)); v.add(x('번역', 2)); v.add(x(' 메일  쓰기', 3));
  assert.deepEqual(v.mine.map(m => m.at), [3, 2]);
});
test('바뀐 것이 없으면 쓰지 않고, 지운 줄은 되살리지 않는다', () => {
  const a = area(), v = new Visits(new Disk(a)); v.add(x('번역', 1)); assert.ok(v.update('번역', { pick: ['a'], est: 2 })); const n = a.n;
  assert.equal(v.update('번역', { pick: ['a'], est: 2 }), false); assert.equal(a.n, n); v.remove('번역'); assert.equal(v.update('번역', { est: 3 }), false); assert.equal(v.mine.length, 0);
});
test('오래된 것부터 지워 정한 수를 넘지 않는다', () => { const v = new Visits(new Disk(area())); for (let i = 1; i <= VISITS + 5; i++) v.add(x('일 ' + i, i)); assert.equal(v.mine.length, VISITS); assert.equal(v.mine[0].at, VISITS + 5); });
test('가져온 목록에서 이상한 줄은 버린다', () => {
  const v = new Visits(new Disk(area())); assert.equal(v.merge([{ task: 'a', hash: 'javascript:1', at: 1 }, null, x('', 1)]), -1);
  assert.equal(v.merge([x('a', 1), x('A', 5), x('b', 2)]), 2); assert.deepEqual(v.mine.map(m => m.task), ['A', 'b']); assert.equal(v.merge([x('a', 1)]), 0);
});
test('저장이 막혀도 멈추지 않는다', () => { const v = new Visits(new Disk({ getItem: () => null, setItem() { throw new Error(); } })); assert.equal(v.add(x('a', 1)), false); assert.equal(v.mine.length, 0); });
