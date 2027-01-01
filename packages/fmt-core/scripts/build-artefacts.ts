import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { loadSuchkernData } from '../src/suchkern/laden.js';
import { ladeMusterRegister, loadFmt4Data } from '../src/fmt4/laden.js';
import { createValidator } from '../src/validate.js';
import { createMatcher } from '../src/zuordnung.js';
import { FMT_RULES } from '../src/rules.js';
import { oehDisciplinesForFachbereich } from '../src/fach.js';
import { vokabularDatei } from '../src/fmt4/vokabular.js';
import type { Fmt4Data, Vokabular, VerweisArt } from '../src/fmt4/typen.js';
import type { MaterialVokabular, MaterialVokabulare } from '../src/materialentwurf.js';
import type { Arrangement, Baustein, CatalogBundle, FmtData, Scheme, VocabValue } from '../src/types.js';

export const VOCAB_PROPS: Array<[string, string, boolean]> = [
  ['reichweite', 'reichweite', false],
  ['beschreibungsstufe', 'beschreibungsstufe', false],
  ['lernfunktion', 'lernfunktion', true],
  ['engagement', 'engagement', true],
  ['weltbezug', 'weltbezug', true],
  ['anleitung', 'anleitung', true],
  ['adaptivitaet', 'adaptivitaet', true],
  ['feedback', 'feedback', true],
  ['interaktion', 'interaktion', true],
  ['repraesentation', 'repraesentation', true],
  ['raumzeit', 'raumzeit', true],
  ['rolle', 'agentenrolle', true],
  ['aufgabe', 'aufgabenstruktur', true],
  ['sequenz', 'sequenzlogik', true],
  ['vorbedingung', 'lernzustand', true],
  ['nachbedingung', 'lernzustand', true],
  ['vorhanden', 'lernzustand', true],
  ['ungeeignetBeiVorwissen', 'vorwissen', true],
  ['vorwissen', 'vorwissen', false],
  ['ungeeignetBeiStufe', 'bildungsstufe', true],
  ['bildungsstufe', 'bildungsstufe', false],
  ['technik', 'technikbedarf', false],
  ['zieltyp', 'funktionskette', false],
  ['grad', 'evidenzgrad', false],
  ['ansatz', 'ansatz', true],
  ['fachbereich', 'fachbereich', true],
  ['fachbereichUngeeignet', 'fachbereich', true],
  ['raumbedarf', 'raumbedarf', true],
  ['fachausstattungArt', 'fachausstattungart', false],
  ['schriftbedarf', 'schriftbedarf', true],
  ['eintragsart', 'eintragsart', false],
  // Rule knowledge (FMT 4.1).
  ['einsatzposition', 'einsatzposition', true],
  ['exposition', 'exposition', true],
  ['familie', 'methodenfamilie', true],
  ['anlass', 'situationssignal', true],
  ['anlassUnpassend', 'situationssignal', true],
  ['kanal', 'kanal', true],
  ['geraetearbeit', 'geraetearbeit', true]
];

const STEUERUNG_DIMS = ['organisation', 'lernweg', 'inhalt', 'sozial', 'bewertung'];
const MATCHES = ['closeMatch', 'relatedMatch', 'broadMatch'] as const;

/** Turtle-Literal mit maskiertem Backslash, Anführungszeichen und Zeilenumbruch. */
export const turtleLiteral = (s: string) => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t') + '"';
const lit = turtleLiteral;
/** Ersatzbeschreibung, wenn ein Vokabular keine eigene hat (SKOHub verlangt dct:description). */
const beschreibungOder = (text: string | undefined, titel: string) =>
  text && text.trim() ? text : `Vokabular „${titel}“ der Facettierten Methodentaxonomie.`;
const namensraum = (iri: string) => `  vann:preferredNamespaceUri ${lit(iri)} ;\n`;
const allValues = (s: Scheme): VocabValue[] => s.werte || (s.gruppen || []).flatMap((g) => g.werte);
const json = (o: unknown) => JSON.stringify(o, null, 2) + '\n';

function prefixes(NS: string) {
  return `@prefix skos: <http://www.w3.org/2004/02/skos/core#> .
@prefix dct: <http://purl.org/dc/terms/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
@prefix vann: <http://purl.org/vocab/vann/> .
@prefix fmt: <${NS}ns#> .
`;
}

export function schemeTtl(D: FmtData, s: Scheme): string {
  const NS = D.NS;
  const schemeIri = (id: string) => `<${NS}vocab/${id}/>`;
  const conceptIri = (scheme: string, code: string) => `<${NS}vocab/${scheme}/${code}>`;

  const conceptTtl = (scheme: string, w: VocabValue, broader?: string) => {
    const lines = [
      `${conceptIri(scheme, w.id)} a skos:Concept`,
      `  skos:prefLabel ${lit(w.label)}@de`,
      `  skos:notation ${lit(w.id)}`,
      `  skos:inScheme ${schemeIri(scheme)}`
    ];
    if (broader) lines.push(`  skos:broader ${conceptIri(scheme, broader)}`);
    else lines.push(`  skos:topConceptOf ${schemeIri(scheme)}`);
    if (w.definition) lines.push(`  skos:definition ${lit(w.definition)}@de`);
    (w.alt || []).forEach((x) => lines.push(`  skos:altLabel ${lit(x)}@de`));
    MATCHES.forEach((m) => {
      const vals = w[m];
      if (!vals) return;
      (Array.isArray(vals) ? vals : [vals]).forEach((iri) => lines.push(`  skos:${m} <${iri}>`));
    });
    // Subject areas point to the OEH/WLO school subjects they cover (derived from the crosswalk).
    if (scheme === 'fachbereich') {
      oehDisciplinesForFachbereich(D.faecher, w.id).forEach((f) => lines.push(`  skos:narrowMatch <${f.uri}>`));
    }
    if (w.rang != null) lines.push(`  fmt:rang ${w.rang}`);
    (w.impliziert || []).forEach((x) => lines.push(`  fmt:impliziert ${conceptIri(scheme, x)}`));
    return lines.join(' ;\n') + ' .\n';
  };

  const tops = s.werte ? s.werte.map((w) => w.id) : (s.gruppen || []).map((gr) => gr.id);
  let out =
    prefixes(NS) +
    `\n${schemeIri(s.id)} a skos:ConceptScheme ;\n` +
    `  dct:title ${lit(s.titel)}@de ;\n` +
    `  dct:description ${lit(beschreibungOder(s.beschreibung, s.titel))}@de ;\n` +
    `  dct:creator ${lit(D.creator)} ;\n` +
    `  dct:license <${D.license}> ;\n` +
    `  owl:versionInfo ${lit(D.VERSION)} ;\n` +
    namensraum(`${NS}vocab/${s.id}/`) +
    `  skos:hasTopConcept ${tops.map((t) => conceptIri(s.id, t)).join(', ')} .\n\n`;

  if (s.werte) {
    s.werte.forEach((w) => {
      out += conceptTtl(s.id, w) + '\n';
    });
  } else {
    (s.gruppen || []).forEach((gr) => {
      out +=
        conceptTtl(s.id, { id: gr.id, label: gr.label }).replace(
          / \.\n$/,
          ` ;\n  skos:narrower ${gr.werte.map((w) => conceptIri(s.id, w.id)).join(', ')} .\n`
        ) + '\n';
      gr.werte.forEach((w) => {
        out += conceptTtl(s.id, w, gr.id) + '\n';
      });
    });
  }
  return out;
}

