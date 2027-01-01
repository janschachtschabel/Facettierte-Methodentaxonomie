import { resolveKennung } from './kennung.js';
import type { FmtData } from './types.js';

/**
 * Automatische Materialvorschläge für die Phasen eines Plans (docs/superpowers/specs/2026-12-27-phasenmaterial-design.md).
 * Reine Auswahl ohne Netz: Baukasten, REST, MCP und Auswertungen geben fertige Treffer hinein und bekommen je Phase
 * kein, ein oder höchstens zwei Materialien. Ob ein Material didaktisch zur Methode passt, wird nicht geprüft.
 */

/** Obergrenze je Phase; in der Regel bleibt es bei einem Material. */
export const PHASENMATERIAL_MAX = 2;
/** So viele Alternativen zum Austauschen nennt die Auswahl je Phase höchstens. */
export const PHASENMATERIAL_ALTERNATIVEN = 3;
/** Gewichteter Anteil der Themenwörter, der in Titel oder Schlagworten stehen muss. */
const THEMA_MINDEST = 0.5;

type Daten = Pick<FmtData, 'weiterleitungen' | 'wloMaterialrollen' | 'materialEntwurf' | 'faecher'>;

/** Was die Auswahl von einem Treffer liest (Teil des Kachel-Formats der WLO-Suche). */
export interface PhasenmaterialTreffer {
  id: string;
  titel: string;
  schlagworte: string[];
  /** Klartext wie in WLO, z. B. „Arbeitsblatt“. */
  inhaltstyp: string | null;
  /** Klartext wie in WLO, z. B. „Sekundarstufe I“; fehlt oder leer: unbekannt. */
  bildungsstufe?: string[];
  /** Fächer im Klartext wie in WLO, z. B. „Physik“; fehlt oder leer: unbekannt. */
  fach?: string[];
  beschreibung?: string | null;
  wwwurl: string;
}

export interface PhasenmaterialPhase<T extends PhasenmaterialTreffer = PhasenmaterialTreffer> {
  key: string;
  methodId: string;
  /** Eigene Trefferliste der Phase; ohne sie gilt die gemeinsame Liste. */
  treffer?: readonly T[];
  /** Kennungen von Treffern, deren Materialart die Suche schon bestätigt hat (ein Treffer kann mehrere Arten tragen). */
  typgerecht?: ReadonlySet<string>;
}

export interface PhasenmaterialRahmen {
  thema: string;
  /** Fachname; er zählt nicht als Themenwort. */
  fach?: string;
  /** Code des Fachbereichs; ohne ihn gilt der des Fachs. */
  fachbereich?: string;
  /** Code der Bildungsstufe (primar, sek1 …). */
  bildungsstufe?: string;
}

export interface PhasenmaterialOptionen<T extends PhasenmaterialTreffer = PhasenmaterialTreffer> {
  /** Gemeinsame Trefferliste für alle Phasen ohne eigene. */
  treffer?: readonly T[];
  /** Obergrenze je Phase, höchstens PHASENMATERIAL_MAX. */
  hoechstens?: number;
  /** Links, die im Plan schon vorkommen. */
  vergeben?: Iterable<string>;
}

/** Warum eine Phase leer bleibt. */
export type Materialluecke = 'kein-bedarf' | 'kein-treffer' | 'unsicher' | 'kein-thema';

export const MATERIALLUECKE_TEXT: Record<Materialluecke, string> = {
  'kein-bedarf': 'Die Methode braucht kein eigenes Material zum Thema.',
  'kein-treffer': 'Kein weiteres Material zum Thema gefunden.',
  unsicher: 'Kein Material gefunden, das sicher zum Thema gehört.',
  'kein-thema': 'Ohne Thema kein Vorschlag.'
};

export interface Phasenmaterial<T extends PhasenmaterialTreffer = PhasenmaterialTreffer> {
  key: string;
  treffer: T[];
  /** Die nächstbesten Treffer zum Austauschen; keiner davon ist im Plan vergeben, zwei Phasen können denselben nennen. */
  alternativen: T[];
  /** Nur bei leerer Phase. */
  luecke?: Materialluecke;
}

