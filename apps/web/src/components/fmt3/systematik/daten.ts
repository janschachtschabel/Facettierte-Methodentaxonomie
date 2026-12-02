import { fmt3 } from '@fmt/core';

/**
 * Berechnungen der Systematik-Seite aus dem FMT-3.0-Bündel. Alle Zahlen kommen aus den Daten; fest stehen hier nur
 * Klartexte, die die Pakete nicht maschinenlesbar liefern (kommentiert mit ihrer Quelle).
 */

type Bundle = fmt3.Fmt3Bundle;
type SichtId = fmt3.SichtId;

/* ---------- Träger ---------- */

/**
 * Klartext der Trägertypen (subject_types der Merkmale). Die Kennungen stammen aus merkmale_3.0.json; die deutschen
 * Namen folgen den Definitionen der Merkmale in Taxonomie_F01_F55_3.0.md (z. B. F13/F14 „Personenmenge“, F43
 * „Ressourcenbindung“, F35 „Ablaufknoten“). Ein Typ ohne Eintrag erscheint mit seiner Kennung.
 */
export const TRAEGER_KLARTEXT: Record<string, string> = {
  goal: 'Ziel',
  contribution: 'Zielbeitrag',
  performance: 'Leistung (Handlung einer Person)',
  participant_set: 'Personenmenge',
  actor: 'Akteur',
  participation_agreement: 'Teilnahmeauftrag',
  participation_condition: 'Bedingung der Beteiligung',
  participation_relation: 'Teilnahmebeziehung',
  activity: 'Aktivität',
  interaction: 'Austausch',
  pattern_variant: 'Mustervariante',
  pattern_occurrence: 'Musterverwendung',
  task: 'Aufgabe',
  content: 'Inhalt',
  material: 'Material',
  representation: 'Darstellung',
  resource: 'Ressource',
  resource_use: 'Ressourcennutzung',
  reservation: 'Ressourcenbindung',
  preparation: 'Vorbereitung',
  feedback_event: 'Rückmeldung',
  evidence_plan: 'Erhebungsplan',
  evidence_record: 'Nachweis',
  assessment_agreement: 'Beurteilungsauftrag',
  assessment_event: 'Beurteilung',
  observation: 'Beobachtung',
  workflow_node: 'Ablaufknoten',
  workflow_relation: 'Ablaufbeziehung',
  repeat_node: 'Wiederholungsknoten',
  support_action: 'Hilfe',
  support_policy: 'Zulässigkeit einer Hilfe',
  adaptation: 'Anpassung',
  condition: 'Bedingung',
  decision_agreement: 'Entscheidungsrecht'
};

export const traegerKlartext = (typ: string) => TRAEGER_KLARTEXT[typ] ?? typ;

/**
 * Gruppen von Trägertypen für die Grafik „Woran hängt eine Aussage?“. Die Gruppierung ist eine Lesehilfe dieser
 * Seite (keine Kategorie der Taxonomie); jeder Trägertyp der Daten gehört zu genau einer Gruppe, unbekannte Typen
 * landen in „Weitere Träger“ und gehen nicht verloren.
 */
export const TRAEGER_GRUPPEN: Array<{ id: string; label: string; typen: string[] }> = [
  { id: 'ziel', label: 'Ziel', typen: ['goal', 'contribution'] },
  { id: 'leistung', label: 'Leistung und Handlung', typen: ['performance'] },
  { id: 'personen', label: 'Personen und Personenmengen', typen: ['participant_set', 'actor'] },
  { id: 'teilnahme', label: 'Teilnahme', typen: ['participation_agreement', 'participation_condition', 'participation_relation'] },
  { id: 'aktivitaet', label: 'Aktivität, Austausch und Muster', typen: ['activity', 'interaction', 'pattern_variant', 'pattern_occurrence'] },
  { id: 'aufgabe', label: 'Aufgabe und Inhalt', typen: ['task', 'content'] },
  { id: 'material', label: 'Material und Darstellung', typen: ['material', 'representation'] },
  { id: 'ressource', label: 'Ressource', typen: ['resource', 'resource_use', 'reservation', 'preparation'] },
  {
    id: 'rueckmeldung',
    label: 'Rückmeldung und Erhebung',
    typen: ['feedback_event', 'evidence_plan', 'evidence_record', 'assessment_agreement', 'assessment_event', 'observation']
  },
  { id: 'ablauf', label: 'Ablaufknoten', typen: ['workflow_node', 'workflow_relation', 'repeat_node'] },
  { id: 'anpassung', label: 'Hilfe und Anpassung', typen: ['support_action', 'support_policy', 'adaptation'] },
  { id: 'bedingung', label: 'Bedingung und Entscheidungsrecht', typen: ['condition', 'decision_agreement'] }
];