/** SKOS-Eigenschaft je Verweisart eines FMT-4.1-Werts (`uri`: der Wert ist dieses Fremdkonzept). */
const VERWEIS_SKOS: Record<VerweisArt, string> = {
  closeMatch: 'closeMatch',
  relatedMatch: 'relatedMatch',
  broadMatch: 'broadMatch',
  exactMatch: 'exactMatch',
  uri: 'exactMatch'
};

/**
 * SKOS für ein Vokabular des FMT-4.1-Datenkerns, das nicht schon als Schema aus vocab.json ausgeliefert wird:
 * Gruppen eines Schemas (`agentenrolle/lehrkraftrolle`; Konzepte sind die des Schemas), Crosswalks, Vokabulardateien unter
 * data/fmt4/vokabulare, Typisierung, Registerwerte, Ablaufmuster und Steuerlisten der Anfrage. Schema-IRI
 * `<NS>vocab/<vokabularDatei(id)>/`.
 */
export function fmt4VokabularTtl(D: FmtData, v: Vokabular): string {
  const NS = D.NS;
  const datei = vokabularDatei(v.id);
  const schemeIri = `<${NS}vocab/${datei}/>`;
  const gruppe = v.quelle === 'vocab' && v.id.includes('/') ? v.id.split('/')[0] : undefined;
  const conceptIri = (code: string) => `<${NS}vocab/${gruppe ?? datei}/${encodeURIComponent(code)}>`;
  let out =
    prefixes(NS) +
    `\n${schemeIri} a skos:ConceptScheme ;\n` +
    `  dct:title ${lit(v.label)}@de ;\n` +
    `  dct:description ${lit(beschreibungOder(v.definition, v.label))}@de ;\n` +
    `  dct:creator ${lit(D.creator)} ;\n` +
    `  dct:license <${D.license}> ;\n` +
    namensraum(`${NS}vocab/${gruppe ?? datei}/`) +
    `  owl:versionInfo ${lit(D.VERSION)}` +
    (v.werte.length ? ` ;\n  skos:hasTopConcept ${v.werte.map((w) => conceptIri(w.code)).join(', ')}` : '') +
    ' .\n\n';
  for (const w of v.werte) {
    const lines = [
      `${conceptIri(w.code)} a skos:Concept`,
      `  skos:prefLabel ${lit(w.label)}@de`,
      `  skos:notation ${lit(w.code)}`,
      `  skos:inScheme ${schemeIri}`,
      `  skos:topConceptOf ${schemeIri}`
    ];
    if (w.definition) lines.push(`  skos:definition ${lit(w.definition)}@de`);
    w.altLabels.forEach((x) => lines.push(`  skos:altLabel ${lit(x)}@de`));
    w.verweise.forEach((x) => lines.push(`  skos:${VERWEIS_SKOS[x.art]} <${x.uri}>`));
    out += lines.join(' ;\n') + ' .\n\n';
  }
  return out;
}

/** Alle Vokabulare des FMT-4.1-Datenkerns, die nicht schon als Schema aus vocab.json eine Datei haben: Dateiname → TTL. */
export function fmt4VokabularDateien(D: FmtData, F4: Fmt4Data): Map<string, string> {
  const schon = new Set(D.schemes.map((s) => s.id));
  const out = new Map<string, string>();
  for (const v of Object.values(F4.vokabulare)) {
    if (schon.has(v.id)) continue;
    out.set(vokabularDatei(v.id), fmt4VokabularTtl(D, v));
  }
  return out;
}

/** SKOS eines Materialvokabulars im Entwurf (data/entwurf/materialvokabulare.json); Status steht in der Beschreibung. */
export function materialVokabularTtl(v: MaterialVokabular, meta: MaterialVokabulare): string {
  const schema = `${meta.ns}${v.id}/`;
  const iri = (id: string) => `<${schema}${encodeURIComponent(id)}>`;
  let out =
    '@prefix skos: <http://www.w3.org/2004/02/skos/core#> .\n' +
    '@prefix dct: <http://purl.org/dc/terms/> .\n' +
    '@prefix owl: <http://www.w3.org/2002/07/owl#> .\n' +
    '@prefix vann: <http://purl.org/vocab/vann/> .\n\n' +
    `<${schema}> a skos:ConceptScheme ;\n` +
    `  dct:title ${lit(v.titel)}@de ;\n` +
    `  dct:description ${lit(`${v.beschreibung} Status: Entwurf, ungeprüft; nicht festgeschrieben.`)}@de ;\n` +
    `  dct:creator ${lit(meta.creator)} ;\n` +
    `  dct:license <${meta.license}> ;\n` +
    `  owl:versionInfo ${lit(meta.version)} ;\n` +
    namensraum(schema) +
    `  skos:hasTopConcept ${v.werte.map((w) => iri(w.id)).join(', ')} .\n\n`;
  for (const w of v.werte) {
    const zeilen = [
      `${iri(w.id)} a skos:Concept`,
      `  skos:prefLabel ${lit(w.label)}@de`,
      `  skos:notation ${lit(w.id)}`,
      `  skos:definition ${lit(w.definition)}@de`,
      `  skos:example ${lit(w.beispiel)}@de`,
      `  skos:inScheme <${schema}>`,
      `  skos:topConceptOf <${schema}>`,
      ...(w.oeh || []).map((u) => `  skos:relatedMatch <${meta.oeh}${u}>`)
    ];
    out += zeilen.join(' ;\n') + ' .\n\n';
  }
  return out;
}

