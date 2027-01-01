/**
 * Baukasten → Eingabevertrag FMT 3.0 (Entscheidung D8, Schritt 1).
 *
 * Bildet die Rahmenbedingungen aus Schritt 1 auf die Eingabe der Methodensuche ab (`{ id, text?, angaben }`, Vertrag
 * data/fmt4/suche/vertrag.json). Regeln:
 * - Nur ausdrücklich Genanntes: leere Felder bleiben leer. Der Text geht wörtlich als `text` mit (die Suche nutzt ihn
 *   nur für die Textnähe in der Rangfolge, nie für eine Lernhandlung, SR-22). Ausnahme (M8, Musterszenarien
 *   2026-12-03): Teilnehmerzahl und Zeit, die der Vorschlag im Text gelesen hat (`ausText`), gehen mit, solange das
 *   Feld leer ist, und tragen „aus deinem Text“; ein Feld geht immer vor.
 * - Nichts erfinden, nichts still reparieren: Werte außerhalb des Vertrags (keine ganze Zahl, außerhalb der Grenzen,
 *   unbekannter Begriff) werden nicht übertragen, sondern mit Grund genannt. Widersprechen sich zwei Felder, geht
 *   keines mit (Widerspruch).
 * - Was der Vertrag nicht kennt, wird nicht übertragen und als „nicht Teil der Prüfung“ geführt.
 * Rein, ohne Zugriff auf React oder Netz.
 */
import { RAUM_EIGENSCHAFT_KLARTEXT } from './rahmen.js';

export interface SuchkernPruefangaben {
  /** Klassenstufe oder Bildungsbereich nach dem Vertrag (Kategorie stufe). */
  stufe?: string;
  /** keins | solide (Kategorie vorwissen). */
  vorwissen?: string;
  /** Anzahl der Geräte für die Lernenden (ganze Zahl als Text) oder 'je_person'. */
  geraete?: string;
  /** Internetzugang: 'ja' | 'nein'; leer heißt nicht angegeben. */
  netz?: string;
  /** Können alle Lernenden lesen? 'ja' | 'nein'. */
  lesen?: string;
  /** Können alle Lernenden schreiben? 'ja' | 'nein'. */
  schreiben?: string;
  /** Zweck der Einheit (Suche 3.2.8, Kategorie zweck; wirkt nur auf die Rangfolge). */
  zweck?: string;
  /** Angaben, bei denen die Lehrkraft noch nicht sicher ist ('geraete', 'netz'): Verbindlichkeit rueckfrage. */
  unsicher?: string[];
}

/** Die Rahmenbedingungen aus Schritt 1, wie die Felder sie halten (leer heißt nicht angegeben). */
export interface SuchkernRahmen {
  /** Beschreibung des Vorhabens (Freitext). */
  text?: string;
  /** Lernhandlung (Vokabular actions). */
  handlung?: string;
  handlung2?: string;
  /** Klassengröße (Feld in „Mehr Angaben“). */
  klassengroesse?: string | number;
  /** Zeitbudget aus „Mehr Angaben“. */
  zeitMin?: number;
  /** Zeit aus „Fehlt noch“. */
  zeitErgaenzt?: string | number;
  termine?: string | number;
  lehrende?: number;
  /** Raumtyp (2.x) und die Eigenschaften, die die Oberfläche dazu angekreuzt zeigt. */
  raum?: string;
  raumBietet?: string[];
  /** Klartext eines Raumeigenschafts-Codes (für „nicht Teil der Prüfung“). */
  raumLabel?: (code: string) => string;
  ohneInternet?: boolean;
  ohneKI?: boolean;
  ohneSchrift?: string[];
  /** Verfügbare Technik (2.x, Schema technikbedarf). */
  technik?: string;
  /** Bildungsstufe (2.x). */
  bildungsstufe?: string;
  sprachniveau?: string;
  /** Vorwissen (2.x: gering | mittel | hoch). */
  vorwissen?: string;
  /** Angaben für die Prüfung (eigene Felder in Schritt 1). */
  pruef?: SuchkernPruefangaben;
  /** Weitere gesetzte Felder ohne Gegenstück im Vertrag (Feldname, Wert). */
  sonstige?: Array<{ feld: string; wert: string }>;
  /** Zahlen, die der letzte Vorschlag im Freitext gelesen hat (nur ausdrücklich genannte, keine Annahmen). */
  ausText?: { gruppe?: number; zeitMin?: number };
}

