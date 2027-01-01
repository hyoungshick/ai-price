// 가격과 능력 점수를 웹에서 받아 web/catalog.json 을 새로 쓴다. GitHub Actions 가 주기적으로 돌린다.
import { readFile, writeFile, rename, appendFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { FAMILIES, MEDIA, SKIP, version, normal } from './families.mjs';

const PRICES = 'https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json';
const ARENA = (board, offset) => `https://datasets-server.huggingface.co/rows?dataset=lmarena-ai/leaderboard-dataset&config=${board}&split=latest&offset=${offset}&length=100`;
const RATE = 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=KRW';
export const BOARDS = ['text', 'webdev', 'agent'];
// 품질 점수표가 있는 매체와 그 판 이름
export const MEDIA_BOARDS = { image: 'text_to_image', video: 'text_to_video' };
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

// 매체 점수는 2026년 12월 판의 1위를 10 으로 두고 40점마다 1씩 뺀다. 이후에도 같은 자를 쓰므로 더 나은 모델은 10 을 넘는다.
export const MEDIA_SCALE = { image: s => Math.max(1, 10 + (s - 1429) / 40), video: s => Math.max(1, 10 + (s - 1612) / 40) };
// 토큰으로 값을 매기는 그림 모델의 한 장 값. 같은 목록의 gpt-image-1 에서 중간 품질 1024x1024 한 장 값을 토큰 값으로 나누면 1,050 토큰이다.
const IMAGE_TOKENS = 1050, SPEAK = 15;
// 단위 하나의 값(달러). 그림은 장, 영상은 720p 의 초, 읽기는 글자(초로 매기면 초에 15자로 셈), 받아쓰기는 초, 음악은 곡.
const UNIT = {
  image: v => v.output_cost_per_image ?? v.input_cost_per_image ?? (v.output_cost_per_image_token > 0 ? v.output_cost_per_image_token * IMAGE_TOKENS : 0),
  video: v => v.output_cost_per_second_720p ?? v.output_cost_per_second ?? v.output_cost_per_video_per_second,
  speech: v => v.input_cost_per_character ?? (v.output_cost_per_second > 0 ? v.output_cost_per_second / SPEAK : 0),
  listen: v => v.input_cost_per_second, music: v => v.output_cost_per_image
};
export function mediaOf(fam, table, today) {
  const hits = [];
  for (const [k, v] of Object.entries(table)) { const m = k.toLowerCase().match(fam.price), ver = m && m.slice(1).find(Boolean), u = m && v && UNIT[fam.kind](v); if (u > 0 && !(v.deprecation_date && v.deprecation_date < today)) hits.push({ u, ver: version(ver), label: (ver || '').replace('-', '.') }); }
  if (!hits.length) return null;
  const top = Math.max(...hits.map(h => h.ver)), same = hits.filter(h => h.ver === top).sort((a, b) => a.u - b.u || a.label.length - b.label.length), h = same[fam.resale ? same.length - 1 : Math.floor((same.length - 1) / 2)];
  return { ver: h.label, u: r(h.u, 7) };
}
// 점수표가 없는 종류는 점수 없이 둔다. 점수표가 있는데 이 버전의 점수가 없으면 바로 앞 버전 점수를 쓰고 est 로 표시한다.
export function mediaCap(fam, boards, ver) {
  if (!fam.arena) return { cap: {}, est: false }; const best = {};
  for (const x of boards[fam.kind]?.rows || []) { const m = normal(x.name).match(fam.arena); if (m && Number.isFinite(x.score)) { const v = version(m[1]); if (v <= ver) best[v] = Math.max(best[v] ?? -1e9, x.score); } }
  const vs = Object.keys(best).map(Number).sort((a, c) => c - a); return vs.length ? { cap: { [fam.kind]: r(MEDIA_SCALE[fam.kind](best[vs[0]]), 1) }, est: vs[0] !== ver } : null;
}
export function mediaDoubt(fam, was, next, scored) {
  if (!next) return '가격을 찾지 못함'; if (fam.arena && !scored) return '품질 점수를 찾지 못함'; if (!was) return '';
  if (version(next.ver) < version(was.ver)) return `버전이 ${was.ver}에서 ${next.ver}(으)로 내려감`;
  const jump = Math.max(next.u / was.u, was.u / next.u), top = version(next.ver) === version(was.ver) ? 5 : 20; return jump > top ? `가격이 ${jump.toFixed(1)}배 달라짐 (새 값 ${next.u})` : '';
}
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
    for (const x of boards[b].rows) { const m = normal(x.name).match(fam.arena); if (m && Number.isFinite(x.score)) { const v = m[1] ? version(m[1]) : ver; if (v <= ver) best[v] = Math.max(best[v] ?? -1e9, x.score); } } // 이름에 버전이 없는 줄은 지금 버전으로 본다
    const vs = Object.keys(best).map(Number).sort((a, c) => c - a);
    if (vs.length) { cap[b] = r(SCALE[b](best[vs[0]]), 1); if (vs[0] !== ver) est = true; } else est = true;
  }
  return { cap, est };
}
// 같은 서비스의 다른 모델에 밀리는 모델: 그 모델보다 싸지 않으면서 어느 판에서도 점수가 높지 않다(차이 0.25 안은 같다고 본다). 점수표가 없는 종류는 값만 견준다.
// 목록에서 뺄지는 사람이 정한다. 갱신할 때마다 실행 요약에 적는다. keep 은 구독에 들어 있어 밀려도 두는 모델이다.
export function outclassed(models, keep = []) {
  const kind = m => m.media || '', price = m => (m.media ? [m.u] : [m.i, m.o]), le = (a, b) => a.every((x, i) => x <= b[i] * 1.001);
  const beats = (a, b) => kind(a) === kind(b) && a.svc === b.svc && a !== b && (a.len || Infinity) >= (b.len || Infinity) && le(price(a), price(b)) && Object.keys(b.cap).every(k => (a.cap[k] ?? -1) >= b.cap[k] - .25) && (price(a).some((x, i) => x < price(b)[i] * .999) || Object.keys(b.cap).some(k => a.cap[k] > b.cap[k] + .25) || a.id < b.id);
  return models.filter(b => !keep.includes(b.id) && models.some(a => beats(a, b) && !(beats(b, a) && b.id < a.id))).map(b => b.id);
}
const FIELDS = ['ver', 'i', 'o', 'c', 'batch', 'ctx', 'long'];
// 새 값을 받아들일지 한곳에서 정한다. 거절할 까닭이 있으면 그 말을, 없으면 빈 말을 돌려준다.
export function doubt(was, next) {
  if (!next) return '가격을 찾지 못함'; if (!Object.keys(next.cap).length) return '능력 점수를 찾지 못함'; if (!was) return '';
  if (version(next.ver) < version(was.ver)) return `버전이 ${was.ver}에서 ${next.ver}(으)로 내려감`;
  const jump = Math.max(next.i / was.i, was.i / next.i, next.o / was.o, was.o / next.o), top = version(next.ver) === version(was.ver) ? 5 : 20; if (jump > top) return `가격이 ${jump.toFixed(1)}배 달라짐 (새 값 ${next.i}/${next.o})`;
  const lost = Object.keys(was.cap).filter(k => next.cap[k] == null); return lost.length ? `${lost.join(', ')} 점수가 사라짐` : '';
}
export function build({ table, boards, rate, old, now, keep = [] }) {
  const warn = [], models = [], today = now.slice(0, 10), before = Object.fromEntries((old?.models || []).map(m => [m.id, m]));
  for (const f of FAMILIES) {
    const p = priceOf(f, table, today), was = before[f.id], next = p && { ...p, ...capOf(f, boards, version(p.ver)) }, why = doubt(was, next);
    // 믿기 어려우면 모델 하나를 통째로 이전 값으로 두고, 그 값을 마지막으로 확인한 때(kept)를 남긴다.
    if (why) { warn.push(`${f.id}: ${why}${was ? '. 이전 값을 유지함' : ''}`); if (was) models.push({ ...was, kept: was.kept || old.checked }); continue; }
    const changed = was && (was.i !== next.i || was.o !== next.o || was.ver !== next.ver), { cap, est } = next;
    models.push({ id: f.id, svc: f.svc, name: f.name.replace('{v}', p.ver).replace('  ', ' '), ...Object.fromEntries(FIELDS.map(k => [k, p[k]])), cap, est, was: changed ? { name: was.name, i: was.i, o: was.o, date: today } : was?.was });
  }
  if (models.length < 15) throw new Error(`모델이 ${models.length}개뿐이라 갱신하지 않음`);
  for (const f of MEDIA) {
    const p = mediaOf(f, table, today), was = before[f.id], c = p && mediaCap(f, boards, version(p.ver)), why = mediaDoubt(f, was, p, c);
    if (why) { warn.push(`${f.id}: ${why}${was ? '. 이전 값을 유지함' : ''}`); if (was) models.push({ ...was, kept: was.kept || old.checked }); continue; }
    const changed = was && (was.u !== p.u || was.ver !== p.ver);
    models.push({ id: f.id, svc: f.svc, media: f.kind, name: f.name.replace('{v}', p.ver).replace('  ', ' '), ver: p.ver, u: p.u, ...(f.len ? { len: f.len } : {}), ...(f.resale ? { resale: true } : {}), cap: c.cap, est: c.est, was: changed ? { name: was.name, u: was.u, date: today } : was?.was });
  }
  const known = n => FAMILIES.some(f => f.arena.test(normal(n))) || SKIP.some(r => r.test(normal(n))), fresh = [...new Set(BOARDS.flatMap(b => boards[b].rows.slice(0, 20).map(x => x.name).filter(n => !known(n))))];
  for (const k of Object.keys(MEDIA_BOARDS)) fresh.push(...(boards[k]?.rows || []).slice().sort((a, b) => b.score - a.score).slice(0, 8).map(x => x.name).filter(n => !MEDIA.some(f => f.kind === k && f.arena && f.arena.test(normal(n))) && !SKIP.some(r => r.test(normal(n)))));
  const weak = outclassed(models, keep);
  return { weak, catalog: { checked: now, boards: Object.fromEntries([...BOARDS, ...Object.keys(MEDIA_BOARDS)].map(b => [b, boards[b]?.date || old?.boards?.[b]]).filter(x => x[1])), rate: rate || old?.rate, models }, warn, fresh };
}
async function main() {
  const old = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => null);
  const [table, ...bs] = await Promise.all([json(PRICES), ...BOARDS.map(b => board(b))]);
  // 매체 점수표를 받지 못해도 글 모델 갱신은 한다. 그때 매체 모델은 이전 값을 지킨다.
  const media = Object.fromEntries(await Promise.all(Object.entries(MEDIA_BOARDS).map(async ([k, b]) => [k, await board(b).catch(() => null)])));
  const rate = await json(RATE).then(x => x.rates.KRW).catch(() => null);
  const { catalog, warn, fresh, weak } = build({ table, boards: { ...Object.fromEntries(BOARDS.map((b, i) => [b, bs[i]])), ...media }, rate: rate > 500 && rate < 3000 ? rate : null, old, now: new Date().toISOString(), keep: [...new Set(JSON.parse(await readFile(new URL('../web/plans.json', import.meta.url), 'utf8')).plans.flatMap(p => p.models || []))] });
  if (!rate) warn.push('환율을 받지 못해 이전 값을 유지함');
  await writeFile(new URL('catalog.tmp', OUT), JSON.stringify(catalog, null, 1) + '\n'); await rename(new URL('catalog.tmp', OUT), OUT);
  const text = [`모델 ${catalog.models.length}개, 환율 ${catalog.rate}, 순위 기준일 ${JSON.stringify(catalog.boards)}`, ...warn.map(w => `- 확인 필요: ${w}`), fresh.length ? `- 아직 다루지 않는 상위 모델: ${fresh.join(', ')}` : '', weak.length ? `- 같은 서비스의 다른 모델에 밀려 뺄 만한 모델: ${weak.join(', ')}` : ''].filter(Boolean).join('\n');
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, text + '\n');
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `warn=${warn.join('; ').replace(/\n/g, ' ')}\n`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
