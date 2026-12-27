/** Reine Funktionen des Durchlaufs für die Phasentexte (Anleitung: LIESMICH.md); getestet in apps/server/test/phasentexte.test.ts. */
import crypto from 'node:crypto';
import { vergleichsform } from '../../apps/server/src/routes/oer.js';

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
  brauchtThemenmaterial: boolean;
  /** WLO-Inhaltstypen der Materialrolle als Klartext, wichtigster zuerst. */
  inhaltstypen: string[];
}

export interface Treffer {
  id: string;
  titel: string;
  beschreibung: string | null;
  schlagworte: string[];
  inhaltstyp: string | null;
  fach: string[];
  bildungsstufe: string[];
  wwwurl: string;
  lizenz: string | null;
}

export interface Rahmen {
  thema: string;
  fach: string | null;
  stufe: string | null;
  ziele: string[];
}

const ohneAuszeichnung = (s: string) => s.replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();
const ohneAnfuehrung = (s: string) => /^[„"“»]([^„"“”»«]*)["“”«]$/.exec(s)?.[1] ?? s;

const VORSPANN = /^(?:[\p{L}-]+\s+){0,3}(?:Unterrichtsplanung|Bildungsangebot|Sitzungsplanung|Seminarplanung|Kursplanung|Stundenplanung)\b[^:]*(?::\s*|$)/iu;
const THEMENZEILE = /^[\s|>*-]*(?:\*\*)?(?:Stundenthema|Thema(?: der [\p{L}]+)?|Arbeitstitel|Titel)(?:\*\*)?\s*[:|]\s*(?:\*\*)?\s*([^\n|]+)/imu;

/** Thema einer Planung: der Titel ohne Vorspann, sonst die Themenzeile; null, wenn beides fehlt. */
export function themaAusPlanung(md: string): string | null {
  const titel = ohneAuszeichnung(/^#{1,3}\s+(.+)$/m.exec(md)?.[1] ?? '');
  const ausTitel = ohneAnfuehrung(titel.replace(VORSPANN, '').trim());
  if (ausTitel) return ausTitel;
  return ohneAnfuehrung(ohneAuszeichnung(THEMENZEILE.exec(md)?.[1] ?? '')) || null;
}

/** Die ersten höchstens drei Punkte unter einer Überschrift mit „Ziel“ oder „Kompetenz“. */
export function lernziele(md: string): string[] {
  const zeilen = md.split('\n');
  const start = zeilen.findIndex((z) => /^(?:#{1,5}\s|\*\*).*(?:ziel|kompetenz)/i.test(z));
  if (start < 0) return [];
  const ziele: string[] = [];
  for (const z of zeilen.slice(start + 1)) {
    if (/^#{1,5}\s/.test(z) || ziele.length === 3) break;
    const punkt = /^\s*(?:[-*•]|\d+[.)])\s+(.+)$/.exec(z)?.[1];
    if (punkt) ziele.push(ohneAuszeichnung(punkt).replace(/[.;,]$/, ''));
  }
  return ziele;
}

type Kriterium = { property: string; values: string[] };

/**
 * Suchen zu einem Thema; der Abruf geht nur weiter, solange zu wenig Treffer da sind. Begriffe: stärkster zuerst. Die Bildungsstufe
 * filtert hier nicht, in der Probe blieb die engste Suche damit fast immer leer; sie zählt erst bei der Auswahl.
 */
export function suchstufen(begriffe: readonly string[], fachUris: readonly string[]): Kriterium[][] {
  const [erster, zweiter] = begriffe;
  if (!erster) return [];
  const wort = (w: string): Kriterium => ({ property: 'ngsearchword', values: [w] });
  const fach: Kriterium[] = fachUris.length ? [{ property: 'virtual:taxonid', values: [...fachUris] }] : [];
  const stufen = [[wort(erster), ...fach]];
  if (zweiter) {
    stufen.unshift([wort(`${erster} ${zweiter}`)]);
    if (fach.length) stufen.push([wort(zweiter), ...fach]);
  }
  if (fach.length) stufen.push([wort(erster)]);
  return stufen;
}

const LANGE_PHASE_MIN = 20;
/** Stufen, deren Material auch passt; andere Angaben bei WLO („Schule“, „Fortbildung“) sagen nichts Genaues und zählen wie keine. */
const NACHBARSTUFEN: Record<string, string[]> = {
  Elementarbereich: ['Primarstufe'],
  Primarstufe: ['Elementarbereich'],
  'Sekundarstufe I': ['Sekundarstufe II'],
  'Sekundarstufe II': ['Sekundarstufe I', 'Hochschule'],
  'Berufliche Bildung': ['Sekundarstufe II', 'Erwachsenenbildung'],
  Hochschule: ['Sekundarstufe II'],
  Erwachsenenbildung: ['Sekundarstufe I', 'Sekundarstufe II', 'Berufliche Bildung']
};
const HAUPTWORT = /\p{Lu}[\p{L}-]{3,}/gu;

/**
 * Wie gut ein Treffer zum Thema passt; 0 heißt nicht belegt. Ein einzelnes Wort ist oft mehrdeutig („Aufklärung“ in Medizin und
 * Literatur). Deshalb müssen zwei verschiedene Themenwörter vorkommen, oder der stärkste Begriff steht in Titel oder
 * Schlagwörtern und das Fach stimmt.
 */
export function themenbezug(t: Treffer, r: Pick<Rahmen, 'thema' | 'fach'>, begriffe: readonly string[]): number {
  const vorn = vergleichsform([t.titel, ...t.schlagworte].join(' '));
  const alles = `${vorn} ${vergleichsform(t.beschreibung ?? '')}`;
  // Kurze Wörter zählen nur am Wortanfang („Note“ nicht in „Fußnote“).
  const steht = (w: string, text: string) => ` ${text}`.includes(w.length <= 5 ? ` ${w}` : w);
  const woerter = new Set([...begriffe, ...(r.thema.match(HAUPTWORT) ?? [])].map((w) => vergleichsform(w).trim()).filter(Boolean));
  const belegt = [...woerter].filter((w) => steht(w, alles));
  const imFach = !!r.fach && t.fach.some((f) => vergleichsform(f).trim() === vergleichsform(r.fach!).trim());
  const stark = vergleichsform(begriffe[0] ?? '').trim();
  const reicht = belegt.length >= 2 ? belegt.some((w) => steht(w, vorn)) : imFach && !!stark && steht(stark, vorn);
  return reicht ? belegt.length + belegt.filter((w) => steht(w, vorn)).length + (imFach ? 1 : 0) : 0;
}

/** 1 für die eigene Stufe, 0 für Nachbarstufen oder ohne Angabe, null für ausdrücklich andere Stufen. */
function stufenwert(t: Treffer, bereich: string): number | null {
  const genannt = t.bildungsstufe.filter((s) => s in NACHBARSTUFEN);
  if (genannt.includes(bereich)) return 1;
  return !genannt.length || genannt.some((s) => NACHBARSTUFEN[bereich]?.includes(s)) ? 0 : null;
}

/**
 * Vorläufige Auswahl, bis die App eine eigene Funktion dafür hat: Phasen ohne Bedarf an Themenmaterial bleiben leer, jeder Treffer
 * kommt einmal vor. Mehr Themenbezug, die eigene Bildungsstufe und eine Beschreibung gehen vor, ausdrücklich andere Stufen
 * entfallen. In der Regel ein Material; zwei nur in langen Phasen, wenn beide zur Materialart der Methode passen.
 */
export function materialJePhase(r: Pick<Rahmen, 'thema' | 'fach'> & { bereich: string }, phasen: readonly Phase[], treffer: readonly Treffer[], begriffe: readonly string[]): Treffer[][] {
  const zumThema = treffer
    .map((t) => ({ t, bezug: themenbezug(t, r, begriffe), stufe: stufenwert(t, r.bereich) }))
    .filter((x) => x.bezug > 0 && x.stufe !== null)
    .map((x) => ({ t: x.t, wert: x.bezug + x.stufe! + (x.t.beschreibung ? 1 : 0) }))
    .sort((a, b) => b.wert - a.wert)
    .map((x) => x.t);
  const vergeben = new Set<string>();
  return phasen.map((p) => {
    if (!p.brauchtThemenmaterial) return [];
    const frei = zumThema.filter((t) => !vergeben.has(t.wwwurl));
    const passend = frei.filter((t) => t.inhaltstyp != null && p.inhaltstypen.includes(t.inhaltstyp));
    const wahl = p.dauerMin >= LANGE_PHASE_MIN && passend.length >= 2 ? passend.slice(0, 2) : [passend[0] ?? frei[0]].filter(Boolean);
    for (const t of wahl) vergeben.add(t.wwwurl);
    return wahl;
  });
}

const mitPunkt = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`);

/** Eingabe des Modells zu einer Phase (Index in phasen). */
export function eingabeText(r: Rahmen, phasen: readonly Phase[], i: number, material: readonly Treffer[]): string {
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
    ['Material', material.map((m) => `${m.titel}${m.inhaltstyp ? ` (${m.inhaltstyp})` : ''}${m.beschreibung ? `: ${m.beschreibung}` : ''}`).join(' | ') || 'keines'],
    ['Davor', nachbar(phasen[i - 1])],
    ['Danach', nachbar(phasen[i + 1])]
  ];
  return zeilen.filter(([, w]) => w).map(([k, w]) => `${k}: ${w}`).join('\n');
}

export type Teil = 'training' | 'auswahl' | 'test';

/** Teil des Versuchs nach dem stärksten Themenbegriff: Abläufe zum selben Thema landen immer im selben Teil (90/5/5). */
export function teilNachThema(begriff: string): Teil {
  const zahl = parseInt(crypto.createHash('sha1').update(vergleichsform(begriff).trim()).digest('hex').slice(0, 8), 16) % 100;
  return zahl < 90 ? 'training' : zahl < 95 ? 'auswahl' : 'test';
}

/** Etwa jede fünfzehnte Methode bleibt dem Training des Versuchs fern und prüft, ob das Modell mit neuen Methoden umgehen kann. */
export function zurueckgehalteneMethode(kennung: string): boolean {
  return parseInt(crypto.createHash('sha1').update(`methode:${kennung}`).digest('hex').slice(0, 8), 16) % 15 === 0;
}

export interface Zeile {
  id: string;
  fall: string;
  teil: Teil;
  bereich: string;
  methode: string;
  material: unknown[];
}

/**
 * Stichprobe für die Zieltexte: je Teil die gewünschte Zahl, gleich viele je Bildungsbereich, davon möglichst der Anteil
 * `mitMaterial` mit Material, höchstens zwei Phasen je Ablauf und höchstens `jeMethode` je Methode. Was an Phasen mit Material
 * fehlt, füllen Phasen ohne auf. Reihenfolge: Prüfsumme der Kennung, also zufällig und wiederholbar.
 */
export function stichprobe<T extends Zeile>(zeilen: readonly T[], anzahl: Record<Teil, number>, mitMaterial: number, jeMethode: number): T[] {
  const rang = (z: T) => crypto.createHash('sha1').update(z.id).digest('hex');
  const gemischt = zeilen.map((z) => ({ z, r: rang(z) })).sort((a, b) => (a.r < b.r ? -1 : 1)).map((x) => x.z);
  const bereiche = [...new Set(zeilen.map((z) => z.bereich))].sort();
  const jeFall = new Map<string, number>();
  const methoden = new Map<string, number>();
  const wahl = new Set<T>();
  const nimm = (teil: Teil, bereich: string, mit: boolean | null, n: number) => {
    let fehlt = n;
    for (const z of gemischt) {
      if (fehlt <= 0) break;
      if (z.teil !== teil || z.bereich !== bereich || (mit !== null && z.material.length > 0 !== mit) || wahl.has(z)) continue;
      if ((jeFall.get(z.fall) ?? 0) >= 2 || (methoden.get(z.methode) ?? 0) >= jeMethode) continue;
      wahl.add(z);
      jeFall.set(z.fall, (jeFall.get(z.fall) ?? 0) + 1);
      methoden.set(z.methode, (methoden.get(z.methode) ?? 0) + 1);
      fehlt--;
    }
    return n - Math.max(0, fehlt);
  };
  for (const teil of Object.keys(anzahl) as Teil[]) {
    bereiche.forEach((b, i) => {
      const n = Math.floor(anzahl[teil] / bereiche.length) + (i < anzahl[teil] % bereiche.length ? 1 : 0);
      const mit = nimm(teil, b, true, Math.round(n * mitMaterial));
      const ohne = nimm(teil, b, false, n - mit);
      nimm(teil, b, null, n - mit - ohne);
    });
  }
  return [...wahl];
}
