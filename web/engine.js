// 견적 계산. 화면과 서버에 기대지 않으며 시험도 이 파일을 그대로 쓴다.
export const KINDS = ['extract', 'classify', 'translate', 'write', 'analyze', 'review', 'code'];
// 단계 종류마다 [글쓰기, 웹 개발, 에이전트] 순위를 섞는 비율. 글쓰기 순위는 취향의 영향이 커서 낮게 둔다.
const MIX = { extract: [.2, 0, .8], classify: [.2, 0, .8], translate: [.35, 0, .65], write: [.35, 0, .65], analyze: [.15, 0, .85], review: [.15, 0, .85], code: [0, .5, .5] };
// 재 보지 않은 항목이 있으면 그 비중만큼 낮춰 잡는다.
export const ability = (m, kind) => {
  let a = 0, w = 0; ['text', 'webdev', 'agent'].forEach((b, i) => { const x = MIX[kind][i]; if (x && m.cap[b] != null) { a += x * m.cap[b]; w += x; } });
  if (!w) { const v = Object.values(m.cap); a = v.reduce((p, c) => p + c, 0) / v.length; return Math.max(.5, a - 1.5); } return Math.max(.5, a / w - 1.5 * (1 - w));
};
export const at = ([a, b], q) => a + b * q;
export const calls = (st, q) => Math.max(1, Math.ceil(at(st.n, q) - 1e-6));
const thinking = d => (d <= 2 ? 0 : d <= 3.5 ? .5 : d <= 5.5 ? 1.5 : 3);
// 공개 실측 자료에서 구한 값. 구하는 방법은 scripts/calibrate.py 와 화면의 '추정 방법'에 있다.
export const FIT = {
  slope: .574, // 사람이 걸리는 시간이 두 배가 될 때 성공 로짓이 줄어드는 양 (METR 실행 기록)
  half: 485, skill: 4.4, // 능력 4.4 인 모델은 사람이 485분 걸리는 일을 반쯤 해낸다. 종합 점수(ECI)가 그 무렵과 같은 Claude Opus 4.6 의 METR 실측값이다.
  gain: { code: .22, work: .13 }, // 능력 1점이 올려 주는 로짓. 지금 모델들의 Vals Index 점수에 맞춘 기울기다.
  same: .243, reach: 2.433 // 실패한 일을 더 나은 모델에게 넘겼을 때의 성공률 (METR 실행 기록)
};
const TOP = .99, logit = p => Math.log(p / (1 - p));
// 사람이 minutes 분 걸리는 일을 능력 cap 인 모델이 해낼 비율
export const curve = (minutes, cap, kind) => Math.min(TOP, 1 / (1 + Math.exp(-(FIT.slope * Math.log2(FIT.half / minutes) + (cap - FIT.skill) * (kind === 'code' ? FIT.gain.code : FIT.gain.work)))));
// 성공률 p 인 조합이 실패한 일을 성공률 best 인 조합에게 다시 맡겼을 때의 최종 성공률. best 만 쓴 것보다 낮아지지는 않는다.
export const handover = (p, best) => Math.max(best, p + (1 - p) * best * (1 - (1 - FIT.same) * Math.exp(-Math.max(0, logit(best) - logit(Math.max(1e-6, p))) / FIT.reach)));
const load = st => 2 ** st.d;
const DONE = { done: 1, part: .5, fail: 0 };
// 구독에 든 모델은 추가 비용이 0원이지만 사용 한도를 쓴다. 순서를 정할 때만 API 비용의 백만분의 1을 매겨,
// 추가 비용이 같으면 구독을 덜 쓰는 쪽이 앞선다. u 는 순서를 정하는 값이고 c 는 실제로 더 내는 돈이다.
const SHADE = 1e-6;
const pareto = list => { list.sort((x, y) => x.u - y.u || y.p - x.p); let best = -1; return list.filter(x => x.p > best + 1e-9 && ((best = x.p), true)); };
// 비용이 10배가 되면 성공률이 이만큼(%포인트)은 올라야 더 비싼 조합이 가성비가 된다. 반은 실패하는 조합에는 가성비를 붙이지 않는다.
export const WORTH = 7, NEAR = 5, BADGES = ['rec', 'top', 'low'];
const FAIR = .5, pct = x => Math.round(x.p * 100);
const least = (list, f) => list.reduce((a, b) => (f(b) < f(a) ? b : a));

// 밖에서 온 이름으로 찾아도 constructor 같은 내장 이름에 걸리지 않는 표
export const table = list => Object.assign(Object.create(null), Object.fromEntries(list.map(x => [x.id, x])));

