/**
 * Ablauf einer Methode Schritt für Schritt, nach Rollen gegliedert (Paket 7, Seitenleiste und volle Druckfassung).
 *
 * Der Katalog führt die Durchführung als Liste von Schritten ohne Angabe, wer handelt. Die Zuordnung zu Lehrkraft,
 * Lernenden oder beiden liest nur den Wortlaut des Schritts (Satzgegenstand am Anfang, Verb am Ende); sie erfindet
 * keinen Inhalt. Was die jeweils andere Rolle in diesem Schritt tut, ist eine feste, allgemeine Begleitformel, die als
 * solche erkennbar bleibt (`ergaenzt: true`).
 */

export type Rolle = 'lehrkraft' | 'lernende' | 'gemeinsam' | 'vorbereitung';

export interface RollenSchritt {
  nr: number;
  /** Wörtlicher Katalogschritt. */
  text: string;
  wer: Rolle;
  /** Was die Lehrkraft in diesem Schritt tut. */
  lehrkraft: string;
  /** Was die Lernenden in diesem Schritt tun. */
  lernende: string;
  /** Welche der beiden Zeilen eine allgemeine Begleitformel ist und nicht aus dem Katalog stammt. */
  ergaenzt: 'lehrkraft' | 'lernende' | null;
}

export interface TeilgruppenAbweichung {
  gruppe: string;
  /** hilfe: Hilfe in derselben Methode; tausch: andere Methode parallel zur Klasse; eigen: von Hand eingetragen. */
  art: 'hilfe' | 'tausch' | 'eigen';
  /** Was die Teilgruppe anders tut, in einem Satz. */
  text: string;
  /** Schritte der anderen Methode (bei Tausch), wörtlich aus dem Katalog. */
  schritte?: string[];
  uebernommen: boolean;
}

export interface AblaufNachRollen {
  schritte: RollenSchritt[];
  teilgruppen: TeilgruppenAbweichung[];
}

/** Allgemeine Begleitformeln für die jeweils andere Rolle. */
export const BEGLEITUNG_LEHRKRAFT = 'Begleitet, beobachtet und hilft bei Bedarf.';
export const BEGLEITUNG_LERNENDE = 'Hören zu und fragen nach.';
export const HINWEIS_ROLLEN = 'Wer handelt, ist aus dem Wortlaut der Katalogschritte abgeleitet. Wo die Lernenden arbeiten, begleitet die Lehrkraft und hilft bei Bedarf.';

/** Ausdrückliche Satzgegenstände: Wer so beginnt, handelt selbst. */
const LERNENDE_SUBJEKT = /^(die\s+)?(lernende\w*|alle\b|jede[rsn]?\b|jedes\b|schüler\w*|studierende\w*|teilnehmende\w*|kinder\b|azubis?\b|auszubildende\w*|beide\b|zuhörende\w*|falleinbringer\S*)/i;
/** Gruppenwörter am Anfang: Satzgegenstand, außer der Satz endet mit einem Auftrag der Lehrkraft („Stammgruppen bilden“). */
const GRUPPEN_ANFANG = /^(die\s+)?(person\b|paare?\b|teams?\b|gruppen?\b|kleingruppen?\b|partner\w*|expert\w*|stammgrupp\w*|tandem\w*|innenkreis\b|außenkreis\b|zwei\s+(lernende|personen))/i;
const LEHRKRAFT_WORT = /\b(lehrkraft|lehrende[rn]?|lehrperson|ausbilder\w*|dozent\w*|trainer\w*|moderator\w*)\b/i;
const VORBEREITUNG_ENDE = /\b(vorbereiten|bereitstellen|bereitlegen|festlegen|auswählen|zusammenstellen|aufbauen|kopieren|drucken|planen)\.?$/i;
const LEHRKRAFT_ENDE =
  /\b(vorgeben|einführen|vorstellen|erklären|erläutern|verteilen|austeilen|ausgeben|zulosen|einteilen|zuweisen|bilden|nennen|klären|instruieren|diktieren|einspielen|voranstellen|vorlegen|stellen|übersetzen|gliedern|schaffen|aufgreifen|einordnen|anleiten|demonstrieren|vormachen|zeigen|ansetzen|moderieren|anbieten|ankündigen|vereinbaren|rückmelden|lassen|anschließen|vorlesen|vortragen|eröffnen|projizieren|ausrichten|bereithalten|setzen|benennen|darbieten|modellieren|initiieren)\.?$/i;
const GEMEINSAM = /\b(plenum|gemeinsam\w*|klassengespräch|im kreis|alle zusammen)\b/i;
const GEMEINSAM_ANFANG = /^(sicherung|auswertung|reflexion|besprechung|abschluss|nachbesprechung|debriefing|einführung|instruktion|impuls|abschlussrunde|feedback|rückmeldung)\b/i;

