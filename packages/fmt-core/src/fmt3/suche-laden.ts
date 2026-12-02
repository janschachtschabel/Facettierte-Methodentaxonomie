/**
 * Node-Lader der Methodensuche FMT 3.0: baut `erstelleSuche` aus dem Datenordner der App.
 * - Vertrag: data/fmt3/regeln/eingabevertrag_3.0.json; Aktionen: data/fmt3/vokabulare/actions_3.0.json
 * - Katalog: Feld `operativ` aus data/fmt3/methoden/<kennung>.json in der Reihenfolge von methodendatenbank.kopf.json
 * - Textnähe: Label der operativen Variante (nicht der Bausteinname) + Kurzbeschreibung + Durchführung aus
 *   data/bausteine/<basis(variant_id)>.json
 * - Kuration (Modus kuratiert): data/fmt3/kuratiert.json, falls vorhanden
 */
import fs from 'node:fs';
import path from 'node:path';
import { basis, dokumentText, erstelleSuche, type Fmt3Kuration, type Fmt3Suchdaten, type Fmt3Suche, type Fmt3Variante } from './suche.js';
import type { Fmt3Eingabevertrag } from './vertrag.js';

const lies = <T>(p: string): T => JSON.parse(fs.readFileSync(p, 'utf8')) as T;

export function ladeSuchdaten(dataDir: string): Fmt3Suchdaten {
  const fmt3 = path.join(dataDir, 'fmt3');
  const vertrag = lies<Fmt3Eingabevertrag>(path.join(fmt3, 'regeln', 'eingabevertrag_3.0.json'));
  const aktionen = lies<{ terms: { id: string }[] }>(path.join(fmt3, 'vokabulare', 'actions_3.0.json'));
  const kopf = lies<{ reihenfolge: string[] }>(path.join(fmt3, 'methodendatenbank.kopf.json'));
  const katalog: Fmt3Variante[] = [];
  for (const kennung of kopf.reihenfolge) {
    const methode = lies<{ operativ?: Fmt3Variante[] }>(path.join(fmt3, 'methoden', `${kennung}.json`));
    katalog.push(...(methode.operativ ?? []));
  }
  const bausteine = new Map<string, { kurzbeschreibung?: unknown; durchfuehrung?: unknown }>();
  const dokumente: Record<string, string> = {};
  for (const c of katalog) {
    const b = basis(c.variant_id);
    if (!bausteine.has(b)) bausteine.set(b, lies(path.join(dataDir, 'bausteine', `${b}.json`)));
    dokumente[c.variant_id] = dokumentText(c.label, bausteine.get(b)!);
  }
  const kurationsPfad = path.join(fmt3, 'kuratiert.json');
  const kuratiert = fs.existsSync(kurationsPfad) ? lies<Partial<Fmt3Kuration>>(kurationsPfad) : undefined;
  return {
    vertrag,
    aktionen,
    katalog,
    dokumente,
    ...(kuratiert ? { kuratiert: { katalogrevision: kuratiert.katalogrevision ?? null, assertions: kuratiert.assertions ?? [] } } : {})
  };
}

export function ladeSuche(dataDir: string): Fmt3Suche {
  return erstelleSuche(ladeSuchdaten(dataDir));
}