/** Rang der Materialart: Platz in der Materialrolle (höchstens vier), dann nur von der Suche bestätigt, dann andere Art. */
const TYP_BESTAETIGT = 4;
const TYP_ANDERS = 5;

const eigen = <V>(o: Record<string, V> | undefined, k: string): V | undefined => (o && Object.hasOwn(o, k) ? o[k] : undefined);

/**
 * Hat ein Material zum Thema für diese Methode Sinn? Ja, wenn Material vorzubereiten ist und es zum Thema gehört
 * (Herkunft „thema“) oder die Methode eine Materialrolle hat; nein, wenn Lerngruppe oder Lehrkraft es selbst einbringen.
 */
export function brauchtThemenmaterial(data: Daten, kennung: string): boolean {
  const id = resolveKennung(kennung, data.weiterleitungen);
  if (eigen(data.wloMaterialrollen?.ohneVorschlag, id)) return false;
  const m = eigen(data.materialEntwurf?.auszeichnung.methoden, id);
  if (!m || (m.bedarf !== 'vorzubereiten' && m.bedarf !== 'speziell')) return false;
  return m.herkunft.includes('thema') || eigen(data.wloMaterialrollen?.methoden, id) !== undefined;
}

/**
 * Die Methode braucht vorbereitetes Material, aber keines zum Thema aus WLO: eine Vorlage wie Beobachtungsbogen, Feedbackkarten oder
 * Gesprächsleitfaden (Bedarf vorzubereiten oder speziell, nicht nur Ausstattung). „Automatisch zuordnen“ lässt sie dann von der KI erzeugen, nur wenn ein
 * Sprachmodell hinterlegt ist (Jan, 31.12.2026).
 */
export function brauchtVorlage(data: Daten, kennung: string): boolean {
  const m = eigen(data.materialEntwurf?.auszeichnung.methoden, resolveKennung(kennung, data.weiterleitungen));
  if (!m || (m.bedarf !== 'vorzubereiten' && m.bedarf !== 'speziell') || brauchtThemenmaterial(data, kennung)) return false;
  // Nur Geräte und Ausstattung (Hütchen, Seile, Stoppuhr): Da hilft kein Blatt.
  return m.herkunft.some((h) => h !== 'ausstattung');
}

/** So viele Materialien bekommt eine Phase mit dieser Methode höchstens: 0, 1 oder 2. */
export function materialAnzahl(data: Daten, kennung: string): number {
  if (!brauchtThemenmaterial(data, kennung)) return 0;
  return data.wloMaterialrollen?.mehrere?.includes(resolveKennung(kennung, data.weiterleitungen)) ? PHASENMATERIAL_MAX : 1;
}

/** Wörter, die kein Thema nennen. */
const FUELLWOERTER = new Set(
  (
    'der die das den dem des ein eine einen einem einer eines und oder von vom zu zum zur im in ins am an auf mit fuer ueber bei beim als aus nach durch ' +
    'wie was warum wer sich ist sind man kein keine ohne klasse minuten stunde stunden doppelstunde unterricht unterrichtsstunde thema konzept lernen einfuehrung einstieg ' +
    'ueben uebung uebungen vertiefen vertiefung anwenden anwendung grundlagen methode methoden schueler lernende reihe projekt wiederholung ueberblick beispiel detail sicher mathe bio geo reli'
  ).split(' ')
);
/** Tätigkeiten im Stundentitel („Doppelkonsonanten erkennen und schreiben“); sie zählen nur, wenn sonst kein Themenwort bleibt. */
const TAETIGKEITEN = new Set(
  'verstehen erklaeren erkennen erstellen herstellen gestalten bauen beschreiben bestimmen untersuchen erforschen erkunden entdecken nutzen vergleichen pruefen darstellen formulieren kennen kennenlernen lesen schreiben'.split(' ')
);

/** Kleinschreibung, Umlaute ausgeschrieben, „ph“ als „f“ (Photosynthese = Fotosynthese), nur Buchstaben und Ziffern. */
export function vergleichsform(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/ph/g, 'f')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const ENDUNG = /(?:en|er|es|em|e|n|s)$/;
/** Themenwort ohne Beugungsendung; Stämme unter fünf Buchstaben träfen zu viel („Wett…“ für „Wetter“), das Wort bleibt dann ganz. */
const stamm = (w: string) => (w.replace(ENDUNG, '').length >= 5 ? w.replace(ENDUNG, '') : w);
/** Grundform für den Vergleich ganzer Wörter („Karten“ = „Karte“, „Erster“ = „Erste“). */
const grundform = (w: string) => (w.replace(ENDUNG, '').length >= 4 ? w.replace(ENDUNG, '') : w);

