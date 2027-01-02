/**
 * Prüfung eines Ablaufvorschlags (Rückmeldung Jan, 2026-12-04). Vier Prüfungen je Ablauf und zwei Zusätze:
 *
 * - voraussetzung: Entsteht das Vorprodukt (Textentwurf, eigenes Produkt) vor der Methode, die es braucht?
 * - zeit: Passt die geplante Dauer zur Mindest- und Höchstdauer der Methode und zu den Zeiten in ihrer Beschreibung?
 * - fachfremd: Steckt eine Methode oder ein Schrittlabel aus einem anderen Fach im Ablauf?
 * - wiederholung: Kommt dieselbe Methode mehrfach vor, auch als spätere Wiederkehr?
 * - phasenpassung: Passt die Methode zur Phase (keine rein passive Methode in einer Arbeitsphase, eine Lernstandsprüfung
 *   braucht eine Methode, die den Lernstand an Aufgaben zeigt, nicht nur eine Selbsteinschätzung)?
 * - metadaten: Nennt der Titel ein anderes Fach als der Ablauf?
 *
 * Die Prüfung liest nur die Daten der Methoden (Dauer, Durchführung, Fachbereich, Lernfunktion, Rückmeldung). Was sie aus
 * dem Text der Durchführung liest (Minuten, Vorprodukt), ist eine Lesart und steht als Hinweis da, nicht als Fehler.
 * Reine Funktionen ohne Zustand.
 */
import { datenFuerStufe } from './stufendauer.js';
import type { Arrangement, ArrangementNode, Baustein, EinsatzNode, FmtData, Funktionskette, KettenSchritt } from './types.js';

export type AblaufBefundArt = 'voraussetzung' | 'zeit' | 'fachfremd' | 'wiederholung' | 'phasenpassung' | 'metadaten';

export interface AblaufBefund {
  art: AblaufBefundArt;
  /** warnung: der Ablauf ist so kaum durchführbar; hinweis: prüfen und anpassen. */
  schwere: 'warnung' | 'hinweis';
  /** Kennung der betroffenen Methode, wenn es eine gibt. */
  baustein?: string;
  /** Schritt der Ablaufvorlage (Kettenschritt), wenn es einen gibt. */
  kettenschritt?: string;
  text: string;
}

export interface AblaufPruefKontext {
  /** Fachbereich, den der Titel des Ablaufs nennt (aus dem Feld „Fach“ gelesen); weicht er ab, ist das ein Befund. */
  titelFachbereich?: string;
  /** Das Fach, wie es im Titel steht, für den Text des Befunds. */
  titelFach?: string;
}

/** Dauer, die die Beschreibung der Methode nennt: Summe der genannten Minuten, je Schritt ohne Angabe 1 bis 2 min. */
export interface Textdauer {
  min: number;
  typisch: number;
}

// A clock time (6:40 min) is no minute statement: the number must not follow a colon or another digit. Decimals
// (1,5 min) count with their value; hours count as 60 minutes.
const ZAHL = '(\\d+(?:[.,]\\d+)?)';
const EINHEIT = '(min\\b|minuten?\\b|stunden?\\b)';
const MINUTEN = new RegExp(`(?<![:\\d.,])${ZAHL}\\s*(?:[–-]|bis)\\s*${ZAHL}\\s*${EINHEIT}|(?<![:\\d.,])${ZAHL}\\s*${EINHEIT}`, 'i');
const RUNDEN = /(\d+)\s*(?:[–-]|bis)\s*(\d+)\s*runden|(\d+)\s*runden/i;
// "insgesamt" counts only right before the duration ("insgesamt 20–30 Minuten"), not anywhere in the step.
const INSGESAMT = /(?:insgesamt|gesamtdauer|gesamt)\W*(?:\w+\W+){0,2}$/i;
const zahl = (x: string) => Number(x.replace(',', '.'));

/**
 * Liest die Minuten aus der Durchführung („Kurze Einarbeitung (5–10 min)“, „In 1–2 Minuten … (3–4 Runden)“).
 * null, wenn kein Schritt eine Minutenangabe hat. Schritte ohne Angabe zählen mit 1 (min) und 2 (typisch) Minuten.
 */
