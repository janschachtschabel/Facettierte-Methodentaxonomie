/**
 * Reads subject and topic from a free-text request. Shared by server and web so both
 * show the same topic. The topic is what remains after all frame information
 * (grade, time, group size, learner groups, technology, approach) is removed.
 */
import { namenMitDiagnose, ohnePersonenangaben } from './datenschutz.js';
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
  // „(auf Englisch)“ / „rein englischsprachig“ in BWL etc. ist Arbeitssprache, nicht Hauptfach Englisch
  [/(?<!\bauf\s)\benglisch(?:unterricht|stunde)?\b(?!\s*\))|\banglistik\b/i, null, 'Englisch'],
  [/\bfranzösisch(?:unterricht|stunde)?\b|\bfranzoesisch\b/i, null, 'Französisch'],
  [/\bspanisch(?:unterricht|stunde)?\b/i, null, 'Spanisch'],
  [/\blatein(?:unterricht|stunde)?\b/i, null, 'Latein'],
  // "die Geschichte vom barmherzigen Samariter" is a story, not the subject.
  [/\bgeschichte\b(?!\s+(?:vom|von|über|zu[mr]?)\b)|\bgeschichts(?:unterricht|stunde)\b/i, /\bweimar|\bantike|\bmittelalter|\bindustrialisierung/i, 'Geschichte'],
  [/\bpolitik(?:unterricht|stunde|wissenschaft)?\b|\bgemeinschaftskunde\b|\bsozialkunde\b|\bsozialwissenschaften\b|\bsowi\b/i, /\bdemokratie|\bgewaltenteilung/i, 'Politik'],
  [/\bgeo(?:grafie|graphie)(?:unterricht|stunde)?\b|\berdkunde(?:unterricht|stunde)?\b/i, /\bklimawandel/i, 'Geografie'],
  [/\bwirtschaft\b|\bökonomie\b|\bbwl\b|\bentrepreneurship\b|\binternational\s+management\b|\bprojektmanagement\b|\bbankkaufleute\b|\bindustriekaufleute\b|\bkaufleute\b|\beinzelhandel\b|\blogistik\b|\bsteuerfachangestellte\b/i, null, 'Wirtschaft'],
  [/\binformatik(?:unterricht|stunde)?\b|\bsoftware\s+engineering\b|\bdata\s+science\b|\bmedieninformatik\b|\bfachinformatiker\b|\bmediengestalter\b|\bexcel\b|\bsmartphone-grundlagen\b/i, /\bprogrammieren|\balgorithm/i, 'Informatik'],
  [/\bethik(?:unterricht|stunde)?\b|\bphilosophie\b/i, null, 'Ethik / Philosophie'],
  [/\breligion(?:sunterricht|sstunde)?\b|\btheologie\b/i, null, 'Religion'],
  [/\bkunst(?:unterricht|stunde)?\b|\barchitektur\b|\bfotografie\b/i, null, 'Kunst'],
  [/\bmusik(?:unterricht|stunde|wissenschaft)?\b/i, null, 'Musik'],
  [/\bsport(?:unterricht|stunde|wissenschaft)?\b|\bschwimmunterricht\b|\brückenschule\b/i, null, 'Sport'],
  [/\bdarstellendes\s+spiel\b|\btheater(?:unterricht|stunde)?\b/i, null, 'Darstellendes Spiel'],
  [/\bhauswirtschaft\b|\bernährung\b|\bkochkurs\b|\bgastronomie\b|\bköche\b|\bbäcker\b/i, /\blebensmittel|\bverbraucherbildung/i, 'Ernährung & Verbraucherbildung'],
  [/\bbne\b/i, /\bnachhaltigkeit\b/i, 'Nachhaltigkeit (BNE)'],
  [/\bsachunterricht\b/i, null, 'Sachunterricht'],
  [/\bwerken\b|\btextiles\s+gestalten\b|\bwerkunterricht\b/i, null, 'Werken'],
  [/\btechnik(?:unterricht|stunde)?\b(?=\s+(?:\d|klasse|kl\.))|\bnwt\b|\bnaturwissenschaft\s+und\s+technik\b|\belektrotechnik\b|\belektroniker\b|\bmetalltechnik\b|\bmechatronik\b|\bkfz-mechatroniker\b|\bmaschinenbau\b|\bbauingenieurwesen\b|\bbauzeichner\b|\banlagenmechaniker\b|\btischler\b|\bumwelttechnik\b|\bholztechnik\b|\bfeuerwehr\b/i, null, 'Technik'],
  [/\bpflege(?:ausbildung|wissenschaft)?\b/i, null, 'Pflege'],
  [/\bmedizin(?:studium|ische)?\b|\berste-hilfe\b|\bnotfallsanitäter\b|\bgesundheit\b|\bzfa\b|\bmfa\b/i, null, 'Medizin & Gesundheit'],
  [/\bfriseure\b/i, null, 'Körperpflege'],
  [/\bgarten-\s*und\s*landschaftsbau\b|\blandwirte\b/i, null, 'Agrar & Biologie'],
  [/\bjura\b|\b(?:zivil|straf|arbeits|steuer)recht\b|\brecht\b(?=\s*[:(])|\bdsgvo\b/i, null, 'Recht'],
  [/\bpädagogik\b|\berziehungswissenschaft\b|\bsozialpädagogik\b|\bsoziale\s+arbeit\b|\berzieher\w*\b|\binklusionspädagogik\b|\belternabend\b|\bmeisterschule\b/i, null, 'Pädagogik'],
  [/\bpsychologie\b/i, null, 'Psychologie'],
  [/\bführungskräfte\b|\bagile-coaching\b|\bmitarbeitergespräche\b/i, null, 'Kommunikation & Führung'],
  [/\bseminarfach\b|\bprojektkurs\b|\bmaster-kolloquium\b/i, null, 'Wissenschaftliches Arbeiten'],
  [/\bsoziales\s+lernen\b|\bklassenrat\b/i, null, 'Soziales Lernen'],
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
  /\b(?:für\s+|in\s+(?:der\s+|einer\s+)?|im\s+|der\s+)?(?:klasse|klassenstufe|jahrgang(?:sstufe)?|jg\.?|kl\.?|stufe)\s*\d+(?:\s*[-–/]\s*\d+)?\.?/gi,
  /\b(?:für\s+|in\s+(?:der\s+)?|der\s+)?\d+\.\s*(?:klasse|kl\.?)\b/gi,
  /\b(?:für\s+(?:die\s+)?|in\s+der\s+)?(?:sekundarstufe\s*(?:i{1,2}|1|2)|grundschule|oberstufe|mittelstufe|berufsschule)\b/gi,
  /\b(?:sehr\s+)?(?:geringes?|wenig|kaum|kein|mittleres?|hohes?|viel)\s+vorwissen\b/gi,
  /\bdeutsch als zweitsprache\b(?=\s*:)/gi,
  /^\s*(?:das\s+)?thema\b:?/gi
];

