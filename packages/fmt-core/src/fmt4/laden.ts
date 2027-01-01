/**
 * Lädt den FMT-4.1-Datenkern aus `data/fmt4` (node:fs) und die Vokabulare, auf die das Facettenregister verweist.
 * Nicht im Browser-Einstieg von @fmt/core (Namensraum fmt4), sondern über `@fmt/core/fmt4-laden`, wie `@fmt/core/suchkern-laden`.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Anfragefeld, Facette, Fmt4Data, Profil, Verweis, VerweisArt, Vokabular, VokabularVerweis, Wert } from './typen.js';
import type { MusterRegister } from './muster.js';

type Json = Record<string, any>;

const lies = (datei: string): Json => JSON.parse(fs.readFileSync(datei, 'utf8')) as Json;
const liste = (x: unknown): string[] => (x == null ? [] : (Array.isArray(x) ? x : [x]).filter((v): v is string => typeof v === 'string'));

const MATCH_ARTEN: VerweisArt[] = ['exactMatch', 'closeMatch', 'relatedMatch', 'broadMatch'];

/** Verweise eines Werts aus vocab.json (Felder closeMatch, relatedMatch, broadMatch, exactMatch; Text oder Liste). */
const verweiseAus = (w: Json): Verweis[] => MATCH_ARTEN.flatMap((art) => liste(w[art]).map((uri) => ({ art, uri })));

const ohneLeere = (w: Wert): Wert => (w.definition ? w : (({ definition: _d, ...rest }) => rest)(w));

/** Schemata und Gruppen aus data/vocab.json: `schema` (alle Werte) und `schema/gruppe`. */
function vocabVokabulare(dataDir: string): Vokabular[] {
  const vocab = lies(path.join(dataDir, 'vocab.json'));
  const wert = (w: Json): Wert =>
    ohneLeere({ code: String(w.id), label: String(w.label ?? w.id), definition: w.definition, altLabels: liste(w.alt), verweise: verweiseAus(w) });
  const out: Vokabular[] = [];
  for (const s of vocab.schemes as Json[]) {
    const gruppen = (s.gruppen ?? []) as Json[];
    out.push({
      id: s.id,
      label: s.titel,
      ...(s.beschreibung ? { definition: s.beschreibung } : {}),
      quelle: 'vocab',
      werte: [...((s.werte ?? []) as Json[]), ...gruppen.flatMap((g) => g.werte as Json[])].map(wert)
    });
    for (const g of gruppen) {
      out.push({ id: `${s.id}/${g.id}`, label: `${s.titel} – ${g.label}`, quelle: 'vocab', werte: (g.werte as Json[]).map(wert) });
    }
  }
  return out;
}

/** Crosswalk-Datei (data/crosswalk/<datei>): SKOS-Baum (hasTopConcept/narrower) oder Fächerliste (schulfaecher, hochschulfaecher). */
function crosswalkVokabular(dataDir: string, datei: string): Vokabular {
  const j = lies(path.join(dataDir, datei));
  const id = `crosswalk:${path.basename(datei, '.json')}`;
  const de = (x: unknown): string | undefined => (typeof x === 'string' ? x : (x as Json | undefined)?.de);
  const werte: Wert[] = [];
  if (Array.isArray(j.hasTopConcept)) {
    const walk = (n: Json) => {
      werte.push(
        ohneLeere({ code: n.id, label: de(n.prefLabel) ?? n.id, definition: de(n.definition), altLabels: liste((n.altLabel as Json | undefined)?.de), verweise: [{ art: 'uri', uri: n.id }] })
      );
      for (const c of (n.narrower ?? []) as Json[]) walk(c);
    };
    for (const n of j.hasTopConcept as Json[]) walk(n);
  }
  for (const k of ['schulfaecher', 'hochschulfaecher']) {
    for (const e of (j[k] ?? []) as Json[]) {
      werte.push({ code: String(e.id), label: e.label, altLabels: liste(e.alt), verweise: e.uri ? [{ art: 'uri', uri: e.uri }] : [] });
    }
  }
  const definition = de(j.description) ?? j.beschreibung;
  return { id, label: de(j.title) ?? j.titel ?? id, ...(definition ? { definition } : {}), quelle: 'crosswalk', werte };
}

