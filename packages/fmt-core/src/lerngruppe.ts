/**
 * Liest aus einer deutschen Klassenbeschreibung in Alltagssprache, wer in der Lerngruppe was braucht
 * („Vier Kinder brauchen mehr Zeit“, „einige können das schon, andere noch nicht“) und was die Lehrkraft selbst über
 * Unterschiede, Ziel, Form und Steuerung der Differenzierung sagt.
 *
 * Grundsätze:
 * - Eine Teilgruppe entsteht nur, wenn ein Satzteil einen Teil der Lernenden nennt (Zahl, „einige“, „ein Drittel“) UND
 *   einen Bedarf. Aussagen über die ganze Klasse, Lernziele und Inhalte erzeugen keine.
 * - Gelesen wird das Genannte, nie eine Diagnose: „kann sich schlecht konzentrieren“ ist nicht ADHS.
 * - Fehlt eine Angabe, bleibt das Feld leer. Leer heißt unbekannt, nicht „keine Unterschiede“.
 */

export interface AlltagsGruppe {
  id: string;
  label: string;
  count?: number;
  /** Satzteil des Textes, aus dem die Gruppe gelesen ist. */
  beleg: string;
  selectedValues: Record<string, string>;
  genannt: string[];
}

/** Schreibung vereinheitlichen, damit die Regeln nur eine Form kennen müssen. */
const falten = (s: string) =>
  s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').replace(/\s+/g, ' ');

const ZAHLWERT: Record<string, number> = {
  zwei: 2, drei: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwolf: 12
};
const ZAHL = String.raw`\d{1,2}|zwei|drei|vier|f[uü]nf|sechs|sieben|acht|neun|zehn|elf|zw[oö]lf`;
export const LERNENDE = String.raw`(?:grundsch[uü]ler|mitsch[uü]ler|sch[uü]ler|teilnehmer|berufssch[uü]ler)(?:innen|in|n)?(?:[*:_]innen)?|kind(?:er|ern|e)?|lernenden?|teilnehmenden?|jugendlichen?|erwachsenen?|studierenden?|azubis?|auszubildenden?|jungen|m[aä]dchen|sus|tn|leute`;

/**
 * Mengenwörter, die nur einen Teil der Gruppe meinen. „viele“ zählt dazu, „alle“ und „die meisten“ nicht.
 * Kasusendungen: „einem Teil fehlt …“, „überfordern einen Teil der Klasse“.
 */
const TEIL_WORT = String.raw`einigen?|manchen?|mehreren?|einzelnen?|vielen?|wenigen?|ein\s+paar|(?:die\s+)?anderen?|ein(?:en|em)?\s+(?:kleiner\w*\s+|gro(?:ß|ss)er\w*\s+|guter\w*\s+)?teil|ein(?:em)?\s+(?:drittel|viertel|f[uü]nftel)|(?:die|der)\s+h[aä]lfte`;
const EIN_LERNENDER = String.raw`ein(?:e[rnm]?|s)?\s+(?:[\wäöüß]+\s+)?(?:${LERNENDE})`;
const TEIL_RE = new RegExp(
  String.raw`(?<![\wäöüß-])(?:(${TEIL_WORT})|(${ZAHL})|(${EIN_LERNENDER}))(?![\wäöüß-])`,
  'gi'
);
/** Davor stehendes Wort, mit dem die Zahl keine Teilgruppe zählt: „Klasse 6“, „meine sechs Schüler“, „alle zehn Kinder“. */
const KEINE_TEILZAHL_DAVOR =
  /(?:\b(?:klassen?|kl|jahrgang\w*|jgst|jg|stufe|phase|stunde|seite|aufgabe|teil|kapitel|nr|der|die|das|den|dem|des|alle|allen|s[aä]mtliche|diese[nrsm]?|meine[nrsm]?|unsere[nrsm]?|ihre[nrsm]?|eine[rnm]?\s+(?:klasse|gruppe|lerngruppe|kurs)|(?:klasse|gruppe|lerngruppe|kurs|klassenst[aä]rke)\s+(?:mit|von|aus))\.?|[\d.,–-])\s*$/i;
const PERSON_AM_ANFANG = new RegExp(String.raw`^\s*(?:(?:der|von|meiner|unserer|den|dieser|ihnen|davon|meinen)\s+){0,2}(?:[a-zäöüß]+\s+){0,2}(?:${LERNENDE}|klasse|gruppe|lerngruppe|kurse?s?)(?![\wäöüß])`, 'i');
const PERSONENZAHL = new RegExp(String.raw`(?<![\wäöüß])(${ZAHL})\s+(?:[a-zäöüß]+\s+)?(?:${LERNENDE})(?![\wäöüß])`, 'gi');
/** Ab dieser Zahl meint eine einzeln genannte Kopfzahl die ganze Klasse, nicht einen Teil. */
const GANZE_KLASSE_AB = 13;

const zahlwert = (s: string): number => (/^\d/.test(s) ? Number(s) : ZAHLWERT[falten(s)]);

/** Satzende nach der Klassenstufe („Mathe Klasse 6. Fünf Kinder …“); „in der 6. Klasse“ ist keins. */
const NACH_STUFE = String.raw`(?<=\b(?:[Kk]lasse|[Kk]l\.|[Jj]ahrgang|[Jj]ahrgangsstufe|[Jj]g\.|[Ss]tufe|[Ss]emester|[Ll]ehrjahr) ?\d{1,2}\.)\s+(?=[A-ZÄÖÜ])`;
const SATZTEILER = new RegExp(String.raw`(?<=[^\d\s.]{2}[.!?])\s+|(?<=\d{2,}[.!?])\s+(?=[A-ZÄÖÜ])|${NACH_STUFE}|[;:\n]+|\s[–—]\s`);
const SATZENDE = new RegExp(String.raw`(?<=[^\d\s.]{2}[.!?])\s+|${NACH_STUFE}|[;\n]+`);

/** Sätze, dann Satzteile: ein neuer Satzteil beginnt dort, wo wieder ein Teil der Gruppe genannt wird. */
function satzteile(text: string): string[] {
  const saetze = text
    .split(SATZTEILER)
    .map((s) => s.trim())
    .filter(Boolean);
  const neuAb = new RegExp(
    String.raw`(?:,\s*(?:(?:und|aber|w[aä]hrend|doch|dagegen|wobei|davon|darunter|sowie)\s+)*|\s+(?:und|aber|w[aä]hrend|sowie|oder)\s+)(?=(?:(?:haben|sind|brauchen|k[oö]nnen|davon|bei|f[uü]r|von)\s+)?(?:${TEIL_WORT}|${ZAHL}|${EIN_LERNENDER})(?![\wäöüß-]))`,
    'gi'
  );
  return saetze.flatMap((s) => s.split(neuAb)).map((s) => s.trim()).filter(Boolean);
}

