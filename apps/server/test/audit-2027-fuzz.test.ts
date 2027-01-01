import { expect, it } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
const DIST = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..'), 'dist-data');
// Code-Audit 1.1.2027: every route answers kaputte Eingaben with 4xx, never with 5xx (MCP, WLO and preview reach outside).
it('keine Route antwortet auf kaputte Eingaben mit 5xx', async () => {
  const app = await buildApp({ distDataDir: DIST, config: { ...loadConfig({}), llmApiKey: '', apiRateLimitPerMin: 1e9, llmRateLimitPerMin: 1e6 }, textmodell: null, stundenleser: null, phasentextModell: null });
  const routes: Array<[string, string]> = [];
  await app.ready();
  const txt = app.printRoutes({ commonPrefix: false });
  // parse: lines like "├── /api/match (GET, HEAD, POST)"
  for (const line of txt.split('\n')) {
    const m = /(\/[^\s]*) \(([^)]+)\)/.exec(line);
    if (!m) continue;
    for (const meth of m[2].split(',').map((x) => x.trim())) if (meth === 'POST' || meth === 'GET') routes.push([meth, m[1]]);
  }
  const bodies: unknown[] = [{}, [], null, 'x', 1, { text: 1 }, { text: ['a'] }, { text: 'Mathe 7 45 Minuten', modus: 'x' }, { arrangement: 'x' }, { arrangement: { typ: 'x' } }, { a: { b: { c: {} } } }, { text: 'a', gruppe: -5, dauer: 1e12 }, { __proto__: { x: 1 }, constructor: { prototype: {} } }, { text: 'a', schritte: [{}] }, { plan: {} }, { query: 5 }, { kennung: 'nix' }];
  const out: string[] = [];
  for (const [meth, url0] of routes) {
    const url = url0.replace(/:([a-zA-Z]+)/g, 'x').replace(/\*/g, 'x');
    if (url.startsWith('/mcp') || url.includes('vorschau') || url.includes('wlo-search') || url.includes('phasenmaterial')) continue;
    const list = meth === 'GET' ? [undefined] : bodies;
    for (const b of list) {
      const res = await app.inject({ method: meth as 'GET', url: meth === 'GET' ? url + '?text=%00&q=[]&kennung=__proto__&limit=-1' : url, ...(meth === 'POST' ? { payload: JSON.stringify(b), headers: { 'content-type': 'application/json' } } : {}) });
      if (res.statusCode >= 500) out.push(`${res.statusCode} ${meth} ${url} ${JSON.stringify(b)} ${res.body.slice(0, 160)}`);
    }
  }
  await app.close();
  expect(routes.length).toBeGreaterThan(50);
  expect(out).toEqual([]);
}, 600000);