/** Inhaltswörter eines Themas in Vergleichsform, ohne Füllwörter und ohne den Fachnamen; zwei Buchstaben nur als Abkürzung („KI“, „EU“). */
export function themenwoerter(thema: string, fach = ''): string[] {
  const fachwoerter = new Set(vergleichsform(fach).split(' '));
  const kurz = thema === thema.toUpperCase() && thema.trim().length > 3 ? [] : (thema.match(/(?<![\p{L}\d])\p{Lu}{2}(?![\p{L}\d])/gu) ?? []).map(vergleichsform);
  const woerter = vergleichsform(thema).split(' ').filter((w) => (w.length >= 3 || kurz.includes(w)) && !FUELLWOERTER.has(w) && !fachwoerter.has(w));
  const ohneTaetigkeit = woerter.filter((w) => !TAETIGKEITEN.has(w));
  return [...new Set((ohneTaetigkeit.length ? ohneTaetigkeit : woerter).map(stamm))];
}

/**
 * Gewicht eines Themenworts: seine Länge, denn lange Wörter tragen im Deutschen meist das Thema („Gesetzgebung“ in
 * „Gesetzgebung im Bundestag“). Adjektive auf -isch zählen halb („Stromkreis“ in „elektrischer Stromkreis“).
 */
const gewicht = (w: string) => (/.{3}isch$/.test(w) ? w.length / 2 : w.length);

/** Trefferquote der Themenwörter in einem Text: gewichteter Anteil und Zahl der gefundenen Wörter. */
function trefferquote(woerter: string[], text: string): { anteil: number; anzahl: number } {
  const ort = ` ${vergleichsform(text)} `;
  const formen = new Set(ort.trim().split(' ').map(grundform));
  // Abkürzungen nur als ganzes Wort, kurze Wörter nur am Wortanfang („eis“ nicht in „Kreis“), längere auch im Wortinneren (Komposita).
  const da = woerter.filter((w) => formen.has(grundform(w)) || (w.length > 2 && ort.includes(w.length <= 4 ? ` ${w}` : w)));
  const summe = (l: string[]) => l.reduce((x, w) => x + gewicht(w), 0);
  return { anteil: woerter.length ? summe(da) / summe(woerter) : 0, anzahl: da.length };
}

/** Gewichteter Anteil der Themenwörter in Titel oder Schlagworten (0 bis 1); 0, wenn das Thema kein Inhaltswort hat. */
export function themennaehe(thema: string, treffer: Pick<PhasenmaterialTreffer, 'titel' | 'schlagworte'>, fach?: string): number {
  return trefferquote(themenwoerter(thema, fach), [treffer.titel, ...treffer.schlagworte].join(' ')).anteil;
}

const FACHNAMEN = new Set(
  'mathematik deutsch englisch franzoesisch spanisch latein biologie fysik chemie informatik geschichte geografie erdkunde politik sozialkunde wirtschaft musik kunst sport religion ethik sachunterricht'.split(' ')
);

/** Titelteil eines Stundentitels mit Untertitel („Wildbienen – kleine Helfer der Pflanzen“); leer ohne Untertitel oder wenn er nur das Fach nennt. */
function titelteil(thema: string): string {
  const titel = /^(.+?)(?:\s[–—-]\s|:\s)/.exec(thema.trim())?.[1] ?? '';
  return vergleichsform(titel).split(' ').some((w) => w.length > 2 && !FACHNAMEN.has(w)) ? titel : '';
}

/** Ab so vielen Themenwörtern wird bei Titeln mit Untertitel nur nach dem Titelteil gesucht. */
const LANGES_THEMA = 4;
/** Der Titelteil allein genügt erst, wenn er weitgehend getroffen ist („Energie“ reicht nicht für „Dunkle Energie“). */
const TITELTEIL_MINDEST = 2 / 3;

