import { ALL, credit } from '../web/engine.js';
import { TASKS } from '../web/tasks.js';
import { FAMILIES, MEDIA } from '../scripts/families.mjs';
const TPLS = new Set(TASKS.map(t => t.id)), MODELS = new Set([...FAMILIES, ...MEDIA].map(f => f.id));
export const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
// 밖에서 온 기록은 여기서 확인한 모양만 저장한다.
export function check(x) {
  if (!x || !/^[\w-]{36}$/.test(x.id) || !TPLS.has(x.tpl) || !['done', 'part', 'fail'].includes(x.outcome) || !Array.isArray(x.steps) || !x.steps.length || x.steps.length > 12) return null;
  const steps = []; for (const s of x.steps) { if (!s || !ALL.includes(s.kind) || !MODELS.has(s.model) || !/^[\d.]{0,8}$/.test(s.ver) || !(s.d >= 0 && s.d <= 10)) return null; steps.push({ kind: s.kind, model: s.model, ver: s.ver, d: Math.round(s.d) }); }
  return { id: x.id, tpl: x.tpl, outcome: x.outcome, bad: Number.isInteger(x.bad) && x.bad >= 0 && x.bad < steps.length ? x.bad : -1, steps, ratio: Number.isFinite(x.ratio) ? Math.max(-1.609, Math.min(1.609, x.ratio)) : null };
}
// 한 번의 기록은 같은 종류와 모델에 한 표만 낸다. 단계를 늘려도 무게가 늘지 않는다.
export function votes(x) {
  const by = new Map(); x.steps.forEach((s, i) => { const k = s.kind + s.model, v = by.get(k) || { ...s, d: 0, sum: 0, n: 0 }; v.d += s.d; v.sum += credit(x, i); v.n++; by.set(k, v); });
  return [...by.values()].map(({ kind, model, ver, d, sum, n }) => ({ kind, model, ver, d: Math.round(d / n), credit: sum / n }));
}
// 같은 사람으로 보는 단위. IPv6 는 한 집이 나눠 받는 /64 까지만 본다.
export function visitor(ip) { if (!ip.includes(':')) return ip; const [a, b = ''] = ip.split('::'), h = a.split(':').filter(Boolean), t = b.split(':').filter(Boolean); return [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t].slice(0, 4).map(v => parseInt(v, 16).toString(16)).join(':'); }
