import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export interface KachelProps {
  titel: string;
  /** null: Daten laden noch, dann steht „…“; fehlt die Angabe, gibt es keine Zahl. */
  zahl?: number | null;
  satz: string;
  kennzeichen?: string[];
  pruef?: string;
  fuss?: string;
  to: string;
  children?: ReactNode;
}

/** Kachel der Katalog-Übersicht; die ganze Fläche ist ein Link. */
export function Kachel({ titel, zahl, satz, kennzeichen, pruef, fuss, to, children }: KachelProps) {
  return (
    <Link to={to} className="kachel">
      {zahl !== undefined && <span className="kachel-zahl">{zahl === null ? '…' : zahl}</span>}
      <h2>{titel}</h2>
      <p>{satz}</p>
      {kennzeichen?.map((k) => (
        <span key={k} className="kachel-pruef">
          {k}
        </span>
      ))}
      {pruef && <span className="kachel-pruef">{pruef}</span>}
      {children}
      {fuss && <span className="kachel-fuss">{fuss}</span>}
    </Link>
  );
}
