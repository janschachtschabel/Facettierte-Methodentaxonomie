/**
 * FMT 4.0 – Register: Ablaufmuster, Ansatzregister, Kompetenzrahmen.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const readJson = (rel: string) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const muster = readJson('data/fmt4/ablaufmuster.json').muster as any[];
const ansaetze = readJson('data/fmt4/ansatzregister.json').ansaetze as any[];
const rahmen = readJson('data/fmt4/kompetenzrahmen.json').rahmen as any[];
const ketten = readJson('data/ketten.json') as any[];
const vocab = readJson('data/vocab.json');
const werte = (id: string) => new Set((vocab.schemes.find((s: any) => s.id === id).werte || []).map((w: any) => w.id));
const methode = (k: string) => fs.existsSync(path.join(ROOT, 'data', 'fmt4', 'methoden', `${k}.json`));

describe('FMT 4.0 Ablaufmuster', () => {
  it('jede Kette aus data/ketten.json ist Schritt für Schritt ein aktives Muster', () => {
    for (const k of ketten) {
      const m = muster.find((x) => x.kette_2_1 === k.id);
      expect(m, k.id).toBeDefined();
      expect(m.status).toBe('aktiv');
      expect(m.ereignisse.map((e: any) => [e.id, e.funktionen, e.erzeugt ?? null, e.rolle, e.zeitanteil])).toEqual(
        k.schritte.map((s: any) => [s.id, s.funktion, s.ziel ?? null, s.rolle, s.zeitanteil])
      );
    }
    expect(muster.filter((m) => m.status === 'aktiv').length).toBe(ketten.length);
  });

  it('Schrittkennungen sind über alle Ketten eindeutig (SKOS: ein Begriff je Kennung)', () => {
    const ids = ketten.flatMap((k) => k.schritte.map((s: any) => s.id));
    expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
  });

  it('Ereignisse nennen gültige Lernfunktionen und Lernzustände, Zeitanteile summieren sich auf 100', () => {
    const lf = werte('lernfunktion');
    const lz = werte('lernzustand');
    for (const m of muster) {
      for (const e of m.ereignisse) {
        for (const f of e.funktionen) expect(lf.has(f), `${m.id}/${e.id}: ${f}`).toBe(true);
        if (e.erzeugt) expect(lz.has(e.erzeugt), `${m.id}/${e.id}: ${e.erzeugt}`).toBe(true);
      }
      expect(m.ereignisse.reduce((s: number, e: any) => s + e.zeitanteil, 0), m.id).toBe(100);
    }
  });

  it('jedes Muster hat ein Nachweisereignis oder weist die Lücke aus', () => {
    for (const m of muster) {
      const n = m.nachweis || {};
      if (n.ereignis) expect(m.ereignisse.some((e: any) => e.id === n.ereignis && e.nachweis), m.id).toBe(true);
      else expect(typeof n.luecke, m.id).toBe('string');
    }
    // neue Muster entstehen nur mit Nachweis
    expect(muster.filter((m) => m.status === 'entwurf' && !m.nachweis.ereignis)).toEqual([]);
  });
});

describe('FMT 4.0 Ansatzregister', () => {
  it('führt 78 typisierte Ansätze mit gültigen Muster- und Methodenverweisen', () => {
    expect(ansaetze.length).toBe(78);
    const ids = new Set(muster.map((m) => m.id));
    for (const a of ansaetze) {
      expect(['approach_family', 'principle', 'education_task', 'frame']).toContain(a.art);
      for (const m of a.muster) expect(ids.has(m), `${a.name}: ${m}`).toBe(true);
      for (const k of a.methoden) expect(methode(k), `${a.name}: ${k}`).toBe(true);
    }
    expect(new Set(ansaetze.map((a) => a.id)).size).toBe(78);
  });
});

describe('FMT 4.0 Kompetenzrahmen', () => {
  it('erfindet keine offiziellen Kompetenz-IDs und führt DQR nur als Kontext', () => {
    for (const r of rahmen) expect(r.ids_importiert, r.id).toBe(false);
    expect(rahmen.find((r) => r.id === 'framework.dqr').nutzung_im_fmt).toMatch(/Keine Methodeneigenschaft/);
    const ki = rahmen.find((r) => r.id === 'framework.kmk_digital').versionen.find((v: any) => v.version === '2026-10-16');
    expect(ki.quelle_geprueft).toBe(true);
  });
});
