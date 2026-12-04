/**
 * Übernimmt das FMT-Entwicklerpaket (Stand 3.2.8) nach data/fmt3 (Taxonomie, Vokabulare, Regeln, Schemas, Beispiele, Suche)
 * und zerlegt die Methodendatenbank 3.2.7 in eine Datei je Methode.
 *
 * Aufruf: npx tsx packages/fmt-core/scripts/fmt3-import.ts <pfad/zum/entpackten/entwicklerpaket>
 * Die Dateien behalten ihre Namen aus dem Paket; Inhalte werden nicht verändert. Dateien der App, die das Paket nicht
 * liefert (regeln/teilgruppen_bedarf.json, taxonomie/kennungen_historie_3.0.json, REFERENZ.sha256 falls das Paket keine
 * nennt), bleiben stehen. Dateien, die das Paket 3.2 ersetzt hat (taxonomie/kompatibilitaet_3.2.json, Liste `ersetzt`,
 * sowie die _3.0-Vorgänger der Gesamtdateien), werden entfernt.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const [paket] = process.argv.slice(2);
if (!paket) throw new Error('Pfad zum entpackten Entwicklerpaket fehlt');
const ziel = path.resolve(import.meta.dirname, '../../../data/fmt3');
const DB = 'methodendatenbank_3.2.7.json';

const kopiere = (von: string, nach = von) => {
  fs.mkdirSync(path.dirname(path.join(ziel, nach)), { recursive: true });
  fs.copyFileSync(path.join(paket, von), path.join(ziel, nach));
};
const liste = (ordner: string, filter: (f: string) => boolean) => fs.readdirSync(path.join(paket, ordner)).filter(filter).sort();

/** Vorgänger aus 3.0, die 3.2 durch Gesamtdateien ersetzt (Lader liest die Nachfolger). */
const ERSETZT_3_0 = [
  'taxonomie/merkmale_3.0.json',
  'taxonomie/sichten_3.0.json',
  'taxonomie/kompatibilitaet_3.0.json',
  'vokabulare/vokabulare_3.0.json',
  'vokabulare/workflow_operators_3.0.json',
  'regeln/baukasten_regeln_3.0.json',
  'regeln/konformitaet_3.0.json',
  'regeln/ui_texte_3.0.json',
  'api/openapi_3.0.yaml'
];
for (const f of ERSETZT_3_0) fs.rmSync(path.join(ziel, f), { force: true });

for (const f of ['merkmale_3.2.json', 'sichten_3.2.json', 'kompositionsmerkmale_3.2.json', 'kompatibilitaet_3.2.json']) kopiere(`taxonomie/${f}`);
for (const f of liste('vokabulare', (f) => /_3\.[012]\.json$/.test(f))) kopiere(`vokabulare/${f}`);
for (const f of [
  'eingabevertrag_3.0.json',
  'suche_regeln_3.0.json',
  'projektion_3.0.json',
  'differenzierung_faelle_3.0.json',
  'gegenproben_3.0.json',
  'kurationsregeln_3.0.json',
  'ui_texte_3.1.json',
  'baukasten_regeln_3.1.json',
  'konformitaet_3.2.json',
  'abnahmefaelle_komposition_3.1.json',
  'auftragsregeln_3.2.json',
  'ui_texte_auftrag_3.2.json',
  'szenarien_3.2.json',
  'szenarien100_3.2.json',
  'entscheidungsregister_3.2.json'
])
  kopiere(`regeln/${f}`);
for (const f of ['datenkorrekturen_3.0.json', 'katalogstand_3.0.json']) kopiere(`katalog/${f}`);
for (const f of liste('schemas', () => true)) kopiere(`schemas/${f}`);
for (const f of liste('beispiele', () => true)) kopiere(`beispiele/${f}`);
// Suche 3.2.8: Vertragsergänzung, Merkmalsbestand und die Eingaben der Beispiele (die Antworten liegen als Testdaten im Kern).
for (const f of ['vertrag_3.2_ergaenzung_3.2.6.json', 'merkmale_in_der_suche_3.2.8.json']) kopiere(`suche/${f}`);
for (const f of liste('suche/beispiele', (f) => f.endsWith('.eingabe.json'))) kopiere(`suche/beispiele/${f}`);
kopiere('api/openapi_3.2.yaml');
kopiere('referenz/fmt-3.0-referenz.zip.sha256', 'REFERENZ.sha256');
kopiere('VERSION');

const roh = fs.readFileSync(path.join(paket, 'methodendatenbank', DB));
const db = JSON.parse(roh.toString('utf8')) as { methoden: { kennung: string }[] } & Record<string, unknown>;
const methodenDir = path.join(ziel, 'methoden');
fs.rmSync(methodenDir, { recursive: true, force: true });
fs.mkdirSync(methodenDir, { recursive: true });
for (const m of db.methoden) fs.writeFileSync(path.join(methodenDir, `${m.kennung}.json`), JSON.stringify(m, null, 1) + '\n');
const { methoden, ...kopf } = db;
fs.writeFileSync(
  path.join(ziel, 'methodendatenbank.kopf.json'),
  JSON.stringify({ ...kopf, reihenfolge: methoden.map((m) => m.kennung), lieferung: { datei: DB, sha256: crypto.createHash('sha256').update(roh).digest('hex'), schluessel: Object.keys(db) } }, null, 1) +
    '\n'
);
console.log(`data/fmt3: ${methoden.length} Methoden, Vokabulare ${fs.readdirSync(path.join(ziel, 'vokabulare')).length}`);
