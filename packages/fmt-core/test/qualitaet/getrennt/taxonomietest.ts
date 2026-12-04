/**
 * Taxonomietest (Jan, 2026-12-04): Wie gut ordnet die App Methoden zu, wenn die Werte des Szenarios feststehen?
 *
 * Die Werte kommen aus dem Goldsatz (die Angaben, die im Text stehen), nicht aus dem Text. Sie gehen als feste Felder in
 * die Ablaufplanung (`zuordnen` ohne Text). Bewertet wird nur der Ablauf, mit Prüfungen, die ohne Urteil einer
 * Fachperson auskommen:
 *
 *   form        ab 30 Minuten entsteht ein Ablauf; darunter genügen Vorschläge für eine Phase
 *   gueltig     der Validator meldet keinen Fehler (Ablauf)
 *   zeit        der Ablauf passt ins Zeitbudget (höchstens die Zeit, mindestens 75 % davon); bei einer Phase passt
 *               die erste vorgeschlagene Methode mit ihrer Mindestdauer
 *   handlung    eine Methode des Ablaufs (bei einer Phase: einer der ersten drei Vorschläge) hat die verlangte
 *               Lernhandlung (F03 der Methodendatenbank)
 *   pruefung    die Ablaufprüfung findet nichts Wichtiges (keine Warnung)
 *   fach        keine Methode oder Vorlage aus einem anderen Fach
 *
 * Dieselben Prüfungen laufen auf dem Ablauf aus dem Freitext. Der Vergleich zeigt, ob ein schlechter Ablauf am Lesen
 * liegt (aus den Werten gut, aus dem Text nicht) oder an der Zuordnung selbst (auch aus den Werten schlecht).
 */
import type { AblaufMatchResult, EinsatzNode, ArrangementNode, MatchRequest, MatchResult, PhaseMatchResult } from '../../../src/types.js';
import type { FmtMatcher } from '../../../src/zuordnung.js';
import type { Angabe, GoldFall } from './lesetest.js';

export const KRITERIEN = ['form', 'gueltig', 'zeit', 'handlung', 'pruefung', 'fach'] as const;
/** Ab dieser Zeit erwartet der Test einen Ablauf statt einer einzelnen Phase. */
export const ABLAUF_AB_MIN = 30;
export type Kriterium = (typeof KRITERIEN)[number];

/** Fach des Vertrags → Fachbereich der App (Setzung des Tests, nach data/crosswalk/oeh-faecher.json). */
const FACHBEREICH: Record<string, string> = {
  alphabetisierung: 'sprachen', daz: 'sprachen', deutsch: 'sprachen', englisch: 'sprachen', franzoesisch: 'sprachen',
  germanistik: 'sprachen', latein: 'sprachen', spanisch: 'sprachen',
  mathematik: 'mathe-informatik', informatik: 'mathe-informatik', it: 'mathe-informatik', statistik: 'mathe-informatik',
  biologie: 'nawi-technik', chemie: 'nawi-technik', physik: 'nawi-technik', technik: 'nawi-technik', sachunterricht: 'nawi-technik',
  elektrotechnik: 'nawi-technik', maschinenbau: 'nawi-technik', medizin: 'nawi-technik',
  ethik: 'gesellschaft', geographie: 'gesellschaft', geschichte: 'gesellschaft', jura: 'gesellschaft', philosophie: 'gesellschaft',
  politik: 'gesellschaft', psychologie: 'gesellschaft', religion: 'gesellschaft', wirtschaft: 'gesellschaft',
  erziehungswissenschaft: 'gesellschaft', paedagogik: 'gesellschaft',
  kunst: 'aesthetik', musik: 'aesthetik', theater: 'aesthetik',
  sport: 'sport',
  bau: 'beruf-praxis', gastronomie: 'beruf-praxis', hauswirtschaft: 'beruf-praxis', kfz: 'beruf-praxis', metall: 'beruf-praxis',
  pflege: 'beruf-praxis', werken: 'beruf-praxis'
};

const STUFE: Record<string, string> = {
  primar: 'primar', sek1: 'sek1', sek2: 'sek2', beruf: 'berufsbildung', hochschule: 'hochschule', erwachsene: 'erwachsenenbildung'
};