export function chainTtl(D: FmtData): string {
  const NS = D.NS;
  const schemeIri = (id: string) => `<${NS}vocab/${id}/>`;
  const conceptIri = (scheme: string, code: string) => `<${NS}vocab/${scheme}/${code}>`;

  let out =
    prefixes(NS) +
    `\n${schemeIri('funktionskette')} a skos:ConceptScheme ;\n` +
    `  dct:title "Funktionskette"@de ;\n` +
    `  dct:description "Zieltypen mit geordneten Lernfunktionen und Zielzuständen (nach Oser & Baeriswyl)."@de ;\n` +
    namensraum(`${NS}vocab/funktionskette/`) +
    `  dct:creator ${lit(D.creator)} ;\n` +
    `  dct:license <${D.license}> ;\n` +
    `  owl:versionInfo ${lit(D.VERSION)} ;\n` +
    `  skos:hasTopConcept ${D.ketten.map((k) => conceptIri('funktionskette', k.id)).join(', ')} .\n\n`;

  D.ketten.forEach((k) => {
    const matchLines = MATCHES.flatMap((m) => {
      const vals = k[m];
      if (!vals) return [];
      return (Array.isArray(vals) ? vals : [vals]).map((iri) => `  skos:${m} <${iri}> ;\n`);
    }).join('');
    out +=
      `${conceptIri('funktionskette', k.id)} a skos:Concept ;\n` +
      `  skos:prefLabel ${lit(k.label)}@de ;\n` +
      `  skos:notation ${lit(k.id)} ;\n` +
      `  skos:inScheme ${schemeIri('funktionskette')} ;\n` +
      `  skos:topConceptOf ${schemeIri('funktionskette')} ;\n` +
      matchLines +
      `  skos:narrower ${k.schritte.map((s) => conceptIri('funktionskette', s.id)).join(', ')} .\n\n`;

    k.schritte.forEach((s, i) => {
      out +=
        `${conceptIri('funktionskette', s.id)} a skos:Concept ;\n` +
        `  skos:prefLabel ${lit(s.label)}@de ;\n` +
        `  skos:notation ${lit(s.id)} ;\n` +
        `  skos:inScheme ${schemeIri('funktionskette')} ;\n` +
        `  skos:broader ${conceptIri('funktionskette', k.id)} ;\n` +
        `  fmt:position ${i + 1} ;\n` +
        s.funktion.map((f) => `  fmt:lernfunktion ${conceptIri('lernfunktion', f)} ;\n`).join('') +
        `  fmt:zielzustand ${conceptIri('lernzustand', s.ziel)} .\n\n`;
    });
  });
  return out;
}

export function ontologyTtl(D: FmtData): string {
  const NS = D.NS;
  const classes: Array<[string, string]> = [
    ['Baustein', 'Benannte Methode auf Beschreibungsstufe Muster, mit Facettenprofil und typisierter Schnittstelle'],
    ['Slot', 'Benannte Stelle in einem Baustein, die ein Baustein kleinerer Reichweite füllt'],
    ['Kernkomponente', 'Unverzichtbarer Bestandteil eines Bausteins'],
    ['Evidenzaussage', 'Befund mit Evidenzgrad und Quelle'],
    ['Quelle', 'Quellenangabe eines Bausteins (freie Quelle oder Fachliteratur)'],
    ['Steuerungsprofil', 'Steuerungsträger je Steuerungsdimension'],
    ['Eignungsgrund', 'Begründung einer Eignungsaussage je Merkmal (Bildungsstufe, Vorwissen, Fachbereich) mit Grundlage und Quelle'],
    ['Arrangement', 'Komposition von Bausteinen für ein Lehr-Lern-Setting'],
    ['Kontext', 'Rahmenbedingungen eines Arrangements'],
    ['Knoten', 'Element im Ablaufbaum eines Arrangements'],
    ['Belegung', 'Füllung eines Slots mit einem Knoten']
  ];
  const nodeTypes: Array<[string, string]> = [
    ['Einsatz', 'Verwendung eines Bausteins'],
    ['Sequenz', 'Geordnete Folge'],
    ['Parallel', 'Hauptablauf mit Begleitsträngen'],
    ['Wiederkehr', 'Verteilt wiederkehrender Baustein'],
    ['Alternative', 'Adaptive Verzweigung'],
    ['Verweis', 'Einbindung eines Arrangements']
  ];

  let out =
    prefixes(NS) +
    '@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .\n' +
    '@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .\n' +
    `\n<${NS}ns#> a owl:Ontology ;\n` +
    `  dct:title "Facettierte Methodentaxonomie (FMT)"@de ;\n` +
    `  dct:creator ${lit(D.creator)} ;\n` +
    `  dct:license <${D.license}> ;\n` +
    `  owl:versionInfo ${lit(D.VERSION)} .\n\n`;

  classes.forEach(([c, d]) => {
    out += `fmt:${c} a rdfs:Class ;\n  rdfs:label ${lit(c)}@de ;\n  rdfs:comment ${lit(d)}@de .\n\n`;
  });
  nodeTypes.forEach(([c, d]) => {
    out += `fmt:${c} a rdfs:Class ;\n  rdfs:subClassOf fmt:Knoten ;\n  rdfs:label ${lit(c)}@de ;\n  rdfs:comment ${lit(d)}@de .\n\n`;
  });
  // W-field and kind of statement each property belongs to (data/vocab.json, merkmale).
  const wfeld = (p: string) => {
    const m = D.merkmale.find((x) => x.feld === p);
    return m ? ` ;\n  fmt:wfeld ${lit(m.wfeld)} ;\n  fmt:aussageart ${lit(m.art)}` : '';
  };
  out += `fmt:wfeld a rdf:Property ;\n  rdfs:label ${lit('W-Feld')}@de ;\n  rdfs:range xsd:string ;\n  rdfs:comment ${lit('W-Feld der Methodenbeschreibung: ' + D.wfelder.map((w) => w.id).join(', '))}@de .\n\n`;
  out += `fmt:aussageart a rdf:Property ;\n  rdfs:label ${lit('Aussageart')}@de ;\n  rdfs:range xsd:string ;\n  rdfs:comment ${lit('Art der Aussage über die Methode: ' + D.arten.map((a) => a.id).join(', '))}@de .\n\n`;
  VOCAB_PROPS.forEach(([p, s]) => {
    out += `fmt:${p} a rdf:Property ;\n  rdfs:label ${lit(p)}@de ;\n  rdfs:range skos:Concept ;\n  rdfs:comment ${lit('Werte aus ' + NS + 'vocab/' + s + '/')}@de${wfeld(p)} .\n\n`;
  });
  // Numbers, flags and notes of the Einsatzprofil and the description.
  const literalProps: Array<[string, string]> = [
    ['dauerMin', 'xsd:integer'],
    ['dauerMax', 'xsd:integer'],
    ['gruppeMin', 'xsd:integer'],
    ['gruppeMax', 'xsd:integer'],
    ['teamMin', 'xsd:integer'],
    ['teamMax', 'xsd:integer'],
    ['vorbereitungMin', 'xsd:integer'],
    ['termineMin', 'xsd:integer'],
    ['internet', 'xsd:boolean'],
    ['ki', 'xsd:boolean'],
    ['mindestKlasse', 'xsd:integer'],
    ['schulgepraegt', 'xsd:boolean'],
    ['raumhinweis', 'xsd:string'],
    ['betreuungshinweis', 'xsd:string']
  ];
  literalProps.forEach(([p, t]) => {
    // gruppeMax null (keine Obergrenze) ergibt im JSON-LD keine Aussage; der Kommentar sagt das.
    const kommentar = p === 'gruppeMax' ? ` ;\n  rdfs:comment ${lit('Obergrenze der Gruppengröße; fehlt sie (null), gibt es keine Obergrenze')}@de` : '';
    out += `fmt:${p} a rdf:Property ;\n  rdfs:domain fmt:Baustein ;\n  rdfs:range ${t}${kommentar}${wfeld(p)} .\n\n`;
  });
  STEUERUNG_DIMS.forEach((d) => {
    out += `fmt:steuerung_${d} a rdf:Property ;\n  rdfs:domain fmt:Steuerungsprofil ;\n  rdfs:range skos:Concept ;\n  rdfs:label ${lit('Steuerung ' + d)}@de .\n\n`;
  });
  const objProps: Array<[string, string, string]> = [
    ['slot', 'Baustein', 'Slot'],
    ['kernkomponente', 'Baustein', 'Kernkomponente'],
    ['evidenz', 'Baustein', 'Evidenzaussage'],
    ['steuerung', 'Baustein', 'Steuerungsprofil'],
    ['eignungsgrund', 'Baustein', 'Eignungsgrund'],
    ['kontext', 'Arrangement', 'Kontext'],
    ['ablauf', 'Arrangement', 'Knoten'],
    ['baustein', 'Knoten', 'Baustein'],
    ['belegung', 'Einsatz', 'Belegung'],
    ['inhalt', 'Belegung', 'Knoten'],
    ['teile', 'Sequenz', 'rdf:List'],
    ['haupt', 'Parallel', 'Knoten'],
    ['begleitend', 'Parallel', 'Knoten'],
    ['optionen', 'Alternative', 'Knoten'],
    ['arrangement', 'Verweis', 'Arrangement']
  ];
  objProps.forEach(([p, dom, rng]) => {
    out += `fmt:${p} a rdf:Property ;\n  rdfs:domain fmt:${dom} ;\n  rdfs:range ${rng.includes(':') ? rng : 'fmt:' + rng} .\n\n`;
  });
  out += `fmt:status a rdf:Property ;\n  rdfs:domain fmt:Baustein ;\n  rdfs:range xsd:string .\n\n`;
  out += `fmt:quelltyp a rdf:Property ;\n  rdfs:domain fmt:Quelle ;\n  rdfs:range skos:Concept .\n\n`;
  out += `fmt:evidenzBezug a rdf:Property ;\n  rdfs:label ${lit('Evidenzbezug')}@de ;\n  rdfs:domain fmt:Evidenzaussage ;\n  rdfs:range skos:Concept ;\n  rdfs:comment ${lit('Worauf sich der Befund bezieht: methode, prinzip, programm')}@de .\n\n`;
  return out;
}