export interface MerkmalMarke {
  id: string;
  label: string;
  sicht: SichtId;
}

export interface TraegerGruppe {
  id: string;
  label: string;
  /** Trägertypen dieser Gruppe, die in den Daten vorkommen. */
  typen: string[];
  /** Merkmale mit mindestens einem Trägertyp der Gruppe (jedes Merkmal einmal), nach Kennung. */
  merkmale: MerkmalMarke[];
}

/** Standardsicht je Merkmal. */
export function sichtVon(b: Pick<Bundle, 'sichten'>): Map<string, SichtId> {
  return new Map(b.sichten.assignments.map((z) => [z.attribute_id, z.default_view]));
}

export const nummer = (id: string) => Number(id.replace(/\D/g, '')) || 0;

/** Trägergruppen mit ihren Merkmalen, nach Zahl der Merkmale absteigend; leere Gruppen fallen weg. */
export function traegerGruppen(b: Pick<Bundle, 'merkmale' | 'sichten'>): TraegerGruppe[] {
  const sicht = sichtVon(b);
  const gruppeVon = new Map(TRAEGER_GRUPPEN.flatMap((g) => g.typen.map((t) => [t, g.id] as const)));
  const gruppen = new Map<string, { label: string; typen: Set<string>; merkmale: Map<string, MerkmalMarke> }>();
  const hole = (id: string, label: string) => {
    if (!gruppen.has(id)) gruppen.set(id, { label, typen: new Set(), merkmale: new Map() });
    return gruppen.get(id)!;
  };
  for (const g of TRAEGER_GRUPPEN) hole(g.id, g.label);
  for (const m of b.merkmale) {
    for (const t of m.subject_types) {
      const gid = gruppeVon.get(t) ?? 'weitere';
      const g = hole(gid, 'Weitere Träger');
      g.typen.add(t);
      g.merkmale.set(m.id, { id: m.id, label: m.label_de, sicht: sicht.get(m.id) ?? 'activities' });
    }
  }
  return [...gruppen.entries()]
    .filter(([, g]) => g.merkmale.size > 0)
    .map(([id, g]) => ({
      id,
      label: g.label,
      typen: [...g.typen],
      merkmale: [...g.merkmale.values()].sort((x, y) => nummer(x.id) - nummer(y.id))
    }))
    .sort((x, y) => y.merkmale.length - x.merkmale.length || TRAEGER_GRUPPEN.findIndex((g) => g.id === x.id) - TRAEGER_GRUPPEN.findIndex((g) => g.id === y.id));
}

/* ---------- Aussagen der Methodendatenbank ---------- */

/** Zahl der Aussagen je Merkmal über alle Methoden. */
export function aussagenJeMerkmal(b: Pick<Bundle, 'methoden'>): Map<string, number> {
  const je = new Map<string, number>();
  for (const m of b.methoden) for (const a of m.merkmale) je.set(a.merkmal, (je.get(a.merkmal) ?? 0) + 1);
  return je;
}

export interface Bestand {
  eintraege: number;
  aussagen: number;
  geprueft: number;
  ungeprueft: number;
  merkmaleMitAussagen: number;
  rollen: Record<string, number>;
  bedingungenHart: number;
  bedingungenWeich: number;
  suchfaehig: Record<string, number>;
  kurationspunkte: number;
  /** Einträge, die laut Kurationsliste als Hilfe (F21) statt als Methode zu führen sind. */
  alsHilfe: number;
}

/** Zahlen zum Stand der Methodendatenbank. */
export function bestand(b: Pick<Bundle, 'methoden'>): Bestand {
  const rollen: Record<string, number> = {};
  let aussagen = 0;
  let geprueft = 0;
  let hart = 0;
  let weich = 0;
  const suchfaehig: Record<string, number> = { pilot: 0, vorschlag: 0, nein: 0 };
  let kp = 0;
  let alsHilfe = 0;
  for (const m of b.methoden) {
    suchfaehig[m.suchfaehig] = (suchfaehig[m.suchfaehig] ?? 0) + 1;
    kp += m.kuration_offen.length;
    if (m.kuration_offen.some((k) => /^Als Hilfe/.test(k))) alsHilfe++;
    for (const a of m.merkmale) {
      aussagen++;
      if (a.review === 'reviewed') geprueft++;
      rollen[a.rolle] = (rollen[a.rolle] ?? 0) + 1;
      if (a.rolle === 'bedingung' && a.kraft === 'hart') hart++;
      if (a.rolle === 'bedingung' && a.kraft === 'weich') weich++;
    }
  }
  return {
    eintraege: b.methoden.length,
    aussagen,
    geprueft,
    ungeprueft: aussagen - geprueft,
    merkmaleMitAussagen: aussagenJeMerkmal(b).size,
    rollen,
    bedingungenHart: hart,
    bedingungenWeich: weich,
    suchfaehig,
    kurationspunkte: kp,
    alsHilfe
  };
}

