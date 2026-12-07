/**
 * FMT 4.1 – Codewerte der Methodenprofile stehen im Vokabular ihrer Facette.
 *
 * Grundlage ist das Facettenregister `data/fmt4/facetten.json`: Jede Facette mit Werttyp `code` nennt ihr Vokabular
 * (Schema in `data/vocab.json` ggf. mit Gruppe, Crosswalk-Datei oder FMT-3-Vokabular-Datei). Records mit Vokabular
 * (`decision.authority`: Bereich im Schema, Träger im Schema `traeger`) werden je Feld geprüft. Freitextfacetten
 * (`text`, `zahl`, `bool`) und Records ohne Vokabular werden nicht geprüft.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const readJson = (rel: string) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

const facetten = readJson('data/fmt4/facetten.json').methoden_facetten as any[];
const vocab = readJson('data/vocab.json');
const methodenDir = path.join(ROOT, 'data', 'fmt4', 'methoden');
const profile = fs
  .readdirSync(methodenDir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(methodenDir, f), 'utf8')));

function vocabWerte(schema: string, gruppe?: string): Set<string> {
  const s = vocab.schemes.find((x: any) => x.id === schema);
  if (!s) throw new Error(`Schema ${schema} fehlt in data/vocab.json`);
  const gruppen: any[] = s.gruppen ?? [];
  const werte: any[] = gruppe
    ? gruppen.find((g) => g.id === gruppe)?.werte ?? []
    : [...(s.werte ?? []), ...gruppen.flatMap((g) => g.werte ?? [])];
  return new Set(werte.map((w) => String(w.id)));
}

function crosswalkWerte(datei: string): Set<string> {
  const j = readJson(path.join('data', datei));
  const out = new Set<string>();
  const add = (e: any) => {
    if (e?.id != null) out.add(String(e.id));
    if (e?.uri != null) out.add(String(e.uri));
  };
  if (Array.isArray(j.hasTopConcept)) {
    const walk = (n: any) => {
      add(n);
      for (const c of n.narrower ?? []) walk(c);
    };
    for (const n of j.hasTopConcept) walk(n);
  }
  for (const k of ['schulfaecher', 'hochschulfaecher']) for (const e of j[k] ?? []) add(e);
  return out;
}

function fmt3Werte(datei: string, vokabular?: string): Set<string> {
  const rel = datei.includes('/') ? path.join('data', 'fmt3', datei) : path.join('data', 'fmt3', 'vokabulare', datei);
  const j = readJson(rel);
  const v = vokabular ? (j.vocabularies as any[]).find((x) => x.id === vokabular) : j;
  if (!v) throw new Error(`Vokabular ${vokabular} fehlt in ${rel}`);
  return new Set((v.terms as any[]).map((t) => String(t.id)));
}

function werteDerFacette(f: any): Set<string> {
  const v = f.vokabular;
  if (v.quelle === 'vocab') return vocabWerte(v.schema, v.gruppe);
  if (v.quelle === 'crosswalk') return crosswalkWerte(v.datei);
  if (v.quelle === 'fmt3') return fmt3Werte(v.datei, v.vokabular);
  throw new Error(`${f.id}: unbekannte Vokabularquelle ${v.quelle}`);
}

describe('FMT 4.1 Vokabularwerte der Aussagen', () => {
  it('jeder Codewert einer aktiven oder vorgeschlagenen Aussage steht im Vokabular seiner Facette', () => {
    const codeFacetten = new Map<string, Set<string>>();
    for (const f of facetten) if (f.werttyp === 'code' && f.vokabular) codeFacetten.set(f.id, werteDerFacette(f));
    expect(codeFacetten.size).toBeGreaterThan(40);

    const fremd: string[] = [];
    for (const p of profile) {
      for (const a of p.aussagen ?? []) {
        if (a.stand !== 'aktiv' && a.stand !== 'vorschlag') continue;
        const werte = codeFacetten.get(a.facette);
        if (!werte) continue;
        for (const w of Array.isArray(a.wert) ? a.wert : [a.wert]) {
          // Structured FMT-3 proposals (e.g. {local_label}, {sectors}) are not codes; they await review as a whole.
          if (w !== null && typeof w === 'object') continue;
          if (!werte.has(String(w))) fremd.push(`${p.kennung} ${a.facette}=${w}`);
        }
      }
    }
    expect(fremd).toEqual([]);
  });

  it('jeder Record einer aktiven Aussage nennt Bereich und Träger aus den Vokabularen seiner Facette', () => {
    const recordFacetten = facetten.filter((f) => f.werttyp === 'record' && f.vokabular);
    expect(recordFacetten.map((f) => f.id)).toEqual(['decision.authority']);
    let geprueft = 0;
    const fremd: string[] = [];
    for (const f of recordFacetten) {
      const bereiche = werteDerFacette(f);
      const traeger = f.vokabular.traeger ? vocabWerte(f.vokabular.traeger) : null;
      for (const p of profile) {
        // Proposals keep the FMT-3 structure ({bereich: 'decision.*', halter, modus}) until they are reviewed as a whole.
        for (const a of (p.aussagen ?? []).filter((x: any) => x.facette === f.id && x.stand === 'aktiv')) {
          geprueft++;
          const w = a.wert ?? {};
          if (!bereiche.has(String(w.bereich))) fremd.push(`${p.kennung} ${f.id}.bereich=${w.bereich}`);
          if (traeger && !traeger.has(String(w.traeger))) fremd.push(`${p.kennung} ${f.id}.traeger=${w.traeger}`);
        }
      }
    }
    expect(geprueft).toBeGreaterThan(1000);
    expect(fremd).toEqual([]);
  });
});
