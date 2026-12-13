/**
 * Multi-facet process/chain selection engine (FMT 4.x) structured along the 7 interdependent didactic parameter fields:
 * 1. Ziele & Alignment (zieltyp, zielart, nachweis, stundenstellung)
 * 2. Fachlogik (fachbereich, kernHandlungen / domain cycles)
 * 3. Didaktik & Kognition (ansatz, anleitung, sequenzlogik I-PS vs. PS-I, CLT)
 * 4. Lernende (bildungsstufe, vorwissen, heterogenitaet/diagnoseBedarf, ungeeignetBeiStufe)
 * 5. Soziales & Lehrkraft (gruppe, interaktion)
 * 6. Kontext & Ressourcen (zeitMin vs. mindestZeitMin/empfohlenZeitMin, raum)
 * 7. Ketten-Topologie & Laufzeitsteuerung (step count / orchestration load vs. time budget)
 *
 * Pure, deterministic, auditable: returns the full score breakdown per chain and parameter field.
 */
import type { Funktionskette } from './types.js';
import { normZielart } from './zielart.js';
import { zielklauseln } from './zielklauseln.js';

/** ASCII-folds German umlauts and ß so JS \b word boundaries work reliably on words like "üben", "Übergangsdiagnose", "Ästhetik". */
function falt(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss');
}

export interface ProzessSignale {
  zieltyp?: string;
  /** True when zieltyp was explicitly passed as structured field (not inferred from free text). */
  zieltypExplizit?: boolean;
  zielart?: string;
  fachbereich?: string;
  bildungsstufe?: string;
  raum?: string;
  zeitMin?: number;
  gruppe?: number;
  ansatz: string[];
  anleitung: string[];
  lernfunktion: string[];
  nachweis?: string;
  vorwissen?: string;
  /** Weighted learner actions extracted from free text (action -> strength 0.5..1.5). */
  kernHandlungen: Record<string, number>;
  stundenstellung: string[];
  hatDiagnoseBedarf: boolean;
  hatHeterogenitaet: boolean;
  hatHoheElementinteraktivitaet: boolean;
  explizitErkunden: boolean;
  /** Optional E5 semantic cosine similarity per chain ID. */
  e5KettenAehnlichkeit?: Record<string, number>;
}

export interface KettenGewichte {
  zieltypExplizit: number;
  zieltypText: number;
  zielart: number;
  kernHandlung: number;
  fachbereichMatch: number;
  fachbereichFremd: number;
  bildungsstufeMatch: number;
  bildungsstufeUngeeignet: number;
  zeitZuKurz: number;
  zeitOptimal: number;
  raumMatch: number;
  ansatzMatch: number;
  anleitungMatch: number;
  stundenstellungMatch: number;
  nachweisMatch: number;
  cltSequenz: number;
  topologiePassung: number;
  spezifitaetBonus: number;
  e5Semantik: number;
}

