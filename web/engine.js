// 견적 계산. 화면과 서버에 기대지 않으며 시험도 이 파일을 그대로 쓴다.
import { MEASURED } from './measured.js';
export const KINDS = ['extract', 'classify', 'translate', 'write', 'analyze', 'review', 'code'];
// 글 모델이 아니라 그림, 영상, 음성 읽기, 받아쓰기, 음악 모델이 하는 단계. 값은 토큰이 아니라 장, 초, 글자, 초, 곡마다 매긴다.
export const MEDIA = ['image', 'video', 'speech', 'listen', 'music'], ALL = [...KINDS, ...MEDIA];
export const isMedia = kind => MEDIA.includes(kind);
// 이 모델이 이 단계를 할 수 있는지. 매체 단계는 그 매체의 모델만, 글 단계는 글 모델만 한다. 음악은 곡마다 값을 매기고 out 은 곡의 길이(초)여서, 모델이 만드는 길이(len)보다 긴 곡은 못 맡긴다.
export const can = (st, m) => (isMedia(st.kind) ? m.media === st.kind && !(m.len < st.out) : !m.media);
// 한 번 만든 것이 쓸 만할 비율. 실측이 아니라 어림이다.
// 영상: 기록이 남은 제작 사례에서 쓸 만한 컷 하나에 평균 3번 만들었다(invideo, 2026, Seedance 2.0). 그 모델의 점수에서 3분의 1이 되도록 1위의 값을 .5 로 두었다.
// 그림: 사람들은 네 번쯤 만들면 쓸 만한 것이 나오리라 본다(Adobe 설문). 흔히 쓰는 모델이 1위보다 200점쯤 낮다고 보면 1위는 .5 다.
// 읽기, 받아쓰기, 음악은 근거가 될 자료를 찾지 못해 어림했다. 품질 점수표도 없어 모델마다 같은 값을 쓴다.
export const TAKE = { image: .5, video: .5, speech: .8, listen: .9, music: .4 };
// 점수 1은 순위 점수 40점이다. 1위(10)와 견주어 이길 비율의 두 배를 곱한다. 점수가 없으면 1위와 같다고 본다.
export const take = (m, kind) => Math.min(.95, TAKE[kind] * 2 / (1 + 10 ** ((10 - (m.cap?.[kind] ?? 10)) / 10)));
// 단계 종류마다 [글쓰기, 웹 개발, 에이전트] 순위를 섞는 비율. 글쓰기 순위는 취향의 영향이 커서 낮게 둔다.
const MIX = { extract: [.2, 0, .8], classify: [.2, 0, .8], translate: [.35, 0, .65], write: [.35, 0, .65], analyze: [.15, 0, .85], review: [.15, 0, .85], code: [0, .5, .5] };
// 재 보지 않은 항목이 있으면 그 비중만큼 낮춰 잡는다.
export const ability = (m, kind) => {
  if (isMedia(kind)) return m.cap?.[kind] ?? 10;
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
  gain: { code: .22, work: .13 } // 능력 1점이 올려 주는 로짓. 지금 모델들의 Vals Index 점수에 맞춘 기울기다. 벤치마크 8종의 모델별 정답률로 다시 구해 보았지만(code .325, work .089) 빼 둔 과제에서 더 맞지 않아 그대로 둔다(scripts/measure.mjs).
};
const TOP = .99;
// 결과를 보고 고쳐 달라고 한 번 할 때 드는 양. 일 하나를 처음 할 때에 견준 몫이다. 실제 코딩 대화에서 지시 하나에 도구를 쓰는 횟수의
// 가운데 값 6번(arXiv 2612.09314)을, 여기서 기능 하나를 만들 때로 잡은 호출 약 40번으로 나누었다.
export const EDIT = .15;
// 사람이 minutes 분 걸리는 일을 능력 cap 인 모델이 해낼 비율
const logit = p => Math.log(p / (1 - p)), sigmoid = x => 1 / (1 + Math.exp(-x));
// gain 을 따로 주면 그 기울기로 셈한다(보정값을 만들 때 쓴다).
export const curve = (minutes, cap, kind, gain = FIT.gain) => Math.min(TOP, sigmoid(FIT.slope * Math.log2(FIT.half / minutes) + (cap - FIT.skill) * (kind === 'code' ? gain.code : gain.work)));
const load = st => 2 ** st.d;
const DONE = { done: 1, part: .5, fail: 0 };
// 구독에 든 모델은 추가 비용이 0원이지만 사용 한도를 쓴다. 순서를 정할 때만 API 비용의 백만분의 1을 매겨,
// 추가 비용이 같으면 구독을 덜 쓰는 쪽이 앞선다. u 는 순서를 정하는 값이고 c 는 실제로 더 내는 돈이다.
const SHADE = 1e-6;
// 길게 이어지는 작업에서 캐시로 읽히는 몫의 한도. 코딩 에이전트 실측에서 90~97%였다.
const HIT = .97;
// 비용을 셈하는 식의 판. 식을 바꾸면 올린다. 예전 식으로 저장한 어림은 지금 어림과 견줄 수 없어 보정에 쓰지 않는다.
export const FORMULA = 4;
// 예상 범위의 폭(로그, 80% 범위). 실측이 있는 작업과 모델은 그 값을 그대로 쓰지만 과제마다 드는 양이 달라 1.65배쯤의 폭을 둔다(만든 사람이 어림한 값).
// 실측에서 배운 보정을 쓰는 곳은 다시 맞혀 본 오차(measured.js 의 spread)를, 견줄 실측이 없는 곳은 0.4~2.5배를 쓴다.
const SPREAD = { known: .5, cell: MEASURED.spread.cell, frame: MEASURED.spread.frame, none: .9 };
// 꼭 맞는 작업이 없어 일반 작업으로 어림한 때의 폭. 사전에서 작업을 하나씩 빼고 찾게 하면 그런 경우의 열에 여덟이 21배 안이고,
// '사람이 하면'의 시간을 맞게 고르면 2.7배 안이다(scripts/unknown.mjs). guess 는 1(어림), 2(어림이지만 시간을 골랐음)이다.
export const GUESS = { 1: Math.log(21), 2: Math.log(2.7) };
// 도구를 쓰며 이어 가는 틀. 실측이 없는 작업은 이 틀일 때만 실측에서 배운 보정을 쓴다. 글 한 편 쓰기처럼 한두 번에 끝나는 일은 견줄 실측이 없어 계산식 그대로다.
const span = mins => Math.log2(Math.min(MEASURED.span[1], Math.max(MEASURED.span[0], mins)) / 240);
// 조합을 찾을 때 단계마다 들고 가는 후보 수의 한도. 단계가 많을수록 줄여, 단계를 아무리 늘려도 전체 계산량이 같은 크기에 묶인다. 다섯 단계까지는 5000이다.
const states = steps => Math.min(5000, Math.floor(25000 / steps));
const pareto = list => { list.sort((x, y) => x.u - y.u || y.p - x.p); let best = -1; return list.filter(x => x.p > best + 1e-9 && ((best = x.p), true)); };
// 비용이 10배가 되면 성공률이 이만큼(%포인트)은 올라야 더 비싼 조합이 가성비가 된다.
export const WORTH = 7, NEAR = 5, BADGES = ['rec', 'top', 'low'];
// 추천과 가성비가 넘어야 할 첫 시도 성공률. 반은 넘어야 하고, 반을 넘는 조합이 드문 어려운 일이면 최고 성공률의 4분의 3을 넘으면 된다.
export const floor = best => Math.min(.5, .75 * best.p);
const pct = x => Math.round(x.p * 100);
const least = (list, f) => list.reduce((a, b) => (f(b) < f(a) ? b : a));

