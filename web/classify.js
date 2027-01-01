// 적은 글이 어떤 갈래의 일인지 가려내고, 사전에서 찾은 후보 가운데 하나를 고른다. 실행할 때 AI 를 부르지 않는다. 값은 model.js 에 있다.
// 품사 분석기 대신 글자 조각을 쓴다. 낱말 끝의 자모(조사와 어미)와 문장의 처음과 끝을 따로 보아, 같은 말이라도 묻는지 시키는지를 가른다.
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const jamo = s => { let o = ''; for (const ch of s) { const c = ch.charCodeAt(0) - 0xAC00; o += c >= 0 && c < 11172 ? CHO[(c / 588) | 0] + JUNG[((c % 588) / 28) | 0] + JONG[c % 28] : ch; } return o; };
const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
const words = text => text.normalize('NFC').toLowerCase().replace(/\d+/g, '0').replace(/[?？]/g, ' ? ').replace(/[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ\u3040-\u30ff\u4e00-\u9fff\u0400-\u04ff\u0600-\u06ff?+#' ]/g, ' ').trim().split(/\s+/).filter(Boolean);
const HANGUL = /[가-힣]/;
// 글 하나를 조각들의 해시 값으로 바꾼다. 학습할 때(scripts/learn)도 이 함수를 쓴다.
export function pieces(text) {
  const raw = String(text), w = words(raw), out = new Set(), put = s => out.add(hash(s)), real = w.filter(x => x !== '?'), n = real.length;
  for (const x of real) put('w' + x);
  for (let i = 0; i + 1 < w.length; i++) put('b' + w[i] + ' ' + w[i + 1]);
  for (const x of real) { const s = '<' + x + '>'; if (HANGUL.test(x)) { for (let i = 0; i + 2 <= s.length; i++) put('c' + s.slice(i, i + 2)); for (let i = 0; i + 3 <= s.length; i++) put('c' + s.slice(i, i + 3)); } else for (let i = 0; i + 4 <= s.length; i++) put('c' + s.slice(i, i + 4)); }
  // 낱말 끝. 자모로 풀어 '써줘, 써주세요, 써줄래'가 같은 조각을 나눠 갖게 한다.
  for (const x of real) if (HANGUL.test(x)) { const j = jamo(x.slice(-2)) + '>'; for (let k = 2; k <= 5; k++) if (j.length >= k) put('j' + j.slice(-k)); put('s' + x.slice(-1)); if (x.length > 2) put('s' + x.slice(-2)); }
  // 문장의 끝과 처음. 무엇을 바라는지는 대개 여기에 나온다.
  if (n) {
    const last = real[n - 1], tail = real.join('').slice(-3), j = jamo(tail.slice(-2)); put('E' + last); put('e' + tail.slice(-1)); put('e' + tail.slice(-2)); put('e' + tail);
    for (let k = 2; k <= 6; k++) if (j.length >= k) put('J' + j.slice(-k)); if (n > 1) put('D' + real[n - 2] + ' ' + last); put('F' + real[0]); if (n > 1) put('G' + real[0] + ' ' + real[1]);
  }
  if (w.includes('?')) put('?'); if (w[w.length - 1] === '?') put('?$'); if (/["'“”‘’「『]/.test(raw)) put('"');
  put('h' + +HANGUL.test(raw) + +/[a-z]/i.test(raw) + +/[\u3040-\u30ff\u4e00-\u9fff]/.test(raw)); put('n' + Math.min(n, 12)); put('l' + Math.min(6, (raw.length / 12) | 0));
  return [...out];
}
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', LOW = Math.log(1e-3);
export class Judge {
  // familyOf: 작업 id 의 갈래. 갈래가 없는 작업은 빈 값.
  constructor(model, familyOf) {
    this.m = model; this.familyOf = familyOf; this.k = model.families.length; this.at = Object.fromEntries(model.families.map((f, i) => [f, i])); this.generic = Object.fromEntries(model.generic.map((g, i) => [g, i]));
    const value = new Int8Array(128); for (let i = 0; i < LETTERS.length; i++) value[LETTERS.charCodeAt(i)] = i - 31;
    this.w = Int8Array.from(model.w, c => value[c.charCodeAt(0)]);
  }
  // 갈래마다의 확률
  families(text) {
    const { m, k, w } = this, f = pieces(text), z = new Float64Array(k), mask = m.n - 1;
    for (const h of f) { const at = (h & mask) * k, sign = (h >>> 30) & 1 ? 1 : -1; for (let c = 0; c < k; c++) z[c] += sign * w[at + c]; }
    const scale = m.step / Math.sqrt(f.length || 1); let top = -Infinity, sum = 0; for (let c = 0; c < k; c++) { z[c] = z[c] * scale + m.bias[c]; if (z[c] > top) top = z[c]; }
    for (let c = 0; c < k; c++) sum += z[c] = Math.exp(z[c] - top); return Array.from(z, v => v / sum);
  }
  // 후보마다 점수를 매겨 높은 것부터 돌려준다. X 는 글 모델로 할 수 없는 일. s 는 사전에서의 가까움, p 는 그 후보가 속한 갈래의 확률.
  // sig: { rule, list: [{ id, s }], backrule, explain }. skip 은 없는 셈 칠 작업.
  rank(text, sig, skip = []) {
    const { m, at } = this, r = m.rank, P = this.families(text), lp = P.map(p => Math.max(LOW, Math.log(Math.min(1, Math.max(p, 1e-3))))), len = [...String(text)].length;
    const score = new Map(sig.list.map(x => [x.id, x.s])), ids = [...score.keys(), ...m.generic.filter(g => !score.has(g) && !skip.includes(g))], rule = sig.rule && sig.rule !== 'none' ? sig.rule : null, none = +(sig.rule === 'none');
    if (rule && !ids.includes(rule)) ids.push(rule); const top = sig.list[0]?.id, ts = Math.min(sig.list[0]?.s || 0, 1.2);
    const rows = ids.map(id => {
      const s = Math.min(score.get(id) || 0, 1.2), fam = this.familyOf(id), g = fam ? at[fam] : -1, gen = id in this.generic;
      let v = r[0] * s + r[1] * s * s + r[2] * (g >= 0 ? lp[g] : -2) + r[3] * (id === top) + r[43] * s * (g >= 0 ? P[g] : 0) + r[44] * (gen ? ts : ts - s) + r[fam === 'CODE' || fam === 'DATA' ? 49 : fam === 'ANS' ? 50 : 45] * none;
      if (gen) v += r[24 + this.generic[id]]; else if (g >= 0) v += r[4 + g] + r[14 + g] * s;
      if (id === rule) v += r[38] + r[39] * sig.backrule; if (id === 'explain' && sig.explain) v += r[40]; if (id === 'quicktrans' && len < 80) v += r[41]; if (id === 'trans' && len >= 80) v += r[42];
      return { id, v, s: score.get(id) || 0, p: g >= 0 ? P[g] : 0 };
    });
    rows.push({ id: 'X', v: r[46] + r[47] * lp[at.X] + r[48] * none + r[51] * none * (len < 30), s: 0, p: P[at.X] });
    return rows.sort((a, b) => b.v - a.v);
  }
}
