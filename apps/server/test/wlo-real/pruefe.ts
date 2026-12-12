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
  kennung?: string | null; // Abgleich der Methode mit dem Katalog: Treffer
  aehnlich?: string | null; // ähnliche Katalogmethode (scripts/wlo-testsatz/kennungen.py)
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

/** Methoden je Fall, die das blinde Gutachten (2026-12-11) im App-Plan unpassend nannte (Kennungen). */
export function ladeGutachtenReal(): Record<string, string[]> {
  const datei = path.join(HIER, 'gutachten.json');
  if (!fs.existsSync(datei)) return {};
  return (JSON.parse(fs.readFileSync(datei, 'utf8')) as { fehlbesetzt: Record<string, string[]> }).fehlbesetzt;
}

export function ladeFaelleReal(name = 'faelle.json'): FallReal[] {
  const datei = path.isAbsolute(name) ? name : path.join(HIER, name);
  if (!fs.existsSync(datei)) return [];
  const roh = JSON.parse(fs.readFileSync(datei, 'utf8')) as FallReal[] | { faelle: FallReal[] };
  return (Array.isArray(roh) ? roh : roh.faelle).filter((f) => f.verlaufsplan);
}

/** Zeitklasse eines Falls: kern = Dauer und alle Phasenminuten im Text; dauer_aus_summe = keine Dauer genannt, aber alle
 * Phasenminuten; nur_dauer = Dauer ohne vollständige Phasenminuten; ohne = keine Zeit; reihe = Ablauf einer ganzen Reihe. */
export type Zeitklasse = 'kern' | 'dauer_aus_summe' | 'nur_dauer' | 'ohne' | 'reihe';
export function zeitklasse(f: FallReal): Zeitklasse {
  const st = (f.stunde || '').toLowerCase();
  if (/gesamte einheit|gesamtablauf|block von|ablauf der gesamten/.test(st)) return 'reihe';
  const alle = f.referenz.phasen.length > 0 && f.referenz.phasen.every((p) => (p.minuten || 0) > 0);
  const d = f.eingabe.dauer_min;
  if (d && d <= 135 && alle) return 'kern';
  if (!d && alle && f.referenz.summe_min && f.referenz.summe_min <= 135) return 'dauer_aus_summe';
  if (d && d <= 135) return 'nur_dauer';
  return 'ohne';
}

/** Dauer, die die Eingabe nennt: genannte Stundendauer, sonst Summe der Phasenminuten (dauer_aus_summe). */
export function eingabeDauer(f: FallReal): number | null {
  const k = zeitklasse(f);
  if (k === 'kern' || k === 'nur_dauer') return f.eingabe.dauer_min;
  if (k === 'dauer_aus_summe') return f.referenz.summe_min;
  return null;
}

const STUFENNAME: Record<string, string> = {
  primar: 'Grundschule', sek1: 'Sekundarstufe I', sek2: 'Sekundarstufe II', berufsbildung: 'Berufsschule',
  hochschule: 'Hochschule', erwachsenenbildung: 'Erwachsenenbildung', foerder: 'Förderschule'
};

/** Eingabe so, wie eine Lehrkraft sie in den Baukasten tippen würde: Fach, Klasse, Dauer, Thema, Ziele, Vorwissen. */
export function eingabeText(f: FallReal): string {
  const e = f.eingabe;
  const teile: string[] = [];
  const stufe = e.stufe ? STUFENNAME[e.stufe] : null;
  const kopf = [e.fach, e.klasse ? `Klasse ${e.klasse}` : stufe, eingabeDauer(f) ? `${eingabeDauer(f)} Minuten` : null].filter(Boolean);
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
  methodeImKatalog: { referenz: number; imKatalog: number; imAppPlan: number; aehnlich: number; aehnlichImAppPlan: number };
  phasen: { referenzMittel: number; appMittel: number };
  zeitklassen: Record<string, number>;
  fehlbesetzt: { gesamt: number; bleiben: number };
  haeufigste: Array<[string, number]>;
  fehler: Record<string, string[]>;
}

export type PlanAntwort = {
  fach?: string;
  fachErkannt?: { fachbereich?: string };
  erkannteKriterien?: { bildungsstufe?: string; zeitMin?: number; fachbereich?: string };
  pruefung?: { dauerMin?: number };
  methodenDetails?: Array<{ kennung: string; dauerMinGeplant?: number; phase?: string }>;
};

export function pruefeReal(faelle: FallReal[], plaene: PlanAntwort[], gutachten: Record<string, string[]> = ladeGutachtenReal()): ErgebnisReal {
  const fb = fachbereichNachName();
  const z = (): Zaehler => ({ ok: 0, n: 0 });
  const e: ErgebnisReal = {
    faelle: faelle.length, stufe: z(), fachbereich: z(), zeit: z(), leer: 0, zeitgedeckt: z(),
    methodeImKatalog: { referenz: 0, imKatalog: 0, imAppPlan: 0, aehnlich: 0, aehnlichImAppPlan: 0 }, phasen: { referenzMittel: 0, appMittel: 0 }, zeitklassen: {}, fehlbesetzt: { gesamt: 0, bleiben: 0 }, haeufigste: [], fehler: {}
  };
  const fehl = (art: string, id: string) => (e.fehler[art] ||= []).push(id);
  const zaehle = (c: Zaehler, ok: boolean, art: string, id: string) => {
    c.n++;
    if (ok) c.ok++;
    else fehl(art, id);
  };
  const haeufig = new Map<string, number>();
  let refPh = 0;
  let appPh = 0;
  faelle.forEach((f, i) => {
    const p = plaene[i] || {};
    const k = p.erkannteKriterien || {};
    const ms = (p.methodenDetails || []).map((m) => m.kennung);
    if (f.eingabe.stufe && f.eingabe.stufe !== 'foerder') zaehle(e.stufe, k.bildungsstufe === f.eingabe.stufe, 'stufe', f.wlo_id);
    const soll = f.eingabe.fach ? fb.get(f.eingabe.fach.toLowerCase()) : undefined;
    if (soll) zaehle(e.fachbereich, (k.fachbereich || p.fachErkannt?.fachbereich) === soll, 'fachbereich', f.wlo_id);
    const dauer = eingabeDauer(f);
    if (dauer) {
      zaehle(e.zeit, k.zeitMin === dauer, 'zeit', f.wlo_id);
      zaehle(e.zeitgedeckt, (p.pruefung?.dauerMin || 0) === dauer, 'zeitgedeckt', f.wlo_id);
    }
    e.zeitklassen[zeitklasse(f)] = (e.zeitklassen[zeitklasse(f)] || 0) + 1;
    const gutachtenFall = gutachten[f.wlo_id] || [];
    e.fehlbesetzt.gesamt += gutachtenFall.length;
    const bleiben = gutachtenFall.filter((k) => ms.includes(k));
    e.fehlbesetzt.bleiben += bleiben.length;
    if (bleiben.length) fehl('fehlbesetzt', f.wlo_id);
    for (const k of new Set(ms)) haeufig.set(k, (haeufig.get(k) || 0) + 1);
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
      } else if (ph.aehnlich) {
        e.methodeImKatalog.aehnlich++;
        if (ms.includes(ph.aehnlich)) e.methodeImKatalog.aehnlichImAppPlan++;
      }
    }
  });
  e.haeufigste = [...haeufig.entries()].sort((x, y) => y[1] - x[1]).slice(0, 10);
  const n = faelle.length || 1;
  e.phasen = { referenzMittel: Math.round((refPh / n) * 10) / 10, appMittel: Math.round((appPh / n) * 10) / 10 };
  return e;
}
