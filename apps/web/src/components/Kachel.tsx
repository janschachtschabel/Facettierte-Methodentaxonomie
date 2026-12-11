import { Children, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

/** Marke über dem Titel wie bei der Methodenkarte: dunkel (Hauptmerkmal), schlicht, kuratiert (grün) oder Hinweis (gestrichelt). */
export type KachelMarke = string | { text: string; art?: 'dunkel' | 'schlicht' | 'kuratiert' | 'hinweis'; titel?: string };

const MARKEN_KLASSE: Record<string, string> = {
  dunkel: 'range-badge',
  schlicht: 'status-badge',
  kuratiert: 'status-badge status-kuratiert',
  hinweis: 'status-badge kachel-marke-hinweis'
};

export interface KachelProps {
  titel: string;
  /** Marken über dem Titel (Art, Stand, Grundlage), gestaltet wie die Marken der Methodenkarte. */
  marken?: KachelMarke[];
  /** Grafik oder Kennzahl im hellen Kasten unter dem Titel, wie die Ablaufzeile der Methodenkarte. */
  kasten?: ReactNode;
  /** null: Daten laden noch, dann steht „…“; fehlt die Angabe, gibt es keine Zahl. */
  zahl?: number | null;
  satz?: string;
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
export function Kachel({ titel, marken, kasten, zahl, satz, pruef, fuss, children, to, onWaehle, offen, steuert, ariaLabel, ebene = 2 }: KachelProps) {
  const knopf = !to && !!onWaehle;
  const Titel = ebene === 3 ? 'h3' : 'h2';
  const inhalt = (
    <>
      {marken && marken.length > 0 && (
        <span className="kachel-marken">
          {marken.map((m) => {
            const x = typeof m === 'string' ? { text: m } : m;
            return (
              <span key={x.text} className={MARKEN_KLASSE[x.art ?? 'schlicht']} title={x.titel}>
                {x.text}
              </span>
            );
          })}
        </span>
      )}
      {zahl !== undefined && <span className="kachel-zahl">{zahl === null ? '…' : zahl}</span>}
      {knopf ? <span className="kachel-titel">{titel}</span> : <Titel>{titel}</Titel>}
      {satz && (knopf ? <span className="kachel-satz">{satz}</span> : <p>{satz}</p>)}
      {kasten && <span className="kachel-kasten">{kasten}</span>}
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
  return (
    <ul className={`kacheln kacheln--liste${klein ? ' kacheln--klein' : ''}`} aria-label={label}>
      {Children.toArray(children).map((k, i) => (
        <li key={(k as { key?: string }).key ?? i}>{k}</li>
      ))}
    </ul>
  );
}
