import type { fmt3 } from '@fmt/core';
import { bestandZahlen } from './fmt3Ansicht.js';
import '../../styles/fmt3-anzeige.css';

const zahl = (n: number) => n.toLocaleString('de-DE');

/** Kleine Übersicht „Stand der Datenbank 3.0“; alle Zahlen aus den Daten. */
export function Fmt3Bestand({ data }: { data: fmt3.Fmt3Bundle }) {
  const z = bestandZahlen(data.methoden);
  const kacheln: Array<[number, string]> = [
    [z.methoden, 'Methoden'],
    [z.aussagen, 'Aussagen'],
    [z.suchfaehig.pilot, 'suchfähig (Pilot)'],
    [z.suchfaehig.vorschlag, 'Lernhandlung als Vorschlag'],
    [z.suchfaehig.nein, 'ohne Lernhandlung'],
    [z.kuration, 'offene Kurationspunkte']
  ];
  return (
    <section className="card fmt3-bestand" aria-label="Stand der Datenbank 3.0" data-fmt3-bereich>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <h2>Stand der Datenbank 3.0</h2>
        <span className="fmt3-ungeprueft" style={{ margin: 0 }}>
          <strong>{data.uiTexte.datengrundlage['ungeprüft']}</strong>
        </span>
      </div>
      <div className="fmt3-zahlen">
        {kacheln.map(([n, label]) => (
          <div key={label} className="fmt3-zahl">
            <strong>{zahl(n)}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
