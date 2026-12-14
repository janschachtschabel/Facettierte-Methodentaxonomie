/**
 * Full-taxonomy multi-parameter process/chain selection engine (FMT 4.1) structured along all 7 interdependent
 * didactic parameter fields and the 5 macro topologies (I-PS, PS-I, Sandwich, 4C/ID-Ganzaufgabe, Adaptiv-Verzweigt):
 *
 * 1. Ziele & Alignment       : zieltyp, zielart (F01), lernfunktion (F04 -> schritte[].funktion), nachweis, stundenstellung, liefert
 * 2. Fachlogik               : fachbereich (domaenenSpezifisch vs. domain-general), handlung (FMT F03), kernHandlungen, situationssignale (vocab.json)
 * 3. Didaktik & Kognition    : ansatz (F09), anleitung (F11), sequenzlogik (I-PS vs. PS-I), Kipppunkt klasse (Kl. 1-5 vs. 6+) x CLT / Expertise-Reversal
 * 4. Lernende                : bildungsstufe, ungeeignetBeiStufe, vorwissen, heterogenitaet (separated from diagnoseBedarf!), ohneSchrift/schrift-gering, sensibel
 * 5. Soziales & Lehrkraft    : gruppe vs. gruppeEmpfohlen, interaktion, tandem, kooperativ
 * 6. Kontext & Ressourcen    : zeitMin vs. mindestZeitMin/empfohlenZeitMin, raum, modus (Synchronitaet online/hybrid/asynchron), termine (mehrteilig)
 * 7. Topologie & Laufzeit    : topologie (5 Grundtopologien), Orchestration Load (Schritte x Zeit x Gruppe), Spezialisten-Gating
 *
 * Pure, deterministic, auditable: returns the full score breakdown per chain and parameter field.
 */
import type { Funktionskette } from './types.js';
import { normZielart } from './zielart.js';
import { zielklauseln } from './zielklauseln.js';

