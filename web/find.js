// 적은 말에서 가장 가까운 작업을 찾는다. AI 를 부르지 않고, 낱말과 두 글자 조각, 뜻 사전(SAME)이 얼마나 겹치는지로 견준다.
import { SAME } from './presets.js';
import { WORDS } from './words.js';
const LINES = SAME.trim().split('\n').map(l => { const m = l.match(/^(\*)?(!)?(?:=(\S*))?\s*(.*)$/); return { act: !!m[1], firm: !!m[2], kind: m[3] || '', words: m[4].toLowerCase().split(/\s+/) }; });
const EXACT = new Map(), LONG = []; LINES.forEach((l, i) => l.words.forEach(w => { EXACT.set(w, [...(EXACT.get(w) || []), i]); if (/[가-힣]/.test(w) && w.length > 1) LONG.push([w, i]); }));
// 조사와 말끝을 떼고, 영어는 낱말의 뿌리만 남긴다.
const TAIL = /(에게서|으로부터|이랑|에서|에게|한테|까지|부터|처럼|만큼|으로|이나|라고|이라|하고|께서|에는|들을|들이|을|를|은|는|이|가|의|에|로|와|과|도|만|용|께|랑|들)$/, VERB = /(해주세요|해줄래|해줘|해봐|하려고|하기|하는|할까|해야|했는데|하고|해서|합니다|주세요|줄래|싶어|싶다)$/;
const LIGHT = new Set('a an the to of for in on and or my me our your is are be it this that with from at as i we how do does can please help need want some into about by new first last his her their there what 좀 제발 내 우리 저 제 나 너 이 그 저기 이거 그거 거 것 수 때 중 등 꼭 더 잘 다 안 못 처음 같은 같이 하면 하고 있는 있을 없는 좋은 좋을 할 한 하는 된 되는 될 되나 싶어 싶다 싶은 해줘 해주세요 도와줘 도와주세요 알려줘 알려주세요 보여줘 보여주세요 봐줘 써줘 뭐 뭐가 뭔지 뭐가 어떻게 얼마 얼마나 얼마로 무슨 어떤 다음 지난 이번 오늘 내일 요즘 주 어디 언제 어때 관련 대한 위한 대해 대해서 위해 정도 조금 많이 너무 아주 그냥 방법 법 하는데 하려는데 했는데 났는데 있어 있어요 없어 없어요 해야 해요 하나 하기 왜 하는지 필요한지 써야 어디로 어디에 모르겠어 건지 만들기 만드는 만들어 새로 이미 자꾸 계속 갑자기 해 돼 봐 가 줘 make create write me'.split(' '));
const stemKo = w => { for (let i = 0; i < 2; i++) { const s = w.replace(VERB, '').replace(TAIL, ''); if (s.length < 2 || s === w) break; w = s; } return w; };
const stemEn = w => (w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(ing|ers?|ed|es|s)$/, '') : w.replace(/s$/, ''));
export function features(text) {
  const f = new Map(), put = (k, v) => f.set(k, Math.max(f.get(k) || 0, v));
  for (const raw of String(text).normalize('NFC').toLowerCase().match(/[가-힣]+|[a-z][a-z+#']*|\d+[a-z]+/g) || []) {
    const ko = /[가-힣]/.test(raw); if (LIGHT.has(raw)) continue; const w = ko ? stemKo(raw) : stemEn(raw.replace(/'s?$/, ''));
    put('w' + w, 1); if (ko) for (let i = 0; i < w.length - 1; i++) put('b' + w.slice(i, i + 2), .45);
    const hit = new Set([...(EXACT.get(raw) || []), ...(EXACT.get(w) || [])]); if (ko) for (const [x, i] of LONG) if (w.includes(x)) hit.add(i);
    for (const i of hit) put('s' + i, LINES[i].act ? .3 : .9);
  }
  return f;
}
// 낱말마다 [뿌리, 뜻 번호들, 비중]. 한국어는 뒤에 오는 말이, 영어는 앞에 오는 말이 할 일을 정하는 경우가 많아 비중을 달리한다.
const TOPICS = Object.fromEntries(WORDS.trim().split('\n').map(l => { const [id, ...w] = l.split(' '); return [id, w]; }));
export function tokens(text) {
  const l = []; let after = 0; for (const raw of String(text).normalize('NFC').toLowerCase().match(/[가-힣]+|[a-z][a-z+#'-]*|\d+[a-z]+/g) || []) {
    if (/^(for|about|that|from|with|to|of|in|on)$/.test(raw) && l.length) after = 1; if (LIGHT.has(raw)) continue; const ko = /[가-힣]/.test(raw), w = ko ? stemKo(raw) : stemEn(raw.replace(/'s?$/, '')); if (LIGHT.has(w)) continue;
    const hit = new Set([...(EXACT.get(raw) || []), ...(EXACT.get(w) || [])]); if (ko) for (const [x, i] of LONG) if (w.includes(x)) hit.add(i); l.push({ raw, w, ko, same: [...hit], late: after, act: hit.size > 0 && [...hit].every(i => LINES[i].act) });
  }
  l.forEach((t, i) => { const pos = l.length > 1 ? i / (l.length - 1) : 1; t.v = (t.ko ? .7 + .6 * pos : t.late ? .8 : 1.15) * (t.act ? .45 : 1); }); return l;
}
export class Finder {
  // docs: [[id, [말, 말, ...]], ...]
  constructor(docs) {
    this.docs = docs.map(([id, list]) => { const says = list.map(features), all = new Map(); for (const f of says) for (const [k, v] of f) all.set(k, Math.max(all.get(k) || 0, v)); const topic = new Set((TOPICS[id] || []).map(w => (/[가-힣]/.test(w) ? w : stemEn(w)))); return { id, says, all, topic, long: [...topic].filter(w => w.length > 1 && /[가-힣]/.test(w)) }; });
    const df = this.df = new Map(), add = k => df.set(k, (df.get(k) || 0) + 1); for (const d of this.docs) { for (const k of d.all.keys()) add(k); for (const w of d.topic) if (!d.all.has('w' + w)) add('w' + w); }
    this.idf = k => Math.log(1 + this.docs.length / (df.get(k) || 1)); this.known = k => df.has(k); this.docs.forEach(d => { d.sums = d.says.map(s => this.sum(s)); });
  }
  sum(f) { let a = 0; for (const [k, v] of f) a += v * this.idf(k); return a; }
  // 낱말 하나가 이 작업과 얼마나 닿는지. 같은 말, 관련 낱말, 뜻이 같은 말, 글자가 겹치는 말 순서로 본다.
  touch(t, d) {
    if (d.all.has('w' + t.w) || d.topic.has(t.w) || d.topic.has(t.raw)) return 1; if (t.ko && t.w.length > 1 && d.long.some(x => t.w.includes(x) || (t.w.length > 1 && x.startsWith(t.w)))) return .85;
    if (t.same.some(i => d.all.has('s' + i))) return .75; if (t.ko && t.w.length > 2) { let n = 0; for (let i = 0; i < t.w.length - 1; i++) if (d.all.has('b' + t.w.slice(i, i + 2))) n++; return .5 * n / (t.w.length - 1); } return 0;
  }
  rare(t) { const k = ['w' + t.w, ...t.same.filter(i => !LINES[i].act).map(i => 's' + i)].filter(k => this.df.has(k)); return k.length ? Math.max(...k.map(k => this.idf(k))) : 2.2; }
  // 가까운 것부터 [{id, s}]. s 는 0~1 이다. 한 가지 말과 얼마나 비슷한지와, 낱말들이 얼마나 닿는지를 반씩 본다.
  find(text, n = 5) {
    const q = features(text), list = tokens(text); let Q = 0; for (const [k, v] of q) Q += v * this.idf(k) * (this.known(k) ? 1 : .35); if (!Q || !list.length) return [];
    const firm = [...q.keys()].filter(k => k[0] === 's' && LINES[+k.slice(1)].firm), w = list.map(t => t.v * this.rare(t)), W = w.reduce((a, b) => a + b, 0);
    return this.docs.map(d => {
      let best = 0; d.says.forEach((s, i) => { let m = 0; for (const [k, v] of s) if (q.has(k)) m += Math.min(v, q.get(k)) * this.idf(k); if (m) best = Math.max(best, m / (m + .45 * (d.sums[i] - m) + .25 * Math.max(0, Q - m)) * m / (m + 2)); });
      const cover = list.reduce((a, t, i) => a + w[i] * this.touch(t, d), 0) / W; return { id: d.id, s: (.5 * best + .5 * cover) * (firm.some(k => !d.all.has(k)) ? .6 : 1) };
    }).filter(x => x.s > .05).sort((a, b) => b.s - a.s).slice(0, n);
  }
}
// 가까운 작업이 없을 때, 무엇을 해 달라는 말인지로 일의 성격을 고른다. 뒤에 나온 말이 앞선다.
export function nature(text) { let kind = ''; for (const raw of String(text).toLowerCase().match(/[가-힣]+|[a-z]+/g) || []) for (const [i, l] of LINES.entries()) if (l.kind && (l.words.includes(raw) || l.words.includes(stemKo(raw)) || (raw.length > 2 && l.words.some(x => x.length > 1 && /[가-힣]/.test(x) && raw.includes(x))))) { if (/[a-z]/.test(raw) && kind) continue; kind = l.kind; } return kind; }