/** Feldname der Angaben, die aus dem Freitext stammen. */
export const AUS_TEXT = 'Aus deinem Text';

export interface SuchkernUebertragen {
  kategorie: string;
  wert: unknown;
  /** Feld des Baukastens, aus dem die Angabe kommt. */
  feld: string;
  /** Der übertragene Wert im Klartext. */
  klartext: string;
}

export interface SuchkernNichtTeil {
  feld: string;
  grund: string;
}

export interface SuchkernAbbildung {
  eingabe: { id: string; text?: string; angaben: Record<string, unknown>; verbindlichkeit?: Record<string, string> };
  uebertragen: SuchkernUebertragen[];
  nichtTeil: SuchkernNichtTeil[];
  hatHandlung: boolean;
}

export interface SuchkernKontext {
  /** Lernhandlungen des Vokabulars actions: Kennung → Label. */
  aktionen: ReadonlyMap<string, string>;
}

export const NICHT_TEIL = 'nicht Teil der Prüfung';
const TEXT_MAX = 4000;

/** Werte der Kategorie stufe in der Reihenfolge des Vertrags. */
export const STUFEN_3 = [
  'primar-1', 'primar-2', 'primar-3', 'primar-4',
  'sek1-5', 'sek1-6', 'sek1-7', 'sek1-8', 'sek1-9', 'sek1-10',
  'sek2-11', 'sek2-12', 'sek2-13',
  'beruf', 'hochschule', 'erwachsene', 'elementar'
];

const BEREICH: Record<string, string> = {
  primar: 'Primarstufe',
  sek1: 'Sekundarstufe I',
  sek2: 'Sekundarstufe II',
  beruf: 'Berufliche Bildung',
  hochschule: 'Hochschule',
  erwachsene: 'Erwachsenenbildung',
  elementar: 'Elementarbereich'
};

/** Klartext eines Werts der Kategorie stufe, z. B. „Sekundarstufe I, Klasse 7“. */
export function stufeLabel(w: string): string {
  const [bereich, klasse] = w.split('-');
  return klasse ? `${BEREICH[bereich] ?? bereich}, Klasse ${klasse}` : (BEREICH[w] ?? w);
}

/** Bildungsstufe 2.x → Bereich der Kategorie stufe (für eindeutige Bereiche ist das der Wert selbst). */
const STUFE_AUS_2X: Record<string, string> = {
  elementar: 'elementar',
  primar: 'primar',
  sek1: 'sek1',
  sek2: 'sek2',
  berufsbildung: 'beruf',
  hochschule: 'hochschule',
  erwachsenenbildung: 'erwachsene'
};
const bereichVon = (stufe: string) => stufe.split('-')[0];

export const VORWISSEN_3: Record<string, string> = { keins: 'kein Vorwissen', solide: 'solides Vorwissen' };
/** Raumeigenschaften des Vertrags mit Ergänzung 3.2 (bewegungsflaeche, aussenort, wandflaeche). */
const RAUM_3 = ['schreibplatz', 'stellflaeche', 'bewegungsflaeche', 'wandflaeche', 'aussenort', 'fachausstattung'];
const RAUM_KLARTEXT: Record<string, string> = RAUM_EIGENSCHAFT_KLARTEXT;

/** Zweck der Einheit (Suche 3.2.8, Ergänzung des Vertrags 3.2) mit Klartext. */
export const ZWECK_3: Record<string, string> = {
  einfuehren: 'Einführen',
  erarbeiten: 'Erarbeiten',
  ueben: 'Üben',
  wiederholen: 'Wiederholen',
  anwenden: 'Anwenden',
  reflektieren: 'Reflektieren',
  diagnose: 'Lernstand erheben',
  bewertung: 'Leistung bewerten'
};
/** Angaben, die die Lehrkraft als „noch nicht sicher“ markieren kann (Verbindlichkeit rueckfrage). */
export const UNSICHER_MOEGLICH: Record<string, string> = { geraete: 'Geräte', netz: 'Internet' };
export const UNSICHER_TEXT = 'noch nicht sicher: nicht geprüft, die Suche fragt nach';
const TECHNIK_3: Record<string, number | 'je_person'> = { 't-einzeln': 'je_person', 't-keine': 0 };

