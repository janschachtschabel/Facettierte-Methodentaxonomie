/** Einzelfälle der 300 Szenarien ansehen: npx tsx scripts/fmt4/fall.mts 49 185 … */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from '../../apps/server/src/app.js';
import { ladeFaelle300 } from '../../apps/server/test/qualitaet300/pruefe.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const app = await buildApp({ distDataDir: path.join(ROOT, 'dist-data'), config: { port: 0, host: '127.0.0.1', corsOrigin: '*', llmBaseUrl: '', llmModel: '', llmApiKey: '', llmAllowByok: false, llmRateLimitPerMin: 100000, llmTimeoutMs: 5000, llmCacheMax: 100, llmCacheTtlMs: 60000 } as never });
const F = new Map(ladeFaelle300().map((f) => [f.id, f]));
for (const a of process.argv.slice(2)) {
  const f = F.get(Number(a))!;
  const j = (await app.inject({ method: 'POST', url: '/api/v1/plan', payload: { text: f.text, umfang: 'kompakt' } })).json();
  const k = j.erkannteKriterien || {};
  console.log(`#${f.id} erwartet ${f.fach}/${f.stufe}/${f.zeit} → fach=${j.fach} fb=${k.fachbereich} (${j.fachErkannt?.quelle}:${j.fachErkannt?.beleg}) stufe=${k.bildungsstufe} zeit=${k.zeitMin} zieltyp=${k.zieltyp} ohneSchrift=${k.ohneSchrift ?? ''}`);
  console.log('   ' + (j.methodenDetails || []).map((m: any) => `${m.kennung}(${m.dauerMinGeplant})`).join(' → '));
  if (process.env.GUTACHTEN) console.log('   Gutachten:', JSON.stringify(f.gutachten));
}
await app.close();
