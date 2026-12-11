import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import '../styles/info-knopf.css';

/**
 * Info-Knopf: kleiner runder Knopf „i“ neben einer Beschriftung. Ein Klick klappt den Hilfetext als kleine Karte
 * auf; Escape, ein Klick außerhalb oder ein zweiter Klick schließen sie. Einheitlich in der ganzen App für Hilfetexte,
 * die nicht dauerhaft sichtbar sein müssen. `thema` nennt, worüber informiert wird (für Screenreader: „Info: <thema>“).
 */
export function InfoKnopf({
  thema,
  children,
  rechts = false,
  block = false
}: {
  thema: string;
  children: ReactNode;
  rechts?: boolean;
  /** Für längere Erklärungen mit Absätzen oder Listen: Hülle und Karte als div, Karte breiter. */
  block?: boolean;
}) {
  const Huelle = block ? 'div' : 'span';
  const [offen, setOffen] = useState(false);
  const id = useId();
  const huelle = useRef<HTMLDivElement & HTMLSpanElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!offen) return;
    const taste = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOffen(false);
      knopf.current?.focus();
    };
    const klick = (e: MouseEvent) => {
      if (huelle.current && !huelle.current.contains(e.target as Node)) setOffen(false);
    };
    document.addEventListener('keydown', taste, true);
    document.addEventListener('mousedown', klick);
    return () => {
      document.removeEventListener('keydown', taste, true);
      document.removeEventListener('mousedown', klick);
    };
  }, [offen]);

  return (
    <Huelle className={`info-knopf${block ? ' info-knopf--block' : ''}`} ref={huelle}>
      <button
        ref={knopf}
        type="button"
        className="info-knopf__knopf"
        aria-label={`Info: ${thema}`}
        aria-expanded={offen}
        aria-controls={offen ? id : undefined}
        onClick={(e) => {
          // In einem <label> oder <summary> darf der Klick weder das Feld fokussieren noch auf- oder zuklappen.
          e.preventDefault();
          e.stopPropagation();
          setOffen((o) => !o);
        }}
      >
        <span aria-hidden="true">i</span>
      </button>
      {offen && (
        <Huelle id={id} role="note" className={`info-knopf__karte${rechts ? ' info-knopf__karte--rechts' : ''}`}>
          {children}
        </Huelle>
      )}
    </Huelle>
  );
}
