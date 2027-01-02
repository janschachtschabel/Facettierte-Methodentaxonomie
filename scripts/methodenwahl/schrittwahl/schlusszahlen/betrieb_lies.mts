/**
 * Liest die Kurzanfrage („Ziel (Anfrage)“ aus texte*.jsonl) mit dem Stundenleser des Servers (loadStundenleser, gleiche Tokenisierung und Köpfe).
 *   npx tsx scripts/methodenwahl/schrittwahl/schlusszahlen/betrieb_lies.mts <modellordner> <texte.jsonl> <auswahl.json> <aus.jsonl> [--n=20] [--threads=4] [--variante=fp16]
 * Ausgabe privat: je Fall die Lesung (wert, p, werte, verteilung) ohne Text.
 */
import fs from 'node:fs';
import { loadStundenleser } from '../../../../apps/server/src/embeddings/stundenleser.js';
const argv = process.argv.slice(2);
const opt = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [dir, texte, auswahl, aus] = argv.filter((a) => !a.startsWith('--'));
const leser = await loadStundenleser(dir, (opt.variante ?? 'fp16') as any, Number(opt.threads ?? 4));
if (!leser) throw new Error('Leser nicht geladen');
const text = new Map<string, string>();
for (const z of fs.readFileSync(texte, 'utf8').split('\n')) {
  if (!z.trim()) continue;
  const d = JSON.parse(z); const k: string = d.kopf ?? ''; const i = k.indexOf('Ziel (Anfrage):');
  if (i >= 0) text.set(d.fall, k.slice(i + 'Ziel (Anfrage):'.length).trim());
}
const liste: string[] = Object.values(JSON.parse(fs.readFileSync(auswahl, 'utf8'))).flat() as string[];
const n = opt.n ? Number(opt.n) : liste.length;
const fertig = new Set(fs.existsSync(aus) ? fs.readFileSync(aus, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z).fall) : []);
const t0 = Date.now(); let k = 0, ohne = 0;
for (const fall of liste.slice(0, n)) {
  if (fertig.has(fall)) continue;
  const t = text.get(fall);
  if (!t) { ohne++; continue; }
  const l = await leser.lies(t);
  fs.appendFileSync(aus, JSON.stringify({ fall, lesung: l }) + '\n');
  if (++k % 100 === 0) console.log('gelesen', k, Math.round((Date.now() - t0) / k), 'ms je Fall');
}
console.log('fertig', k, 'ohne Text', ohne, Math.round((Date.now() - t0) / Math.max(k, 1)), 'ms je Fall', leser.modelId);
