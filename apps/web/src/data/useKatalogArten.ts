import { useMemo } from 'react';
import { useCatalog } from './CatalogContext.js';
import { useProfile } from './ProfileContext.js';
import { useSuchdaten } from './SuchdatenContext.js';
import { useMusterDaten } from './musterDaten.js';
import { katalogArten, type KatalogArt } from './katalogArten.js';

/** Die Arten des Katalogs mit Zahlen aus den geladenen Daten; Seitenleiste und Katalog-Übersicht zeigen dasselbe. */
export function useKatalogArten(): KatalogArt[] {
  const bundle = useCatalog().bundle;
  const profile = useProfile().buendel;
  const suchkern = useSuchdaten().suchkern;
  const muster = useMusterDaten().daten;
  // Großform = Typisierung „Gerüst“, wie der Klasse-Filter im Katalog; solange die Suchdaten laden, keine Zahl.
  return useMemo(() => {
    const typ = suchkern?.typisierung;
    const istGeruest = suchkern ? (k: string) => typ?.methoden[k]?.klasse === 'klasse.geruest' : null;
    return katalogArten({ bundle, muster, profile, istGeruest });
  }, [bundle, muster, profile, suchkern]);
}
