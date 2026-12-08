/**
 * FMT 4.1 – Begriffsauflösung: die Wörter eines KI-Clients oder einer Lehrkraft werden zu Codes der Anfragefelder.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmtData } from '../../src/load-data.js';
import { createBegriffsaufloesung, createMatcher, createValidator } from '../../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const B = createBegriffsaufloesung(D, M);
const eins = (begriff: string, feld?: string) => B.aufloesen([{ begriff, ...(feld ? { feld } : {}) }])[0];

describe('FMT 4.1 Begriffsauflösung', () => {
  it('Code, Bezeichnung und alternative Bezeichnung führen zum Code', () => {
    expect(eins('sek1').kandidaten).toEqual([expect.objectContaining({ feld: 'bildungsstufe', wert: 'sek1', weg: 'code' })]);
    expect(eins('Sekundarstufe I')).toMatchObject({ status: 'eindeutig', kandidaten: [{ feld: 'bildungsstufe', wert: 'sek1', weg: 'bezeichnung' }] });
    expect(eins('Turnhalle')).toMatchObject({ status: 'eindeutig', kandidaten: [{ feld: 'raum', wert: 'bewegungsraum', weg: 'alternativ' }] });
  });

  it('die Textregeln der Anfrage gelten auch für einzelne Begriffe', () => {
    expect(eins('Klasse 7').kandidaten).toEqual([expect.objectContaining({ feld: 'bildungsstufe', wert: 'sek1', weg: 'text' })]);
    expect(eins('Beamer').kandidaten).toEqual([expect.objectContaining({ feld: 'maxTechnik', wert: 't-projektion', weg: 'text' })]);
    expect(eins('kein Beamer').kandidaten.some((k) => k.wert === 't-projektion')).toBe(false);
  });

  it('ein angegebenes Feld schränkt ein; Unbekanntes bleibt unbekannt', () => {
    expect(eins('Computerraum', 'raum').kandidaten.map((k) => k.feld)).toEqual(['raum']);
    expect(eins('Mondbasis')).toMatchObject({ status: 'unbekannt', kandidaten: [] });
    expect(eins('sek1', 'gibtsnicht')).toMatchObject({ status: 'unbekannt', hinweis: expect.stringContaining('gibtsnicht') });
  });

  it('jeder Kandidat nennt Feld, Wert, Weg und Beleg; Codes stammen aus dem Feld', () => {
    for (const a of B.aufloesen(['Sekundarstufe I', 'Hörsaal', 'Gruppenarbeit', 'Tablets für alle'].map((begriff) => ({ begriff })))) {
      for (const k of a.kandidaten) {
        expect(k.feld && k.weg && k.beleg, JSON.stringify(k)).toBeTruthy();
        const feld = M.felder().find((f) => f.feld === k.feld)!;
        for (const code of [k.wert].flat()) {
          if (feld.werte?.length) expect(feld.werte.map((w) => w.code), `${k.feld}=${code}`).toContain(code);
        }
      }
    }
  });

  it('zuCode übersetzt eindeutige Bezeichnungen und lässt alles andere stehen', () => {
    expect(B.zuCode('bildungsstufe', 'Sekundarstufe I')).toBe('sek1');
    expect(B.zuCode('raum', 'Turnhalle')).toBe('bewegungsraum');
    expect(B.zuCode('raum', 'mondbasis')).toBe('mondbasis');
    expect(B.zuCode('zeitMin', '45')).toBe('45');
    expect(B.zuCode('raum', 3)).toBe(3);
  });
});