/** ASCII-folds German umlauts, ß, and diacritics (e.g. Café -> cafe) so JS \b word boundaries work reliably. */
function falt(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export interface ProzessSignale {
  // 1. Ziele & Alignment
  zieltyp?: string;
  /** True when zieltyp was explicitly passed as structured field (not inferred from free text). */
  zieltypExplizit?: boolean;
  zielart?: string;
  lernfunktion: string[];
  nachweis?: string;
  stundenstellung: string[];
  liefert: string[];

  // 2. Fachlogik & Domänenzyklen
  fachbereich?: string;
  /** Native FMT F03 learner action(s) extracted by matcher.lesen(). */
  handlungFmt: string[];
  /** Weighted domain-specific learner actions extracted from free text (action -> strength 0.5..1.5). */
  kernHandlungen: Record<string, number>;
  /** Active FMT 4.1 situation signal IDs (from data/vocab.json `situationssignal`). */
  situationssignale: string[];

  // 3. Didaktik & Kognition
  /** Only genuine approach families (art='approach_family') steering chain selection. */
  ansatz: string[];
  /** Cross-cutting principles (art='principle', e.g. inklusiv, differenziert, sprachsensibel) for Stage 2/method ranking. */
  querschnittsPrinzipien?: string[];
  /** Educational tasks (art='education_task', e.g. global-bne, demokratisch) for Stage 3/briefing. */
  bildungsaufgaben?: string[];
  /** Contextual frames (art='frame', e.g. digital, hybrid-blended) for Stage 2/context filtering. */
  rahmen?: string[];
  anleitung: string[];
  /** Parsed grade level (1..13) when mentioned or inferred from situationssignale.klasse (Kipppunkt Kl. 1-5 vs. 6+). */
  klasse?: number;
  hatHoheElementinteraktivitaet: boolean;
  explizitErkunden: boolean;

  // 4. Lernende
  bildungsstufe?: string;
  vorwissen?: string;
  hatDiagnoseBedarf: boolean;
  hatHeterogenitaet: boolean;
  ohneSchrift: boolean;
  sprachniveau?: string;

  // 5. Soziales & Lehrkraft
  gruppe?: number;
  interaktion: string[];

  // 6. Kontext & Ressourcen
  zeitMin?: number;
  raum?: string;
  modus?: string;
  termine?: number;
  ohneInternet?: boolean;

  // Optional semantic similarity (kept for ablation / future use; default weight 0)
  e5KettenAehnlichkeit?: Record<string, number>;
}

export interface KettenGewichte {
  // 1. Ziele & Alignment
  zieltypExplizit: number;
  zieltypText: number;
  zielart: number;
  lernfunktionMatch: number;
  nachweisMatch: number;
  stundenstellungMatch: number;
  // 2. Fachlogik
  fachbereichMatch: number;
  fachbereichFremd: number;
  handlungFmtMatch: number;
  kernHandlung: number;
  situationssignalMatch: number;
  spezifitaetBonus: number;
  // 3. Didaktik & Kognition
  ansatzMatch: number;
  anleitungMatch: number;
  cltSequenz: number;
  klasseKipppunkt: number;
  // 4. Lernende
  bildungsstufeMatch: number;
  bildungsstufeUngeeignet: number;
  ohneSchriftMatch: number;
  // 5. Soziales & Lehrkraft
  gruppePassung: number;
  interaktionMatch: number;
  // 6. Kontext & Ressourcen
  zeitZuKurz: number;
  zeitOptimal: number;
  raumMatch: number;
  modusUngeeignet: number;
  termineMakro: number;
  // 7. Topologie & Laufzeit
  topologiePassung: number;
  spezialistOhneAnlass: number;
  e5Semantik: number;
}

export const STANDARD_KETTEN_GEWICHTE: KettenGewichte = {
  // 1. Ziele & Alignment
  zieltypExplizit: 7.5,
  zieltypText: 4.0,
  zielart: 1.0,
  lernfunktionMatch: 0,
  nachweisMatch: 0.8,
  stundenstellungMatch: 1.2,
  // 2. Fachlogik
  fachbereichMatch: 0.9,
  fachbereichFremd: -4.2,
  handlungFmtMatch: 1.2,
  kernHandlung: 3.5,
  situationssignalMatch: 0,
  spezifitaetBonus: 0.4,
  // 3. Didaktik & Kognition
  ansatzMatch: 1.1,
  anleitungMatch: 0.8,
  cltSequenz: 1.6,
  klasseKipppunkt: 0,
  // 4. Lernende
  bildungsstufeMatch: 0.7,
  bildungsstufeUngeeignet: -4.8,
  ohneSchriftMatch: 0.3,
  // 5. Soziales & Lehrkraft
  gruppePassung: 0.6,
  interaktionMatch: 0.6,
  // 6. Kontext & Ressourcen
  zeitZuKurz: -2.0,
  zeitOptimal: 0.5,
  raumMatch: 0.9,
  modusUngeeignet: -2.5,
  termineMakro: 0.3,
  // 7. Topologie & Laufzeit
  topologiePassung: 0,
  spezialistOhneAnlass: -2.5,
  e5Semantik: 0
};

export interface KettenBewertung {
  kette: Funktionskette;
  punkte: number;
  felder: {
    zieleAlignment: number;
    fachlogik: number;
    didaktikKognition: number;
    lernende: number;
    sozialesLehrkraft: number;
    kontextRessourcen: number;
    topologieLaufzeit: number;
  };
  treffer: string[];
  verstoesse: string[];
}

/**
 * Domain-specific learner action patterns [actionId, regex on ASCII-folded text, specificityWeight].
 * All patterns run on `falt(text)` (ä->ae, ö->oe, ü->ue, ß->ss) so JS `\b` boundaries work 100% reliably.
 */
const HANDLUNG_MUSTER: Array<[string, RegExp, number]> = [
  // Scientific experiment / empirical fieldwork / stochastic model simulation
  ['act.experiment', /\b(?:experiment\w*|schuelerversuch|versuch\w*\s+(?:planen|durchfuehr|auswert)|(?:planen|durchfuehr\w*)[^.]{0,35}\bversuch\w*|hypothese\w*|messreihe|messung|titrier\w*|mikroskopier\w*|knallgas|stromkreis\s+(?:bauen|aufbauen|untersuchen)|schaltungen\s+bauen|sichere\s+schaltungen|bedingungen\s+(?:kontrolliert\s+)?variier\w*|stofftrennung|filtration|eindampfen|destillier\w*|gemisch\w*\s+trenn\w*|saeure[- ]?base|osmose|lichtabhaengigkeit|temperaturabhaengigkeit|ph[- ]?wert\w*\s+mess|modellversuch|modellsimulation|wuerfel\w*[^.]{0,30}(?:zerfall|simulat)|laborexperiment|versuchsaufbau|bodenprofil\s+im\s+feld|gelaendetag.*kartier)\b/, 1.35],
  // Iterative engineering / design cycle
  ['act.design_iterate', /\b(?:prototyp\w*|brueckenbau|bau[- ]?challenge|entwerfen\s+und\s+bauen|bauen\s+und\s+testen|ux[- ]?test|paper[- ]?prototyp|konstruier\w*\s+und\s+test|design[- ]?thinking|iterativ\w*\s+(?:entwickel|verbesser))\b/, 1.4],
  // Diagnostic & targeted support (note: "diagnostizierte LRS/ADHS" is learner heterogeneity, NOT diagnostic lesson!)
  ['act.diagnose_support', /\b(?:lernstand\w*|uebergangsdiagnose|diagnos\w*\s+und\s+(?:foerder|gezielt\s+aufarbeit|aufarbeit)|foerderstunde|luecken\s+(?:schliessen|aufarbeit|erkennen|beheben|diagnostizier)|klausurrueckgabe|fehleranalyse.*ueberarbeit|einzelnachhilfe|gezielte\s+foerderung|viele\s+luecken|klassenarbeit.*wiederhol|vorbereitung\s+auf\s+die\s+klassenarbeit)\b/, 1.35],
  // Pragmatic text & media analysis
  ['act.analyse_text_media', /\b(?:sachtext\w*|steckbrief\s+festhalten|rhetorisch\w*\s+mittel|redeanalyse|karikaturanalyse|textvergleich|fachartikel\s+(?:kritisch|analysier|diskutier)|exegese|unterrichtsplanung\w*\s+analysier|medienanalyse|werbeanalyse|zeitungsartikel\s+analysier|rede\s+analysier)\b/, 1.3],
  // Historical / media source work
  ['act.source_work', /\b(?:quellenkrit\w*|quellenarbeit|quellen[- ]?und|primaerquelle|historisch\w*\s+quelle|nachrichtenquelle\w*|fake\s+news.*quelle\w*|oral[- ]?history|zeitzeugen|archiv\w*|propagandaplakat|geschichtsquelle|urkunde|karikatur\s+aus\s+dem|quellen\s+(?:auswert|analysier|vergleichen)|menschen[- ]?und\s+buergerrechte\s+\d{4}\s+im\s+vergleich)\b/, 1.35],
  // Aesthetic / literary / musical work reception
  ['act.receive_work', /\b(?:gedicht\w*|ballade|fabel\w*\s+(?:lesen|analysier|verstehen)|kurzgeschichte|roman|drama|szene\s+aus|maerchen|literarisch\w*|bildanalyse|designanalyse|werkbetrachtung|hoerbeispiel|musikstueck|sinfonie|komposition|expressionismus|gemaelde|epoche|faust|kafka|zauberlehrling|lied\s+hoeren|karneval\s+der\s+tiere|songtext\w*|textinterpretation|uebersetzungstraining|shakespeare|macbeth|charakteranalyse|hoehlengleichnis|hoerend\s+erkennen|schoepfungsgeschichte\s+erleben)\b/, 1.25],
  // Simulation / role-play / negotiation / professional conversation (excludes physical/stochastic model simulations!)
  ['act.simulate_role', /\b(?:planspiel|krisensimulation|simulationsraum|rollenspiel|verhandlung\w*|gerichtsverhandlung|gerichtsprozess|podiumsdiskussion|parlament|konferenz\s+simulier|scrum\s+simulier|beratungsgespraech\w*|reklamationsgespraech\w*|kundengespraech\w*|patientengespraech\w*|anamnesegespraech\w*|vorstellungsgespraech\w*|entwicklungsgespraech\w*|mitarbeitergespraech\w*|fallkonferenz|verkaufsgespraech\w*|anlageberatung|gespraechsfuehrung|durchspielen|krisenstab|marktspiel|argumentationstraining|angebot\s+und\s+nachfrage.*spielerisch)\b/, 1.4],
  // Task-based language teaching / mediation
  ['act.mediate_language', /\b(?:sprachmittlung|mediation|task[- ]?based|tblt|authentisch\w*\s+(?:aufgabe|kommunikationsaufgabe|reisesituation|anfrage)|e[- ]?mail\s+(?:beantworten|.*schreiben).*(?:englisch|franzoesisch|spanisch|support)|troubleshooting\s+manual|bewerbung\s+auf\s+(?:englisch|franzoesisch|spanisch)|sprachmittl\w*|sinngemaess\w*\s+vermittel\w*|vermittel\w*[^.]{0,50}(?:englisch|franzoesisch|spanisch|austauschgruppe)|adressatenbezug)\b/, 1.4],
  // Oral speaking / dialogue practice (language classes)
  ['act.speak_dialogue', /\b(?:sprechen\s+ueben|dialog\w*\s+(?:fuehren|ueben|bestellen)|alltagsgespraech|cafegespraech|einkaufen\s+und\s+arztbesuch|im\s+restaurant|at\s+the\s+restaurant|im\s+cafe|telefonisch\s+vereinbaren|muendlich\w*\s+(?:kommunikation|austausch|ueben|praesentieren)|rein\s+muendlich|gedichtvortrag|aussprache\s+ueben|freies\s+sprechen|konversation|sprechuebung|gespraechsrollen|kurzes\s+gespraech|wortschatz\s+(?:einkaufen|alltag|muendlich|animals|weather))\b/, 1.3],
  // Ethical / political / controversial judgment
  ['act.judge', /\b(?:urteilsbildung|sachurteil|werturteil|beurteilt|dilemma\w*|ethisch\w*|moralisch\w*|pro[- ]?und[- ]?contra|debatte|debattier\w*|stellungnahme|kontrovers\w*|streitfrage|position\s+beziehen|kritisch\w*\s+(?:beurteil|bewert|diskutier|hinterfrag|reflektier)|waegen\s+argumente\s+ab|zielkonflikt\w*|gerechtigkeit|freiheitsentziehend|todesstrafe|gentechnik|klimapolitik|sterbehilfe|tierethik|menschenrechte|abwaegen|bewerten|interessenkonflikt\w*|trolley[- ]?problem|kategorischer\s+imperativ|utilitarismus|szenarioanalyse|oekobilanz|lebenszyklusanalyse|streikrecht|verantwortung\s*\(|(?:smart\s+city|fiskalpolitik|atomkraft|kapitalismus)\s+vs\.?)\b/, 1.3],
  // Psychomotor movement skill
  ['act.perform_movement', /\b(?:schwimm\w*|turnen|handstand|rolle\s+vorwaerts|sprung\w*|werfen\s+und\s+fangen|ballspiel|basketball|volleyball|fussball|badminton|leichtathletik|weitsprung|tanz\w*|choreografie|hip[- ]?hop|bodypercussion|radfahr\w*|fahrradtraining|schonraum|parcours|balancier\w*|klettern|erste[- ]?hilfe|reanimation|lagerung\s+von\s+patienten|kinaesthetik|dribbeln|passen\s+und\s+fangen)\b/, 1.35],
  // Physical conditioning / endurance training
  ['act.train_conditioning', /\b(?:ausdauer\w*|krafttraining|kondition\w*|zirkeltraining|intervalltraining|pulsmessung|pulskurve|herzfrequenz|fitnesstraining|trainingslehre\s+praxis)\b/, 1.4],
  // Vocational complete action (Informieren–Planen–Entscheiden–Ausführen–Kontrollieren–Bewerten)
  ['act.complete_action', /\b(?:vollstaendig\w*\s+handlung|lernfeld|kundenauftrag|arbeitsauftrag|fertig\w*\s+(?:eines|einer)\s+(?:werkstueck|bauteil|schaltung)|fruehstueck\s+zubereiten|kochen|backen|lehrkueche|werkstatt.*(?:saegen|loeten|fraesen|drehen|montier|verdraht|installier)|unterweisung\w*\s+(?:planen|durchfuehren)|vier[- ]?stufen[- ]?methode|pflegeplanung|rezeptur|werkstueck\s+herstellen|holzverbindung|metallbearbeitung|schaltkreis\s+verdrahten|sps[- ]?programmierung|kassenabrechnung|geschaeftsprozess|angebotserstellung|angebotsvergleich|nutzwertanalyse|schutzmassnahmen.*pruefen|rest[- ]?api[- ]?design|werbungskosten.*fall|web[- ]?layout|wartung\s+und\s+inspektion|risikoanalyse\s+und\s+meilensteinplanung|bodenarten\s+bestimmen)\b/, 1.4],
  // Creative / written / coding / artistic production
  ['act.create', /\b(?:gestalt\w*|malen|farbmischen|blaetterdruck|drucken|ton\w*\s+(?:arbeiten|aufbautechnik)|basteln|komponier\w*|improvisation|eigene[nr]?\s+(?:fabel|geschichte|text|skizze|kompositorisch\w*\s+skizze|plakat|comic|podcast|video|song|beat|code|programm|website|app|choreografie)|bildergeschichte\s+.*schreiben|buchvorstellung\s+vorbereiten|eroerterung\s+.*(?:schreiben|strukturieren)|essay[- ]?einleitung|fotografie\b(?!.*einsteiger.*verstehen)|bildkomposition|programmier\w*|scratch|python|html|css|kreatives\s+schreiben|academic\s+writing|abstract.*verfassen|inhaltsangabe\s+schreiben|brief\b[^.]{0,40}\bschreiben|zentralperspektive|skizze\s+(?:anfertig|entwickel|erstell|zeichn)|kompositorisch\w*\s+skizz\w*|fotoauftrag|modell\s+bauen)\b/, 1.32],
  // Procedural practice / algorithms / calculations / grammar drills / formal schemas
  ['act.execute_procedure', /formular\w*\s+(?:lesen|ausfuellen)|\b(?:sql[- ]?abfrag\w*|datenbank\w*\s+abfrag\w*|ueben|einueben|festigen|rechnen|berechnen|rechenweg\w*|loesen\s+von\s+(?:gleichungen|aufgaben)|ableitungsregeln|bruchrechnung|einmaleins|schriftlich\w*\s+(?:addier|subtrahier|multiplizier|dividier)|buchungssaetz\w*|buchfuehrung|kalkulation|grammatik\s+ueben|going[- ]?to[- ]?future|will[- ]?future|zeitformen\s+ueben|kommasetzung|rechtschreibung|richtig\s+schreiben|uhrzeit\s+lesen|notenwerte.*klatschen|orientierung\s+im\s+atlas|gradnetz|umwandeln|bedienen\s+und|reliefkarten\s+nutzen|smartphone[- ]?grundlagen|verfahren\s+(?:anwenden|ueben|trainier)|algorithmen\s+anwenden|statistik\s+berechnen|dreisatz|prozentrechnung|prozentwert|prozentsatz|grundwert|kurvendiskussion|integrale\s+berechnen|gehoerbildung|noten\s+lesen|stellenwerttafel|gutachtenstil|pruefungsschema|syntaxbaeume|winkel\s+messen|technische\s+zeichnungen\s+lesen|literaturrecherche)\b/, 1.25],
  // Explicit safety / direct instruction / novice step-by-step introduction
  ['act.safety_instruct', /\b(?:arbeitssicherheit|sicherheitsunterweisung|brandschutz|formatkreissaege|unfallverhuetung|hygieneregeln|gefahrstoffunterweisung|pflichtunterweisung|erstunterweisung|anfangsunterricht|buchstabeneinfuehrung|verdoppeln\s+und\s+halbieren|halbschriftliche\s+addition|passe\s+compose|reimwoerter\s+erkennen|silben\s+klatschen|schritt[- ]?fuer[- ]?schritt\s+einfuehr|kleinschrittig\w*\s+(?:anleit|einfuehr|erklaer)|explizit\w*\s+(?:erklaer|einfuehr|instruktion))\b/, 1.25],
  // Play-based primary learning
  ['act.play_learn', /\b(?:spielerisch\w*|lernspiel\w*|bewegungsspiel|spiel\s+und\s+bewegung|spielbasiert)\b/, 1.2],
  // 5E / Inquiry / Phenomenon exploration
  ['act.explore', /\b(?:entdeck\w*|phaenomen\w*|forschend\w*|5e|erkunden|exkursion|selbststaendig\w*\s+(?:herausfind|erarbeit|untersuch)|praktisch\s+verstehen|lichtbrechung)\b/, 1.2],
  // Experience & reflection (social learning, conflict, team, parents, coaching — NOT optical reflection!)
  ['act.experience_reflect', /\b(?:erfahrung\w*|selbsterfahrung|reflexion\w*(?!\s+am\s+spiegel)|retrospektive|teambuilding|vertrauen|konflikt\w*|cybermobbing|mobbing|klassengemeinschaft|achtsamkeit|stressbewaeltigung|elternabend|familienbildung|wut|frustration|perspektivwechsel|empathie|soziales\s+lernen|zivilcourage|erinnerungskultur|stolpersteine|teilen\s+und\s+fairness)\b/, 1.25],
  // Problem solving / PBL / Case study
  ['act.solve_problem', /\b(?:problemloes\w*|knobelei|knobelaufgabe|sachaufgaben\s+.*loesen|pbl|siebensprung|fallvignette|optimierungsproblem|modellier\w*\s+problem|komplex\w*\s+fallproblem|fallbasiert\w*\s+lernen|schuldenfallen|validierung\s+von\s+simulationsergebnissen)\b/, 1.25],
  // Peer-Review / Kolloquium / Exposé feedback (Paket 6)
  ['act.peer_review', /\b(?:peer[- ]?review\w*|kolloquium.*expose\w*|expose\w*.*(?:review|begutacht|feedback)|kollegiale\w*\s+(?:ueberarbeitung|begutachtung)|zwischenkritik|pin[- ]?up|studio[- ]?kritik|entwurfs[- ]?kritik)\b/, 1.4],
  // Exam & class-test preparation (v2 sprint)
  ['act.exam_prep', /\b(?:pruefungsvorbereitung|klassenarbeitsvorbereitung|klausurvorbereitung|vorbereitung\s+auf\s+die\s+(?:klassenarbeit|klausur|pruefung|abschlusspruefung)|repetitorium\s+vor\s+der\s+klausur)\b/, 1.4],
  // Flipped Classroom Q&A & synchronous consolidation (v2 sprint)
  ['act.flipped_qa', /\b(?:flipped\s+classroom|inverted\s+classroom|vorab[- ]?(?:video|lektuere|input)|asynchron\w*\s+(?:video|input|lektuere)|q\s*&\s*a[- ]?(?:session|stunde|vertiefung))\b/, 1.4],
  // Social-emotional self-regulation training (v2 sprint)
  ['act.sel_regulate', /\b(?:selbstregulation\w*|emotionsregulation\w*|wutbewaeltigung|impulskontrolle|stopp[- ]?(?:strategie|regel)|sozial[- ]?emotional\w*\s+training|foerderschwerpunkt\s+(?:ese|emotional))\b/, 1.4],
  // Project / pitch / business canvas
  ['act.project_build', /\b(?:projektdoppelstunde|projektwoche|projektarbeit|business\s+model\s+canvas|entwickeln\s+und\s+pitchen|startup\s+entwickeln)\b/, 1.3],
  // Fact recall / vocabulary / memorization
  ['act.recall', /\b(?:vokabel\w*\s+(?:lernen|wiederhol|abfrag)|auswendig|abfragen|faktenwissen|begriffe\s+sichern|quiz\s+zur\s+wiederholung)\b/, 1.2],
  // Generic concept building (deliberately lower specificity weight 0.55 so it never drowns out specialist cycles!)
  ['act.explain', /\b(?:verstehen|erklaeren|aufbau\s+(?:der|des|einer)|funktionsweise|zusammenhang|merkmale|begriff\w*|systematik|theorie|ueberblick|kennenlernen|grundlagen\s+(?:der|des|von))\b/, 0.55]
];

const STELLUNG_MUSTER: Array<[string, RegExp]> = [
  ['projekt', /\b(?:projekt\w*|projektwoche|projektarbeit|projektdoppelstunde|4[- ]?woechig|mehrwoechig|blockseminar|2\s+tage)\b/],
  ['diagnose', /\b(?:diagnos\w*(?!tiziert\w*\s+(?:lrs|adhs|autismus|dyskalkulie))|lernstand|uebergangsdiagnose|luecken|foerderstunde|klausurrueckgabe|fehleranalyse)\b/],
  ['pruefung', /\b(?:klassenarbeit|klausur|abitur\w*|pruefungsvorbereitung|pruefungsangst|nachhilfe)\b/],
  ['unterweisung', /\b(?:unterweisung|arbeitssicherheit|brandschutz|einweisung|erstunterweisung|pflichtunterweisung)\b/],
  ['uebung', /\b(?:ueben|uebung\w*|festigen|trainier\w*|vertief\w*|anwenden|automatisier\w*)\b/],
  ['wiederholung', /\b(?:wiederhol\w*|auffrisch\w*|reaktivier\w*|repetitorium)\b/],
  ['einfuehrung', /\b(?:einfuehrung|erste\s+schritte|neu\s+einfuehren|einstieg\s+in|grundlagen|kennenlernen)\b/]
];

/**
 * 4-way approach separation derived from `data/fmt4/ansatzregister.json`:
 * only `approach_family` steers Stage 1 (macro chain selection); `principle`, `education_task` and `frame`
 * are preserved separately for Stage 2 (method selection / differentiation) and Stage 3 (briefing).
 */
const ANSATZ_PRINZIPIEN = new Set([
  'bewegt', 'anschaulich', 'exemplarisch', 'induktiv', 'deduktiv', 'differenziert',
  'inklusiv', 'sprachsensibel', 'mehrsprachig', 'konstruktivistisch', 'kompetenzorientiert'
]);
const ANSATZ_BILDUNGSAUFGABEN = new Set([
  'interkulturell', 'global-bne', 'demokratisch', 'sozial', 'berufsorientiert'
]);
const ANSATZ_RAHMEN = new Set([
  'faecheruebergreifend', 'interdisziplinaer', 'dual', 'digital', 'hybrid-blended',
  'mobil', 'gamebasiert-escape-room', 'ki-gestuetzt', 'waldorf', 'jenaplan'
]);

export function trenneAnsaetze(codes: readonly string[]) {
  const familien: string[] = [];
  const prinzipien: string[] = [];
  const bildungsaufgaben: string[] = [];
  const rahmen: string[] = [];
  for (const raw of codes) {
    const c = raw.replace(/^approach\./, '');
    if (ANSATZ_PRINZIPIEN.has(c)) prinzipien.push(c);
    else if (ANSATZ_BILDUNGSAUFGABEN.has(c)) bildungsaufgaben.push(c);
    else if (ANSATZ_RAHMEN.has(c)) rahmen.push(c);
    else familien.push(c);
  }
  return { familien, prinzipien, bildungsaufgaben, rahmen };
}

/** Extracts grade number (1..13) from German class expressions like "4. Klasse", "Kl. 7", "Q1/12. Klasse". */
function leseKlasse(folded: string, signalKlasse?: number): number | undefined {
  if (signalKlasse != null) return signalKlasse;
  const m = folded.match(/\b(?:klasse|kl\.?)\s*(\d{1,2})\b|\b(\d{1,2})\.\s*(?:klasse|kl\.?)\b/);
  if (m) {
    const n = Number(m[1] || m[2]);
    if (n >= 1 && n <= 13) return n;
  }
  if (/\b(?:q1|12\.\s*kl|jahrgang\s*12)\b/.test(folded)) return 12;
  if (/\b(?:q2|13\.\s*kl|jahrgang\s*13)\b/.test(folded)) return 13;
  return undefined;
}

/** Extracts full-taxonomy process signals from free text + already-parsed request fields + FMT 4.1 situation signals. */
export function extrahiereProzessSignale(
  text: string,
  kriterien: Record<string, unknown>,
  fachBereichFallback?: string,
  opts?: {
    zieltypExplizit?: boolean;
    e5KettenAehnlichkeit?: Record<string, number>;
    situationssignale?: string[];
    klasse?: number;
  }
): ProzessSignale {
  const rawFolded = falt(text || '');
  const clausesFolded = falt(zielklauseln(text || '').join(' . ') || text || '');
  const fachbereich = kriterien.fachbereich ? String(kriterien.fachbereich) : fachBereichFallback;

  const kernHandlungen: Record<string, number> = {};
  for (const [act, re, strength] of HANDLUNG_MUSTER) {
    if (re.test(clausesFolded)) kernHandlungen[act] = strength;
    else if (re.test(rawFolded)) kernHandlungen[act] = Number((strength * 0.78).toFixed(2));
  }
  // Guard: "zeichnen" in arts/aesthetics is creative production, NOT in math/linguistics/engineering
  if (fachbereich === 'aesthetik' && /\bzeichnen\b/.test(rawFolded) && !kernHandlungen['act.create']) {
    kernHandlungen['act.create'] = 1.2;
  }
  // Guard: "reflexion" in physics/optics ("Lichtbrechung und Reflexion") is NOT personal reflection
  if (fachbereich === 'nawi-technik' && /\b(?:lichtbrechung|spiegel|optik)\b/.test(rawFolded)) {
    delete kernHandlungen['act.experience_reflect'];
  }

  const stundenstellung: string[] = [];
  for (const [st, re] of STELLUNG_MUSTER) {
    if (re.test(rawFolded)) stundenstellung.push(st);
  }
  const listOf = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v ? [String(v)] : []);
  const zeitMin = typeof kriterien.zeitMin === 'number' ? kriterien.zeitMin : undefined;
  const gruppe = typeof kriterien.gruppe === 'number' ? kriterien.gruppe : undefined;
  const termine = typeof kriterien.termine === 'number' ? kriterien.termine : undefined;
  const situationssignale = opts?.situationssignale || [];
  const klasse = leseKlasse(rawFolded, opts?.klasse);

  // Diagnostic need is strictly separated from learner heterogeneity ("diagnostizierte LRS/ADHS" is heterogeneity!)
  const hatDiagnoseBedarf =
    /\b(?:lernstand\w*|uebergangsdiagnose|diagnos\w*\s+und\s+foerder|luecken\s+(?:schliessen|aufarbeit|erkennen|beheben)|klausurrueckgabe|foerderstunde|einzelnachhilfe|fehleranalyse)\b/.test(
      rawFolded
    );
  const hatHeterogenitaet =
    /\b(?:heterogen|foerderbedarf|inklusi|lrs|daz|adhs|autismus|dyskalkulie|kaum\s+alphabet|pruefungsangst|einfache\s+sprache|kurze\s+aufmerksamkeit)\b/.test(
      rawFolded
    );
  const hatHoheElementinteraktivitaet =
    /\b(?:anfangsunterricht|buchstabeneinfuehrung|zehneruebergang|erstunterweisung|sicherheitsunterweisung|ohne\s+vorwissen|kaum\s+vorwissen|kurze\s+aufmerksamkeit)\b/.test(
      rawFolded
    );
  const explizitErkunden = /\b(?:forschend|entdeckend|5e|untersuchen|experiment|pbl|siebensprung|problemloes|exkursion)\b/.test(rawFolded);
  const ohneSchrift =
    (Array.isArray(kriterien.ohneSchrift) && kriterien.ohneSchrift.length > 0) ||
    kriterien.ohneSchrift === true ||
    situationssignale.includes('schrift-gering') ||
    /\b(?:kein\s+(?:lesen|schreiben)|ohne\s+(?:lesen|schreiben)|rein\s+muendlich)\b/.test(rawFolded);

  let raum = kriterien.raum ? String(kriterien.raum) : undefined;
  if (!raum && /\bsimulationsraum\b/.test(rawFolded)) raum = 'simulationsraum';

  const { familien, prinzipien, bildungsaufgaben, rahmen } = trenneAnsaetze(listOf(kriterien.ansatz));

  return {
    zieltyp: kriterien.zieltyp ? String(kriterien.zieltyp) : undefined,
    zieltypExplizit: opts?.zieltypExplizit ?? false,
    zielart: normZielart(kriterien.zielart ? String(kriterien.zielart) : undefined),
    lernfunktion: listOf(kriterien.lernfunktion),
    nachweis: kriterien.nachweis ? String(kriterien.nachweis) : undefined,
    stundenstellung,
    liefert: listOf(kriterien.liefert),
    fachbereich,
    handlungFmt: [...listOf(kriterien.handlung), ...listOf(kriterien.handlung2)],
    kernHandlungen,
    situationssignale,
    ansatz: familien,
    querschnittsPrinzipien: prinzipien,
    bildungsaufgaben,
    rahmen,
    anleitung: listOf(kriterien.anleitung),
    klasse,
    hatHoheElementinteraktivitaet,
    explizitErkunden,
    bildungsstufe: kriterien.bildungsstufe ? String(kriterien.bildungsstufe) : undefined,
    vorwissen: kriterien.vorwissen ? String(kriterien.vorwissen) : undefined,
    hatDiagnoseBedarf,
    hatHeterogenitaet,
    ohneSchrift,
    sprachniveau: kriterien.sprachniveau ? String(kriterien.sprachniveau) : undefined,
    gruppe,
    interaktion: listOf(kriterien.interaktion),
    zeitMin,
    raum,
    modus: kriterien.modus ? String(kriterien.modus) : undefined,
    termine,
    ohneInternet: Boolean(kriterien.ohneInternet),
    e5KettenAehnlichkeit: opts?.e5KettenAehnlichkeit
  };
}

/** Scores and ranks all candidate chains using all 7 interdependent didactic parameter fields (28 parameters). */
export function bewerteKetten(
  ketten: Funktionskette[],
  s: ProzessSignale,
  w: KettenGewichte = STANDARD_KETTEN_GEWICHTE
): KettenBewertung[] {
  const SPECIALIST_CHAINS = new Set([
    'experiment', 'quellenarbeit', 'simulation', 'aufgabenbasiert', 'pbl-siebensprung',
    'projektlernen', 'kondition-training', 'spielbasiert', 'design-zyklus',
    'text-medienanalyse', 'diagnostizieren-foerdern', 'problemloesen', 'fuenf-e',
    'kooperatives-lernen', 'faktenwissen', 'peer-review-feedback',
    'pruefungsvorbereitung', 'flipped-qa', 'sel-regulation'
  ]);
  const results: KettenBewertung[] = [];

  for (const k of ketten) {
    const treffer: string[] = [];
    const verstoesse: string[] = [];

    // Collect step-level native taxonomy values directly from data/ketten.json
    const schrittFunktionen = new Set<string>(k.schritte.flatMap((st) => st.funktion || []));
    const schrittHandlungen = new Set<string>(k.schritte.flatMap((st) => st.handlung || []));

    // ── 1. Ziele & Alignment ──
    let zieleAlignment = 0;
    if (s.zieltyp && s.zieltyp === k.id) {
      const isFalseSprechen = !s.zieltypExplizit && k.id === 'sprechen' && s.fachbereich && s.fachbereich !== 'sprachen';
      if (!isFalseSprechen) {
        zieleAlignment += s.zieltypExplizit ? w.zieltypExplizit : w.zieltypText;
        treffer.push(`zieltyp=${k.id}`);
      }
    }
    if (s.zielart && (k.zielart || []).includes(s.zielart)) {
      zieleAlignment += w.zielart;
      treffer.push(`zielart=${s.zielart}`);
    }
    // Native FMT F04 lernfunktion matched against chain step functions
    const fnMatches = s.lernfunktion.filter((fn) => schrittFunktionen.has(fn));
    if (fnMatches.length) {
      zieleAlignment += w.lernfunktionMatch * Math.min(1.5, fnMatches.length);
      treffer.push(`fn=${fnMatches.join(',')}`);
    }
    if (s.nachweis && (k.nachweis || []).includes(s.nachweis)) {
      zieleAlignment += w.nachweisMatch;
      treffer.push(`nachweis=${s.nachweis}`);
    }
    const stMatches = s.stundenstellung.filter((st) => (k.stundenstellung || []).includes(st));
    if (stMatches.length) {
      zieleAlignment += w.stundenstellungMatch * Math.min(1.4, stMatches.length);
      treffer.push(`stellung=${stMatches.join(',')}`);
    }

    // ── 2. Fachlogik (Domain, Native F03, Core Learner Actions, Situationssignale) ──
    let fachlogik = 0;
    const fachLen = (k.fachbereiche || []).length;
    if (s.fachbereich && fachLen) {
      if (k.fachbereiche!.includes(s.fachbereich)) {
        fachlogik += w.fachbereichMatch;
        treffer.push(`fach=${s.fachbereich}`);
      } else if (k.domaenenSpezifisch) {
        // Only truly domain-specific cycles get penalized outside their subject area
        fachlogik += w.fachbereichFremd;
        verstoesse.push(`fachfremd(${s.fachbereich})`);
      }
    }
    // Native FMT F03 handlung from matcher.lesen()
    const fmtHandlungMatches = s.handlungFmt.filter((h) => schrittHandlungen.has(h) || (k.kernHandlungen || []).includes(h));
    if (fmtHandlungMatches.length) {
      fachlogik += w.handlungFmtMatch * Math.min(1.5, fmtHandlungMatches.length);
      treffer.push(`f03=${fmtHandlungMatches.join(',')}`);
    }
    // Domain-specific learner actions from text
    const matchedActs = (k.kernHandlungen || [])
      .filter((act) => s.kernHandlungen[act] != null)
      .map((act) => ({ act, strength: s.kernHandlungen[act] }));
    // Project action also triggers projektlernen
    if (k.id === 'projektlernen' && s.kernHandlungen['act.project_build'] != null) {
      matchedActs.push({ act: 'act.project_build', strength: s.kernHandlungen['act.project_build'] });
    }
    if (matchedActs.length) {
      const maxStr = Math.max(...matchedActs.map((x) => x.strength));
      const extra = matchedActs.length > 1 ? 0.25 * (matchedActs.length - 1) : 0;
      fachlogik += w.kernHandlung * (maxStr + extra);
      if (k.id !== 'konzeptaufbau' && maxStr >= 1.0) {
        fachlogik += w.spezifitaetBonus;
      }
      treffer.push(`handlung=${matchedActs.map((x) => x.act).join(',')}`);
    }
    // FMT 4.1 data-driven Situationssignale (data/vocab.json)
    const sitMatches = s.situationssignale.filter((sig) => (k.situationssignale || []).includes(sig));
    if (sitMatches.length) {
      fachlogik += w.situationssignalMatch * Math.min(1.6, sitMatches.length);
      treffer.push(`sit=${sitMatches.join(',')}`);
    }
    // Vocational domain cycle (KMK Lernfeld)
    if (k.id === 'vollstaendige-handlung' && s.bildungsstufe === 'berufsbildung' && s.fachbereich === 'beruf-praxis') {
      fachlogik += w.fachbereichMatch * 0.9;
      treffer.push('beruf-lernfeld');
    }

    // ── 3. Didaktik & Kognition (Ansatz, Anleitung, CLT I-PS vs. PS-I, Klassen-Kipppunkt) ──
    let didaktikKognition = 0;
    // Guard: ansatz 'diagnose-feedback' from generic words like "erkennen" only counts if real diagnose signal exists
    const ansatzMatches = s.ansatz.filter((a) => {
      if (a === 'kooperativ') return false;
      if (a === 'diagnose-feedback' && k.id === 'diagnostizieren-foerdern' && !s.hatDiagnoseBedarf) return false;
      return (k.ansatz || []).includes(a);
    });
    if (ansatzMatches.length) {
      didaktikKognition += w.ansatzMatch;
      treffer.push(`ansatz=${ansatzMatches.join(',')}`);
    }
    const anlMatches = s.anleitung.filter((a) => (k.anleitung || []).includes(a));
    if (anlMatches.length) {
      didaktikKognition += w.anleitungMatch;
      treffer.push(`anleitung=${anlMatches.join(',')}`);
    }
    // CLT / Productive Failure polarity (Sinha & Kapur 2021; Kirschner, Sweller & Clark 2006)
    const istUnterstufe = s.bildungsstufe === 'primar' || (s.klasse != null && s.klasse <= 5);
    const istOberstufeOderHochschule =
      s.bildungsstufe === 'sek2' || s.bildungsstufe === 'hochschule' || (s.klasse != null && s.klasse >= 11);

    if (k.sequenzlogik === 'ps-i' && istUnterstufe && !s.explizitErkunden) {
      didaktikKognition -= w.cltSequenz * 1.4;
      verstoesse.push('ps-i-in-kl1-5');
    } else if (k.id === 'direkte-instruktion' && (s.hatHoheElementinteraktivitaet || s.vorwissen === 'gering')) {
      didaktikKognition += w.cltSequenz * 1.2;
      treffer.push('clt-explizit');
    } else if (k.sequenzlogik === 'i-ps' && s.hatHeterogenitaet) {
      didaktikKognition += w.cltSequenz * 0.35;
    } else if (k.sequenzlogik === 'ps-i' && (s.vorwissen === 'hoch' || s.explizitErkunden)) {
      didaktikKognition += w.cltSequenz;
    }

    // Expertise Reversal / Klassen-Kipppunkt (Grafik 1 & 2: Kl. 1-5 favors I-PS, Kl. 11+/Hochschule penalizes over-scripted DI unless safety/novice)
    if (k.id === 'direkte-instruktion' && istUnterstufe) {
      didaktikKognition += w.klasseKipppunkt;
      treffer.push('kl1-5-ips');
    } else if (
      k.id === 'direkte-instruktion' &&
      istOberstufeOderHochschule &&
      !s.hatHoheElementinteraktivitaet &&
      s.vorwissen !== 'gering' &&
      !s.kernHandlungen['act.safety_instruct']
    ) {
      didaktikKognition -= w.klasseKipppunkt * 1.2;
      verstoesse.push('expertise-reversal');
    }

    // ── 4. Lernende (Bildungsstufe, Ungeeignetheit, Diagnosebedarf, ohneSchrift) ──
    let lernende = 0;
    const stufenLen = (k.bildungsstufen || []).length;
    if (s.bildungsstufe) {
      if ((k.ungeeignetBeiStufe || []).includes(s.bildungsstufe) && !(s.zieltypExplizit && s.zieltyp === k.id)) {
        lernende += w.bildungsstufeUngeeignet;
        verstoesse.push(`stufe-ungeeignet(${s.bildungsstufe})`);
      } else if (stufenLen && k.bildungsstufen!.includes(s.bildungsstufe)) {
        lernende += w.bildungsstufeMatch;
      }
    }
    if (s.hatDiagnoseBedarf && k.id === 'diagnostizieren-foerdern') {
      lernende += w.stundenstellungMatch * 1.4;
      treffer.push('diagnose-bedarf');
    }
    if (s.ohneSchrift) {
      if (k.ohneSchriftGeeignet) {
        lernende += w.ohneSchriftMatch;
        treffer.push('ohne-schrift-ok');
      } else {
        lernende -= w.ohneSchriftMatch * 0.6;
      }
    }

    // ── 5. Soziales & Lehrkraft (Gruppengröße, Interaktion, Kooperativ) ──
    let sozialesLehrkraft = 0;
    if (s.gruppe != null && k.gruppeEmpfohlen) {
      const [gMin, gMax] = k.gruppeEmpfohlen;
      if (s.gruppe >= gMin && s.gruppe <= gMax) {
        sozialesLehrkraft += w.gruppePassung * 0.4;
      } else if (s.gruppe > gMax) {
        sozialesLehrkraft -= w.gruppePassung * 1.4;
        verstoesse.push(`gruppe>${gMax}`);
      } else if (s.gruppe < gMin) {
        sozialesLehrkraft -= w.gruppePassung * 0.8;
      }
    }
    if (s.ansatz.includes('kooperativ') && k.id === 'kooperatives-lernen' && !matchedActs.length) {
      sozialesLehrkraft += w.ansatzMatch * 0.6;
    }
    if (s.interaktion.length) {
      if ((s.interaktion.includes('gruppe') || s.interaktion.includes('partner')) && k.id === 'kooperatives-lernen') {
        sozialesLehrkraft += w.interaktionMatch;
        treffer.push(`interaktion=${s.interaktion.join(',')}`);
      }
    }

    // ── 6. Kontext & Ressourcen (Zeit, Raum, Modus/Synchronität, Termine) ──
    let kontextRessourcen = 0;
    if (s.zeitMin != null) {
      if (k.mindestZeitMin && s.zeitMin < k.mindestZeitMin) {
        kontextRessourcen += w.zeitZuKurz;
        verstoesse.push(`zeit<min(${s.zeitMin}<${k.mindestZeitMin})`);
      } else if (k.empfohlenZeitMin && s.zeitMin >= k.empfohlenZeitMin[0] && s.zeitMin <= k.empfohlenZeitMin[1]) {
        kontextRessourcen += w.zeitOptimal;
      }
    }
    if (s.raum && (k.raeume || []).includes(s.raum)) {
      kontextRessourcen += w.raumMatch;
      treffer.push(`raum=${s.raum}`);
    }
    if (s.modus && (k.modiUngeeignet || []).includes(s.modus)) {
      kontextRessourcen += w.modusUngeeignet;
      verstoesse.push(`modus-ungeeignet(${s.modus})`);
    }
    if (s.termine != null && s.termine >= 2 && k.topologie === 'ganzaufgabe-4cid') {
      kontextRessourcen += w.termineMakro;
      treffer.push(`termine=${s.termine}`);
    }

    // ── 7. Ketten-Topologie & Laufzeitsteuerung (Orchestration Load & Specialist Gating) ──
    let topologieLaufzeit = 0;
    const stepCount = k.schritte.filter((st) => !st.entfaelltBisMin || (s.zeitMin ?? 90) > st.entfaelltBisMin).length;
    if (s.zeitMin != null && s.zeitMin <= 25 && stepCount >= 5) {
      topologieLaufzeit -= w.topologiePassung * 2.0;
      verstoesse.push(`zu-viele-schritte(${stepCount}@${s.zeitMin}m)`);
    } else if (s.zeitMin != null && s.zeitMin >= 120 && k.id === 'projektlernen') {
      topologieLaufzeit += w.topologiePassung * 1.4;
    }

    // Specialist gating: specialist chains need at least one positive trigger (action, goal, approach, lesson position, or situation signal)
    const hasPositiveTrigger =
      matchedActs.length > 0 ||
      stMatches.length > 0 ||
      sitMatches.length > 0 ||
      (s.zieltyp && s.zieltyp === k.id) ||
      (s.zielart && (k.zielart || []).includes(s.zielart)) ||
      ansatzMatches.length > 0 ||
      (k.id === 'simulation' && s.raum === 'simulationsraum');
    if (SPECIALIST_CHAINS.has(k.id) && !hasPositiveTrigger) {
      topologieLaufzeit += w.spezialistOhneAnlass;
      verstoesse.push('kein-spezialanlass');
    }

    if (w.e5Semantik && s.e5KettenAehnlichkeit && typeof s.e5KettenAehnlichkeit[k.id] === 'number') {
      fachlogik += w.e5Semantik * s.e5KettenAehnlichkeit[k.id];
    }

    const punkte = Number(
      (zieleAlignment + fachlogik + didaktikKognition + lernende + sozialesLehrkraft + kontextRessourcen + topologieLaufzeit).toFixed(3)
    );
    results.push({
      kette: k,
      punkte,
      felder: {
        zieleAlignment: Number(zieleAlignment.toFixed(2)),
        fachlogik: Number(fachlogik.toFixed(2)),
        didaktikKognition: Number(didaktikKognition.toFixed(2)),
        lernende: Number(lernende.toFixed(2)),
        sozialesLehrkraft: Number(sozialesLehrkraft.toFixed(2)),
        kontextRessourcen: Number(kontextRessourcen.toFixed(2)),
        topologieLaufzeit: Number(topologieLaufzeit.toFixed(2))
      },
      treffer,
      verstoesse
    });
  }
  return results.sort((a, b) => b.punkte - a.punkte);
}