// 밖에서 온 이름으로 찾아도 constructor 같은 내장 이름에 걸리지 않는 표
export const table = list => Object.assign(Object.create(null), Object.fromEntries(list.map(x => [x.id, x])));

export class Quote {
  // log: 내 기록, shared: 모두의 완수 통계 {cells, calib}, each: 하나씩 따로 맡기는 일인지, edits: 하나마다 고쳐 달라고 할 횟수, opt: {models, svcs, all, one, max, own, batch, cache}
  constructor({ models, plans, log = [], shared, tpl, steps, qty, minutes = 60, each = false, edits = 0, guess = 0, opt = {} }) {
    Object.assign(this, { guess, each, edits, plans, log, shared: shared || { cells: [], calib: [] }, tpl, steps, qty, minutes, fits_: new Map(), lifts_: new Map() });
    // 사람이 걸리는 시간은 글로 하는 단계들의 것이다. 매체 단계의 성공률은 시간이 아니라 모델의 품질 점수로 정한다.
    this.load = steps.reduce((a, s) => a + (isMedia(s.kind) ? 0 : load(s)), 0) || 1;
    this.opt = { models: null, svcs: [], all: false, one: false, own: [], batch: false, cache: true, max: 2, ...opt };
    this.models = models; this.byId = table(models);
    this.allowed = models.filter(m => (!this.opt.models || this.opt.models.includes(m.id)) && (!this.opt.svcs.length || this.opt.svcs.includes(m.svc)));
    this.calib = this.#calib();
  }
  // 실제 비용 기록이 쌓이면 견적을 그쪽으로 옮기고 범위를 좁힌다.
  #calib() {
    const mine = this.log.filter(x => x.tpl === this.tpl && x.v === FORMULA && x.cost > 0 && x.est > 0).map(x => Math.log(Math.min(5, Math.max(.2, x.cost / x.est))));
    const c = this.shared.calib.find(x => x[0] === this.tpl), n = c ? Math.min(20, c[1]) * .5 : 0, N = mine.length + n;
    const basis = MEASURED.cells[this.tpl] ? 'cell' : MEASURED.frame[MEASURED.of[this.tpl]] ? 'frame' : 'none', shrink = 1 / Math.sqrt(N + 1);
    return { k: Math.exp((mine.reduce((a, b) => a + b, 0) + (c ? c[2] * n : 0)) / (N + 1)), w: Math.exp(SPREAD[basis] * shrink), basis, shrink };
  }
  // 실측으로 하는 보정: [비용 배수, 토큰 배수, 근거]. 근거는 known(이 작업을 이 모델로 잰 실측), cell(이 작업의 실측과 모델의 버릇), frame(비슷한 틀의 실측과 모델의 버릇), none 이다.
  fit(m) {
    let f = this.fits_.get(m.id); if (f) return f; const M = MEASURED, cell = M.cells[this.tpl], b = M.model[m.id] || [0, 0], line = M.frame[M.of[this.tpl]], x = span(this.minutes), k = cell?.m[m.id];
    f = m.media ? [1, 1, 'none'] : k && k[2] === m.ver ? [k[0], k[1], 'known'] : cell ? [Math.exp(cell.a[0] + b[0]), Math.exp(cell.a[1] + b[1]), 'cell'] : line ? [Math.exp(line[0] + line[1] * x + b[0]), Math.exp(line[2] + line[3] * x + b[1]), 'frame'] : [1, 1, 'none'];
    this.fits_.set(m.id, f); return f;
  }
  // 고른 조합의 근거. 단계마다의 근거 가운데 가장 약한 것을 따른다.
  basis(pick) { const order = ['known', 'cell', 'frame', 'none']; let worst = -1; this.steps.forEach((st, i) => { const m = this.byId[pick[i]]; if (m && !isMedia(st.kind)) worst = Math.max(worst, order.indexOf(this.fit(m)[2])); }); return worst < 0 ? 'none' : order[worst]; }
  // 고른 조합의 예상 범위 폭
  width(pick) { return Math.exp(Math.max(SPREAD[this.basis(pick)], GUESS[this.guess] || 0) * this.calib.shrink); }
  // 도구를 쓰며 같은 맥락을 이어 가는 코딩 단계에서 한 번에 이어지는 호출 수. 하나씩 따로 맡기는 일은 하나마다 새로 시작한다.
  // 호출이 이어질수록 앞 내용은 캐시에서 읽히고(새로 읽는 몫은 대략 2/호출 수), 호출마다의 추론은 짧아진다. 실측 비용과 견주어 정했다(scripts/measure.mjs).
  loop(st, n) { return st.kind === 'code' && st.cache > 0 ? Math.max(1, this.each ? n / this.qty : n) : 1; }
  // 한 단계의 토큰과 비용을 항목별로 나눈다.
  parts(st, m, raw = false) {
    if (isMedia(st.kind)) { const n = calls(st, this.qty), units = n * (st.kind === 'music' ? 1 : st.out), cost = units * (m.u || 0) * (raw ? 1 : this.calib.k); return { calls: n, units, input: 0, cached: 0, output: 0, reasoning: 0, tokens: 0, inputCost: 0, cachedCost: 0, outputCost: cost, cost }; }
    const n = calls(st, this.qty), inp = at(st.in, this.qty), turns = this.loop(st, n), hit = this.opt.cache ? (turns > 1 ? Math.min(HIT, Math.max(st.cache, 1 - 2 / turns)) : st.cache) : 0, L = m.long && inp > m.long[0] ? m.long : [0, 1, 1];
    const [kc, kt] = raw ? [1, 1] : this.fit(m);
    const t = { calls: n, input: n * inp * (1 - hit) * kt, cached: n * inp * hit * kt, output: n * st.out * kt, reasoning: n * st.out * thinking(st.d) / Math.sqrt(turns) * kt };
    const f = (this.opt.batch && !st.live ? m.batch : 1) * (raw ? 1 : this.calib.k * kc / kt) / 1e6;
    const c = { inputCost: t.input * m.i * L[1] * f, cachedCost: t.cached * m.c * L[1] * f, outputCost: (t.output + t.reasoning) * m.o * L[2] * f };
    return { ...t, tokens: t.input + t.cached + t.output + t.reasoning, ...c, cost: c.inputCost + c.cachedCost + c.outputCost };
  }
  // 일 전체의 성공률을 단계의 몫만큼 나눈다. 한 모델이 다 하면 단계를 어떻게 나누어도 곱이 일 전체의 성공률과 같다.
  prior(st, m) { return isMedia(st.kind) ? take(m, st.kind) : curve(this.minutes, ability(m, st.kind), st.kind) ** (load(st) / this.load * this.lift(m)); }
  // 한 모델이 일 전체를 할 때의 성공률(계산식)
  whole(m) { return this.steps.reduce((a, st) => (isMedia(st.kind) ? a : a * curve(this.minutes, ability(m, st.kind), st.kind) ** (load(st) / this.load)), 1); }
  // 성공률을 실측 정답률에 맞추는 지수. 단계마다의 성공률을 이만큼 제곱하면 한 모델이 다 할 때의 곱이 맞출 값이 된다.
  // 이 작업을 이 모델로 잰 정답률이 있으면 그 값(사람이 걸리는 시간을 바꾸면 그만큼 옮긴다), 작업에만 있으면 작업의 값과 모델의 값을 로짓에 더한다. 실측이 없는 작업은 1 이다.
  lift(m) {
    let r = this.lifts_.get(m.id); if (r !== undefined) return r; const cell = MEASURED.cells[this.tpl], P = this.whole(m); r = 1;
    if (cell?.p && P > 0 && P < 1) { const k = cell.m[m.id], known = k && k[2] === m.ver && k[3] != null, to = known ? k[3] + FIT.slope * Math.log2(cell.p[1] / this.minutes) : logit(P) + cell.p[0] + (MEASURED.model[m.id]?.[2] || 0); r = Math.log(Math.min(TOP, Math.max(.002, sigmoid(to)))) / Math.log(P); }
    this.lifts_.set(m.id, r); return r;
  }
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
  // 구독 화면에서 손으로 할 만한 횟수인지. 한 번에 30회(코딩 도구는 500회), 한 달에 그 30배까지로 본다. 따로 맡기는 코딩은 하나를 한 번으로 센다.
  chatable(st, times = 1) { if (isMedia(st.kind)) return true; const n = calls(st, this.qty), top = st.kind === 'code' ? 500 : 30; return (this.each && st.kind === 'code' ? n / this.qty : n) <= top && n * times <= top * 30; }
  planFor(st, m) { return !isMedia(st.kind) && this.chatable(st) ? this.plans.find(p => this.opt.own.includes(p.id) && p.models.includes(m.id) && (!p.code || st.kind === 'code')) : undefined; }
  fits(st, m) { return can(st, m) && (isMedia(st.kind) || !m.ctx || at(st.in, this.qty) + st.out <= m.ctx); }
  // p 는 첫 시도 성공률. 매체 단계는 쓸 만한 것이 나올 때까지 그 단계만 다시 만든다고 보아, 다시 만드는 값 r 을 따로 셈하고 일 전체를 다시 하는 비율 q 에서는 뺀다.
  option(st, m) { if (!this.fits(st, m)) return { id: m.id, c: 0, u: 0, p: 0, q: 0, r: 0 }; const plan = this.planFor(st, m), cost = this.parts(st, m).cost, p = this.success(st, m), media = isMedia(st.kind); return { id: m.id, plan: plan?.id, c: plan ? 0 : cost, u: plan ? cost * SHADE : cost, p, q: media ? 1 : p, r: media && p > 0 ? cost * (1 / p - 1) : 0 }; }
  // 구독으로 하는 단계가 구독마다 얼마나 쓰는지. worth 는 같은 양을 API 로 썼을 때의 금액이다. work: [[조합, 몇 번], ...]
  planUse(work) {
    const by = new Map(); for (const [pick, k] of work) this.steps.forEach((st, i) => { const m = this.byId[pick[i]], plan = this.planFor(st, m); if (!plan) return; const p = this.parts(st, m), u = by.get(plan) || { plan, tokens: 0, worth: 0 }; u.tokens += p.tokens * k; u.worth += p.cost * k; by.set(plan, u); });
    return [...by.values()];
  }
  total(pick) { return this.steps.reduce((a, st, i) => { const o = this.option(st, this.byId[pick[i]]); return { c: a.c + o.c, u: a.u + o.u, p: a.p * o.p, q: a.q * o.q, r: a.r + o.r }; }, { c: 0, u: 0, p: 1, q: 1, r: 0 }); }
  // 비용과 완수율에서 서로 밀리지 않는 조합만 남긴다. max 는 함께 쓸 서비스 수의 한도(0 은 제한 없음)이고,
  // all 이면 고른 서비스를 모두 한 번 이상 쓴다.
  frontier() {
    if (!this.steps.length || !this.allowed.length) return [];
    // 하나만 쓰기: 글 단계는 글 모델 하나가, 매체 단계는 매체마다 모델 하나가 맡는다.
    if (this.opt.one) {
      const groups = [...new Set(this.steps.map(st => (isMedia(st.kind) ? st.kind : '')))]; let F = [{ c: 0, u: 0, p: 1, q: 1, r: 0, by: {} }];
      for (const g of groups) { const idx = this.steps.map((st, i) => i).filter(i => (isMedia(this.steps[i].kind) ? this.steps[i].kind : '') === g), next = []; for (const m of this.allowed) { const o = idx.map(i => this.option(this.steps[i], m)); if (o.some(x => !(x.p > 0))) continue; for (const f of F) next.push({ c: f.c + o.reduce((a, x) => a + x.c, 0), u: f.u + o.reduce((a, x) => a + x.u, 0), p: o.reduce((a, x) => a * x.p, f.p), q: o.reduce((a, x) => a * x.q, f.q), r: f.r + o.reduce((a, x) => a + x.r, 0), by: { ...f.by, [g]: m.id } }); } F = pareto(next).slice(0, 400); }
      return F.map(({ by, ...f }) => ({ ...f, pick: this.steps.map(st => by[isMedia(st.kind) ? st.kind : '']) }));
    }
    const { all, svcs } = this.opt, need = all ? svcs : [], max = this.opt.max && Math.max(this.opt.max, need.length); if (need.length > this.steps.length) return [];
    const track = max ? [...new Set(this.allowed.map(m => m.svc))] : need, bitOf = v => (track.includes(v) ? 1 << track.indexOf(v) : 0), must = need.reduce((a, v) => a | bitOf(v), 0), count = x => { let n = 0; for (; x; x &= x - 1) n++; return n; };
    // 고른 길은 앞 상태를 가리키는 고리로 이어 두고 끝에서 한 번만 편다. 남은 단계로는 꼭 써야 할 서비스를 다 채울 수 없는 상태는 그 자리에서 버린다.
    let F = new Map([[0, [{ c: 0, u: 0, p: 1, q: 1, r: 0, prev: null, id: '' }]]]), left = this.steps.length;
    for (const st of this.steps) {
      const groups = new Map(), next = new Map(); left--;
      for (const m of this.allowed) { const bit = bitOf(m.svc), o = this.option(st, m); if (o.p > 0) groups.set(bit, [...(groups.get(bit) || []), o]); }
      for (const [bit, l] of groups) groups.set(bit, pareto(l));
      for (const [mask, list] of F) for (const [bit, opts] of groups) { const k = mask | bit; if ((max && count(k) > max) || count(must & ~k) > left) continue; const l = next.get(k) || []; for (const f of list) for (const o of opts) l.push({ c: f.c + o.c, u: f.u + o.u, p: f.p * o.p, q: f.q * o.q, r: f.r + o.r, prev: f, id: o.id }); next.set(k, l); }
      // 어떤 조건이 들어와도 일의 양이 정해진 한도를 넘지 않게 전체 몫을 나눠 갖는다.
      const cap = Math.max(this.steps.length > 5 ? 2 : 4, Math.min(600, Math.floor(states(this.steps.length) / next.size)));
      F = new Map([...next].map(([k, l]) => { l = pareto(l); if (l.length > cap) { const g = l.length / cap; l = l.filter((_, i) => !i || i === l.length - 1 || Math.floor(i / g) !== Math.floor((i - 1) / g)); } return [k, l]; }));
    }
    return pareto([...F].filter(([k]) => (k & must) === must).flatMap(([, l]) => l)).map(({ prev, id, ...f }) => { const pick = [id]; for (let x = prev; x && x.prev; x = x.prev) pick.push(x.id); return { ...f, pick: pick.reverse() }; });
  }
  // 화면에 보이는 %로 견주어 성공률이 가장 높은 것 가운데 가장 싼 조합
  best(F = this.frontier()) { const peak = pct(F[F.length - 1]); return least(F.filter(f => pct(f) === peak), f => f.u); }
  // 완성까지 드는 비용. x 로 처음 하고(first), 실패한 만큼은 잘못을 짚어 주며 될 때까지 best 로 다시 하고(redo), 된 것을 원하는 대로 고친다(edit).
  // 사람이 짚어 주므로 다시 할 때마다 best 의 성공률만큼 된다고 본다. k 는 best 로 다시 하는 평균 횟수, m 은 고치는 양까지 넣은 배수다.
  // 매체 단계는 그 단계만 다시 만든다(retake). 글 단계가 실패하면 best 로 일 전체를 다시 하고, 그때의 매체 단계도 다시 만드는 값까지 든다.
  finish(x, best) { const xq = x.q ?? x.p, xr = x.r || 0, br = best.r || 0, k = (1 - xq) / (best.q ?? best.p), m = 1 + EDIT * this.edits, redo = k * (best.c + br), all = x.c + xr + redo; return { c: all * m, u: (x.u + xr + k * (best.u + br)) * m, first: x.c, retake: xr, redo, edit: all * (m - 1), best, work: [[x.pick, m], [best.pick, k * m]] }; }
  // 실패한 것을 넘겨받을 조합. 비용 상한이 있으면 그 안에서 끝낼 수 있는 것 가운데 고른다.
  closer(maxC = Infinity, F = this.frontier()) { F = F.filter(f => f.p > 0 && this.finish(f, f).c <= maxC); return F.length ? this.best(F) : null; }
  // 조건에 맞는 목록. 없으면 성공률, 비용 상한의 차례로 조건을 풀어 가장 가까운 것을 보여 준다. exact 는 조건을 다 지켰는지다.
  near({ minP = 0, maxC = Infinity } = {}) { const items = this.list({ minP, maxC }); if (items.length) return { items, exact: true }; const wide = this.list({ maxC }); return { items: wide.length ? wide : this.list(), exact: false }; }
  // 성공률 조건은 일 전체를 다시 하지 않아도 될 비율(q)로 본다. 매체 단계를 다시 만드는 값은 비용에 들어 있다.
  list({ minP = 0, maxC = Infinity } = {}) {
    const front = this.frontier(), best = this.closer(maxC, front), ok = f => Math.round((f.q ?? f.p) * 100) >= Math.round(minP * 100); if (!best || !ok(best)) return [];
    const all = front.map(f => ({ ...f, done: this.finish(f, best) })).filter(f => f.done.c <= maxC * (1 + 1e-9)), F = all.filter(ok); const items = [], seen = new Map();
    const add = (f, badge) => { const key = f.pick.join(), old = seen.get(key); if (old) { if (badge) old.badges.push(badge); return; } const x = { ...f, badges: badge ? [badge] : [], one: new Set(f.pick).size === 1 }; seen.set(key, x); items.push(x); };
    if (F.length) {
      // 추천: 완성까지 드는 비용이 가장 낮은 조합. 실패하면 품질 우선이 넘겨받으므로 성공률 조건보다 낮아도 된다. 세 표시는 언제나 붙는다.
      const low = floor(best), rec = least(all.filter(f => f.p >= low), f => f.done.u), cheap = least(F.filter(f => f.p >= low), f => WORTH / 100 * Math.log10(Math.max(f.u, 1e-12)) - f.p);
      add(rec, 'rec'); add(all.find(f => f.pick.join() === best.pick.join()), 'top'); add(cheap, 'low');
      const pool = F.filter(f => f.p >= Math.min(Math.max(minP, rec.p), cheap.p)); for (let k = 1; k <= 6; k++) add(pool[Math.round(k / 7 * (pool.length - 1))]);
    }
    if (!(this.opt.all && this.opt.svcs.length > 1)) for (const m of this.allowed) { const pick = this.steps.map(() => m.id), t = this.total(pick); if (!(t.p > 0) || !ok(t)) continue; const done = this.finish({ ...t, pick }, best); if (done.c <= maxC) add({ ...t, pick, done }); }
    return items;
  }
}
const credit = (x, i) => (x.outcome === 'done' ? 1 : x.bad >= 0 ? (x.bad === i ? DONE[x.outcome] * .6 : 1) : 1 - (1 - DONE[x.outcome]) / x.steps.length);
export { credit };
// 추천순은 표시가 붙은 조합을 먼저 두고, 나머지는 최고 성공률과의 차이를 5%포인트씩 묶어 가까운 묶음부터, 한 묶음 안에서는 싼 것부터 둔다.
// 비용은 화면에 보이는 기준(완성까지, 또는 한 번)으로 견준다.
export function sortItems(items, by, once = false) {
  const cost = x => (once ? x.u : x.done.u);
  const peak = Math.max(...items.map(pct)), mark = x => { const i = BADGES.findIndex(b => x.badges.includes(b)); return i < 0 ? BADGES.length : i; }, band = x => Math.max(0, Math.ceil((peak - pct(x)) / NEAR) - 1);
  const f = { rec: (a, b) => mark(a) - mark(b) || band(a) - band(b) || a.done.u - b.done.u, low: (a, b) => cost(a) - cost(b) || b.p - a.p, top: (a, b) => b.p - a.p || cost(a) - cost(b) }[by];
  return [...items].sort(f);
}
// 받은 모델 목록을 쓸 수 있는지. 글 모델은 토큰 값과 능력 점수가, 매체 모델은 단위 값이 있어야 한다.
export const sound = c => c?.models?.length > 5 && c.rate > 0 && Number.isFinite(Date.parse(c.checked)) && !!c.boards && c.models.every(m => m.id && m.svc && m.name && m.cap && (m.media ? MEDIA.includes(m.media) && m.u > 0 : m.i > 0 && m.o > 0 && m.c >= 0 && Object.keys(m.cap).length > 0)) && c.models.filter(m => !m.media).length > 5;
const finite = (v, d, a = 0, b = 1e12) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d);
// 브라우저에 저장된 기록과 받은 기록은 여기서만 받아들인다.
export function clean(x, tpls) {
  if (!x || !Array.isArray(x.steps) || !x.steps.length || !Object.hasOwn(DONE, x.outcome)) return null; const pair = v => (Array.isArray(v) ? [finite(v[0], 0), finite(v[1], 0)] : [1, 0]);
  const steps = x.steps.slice(0, 12).map(s => ({ name: typeof s?.name === 'string' ? s.name.slice(0, 60) : '', key: Number.isInteger(s?.key) ? s.key : -1, kind: ALL.includes(s?.kind) ? s.kind : 'write', d: finite(s?.d, 5, 0, 10), n: pair(s?.n), in: pair(s?.in), out: finite(s?.out, 500), cache: finite(s?.cache, 0, 0, 1), live: s?.live ? 1 : 0, model: String(s?.model || '').slice(0, 24), ver: String(s?.ver || '').slice(0, 12) }));
  return { id: String(x.id || ''), task: String(x.task || '').slice(0, 200), tpl: tpls.has(x.tpl) ? x.tpl : 'general', qty: finite(x.qty, 1, 1), steps, outcome: x.outcome, bad: Number.isInteger(x.bad) && x.bad < steps.length ? x.bad : -1, cost: finite(x.cost, 0), est: finite(x.est, 0), v: finite(x.v, 1), at: finite(x.at, 0, 0, 1e14) };
}
