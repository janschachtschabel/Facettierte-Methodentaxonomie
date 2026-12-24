import '../styles/klappe.css';
import type { ReactNode } from 'react';

/** Öffnet alle Klappen, in denen das Ziel steckt oder die es selbst enthält, und rollt hin. */
export function oeffneZiel(id: string) {
  const ziel = id ? document.getElementById(id) : null;
  if (!ziel) return;
  const eigene = ziel.querySelector<HTMLDetailsElement>(':scope > details.klappe');
  if (eigene) eigene.open = true;
  for (let d = ziel.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true;
  ziel.scrollIntoView?.();
}

/**
 * Zugeklappter Teil einer Infoseite: Überschrift und ein Satz, worum es geht; der Inhalt bleibt im Dokument und ist
 * über Suche im Browser und Sprungmarken erreichbar.
 */
export function Klappe({ kopf, kurz, children }: { kopf: ReactNode; kurz: string; children: ReactNode }) {
  return (
    <details className="klappe">
      <summary>
        {kopf}
        <span className="klappe-kurz">{kurz}</span>
      </summary>
      <div className="klappe-inhalt">{children}</div>
    </details>
  );
}

/** „Auf dieser Seite“: Sprungleiste einer langen Seite. Ein zugeklapptes Ziel geht beim Sprung auf. */
export function Sprungleiste({ ziele, label = 'Auf dieser Seite' }: { ziele: Array<[string, string]>; label?: string }) {
  return (
    <nav className="sprungleiste no-print" aria-label={label}>
      <span aria-hidden="true">{label}</span>
      <ul>
        {ziele.map(([id, text]) => (
          <li key={id}>
            <a
              href={`#${id}`}
              onClick={(e) => {
                e.preventDefault();
                window.history.replaceState(window.history.state, '', `#${id}`);
                oeffneZiel(id);
              }}
            >
              {text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
