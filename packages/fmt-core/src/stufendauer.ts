/**
 * Mindestdauer je Bildungsstufe (data/stufendauern.json). Die Mindestdauern im Katalog sind auf Schulstunden zugeschnitten;
 * ein Angebot in der Kita dauert im Median 15 Minuten, seine Schritte 2 bis 5. Für eine Stufe mit eigener Tafel planen und
 * prüfen Planer und Ablaufprüfung mit einer Fassung des Katalogs, in der nur `dauerMin` gesenkt ist. Die gelernten Werte
 * rechnen weiter mit der Katalogdauer (`dauerMinKatalog`), sonst änderte die Zeitangabe auch die Eignung einer Methode.
 */
import { KennungIndex } from './kennung.js';
import type { Baustein, FmtData } from './types.js';

export interface Stufendauern {
  hinweis?: string;
  stufen: Record<
    string,
    {
      /** Gemessene Mindestminuten je Methode. */
      methoden: Record<string, number>;
      /** Anteil der Katalogdauer für Methoden ohne Messung (Median der gemessenen); ohne Angabe bleiben sie wie im Katalog. */
      verhaeltnis?: number;
      /** Kleinste Dauer, die aus dem Verhältnis entstehen darf. */
      mindestens?: number;
    }
  >;
}

type MitDauern = Pick<FmtData, 'bausteine' | 'weiterleitungen' | 'stufendauern'>;
const gemerkt = new WeakMap<object, Map<string, unknown>>();
const indizes = new WeakMap<object, Map<string, Baustein>>();

/** Die Katalogdaten mit den Mindestdauern der Stufe; ohne Tafel für die Stufe dieselben Daten. */
export function datenFuerStufe<T extends MitDauern>(data: T, stufe: unknown): T {
  const tafel = typeof stufe === 'string' && Object.hasOwn(data.stufendauern?.stufen ?? {}, stufe) ? data.stufendauern!.stufen[stufe] : undefined;
  if (!tafel) return data;
  const je = gemerkt.get(data) ?? new Map<string, unknown>();
  gemerkt.set(data, je);
  let sicht = je.get(stufe as string) as T | undefined;
  if (!sicht) {
    const dauer = (b: Baustein) =>
      tafel.methoden[b.kennung] ?? (tafel.verhaeltnis ? Math.max(tafel.mindestens ?? 1, Math.round(b.dauerMin * tafel.verhaeltnis)) : b.dauerMin);
    sicht = {
      ...data,
      stufendauern: undefined,
      bausteine: data.bausteine.map((b) => (dauer(b) < b.dauerMin ? { ...b, dauerMin: dauer(b), dauerMinKatalog: b.dauerMin } : b))
    };
    je.set(stufe as string, sicht);
  }
  return sicht;
}

/** Die Methoden mit den Mindestdauern der Stufe nach Kennung, frühere Kennungen eingeschlossen. */
export function methodenJeStufe(data: MitDauern, stufe: unknown): Map<string, Baustein> {
  const sicht = datenFuerStufe(data, stufe);
  let index = indizes.get(sicht);
  if (!index) indizes.set(sicht, (index = new KennungIndex(sicht.bausteine.map((b) => [b.kennung, b] as const), sicht.weiterleitungen)));
  return index;
}
