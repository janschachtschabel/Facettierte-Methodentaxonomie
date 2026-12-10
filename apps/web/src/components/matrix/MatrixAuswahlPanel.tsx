import { useId, useState } from 'react';
import { InfoKnopf } from '../InfoKnopf.js';
import { MERKMAL_GRUPPEN, VORLAGEN, passtMerkmal, type MatrixAuswahl } from './matrixRechnung.js';

/**
 * Linke Spalte der Binnendifferenzierungsmatrix: Teilgruppen-Vorlagen als Marken, die Lernvoraussetzungen nach
 * Oberkategorien als Aufklapper mit Zähler (je Merkmal eine Ausprägung), Mindestwert und „Auswahl zurücksetzen“.
 */
export function MatrixAuswahlPanel({
  suche = '',
  auswahl,
  vorlageAktiv,
  mindest,
  onVorlage,
  onMerkmal,
  onMindest,
  onZuruecksetzen
}: {
  /** Suche der Seite: Nur passende Lernvoraussetzungen stehen da, ihre Gruppen sind aufgeklappt. */
  suche?: string;
  auswahl: MatrixAuswahl;
  vorlageAktiv: string | null;
  mindest: number;
  onVorlage: (id: string) => void;
  onMerkmal: (merkmalId: string, auspraegungId: string) => void;
  onMindest: (n: number) => void;
  onZuruecksetzen: () => void;
}) {
  const basis = useId();
  // Von Hand geöffnete Gruppen: Sie bleiben offen, wenn die Suche endet; die der Suche klappen wieder zu.
  const [offen, setOffen] = useState<Set<string>>(() => new Set());
  const gewaehlt = Object.keys(auswahl).length;
  const vorlage = VORLAGEN.find((v) => v.id === vorlageAktiv);

  return (
    <aside className="mx-auswahl" aria-label="Auswahl">
      <section className="mx-block" aria-labelledby={`${basis}-vorlagen`}>
        <h2 id={`${basis}-vorlagen`} className="mx-block-titel">
          Teilgruppen-Vorlagen
        </h2>
        <ul className="mx-marken" role="group" aria-label="Teilgruppen-Vorlagen">
          {VORLAGEN.map((v) => (
            <li key={v.id}>
              <button type="button" className="mx-marke" aria-pressed={vorlageAktiv === v.id} onClick={() => onVorlage(v.id)}>
                {v.name}
              </button>
            </li>
          ))}
        </ul>
        {vorlage && <p className="mx-klein mx-vorlage-text">{vorlage.beschreibung}</p>}
      </section>

      <section className="mx-block" aria-labelledby={`${basis}-merkmale`}>
        <div className="mx-block-kopf">
          <h2 id={`${basis}-merkmale`} className="mx-block-titel">
            Lernvoraussetzungen
          </h2>
          <span className="mx-zaehler" aria-live="polite">
            {gewaehlt} gewählt
          </span>
        </div>
        <div className="mx-gruppen">
          {MERKMAL_GRUPPEN.map((g) => {
            const n = g.merkmale.filter((m) => auswahl[m.id]).length;
            const sucht = suche.trim() !== '';
            const sichtbar = g.merkmale.filter((m) => passtMerkmal(suche, m));
            if (!sichtbar.length) return null;
            return (
              <details key={g.id} className="mx-gruppe" data-gewaehlt={n > 0 ? '' : undefined} open={sucht || offen.has(g.id) || undefined}
                onToggle={(e) => {
                  if (sucht) return;
                  const auf = e.currentTarget.open;
                  setOffen((alt) => {
                    if (alt.has(g.id) === auf) return alt;
                    const neu = new Set(alt);
                    if (auf) neu.add(g.id);
                    else neu.delete(g.id);
                    return neu;
                  });
                }}
              >
                <summary>
                  <span className="mx-gruppe-name">{g.name}</span>
                  <span className="mx-gruppe-zahl">
                    <span aria-hidden="true">
                      {n}/{g.merkmale.length}
                    </span>
                    <span className="sr-only">
                      , {n} von {g.merkmale.length} gewählt
                    </span>
                  </span>
                </summary>
                <div className="mx-felder">
                  {sichtbar.map((m) => {
                    const id = `${basis}-${m.id}`;
                    return (
                      <div key={m.id} className="mx-feld">
                        <label htmlFor={id}>{m.name}</label>
                        <select id={id} className="mx-eingabe" value={auswahl[m.id] ?? ''} onChange={(e) => onMerkmal(m.id, e.target.value)}>
                          <option value="">nicht gewählt</option>
                          {m.auspraegungen.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </details>
            );
          })}
        </div>
      </section>

      <section className="mx-block">
        <div className="mx-feld">
          <span className="mx-mindest-kopf">
            <label htmlFor={`${basis}-mindest`}>Mindestwert</label>
            <InfoKnopf thema="Mindestwert">
              Zeigt nur Maßnahmen, deren Matrixwert mindestens so hoch ist; „Eher vermeiden“ zeigt die, die so tief oder tiefer liegen.
            </InfoKnopf>
            <output htmlFor={`${basis}-mindest`} className="mx-mindest-wert">
              {mindest} %
            </output>
          </span>
          <input
            id={`${basis}-mindest`}
            type="range"
            className="mx-regler"
            min={5}
            max={100}
            step={5}
            value={mindest}
            aria-valuetext={`${mindest} Prozent`}
            onChange={(e) => onMindest(Number(e.target.value))}
          />
        </div>
        <button type="button" className="mx-knopf mx-zuruecksetzen" onClick={onZuruecksetzen} disabled={gewaehlt === 0 && mindest === 15}>
          Auswahl zurücksetzen
        </button>
      </section>
    </aside>
  );
}
