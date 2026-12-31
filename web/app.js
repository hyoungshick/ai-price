import { Quote, sortItems, clean, ability, at, calls } from './engine.js';
import { TASKS, EXAMPLES, taskById, match, amount } from './tasks.js';
import { TEXT } from './i18n.js';

const $ = id => document.getElementById(id), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), copyOf = x => JSON.parse(JSON.stringify(x));
const SERVICES = { claude: 'Claude', chatgpt: 'ChatGPT', gemini: 'Gemini', deepseek: 'DeepSeek', kimi: 'Kimi', qwen: 'Qwen', glm: 'GLM', minimax: 'MiniMax', grok: 'Grok', mistral: 'Mistral' };
const known = new Set(TASKS.map(t => t.id));

// 브라우저 저장소. 막혀 있어도 화면은 그대로 돈다.
const disk = { get(k) { try { return JSON.parse(localStorage.getItem('aiprice.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('aiprice.' + k, JSON.stringify(v)); } catch { /* 저장 없이 계속 */ } } };

// 내 기록은 이 기기에, 익명 통계는 서버에 둔다.
class Records {
  constructor() { this.mine = (disk.get('log') || []).map(x => { const c = clean(x, known); return c && { ...c, sent: !!x.sent }; }).filter(Boolean); this.shared = null; }
  async load(fresh) { try { const r = await fetch('api/stats', fresh ? { cache: 'reload' } : {}); if (r.ok) { const x = await r.json(); if (Array.isArray(x.cells) && Array.isArray(x.calib)) this.shared = x; } } catch { /* 통계 없이 계속 */ } }
  async add(x) {
    const send = { id: x.id, tpl: x.tpl, outcome: x.outcome, bad: x.bad, cost: x.cost, est: x.est, steps: x.steps.map(({ kind, d, model, ver }) => ({ kind, d, model, ver })) };
    let sent = false; try { const r = await fetch('api/results', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(send) }); sent = r.ok || r.status === 409; if (r.status === 409) x.dup = true; } catch { /* 이 기기에는 남긴다 */ }
    this.mine = [{ ...x, sent: sent && !x.dup }, ...this.mine].slice(0, 300); disk.set('log', this.mine); return sent;
  }
  async remove(id) { const x = this.mine.find(m => m.id === id); if (x?.sent) { const r = await fetch('api/results/' + id, { method: 'DELETE' }); if (!r.ok) throw new Error(String(r.status)); } this.mine = this.mine.filter(m => m.id !== id); disk.set('log', this.mine); }
}

class App {
  constructor(catalog, plans) {
    this.cat = catalog; this.plans = plans.plans; this.planDate = plans.checked; this.byId = Object.fromEntries(catalog.models.map(m => [m.id, m])); this.records = new Records();
    const s = disk.get('state') || {}, q = new URLSearchParams(location.search).get('lang');
    this.lang = ['ko', 'en'].includes(q) ? q : ['ko', 'en'].includes(s.lang) ? s.lang : /^ko/i.test(navigator.language) ? 'ko' : 'en';
    const list = (v, ok) => (Array.isArray(v) ? v.filter(ok) : []);
    this.f = { svcs: list(s.f?.svcs, x => x in SERVICES), all: !!s.f?.all, max: [0, 1, 2].includes(s.f?.max) ? s.f.max : 2, minP: [60, 70, 80, 90].includes(s.f?.minP) ? s.f.minP : 0, maxC: s.f?.maxC > 0 ? +s.f.maxC : 0, own: list(s.f?.own, x => this.plans.some(p => p.id === x)), cache: s.f?.cache !== false, batch: !!s.f?.batch };
    this.tab = 'all'; this.sort = 'rec'; this.unit = 'run'; this.view = 'simple'; this.freq = s.freq > 0 ? +s.freq : 1; this.oc = '';
    this.search(EXAMPLES[this.i][0], false); this.bind(); this.shell(); this.route();
    this.records.load().then(() => { if (this.records.shared) this.render(); });
  }
  get i() { return this.lang === 'ko' ? 0 : 1; }
  t(k, v = {}) { return TEXT[this.lang][k].replace(/\{(\w+)\}/g, (_, n) => v[n]); }
  get task() { return taskById[this.tpl]; }
  // 비용은 언어에 맞춰 원이나 달러로 적는다.
  money(usd) { if (this.lang === 'en') return '$' + (usd === 0 ? '0' : usd < .01 ? usd.toPrecision(1) : usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })); const w = usd * this.cat.rate; return (w === 0 ? '0' : w < 1 ? w.toFixed(2) : w < 100 ? w.toFixed(1) : Math.round(w).toLocaleString('ko-KR')) + '원'; }
  num(n) { return Math.round(n).toLocaleString('en-US'); }
  short(n) { return this.lang === 'ko' ? (n >= 1e8 ? (n / 1e8).toFixed(1) + '억' : n >= 1e4 ? this.num(n / 1e4) + '만' : this.num(n)) : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? this.num(n / 1e3) + 'K' : this.num(n); }
  pct(p) { return Math.round(p * 100) + '%'; }
  stepName(s) { return s.name || (s.key >= 0 && this.task.steps[s.key]?.label[this.i]) || this.t('newStep'); }
  keep() { disk.set('state', { lang: this.lang, f: this.f, freq: this.freq }); }
  quote(own = this.f.own) { return new Quote({ models: this.cat.models, plans: this.plans, log: this.records.mine, shared: this.records.shared, tpl: this.tpl, steps: this.steps, qty: this.qty, opt: { ...this.f, own } }); }
  setTask(id) { this.tpl = id; this.steps = this.task.steps.map(({ label, ...s }, key) => ({ ...copyOf(s), key, name: '' })); this.qty = amount(this.text, this.task.unit) || this.task.qty; }
  search(text, go = true) {
    const m = match(text, this.records.mine); this.text = text; this.none = !!m.none; this.past = !!m.past;
    if (m.past) this.usePast(m.past, amount(text, taskById[m.past.tpl].unit)); else this.setTask(m.task.id);
    this.pick = null; this.tab = 'all'; if (go) this.go('');
  }
  usePast(x, qty = 0) { this.tpl = x.tpl; this.qty = qty || x.qty; this.steps = x.steps.map(({ model, ver, ...s }) => copyOf(s)); }
  go(hash) { if (location.hash.slice(1) === hash) this.route(); else location.hash = hash; }
  route() {
    const h = location.hash.slice(1); this.page = ['detail', 'prices', 'history'].includes(h) ? h : ''; if (this.page === 'detail' && !this.pick) { const best = this.quote().list().find(x => x.badges.includes('rec')); this.pick = best?.pick || this.steps.map(() => this.cat.models[0].id); }
    this.render(); scrollTo(0, this.page ? 0 : this.y || 0);
  }
  shell() {
    document.documentElement.lang = this.lang; document.title = this.t('title'); $('logo').textContent = this.t('title'); $('q').placeholder = this.t('hint'); $('q').setAttribute('aria-label', this.t('hint')); $('go').textContent = this.t('search'); $('nav-prices').textContent = this.t('prices'); $('nav-history').textContent = this.t('history'); $('lang').textContent = this.t('other'); $('lang').lang = this.lang === 'ko' ? 'en' : 'ko'; $('q').value = this.text;
    $('hints').innerHTML = TASKS.slice(0, -1).map(t => `<option value="${esc(t.name[this.i])}">`).join('');
  }
  render() {
    const id = document.activeElement?.id, show = $('filters')?.classList.contains('show'), top = $('filters')?.scrollTop;
    $('main').innerHTML = { '': () => this.listPage(), detail: () => this.detailPage(), prices: () => this.pricePage(), history: () => this.historyPage() }[this.page]();
    if (show && $('filters')) { $('filters').classList.add('show'); $('filters').scrollTop = top; } if (id && id !== 'q') $(id)?.focus({ preventScroll: true }); this.keep();
  }
  check(id, on, text, data) { return `<label class="ck"><input type="checkbox" id="${id}" ${data}${on ? ' checked' : ''}>${esc(text)}</label>`; }
  // 고른 금액 기준에 맞춘 표시값
  shown(q, x) {
    if (this.unit === 'tokens') return this.short(this.steps.reduce((a, s, i) => a + q.parts(s, this.byId[x.pick[i]]).tokens, 0));
    return this.money(this.unit === 'unit' ? x.c / this.qty : this.unit === 'month' ? x.c * this.freq : x.c);
  }
  unitName(k) { return { run: this.t('perRun'), unit: this.t('perUnit', { u: this.lang === 'ko' ? '1' + this.task.unit[0] : this.task.unit[2] }), month: this.t('perMonth'), tokens: this.t('tokens') }[k]; }
  listPage() {
    const q = this.quote(), f = this.f, items = q.list({ minP: f.minP / 100, maxC: f.maxC ? f.maxC / (this.lang === 'ko' ? this.cat.rate : 1) : Infinity });
    const kinds = { all: items, mix: items.filter(x => !x.one), one: items.filter(x => x.one) }, rows = this.tab === 'plan' ? [] : sortItems(kinds[this.tab], this.sort); this.items = rows;
    const tabs = [['all', 'tabAll'], ['mix', 'tabMix'], ['one', 'tabOne'], ['plan', 'tabPlan']], used = new Set(this.cat.models.map(m => m.svc));
    const chips = [...f.svcs.map(s => [`svc:${s}`, SERVICES[s]]), f.all && f.svcs.length > 1 && ['all', this.t('mustAll')], f.max !== 2 && ['max', `${this.t('mix')} ${this.t('mix' + f.max)}`], f.minP && ['minP', `${this.t('quality')} ${this.t('over', { n: f.minP })}`], f.maxC && ['maxC', `${this.t('budget')} ${this.lang === 'ko' ? this.num(f.maxC) + '원' : '$' + f.maxC}`], ...f.own.map(o => [`own:${o}`, this.plans.find(p => p.id === o).name]), f.batch && ['batch', this.t('batch')]].filter(Boolean);
    const note = [this.none && this.t('general'), this.past && this.t('past')].filter(Boolean).join(' ');
    return `<div id="popular" class="row"><span class="sub">${this.t('popular')}</span>${EXAMPLES[this.i].map(x => `<button data-ex>${esc(x)}</button>`).join('')}</div>
<h1>${esc(this.t('results', { q: `\u201c${this.text}\u201d` }))}</h1>
<div id="cond" class="row"><label>${this.t('task')} <select id="tpl">${TASKS.map(t => `<option value="${t.id}"${t.id === this.tpl ? ' selected' : ''}>${esc(t.name[this.i])}</option>`).join('')}</select></label><label>${this.t('amount')} <input id="qty" inputmode="numeric" value="${this.qty}"> ${this.task.unit[this.i]}</label><label>${this.t('monthly')} <input id="freq" inputmode="numeric" value="${this.freq}"> ${this.t('times')}</label></div>${note ? `<p class="sub">${note}</p>` : ''}
<div id="body"><aside id="filters" aria-label="${this.t('filter')}">
<fieldset><h3>${this.t('service')}</h3>${this.check('svc-all', !f.svcs.length, this.t('all'), 'data-f="svcs"')}${Object.keys(SERVICES).filter(s => used.has(s)).map(s => this.check('svc-' + s, f.svcs.includes(s), SERVICES[s], `data-svc="${s}"`)).join('')}${f.svcs.length > 1 ? this.check('f-all', f.all, this.t('mustAll'), 'data-b="all"') : ''}</fieldset>
<fieldset><h3>${this.t('mix')}</h3>${[1, 2, 0].map(n => `<label class="ck"><input type="radio" name="max" id="max-${n}" value="${n}"${f.max === n ? ' checked' : ''}>${this.t('mix' + n)}</label>`).join('')}</fieldset>
<fieldset><h3>${this.t('quality')}</h3>${[0, 60, 70, 80, 90].map(n => `<label class="ck"><input type="radio" name="minP" id="p-${n}" value="${n}"${f.minP === n ? ' checked' : ''}>${n ? this.t('over', { n }) : this.t('all')}</label>`).join('')}</fieldset>
<fieldset><h3><label for="maxC">${this.t('budget')}</label></h3><input id="maxC" inputmode="decimal" value="${f.maxC || ''}" style="width:120px"> ${this.lang === 'ko' ? '원' : 'USD'}</fieldset>
<fieldset><h3>${this.t('own')}</h3>${this.plans.map(p => this.check('own-' + p.id, f.own.includes(p.id), p.name, `data-own="${p.id}"`)).join('')}<p class="sub" style="margin:6px 0 0">${this.t('ownNote')}</p></fieldset>
<fieldset><h3>${this.t('discount')}</h3>${this.check('f-cache', f.cache, this.t('cache'), 'data-b="cache"')}${this.check('f-batch', f.batch, this.t('batch'), 'data-b="batch"')}</fieldset>
<button id="reset">${this.t('reset')}</button><button id="apply" class="main">${this.t('done')}</button></aside>
<div><div class="tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" id="tab-${k}" data-tab="${k}" aria-selected="${this.tab === k}">${this.t(n)}${k === 'plan' ? '' : ` ${kinds[k].length}`}</button>`).join('')}</div>
${this.tab === 'plan' ? this.planTable() : `<div class="sort"><div>${[['rec', 'sortRec'], ['low', 'sortLow'], ['top', 'sortTop']].map(([k, n]) => `<button id="sort-${k}" data-sort="${k}" aria-pressed="${this.sort === k}">${this.t(n)}</button>`).join('')}</div><span class="row"><button id="open">${this.t('filter')}${chips.length ? ` ${chips.length}` : ''}</button><label>${this.t('show')} <select id="unit">${['run', 'unit', 'month', 'tokens'].map(k => `<option value="${k}"${this.unit === k ? ' selected' : ''}>${this.unitName(k)}</option>`).join('')}</select></label></span></div>
<div id="chips" class="row">${chips.map(([k, n]) => `<button data-chip="${k}">${esc(n)} ×</button>`).join('')}</div>
${rows.length ? rows.map((x, n) => `<button class="item" id="item-${n}" data-item="${n}"><span>${x.badges.map(b => `<span class="badge ${b}">${this.t(b)}</span>`).join('')}<strong>${[...new Set(x.pick)].map(id => esc(this.byId[id].name)).join(' + ')}</strong></span><span class="price"><b class="num">${this.shown(q, x)}</b><span class="sub">${this.t('success', { p: this.pct(x.p) })}</span></span>${x.one ? '' : `<ul>${this.steps.map((s, i) => `<li>${esc(this.stepName(s))} <b>${esc(this.byId[x.pick[i]].name)}</b></li>`).join('')}</ul>`}</button>`).join('') : `<p style="padding-block:30px">${this.t('none')}</p>`}`}</div></div>`;
  }
  planTable() {
    const q = this.quote([]), x = q.list().find(i => i.badges.includes('rec')), code = this.steps.some(s => s.kind === 'code'); if (!x) return `<p style="padding-block:30px">${this.t('none')}</p>`;
    const rows = this.plans.filter(p => (!p.code || code) && (!this.f.svcs.length || this.f.svcs.includes(p.svc))).map(p => { const weak = this.steps.reduce((a, s) => a * Math.max(...p.models.map(id => q.success(s, this.byId[id]))), 1) < x.p - .1, n = Math.max(1, Math.ceil(p.usd / x.c)); return { p, weak, n, now: !weak && this.freq >= n }; }).sort((a, b) => a.weak - b.weak || a.p.usd - b.p.usd);
    return `<div class="scroll"><table><thead><tr><th>${this.t('plan')}</th><th>${this.t('planModels')}</th><th></th><th class="r">${this.t('planPrice')}</th></tr></thead><tbody>${rows.map(r => `<tr><td><strong>${r.p.name}</strong></td><td>${r.p.models.map(id => esc(this.byId[id].name)).join(', ')}</td><td class="${r.now ? 'red' : 'sub'}">${r.weak ? this.t('planWeak') : r.now ? this.t('planNow') : this.t('planFrom', { n: this.num(r.n) })}</td><td class="r num"><strong>${this.money(r.p.usd)}</strong></td></tr>`).join('')}</tbody></table></div><p class="sub">${this.t('planBasis', { d: this.planDate })}</p>`;
  }
  // 상세 표의 열. 화면, 복사, CSV, JSON 이 같은 정의를 쓴다.
  columns() {
    const t = k => this.t(k), n = v => this.num(v), m = v => this.money(v);
    return [['calls', t('calls'), n, 'token'], ['input', t('input'), n, 'token'], ['cached', t('cached'), n, 'token'], ['output', t('output'), n, 'token'], ['reasoning', t('reasoning'), n, 'token'], ['tokens', t('tokens'), n, 'token'], ['inputCost', t('inputCost'), m, 'cost'], ['cachedCost', t('cachedCost'), m, 'cost'], ['outputCost', t('outputCost'), m, 'cost']].map(([k, name, f, view]) => ({ k, name, f, view }));
  }
  data() { const q = this.quote(), rows = this.steps.map((s, i) => { const m = this.byId[this.pick[i]], o = q.option(s, m), p = q.parts(s, m); return { s, m, ...p, ...(o.plan ? { inputCost: 0, cachedCost: 0, outputCost: 0 } : {}), cost: o.c, p: o.p, plan: o.plan }; }), sum = {}; for (const k of ['calls', 'input', 'cached', 'output', 'reasoning', 'tokens', 'inputCost', 'cachedCost', 'outputCost', 'cost']) sum[k] = rows.reduce((a, r) => a + r[k], 0); return { q, rows, sum, p: rows.reduce((a, r) => a * r.p, 1) }; }
  detailPage() {
    const { q, rows, sum, p } = this.data(), cols = this.columns().filter(c => this.view === 'all' || c.view === this.view), edit = this.view === 'token' || this.view === 'all', badge = q.list().find(x => x.pick.join() === this.pick.join())?.badges || [], custom = !badge.length && new Set(this.pick).size > 1 && this.edited;
    const models = this.cat.models.filter(m => !this.f.svcs.length || this.f.svcs.includes(m.svc));
    return `<p><a href="#" id="back">\u2190 ${this.t('back')}</a></p><div id="detail"><div><div class="row">${badge.map(b => `<span class="badge ${b}" style="margin:0">${this.t(b)}</span>`).join('')}<h1>${esc(custom ? this.t('custom') : [...new Set(this.pick)].map(id => this.byId[id].name).join(' + '))}</h1></div><p class="sub">${esc(this.text)}, ${this.num(this.qty)} ${this.task.unit[this.i]}</p>
<div class="seg" style="margin-bottom:8px">${[['simple', 'viewSimple'], ['cost', 'viewCost'], ['token', 'viewToken'], ['all', 'viewAll']].map(([k, n]) => `<button id="view-${k}" data-view="${k}" aria-pressed="${this.view === k}">${this.t(n)}</button>`).join('')}</div>
<div class="scroll"><table id="steps"><thead><tr><th>${this.t('step')}</th><th>${this.t('model')}</th>${edit ? `<th>${this.t('perCall')}</th><th>${this.t('perOut')}</th>` : ''}${cols.map(c => `<th${edit && c.k === 'calls' ? '' : ' class="r"'}>${c.name}</th>`).join('')}<th class="r">${this.t('cost')}</th><th class="r">${this.t('quality')}</th><th></th></tr></thead><tbody>${rows.map((r, i) => {
      const list = [...new Set([...models, r.m])].map(m => ({ m, o: q.option(r.s, m) })).sort((a, b) => a.o.c - b.o.c || b.o.p - a.o.p);
      return `<tr data-i="${i}"><td><input class="nm" id="nm${i}" data-e="name" aria-label="${this.t('step')}" value="${esc(this.stepName(r.s))}"></td><td><select id="mo${i}" data-e="model" aria-label="${this.t('model')}">${list.map(x => `<option value="${x.m.id}"${x.m === r.m ? ' selected' : ''}>${esc(x.m.name)}, ${x.o.plan ? this.t('inPlan') : this.money(x.o.c)}, ${this.pct(x.o.p)}</option>`).join('')}</select></td>${edit ? `<td><input id="in${i}" data-e="in" inputmode="numeric" aria-label="${this.t('perCall')}" value="${Math.round(at(r.s.in, this.qty))}"></td><td><input id="ou${i}" data-e="out" inputmode="numeric" aria-label="${this.t('perOut')}" value="${Math.round(r.s.out)}"></td>` : ''}${cols.map(c => edit && c.k === 'calls' ? `<td><input id="n${i}" data-e="n" inputmode="numeric" aria-label="${c.name}" value="${calls(r.s, this.qty)}"></td>` : `<td class="r num">${c.f(r[c.k])}</td>`).join('')}<td class="r num"><strong>${r.plan ? this.t('inPlan') : this.money(r.cost)}</strong></td><td class="r num">${this.pct(r.p)}</td><td class="r"><button data-del="${i}">${this.t('remove')}</button></td></tr>`; }).join('')}</tbody>${cols.length ? `<tfoot><tr><td>${this.t('sum')}</td><td></td>${edit ? '<td></td><td></td>' : ''}${cols.map(c => `<td class="${edit && c.k === 'calls' ? '' : 'r '}num">${c.f(sum[c.k])}</td>`).join('')}<td class="r num">${this.money(sum.cost)}</td><td class="r num">${this.pct(p)}</td><td></td></tr></tfoot>` : ''}</table></div>
<p><button id="add">${this.t('addStep')}</button></p>
<section id="fb"><h2>${this.t('ask')}</h2><div class="row">${[['done', 'ok'], ['part', 'part'], ['fail', 'fail']].map(([k, n]) => `<button id="oc-${k}" data-oc="${k}" aria-pressed="${this.oc === k}"${this.oc === k ? ' class="on"' : ''}>${this.t(n)}</button>`).join('')}</div>${this.oc ? `<div class="row" style="margin-top:12px">${this.oc === 'done' ? '' : `<label>${this.t('bad')} <select id="bad"><option value="-1">${this.t('unknown')}</option>${this.steps.map((s, i) => `<option value="${i}">${esc(this.stepName(s))}</option>`).join('')}</select></label>`}<label>${this.t('real')} <input id="real" inputmode="decimal" placeholder="${this.t('optional')}" style="width:100px"></label><button id="save" class="main">${this.t('save')}</button></div><p class="sub">${this.t('shareNote')}</p>` : ''}<p id="msg" class="sub" role="status">${this.msg || ''}</p></section></div>
<div class="box"><span class="sub">${this.t('perRun')}</span><b class="num">${this.money(sum.cost)}</b><span class="sub">${this.t('range', { a: this.money(sum.cost / q.calib.w), b: this.money(sum.cost * q.calib.w) })}</span><dl><dt>${this.t('quality')}</dt><dd class="num">${this.pct(p)}</dd><dt>${this.unitName('unit')}</dt><dd class="num">${this.money(sum.cost / this.qty)}</dd><dt>${this.t('perMonth')}</dt><dd class="num">${this.money(sum.cost * this.freq)}</dd><dt>${this.t('tokens')}</dt><dd class="num">${this.short(sum.tokens)}</dd><dt>${this.t('rate')}</dt><dd class="num">${this.money(sum.tokens ? sum.cost / sum.tokens * 1e6 : 0)}</dd></dl><button id="copy" class="main">${this.t('copy')}</button><button id="csv">${this.t('csv')}</button><button id="json">${this.t('json')}</button></div></div>`;
  }
  pricePage() {
    const d = this.cat.checked.slice(0, 10), usd = v => '$' + v, fresh = m => { const w = m.was; if (!w) return ''; return `${esc(w.date)} ${w.name !== m.name ? esc(w.name) + ', ' : ''}${usd(w.i)} \u2192 ${usd(m.i)}`; };
    return `<h1>${this.t('priceTitle')}</h1><p class="sub">${this.t('updated', { d })}</p><div class="scroll"><table><thead><tr><th>${this.t('model')}</th><th>${this.t('service')}</th><th class="r">${this.t('inPrice')}</th><th class="r">${this.t('cachePrice')}</th><th class="r">${this.t('outPrice')}</th><th class="r">${this.t('skill')}</th><th>${this.t('change')}</th></tr></thead><tbody>${this.cat.models.map(m => `<tr><td><strong>${esc(m.name)}</strong></td><td>${SERVICES[m.svc] || esc(m.svc)}</td><td class="r num">${usd(m.i)}</td><td class="r num">${usd(m.c)}</td><td class="r num">${usd(m.o)}</td><td class="r num">${ability(m, 'write').toFixed(1)}, ${ability(m, 'code').toFixed(1)}${m.est ? ` <span class="sub">${this.t('estimate')}</span>` : ''}</td><td class="sub num">${fresh(m)}</td></tr>`).join('')}</tbody></table></div><p class="sub">${this.t('basis')} ${this.t('planBasis', { d: this.planDate })}</p><p class="sub">${this.t('source')}: <a href="https://github.com/BerriAI/litellm">LiteLLM</a> (MIT), <a href="https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset">Arena Leaderboard Dataset</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, ${esc(this.cat.boards.webdev)}), <a href="https://frankfurter.dev">Frankfurter</a></p>`;
  }
  historyPage() {
    const l = this.records.mine; return `<h1>${this.t('history')}</h1>${l.length ? `<div class="scroll"><table id="hist"><thead><tr><th>${this.t('did')}</th><th>${this.t('result')}</th><th>${this.t('combo')}</th><th class="r">${this.t('cost')}</th><th></th></tr></thead><tbody>${l.map(x => `<tr data-id="${esc(x.id)}"><td>${esc(x.task)}<br><span class="sub">${new Date(x.at).toLocaleDateString(this.lang)}</span></td><td>${this.t({ done: 'ok', part: 'part', fail: 'fail' }[x.outcome])}</td><td>${[...new Set(x.steps.map(s => this.byId[s.model]?.name).filter(Boolean))].map(esc).join(' + ')}</td><td class="r num">${this.money(x.cost || x.est)}${x.cost ? ` <span class="sub">${this.t('actual')}</span>` : ''}</td><td class="r"><button data-use>${this.t('use')}</button> <button data-rm>${this.t('del')}</button></td></tr>`).join('')}</tbody></table></div><p id="msg" class="sub" role="status"></p>` : `<p>${this.t('noHistory')}</p>`}`;
  }
  table() { const { rows, sum, p } = this.data(), head = [this.t('step'), this.t('model'), ...this.columns().map(c => c.name), this.t('cost'), this.t('quality')].map((x, i) => (i >= 8 && i <= 11 ? `${x} (USD)` : x)), line = (a, b, r, q) => [a, b, ...this.columns().map(c => +r[c.k].toPrecision(6)), +r.cost.toPrecision(6), +q.toFixed(3)]; return [head, ...rows.map(r => line(this.stepName(r.s), r.m.name, r, r.p)), line(this.t('sum'), '', sum, p)]; }
  download(name, type, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  value(el, min = 0) { const v = parseFloat(el.value.replace(/[,\s$원]/g, '')); return Number.isFinite(v) ? Math.max(min, Math.min(1e9, v)) : min; }
  changed() { this.msg = ''; this.render(); }
  bind() {
    addEventListener('hashchange', () => this.route());
    $('find').onsubmit = e => { e.preventDefault(); const v = $('q').value.trim().slice(0, 200); if (v) { $('q').blur(); this.y = 0; this.search(v); } };
    $('lang').onclick = () => { const old = this.lang; this.lang = old === 'ko' ? 'en' : 'ko'; const n = EXAMPLES[old === 'ko' ? 0 : 1].indexOf(this.text); if (n >= 0) this.text = EXAMPLES[this.i][n]; if (this.f.maxC) this.f.maxC = this.lang === 'ko' ? Math.round(this.f.maxC * this.cat.rate) : +(this.f.maxC / this.cat.rate).toFixed(2); this.shell(); this.changed(); };
    $('logo').onclick = () => { this.y = 0; };
    $('main').addEventListener('change', e => this.onChange(e.target)); $('main').addEventListener('click', e => this.onClick(e.target, e));
    addEventListener('keydown', e => { if (e.key === 'Escape') $('filters')?.classList.remove('show'); });
  }
  onChange(el) {
    const d = el.dataset, f = this.f, flip = (l, v) => (el.checked ? [...l, v] : l.filter(x => x !== v));
    if (d.svc) f.svcs = flip(f.svcs, d.svc); else if (d.f === 'svcs') f.svcs = []; else if (d.own) f.own = flip(f.own, d.own); else if (d.b) f[d.b] = el.checked; else if (el.name === 'minP' || el.name === 'max') f[el.name] = +el.value; else if (el.id === 'maxC') f.maxC = this.value(el);
    else if (el.id === 'tpl') { this.setTask(el.value); this.none = this.past = false; } else if (el.id === 'qty') this.qty = Math.round(this.value(el, 1)); else if (el.id === 'freq') this.freq = Math.round(this.value(el, 1)); else if (el.id === 'unit') this.unit = el.value;
    else if (d.e) { const i = +el.closest('tr').dataset.i, s = this.steps[i]; if (d.e === 'name') s.name = el.value.trim().slice(0, 60); else if (d.e === 'model') { this.pick[i] = el.value; this.edited = true; } else if (d.e === 'out') s.out = this.value(el, 1); else { const v = this.value(el, 1), old = at(s[d.e], this.qty); s[d.e] = old > 0 ? s[d.e].map(x => x * v / old) : [v, 0]; } } else return;
    if (f.svcs.length < 2) f.all = false; this.changed();
  }
  async onClick(el, e) {
    const b = el.closest('button,a'); if (!b) return; const d = b.dataset;
    if ('ex' in d) { $('q').value = b.textContent; this.search(b.textContent); } else if (d.tab) { this.tab = d.tab; this.render(); } else if (d.sort) { this.sort = d.sort; this.render(); } else if (d.view) { this.view = d.view; this.render(); }
    else if (d.item) { this.y = scrollY; this.pick = [...this.items[+d.item].pick]; this.edited = false; this.oc = this.msg = ''; this.go('detail'); }
    else if (d.chip) { const [k, v] = d.chip.split(':'), f = this.f; if (k === 'svc') f.svcs = f.svcs.filter(x => x !== v); else if (k === 'own') f.own = f.own.filter(x => x !== v); else f[k] = { all: false, batch: false, max: 2 }[k] ?? 0; if (f.svcs.length < 2) f.all = false; this.render(); }
    else if (b.id === 'reset') { this.f = { svcs: [], all: false, max: 2, minP: 0, maxC: 0, own: [], cache: true, batch: false }; this.render(); } else if (b.id === 'open') { $('filters').classList.add('show'); $('svc-all').focus(); } else if (b.id === 'apply') { $('filters').classList.remove('show'); $('open')?.focus(); }
    else if (d.del) { this.steps.splice(+d.del, 1); this.pick.splice(+d.del, 1); this.edited = true; this.changed(); } else if (b.id === 'add') { this.steps.push({ key: -1, name: '', kind: 'write', d: 5, n: [1, 0], in: [3000, 0], out: 1000, cache: 0, live: 0 }); this.pick.push(this.pick[this.pick.length - 1] || this.quote().allowed[0].id); this.edited = true; this.changed(); $('nm' + (this.steps.length - 1)).select(); }
    else if (d.oc) { this.oc = d.oc; this.changed(); } else if (b.id === 'save') await this.save(b);
    else if (b.id === 'copy') { const { sum, p } = this.data(), text = [`${this.text} (${this.num(this.qty)} ${this.task.unit[this.i]})`, ...this.steps.map((s, i) => `- ${this.stepName(s)}: ${this.byId[this.pick[i]].name}`), `${this.t('cost')}: ${this.money(sum.cost)}`, `${this.t('quality')}: ${this.pct(p)}`].join('\n'); try { await navigator.clipboard.writeText(text); b.textContent = this.t('copied'); } catch { b.textContent = this.t('copyFail'); } setTimeout(() => { b.textContent = this.t('copy'); }, 1800); }
    else if (b.id === 'csv') this.download('ai-quote.csv', 'text/csv', '\ufeff' + this.table().map(r => r.map(v => { v = String(v); if (/^[=+\-@\t]/.test(v) && !Number.isFinite(+v)) v = `'${v}`; return `"${v.replace(/"/g, '""')}"`; }).join(',')).join('\r\n'));
    else if (b.id === 'json') { const { rows, sum, p } = this.data(); this.download('ai-quote.json', 'application/json', JSON.stringify({ task: this.text, type: this.tpl, amount: this.qty, checked: this.cat.checked, currency: 'USD', steps: rows.map(({ s, m, plan, ...r }) => ({ step: this.stepName(s), model: m.name, plan, ...r })), total: { ...sum, p } }, null, 2)); }
    else if ('use' in d || 'rm' in d) { const x = this.records.mine.find(m => m.id === b.closest('tr').dataset.id); if (!x) return; if ('use' in d) { this.text = x.task; this.none = this.past = false; this.usePast(x); this.pick = x.steps.map(s => (this.byId[s.model] ? s.model : this.cat.models[0].id)); this.edited = false; this.oc = this.msg = ''; $('q').value = x.task; this.go('detail'); } else if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = this.t('delSure'); } else { b.disabled = true; try { await this.records.remove(x.id); await this.records.load(true); this.render(); } catch { b.disabled = false; $('msg').textContent = this.t('delFail'); } } }
  }
  async save(b) {
    if (!this.steps.length) return; b.disabled = true; const q = this.quote([]), est = this.steps.reduce((a, s, i) => a + q.parts(s, this.byId[this.pick[i]], true).cost, 0);
    const x = clean({ id: crypto.randomUUID(), task: this.text, tpl: this.tpl, qty: this.qty, outcome: this.oc, bad: this.oc === 'done' ? -1 : +$('bad').value, cost: this.value($('real')), est, at: Date.now(), steps: this.steps.map((s, i) => ({ ...s, model: this.pick[i], ver: this.byId[this.pick[i]].ver })) }, known);
    const sent = await this.records.add(x); this.oc = ''; this.msg = this.t(sent ? 'saved' : 'savedLocal'); if (sent) await this.records.load(true); this.render();
  }
}
try { const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); }; const [c, p] = await Promise.all([get('catalog.json'), get('plans.json')]); window.app = new App(c, p); }
catch (e) { console.error(e); $('main').textContent = TEXT[/^ko/i.test(navigator.language) ? 'ko' : 'en'].loadFail; }
