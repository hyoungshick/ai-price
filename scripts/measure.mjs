// 공개된 실측 비용(test/costs.json)에서 보정값을 구해 web/measured.js 에 쓴다: node scripts/measure.mjs [--rows]
// 계산식이 낸 값(어림)과 실측의 비율을 로그로 놓고 세 가지를 구한다.
//  1. 실측이 있는 작업과 모델: 실측/어림을 그대로 쓴다. 그 조합의 비용은 실측과 같아진다.
//  2. 실측이 있는 작업의 다른 모델: 작업의 값 a 에 모델의 값 b 를 더한다(로그). b 는 그 모델이 여러 과제에서 어림보다 얼마나 더 쓰는지다.
//  3. 실측이 없는 작업: 도구를 쓰며 이어 가는 틀(C, C1, F, D)은 사람이 걸리는 시간에 따라 어긋나는 정도를 직선으로 맞춘 값에 b 를 더한다.
// 2와 3이 얼마나 맞는지는 그 줄이나 그 과제를 빼고 구한 값으로 다시 맞혀 보아 잰다(--rows 로 줄마다 본다).
import { readFileSync, writeFileSync } from 'node:fs';
import { Quote, curve, ability, isMedia, FIT } from '../web/engine.js';
import { TASKS, taskById, resized, minutesOf } from '../web/tasks.js';

const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url)));
// 실측을 옮겨 적은 날의 가격으로 셈한다. 캐시 값이 안 적힌 예전 모델은 그 서비스에서 흔한 비율(입력의 10분의 1)로 본다.
export const modelOf = r => ({ id: r.id || r.name, svc: r.svc, name: r.name, ver: r.ver, i: r.i, o: r.o, c: r.c ?? r.i * .1, batch: 1, cap: {} });
// 한 번 시킬 때의 비용과 토큰. 보정을 넣지 않은 계산식의 값이다.
export function once(steps, m, qty = 1, each = true) {
  const q = new Quote({ models: [m], plans: [], tpl: '', steps, qty, each, opt: {} });
  return steps.reduce((a, st) => { const p = q.parts(st, m, true); return { cost: a.cost + p.cost, tokens: a.tokens + p.tokens }; }, { cost: 0, tokens: 0 });
}
const mean = l => l.reduce((a, b) => a + b, 0) / l.length, r3 = x => +x.toFixed(3);
const quantile = (l, p) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const median = l => quantile(l, .5);
// 틀마다 보정에 쓰는 과제. 코드를 짜는 과제 다섯으로 시간에 따른 기울기를 구한다. 표를 다루는 틀(D)은 그 과제가 하나뿐이라 높이만 거기서 얻고 기울기는 C 의 것을 쓴다.
export const FRAMES = { C: ['swe', 'vibe', 'vcb', 'cyber', 'port'], C1: ['swe', 'vibe', 'vcb', 'cyber', 'port'], F: ['swe', 'vibe', 'vcb', 'cyber', 'port'], D: ['emb'] };
// 모델의 값 b 를 0 쪽으로 당기는 세기. 줄 하나를 빼고 맞혀 본 오차가 가장 작은 값이다(--rows 가 보여 준다).
export const PULL = 1;
// 보정이 미치는 시간의 범위. 실측이 있는 60분~960분 밖으로는 늘리지 않는다.
export const SPAN = [60, 960];

