import { Link } from 'react-router-dom';
import { Kachel } from '../components/Kachel.js';
import { Anteilsbalken } from '../components/Anteilsbalken.js';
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
            pruef={a.geprueft?.text ?? (a.balken ? undefined : [a.einheit !== a.titel ? a.einheit : undefined, a.zusatz].filter(Boolean).join(' · ') || undefined)}
            fuss={a.beispiele.length ? `z. B. ${a.beispiele.join(', ')}` : undefined}
          >
            {a.balken && <Anteilsbalken {...a.balken} />}
          </Kachel>
        ))}
      </div>
      <p className="kacheln-hinweis">
        Wie die Einträge geordnet sind, steht in der <Link to="/systematik">Systematik</Link>.
      </p>
    </div>
  );
}