// The topic stays literal (FMT 2.1 E3): no word is cut out of a phrase. Only a part separated by comma or colon that
// consists of nothing but the subject ("Chemie Oberstufe: …" once the stage is read), a room the room rules read, or a
// phase of the lesson ("20 Minuten Wiederholung") is dropped. A subject word inside a phrase stays ("Mathe Bruchrechnen",
// "funktionelle Gruppen der organischen Chemie").
// "Englisch 8", "Mathe 7/8": the subject with the class number is frame as well.
const SUBJECT_PART = new RegExp(`^(?:${SUBJECT_WORDS}(?:unterricht)?|geschichtsunterricht|religionsunterricht)(?:\\s+\\d{1,2}(?:\\s*[-–/]\\s*\\d{1,2}|[a-f])?)?$`, 'i');
const PHASE_PART = /^(?:wiederholung|einstieg|sicherung|übung|übungsstunde|erarbeitung|abschluss)$/i;
const nurRahmenwort = (teil: string) => SUBJECT_PART.test(teil) || PHASE_PART.test(teil) || nurRaumangabe(teil);

// Frame information that also occurs as a topic ("Leben ohne Strom", "Die 3 Kinder aus …").
// It is only dropped when it fills a whole comma-separated part.
const WHOLE_PART_FRAME: RegExp[] = [
  new RegExp(`^(?:ohne|keine?|nur\\s+(?:ein|eine|einen)|mit)\\s+${DEVICES}(?:\\s+(?:und|oder|/)\\s+${DEVICES})*(?:\\s+(?:im\\s+raum|verfügbar|vorhanden|frei))?(?:\\s*\\([^)]*\\))?$`, 'i'),
  new RegExp(`^${DEVICES}(?:\\s+(?:und|oder|/)\\s+${DEVICES})*\\s+(?:sind\\s+)?(?:im\\s+klassensatz\\s+)?(?:vorhanden|verfügbar)$`, 'i'),
  new RegExp(`^(?:(?:für|mit|bei|davon)\\s+)?\\d+\\s*${PEOPLE}(?:\\s+(?:mit|im|aus)\\s+.*)?$`, 'i'),
  new RegExp(`^(?:(?:mit|und|davon)\\s+)?(?:einigen|mehreren|vielen|wenigen|einige|viele|stark)?\\s*${LEARNER_TRAIT}(?:[-\\s]*${PEOPLE})?(?:\\s+(?:und|oder)\\s+${LEARNER_TRAIT})*$`, 'i'),
  /^(?:für\s+(?:die\s+)?|in\s+der\s+|an\s+der\s+)?(?:unterstufe|hochschule|universität|erwachsenenbildung|vhs|fortbildung|atelier|seminarraum(?:\s+mit\s+flipchart)?|klassenzimmer(?:\s+mit\s+\w+)?|normal\w*\s+klassenzimmer|kein\s+fachraum)$/i,
  /^(?:ohne\s+genauere\s+angaben|wenig\s+platz\s+im\s+raum|sehr\s+unterschiedliches\s+tempo|sehr\s+kurze\s+aufmerksamkeitsspanne|sicherheit\s+hat\s+oberste\s+priorität!?|schamfreier\s+raum\s+extrem\s+wichtig!?|ziemlich\s+müde\s+.*|ziemlich\s+unruhige\s+klasse.*|stark\s+heterogen|byod)$/i,
  /^\((?:evangelisch|katholisch|islamisch|jüdisch|ethik)\)$/i,
  /^(?:davon\s+)?\d+\s+(?:kinder\s+|sus\s+|schüler\w*\s+)?mit\s+/i,
  // "4 davon mit DaZ", "zwei davon mit LRS", "zwei Schüler mit Lese-Rechtschreib-Schwäche"
  /^(?:\d+|eine[rs]?|zwei|drei|vier|fünf|sechs)\s+davon\s+(?:mit|ohne|sind|haben|brauchen|sprechen)\b/i,
  /^(?:eine?|zwei|drei|vier|fünf|sechs)\s+(?:kind(?:er)?|sus|schüler\w*|lernende[rn]?|azubis?|teilnehm\w*)\s+mit\s+/i,
  /^(?:viele|einige|mehrere|alle|die\s+meisten)\s+(?:kinder\s+|sus\s+|schüler\w*\s+|teilnehm\w*\s+)?(?:können|haben|sind|sprechen|brauchen)\b/i,
  /^haben\s+probleme\s+/i,
  /^(?:sehr\s+)?(?:große|starke)\s+(?:schere|leistungsunterschiede|heterogenität)\b/i,
  /^jahrgangsgemischte\s+klasse\b/i,
  /^(?:rein\s+mündlich(?:\s+und\s+spielerisch)?|kein\s+schreiben!?|ohne\s+schreiben|sprachangst|effektive\s+wasserzeit|projektdoppelstunde|stuhlkreis\s+im\s+klassenraum)$/i,
  /^(?:1\s+)?kind(?:er)?\s+(?:im\s+rollstuhl|mit\s+)/i
];
// The same information at the end of a part, where a preposition marks it as frame: "Bruchrechnen für 26 Schüler".
const TRAILING_FRAME = new RegExp(`\\s+(?:für|bei)\\s+\\d+\\s*${PEOPLE}$`, 'i');

