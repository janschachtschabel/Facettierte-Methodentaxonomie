import { useMemo } from 'react';
import { useCatalog } from './CatalogContext.js';
import { useProfile } from './ProfileContext.js';
import { useSuchdaten } from './SuchdatenContext.js';
import { useMusterDaten } from './musterDaten.js';
import { MERKMAL_GRUPPEN } from '../components/matrix/matrixRechnung.js';
import { KLASSE_GERUEST, katalogArten, type ArtId, type KatalogArt } from './katalogArten.js';

const LERNVORAUSSETZUNGEN = MERKMAL_GRUPPEN.reduce((n, g) => n + g.merkmale.length, 0);

function useArten(musterLaden: boolean): KatalogArt[] {
  const bundle = useCatalog().bundle;
  const profile = useProfile().buendel;
  const suchkern = useSuchdaten().suchkern;
  const muster = useMusterDaten(musterLaden).daten;
  // Großform = Typisierung „Gerüst“, wie der Klasse-Filter im Katalog; solange die Suchdaten laden, keine Zahl.
  return useMemo(() => {
    const typ = suchkern?.typisierung;
    const istGeruest = suchkern ? (k: string) => typ?.methoden[k]?.klasse === KLASSE_GERUEST : null;
    return katalogArten({ bundle, muster, profile, istGeruest, lernvoraussetzungen: LERNVORAUSSETZUNGEN });
  }, [bundle, muster, profile, suchkern]);
}

/** Die Arten des Katalogs mit Zahlen aus den geladenen Daten; Seitenleiste und Katalog-Übersicht zeigen dasselbe. */
export function useKatalogArten(): KatalogArt[] {
  return useArten(true);
}

/** Eine Art für ihren Seitenkopf; die Ablaufmuster werden nur für Ablaufmuster und Ansätze geladen. */
export function useKatalogArt(id: ArtId): KatalogArt {
  return useArten(id === 'ablaufmuster' || id === 'ansaetze').find((a) => a.id === id)!;
}