/** Suchbegriff zum Thema: bei langen Titeln mit Untertitel der Titelteil, sonst das Thema selbst. */
export function suchthema(thema: string, fach?: string): string {
  const titel = titelteil(thema);
  return themenwoerter(thema, fach).length >= LANGES_THEMA && themenwoerter(titel, fach).length ? titel : thema;
}

/**
 * Gehört der Treffer zum Thema? Mindestens die Hälfte des Themas, bei Themen ab vier Wörtern genügen zwei davon; bei
 * Titeln mit Untertitel genügt auch der Titelteil.
 */
export function gehoertZumThema(thema: string, treffer: Pick<PhasenmaterialTreffer, 'titel' | 'schlagworte'>, fach?: string): boolean {
  const text = [treffer.titel, ...treffer.schlagworte].join(' ');
  const woerter = themenwoerter(thema, fach);
  const q = trefferquote(woerter, text);
  if (q.anzahl > 0 && (q.anteil >= THEMA_MINDEST || (woerter.length >= 4 && q.anzahl >= 2))) return true;
  return trefferquote(themenwoerter(titelteil(thema), fach), text).anteil >= TITELTEIL_MINDEST;
}

/** Bezeichnungen der Bildungsstufen in WLO je Code der FMT. */
const STUFE_IN_WLO: Record<string, RegExp> = {
  elementar: /elementar|vorschul|kindergarten|\bkita\b/i,
  primar: /primar|grundschule/i,
  sek1: /sekundarstufe i(?!i)/i,
  sek2: /sekundarstufe ii/i,
  berufsbildung: /beruf/i,
  hochschule: /hochschul/i,
  erwachsenenbildung: /fortbildung|erwachsen|weiterbildung/i
};

/** Bezeichnungen der WLO-Bildungsstufen mit ihrem Platz; mehr als ein Platz Abstand gilt als andere Stufe. */
const STUFENPLATZ: Array<[RegExp, number]> = [
  [/elementar|vorschul/i, 0],
  [/primar|grundschule/i, 1],
  [/sekundarstufe i(?!i)/i, 2],
  [/sekundarstufe ii|beruf/i, 3],
  [/hochschul/i, 4]
];
const PLATZ_JE_STUFE: Record<string, number> = { elementar: 0, primar: 1, sek1: 2, sek2: 3, berufsbildung: 3, hochschule: 4 };

function stufeWiderspricht(stufe: string | undefined, material: readonly string[]): boolean {
  const eigene = eigen(PLATZ_JE_STUFE, stufe ?? '');
  const plaetze = material.flatMap((s) => STUFENPLATZ.filter(([m]) => m.test(s)).map(([, platz]) => platz));
  return eigene !== undefined && plaetze.length > 0 && !plaetze.some((x) => Math.abs(x - eigene) <= 1);
}

/** Schulfächer, die mehrere Fachbereiche umfassen, obwohl das Fachvokabular nur einen nennt. */
const BREITE_FAECHER = new Set(['sachunterricht', 'mint']);

/** Fachbereich je Fachname in Vergleichsform; '' für Fächer ohne eindeutigen Fachbereich. */
const fachbereiche = new WeakMap<object, Map<string, string>>();
function fachbereichVon(data: Daten, name: string | undefined): string {
  const kreuz = data.faecher;
  if (!kreuz || !name) return '';
  let karte = fachbereiche.get(kreuz);
  if (!karte) {
    karte = new Map();
    for (const f of [...kreuz.schulfaecher, ...kreuz.hochschulfaecher]) {
      const k = vergleichsform(f.label);
      if (!karte.has(k)) karte.set(k, f.fachbereich === 'uebergreifend' || BREITE_FAECHER.has(k) ? '' : f.fachbereich);
    }
    fachbereiche.set(kreuz, karte);
  }
  return karte.get(vergleichsform(name)) ?? '';
}

/** Fachbereich des Materials gegen den des Plans; „offen“, wenn einer von beiden nicht feststeht. */
function fachvergleich(data: Daten, rahmen: PhasenmaterialRahmen, material: readonly string[]): 'gleich' | 'anders' | 'offen' {
  const breit = BREITE_FAECHER.has(vergleichsform(rahmen.fach ?? ''));
  const eigener = breit ? '' : fachbereichVon(data, rahmen.fach) || (rahmen.fachbereich === 'uebergreifend' ? '' : rahmen.fachbereich) || '';
  const bereiche = material.map((f) => fachbereichVon(data, f));
  if (!eigener || !bereiche.length) return 'offen';
  if (bereiche.includes(eigener)) return 'gleich';
  return bereiche.includes('') ? 'offen' : 'anders';
}