/**
 * Vokabulardateien, die das Register nennt (Handlungen, Hilfen, Lösungsweg, Evidenzmethode, Typisierung): `datei` liegt
 * unter data/fmt4/vokabulare; `vokabular` wählt ein Vokabular einer Sammeldatei (`vocabularies`).
 */
function dateiVokabular(dataDir: string, datei: string, vokabular?: string, id = vokabular && `typisierung:${vokabular}`): Vokabular {
  const j = lies(path.join(dataDir, 'fmt4', 'vokabulare', datei));
  const v = vokabular ? (j.vocabularies as Json[]).find((x) => x.id === vokabular) : j;
  if (!v) throw new Error(`FMT 4.1: Vokabular ${vokabular} fehlt in ${datei}`);
  const alias = (a: unknown): string | undefined => (typeof a === 'string' ? a : (a as Json | null)?.label_de);
  return {
    id: id || String(v.id),
    label: v.label_de ?? v.id,
    ...(v.notes_de ? { definition: v.notes_de } : {}),
    quelle: 'vokabulardatei',
    werte: (v.terms as Json[]).map((t) =>
      ohneLeere({
        code: t.id,
        label: t.pref_label_de ?? t.id,
        definition: t.definition_de,
        altLabels: ((t.aliases ?? []) as unknown[]).map(alias).filter((x): x is string => Boolean(x)),
        verweise: []
      })
    )
  };
}

/** W-Fragen der Systematik (data/vocab.json, `wfelder`) als Vokabular. */
function wFragenVokabular(dataDir: string): Vokabular {
  return {
    id: 'w-feld',
    label: 'W-Fragen der Planung',
    definition: 'Die neun Fragen, nach denen die Merkmale von Stunde und Methode geordnet sind.',
    quelle: 'register',
    werte: (lies(path.join(dataDir, 'vocab.json')).wfelder as Json[]).map((w) => ({ code: w.id, label: w.name, definition: w.frage, altLabels: [], verweise: [] }))
  };
}

/** Steuerlisten des Anfragevertrags ohne eigenes Schema (wie die Anfrage sie annimmt). */
const ANFRAGE_LISTEN: Vokabular[] = [
  {
    id: 'anfrage:modus',
    label: 'Planungsmodus',
    quelle: 'anfrage',
    werte: [
      { code: 'phase', label: 'einzelne Phase', altLabels: [], verweise: [] },
      { code: 'ablauf', label: 'Ablauf', altLabels: [], verweise: [] }
    ]
  },
  {
    id: 'anfrage:ohneSchrift',
    label: 'Was die Lernenden noch nicht können',
    quelle: 'anfrage',
    werte: [
      { code: 'lesen', label: 'Lesen', altLabels: [], verweise: [] },
      { code: 'schreiben', label: 'Schreiben', altLabels: [], verweise: [] }
    ]
  }
];

/** Aktive Ablaufmuster (data/fmt4/ablaufmuster.json) als Werte des Zieltyps: Code ist die Kennung der Kette. */
function ablaufmusterVokabular(basis: string): Vokabular {
  const j = lies(path.join(basis, 'ablaufmuster.json'));
  return {
    id: 'ablaufmuster',
    label: 'Ablaufmuster (Zieltyp)',
    quelle: 'register',
    werte: (j.muster as Json[])
      .filter((m) => m.status === 'aktiv' && m.kette_2_1)
      .map((m) => ({ code: m.kette_2_1, label: m.label, definition: `${(m.ereignisse as Json[]).map((e) => e.label).join(' → ')}.`, altLabels: [], verweise: [] }))
  };
}

/** Ansatzfamilien des Registers mit Beschreibung und Kennzeichen; `keiner`, wenn keine passt. */
function ansatzfamilienVokabular(basis: string): Vokabular {
  const j = lies(path.join(basis, 'ansatzregister.json'));
  return {
    id: 'ansatzfamilie',
    label: 'Ansatzfamilie',
    definition: 'Welcher didaktische Ansatz prägt die Stunde als Ganzes? Es zählt, was am Anfang steht, wer den Lernweg steuert, was die Lernenden hauptsächlich tun und ob das Ergebnis offen ist.',
    quelle: 'register',
    werte: [
      ...(j.ansaetze as Json[])
        .filter((a) => a.art === 'approach_family')
        .map((a) => ({
          code: a.id,
          label: a.name,
          definition: [a.beschreibung, a.kennzeichen?.length ? `Kennzeichen: ${a.kennzeichen.join('; ')}.` : ''].filter(Boolean).join(' '),
          altLabels: liste(a.alias),
          verweise: []
        })),
      { code: 'keiner', label: 'Kein Ansatz passt', definition: 'Kein Ansatz der Liste passt, oder der Text gibt dazu nichts her.', altLabels: [], verweise: [] }
    ]
  };
}

