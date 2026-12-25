/**
 * Pläne der App für den Nachbildungstest, ohne Texte in der Ausgabe.
 *
 *   npx tsx scripts/nachbildung/plaene.mts <vorhersagen.jsonl|-> <ausgabe.jsonl> <texte.jsonl|wlo:w|wlo:pf>
 *
 * Wie POST /api/v1/plan ohne Textmodell; die Merkmale liest der Stundenleser vorab (Vorhersagen aus mehrkopf_lauf.py, „-“ = ohne Leser).
 * Je Fall zwei Pläne: „app“ (alles aus der Anfrage) und „kette“ (Kette vorgegeben: KETTEN=<jsonl mit fall, kette>). Dazu „fest“ mit
 * Konzeptaufbau. Faire Tabellen über FMT_KETTENMODELL, FMT_KETTENWERTE und FMT_METHODENMODELL; FMT_WURZEL = Ordner mit dist-data.
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { buildScenarioPlanZeroLlm } from '../../apps/server/src/llm/briefings.js';

const ROOT = path.resolve(process.env.FMT_WURZEL || '.');
const [vorhersagen, aus, quelle] = process.argv.slice(2);
const zeilen = (p: string): any[] => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));

let faelle: Array<{ fall: string; text: string }>;
if (quelle.startsWith('wlo:')) {
  const { eingabeText, ladeFaelleReal } = await import('../../apps/server/test/wlo-real/pruefe.js');
  const saetze: Record<string, string> = { w: 'faelle.json', p: 'pruefsatz.json', f: 'frischsatz.json' };
  faelle = [...quelle.slice(4)].flatMap((k) => ladeFaelleReal(path.join(ROOT, 'apps/server/test/wlo-real', saetze[k])).map((f) => ({ fall: `${k}-${f.wlo_id.slice(0, 8)}`, text: eingabeText(f) })));
} else faelle = zeilen(quelle);
const ketten = new Map<string, string | null>(process.env.KETTEN ? zeilen(process.env.KETTEN).map((d) => [d.fall, d.kette]) : []);
if (process.env.KETTEN) faelle = faelle.filter((f) => ketten.has(f.fall));

// TEIL=i/n rechnet nur jeden n-ten Fall.
const [teil, von] = (process.env.TEIL || '0/1').split('/').map(Number);
faelle = faelle.filter((_, i) => i % von === teil);

const store: any = loadCatalogStore(path.join(ROOT, 'dist-data'));
store.textmodell = null;
if (vorhersagen !== '-') {
  const nachText = new Map<string, any>();
  const lesung = new Map(zeilen(vorhersagen).map((d) => [d.fall, d]));
  for (const f of faelle) {
    if (!lesung.has(f.fall)) throw new Error(`${f.fall}: keine Vorhersage`);
    nachText.set(f.text, lesung.get(f.fall));
  }
  // Unverändert durchreichen, was der Leser liefert (wert oder werte, p, top3): Der Server entscheidet, was er nutzt.
  store.stundenleser = {
    modelId: 'vorhersagen',
    koepfe: { ziele: [], klassen: {}, max_len: 0 },
    lies: async (text: string) => Object.fromEntries(Object.entries(nachText.get(text) ?? {}).filter(([k, v]: any) => k !== 'fall' && (v?.wert || v?.werte)))
  };
}
const nachName = new Map<string, string>(store.data.bausteine.map((b: any) => [b.name, b.kennung]));
const orig = store.matcher.zuordnen.bind(store.matcher);
let letzte: any = null;
store.matcher.zuordnen = (req: any) => {
  const r = orig(req);
  if (r.modus === 'ablauf') letzte = r;
  return r;
};
async function plane(text: string, felder: object) {
  letzte = null;
  const plan: any = await buildScenarioPlanZeroLlm(store, { text, umfang: 'kompakt', ...felder } as any);
  if (plan.modus === 'phase' || !letzte) return { modus: 'phase', kette: null, schritte: [], methoden: (plan.methodenDetails || []).map((m: any) => m.kennung) };
  const alternativen = new Map((letzte.schritte || []).map((s: any) => [s.schritt, (s.alternativen || []).map((n: string) => nachName.get(n)).filter(Boolean)]));
  return {
    modus: 'ablauf',
    kette: letzte.kette?.id ?? null,
    weitere: (letzte.weitereKetten || []).map((k: any) => k.id),
    zeit: plan.erkannteKriterien?.zeitMin ?? null,
    // [Kettenschritt, Methode, Minuten, Alternativen]
    schritte: (letzte.arrangement?.ablauf?.teile || []).filter((t: any) => t.kettenschritt && t.baustein).map((t: any) => [t.kettenschritt, t.baustein, t.dauerMin ?? null, alternativen.get(t.kettenschritt) ?? []])
  };
}
const ziel = fs.openSync(aus, 'w');
let n = 0;
for (const f of faelle) {
  const kette = ketten.get(f.fall);
  fs.writeSync(ziel, JSON.stringify({
    fall: f.fall,
    app: await plane(f.text, {}),
    ...(kette ? { kette: await plane(f.text, { zieltyp: kette }) } : {}),
    fest: await plane(f.text, { zieltyp: 'konzeptaufbau' })
  }) + '\n');
  if (++n % 500 === 0) console.error(n);
}
console.log(`${n} Fälle → ${aus}`);