/** Der Teil der Lernenden, von dem der Satzteil spricht; null, wenn er keinen nennt. */
function teilDerGruppe(teil: string, groessteZahl: number): { count?: number } | null {
  TEIL_RE.lastIndex = 0;
  for (let m = TEIL_RE.exec(teil); m; m = TEIL_RE.exec(teil)) {
    const davor = teil.slice(0, m.index);
    const danach = teil.slice(m.index + m[0].length);
    if (m[3]) return { count: 1 };
    const person = PERSON_AM_ANFANG.test(danach);
    // „Einige Erreger …“, „drei Texte …“: gezählt wird etwas anderes als Lernende.
    if (!person && /^\s+(?:[a-zäöüß]+(?:e|en|er|es)\s+)?[A-ZÄÖÜ][a-zäöüß]/.test(danach) && !/^\s+(?:haben|sind|brauchen|benötigen|können|kennen|verstehen|lesen|arbeiten|kommen|beherrschen|hat|ist|machen|sprechen|tun|fallen|lernen|scheitern|verlieren|werden|müssen|wissen|der|von|mit|fehlen|fehlt)(?![\wäöüß])/.test(danach)) continue;
    // „eines anderen Teams“, „mit anderen“: kein Teil der Lerngruppe.
    if (m[1] && /ander/i.test(m[1]) && /\b(?:ein\w*|der|des|den|jede\w*|mit|von|zu|unter|an)\s+$/i.test(davor)) continue;
    if (m[1]) return {};
    if (KEINE_TEILZAHL_DAVOR.test(davor)) continue;
    if (!person && !/^\s+(?:[a-zäöüß]|DaZ|LRS)/.test(danach)) continue;
    const n = zahlwert(m[2]);
    // „12 Azubis, Anfänger“: die einzige oder größte Kopfzahl vor einem Komma ist die Größe der Gruppe.
    if (person && n >= groessteZahl && /^\s+[a-zäöüß]+(?:\s*$|\s*,(?!\s*(?:die|der|das|welche)\s))/i.test(danach)) continue;
    if (n < 1 || (n >= GANZE_KLASSE_AB && n >= groessteZahl)) continue;
    return { count: n };
  }
  return null;
}

/** Zahlen vor Personenwörtern: die größte ist die Klassengröße, sofern der Text eine nennt. */
const groessteKopfzahl = (text: string): number =>
  Math.max(0, ...[...text.matchAll(PERSONENZAHL)].map((m) => zahlwert(m[1])));

/** Schwierigkeitswort ohne Verneinung davor („keine Probleme mit …“). */
const PROBLEM = String.raw`(?<!kein\w* (?:\w+ )?)(?:schwierigkeiten|probleme?n?|muhe|lucken|unsicher\w*|defizite?n?|nachholbedarf|ruckstande?|schwachen?|schwer|schlecht)\b`;
const NEG = String.raw`\b(?:nicht|kaum|nie|selten|wenig|wenige|kein\w*|fehl\w*|gering\w*)\b`;
const HAPERT = String.raw`(?:${PROBLEM}|${NEG}|\bscheiter\w*|\buberforder\w*|\bstolper\w*|\bstockend|\bmuhsam|\blangsam|\bsteigen\b.*\baus\b)`;
/** Beide Muster im selben Satzteil, Reihenfolge egal. */
const beide = (a: string, b: string) => new RegExp(`^(?=.*(?:${a}))(?=.*(?:${b}))`);

interface Bedarf {
  id: string;
  label: string;
  trifft: (satz: string) => boolean;
  /** Diese Gruppen gelten im selben Satzteil nicht mehr zusätzlich: der genauere Bedarf gewinnt. */
  verdraengt?: string[];
  selectedValues: Record<string, string>;
  genannt: string[];
}
const eins = (...res: RegExp[]) => (s: string) => res.some((r) => r.test(s));

const STARK_WERTE = {
  leistungsniveau: 'leistungsniveau-hoch', vorwissen: 'vorwissen-hoch', denkverarbeitung: 'denkverarbeitung-schnell',
  strukturierung: 'strukturierung-offen', metakognitive: 'metakognitive-stark'
};
const SCHWACH_WERTE = {
  vorwissen: 'vorwissen-gering', leistungsniveau: 'leistungsniveau-gering', strukturierung: 'strukturierung-stark',
  lernstrategien: 'lernstrategien-kaum'
};

const STRUKTUR = {
  label: 'Braucht klare Schritte und Begleitung',
  werte: {
    selectedValues: { metakognitive: 'metakognitive-gering', lernstrategien: 'lernstrategien-kaum', strukturierung: 'strukturierung-stark' },
    genannt: ['metakognitive-gering', 'strukturierung-stark']
  }
};

