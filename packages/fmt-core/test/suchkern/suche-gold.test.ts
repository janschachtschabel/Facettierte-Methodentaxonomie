/**
 * Abnahme der TypeScript-Portierung der Methodensuche FMT 3.0 (Entscheidung D4) gegen die Goldantworten des
 * Referenzkerns (kern30.beantworten, Modus streng, Gesamtkatalog). Keine Toleranz, auch nicht bei der Textnähe.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { ladeSuche } from '../../src/suchkern/suche-laden.js';
import { loadSuchkernData } from '../../src/suchkern/laden.js';
import { suchdatenAusSuchkern, type SuchkernSuchdatenQuelle } from '../../src/suchkern/suche-daten.js';
import { erstelleSuche } from '../../src/suchkern/suche.js';
import { SuchkernEingabeFehler } from '../../src/suchkern/vertrag.js';
import type { SuchkernSuche, SuchkernPaareingabe } from '../../src/suchkern/suche.js';
import { FIX } from '../fixtures/fmt3/pfad.js';
import { KATALOG } from '../neuaufnahmen.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HERE, '..', '..', '..', '..', 'data');

type Eintrag = Record<string, unknown> & { variant_id: string; rang: Record<string, unknown> };
type Antwort = Record<string, unknown> & { ergebnis: string; liste: Eintrag[] };
type Fall = { satz: string; eingabe: SuchkernPaareingabe; antwort?: Antwort; fehler?: string };

const GOLD = JSON.parse(zlib.gunzipSync(fs.readFileSync(FIX('suche_gold.json.gz'))).toString('utf8')) as {
  faelle: Fall[];
};

const VERDICHTET = ['variant_id', 'status', 'klasse', 'achsen', 'datengrundlage', 'praeferenzkonflikte', 'katalogvorbehalte', 'wuensche_unbelegt', 'offen'];

function vergleicheRang(ist: Record<string, unknown>, soll: Record<string, unknown>, wo: string) {
  expect(Object.keys(ist), wo).toEqual(Object.keys(soll));
  for (const [k, w] of Object.entries(soll)) {
    expect(ist[k], `${wo} ${k}`).toEqual(w);
  }
}

function wirkungen(e: Eintrag): unknown[] {
  return (e.entscheidungsnachweis as { wirkung: unknown }[]).map((x) => x.wirkung);
}

/** Die Goldfälle sind in Paarform (Form des Referenzkerns); von außen gilt nur die Objektform. */
const PAARFORM = { paarform: true };

let suche: SuchkernSuche;
beforeAll(() => {
  // Die Goldantworten stammen vom vollständigen gelieferten Katalog (315 Varianten): die Abnahme läuft daher ausdrücklich
  // mit den Varianten der in Z1–Z3 aufgegangenen Methoden, die die App sonst nicht mehr führt.
  // Ihre Bausteine sind gelöscht; Kurzbeschreibung und Durchführung (Textnähe) kommen aus aufgegangen_texte.json.
  // Mit mitAufgegangenen nimmt suchdatenAusSuchkern die Namen der aufgegangenen Methoden NICHT in die Dokumente der behaltenen
  // auf (K7, nur im produktiven Aufbau): Die Dokumente bleiben genau die der Referenz, die Goldantworten unverändert.
  const ersatz = (JSON.parse(fs.readFileSync(FIX('aufgegangen_texte.json'), 'utf8')) as {
    bausteine: Record<string, { kurzbeschreibung: string; durchfuehrung: unknown }>;
  }).bausteine;
  const baustein = (k: string) => {
    const b = ersatz[k] ?? (JSON.parse(fs.readFileSync(path.join(DATA, 'bausteine', `${k}.json`), 'utf8')) as { kurzbeschreibung?: unknown; durchfuehrung?: unknown });
    // Seit 2026-12-27 steht dort nicht mehr „Evidenzstarkes“ (der Beleg trägt das nicht). Die Goldantworten kennen den alten Text.
    return k === 'kooperatives-skript' ? { ...b, kurzbeschreibung: `Evidenzstarkes ${b.kurzbeschreibung}` } : b;
  };
  // Seit FMT 3.2 führt data/fmt3 die Methodendatenbank 3.2.7. Die Goldantworten stammen vom Katalog 3.0: Dessen operative
  // Varianten liegen dafür unverändert in katalog_3.0.operativ.json.gz (Vertrag und Vokabulare sind in 3.2 byteidentisch).
  const katalog30 = (JSON.parse(zlib.gunzipSync(fs.readFileSync(FIX('katalog_3.0.operativ.json.gz'))).toString('utf8')) as {
    methoden: SuchkernSuchdatenQuelle['methoden'];
  }).methoden;
  suche = erstelleSuche(suchdatenAusSuchkern({ ...loadSuchkernData(DATA), methoden: katalog30 }, baustein, { mitAufgegangenen: true }));
});