/**
 * Felder in Schritt 1, zu denen eine Rückfrage der Suche (`naechste_frage.merkmal`) oder ein Eingabefehler
 * (`kategorie`) springt. Für die Sicherheitsvoraussetzungen (safety_cleared) kennt der Vertrag kein Feld.
 */
export const FELD = {
  handlung: 'suchkern-feld-handlung',
  handlung2: 'suchkern-feld-handlung2',
  klassengroesse: 'planner-feld-klassengroesse',
  zeit: 'planner-feld-zeit',
  raum: 'planner-feld-raum',
  lehrende: 'planner-feld-lehrende',
  termine: 'planner-feld-termine',
  stufe: 'suchkern-feld-stufe',
  vorwissen: 'suchkern-feld-vorwissen',
  geraete: 'suchkern-feld-geraete',
  netz: 'suchkern-feld-netz',
  lesen: 'suchkern-feld-lesen',
  schreiben: 'suchkern-feld-schreiben',
  ki: 'planner-feld-ohne-ki',
  sprachniveau: 'planner-feld-sprachniveau',
  text: 'planner-feld-text',
  zweck: 'suchkern-feld-zweck'
} as const;

export const SPRUNGZIEL: Record<string, string> = {
  // Merkmale der Rückfragen (ui_texte.rueckfragen, naechste_frage.merkmal)
  actions: FELD.handlung,
  participants: FELD.klassengroesse,
  available_time_seconds: FELD.zeit,
  resource_capabilities: FELD.raum,
  devices: FELD.geraete,
  network: FELD.netz,
  supports_writing: FELD.schreiben,
  supports_reading: FELD.lesen,
  supervisors: FELD.lehrende,
  prior_knowledge: FELD.vorwissen,
  education_context: FELD.stufe,
  // Kategorien des Vertrags (Eingabefehler)
  handlung: FELD.handlung,
  handlung2: FELD.handlung2,
  anzahl: FELD.klassengroesse,
  zeit: FELD.zeit,
  raum: FELD.raum,
  lehrende: FELD.lehrende,
  termine: FELD.termine,
  stufe: FELD.stufe,
  vorwissen: FELD.vorwissen,
  geraete: FELD.geraete,
  netz: FELD.netz,
  faehigkeit_lesen: FELD.lesen,
  faehigkeit_schreiben: FELD.schreiben,
  ki: FELD.ki,
  sprachniveau: FELD.sprachniveau,
  text: FELD.text,
  zweck: FELD.zweck,
  verbindlichkeit: FELD.geraete
};

const ganzzahl = (v: unknown, min: number, max: number): number | null => {
  if (v === undefined || v === null || v === '') return null;
  const s = typeof v === 'number' ? String(v) : String(v).trim();
  if (!/^-?\d+$/.test(s)) return NaN;
  const n = Number(s);
  return n >= min && n <= max ? n : NaN;
};

const gesetzt = (v: unknown) => v !== undefined && v !== null && v !== '';

/** Eigener Eintrag einer Tabelle; Schlüssel des Prototyps (constructor, toString, __proto__) zählen nicht. */
const eigen = <T>(tabelle: Record<string, T>, schluessel: string): T | undefined =>
  Object.hasOwn(tabelle, schluessel) ? tabelle[schluessel] : undefined;

