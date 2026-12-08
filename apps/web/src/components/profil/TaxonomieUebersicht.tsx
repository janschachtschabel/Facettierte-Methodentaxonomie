import type { fmt4 } from '@fmt/core';
import '../../styles/suchkern-anzeige.css';

/** Planungsstatus eines W-Felds: „gegeben“ beschreibt die Anfrage, „vorschlag“ schlägt die Planung vor. */
export type WFeldPlanung = 'gegeben' | 'vorschlag';

const GRUPPEN: Array<{ planung: WFeldPlanung; titel: string; liste: string; farbe: string }> = [
  { planung: 'gegeben', titel: 'Gibt die Anfrage vor', liste: 'W-Felder, die die Anfrage vorgibt', farbe: 'var(--dA)' },
  { planung: 'vorschlag', titel: 'Schlägt die Planung vor', liste: 'W-Felder, für die die Planung Vorschläge macht', farbe: 'var(--dB)' }
];

/**
 * Übersicht der Taxonomie im Seitenkopf der Systematik: die Methodenfacetten, geordnet nach den neun W-Feldern mit ihren
 * Fragen, getrennt nach dem, was die Anfrage vorgibt, und dem, wofür die Planung Vorschläge macht; darunter Vokabulare und
 * Szenariofacetten. Zeigt nur den Aufbau der Taxonomie; das Zusammenspiel von Anfrage, Katalog und Plan steht bei den
 * Verträgen. Jede Kachel wählt ihr W-Feld im Abschnitt „Neun W-Felder“ und springt dorthin.
 */
export function TaxonomieUebersicht({
  buendel,
  planung,
  vokabulare,
  begriffe,
  onWaehle
}: {
  buendel: fmt4.ProfilBuendel;
  /** Planungsstatus je W-Feld (aus dem Katalog); fehlt er, gilt „gegeben“. */
  planung: Record<string, WFeldPlanung | undefined>;
  vokabulare: number;
  begriffe: number;
  onWaehle: (id: string) => void;
}) {
  const zahlVon = (w: string) => buendel.facetten.filter((f) => f.w_felder.includes(w)).length;
  return (
    <figure className="suchkern-taxo" aria-label="Übersicht der Taxonomie">
      <figcaption className="suchkern-taxo-titel">
        <strong>
          {buendel.facetten.length} Methodenfacetten in {buendel.wFelder.length} W-Feldern
        </strong>
      </figcaption>
      {GRUPPEN.map((g) => {
        const felder = buendel.wFelder.filter((w) => (planung[w.id] ?? 'gegeben') === g.planung);
        if (!felder.length) return null;
        return (
          <div key={g.planung} className="suchkern-taxo-gruppe">
            <div className="suchkern-taxo-gruppentitel">{g.titel}</div>
            <ul className="suchkern-taxo-sichten" aria-label={g.liste}>
              {felder.map((w) => {
                const n = zahlVon(w.id);
                return (
                  <li key={w.id} style={{ borderTopColor: g.farbe }}>
                    <a href="#w-felder" onClick={() => onWaehle(w.id)}>
                      <span className="suchkern-taxo-kopf">
                        <span className="suchkern-taxo-name">{w.name}</span>
                        <span className="suchkern-taxo-zahl" aria-label={`${n} ${n === 1 ? 'Facette' : 'Facetten'}`}>
                          {n}
                        </span>
                      </span>
                      {w.frage && <span className="suchkern-taxo-frage">{w.frage}</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      <p className="suchkern-taxo-fuss">
        Die Zahl nennt die Facetten je W-Feld; eine Facette kann in zwei W-Feldern stehen.{' '}
        <a href="#vokabulare">
          {vokabulare} Vokabulare mit {begriffe.toLocaleString('de-DE')} Begriffen
        </a>{' '}
        geben die erlaubten Werte vor. <a href="#facetten">{buendel.szenarioFacetten.length} Szenariofacetten</a> beschreiben die
        Anfrage.
      </p>
    </figure>
  );
}