/**
 * Liest `<dataDir>/fmt4` (Facettenregister mit Anfragevertrag, Methodenprofile, Ablaufmuster) und alle Vokabulare:
 * jedes Schema von data/vocab.json mit seinen Gruppen, dazu die Crosswalk- und Vokabulardateien, die das Register nennt.
 */
export function loadFmt4Data(dataDir: string): Fmt4Data {
  const basis = path.join(dataDir, 'fmt4');
  const register = lies(path.join(basis, 'facetten.json'));
  const facetten = register.methoden_facetten as Facette[];
  const szenarioFacetten = register.szenario_facetten as Facette[];

  const vokabulare: Record<string, Vokabular> = {};
  const neu = (v: Vokabular) => {
    if (vokabulare[v.id]) throw new Error(`FMT 4.1: Vokabular ${v.id} doppelt`);
    vokabulare[v.id] = v;
  };
  vocabVokabulare(dataDir).forEach(neu);
  const vokabularVon: Record<string, string> = {};
  for (const f of [...facetten, ...szenarioFacetten]) {
    const v = f.vokabular as VokabularVerweis | null | undefined;
    if (!v) continue;
    let vok: Vokabular | undefined;
    if (v.quelle === 'vocab') {
      vok = vokabulare[v.gruppe ? `${v.schema}/${v.gruppe}` : v.schema];
      if (!vok) throw new Error(`FMT 4.1: ${f.id} verweist auf unbekanntes Schema ${v.schema}${v.gruppe ? '/' + v.gruppe : ''}`);
    } else if (v.quelle === 'crosswalk') {
      vok = crosswalkVokabular(dataDir, v.datei);
    } else if (v.quelle === 'datei') {
      vok = dateiVokabular(dataDir, v.datei, v.vokabular);
    } else if (v.quelle === 'ansatzregister') {
      vok = ansatzfamilienVokabular(basis);
    } else if (v.quelle === 'fmt4') {
      const werte = v.werte.map((code) => ({ code, label: code, altLabels: [], verweise: [] }));
      vok = { id: f.id, label: f.label, ...(f.definition ? { definition: f.definition } : {}), quelle: 'register', werte };
    } else {
      throw new Error(`FMT 4.1: ${f.id} hat unbekannte Vokabularquelle ${(v as { quelle: string }).quelle}`);
    }
    if (!vokabulare[vok.id]) neu(vok);
    vokabularVon[f.id] = vok.id;
  }
  neu(ablaufmusterVokabular(basis));
  ANFRAGE_LISTEN.forEach(neu);
  for (const { id } of lies(path.join(basis, 'vokabulare', 'angaben.json')).vocabularies as Json[]) neu(dateiVokabular(dataDir, 'angaben.json', id, id));
  neu(wFragenVokabular(dataDir));

  const methodenDir = path.join(basis, 'methoden');
  const methoden = fs
    .readdirSync(methodenDir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => lies(path.join(methodenDir, f)) as Profil);

  return {
    version: String(register.schema_version),
    facetten,
    szenarioFacetten,
    anfragevertrag: register.anfragevertrag as Anfragefeld[],
    szenarioVorgesehen: ((register.szenario_vorgesehen ?? []) as Array<{ id: string; label: string }>).map((f) => ({ id: f.id, label: f.label })),
    methoden,
    vokabulare,
    vokabularVon
  };
}

/** Ablaufmuster und Ansatzregister aus data/fmt4 (für `musterAnsicht`; der Build schreibt sie nach dist-data/muster.data.json). */
export function ladeMusterRegister(dataDir: string): MusterRegister {
  const m = lies(path.join(dataDir, 'fmt4', 'ablaufmuster.json'));
  const a = lies(path.join(dataDir, 'fmt4', 'ansatzregister.json'));
  return { regeln: m.regeln ?? {}, muster: m.muster ?? [], arten: a.arten ?? {}, ansaetze: a.ansaetze ?? [] };
}
