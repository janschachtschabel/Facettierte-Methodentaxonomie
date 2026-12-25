import { useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArtKopf } from '../components/ArtKopf.js';
import { ArtSuche, KeineTreffer, trifftSuche } from '../components/ArtSuche.js';
import { AnsichtWahl } from '../components/AnsichtWahl.js';
import { Seitenpanel } from '../components/Seitenpanel.js';
import { FacettenDetails, FacettenKacheln } from '../components/profil/FacettenKacheln.js';
import { FacettenTabelle } from '../components/profil/FacettenTabelle.js';
import { useProfile } from '../data/ProfileContext.js';
import { useDetailPanel } from '../data/useDetailPanel.js';
import { useKatalogArt } from '../data/useKatalogArten.js';

/**
 * Katalog-Art „Facetten“: alle Facetten als Kacheln, eingrenzbar nach W-Feld (`?wfeld=zeit`, so verlinkt die
 * Systematik) und Suchtext. `?facette=<id>` öffnet die Details mit allen Werten im Seitenpanel. Ein unbekanntes W-Feld
 * zeigt alle Facetten.
 */
export function FacettenPage() {
  const art = useKatalogArt('facetten');
  const { buendel, loading, error } = useProfile();
  const [params, setParams] = useSearchParams();
  const [suche, setSuche] = useState('');
  const [ansicht, setAnsicht] = useState<'kacheln' | 'tabelle'>('kacheln');
  const panel = useDetailPanel('facette');
  const wFeldId = useId();
  const wFeld = buendel?.wFelder.find((w) => w.id === params.get('wfeld'));
  const setWFeld = (id: string) => {
    const neu = new URLSearchParams(params);
    if (id) neu.set('wfeld', id);
    else neu.delete('wfeld');
    neu.delete('facette');
    setParams(neu, { replace: true });
  };
  if (error || !buendel)
    return (
      <div className="page-section suchkern-systematik">
        <ArtKopf art={art} />
        {error ? <p role="alert">{error}</p> : <p>{loading ? 'Lade Facetten …' : 'Die Facetten fehlen.'}</p>}
      </div>
    );

  const treffer = buendel.facetten.filter((f) => (!wFeld || f.w_felder.includes(wFeld.id)) && trifftSuche(suche, f.label, f.id, f.definition));
  const gewaehlt = buendel.facetten.find((f) => f.id === panel.offen);

  return (
    <div className="page-section suchkern-systematik kat">
      <ArtKopf
        art={art}
        info={
          <>
            <p>
              Eine Facette ist eine Eigenschaft, mit der eine Methode beschrieben wird, etwa Sozialform oder Raumbedarf. Jede Facette gehört zu einem
              oder mehreren W-Feldern, die den didaktischen W-Fragen folgen.
            </p>
            <p>
              Ein Klick auf eine Kachel zeigt die Definition und alle Werte. Wie Facetten und Aussagen zusammenhängen, steht in der{' '}
              <Link to="/systematik#aussage">Systematik</Link>.
            </p>
          </>
        }
      />
      <ArtSuche
        wert={suche}
        onWert={setSuche}
        treffer={treffer.length}
        gesamt={buendel.facetten.length}
        einheit="Facetten"
        platzhalter="z. B. Gruppengröße, Raum"
        aktiv={wFeld ? [{ key: 'wfeld', text: `W-Feld: ${wFeld.name}`, weg: () => setWFeld('') }] : []}
        onZuruecksetzen={() => {
          setWFeld('');
          setSuche('');
        }}
      >
        <div className="art-suche-filter">
          <label htmlFor={wFeldId} className="bk-lbl">
            W-Feld
          </label>
          <select id={wFeldId} className="bk-feld" value={wFeld?.id ?? ''} onChange={(e) => setWFeld(e.target.value)}>
            <option value="">alle</option>
            {buendel.wFelder.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({buendel.facetten.filter((f) => f.w_felder.includes(w.id)).length})
              </option>
            ))}
          </select>
        </div>
      </ArtSuche>
      <div className="kat-ergebniskopf">
        {wFeld && (
          <p className="facetten-frage">
            <strong>{wFeld.name}:</strong> {wFeld.frage}
          </p>
        )}
        <AnsichtWahl tabelle={ansicht === 'tabelle'} onTabelle={(t) => setAnsicht(t ? 'tabelle' : 'kacheln')} />
      </div>
      {treffer.length === 0 ? (
        <KeineTreffer />
      ) : ansicht === 'kacheln' ? (
        <FacettenKacheln buendel={buendel} facetten={treffer} offen={panel.offen} onWaehle={panel.waehle} schluessel={`${wFeld?.id ?? ''}|${suche}`} />
      ) : (
        <FacettenTabelle buendel={buendel} facetten={treffer} onFacette={panel.waehle} />
      )}
      <details className="facetten-szenario">
        <summary>{buendel.szenarioFacetten.length} Szenariofacetten: was die Anfrage beschreibt, nicht die Methode</summary>
        <p>Sie stehen in keinem Methodenprofil, etwa die Bildungsstufe der Klasse oder die verfügbare Zeit.</p>
        <ul aria-label="Szenariofacetten">
          {buendel.szenarioFacetten.map((f) => (
            <li key={f.id}>
              <span data-daten>{f.label}</span> <code>{f.id}</code>
            </li>
          ))}
        </ul>
      </details>
      {gewaehlt && (
        <Seitenpanel id="facette-details" titel={gewaehlt.label} onSchliessen={panel.schliessen}>
          <FacettenDetails key={gewaehlt.id} buendel={buendel} f={gewaehlt} />
        </Seitenpanel>
      )}
    </div>
  );
}