// rows: [{ set, id, y: [비용, 토큰] }]. 묶음의 값 a 와 모델의 값 b 를 번갈아 구한다.
function additive(rows, k, pull) {
  const a = {}, b = {}; for (const r of rows) { a[r.set] = 0; if (r.known) b[r.id] = 0; }
  for (let i = 0; i < 60; i++) {
    for (const s in a) a[s] = mean(rows.filter(r => r.set === s).map(r => r.y[k] - (b[r.id] || 0)));
    for (const m in b) { const l = rows.filter(r => r.id === m && r.known); b[m] = l.reduce((x, r) => x + r.y[k] - a[r.set], 0) / (l.length + pull); }
  }
  return { a, b };
}
function line(points) { // [[x, y]] 를 지나는 직선 [x=0 에서의 높이, 기울기]
  if (points.length < 2) return [points[0][1], 0]; const mx = mean(points.map(p => p[0])), my = mean(points.map(p => p[1])), v = points.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  const s = v ? points.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / v : 0; return [my - s * mx, s];
}
const logit = p => { p = Math.min(.98, Math.max(.02, p)); return Math.log(p / (1 - p)); };
// 한 모델이 일 전체를 할 때의 성공률(계산식)과, 단계의 무게를 곱해 더한 코드 단계의 능력과 그 밖의 단계의 능력
function whole(task, mins, cap, gain) {
  const steps = task.steps.filter(x => !isMedia(x.kind)), L = steps.reduce((a, x) => a + 2 ** x.d, 0), m = { cap }; let P = 1, xc = 0, xw = 0;
  for (const st of steps) { const w = 2 ** st.d / L, a = ability(m, st.kind); P *= curve(mins, a, st.kind, gain) ** w; if (st.kind === 'code') xc += a * w; else xw += a * w; } return { P, xc, xw };
}
// 능력 1점이 올려 주는 로짓. 과제마다 모델들의 정답률이 능력에 따라 달라지는 기울기를, 코드 단계의 능력(xc)과 그 밖의 단계의 능력(xw)에 나누어 한꺼번에 구한다.
// 과제의 높낮이는 묶음마다 평균을 빼서 없앤다.
function gains(acc) {
  let cc = 0, cw = 0, ww = 0, cy = 0, wy = 0;
  for (const id of new Set(acc.map(r => r.set))) { const g = acc.filter(r => r.set === id), mc = mean(g.map(r => r.xc)), mw = mean(g.map(r => r.xw)), my = mean(g.map(r => r.ly)); for (const r of g) { const c = r.xc - mc, w = r.xw - mw, y = r.ly - my; cc += c * c; cw += c * w; ww += w * w; cy += c * y; wy += w * y; } }
  const det = cc * ww - cw * cw; return { code: r3((cy * ww - wy * cw) / det), work: r3((wy * cc - cy * cw) / det) };
}
const span = mins => Math.log2(Math.min(SPAN[1], Math.max(SPAN[0], mins)) / 240);

