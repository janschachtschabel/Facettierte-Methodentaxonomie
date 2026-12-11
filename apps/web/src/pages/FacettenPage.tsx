import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArtKopf } from '../components/ArtKopf.js';
import { WFelderUebersicht } from '../components/profil/WFelderUebersicht.js';
import { FacettenTabelle } from '../components/profil/FacettenTabelle.js';
import { useProfile } from '../data/ProfileContext.js';
import { useKatalogArt } from '../data/useKatalogArten.js';

const VORGABE_WFELD = 'lernende';

/**
 * Katalog-Art „Facetten“: die Facetten nach W-Feldern zum Nachschlagen. Das gewählte W-Feld steht in der Adresse
 * (`?wfeld=zeit`, so verlinkt die Systematik); ein unbekannter Wert wählt „Lernende“. `?facette=<id>` öffnet die Werte
 * dieser Facette in ihrem W-Feld; so verlinkt die Tabelle darunter.
 */
export function FacettenPage() {
  const art = useKatalogArt('facetten');
  const { buendel, loading, error } = useProfile();
  const [params, setParams] = useSearchParams();
  const gewuenscht = params.get('wfeld');
  const facette = params.get('facette') ?? undefined;
  const facetteW = facette ? buendel?.facetten.find((f) => f.id === facette)?.w_felder[0] : undefined;
  const wFeld =
    gewuenscht && buendel?.wFelder.some((w) => w.id === gewuenscht) ? gewuenscht : facetteW && buendel?.wFelder.some((w) => w.id === facetteW) ? facetteW : VORGABE_WFELD;
  const setWFeld = (id: string) => {
    const neu = new URLSearchParams(params);
    neu.set('wfeld', id);
    neu.delete('facette');
    setParams(neu, { replace: true });
  };
  /** Facette aus der Tabelle wählen: ihr W-Feld öffnen, die Werte aufklappen und dorthin rollen. */
  const waehleFacette = (id: string) => {
    const f = buendel?.facetten.find((x) => x.id === id);
    if (!f) return;
    const neu = new URLSearchParams(params);
    if (f.w_felder[0]) neu.set('wfeld', f.w_felder[0]);
    neu.set('facette', id);
    setParams(neu, { replace: true });
  };
  useEffect(() => {
    if (!facette || !buendel) return;
    document.getElementById(`facette-${facette}`)?.scrollIntoView?.({ block: 'start' });
  }, [facette, buendel]);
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
            <WFelderUebersicht key={facette ?? ''} buendel={buendel} ausgewaehlt={wFeld} onWaehle={setWFeld} facette={facette} />
          </section>
          <section aria-labelledby="facetten-f-h" style={{ marginTop: 26 }}>
            <h2 id="facetten-f-h">Alle Facetten</h2>
            <FacettenTabelle buendel={buendel} onFacette={waehleFacette} />
          </section>
        </>
      )}
    </div>
  );
}