export function abbildungSuchkern(r: SuchkernRahmen, k: SuchkernKontext): SuchkernAbbildung {
  const angaben: Record<string, unknown> = {};
  const uebertragen: SuchkernUebertragen[] = [];
  const nichtTeil: SuchkernNichtTeil[] = [];
  const setze = (kategorie: string, wert: unknown, feld: string, klartext: string) => {
    angaben[kategorie] = wert;
    uebertragen.push({ kategorie, wert, feld, klartext });
  };
  const nicht = (feld: string, grund: string) => nichtTeil.push({ feld, grund });
  const widerspruch = (a: string, b: string) => `Widerspruch zwischen „${a}“ und „${b}“; keine der beiden Angaben geht in die Prüfung ein.`;
  const ungueltig = (grenzen: string) => `keine ganze Zahl ${grenzen}; nicht übertragen`;

  // Lernhandlung(en): nur aus dem Vokabular, nie aus dem Text.
  if (gesetzt(r.handlung)) {
    const label = k.aktionen.get(r.handlung!);
    if (label) setze('handlung', r.handlung, 'Lernhandlung', label);
    else nicht('Lernhandlung', 'unbekannte Lernhandlung; nicht übertragen');
  }
  if (gesetzt(r.handlung2)) {
    const label = k.aktionen.get(r.handlung2!);
    if (!label) nicht('Zweite Lernhandlung', 'unbekannte Lernhandlung; nicht übertragen');
    else if (!Object.hasOwn(angaben, 'handlung')) nicht('Zweite Lernhandlung', 'ohne erste Lernhandlung nicht übertragen');
    else if (r.handlung2 === r.handlung) nicht('Zweite Lernhandlung', 'gleich der ersten Lernhandlung; nicht übertragen');
    else setze('handlung2', r.handlung2, 'Zweite Lernhandlung', label);
  }

  // Lerngruppe und Zeit
  const anzahl = ganzzahl(r.klassengroesse, 1, 100000);
  if (anzahl !== null) {
    if (Number.isNaN(anzahl)) nicht('Klassengröße', ungueltig('von 1 bis 100000'));
    else setze('anzahl', anzahl, 'Klassengröße', `${anzahl} Lernende`);
  }
  const textGruppe = ganzzahl(r.ausText?.gruppe, 1, 100000);
  if (anzahl === null && textGruppe !== null && !Number.isNaN(textGruppe)) setze('anzahl', textGruppe, AUS_TEXT, `${textGruppe} Lernende (aus deinem Text)`);
  // Zwei Zeitfelder: Ungültiges wird je Feld genannt; gilt nur eines, geht es mit; zwei verschiedene gültige widersprechen sich.
  const zeitA = ganzzahl(r.zeitMin, 1, 100000);
  const zeitB = ganzzahl(r.zeitErgaenzt, 1, 100000);
  if (zeitA !== null && Number.isNaN(zeitA)) nicht('Zeitbudget', ungueltig('von 1 bis 100000'));
  if (zeitB !== null && Number.isNaN(zeitB)) nicht('Zeit', ungueltig('von 1 bis 100000'));
  const zeitBudget = zeitA !== null && !Number.isNaN(zeitA) ? zeitA : null;
  const zeitErgaenzt = zeitB !== null && !Number.isNaN(zeitB) ? zeitB : null;
  if (zeitBudget !== null && zeitErgaenzt !== null && zeitBudget !== zeitErgaenzt) {
    nicht('Zeit', widerspruch(`Zeitbudget ${zeitBudget} Minuten`, `Zeit ${zeitErgaenzt} Minuten`));
  } else if (zeitBudget !== null) setze('zeit', zeitBudget, 'Zeitbudget', `${zeitBudget} Minuten`);
  else if (zeitErgaenzt !== null) setze('zeit', zeitErgaenzt, 'Zeit', `${zeitErgaenzt} Minuten`);
  else if (zeitA === null && zeitB === null) {
    const textZeit = ganzzahl(r.ausText?.zeitMin, 1, 100000);
    if (textZeit !== null && !Number.isNaN(textZeit)) setze('zeit', textZeit, AUS_TEXT, `${textZeit} Minuten (aus deinem Text)`);
  }
  const termine = ganzzahl(r.termine, 1, 1000);
  if (termine !== null) {
    if (Number.isNaN(termine)) nicht('Termine', ungueltig('von 1 bis 1000'));
    else setze('termine', termine, 'Termine', `${termine} ${termine === 1 ? 'Termin' : 'Termine'}`);
  }
  const lehrende = ganzzahl(r.lehrende, 0, 1000);
  if (lehrende !== null) {
    if (Number.isNaN(lehrende)) nicht('Anzahl Lehrende', ungueltig('von 0 bis 1000'));
    else setze('lehrende', lehrende, 'Anzahl Lehrende', `${lehrende} ${lehrende === 1 ? 'Lehrende Person' : 'Lehrende'}`);
  }

  // Raum: nur mit gewähltem Raum; nur die Eigenschaften, die der Vertrag kennt.
  if (gesetzt(r.raum)) {
    const bietet = r.raumBietet ?? [];
    const bekannt = RAUM_3.filter((x) => bietet.includes(x));
    for (const x of bietet.filter((y) => !RAUM_3.includes(y))) nicht(`Raum: ${r.raumLabel ? r.raumLabel(x) : (eigen(RAUM_EIGENSCHAFT_KLARTEXT, x) ?? x)}`, NICHT_TEIL);
    if (bekannt.length) setze('raum', bekannt, 'Raum', bekannt.map((x) => RAUM_KLARTEXT[x]).join(', '));
    else nicht('Raum', 'ohne angekreuzte Eigenschaft: keine Raumangabe für die Prüfung');
  }

  const p = r.pruef ?? {};

  // Geräte: Technik 2.x (nur eindeutige Stufen) und Anzahl der Geräte.
  const technik = gesetzt(r.technik) ? eigen(TECHNIK_3, r.technik!) : null;
  if (technik === undefined) nicht('Verfügbare Technik', 'ohne Anzahl der Geräte für die Lernenden; bitte unter „Geräte für die Lernenden“ angeben');
  let geraete: number | 'je_person' | null = null;
  if (gesetzt(p.geraete)) {
    if (p.geraete === 'je_person') geraete = 'je_person';
    else {
      const n = ganzzahl(p.geraete, 0, 100000);
      if (n === null || Number.isNaN(n)) nicht('Geräte für die Lernenden', ungueltig('von 0 bis 100000'));
      else geraete = n;
    }
  }
  const geraeteText = (g: number | 'je_person') => (g === 'je_person' ? 'ein Gerät je Person' : `${g} ${g === 1 ? 'Gerät' : 'Geräte'}`);
  if (geraete !== null && technik !== null && technik !== undefined && geraete !== technik) {
    nicht('Geräte', widerspruch('Verfügbare Technik', 'Geräte für die Lernenden'));
  } else if (geraete !== null) setze('geraete', geraete, 'Geräte für die Lernenden', geraeteText(geraete));
  else if (technik !== null && technik !== undefined) setze('geraete', technik, 'Verfügbare Technik', geraeteText(technik));

  // Ja/Nein-Angaben: ein Häkchen „ohne …“ ist ein Nein; das Prüffeld kann Ja oder Nein sagen. Ein anderer Wert (z. B. „JA“)
  // wird nicht gedeutet, sondern genannt; ein Häkchen gilt dann allein.
  const janein = (kategorie: string, feld: string, hakenFeld: string, haken: boolean, wert: string | undefined, ja: string, nein: string) => {
    const aus = wert === 'ja' ? true : wert === 'nein' ? false : null;
    if (aus === null && gesetzt(wert)) nicht(feld, 'unbekannter Wert (zulässig: ja, nein); nicht übertragen');
    if (haken && aus === true) return nicht(feld, widerspruch(hakenFeld, `${feld}: ja`));
    const v = aus ?? (haken ? false : null);
    if (v !== null) setze(kategorie, v, aus !== null ? feld : hakenFeld, v ? ja : nein);
  };
  janein('netz', 'Internetzugang', 'Ohne Internet / Offline', Boolean(r.ohneInternet), p.netz, 'Internet vorhanden', 'kein Internet');
  const ohneSchrift = r.ohneSchrift ?? [];
  janein('faehigkeit_lesen', 'Alle können lesen', 'Die Lernenden können noch nicht lesen', ohneSchrift.includes('lesen'), p.lesen, 'alle können lesen', 'nicht alle können lesen');
  janein('faehigkeit_schreiben', 'Alle können schreiben', 'Die Lernenden können noch nicht schreiben', ohneSchrift.includes('schreiben'), p.schreiben, 'alle können schreiben', 'nicht alle können schreiben');
  if (r.ohneKI) setze('ki', false, 'Ohne KI-Methoden im Unterricht', 'kein KI-Einsatz');

  // Stufe: Klassenstufe aus dem Prüffeld; aus der Bildungsstufe 2.x nur eindeutige Bereiche.
  const bereich2x = gesetzt(r.bildungsstufe) ? eigen(STUFE_AUS_2X, r.bildungsstufe!) : undefined;
  if (gesetzt(p.stufe)) {
    if (!STUFEN_3.includes(p.stufe!)) nicht('Klassenstufe', 'unbekannte Stufe; nicht übertragen');
    else if (bereich2x && bereich2x !== bereichVon(p.stufe!)) nicht('Klassenstufe', widerspruch('Bildungsstufe', 'Klassenstufe'));
    else setze('stufe', p.stufe, 'Klassenstufe', stufeLabel(p.stufe!));
  } else if (gesetzt(r.bildungsstufe)) {
    if (bereich2x && STUFEN_3.includes(bereich2x)) setze('stufe', bereich2x, 'Bildungsstufe', stufeLabel(bereich2x));
    else if (bereich2x) nicht('Bildungsstufe', 'für die Prüfung fehlt die Klassenstufe; bitte unter „Klassenstufe“ angeben');
    else nicht('Bildungsstufe', NICHT_TEIL);
  }

  // Vorwissen: eigene Skala in 3.0 (keins, solide); die Skala aus 2.x geht nicht mit.
  if (gesetzt(p.vorwissen)) {
    const vorwissen = eigen(VORWISSEN_3, p.vorwissen!);
    if (vorwissen !== undefined) setze('vorwissen', p.vorwissen, 'Vorwissen', vorwissen);
    else nicht('Vorwissen', 'unbekannter Wert; nicht übertragen');
  }
  if (gesetzt(r.vorwissen)) nicht('Vorwissen (Planung)', 'andere Skala als in der Prüfung; nicht übertragen, bitte unter „Vorwissen (für die Prüfung)“ angeben');

  if (gesetzt(r.sprachniveau)) {
    const s = r.sprachniveau!.toUpperCase();
    if (/^[ABC][12]$/.test(s)) setze('sprachniveau', s, 'Sprachniveau', s);
    else nicht('Sprachniveau', 'unbekannter Wert; nicht übertragen');
  }

  if (gesetzt(p.zweck)) {
    const zweck = eigen(ZWECK_3, p.zweck!);
    if (zweck !== undefined) setze('zweck', p.zweck, 'Zweck der Einheit', zweck);
    else nicht('Zweck der Einheit', 'unbekannter Wert; nicht übertragen');
  }

  for (const s of r.sonstige ?? []) if (gesetzt(s.wert)) nicht(s.feld, NICHT_TEIL);

  // Verbindlichkeit (Suche 3.2.8): „noch nicht sicher“ nur für eine übertragene Angabe; sonst bleibt alles Bedingung.
  const verbindlichkeit: Record<string, string> = {};
  for (const kat of p.unsicher ?? []) {
    // Nur wenn der Wert aus dem Prüffeld selbst stammt (nicht aus „Verfügbare Technik“ oder „Ohne Internet“): sonst wäre der
    // Haken unsichtbar und nicht abwählbar.
    const u0 = uebertragen.find((x) => x.kategorie === kat);
    const ausFeld = kat === 'geraete' ? u0?.feld === 'Geräte für die Lernenden' : u0?.feld === 'Internetzugang';
    if (!Object.hasOwn(UNSICHER_MOEGLICH, kat) || !Object.hasOwn(angaben, kat) || !ausFeld) continue;
    verbindlichkeit[kat] = 'rueckfrage';
    const u = uebertragen.find((x) => x.kategorie === kat);
    if (u) u.klartext = `${u.klartext} (${UNSICHER_TEXT})`;
  }

  // Text zuletzt: wörtlich, nur innerhalb der Grenze des Vertrags.
  const text = r.text?.trim() ? r.text : undefined;
  if (text !== undefined && text.length > TEXT_MAX) nicht('Beschreibung', `länger als ${TEXT_MAX} Zeichen; nicht übertragen (nicht gekürzt)`);

  // Reihenfolge der Angaben: die der Felder in Schritt 1 (Reihenfolge der setze-Aufrufe oben), nicht die der Kategorien im
  // Vertrag. Sie ist die Reihenfolge der Paare und geht so in die Antwort ein (original_input).
  return {
    eingabe: {
      id: 'baukasten',
      ...(text !== undefined && text.length <= TEXT_MAX ? { text } : {}),
      angaben,
      ...(Object.keys(verbindlichkeit).length ? { verbindlichkeit } : {})
    },
    uebertragen,
    nichtTeil,
    hatHandlung: Object.hasOwn(angaben, 'handlung')
  };
}
