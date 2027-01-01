/**
 * Erzeugt das Vokabularverzeichnis aus den SKOS-Exporten (dist-data/vocabs, vorher `npm run build:data`):
 * docs/vokabulare/README.md, eine Seite je Vokabular und Abbilder der Entwürfe unter vokabulare/entwurf/.
 * Aufruf: npm run build:vokabulare
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Parser, type Quad } from 'n3';
import { loadFmt4Data } from '../../packages/fmt-core/src/fmt4/laden.js';
import { vokabularDatei } from '../../packages/fmt-core/src/fmt4/vokabular.js';

const SKOS = 'http://www.w3.org/2004/02/skos/core#';
const DCT = 'http://purl.org/dc/terms/';
const RDF_TYPE = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type';
const OEH = 'openeduhub';

interface Begriff { iri: string; notation: string; label: string; definition: string; abbildungen: string[] }
interface Schema { datei: string; rel: string; titel: string; beschreibung: string; begriffe: Begriff[]; entwurf: boolean }

const zelle = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');

function leseSchema(distDir: string, rel: string): Schema {
  const quads: Quad[] = new Parser().parse(fs.readFileSync(path.join(distDir, rel), 'utf8'));
  const wert = (s: string, p: string) => quads.find((q) => q.subject.value === s && q.predicate.value === p)?.object.value ?? '';
  const schema = quads.find((q) => q.predicate.value === RDF_TYPE && q.object.value === SKOS + 'ConceptScheme')!.subject.value;
  const begriffe = quads
    .filter((q) => q.predicate.value === RDF_TYPE && q.object.value === SKOS + 'Concept')
    .map((q) => q.subject.value)
    .map((iri) => ({
      iri,
      notation: wert(iri, SKOS + 'notation'),
      label: wert(iri, SKOS + 'prefLabel'),
      definition: wert(iri, SKOS + 'definition'),
      abbildungen: quads
        .filter((q) => q.subject.value === iri && /Match$/.test(q.predicate.value))
        .map((q) => `${q.predicate.value.slice(SKOS.length)} ${q.object.value}`)
    }));
  return {
    datei: path.basename(rel, '.ttl'),
    rel,
    titel: wert(schema, DCT + 'title'),
    beschreibung: wert(schema, DCT + 'description'),
    begriffe,
    entwurf: rel.startsWith('vocabs/entwurf/')
  };
}

function seite(s: Schema): string {
  const z = [
    `# ${s.titel}`,
    '',
    `Kennung: \`${s.datei}\` · Datei: \`dist-data/${s.rel}\` · Abruf in der App: \`/${s.rel}\``,
    '',
    s.beschreibung,
    '',
    '| Notation | Bezeichnung | Definition | Abbildungen |',
    '|---|---|---|---|',
    ...s.begriffe.map(
      (b) => `| \`${b.notation}\` | ${zelle(b.label)} | ${zelle(b.definition)} | ${b.abbildungen.map((a) => `\`${a}\``).join('<br>')} |`
    ),
    '',
    '_Erzeugt mit `npm run build:vokabulare`; nicht von Hand ändern._',
    ''
  ];
  return z.join('\n');
}

export function erzeugeVerzeichnis(rootDir: string): Map<string, string> {
  const distDir = path.join(rootDir, 'dist-data');
  const dataDir = path.join(rootDir, 'data');
  const entwurfDir = path.join(distDir, 'vocabs', 'entwurf');
  const rels = [
    ...fs.readdirSync(path.join(distDir, 'vocabs')).filter((f) => f.endsWith('.ttl')).map((f) => 'vocabs/' + f),
    ...(fs.existsSync(entwurfDir) ? fs.readdirSync(entwurfDir) : []).filter((f) => f.endsWith('.ttl')).map((f) => 'vocabs/entwurf/' + f)
  ].sort();
  const schemata = rels.map((r) => leseSchema(distDir, r));
  const F4 = loadFmt4Data(dataDir);
  const facetten = new Map<string, string[]>();
  for (const [facette, vok] of Object.entries(F4.vokabularVon)) {
    const d = vokabularDatei(vok);
    facetten.set(d, [...(facetten.get(d) ?? []), facette]);
  }
  const exportiert = new Set(schemata.map((s) => s.datei));
  const ungenutzt = fs
    .readdirSync(path.join(dataDir, 'fmt4', 'vokabulare'))
    .filter((f) => f.endsWith('.json') && !exportiert.has(path.basename(f, '.json')))
    .sort();

  const zeile = (s: Schema) => {
    const oeh = s.begriffe.reduce((n, b) => n + b.abbildungen.filter((a) => a.includes(OEH)).length, 0);
    const herkunft = oeh ? `FMT, Abbildung auf OEH (${oeh})` : 'FMT';
    return `| \`${s.datei}\` | ${zelle(s.titel)} | ${s.begriffe.length} | ${herkunft} | ${(facetten.get(s.datei) ?? []).map((f) => `\`${f}\``).join(', ') || '–'} | [Seite](${s.datei}.md) · \`/${s.rel}\` |`;
  };
  const kopf = '| Kennung | Titel | Werte | Herkunft | genutzt von Facette | Seite · TTL |\n|---|---|---:|---|---|---|';
  const readme = [
    '# Vokabulare der Facettierten Methodentaxonomie',
    '',
    'Dieses Verzeichnis wird aus den SKOS-Exporten erzeugt (`npm run build:data`, dann `npm run build:vokabulare`). Jede Datei unter `dist-data/vocabs/` ist ein SKOS-ConceptScheme, wird von der App unter `/vocabs/<datei>.ttl` ausgeliefert und in der CI gegen die SKOHub-SHACL-Regeln geprüft (`scripts/vokabulare/pruefe_skos.py`).',
    '',
    'Namensraum: `https://w3id.org/szenariobaukasten/vocab/` (w3id-Eintrag noch nicht beantragt). Lizenz: vorläufig CC BY 4.0, noch nicht festgeschrieben. Von OEH werden nur Bildungsstufe, Fach und Inhaltstyp als Abbildungsziel genutzt.',
    '',
    '## Vokabulare in Gebrauch',
    '',
    kopf,
    ...schemata.filter((s) => !s.entwurf).map(zeile),
    '',
    '## Entwürfe',
    '',
    'Nicht in Gebrauch, nicht festgeschrieben. Quelle: `data/entwurf/materialvokabulare.json`; Abbilder unter `vokabulare/entwurf/`. Konzept: `docs/konzepte/materialanbindung/`.',
    '',
    kopf,
    ...schemata.filter((s) => s.entwurf).map(zeile),
    '',
    '## Ungenutzte Vokabulardateien',
    '',
    'Diese Dateien unter `data/fmt4/vokabulare/` liegen im Datenkern, werden aber von keiner Facette genutzt und deshalb nicht als SKOS ausgeliefert:',
    '',
    ...ungenutzt.map((f) => `- \`${f}\``),
    '',
    '_Erzeugt mit `npm run build:vokabulare`; nicht von Hand ändern._',
    ''
  ].join('\n');

  const out = new Map<string, string>([['docs/vokabulare/README.md', readme]]);
  for (const s of schemata) out.set(`docs/vokabulare/${s.datei}.md`, seite(s));
  for (const s of schemata.filter((x) => x.entwurf)) {
    out.set(`vokabulare/entwurf/${s.datei}.ttl`, fs.readFileSync(path.join(distDir, s.rel), 'utf8'));
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  fs.rmSync(path.join(root, 'docs', 'vokabulare'), { recursive: true, force: true });
  const dateien = erzeugeVerzeichnis(root);
  for (const [rel, inhalt] of dateien) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), inhalt, 'utf8');
  }
  console.log(`${dateien.size} Dateien geschrieben.`);
}
