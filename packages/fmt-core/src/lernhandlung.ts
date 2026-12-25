/**
 * Lernhandlung (FMT 3.0, F03) aus dem Freitext lesen (Jan, 2026-12-04: Lesetest gegen Goldsatz 3.2).
 *
 * Gelesen wird, was die Lernenden selbst tun sollen, an Verben mit Wortgrenze im gefalteten Text (klein, ohne Umlaute,
 * Verneinungen entfernt). Höchstens zwei Handlungen, in der Reihenfolge des Texts; Lesen, Planen und das Aufnehmen einer Darbietung führen
 * zur eigentlichen Arbeit hin und stehen neben einer anderen Handlung an zweiter Stelle. „Bitte planen“ richtet sich an
 * die App, „die Kinder lesen noch nicht“ beschreibt eine Fähigkeit: beides ist keine Lernhandlung. Was die Lehrkraft tut („ich mache
 * vor“, „Dozierende erklären“), ist keine Lernhandlung der Lernenden: eine erklärende Lehrkraft heißt für die Lernenden
 * „eine Darbietung aufnehmen“, Vormachen wird nicht gelesen (das Nachmachen der Lernenden schon).
 *
 * Vorsichtig statt vollständig: ein Verb, das in Unterrichtstexten oft anders gemeint ist („Bewertung“ als Note,
 * „Planspiel“, „Vorlesen“ durch die Lehrkraft), wird nicht gelesen. Die Zuordnung Verb → Handlung ist eine Festlegung
 * wie im Goldsatz; sie stützt sich auf die Definitionen und Nebenbegriffe des Vokabulars actions.
 */

export interface GeleseneHandlung {
  handlung: string;
  beleg: string;
  at: number;
}

// Teacher as the subject: "ich erkläre", "die Lehrkraft erklärt", "Dozierende erklären".
const LEHRKRAFT = String.raw`(?:\bich|\blehrkraft|\blehrer\w*|\bdozent\w*|\bdozierende\w*|\btrainer\w*|\bkursleitung)`;

/** Test 300: „Technische Zeichnungen lesen“, „Syntaxbäume zeichnen“ deuten eine Darstellung, sie lesen keinen Text und gestalten nichts. */
const DARSTELLUNG_LESEN = String.raw`(?:\w*zeichnung\w*|\w*plane?|schaltbild\w*|diagramm\w*|landkarten?|karten?|noten|tabelle\w*|messwerte|grafik\w*)`;
const DARSTELLUNG_ZEICHNEN = String.raw`(?:\w*baume?|diagramm\w*|graph\w*|graphen|schaltplan\w*|struktur\w*|modell\w*)`;

