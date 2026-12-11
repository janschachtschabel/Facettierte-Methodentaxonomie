/**
 * ICAP je Ablaufschritt (Literaturprüfung 11.12.2026, P10): regelbasiert aus den Lernhandlungen.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmt4Data } from '../../src/fmt4/laden.js';
import { icapSchritt, schrittMarken, icapUeberSchritten, HANDLUNG_ICAP, HANDLUNG_BLOOM, alignment } from '../../src/fmt4/schritte.js';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'data');
const D = loadFmt4Data(DATA);

describe('ICAP je Schritt', () => {
  it('höchster Modus der Handlungen', () => {
    expect(icapSchritt(['act.listen_watch'])).toBe('passiv');
    expect(icapSchritt(['act.listen_watch', 'act.recall'])).toBe('aktiv');
    expect(icapSchritt(['act.recall', 'act.explain'])).toBe('konstruktiv');
    expect(icapSchritt(['act.explain', 'act.negotiate'])).toBe('interaktiv');
    expect(icapSchritt([])).toBeNull();
    expect(icapSchritt(undefined)).toBeNull();
    expect(icapSchritt(['act.unbekannt'])).toBeNull();
  });

  it('konstruktiver Schritt mit Partner oder Gruppe im Text ist interaktiv, nur bei Lernenden', () => {
    const p = (akteur: string, text: string) => ({ kennung: 'x', name: 'X', aussagen: [], komposition: { schritte: [{ nr: 1, akteur, text, handlungen: ['act.explain'] }] } });
    expect(schrittMarken(p('lernende', 'Ergebnisse mit dem Partner austauschen'))[0].icap).toBe('interaktiv');
    expect(schrittMarken(p('lernende', 'Lösung erklären'))[0].icap).toBe('konstruktiv');
    expect(schrittMarken(p('lehrkraft_leitet', 'Gruppen erklären'))[0].icap).toBe('konstruktiv');
  });

  it('jede im Katalog genutzte Lernhandlung hat einen Modus', () => {
    const genutzt = new Set(D.methoden.flatMap((p) => ((p.komposition as any)?.schritte ?? []).flatMap((s: any) => s.handlungen ?? [])));
    expect([...genutzt].filter((h) => !HANDLUNG_ICAP[h as string])).toEqual([]);
  });

  it('Organisationsschritte tragen keinen Modus; Methode ohne Schritte liefert nichts', () => {
    const p = { kennung: 'x', name: 'X', aussagen: [], komposition: { schritte: [{ nr: 1, text: 'Tische stellen', akteur: 'organisation', handlungen: ['act.plan'] }] } };
    expect(schrittMarken(p)[0]).toMatchObject({ nr: 1, icap: null, beteiligte: 'organisation', quelle: 'regel' });
    expect(schrittMarken({ kennung: 'y', name: 'Y', aussagen: [] })).toEqual([]);
    expect(icapUeberSchritten({ kennung: 'y', name: 'Y', aussagen: [{ facette: 'engagement.icap', wert: 'interaktiv' }] })).toEqual([]);
  });

  it('Methode, die interaktiv verspricht, ohne interaktiven Schritt, wird gemeldet', () => {
    const p = {
      kennung: 'x',
      name: 'X',
      aussagen: [{ facette: 'engagement.icap', wert: 'interaktiv', stand: 'aktiv' }],
      komposition: { schritte: [{ nr: 1, akteur: 'lernende', handlungen: ['act.recall'] }] }
    };
    expect(icapUeberSchritten(p)).toEqual(['interaktiv']);
  });
});

describe('Alignment (Ziel, Tun, Nachweis)', () => {
  const p = (bloom: string[], nachweis: string[], handlungen: string[]) => ({
    kennung: 'x',
    name: 'X',
    aussagen: [
      ...bloom.map((w) => ({ facette: 'objective.supported_process', wert: w, stand: 'aktiv' })),
      ...nachweis.map((w) => ({ facette: 'evidence.method', wert: w, stand: 'aktiv' }))
    ],
    komposition: { schritte: [{ nr: 1, akteur: 'lernende', handlungen }] }
  });
  it('meldet Denkstufe über dem Ablauf und Nachweis ohne Handlung', () => {
    expect(alignment(p(['erschaffen'], ['evidence.work_sample'], ['act.recall']))).toEqual({
      ablaufStufe: 'erinnern',
      zielUeberAblauf: ['erschaffen'],
      nachweisOhneHandlung: ['evidence.work_sample']
    });
    expect(alignment(p(['erinnern', 'erschaffen'], ['evidence.work_sample'], ['act.create']))).toMatchObject({ zielUeberAblauf: [], nachweisOhneHandlung: [] });
  });
  it('ohne Handlungen keine Meldung', () => {
    expect(alignment(p(['erschaffen'], ['evidence.work_sample'], []))).toEqual({ ablaufStufe: null, zielUeberAblauf: [], nachweisOhneHandlung: [] });
  });
  it('jede Lernhandlung mit ICAP-Modus hat auch eine Denkstufe', () => {
    expect(Object.keys(HANDLUNG_ICAP).filter((h) => !HANDLUNG_BLOOM[h])).toEqual([]);
  });
});
