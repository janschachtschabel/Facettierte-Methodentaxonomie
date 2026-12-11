import { useEffect, useRef, type ReactNode } from 'react';
import '../styles/seitenpanel.css';

/**
 * Details eines Katalogeintrags rechts am Fensterrand, statt weit unter den Kacheln. Nicht modal: Die Kacheln bleiben
 * bedienbar, ein Klick auf eine andere Kachel wechselt den Inhalt. Beim Öffnen und Wechseln geht der Fokus an die
 * Überschrift; „Schließen“ und Escape schließen das Panel.
 */
export function Seitenpanel({ id, titel, onSchliessen, children }: { id: string; titel: string; onSchliessen: () => void; children: ReactNode }) {
  const kopf = useRef<HTMLHeadingElement>(null);
  const schliessen = useRef(onSchliessen);
  schliessen.current = onSchliessen;

  useEffect(() => {
    kopf.current?.focus({ preventScroll: true });
  }, [titel]);

  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) schliessen.current();
    };
    document.addEventListener('keydown', taste);
    return () => document.removeEventListener('keydown', taste);
  }, []);

  return (
    <section id={id} className="seitenpanel" role="region" aria-label={titel} aria-live="polite">
      <div className="seitenpanel-kopf">
        <h2 ref={kopf} tabIndex={-1}>
          {titel}
        </h2>
        <button type="button" className="bk-btn bk-btn--klein" onClick={() => schliessen.current()}>
          Schließen
        </button>
      </div>
      <div className="seitenpanel-inhalt">{children}</div>
    </section>
  );
}
