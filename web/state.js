// 무엇을 어떤 조건으로 비교하는지. 주소에 그대로 담겨 새로고침, 뒤로 가기, 링크 보내기가 모두 된다.
import { ALL, clean, can, isMedia } from './engine.js';
import { TASKS, taskById, match, amount, minutesOf, resized } from './tasks.js';
export const PAGES = ['', 'list', 'detail', 'prices', 'guide', 'history'];
export const MIN_P = [0, 50, 60, 70, 80, 90];
// 목록을 보는 방법. 첫 값이 기본이다.
export const LOOKS = { tab: ['api', 'plan'], sort: ['rec', 'low', 'top'], unit: ['done', 'run', 'month', 'tokens'] }, LOOK = Object.fromEntries(Object.entries(LOOKS).map(([k, v]) => [k, v[0]]));
// 모델을 어디까지 섞을지. 제한 없이, 두 서비스까지, 한 서비스 안에서, 하나만, 고른 서비스 모두
export const MIXES = { any: { max: 0 }, two: { max: 2 }, svc: { max: 1 }, one: { one: true, max: 1 }, every: { max: 0, all: true } };
// 사람이 하면 걸리는 시간으로 고를 수 있는 값(분)
export const MINUTES = [5, 15, 30, 60, 120, 240, 480, 960, 2400, 4800];
// 한 달 횟수를 적지 않으면, 사람이 30분 안에 할 일은 하루 한 번, 네 시간 안에 할 일은 한 주에 한 번, 더 큰 일은 한 번 하고 마는 것으로 본다.
const usual = min => (min <= 30 ? 30 : min < 240 ? 4 : 1);
// 결과를 보고 고쳐 달라고 할 횟수. 네 시간 넘게 걸릴 일의 4번은 실제 코딩 대화 74,998개(arXiv 2604.00436)에서 새로 만들라는 지시 하나에
// 고쳐 달라는 지시가 4.2개였던 데서 왔다. 글과 분석도 같다고 본 것과 나머지 횟수는 자료를 찾지 못해 어림했다.
export const EDITS = [0, 1, 2, 4, 8, 16], editsFor = min => (min >= 240 ? 4 : min >= 30 ? 1 : 0);
export const START = { models: null, mix: 'any', minP: 70, maxC: 0 };
const TPLS = new Set(TASKS.map(t => t.id)), limit = (v, a, b) => Math.min(b, Math.max(a, v));
export class Search {
  constructor() { this.text = ''; this.look = { ...LOOK }; this.filter = { ...START }; this.often = 0; this.setTask('general'); }
  // 잘못 짚었을 수 있을 때 보여 줄 다른 후보. 확실하거나, 사용자가 작업을 직접 골랐거나, 지난 결과를 쓰면 없다.
  get near() { if (!this.text || this.own) return []; const m = match(this.text); return m.sure || !m.task || m.task.id !== this.tpl ? [] : m.near; }
  get usual() { return usual(this.task.time[0] + this.task.time[1] * this.qty); }
  // 고쳐 달라고 할 횟수. turns 는 직접 고른 값이고, null 이면 일의 크기로 정한다.
  get edits() { return this.turns ?? editsFor(this.minutes); }
  get freq() { return this.often || this.usual; }
  set freq(n) { this.often = n; }
  // 사람이 하면 걸리는 시간(분). mins 는 직접 고른 값이고, 0 이면 작업에 적어 둔 시간이다. 단계나 난이도를 직접 고치면 그만큼 늘거나 준다.
  get auto() { const base = minutesOf(this.task, this.qty), sum = l => l.reduce((a, s) => a + 2 ** s.d, 0); return this.own && !this.mins ? base * (sum(this.steps) || 1) / sum(this.task.steps) : base; }
  get minutes() { return this.mins || this.auto; }
  // 시간이나 분량을 바꾸면 단계의 양을 다시 맞춘다. 단계를 직접 고친 뒤에는 고친 값을 그대로 둔다.
  refit() { if (!this.own) this.steps = (this.mins ? resized(this.task, this.qty, this.mins) : this.task.steps).map(({ label, ...s }, key) => ({ ...structuredClone(s), key, name: '' })); }
  setMins(m) { this.mins = this.task.media ? 0 : m; this.refit(); }
  setQty(n) { this.qty = n; this.refit(); }
  get task() { return taskById[this.tpl]; }
  // 후보 모델. null 은 전체이고, 빈 목록은 하나도 고르지 않은 것이다.
  // 글 모델만 골라 둔 사람이 그림 일을 적어도 그림 모델이 모두 빠지지 않게, 한 종류에서 아무것도 고르지 않았으면 그 종류는 모두 고른 것으로 본다. kind 는 모델마다의 종류(app 이 넣는다).
  has(id) { const l = this.filter.models; if (!l || l.includes(id)) return true; const k = this.kind?.[id]; return k !== undefined && !l.some(x => this.kind[x] === k); }
  // 이 일의 단계를 하나라도 할 수 있는 모델. 후보 목록과 서비스 수는 이것만 센다.
  pool(models) { return models.filter(m => this.steps.some(st => can(st, m))); }
  svcs(models) { return [...new Set(this.pool(models).filter(m => this.has(m.id)).map(m => m.svc))]; }
  // 한 달에 한 번이면 한 달 비용은 완성까지 비용과 같으므로 고르게 하지 않는다.
  get units() { return LOOKS.unit.filter(k => (k !== 'month' || Math.max(this.usual, this.freq) > 1) && (k !== 'tokens' || this.steps.some(st => !isMedia(st.kind)))); }
  get unit() { return this.units.includes(this.look.unit) ? this.look.unit : 'done'; }
  // 조합 방식 가운데 지금 결과가 달라질 수 있는 것만 고르게 한다. 단계가 하나면 섞을 것이 없다.
  mixes(models) {
    const n = this.svcs(models).length, steps = this.steps.length, can = { any: true, two: n > 2 && steps > 2, svc: n > 1, one: true, every: n > 1 && n <= steps };
    return steps < 2 ? [] : Object.keys(MIXES).filter(k => can[k] || this.filter.mix === k);
  }
  // 결과를 거르는 조건. 목록, 자세히 보기, 기본 조합이 모두 이것을 쓴다.
  get limits() { return { minP: this.filter.minP / 100, maxC: this.filter.maxC || Infinity }; }
  rules(models) { const { mix, ...f } = this.filter; return { ...f, models: f.models && models.filter(m => this.has(m.id)).map(m => m.id), ...MIXES[mix], svcs: f.models || mix === 'every' ? this.svcs(models) : [] }; }
  setTask(id, qty = 0) { this.tpl = TPLS.has(id) ? id : 'general'; this.qty = qty || amount(this.text, this.task.unit) || this.task.qty; this.pick = null; this.mins = 0; this.turns = null; this.own = this.past = this.none = false; this.refit(); }
  ask(text, log) { this.text = text.trim().slice(0, 200); const m = match(this.text, log); if (m.past) { this.reuse(m.past, amount(this.text, taskById[m.past.tpl].unit)); this.pick = null; } else { this.setTask(m.task.id); this.none = !!m.none; } }
  reuse(x, qty = 0) { this.tpl = x.tpl; this.qty = qty || x.qty; this.steps = x.steps.map(({ model, ver, ...s }) => structuredClone(s)); this.pick = x.steps.map(s => s.model); this.mins = 0; this.turns = null; this.own = this.past = true; this.none = false; }
  toHash(page) {
    if (!['list', 'detail'].includes(page)) return page; const f = this.filter, p = new URLSearchParams({ q: this.text, t: this.tpl, n: this.qty });
    if (this.often) p.set('f', this.often); if (this.mins) p.set('h', this.mins); if (this.turns != null) p.set('r', this.turns); if (f.models?.length) p.set('k', f.models.join('.')); if (f.mix !== START.mix) p.set('mix', f.mix); if (f.minP !== START.minP) p.set('p', f.minP); if (f.maxC) p.set('c', +f.maxC.toPrecision(6));
    if (page === 'detail' && this.pick) p.set('m', this.pick.join('.'));
    if (this.own) p.set('e', JSON.stringify(this.steps.map(s => [s.key, s.name, ALL.indexOf(s.kind), s.d, ...s.n, ...s.in, s.out, s.cache, s.live].map(v => (typeof v === 'number' ? +v.toPrecision(12) : v))))); if (this.none) p.set('g', 1); for (const k in LOOKS) if (this.look[k] !== LOOK[k]) p.set(k, this.look[k]);
    return page + '?' + p;
  }
  // 주소를 읽는다. 조건이 없는 주소면 지금 상태를 그대로 둔다. 보여 줄 쪽 이름을 돌려준다.
  fromHash(hash, models) {
    const ids = models.map(m => m.id), [name, query = ''] = hash.replace(/^#/, '').split(/\?(.*)/s), page = PAGES.includes(name) ? name : ''; if (!['list', 'detail'].includes(page)) return page;
    const p = new URLSearchParams(query); if (!TPLS.has(p.get('t'))) return this.text ? page : '';
    const n = (k, a, b, d) => { const v = parseFloat(p.get(k)); return Number.isFinite(v) ? limit(v, a, b) : d; };
    this.text = (p.get('q') || '').slice(0, 200); this.setTask(p.get('t'), Math.round(n('n', 1, 1e9, 0))); this.often = Math.round(n('f', 1, 1e6, 0)); this.setMins(n('h', 1, 1e5, 0)); this.turns = p.has('r') ? Math.round(n('r', 0, 99, 0)) : null; this.none = p.has('g'); for (const k in LOOKS) this.look[k] = LOOKS[k].includes(p.get(k)) ? p.get(k) : LOOK[k];
    const minP = n('p', 0, 90, START.minP);
    const k = ids.filter(x => (p.get('k') || '').split('.').includes(x)); this.filter = { models: k.length && k.length < ids.length ? k : null, mix: Object.hasOwn(MIXES, p.get('mix')) ? p.get('mix') : START.mix, minP: MIN_P.includes(minP) ? minP : START.minP, maxC: n('c', 0, 1e9, 0) }; if (this.filter.mix === 'every' && this.svcs(models).length < 2) this.filter.mix = START.mix;
    if (p.has('e')) { let e = null; try { e = JSON.parse(p.get('e')).map(([key, name, k, d, n0, n1, i0, i1, out, cache, live]) => ({ key, name, kind: ALL[k], d, n: [n0, n1], in: [i0, i1], out, cache, live })); } catch { /* 망가진 주소면 기본 단계를 쓴다 */ } const c = e && clean({ outcome: 'done', steps: e }, TPLS); if (c) { this.steps = c.steps.map(({ model, ver, ...s }) => s); this.own = true; } }
    const m = (p.get('m') || '').split('.'); this.pick = m.length === this.steps.length && m.some(x => ids.includes(x)) ? m.map(x => (ids.includes(x) ? x : null)) : null; // 사라진 모델 자리만 비운다
    return page;
  }
}
