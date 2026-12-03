import { SichtMarke, sichtFarbe } from './gemeinsam.js';
import type { SichtKachel } from './SichtenGrafik.js';
import '../../../styles/fmt3-anzeige.css';

/**
 * Übersicht der Taxonomie im Seitenkopf der Systematik: die Merkmale, geordnet nach den sechs Sichten mit ihren
 * W-Fragen, und die Vokabulare dahinter. Zeigt nur den Aufbau der Taxonomie; wie Anfrage, Katalog und Plan
 * zusammenwirken, steht weiter unten auf der Seite. Jede Kachel führt zum Abschnitt der Sichten.
 */
export function TaxonomieUebersicht({
  kacheln,
  merkmale,
  vokabulare,
  begriffe
}: {
  kacheln: SichtKachel[];
  merkmale: number;
  vokabulare: number;
  begriffe: number;
}) {
  return (
    <figure className="fmt3-taxo" aria-labelledby="fmt3-taxo-titel">
      <figcaption id="fmt3-taxo-titel" className="fmt3-taxo-titel">
        <strong>{merkmale} Merkmale</strong> in {kacheln.length} Sichten
      </figcaption>
      <ul className="fmt3-taxo-sichten">
        {kacheln.map((k) => (
          <li key={k.id} style={{ borderTopColor: sichtFarbe(k.id) }}>
            <a href="#sichten">
              <span className="fmt3-taxo-kopf">
                <SichtMarke sicht={k.id} groesse={15} />
                <span className="fmt3-taxo-zahl">{k.merkmale.length}</span>
              </span>
              <span className="fmt3-taxo-name">{k.label}</span>
              <span className="fmt3-taxo-frage">{k.w.map((w) => `${w}?`).join(' ')}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="fmt3-taxo-fuss">
        <a href="#vokabulare">
          {vokabulare} Vokabulare mit {begriffe.toLocaleString('de-DE')} Begriffen
        </a>{' '}
        geben die erlaubten Werte vor. Die Zahl je Sicht nennt ihre Merkmale.
      </p>
    </figure>
  );
}