/** Reihenfolge = Vorrang bei gleicher Stelle. Muster auf gefaltetem Text (a/o/u statt ä/ö/ü). */
const MUSTER: Array<[string, RegExp]> = [
  ['act.listen_watch', new RegExp(String.raw`${LEHRKRAFT}\s+(?:\w+\s+){0,2}?erklar\w*|\bvortrag\b|\bvorlesung\b|\bvideo\w*\s+(?:\w+\s+)?(?:ansehen|anschauen|schauen)\b|\bzuhoren\b|\bhoren\s+(?:\w+\s+)?zu\b`)],
  ['act.monitor_adjust', /\buber\s+(?:das|ihr|sein)\s+eigene\w*\s+lernen\b|\blernstrateg\w*|\blernweg\w*\s+reflektier\w*|\beigene\w*\s+vorgehen\w*\s+(?:prufen|anpassen)\b/],
  ['act.give_feedback', /\b(?:feedback|ruckmeldung\w*)\s+(?:\w+\s+)?(?:geben|gibt)\b|\b(?:geben|gibt)\s+(?:sich\s+)?(?:\w+\s+)?(?:feedback|ruckmeldung)\b|\bgegenseitige\w*\s+(?:feedback|ruckmeldung)\b|\bpeer-?feedback\b/],
  ['act.ask', /\bfragen\s+stellen\b|\bstellen\s+(?:\w+\s+)?fragen\b/],
  ['act.justify', /\bbegrund(?:en|et|e)\b|\bargumentier\w*|\bjustify\b/],
  ['act.judge', /\bbeurteil(?:en|t|e)\b|\bbewerten\b(?!\s*(?:und\s+)?(?:benoten|noten))/],
  ['act.negotiate', /\bverhandel\w*|\bverhandeln\b|\baushandel\w*|\beinigen\s+sich\b|\bsich\s+einigen\b/],
  ['act.compare', /\bvergleich(?:en|t|e)\b|\w+vergleich\b/],
  ['act.analyse', new RegExp(String.raw`\banalysier\w*|\binterpretier\w*|\bdeuten\b|\b${DARSTELLUNG_LESEN}\s+lesen\b|\b${DARSTELLUNG_ZEICHNEN}(?:\s+\([^)]*\))?\s+zeichnen\b`)],
  ['act.describe', /\bbeschreib(?:en|t|e)\b/],
  // „vermuten“ nur in der Mehrzahl oder als Auftrag: „ich vermute“ und „vermutlich“ sagt die Lehrkraft über die Klasse.
  ['act.predict', /(?<!\bwir\s)\bvermuten\b|\bvermutung\w*\s+(?:\w+\s+){0,3}(?:aussern|sammeln|aufstellen|formulieren|notieren|anstellen)\b|\b(?:aussern|sammeln|formulieren|notieren)\s+(?:\w+\s+){0,2}vermutung\w*|\bhypothese\w*\s+(?:\w+\s+){0,3}(?:bilden|aufstellen|formulieren|entwickeln)\b|\b(?:bilden|formulieren|entwickeln)\s+(?:\w+\s+){0,2}hypothese\w*|\b(?:vorhersagen|voraussagen)\b|\bsagen\s+(?:\w+\s+){0,4}(?:voraus|vorher)\b/],
  ['act.explain', /\berklar(?:en|t|e)\b|\berlauter\w*|\bzusammenfass(?:en|t)\b|\bfassen\s+(?:\w+\s+){0,2}zusammen\b/],
  ['act.investigate', /\buntersuch(?:en|t|e)\b|\bexperimentier\w*|\bversuche?\s+durchfuhr\w*|\bmess(?:en|t)\b|\brecherchier\w*|\bherausfind\w*|\bfinden\s+(?:\w+\s+){0,2}heraus\b|\bausprobier\w*|\bselbst\s+(?:\w+\s+)?losen\b|\bforsch(?:en|t)\b/],
  ['act.explore', /\berkund(?:en|et)\b/],
  ['act.observe', /\bbeobacht(?:en|et)\b/],
  ['act.plan', /(?<!\bbitte\s(?:\w+\s){0,2}|\b(?:ablauf|stunde|unterricht|einheit|sitzung|reihe)\s)\bplan(?:en|t)\b/],
  ['act.create', /\berstell(?:en|t)\b|\bherstell(?:en|t)\b|\bgestalt(?:en|et)\b|\bbau(?:en|t)\b|\bentwerf(?:en)?\b|\bentwirft\b|\bskizzier\w*|\bprogrammier(?:en|t)\b|\bproduzier\w*|\bbastel\w*|\bzeichnen\b/],
  ['act.present', /\bprasentier\w*|\bstell(?:en|t)\s+(?:\w+\s+){0,3}vor\b/],
  ['act.perform_artistic', /\bsing(?:en|t)\b|\bmusizier\w*|\bstell(?:en|t)\s+(?:\w+\s+){0,2}dar\b|\btheater\s+spielen\b/],
  ['act.read', /\bles(?:en|t)\b(?!\s+(?:gut|schon|noch|kaum|nicht|sicher|flussig|fliessend|und\s+schreiben))|\blesen\s+sich\s+(?:\w+\s+){0,3}vor\b/],
  ['act.recall', /\babruf\w*|\babrufen\b|\bwiederhol\w*|\bquiz\w*|\bauswendig\b|\baus\s+dem\s+gedachtnis\b/],
  ['act.communicate', /\b(?:dialog\w*|gesprach\w*|telefonat\w*)\s+(?:\w+\s+){0,2}(?:fuhren|uben|spielen)\b|\bunterhalten\s+sich\b|\bsich\s+(?:\w+\s+){0,3}(?:unterhalten|verstandigen)\b|\bfrei\s+sprechen\b|\bsprechen\s+(?:\w+\s+)?uben\b|\btelefonier\w*|\btelefonisch\b/],
  ['act.perform_movement', /\b(?:bewegung\w*|rolle\s+(?:vorwarts|ruckwarts)|handstand|rad\s*schlag\w*|dribbel\w*|wurf\w*|sprung\w*|aufschlag\w*|turn\w*)\s+(?:\w+\s+)?uben\b/],
  ['act.execute_procedure', /\bnachmach\w*|\bmach(?:en|t)\s+(?:\w+\s+){0,2}nach\b|\buben\b|\bubt\b|\bubung\s+im\s+unterricht\b|\brechnen\b|\banwend(?:en|et)\b|\bwend(?:en|et)\s+(?:\w+\s+){0,3}an\b/]
];

