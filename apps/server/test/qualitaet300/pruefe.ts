/**
 * Prüfsatz zum Test mit 300 Freitext-Szenarien (Jan, 2026-12-05). Zählt an den Antworten von POST /api/v1/plan:
 * - Erkennung von Stufe, Fach oder Fachbereich und Zeit gegen die Erwartung des Szenarios,
 * - Fehlbesetzungen laut Gutachten, die im neuen Plan desselben Falls noch stehen,
 * - Aufgabenprüfungen nach den Tags (Experiment, Sprechen, Sicherheit, ohne Schrift),
 * - Verstöße gegen die Stufeneignung der Daten (ungeeignetBeiStufe).
 * Neue Methoden in einem Plan beurteilt der Prüfsatz nicht.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface Fall300 {
  id: number;
  text: string;
  stufe?: string | null;
  fach?: string | null;
  zeit?: number | null;
  tags: string[];
  gutachten: { note: number; tags: string[]; fehlbesetzt: string[] };
}

export function ladeFaelle300(): Fall300[] {
  const datei = path.join(path.dirname(fileURLToPath(import.meta.url)), 'faelle.json');
  return (JSON.parse(fs.readFileSync(datei, 'utf8')) as { faelle: Fall300[] }).faelle;
}

/** Stufen der Szenarien in den Codes der App; Förderschule ist keine Stufe (Jan, 2026-11-25). */
const STUFE: Record<string, string | null> = {
  primar: 'primar',
  sek1: 'sek1',
  sek2: 'sek2',
  hochschule: 'hochschule',
  beruf: 'berufsbildung',
  erwachsene: 'erwachsenenbildung',
  foerder: null
};

/** Methoden, an denen ein Experiment der Lernenden erkennbar ist. */
export const EXPERIMENT = new Set([
  'experiment', 'freihandexperiment', 'heimexperiment', 'modellexperiment', 'versuchsplanung', 'black-box-experiment',
  'digitale-messwerterfassung', 'messreihe-auswertung', 'laborfuehrerschein', 'versuchsprotokoll', 'egg-race',
  'entdeckendes-lernen', 'lernwerkstatt'
]);
/** Methoden, in denen die Lernenden sprechen üben. */
export const SPRECHEN = new Set([
  'rollenspiel', 'stegreiftheater', 'kugellager', 'szenische-interpretation', 'forumtheater', 'gerichtssimulation',
  'drei-schritt-interview', 'cocktail-party', 'switch-rollentausch', 'chorsprechen', 'zickzack-dialog', 'tandem-lernen',
  'elevator-pitch', 'simulation-globale', 'fall-simulation-osce'
]);

type Zaehler = { ok: number; n: number };
export interface Ergebnis300 {
  stufe: Zaehler;
  fach: Zaehler;
  zeit: Zaehler;
  fehlbesetzt: { bleiben: number; gesamt: number };
  experiment: Zaehler;
  sprechen: Zaehler;
  sicherheit: Zaehler;
  ohneSchrift: Zaehler;
  stufenverstoesse: number;
  faelle: Record<string, number[]>;
}

type Plan = {
  fach?: string;
  modus?: string;
  erkannteKriterien?: Record<string, unknown>;
  methodenDetails?: Array<{ kennung: string }>;
  regelmeldungen?: Array<{ regel: string }>;
};

export function pruefe300(faelle: Fall300[], plaene: Plan[], ungeeignet: Map<string, string[]>): Ergebnis300 {
  const z = (): Zaehler => ({ ok: 0, n: 0 });
  const e: Ergebnis300 = {
    stufe: z(), fach: z(), zeit: z(), fehlbesetzt: { bleiben: 0, gesamt: 0 },
    experiment: z(), sprechen: z(), sicherheit: z(), ohneSchrift: z(), stufenverstoesse: 0, faelle: {}
  };
  const fehl = (art: string, id: number) => (e.faelle[art] ||= []).push(id);
  const zaehle = (c: Zaehler, ok: boolean, art: string, id: number) => {
    c.n++;
    if (ok) c.ok++;
    else fehl(art, id);
  };
  faelle.forEach((f, i) => {
    const p = plaene[i] || {};
    const k = p.erkannteKriterien || {};
    const ms = (p.methodenDetails || []).map((m) => m.kennung);
    const tags = new Set(f.tags);
    const stufe = f.stufe ? STUFE[f.stufe] : null;
    if (stufe) zaehle(e.stufe, k.bildungsstufe === stufe, 'stufe', f.id);
    if (f.fach) zaehle(e.fach, Boolean(p.fach || k.fachbereich), 'fach', f.id);
    if (f.zeit) zaehle(e.zeit, k.zeitMin === f.zeit, 'zeit', f.id);
    e.fehlbesetzt.gesamt += f.gutachten.fehlbesetzt.length;
    const bleiben = f.gutachten.fehlbesetzt.filter((m) => ms.includes(m));
    e.fehlbesetzt.bleiben += bleiben.length;
    if (bleiben.length) fehl('fehlbesetzt', f.id);
    if (tags.has('experiment')) zaehle(e.experiment, ms.some((m) => EXPERIMENT.has(m)), 'experiment', f.id);
    if (tags.has('rollenspiel') || tags.has('sprechen') || tags.has('kommunikation'))
      zaehle(e.sprechen, ms.some((m) => SPRECHEN.has(m)), 'sprechen', f.id);
    if (tags.has('sicherheit') || tags.has('labor'))
      zaehle(e.sicherheit, (p.regelmeldungen || []).some((m) => m.regel === 'sicherheitshinweis'), 'sicherheit', f.id);
    if (tags.has('ohne-schrift') || tags.has('nicht-leser')) zaehle(e.ohneSchrift, Boolean(k.ohneSchrift), 'ohneSchrift', f.id);
    const lv = typeof k.bildungsstufe === 'string' ? k.bildungsstufe : '';
    const verstoss = ms.filter((m) => lv && (ungeeignet.get(m) || []).includes(lv));
    e.stufenverstoesse += verstoss.length;
    if (verstoss.length) fehl('stufenverstoss', f.id);
  });
  return e;
}