/** Reihenfolge = Vorrang; ein genauer Bedarf verdrängt den allgemeineren. */
const BEDARFE: Bedarf[] = [
  {
    id: 'vertiefung',
    label: 'Leistungsstark & Vertiefung',
    trifft: eins(
      /\b(?:leistungsstark\w*|leistungsstarker\w*|hochbegabt\w*|begabt\w*|unterforder\w*|fortgeschritten\w*|weit voraus|(?:schon|deutlich|viel) (?:weiter|voraus)|mehr herausforderung\w*|anspruchsvoller\w*|starker\w* (?:schuler|kinder)\w*|sehr stark\b)/,
      new RegExp(String.raw`^(?!.*(?:${NEG})).*\b(?:kann|konn\w*|kenn\w*|weiss|wiss\w*|beherrsch\w*|haben|hat|losen|rechnen)\b(?: \S+){0,5} (?:bereits|schon|langst|sicher|fliessend)\b`),
      new RegExp(String.raw`^(?!.*(?:${NEG})).*\bbeherrsch\w*`),
      /\b(?:schon|bereits)(?: \S+){0,2} (?:weit|gehabt|gelernt|behandelt)\b/,
      /\b(?:ist|sind)\b(?: \S+){0,4} (?:zu (?:leicht|einfach)|sehr gut|besonders gut)\b(?! (?:gelaunt|drauf))/,
      /\b(?:mehr|zusatzliches?) (?:futter|anregung\w*|input)\b|\bwollen mehr\b/
    ),
    verdraengt: ['tempo-schnell', 'struktur'],
    selectedValues: STARK_WERTE,
    genannt: ['vorwissen-hoch', 'leistungsniveau-hoch']
  },
  {
    id: 'tempo-schnell',
    label: 'Arbeitet schnell, früh fertig',
    trifft: eins(
      /\b(?:schnell\w*|fruh\w*|vorzeitig|rasch|immer als erste\w*|nach (?:wenigen|kurzer|\d+|zwei|drei|funf|zehn) ?(?:minuten|zeit)?)(?: \S+){0,4} (?:durch|fertig)\b/,
      /\bfertig(?: \S+){0,2} (?:schnell|fruh)/,
      /\barbeite\w*(?: \S+){0,3} (?:sehr |deutlich |viel |zu )?schnell(?:er)?\b/,
      /\b(?:sind|ist) (?:\w+ )?schneller\b/,
      /\bsehr schnelle\b|\bruckzuck\b|\bim nu\b|\bzugig\w*/,
      /\bnach der halfte der zeit\b|\bin der halben zeit\b|\bvor (?:allen|den) anderen fertig\b/,
      /\blangweil\w*/
    ),
    selectedValues: { denkverarbeitung: 'denkverarbeitung-schnell' },
    genannt: ['denkverarbeitung-schnell']
  },
  {
    id: 'tempo-langsam',
    label: 'Arbeitet langsamer, braucht mehr Zeit',
    trifft: eins(
      /\b(?:mehr|zusatzliche|langere?|viel) (?:\w+ )?(?:bearbeitungs|arbeits|lern)?zeit\b/,
      /\blangsam(?:er|es|em|en|eren)?\b/,
      /\b(?:brauch\w*|benotig\w*)(?: \S+){0,4} langer\b/,
      /\b(?:werden|wird|sind|ist)(?: \S+){0,3} (?:nie|nicht|selten|kaum)(?: \S+){0,3} fertig\b/,
      /\bzeitzuschlag\b|\bdoppelt so lang\w*|\bin der (?:\w+ )?zeit nicht\b/,
      /\btempo\b(?: \S+){0,2} (?:nicht|kaum|zu hoch|zu schnell)\b/
    ),
    verdraengt: ['vorwissen-gering'],
    selectedValues: { denkverarbeitung: 'denkverarbeitung-langsam' },
    genannt: ['denkverarbeitung-langsam']
  },
  {
    id: 'daz',
    label: 'DaZ & Sprachsensibel',
    trifft: eins(
      /\b(?:sprech\w*|spricht|konn\w*|kann|versteh\w*|hab\w*|hat|mit)\b(?: \S+){0,3} (?:kaum|wenig|schlecht|nicht gut|geringe\w*|erst wenig)(?: \S+){0,2} deutsch(?:kenntnis\w*)?\b/,
      /\b(?:lern\w*|sind|ist|seit)\b(?: \S+){0,5} (?:erst|seit)(?: \S+){0,5} (?:deutsch|in deutschland)\b/,
      /\b(?:neu zugewandert\w*|gefluchtet\w*|neu in deutschland|andere\w* (?:erst|mutter|herkunfts)sprache)\b|\bdeutsch\b(?: \S+){0,3} (?:nicht|zweite)(?: \S+){0,2} (?:mutter|erst)?sprache\b/
    ),
    verdraengt: ['sprache', 'lesen', 'vorwissen-gering', 'struktur'],
    selectedValues: { sprachkompetenz: 'sprachkompetenz-gering', ausdrucksfaehigkeit: 'ausdrucksfaehigkeit-eingeschraenkt' },
    genannt: ['sprachkompetenz-gering', 'ausdrucksfaehigkeit-eingeschraenkt']
  },
  {
    id: 'sprache',
    label: 'Sprachliche Hürden (Fachsprache)',
    trifft: eins(
      beide(String.raw`\b(?:fach|bildungs)?(?:sprache|sprachlich\w*|\w*wortschatz\w*|begriffe?n?|worter\w*|ausdrucken|formulier\w*)\b|\bfach(?:begriff|wort|worter|sprach)\w*|\bdeutsch\w*\b`, String.raw`${HAPERT}|\bhilf\w*|\bunterstutz\w*|\bentlast\w*|\bklein\w*`),
      /\bforderbedarf(?: im bereich)? sprache\b|\bsprach(?:hilfe|unterstutzung|schwierigkeit|problem|barriere)\w*/
    ),
    verdraengt: ['lesen', 'vorwissen-gering', 'struktur'],
    selectedValues: { sprachkompetenz: 'sprachkompetenz-mittel', ausdrucksfaehigkeit: 'ausdrucksfaehigkeit-eingeschraenkt' },
    genannt: ['ausdrucksfaehigkeit-eingeschraenkt']
  },
  {
    id: 'lesen',
    label: 'Lesen und Textverständnis',
    trifft: eins(
      beide(String.raw`\b(?:lesen|lese|liest|leser\w*|\w*text\w*|arbeitsauftr\w*|aufgabenstell\w*|anweisung\w*|arbeitsanweisung\w*|sinnentnehm\w*|alphabetisiert)\b`, HAPERT),
      /\blese(?:problem|schwierigkeit|schwach|anfang)\w*/
    ),
    verdraengt: ['vorwissen-gering', 'struktur', 'tempo-langsam'],
    selectedValues: { ausdrucksfaehigkeit: 'ausdrucksfaehigkeit-eingeschraenkt', 'foerderbedarf-sprache': 'foerderbedarf-sprache-gelegentlich' },
    genannt: ['ausdrucksfaehigkeit-eingeschraenkt', 'foerderbedarf-sprache-gelegentlich']
  },
  {
    id: 'konzentration',
    label: 'Kurze Konzentration',
    trifft: eins(
      beide(String.raw`\b(?:konzentr\w*|aufmerksam\w*|bei der sache)\b`, String.raw`${HAPERT}|\bnur\b|\bkurz\w*|\blasst\b|\bschnell\b`),
      /\bkonzentrations(?:problem|schwierigkeit|schwach)\w*/,
      /\b(?:leicht|schnell|stark|standig) (?:abgelenkt|ablenkbar)\w*|\blassen sich(?: \S+){0,3} ablenken|\bunruhig\w*|\bunkonzentriert\w*|\bstillsitzen\b|\bschweif\w*(?: \S+){0,2} ab\b|\bzappel\w*/
    ),
    verdraengt: ['vorwissen-gering', 'struktur', 'tempo-schnell'],
    selectedValues: { strukturierung: 'strukturierung-stark' },
    genannt: ['strukturierung-stark']
  },
  {
    id: 'zusammenarbeit',
    label: 'Zusammenarbeit fällt schwer',
    trifft: eins(
      beide(String.raw`\b(?:gruppen?|gruppenarbeit\w*|partner\w*|team\w*|zusammen\w*|miteinander|kooper\w*|mit anderen)\b`, `${PROBLEM}|${NEG}|\\bkonflikt\\w*|\\bstreit\\w*|\\bungern\\b`),
      /\bstreiten\b|\bstoren in gruppen?\b|\blieber allein\w*/
    ),
    verdraengt: ['vorwissen-gering', 'struktur'],
    selectedValues: { 'soziale-kompetenzen': 'soziale-kompetenzen-eingeschraenkt' },
    genannt: ['soziale-kompetenzen-eingeschraenkt']
  },
  {
    id: 'schuechtern',
    label: 'Schüchtern & geringe Beteiligung',
    trifft: eins(
      /\b(?:meld|trau|beteilig|ausser)\w* sich(?: \S+){0,5} (?:nie|nicht|kaum|selten|wenig|ungern)\b/,
      /\b(?:sind|ist)(?: \S+){0,2} (?:still|ruhig|schuchtern|zuruckhaltend|gehemmt)\b|\bsehr still\w*|\bsagen(?: \S+){0,4} (?:nichts|kaum etwas)\b/,
      /\bangst,?(?: \S+){0,3} (?:fehler\w*|sprechen|reden|prufung\w*|vor der klasse|sich zu)/
    ),
    verdraengt: ['vorwissen-gering', 'motivation-gering'],
    selectedValues: {
      'soziale-kompetenzen': 'soziale-kompetenzen-eingeschraenkt', werte: 'werte-vermeidung',
      selbstwirksamkeit: 'selbstwirksamkeit-gering', arbeitsformen: 'arbeitsformen-partner'
    },
    genannt: ['soziale-kompetenzen-eingeschraenkt', 'selbstwirksamkeit-gering']
  },
  {
    id: 'motivation-gering',
    label: 'Geringe Motivation & Aktivierung',
    trifft: eins(
      beide(String.raw`\b(?:motivier\w*|motivation|lust|interess\w*|bock|gerne?)\b`, String.raw`${NEG}|\bschwer\b`),
      /\b(?:unmotiviert\w*|lustlos\w*|desinteress\w*|verweiger\w*|machen(?: \S+){0,3} nicht mit)\b/,
      /\bfind\w*(?: \S+){0,4} (?:trocken|langweilig|uninteressant|sinnlos|unnotig)\b/,
      /\bschalt\w*(?: \S+){0,3} ab\b|\b(?:kaum|nicht|schwer) zu (?:begeistern|motivieren|erreichen)\b/
    ),
    verdraengt: ['vorwissen-gering'],
    selectedValues: {
      engagement: 'engagement-gering', interessen: 'interessen-desinteresse', relevanz: 'relevanz-gering', methoden: 'methoden-spielerisch'
    },
    genannt: ['engagement-gering', 'interessen-desinteresse']
  },
  {
    // Ausdrücklich nach Schritten, Begleitung oder Struktur gefragt: das ist nicht zugleich fehlendes Vorwissen.
    id: 'struktur',
    label: STRUKTUR.label,
    trifft: eins(
      /\bjemanden? neben sich\b|\b(?:klar|fest)\w* (?:ablauf|rahmen|regeln)\b|\bfragen?(?: \S+){0,2} (?:standig|dauernd|immer)\b/,
      /\bwissen(?: \S+){0,2} nicht,? (?:wie|womit|wo) sie(?: \S+){0,3} (?:anfangen|beginnen|vorgehen)\b|\boffene\w* (?:aufgabe|form|phase)\w*(?: \S+){0,2} uberforder\w*/,
      /\ballein\w*(?: \S+){0,2} nicht (?:zurecht|weiter|klar)\b/,
      /\bschritt[- ]fur[- ]schritt\w*|\bkleinschrittig\w*|\bverlieren(?: \S+){0,4} (?:uberblick|faden)\b/
    ),
    verdraengt: ['vorwissen-gering'],
    ...STRUKTUR.werte
  },
  {
    id: 'vorwissen-gering',
    label: 'Geringes Vorwissen (Basis)',
    trifft: eins(
      beide(String.raw`\b(?:grundlag\w*|grundlegend\w*|grundwissen|basiswissen|basics|grundrechen\w*|vorwissen|vorkenntnis\w*|einmaleins|stoff)\b`, String.raw`${HAPERT}|\bnochmal\w*|\bnoch (?:ein)?mal\b|\bwiederhol\w*|\bohne\b|\buben\b`),
      /\b(?:stoff|thema|inhalte?|verfahren|prinzip|regeln?)\b.*\b(?:vergessen|nachhol\w*|nicht verstanden|nicht mitbekommen)\b|\bnoch (?:nie|nicht)\b.*\b(?:gearbeitet|gemacht|gehort|gehabt|gelernt|behandelt|verstanden|begriffen)\b/,
      /\bverwechs\w*|\bfall\w*(?: \S+){0,4} (?:schwer|nicht leicht)\b|\b(?:ist|sind)\b(?: \S+){0,3} (?:sehr|eher|recht|noch) schwach\b|\b(?:zu schwer|gefehlt)\b/,
      /\b(?:kenn\w*|beherrsch\w*|versteh\w*|versteht|konn\w*|kann|kommen|kommt)\b(?: \S+){0,7} (?:noch )?(?:nicht|kaum)(?: \S+){0,2} ?(?:kennen|zurecht|mit|klar)?$/,
      /\b(?:kenn\w*|beherrsch\w*|versteh\w*|konn\w*|kann)\b(?: \S+){0,5} noch (?:gar )?nicht\b/,
      new RegExp(String.raw`\b(?:noch|grosse|erhebliche|deutliche|damit|dabei|beim|bei|mit)\b(?: \S+){0,4} ${PROBLEM}`),
      new RegExp(String.raw`${PROBLEM}(?: \S+){0,2} (?:beim|bei|mit|in)\b`),
      /\b(?:leistungsschwach\w*|leistungsschwacher\w*|schwacher\w*|schwache (?:schuler|kinder|lernende)\w*|abgehangt|nichtschwimmer\w*|anfanger\w*|hinken(?: \S+){0,3} hinterher|weit zuruck|uberforder\w*|verstandnisproblem\w*|wiederholung brauchen|brauchen(?: \S+){0,3} wiederholung)\b/
    ),
    verdraengt: ['struktur'],
    selectedValues: SCHWACH_WERTE,
    genannt: ['vorwissen-gering', 'leistungsniveau-gering']
  },
  {
    id: 'struktur',
    label: STRUKTUR.label,
    trifft: eins(
      /\bschrittweise\w*|\bklare\w* (?:struktur\w*|anleitung\w*|vorgabe\w*|schritte\w*)/,
      /\b(?:brauch\w*|benotig\w*)(?: \S+){0,5} \w*(?:hilfe\w*|unterstutzung|begleitung|betreuung|anleitung\w*|fuhrung|orientierung\w*|beispiele?n?|struktur\w*|gerust\w*|hilfestellung\w*)\b/,
      /\b(?:nicht|kaum|wenig|noch nicht|schwer)(?: \S+){0,2} (?:selbststandig|selbstandig|eigenstandig|allein\w*)\b|\bunselbst\w*/,
      beide(String.raw`\b(?:organisier\w*|planen|selbst einteilen|einteilen)\b`, HAPERT)
    ),
    ...STRUKTUR.werte
  }
];

