import { Link } from 'react-router-dom';
import { katalogArten } from '../data/katalogArten.js';

/** Platzhalter der Katalog-Übersicht; der Inhalt kommt in einem späteren Schritt. */
export function KatalogUebersicht() {
  const arten = katalogArten({ bundle: null, muster: null, profile: null, istGeruest: null });
  return (
    <div className="page-section">
      <h1>Katalog</h1>
      <ul>
        {arten.map((a) => (
          <li key={a.id}>
            <Link to={a.pfad}>{a.titel}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
