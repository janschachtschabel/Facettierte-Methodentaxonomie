import { useSearchParams } from 'react-router-dom';
import { ArtKopf } from '../components/ArtKopf.js';
import { WFelderUebersicht } from '../components/profil/WFelderUebersicht.js';
import { FacettenTabelle } from '../components/profil/FacettenTabelle.js';
import { useProfile } from '../data/ProfileContext.js';
import { useKatalogArt } from '../data/useKatalogArten.js';

const VORGABE_WFELD = 'lernende';

/**
 * Katalog-Art „Facetten“: die Facetten nach W-Feldern zum Nachschlagen. Das gewählte W-Feld steht in der Adresse
 * (`?wfeld=zeit`, so verlinkt die Systematik); ein unbekannter Wert wählt „Lernende“.
 */
export function FacettenPage() {
  const art = useKatalogArt('facetten');
  const { buendel, loading, error } = useProfile();
  const [params, setParams] = useSearchParams();
  const gewuenscht = params.get('wfeld');
  const wFeld = gewuenscht && buendel?.wFelder.some((w) => w.id === gewuenscht) ? gewuenscht : VORGABE_WFELD;
  const setWFeld = (id: string) => {
    const neu = new URLSearchParams(params);
    neu.set('wfeld', id);
    setParams(neu, { replace: true });
  };
  return (
    <div className="page-section suchkern-systematik">
      <ArtKopf art={art} />
      {error ? (
        <p role="alert">{error}</p>
      ) : !buendel ? (
        <p>{loading ? 'Lade Facetten …' : 'Die Facetten fehlen.'}</p>
      ) : (
        <>
          <section aria-labelledby="facetten-w-h">
            <h2 id="facetten-w-h">W-Felder</h2>
            <WFelderUebersicht buendel={buendel} ausgewaehlt={wFeld} onWaehle={setWFeld} />
          </section>
          <section aria-labelledby="facetten-f-h" style={{ marginTop: 26 }}>
            <h2 id="facetten-f-h">Alle Facetten</h2>
            <FacettenTabelle buendel={buendel} />
          </section>
        </>
      )}
    </div>
  );
}