/** Lernziele, Wünsche und Inhalte: hier spricht der Text nicht über den Stand der Lernenden. */
const KEIN_STAND = /\b(?:sollen?(?![.!?]*$)|sollten|mochten?|ziel(?:e|s)? (?:ist|der|war)|lernziel\w*|am ende|umgang mit|fortbildung|zum thema|rollenspiel|im (?:roman|text|buch|film|drama))\b|^thema\b/;

/** „keine Hilfe“, „keine großen Probleme“, „nicht leistungsstark“: verneinter Bedarf, der keine Gruppe ergeben darf. */
const VERNEINTER_BEDARF =
  /\b(?:kein\w*|ohne) (?:\w+ )?(?:hilfe\w*|unterstutzung|begleitung|schwierigkeiten|probleme?n?|muhe|lucken|orientierung\w*)\b|\bnicht (?:so |sehr |besonders )?(?:leistungsstark|begabt|unterfordert|langsam|unruhig|schuchtern|still|schwach)\w*/g;

/** Lernende mit einem Merkmal ohne Mengenwort („die schnelleren Schüler sind früh fertig“) ergeben hier keine Gruppe. */
export function alltagsGruppen(text: string): AlltagsGruppe[] {
  const raw = (text || '').trim();
  if (!raw) return [];
  const groesste = groessteKopfzahl(raw);
  const out = new Map<string, AlltagsGruppe>();
  for (const teil of satzteile(raw)) {
    const satz = falten(teil).replace(VERNEINTER_BEDARF, '');
    if (KEIN_STAND.test(satz)) continue;
    const menge = teilDerGruppe(teil, groesste);
    if (!menge) continue;
    const weg = new Set<string>();
    for (const b of BEDARFE) {
      if (weg.has(b.id) || !b.trifft(satz)) continue;
      b.verdraengt?.forEach((id) => weg.add(id));
      const da = out.get(b.id);
      if (da) {
        if (da.count == null && menge.count) da.count = menge.count;
        continue;
      }
      out.set(b.id, {
        id: b.id,
        label: b.label,
        ...(menge.count ? { count: menge.count } : {}),
        beleg: teil.replace(/[.!?,\s]+$/, ''),
        selectedValues: { ...b.selectedValues },
        genannt: [...b.genannt]
      });
    }
  }
  return [...out.values()];
}