export function buildContext(D: FmtData) {
  const NS = D.NS;
  /** Eigenschaft, deren Kennungen Begriffe des Vokabulars `schema` sind; `ausVokabular` für mehrere Werte. */
  const einVokabular = (prop: string, schema = prop) => ({
    '@id': `fmt:${prop}`,
    '@type': '@vocab',
    '@context': { '@vocab': `${NS}vocab/${schema}/` }
  });
  const ausVokabular = (prop: string, schema = prop) => ({ ...einVokabular(prop, schema), '@container': '@set' });
  const ctx: Record<string, unknown> = {
    '@version': 1.1,
    '@vocab': NS + 'ns#',
    dct: 'http://purl.org/dc/terms/',
    fmt: NS + 'ns#',
    skos: 'http://www.w3.org/2004/02/skos/core#',
    schema: 'https://schema.org/',
    xsd: 'http://www.w3.org/2001/XMLSchema#',
    typ: '@type',
    name: 'schema:name',
    kurzbeschreibung: 'schema:description',
    status: 'fmt:status',
    creator: 'dct:creator',
    license: { '@id': 'dct:license', '@type': '@id' },
    quellen: { '@id': 'dct:source', '@container': '@set' },
    titel: 'dct:title',
    url: { '@id': 'schema:url', '@type': '@id' },
    quelltyp: einVokabular('quelltyp'),
    lizenz: 'dct:license',
    hinweis: 'fmt:hinweis',
    geltung: 'fmt:geltung',
    umstritten: 'fmt:umstritten',
    evidenzBezug: einVokabular('evidenzBezug', 'evidenzbezug'),
    alternativname: { '@id': 'skos:altLabel', '@container': '@set' },
    problem: 'fmt:problem',
    raumhinweis: 'fmt:raumhinweis',
    betreuungshinweis: 'fmt:betreuungshinweis',
    durchfuehrung: { '@id': 'fmt:durchfuehrung', '@container': '@list' },
    material: { '@id': 'fmt:material', '@container': '@set' },
    variante: { '@id': 'fmt:variante', '@container': '@set' },
    kategorie: { '@id': 'dct:subject', '@type': '@id', '@container': '@set' },
    gruppeMin: { '@id': 'fmt:gruppeMin', '@type': 'xsd:integer' },
    gruppeMax: { '@id': 'fmt:gruppeMax', '@type': 'xsd:integer' },
    vorbereitungMin: { '@id': 'fmt:vorbereitungMin', '@type': 'xsd:integer' },
    termineMin: { '@id': 'fmt:termineMin', '@type': 'xsd:integer' },
    internet: { '@id': 'fmt:internet', '@type': 'xsd:boolean' },
    teamMin: { '@id': 'fmt:teamMin', '@type': 'xsd:integer' },
    teamMax: { '@id': 'fmt:teamMax', '@type': 'xsd:integer' },
    komposit: { '@id': 'fmt:komposit', '@type': 'xsd:boolean' },
    spezialisiert: { '@id': 'fmt:spezialisiert', '@type': 'xsd:boolean' },
    mindestKlasse: { '@id': 'fmt:mindestKlasse', '@type': 'xsd:integer' },
    schulgepraegt: { '@id': 'fmt:schulgepraegt', '@type': 'xsd:boolean' },
    lernzielniveau: ausVokabular('lernzielniveau'),
    dqr: ausVokabular('dqr'),
    kennung: 'fmt:kennung',
    befund: 'fmt:befund',
    quelle: 'fmt:quelle',
    stufe: 'fmt:stufe',
    fach: 'fmt:fach',
    kriterium: 'fmt:kriterium',
    kettenschritt: 'fmt:kettenschritt',
    slotKennung: 'fmt:slotKennung',
    dauerMin: { '@id': 'fmt:dauerMin', '@type': 'xsd:integer' },
    dauerMax: { '@id': 'fmt:dauerMax', '@type': 'xsd:integer' },
    anzahl: { '@id': 'fmt:anzahl', '@type': 'xsd:integer' },
    zeitbudgetMin: { '@id': 'fmt:zeitbudgetMin', '@type': 'xsd:integer' },
    pflicht: { '@id': 'fmt:pflicht', '@type': 'xsd:boolean' },
    nachKernphase: { '@id': 'fmt:nachKernphase', '@type': 'xsd:boolean' },
    abstand: { '@id': 'fmt:abstand', '@type': 'xsd:duration' },
    ausserhalbBudget: { '@id': 'fmt:ausserhalbBudget', '@type': 'xsd:boolean' },
    qualitaetsrisiko: { '@id': 'fmt:qualitaetsrisiko', '@container': '@set' },
    weggelassen: { '@id': 'fmt:weggelassen', '@container': '@set' },
    kernkomponente: { '@id': 'fmt:kernkomponente', '@container': '@set' },
    slot: { '@id': 'fmt:slot', '@container': '@set' },
    evidenz: { '@id': 'fmt:evidenz', '@container': '@set' },
    kontext: { '@id': 'fmt:kontext' },
    ablauf: { '@id': 'fmt:ablauf' },
    haupt: { '@id': 'fmt:haupt' },
    inhalt: { '@id': 'fmt:inhalt' },
    teile: { '@id': 'fmt:teile', '@container': '@list' },
    begleitend: { '@id': 'fmt:begleitend', '@container': '@set' },
    optionen: { '@id': 'fmt:optionen', '@container': '@set' },
    belegung: { '@id': 'fmt:belegung', '@container': '@set' },
    arrangement: { '@id': 'fmt:arrangement', '@type': '@id' },
    baustein: { '@id': 'fmt:baustein', '@type': '@vocab', '@context': { '@vocab': NS + 'baustein/' } },
    handlung: ausVokabular('handlung', 'actions'),
    handlungNeben: ausVokabular('handlungNeben', 'actions'),
    aufgabentyp: ausVokabular('aufgabentyp'),
    schrittklasse: einVokabular('schrittklasse'),
    // Reasons of the Eignung statements: the inner keys name the statement, not the vocabulary of the same name.
    eignungsgrund: {
      '@id': 'fmt:eignungsgrund',
      '@context': Object.fromEntries(
        ['stufe', 'stufeElementar', 'vorwissen', 'fachbereich'].map((art) => [
          art,
          { '@id': `fmt:eignungsgrund_${art}`, '@context': { text: 'fmt:grundText', grundlage: einVokabular('grundlage'), quelle: 'fmt:quelle' } }
        ])
      )
    },
    steuerung: {
      '@id': 'fmt:steuerung',
      '@context': Object.fromEntries(
        STEUERUNG_DIMS.map((d) => [
          d,
          { '@id': `fmt:steuerung_${d}`, '@type': '@vocab', '@context': { '@vocab': `${NS}vocab/steuerungstraeger/` } }
        ])
      )
    }
  };
  VOCAB_PROPS.forEach(([p, s, multi]) => {
    ctx[p] = Object.assign(
      { '@id': `fmt:${p}`, '@type': '@vocab', '@context': { '@vocab': `${NS}vocab/${s}/` } },
      multi ? { '@container': '@set' } : {}
    );
  });
  return { '@context': ctx };
}

