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
