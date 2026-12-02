/**
 * Aufklappbarer Abschnitt des Baukastens (Paket 7): eine Zeile mit Titel und kurzer Angabe, darunter der Inhalt.
 * `spaet`: der Inhalt entsteht erst beim ersten Öffnen (für schwere Ansichten); sonst bleibt er immer im Dokument.
 */
import { useState, type ReactNode } from 'react';

export function Abschnitt({
  titel,
  zusatz,
  offen,
  spaet,
  id,
  children
}: {
  titel: string;
  zusatz?: ReactNode;
  offen?: boolean;
  spaet?: boolean;
  id?: string;
  children: ReactNode;
}) {
  const [geoeffnet, setGeoeffnet] = useState(Boolean(offen));
  return (
    <details className="bk-auf" id={id} open={offen || undefined} onToggle={(e) => setGeoeffnet((e.currentTarget as HTMLDetailsElement).open || geoeffnet)}>
      {/* Der Klick legt den Inhalt sofort an; das toggle-Ereignis folgt im Browser erst danach. */}
      <summary onClick={() => setGeoeffnet(true)}>
        <span>{titel}</span>
        {zusatz ? <small>{zusatz}</small> : null}
      </summary>
      <div className="bk-auf-inhalt">{!spaet || geoeffnet ? children : null}</div>
    </details>
  );
}