export function exportBaustein(D: FmtData, b: Baustein, withContext = true): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (withContext) out['@context'] = D.NS + 'context.jsonld';
  out['@id'] = D.NS + 'baustein/' + b.kennung;
  out.typ = 'Baustein';
  out.beschreibungsstufe = 's2';
  out.creator = D.creator;
  out.license = D.license;
  for (const [key, val] of Object.entries(b)) {
    if (key === 'plot' || key === 'ki' || key === 'piktogramm') continue;
    if (key === 'slot' && Array.isArray(val)) out.slot = val.map((s) => Object.assign({ typ: 'Slot' }, s));
    else if (key === 'kernkomponente' && Array.isArray(val))
      out.kernkomponente = val.map((x) => Object.assign({ typ: 'Kernkomponente' }, x));
    else if (key === 'evidenz' && Array.isArray(val))
      out.evidenz = val.map((x) => Object.assign({ typ: 'Evidenzaussage' }, x));
    else if (key === 'quellen' && Array.isArray(val))
      out.quellen = val.map((x) => Object.assign({ typ: 'Quelle' }, x));
    else if (key === 'steuerung' && val && typeof val === 'object')
      out.steuerung = Object.assign({ typ: 'Steuerungsprofil' }, val);
    else out[key] = val;
  }
  return out;
}

export function exportArrangement(D: FmtData, a: Arrangement): Record<string, unknown> {
  return { '@context': D.NS + 'context.jsonld', creator: D.creator, license: D.license, ...a };
}