export function textdauer(b: Pick<Baustein, 'durchfuehrung'>): Textdauer | null {
  const schritte = b.durchfuehrung || [];
  let min = 0;
  let typisch = 0;
  let genannt = false;
  for (const s of schritte) {
    const m = MINUTEN.exec(s);
    if (!m) {
      min += 1;
      typisch += 2;
      continue;
    }
    genannt = true;
    const faktor = /^stunde/i.test(m[3] ?? m[5]) ? 60 : 1;
    const lo = Math.round(zahl(m[1] ?? m[4]) * faktor);
    const hi = Math.round(zahl(m[2] ?? m[4]) * faktor);
    if (INSGESAMT.test(s.slice(0, m.index))) return { min: lo, typisch: hi };
    const r = RUNDEN.exec(s);
    const rLo = r ? Number(r[1] ?? r[3]) : 1;
    const rHi = r ? Number(r[2] ?? r[3]) : 1;
    min += lo * rLo;
    typisch += hi * rHi;
  }
  return genannt ? { min, typisch } : null;
}

export type Vorprodukt = 'text' | 'produkt';

const SCHRITTE = (b: Pick<Baustein, 'durchfuehrung'>) => (b.durchfuehrung || []).map((s) => s.toLowerCase());
const BRAUCHT_TEXT = /textentwurf|erstentwurf|entwürfe|eigene[nr]? texte?\b/;
const BRAUCHT_PRODUKT = /\bprodukte\b|\bplakate\b|peer-produkte|eigenes produkt/;
const ERSTELLT_TEXT = /\bverfass(?:en|t|e|st)\b|(?:text|entwurf|geschichte|dialog|brief|bericht)\w* (?:\w+ )?(?:schreiben|schreibt)|(?:schreiben|schreibt) (?:\w+ ){0,3}(?:text|entwurf|geschichte|dialog|brief|bericht)|schreibphase|niederschreiben/;
const ERSTELLT_PRODUKT = /gestalt|erstell|anfertig|\bbau(?:en|t)\b|entwerf|\bausarbeit|\bzeichne[nt]?\b|\bzeichnung|\bmal(?:en|t)\b|herstell|produkt entwickeln/;

/**
 * Vorprodukt, das die Methode voraussetzt: ein Schritt arbeitet mit einem Textentwurf oder mit Produkten, ohne dass ein
 * früherer Schritt derselben Methode ihn erst erstellt (die KI-Textrückmeldung verfasst ihren Entwurf selbst).
 */
export function brauchtVorprodukt(b: Pick<Baustein, 'durchfuehrung'>): Vorprodukt | null {
  const s = SCHRITTE(b);
  for (let i = 0; i < s.length; i++) {
    const vorher = s.slice(0, i);
    if (BRAUCHT_TEXT.test(s[i]) && !vorher.some((x) => ERSTELLT_TEXT.test(x)) && !ERSTELLT_TEXT.test(s[i])) return 'text';
    if (BRAUCHT_PRODUKT.test(s[i]) && !vorher.some((x) => ERSTELLT_PRODUKT.test(x)) && !ERSTELLT_PRODUKT.test(s[i])) return 'produkt';
  }
  return null;
}

/** Vorprodukte, die die Methode erzeugt. Ein Text ist auch ein Produkt. */
export function erzeugtVorprodukt(
  b: Pick<Baustein, 'durchfuehrung' | 'schriftbedarf'> & Partial<Pick<Baustein, 'repraesentation' | 'lernfunktion'>>
): Set<Vorprodukt> {
  const s = SCHRITTE(b).join(' | ');
  const out = new Set<Vorprodukt>();
  if (ERSTELLT_TEXT.test(s) || ((b.schriftbedarf || []).includes('schreibt') && /entwurf|text/.test(s) && !BRAUCHT_TEXT.test(s))) {
    out.add('text');
    out.add('produkt');
  }
  if (ERSTELLT_PRODUKT.test(s)) out.add('produkt');
  // Practical work (handeln, üben, anwenden) leaves a product or a performance to look at: a dish, a workpiece, a
  // movement sequence.
  if ((b.repraesentation || []).includes('enaktiv') && (b.lernfunktion || []).some((f) => PRAXISFUNKTION.has(f))) out.add('produkt');
  return out;
}

