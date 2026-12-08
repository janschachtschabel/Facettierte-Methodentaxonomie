/**
 * PR 3, Schritt 1: Was keine Methodendaten sind (Vokabulare, Suchvertrag, Regeln, Texte, Übergangsdaten der Anzeige),
 * liegt inhaltsgleich unter data/fmt4 und wird ohne data/fmt3 geladen (ladeSuchkernStatisch).
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ladeSuchkernStatisch } from '../../src/suchkern/laden.js';
import { loadFmt4Data } from '../../src/fmt4/laden.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HERE, '..', '..', '..', '..', 'data');
const FMT4 = path.join(DATA, 'fmt4');
const lies = <T,>(rel: string): T => JSON.parse(fs.readFileSync(path.join(FMT4, rel), 'utf8')) as T;

const alleDateien = (ordner: string): string[] =>
  fs.readdirSync(ordner, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? alleDateien(path.join(ordner, e.name)) : [path.join(ordner, e.name)]));

describe('Statische Daten unter data/fmt4', () => {
  const S = ladeSuchkernStatisch(DATA);

  it('register.json nennt 54 Vokabulare; jede Datei existiert und trägt dieselbe id', () => {
    const register = lies<{ vocabularies: { id: string; datei: string; version: string }[] }>('vokabulare/register.json');
    expect(register.vocabularies).toHaveLength(54);
    expect(JSON.stringify(register)).not.toContain('registry_sha256');
    for (const v of register.vocabularies) {
      expect(fs.existsSync(path.join(FMT4, 'vokabulare', v.datei)), v.datei).toBe(true);
      expect(lies<{ id: string }>(`vokabulare/${v.datei}`).id, v.datei).toBe(v.id);
    }
  });

  it('kein Dateiname unter vokabulare, suche, regeln, uebergang trägt eine Versionsnummer', () => {
    const namen = ['vokabulare', 'suche', 'regeln', 'uebergang'].flatMap((o) => alleDateien(path.join(FMT4, o))).map((p) => path.basename(p));
    expect(namen.length).toBeGreaterThan(80);
    expect(namen.filter((n) => /_\d|\d\.\d/.test(n))).toEqual([]);
  });

  it('ladeSuchkernStatisch: Vokabulare, Vertrag, Texte, Regeln, Sichten, Merkmale, Beispiele und Schemas', () => {
    expect(S.vokabulare).toHaveLength(54);
    expect(S.eingabevertrag.kategorien).toBeTruthy();
    expect(S.uiTexte.klassen).toBeTruthy();
    expect(S.regeln.teilgruppenBedarf.hilfen.eintraege).toBeTruthy();
    expect(S.suche32?.vertragErgaenzung).toBeTruthy();
    expect(S.sichten.assignments).toHaveLength(55);
    expect(S.merkmale).toHaveLength(55);
    expect(S.beispiele).toHaveLength(7);
    for (const k of ['eingabe_3.0.schema.json', 'antwort_3.0.schema.json', 'fehler_3.0.schema.json', 'suche_eingabe_3.2.8.schema.json', 'suche_antwort_3.2.8.schema.json'])
      expect(S.schemas[k], k).toBeTruthy();
    expect(S.version).toBe('3.2.9');
    expect(S.typVokabulare.vokabulare.map((v) => v.id)).toEqual(expect.arrayContaining(['instrument_classes', 'instrument_purposes', 'action_levels']));
  });

  it('facetten.json verweist nicht mehr auf FMT-3-Dateien', () => {
    expect(fs.readFileSync(path.join(FMT4, 'facetten.json'), 'utf8')).not.toContain('"quelle": "fmt3"');
  });

  it('loadFmt4Data liest die Lernhandlungen aus data/fmt4/vokabulare/actions.json', () => {
    const actions = lies<{ terms: unknown[] }>('vokabulare/actions.json');
    expect(loadFmt4Data(DATA).vokabulare.actions.werte).toHaveLength(actions.terms.length);
  });
});
