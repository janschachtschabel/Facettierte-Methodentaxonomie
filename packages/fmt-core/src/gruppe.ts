/**
 * Gruppengröße einer Methode. `gruppeMax: null` heißt „keine Obergrenze“ (FMT 3.0, Datenkorrektur 25; D2):
 * eine solche Methode wird nie wegen der Gruppengröße ausgeschlossen, die Untergrenze gilt weiter.
 */
export interface Gruppengroesse {
  gruppeMin: number;
  gruppeMax: number | null;
}

/** Hat die Methode keine Obergrenze der Gruppengröße? */
export const ohneObergrenze = (b: Pick<Gruppengroesse, 'gruppeMax'>): boolean => b.gruppeMax == null;

/** Liegt eine Gruppe von `n` Personen über der Obergrenze der Methode? Ohne Obergrenze nie. */
export const ueberObergrenze = (b: Pick<Gruppengroesse, 'gruppeMax'>, n: number): boolean => b.gruppeMax != null && n > b.gruppeMax;

/** Passt eine Gruppe von `n` Personen zur Methode (Untergrenze und, falls vorhanden, Obergrenze)? */
export const passtGruppe = (b: Gruppengroesse, n: number): boolean => n >= b.gruppeMin && !ueberObergrenze(b, n);

/** Spanne in ganzen Worten: „1 bis 300 Personen“, „ab 1 Person, ohne Obergrenze“, „2 Personen“. */
export function personenspanne(min: number, max: number | null): string {
  const personen = (n: number) => `${n} ${n === 1 ? 'Person' : 'Personen'}`;
  if (max == null) return `ab ${personen(min)}, ohne Obergrenze`;
  if (min === max) return personen(min);
  return `${min} bis ${personen(max)}`;
}

/** Kurze Spanne für Karten und Tabellen: „2–35“, „ab 1, ohne Obergrenze“; mit Einheit „2–35 Pers.“, „ab 1 Pers., ohne Obergrenze“. */
export function gruppenspanne(b: Gruppengroesse, einheit?: string): string {
  const e = einheit ? ` ${einheit}` : '';
  return b.gruppeMax == null ? `ab ${b.gruppeMin}${e}, ohne Obergrenze` : `${b.gruppeMin}–${b.gruppeMax}${e}`;
}
