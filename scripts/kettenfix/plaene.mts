/**
 * Pläne aller Gold-Szenarien (evaluation/kettenfix) wie POST /api/v1/plan, ohne Textmodell, für Blindvergleiche zweier Stände.
 *
 *   npx tsx scripts/kettenfix/plaene.mts <ausgabe.jsonl> [repo-wurzel]
 *
 * FAELLE=pf beschränkt auf Sätze (w WLO-Grundsatz, p Prüfsatz, f Frischsatz, q 300er, s synthetische Zusatzszenarien).
 * Mit einer zweiten Repo-Wurzel (z. B. einem git worktree) läuft derselbe Satz gegen jenen Stand. Varianten im selben
 * Stand laufen über Umgebungsschalter des Laufzeitcodes. Je Fall: Kette, Grund und die Zeilen der Stundentafel.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HIER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const aus = process.argv[2];
const ROOT = path.resolve(process.argv[3] || HIER);
const { loadCatalogStore } = await import(pathToFileURL(path.join(ROOT, 'apps/server/src/catalog-store.ts')).href);
const { buildScenarioPlanZeroLlm } = await import(pathToFileURL(path.join(ROOT, 'apps/server/src/llm/briefings.ts')).href);
const { eingabeText, ladeFaelleReal } = await import(pathToFileURL(path.join(HIER, 'apps/server/test/wlo-real/pruefe.ts')).href);

const store = loadCatalogStore(path.join(ROOT, 'dist-data'));
store.textmodell = null;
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
// s: gezielt geschriebene Zusatzszenarien für seltene Ketten und Werte (synthetisch, evaluation/kettenfix/synth).
for (const z of fs.readFileSync(path.join(HIER, 'evaluation/kettenfix/synth/szenarien.jsonl'), 'utf8').split('\n').filter(Boolean)) {
  const d = JSON.parse(z);
  faelle.push({ fall: d.fall, text: d.text });
}

// FMT_STUNDENLESER_ECHT=1: der echte Stundenleser aus models/stundenleser (FMT_STUNDENLESER_DIR/_DTYPE/_THREADS) liest
// jeden Text; die Lesezeiten gehen nach stderr (Median, 95-%-Wert).
const lesezeiten: number[] = [];
if (process.env.FMT_STUNDENLESER_ECHT === '1') {
  const { ladeStundenleser } = await import(pathToFileURL(path.join(ROOT, 'apps/server/src/embeddings/stundenleser.ts')).href);
  const leser = await ladeStundenleser(path.join(ROOT, 'dist-data'));
  if (!leser) throw new Error('Stundenleser nicht gefunden (models/stundenleser)');
  store.stundenleser = {
    ...leser,
    lies: async (text: string) => {
      const t0 = performance.now();
      const l = await leser.lies(text);
      lesezeiten.push(performance.now() - t0);
      return l;
    }
  };
}
// FMT_STUNDENLESER_SIM=<vorhersagen.jsonl>: Lesungen eines Stundenlesers (je Fall und Ziel wert/p, wie mehrkopf_lauf.py)
// gehen über den Serverweg (store.stundenleser, Schwelle FMT_STUNDENLESER_SCHWELLE) statt als Anfragefelder.
if (process.env.FMT_STUNDENLESER_SIM) {
  const vorhersage: Record<string, any> = {};
  for (const z of fs.readFileSync(process.env.FMT_STUNDENLESER_SIM, 'utf8').split('\n').filter(Boolean)) {
    const d = JSON.parse(z);
    vorhersage[d.fall] = d;
  }
  const nachText = new Map(faelle.map((f) => [f.text, vorhersage[f.fall]]));
  const s = Number(process.env.FMT_STUNDENLESER_SCHWELLE);
  if (Number.isFinite(s) && process.env.FMT_STUNDENLESER_SCHWELLE) store.stundenleserSchwelle = s;
  // Die Vorhersagen nennen je Ziel nur die drei stärksten Klassen: der Rest verteilt sich gleich auf die übrigen Ketten.
  const ketten: string[] = store.bundle.ketten.map((k: any) => k.id);
  const verteilungAus = (v: any) => {
    const oben: Record<string, number> = Object.fromEntries(v.top3 ?? [[v.wert, v.p]]);
    const rest = Math.max(1 - Object.values(oben).reduce((a, b) => a + b, 0), 0) / (ketten.length - Object.keys(oben).length);
    return Object.fromEntries(ketten.map((k) => [k, oben[k] ?? rest]));
  };
  store.stundenleser = {
    modelId: 'sim',
    koepfe: { ziele: [], klassen: {}, max_len: 0 },
    lies: async (text: string) => {
      const d = nachText.get(text);
      if (!d) return {};
      return Object.fromEntries(Object.entries(d).filter(([k, v]: any) => k !== 'fall' && v?.wert).map(([k, v]: any) => [k, { wert: v.wert, p: v.p, ...(k === 'kette' ? { verteilung: verteilungAus(v) } : {}) }]));
    }
  };
}
// FMT_LESEN=<jsonl>: je Fall vorab gelesene Kette (zieltyp), Zielart, Lernhandlung und Stundenmerkmale (z. B. von einem
// Sprachmodell) als Anfragefelder.
const LESEN: Record<string, any> = {};
if (process.env.FMT_LESEN)
  for (const z of fs.readFileSync(process.env.FMT_LESEN, 'utf8').split('\n').filter(Boolean)) {
    const d = JSON.parse(z);
    LESEN[d.fall] = d;
  }
const STUNDENMERKMAL_NAMEN: Record<string, string> = {
  ausgangspunkt: 'ausgangspunkt',
  arbeitsgegenstand: 'arbeitsgegenstand',
  hauptarbeitsform: 'hauptarbeitsform',
  stundenprodukt: 'produkt',
  stundenfunktion: 'funktion',
  sozialform: 'organisation',
  vorlauf: 'vorlauf'
};
const nur = process.env.FAELLE ? new Set(process.env.FAELLE.split('')) : null;
const zeilen: string[] = [];
for (const f of faelle) {
  if (nur && !nur.has(f.fall[0])) continue;
  letzte = null;
  let plan: any;
  try {
    const l = LESEN[f.fall];
    const hs = ((l?.handlung as string[]) || []).filter((h) => store.suchkern.suche.aktionen.has(h));
    // Stundenmerkmale (Kettenfix 2026-12-17) unter ihrem Feldnamen oder dem Namen der Lesung (produkt, funktion, organisation).
    const merkmale = l
      ? Object.fromEntries(
        Object.entries(STUNDENMERKMAL_NAMEN)
          .map(([feld, lesung]) => [feld, l[feld] ?? l[lesung]])
          .filter(([, w]) => typeof w === 'string' && w)
      )
      : {};
    const felder = l
      ? { ...(l.zieltyp ? { zieltyp: l.zieltyp } : {}), ...(l.zielart ? { zielart: l.zielart } : {}), ...(hs[0] ? { handlung: hs[0] } : {}), ...(hs[1] ? { handlung2: hs[1] } : {}), ...merkmale }
      : {};
    plan = await buildScenarioPlanZeroLlm(store, { text: f.text, umfang: 'kompakt', ...felder } as any);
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
      hinweise: (plan.hinweise || []).slice(0, 6),
      ...(plan.fehler ? { fehler: plan.fehler } : {})
    })
  );
}
fs.writeFileSync(aus, zeilen.join('\n') + '\n');
console.error(`${zeilen.length} Pläne → ${aus}`);
if (lesezeiten.length) {
  const z = [...lesezeiten].sort((a, b) => a - b);
  console.error(`Stundenleser: ${z.length} Texte, Median ${z[Math.floor(z.length / 2)].toFixed(0)} ms, 95 % ${z[Math.floor(z.length * 0.95)].toFixed(0)} ms`);
}
