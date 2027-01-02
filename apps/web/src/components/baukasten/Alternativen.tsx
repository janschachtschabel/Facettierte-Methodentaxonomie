/**
 * „Anderen Vorschlag zeigen“: ein zweiter Plan mit der Annahme, die ihn trägt, oder bis zu drei gleichwertige Abläufe, je als
 * Mini-Zeitleiste mit dem, was sich unterscheidet. Ein Klick übernimmt einen Vorschlag; vorher ändert sich nichts.
 */
import { ablaufSchritte, unterschiede, type Zusammenstellung } from '../../planner/alternativen.js';
import { spaltenVorlage } from '../../planner/zeitleiste.js';
import type { Arrangement } from '@fmt/core';

export function Alternativen({
  aktuell,
  liste,
  name,
  verwirft,
  onUebernehmen,
  onSchliessen
}: {
  aktuell: Arrangement;
  /** „sucht“: Der Kern rechnet noch. */
  liste: Zusammenstellung[] | 'sucht';
  name: (kennung: string) => string;
  /** Übernehmen verwirft eigene Arbeit am Ablauf (Anpassungen, Material, Entwurf). */
  verwirft: boolean;
  onUebernehmen: (z: Zusammenstellung) => void;
  onSchliessen: () => void;
}) {
  const jetzt = ablaufSchritte(aktuell);
  return (
    <section className="bk-alternativen" aria-labelledby="bk-alt-titel">
      <div className="bk-kopfzeile">
        <h3 id="bk-alt-titel">Anderer Vorschlag</h3>
        <button type="button" className="bk-btn bk-btn--klein" onClick={onSchliessen}>
          Ausblenden
        </button>
      </div>
      {verwirft && liste !== 'sucht' && liste.length > 0 && (
        <p className="bk-hinweis bk-klein" style={{ marginTop: 'var(--s3)' }}>
          Übernehmen ersetzt deinen bearbeiteten Ablauf samt Teilgruppen-Anpassungen, Material und Entwurf.
        </p>
      )}
      {liste === 'sucht' ? (
        <p role="status" style={{ marginTop: 'var(--s3)' }}>
          Ich prüfe, welche offene Angabe deinen Ablauf am meisten ändert …
        </p>
      ) : liste.length === 0 ? (
        <p style={{ marginTop: 'var(--s3)' }}>
          Für diese Angaben gibt es keinen anderen gleichwertigen Ablauf. Ändere Text, Ansatz oder Zeit für andere Abläufe.
        </p>
      ) : (
        <ol className="bk-alternativen-liste" style={{ listStyle: 'none', padding: 0 }}>
          {liste.map((z, i) => {
            const schritte = ablaufSchritte(z.arrangement);
            const diff = unterschiede(jetzt, schritte, name);
            const gesamt = schritte.reduce((s, x) => s + x.minuten, 0);
            const titel = liste.length > 1 ? `Vorschlag ${i + 1}` : 'Anderer Vorschlag';
            return (
              <li key={z.variante} className="bk-alternative" aria-label={titel}>
                <div className="bk-kopfzeile">
                  <strong>
                    {liste.length > 1 ? titel : 'Ablauf'}
                    {z.result.modus === 'ablauf' && z.result.kette?.label ? <span className="muted"> · {z.result.kette.label}</span> : null}
                  </strong>
                  <span className="muted bk-num bk-klein">
                    {schritte.length} Phasen · {gesamt} min
                  </span>
                </div>
                {z.annahme && (
                  <p className="bk-klein">
                    Angenommen: {z.annahme.merkmal} „{z.annahme.wert}“. Das lässt deine Anfrage offen. Trifft das zu, passt eher dieser Ablauf.
                  </p>
                )}
                <div className="bk-mini" aria-hidden="true" style={{ gridTemplateColumns: spaltenVorlage(schritte.map((s) => s.minuten), '48px') }}>
                  {schritte.map((s, j) => (
                    <span key={j} data-anders={jetzt[j]?.kennung !== s.kennung || undefined} title={name(s.kennung)}>
                      {name(s.kennung)}
                    </span>
                  ))}
                </div>
                <ul aria-label="Unterschiede zum aktuellen Ablauf">
                  {diff.slice(0, 4).map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                  {diff.length > 4 && <li className="muted">und {diff.length - 4} weitere Unterschiede</li>}
                </ul>
                <div>
                  <button type="button" className="bk-btn bk-btn--klein" onClick={() => onUebernehmen(z)}>
                    {liste.length > 1 ? titel : 'Diesen Ablauf'} übernehmen
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
