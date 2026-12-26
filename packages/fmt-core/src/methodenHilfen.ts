/**
 * Hilfen aus dem Bedarf der Methode (Musterszenarien 2026-12-03, M6): Die Hilfen der Binnendifferenzierungsmatrix sind
 * für eine Teilgruppe in jeder Methode gleich. Diese Regeln leiten aus dem, was die Methode verlangt (Lesen, Schreiben,
 * Sprechen in Partner- oder Gruppenarbeit, Zuhören im Plenum, Tafel, Bewegung, Dauer), und dem Bedarf der Gruppe eine
 * Hilfe für genau diese Methode ab. Setzung der App, ungeprüft; jede Hilfe trägt bezug: 'methode'.
 */
import type { Baustein } from './types.js';

export interface MethodenHilfe {
  id: string;
  name: string;
  abbau: string;
  bezug: 'methode';
}

const BEDARF = {
  sprache: /^(?:sprachkompetenz-(?:gering|mittel)|foerderbedarf-sprache-)/,
  schrift: /^(?:ausdrucksfaehigkeit-eingeschraenkt|foerderbedarf-sprache-|ohne-lesen$|ohne-schreiben$)/,
  sehen: /^foerderbedarf-sehen-/,
  hoeren: /^foerderbedarf-hoeren-/,
  koerper: /^(?:foerderbedarf-koerperlich-|ohne-bewegung$)/,
  fokus: /^(?:strukturierung-stark|foerderbedarf-emotional-sozial-|metakognitive-gering|lernstrategien-kaum)/,
  langsam: /^denkverarbeitung-langsam$/,
  schnell: /^denkverarbeitung-schnell$/,
  anschauung: /^anschauung-noetig$/,
  beteiligung: /^(?:soziale-kompetenzen-eingeschraenkt|selbstwirksamkeit-gering)/,
  lernen: /^(?:foerderbedarf-lernen-|vorwissen-gering|leistungsniveau-gering)/,
  stark: /^(?:vorwissen-hoch|leistungsniveau-hoch)/,
  motivation: /^(?:engagement-gering|interessen-desinteresse)$/
} as const;

export type Bedarf = keyof typeof BEDARF;

/** Every help id this module can return (each has an entry in data/fmt4/regeln/teilgruppen-bedarf.json). */
export const METHODEN_HILFE_IDS = [
  'vorlesen', 'schreibhilfe', 'redemittel', 'wortspeicher', 'vergroessert', 'mitsprechen', 'sicht', 'wege',
  'werkzeug', 'takten', 'schrittkarte', 'rolle', 'pflichtkern', 'weiterfuehrend', 'modell', 'bild', 'bruecke', 'vorab-partner', 'loesungsbeispiel', 'teilschritte', 'tandem',
  'vertiefung', 'experten'
].map((id) => `methode:${id}`);

/** In `ohne`: Das Lösungsbeispiel bleibt, aber ohne die Tippkarten daneben. */
export const TIPPKARTEN = 'tippkarten';

const ABBAU = {
  sprache: 'Entfällt, wenn die Gruppe die Fachbegriffe und Satzmuster ohne Vorlage nutzt.',
  schrift: 'Entfällt, wenn die Gruppe die Lese- oder Schreibaufgabe im Zeitrahmen der Klasse schafft.',
  sinne: 'Bleibt, solange die Beeinträchtigung besteht (Nachteilsausgleich).',
  fokus: 'Schrittweise zurücknehmen, wenn die Gruppe die Phase ohne Zwischenstopps durchhält.',
  tempo: 'Entfällt, wenn die Gruppe im Zeitrahmen der Klasse fertig wird.',
  anschauung: 'Entfällt, wenn die Gruppe mit Text, Begriff oder Formel allein zurechtkommt.',
  beteiligung: 'Entfällt, wenn sich die Gruppe von sich aus im Plenum beteiligt.',
  lernen: 'Entfällt, wenn die Gruppe die Aufgabe zweimal ohne die Stütze löst.',
  stark: 'Bleibt, solange die Regelaufgabe die Gruppe nicht fordert.'
} as const;

/** The needs a group's named values express. */
export function bedarfeAus(werte: Iterable<string>): Set<Bedarf> {
  const out = new Set<Bedarf>();
  for (const w of werte) for (const [k, re] of Object.entries(BEDARF) as Array<[Bedarf, RegExp]>) if (re.test(w)) out.add(k);
  return out;
}

/** Die Lernenden arbeiten selbst (allein, zu zweit, in Gruppen), sie hören nicht nur zu. */
export const lernendeArbeiten = (block: Baustein): boolean =>
  (block.interaktion || []).some((x) => x === 'einzel' || x === 'partner' || x.startsWith('kleingruppe'));

/**
 * Helps for a group in this method, derived from what the method asks for; at most `max`, most specific first.
 * `dauerMin`: the minutes of the phase (long phases get a split for groups that need structure).
 * `ohne`: ids the teacher rules out; the next fitting help moves up.
 */