describe('Methodensuche FMT 3.0: Goldfälle des Referenzkerns', () => {
  it('enthält 120 Fälle', () => {
    expect(GOLD.faelle).toHaveLength(120);
  });

  it('mit Aufgegangenen 315 Varianten wie die Goldantworten, ohne (Standard der App) 345: eine Variante je Profil', () => {
    const ein = { id: 'Z0', angaben: { handlung: 'act.recall' } };
    const stand = (s: SuchkernSuche) => (s.beantworten(ein) as unknown as { katalogstand: { varianten: number } }).katalogstand.varianten;
    expect(stand(suche)).toBe(315);
    const app = ladeSuche(DATA);
    // Die Pilotvarianten experiment:labor/:alltag sind seit der Migration eine (PR 3, Grund d).
    expect(stand(app)).toBe(KATALOG);
    const ids = (app.beantworten(ein) as unknown as Antwort).liste.map((e) => e.variant_id.split(':')[0]);
    for (const k of ['partnerinterview', 'quellenkritik-check', 'kopfstandmethode', 'simulationsspiel-digital']) expect(ids).not.toContain(k);
  });

  for (const fall of GOLD.faelle) {
    it(`${fall.satz} ${fall.eingabe.id}`, () => {
      if (fall.fehler !== undefined) {
        let fehler: unknown;
        try {
          suche.beantworten(fall.eingabe, 'streng', PAARFORM);
        } catch (e) {
          fehler = e;
        }
        expect(fehler).toBeInstanceOf(SuchkernEingabeFehler);
        expect((fehler as Error).message).toBe(fall.fehler);
        return;
      }
      const soll = fall.antwort!;
      const ist = suche.beantworten(fall.eingabe, 'streng', PAARFORM) as unknown as Antwort;
      expect(ist.ergebnis).toBe(soll.ergebnis);
      for (const k of ['anfrage', 'anfrage_ref', 'original_input', 'version']) expect(ist[k], k).toEqual(soll[k]);
      if (soll.ergebnis === 'rueckfrage') {
        expect(ist).toEqual(soll);
        return;
      }
      expect(ist.katalogstand).toEqual(soll.katalogstand);
      expect(ist.zusagegrenzen).toEqual(soll.zusagegrenzen);
      expect(ist.naechste_frage).toEqual(soll.naechste_frage);
      expect(ist.liste.map((e) => e.variant_id)).toEqual(soll.liste.map((e) => e.variant_id));
      soll.liste.forEach((s, i) => {
        const e = ist.liste[i];
        const wo = `${fall.eingabe.id} #${i} ${s.variant_id}`;
        for (const k of VERDICHTET) expect(e[k], `${wo} ${k}`).toEqual(s[k]);
        vergleicheRang(e.rang, s.rang, wo);
        if (i < 3) {
          expect(e.nachweise, `${wo} nachweise`).toEqual(s.nachweise);
          expect(e.entscheidungsnachweis, `${wo} entscheidungsnachweis`).toEqual(s.entscheidungsnachweis);
        } else {
          expect((e.nachweise as unknown[]).length, `${wo} n_nachweise`).toBe(s.n_nachweise);
          expect(wirkungen(e), `${wo} wirkungen`).toEqual(s.wirkungen);
        }
      });
    });
  }
});
