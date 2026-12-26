import { Link } from 'react-router-dom';
import type { AblaufMatchResult } from '@fmt/core';
import { Abschnitt } from './Abschnitt.js';

/** Vorschläge neben dem Ablauf, zugeklappt: didaktische Ansätze, die zu den erkannten Merkmalen passen, mit Gründen. */
export function AnsatzVorschlaege({ vorschlaege }: { vorschlaege: NonNullable<AblaufMatchResult['ansatzVorschlaege']> }) {
  if (!vorschlaege.length) return null;
  return (
    <div className="bk-erkannt no-print">
      <Abschnitt titel="Passende didaktische Ansätze" zusatz={vorschlaege.map((a) => a.label).join(', ')}>
        <p className="bk-measure muted">
          Diese Ansätze liegen nach den erkannten Merkmalen am nächsten, der wahrscheinlichste zuerst. Sie sind ein Hinweis und ändern den Ablauf nicht.
        </p>
        <ul className="bk-erkannt-schritte">
          {vorschlaege.map((a) => (
            <li key={a.id}>
              <Link to={`/katalog/ansaetze/${a.id}`}>
                <strong>{a.label}</strong>
              </Link>
              {a.genannt && <p>Das Sprachmodell nennt ihn direkt aus dem Text.</p>}
              {a.gruende.length > 0 && <p>Dafür sprechen: {a.gruende.join(', ')}.</p>}
            </li>
          ))}
        </ul>
      </Abschnitt>
    </div>
  );
}