export class Quote {
  // log: 내 기록, shared: 모두의 완수 통계 {cells, calib}, opt: {models, svcs, all, one, max, own, batch, cache}
  constructor({ models, plans, log = [], shared, tpl, steps, qty, minutes = 60, opt = {} }) {
    Object.assign(this, { plans, log, shared: shared || { cells: [], calib: [] }, tpl, steps, qty, minutes }); this.load = steps.reduce((a, s) => a + load(s), 0) || 1;
    this.opt = { models: null, svcs: [], all: false, one: false, own: [], batch: false, cache: true, max: 2, ...opt };
    this.models = models; this.byId = table(models);
    this.allowed = models.filter(m => (!this.opt.models || this.opt.models.includes(m.id)) && (!this.opt.svcs.length || this.opt.svcs.includes(m.svc)));
    this.calib = this.#calib();
  }
  // 실제 비용 기록이 쌓이면 견적을 그쪽으로 옮기고 범위를 좁힌다.
  #calib() {
    const mine = this.log.filter(x => x.tpl === this.tpl && x.cost > 0 && x.est > 0).map(x => Math.log(Math.min(5, Math.max(.2, x.cost / x.est))));
    const c = this.shared.calib.find(x => x[0] === this.tpl), n = c ? Math.min(20, c[1]) * .5 : 0, N = mine.length + n;
    return { k: Math.exp((mine.reduce((a, b) => a + b, 0) + (c ? c[2] * n : 0)) / (N + 1)), w: Math.exp(.6 / Math.sqrt(N + 1)) };
  }
  // 한 단계의 토큰과 비용을 항목별로 나눈다.
  parts(st, m, raw = false) {
    const n = calls(st, this.qty), inp = at(st.in, this.qty), hit = this.opt.cache ? st.cache : 0, L = m.long && inp > m.long[0] ? m.long : [0, 1, 1];
    const t = { calls: n, input: n * inp * (1 - hit), cached: n * inp * hit, output: n * st.out, reasoning: n * st.out * thinking(st.d) };
    const f = (this.opt.batch && !st.live ? m.batch : 1) * (raw ? 1 : this.calib.k) / 1e6;
    const c = { inputCost: t.input * m.i * L[1] * f, cachedCost: t.cached * m.c * L[1] * f, outputCost: (t.output + t.reasoning) * m.o * L[2] * f };
    return { ...t, tokens: t.input + t.cached + t.output + t.reasoning, ...c, cost: c.inputCost + c.cachedCost + c.outputCost };
  }
  // 일 전체의 성공률을 단계의 몫만큼 나눈다. 한 모델이 다 하면 단계를 어떻게 나누어도 곱이 일 전체의 성공률과 같다.
  prior(st, m) { return curve(this.minutes, ability(m, st.kind), st.kind) ** (load(st) / this.load); }
  // 처음에는 사람이 걸리는 시간과 능력으로 어림하고, 비슷한 단계의 기록이 쌓일수록 그 결과를 따라간다.
  success(st, m) {
    let a = 6 * this.prior(st, m), b = 6;
    const near = (d, tpl, ver) => Math.exp(-Math.abs(d - st.d) / 1.5) * (tpl === this.tpl ? 1 : .6) * (ver === m.ver ? 1 : .4);
    for (const x of this.log) x.steps.forEach((s, i) => { if (s.model !== m.id || s.kind !== st.kind) return; const w = near(s.d, x.tpl, s.ver); a += w * credit(x, i); b += w; });
    // 모두의 통계는 다 합쳐도 처음 추정의 두 배 무게까지만 쓴다.
    let sa = 0, sb = 0; for (const [tpl, kind, d, model, ver, n, sum] of this.shared.cells) if (model === m.id && kind === st.kind && n > 0 && sum >= 0 && sum <= n) { const w = near(d, tpl, ver) * Math.min(20, n) * .5; sa += w * sum / n; sb += w; }
    const f = sb > 12 ? 12 / sb : 1; return (a + sa * f) / (b + sb * f);
  }
  // 이 단계와 모델의 추정에 쓰인 실제 기록 수
  evidence(st, m) { const hit = (kind, model) => kind === st.kind && model === m.id; return this.log.reduce((a, x) => a + (x.steps.some(s => hit(s.kind, s.model)) ? 1 : 0), 0) + this.shared.cells.reduce((a, c) => a + (hit(c[1], c[3]) ? c[5] : 0), 0); }
  // 구독 화면에서 손으로 할 만한 횟수인지. 한 번에 30회(코딩 도구는 500회), 한 달에 그 30배까지로 본다.
  chatable(st, times = 1) { const n = calls(st, this.qty), top = st.kind === 'code' ? 500 : 30; return n <= top && n * times <= top * 30; }
  planFor(st, m) { return this.chatable(st) ? this.plans.find(p => this.opt.own.includes(p.id) && p.models.includes(m.id) && (!p.code || st.kind === 'code')) : undefined; }
  fits(st, m) { return !m.ctx || at(st.in, this.qty) + st.out <= m.ctx; }
  option(st, m) { const plan = this.planFor(st, m), cost = this.parts(st, m).cost; return { id: m.id, plan: plan?.id, c: plan ? 0 : cost, u: plan ? cost * SHADE : cost, p: this.fits(st, m) ? this.success(st, m) : 0 }; }
  // 구독으로 하는 단계가 구독마다 얼마나 쓰는지. worth 는 같은 양을 API 로 썼을 때의 금액이다.
  planUse(pick) {
    const by = new Map(); this.steps.forEach((st, i) => { const m = this.byId[pick[i]], plan = this.planFor(st, m); if (!plan) return; const p = this.parts(st, m), u = by.get(plan) || { plan, tokens: 0, worth: 0 }; u.tokens += p.tokens; u.worth += p.cost; by.set(plan, u); });
    return [...by.values()];
  }
  total(pick) { return this.steps.reduce((a, st, i) => { const o = this.option(st, this.byId[pick[i]]); return { c: a.c + o.c, u: a.u + o.u, p: a.p * o.p }; }, { c: 0, u: 0, p: 1 }); }
  // 비용과 완수율에서 서로 밀리지 않는 조합만 남긴다. max 는 함께 쓸 서비스 수의 한도(0 은 제한 없음)이고,
  // all 이면 고른 서비스를 모두 한 번 이상 쓴다.
  frontier() {
    if (!this.steps.length || !this.allowed.length) return [];
    if (this.opt.one) return pareto(this.allowed.map(m => { const pick = this.steps.map(() => m.id); return { ...this.total(pick), pick }; }).filter(x => x.p > 0));
    const { all, svcs } = this.opt, need = all ? svcs : [], max = this.opt.max && Math.max(this.opt.max, need.length); if (need.length > this.steps.length) return [];
    const track = max ? [...new Set(this.allowed.map(m => m.svc))] : need, bitOf = v => (track.includes(v) ? 1 << track.indexOf(v) : 0), must = need.reduce((a, v) => a | bitOf(v), 0), count = x => { let n = 0; for (; x; x &= x - 1) n++; return n; };
    let F = new Map([[0, [{ c: 0, u: 0, p: 1, pick: [] }]]]);
    for (const st of this.steps) {
      const groups = new Map(), next = new Map();
      for (const m of this.allowed) { const bit = bitOf(m.svc), o = this.option(st, m); if (o.p > 0) groups.set(bit, [...(groups.get(bit) || []), o]); }
      for (const [bit, l] of groups) groups.set(bit, pareto(l));
      for (const [mask, list] of F) for (const [bit, opts] of groups) { const k = mask | bit; if (max && count(k) > max) continue; const l = next.get(k) || []; for (const f of list) for (const o of opts) l.push({ c: f.c + o.c, u: f.u + o.u, p: f.p * o.p, pick: [...f.pick, o.id] }); next.set(k, l); }
      // 어떤 조건이 들어와도 일의 양이 정해진 한도를 넘지 않게 전체 몫을 나눠 갖는다.
      const cap = Math.max(4, Math.min(600, Math.floor(5000 / next.size)));
      F = new Map([...next].map(([k, l]) => { l = pareto(l); if (l.length > cap) { const g = l.length / cap; l = l.filter((_, i) => !i || i === l.length - 1 || Math.floor(i / g) !== Math.floor((i - 1) / g)); } return [k, l]; }));
    }
    return pareto([...F].filter(([k]) => (k & must) === must).flatMap(([, l]) => l));
  }
  // 화면에 보이는 %로 견주어 성공률이 가장 높은 것 가운데 가장 싼 조합
  best(F = this.frontier()) { const peak = pct(F[F.length - 1]); return least(F.filter(f => pct(f) === peak), f => f.u); }
  // x 로 먼저 하고, 실패한 만큼만 best 로 다시 할 때의 평균 비용과 최종 성공률. x 가 best 면 한 번만 한다.
  redo(x, best) { const again = x.pick.join() !== best.pick.join(), k = again ? 1 - x.p : 0; return { again, c: x.c + k * best.c, u: x.u + k * best.u, p: again ? handover(x.p, best.p) : x.p, best }; }
  list({ minP = 0, maxC = Infinity } = {}) {
    const all = this.frontier().filter(f => f.c <= maxC), ok = f => pct(f) >= Math.round(minP * 100), F = all.filter(ok); const items = [], seen = new Map();
    const add = (f, badge) => { const key = f.pick.join(), old = seen.get(key); if (old) { if (badge) old.badges.push(badge); return; } const x = { ...f, badges: badge ? [badge] : [], one: new Set(f.pick).size === 1 }; seen.set(key, x); items.push(x); };
    if (F.length) {
      // 추천: 먼저 써 보고 실패하면 품질 우선으로 넘길 때 평균 비용이 가장 낮은 조합. 최종 성공률은 품질 우선보다 낮아지지 않는다.
      // 추천은 다시 맡긴 뒤의 최종 성공률이 조건을 넘으면 되므로, 첫 시도는 반만 넘으면 된다.
      const best = this.best(F), rec = least(all.filter(f => f.p >= Math.min(minP, FAIR)), f => this.redo(f, best).u), fair = F.filter(f => f.p >= FAIR), cheap = fair.length && least(fair, f => WORTH / 100 * Math.log10(Math.max(f.u, 1e-12)) - f.p);
      add(rec, 'rec'); add(best, 'top'); if (cheap) add(cheap, 'low'); for (const x of items) if (x.badges.includes('rec')) x.redo = this.redo(rec, best);
      const pool = F.filter(f => f.p >= Math.min(Math.max(minP, rec.p), cheap ? cheap.p : 1)); for (let k = 1; k <= 6; k++) add(pool[Math.round(k / 7 * (pool.length - 1))]);
    }
    if (!(this.opt.all && this.opt.svcs.length > 1)) for (const m of this.allowed) { const pick = this.steps.map(() => m.id), t = this.total(pick); if (this.steps.length && t.p > 0 && ok(t) && t.c <= maxC) add({ ...t, pick }); }
    return items;
  }
}
const credit = (x, i) => (x.outcome === 'done' ? 1 : x.bad >= 0 ? (x.bad === i ? DONE[x.outcome] * .6 : 1) : 1 - (1 - DONE[x.outcome]) / x.steps.length);
export { credit };
// 추천순은 표시가 붙은 조합을 먼저 두고, 나머지는 최고 성공률과의 차이를 5%포인트씩 묶어 가까운 묶음부터, 한 묶음 안에서는 싼 것부터 둔다.
export function sortItems(items, by) {
  const peak = Math.max(...items.map(pct)), mark = x => { const i = BADGES.findIndex(b => x.badges.includes(b)); return i < 0 ? BADGES.length : i; }, band = x => Math.max(0, Math.ceil((peak - pct(x)) / NEAR) - 1);
  const f = { rec: (a, b) => mark(a) - mark(b) || band(a) - band(b) || a.u / a.p - b.u / b.p, low: (a, b) => a.u - b.u || b.p - a.p, top: (a, b) => b.p - a.p || a.u - b.u }[by];
  return [...items].sort(f);
}
const finite = (v, d, a = 0, b = 1e12) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d);
// 브라우저에 저장된 기록과 받은 기록은 여기서만 받아들인다.
export function clean(x, tpls) {
  if (!x || !Array.isArray(x.steps) || !x.steps.length || !Object.hasOwn(DONE, x.outcome)) return null; const pair = v => (Array.isArray(v) ? [finite(v[0], 0), finite(v[1], 0)] : [1, 0]);
  const steps = x.steps.slice(0, 12).map(s => ({ name: typeof s?.name === 'string' ? s.name.slice(0, 60) : '', key: Number.isInteger(s?.key) ? s.key : -1, kind: KINDS.includes(s?.kind) ? s.kind : 'write', d: finite(s?.d, 5, 0, 10), n: pair(s?.n), in: pair(s?.in), out: finite(s?.out, 500), cache: finite(s?.cache, 0, 0, 1), live: s?.live ? 1 : 0, model: String(s?.model || '').slice(0, 24), ver: String(s?.ver || '').slice(0, 12) }));
  return { id: String(x.id || ''), task: String(x.task || '').slice(0, 200), tpl: tpls.has(x.tpl) ? x.tpl : 'general', qty: finite(x.qty, 1, 1), steps, outcome: x.outcome, bad: Number.isInteger(x.bad) && x.bad < steps.length ? x.bad : -1, cost: finite(x.cost, 0), est: finite(x.est, 0), at: finite(x.at, 0, 0, 1e14) };
}
