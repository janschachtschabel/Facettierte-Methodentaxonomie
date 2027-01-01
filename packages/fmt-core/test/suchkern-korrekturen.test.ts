import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { NEUAUFNAHMEN } from './neuaufnahmen.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HERE, '..', '..', '..', 'data');
const D = loadFmtData(DATA);
const KORREKTUREN = (
  JSON.parse(fs.readFileSync(path.join(DATA, 'fmt4', 'uebergang', 'datenkorrekturen.json'), 'utf8')) as { korrekturen: Datenkorrektur[] }
).korrekturen;
const roh = (b: unknown) => b as Record<string, unknown>;
/** Auszug aus dem früheren data/fmt3 (Namen der Methodendateien, Ergänzungen der App). */
const AUSZUG = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures', 'fmt3', 'archiv-auszug.json'), 'utf8')) as {
  namen: Record<string, { name: string; alternativnamen: string[] }>;
  alternativnamen_ergaenzt: Record<string, string[]>;
};

interface Datenkorrektur {
  nr: number;
  methode: string;
  feld: string;
  bisher?: unknown;
  neu?: unknown;
  entfernen?: string[];
  hinzufuegen?: string[];
  anhaengen?: string;
}
const gleich = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const liste = (w: unknown): unknown[] => (Array.isArray(w) ? w : []);
/** Zustand eines Bausteins gegenüber einer Korrektur (wie `_zustand` in migration_pruefen.py der Referenz). */
function korrekturZustand(b: Record<string, unknown>, k: Datenkorrektur): 'anwendbar' | 'umgesetzt' | 'nicht anwendbar' {
  const w = b[k.feld];
  if (k.entfernen) {
    if (k.entfernen.every((x) => liste(w).includes(x))) return 'anwendbar';
    return k.entfernen.some((x) => liste(w).includes(x)) ? 'nicht anwendbar' : 'umgesetzt';
  }
  if (k.hinzufuegen) return k.hinzufuegen.every((x) => liste(w).includes(x)) ? 'umgesetzt' : 'anwendbar';
  if (k.anhaengen !== undefined) return String(w ?? '').includes(k.anhaengen.trim()) ? 'umgesetzt' : 'anwendbar';
  if (gleich(w, k.neu)) return 'umgesetzt';
  return gleich(w, k.bisher) ? 'anwendbar' : 'nicht anwendbar';
}