const ORDNUNGSZAHLEN = ['erst', 'zweit', 'dritt', 'viert', 'fuenft'];

/** Steht das Themenwort als Wort oder als Anfang einer längeren Zusammensetzung im Text? „Recht“ zählt nicht in „Rechtschreibung“. */
const stehtFuerSich = (wort: string, formen: readonly string[]) => {
  const g = grundform(wort);
  return formen.some((f) => f === g || (wort.length >= 6 && f.startsWith(wort)));
};

/** Ist das Thema im Text ganz genannt? Bis drei Themenwörter alle, darüber drei von fünf; bei Untertiteln genügt der ganze Titelteil. */
function nenntGanzesThema(thema: string, fach: string | undefined, text: string): boolean {
  const formen = vergleichsform(text).split(' ').map(grundform);
  const eigene = ORDNUNGSZAHLEN.filter((z) => vergleichsform(thema).split(' ').map(grundform).includes(z));
  // „Zweiter Weltkrieg“ gehört nicht zum „Ersten“, auch wenn sonst alles stimmt.
  if (eigene.length && !eigene.some((z) => formen.includes(z)) && ORDNUNGSZAHLEN.some((z) => formen.includes(z))) return false;
  const genannt = (woerter: string[], anteil: number) => woerter.length > 0 && woerter.filter((w) => stehtFuerSich(w, formen)).length >= woerter.length * anteil;
  const woerter = themenwoerter(thema, fach);
  return genannt(woerter, woerter.length > 3 ? 0.6 : 1) || genannt(themenwoerter(titelteil(thema), fach), 1);
}

/**
 * Darf der Treffer ohne Nachfrage in den Plan? Nur wenn Bildungsstufe und Fach nicht widersprechen und Titel und
 * Schlagworte das ganze Thema nennen (ein Grundwort wie „Revolution“ genügt nicht). Steht das Thema nicht im Titel und
 * trägt es nur ein Wort, müssen es auch die Beschreibung nennen und der Fachbereich gleich sein. Bei anderem Fachbereich
 * muss ein mehrteiliges Thema ganz im Titel stehen. Alles andere, was zum Thema gehört, steht nur zur Wahl.
 */
function istSicher(data: Daten, rahmen: PhasenmaterialRahmen, treffer: PhasenmaterialTreffer): boolean {
  const { thema, fach } = rahmen;
  if (stufeWiderspricht(rahmen.bildungsstufe, treffer.bildungsstufe ?? [])) return false;
  const vergleich = fachvergleich(data, rahmen, treffer.fach ?? []);
  const mehrteilig = themenwoerter(thema, fach).length > 1;
  if (nenntGanzesThema(thema, fach, treffer.titel)) return vergleich !== 'anders' || mehrteilig;
  if (vergleich === 'anders' || !nenntGanzesThema(thema, fach, [treffer.titel, ...treffer.schlagworte].join(' '))) return false;
  const woerter = themenwoerter(thema, fach);
  if (trefferquote(woerter, [treffer.titel, ...treffer.schlagworte].join(' ')).anzahl > 1) return true;
  return vergleich === 'gleich' && nenntGanzesThema(thema, fach, treffer.beschreibung ?? '');
}

/** Kennzeichen eines Materials: derselbe Link oder derselbe Titel gilt als dasselbe. */
const kennzeichen = (t: PhasenmaterialTreffer) => [t.wwwurl || t.id, `titel:${vergleichsform(t.titel)}`];

/**
 * Verteilt Treffer auf die Phasen: nur wo die Methode Material zum Thema braucht, nur was zum Thema gehört, jedes
 * Material einmal je Plan. Erst bekommt jede Phase eines, danach Methoden mit mehreren Materialien ein zweites.
 * Von selbst kommt nur Sicheres in die Phase (istSicher), Unsicheres steht unter den Alternativen.
 * Reihenfolge: Sicherheit, Themennähe, Thema im Titel vor bloßem Schlagwort, Bildungsstufe, Materialart der Methode, Reihenfolge der Suche, Reihenfolge der Phasen.
 */
