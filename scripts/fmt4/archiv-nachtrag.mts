/**
 * PR 3, Aufgabe 6 – Nachtrag aus dem Archiv (früher data/fmt3): zwei Angaben, die die Migration (scripts/fmt4/migrate.mjs,
 * archiv-heben.mjs) verworfen hat, obwohl die Engines sie lesen. Der Vergleichslauf alt/neu hat sie gezeigt.
 *
 * 1. Typisierung 3.2.9: Ablaufansatz (`ansatz`), `pattern`, `probleme`, `zweck_gruende`, `korrektur_grund`, `nachpruefung`
 *    und `dauer_typisch_min` → `kuration.fmt3.typisierung` (Klasse, Zwecke und Ebene stehen schon als Aussagen method.*).
 * 2. Katalogvariante der Pilotmethoden: Die Migration hielt `operativ` für „vollständig aus 2.1-Feldern abgeleitet“. Für die
 *    22 Pilotmethoden stimmt das nicht: Ihre Variante trägt kuratierte Bedingungen und Fakten (z. B. experiment:
 *    safety_cleared). Übernommen werden nur diese Zusätze, also was weder die Projektion des heutigen noch die des
 *    Bausteins vor FMT 4 (main ce767c2) ergibt, und keine Bedingung, deren Schlüssel und Operator die heutige Projektion
 *    schon setzt (dann gilt der heutige Wert) → `kuration.fmt3.pilot_operativ`.
 *
 * 3. Suchnamen der Ziele einer Zusammenführung: Name und Alternativnamen der aufgegangenen Methoden (wie der frühere Lader sie
 *    an das Suchdokument der behaltenen hängte) → `kuration.fmt3.suchnamen`.
 *
 * Aufruf: npx tsx scripts/fmt4/archiv-nachtrag.mts [--quelle <ordner mit suchkern/>] [--archiv-commit <commit>] [--alt-commit ce767c2]   (idempotent)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { projektion } from '../../packages/fmt-core/src/suchkern/aus-baustein.js';
import { loadSuchkernData } from '../../packages/fmt-core/src/suchkern/laden.js';
import { archiv, LETZTER_STAND } from './archiv.mjs';

type Obj = Record<string, any>;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = (n: string, d: string) => {
  const i = process.argv.indexOf(n);
  return i >= 0 ? process.argv[i + 1] : d;
};
// Letzter Stand von data/fmt3 (scripts/fmt4/archiv.mjs); --quelle <ordner wie data/> liest stattdessen aus einem Ordner.
const SUCHKERN = archiv(process.argv, { commit: LETZTER_STAND });
const ALT_COMMIT = arg('--alt-commit', 'ce767c2');
const METHODEN = path.join(ROOT, 'data', 'fmt4', 'methoden');
const lies = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));

const typArchiv: Record<string, Obj> = SUCHKERN.liesJson('suchkern/typisierung/typisierung_3.2.9.json').methoden;
const AUS_AUSSAGEN = new Set(['kennung', 'name', 'klasse', 'klasse_grund', 'zwecke', 'zweck_quelle', 'ebene', 'review', 'status', 'quelle', 'punkte']);

const archivMethode = (k: string): Obj | null => {
  return SUCHKERN.liesJson(`suchkern/methoden/${k}.json`) ?? SUCHKERN.liesJson(`suchkern/ergaenzungen/methoden/${k}.json`);
};
const altBaustein = (k: string): Obj | null => {
  try {
    return JSON.parse(execFileSync('git', ['show', `${ALT_COMMIT}:data/bausteine/${k}.json`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  } catch {
    return null;
  }
};
const reqSchluessel = (r: Obj) => `${r.key} ${r.operator} ${JSON.stringify(r.expected)}`;
const varianteVon = (k: string, b: Obj | null) => (b ? (projektion(k, b, [], []) as Obj) : null);

// Was der Adapter heute schon setzt (Projektion und Ergänzungen 3.2.3/3.2.6), ohne frühere Nachträge.
for (const f of fs.readdirSync(METHODEN).filter((x) => x.endsWith('.json'))) {
  const p = lies(path.join(METHODEN, f));
  if (p.kuration?.fmt3?.pilot_operativ) {
    delete p.kuration.fmt3.pilot_operativ;
    fs.writeFileSync(path.join(METHODEN, f), JSON.stringify(p, null, 2) + '\n');
  }
}
const adapter = new Map(loadSuchkernData(path.join(ROOT, 'data')).methoden.map((m) => [m.kennung, m.operativ[0] as unknown as Obj]));

const WEITER: Record<string, string> = lies(path.join(ROOT, 'data', 'weiterleitungen.json'));
const suchnamenFuer = new Map<string, string[]>();
for (const [alt, ziel] of Object.entries(WEITER)) {
  const m = archivMethode(alt);
  if (m) suchnamenFuer.set(ziel, [...(suchnamenFuer.get(ziel) ?? []), m.name, ...(m.alternativnamen ?? [])]);
}

const zaehler = { suchnamen: 0, typisierung: 0, pilot: 0, bedingungen: 0, fakten: 0 };
for (const datei of fs.readdirSync(METHODEN).filter((f) => f.endsWith('.json')).sort()) {
  const pfad = path.join(METHODEN, datei);
  const p = lies(pfad);
  const k: string = p.kennung;
  const suchkern: Obj = (p.kuration ??= {}).suchkern ??= {};
  const vorher = JSON.stringify(p);

  const namen = suchnamenFuer.get(k);
  if (namen?.length) {
    suchkern.suchnamen = namen;
    zaehler.suchnamen++;
  }

  const t = typArchiv[k];
  if (t) {
    const rest = Object.fromEntries(Object.entries(t).filter(([f, w]) => !AUS_AUSSAGEN.has(f) && w !== undefined));
    suchkern.typisierung = rest;
    zaehler.typisierung++;
  }

  const a = archivMethode(k);
  if (a && suchkern.suchfaehig_3x === 'pilot' && Array.isArray(a.operativ)) {
    const heute = varianteVon(k, lies(path.join(ROOT, 'data', 'bausteine', `${k}.json`)))!;
    const frueher = varianteVon(k, altBaustein(k));
    const bekannt = new Set([...heute.requirements, ...(frueher?.requirements ?? [])].map(reqSchluessel));
    const heuteKeyOp = new Set(heute.requirements.map((r: Obj) => `${r.key} ${r.operator}`));
    const bedingungen: Obj[] = [];
    const fakten: Record<string, unknown[]> = {};
    const geltung: Obj[] = [];
    const faktenMitGeltung: Obj[] = [];
    for (const v of a.operativ as Obj[]) {
      for (const r of v.requirements as Obj[]) {
        if (Object.keys(r.scope ?? {}).length) continue;
        if (bekannt.has(reqSchluessel(r)) || heuteKeyOp.has(`${r.key} ${r.operator}`)) continue;
        if (bedingungen.some((x) => reqSchluessel(x) === reqSchluessel(r))) continue;
        bedingungen.push({ ...r, id: r.id.replace(`${v.variant_id}:`, `${k}:`) });
      }
      for (const r of v.requirements as Obj[]) {
        // Geltung (scope) einer Bedingung, die die Projektion ohne Geltung setzt, z. B. Netz nur in der Phase zu Hause.
        // Eine Bedingung mit Geltung ist eine eigene Bedingung: gleiche ohne Geltung in der Projektion → Geltung setzen,
        // sonst als Zusatz übernehmen.
        if (!Object.keys(r.scope ?? {}).length) continue;
        const gleich = heute.requirements.some((x: Obj) => reqSchluessel(x) === reqSchluessel(r));
        if (gleich) {
          if (!geltung.some((x) => x.key === r.key && x.operator === r.operator)) geltung.push({ key: r.key, operator: r.operator, expected: r.expected, scope: r.scope });
        } else if (!bedingungen.some((x) => reqSchluessel(x) === reqSchluessel(r) && JSON.stringify(x.scope) === JSON.stringify(r.scope)))
          bedingungen.push({ ...r, id: r.id.replace(`${v.variant_id}:`, `${k}:`) });
      }
      for (const f of v.facts as Obj[]) {
        // Fakten mit eigener Geltung (z. B. Handlungen nur in der Phase zu Hause) ergibt keine Projektion.
        if (Object.keys(f.scope ?? {}).length) {
          if (!faktenMitGeltung.some((x) => JSON.stringify(x) === JSON.stringify(f))) faktenMitGeltung.push(f);
          continue;
        }
        if (f.key === 'actions' || !Array.isArray(f.value)) continue;
        const proj = [heute, frueher, adapter.get(k)].flatMap((x) => (x?.facts.find((y: Obj) => y.key === f.key)?.value as unknown[] | undefined) ?? []);
        if (!heute.facts.some((y: Obj) => y.key === f.key)) continue;
        // (Werte, die der Adapter aus den Aussagen ergänzt, zählt proj schon mit.)
        for (const w of f.value) {
          if (proj.some((x) => JSON.stringify(x) === JSON.stringify(w))) continue;
          const liste = (fakten[f.key] ??= []);
          if (!liste.some((x) => JSON.stringify(x) === JSON.stringify(w))) liste.push(w);
        }
      }
    }
    // Ergänzungen der KI-Kuration 3.2.3/3.2.6 (rahmen:fall, Wahl, Nachweis, zweck:bewertung) setzt der Adapter selbst.
    if (bedingungen.length || Object.keys(fakten).length || geltung.length || faktenMitGeltung.length) {
      suchkern.pilot_operativ = {
        quelle: 'suchkern:pilot_3.0',
        grund: 'Kuratierte Bedingungen und Fakten der Pilotvariante, die keine Projektion des Bausteins ergibt (Nachtrag PR 3).',
        ...(bedingungen.length ? { bedingungen } : {}),
        ...(Object.keys(fakten).length ? { fakten } : {}),
        ...(geltung.length ? { geltung } : {}),
        ...(faktenMitGeltung.length ? { fakten_mit_geltung: faktenMitGeltung } : {})
      };
      zaehler.pilot++;
      zaehler.bedingungen += bedingungen.length;
      zaehler.fakten += Object.values(fakten).flat().length;
    } else delete suchkern.pilot_operativ;
  }

  if (JSON.stringify(p) !== vorher) fs.writeFileSync(pfad, JSON.stringify(p, null, 2) + '\n');
}
console.log(JSON.stringify(zaehler));