export function build(data, pull = PULL) {
  const rep = {}; for (const t of TASKS) if (t.frame && !rep[t.frame] && t.each && t.qty === 1) rep[t.frame] = t;
  const sets = data.sets.map(s => ({ ...s, task: taskById[s.tpl], mins: s.mins || minutesOf(taskById[s.tpl], taskById[s.tpl].qty) }));
  const rows = [];
  for (const s of sets) for (const r of s.rows) {
    const m = modelOf(r), e = once(s.task.steps, m, s.task.qty, s.task.each), f = {};
    for (const x in FRAMES) { const z = once(resized(rep[x], 1, s.mins), m); f[x] = [Math.log(r.cost / z.cost), r.tokens ? Math.log(r.tokens / z.tokens) : null]; }
    rows.push({ set: s.id, tpl: s.tpl, loose: !!s.loose, mins: s.mins, id: m.id, known: !!r.id, ver: r.ver, real: r.cost, est: e.cost, used: r.tokens || 0, tokens: e.tokens, y: [Math.log(r.cost / e.cost), r.tokens ? Math.log(r.tokens / e.tokens) : null], f });
  }
  // 성공률: 정답률이 적힌 줄만 쓴다. 먼저 능력의 기울기를 구하고, 그 기울기로 셈한 성공률과 정답률의 차이(로짓)를 작업의 값과 모델의 값으로 나눈다.
  const acc = []; for (const s of sets) for (const r of s.rows) if (r.acc != null && r.id) { const w = whole(s.task, s.mins, r.cap, { code: 0, work: 0 }); acc.push({ set: s.id, loose: !!s.loose, id: r.id, known: true, ver: r.ver, acc: r.acc, ly: logit(r.acc), xc: w.xc, xw: w.xw, cap: r.cap, mins: s.mins, task: s.task }); }
  const gain = FIT.gain, refit = gains(acc.filter(r => !r.loose)); for (const r of acc) { r.P = whole(r.task, r.mins, r.cap, gain).P; r.y = [r.ly - logit(r.P)]; }
  // 모델마다의 값은 넣지 않는다(SP 를 크게 두어 0 으로 당긴다). 한 줄씩 빼고 맞혀 보면 작업의 값만 쓸 때와 차이가 없다.
  const sfit = (list, p) => additive(list, 0, p), SP = 1e9, sf = sfit(acc, SP), sone = [], sflat = [], sraw = [];
  for (const r of acc.filter(r => !r.loose)) { const f = sfit(acc.filter(x => x !== r), 2), sig = x => 1 / (1 + Math.exp(-x)); sone.push(sig(logit(r.P) + f.a[r.set] + (f.b[r.id] || 0)) - r.acc); const g = sfit(acc.filter(x => x !== r), 1e9); sflat.push(sig(logit(r.P) + g.a[r.set]) - r.acc); sraw.push(r.P - r.acc); }
  const spreadErr = (g, set) => { const l = acc.filter(r => r.set === set).map(r => r.ly - logit(whole(r.task, r.mins, r.cap, g).P)), m = mean(l); return l.map(x => x - m); };
  const strictSets = [...new Set(acc.filter(r => !r.loose).map(r => r.set))], gOld = [], gNew = []; for (const id of strictSets) { gOld.push(...spreadErr({ code: .22, work: .13 }, id)); gNew.push(...spreadErr(gains(acc.filter(r => !r.loose && r.set !== id)), id)); }
  const fitAll = (list, p = pull) => [0, 1].map(k => additive(list.filter(r => r.y[k] !== null), k, p));
  // 틀의 직선: 묶음마다 모델의 값을 뺀 평균을 점 하나로 놓는다.
  const frames = (list, fit) => Object.fromEntries(Object.entries(FRAMES).map(([x, ids]) => {
    const pts = k => ids.map(id => { const l = list.filter(r => r.set === id && r.f[x][k] !== null); return l.length ? [span(l[0].mins), mean(l.map(r => r.f[x][k] - (fit[k].b[r.id] || 0)))] : null; }).filter(Boolean);
    return [x, [0, 1].map(k => line(pts(k)))];
  }));
  const fit = fitAll(rows), fr = frames(rows, fit); fr.D = fr.D.map((l, k) => [l[0] - fr.C[k][1] * span(sets.find(s => s.id === 'emb').mins), fr.C[k][1]]);
  // 다시 맞혀 보기. 줄 하나를 빼고(작업에 실측이 있지만 그 모델은 없을 때), 과제 하나를 통째로 빼고(작업에 실측이 없을 때).
  const strict = rows.filter(r => !r.loose), one = [], gone = [], plain = [];
  for (const r of strict) { const f = fitAll(rows.filter(x => x !== r)); one.push(r.y[0] - f[0].a[r.set] - (f[0].b[r.id] || 0)); }
  for (const x in FRAMES) for (const id of FRAMES[x]) {
    if (FRAMES[x].length < 2) continue; const rest = rows.filter(r => r.set !== id), f = fitAll(rest), g = frames(rest, f)[x][0];
    for (const r of rows.filter(r => r.set === id)) { gone.push({ x, id, e: r.f[x][0] - g[0] - g[1] * span(r.mins) - (f[0].b[r.id] || 0) }); plain.push({ x, id, e: r.f[x][0] }); }
  }
  const cells = {};
  for (const s of sets) {
    if (s.loose) continue; const c = cells[s.tpl] = { a: [r3(fit[0].a[s.id]), r3(fit[1].a[s.id])], m: {} }; if (s.id in sf.a) c.p = [r3(sf.a[s.id]), s.mins];
    for (const r of rows.filter(r => r.set === s.id && r.known)) { c.m[r.id] = [r3(r.real / r.est), r3(r.used ? r.used / r.tokens : Math.exp(fit[1].a[s.id] + (fit[1].b[r.id] || 0))), r.ver]; const a = acc.find(x => x.set === s.id && x.id === r.id); if (a) c.m[r.id].push(r3(a.ly)); }
  }
  const model = Object.fromEntries(Object.keys(fit[0].b).sort().map(m => [m, [r3(fit[0].b[m]), r3(fit[1].b[m] || 0), r3(sf.b[m] || 0)]]));
  const q80 = l => r3(quantile(l.map(Math.abs), .8));
  const of = Object.fromEntries(TASKS.filter(t => FRAMES[t.frame] && !cells[t.id]).map(t => [t.id, t.frame]));
  const MEASURED = { cells, model, of, frame: Object.fromEntries(Object.entries(fr).map(([x, l]) => [x, l.flat().map(r3)])), span: SPAN, spread: { cell: q80(one), frame: q80(gone.map(g => g.e)) } };
  // 실측이 없는 작업에 다른 과제들의 값을 평균해 옮겨 쓰면 나아지는지: 과제를 통째로 빼고 본다.
  const sig = x => 1 / (1 + Math.exp(-x)), moved = [], asis = []; for (const id of strictSets) { const others = strictSets.filter(x => x !== id).map(x => sf.a[x]), shift = mean(others); for (const r of acc.filter(r => r.set === id)) { moved.push(sig(logit(r.P) + shift) - r.acc); asis.push(r.P - r.acc); } }
  return { MEASURED, rows, fit, one, gone, plain, sets, acc, sone, sflat, sraw, sfit, gOld, gNew, refit, moved, asis };
}
const text = M => `// scripts/measure.mjs 가 test/costs.json 에서 만든 파일. 손으로 고치지 않는다.
// cells: 실측이 있는 작업. a 는 작업의 값 [비용, 토큰](로그), p 는 [성공률의 작업 값(로짓), 잰 과제에 사람이 걸리는 분], m 은 모델마다 [실측/어림 비용, 실측/어림 토큰, 잰 모델의 판, 정답률의 로짓].
// of: 실측은 없지만 보정하는 작업과 그 틀.
// model: 모델이 어림보다 더 쓰는 정도 [비용, 토큰](로그)와 성공률의 모델 값(로짓). frame: 틀마다 [비용 높이, 비용 기울기, 토큰 높이, 토큰 기울기]. 높이는 사람이 240분 걸리는 일에서의 값이고 기울기는 시간이 두 배가 될 때 더하는 값이다(로그).
// spread: 다시 맞혀 본 오차의 80% 범위(로그). cell 은 실측이 있는 작업, frame 은 없는 작업.
export const MEASURED = ${JSON.stringify(M).replace(/("(?:cells|model|of|frame|span|spread)":)/g, '\n  $1').replace(/\}$/, '\n}')};
`;
export const fileText = data => text(build(data).MEASURED);