/**
 * Offene Kurationspunkte, nach Art zusammengefasst: Text vor dem ersten Doppelpunkt, ohne die Feldliste
 * („weicht ab bei raumbedarf, …“) und ohne die Nummer der Zusammenführung. Absteigend nach Zahl der Einträge.
 */
export function kurationsArten(b: Pick<Bundle, 'methoden'>): Array<{ art: string; eintraege: number }> {
  const je = new Map<string, number>();
  for (const m of b.methoden) {
    const arten = new Set(
      m.kuration_offen.map((k) =>
        k
          .split(':')[0]
          .replace(/\s+bei\s+.*$/, '')
          .replace(/\s+Z\d+\s+/, ' ')
          .replace(/\s*\(.*\)\s*$/, '')
          .trim()
      )
    );
    for (const a of arten) je.set(a, (je.get(a) ?? 0) + 1);
  }
  return [...je.entries()].map(([art, eintraege]) => ({ art, eintraege })).sort((x, y) => y.eintraege - x.eintraege || x.art.localeCompare(y.art, 'de'));
}

/* ---------- Anfrage: Verbindlichkeit der Kategorien ---------- */

export interface Verbindlichkeiten {
  kategorien: number;
  hart: number;
  weich: number;
  kontext: number;
}

/**
 * Wie die Kategorien des Eingabevertrags nach der Projektion binden (regeln/projektion_3.0.json, Feld kraft):
 * „hart“ und „fakt/hart“ binden, „weich“ ist eine Präferenz, „kontext“ wird weitergereicht und nicht geprüft.
 */
export function verbindlichkeiten(b: Pick<Bundle, 'regeln'>): Verbindlichkeiten {
  const eingabe = (b.regeln.projektion as { eingabe?: Record<string, { kraft?: string }> }).eingabe ?? {};
  const werte = Object.values(eingabe);
  const zaehle = (f: (k: string) => boolean) => werte.filter((v) => f(String(v.kraft ?? ''))).length;
  return {
    kategorien: werte.length,
    hart: zaehle((k) => k.includes('hart')),
    weich: zaehle((k) => k === 'weich'),
    kontext: zaehle((k) => k === 'kontext')
  };
}

/** Status, die ein Plan je Anspruch zurückmeldet (document_3.0.schema.json, plan.claim_responses.status). */
export function planStatus(b: Pick<Bundle, 'schemas'>): string[] {
  const doc = b.schemas['document_3.0.schema.json'] as
    | { $defs?: { plan?: { properties?: { claim_responses?: { items?: { properties?: { status?: { enum?: string[] } } } } } } } }
    | undefined;
  return doc?.$defs?.plan?.properties?.claim_responses?.items?.properties?.status?.enum ?? [];
}

/** Klartext der Planstatus. */
export const PLAN_STATUS_KLARTEXT: Record<string, string> = {
  satisfied: 'erfüllt',
  violated: 'verletzt',
  unknown: 'unbekannt',
  not_checked: 'nicht geprüft',
  conditional: 'bedingt'
};

/* ---------- Werttyp ---------- */

/** Werttyp eines Merkmals im Klartext, mit Vokabular. */
export function werttypKlartext(m: fmt3.Merkmal3, b: Pick<Bundle, 'vokabulare'>): string {
  const vt = m.value_type;
  switch (vt.kind) {
    case 'text':
      return 'freier Text';
    case 'string':
      return 'Zeichenkette';
    case 'count':
      return 'Anzahl';
    case 'id_ref':
      return 'Verweis auf eine Kennung';
    case 'term_ref': {
      const v = b.vokabulare.find((x) => x.id === vt.vocabulary_id);
      return `Begriff aus „${v?.label_de ?? vt.vocabulary_id}“`;
    }
    case 'record':
      return vt.record_type ? `Datensatz (${vt.record_type})` : 'Datensatz';
    default:
      return String(vt.kind);
  }
}

/* ---------- Altbestand: Felder aus FMT 2.1 ---------- */

/**
 * Abbildung der Felder aus FMT 2.1 auf FMT 3.0, wörtlich aus NACHTRAG_METHODENDATENBANK_3.0.md, Abschnitt
 * „Abbildung der Felder aus 2.1“ (die Pakete liefern sie nicht maschinenlesbar).
 */
