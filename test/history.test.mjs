import test from 'node:test';
import assert from 'node:assert/strict';
import { Disk, Records, Visits, VISITS, importHistory } from '../web/store.js';

const record = id => ({ id, outcome: 'done', steps: [{}], at: 1 });
const seen = (task, at = 1) => ({ task, at, hash: 'list?q=a' });
function setup() {
  const data = new Map();
  const area = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const disk = new Disk(area);
  return { data, area, records: new Records(disk, new Set(), ''), visits: new Visits(disk) };
}

test('읽기가 잠시 막혀도 기존 결과와 비교 목록을 보존하고 복구 후 다시 저장한다', async () => {
  const { data, area, records, visits } = setup();
  await records.add(record('a'));
  visits.add(seen('a'));
  const before = new Map(data), read = area.getItem;
  area.getItem = () => { throw new Error('blocked'); };
  records.refresh();
  visits.refresh();
  const result = await records.add(record('b'));
  const added = visits.add(seen('b'));
  assert.deepEqual(data, before);
  assert.equal(result.local, false);
  assert.equal(added, false);
  assert.equal(records.mine[0].id, 'a');
  assert.equal(visits.mine[0].task, 'a');
  area.getItem = read;
  assert.ok((await records.add(record('b'))).local && visits.add(seen('b')));
  assert.equal(records.mine.length, 2);
  assert.equal(visits.mine.length, 2);
});

test('손상된 저장값을 가져오기와 삭제로 덮지 않는다', async () => {
  for (const raw of ['[', 'null', '{}']) {
    const { data, records, visits } = setup();
    data.set('aiprice.log', raw);
    data.set('aiprice.seen', raw);
    assert.equal(records.merge([record('a')]), -1);
    assert.equal(visits.merge([seen('a')]), -1);
    await assert.rejects(records.remove('a'));
    assert.equal(visits.remove('a'), false);
    assert.deepEqual([...data.values()], [raw, raw]);
  }
});

test('목록이 가득 차도 실제로 들어온 새 작업만 센다', () => {
  const { visits } = setup();
  visits.merge(Array.from({ length: VISITS }, (_, i) => seen(String(i), 2)));
  assert.equal(visits.merge([seen('new', 3), seen('NEW', 4), seen('old'), seen('1', 5)]), 1);
  assert.equal(visits.mine.length, VISITS);
  assert.equal(visits.mine[1].task, 'NEW');
});

test('백업의 한쪽만 저장되면 알리고 같은 파일을 다시 읽어도 중복되지 않는다', () => {
  const { area, records, visits } = setup(), write = area.setItem;
  const file = { records: [record('a')], seen: [seen('b')] };
  area.setItem = (k, v) => { if (k === 'aiprice.log') throw new Error('full'); write(k, v); };
  assert.deepEqual(importHistory(file, records, visits), { key: 'importPartial', n: 1 });
  area.setItem = write;
  assert.deepEqual(importHistory(file, records, visits), { key: 'imported', n: 1 });
  assert.deepEqual(importHistory({ records: file.records }, records, visits), { key: 'imported', n: 0 });
  assert.equal(importHistory({}, records, visits).key, 'importFail');
});