/** Teilsatz vor einer Stelle: vom letzten Satzzeichen bis zur Stelle. */
const teilsatz = (t: string, at: number) => t.slice(0, at).split(/[,.;:!?]/).pop() ?? '';
const LEHRKRAFT_SUBJEKT = new RegExp(String.raw`^\s*(?:(?:die|der|eine?|unsere?|meine?)\s+)?${LEHRKRAFT}`);
/** Eine Bitte an die App („Kannst du eine Einheit planen?“, „Hilf mir, eine Doppelstunde zu planen“). */
const BITTE = /\b(?:ich|wir|du|kannst|konnen\s+sie|hilf|mochte|mochten|brauche|bitte|zu)\b|\w*stunde\b|\beinheit\b|\breihe\b|\bunterricht\w*|\bablauf\b|\bsequenz\b|\bsitzung\b/;

/**
 * Ob eine Handlung an dieser Stelle die Lernenden meint: nicht, wenn die Lehrkraft den Teilsatz eröffnet („Die
 * Lehrerin stellt die Aufgabe vor“), und beim Planen nicht, wenn der Teilsatz eine Bitte an die App ist.
 */
function vonLernenden(t: string, at: number, handlung: string): boolean {
  const vor = teilsatz(t, at);
  if (LEHRKRAFT_SUBJEKT.test(vor)) return false;
  if (handlung === 'act.plan' && (BITTE.test(vor) || /^\w*\s*\?/.test(t.slice(at).replace(/^\w+/, '')))) return false;
  return true;
}

/** Handlungen, die zur eigentlichen Arbeit hinführen: neben einer anderen stehen sie an zweiter Stelle. */
const VORBEREITEND = new Set(['act.read', 'act.plan', 'act.listen_watch', 'act.predict']);

/**
 * Bis zu zwei Lernhandlungen in der Reihenfolge des Texts. `t` ist der gefaltete Text ohne verneinte Stellen. Eine
 * Bewegung schlägt das allgemeine Üben an derselben Stelle; jede Handlung zählt einmal.
 */
export function liesLernhandlungen(t: string): GeleseneHandlung[] {
  const treffer: GeleseneHandlung[] = [];
  MUSTER.forEach(([handlung, re]) => {
    const g = new RegExp(re.source, 'g');
    for (let m = g.exec(t); m; m = g.exec(t)) {
      if (!m[0]) {
        g.lastIndex++;
        continue;
      }
      if (handlung !== 'act.listen_watch' && !vonLernenden(t, m.index, handlung)) continue;
      treffer.push({ handlung, beleg: m[0].trim(), at: m.index });
      break;
    }
  });
  // A movement "üben" and a procedure "üben" at the same spot: the movement is more specific.
  const bewegung = treffer.find((x) => x.handlung === 'act.perform_movement');
  const ohne = treffer.filter(
    (x) => !(bewegung && x.handlung === 'act.execute_procedure' && x.at >= bewegung.at && x.at <= bewegung.at + bewegung.beleg.length)
  );
  // A teacher who explains is no learner explaining at the same spot.
  const darbietung = ohne.find((x) => x.handlung === 'act.listen_watch');
  const sauber = ohne.filter(
    (x) => !(darbietung && x.handlung === 'act.explain' && x.at >= darbietung.at && x.at <= darbietung.at + darbietung.beleg.length)
  );
  // "Technische Zeichnungen lesen" is one analysing action: the read or create inside it does not count again.
  const deutung = sauber.find((x) => x.handlung === 'act.analyse');
  const ohneDoppel = sauber.filter(
    (x) => !(deutung && (x.handlung === 'act.read' || x.handlung === 'act.create') && x.at > deutung.at && x.at < deutung.at + deutung.beleg.length)
  );
  // Reading the material, planning the work and taking in a presentation lead to the main action ("Fall lesen,
  // Vorgehen begründen", "planen und bauen ein Produkt"): with another action they come second.
  const rang = (x: GeleseneHandlung) => (VORBEREITEND.has(x.handlung) ? 1 : 0);
  return ohneDoppel.sort((a, b) => rang(a) - rang(b) || a.at - b.at).slice(0, 2);
}
