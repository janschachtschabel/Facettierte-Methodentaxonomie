/**
 * Lädt die Engine-Daten der FMT-3-Schicht (node:fs, analog load-data.ts) und baut das Bündel für die Web-App.
 * Nicht im Browser-Einstieg von @fmt/core (Namensraum suchkern), sondern über `@fmt/core/suchkern-laden`, wie `@fmt/core/load-data`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadFmt4Data } from '../fmt4/laden.js';
import type { Baustein } from '../types.js';
import { suchkernDatenAusProfilen } from './aus-profilen.js';
import type {
  Altwerte,
  Eingabevertrag,
  Eingabevokabulare,
  SuchkernBeispiel,
  SuchkernBundle,
  SuchkernData,
  SuchkernStatisch,
  MerkmaleDatei,
  Regeldatei,
  Sichten,
  TeilgruppenBedarfTabelle,
  Typisierung3,
  TypisierungDaten,
  UiTexte,
  Vokabular,
  TypVokabular
} from './typen.js';

/** Schemata aus data/vocab.json, deren Werte FMT 3.0 als Altwerte (F47) oder Reichweite (F46) aufbewahrt. */
export const ALTWERT_SCHEMATA = ['lernfunktion', 'engagement', 'weltbezug', 'anleitung', 'interaktion', 'reichweite', 'raumbedarf'] as const;

export type { SuchkernStatisch } from './typen.js';

/** Schemas der Suche (data/fmt4/suche/schemas) und der Anzeige (data/fmt4/uebergang/schemas) unter ihren bisherigen Schlüsseln. */
const SCHEMAS: Record<string, string> = {
  'antwort_3.0.schema.json': 'suche/schemas/antwort.schema.json',
  'eingabe_3.0.schema.json': 'suche/schemas/eingabe.schema.json',
  'fehler_3.0.schema.json': 'suche/schemas/fehler.schema.json',
  'suche_antwort_3.2.8.schema.json': 'suche/schemas/suche-antwort.schema.json',
  'suche_eingabe_3.2.8.schema.json': 'suche/schemas/suche-eingabe.schema.json',
  'document_3.0.schema.json': 'uebergang/schemas/dokument.schema.json'
};

/**
 * Liest alles außer den Methodendaten aus `<dataDir>/fmt4` (vokabulare/, suche/, regeln/, uebergang/) und die Labels der
 * 2.1-Altwerte aus `<dataDir>/vocab.json`. Kein Zugriff auf `<dataDir>/suchkern`.
 */
