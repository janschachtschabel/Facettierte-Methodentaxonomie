/**
 * Übernimmt das FMT-3.0-Entwicklerpaket nach data/fmt3 (Taxonomie, Vokabulare, Regeln, Schemas, Beispiele)
 * und zerlegt die Methodendatenbank in eine Datei je Methode.
 *
 * Aufruf: npx tsx packages/fmt-core/scripts/fmt3-import.ts <pfad/zum/entpackten/entwicklerpaket> [<pfad/zum/referenzpaket>]
 * Die Dateien behalten ihre Namen aus dem Paket; Inhalte werden nicht verändert.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const [paket, referenz] = process.argv.slice(2);
if (!paket) throw new Error('Pfad zum entpackten Entwicklerpaket fehlt');
const ziel = path.resolve(import.meta.dirname, '../../../data/fmt3');

const kopiere = (von: string, nach: string) => {
  fs.mkdirSync(path.dirname(path.join(ziel, nach)), { recursive: true });
  fs.copyFileSync(path.join(paket, von), path.join(ziel, nach));
};

for (const f of ['merkmale_3.0.json', 'sichten_3.0.json', 'kompatibilitaet_3.0.json']) kopiere(`taxonomie/${f}`, `taxonomie/${f}`);
for (const f of fs.readdirSync(path.join(paket, 'vokabulare')).filter((f) => f.endsWith('_3.0.json'))) kopiere(`vokabulare/${f}`, `vokabulare/${f}`);
for (const f of [
  'eingabevertrag_3.0.json',
  'suche_regeln_3.0.json',
  'projektion_3.0.json',
  'ui_texte_3.0.json',
  'baukasten_regeln_3.0.json',
  'differenzierung_faelle_3.0.json',
  'konformitaet_3.0.json',
  'gegenproben_3.0.json',
  'kurationsregeln_3.0.json'
])
  kopiere(`regeln/${f}`, `regeln/${f}`);
for (const f of ['datenkorrekturen_3.0.json', 'katalogstand_3.0.json']) kopiere(`katalog/${f}`, `katalog/${f}`);
for (const f of fs.readdirSync(path.join(paket, 'schemas'))) kopiere(`schemas/${f}`, `schemas/${f}`);
for (const f of fs.readdirSync(path.join(paket, 'beispiele'))) kopiere(`beispiele/${f}`, `beispiele/${f}`);
kopiere('api/openapi_3.0.yaml', 'api/openapi_3.0.yaml');
kopiere('referenz/fmt-3.0-referenz.zip.sha256', 'REFERENZ.sha256');
kopiere('VERSION', 'VERSION');
if (referenz) {
  fs.copyFileSync(path.join(referenz, 'fmt30/taxonomie/kennungen_historie_3.0.json'), path.join(ziel, 'taxonomie/kennungen_historie_3.0.json'));
}

const dbPfad = path.join(paket, 'methodendatenbank/methodendatenbank_3.0.json');
const roh = fs.readFileSync(dbPfad);
const db = JSON.parse(roh.toString('utf8')) as { methoden: { kennung: string }[] } & Record<string, unknown>;
const methodenDir = path.join(ziel, 'methoden');
fs.rmSync(methodenDir, { recursive: true, force: true });
fs.mkdirSync(methodenDir, { recursive: true });
for (const m of db.methoden) fs.writeFileSync(path.join(methodenDir, `${m.kennung}.json`), JSON.stringify(m, null, 1) + '\n');
const { methoden, ...kopf } = db;
fs.writeFileSync(
  path.join(ziel, 'methodendatenbank.kopf.json'),
  JSON.stringify(
    { ...kopf, reihenfolge: methoden.map((m) => m.kennung), lieferung: { datei: 'methodendatenbank_3.0.json', sha256: crypto.createHash('sha256').update(roh).digest('hex') } },
    null,
    1
  ) + '\n'
);
console.log(`data/fmt3: ${methoden.length} Methoden, Vokabulare ${fs.readdirSync(path.join(ziel, 'vokabulare')).length}`);
