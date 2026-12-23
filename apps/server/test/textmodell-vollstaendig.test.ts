import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '@fmt/core/load-data';
import type { suchkern } from '@fmt/core';
import { textmodellTexte } from '../src/embeddings/textmodell-index.js';
import { textmodellCrosswalks } from '../src/embeddings/textmodell-laden.js';

/**
 * FMT 4.1: Text model covers every value of every facet vocabulary in data/fmt4/facetten.json (vocab.json schemes, FMT-3
 * vocabularies, typing vocabularies, crosswalks). The 414 OEH subjects are only encoded behind a switch: the subject
 * reader finds them through word lists.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST = path.join(ROOT, 'dist-data');
const readJson = (rel: string) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const data = loadFmtData(path.join(ROOT, 'data'));
const f3 = JSON.parse(fs.readFileSync(path.join(DIST, 'suchkern.data.json'), 'utf8')) as suchkern.SuchkernData;
const facetten = readJson('data/fmt4/facetten.json').methoden_facetten as any[];
const vocab = readJson('data/vocab.json');

function vocabCodes(schema: string, gruppe?: string): string[] {
  const s = vocab.schemes.find((x: any) => x.id === schema);
  const gruppen: any[] = s.gruppen ?? [];
  const werte: any[] = gruppe ? gruppen.find((g) => g.id === gruppe)?.werte ?? [] : [...(s.werte ?? []), ...gruppen.flatMap((g) => g.werte ?? [])];
  return werte.map((w) => String(w.id));
}

function skosCodes(j: any): string[] {
  const out: string[] = [];
  const walk = (n: any) => {
    out.push(n.id);
    (n.narrower ?? []).forEach(walk);
  };
  (j.hasTopConcept ?? []).forEach(walk);
  return out;
}

/** Text model schema key and codes a facet's vocabulary must have. */
function erwartet(f: any): Array<{ schema: string; codes: string[] }> {
  const v = f.vokabular;
  if (v.quelle === 'vocab') {
    const out = [{ schema: v.schema, codes: vocabCodes(v.schema, v.gruppe) }];
    if (v.traeger) out.push({ schema: v.traeger, codes: vocabCodes(v.traeger) });
    return out;
  }
  if (v.quelle === 'datei' && v.vokabular) {
    const j = readJson(path.join('data', 'fmt4', 'vokabulare', v.datei));
    const vok = j.vocabularies.find((x: any) => x.id === v.vokabular);
    return [{ schema: `typisierung:${v.vokabular}`, codes: vok.terms.map((t: any) => t.id) }];
  }
  if (v.quelle === 'datei') {
    const j = readJson(path.join('data', 'fmt4', 'vokabulare', v.datei));
    return [{ schema: `vokabular:${j.id}`, codes: j.terms.map((t: any) => t.id) }];
  }
  if (v.quelle === 'crosswalk') {
    const id = path.basename(v.datei, '.json');
    const j = readJson(path.join('data', v.datei));
    const codes = j.hasTopConcept ? skosCodes(j) : [...(j.schulfaecher ?? []), ...(j.hochschulfaecher ?? [])].map((e: any) => String(e.id));
    return [{ schema: `crosswalk:${id}`, codes }];
  }
  throw new Error(`${f.id}: unbekannte Vokabularquelle ${v.quelle}`);
}

describe('Textmodell: Vollständigkeit entlang facetten.json', () => {
  const texte = textmodellTexte(data, f3, textmodellCrosswalks(DIST, data, {}));
  const vorhanden = new Map(texte.filter((t) => t.art === 'wert').map((t) => [`${t.schema}|${t.code}`, t.text]));

  it('jeder Wert jeder Facette mit Code-Vokabular hat einen Text für das Textmodell (OEH-Fächer nur mit Schalter)', () => {
    const fehlend: string[] = [];
    let geprueft = 0;
    for (const f of facetten) {
      if (!f.vokabular || (f.werttyp !== 'code' && f.werttyp !== 'record')) continue;
      if (f.vokabular.datei === 'crosswalk/oeh-faecher.json') continue;
      for (const { schema, codes } of erwartet(f)) {
        for (const c of codes) {
          geprueft++;
          if (!vorhanden.get(`${schema}|${c}`)?.trim()) fehlend.push(`${f.id}: ${schema}|${c}`);
        }
      }
    }
    expect(geprueft).toBeGreaterThan(500);
    expect(fehlend).toEqual([]);
  });

  it('nimmt Typisierungsvokabulare und den Crosswalk didacticPlanningTools mit Bezeichnung, altLabels und Definition auf', () => {
    expect(vorhanden.get('typisierung:instrument_classes|klasse.methode')).toMatch(/Methode und Technik/);
    const cw = 'http://w3id.org/openeduhub/vocabs/didacticPlanningTools/11-2';
    expect(vorhanden.get(`crosswalk:oeh-didacticPlanningTools|${cw}`)).toMatch(/Vorwissensaktivierung.*Anknüpfen/);
    expect(vorhanden.get('crosswalk:oeh-didacticPlanningTools|http://w3id.org/openeduhub/vocabs/didacticPlanningTools/11-1')).toMatch(
      /Aufmerksamkeitsfokus.*Aufmerksamkeit bündeln/
    );
  });

  it('kodiert die OEH-Fächer nur mit dem Schalter FMT_EMBEDDING_CROSSWALKS', () => {
    expect(texte.some((t) => t.schema === 'crosswalk:oeh-faecher')).toBe(false);
    const mit = textmodellTexte(data, f3, textmodellCrosswalks(DIST, data, { FMT_EMBEDDING_CROSSWALKS: 'oeh-didacticPlanningTools,oeh-faecher' }));
    const faecher = mit.filter((t) => t.schema === 'crosswalk:oeh-faecher');
    expect(faecher.length).toBe((data.faecher?.schulfaecher.length ?? 0) + (data.faecher?.hochschulfaecher?.length ?? 0));
    expect(faecher.find((t) => t.code === '020')?.text).toMatch(/Arbeitslehre/);
    const ohne = textmodellTexte(data, f3, textmodellCrosswalks(DIST, data, { FMT_EMBEDDING_CROSSWALKS: 'none' }));
    expect(ohne.some((t) => t.schema?.startsWith('crosswalk:'))).toBe(false);
  });

  it('enthält keinen Text des gestrichenen Schemas dqr', () => {
    expect(texte.some((t) => t.schema === 'dqr')).toBe(false);
  });
});