export const STANDARD_KETTEN_GEWICHTE: KettenGewichte = {
  zieltypExplizit: 7.5,
  zieltypText: 4.2,
  zielart: 1.0,
  kernHandlung: 2.8,
  fachbereichMatch: 1.0,
  fachbereichFremd: -2.2,
  bildungsstufeMatch: 0.9,
  bildungsstufeUngeeignet: -4.8,
  zeitZuKurz: -2.0,
  zeitOptimal: 0.6,
  raumMatch: 1.8,
  ansatzMatch: 1.2,
  anleitungMatch: 1.0,
  stundenstellungMatch: 1.8,
  nachweisMatch: 0.8,
  cltSequenz: 1.4,
  topologiePassung: 0.8,
  spezifitaetBonus: 1.2,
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
 * All patterns run on `falt(text)` (ä->ae, ö->oe, ü->ue, ß->ss) so JS `\b` boundaries work 100% reliably!
 */
const HANDLUNG_MUSTER: Array<[string, RegExp, number]> = [
  // Scientific experiment (NaWi)
  ['act.experiment', /\b(?:experiment\w*|schuelerversuch|versuch\w*\s+(?:planen|durchfuehr|auswert)|hypothese\w*|messreihe|messung|titrier\w*|mikroskopier\w*|knallgas|stromkreis\s+(?:bauen|aufbauen|untersuchen)|stofftrennung|saeure[- ]?base|osmose|lichtabhaengigkeit|temperaturabhaengigkeit|ph[- ]?wert\w*\s+mess|modellversuch|laborexperiment|versuchsaufbau)\b/, 1.35],
  // Iterative engineering / design cycle
  ['act.design_iterate', /\b(?:prototyp\w*|brueckenbau|bau[- ]?challenge|entwerfen\s+und\s+bauen|bauen\s+und\s+testen|ux[- ]?test|paper[- ]?prototyp|konstruier\w*\s+und\s+test|design[- ]?thinking|iterativ\w*\s+(?:entwickel|verbesser))\b/, 1.4],
  // Diagnostic & targeted support
  ['act.diagnose_support', /\b(?:lernstand\w*|uebergangsdiagnose|diagnos\w*\s+und\s+foerder|foerderstunde|luecken\s+(?:schliessen|aufarbeit|erkennen|beheben)|klausurrueckgabe|fehleranalyse.*ueberarbeit|einzelnachhilfe|gezielte\s+foerderung|viele\s+luecken|klassenarbeit.*wiederhol|vorbereitung\s+auf\s+die\s+klassenarbeit)\b/, 1.35],
  // Pragmatic text & media analysis
  ['act.analyse_text_media', /\b(?:sachtext\w*|steckbrief\s+festhalten|rhetorisch\w*\s+mittel|redeanalyse|karikaturanalyse|textvergleich|fachartikel\s+(?:kritisch|analysier|diskutier)|exegese|unterrichtsplanung\w*\s+analysier|medienanalyse|werbeanalyse|zeitungsartikel\s+analysier|rede\s+analysier)\b/, 1.3],
  // Historical source work
  ['act.source_work', /\b(?:quellenkrit\w*|quellenarbeit|primaerquelle|historisch\w*\s+quelle|oral[- ]?history|zeitzeugen|archiv\w*|propagandaplakat|geschichtsquelle|urkunde|karikatur\s+aus\s+dem|quellen\s+(?:auswert|analysier|vergleichen))\b/, 1.35],
  // Aesthetic / literary / musical work reception
  ['act.receive_work', /\b(?:gedicht\w*|ballade|fabel\w*\s+(?:lesen|analysier|verstehen)|kurzgeschichte|roman|drama|szene\s+aus|maerchen|literarisch\w*|bildanalyse|designanalyse|werkbetrachtung|hoerbeispiel|musikstueck|sinfonie|komposition|expressionismus|gemaelde|epoche|faust|kafka|zauberlehrling|lied\s+hoeren|karneval\s+der\s+tiere|songtext\w*|textinterpretation|uebersetzungstraining|shakespeare|macbeth|charakteranalyse|hoehlengleichnis|hoerend\s+erkennen)\b/, 1.25],
  // Simulation / role-play / negotiation / professional conversation
  ['act.simulate_role', /\b(?:planspiel|simulation|simulier\w*|rollenspiel|verhandlung\w*|gerichtsverhandlung|podiumsdiskussion|parlament|konferenz\s+simulier|scrum\s+simulier|beratungsgespraech\w*|reklamationsgespraech\w*|kundengespraech\w*|patientengespraech\w*|anamnesegespraech\w*|vorstellungsgespraech\w*|entwicklungsgespraech\w*|mitarbeitergespraech\w*|fallkonferenz|verkaufsgespraech\w*|anlageberatung|gespraechsfuehrung|durchspielen|krisenstab|marktspiel|angebot\s+und\s+nachfrage.*spielerisch)\b/, 1.4],
  // Task-based language teaching / mediation
  ['act.mediate_language', /\b(?:sprachmittlung|mediation|task[- ]?based|tblt|authentisch\w*\s+(?:aufgabe|kommunikationsaufgabe|reisesituation|anfrage)|e[- ]?mail\s+beantworten.*(?:englisch|franzoesisch|spanisch)|bewerbung\s+auf\s+(?:englisch|franzoesisch|spanisch)|sprachmittl\w*)\b/, 1.4],
  // Oral speaking / dialogue practice (language classes)
  ['act.speak_dialogue', /\b(?:sprechen\s+ueben|dialog\w*\s+(?:fuehren|ueben)|alltagsgespraech|einkaufen\s+und\s+arztbesuch|im\s+restaurant|im\s+cafe|telefonisch\s+vereinbaren|muendlich\w*\s+(?:kommunikation|austausch|ueben|praesentieren)|aussprache\s+ueben|freies\s+sprechen|konversation|sprechuebung|wortschatz\s+(?:einkaufen|alltag|muendlich))\b/, 1.25],
  // Ethical / political / controversial judgment
  ['act.judge', /\b(?:urteilsbildung|dilemma\w*|ethisch\w*|moralisch\w*|pro[- ]?und[- ]?contra|debatte|debattier\w*|stellungnahme|kontrovers\w*|streitfrage|position\s+beziehen|kritisch\w*\s+(?:beurteil|bewert|diskutier|hinterfrag|reflektier)|gerechtigkeit|freiheitsentziehend|todesstrafe|gentechnik|klimapolitik|sterbehilfe|tierethik|menschenrechte|abwaegen|bewerten|interessenkonflikt\w*|trolley[- ]?problem|kategorischer\s+imperativ|utilitarismus|szenarioanalyse|oekobilanz|lebenszyklusanalyse|streikrecht|verantwortung\s*\(|(?:smart\s+city|fiskalpolitik|atomkraft|kapitalismus)\s+vs\.?)\b/, 1.3],
  // Psychomotor movement skill
  ['act.perform_movement', /\b(?:schwimm\w*|turnen|handstand|rolle\s+vorwaerts|sprung\w*|werfen\s+und\s+fangen|ballspiel|basketball|volleyball|fussball|badminton|leichtathletik|weitsprung|tanz\w*|choreografie|hip[- ]?hop|bodypercussion|radfahrtraining|parcours|balancier\w*|klettern|erste[- ]?hilfe|reanimation|lagerung\s+von\s+patienten|kinaesthetik|dribbeln|passen\s+und\s+fangen)\b/, 1.35],
  // Physical conditioning / endurance training
  ['act.train_conditioning', /\b(?:ausdauer\w*|krafttraining|kondition\w*|zirkeltraining|intervalltraining|pulsmessung|pulskurve|herzfrequenz|fitnesstraining|trainingslehre\s+praxis)\b/, 1.4],
  // Vocational complete action (Informieren–Planen–Entscheiden–Ausführen–Kontrollieren–Bewerten)
  ['act.complete_action', /\b(?:lernfeld|kundenauftrag|arbeitsauftrag|fertig\w*\s+(?:eines|einer)\s+(?:werkstueck|bauteil|schaltung)|fruehstueck\s+zubereiten|kochen|backen|lehrkueche|werkstatt.*(?:saegen|loeten|fraesen|drehen|montier|verdraht|installier)|unterweisung\s+(?:planen|durchfuehren)|pflegeplanung|rezeptur|werkstueck\s+herstellen|holzverbindung|metallbearbeitung|schaltkreis\s+verdrahten|kassenabrechnung|geschaeftsprozess|angebotserstellung|angebotsvergleich|nutzwertanalyse|schutzmassnahmen.*pruefen|rest[- ]?api[- ]?design|werbungskosten.*fall|web[- ]?layout|wartung\s+und\s+inspektion)\b/, 1.35],
  // Creative / written / coding / artistic production
  ['act.create', /\b(?:gestalt\w*|malen|zeichnen|farbmischen|blaetterdruck|drucken|ton\w*\s+(?:arbeiten|aufbautechnik)|basteln|komponier\w*|improvisation|eigene[nr]?\s+(?:fabel|geschichte|text|skizze|plakat|comic|podcast|video|song|beat|code|programm|website|app|choreografie)|bildergeschichte\s+.*schreiben|buchvorstellung\s+vorbereiten|eroerterung\s+.*(?:schreiben|strukturieren)|fotografie|bildkomposition|programmier\w*|scratch|python|html|css|sql|kreatives\s+schreiben|academic\s+writing|abstract.*verfassen|inhaltsangabe\s+schreiben|brief\b[^.]{0,40}\bschreiben|zentralperspektive|skizze\s+anfertig|fotoauftrag|modell\s+bauen)\b/, 1.25],
  // Procedural practice / algorithms / calculations / grammar drills
  ['act.execute_procedure', /formular\w*\s+(?:lesen|ausfuellen)|\b(?:ueben|einueben|festigen|rechnen|berechnen|loesen\s+von\s+(?:gleichungen|aufgaben)|ableitungsregeln|bruchrechnung|einmaleins|schriftlich\w*\s+(?:addier|subtrahier|multiplizier|dividier)|buchungssaetz\w*|kalkulation|grammatik\s+ueben|going[- ]?to[- ]?future|will[- ]?future|zeitformen\s+ueben|kommasetzung|rechtschreibung|richtig\s+schreiben|uhrzeit\s+lesen|notenwerte.*klatschen|orientierung\s+im\s+atlas|gradnetz|umwandeln|bedienen\s+und|reliefkarten\s+nutzen|smartphone[- ]?grundlagen|verfahren\s+(?:anwenden|ueben|trainier)|algorithmen\s+anwenden|statistik\s+berechnen|dreisatz|prozentrechnung|kurvendiskussion|integrale\s+berechnen|gehoerbildung|noten\s+lesen|stellenwerttafel)\b/, 1.25],
  // Explicit safety / direct instruction / novice step-by-step introduction
  ['act.safety_instruct', /\b(?:arbeitssicherheit|sicherheitsunterweisung|brandschutz|formatkreissaege|unfallverhuetung|hygieneregeln|gefahrstoffunterweisung|pflichtunterweisung|erstunterweisung|anfangsunterricht|buchstabeneinfuehrung|verdoppeln\s+und\s+halbieren|halbschriftliche\s+addition|passe\s+compose|schritt[- ]?fuer[- ]?schritt\s+einfuehr|kleinschrittig\w*\s+(?:anleit|einfuehr|erklaer)|explizit\w*\s+(?:erklaer|einfuehr|instruktion))\b/, 1.25],
  // Play-based primary learning
  ['act.play_learn', /\b(?:spielerisch\w*|lernspiel\w*|bewegungsspiel|spiel\s+und\s+bewegung|spielbasiert)\b/, 1.25],
  // 5E / Inquiry / Phenomenon exploration
  ['act.explore', /\b(?:entdeck\w*|phaenomen\w*|forschend\w*|5e|erkunden|selbststaendig\w*\s+(?:herausfind|erarbeit|untersuch)|forschungsfrage)\b/, 1.15],
  // Experience & reflection (social learning, conflict, team, parents, coaching)
  ['act.experience_reflect', /\b(?:erfahrung\w*|selbsterfahrung|reflexion\w*|retrospektive|teambuilding|vertrauen|konflikt\w*|cybermobbing|mobbing|klassengemeinschaft|achtsamkeit|stressbewaeltigung|elternabend|familienbildung|wut|frustration|perspektivwechsel|empathie|soziales\s+lernen)\b/, 1.25],
  // Problem solving / PBL / Case study
  ['act.solve_problem', /\b(?:problemloes\w*|knobelei|knobelaufgabe|pbl|siebensprung|optimierungsproblem|modellier\w*\s+problem|komplex\w*\s+fallproblem|fallbasiert\w*\s+lernen)\b/, 1.25],
  // Fact recall / vocabulary / memorization
  ['act.recall', /\b(?:vokabel\w*\s+(?:lernen|wiederhol|abfrag)|auswendig|abfragen|faktenwissen|begriffe\s+sichern|quiz\s+zur\s+wiederholung)\b/, 1.2],
  // Generic concept building (deliberately lower specificity weight 0.55 so it never drowns out specialist cycles!)
  ['act.explain', /\b(?:verstehen|erklaeren|aufbau\s+(?:der|des|einer)|funktionsweise|zusammenhang|merkmale|begriff\w*|systematik|theorie|ueberblick|kennenlernen|grundlagen\s+(?:der|des|von))\b/, 0.55]
];

const STELLUNG_MUSTER: Array<[string, RegExp]> = [
  ['projekt', /\b(?:projekt\w*|projektwoche|projektarbeit|4[- ]?woechig|mehrwoechig|blockseminar|2\s+tage)\b/],
  ['diagnose', /\b(?:diagnos\w*|lernstand|uebergangsdiagnose|luecken|foerderstunde|klausurrueckgabe|fehleranalyse)\b/],
  ['pruefung', /\b(?:klassenarbeit|klausur|abitur\w*|pruefungsvorbereitung|pruefungsangst|nachhilfe)\b/],
  ['unterweisung', /\b(?:unterweisung|arbeitssicherheit|brandschutz|einweisung|erstunterweisung|pflichtunterweisung)\b/],
  ['uebung', /\b(?:ueben|uebung\w*|festigen|trainier\w*|vertief\w*|anwenden|automatisier\w*)\b/],
  ['wiederholung', /\b(?:wiederhol\w*|auffrisch\w*|reaktivier\w*)\b/],
  ['einfuehrung', /\b(?:einfuehrung|erste\s+schritte|neu\s+einfuehren|einstieg\s+in|grundlagen|kennenlernen)\b/]
];

/** Extracts full-taxonomy process signals from free text + already-parsed request fields. */
export function extrahiereProzessSignale(
  text: string,
  kriterien: Record<string, unknown>,
  fachBereichFallback?: string,
  opts?: { zieltypExplizit?: boolean; e5KettenAehnlichkeit?: Record<string, number> }
): ProzessSignale {
  const rawFolded = falt(text || '');
  const clausesFolded = falt(zielklauseln(text || '').join(' . ') || text || '');
  const kernHandlungen: Record<string, number> = {};
  for (const [act, re, strength] of HANDLUNG_MUSTER) {
    if (re.test(clausesFolded)) kernHandlungen[act] = strength;
    else if (re.test(rawFolded)) kernHandlungen[act] = Number((strength * 0.78).toFixed(2));
  }
  const stundenstellung: string[] = [];
  for (const [st, re] of STELLUNG_MUSTER) {
    if (re.test(rawFolded)) stundenstellung.push(st);
  }
  const listOf = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v ? [String(v)] : []);
  const zeitMin = typeof kriterien.zeitMin === 'number' ? kriterien.zeitMin : undefined;
  const gruppe = typeof kriterien.gruppe === 'number' ? kriterien.gruppe : undefined;
  const hatDiagnoseBedarf = /\b(?:lernstand|diagnos\w*|luecken|klausurrueckgabe|foerderstunde|einzelnachhilfe|fehleranalyse)\b/.test(rawFolded);
  const hatHeterogenitaet = /\b(?:heterogen|foerderbedarf|inklusi|lrs|daz|adhs|autismus|dyskalkulie|kaum\s+alphabet|pruefungsangst|einfache\s+sprache|kurze\s+aufmerksamkeit)\b/.test(rawFolded);
  const hatHoheElementinteraktivitaet = /\b(?:anfangsunterricht|buchstabeneinfuehrung|zehneruebergang|erstunterweisung|sicherheitsunterweisung|ohne\s+vorwissen|kaum\s+vorwissen|kurze\s+aufmerksamkeit)\b/.test(rawFolded);
  const explizitErkunden = /\b(?:forschend|entdeckend|5e|untersuchen|experiment|pbl|siebensprung|problemloes)\b/.test(rawFolded);

  return {
    zieltyp: kriterien.zieltyp ? String(kriterien.zieltyp) : undefined,
    zieltypExplizit: opts?.zieltypExplizit ?? false,
    zielart: normZielart(kriterien.zielart ? String(kriterien.zielart) : undefined),
    fachbereich: kriterien.fachbereich ? String(kriterien.fachbereich) : fachBereichFallback,
    bildungsstufe: kriterien.bildungsstufe ? String(kriterien.bildungsstufe) : undefined,
    raum: kriterien.raum ? String(kriterien.raum) : undefined,
    zeitMin,
    gruppe,
    ansatz: listOf(kriterien.ansatz),
    anleitung: listOf(kriterien.anleitung),
    lernfunktion: listOf(kriterien.lernfunktion),
    nachweis: kriterien.nachweis ? String(kriterien.nachweis) : undefined,
    vorwissen: kriterien.vorwissen ? String(kriterien.vorwissen) : undefined,
    kernHandlungen,
    stundenstellung,
    hatDiagnoseBedarf,
    hatHeterogenitaet,
    hatHoheElementinteraktivitaet,
    explizitErkunden,
    e5KettenAehnlichkeit: opts?.e5KettenAehnlichkeit
  };
}

/** Scores and ranks all candidate chains using all 7 didactic parameter fields. */
export function bewerteKetten(
  ketten: Funktionskette[],
  s: ProzessSignale,
  w: KettenGewichte = STANDARD_KETTEN_GEWICHTE
): KettenBewertung[] {
  const SPECIALIST_CHAINS = new Set([
    'experiment', 'quellenarbeit', 'simulation', 'aufgabenbasiert', 'pbl-siebensprung',
    'projektlernen', 'kondition-training', 'spielbasiert', 'design-zyklus',
    'text-medienanalyse', 'diagnostizieren-foerdern', 'problemloesen', 'fuenf-e',
    'kooperatives-lernen', 'faktenwissen'
  ]);
  const results: KettenBewertung[] = [];
  for (const k of ketten) {
    const treffer: string[] = [];
    const verstoesse: string[] = [];

    // 1. Ziele & Alignment
    let zieleAlignment = 0;
    if (s.zieltyp && s.zieltyp === k.id) {
      // Guard: free-text 'sprechen' should not override non-language professional role-play/simulations!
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
    if (s.nachweis && (k.nachweis || []).includes(s.nachweis)) {
      zieleAlignment += w.nachweisMatch;
      treffer.push(`nachweis=${s.nachweis}`);
    }
    const stMatches = s.stundenstellung.filter((st) => (k.stundenstellung || []).includes(st));
    if (stMatches.length) {
      zieleAlignment += w.stundenstellungMatch * Math.min(1.4, stMatches.length);
      treffer.push(`stellung=${stMatches.join(',')}`);
    }

    // 2. Fachlogik (Domain & Core Learner Actions F03)
    let fachlogik = 0;
    const fachLen = (k.fachbereiche || []).length;
    if (s.fachbereich && fachLen) {
      if (k.fachbereiche!.includes(s.fachbereich)) {
        fachlogik += w.fachbereichMatch;
        treffer.push(`fach=${s.fachbereich}`);
      } else {
        fachlogik += w.fachbereichFremd;
        verstoesse.push(`fachfremd(${s.fachbereich})`);
      }
    }
    const matchedActs = (k.kernHandlungen || [])
      .filter((act) => s.kernHandlungen[act] != null)
      .map((act) => ({ act, strength: s.kernHandlungen[act] }));
    if (matchedActs.length) {
      const maxStr = Math.max(...matchedActs.map((x) => x.strength));
      const extra = matchedActs.length > 1 ? 0.25 * (matchedActs.length - 1) : 0;
      fachlogik += w.kernHandlung * (maxStr + extra);
      if (k.id !== 'konzeptaufbau' && maxStr >= 1.0) {
        fachlogik += w.spezifitaetBonus;
      }
      treffer.push(`handlung=${matchedActs.map((x) => x.act).join(',')}`);
    }
    // Vocational domain cycle (KMK Lernfeld): in berufsbildung + beruf-praxis, vollstaendige-handlung is a primary domain cycle
    if (k.id === 'vollstaendige-handlung' && s.bildungsstufe === 'berufsbildung' && s.fachbereich === 'beruf-praxis') {
      fachlogik += w.fachbereichMatch * 0.9;
      treffer.push('beruf-lernfeld');
    }
    const hasPositiveTrigger =
      matchedActs.length > 0 ||
      (s.zieltyp && s.zieltyp === k.id) ||
      (s.zielart && (k.zielart || []).includes(s.zielart)) ||
      s.ansatz.some((a) => a !== 'kooperativ' && (k.ansatz || []).includes(a));
    if (SPECIALIST_CHAINS.has(k.id) && !hasPositiveTrigger) {
      fachlogik -= 2.5;
      verstoesse.push('kein-spezialanlass');
    }
    if (w.e5Semantik && s.e5KettenAehnlichkeit && typeof s.e5KettenAehnlichkeit[k.id] === 'number') {
      fachlogik += w.e5Semantik * s.e5KettenAehnlichkeit[k.id];
    }

    // 3. Didaktik & Kognition (Ansatz, Anleitung, CLT I-PS vs. PS-I)
    let didaktikKognition = 0;
    const ansatzMatches = s.ansatz.filter((a) => a !== 'kooperativ' && (k.ansatz || []).includes(a));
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
    if (k.sequenzlogik === 'ps-i' && s.bildungsstufe === 'primar' && !s.explizitErkunden) {
      didaktikKognition -= w.cltSequenz * 2.0;
      verstoesse.push('ps-i-in-primar');
    } else if (k.id === 'direkte-instruktion' && (s.hatHoheElementinteraktivitaet || s.vorwissen === 'gering')) {
      didaktikKognition += w.cltSequenz * 1.2;
      treffer.push('clt-explizit');
    } else if (k.sequenzlogik === 'i-ps' && s.hatHeterogenitaet) {
      didaktikKognition += w.cltSequenz * 0.35;
    } else if (k.sequenzlogik === 'ps-i' && (s.vorwissen === 'hoch' || s.explizitErkunden)) {
      didaktikKognition += w.cltSequenz;
    }

    // 4. Lernende (Bildungsstufe, Ungeeignetheit, Diagnosebedarf)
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

    // 5. Soziales & Lehrkraft
    let sozialesLehrkraft = 0;
    if (s.ansatz.includes('kooperativ') && k.id === 'kooperatives-lernen' && !matchedActs.length) {
      sozialesLehrkraft += w.ansatzMatch * 0.6;
    }

    // 6. Kontext & Ressourcen (Zeit-Mindestdauer, Zeitfenster, Raum)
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

    // 7. Ketten-Topologie & Laufzeitsteuerung (Orchestration Load vs. Time Budget)
    let topologieLaufzeit = 0;
    const stepCount = k.schritte.filter((st) => !st.entfaelltBisMin || (s.zeitMin ?? 90) > st.entfaelltBisMin).length;
    if (s.zeitMin != null && s.zeitMin <= 25 && stepCount >= 5) {
      topologieLaufzeit -= w.topologiePassung * 2.0;
      verstoesse.push(`zu-viele-schritte(${stepCount}@${s.zeitMin}m)`);
    } else if (s.zeitMin != null && s.zeitMin >= 120 && k.id === 'projektlernen') {
      topologieLaufzeit += w.topologiePassung * 1.6;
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
