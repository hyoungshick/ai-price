import { KINDS, credit } from '../web/engine.js';
const ID = /^[a-z0-9]{1,24}$/;
export const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
// 밖에서 온 기록은 여기서 확인한 모양만 저장한다.
export function check(x) {
  if (!x || !/^[\w-]{36}$/.test(x.id) || !ID.test(x.tpl) || !['done', 'part', 'fail'].includes(x.outcome) || !Array.isArray(x.steps) || !x.steps.length || x.steps.length > 12) return null;
  const steps = []; for (const s of x.steps) { if (!s || !KINDS.includes(s.kind) || !ID.test(s.model) || !/^[\d.]{0,8}$/.test(s.ver) || !(s.d >= 0 && s.d <= 10)) return null; steps.push({ kind: s.kind, model: s.model, ver: s.ver, d: Math.round(s.d) }); }
  const ok = x.cost > 0 && x.est > 0 && Number.isFinite(x.cost / x.est);
  return { id: x.id, tpl: x.tpl, outcome: x.outcome, bad: Number.isInteger(x.bad) && x.bad >= 0 && x.bad < steps.length ? x.bad : -1, steps, ratio: ok ? Math.log(Math.min(5, Math.max(.2, x.cost / x.est))) : null };
}
export const credits = x => x.steps.map((_, i) => credit(x, i));
