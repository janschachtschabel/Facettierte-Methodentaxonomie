/**
 * Node-Lader der Methodensuche FMT 3.0: baut `erstelleSuche` aus dem Datenordner der App (data/).
 * Die Zusammenstellung (Vertrag, Aktionen, operativer Katalog, Dokumenttexte, Kuration) macht `suchdatenAusFmt3`
 * (suche-daten.ts), dieselbe Funktion, mit der der Server die Suche aus dist-data baut.
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadFmt3Data } from './laden.js';
import { erstelleSuche, type Fmt3Suchdaten, type Fmt3Suche } from './suche.js';
import { suchdatenAusFmt3, type Fmt3SuchdatenOptionen } from './suche-daten.js';

export function ladeSuchdaten(dataDir: string, optionen: Fmt3SuchdatenOptionen = {}): Fmt3Suchdaten {
  const cache = new Map<string, { kurzbeschreibung?: unknown; durchfuehrung?: unknown }>();
  const baustein = (kennung: string) => {
    if (!cache.has(kennung)) cache.set(kennung, JSON.parse(fs.readFileSync(path.join(dataDir, 'bausteine', `${kennung}.json`), 'utf8')));
    return cache.get(kennung);
  };
  return suchdatenAusFmt3(loadFmt3Data(dataDir), baustein, optionen);
}

export function ladeSuche(dataDir: string, optionen: Fmt3SuchdatenOptionen = {}): Fmt3Suche {
  return erstelleSuche(ladeSuchdaten(dataDir, optionen));
}
