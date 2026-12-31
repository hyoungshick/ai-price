// 쪽마다 HTML 을 만든다. 상태는 app 에서 읽기만 한다. 밖에서 온 글은 모두 esc 를 거친다.
import { ability, at, calls, sortItems, KINDS, NEAR, WORTH } from './engine.js';
import { TASKS, CORE, PRESETS, GENERICS, EXAMPLES, taskById } from './tasks.js';
import { GROUPS } from './presets.js';
import { MIN_P, MINUTES, START } from './state.js';
export const SERVICES = { claude: 'Claude', chatgpt: 'ChatGPT', gemini: 'Gemini', deepseek: 'DeepSeek', kimi: 'Kimi', qwen: 'Qwen', glm: 'GLM', minimax: 'MiniMax', grok: 'Grok', mistral: 'Mistral' };
const SITES = { claude: 'https://claude.ai', chatgpt: 'https://chatgpt.com', gemini: 'https://gemini.google.com', deepseek: 'https://chat.deepseek.com', kimi: 'https://www.kimi.com', qwen: 'https://chat.qwen.ai', glm: 'https://chat.z.ai', minimax: 'https://agent.minimax.io', grok: 'https://grok.com', mistral: 'https://chat.mistral.ai' };
export const LEVELS = [3, 5, 6.5, 7.5];
const innerWide = () => globalThis.innerWidth > 700;
export const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const options = (list, now) => list.map(([v, name]) => `<option value="${esc(v)}"${v === now ? ' selected' : ''}>${esc(name)}</option>`).join('');
const REPO = 'https://github.com/hyoungshick/ai-price';