const DANGLING = /^(?:(?:in|im|für|mit|und|oder|zu|zur|zum|bei|davon|sowie|an|am|der|die|das|den|dem|des|eine[rn]?)\b[\s:]*)+$/i;
const LEADING = /^(?:(?:in|im|für|mit|und|oder|davon|sowie|bei)\b\s*)+/i;
const LEADING_ABOUT = /^(?:eine[rn]?\s+)?(?:zu[mr]?|über)\s+/i;
const TRAILING = /(?:\s*\b(?:in|im|für|mit|und|oder|zu|zur|zum|bei|davon|sowie|an|am|der|die|das|den|dem))+\s*$/i;

/**
 * FMT 4.0: Fachbereich zu jedem Fach-Etikett dieses Lesers. Damit nutzen Kern (Fachbereich) und Server (Fach) dieselbe
 * Wissensbasis; der Kern greift darauf zurück, wenn weder Fachregel noch OEH-Detektor noch Themenwort einen Fachbereich
 * liefern. null = fachübergreifend oder ohne eindeutigen Bereich.
 */
export const FACHBEREICH_ZU_FACH: Record<string, string | null> = {
  Mathematik: 'mathe-informatik', Informatik: 'mathe-informatik',
  Physik: 'nawi-technik', Biologie: 'nawi-technik', Chemie: 'nawi-technik', Sachunterricht: 'nawi-technik', Technik: 'nawi-technik',
  Deutsch: 'sprachen', Englisch: 'sprachen', Französisch: 'sprachen', Spanisch: 'sprachen', Latein: 'sprachen',
  'Deutsch als Zweitsprache': 'sprachen', Sprachwissenschaft: 'sprachen',
  Geschichte: 'gesellschaft', Politik: 'gesellschaft', Geografie: 'gesellschaft', Wirtschaft: 'gesellschaft', 'Ethik / Philosophie': 'gesellschaft',
  Religion: 'gesellschaft', Recht: 'gesellschaft', Pädagogik: 'gesellschaft', Psychologie: 'gesellschaft', Rechnungswesen: 'gesellschaft',
  Kunst: 'aesthetik', Musik: 'aesthetik', 'Darstellendes Spiel': 'aesthetik', Werken: 'aesthetik',
  Sport: 'sport',
  Pflege: 'beruf-praxis', 'Medizin & Gesundheit': 'beruf-praxis', Körperpflege: 'beruf-praxis', 'Agrar & Biologie': 'beruf-praxis',
  'Ernährung & Verbraucherbildung': 'beruf-praxis',
  'Nachhaltigkeit (BNE)': null, 'Kommunikation & Führung': null, 'Wissenschaftliches Arbeiten': null, 'Soziales Lernen': null
};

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

  const piiNamen = namenMitDiagnose(firstLine);
  // If a colon separates header metadata ("Fach/Stufe/Zeit/Raum: eigentliches Thema, …"), focus on the topic side.
  const colonIdx = firstLine.indexOf(':');
  const afterColon = colonIdx > 0 ? firstLine.slice(colonIdx + 1).trim() : '';
  const beforeColon = colonIdx > 0 ? firstLine.slice(0, colonIdx).trim() : '';
  const useAfterColon =
    afterColon.length >= 15 &&
    beforeColon.length >= 25 &&
    !/^\d+\s*(?:min|stunden)/i.test(afterColon) &&
    !/\b\d+\.\s*(?:lehrjahr|semester)\b/i.test(beforeColon) &&
    /\b(?:klasse|kl\.?|stufe|jg\.?|lk|gk|q[12]|ef|uni\w*|hochschule|fh|vhs|berufsschule|fachschule|förderschule|grundschule|gymnasium|realschule|gesamtschule|hauptschule|vorlesung|seminar|tutorium|kurs|fortbildung|praktikum|übung|weiterbildung|ausbildung)\b/i.test(beforeColon);
  let text = useAfterColon ? afterColon : firstLine;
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
  const voll = ohnePersonenangaben(parts.join(', '), piiNamen);
  const thema = (voll.length > 140 ? voll.slice(0, 140).replace(/[\s,;:(–-]+\S*$/, '') : voll).trim();
  return { fach, thema: thema.length >= 3 ? thema : null, ...(guessed ? { fachAusThema: true } : {}) };
}
