// 화면 파일은 Cloudflare 가 바로 내주고, 이 파일은 /api 의 완수 통계만 맡는다.
// 받는 것: 작업 종류, 단계별 모델, 결과, 비용. 검색어와 이름은 받지 않는다.
import { DurableObject } from 'cloudflare:workers';
import { check, votes, visitor, sha } from './rules.js';

const reply = (data, status = 200, cache = 'no-store') => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache, 'x-content-type-options': 'nosniff' } });

export class Results extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS result(id TEXT PRIMARY KEY, day INTEGER, tpl TEXT, ratio REAL);
      CREATE TABLE IF NOT EXISTS vote(id TEXT, tpl TEXT, kind TEXT, d INTEGER, model TEXT, ver TEXT, credit REAL);
      CREATE INDEX IF NOT EXISTS vote_id ON vote(id);
      CREATE TABLE IF NOT EXISTS seen(who TEXT, day INTEGER, what TEXT, PRIMARY KEY(who, day, what));
      CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);`);
    this.sql.exec(`INSERT OR IGNORE INTO meta VALUES('salt', ?)`, crypto.randomUUID()); this.salt = this.sql.exec(`SELECT v FROM meta WHERE k='salt'`).one().v;
  }
  stats() {
    if (this.cache && Date.now() - this.cache.at < 60000) return this.cache.data;
    const data = { cells: this.sql.exec(`SELECT tpl, kind, d, model, ver, COUNT(*) n, ROUND(SUM(credit), 2) s FROM vote GROUP BY 1,2,3,4,5 ORDER BY n DESC LIMIT 5000`).raw().toArray(), calib: this.sql.exec(`SELECT tpl, COUNT(ratio), ROUND(AVG(ratio), 3) FROM result WHERE ratio IS NOT NULL GROUP BY tpl`).raw().toArray() };
    this.cache = { at: Date.now(), data }; return data;
  }
  async add(x, ip) {
    const day = Math.floor(Date.now() / 864e5), who = await sha(`${this.salt}|${day}|${visitor(ip)}`), what = await sha(x.tpl + [...new Set(x.steps.map(s => s.model))].sort().join()), key = await sha(x.id);
    this.sql.exec(`DELETE FROM seen WHERE day < ?`, day);
    if (this.sql.exec(`SELECT COUNT(*) n FROM seen WHERE who=? AND day=?`, who, day).one().n >= 10) return 429;
    if (this.sql.exec(`INSERT OR IGNORE INTO seen VALUES(?,?,?)`, who, day, what).rowsWritten === 0) return 409;
    this.ctx.storage.transactionSync(() => {
      this.sql.exec(`INSERT INTO result VALUES(?,?,?,?)`, key, day, x.tpl, x.ratio);
      for (const v of votes(x)) this.sql.exec(`INSERT INTO vote VALUES(?,?,?,?,?,?,?)`, key, x.tpl, v.kind, v.d, v.model, v.ver, v.credit);
    });
    this.cache = null; return 201;
  }
  // 번호를 아는 사람, 곧 남긴 사람만 지울 수 있다. 서버에는 번호의 해시만 있다.
  async remove(id) { const key = await sha(id); this.sql.exec(`DELETE FROM vote WHERE id=?`, key); this.sql.exec(`DELETE FROM result WHERE id=?`, key); this.cache = null; }
}

// 이 주소에서 연 화면만 기록을 남길 수 있다.
const SITES = ['https://hyoungshick.github.io'];
export default {
  async fetch(req, env) {
    const origin = req.headers.get('origin'), own = new URL(req.url).origin, ok = origin === own || SITES.includes(origin), res = req.method === 'OPTIONS' ? new Response(null, { status: 204 }) : await this.handle(req, env, ok);
    if (ok && origin !== own) { res.headers.set('access-control-allow-origin', origin); res.headers.set('access-control-allow-methods', 'GET, POST, DELETE'); res.headers.set('access-control-allow-headers', 'content-type'); } res.headers.set('vary', 'origin'); return res;
  },
  async handle(req, env, ok) {
    const { pathname } = new URL(req.url), db = env.RESULTS.get(env.RESULTS.idFromName('all'));
    if (pathname === '/api/stats' && req.method === 'GET') return reply(await db.stats(), 200, 'public, max-age=60');
    if (!pathname.startsWith('/api/results')) return reply({ error: 'not found' }, 404);
    if (!ok) return reply({ error: 'origin' }, 403);
    if (pathname === '/api/results' && req.method === 'POST') {
      const text = await req.text(); if (text.length > 8000) return reply({ error: 'too large' }, 413);
      let x; try { x = check(JSON.parse(text)); } catch { x = null; }
      if (!x) return reply({ error: 'invalid' }, 400);
      const status = await db.add(x, req.headers.get('cf-connecting-ip') || ''); return reply({ status }, status);
    }
    const id = pathname.match(/^\/api\/results\/([\w-]{36})$/)?.[1];
    if (id && req.method === 'DELETE') { await db.remove(id); return reply({ ok: true }); }
    return reply({ error: 'method' }, 405);
  }
};
