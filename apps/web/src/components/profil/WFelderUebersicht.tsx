import type { fmt4 } from '@fmt/core';
import { AUSSAGEART_KLARTEXT, ROLLE_KLARTEXT } from './klartext.js';
import { FacettenWerte } from './FacettenWerte.js';
import { useWerteAnzahl } from '../../data/vokabulare.js';
import '../../styles/profil.css';

/**
 * Die neun W-Felder als Kacheln (Knopf mit Name, Frage und Zahl der Facetten). Ein Klick zeigt darunter die Facetten des
 * W-Felds mit Definition, Aussageart und Rolle. Eine Facette kann in mehreren W-Feldern stehen. Facetten mit Vokabular
 * zeigen ihre Werte auf Knopfdruck; `facette` (aus der Adresse) ist zu Beginn offen.
 */
export function WFelderUebersicht({
  buendel,
  ausgewaehlt,
  onWaehle,
  facette
}: {
  buendel: fmt4.ProfilBuendel;
  ausgewaehlt: string;
  onWaehle: (id: string) => void;
  facette?: string;
}) {
  const werteAnzahl = useWerteAnzahl();
  const facettenVon = (w: string) => buendel.facetten.filter((f) => f.w_felder.includes(w));
  const gewaehlt = buendel.wFelder.find((w) => w.id === ausgewaehlt) ?? buendel.wFelder[0];
  const liste = facettenVon(gewaehlt.id);
  return (
    <div>
      <div className="profil-wfelder" role="group" aria-label="W-Felder">
        {buendel.wFelder.map((w) => {
          const n = facettenVon(w.id).length;
          return (
            <button key={w.id} type="button" className="profil-wfeld-kachel" aria-pressed={w.id === gewaehlt.id} onClick={() => onWaehle(w.id)}>
              <span className="profil-wfeld-name">{w.name}</span>
              <span className="profil-wfeld-frage">{w.frage}</span>
              <span className="profil-wfeld-zahl">
                {n} {n === 1 ? 'Facette' : 'Facetten'}
              </span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="card" style={{ padding: 16, marginTop: 8 }}>
        <h3 style={{ marginTop: 0 }}>
          {gewaehlt.name} <span className="muted">({gewaehlt.frage})</span>
        </h3>
        {liste.length ? (
          <ul aria-label={`Facetten im W-Feld ${gewaehlt.name}`} className="profil-wfeld-facetten">
            {liste.map((f) => (
              <li key={f.id} id={`facette-${f.id}`}>
                <strong data-daten>{f.label}</strong>{' '}
                <span className="muted" style={{ fontSize: 13.5 }}>
                  {[f.aussageart && AUSSAGEART_KLARTEXT[f.aussageart], f.rolle && ROLLE_KLARTEXT[f.rolle]].filter(Boolean).join(' · ')}
                </span>
                {f.definition && (
                  <p data-daten style={{ margin: '4px 0', fontSize: 15 }}>
                    {f.definition}
                  </p>
                )}
                {werteAnzahl?.get(f.id) ? <FacettenWerte id={f.id} label={f.label} anzahl={werteAnzahl.get(f.id)!} offenZuBeginn={f.id === facette} /> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Zu diesem W-Feld beschreibt das Methodenprofil nichts; es wird in der Anfrage und im Plan beschrieben.</p>
        )}
      </div>
    </div>
  );
}