export function buildSchema(D: FmtData) {
  const defs: Record<string, unknown> = {};
  D.schemes.forEach((s) => {
    defs['code_' + s.id] = { enum: allValues(s).map((w) => w.id) };
  });
  defs.code_funktionskette = { enum: D.ketten.map((k) => k.id) };
  defs.code_kettenschritt = { enum: D.ketten.flatMap((k) => k.schritte.map((s) => s.id)) };
  defs.code_baustein = { enum: D.bausteine.map((b) => b.kennung) };

  const arr = (ref: string) => ({ type: 'array', items: { $ref: '#/$defs/' + ref }, uniqueItems: true });
  const vocabProp: Record<string, unknown> = {};
  VOCAB_PROPS.forEach(([p, s, multi]) => {
    vocabProp[p] = multi ? arr('code_' + s) : { $ref: '#/$defs/code_' + s };
  });
  const ld = { '@context': {}, '@id': { type: 'string', format: 'uri' }, creator: { type: 'string' }, license: { type: 'string', format: 'uri' } };

  defs.Baustein = {
    type: 'object',
    additionalProperties: false,
    required: [
      'kennung',
      'name',
      'kurzbeschreibung',
      'status',
      'ansatz',
      'fachbereich',
      'quellen',
      'reichweite',
      'lernfunktion',
      'engagement',
      'anleitung',
      'interaktion',
      'raumzeit',
      'vorbedingung',
      'nachbedingung',
      'kernkomponente',
      'dauerMin',
      'dauerMax'
    ],
    properties: Object.assign({}, ld, {
      typ: { const: 'Baustein' },
      kennung: { type: 'string', pattern: '^[a-z0-9-]+$' },
      name: { type: 'string' },
      kurzbeschreibung: { type: 'string', minLength: 10 },
      status: { enum: ['kuratiert', 'entwurf'] },
      ansatz: Object.assign({ minItems: 1 }, vocabProp.ansatz),
      fachbereich: Object.assign({ minItems: 1 }, vocabProp.fachbereich),
      fachbereichUngeeignet: vocabProp.fachbereichUngeeignet,
      faecher: {
        type: 'array',
        items: { type: 'string', pattern: '^[a-z0-9]+$' },
        minItems: 1,
        uniqueItems: true,
        description: 'OEH-Schulfächer (Kennungen aus data/crosswalk/oeh-faecher.json), an die die Methode innerhalb ihrer Fachbereiche gebunden ist'
      },
      raumbedarf: Object.assign({ minItems: 1 }, vocabProp.raumbedarf),
      fachausstattungArt: vocabProp.fachausstattungArt,
      schriftbedarf: Object.assign({ minItems: 1 }, vocabProp.schriftbedarf),
      termineMin: { type: 'integer', minimum: 2 },
      quellen: {
        type: 'array',
        minItems: 1,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['titel', 'quelltyp'],
          properties: {
            typ: { const: 'Quelle' },
            titel: { type: 'string', minLength: 2 },
            url: { type: 'string', format: 'uri' },
            quelltyp: { enum: ['wikipedia', 'oer', 'fachliteratur', 'institution'] },
            lizenz: { type: 'string' }
          }
        }
      },
      alternativname: { type: 'array', items: { type: 'string' }, uniqueItems: true },
      komposit: { type: 'boolean' },
      spezialisiert: { type: 'boolean' },
      lernzielniveau: { type: 'array', items: { $ref: '#/$defs/code_lernzielniveau' }, uniqueItems: true },
      dqr: { type: 'array', items: { $ref: '#/$defs/code_dqr' }, uniqueItems: true },
      problem: { type: 'string' },
      raumhinweis: { type: 'string' },
      betreuungshinweis: { type: 'string' },
      durchfuehrung: { type: 'array', items: { type: 'string' }, minItems: 2 },
      material: { type: 'array', items: { type: 'string' } },
      variante: { type: 'array', items: { type: 'string' } },
      kategorie: { type: 'array', items: { type: 'string', format: 'uri' }, uniqueItems: true },
      technik: vocabProp.technik,
      internet: { type: 'boolean' },
      teamMin: { type: 'integer', minimum: 1 },
      teamMax: { type: 'integer', minimum: 1 },
      gruppeMin: { type: 'integer', minimum: 1 },
      gruppeMax: { type: ['integer', 'null'], minimum: 1, description: 'null: keine Obergrenze der Gruppengröße' },
      vorbereitungMin: { type: 'integer', minimum: 0 },
      ungeeignetBeiStufe: vocabProp.ungeeignetBeiStufe,
      ungeeignetBeiVorwissen: vocabProp.ungeeignetBeiVorwissen,
      eintragsart: vocabProp.eintragsart,
      einsatzposition: vocabProp.einsatzposition,
      exposition: vocabProp.exposition,
      familie: vocabProp.familie,
      anlass: vocabProp.anlass,
      anlassUnpassend: vocabProp.anlassUnpassend,
      kanal: vocabProp.kanal,
      geraetearbeit: vocabProp.geraetearbeit,
      mindestKlasse: { type: 'integer', minimum: 1, maximum: 13 },
      schulgepraegt: { type: 'boolean' },
      eignungsgrund: {
        type: 'object',
        additionalProperties: false,
        properties: Object.fromEntries(
          ['stufe', 'stufeElementar', 'vorwissen', 'fachbereich'].map((art) => [
            art,
            {
              type: 'object',
              additionalProperties: false,
              required: ['text', 'grundlage'],
              properties: { text: { type: 'string', minLength: 10 }, grundlage: { enum: ['E', 'S', 'A'] }, quelle: { type: 'string' } }
            }
          ])
        )
      },
      beschreibungsstufe: vocabProp.beschreibungsstufe,
      reichweite: vocabProp.reichweite,
      lernfunktion: Object.assign({ minItems: 1 }, vocabProp.lernfunktion),
      // Schrittpassung (Entwurf, data/entwurf/schrittpassung.json): core and side learning actions, task types, kind.
      handlung: { type: 'array', uniqueItems: true, items: { type: 'string', pattern: '^act\\.[a-z_]+$' } },
      handlungNeben: { type: 'array', uniqueItems: true, items: { type: 'string', pattern: '^act\\.[a-z_]+$' } },
      aufgabentyp: { type: 'array', uniqueItems: true, items: { enum: ['konfrontation', 'erarbeitung', 'vertiefung', 'uebung', 'transfer', 'reflexion'] } },
      schrittklasse: { enum: ['methode', 'grossform', 'sozialform', 'werkzeug', 'hilfe'] },
      engagement: vocabProp.engagement,
      weltbezug: vocabProp.weltbezug,
      anleitung: Object.assign({ minItems: 1 }, vocabProp.anleitung),
      steuerung: {
        type: 'object',
        additionalProperties: false,
        properties: Object.assign(
          { typ: { const: 'Steuerungsprofil' } },
          Object.fromEntries(STEUERUNG_DIMS.map((d) => [d, { $ref: '#/$defs/code_steuerungstraeger' }]))
        )
      },
      adaptivitaet: vocabProp.adaptivitaet,
      feedback: vocabProp.feedback,
      interaktion: vocabProp.interaktion,
      repraesentation: vocabProp.repraesentation,
      raumzeit: vocabProp.raumzeit,
      rolle: vocabProp.rolle,
      aufgabe: vocabProp.aufgabe,
      sequenz: vocabProp.sequenz,
      vorbedingung: vocabProp.vorbedingung,
      nachbedingung: vocabProp.nachbedingung,
      kernkomponente: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['kennung', 'name'],
          properties: { typ: { const: 'Kernkomponente' }, kennung: { type: 'string' }, name: { type: 'string' } }
        }
      },
      slot: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['kennung', 'name', 'lernfunktion', 'reichweite', 'pflicht'],
          properties: {
            typ: { const: 'Slot' },
            kennung: { type: 'string' },
            name: { type: 'string' },
            lernfunktion: vocabProp.lernfunktion,
            reichweite: vocabProp.reichweite,
            pflicht: { type: 'boolean' },
            nachKernphase: { type: 'boolean' }
          }
        }
      },
      dauerMin: { type: 'integer', minimum: 0 },
      dauerMax: { type: 'integer', minimum: 0 },
      hinweis: { type: 'string' },
      qualitaetsrisiko: { type: 'array', items: { type: 'string' } },
      evidenz: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['grad', 'befund', 'quelle'],
          properties: {
            typ: { const: 'Evidenzaussage' },
            grad: vocabProp.grad,
            befund: { type: 'string' },
            quelle: { type: 'string' },
            geltung: { type: 'string' },
            umstritten: { type: 'string' },
            evidenzBezug: { enum: ['methode', 'prinzip', 'programm'] }
          }
        }
      }
    })
  };

  const knoten = { $ref: '#/$defs/Knoten' };
  const node = (typ: string, required: string[], props: Record<string, unknown>) => ({
    type: 'object',
    additionalProperties: false,
    required: ['typ', ...required],
    properties: Object.assign({ typ: { const: typ }, kettenschritt: { $ref: '#/$defs/code_kettenschritt' } }, props)
  });

  defs.Knoten = {
    oneOf: [
      node('Einsatz', ['baustein'], {
        baustein: { $ref: '#/$defs/code_baustein' },
        dauerMin: { type: 'integer', minimum: 0 },
        weggelassen: { type: 'array', items: { type: 'string' } },
        belegung: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['slotKennung', 'inhalt'],
            properties: { slotKennung: { type: 'string' }, inhalt: knoten }
          }
        }
      }),
      node('Sequenz', ['teile'], { teile: { type: 'array', items: knoten, minItems: 1 } }),
      node('Parallel', ['haupt', 'begleitend'], { haupt: knoten, begleitend: { type: 'array', items: knoten, minItems: 1 } }),
      node('Wiederkehr', ['baustein', 'anzahl'], {
        baustein: { $ref: '#/$defs/code_baustein' },
        anzahl: { type: 'integer', minimum: 1 },
        abstand: { type: 'string', pattern: '^P' },
        dauerMin: { type: 'integer', minimum: 0 },
        ausserhalbBudget: { type: 'boolean' }
      }),
      node('Alternative', ['optionen'], {
        kriterium: { type: 'string' },
        optionen: { type: 'array', items: knoten, minItems: 2 }
      }),
      node('Verweis', ['arrangement'], { arrangement: { type: 'string', format: 'uri' } })
    ]
  };

  defs.Arrangement = {
    type: 'object',
    additionalProperties: false,
    required: ['typ', 'name', 'reichweite', 'ablauf'],
    properties: Object.assign({}, ld, {
      typ: { const: 'Arrangement' },
      name: { type: 'string' },
      reichweite: vocabProp.reichweite,
      zieltyp: { $ref: '#/$defs/code_funktionskette' },
      kontext: {
        type: 'object',
        additionalProperties: false,
        properties: {
          stufe: { type: 'string' },
          bildungsstufe: vocabProp.bildungsstufe,
          fach: { type: 'string' },
          vorwissen: vocabProp.vorwissen,
          zeitbudgetMin: { type: 'integer', minimum: 0 },
          vorhanden: vocabProp.vorhanden
        }
      },
      ablauf: knoten
    })
  };

  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: D.NS + 'fmt.schema.json',
    title: 'FMT Baustein oder Arrangement',
    oneOf: [{ $ref: '#/$defs/Baustein' }, { $ref: '#/$defs/Arrangement' }],
    $defs: defs
  };
}

