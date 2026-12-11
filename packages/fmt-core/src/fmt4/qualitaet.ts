/**
 * Qualitätshinweise gegliedert (Literaturprüfung 11.12.2026, P20): die Freitexte unter beschreibung.qualitaetsrisiken
 * werden den drei Basisdimensionen der Unterrichtsqualität zugeordnet (Klieme, Praetorius u. a.: Klassenführung,
 * konstruktive Unterstützung, kognitive Aktivierung). Zuordnung je Text in data/entwurf/qualitaetshinweise.json (Sprachmodell,
 * ungeprüft); neue Texte ohne Eintrag über Wortmuster. Der Text bleibt unverändert.
 */
export type QualitaetsDimension = 'aktivierung' | 'unterstuetzung' | 'klassenfuehrung' | 'sonstiges';

export const DIMENSION_TEXT: Record<QualitaetsDimension, string> = {
  aktivierung: 'Kognitive Aktivierung',
  unterstuetzung: 'Konstruktive Unterstützung',
  klassenfuehrung: 'Klassenführung',
  sonstiges: 'Weitere Hinweise'
};

const MUSTER: Array<[QualitaetsDimension, RegExp]> = [
  ['klassenfuehrung', /zeit|stör|unruh|laut|chaos|organisa|übergang|disziplin|regel|ablenk|leerlauf|abschweif|zerfas|aus dem ruder|dauer|ausufer|logist|aufwand|lärm|durcheinander|technik|ausfall|zieht sich|repetitiv|große[nr]? gruppe|aufschieb|meilenstein/i],
  ['unterstuetzung', /überford|unterford|hilfe|scaffold|schwäch|angst|bloß|druck|klima|beschäm|frust|ausgrenz|dominier|zurückhalt|schüchtern|verunsicher|demotiv|vorwissen|überlast|bewert.*person|stigma|sicherheit|vertrau|ungleich|einzelne|still|auffang|belastend|erwünscht|einheitliches tempo|selbstregulation|zu komplex|für die stufe|überladen|einführung|moralis|befremd|rolle/i],
  ['aktivierung', /oberfläch|raten|tiefe|wiedererk|reprodu|bedeutung|abschreib|mechanisch|ohne verst|ohne bezug|beliebig|trittbrett|passiv|konsum|unverbind|ohne ziel|zielos|ziellos|fehlvorstell|falsch|vereinfach|unreflekt|ohne auswert|ohne sicherung|bleibt bei|anekdot|show|spaß statt|ohne transfer|statt\b|ohne (?:anschließend|abschließend|abgleich|auswert|nachbesprech|reflexion|urteil|deut|spätere|einbind|klare|präzise|zwischen)|selbstzweck|dekoration|nachplapper|nacherzähl|fachfehler|fehler|effekt|illusion|basteln|routine|verwechsl|vermisch|bleibt|haften|niemand deutet|unverbunden|isoliert|entfall|verzerr|einseitig|verhindert/i]
];

/** Zuordnung je Text aus data/entwurf/qualitaetshinweise.json (Sprachmodell, ungeprüft). */
export interface QualitaetEntwurf {
  titel: string;
  beschreibung: string;
  status: 'entwurf';
  stand: string;
  zuordnung: Record<string, QualitaetsDimension>;
}

/** Dimension eines Textes: aus der Zuordnung, sonst über Wortmuster (Rückfall für neue Texte). */
export function qualitaetsDimension(text: string, zuordnung?: Record<string, QualitaetsDimension>): QualitaetsDimension {
  return zuordnung?.[text] ?? MUSTER.find(([, re]) => re.test(text))?.[0] ?? 'sonstiges';
}

export function qualitaetsHinweise(
  texte: readonly string[] | undefined,
  zuordnung?: Record<string, QualitaetsDimension>
): Array<{ dimension: QualitaetsDimension; texte: string[] }> {
  const je = new Map<QualitaetsDimension, string[]>();
  for (const t of texte ?? []) {
    const d = qualitaetsDimension(t, zuordnung);
    je.set(d, [...(je.get(d) ?? []), t]);
  }
  return (['aktivierung', 'unterstuetzung', 'klassenfuehrung', 'sonstiges'] as const).filter((d) => je.has(d)).map((d) => ({ dimension: d, texte: je.get(d)! }));
}