class View {
  constructor(app) { this.app = app; }
  get l() { return this.app.locale; } get s() { return this.app.search; }
  t(k, v) { return this.l.t(k, v); }
  names(ids) { return [...new Set(ids)].map(id => esc(this.app.byId[id].name)).join(' + '); }
  stamp() { const c = this.app.cat; return `${this.t('stamp', { d: `<time datetime="${esc(c.checked)}">${this.l.when(c.checked)}</time>`, a: this.l.ago(c.checked) })}`; }
  form() { return `<form class="find" role="search"><input id="q" name="q" type="search" enterkeyhint="go" autocomplete="off" maxlength="200" list="hints" placeholder="${this.t('hint')}" aria-label="${this.t('hint')}" value="${esc(this.app.typed ?? (this.app.page ? this.s.text : ''))}"><datalist id="hints">${TASKS.filter(t => !t.generic && t.id !== 'general').map(t => `<option value="${esc(t.name[this.l.i])}">`).join('')}</datalist><button class="main">${this.t('go')}</button></form>`; }
  check(id, on, text, data, some = false) { return `<label class="ck"><input type="checkbox" id="${id}" ${data}${on ? ' checked' : ''}${some ? ' data-some' : ''}><span>${esc(text)}</span></label>`; }
  // 이름, 칸, 단위를 한 묶음으로 만든다. 모든 입력이 이것을 거친다.
  field(id, name, body, unit = '') { return `<div class="field"><label for="${id}">${name}</label>${unit ? `<span class="unit">${body}<span>${unit}</span></span>` : body}</div>`; }
  select(id, list, now, base = now) { return `<select id="${id}"${now === base ? '' : ' class="set"'}>${options(list, now)}</select>`; }
  fold(key, open, label, text = '') { return `<button class="fold" id="fold-${key}" data-fold="${key}" aria-expanded="${open}"${text ? '' : ` aria-label="${esc(label)}"`}>${esc(text)}</button>`; }
  // 후보 모델. 첫 화면과 결과 화면의 같은 자리에 같은 모양으로 둔다. 모델이 많은 서비스는 넓은 화면에서 펼쳐 둔다.
  candidates() {
    const { app, s } = this, on = id => s.has(id), all = app.cat.models, n = all.filter(m => on(m.id)).length, short = (m, l) => { const p = SERVICES[m.svc] + ' ', plain = l.every(x => !x.name.startsWith(p) || /^[a-z]/i.test(x.name.slice(p.length))); return plain && m.name.startsWith(p) ? m.name.slice(p.length) : m.name; };
    return `<div class="list${n && n < all.length ? ' some' : ''}"><div class="head"><h2>${this.t('models')}</h2>${this.check('every', n === all.length, n && n < all.length ? this.t('nModels', { n }) : this.t('all'), 'data-every', n > 0 && n < all.length)}</div><div class="models">${Object.keys(SERVICES).map(k => [k, all.filter(m => m.svc === k)]).filter(([, l]) => l.length).map(([k, l]) => {
      const c = l.filter(m => on(m.id)).length, some = c > 0 && c < l.length, open = app.folds.get(k) ?? (some || (l.length > 2 && innerWide()));
      return `<div class="svc${open ? '' : ' folded'}" role="group" aria-label="${SERVICES[k]}"><div class="top">${this.fold(k, open, this.t('modelsOf', { s: SERVICES[k] }))}${this.check('svc-' + k, c === l.length, SERVICES[k], `data-svc="${k}"`, some)}</div><div class="kids">${l.map(m => this.check('m-' + m.id, on(m.id), short(m, l), `data-m="${m.id}" aria-label="${esc(m.name)}"`)).join('')}</div></div>`; }).join('')}</div></div>`;
  }
  // 표시가 붙은 까닭. 추천은 먼저 해 보고 실패하면 품질 우선으로 넘길 때의 결과를 함께 적는다.
  why(x) {
    const l = this.marks(x), { redo: r } = x; if (!l.length) return '';
    const text = b => (b === 'top' && l.includes('rec') && !r.again ? '' : b !== 'rec' ? this.t('why_' + b) : r.again ? this.t(r.best.c ? 'redo' : 'redoFree', { p: this.l.pct(r.p), c: this.l.money(r.c), t: this.l.money(r.best.c) }) : l.includes('top') ? this.t('why_rec') : '');
    return `<span class="steps">${l.map(text).filter(Boolean).map(t => `<span>${t}</span>`).join('')}</span>`;
  }
  // 셋 중 하나도 성공하기 어려운 조합에는 추천 표시를 붙이지 않는다.
  badges(list) { return list.map(b => `<span class="badge${b === 'rec' ? ' on' : ''}">${this.t(b)}</span>`).join(''); }
  marks(x) { return x && x.p >= .33 ? x.badges : []; }
  // 구독 사용량. 회사가 한도를 토큰 수로 공개하지 않으므로 API 로 환산한 금액과 월 요금에 견준 비율로 보여 준다.
  share(u, k = 1) { const v = u.worth * k / u.plan.usd; return v < .001 ? this.t('tiny') : (v * 100).toFixed(v < .1 ? 1 : 0) + '%'; }
  usage(u, k = 1) { return this.t('planUse', { p: u.plan.name, n: this.l.rough(u.tokens * k), c: this.l.money(u.worth * k), s: this.share(u, k) }); }
  // 들어가는 토큰과 나오는 토큰은 값이 다르므로 나누어 센다. 추론 토큰은 나오는 쪽 값이다.
  tokens(rows) { const sum = f => rows.reduce((a, r) => a + f(r), 0), a = sum(r => r.input + r.cached), b = sum(r => r.output + r.reasoning); return { in: a, out: b, all: a + b }; }
  stepName(s) { return s.name || (s.key >= 0 && this.s.task.steps[s.key]?.label[this.l.i]) || this.t('newStep'); }
  unitName(k) { const u = this.s.task.unit; return { run: this.t('perRun'), unit: this.t('perUnit', { u: this.l.lang === 'ko' ? this.l.count(1, u) : u[2] }), month: this.t('perMonth'), tokens: this.t('tokens') }[k]; }
}
export class Frame extends View {
  top() { const home = !this.app.page; return `<div class="bar">${home ? '' : `<a class="logo" href="#">${this.t('title')}</a>${this.form()}`}<nav><a href="#prices">${this.t('navPrices')}</a><a href="#history">${this.t('navHistory')}</a><button id="lang" lang="${this.l.lang === 'ko' ? 'en' : 'ko'}" aria-label="${this.t('otherLabel')}">${this.t('other')}</button></nav></div>`; }
  foot() { return `<div>${['', 'history'].includes(this.app.page) ? `<span>${this.stamp()}</span>` : ''}<a href="#guide">${this.t('guide')}</a><a href="${REPO}">GitHub</a><a href="${REPO}/issues">${this.t('report')}</a></div>`; }
}
export class HomeView extends View {
  html() { return `<div class="cols"><aside id="side">${this.candidates()}</aside><div class="hero"><h1 class="logo">${this.t('title')}</h1><p class="sub">${this.t('lead')}</p>${this.form()}<div class="ex">${EXAMPLES[this.l.i].map(x => `<button data-ex>${esc(x)}</button>`).join('')}</div></div></div>`; }
}
export class ListView extends View {
  // 고른 기준의 값과, 그 값을 풀어 주는 한 줄
  shown(q, x) {
    const { s, l } = this, u = s.unit; if (u !== 'tokens') return { main: x.c === 0 ? this.t('free') : l.money(u === 'unit' ? x.c / s.qty : u === 'month' ? x.c * s.freq : x.c), more: u === 'run' ? '' : u === 'month' ? this.t('monthOf', { n: l.num(s.freq) }) : this.unitName(u) };
    const t = this.tokens(s.steps.map((st, i) => q.parts(st, this.app.byId[x.pick[i]]))); return { main: this.t('nTokens', { n: l.rough(t.all) }), more: this.t('inOut', { a: l.rough(t.in), b: l.rough(t.out) }) };
  }
  // 왼쪽 칸. 무엇을 비교할지와 어떤 조건으로 거를지를 한 줄씩 둔다.
  side() {
    const { app, s } = this, f = s.filter, me = app.mine, mixes = s.mixes(app.cat.models), pick = (...a) => this.select(...a), sale = [s.steps.some(x => x.cache) && 'cache', s.steps.some(x => !x.live) && 'batch'].filter(Boolean);
    const more = (key, name, set, body) => { const open = app.folds.get(key) ?? set; return `<div class="svc${open ? '' : ' folded'}"><div class="top">${this.fold(key, open, name, name)}</div><div class="kids">${body}</div></div>`; };
    return `<aside id="side"${app.folds.get('side') ? '' : ' class="shut"'}>${this.fold('side', !!app.folds.get('side'), '', this.t('sideOpen'))}<div class="body">${this.candidates()}${s.look.tab === 'plan' ? '' : `<div class="opts">
${mixes.length ? this.field('mix', this.t('mix'), pick('mix', mixes.map(k => [k, this.t('mix_' + k)]), f.mix, START.mix)) : ''}
${this.field('minP', this.t('rate'), pick('minP', MIN_P.map(n => [n, n ? this.t('over', { n }) : this.t('any')]), f.minP, START.minP))}
${this.field('maxC', this.t('budget'), `<input id="maxC"${f.maxC ? ' class="set"' : ''} inputmode="decimal" placeholder="${this.t('any')}" value="${f.maxC ? this.l.fromUsd(f.maxC) : ''}">`)}
<p class="sub" style="margin-bottom:12px">${this.t('again')}</p>
${more('own', this.t('own'), app.plans.some(p => me.own.includes(p.id)), `<p class="sub">${this.t('ownNote')}</p>` + app.plans.map(p => this.check('own-' + p.id, me.own.includes(p.id), p.name, `data-own="${p.id}"`)).join(''))}
${sale.length ? more('sale', this.t('sale'), !me.cache || me.batch, sale.map(k => this.check(k, me[k], this.t(k), `data-me="${k}"`)).join('')) : ''}</div>`}</div></aside>`;
  }
  html() {
    if (this.s.unsupported) return `<h1>${esc(this.s.text)}</h1><p>${this.t('unsupported')}</p><div class="ex" style="justify-content:flex-start">${EXAMPLES[this.l.i].map(x => `<button data-ex>${esc(x)}</button>`).join('')}</div>`;
    const { app, s } = this, { tab, sort } = s.look, unit = s.unit, f = s.filter, q = app.quote(), exact = q.list({ minP: f.minP / 100, maxC: f.maxC || Infinity }), items = exact.length ? exact : q.list({ maxC: f.maxC || Infinity }).length ? q.list({ maxC: f.maxC || Infinity }) : q.list(), rows = tab === 'plan' ? [] : sortItems(items, sort); app.items = rows;
    const mine = app.plans.some(p => app.mine.own.includes(p.id)), note = [s.past ? this.t('past') : '', s.task.each && s.qty > 1 ? this.t('eachNote') : '', s.tpl === 'game' ? this.t('gameNote') : '', mine && tab !== 'plan' && s.steps.some(x => !q.chatable(x)) ? this.t('ownMany') : ''].filter(Boolean).join(' ');
    return `<div class="cols">${this.side()}<div><h1>${esc(s.text || s.task.name[this.l.i])}</h1>
<div id="cond">${this.field('tpl', this.t('task'), this.tasks())}${this.field('qty', this.l.lang === 'ko' && s.task.unit[5] || this.t('amount'), `<input id="qty" inputmode="numeric" value="${this.l.num(s.qty)}">`, s.task.unit[this.l.i])}${this.field('mins', this.t(s.task.each && s.qty > 1 ? 'humanEach' : 'human'), this.select('mins', [[0, this.t('about', { t: this.l.time(s.auto) })], ...[...new Set([...MINUTES, ...(s.mins ? [s.mins] : [])])].sort((a, b) => a - b).map(m => [m, this.l.time(m)])], s.mins, 0))}${tab === 'plan' || unit === 'month' ? this.field('freq', this.t('monthly'), `<input id="freq" inputmode="numeric" value="${this.l.num(s.freq)}">`, this.t('times')) : ''}</div>${this.guess()}${note ? `<p class="sub">${note}</p>` : ''}
<div class="tabs">${[['api', 'tabApi'], ['plan', 'tabPlan']].map(([k, n]) => `<button id="tab-${k}" data-tab="${k}" aria-pressed="${tab === k}">${this.t(n)}</button>`).join('')}</div>
${tab === 'plan' ? this.plans() : `<div class="row" id="bar"><span class="sub">${this.stamp()}<br>${this.t('estimate')} <a href="#guide">${this.t('estimateLink')}</a></span><span class="row"><select id="sort" aria-label="${this.t('sort')}">${options([['rec', this.t('sortRec')], ['low', this.t('sortLow')], ['top', this.t('sortTop')]], sort)}</select><select id="unit" aria-label="${this.t('show')}">${options(s.units.map(k => [k, this.unitName(k)]), unit)}</select></span></div>
${exact.length ? '' : this.short(q, items)}
${rows.map((x, n) => `<button class="item${this.marks(x).includes('rec') ? ' best' : ''}" id="item-${n}" data-item="${n}"><span>${this.badges(this.marks(x))}<strong>${this.names(x.pick)}</strong></span><span class="price"><b class="num">${this.shown(q, x).main}</b>${this.shown(q, x).more ? `<span class="sub">${this.shown(q, x).more}</span>` : ''}<span class="sub">${this.t('success', { p: this.l.pct(x.p) })}</span></span>${this.why(x)}${q.planUse(x.pick).map(u => `<span class="steps">${this.usage(u, { unit: 1 / s.qty, month: s.freq }[unit] || 1)}</span>`).join('')}${x.one ? '' : `<span class="steps">${s.steps.map((st, i) => `<span>${esc(this.stepName(st))}: ${esc(app.byId[x.pick[i]].name)}</span>`).join('')}</span>`}</button>`).join('') || this.empty()}`}</div></div>`;
  }
  // 작업 목록. 자주 쓰는 것, 분야별, 일반 순서로 묶는다.
  tasks() {
    const { i } = this.l, list = l => l.map(t => [t.id, t.name[i]]), part = (name, l) => `<optgroup label="${esc(name)}">${options(list(l), this.s.tpl)}</optgroup>`;
    return `<select id="tpl">${part(this.t('often'), CORE.filter(t => t.id !== 'general'))}${GROUPS.map(g => part(g[i], PRESETS.filter(t => t.group[1] === g[1]))).join('')}${part(this.t('others'), [...GENERICS, taskById.general])}</select>`;
  }
  // 어떤 작업으로 보았는지 밝히고, 가까운 다른 작업을 고르게 한다.
  guess() {
    const { s, l } = this, near = s.near; if (!s.none && !near.length) return '';
    return `<div id="guess"><span class="sub">${this.t(s.none ? 'guessNone' : 'guess1', { t: esc(s.task.name[l.i]) })}${near.length ? ' ' + this.t('guessPick') : ''}</span>${near.length ? `<div class="ex">${near.map(id => `<button data-near="${id}">${esc(taskById[id].name[l.i])}</button>`).join('')}</div>` : ''}</div>`;
  }
  empty() { return `<p style="padding-block:32px;text-align:center">${this.t(this.app.cat.models.some(m => this.s.has(m.id)) ? 'none' : 'noModels')}</p>`; }
  // 조건에 맞는 것이 없으면 까닭과 할 수 있는 일을 적고, 그 아래에 가장 가까운 조합을 보여 준다.
  short(q, items) {
    if (!items.length) return ''; const { s, l } = this, f = s.filter, over = f.maxC && items.every(x => x.c > f.maxC), hard = s.steps.reduce((a, b) => (b.d > a.d ? b : a));
    const text = over ? [this.t('shortC', { c: l.money(f.maxC), x: l.money(Math.min(...items.map(x => x.c))) })] : [this.t('shortP', { m: f.minP, t: l.time(s.minutes), p: l.pct(Math.max(...items.map(x => x.p))) }), s.steps.length > 1 ? this.t('shortHard', { s: esc(this.stepName(hard)) }) : '', this.t('shortTip')];
    return `<div class="note" id="short" role="status">${text.filter(Boolean).map((t, i) => `<p${i ? ' class="sub"' : ''}>${t}</p>`).join('')}</div>`;
  }
  plans() {
    const { app, s } = this, q = app.quote([]), best = q.list().find(i => i.badges.includes('rec')), code = s.steps.some(x => x.kind === 'code'); if (!best) return this.empty();
    const rows = app.plans.filter(p => (!p.code || code) && p.models.some(id => s.has(id))).map(p => { const weak = s.steps.reduce((a, x) => a * Math.max(...p.models.map(id => q.success(x, app.byId[id]))), 1) < best.p - .1, n = Math.max(1, Math.floor(p.usd / best.c)), many = !s.steps.every(x => q.chatable(x, Math.max(n, s.freq))); return { p, weak, many, n, now: s.freq > n, own: app.mine.own.includes(p.id) }; }).sort((a, b) => (a.weak || a.many) - (b.weak || b.many) || a.p.usd - b.p.usd);
    return `<table class="stack"><thead><tr><th>${this.t('plan')}</th><th>${this.t('planModels')}</th><th>${this.t('planVs')}</th><th class="r">${this.t('planPrice')}</th></tr></thead><tbody>${rows.map(r => `<tr><td data-l="${this.t('plan')}"><span>${r.p.name}${r.own ? ` <span class="badge">${this.t('using')}</span>` : ''}</span></td><td data-l="${this.t('planModels')}">${r.p.models.map(id => esc(app.byId[id].name)).join(', ')}</td><td data-l="${this.t('planVs')}">${r.weak ? this.t('planWeak') : r.many ? this.t('planMany') : r.now ? `<b>${this.t('planNow')}</b>` : this.t('planFrom', { n: this.l.num(r.n) })}</td><td class="r num" data-l="${this.t('planPrice')}">${this.l.money(r.p.usd)}</td></tr>`).join('')}</tbody></table><p class="sub">${this.t('planNote')} ${this.t('stampPlans', { d: this.l.day(app.planDate) })}</p>`;
  }
}
export class DetailView extends View {
  // 표의 열. 화면과 내보내기가 같은 정의를 쓴다.
  columns() { const n = v => this.l.num(v), m = v => this.l.money(v); return [['calls', n, 0], ['input', n, 0], ['cached', n, 0], ['output', n, 0], ['reasoning', n, 0], ['tokens', n, 0], ['inputCost', m, 1], ['cachedCost', m, 1], ['outputCost', m, 1]].map(([k, f, cost]) => ({ k, f, cost, name: this.t(k) })); }
  data() {
    const { app, s } = this, q = app.quote(), rows = s.steps.map((st, i) => { const m = app.byId[s.pick[i]], o = q.option(st, m), p = q.parts(st, m); return { s: st, m, ...p, ...(o.plan ? { inputCost: 0, cachedCost: 0, outputCost: 0 } : {}), cost: o.c, p: o.p, plan: o.plan, seen: q.evidence(st, m) }; }), sum = {};
    for (const k of [...this.columns().map(c => c.k), 'cost']) sum[k] = rows.reduce((a, r) => a + r[k], 0); return { q, rows, sum, p: rows.reduce((a, r) => a * r.p, 1), seen: rows.length ? Math.max(...rows.map(r => r.seen)) : 0 };
  }
  html() {
    const { app, s } = this, { q, rows, sum, p, seen } = this.data(), view = app.view, edit = view === 'token' || view === 'all', cols = this.columns().filter(c => view === 'all' || (view === 'cost' && c.cost)), badge = this.marks(q.list().find(x => x.pick.join() === s.pick.join())), td = (k, v, c = '') => `<td data-l="${this.t(k)}"${c ? ` class="${c}"` : ''}>${v}</td>`;
    const F = q.frontier(), redo = F.length && rows.length ? q.redo({ pick: s.pick, c: sum.cost, u: sum.cost, p }, q.best(F)) : null;
    const models = app.cat.models.filter(m => s.has(m.id)), num = (i, e, v, k) => td(k, `<input id="${e}${i}" data-e="${e}" inputmode="numeric" aria-label="${this.t(k)}" value="${v}">`), near = d => LEVELS.reduce((a, b) => (Math.abs(b - d) < Math.abs(a - d) ? b : a));
    const line = (r, i) => { const list = [...new Set([...models, r.m])].map(m => ({ m, o: q.option(r.s, m) })).sort((a, b) => a.o.u - b.o.u || b.o.p - a.o.p);
      return `<tr data-i="${i}">${td('step', edit ? `<input class="nm" id="name${i}" data-e="name" maxlength="60" aria-label="${this.t('step')}" value="${esc(this.stepName(r.s))}">` : esc(this.stepName(r.s)))}${td('model', `<select id="model${i}" data-e="model" aria-label="${esc(this.stepName(r.s))} ${this.t('model')}">${list.map(x => `<option value="${x.m.id}"${x.m === r.m ? ' selected' : ''}>${esc(x.m.name)} (${x.o.plan ? this.t('inPlan') : this.l.money(x.o.c)}, ${this.l.pct(x.o.p)})</option>`).join('')}</select>`)}${edit ? td('kind', `<select id="kind${i}" data-e="kind" aria-label="${this.t('kind')}">${options(KINDS.map(k => [k, this.t(k)]), r.s.kind)}</select>`) + td('level', `<select id="d${i}" data-e="d" aria-label="${this.t('level')}">${options(LEVELS.map(d => [d, this.t('level' + String(d).replace('.', ''))]), near(r.s.d))}</select>`) + num(i, 'n', calls(r.s, s.qty), 'calls') + num(i, 'in', Math.round(at(r.s.in, s.qty)), 'perCall') + num(i, 'out', Math.round(r.s.out), 'perOut') : ''}${cols.filter(c => c.k !== 'calls').map(c => td(c.k, c.f(r[c.k]), 'r num')).join('')}${td('cost', r.plan ? this.t('inPlan') : this.l.money(r.cost), 'r num')}${td('stepRate', this.l.pct(r.p), 'r num')}${edit ? `<td class="r"><button data-del="${i}">${this.t('remove')}</button></td>` : ''}</tr>`; };
    const head = cols.filter(c => c.k !== 'calls');
    return `<a href="#" id="back">\u2190 ${this.t('back')}</a><h1 style="margin-top:8px">${this.badges(badge)}${this.names(s.pick) || this.t('custom')}</h1><p class="sub" style="margin:4px 0 0">${esc(s.text || s.task.name[this.l.i])} (${this.l.count(s.qty, s.task.unit)})</p><div id="detail"${edit ? ' class="wide"' : ''}><div>
<div class="tabs">${[['simple', 'viewSimple'], ['cost', 'viewCost'], ['token', 'viewToken'], ['all', 'viewAll']].map(([k, n]) => `<button id="view-${k}" data-view="${k}" aria-pressed="${view === k}">${this.t(n)}</button>`).join('')}</div>
<div class="scroll"><table id="steps" class="stack"><thead><tr><th>${this.t('step')}</th><th>${this.t('model')}</th>${edit ? ['kind', 'level', 'calls', 'perCall', 'perOut'].map(k => `<th>${this.t(k)}</th>`).join('') : ''}${head.map(c => `<th class="r">${c.name}</th>`).join('')}<th class="r">${this.t('cost')}</th><th class="r">${this.t('stepRate')}</th>${edit ? '<th></th>' : ''}</tr></thead><tbody>${rows.map(line).join('')}</tbody>${(cols.length || edit) && rows.length ? `<tfoot><tr><td>${this.t('sum')}</td><td></td>${edit ? `<td></td><td></td>${td('calls', this.l.num(sum.calls), 'num')}<td></td><td></td>` : ''}${head.map(c => td(c.k, c.f(sum[c.k]), 'r num')).join('')}${td('cost', this.l.money(sum.cost), 'r num')}${td('rate', this.l.pct(p), 'r num')}${edit ? '<td></td>' : ''}</tr></tfoot>` : ''}</table></div>
${edit && rows.length < 12 ? `<p><button id="add">${this.t('addStep')}</button></p>` : ''}
<h2>${this.t('ask')}</h2><p class="sub" style="margin:0 0 12px">${this.t('askNote')}</p><div class="row">${[['done', 'ok'], ['part', 'part'], ['fail', 'fail']].map(([k, n]) => `<button class="choice" id="oc-${k}" data-oc="${k}" aria-pressed="${app.outcome === k}"${rows.length ? '' : ' disabled'}>${this.t(n)}</button>`).join('')}</div>${app.outcome ? `<div class="row" style="margin-top:16px">${app.outcome === 'done' ? '' : `<label>${this.t('bad')} <select id="bad">${options([[-1, this.t('unknown')], ...s.steps.map((x, i) => [i, this.stepName(x)])], -1)}</select></label>`}<label>${this.t('real')} <input id="real" inputmode="decimal" placeholder="${this.t('optional')}" style="width:110px"></label><button id="save" class="main">${this.t('save')}</button></div>${app.records.api ? `<p class="sub">${this.t('shareNote')}</p>` : ''}` : ''}<p id="msg" class="sub" role="status" tabindex="-1">${esc(app.message)}</p></div>
<div class="box"><span class="sub">${this.t('perRun')}</span><b class="num">${sum.cost === 0 && rows.length ? this.t('free') : this.l.money(sum.cost)}</b>${sum.cost ? `<span class="sub">${this.t('range', { a: this.l.money(sum.cost / q.calib.w), b: this.l.money(sum.cost * q.calib.w) })}</span>` : ''}<dl><dt>${this.t('rateLong')}</dt><dd class="num">${this.l.pct(p)}</dd>${sum.cost ? `${redo?.again ? `<dt>${this.t('retry')}</dt><dd class="num">${this.l.money(redo.c)}</dd><dt class="in">${this.t('retryP')}</dt><dd class="num">${this.l.pct(redo.p)}</dd>` : ''}${s.qty > 1 ? `<dt>${this.unitName('unit')}</dt><dd class="num">${this.l.money(sum.cost / s.qty)}</dd>` : ''}${s.freq > 1 ? `<dt>${this.t('perMonth')} (${this.t('monthOf', { n: this.l.num(s.freq) })})</dt><dd class="num">${this.l.money(sum.cost * s.freq)}</dd>` : ''}` : ''}<dt>${this.t('tokens')}</dt><dd class="num">${this.l.short(sum.tokens)}</dd><dt class="in">${this.t('tokIn')}</dt><dd class="num">${this.l.short(sum.input + sum.cached)}</dd><dt class="in">${this.t('tokOut')}</dt><dd class="num">${this.l.short(sum.output + sum.reasoning)}</dd>${sum.cost ? `<dt>${this.t('per1M')}</dt><dd class="num">${this.l.money(sum.tokens ? sum.cost / sum.tokens * 1e6 : 0)}</dd>` : ''}${q.planUse(s.pick).map(u => `<dt>${this.t('usedOf', { p: u.plan.name })}</dt><dd class="num">${this.t('nTokens', { n: this.l.rough(u.tokens) })}</dd><dt class="in">${this.t('worth')}</dt><dd class="num">${this.l.money(u.worth)}</dd><dt class="in">${this.t('ofFee')}</dt><dd class="num">${this.share(u)}</dd>${s.freq > 1 ? `<dt class="in">${this.t('ofFeeMonth', { n: this.l.num(s.freq) })}</dt><dd class="num">${this.share(u, s.freq)}</dd>` : ''}`).join('')}</dl><p class="sub">${this.stamp()}</p><p class="sub">${seen ? this.t('basisN', { n: seen }) : this.t('basis0')}. <a href="#guide">${this.t('estimateLink')}</a></p><button id="share" class="main">${this.t('share')}</button><div class="row links"><button class="link" id="copy">${this.t('copy')}</button><button class="link" id="csv">${this.t('csv')}</button><button class="link" id="json">${this.t('json')}</button></div>${rows.length ? `<p class="sub" style="margin-bottom:0">${this.t('visit')}: ${[...new Set(s.pick.map(id => app.byId[id].svc))].map(v => `<a href="${SITES[v]}" target="_blank" rel="noopener">${SERVICES[v]}</a>`).join(', ')}</p>` : ''}</div></div>`;
  }
  text() { const { sum, p } = this.data(), s = this.s; return [`${s.text || s.task.name[this.l.i]} (${this.l.count(s.qty, s.task.unit)})`, ...s.steps.map((x, i) => `- ${this.stepName(x)}: ${this.app.byId[s.pick[i]].name}`), `${this.t('perRun')}: ${this.l.money(sum.cost)}`, `${this.t('rateLong')}: ${this.l.pct(p)}`, this.t('stamp', { d: this.l.when(this.app.cat.checked), a: this.l.ago(this.app.cat.checked) }), location.href].join('\n'); }
  csv() {
    const { rows, sum, p } = this.data(), cols = this.columns(), line = (a, b, r, q) => [a, b, ...cols.map(c => +r[c.k].toPrecision(6)), +r.cost.toPrecision(6), +q.toFixed(3)], cell = v => { v = String(v); if (/^[=+\-@\t\r]/.test(v) && !Number.isFinite(+v)) v = `'${v}`; return `"${v.replace(/"/g, '""')}"`; };
    return '\ufeff' + [[this.t('step'), this.t('model'), ...cols.map(c => c.name + (c.cost ? ' (USD)' : '')), `${this.t('cost')} (USD)`, this.t('rateLong')], ...rows.map(r => line(this.stepName(r.s), r.m.name, r, r.p)), line(this.t('sum'), '', sum, p), [this.t('stamp', { d: this.l.when(this.app.cat.checked), a: this.app.cat.checked })]].map(r => r.map(cell).join(',')).join('\r\n');
  }
  json() { const { rows, sum, p } = this.data(), s = this.s; return JSON.stringify({ task: s.text, type: s.tpl, amount: s.qty, pricesChecked: this.app.cat.checked, currency: 'USD', estimated: true, steps: rows.map(({ s: st, m, plan, seen, p: rate, ...r }) => ({ step: this.stepName(st), model: m.name, plan, ...r, success: rate })), total: { ...sum, success: p } }, null, 2); }
}
export class PriceView extends View {
  html() {
    const c = this.app.cat, usd = v => '$' + v, change = m => (m.was ? `${esc(m.was.date)}<br>${m.was.name !== m.name ? esc(m.was.name) + ' ' : ''}${usd(m.was.i)}, ${usd(m.was.o)}` : '');
    return `<h1>${this.t('prices')}</h1><p class="sub">${this.stamp()}. ${this.t('priceUnit')}</p><table class="stack"><thead><tr>${['model', 'service'].map(k => `<th>${this.t(k)}</th>`).join('')}${['inPrice', 'cachePrice', 'outPrice', 'skillWrite', 'skillCode', 'change'].map(k => `<th class="r">${this.t(k)}</th>`).join('')}</tr></thead><tbody>${c.models.map(m => `<tr><td data-l="${this.t('model')}"><span>${esc(m.name)}${m.kept ? `<br><span class="sub">${this.t('kept', { d: this.l.day(m.kept.slice(0, 10)) })}</span>` : ''}</span></td><td data-l="${this.t('service')}">${SERVICES[m.svc] || esc(m.svc)}</td>${[['inPrice', usd(m.i)], ['cachePrice', usd(m.c)], ['outPrice', usd(m.o)], ['skillWrite', ability(m, 'write').toFixed(1)], ['skillCode', ability(m, 'code').toFixed(1) + (m.est ? ` <span class="sub">${this.t('guess')}</span>` : '')], ['change', change(m)]].map(([k, v]) => `<td class="r num" data-l="${this.t(k)}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="sub"><a href="#guide">${this.t('guide')}</a></p>`;
  }
}
export class GuideView extends View {
  html() {
    const { app, s } = this, task = s.text ? s : app.sample(), q = app.quote([], task), best = q.list().find(x => x.badges.includes('rec')), c = app.cat, b = c.boards, t = k => this.t(k), save = app.search; app.search = task;
    const ex = best ? `<p>${esc(this.t('gEx', { t: task.text || task.task.name[this.l.i] }))}</p><div class="scroll"><table><thead><tr><th>${t('step')}</th><th>${t('model')}</th><th class="r">${t('skill')}</th><th class="r">${t('human')}</th><th class="r">${t('stepRate')}</th></tr></thead><tbody>${task.steps.map((x, i) => { const m = app.byId[best.pick[i]]; return `<tr><td>${esc(this.stepName(x))}</td><td>${esc(m.name)}</td><td class="r num">${ability(m, x.kind).toFixed(1)}</td><td class="r num">${this.l.time(task.minutes * 2 ** x.d / q.load)}</td><td class="r num">${this.l.pct(q.success(x, m))}</td></tr>`; }).join('')}</tbody><tfoot><tr><td colspan="4">${t('rate')}</td><td class="r num">${this.l.pct(best.p)}</td></tr></tfoot></table></div>` : ''; app.search = save;
    return `<div class="text"><h1>${t('guide')}</h1><h2>${t('gWhat')}</h2><p>${t('gWhat1')}</p><p>${t('gWhat2')}</p><h2>${t('gHow')}</h2><ol><li>${t('gHow1')}</li><li>${t('gHow2')}</li><li>${t('gHow3')}</li><li>${t('gHow4')}</li></ol>${ex}<h3>${t('gFacts')}</h3><ul>${['gFact1', 'gFact2', 'gFact3', 'gFact4'].map(k => `<li>${t(k)}</li>`).join('')}</ul><p>${t('gLimit')}</p><h2>${t('gPick')}</h2><ul><li><b>${t('rec')}</b>: ${t('gRec')}</li><li><b>${t('top')}</b>: ${t('gTop')}</li><li><b>${t('low')}</b>: ${this.t('gLow', { n: WORTH })}</li></ul><p>${this.t('gPick1', { n: NEAR })}</p><p>${t('gPick2')}</p><h2>${t('gCost')}</h2><p>${t('gCost1')}</p><p>${t('gCost2')}</p><p>${t('gCost3')}</p><h2>${t('gData')}</h2><p>${t('gData1')}</p><ul><li>${this.stamp()}</li><li>${this.t('gBoards', { a: this.l.day(b.text), b: this.l.day(b.webdev), c: this.l.day(b.agent) })}</li><li>${this.t('stampRate', { r: c.rate.toLocaleString('en-US') })}</li><li>${this.t('stampPlans', { d: this.l.day(app.planDate) })}</li></ul><p>${t('source')}: <a href="https://github.com/BerriAI/litellm">LiteLLM</a> (MIT), <a href="https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset">Arena Leaderboard Dataset</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), <a href="https://frankfurter.dev">Frankfurter</a>, <a href="https://metr.org/time-horizons/">METR Time Horizon 1.1</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), <a href="https://epoch.ai/benchmarks">Epoch AI</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), <a href="https://www.vals.ai/benchmarks/vals_index">Vals AI</a>, <a href="https://cdn.openai.com/pdf/d5eb7428-c4e9-4a33-bd86-86dd4bcf12ce/GDPval.pdf">OpenAI GDPval</a></p><p class="sub">${t('maker')}</p></div>`;
  }
}
export class HistoryView extends View {
  // 비교한 것과 결과를 남긴 것을 한 목록에 시간순으로 둔다.
  html() {
    const { app } = this, seen = app.visits.mine, log = app.records.mine, l = [...seen, ...log].sort((a, b) => b.at - a.at), names = ids => this.names(ids.filter(id => Object.hasOwn(app.byId, id))) || '-';
    const row = (attr, x, task, result, pick, cost, act) => `<tr ${attr}><td data-l="${this.t('did')}"><span>${task}<br><span class="sub">${this.l.when(x.at)}</span></span></td><td data-l="${this.t('result')}">${result}</td><td data-l="${this.t('combo')}">${names(pick)}</td><td data-l="${this.t('cost')}" class="r num">${cost}</td><td class="r num">${act}</td></tr>`;
    const line = x => (x.hash ? row(`data-task="${esc(x.task)}"`, x, `<a href="#${esc(x.hash)}">${esc(x.task)}</a>`, x.pick.length ? `<a href="#${esc(x.hash.replace(/^list/, 'detail'))}">${this.t('leave')}</a>` : '-', x.pick, x.pick.length ? this.l.money(x.est) : '-', `<button data-forget>${this.t('del')}</button>`)
      : row(`data-id="${esc(x.id)}"`, x, esc(x.task), this.t({ done: 'ok', part: 'part', fail: 'fail' }[x.outcome]), x.steps.map(s => s.model), `${this.l.money(x.cost || x.est)}${x.cost ? ` <span class="sub">${this.t('actual')}</span>` : ''}`, `<button data-use>${this.t('use')}</button> <button data-rm>${this.t('del')}</button>`));
    return `<h1>${this.t('history')}</h1><p class="sub">${this.t('historyNote')}</p>${l.length ? `<table id="hist" class="stack" style="margin-top:12px"><thead><tr><th>${this.t('did')}</th><th>${this.t('result')}</th><th>${this.t('combo')}</th><th class="r">${this.t('cost')}</th><th></th></tr></thead><tbody>${l.map(line).join('')}</tbody></table>` : `<p>${this.t('noHistory')}</p>`}<div class="row" style="margin-top:16px">${l.length ? `<button id="export">${this.t('exportLog')}</button>` : ''}<button id="import">${this.t('importLog')}</button>${seen.length > 1 ? `<button data-forget>${this.t('forgetAll')}</button>` : ''}<input type="file" id="file" accept=".json,application/json" hidden></div><p id="msg" class="sub" role="status">${esc(app.message)}</p>`;
  }
}
