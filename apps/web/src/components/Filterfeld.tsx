import { forwardRef } from 'react';

/** Ein gesetzter Filter als entfernbarer Chip. */
export interface AktiverFilter {
  key: string;
  text: string;
  weg: () => void;
}

/**
 * Knopf „Filter“ in der Suchzeile: klappt das Filterfeld darunter auf und zu. Die Zahl nennt die gesetzten Filter, damit
 * man auch bei zugeklapptem Feld sieht, dass etwas wirkt.
 */
export function FilterKnopf({ offen, anzahl, steuert, onUmschalten }: { offen: boolean; anzahl: number; steuert: string; onUmschalten: () => void }) {
  return (
    <button
      type="button"
      className="filter-knopf"
      aria-expanded={offen}
      aria-controls={steuert}
      aria-label={anzahl ? `Filter, ${anzahl} gesetzt` : 'Filter'}
      onClick={onUmschalten}
    >
      <svg className="filter-knopf-symbol" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M2.5 4h11M4.5 8h7M6.5 12h3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      Filter
      {anzahl > 0 && (
        <span className="filter-knopf-zahl" aria-hidden="true">
          {anzahl}
        </span>
      )}
      <svg className="kat-pfeil" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/**
 * Zeile der gesetzten Filter unter der Suchzeile: je Filter ein Chip, der ihn entfernt, dazu „Alle zurücksetzen“. Ohne
 * gesetzten Filter steht nichts da.
 */
export const AktiveFilter = forwardRef<HTMLUListElement, { filter: AktiverFilter[]; onAlle: () => void; onEntfernt?: (i: number) => void }>(
  function AktiveFilter({ filter, onAlle, onEntfernt }, ref) {
    if (!filter.length) return null;
    return (
      <div className="aktive-filter">
        <span className="kat-aktiv-titel" id="aktive-filter-titel">
          Aktive Filter
        </span>
        <ul className="kat-aktiv-liste" ref={ref} aria-labelledby="aktive-filter-titel">
          {filter.map((a, i) => (
            <li key={a.key}>
              <button
                type="button"
                className="kat-chip kat-chip--weg"
                aria-label={`${a.text} entfernen`}
                onClick={() => {
                  onEntfernt?.(i);
                  a.weg();
                }}
              >
                {a.text}
                <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                  <path d="m4.5 4.5 7 7m0-7-7 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="bk-btn bk-btn--klein" onClick={onAlle}>
          Alle zurücksetzen
        </button>
      </div>
    );
  }
);