export function methodenHilfen(
  block: Baustein,
  werte: Iterable<string>,
  dauerMin = block.dauerMin,
  max = 2,
  ohne: ReadonlySet<string> = new Set()
): MethodenHilfe[] {
  const bedarf = bedarfeAus(werte);
  if (!bedarf.size) return [];
  const schrift = block.schriftbedarf || [];
  const liest = schrift.includes('liest');
  const schreibt = schrift.includes('schreibt');
  const inter = block.interaktion || [];
  const gespraech = inter.some((x) => x === 'partner' || x.startsWith('kleingruppe'));
  const arbeitet = lernendeArbeiten(block);
  const plenum = inter.some((x) => x.startsWith('plenum'));
  const raum = block.raumbedarf || [];
  const bewegung = raum.includes('bewegungsflaeche') || raum.includes('stellflaeche') || (block.aufgabe || []).includes('psychomotorik');
  const tafel = raum.includes('wandflaeche');
  const out: MethodenHilfe[] = [];
  const add = (id: string, name: string, abbau: string) => {
    if (!ohne.has(`methode:${id}`) && !out.some((h) => h.id === `methode:${id}`)) out.push({ id: `methode:${id}`, name, abbau, bezug: 'methode' });
  };
  const m = `„${block.name}“`;

  if (bedarf.has('schrift') || bedarf.has('sprache')) {
    if (liest) add('vorlesen', `Text zu ${m} vorlesen oder als Audio geben, Schlüsselwörter markiert`, ABBAU.schrift);
    if (schreibt) add('schreibhilfe', `Satzanfänge und Wortgeländer für das Schreiben in ${m}; Antwort auch mündlich oder als Stichworte`, ABBAU.schrift);
  }
  if (bedarf.has('sprache')) {
    if (gespraech) add('redemittel', `Redemittel-Karte mit Satzmustern für das Gespräch in ${m}`, ABBAU.sprache);
    if (plenum) add('wortspeicher', `Wortspeicher mit den Fachbegriffen sichtbar, während ${m} läuft`, ABBAU.sprache);
  }
  if (bedarf.has('sehen')) {
    if (liest || schreibt) add('vergroessert', `Material zu ${m} vergrößert oder digital mit Vorlesefunktion`, ABBAU.sinne);
    if (tafel || plenum) add('mitsprechen', `Was an Tafel oder Wand steht, in ${m} laut mitsprechen; Platz nah an der Tafel`, ABBAU.sinne);
  }
  if (bedarf.has('hoeren') && (plenum || gespraech)) {
    add('sicht', `Sitzplatz mit Blick auf Sprechende; wichtige Aussagen in ${m} zusätzlich schriftlich oder visuell`, ABBAU.sinne);
  }
  if (bedarf.has('koerper') && bewegung) {
    add('wege', `In ${m} Wege freihalten und die Aufgabe auch im Sitzen oder mit Partnerhilfe ermöglichen`, ABBAU.sinne);
  }
  if (bedarf.has('koerper') && (arbeitet || schreibt)) {
    add('werkzeug', `Beim Schreiben und Hantieren in ${m}: angepasstes Werkzeug, digitale Eingabe oder mehr Zeit`, ABBAU.sinne);
  }
  if (bedarf.has('fokus')) {
    if (arbeitet) add('schrittkarte', `Schrittkarte zum Abhaken für ${m} am Platz, immer nur der nächste Schritt offen`, ABBAU.fokus);
    if (dauerMin > 20) add('takten', `${m} in Abschnitte mit Zwischenzielen teilen, nach jedem kurz prüfen`, ABBAU.fokus);
    if (gespraech) add('rolle', `Feste Rolle mit klarem Auftrag in ${m} (z. B. Zeitwächter, Schreiber)`, ABBAU.fokus);
  }
  if (bedarf.has('langsam') && arbeitet) {
    add('pflichtkern', `In ${m} einen Pflichtkern kennzeichnen: weniger Aufgaben, gleiches Ziel, der Rest ist freiwillig`, ABBAU.tempo);
  }
  if (bedarf.has('schnell') && arbeitet) {
    add('weiterfuehrend', `Weiterführende Aufgabe zu ${m} bereitlegen (gleicher Inhalt, neue Anforderung), nicht mehr vom Gleichen`, ABBAU.stark);
  }
  if (bedarf.has('anschauung')) {
    if ((block.repraesentation || []).includes('enaktiv')) add('bruecke', `Was in ${m} zu sehen und zu tun ist, gemeinsam in eine Skizze und dann in Begriff oder Formel übersetzen`, ABBAU.anschauung);
    else if (arbeitet && !plenum) add('modell', `Material zum Anfassen oder ein Modell für ${m} an den Platz geben: erst damit handeln, dann in Worten oder Zeichen festhalten`, ABBAU.anschauung);
    else add('bild', `Bild, Skizze oder Modell zeigen, während ${m} läuft, und jeden Begriff daran festmachen`, ABBAU.anschauung);
  }
  if (bedarf.has('beteiligung') && plenum) {
    add('vorab-partner', `Vor dem Plenum in ${m} erst mit einem Partner austauschen; Beitrag vorbereiten lassen`, ABBAU.beteiligung);
  }
  if (bedarf.has('lernen')) {
    if (arbeitet) {
      const name = ohne.has(TIPPKARTEN) ? `Ausgearbeitetes Lösungsbeispiel zu ${m}` : `Ausgearbeitetes Lösungsbeispiel und gestufte Tippkarten zu ${m}, die sich die Gruppe bei Bedarf holt`;
      add('loesungsbeispiel', name, ABBAU.lernen);
    }
    if (dauerMin > 20 && !bedarf.has('fokus')) add('teilschritte', `Auftrag in ${m} in Teilschritte zerlegen, mit Lösungsbeispiel für den ersten`, ABBAU.lernen);
    if (gespraech) add('tandem', `In ${m} mit einem stärkeren Partner arbeiten, der erklärt`, ABBAU.lernen);
  }
  if (bedarf.has('stark')) {
    add('vertiefung', `Vertiefung in ${m}: Transfer- oder Begründungsfrage am selben Inhalt`, ABBAU.stark);
    if (gespraech) add('experten', `In ${m} als Experten erklären oder die Gruppe moderieren`, ABBAU.stark);
  }
  return out.slice(0, max);
}
