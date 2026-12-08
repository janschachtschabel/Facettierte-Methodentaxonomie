/**
 * Lädt die Engine-Daten der FMT-3-Schicht (node:fs, analog load-data.ts) und baut das Bündel für die Web-App.
 * Nicht im Browser-Einstieg von @fmt/core (Namensraum fmt3), sondern über `@fmt/core/fmt3-laden`, wie `@fmt/core/load-data`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { resolveKennung } from '../kennung.js';
import type {
  Altwerte,
  Eingabevertrag,
  Eingabevokabulare,
  Fmt3Beispiel,
  Fmt3Bundle,
  Fmt3Data,
  MerkmaleDatei,
  Methode3,
  MethodendatenbankKopf,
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

/** Was nicht Methodendaten ist: Vokabulare, Suchvertrag, Regeln, Texte, Beispiele und die Übergangsdaten der Anzeige. */
export type Fmt3Statisch = Omit<
  Fmt3Data,
  'methoden' | 'typisierung' | 'kuratiert' | 'kopf' | 'referenzSha256' | 'merkmaleRegisterSha256' | 'vokabulareRegisterSha256'
> & {
  /** Vokabulare und Entscheidungsregel der Typisierung (data/fmt4/vokabulare/planungsinstrumente.json). */
  typVokabulare: Pick<TypisierungDaten, 'label_de' | 'alt_labels_de' | 'entscheidungsregel' | 'felder' | 'vokabulare'>;
};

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
 * 2.1-Altwerte aus `<dataDir>/vocab.json`. Kein Zugriff auf `<dataDir>/fmt3`.
 */
export function ladeFmt3Statisch(dataDir: string): Fmt3Statisch {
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
  const beispiele: Fmt3Beispiel[] = fs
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
 * Engine-Daten der FMT-3-Schicht: Statisches über `ladeFmt3Statisch` (data/fmt4), Methoden, Kopf und Zuordnung der
 * Typisierung noch aus `<dataDir>/fmt3` (bis zur Umstellung auf die 4.1-Profile). `dataDir` ist das Datenverzeichnis (data/).
 */
export function loadFmt3Data(dataDir: string): Fmt3Data {
  const basis = path.join(dataDir, 'fmt3');
  const lies = <T>(rel: string): T => JSON.parse(fs.readFileSync(path.join(basis, rel), 'utf8')) as T;
  const text = (rel: string) => fs.readFileSync(path.join(basis, rel), 'utf8');
  const { typVokabulare, ...statisch } = ladeFmt3Statisch(dataDir);

  const kopf = lies<MethodendatenbankKopf>('methodendatenbank.kopf.json');
  // Methoden, deren Kennung in data/weiterleitungen.json steht, sind in einer anderen aufgegangen (Zusammenführungen):
  // Die gelieferten Dateien bleiben unverändert (Prüfsumme der Lieferung), der Lader markiert sie.
  const weiterleitungenPfad = path.join(dataDir, 'weiterleitungen.json');
  const weiterleitungen = fs.existsSync(weiterleitungenPfad)
    ? (JSON.parse(fs.readFileSync(weiterleitungenPfad, 'utf8')) as Record<string, string>)
    : {};
  const methoden = kopf.reihenfolge.map((k) => {
    const m = lies<Methode3>(`methoden/${k}.json`);
    return Object.hasOwn(weiterleitungen, k) ? { ...m, aufgegangenIn: resolveKennung(k, weiterleitungen) } : m;
  });
  // Ergänzungen der App (neue Methoden nach der Lieferung) im selben Format; sie stehen hinter den gelieferten.
  const ergPfad = path.join(basis, 'ergaenzungen', 'ergaenzungen.json');
  if (fs.existsSync(ergPfad)) {
    const erg = JSON.parse(fs.readFileSync(ergPfad, 'utf8')) as { reihenfolge: string[] };
    const gesehen = new Set<string>();
    for (const k of erg.reihenfolge) {
      if (kopf.reihenfolge.includes(k)) throw new Error(`FMT 3: Ergänzung ${k} steht schon in der gelieferten Datenbank`);
      if (gesehen.has(k)) throw new Error(`FMT 3: Ergänzung ${k} steht doppelt in ergaenzungen.json`);
      gesehen.add(k);
      // Eine später zusammengeführte Ergänzung wird markiert wie eine gelieferte.
      const m = lies<Methode3>(`ergaenzungen/methoden/${k}.json`);
      methoden.push(Object.hasOwn(weiterleitungen, k) ? { ...m, aufgegangenIn: resolveKennung(k, weiterleitungen) } : m);
    }
  }
  const typisierung = ladeTypisierung(basis, typVokabulare);
  const kurationsPfad = path.join(basis, 'kuratiert.json');
  const kuratiertRoh = fs.existsSync(kurationsPfad) ? lies<Partial<NonNullable<Fmt3Data['kuratiert']>>>('kuratiert.json') : undefined;

  return {
    ...statisch,
    referenzSha256: text('REFERENZ.sha256').trim().split(/\s+/)[0],
    kopf,
    methoden,
    ...(typisierung ? { typisierung } : {}),
    ...(kuratiertRoh ? { kuratiert: { katalogrevision: kuratiertRoh.katalogrevision ?? null, assertions: kuratiertRoh.assertions ?? [] } } : {})
  };
}

/**
 * Typisierung der Planungsinstrumente 3.2.9: Vokabulare aus data/fmt4 (`typVokabulare`), Zuordnung der Methoden aus
 * `<fmt3>/typisierung/typisierung_3.2.9.json`. Ohne die Datei: undefined.
 */
function ladeTypisierung(basis: string, vok: Fmt3Statisch['typVokabulare']): TypisierungDaten | undefined {
  const datPfad = path.join(basis, 'typisierung', 'typisierung_3.2.9.json');
  if (!fs.existsSync(datPfad)) return undefined;
  const dat = JSON.parse(fs.readFileSync(datPfad, 'utf8')) as { version: string; stand: string; review: string; methoden: Record<string, Typisierung3> };
  return { version: dat.version, stand: dat.stand, review: dat.review, ...vok, methoden: dat.methoden };
}

/**
 * Bündel für die Web-App: alles außer der operativen Projektion der Methoden und der Kuration (beides liest nur die Suche
 * im Server) und ohne aufgegangene Methoden (Zusammenführungen).
 */
export function baueFmt3Bundle(data: Fmt3Data): Fmt3Bundle {
  const { kuratiert: _kuratiert, ...rest } = data;
  const methoden = rest.methoden.filter((m) => !m.aufgegangenIn);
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
