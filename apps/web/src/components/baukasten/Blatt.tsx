/**
 * Blatt (Paket 7): Dialog von rechts, am Handy von unten. Fokus springt hinein, bleibt darin (Tab), Escape und
 * „Schließen“ beenden ihn, danach kehrt der Fokus dorthin zurück, wo er vorher war. Der Seiteninhalt dahinter wird
 * vom Aufrufer als inert markiert.
 */
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';

const FOKUSSIERBAR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

export function Blatt({ titel, onSchliessen, children }: { titel: string; onSchliessen: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const titelId = 'bk-blatt-titel';
  useEffect(() => {
    const vorher = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('h2')?.focus();
    return () => {
      if (vorher && document.contains(vorher)) vorher.focus();
    };
  }, []);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onSchliessen();
      return;
    }
    if (e.key !== 'Tab' || !ref.current) return;
    const ziele = [...ref.current.querySelectorAll<HTMLElement>(FOKUSSIERBAR)].filter((el) => !el.closest('[inert]'));
    if (!ziele.length) return;
    const erstes = ziele[0];
    const letztes = ziele[ziele.length - 1];
    if (e.shiftKey && document.activeElement === erstes) {
      e.preventDefault();
      letztes.focus();
    } else if (!e.shiftKey && document.activeElement === letztes) {
      e.preventDefault();
      erstes.focus();
    }
  };
  return (
    <>
      <div className="bk-blatt-hinter" onClick={onSchliessen} aria-hidden="true" />
      <div ref={ref} className="bk-blatt bk" role="dialog" aria-modal="true" aria-labelledby={titelId} onKeyDown={onKeyDown}>
        <div className="bk-blatt-kopf">
          <h2 id={titelId} tabIndex={-1}>
            {titel}
          </h2>
          <button type="button" className="bk-btn bk-btn--klein" onClick={onSchliessen}>
            Schließen
          </button>
        </div>
        <div className="bk-blatt-inhalt">{children}</div>
      </div>
    </>
  );
}
