import { useEffect, useId, useState } from 'react';
import { ladeVokabular, vokabularAdresse, type Vokabular } from '../../data/vokabulare.js';

/**
 * Knopf „Werte (n)“ an einer Facette: klappt das Vokabular mit Bezeichnung und Definition auf und verlinkt es als JSON
 * in der API. Die Werte werden erst beim Öffnen geladen.
 */
export function FacettenWerte({ id, label, anzahl, offenZuBeginn = false }: { id: string; label: string; anzahl: number; offenZuBeginn?: boolean }) {
  const [offen, setOffen] = useState(offenZuBeginn);
  const [vok, setVok] = useState<Vokabular | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const bereich = useId();
  useEffect(() => {
    if (!offen || vok) return;
    let aktiv = true;
    ladeVokabular(id).then(
      (v) => aktiv && setVok(v),
      () => aktiv && setFehler('Die Werte ließen sich nicht laden.')
    );
    return () => {
      aktiv = false;
    };
  }, [offen, vok, id]);
  return (
    <div className="facette-werte">
      <button
        type="button"
        className="btn btn-sm facette-werte-knopf"
        aria-expanded={offen}
        aria-controls={bereich}
        aria-label={`Werte von ${label} (${anzahl})`}
        onClick={() => setOffen((o) => !o)}
      >
        {offen ? 'Werte ausblenden' : `${anzahl} ${anzahl === 1 ? 'Wert' : 'Werte'} ansehen`}
      </button>
      {offen && (
        <div id={bereich} className="facette-werte-inhalt">
          {fehler ? (
            <p role="alert">{fehler}</p>
          ) : !vok ? (
            <p className="muted">Lade Werte …</p>
          ) : (
            <>
              <ul aria-label={`Werte: ${label}`} className="facette-werte-liste">
                {vok.werte.map((w) => (
                  <li key={w.code}>
                    <strong data-daten>{w.label}</strong>
                    {w.definition && (
                      <span data-daten className="muted">
                        {' '}
                        {w.definition}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <a href={vokabularAdresse(id)} className="facette-werte-api" aria-label={`Vokabular ${label} als JSON (API)`}>
                Als JSON in der API
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}
