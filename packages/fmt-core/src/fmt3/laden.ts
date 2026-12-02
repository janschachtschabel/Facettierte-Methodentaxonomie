/**
 * Lädt die FMT-3.0-Daten aus data/fmt3 (node:fs, analog load-data.ts) und baut das Bündel für die Web-App.
 * Nicht im Browser-Einstieg von @fmt/core (Namensraum fmt3), sondern über `@fmt/core/fmt3-laden`, wie `@fmt/core/load-data`.
 */
import fs from 'node:fs';
import path from 'node:path';
import type {
  Altwerte,
  Eingabevertrag,
  Eingabevokabulare,
  Fmt3Bundle,
  Fmt3Data,
  MerkmaleDatei,
  Methode3,
  MethodendatenbankKopf,
  Regeldatei,
  Sichten,
  TeilgruppenBedarfTabelle,
  UiTexte,
  Vokabular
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

  const merkmale = lies<MerkmaleDatei>('taxonomie/merkmale_3.0.json');
  const register = lies<{ registry_sha256: string; vocabularies: { id: string }[] }>('vokabulare/vokabulare_3.0.json');
  const vokabulare = register.vocabularies
    .map((v) => lies<Vokabular>(`vokabulare/${v.id}_3.0.json`))
    .sort((a, b) => a.id.localeCompare(b.id));
  const kopf = lies<MethodendatenbankKopf>('methodendatenbank.kopf.json');
  const methoden = kopf.reihenfolge.map((k) => lies<Methode3>(`methoden/${k}.json`));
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

  return {
    version: text('VERSION').trim(),
    referenzSha256: text('REFERENZ.sha256').trim().split(/\s+/)[0],
    merkmale: merkmale.attributes,
    merkmaleRegisterSha256: merkmale.registry_sha256,
    sichten: lies<Sichten>('taxonomie/sichten_3.0.json'),
    vokabulare,
    vokabulareRegisterSha256: register.registry_sha256,
    eingabevokabulare: lies<Eingabevokabulare>('vokabulare/eingabevokabulare_3.0.json'),
    eingabevertrag: lies<Eingabevertrag>('regeln/eingabevertrag_3.0.json'),
    uiTexte: lies<UiTexte>('regeln/ui_texte_3.0.json'),
    regeln: {
      suche: lies<Regeldatei>('regeln/suche_regeln_3.0.json'),
      projektion: lies<Regeldatei>('regeln/projektion_3.0.json'),
      baukasten: lies<Regeldatei>('regeln/baukasten_regeln_3.0.json'),
      differenzierungFaelle: lies<Regeldatei>('regeln/differenzierung_faelle_3.0.json'),
      konformitaet: lies<Regeldatei>('regeln/konformitaet_3.0.json'),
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
      kompatibilitaet: lies<Regeldatei>('taxonomie/kompatibilitaet_3.0.json')
    },
    schemas,
    kopf,
    methoden,
    altwerte
  };
}

/** Bündel für die Web-App: alles außer der operativen Projektion der Methoden (die liest nur die Suche im Server). */
export function baueFmt3Bundle(data: Fmt3Data): Fmt3Bundle {
  return {
    ...data,
    methoden: data.methoden.map(({ operativ: _operativ, ...rest }) => rest)
  };
}
