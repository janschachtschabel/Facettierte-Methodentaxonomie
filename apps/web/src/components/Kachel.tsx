import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export interface KachelProps {
  titel: string;
  /** null: Daten laden noch, dann steht „…“; fehlt die Angabe, gibt es keine Zahl. */
  zahl?: number | null;
  satz?: string;
  kennzeichen?: string[];
  pruef?: string;
  fuss?: string;
  children?: ReactNode;
  /** Form Link: die ganze Fläche führt dorthin. */
  to?: string;
  /** Form Knopf: öffnet Details an Ort und Stelle. */
  onWaehle?: () => void;
  offen?: boolean;
  steuert?: string;
  ariaLabel?: string;
  /** Überschriftenebene des Titels in den Formen Link und ohne Ziel; Standard 2. */
  ebene?: 2 | 3;
  klein?: boolean;
}

/**
 * Kachel für Übersicht und Listen in drei Formen: Link (`to`), Knopf (`onWaehle`, öffnet Details) oder ohne Ziel. Im
 * Knopf ist der Titel keine Überschrift, weil ein Knopf nur Fließtext enthalten darf.
 */
export function Kachel({ titel, zahl, satz, kennzeichen, pruef, fuss, children, to, onWaehle, offen, steuert, ariaLabel, ebene = 2 }: KachelProps) {
  const knopf = !to && !!onWaehle;
  const Titel = ebene === 3 ? 'h3' : 'h2';
  const inhalt = (
    <>
      {zahl !== undefined && <span className="kachel-zahl">{zahl === null ? '…' : zahl}</span>}
      {knopf ? <span className="kachel-titel">{titel}</span> : <Titel>{titel}</Titel>}
      {satz && (knopf ? <span className="kachel-satz">{satz}</span> : <p>{satz}</p>)}
      {kennzeichen?.map((k) => (
        <span key={k} className="kachel-pruef">
          {k}
        </span>
      ))}
      {pruef && <span className="kachel-pruef">{pruef}</span>}
      {children}
      {fuss && <span className="kachel-fuss">{fuss}</span>}
    </>
  );
  if (to)
    return (
      <Link to={to} className="kachel" aria-label={ariaLabel}>
        {inhalt}
      </Link>
    );
  if (knopf)
    return (
      <button type="button" className="kachel" aria-expanded={!!offen} aria-controls={steuert} aria-label={ariaLabel} onClick={onWaehle}>
        {inhalt}
      </button>
    );
  return (
    <div className="kachel" aria-label={ariaLabel}>
      {inhalt}
    </div>
  );
}

/** Liste von Kacheln; jedes Kind steht in einem Listenelement. */
export function KachelListe({ label, klein, children }: { label: string; klein?: boolean; children: ReactNode }) {
  const kinder = Array.isArray(children) ? children : [children];
  return (
    <ul className={`kacheln kacheln--liste${klein ? ' kacheln--klein' : ''}`} aria-label={label}>
      {kinder.map((k, i) => (
        <li key={(k as { key?: string } | null)?.key ?? i}>{k}</li>
      ))}
    </ul>
  );
}