export const FELDER_2_1: Array<{ feld: string; merkmal: string; rolle: string }> = [
  { feld: 'Pilotsetzung bzw. Handlungsart 2.3', merkmal: 'F03 Lernhandlung (Vokabular actions)', rolle: 'Angebot; Setzung oder Vorschlag' },
  { feld: 'gruppeMin, gruppeMax', merkmal: 'F14 Anzahl (max: null = keine Obergrenze)', rolle: 'Bedingung, hart' },
  { feld: 'dauerMin, dauerMax', merkmal: 'F37 Dauer (Mindestdauer bindet)', rolle: 'Bedingung, hart' },
  {
    feld: 'raumbedarf',
    merkmal: 'F40 Ressourcenleistung (cap.work_surface, cap.standing_surface, cap.movement_space; Wandfläche, Fachausstattung, Außenort als lokale Begriffe)',
    rolle: 'Bedingung, hart'
  },
  { feld: 'schriftbedarf', merkmal: 'F15 Personenfähigkeit (cap.create_text, cap.read_content)', rolle: 'Bedingung, hart' },
  { feld: 'technik', merkmal: 'F41 Kapazität (Gerät je Person oder je Gruppe) bzw. F40 cap.visual_output', rolle: 'Bedingung, hart' },
  { feld: 'internet', merkmal: 'F40 cap.network_access', rolle: 'Bedingung, hart' },
  { feld: 'ki', merkmal: 'F44 Bedingung KI-Nutzung', rolle: 'Angebot' },
  { feld: 'termineMin', merkmal: 'F39 Wiederholung', rolle: 'Hinweis' },
  { feld: 'interaktion', merkmal: 'F18 Gruppierung; F19 Austausch abgeleitet', rolle: 'Angebot' },
  { feld: 'repraesentation, raumzeit, aufgabe (Wissensart)', merkmal: 'F24, F26, F27, F48', rolle: 'Angebot' },
  { feld: 'lernfunktion, engagement, weltbezug, anleitung', merkmal: 'F47 Klassifikation (Altwert)', rolle: 'Interpretation' },
  { feld: 'reichweite', merkmal: 'F46 Granularität (r1, r2 → activity; r3 → sequence; r4 → programme)', rolle: 'abgeleitet' }
];

/** Merkmale je alter Facette (legacy_facet_ids), Facetten in Sortierfolge A1 … D2. */
export function facettenZuMerkmalen(b: Pick<Bundle, 'merkmale'>): Array<{ facette: string; merkmale: Array<{ id: string; label: string }> }> {
  const je = new Map<string, Array<{ id: string; label: string }>>();
  for (const m of b.merkmale) for (const f of m.legacy_facet_ids) {
    if (!je.has(f)) je.set(f, []);
    je.get(f)!.push({ id: m.id, label: m.label_de });
  }
  return [...je.entries()].sort(([x], [y]) => x.localeCompare(y)).map(([facette, merkmale]) => ({ facette, merkmale }));
}

/* ---------- Kuration: was als Nächstes kommt ---------- */

/** Reihenfolge der Kuration, wörtlich aus UEBERGABE_APP.md, Abschnitt 5. */
export const KURATION_REIHENFOLGE = [
  'Engpass-Prüfliste',
  'Lernhandlung, Gruppengröße, Dauer, Raum, Geräte, Lese- und Schreibbedarf je Methode',
  'Methodenarten, die im Pilot fehlen',
  'Evidenz, erst danach prüfbar (Q-K06)'
];

/* ---------- Oberflächenregeln ---------- */

/**
 * Prüft einen Text auf verbotene Wendungen (ui_texte_3.0.json): Wortanfang gleich der Wendung, auch in
 * Zusammensetzungen am Wortende („Lernwirksamkeit“) und mit Beugungsendung; erlaubte Ausnahmen werden vorher
 * entfernt. Liefert die gefundenen Stellen.
 */
export function verboteneWendungen(text: string, verboten: string[], ausnahmen: string[]): string[] {
  let t = text;
  for (const a of ausnahmen) t = t.split(a).join(' ');
  const woerter = t.toLowerCase().match(/[a-zäöüß]+/g) ?? [];
  const treffer: string[] = [];
  const endung = '(e|en|er|es|em|n|s|r)?';
  for (const w of verboten) {
    const teile = w.toLowerCase().split(/\s+/);
    const re = teile.map((x, i) => new RegExp(`^${i === 0 ? '[a-zäöüß]*' : ''}${x}${endung}$`));
    for (let i = 0; i + teile.length <= woerter.length; i++) {
      if (re.every((r, j) => r.test(woerter[i + j]))) treffer.push(woerter.slice(i, i + teile.length).join(' '));
    }
  }
  return treffer;
}
