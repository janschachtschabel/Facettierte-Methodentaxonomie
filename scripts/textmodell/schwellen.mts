/**
 * Schwellen je Anfragefeld für ein Textmodell, gemessen am Parameter-Gold der 770 Szenarien (evaluation/kettenfix).
 *
 *   npx tsx scripts/textmodell/schwellen.mts <aufnahme.json.gz> [ausgabe.json]
 *
 * Gezählt wird nur, wo das Textmodell im Betrieb spräche: die Wortregeln haben das Feld leer gelassen. "richtig" = der
 * gefüllte Wert steht im Gold; alles andere ist falsch, auch ein Wert, zu dem das Gold nichts sagt. Gewählt wird auf
 * 300er- und WLO-Satz (q, w) je Feld die Regel (ganzer Text oder satzweise, Mindestwert, Abstand), die dort die meisten
 * richtigen Werte setzt, dabei die geforderte Genauigkeit (GENAU, Standard 0,75) hält und öfter trifft als der häufigste
 * Goldwert allein; berichtet wird die Genauigkeit auf Prüf- und
 * Frischsatz (p, f), an denen nichts gewählt wurde. Kein LLM.
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { buildTextmodellIndex, type TextmodellAnalyse } from '../../apps/server/src/embeddings/textmodell-index.js';
import { segmente, TEXTMODELL_FELDER, TEXTMODELL_SCHWELLEN, type TextmodellSchwelle } from '../../apps/server/src/llm/textsignale.js';
import { goldFaelle, parameterGold, ROOT } from './faelle.mjs';
import { wiedergabe } from './wiedergabe.mjs';

const [aufnahme, aus] = process.argv.slice(2);
if (!aufnahme) throw new Error('Aufruf: schwellen.mts <aufnahme.json.gz> [ausgabe.json]');
const GENAU = Number(process.env.GENAU || 0.75);
const MIN_N = 5;

process.env.FMT_M2V_MODEL_DIR = 'none';
const store = loadCatalogStore(path.join(ROOT, 'dist-data'));
const encoder = wiedergabe(aufnahme);
const index = await buildTextmodellIndex(encoder, store.data, null, store.suchkern.data);
const gold = parameterGold();

interface Beob { wahl: boolean; gold: unknown[]; hits: Record<'ganz' | 'satz', [string, number, number]> }
const beob: Record<string, Beob[]> = {};
const leer = (v: unknown) => v == null || v === '' || (Array.isArray(v) && !v.length);
for (const f of goldFaelle()) {
  const p = gold.get(f.fall);
  if (!p) continue;
  const gelesen = store.matcher.lesen(f.text).kriterien as Record<string, unknown>;
  const ganz = await index.analyse(f.text);
  const saetze: TextmodellAnalyse[] = [ganz];
  for (const s of segmente(f.text)) saetze.push(await index.analyse(s));
  const best = (as: TextmodellAnalyse[], schema: string): [string, number, number] => {
    const h = as.map((a) => a.werte[schema]).filter((x) => x?.length).sort((a, b) => b[0][1] - a[0][1])[0];
    return [h[0][0], h[0][1], h[0][1] - (h[1]?.[1] ?? 0)];
  };
  for (const [feld, schema] of Object.entries(TEXTMODELL_FELDER)) {
    if (!leer(gelesen[feld]) || !ganz.werte[schema]?.length) continue;
    const g = p[feld]?.[0];
    (beob[feld] ||= []).push({
      wahl: /^[qw]-/.test(f.fall), gold: g == null ? [] : Array.isArray(g) ? g : [g],
      hits: { ganz: best([ganz], schema), satz: best(saetze, schema) }
    });
  }
}

const werte = (liste: Beob[], s: TextmodellSchwelle) => {
  const spricht = liste.filter((b) => { const h = b.hits[s.satzweise ? 'satz' : 'ganz']; return h[1] >= s.score && h[2] >= s.abstand; });
  const richtig = spricht.filter((b) => b.gold.includes(b.hits[s.satzweise ? 'satz' : 'ganz'][0])).length;
  // How often the most frequent gold value alone would be right in the same cases: a rule must beat that constant.
  const zahl = new Map<unknown, number>();
  for (const b of spricht) for (const g of new Set(b.gold)) zahl.set(g, (zahl.get(g) || 0) + 1);
  return { n: spricht.length, richtig, konstant: Math.max(0, ...zahl.values()) };
};
const pct = (r: { n: number; richtig: number; konstant: number }) =>
  r.n ? `${r.richtig}/${r.n} (${Math.round((100 * r.richtig) / r.n)} %; konstant ${r.konstant})` : '–';
const gewaehlt: Record<string, TextmodellSchwelle> = {};
const zeilen: Array<Record<string, string>> = [];
for (const [feld, liste] of Object.entries(beob)) {
  const wahl = liste.filter((b) => b.wahl);
  const pruef = liste.filter((b) => !b.wahl);
  const top1 = (l: Beob[], m: 'ganz' | 'satz') => { const x = l.filter((b) => b.gold.length); return x.length ? `${Math.round((100 * x.filter((b) => b.gold.includes(b.hits[m][0])).length) / x.length)} %` : '–'; };
  let beste: { s: TextmodellSchwelle; r: ReturnType<typeof werte> } | null = null;
  for (const satzweise of [false, true]) {
    const scores = wahl.map((b) => b.hits[satzweise ? 'satz' : 'ganz'][1]).sort((a, b) => a - b);
    const stufen = [...new Set([0, 0.2, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.93, 0.96, 0.98].map((q) => Math.ceil(scores[Math.floor(q * (scores.length - 1))] * 100) / 100))];
    for (const score of stufen) for (const abstand of [0, 0.005, 0.01, 0.02, 0.03, 0.05, 0.08]) {
      const s: TextmodellSchwelle = { score, abstand, ...(satzweise ? { satzweise } : {}) };
      const r = werte(wahl, s);
      if (r.n < MIN_N || r.richtig / r.n < GENAU || r.richtig <= r.konstant) continue;
      if (!beste || r.richtig > beste.r.richtig || (r.richtig === beste.r.richtig && r.n < beste.r.n)) beste = { s, r };
    }
  }
  if (beste) gewaehlt[feld] = beste.s;
  const heute = TEXTMODELL_SCHWELLEN[encoder.profil]?.[feld];
  zeilen.push({
    feld, leer: String(liste.length), mitGold: String(liste.filter((b) => b.gold.length).length), top1ganz: top1(liste, 'ganz'), top1satz: top1(liste, 'satz'),
    eingestellt: heute ? pct(werte(liste, heute)) : '–', regel: beste ? JSON.stringify(beste.s).replace(/"/g, '') : '–',
    wahl: beste ? pct(beste.r) : '–', pruef: beste ? pct(werte(pruef, beste.s)) : '–'
  });
}
console.log(`${encoder.modelId}, geforderte Genauigkeit ${GENAU}`);
console.table(zeilen);
if (aus) fs.writeFileSync(aus, JSON.stringify({ modell: encoder.modelId, pruefsumme: encoder.pruefsumme, genau: GENAU, gewaehlt, zeilen }, null, 1) + '\n');
