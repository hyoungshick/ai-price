// 브라우저 저장과 완수 기록.
import { clean } from './engine.js';
export class Disk {
  constructor(area) { this.area = area; }
  get(key) { try { return JSON.parse(this.area.getItem('aiprice.' + key)); } catch { return null; } }
  // 저장했는지를 돌려준다. 막혀 있거나 가득 차면 false.
  set(key, value) { try { this.area.setItem('aiprice.' + key, JSON.stringify(value)); return true; } catch { return false; } }
}
export class Records {
  // api: 통계 서버 주소. 없으면 이 브라우저에만 남긴다.
  constructor(disk, tpls, api, net = globalThis.fetch?.bind(globalThis)) { Object.assign(this, { disk, tpls, api, net }); this.shared = null; this.refresh(); }
  read() { const l = this.disk.get('log'); return (Array.isArray(l) ? l : []).map(x => { const c = clean(x, this.tpls); return c && c.id && { ...c, sent: !!x.sent }; }).filter(Boolean); }
  refresh() { this.mine = this.read(); }
  // 다른 탭이 그사이 저장한 것을 덮지 않도록 쓸 때마다 다시 읽는다.
  // 기록은 저절로 지우지 않는다. 자리가 없으면 실패로 알린다.
  #write(change) { const next = change(this.read()); if (!this.disk.set('log', next)) return false; this.mine = next; return true; }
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
  merge(data) { const list = (Array.isArray(data) ? data : []).map(x => { const c = clean(x, this.tpls); return c && c.id && { ...c, sent: !!x.sent }; }).filter(Boolean); if (!list.length) return -1; const before = this.read().length; return this.#write(l => { const has = new Set(l.map(m => m.id)); return [...l, ...list.filter(x => !has.has(x.id) && has.add(x.id))].sort((a, b) => b.at - a.at); }) ? this.mine.length - before : -1; }
}
