/**
 * PR 3 – Vergleich der Engines vor und nach der Ablösung von data/fmt3.
 *
 * Nimmt die Antworten aller Engines der FMT-3-Schicht über die Lader des Kerns auf (loadSuchkernData, ladeSuche,
 * ladeSuche32, Bausteine aus data/bausteine) und vergleicht eine Aufnahme mit dem aktuellen Stand:
 *   suche30          die 120 Eingaben der Goldsuche gegen den Katalog der App (Paarform, Modus streng)
 *   suche32          die Beispiele der Suche (sieben 3.0-Beispiele und die Beispiele der Suche 3.2.8), Modus streng
 *   auftrag          die Szenarien der Auftragsprüfung 3.2 (52 + 100)
 *   ablauf           die Abnahmefälle der Ablaufprüfung 3.1
 *   differenzierung  die Fälle der Differenzierungsprüfung 3.0
 *   teilgruppen      die Fälle der Teilgruppenprüfung (test/suchkern/anpassungen-faelle.ts)
 * Dazu je Methode ihr Bild (Suchstand, Typisierung, Merkmale ohne Quellen, Katalogvarianten).
 *
 * Aufruf:
 *   npx tsx scripts/fmt4/vergleich-engines.mts aufnehmen <datei.json.gz>
 *   npx tsx scripts/fmt4/vergleich-engines.mts vergleichen <alt.json.gz> [--bericht <datei.md>] [--gruende <datei.json>]
 * `vergleichen` endet mit Exit 1, wenn eine Abweichung ohne Grund bleibt.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../../packages/fmt-core/src/load-data.js';
import { loadSuchkernData } from '../../packages/fmt-core/src/suchkern/laden.js';
import { ladeSuche, ladeSuche32 } from '../../packages/fmt-core/src/suchkern/suche-laden.js';
import { erstelleAuftrag32 } from '../../packages/fmt-core/src/suchkern/auftrag32.js';
import { erstelleKomposition31, type Katalog31, type Plan31 } from '../../packages/fmt-core/src/suchkern/komposition31.js';
import { erstelleDifferenzierungspruefung } from '../../packages/fmt-core/src/suchkern/differenzierung.js';
import type { SuchkernPaareingabe } from '../../packages/fmt-core/src/suchkern/suche.js';
import type { Auftrag32 } from '../../packages/fmt-core/src/suchkern/auftrag32.js';
import type { SuchkernData } from '../../packages/fmt-core/src/suchkern/typen.js';
import { kennzahlen, methodeBild, sortiert, vergleiche, type Abweichung, type Aufnahme, type Gruppe } from '../../packages/fmt-core/src/suchkern/vergleich.js';
import { TEILGRUPPEN_FAELLE, pruefeTeilgruppen } from '../../packages/fmt-core/test/suchkern/anpassungen-faelle.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DATA = path.join(ROOT, 'data');
const CORE_TEST = path.join(ROOT, 'packages', 'fmt-core', 'test');

/** Fundstellen der Fälle (ziehen mit dem Testgut um). */
const PFADE = {
  gold: path.join(CORE_TEST, 'fixtures', 'fmt3', 'suche_gold.json.gz'),
  sucheBeispiele: path.join(CORE_TEST, 'fixtures', 'fmt3', 'suche-beispiele'),
  szenarien: [path.join(CORE_TEST, 'fixtures', 'fmt3', 'szenarien.json'), path.join(CORE_TEST, 'fixtures', 'fmt3', 'szenarien100.json')],
  abnahmefaelle: path.join(CORE_TEST, 'fixtures', 'fmt3', 'abnahmefaelle-komposition.json'),
  differenzierungFaelle: path.join(DATA, 'fmt4', 'regeln', 'differenzierung-faelle.json')
};

const lies = <T,>(p: string): T => JSON.parse(fs.readFileSync(p, 'utf8')) as T;
const json = (x: unknown): unknown => sortiert(JSON.parse(JSON.stringify(x ?? null)));
const versuch = (f: () => unknown): unknown => {
  try {
    return json(f());
  } catch (e) {
    // Die Aufnahme des Ausgangs nennt die Fehlerklassen mit ihrem früheren Namen (Fmt3…Fehler); für den Vergleich gleich benennen.
    return { fehler: `${(e as Error).name.replace(/^Suchkern/, 'Fmt3')}: ${(e as Error).message}` };
  }
};

