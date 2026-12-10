import { useEffect, useRef } from 'react';

/**
 * Schlanke Schrittleiste mit fünf Stationen: Vorhaben, Methoden, Teilgruppen, Material, Szenario. Jede erreichte
 * Station bleibt anklickbar; was einen Ablauf braucht, ist ohne ihn gesperrt und sagt warum. Erledigte Stationen
 * tragen ein Häkchen. Die Leiste klebt oben; ihre Höhe steht in `--bk-schritte-h`, damit die Detailseite darunter
 * klebt.
 */
export type StationId = 1 | 2 | 3 | 4 | 5;

export interface Station {
  id: StationId;
  label: string;
  sub: string;
  gesperrt?: string;
  erledigt?: boolean;
}

export function Schrittleiste({ stationen, aktuell, onWahl }: { stationen: Station[]; aktuell: number; onWahl: (id: StationId) => void }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    // jsdom kennt keinen ResizeObserver; dann gilt der Ersatzwert aus dem CSS.
    if (!el || typeof ResizeObserver === 'undefined') return;
    const wurzel = document.documentElement;
    const beobachter = new ResizeObserver(() => wurzel.style.setProperty('--bk-schritte-h', `${Math.ceil(el.getBoundingClientRect().height)}px`));
    beobachter.observe(el);
    return () => {
      beobachter.disconnect();
      wurzel.style.removeProperty('--bk-schritte-h');
    };
  }, []);
  return (
    <nav ref={ref} className="bk-schritte no-print" aria-label="Planungsschritte">
      {stationen.map((s) => (
        <button
          key={s.id}
          type="button"
          className={`bk-schritt${s.erledigt ? ' bk-schritt--erledigt' : ''}`}
          aria-current={aktuell === s.id ? 'step' : undefined}
          disabled={Boolean(s.gesperrt)}
          title={s.gesperrt}
          onClick={() => onWahl(s.id)}
        >
          <span className="bk-schritt-nr" aria-hidden="true">
            {s.erledigt ? '✓' : s.id}
          </span>
          <span>
            <span className="sr-only">Schritt {s.id}: </span>
            {s.label}
            {s.erledigt && <span className="sr-only"> (erledigt)</span>}
          </span>
          <span className="bk-schritt-sub">{s.sub}</span>
        </button>
      ))}
    </nav>
  );
}
