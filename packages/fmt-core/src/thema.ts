/**
 * Reads subject and topic from a free-text request. Shared by server and web so both
 * show the same topic. The topic is what remains after all frame information
 * (grade, time, group size, learner groups, technology, approach) is removed.
 */
import { ohnePersonenangaben } from './datenschutz.js';
import { liesBegleitziele } from './begleitziel.js';
import { nurRaumangabe } from './raumwoerter.js';

/**
 * Subject label from a subject name in the text, or else from a topic word that belongs to one subject ("Klimawandel" →
 * Geografie). Entries: [subject name, topic words or null, label]; names are checked for all subjects before topic words.
 */
const SUBJECT_PATTERNS: Array<[RegExp, RegExp | null, string]> = [
  [/\bmathe(?:matik)?(?:unterricht|stunde)?\b/i, /\bbruchrechn|\bgleichung|\bgeometrie|\balgebra/i, 'Mathematik'],
  [/\bphysik(?:unterricht|stunde)?\b/i, /\bdichte\b|\belektrizit|\bmechanik|\boptik/i, 'Physik'],
  [/\bbiologie(?:unterricht|stunde)?\b|\bbio\b/i, /\bökosystem|\boekosystem|\bfotosynthese|\bzelle\b|\bgenetik/i, 'Biologie'],
  [/\bchemie(?:unterricht|stunde)?\b/i, /\bsäure|\blauge|\batom|\bmolekül|\breaktion/i, 'Chemie'],
  // „viele sprechen wenig Deutsch“ beschreibt die Lernenden, nicht das Fach (Test 300, Fall 275).
  [/(?<!\b(?:wenig|kaum|kein|keine|geringe[mn]?|gebrochene[mn]?|sprechen|spricht|ohne)\s)\bdeutsch(?:unterricht|stunde)?\b(?!\s+als\s+zweitsprache)(?!kenntnis)/i, /\bargumentier|\bgedicht|\brechtschreib|\baufsatz|\blerntext/i, 'Deutsch'],
  [/\benglisch(?:unterricht|stunde)?\b|\benglish\b/i, null, 'Englisch'],
  [/\bfranzösisch(?:unterricht|stunde)?\b|\bfranzoesisch\b/i, null, 'Französisch'],
  [/\bspanisch(?:unterricht|stunde)?\b/i, null, 'Spanisch'],
  // "die Geschichte vom barmherzigen Samariter" is a story, not the subject.
  [/\bgeschichte\b(?!\s+(?:vom|von|über|zu[mr]?)\b)|\bgeschichts(?:unterricht|stunde)\b/i, /\bweimar|\bantike|\bmittelalter|\bindustrialisierung/i, 'Geschichte'],
  [/\bpolitik(?:unterricht|stunde)?\b|\bgemeinschaftskunde\b|\bsozialkunde\b/i, /\bdemokratie|\bgewaltenteilung/i, 'Politik'],
  [/\bgeo(?:grafie|graphie)(?:unterricht|stunde)?\b|\berdkunde(?:unterricht|stunde)?\b/i, /\bklimawandel/i, 'Geografie'],
  [/\binformatik(?:unterricht|stunde)?\b/i, /\bprogrammieren|\balgorithm/i, 'Informatik'],
  [/\bwirtschaft\b|\bökonomie\b/i, null, 'Wirtschaft'],
  [/\bethik(?:unterricht|stunde)?\b|\bphilosophie\b/i, null, 'Ethik / Philosophie'],
  [/\breligion(?:sunterricht|sstunde)?\b/i, null, 'Religion'],
  [/\bkunst(?:unterricht|stunde)?\b/i, null, 'Kunst'],
  [/\bmusik(?:unterricht|stunde)?\b/i, null, 'Musik'],
  [/\bsport(?:unterricht|stunde)?\b/i, null, 'Sport'],
  [/\bhauswirtschaft\b|\bernährung\b/i, /\blebensmittel|\bverbraucherbildung/i, 'Ernährung & Verbraucherbildung'],
  [/\bbne\b/i, /\bnachhaltigkeit\b/i, 'Nachhaltigkeit (BNE)'],
  [/\bsachunterricht\b/i, null, 'Sachunterricht'],
  [/\bwerken\b|\btextiles\s+gestalten\b|\bwerkunterricht\b/i, null, 'Werken'],
  [/\btechnik(?:unterricht|stunde)?\b(?=\s+(?:\d|klasse|kl\.))|\bnwt\b|\bnaturwissenschaft\s+und\s+technik\b/i, null, 'Technik'],
  [/\blinguistik\b|\bsprachwissenschaft\b/i, null, 'Sprachwissenschaft'],
  [/\bbuchführung\b|\brechnungswesen\b|\bbuchhaltung\b/i, null, 'Rechnungswesen'],
  // Last, so that DaZ as a learner trait in another subject's lesson does not win
  // … und nur, wenn DaZ die Klasse oder den Kurs meint („DaZ-Intensivklasse“), nicht Lernende („viele mit geringen
  // Deutschkenntnissen (DaZ)“, „6 DaZ-Kinder“; Test 300, Fall 191).
  [/\bdeutsch als zweitsprache\b(?!\s*\))|(?<!\(\s*|\d\s|viele\s|einige\s|mit\s)\bdaz\b(?!\s*\))(?!-(?:kinder|schüler|lernende|jugendliche))/i, null, 'Deutsch als Zweitsprache']
];

