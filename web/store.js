// 브라우저 저장과 완수 기록.
import { clean } from './engine.js';
export class Disk {
  constructor(area) { this.area = area; }
  get(key) { try { return JSON.parse(this.area.getItem('aiprice.' + key)); } catch { return null; } }
  // 목록을 읽는다. 처음 쓰는 목록은 빈 배열이다. 읽기가 막혔으면 null 을 돌려주고, 그때는 덮어쓰지 않는다.
  // 값이 깨져 읽을 수 없으면 원본을 옆(.bad)에 옮겨 두고 빈 목록으로 다시 시작한다. 그대로 두면 그 브라우저에서는 다시는 저장할 수 없게 된다. 옮기지 못하면 덮어쓰지 않는다.
  list(key, parse) {
    let raw; try { raw = this.area.getItem('aiprice.' + key); } catch { return null; }
    if (raw == null) return [];
    try { const rows = JSON.parse(raw); if (Array.isArray(rows)) return rows.map(parse).filter(Boolean); } catch { /* 아래에서 옮긴다 */ }
    try { this.area.setItem('aiprice.' + key + '.bad', raw); return []; } catch { return null; }
  }
  // 저장했는지를 돌려준다. 막혀 있거나 가득 차면 false.
  set(key, value) { try { this.area.setItem('aiprice.' + key, JSON.stringify(value)); return true; } catch { return false; } }
}
export class Records {
  // api: 통계 서버 주소. 없으면 이 브라우저에만 남긴다.
  constructor(disk, tpls, api, net = globalThis.fetch?.bind(globalThis)) { Object.assign(this, { disk, tpls, api, net }); this.shared = null; this.refresh(); }
  read() { return this.disk.list('log', x => { const c = clean(x, this.tpls); return c && c.id && { ...c, sent: !!x.sent }; }); }
  refresh() { this.mine = this.read() ?? this.mine ?? []; }
  // 다른 탭이 그사이 저장한 것을 덮지 않도록 쓸 때마다 다시 읽는다.
  // 기록은 저절로 지우지 않는다. 자리가 없으면 실패로 알린다.
  #write(change) { const current = this.read(); if (!current) return false; const next = change(current); if (!this.disk.set('log', next)) return false; this.mine = next; return true; }
  async load(fresh) { if (!this.api) return; try { const r = await this.net(this.api + 'stats', { cache: fresh ? 'reload' : 'default', signal: AbortSignal.timeout(8000) }), x = r.ok && await r.json(); if (Array.isArray(x?.cells) && Array.isArray(x?.calib)) this.shared = x; } catch { /* 통계 없이 계속 */ } }
  // local: 이 브라우저에 남았는지, sent: 공용 통계에 전했는지
  async add(x) {
    const mark = sent => this.#write(l => l.map(m => (m.id === x.id ? { ...m, sent } : m)));
    // 답을 못 받아도 서버에는 남았을 수 있으므로, 서버가 거절한 때만 보내지 않은 것으로 본다.
    const local = this.#write(l => [{ ...x, sent: !!this.api }, ...l]); let sent = false;
    if (this.api) try {
      const body = JSON.stringify({ id: x.id, tpl: x.tpl, outcome: x.outcome, bad: x.bad, ratio: x.cost > 0 && x.est > 0 ? +Math.log(Math.min(5, Math.max(.2, x.cost / x.est))).toFixed(3) : null, steps: x.steps.map(({ kind, d, model, ver }) => ({ kind, d, model, ver })) });
      const r = await this.net(this.api + 'results', { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(8000) }); sent = r.status === 201; if (r.status >= 400 && r.status < 500) mark(false); if (sent) await this.load(true);
    } catch { /* 이 브라우저에는 남아 있다 */ }
    return { local, sent };
  }
  async remove(id) {
    if (this.api && this.mine.find(m => m.id === id)?.sent) { const r = await this.net(this.api + 'results/' + id, { method: 'DELETE', signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('remove ' + r.status); await this.load(true); }
    if (!this.#write(l => l.filter(m => m.id !== id))) throw new Error('disk');
  }
  // 다른 기기에서 가져온 기록을 더한다. 같은 기록은 한 번만 남는다. 더한 수를 돌려준다.
  merge(data) { const list = (Array.isArray(data) ? data : []).map(x => { const c = clean(x, this.tpls); return c && c.id && { ...c, sent: !!x.sent }; }).filter(Boolean); if (!list.length) return -1; let before; return this.#write(l => { before = l.length; const has = new Set(l.map(m => m.id)); return [...l, ...list.filter(x => !has.has(x.id) && has.add(x.id))].sort((a, b) => b.at - a.at); }) ? this.mine.length - before : -1; }
}

// 비교할 때마다 저절로 남는 목록. 같은 일은 한 줄이고, 다시 비교하면 맨 위로 온다. 성공률 계산에는 쓰지 않으므로 오래된 것부터 지운다.
export const VISITS = 200;
const keyOf = task => String(task).trim().toLowerCase().replace(/\s+/g, ' ');
const visit = x => { if (typeof x?.task !== 'string' || !keyOf(x.task) || typeof x.hash !== 'string' || !/^(list|detail)\?/.test(x.hash) || x.hash.length > 8000 || !(x.at > 0 && x.at < 8e15)) return null; const task = x.task.slice(0, 200); return { key: keyOf(task), task, hash: x.hash, at: x.at, pick: Array.isArray(x.pick) ? x.pick.filter(p => typeof p === 'string').slice(0, 12) : [], est: x.est > 0 && x.est < 1e9 ? x.est : 0 }; };
export class Visits {
  constructor(disk) { this.disk = disk; this.refresh(); }
  read() { return this.disk.list('seen', visit); }
  refresh() { this.mine = this.read() ?? this.mine ?? []; }
  #write(next) { if (!this.disk.set('seen', next.slice(0, VISITS))) return false; this.mine = next.slice(0, VISITS); return true; }
  add(x) { const v = visit(x), l = this.read(); return !!v && !!l && this.#write([v, ...l.filter(m => m.key !== v.key)]); }
  // 조건이나 모델을 바꾸면 그 줄도 따라 바꾼다. 지운 줄은 되살리지 않고, 달라진 것이 없으면 쓰지 않는다.
  update(task, change) { const l = this.read(); if (!l) return false; const i = l.findIndex(m => m.key === keyOf(task)), v = i >= 0 && visit({ ...l[i], ...change }); if (!v || JSON.stringify(v) === JSON.stringify(l[i])) return false; l[i] = v; return this.#write(l); }
  remove(task) { const l = this.read(); return !!l && this.#write(l.filter(m => m.key !== keyOf(task))); }
  clear() { return this.#write([]); }
  merge(data) {
    const list = (Array.isArray(data) ? data : []).map(visit).filter(Boolean), old = this.read();
    if (!list.length || !old) return -1;
    const known = new Set(old.map(x => x.key)), all = new Map();
    for (const x of [...old, ...list].sort((a, b) => b.at - a.at)) if (!all.has(x.key)) all.set(x.key, x);
    return this.#write([...all.values()]) ? this.mine.filter(x => !known.has(x.key)).length : -1;
  }
}

// 두 목록은 따로 저장하므로 한쪽만 성공한 경우도 알린다. 예전 파일에는 seen이 없다.
export function importHistory(data, records, visits) {
  let n = 0, saved = false, failed = false;
  for (const [rows, target] of [[data?.records, records], [data?.seen, visits]]) {
    if (rows === undefined || (Array.isArray(rows) && !rows.length)) continue;
    const count = target.merge(rows);
    if (count < 0) failed = true;
    else { saved = true; n += count; }
  }
  return { key: !saved ? 'importFail' : failed ? 'importPartial' : 'imported', n };
}
