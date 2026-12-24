import { useRef, type ReactNode } from 'react';
import { useHoeheAlsVariable } from '../hoeheAlsVariable.js';
import type { StationId } from './Schrittleiste.js';

/**
 * Fuß jedes Schritts, klebt unten: links ein ruhiges „Zurück“, in der Mitte die offenen Punkte des Schritts (ein Klick
 * springt zum ersten), rechts genau ein Hauptknopf zum nächsten Schritt.
 */
export function WeiterLeiste(p: {
  zurueck?: StationId;
  weiter?: { zu: StationId; text: string; gesperrt?: boolean };
  offen: number;
  onOffen(): void;
  onWahl(id: StationId): void;
  neben?: ReactNode;
}) {
  const { zurueck, weiter, offen, onOffen, onWahl, neben } = p;
  // Ihre Höhe (`--bk-weiter-h`) halten die klebenden Seitenspalten und Sprungziele unten frei.
  const ref = useRef<HTMLDivElement>(null);
  useHoeheAlsVariable(ref, '--bk-weiter-h');
  return (
    <div ref={ref} className="bk-weiter no-print">
      {zurueck ? (
        <button type="button" className="bk-btn" onClick={() => onWahl(zurueck)}>
          <span aria-hidden="true">← </span>
          <span className="bk-weiter-wort">Zurück</span>
        </button>
      ) : null}
      <span className="bk-weiter-mitte">
        {offen > 0 ? (
          <button type="button" className="bk-weiter-offen" onClick={onOffen}>
            {offen === 1 ? '1 offener Punkt' : `${offen} offene Punkte`}
          </button>
        ) : null}
      </span>
      {neben}
      {weiter ? (
        <button type="button" className="bk-btn bk-btn--haupt" disabled={weiter.gesperrt} onClick={() => onWahl(weiter.zu)}>
          {weiter.text}
          <span aria-hidden="true"> →</span>
        </button>
      ) : null}
    </div>
  );
}
