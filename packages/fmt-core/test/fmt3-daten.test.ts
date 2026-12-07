import { describe, it, expect } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { baueFmt3Bundle, loadFmt3Data } from '../src/fmt3/laden.js';
import { SICHT_REIHENFOLGE } from '../src/fmt3/typen.js';
import { fmt3 } from '../src/index.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HERE, '..', '..', '..', 'data');
const F3 = loadFmt3Data(DATA);
const D = loadFmtData(DATA);
// Zählungen der Lieferung: ohne die Ergänzungen der App (eigene Tests in fmt3/ergaenzungen.test.ts).
const GELIEFERT = F3.methoden.filter((m) => !m.ergaenzung);
const alleAussagen = GELIEFERT.flatMap((m) => m.merkmale.map((a) => ({ kennung: m.kennung, ...a })));

describe('FMT 3.0: Daten unter data/fmt3 (D1, D12)', () => {
  // Since 9f74729 (FMT 4.1) the app's catalog and package version is 4.1.0; the FMT 3 reference package keeps 3.2.9 and
  // its checksum (data/fmt3 is unchanged).
  it('lädt Version 3.2.9 und die Prüfsumme des Referenzpakets; Paket- und Datenversion der App sind 4.1.0', () => {
    expect(F3.version).toBe('3.2.9');
    expect(D.VERSION).toBe('4.1.0');
    expect((JSON.parse(fs.readFileSync(path.join(DATA, '..', 'package.json'), 'utf8')) as { version: string }).version).toBe('4.1.0');
    expect(F3.referenzSha256).toBe('3859b89d402443c836d33b1ab6af53b8af61f59a99295e754791a94a987b7c8b');
    expect(fs.readFileSync(path.join(DATA, 'fmt3', 'REFERENZ.sha256'), 'utf8')).toContain(
      '3859b89d402443c836d33b1ab6af53b8af61f59a99295e754791a94a987b7c8b'
    );
  });

  // Zusammenführungen Z1–Z3 (entschieden von Jan Schachtschabel am 2026-12-02; Z4 Cocktail-Party bleibt eigene Methode):
  // die gelieferten Methodendateien bleiben unverändert, der Lader markiert die aufgegangenen mit aufgegangenIn.
  // Dazu die Katalog-Dublette simulationsspiel-digital → planspiel-simulation-computer (Jan, 2026-12-04; nicht in der Lieferung).
  const AUFGEGANGEN = {
    partnerinterview: 'drei-schritt-interview',
    'quellenkritik-check': 'quellenkritik-faktencheck',
    kopfstandmethode: 'reverse-brainstorming',
    'simulationsspiel-digital': 'planspiel-simulation-computer'
  };
  const ERGAENZUNGEN = (
    JSON.parse(fs.readFileSync(path.join(DATA, 'fmt3', 'ergaenzungen', 'ergaenzungen.json'), 'utf8')) as { reihenfolge: string[] }
  ).reihenfolge;

  it('314 gelieferte Methodendateien, davon 4 aufgegangen, und 35 Ergänzungen der App; Bausteine mit gleichen Kennungen; Reihenfolge wie im Kopf, dann die Ergänzungen', () => {
    const dateien = fs.readdirSync(path.join(DATA, 'fmt3', 'methoden')).filter((f) => f.endsWith('.json'));
    expect(dateien.length).toBe(314);
    expect(ERGAENZUNGEN.length).toBe(35);
    expect(F3.methoden.length).toBe(314 + 35);
    const aufgegangen = F3.methoden.filter((m) => m.aufgegangenIn);
    expect(Object.fromEntries(aufgegangen.map((m) => [m.kennung, m.aufgegangenIn]))).toEqual(AUFGEGANGEN);
    expect(D.bausteine.length).toBe(310 + 35);
    expect(F3.methoden.filter((m) => !m.aufgegangenIn).map((m) => m.kennung).sort()).toEqual(D.bausteine.map((b) => b.kennung).sort());
    expect(F3.methoden.map((m) => m.kennung)).toEqual([...F3.kopf.reihenfolge, ...ERGAENZUNGEN]);
  });

  it('aufgegangenIn nur für Kennungen aus weiterleitungen.json; die Zusammenführung der Lieferung stimmt damit überein', () => {
    const app = (
      JSON.parse(fs.readFileSync(path.join(DATA, 'fmt3', 'ergaenzungen', 'alternativnamen.json'), 'utf8')) as {
        zusammenfuehrungen: Record<string, { behalten: string }>;
      }
    ).zusammenfuehrungen;
    for (const m of F3.methoden) {
      if (m.aufgegangenIn) {
        expect(D.weiterleitungen?.[m.kennung], m.kennung).toBe(m.aufgegangenIn);
        expect(m.zusammenfuehrung?.behalten ?? app[m.kennung]?.behalten, m.kennung).toBe(m.aufgegangenIn);
      } else expect(D.weiterleitungen?.[m.kennung], m.kennung).toBeUndefined();
    }
  });

  it('zusammengesetzt ergibt die gelieferte Methodendatenbank (sha256 der Lieferung)', () => {
    const { reihenfolge, lieferung, ...kopf } = F3.kopf;
    const roh = (k: string) => JSON.parse(fs.readFileSync(path.join(DATA, 'fmt3', 'methoden', `${k}.json`), 'utf8')) as unknown;
    // Schlüssel in der Reihenfolge der Lieferung (methoden steht dort vor rahmen und grundlage).
    const alle: Record<string, unknown> = { ...kopf, methoden: reihenfolge.map(roh) };
    const ganz = Object.fromEntries((lieferung.schluessel ?? Object.keys(alle)).map((k) => [k, alle[k]]));
    // Die Lieferung 3.2.7 endet mit einem Zeilenumbruch.
    const sha = crypto.createHash('sha256').update(JSON.stringify(ganz, null, 1) + '\n').digest('hex');
    expect(sha).toBe(lieferung.sha256);
  });

  it('55 Merkmale F01–F55, sechs Sichten, jedes Merkmal mit genau einer Standardsicht', () => {
    expect(F3.merkmale.map((m) => m.id)).toEqual(Array.from({ length: 55 }, (_, i) => `F${String(i + 1).padStart(2, '0')}`));
    expect(Object.keys(F3.sichten.views).sort()).toEqual([...SICHT_REIHENFOLGE].sort());
    for (const m of F3.merkmale) {
      const z = F3.sichten.assignments.filter((a) => a.attribute_id === m.id);
      expect(z.length, m.id).toBe(1);
      expect(SICHT_REIHENFOLGE as readonly string[]).toContain(z[0].default_view);
    }
    expect(F3.sichten.assignments.length).toBe(55);
  });

  it('54 Vokabulare wie im Register 3.2', () => {
    const register = JSON.parse(fs.readFileSync(path.join(DATA, 'fmt3', 'vokabulare', 'vokabulare_3.2.json'), 'utf8')) as {
      vocabularies: { id: string }[];
    };
    expect(F3.vokabulare.length).toBe(54);
    expect(F3.vokabulare.map((v) => v.id).sort()).toEqual(register.vocabularies.map((v) => v.id).sort());
  });

  it('jede Aussage nennt ein Merkmal der Taxonomie; 10.968 Aussagen (Kopf zählt den Stand 3.1 mit 9.439)', () => {
    const ids = new Set(F3.merkmale.map((m) => m.id));
    expect(alleAussagen.filter((a) => !ids.has(a.merkmal))).toEqual([]);
    expect(alleAussagen.length).toBe(10968);
    expect(F3.kopf.zaehlung.aussagen).toBe(9439);
  });

  it('Datenbank 3.2.7: Lernhandlung (F03) bei 313 Methoden, alle neuen Aussagen ki_geprueft und unreviewed', () => {
    expect(F3.kopf.version).toBe('3.2.7');
    expect(GELIEFERT.filter((m) => m.merkmale.some((a) => a.merkmal === 'F03')).length).toBe(313);
    const ki = alleAussagen.filter((a) => a.status === 'ki_geprueft');
    expect(ki.length).toBe(2196);
    expect(alleAussagen.every((a) => a.review === 'unreviewed')).toBe(true);
    for (const m of F3.methoden) {
      expect(m.ki_kuration?.status, m.kennung).toBe('ki_geprueft');
      expect(m.ki_kuration?.review, m.kennung).toBe('unreviewed');
    }
  });

  it('Suchfähigkeit 22 Pilot / 50 Vorschlag / 242 nein', () => {
    const z = { pilot: 0, vorschlag: 0, nein: 0 };
    for (const m of GELIEFERT) z[m.suchfaehig]++;
    expect(z).toEqual({ pilot: 22, vorschlag: 50, nein: 242 });
    expect(F3.kopf.zaehlung.suchfaehig).toEqual(z);
  });

  it('jeder Begriffswert mit Vokabularpräfix existiert im Vokabular (lokale Begriffe „lokal:…“ ausgenommen)', () => {
    const begriffe = new Set(F3.vokabulare.flatMap((v) => v.terms.map((t) => t.id)));
    const BEGRIFF = /^[a-z_]+\.[a-z_]+$/;
    const werte: string[] = [];
    for (const a of alleAussagen) {
      if (typeof a.wert === 'string') werte.push(a.wert);
      else if (a.wert && typeof a.wert === 'object') for (const v of Object.values(a.wert)) if (typeof v === 'string') werte.push(v);
    }
    const lokal = werte.filter((w) => w.startsWith('lokal:'));
    expect(lokal.length).toBeGreaterThan(0);
    const unbekannt = [...new Set(werte.filter((w) => BEGRIFF.test(w) && !begriffe.has(w)))];
    expect(unbekannt).toEqual([]);
    expect(werte.filter((w) => BEGRIFF.test(w)).length).toBeGreaterThan(1000);
  });

  it('kein Vorschlag hat die Rolle Bedingung; alle Aussagen ungeprüft', () => {
    expect(alleAussagen.filter((a) => a.status === 'vorschlag' && a.rolle === 'bedingung')).toEqual([]);
    expect(new Set(alleAussagen.map((a) => a.review))).toEqual(new Set(['unreviewed']));
  });

  it('Eingabevertrag, Oberflächentexte und Regeln sind geladen', () => {
    expect(F3.eingabevertrag.id).toBe('fmt-eingabevertrag');
    expect(F3.eingabevertrag.kategorien.handlung.werte).toBe('vokabular:actions');
    expect(F3.uiTexte.id).toBe('fmt-ui-texte');
    expect(F3.regeln.suche.version).toBe('3.0.0');
    expect(Object.keys(F3.schemas)).toContain('antwort_3.0.schema.json');
    expect(F3.altwerte.lernfunktion.werte.orientierung).toBe('Orientierung & Motivierung');
  });

  it('sieben Beispielanfragen mit Referenzantwort; ohne kuratiert.json keine Kuration', () => {
    expect(F3.beispiele.map((b) => b.id)).toEqual(['B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07']);
    expect(F3.beispiele[0].name).toBe('01_suche_zielpassung');
    expect(F3.beispiele.every((b) => b.eingabe.id === b.id && typeof b.antwort === 'object')).toBe(true);
    expect(fs.existsSync(path.join(DATA, 'fmt3', 'kuratiert.json'))).toBe(false);
    expect(F3.kuratiert).toBeUndefined();
  });

  it('Bündel für die Web-App: alles außer operativ', () => {
    const b = baueFmt3Bundle(F3);
    // Aufgegangene Methoden führt die App nicht mehr.
    expect(b.methoden.length).toBe(310 + 35);
    expect(b.methoden.some((m) => m.kennung in AUFGEGANGEN)).toBe(false);
    expect(b.methoden.every((m) => !('operativ' in m))).toBe(true);
    expect(b.methoden[0].merkmale).toEqual(F3.methoden.find((m) => m.kennung === b.methoden[0].kennung)!.merkmale);
    expect(b.merkmale).toBe(F3.merkmale);
    // Das Original bleibt unverändert.
    expect(F3.methoden.every((m) => Array.isArray(m.operativ) && m.operativ.length > 0)).toBe(true);
  });

  it('loadFmtData bleibt ohne fmt3-Feld; fmt3 ist als Namensraum exportiert, der Lader (node:fs) nicht', () => {
    expect('fmt3' in D).toBe(false);
    expect(typeof fmt3.wertKlartext).toBe('function');
    expect(fmt3.SICHT_REIHENFOLGE).toEqual(SICHT_REIHENFOLGE);
    // Wie load-data: der Lader liest Dateien und gehört nicht in den Browser-Einstieg von @fmt/core.
    expect('loadFmt3Data' in fmt3).toBe(false);
  });
});
