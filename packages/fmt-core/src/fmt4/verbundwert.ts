/**
 * Klartext der Aussagen, deren Wert aus mehreren Angaben besteht (Werttyp `record`). Die Profile speichern sie mit
 * Schlüsseln und Kennungen (`{ bereich: 'inhalt', traeger: 'lehrkraft' }`); die Methodenseite zeigt einen deutschen Satzteil.
 */
type Verbund = Record<string, unknown>;

const WER: Record<string, string> = {
  lehrkraft: 'Lehrkraft', lernende: 'Lernende', geteilt: 'gemeinsam', gruppe: 'Gruppe', peer: 'Mitlernende', selbst: 'die Lernenden selbst',
  software: 'Software', publikum: 'Publikum', fachperson: 'Fachperson'
};
const VON_AN: Record<string, string> = {
  lehrkraft: 'Lehrkraft', lernende: 'Lernende', gruppe: 'Gruppe', peer: 'Mitlernende', selbst: 'eigene Einschätzung', software: 'Software',
  publikum: 'Publikum', fachperson: 'Fachperson'
};
const KOOPERATION: Record<string, string> = { positive_interdependence: 'Positive Abhängigkeit', individual_responsibility: 'Individuelle Verantwortlichkeit' };
const AUFGABENRAHMEN: Record<string, string> = { 'context.actual': 'Authentisch', 'context.simulated': 'Simuliert', 'context.abstract': 'Abstrakt' };
const BEREICH: Record<string, string> = {
  'sector.early': 'Frühe Bildung', 'sector.school': 'Schule', 'sector.vocational': 'Berufliche Bildung', 'sector.higher': 'Hochschule',
  'sector.adult': 'Erwachsenenbildung', 'sector.informal': 'Außerschulische Bildung'
};
/** Kennungen, deren Schreibweise sich nicht aus der Kennung ergibt: Umlaute, Eigennamen, Zusammensetzungen. */
const WORT: Record<string, string> = {
  ueberarbeitung: 'Überarbeitung', klaerung: 'Klärung', ueberpruefung: 'Überprüfung', ergaenzung: 'Ergänzung', fortfuehrung: 'Fortführung',
  argumentation_und_urteilsbegruendung: 'Argumentation und Urteilsbegründung', ausfuehrung: 'Ausführung', begruendung: 'Begründung', buddy_book: 'Buddy Book',
  concept_map: 'Concept Map', erklaerung: 'Erklärung', erklaerungsentwurf: 'Erklärungsentwurf', lesart_und_rollenbeitrag: 'Lesart und Rollenbeitrag',
  loesung: 'Lösung', loesungsweg: 'Lösungsweg', mind_map: 'Mindmap', peer_aufgabe: 'Aufgabe der Mitlernenden', uebungsaufgabe: 'Übungsaufgabe',
  verstaendnis: 'Verständnis', vorfuehrung: 'Vorführung', erneute_erprobung: 'Erneute Erprobung', erprobte_handlungsweise: 'Erprobte Handlungsweise'
};

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const wort = (v: unknown): string => (typeof v === 'string' ? (WORT[v] ?? gross(v.replace(/_/g, ' '))) : '');
const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const mitZusatz = (kopf: string, zusatz: string) => [kopf, zusatz].filter(Boolean).join(': ');

/** Satzteil einer zusammengesetzten Aussage, oder `undefined`, wenn die Facette keine eigene Formulierung hat. */
export function verbundKlartext(facette: string, wert: unknown, label: (code: string) => string): string | undefined {
  if (!wert || typeof wert !== 'object' || Array.isArray(wert)) return undefined;
  const w = wert as Verbund;
  switch (facette) {
    case 'decision.authority': {
      const bereich = w.bereich === 'decision.goals' ? 'Lernziele' : label(text(w.bereich));
      if (typeof w.traeger === 'string') return `${bereich}: ${WER[w.traeger] ?? w.traeger}`;
      const halter = (Array.isArray(w.halter) ? w.halter : []).map((h) => WER[String(h)] ?? String(h)).join(' und ');
      return halter ? `${bereich}: ${halter}${w.modus === 'authority.joint' ? ' gemeinsam' : ''}` : undefined;
    }
    case 'feedback.participants': {
      const von = VON_AN[text(w.source_ref)] ?? wort(w.source_ref);
      const an = VON_AN[text(w.recipient_ref)] ?? wort(w.recipient_ref);
      if (!von || !an) return undefined;
      return `Quelle: ${von}, Empfänger: ${an}${w.target_ref ? `, Bezug: ${wort(w.target_ref)}` : ''}`;
    }
    case 'feedback.follow_up':
      if (w.no_follow_up === true) return mitZusatz('Keine geplante Nutzung', text(w.reason));
      return mitZusatz(wort(w.activity_ref), text(w.purpose)) || undefined;
    case 'workflow.repetition':
      return typeof w.termine_min === 'number' ? `mindestens ${w.termine_min} ${w.termine_min === 1 ? 'Termin' : 'Termine'}` : undefined;
    case 'subject.area':
      return text(w.local_label) || undefined;
    case 'task.reference_practice': {
      const kopf = mitZusatz(AUFGABENRAHMEN[text(w.kind)] ?? '', text(w.reference_practice));
      const abweichung = text(w.relevant_deviations);
      return [kopf, abweichung && `Abweichung: ${abweichung}`].filter(Boolean).join('; ') || undefined;
    }
    case 'cooperation.condition':
      return mitZusatz(KOOPERATION[text(w.condition)] ?? '', text(w.mechanism)) || undefined;
    case 'education.sector':
      return Array.isArray(w.sectors) ? w.sectors.map((s) => BEREICH[String(s)] ?? String(s)).join(', ') || undefined : undefined;
    default:
      return undefined;
  }
}
