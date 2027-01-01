// 언어, 돈, 수, 때를 적는 방법.
import { TEXT } from './i18n.js';
export const LANGS = ['ko', 'en'];
import { digits } from './tasks.js';
// 3만, 1,200원, $2.5 를 숫자로 읽는다. 읽을 수 없으면 null
export const readNumber = t => { const v = parseFloat(digits(String(t).replace(/[\s$원]/g, ''))); return Number.isFinite(v) ? v : null; };
// 숫자와 날짜를 적는 틀은 만들 때 느리므로 한 번만 만들어 다시 쓴다.
const EN = new Intl.NumberFormat('en-US'), EN2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), KO = new Intl.NumberFormat('ko-KR'), WHEN = {};
export class Locale {
  constructor(lang, rate) { this.lang = lang; this.rate = rate; }
  get i() { return LANGS.indexOf(this.lang); }
  t(key, v = {}) { return TEXT[this.lang][key].replace(/\{(\w+)\}/g, (_, n) => v[n]); }
  money(usd) {
    if (this.lang === 'en') return '$' + (usd === 0 ? '0' : usd < .01 ? String(+usd.toPrecision(1)) : EN2.format(usd));
    const w = usd * this.rate; return (w === 0 ? '0' : w < 1 ? w.toFixed(2) : w < 100 ? String(+w.toFixed(1)) : KO.format(Math.round(w))) + '원';
  }
  // 30건, 기능 5개, 5 features
  count(n, unit) { return this.lang === 'ko' ? `${unit[5] ? unit[5] + ' ' : ''}${this.num(n)}${unit[0]}` : `${this.num(n)} ${unit[n === 1 ? 2 : 1]}`; }
  // 돈 칸에 적은 값을 달러로 바꾼다. 한국어 화면은 원으로 적는다.
  toUsd(v) { return this.lang === 'ko' ? v / this.rate : v; }
  fromUsd(v) { return this.lang === 'ko' ? Math.round(v * this.rate) : +v.toFixed(2); }
  num(n) { return EN.format(Math.round(n)); }
  // 큰 수를 줄여 적는다. 274만, 2.7M
  // 사람이 걸리는 시간
  time(m) { const ko = this.lang === 'ko', h = m / 60; if (m < 1) return ko ? '1분 미만' : 'under 1 min'; if (m < 60) return Math.round(m) + (ko ? '분' : ' min'); const v = h < 10 ? +h.toFixed(1) : Math.round(h); return ko ? this.num0(v) + '시간' : `${this.num0(v)} hour${v === 1 ? '' : 's'}`; }
  num0(v) { return EN.format(v); }
  // 어림한 토큰 수. 잰 값처럼 보이지 않게 앞 두 자리만 남긴다.
  rough(n) { return this.short(n ? +n.toPrecision(2) : 0); }
  short(n) { const f = (v, u) => (v >= 100 ? this.num(v) : String(+v.toFixed(1))) + u; return this.lang === 'ko' ? (n >= 1e8 ? f(n / 1e8, '억') : n >= 1e4 ? f(n / 1e4, '만') : this.num(n)) : n >= 1e9 ? f(n / 1e9, 'B') : n >= 1e6 ? f(n / 1e6, 'M') : n >= 1e3 ? f(n / 1e3, 'K') : this.num(n); }
  pct(p) { return Math.round(p * 100) + '%'; }
  when(iso) { const k = this.lang === 'ko' ? 'ko-KR' : 'en-US'; return (WHEN[k] ||= new Intl.DateTimeFormat(k, { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })).format(new Date(iso)); }
  ago(iso, now = Date.now()) { const m = Math.max(0, Math.floor((now - Date.parse(iso)) / 6e4)); return m < 1 ? this.t('justNow') : m < 60 ? this.t('minAgo', { n: m }) : m < 2880 ? this.t('hourAgo', { n: Math.floor(m / 60) }) : this.t('dayAgo', { n: Math.floor(m / 1440) }); }
  day(iso) { return new Date(iso + (iso.length === 10 ? 'T00:00' : '')).toLocaleDateString(this.lang === 'ko' ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }); }
}