if (import.meta.url === `file://${process.argv[1]}`) {
  const data = read('../test/costs.json'), B = build(data), f = (x, d = 2) => x.toFixed(d), off = l => { const a = l.map(Math.abs); return `벗어난 배수 중앙값 ${f(Math.exp(median(a)))}, 2배 안 ${Math.round(a.filter(x => x <= Math.log(2) + 1e-9).length / a.length * 100)}%, 3배 안 ${Math.round(a.filter(x => x <= Math.log(3) + 1e-9).length / a.length * 100)}%, 열에 여덟은 ${f(Math.exp(quantile(a, .8)))}배 안`; };
  writeFileSync(new URL('../web/measured.js', import.meta.url), text(B.MEASURED));
  console.log('과제별 실측/어림(보정 전)');
  for (const s of B.sets) { const l = B.rows.filter(r => r.set === s.id); console.log(`  ${s.id.padEnd(6)} ${s.tpl.padEnd(13)} ${String(s.mins).padStart(4)}분 ${String(l.length).padStart(3)}줄  비용 ${f(Math.exp(median(l.map(r => r.y[0])))).padStart(6)}배  토큰 ${(l.some(r => r.y[1] !== null) ? f(Math.exp(median(l.filter(r => r.y[1] !== null).map(r => r.y[1])))) : '-').padStart(6)}배${s.loose ? '  (확인용)' : ''}`);
    if (process.argv.includes('--rows')) for (const r of l) console.log(`      ${r.id.padEnd(16)} 어림 $${f(r.est).padStart(7)}  실측 $${f(r.real).padStart(7)}  ${f(r.real / r.est)}배`); }
  const strict = B.rows.filter(r => !r.loose);
  console.log(`\n보정 전, 실측이 있는 작업 ${strict.length}줄: ${off(strict.map(r => r.y[0]))}`);
  console.log(`작업의 값만 맞춤(모델마다의 값 없이): ${off(strict.map(r => r.y[0] - mean(strict.filter(x => x.set === r.set).map(x => x.y[0]))))}`);
  console.log(`줄 하나를 빼고 맞혀 봄(작업 + 모델): ${off(B.one)}`);
  for (const p of [0, .5, 1, 2, 4]) { const b = build(data, p); console.log(`    당기는 세기 ${p}: 열에 여덟 ${f(Math.exp(quantile(b.one.map(Math.abs), .8)))}배, 제곱 평균 ${f(Math.sqrt(mean(b.one.map(x => x * x))))}`); }
  for (const x of Object.keys(FRAMES)) { const g = B.gone.filter(r => r.x === x); if (g.length) console.log(`틀 ${x}: 과제를 통째로 빼고 맞혀 봄 ${off(g.map(r => r.e))} | 보정 없이 ${off(B.plain.filter(r => r.x === x).map(r => r.e))}`); }
  console.log('\n모델의 값(비용 배수):', Object.entries(B.MEASURED.model).sort((a, b) => a[1][0] - b[1][0]).map(([m, v]) => `${m} ${f(Math.exp(v[0]))}`).join(', '));
  console.log('틀의 직선 [240분에서의 배수, 시간이 두 배일 때 곱]:', Object.entries(B.MEASURED.frame).map(([x, v]) => `${x} 비용 ${f(Math.exp(v[0]))}x${f(Math.exp(v[1]))} 토큰 ${f(Math.exp(v[2]))}x${f(Math.exp(v[3]))}`).join(' | '));
  console.log('범위:', JSON.stringify(B.MEASURED.spread));
  const ae = l => `평균 오차 ${f(mean(l.map(Math.abs)) * 100, 1)}%p, 10%p 안 ${Math.round(l.filter(x => Math.abs(x) <= .1).length / l.length * 100)}%`;
  console.log(`\n성공률(정답률이 있는 ${B.sone.length}줄). 다시 구한 능력의 기울기 code ${B.refit.code}, work ${B.refit.work} (쓰지 않음)`);
  console.log(`  실측이 없는 작업에 다른 과제들의 값을 옮겨 쓰면: ${ae(B.moved)} | 계산식 그대로: ${ae(B.asis)}`);
  console.log(`  계산식 그대로: ${ae(B.sraw)} | 작업의 값만, 한 줄씩 빼고: ${ae(B.sflat)} | 작업과 모델의 값, 한 줄씩 빼고: ${ae(B.sone)}`);
  console.log(`  과제 안에서 모델들의 차이(로짓, 평균을 뺀 오차의 제곱 평균): 이전 기울기 ${f(Math.sqrt(mean(B.gOld.map(x => x * x))), 3)} | 그 과제를 빼고 구한 기울기 ${f(Math.sqrt(mean(B.gNew.map(x => x * x))), 3)}`);
  for (const p of [.5, 1, 2, 4, 8]) { const l = []; for (const r of B.acc.filter(r => !r.loose)) { const g = B.sfit(B.acc.filter(x => x !== r), p); l.push(1 / (1 + Math.exp(-(Math.log(r.P / (1 - r.P)) + g.a[r.set] + (g.b[r.id] || 0)))) - r.acc); } console.log(`    당기는 세기 ${p}: ${ae(l)}`); }
  console.log('  과제의 값(로짓):', Object.entries(B.sfit(B.acc, 2).a).map(([k, v]) => `${k} ${f(v)}`).join(', '));
}