/** Vorprodukte, die die Einsätze eines Ablaufs (mit ihren Belegungen) erzeugen. */
export function erzeugteVorprodukte(nodes: ArrangementNode[], blocks: Map<string, Baustein>): Set<Vorprodukt> {
  const out = new Set<Vorprodukt>();
  const walk = (n: ArrangementNode) => {
    if (n.typ === 'Einsatz') {
      const b = blocks.get(n.baustein);
      if (b) erzeugtVorprodukt(b).forEach((x) => out.add(x));
      (n.belegung || []).forEach((x) => walk(x.inhalt));
    } else if (n.typ === 'Sequenz') n.teile.forEach(walk);
    else if (n.typ === 'Parallel') [n.haupt, ...n.begleitend].forEach(walk);
  };
  nodes.forEach(walk);
  return out;
}

const PRAXISFUNKTION = new Set(['anwendung', 'erwerb', 'konsolidierung']);

const VORPRODUKT_WORT: Record<Vorprodukt, string> = { text: 'einen eigenen Textentwurf', produkt: 'fertige Produkte der Lernenden' };

/** Minuten, die eine Rahmenphase (Einstieg, Abschluss) über der Mindestdauer ihrer Methode liegen darf. */
export const RAND_SPIEL = 5;
/** Längste Darbietung der Lehrkraft am Stück, bevor die Prüfung eine aktive Phase verlangt. */
export const DARBIETUNG_MAX = 20;

/** Stufen, in denen eine längere Darbietung (Vorlesung) üblich ist. */
export const LANGE_DARBIETUNG_STUFEN: ReadonlySet<string> = new Set(['hochschule', 'erwachsenenbildung']);

/** Lehrkraft trägt vor, die Klasse hört im Plenum zu (Vortrag, Vorlesen, Lernen am Modell). */
export function darbietung(b: Pick<Baustein, 'interaktion' | 'rolle'>): boolean {
  return (b.interaktion || [])[0] === 'plenum-lehrergeleitet' && (b.rolle || []).includes('instrukteur');
}

/** Wörter in Schrittlabels, die aus dem Sport stammen. */
const SPORTWORT = /bewegung|aufwärm|abwärm|belastung|spiel-,|spielform|wettkampf/i;
const SPORTKETTEN = new Set(['fertigkeit-bewegung', 'kondition-training']);

interface Platz {
  node: EinsatzNode;
  b: Baustein;
  schritt?: KettenSchritt;
  start: number;
}

/** Einsätze der Stunde in Reihenfolge, mit Startminute; dazu die Wiederkehr-Knoten (spätere Stunden). */
function einsaetze(a: Arrangement, blocks: Map<string, Baustein>, kette?: Funktionskette) {
  const plaetze: Platz[] = [];
  const wiederkehr: Array<{ baustein: string; b?: Baustein }> = [];
  let t = 0;
  const walk = (n: ArrangementNode) => {
    if (n.typ === 'Einsatz') {
      const b = blocks.get(n.baustein);
      if (b) plaetze.push({ node: n, b, schritt: kette?.schritte.find((s) => s.id === n.kettenschritt), start: t });
      t += n.dauerMin || b?.dauerMin || 0;
      return;
    }
    if (n.typ === 'Wiederkehr') {
      wiederkehr.push({ baustein: n.baustein, b: blocks.get(n.baustein) });
      return;
    }
    if (n.typ === 'Sequenz') n.teile.forEach(walk);
    else if (n.typ === 'Parallel') walk(n.haupt);
    else if (n.typ === 'Alternative' && n.optionen[0]) walk(n.optionen[0]);
  };
  walk(a.ablauf);
  return { plaetze, wiederkehr };
}

const fachbereichLabel = (data: Pick<FmtData, 'schemes'>, code: string) => {
  const s = data.schemes.find((x) => x.id === 'fachbereich');
  const werte = s ? s.werte || (s.gruppen || []).flatMap((g) => g.werte) : [];
  return werte.find((w) => w.id === code)?.label || code;
};

