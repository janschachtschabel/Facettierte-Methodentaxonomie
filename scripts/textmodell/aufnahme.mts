/**
 * Vektoren aller Texte der Messungen mit dem Encoder des Servers aufnehmen (Rechner mit Modell; siehe wiedergabe.mts).
 *
 *   FMT_EMBEDDING_MODEL=… FMT_EMBEDDING_DTYPE=… FMT_EMBEDDING_THREADS=4 npx tsx scripts/textmodell/aufnahme.mts <ausgabe.json.gz>
 *
 * Texte: alle Einträge des Index und die 770 Gold-Szenarien, im Ganzen und satzweise. Davor misst das Skript Zeit und
 * Arbeitsspeicher; diese Werte gelten nur, wenn sonst nichts rechnet. Nach build:data aufrufen.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { textHash, textmodellTexte } from '../../apps/server/src/embeddings/textmodell-index.js';
import { textmodellCrosswalks, textmodellEinstellung } from '../../apps/server/src/embeddings/textmodell-laden.js';
import { loadTextEncoder } from '../../apps/server/src/embeddings/textmodell.js';
import type { TextRolle } from '../../apps/server/src/embeddings/textmodell-profile.js';
import { segmente } from '../../apps/server/src/llm/textsignale.js';
import { goldFaelle, ROOT } from './faelle.mjs';
import { packe, type Aufnahme } from './wiedergabe.mjs';

const aus = process.argv[2];
if (!aus) throw new Error('Aufruf: aufnahme.mts <ausgabe.json.gz>');
const dist = path.join(ROOT, 'dist-data');
process.env.FMT_M2V_MODEL_DIR = 'none';
const { dir, profil, variante, threads } = textmodellEinstellung(dist);
const mb = () => Math.round(process.memoryUsage().rss / 1024 / 1024);

const store = loadCatalogStore(dist);
const faelle = goldFaelle();
const vorher = mb();
const t0 = performance.now();
const encoder = dir ? await loadTextEncoder(dir, variante, profil, threads) : null;
if (!encoder) throw new Error(`Kein Modell unter ${dir}`);
const ladenMs = Math.round(performance.now() - t0);

const zeit = async (texte: string[]) => {
  const ms: number[] = [];
  for (const t of texte) {
    const s = performance.now();
    await encoder.encode([t], 'anfrage');
    ms.push(performance.now() - s);
  }
  ms.sort((a, b) => a - b);
  return { texte: ms.length, mittelMs: +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(1), p95Ms: +ms[Math.floor(ms.length * 0.95)].toFixed(1) };
};
// Every fifth case: whole text, and all sentences of a case one after the other (what one request costs).
const probe = faelle.filter((_, i) => i % 5 === 0);
const ganz = await zeit(probe.map((f) => f.text));
const saetze = await zeit(probe.flatMap((f) => segmente(f.text)));
const zeiten = {
  threads: threads ?? 'alle', ladenMs, ganzerText: ganz, satz: saetze,
  jeAnfrageMs: Math.round(ganz.mittelMs + (saetze.mittelMs * saetze.texte) / probe.length),
  arbeitsspeicherMb: { vorher, nachher: mb() }
};
console.error(JSON.stringify(zeiten));

const texte: Record<TextRolle, string[]> = {
  eintrag: [...new Set(textmodellTexte(store.data, store.suchkern.data, textmodellCrosswalks(dist, store.data)).map((t) => t.text))],
  anfrage: [...new Set(faelle.flatMap((f) => [f.text, ...segmente(f.text)]))]
};
const vektoren: Aufnahme['vektoren'] = { eintrag: {}, anfrage: {} };
for (const rolle of ['eintrag', 'anfrage'] as const)
  for (const [i, t] of texte[rolle].entries()) {
    vektoren[rolle][textHash(t)] = packe((await encoder.encode([t], rolle))[0]);
    if (i % 500 === 0) console.error(`${rolle} ${i}/${texte[rolle].length}`);
  }
const a: Aufnahme = { modelId: encoder.modelId, profil: encoder.profil, pruefsumme: encoder.pruefsumme, dim: encoder.dim, vektoren, zeiten };
fs.mkdirSync(path.dirname(aus), { recursive: true });
fs.writeFileSync(aus, zlib.gzipSync(JSON.stringify(a)));
console.error(`✓ ${texte.eintrag.length} Einträge, ${texte.anfrage.length} Anfragetexte → ${aus} (${Math.round(fs.statSync(aus).size / 1e6)} MB)`);
