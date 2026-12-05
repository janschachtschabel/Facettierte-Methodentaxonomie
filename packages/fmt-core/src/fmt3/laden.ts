/**
 * Lädt die FMT-3.0-Daten aus data/fmt3 (node:fs, analog load-data.ts) und baut das Bündel für die Web-App.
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

/**
 * Liest alles aus `<dataDir>/fmt3` (Taxonomie, Vokabulare, Regeln, Katalog, Schemas, Methodendatenbank) und die Labels der
 * 2.1-Altwerte aus `<dataDir>/vocab.json`. `dataDir` ist das Datenverzeichnis des Repos (data/).
 */
export function loadFmt3Data(dataDir: string): Fmt3Data {
  const basis = path.join(dataDir, 'fmt3');
  const lies = <T>(rel: string): T => JSON.parse(fs.readFileSync(path.join(basis, rel), 'utf8')) as T;
  const text = (rel: string) => fs.readFileSync(path.join(basis, rel), 'utf8');

  const merkmale = lies<MerkmaleDatei>('taxonomie/merkmale_3.2.json');
  // Register 3.2: 54 Vokabulare; die Datei eines Vokabulars trägt seine Version (3.0, 3.1 oder 3.2) im Namen.
  const register = lies<{ registry_sha256: string; vocabularies: { id: string; version: string }[] }>('vokabulare/vokabulare_3.2.json');
  const vokabulare = register.vocabularies
    .map((v) => lies<Vokabular>(`vokabulare/${v.id}_${v.version.split('.').slice(0, 2).join('.')}.json`))
    .sort((a, b) => a.id.localeCompare(b.id));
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
  const schemas = Object.fromEntries(
    fs
      .readdirSync(path.join(basis, 'schemas'))
      .filter((f) => f.endsWith('.json'))
      .sort()
      .map((f) => [f, lies<Record<string, unknown>>(`schemas/${f}`)])
  );

  const vocab = JSON.parse(fs.readFileSync(path.join(dataDir, 'vocab.json'), 'utf8')) as {
    schemes: { id: string; titel: string; werte?: { id: string; label: string }[]; gruppen?: { werte: { id: string; label: string }[] }[] }[];
  };
  const altwerte: Altwerte = {};
  for (const id of ALTWERT_SCHEMATA) {
    const s = vocab.schemes.find((x) => x.id === id);
    if (!s) throw new Error(`vocab.json: Schema ${id} fehlt`);
    altwerte[id] = { titel: s.titel, werte: Object.fromEntries((s.werte || (s.gruppen || []).flatMap((g) => g.werte)).map((w) => [w.id, w.label])) };
  }

  const beispiele: Fmt3Beispiel[] = fs
    .readdirSync(path.join(basis, 'beispiele'))
    .filter((f) => f.endsWith('.eingabe.json'))
    .sort()
    .map((f) => {
      const name = f.slice(0, -'.eingabe.json'.length);
      const eingabe = lies<Record<string, unknown>>(`beispiele/${f}`);
      return { id: String(eingabe.id), name, eingabe, antwort: lies<Record<string, unknown>>(`beispiele/${name}.antwort.json`) };
    });
  const typisierung = ladeTypisierung(basis);
  const kurationsPfad = path.join(basis, 'kuratiert.json');
  const kuratiertRoh = fs.existsSync(kurationsPfad) ? lies<Partial<NonNullable<Fmt3Data['kuratiert']>>>('kuratiert.json') : undefined;

  return {
    version: text('VERSION').trim(),
    referenzSha256: text('REFERENZ.sha256').trim().split(/\s+/)[0],
    merkmale: merkmale.attributes,
    merkmaleRegisterSha256: merkmale.registry_sha256,
    sichten: lies<Sichten>('taxonomie/sichten_3.2.json'),
    vokabulare,
    vokabulareRegisterSha256: register.registry_sha256,
    eingabevokabulare: lies<Eingabevokabulare>('vokabulare/eingabevokabulare_3.0.json'),
    eingabevertrag: lies<Eingabevertrag>('regeln/eingabevertrag_3.0.json'),
    uiTexte: lies<UiTexte>('regeln/ui_texte_3.1.json'),
    regeln: {
      suche: lies<Regeldatei>('regeln/suche_regeln_3.0.json'),
      projektion: lies<Regeldatei>('regeln/projektion_3.0.json'),
      baukasten: lies<Regeldatei>('regeln/baukasten_regeln_3.1.json'),
      differenzierungFaelle: lies<Regeldatei>('regeln/differenzierung_faelle_3.0.json'),
      konformitaet: lies<Regeldatei>('regeln/konformitaet_3.2.json'),
      gegenproben: lies<Regeldatei>('regeln/gegenproben_3.0.json'),
      kuration: lies<Regeldatei>('regeln/kurationsregeln_3.0.json'),
      teilgruppenBedarf: lies<TeilgruppenBedarfTabelle>('regeln/teilgruppen_bedarf.json')
    },
    katalog: {
      datenkorrekturen: lies<Regeldatei>('katalog/datenkorrekturen_3.0.json'),
      katalogstand: lies<Regeldatei>('katalog/katalogstand_3.0.json')
    },
    taxonomie: {
      kennungenHistorie: lies<Regeldatei>('taxonomie/kennungen_historie_3.0.json'),
      kompatibilitaet: lies<Regeldatei>('taxonomie/kompatibilitaet_3.2.json')
    },
    suche32: {
      vertragErgaenzung: lies<Regeldatei>('suche/vertrag_3.2_ergaenzung_3.2.6.json'),
      merkmaleInDerSuche: lies<Regeldatei>('suche/merkmale_in_der_suche_3.2.8.json')
    },
    schemas,
    kopf,
    methoden,
    altwerte,
    beispiele,
    ...(typisierung ? { typisierung } : {}),
    ...(kuratiertRoh ? { kuratiert: { katalogrevision: kuratiertRoh.katalogrevision ?? null, assertions: kuratiertRoh.assertions ?? [] } } : {})
  };
}

/**
 * Typisierung der Planungsinstrumente 3.2.9 aus `<fmt3>/typisierung`: Vokabulare und Entscheidungsregel
 * (planungsinstrumente_3.2.9.json) und die Zuordnung der Methoden (typisierung_3.2.9.json). Ohne die Dateien: undefined.
 */
function ladeTypisierung(basis: string): TypisierungDaten | undefined {
  const ordner = path.join(basis, 'typisierung');
  const vokPfad = path.join(ordner, 'planungsinstrumente_3.2.9.json');
  const datPfad = path.join(ordner, 'typisierung_3.2.9.json');
  if (!fs.existsSync(vokPfad) || !fs.existsSync(datPfad)) return undefined;
  const vok = JSON.parse(fs.readFileSync(vokPfad, 'utf8')) as {
    version: string;
    label_de: string;
    alt_labels_de?: string[];
    entscheidungsregel?: string[];
    felder?: Record<string, string>;
    vocabularies: TypVokabular[];
  };
  const dat = JSON.parse(fs.readFileSync(datPfad, 'utf8')) as { version: string; stand: string; review: string; methoden: Record<string, Typisierung3> };
  return {
    version: dat.version,
    stand: dat.stand,
    review: dat.review,
    label_de: vok.label_de,
    alt_labels_de: vok.alt_labels_de ?? [],
    entscheidungsregel: vok.entscheidungsregel ?? [],
    felder: vok.felder ?? {},
    vokabulare: vok.vocabularies,
    methoden: dat.methoden
  };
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
