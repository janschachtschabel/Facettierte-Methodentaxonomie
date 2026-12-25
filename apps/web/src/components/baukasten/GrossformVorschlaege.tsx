import { Link } from 'react-router-dom';
import type { GrossformVorschlag } from '@fmt/core';
import { Abschnitt } from './Abschnitt.js';

/** Zeitbedarf in Minuten oder, ab drei Zeitstunden, in Stunden. */
function zeit(min: number, max: number): string {
  if (max < 180) return `${min} bis ${max} min`;
  const h = (m: number) => (m / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 });
  return `${h(min)} bis ${h(max)} Zeitstunden`;
}

/** Vorschläge neben dem Ablauf, zugeklappt: Großformen, die zu den erkannten Merkmalen passen, mit Gründen. */
export function GrossformVorschlaege({ vorschlaege }: { vorschlaege: readonly GrossformVorschlag[] }) {
  if (!vorschlaege.length) return null;
  return (
    <div className="bk-erkannt no-print">
      <Abschnitt titel="Großformen für dieses Vorhaben" zusatz={vorschlaege.map((g) => g.name).join(', ')}>
        <p className="bk-measure muted">
          Falls du das Vorhaben größer anlegen willst: Diese Formen stehen in ausgewerteten Unterrichtsbeispielen am ehesten bei ähnlichen Merkmalen. Im Ablauf
          sind sie nicht enthalten.
        </p>
        <ul className="bk-erkannt-schritte">
          {vorschlaege.map((g) => (
            <li key={g.baustein}>
              <Link to={`/methoden/${g.baustein}`}>
                <strong>{g.name}</strong>
              </Link>
              , {zeit(g.dauerMin, g.dauerMax)}
              {g.gruende.length > 0 && <p>Dafür sprechen: {g.gruende.join(', ')}.</p>}
            </li>
          ))}
        </ul>
      </Abschnitt>
    </div>
  );
}
