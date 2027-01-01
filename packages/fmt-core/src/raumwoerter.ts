import { foldDe } from './semantic.js';

// "Online" mostly names a tool or a topic ("Online-Quiz", "online recherchieren", "Online-Kauf"). Only the setting of the
// session makes it a remote one: a session format ("Online-Seminar"), a bare list item ("…, online, 45 Minuten"), a verb of
// teaching or meeting, or a conference tool. An offered alternative ("auch online durchführbar", "präsent oder online") and
// a course that is the topic ("Einführung in den Online-Kurs") leave the lesson in the room.
const NICHT_WAHLWEISE = String.raw`(?<!\b(?:auch|oder|alternativ|bzw\.?|prasenz-?\s*und|prasenz-?\s*/)\s*(?:(?:im|als|per|in|auf)\s+)?(?:eine[rmn]?\s+)?)`;
const NICHT_THEMA = String.raw`(?<!\b(?:einfuhrung|einstieg)\s+in\s+(?:den|einen|das|ein)\s+)`;
// A look back or the topic itself ("aus der Zeit im Distanzlernen", "Schreiben über Distanzunterricht") is no setting either.
const KEIN_RUECKBLICK = String.raw`(?<!\b(?:zeit|erfahrung\w*|erlebnisse?)\s+(?:im|in|mit|mit\s+dem|des|vom)\s+|\b(?:uber(?!\s+(?:zoom|ms\s*teams))|zum|thema:?)\s+)`;
const KEINE_ALTERNATIVE = String.raw`(?!\s*(?:oder|und|bzw\.?|/)\s*(?:in\s+|als\s+)?(?:prasen[tz]|vor\s+ort))`;
const TERMINFORM =
  'vorlesung|seminar|workshop|kurs|vertretung\\w*|unterricht|stunde|schulung|fortbildung|training|veranstaltung|meeting|sitzung|termin|treffen|tutorium|sprechstunde|coaching|phase';
/** A session held online or at a distance (folded text). Shared by the fields raum (digital) and raumzeit (distanz). */
export const ONLINE_TERMIN = new RegExp(
  NICHT_WAHLWEISE +
    NICHT_THEMA +
    KEIN_RUECKBLICK +
    '(?:' +
    [
      `\\bonline-?\\s?(?:${TERMINFORM})(?:en|e|s)?\\b`,
      // A bare item counts only among the frame data ("Klasse 10, online, 45 Minuten"), not in a list of media ("print, online").
      '(?:^|[,;:|]\\s*)online(?=\\s*[,;|]\\s*(?:ca\\.?\\s*)?\\d)',
      '(?:\\bklasse\\s+\\d+|\\b\\d+\\s+[a-z]+)\\s*[,;|]\\s*online(?=\\s*(?:[,;.|]|$))',
      '\\bonline\\s+(?:statt|durchgefuhrt|unterricht\\w*|per|uber|via|mit\\s+(?:zoom|teams|bbb|webex|jitsi|\\d+))\\b',
      '\\b(?:rein|nur|komplett|vollstandig|findet|lauft|unterricht|seminar|workshop|kurs|sitzung|treffen)\\s+online\\b(?!-)',
      '\\bvideokonferenz(?:en)?\\b',
      '\\bper\\s+(?:zoom|teams|miro|bbb|webex|jitsi)\\b',
      '\\b(?:zoom|ms\\s*teams|miro/zoom|webinar)\\b',
      '\\bremote\\b',
      '\\bdistanz-?(?:unterricht|lernen|phase|stunde)\\b',
      '\\b(?:fernunterricht|homeschooling)\\b',
      '(?<!\\bhausaufgabe\\w*\\b[^.;\\n]{0,40})\\bzu\\s*hause\\s+(?:online|(?:am|an\\s+(?:ihrem|seinem|dem))\\s+(?:rechner|computer|pc|laptop|tablet))\\b',
      '\\bonline\\b[^.;\\n]{0,60}\\bvon\\s+zu\\s*hause\\b'
    ].join('|') +
    ')' +
    KEINE_ALTERNATIVE
);

/**
 * Room words of a free-text request (folded text: lower case, no diacritics, ß as ss). Shared by the reading of the
 * request (zuordnung.ts, field raum) and by the topic (thema.ts), which drops a comma part that only names the room.
 * Order matters: the first rule that matches gives the room.
 */
