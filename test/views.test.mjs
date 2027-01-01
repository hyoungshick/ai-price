import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Quote, table } from '../web/engine.js'; import { TASKS, CORE, PRESETS } from '../web/tasks.js'; import { Locale } from '../web/locale.js'; import { Search } from '../web/state.js';
import { HomeView, ListView, DetailView, PriceView, GuideView, HistoryView } from '../web/views.js';
const read = f => JSON.parse(readFileSync(new URL('../web/' + f, import.meta.url))), cat = read('catalog.json'), sub = read('plans.json');
const fake = lang => { const a = { cat, plans: sub.plans, planDate: sub.checked, byId: table(cat.models), mine: { lang, own: [], cache: true, batch: false }, locale: new Locale(lang, cat.rate), search: new Search(), records: { mine: [], shared: null, url: '' }, visits: { mine: [] }, view: 'simple', outcome: '', message: '', folds: new Map(), items: [] };
  a.quote = (own = a.mine.own, s = a.search) => new Quote({ models: cat.models, plans: a.plans, tpl: s.tpl, steps: s.steps, qty: s.qty, minutes: s.minutes, each: s.task.each, edits: s.edits, opt: { ...s.rules(cat.models), own, cache: a.mine.cache, batch: a.mine.batch } }); a.sample = () => { const s = new Search(); s.setTask?.('survey'); return s; }; return a; };