/** Satzteil des Textes, in dem die Stelle liegt, und ob er einen Teil der Lernenden nennt. */
export function satzteilUm(text: string, index: number): { teil: string; menge: { count?: number } | null } {
  let ab = 0;
  for (const teil of satzteile(text)) {
    const start = text.indexOf(teil, ab);
    if (start < 0) continue;
    if (index >= start && index < start + teil.length) {
      return { teil: teil.replace(/[.!?,\s]+$/, ''), menge: teilDerGruppe(teil, groessteKopfzahl(text)) };
    }
    ab = start + teil.length;
  }
  return { teil: '', menge: null };
}

/** „keine DaZ-Kinder“, „ohne LRS“: das Stichwort ist genannt, aber verneint. „nicht nur“ verneint nicht. */
export const istVerneint = (text: string, index: number): boolean =>
  /\b(?:kein\w*|ohne|nicht(?!\s+nur))\s+(?:[\wäöüß-]+\s+(?:mit\s+|und\s+|oder\s+)?){0,2}$/i.test(text.slice(Math.max(0, index - 60), index));

/** Zahlwörter vor Lernenden oder Stichwörtern als Ziffer, damit eine Mengenregel für beide Schreibungen reicht. */
export const mitZiffern = (text: string): string =>
  text
    .replace(/(?<![\wäöüß])(zwei|drei|vier|f[uü]nf|sechs|sieben|acht|neun|zehn|elf|zw[oö]lf)(?=\s)/gi, (w) => String(zahlwert(w)))
    .replace(new RegExp(String.raw`(?<![\wäöüß])ein(?:e[rnm]?)?(?=\s+(?:${LERNENDE})(?![\wäöüß]))`, 'gi'), '1');

// ---------------------------------------------------------------------------------------------------------------
// Angaben zur Differenzierung selbst
// ---------------------------------------------------------------------------------------------------------------

export type Unterschiedsdimension = 'vorwissen' | 'leistung' | 'tempo' | 'sprache' | 'lesen' | 'selbststaendigkeit' | 'interesse' | 'motivation' | 'alter';
export type Differenzierungsform = 'niveaus' | 'hilfen' | 'sprachhilfen' | 'zusatz' | 'umfang' | 'zeit' | 'wahl' | 'gruppen' | 'material';
/** quelle „stundenleser“: nicht im Text belegt, sondern vom Stundenleser gelesen (Wahrscheinlichkeit über der Schwelle). */
interface Angabe<T extends string> { wert: T; beleg: string; quelle?: 'stundenleser' }

export interface DifferenzierungsAngaben {
  /** Wie weit die Lernenden auseinanderliegen; dimensionen leer heißt: Unterschied genannt, aber nicht worin. */
  spannweite?: Angabe<'aehnlich' | 'verschieden'> & { dimensionen: Unterschiedsdimension[] };
  ziel?: Angabe<'gemeinsam' | 'mindestziel' | 'zieldifferent'>;
  formen: Array<{ id: Differenzierungsform; beleg: string; quelle?: 'stundenleser' }>;
  /** Ausdrücklich nicht gewollt („ohne Tippkarten“); fehlt, wenn der Text nichts ausschließt. */
  ausgeschlossen?: Array<{ id: Differenzierungsform; beleg: string }>;
  steuerung?: Angabe<'lehrkraft' | 'lernende'>;
  grundlage?: Angabe<'test' | 'beobachtung' | 'selbsteinschaetzung' | 'unbekannt'>;
}

