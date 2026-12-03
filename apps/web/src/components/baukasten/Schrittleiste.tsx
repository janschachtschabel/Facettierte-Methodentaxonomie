/**
 * Schlanke Schrittleiste mit vier Stationen: Vorhaben, Ablauf, Teilgruppen, Szenario. Jede erreichte Station bleibt
 * anklickbar; was einen Ablauf braucht, ist ohne ihn gesperrt und sagt warum.
 */
export interface Station {
  id: 1 | 2 | 3 | 4;
  label: string;
  sub: string;
  gesperrt?: string;
}

export function Schrittleiste({ stationen, aktuell, onWahl }: { stationen: Station[]; aktuell: number; onWahl: (id: 1 | 2 | 3 | 4) => void }) {
  return (
    <nav className="bk-schritte no-print" aria-label="Planungsschritte">
      {stationen.map((s) => (
        <button
          key={s.id}
          type="button"
          className="bk-schritt"
          aria-current={aktuell === s.id ? 'step' : undefined}
          disabled={Boolean(s.gesperrt)}
          title={s.gesperrt}
          onClick={() => onWahl(s.id)}
        >
          <span className="bk-schritt-nr" aria-hidden="true">
            {s.id}
          </span>
          <span>
            <span className="sr-only">Schritt {s.id}: </span>
            {s.label}
          </span>
          <span className="bk-schritt-sub">{s.sub}</span>
        </button>
      ))}
    </nav>
  );
}
