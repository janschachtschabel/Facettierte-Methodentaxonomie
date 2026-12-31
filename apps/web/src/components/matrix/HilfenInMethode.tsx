import { useId, useState } from 'react';
import { methodenHilfen, type Baustein } from '@fmt/core';

/**
 * Hilfen für die gewählten Lernvoraussetzungen in genau einer Methode, wie sie der Baukasten im Plan je Phase zeigt
 * (methodenHilfen): abgeleitet aus dem, was die Methode verlangt (Lesen, Schreiben, Gespräch, Plenum, Tafel, Bewegung,
 * Dauer). Was die Lehrkraft ausschließt, fällt weg.
 */
export function HilfenInMethode({
  bausteine,
  werte,
  ohne
}: {
  bausteine: readonly Baustein[];
  werte: readonly string[];
  ohne: ReadonlySet<string>;
}) {
  const [eingabe, setEingabe] = useState('');
  const listeId = useId();
  const suche = eingabe.trim().toLowerCase();
  const block = suche ? bausteine.find((b) => b.name.toLowerCase() === suche || b.kennung === suche) : undefined;
  const hilfen = block ? methodenHilfen(block, werte, block.dauerMin, Infinity, ohne) : [];

  return (
    <div className="mx-methode">
      <p className="mx-klein">
        Die Matrix nennt Maßnahmen, die in jeder Methode gleich sind. Hier steht, was die Auswahl in einer bestimmten Methode braucht. Setzung der App,
        ungeprüft.
      </p>
      <label className="mx-methode-feld">
        <span>Methode</span>
        <input type="text" list={listeId} value={eingabe} onChange={(e) => setEingabe(e.target.value)} placeholder="z. B. Think-Pair-Share" />
      </label>
      <datalist id={listeId}>
        {bausteine.map((b) => (
          <option key={b.kennung} value={b.name} />
        ))}
      </datalist>
      {suche && !block && <p className="mx-klein">Keine Methode mit diesem Namen. Wähle einen Namen aus der Liste.</p>}
      {block && hilfen.length === 0 && (
        <p className="mx-nichts">„{block.name}“ verlangt nichts, wofür die gewählten Lernvoraussetzungen eine eigene Hilfe brauchen. Es gelten die Maßnahmen der Matrix.</p>
      )}
      {hilfen.length > 0 && (
        <ul className="mx-liste" aria-label={`Hilfen in ${block!.name}`}>
          {hilfen.map((h) => (
            <li key={h.id} className="mx-massnahme">
              <strong className="mx-massnahme-name">{h.name}</strong>
              <p className="mx-massnahme-umsetzung">{h.abbau}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
