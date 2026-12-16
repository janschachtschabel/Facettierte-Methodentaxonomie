/**
 * Pläne aller Gold-Szenarien (evaluation/kettenfix) wie POST /api/v1/plan, ohne E5, für Blindvergleiche zweier Stände.
 *
 *   npx tsx scripts/kettenfix/plaene.mts <ausgabe.jsonl> [repo-wurzel]
 *
 * FAELLE=pf beschränkt auf Sätze (w WLO-Grundsatz, p Prüfsatz, f Frischsatz, q 300er).
 * Mit einer zweiten Repo-Wurzel (z. B. einem git worktree) läuft derselbe Satz gegen jenen Stand. Varianten im selben
 * Stand laufen über Umgebungsschalter des Laufzeitcodes. Je Fall: Kette, Grund und die Zeilen der Stundentafel.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HIER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const aus = process.argv[2];
const ROOT = path.resolve(process.argv[3] || HIER);
const { loadCatalogStore } = await import(path.join(ROOT, 'apps/server/src/catalog-store.ts'));
const { buildScenarioPlanZeroLlm } = await import(path.join(ROOT, 'apps/server/src/llm/briefings.ts'));
const { eingabeText, ladeFaelleReal } = await import(path.join(HIER, 'apps/server/test/wlo-real/pruefe.ts'));

const store = loadCatalogStore(path.join(ROOT, 'dist-data'));
store.e5 = null;
const orig = store.matcher.zuordnen.bind(store.matcher);
let letzte: any = null;
store.matcher.zuordnen = (req: any) => {
  const r = orig(req);
  if (r.modus === 'ablauf') letzte = r;
  return r;
};

const faelle: Array<{ fall: string; text: string }> = [];
const KUERZEL: Record<string, string> = { 'faelle.json': 'w', 'pruefsatz.json': 'p', 'frischsatz.json': 'f' };
for (const datei of Object.keys(KUERZEL))
  for (const f of ladeFaelleReal(datei)) faelle.push({ fall: `${KUERZEL[datei]}-${String(f.wlo_id).slice(0, 8)}`, text: eingabeText(f) });
const q = JSON.parse(fs.readFileSync(path.join(HIER, 'apps/server/test/qualitaet300/faelle.json'), 'utf8')).faelle;
for (const f of q) faelle.push({ fall: `q-${f.id}`, text: f.text });

const nur = process.env.FAELLE ? new Set(process.env.FAELLE.split('')) : null;
const zeilen: string[] = [];
for (const f of faelle) {
  if (nur && !nur.has(f.fall[0])) continue;
  letzte = null;
  let plan: any;
  try {
    plan = await buildScenarioPlanZeroLlm(store, { text: f.text, umfang: 'kompakt' } as any);
  } catch (e) {
    plan = { fehler: String(e) };
  }
  const tafel = (plan.thematischeTabelle || []).map(
    (r: any) => `${r.phaseLabel} (${r.durationMin} min): ${r.methodName}${r.teilgruppen ? '' : ''}`
  );
  const vorschlaege = (plan.vorschlaege || []).slice(0, 5).map((v: any) => v.name || v.kennung);
  zeilen.push(
    JSON.stringify({
      fall: f.fall,
      text: f.text,
      kette: letzte?.kette?.id ?? null,
      grund: letzte?.kettenGrund ?? null,
      modus: plan.modus ?? (tafel.length ? 'ablauf' : 'phase'),
      methoden: (plan.thematischeTabelle || []).map((r: any) => r.methodId),
      tafel: tafel.length ? tafel : vorschlaege.map((v: string) => `Vorschlag: ${v}`),
      hinweise: (plan.hinweise || []).slice(0, 6)
    })
  );
}
fs.writeFileSync(aus, zeilen.join('\n') + '\n');
console.error(`${zeilen.length} Pläne → ${aus}`);