describe('FMT 3.0: Datenkorrekturen 1–25 (D2)', () => {
  it('sind 25 Korrekturen', () => {
    expect(KORREKTUREN.map((k) => k.nr)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
  });

  it('alle 25 sind im Bestand umgesetzt; die vier an Z1–Z3 aufgegangenen Methoden sind mit der Methode gegenstandslos', () => {
    const offen = KORREKTUREN.filter((k) => {
      if (D.weiterleitungen?.[k.methode]) return false;
      const b = D.bausteine.find((x) => x.kennung === k.methode);
      return !b || korrekturZustand(roh(b), k) !== 'umgesetzt';
    }).map((k) => k.nr);
    expect(offen).toEqual([]);
    const gegenstandslos = KORREKTUREN.filter((k) => D.weiterleitungen?.[k.methode]).map((k) => `${k.nr}:${k.methode}`);
    expect(gegenstandslos).toEqual(['1:partnerinterview', '2:partnerinterview', '6:quellenkritik-check', '19:kopfstandmethode']);
  });

  // Zusammenführungen Z1–Z3 (entschieden von Jan Schachtschabel am 2026-12-02): die behaltenen Methoden tragen zusätzlich
  // Name und Aliase der aufgegangenen als Alternativnamen; ihre 3.0-Methodendateien bleiben wie geliefert. Für sie gilt
  // daher „Baustein-Aliase ⊇ 3.0-Aliase“, für alle übrigen Gleichheit.
  // Dazu die Zusammenführung der Katalog-Dublette simulationsspiel-digital → planspiel-simulation-computer (2026-12-04).
  const BEHALTEN = new Set(['drei-schritt-interview', 'quellenkritik-faktencheck', 'reverse-brainstorming', 'planspiel-simulation-computer']);
  // Alternativnamen, die die App am 2026-12-04 ergänzt hat (Abgleich mit der Methodenliste), und neue Methoden der App.
  const ERGAENZT = AUSZUG.alternativnamen_ergaenzt;
  // Bewusst entfernt (2026-12-23): „Präsentation“ führte bei jeder Ergebnispräsentation auf das Schülerreferat.
  const ENTFERNT: Record<string, string[]> = { referat: ['Präsentation'] };
  // Übliche andere Namen aus der Lückenanalyse an WLO-Beiträgen (2027-01-01, evaluation/methodenwahl/schrittwahl/luecken/).
  const ERGAENZT_2027: Record<string, string[]> = {
    erklaervideo: ['Erklärvideo', 'Erklärfilm'],
    experiment: ['Schülerversuch'],
    'kreatives-schreiben': ['Kreatives Schreiben'],
    schnitzeljagd: ['Escape-Spiel', 'Escape Game', 'Stadtrallye', 'Rätseljagd']
  };
  const methodendatei = (k: string) => AUSZUG.namen[k];

  it('Name und Alternativnamen jedes Bausteins stimmen mit der 3.0-Methodendatei überein, ergänzt um die Alternativnamen der App (behaltene Methoden: Obermenge)', () => {
    const abweichend: string[] = [];
    for (const b of D.bausteine.filter((x) => !NEUAUFNAHMEN.has(x.kennung))) {
      const m = methodendatei(b.kennung);
      if (m.name !== b.name) abweichend.push(`${b.kennung}: name`);
      const alt = b.alternativname || [];
      const soll = [...m.alternativnamen, ...(ERGAENZT[b.kennung] ?? []), ...(ERGAENZT_2027[b.kennung] ?? [])].filter((a) => !ENTFERNT[b.kennung]?.includes(a));
      if (BEHALTEN.has(b.kennung)) {
        if (!soll.every((a) => alt.includes(a))) abweichend.push(`${b.kennung}: alternativname ⊉ 3.0 + ergänzt`);
      } else if (JSON.stringify(soll) !== JSON.stringify(alt)) abweichend.push(`${b.kennung}: alternativname`);
    }
    expect(abweichend).toEqual([]);
    expect(Object.values(ERGAENZT).flat().length).toBe(70);
  });

  it('Z1–Z3 und Simulations-Dublette: die behaltene Methode trägt Name und Aliase der aufgegangenen; kein Name führt zu zwei Methoden', () => {
    const lies = (k: string) => AUSZUG.namen[k];
    const erwartet: Record<string, string[]> = {
      'drei-schritt-interview': ['Partnerinterview', ...lies('partnerinterview').alternativnamen],
      'quellenkritik-faktencheck': [lies('quellenkritik-check').name, ...lies('quellenkritik-check').alternativnamen],
      'reverse-brainstorming': [lies('kopfstandmethode').name, 'Kopfstandmethode', ...lies('kopfstandmethode').alternativnamen],
      'planspiel-simulation-computer': [lies('simulationsspiel-digital').name, ...lies('simulationsspiel-digital').alternativnamen]
    };
    for (const [k, namen] of Object.entries(erwartet)) {
      const alt = D.bausteine.find((b) => b.kennung === k)!.alternativname;
      for (const n of namen) expect(alt, `${k}: ${n}`).toContain(n);
    }
    // Namensprüfung wie katalogpruefung.py des Pakets: ein normalisierter Name oder Alias führt zu genau einer Methode.
    const norm = (n: string) => n.toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, ' ').replace(/\s+/g, ' ').trim();
    const formen = (n: string) => {
      const f = new Set([norm(n)]);
      const ohne = norm(n.replace(/\([^)]*\)/g, ' '));
      if (ohne.length >= 6) f.add(ohne);
      for (const t of n.matchAll(/\(([^)]+)\)/g)) if (/^\p{Lu}/u.test(t[1]) && norm(t[1]).length >= 6) f.add(norm(t[1]));
      return [...f].filter(Boolean);
    };
    const idx = new Map<string, Set<string>>();
    for (const b of D.bausteine) {
      for (const n of [b.name, ...(b.alternativname || [])]) for (const f of formen(n)) idx.set(f, (idx.get(f) ?? new Set()).add(b.kennung));
    }
    expect([...idx].filter(([, v]) => v.size > 1).map(([f, v]) => `${f}: ${[...v].join(', ')}`)).toEqual([]);
  });

  it('ki-tutor hat keine Obergrenze (gruppeMax null)', () => {
    expect(D.bausteine.find((b) => b.kennung === 'ki-tutor')!.gruppeMax).toBeNull();
  });
});
