/** Reine Funktionen des Durchlaufs für die Phasentexte (Anleitung: LIESMICH.md); getestet in apps/server/test/phasentexte.test.ts. */
import crypto from 'node:crypto';
import { vergleichsform } from '@fmt/core';

/** Code der Bildungsstufe je Bereich der synthetischen Abläufe; der Elementarbereich hat in der App keinen. */
export const STUFE_JE_BEREICH: Record<string, string> = {
  Primarstufe: 'primar', 'Sekundarstufe I': 'sek1', 'Sekundarstufe II': 'sek2', 'Berufliche Bildung': 'berufsbildung', Hochschule: 'hochschule', Erwachsenenbildung: 'erwachsenenbildung'
};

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
 * filtert hier nicht, in der Probe blieb die engste Suche damit fast immer leer; sie zählt erst bei der Auswahl (waehlePhasenmaterial).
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

const mitPunkt = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`);

/** Titel und Beschreibungen aus WLO ohne Links, Schlagwortmarken („#animation“) und Bildzeichen: Werbung gehört in keinen Phasentext. */
export const ohneWerbung = (s: string) => s.replace(/https?:\/\/\S+/g, '').replace(/#\p{L}[\p{L}\p{N}_]*/gu, '').replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u200D\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();

const materialzeile = (material: readonly Material[]) =>
  material.map((m) => `${ohneWerbung(m.titel)}${m.inhaltstyp ? ` (${m.inhaltstyp})` : ''}${m.beschreibung ? `: ${ohneWerbung(m.beschreibung)}` : ''}`).join(' | ') || 'keines';

/** Fertige Eingabe mit neu geschriebener Materialzeile, etwa ohne ein Material, das der Zieltext nicht nutzt. */
export const mitMaterialzeile = (eingabe: string, material: readonly Material[]) =>
  eingabe.replace(/(^|\n)Material: [\s\S]*?(?=\n(?:Davor|Danach): |$)/, (_, davor) => `${davor}Material: ${materialzeile(material)}`);

/** Eingabe des Modells zu einer Phase (Index in phasen). */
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
