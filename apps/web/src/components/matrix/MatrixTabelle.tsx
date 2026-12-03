import { mitVorzeichen, type Bewertung, type GewaehltesMerkmal } from './matrixRechnung.js';

const WORT: Record<string, string> = {
  '-2': 'stark dagegen',
  '-1': 'eher dagegen',
  '0': 'neutral',
  '1': 'eher dafür',
  '2': 'stark dafür'
};

/** Legende der Zellen: Farbe und Zahl zugleich (die Farbe allein trägt nie die Bedeutung). */
export function MatrixLegende() {
  return (
    <ul className="mx-legende" aria-label="Legende der Matrixwerte">
      {[-2, -1, 0, 1, 2].map((w) => (
        <li key={w}>
          <span className={`mx-zelle mx-zelle--${w < 0 ? 'm' : 'p'}${Math.abs(w)}`} aria-hidden="true">
            {mitVorzeichen(w)}
          </span>
          <span className="sr-only">{mitVorzeichen(w)} </span>
          {WORT[String(w)]}
        </li>
      ))}
    </ul>
  );
}

/**
 * Matrix-Reiter: Maßnahmen (Zeilen) × gewählte Lernvoraussetzungen (Spalten), Zellen −2 bis +2 mit Farbe und Zahl,
 * dazu Summe und Matrixwert. Erste Spalte fixiert, die Tabelle rollt waagrecht in ihrem eigenen Rahmen.
 */
export function MatrixTabelle({ merkmale, massnahmen, vermeiden }: { merkmale: GewaehltesMerkmal[]; massnahmen: Bewertung[]; vermeiden: Bewertung[] }) {
  const zeilen = (liste: Bewertung[]) =>
    liste.map((b) => (
      <tr key={b.massnahme.id}>
        <th scope="row" className="mx-tab-erste">
          <span className="mx-tab-name">{b.massnahme.name}</span>
          <span className="mx-tab-bereich">{b.massnahme.bereich}</span>
        </th>
        {b.werte.map((w, i) => (
          <td key={merkmale[i].merkmalId} className="mx-tab-zelle">
            <span className={`mx-zelle mx-zelle--${w < 0 ? 'm' : 'p'}${Math.abs(w)}`}>
              {mitVorzeichen(w)}
              <span className="sr-only"> {WORT[String(w)]}</span>
            </span>
          </td>
        ))}
        <td className="mx-tab-summe">{mitVorzeichen(b.summe)}</td>
        <td className="mx-tab-summe">{mitVorzeichen(b.prozent)} %</td>
      </tr>
    ));
  const spalten = merkmale.length + 3;
  return (
    <div className="mx-matrix">
      <MatrixLegende />
      <div className="mx-tab-rahmen" role="region" aria-label="Matrix, waagrecht rollbar" tabIndex={0}>
        <table className="mx-tab">
          <thead>
            <tr>
              <th scope="col" className="mx-tab-erste">
                Maßnahme
              </th>
              {merkmale.map((m) => (
                <th key={m.merkmalId} scope="col" className="mx-tab-kopf">
                  <span className="mx-tab-merkmal">{m.merkmal}</span>
                  <span className="mx-tab-auspraegung">{m.auspraegung}</span>
                </th>
              ))}
              <th scope="col" className="mx-tab-kopf">
                Summe
              </th>
              <th scope="col" className="mx-tab-kopf">
                Matrixwert
              </th>
            </tr>
          </thead>
          <tbody>
            {massnahmen.length === 0 ? (
              <tr>
                <td colSpan={spalten} className="mx-nichts">
                  Keine Maßnahme erreicht den Mindestwert.
                </td>
              </tr>
            ) : (
              zeilen(massnahmen)
            )}
          </tbody>
          {vermeiden.length > 0 && (
            <tbody>
              <tr>
                <th scope="colgroup" colSpan={spalten} className="mx-tab-gruppe">
                  Eher vermeiden
                </th>
              </tr>
              {zeilen(vermeiden)}
            </tbody>
          )}
        </table>
      </div>
    </div>
  );
}