const DIMENSIONEN: Array<[Unterschiedsdimension, RegExp]> = [
  ['vorwissen', /\b(?:vorwissen\w*|vorkenntnis\w*|vorerfahrung\w*|wissensst\w*|kenntnisst\w*)/],
  ['leistung', /\b(?:leistungs\w*|lernst(?:and|ande)\w*|kompetenzst\w*|lernniveau\w*|(?<!sprach)niveau\w*)/],
  ['tempo', /\b(?:arbeits|lern)?tempo\b|\barbeitsgeschwindigkeit\w*|\bschnell und langsam\b/],
  ['sprache', /\b(?:sprachniveau\w*|sprachst(?:and|ande)\w*|sprachkenntnis\w*|deutschkenntnis\w*|sprachkompetenz\w*|sprachlich\w*)/],
  ['lesen', /\b(?:lese(?:niveau|fertigkeit|kompetenz|fahigkeit|tempo|anfang|verstandnis|stand)\w*|flussige\w* lesern?)/],
  ['selbststaendigkeit', /\bselbst(?:st)?andig\w*/],
  ['interesse', /\binteressen?\b/],
  ['motivation', /\bmotivation\w*|\bmotiviert\b/],
  ['alter', /\baltersgemischt\w*|\bjahrgangsgemischt\w*|\bjahrgangsubergreifend\w*|\balter\b/]
];
/** Wörter, die ohne weitere Angabe von der Lerngruppe sprechen; Gemische und Katalyse sind Chemie. */
const VERSCHIEDEN_ALLEIN = /\b(?:heterogen\w*(?! (?:gemisch|katalys|stoff|gleichgewicht)\w*)|leistungsunterschied\w*|leistungsgemischt\w*|leistungsheterogen\w*|(?:alters|jahrgangs)gemischt\w*|jahrgangsubergreifend\w*|inhomogen\w* (?:klasse|gruppe|lerngruppe))/;
const VERSCHIEDEN = /\b(?:unterschiedlich\w*|verschieden\w*|heterogen\w*|gemischt\w*|grosse\w* (?:schere|spannweite|unterschiede?|streuung)|gehen(?: \S+){0,3} auseinander|\w*gemischt)\b/;
const AEHNLICH = /\b(?:homogen\w*|(?:ahnlich|vergleichbar|gleich)\w* (?:\w+ )?(?:stand|niveau|vorwissen|vorkenntnis\w*|lernstand|leistungsstand|tempo)|ahnlich (?:stark|weit))\b/;
const VON_LERNENDEN = new RegExp(String.raw`\b(?:klasse|gruppe|lerngruppe|kurs|${falten(LERNENDE)})\b`);

const FORMEN: Array<[Differenzierungsform, RegExp]> = [
  ['niveaus', /\b(?:(?:zwei|drei|vier|\d|mehrere\w*|verschiedene\w*|unterschiedliche\w*|auf) (?:\w+ )?(?:niveaus?|niveaustufen|schwierigkeitsstufen|schwierigkeitsgrade\w*|anforderungsniveaus?)|niveaustufe\w*|(?:niveau)?differenzierte\w* (?:aufgabe|arbeitsbl|material|text)\w*|gestufte\w* aufgabe\w*|leichtere\w*(?: \w+)? und schwerere\w*)/],
  ['hilfen', /\b(?:tippkarte\w*|hilfekarte\w*|hilfskarte\w*|gestufte\w* hilfe\w*|lernhilfe\w*|scaffold\w*)/],
  ['sprachhilfen', /\b(?:satzanfange?\w*|satzstarter\w*|satzmuster\w*|wortliste\w*|wortspeicher\w*|wortbank|formulierungshilfe\w*|sprachhilfe\w*)/],
  ['zusatz', /\b(?:zusatzaufgabe\w*|zusatzliche aufgaben|sternchenaufgabe\w*|expertenaufgabe\w*|knobelaufgabe\w*)/],
  ['umfang', /\b(?:weniger aufgaben|reduzierte\w* umfang)/],
  ['zeit', /\b(?:zeitzuschlag\w*|mehr (?:bearbeitungs)?zeit (?:geben|bekommen)|im eigenen tempo|individuelle\w* tempo)/],
  ['wahl', /\b(?:wahlaufgabe\w*|wahlpflicht\w*|wahlen (?:sie )?(?:\w+ )?(?:selbst|frei|aus)|freie wahl|(?:selbst|frei) (?:aus)?wahlen|lerntheke\w*|auswahlmoglichkeit\w*)/],
  ['gruppen', /\b(?:fordergruppe\w*|niveaugruppe\w*|leistungsgruppe\w*|leistungshomogene\w* gruppe\w*|leistungsheterogene\w* gruppe\w*|kleingruppenforderung)/],
  ['material', /\b(?:(?:text|material|arbeitsblatt)\w* in (?:einfacher|leichter) sprache|vereinfachte\w* text\w*|unterschiedliche\w* material\w*|differenzierungsmaterial\w*)/]
];

/** „… und mit Tippkarten“, „… aber mit Tippkarten“: ein neues Glied, die Verneinung davor gilt nicht mehr. */
const NEUES_GLIED = /\b(?:und|aber|sondern|dafur) (?:lieber )?mit (?:\S+ )?$/;
/** „auf Fördergruppen möchte ich verzichten“, „Tippkarten möchte ich nicht“. */
const VERZICHT_DAVOR = /\bauf (?:\S+ ){0,2}$/;
const VERZICHT_DANACH = /^\S*(?: [^\s,]+){0,4} verzichte\w*\b/;
const NACHGESTELLT = /^\S*(?: [^\s,]+){0,2} weglassen\b|^\S* (?:mochte|mochten|will|wollen|brauche|nutze|verwende)(?: [^\s,]+){0,2} (?:nicht|keine)\b/;

/** Nennt der Satz die Form als gewollt, als ausgeschlossen oder gar nicht? Eine gewollte Nennung geht vor. */
function formImSatz(satz: string, re: RegExp): 'gewollt' | 'ausgeschlossen' | null {
  let out: 'ausgeschlossen' | null = null;
  for (const m of satz.matchAll(new RegExp(re.source, 'g'))) {
    const davor = satz.slice(0, m.index);
    const danach = satz.slice(m.index + m[0].length);
    const verneint =
      (istVerneint(satz, m.index) && !NEUES_GLIED.test(davor)) || NACHGESTELLT.test(danach) || (VERZICHT_DAVOR.test(davor) && VERZICHT_DANACH.test(danach));
    if (!verneint) return 'gewollt';
    out = 'ausgeschlossen';
  }
  return out;
}

const angabe = <T extends string>(saetze: Array<{ roh: string; satz: string }>, regeln: Array<[T, RegExp]>): Angabe<T> | undefined => {
  for (const [wert, re] of regeln) {
    const s = saetze.find((x) => re.test(x.satz));
    if (s) return { wert, beleg: s.roh };
  }
  return undefined;
};

/** Gelesene Merkmale je Wert mit Wahrscheinlichkeit (Stundenleser, Feld merkmalsverteilung der Anfrage). */
export type GeleseneMerkmale = Record<string, Record<string, number>>;

/** Beleg einer Angabe, die nicht im Text steht, sondern gelesen ist. */
export const BELEG_STUNDENLESER = 'vom Stundenleser aus dem Text gelesen';
/**
 * Schwellen und Werte der sechs Merkmale der Binnendifferenzierung (Köpfe des Stundenlesers) in den Werten der App. Gemessen an
 * 400 echten Stunden (evaluation/merkmale-texte/BINNENDIFFERENZIERUNG.md): die Art der Differenzierung bestätigt die Lesung in
 * 91 % der Fälle ab 0,5, die Zuteilung in 74 % erst ab 0,7. Werte ohne Gegenstück in der App bleiben weg.
 */