export const RAUM_REGELN: ReadonlyArray<readonly [string, RegExp]> = [
  // Online / remote settings win over "Vorlesung" ("Online-Vorlesung per Zoom" is digital, not a physical hall).
  ['digital', ONLINE_TERMIN],
  // The room must be named as a place ("im Labor", "auf dem Schulhof"); "Wortschatz in der Küche" or "Tiere im Wald" is a topic.
  // "im Klassenraum", "in einem Seminarraum" or a bare list item ("…, Klassenraum, 45 Minuten"); "Klassenraumgestaltung" is a topic.
  [
    'klassenraum',
    /\b(?:im|in\s+einem|in\s+dem)\s+(?:normalen\s+)?(?:klassen(?:raum|zimmer)|seminarraum)\b(?!-)|(?:^|[,;:]\s*)(?:normal\w*\s+)?(?:klassen(?:raum|zimmer)|seminarraum)\s*(?:[,;.]|$)|\bsporttheorie\b|\btheoriestunde\b/
  ],
  // A room word right after the time ("90 Minuten Werkstatt") names the place of the lesson as well.
  ['hoersaal', /\bhorsaal\w*|(?<!\bzur\s)\bvorlesung\b(?!\s+(?:vor|nach)\w*)|\baula\s+mit\s+fester?\s+bestuhlung\b/],
  [
    'bewegungsraum',
    /\b(?:turn|sport|gymnastik|dreifeld)halle\b|\bin\s+der\s+halle\b|\bsportplatz\b|\bgymnastikraum\b|\b(?:hallen|schwimm)bad\b|\bin\s+der\s+aula\b|(?:^|[,;:]\s*)aula\s*(?:[,;.]|$)|\bminuten\s+(?:in\s+der\s+)?aula\b/
  ],
  ['computerraum', /\b(?:computer|pc|rechner|edv)-?(?:raum|pool)\b|\bmac-?labor\b/],
  // Named special rooms first, also hyphenated ("Biologie-Fachraum", "Physik-Raum") and bare compound lab names ("Chemielabor", "Elektrolabor").
  [
    'fachraum-nawi',
    /\b(?:chemie|physik|bio(?:logie)?|elektro(?:nik)?|schul|fach)labor\b|\b(?:im|ins)\s+labor\b|\blaborpraktikum\b|\bschulerlabor\b|\b(?:chemie|physik|bio(?:logie)?|nawi)-?(?:raum|saal|fachraum)\b|(?:^|[,;:]\s*)labor\s*(?:[,;.]|$)|\bminuten\s+(?:im\s+)?labor\b/
  ],
  ['musikraum', /\bmusik(?:raum|saal)\b/],
  [
    'werkraum',
    /\b(?:werk|kunst|technik)-?raum\b|\bin\s+der\s+(?:lehr|schul|ubungs)?werkstatt\b|\b(?:lehr|ubungs)werkstatt\b|(?:^|[,;:]\s*)werkstatt\s*(?:[,;.]|$)|\bminuten\s+(?:in\s+der\s+)?werkstatt\b/
  ],
  ['lehrkueche', /\b(?:lehr|schul)kuche\b|(?:^|[,;:]\s*)kuche\s*(?:[,;.]|$)|\bminuten\s+(?:in\s+der\s+)?kuche\b/],
  [
    'fachraum',
    /\b(?:im\s+)?(?:fachraum|ubungsraum|praxisraum|simulationsraum|makerspace)\b|\bsalon-?ubungsraum\b|\bskills?\s*-?lab\b|\ban\s+ubungskopf\w*|\ban\s+der\s+puppe\b/
  ],
  [
    'draussen',
    /\bdraussen\b(?!\s+und\s+drinnen)|\bauf\s+dem\s+schulhof\b|(?:^|[,;:]\s*)schulhof\s*(?:[,;.]|$)|\bminuten\s+(?:auf\s+dem\s+)?schulhof\b|\bim\s+freien\b|\b(?:im|in\s+den)\s+schulgarten\b|\bim\s+lehrgarten\b|\bgelande\b|\bunterrichtsgang\b|\b(?:auf|bei)\s+(?:der|einer)\s+exkursion\b/
  ],
  [
    'ausserschulisch',
    /\b(?:am|an\s+einem|im)\s+ausserschulisch\w*\s+lernort\w*|\bausserschulisch\w*\s+lernort\w*|\bim\s+(?:ausbildungs)?betrieb\b|\bam\s+arbeitsplatz\b|\bim\s+museum\b/
  ],
  // Only when no other room is named (the first raum rule that matches wins); a theatre's seating is a topic.
  ['hoersaal', /\bfester?\s+bestuhlung\b(?!\s+(?:im|in\s+der|des|der)\s+(?:theater|oper|kino|kirche|konzert)\w*)|\bfestgeschraubt\w*\s+tisch\w*|\btische\s+sind\s+festgeschraubt\b/]
];

/** Whether a part of the text names only the room ("Hörsaal", "Biologie-Fachraum", "draußen", "Skills Lab"). */
export function nurRaumangabe(teil: string): boolean {
  const t = foldDe(teil).trim();
  if (!t) return false;
  return RAUM_REGELN.some(([, re]) => {
    const m = re.exec(t);
    return Boolean(m) && m![0].replace(/^[\s,;:]+|[\s,;.]+$/g, '') === t.replace(/[\s,;.]+$/g, '');
  });
}
