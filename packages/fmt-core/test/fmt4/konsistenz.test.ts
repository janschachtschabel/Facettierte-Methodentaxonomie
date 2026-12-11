/**
 * Konsistenzprüfung (Literaturprüfung 11.12.2026, P1): Endbedingungen des Datenkerns als Test.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmt4Data, ladeMusterRegister } from '../../src/fmt4/laden.js';
import { pruefeKonsistenz, hauptfunktion, type KonsistenzBefund } from '../../src/fmt4/konsistenz.js';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'data');
const D = loadFmt4Data(DATA);
const M = ladeMusterRegister(DATA);
const BEFUNDE = pruefeKonsistenz({ profile: D.methoden, facetten: D.facetten, muster: M.muster });
const zahl = (regel: string, schwere?: KonsistenzBefund['schwere']) =>
  BEFUNDE.filter((b) => b.regel === regel && (!schwere || b.schwere === schwere)).length;

describe('Konsistenzprüfung', () => {
  it('heutige Daten: keine Befunde der Schwere „fehler“', () => {
    expect(BEFUNDE.filter((b) => b.schwere === 'fehler')).toEqual([]);
  });

  it('K4: jedes aktive Ablaufmuster hat Zielart und ein bestehendes Nachweisereignis', () => {
    const kaputt = { ...M.muster[0], zielart: [], nachweis: { ereignis: 'gibt-es-nicht' } };
    const b = pruefeKonsistenz({ profile: [], facetten: D.facetten, muster: [kaputt] });
    expect(b.map((x) => x.text)).toEqual([expect.stringContaining('Zielart'), expect.stringContaining('Nachweisereignis')]);
    expect(b.every((x) => x.regel === 'K4' && x.schwere === 'fehler')).toBe(true);
  });

  it('K4 gilt nicht für Muster im Entwurf', () => {
    const entwurf = { ...M.muster[0], status: 'entwurf', zielart: [], nachweis: undefined };
    expect(pruefeKonsistenz({ profile: [], facetten: D.facetten, muster: [entwurf] })).toEqual([]);
  });

  it('K8: uniform mit Gegenstand ist erlaubt (selbst gewählt), makro/mikro ohne Gegenstand ist ein Hinweis', () => {
    expect(zahl('K8', 'fehler')).toBe(0);
    const ohne = { kennung: 'x', name: 'X', aussagen: [{ facette: 'differentiation.mode', wert: 'makro', stand: 'aktiv' }] };
    const b = pruefeKonsistenz({ profile: [ohne], facetten: D.facetten, muster: [] });
    expect(b.find((x) => x.regel === 'K8')?.schwere).toBe('hinweis');
  });

  it('K6: Handlungsebene fehlt an keiner Methode', () => {
    expect(BEFUNDE.filter((b) => b.regel === 'K6' && b.text.includes('fehlt'))).toEqual([]);
  });

  it('Methode ohne Schritte und ohne Aussagen läuft ohne Absturz durch', () => {
    expect(() => pruefeKonsistenz({ profile: [{ kennung: 'leer', name: 'Leer', aussagen: [] }], facetten: D.facetten, muster: [] })).not.toThrow();
  });
});

describe('Hauptfunktion', () => {
  it('nimmt die Funktion, die zum ersten Zweck passt, sonst die erste genannte', () => {
    const p = (fn: string[], zweck: string[]) => ({
      kennung: 'x',
      name: 'X',
      aussagen: [
        ...fn.map((w) => ({ facette: 'method.function', wert: w, stand: 'aktiv' })),
        ...zweck.map((w) => ({ facette: 'method.purpose', wert: w, stand: 'aktiv' }))
      ]
    });
    expect(hauptfunktion(p(['verstehen', 'konsolidierung'], ['zweck.uebung']))).toBe('konsolidierung');
    expect(hauptfunktion(p(['verstehen', 'konsolidierung'], []))).toBe('verstehen');
    expect(hauptfunktion(p([], ['zweck.uebung']))).toBeNull();
  });

  it('jede Methode mit Lernfunktion hat eine Hauptfunktion', () => {
    const mit = D.methoden.filter((p) => p.aussagen.some((a) => a.facette === 'method.function' && a.stand === 'aktiv'));
    expect(mit.every((p) => hauptfunktion(p) !== null)).toBe(true);
  });
});
