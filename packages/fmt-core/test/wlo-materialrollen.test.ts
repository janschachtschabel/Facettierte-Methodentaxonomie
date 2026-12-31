import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { wloInhaltstypenFuerMethode } from '../src/wlo-materialrollen.js';

/**
 * Materialrollen der Methoden als WLO-Inhaltstypen (Test 2026-12-10, Thread „WLO-Materialsuche didaktisch vorfiltern“).
 * Die Rollen steuern nur die Reihenfolge der WLO-Treffer; die Daten müssen dafür in sich stimmig sein.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const rollen = D.wloMaterialrollen!;

describe('WLO-Materialrollen: Daten', () => {
  it('liegen vor und verweisen nur auf bekannte Methoden', () => {
    expect(rollen).toBeDefined();
    const kennungen = new Set(D.bausteine.map((b) => b.kennung));
    const unbekannt = Object.keys(rollen.methoden).filter((k) => !kennungen.has(k));
    expect(unbekannt).toEqual([]);
  });

  it('nennen je Methode ein bis vier bekannte Inhaltstypen ohne Doppelte', () => {
    for (const [kennung, typen] of Object.entries(rollen.methoden)) {
      expect(typen.length, kennung).toBeGreaterThanOrEqual(1);
      expect(typen.length, kennung).toBeLessThanOrEqual(4);
      expect(new Set(typen).size, kennung).toBe(typen.length);
      for (const t of typen) expect(Object.hasOwn(rollen.inhaltstypen, t), `${kennung}: ${t}`).toBe(true);
    }
  });

  it('jeder Inhaltstyp ist ein Begriff aus new_lrt_aggregated mit deutscher Bezeichnung', () => {
    for (const [key, t] of Object.entries(rollen.inhaltstypen)) {
      expect(t.uri.startsWith(rollen.vokabular), key).toBe(true);
      expect(t.label.trim().length, key).toBeGreaterThan(0);
    }
  });

  it('Methoden ohne vorzubereitendes Lernmaterial tragen keine Rolle', () => {
    for (const k of ['blitzlicht', 'brainstorming', 'murmelgruppe', 'tps', 'kugellager']) expect(rollen.methoden[k], k).toBeUndefined();
  });
});

describe('wloInhaltstypenFuerMethode', () => {
  it('liefert die Typen einer Methode in ihrer Reihenfolge', () => {
    expect(wloInhaltstypenFuerMethode(D, 'erklaervideo').slice(0, 2)).toEqual(['video', 'interaktiv']);
    expect(wloInhaltstypenFuerMethode(D, 'stationenlernen')).toEqual(['arbeitsblatt', 'uebung', 'experiment', 'lernspiel']);
  });

  it('folgt Weiterleitungen früherer Kennungen', () => {
    const daten = { weiterleitungen: { 'alte-kennung': 'erklaervideo' }, wloMaterialrollen: rollen };
    expect(wloInhaltstypenFuerMethode(daten, 'alte-kennung')).toEqual(wloInhaltstypenFuerMethode(D, 'erklaervideo'));
  });

  it('gibt für Methoden ohne Rolle, unbekannte Kennungen und fehlende Daten eine leere Liste', () => {
    expect(wloInhaltstypenFuerMethode(D, 'blitzlicht')).toEqual([]);
    expect(wloInhaltstypenFuerMethode(D, 'gibt-es-nicht')).toEqual([]);
    expect(wloInhaltstypenFuerMethode({ weiterleitungen: undefined, wloMaterialrollen: undefined }, 'erklaervideo')).toEqual([]);
    expect(wloInhaltstypenFuerMethode(D, 'constructor')).toEqual([]);
  });
});

describe('WLO-Materialrollen aus der Nachbewertung je Phase (31.12.)', () => {
  it('ergänzen die kuratierten Rollen hinten, ohne sie umzustellen', () => {
    expect(wloInhaltstypenFuerMethode(D, 'erklaervideo').slice(0, 2)).toEqual(['video', 'interaktiv']);
    expect(wloInhaltstypenFuerMethode(D, 'erklaervideo')).toContain('arbeitsblatt');
    expect(wloInhaltstypenFuerMethode(D, 'ablaufkarten')).toEqual(['arbeitsblatt', 'bild', 'lernspiel', 'uebung']);
  });

  it('geben beurteilten Methoden ohne bisherige Rolle eine Rolle', () => {
    expect(wloInhaltstypenFuerMethode(D, 'beobachtungsbogen')).toEqual(['arbeitsblatt']);
    expect(Object.keys(rollen.methoden).length).toBeGreaterThanOrEqual(250);
  });

  it('lassen ohneVorschlag und Methoden in ohneVorschlag ohne Rolle', () => {
    for (const k of Object.keys(rollen.ohneVorschlag)) expect(rollen.methoden[k], k).toBeUndefined();
  });
});

describe('WLO-Materialrollen der übrigen Methoden (31.12.)', () => {
  it('geben Methoden mit Themenmaterial nach Urteil eine Rolle', () => {
    expect(wloInhaltstypenFuerMethode(D, 'podcast-produktion')).toEqual(['audio', 'tool', 'arbeitsblatt']);
    expect(wloInhaltstypenFuerMethode(D, 'fuenf-e-zyklus')[0]).toBe('experiment');
  });
});