const PEOPLE =
  '(?:schülerinnen und schüler[n]?|schüler(?:innen|n)?|lernende[nr]?|kinder[n]?|sus|studierende[nr]?|teilnehmende[nr]?|teilnehmer(?:innen)?|azubis|auszubildende[nr]?|personen|jugendliche[n]?|erwachsene[n]?|jungen|mädchen|teammitglieder[n]?|mitarbeitende[n]?|\\w+mitarbeitende[n]?|kinder\\s*\\(halbgruppe\\))';
const DEVICES = '(?:geräte[n]?|tablets?|ipads?|laptops?|computer[n]?|handys?|smartphones?|beamer|internet|wlan|ki|strom|technik|digitale[nr]?\\s+(?:geräte[n]?|medien))';
const LEARNER_TRAIT =
  '(?:daz|deutsch als zweitsprache|lrs|legasthen\\w*|adhs|ads|autis\\w*|förderbedarf(?:\\s+\\w+)?|lernschw\\w*|leistungsstark\\w*|leistungsschwach\\w*|hochbegabt\\w*|schüchtern\\w*|unmotiviert\\w*|sprachförder\\w*|hörbeeinträcht\\w*|sehbeeinträcht\\w*)';
const SUBJECT_WORDS =
  '(?:mathematik|mathe|physik|biologie|chemie|deutsch|englisch|französisch|spanisch|geschichte|politik|geografie|geographie|erdkunde|informatik|ethik|religion|kunst|musik|sport|wirtschaft|sachunterricht)';

