/**
 * Realer Testsatz aus WLO-Unterrichtsplänen (Jan, 2026-12-11). Ergänzt den synthetischen 300er-Satz.
 * Je Fall: Eingabe (aus dem Lehrkraftplan gelesen) und Referenzablauf der Lehrkraft. Volltexte liegen nicht im Repo.
 * Der Prüfsatz zählt an den Antworten von POST /api/v1/plan die Erkennung von Stufe, Fachbereich und Zeit,
 * leere Pläne und Zeitdeckung sowie, wie oft eine Methode des Lehrkraftplans (soweit im Katalog) im App-Plan steht.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface PhaseReal {
  name: string | null;
  minuten: number | null;
  sozialform: string | null;
  methode: string | null;
  lernhandlung?: string | null;
  material?: string | null;
  kennung?: string | null; // Abgleich der Methode mit dem Katalog, falls vorhanden
}
export interface FallReal {
  wlo_id: string;
  titel: string;
  anbieter?: string | null;
  lizenz?: string | null;
  url?: string | null;
  verlaufsplan: boolean;
  stunde?: string | null;
  eingabe: {
    fach: string | null;
    stufe: string | null;
    klasse?: string | null;
    dauer_min: number | null;
    thema: string | null;
    ziele: string[];
    vorwissen?: string | null;
    lerngruppe?: string | null;
    ausstattung?: string[] | null;
    besonderheiten?: string | null;
  };
  referenz: { phasen: PhaseReal[]; summe_min: number | null; zeit_im_text: boolean };
  merkmale?: Record<string, unknown>;
  unsicher?: string[];
}

const HIER = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HIER, '..', '..', '..', '..');

export function ladeFaelleReal(): FallReal[] {
  const datei = path.join(HIER, 'faelle.json');
  if (!fs.existsSync(datei)) return [];
  const roh = JSON.parse(fs.readFileSync(datei, 'utf8')) as FallReal[] | { faelle: FallReal[] };
  return (Array.isArray(roh) ? roh : roh.faelle).filter((f) => f.verlaufsplan);
}

/** Eingabe so, wie eine Lehrkraft sie in den Baukasten tippen würde: Fach, Klasse, Dauer, Thema, Ziele, Vorwissen. */
export function eingabeText(f: FallReal): string {
  const e = f.eingabe;
  const teile: string[] = [];
  const kopf = [e.fach, e.klasse ? `Klasse ${e.klasse}` : null, e.dauer_min ? `${e.dauer_min} Minuten` : null].filter(Boolean);
  if (kopf.length) teile.push(kopf.join(', ') + '.');
  if (e.thema) teile.push(`Thema: ${e.thema}.`);
  if (e.ziele?.length) teile.push(`Die Lernenden sollen ${e.ziele.join('; ')}.`);
  if (e.vorwissen) teile.push(`Vorwissen: ${e.vorwissen}.`);
  if (e.lerngruppe) teile.push(`Lerngruppe: ${e.lerngruppe}.`);
  if (e.ausstattung?.length) teile.push(`Ausstattung: ${e.ausstattung.join(', ')}.`);
  if (e.besonderheiten) teile.push(e.besonderheiten);
  return teile.join(' ');
}

/** Fachbereich je WLO-Fachname (Label aus data/crosswalk/oeh-faecher.json, Alternativnamen eingeschlossen). */
export function fachbereichNachName(): Map<string, string> {
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'crosswalk', 'oeh-faecher.json'), 'utf8')) as {
    schulfaecher: Array<{ label: string; fachbereich?: string; alt?: string[] }>;
  };
  const m = new Map<string, string>();
  for (const s of d.schulfaecher) {
    if (!s.fachbereich) continue;
    for (const n of [s.label, ...(s.alt || [])]) m.set(n.toLowerCase(), s.fachbereich);
  }
  return m;
}

type Zaehler = { ok: number; n: number };
export interface ErgebnisReal {
  faelle: number;
  stufe: Zaehler;
  fachbereich: Zaehler;
  zeit: Zaehler;
  leer: number;
  zeitgedeckt: Zaehler;
  methodeImKatalog: { referenz: number; imKatalog: number; imAppPlan: number };
  phasen: { referenzMittel: number; appMittel: number };
  fehler: Record<string, string[]>;
}

export type PlanAntwort = {
  fach?: string;
  fachErkannt?: { fachbereich?: string };
  erkannteKriterien?: { bildungsstufe?: string; zeitMin?: number; fachbereich?: string };
  pruefung?: { dauerMin?: number };
  methodenDetails?: Array<{ kennung: string; dauerMinGeplant?: number; phase?: string }>;
};

export function pruefeReal(faelle: FallReal[], plaene: PlanAntwort[]): ErgebnisReal {
  const fb = fachbereichNachName();
  const z = (): Zaehler => ({ ok: 0, n: 0 });
  const e: ErgebnisReal = {
    faelle: faelle.length, stufe: z(), fachbereich: z(), zeit: z(), leer: 0, zeitgedeckt: z(),
    methodeImKatalog: { referenz: 0, imKatalog: 0, imAppPlan: 0 }, phasen: { referenzMittel: 0, appMittel: 0 }, fehler: {}
  };
  const fehl = (art: string, id: string) => (e.fehler[art] ||= []).push(id);
  const zaehle = (c: Zaehler, ok: boolean, art: string, id: string) => {
    c.n++;
    if (ok) c.ok++;
    else fehl(art, id);
  };
  let refPh = 0;
  let appPh = 0;
  faelle.forEach((f, i) => {
    const p = plaene[i] || {};
    const k = p.erkannteKriterien || {};
    const ms = (p.methodenDetails || []).map((m) => m.kennung);
    if (f.eingabe.stufe && f.eingabe.stufe !== 'foerder') zaehle(e.stufe, k.bildungsstufe === f.eingabe.stufe, 'stufe', f.wlo_id);
    const soll = f.eingabe.fach ? fb.get(f.eingabe.fach.toLowerCase()) : undefined;
    if (soll) zaehle(e.fachbereich, (k.fachbereich || p.fachErkannt?.fachbereich) === soll, 'fachbereich', f.wlo_id);
    if (f.eingabe.dauer_min) {
      zaehle(e.zeit, k.zeitMin === f.eingabe.dauer_min, 'zeit', f.wlo_id);
      zaehle(e.zeitgedeckt, (p.pruefung?.dauerMin || 0) === f.eingabe.dauer_min, 'zeitgedeckt', f.wlo_id);
    }
    if (!ms.length) {
      e.leer++;
      fehl('leer', f.wlo_id);
    }
    refPh += f.referenz.phasen.length;
    appPh += ms.length;
    for (const ph of f.referenz.phasen) {
      if (!ph.methode) continue;
      e.methodeImKatalog.referenz++;
      if (ph.kennung) {
        e.methodeImKatalog.imKatalog++;
        if (ms.includes(ph.kennung)) e.methodeImKatalog.imAppPlan++;
      }
    }
  });
  const n = faelle.length || 1;
  e.phasen = { referenzMittel: Math.round((refPh / n) * 10) / 10, appMittel: Math.round((appPh / n) * 10) / 10 };
  return e;
}
