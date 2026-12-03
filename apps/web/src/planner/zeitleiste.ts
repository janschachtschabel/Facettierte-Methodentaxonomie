/**
 * Zeitleiste des Baukastens (Paket 7): welche Phasen auf der Strecke „Alle“ stehen, wie breit sie sind und wo das
 * Minutenlineal seine Marken setzt. Nur Darstellung; Ablauf und Prüfung bleiben unberührt.
 */
import type { ScenarioPhaseRow } from './scenarioModel.js';

export interface ZeitPhase {
  key: string;
  nr: string;
  name: string;
  phaseLabel: string;
  minuten: number;
  methodId: string;
  /** Weitere Zweige einer Verzweigung an derselben Stelle (Schlüssel der Zeilen). */
  zweige: string[];
  /** Eingebettete Methoden (Slots) dieser Phase. */
  eingebettet: string[];
}

export interface NebenPhase {
  key: string;
  name: string;
  art: 'wiederkehr' | 'begleit';
  beschreibung: string;
  minuten: number;
}

export interface ZeitleisteModell {
  haupt: ZeitPhase[];
  neben: NebenPhase[];
  gesamt: number;
}

const istZweig = (key: string) => /-alt-(\d+)$/.exec(key);

/** Teilt die Zeilen des Ablaufs in die Strecke „Alle“ und die Phasen außerhalb des Hauptablaufs. */
export function zeitleistenModell(rows: ScenarioPhaseRow[]): ZeitleisteModell {
  const haupt: ZeitPhase[] = [];
  const neben: NebenPhase[] = [];
  for (const r of rows) {
    if (r.key === 'wiederkehr' || r.orderLabel === '◆') {
      neben.push({ key: r.key, name: r.methodName, art: 'wiederkehr', beschreibung: r.phaseLabel, minuten: r.durationMin });
      continue;
    }
    if (r.key.startsWith('parallel-') || r.orderLabel === '═') {
      neben.push({ key: r.key, name: r.methodName, art: 'begleit', beschreibung: 'Begleitstrang neben dem Hauptablauf', minuten: r.durationMin });
      continue;
    }
    if (r.isNestedSlot) {
      const eltern = haupt.find((p) => r.key.startsWith(`${p.key}-slot-`));
      if (eltern) eltern.eingebettet.push(r.key);
      continue;
    }
    const zweig = istZweig(r.key);
    if (zweig && zweig[1] !== '0') {
      const erster = haupt.find((p) => p.key === r.key.replace(/-alt-\d+$/, '-alt-0'));
      if (erster) {
        erster.zweige.push(r.key);
        continue;
      }
    }
    haupt.push({
      key: r.key,
      nr: r.orderLabel,
      name: r.methodName,
      phaseLabel: r.phaseLabel,
      minuten: Math.max(0, r.durationMin),
      methodId: r.methodId,
      zweige: [],
      eingebettet: []
    });
  }
  return { haupt, neben, gesamt: haupt.reduce((s, p) => s + p.minuten, 0) };
}

export interface ZeitSummen {
  /** Beide Zahlen stimmen überein; dann genügt eine. */
  gleich: boolean;
  /** Summe des Hauptablaufs (Spur „Alle“, Lineal, Vorschau). */
  haupt: number;
  /** Dauer laut Prüfung (zählt Begleitstrang und Wiederkehr mit). */
  gesamt: number;
  /** Was außer dem Hauptablauf mitzählt, in Worten („Begleitstrang und Wiederkehr“); leer, wenn nichts davon da ist. */
  zusatz: string;
  /** Beschriftung: „30 min“ oder „Hauptablauf 215 min, mit Begleitstrang und Wiederkehr 253 min“. */
  text: string;
}

/**
 * Zwei Zeitsummen beschriften (die Rechnung bleibt): die Spur zeigt den Hauptablauf, die Prüfung zählt Begleitstrang und
 * Wiederkehr mit. Wo beide abweichen, sagt der Text, was gemeint ist.
 */
export function zeitSummen(modell: ZeitleisteModell, dauerMin: number): ZeitSummen {
  const haupt = modell.gesamt;
  const arten = [
    ...(modell.neben.some((n) => n.art === 'begleit') ? ['Begleitstrang'] : []),
    ...(modell.neben.some((n) => n.art === 'wiederkehr') ? ['Wiederkehr'] : [])
  ];
  const zusatz = arten.join(' und ');
  if (haupt === dauerMin) return { gleich: true, haupt, gesamt: dauerMin, zusatz, text: `${dauerMin} min` };
  return { gleich: false, haupt, gesamt: dauerMin, zusatz, text: `Hauptablauf ${haupt} min, ${zusatz ? `mit ${zusatz}` : 'insgesamt'} ${dauerMin} min` };
}

/**
 * Spalten der Strecke: Breite proportional zur Dauer (fr-Anteile), mit einer Mindestbreite, damit auch eine Phase von
 * drei Minuten lesbar bleibt. Eine Phase ohne Minuten zählt wie eine Minute.
 */
export function spaltenVorlage(minuten: number[], mindestbreite = 'var(--bk-block-min)'): string {
  return minuten.map((m) => `minmax(${mindestbreite}, ${Math.max(1, Math.round(m))}fr)`).join(' ');
}

/** Startminute jeder Phase und das Ende: die Marken des Lineals, an den Phasengrenzen ausgerichtet. */
export function linealMarken(minuten: number[]): { starts: number[]; ende: number } {
  const starts: number[] = [];
  let t = 0;
  for (const m of minuten) {
    starts.push(t);
    t += Math.max(0, m);
  }
  return { starts, ende: t };
}

/** Nächster Index für die Pfeiltasten (am Rand bleibt die Auswahl stehen). */
export function naechsterIndex(aktuell: number, taste: string, anzahl: number): number {
  if (anzahl <= 0) return -1;
  if (taste === 'ArrowRight' || taste === 'ArrowDown') return Math.min(anzahl - 1, aktuell + 1);
  if (taste === 'ArrowLeft' || taste === 'ArrowUp') return Math.max(0, aktuell - 1);
  if (taste === 'Home') return 0;
  if (taste === 'End') return anzahl - 1;
  return aktuell;
}