export function ladeSuchkernStatisch(dataDir: string): SuchkernStatisch {
  const basis = path.join(dataDir, 'fmt4');
  const lies = <T>(rel: string): T => JSON.parse(fs.readFileSync(path.join(basis, rel), 'utf8')) as T;

  const merkmale = lies<MerkmaleDatei>('uebergang/merkmale.json');
  const register = lies<{ vocabularies: { id: string; datei: string }[] }>('vokabulare/register.json');
  const vokabulare = register.vocabularies.map((v) => lies<Vokabular>(`vokabulare/${v.datei}`)).sort((a, b) => a.id.localeCompare(b.id));
  const schemas = Object.fromEntries(Object.entries(SCHEMAS).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, rel]) => [k, lies<Record<string, unknown>>(rel)]));

  const vocab = JSON.parse(fs.readFileSync(path.join(dataDir, 'vocab.json'), 'utf8')) as {
    schemes: { id: string; titel: string; werte?: { id: string; label: string }[]; gruppen?: { werte: { id: string; label: string }[] }[] }[];
  };
  const altwerte: Altwerte = {};
  for (const id of ALTWERT_SCHEMATA) {
    const s = vocab.schemes.find((x) => x.id === id);
    if (!s) throw new Error(`vocab.json: Schema ${id} fehlt`);
    altwerte[id] = { titel: s.titel, werte: Object.fromEntries((s.werte || (s.gruppen || []).flatMap((g) => g.werte)).map((w) => [w.id, w.label])) };
  }

  const beispielOrdner = path.join(basis, 'suche', 'beispiele');
  const beispiele: SuchkernBeispiel[] = fs
    .readdirSync(beispielOrdner)
    .filter((f) => f.endsWith('.eingabe.json'))
    .sort()
    .map((f) => {
      const name = f.slice(0, -'.eingabe.json'.length);
      const eingabe = lies<Record<string, unknown>>(`suche/beispiele/${f}`);
      return { id: String(eingabe.id), name, eingabe, antwort: lies<Record<string, unknown>>(`suche/beispiele/${name}.antwort.json`) };
    });

  const typ = lies<{
    label_de: string;
    alt_labels_de?: string[];
    entscheidungsregel?: string[];
    felder?: Record<string, string>;
    vocabularies: TypVokabular[];
  }>('vokabulare/planungsinstrumente.json');

  return {
    version: lies<{ version: string }>('uebergang/stand.json').version,
    merkmale: merkmale.attributes,
    sichten: lies<Sichten>('uebergang/sichten.json'),
    vokabulare,
    eingabevokabulare: lies<Eingabevokabulare>('vokabulare/eingabevokabulare.json'),
    eingabevertrag: lies<Eingabevertrag>('suche/vertrag.json'),
    uiTexte: lies<UiTexte>('regeln/texte.json'),
    regeln: {
      suche: lies<Regeldatei>('regeln/suche.json'),
      projektion: lies<Regeldatei>('regeln/projektion.json'),
      baukasten: lies<Regeldatei>('regeln/ablaufpruefung.json'),
      differenzierungFaelle: lies<Regeldatei>('regeln/differenzierung-faelle.json'),
      konformitaet: lies<Regeldatei>('regeln/konformitaet.json'),
      gegenproben: lies<Regeldatei>('regeln/gegenproben.json'),
      kuration: lies<Regeldatei>('regeln/kuration.json'),
      teilgruppenBedarf: lies<TeilgruppenBedarfTabelle>('regeln/teilgruppen-bedarf.json')
    },
    katalog: {
      datenkorrekturen: lies<Regeldatei>('uebergang/datenkorrekturen.json'),
      katalogstand: lies<Regeldatei>('uebergang/katalogstand.json')
    },
    taxonomie: {
      kennungenHistorie: lies<Regeldatei>('uebergang/kennungen-historie.json'),
      kompatibilitaet: lies<Regeldatei>('uebergang/kompatibilitaet.json')
    },
    suche32: {
      vertragErgaenzung: lies<Regeldatei>('suche/vertrag-ergaenzung.json'),
      merkmaleInDerSuche: lies<Regeldatei>('suche/merkmale-in-der-suche.json')
    },
    schemas,
    altwerte,
    beispiele,
    typVokabulare: {
      label_de: typ.label_de,
      alt_labels_de: typ.alt_labels_de ?? [],
      entscheidungsregel: typ.entscheidungsregel ?? [],
      felder: typ.felder ?? {},
      vokabulare: typ.vocabularies
    }
  };
}

/**
 * Engine-Daten der FMT-3-Schicht aus `<dataDir>` (data/): Statisches über `ladeSuchkernStatisch` (data/fmt4), Methoden und
 * Typisierung über den Adapter `suchkernDatenAusProfilen` aus den Profilen (data/fmt4/methoden), den projizierten Bausteinen
 * (data/bausteine) und data/weiterleitungen.json. Kein Zugriff auf `<dataDir>/suchkern`.
 */
export function loadSuchkernData(dataDir: string): SuchkernData {
  const d4 = loadFmt4Data(dataDir);
  const ordner = path.join(dataDir, 'bausteine');
  const bausteine = fs
    .readdirSync(ordner)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(ordner, f), 'utf8')) as Baustein);
  const wPfad = path.join(dataDir, 'weiterleitungen.json');
  const weiterleitungen = fs.existsSync(wPfad) ? (JSON.parse(fs.readFileSync(wPfad, 'utf8')) as Record<string, string>) : {};
  return suchkernDatenAusProfilen({ statisch: ladeSuchkernStatisch(dataDir), profile: d4.methoden, bausteine, facetten: d4.facetten, weiterleitungen });
}

/**
 * Bündel für die Web-App: alles außer der operativen Projektion der Methoden und der Kuration (beides liest nur die Suche
 * im Server). Aufgegangene Methoden (Zusammenführungen) haben kein Profil und kommen nicht vor.
 */
export function baueSuchkernBundle(data: SuchkernData): SuchkernBundle {
  const { kuratiert: _kuratiert, ...rest } = data;
  const methoden = rest.methoden;
  // Typisierung nur für die Methoden des Bündels, ohne Punkte der Ableitung (die nennt die Datei des Pakets).
  const typisierung = rest.typisierung && {
    ...rest.typisierung,
    methoden: Object.fromEntries(
      methoden.filter((m) => rest.typisierung!.methoden[m.kennung]).map((m) => {
        const { punkte: _punkte, quelle: _quelle, ...t } = rest.typisierung!.methoden[m.kennung] as Typisierung3 & { punkte?: unknown; quelle?: unknown };
        return [m.kennung, t];
      })
    )
  };
  return {
    ...rest,
    ...(typisierung ? { typisierung } : {}),
    methoden: methoden.map(({ operativ: _operativ, ...anzeige }) => anzeige)
  };
}