export function aufnehmen(): Aufnahme {
  const F3: SuchkernData = loadSuchkernData(DATA);
  const D = loadFmtData(DATA);
  const faelle: Aufnahme['faelle'] = {};
  const fall = (gruppe: Gruppe, id: string, f: () => unknown) => {
    const schluessel = `${gruppe}:${id}`;
    if (faelle[schluessel]) throw new Error(`Fall ${schluessel} doppelt`);
    faelle[schluessel] = { gruppe, antwort: versuch(f) };
  };

  const methoden: Aufnahme['methoden'] = {};
  for (const m of F3.methoden) {
    if ((m as { aufgegangenIn?: string }).aufgegangenIn) continue; // nur in der Aufnahme des Archivs
    methoden[m.kennung] = methodeBild(m, F3.typisierung?.methoden[m.kennung]);
  }

  // suche30: Goldeingaben gegen den Katalog der App
  const suche = ladeSuche(DATA);
  const gold = JSON.parse(zlib.gunzipSync(fs.readFileSync(PFADE.gold)).toString('utf8')) as { faelle: { eingabe: SuchkernPaareingabe & { id: string } }[] };
  gold.faelle.forEach((g, i) => fall('suche30', `${String(i + 1).padStart(3, '0')}:${g.eingabe.id}`, () => suche.beantworten(g.eingabe, 'streng', { paarform: true })));

  // suche32: Beispiele der App (3.0) und der Suche 3.2.8
  const suche32 = ladeSuche32(DATA);
  for (const b of F3.beispiele) fall('suche32', `beispiel:${b.name}`, () => suche32.sucheJson(b.eingabe as never, 'streng'));
  for (const f of fs.readdirSync(PFADE.sucheBeispiele).filter((x) => x.endsWith('.eingabe.json')).sort()) {
    const eingabe = lies<Record<string, unknown>>(path.join(PFADE.sucheBeispiele, f));
    fall('suche32', `suche:${f.slice(0, -'.eingabe.json'.length)}`, () => suche32.sucheJson(eingabe as never, 'streng'));
  }

  // Prüfungen: Vokabulare aus dem Lader
  const begriffe = (id: string) => {
    const v = F3.vokabulare.find((x) => x.id === id);
    if (!v) throw new Error(`Vokabular ${id} fehlt`);
    return v.terms.map((t) => t.id);
  };
  const vok = { aktionen: begriffe('actions'), faehigkeiten: begriffe('capabilities'), lernfunktionen: begriffe('legacy_learning_functions') };

  const A = erstelleAuftrag32(vok);
  for (const datei of PFADE.szenarien) {
    const d = lies<{ bausteine: { id: string }[]; szenarien: { id: string; auftrag: Auftrag32 }[] }>(datei);
    const kat = Object.fromEntries(d.bausteine.map((b) => [b.id, b])) as unknown as Katalog31;
    const name = path.basename(datei, '.json').replace(/_\d.*$/, '');
    for (const s of d.szenarien) fall('auftrag', `${name}:${s.id}`, () => A.pruefeAuftrag(s.auftrag, kat));
  }

  const K = erstelleKomposition31(vok);
  for (const f of lies<{ faelle: { id: string; plan: Plan31; bausteine: { id: string }[] }[] }>(PFADE.abnahmefaelle).faelle) {
    const kat = Object.fromEntries(f.bausteine.map((b) => [b.id, b])) as unknown as Katalog31;
    fall('ablauf', f.id, () => K.oeffentlich(K.pruefePlan(f.plan, kat)));
  }

  const P = erstelleDifferenzierungspruefung({ aktionen: new Set(vok.aktionen), faehigkeiten: vok.faehigkeiten });
  for (const f of lies<{ faelle: { id: string; anfrage: unknown; variante: unknown; anpassungen: unknown; verfuegbar?: unknown }[] }>(PFADE.differenzierungFaelle).faelle) {
    const k = structuredClone(f);
    fall('differenzierung', f.id, () => P.pruefe(k.anfrage as never, k.variante as never, k.anpassungen as never, k.verfuegbar as never));
  }

  for (const t of TEILGRUPPEN_FAELLE) fall('teilgruppen', t.id, () => pruefeTeilgruppen({ D, F3 }, t.kennung, t.lauf));

  return { stand: new Date().toISOString().slice(0, 10), methoden, faelle };
}