export function waehlePhasenmaterial<T extends PhasenmaterialTreffer>(
  data: Daten,
  phasen: ReadonlyArray<PhasenmaterialPhase<T>>,
  rahmen: PhasenmaterialRahmen,
  optionen: PhasenmaterialOptionen<T> = {}
): Array<Phasenmaterial<T>> {
  const hoechstens = Math.max(0, Math.min(PHASENMATERIAL_MAX, optionen.hoechstens ?? PHASENMATERIAL_MAX));
  const mitThema = themenwoerter(rahmen.thema, rahmen.fach).length > 0;
  const stufe = eigen(STUFE_IN_WLO, rahmen.bildungsstufe ?? '');
  const typen = data.wloMaterialrollen;
  const soll = phasen.map((p) => Math.min(hoechstens, materialAnzahl(data, p.methodId)));

  type Paar = { phase: number; index: number; treffer: T; sicher: boolean; thema: number; titel: number; stufe: number; typ: number };
  const paare: Paar[] = [];
  if (mitThema) {
    phasen.forEach((p, phase) => {
      if (!soll[phase]) return;
      const rolle = eigen(typen?.methoden, resolveKennung(p.methodId, data.weiterleitungen)) ?? [];
      const labels = rolle.map((r) => typen?.inhaltstypen[r]?.label);
      (p.treffer ?? optionen.treffer ?? []).forEach((treffer, index) => {
        if (!gehoertZumThema(rahmen.thema, treffer, rahmen.fach)) return;
        const platz = treffer.inhaltstyp ? labels.indexOf(treffer.inhaltstyp) : -1;
        paare.push({
          phase,
          index,
          treffer,
          sicher: istSicher(data, rahmen, treffer),
          thema: themennaehe(rahmen.thema, treffer, rahmen.fach),
          titel: themennaehe(rahmen.thema, { titel: treffer.titel, schlagworte: [] }, rahmen.fach),
          stufe: stufe && treffer.bildungsstufe?.length && !treffer.bildungsstufe.some((s) => stufe.test(s)) ? 1 : 0,
          typ: platz >= 0 ? platz : p.typgerecht?.has(treffer.id) ? TYP_BESTAETIGT : TYP_ANDERS
        });
      });
    });
    paare.sort((a, b) => Number(b.sicher) - Number(a.sicher) || b.thema - a.thema || b.titel - a.titel || a.stufe - b.stufe || a.typ - b.typ || a.index - b.index || a.phase - b.phase);
  }

  const vergeben = new Set(optionen.vergeben ?? []);
  const auswahl: T[][] = phasen.map(() => []);
  for (let runde = 1; runde <= hoechstens; runde++) {
    for (const p of paare) {
      if (!p.sicher) break;
      if (auswahl[p.phase].length >= Math.min(runde, soll[p.phase])) continue;
      const k = kennzeichen(p.treffer);
      if (k.some((x) => vergeben.has(x))) continue;
      auswahl[p.phase].push(p.treffer);
      k.forEach((x) => vergeben.add(x));
    }
  }
  const alternativenFuer = (phase: number): T[] => {
    const out: T[] = [];
    const gesehen = new Set(vergeben);
    for (const p of paare) {
      if (p.phase !== phase) continue;
      if (out.length >= PHASENMATERIAL_ALTERNATIVEN) break;
      const k = kennzeichen(p.treffer);
      if (k.some((x) => gesehen.has(x))) continue;
      out.push(p.treffer);
      k.forEach((x) => gesehen.add(x));
    }
    return out;
  };
  return phasen.map((p, i) => {
    const alternativen = alternativenFuer(i);
    const luecke = (): Materialluecke => (!soll[i] ? 'kein-bedarf' : !mitThema ? 'kein-thema' : alternativen.some((t) => paare.some((x) => x.phase === i && !x.sicher && x.treffer === t)) ? 'unsicher' : 'kein-treffer');
    return { key: p.key, treffer: auswahl[i], alternativen, ...(auswahl[i].length ? {} : { luecke: luecke() }) };
  });
}