const sane = (html, where) => { assert.ok(html.length > 50, where); assert.doesNotMatch(html, /undefined|NaN|\[object|Infinity/, where); };
test('모든 화면과 탭이 두 언어로 그려진다', () => {
  for (const lang of ['ko', 'en']) { const a = fake(lang); for (const V of [HomeView, PriceView, GuideView, HistoryView]) sane(new V(a).html(), lang + V.name);
    for (const t of [...CORE, ...PRESETS.filter((_, i) => i % 12 === 0)]) for (const freq of [1, 300]) { a.search.setTask(t.id); a.search.freq = freq;
      for (const tab of ['api', 'plan']) for (const own of [[], sub.plans.map(p => p.id)]) { a.mine.own = own; a.search.look = { ...a.search.look, tab }; sane(new ListView(a).html(), [lang, t.id, tab, freq].join()); }
      a.mine.own = []; a.search.pick = a.quote().list()[0].pick; for (const view of ['simple', 'cost', 'token', 'edit', 'json', 'csv']) { a.view = view; sane(new DetailView(a).html(), [lang, t.id, view].join()); } } }
});

test('간격은 정한 눈금만 쓴다', () => { const ok = new Set([0, 2, 4, 8, 12, 16, 24, 32, 48, 56]), css = ['style.css', 'views.js'].map(f => readFileSync(new URL('../web/' + f, import.meta.url), 'utf8')).join('\n'); for (const [all, v] of css.matchAll(/(?:gap|margin|padding)[\w-]*:([^;}"]+)/g)) for (const [, n] of v.matchAll(/(\d+)px/g)) assert.ok(ok.has(+n), all); });

test('서비스 이름은 두 언어와 공유 제목에서 같다', async () => {
  const { readFile } = await import('node:fs/promises');
  const { TEXT } = await import('../web/i18n.js');
  const name = TEXT.ko.title;
  assert.equal(TEXT.en.title, name);
  const page = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes(`<title>${name} - ${TEXT.ko.tagline}</title>`));
  assert.ok(page.includes(`og:title" content="${name} - ${TEXT.ko.tagline} | ${TEXT.en.tagline}"`));
});

test('어떤 작업이든 추천, 품질 우선, 가성비가 화면에 나오고, 자세히 보기의 표시가 목록과 같다', () => {
  const a = fake('ko'), T = a.locale; for (const own of [[], sub.plans.map(p => p.id)]) { a.mine.own = own; for (const t of TASKS) { a.search.setTask(t.id); const html = new ListView(a).html(); for (const b of ['rec', 'top', 'low']) assert.match(html, new RegExp(`<span class="badge[^"]*">${T.t(b)}</span>`), t.id + b);
    if (CORE.includes(t)) for (const x of a.items.filter(x => x.badges.length)) { a.search.pick = [...x.pick]; const head = new DetailView(a).html().match(/<h1[^>]*>(.*?)<\/h1>/)[1]; for (const b of ['rec', 'top', 'low']) assert.equal(head.includes(`>${T.t(b)}</span>`), x.badges.includes(b), t.id + b); } } }
});
test('내 구독은 옆 칸이 아니라 검색창과 조건 줄 바로 아래에 한 줄로 나오고, 펼치면 서비스마다 하나를 고른다', () => {
  for (const lang of ['ko', 'en']) { const a = fake(lang); a.mine.own = ['aipro', 'cmax']; a.search.setTask('mail');
    for (const [V, before, after] of [[HomeView, 'class="find"', 'class="ex"'], [ListView, 'id="cond"', 'id="bar"']]) { const h = new V(a).html(), at = h.indexOf('id="fold-own"'), side = h.slice(h.indexOf('id="side"'), h.indexOf('</aside>'));
      assert.ok(at > h.indexOf(before) && at < h.indexOf(after), V.name); assert.ok(!side.includes('plan-'), V.name); assert.match(h, /aria-expanded="false">[^<]*: Claude Max, Google AI Pro</); assert.match(h, /class="plans folded"/);
      for (const k of new Set(sub.plans.map(p => p.svc))) assert.match(h, new RegExp(`<select id="plan-${k}"`), k); assert.match(h, /<option value="cmax" selected>Max<\/option>/); assert.match(h, /<option value="aiultra">Ultra<\/option>/); assert.match(h, /<option value="glmlite">Coding Lite<\/option>/); assert.equal(h.split('id="plan-claude"').length, 2);
      a.folds.set('own', true); assert.match(new V(a).html(), /class="plans"/); a.folds.delete('own'); }
    a.mine.own = []; assert.match(new HomeView(a).html(), new RegExp(`aria-expanded="false">[^<]*: ${lang === 'ko' ? '없음' : 'None'}<`)); }
});
test('잘 모르는 일이면 걸리는 시간을 고치라고 알린다', () => { for (const [lang, word] of [['ko', '사람이 하면'], ['en', 'Human time']]) { const a = fake(lang); a.search.ask('qwerty zxcv', []); assert.ok(a.search.none); const h = new ListView(a).html(), g = h.slice(h.indexOf('id="guess"')); assert.ok(g.slice(0, 400).includes(word), lang); } });
test('판매가 끝난 구독은 내 구독에서만 고르고, 요금제 비교에는 쓰는 사람에게만 나온다', () => { const a = fake('ko'); a.search.setTask('mail'); a.search.look = { ...a.search.look, tab: 'plan' };
  const h = new ListView(a).html(), body = x => x.slice(x.indexOf('<tbody>')); assert.match(h, /<option value="supergrok">SuperGrok<\/option>/); assert.match(h, /<option value="xpremium">Premium<\/option>/); assert.ok(!body(h).includes('SuperGrok')); assert.ok(body(h).includes('X Subscription Plus')); assert.ok(!body(h).includes('X Subscription Premium'), '모델이 같은 등급은 가장 싼 것만');
  a.mine.own = ['supergrok']; assert.ok(body(new ListView(a).html()).includes('SuperGrok')); });
test('결과 화면은 답이 먼저 보이게 접고 덜어 둔다', () => { for (const lang of ['ko', 'en']) { const a = fake(lang), T = a.locale; a.search.setTask('survey'); const h = new ListView(a).html();
  assert.ok(!/class="svc"><div class="top"><button class="fold" id="fold-(claude|chatgpt|gemini)"/.test(h)); assert.match(h, /<h1 class="vh">/); assert.equal(h.split(T.ago(cat.checked)).length, 2, '확인 시점은 한 번만');
  a.search.pick = [...a.items[0].pick]; a.view = 'simple'; assert.ok(!new DetailView(a).html().includes(T.t('tokensOnce'))); a.view = 'token'; assert.ok(new DetailView(a).html().includes(T.t('tokensOnce'))); } });
test('싸고 짧은 일의 요금제 비교는 분량 탓을 하지 않는다', () => { const a = fake('ko'); a.search.setTask('mail'); a.search.look = { ...a.search.look, tab: 'plan' }; const h = new ListView(a).html(); assert.ok(!h.includes(a.locale.t('planMany'))); assert.ok(h.includes(a.locale.t('planApi'))); });
test('색의 대비가 두 테마에서 기준을 넘는다', () => { const css = readFileSync(new URL('../web/style.css', import.meta.url), 'utf8'), C = Object.fromEntries([...css.matchAll(/--(\w+):light-dark\((#\w+),(#\w+)\)/g)].map(([, k, a, b]) => [k, [a, b]]));
  const lum = h => { h = h.slice(1); if (h.length === 3) h = [...h].map(c => c + c).join(''); const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; }, ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  for (const [f, b, min] of [['ink', 'bg', 4.5], ['sub', 'bg', 4.5], ['sub', 'soft', 4.5], ['ink', 'tint', 4.5], ['deep', 'tint', 4.5], ['blue', 'bg', 5], ['blue', 'soft', 4.5], ['onblue', 'blue', 5], ['edge', 'bg', 3]]) for (const i of [0, 1]) assert.ok(ratio(C[f][i], C[b][i]) >= min, `${f}/${b} ${i} ${ratio(C[f][i], C[b][i]).toFixed(2)}`); });
test('검색창은 준비된 작업 목록을 늘어놓지 않는다', () => { for (const V of [HomeView, ListView]) { const a = fake('ko'); a.search.setTask('mail'); const h = new V(a).html() + new V(a).form(); assert.ok(!/<datalist|list="/.test(h)); } });

test('조합이 셋 이하이면 나머지를 보여 주지 않은 까닭을 한 줄로 알리고, 더 많으면 알리지 않는다', async () => {
  const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../web/views.js', import.meta.url), 'utf8'), i18n = readFileSync(new URL('../web/i18n.js', import.meta.url), 'utf8');
  assert.ok(src.includes("rows.length && rows.length <= FEW && !s.filter.models ? `<p class=\"sub\" id=\"only\">${this.t(rows.length === 1 ? 'only' : 'few', { n: rows.length })}</p>` : ''")); assert.ok(/const FEW = 3;/.test(src)); assert.equal(i18n.match(/ only: '/g).length, 2); assert.equal(i18n.match(/ few: '[^']*\{n\}/g).length, 2);
});
test('작업 목록은 고른 작업만 먼저 넣고, 전체는 따로 채운다', () => {
  const a = fake('ko'); a.search.setTask('survey'); const v = new ListView(a), html = v.html(), sel = html.match(/<select id="tpl"[^>]*>.*?<\/select>/s)[0], all = v.taskOptions();
  assert.match(sel, /data-fill/); assert.equal((sel.match(/<option/g) || []).length, 1); assert.match(sel, /value="survey" selected/);
  for (const t of TASKS) assert.ok(all.includes(`value="${t.id}"`), t.id); assert.match(all, /value="survey" selected/); assert.equal((all.match(/ selected/g) || []).length, 1);
});

