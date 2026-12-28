import { describe, expect, it } from 'vitest';
import { eingabeText, phasentextQuelle, stufeFuerPhasentext } from '../src/phasentext.js';

describe('Eingabe des Phasentext-Modells', () => {
  it('setzt das Präfix davor und verbindet die Zeilen mit „ | “ wie im Training', () => {
    expect(phasentextQuelle('Thema: Brüche\nMaterial: keines')).toBe('phasentext: Thema: Brüche | Material: keines');
  });

  it('baut dieselbe Eingabe wie der Durchlauf für die Trainingsdaten', () => {
    const phase = { nr: 1, von: 1, phase: 'Erarbeiten', dauerMin: 15, sozialform: ['Partner'], kennung: 'k', methode: 'Partnerarbeit', kurz: 'Zu zweit.', schritte: ['Auftrag klären'], lehrkraft: 'Gibt den Auftrag.', lernende: 'Arbeiten zu zweit.' };
    expect(eingabeText({ thema: 'Brüche', fach: null, stufe: null, ziele: [] }, [phase], 0, [])).toBe(
      'Thema: Brüche\nPhase 1 von 1: Erarbeiten, 15 Minuten, Partner\nMethode: Partnerarbeit. Zu zweit.\nSchritte: 1. Auftrag klären\nLehrkraft: Gibt den Auftrag.\nLernende: Arbeiten zu zweit.\nMaterial: keines'
    );
  });

  it('nennt die Bildungsstufe mit dem Namen des Bereichs wie die Trainingsdaten', () => {
    expect(stufeFuerPhasentext('sek1')).toBe('Sekundarstufe I');
    expect(stufeFuerPhasentext('Klasse 7')).toBe('Klasse 7');
    expect(stufeFuerPhasentext(undefined)).toBeNull();
  });
});