function resolveOehLabels(dataDir: string, D: FmtData): Record<string, string> {
  interface OehConcept {
    id: string;
    prefLabel: { de: string };
    narrower?: OehConcept[];
  }
  const vocab = JSON.parse(
    fs.readFileSync(path.join(dataDir, 'crosswalk', 'oeh-didacticPlanningTools.json'), 'utf8')
  ) as { id: string; hasTopConcept: OehConcept[] };

  const all = new Map<string, string>();
  const walk = (c: OehConcept) => {
    all.set(c.id, c.prefLabel.de);
    (c.narrower || []).forEach(walk);
  };
  vocab.hasTopConcept.forEach(walk);

  const used = new Set<string>();
  const take = (x?: string | string[]) => {
    if (!x) return;
    (Array.isArray(x) ? x : [x]).filter((iri) => iri.startsWith(vocab.id)).forEach((iri) => used.add(iri));
  };
  D.schemes.forEach((s) => allValues(s).forEach((w) => MATCHES.forEach((m) => take(w[m]))));
  D.ketten.forEach((k) => MATCHES.forEach((m) => take(k[m])));
  D.bausteine.forEach((b) => take(b.kategorie));

  const missing = [...used].filter((iri) => !all.has(iri));
  if (missing.length) throw new Error('Unbekannte OEH-Konzepte: ' + missing.join(', '));
  return Object.fromEntries([...used].sort().map((iri) => [iri, all.get(iri)!]));
}