/** Wer handelt in einem Katalogschritt, nur aus dem Wortlaut. */
export function rolleVonSchritt(text: string): Rolle {
  const t = text.trim().replace(/^(stufe|schritt|phase|runde|station)\s*\d+\s*(\([^)]*\))?\s*:\s*/i, '');
  // Für das Verb am Ende zählt der Hauptsatz: ohne Erläuterung nach dem Doppelpunkt und ohne Klammern am Schluss.
  const kern = t.replace(/:\s.*$/, '').replace(/\s*\([^)]*\)\s*\.?$/, '').replace(/\.$/, '');
  // Auch der erste Teilsatz vor einem Komma zählt („Frage zeigen, Ablenker aus …“).
  const endetMit = (re: RegExp) => re.test(kern) || re.test(kern.split(',')[0]) || kern.split(/\s+(?:oder|und)\s+/).some((teil) => re.test(teil));
  if (LERNENDE_SUBJEKT.test(t)) return LEHRKRAFT_WORT.test(t) ? 'gemeinsam' : 'lernende';
  if (/^(die\s+)?(lehrkraft|lehrende|lehrperson)\b/i.test(t)) return 'lehrkraft';
  if (LEHRKRAFT_WORT.test(t)) return /\blernende\b/i.test(t) ? 'gemeinsam' : 'lehrkraft';
  if (endetMit(VORBEREITUNG_ENDE)) return 'vorbereitung';
  if (endetMit(LEHRKRAFT_ENDE)) return 'lehrkraft';
  if (GRUPPEN_ANFANG.test(t)) return 'lernende';
  if (GEMEINSAM_ANFANG.test(t) || GEMEINSAM.test(t)) return 'gemeinsam';
  return 'lernende';
}

/** Die Schritte einer Methode mit Rolle und den beiden Zeilen „Lehrkraft“ und „Lernende“. */
export function schritteNachRollen(durchfuehrung: readonly string[]): RollenSchritt[] {
  return durchfuehrung.map((text, i) => {
    const wer = rolleVonSchritt(text);
    const nr = i + 1;
    switch (wer) {
      case 'lehrkraft':
        return { nr, text, wer, lehrkraft: text, lernende: BEGLEITUNG_LERNENDE, ergaenzt: 'lernende' };
      case 'vorbereitung':
        return { nr, text, wer, lehrkraft: text, lernende: '', ergaenzt: null };
      case 'gemeinsam':
        return { nr, text, wer, lehrkraft: text, lernende: text, ergaenzt: null };
      default:
        return { nr, text, wer, lehrkraft: BEGLEITUNG_LEHRKRAFT, lernende: text, ergaenzt: 'lehrkraft' };
    }
  });
}

/** Ablauf einer Phase für die Durchführung: Schritte nach Rollen und was Teilgruppen anders tun. */
export function ablaufNachRollen(durchfuehrung: readonly string[] | undefined, teilgruppen: TeilgruppenAbweichung[] = []): AblaufNachRollen {
  return { schritte: schritteNachRollen(durchfuehrung || []), teilgruppen };
}

/** Kurzform für eine Druckzeile: „Lehrkraft: …“ und „Lernende: …“ je Schritt. */
export function rollenZeilen(a: AblaufNachRollen, begriffe: { lehrende: string; lernende: string } = { lehrende: 'Lehrkraft', lernende: 'Lernende' }): string[] {
  const out: string[] = [];
  for (const s of a.schritte) {
    if (s.wer === 'gemeinsam') out.push(`${s.nr}. Gemeinsam: ${s.text}`);
    else if (s.wer === 'vorbereitung') out.push(`${s.nr}. Vorbereitung (${begriffe.lehrende}): ${s.text}`);
    else if (s.wer === 'lehrkraft') out.push(`${s.nr}. ${begriffe.lehrende}: ${s.text}`);
    else out.push(`${s.nr}. ${begriffe.lernende}: ${s.text}`);
  }
  for (const g of a.teilgruppen) {
    out.push(`${g.gruppe}${g.uebernommen ? '' : ' (Vorschlag, nicht übernommen)'}: ${g.text}${g.schritte?.length ? ` (${g.schritte.join(' → ')})` : ''}`);
  }
  return out;
}

/** ISO-Abstand der verteilten Wiederkehr (P2D, P1W) in Worten; Unbekanntes bleibt wörtlich. */
export function abstandInWorten(iso: string | undefined): string {
  const m = /^P(\d+)([DW])$/.exec(iso || 'P2D');
  if (!m) return iso || '';
  const n = Number(m[1]);
  return m[2] === 'D' ? (n === 1 ? '1 Tag' : `${n} Tage`) : n === 1 ? '1 Woche' : `${n} Wochen`;
}
