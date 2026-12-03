/**
 * Blatt (Paket 7): Dialog von rechts, am Handy von unten. Fokus springt hinein und bleibt darin: Tab und Umschalt+Tab
 * behandelt das Blatt immer selbst (zyklisch über die sichtbaren Ziele; liegt der Fokus auf der Überschrift oder
 * außerhalb, aufs erste bzw. letzte Ziel). Escape und „Schließen“ beenden es, auch wenn der Fokus gerade außerhalb liegt
 * (Escape wird am Dokument abgehört, solange das Blatt offen ist); danach kehrt der Fokus dorthin zurück, wo er vorher
 * war. Der Seiteninhalt dahinter wird vom Aufrufer als inert markiert.
 */
import { useEffect, useRef, type ReactNode } from 'react';

const FOKUSSIERBAR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/** Liegt das Element in einem geschlossenen details (außer als dessen eigene summary)? */
function inGeschlossenemDetails(el: HTMLElement): boolean {
  for (let d = el.closest('details'); d; d = d.parentElement?.closest('details') ?? null) {
    const eigeneSummary = el.tagName === 'SUMMARY' && el.parentElement === d;
    if (!d.open && !eigeneSummary) return true;
  }
  return false;
}

/** Die sichtbaren Fokusziele im Blatt: nicht in geschlossenem details (außer dessen summary), nicht hidden, nicht gesperrt. */
export function fokusZiele(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOKUSSIERBAR)].filter(
    (el) =>
      !el.closest('[inert]') &&
      !el.closest('[hidden]') &&
      !(el as HTMLButtonElement).disabled &&
      !el.closest('fieldset[disabled]') &&
      !inGeschlossenemDetails(el)
  );
}

/** Nächstes Ziel für Tab (vorwärts) oder Umschalt+Tab (rückwärts); von außerhalb aufs erste bzw. letzte. */
export function naechstesZiel(ziele: HTMLElement[], aktiv: Element | null, rueckwaerts: boolean): HTMLElement | null {
  if (!ziele.length) return null;
  const i = aktiv ? ziele.indexOf(aktiv as HTMLElement) : -1;
  if (i < 0) return rueckwaerts ? ziele[ziele.length - 1] : ziele[0];
  return ziele[(i + (rueckwaerts ? -1 : 1) + ziele.length) % ziele.length];
}

export function Blatt({ titel, onSchliessen, children }: { titel: string; onSchliessen: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const schliessen = useRef(onSchliessen);
  schliessen.current = onSchliessen;
  const titelId = 'bk-blatt-titel';
  useEffect(() => {
    const vorher = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('h2')?.focus();
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        schliessen.current();
        return;
      }
      if (e.key !== 'Tab' || !ref.current) return;
      e.preventDefault();
      naechstesZiel(fokusZiele(ref.current), document.activeElement, e.shiftKey)?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (vorher && document.contains(vorher)) vorher.focus();
    };
  }, []);
  return (
    <>
      <div className="bk-blatt-hinter" onClick={onSchliessen} aria-hidden="true" />
      <div ref={ref} className="bk-blatt bk" role="dialog" aria-modal="true" aria-labelledby={titelId}>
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
