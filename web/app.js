// 상태를 쥐고, 누른 것을 받아 상태를 바꾸고, 다시 그린다.
import { Quote, clean, at, table, can, sound, FORMULA } from './engine.js';
import { TASKS, EXAMPLES } from './tasks.js';
import { TEXT } from './i18n.js';
import { Locale, LANGS, readNumber } from './locale.js';
import { Disk, Records, Visits } from './store.js';
import { Search, START, MIN_P, LOOK } from './state.js';
import { Frame, HomeView, ListView, DetailView, PriceView, GuideView, HistoryView } from './views.js';

const $ = id => document.getElementById(id), TPLS = new Set(TASKS.map(t => t.id)), browserLang = /^ko/i.test(navigator.language) ? 'ko' : 'en';
const storage = () => { try { return window.localStorage; } catch { return null; } };

class App {
  constructor(catalog, plans, disk, stale) {
    this.cat = catalog; this.plans = plans.plans.filter(p => p.models.every(id => catalog.models.some(m => m.id === id))); this.planDate = plans.checked; this.byId = table(catalog.models); this.ids = Object.keys(this.byId); this.disk = disk; this.stale = stale;
    const asked = new URLSearchParams(location.search).get('lang'); this.readMine(); if (LANGS.includes(asked)) this.mine.lang = asked;
    this.locale = new Locale(this.mine.lang, catalog.rate); this.records = new Records(disk, TPLS, statsUrl()); this.visits = new Visits(disk); this.kind = Object.fromEntries(catalog.models.map(m => [m.id, m.media || ''])); this.search = this.fresh(); this.search.filter.models = this.mine.models;
    Object.assign(this, { page: '', typed: null, pressed: false, waiting: false, view: 'simple', outcome: '', message: '', folds: new Map(), items: [], scroll: 0 });
    this.frame = new Frame(this); this.detail = new DetailView(this); this.views = { '': new HomeView(this), list: new ListView(this), detail: this.detail, prices: new PriceView(this), guide: new GuideView(this), history: new HistoryView(this) };
    this.bind(); this.route(); this.records.load().then(() => { if (this.records.shared) this.draw(); });
  }
  quote(own = this.mine.own, s = this.search) { return new Quote({ models: this.cat.models, plans: this.plans, log: this.records.mine, shared: this.records.shared, tpl: s.tpl, guess: s.none ? (s.mins ? 2 : 1) : 0, steps: s.steps, qty: s.qty, minutes: s.minutes, each: s.task.each, edits: s.edits, opt: { ...s.rules(this.cat.models), own, cache: this.mine.cache, batch: this.mine.batch } }); }
  // 내 설정. 바꾼 것만 그때 저장한다. 그리면서 저장하면 두 탭이 서로 덮어쓴다.
  known(list) { const l = Array.isArray(list) ? this.ids.filter(x => list.includes(x)) : []; return l.length && l.length < this.ids.length ? l : null; }
  readMine() { const me = this.disk.get('me') || {}; this.mine = { lang: LANGS.includes(me.lang) ? me.lang : browserLang, own: Array.isArray(me.own) ? me.own.filter(x => typeof x === 'string') : [], models: this.known(me.models), cache: me.cache !== false, batch: !!me.batch }; }
  setMine(change) { Object.assign(this.mine, change); this.disk.set('me', { ...this.disk.get('me'), ...change }); }
  fresh() { const s = new Search(); s.kind = this.kind; return s; }
  sample() { const s = this.fresh(); s.ask(EXAMPLES[this.locale.i][3], []); return s; }
  // 주소가 곧 상태다. go 는 새 자리로 옮기고, sync 는 지금 자리의 주소만 고친다.
  go(page) { const h = this.search.toHash(page); if (location.hash.slice(1) === h) this.route(); else location.hash = h; }
  // 주소가 이미 바뀌었는데 route 가 아직 불리지 않았으면(at 과 다르면) 새 주소를 덮어쓰지 않는다.
  sync() { if (!['list', 'detail'].includes(this.page) || location.hash !== this.at) return; this.visits.update(this.search.text, this.visited()); try { history.replaceState(history.state, '', '#' + this.search.toHash(this.page)); this.at = location.hash; } catch { /* 주소를 못 고쳐도 화면은 맞다 */ } }
  // 지금 보고 있는 비교. 목록에서는 추천 조합을, 상세에서는 고른 조합을 적는다.
  visited() {
    const s = this.search, detail = this.page === 'detail', pick = detail ? s.pick : (this.items.find(x => x.badges.includes('rec')) || this.items[0])?.pick;
    return { hash: s.toHash(this.page), ...(pick?.length === s.steps.length ? { pick: [...pick], est: this.cost(pick) } : !detail && s.look.tab === 'plan' ? {} : { pick: [], est: 0 }) };
  }
  // 이 조합의 API 비용
  // 구독과 실제 비용 기록을 빼고 셈한, 완성까지 드는 비용. 나중에 적은 실제 비용과 견주는 데 쓴다.
  cost(pick) { const q = this.quote([]), best = q.closer(), x = { ...q.total(pick), pick }; return (best ? q.finish(x, best) : x).c / q.calib.k; }
  route() {
    this.at = location.hash; const before = this.page; this.page = this.search.fromHash(location.hash, this.cat.models); if (!this.page) this.search.filter.models = this.mine.models; this.message = this.outcome = '';
    if (this.page === 'detail') this.fill(); this.draw(); if (before !== this.page) { scrollTo(0, before === 'detail' && this.page === 'list' ? this.scroll : 0); if (before) $('main').focus({ preventScroll: true }); }
  }
  // 고른 모델이 없거나 사라졌으면 추천 조합으로 채운다.
  fill() { const s = this.search; if (s.pick?.length === s.steps.length && s.pick.every(id => this.byId[id])) return; if (s.pick) this.message = this.locale.t('replaced'); const best = this.quote().near(s.limits).items.find(x => x.badges.includes('rec'))?.pick; s.pick = s.steps.map((st, i) => (this.byId[s.pick?.[i]] ? s.pick[i] : best?.[i] || this.cat.models.find(m => can(st, m))?.id || this.ids[0])); }
  draw() {
    this.waiting = false;
    const id = document.activeElement?.id, typed = $('q') && document.activeElement === $('q') ? $('q').value : null, main = $('main');
    document.documentElement.lang = this.locale.lang; document.title = this.page && this.search.text && ['list', 'detail'].includes(this.page) ? `${this.search.text} - ${this.locale.t('title')}` : `${this.locale.t('title')} - ${this.locale.t('tagline')}`;
    $('top').innerHTML = this.frame.top(); main.className = this.page ? '' : 'home'; main.innerHTML = (this.stale ? `<p class="sub">${this.locale.t('stale')}</p>` : '') + this.views[this.page].html(); $('foot').innerHTML = this.frame.foot();
    if (typed != null && $('q')) $('q').value = typed; if (id && id !== 'main') $(id)?.focus({ preventScroll: true });
    for (const x of main.querySelectorAll('[data-some]')) x.indeterminate = true; this.sync(); this.fillTasks();
  }
  // 작업 목록을 채운다. 화면을 먼저 보여 주고 잠깐 뒤에, 그 전에 칸을 건드리면 그 자리에서 채운다.
  fillTasks() {
    const el = $('tpl'); if (!el?.dataset.fill) return; const fill = () => { if (!el.dataset.fill || !el.isConnected) return; delete el.dataset.fill; el.innerHTML = this.views.list.taskOptions(); };
    for (const k of ['pointerdown', 'touchstart', 'focus', 'keydown']) el.addEventListener(k, fill, { passive: true }); if (document.activeElement === el) fill(); else setTimeout(fill, 120);
  }
  // 숫자 칸을 읽는다. 읽을 수 없으면 null 이고 원래 값을 둔다.
  number(el, min, max = 1e9) { const v = readNumber(el.value); return v == null ? null : Math.min(max, Math.max(min, v)); }
  // 칸을 고친 직후 바로 다시 그리면 그 손짓으로 누르던 단추나 옮겨 가던 초점이 사라진다. 손짓이 끝난 뒤에 그린다.
  later() { this.waiting = true; if (!this.pressed) setTimeout(() => this.settle()); }
  settle() { if (this.waiting && !this.pressed) { this.waiting = false; this.draw(); } }
  bind() {
    addEventListener('hashchange', () => this.route()); addEventListener('storage', e => { // 다른 탭이 바꾼 것을 받는다. 입력 중이면 그 칸을 떠날 때 반영한다.
      if (e.key === 'aiprice.seen') { this.visits.refresh(); if (this.page !== 'history') return; } else if (e.key === 'aiprice.log') this.records.refresh(); else if (e.key === 'aiprice.me') { this.readMine(); if (!this.page) this.search.filter.models = this.mine.models; this.locale = new Locale(this.mine.lang, this.cat.rate); } else return;
      const el = document.activeElement; if (el?.matches?.('#main input, #main select')) el.addEventListener('blur', () => setTimeout(() => this.draw()), { once: true }); else this.draw();
    });
    document.addEventListener('submit', e => { e.preventDefault(); const text = e.target.q?.value.trim(); if (text) this.ask(text); });
    document.addEventListener('change', e => this.change(e.target)); addEventListener('pointerdown', () => { this.pressed = true; }, true); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { this.pressed = false; setTimeout(() => this.settle(), 30); }, true); document.addEventListener('click', e => this.click(e));
    addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'maxC') e.target.blur(); });
  }
  ask(text) { document.activeElement?.blur(); this.search.ask(text, this.records.mine); this.typed = null; this.search.look = { ...LOOK }; this.visits.add({ task: this.search.text, hash: this.search.toHash('list'), at: Date.now() }); this.go('list'); }
  change(el) {
    const d = el.dataset, s = this.search, f = s.filter, n = (min, max) => this.number(el, min, max); this.message = '';
    if (el.id === 'file') return this.import(el.files[0]);
    if (d.m || d.svc || 'every' in d) this.setModels(d, el.checked); else if (el.id.startsWith('plan-')) this.setMine({ own: [...this.mine.own.filter(id => this.plans.find(p => p.id === id)?.svc !== el.id.slice(5)), ...(el.value ? [el.value] : [])] }); else if (d.me) this.setMine({ [d.me]: el.checked });
    else if (el.id === 'mix') f.mix = el.value; else if (el.id === 'minP') f.minP = MIN_P.includes(+el.value) ? +el.value : START.minP; else if (el.id === 'maxC') f.maxC = this.locale.toUsd(n(0) || 0);
    else if (el.id === 'tpl') s.setTask(el.value); else if (el.id === 'qty') s.setQty(Math.round(n(1) ?? s.qty)); else if (el.id === 'mins') s.setMins(+el.value); else if (el.id === 'edits') s.turns = +el.value; else if (el.id === 'freq') s.freq = Math.round(n(1, 1e6) ?? s.freq); else if (el.id === 'sort' || el.id === 'unit') s.look[el.id] = el.value;
    else if (d.e) this.step(+el.closest('tr').dataset.i, d.e, el, n); else return;
    this.later();
  }
  // 후보 모델은 다음에 와도 그대로 둔다. 하나를 뺀 서비스는 접히지 않게 펼쳐 둔다.
  setModels({ m, svc }, on) {
    const f = this.search.filter, shown = new Set(this.search.pool(this.cat.models)), hit = x => shown.has(x) && (m ? x.id === m : svc ? x.svc === svc : true), list = this.cat.models.filter(x => (hit(x) ? on : this.search.has(x.id))).map(x => x.id); f.models = list.length === this.ids.length ? null : list;
    if (m) this.folds.set(this.byId[m].svc, true); if (f.mix === 'every' && this.search.svcs(this.cat.models).length < 2) f.mix = START.mix; this.setMine({ models: f.models });
  }
  step(i, what, el, n) {
    const s = this.search, st = s.steps[i]; if (what === 'model') { s.pick[i] = el.value; return; } s.own = true;
    if (what === 'name') st.name = el.value.trim().slice(0, 60); else if (what === 'kind') st.kind = el.value; else if (what === 'd') st.d = +el.value; else { const v = n(1); if (v == null) return; if (what === 'out') st.out = v; else { const old = at(st[what], s.qty); st[what] = old > 0 ? st[what].map(x => x * v / old) : [v, 0]; } }
  }
  async click(e) {
    const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset, s = this.search;
    // 화면 안의 이동은 직접 처리한다. 다른 화면에 끼워 넣어도 새 창이 열리지 않는다.
    const to = b.getAttribute('href'); if (to?.startsWith('#') && b.id !== 'back') { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (location.hash.replace(/^#/, '') === to.slice(1)) this.route(); else location.hash = to; return; }
    if ('ex' in d) this.ask(b.textContent); else if (d.near) { s.setTask(d.near); this.go('list'); } else if (d.tab) { s.look.tab = d.tab; this.draw(); } else if (d.view) { this.view = d.view; this.draw(); }
    else if (d.fold) { this.folds.set(d.fold, b.getAttribute('aria-expanded') !== 'true'); this.draw(); }
    else if (d.item) { this.scroll = scrollY; s.pick = [...this.items[+d.item].pick]; this.go('detail'); }
    else if (d.del) { s.steps.splice(+d.del, 1); s.pick.splice(+d.del, 1); s.own = true; this.draw(); $('name' + Math.min(+d.del, s.steps.length - 1))?.focus(); }
    else if (d.oc) { this.outcome = d.oc; this.message = ''; this.draw(); }
    else if ('forget' in d) this.forget(b);
    else if ('use' in d || 'rm' in d) await this.record(b);
    else await this[{ lang: 'swap', back: 'toList', add: 'addStep', save: 'save', share: 'share', copy: 'copy', csv: 'csv', json: 'json', export: 'export', import: 'pickFile' }[b.id]]?.(b, e);
  }
  swap() { const old = this.locale.i; this.setMine({ lang: LANGS[1 - old] }); this.locale = new Locale(this.mine.lang, this.cat.rate); const n = EXAMPLES[old].indexOf(this.search.text); if (n >= 0) this.search.text = EXAMPLES[1 - old][n]; this.message = ''; if (!this.page) this.typed = $('q').value; this.draw(); this.typed = null; }
  toList(_, e) { e.preventDefault(); this.go('list'); }
  addStep() { const s = this.search; s.steps.push({ key: -1, name: '', kind: 'write', d: 5, n: [1, 0], in: [3000, 0], out: 1000, cache: 0, live: 0 }); s.pick.push(this.cat.models.find(m => !m.media && m.id === s.pick.at(-1))?.id || this.cat.models.find(m => !m.media).id); s.own = true; this.draw(); $('name' + (s.steps.length - 1))?.select(); }
  async clip(b, key, text) { let ok = true; try { await navigator.clipboard.writeText(text); } catch { ok = false; } b.textContent = this.locale.t(ok ? 'copied' : 'copyFail'); setTimeout(() => { if (b.isConnected) b.textContent = this.locale.t(key); }, 1800); }
  share(b) { return this.clip(b, 'share', location.href); }
  copy(b) { return this.clip(b, 'copy', this.detail.text()); }
  file(name, type, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  csv() { this.file('ai-cost.csv', 'text/csv', this.detail.csv()); }
  json() { this.file('ai-cost.json', 'application/json', this.detail.json()); }
  export() { this.file('taskmeter-records.json', 'application/json', JSON.stringify({ app: 'ai-price', records: this.records.mine, seen: this.visits.mine }, null, 1)); }
  pickFile() { $('file').click(); }
  async import(file) { let n = -1; try { if (file && file.size < 5e6) { const x = JSON.parse(await file.text()), a = this.records.merge(x.records), b = this.visits.merge(x.seen); n = a < 0 && b < 0 ? -1 : Math.max(0, a) + Math.max(0, b); } } catch { /* 아래에서 알린다 */ } this.message = this.locale.t(n < 0 ? 'importFail' : 'imported', { n }); this.draw(); }
  async save(b) {
    const s = this.search, est = this.cost(s.pick), cost = this.locale.toUsd(this.number($('real'), 0) || 0);
    if (cost && (cost > est * 5 || cost < est / 5) && b.dataset.sure !== $('real').value) { b.dataset.sure = $('real').value; $('msg').textContent = this.locale.t('sure'); return; } b.disabled = true;
    const x = clean({ id: newId(), task: s.text || s.task.name[this.locale.i], tpl: s.tpl, qty: s.qty, outcome: this.outcome, bad: this.outcome === 'done' ? -1 : +$('bad').value, cost, est, v: FORMULA, at: Date.now(), steps: s.steps.map((st, i) => ({ ...st, model: s.pick[i], ver: this.byId[s.pick[i]].ver })) }, TPLS);
    const r = await this.records.add(x); if (r.local) this.visits.remove(x.task); // 결과를 남긴 일은 결과 줄 하나로 보인다
    if (r.local || r.sent) this.outcome = ''; this.message = this.locale.t(!r.local ? 'saveFail' : !this.records.api ? 'savedLocal' : r.sent ? 'savedShared' : 'notShared'); this.draw(); $('msg')?.focus({ preventScroll: true });
  }
  // 비교 목록에서 한 줄을, 줄이 정해지지 않은 단추면 모두 지운다.
  forget(b) { if (!this.sure(b)) return; const task = b.closest('tr')?.dataset.task, ok = task == null ? this.visits.clear() : this.visits.remove(task); this.message = ok ? '' : this.locale.t('delFail'); this.draw(); }
  // 지우는 단추는 한 번 더 눌러야 한다.
  sure(b) { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = this.locale.t('delSure'); return false; }
  async record(b) {
    const x = this.records.mine.find(m => m.id === b.closest('tr').dataset.id); if (!x) return;
    if ('use' in b.dataset) { this.search.text = x.task; this.search.reuse(x); this.fill(); return this.go('detail'); }
    if (!this.sure(b)) return; b.disabled = true;
    try { await this.records.remove(x.id); this.message = ''; } catch { this.message = this.locale.t('delFail'); } this.draw();
  }
}
const newId = () => crypto.randomUUID?.() || [...crypto.getRandomValues(new Uint8Array(16))].map((b, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + b.toString(16).padStart(2, '0')).join('');
// Cloudflare 에 올린 화면은 같은 주소의 통계를, 다른 곳은 stats 에 적은 주소를 쓴다.
function statsUrl() { const set = document.querySelector('meta[name=stats]')?.content; if (set) return set.replace(/\/*$/, '/'); return /(^|\.)workers\.dev$|^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !location.search.includes('local') ? 'api/' : ''; }
async function start() {
  const disk = new Disk(storage()), get = async (u, ok) => { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`${u} ${r.status}`); const x = await r.json(); if (!ok(x)) throw new Error(u); return x; };
  let stale = false; const load = async (u, ok) => { try { const x = await get(u, ok); disk.set(u, x); return x; } catch (e) { console.error(e); const old = disk.get(u); stale = true; return old && ok(old) ? old : null; } };
  const [catalog, plans] = await Promise.all([load('catalog.json', sound), load('plans.json', p => Array.isArray(p?.plans))]);
  if (!catalog) { $('main').textContent = TEXT[browserLang].loadFail; return; } window.app = new App(catalog, plans || { plans: [], checked: catalog.checked.slice(0, 10) }, disk, stale);
  // 첫 화면에서는 바로 적을 수 있게 한다. 휴대폰은 자판이 화면을 가리므로 두지 않는다.
  if (!window.app.page && matchMedia('(hover:hover) and (pointer:fine)').matches) $('q').focus({ preventScroll: true });
}
start();