// Frame information that is safe to remove anywhere in the text. Order matters: longer phrases first.
const INLINE_FRAME: RegExp[] = [
  /\b(?:ich\s+(?:möchte|will|plane|brauche|suche)|wir\s+(?:möchten|wollen|planen)|bitte|plane\s+mir|erstelle\s+mir|gesucht\s+(?:ist|wird))\b/gi,
  /\b(?:lassen|durchführen|machen|unterrichten|behandeln|einführen)\s*(?=[,.;]|$)/gi,
  // The request itself: "ein Szenario unterstellen für den …", "einen Stundenablauf planen zu …"
  /\b(?:eine?[nm]?\s+)?(?:unterrichts)?(?:szenario|stundenablauf|ablauf|unterrichtsentwurf|stundenentwurf|verlaufsplan)\s+(?:(?:unterstellen|erstellen|planen|entwerfen|bauen|machen)\b(?:\s+(?:für|zu[mr]?)(?:\s+(?:den|die|das|eine[nr]?))?\b)?|(?:für|zu[mr]?)\b(?:\s+(?:den|die|das|eine[nr]?)\b)?)/gi,
  // A check at the end is frame information, not the topic: "mit anschließender Leistungskontrolle"
  /\b(?:mit\s+)?(?:(?:an|ab)schließende[rmn]?\s+|kurze[rmn]?\s+|einer?\s+)?(?:leistungs(?:kontrolle|überprüfung|messung|nachweis)|lern(?:ziel|erfolgs|stands)?kontrolle|lernstandserhebung|abschlusstest|kurztest)(?:\s+am\s+ende)?(?:\s+am\s+schluss)?\b/gi,
  /\b(?:problemorientiertes?|problembasiertes?|forschendes?|entdeckendes?|kooperatives?|projektbasiertes?|handlungsorientiertes?|offenes?)\s+lernen\b/gi,
  /\b(?:eine[rn]?\s+)?(?:direkte\s+instruktion|unterrichtsreihe|unterrichtseinheit|unterrichtsstunde|einzelstunde|doppelstunde|stunde|sequenz|modul)\b(?!\s+null)(?!-)/gi,
  /\b(?:mit\s+)?\d+\s*[x×]\s*\d+\s*(?:minuten|min\b\.?)/gi,
  /\b\d+(?:[.,]\d)?\s*(?:minuten|min\b\.?|stunden|unterrichtsstunden|doppelstunden|wochen|tage)\b/gi,
  // Counted learner groups: "davon 5 mit DaZ", "4 sehr leistungsstarke Kinder"
  new RegExp(`\\b(?:davon\\s+)?\\d+\\s*(?:${PEOPLE}\\s+)?(?:mit\\s+)?(?:sehr\\s+)?${LEARNER_TRAIT}(?:[-\\s]*${PEOPLE})?`, 'gi'),
  /\b(?:für\s+|in\s+(?:der\s+|einer\s+)?|im\s+)?(?:klasse|klassenstufe|jahrgang(?:sstufe)?|jg\.?|kl\.?|stufe)\s*\d+(?:\s*[-–/]\s*\d+)?\.?/gi,
  /\b(?:für\s+|in\s+(?:der\s+)?)?\d+\.\s*klasse\b/gi,
  /\b(?:für\s+(?:die\s+)?|in\s+der\s+)?(?:sekundarstufe\s*(?:i{1,2}|1|2)|grundschule|oberstufe|mittelstufe|berufsschule)\b/gi,
  /\b(?:sehr\s+)?(?:geringes?|wenig|kaum|kein|mittleres?|hohes?|viel)\s+vorwissen\b/gi,
  /\bdeutsch als zweitsprache\b(?=\s*:)/gi,
  /^\s*(?:das\s+)?thema\b:?/gi
];

// The topic stays literal (FMT 2.1 E3): no word is cut out of a phrase. Only a part separated by comma or colon that
// consists of nothing but the subject ("Chemie Oberstufe: …" once the stage is read), a room the room rules read, or a
// phase of the lesson ("20 Minuten Wiederholung") is dropped. A subject word inside a phrase stays ("Mathe Bruchrechnen",
// "funktionelle Gruppen der organischen Chemie").
const SUBJECT_PART = new RegExp(`^(?:${SUBJECT_WORDS}(?:unterricht)?|geschichtsunterricht|religionsunterricht)$`, 'i');
const PHASE_PART = /^(?:wiederholung|einstieg|sicherung|übung|übungsstunde|erarbeitung|abschluss)$/i;
const nurRahmenwort = (teil: string) => SUBJECT_PART.test(teil) || PHASE_PART.test(teil) || nurRaumangabe(teil);

// Frame information that also occurs as a topic ("Leben ohne Strom", "Die 3 Kinder aus …").
// It is only dropped when it fills a whole comma-separated part.
const WHOLE_PART_FRAME: RegExp[] = [
  new RegExp(`^(?:ohne|keine?|nur\\s+(?:ein|eine|einen)|mit)\\s+${DEVICES}(?:\\s+(?:und|oder)\\s+${DEVICES})*$`, 'i'),
  new RegExp(`^(?:(?:für|mit|bei)\\s+)?\\d+\\s*${PEOPLE}$`, 'i'),
  new RegExp(`^(?:(?:mit|und)\\s+)?(?:einigen|mehreren|vielen|wenigen|einige|viele)?\\s*${LEARNER_TRAIT}(?:[-\\s]*${PEOPLE})?(?:\\s+(?:und|oder)\\s+${LEARNER_TRAIT})*$`, 'i'),
  /^(?:für\s+(?:die\s+)?|in\s+der\s+|an\s+der\s+)?(?:unterstufe|hochschule|universität|erwachsenenbildung|vhs|fortbildung)$/i
];
// The same information at the end of a part, where a preposition marks it as frame: "Bruchrechnen für 26 Schüler".
const TRAILING_FRAME = new RegExp(`\\s+(?:für|bei)\\s+\\d+\\s*${PEOPLE}$`, 'i');

