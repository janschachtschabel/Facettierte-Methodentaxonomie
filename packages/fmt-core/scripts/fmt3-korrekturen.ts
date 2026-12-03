/**
 * Übernimmt die Datenkorrekturen 1–25 aus data/fmt3/katalog/datenkorrekturen_3.0.json nach data/bausteine/ (D2).
 *
 * Die Anwendung folgt genau `werkzeuge/migration_pruefen.py` des Entwicklerpakets (`_zustand`, `_nachher`):
 * - `neu`: Feld ersetzen, wenn es noch den Wert `bisher` trägt
 * - `entfernen`: Einträge aus der Liste entfernen
 * - `hinzufuegen`: fehlende Einträge hinten anfügen
 * - `anhaengen`: Text unverändert an das Feld anhängen, wenn er (ohne Randleerzeichen) noch nicht darin steht
 * Eine bereits umgesetzte Korrektur ändert nichts; das Skript ist idempotent. Passt ein Feld weder zum Stand vor noch
 * nach der Korrektur, bricht das Skript ab, statt still zu raten.
 * Dateiformat wie im Bestand: JSON mit zwei Leerzeichen Einrückung, Zeilenende "\n", Schlüsselfolge bleibt.
 *
 * Aufruf: npx tsx packages/fmt-core/scripts/fmt3-korrekturen.ts [dataDir]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(__dirname, '..', '..', '..', 'data');

type Eintrag = Record<string, unknown>;

export interface Datenkorrektur {
  nr: number;
  methode: string;
  feld: string;
  bisher?: unknown;
  neu?: unknown;
  entfernen?: string[];
  hinzufuegen?: string[];
  anhaengen?: string;
  art?: string;
  begruendung?: string;
}

export type KorrekturZustand = 'anwendbar' | 'umgesetzt' | 'nicht anwendbar';

const gleich = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const liste = (w: unknown): unknown[] => (Array.isArray(w) ? w : []);

/** Zustand eines Datensatzes gegenüber einer Korrektur (wie `_zustand` im Prüfer). */
export function korrekturZustand(b: Eintrag, k: Datenkorrektur): KorrekturZustand {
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

/** Der Datensatz nach der Korrektur (wie `_nachher` im Prüfer); `b` bleibt unverändert, die Schlüsselfolge bleibt. */
export function wendeKorrekturAn(b: Eintrag, k: Datenkorrektur): Eintrag {
  const out: Eintrag = { ...b };
  const w = b[k.feld];
  if (k.entfernen) out[k.feld] = liste(w).filter((x) => !k.entfernen!.includes(x as string));
  else if (k.hinzufuegen) out[k.feld] = [...liste(w), ...k.hinzufuegen.filter((x) => !liste(w).includes(x))];
  else if (k.anhaengen !== undefined) {
    if (!String(w ?? '').includes(k.anhaengen.trim())) out[k.feld] = String(w ?? '') + k.anhaengen;
  } else out[k.feld] = k.neu;
  return out;
}

/** Wendet alle Korrekturen auf data/bausteine an und gibt je Korrektur den Zustand vor dem Lauf zurück. */
export function uebernehmeKorrekturen(dataDir: string = DATA): Record<number, KorrekturZustand> {
  const { korrekturen } = JSON.parse(fs.readFileSync(path.join(dataDir, 'fmt3', 'katalog', 'datenkorrekturen_3.0.json'), 'utf8')) as {
    korrekturen: Datenkorrektur[];
  };
  const zustand: Record<number, KorrekturZustand> = {};
  const geaendert = new Map<string, Eintrag>();
  const lies = (kennung: string): Eintrag => {
    if (!geaendert.has(kennung)) {
      const datei = path.join(dataDir, 'bausteine', `${kennung}.json`);
      if (!fs.existsSync(datei)) throw new Error(`Korrektur für unbekannte Methode ${kennung}`);
      geaendert.set(kennung, JSON.parse(fs.readFileSync(datei, 'utf8')) as Eintrag);
    }
    return geaendert.get(kennung)!;
  };
  for (const k of korrekturen) {
    const b = lies(k.methode);
    const z = korrekturZustand(b, k);
    zustand[k.nr] = z;
    if (z === 'nicht anwendbar') throw new Error(`Korrektur ${k.nr} (${k.methode}, ${k.feld}): Feld passt weder zum Stand vor noch nach der Korrektur`);
    if (z === 'anwendbar') geaendert.set(k.methode, wendeKorrekturAn(b, k));
  }
  for (const [kennung, b] of geaendert) {
    const datei = path.join(dataDir, 'bausteine', `${kennung}.json`);
    const text = JSON.stringify(b, null, 2) + '\n';
    if (fs.readFileSync(datei, 'utf8') !== text) fs.writeFileSync(datei, text);
  }
  return zustand;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const zustand = uebernehmeKorrekturen(process.argv[2] ? path.resolve(process.argv[2]) : DATA);
  const zaehle = (z: KorrekturZustand) => Object.values(zustand).filter((x) => x === z).length;
  console.log(`Datenkorrekturen: ${zaehle('anwendbar')} angewendet, ${zaehle('umgesetzt')} bereits umgesetzt`);
}
