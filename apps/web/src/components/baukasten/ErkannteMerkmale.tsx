import '../../styles/erkannt.css';
import type { Erkannt, SchrittGrund } from '../../planner/erkannt.js';
import { Abschnitt } from './Abschnitt.js';

function Schritt({ s }: { s: SchrittGrund }) {
  const b = s.begruendung;
  return (
    <li>
      {s.label}: <strong>{s.methode ?? 'offen geblieben'}</strong>
      {s.ersetzt && ' (im Ablauf inzwischen ersetzt)'}
      {s.hinweis && <p>{s.hinweis}</p>}
      {b && (
        <>
          {b.dafuer.length > 0 && <p>Dafür: {b.dafuer.join('; ')}.</p>}
          {b.dagegen.length > 0 && <p>Dagegen: {b.dagegen.join('; ')}.</p>}
          <p className="muted">
            Platz {b.platz} von {b.kandidaten} möglichen Methoden
            {b.platzNachRegeln && b.platzNachRegeln !== b.platz ? ` (nach den Regeln allein Platz ${b.platzNachRegeln}, den Rest entschieden die Merkmale der Stunde)` : ''}.
            {b.davor.length > 0 && ` Davor ausgeschieden: ${b.davor.map((d) => (d.grund ? `${d.name} (${d.grund})` : d.name)).join('; ')}.`}
            {b.danach.length > 0 && ` Danach folgten: ${b.danach.join(', ')}.`}
          </p>
        </>
      )}
    </li>
  );
}

/**
 * Kontrollanzeige, zugeklappt: warum Ablauf, Ansatz und Methoden so gewählt wurden und was die App dafür aus der
 * Anfrage gelesen hat.
 */
export function ErkannteMerkmale({ erkannt }: { erkannt: Erkannt }) {
  const { ablauf, ansatz, schritte, merkmale, weitere, ohneAngabe, modell } = erkannt;
  return (
    <div className="bk-erkannt no-print">
      <Abschnitt titel="Warum dieser Vorschlag?" zusatz="Zum Nachprüfen: Gründe für Ablauf, Ansatz und Methoden, erkannte Merkmale" spaet>
        {ablauf && (
          <>
            <h3>Ablauf: {ablauf.label}</h3>
            <p className="bk-measure">{ablauf.grund}</p>
            {ablauf.kontrolle && <p className="bk-measure">{ablauf.kontrolle}</p>}
          </>
        )}
        <h3>Didaktischer Ansatz</h3>
        <p className="bk-measure">{ansatz}</p>
        {schritte.length > 0 && (
          <>
            <h3>Methoden</h3>
            <ol className="bk-erkannt-schritte">
              {schritte.map((s, i) => (
                <Schritt key={`${s.schritt}-${i}`} s={s} />
              ))}
            </ol>
          </>
        )}
        <h3>Erkannte Merkmale</h3>
        <div className="bk-erkannt-rahmen">
          <table className="bk-erkannt-tabelle">
            <caption>Merkmale für die Wahl des Ablaufs</caption>
            <thead>
              <tr>
                <th scope="col">Merkmal</th>
                <th scope="col">Wert</th>
                <th scope="col">Woher</th>
              </tr>
            </thead>
            <tbody>
              {merkmale.map((m) => (
                <tr key={m.feld} data-leer={m.wert ? undefined : ''}>
                  <th scope="row">{m.titel}</th>
                  <td>{m.wert ?? '–'}</td>
                  <td>
                    {m.herkunft}
                    {m.nebenbei && <small>{m.nebenbei}</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {weitere.length > 0 && (
          <div className="bk-erkannt-rahmen">
            <table className="bk-erkannt-tabelle">
              <caption>Außerdem vom Modell gelesen, in der Planung nicht verwendet</caption>
              <thead>
                <tr>
                  <th scope="col">Merkmal</th>
                  <th scope="col">Wert</th>
                  <th scope="col">Sicherheit</th>
                </tr>
              </thead>
              <tbody>
                {weitere.map((m) => (
                  <tr key={m.feld} data-leer={m.sicher ? undefined : ''}>
                    <th scope="row">{m.titel}</th>
                    <td>{m.wert}</td>
                    <td>
                      {m.prozent} %{m.sicher ? '' : ', unsicher'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {ohneAngabe > 0 && (
          <p className="muted bk-klein">
            Zu {ohneAngabe === 1 ? 'einem weiteren Merkmal' : `${ohneAngabe} weiteren Merkmalen`} nennt der Text nach Einschätzung des Modells nichts.
          </p>
        )}
        <p className="muted bk-klein">
          {modell
            ? `Gelesen mit ${modell.name}. Werte unter ${modell.schwelleProzent} % nutzt die App nicht. `
            : 'Für diesen Vorschlag liegt keine Lesung des lokalen Modells vor. '}
          Stimmt ein Merkmal nicht, wähle es im Schritt Vorhaben unter „Mehr Angaben“; deine Auswahl geht vor.
        </p>
      </Abschnitt>
    </div>
  );
}