/** Angaben des Vertrags → feste Felder der Ablaufplanung. Was die Planung nicht kennt, steht unter `ohneFeld`. */
export function anfrageAusAngaben(angaben: Angabe[]): { anfrage: MatchRequest; ohneFeld: string[] } {
  const a: Record<string, unknown> = { text: '' };
  const ohneFeld: string[] = [];
  for (const [k, w] of angaben) {
    if (k === 'stufe' && typeof w === 'string' && STUFE[w.split('-')[0]]) a.bildungsstufe = STUFE[w.split('-')[0]];
    else if (k === 'fach' && typeof w === 'string' && FACHBEREICH[w]) a.fachbereich = FACHBEREICH[w];
    else if (k === 'handlung' && typeof w === 'string') a.handlung = w;
    else if (k === 'handlung2' && typeof w === 'string') a.handlung2 = w;
    else if (k === 'anzahl' && typeof w === 'number') a.gruppe = w;
    else if (k === 'zeit' && typeof w === 'number') a.zeitMin = w;
    else if (k === 'termine' && typeof w === 'number') a.termine = w;
    else if (k === 'lehrende' && typeof w === 'number') a.lehrende = w;
    else if (k === 'vorwissen') a.vorwissen = w === 'keins' ? 'gering' : 'hoch';
    else if (k === 'netz' && w === false) a.ohneInternet = true;
    else if (k === 'ki' && w === false) a.ohneKI = true;
    else if (k === 'faehigkeit_lesen' && w === false) a.ohneSchrift = [...((a.ohneSchrift as string[]) || []), 'lesen'];
    else if (k === 'faehigkeit_schreiben' && w === false) a.ohneSchrift = [...((a.ohneSchrift as string[]) || []), 'schreiben'];
    else if (k === 'raum' && Array.isArray(w) && w.includes('fachausstattung')) a.raum = 'fachraum';
    else if (k === 'sprachniveau') a.sprachniveau = w;
    else if (k === 'geraete' && w === 0) a.maxTechnik = 't-keine';
    else if (k === 'geraete' && w === 'je_person') a.maxTechnik = 't-einzeln';
    else if (k === 'geraete' && typeof w === 'number') a.maxTechnik = 't-geteilt';
    else if (k === 'austausch' && w === 'exchange') a.engagement = ['interaktiv'];
    else ohneFeld.push(k);
  }
  return { anfrage: a as MatchRequest, ohneFeld };
}

export interface ZuordnungsUrteil {
  /** Form des Ergebnisses: Ablauf, Vorschläge für eine Phase oder nichts */
  art: 'ablauf' | 'phase' | 'keins';
  /** je Kriterium: true erfüllt, false verfehlt, null nicht anwendbar */
  kriterien: Record<Kriterium, boolean | null>;
  gut: boolean;
  methoden: string[];
  gruende: string[];
}

const einsaetze = (n: ArrangementNode | undefined, out: EinsatzNode[] = []): EinsatzNode[] => {
  if (!n) return out;
  if (n.typ === 'Einsatz') {
    out.push(n);
    (n.belegung || []).forEach((b) => einsaetze(b.inhalt, out));
  } else if (n.typ === 'Sequenz') n.teile.forEach((t) => einsaetze(t, out));
  else if (n.typ === 'Parallel') [n.haupt, ...n.begleitend].forEach((t) => einsaetze(t, out));
  return out;
};

/**
 * Urteil über einen Ablauf. `handlungenVon` liefert die Lernhandlungen (F03) einer Methode; `zeit` und `handlung` sind
 * die verlangten Werte (aus dem Goldsatz, auch beim Ablauf aus dem Text, damit beide am selben Maß gemessen werden).
 */
