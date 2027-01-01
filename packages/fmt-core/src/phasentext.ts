/**
 * Eingabe des kleinen Phasentext-Modells (Hugging Face JanSchachtschabel/fmt-phasentext-mt5-small-de). Training
 * (scripts/phasentexte) und App bauen sie mit denselben Funktionen; ein abweichendes Format verschlechtert die Texte.
 */

/** Eine Phase, wie das Modell sie sieht. */
export interface Phase {
  nr: number;
  von: number;
  phase: string;
  dauerMin: number;
  sozialform: string[];
  kennung: string;
  methode: string;
  kurz: string;
  schritte: string[];
  /** Sofort-Ausarbeitung der App (gestaltePhase). */
  lehrkraft: string;
  lernende: string;
}

/** Was die Eingabe von einem Material nennt. */
export interface Material {
  titel: string;
  inhaltstyp: string | null;
  beschreibung: string | null;
}

export interface Rahmen {
  thema: string;
  fach: string | null;
  stufe: string | null;
  ziele: string[];
}

/** Präfix vor jeder Eingabe, wie im Training (training.py, PRAEFIX). */
export const PHASENTEXT_PRAEFIX = 'phasentext: ';

/** Code der Bildungsstufe je Bereich der synthetischen Abläufe (Zeile „Stufe“ im Training). */
export const STUFE_JE_BEREICH: Record<string, string> = {
  Elementarbereich: 'elementar', Primarstufe: 'primar', 'Sekundarstufe I': 'sek1', 'Sekundarstufe II': 'sek2', 'Berufliche Bildung': 'berufsbildung', Hochschule: 'hochschule', Erwachsenenbildung: 'erwachsenenbildung'
};
const BEREICH_JE_STUFE = Object.fromEntries(Object.entries(STUFE_JE_BEREICH).map(([b, s]) => [s, b]));

/** Bildungsstufe für die Zeile „Stufe“: ein Code der App wird zum Namen des Bereichs, andere Angaben bleiben. */
export function stufeFuerPhasentext(stufe: string | null | undefined): string | null {
  const s = stufe?.trim();
  if (!s) return null;
  return BEREICH_JE_STUFE[s] ?? s;
}

const mitPunkt = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`);

/** Titel und Beschreibungen aus WLO ohne Links, Schlagwortmarken („#animation“) und Bildzeichen: Werbung gehört in keinen Phasentext. */
export const ohneWerbung = (s: string) => s.replace(/https?:\/\/\S+/g, '').replace(/#\p{L}[\p{L}\p{N}_]*/gu, '').replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u200D\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();

const materialzeile = (material: readonly Material[]) =>
  material.map((m) => `${ohneWerbung(m.titel)}${m.inhaltstyp ? ` (${m.inhaltstyp})` : ''}${m.beschreibung ? `: ${ohneWerbung(m.beschreibung)}` : ''}`).join(' | ') || 'keines';

/** Fertige Eingabe mit neu geschriebener Materialzeile, etwa ohne ein Material, das der Zieltext nicht nutzt. */
export const mitMaterialzeile = (eingabe: string, material: readonly Material[]) =>
  eingabe.replace(/(^|\n)Material: [\s\S]*?(?=\n(?:Davor|Danach): |$)/, (_, davor) => `${davor}Material: ${materialzeile(material)}`);

/** Eingabe des Modells zu einer Phase (Index in phasen), eine Angabe je Zeile. */
export function eingabeText(r: Rahmen, phasen: readonly Phase[], i: number, material: readonly Material[]): string {
  const p = phasen[i];
  const nachbar = (n: Phase | undefined) => (n ? `${n.phase} mit ${n.methode}. ${n.kurz}` : null);
  const zeilen: Array<[string, string | null]> = [
    ['Thema', r.thema],
    ['Fach', r.fach],
    ['Stufe', r.stufe],
    ['Ziele', r.ziele.join('; ') || null],
    [`Phase ${p.nr} von ${p.von}`, [p.phase, `${p.dauerMin} Minuten`, p.sozialform.join(', ')].filter(Boolean).join(', ')],
    ['Methode', `${mitPunkt(p.methode)} ${p.kurz}`.trim()],
    ['Schritte', p.schritte.map((s, k) => `${k + 1}. ${s}`).join(' ') || null],
    ['Lehrkraft', p.lehrkraft],
    ['Lernende', p.lernende],
    ['Material', materialzeile(material)],
    ['Davor', nachbar(phasen[i - 1])],
    ['Danach', nachbar(phasen[i + 1])]
  ];
  return zeilen.filter(([, w]) => w).map(([k, w]) => `${k}: ${w}`).join('\n');
}

/** Text, den der Tokenizer bekommt: Präfix und Zeilen mit „ | “, weil T5 Zeilenumbrüche zu Leerzeichen macht. */
export const phasentextQuelle = (eingabe: string) => PHASENTEXT_PRAEFIX + eingabe.split('\n').join(' | ');