const ladeAufnahme = (datei: string): Aufnahme => JSON.parse(zlib.gunzipSync(fs.readFileSync(datei)).toString('utf8')) as Aufnahme;

type Grund = { id: string; gruppe?: string; grund: 'a' | 'b' | 'c' | 'd'; beleg: string };
const kurz = (x: unknown) => {
  const s = JSON.stringify(x);
  return s === undefined ? '–' : s.length > 120 ? `${s.slice(0, 117)}…` : s;
};

function bericht(abw: Abweichung[], alt: Aufnahme, neu: Aufnahme, gruende: Grund[]): string {
  const k = kennzahlen(abw, alt, neu);
  const z = (g: Gruppe) => Object.values(alt.faelle).filter((f) => f.gruppe === g).length;
  const zeilen = [
    `Aufnahme ${alt.stand} gegen Stand ${neu.stand}: ${Object.keys(alt.methoden).length} / ${Object.keys(neu.methoden).length} Methoden, ` +
      `Fälle je Gruppe (alt): ${(['suche30', 'suche32', 'auftrag', 'ablauf', 'differenzierung', 'teilgruppen'] as Gruppe[]).map((g) => `${g} ${z(g)}`).join(', ')}.`,
    '',
    '| Kennzahl | Wert |',
    '|---|---|',
    ...Object.entries(k).map(([n, w]) => `| ${n} | ${w} |`),
    '',
    `Abweichungen: ${abw.length}`
  ];
  if (abw.length) {
    zeilen.push('', '| Art | ID | Gruppe | Pfad | alt | neu | Grund |', '|---|---|---|---|---|---|---|');
    for (const a of abw) {
      const g = gruende.find((x) => x.id === a.id && (!x.gruppe || x.gruppe === a.gruppe));
      zeilen.push(`| ${a.art} | ${a.id} | ${a.gruppe ?? ''} | ${a.pfad} | ${kurz(a.alt)} | ${kurz(a.neu)} | ${g ? `${g.grund}: ${g.beleg}` : '**ohne**'} |`);
    }
  }
  return zeilen.join('\n') + '\n';
}

const istHaupt = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (istHaupt) {
  const [befehl, datei, ...rest] = process.argv.slice(2);
  const opt = (name: string) => {
    const i = rest.indexOf(name);
    return i >= 0 ? rest[i + 1] : undefined;
  };
  if (befehl === 'aufnehmen' && datei) {
    const a = aufnehmen();
    fs.mkdirSync(path.dirname(path.resolve(datei)), { recursive: true });
    fs.writeFileSync(datei, zlib.gzipSync(JSON.stringify(a), { level: 9 }));
    console.log(`${Object.keys(a.methoden).length} Methoden, ${Object.keys(a.faelle).length} Fälle → ${datei}`);
  } else if (befehl === 'vergleichen' && datei) {
    const alt = ladeAufnahme(datei);
    const neu = aufnehmen();
    const abw = vergleiche(alt, neu);
    const gruendeDatei = opt('--gruende');
    const gruende: Grund[] = gruendeDatei && fs.existsSync(gruendeDatei) ? lies<Grund[]>(gruendeDatei) : [];
    const text = bericht(abw, alt, neu, gruende);
    const berichtDatei = opt('--bericht');
    if (berichtDatei) {
      const marke = '<!-- vergleich-engines -->';
      const vorher = fs.existsSync(berichtDatei) ? fs.readFileSync(berichtDatei, 'utf8') : '';
      const i = vorher.indexOf(marke);
      const kopf = i >= 0 ? vorher.slice(0, i) : vorher + (vorher.endsWith('\n') || !vorher ? '' : '\n') + '\n## Vergleichslauf\n\n';
      fs.writeFileSync(berichtDatei, `${kopf}${marke}\n${text}`);
    }
    console.log(text);
    const ohne = abw.filter((a) => !gruende.some((x) => x.id === a.id && (!x.gruppe || x.gruppe === a.gruppe)));
    if (ohne.length) {
      console.error(`${ohne.length} Abweichung(en) ohne Grund.`);
      process.exit(1);
    }
  } else {
    console.error('Aufruf: vergleich-engines.mts aufnehmen <datei.json.gz> | vergleichen <alt.json.gz> [--bericht <datei.md>] [--gruende <datei.json>]');
    process.exit(2);
  }
}