const SCHWELLE: Record<string, number> = { zuweisung: 0.7 };
const FORM_NACH_ART: Record<string, Differenzierungsform> = {
  niveaus: 'niveaus', hilfen: 'hilfen', umfang: 'umfang', zeit: 'zeit', sprache: 'sprachhilfen', gruppen: 'gruppen', lernweg: 'wahl', zugang: 'material', zusatz: 'zusatz'
};
const DIMENSION_NACH_UNTERSCHIED: Record<string, Unterschiedsdimension> = {
  grundlagen: 'vorwissen', leistung: 'leistung', unterforderung: 'leistung', 'tempo-langsam': 'tempo', 'tempo-schnell': 'tempo', 'deutsch-gering': 'sprache',
  fachsprache: 'sprache', lesen: 'lesen', selbststaendigkeit: 'selbststaendigkeit', konzentration: 'selbststaendigkeit', motivation: 'motivation',
  interesse: 'interesse', alter: 'alter'
};

function gelesen(m: GeleseneMerkmale | undefined, feld: string): string[] {
  const s = SCHWELLE[feld] ?? 0.5;
  return Object.entries(m?.[feld] ?? {})
    .filter(([w, p]) => p >= s && w !== 'keine-angabe')
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w);
}

/**
 * Ergänzt die Angaben aus dem Text um die gelesenen Merkmale. Bei Zielstruktur und Zuteilung geht der Text vor; bei Art der
 * Differenzierung, Unterschieden und Kenntnis des Lernstands der Stundenleser, weil die Regeln dort öfter falsche Werte setzen
 * (an 200 geschriebenen Texten bestätigt: Art 33 gegen 90 %, Unterschiede 56 gegen 91 %, Lernstand 64 gegen 80 %). Was der Text
 * ausschließt („ohne Tippkarten“), bleibt ausgeschlossen.
 */
function ergaenzeGelesenes(out: DifferenzierungsAngaben, m: GeleseneMerkmale | undefined): DifferenzierungsAngaben {
  if (!m) return out;
  const q = { beleg: BELEG_STUNDENLESER, quelle: 'stundenleser' as const };
  const nein = new Set((out.ausgeschlossen ?? []).map((f) => f.id));
  const formen = [...new Set(gelesen(m, 'differenzierungsart').map((w) => FORM_NACH_ART[w]).filter(Boolean))].filter((id) => !nein.has(id));
  // Hat der Leser ein Feld gelesen, gilt nur er: Was die Regeln dann noch hinzufügten, traf an D2 und BE nie (BINNENDIFFERENZIERUNG.md).
  if (formen.length || m.differenzierungsart) out.formen = formen.map((id) => ({ id, ...q }));
  const dimensionen = [...new Set(gelesen(m, 'unterschied').map((w) => DIMENSION_NACH_UNTERSCHIED[w]).filter(Boolean))];
  const het = gelesen(m, 'heterogenitaet')[0];
  if (dimensionen.length || het === 'verschieden') out.spannweite = { wert: 'verschieden', dimensionen, ...q };
  else if (het === 'aehnlich') out.spannweite = { wert: 'aehnlich', dimensionen: [], ...q };
  else if (m.heterogenitaet || m.unterschied) delete out.spannweite;
  const grundlage = gelesen(m, 'lernstandskenntnis')[0] as NonNullable<DifferenzierungsAngaben['grundlage']>['wert'] | undefined;
  if (grundlage && ['test', 'beobachtung', 'selbsteinschaetzung', 'unbekannt'].includes(grundlage)) out.grundlage = { wert: grundlage, ...q };
  const ziel = gelesen(m, 'zielstruktur')[0] as NonNullable<DifferenzierungsAngaben['ziel']>['wert'] | undefined;
  if (!out.ziel && ziel && ['gemeinsam', 'mindestziel', 'zieldifferent'].includes(ziel)) out.ziel = { wert: ziel, ...q };
  const steuerung = gelesen(m, 'zuweisung')[0];
  if (!out.steuerung && (steuerung === 'lehrkraft' || steuerung === 'lernende')) out.steuerung = { wert: steuerung, ...q };
  return out;
}

/**
 * Was der Text über die Differenzierung sagt; nichts gesagt heißt Feld fehlt. Mit `gelesen` (Stundenleser) füllen die sechs
 * Merkmale der Binnendifferenzierung mit (ergaenzeGelesenes).
 */
export function leseDifferenzierung(text: string, gelesen?: GeleseneMerkmale): DifferenzierungsAngaben {
  return ergaenzeGelesenes(leseDifferenzierungImText(text), gelesen);
}

