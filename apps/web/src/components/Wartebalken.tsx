import { useEffect, useState } from 'react';
import '../styles/wartebalken.css';

/** Seconds as „N s“, from 90 s on as minutes; at least 1 s. */
export function sekundenText(ms: number): string {
  const s = Math.max(1, Math.ceil(ms / 1000));
  return s < 90 ? `${s} s` : `${Math.round(s / 60)} min`;
}

type Props =
  /** Small model: phases done of all, expected time left (from the server). */
  | { art: 'modell'; fertig: number; gesamt: number; restMs: number }
  /** Language model: no progress is known, so the usual duration and the time so far. */
  | { art: 'ki'; schaetzungMs: number };

/** Shows that a model or the KI is working and about how long it takes; the text is read out by screen readers. */
export function Wartebalken(props: Props) {
  const [seit, setSeit] = useState(0);
  useEffect(() => {
    if (props.art !== 'ki') return;
    const start = Date.now();
    const t = setInterval(() => setSeit(Date.now() - start), 1000);
    return () => clearInterval(t);
  }, [props.art]);

  let anteil: number;
  let text: string;
  if (props.art === 'modell') {
    const { fertig, gesamt, restMs } = props;
    anteil = gesamt ? Math.round((fertig / gesamt) * 100) : 0;
    text = !gesamt
      ? `Kleines Modell startet · etwa ${sekundenText(restMs)}`
      : fertig >= gesamt
        ? 'Kleines Modell fertig · Entwurf wird zusammengesetzt'
        : `Kleines Modell schreibt Phase ${fertig + 1} von ${gesamt} · noch etwa ${sekundenText(restMs)}`;
  } else {
    const ueber = seit > props.schaetzungMs;
    anteil = Math.min(95, Math.round((seit / props.schaetzungMs) * 100));
    const bisher = seit >= 1000 ? ` · bisher ${sekundenText(seit)}` : '';
    text = ueber ? `KI arbeitet · dauert länger als üblich${bisher}` : `KI arbeitet · erfahrungsgemäß etwa ${sekundenText(props.schaetzungMs)}${bisher}`;
  }
  return (
    <div className="wartebalken">
      <div className="wartebalken-spur" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={anteil} aria-label="Fortschritt">
        <div className="wartebalken-fuellung" style={{ width: `${anteil}%` }} />
      </div>
      <div className="wartebalken-text" role="status" aria-live="polite">
        {text}
      </div>
    </div>
  );
}