export function buildAllArtefacts(rootDir: string) {
  const dataDir = path.join(rootDir, 'data');
  const distDir = path.join(rootDir, 'dist-data');
  const D = loadFmtData(dataDir);
  const oeh = resolveOehLabels(dataDir, D);

  fs.rmSync(distDir, { recursive: true, force: true });
  const write = (rel: string, content: string) => {
    const p = path.join(distDir, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content, 'utf8');
  };

  D.schemes.forEach((s) => write(`vocabs/${s.id}.ttl`, schemeTtl(D, s)));
  write('vocabs/funktionskette.ttl', chainTtl(D));
  const F4 = loadFmt4Data(dataDir);
  const fmt4Vokabulare = fmt4VokabularDateien(D, F4);
  fmt4Vokabulare.forEach((ttl, datei) => write(`vocabs/${datei}.ttl`, ttl));
  if (D.materialEntwurf) {
    const meta = D.materialEntwurf.vokabulare;
    meta.vokabulare.forEach((v) => write(`vocabs/entwurf/${v.id}.ttl`, materialVokabularTtl(v, meta)));
  }
  write('ontologie.ttl', ontologyTtl(D));
  write('context.jsonld', json(buildContext(D)));
  write('fmt.schema.json', json(buildSchema(D)));
  write('anfrage.schema.json', json(createMatcher(D, createValidator(D)).schema()));

  D.bausteine.forEach((b) => write(`bausteine/${b.kennung}.jsonld`, json(exportBaustein(D, b))));
  write(
    'bausteine/katalog.jsonld',
    json({
      '@context': D.NS + 'context.jsonld',
      creator: D.creator,
      license: D.license,
      '@graph': D.bausteine.map((b) => exportBaustein(D, b, false))
    })
  );
  D.beispiele.forEach((a) => {
    const id = (a['@id'] || a.name).split('/').pop()!;
    write(`beispiele/${id}.jsonld`, json(exportArrangement(D, a)));
  });

  const skosDateien = [
    ...D.schemes.map((s) => s.id),
    'funktionskette',
    ...fmt4Vokabulare.keys(),
    ...(D.materialEntwurf?.vokabulare.vokabulare ?? []).map((v) => `entwurf/${v.id}`)
  ].sort();
  const hashPayload = JSON.stringify({
    version: D.VERSION,
    schemes: D.schemes,
    facetten: D.facetten,
    wfelder: D.wfelder,
    arten: D.arten,
    merkmale: D.merkmale,
    ketten: D.ketten,
    kettenmodell: D.kettenmodell,
    methodenmodell: D.methodenmodell,
    kettenwerte: D.kettenwerte,
    ansatzwerte: D.ansatzwerte,
    ansatzfamilien: D.ansatzfamilien,
    methodenwerte: D.methodenwerte,
    phasenteil: D.phasenteil,
    phasenteilSf: D.phasenteilSf,
    elementwahl: D.elementwahl,
    regeln: D.regeln,
    teilgruppen: D.teilgruppen,
    planungsprofile: D.planungsprofile,
    bausteine: D.bausteine,
    beispiele: D.beispiele,
    oeh,
    faecher: D.faecher,
    weiterleitungen: D.weiterleitungen,
    wloMaterialrollen: D.wloMaterialrollen,
    materialEntwurf: D.materialEntwurf,
    qualitaetEntwurf: D.qualitaetEntwurf,
    schrittTexte: D.schrittTexte,
    skosDateien
  });
  const versionHash = crypto.createHash('sha256').update(hashPayload).digest('hex');

  const bundle: CatalogBundle = {
    version: D.VERSION,
    versionHash,
    builtAt: new Date().toISOString(),
    NS: D.NS,
    creator: D.creator,
    license: D.license,
    licenseName: D.licenseName || 'CC BY 4.0',
    repository: D.repository || 'https://github.com/janschachtschabel/Facettierte-Methodentaxonomie',
    schemes: D.schemes,
    facetten: D.facetten,
    wfelder: D.wfelder,
    arten: D.arten,
    merkmale: D.merkmale,
    ketten: D.ketten,
    kettenmodell: D.kettenmodell,
    methodenmodell: D.methodenmodell,
    kettenwerte: D.kettenwerte,
    ansatzwerte: D.ansatzwerte,
    ansatzfamilien: D.ansatzfamilien,
    methodenwerte: D.methodenwerte,
    phasenteil: D.phasenteil,
    phasenteilSf: D.phasenteilSf,
    elementwahl: D.elementwahl,
    regeln: D.regeln,
    teilgruppen: D.teilgruppen,
    planungsprofile: D.planungsprofile,
    bausteine: D.bausteine,
    beispiele: D.beispiele,
    oeh,
    rules: FMT_RULES,
    faecher: D.faecher,
    weiterleitungen: D.weiterleitungen,
    wloMaterialrollen: D.wloMaterialrollen,
    materialEntwurf: D.materialEntwurf,
    qualitaetEntwurf: D.qualitaetEntwurf,
    schrittTexte: D.schrittTexte,
    skosDateien
  };
  write('catalog.bundle.json', json(bundle));
  // Engine-Daten der FMT-3-Schicht für den Server: das Laufzeitabbild bringt nur dist-data mit, nicht data/.
  write('suchkern.data.json', JSON.stringify(loadSuchkernData(dataDir)));
  // FMT 4.1 (data/fmt4: Facettenregister, Anfragevertrag, Profile, Vokabulare) für den Server, ebenso nur aus dist-data.
  write('fmt4.data.json', JSON.stringify(F4));
  // Ablaufmuster und Ansatzregister (Seite „Ablaufmuster und Ansätze“, GET /api/ablaufmuster, MCP fmt://sequence-patterns).
  write('muster.data.json', JSON.stringify(ladeMusterRegister(dataDir)));
  // Merkmale der Elemente (GET /api/elementmerkmale, MCP, Infoseiten): eigene Datei, weil sie das Katalogbündel der Web-App stark vergrößern würde.
  const elementmerkmale = path.join(dataDir, 'elementmerkmale.json');
  if (fs.existsSync(elementmerkmale)) write('elementmerkmale.data.json', JSON.stringify(JSON.parse(fs.readFileSync(elementmerkmale, 'utf8'))));
  // Auszug der Einflussmessung (scripts/einfluss/auszug.mjs) für die Systematik-Seite (GET /api/systematik/merkmale).
  const einfluss = path.join(dataDir, 'einfluss-auszug.json');
  if (fs.existsSync(einfluss)) write('einfluss.data.json', JSON.stringify(JSON.parse(fs.readFileSync(einfluss, 'utf8'))));
  // Crosswalk vocabularies with labels, altLabels and definitions for the server's text model index (FMT_EMBEDDING_CROSSWALKS).
  write('crosswalk/oeh-didacticPlanningTools.json', fs.readFileSync(path.join(dataDir, 'crosswalk', 'oeh-didacticPlanningTools.json'), 'utf8'));
  return { version: D.VERSION, versionHash, blocks: D.bausteine.length, schemes: D.schemes.length + 1 + fmt4Vokabulare.size };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
  const res = buildAllArtefacts(rootDir);
  console.log(`Built dist-data/ (v${res.version}, ${res.blocks} blocks, ${res.schemes} SKOS schemes, hash ${res.versionHash.slice(0, 12)})`);
}
