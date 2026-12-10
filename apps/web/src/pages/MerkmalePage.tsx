import { useState } from 'react';
import { ArtKopf } from '../components/ArtKopf.js';
import { WFelderUebersicht } from '../components/profil/WFelderUebersicht.js';
import { FacettenTabelle } from '../components/profil/FacettenTabelle.js';
import { useProfile } from '../data/ProfileContext.js';
import { useKatalogArt } from '../data/useKatalogArten.js';

/** Katalog-Art „Merkmale“: die Facetten nach W-Feldern zum Nachschlagen, wie in der Systematik. */
export function MerkmalePage() {
  const art = useKatalogArt('merkmale');
  const { buendel, loading, error } = useProfile();
  const [wFeld, setWFeld] = useState('lernende');
  return (
    <div className="page-section suchkern-systematik">
      <ArtKopf art={art} />
      {error ? (
        <p role="alert">{error}</p>
      ) : !buendel ? (
        <p>{loading ? 'Lade Merkmale …' : 'Die Merkmale fehlen.'}</p>
      ) : (
        <>
          <section aria-labelledby="merkmale-w-h">
            <h2 id="merkmale-w-h">W-Felder</h2>
            <WFelderUebersicht buendel={buendel} ausgewaehlt={wFeld} onWaehle={setWFeld} />
          </section>
          <section aria-labelledby="merkmale-f-h" style={{ marginTop: 26 }}>
            <h2 id="merkmale-f-h">Alle Facetten</h2>
            <FacettenTabelle buendel={buendel} />
          </section>
        </>
      )}
    </div>
  );
}
