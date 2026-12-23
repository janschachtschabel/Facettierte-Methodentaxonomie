/**
 * Sofort-Ausarbeitung einer Phase ohne Sprachmodell: Die Katalogschritte der Methode werden auf Lehrkraft und Lernende
 * verteilt, auf das Thema bezogen und mit Zeiten versehen. Die Sätze sind vorab formuliert (data/entwurf/schritttexte.json);
 * zur Laufzeit wird nur eingesetzt. Fachinhalte zum Thema entstehen hier nicht.
 */
import type { Baustein } from './types.js';
import type { MaterialMethode } from './materialentwurf.js';
import {
  DIFF_MATRIX_MEASURES,
  detectMatrixTraitsFromText,
  getMeasureEnrichment,
  scoreDifferentiationMatrix,
  type MeasureEnrichment
} from './differentiationMatrix.js';

export interface SchrittText {
  /** Zeitanteil des Schritts in der Methode, 1 (kurz) bis 5 (Hauptarbeit). */
  gewicht: number;
  /** Satz ohne Subjekt, dritte Person Singular; leer, wenn die Lehrkraft im Schritt nichts Eigenes tut. */
  lehrkraft: string;
  /** Satz ohne Subjekt, dritte Person Plural; leer, wenn die Lernenden im Schritt nichts Eigenes tun. */
  lernende: string;
}

export interface MethodenSchrittTexte {
  /** Prüfwert der Katalogschritte, zu denen die Texte gehören (schrittBasis). */
  basis: string;
  schritte: SchrittText[];
}

export interface SchrittTexte {
  titel: string;
  beschreibung: string;
  status: 'entwurf';
  stand: string;
  methoden: Record<string, MethodenSchrittTexte>;
}

/** Was das Bündel zu einer Methode für die Ausgestaltung enthält (phasenVorlage). */
export interface PhasenVorlage {
  texte?: MethodenSchrittTexte;
  /** Herkunft je Materialangabe (Materialauszeichnung), gleiche Reihenfolge wie material. */
  materialHerkunft?: string[];
}

/** Holt die Vorlage einer Methode aus dem Bündel; ohne Angaben ist sie leer und es gilt der Rückfall. */
export function phasenVorlage(
  bundle: { schrittTexte?: SchrittTexte; materialEntwurf?: { auszeichnung: { methoden: Record<string, MaterialMethode> } } },
  kennung: string
): PhasenVorlage {
  return {
    texte: bundle.schrittTexte?.methoden[kennung],
    materialHerkunft: bundle.materialEntwurf?.auszeichnung.methoden[kennung]?.herkunft
  };
}

export interface PhasenAngaben {
  thema?: string;
  dauerMin: number;
}

export interface PhasenAusgestaltung {
  /** Alle Katalogschritte nummeriert, mit Zeiten, Kernkomponente und Qualitätsrisiko. */
  methodProcedure: string;
  teacherAction: string;
  learnerAction: string;
  /** Material der Methode, getrennt nach Themenmaterial, Vorlage und Bereitzulegendem; leer ohne Angaben. */
  material: string;
  /** Ob die vorab formulierten Schritttexte galten; sonst der Rückfall aus den Katalogschritten. */
  ausSchritttexten: boolean;
}

