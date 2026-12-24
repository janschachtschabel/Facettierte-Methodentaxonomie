import '../styles/klappe.css';
import { useEffect, type ReactNode } from 'react';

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

/** Setzt den Fokus an die Überschrift des Ziels, damit die Tastatur dort weitergeht und nicht in der Sprungleiste. */
function fokussiere(id: string) {
  const ziel = document.getElementById(id);
  const kopf = ziel?.querySelector<HTMLElement>(':scope > details > summary') ?? ziel?.querySelector<HTMLElement>('h2') ?? ziel;
  if (!kopf) return;
  if (kopf.tagName !== 'SUMMARY') kopf.tabIndex = -1;
  kopf.focus({ preventScroll: true });
}

/** „Auf dieser Seite“: Sprungleiste einer langen Seite. Ein zugeklapptes Ziel geht beim Sprung auf. */
export function Sprungleiste({ ziele, label = 'Auf dieser Seite' }: { ziele: Array<[string, string]>; label?: string }) {
  // Der Inhalt kommt erst nach dem Laden des Katalogs: Eine Sprungmarke aus der Adresse gilt, sobald die Leiste steht.
  useEffect(() => {
    if (window.location.hash) oeffneZiel(decodeURIComponent(window.location.hash.slice(1)));
  }, []);
  return (
    <nav className="sprungleiste no-print" aria-label={label}>
      <span aria-hidden="true">{label}</span>
      <ul>
        {ziele.map(([id, text]) => (
          <li key={id}>
            <a
              href={`#${id}`}
              onClick={(e) => {
                if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                e.preventDefault();
                window.history.replaceState(window.history.state, '', `#${id}`);
                oeffneZiel(id);
                fokussiere(id);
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