export function beurteile(r: MatchResult, soll: { zeit?: number; handlung?: string }, handlungenVon: (m: string) => string[]): ZuordnungsUrteil {
  const k: Record<Kriterium, boolean | null> = { form: false, gueltig: null, zeit: null, handlung: null, pruefung: null, fach: null };
  const gruende: string[] = [];
  const a = r.modus === 'ablauf' ? (r as AblaufMatchResult) : undefined;
  const methoden = a?.arrangement ? einsaetze(a.arrangement.ablauf).map((n) => n.baustein) : [];
  if (!a?.arrangement || !methoden.length) {
    const p = r.modus === 'phase' ? (r as PhaseMatchResult) : undefined;
    const vorschlaege = p?.vorschlaege ?? [];
    k.form = vorschlaege.length > 0 && !(soll.zeit && soll.zeit >= ABLAUF_AB_MIN);
    if (!k.form) gruende.push(vorschlaege.length ? `nur eine Phase bei ${soll.zeit} min` : `kein Vorschlag (${r.modus})`);
    if (soll.zeit) {
      k.zeit = vorschlaege.length > 0 && vorschlaege[0].dauerMin <= soll.zeit;
      if (!k.zeit) gruende.push('erste Methode passt nicht in die Zeit');
    }
    if (soll.handlung) {
      k.handlung = vorschlaege.slice(0, 3).some((v) => handlungenVon(v.baustein).includes(soll.handlung!));
      if (!k.handlung) gruende.push(`keine Methode mit ${soll.handlung}`);
    }
    return { art: vorschlaege.length ? 'phase' : 'keins', kriterien: k, gut: Object.values(k).every((x) => x !== false), methoden: vorschlaege.slice(0, 3).map((v) => v.baustein), gruende };
  }
  k.form = true;
  k.gueltig = Boolean(a.pruefung?.gueltig);
  if (!k.gueltig) gruende.push('Validator meldet Fehler');
  if (soll.zeit) {
    const d = a.pruefung?.dauerMin ?? 0;
    k.zeit = d <= soll.zeit && d >= 0.75 * soll.zeit;
    if (!k.zeit) gruende.push(`Dauer ${d} min bei ${soll.zeit} min`);
  }
  if (soll.handlung) {
    k.handlung = methoden.some((m) => handlungenVon(m).includes(soll.handlung!));
    if (!k.handlung) gruende.push(`keine Methode mit ${soll.handlung}`);
  }
  const bs = a.ablaufBefunde || [];
  k.pruefung = !bs.some((b) => b.schwere === 'warnung');
  if (!k.pruefung) gruende.push(...bs.filter((b) => b.schwere === 'warnung').map((b) => `Ablaufprüfung: ${b.art} (${b.baustein ?? ''})`));
  k.fach = !bs.some((b) => b.art === 'fachfremd');
  if (!k.fach) gruende.push('fachfremde Methode oder Vorlage');
  const gut = Object.values(k).every((x) => x !== false);
  return { art: 'ablauf', kriterien: k, gut, methoden, gruende };
}

export interface FallUrteil {
  id: string;
  text: string;
  ausWerten: ZuordnungsUrteil;
  ausText: ZuordnungsUrteil;
  ohneFeld: string[];
}

export function bewerteZuordnung(
  faelle: GoldFall[],
  M: Pick<FmtMatcher, 'zuordnen'>,
  handlungenVon: (m: string) => string[],
  bevorzugtVon: (angaben: Angabe[]) => string[] = () => [],
  /** die aus dem Text gelesenen Angaben (für die Vorauswahl beim Ablauf aus dem Text) */
  gelesenVon?: (f: GoldFall) => Angabe[]
): FallUrteil[] {
  return faelle.map((f) => {
    const angaben = f.erwartet.angaben.map((x) => [x.kategorie, x.wert] as Angabe);
    const soll = Object.fromEntries(angaben) as { zeit?: number; handlung?: string };
    const { anfrage, ohneFeld } = anfrageAusAngaben(angaben);
    // Wie der Baukasten: die Suche 3.2.8 wählt nach der Lernhandlung vor (bevorzugt), die Ablaufplanung ordnet danach.
    const bevorzugt = bevorzugtVon(angaben);
    const ausWerten = beurteile(M.zuordnen(bevorzugt.length ? { ...anfrage, bevorzugt } : anfrage), soll, handlungenVon);
    const gelesen = gelesenVon?.(f) ?? [];
    const bevText = bevorzugtVon(gelesen);
    const ausText = beurteile(M.zuordnen(bevText.length ? { text: f.text, bevorzugt: bevText } : { text: f.text }), soll, handlungenVon);
    return { id: f.id, text: f.text, ausWerten, ausText, ohneFeld };
  });
}