const DANGLING = /^(?:(?:in|im|für|mit|und|oder|zu|zur|zum|bei|davon|sowie|an|am|der|die|das|den|dem|des|eine[rn]?)\b[\s:]*)+$/i;
const LEADING = /^(?:(?:in|im|für|mit|und|oder|davon|sowie|bei)\b\s*)+/i;
const LEADING_ABOUT = /^(?:eine[rn]?\s+)?(?:zu[mr]?|über)\s+/i;
const TRAILING = /(?:\s*\b(?:in|im|für|mit|und|oder|zu|zur|zum|bei|davon|sowie|an|am|der|die|das|den|dem))+\s*$/i;

export interface SubjectAndTopic {
  fach: string | null;
  thema: string | null;
  /** true: the text names no subject; the subject is guessed from a topic word ("Klimawandel" → Geografie). */
  fachAusThema?: boolean;
}

export function extractSubjectAndTopic(raw: string): SubjectAndTopic {
  // An accompanying goal ("soziales Lernen stärken") is no topic (D3).
  const firstLine = liesBegleitziele((raw || '').split(/\n\s*Zusatzangaben:/i)[0]).rest.trim();
  if (!firstLine) return { fach: null, thema: null };

  const named = SUBJECT_PATTERNS.find(([name]) => name.test(firstLine));
  const guessed = named ? undefined : SUBJECT_PATTERNS.find(([, topic]) => topic?.test(firstLine));
  const fach = named?.[2] ?? guessed?.[2] ?? null;

  let text = firstLine;
  for (const re of INLINE_FRAME) text = text.replace(re, ' ');

  const trim = (p: string) => p.replace(/\(\s*\)/g, ' ').replace(/\s{2,}/g, ' ').replace(/\s+([:?!])/g, '$1').replace(/^[\s.:;–-]+|[\s.:;–-]+$/g, '').trim();
  const cleanPart = (p: string) => {
    // Colon-separated segments of a part that name only the subject, a room or a phase go; the others stay as written.
    let out = trim(
      p
        .split(':')
        .filter((seg) => !nurRahmenwort(trim(seg)))
        .join(':')
    );
    if (WHOLE_PART_FRAME.some((re) => re.test(out))) return '';
    out = trim(out.replace(TRAILING_FRAME, ''));
    if (WHOLE_PART_FRAME.some((re) => re.test(out))) return '';
    // "Leben ohne Strom" keeps its preposition; only a part that starts with one loses it.
    return trim(out.replace(LEADING, '').replace(LEADING_ABOUT, '').replace(TRAILING, ''));
  };

  const parts = text
    // "2. Lehrjahr", "1. Semester": a full stop after an ordinal number ends no sentence.
    .split(/[,;]|(?<!(?:^|\s)\d{1,2})\.\s|\s[-–]\s/)
    .map(cleanPart)
    .filter((p) => p.length >= 2 && !DANGLING.test(p) && /[a-zäöüß]{2}/i.test(p));

  // Höchstens 140 Zeichen, geschnitten an einer Wortgrenze (Test 300: „…Gedächtnismodelle“ fiel ab, „Schul“ blieb stehen).
  // Test 300 (Fall 299): Namen mit Diagnosen gehören nicht ins Thema (Datenschutz).
  const voll = ohnePersonenangaben(parts.join(', '));
  const thema = (voll.length > 140 ? voll.slice(0, 140).replace(/[\s,;:(–-]+\S*$/, '') : voll).trim();
  return { fach, thema: thema.length >= 3 ? thema : null, ...(guessed ? { fachAusThema: true } : {}) };
}
