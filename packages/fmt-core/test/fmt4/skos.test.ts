/**
 * FMT 4.1 – SKOS für alle Vokabulare: `build:data` schreibt je Vokabular des Datenkerns eine Datei
 * `dist-data/vocabs/<datei>.ttl` mit allen Werten, Definitionen, altLabels und Verweisen.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { Parser, type Quad } from 'n3';
import { loadFmtData } from '../../src/load-data.js';
import { loadFmt4Data } from '../../src/fmt4/laden.js';
import { createBegriffsaufloesung, createMatcher, createValidator, fmt4 } from '../../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const F4 = loadFmt4Data(path.join(ROOT, 'data'));
const V = fmt4.createVokabulardienst(F4, createBegriffsaufloesung(D, createMatcher(D, createValidator(D))));
const VOCABS = path.join(ROOT, 'dist-data', 'vocabs');
const SKOS = 'http://www.w3.org/2004/02/skos/core#';
const MATCH = ['closeMatch', 'relatedMatch', 'broadMatch', 'exactMatch'].map((m) => SKOS + m);

describe('FMT 4.1 SKOS je Vokabular', () => {
  it('Dateinamen ohne / und :', () => {
    expect(fmt4.vokabularDatei('ansatz')).toBe('ansatz');
    expect(fmt4.vokabularDatei('agentenrolle/lehrkraftrolle')).toBe('agentenrolle__lehrkraftrolle');
    expect(fmt4.vokabularDatei('crosswalk:oeh-faecher')).toBe('crosswalk__oeh-faecher');
    expect(fmt4.vokabularDatei('typisierung:action_levels')).toBe('typisierung__action_levels');
  });

  it('Seiten der veröffentlichten Vokabulare: eigene, Teile einer Gruppe, Crosswalks', () => {
    const s = fmt4.VOKABULAR_SEITEN;
    expect(fmt4.vokabularSeite('bildungsstufe', 'elementar')).toBe(`${s}bildungsstufe/elementar`);
    expect(fmt4.vokabularSeite('typisierung__action_levels')).toBe(`${s}typisierung__action_levels/`);
    expect(fmt4.vokabularSeite('feedback__zeitpunkt', 'unmittelbar')).toBe(`${s}feedback/unmittelbar`);
    expect(fmt4.vokabularSeite('crosswalk__oeh-faecher')).toBeUndefined();
  });

  const ids = [
    ...new Set([
      ...V.uebersicht().facetten.flatMap((f) => (f.vokabular ? [f.vokabular] : [])),
      ...V.uebersicht().anfragefelder.flatMap((f) => (f.vokabular ? [f.vokabular] : [])),
      ...Object.keys(F4.vokabulare)
    ])
  ];

  it('deckt alle Vokabulare ab, auch die neuen Schemata', () => {
    expect(ids).toEqual(expect.arrayContaining(['actions', 'crosswalk:oeh-faecher', 'typisierung:instrument_purposes', 'ablaufmuster', 'situationssignal']));
  });

  it.each(ids)('%s: Datei mit allen Werten, Definitionen und Verweisen', (id) => {
    const datei = path.join(VOCABS, fmt4.vokabularDatei(id) + '.ttl');
    expect(fs.existsSync(datei), datei).toBe(true);
    const quads: Quad[] = new Parser().parse(fs.readFileSync(datei, 'utf8'));
    const schema = D.NS + 'vocab/' + fmt4.vokabularDatei(id) + '/';
    expect(quads.some((q) => q.subject.value === schema && q.object.value === SKOS + 'ConceptScheme')).toBe(true);
    const imSchema = new Set(quads.filter((q) => q.predicate.value === SKOS + 'inScheme' && q.object.value === schema).map((q) => q.subject.value));
    const vokabular = F4.vokabulare[id];
    for (const w of vokabular.werte) {
      const konzept = quads.find((q) => q.predicate.value === SKOS + 'notation' && q.object.value === w.code && imSchema.has(q.subject.value))?.subject.value;
      expect(konzept, `${id}: ${w.code}`).toBeTruthy();
      const von = quads.filter((q) => q.subject.value === konzept);
      if (w.definition) expect(von.some((q) => q.predicate.value === SKOS + 'definition'), `${id}: ${w.code} Definition`).toBe(true);
      for (const a of w.altLabels) expect(von.some((q) => q.predicate.value === SKOS + 'altLabel' && q.object.value === a), `${id}: ${w.code} altLabel ${a}`).toBe(true);
      for (const x of w.verweise) {
        expect(von.some((q) => MATCH.includes(q.predicate.value) && q.object.value === x.uri), `${id}: ${w.code} Verweis ${x.uri}`).toBe(true);
      }
    }
  });
});
