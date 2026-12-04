/**
 * Testdaten für den Baukasten nach FMT 3.0: die echte Methodensuche (wie der Server sie baut) als Abruf, der wie
 * POST /api/v3/suche?modus=streng antwortet (Antwort oder 422 mit Fehlerobjekt), und eine Teilgruppenprüfung mit
 * echten Antworten der App.
 */
import path from 'node:path';
import { fmt3, teilgruppenAntworten, type MethodAdjustmentGroup } from '@fmt/core';
import { ladeSuche32 } from '@fmt/core/fmt3-suche-laden';
import { BUNDLE, CATALOG, FMT3, ROOT } from './katalogMock.js';
import type { SucheAbruf } from '../src/components/fmt3/baukastenSuche.js';
import { pruefeTeilgruppen3 } from '../src/planner/fmt3Teilgruppen.js';

/** Die Suche 3.2.8 wie der Server sie baut (POST /api/v3/suche ohne kern). */
export const SUCHE = ladeSuche32(path.join(ROOT, 'data'));

/** Aufrufe des Abrufs (URL und Körper) für Prüfungen im Test. */
export const AUFRUFE: { url: string; body: unknown }[] = [];

/** Antwortet wie die REST-Route: gleiche Suche, Eingabefehler als 422 mit fehlerAntwort. */
export const abrufWieApi: SucheAbruf = async (url, init) => {
  const body = JSON.parse(init.body) as fmt3.Fmt3Eingabe32;
  AUFRUFE.push({ url, body });
  try {
    const antwort = SUCHE.sucheJson(body, 'streng', url.includes('vorlaeufig=1') ? { vorlaeufig: true } : {});
    return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(antwort)) };
  } catch (e) {
    return { ok: false, status: 422, json: async () => fmt3.fehlerAntwort(e) };
  }
};

export const antwortFuer = (angaben: Record<string, unknown>, text?: string, verbindlichkeit?: Record<string, string>) =>
  SUCHE.sucheJson({ id: 'baukasten', ...(text ? { text } : {}), angaben, ...(verbindlichkeit ? { verbindlichkeit } : {}) } as never, 'streng', { vorlaeufig: true });

/** Vollständiger Katalog-Kontext für die Baukasten-Seite (derselbe wie für Katalog und Methodendetail). */
export const PLANNER_CATALOG = CATALOG;

const B = new Map(BUNDLE.bausteine.map((b) => [b.kennung, b]));
const REGELWERK = { teilgruppen: BUNDLE.teilgruppen, regeln: BUNDLE.regeln, schemes: BUNDLE.schemes };

/**
 * Eine Phase Gruppenpuzzle, Lerngruppe 24 mit einer Teilgruppe (2 Lernende, können sich nicht frei bewegen) und
 * einer Teilgruppe ohne prüfbaren Bedarf; die Regelgruppe wird nie geprüft.
 */
export function teilgruppenBeispiel(handlungen: string[]) {
  const phasen = [{ key: 's1', label: '1 · Gruppenpuzzle', block: B.get('gruppenpuzzle')!, durationMin: 20 }];
  const gruppen: (MethodAdjustmentGroup & { anzahl?: number })[] = [
    { id: 'regel', label: 'Regelgruppe', isMain: true },
    { id: 'bewegung', label: 'Kann sich nicht frei bewegen', selectedValues: { 'foerderbedarf-koerperlich': 'foerderbedarf-koerperlich-deutlich' }, anzahl: 2 },
    { id: 'vorwissen', label: 'Geringes Vorwissen', selectedValues: { vorwissen: 'vorwissen-gering' }, anzahl: 5 }
  ];
  const antworten = teilgruppenAntworten(BUNDLE.bausteine, phasen, gruppen, {}, REGELWERK);
  return pruefeTeilgruppen3({
    bundle: FMT3,
    regelsatz: BUNDLE.teilgruppen,
    phasen,
    gruppen,
    antworten,
    baustein: (k) => B.get(k),
    anzahl: 24,
    handlungen
  });
}