/** Prüft einen Ablaufvorschlag. Die Reihenfolge der Befunde folgt dem Ablauf, je Stelle in der Reihenfolge der Arten. */
export function pruefeAblauf(
  a: Arrangement,
  data: Pick<FmtData, 'bausteine' | 'ketten' | 'schemes' | 'stufendauern'>,
  k: AblaufPruefKontext = {}
): AblaufBefund[] {
  const blocks = new Map(datenFuerStufe(data, a.kontext?.bildungsstufe).bausteine.map((b) => [b.kennung, b]));
  const kette = a.zieltyp ? data.ketten.find((x) => x.id === a.zieltyp) : undefined;
  const fb = a.kontext?.fachbereich;
  const { plaetze, wiederkehr } = einsaetze(a, blocks, kette);
  const out: AblaufBefund[] = [];
  const name = (b: Baustein) => `„${b.name}“`;
  const stelle = (p: Platz) => (p.schritt ? `${name(p.b)} (${p.schritt.label})` : name(p.b));

  // metadaten: Titel nennt ein anderes Fach.
  if (k.titelFachbereich && fb && k.titelFachbereich !== fb) {
    out.push({
      art: 'metadaten',
      schwere: 'warnung',
      text: `Der Titel nennt ${k.titelFach ? `„${k.titelFach}“` : 'ein Fach'} (${fachbereichLabel(data, k.titelFachbereich)}), der Ablauf ist für ${fachbereichLabel(
        data,
        fb
      )} geplant. Prüfe das Fach im Titel.`
    });
  }

  // fachfremd: die Vorlage stammt aus dem Sport.
  if (kette && SPORTKETTEN.has(kette.id) && fb && fb !== 'sport') {
    const labels = kette.schritte.filter((s) => SPORTWORT.test(s.label)).map((s) => `„${s.label}“`);
    if (labels.length) {
      out.push({
        art: 'fachfremd',
        schwere: 'hinweis',
        text: `Die Ablaufvorlage „${kette.label}“ ist für den Sport formuliert (${labels.join(', ')}). Formuliere die Phasen für ${fachbereichLabel(
          data,
          fb
        )} um.`
      });
    }
  }

  const erzeugt = new Set<Vorprodukt>();
  const gesehen = new Map<string, number>();
  for (const p of plaetze) {
    const dauer = p.node.dauerMin ?? p.b.dauerMin;
    const ks = p.schritt?.id ?? p.node.kettenschritt;
    const befund = (x: Omit<AblaufBefund, 'baustein' | 'kettenschritt'>) =>
      out.push({ ...x, baustein: p.b.kennung, ...(ks ? { kettenschritt: ks } : {}) });

    // voraussetzung
    const braucht = brauchtVorprodukt(p.b);
    if (braucht && !erzeugt.has(braucht)) {
      befund({
        art: 'voraussetzung',
        schwere: 'warnung',
        text: `${stelle(p)} setzt ${VORPRODUKT_WORT[braucht]} voraus. Keine frühere Phase lässt ${braucht === 'text' ? 'ihn' : 'sie'} entstehen.`
      });
    }
    erzeugteVorprodukte([p.node], blocks).forEach((x) => erzeugt.add(x));

    // zeit
    if (dauer < p.b.dauerMin) {
      befund({ art: 'zeit', schwere: 'warnung', text: `${stelle(p)} hat ${dauer} min, braucht laut Methode aber mindestens ${p.b.dauerMin} min.` });
    } else if (dauer > p.b.dauerMax) {
      befund({ art: 'zeit', schwere: 'warnung', text: `${stelle(p)} hat ${dauer} min, die Methode ist für höchstens ${p.b.dauerMax} min angelegt.` });
    }
    if (p.schritt?.rolle === 'rand' && dauer > p.b.dauerMin + RAND_SPIEL) {
      befund({
        art: 'zeit',
        schwere: 'hinweis',
        text: `${stelle(p)} hat ${dauer} min. Als Einstieg oder Abschluss reichen ${p.b.dauerMin} min; die übrige Zeit gehört in die Arbeitsphasen.`
      });
    }
    if (darbietung(p.b) && dauer > DARBIETUNG_MAX && !LANGE_DARBIETUNG_STUFEN.has(String(a.kontext?.bildungsstufe || ''))) {
      befund({
        art: 'zeit',
        schwere: 'hinweis',
        text: `${stelle(p)} hat ${dauer} min Darbietung durch die Lehrkraft am Stück. Teile sie oder lege nach etwa ${DARBIETUNG_MAX} min eine aktive Phase ein.`
      });
    }
    const td = textdauer(p.b);
    if (td && dauer > td.typisch) {
      befund({
        art: 'zeit',
        schwere: 'hinweis',
        text: `${stelle(p)} hat ${dauer} min. Die Schritte der Methode nennen zusammen etwa ${td.min}–${td.typisch} min. Plane die übrige Zeit ausdrücklich ein oder kürze die Phase.`
      });
    } else if (td && dauer < td.min) {
      befund({
        art: 'zeit',
        schwere: 'hinweis',
        text: `${stelle(p)} hat ${dauer} min. Die Schritte der Methode nennen zusammen mindestens ${td.min} min.`
      });
    }

    // fachfremd: Methode aus einem anderen Fachbereich.
    const fbs = p.b.fachbereich || [];
    if (fb && fbs.length && !fbs.includes(fb) && !fbs.includes('uebergreifend')) {
      befund({
        art: 'fachfremd',
        schwere: 'hinweis',
        text: `${stelle(p)} ist für ${fbs.map((x) => fachbereichLabel(data, x)).join(', ')} beschrieben, nicht für ${fachbereichLabel(data, fb)}.`
      });
    }

    // wiederholung in der Stunde
    const vorher = gesehen.get(p.b.kennung) ?? 0;
    if (vorher) befund({ art: 'wiederholung', schwere: 'hinweis', text: `${name(p.b)} kommt in dieser Stunde mehrfach vor.` });
    gesehen.set(p.b.kennung, vorher + 1);

    // phasenpassung
    if (p.schritt?.rolle === 'haupt' && (p.b.engagement || []).length && (p.b.engagement || []).every((e) => e === 'passiv')) {
      befund({
        art: 'phasenpassung',
        schwere: 'hinweis',
        text: `${stelle(p)}: In dieser Arbeitsphase hören die Lernenden nur zu. Ergänze eine aktive Aufgabe oder wähle eine aktive Methode.`
      });
    }
    if (p.schritt?.ziel === 'lernstand-diagnostiziert' && !zeigtLernstand(p.b)) {
      befund({
        art: 'phasenpassung',
        schwere: 'hinweis',
        text: `${stelle(p)} zeigt eher eine Selbsteinschätzung als den Lernstand. Für „${p.schritt.label}“ passt eine Methode mit Aufgaben, an denen der Lernstand sichtbar wird.`
      });
    }
  }

  // wiederholung in späteren Stunden
  for (const w of wiederkehr) {
    if (gesehen.has(w.baustein) && w.b) {
      out.push({
        art: 'wiederholung',
        schwere: 'hinweis',
        baustein: w.baustein,
        text: `Die Wiederkehr in den Folgestunden wiederholt ${name(w.b)} aus dieser Stunde. Eine andere Abrufform bringt mehr Abwechslung.`
      });
    }
  }
  return out;
}