/** Prüfwert der Katalogschritte (FNV-1a über UTF-16), damit Texte zu geänderten Schritten nicht mehr gelten. */
export function schrittBasis(durchfuehrung: readonly string[]): string {
  let h = 0x811c9dc5;
  const text = durchfuehrung.join('\n');
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    for (const byte of [c & 0xff, c >> 8]) h = Math.imul(h ^ byte, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** Minuten je Schritt nach Gewicht, mindestens 1, Summe gleich der Dauer; null, wenn die Dauer dafür nicht reicht. */
export function verteileMinuten(gewichte: readonly number[], dauerMin: number): number[] | null {
  const n = gewichte.length;
  const dauer = Math.round(dauerMin);
  if (!n || !Number.isFinite(dauer) || dauer < n) return null;
  const summe = gewichte.reduce((s, g) => s + g, 0);
  const anteile = gewichte.map((g) => (g / summe) * (dauer - n));
  const minuten = anteile.map((a) => 1 + Math.floor(a));
  let rest = dauer - minuten.reduce((s, m) => s + m, 0);
  const reihenfolge = anteile.map((a, i) => ({ i, bruch: a - Math.floor(a) })).sort((x, y) => y.bruch - x.bruch || x.i - y.i);
  for (const { i } of reihenfolge) {
    if (rest <= 0) break;
    minuten[i]++;
    rest--;
  }
  return minuten;
}

const zumThema = (thema: string | undefined) => {
  const t = thema?.replace(/\s+/g, ' ').trim();
  return t ? `zum Thema „${t}“` : 'zum Stundenthema';
};

const mitPunkt = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`);

function materialZeile(material: readonly string[], herkunft: readonly string[] | undefined): string {
  const passt = herkunft?.length === material.length;
  const teile: Array<[string, string[]]> = [
    ['Zum Thema vorbereiten', passt ? material.filter((_, i) => herkunft![i] === 'thema') : []],
    ['Vorlage zur Methode', passt ? material.filter((_, i) => herkunft![i] === 'vorlage') : []],
    ['Bereitlegen', passt ? material.filter((_, i) => herkunft![i] !== 'thema' && herkunft![i] !== 'vorlage') : [...material]]
  ];
  return teile
    .filter(([, liste]) => liste.length)
    .map(([titel, liste]) => `${titel}: ${liste.join(', ')}`)
    .join(' · ');
}

/** Texte der Methode, solange sie zu ihren heutigen Katalogschritten gehören. */
function gueltigeTexte(schritte: readonly string[], vorlage: PhasenVorlage): SchrittText[] | undefined {
  const e = vorlage.texte;
  return e && e.schritte.length === schritte.length && e.basis === schrittBasis(schritte) ? e.schritte : undefined;
}

/** Katalogschritte, in denen die Lernenden etwas tun (für Arbeitsblätter); ohne Schritttexte alle Schritte. */
export function lernendenSchritte(durchfuehrung: readonly string[], vorlage: PhasenVorlage = {}): string[] {
  const texte = gueltigeTexte(durchfuehrung, vorlage);
  const eigene = texte ? durchfuehrung.filter((_, i) => texte[i].lernende) : [];
  return eigene.length ? eigene : [...durchfuehrung];
}

/** Gestaltet eine Phase ohne Sprachmodell aus: gleiche Eingabe, gleicher Text. */
export function gestaltePhase(
  b: Pick<Baustein, 'name' | 'kurzbeschreibung' | 'durchfuehrung' | 'kernkomponente' | 'qualitaetsrisiko' | 'material'>,
  a: PhasenAngaben,
  vorlage: PhasenVorlage = {}
): PhasenAusgestaltung {
  const schritte = b.durchfuehrung ?? [];
  const texte = gueltigeTexte(schritte, vorlage);
  const thema = zumThema(a.thema);
  // Ersatz als Funktion: Zeichen wie $& im Thema bleiben wörtlich.
  const einsetzen = (s: string) => s.replace(/\{zumThema\}/g, () => thema);
  const minuten = verteileMinuten(texte ? texte.map((t) => t.gewicht) : schritte.map(() => 1), a.dauerMin);

  const ablauf = schritte.length
    ? // Ohne Schritttexte sind die Zeitanteile unbekannt: dann keine Zeiten.
      schritte.map((s, i) => `${i + 1}. ${s.replace(/[.;]$/, '')}${texte && minuten ? ` (ca. ${minuten[i]} min)` : ''}`).join(' ')
    : b.kurzbeschreibung;
  const kern = b.kernkomponente?.[0]?.name;
  const risiko = b.qualitaetsrisiko?.[0];
  const methodProcedure = [ablauf, kern ? `Wichtig: ${mitPunkt(kern)}` : '', risiko ? `Zu vermeiden: ${mitPunkt(risiko)}` : ''].filter(Boolean).join(' ');

  const satz = (seite: 'lehrkraft' | 'lernende') => (texte ?? []).map((t) => einsetzen(t[seite])).filter(Boolean).join(' ');
  return {
    methodProcedure,
    teacherAction: satz('lehrkraft') || `Leitet „${b.name}“ ${thema} an und begleitet die Schritte der Methode.`,
    learnerAction:
      satz('lernende') ||
      (schritte.length ? `Arbeiten ${thema} nach den Schritten der Methode „${b.name}“.` : `Arbeiten ${thema} mit der Methode „${b.name}“.`),
    material: materialZeile(b.material ?? [], vorlage.materialHerkunft),
    ausSchritttexten: Boolean(texte)
  };
}

export interface GruppeOhneKi {
  /** Freitext zur Gruppe; er zählt nur, wenn keine Maßnahmen angegeben sind. */
  profile?: string;
  /** Maßnahmen der Differenzierungsmatrix, auch mit Punkten („Satzstarter (+3)“). */
  matrixMeasures?: readonly string[];
}

let massnahmenJeName: Map<string, MeasureEnrichment> | undefined;
function massnahme(name: string): MeasureEnrichment | undefined {
  massnahmenJeName ??= new Map(
    DIFF_MATRIX_MEASURES.flatMap((ober) => ober.kategorien.flatMap((k) => k.auspraegungen.map((a) => [a.name, getMeasureEnrichment(a.id, k.id)] as const)))
  );
  return massnahmenJeName.get(name);
}

/**
 * Differenzierung einer Phase für eine Gruppe ohne Sprachmodell: höchstens zwei Maßnahmen der Matrix mit ihrem
 * Umsetzungsimpuls, zuerst die zur Lernfunktion der Methode passenden. Leer, wenn die Angaben keine Maßnahme ergeben.
 */
export function differenzierungOhneKi(b: Pick<Baustein, 'lernfunktion'> | undefined, gruppe: GruppeOhneKi): string {
  let namen = (gruppe.matrixMeasures ?? []).filter((m) => typeof m === 'string').map((m) => m.replace(/\s*\([+-]?\d+\)\s*$/, '').trim()).filter(Boolean);
  if (!namen.length && gruppe.profile?.trim()) {
    const werte = detectMatrixTraitsFromText(gruppe.profile).selectedValues;
    if (Object.keys(werte).length) namen = scoreDifferentiationMatrix({ selectedValues: werte, limit: 6 }).topRecommendations.map((r) => r.name);
  }
  const passt = (n: string) => {
    const phasen = massnahme(n)?.phasen ?? [];
    return !phasen.length || (b?.lernfunktion ?? []).some((f) => phasen.includes(f));
  };
  return [...namen.filter(passt), ...namen.filter((n) => !passt(n))]
    .slice(0, 2)
    .map((n) => {
      const impuls = massnahme(n)?.umsetzungsimpuls;
      return impuls ? `${n}: ${mitPunkt(impuls)}` : mitPunkt(n);
    })
    .join(' ');
}
