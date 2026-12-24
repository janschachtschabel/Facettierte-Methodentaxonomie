import { useEffect, useRef } from 'react';
import { useHoeheAlsVariable } from '../hoeheAlsVariable.js';

/**
 * Schlanke Schrittleiste mit fünf Stationen: Vorhaben, Methoden, Teilgruppen, Material, Szenario. Jede erreichte
 * Station bleibt anklickbar; was einen Ablauf braucht, ist ohne ihn gesperrt und sagt warum. Erledigte Stationen
 * tragen ein Häkchen. Die Leiste klebt auf allen Breiten oben (unter 1100 px unter der Kopfzeile); ihre Höhe steht in
 * `--bk-schritte-h`, damit die Detailseite darunter klebt und Sprungziele nicht unter ihr landen.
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
  useHoeheAlsVariable(ref, '--bk-schritte-h');
  // Solange der Baukasten steht, halten Sprungziele Abstand zu Schrittleiste und Weiter-Leiste (scroll-padding).
  useEffect(() => {
    const wurzel = document.documentElement;
    wurzel.classList.add('bk-aktiv');
    return () => wurzel.classList.remove('bk-aktiv');
  }, []);
  // Rollt die Leiste waagerecht (schmale Fenster), bleibt der aktuelle Schritt sichtbar. Nur waagerecht verschieben,
  // damit ein laufender Sprung an den Seitenanfang nicht gestört wird.
  useEffect(() => {
    const nav = ref.current;
    const b = nav?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!nav || !b || nav.scrollWidth <= nav.clientWidth) return;
    const links = b.offsetLeft;
    const rechts = links + b.offsetWidth;
    if (links < nav.scrollLeft) nav.scrollLeft = links;
    else if (rechts > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = rechts - nav.clientWidth;
  }, [aktuell]);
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
          <span className="bk-schritt-text">
            <span>
              <span className="sr-only">Schritt {s.id}: </span>
              {s.label}
              {s.erledigt && <span className="sr-only"> (erledigt)</span>}
            </span>
            <span className="bk-schritt-sub">{s.sub}</span>
          </span>
        </button>
      ))}
    </nav>
  );
}