/** Zeigt die Methode den Lernstand an Aufgaben (Diagnose als Hauptfunktion oder Rückmeldung auf Aufgabenebene)? */
export function zeigtLernstand(b: Pick<Baustein, 'lernfunktion' | 'feedback'>): boolean {
  return b.lernfunktion[0] === 'diagnose' || (b.feedback || []).includes('aufgabenebene');
}

/**
 * Methoden, die in mehreren Abläufen vorkommen (Wiederholung über Stunden hinweg), mit der Zahl der Abläufe.
 * Nur Methoden in mindestens `ab` Abläufen.
 */
export function wiederholungUeberAblaeufe(ablaeufe: Arrangement[], ab = 2): Array<{ baustein: string; ablaeufe: number }> {
  const zahl = new Map<string, number>();
  for (const a of ablaeufe) {
    const ids = new Set<string>();
    const walk = (n: ArrangementNode) => {
      if (n.typ === 'Einsatz') ids.add(n.baustein);
      else if (n.typ === 'Sequenz') n.teile.forEach(walk);
      else if (n.typ === 'Parallel') walk(n.haupt);
    };
    walk(a.ablauf);
    ids.forEach((id) => zahl.set(id, (zahl.get(id) ?? 0) + 1));
  }
  return [...zahl]
    .filter(([, n]) => n >= ab)
    .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
    .map(([baustein, n]) => ({ baustein, ablaeufe: n }));
}
