// 가격과 능력 점수를 웹에서 받아 web/catalog.json 을 새로 쓴다. GitHub Actions 가 주기적으로 돌린다.
import { readFile, writeFile, rename, appendFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { FAMILIES, version, normal } from './families.mjs';

const PRICES = 'https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json';
const ARENA = (board, offset) => `https://datasets-server.huggingface.co/rows?dataset=lmarena-ai/leaderboard-dataset&config=${board}&split=latest&offset=${offset}&length=100`;
const RATE = 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=KRW';
export const BOARDS = ['text', 'webdev', 'agent'];
const OUT = new URL('../web/catalog.json', import.meta.url);
const r = (x, n = 4) => +(+x).toFixed(n);

async function json(url, tries = 4) {
  for (let i = 1; ; i++) try {
    const res = await fetch(url, { headers: { 'user-agent': 'ai-price updater' }, signal: AbortSignal.timeout(60000) });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return await res.json();
  } catch (e) { if (i >= tries) throw e; await new Promise(f => setTimeout(f, i * i * 3000)); }
}
export async function board(name, get = json) {
  const rows = []; let date = '';
  for (let offset = 0; offset < 1500; offset += 100) {
    const page = (await get(ARENA(name, offset))).rows.map(x => x.row);
    const all = page.filter(x => x.category === 'overall');
    rows.push(...all.map(x => ({ name: x.model_name, score: x.rating ?? x.score }))); date ||= page[0]?.leaderboard_publish_date || '';
    if (all.length < 100) break;
  }
  if (rows.length < 20) throw new Error(`${name} 순위가 ${rows.length}줄뿐임`);
  return { rows, date: String(date).slice(0, 10) };
}
// 순위 점수를 0~10 으로 맞춘다. 기준은 2026년 12월 순위이고, 이후에도 같은 자를 쓴다.
const clamp = x => Math.min(10.5, Math.max(1, x));
export const SCALE = { text: s => clamp(5 + (s - 1440) / 28), webdev: s => clamp(3.5 + (s - 1564) / 289 * 6.5), agent: s => clamp(3.5 + (s + .04) / .34 * 6) };

export function priceOf(fam, table, today) {
  const hits = [];
  for (const [k, v] of Object.entries(table)) {
    const m = k.toLowerCase().match(fam.price), i = v?.input_cost_per_token, o = v?.output_cost_per_token;
    if (!m || !(i > 0) || !(o > 0) || (v.deprecation_date && v.deprecation_date < today)) continue;
    hits.push({ k: k.toLowerCase(), v, ver: version(m[1]), label: (m[1] || '').replace('-', '.') });
  }
  if (!hits.length) return null;
  const top = Math.max(...hits.map(h => h.ver)), same = hits.filter(h => h.ver === top).sort((a, b) => a.v.input_cost_per_token - b.v.input_cost_per_token || a.label.length - b.label.length);
  const h = same.find(x => fam.official && x.k.startsWith(fam.official)) || same[Math.floor((same.length - 1) / 2)], v = h.v, M = 1e6;
  const long = Object.keys(v).map(k => k.match(/^input_cost_per_token_above_(\d+)k_tokens$/)).filter(Boolean)[0];
  const i = v.input_cost_per_token, o = v.output_cost_per_token;
  return { ver: h.label, i: r(i * M), o: r(o * M), c: r((v.cache_read_input_token_cost ?? i) * M), batch: v.input_cost_per_token_batches ? r(v.input_cost_per_token_batches / i, 2) : 1, ctx: v.max_input_tokens || 0,
    long: long ? [long[1] * 1000, r(v[long[0]] / i, 2), r((v[`output_cost_per_token_above_${long[1]}k_tokens`] || o) / o, 2)] : null };
}
// 새 버전의 점수가 아직 없으면 바로 앞 버전 점수를 쓰고 est 로 표시한다.
export function capOf(fam, boards, ver) {
  const cap = {}; let est = false;
  for (const b of BOARDS) {
    const best = {};
    for (const x of boards[b].rows) { const m = normal(x.name).match(fam.arena); if (m && Number.isFinite(x.score)) { const v = version(m[1]); if (v <= ver) best[v] = Math.max(best[v] ?? -1e9, x.score); } }
    const vs = Object.keys(best).map(Number).sort((a, c) => c - a);
    if (vs.length) { cap[b] = r(SCALE[b](best[vs[0]]), 1); if (vs[0] !== ver) est = true; } else est = true;
  }
  return { cap, est };
}
const FIELDS = ['ver', 'i', 'o', 'c', 'batch', 'ctx', 'long'];
// 새 값을 받아들일지 한곳에서 정한다. 거절할 까닭이 있으면 그 말을, 없으면 빈 말을 돌려준다.
export function doubt(was, next) {
  if (!next) return '가격을 찾지 못함'; if (!Object.keys(next.cap).length) return '능력 점수를 찾지 못함'; if (!was) return '';
  if (version(next.ver) < version(was.ver)) return `버전이 ${was.ver}에서 ${next.ver}(으)로 내려감`;
  const jump = Math.max(next.i / was.i, was.i / next.i, next.o / was.o, was.o / next.o), top = version(next.ver) === version(was.ver) ? 5 : 20; if (jump > top) return `가격이 ${jump.toFixed(1)}배 달라짐 (새 값 ${next.i}/${next.o})`;
  const lost = Object.keys(was.cap).filter(k => next.cap[k] == null); return lost.length ? `${lost.join(', ')} 점수가 사라짐` : '';
}
export function build({ table, boards, rate, old, now }) {
  const warn = [], models = [], today = now.slice(0, 10), before = Object.fromEntries((old?.models || []).map(m => [m.id, m]));
  for (const f of FAMILIES) {
    const p = priceOf(f, table, today), was = before[f.id], next = p && { ...p, ...capOf(f, boards, version(p.ver)) }, why = doubt(was, next);
    // 믿기 어려우면 모델 하나를 통째로 이전 값으로 두고, 그 값을 마지막으로 확인한 때(kept)를 남긴다.
    if (why) { warn.push(`${f.id}: ${why}${was ? '. 이전 값을 유지함' : ''}`); if (was) models.push({ ...was, kept: was.kept || old.checked }); continue; }
    const changed = was && (was.i !== next.i || was.o !== next.o || was.ver !== next.ver), { cap, est } = next;
    models.push({ id: f.id, svc: f.svc, name: f.name.replace('{v}', p.ver).replace('  ', ' '), ...Object.fromEntries(FIELDS.map(k => [k, p[k]])), cap, est, was: changed ? { name: was.name, i: was.i, o: was.o, date: today } : was?.was });
  }
  if (models.length < 15) throw new Error(`모델이 ${models.length}개뿐이라 갱신하지 않음`);
  const known = n => FAMILIES.some(f => f.arena.test(normal(n))), fresh = [...new Set(BOARDS.flatMap(b => boards[b].rows.slice(0, 20).map(x => x.name).filter(n => !known(n))))];
  return { catalog: { checked: now, boards: Object.fromEntries(BOARDS.map(b => [b, boards[b].date])), rate: rate || old?.rate, models }, warn, fresh };
}
async function main() {
  const old = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => null);
  const [table, ...bs] = await Promise.all([json(PRICES), ...BOARDS.map(b => board(b))]);
  const rate = await json(RATE).then(x => x.rates.KRW).catch(() => null);
  const { catalog, warn, fresh } = build({ table, boards: Object.fromEntries(BOARDS.map((b, i) => [b, bs[i]])), rate: rate > 500 && rate < 3000 ? rate : null, old, now: new Date().toISOString() });
  if (!rate) warn.push('환율을 받지 못해 이전 값을 유지함');
  await writeFile(new URL('catalog.tmp', OUT), JSON.stringify(catalog, null, 1) + '\n'); await rename(new URL('catalog.tmp', OUT), OUT);
  const text = [`모델 ${catalog.models.length}개, 환율 ${catalog.rate}, 순위 기준일 ${JSON.stringify(catalog.boards)}`, ...warn.map(w => `- 확인 필요: ${w}`), fresh.length ? `- 아직 다루지 않는 상위 모델: ${fresh.join(', ')}` : ''].filter(Boolean).join('\n');
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, text + '\n');
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `warn=${warn.join('; ').replace(/\n/g, ' ')}\n`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