function leseDifferenzierungImText(text: string): DifferenzierungsAngaben {
  const saetze = (text || '')
    .split(SATZENDE)
    .map((s) => s.trim().replace(/[.!?]+$/, ''))
    .filter(Boolean)
    .map((roh) => ({ roh, satz: falten(roh) }));
  const out: DifferenzierungsAngaben = { formen: [] };

  for (const { roh, satz } of saetze) {
    const allein = VERSCHIEDEN_ALLEIN.test(satz);
    // Die Dimension muss beim Unterschiedswort stehen, sonst beschreibt „unterschiedlich“ den Inhalt.
    const stuecke = satz.split(/,| und (?=\S+ und )/).filter((t) => VERSCHIEDEN.test(t) || VERSCHIEDEN_ALLEIN.test(t));
    const dimensionen = DIMENSIONEN.filter(
      ([id, re]) => stuecke.some((t) => re.test(t)) && (!['interesse', 'motivation', 'alter', 'selbststaendigkeit'].includes(id) || VON_LERNENDEN.test(satz))
    ).map(([id]) => id);
    if (allein || dimensionen.length) {
      out.spannweite = { wert: 'verschieden', dimensionen: [...new Set([...(out.spannweite?.dimensionen ?? []), ...dimensionen])], beleg: out.spannweite?.beleg ?? roh };
    } else if (!out.spannweite && AEHNLICH.test(satz) && !/\bnicht\b/.test(satz)) {
      out.spannweite = { wert: 'aehnlich', dimensionen: [], beleg: roh };
    }
    for (const [id, re] of FORMEN) {
      const wie = formImSatz(satz, re);
      if (!wie) continue;
      const liste = wie === 'gewollt' ? out.formen : (out.ausgeschlossen ??= []);
      if (!liste.some((f) => f.id === id)) liste.push({ id, beleg: roh });
    }
  }
  // Widersprechen sich zwei Sätze („keine Tippkarten“ … „die Schwächeren bekommen Tippkarten“), gilt der Wunsch.
  const strittig = out.ausgeschlossen?.filter((a) => !out.formen.some((f) => f.id === a.id));
  if (strittig?.length) out.ausgeschlossen = strittig;
  else delete out.ausgeschlossen;

  const ziel = angabe<'gemeinsam' | 'mindestziel' | 'zieldifferent'>(saetze, [
    ['zieldifferent', /\bzieldifferen\w*|\bandere\w* lernziel\w*|\bnach (?:eigenem|anderem) lehrplan\b/],
    ['mindestziel', /\bnicht alle mussen\b|\b(?:alle|jede\w*)\b.*\bmindestens (?!\S+ (?:minuten|satz|worter|bisher|mal|stellen|runden)|zwei|drei|vier|funf|\d)|\bmindestens (?!zwei|drei|vier|funf|\d).*\b(?:alle|jede\w*)\b|\bmindest(?:ziel|standard|anforderung)\w*|\bfundamentum\b/],
    ['gemeinsam', /\bzielgleich\w*|\b(?:gleiche|selbe|dasselbe|gemeinsame)\w* (?:lern)?ziel\w*|\bdass\b(?: \S+){0,3} alle\b|\balle\b(?: \S+){0,8} am ende\b|\bam ende\b(?: \S+){0,3} alle\b|\balle\b(?: \S+){0,3} sollen\b.*\b(?:konnen|beherrschen|erreichen|schaffen)\b/]
  ]);
  if (ziel) out.ziel = ziel;
  const steuerung = angabe<'lehrkraft' | 'lernende'>(saetze, [
    ['lernende', /\b(?:wahlen|entscheiden|suchen|bestimmen|durfen)\b(?: \S+){0,4} (?:selbst|selber|frei|aussuchen|auswahlen)\b|\bselbst (?:aus)?wahlen\b|\bfreie wahl\b/],
    ['lehrkraft', /\bich (?:teile|ordne|weise|gruppiere|bilde|gebe)\b.*\b(?:gruppe\w*|ein|zu|kinder\w*|schuler\w*)\b|\bwerden (?:von mir )?(?:eingeteilt|zugeteilt|zugewiesen)\b|\bvon mir eingeteilt\b/]
  ]);
  if (steuerung) out.steuerung = steuerung;
  const grundlage = angabe<'test' | 'beobachtung' | 'selbsteinschaetzung' | 'unbekannt'>(saetze, [
    ['unbekannt', /\b(?:weiss|kenne)\b(?: \S+){0,3} (?:noch )?nicht\b.*\b(?:wer|wie weit|was die|lernstand|vorwissen)\b|\bneue klasse\b|\blernstand (?:ist )?unbekannt\b/],
    ['test', /\b(?:nach|laut|aus|im|ergab|zeigte)\b.*\b(?:eingangs|vor|lernstands|diagnose|einstufungs)test\w*|\blernstandserhebung\w*|\bdiagnosetest\w*|\beingangstest\w*/],
    ['selbsteinschaetzung', /\bselbsteinschatzung\w*|\bschatzen sich(?: \S+){0,3} selbst ein\b/],
    ['beobachtung', /\bich habe beobachtet\b|\bmir (?:ist )?aufgefallen\b|\bin der letzten stunde (?:hat sich )?gezeigt\b/]
  ]);
  if (grundlage) out.grundlage = grundlage;
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Rückfrage
// ---------------------------------------------------------------------------------------------------------------

export type Bedarfsvorlage = Pick<AlltagsGruppe, 'id' | 'label' | 'selectedValues' | 'genannt'>;

/** Bedarfe, die zu einer genannten Dimension passen; ohne Dimension die häufigsten Unterschiede (Setzung der App). */
const BEDARFE_ZUR_DIMENSION: Record<Unterschiedsdimension, string[]> = {
  vorwissen: ['vorwissen-gering', 'vertiefung'],
  leistung: ['vorwissen-gering', 'vertiefung'],
  tempo: ['tempo-langsam', 'tempo-schnell'],
  sprache: ['daz', 'sprache'],
  lesen: ['lesen'],
  selbststaendigkeit: ['struktur'],
  interesse: ['motivation-gering'],
  motivation: ['motivation-gering'],
  alter: ['vorwissen-gering', 'vertiefung', 'struktur']
};
const HAEUFIGE_BEDARFE = ['vorwissen-gering', 'vertiefung', 'tempo-langsam', 'tempo-schnell', 'sprache', 'lesen', 'struktur'];

const vorlage = (id: string): Bedarfsvorlage => {
  const b = BEDARFE.find((x) => x.id === id)!;
  return { id: b.id, label: b.label, selectedValues: { ...b.selectedValues }, genannt: [...b.genannt] };
};

/** Bedarfe zu einem genannten Wunsch (Setzung der App). */
const BEDARFE_ZUM_WUNSCH: Partial<Record<Differenzierungsform | 'mindestziel', string[]>> = {
  mindestziel: ['vorwissen-gering', 'tempo-langsam'],
  niveaus: ['vorwissen-gering', 'vertiefung'],
  hilfen: ['vorwissen-gering', 'struktur', 'tempo-langsam'],
  sprachhilfen: ['daz', 'sprache'],
  zusatz: ['tempo-schnell', 'vertiefung'],
  umfang: ['tempo-langsam', 'vorwissen-gering'],
  zeit: ['tempo-langsam', 'lesen'],
  gruppen: ['vorwissen-gering'],
  material: ['lesen', 'daz', 'vorwissen-gering']
  // wahl: „Lerntheke“ und „Wahlaufgaben“ nennen meist die Arbeitsweise aller, daher keine Rückfrage.
};

/** Bedarfe zur Auswahl, wenn der Text Hilfen oder ein Mindestziel nennt, aber nicht, für wen. */
export function bedarfeZumWunsch(angaben: DifferenzierungsAngaben): { beleg: string; vorschlaege: Bedarfsvorlage[] } | null {
  const wuensche = [
    ...(angaben.ziel?.wert === 'mindestziel' ? [{ id: 'mindestziel' as const, beleg: angaben.ziel.beleg }] : []),
    ...angaben.formen
  ].filter((w) => BEDARFE_ZUM_WUNSCH[w.id]);
  if (!wuensche.length) return null;
  return { beleg: wuensche[0].beleg, vorschlaege: [...new Set(wuensche.flatMap((w) => BEDARFE_ZUM_WUNSCH[w.id]!))].map(vorlage) };
}

/** Bedarfe zur Auswahl, wenn der Text Unterschiede nennt, aber keine Teilgruppe. Übernommen wird nichts von selbst. */
export function bedarfeZurAuswahl(angaben: DifferenzierungsAngaben): Bedarfsvorlage[] {
  if (angaben.spannweite?.wert !== 'verschieden') return [];
  const ids = angaben.spannweite.dimensionen.flatMap((d) => BEDARFE_ZUR_DIMENSION[d]);
  return [...new Set(ids.length ? ids : HAEUFIGE_BEDARFE)].map(vorlage);
}
