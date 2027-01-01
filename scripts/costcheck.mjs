// 어림한 비용을 공개된 실측 비용과 견준다: node scripts/costcheck.mjs [--tpl swe=bug,...]
// 같은 일을 이 사이트가 찾아 주는 작업으로 놓고, 같은 모델의 가격으로 한 번 시킬 때의 비용을 셈해 실측과의 배수를 낸다.
import { readFileSync } from 'node:fs';
import { Quote } from '../web/engine.js';
import { match, taskById } from '../web/tasks.js';

const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const catalog = read('../web/catalog.json'), data = read('../test/costs.json'), text = catalog.models.filter(m => !m.media), byId = Object.fromEntries(text.map(m => [m.id, m]));
// 가격만 적힌 예전 모델은 같은 서비스의 지금 모델에서 캐시 값의 비율을 빌린다.
const ratio = svc => { const l = text.filter(m => m.svc === svc && m.c > 0).map(m => m.c / m.i).sort((a, b) => a - b); return l[Math.floor(l.length / 2)] ?? .1; };
export const modelOf = r => (r.id ? byId[r.id] : { id: 'x', svc: r.svc, name: r.name, i: r.i, o: r.o, c: r.i * ratio(r.svc), batch: 1, cap: {} });
// 한 번 시킬 때의 비용과 토큰. raw 로 셈해 쌓인 기록의 보정은 넣지 않는다.
export function once(task, m, qty = task.qty) {
  const q = new Quote({ models: [m], plans: [], tpl: task.id, steps: task.steps, qty, each: task.each, opt: {} }); // 사이트(app.js quote)와 같은 설정으로 셈한다
  return task.steps.reduce((a, st) => { const p = q.parts(st, m, true); return { cost: a.cost + p.cost, tokens: a.tokens + p.tokens, out: a.out + p.output + p.reasoning }; }, { cost: 0, tokens: 0, out: 0 });
}
const median = l => { const s = [...l].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : Math.sqrt(s[s.length / 2 - 1] * s[s.length / 2]); };
const spearman = (a, b) => { const rank = l => l.map(x => l.filter(y => y < x).length + (l.filter(y => y === x).length + 1) / 2), ra = rank(a), rb = rank(b), n = a.length, ma = (n + 1) / 2, cov = ra.reduce((s, x, i) => s + (x - ma) * (rb[i] - ma), 0), va = ra.reduce((s, x) => s + (x - ma) ** 2, 0), vb = rb.reduce((s, x) => s + (x - ma) ** 2, 0); return cov / Math.sqrt(va * vb); };
export function check(set, tpl) {
  const task = tpl ? taskById[tpl] : match(set.ask, []).task, rows = set.rows.map(r => { const m = modelOf(r), e = once(task, m); return { name: m.name, est: e.cost, real: r.cost, k: e.cost / r.cost, tokens: e.tokens, used: r.tokens }; });
  const ks = rows.map(r => r.k), off = ks.map(k => Math.max(k, 1 / k));
  return { task, rows, median: median(ks), off: median(off), in2: off.filter(x => x <= 2).length / off.length, in3: off.filter(x => x <= 3).length / off.length, rank: spearman(rows.map(r => r.est), rows.map(r => r.real)), tokens: median(rows.filter(r => r.used).map(r => r.tokens / r.used)) };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const force = Object.fromEntries((process.argv.find(a => a.startsWith('--tpl='))?.slice(6) || '').split(',').filter(Boolean).map(x => x.split('='))), f = (x, d = 2) => x.toFixed(d), all = [];
  for (const set of data.sets) {
    const c = check(set, force[set.id]); if (!set.loose) all.push(...c.rows.map(r => r.k));
    console.log(`\n${set.name} (${set.by}, ${set.date}) = ${c.task.id}${force[set.id] ? ' (지정)' : ''}`);
    if (process.argv.includes('--rows')) for (const r of c.rows) console.log(`  ${r.name.padEnd(20)} 어림 $${f(r.est).padStart(7)}  실측 $${f(r.real).padStart(6)}  ${f(r.k)}배  토큰 ${f(r.tokens / 1e6, 1)}M / ${r.used ? f(r.used / 1e6, 1) + 'M' : '-'}`);
    console.log(`  모델 ${c.rows.length}개 | 어림/실측 중앙값 ${f(c.median)}배 | 벗어난 배수 중앙값 ${f(c.off)} | 2배 안 ${Math.round(c.in2 * 100)}% | 3배 안 ${Math.round(c.in3 * 100)}% | 순위 상관 ${f(c.rank)} | 토큰 어림/실측 ${f(c.tokens)}배`);
  }
  const off = all.map(k => Math.max(k, 1 / k)); console.log(`\n따로 확인하는 묶음을 뺀 ${all.length}건 | 어림/실측 중앙값 ${f(median(all))}배 | 벗어난 배수 중앙값 ${f(median(off))} | 2배 안 ${Math.round(off.filter(x => x <= 2).length / off.length * 100)}% | 3배 안 ${Math.round(off.filter(x => x <= 3).length / off.length * 100)}% | 10배 안 ${Math.round(off.filter(x => x <= 10).length / off.length * 100)}%`);
}
