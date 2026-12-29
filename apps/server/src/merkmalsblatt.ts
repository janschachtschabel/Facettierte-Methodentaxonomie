import type { CatalogStore } from './catalog-store.js';

/**
 * Merkmalsblatt (2026-12-26): alles, was ein Sprachmodell braucht, um die Merkmale einer Stunde aus dem Text zu lesen,
 * an einer Stelle. Dasselbe Blatt steht im Auftrag an das Sprachmodell der App, in REST (GET /api/stundenmerkmale) und in
 * MCP (describe_vocabulary feld "stundenmerkmale"). Die Werte kommen aus dem Vokabular, die Regeln aus den Leseaufträgen,
 * mit denen gemessen wurde (evaluation/kettenfix/llm, evaluation/ansaetze/A-AUFTRAG.md).
 */

/** Die neun Kernmerkmale der Ablaufwahl (die übrigen gehen über das Feld merkmale ein), dazu der didaktische Ansatz des Registers und die direkt genannte Kette. */
export const MERKMALSBLATT_FELDER = [
  'ausgangspunkt',
  'arbeitsgegenstand',
  'hauptarbeitsform',
  'stundenprodukt',
  'stundenfunktion',
  'sozialform',
  'vorlauf',
  'zielart',
  'handlung',
  'ansatzfamilie',
  'kettennennung'
] as const;

/** Erklärung je Zielart; das Schema zielart führt nur Bezeichnungen. */
export const ZIELART_ERKLAERUNG: Record<string, string> = {
  fakten: 'Vokabeln, Begriffslisten, Merkwissen',
  konzepte: 'Begriffs- und Systemverständnis, z. B. Fotosynthese, Demokratie, Dichte',
  prozeduren: 'Rechen-, Übungs- und Verfahrenskompetenzen, z. B. Bruchrechnen, Rechtschreibung',
  problemloesen: 'offene Anwendungs- und Transferprobleme',
  bewegung: 'Bewegung und praktische Fertigkeit, z. B. Handstand, Sägen, Pipettieren',
  kondition: 'Ausdauer, Kraft, Schnelligkeit trainieren',
  urteilen: 'Streitfragen beurteilen, Werte abwägen, ein Werk betrachten',
  gestalten: 'Texte schreiben, gestalten, produzieren, programmieren',
  handlung: 'berufliche Handlung planen, ausführen und kontrollieren (Lernfeld, Arbeitsauftrag)',
  erfahrung: 'eigene Erfahrungen, Haltungen und das Miteinander reflektieren',
  simulation: 'in Rollen, Planspiel oder Simulation handeln und das auswerten',
  rezeption: 'einen Text, ein Werk oder ein Medium erschließen und deuten'
};

/** Frage je Feld, dessen Vokabular keine nennt. */
const FRAGE: Record<string, string> = {
  zielart: 'Welche Art von Lernziel hat die Stunde vor allem?',
  handlung: 'Was tun die Lernenden selbst vor allem (nicht die Lehrkraft)?',
  kettennennung: 'Welche Schrittfolge würde eine gute Lehrkraft mit diesen Zielen, dieser Lerngruppe und dieser Zeit tatsächlich durchlaufen?'
};

const HOECHSTENS: Record<string, number> = { ansatzfamilie: 2, kettennennung: 2 };

/** Leseregeln; sie gelten für alle Merkmale. */
export const MERKMALSBLATT_REGELN = [
  'Beschreibe die Hauptarbeit der Stunde, also den Teil mit der meisten Zeit, nicht Einstieg oder Abschluss.',
  'Gib für eine ganze Stunde oder Reihe zu jedem der neun Merkmale ausgangspunkt bis handlung genau einen Wert an, auch wenn er nur aus dem Zusammenhang erschlossen ist.',
  'Material, das nur Informationen liefert, ist beim arbeitsgegenstand sachinformation; der ausgangspunkt ist dann sachfrage.',
  'Die stundenfunktion ist nur dann ueben, vertiefung oder transfer, wenn der Inhalt laut Text schon erarbeitet ist.',
  'Die ansatzfamilie beschreibt die Stunde als Ganzes: höchstens zwei Werte, der wichtigere zuerst, keiner, wenn keiner passt. Einzelne Wörter reichen nicht: Gruppenarbeit allein ist noch nicht kooperativ, eine Anwendungsaufgabe nach einer Erklärung nicht problemorientiert.',
  'Die kettennennung vergleicht die ganze Stunde mit den Schrittfolgen der Ketten, unabhängig von den Merkmalen: die passendste zuerst, eine zweite nur, wenn sie ebenso gut passt. Eine Spezialkette (Peer-Review, Prüfungsvorbereitung, Flipped Q&A, Diagnostizieren) nur, wenn die Stunde wirklich dieses Format hat.'
] as const;

export interface BlattMerkmal {
  feld: string;
  label: string;
  frage: string;
  /** So viele Werte nimmt das Merkmal höchstens. */
  hoechstens: number;
  werte: Array<{ code: string; label: string; definition: string }>;
}

export interface Merkmalsblatt {
  hinweis: string;
  regeln: readonly string[];
  merkmale: BlattMerkmal[];
}

export function merkmalsblatt(store: CatalogStore): Merkmalsblatt {
  const merkmale = MERKMALSBLATT_FELDER.flatMap((feld): BlattMerkmal[] => {
    const v = store.vokabular.vokabular(feld);
    if (!v) return [];
    return [
      {
        feld,
        label: store.vokabular.uebersicht().anfragefelder.find((a) => a.feld === feld)?.label ?? v.label,
        // Die Definition eines Stundenmerkmals beginnt mit der Frage; was folgt, beschreibt den Aufbau der Daten.
        frage: FRAGE[feld] ?? v.definition?.match(/^[^?]*\?/)?.[0] ?? v.label,
        hoechstens: HOECHSTENS[feld] ?? 1,
        werte: v.werte.map((w) => ({ code: w.code, label: w.label, definition: w.definition ?? (feld === 'zielart' ? ZIELART_ERKLAERUNG[w.code] : undefined) ?? '' }))
      }
    ];
  });
  return {
    hinweis:
      'Merkmale einer Stunde mit allen möglichen Werten. Lies sie aus dem Text und gib sie bei plan_scenario in facetten, bei REST als Felder der Anfrage mit. ' +
      'Die ersten neun sind der Kern der Ablaufwahl; alle übrigen Merkmale (Feld merkmale, Werte unter describe_vocabulary feld elementmerkmale) gehen gewichtet in Ablauf- und Ansatzwahl ein. ansatzfamilie zählt bei ansatzVorschlaege neben den Merkmalen zur Hälfte und ändert den Ablauf nicht. ' +
      'kettennennung ist deine eigene Einschätzung des Ablaufs: Weicht sie von der Wahl aus den Merkmalen ab, steht sie in weitereKetten vorn (genannt: true).',
    regeln: MERKMALSBLATT_REGELN,
    merkmale
  };
}

/** Dasselbe Blatt als Text für den Auftrag an ein Sprachmodell. */
export function merkmalsblattText(store: CatalogStore): string {
  const { regeln, merkmale } = merkmalsblatt(store);
  return [
    'MERKMALE DER STUNDE (jedes ist ein eigenes Feld der Antwort):',
    ...regeln.map((r) => `- ${r}`),
    ...merkmale.flatMap((m) => [
      `"${m.feld}": ${m.frage}${m.hoechstens > 1 ? ` (Liste, höchstens ${m.hoechstens})` : ''}`,
      ...m.werte.map((w) => `  • "${w.code}" (${w.label}): ${w.definition}`)
    ])
  ].join('\n');
}
