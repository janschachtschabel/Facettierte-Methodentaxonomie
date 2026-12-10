import { Link } from 'react-router-dom';
import { Kachel } from '../components/Kachel.js';
import { useKatalogArten } from '../data/useKatalogArten.js';

/** Übersicht des Katalogs: je Art eine Kachel mit Zahl, Satz, Prüfstand und Beispielen. */
export function KatalogUebersicht() {
  const arten = useKatalogArten();
  return (
    <div className="page-section">
      <h1>Katalog</h1>
      <div className="kacheln">
        {arten.map((a) => (
          <Kachel
            key={a.id}
            to={a.pfad}
            titel={a.titel}
            zahl={a.anzahl}
            satz={a.satz}
            pruef={a.geprueft?.text ?? a.zusatz}
            fuss={a.beispiele.length ? `z. B. ${a.beispiele.join(', ')}` : undefined}
          />
        ))}
        <div className="kachel kachel-leer">
          <h2>Quellen &amp; Belege</h2>
          <p>Folgt: Quellen, Evidenzaussagen und Vertrauensstufen</p>
        </div>
      </div>
      <p className="kacheln-hinweis">
        Wie die Einträge geordnet sind, steht in der <Link to="/systematik">Systematik</Link>.
      </p>
    </div>
  );
}
